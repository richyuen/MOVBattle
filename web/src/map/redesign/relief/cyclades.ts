// The white town of the islands, carved: houses like blocks with their edges rubbed round, on every roof a tiled terrace with a low wall about it, an upper
// room under a blue dome or a vault, an arbour, a wall hung with bells; doors and shutters of painted boards, flowers on the ledges, pots; a mill with cloth on
// its wheel, the light at the harbour's mouth, small boats. Of the one stained wood as all that is built (relief/joinery.ts), in the same frames: y up, z
// toward whoever stands before it, `u` to that one's right, which is -x. Whitewash is kept a shade under white and the domes a greyed blue, so that the
// armies are the brightest thing before them. Drawn only.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import { facing, grid, tube } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, cutout, hash, merge, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BRONZE, CLAY, GILT, SOOT } from "./hellas";
import { BROWN, HONEY, PANE, RIGHT, by, standing, strut, tone } from "./joinery";
import { arched, cone, stones } from "./masonry";
import { BARK, BURNT } from "./scenery";
import { eased } from "./storeys";
import { ReliefShop, between, stain } from "./veneer";

/** Whitewash, no two blocks of it quite alike; the stone a house stands on; a dome's blue; what doors and shutters are painted; what a terrace is laid with */
export const LIME = stones(stain(0.87, 0.845, 0.79), stain(0.95, 0.925, 0.865)), FOOT = stones(stain(0.64, 0.58, 0.5), stain(0.77, 0.7, 0.6)), DOME = stain(0.22, 0.45, 0.6);
export const LEAVES = [stain(0.27, 0.49, 0.61), stain(0.28, 0.53, 0.53), stain(0.42, 0.6, 0.66), stain(0.42, 0.56, 0.47)];
const LAID = [stain(0.84, 0.66, 0.5), stain(0.86, 0.74, 0.56), stain(0.78, 0.7, 0.6)], TRIM = stain(0.79, 0.73, 0.63), STRAW = stain(0.86, 0.68, 0.38), CANVAS = stain(0.95, 0.89, 0.75), VINE = stain(0.4, 0.55, 0.26), PLUM = stain(0.4, 0.25, 0.4);
const BLOOM = [stain(0.84, 0.42, 0.57), stain(0.93, 0.6, 0.66), stain(0.96, 0.84, 0.58)];
/** A clump of leaves, its middle at the frame's */
const TUFT = turn(new Profile([[-1, 0], [0, 1], [1, 0]]), 9, 3), LEAFAGE = turn(new Profile([[-1, 0], [0, 1], [1, 0]]), 7, 2);

/** Shapes put up many times over: a pot and the earth in it, a jug with the bands painted round it, a knob on a door */
const POT = turn(new Profile([[0, 0.2], [0.36, 0.3], [0.4, 0.35], [0.48, 0.35]]), 11, 1), EARTH = turn(new Profile([[0.48, 0.29], [0.49, 0.29]]), 9, 1), KNOB = ballGeo(0.07, 7);
const JUG = new Profile([[0, 0.17], [0.05, 0.1], [0.34, 0.3], [0.54, 0.33], [0.76, 0.14], [0.9, 0.11], [1, 0.17]]), BODY = turn(JUG, 15, 2), BANDS = [[0.3, 0.36], [0.42, 0.55], [0.8, 0.92]].map(([a, b]) => turn(new Profile([[a, JUG.r(a) + 0.012], [b, JUG.r(b) + 0.012]]), 15, 1));
const HANDLE = tube([new Vector3(0.1, 0.9, 0), new Vector3(0.24, 0.86, 0), new Vector3(0.24, 0.66, 0)], () => 0.024, 5, 3);
/** A half-round tile, 1.12 m long along y, its round side toward one, `r` 0.27 */
export const TILE: Geo = (() => { const g: Geo = { p: [], i: [] }, n = 6; for (let k = 0; k <= n; k++) { const a = (k / n - 0.5) * Math.PI, x = Math.sin(a) * 0.27, z = Math.cos(a) * 0.27; for (const y of [-0.56, 0.56]) g.p.push(x, y, z); if (k) { const q = k * 2; g.i.push(q - 2, q - 1, q, q - 1, q + 1, q); } } return merge(facing(g, () => [0, 0, 1]), ...[-1, 1].map((s) => facing({ p: Array.from({ length: n + 1 }, (_, k) => { const a = (k / n - 0.5) * Math.PI; return [Math.sin(a) * 0.27, s * 0.56, Math.cos(a) * 0.27]; }).flat(), i: Array.from({ length: n - 1 }, (_, k) => [0, k + 1, k + 2]).flat() }, () => [0, s, 0]))); })();

/** Where a roof's wall is broken: on which side of the house (0 toward one, 1 on one's left, 2 behind, 3 on one's right), how far right of that side's middle as one faces it, how wide, m */
export type Break = [side: number, u: number, wide: number];
/** The frame of a house's side, for whoever faces it from outside */
const flank = (m: Matrix, side: number): Matrix => at(0, 0, 0, side * RIGHT).multiply(m);

// ---- doors, windows ------------------------------------------------------------------------------------------------------------------

