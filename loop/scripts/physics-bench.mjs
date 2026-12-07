// Physics phase 0 (docs/physics-plan.md): the engine test, run headless the way the loop's captures run (Chrome on swiftshader).
//   node loop/scripts/physics-bench.mjs [--skip-baseline] [--throttle 4]
// 1. Baseline: today's game, 100 v 100 melee, stepped by advanceTime(100) like the capture; ms per simulated second.
// 2. Our solver (2 iterations), with and without sleeping, on both scenes (heap, lines) of 200 humanoids at the 1/120 s substep, for
//    12 s: ms per 1/60 s frame (mean, p95, max) at the start (0-3 s), in the shoves (3-6 s) and settled (9-12 s), ms per simulated
//    second, bodies asleep at the end, and the residuals at 12 s (deepest overlap between bodies, worst joint gap). Then 50 and 100
//    bodies on the lines.
// 3. Determinism: the pose hash after 12 s from two fresh page loads, and from a run fed jittered frame times through the accumulator.
// 4. Phone proxy: the same under CDP CPU throttling (default 4x). Not a real phone, and it underestimated an iPhone by about 2x.
// 5. Today's 100 v 100 frame (tick + render, CPU time) in a Chrome on the real GPU; its renderer string says whether it got one.
// Starts its own Vite dev server (port 4198). Writes output/physics-bench/results.json. Leave the dev files alone while it runs.
import fs from "node:fs";
import path from "node:path";
import { spawn, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const port = 4198;
const throttle = Number(opt("--throttle", "4"));
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const outDir = path.join(root, "output", "physics-bench");
fs.mkdirSync(outDir, { recursive: true });
const base = `http://127.0.0.1:${port}/MOVBattle/`;

const server = spawn("npx", ["vite", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: path.join(root, "web"), shell: true, stdio: "ignore" });
const kill = () => { try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" }); } catch {} };
process.on("exit", kill);
for (let i = 0; i < 200; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 300)); }

const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const results = { when: new Date().toISOString(), throttle };
const log = (...a) => console.log(...a);

async function gamePage() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.game && window.game.spawnUnit, undefined, { polling: 100, timeout: 120000 });
  return page;
}

async function benchPage() {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  await page.goto(`${base}physics-bench.html?headless=1`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.bench, undefined, { polling: 100, timeout: 120000 });
  return page;
}

// ---- 1. Baseline ----
if (!args.includes("--skip-baseline")) {
  const page = await gamePage();
  results.baseline = await page.evaluate(() => {
    window.game.skipTitleIntro();
    window.advanceTime(50);
    let spawned = 0;
    for (let i = 0; i < 100; i++) {
      const rank = Math.floor(i / 10), file = i % 10;
      if (window.game.spawnUnit("medieval.squire", 0, { x: -6 - rank * 0.9, z: -4.5 + file * 1.0 })) spawned++;
      if (window.game.spawnUnit("tribal.clubber", 1, { x: 6 + rank * 0.9, z: -4.5 + file * 1.0 })) spawned++;
    }
    window.advanceTime(50);
    window.game.startBattleImmediate();
    const chunks = [];
    for (let k = 0; k < 100; k++) {
      const t0 = performance.now();
      window.advanceTime(100);
      chunks.push(performance.now() - t0);
    }
    const total = chunks.reduce((a, b) => a + b, 0);
    return { spawned, simSeconds: 10, msPerSimSecond: +(total / 10).toFixed(1), chunkMs: { mean: +(total / 100).toFixed(1), max: +Math.max(...chunks).toFixed(1) } };
  });
  log("baseline", JSON.stringify(results.baseline));
  await page.close();
}

// ---- 2 + 3. Candidates, timings and determinism ----
const stats = (f) => {
  const s = [...f].sort((a, b) => a - b);
  return { mean: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2), max: +s[s.length - 1].toFixed(2) };
};
// The settings tried: our solver at 2 iterations per substep, with bodies at rest sleeping and without. (Havok, the other phase 0
// candidate, was removed after the test; its numbers are in docs/physics-phase0.md and its code in the phase 0 commit.)
const CANDIDATES = [
  { key: "xpbd-sleep", engine: "xpbd", iters: 2, sleeping: true },
  { key: "xpbd-nosleep", engine: "xpbd", iters: 2, sleeping: false },
];
// A run is 12 s (1440 substeps, 720 frames of 1/60 s): start 0-3 s, shoves 3-6 s, settling 6-9 s, settled 9-12 s
const STEPS = 1440;
async function runOne(page, c, scenario, n) {
  const r = await page.evaluate(async ({ c, scenario, n, STEPS }) => {
    const setup = await window.bench.setup(c.engine, n, 1, c.iters, scenario, c.sleeping);
    const frames = window.bench.runFixed(STEPS);
    return { setup, frames, hash: window.bench.hash(), asleep: window.bench.asleep(), residuals: window.bench.residuals() };
  }, { c, scenario, n, STEPS });
  return {
    start: stats(r.frames.slice(0, 180)), shoves: stats(r.frames.slice(180, 360)), settled: stats(r.frames.slice(540, 720)),
    msPerSimSecond: +(r.frames.reduce((a, b) => a + b, 0) / (STEPS / 120)).toFixed(1),
    setupMs: +r.setup.setupMs.toFixed(0), hash: r.hash, asleepAtEnd: r.asleep, residuals: r.residuals,
  };
}
async function runCandidates(page, label, list = CANDIDATES) {
  const out = {};
  for (const c of list) for (const scenario of ["heap", "lines"]) {
    const key = `${c.key}/${scenario}`;
    out[key] = await runOne(page, c, scenario, 200);
    log(label, key, JSON.stringify(out[key]));
  }
  return out;
}

