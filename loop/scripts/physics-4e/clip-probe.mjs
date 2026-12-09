// How closely men stand in a seeded 18 v 18 melee (sbs.mjs's), per art style and physics mode: every 0.5 s for 9 s, each living man's
// nearest living neighbour, as root distance over the two men's collision radii summed. Low ratios are men drawn inside each other.
//   node clip-probe.mjs <art> <mode> [seed]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [art = "wood", mode = "off", seedArg = "0x4d4f5642"] = process.argv.slice(2);
const seed = Number(seedArg);
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript((seed) => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = seed;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}, seed);
await page.routeWebSocket(/.*/, () => {});
await page.goto(`http://localhost:5173/MOVBattle/?art=${art}&physics=${mode}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
const out = await page.evaluate(async () => {
  await window.artReady;
  const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector"];
  const blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling"];
  const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
  for (let i = 0; i < 18; i++) {
    g.spawnUnit(red[i % red.length], 0, { x: -4 - Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
    g.spawnUnit(blue[i % blue.length], 1, { x: 4 + Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
  }
  g.startBattleImmediate();
  const ratios = [], ally = [], enemy = [];
  for (let s = 0; s < 18; s++) {
    window.advanceTime(500);
    const live = g.listLiveUnits().filter((u) => !u.linkedParent && !u.isToppled && !u.isDowned);
    for (const u of live) {
      let best = Infinity, team = 0;
      for (const v of live) {
        if (v === u) continue;
        const d = Math.hypot(u.position.x - v.position.x, u.position.z - v.position.z) / (u.definition.collisionRadius + v.definition.collisionRadius);
        if (d < best) { best = d; team = v.team === u.team ? 0 : 1; }
      }
      if (best < Infinity) { ratios.push(best); (team ? enemy : ally).push(best); }
    }
  }
  const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b.length ? +b[Math.floor(b.length * p)].toFixed(2) : null; };
  const share = (a, v) => +(a.filter((x) => x < v).length / Math.max(1, a.length)).toFixed(3);
  return { n: ratios.length, median: q(ratios, 0.5), p10: q(ratios, 0.1), under07: share(ratios, 0.7), under05: share(ratios, 0.5), allyMedian: q(ally, 0.5), enemyMedian: q(enemy, 0.5) };
});
console.log(JSON.stringify({ art, mode, seed, ...out }));
await browser.close();
