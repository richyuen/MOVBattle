// Phase 1 of docs/physics-plan.md: every unit drawn with its collision shapes (?physics=debug), for the judge, plus the numbers behind them.
//   node loop/scripts/physics-shapes.mjs <outDir> [id,id,...] [--url <game url>] [--no-shots] [--art <style>]
// -> <outDir>/front_<id>.png and side_<id>.png (the unit after 0.6 s of idle, its shapes in wireframe over it), sheet-<k>.png (20 units a sheet,
//    front and side, numbered; sheet-key.json names them), report.json (per body, linked actors included: shape count by part, and how much of
//    its solid mesh the shapes cover, on the rig they were fitted to and on the body as drawn).
// ?art=none by default, which draws the rig the shapes are fitted to. --art wood draws the Turned wood figures over the same shapes: since phase 2
// (option B, rule 4) the rig takes the design's proportions, so the shapes should sit on the wood figure, and "drawn" measures how well. Each
// body's row also carries checkFit's numbers: shapes whose frame or mesh is not the one they were fitted to, and physics' own pose against Babylon's.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { designServer } from "./lib/designServer.mjs";
const require = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), "package.json"));
const { chromium } = require("playwright");
const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, v && !v.startsWith("--") ? 2 : 1); return v ?? true; };
const urlArg = flag("--url");
const noShots = flag("--no-shots") !== undefined;
const art = flag("--art") ?? "none";
const [outDir, idsArg] = argv;
if (!outDir) throw new Error("usage: physics-shapes.mjs <outDir> [id,id,...] [--url <game url>] [--no-shots]");
const out = path.resolve(outDir);
fs.mkdirSync(out, { recursive: true });

const server = await designServer(urlArg);
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 600, height: 600 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = 0x4d4f5642;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__reseed = (n) => { s = n; };
});
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${server.url}?art=${art}&physics=debug`, { waitUntil: "load", timeout: 120000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 120000 });
await page.evaluate(() => { window.game.skipTitleIntro(); window.advanceTime(50); for (const id of ["hud", "unitPanel", "controls-help", "touchCameraControls", "titleIntro"]) { const e = document.getElementById(id); if (e) e.style.display = "none"; } });
const ids = idsArg ? idsArg.split(",").filter(Boolean) : await page.evaluate(() => window.game.listUnitDefinitions().map((u) => u.id));

const report = [];
const t0 = Date.now();
for (const id of ids) {
  const r = await page.evaluate(async ([u]) => {
    window.game.resetBattle(); window.game.resetClock?.(); window.__reseed(0x5eed); window.game.spawnUnit(u, 0, { x: 0, z: 0 }); window.advanceTime(600);
    // The report reads the bodies' world matrices as last drawn (physics/shapes.ts measureCoverage): draw first
    await window.game.renderWhenReady();
    // The unit's size from its drawn meshes, so the camera frames anything from a halfling to a longship (as design-shots.mjs does)
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const unit of window.game.listLiveUnits()) {
      for (const m of unit.body.root.getChildMeshes(false)) {
        if (m.layerMask === 0 || !m.isEnabled() || !m.isVisible || m.getTotalVertices() === 0) continue;
        m.computeWorldMatrix(true); const b = m.getBoundingInfo().boundingBox, a = b.minimumWorld, c = b.maximumWorld;
        if (c.y - a.y < 0.05 && a.y < 0.1) continue;
        lo = [Math.min(lo[0], a.x), Math.min(lo[1], a.y), Math.min(lo[2], a.z)]; hi = [Math.max(hi[0], c.x), Math.max(hi[1], c.y), Math.max(hi[2], c.z)];
      }
    }
    const checks = window.game.physicsCheck();
    const bodies = window.game.physicsReport().map((b, i) => ({
      id: b.id, linked: b.linkedParentId !== null, shapes: b.shapes, parts: b.parts,
      fit: +(100 * b.fit.covered / b.fit.verts).toFixed(1), drawn: +(100 * b.drawn.covered / b.drawn.verts).toFixed(1),
      empty: b.drawn.empty, idle: b.drawn.idle, unshaped: b.unshaped,
      mismatched: checks[i].mismatched, poseError: +checks[i].poseError.toFixed(5),
      loose: b.drawn.loose.slice(0, 4).map((l) => `${l.name.replace(/^\d_[a-z_.]+_\w{4}_?/, "")} ${l.covered}/${l.verts}`),
    }));
    return { bodies, size: Math.max(1, Math.max(hi[1], 0.8 * Math.min(Math.max(hi[0] - lo[0], hi[2] - lo[2]), 2 * hi[1])) / 1.75) };
  }, [id]);
  report.push({ unit: id, size: +r.size.toFixed(2), bodies: r.bodies });
  if (!noShots) {
    const k = r.size;
    for (const [name, alpha] of [["front", 0.35], ["side", Math.PI / 2 + 0.25]]) {
      await page.evaluate(([k, alpha]) => window.game.frameCamera({ x: 0, y: 1.05 * k, z: 0 }, 3.9 * k, alpha, 1.45), [k, alpha]);
      await page.evaluate(() => window.game.renderWhenReady());
      await page.screenshot({ path: path.join(out, `${name}_${id}.png`) });
    }
  }
  // A body with nothing solid to show (a tank's crew, hidden inside it) has no shapes and no coverage
  const worst = r.bodies.reduce((w, b) => (Number.isFinite(b.drawn) ? Math.min(w, b.drawn) : w), 100);
  console.log(`${id}: ${r.bodies.map((b) => `${b.linked ? "+" : ""}${Number.isFinite(b.drawn) ? `${b.shapes} shapes` : "hidden"}`).join(", ")}; covered ${worst}%  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 1));

