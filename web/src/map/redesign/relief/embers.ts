// What burns on the carved maps and what it has burnt (relief/maps/fantasy_evil.ts, relief/maps/legacy.ts): fires of turned tongues, bowls of coals, rocks of
// boards with fire between them; horns and thorns, chains, stakes, skulls, a horned tower, and the idol with a furnace in its chest. As what is built of
// boards (relief/joinery.ts), all of stained wood and told its colour, in a frame of its own: y up, z toward whoever stands before it. Drawn only.
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import { facing, tube } from "../../../units/redesign/wood/shop";
import { Profile, at, box, hash, merge, rgb, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { by, standing, tone } from "./joinery";
import { cone, roundTower, stones } from "./masonry";
import { BURNT, sawnBoard, sawnRound } from "./scenery";
import { orb } from "./shafts";
import { eased } from "./storeys";
import { ReliefShop, between, sawn, stain } from "./veneer";

/** Boards that have been through a fire, and what is left pale: bone, iron */
export const CHAR = stain(0.27, 0.2, 0.19), ASH = stain(0.5, 0.42, 0.39), BONE = stain(0.86, 0.78, 0.64), IRON = stain(0.32, 0.31, 0.35);
/** The blocks of a wall that has burnt */
export const burntStone = stones(stain(0.24, 0.18, 0.18), stain(0.4, 0.31, 0.29));

/** What burns: the glow of it, and the heart of the fire. Both light themselves */
export interface Fire { ember: Paint; hot: Paint }
export const fire = (shop: ReliefShop, ember = rgb(1, 0.31, 0.05), hot = rgb(1, 0.5, 0.11)): Fire => ({ ember: shop.paint("ember", ember, { rough: 0.6, glow: 1.05 }), hot: shop.paint("hot", hot, { rough: 0.6, glow: 1.15 }) });

export const moved = (g: Geo, m: Matrix): Geo => { const p: number[] = [], v = new Vector3(); for (let q = 0; q < g.p.length; q += 3) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v); p.push(v.x, v.y, v.z); } return { p, i: g.i, c: g.c }; };
const kept = new Map<string, Geo>();
/** A shape worked out once and laid many times */
export const once = (name: string, make: () => Geo): Geo => { let g = kept.get(name); if (!g) kept.set(name, (g = make())); return g; };

// ---- fire ---------------------------------------------------------------------------------------------------------------------------

/** Tongues of flame, turned as skittles are: the tall ones red, the hot ones low among them. `r` m across the half, `h` m high */
export function flames(shop: ReliefShop, f: Fire, m: Matrix, r: number, h: number, seed: number): void {
  const tongue = once("tongue", () => turn(new Profile([[0, 0.5], [0.2, 1], [0.55, 0.56], [1, 0]]), 9, 3));
  shop.put(f.ember, tongue, at(0, 0, 0, 0, r * 0.5, h, r * 0.5).multiply(m));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + hash(seed, 1), hot = k % 2, q = r * (hot ? 0.68 : 0.5), tall = h * (hot ? 0.3 + 0.16 * hash(seed + k, 2) : 0.5 + 0.26 * hash(seed + k, 2)), w = r * (hot ? 0.34 : 0.4);
    shop.put(hot ? f.hot : f.ember, tongue, at(0, 0, 0, 0, w, tall, w, 0.16).multiply(at(0, 0, q)).multiply(at(0, 0, 0, a)).multiply(m));
  }
}

/** Coals heaped in something round `r` m across the half: they glow between the black ones */
export function coals(shop: ReliefShop, wood: Paint, f: Fire, m: Matrix, r: number, seed: number): void {
  shop.put(f.ember, orb(14), at(0, 0, 0, 0, r, r * 0.3, r).multiply(m));
  for (let k = 0; k < 8; k++) { const a = k * 2.4 + hash(seed, 3), q = r * (0.25 + 0.6 * hash(seed + k, 4)), s = r * (0.22 + 0.14 * hash(seed + k, 5)); shop.put(wood, box(s * 1.3, s, s), at(Math.cos(a) * q, r * 0.26 * (1 - (q / r) ** 2) - s * 0.2, Math.sin(a) * q, a * 3, 1, 1, 1, 0.4, 0.3).multiply(m), { tint: tone(CHAR, seed + k, 0.3) }); }
}

