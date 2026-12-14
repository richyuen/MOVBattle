// The weapon-body prototype to look at: the same seeded small battle recorded live in a real window, once decided by the clock and once
// by the weapon (?swings=body). Writes <out dir>/clock.webm and <out dir>/weapon.webm.
//   node body-clip.mjs <out dir> [seconds]      SNAP=1 builds the working tree; RED=, BLUE= unit ids (comma) and ALL=1 for ?swings=all; FALLS=0 for the old fall rules
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const out = path.resolve(process.argv[2] ?? "loop/out/body-clip"), seconds = +(process.argv[3] ?? 14);
mkdirSync(out, { recursive: true });
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: false, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--window-size=1000,640"] });
const sides = [process.env.RED?.split(",") ?? null, process.env.BLUE?.split(",") ?? null];
for (const [name, mode] of [["clock", "off"], ["weapon", process.env.ALL ? "all" : "body"]]) {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(`${gameUrl}?art=wood&physics=full&swings=${mode}${process.env.FALLS === "0" ? "&falls=0" : ""}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.bringToFront();
  await page.addStyleTag({ content: "body > *:not(canvas) { display: none !important; }" });
  await page.evaluate(async ([reds, blues]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    const red = reds ?? ["tribal.clubber", "medieval.knight", "tribal.clubber", "ancient.hoplite", "medieval.squire"];
    const blue = blues ?? ["medieval.squire", "tribal.clubber", "medieval.squire", "tribal.clubber", "ancient.hoplite"];
    for (let i = 0; i < red.length; i++) g.spawnUnit(red[i], 0, { x: -3, z: -(red.length - 1) * 0.75 + i * 1.5 });
    for (let i = 0; i < blue.length; i++) g.spawnUnit(blue[i], 1, { x: 3, z: -(blue.length - 1) * 0.75 + i * 1.5 });
    g.frameCamera({ x: 0, y: 0.7, z: 0 }, 9, -Math.PI / 2 + 0.35, 1.1);
    g.startBattleImmediate();
    // recorded by the page itself, off its canvas (no encoder to install)
    const rec = new MediaRecorder(document.querySelector("canvas").captureStream(30), { mimeType: "video/webm", videoBitsPerSecond: 4e6 });
    window.__chunks = []; rec.ondataavailable = (e) => window.__chunks.push(e.data);
    window.__rec = rec; rec.start();
  }, sides);
  await page.waitForTimeout(seconds * 1000);
  const b64 = await page.evaluate(() => new Promise((done) => { window.__rec.onstop = async () => { const buf = new Uint8Array(await new Blob(window.__chunks).arrayBuffer()); let str = ""; for (let i = 0; i < buf.length; i += 0x8000) str += String.fromCharCode(...buf.subarray(i, i + 0x8000)); done(btoa(str)); }; window.__rec.stop(); }));
  writeFileSync(path.join(out, name + ".webm"), Buffer.from(b64, "base64"));
  const log = await page.evaluate(() => { const b = window.game.swingLog().body; const all = Object.values(b).flat(); return { strokes: all.length, hits: all.filter((x) => x.hit && !x.stooped).length, grazes: all.filter((x) => x.stooped).length, clashes: all.filter((x) => x.clash).length, live: window.game.listLiveUnits().length }; });
  await context.close();
  console.log(`${name}: ${path.join(out, `${name}.webm`)}  (${log.live} left standing${mode !== "off" ? `; ${log.strokes} strokes, ${log.hits} met a man, ${log.stoopeds} landed by the stoop, ${log.clashes} clashed` : ""})`);
}
await browser.close(); closeServer();
