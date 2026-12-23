// What stands on the haunted maps as they are carved: pumpkins of turned lobes with a light in them, bare trees and the star-topped ones of the campaign's
// map, headstones and railings, lanterns, a house nobody has kept straight, bats on wires, and fog of cotton wool. As what is built of boards
// (relief/joinery.ts), all of one stained wood and told its colour, in a frame of its own: y up, z toward whoever stands before it. Drawn only.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import { facing, tube } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BROWN, by, door, pane, pitched, planks, standing, strut, tone } from "./joinery";
import { arched, cone, stones } from "./masonry";
import { BURNT, sawnBoard } from "./scenery";
import { ReliefShop, between, stain } from "./veneer";

export const SLATE = stain(0.46, 0.44, 0.58), MIST = stain(0.76, 0.74, 0.86), DUSK = stain(0.3, 0.24, 0.38), SOOT = stain(0.2, 0.16, 0.25), PUMPKIN = stain(0.95, 0.5, 0.14), RUST = stain(0.8, 0.36, 0.12);
/** The blocks of a haunted wall */
export const grave = stones(SLATE, MIST);

// ---- pumpkins --------------------------------------------------------------------------------------------------------------------

/** A gourd of so many lobes, 1 m across the half: where its skin is, `a` round from its face and `b` up it (0 to pi), and how deep in a furrow (0) or out on a ridge (1) */
const skin = (ribs: number, a: number, b: number, out = 0): { x: number; y: number; z: number; ridge: number } => {
  const ridge = Math.abs(Math.cos((a * ribs) / 2)) ** 0.7, s = Math.sin(b), q = s ** 0.8 * (0.85 + 0.15 * ridge) + out * s;
  return { x: Math.sin(a) * q, y: 0.78 * (1 - Math.cos(b)) - 0.2 * Math.max(0, (b - 2.1) / 1.04) ** 2 + 0.06 * (1 - s) * (b < 1 ? 1 : 0) - out * Math.cos(b), z: Math.cos(a) * q, ridge };
};

/** A face cut in it and lit from inside: each hole a few corners round and up, laid on the skin with a dark lip round it */
function hole(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, ribs: number, corners: Pt[]): void {
  const n = corners.length, mid = corners.reduce((s, c): Pt => [s[0] + c[0] / n, s[1] + c[1] / n], [0, 0] as Pt), fine = 4;
  for (const [paint, wide, out] of [[wood, 1.32, 0.03], [lit, 1, 0.055]] as const) {
    const g: Geo = { p: [], i: [] }, put = ([a, b]: Pt): void => { const p = skin(ribs, mid[0] + (a - mid[0]) * wide, mid[1] + (b - mid[1]) * wide, out); g.p.push(p.x, p.y, p.z); };
    put(mid);
    corners.forEach((c, k) => { const d = corners[(k + 1) % n]; for (let j = 0; j < fine; j++) put([c[0] + ((d[0] - c[0]) * j) / fine, c[1] + ((d[1] - c[1]) * j) / fine]); });
    for (let k = 0; k < n * fine; k++) g.i.push(0, k + 1, ((k + 1) % (n * fine)) + 1);
    shop.put(paint, facing(g, (x, _y, z) => [x, 0, z]), m, { tint: paint === lit ? undefined : BURNT });
  }
}

