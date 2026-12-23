// The great buildings of the Renaissance's town: a palace of rose and ivory lozenges standing on two storeys of pointed arches, a gallery of round ones, a
// covered bridge, a bell tower, and a cathedral under a ribbed dome of tiles. Built of what the houses are (relief/palazzi.ts). Men walk in under the palace
// and the galleries, so nothing of those stands on the ground but their columns. The frames are the kit's: y up, z toward whoever stands before a thing.
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import { facing, grid } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, hash, turn, type Geo, type Pt } from "../wood/set";
import { HONEY, by, strut, tone } from "./joinery";
import { courses } from "./masonry";
import { BURNT } from "./scenery";
import { ASHLAR, CLAY, GREEN, IVORY, PLAIN, PLASTER, TILE, arcade, balustrade, column, light, opening, tiled, upright, type TownPaints } from "./palazzi";
import { ReliefShop, between, stain } from "./veneer";

const ROSE = stain(0.92, 0.72, 0.62), BLUSH = stain(0.96, 0.85, 0.74), GLASS = stain(0.6, 0.79, 0.76), ROBBIA = stain(0.42, 0.6, 0.66), BRICK = stain(0.84, 0.55, 0.38), COPPER = stain(0.42, 0.63, 0.52), BACK = Math.PI;
const round = (r: number, n = 24): Pt[] => Array.from({ length: n }, (_, k): Pt => [Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r]);

/** A sun of so many points, gilt, on a disc let into a wall */
export function sun(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, r: number, field = ROBBIA): void {
  shop.put(p.wood, upright(round(r * 1.2), 0.14, 0.05), by(m, u, v, out + 0.1), { tint: IVORY });
  shop.put(p.wood, upright(round(r * 1.02), 0.05, 0.03), by(m, u, v, out + 0.13), { tint: field });
  shop.put(p.gilt, upright(Array.from({ length: 32 }, (_, k): Pt => { const a = (k / 32) * Math.PI * 2, q = r * (k % 2 ? 0.46 : k % 4 ? 0.72 : 0.96); return [Math.sin(a) * q, Math.cos(a) * q]; }), 0.05, 0.02), by(m, u, v, out + 0.17));
  shop.put(p.gilt, ballGeo(r * 0.34, 12), at(0, 0, 0, 0, 1, 1, 0.4).multiply(by(m, u, v, out + 0.17)));
}

// ---- the palace ------------------------------------------------------------------------------------------------------------------------

