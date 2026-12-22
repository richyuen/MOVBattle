// Can a campaign stage be won at all? A wider search than stage-difficulty.mjs, for the stages its single-type armies lose.
//   node loop/scripts/balance/stage-search.mjs <shard> <of> --from <stage-difficulty jsonl> [--url <base>] [--out <file>] [--only <text>] [--secs 120] [--heads 80]
// Serve a frozen build (see score.mjs). For each stage in --from whose best margin is not above 0:
// - every allowed unit type alone, the whole budget, front rows first (stage-difficulty caps a stage at 8 types);
// - the four best types paired, half the budget each, each order (the first in the front rows, the second behind);
// - the best army so far placed from the back of the zones instead of the front;
// - the best of all fought again on three more seeds: a stage counts as winnable only if that mean margin is above 0.
// One line per stage: the best army, its margin, its mean over the extra seeds, and how many armies won. Margins as in stage-difficulty.mjs.
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : d; };
const [shard, of] = [+args[0], +args[1]];
const url = opt("url", "http://localhost:4173/MOVBattle/");
const from = opt("from", null);
const out = opt("out", null);
const only = opt("only", "");
const SECS = +opt("secs", 120), HEADS = +opt("heads", 80), WALL_CAP = 240000, HANG_MS = 360000, PAIR_TOP = 4, RESEEDS = 3;
if (!from) throw new Error("--from <stage-difficulty jsonl> is needed");
const lost = fs.readFileSync(from, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => !r.best || r.best.margin <= 0).map((r) => r.stage)
  .filter((s) => !only || s.includes(only)).sort().filter((_, i) => i % of === shard);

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
for (const stage of lost) {
  const [cid, sid] = stage.split("/");
  const t0 = Date.now();
  const info = await page.evaluate(([cid, sid]) => window.game.checkStage(cid, sid), [cid, sid]);
  if (info.error) { console.error(info.error); continue; }
  const allowed = [...new Set(info.allowedUnitIds)].filter((id) => defs[id]);
  const tried = [];
  const attempt = async (groups, fromBack) => {
    const r = await fight(cid, sid, groups, fromBack, `${stage}|${label(groups, fromBack)}`);
    tried.push({ groups, fromBack, army: label(groups, fromBack), ...r });
  };
  const alone = (id, budget) => ({ unitId: id, count: Math.min(HEADS, Math.floor(budget / defs[id].cost)), radius: defs[id].collisionRadius });
  for (const id of allowed) { const grp = alone(id, info.budget); if (grp.count >= 1) await attempt([grp], false); }
  const singles = tried.filter((t) => t.margin !== undefined).sort((a, b) => b.margin - a.margin).slice(0, PAIR_TOP).map((t) => t.groups[0].unitId);
  for (let i = 0; i < singles.length; i++) for (let j = 0; j < singles.length; j++) {
    if (i === j) continue;
    const a = alone(singles[i], info.budget / 2), b = alone(singles[j], info.budget / 2);
    if (a.count >= 1 && b.count >= 1) await attempt([a, b], false);
  }
  const ranked = () => tried.filter((t) => t.margin !== undefined).sort((a, b) => b.margin - a.margin);
  if (ranked()[0]) await attempt(ranked()[0].groups, true);
  const best = ranked()[0] ?? null;
  let reseeded = null;
  if (best) {
    const margins = [];
    for (let k = 1; k <= RESEEDS; k++) {
      const r = await fight(cid, sid, best.groups, best.fromBack, `${stage}|${best.army}|reseed ${k}`);
      if (r.margin !== undefined) margins.push(r.margin);
    }
    reseeded = margins.length ? +(margins.reduce((s, m) => s + m, 0) / margins.length).toFixed(3) : null;
  }
  const line = JSON.stringify({
    stage, budget: info.budget, allowed: allowed.length, armies: tried.length, wins: tried.filter((t) => t.margin > 0).length,
    best: best ? { army: best.army, margin: best.margin } : null, reseeded, winnable: reseeded !== null && reseeded > 0,
    wall: Math.round((Date.now() - t0) / 1000), tried: tried.map(({ groups, ...t }) => t),
  });
  console.log(line);
  if (out) fs.appendFileSync(out, line + "\n");
}
await browser.close();
