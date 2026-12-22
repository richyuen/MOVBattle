// How a summoner's damage splits between himself and his summons, measured by difference: the same seeded fights run three ways,
// as he is, with his own damage muted, and with his summons' damage muted, and the enemy health lost is compared (the hit log carries
// no amounts and misses missiles). Each fight runs a fixed window against an enemy side 1.5x his spend, so it does not run out of targets.
//   node loop/scripts/balance/summon-share.mjs <unit> <summon id> [--url <base>] [--secs 30] [--tune '<json>'] [--seeds 1]
// --tune: patches applied first, { "<id>": { damageMultiplier, maxHealth, cooldownMultiplier } } (game.tuneUnit)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const [unit, summon] = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"));
const BASE = opt("--url", "http://localhost:5173/MOVBattle/");
const secs = +opt("--secs", "30");
const seeds = +opt("--seeds", "1");
const tune = JSON.parse(opt("--tune", "{}"));
const REFS = { "medieval.knight": 650, "viking.berserker": 250, "viking.jarl": 1500, "ancient.hoplite": 180, "renaissance.musketeer": 250 };
const MUTE = 1e-6;

const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ viewport: { width: 500, height: 400 } });
await context.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
const page = await context.newPage();
page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${BASE}?art=wood&mapart=wood`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
const base = await page.evaluate(([u, s]) => {
  const d = window.game.listUnitDefinitions();
  const of = (id) => d.find((x) => x.id === id);
  return { unit: of(u), summon: of(s) };
}, [unit, summon]);
const dm = (id) => tune[id]?.damageMultiplier ?? base[id === unit ? "unit" : "summon"].damageMultiplier ?? 1;

function fight(variant, ref, side, seed) {
  const patch = { ...tune };
  if (variant === "self-muted") patch[unit] = { ...(patch[unit] ?? {}), damageMultiplier: MUTE };
  if (variant === "summons-muted") patch[summon] = { ...(patch[summon] ?? {}), damageMultiplier: MUTE };
  for (const id of [unit, summon]) patch[id] = { damageMultiplier: dm(id), ...(patch[id] ?? {}) };
  return page.evaluate(([unit, summon, ref, refCost, cost, side, seed, secs, patch]) => {
    const g = window.game;
    for (const [id, p] of Object.entries(patch)) g.tuneUnit(id, p);
    let h = 2166136261;
    for (const ch of `${unit}|${ref}|${side}|${seed}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    let s = h >>> 0;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    g.resetBattle(); g.resetClock(); g.restartIds();
    const us = side, them = 1 - side;
    g.spawnUnit(unit, us, { x: us === 0 ? -8 : 8, z: 0 });
    const m = Math.max(1, Math.round((cost * 1.5) / refCost));
    for (let i = 0; i < m; i++) g.spawnUnit(ref, them, { x: (them === 0 ? -8 : 8) + (them === 0 ? -1 : 1) * Math.floor(i / 8) * 1.4, z: -4.9 + (i % 8) * 1.4 });
    const foes = () => g.listLiveUnits().filter((x) => x.team === them && !x.linkedParent);
    const max0 = foes().reduce((a, x) => a + x.maxHealth, 0);
    window.game.simulation?.abilityLog && (window.game.simulation.abilityLog.length = 0);
    g.startBattleImmediate();
    let t = 0;
    for (; t < secs; t++) {
      window.advanceTime(1000);
      if (!g.listLiveUnits().some((x) => x.team === us && !x.linkedParent) || foes().length === 0) break;
    }
    const left = foes().reduce((a, x) => a + Math.max(0, x.currentHealth), 0);
    return { dealt: Math.round(max0 - left), secs: t + 1, foes: m };
  }, [unit, summon, ref, REFS[ref], base.unit.cost, side, seed, secs, patch]);
}

const sums = { full: 0, "self-muted": 0, "summons-muted": 0 };
for (const ref of Object.keys(REFS)) for (let side = 0; side < 2; side++) for (let seed = 0; seed < seeds; seed++) {
  const row = {};
  for (const v of Object.keys(sums)) { const r = await fight(v, ref, side, seed); row[v] = r.dealt; sums[v] += r.dealt; row.secs ??= r.secs; }
  console.log(JSON.stringify({ ref, side, seed, ...row }));
}
const self = sums["summons-muted"], theirs = sums["self-muted"];
console.log(JSON.stringify({ unit, summon, tune, total: sums.full, self, summons: theirs, summonShare: +(theirs / Math.max(1, self + theirs)).toFixed(3) }));
await browser.close();
