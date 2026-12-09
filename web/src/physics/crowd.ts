// Phase 4a slice 3 (docs/physics-phase4.md): crowd contact from part shapes. Two living men touch where their part capsules touch, not where
// their circles do. Each man's capsules are his animated pose as the ragdolls' world last had it (ragdolls.ts keeps it with the root's
// position then), shifted by how far his root has moved since. The battle's crowd resolver asks one pair at a time, in its own order.
import { PARTS, PART_COUNT, POINT_COUNT } from "./bench/rig";
import type { PartShape } from "./shapes";

/** A living man's shape: his 15 points, his root's x and z when they were read, and each part's radius */
export interface LivingShape {
  pts: Float64Array;
  rootX: number;
  rootZ: number;
  radii: Float64Array;
  /** Farthest any point is across the ground from his root, plus the widest radius: for a quick reject */
  reach: number;
  /** Each part's box, radius included, where it was read (min x, max x, min y, max y, min z, max z), then the whole body's */
  box: Float64Array;
}

export interface PartContact {
  /** How deep the deepest pair of capsules sits in each other (m) */
  overlap: number;
  /** Across the ground, from the first man toward the second, unit length */
  nx: number;
  nz: number;
  /** Which parts touched deepest (PARTS index), for the logs */
  partA: number;
  partB: number;
}

/** Parts that count: by default all of them */
export const ALL_PARTS: readonly number[] = PARTS.map((_, i) => i);
/** Torso, head and legs: arms swing with every stride and blow */
export const TRUNK_AND_LEGS: readonly number[] = PARTS.map((p, i) => (p.name.includes("Arm") ? -1 : i)).filter((i) => i >= 0);

/** Into `into` (reused when given): the shape of a man posed at `pts`, his root at rootX, rootZ */
export function shapeOf(pts: ArrayLike<number>, rootX: number, rootZ: number, radii: Float64Array, into?: LivingShape): LivingShape {
  const out = into ?? { pts: new Float64Array(POINT_COUNT * 3), rootX: 0, rootZ: 0, radii, reach: 0, box: new Float64Array((PART_COUNT + 1) * 6) };
  out.pts.set(pts);
  out.rootX = rootX;
  out.rootZ = rootZ;
  out.radii = radii;
  let reach = 0;
  for (let k = 0; k < POINT_COUNT; k++) reach = Math.max(reach, Math.hypot(pts[k * 3] - rootX, pts[k * 3 + 2] - rootZ));
  let widest = 0;
  for (let i = 0; i < PART_COUNT; i++) widest = Math.max(widest, radii[i]);
  out.reach = reach + widest;
  const box = out.box, W = PART_COUNT * 6;
  box[W] = box[W + 2] = box[W + 4] = Infinity;
  box[W + 1] = box[W + 3] = box[W + 5] = -Infinity;
  for (let i = 0; i < PART_COUNT; i++) {
    const P = PARTS[i], r = radii[i], o = i * 6;
    for (let c = 0; c < 3; c++) {
      const u = pts[P.a * 3 + c], v = pts[P.b * 3 + c];
      box[o + c * 2] = Math.min(u, v) - r;
      box[o + c * 2 + 1] = Math.max(u, v) + r;
      if (box[o + c * 2] < box[W + c * 2]) box[W + c * 2] = box[o + c * 2];
      if (box[o + c * 2 + 1] > box[W + c * 2 + 1]) box[W + c * 2 + 1] = box[o + c * 2 + 1];
    }
  }
  return out;
}

const TAG_OF_PART = PARTS.map((p) => (p.name === "torso" ? "torso" : p.name === "head" ? "head" : p.name.includes("Arm") ? "arm" : "leg"));

/**
 * Each part's radius for a unit type, from its fitted shapes (physics/unitShapes.ts, fitted to the figure as drawn). A capsule gives its
 * radius; a box its middle half extent, the width across its long axis. A shape counts for the part whose joint it rides (`partOfBone`: a
 * shoulder piece widens the upper arm, not the forearm); one on another frame (a cape's pivot) counts for every part of its tag that has no
 * shape of its own. Where a part has neither, the bench man's radius scaled by `size`. Held weapons and shields don't count.
 *
 * `plain` is for a figure drawn without an art design (the old look, `?art=none`), whose shapes are much thinner than the wood figures the
 * crowd was tuned on (docs/physics-phase4.md 4e): its carried shield widens the part that holds it (a wood design's boards already count, as
 * that arm), and its torso is at least `plain.torsoFloor` wide. A designed figure is left as it was.
 */
export function partRadii(
  shapes: readonly PartShape[] | null, size: number, partOfBone: (bone: readonly number[]) => number = () => -1,
  plain?: { torsoFloor: number },
): Float64Array {
  const own = new Float64Array(PART_COUNT);
  const byTag = new Map<string, number>();
  for (const s of shapes ?? []) {
    if (s.part === "weapon") continue;
    if (s.part === "shield" && !plain) continue;
    const r = s.kind === "capsule" ? s.r : [...s.h].sort((x, y) => x - y)[1];
    const i = partOfBone(s.bone);
    if (i >= 0) own[i] = Math.max(own[i], r);
    else if (s.part !== "shield") byTag.set(s.part, Math.max(byTag.get(s.part) ?? 0, r));
  }
  const radii = Float64Array.from(PARTS.map((p, i) => own[i] > 0 ? own[i] : byTag.get(TAG_OF_PART[i]) ?? p.radius * size));
  if (plain) radii[TORSO] = Math.max(radii[TORSO], plain.torsoFloor);
  return radii;
}