/** A pumpkin of turned lobes, `r` m across the half, its face (if it has one, lit from inside) toward `way` */
export function pumpkin(shop: ReliefShop, satin: Paint, lit: Paint | null, x: number, y: number, z: number, r: number, way: number, seed: number): void {
  const ribs = 9, per = r > 1 ? 6 : 4, rows = r > 1 ? 11 : 8, n = ribs * per, m = at(x, y - r * 0.06, z, way, r, r * (0.92 + 0.2 * hash(seed, 1)), r, 0, (hash(seed, 2) - 0.5) * 0.12), g: Geo = { p: [], i: [], c: [] };
  for (let j = 0; j <= rows; j++) for (let k = 0; k < n; k++) { const p = skin(ribs, (k / n) * Math.PI * 2, (j / rows) * Math.PI), t = (0.55 + 0.5 * p.ridge) * (0.82 + 0.18 * Math.min(1, j / 4)); g.p.push(p.x, p.y, p.z); g.c!.push(t, t, t, 1); }
  for (let j = 0; j < rows; j++) for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + ((k + 1) % n); g.i.push(a, b, a + n, b, b + n, a + n); }
  shop.put(satin, facing(g, (px, py, pz) => [px, py - 0.7, pz]), m, { tint: between(PUMPKIN, RUST, hash(seed, 3) * 0.8) });
  const bend = hash(seed, 4) * 6;
  shop.put(satin, tube([new Vector3(0, 1.28, 0), new Vector3(0.03, 1.5, 0), new Vector3(Math.cos(bend) * 0.2, 1.74, Math.sin(bend) * 0.2)], (t) => 0.13 - 0.05 * t, 7), m, { tint: stain(0.36, 0.42, 0.24) });
  if (!lit) return;
  for (const s of [-1, 1]) hole(shop, satin, lit, m, ribs, [[s * 0.2, 1.62], [s * 0.62, 1.7], [s * 0.42, 2.1]]);
  hole(shop, satin, lit, m, ribs, [[-0.09, 1.45], [0.09, 1.45], [0, 1.66]]);
  // a grin with teeth, in pieces that each curve with the skin
  const grin = (a: number): [number, number] => [1.0 + 0.3 * (a / 0.8) ** 2, 1.3 + 0.18 * (a / 0.8) ** 2];
  for (let k = 0; k < 6; k++) { const a = -0.78 + k * 0.26, b = a + 0.26, [lo, up] = grin(a), [lp, uq] = grin(b), tooth = k % 2 ? 0.1 : 0; hole(shop, satin, lit, m, ribs, [[a, lo + (k % 2 ? 0 : 0.1)], [b, lp + (k % 2 ? 0 : 0.1)], [b, uq - tooth], [a, up - tooth]]); }
}

// ---- trees ------------------------------------------------------------------------------------------------------------------------

/** A tree with no leaf left on it, `h` m high: a crooked trunk, a few elbowed limbs, a claw of twigs on each */
export function bareTree(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, h: number, r: number, colour: Color3, seed: number): void {
  const twist = hash(seed, 1) * Math.PI * 2, trunk = Array.from({ length: 5 }, (_, s): Vector3 => { const t = s / 4, sway = Math.sin(t * 2.4 + seed) * t * h * 0.09; return new Vector3(x + Math.cos(twist) * sway, y - 0.15 + t * h * 0.7, z + Math.sin(twist) * sway); });
  shop.put(wood, tube(trunk, (t) => r * (t < 0.1 ? 1.75 - 5 * t : 1.25 - t * 0.85), 7), undefined, { tint: colour });
  const limbs = 4 + Math.floor(hash(seed, 2) * 2);
  for (let j = 0; j < limbs; j++) {
    const from = trunk[2 + Math.min(2, j >> 1)], yaw = twist + j * 2.3 + hash(seed, 3 + j) * 0.6, len = h * (0.24 + hash(seed, 8 + j) * 0.15), far = (a: number, up: number) => new Vector3(Math.cos(a), up, Math.sin(a)).normalize();
    const elbow = from.add(far(yaw, 0.7).scale(len * 0.55)), end = elbow.add(far(yaw + 0.5, 1.5).scale(len * 0.5)), twig = elbow.add(far(yaw - 0.8, 0.9).scale(len * 0.42));
    shop.put(wood, tube([from, elbow, end], (t) => r * (0.58 - t * 0.44), 6), undefined, { tint: colour });
    shop.put(wood, tube([elbow, twig], (t) => r * (0.32 - t * 0.24), 5), undefined, { tint: colour });
  }
}

/** The campaign map's own haunted tree: stars sawn from board, one over another on a bare stem, `h` m high */
export function starTree(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, h: number, colour: Color3, seed: number, ways = 5): void {
  shop.put(wood, turn(new Profile([[-0.15, h * 0.045], [h * 0.97, h * 0.018]]), 8, 1), at(x, y, z, 0), { tint: between(BURNT, colour, 0.4) });
  const tiers = 3;
  for (let k = 0; k < tiers; k++) {
    const r = h * (0.34 - 0.085 * k), up = y + h * (0.46 + 0.25 * k), a0 = hash(seed + k, 1) * 6, star = Array.from({ length: ways * 2 }, (_, j): Pt => { const a = a0 + (j / (ways * 2)) * Math.PI * 2, q = r * (j % 2 ? 0.4 : 0.9 + 0.2 * hash(seed + j, 2)); return [Math.cos(a) * q, Math.sin(a) * q]; });
    sawnBoard(shop, wood, star, 0, h * 0.045, tone(colour, seed + k, 0.3), 0.06, between(BURNT, colour, 0.5), at(x, up, z, 0, 1, 1, 1, (hash(seed + k, 3) - 0.5) * 0.24, (hash(seed + k, 4) - 0.5) * 0.24));
  }
}

