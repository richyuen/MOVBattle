// Tribal Sandbox as the campaign's map would have it: a wide dry plain late in the day, gold grass, olive where the damp has lasted. The beasts' paths run in from
// every side to a waterhole that has dried to cracked clay. One leads to a ring of great stones, three to a gate, open toward the plain; one to a rock that has
// stood balanced on its stalk longer than anyone remembers, a thorn tree on its cap. Heaps of red-brown rock stand round about, umbrella thorns and termites' towers
// between them, giraffes by the flat-topped one; over the water behind rises a mountain with snow on it.
// Layout (kept): every collider comes from map/tabs/tribal_sandbox.ts (its plan spread 1.45 times): the pillar, the outcrop, the heap, the five rocks of each of
// four horseshoes, the cliffs round the rim, the ring of trees. Only the ground's height is this look's own (relief/land/tribal_sandbox.ts).
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import { Profile, WORKSHOP_DAY, at, ballGeo, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { by, slab, standing, strata, strut, tone } from "../joinery";
import { Lay, ease, melt, noise } from "../lay";
import { GRID, LEVEL, RING, land, oval } from "../land/tribal_sandbox";
import { BURNT, boardRock, sawnBoard, sawnRound } from "../scenery";
import { GRAIN, SPAN, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { BONE, CLAY, HAND, OCHRE, SOOT, TEAL, bedded, bone, canoe, feather, skull, soffit, whittled } from "../tribes";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** The lamp of a late afternoon, from the left: the thorns' flat shades lie long over the grass */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.87, 0.66), lampPower: 1.52, fill: rgb(0.88, 0.93, 1.08), fillPower: 0.68, sun: { up: 36, turn: 150 }, flowers: 0.3 };
const SAND = { stain: stain(0.93, 0.83, 0.62), cut: cut(-0.35, 1.15, [0, 0], 70) }, BARE = { stain: stain(0.8, 0.59, 0.4), cut: cut(0.25, 1.2, [0, 0], 80) }, PAN = { stain: stain(0.95, 0.87, 0.72), cut: cut(0.9, 1, [0, 0], 60) };

/** What the plain's rocks are sawn from, bed on bed */
const RUST: readonly Color3[] = [stain(0.62, 0.43, 0.36), stain(0.82, 0.56, 0.41), stain(0.93, 0.77, 0.59), stain(0.74, 0.47, 0.35), stain(0.88, 0.64, 0.46), stain(0.79, 0.56, 0.46), stain(0.67, 0.45, 0.39), stain(0.95, 0.81, 0.64)], ROCK = { dark: RUST[0], pale: RUST[4], beds: RUST };
/** What its boulders are whittled from; the stones of the ring have come from farther off */
const KOPJE = RUST.map((c) => between(c, stain(0.9, 0.63, 0.46), 0.6)), GREY: readonly Color3[] = [stain(0.75, 0.7, 0.65), stain(0.8, 0.75, 0.69), stain(0.71, 0.66, 0.62), stain(0.83, 0.78, 0.71)];
const THORN = [stain(0.44, 0.58, 0.22), stain(0.57, 0.68, 0.27), stain(0.34, 0.52, 0.25), stain(0.68, 0.7, 0.29)], BARK = stain(0.5, 0.36, 0.26), SPURGE = stain(0.55, 0.66, 0.42), TERMITE = stain(0.7, 0.47, 0.33), SNOW = stain(0.97, 0.98, 1);

/** Beds of rock, m up from its foot, by threes to a cliff; how far in from the foot each begins, and how high the rock must stand for it to be there */
const TOPS = [0.9, 1.8, 2.7, 3.6, 4.5, 5.4, 6.3, 7.2], IN = [0, 0.14, 0.28, 1.2, 1.35, 1.5, 2.4, 2.55], UP = [0.2, 0.5, 0.8, 3.1, 3.4, 3.7, 5.8, 6.1];

interface Spot { x: number; z: number; r: number }

// ---- what grows on a plain, and what builds on it ------------------------------------------------------------------------------------------

const CROWN = turn(new Profile([[0, 0.45], [0.1, 0.88], [0.32, 1], [0.64, 0.92], [0.9, 0.62], [1, 0.25]]), 15, 1), BALL = ballGeo(1, 10);
const V = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

/** An umbrella thorn: a short stem that forks at once, and a crown as flat as a table, `r` m across the half, its underside `stem` m up */
function thorn(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, stem: number, seed: number): void {
  const m = at(x, y, z, hash(seed, 1) * 6.3), q = 0.09 + r * 0.05, fork = stem * (0.34 + 0.16 * hash(seed, 2)), bend = (hash(seed, 3) - 0.5) * 0.5, bark = tone(BARK, seed, 0.3), leaf = THORN[Math.floor(hash(seed, 6) * THORN.length)];
  shop.put(satin, tube([V(0, -0.5, 0), V(bend * 0.6, fork * 0.5, 0), V(bend, fork, 0)], (t) => q * (1.4 - 0.45 * t), 7), m, { tint: bark });
  for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.28 + hash(seed + k, 4), w = r * (0.5 + 0.22 * hash(seed + k, 5)), c = Math.cos(a) * w, s = Math.sin(a) * w; shop.put(satin, tube([V(bend, fork - 0.06, 0), V(bend + c * 0.4, fork + (stem - fork) * 0.6, s * 0.4), V(bend + c, stem + r * 0.08, s)], (t) => q * (0.74 - 0.42 * t), 5), m, { tint: bark }); }
  for (const [u, w, v, s] of [[0, 0, 0.05, 0.86], [0.5, 0.24, 0.17, 0.58], [-0.46, -0.32, -0.05, 0.54]] as const) shop.put(satin, CROWN, at(bend + u * r, stem + v * r, w * r, 0, s * r, 0.3 * r, s * r, 0.05, 0.04).multiply(m), { tint: between(leaf, THORN[(seed >>> 0) % 4], 0.25 + v) });
}

/** A baobab, `r` m across the half of its stem and `h` high to where that ends: arms like roots, and little on them */
function baobab(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  const m = at(x, y, z, seed), skin = stain(0.76, 0.61, 0.52);
  shop.put(satin, turn(new Profile([[-0.6, r * 1.18], [h * 0.05, r * 1.04], [h * 0.3, r * 0.97], [h * 0.66, r * 0.86], [h * 0.88, r * 0.62], [h, r * 0.24]]), 18, 3), m, { tint: skin });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.28 + 0.4 * hash(seed + k, 1), c = Math.cos(a), s = Math.sin(a), w = r * (1.35 + 0.7 * hash(seed + k, 2)), up = h * (1.12 + 0.22 * hash(seed + k, 3));
    // (a fold of its skin under every arm)
    shop.put(satin, tube([V(c * r * 1.04, -0.4, s * r * 1.04), V(c * r * 0.87, h * 0.4, s * r * 0.87), V(c * r * 0.62, h * 0.86, s * r * 0.62)], () => r * 0.2, 6, 2), m, { tint: skin });
    shop.put(satin, tube([V(c * r * 0.3, h * 0.84, s * r * 0.3), V(c * r * 0.95, h * 0.98, s * r * 0.95), V(c * w, up, s * w)], (t) => r * (0.26 - 0.19 * t), 6, 2), m, { tint: skin });
    for (const [q, far, rise] of [[0.5, 0.5, 0.4], [-0.6, 0.42, 0.62]] as const) { const b = a + q, e = V(c * w * 0.72 + Math.cos(b) * r * far, up * 0.95 + r * rise, s * w * 0.72 + Math.sin(b) * r * far); shop.put(satin, tube([V(c * w * 0.72, up * 0.965, s * w * 0.72), e], (t) => r * (0.09 - 0.05 * t), 5), m, { tint: skin }); shop.put(satin, CROWN, at(e.x, e.y - 0.1, e.z, 0, r * 0.4, r * 0.26, r * 0.4).multiply(m), { tint: THORN[(k + (q > 0 ? 1 : 0)) % 4] }); }
    shop.put(satin, CROWN, at(c * w, up - 0.12, s * w, 0, r * 0.52, r * 0.32, r * 0.52).multiply(m), { tint: THORN[k % 3] });
  }
}

