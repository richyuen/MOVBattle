// Renders for the redesign loop (loop/redesign/CRITIC.md). Starts its own game server when none runs (lib/designServer.mjs).
// node loop/scripts/design-shots.mjs <style|none> <outDir> id,id,... [--url <game url>] [--all]
// -> front_<id>.png and back_<id>.png (close, red), lineup_red.png, lineup_blue.png (the listed units side by side), battle.png (three of each a side, mid-fight)
// With a style, ids the style does not draw are skipped (a designer must never see the old look); --all keeps them (the loop's faction sheets).
// Math.random is reseeded before every spawn, so a unit's pose does not depend on which units were drawn before it.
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
const keepAll = flag("--all") !== undefined;
const [style, outDir, idsArg] = argv;
if (!style || !outDir || !idsArg) throw new Error("usage: design-shots.mjs <style|none> <outDir> id,id,... [--url <game url>] [--all]");
let ids = idsArg.split(",").filter(Boolean);
const server = await designServer(urlArg);
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 700, height: 700 } });
let failed = false;
page.on("console", (m) => { if (m.text().startsWith("RIG")) console.log(m.text()); });
page.on("pageerror", (e) => { failed = true; console.log("PAGE ERROR", e.message); });
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = 0x4d4f5642;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__reseed = (n) => { s = n; };
});
await page.routeWebSocket(/.*/, () => {}); // no live reload while other people save files
await page.goto(`${server.url}?art=${style}`, { waitUntil: "load", timeout: 120000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 120000 });
console.log("style:", await page.evaluate(() => window.artReady));
if (style !== "none" && !keepAll) {
  const drawn = new Set(await page.evaluate(() => window.artUnits ?? []));
  const skipped = ids.filter((id) => !drawn.has(id));
  if (skipped.length) console.log("skipped (not drawn by this style):", skipped.join(","));
  ids = ids.filter((id) => drawn.has(id));
  if (!ids.length) { await browser.close(); server.close(); throw new Error("no listed unit is drawn by this style"); }
}
await page.evaluate(() => { window.game.skipTitleIntro(); window.advanceTime(50); for (const id of ["hud", "unitPanel", "controls-help", "touchCameraControls", "titleIntro"]) { const e = document.getElementById(id); if (e) e.style.display = "none"; } });
fs.mkdirSync(outDir, { recursive: true });
// Each unit's size, measured from its own drawn meshes (1 = a man about 1.75 m tall), so the camera frames anything from a bard to a catapult
const SIZE = {};
for (const id of ids) {
  SIZE[id] = await page.evaluate(([u]) => {
    window.game.resetBattle(); window.__reseed(0x5eed); window.game.spawnUnit(u, 0, { x: 0, z: 0 }); window.advanceTime(600);
    const unit = window.game.listLiveUnits()[0];
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const m of unit.body.root.getChildMeshes(false)) {
      if (m.layerMask === 0 || !m.isEnabled() || !m.isVisible || m.getTotalVertices() === 0) continue;
      m.computeWorldMatrix(true); const b = m.getBoundingInfo().boundingBox, a = b.minimumWorld, c = b.maximumWorld;
      if (c.y - a.y < 0.05 && a.y < 0.1) continue; // a ground decal (an aura ring) is not the unit
      lo = [Math.min(lo[0], a.x), Math.min(lo[1], a.y), Math.min(lo[2], a.z)]; hi = [Math.max(hi[0], c.x), Math.max(hi[1], c.y), Math.max(hi[2], c.z)];
    }
    const h = hi[1], w = Math.max(hi[0] - lo[0], hi[2] - lo[2]);
    return [h, w];
  }, [id]).then(([h, w]) => { if (process.env.SIZE_DEBUG) console.log(id, "h", h.toFixed(2), "w", w.toFixed(2)); return Math.max(1, Math.max(h, 0.8 * Math.min(w, 2 * h)) / 1.75); }); // a long level pike may run out of frame: width counts up to twice the height
}
const size = (id) => SIZE[id];
console.log("sizes:", ids.map((id) => `${id.split(".")[1]} ${SIZE[id].toFixed(2)}`).join(", "));
const frame = async (t, r, a, b, name) => {
  await page.evaluate(([t, r, a, b]) => window.game.frameCamera(t, r, a, b), [t, r, a, b]);
  await page.evaluate(() => window.game.renderWhenReady?.());
  await page.screenshot({ path: path.join(outDir, name) });
};
for (const id of ids) {
  const k = size(id);
  await page.evaluate(([u]) => { window.game.resetBattle(); window.game.resetClock?.(); window.__reseed(0x5eed); window.game.spawnUnit(u, 0, { x: 0, z: 0 }); window.advanceTime(600); }, [id]);
  await frame({ x: 0, y: 1.05 * k, z: 0 }, 3.9 * k, 0.35, 1.45, `front_${id}.png`);
  await frame({ x: 0, y: 1.05 * k, z: 0 }, 3.9 * k, Math.PI + 0.35, 1.45, `back_${id}.png`);
}
const big = Math.max(...ids.map(size));
const spread = (i) => { let z = 0; for (let j = 0; j < i; j++) z += 0.95 * (size(ids[j]) + size(ids[j + 1])); return z; };
const width = spread(ids.length - 1);
await page.setViewportSize({ width: 1200, height: 520 });
for (const team of [0, 1]) {
  await page.evaluate(([ids, zs, team]) => { window.game.resetBattle(); window.game.resetClock?.(); ids.forEach((u, i) => { window.__reseed(0x5eed + i); window.game.spawnUnit(u, team, { x: 0, z: zs[i] }); }); window.advanceTime(600); }, [ids, ids.map((_, i) => spread(i) - width / 2), team]);
  await frame({ x: 0, y: 1.05 * Math.max(1, big * 0.6), z: 0 }, Math.max(6.2, width * 0.55 + big * 1.2), team === 0 ? 0.2 : Math.PI + 0.2, 1.4, team === 0 ? "lineup_red.png" : "lineup_blue.png");
}
await page.setViewportSize({ width: 1200, height: 620 });
await page.evaluate(([ids, zs, ks]) => { window.game.resetBattle(); window.game.resetClock?.(); window.__reseed(0x5eed); for (let r = 0; r < 3; r++) ids.forEach((u, i) => { const x = 3 + ks[i] + r * 1.6 * ks[i]; window.game.spawnUnit(u, 0, { x: -x, z: zs[i] }); window.game.spawnUnit(u, 1, { x, z: zs[i] }); }); window.game.startBattleImmediate(); for (let i = 0; i < 24; i++) window.advanceTime(100); }, [ids, ids.map((_, i) => spread(i) - width / 2), ids.map(size)]);
await frame({ x: 0, y: 0.8, z: 0 }, Math.max(14, width * 1.6, big * 6), 1.35, 1.15, "battle.png");
await browser.close();
server.close();
console.log(failed ? "DONE WITH ERRORS" : "ok");
