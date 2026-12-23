// What the Renaissance's levels stand on the square besides. Where it is and how high the ground is with it, campaign/stagePresentation.ts says; no one is stopped by it.
import type { Scene } from "@babylonjs/core";
import type { LevelDesign } from "../../kit";
import { DEG, at, ballGeo, box, hash, rgb, type Pt } from "../../wood/set";
import { sun } from "../duomo";
import { by, strut, tone } from "../joinery";
import { courses } from "../masonry";
import { ASHLAR, GREEN, IVORY, PLASTER, arcade, balustrade, column, flowers, gateway, lamp, light, opening, orangeTree, palazzo, upright, type TownPaints } from "../palazzi";
import { BURNT } from "../scenery";
import { eased } from "../storeys";
import { levelShop } from "../table";
import { ReliefShop, stain } from "../veneer";

const W = -90 * DEG;
/** The town's paints, as on the map itself */
const town = (scene: Scene): { shop: ReliefShop; p: TownPaints } => {
  const { shop, wood, satin } = levelShop(scene, "rnlv");
  return { shop, p: { wood, satin, lit: shop.paint("lit", rgb(1, 0.78, 0.42), { rough: 0.3, glow: 0.6 }), gilt: shop.paint("gilt", rgb(0.94, 0.66, 0.24), { rough: 0.45, metal: 0.45, glow: 0.05 }) } };
};

/** Balloons: between the pink house and the yellow one the gate stands open on a dark street. It is a toy theatre's: arch behind arch in half a metre, each smaller and darker */
const balloons: LevelDesign = ({ scene }) => {
  const { shop, p } = town(scene), m = at(43.5, 0, 12, W), w = 3.6, a = gateway(shop, p, m, w, PLASTER.cream, 1449), eye = 1.35, crown = 2.7 + a;
  shop.put(p.wood, box(w, 0.2, 0.6), by(m, 0, 5.46, -0.2), { tint: IVORY });
  shop.put(p.wood, box(w - 0.1, 0.06, 0.7), by(m, 0, 0, -0.3), { tint: ASHLAR(5) });
  // each board of it a hole shrunk toward the eye's height, the street's stones climbing to its foot
  const hole = (s: number): Pt[] => opening("round", a * 2 * s, crown * s).map(([u, v]): Pt => [u + 0.12 * (1 - s), v + eye * (1 - s)]);
  const dusk = [stain(0.52, 0.42, 0.37), stain(0.38, 0.32, 0.33), stain(0.26, 0.24, 0.3), stain(0.2, 0.25, 0.4)], sizes = [0.74, 0.52, 0.34];
  dusk.forEach((c, k) => {
    const out = [-0.34, -0.46, -0.57, -0.66][k], s = sizes[k], foot = eye * (1 - (sizes[k - 1] ?? 1)), q = a + 0.3;
    if (!s) { shop.put(p.wood, box(q * 2, crown + 0.2, 0.03), by(m, 0, 0, out), { tint: c }); return; }
    const inner = hole(s), cut: Pt[] = [inner[1], ...inner.slice(2), inner[0]];
    shop.put(p.wood, upright([[-q, 0], [-q, crown + 0.2], [q, crown + 0.2], [q, 0], [inner[1][0], 0], ...cut, [inner[0][0], 0]], 0.04, 0.02), by(m, 0, 0, out), { tint: c });
    // (its paving, course on course, and a lamplit window either side)
    for (let j = 0; j < 3; j++) shop.put(p.wood, box(a * 2 * (sizes[k - 1] ?? 1) - 0.04, (eye * (1 - s) - foot) / 3 - 0.02, 0.05), by(m, 0.12 * (1 - s), foot + (j * (eye * (1 - s) - foot)) / 3, out + 0.02), { tint: tone(c.scale(1.35), j + k * 3, 0.2) });
    for (const e of [-1, 1]) if ((k + (e > 0 ? 1 : 0)) % 2) shop.put(p.lit, upright(opening("round", 0.2 * (s + 0.26), 0.5 * (s + 0.26)), 0.02, 0.01), by(m, 0.12 * (1 - s) + e * a * (s + 0.13), eye + 1.1 * s, out + 0.02));
  });
  // a lantern under the arch, and another far down the street
  for (const [v, out, r, u] of [[crown - 0.86, -0.12, 0.17, 0], [eye + 0.62, -0.6, 0.075, 0.08]]) {
    if (r > 0.1) { strut(shop, p.satin, m, [u, crown, out], [u, v + r, out], 0.03, BURNT); shop.put(p.satin, box(r * 1.5, 0.05, r * 1.5), by(m, u, v + r, out), { tint: BURNT }); }
    shop.put(p.lit, ballGeo(r, 9), by(m, u, v, out));
  }
  // the houses on either side hang their best cloths out
  for (const [z, c, d] of [[7.6, stain(0.2, 0.5, 0.5), stain(0.95, 0.75, 0.36)], [16.4, stain(0.52, 0.34, 0.5), stain(0.95, 0.75, 0.36)]] as const) {
    const f = at(44, 0, z, W);
    for (const u of [-1.55, 1.55]) {
      shop.put(p.satin, upright([[-0.5, 0.3], [0, 0], [0.5, 0.3], [0.5, 2], [-0.5, 2]], 0.05, 0.03), by(f, u, 3.42, 0.34), { tint: d });
      shop.put(p.satin, upright([[-0.38, 0.4], [0, 0.17], [0.38, 0.4], [0.38, 1.9], [-0.38, 1.9]], 0.05, 0.02), by(f, u, 3.42, 0.37), { tint: c });
    }
  }
  shop.finish();
};