/** A termites' tower, `r` m across the half and `h` high, lesser ones leaning on it */
function tower(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  const m = at(x, y, z, hash(seed, 1) * 6.3, 1, 1, 1, 0.05, 0.04);
  for (let k = 0; k < 6; k++) {
    const a = k * 2.4 + seed, off = k ? r * (0.4 + 0.12 * (k % 3)) : 0, q = k ? r * (0.5 - 0.04 * k) : r * 0.74, up = k ? h * (0.84 - 0.11 * k) * (0.85 + 0.3 * hash(seed + k, 2)) : h, lean = k ? 0.09 : 0;
    shop.put(wood, turn(new Profile([[-0.5, q * 1.4], [up * 0.1, q * 1.16], [up * 0.3, q * 0.82], [up * 0.52, q * 0.76], [up * 0.74, q * 0.5], [up * 0.93, q * 0.34], [up, q * 0.12]]), 8, 2), at(Math.cos(a) * off, 0, Math.sin(a) * off, k, 1, 1, 1, Math.sin(a) * lean, -Math.cos(a) * lean).multiply(m), { tint: tone(TERMITE, seed + k, 0.3) });
  }
}

/** A tree spurge: green arms standing up all round its stem, as the arms of a candlestick do; `h` m high */
function spurge(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, seed: number): void {
  const m = at(x, y, z, hash(seed, 1) * 6.3), tint = tone(SPURGE, seed, 0.25), round = (q: number) => (t: number): number => q * Math.min(1, (1 - t) * 8 + 0.12);
  shop.put(satin, tube([V(0, -0.4, 0), V(0, h * 0.4, 0), V(0.03, h, 0)], round(0.15), 7, 4), m, { tint });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + 0.4 * hash(seed + k, 2), o = 0.4 + 0.16 * hash(seed + k, 3), v = h * (0.24 + 0.07 * (k % 3)), c = Math.cos(a) * o, s = Math.sin(a) * o; shop.put(satin, tube([V(0, v, 0), V(c * 0.75, v + 0.05, s * 0.75), V(c, v + 0.35, s), V(c * 1.04, h * (0.78 + 0.2 * hash(seed + k, 4)), s * 1.04)], round(0.115), 6, 3), m, { tint }); }
}

/** A thorn bush, `r` m across the half */
function bush(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, seed: number): void {
  for (let k = 0; k < 4; k++) { const a = k * 2.1 + seed, off = k ? r * 0.5 : 0, q = r * (k ? 0.6 : 0.8); shop.put(satin, BALL, at(x + Math.cos(a) * off, y + q * 0.6 + (k ? 0 : r * 0.25), z + Math.sin(a) * off, k, q, q * 0.8, q), { tint: tone(THORN[(k + seed) % 4], seed + k, 0.2) }); }
}

// ---- the beasts, sawn from boards ----------------------------------------------------------------------------------------------------------

interface Beast { body: Pt[]; legs: Pt[][]; marks: Pt[][]; thick: number; tint: Color3; ink: Color3 }

const patch = (u: number, v: number, r: number, k: number): Pt[] => Array.from({ length: 6 }, (_, j): Pt => { const a = (j / 6) * 6.28 + k, q = r * (0.8 + 0.4 * hash(k * 7 + j, 9)); return [u + Math.cos(a) * q, v + Math.sin(a) * q]; });
const GIRAFFE: Beast = {
  body: [[-0.95, 2.3], [0.9, 2.15], [1.12, 2.55], [1.02, 2.95], [0.3, 3.2], [-0.45, 3.42], [-0.96, 4.05], [-1.3, 4.82], [-1.24, 5.18], [-1.4, 5.32], [-1.6, 5.16], [-2.04, 4.84], [-2.1, 4.62], [-1.9, 4.54], [-1.62, 4.62], [-1.5, 4.4], [-1.38, 3.6], [-1.18, 2.9]],
  legs: [[[-1, 0], [-0.76, 0], [-0.72, 1.15], [-0.56, 2.55], [-1.06, 2.65], [-0.94, 1.2]], [[0.7, 0], [0.94, 0], [0.9, 1.05], [1.12, 2.4], [0.58, 2.5], [0.76, 1.1]]],
  marks: ([[-0.55, 2.72, 0.24], [0, 2.68, 0.27], [0.55, 2.58, 0.25], [0.28, 3, 0.17], [-0.24, 3.1, 0.2], [0.86, 2.7, 0.15], [-0.86, 3.12, 0.19], [-0.84, 3.58, 0.16], [-1.14, 3.76, 0.13], [-1.16, 4.2, 0.13], [-1.38, 4.5, 0.1], [-0.6, 3.36, 0.11]] as const).map(([u, v, r], k) => patch(u, v, r, k)),
  thick: 0.5, tint: stain(0.97, 0.79, 0.46), ink: stain(0.7, 0.39, 0.19),
};
const ZEBRA: Beast = {
  body: [[-0.72, 0.78], [0.62, 0.8], [0.86, 1.05], [0.8, 1.34], [0.5, 1.42], [-0.35, 1.36], [-0.7, 1.56], [-0.94, 1.9], [-1.06, 2.04], [-1.12, 1.86], [-1.44, 1.5], [-1.42, 1.34], [-1.24, 1.32], [-1.04, 1.44], [-0.94, 1.14]],
  legs: [[[-0.8, 0], [-0.62, 0], [-0.6, 0.55], [-0.46, 1], [-0.86, 1.05], [-0.74, 0.55]], [[0.5, 0], [0.68, 0], [0.7, 0.5], [0.82, 1], [0.42, 1.05], [0.56, 0.55]]],
  marks: [...[-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.64].map((u): Pt[] => [[u - 0.04, 0.84], [u + 0.05, 0.84], [u + 0.1, 1.33], [u - 0.01, 1.33]]), [[-0.98, 1.34], [-0.72, 1.44], [-0.76, 1.52], [-1.02, 1.42]], [[-1.04, 1.56], [-0.8, 1.66], [-0.86, 1.74], [-1.06, 1.64]], [[-1.44, 1.36], [-1.32, 1.34], [-1.36, 1.54], [-1.43, 1.5]]],
  thick: 0.44, tint: stain(0.96, 0.92, 0.84), ink: stain(0.22, 0.17, 0.16),
};

