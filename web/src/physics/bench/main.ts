// Phase 0 bench page (physics-bench.html). Not part of the game bundle.
//   ?scenario=heap|lines  &n=200  &seed=1  &iters=2  &headless=1 (no canvas: a NullEngine and window.bench only)
import { Engine } from "@babylonjs/core/Engines/engine";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateCapsule } from "@babylonjs/core/Meshes/Builders/capsuleBuilder";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { BenchWorld, FULL_STEPS, PARTS, PART_COUNT, POINTS, RUN_STEPS, SETTLED_FROM, SUBSTEP, Scenario, scenarioSpawns, hashNumbers, makeRng, penetration } from "./rig";
import { XpbdWorld } from "./xpbd";

const params = new URLSearchParams(location.search);
const headless = params.get("headless") === "1";
const canvas = document.getElementById("c") as HTMLCanvasElement;
const engine = headless ? new NullEngine() : new Engine(canvas, true);
let scene = new Scene(engine);
let world: BenchWorld | null = null;
let pose = new Float64Array(0);

/**
 * A fresh world. `kind` names the engine: only "xpbd" now (Havok was the other candidate; it lives in this folder's history at the
 * phase 0 commit). `iters` is the solver's iterations per substep; `sleeping` lets bodies at rest sleep.
 */
async function makeWorld(kind: string, n: number, seed: number, iters: number, scenario: Scenario = "heap", sleeping = true): Promise<{ setupMs: number; loadMs: number }> {
  if (kind !== "xpbd") throw new Error(`unknown engine ${kind}`);
  if (world) world.dispose();
  scene.dispose();
  scene = new Scene(engine);
  const t0 = performance.now();
  world = new XpbdWorld(scenarioSpawns(scenario, n, seed), seed, iters, sleeping);
  pose = new Float64Array(n * PART_COUNT * 7);
  return { setupMs: performance.now() - t0, loadMs: 0 };
}

function poseHash(): string {
  world!.readPose(pose);
  return hashNumbers(pose);
}

/** Step `steps` substeps one at a time; returns the time of each pair of substeps (one 1/60 s frame) */
function runFixed(steps: number): number[] {
  const frames: number[] = [];
  for (let s = 0; s < steps; s += 2) {
    const t0 = performance.now();
    world!.step();
    if (s + 1 < steps) world!.step();
    frames.push(performance.now() - t0);
  }
  return frames;
}

/** Feed jittered frame times through an accumulator until `steps` substeps have run, as the live loop would */
function runJitter(steps: number, jitterSeed: number): number {
  const rng = makeRng(jitterSeed);
  let acc = 0;
  let frames = 0;
  const target = world!.stepIndex + steps;
  while (world!.stepIndex < target) {
    acc += 1 / 144 + rng() * (1 / 24 - 1 / 144);
    frames++;
    while (acc >= SUBSTEP && world!.stepIndex < target) {
      world!.step();
      acc -= SUBSTEP;
    }
  }
  return frames;
}

(window as unknown as { bench: unknown }).bench = {
  setup: makeWorld,
  runFixed,
  runJitter,
  hash: poseHash,
  awake: () => world?.awakeParts?.() ?? -1,
  stepIndex: () => world?.stepIndex ?? 0,
  /** How well the pose holds up now: deepest overlap between bodies (m) and the worst joint gap (m) */
  residuals: () => {
    world!.readPose(pose);
    const pen = penetration(pose, world!.bodyCount);
    return { penMax: +pen.max.toFixed(4), penMean: +pen.mean.toFixed(4), penPairs: pen.pairs, jointGap: +world!.jointGap().toFixed(4) };
  },
  asleep: () => (world as XpbdWorld | null)?.sleepingBodies() ?? 0,
  /** The world itself, for inspecting it from the console */
  world: () => world,
};

