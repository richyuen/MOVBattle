// Campaign stage difficulty: each stage fought by fair player armies at its real budget, to see which stages a rebalance made easier or harder.
//   node loop/scripts/balance/stage-difficulty.mjs <shard> <of> [--url <base>] [--out <file>] [--only <text>] [--secs 120] [--heads 80]
// Serve a frozen build (see score.mjs). Run it on the build before a change and the one after, then compare the two outputs.
// - An army is one unit type bought with the whole budget (floor(budget / cost), at most --heads), placed in valid spots of the player's
//   zones front rows first (the zones, obstacles and hazards the placement validator reads, from describeMapLayout).
// - The unit types: the eight balance references (score.mjs) where the stage allows them all; otherwise the stage's allowed units
//   (spread by price if more than MAX_TYPES).
// - Each fight is seeded by stage|unit and runs to the end or --secs; margin is (player's share of starting health left) - (enemy's),
//   as in score.mjs, and won is margin > 0. Summons and riders are not counted.
// - One line per stage: budget, the enemy's starting health, each type's result, and the best margin and how many types win.
import fs from "node:fs";
import { createRequire } from "node:module";
// score.mjs's REFERENCES (importing score.mjs would run it)
const REFERENCES = ["tribal.clubber", "ancient.hoplite", "medieval.archer", "dynasty.samurai", "viking.berserker", "renaissance.musketeer", "medieval.knight", "viking.jarl"];
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : d; };
const [shard, of] = [+args[0], +args[1]];
const url = opt("url", "http://localhost:4173/MOVBattle/");
const out = opt("out", null);
const only = opt("only", "");
const SECS = +opt("secs", 120), HEADS = +opt("heads", 80), MAX_TYPES = 8, WALL_CAP = 240000, HANG_MS = 360000;

