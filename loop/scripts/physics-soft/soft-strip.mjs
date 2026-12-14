// The soft living: one duel, frame by frame, animation above and soft below at the same moments.
//   node soft-strip.mjs <out dir> [red id] [blue id] [from s | hit] [frames] [every steps]
// SWINGS=1: the rows are the clock and the weapon-body prototype (?swings=body), both soft
// from "hit": starts just before the first blow a standing man takes (HIT=n: the nth). KICK=gain,most tunes the hit reaction
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const dir = process.argv[2];
const redId = process.argv[3] ?? "tribal.clubber", blueId = process.argv[4] ?? "medieval.squire";
let from = +(process.argv[5] ?? 0.4);
const atHit = process.argv[5] === "hit", nth = +(process.env.HIT ?? 1), kickTune = process.env.KICK ? process.env.KICK.split(",").map(Number) : null;
const frames = +(process.argv[6] ?? 16), every = +(process.argv[7] ?? 3);
const tag = `${redId.split(".")[1]}-${blueId.split(".")[1]}`;
import { gameServer } from "./server.mjs";
const { url: base, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const cmp = !!process.env.NOKICK;
const label = (soft) => soft === "clock" ? "clock" : soft === "body" ? "weapon body" : soft === "0" ? "animation" : soft === "k0" ? "soft, no hit reaction" : "soft";
const swingRows = !!process.env.SWINGS;
const rows = swingRows ? ["clock", "body"] : cmp ? ["k0", "1"] : ["0", "1"];
for (const soft of atHit ? ["1", ...rows] : rows) {
  const find = atHit && !Number.isFinite(from);
  const page = await browser.newPage({ viewport: { width: 300, height: 260 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${base}?art=wood&physics=full&soft=${soft === "0" ? 0 : 1}${soft === "body" ? "&swings=body" : ""}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.addStyleTag({ content: "body > *:not(canvas) { display: none !important; }" });
  await page.evaluate(async ([redId, blueId, from, find, nth, kickTune, soft]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    g.spawnUnit(redId, 0, { x: -2.5, z: 0 }); g.spawnUnit(blueId, 1, { x: 2.5, z: 0 });
    g.frameCamera({ x: 0, y: 0.8, z: 0 }, 4.2, -Math.PI / 2, 1.25); g.renderFrames(6);
    g.startBattleImmediate();
    if (soft === "k0") g.softKickTune(0, 12); else if (kickTune) g.softKickTune(...kickTune);
    if (find) { let i = 0; for (; i < 1800 && g.softReport().kicks < nth; i++) { window.advanceTime(1000 / 60); g.renderFrames(1); } return i / 60; }
    for (let i = 0; i < Math.round(from * 60); i++) { window.advanceTime(1000 / 60); g.renderFrames(1); }
    return 0;
  }, [redId, blueId, from, find, nth, kickTune, soft]).then((t) => { if (find) { from = Math.max(0, t - 0.1); console.log(`blow ${nth} at ${t.toFixed(2)} s`); } });
  if (find) { await page.close(); continue; }
  await page.screenshot({ path: `${dir}/warm.png` }); // the first shot of a page comes out blank
  for (let k = 0; k < frames; k++) {
    const rep = await page.evaluate((every) => { for (let i = 0; i < every; i++) { window.advanceTime(1000 / 60); window.game.renderFrames(1); } const r = window.game.softReport(); r.heads = [0, 1].map((i) => { const tr = window.game.softTrace(i); return tr ? `${tr.id.split(".")[1]} head ${(tr.off[6] * 100).toFixed(0)},${(tr.off[7] * 100).toFixed(0)},${(tr.off[8] * 100).toFixed(0)}` : "-"; }).join(" | "); const us = window.game.listLiveUnits(); const cx = us.reduce((a, u) => a + u.position.x, 0) / Math.max(1, us.length); window.game.frameCamera({ x: cx, y: 0.8, z: 0 }, 4.2, -Math.PI / 2, 1.25); window.game.renderFrames(2); return r; }, every);
    if (soft !== "0") console.log(`${soft === "k0" ? "no kick " : ""}${(from + (k + 1) * every / 60).toFixed(2)} s kicks ${rep.kicks} last ${rep.kickLast} m/s cm x,y,z: ${rep.heads}`);
    await page.screenshot({ path: `${dir}/strip-${tag}-${soft}-${k}.png` });
  }
  await page.close();
}
const img = (f) => `data:image/png;base64,${readFileSync(`${dir}/${f}`).toString("base64")}`;
const per = 6;
let html = "";
for (let r = 0; r * per < frames; r++) {
  for (const soft of rows) {
    html += `<tr><th>${label(soft)}</th>`;
    for (let k = r * per; k < Math.min(frames, (r + 1) * per); k++) html += `<td><img width="300" src="${img(`strip-${tag}-${soft}-${k}.png`)}"><div>${(from + (k + 1) * every / 60).toFixed(2)} s</div></td>`;
    html += "</tr>";
  }
}
writeFileSync(`${dir}/strip-${tag}.html`, `<html><body style="margin:0;background:#222;color:#eee;font:13px sans-serif"><table cellspacing="2">${html}</table></body></html>`);
const sheet = await browser.newPage({ viewport: { width: per * 304 + 90, height: 400 } });
await sheet.goto(`file:///${dir}/strip-${tag}.html`);
await sheet.screenshot({ path: `${dir}/strip-${tag}.png`, fullPage: true });
await browser.close(); closeServer();
console.log(`${dir}/strip-${tag}.png`);