/** A door under a round arch, `w` m wide and `h` to where the arch springs, and the stone before it */
export function entry(shop: ReliefShop, wood: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number, leaf: Color3): void {
  const tall = h + w / 2, dark = between(BURNT, leaf, 0.45), f = (x: number, y: number, z: number) => by(m, u + x, v + y, out + z);
  standing(shop, wood, arched(w + 0.4, tall + 0.2, 8), 0.16, TRIM, f(0, 0, 0.07), { scorch: 0.05 });
  standing(shop, wood, arched(w, tall, 8), 0.1, leaf, f(0, 0, 0.12), { scorch: 0.04 });
  for (const q of [-0.25, 0, 0.25]) shop.put(wood, box(0.035, h + w * 0.2, 0.02), f(q * w, 0.05, 0.12), { tint: dark });
  for (const q of [0.2, 0.72]) shop.put(wood, box(w - 0.1, 0.1, 0.05), f(0, h * q, 0.13), { tint: dark });
  shop.put(wood, KNOB, f(w * 0.3, h * 0.52, 0.17), { tint: GILT });
  shop.put(wood, eased(w + 0.6, 0.4, 0.42, 0.05), f(0, -0.28, 0.2), { tint: TRIM });
}

/** A window between two shutters of boards; `bloom`: flowers in a trough on its ledge */
export function shuttered(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number, leaf: Color3, seed: number, bloom = false): void {
  const f = (x: number, y: number, z: number) => by(m, u + x, v + y, out + z);
  shop.put(wood, box(w + 0.24, h + 0.24, 0.1), f(0, -0.12, 0.02), { tint: TRIM });
  shop.put(wood, box(w, h, 0.12), f(0, 0, 0.03), { tint: PANE });
  shop.put(wood, box(0.06, h, 0.16), f(0, 0, 0.03), { tint: TRIM }); shop.put(wood, box(w, 0.06, 0.16), f(0, h * 0.52, 0.03), { tint: TRIM });
  for (const s of [-1, 1]) {
    const c = s * (w / 2 + 0.15 + w * 0.24);
    for (const j of [-1, 1]) shop.put(wood, box(w * 0.23, h + 0.08, 0.09), f(c + j * w * 0.122, -0.04, 0.05), { tint: tone(leaf, seed * 5 + s + j * 2 + 7, 0.24) });
    for (const q of [0.14, 0.76]) shop.put(wood, box(w * 0.46, 0.08, 0.13), f(c, h * q, 0.05), { tint: leaf.scale(0.8) });
  }
  shop.put(satin, eased(w + 0.44, 0.12, 0.3, 0.03), f(0, -0.24, 0.1), { tint: LIME(seed) });
  if (!bloom) return;
  shop.put(wood, eased(w * 0.92, 0.2, 0.24, 0.03), f(0, -0.12, 0.17), { tint: CLAY });
  for (let k = 0; k < 4; k++) shop.put(satin, LEAFAGE, at(0, 0, 0, k, 0.13 + 0.04 * hash(seed + k, 49)).multiply(f(((k + 0.5) / 4 - 0.5) * w * 0.86, 0.13, 0.19)), { tint: BLOOM[(seed + (k >> 1)) % 3] });
}

// ---- what lies over a room ---------------------------------------------------------------------------------------------------------------

/** A dome `r` m across the half on its drum, `drum` m high with lights round it: ribs down it, a ball on its point. Says how high it all is */
export function dome(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, r: number, colour: Color3, seed: number, drum = 0.34): number {
  const on = (y: number) => at(0, y, 0).multiply(m), y = drum + 0.12, ways = drum > 0.7 ? 8 : 0, q = (a: number, off = 1): Pt => [Math.sin(a) * r * 1.02 * off, Math.cos(a) * r * 0.98 * off];
  shop.put(satin, turn(new Profile([[0, r + 0.04], [drum, r + 0.04]]), 28, 1), m, { tint: LIME(seed) });
  shop.put(satin, turn(new Profile([[0, r + 0.08], [0.05, r + 0.18], [0.12, r + 0.18], [0.17, r + 0.05]]), 28, 1), on(drum - 0.03), { tint: LIME(seed + 1) });
  for (let k = 0; k < ways; k++) for (const [w, h, d, c] of [[0.52, 0.66, 0.1, TRIM], [0.34, 0.54, 0.16, PANE]] as const) shop.put(wood, eased(w, drum * h, d, 0.04), at(0, drum * (0.52 - h / 2), r + 0.05).multiply(at(0, 0, 0, (k + 0.5) * (360 / ways) * DEG)).multiply(m), { tint: c });
  shop.put(satin, turn(new Profile(Array.from({ length: 9 }, (_, k) => q((k / 8) * RIGHT))), 32, 1), on(y), { tint: colour });
  const rib = tube(Array.from({ length: 8 }, (_, j) => { const [v, h] = q((j / 7) * 80 * DEG, 1.004); return new Vector3(0, v, h); }), () => r * 0.024, 5);
  for (let k = 0; k < 8; k++) shop.put(satin, rib, at(0, 0, 0, k * 45 * DEG).multiply(on(y)), { tint: colour.scale(0.78) });
  const top = y + r * 1.0;
  shop.put(satin, turn(new Profile([[0, r * 0.2], [r * 0.05, r * 0.2], [r * 0.09, r * 0.12], [r * 0.2, r * 0.11], [r * 0.24, r * 0.17], [r * 0.29, r * 0.15], [r * 0.4, 0]]), 14, 1), on(top), { tint: LIME(seed + 2) });
  shop.put(satin, ballGeo(r * 0.075 + 0.03, 9), on(top + r * 0.43), { tint: GILT });
  return top + r * 0.5;
}

