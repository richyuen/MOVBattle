// What Ancient 2's levels lay on the field besides. Where it is, campaign/stagePresentation.ts says; no one is stopped by it.
import type { LevelDesign } from "../../kit";
import { at, hash, type Geo, type Pt } from "../../wood/set";
import { facing } from "../../../../units/redesign/wood/shop";
import { tone } from "../joinery";
import { shortened } from "../lay";
import { eased } from "../storeys";
import { RAIL, levelShop } from "../table";
import { stain } from "../veneer";

/** The flags of the way to the stair (relief/maps/ancient_2.ts) */
const FLAG = stain(0.87, 0.8, 0.67);
/** Where the approach lies: along the army's front from .z0 up to the citadel, and back along the citadel's foot to the way to the stair; m */
const LEG = { x0: 24.3, x1: 27.7, z0: -2 }, WALK = { x0: 2.9, z0: 21.7, z1: 23.98 };
/** How far its flags stand over the turf's own top, and the rail round them, so that it looks let in: the turf under it cannot be cut away */
const UP = 0.05;

/** Renaissance vs Ancient 2: a flagged path along the army's front and back to the temple stair, a board of its own between two rails as the map's roads are */
const approach: LevelDesign = ({ scene, base }) => {
  const { shop, wood } = levelShop(scene, "a2lv");
  let n = 0;
  /** one flag, lying with the slope */
  const flag = (x0: number, x1: number, z0: number, z1: number): void => {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, lean = Math.atan2(base(x, z + 0.5) - base(x, z - 0.5), 1), roll = Math.atan2(base(x + 0.5, z) - base(x - 0.5, z), 1);
    shop.put(wood, eased(x1 - x0 - 0.05, 0.3, z1 - z0 - 0.05, 0.04), at(x, base(x, z) + UP - 0.3, z, 0, 1, 1, 1, -lean, roll), { tint: tone(FLAG, ++n, 0.2) });
  };
  for (let z = LEG.z0, k = 0; z < WALK.z0 - 0.1; k++) {
    const t = (WALK.z0 - LEG.z0) / 20, a = LEG.x0 + 0.8 + 0.7 * hash(k, 93), b = a + 0.9 + 0.6 * hash(k, 94);
    for (const [p, q] of [[LEG.x0, a], [a, b], [b, LEG.x1]]) flag(p, q, z, z + t);
    z += t;
  }
  for (let x = LEG.x1, k = 0; x > WALK.x0 + 0.1; k++) {
    const t = (LEG.x1 - WALK.x0) / 20, a = WALK.z0 + 0.75 + 0.75 * hash(k, 95);
    flag(x - t, x, WALK.z0, a); flag(x - t, x, a, WALK.z1);
    x -= t;
  }
  // the rail: round it on the side away from the wall, its section from the flags out over the turf and down into it
  const line = shortened([[WALK.x0 + 0.2, WALK.z0], [LEG.x0 - 0.9, WALK.z0], [LEG.x0 - 0.26, WALK.z0 - 0.26], [LEG.x0, WALK.z0 - 0.9], [LEG.x0, LEG.z0], [LEG.x1, LEG.z0], [LEG.x1, WALK.z1 + 0.1]] as Pt[], 1).slice(0, -1);
  // (closed by `shortened`; the way back from its end to its beginning is left out)
  const last = line.findIndex(([x, z], k) => k > 0 && x === LEG.x1 && z > WALK.z1), run = last > 0 ? line.slice(0, last + 1) : line;
  const g: Geo = { p: [], i: [], c: [] }, section = [[0, -0.12, 0.35], [0.03, UP + 0.02, 0.5], [0.14, UP + 0.07, 0.74], [0.38, UP + 0.075, 0.96], [0.56, UP + 0.02, 1], [0.68, -0.08, 0.9]];
  run.forEach(([x, z], k) => {
    const [ax, az] = run[Math.max(0, k - 1)], [bx, bz] = run[Math.min(run.length - 1, k + 1)], l = Math.hypot(bx - ax, bz - az) || 1, ox = (bz - az) / l, oz = -(bx - ax) / l;
    for (const [out, over, shade] of section) { const px = x + ox * out, pz = z + oz * out; g.p.push(px, base(px, pz) + over, pz); g.c!.push(shade, shade, shade, 1); }
    if (k) for (let j = 0; j + 1 < section.length; j++) { const a = (k - 1) * section.length + j, b = a + section.length; g.i.push(a, b, a + 1, b, b + 1, a + 1); }
  });
  shop.put(wood, facing(g, () => [0, 1, 0]), undefined, { tint: RAIL });
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "renaissance.renaissance_vs_ancient_2": approach };
export default levels;
