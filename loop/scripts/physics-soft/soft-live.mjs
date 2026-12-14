// The soft living's cost as a player meets it: a big battle run by the game's own loop in a real browser window on the machine's graphics
// card, with and without it, counting the frames drawn. (Opens a window for the length of the run.)
//   node soft-live.mjs [a side] [seconds]      PARAMS=<url query>, SOFT=0,1 picks the url values compared ("default" is no soft param at all)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const side = +(process.argv[2] ?? 64), seconds = +(process.argv[3] ?? 10);
const cases = (process.env.SOFT ?? "0,1").split(",");
import { gameServer } from "./server.mjs";
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: false, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--window-size=1300,800"] });
for (const soft of cases) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(`${gameUrl}?${process.env.PARAMS ?? "art=wood&physics=full"}${soft === "default" ? "" : `&soft=${soft}`}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.bringToFront();
  await page.evaluate(async (side) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle();
    const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector", "medieval.squire", "dynasty.samurai"];
    const blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling", "tribal.clubber", "medieval.knight"];
    for (let i = 0; i < side; i++) {
      g.spawnUnit(red[i % 8], 0, { x: -4 - Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
      g.spawnUnit(blue[i % 8], 1, { x: 4 + Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
    }
    g.frameCamera({ x: 0, y: 0.6, z: 0 }, 16, -Math.PI / 2 + 0.5, 0.95);
    g.startBattleImmediate();
  }, side);
  console.log(`soft=${soft}`);
  for (let t = 0; t < seconds; t += 2.5) {
    const out = await page.evaluate(() => new Promise((done) => {
      const gaps = []; let last = performance.now(); const until = last + 2500; const w0 = window.game.getWorldTime();
      const tick = (now) => { gaps.push(now - last); last = now; if (now < until) requestAnimationFrame(tick); else { gaps.sort((a, b) => a - b); let men = 0; try { men = window.game.softReport().men; } catch { /* none */ } done({ speed: (window.game.getWorldTime() - w0) / 2.5, fps: gaps.length / 2.5, p95: gaps[Math.floor(gaps.length * 0.95)], live: window.game.listLiveUnits().length, men }); } };
      requestAnimationFrame(tick);
    }));
    console.log(`  ${(t + 2.5).toFixed(1)} s: ${out.fps.toFixed(1)} frames a second (95th gap ${out.p95.toFixed(0)} ms), battle at ${out.speed.toFixed(2)}x, ${out.live} live, ${out.men} soft`);
  }
  await page.close();
}
await browser.close(); closeServer();
