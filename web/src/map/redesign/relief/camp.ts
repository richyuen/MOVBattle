// A camp in a wood on a carved map (relief/maps/legacy.ts): tents of canvas cut from bent veneers, ridged ones and round ones in gores, a light in each; a
// fire in its ring of stones with a pot over it and half logs to sit on; a cart, logs in a heap, palings, a low wall of field stones, an old stump, ferns and
// toadstools. As what is built of boards (relief/joinery.ts), all of stained wood and told its colour, in a frame of its own: y up, z toward whoever stands
// before it, `u` to that one's right. Drawn only.
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import { facing, grid, tube } from "../../../units/redesign/wood/shop";
import { Profile, at, box, hash, merge, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { IRON, coals, flames, hoopGeo, moved, once, type Fire } from "./embers";
import { BROWN, HONEY, by, cask, standing, strut, tone } from "./joinery";
import { pennant } from "./masonry";
import { BARK, BURNT } from "./scenery";
import { orb } from "./shafts";
import { eased } from "./storeys";
import { ReliefShop, between, stain } from "./veneer";

/** Canvas, field stones, the pale end of a sawn log, straw */
export const CANVAS = stain(0.93, 0.87, 0.74), FIELD = (seed: number): Color3 => between(stain(0.47, 0.47, 0.5), stain(0.72, 0.71, 0.7), hash(seed, 27)), SAWN = stain(0.86, 0.7, 0.48), STRAW = stain(0.9, 0.72, 0.36);
const PLAIN = stain(1, 1, 1), LIGHT = { scorch: 0.01, side: PLAIN, lip: PLAIN };

// ---- tents --------------------------------------------------------------------------------------------------------------------------

/** A ridged tent, `w` m across, `long` deep and `h` to its ridge: stripes of canvas from the ridge to the pegs, its flaps drawn back from a light within */
export function ridgeTent(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, w: number, long: number, h: number, cloth: Color3, stripe: Color3, seed: number): void {
  const n = Math.max(5, Math.round(long / 0.6)), d = long / n, l = Math.hypot(h, w / 2);
  // (a side hangs a little slack; `o` is how far out of itself a stripe lies)
  const P = (s: number, t: number, z: number, o: number) => new Vector3(s * ((w / 2) * (t - 0.075 * Math.sin(t * Math.PI)) + (o * h) / l), h * (1 - t) + (o * w) / 2 / l, z), down = [0, 0.25, 0.5, 0.75, 1];
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
    const z0 = -long / 2 + k * d, o = k % 2 ? 0.035 : 0, tint = tone(k % 2 ? stripe : cloth, seed * 7 + k + (s > 0 ? 40 : 0), 0.14);
    shop.put(wood, facing(grid([down.map((t) => P(s, t, z0, o)), down.map((t) => P(s, t, z0 + d, o))], false), () => [s * h, w / 2, 0]), m, { tint });
    shop.put(wood, facing(grid([down.map((t) => P(s, t, z0, -0.05)), down.map((t) => P(s, t, z0 + d, -0.05))], false), () => [-s * h, -w / 2, 0]), m, { tint: tint.scale(0.55) });
    if (k % 2) shop.put(wood, box(0.09, 0.3, 0.09), at(s * (w / 2 + 0.07), -0.05, z0 + d / 2, 0, 1, 1, 1, 0, s * 0.3).multiply(m), { tint: BROWN });
  }
  const flap: Pt[] = [[-w / 2, 0], [-w * 0.21, 0], [-w * 0.05, h * 0.66], [0, h * 0.97]], out = long / 2 - 0.04;
  standing(shop, wood, flap, 0.07, tone(cloth, seed + 1, 0.1), by(m, 0, 0, out), { scorch: 0.05, back: true });
  standing(shop, wood, flap.map(([u, v]): Pt => [-u, v]).reverse(), 0.07, tone(cloth, seed + 2, 0.1), by(m, 0, 0, out), { scorch: 0.05, back: true });
  standing(shop, lit, [[-w * 0.24, 0], [w * 0.24, 0], [0, h * 0.8]], 0.05, PLAIN, by(m, 0, 0.02, out - 0.5), LIGHT);
  standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, h * 0.97]], 0.07, tone(cloth, seed + 3, 0.1).scale(0.9), by(m, 0, 0, -out, Math.PI), { scorch: 0.05 });
  for (const e of [-1, 1]) { for (const s of [-1, 1]) strut(shop, wood, m, [s * (w / 2 + 0.02), -0.05, e * (long / 2 + 0.06)], [-s * 0.16, h + 0.34, e * (long / 2 + 0.06)], 0.1, BROWN, 6); }
  strut(shop, wood, m, [0, h + 0.07, -long / 2 - 0.34], [0, h + 0.07, long / 2 + 0.34], 0.11, BROWN, 6);
}

