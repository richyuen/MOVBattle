// Automatic design checks for the redesign loop (loop/redesign/CRITIC.md). No reference images: every number comes from our own renders.
//
//   node loop/scripts/design-checks.mjs --style wood --units id,id,... [--out output/redesign/<name>] [--url http://localhost:5173/MOVBattle/]
//   --style none measures the game as it is (no ?art=).
//
// Starts its own game server when none runs (lib/designServer.mjs). Writes <out>/checks.json and <out>/silhouettes.png, and prints a table.
// Per unit:
//   budget    meshes and triangles the unit draws (hidden old meshes not counted)
//   team      share of the figure's pixels that change between the red and the blue version, front and back (same seed, same pose)
//   detached  groups of meshes that touch nothing else of the unit, in idle and during a fight (pose-sampled bounding boxes)
//   silhouette front and side cut-outs at 15 m resolution; pairs that overlap too much are a WARNING only (in the pilot it missed
//              pairs a judge called alike, so the blind cut-out test in design-sheets.mjs is the real silhouette check)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, "package.json"));
const { chromium } = require("playwright");
import { designServer } from "./lib/designServer.mjs";

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []));
const style = args.style ?? "none";
const ids = (args.units ?? "").split(",").filter(Boolean);
if (!ids.length) { console.error("--units id,id,... is required"); process.exit(2); }
const out = path.resolve(args.out ?? path.join(here, "../../output/redesign", `checks-${style}`));
const server = await designServer(args.url);
const url = server.url;
// Gates (calibrated on the pilot, see loop/redesign/CRITIC.md): shown as FAIL in the table; the critic decides what to do with them.
export const GATES = { tris: 12000, meshes: 60, bigTris: 36000, team: 0.15, silhouetteIoU: 0.7, heightRatio: 0.15 };
const SIZE = 400;
const DEBUG = args.debug !== undefined;
const debugShots = [];

const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = 0x4d4f5642;
  window.__reseed = (n) => { s = n; };
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
});
await page.routeWebSocket(/.*/, () => {});
await page.goto(style === "none" ? url : `${url}?art=${style}`, { waitUntil: "load", timeout: 120000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 120000 });
const styleName = await page.evaluate(() => window.artReady);
if (style !== "none" && !styleName) { console.error(`style "${style}" did not load`); process.exit(2); }
await page.evaluate(() => { window.game.skipTitleIntro(); window.advanceTime(50); for (const id of ["hud", "unitPanel", "controls-help", "touchCameraControls", "titleIntro"]) { const e = document.getElementById(id); if (e) e.style.display = "none"; } });

