// What is built of blocks on a carved map: walls in courses, no two blocks of one shade and none quite flush with the next, round towers of bowed ones,
// battlements on corbels, cones of lapped boards for roofs, windows with round heads. As what is built of boards (relief/joinery.ts), all of one stained
// wood and told its colour, in a frame of its own: y up, z toward whoever stands before it, `u` to that one's right. Drawn only.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import { facing, grid } from "../../../units/redesign/wood/shop";
import { Profile, at, ballGeo, box, hash, merge, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BROWN, HONEY, by, ribbed, standing, strut, tone } from "./joinery";
import { BURNT } from "./scenery";
import { ReliefShop, between, stain } from "./veneer";

export const PALE = stain(0.94, 0.88, 0.76);
const GREY = stain(0.74, 0.68, 0.59), PLAIN = stain(1, 1, 1), ROUND = Math.PI * 2;
/** What a block is stained */
export const stone = (seed: number): Color3 => between(GREY, PALE, hash(seed, 27));
/** Blocks of another stone than the castle's: from one stain to another */
export const stones = (dark: Color3, pale: Color3) => (seed: number): Color3 => between(dark, pale, hash(seed, 27));
/** How high a course is, m, more or less */
const COURSE = 0.84;

/** A straight wall in courses, `w` wide, `h` high and `d` deep, its foot and its middle at the frame's; `open`: how far either side of the middle it is left open at a height */
export function courses(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, seed: number, open?: (v: number) => number, rock = stone): void {
  const n = Math.max(1, Math.round(h / COURSE)), t = h / n;
  for (let k = 0; k < n; k++) {
    const o = open?.((k + 0.5) * t) ?? 0;
    for (const [a, b] of o > 0 ? [[-w / 2, -o], [o, w / 2]] : [[-w / 2, w / 2]]) {
      // (what shows between the blocks is dark)
      shop.put(wood, box(b - a - 0.14, t, d - 0.2), by(m, (a + b) / 2, k * t, 0), { tint: BURNT });
      for (let u = a, j = 0; b - u > 0.01; j++) {
        const s = seed * 131 + k * 17 + j * 3 + (o > 0 && a > 0 ? 7 : 0);
        let l = (1.3 + 0.9 * hash(s, 28)) * (j === 0 && k % 2 ? 0.55 : 1);
        if (b - u - l < 0.6) l = b - u;
        shop.put(wood, box(l - 0.06, t - 0.05, d + 0.12 * (hash(s, 29) - 0.5)), by(m, u + l / 2, k * t, 0), { tint: rock(s) });
        u += l;
      }
    }
  }
}

/** The slabs along the top of a wall that ends there: `w` wide, at height `h`, over `d` of wall */
export function coping(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, seed: number, rock = stone): void {
  const n = Math.max(1, Math.round(w / 1.25)), l = w / n;
  for (let k = 0; k < n; k++) shop.put(wood, box(l - 0.05, 0.22, d + 0.26), by(m, (k + 0.5) * l - w / 2, h - 0.03, 0, (hash(seed + k, 30) - 0.5) * 0.06, 0, (hash(seed + k, 31) - 0.5) * 0.07), { tint: rock(seed + k * 3) });
}

/** A block of a round wall `r` m across the half: its outer face bowed over `wide` radians about the frame's z, `tall` m high and `deep` m into the wall */
function bowed(r: number, wide: number, tall: number, deep: number): Geo {
  const p = (k: number, y: number, q: number) => new Vector3(Math.sin((k / 2 - 0.5) * wide) * q, y, Math.cos((k / 2 - 0.5) * wide) * q), row = (y: number, q: number) => [0, 1, 2].map((k) => p(k, y, q)), c = Math.cos(wide / 2), s = Math.sin(wide / 2);
  const side = (k: 0 | 2): Geo => facing(grid([[p(k, 0, r), p(k, 0, r - deep)], [p(k, tall, r), p(k, tall, r - deep)]], false), () => [k ? c : -c, 0, -s]);
  return merge(facing(grid([row(0, r), row(tall, r)], false), (x, _y, z) => [x, 0, z]), facing(grid([row(tall, r), row(tall, r - deep)], false), () => [0, 1, 0]), side(0), side(2));
}

