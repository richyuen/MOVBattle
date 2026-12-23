// The shop's unit portraits (main.ts portraitOf): every unit the shop offers, cut out of its ground, from the front and a little to its right, a man
// from the knees up and a beast or a machine whole, packed into one sheet. Re-run it after changing a unit's look.
//   node loop/scripts/unit-portraits.mjs [--url <game url>] [--out <folder>] [--from <sheet>] [ids,...]  -> web/public/units/portraits.webp and portraits.json
// With ids, only those are drawn again and the rest kept from the sheet as it is; id@2200 draws him 2200 ms after he was set down (600 without), which is
// another stance. The sheet is written with some loss, and every writing takes a little off all of them: draw all that changed in one go, and for a second try
// start again from the sheet of the last commit (git show HEAD:web/public/units/portraits.webp > <sheet>, and --from <sheet>).
// Each is drawn on black and on white: where the two agree there is a unit, and how far they differ is how much of the ground shows through.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { designServer } from "./lib/designServer.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, "package.json"));
const { chromium } = require("playwright");
const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const urlArg = flag("--url"), outArg = flag("--out"), fromArg = flag("--from");
/** The ids asked for, each with how long he has stood there (ms) */
const only = argv[0] ? new Map(argv[0].split(",").map((s) => { const [id, ms] = s.split("@"); return [id, +(ms ?? 600)]; })) : null;
const outDir = outArg ? path.resolve(outArg) : path.resolve(here, "..", "..", "web", "public", "units");
const CELL = 144, SHOT = 432;
const server = await designServer(urlArg);
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-angle=d3d11", "--enable-gpu"] });
const page = await browser.newPage({ viewport: { width: SHOT, height: SHOT } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = 0x4d4f5642;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__reseed = (n) => { s = n; };
});
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${server.url}?mapart=wood&mirror=0&dpr=1&polish=-title,-grass,-motes,-bases,-marks,-miniature`, { waitUntil: "load", timeout: 300000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 300000 });
await page.evaluate(async () => {
  await window.artReady; window.game.skipTitleIntro(); window.advanceTime(50);
  document.body.classList.add("capture-mode");
  const st = document.createElement("style"); st.textContent = "#hud,#unitPanel,#controls-help,#touchCameraControls,#titleIntro,#resultOverlay,.btn-corner{display:none!important}"; document.head.appendChild(st);
});
const ids = (await page.evaluate(() => window.game.listUnitDefinitions().filter((u) => !u.hidden).map((u) => u.id))).filter((id) => !only || only.has(id));
console.log(ids.length, "units");
const shots = {};
// the empty ground on black and on white, as the picture's finish brings them out
await page.evaluate(async () => {
  const g = window.game;
  g.resetBattle();
  const scene = window.__scene, canvas = scene.getEngine().getRenderingCanvas(), size = canvas.width;
  for (const m of scene.meshes) if (m.isEnabled()) m.setEnabled(false);
  scene.fogMode = 0;
  window.__shot = (v) => {
    scene.clearColor.set(v, v, v, 1);
    scene.render();
    const c = document.createElement("canvas"); c.width = c.height = size;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(canvas, 0, 0);
    return x.getImageData(0, 0, size, size);
  };
  await g.renderWhenReady();
  window.__empty = [window.__shot(0).data, window.__shot(1).data];
});
for (const id of ids) {
  const cut = await page.evaluate(async ([u, cell, after]) => {
    const g = window.game;
    g.resetBattle(); g.resetClock?.(); window.__reseed(0x5eed); g.spawnUnit(u, 0, { x: 0, z: 0 }); window.advanceTime(after);
    const unit = g.listLiveUnits()[0];
    if (!unit) return null;
    const scene = unit.body.root.getScene(), canvas = scene.getEngine().getRenderingCanvas(), body = unit.body;
    // only the unit: the set, its room and the effects hidden, no haze
    const mounts = g.listLiveUnits().filter((u) => u.linkedParent === unit && /raptor|horse|mount|wheelbarrow cart|dragon head/.test(u.linkedRoleLabel ?? ""));
    const mine = new Set([unit, ...mounts].flatMap((u) => u.body.root.getChildMeshes(false)));
    // its pieces are drawn joined, by meshes of their own outside its tree (units/drawBatch.ts, shadowProxy.ts)
    const joined = (m) => /^(drawBatch|shadowProxy):/.test(m.name);
    for (const u of g.listLiveUnits()) if (u !== unit && !mounts.includes(u)) u.body.root.position.x += 500;
    for (const m of scene.meshes) if (!mine.has(m) && !joined(m) && m.isEnabled()) { m.setEnabled(false); (window.__hid ??= []).push(m); }
    scene.fogMode = 0;
    // how far the figure reaches across the picture and up it: a man's hands and what they hold left out, his head and hat apart
    const ALPHA = 0.5, across = { x: -Math.sin(ALPHA), z: Math.cos(ALPHA) };
    const under = (m, node) => { for (let n = m; n; n = n.parent) if (n === node) return true; return false; };
    const reach = (keep) => {
      let r = [1e9, -1e9, 1e9, -1e9];
      for (const m of mine) {
        if (m.layerMask === 0 || !m.isEnabled() || !m.isVisible || m.getTotalVertices() === 0 || !keep(m)) continue;
        m.computeWorldMatrix(true);
        const b = m.getBoundingInfo().boundingBox;
        if (b.maximumWorld.y - b.minimumWorld.y < 0.05 && b.minimumWorld.y < 0.1) continue;
        for (const p of b.vectorsWorld) { const s = p.x * across.x + p.z * across.z; r = [Math.min(r[0], s), Math.max(r[1], s), Math.min(r[2], p.y), Math.max(r[3], p.y)]; }
      }
      return r;
    };
    // a design may set a head on the trunk, or be all head: such a one is shown whole
    const whole = reach(() => true), head = body.neck ? reach((m) => under(m, body.neck)) : [1, -1, 1, -1];
    const beast = mounts.length > 0 || unit.keepsLevel || unit.animator.walkStyle === "quadruped" || head[1] <= head[0] || head[2] < 0.35 * whole[3];
    let mid, low, high;
    if (beast) { const size = Math.max(whole[3] - Math.max(0, whole[2]), (whole[1] - whole[0]) * 0.92) * 1.04; mid = (whole[0] + whole[1]) / 2; low = (whole[3] + Math.max(0, whole[2])) / 2 - size / 2; high = low + size; }
    else {
      const hands = [body.leftElbow, body.rightElbow], trunk = reach((m) => !hands.some((h) => under(m, h)));
      const size = Math.max((head[3] - 0.3 * head[2]) * 1.05, (trunk[1] - trunk[0]) * 0.84);
      high = head[3] + 0.035 * size; low = high - size; mid = (head[0] + head[1] + trunk[0] + trunk[1]) / 4;
    }
    // a long lens, square on to the middle of the picture
    const at = { x: across.x * mid, y: (low + high) / 2, z: across.z * mid }, FOV = 0.36;
    g.frameCamera(at, ((high - low) / 2) / Math.tan(FOV / 2), ALPHA, 1.42);
    scene.activeCamera.fov = FOV;
    await g.renderWhenReady();
    const size = canvas.width, dark = window.__shot(0), pale = window.__shot(1), d = dark.data, p = pale.data, [none, full] = window.__empty;
    for (let i = 0; i < d.length; i += 4) {
      const off = none[i + 1], through = Math.min(1, Math.max(0, (p[i + 1] - d[i + 1]) / Math.max(1, full[i + 1] - off))), glow = Math.max(d[i], d[i + 1], d[i + 2]) - off;
      const a = Math.max(1 - through, Math.min(1, Math.max(0, glow / 255 - 0.1) / 0.9));
      if (a < 0.012) { d[i + 3] = 0; continue; }
      for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.max(0, (d[i + k] - off * through) / a));
      d[i + 3] = Math.round(a * 255);
    }
    const c = document.createElement("canvas"); c.width = c.height = size; c.getContext("2d").putImageData(dark, 0, 0);
    // down to its cell by halves, so that no detail falls between the samples
    let from = c;
    while (from.width > cell * 2) { const h = document.createElement("canvas"); h.width = h.height = Math.max(cell, Math.round(from.width / 2)); const x = h.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(from, 0, 0, h.width, h.height); from = h; }
    const out = document.createElement("canvas"); out.width = out.height = cell;
    const x = out.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(from, 0, 0, cell, cell);
    return out.toDataURL("image/png").split(",")[1];
  }, [id, CELL, only?.get(id) ?? 600]);
  if (!cut) { console.log("no unit:", id); continue; }
  shots[id] = cut;
}
// the sheet: kept cells of the old one for ids not drawn again
const jsonPath = path.join(outDir, "portraits.json"), sheetPath = path.join(outDir, "portraits.webp");
const old = only && fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, "utf8")) : null;
const allIds = [...new Set([...(old?.ids ?? []), ...Object.keys(shots)])];
const cols = Math.ceil(Math.sqrt(allIds.length));
const packer = await browser.newPage();
const from = fromArg ? path.resolve(fromArg) : sheetPath;
const oldSheet = old && fs.existsSync(from) ? `data:image/webp;base64,${fs.readFileSync(from).toString("base64")}` : null;
const webp = await packer.evaluate(async ([allIds, shots, cols, cell, old, oldSheet]) => {
  const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const c = document.createElement("canvas"); c.width = cols * cell; c.height = Math.ceil(allIds.length / cols) * cell;
  const ctx = c.getContext("2d"); ctx.imageSmoothingQuality = "high";
  const prior = oldSheet ? await load(oldSheet) : null;
  for (let n = 0; n < allIds.length; n++) {
    const id = allIds[n], x = (n % cols) * cell, y = Math.floor(n / cols) * cell;
    if (shots[id]) ctx.drawImage(await load(`data:image/png;base64,${shots[id]}`), x, y, cell, cell);
    else if (prior && old) { const k = old.ids.indexOf(id); ctx.drawImage(prior, (k % old.cols) * cell, Math.floor(k / old.cols) * cell, cell, cell, x, y, cell, cell); }
  }
  return c.toDataURL("image/webp", 0.8).split(",")[1];
}, [allIds, shots, cols, CELL, old, oldSheet]);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(sheetPath, Buffer.from(webp, "base64"));
fs.writeFileSync(jsonPath, JSON.stringify({ cell: CELL, cols, ids: allIds }) + "\n");
console.log("wrote", sheetPath, (fs.statSync(sheetPath).size / 1024).toFixed(0), "KB,", allIds.length, "portraits");
await browser.close();
server.close();