/** A beast standing side on, its head toward the frame's -u, `s` times its size: a thick board, a pair of legs on either side of it, and its marks let into both faces */
function sawnBeast(shop: ReliefShop, wood: Paint, m: Matrix, s: number, b: Beast): void {
  const lay = (l: Pt[], thick: number, tint: Color3, frame: Matrix, out: number, scorch = 0.035): void => standing(shop, wood, l.map(([u, v]): Pt => [u * s, v * s]), thick * s, tint, by(frame, 0, 0, out * s), { scorch: scorch * s, back: true }), h = b.thick / 2, other = by(m, 0, 0, 0, Math.PI), turned = (l: Pt[]): Pt[] => l.map(([u, v]): Pt => [-u, v]);
  lay(b.body, b.thick, b.tint, m, h);
  for (const l of b.marks) { lay(l, 0.05, b.ink, m, h + 0.02, 0.015); lay(turned(l), 0.05, b.ink, other, h + 0.02, 0.015); }
  b.legs.forEach((l, k) => { for (const q of [-1, 1]) lay(l.map(([u, v]): Pt => [u + (1 - v / 2.6) * 0.16 * q * (k ? -1 : 1), v]), 0.17, tone(b.tint, k + q, 0.14), m, q * (h + 0.02) + 0.085); });
  const [eu, ev] = b === GIRAFFE ? [-1.66, 4.92] : [-1.14, 1.68];
  for (const [f, q] of [[m, 1], [other, -1]] as const) lay(patch(eu * q, ev, 0.05, 1), 0.05, SOOT, f, h + 0.02, 0.01);
  if (b === GIRAFFE) for (const q of [-1, 1]) shop.put(wood, tube([V(1.32 * s, 5.2 * s, q * 0.12 * s), V(1.26 * s, 5.56 * s, q * 0.15 * s)], () => 0.05 * s, 6), m, { tint: b.ink });
}

/** A lion lying with its head up, its face and its forepaws out of the frame toward one, its body behind; `s` times its size */
function lion(shop: ReliefShop, wood: Paint, m: Matrix, s: number): void {
  const coat = stain(0.94, 0.71, 0.38), mane = stain(0.55, 0.3, 0.16), pale = stain(0.98, 0.88, 0.68), long = by(m, 0, 0, 0, -Math.PI / 2);
  const lay = (l: Pt[], thick: number, tint: Color3, out: number, f = m): void => standing(shop, wood, l.map(([u, v]): Pt => [u * s, v * s]), thick * s, tint, by(f, 0, 0, out * s), { scorch: 0.03 * s, back: true });
  const ring = (v: number, r: number, wild: number, n: number): Pt[] => Array.from({ length: n }, (_, k): Pt => { const a = (k / n) * 6.28, q = r * (1 - (k % 2) * wild); return [Math.cos(a) * q, v + Math.sin(a) * q]; });
  lay([[0.1, -0.1], [2.3, -0.1], [2.5, 0.3], [2.34, 0.72], [1.8, 0.9], [1, 0.8], [0.5, 0.94], [0.1, 0.9]], 0.78, coat, 0.39, long);
  for (const q of [-1, 1]) {
    lay([[1.4, -0.1], [2.34, -0.1], [2.46, 0.34], [2.16, 0.68], [1.7, 0.62], [1.45, 0.3]], 0.16, tone(coat, 3 + q, 0.12), q * 0.45 + 0.08, long);
    lay([[-1, -0.1], [0.3, -0.1], [0.3, 0.26], [-0.84, 0.24], [-1.02, 0.12]], 0.27, tone(coat, 6 + q, 0.12), q * 0.31 + 0.13, long);
    lay(patch(q * 0.45, 1.78, 0.16, 1), 0.1, coat, 0.32);
  }
  lay(ring(1.22, 0.82, 0.12, 22), 0.36, mane, 0.14);
  lay(ring(1.2, 0.63, 0.1, 18), 0.2, between(mane, coat, 0.35), 0.26);
  lay([[-0.25, 0.84], [0.25, 0.84], [0.39, 1.08], [0.41, 1.38], [0.21, 1.62], [-0.21, 1.62], [-0.41, 1.38], [-0.39, 1.08]], 0.2, coat, 0.4);
  lay([[-0.07, 1.12], [0.07, 1.12], [0.12, 1.5], [-0.12, 1.5]], 0.08, pale, 0.45);
  for (const q of [-1, 1]) { lay(patch(q * 0.13, 1, 0.17, 0), 0.14, pale, 0.51); lay(patch(q * 0.22, 1.32, 0.055, 2), 0.06, SOOT, 0.43); }
  lay([[0, 1], [0.12, 1.15], [-0.12, 1.15]], 0.06, SOOT, 0.55);
  shop.put(wood, tube([V(-0.3 * s, 0.3 * s, -2.4 * s), V(-0.75 * s, 0.12 * s, -2.2 * s), V(-0.95 * s, 0.16 * s, -1.5 * s)], () => 0.06 * s, 6, 3), m, { tint: coat });
  shop.put(wood, BALL, at(-0.97 * s, 0.17 * s, -1.4 * s, 0, 0.13 * s).multiply(m), { tint: mane });
}

/** A flamingo standing on one leg or two */
function flamingo(shop: ReliefShop, satin: Paint, m: Matrix, seed: number): void {
  const pink = tone(stain(0.98, 0.62, 0.58), seed, 0.18);
  for (const q of hash(seed, 1) < 0.5 ? [0] : [-1, 1]) shop.put(satin, tube([V(q * 0.02, -0.6, q * 0.09), V(q * 0.03, 1, q * 0.09)], () => 0.03, 5), m, { tint: stain(0.9, 0.46, 0.42) });
  shop.put(satin, BALL, at(-0.03, 1.16, 0, 0, 0.42, 0.25, 0.25, 0, 0.16).multiply(m), { tint: pink });
  shop.put(satin, tube([V(0.3, 1.2, 0), V(0.56, 1.36, 0), V(0.5, 1.72, 0), V(0.36, 1.98, 0), V(0.5, 2.18, 0), V(0.66, 2.1, 0)], () => 0.05, 6, 3), m, { tint: pink });
  shop.put(satin, tube([V(0.64, 2.12, 0), V(0.82, 2.03, 0), V(0.86, 1.9, 0)], (t) => 0.055 - 0.04 * t, 6, 2), m, { tint: SOOT });
}

/** A hippopotamus, as much of it as shows over the water */
function hippo(shop: ReliefShop, satin: Paint, m: Matrix, seed: number): void {
  const hide = tone(stain(0.55, 0.43, 0.46), seed, 0.14);
  for (const [x, y, z, a, b, c] of [[0, -0.12, 0, 1.55, 0.66, 0.86], [1.72, 0.04, 0, 0.72, 0.42, 0.5], [2.24, 0.02, 0, 0.4, 0.34, 0.54]] as const) shop.put(satin, BALL, at(x, y, z, 0, a, b, c).multiply(m), { tint: hide });
  for (const q of [-1, 1]) { shop.put(satin, BALL, at(1.4, 0.48, q * 0.3, 0, 0.1, 0.15, 0.07).multiply(m), { tint: hide }); shop.put(satin, BALL, at(1.72, 0.42, q * 0.25, 0, 0.1).multiply(m), { tint: SOOT }); shop.put(satin, BALL, at(2.4, 0.32, q * 0.2, 0, 0.09, 0.06, 0.09).multiply(m), { tint: SOOT }); }
}

// ---- what the tribe has built --------------------------------------------------------------------------------------------------------------