/** A thicket of briars over a heap of dead leaf, as far as `hx` and `hz` m either way: canes as thick as an arm that arch out of it and in again, thorns all along them, a bud alight here and there */
export function briars(shop: ReliefShop, satin: Paint, bud: Paint, foot: (x: number, z: number) => number, x: number, z: number, hx: number, hz: number, seed: number, canes = 44): void {
  const some = (k: number, j: number, r: number): Pt => [x + (hash(seed + k, j) - 0.5) * 2 * (hx - r), z + (hash(seed + k, j + 1) - 0.5) * 2 * (hz - r)];
  for (let k = 0; k < hx * hz * 0.6; k++) { const r = 1.1 + 0.8 * hash(seed + k, 1), [a, b] = some(k, 2, r); shop.put(satin, ballGeo(r, 14), at(a, foot(a, b), b, k, 1, 0.5 + 0.4 * hash(seed + k, 4), 1), { tint: tone(between(SOOT, stain(0.25, 0.29, 0.28), hash(seed + k, 5)), k, 0.2) }); }
  for (let k = 0; k < canes; k++) {
    const s = k + 40, [a, b] = some(s, 6, 0.4), [c, d] = some(s, 8, 0.4), long = Math.hypot(c - a, d - b), up = 1.3 + 0.28 * long + 1.3 * hash(seed + s, 10), side = (hash(seed + s, 11) - 0.5) * 2.4, n = 9, r = 0.11 + 0.08 * hash(seed + s, 12), dark = tone(between(SOOT, stain(0.4, 0.2, 0.3), hash(seed + s, 13)), s, 0.2);
    const run = Array.from({ length: n }, (_, j): Vector3 => { const t = j / (n - 1), bow = Math.sin(t * Math.PI), u = a + (c - a) * t - ((d - b) / (long + 0.1)) * side * bow, w = b + (d - b) * t + ((c - a) / (long + 0.1)) * side * bow; return new Vector3(u, foot(u, w) - 0.2 + up * bow ** 0.8, w); });
    shop.put(satin, tube(run, (t) => r * (1.2 - 0.6 * t), 6), undefined, { tint: dark });
    for (let j = 1; j < n - 1; j++) for (const e of [0, 0.5]) { const p = run[j].scale(1 - e).add(run[j + 1].scale(e)), g = s * 9 + j * 2 + e * 2; shop.put(satin, turn(new Profile([[0, r * 0.62], [r * 2.6, 0]]), 5, 1), at(p.x, p.y, p.z, hash(seed + g, 14) * 6.3, 1, 1, 1, 0.5 + 1.3 * hash(seed + g, 15)), { tint: dark }); }
    if (k % 4 === 0) shop.put(bud, ballGeo(0.13 + 0.05 * hash(seed + s, 16), 8), at(run[4].x, run[4].y + r + 0.06, run[4].z));
  }
}

// ---- graves ------------------------------------------------------------------------------------------------------------------------

const CROSS: Pt[] = [[-0.13, 0], [0.13, 0], [0.13, 0.86], [0.46, 0.86], [0.46, 1.12], [0.13, 1.12], [0.13, 1.5], [-0.13, 1.5], [-0.13, 1.12], [-0.46, 1.12], [-0.46, 0.86], [-0.13, 0.86]];
/** A headstone about `s` times a man's waist high, leaning as the ground has let it: round-headed, a cross, or broken */
export function headstone(shop: ReliefShop, wood: Paint, m: Matrix, s: number, seed: number): void {
  const kind = Math.floor(hash(seed, 1) * 3.6), colour = grave(seed), up = at(0, 0, 0, (hash(seed, 2) - 0.5) * 0.3, s, s, s, (hash(seed, 3) - 0.5) * 0.2, (hash(seed, 4) - 0.5) * 0.16).multiply(m);
  standing(shop, wood, kind === 1 ? CROSS : kind === 3 ? [[-0.45, 0], [0.45, 0], [0.45, 0.62], [0.2, 0.86], [0, 0.72], [-0.2, 1.0], [-0.45, 0.94]] : arched(kind ? 0.8 : 0.95, kind ? 1.3 : 1.12), 0.24, colour, by(up, 0, -0.1, 0.12), { scorch: 0.045, back: true });
  if (kind !== 1) { shop.put(wood, box(0.42, 0.06, 0.05), by(up, 0, 0.7, 0.12), { tint: BURNT }); shop.put(wood, box(0.06, 0.32, 0.05), by(up, 0, 0.5, 0.12), { tint: BURNT }); }
  shop.put(wood, box(1.15 * s, 0.24, 0.5 * s), at(0, -0.12, 0, 0.05).multiply(m), { tint: tone(colour, seed + 9) });
}