// In-page helpers: isolate one unit's meshes on a flat green backdrop, render, read pixels back.
await page.evaluate(() => {
  const ONLY = 0x20000000;
  const H = (window.__dc = {});
  H.unit = () => window.game.listLiveUnits()[0];
  H.built = null;
  // A unit made of linked actors (a mount and its rider, a safe and its carriers) is every actor of its group, not only the one spawned.
  H.figures = (u) => { let top = u; while (top._linkedParent) top = top._linkedParent; const out = [top]; for (let i = 0; i < out.length; i++) for (const c of out[i]._linkedChildren ?? []) if (!out.includes(c)) out.push(c); if (!out.includes(u)) out.push(u); return out; };
  H.meshes = (u) => H.figures(u).flatMap((f) => f.body.root.getChildMeshes(false)).filter((m) => m.layerMask !== 0 && m.isEnabled() && m.isVisible && m.getTotalVertices() > 0 && (!H.built || H.built.has(m.uniqueId)));
  H.remember = (u) => { H.built = null; H.built = new Set(H.meshes(u).map((m) => m.uniqueId)); };
  H.bounds = (ms) => {
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const m of ms) { m.computeWorldMatrix(true); const b = m.getBoundingInfo().boundingBox; const a = b.minimumWorld, c = b.maximumWorld; lo = [Math.min(lo[0], a.x), Math.min(lo[1], a.y), Math.min(lo[2], a.z)]; hi = [Math.max(hi[0], c.x), Math.max(hi[1], c.y), Math.max(hi[2], c.z)]; }
    return { lo, hi };
  };
  H.budget = (u) => { const ms = H.meshes(u); return { meshes: ms.length, tris: Math.round(ms.reduce((s, m) => s + (m.getTotalIndices() || m.getTotalVertices()) / 3, 0)) }; };
  // A style may merge every part on one joint into one mesh, so a floating ring can hide inside its hat's box. Split each mesh into its
  // connected pieces (triangles sharing a vertex position) first, cached per mesh in local space; then box each piece in world space.
  const pieceCache = new Map();
  const piecesOf = (m) => {
    if (pieceCache.has(m.uniqueId)) return pieceCache.get(m.uniqueId);
    const p = m.getVerticesData("position"), idx = m.getIndices(); const n = p.length / 3;
    const parent = new Int32Array(n).map((_, i) => i); const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    const join = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
    const weld = new Map();
    for (let i = 0; i < n; i++) { const k = `${Math.round(p[i * 3] * 2000)},${Math.round(p[i * 3 + 1] * 2000)},${Math.round(p[i * 3 + 2] * 2000)}`; const w = weld.get(k); if (w === undefined) weld.set(k, i); else join(i, w); }
    if (idx) for (let t = 0; t < idx.length; t += 3) { join(idx[t], idx[t + 1]); join(idx[t], idx[t + 2]); }
    const groups = new Map(); for (let i = 0; i < n; i++) { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    const pieces = [...groups.values()].map((vs) => Float32Array.from(vs.flatMap((i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]])));
    pieceCache.set(m.uniqueId, pieces);
    return pieces;
  };
  // detached: union pieces whose world boxes touch (inflated by pad); every group but the largest is reported.
  // A unit whose figures the game moves apart on purpose (the longship's carriers and oarsmen, root.metadata longshipRig / longshipCrew)
  // is checked one figure at a time: each such figure's meshes against each other, the rest of the unit on its own.
  H.detached = (u) => {
    const md = u.body.root.metadata ?? {};
    const figs = H.figures(u);
    const actorRoots = [...(md.longshipRig?.carriers ?? []), ...(md.longshipCrew ?? []).map((c) => c.body), ...(figs.length > 1 ? figs.map((f) => f.body) : [])].map((b) => b?.root).filter(Boolean);
    if (!actorRoots.length) return H.detachedIn(H.meshes(u));
    const actorOf = (m) => { for (let n = m.parent; n; n = n.parent) { const i = actorRoots.indexOf(n); if (i >= 0) return i; } return -1; };
    const parts = new Map(); for (const m of H.meshes(u)) { const k = actorOf(m); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(m); }
    return [...parts.values()].flatMap((ms) => H.detachedIn(ms));
  };
  H.detachedIn = (ms) => {
    const boxes = [], names = [];
    for (const m of ms) {
      const w = m.computeWorldMatrix(true).m;
      for (const v of piecesOf(m)) {
        const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
        for (let i = 0; i < v.length; i += 3) {
          const x = v[i], y = v[i + 1], z = v[i + 2];
          const q = [x * w[0] + y * w[4] + z * w[8] + w[12], x * w[1] + y * w[5] + z * w[9] + w[13], x * w[2] + y * w[6] + z * w[10] + w[14]];
          for (let c = 0; c < 3; c++) { if (q[c] < lo[c]) lo[c] = q[c]; if (q[c] > hi[c]) hi[c] = q[c]; }
        }
        boxes.push([lo, hi]); names.push(`${m.parent?.name ?? "?"}/${m.name}`);
      }
    }
    const height = H.bounds(ms).hi[1]; const pad = Math.max(0.008, height * 0.006);
    const parent = boxes.map((_, i) => i); const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const touch = (a, b) => a[0][0] - pad <= b[1][0] && b[0][0] - pad <= a[1][0] && a[0][1] - pad <= b[1][1] && b[0][1] - pad <= a[1][1] && a[0][2] - pad <= b[1][2] && b[0][2] - pad <= a[1][2];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (touch(boxes[i], boxes[j])) parent[find(i)] = find(j);
    const groups = {}; boxes.forEach((_, i) => (groups[find(i)] ??= []).push(names[i]));
    const list = Object.values(groups).sort((a, b) => b.length - a.length);
    return list.slice(1).map((g) => [...new Set(g)].map((nm) => `${nm}${g.filter((x) => x === nm).length > 1 ? ` x${g.filter((x) => x === nm).length}` : ""}`));
  };
  H.shoot = async (u, alpha) => {
    const scene = u.body.root.getScene(), engine = scene.getEngine(), cam = scene.activeCamera;
    const ms = H.meshes(u); const { lo, hi } = H.bounds(ms);
    const h = hi[1] - Math.max(0, lo[1]); const w = Math.max(hi[0] - lo[0], hi[2] - lo[2]);
    const saved = { cam: cam.layerMask, clear: scene.clearColor.clone(), fog: scene.fogEnabled, masks: ms.map((m) => m.layerMask) };
    const glow = scene.getGlowLayerByName?.("glow"); const glowOn = glow?.isEnabled;
    ms.forEach((m) => (m.layerMask = ONLY)); cam.layerMask = ONLY; scene.fogEnabled = false; if (glow) glow.isEnabled = false;
    scene.clearColor.set(0, 1, 0, 1);
    window.game.frameCamera({ x: (lo[0] + hi[0]) / 2, y: Math.max(0, lo[1]) + h / 2, z: (lo[2] + hi[2]) / 2 }, Math.max(h, w) * 2.1 + 0.5, alpha, 1.5);
    await window.game.renderWhenReady?.(); scene.render();
    const px = await engine.readPixels(0, 0, engine.getRenderWidth(), engine.getRenderHeight());
    ms.forEach((m, i) => (m.layerMask = saved.masks[i])); cam.layerMask = saved.cam; scene.clearColor.copyFrom(saved.clear); scene.fogEnabled = saved.fog; if (glow) glow.isEnabled = glowOn;
    const W = engine.getRenderWidth(), Hh = engine.getRenderHeight();
    return { W, H: Hh, px: Array.from(px), height: h };
  };
});