/** Two stones on end and a third laid across them, on a low round of their own, `r` m across the half; the gate is `h` m high and faces the frame's +z */
function gate(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, seed: number): void {
  const tint = (_t: number, k: number): Color3 => GREY[(seed + k) % GREY.length], foot = 0.52;
  [0.99, 0.86].forEach((q, k) => sawnBoard(shop, wood, sawnRound(0, 0, r * q, 0.07, seed + k, 26), foot * (0.5 + 0.5 * k), k ? 0.3 : 1.3, RUST[k ? [1, 4, 5][seed % 3] : [0, 3, 6][seed % 3]], 0.09, undefined, m));
  for (const q of [-1, 1]) strata(shop, wood, at(q * r * 0.52, foot, 0, 0, 1, 1, 1, 0, q * 0.035).multiply(m), h, 1.3, seed + q * 5, (t) => [slab(0, 0, r * (0.25 - 0.035 * t), r * (0.22 - 0.04 * t), 0.12, seed + q, 14)], tint);
  const over = at(0, foot + h - 0.05, 0).multiply(m), across = slab(0, 0, r * 0.94, r * 0.25, 0.08, seed + 9, 22);
  strata(shop, wood, over, r * 0.3, 0.6, seed + 11, (_t, k) => [across.map(([x, z]): Pt => [x - Math.sign(x) * 0.06 * k, z - Math.sign(z) * 0.06 * k])], tint, 0);
  soffit(shop, wood, over, across, 0.01, GREY[0]);
}

/** A round hut of clay under a roof of reeds, `r` m across the half */
function hut(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, way: number, band: Color3, seed: number): void {
  const m = at(x, y, z, way), reed = stain(0.86, 0.68, 0.36);
  shop.put(wood, turn(new Profile([[-0.6, r], [2.1, r * 0.96]]), 20, 1), m, { tint: stain(0.86, 0.64, 0.46) });
  for (const [v, c] of [[0.5, BONE], [0.8, band], [1.1, BONE]] as const) shop.put(wood, turn(new Profile([[v, r + 0.02], [v + 0.22, r + 0.015]]), 20, 1), m, { tint: c });
  standing(shop, wood, [[-0.5, -0.1], [0.5, -0.1], [0.5, 1.2], [0.3, 1.62], [0, 1.74], [-0.3, 1.62], [-0.5, 1.2]], 0.1, SOOT, by(m, 0, 0, r + 0.05), { scorch: 0.03 });
  for (let k = 0; k < 5; k++) { const a = r * (1.42 - 0.27 * k), b = r * (1.42 - 0.27 * (k + 1)); shop.put(wood, turn(new Profile([[1.62 + k * 0.52, a], [1.74 + k * 0.52, a * 1.01], [1.62 + (k + 1.25) * 0.52, Math.max(0.06, b * 0.96)]]), 20, 1), m, { tint: tone(reed, seed + k, 0.24) }); }
  feather(shop, wood, at(0, 4.1, 0).multiply(m), 1, band);
}