const bodies = report.flatMap((u) => u.bodies.map((b) => ({ unit: u.unit, ...b })));
const counts = bodies.map((b) => b.shapes).sort((a, b) => a - b);
const hidden = bodies.filter((b) => !Number.isFinite(b.drawn));
const short = bodies.filter((b) => Number.isFinite(b.drawn) && (b.fit < 99.5 || b.drawn < 99.5 || b.empty > 0));
console.log(`\n${bodies.length} bodies (${bodies.filter((b) => b.linked).length} linked actors, ${hidden.length} of them hidden with nothing solid to show). Shapes: median ${counts[counts.length >> 1]}, 90th percentile ${counts[Math.floor(counts.length * 0.9)]}, most ${counts.at(-1)}.`);
// What coverage can't see: shown meshes left without a shape (cloth, effects, see-through, ground decals), for a reviewer to check the rules
fs.writeFileSync(path.join(out, "unshaped.txt"), bodies.filter((b) => b.unshaped?.length).map((b) => `${b.unit}${b.linked ? ` (linked ${b.id})` : ""}: ${b.unshaped.join(", ")}`).join("\n") + "\n");
const offPath = bodies.filter((b) => b.mismatched > 0);
console.log(offPath.length ? `Shapes on another node than they were fitted to: ${offPath.map((b) => `${b.unit} ${b.mismatched}`).join(", ")}` : "Every shape on the node it was fitted to.");
console.log(`Physics' own pose against Babylon's: worst ${Math.max(...bodies.map((b) => b.poseError ?? 0))} m.`);
console.log(short.length ? `Under 99.5% covered, or with a shape over nothing:\n${short.map((b) => `  ${b.unit}${b.linked ? ` (linked ${b.id})` : ""}: fit ${b.fit}%, drawn ${b.drawn}%, empty ${b.empty}; ${b.loose.join("; ")}`).join("\n")}` : "Every body fully covered, no shape over nothing.");

if (!noShots) {
  // Sheets for the judge: numbered, the front and side of each unit side by side; the key names them
  const uri = (f) => `data:image/png;base64,${fs.readFileSync(f).toString("base64")}`;
  const key = {};
  const per = 20;
  for (let s = 0; s * per < ids.length; s++) {
    const chunk = ids.slice(s * per, (s + 1) * per);
    const cells = chunk.map((id, i) => {
      key[`${s + 1}.${i + 1}`] = id;
      return `<div><div style="font:bold 16px sans-serif">${i + 1}</div><div style="display:flex;gap:2px"><img src="${uri(path.join(out, `front_${id}.png`))}" style="width:50%"><img src="${uri(path.join(out, `side_${id}.png`))}" style="width:50%"></div></div>`;
    });
    const p = await browser.newPage({ viewport: { width: 1800, height: 800 } });
    await p.setContent(`<body style="margin:10px;background:#fff"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${cells.join("")}</div></body>`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `sheet-${s + 1}.png`), fullPage: true });
    await p.close();
  }
  fs.writeFileSync(path.join(out, "sheet-key.json"), JSON.stringify(key, null, 1));
}
await browser.close();
server.close();
