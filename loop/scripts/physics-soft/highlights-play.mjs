// Highlights (render/highlights.ts) as a player meets them: units put down with the mouse, Space to fight in the worker, then "Watch highlights"
// on the result. Prints the moments chosen, whether the replay was the same battle (its survivors, place and health, against the first time),
// and shots of the replay's cuts. Takes about a minute and a half.
//   node loop/scripts/physics-soft/highlights-play.mjs      URL=... a running build, else SNAP=1 builds one (server.mjs)
import fs from "node:fs";
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
const out = "loop/out/highlights-play";
fs.mkdirSync(out, { recursive: true });
const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
let bad = 0;
const must = (ok, s) => { console.log(`${ok ? "ok  " : "FAIL"} ${s}`); if (!ok) bad++; };
page.on("pageerror", (e) => must(false, `page error: ${e.message}`));
page.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") console.log(`  ${m.type()}: ${m.text().slice(0, 240)}`); });
await page.goto(url, { waitUntil: "load", timeout: 120000 });
await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100, timeout: 120000 });
await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
await page.keyboard.press("Shift");
await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200, timeout: 120000 });
for (const [x, y] of [[300, 250], [270, 290], [320, 310], [250, 240], [290, 200], [500, 250], [530, 290], [480, 310], [550, 240], [510, 200]]) { await page.mouse.click(x, y); await page.waitForTimeout(60); }
const survivors = () => page.evaluate(() => window.game.listLiveUnits().map((u) => `${u.definition.id}@${u.position.x.toFixed(2)},${u.position.z.toFixed(2)}:${Math.round(u.currentHealth)}`).sort());
await page.keyboard.press("Space");
await page.waitForFunction(() => document.getElementById("resultOverlay")?.classList.contains("visible"), undefined, { polling: 200, timeout: 180000 });
const first = await survivors();
const stats = await page.evaluate(() => window.game.mirrorStats());
must(stats.frames > 20 && !stats.why, `the battle was the worker's (${stats.frames} frames${stats.why ? `, ${stats.why}` : ""})`);
const offered = await page.evaluate(() => getComputedStyle(document.getElementById("btnResultHighlights")).display !== "none");
must(offered, "Watch highlights offered");
await page.screenshot({ path: `${out}/result.png` });
if (offered) {
  await page.click("#btnResultHighlights");
  await page.waitForTimeout(400);
  must(await page.evaluate(() => getComputedStyle(document.getElementById("replayBadge")).display !== "none"), "the replay badge shows");
  const t0 = Date.now();
  let n = 0;
  while (!(await page.evaluate(() => document.getElementById("resultOverlay")?.classList.contains("visible"))) && Date.now() - t0 < 120000) {
    await page.waitForTimeout(700);
    if (n < 16) await page.screenshot({ path: `${out}/replay-${String(n++).padStart(2, "0")}.png` });
  }
  must(Date.now() - t0 < 120000, `the replay ended (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const again = await survivors();
  must(JSON.stringify(again) === JSON.stringify(first), `the replay was the same battle (${first.length} survivors the first time, ${again.length} again)`);
  if (JSON.stringify(again) !== JSON.stringify(first)) console.log("  first:", first.slice(0, 6).join(" "), "\n  again:", again.slice(0, 6).join(" "));
  must(await page.evaluate(() => getComputedStyle(document.getElementById("replayBadge")).display === "none"), "the badge is gone after");
}
// a sheet of the replay's frames
const shots = fs.readdirSync(out).filter((f) => f.startsWith("replay-")).sort();
if (shots.length) {
  const p = await browser.newPage({ viewport: { width: 4 * 404, height: Math.ceil(shots.length / 4) * 254 } });
  await p.setContent(`<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(4,400px);gap:4px">${shots.map((f) => `<img width="400" src="data:image/png;base64,${fs.readFileSync(`${out}/${f}`).toString("base64")}">`).join("")}</body>`);
  await p.screenshot({ path: `${out}/replay-sheet.png` });
}
console.log(bad ? `${bad} FAILED` : "all ok");
await browser.close();
close();
process.exit(bad ? 1 : 0);
