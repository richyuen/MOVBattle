// Phase 4d shield wall in isolation: one wheelbarrow charges (a) a lone protector, (b) a two-man wall, (c) the middle of an eight-wide wall,
// (d) its end man. Per case and seed: whether the man charged topples in 3 s, how many wall men topple, and the wall-path counts.
//   node wall-probe.mjs <physics mode> [seeds]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [mode = "full", seedsArg = "4"] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const rows = [];
for (let seed = 1; seed <= +seedsArg; seed++) {
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript((seed) => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642 + seed * 7919;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }, seed);
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`http://localhost:5173/MOVBattle/?art=wood&physics=${mode}`, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 120000 });
  const out = await page.evaluate(async () => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro();
    const cases = { lone: { n: 1, aim: 0 }, pair: { n: 2, aim: 0 }, middle: { n: 8, aim: 3 }, end: { n: 8, aim: 7 } };
    const res = {};
    for (const [name, c] of Object.entries(cases)) {
      g.resetBattle(); g.resetClock();
      const z0 = -(c.n - 1) * 0.3;
      for (let i = 0; i < c.n; i++) g.spawnUnit("tribal.protector", 0, { x: 0, z: z0 + i * 0.6 });
      const aimZ = z0 + c.aim * 0.6 + (name === "end" ? 0.15 : 0);
      g.spawnUnit("farmer.wheelbarrow", 1, { x: -9, z: aimZ });
      g.balanceLog(true);
      g.startBattleImmediate();
      const men = g.listLiveUnits().filter((u) => u.team === 0).sort((a, b) => a.position.z - b.position.z);
      const target = men[c.aim];
      const fell = new Set();
      let targetFell = false, bracedMax = 0, links = 0;
      for (let s = 0; s < 30; s++) {
        window.advanceTime(100);
        bracedMax = Math.max(bracedMax, men.filter((u) => u.wallBraced).length);
        links = Math.max(links, target.wallLinks?.length ?? 0);
        for (const u of men) if (u.isToppled || u.isDowned) { fell.add(u); if (u === target) targetFell = true; }
      }
      const log = g.balanceLog();
      res[name] = { targetFell, fell: fell.size, bracedMax, targetLinks: links, wallShares: log.wallShares, wallTopples: log.wallTopples };
    }
    return res;
  });
  rows.push({ seed, ...out });
  await page.close();
}
for (const r of rows) console.log(JSON.stringify(r));
await browser.close();