/** A roof turned to a cone, rows of boards lapped one on another, `r` m across the half at its eaves, a ball on its point */
export function cone(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, colour: Color3, seed: number, rows = 7): void {
  const wide = (t: number) => r * (1 - t) ** 0.9, seg = 24;
  for (let k = 0; k < rows; k++) shop.put(wood, ribbed(turn(new Profile([[(h * k) / rows - 0.07, wide(k / rows) + 0.1], [(h * (k + 1)) / rows, wide((k + 1) / rows) + 0.02]]), seg, 1), seg, 0.16), at(0, 0, 0, k % 2 ? Math.PI / seg : 0).multiply(m), { tint: tone(colour, seed * 7 + k, 0.28) });
  shop.put(wood, ballGeo(0.12 + r * 0.05, 10), at(0, h + 0.1, 0).multiply(m), { tint: stain(0.97, 0.76, 0.3) });
}

/**
 * A round tower of blocks, `r` m across the half and `h` m high to its parapet, which stands out on corbels: toothed, or under a cone `roof` m high.
 * Says how high its top is.
 */
export function roundTower(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, seed: number, o: { roof?: number; tint?: Color3; rock?: (seed: number) => Color3 } = {}): number {
  const rock = o.rock ?? stone, trim = o.rock ? o.rock(3) : PALE;
  const n = Math.max(8, Math.round(r * 4)), rows = Math.round(h / COURSE), t = h / rows, wide = ROUND / n, block = bowed(r, wide - 0.06 / r, t - 0.05, 0.5), foot = bowed(r + 0.2, wide - 0.06 / r, t - 0.05, 0.7);
  shop.put(wood, turn(new Profile([[-0.3, r - 0.1], [h, r - 0.1]]), 24, 1), m, { tint: BURNT });
  for (let k = 0; k < rows; k++) for (let j = 0; j < n; j++) shop.put(wood, k < 2 ? foot : block, at(0, k * t, 0, (j + (k % 2) / 2) * wide).multiply(m), { tint: rock(seed * 97 + k * 29 + j) });
  const R = r + 0.45, bits = Math.round(n * 1.5), low = bowed(R, wide - 0.06 / R, 0.8, 0.5);
  for (let j = 0; j < bits; j++) shop.put(wood, box(0.34, 0.5, 0.5), at(0, h - 0.5, r + 0.1).multiply(at(0, 0, 0, (j / bits) * ROUND)).multiply(m), { tint: rock(seed + j) });
  shop.put(wood, turn(new Profile([[h, R + 0.06], [h + 0.2, R + 0.06]]), 28, 1), m, { tint: trim });
  for (let j = 0; j < n; j++) shop.put(wood, low, at(0, h + 0.2, 0, j * wide).multiply(m), { tint: rock(seed * 3 + j) });
  if (o.roof) { cone(shop, wood, at(0, h + 1.02, 0).multiply(m), R + 0.4, o.roof, o.tint ?? BROWN, seed); return h + 1.02 + o.roof; }
  const teeth = Math.round(R * 2.1), merlon = bowed(R, (ROUND / teeth) * 0.56, 0.95, 0.5);
  for (let j = 0; j < teeth; j++) shop.put(wood, merlon, at(0, h + 1.02, 0, ((j + 0.5) / teeth) * ROUND).multiply(m), { tint: rock(seed * 5 + j) });
  shop.put(wood, turn(new Profile([[h + 0.2, R - 0.4], [h + 0.3, R - 0.4]]), 24, 1), m, { tint: HONEY });
  return h + 1.02;
}