const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function freshPage() {
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
  await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${url}?art=none&mapart=none&ground=relief&physics=full`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  return page;
}
let page = await freshPage();
const defs = Object.fromEntries((await page.evaluate(() => window.game.listUnitDefinitions())).map((u) => [u.id, u]));
const stages = (await page.evaluate(() => window.game.listCampaigns())).flatMap((c) => c.scenarios.map((s) => ({ cid: c.id, sid: s.id })))
  .filter((s) => !only || `${s.cid}/${s.sid}`.includes(only))
  .filter((_, i) => i % of === shard);

function typesFor(allowed) {
  if (REFERENCES.every((r) => allowed.includes(r))) return REFERENCES;
  const units = [...new Set(allowed)].filter((id) => defs[id]).sort((a, b) => defs[a].cost - defs[b].cost);
  if (units.length <= MAX_TYPES) return units;
  return Array.from({ length: MAX_TYPES }, (_, k) => units[Math.round((k * (units.length - 1)) / (MAX_TYPES - 1))]);
}

for (const { cid, sid } of stages) {
  const t0 = Date.now();
  const info = await page.evaluate(([cid, sid]) => window.game.checkStage(cid, sid), [cid, sid]);
  if (info.error) { console.error(info.error); continue; }
  const types = typesFor(info.allowedUnitIds);
  const results = [];
  for (const unitId of types) {
    const def = defs[unitId];
    const count = Math.min(HEADS, Math.floor(info.budget / def.cost));
    if (count < 1) { results.push({ unit: unitId, count: 0, skipped: "over budget" }); continue; }
    const fight = page.evaluate(([cid, sid, unitId, count, radius, SECS, WALL_CAP]) => {
      const g = window.game;
      let h = 2166136261;
      for (const ch of `${cid}/${sid}|${unitId}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
      let seed = h >>> 0;
      Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      g.restartIds();
      g.checkStage(cid, sid);
      g.resetClock();
      const map = g.describeMapLayout();
      const zones = (map.placementZones.length ? map.placementZones : map.zones).filter((z) => z.team === 0);
      // the placement validator's rules (map/placementValidator.ts): inside a zone, out of hazards, clear of obstacles and each other
      const free = (x, z, placed) => {
        if (!zones.some((q) => Math.abs(x - q.x) <= q.w / 2 && Math.abs(z - q.z) <= q.d / 2)) return false;
        for (const hz of map.hazards) {
          const pad = radius * 0.35;
          if ("radius" in hz ? (x - hz.x) ** 2 + (z - hz.z) ** 2 <= (hz.radius + pad) ** 2 : Math.abs(x - hz.x) <= hz.halfX + pad && Math.abs(z - hz.z) <= hz.halfZ + pad) return false;
        }
        for (const o of map.obstacles) {
          if ("radius" in o ? (x - o.x) ** 2 + (z - o.z) ** 2 < (o.radius + radius) ** 2 : Math.abs(x - o.x) < o.halfX + radius && Math.abs(z - o.z) < o.halfZ + radius) return false;
        }
        return placed.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 >= (2 * radius + 0.2) ** 2);
      };
      // candidate spots on a grid over the zones, front (toward the enemy, +x) first, then out from the middle
      const step = Math.max(1.1, 2 * radius + 0.3);
      const spots = [];
      for (const q of zones) for (let x = q.x + q.w / 2 - radius; x >= q.x - q.w / 2 + radius; x -= step) for (let z = q.z - q.d / 2 + radius; z <= q.z + q.d / 2 - radius; z += step) spots.push({ x, z });
      spots.sort((a, b) => b.x - a.x || Math.abs(a.z) - Math.abs(b.z));
      const placed = [];
      for (const s of spots) { if (placed.length >= count) break; if (free(s.x, s.z, placed)) placed.push(s); }
      for (const p of placed) g.spawnUnit(unitId, 0, { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }, { role: "placed", countsTowardVictory: true });
      const counted = () => g.listLiveUnits().filter((x) => !x.linkedParent);
      const max = (t) => counted().filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0);
      const m0 = max(0), m1 = max(1);
      const a0 = counted().filter((x) => x.team === 0).length, b0 = counted().filter((x) => x.team === 1).length;
      g.startBattleImmediate();
      let secs = 0, timedOut = false;
      const wall0 = performance.now();
      for (; secs < SECS; secs++) {
        window.advanceTime(1000);
        const live = counted();
        if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
        if (performance.now() - wall0 > WALL_CAP) { timedOut = true; break; }
      }
      const live = counted();
      const hp = (t) => live.filter((x) => x.team === t).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
      const margin = hp(0) / Math.max(1, m0) - hp(1) / Math.max(1, m1);
      return { placed: placed.length, a0, b0, a: live.filter((x) => x.team === 0).length, b: live.filter((x) => x.team === 1).length, enemyHealth: Math.round(m1), margin: +margin.toFixed(3), secs: secs + 1, ...(timedOut ? { timedOut: true } : {}) };
    }, [cid, sid, unitId, count, def.collisionRadius, SECS, WALL_CAP]);
    const r = await Promise.race([fight, new Promise((res) => setTimeout(() => res(null), HANG_MS))]);
    if (r) { results.push({ unit: unitId, count, ...r }); continue; }
    console.error(`HUNG ${cid}/${sid} ${unitId}`);
    results.push({ unit: unitId, count, hung: true });
    await page.close().catch(() => {});
    page = await freshPage();
  }
  const scored = results.filter((r) => r.margin !== undefined);
  const best = scored.reduce((b, r) => (!b || r.margin > b.margin ? r : b), null);
  const line = JSON.stringify({ stage: `${cid}/${sid}`, budget: info.budget, enemyHealth: scored[0]?.enemyHealth, best: best ? { unit: best.unit, margin: best.margin } : null, wins: scored.filter((r) => r.margin > 0).length, types: scored.length, wall: Math.round((Date.now() - t0) / 1000), results });
  console.log(line);
  if (out) fs.appendFileSync(out, line + "\n");
}
await browser.close();
