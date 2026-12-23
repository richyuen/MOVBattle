// What was handed down (relief/maps/legacy.ts): a rocking horse carved as large as life and larger, dappled and gilt, the same horse cut from one board for a
// weathercock, the toys that people leave at its feet, and deer from the same bench. All of stained wood and told its colour, in a frame of its own: y up; the horse's nose points
// along x. Drawn only.
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import { facing, grid, tube } from "../../../units/redesign/wood/shop";
import { Profile, at, box, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { hoopGeo, once } from "./embers";
import { by, lettering, standing, strut, tone } from "./joinery";
import { BURNT } from "./scenery";
import { orb } from "./shafts";
import { eased } from "./storeys";
import { ReliefShop, stain } from "./veneer";

/** A dapple grey, gilding, the cloth under the saddle and the rockers' paint, leather */
export const HIDE = stain(0.9, 0.87, 0.82), DAPPLE = stain(0.62, 0.61, 0.62), GOLD = stain(0.95, 0.72, 0.3), TEAL = stain(0.15, 0.42, 0.44), LEATHER = stain(0.5, 0.3, 0.18);
/** How far across the half its rockers' circle is, and how high the middle of its body stands */
const ROCKER = 3.7, BACK = 1.9, SWEEP = 0.6;
/** Its body, turned: how thick from its rump to its chest */
const BARREL = new Profile([[-1.22, 0], [-1.17, 0.22], [-1.0, 0.47], [-0.68, 0.61], [-0.25, 0.56], [0.15, 0.53], [0.55, 0.59], [0.84, 0.6], [1.05, 0.47], [1.16, 0.24], [1.2, 0]]);

/** A deer: the stag 1.7 m at the shoulder and twice that to the tips of its antlers, his head up; a doe grazes. Its nose along x */
export function deer(shop: ReliefShop, satin: Paint, m: Matrix, coat: Color3, stag: boolean): void {
  const V = (x: number, y: number, z: number) => new Vector3(x, y, z), lay = (g: Geo, tint: Color3, l = Matrix.Identity()): void => shop.put(satin, g, l.multiply(m), { tint }), back = 1.42, dark = coat.scale(0.5), pale = stain(0.92, 0.85, 0.72);
  lay(turn(BARREL, 20, 18), coat, at(0, 0, 0, 0, 0.64, 0.8, 0.56, 0, -Math.PI / 2).multiply(at(0, back, 0)));
  lay(orb(12), pale, at(0.02, back - 0.13, 0, 0, 0.72, 0.27, 0.27)); lay(orb(12), pale, at(-0.86, back + 0.02, 0, 0, 0.13, 0.25, 0.2)); lay(orb(8), dark, at(-0.98, back + 0.16, 0, 0, 0.08, 0.17, 0.07, 0, -0.3));
  for (const s of [-1, 1]) {
    lay(tube([V(0.6, back - 0.04, s * 0.17), V(0.64, 0.82, s * 0.2), V(0.6, 0.06, s * 0.2)], (t) => 0.17 - 0.22 * t + 0.11 * t * t, 8, 8), coat);
    lay(tube([V(-0.6, back - 0.02, s * 0.17), V(-0.54, 0.95, s * 0.22), V(-0.8, 0.6, s * 0.22), V(-0.72, 0.06, s * 0.22)], (t) => 0.22 - 0.31 * t + 0.15 * t * t, 8, 10), coat);
    for (const x of [0.6, -0.72]) lay(turn(new Profile([[-0.06, 0.09], [0.12, 0.065], [0.14, 0]]), 8, 2), BURNT, at(x, 0, s * (x > 0 ? 0.2 : 0.22)));
  }
  const up = stag ? [V(0.6, back + 0.08, 0), V(0.96, back + 0.4, 0), V(1.1, back + 0.9, 0)] : [V(0.62, back + 0.04, 0), V(1.08, back - 0.2, 0), V(1.32, back - 0.76, 0)], top = up[2];
  lay(tube(up, (t) => 0.31 - 0.17 * t, 12, 9), coat);
  const head = at(0, 0, 0, 0, 0.56, 0.68, 0.46, 0, stag ? -1.85 : -2.62).multiply(at(top.x - 0.06, top.y + 0.04, 0));
  lay(turn(new Profile([[-0.04, 0], [0, 0.19], [0.2, 0.32], [0.44, 0.27], [0.7, 0.17], [0.88, 0.17], [0.96, 0.1], [0.98, 0]]), 14, 12), coat, head); lay(orb(8), BURNT, at(0, 0.97, 0, 0, 0.12).multiply(head));
  for (const s of [-1, 1]) {
    lay(orb(8), BURNT, at(0.12, 0.36, s * 0.27, 0, 0.055, 0.05, 0.05).multiply(head));
    lay(turn(new Profile([[0, 0.05], [0.14, 0.09], [0.36, 0]]), 8, 4), dark, at(0, 0, 0, 0, 1, 1, 0.5, s * 1.05, 0.35).multiply(at(top.x - 0.06, top.y + 0.1, s * 0.07)));
    if (!stag) continue;
    const y = top.y + 0.14, beam = [V(1.04, y, s * 0.07), V(0.82, y + 0.36, s * 0.3), V(0.84, y + 0.78, s * 0.5), V(1.04, y + 1.12, s * 0.44)];
    lay(tube(beam, (t) => 0.055 - 0.035 * t, 7, 12), pale);
    for (const [k, dx, dy, dz] of [[0.35, 0.36, 0.2, 0.02], [1.2, 0.34, 0.26, 0.05], [2.1, -0.2, 0.36, 0.12]]) { const j = Math.floor(k), a = Vector3.Lerp(beam[j], beam[j + 1], k - j); lay(tube([a, V(a.x + dx * 0.62, a.y + dy * 0.3, a.z + s * dz * 0.6), V(a.x + dx, a.y + dy, a.z + s * dz)], (t) => 0.04 - 0.03 * t, 6, 5), pale); }
  }
}

/** The rocking horse, some 4 m from its nose to its tail and 3.7 to its ears, rocked back by `lean` */
export function rockingHorse(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, seed: number, lean = 0.1): void {
  // (it turns about the middle of its rockers' circle, so that they lie on the ground however far it leans)
  const q = at(0, -ROCKER, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, lean)).multiply(at(0, ROCKER, 0)).multiply(m), V = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const lay = (g: Geo, tint: Color3, l = Matrix.Identity(), paint = satin): void => shop.put(paint, g, l.multiply(q), { tint }), along = (x: number, y: number, z: number, a: number) => at(x, y, z, 0, 1, 1, 1, 0, a);
  const rib = (x: number) => ROCKER - Math.sqrt(ROCKER ** 2 - x * x);

  // ---- the rockers, a gilt line along each, slats across them
  const arc = (r0: number, r1: number, to: number): Pt[] => [...Array.from({ length: 21 }, (_, k): Pt => { const a = (k / 10 - 1) * to; return [Math.sin(a) * r0, ROCKER - Math.cos(a) * r0]; }), ...Array.from({ length: 21 }, (_, k): Pt => { const a = (1 - k / 10) * to; return [Math.sin(a) * r1, ROCKER - Math.cos(a) * r1]; })];
  for (const s of [-1, 1]) {
    const side = at(0, 0, 0, s > 0 ? 0 : Math.PI).multiply(q);
    standing(shop, wood, arc(ROCKER, ROCKER - 0.3, SWEEP), 0.18, TEAL, at(0, 0, 0.67).multiply(side), { scorch: 0.04, back: true });
    standing(shop, satin, arc(ROCKER - 0.11, ROCKER - 0.19, SWEEP - 0.05), 0.02, GOLD, at(0, 0, 0.69).multiply(side), { scorch: 0.01, side: GOLD, lip: GOLD });
    for (const e of [-1, 1]) lay(orb(14), GOLD, at(e * Math.sin(SWEEP) * (ROCKER - 0.15), ROCKER - Math.cos(SWEEP) * (ROCKER - 0.15), s * 0.58, 0, 0.22));
  }
  for (const a of [-0.42, -0.14, 0.14, 0.42]) lay(eased(0.3, 0.09, 1.36, 0.03), tone(LEATHER, seed + a * 9, 0.2), along(Math.sin(a) * (ROCKER - 0.3), ROCKER - Math.cos(a) * (ROCKER - 0.3), 0, a), wood);

  // ---- legs flung out before and behind, hoofs on the slats' ends
  for (const s of [-1, 1]) {
    lay(tube([V(0.74, BACK - 0.16, s * 0.3), V(1.06, BACK - 0.56, s * 0.37), V(1.24, BACK - 0.98, s * 0.46), V(1.56, rib(1.56) + 0.42, s * 0.56)], (t) => 0.29 - 0.36 * t + 0.2 * t * t, 10, 12), HIDE);
    lay(tube([V(-0.76, BACK - 0.1, s * 0.3), V(-0.98, BACK - 0.62, s * 0.4), V(-1.34, BACK - 1.02, s * 0.48), V(-1.56, rib(1.56) + 0.42, s * 0.56)], (t) => 0.36 - 0.52 * t + 0.3 * t * t, 10, 12), HIDE);
    for (const e of [-1, 1]) lay(turn(new Profile([[-0.24, 0.2], [0, 0.15], [0.04, 0.13]]), 10, 2), BURNT, along(e * 1.57, rib(1.57) + 0.46, s * 0.56, -e * 0.3));
  }

  // ---- body, neck and head, each turned and rubbed into the next
  const lying = at(0, 0, 0, 0, 1, 1, 0.94, 0, -Math.PI / 2).multiply(at(0, BACK, 0));
  lay(turn(BARREL, 26, 26), HIDE, lying);
  lay(tube([V(0.66, BACK + 0.12, 0), V(0.98, BACK + 0.55, 0), V(1.16, BACK + 0.98, 0), V(1.22, BACK + 1.3, 0)], (t) => 0.5 - 0.26 * t, 16, 10), HIDE);
  const head = at(0, 0, 0, 0, 1, 1, 0.8, 0, -2.19).multiply(at(1.13, BACK + 1.32, 0)), nose = Vector3.TransformCoordinates(V(0, 0.9, 0), head), brow = Vector3.TransformCoordinates(V(0.13, 0.34, 0), head);
  lay(turn(new Profile([[-0.04, 0], [0, 0.19], [0.2, 0.32], [0.44, 0.28], [0.7, 0.19], [0.88, 0.2], [0.98, 0.14], [1.03, 0]]), 18, 16), HIDE, head);
  for (const s of [-1, 1]) {
    lay(orb(12), HIDE, at(1.3, BACK + 1.1, s * 0.13, 0, 0.27, 0.27, 0.16));
    lay(turn(new Profile([[0, 0.1], [0.12, 0.1], [0.36, 0]]), 8, 3), HIDE, at(0, 0, 0, 0, 1, 1, 0.6, s * 0.2, 0.1).multiply(at(1.1, BACK + 1.52, s * 0.14)));
    lay(orb(12), stain(0.97, 0.95, 0.9), at(brow.x, brow.y, s * 0.205, 0, 0.1, 0.1, 0.05));
    lay(orb(10), BURNT, at(brow.x + 0.012, brow.y - 0.005, s * 0.235, 0, 0.066, 0.066, 0.045));
    lay(orb(8), DAPPLE, at(nose.x + 0.04, nose.y + 0.03, s * 0.12, 0, 0.045, 0.045, 0.03));
  }
  // (a dapple is a dot let in a little proud of the hide)
  for (let k = 0; k < 40; k++) {
    const x = k % 5 < 3 ? -1.02 + 0.62 * hash(seed + k, 1) : 0.5 + 0.5 * hash(seed + k, 1), a = (k % 2 ? 1 : -1) * (0.35 + 1.5 * hash(seed + k, 2)), r = 0.06 + 0.05 * hash(seed + k, 3), R = BARREL.r(x) - r * 0.62;
    lay(orb(8), tone(DAPPLE, seed + k, 0.2), at(x, BACK + Math.cos(a) * R, Math.sin(a) * R * 0.94, 0, r));
  }

  // ---- mane and tail, gilt
  const crest = [V(1.42, BACK + 1.52, 0), V(1.12, BACK + 1.6, 0), V(0.84, BACK + 1.28, 0), V(0.68, BACK + 0.92, 0), V(0.5, BACK + 0.6, 0)];
  for (let k = 0; k < 9; k++) {
    const u = (k / 8) * 3.999, j = Math.floor(u), p = Vector3.Lerp(crest[j], crest[j + 1], u - j), big = 0.8 + 0.3 * Math.sin((k / 8) * Math.PI);
    lay(orb(10), tone(GOLD, seed + k, 0.18), at(0, 0, 0, 0, 0.2 * big, 0.24 * big, 0.13, 0, 0.5).multiply(at(p.x, p.y, 0)));
    if (k) for (const s of [-1, 1]) lay(orb(10), tone(GOLD, seed + k * 3 + s, 0.22), at(0, -0.2 * big, 0, 0, 0.13, 0.33 * big, 0.08, 0, 0.34).multiply(at(0, 0, 0, 0, 1, 1, 1, -s * 0.42)).multiply(at(p.x + 0.02, p.y - 0.02, s * 0.12)));
  }
  for (const [k, z] of [0, 0.13, -0.13].entries()) lay(tube([V(-1.1, BACK + 0.2, 0), V(-1.46, BACK + 0.42, z * 0.6), V(-1.84, BACK + 0.16, z), V(-1.98, BACK - 0.42, z * 1.3), V(-2.24 + k * 0.08, BACK - 0.86 + k * 0.07, z * 1.7)], (t) => 0.03 + 0.17 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) ** 0.8, 8, 16), tone(GOLD, seed + 20 + k, 0.2));

  // ---- saddle, bridle, reins
  const over = (x0: number, x1: number, a: number, off: number): Geo => facing(grid(Array.from({ length: 9 }, (_, j) => { const x = x0 + ((x1 - x0) * j) / 8; return Array.from({ length: 15 }, (_, k) => { const b = (k / 7 - 1) * a, R = BARREL.r(x) + off; return V(x, BACK + Math.cos(b) * R, Math.sin(b) * R * 0.96); }); }), false), (_x, y, z) => [0, y - BACK, z]);
  lay(over(-0.5, 0.42, 1.95, 0.05), TEAL); for (const x of [-0.5, 0.36]) lay(over(x, x + 0.07, 1.97, 0.07), GOLD); lay(over(-0.1, 0.04, 3.14, 0.075), LEATHER);
  lay(orb(18), LEATHER, at(-0.04, BACK + 0.62, 0, 0, 0.42, 0.12, 0.3));
  lay(orb(12), LEATHER, at(0, 0, 0, 0, 0.09, 0.2, 0.28, 0, 0.3).multiply(at(-0.42, BACK + 0.74, 0))); lay(orb(10), GOLD, at(0.32, BACK + 0.82, 0, 0, 0.09, 0.13, 0.09));
  const strap = (t: number, r: number): void => lay(hoopGeo(r, 0.034, 18), TEAL, at(0, t, 0).multiply(head));
  strap(0.74, 0.2); strap(0.18, 0.33);
  for (const s of [-1, 1]) {
    const bit = Vector3.TransformCoordinates(V(0, 0.76, s * 0.22), head);
    lay(orb(10), GOLD, at(bit.x, bit.y, bit.z, 0, 0.07));
    lay(tube([bit, V(1.36, BACK + 0.5, s * 0.46), V(0.86, BACK + 0.62, s * 0.44), V(0.34, BACK + 0.76, s * 0.05)], () => 0.028, 5, 12), LEATHER);
    lay(tube([V(0, BACK + 0.5, s * 0.36), V(0.02, BACK, s * 0.62), V(0.03, BACK - 0.34, s * 0.62)], () => 0.03, 5, 6), LEATHER); lay(hoopGeo(0.13, 0.032, 12), GOLD, at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2).multiply(at(0.03, BACK - 0.46, s * 0.62)));
  }
  for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.1; lay(orb(8), GOLD, at(0.97 - 0.16 * Math.cos(a), BACK - 0.08 - 0.46 * Math.cos(a) + 0.12, Math.sin(a) * 0.56, 0, 0.065)); }
}