/** An iron bowl of coals on a turned foot, its rim `h` m high and `r` m across the half; `tall` m of flame over it, 0 for none */
export function brazier(shop: ReliefShop, wood: Paint, iron: Paint, f: Fire, m: Matrix, r: number, h: number, tall: number, seed: number): void {
  shop.put(wood, turn(new Profile([[-0.1, r * 0.72], [h * 0.1, r * 0.72], [h * 0.14, r * 0.36], [h * 0.4, r * 0.24], [h * 0.6, r * 0.34]]), 14, 4), m, { tint: tone(CHAR, seed, 0.2) });
  shop.put(iron, turn(new Profile([[h * 0.56, r * 0.3], [h * 0.7, r * 0.7], [h * 0.93, r * 0.98], [h, r * 1.03]]), 18, 4), m, { tint: IRON });
  for (let k = 0; k < 3; k++) shop.put(iron, hornGeo(h * 0.34, r * 0.13, -0.5, 6), at(r * 0.9, h * 0.86, 0).multiply(at(0, 0, 0, (k / 3) * Math.PI * 2 + 0.5)).multiply(m), { tint: IRON });
  coals(shop, wood, f, at(0, h, 0).multiply(m), r * 0.9, seed);
  if (tall) flames(shop, f, at(0, h + r * 0.1, 0).multiply(m), r * 0.72, tall, seed);
}

/** A rock of burnt boards, each smaller than the one under it, and fire between them */
export function emberRock(shop: ReliefShop, wood: Paint, f: Fire, x: number, foot: number, z: number, r: number, h: number, seed: number, colour = CHAR): void {
  const n = Math.max(2, Math.round(h / 0.62)), t = h / n;
  let u = x, w = z;
  for (let k = 0; k < n; k++) {
    const q = r * (1 - (0.6 * k) / n - 0.08 * hash(seed + k, 6)), loop = sawnRound(u, w, q, 0.55, seed * 7 + k, 9 + Math.floor(4 * hash(seed + k, 9))), top = foot + (k + 1) * t;
    sawnBoard(shop, wood, loop, top, t - 0.11, tone(between(colour, ASH, 0.3 + (0.5 * k) / n), seed + k, 0.2), 0.12, tone(colour, seed + k, 0.2));
    if (k + 1 < n) shop.put(f.ember, sawn(sawnRound(u, w, q * 0.66, 0.2, seed * 7 + k, 13), top + 0.14, top - 0.02));
    u += (hash(seed + k, 7) - 0.5) * r * 0.24; w += (hash(seed + k, 8) - 0.35) * r * 0.2;
  }
}

// ---- horns, thorns, chains, stakes -----------------------------------------------------------------------------------------------------

/** A horn `h` m from root to tip and `r` m thick at its root, curling `bend` of its height toward x */
export function hornGeo(h: number, r: number, bend: number, seg = 7, n = 6): Geo {
  return tube(Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return new Vector3(bend * h * t * t, h * t * (1 - 0.16 * Math.abs(bend) * t), 0); }), (t) => r * (1 - t) ** 0.8 + 0.01, seg);
}

/** A clump of thorns out of one root, about 1 m high: eight sorts of it */
const thornGeo = (sort: number): Geo => once(`thorn${sort}`, () => merge(...Array.from({ length: 3 + (sort % 2) }, (_, k) => {
  const a = (k / (3 + (sort % 2))) * Math.PI * 2 + hash(sort, 9), tall = k ? 0.42 + 0.34 * hash(sort * 5 + k, 10) : 0.92 + 0.16 * hash(sort, 11);
  return moved(hornGeo(tall, 0.1 + 0.05 * tall, k ? 0.34 : 0.18, 6, 4), at(k ? 0.08 : 0, -0.04, 0, 0, 1, 1, 1, 0, k ? -0.24 : 0).multiply(at(0, 0, 0, a)));
})));
export const thorns = (shop: ReliefShop, wood: Paint, x: number, y: number, z: number, h: number, colour: Color3, seed: number): void => shop.put(wood, thornGeo(Math.floor(hash(seed, 12) * 8)), at(x, y, z, hash(seed, 13) * 6.3, h * 0.92, h, h * 0.92), { tint: tone(colour, seed, 0.3) });