const PALACE = { w: 36, deep: 8, walk: 3.2, loggia: 6.85, wall: 11.9, top: 19.2 };
/** Lozenges of two stains let into a wall `w` by `h` as one sees it, but where a window is */
function lozenges(w: number, h: number, holes: Array<[u: number, v: number, w: number, h: number]>): Geo {
  const a = 0.75, b = 0.92, g: Geo = { p: [], i: [], c: [] };
  for (let j = 0; j * b < h; j++) for (let k = -Math.ceil(w / a / 2); k <= w / a / 2; k++) {
    if ((j + k) % 2) continue;
    const u = k * a, v = j * b + b / 2, t = 0.94 + 0.12 * hash(j * 40 + k, 33);
    if (Math.abs(u) > w / 2 - a || v < b * 0.9 || v > h - b * 0.9 || holes.some(([x, y, c, d]) => Math.abs(u - x) < c / 2 + a * 0.8 && v > y - b && v < y + d + b * 0.3)) continue;
    const c = j % 2 ? ROSE : IVORY, q = g.p.length / 3, x = a * 0.84, y = b * 0.84;
    g.p.push(-u, v - y, 0, -u + x, v, 0, -u, v + y, 0, -u - x, v, 0);
    for (let n = 0; n < 4; n++) g.c!.push(c.r * t, c.g * t, c.b * t, 1);
    g.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  return facing(g, () => [0, 0, 1]);
}

/** The palace across the back of the square, the middle of its front line at the frame's */
export function palace(shop: ReliefShop, p: TownPaints, m: Matrix): void {
  const { w, deep, walk, loggia, wall, top } = PALACE, wood = p.wood, side = (e: number) => by(m, (e * w) / 2, 0, -deep / 2, -e * 90 * DEG), rear = by(m, 0, 0, -deep, BACK);
  // the two walks, one over the other, and the wall behind them
  arcade(shop, p, m, { n: 8, bay: w / 8, h: 2.75, r: 0.36, top: 3.7, thick: 0.62, head: "pointed", wall: IVORY, roundel: ROSE });
  arcade(shop, p, by(m, 0, loggia, 0), { n: 16, bay: w / 16, h: 2.1, r: 0.17, top: 2.55, thick: 0.4, head: "pointed", wall: IVORY, roundel: ROBBIA });
  shop.put(wood, box(w - 0.06, wall, deep - walk), by(m, 0, 0, -(walk + deep) / 2), { tint: between(IVORY, HONEY, 0.35) });
  for (const [y, h, more] of [[loggia - 0.4, 0.4, 0.55], [wall - 0.5, 0.5, 0.7]]) shop.put(wood, box(w + 0.4, h, walk + more + 0.2), by(m, 0, y, (more - walk - 0.2) / 2 + 0.1), { tint: IVORY });
  balustrade(shop, p, m, 0, loggia, -0.2, w - 0.4, 0.85);
  for (let k = 0; k < 8; k++) light(shop, p, m, (k - 3.5) * 4.5, 0.12, -walk, 1.7, 3.1, { head: "pointed", lit: k === 1 || k === 6, trim: BLUSH });
  for (let k = 0; k < 16; k++) light(shop, p, m, (k - 7.5) * 2.25, loggia + 0.1, -walk, 1, 2.7, { head: "pointed", lit: k % 7 === 3, trim: BLUSH });
  // the ends of the walks, an arch in each
  for (const e of [-1, 1]) {
    const f = by(m, (e * (w - 0.1)) / 2, 0, -walk / 2, -e * 90 * DEG);
    arcade(shop, p, f, { n: 1, bay: walk, h: 2.75, r: 0.3, top: 3.7, thick: 0.4, head: "pointed", wall: IVORY, bare: "both" });
    arcade(shop, p, by(f, 0, loggia, 0), { n: 1, bay: walk, h: 2.1, r: 0.2, top: 2.55, thick: 0.3, head: "pointed", wall: IVORY, bare: "both" });
    balustrade(shop, p, f, 0, loggia, -0.1, walk - 0.5, 0.85);
  }
  // the great wall over them
  const h = top - wall, great: Array<[number, number, number, number]> = [-12, 0, 12].map((u) => [u, 1, 2.7, 5]), one: Array<[number, number, number, number]> = [[0, 1, 2.2, 4.6]];
  shop.put(wood, box(w, h, deep), by(m, 0, wall, -deep / 2), { tint: BLUSH });
  shop.put(wood, lozenges(w, h, [...great, [-6, 2.2, 2.6, 2.6], [6, 2.2, 2.6, 2.6]]), by(m, 0, wall, 0.015));
  for (const e of [-1, 1]) { shop.put(wood, lozenges(deep, h, one), by(side(e), 0, wall, 0.015)); tracery(shop, p, side(e), 0, wall + 1, 0, 2.2, 4.6); }
  for (const [u, v, a, b] of great) tracery(shop, p, m, u, wall + v, 0, a, b);
  for (const u of [-6, 6]) sun(shop, p, m, u, wall + 3.6, 0, 1.05);
  shop.put(wood, box(4.6, 0.2, 1.1), by(m, 0, wall + 0.75, 0.55), { tint: IVORY });
  balustrade(shop, p, m, 0, wall + 0.95, 0.95, 4.5, 0.85);
  for (const u of [-10, -8, -3.4, 3.4, 8, 10]) light(shop, p, rear, u, 4.2, 0, 1.1, 2.4, { lit: u > 0 });
  for (const u of [-13, -6.5, 0, 6.5, 13]) light(shop, p, rear, u, wall + 1.4, 0, 1.6, 3.6, { head: "pointed", glass: GLASS });
  // the cornice, its cresting, a spire on either corner, and the roof behind
  shop.put(wood, box(w + 0.8, 0.4, deep + 0.8), by(m, 0, top, -deep / 2), { tint: IVORY });
  const crest = upright([[-0.36, 0], [0.36, 0], [0.36, 0.34], [0.13, 0.5], [0.3, 0.84], [0, 1.45], [-0.3, 0.84], [-0.13, 0.5], [-0.36, 0.34]], 0.24, 0.04, true);
  for (let k = 0; k < 29; k++) shop.put(wood, crest, by(m, (k - 14) * 1.26, top + 0.4, 0.3), { tint: k % 2 ? IVORY : BLUSH });
  for (const e of [-1, 1]) {
    for (let k = 1; k < 7; k++) shop.put(wood, crest, by(side(e), (k - 3.3) * 1.2, top + 0.4, 0.3), { tint: k % 2 ? IVORY : BLUSH });
    shop.put(wood, turn(new Profile([[0, 0.5], [0.5, 0.5], [0.6, 0.36], [2.2, 0.08], [2.3, 0]]), 8, 1), by(m, (e * (w + 0.1)) / 2, top + 0.4, 0.05), { tint: IVORY });
    shop.put(p.gilt, ballGeo(0.2, 9), by(m, (e * (w + 0.1)) / 2, top + 2.75, 0.05));
  }
  tiled(shop, wood, by(m, 0, top + 0.5, -deep / 2), w - 1.6, deep - 1.6, 2, 0, TILE, 1440);
}

/** A great pointed window: two lights and a round one under its arch */
function tracery(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, w: number, h: number): void {
  const wood = p.wood, s = h - w * 0.866, small = w * 0.44;
  shop.put(wood, upright(opening("pointed", w + 0.8, h + 0.62), 0.3, 0.06), by(m, u, v - 0.1, out + 0.2), { tint: IVORY });
  shop.put(p.satin, upright(opening("pointed", w, h), 0.02, 0.01), by(m, u, v, out + 0.22), { tint: GLASS });
  for (const e of [-1, 1]) {
    const lancet = opening("pointed", small + 0.18, s + small * 0.7), hole = opening("pointed", small - 0.06, s + small * 0.7 - 0.16);
    shop.put(wood, upright([...lancet.slice(1), lancet[0], hole[0], ...hole.slice(1).reverse()], 0.1, 0.02), by(m, u + e * w * 0.24, v, out + 0.3), { tint: IVORY });
  }
  const ring = round(w * 0.2, 16), eye = round(w * 0.13, 16);
  shop.put(wood, upright([...ring, ring[0], eye[0], ...eye.slice(1).reverse()], 0.1, 0.02), by(m, u, v + s + w * 0.4, out + 0.3), { tint: IVORY });
  shop.put(wood, box(w + 1.1, 0.26, 0.6), by(m, u, v - 0.3, out + 0.2), { tint: IVORY });
}

// ---- the gallery and the bridge ---------------------------------------------------------------------------------------------------------

/** How high the gallery's upper floor is, and its walls */
export const GALLERY = { floor: 5.1, top: 9.15 };
/** Two storeys of round arches on columns, `w` wide: open for `walk` m behind their front line at the frame's, a wall `deep` m thick behind that */
export function gallery(shop: ReliefShop, p: TownPaints, m: Matrix, o: { w: number; n: number; walk: number; deep: number; seed: number }): void {
  const { w, n, walk, deep, seed } = o, bay = w / n, wood = p.wood, { floor, top } = GALLERY, rear = by(m, 0, 0, -walk - deep, BACK);
  arcade(shop, p, m, { n, bay, h: 2.7, r: 0.22, top: 2.1, thick: 0.5, head: "round", wall: PLASTER.cream, roundel: ROBBIA });
  arcade(shop, p, by(m, 0, floor, 0), { n, bay, h: 1.9, r: 0.17, top: 2.15, thick: 0.4, head: "round", wall: PLASTER.cream });
  balustrade(shop, p, m, 0, floor, -0.2, w - 0.3, 0.8);
  shop.put(wood, box(w - 0.06, top, deep), by(m, 0, 0, -walk - deep / 2), { tint: tone(PLASTER.straw, seed, 0.1) });
  shop.put(wood, box(w + 0.1, 0.34, walk + 0.7), by(m, 0, floor - 0.34, -walk / 2 + 0.05), { tint: IVORY });
  // the wall behind: a dado, doors and lamplight by turns
  shop.put(wood, box(w - 0.1, 0.9, 0.1), by(m, 0, 0, -walk + 0.02), { tint: CLAY });
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5 - n / 2) * bay;
    light(shop, p, m, u, 0.95, -walk, 1.15, 2.1, { lit: k % 3 === 1, trim: IVORY });
    light(shop, p, m, u, floor + 0.12, -walk, 1.15, 2.5, { lit: k % 5 === 2, shutter: GREEN });
    light(shop, p, rear, -u, floor + 0.5, 0, 1, 1.8, { shutter: GREEN, lit: k % 4 === 1 });
  }
  shop.put(wood, box(w + 0.1, 0.24, walk + deep + 0.8), by(m, 0, top, -(walk + deep) / 2), { tint: IVORY });
  const bits = Math.round(w / 0.62);
  for (let k = 0; k < bits; k++) shop.put(wood, box(0.24, 0.26, 0.3), by(m, ((k + 0.5) / bits - 0.5) * w, top - 0.26, 0.14), { tint: IVORY });
}