/** A round tent in gores of two colours, `r` m across the half at its eaves and `h` to its peak, a scalloped edge, a door with a light in it, a pennant */
export function bellTent(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, r: number, h: number, cloth: Color3, stripe: Color3, flag: Color3, seed: number): void {
  const n = 14, wall = h * 0.4, turned = (g: number, y: number, q: number) => new Vector3(Math.sin(((g - 0.5) / n) * Math.PI * 2) * q, y, Math.cos(((g - 0.5) / n) * Math.PI * 2) * q);
  const roof: Pt[] = [[wall - 0.03, r * 1.07], [wall + (h - wall) * 0.28, r * 0.66], [wall + (h - wall) * 0.6, r * 0.3], [h, 0.07]], wide = 2 * r * 1.07 * Math.sin(Math.PI / n);
  const gore = (g: number, pts: Pt[], up: number): Geo => facing(grid(pts.map(([y, q]) => [turned(g, y, q), turned(g + 1, y, q)]), false), (x, _y, z) => [x, up, z]);
  for (let g = 0; g < n; g++) {
    const tint = tone(g % 2 ? stripe : cloth, seed * 5 + g, 0.12), a = at(0, 0, 0, (g / n) * Math.PI * 2);
    if (g) shop.put(wood, gore(g, [[-0.1, r * 0.95], [wall, r * 0.98]], 0), m, { tint });
    shop.put(wood, gore(g, roof, 1), m, { tint });
    standing(shop, wood, [[-wide / 2, 0], [-wide * 0.3, -0.26], [0, -0.36], [wide * 0.3, -0.26], [wide / 2, 0]], 0.05, tone(g % 2 ? cloth : stripe, seed + g, 0.12), at(0, wall, r * 1.07 * Math.cos(Math.PI / n)).multiply(a).multiply(m), { scorch: 0.03 });
  }
  const f = r * 0.96 * Math.cos(Math.PI / n), q = r * Math.sin(Math.PI / n);
  standing(shop, lit, [[-q, 0], [q, 0], [q, wall - 0.05], [-q, wall - 0.05]], 0.05, PLAIN, by(m, 0, 0, f - 0.2), LIGHT);
  for (const s of [-1, 1]) standing(shop, wood, s < 0 ? [[-0.34, 0], [0.3, 0], [0.12, wall]] : [[-0.3, 0], [0.34, 0], [-0.12, wall]], 0.05, tone(cloth, seed + 9 + s, 0.1), by(m, s * (q + 0.1), 0, f + 0.14, -s * 0.5), { scorch: 0.04, back: true });
  shop.put(wood, hoopGeo(r * 0.97, 0.07), at(0, 0.04, 0).multiply(m), { tint: BROWN });
  pennant(shop, wood, at(0, h - 0.1, 0).multiply(m), 1.25, 1.2, flag);
}

// ---- the fire, and what is brought to it -----------------------------------------------------------------------------------------------

/** A log lying along the frame's x, bark round it and its ends sawn */
export function log(shop: ReliefShop, wood: Paint, m: Matrix, long: number, r: number, seed: number): void {
  const lie = at(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2).multiply(m);
  shop.put(wood, turn(new Profile([[-long / 2, r], [long / 2, r * 0.95]]), 11, 1), lie, { tint: tone(BARK, seed, 0.4) });
  shop.put(wood, turn(new Profile([[-long / 2 - 0.02, r * 0.84], [long / 2 + 0.02, r * 0.8]]), 11, 1), lie, { tint: tone(SAWN, seed + 1, 0.2) });
}

