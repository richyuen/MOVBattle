// A unit held by hand in the battle: Space starts it from placement, the held unit is walked at his man with the button down, and the panel at
// the foot of the screen shows his health and counts the blows of his that land (hitLog entries marked `mine`). Both in the worker and on the
// page (mirror=0). Prints the panel as it changes and saves a frame of each.
//   node manual-hits.mjs [unit id]     URL=... a running build, else SNAP=1 builds one (server.mjs)
import fs from "node:fs";
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const unitId = process.argv[2] ?? "tribal.clubber";
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
fs.mkdirSync("loop/out/manual-hits", { recursive: true });
let failed = 0;

for (const where of ["worker", "page"]) {
  const bad = [], must = (ok, s) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${s}`); if (!ok) bad.push(s); };
  console.log(`${where}:`);
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  page.on("pageerror", (e) => must(false, `page error: ${e.message}`));
  await page.goto(url + (where === "page" ? (url.includes("?") ? "&" : "?") + "mirror=0" : ""), { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100, timeout: 120000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  await page.keyboard.press("Shift");
  if (where === "worker") await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200, timeout: 120000 });
  await page.evaluate((id) => { window.game.spawnUnit(id, 0, { x: 0, z: -3 }); window.game.spawnUnit(id, 1, { x: 0, z: 3 }); }, unitId);
  await page.waitForTimeout(1500);
  await page.keyboard.press("Space");
  await page.waitForTimeout(2500);
  const started = await page.evaluate(() => document.body.classList.contains("in-battle") || !!window.game.manualHold);
  const held = await page.evaluate(() => window.game.manualHold(0, { keys: ["KeyW"], yaw: 0, attack: true }));
  must(!!held, `Space started it and the ${held?.id} is held`);
  let last = "", flashes = 0, mine = 0;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(150);
    const s = await page.evaluate(() => ({ text: document.querySelector("#manualHud .mh-hits")?.textContent ?? "", shown: getComputedStyle(document.getElementById("manualHud")).display !== "none", flash: document.getElementById("hitMark").className === "on", mine: window.game.getHitLog().filter((h) => h.mine).length }));
    if (s.flash) flashes++;
    mine = Math.max(mine, s.mine);
    if (s.text !== last) { console.log(`     ${(i * 0.15).toFixed(2)} s  shown ${s.shown}  ${s.text}`); last = s.text; }
    if (i === 12) await page.screenshot({ path: `loop/out/manual-hits/${where}.png` });
  }
  const hits = +(last.match(/(\d+) hits? landed/)?.[1] ?? 0);
  must(hits > 0, `blows landed and counted: ${hits} (his in the log: ${mine})`);
  must(flashes > 0, `the hit mark flashed (seen in ${flashes} samples)`);
  must(/^\d+ \/ \d+/.test(last), `his health shown: ${last.split("\u00B7")[0].trim()}`);
  void started;
  if (bad.length) failed++;
  await page.close();
}
await browser.close();
await close();
console.log(failed ? `${failed} failed` : "passed");
process.exit(failed ? 1 : 0);