/** Iron railings from post to post, each where [x, how high its foot is, z]: a run breaks where two posts stand farther apart than `most` m */
export function railings(shop: ReliefShop, wood: Paint, posts: Array<[number, number, number]>, high = 1.45, most = 1.6): void {
  posts.forEach(([x, y, z], k) => {
    shop.put(wood, turn(new Profile([[-0.3, 0.13], [high, 0.11], [high + 0.02, 0.19], [high + 0.12, 0.19], [high + 0.4, 0.01]]), 8, 1), at(x, y, z), { tint: SOOT });
    const to = posts[k + 1];
    if (!to || Math.hypot(to[0] - x, to[2] - z) > most) return;
    const I = at(0, 0, 0), a = (t: number, up: number): [number, number, number] => [-(x + (to[0] - x) * t), y + (to[1] - y) * t + up, z + (to[2] - z) * t];
    for (const up of [0.32, high * 0.84]) strut(shop, wood, I, a(0, up), a(1, up), 0.09, SOOT);
    for (const t of [0.33, 0.67]) { const [px, py, pz] = a(t, 0); shop.put(wood, turn(new Profile([[0.12, 0.045], [high * 0.98, 0.045], [high, 0.08], [high + 0.2, 0]]), 6, 1), at(-px, py, pz), { tint: SOOT }); }
  });
}

/** A stone chest with its lid pushed askew */
export function tomb(shop: ReliefShop, wood: Paint, m: Matrix, long: number, wide: number, seed: number): void {
  shop.put(wood, box(long + 0.4, 0.4, wide + 0.4), at(0, -0.2, 0).multiply(m), { tint: grave(seed) });
  shop.put(wood, box(long, 1.05, wide), at(0, 0.18, 0).multiply(m), { tint: grave(seed + 1) });
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) shop.put(wood, box(0.16, 0.86, 0.1), at((k - 1.5) * long * 0.28, 0.24, s * (wide / 2 + 0.03)).multiply(m), { tint: grave(seed + 3 + k) });
  shop.put(wood, box(long * 0.8, 0.05, wide * 0.7), at(0, 1.22, 0).multiply(m), { tint: BURNT });
  shop.put(wood, box(long + 0.3, 0.24, wide + 0.25), at(long * 0.1, 1.24, wide * 0.18, 0.16, 1, 1, 1, 0.05).multiply(m), { tint: grave(seed + 8) });
  shop.put(wood, box(long * 0.5, 0.1, 0.18), at(long * 0.1, 1.48, wide * 0.18, 0.16).multiply(m), { tint: MIST });
  shop.put(wood, box(0.18, 0.1, wide * 0.7), at(long * 0.22, 1.48, wide * 0.18, 0.16).multiply(m), { tint: MIST });
}

/** A column that has lost its head: drums a little out of true, the last one fallen at its foot */
export function brokenColumn(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  const n = 5, t = h / n;
  shop.put(wood, box(r * 2, 0.7, r * 2), at(x, y - 0.3, z, 0.3), { tint: grave(seed) });
  const drum = (m: Matrix, k: number, cut = 0): void => { const g = turn(new Profile([[0, r * 0.74], [0.08, r * 0.8], [t - 0.1, r * 0.8], [t - 0.02, r * 0.74]]), 20, 1); if (cut) for (let q = 1; q < g.p.length; q += 3) if (g.p[q] > t * 0.5) g.p[q] -= (g.p[q - 1] / r + 1) * cut; shop.put(wood, g, m, { tint: grave(seed + k + 2) }); };
  for (let k = 0; k < n; k++) drum(at(x + (hash(seed + k, 5) - 0.5) * 0.2, y + 0.4 + k * t, z + (hash(seed + k, 6) - 0.5) * 0.2, k), k, k === n - 1 ? 0.35 : 0);
}

// ---- lights ------------------------------------------------------------------------------------------------------------------------

