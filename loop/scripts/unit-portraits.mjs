// The shop's unit portraits (main.ts populateUnitGrid): every unit the shop offers, alone on a plain ground, from the front and a little to its
// right, packed into one sheet. Re-run it after changing a unit's look.
//   node loop/scripts/unit-portraits.mjs [--url <game url>] [ids,...]  -> web/public/units/portraits.webp and portraits.json
// With ids, only those are drawn again and the rest kept from the sheet as it is.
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
const urlArg = flag("--url");
const only = argv[0] ? new Set(argv[0].split(",")) : null;
const outDir = path.resolve(here, "..", "..", "web", "public", "units");
const CELL = 96, SHOT = 192;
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
await page.goto(`${server.url}?mirror=0&polish=0&dpr=1`, { waitUntil: "load", timeout: 300000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 300000 });
await page.evaluate(async () => {
  await window.artReady; window.game.skipTitleIntro(); window.advanceTime(50);
  document.body.classList.add("capture-mode");
  const st = document.createElement("style"); st.textContent = "#hud,#unitPanel,#controls-help,#touchCameraControls,#titleIntro,#resultOverlay,.btn-corner{display:none!important}"; document.head.appendChild(st);
});
const ids = (await page.evaluate(() => window.game.listUnitDefinitions().filter((u) => !u.hidden).map((u) => u.id))).filter((id) => !only || only.has(id));
console.log(ids.length, "units");
const shots = {};
for (const id of ids) {
  const ok = await page.evaluate(([u]) => {
    const g = window.game;
    g.resetBattle(); g.resetClock?.(); window.__reseed(0x5eed); g.spawnUnit(u, 0, { x: 0, z: 0 }); window.advanceTime(600);
    const unit = g.listLiveUnits()[0];
    if (!unit) return null;
    const scene = unit.body.root.getScene();
    // only the unit: the set, its room and the effects hidden; a plain light ground in place of the room's wall, no haze
    const mine = new Set(unit.body.root.getChildMeshes(false));
    // its pieces are drawn joined, by meshes of their own outside its tree (units/drawBatch.ts, shadowProxy.ts)
    const joined = (m) => /^(drawBatch|shadowProxy):/.test(m.name);
    for (const m of scene.meshes) if (!mine.has(m) && !joined(m) && m.isEnabled()) { m.setEnabled(false); (window.__hid ??= []).push(m); }
    scene.fogMode = 0;
    scene.clearColor.set(0.97, 0.86, 0.66, 1);
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const m of mine) {
      if (m.layerMask === 0 || !m.isEnabled() || !m.isVisible || m.getTotalVertices() === 0) continue;
      m.computeWorldMatrix(true); const b = m.getBoundingInfo().boundingBox, a = b.minimumWorld, c = b.maximumWorld;
      if (c.y - a.y < 0.05 && a.y < 0.1) continue;
      lo = [Math.min(lo[0], a.x), Math.min(lo[1], a.y), Math.min(lo[2], a.z)]; hi = [Math.max(hi[0], c.x), Math.max(hi[1], c.y), Math.max(hi[2], c.z)];
    }
    const h = Math.max(0.5, hi[1]), w = Math.max(hi[0] - lo[0], hi[2] - lo[2]);
    // the whole figure, a tall one by its height and a long beast or machine by its length
    const k = Math.max(h, 0.75 * Math.min(w, 2.2 * h));
    g.frameCamera({ x: (lo[0] + hi[0]) / 2, y: h * 0.5, z: (lo[2] + hi[2]) / 2 }, k * 1.3 + 0.3, 0.5, 1.38);
    return [h, w];
  }, [id]);
  if (!ok) { console.log("no unit:", id); continue; }
  await page.evaluate(() => window.game.renderWhenReady());
  shots[id] = (await page.screenshot({ type: "png" })).toString("base64");
}
// the sheet: kept cells of the old one for ids not drawn again
const jsonPath = path.join(outDir, "portraits.json"), sheetPath = path.join(outDir, "portraits.webp");
const old = only && fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, "utf8")) : null;
const allIds = [...new Set([...(old?.ids ?? []), ...Object.keys(shots)])];
const cols = Math.ceil(Math.sqrt(allIds.length));
const packer = await browser.newPage();
const oldSheet = old && fs.existsSync(sheetPath) ? `data:image/webp;base64,${fs.readFileSync(sheetPath).toString("base64")}` : null;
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
  return c.toDataURL("image/webp", 0.86).split(",")[1];
}, [allIds, shots, cols, CELL, old, oldSheet]);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(sheetPath, Buffer.from(webp, "base64"));
fs.writeFileSync(jsonPath, JSON.stringify({ cell: CELL, cols, ids: allIds }) + "\n");
console.log("wrote", sheetPath, (fs.statSync(sheetPath).size / 1024).toFixed(0), "KB,", allIds.length, "portraits");
await browser.close();
server.close();
