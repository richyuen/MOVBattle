// What a unit's kit does in a fight: its attacks, hits and damage against hoplites, second by second.
//   node loop/scripts/balance/kit-probe.mjs <id>[:count] [--vs <id>:<count>] [--escort <id>:<count>] [--secs 30] [--url <base>]
// Per second: the enemy health lost, how many of the unit are standing, the nearest of them to an enemy, and the hit and ability log
// entries the unit's type made. For a kit that health and damage cannot fix: does it attack at all, does it hit, what does a hit do.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const [spec] = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"));
const [id, countArg] = spec.split(":");
const [vsId, vsCount] = opt("--vs", "ancient.hoplite:8").split(":");
const escort = opt("--escort", null)?.split(":");
const secs = +opt("--secs", "30");
const BASE = opt("--url", "http://127.0.0.1:4190/MOVBattle/");

const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${BASE}?headless=1&art=wood&mapart=wood`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
const r = await page.evaluate(async ([id, countArg, vsId, vsCount, esc, secs]) => {
  await window.artReady;
  const g = window.game; g.skipTitleIntro();
  let seed = 12345;
  Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  g.resetBattle(); g.resetClock(); g.restartIds();
  const def = g.listUnitDefinitions().find((d) => d.id === id);
  const count = countArg ? +countArg : Math.max(1, Math.round(1500 / def.cost));
  for (let i = 0; i < count; i++) g.spawnUnit(id, 0, { x: -8 - Math.floor(i / 8) * 1.4, z: -4.9 + (i % 8) * 1.4 });
  for (let i = 0; i < +vsCount; i++) g.spawnUnit(vsId, 1, { x: 8 + Math.floor(i / 8) * 1.4, z: -4.9 + (i % 8) * 1.4 });
  if (esc) for (const team of [0, 1]) for (let i = 0; i < +esc[1]; i++) g.spawnUnit(esc[0], team, { x: (team ? 1 : -1) * 4.5, z: (i - (+esc[1] - 1) / 2) * 1.2 });
  const mine = g.listLiveUnits().filter((u) => u.team === 0 && u.definition.id === id);
  const enemies = g.listLiveUnits().filter((u) => u.team === 1);
  const enemyHp = () => enemies.reduce((s, u) => s + Math.max(0, u.isDead ? 0 : u.currentHealth), 0);
  const hp0 = enemyHp(), max0 = enemies.reduce((s, u) => s + u.maxHealth, 0);
  g.clearHitLog?.(); g.clearAbilityLog?.();
  const lines = [];
  g.startBattleImmediate();
  let hits = 0, abil = 0;
  const kinds = {};
  for (let s = 0; s < secs; s++) {
    const before = enemyHp();
    window.advanceTime(1000);
    const live = mine.filter((u) => !u.isDead);
    const foes = enemies.filter((u) => !u.isDead);
    let near = Infinity;
    for (const u of live) for (const e of foes) near = Math.min(near, Math.hypot(u.position.x - e.position.x, u.position.z - e.position.z));
    const hl = g.getHitLog().filter((h) => h.attackerUnit === id);
    const al = g.getAbilityLog().filter((a) => a.unit === id);
    const newHits = hl.length - hits, newAbil = al.length - abil;
    for (const a of al.slice(abil)) kinds[a.kind] = (kinds[a.kind] ?? 0) + 1;
    hits = hl.length; abil = al.length;
    lines.push(`${String(s + 1).padStart(2)}s  enemy -${Math.round(before - enemyHp())}  mine ${live.length}/${count}  foes ${foes.length}  near ${near === Infinity ? "-" : near.toFixed(1)}  hits +${newHits}  abilities +${newAbil}`);
    if (!live.length || !foes.length) break;
  }
  return { count, cost: def.cost, maxHealth: mine[0]?.maxHealth, hp0, max0, dealt: Math.round(hp0 - enemyHp()), hits, kinds, lines, def: { archetype: def.archetype, attackProfileId: def.attackProfileId, damageMultiplier: def.damageMultiplier, cooldownMultiplier: def.cooldownMultiplier, engageRange: def.engageRange } };
}, [id, countArg, vsId, vsCount, escort, secs]);
console.log(`${id} x${r.count} (cost ${r.cost}, health ${Math.round(r.maxHealth)} each) v ${vsId} x${vsCount} (health ${Math.round(r.max0)}): dealt ${r.dealt}, hits ${r.hits}, abilities ${JSON.stringify(r.kinds)}`);
console.log(JSON.stringify(r.def));
for (const l of r.lines) console.log(l);
await browser.close();