/** The top of a straight wall `w` wide and `d` deep at height `h`: a walk, with a toothed parapet standing out on corbels along either side */
export function battlements(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, seed: number, rock = stone): void {
  const n = Math.max(2, Math.round(w / 2.05)), step = w / n, bits = Math.round(w / 1.1);
  shop.put(wood, box(w, 0.2, d + 0.95), by(m, 0, h, 0), { tint: rock === stone ? PALE : rock(3) });
  for (const s of [1, -1]) {
    for (let k = 0; k < bits; k++) shop.put(wood, box(0.34, 0.5, 0.5), by(m, ((k + 0.5) / bits - 0.5) * w, h - 0.5, s * (d / 2 + 0.1)), { tint: rock(seed + k) });
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) * step - w / 2;
      shop.put(wood, box(step - 0.05, 0.6, 0.55), by(m, u, h + 0.2, s * (d / 2 + 0.2)), { tint: rock(seed * 3 + k + s) });
      shop.put(wood, box(step * 0.56, 0.95, 0.55), by(m, u, h + 0.82, s * (d / 2 + 0.2)), { tint: rock(seed * 5 + k + s) });
    }
  }
  for (let k = 0; k < bits; k++) shop.put(wood, box(w / bits - 0.05, 0.08, d - 0.1), by(m, ((k + 0.5) / bits - 0.5) * w, h + 0.2, 0), { tint: tone(HONEY, seed + k, 0.3) });
}

/** An outline with a round head, `w` wide and `h` high */
export const arched = (w: number, h: number, n = 10): Pt[] => [[-w / 2, 0], [w / 2, 0], ...Array.from({ length: n + 1 }, (_, k): Pt => { const a = (k / n) * Math.PI; return [(Math.cos(a) * w) / 2, h - w / 2 + (Math.sin(a) * w) / 2]; })];

/** A window with a round head, lit from inside, in a frame of stone */
export function archedLight(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number): void {
  standing(shop, wood, arched(w + 0.44, h + 0.34), 0.3, PALE, by(m, u, v - 0.12, out + 0.12), { scorch: 0.05 });
  standing(shop, lit, arched(w, h), 0.05, PLAIN, by(m, u, v, out + 0.15), { scorch: 0.02, side: PLAIN, lip: PLAIN });
  shop.put(wood, box(0.09, h - 0.05, 0.08), by(m, u, v, out + 0.16), { tint: BROWN });
  shop.put(wood, box(w - 0.05, 0.09, 0.08), by(m, u, v + h * 0.46, out + 0.16), { tint: BROWN });
}

/** A slit to shoot from */
export function slit(shop: ReliefShop, wood: Paint, m: Matrix, u: number, v: number, out: number): void {
  shop.put(wood, box(0.66, 1.9, 0.16), by(m, u, v, out), { tint: PALE });
  shop.put(wood, box(0.24, 1.5, 0.22), by(m, u, v + 0.2, out), { tint: BURNT });
}

/** A pennant streaming to one's right from a pole `h` m high, a gilt ball on it */
export function pennant(shop: ReliefShop, wood: Paint, m: Matrix, h: number, long: number, colour: Color3): void {
  strut(shop, wood, m, [0, -0.1, 0], [0, h, 0], 0.12, HONEY, 6);
  shop.put(wood, ballGeo(0.15, 8), by(m, 0, h + 0.08, 0), { tint: stain(0.97, 0.76, 0.3) });
  standing(shop, wood, [[0.05, h - 1.05], [long, h - 0.6], [0.05, h - 0.15]], 0.08, colour, by(m, 0, 0, 0.04), { scorch: 0.03, back: true });
}

/** A long banner hung from its upper edge, swallow-tailed, a lozenge on it */
export function banner(shop: ReliefShop, wood: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number, colour: Color3, sign: Color3): void {
  const at1 = by(m, u, v, out);
  standing(shop, wood, [[-w / 2, 0], [0, w * 0.34], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.09, colour, at1, { scorch: 0.04, back: true });
  standing(shop, wood, [[0, h * 0.42], [w * 0.27, h * 0.62], [0, h * 0.82], [-w * 0.27, h * 0.62]], 0.05, sign, by(at1, 0, 0, 0.05), { scorch: 0.03 });
  shop.put(wood, box(w + 0.3, 0.14, 0.16), by(at1, 0, h - 0.02, -0.02), { tint: HONEY });
}