const isFig = (p, i) => !(p[i + 1] > 150 && p[i + 1] > p[i] + 60 && p[i + 1] > p[i + 2] + 60);
function teamShare(red, blue) {
  let fig = 0, team = 0;
  for (let i = 0; i < red.px.length; i += 4) {
    const a = isFig(red.px, i), b = isFig(blue.px, i);
    if (!a) continue; fig++;
    if (b && red.px[i] > red.px[i + 2] + 40 && blue.px[i + 2] > blue.px[i] + 40) team++;
  }
  return fig ? team / fig : 0;
}
function mismatch(a, b) { let x = 0, u = 0; for (let i = 0; i < a.px.length; i += 4) { const p = isFig(a.px, i), q = isFig(b.px, i); if (p || q) u++; if (p !== q) x++; } return u ? x / u : 0; }
// cut-out normalised by height: 48 x 72 cells, feet at the bottom, centred on the figure
function cutout(shot) {
  const { W, H, px } = shot; let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isFig(px, (y * W + x) * 4)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cw = 48, ch = 72, grid = new Uint8Array(cw * ch);
  if (x1 < 0) return { grid, cw, ch };
  const scale = (y1 - y0 + 1) / ch, cx = (x0 + x1) / 2;
  for (let gy = 0; gy < ch; gy++) for (let gx = 0; gx < cw; gx++) {
    const sx = Math.round(cx + (gx - cw / 2 + 0.5) * scale), sy = Math.round(y0 + (gy + 0.5) * scale); // readPixels rows run bottom-up, so this is flipped; both units alike
    if (sx >= 0 && sx < W && sy >= 0 && sy < H && isFig(px, (sy * W + sx) * 4)) grid[gy * cw + gx] = 1;
  }
  return { grid, cw, ch };
}
// what is left of a cut-out at 15 m (about 40 px tall): 3x3 cells pooled, a cell counts when half of it is figure
const coarse = (c) => { const cw = c.cw / 3, ch = c.ch / 3, grid = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { let n = 0; for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) n += c.grid[(y * 3 + dy) * c.cw + x * 3 + dx]; grid[y * cw + x] = n >= 4 ? 1 : 0; } return { grid, cw, ch }; };
const iou = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.grid.length; k++) { i += a.grid[k] & b.grid[k]; u += a.grid[k] | b.grid[k]; } return u ? i / u : 0; };