/** A vault over a room `w` m across and `d` deep, `rise` high: its ends stand a little proud of it, a fan of light in each */
export function vault(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, w: number, d: number, rise: number, tint: Color3, leaf: Color3): void {
  const n = 14, half = (r: number): Pt[] => Array.from({ length: n + 1 }, (_, k): Pt => { const a = (k / n) * Math.PI; return [(Math.cos(a) * w * r) / 2, Math.sin(a) * rise * r]; });
  shop.put(satin, cutout(half(1), d - 0.3), m, { tint });
  for (const e of [0, Math.PI]) {
    const f = at(0, 0, 0, e).multiply(m), l = Math.min(0.62, w * 0.17);
    shop.put(satin, cutout(half(1.06), 0.26), at(0, 0, d / 2 - 0.12).multiply(f), { tint: tint.scale(0.96) });
    for (const [r, z, c] of [[l + 0.12, 0.03, TRIM], [l, 0.06, PANE]] as const) standing(shop, wood, half(1).map(([x, y]): Pt => [(x / (w / 2)) * r, (y / rise) * r]), 0.06, c, by(f, 0, rise * 0.2, d / 2 + z), { scorch: 0.02 });
    for (const a of [45, 90, 135]) strut(shop, wood, f, [0, rise * 0.2, d / 2 + 0.07], [Math.cos(a * DEG) * l, rise * 0.2 + Math.sin(a * DEG) * l, d / 2 + 0.07], 0.05, leaf);
  }
}

/** A wall with bells hung in it, `w` m wide: two below and one above them, a gable on its top */
export function belfry(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, w: number, seed: number): void {
  const thick = 0.46, pier = w * 0.13;
  const tier = (y: number, ways: number, wide: number, h: number): void => {
    const way = (wide - pier * (ways + 1)) / ways, spring = h - way / 2 - 0.26, face: Pt[] = [[-wide / 2, 0]];
    for (let k = 0; k < ways; k++) {
      const a = -wide / 2 + pier + k * (way + pier);
      face.push([a, 0], ...Array.from({ length: 9 }, (_, j): Pt => { const t = Math.PI * (1 - j / 8); return [a + way / 2 + (Math.cos(t) * way) / 2, spring + (Math.sin(t) * way) / 2]; }), [a + way, 0]);
      const q = way / 0.5;
      shop.put(satin, turn(new Profile([[0, 0.17], [0.05, 0.165], [0.13, 0.115], [0.27, 0.095], [0.33, 0.05], [0.36, 0]]), 12, 1), at(-(a + way / 2), y + spring - 0.2 * q, 0, 0, q).multiply(m), { tint: between(BRONZE, GILT, 0.55) });
      strut(shop, wood, m, [a - 0.05, y + spring + 0.17 * q, 0], [a + way + 0.05, y + spring + 0.17 * q, 0], 0.09, BROWN);
    }
    face.push([wide / 2, 0], [wide / 2, h], [-wide / 2, h]);
    shop.put(satin, cutout(face, thick), at(0, y, 0).multiply(m), { tint: LIME(seed + ways) });
    shop.put(satin, eased(wide + 0.22, 0.15, thick + 0.22, 0.05), at(0, y + h, 0).multiply(m), { tint: LIME(seed + ways + 3) });
  };
  const low = w * 0.62, up = (w - pier * 3) / 2 + pier * 2, high = w * 0.56;
  tier(0, 2, w, low); tier(low + 0.13, 1, up, high);
  standing(shop, satin, [[-up / 2 - 0.08, 0], [up / 2 + 0.08, 0], [0, w * 0.2]], thick, LIME(seed + 9), at(0, low + high + 0.26, thick / 2).multiply(m), { scorch: 0.03, back: true });
  shop.put(satin, ballGeo(w * 0.05, 9), at(0, low + high + w * 0.24 + 0.26, 0).multiply(m), { tint: GILT });
}

// ---- terraces ------------------------------------------------------------------------------------------------------------------------------

/** A floor of square tiles `w` by `d` lying on y = 0, light and dark by turns, each a little off its neighbour's shade */
export function tiles(w: number, d: number, side: number, seed: number): Geo {
  const n = Math.max(1, Math.round(w / side)), q = Math.max(1, Math.round(d / side)), a = w / n, b = d / q, e = 0.035, g: Geo = { p: [], i: [], c: [] };
  for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) {
    const x = i * a - w / 2, z = j * b - d / 2, k = g.p.length / 3, s = ((i + j) % 2 ? 1.05 : 0.88) * (0.93 + 0.14 * hash(seed + i * 31 + j, 44));
    g.p.push(x + e, 0, z + e, x + a - e, 0, z + e, x + a - e, 0, z + b - e, x + e, 0, z + b - e);
    for (let c = 0; c < 4; c++) g.c!.push(s, s, s, 1);
    g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return facing(g, () => [0, 1, 0]);
}

/** A low wall round a roof `w` by `d`, `h` m high, a block on each corner; open where `breaks` has it */
export function parapet(shop: ReliefShop, satin: Paint, m: Matrix, w: number, d: number, h: number, seed: number, breaks: Break[] = [], thick = 0.3): void {
  for (let s = 0; s < 4; s++) {
    const f = flank(m, s), long = s % 2 ? d : w, out = (s % 2 ? w : d) / 2 - thick / 2;
    let u = thick / 2 - long / 2;
    for (const [, a, wide] of [...breaks.filter((b) => b[0] === s).sort((a, b) => a[1] - b[1]), [s, long / 2 - thick / 2, 0] as Break]) {
      const to = Math.min(long / 2 - thick / 2, a - wide / 2);
      if (to - u > 0.2) shop.put(satin, eased(to - u, h, thick, 0.08), by(f, (u + to) / 2, 0, out), { tint: LIME(seed + s) });
      u = Math.max(u, a + wide / 2);
    }
    shop.put(satin, eased(thick + 0.14, h + 0.18, thick + 0.14, 0.13), by(f, long / 2 - thick / 2, 0, out), { tint: LIME(seed + s + 4) });
  }
}

