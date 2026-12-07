// Phase 0 engine test: the scenes the bench builds (docs/physics-phase0.md). A humanoid of 10 capsules on 15 points, in a dropped heap or
// two charging lines, then shoved. Everything here is plain data and a seeded generator, kept engine-neutral: Havok was built from it too
// until it lost the test.

export const SUBSTEP = 1 / 120;
/** Substeps of the heap (drop and settle) before the first shove */
export const SHOVE_AT = 360;
/** The second shove: every body kicked in its own seeded direction */
export const KICK_AT = 540;
/** The test's shoves are over by here (6 s) */
export const RUN_STEPS = 720;
/** The full run (12 s): its last 3 s, from SETTLED_FROM, are the settled window, where bodies at rest can sleep */
export const FULL_STEPS = 1440;
export const SETTLED_FROM = 1080;

/** Seeded generator (mulberry32). Physics never touches Math.random. */
export function makeRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type V3 = [number, number, number];

/** The rig's points, standing, facing +z, feet on y = 0 */
export const POINTS: V3[] = [
  [0, 0.95, 0], // 0 pelvis
  [0, 1.45, 0], // 1 neck
  [0, 1.75, 0], // 2 head top
  // Arms 0.24 m out, so at rest no part touches another it is not jointed to (forearm to torso 0.24 > 0.21, forearm to thigh 0.14 > 0.13)
  [-0.24, 1.42, 0], // 3 left shoulder
  [-0.24, 1.14, 0], // 4 left elbow
  [-0.24, 0.88, 0], // 5 left hand
  [0.24, 1.42, 0], // 6 right shoulder
  [0.24, 1.14, 0], // 7 right elbow
  [0.24, 0.88, 0], // 8 right hand
  [-0.1, 0.92, 0], // 9 left hip
  [-0.1, 0.5, 0], // 10 left knee
  [-0.1, 0.08, 0], // 11 left foot
  [0.1, 0.92, 0], // 12 right hip
  [0.1, 0.5, 0], // 13 right knee
  [0.1, 0.08, 0], // 14 right foot
];
export const POINT_COUNT = POINTS.length;

export interface Part {
  name: string;
  a: number;
  b: number;
  radius: number;
  mass: number;
  /** Shape kind for drawing: parts with the same kind share one mesh */
  kind: number;
}
export const PARTS: Part[] = [
  { name: "torso", a: 0, b: 1, radius: 0.16, mass: 25, kind: 0 },
  { name: "head", a: 1, b: 2, radius: 0.11, mass: 5, kind: 1 },
  { name: "upperArmL", a: 3, b: 4, radius: 0.06, mass: 3, kind: 2 },
  { name: "foreArmL", a: 4, b: 5, radius: 0.05, mass: 2, kind: 3 },
  { name: "upperArmR", a: 6, b: 7, radius: 0.06, mass: 3, kind: 2 },
  { name: "foreArmR", a: 7, b: 8, radius: 0.05, mass: 2, kind: 3 },
  { name: "thighL", a: 9, b: 10, radius: 0.08, mass: 8, kind: 4 },
  { name: "shinL", a: 10, b: 11, radius: 0.065, mass: 4, kind: 5 },
  { name: "thighR", a: 12, b: 13, radius: 0.08, mass: 8, kind: 4 },
  { name: "shinR", a: 13, b: 14, radius: 0.065, mass: 4, kind: 5 },
];
export const PART_COUNT = PARTS.length;

export interface Joint {
  name: string;
  /** Parent and child part */
  parent: number;
  child: number;
  /** The point the joint sits on */
  at: number;
  /** hinge: bends about the rig's x axis between min and max (radians); ball: a cone of `swing` on each axis */
  kind: "hinge" | "ball";
  min?: number;
  max?: number;
  swing?: number;
}
export const JOINTS: Joint[] = [
  { name: "neck", parent: 0, child: 1, at: 1, kind: "ball", swing: 0.6 },
  { name: "shoulderL", parent: 0, child: 2, at: 3, kind: "ball", swing: 1.4 },
  { name: "elbowL", parent: 2, child: 3, at: 4, kind: "hinge", min: -2.4, max: 0.05 },
  { name: "shoulderR", parent: 0, child: 4, at: 6, kind: "ball", swing: 1.4 },
  { name: "elbowR", parent: 4, child: 5, at: 7, kind: "hinge", min: -2.4, max: 0.05 },
  { name: "hipL", parent: 0, child: 6, at: 9, kind: "ball", swing: 1.1 },
  { name: "kneeL", parent: 6, child: 7, at: 10, kind: "hinge", min: -0.05, max: 2.3 },
  { name: "hipR", parent: 0, child: 8, at: 12, kind: "ball", swing: 1.1 },
  { name: "kneeR", parent: 8, child: 9, at: 13, kind: "hinge", min: -0.05, max: 2.3 },
];

