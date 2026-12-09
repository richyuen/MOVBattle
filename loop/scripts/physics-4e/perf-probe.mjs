// Phase 4e speed check: 100 against 100 wood humanoids, 20 s of battle, the time the battle's 1/60 s steps take (each second's 60 steps
// timed, its one render timed apart and taken off), under the given physics mode. The plan's limit: 200 humanoids hold 60 fps on desktop.
//   node perf-probe.mjs <mode> [art]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [mode = "full", art = "wood"] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = 0x4d4f5642;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
});
await page.routeWebSocket(/.*/, () => {});
await page.goto(`http://localhost:5173/MOVBattle/?art=${art}&physics=${mode}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
const out = await page.evaluate(async () => {
  await window.artReady;
  const types = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector", "medieval.squire", "dynasty.samurai", "medieval.archer", "ancient.shield_bearer"];
  const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
  for (let i = 0; i < 100; i++) {
    g.spawnUnit(types[i % types.length], 0, { x: -5 - Math.floor(i / 10) * 1.2, z: -6 + (i % 10) * 1.3 });
    g.spawnUnit(types[(i + 3) % types.length], 1, { x: 5 + Math.floor(i / 10) * 1.2, z: -6 + (i % 10) * 1.3 });
  }
  g.startBattleImmediate();
  const perStep = [];
  const R = window.__ragdolls;
  for (let s = 0; s < 20; s++) {
    const t0 = performance.now(); window.advanceTime(1000); const t1 = performance.now();
    g.renderFrames(1); const t2 = performance.now();
    perStep.push((t1 - t0 - (t2 - t1)) / 60);
  }
  const sorted = [...perStep].sort((a, b) => a - b);
  return { meanMs: +(perStep.reduce((a, b) => a + b, 0) / perStep.length).toFixed(2), worstSecondMs: +sorted[sorted.length - 1].toFixed(2), live: g.listLiveUnits().length, solverMs: R ? +(R.stats.stepMs / 1200).toFixed(2) : null, livingMs: R ? +(R.stats.livingMs / 1200).toFixed(2) : null };
});
console.log(JSON.stringify({ mode, art, ...out }));
await browser.close();
