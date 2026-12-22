// What budget does each campaign stage need? The rule (user, 2026-12-16): a stage gives at least 10% over what the best army found needs to barely win.
//   node loop/scripts/balance/stage-budget.mjs <shard> <of> [--url <base>] [--out <file>] [--only <text>] [--secs 120] [--heads 80] [--scales 1,1.2,...] [--types id,id]
// Serve a frozen build (see score.mjs). For each stage, at budget x SCALES[0] (1/1.1) and then up the ladder until an army wins:
// - every allowed unit type alone, the whole budget, front rows first (on later steps only the TOP best of the step before);
// - the four best types paired, half the budget each, each order; the best army so far placed from the back;
// - the best of all fought again on three more seeds: the step wins only if that mean margin is above 0.
// One line per stage: the first winning scale, the army, and the budget the rule asks for, max(budget, 1.1 x scale x budget rounded up to 50).
// A stage that already wins at 1/1.1 needs no change. Fights as in stage-search.mjs (same placement, seeds and margins).
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : d; };
const [shard, of] = [+args[0], +args[1]];
const url = opt("url", "http://localhost:4173/MOVBattle/");
const out = opt("out", null);
const only = opt("only", "");
const SECS = +opt("secs", 120), HEADS = +opt("heads", 80), WALL_CAP = 240000, HANG_MS = 360000, PAIR_TOP = 4, RESEEDS = +opt("reseeds", 3), TOP = 8;
const SCALES = opt("scales", null)?.split(",").map(Number) ?? [1 / 1.1, 1, 1.05, 1.1, 1.2, 1.35, 1.5, 1.75, 2, 2.5, 3, 4];
const TYPES = opt("types", null)?.split(","); // fight only these types (and keep them all on every step)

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

/** One fight: `groups` placed in turn on the zones' spots (front rows first, or back rows first with fromBack), seeded by `tag` */
async function fight(cid, sid, groups, fromBack, tag) {
  const run = page.evaluate(([cid, sid, groups, fromBack, tag, SECS, WALL_CAP]) => {
    const g = window.game;
    let h = 2166136261;
    for (const ch of tag) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    let seed = h >>> 0;
    Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    g.restartIds();
    g.checkStage(cid, sid);
    g.resetClock();
    const map = g.describeMapLayout();
    const zones = (map.placementZones.length ? map.placementZones : map.zones).filter((z) => z.team === 0);
    const radius = Math.max(...groups.map((x) => x.radius));
    // the placement validator's rules (map/placementValidator.ts), as stage-difficulty.mjs reads them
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
    const step = Math.max(1.1, 2 * radius + 0.3);
    const spots = [];
    for (const q of zones) for (let x = q.x + q.w / 2 - radius; x >= q.x - q.w / 2 + radius; x -= step) for (let z = q.z - q.d / 2 + radius; z <= q.z + q.d / 2 - radius; z += step) spots.push({ x, z });
    spots.sort((a, b) => (fromBack ? a.x - b.x : b.x - a.x) || Math.abs(a.z) - Math.abs(b.z));
    const placed = [];
    let at = 0;
    for (const grp of groups) {
      let n = 0;
      for (; at < spots.length && n < grp.count; at++) {
        const s = spots[at];
        if (!free(s.x, s.z, placed)) continue;
        placed.push(s);
        g.spawnUnit(grp.unitId, 0, { x: +s.x.toFixed(2), z: +s.z.toFixed(2) }, { role: "placed", countsTowardVictory: true });
        n++;
      }
    }
    const counted = () => g.listLiveUnits().filter((x) => !x.linkedParent);
    const max = (t) => counted().filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0);
    const m0 = max(0), m1 = max(1);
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
    return { placed: placed.length, margin: +(hp(0) / Math.max(1, m0) - hp(1) / Math.max(1, m1)).toFixed(3), secs: secs + 1, ...(timedOut ? { timedOut: true } : {}) };
  }, [cid, sid, groups, fromBack, tag, SECS, WALL_CAP]);
  const r = await Promise.race([run, new Promise((res) => setTimeout(() => res(null), HANG_MS))]);
  if (r) return r;
  console.error(`HUNG ${cid}/${sid} ${tag}`);
  await page.close().catch(() => {});
  page = await freshPage();
  return { hung: true };
}