const TORSO = PARTS.findIndex((p) => p.name === "torso");
/** A plain figure's torso is at least this share of its type's crowd circle (`collisionRadius`): a wood clubber's own share, 0.25 of 0.42 */
export const PLAIN_TORSO_SHARE = 0.6;

/**
 * The deepest contact between two men's capsules, their radii scaled by `scale` (the resolver's closeness for allies), or null if none
 * touch. `ax, az` and `bx, bz` are their roots now.
 */
export function partContact(
  a: LivingShape, ax: number, az: number,
  b: LivingShape, bx: number, bz: number,
  scale = 1, parts: readonly number[] = ALL_PARTS,
): PartContact | null {
  const sax = ax - a.rootX, saz = az - a.rootZ, sbx = bx - b.rootX, sbz = bz - b.rootZ;
  const dx0 = bx - ax, dz0 = bz - az;
  const far = (a.reach + b.reach) * Math.max(1, scale);
  if (dx0 * dx0 + dz0 * dz0 > far * far) return null;
  // Boxes (radii unscaled: allies' scale is under 1, so they only grow the box): the whole bodies, then each pair of parts
  const ba = a.box, bb = b.box, W = PART_COUNT * 6;
  if (scale <= 1 && !boxesMeet(ba, W, sax, saz, bb, W, sbx, sbz)) return null;
  let best: PartContact | null = null;
  const A = a.pts, B = b.pts;
  for (const i of parts) {
    const P = PARTS[i];
    if (scale <= 1 && !boxesMeet(ba, i * 6, sax, saz, bb, W, sbx, sbz)) continue;
    const ra = a.radii[i] * scale;
    const a0x = A[P.a * 3] + sax, a0y = A[P.a * 3 + 1], a0z = A[P.a * 3 + 2] + saz;
    const a1x = A[P.b * 3] + sax, a1y = A[P.b * 3 + 1], a1z = A[P.b * 3 + 2] + saz;
    for (const j of parts) {
      const Q = PARTS[j];
      if (scale <= 1 && !boxesMeet(ba, i * 6, sax, saz, bb, j * 6, sbx, sbz)) continue;
      const rr = ra + b.radii[j] * scale;
      const b0x = B[Q.a * 3] + sbx, b0y = B[Q.a * 3 + 1], b0z = B[Q.a * 3 + 2] + sbz;
      const b1x = B[Q.b * 3] + sbx, b1y = B[Q.b * 3 + 1], b1z = B[Q.b * 3 + 2] + sbz;
      closest(a0x, a0y, a0z, a1x, a1y, a1z, b0x, b0y, b0z, b1x, b1y, b1z);
      const d2 = cx * cx + cy * cy + cz * cz;
      if (d2 >= rr * rr) continue;
      const pen = rr - Math.sqrt(d2);
      if (best && pen <= best.overlap) continue;
      // Across the ground, from a to b; straight above each other, the roots say which way
      let nx = -cx, nz = -cz;
      let l = Math.hypot(nx, nz);
      if (l < 1e-4) { nx = dx0; nz = dz0; l = Math.hypot(nx, nz); }
      if (l < 1e-6) { nx = 1; nz = 0; l = 1; }
      best = { overlap: pen, nx: nx / l, nz: nz / l, partA: i, partB: j };
    }
  }
  return best;
}

function boxesMeet(a: Float64Array, i: number, ax: number, az: number, b: Float64Array, j: number, bx: number, bz: number): boolean {
  return a[i] + ax <= b[j + 1] + bx && b[j] + bx <= a[i + 1] + ax
    && a[i + 2] <= b[j + 3] && b[j + 2] <= a[i + 3]
    && a[i + 4] + az <= b[j + 5] + bz && b[j + 4] + bz <= a[i + 5] + az;
}

// Closest points of two segments (Ericson 5.1.9): leaves the gap from the second's point to the first's in cx, cy, cz
let cx = 0, cy = 0, cz = 0;
function closest(
  ax: number, ay: number, az: number, bx: number, by: number, bz: number,
  qx: number, qy: number, qz: number, ex: number, ey: number, ez: number,
): void {
  const d1x = bx - ax, d1y = by - ay, d1z = bz - az;
  const d2x = ex - qx, d2y = ey - qy, d2z = ez - qz;
  const rx = ax - qx, ry = ay - qy, rz = az - qz;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  const c = d1x * rx + d1y * ry + d1z * rz;
  const bb = d1x * d2x + d1y * d2y + d1z * d2z;
  const denom = a * e - bb * bb;
  let s = denom > 1e-12 ? Math.min(1, Math.max(0, (bb * f - c * e) / denom)) : 0;
  let t = e > 1e-12 ? (bb * s + f) / e : 0;
  if (t < 0) { t = 0; s = a > 1e-12 ? Math.min(1, Math.max(0, -c / a)) : 0; }
  else if (t > 1) { t = 1; s = a > 1e-12 ? Math.min(1, Math.max(0, (bb - c) / a)) : 0; }
  cx = ax + d1x * s - (qx + d2x * t);
  cy = ay + d1y * s - (qy + d2y * t);
  cz = az + d1z * s - (qz + d2z * t);
}

export { PART_COUNT };