/** A bridge with a roof over it from one house to another, `w` m long and `deep` m through, its foot at the street under it: nothing of it hangs lower than `low` */
export function passage(shop: ReliefShop, p: TownPaints, m: Matrix, w: number, deep: number, low: number, seed: number): void {
  const wood = p.wood, r = w / 2 - 0.35, crown = 6.3, floor = 7.05, bow = Array.from({ length: 17 }, (_, k): Pt => { const a = (k / 16) * Math.PI; return [Math.cos(a) * r, low + Math.sin(a) * (crown - low)]; });
  const cheek = upright([[-w / 2, low], [-w / 2, floor], [w / 2, floor], [w / 2, low], ...bow], 0.4, 0.03, true);
  for (const [out, turned] of [[0, 0], [-deep, BACK]]) {
    const f = by(m, 0, 0, out, turned);
    shop.put(wood, cheek, f, { tint: PLASTER.cream });
    for (let k = 0; k < 13; k++) { const a = ((k + 0.5) / 13) * Math.PI, long = Math.hypot(Math.sin(a) * r, Math.cos(a) * (crown - low)) * (Math.PI / 13) - 0.05; shop.put(wood, box(long, k === 6 ? 0.66 : 0.52, 0.14), by(f, Math.cos(a) * r, low + Math.sin(a) * (crown - low) - 0.04, 0.02, 0, 0, Math.PI / 2 - Math.atan2(Math.sin(a) * r, Math.cos(a) * (crown - low))), { tint: k === 6 ? IVORY : ASHLAR(seed + k) }); }
    shop.put(wood, box(w, 0.2, 0.3), by(f, 0, floor - 0.02, 0.05), { tint: IVORY });
    shop.put(wood, box(w, 1, 0.34), by(f, 0, floor + 0.1, -0.17), { tint: PLASTER.cream });
    shop.put(wood, box(w, 0.14, 0.5), by(f, 0, floor + 1.1, -0.17), { tint: IVORY });
    arcade(shop, p, by(f, 0, floor + 1.2, 0), { n: 4, bay: w / 4, h: 1.15, r: 0.15, top: 1.6, thick: 0.34, head: "round", wall: PLASTER.cream });
  }
  shop.put(wood, facing(grid([0, -deep].map((z) => bow.map(([x, y]) => new Vector3(x, y, z))), false), () => [0, -1, 0]), m, { tint: between(PLASTER.cream, BURNT, 0.25) });
  shop.put(wood, box(w, 0.2, deep - 0.4), by(m, 0, floor - 0.1, -deep / 2), { tint: HONEY });
  tiled(shop, wood, by(m, 0, floor + 3.95, -deep / 2), w, deep, 1.4, 0.4, TILE, seed, true);
}