const label = (groups, fromBack) => groups.map((x) => `${x.count} ${x.unitId}`).join(" + ") + (fromBack ? " (from the back)" : "");
const stages = (await page.evaluate(() => window.game.listCampaigns().flatMap((c) => c.scenarios.map((s) => `${c.id}/${s.id}`))))
  .filter((s) => !only || s.includes(only)).sort().filter((_, i) => i % of === shard);
for (const stage of stages) {
  const [cid, sid] = stage.split("/");
  const t0 = Date.now();
  const info = await page.evaluate(([cid, sid]) => window.game.checkStage(cid, sid), [cid, sid]);
  if (info.error) { console.error(info.error); continue; }
  let types = [...new Set(info.allowedUnitIds)].filter((id) => defs[id] && (!TYPES || TYPES.includes(id)));
  const steps = [];
  let found = null;
  for (const scale of SCALES) {
    const budget = info.budget * scale;
    const tried = [];
    const attempt = async (groups, fromBack) => {
      const r = await fight(cid, sid, groups, fromBack, `${stage}|${scale.toFixed(3)}|${label(groups, fromBack)}`);
      tried.push({ groups, fromBack, army: label(groups, fromBack), ...r });
    };
    const alone = (id, b) => ({ unitId: id, count: Math.min(HEADS, Math.floor(b / defs[id].cost)), radius: defs[id].collisionRadius });
    for (const id of types) { const grp = alone(id, budget); if (grp.count >= 1) await attempt([grp], false); }
    const ranked = () => tried.filter((t) => t.margin !== undefined).sort((a, b) => b.margin - a.margin);
    const singles = ranked().slice(0, PAIR_TOP).map((t) => t.groups[0].unitId);
    for (let i = 0; i < singles.length; i++) for (let j = 0; j < singles.length; j++) {
      if (i === j) continue;
      const a = alone(singles[i], budget / 2), b = alone(singles[j], budget / 2);
      if (a.count >= 1 && b.count >= 1) await attempt([a, b], false);
    }
    if (ranked()[0]) await attempt(ranked()[0].groups, true);
    const best = ranked()[0] ?? null;
    let reseeded = null;
    if (best) {
      const margins = [];
      for (let k = 1; k <= RESEEDS; k++) {
        const r = await fight(cid, sid, best.groups, best.fromBack, `${stage}|${scale.toFixed(3)}|${best.army}|reseed ${k}`);
        if (r.margin !== undefined) margins.push(r.margin);
      }
      reseeded = margins.length ? +(margins.reduce((s, m) => s + m, 0) / margins.length).toFixed(3) : null;
    }
    steps.push({ scale: +scale.toFixed(3), budget: Math.round(budget), armies: tried.length, wins: tried.filter((t) => t.margin > 0).length, best: best ? { army: best.army, margin: best.margin } : null, reseeded });
    console.error(`${stage} x${scale.toFixed(3)} (${Math.round(budget)}): ${best?.army} ${best?.margin} reseeded ${reseeded}`);
    if (reseeded !== null && reseeded > 0) { found = { scale, army: best.army, reseeded }; break; }
    // later steps refight only the best types of this one
    const keep = [...new Set(tried.filter((t) => t.margin !== undefined && t.groups.length === 1).sort((a, b) => b.margin - a.margin).map((t) => t.groups[0].unitId))].slice(0, TOP);
    if (keep.length && !TYPES) types = keep;
  }
  const needed = found ? Math.ceil((1.1 * found.scale * info.budget) / 50 - 1e-9) * 50 : null;
  const line = JSON.stringify({
    stage, budget: info.budget, allowed: new Set(info.allowedUnitIds).size, okAsIs: !!found && found.scale < 1 / 1.1 + 1e-6,
    winScale: found ? +found.scale.toFixed(3) : null, army: found?.army ?? null, reseeded: found?.reseeded ?? null,
    newBudget: found ? Math.max(info.budget, needed) : null, wall: Math.round((Date.now() - t0) / 1000), steps,
  });
  console.log(line);
  if (out) fs.appendFileSync(out, line + "\n");
}
await browser.close();