/** Renaissance Fencer: a loggia before the corner house, three steps up, where the Fencers stand. It has no ceiling but a vine on bare beams, or no one would see them */
const LOGGIA = { x0: 33.5, x1: 40.5, z0: 20.5, z1: 28.5, floor: 0.6, wing: 39.35 };
const fencer: LevelDesign = ({ scene, height }) => {
  const { shop, p } = town(scene), { wood } = p, { x0, x1, z0, z1, floor, wing } = LOGGIA, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = z1 - z0, clay = stain(0.84, 0.6, 0.44), stone = stain(0.93, 0.85, 0.71);
  // the floor, in tiles on a course of stone, and the steps, a lamp on the cheek at either side of them
  courses(shop, wood, at(cx, 0, cz, W), d, floor - 0.14, x1 - x0, 1491, undefined, ASHLAR);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 8; j++) shop.put(wood, eased(0.98, 0.12, 0.98, 0.025), at(x0 + i + 0.5, floor - 0.12, z0 + j + 0.5), { tint: tone((i + j) % 2 ? clay : stone, i * 9 + j, 0.1), pick: true });
  for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { const x = x0 - (k + 0.5) * 0.35, h = height(x, cz); shop.put(wood, eased(0.37, h, 1.78, 0.03), at(x, 0, z0 + 0.42 + (j + 0.5) * 1.79), { tint: ASHLAR(k * 5 + j), pick: true }); }
  for (const z of [z0 + 0.2, z1 - 0.2]) { shop.put(wood, eased(1.3, 0.86, 0.42, 0.04), at(x0 - 0.6, 0, z), { tint: ASHLAR(z) }); lamp(shop, p, at(x0 - 0.95, 0.82, z, 90 * DEG), 2.2); }
  // four arches toward the square; on the near side a rail between columns and one thin beam, for who looks in from over there
  const m = at(x0 + 0.02, floor, cz, W), H = 2.35, top = 3.6, near = at((x0 + wing) / 2, floor, z0 + 0.42, Math.PI), l = wing - x0;
  arcade(shop, p, m, { n: 4, bay: (d - 0.5) / 4, h: H, r: 0.16, top: top - H, thick: 0.38, head: "round", wall: PLASTER.cream, roundel: stain(0.42, 0.6, 0.66) });
  shop.put(wood, box(d + 0.1, 0.14, 0.62), by(m, 0, top, -0.19), { tint: IVORY });
  balustrade(shop, p, near, 0, 0, 0, l - 0.7, 0.72);
  for (const u of [-0.98, 0.98]) column(shop, p, near, u, 0, -0.02, top - 0.12, 0.13);
  shop.put(wood, box(l, 0.24, 0.26), by(near, 0, top - 0.12, -0.02), { tint: IVORY });
  // the far side: a wall with three windows. The back: two storeys of the house itself, a terrace over them
  const far = at((x0 + wing) / 2, floor, z1 - 0.5, Math.PI), house = at((wing + x1) / 2, floor, cz, W);
  shop.put(wood, box(l, top, 0.44), by(far, 0, 0, -0.22), { tint: PLASTER.ochre });
  shop.put(wood, box(l + 0.1, 0.14, 0.7), by(far, 0, top, -0.2), { tint: IVORY });
  shop.put(wood, box(l, 0.7, 0.06), by(far, 0, 0, 0.02), { tint: stain(0.78, 0.46, 0.3) });
  for (const u of [-1.8, 0, 1.8]) light(shop, p, far, u, 1, 0, 0.9, 1.75, { lit: u === 0, shutter: u ? undefined : GREEN });
  const walls = floor + palazzo(shop, p, house, { w: d, d: x1 - wing, floors: 2, bays: 3, wall: PLASTER.ochre, seed: 1448, top: "none" });
  balustrade(shop, p, at(wing + 0.1, 0, cz, W), 0, walls + 0.04, 0, d - 0.1, 0.8);
  for (const z of [z0 + 0.2, cz, z1 - 0.2]) { shop.put(wood, box(0.4, 1, 0.4), at(wing + 0.2, walls, z), { tint: IVORY }); if (z !== cz) orangeTree(shop, p, at(wing + 0.75, walls, z < cz ? z + 0.9 : z - 0.9), 0.62, z); }
  light(shop, p, at(wing + (x1 - wing) / 2, floor, z0 + 0.02, Math.PI), 0, 4.1, 0, 0.5, 1.3, { shutter: undefined });
  // the vine: beams from the arches to the house (from where the level opens they lie between the rows of men), leaves and grapes where they rest on the walls
  for (const z of [22.55, 24.3, 26.1, 27.75]) shop.put(wood, box(l + 0.5, 0.18, 0.13), at((x0 + wing) / 2 - 0.12, floor + top + 0.14, z), { tint: tone(stain(0.6, 0.4, 0.25), z, 0.2) });
  for (let k = 0; k < 46; k++) {
    const t = hash(k, 1492), front = k < 28, x = front ? x0 + 0.1 + 0.55 * hash(k, 1493) : x0 + t * l, z = front ? z0 + 0.3 + t * (d - 0.6) : z1 - 0.3 - 0.45 * hash(k, 1494), r = 0.2 + 0.14 * hash(k, 1495), y = floor + top + 0.3;
    shop.put(p.satin, ballGeo(r, 6), at(x, y, z, 0, 1.25, 0.75, 1.25), { tint: [stain(0.3, 0.55, 0.27), stain(0.42, 0.64, 0.3), stain(0.24, 0.48, 0.26)][k % 3] });
    if (k % 3 === 0) for (let j = 0; j < 4; j++) shop.put(p.satin, ballGeo(0.085, 5), at(x - (front ? 0.3 : 0) + 0.07 * (j % 2), y - 0.2 - 0.1 * j, z - (front ? 0 : 0.3) + 0.07 * ((j >> 1) % 2)), { tint: stain(0.5, 0.3, 0.5) });
  }
  // the school's sign over its door, two rapiers crossed on a sun
  const sign = by(house, 0, 3.05, (x1 - wing) / 2 + 0.75);
  sun(shop, p, sign, 0, 0.42, 0, 0.5);
  for (const s of [-1, 1]) {
    strut(shop, p.satin, sign, [s * 0.66, -0.36, 0.34], [-s * 0.62, 1.22, 0.34], 0.06, stain(0.86, 0.87, 0.88));
    strut(shop, p.gilt, sign, [s * 0.4, -0.3, 0.36], [s * 0.72, 0, 0.36], 0.08, stain(1, 1, 1));
    flowers(shop, p, far, s * 1.8, 0.72, 0.24, 1.3, s + 7);
  }
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "renaissance.balloons": balloons, "renaissance.renaissance_fencer": fencer };
export default levels;