/** Where each body starts: its pelvis position, a tilt and a yaw */
export interface Spawn {
  pos: V3;
  yaw: number;
  /** 0 standing, or a quarter turn about x to lie on its back or front */
  tilt: number;
}

/**
 * The heap: lying bodies in crossed layers of 40 over a 7.8 x 7.5 m footprint, half a metre apart in height (five layers for 200), with a
 * seeded jitter so they do not stack cleanly.
 */
export function heapSpawns(count: number, seed: number): Spawn[] {
  const rng = makeRng(seed);
  const out: Spawn[] = [];
  const perLayer = 40;
  for (let i = 0; i < count; i++) {
    const layer = Math.floor(i / perLayer);
    const k = i % perLayer;
    const col = k % 4;
    const row = Math.floor(k / 4);
    // Slots wide enough that no two bodies touch at the start, jitter included: a lying body is about 1.85 m long and 0.58 m across the
    // hands, and the yaw jitter swings its ends up to 0.05 m sideways
    const along = -2.925 + col * 1.95;
    const across = -3.375 + row * 0.75;
    const crossed = layer % 2 === 1;
    const jx = (rng() - 0.5) * 0.06;
    const jz = (rng() - 0.5) * 0.06;
    const jyaw = (rng() - 0.5) * 0.1;
    const x = crossed ? across + jx : along + jx;
    const z = crossed ? along + jz : across + jz;
    const tilt = rng() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
    // Tilted, the head runs along z; a quarter yaw turns it along x for the uncrossed layers
    out.push({ pos: [x, 0.25 + layer * 0.5, z], yaw: (crossed ? 0 : Math.PI / 2) + jyaw, tilt });
  }
  return out;
}

/**
 * The battle lines: two blocks of standing bodies, 10 deep, 0.8 m apart, 3 m between the fronts. They charge at the first substep (see
 * shoveVelocity), so they meet, topple and pile up the way a real clash would, spread over a wider area than the heap.
 */
export function lineSpawns(count: number, seed: number): Spawn[] {
  const rng = makeRng(seed);
  const out: Spawn[] = [];
  const perSide = Math.ceil(count / 2);
  for (let i = 0; i < count; i++) {
    const side = i < perSide ? -1 : 1;
    const k = i % perSide;
    const rank = Math.floor(k / 10);
    const file = k % 10;
    const x = side * (1.5 + rank * 0.8) + (rng() - 0.5) * 0.15;
    const z = -3.6 + file * 0.8 + (rng() - 0.5) * 0.15;
    out.push({ pos: [x, POINTS[0][1], z], yaw: side < 0 ? Math.PI / 2 : -Math.PI / 2, tilt: 0 });
  }
  return out;
}

export type Scenario = "heap" | "lines";
/** Set by scenarioSpawns: the lines charge on the first substep, the heap does not */
let chargeAtStart = false;
export function scenarioSpawns(scenario: Scenario, count: number, seed: number): Spawn[] {
  chargeAtStart = scenario === "lines";
  return scenario === "lines" ? lineSpawns(count, seed) : heapSpawns(count, seed);
}

/**
 * A rig point placed in the world for a spawn: tilt about x around the pelvis (a quarter turn lays the body on its back or front, head
 * along z, arms still spread level), then yaw about y, then move to the spawn
 */
export function placePoint(p: V3, s: Spawn): V3 {
  const d = placeDir([p[0] - POINTS[0][0], p[1] - POINTS[0][1], p[2] - POINTS[0][2]], s);
  return [d[0] + s.pos[0], d[1] + s.pos[1], d[2] + s.pos[2]];
}

/** A rig direction turned like placePoint, without the move */
export function placeDir(d: V3, s: Spawn): V3 {
  const ct = Math.cos(s.tilt), st = Math.sin(s.tilt);
  const x1 = d[0];
  const y1 = d[1] * ct - d[2] * st;
  const z1 = d[1] * st + d[2] * ct;
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
  return [x1 * cy + z1 * sy, y1, -x1 * sy + z1 * cy];
}

/**
 * The shoves, as a velocity per body set at a given substep. At SHOVE_AT the two halves of the heap are thrown into each other; at KICK_AT
 * every body gets a seeded kick.
 */
export function shoveVelocity(step: number, body: number, pelvisX: number, seed: number): V3 | null {
  // The lines charge on the first substep; the heap starts at rest
  if (step === 0 && chargeAtStart) return [pelvisX < 0 ? 4 : -4, 0, 0];
  if (step === SHOVE_AT) return [pelvisX < 0 ? 5 : -5, 1, 0];
  if (step === KICK_AT) {
    const rng = makeRng(seed * 7919 + body * 104729);
    const a = rng() * Math.PI * 2;
    return [Math.cos(a) * 4, 2 + rng() * 2, Math.sin(a) * 4];
  }
  return null;
}