/** A plant in a clay pot, `s` its measure: a clipped ball, a tuft in flower or a young palm of stiff leaves, as its seed has it */
export function potted(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, s: number, seed: number): void {
  const f = at(0, 0, 0, seed, s).multiply(m), kind = Math.floor(hash(seed, 48) * 3), green = tone(VINE, seed, 0.34);
  shop.put(wood, POT, f, { tint: tone(CLAY, seed, 0.24) });
  shop.put(wood, EARTH, f, { tint: BURNT });
  if (kind === 0) shop.put(satin, TUFT, at(0, 0.86, 0, 0, 0.44, 0.44, 0.44).multiply(f), { tint: green });
  else if (kind === 1) for (let k = 0; k < 4; k++) shop.put(satin, TUFT, at(Math.sin(k * 1.9) * 0.2 * Math.min(1, k), 0.62 + 0.12 * (k % 2) + (k ? 0 : 0.16), Math.cos(k * 1.9) * 0.2 * Math.min(1, k), k, 0.24).multiply(f), { tint: k ? BLOOM[(seed + k) % 3] : green });
  else for (let k = 0; k < 7; k++) { const a = k * 51.4 * DEG; shop.put(satin, tube([new Vector3(0, 0.46, 0), new Vector3(Math.sin(a) * 0.26, 0.92, Math.cos(a) * 0.26), new Vector3(Math.sin(a) * 0.56, 1.02 - 0.1 * (k % 2), Math.cos(a) * 0.56)], (t) => 0.075 * (1 - t) + 0.008, 4, 2), f, { tint: green }); }
}

/** A painted jug with two handles, `h` m high */
export function jug(shop: ReliefShop, wood: Paint, m: Matrix, h: number, seed: number): void {
  const f = at(0, 0, 0, seed, h).multiply(m);
  shop.put(wood, BODY, f, { tint: tone(CLAY, seed, 0.3) });
  for (const g of BANDS) shop.put(wood, g, f, { tint: SOOT });
  for (const s of [0, Math.PI]) shop.put(wood, HANDLE, at(0, 0, 0, s).multiply(f), { tint: SOOT });
}

/** An arbour on a roof, `w` by `d` m: four posts and beams, a vine over it with its grapes, or strips of cloth */
export function bower(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, w: number, d: number, seed: number, cloth = false): void {
  const h = 2.1, X = w / 2 - 0.08, Z = d / 2 - 0.08, post = tone(HONEY, seed, 0.3);
  for (const s of [-1, 1]) { for (const e of [-1, 1]) strut(shop, wood, m, [s * X, 0, e * Z], [s * X, h, e * Z], 0.14, post); strut(shop, wood, m, [-w / 2 - 0.16, h + 0.04, s * Z], [w / 2 + 0.16, h + 0.04, s * Z], 0.13, post); }
  if (cloth) {
    // (it sags between the beams, and hangs over the one in front)
    for (let k = 0, n = Math.max(3, Math.round(w / 0.46)); k < n; k++) {
      const x0 = (k / n - 0.5) * w, x1 = ((k + 1) / n - 0.5) * w, line: Pt[] = [...Array.from({ length: 7 }, (_, j): Pt => [(j / 6 - 0.5) * (d + 0.2), h + 0.15 - 0.2 * Math.sin((j / 6) * Math.PI)]), [d / 2 + 0.16, h - 0.16 + 0.08 * (k % 2)]];
      for (const e of [1, -1]) shop.put(satin, facing(grid(line.map(([z, y]) => [new Vector3(x0, y, z), new Vector3(x1, y, z)]), false), () => [0, e, 0]), m, { tint: k % 2 ? CANVAS : tone(stain(0.86, 0.62, 0.36), seed, 0.2) });
    }
    return;
  }
  for (let k = 0, n = Math.round(w / 0.5); k <= n; k++) strut(shop, wood, m, [(k / n - 0.5) * w, h + 0.13, -d / 2 - 0.14], [(k / n - 0.5) * w, h + 0.13, d / 2 + 0.14], 0.08, tone(post, k, 0.3));
  const rows = Math.round(d / 0.62), long = Math.round(w / 0.62);
  for (let k = 0; k < rows * long; k++) {
    if (hash(seed + k, 50) < 0.22) continue;
    const u = (((k % long) + 0.5 + 0.7 * (hash(seed + k, 51) - 0.5)) / long - 0.5) * (w + 0.2), z = ((Math.floor(k / long) + 0.5 + 0.7 * (hash(seed + k, 52) - 0.5)) / rows - 0.5) * (d + 0.2), q = 0.3 + 0.16 * hash(seed + k, 53);
    shop.put(satin, LEAFAGE, at(-u, h + 0.2 + 0.1 * hash(seed + k, 54), z, k, q, q * 0.6, q).multiply(m), { tint: tone(VINE, seed + k, 0.5) });
    if (k % 6 === 0) for (const [y, r] of [[-0.12, 0.13], [-0.27, 0.1], [-0.38, 0.06]]) shop.put(satin, TUFT, at(-u * 0.9, h + y, Z * (k % 2 ? 1 : -1) * 0.9, 0, r).multiply(m), { tint: PLUM });
  }
  // its stem up one post
  shop.put(wood, tube([new Vector3(X + 0.12, 0, Z), new Vector3(X - 0.1, 0.7, Z + 0.1), new Vector3(X + 0.1, 1.4, Z + 0.06), new Vector3(X - 0.2, h + 0.12, Z - 0.2)], () => 0.05, 5, 3), m, { tint: BARK });
}

/** A chimney, `h` m high, its smoke let out at the sides */
export function chimney(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, h: number, seed: number): void {
  shop.put(satin, eased(0.46, h, 0.46, 0.06), m, { tint: LIME(seed) });
  shop.put(wood, box(0.36, 0.2, 0.36), at(0, h - 0.02, 0).multiply(m), { tint: BURNT });
  for (const s of [-1, 1]) for (const e of [-1, 1]) shop.put(satin, box(0.09, 0.2, 0.09), at(s * 0.17, h - 0.02, e * 0.17).multiply(m), { tint: LIME(seed) });
  shop.put(satin, eased(0.62, 0.12, 0.62, 0.05), at(0, h + 0.16, 0).multiply(m), { tint: LIME(seed + 1) });
}

