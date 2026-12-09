// Phase 4b (docs/physics-phase4.md): balance from the stance. A lumped model, not a free body: each man keeps a balance offset across the
// ground (in the crowd profile's pressure units) that pushes add to and his recovery shrinks; he topples when it passes his topple threshold
// scaled by how far his feet reach that way, against how far they reach ahead of him at rest. His feet are his animated pose as the
// ragdolls' world last drove it (crowd.ts LivingShape), so a wide stance holds sideways and a stride holds along it. Under full only.
import type { LivingShape } from "./crowd";

export type BalanceMode = "off" | "shadow" | "on";

/** Toe and heel beyond the ankle point (m, at the bench man's size): the feet are points at the ankles */
const FOOT_REACH = 0.12;
/** A support this small (m) still counts: a man on one foot */
const MIN_SUPPORT = 0.05;
/** The stance moves a threshold at most this far either way: a long stride doesn't make a man a wall, nor a lifted foot a skittle */
const MIN_SCALE = 0.6;
const MAX_SCALE = 1.8;

export const balance = {
  mode: "off" as BalanceMode,
  /** The man's stance, if he has a kinematic body (set by main.ts: ragdolls.livingShape) */
  stanceOf: null as ((unit: object) => LivingShape | undefined) | null,
  /** shadow/on: how the stance rule's decisions compare with the accumulator's, per push */
  log: { pushes: 0, both: 0, accumulatorOnly: 0, stanceOnly: 0, turned45: 0, opposed: 0, noStance: 0, wallShares: 0, wallTopples: 0 },
  clearLog(): void { for (const k of Object.keys(this.log) as (keyof typeof this.log)[]) this.log[k] = 0; },
};

/** How far the feet reach from the root along (dx, dz), unit length: the farthest foot's reach that way plus the foot itself */
export function supportAlong(shape: LivingShape, dx: number, dz: number): number {
  const p = shape.pts;
  let best = -Infinity;
  for (const k of [11, 14]) {
    const along = (p[k * 3] - shape.rootX) * dx + (p[k * 3 + 2] - shape.rootZ) * dz;
    if (along > best) best = along;
  }
  return Math.max(MIN_SUPPORT, best + restSupport(shape));
}

/** A man standing with his ankles under his root reaches this far any way: the foot and the shin's thickness */
function restSupport(shape: LivingShape): number {
  return FOOT_REACH + Math.max(shape.radii[7], shape.radii[9]);
}

/**
 * The stance's scale on a threshold for a lean along (dx, dz): its support that way against a man's standing with his ankles under him. 1
 * for a man so standing, so today's thresholds hold for the stance they were tuned on; a foot planted that way raises it, a foot lifted
 * from under him lowers it.
 */
export function stanceScale(shape: LivingShape, dx: number, dz: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, supportAlong(shape, dx, dz) / restSupport(shape)));
}