// ---- the bell tower -----------------------------------------------------------------------------------------------------------------------

/** A bell tower, square, its middle at the frame's: a shaft of brick between strips of stone, an open bell loft, a spire of green copper. Says how high it stands */
export function campanile(shop: ReliefShop, p: TownPaints, m: Matrix): number {
  const wood = p.wood, half = 3.1, shaft = 18.6, loft = 4.6, faces = [0, 1, 2, 3].map((s) => at(0, 0, 0, s * 90 * DEG).multiply(m));
  courses(shop, wood, at(0, -0.3, 0).multiply(m), half * 2 + 0.7, 1.5, half * 2 + 0.7, 1451, undefined, ASHLAR);
  for (let k = 0; k < 9; k++) shop.put(wood, box(half * 2, shaft / 9 - 0.03, half * 2), at(0, (k * shaft) / 9, 0).multiply(m), { tint: tone(BRICK, k + 5, 0.14) });
  for (const f of faces) {
    for (const u of [-2.8, -0.95, 0.95, 2.8]) shop.put(wood, box(0.56, shaft - 1.3, 0.2), by(f, u, 1.2, half), { tint: tone(IVORY, u * 3, 0.06) });
    for (const u of [-1.87, 0, 1.87]) shop.put(wood, upright(opening("round", 1.3, 0.9), 0.14, 0.03), by(f, u, shaft - 0.95, half + 0.09), { tint: IVORY });
    for (let k = 0; k < 4; k++) light(shop, p, f, 0, 3.6 + k * 3.7, half, 0.5, 1.6, { lit: k === 2 });
    // the loft: arches on slender columns between its corners
    arcade(shop, p, by(f, 0, shaft + 1.25, half + 0.1), { n: 4, bay: 1.3, h: 1.6, r: 0.12, top: 1.5, thick: 0.42, head: "round", wall: IVORY, bare: "both" });
    balustrade(shop, p, f, 0, shaft + 0.45, half + 0.1, 5.4, 0.8);
    shop.put(wood, box(0.86, loft + 0.3, 0.86), by(f, 2.86, shaft, 2.86), { tint: IVORY });
    sun(shop, p, f, 0, shaft + loft + 2.05, half - 0.3, 0.95, COPPER);
  }
  shop.put(wood, box(half * 2 + 0.9, 0.45, half * 2 + 0.9), at(0, shaft, 0).multiply(m), { tint: IVORY });
  shop.put(p.gilt, turn(new Profile([[0, 1], [0.12, 0.98], [0.5, 0.66], [1.3, 0.52], [1.6, 0.2], [1.75, 0]]), 18, 2), at(0, shaft + 1.9, 0).multiply(m));
  shop.put(wood, box(0.24, 0.24, half * 2), at(0, shaft + 3.65, 0).multiply(m), { tint: HONEY });
  const attic = shaft + loft;
  shop.put(wood, box(half * 2 + 0.9, 0.4, half * 2 + 0.9), at(0, attic, 0).multiply(m), { tint: IVORY });
  shop.put(wood, box(half * 2 - 0.6, 3.1, half * 2 - 0.6), at(0, attic + 0.4, 0).multiply(m), { tint: BRICK });
  shop.put(wood, box(half * 2 + 0.2, 0.35, half * 2 + 0.2), at(0, attic + 3.5, 0).multiply(m), { tint: IVORY });
  const spire = attic + 3.85, rows = 7, high = 7.6;
  for (let k = 0; k < rows; k++) { const r = (t: number) => (half - 0.25) * Math.SQRT2 * (1 - t); shop.put(wood, turn(new Profile([[(high * k) / rows, r(k / rows) + 0.08], [(high * (k + 1)) / rows + 0.05, r((k + 1) / rows) + 0.01]]), 4, 1), at(0, spire, 0, 45 * DEG).multiply(m), { tint: tone(COPPER, k + 9, 0.2) }); }
  shop.put(p.gilt, turn(new Profile([[0, 0.12], [0.3, 0.34], [0.6, 0.12], [0.9, 0.06], [2.1, 0]]), 10, 1), at(0, spire + high - 0.1, 0).multiply(m));
  return spire + high + 2;
}