// ---- the plain -----------------------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "tsrel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and carved things show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4);
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the sand, the bare earth let into the turf, and the waterhole's clay in that: veneers under one printed sheet
    const hills = (x: number, z: number) => lie.hills.read(x, z), bed = (x: number, z: number) => hills(x, z) - LEVEL.earth, shore = lie.shore.over(0), trodden = lie.earth.over(0), clay = lie.pan.over(0);
    const sheet = new Sheet(scene, "tsrel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet, trace = (loops: Pt[][]): void => { ctx.beginPath(); for (const l of loops) { l.forEach(([x, z], k) => (k ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.closePath(); } };
    sheet.grain([...shore, ...trodden.map((l) => l.slice().reverse())], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain([...trodden, ...clay.map((l) => l.slice().reverse())], print, BARE.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.burn(shore, 0.32);
    // (mud that has dried in cakes, darker where the last of the water stood)
    ctx.save();
    trace(clay); ctx.clip();
    const last = ctx.createRadialGradient(-2.4, -2.4, 0.6, -1.6, -2.8, 7.6);
    for (const [q, dark] of [[0, 0.6], [0.42, 0.5], [0.56, 0.24], [1, 0]] as const) last.addColorStop(q, `rgba(112,72,46,${dark})`);
    ctx.fillStyle = last; ctx.fillRect(-14, -14, 28, 24);
    const corner = (i: number, j: number): Pt => [i * 1.7 + (j % 2) * 0.85 + (noise(i * 0.9, j * 1.1, 1230) - 0.5) * 1.5, j * 1.25 + (noise(i * 1.1 + 40, j * 0.9, 1230) - 0.5) * 1.3 - 3];
    const cracks: Array<[Pt, Pt]> = [];
    for (let j = -9; j <= 9; j++) for (let i = -10; i <= 9; i++) { const a = corner(i, j); cracks.push([a, corner(i + 1, j)]); if ((i + j) % 2) cracks.push([a, corner(i + (Math.abs(j) % 2), j + 1)]); }
    ctx.strokeStyle = "rgba(92,54,30,0.2)"; ctx.lineWidth = 0.34; ctx.beginPath();
    for (const [a, b] of cracks) { ctx.moveTo(...a); ctx.lineTo(...b); }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "rgba(92,54,30,0.4)"; ctx.lineWidth = 0.34; trace(clay); ctx.stroke();
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    levelBoards(shop, ground, wood, shore, LEVEL.sand, LEVEL.sea - 0.4, SAND);
    shop.drape(ground, lie.earth.surface(0, bed), BARE.cut, under(BARE.stain, GRAIN.light));
    for (const l of trodden) shop.put(wood, sawn(l, bed, LEVEL.sand - 0.1), undefined, { tint: between(BURNT, BARE.stain, 0.4) });
    shop.drape(ground, lie.pan.surface(0, (x, z) => bed(x, z) + 0.03), PAN.cut, under(PAN.stain, 0.98));
    // (the cracks themselves are cut in it, here a finger wide and there a hand; printed, they were as coarse as the sheet's own dots)
    const open: Geo = { p: [], i: [] };
    for (const [[ax, az], [bx, bz]] of cracks) {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, n = Math.ceil(l / 0.35), side = (t: number): number[] => {
        const off = 0.5 * Math.sin(t * Math.PI) * (noise((ax + dx * t) * 1.7, (az + dz * t) * 1.7, 1260) - 0.5), x = ax + dx * t - (dz / l) * off, z = az + dz * t + (dx / l) * off, w = 0.022 + 0.07 * noise(x * 0.7 + 60, z * 0.7, 1260) ** 2, y = bed(x, z) + 0.037;
        return [x - (dz / l) * w, y, z + (dx / l) * w, x + (dz / l) * w, y, z - (dx / l) * w];
      };
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) / n, q = open.p.length / 3;
        if (lie.pan.read(ax + dx * s, az + dz * s) < 0.15) continue;
        open.p.push(...side(k / n), ...side((k + 1) / n)); open.i.push(q, q + 1, q + 3, q, q + 3, q + 2);
      }
    }
    shop.put(wood, facing(open, () => [0, 1, 0]), undefined, { tint: stain(0.34, 0.2, 0.12) });

    // ---- the grass: a thick board with the Turned wood sets' own lawn on it, gold on the crests, olive where the damp lasts, in the hollow about the waterhole
    const lawn = shop.paint("lawn", rgb(1, 0.83, 0.45), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08, turf: 1.2 }), top: Geo = lie.turf.surface(0.3, hills);
    const dyed = (x: number, y: number, z: number): [number, number, number, number] => {
      const t = Math.min(1, Math.max(0, y / 2.8)), damp = Math.min(1, 0.62 * ease(1.15 - Math.hypot(x + 1, z + 3) / 24) + 0.75 * (1 - 0.6 * t) * ease((noise(x * 0.055, z * 0.055, 1246) - 0.42) / 0.28)), dry = 0.9 + 0.2 * t;
      return [dry * (1 - 0.33 * damp), dry * (1 - 0.05 * damp), dry * (1 - 0.18 * damp), 1];
    };
    top.c = [];
    for (let q = 0; q < top.p.length; q += 3) top.c.push(...dyed(top.p[q], top.p[q + 1], top.p[q + 2]));
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.sand - 0.1);

    // ---- the water, the table, and the tablelands behind
    seaAndTable(shop, house, wood, (x, z) => lie.shore.read(x, z), LEVEL.sea, {
      sky: [[1, 0.9, 0.7], [0.97, 0.87, 0.74], [0.8, 0.86, 0.85], [0.56, 0.76, 0.86], [0.36, 0.62, 0.81]], cloud: [1, 0.96, 0.88], clouds: 5,
      hills: [{ up: 8, rough: 7, colour: [0.84, 0.75, 0.76], flat: true }, { up: 5.6, rough: 6, colour: [0.84, 0.68, 0.57], flat: true }, { up: 3.6, rough: 3, colour: [0.88, 0.74, 0.44] }],
      sea: [{ up: 2.2, colour: [0.52, 0.77, 0.84] }, { up: 0.6, colour: [0.28, 0.6, 0.75] }, { up: -1.1, colour: [0.16, 0.44, 0.63] }],
    });
    seaRose(shop, 99, -20, 7, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-97, 34, 0.4, 7.5, 1.9, stain(0.99, 0.91, 0.76)], [48, 90, -0.2, 7, 2.9, stain(0.93, 0.6, 0.34)]]);
    for (const [x, z, r, seed] of [[-99, 6, 5.4, 3], [-96.5, -20, 3.4, 8], [100, 16, 4.8, 12], [91, 52, 3.2, 17]] as const) {
      sawnBoard(shop, wood, sawnRound(x, z, r, 0.2, seed, 26), LEVEL.sea + 0.65, 1.6, SAND.stain, 0.11);
      sawnBoard(shop, wood, sawnRound(x + 0.3, z + 0.2, r * 0.72, 0.2, seed + 1, 24), LEVEL.sea + 1.1, 0.7, stain(0.72, 0.68, 0.3), 0.1);
      if (r > 4) thorn(shop, satin, x + 0.9, LEVEL.sea + 1.1, z + 0.6, r * 0.52, 3.2, seed);
      whittled(shop, wood, at(x - r * 0.34, LEVEL.sea + 0.9, z - r * 0.26, seed), r * 0.3, r * 0.34, KOPJE[seed % 8], seed, 20);
    }
    // the mountain over the water: a cone of boards on a shore of its own, snow on its head
    const far = at(-20, LEVEL.sea, 95.2);
    sawnBoard(shop, wood, sawnRound(0, 0, 12.6, 0.16, 5, 30), 0.5, 1.4, SAND.stain, 0.12, undefined, far);
    sawnBoard(shop, wood, sawnRound(0, 0, 11.5, 0.16, 6, 30), 0.95, 0.6, stain(0.7, 0.66, 0.3), 0.12, undefined, far);
    strata(shop, wood, at(0, 0.9, 0).multiply(far), 13.6, 0.95, 71, (t, k) => [sawnRound(0, 0, 2.1 + 8.6 * (1 - t) ** 1.25, 0.2, 9 + (k >> 2), 26)], (t, k) => (t > 0.62 - 0.08 * (k % 2) ? SNOW : between(stain(0.5, 0.42, 0.46), stain(0.7, 0.58, 0.56), hash(k, 77))));
    sawnBoard(shop, wood, sawnRound(0, 0, 1.3, 0.15, 12, 16), 14.55, 0.1, stain(0.4, 0.33, 0.35), 0.05, undefined, far);

    // ---- the old map's colliders, and which of them each thing stands on
    const { low: foot, floor } = footing(shop, wood, height), field: Spot[] = layout.obstacles.flatMap((o) => (o.type === "cylinder" && Math.abs(o.center.x) < 82 && Math.abs(o.center.z) < 74 ? [{ x: o.center.x, z: o.center.z, r: o.radius }] : [])), taken = new Set<Spot>();
    /** Those at least `least` across the half within `far` m of a place, that nothing stands on yet */
    const about = (x: number, z: number, far: number, least: number): Spot[] => { const l = field.filter((o) => !taken.has(o) && o.r >= least && Math.hypot(o.x - x, o.z - z) < far); for (const o of l) taken.add(o); return l; };
    const among = (list: Spot[], x: number, z: number): number => { let d = 9; for (const o of list) { const e = Math.hypot(o.x - x, o.z - z) - o.r; if (e < 6) d = melt(d, e, 1); } return -d; };

    /** Fills the pools of a lay: what is outside it, but shut in on every side */
    const solid = (l: Lay): Lay => {
      const { at: a } = l, w = Math.round((l.hx * 2) / l.step) + 1, open = new Uint8Array(a.length), next = [0];
      for (let o = next.pop(); o !== undefined; o = next.pop()) for (const q of [o - 1, o + 1, o - w, o + w]) if (q >= 0 && q < a.length && !open[q] && a[q] <= 0) { open[q] = 1; next.push(q); }
      for (let o = 0; o < a.length; o++) if (a[o] <= 0 && !open[o]) a[o] = 0.5;
      return l;
    };
    /** A mass of rock over a few of them, its beds level: `tall` m high at a place, turf on its steps */
    const crags: Array<{ x: number; z: number; foot: number; lays: Lay[] }> = [];
    const crag = (list: Spot[], seed: number, tall: (x: number, z: number) => number, steep = 1): void => {
      const x0 = Math.min(...list.map((o) => o.x - o.r)), x1 = Math.max(...list.map((o) => o.x + o.r)), z0 = Math.min(...list.map((o) => o.z - o.r)), z1 = Math.max(...list.map((o) => o.z + o.r)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = Math.ceil((x1 - x0) / 2) + 2, hz = Math.ceil((z1 - z0) / 2) + 2, base = Math.min(...list.map((o) => foot(o.x, o.z, o.r))), m = at(cx, base, cz);
      const inside = new Lay(hx, hz, 0.5, (x, z) => among(list, x + cx, z + cz) + 0.05), high = new Lay(hx, hz, 0.5, (x, z) => tall(x + cx, z + cz) + 1.7 * (noise(x * 0.22, z * 0.22, 1247 + seed) - 0.5));
      const sides = TOPS.map((_, k) => { const tier = Math.floor(k / 3); return new Lay(hx, hz, 0.5, (x, z, o) => (inside.at[o] < -1 ? -1 : inside.at[o] - (IN[k] * (0.6 + 0.8 * noise(x * 0.16 + 5 * tier, z * 0.16, 1253))) / steep + (noise(x * 0.34 + 7 * tier, z * 0.34, 1252) - 0.5) * (tier ? 1.7 : 0.2) + (noise(x * 0.5 + 9.7 * k, z * 0.5, 1251) - 0.5) * (k ? 0.5 : 0.2))); });
      const lays = sides.map((l, k) => solid(new Lay(hx, hz, 0.5, (_x, _z, o) => Math.min(l.at[o], (high.at[o] - UP[k]) * 1.3))).mend(k ? 9 : 2));
      bedded(shop, wood, TOPS, lays, -1.4, { ...ROCK, seed, m });
      crags.push({ x: cx, z: cz, foot: base, lays });
      lays.forEach((l, k) => {
        const over = lays[k + 1], s = new Lay(hx, hz, 0.5, (_x, _z, o) => Math.min(Math.max(l.at[o], Math.min(l.at[o] * 6, sides[k].at[o])) - 0.36, -(over ? over.at[o] : -9) - 0.12)).mend(3.5), g: Geo = s.surface(0, (x, z) => TOPS[k] + 0.05 + 0.2 * ease(s.read(x, z) / 1.1));
        if (!g.p.length) return;
        g.c = [];
        for (let q = 0; q < g.p.length; q += 3) g.c.push(...dyed(g.p[q] + cx, 1.4, g.p[q + 2] + cz));
        shop.put(lawn, g, m);
      });
    };
    /** How high the crags stand at a place that is `least` m in from their edge there; nothing where there is none */
    const onCrag = (x: number, z: number, least: number): number | null => { for (const c of crags) { const l = c.lays[0], u = x - c.x, v = z - c.z; if (Math.abs(u) < l.hx - 1 && Math.abs(v) < l.hz - 1) for (let k = TOPS.length - 1; k >= 0; k--) if (c.lays[k].read(u, v) > least) return c.foot + TOPS[k]; } return null; };

    // ---- the balanced rock: a stalk worn thin at the waist, a great block that rests on hardly more than a point of it and leans, and a thorn tree up there
    const [stalk] = about(-58, 5.8, 1, 3), sy = foot(stalk.x, stalk.z, stalk.r), sm = at(stalk.x, sy, stalk.z), worn = new Profile([[0, 3.72], [0.7, 3.25], [1.7, 2.4], [3.2, 1.75], [4.6, 1.42], [5.6, 1.4], [6.3, 1.7]]);
    const round = (radius: number, k: number, wild: number, dx = 0, dz = 0) => new Lay(9, 9, 0.5, (x, z) => { const a = Math.atan2(z - dz, x - dx); return radius * (1 + wild * (noise(Math.cos(a) * 1.1 + 7, Math.sin(a) * 1.1 + 0.35 * k, 1254) - 0.5) * 2) - Math.hypot(x - dx, z - dz); });
    const STALK = [0.55, 1.15, 1.8, 2.5, 3.15, 3.9, 4.6, 5.25, 5.8, 6.3], CAP = [0.5, 1.1, 1.75, 2.45, 3.1, 3.65, 4.1], WIDE = [2.2, 3.9, 5.2, 5.9, 5.8, 5.1, 3.8];
    bedded(shop, wood, STALK, STALK.map((v, k) => round(worn.r(v - 0.3), k * 1.4, 0.15)), -1, { ...ROCK, seed: 3, m: sm, under: (k) => k > 5 });
    const cm = at(0.35, 6.2, -0.2, 0.4, 1, 1, 1, 0.06, 0.1).multiply(sm);
    bedded(shop, wood, CAP, CAP.map((_, k) => round(WIDE[k] * (0.96 + 0.09 * hash(k, 79)), k * 1.6, 0.2, 0.3 + 0.5 * (hash(k, 80) - 0.5), 0.5 * (hash(k, 81) - 0.5))), 0, { ...ROCK, seed: 14, m: cm, under: () => true });
    whittled(shop, wood, at(-1.7, 4, 0.7, 1, 1, 1, 1, 0.1).multiply(cm), 1.6, 1.7, KOPJE[1], 21);
    const perch = Vector3.TransformCoordinates(V(1.6, 4.05, -0.4), cm);
    thorn(shop, satin, perch.x, perch.y, perch.z, 2.3, 2.1, 6);

    // ---- the ring of stones: a gate on each of the five rocks at the back of the plain, a sun let into the ground between them, and a stone apart, with a hand on it
    const stones = about(RING.x, RING.z, 13.5, 3.4).sort((a, b) => a.x - b.x);
    stones.forEach((o, k) => gate(shop, wood, at(o.x, foot(o.x, o.z, o.r), o.z, Math.atan2(RING.x - o.x, RING.z - o.z)), o.r, [3.6, 4.5, 5.3, 4.5, 3.6][k] ?? 4, k * 7 + 2));
    const sun = at(RING.x, height(RING.x, RING.z), RING.z), rays = (n: number, a: number, b: number, w: number): Pt[][] => Array.from({ length: n }, (_, k) => { const t = (k / n) * Math.PI * 2; return [[Math.cos(t - w) * a, Math.sin(t - w) * a], [Math.cos(t + w) * a, Math.sin(t + w) * a], [Math.cos(t) * b, Math.sin(t) * b]] as Pt[]; });
    sawnBoard(shop, wood, sawnRound(0, 0, 3.5, 0.05, 3, 30), 0.1, 0.4, GREY[1], 0.09, undefined, sun);
    sawnBoard(shop, wood, sawnRound(0, 0, 1.15, 0, 1, 24), 0.15, 0.1, CLAY, 0.05, undefined, sun);
    rays(12, 1.45, 2.7, 0.13).forEach((l, k) => sawnBoard(shop, wood, l, 0.14, 0.1, k % 2 ? OCHRE : CLAY, 0.03, undefined, sun));
    // (a sixth has fallen: its stones lie before the others, on the rocks it stood on)
    const lost = about(0, 28.7, 3, 2), ly = Math.min(...lost.map((o) => foot(o.x, o.z, o.r)));
    lost.forEach((o, k) => sawnBoard(shop, wood, sawnRound(o.x, o.z, o.r * 0.98, 0.09, k + 4, 24), ly + 0.36 + 0.07 * k, 1.2, RUST[[3, 1, 5][k % 3]], 0.09));
    for (const [k, [x, y, z, l, h, d, way, lean]] of ([[-0.5, 0.36, 30.1, 2.2, 0.92, 1, 0.14, 0.02], [-2.2, 0.36, 28, 1.3, 0.84, 1.15, 0.62, -0.03], [2.4, 0.4, 27.3, 1.4, 0.86, 1.15, -0.5, 0.04], [0.5, 0.72, 28.7, 2, 0.8, 0.9, 1.18, 0.2]] as const).entries())
      standing(shop, wood, [[-l, 0], [l, 0], [l * 0.98, h * 0.86], [l * 0.6, h], [-l * 0.3, h * 0.95], [-l * 1.02, h * 0.9]], d, GREY[k], by(at(x, ly + y, z, way, 1, 1, 1, 0, lean), 0, 0, d / 2), { scorch: 0.07, back: true });
    for (const o of about(-8.7, 31.9, 1, 1)) {
      const m = at(o.x, foot(o.x, o.z, o.r), o.z, Math.atan2(4 - o.x, 6 - o.z));
      sawnBoard(shop, wood, sawnRound(0, 0, o.r * 0.98, 0.08, 4, 22), 0.4, 1.2, RUST[1], 0.09, undefined, m);
      strata(shop, wood, at(0, 0.35, 0, 0, 1, 1, 1, -0.05, 0.05).multiply(m), 4.3, 1.2, 33, (t) => [slab(0, 0, 1.3 * (1 - 0.35 * t * t), 0.72 * (1 - 0.3 * t), 0.12, 8, 16)], (_t, k) => GREY[(k + 1) % 4]);
      standing(shop, wood, HAND.map(([u, v]): Pt => [u * 1.25, 1.9 + v * 1.25]), 0.08, CLAY, by(m, 0, 0, 0.74, 0, -0.05), { scorch: 0.03 });
    }

    // ---- the flat-topped outcrop, the cliffs of the rim, the greater rocks of the near side; and the heap
    const mesa = (h: number) => () => h, rim = (h: number) => (x: number, z: number) => h + 2.2 * (noise(x * 0.09, z * 0.09, 1256) - 0.5);
    crag(about(-52, 38.5, 9, 3.5), 2, (x) => 7 - 0.4 * Math.max(0, -53 - x), 1.6);
    crag(about(-57, 50, 13, 2), 5, rim(5.2));
    crag(about(-53, -37, 8, 2.8), 1, (_x, z) => 4.4 + 0.12 * (z + 38));
    crag(about(29.5, -51, 9, 5), 3, mesa(2));
    crag(about(57, -27, 8.5, 5), 6, mesa(5));
    crag(about(61.5, 46, 11, 2.4), 4, rim(5.4));
    crag(about(26, 61.5, 10, 4), 7, rim(6));
    crag(about(-14.7, 63, 12, 4), 0, rim(6.4));
    crag(about(-69.5, 13.5, 9.5, 2), 2, rim(4.8));
    crag(about(-70.8, -22, 11, 4), 6, rim(4.4));
    crag(about(42, 27, 15, 2.3), 5, (x, z) => 3.9 + 1.6 * ease((x + z - 72) / 8));
    for (const o of about(-43.5, -34.8, 1, 6)) {
      const y = foot(o.x, o.z, 4);
      whittled(shop, wood, at(o.x, y, o.z, 1), 4.1, 4.6, KOPJE[3], 50);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + 0.3, r = 2 + 0.75 * hash(k, 61), x = o.x + Math.cos(a) * (o.r - r), z = o.z + Math.sin(a) * (o.r - r); whittled(shop, wood, at(x, foot(x, z, r), z, a), r, r * (0.9 + 0.5 * hash(k, 62)), KOPJE[(k * 3) % 8], 51 + k, 24); }
      whittled(shop, wood, at(o.x + 0.8, y + 4.2, o.z + 0.4, 2, 1, 1, 1, 0.14), 2.1, 2.2, KOPJE[4], 60, 24);
    }

    // ---- the lone ones: baobabs, the greatest of the termites' towers, a lion on his rock, giraffes and zebras; and boulders on all the rest
    for (const o of about(23.2, 40.6, 1, 2)) baobab(shop, satin, o.x, foot(o.x, o.z, o.r), o.z, o.r * 0.9, 6, 3);
    for (const o of about(52.2, 11.6, 1, 2)) baobab(shop, satin, o.x, foot(o.x, o.z, o.r), o.z, o.r * 0.92, 5.2, 8);
    for (const o of about(-31.9, 11.6, 1, 1)) tower(shop, wood, o.x, foot(o.x, o.z, o.r), o.z, o.r, 3.4, 4);
    for (const o of about(-23.2, -17.4, 1, 2)) { const y = foot(o.x, o.z, o.r); strata(shop, wood, at(o.x, y, o.z), 1.3, 0.42, 33, (t) => [sawnRound(0, 0, o.r * (1.03 - 0.16 * Math.abs(t - 0.3)), 0.2, 8, 13)], (_t, k) => KOPJE[[3, 0, 5][k % 3]]); lion(shop, wood, at(o.x + 0.3, y + 1.3, o.z - 1.05, 2.84), 1.28); }
    for (const [x, z, way, s, b] of [[-40.02, 37.7, 0.2, 1, GIRAFFE], [-36.25, 39.88, -0.5, 0.72, GIRAFFE], [-55.1, 20.3, 0.35, 1.1, ZEBRA]] as const) for (const o of about(x, z, 0.5, 1)) {
      const y = foot(o.x, o.z, 0.8);
      sawnBeast(shop, wood, at(o.x + 0.1 * s, y - 0.06, o.z, way), s, b);
      if (b === ZEBRA) sawnBeast(shop, wood, at(o.x - 0.35, y - 0.06, o.z - 0.75, way + 0.25), s * 0.92, b);
    }
    for (const o of about(49.06, 3.33, 0.5, 3)) {
      const m = at(o.x, foot(o.x, o.z, o.r), o.z, Math.PI + 0.06), RED = stain(0.6, 0.24, 0.12), INK = stain(0.25, 0.16, 0.12), daub = (l: Pt[], tint: Color3): void => standing(shop, wood, l, 0.08, tint, by(m, 0, 0.5, 1.02), { scorch: 0.03 });
      const stroke = (a: Pt, b: Pt, w: number, tint: Color3): void => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, p = (-dy / l) * w * 0.5, q = (dx / l) * w * 0.5; daub([[a[0] - p, a[1] - q], [b[0] - p, b[1] - q], [b[0] + p, b[1] + q], [a[0] + p, a[1] + q]], tint); };
      sawnBoard(shop, wood, sawnRound(0, 0, o.r * 0.98, 0.1, 6, 24), 0.55, 1.4, RUST[3], 0.1, undefined, m);
      strata(shop, wood, at(0, 0.5, 0).multiply(m), 4.7, 1.5, 41, (t) => [slab(0, 0, 3 * (1 - 0.24 * t * t), 0.95, 0.06, 12, 22)], (_t, k) => [RUST[2], RUST[7], RUST[4]][k % 3]);
      for (const [u, v, s] of [[1.2, 0.5, 0.56], [-0.35, 0.5, 0.36]] as const) for (const l of [GIRAFFE.body, ...GIRAFFE.legs]) daub(l.map(([a, b]): Pt => [u + a * s, v + b * s]), RED);
      for (const [u, up] of [[-2.1, 0.5], [-1.45, 0.15]] as const) { stroke([u - 0.2, 0.5], [u, 1], 0.1, INK); stroke([u + 0.24, 0.5], [u, 1], 0.1, INK); stroke([u, 0.94], [u + 0.04, 1.42], 0.15, INK); stroke([u - 0.3, 1.18 - up * 0.3], [u + 0.5, 1.3 + up], 0.07, INK); daub(patch(u + 0.05, 1.6, 0.12, 2), INK); }
      daub(patch(-1.75, 3.3, 0.36, 4), CLAY);
    }
    const near = (z: number) => z < -34;
    field.forEach((o, k) => {
      const { x, z, r } = o;
      if (taken.has(o) || r < 1.2 || onCrag(x, z, 0.4) !== null) return;
      const y = foot(x, z, r * 0.7), h = near(z) ? 0.8 + r * 0.38 : r * (0.8 + 0.4 * hash(k, 63)), a = hash(k, 64) * 6.3;
      taken.add(o);
      whittled(shop, wood, at(x, y, z, a), r, h, KOPJE[k % 8], k);
      if (r < 3.3) return;
      // (on the great ones, a lesser one, or something green)
      if (hash(k, 65) < 0.62) whittled(shop, wood, at(x + Math.cos(a) * r * 0.3, y + h * 0.9, z + Math.sin(a) * r * 0.3, a * 2, 1, 1, 1, 0.12), r * 0.5, r * 0.55, KOPJE[(k + 3) % 8], k + 7, 22);
      if (!near(z) && hash(k, 66) < 0.6) spurge(shop, satin, x - Math.cos(a) * r * 0.4, y + h * 0.8, z - Math.sin(a) * r * 0.4, 2.2, k);
    });

    // ---- the ring of trees: umbrella thorns, and the termites' towers, tree spurges and bushes among them; nothing tall on the near side
    const growing = (x: number, y: number, z: number, r: number, k: number): void => {
      const c = hash(k, 31) + (noise(x * 0.06, z * 0.06, 1257) - 0.5) * 1.1;
      if (z < -40) { if (c < 0.42) tower(shop, wood, x, y, z, Math.max(0.55, r), 1.3 + 0.6 * hash(k, 32), k); else if (c < 0.62) spurge(shop, satin, x, y, z, 1.9, k); else bush(shop, satin, x, y, z, Math.max(0.75, r * 1.15), k); return; }
      if (c < 0.17) tower(shop, wood, x, y, z, Math.max(0.6, r), 1.7 + 0.9 * hash(k, 32), k);
      else if (c < 0.27) spurge(shop, satin, x, y, z, 2.6 + 0.9 * hash(k, 32), k);
      else thorn(shop, satin, x, y, z, 1.7 + 1.25 * hash(k, 33), 3 + 1.3 * hash(k, 34), k);
    };
    field.forEach((o, k) => {
      if (taken.has(o) || o.r >= 1.2) return;
      const up = onCrag(o.x, o.z, 0.35);
      if (up === null) growing(o.x, foot(o.x, o.z, 0.5), o.z, o.r, k);
      else if (hash(k, 67) < 0.7) thorn(shop, satin, o.x, up, o.z, 1.6 + 0.8 * hash(k, 68), 1.9 + 0.8 * hash(k, 69), k);
    });

    // ---- the hunters' place among the rocks on the right: a cold hearth, hides to sit on, and what they painted on the stone behind it
    const hearth = at(49, foot(49, -6.6, 1.4), -6.6);
    sawnBoard(shop, wood, sawnRound(0, 0, 1.15, 0.12, 3, 18), 0.07, 0.4, stain(0.4, 0.35, 0.33), 0.1, undefined, hearth);
    for (let k = 0; k < 11; k++) { const a = (k / 11) * 6.28; whittled(shop, wood, at(Math.cos(a) * 1.22, -0.03, Math.sin(a) * 1.22, a).multiply(hearth), 0.34, 0.3 + 0.1 * hash(k, 74), GREY[k % 4], k, 12); }
    for (const [a, b] of [[0.3, 3], [1.5, 4.4], [2.5, 5.9]] as const) strut(shop, wood, hearth, [Math.cos(a) * 0.8, 0.16, Math.sin(a) * 0.8], [Math.cos(b) * 0.75, 0.2, Math.sin(b) * 0.75], 0.15, SOOT, 7);
    for (const [k, a] of [0.5, 2.1, 3.5, 5.1].entries()) sawnBoard(shop, wood, ([[-0.34, 0.04], [0, 0.15], [0.34, 0.04], [0.46, 0.26], [0.32, 0.45], [0.4, 0.78], [0.18, 1], [0, 0.91], [-0.18, 1], [-0.4, 0.78], [-0.32, 0.45], [-0.46, 0.26]] as Pt[]).map(([u, v]): Pt => [u * 2.1, v * 2.2]), 0.09, 0.3, tone(k % 2 ? stain(0.62, 0.4, 0.26) : stain(0.78, 0.55, 0.36), k, 0.2), 0.07, undefined, at(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75, Math.PI / 2 - a).multiply(hearth));
    for (const [k, [x, z, way]] of ([[-4.6, 2.5, 0.4], [-7.2, 1.7, 1.9], [-3.4, 1.4, 2.6], [7.8, -4.6, 0.9]] as const).entries()) bone(shop, wood, at(x, foot(x, z, 0.4), z, way), 0.8 + 0.3 * hash(k, 75), k);
    skull(shop, wood, by(at(-5.8, foot(-5.8, 2, 0.6) - 0.04, 2, 2.9), 0, 0, 0, 0, -1.42), 1.35, 5);
    for (let k = 0; k < 420; k++) {
      const x = (hash(k, 76) - 0.5) * 146, z = (hash(k, 77) - 0.5) * 128, d = -among(field.filter((o) => o.r > 1.2), x, z), r = 0.24 + 0.4 * hash(k, 78) ** 2;
      if (d > 0.35 + r && d < 2.4 && lie.turf.read(x, z) > 0.6) whittled(shop, wood, at(x, foot(x, z, r) - 0.03, z, k), r, 0.2 + 0.36 * r, KOPJE[k % 8], k, 12);
    }

    // ---- off the plain: huts on the headland at the back, flamingos on the beach and hippopotamuses off it, a canoe; and the wood on round the shore
    for (const [x, z, r, way, band] of [[66.5, 64, 2.4, -2.5, CLAY], [72.6, 60.4, 2, -2.2, TEAL], [68.4, 57.4, 1.8, -1.9, OCHRE]] as const) hut(shop, wood, x, floor(x, z, r, 80 + x), z, r, way, band, x);
    for (let k = 0; k < 9; k++) { const x = -70.5 + 7 * hash(k, 71) - k * 0.35, z = -65.5 + 7.5 * hash(k, 72), y = Math.max(height(x, z), LEVEL.sea - 0.3); flamingo(shop, satin, at(x, y, z, hash(k, 73) * 6.3), k); }
    for (const [k, [x, z, way]] of ([[-87.5, -50, 0.5], [-91, -45.6, -0.4], [-86, -44.4, 1.6]] as const).entries()) hippo(shop, satin, at(x, LEVEL.sea, z, way, 1.15), k);
    canoe(shop, wood, at(-61, foot(-61, -65.4, 1) + 0.02, -65.4, 0.7, 1, 1, 1, 0, 0.1), 5.6, stain(0.72, 0.5, 0.32), TEAL);
    const kept: Array<[number, number, number]> = [[69, 60.6, 9], [-66, -62, 9]];
    for (let j = -21; j <= 21; j++) for (let i = -23; i <= 23; i++) {
      const s = 5000 + j * 60 + i, x = i * 4.1 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.1 + (hash(s, 2) - 0.5) * 2.6, mead = lie.mead.read(x, z), a = hash(s, 41), c = hash(s, 45);
      if (oval(x, z) > -1.2 || lie.shore.read(x, z) < 1.4 || Math.abs(mead) < 0.7 || lie.earth.read(x, z) > -1 || onCrag(x, z, -1.2) !== null || kept.some(([p, q, r]) => Math.hypot(x - p, z - q) < r)) continue;
      if (mead < 0) { if (a < 0.4) boardRock(shop, wood, x, height(x, z), z, 0.7 + c, 0.5 + 0.8 * c, RUST[0], RUST[4], s); continue; }
      if (a < 0.8) growing(x, foot(x, z, 0.4), z, 0.7, s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/tribal_sandbox";