{
  const page = await benchPage();
  results.candidates = await runCandidates(page, "run1");
  // Scaling on the lines scene
  results.scaling = {};
  for (const c of [CANDIDATES[0]]) for (const n of [50, 100]) {
    const r = await runOne(page, c, "lines", n);
    results.scaling[`${c.key}/lines/${n}`] = { shoves: r.shoves.mean, settled: r.settled.mean, residuals: r.residuals };
    log("scaling", `${c.key}/lines/${n}`, JSON.stringify(results.scaling[`${c.key}/lines/${n}`]));
  }
  // Jittered frames through the accumulator, the same substeps
  results.jitter = {};
  for (const c of CANDIDATES) for (const scenario of ["heap", "lines"]) {
    results.jitter[`${c.key}/${scenario}`] = await page.evaluate(async ({ c, scenario, STEPS }) => {
      await window.bench.setup(c.engine, 200, 1, c.iters, scenario, c.sleeping);
      const frames = window.bench.runJitter(STEPS, 7);
      return { frames, hash: window.bench.hash() };
    }, { c, scenario, STEPS });
  }
  await page.close();
}
{
  // A second fresh load: same hashes?
  const page = await benchPage();
  results.secondLoad = {};
  for (const c of CANDIDATES) for (const scenario of ["heap", "lines"]) {
    results.secondLoad[`${c.key}/${scenario}`] = await page.evaluate(async ({ c, scenario, STEPS }) => {
      await window.bench.setup(c.engine, 200, 1, c.iters, scenario, c.sleeping);
      window.bench.runFixed(STEPS);
      return window.bench.hash();
    }, { c, scenario, STEPS });
  }
  await page.close();
}
results.determinism = {};
for (const key of Object.keys(results.candidates)) {
  const first = results.candidates[key].hash;
  results.determinism[key] = { first, secondLoad: results.secondLoad[key], jittered: results.jitter[key].hash, jitterFrames: results.jitter[key].frames,
    sameAcrossLoads: first === results.secondLoad[key], sameUnderJitter: first === results.jitter[key].hash };
  log("determinism", key, JSON.stringify(results.determinism[key]));
}

// ---- 4. Phone proxy ----
if (throttle > 1) {
  const page = await benchPage();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  results.throttled = await runCandidates(page, `cpu/${throttle}`);
  await page.close();
}

// ---- 5. Today's desktop frame on the real GPU (a second Chrome without swiftshader) ----
if (!args.includes("--skip-gpu")) {
  const gpu = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await gpu.newPage({ viewport: { width: 1440, height: 960 } });
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.game && window.game.spawnUnit, undefined, { polling: 100, timeout: 120000 });
  results.desktopFrame = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl && gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
    window.game.skipTitleIntro();
    window.advanceTime(50);
    for (let i = 0; i < 100; i++) {
      const rank = Math.floor(i / 10), file = i % 10;
      window.game.spawnUnit("medieval.squire", 0, { x: -6 - rank * 0.9, z: -4.5 + file * 1.0 });
      window.game.spawnUnit("tribal.clubber", 1, { x: 6 + rank * 0.9, z: -4.5 + file * 1.0 });
    }
    window.advanceTime(50);
    window.game.startBattleImmediate();
    for (let i = 0; i < 60; i++) window.advanceTime(16);
    const f = [];
    for (let i = 0; i < 240; i++) { const t0 = performance.now(); window.advanceTime(16); f.push(performance.now() - t0); }
    f.sort((a, b) => a - b);
    return { renderer, frameMs: { mean: +(f.reduce((a, b) => a + b, 0) / f.length).toFixed(2), p95: +f[Math.floor(f.length * 0.95)].toFixed(2) } };
  });
  log("desktop frame today (tick + render, no physics)", JSON.stringify(results.desktopFrame));
  await gpu.close();
}

// Capture overhead: the physics' ms per simulated second over today's
if (results.baseline) {
  results.captureRatio = {};
  for (const [key, c] of Object.entries(results.candidates)) {
    results.captureRatio[key] = +((results.baseline.msPerSimSecond + c.msPerSimSecond) / results.baseline.msPerSimSecond).toFixed(2);
  }
  log("capture ratio (pass <= 1.5)", JSON.stringify(results.captureRatio));
}

fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(results, null, 1));
await browser.close();
kill();
process.exit(0);