// ---- the cathedral ------------------------------------------------------------------------------------------------------------------------

/** The cathedral, its front at the frame's, its dome behind that on a drum of eight sides */
export function duomo(shop: ReliefShop, p: TownPaints, m: Matrix): void {
  const wood = p.wood, r = 6.7, R = r / Math.cos(22.5 * DEG), back = -9.8, body = 10.5, drum = 16.6, heart = by(m, 0, 0, back), turned = at(0, 0, 0, 22.5 * DEG).multiply(heart), face = (k: number) => at(0, 0, 0, k * 45 * DEG).multiply(heart);
  /** a panel of white marble in a frame of green */
  const panel = (f: Matrix, u: number, v: number, out: number, w: number, h: number): void => { for (const [q, tint, t] of [[0, GREEN, 0.05], [0.2, IVORY, 0.09], [0.44, ROSE, 0.12], [0.56, IVORY, 0.15]] as Array<[number, Color3, number]>) if (w > q * 2 + 0.2) shop.put(wood, box(w - q * 2, h - q * 2, 0.06), by(f, u, v + q, out + t), { tint }); };
  // the body: eight sides, and three round chapels under half domes
  shop.put(wood, turn(new Profile([[-0.3, R + 0.5], [0.6, R + 0.5], [0.7, R + 0.3], [body, R + 0.3]]), 8, 1), turned, { tint: tone(IVORY, 2, 0.1) });
  for (const k of [2, 4, 6]) {
    const f = by(face(k), 0, 0, r - 0.4);
    shop.put(wood, turn(new Profile([[0, 3], [6.16, 3], [6.2, 3.3], [6.6, 3.3]]), 20, 1), f, { tint: IVORY });
    for (let j = 0; j < 4; j++) { const q = (t: number): Pt => [6.6 + 3 * Math.sin(t * 90 * DEG), 3.1 * Math.cos(t * 90 * DEG)], [y0, a] = q(j / 4), [y1, b] = q((j + 1) / 4); shop.put(wood, turn(new Profile([[y0, a + 0.1], [y1, b + 0.01]]), 20, 2), f, { tint: tone(TILE, j + k, 0.22) }); }
    for (const a of [-50, 0, 50]) light(shop, p, at(0, 0, 0, a * DEG).multiply(f), 0, 1.9, 2.98, 0.8, 2.9, { lit: a === 0 });
  }
  shop.put(wood, turn(new Profile([[body, R + 0.7], [body + 0.4, R + 0.7]]), 8, 1), turned, { tint: IVORY });
  // the drum, a round window in each side
  shop.put(wood, turn(new Profile([[body, R], [drum, R]]), 8, 1), turned, { tint: tone(IVORY, 5, 0.1) });
  for (let k = 0; k < 8; k++) {
    const f = face(k);
    panel(f, 0, body + 0.65, r - 0.04, 5, drum - body - 0.95);
    shop.put(wood, upright(round(1.62), 0.3, 0.06), by(f, 0, (body + drum) / 2 + 0.15, r + 0.24), { tint: IVORY });
    shop.put(k % 3 ? p.satin : p.lit, upright(round(1.2), 0.02, 0.01), by(f, 0, (body + drum) / 2 + 0.15, r + 0.26), { tint: k % 3 ? GLASS : PLAIN });
  }
  shop.put(wood, turn(new Profile([[drum, R + 0.6], [drum + 0.45, R + 0.6]]), 8, 1), turned, { tint: IVORY });
  // the dome: rows of tiles on eight sides, struck from a fifth beyond its middle, a rib of stone up every corner
  const Q = 1.62 * r, foot = drum + 0.45, end = Math.sqrt(Q * Q - (1.1 + Q - r) ** 2), rows = 10, across = (t: number) => (Math.sqrt(Q * Q - (t * end) ** 2) - Q + r) / Math.cos(22.5 * DEG);
  for (let k = 0; k < rows; k++) shop.put(wood, turn(new Profile([[foot + (end * k) / rows - 0.05, across(k / rows) + 0.12], [foot + (end * (k + 1)) / rows, across((k + 1) / rows) + 0.01]]), 8, 1), turned, { tint: tone(TILE, k * 3 + 1, 0.2) });
  for (let j = 0; j < 8; j++) for (let k = 0; k < rows; k++) { const f = at(0, 0, 0, j * 45 * DEG).multiply(turned); strut(shop, wood, f, [0, foot + (end * k) / rows - 0.05, across(k / rows) + 0.1], [0, foot + (end * (k + 1)) / rows + 0.05, across((k + 1) / rows) + 0.06], 0.5 - 0.02 * k, IVORY); }
  const lamp = foot + end;
  shop.put(wood, turn(new Profile([[lamp - 0.3, 1.7], [lamp + 0.3, 1.7]]), 8, 1), turned, { tint: IVORY });
  shop.put(p.lit, turn(new Profile([[lamp + 0.3, 0.62], [lamp + 2.6, 0.62]]), 10, 1), heart);
  for (let k = 0; k < 8; k++) column(shop, p, face(k), 0, lamp + 0.3, 1.12, 2.3, 0.12);
  shop.put(wood, turn(new Profile([[lamp + 2.6, 1.5], [lamp + 2.9, 1.5], [lamp + 2.94, 1.1], [lamp + 4.5, 0.1]]), 8, 1), turned, { tint: IVORY });
  shop.put(p.gilt, ballGeo(0.5, 14), at(0, lamp + 4.85, 0).multiply(heart));
  shop.put(p.gilt, turn(new Profile([[0, 0.07], [0.9, 0]]), 7, 1), at(0, lamp + 5.25, 0).multiply(heart));
  // the front, in panels of white and green, a rose window under its gable
  const w = 11, h = 9.4;
  shop.put(wood, box(w, h, 4.6), by(m, 0, 0, -2.3), { tint: IVORY });
  shop.put(wood, upright([[-w / 2, 0], [w / 2, 0], [0, 3.9]], 0.4, 0.05, true), by(m, 0, h, 0.02), { tint: IVORY });
  tiled(shop, wood, at(0, 0, 0, 90 * DEG).multiply(by(m, 0, h, -2.4)), 4.4, w, 3.8, 0.24, TILE, 1452, true);
  for (const u of [-3.65, 3.65]) { panel(m, u, 3.9, 0, 2.6, 4.9); panel(m, u, 0.4, 0, 2.6, 3.2); }
  panel(m, 0, 4.6, 0, 3.8, 4.3);
  shop.put(wood, upright(round(1.65), 0.16, 0.05), by(m, 0, 6.75, 0.22), { tint: IVORY });
  shop.put(p.lit, upright(round(1.3), 0.02, 0.01), by(m, 0, 6.75, 0.24));
  for (let k = 0; k < 12; k++) shop.put(wood, box(0.09, 1.3, 0.05), by(m, 0, 6.75, 0.27, 0, 0, k * 30 * DEG), { tint: IVORY });
  shop.put(wood, upright(round(0.4, 14), 0.06, 0.03), by(m, 0, 6.75, 0.32), { tint: ROSE });
  shop.put(wood, upright(opening("round", 2.6, 4), 0.3, 0.05), by(m, 0, 0.1, 0.24), { tint: GREEN });
  shop.put(wood, upright(opening("round", 2, 3.6), 0.1, 0.04), by(m, 0, 0.1, 0.29), { tint: HONEY });
  for (const u of [-w / 2, -1.9, 1.9, w / 2]) shop.put(wood, box(0.6, h + 0.2, 0.36), by(m, u, 0, 0.08), { tint: tone(IVORY, u + 9, 0.08) });
  for (const [u, v] of [[-w / 2, h + 0.2], [w / 2, h + 0.2], [0, h + 3.9]]) shop.put(p.gilt, ballGeo(0.26, 9), by(m, u, v + 0.2, 0));
}