/** A fire in a ring of stones, a pot on three poles over it, half logs round it to sit on: `r` m across the half with those */
export function campfire(shop: ReliefShop, wood: Paint, iron: Paint, f: Fire, m: Matrix, r: number, seed: number, pot = true): void {
  shop.put(wood, turn(new Profile([[-0.1, r * 0.5], [0.05, r * 0.46]]), 18, 1), m, { tint: BURNT });
  coals(shop, wood, f, at(0, 0.06, 0).multiply(m), r * 0.3, seed);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; shop.put(wood, eased(0.42, 0.3 + 0.12 * hash(seed + k, 2), 0.34, 0.09), at(0, -0.04, r * 0.47).multiply(at(0, 0, 0, a + 0.16 * hash(seed + k, 3))).multiply(m), { tint: FIELD(seed + k) }); }
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.3; strut(shop, wood, m, [Math.cos(a) * r * 0.36, 0.08, Math.sin(a) * r * 0.36], [Math.cos(a) * 0.05, 0.56, Math.sin(a) * 0.05], 0.17, tone(BARK, seed + k, 0.4), 6); }
  flames(shop, f, at(0, 0.2, 0).multiply(m), r * 0.21, pot ? 0.86 : 1.4, seed);
  if (pot) {
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.9; strut(shop, wood, m, [Math.cos(a) * r * 0.52, -0.05, Math.sin(a) * r * 0.52], [-Math.cos(a) * 0.12, 2.5, -Math.sin(a) * 0.12], 0.09, BROWN, 6); }
    strut(shop, iron, m, [0, 1.66, 0], [0, 2.36, 0], 0.04, IRON);
    shop.put(iron, turn(new Profile([[0, 0.08], [0.06, 0.24], [0.24, 0.33], [0.42, 0.28], [0.46, 0.33], [0.5, 0.31]]), 14, 5), at(0, 1.18, 0).multiply(m), { tint: IRON });
  }
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 2.6; log(shop, wood, at(0, 0.22, r * 0.84).multiply(at(0, 0, 0, a)).multiply(m), r * 0.62, 0.25, seed + k); }
}

/** Goods set down about a camp, on one spot under a metre across: a cask with a small one on it, two crates, a pole with a pennant. `kind` counts through them */
export function goods(shop: ReliefShop, wood: Paint, m: Matrix, kind: number, flag: Color3, seed: number): void {
  if (kind % 3 === 0) { cask(shop, wood, m, 0.46, 1.05, tone(HONEY, seed, 0.4)); cask(shop, wood, at(0.05, 1.07, 0, 1).multiply(m), 0.3, 0.6, tone(HONEY, seed + 1, 0.4)); }
  else if (kind % 3 === 1) for (const [k, [y, s]] of ([[0, 0.86], [0.7, 0.62]] as const).entries()) {
    const b = at(0.04 * k, y, 0, hash(seed + k, 20) - 0.5).multiply(m), h = s * 0.8;
    shop.put(wood, box(s - 0.08, h - 0.02, s - 0.08), b, { tint: tone(HONEY, seed + k, 0.3).scale(0.8) });
    for (const e of [-1, 1]) for (const f of [-1, 1]) { shop.put(wood, box(0.12, h, 0.12), at((e * (s - 0.1)) / 2, 0, (f * (s - 0.1)) / 2).multiply(b), { tint: tone(BROWN, seed + e + f * 2, 0.3) }); shop.put(wood, box(e > 0 ? s : 0.1, 0.12, e > 0 ? 0.1 : s), at(e > 0 ? 0 : (f * (s - 0.06)) / 2, h - 0.12, e > 0 ? (f * (s - 0.06)) / 2 : 0).multiply(b), { tint: tone(HONEY, seed + 4 + e + f * 2, 0.3) }); }
  }
  else { shop.put(wood, eased(0.6, 0.2, 0.6, 0.05), at(0, -0.06, 0).multiply(m), { tint: BROWN }); pennant(shop, wood, m, 3.7, 1.7, flag); }
}

/** Logs in a heap, three and two and one, stakes at its foot; `long` m of them, each `r` m across the half */
export function logPile(shop: ReliefShop, wood: Paint, m: Matrix, long: number, r: number, seed: number, rows = 3): void {
  for (let j = 0; j < rows; j++) for (let k = 0; k < rows - j; k++) log(shop, wood, at((hash(seed + j * 5 + k, 4) - 0.5) * 0.3, r * (1 + j * 1.74), (k - (rows - j - 1) / 2) * r * 2.02).multiply(m), long, r * (0.93 + 0.1 * hash(seed + k + j * 7, 5)), seed + j * 5 + k);
  for (const s of [-1, 1]) for (const e of [-1, 1]) strut(shop, wood, m, [e * long * 0.3, -0.1, s * rows * r * 1.06], [e * long * 0.3, r * 2.4, s * rows * r * 1.16], 0.12, BROWN);
}