/** A lantern hung from the arm of a crooked post */
export function lanternPost(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, h = 3): void {
  strut(shop, wood, m, [0, -0.3, 0], [0.12, h, 0], 0.2, SOOT);
  strut(shop, wood, m, [0.12, h - 0.1, 0], [0.95, h + 0.12, 0], 0.14, SOOT);
  strut(shop, wood, m, [0.1, h - 0.75, 0], [0.62, h, 0], 0.1, SOOT);
  strut(shop, wood, m, [0.85, h + 0.1, 0], [0.85, h - 0.4, 0], 0.05, BURNT);
  shop.put(lit, turn(new Profile([[0, 0.17], [0.5, 0.2]]), 6, 1), by(m, 0.85, h - 1.04, 0));
  for (const [up, q] of [[h - 1.12, 0.25], [h - 0.54, 0.29]] as const) shop.put(wood, turn(new Profile([[0, q], [0.08, q]]), 6, 1), by(m, 0.85, up, 0), { tint: SOOT });
  shop.put(wood, turn(new Profile([[0, 0.29], [0.24, 0.03]]), 6, 1), by(m, 0.85, h - 0.46, 0), { tint: SOOT });
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; strut(shop, wood, m, [0.85 + Math.cos(a) * 0.22, h - 1.08, Math.sin(a) * 0.22], [0.85 + Math.cos(a) * 0.25, h - 0.5, Math.sin(a) * 0.25], 0.05, SOOT); }
}

/** Candles stood together on a stone, burning */
export function candles(shop: ReliefShop, satin: Paint, lit: Paint, x: number, y: number, z: number, n: number, seed: number): void {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + seed, q = k ? 0.34 : 0, h = 0.35 + 0.6 * hash(seed + k, 1), r = 0.13 + 0.06 * hash(seed + k, 2), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q;
    shop.put(satin, turn(new Profile([[-0.05, r * 1.25], [0.06, r], [h, r * 0.95], [h + 0.04, r * 0.7]]), 10, 1), at(px, y, pz), { tint: stain(0.95, 0.89, 0.74) });
    shop.put(lit, turn(new Profile([[0, 0.02], [0.08, 0.075], [0.3, 0]]), 7, 2), at(px, y + h + 0.05, pz));
  }
}

// ---- what looks on ----------------------------------------------------------------------------------------------------------------

/** A house nobody has kept straight: its upper storey leaning out over the lower, a turret on its corner, lights in some of its windows */
export function crookedHouse(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, seed: number): void {
  const wall = stain(0.5, 0.42, 0.55), roof = stain(0.27, 0.2, 0.36), frame = SOOT, lean = at(0, 3.3, 0, 0, 1, 1, 1, 0.02, 0.055).multiply(m);
  shop.put(wood, box(6.2, 0.9, 5.4), at(0, -0.7, 0).multiply(m), { tint: grave(seed) });
  planks(shop, wood, m, 5.6, 3.4, 4.8, wall, seed, 0.7);
  planks(shop, wood, lean, 6.6, 3, 5.6, tone(wall, 3).scale(0.85), seed + 1, 0.7);
  for (const s of [-1, 1]) for (const d of [-1, 1]) { strut(shop, wood, m, [s * 2.7, 0, d * 2.35], [s * 2.7, 3.3, d * 2.35], 0.3, frame); strut(shop, wood, lean, [s * 3.25, 0, d * 2.78], [s * 3.25, 3, d * 2.78], 0.28, frame); }
  const top = at(0, 3, 0).multiply(lean);
  pitched(shop, wood, top, 6.6, 5.6, 5.2, 0.6, roof, seed, 7, BURNT);
  for (const s of [1, -1]) {
    const f = at(0, 0, 0, s < 0 ? Math.PI : 0).multiply(top);
    standing(shop, wood, [[-3.3, 0], [3.3, 0], [0, 5.2]], 0.2, tone(wall, 5).scale(0.8), by(f, 0, 0, 2.82));
    standing(shop, lit, arched(0.9, 1.5), 0.05, stain(1, 1, 1), by(f, 0, 1.4, 2.9), { scorch: 0.02, side: stain(1, 1, 1), lip: stain(1, 1, 1) });
    for (const u of [-0.55, 0.55]) strut(shop, wood, f, [u, 1.3, 2.9], [u, 2.8, 2.9], 0.14, frame);
    for (const v of [1.3, 2.1]) strut(shop, wood, f, [-0.55, v, 2.93], [0.55, v, 2.93], 0.1, frame);
  }
  for (const [u, q] of [[-1.9, 1], [1.9, 0]] as const) pane(shop, wood, lit, lean, u, 0.9, 2.84, 1, 1.3, frame, !!q);
  pane(shop, wood, lit, m, 1.6, 1.1, 2.42, 1, 1.2, frame, true);
  door(shop, wood, m, -0.9, 0, 2.44, 1.2, 2.3, BURNT, frame);
  for (let k = 0; k < 3; k++) shop.put(wood, box(1.9 + k * 0.3, 0.2, 0.5), by(m, -0.9, -0.22 - k * 0.2, 2.75 + k * 0.4, 0.06 * k), { tint: tone(BROWN, k + seed) });
  // the turret, and a chimney that has begun to lean the other way
  const tower = by(m, 3.2, 0, 1.9, 0, 0, -0.03);
  for (let k = 0; k < 11; k++) shop.put(wood, turn(new Profile([[k * 0.86, 1.28], [k * 0.86 + 0.8, 1.28]]), 10, 1), at(0, 0, 0, (hash(seed + k, 7) - 0.5) * 0.12).multiply(tower), { tint: tone(wall, seed + k + 20, 0.3) });
  cone(shop, wood, at(0, 9.46, 0).multiply(tower), 1.75, 5.6, roof, seed, 7);
  for (const [a, v] of [[0, 6.9], [0.9, 6.9], [-0.9, 6.9], [0.2, 3]]) { const f = at(0, 0, 0, a).multiply(tower); standing(shop, lit, arched(0.6, 1.3), 0.05, stain(1, 1, 1), by(f, 0, v, 1.3), { scorch: 0.02, side: stain(1, 1, 1), lip: stain(1, 1, 1) }); shop.put(wood, box(0.08, 1.2, 0.08), by(f, 0, v, 1.33), { tint: frame }); }
  for (let k = 0; k < 6; k++) shop.put(wood, box(0.95, 0.62, 0.95), by(lean, -2.2 + k * 0.05, 3.8 + k * 0.66, -0.8, (hash(seed + k, 8) - 0.5) * 0.3), { tint: grave(seed + k + 30) });
}

