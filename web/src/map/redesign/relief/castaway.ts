// What stands on a warm shore (relief/maps/pirate.ts): palms whose crowns are stars of sawn leaves, as the campaign's map has them, and what men brought there
// and left: a chest of gold, a capstan, cargo lashed along a rail, a rope fence, a signpost, a wreck on a reef, a hut on legs, and in the deep water the
// serpent of the old charts. All of one stained wood and told its colour, in a frame of its own: y up, z toward whoever stands before it. Drawn only.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import { facing, tube } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BROWN, CREAM, HONEY, by, cask, lettering, planks, standing, strut, tone } from "./joinery";
import { BURNT } from "./scenery";
import { eased, prism } from "./storeys";
import { ReliefShop, stain } from "./veneer";

const TRUNK = stain(0.64, 0.47, 0.29), ROPE = stain(0.62, 0.48, 0.3), CHESTNUT = stain(0.6, 0.37, 0.2);
const LIGHT = stain(1, 1, 1);
/** The greens of a palm */
export const LEAF = [stain(0.27, 0.58, 0.2), stain(0.4, 0.68, 0.2), stain(0.52, 0.74, 0.26)];

// ---- palms ----------------------------------------------------------------------------------------------------------------------

/** One leaf, `long` m, sawn with teeth, folded along its rib and hanging at the tip: from above a ring of them is a star. Its upper face or its under one */
function leaf(a: number, long: number, up: boolean): Geo {
  const g: Geo = { p: [], i: [], c: [] }, n = 8, c = Math.cos(a), s = Math.sin(a);
  for (let j = 0; j <= n; j++) {
    const t = j / n, r = 0.12 + long * t * (1 - 0.08 * t), y = long * (0.3 * t - 0.66 * t * t), w = long * 0.155 * Math.sin(Math.PI * (0.12 + 0.88 * t)) ** 0.7 * (j % 2 ? 1 : 0.62), light = up ? 0.74 + 0.42 * t : 0.5;
    for (const e of [-1, 0, 1]) { const q = e ? light : light * 0.8; g.p.push(r * c - e * w * s, y - Math.abs(e) * w * 0.4 - (up ? 0 : 0.03), r * s + e * w * c); g.c!.push(q, q, q, 1); }
    if (j) for (let e = 0; e < 2; e++) { const q = (j - 1) * 3 + e; g.i.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
  }
  return facing(g, () => [0, up ? 1 : -1, 0]);
}

/** A few palms 1 m high that bow toward x, each its ringed stem and its crown: every palm of a map is one of these, turned and grown */
const NURSERY: Array<{ stem: Geo; crown: Geo }> = [];
function raised(kind: number): { stem: Geo; crown: Geo } {
  if (NURSERY[kind]) return NURSERY[kind];
  const bow = 0.1 + 0.03 * kind, rings = 10, seg = 7, ways = 8, crown: Geo = { p: [], i: [], c: [] };
  const stem = tube(Array.from({ length: rings }, (_, k) => { const t = k / (rings - 1); return new Vector3(bow * t * t, -0.03 + 1.03 * t, 0); }), (t) => (0.047 - 0.02 * t) * (t < 0.06 ? 1.35 : 1), seg);
  stem.c = [];
  for (let q = 0; q < stem.p.length / 3; q++) { const k = Math.floor(q / seg) % 2 ? 0.74 : 1.08; stem.c.push(k, k, k, 1); }
  for (let k = 0; k < ways; k++) for (const up of [true, false]) {
    const s = kind * 20 + k, g = leaf(((k + 0.35 * (hash(s, 3) - 0.5)) / ways) * Math.PI * 2, 0.42 + 0.1 * hash(s, 4), up), n = crown.p.length / 3, c = LEAF[Math.floor(hash(s, 5) * 3)];
    for (let q = 0; q < g.p.length; q += 3) crown.p.push(g.p[q] + bow, g.p[q + 1] + 1, g.p[q + 2]);
    for (let q = 0; q < g.c!.length; q += 4) crown.c!.push(g.c![q] * c.r, g.c![q + 1] * c.g, g.c![q + 2] * c.b, 1);
    crown.i.push(...g.i.map((q) => q + n));
  }
  for (let k = 0; k < 3; k++) { const g = ballGeo(0.034, 6), n = crown.p.length / 3; for (let q = 0; q < g.p.length; q += 3) { crown.p.push(g.p[q] + bow + Math.cos(k * 2.1) * 0.042, g.p[q + 1] + 0.963, g.p[q + 2] + Math.sin(k * 2.1) * 0.042); crown.c!.push(BROWN.r, BROWN.g, BROWN.b, 1); } crown.i.push(...g.i.map((q) => q + n)); }
  return (NURSERY[kind] = { stem, crown });
}
/** A palm `h` m high: a ringed stem that bows toward `way` (radians round from x), nuts under a star of leaves */
export function palm(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, h: number, seed: number, way = hash(seed, 1) * 6.28): void {
  const { stem, crown } = raised(Math.floor(hash(seed, 2) * 6)), m = at(x, y, z, -way, h);
  shop.put(wood, stem, m, { tint: tone(TRUNK, seed) });
  shop.put(wood, crown, m, { tint: tone(LIGHT, seed + 7, 0.24) });
}

// ---- cargo ----------------------------------------------------------------------------------------------------------------------

/** A chest `w` m wide, its lid thrown back and gold heaped in it */
export function chest(shop: ReliefShop, wood: Paint, gilt: Paint, m: Matrix, w: number): void {
  const h = w * 0.42, d = w * 0.64, bow = Array.from({ length: 11 }, (_, k): Pt => { const a = (k / 10) * Math.PI; return [Math.cos(a) * d * 0.52, Math.sin(a) * d * 0.4]; }), straps = [-0.42, 0, 0.42];
  planks(shop, wood, m, w, h, d, CHESTNUT, 21, h / 3);
  for (const u of straps) shop.put(gilt, box(w * 0.07, h + 0.02, d + 0.12), by(m, u * w, 0, 0));
  shop.put(gilt, box(w + 0.1, 0.1, d + 0.1), by(m, 0, h - 0.1, 0));
  shop.put(gilt, eased(w * 0.16, h * 0.34, 0.14, 0.04), by(m, 0, h * 0.52, d / 2 + 0.06));
  // (the lid's section is seen from its end: it is built looking along the chest)
  const lid = at(0, 0, 0, 90 * DEG).multiply(by(m, 0, h + d * 0.36, -d * 0.6, 0, -72 * DEG));
  prism(shop, wood, lid, [[-d * 0.52, -0.06], [d * 0.52, -0.06], ...bow], w, CHESTNUT);
  for (const u of straps) prism(shop, gilt, by(lid, 0, 0, u * w), [[-d * 0.545, -0.05], [d * 0.545, -0.05], ...bow.map(([a, b]): Pt => [a * 1.05, b * 1.06])], w * 0.07, CREAM);
  shop.put(gilt, ballGeo(1, 14), at(0, h - 0.06, 0, 0, w * 0.44, w * 0.13, d * 0.42).multiply(m));
  for (let k = 0; k < 26; k++) { const a = hash(k, 81) * 6.28, q = Math.sqrt(hash(k, 82)); shop.put(gilt, turn(new Profile([[0, w * 0.052], [w * 0.018, w * 0.052], [w * 0.02, 0]]), 9, 1), by(m, Math.cos(a) * q * w * 0.4, h + w * 0.1 * (1 - q * q), Math.sin(a) * q * d * 0.36, a, (hash(k, 83) - 0.5) * 1.6, (hash(k, 84) - 0.5) * 1.6)); }
}

/** A capstan, `r` m across the half with its bars in it */
export function capstan(shop: ReliefShop, wood: Paint, gilt: Paint, m: Matrix, r: number): void {
  shop.put(wood, turn(new Profile([[0, r * 0.66], [0.14, r * 0.66], [0.2, r * 0.46], [0.5, r * 0.36], [0.95, r * 0.34], [1.05, r * 0.5], [1.34, r * 0.5], [1.38, r * 0.3], [1.42, 0]]), 16, 1), m, { tint: CHESTNUT });
  shop.put(gilt, turn(new Profile([[1.12, r * 0.52], [1.26, r * 0.52]]), 16, 1), m);
  for (let k = 0; k < 6; k++) { const c = Math.cos(k * 60 * DEG), s = Math.sin(k * 60 * DEG); strut(shop, wood, m, [c * r * 0.4, 1.19, s * r * 0.4], [c * r, 1.19, s * r], 0.15, HONEY, 7); }
}

/** A ship's bell in its frame */
export function bell(shop: ReliefShop, wood: Paint, gilt: Paint, m: Matrix): void {
  for (const u of [-0.5, 0.5]) strut(shop, wood, m, [u, 0, 0], [u, 1.75, 0], 0.18, BROWN);
  shop.put(wood, eased(1.4, 0.2, 0.32, 0.05), by(m, 0, 1.7, 0), { tint: HONEY });
  shop.put(gilt, turn(new Profile([[0.78, 0.4], [0.86, 0.36], [1.15, 0.26], [1.42, 0.2], [1.52, 0.08], [1.7, 0.05]]), 14, 2), m);
}

/** What is lashed along a rail, a piece to each place, a man's knee to his waist high: casks, crates, coils of rope, sacks */
export function cargo(shop: ReliefShop, wood: Paint, m: Matrix, seed: number): void {
  const q = hash(seed, 91);
  if (q < 0.42) cask(shop, wood, m, 0.56, 1.15, tone(stain(0.8, 0.56, 0.32), seed, 0.3));
  else if (q < 0.72) { planks(shop, wood, m, 1, 0.92, 0.98, HONEY, seed, 0.3); for (const u of [-0.44, 0.44]) for (const out of [-0.5, 0.5]) shop.put(wood, box(0.14, 0.96, 0.05), by(m, u, 0, out), { tint: BROWN }); }
  else if (q < 0.88) for (let k = 0; k < 4; k++) shop.put(wood, turn(new Profile([[k * 0.17, 0.44], [k * 0.17 + 0.03, 0.55], [k * 0.17 + 0.14, 0.55], [k * 0.17 + 0.17, 0.44]]), 16, 1), m, { tint: tone(ROPE, seed + k, 0.3) });
  else { shop.put(wood, ballGeo(1, 12), at(0, 0.36, 0, 0, 0.56, 0.44, 0.5).multiply(m), { tint: stain(0.86, 0.76, 0.56) }); shop.put(wood, turn(new Profile([[0.7, 0.16], [0.82, 0.12], [0.95, 0.24]]), 9, 1), m, { tint: stain(0.8, 0.68, 0.48) }); }
}

/** Shot piled in a frame, `r` m across the half */
export function shotPile(shop: ReliefShop, satin: Paint, wood: Paint, m: Matrix, r: number): void {
  const b = r / 4.7, iron = stain(0.26, 0.25, 0.28);
  shop.put(wood, eased(r * 1.72, 0.2, r * 1.72, 0.05), m, { tint: BROWN });
  for (let j = 0; j < 4; j++) for (let k = 0; k < (4 - j) ** 2; k++) { const w = 4 - j, u = (k % w) - (w - 1) / 2, v = Math.floor(k / w) - (w - 1) / 2; if (j && Math.abs(u) < (w - 1) / 2 - 0.1 && Math.abs(v) < (w - 1) / 2 - 0.1 && w > 2) continue; shop.put(satin, ballGeo(b, 11), by(m, u * b * 1.96, 0.2 + b * (0.95 + j * 1.36), v * b * 1.96), { tint: tone(iron, j * 16 + k, 0.2) }); }
}

/** A boat drawn up on the sand, `long` m from stem to stern, her bow toward the frame's right */
export function rowingBoat(shop: ReliefShop, wood: Paint, m: Matrix, long: number, paint: Color3): void {
  const half = long / 2, n = 12, rib = (t: number, y: number, out: number): Vector3 => { const q = t * 2 - 1, w = long * 0.2 * (1 - Math.max(0, q) ** 2.4) * (1 - 0.2 * Math.max(0, -q)) * (0.5 + 0.5 * Math.sqrt(y)); return new Vector3(-(q * half * (0.9 + 0.1 * y)), y * long * 0.17 + long * 0.035 * q * q, w - out); };
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (const inner of [false, true]) {
    const g: Geo = { p: [], i: [] }, y0 = k / 4, y1 = (k + 1) / 4;
    for (let j = 0; j <= n; j++) { for (const y of [y0, y1]) { const v = rib(j / n, y, inner ? 0.07 : 0); g.p.push(v.x, v.y, s * Math.max(0, v.z)); } if (j) { const q = (j - 1) * 2; g.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    shop.put(wood, facing(g, () => [0, 0, inner ? -s : s]), m, { tint: tone(inner ? HONEY : k === 3 ? CREAM : paint, k + (inner ? 9 : 0), 0.16) });
  }
  shop.put(wood, box(long * 0.8, 0.06, long * 0.2), by(m, 0, 0.05, 0), { tint: tone(HONEY, 5) });
  for (const u of [-0.24, 0.06]) shop.put(wood, eased(long * 0.08, 0.07, long * 0.36, 0.02), by(m, u * long, long * 0.115, 0), { tint: HONEY });
  for (const s of [-1, 1]) { strut(shop, wood, m, [-long * 0.42, long * 0.16, s * long * 0.05], [long * 0.36, long * 0.19, s * long * 0.13], 0.07, BROWN, 6); shop.put(wood, eased(long * 0.16, 0.04, long * 0.045, 0.01), by(m, -long * 0.46, long * 0.15, s * long * 0.045), { tint: CREAM }); }
}

// ---- on the sand ------------------------------------------------------------------------------------------------------------------

/** Posts of driftwood in a row, a rope hung from each to the next */
export function ropeFence(shop: ReliefShop, wood: Paint, posts: Pt[]): void {
  posts.forEach(([x, z], k) => {
    const h = 1.2 + 0.3 * hash(k, 92), e = posts[k + 1];
    shop.put(wood, turn(new Profile([[-0.25, 0.23], [h - 0.1, 0.19], [h, 0.1]]), 8, 1), at(x, 0, z, hash(k, 93) * 6, 1, 1, 1, (hash(k, 94) - 0.5) * 0.2, (hash(k, 95) - 0.5) * 0.2), { tint: tone(TRUNK, k, 0.4) });
    if (e && Math.hypot(e[0] - x, e[1] - z) < 2.6) for (const up of [0.98, 0.6]) shop.put(wood, tube(Array.from({ length: 6 }, (_, j) => { const t = j / 5; return new Vector3(x + (e[0] - x) * t, up - 0.6 * t * (1 - t), z + (e[1] - z) * t); }), () => 0.07, 6), undefined, { tint: ROPE });
  });
}

/** A post with two boards on it: one way the gold, the other way home */
export function signpost(shop: ReliefShop, wood: Paint, x: number, z: number): void {
  const m = at(x, 0, z, Math.PI, 1, 1, 1, 0.03, 0.06);
  strut(shop, wood, m, [0, -0.3, 0], [0, 3.1, 0], 0.26, BROWN);
  for (const [v, s, word, tint] of [[2.25, 1, "GOLD", stain(0.98, 0.8, 0.4)], [1.4, -1, "HOME", CREAM]] as const) {
    const board = by(m, s * 0.4, v, 0.2, 0, 0, s * 0.05);
    standing(shop, wood, [[-1.05, 0], [1.05, 0], [1.5, 0.33], [1.05, 0.66], [-1.05, 0.66]].map(([a, b]): Pt => [a * s, b]), 0.12, tint, board, { back: true, scorch: 0.05 });
    lettering(shop, wood, by(board, 0, 0.33, 0.02), word, 0.4, BURNT);
  }
}

/** A post with a lantern hung from its arm */
export function lamppost(shop: ReliefShop, wood: Paint, gilt: Paint, lit: Paint, x: number, z: number, way: number): void {
  const m = at(x, 0, z, way);
  shop.put(wood, turn(new Profile([[-0.3, 0.3], [0.12, 0.3], [0.2, 0.17], [3.1, 0.13], [3.2, 0.2], [3.4, 0]]), 9, 1), m, { tint: TRUNK });
  strut(shop, wood, m, [0, 2.9, 0], [1, 3.05, 0], 0.12, BROWN); strut(shop, wood, m, [0, 2.3, 0], [0.7, 2.98, 0], 0.09, BROWN);
  shop.put(lit, turn(new Profile([[2.2, 0.17], [2.4, 0.22], [2.62, 0.17]]), 8, 1), by(m, 0.9, 0, 0));
  shop.put(gilt, turn(new Profile([[2.6, 0.24], [2.68, 0.22], [2.84, 0.06], [3, 0.03]]), 8, 1), by(m, 0.9, 0, 0)); shop.put(gilt, turn(new Profile([[2.1, 0.14], [2.2, 0.21]]), 8, 1), by(m, 0.9, 0, 0));
}

// ---- off the shore ------------------------------------------------------------------------------------------------------------------

/** What is left of a ship on a reef: her keel, her ribs, a few strakes still on one side, a mast gone by the board */
export function wreck(shop: ReliefShop, wood: Paint, m: Matrix): void {
  const grey = stain(0.58, 0.46, 0.34), high = (u: number): number => 3.7 + 0.13 * u * u * (u > 0 ? 0.7 : 0.45), side = (u: number, t: number, s: number, out = 0): [number, number, number] => [u, 0.4 + high(u) * t ** 1.5, s * (2.7 * Math.sqrt(Math.max(0.02, 1 - (u / 7.6) ** 2)) + out) * Math.sin(Math.min(1, t * 1.25) * 90 * DEG)];
  strut(shop, wood, m, [-7.2, 0.2, 0], [7.2, 1, 0], 0.5, grey);
  for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) {
    if (hash(k + s * 20, 96) < 0.14) continue;
    const whole = s < 0 ? 1 : 0.45 + 0.5 * hash(k, 97);
    shop.put(wood, tube(Array.from({ length: 7 }, (_, j) => { const [u, v, w] = side(k * 1.25, (j / 6) * whole, s); return new Vector3(-u, v, w); }), (t) => 0.22 - 0.08 * t, 6), m, { tint: tone(grey, k + s * 9, 0.3) });
  }
  for (let j = 0; j < 5; j++) for (let k = -4; k < 4; k++) if (hash(j * 9 + k, 98) > 0.22 + j * 0.07) strut(shop, wood, m, side(k * 1.25 - 0.05, 0.34 + j * 0.13, -1, 0.2), side(k * 1.25 + 1.3, 0.34 + j * 0.13, -1, 0.2), 0.36, tone(stain(0.62, 0.42, 0.25), j * 9 + k, 0.3));
  strut(shop, wood, m, [-1, 0.6, 0.4], [4.8, 6.8, 3.8], 0.42, HONEY, 8);
  strut(shop, wood, m, [1.4, 5.2, 0.6], [3.8, 3.2, 3.8], 0.2, BROWN, 6);
}

/** A hut on legs under a thatch, a ladder up to its door, turned to the middle of the table */
export function hut(shop: ReliefShop, wood: Paint, lit: Paint, x: number, y: number, z: number): void {
  const m = at(x, y, z, Math.atan2(-x, -z)), straw = stain(0.88, 0.68, 0.36);
  for (const u of [-1.7, 1.7]) for (const d of [-1.4, 1.4]) strut(shop, wood, m, [u * 1.1, -0.3, d * 1.1], [u, 2.2, d], 0.26, BROWN, 7);
  shop.put(wood, eased(4.6, 0.24, 4.2, 0.06), by(m, 0, 2.1, 0), { tint: HONEY });
  planks(shop, wood, by(m, 0, 2.34, -0.2), 3.4, 2, 2.8, HONEY, 97, 0.4);
  shop.put(wood, box(0.95, 1.5, 0.12), by(m, -0.7, 2.34, 1.22), { tint: BURNT });
  shop.put(lit, box(0.8, 0.8, 0.12), by(m, 0.8, 2.95, 1.22));
  for (let k = 0; k < 5; k++) shop.put(wood, turn(new Profile([[0, 3.15 - k * 0.6], [0.16, 3.2 - k * 0.6], [0.75, 2.3 - k * 0.56]]), 9, 1), by(m, 0, 4.15 + k * 0.5, -0.2, k * 0.35), { tint: tone(straw, k + 3, 0.3) });
  for (const u of [0.85, 1.55]) strut(shop, wood, m, [u, -0.2, 3.3], [u, 2.3, 2.05], 0.12, BROWN, 5);
  for (let k = 1; k < 6; k++) strut(shop, wood, m, [0.8, k * 0.4, 3.15 - k * 0.2], [1.6, k * 0.4, 3.15 - k * 0.2], 0.09, HONEY);
}

/** What the old charts say is out there: loops of a long back through the water, a horned head on a neck at one end, a tail at the other; its head toward the frame's right */
export function serpent(shop: ReliefShop, satin: Paint, m: Matrix): void {
  const hide = stain(0.36, 0.62, 0.48), fin = stain(0.9, 0.78, 0.44), dark = stain(0.1, 0.08, 0.07);
  for (const [from, to, high, r] of [[-3.6, 3.6, 3.3, 1], [-11, -5.4, 2.4, 0.8], [-16.6, -12.6, 1.5, 0.58]] as const) {
    const c = (from + to) / 2, half = (to - from) / 2;
    shop.put(satin, tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return new Vector3(-(c - Math.cos(a) * half), Math.sin(a) * high - 0.6, 0); }), () => r, 12), m, { tint: hide });
    for (let k = 1; k < 8; k++) { const a = (k / 8) * Math.PI; shop.put(satin, turn(new Profile([[-0.2, r * 0.4], [r * 0.95, 0]]), 4, 1), by(m, c - Math.cos(a) * half - Math.cos(a) * r * 0.75, Math.sin(a) * high - 0.6 + Math.sin(a) * r * 0.75, 0, 45 * DEG, 0, 0), { tint: fin }); }
  }
  shop.put(satin, tube([[6.6, -0.8], [6.9, 1.6], [7.8, 3.8], [9.2, 5], [10.6, 5.2]].map(([u, v]) => new Vector3(-u, v, 0)), (t) => 1.02 - 0.3 * t, 12, 4), m, { tint: hide });
  for (const [u, v] of [[6.1, 2.2], [6.6, 3.6], [7.5, 4.9], [8.7, 5.8]]) shop.put(satin, turn(new Profile([[-0.2, 0.42], [0.95, 0]]), 4, 1), by(m, u, v, 0, 45 * DEG, 0, (u < 8 ? 50 : 22) * DEG), { tint: fin });
  shop.put(satin, ballGeo(1, 16), at(-10.9, 5.35, 0, 0, 1.45, 0.95, 1.05).multiply(m), { tint: hide }); shop.put(satin, ballGeo(1, 14), at(-12.3, 5.05, 0, 0, 1.15, 0.6, 0.78).multiply(m), { tint: hide });
  for (const s of [-1, 1]) {
    shop.put(satin, ballGeo(0.3, 10), at(-11.4, 6, s * 0.72).multiply(m), { tint: CREAM }); shop.put(satin, ballGeo(0.15, 8), at(-11.6, 6.04, s * 0.92).multiply(m), { tint: dark });
    shop.put(satin, turn(new Profile([[0, 0.22], [0.9, 0.13], [1.5, 0]]), 8, 2), at(-10.5, 6.1, s * 0.55, 0, 1, 1, 1, s * 0.3, -0.5).multiply(m), { tint: fin });
    shop.put(satin, ballGeo(0.1, 7), at(-13.2, 5.35, s * 0.3).multiply(m), { tint: dark });
  }
  standing(shop, satin, [[-18.6, -0.4], [-17.8, -0.4], [-17.9, 1.4], [-17.2, 2.9], [-18.2, 2.4], [-19.5, 3], [-18.8, 1.4]], 0.3, hide, by(m, 0, 0, 0.15), { back: true });
}