// ---- houses ----------------------------------------------------------------------------------------------------------------------------------

/** A place on a roof: its middle, to the right of the house's and toward one; how wide it is and how deep */
export interface Spot { u: number; out: number; w: number; d: number }
export interface House {
  w: number; d: number;
  /** How high its terrace is */
  h: number; seed: number;
  /** Which sides have a door with windows by it, and which windows alone, numbered as a `Break`'s */
  doors?: number[]; windows?: number[];
  /** Where the front door is, to the right of the middle */
  door?: number;
  /** Its upper room, how high that is and what it lies under */
  room?: Spot & { h: number; under: "dome" | "drum" | "vault" | "roof" };
  bower?: Spot & { cloth?: boolean };
  /** A wall with bells on the roof: where, and how wide */
  bells?: [u: number, out: number, wide: number];
  smoke?: Pt; breaks?: Break[]; pots?: number; leaf?: Color3; blue?: Color3;
  /** Two storeys high: a row of windows over the first */
  tall?: boolean;
}
/** A house of the town, its front to the frame's z */
export function house(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, o: House): void {
  const { w, d, h, seed } = o, leaf = o.leaf ?? LEAVES[Math.floor(hash(seed, 41) * LEAVES.length)], roof = at(0, h, 0).multiply(m), doors = o.doors ?? [0], breaks = o.breaks ?? [];
  shop.put(satin, eased(w, h + 0.5, d, 0.16), at(0, -0.5, 0).multiply(m), { tint: LIME(seed * 3) });
  shop.put(wood, eased(w + 0.12, 0.76, d + 0.12, 0.05), at(0, -0.5, 0).multiply(m), { tint: FOOT(seed) });
  shop.put(wood, box(w + 0.06, 0.12, d + 0.06), at(0, h - 0.34, 0).multiply(m), { tint: leaf });
  parapet(shop, satin, at(0, -0.04, 0).multiply(roof), w + 0.14, d + 0.14, 0.48, seed * 5, breaks);
  shop.put(wood, tiles(w - 0.5, d - 0.5, 0.95, seed), at(0, 0.03, 0).multiply(roof), { tint: LAID[seed % 3] });
  for (const s of new Set([...doors, ...(o.windows ?? [])])) {
    const f = flank(m, s), long = s % 2 ? d : w, out = (s % 2 ? w : d) / 2, has = doors.includes(s), u0 = s === 0 && o.door !== undefined ? o.door : (hash(seed + s, 42) - 0.5) * long * 0.36, n = Math.max(1, Math.round((long - 0.9) / 2.3));
    if (has) entry(shop, wood, f, u0, 0, out, 1.15, 1.65, leaf);
    for (let k = 0; k < n; k++) { const u = ((k + 0.5) / n - 0.5) * (long - 0.8); if ((!has || Math.abs(u - u0) > 1.62) && !breaks.some((b) => b[0] === s && Math.abs(u - b[1]) < b[2] / 2 + 1.1)) shuttered(shop, wood, satin, f, u, 1.12, out, 0.68, 0.9, leaf, seed * 7 + s * 5 + k, s === 0 && hash(seed * 3 + k, 43) < 0.7); }
    if (o.tall) for (let k = 0; k < n; k++) { const u = ((k + 0.5) / n - 0.5) * (long - 0.8); if (!breaks.some((b) => b[0] === s && Math.abs(u - b[1]) < b[2] / 2 + 0.9)) shuttered(shop, wood, satin, f, u, h - 1.36, out, 0.52, 0.7, leaf, seed * 9 + s * 5 + k); }
  }
  const taken: Spot[] = breaks.map(([s, u, wide]) => { const [x, z] = [[-u, d / 2], [w / 2, u], [u, -d / 2], [-w / 2, -u]][s]; return { u: -x, out: z, w: wide + 1, d: wide + 1 }; });
  if (o.room) {
    const r = o.room, g = by(roof, r.u, 0, r.out), top = at(0, r.h, 0).multiply(g), lime = LIME(seed * 3 + 1);
    taken.push(r);
    shop.put(satin, eased(r.w, r.h + 0.05, r.d, 0.13), g, { tint: lime });
    entry(shop, wood, g, r.w * 0.2 * (seed % 2 ? 1 : -1), 0.05, r.d / 2, 0.82, 1.1, leaf);
    shuttered(shop, wood, satin, g, r.w * 0.24 * (seed % 2 ? -1 : 1), 0.8, r.d / 2, 0.46, 0.6, leaf, seed + 60);
    for (const s of [1, 3]) for (const e of [-0.24, 0.24]) shuttered(shop, wood, satin, flank(g, s), e * r.d, 0.8, r.w / 2, 0.42, 0.6, leaf, seed + 61 + s);
    shop.put(satin, eased(r.w + 0.24, 0.18, r.d + 0.24, 0.06), top, { tint: LIME(seed * 3 + 2) });
    const over = at(0, 0.16, 0).multiply(top), blue = o.blue ?? DOME;
    if (r.under === "dome") dome(shop, wood, satin, over, Math.min(r.w, r.d) / 2 - 0.16, tone(blue, seed, 0.16), seed);
    if (r.under === "drum") dome(shop, wood, satin, over, Math.min(r.w, r.d) / 2 - 0.2, blue, seed, 1.15);
    if (r.under === "vault") vault(shop, wood, satin, over, r.w - 0.06, r.d - 0.04, r.w * 0.36, lime, leaf);
    if (r.under === "roof") { parapet(shop, satin, top, r.w + 0.16, r.d + 0.16, 0.44, seed * 5 + 9, [], 0.24); shop.put(wood, tiles(r.w - 0.4, r.d - 0.4, 0.8, seed + 3), at(0, 0.21, 0).multiply(top), { tint: LAID[(seed + 1) % 3] }); chimney(shop, wood, satin, by(over, -r.w * 0.24, 0, -r.d * 0.22), 0.9, seed + 5); }
  }
  if (o.bower) { const b = o.bower; taken.push(b); bower(shop, wood, satin, by(roof, b.u, 0.02, b.out), b.w, b.d, seed, b.cloth); }
  if (o.bells) { const [u, out, wide] = o.bells; taken.push({ u, out, w: wide, d: 0.8 }); belfry(shop, wood, satin, by(roof, u, 0, out), wide, seed); }
  if (o.smoke) { taken.push({ u: o.smoke[0], out: o.smoke[1], w: 0.6, d: 0.6 }); chimney(shop, wood, satin, by(roof, o.smoke[0], 0, o.smoke[1]), 1.1, seed); }
  // pots along the terrace's wall, wherever nothing else is
  for (let k = 0, put = 0; k < 40 && put < (o.pots ?? 4); k++) {
    const s = Math.floor(hash(seed + k, 45) * 4), a = (hash(seed + k, 46) - 0.5) * ((s % 2 ? d : w) - 1.4), b = (s % 2 ? w : d) / 2 - 0.62, [u, out] = [[a, b], [-b, a], [-a, -b], [b, -a]][s];
    if (taken.some((t) => Math.abs(u - t.u) < t.w / 2 + 0.45 && Math.abs(out - t.out) < t.d / 2 + 0.45)) continue;
    potted(shop, wood, satin, by(roof, u, 0.02, out), 0.85 + 0.35 * hash(seed + k, 47), seed * 11 + k);
    taken.push({ u, out, w: 0.5, d: 0.5 });
    put++;
  }
}