/** A burnt stump, still alight where it broke */
export function stump(shop: ReliefShop, wood: Paint, f: Fire, x: number, y: number, z: number, h: number, seed: number): void {
  const m = at(x, y, z, hash(seed, 14) * 6), r = 0.4;
  shop.put(wood, once("stump", () => turn(new Profile([[-0.1, 0.56], [0.1, 0.44], [0.55, 0.36], [1, 0.38]]), 10, 3)), at(0, 0, 0, 0, 1, h, 1).multiply(m), { tint: tone(CHAR, seed, 0.25) });
  shop.put(f.ember, once("glede", () => turn(new Profile([[0, 0.27], [0.04, 0.27]]), 10, 1)), at(0, h - 0.01, 0).multiply(m));
  for (let k = 0; k < 4; k++) shop.put(wood, once("splinter", () => hornGeo(0.5, 0.14, 0.1, 4, 2)), at(Math.cos(k * 1.7) * r * 0.78, h - 0.1, Math.sin(k * 1.7) * r * 0.78, k, 1, 0.6 + 0.9 * hash(seed + k, 15)).multiply(m), { tint: tone(CHAR, seed + k, 0.25) });
}

/** A chain from one place to another that hangs `sag` m, its links `size` m long */
export function chain(shop: ReliefShop, iron: Paint, a: Vector3, b: Vector3, sag: number, size: number, tint = IRON, m?: Matrix): void {
  const link = once("link", () => {
    const n = 8, s = 3, g: Geo = { p: [], i: [] };
    for (let k = 0; k < n; k++) { const q = (k / n) * Math.PI * 2, c = Math.cos(q), d = Math.sin(q); for (let j = 0; j < s; j++) { const e = (j / s) * Math.PI * 2 + 0.785, r = Math.cos(e) * 0.12; g.p.push(c * (0.3 + r) + Math.sign(c) * 0.2, d * (0.24 + r), Math.sin(e) * 0.12); } }
    for (let k = 0; k < n; k++) for (let j = 0; j < s; j++) { const q = k * s + j, w = k * s + ((j + 1) % s), e = ((k + 1) % n) * s; g.i.push(q, w, e + j, w, e + ((j + 1) % s), e + j); }
    return g;
  }), long = Vector3.Distance(a, b) + (2.6 * sag * sag) / Math.max(1, Vector3.Distance(a, b)), n = Math.max(2, Math.round(long / (size * 0.74))), up = new Vector3(0, 1, 0);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, p = Vector3.Lerp(a, b, t), d = b.subtract(a);
    p.y -= sag * 4 * t * (1 - t); d.y -= sag * 4 * (1 - 2 * t); d.normalize();
    const side = Vector3.Cross(up, d).normalize(), y = k % 2 ? side : Vector3.Cross(d, side), z = Vector3.Cross(d, y), l = Matrix.FromValues(d.x * size, d.y * size, d.z * size, 0, y.x * size, y.y * size, y.z * size, 0, z.x * size, z.y * size, z.z * size, 0, p.x, p.y, p.z, 1);
    shop.put(iron, link, m ? l.multiply(m) : l, { tint });
  }
}

/** A hoop lying level, `r` m across the half, of a bar `t` m thick */
export function hoopGeo(r: number, t: number, seg = 28): Geo {
  const g: Geo = { p: [], i: [] }, s = 5;
  for (let k = 0; k < seg; k++) for (let j = 0; j < s; j++) { const a = (k / seg) * Math.PI * 2, b = (j / s) * Math.PI * 2, q = r + Math.cos(b) * t; g.p.push(Math.sin(a) * q, Math.sin(b) * t, Math.cos(a) * q); }
  for (let k = 0; k < seg; k++) for (let j = 0; j < s; j++) { const a = k * s + j, b = k * s + ((j + 1) % s), c = ((k + 1) % seg) * s; g.i.push(a, c + j, b, b, c + j, c + ((j + 1) % s)); }
  return facing(g, (x, y, z) => { const l = Math.hypot(x, z) || 1; return [x - (x / l) * r, y, z - (z / l) * r]; });
}