/** A cart of two wheels let down on its shafts, some 4 m with those along the frame's x, heaped with straw */
export function cart(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, seed: number, load = STRAW): void {
  const c = at(0.42, 0, 0, 0, 1, 1, 1, 0, 0.1).multiply(m), R = 0.78, upright = at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2);
  for (const s of [-1, 1]) {
    const w = at(0.1, R, s * 0.95).multiply(c);
    shop.put(wood, hoopGeo(R - 0.07, 0.085, 22), upright.multiply(w), { tint: BROWN });
    for (let k = 0; k < 4; k++) shop.put(wood, box(0.09, (R - 0.08) * 2, 0.08), at(0, -(R - 0.08), 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, (k / 4) * Math.PI)).multiply(w), { tint: tone(HONEY, seed + k, 0.3) });
    shop.put(wood, turn(new Profile([[-0.16, 0.12], [0, 0.16], [0.16, 0.12]]), 10, 2), upright.multiply(w), { tint: BROWN });
    for (const v of [1.12, 1.4]) shop.put(wood, box(2.7, 0.2, 0.07), at(0, v, s * (0.62 + (v - 1) * 0.3), 0, 1, 1, 1, s * 0.28).multiply(c), { tint: tone(HONEY, seed + v * 9, 0.3) });
    for (const u of [-1.2, -0.1, 1.2]) shop.put(wood, box(0.1, 0.74, 0.1), at(u, 0.86, s * 0.62, 0, 1, 1, 1, s * 0.28).multiply(c), { tint: BROWN });
    strut(shop, wood, c, [1.1, 0.86, s * 0.42], [2.6, 0.5, s * 0.46], 0.11, BROWN, 6);
  }
  shop.put(wood, box(0.14, 0.14, 1.8), at(0.1, R - 0.07, 0).multiply(c), { tint: BROWN });
  for (let k = 0; k < 4; k++) shop.put(wood, box(2.7, 0.1, 0.31), at(0, 0.86, (k - 1.5) * 0.32).multiply(c), { tint: tone(HONEY, seed + 3 + k, 0.3) });
  for (const u of [-1.36, 1.36]) shop.put(wood, box(0.08, 0.46, 1.36), at(u, 0.94, 0).multiply(c), { tint: tone(HONEY, seed + 8 + u, 0.3) });
  for (const [u, v, w, a, b, d] of [[0, 1.3, 0, 1.26, 0.62, 0.68], [-0.55, 1.62, 0.12, 0.62, 0.42, 0.5], [0.5, 1.58, -0.1, 0.66, 0.4, 0.52]] as const) shop.put(satin, orb(16), at(u, v, w, 0, a, b, d).multiply(c), { tint: tone(load, seed + u * 7, 0.2) });
}

// ---- what runs in a row over small colliders ----------------------------------------------------------------------------------------------

/** Each two neighbours in a row that stand no farther apart than `most` m */
const pairs = (posts: Array<[number, number, number]>, most: number): Array<[[number, number, number], [number, number, number]]> => posts.slice(1).map((b, k): [[number, number, number], [number, number, number]] => [posts[k], b]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[2] - b[2]) <= most);
const FLAT = Matrix.Identity();

