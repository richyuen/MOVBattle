// node loop/scripts/perf/batch-diff.mjs <out dir> [a side] [seconds of battle] [query]
// One frame of a battle drawn twice, the units' pieces joined by material (units/drawBatch.ts) and each on its own, and the two pictures compared
// pixel by pixel. A third drawing, joined again, gives the noise two drawings of the same frame differ by anyway (particles move by real time).
// SNAP=1 builds the working tree and serves that; without it the dev server on 5173 is used (it can be stale: see the memory note).
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { gameServer } from "../physics-soft/server.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, "..", "package.json"))("playwright");
const [out = "loop/out/batch-diff", sideArg = "8", secondsArg = "4", query = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const server = await gameServer();
const base = server.url;

const browser = await chromium.launch({ headless: false, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--window-size=1300,800"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.goto(`${base}?${query}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.bringToFront();
const result = await page.evaluate(async ({ side, seconds }) => {
  await window.artReady;
  const g = window.game; g.skipTitleIntro(); g.resetBattle();
  const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector", "medieval.squire", "dynasty.samurai"];
  const blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling", "tribal.clubber", "medieval.knight"];
  for (let i = 0; i < side; i++) {
    g.spawnUnit(red[i % 8], 0, { x: -3 - Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
    g.spawnUnit(blue[i % 8], 1, { x: 3 + Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
  }
  const scene = g.listLiveUnits()[0].body.root.getScene(), engine = scene.getEngine();
  g.startBattleImmediate();
  await new Promise((r) => setTimeout(r, seconds * 1000));
  g.frameCamera({ x: 0, y: 0.6, z: 0 }, 13, -Math.PI / 2 + 0.5, 0.95);
  await new Promise((r) => setTimeout(r, 300));
  const loops = engine._activeRenderLoops.slice();
  engine.stopRenderLoop();
  const canvas = engine.getRenderingCanvas();
  const shot = async (paused) => {
      g.pauseDrawBatches(paused);
      let draws = 0;
      // a piece changes sides only once the shader it needs is compiled, which takes real time the first time: drawn until all have, then twice more
      for (let i = 0, calm = 0; i < 200 && calm < 3; i++) {
        engine.beginFrame(); scene.render(); engine.endFrame();
        if (g.drawBatchesSettled()) calm++; else { calm = 0; await new Promise((r) => setTimeout(r, 20)); }
      }
      const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
    const ctx = c.getContext("2d"); ctx.drawImage(canvas, 0, 0);
    return { data: ctx.getImageData(0, 0, c.width, c.height).data, url: c.toDataURL("image/png") };
  };
  const joined = await shot(false), apart = await shot(true), again = await shot(false);
  const diff = (a, b) => { let n = 0, worst = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > 2) n++; if (d > worst) worst = d; } return { pixels: n, share: +(100 * n / (a.length / 4)).toFixed(3), worst }; };
  const batches = scene.meshes.filter((m) => m.name.startsWith("drawBatch:")).length;
  const out = { batches, joinedVsApart: diff(joined.data, apart.data), joinedVsJoinedAgain: diff(joined.data, again.data), urls: [joined.url, apart.url] };
  for (const loop of loops) engine.runRenderLoop(loop);
  return out;
}, { side: +sideArg, seconds: +secondsArg });
const [joinedUrl, apartUrl] = result.urls;
delete result.urls;
writeFileSync(path.join(out, "joined.png"), Buffer.from(joinedUrl.split(",")[1], "base64"));
writeFileSync(path.join(out, "apart.png"), Buffer.from(apartUrl.split(",")[1], "base64"));
console.log(JSON.stringify(result, null, 1));
await browser.close();
server.close();