// ---- the shore's --------------------------------------------------------------------------------------------------------------------------------

/** The light at the harbour's mouth, `h` m to its gallery: a white tower with two blue bands about it, a lantern under a blue cap */
export function pharos(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, m: Matrix, h: number, seed: number): void {
  const on = (y: number) => at(0, y, 0).multiply(m), r = (t: number) => h * (0.165 - 0.055 * t), n = Math.round(h / 0.95), t = h / n, R = r(1) * 1.55;
  for (const [y, q, k] of [[-0.6, 1.75, 0], [0, 1.45, 1]] as const) shop.put(wood, turn(new Profile([[0, r(0) * q], [y < 0 ? 0.95 : 0.4, r(0) * q], [y < 0 ? 1 : 0.45, r(0) * q - 0.05]]), 8, 1), on(y), { tint: FOOT(seed + k) });
  for (let k = 0; k < n; k++) {
    const blue = k === Math.round(n * 0.36) || k === Math.round(n * 0.7);
    shop.put(wood, turn(new Profile([[0, r(k / n)], [t - 0.035, r((k + 1) / n)]]), 24, 1), on(0.42 + k * t), { tint: blue ? DOME : LIME(seed + k) });
    if (k % 3 === 1 && !blue) for (const [w, tall, d, c] of [[0.6, 0.82, 0.1, TRIM], [0.38, 0.62, 0.16, PANE]] as const) shop.put(wood, eased(w, tall, d, 0.05), at(0, 0.44 + k * t - tall / 2 + t / 2, r((k + 0.5) / n)).multiply(at(0, 0, 0, (k - 1) * 0.36)).multiply(m), { tint: c });
  }
  entry(shop, wood, on(0.42), 0, 0, r(0.06), 0.9, 1.3, LEAVES[0]);
  const g = h + 0.42;
  shop.put(satin, turn(new Profile([[0, r(1)], [0.3, R * 0.94], [0.36, R], [0.5, R]]), 24, 1), on(g - 0.36), { tint: LIME(seed + 20) });
  const baluster = turn(new Profile([[0, 0.05], [0.24, 0.085], [0.5, 0.045]]), 7, 1);
  for (let k = 0; k < 16; k++) shop.put(satin, baluster, at(0, 0.14, R - 0.14).multiply(at(0, 0, 0, k * 22.5 * DEG)).multiply(on(g)), { tint: LIME(seed + k) });
  shop.put(wood, tube(Array.from({ length: 25 }, (_, k) => new Vector3(Math.sin(k * 15 * DEG) * (R - 0.14), 0.68, Math.cos(k * 15 * DEG) * (R - 0.14))), () => 0.07, 6), on(g), { tint: BROWN });
  const c = r(1) * 0.8, tall = h * 0.13;
  shop.put(lit, turn(new Profile([[0, c * 0.62], [tall, c * 0.62]]), 12, 1), on(g + 0.14), { tint: stain(1, 0.86, 0.45) });
  for (let k = 0; k < 8; k++) shop.put(satin, box(0.11, tall, 0.11), at(0, 0.14, c).multiply(at(0, 0, 0, k * 45 * DEG)).multiply(on(g)), { tint: LIME(seed) });
  shop.put(satin, turn(new Profile([[0, c * 1.3], [0.07, c * 1.3], [0.12, c * 1.1], [c * 0.5, c * 0.88], [c * 0.86, c * 0.42], [c, 0]]), 24, 2), on(g + 0.14 + tall), { tint: DOME });
  shop.put(satin, ballGeo(c * 0.18, 9), on(g + 0.2 + tall + c), { tint: GILT });
}