/** Palings on two rails from post to post, each where [x, how high its foot is, z]; a run breaks where two posts stand farther apart than `most` m */
export function paling(shop: ReliefShop, wood: Paint, posts: Array<[number, number, number]>, high: number, colour: Color3, seed: number, most = 1.6): void {
  posts.forEach(([x, y, z], k) => shop.put(wood, eased(0.24, high + 0.5, 0.24, 0.05), at(x, y - 0.25, z, hash(seed + k, 6) * 0.3), { tint: tone(BROWN, seed + k, 0.3) }));
  pairs(posts, most).forEach(([a, b], k) => {
    const way = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), P = (t: number, up: number): [number, number, number] => [-(a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
    for (const up of [0.4, high * 0.8]) strut(shop, wood, FLAT, P(0, up), P(1, up + 0.05 * (hash(seed + k, 7) - 0.5)), 0.1, tone(BROWN, seed + k * 3 + up, 0.3));
    for (const t of [0.24, 0.5, 0.76]) {
      const [u, y, z] = P(t, 0), h = high * (0.92 + 0.16 * hash(seed + k * 3 + t * 9, 8)), w = 0.115;
      standing(shop, wood, [[-w, -0.1], [w, -0.1], [w, h - 0.14], [0, h], [-w, h - 0.14]], 0.07, tone(colour, seed + k * 3 + t * 9, 0.34), at(-u, y, z, way + (z < 0 ? Math.PI : 0), 1, 1, 1, 0, (hash(seed + k + t, 9) - 0.5) * 0.1), { scorch: 0.03, back: true });
    }
  });
}

/** A wall of field stones laid dry, `high` m, thin ones on edge along the top of it */
export function fieldWall(shop: ReliefShop, wood: Paint, posts: Array<[number, number, number]>, high: number, seed: number, most = 1.6): void {
  pairs(posts, most).forEach(([a, b], k) => {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), way = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), rows = 3, t = (high - 0.3) / rows;
    for (let j = 0; j < rows; j++) for (let q = 0; q < 2; q++) {
      const s = seed * 31 + k * 11 + j * 3 + q, f = (q + 0.5 + (j % 2) * 0.24 - 0.12) / 2;
      shop.put(wood, eased(l * (0.5 + 0.1 * hash(s, 10)), t * 1.06 + (j ? 0 : 0.25), 0.66 - j * 0.07, 0.1), at(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + j * t - (j ? 0 : 0.25), a[2] + (b[2] - a[2]) * f, way + (hash(s, 11) - 0.5) * 0.16, 1, 1, 1, (hash(s, 12) - 0.5) * 0.1), { tint: FIELD(s) });
    }
    for (let q = 0; q < 5; q++) { const s = seed * 17 + k * 7 + q, f = (q + 0.5) / 5; shop.put(wood, eased(l * 0.17, 0.34 + 0.1 * hash(s, 13), 0.5, 0.05), at(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + high - 0.33, a[2] + (b[2] - a[2]) * f, way, 1, 1, 1, 0, 0.2 + 0.16 * hash(s, 14)), { tint: FIELD(s + 5) }); }
  });
}

// ---- what grows and what is left of it --------------------------------------------------------------------------------------------------

/** An old stump, `r` m across the half where it was sawn and `h` high, its years burnt into it, roots all round; an axe left in it if asked */
export function oldStump(shop: ReliefShop, wood: Paint, iron: Paint, m: Matrix, r: number, h: number, seed: number, axe = false): void {
  const g = turn(new Profile([[-0.2, r * 1.42], [h * 0.12, r * 1.2], [h * 0.4, r * 1.03], [h, r]]), 24, 5), f = hash(seed, 15) * 6;
  // (the roots: five ridges that run out as they come down)
  for (let q = 0; q < g.p.length; q += 3) { const a = Math.atan2(g.p[q + 2], g.p[q]), low = Math.max(0, 1 - g.p[q + 1] / h), k = 1 + (0.05 + 0.24 * low * low) * Math.cos(a * 5 + f); g.p[q] *= k; g.p[q + 2] *= k; }
  shop.put(wood, g, m, { tint: tone(BARK, seed, 0.3) });
  for (const [k, q] of [0.9, 0.74, 0.7, 0.52, 0.48, 0.3, 0.26, 0.1].entries()) shop.put(wood, turn(new Profile([[h - 0.02, r * q], [h + 0.012 + k * 0.005, r * q]]), 22, 1), at((hash(seed, 16) - 0.5) * r * 0.1 * k * 0.2, 0, 0).multiply(m), { tint: k % 2 ? between(BURNT, SAWN, 0.55) : tone(SAWN, seed + k, 0.14) });
  if (axe) { strut(shop, wood, m, [0.12, h + 0.12, 0.05], [0.95, h + 0.86, 0.1], 0.08, HONEY, 6); shop.put(iron, box(0.5, 0.26, 0.07), at(-0.1, h - 0.03, 0.05, 0, 1, 1, 1, 0, 0.75).multiply(m), { tint: IRON }); }
}

/** A fern: seven fronds out of one root, about 1 m from end to end and shin high */
const frond = (): Geo => once("fern", () => merge(...Array.from({ length: 7 }, (_, k) => {
  const rows = [0.04, 0.3, 0.62, 0.86, 1].map((t): Vector3[] => { const w = 0.13 * Math.sin(Math.min(1, t * 1.6 + 0.12) * Math.PI * 0.62) * (1.12 - t), up = 0.56 * Math.sin(t * 2.35) + 0.02; return [new Vector3(-w, up - 0.05, t * 0.62), new Vector3(0, up, t * 0.62), new Vector3(w, up - 0.05, t * 0.62)]; });
  return moved(facing(grid(rows, false), () => [0, 1, 0]), at(0, 0, 0, (k / 7) * Math.PI * 2 + (k % 2) * 0.2, 1, 0.82 + (k % 3) * 0.14, 1));
})));
export const fern = (shop: ReliefShop, satin: Paint, x: number, y: number, z: number, s: number, colour: Color3, seed: number): void => shop.put(satin, frond(), at(x, y - 0.02, z, hash(seed, 17) * 6.3, s, s * 0.52, s), { tint: tone(colour, seed, 0.3) });

