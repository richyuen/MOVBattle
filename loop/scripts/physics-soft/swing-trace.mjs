// One duel, frame by frame (1/60 s): how fast the red man's drawn weapon hand and weapon tip move, where his attack stands and when blows
// land. For finding what makes a swing hard to follow: a hand that crosses its whole arc in two or three frames, a pose that jumps in one.
// The pose is read as the frame is drawn, so with soft=1 it is the soft body's.
//   node swing-trace.mjs [red id] [blue id] [seconds] [url params] [rows: all|none]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const redId = process.argv[2] ?? "tribal.clubber", blueId = process.argv[3] ?? "medieval.squire";
const seconds = +(process.argv[4] ?? 6), params = process.argv[5] ?? "physics=full&soft=0", show = process.argv[6] ?? "all";
import { gameServer } from "./server.mjs";
const { url: base, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 300, height: 260 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = 0x4d4f5642;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
});
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${base}?art=wood&${params}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
const rows = await page.evaluate(async ([redId, blueId, seconds]) => {
  await window.artReady;
  const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
  g.spawnUnit(redId, 0, { x: -2.5, z: 0 }); g.spawnUnit(blueId, 1, { x: 2.5, z: 0 });
  g.renderFrames(4);
  const red = g.listLiveUnits().find((u) => u.team === 0);
  const hand = red.body.rightHand;
  const scene = hand.getScene();
  const force = (node) => { const chain = []; for (let n = node; n; n = n.parent) if (n.computeWorldMatrix) chain.unshift(n); for (const n of chain) n.computeWorldMatrix(true); };
  // The weapon: the mesh hung from the hand that reaches farthest from it; its tip, each frame, the corner of its box farthest from the hand
  let weapon = null, reach = 0, corner = null;
  force(hand);
  for (const m of hand.getChildMeshes(false)) {
    force(m);
    m.getBoundingInfo().boundingBox.vectorsWorld.forEach((v, k) => { const d = v.subtract(hand.getAbsolutePosition()).length(); if (d > reach) { reach = d; weapon = m; corner = m.getBoundingInfo().boundingBox.vectors[k].clone(); } });
  }
  let drawn = null;
  scene.onBeforeCameraRenderObservable.add(() => {
    force(hand);
    const h = hand.getAbsolutePosition().clone();
    let t = h;
    if (weapon) { force(weapon); t = h.constructor.TransformCoordinates(corner, weapon.getWorldMatrix()); }
    drawn = { h, t };
  });
  g.startBattleImmediate();
  const out = [];
  let last = null;
  for (let i = 0; i < seconds * 60; i++) {
    window.advanceTime(1000 / 60); g.renderFrames(1);
    if (red.isDead || !drawn) break;
    const { h, t } = drawn;
    const r = red.body.root.position;
    const a = red.animator;
    const up = !red.isToppled && !red.isDowned && !red.isRecovering;
    if (!up) { last = null; out.push({ t: +((i + 1) / 60).toFixed(3), down: true, hits: g.getHitLog().filter((x) => x.attackerUnit === red.definition.id).length, hand: 0, tip: 0 }); continue; }
    const row = { t: +((i + 1) / 60).toFixed(3), state: a.state, p: a._attackDuration > 0 ? +(a._attackTimer / a._attackDuration).toFixed(2) : 0, dur: +a._attackDuration.toFixed(2), aim: +(a._aimWeight ?? 0).toFixed(2), solved: a._blowSolved ? 1 : 0, hipZ: +red.body.hip.position.z.toFixed(2), sh: +red.body.rightShoulder.rotation.x.toFixed(2), el: +red.body.rightElbow.rotation.x.toFixed(2), to: +red.body.torso.rotation.x.toFixed(2), hold: +(a._clubHold ?? 0).toFixed(2), hits: g.getHitLog().filter((x) => x.attackerUnit === red.definition.id).length, hand: 0, tip: 0, tipY: +t.y.toFixed(2), reach: +reach.toFixed(2) };
    if (last) { row.hand = +(Math.hypot(h.x - r.x - last.h.x, h.y - last.h.y, h.z - r.z - last.h.z) * 60).toFixed(1); row.tip = +(Math.hypot(t.x - r.x - last.t.x, t.y - last.t.y, t.z - r.z - last.t.z) * 60).toFixed(1); }
    last = { h: { x: h.x - r.x, y: h.y, z: h.z - r.z }, t: { x: t.x - r.x, y: t.y, z: t.z - r.z } };
    out.push(row);
  }
  return out;
}, [redId, blueId, seconds]);
console.log(`${redId} vs ${blueId} (${params}): weapon reaches ${rows[0]?.reach} m from the hand. Speeds are against his own root, m/s`);
let prev = null;
if (show === "all") for (const r of rows) {
  if (r.down) { if (prev && !prev.down) console.log(`${r.t.toFixed(3)} s down`); prev = r; continue; }
  if (r.tip > 8 || r.hand > 5 || (prev && r.hits !== prev.hits) || (prev && r.state !== prev.state)) console.log(`${r.t.toFixed(3)} s state ${r.state} p ${r.p} of ${r.dur} s aim ${r.aim} solved ${r.solved} hipZ ${r.hipZ} sh ${r.sh} el ${r.el} torso ${r.to}  hand ${r.hand}  tip ${r.tip} m/s  tipY ${r.tipY}${prev && r.hits !== prev.hits ? "  << BLOW LANDS" : ""}`);
  prev = r;
}
// Each blow: over the 0.4 s before it lands, how far the tip went, and in how many frames it covered the middle 80% of that (the strike a watcher must follow)
const blows = [];
for (let i = 1; i < rows.length; i++) {
  if (rows[i].hits === rows[i - 1].hits) continue;
  const win = rows.slice(Math.max(0, i - 24), i + 1);
  const total = win.reduce((a, r) => a + r.tip / 60, 0);
  let acc = 0, from = -1, to = -1;
  win.forEach((r, k) => { acc += r.tip / 60; if (from < 0 && acc >= 0.1 * total) from = k; if (to < 0 && acc >= 0.9 * total) to = k; });
  blows.push({ at: rows[i].t, path: +total.toFixed(2), frames: to - from + 1, peak: Math.max(...win.map((r) => r.tip)) });
}
const mean = (a) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : 0;
console.log(`${blows.length} blows: tip path before landing ${mean(blows.map((b) => b.path)).toFixed(2)} m, 80% of it in ${mean(blows.map((b) => b.frames)).toFixed(1)} frames (fewest ${Math.min(...blows.map((b) => b.frames))}), peak tip ${mean(blows.map((b) => b.peak)).toFixed(0)} m/s`);
console.log(`frames with the tip over 30 m/s (50 cm in a frame): ${rows.filter((r) => r.tip > 30).length} of ${rows.filter((r) => !r.down).length} standing; hand over 15 m/s (25 cm): ${rows.filter((r) => r.hand > 15).length}`);
await browser.close(); closeServer();