/** The same horse seen from the side, the outline of a board: one unit is one m of the carved one's */
const SIDE: Pt[] = [
  [1.32, 0.5], [1.66, 0.52], [1.56, 0.84], [1.34, 1.1], [1.18, 1.5], [1.24, 1.92], [1.3, 2.2], [1.46, 2.7], [1.74, 2.54], [2.0, 2.46], [2.1, 2.62], [2.02, 2.8], [1.6, 3.2], [1.42, 3.36], [1.36, 3.66], [1.2, 3.4], [0.96, 3.3], [0.74, 2.96], [0.6, 2.62],
  [0.44, 2.52], [0.36, 2.74], [0.22, 2.54], [-0.28, 2.5], [-0.42, 2.76], [-0.54, 2.5], [-0.86, 2.48], [-1.12, 2.3], [-1.42, 2.46], [-1.8, 2.3], [-2.02, 1.86], [-2.04, 1.3], [-2.26, 1.0], [-1.86, 1.08], [-1.72, 1.6], [-1.52, 1.96], [-1.28, 1.94],
  [-1.2, 1.5], [-1.42, 1.1], [-1.66, 0.84], [-1.72, 0.52], [-1.38, 0.5], [-1.24, 0.82], [-0.94, 1.12], [-0.7, 1.4], [-0.2, 1.36], [0.3, 1.36], [0.72, 1.4], [0.98, 1.12], [1.14, 0.8],
];
/** A weathercock in the shape of him on its rod, `s` times as large as life, looking along the frame's x; both of its faces show */
export function horseVane(shop: ReliefShop, satin: Paint, m: Matrix, s: number): void {
  const rock: Pt[] = [...Array.from({ length: 13 }, (_, k): Pt => { const a = (k / 6 - 1) * 0.56; return [Math.sin(a) * 3.7, 3.7 - Math.cos(a) * 3.7]; }), ...Array.from({ length: 13 }, (_, k): Pt => { const a = (1 - k / 6) * 0.56; return [Math.sin(a) * 3.36, 3.7 - Math.cos(a) * 3.36]; })];
  // (an outline's right is -x)
  const cut = at(0, 0, 0, Math.PI, s).multiply(at(0, 0.62, -0.05)).multiply(m);
  for (const l of [SIDE, rock]) standing(shop, satin, l, 0.1 / s, GOLD, cut, { scorch: 0.06, side: GOLD.scale(0.8), back: true });
  shop.put(satin, turn(new Profile([[-0.3, 0.07], [0.66, 0.05]]), 8, 1), m, { tint: GOLD });
  shop.put(satin, orb(12), at(0, 0.3, 0, 0, 0.17).multiply(m), { tint: GOLD });
}