// ---- Visible mode: draw the parts and run the live loop through an accumulator ----
if (!headless) {
  const kind = "xpbd";
  const n = Number(params.get("n") ?? 200);
  const seed = Number(params.get("seed") ?? 1);
  const iters = Number(params.get("iters") ?? 2);
  const scenario = (params.get("scenario") ?? "heap") as Scenario;
  const hud = document.getElementById("hud") as HTMLDivElement;
  let meshes: { mesh: Mesh; buf: Float32Array }[] = [];
  const mtx = new Matrix();
  const one = new Vector3(1, 1, 1);
  const q = new Quaternion();
  const pos = new Vector3();

  const build = async () => {
    await makeWorld(kind, n, seed, iters, scenario);
    scene.clearColor = new Color4(0.93, 0.9, 0.84, 1);
    const cam = new ArcRotateCamera("cam", -Math.PI / 3, Math.PI / 3.2, 16, new Vector3(0, 0.8, 0), scene);
    cam.attachControl(canvas, true);
    cam.wheelPrecision = 30;
    new HemisphericLight("h", new Vector3(0, 1, 0), scene).intensity = 0.7;
    const sun = new DirectionalLight("d", new Vector3(-0.5, -1, -0.3), scene);
    sun.intensity = 0.6;
    const ground = CreateGround("g", { width: 40, height: 40 }, scene);
    const gm = new StandardMaterial("gm", scene);
    gm.diffuseColor = new Color3(0.55, 0.62, 0.45);
    ground.material = gm;
    const colors = [new Color3(0.85, 0.3, 0.25), new Color3(0.95, 0.8, 0.6), new Color3(0.3, 0.45, 0.8), new Color3(0.95, 0.8, 0.6), new Color3(0.35, 0.3, 0.3), new Color3(0.35, 0.3, 0.3)];
    const kinds = new Map<number, number>();
    for (const part of PARTS) kinds.set(part.kind, (kinds.get(part.kind) ?? 0) + 1);
    meshes = [];
    for (const [k, perBody] of [...kinds.entries()].sort((a, b) => a[0] - b[0])) {
      const part = PARTS.find((p) => p.kind === k)!;
      const h = Vector3.Distance(Vector3.FromArray(POINTS[part.a]), Vector3.FromArray(POINTS[part.b]));
      const mesh = CreateCapsule(`k${k}`, { height: h + part.radius * 2, radius: part.radius, tessellation: 10, subdivisions: 1 }, scene);
      const mat = new StandardMaterial(`m${k}`, scene);
      mat.diffuseColor = colors[k];
      mesh.material = mat;
      const buf = new Float32Array(perBody * n * 16);
      mesh.thinInstanceSetBuffer("matrix", buf, 16, false);
      meshes[k] = { mesh, buf };
    }
  };

  const draw = () => {
    world!.readPose(pose);
    const fill = new Array(meshes.length).fill(0);
    for (let i = 0, o = 0; i < world!.bodyCount * PART_COUNT; i++, o += 7) {
      const k = PARTS[i % PART_COUNT].kind;
      pos.set(pose[o], pose[o + 1], pose[o + 2]);
      q.set(pose[o + 3], pose[o + 4], pose[o + 5], pose[o + 6]);
      Matrix.ComposeToRef(one, q, pos, mtx);
      mtx.copyToArray(meshes[k].buf, fill[k] * 16);
      fill[k]++;
    }
    for (const m of meshes) m.mesh.thinInstanceBufferUpdated("matrix");
  };

  let acc = 0;
  // Physics cost per 1/60 s of game time (two substeps), smoothed: the same unit as docs/physics-phase0.md. A slow device runs several
  // substeps in one drawn frame to catch up; dividing by the substeps run keeps that catch-up from inflating the figure.
  let physMs = 0;
  let worstShoves = 0;
  // The settled window's mean, from its total time and substeps
  let settledMs = 0;
  let settledSteps = 0;
  let frameMs = 16;
  let last = performance.now();
  let busy = false;
  const restart = async () => {
    busy = true;
    await build();
    acc = 0;
    physMs = 0;
    worstShoves = 0;
    settledMs = 0;
    settledSteps = 0;
    busy = false;
  };
  window.addEventListener("keydown", (e) => { if (e.key === "r") void restart(); });
  void restart();
  engine.runRenderLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    frameMs = frameMs * 0.95 + (now - last) * 0.05;
    last = now;
    if (busy || !world) return;
    acc += dt;
    const t0 = performance.now();
    let steps = 0;
    while (acc >= SUBSTEP) {
      world.step();
      acc -= SUBSTEP;
      steps++;
    }
    const spent = performance.now() - t0;
    if (steps > 0) physMs = physMs * 0.9 + (spent / steps) * 2 * 0.1;
    const phase = world.stepIndex < 360 ? "start" : world.stepIndex < RUN_STEPS ? "shoves" : world.stepIndex < SETTLED_FROM ? "settling" : "settled";
    if (phase === "shoves") worstShoves = Math.max(worstShoves, physMs);
    if (phase === "settled") { settledMs += spent; settledSteps += steps; }
    draw();
    scene.render();
    const asleep = (world as XpbdWorld).sleepingBodies();
    const settled = settledSteps ? `${((settledMs / settledSteps) * 2).toFixed(1)}` : "-";
    // fps below 60 with a small physics figure means drawing, not physics, is the limit on this device
    hud.textContent = `${world.name}  ${scenario}  ${world.bodyCount} bodies (${asleep} asleep)  ${phase}  t=${(world.stepIndex * SUBSTEP).toFixed(1)}s  ` +
      `physics ${physMs.toFixed(1)} ms per 1/60 s (worst in shoves ${worstShoves.toFixed(1)}, settled ${settled})  ${(1000 / frameMs).toFixed(0)} fps  [r] restart`;
    if (world.stepIndex >= FULL_STEPS) void restart();
  });
  window.addEventListener("resize", () => engine.resize());
}