/** A cage `h` m to its hoop and `r` m across the half on a round board, a thing with two eyes in it */
export function cage(shop: ReliefShop, wood: Paint, satin: Paint, iron: Paint, f: Fire, m: Matrix, r: number, h: number, seed: number): void {
  shop.put(wood, turn(new Profile([[-0.1, r + 0.3], [0.34, r + 0.3], [0.44, r + 0.2]]), 26, 1), m, { tint: tone(CHAR, seed, 0.1) });
  for (let k = 0; k < 14; k++) { const a = at(0, 0, 0, (k / 14) * Math.PI * 2); shop.put(iron, box(0.12, h - 0.4, 0.12), at(0, 0.42, r).multiply(a).multiply(m), { tint: IRON }); if (k % 2) shop.put(iron, tube([new Vector3(0, h, r), new Vector3(0, h + r * 0.42, r * 0.72), new Vector3(0, h + r * 0.62, 0)], () => 0.07, 5, 3), a.multiply(m), { tint: IRON }); }
  for (const v of [0.62, h * 0.55, h]) shop.put(iron, hoopGeo(r, 0.1), at(0, v, 0).multiply(m), { tint: IRON });
  shop.put(iron, hoopGeo(0.3, 0.08, 14), at(0, h + r * 0.62 + 0.3, 0, 0, 1, 1, 1, Math.PI / 2).multiply(m), { tint: IRON });
  shop.put(satin, orb(18), at(0, 1.15, -0.2, 0, r * 0.6, 0.95, r * 0.55).multiply(m), { tint: BURNT });
  for (const e of [-1, 1]) { shop.put(f.hot, orb(10), at(e * 0.36, 1.45, r * 0.36 - 0.2, 0, 0.17).multiply(m)); shop.put(satin, hornGeo(0.7, 0.14, 0.3, 6, 4), at(0, 0, 0, 0, 1, 1, 1, 0, -0.4).multiply(at(0, 0, 0, e < 0 ? Math.PI : 0)).multiply(at(e * 0.5, 1.9, -0.2)).multiply(m), { tint: BONE }); }
}

/** Two sharpened stakes and the rail they are pegged to, for one of a row of small colliders: `way` is how the row runs, `step` m from one to the next */
export function stakes(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, way: number, step: number, seed: number): void {
  const m = at(x, y, z, way), peg = once("peg", () => turn(new Profile([[-0.15, 0.19], [0.76, 0.17], [0.8, 0.165], [1, 0]]), 7, 2));
  for (const k of [0, 1]) { const h = 1.25 + 0.4 * hash(seed + k, 16); shop.put(wood, peg, at((k - 0.5) * step * 0.5, 0, 0, k, 1, h, 1, (hash(seed + k, 17) - 0.5) * 0.24, (hash(seed + k, 18) - 0.5) * 0.12).multiply(m), { tint: tone(k ? CHAR : ASH, seed + k, 0.35) }); }
  shop.put(wood, box(step + 0.08, 0.16, 0.14), at(0, 0.5 + 0.06 * hash(seed, 19), 0.2, 0, 1, 1, 1, 0, (hash(seed, 20) - 0.5) * 0.08).multiply(m), { tint: tone(CHAR, seed + 5, 0.3) });
}

// ---- skulls, towers, the idol ----------------------------------------------------------------------------------------------------------