/** A stone out of the field, 1 m across the half and 1 m high, carved in facets: those that look up, on which moss has grown, or the rest. Five sorts of it */
const stoneGeo = (sort: number, moss: boolean): Geo => once(`fieldstone${sort}${moss}`, () => {
  const rings = [[-0.35, 0.92], [0.32, 1.04], [0.76, 0.86], [0.98, 0.44]], ways = 7, g: Geo = { p: [], i: [] };
  const P = (j: number, k: number): Vector3 => { const s = sort * 40 + j * 8 + (k % ways), a = ((k + (j % 2) / 2) / ways) * Math.PI * 2, q = rings[j][1] * (0.82 + 0.3 * hash(s, 25)); return new Vector3(Math.cos(a) * q, rings[j][0] + (j ? 0.16 * (hash(s, 26) - 0.5) + 0.2 * Math.cos(a) * hash(sort, 28) * rings[j][0] : 0), Math.sin(a) * q); };
  const face = (a: Vector3, b: Vector3, c: Vector3): void => {
    const n = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize(), out = n.y * 0.6 + n.x * (a.x + b.x + c.x) + n.z * (a.z + b.z + c.z) > 0;
    if ((Math.abs(n.y) > 0.72 && a.y > 0.3) !== moss) return;
    for (const v of out ? [a, c, b] : [a, b, c]) { g.i.push(g.p.length / 3); g.p.push(v.x, v.y, v.z); }
  };
  for (let j = 0; j + 1 < rings.length; j++) for (let k = 0; k < ways; k++) { const o = j % 2; face(P(j, k), P(j, k + 1), P(j + 1, k + o)); face(P(j + 1, k), P(j + 1, k + 1), P(j, k + 1 - o)); }
  const top = new Vector3(0, 1.02, 0);
  for (let k = 0; k < ways; k++) face(P(3, k), P(3, k + 1), top);
  return g;
});
/** Old stones half sunk in the lawn, `r` m across the half in all: a great one and what broke off it, moss on their heads */
export function oldStones(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, seed: number, moss = stain(0.3, 0.46, 0.27)): void {
  const a = hash(seed, 40) * 6.3;
  for (const [k, [far, turned, s, up]] of ([[0.14, 0, 0.88, 0.86], [0.72, 2.5, 0.44, 0.5], [0.78, 3.6, 0.3, 0.3]] as const).entries()) {
    const m = at(x + Math.cos(a + turned) * far * r, y, z + Math.sin(a + turned) * far * r, a + k * 2, r * s, r * up, r * s), sort = Math.floor(5 * hash(seed + k, 41));
    shop.put(wood, stoneGeo(sort, false), m, { tint: tone(FIELD(seed + k), seed + k, 0.1) }); shop.put(wood, stoneGeo(sort, true), m, { tint: tone(moss, seed + k, 0.2) });
  }
}

/** A few toadstools about a place, ankle high */
export function toadstools(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, n: number, colour: Color3, seed: number): void {
  const stem = once("toadstem", () => turn(new Profile([[-0.05, 0.3], [0.3, 0.2], [1, 0.16]]), 8, 2)), cap = once("toadcap", () => turn(new Profile([[0.72, 0.1], [0.68, 0.62], [0.86, 0.6], [1.12, 0.36], [1.22, 0]]), 12, 4));
  for (let k = 0; k < n; k++) { const a = k * 2.4 + seed, q = 0.12 + 0.16 * k ** 0.7, s = 0.2 + 0.14 * hash(seed + k, 18), m = at(x + Math.cos(a) * q, y, z + Math.sin(a) * q, 0, s, s, s, (hash(seed + k, 19) - 0.5) * 0.3); shop.put(satin, stem, m, { tint: stain(0.94, 0.88, 0.76) }); shop.put(satin, cap, m, { tint: tone(colour, seed + k, 0.25) }); }
}