/** FNV-1a over the raw bits of the numbers, for comparing runs exactly */
export function hashNumbers(values: Float64Array): string {
  const u = new Uint32Array(values.buffer, values.byteOffset, values.length * 2);
  let h = 0x811c9dc5;
  for (let i = 0; i < u.length; i++) {
    h ^= u[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Squared distance between segments a0-a1 and b0-b1 (Ericson, Real-Time Collision Detection 5.1.9) */
export function segmentDistance2(a0: V3, a1: V3, b0: V3, b1: V3): number {
  const d1 = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]];
  const d2 = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]];
  const r = [a0[0] - b0[0], a0[1] - b0[1], a0[2] - b0[2]];
  const a = d1[0] * d1[0] + d1[1] * d1[1] + d1[2] * d1[2];
  const e = d2[0] * d2[0] + d2[1] * d2[1] + d2[2] * d2[2];
  const f = d2[0] * r[0] + d2[1] * r[1] + d2[2] * r[2];
  const c = d1[0] * r[0] + d1[1] * r[1] + d1[2] * r[2];
  const b = d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2];
  const denom = a * e - b * b;
  let s = denom > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / denom)) : 0;
  let t = (b * s + f) / e;
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
  else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
  const x = a0[0] + d1[0] * s - (b0[0] + d2[0] * t);
  const y = a0[1] + d1[1] * s - (b0[1] + d2[1] * t);
  const z = a0[2] + d1[2] * s - (b0[2] + d2[2] * t);
  return x * x + y * y + z * z;
}

/**
 * How well a pose holds up, an engine-neutral check: the deepest overlap between capsules of different bodies, and the mean over
 * the overlapping pairs. Built from the drawn pose (centre, rotation and the part's length), so it sees what a player would see.
 */
export function penetration(pose: Float64Array, bodies: number): { max: number; mean: number; pairs: number } {
  const ends: V3[][] = [];
  for (let i = 0; i < bodies * PART_COUNT; i++) {
    const part = PARTS[i % PART_COUNT];
    const h = Math.hypot(POINTS[part.b][0] - POINTS[part.a][0], POINTS[part.b][1] - POINTS[part.a][1], POINTS[part.b][2] - POINTS[part.a][2]) / 2;
    const o = i * 7;
    const [qx, qy, qz, qw] = [pose[o + 3], pose[o + 4], pose[o + 5], pose[o + 6]];
    // The part's +y axis turned by its rotation
    const ux = 2 * (qx * qy - qw * qz), uy = 1 - 2 * (qx * qx + qz * qz), uz = 2 * (qy * qz + qw * qx);
    ends.push([[pose[o] - ux * h, pose[o + 1] - uy * h, pose[o + 2] - uz * h], [pose[o] + ux * h, pose[o + 1] + uy * h, pose[o + 2] + uz * h]]);
  }
  let max = 0, sum = 0, pairs = 0;
  for (let b = 0; b < bodies; b++) {
    const cb = ends[b * PART_COUNT][0];
    for (let o = b + 1; o < bodies; o++) {
      const co = ends[o * PART_COUNT][0];
      if (Math.abs(cb[0] - co[0]) > 2.2 || Math.abs(cb[1] - co[1]) > 2.2 || Math.abs(cb[2] - co[2]) > 2.2) continue;
      for (let k = 0; k < PART_COUNT; k++) for (let m = 0; m < PART_COUNT; m++) {
        const rr = PARTS[k].radius + PARTS[m].radius;
        const A = ends[b * PART_COUNT + k], B = ends[o * PART_COUNT + m];
        const d2 = segmentDistance2(A[0], A[1], B[0], B[1]);
        if (d2 >= rr * rr) continue;
        const pen = rr - Math.sqrt(d2);
        max = Math.max(max, pen);
        sum += pen;
        pairs++;
      }
    }
  }
  return { max, mean: pairs ? sum / pairs : 0, pairs };
}

/** What an engine offers the bench */
export interface BenchWorld {
  readonly name: string;
  readonly bodyCount: number;
  /** One fixed substep of SUBSTEP seconds; the shoves fire inside it by substep number */
  step(): void;
  readonly stepIndex: number;
  /** Every part's centre and rotation (x, y, z, qx, qy, qz, qw per part), body by body */
  readPose(out: Float64Array): void;
  /** Parts still moving, for the report */
  awakeParts?(): number;
  /** The worst joint error in metres: how far apart the two sides of a joint (or the ends of a bone) have drifted */
  jointGap(): number;
  dispose(): void;
}