/** A little round temple on a ring of columns, under a dome of its own */
export function tempietto(shop: ReliefShop, p: TownPaints, m: Matrix, r: number): void {
  const wood = p.wood, h = r * 1.15;
  for (let k = 0; k < 3; k++) shop.put(wood, turn(new Profile([[k * 0.2 - 0.02, r + 1 - k * 0.3], [(k + 1) * 0.2, r + 1 - k * 0.3]]), 28, 1), m, { tint: tone(IVORY, k + 1, 0.1) });
  shop.put(wood, turn(new Profile([[0.6, r * 0.52], [0.6 + h, r * 0.52]]), 18, 1), m, { tint: PLASTER.cream });
  for (let k = 0; k < 4; k++) light(shop, p, at(0, 0, 0, k * 90 * DEG).multiply(m), 0, 0.7, r * 0.5, r * 0.34, h * 0.8, { lit: k % 2 === 0 });
  for (let k = 0; k < 10; k++) column(shop, p, at(0, 0, 0, k * 36 * DEG).multiply(m), 0, 0.6, r * 0.9, h, r * 0.075);
  shop.put(wood, turn(new Profile([[0.6 + h, r * 1.04], [0.92 + h, r * 1.04], [0.95 + h, r * 1.16], [1.12 + h, r * 1.16]]), 28, 1), m, { tint: IVORY });
  shop.put(wood, turn(new Profile([[1.12 + h, r * 0.72], [1.7 + h, r * 0.72]]), 24, 1), m, { tint: PLASTER.cream });
  for (let k = 0; k < 5; k++) { const y = 1.7 + h, a = (t: number): Pt => [y + r * 0.72 * Math.sin(t * 90 * DEG), r * 0.76 * Math.cos(t * 90 * DEG)], [y0, q0] = a(k / 5), [y1, q1] = a((k + 1) / 5); shop.put(wood, turn(new Profile([[y0, q0 + 0.06], [y1, q1 + 0.01]]), 24, 2), m, { tint: tone(TILE, k + 11, 0.2) }); }
  shop.put(p.gilt, ballGeo(r * 0.09, 9), at(0, 1.78 + h + r * 0.78, 0).multiply(m));
}
