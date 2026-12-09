// Phase 4e: the same seeded battle under off and full, drawn at the same moments, then laid side by side (off left, full right) in one sheet.
//   node sbs.mjs <out dir>
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const dir = process.argv[2];
const art = process.argv[3] ?? "wood";
const modes = (process.argv[4] ?? "off,full").split(",");
const moments = [1.5, 3, 4.5, 6.5, 9];
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector"];
const blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling"];
for (const mode of modes) {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`http://localhost:5173/MOVBattle/?art=${art}&physics=${mode}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async ([red, blue]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    for (let i = 0; i < 18; i++) {
      g.spawnUnit(red[i % red.length], 0, { x: -4 - Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
      g.spawnUnit(blue[i % blue.length], 1, { x: 4 + Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
    }
    g.frameCamera({ x: 0, y: 0, z: 0 }, 13, -Math.PI / 2 + 0.5, 0.95); g.renderFrames(6);
    g.startBattleImmediate();
  }, [red, blue]);
  await page.screenshot({ path: `${dir}/sbs-warm.png` });
  let t = 0;
  for (const [k, at] of moments.entries()) {
    const ms = Math.round((at - t) * 1000);
    await page.evaluate((ms) => { for (let left = ms; left > 0; left -= 100) window.advanceTime(Math.min(100, left)); window.game.frameCamera({ x: 0, y: 0, z: 0 }, 13, -Math.PI / 2 + 0.5, 0.95); window.game.renderFrames(10); }, ms);
    t = at;
    await page.screenshot({ path: `${dir}/sbs-${art}-${mode}-${k}.png` });
  }
  await page.close();
}
const img = (f) => `data:image/png;base64,${readFileSync(`${dir}/${f}`).toString("base64")}`;
const rows = moments.map((at, k) => `<tr><td class="t">${at} s</td><td><img src="${img(`sbs-${art}-${modes[0]}-${k}.png`)}"></td><td><img src="${img(`sbs-${art}-${modes[1]}-${k}.png`)}"></td></tr>`).join("");
writeFileSync(`${dir}/sbs-${art}.html`, `<html><body style="margin:0;background:#222;color:#eee;font:16px sans-serif"><table cellspacing="4"><tr><td></td><th>${art}: ${modes[0]}</th><th>${art}: ${modes[1]}</th></tr>${rows}</table></body></html>`);
const sheet = await browser.newPage({ viewport: { width: 1510, height: 400 } });
await sheet.goto(`file:///${dir}/sbs-${art}.html`);
await sheet.screenshot({ path: `${dir}/sbs-${art}.png`, fullPage: true });
await browser.close();
console.log(`${dir}/sbs-${art}.png`);