/** A mill of the islands, `r` m across the half and `h` to its thatch: ten arms with a corner of cloth on each, turned by `spin` */
export function mill(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, r: number, h: number, seed: number, spin: number, R = h * 0.74): void {
  shop.put(wood, turn(new Profile([[-0.5, r + 0.1], [0.24, r + 0.1], [0.3, r + 0.04]]), 28, 1), m, { tint: FOOT(seed) });
  shop.put(satin, turn(new Profile([[0, r], [h * 0.5, r * 0.94], [h, r * 0.88], [h + 0.1, r * 0.95], [h + 0.24, r * 0.93]]), 28, 1), m, { tint: LIME(seed) });
  cone(shop, wood, at(0, h + 0.2, 0).multiply(m), r * 1.14, r * 1.02, STRAW, seed, 5);
  entry(shop, wood, m, 0, 0, r, 0.95, 1.35, LEAVES[seed % 4]);
  for (const a of [-55, 58]) shuttered(shop, wood, satin, at(0, 0, 0, a * DEG).multiply(m), 0, h * 0.52, r * 0.94, 0.42, 0.55, LEAVES[seed % 4], seed);
  const y = h * 0.95, out = r + 0.62, n = 10, tip = (k: number, q: number, e = 0): [number, number, number] => { const a = spin + (k * 36 + e) * DEG; return [Math.sin(a) * R * q, y + Math.cos(a) * R * q, out]; };
  strut(shop, wood, m, [0, y, 0], [0, y, out + 0.7], 0.24, BARK, 9);
  shop.put(wood, turn(new Profile([[-0.16, 0.3], [0.16, 0.3]]), 14, 1), at(0, 0, 0, 0, 1, 1, 1, RIGHT).multiply(at(0, y, out)).multiply(m), { tint: BROWN });
  for (let k = 0; k < n; k++) {
    strut(shop, wood, m, [0, y, out], tip(k, 1), 0.085, HONEY);
    strut(shop, wood, m, tip(k, 0.98), tip(k + 1, 0.98), 0.04, BROWN); strut(shop, wood, m, [0, y, out + 0.66], tip(k, 0.98), 0.03, BROWN);
    const p = [tip(k, 0.2), tip(k, 0.95), tip(k, 0.68, 27)].map(([u, v, z], j) => new Vector3(-u, v, z + (j === 2 ? 0.16 : 0.05)));
    for (const e of [1, -1]) shop.put(satin, facing({ p: p.flatMap((v) => [v.x, v.y, v.z]), i: [0, 1, 2] }, () => [0, 0, e]), m, { tint: k % 5 === 2 ? stain(0.86, 0.62, 0.36) : CANVAS });
  }
}

/** A landing stage running `long` m out along the frame's z, the water at its foot: planks on posts */
export function jetty(shop: ReliefShop, wood: Paint, m: Matrix, long: number, seed: number): void {
  for (let k = 0, n = Math.round(long / 0.5); k < n; k++) shop.put(wood, eased(2.3, 0.14, 0.46, 0.03), by(m, 0, 0.61, 0.25 + k * 0.5), { tint: tone(HONEY, seed + k, 0.34) });
  for (let k = 0; k * 2 < long; k++) for (const s of [-1, 1]) strut(shop, wood, m, [s * 1.12, -1, 0.65 + k * 2], [s * 1.12, 1.3, 0.65 + k * 2], 0.24, tone(BURNT, seed + k, 0.4), 8);
}

const WOOL = ballGeo(0.4, 10), LOCK = ballGeo(0.2, 7), SNOUT = ballGeo(0.15, 8), SHANK = turn(new Profile([[0, 0.05], [0.4, 0.045]]), 6, 1);
/** A sheep, `s` its measure (1: 1.1 m to its back), its nose along the frame's z; most have their heads down in the grass */
export function sheep(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, s: number, seed: number): void {
  const f = at(0, 0, 0, 0, s).multiply(m), wool = tone(stain(0.95, 0.92, 0.84), seed, 0.2), skin = hash(seed, 3) < 0.3 ? stain(0.3, 0.23, 0.2) : stain(0.66, 0.5, 0.39), down = hash(seed, 4) < 0.65;
  shop.put(satin, WOOL, at(0, 0.66, 0, 0, 0.84, 0.8, 1.22).multiply(f), { tint: wool });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; shop.put(satin, LOCK, at(Math.sin(a) * 0.2, 0.8 + 0.07 * (k % 2), Math.cos(a) * 0.33).multiply(f), { tint: tone(wool, seed * 8 + k, 0.1) }); }
  const head = at(0, down ? 0.36 : 0.94, down ? 0.62 : 0.55, 0, 1, 1, 1, down ? 0.75 : 0.2).multiply(f);
  shop.put(satin, SNOUT, at(0, 0, 0, 0, 0.8, 0.86, 1.32).multiply(head), { tint: skin });
  shop.put(satin, LOCK, at(0, 0.09, -0.1, 0, 0.7, 0.62, 0.7).multiply(head), { tint: wool });
  for (const e of [-1, 1]) shop.put(satin, eased(0.16, 0.035, 0.08, 0.012), at(e * 0.16, 0.06, -0.05, 0, 1, 1, 1, 0, e * -0.35).multiply(head), { tint: skin });
  for (const [x, z] of [[-0.17, -0.27], [0.17, -0.27], [-0.17, 0.27], [0.17, 0.27]]) shop.put(wood, SHANK, at(x, 0, z).multiply(f), { tint: skin });
}