const spawn = (id, team) => page.evaluate(([id, team]) => { window.__dc.built = null; window.game.resetBattle(); window.game.resetClock(); window.__reseed(0x5eed); window.game.spawnUnit(id, team, { x: 0, z: 0 }); window.advanceTime(600); }, [id, team]);
const results = {};
for (const id of ids) {
  const r = (results[id] = {});
  await spawn(id, 0);
  Object.assign(r, await page.evaluate(() => window.__dc.budget(window.__dc.unit())));
  r.detached = [];
  const idle = await page.evaluate(() => window.__dc.detached(window.__dc.unit()));
  if (idle.length) r.detached.push({ pose: "idle", groups: idle });
  const redFront = await page.evaluate(() => window.__dc.shoot(window.__dc.unit(), 0));
  const redBack = await page.evaluate(() => window.__dc.shoot(window.__dc.unit(), Math.PI));
  const redSide = await page.evaluate(() => window.__dc.shoot(window.__dc.unit(), Math.PI / 2));
  r.height = Number(redFront.height.toFixed(2));
  await spawn(id, 1); // team 1 faces -X: turn the camera with it
  const blueFront = await page.evaluate(() => window.__dc.shoot(window.__dc.unit(), Math.PI));
  const blueBack = await page.evaluate(() => window.__dc.shoot(window.__dc.unit(), 0));
  if (DEBUG) debugShots.push([id, redFront, blueFront, redBack, blueBack]);
  r.team = { front: Number(teamShare(redFront, blueFront).toFixed(3)), back: Number(teamShare(redBack, blueBack).toFixed(3)) };
  r.poseMismatch = Number(Math.max(mismatch(redFront, blueFront), mismatch(redBack, blueBack)).toFixed(3));
  r._cut = { front: cutout(redFront), side: cutout(redSide) };
  // fight poses: one enemy in reach, sampled every 0.4 s for 4 s
  await page.evaluate(([id]) => { window.game.resetBattle(); window.game.resetClock(); window.game.spawnUnit(id, 0, { x: 0, z: 0 }); window.game.spawnUnit("medieval.squire", 1, { x: 2.5, z: 0 }); window.advanceTime(300); window.__dc.remember(window.game.listLiveUnits().find((x) => x.team === 0)); window.game.startBattleImmediate(); }, [id]);
  for (let t = 1; t <= 10; t++) {
    const d = await page.evaluate(() => { for (let i = 0; i < 4; i++) window.advanceTime(100); const u = window.game.listLiveUnits().find((x) => x.team === 0); return u ? window.__dc.detached(u) : null; });
    if (d === null) break;
    if (d.length) r.detached.push({ pose: `fight ${(t * 0.4).toFixed(1)}s`, groups: d });
  }
  console.log(`measured ${id}`);
}
// silhouette pairs
const pairs = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const a = results[ids[i]], b = results[ids[j]];
  const f = iou(coarse(a._cut.front), coarse(b._cut.front)), s = iou(coarse(a._cut.side), coarse(b._cut.side));
  const hr = Math.abs(a.height - b.height) / Math.max(a.height, b.height);
  pairs.push({ a: ids[i], b: ids[j], front: Number(f.toFixed(3)), side: Number(s.toFixed(3)), heightDiff: Number(hr.toFixed(3)), confusable: Math.min(f, s) >= GATES.silhouetteIoU && hr <= GATES.heightRatio });
}
pairs.sort((x, y) => Math.min(y.front, y.side) - Math.min(x.front, x.side));
fs.mkdirSync(out, { recursive: true });
// silhouette sheet for the critic: front and side cut-outs side by side, labelled
const cuts = ids.map((id) => [id, results[id]._cut.front, results[id]._cut.side]);
const html = `<body style="margin:8px;background:#fff;font:12px sans-serif"><div style="display:grid;grid-template-columns:repeat(${Math.min(ids.length, 6)},auto);gap:10px">${cuts.map(([id, f, s]) => `<div><div>${id}</div><div style="display:flex;gap:4px">${[f, s].map((c) => `<div style="display:grid;grid-template-columns:repeat(${c.cw},3px)">${Array.from(c.grid).map((v, k) => `<div style="width:3px;height:3px;background:${v ? "#111" : "#eee"}"></div>`).reverse().join("")}</div>`).join("")}</div></div>`).join("")}</div></body>`;
const sp = await browser.newPage({ viewport: { width: 1400, height: 600 } });
await sp.setContent(html); await sp.screenshot({ path: path.join(out, "silhouettes.png"), fullPage: true });
// one unlabelled front cut-out per unit, for the blind silhouette test (design-sheets.mjs cutouts)
for (const [id, c] of cuts.map(([id, f]) => [id, f])) {
  await sp.setViewportSize({ width: c.cw * 4 + 40, height: c.ch * 4 + 40 });
  await sp.setContent(`<body style="margin:20px;background:#fff"><div style="display:grid;grid-template-columns:repeat(${c.cw},4px)">${Array.from(c.grid).map((v) => `<div style="width:4px;height:4px;background:${v ? "#111" : "#fff"}"></div>`).reverse().join("")}</div></body>`);
  await sp.screenshot({ path: path.join(out, `cut_${id}.png`) });
}
await sp.close();
if (DEBUG) for (const [id, ...shots] of debugShots) {
  const dp = await browser.newPage({ viewport: { width: SIZE * 4, height: SIZE } });
  await dp.setContent(`<canvas id=c width=${SIZE * 4} height=${SIZE}></canvas>`);
  await dp.evaluate(([shots, S]) => { const g = document.getElementById("c").getContext("2d"); shots.forEach((sh, k) => { const im = g.createImageData(sh.W, sh.H); for (let y = 0; y < sh.H; y++) for (let x = 0; x < sh.W; x++) { const a = ((sh.H - 1 - y) * sh.W + x) * 4, b = (y * sh.W + x) * 4; for (let c = 0; c < 4; c++) im.data[b + c] = sh.px[a + c]; } g.putImageData(im, k * S, 0); }); }, [shots, SIZE]);
  await dp.screenshot({ path: path.join(out, `debug_${id}.png`) }); await dp.close();
}
await browser.close();
server.close();
for (const id of ids) delete results[id]._cut;
const big = (id) => results[id].height > 2.6;
const verdict = (id) => {
  const r = results[id], fails = [];
  if (r.tris > (big(id) ? GATES.bigTris : GATES.tris)) fails.push("tris");
  if (r.meshes > GATES.meshes * (big(id) ? 2 : 1)) fails.push("meshes");
  if (Math.min(r.team.front, r.team.back) < GATES.team) fails.push("team");
  if (r.detached.length) fails.push("detached");
  return fails;
};
for (const id of ids) { results[id].fails = verdict(id); results[id].warnings = pairs.filter((p) => p.confusable && (p.a === id || p.b === id)).map((p) => `silhouette close to ${p.a === id ? p.b : p.a}`); }
fs.writeFileSync(path.join(out, "checks.json"), JSON.stringify({ style: styleName ?? "none", gates: GATES, units: results, silhouettePairs: pairs }, null, 1));
console.log(`\nstyle: ${styleName ?? "none"}   gates: tris<=${GATES.tris} (big ${GATES.bigTris}), team>=${GATES.team} front and back, no detached groups; warn: silhouette pair >=${GATES.silhouetteIoU} coarse IoU within ${GATES.heightRatio * 100}% height`);
console.log("unit".padEnd(26), "meshes", "tris".padStart(6), "team f/b".padStart(11), "detached", " result");
for (const id of ids) { const r = results[id]; console.log(id.padEnd(26), String(r.meshes).padStart(6), String(r.tris).padStart(6), `${r.team.front.toFixed(2)}/${r.team.back.toFixed(2)}`.padStart(11), String(r.detached.length).padStart(8), " ", (r.fails.length ? `FAIL ${r.fails.join(",")}` : "ok") + (r.warnings.length ? `  (warn: ${r.warnings.join("; ")})` : "")); }
console.log("closest silhouettes:", pairs.slice(0, 5).map((p) => `${p.a.split(".")[1]}~${p.b.split(".")[1]} ${p.front}/${p.side}`).join("  "));
console.log(`wrote ${path.join(out, "checks.json")}`);