/** A horned skull lying on its jaw, `s` m across the half of its brow, its face toward one */
export function skull(shop: ReliefShop, satin: Paint, wood: Paint, m: Matrix, s: number, seed: number, light?: Paint): void {
  const bone = tone(BONE, seed, 0.1), P = (u: number, v: number, w: number, a = 0, x = 0, z = 0): Matrix => at(-u * s, v * s, w * s, a, 1, 1, 1, x, z).multiply(m);
  shop.put(satin, orb(26), at(0, 1.02 * s, -0.25 * s, 0, s, s * 0.86, s * 1.06).multiply(m), { tint: bone });
  shop.put(satin, eased(1.12 * s, 0.86 * s, 1 * s, 0.2 * s), P(0, 0.16, 0.52), { tint: bone });
  for (const e of [-1, 1]) {
    shop.put(satin, orb(12), at(-e * 0.42 * s, 0.98 * s, 0.6 * s, 0, 0.29 * s, 0.31 * s, 0.24 * s).multiply(m), { tint: BURNT });
    if (light) shop.put(light, orb(8), at(-e * 0.42 * s, 0.98 * s, 0.8 * s, 0, 0.09 * s).multiply(m));
    shop.put(satin, orb(12), at(-e * 0.78 * s, 0.62 * s, 0.22 * s, 0, 0.3 * s, 0.24 * s, 0.4 * s).multiply(m), { tint: bone });
    shop.put(satin, moved(hornGeo(1.5 * s, 0.27 * s, 0.55, 9), at(0, 0, 0, 0, 1, 1, 1, 0, -0.95)), at(0.66 * s, 1.36 * s, -0.2 * s).multiply(at(0, 0, 0, e < 0 ? 0 : Math.PI)).multiply(m), { tint: tone(CHAR, seed, 0.2) });
  }
  standing(shop, wood, [[-0.13 * s, 0], [0.13 * s, 0], [0, 0.32 * s]], 0.05 * s, BURNT, P(0, 0.62, 1.02));
  for (let k = 0; k < 5; k++) shop.put(satin, eased(0.18 * s, 0.26 * s, 0.14 * s, 0.03 * s), P((k - 2) * 0.21, -0.02, 0.96), { tint: tone(bone, k, 0.1) });
}

/** A round tower of burnt blocks with a crown of horns and lights in its slits, `r` m across the half and `h` m to its walk. Says how high its top is */
export function hornedTower(shop: ReliefShop, wood: Paint, f: Fire, m: Matrix, r: number, h: number, seed: number, o: { roof?: number; horns?: number; tint?: Color3 } = {}): number {
  const top = roundTower(shop, wood, m, r, h, seed, { rock: burntStone }), n = o.horns ?? 5, R = r + 0.3, tall = 1.3 + r * 0.75;
  if (o.roof) cone(shop, wood, at(0, top - 0.6, 0).multiply(m), r * 0.86, o.roof, o.tint ?? CHAR, seed, 6);
  for (let k = 0; k < n; k++) shop.put(wood, hornGeo(tall, 0.2 + r * 0.09, 0.62, 8), at(0, 0, 0, 0, 1, 1, 1, 0, 0.62).multiply(at(-R, top - 0.75, 0)).multiply(at(0, 0, 0, ((k + 0.5) / n) * Math.PI * 2)).multiply(m), { tint: tone(CHAR, seed + k, 0.2) });
  for (let k = 0; k < 6; k++) {
    const v = h * (k % 2 ? 0.62 : 0.3), at1 = at(0, v, r).multiply(at(0, 0, 0, (k / 6) * Math.PI * 2 + 0.26)).multiply(m);
    shop.put(wood, eased(0.92, 1.9, 0.3, 0.08), at(0, -0.22, 0).multiply(at1), { tint: tone(CHAR, seed + k, 0.2) });
    shop.put(f.hot, box(0.42, 1.34, 0.12), at(0, 0.06, 0.12).multiply(at1));
  }
  return top;
}

/**
 * The idol: a horned thing of burnt boards sat upon its seat, hands on its knees, fire showing between the boards it is made of, a grate in its chest and the
 * furnace behind it. Some 13 m to the tips of its horns, 8 m across its foot. Where its wrists are, for the chains
 */