/** A dolphin over the water, `long` m from nose to tail, leaping along the frame's z; the frame is on the water */
export function dolphin(shop: ReliefShop, satin: Paint, m: Matrix, long: number, seed: number): void {
  const f = at(0, 0, 0, 0, long).multiply(m), back = tone(stain(0.52, 0.63, 0.7), seed, 0.2), pale = stain(0.95, 0.94, 0.9), R = 0.62, spot = (t: number, off = 0): Vector3 => { const a = (t - 0.5) * 1.72; return new Vector3(0, Math.cos(a) * (R + off) - R * 0.55, Math.sin(a) * (R + off)); };
  const thick = (t: number) => 0.004 + 0.098 * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.02) ** 1.25) ** 0.8, line = (off: number) => Array.from({ length: 12 }, (_, k) => spot(k / 11, off));
  shop.put(satin, tube(line(0), thick, 12, 2), f, { tint: back });
  shop.put(satin, tube(line(-0.022), (t) => thick(t) * 0.86, 10, 2), f, { tint: pale });
  shop.put(satin, tube([spot(0.95), spot(1.0), spot(1.045)], (t) => 0.032 - 0.014 * t, 7, 2), f, { tint: back });
  // the fin on its back, the pair at its breast, its flukes
  const fin = (t: number, off: number, x: number, tilt: number, w: number, h: number): void => { const p = spot(t, off); shop.put(satin, ballGeo(0.1, 8), at(x, p.y, p.z, 0, w, h, 0.62, tilt, x * -9).multiply(f), { tint: back }); };
  fin(0.5, 0.12, 0, -0.5, 0.14, 0.78); fin(0.72, -0.06, 0.09, -0.6, 0.2, 0.8); fin(0.72, -0.06, -0.09, -0.6, 0.2, 0.8);
  for (const s of [-1, 1]) { const p = spot(0.02); shop.put(satin, ballGeo(0.1, 8), at(s * 0.07, p.y, p.z - 0.02, s * 0.6, 1, 0.16, 0.52, -0.75).multiply(f), { tint: back }); }
  // the foam where it left the water and where it goes in again
  for (let k = 0; k < 10; k++) { const a = k * 1.257, q = 0.035 + 0.035 * hash(seed * 10 + k, 5); shop.put(satin, ballGeo(q, 7), at(Math.cos(a) * 0.12, 0, (k < 5 ? 0.5 : -0.47) + Math.sin(a) * 0.1, 0, 1, 0.7, 1).multiply(f), { tint: pale }); }
}

/** A fisherman's boat, `long` m from stem to stern along the frame's z, riding with her sail furled on its slanting yard */
export function caique(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, long: number, hull: Color3, strake: Color3, seed: number): void {
  const n = 14, half = long / 2, T = (k: number) => (k / n) * 2 - 1, beam = (t: number) => long * 0.17 * Math.max(0, 1 - Math.abs(t) ** 2.4) ** 0.6, rim = (t: number) => long * (0.1 + 0.085 * t ** 4 + 0.03 * Math.max(0, t));
  const run = <A>(of: (t: number) => A): A[] => Array.from({ length: n + 1 }, (_, k) => of(T(k)));
  shop.put(satin, facing(grid(run((t) => { const b = beam(t), v = rim(t); return [[-1, v], [-0.93, v * 0.5], [-0.5, -long * 0.02], [0, -long * 0.04], [0.5, -long * 0.02], [0.93, v * 0.5], [1, v]].map(([a, y]) => new Vector3(a * b, y, t * half)); }), false), (x, y) => [x, y - 0.6, 0]), m, { tint: hull });
  shop.put(wood, facing(grid(run((t) => [-1, 1].map((a) => new Vector3(a * beam(t) * 0.94, rim(t) * 0.66, t * half * 0.97))), false), () => [0, 1, 0]), m, { tint: HONEY });
  for (const s of [-1, 1]) {
    shop.put(satin, facing(grid(run((t) => [0.98, 0.72].map((v) => new Vector3(s * (beam(t) + 0.015), rim(t) * v, t * half))), false), () => [s, 0, 0]), m, { tint: strake });
    shop.put(wood, tube(run((t) => new Vector3(s * beam(t), rim(t), t * half)), () => long * 0.011, 6), m, { tint: CANVAS });
  }
  for (const e of [-1, 1]) shop.put(wood, tube([new Vector3(0, -long * 0.02, e * half * 0.97), new Vector3(0, rim(e) * 0.7, e * half * 1.02), new Vector3(0, rim(e) * (e > 0 ? 1.75 : 1.4), e * half * 1.03)], () => long * 0.014, 6, 3), m, { tint: strake });
  for (const t of [-0.52, -0.1]) shop.put(wood, box(beam(t) * 1.84, 0.06, long * 0.07), at(0, rim(t) * 0.84, t * half).multiply(m), { tint: tone(HONEY, seed + t * 9, 0.3) });
  shop.put(wood, eased(beam(0.5) * 1.3, long * 0.07, long * 0.13, 0.05), at(0, rim(0.5) * 0.7, half * 0.5).multiply(m), { tint: strake });
  const mast = long * 0.62, z = half * 0.12;
  shop.put(wood, turn(new Profile([[0, long * 0.013], [mast, long * 0.009]]), 7, 1), at(0, 0, z).multiply(m), { tint: BARK });
  const yard = (q: number, y: number) => new Vector3(0.06, mast * (0.72 + 0.34 * q) + y, z - half * 0.95 * q);
  shop.put(wood, tube([yard(-0.9, 0), yard(0.95, 0)], () => long * 0.007, 5), m, { tint: BROWN });
  shop.put(satin, tube([yard(-0.84, -0.06), yard(-0.4, -0.1), yard(0.1, -0.08), yard(0.5, -0.1), yard(0.88, -0.05)], (t) => long * (0.012 + 0.012 * Math.sin(t * Math.PI)), 7, 3), m, { tint: CANVAS });
  for (const e of [-1, 1]) strut(shop, wood, m, [0, mast * 0.98, z], [0, rim(e), e * half * 0.96], 0.025, BROWN);
}