/** Bats cut from board, each on a wire of its own that sways out from where it is stuck in the ground: [x, z, how high, how wide, which way] */
export function bats(shop: ReliefShop, wood: Paint, foot: (x: number, z: number) => number, places: Array<readonly [number, number, number, number, number]>): void {
  const half: Pt[] = [[0, 0.16], [0.07, 0.3], [0.13, 0.18], [0.3, 0.3], [0.62, 0.42], [1, 0.16], [0.8, 0.12], [0.66, -0.08], [0.52, 0.04], [0.36, -0.14], [0.22, 0], [0.1, -0.16], [0, -0.3]], wings = [...half.map(([u, v]): Pt => [-u, v]), ...half.slice(1, -1).reverse()].reverse();
  for (const [x, z, h, wide, way] of places) {
    const y = foot(x, z), m = at(x, y + h, z, way), I = at(0, 0, 0);
    standing(shop, wood, wings.map(([u, v]): Pt => [u * wide * 0.5, v * wide * 0.5]), 0.12, SOOT, by(m, 0, 0, 0.06, 0, -0.5), { scorch: 0.02, back: true });
    strut(shop, wood, I, [-(x + 0.4), y - 0.2, z - 0.3], [-x, y + h, z], 0.05, BURNT);
  }
}

/** Fog of cotton wool heaped in a hollow: each heap where, how high its middle, how far across */
export function fog(shop: ReliefShop, wool: Paint, heaps: Array<readonly [number, number, number, number]>, seed = 1): void {
  heaps.forEach(([x, y, z, r], k) => shop.put(wool, ballGeo(r, 12), at(x, y, z, hash(seed + k, 1) * 6, 1, 0.5 + 0.16 * hash(seed + k, 2), 1.15)));
}

/** The light a lamp throws on the ground about it: how much brighter each of its colours is there. For the vertices of a lawn or a board (`Geo.c`) */
export interface Pool { x: number; z: number; r: number; colour: readonly [number, number, number] }
export function pools(lamps: Pool[], x: number, z: number): [number, number, number] {
  const c: [number, number, number] = [1, 1, 1];
  for (const p of lamps) { const d = Math.hypot(x - p.x, z - p.z) / p.r; if (d < 1) { const t = (1 - d * d) ** 2; for (const k of [0, 1, 2] as const) c[k] += p.colour[k] * t; } }
  return c;
}

export const FACE_ON = 180 * DEG;