export function idol(shop: ReliefShop, wood: Paint, satin: Paint, iron: Paint, f: Fire, m: Matrix): Vector3[] {
  const P = (u: number, v: number, w: number) => new Vector3(-u, v, w), board = (w: number, h: number, d: number, u: number, v: number, out: number, k: number, c = 0.12): void => shop.put(wood, eased(w, h, d, c), by(m, u, v, out), { tint: tone(k % 3 === 1 ? between(CHAR, ASH, 0.5) : between(CHAR, ASH, 0.16), k, 0.16) });
  // its foot and its seat
  board(8, 0.62, 7.6, 0, 0, 0, 1); shop.put(f.ember, box(7.2, 0.16, 6.8), by(m, 0, 0.6, 0)); board(7.2, 0.6, 6.8, 0, 0.74, 0, 2);
  board(5.2, 2.5, 3.2, 0, 1.34, -1.1, 3); board(5.8, 6.6, 0.7, 0, 1.34, -2.9, 6);
  for (const e of [-1, 1]) board(0.9, 7.6, 0.95, e * 3, 1.34, -2.9, 7 + e);
  // legs, feet and their claws
  for (const e of [-1, 1]) {
    board(1.75, 1.45, 3.7, e * 1.6, 3.3, 0.5, 4); board(1.5, 2.5, 1.5, e * 1.6, 1.34, 1.6, 5); board(1.85, 0.7, 2.3, e * 1.6, 1.34, 2, 8);
    for (let k = 0; k < 3; k++) shop.put(satin, hornGeo(0.8, 0.2, 0.3, 6, 4), at(0, 0, 0, Math.PI / 2, 1, 1, 1, 1.5).multiply(by(m, e * 1.6 + (k - 1) * 0.56, 1.62, 3)), { tint: BONE });
  }
  // its body, board upon board, the fire between them
  const body: Array<[number, number]> = [[3.8, 2.4], [3.6, 2.4], [4, 2.7], [4.5, 2.9], [4.9, 3], [5, 3], [4.7, 2.8], [3.8, 2.3]];
  body.forEach(([w, d], k) => { board(w, 0.52, d, 0, 4.5 + k * 0.6, -0.5, k + 10); if (k < 7) shop.put(f.ember, box(w - 0.5, 0.12, d - 0.44), by(m, 0, 4.99 + k * 0.6, -0.5)); });
  // the grate
  const round = (r: number, n = 26): Pt[] => Array.from({ length: n }, (_, k): Pt => [Math.sin((k / n) * Math.PI * 2) * r, Math.cos((k / n) * Math.PI * 2) * r]);
  standing(shop, iron, round(1.42), 0.42, IRON, by(m, 0, 7, 1.02), { scorch: 0.05 });
  standing(shop, f.hot, round(1.12), 0.1, stain(1, 1, 1), by(m, 0, 7, 1.12), { scorch: 0.01, side: stain(1, 1, 1), lip: stain(1, 1, 1) });
  for (let k = -2; k <= 2; k++) shop.put(iron, box(0.17, Math.sqrt(1.2 ** 2 - (k * 0.42) ** 2) * 2, 0.2), by(m, k * 0.42, 7 - Math.sqrt(1.2 ** 2 - (k * 0.42) ** 2), 1.24), { tint: IRON });
  shop.put(iron, box(2.4, 0.17, 0.24), by(m, 0, 6.92, 1.24), { tint: IRON });
  // arms, from shoulder to elbow to knee
  const wrists: Vector3[] = [];
  for (const e of [-1, 1]) {
    shop.put(satin, orb(22), at(-e * 3, 8.5, -0.5, 0, 1.3).multiply(m), { tint: between(CHAR, ASH, 0.4) });
    for (let k = 0; k < 3; k++) shop.put(satin, hornGeo(1.25, 0.26, 0.2, 7), at(0, 0, 0, 0, 1, 1, 1, 0, 0.5 - 0.42 * k).multiply(by(m, e * (3.2 + 0.36 * (1 - k)), 9.35 - 0.16 * Math.abs(k - 1), -0.5, e < 0 ? Math.PI : 0)), { tint: BONE });
    shop.put(wood, tube([P(e * 3.2, 8.4, -0.5), P(e * 3.8, 7, -0.2), P(e * 3.7, 5.7, 0.4)], (t) => 0.86 - 0.16 * t, 12), m, { tint: between(CHAR, ASH, 0.2) });
    shop.put(satin, orb(14), at(-e * 3.7, 5.6, 0.45, 0, 0.76).multiply(m), { tint: between(CHAR, ASH, 0.4) });
    shop.put(wood, tube([P(e * 3.7, 5.6, 0.45), P(e * 2.9, 5.35, 1.5), P(e * 2.1, 5.25, 2.2)], (t) => 0.7 - 0.12 * t, 12), m, { tint: between(CHAR, ASH, 0.2) });
    board(1.5, 0.66, 1.5, e * 1.7, 4.76, 2, 20);
    for (let k = 0; k < 3; k++) board(0.4, 0.9, 0.5, e * 1.7 + (k - 1) * 0.48, 4.2, 2.62, 21 + k, 0.08);
    const cuff = P(e * 2.55, 5.3, 1.85);
    shop.put(iron, turn(new Profile([[-0.28, 0.8], [0.28, 0.8]]), 16, 1), at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2).multiply(at(cuff.x, cuff.y, cuff.z, e < 0 ? 0.9 : -0.9)).multiply(m), { tint: IRON });
    wrists.push(Vector3.TransformCoordinates(cuff.add(new Vector3(-e * 0.3, -0.75, 0)), m));
  }
  // its head: a jaw full of teeth, eyes under a brow, and the horns
  shop.put(wood, turn(new Profile([[9.1, 1], [9.7, 0.95]]), 16, 1), at(0, 0, -0.4).multiply(m), { tint: CHAR });
  for (const [k, [w, h, d, v]] of ([[2.5, 0.62, 2.3, 9.6], [2.9, 0.55, 2.6, 10.9], [3.1, 0.6, 2.7, 11.5], [2.7, 0.5, 2.4, 12.14]] as const).entries()) board(w, h, d, 0, v, -0.2, 30 + k * 2, 0.16);
  board(2.5, 0.72, 2, 0, 10.2, -0.35, 37);
  shop.put(f.hot, box(2.3, 0.66, 0.2), by(m, 0, 10.24, 0.6));
  for (let k = 0; k < 6; k++) { standing(shop, satin, [[-0.19, 0], [0.19, 0], [0, 0.44]], 0.18, BONE, by(m, (k - 2.5) * 0.4, 10.2, 0.92)); if (k < 5) standing(shop, satin, [[-0.17, 0], [0, -0.4], [0.17, 0]], 0.18, BONE, by(m, (k - 2) * 0.42, 10.92, 0.94)); }
  for (const e of [-1, 1]) {
    standing(shop, f.hot, [[e * 0.28, 11.2], [e * 1.16, 11.72], [e * 1.02, 11.24], [e * 0.5, 11.02]].map(([u, v]): Pt => [u, v]), 0.1, stain(1, 1, 1), by(m, 0, 0, 1.14), { scorch: 0.01, side: stain(1, 1, 1), lip: stain(1, 1, 1) });
    shop.put(wood, eased(1.5, 0.34, 0.5, 0.1), by(m, e * 0.82, 11.62, 1.16, 0, 0, e * 0.52), { tint: tone(CHAR, 3, 0) });
    shop.put(satin, tube([P(e * 1.2, 12.1, -0.2), P(e * 2.5, 12.5, -0.2), P(e * 3.5, 13.4, -0.1), P(e * 3.7, 14.6, 0.1), P(e * 3.2, 15.6, 0.3)], (t) => 0.62 * (1 - t) ** 0.7 + 0.03, 12, 16), m, { tint: BONE });
    shop.put(iron, turn(new Profile([[-0.2, 0.68], [0.2, 0.64]]), 14, 1), at(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2 - 0.25).multiply(by(m, e * 1.62, 12.24, -0.2, e < 0 ? Math.PI : 0)), { tint: IRON });
  }
  return wrists;
}
