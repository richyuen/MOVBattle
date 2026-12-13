// What the soft living costs: one big seeded battle (64 a side) drawn frame by frame with and without it, on the machine's own graphics card
// (not the software renderer the other scripts use, whose timings say nothing about a player's). Prints ms per frame over each 2.5 s.
//   node soft-bench.mjs [a side] [seconds]      SOFT=0,1 picks the url values compared (default "0,1"; "default" is no soft param at all)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const side = +(process.argv[2] ?? 64), seconds = +(process.argv[3] ?? 10);
const cases = (process.env.SOFT ?? "0,1").split(",");
import { gameServer } from "./server.mjs";
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
for (const soft of cases) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${gameUrl}?art=wood&physics=full${soft === "default" ? "" : `&soft=${soft}`}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  const card = await page.evaluate(async (side) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector", "medieval.squire", "dynasty.samurai"];
    const blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling", "tribal.clubber", "medieval.knight"];
    for (let i = 0; i < side; i++) {
      g.spawnUnit(red[i % 8], 0, { x: -4 - Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
      g.spawnUnit(blue[i % 8], 1, { x: 4 + Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
    }
    g.frameCamera({ x: 0, y: 0.6, z: 0 }, 16, -Math.PI / 2 + 0.5, 0.95); g.renderFrames(6);
    g.startBattleImmediate();
    const gl = document.createElement("canvas").getContext("webgl2"), info = gl?.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
  }, side);
  console.log(`soft=${soft}  (${card})`);
  const all = [];
  for (let t = 0; t < seconds; t += 2.5) {
    const out = await page.evaluate(() => {
      const g = window.game, n = 150, times = []; let step = 0;
      for (let i = 0; i < n; i++) { const t0 = performance.now(); window.advanceTime(1000 / 60); const t1 = performance.now(); g.renderFrames(1); times.push(performance.now() - t0); step += t1 - t0; }
      times.sort((a, b) => a - b);
      let men = 0; try { men = g.softReport().men; } catch { /* none */ }
      return { step: step / n, mean: times.reduce((a, b) => a + b, 0) / n, p95: times[Math.floor(n * 0.95)], live: g.listLiveUnits().length, men };
    });
    all.push(out.mean);
    console.log(`  ${(t + 2.5).toFixed(1)} s: ${out.mean.toFixed(2)} ms a frame (95th ${out.p95.toFixed(1)}; the battle step ${out.step.toFixed(1)}, drawing ${(out.mean - out.step).toFixed(1)}), ${out.live} live, ${out.men} soft`);
  }
  console.log(`  whole battle: ${mean(all).toFixed(2)} ms a frame`);
  await page.close();
}
await browser.close(); closeServer();