// ---- small things to play with, none of them knee high ------------------------------------------------------------------------------------

const RED = stain(0.72, 0.36, 0.26), OCHRE = stain(0.88, 0.62, 0.26), CREAM = stain(0.95, 0.9, 0.78), PLUM = stain(0.5, 0.34, 0.5);
/** A ball in stripes; a top fallen on its side; three blocks with letters on them; a drum; rings on a stick. `kind` counts through them */
export function toy(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, kind: number, seed: number): void {
  if (kind % 5 === 0) {
    const l = at(0, 0, 0, 0, 1, 1, 1, 0.5, 0.4).multiply(at(0, 0.26, 0)).multiply(m);
    shop.put(satin, orb(16), at(0, 0, 0, 0, 0.26).multiply(l), { tint: OCHRE });
    for (const v of [-0.1, 0.1]) shop.put(satin, turn(new Profile([[v - 0.05, Math.sqrt(0.0745 - (v - 0.05) ** 2)], [v + 0.05, Math.sqrt(0.0745 - (v + 0.05) ** 2)]]), 18, 1), l, { tint: v < 0 ? TEAL : CREAM });
  } else if (kind % 5 === 1) {
    const l = at(0, -0.3, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, -1.15)).multiply(at(0, 0.3, 0)).multiply(m);
    shop.put(satin, once("top", () => turn(new Profile([[0, 0], [0.1, 0.05], [0.24, 0.26], [0.34, 0.29], [0.42, 0.2], [0.48, 0.06], [0.72, 0.04], [0.74, 0]]), 18, 14)), l, { tint: PLUM });
    shop.put(satin, hoopGeo(0.285, 0.03, 18), at(0, 0.34, 0).multiply(l), { tint: GOLD });
  } else if (kind % 5 === 2) {
    for (const [k, [x, y, z]] of ([[-0.2, 0, 0], [0.18, 0, 0.06], [0, 0.34, 0.02]] as const).entries()) {
      const l = at(x, y, z, (hash(seed + k, 4) - 0.5) * 0.7).multiply(m);
      shop.put(wood, eased(0.34, 0.34, 0.34, 0.035), l, { tint: [OCHRE, TEAL, CREAM][k] });
      lettering(shop, wood, by(l, 0, 0.17, 0.13), "ABC"[k], 0.2, k === 2 ? RED : CREAM);
    }
  } else if (kind % 5 === 3) {
    shop.put(satin, turn(new Profile([[0, 0.27], [0.36, 0.27]]), 18, 1), m, { tint: TEAL });
    for (const v of [0.03, 0.34]) shop.put(satin, hoopGeo(0.275, 0.03, 18), at(0, v, 0).multiply(m), { tint: GOLD });
    shop.put(satin, turn(new Profile([[0.36, 0.25], [0.37, 0.25]]), 18, 1), m, { tint: CREAM });
    for (const s of [-1, 1]) strut(shop, wood, m, [-0.2, 0.42, s * 0.06], [0.26, 0.42, s * 0.14], 0.035, OCHRE, 5);
  } else {
    for (const [k, r] of [0.28, 0.23, 0.18, 0.13].entries()) shop.put(satin, orb(12), at(0, 0.08 + k * 0.12, 0, 0, r, 0.075, r).multiply(m), { tint: [TEAL, OCHRE, CREAM, PLUM][k] });
    shop.put(satin, turn(new Profile([[0, 0.05], [0.56, 0.04], [0.62, 0]]), 8, 2), m, { tint: tone(LEATHER, seed, 0.2) });
  }
}
