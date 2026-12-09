// Phase 4d shield wall: a seeded two-deep wall (protectors and hoplites) charged by a heavy crowd. Counts, per wall man, how often he is
// braced, how often a braced or wall man topples, and how far the wall moves; prints the balance log.
//   node wall-trace.mjs <physics mode> [seconds] [charge set: heavy|light]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [mode = "full", secs = "10", set = "heavy"] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = 0x4d4f5642;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
});
await page.routeWebSocket(/.*/, () => {});
await page.goto(`http://localhost:5173/MOVBattle/?art=wood&physics=${mode}`, { waitUntil: "load", timeout: 120000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 120000 });
const out = await page.evaluate(async ([SECS, SET]) => {
  await window.artReady;
  const g = window.game; g.skipTitleIntro();
  g.resetBattle(); g.resetClock();
  const wall = ["tribal.protector", "ancient.hoplite"];
  const charge = SET === "light" ? ["farmer.farmer", "farmer.halfling", "tribal.clubber"] : ["viking.berserker", "tribal.clubber", "tribal.chieftain", "medieval.knight"];
  for (let i = 0; i < 8; i++) { g.spawnUnit(wall[0], 0, { x: -3, z: -2.2 + i * 0.6 }); g.spawnUnit(wall[1], 0, { x: -4, z: -1.9 + i * 0.6 }); }
  for (let i = 0; i < 24; i++) g.spawnUnit(charge[i % charge.length], 1, { x: 5 + (i % 3) * 1.2, z: -3.5 + Math.floor(i / 3) * 1 });
  g.balanceLog(true);
  g.startBattleImmediate();
  const men = g.listLiveUnits().filter((u) => u.team === 0);
  const start = new Map(men.map((u) => [u, [u.position.x, u.position.z]]));
  const was = new Map(men.map((u) => [u, false]));
  let steps = 0, bracedSteps = 0, aliveSteps = 0, topples = 0, bracedTopples = 0, linkedSteps = 0, links = 0;
  const n = Math.round(+SECS * 10);
  for (let s = 0; s < n; s++) {
    window.advanceTime(100);
    steps++;
    for (const u of men) {
      if (u.isDead) continue;
      aliveSteps++;
      if (u.wallBraced) bracedSteps++;
      const k = u.wallLinks?.length ?? 0;
      if (k > 0) { linkedSteps++; links += k; }
      const down = u.isToppled || u.isDowned;
      if (down && !was.get(u)) { topples++; if (u.__wasBraced) bracedTopples++; }
      was.set(u, down);
      u.__wasBraced = u.wallBraced;
    }
  }
  const alive = men.filter((u) => !u.isDead);
  const moved = alive.map((u) => Math.hypot(u.position.x - start.get(u)[0], u.position.z - start.get(u)[1])).sort((a, b) => a - b);
  const enemies = g.listLiveUnits().filter((u) => u.team === 1).length;
  return { mode: SET, wallAlive: alive.length, enemiesAlive: enemies, bracedShare: +(bracedSteps / Math.max(1, aliveSteps)).toFixed(3), meanLinks: linkedSteps ? +(links / linkedSteps).toFixed(2) : 0, topples, bracedTopples, movedMedian: moved.length ? +moved[moved.length >> 1].toFixed(2) : null, balance: g.balanceLog() };
}, [secs, set]);
console.log(JSON.stringify(out));
await browser.close();
