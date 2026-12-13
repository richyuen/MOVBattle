// node loop/scripts/perf/batch-roster.mjs <out dir> [id filter, a regex] [query]
// Every unit drawn twice from one pose, its pieces joined by material (units/drawBatch.ts) and each on its own, and the two pictures compared.
// A unit whose joined picture differs by more than two drawings of the same thing differ anyway is listed, with both pictures saved.
// Also says how many draws a unit costs each way. SNAP=1 builds the working tree and serves that.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { gameServer } from "../physics-soft/server.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, "..", "package.json"))("playwright");
const [out = "loop/out/batch-roster", filter = ".", query = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await gameServer();
const browser = await chromium.launch({ headless: false, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--window-size=700,640"] });
const page = await browser.newPage({ viewport: { width: 640, height: 520 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.goto(`${server.url}?${query}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.bringToFront();
const ids = (await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); return window.game.listUnitDefinitions().map((d) => d.id); })).filter((id) => new RegExp(filter).test(id));
const odd = [];
let joinedDraws = 0, apartDraws = 0;
for (const id of ids) {
  const r = await page.evaluate(async (id) => {
    const g = window.game;
    g.resetBattle();
    g.spawnUnit(id, 0, { x: 0, z: 0 });
    const unit = g.listLiveUnits()[0];
    if (!unit) return { error: "no unit" };
    const scene = unit.body.root.getScene(), engine = scene.getEngine();
    g.frameCamera({ x: 0, y: 1, z: 0 }, 7, -Math.PI / 2 + 0.7, 1.1);
    await new Promise((r) => setTimeout(r, 250));
    const loops = engine._activeRenderLoops.slice();
    engine.stopRenderLoop();
    const gl = engine._gl;
    if (!window.__draws) { window.__draws = { n: 0 }; for (const fn of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) { const f = gl[fn].bind(gl); gl[fn] = (...a) => { window.__draws.n++; return f(...a); }; } }
    const canvas = engine.getRenderingCanvas();
    const shot = async (paused) => {
      g.pauseDrawBatches(paused);
      let draws = 0;
      // a piece changes sides only once the shader it needs is compiled, which takes real time the first time: drawn until all have, then twice more
      for (let i = 0, calm = 0; i < 200 && calm < 3; i++) {
        window.__draws.n = 0; engine.beginFrame(); scene.render(); engine.endFrame(); draws = window.__draws.n;
        if (g.drawBatchesSettled()) calm++; else { calm = 0; await new Promise((r) => setTimeout(r, 20)); }
      }
      const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
      const ctx = c.getContext("2d"); ctx.drawImage(canvas, 0, 0);
      return { data: ctx.getImageData(0, 0, c.width, c.height).data, url: c.toDataURL("image/png"), draws };
    };
    const joined = await shot(false), apart = await shot(true), again = await shot(false);
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 4) n++; return n; };
    const result = { changed: diff(joined.data, apart.data), noise: diff(joined.data, again.data), joinedDraws: joined.draws, apartDraws: apart.draws,
      batches: scene.meshes.filter((m) => m.name.startsWith("drawBatch:")).length, proxies: scene.meshes.filter((m) => m.name.startsWith("shadowProxy:")).length };
    if (result.changed > result.noise * 2 + 30) { result.joined = joined.url; result.apart = apart.url; }
    g.pauseDrawBatches(false);
    for (const loop of loops) engine.runRenderLoop(loop);
    return result;
  }, id);
  if (r.error) { console.log(`${id}: ${r.error}`); continue; }
  joinedDraws += r.joinedDraws; apartDraws += r.apartDraws;
  if (r.joined) {
    odd.push(id);
    writeFileSync(path.join(out, `${id}-joined.png`), Buffer.from(r.joined.split(",")[1], "base64"));
    writeFileSync(path.join(out, `${id}-apart.png`), Buffer.from(r.apart.split(",")[1], "base64"));
    console.log(`DIFFERS ${id}: ${r.changed} pixels (noise ${r.noise}), ${r.batches} batches`);
  } else console.log(`${id}: same (${r.changed} vs noise ${r.noise}); ${r.apartDraws} -> ${r.joinedDraws} draws, ${r.batches} batches, ${r.proxies} shadow proxies`);
}
console.log(`${ids.length} units, ${odd.length} differ${odd.length ? ": " + odd.join(", ") : ""}; draws a frame, summed over the roster: ${apartDraws} apart, ${joinedDraws} joined`);
await browser.close();
server.close();
