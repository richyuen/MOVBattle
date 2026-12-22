// What is built of boards on a carved map: walls of planks, roofs of lapped boards, fronts cut out with a saw and burnt along the cut, doors, windows, signs
// with their letters sawn for them, rocks and towers of beds laid one on another. As what stands on it (relief/scenery.ts), all of one stained wood and
// told its colour, so the lot is one mesh. Drawn only.
//
// A thing is built in a frame of its own: y up, z toward whoever stands before it, and `u` to that one's right, which is -x.
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import { facing, tube } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, box, cap, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { outward } from "./lay";
import { BURNT, sawnBoard } from "./scenery";
import { ReliefShop, between, sawn, stain } from "./veneer";

export const CREAM = stain(0.97, 0.91, 0.76), HONEY = stain(0.92, 0.7, 0.42), BROWN = stain(0.56, 0.35, 0.19), PANE = stain(0.2, 0.34, 0.4), LIT = stain(1, 0.83, 0.42);

/** A colour as one board of many has it: a little darker or lighter than its neighbour */
export const tone = (c: Color3, seed: number, much = 0.22): Color3 => c.scale(1 - much / 2 + much * hash(seed, 17));

/** A place in a frame: `u` to the right, `v` up, `out` toward one; turned by `ry` there */
export const by = (m: Matrix, u: number, v: number, out: number, ry = 0, rx = 0, rz = 0): Matrix => at(-u, v, out, ry, 1, 1, 1, rx, rz).multiply(m);

/** A straight piece from one place in a frame to another, `t` m thick: a post, a brace, a rail */
export function strut(shop: ReliefShop, wood: Paint, m: Matrix, a: [number, number, number], b: [number, number, number], t: number, tint: Color3, round = 0): void {
  const p = new Vector3(-a[0], a[1], a[2]), q = new Vector3(-b[0], b[1], b[2]);
  if (round) { shop.put(wood, tube([p, q], () => t / 2, round), m, { tint }); return; }
  const d = q.subtract(p), l = d.length(), flat = Math.hypot(d.x, d.z);
  // (stood up along y, leant over by its fall, then turned to its bearing)
  shop.put(wood, box(t, l, t), at(0, 0, 0, Math.atan2(d.x, d.z), 1, 1, 1, Math.atan2(flat, d.y)).multiply(Matrix.Translation(p.x, p.y, p.z)).multiply(m), { tint });
}

/** A board standing up, cut to an outline as one sees it (right, up): its face at z = 0 toward one, burnt along the cut; `back` where it is seen from behind too */
export function standing(shop: ReliefShop, wood: Paint, outline: Pt[], thick: number, colour: Color3, m: Matrix, o: { scorch?: number; side?: Color3; lip?: Color3; back?: boolean } = {}): void {
  const s = o.scorch ?? 0.09, side = o.side ?? between(BURNT, colour, 0.5), out = outward(outline), inner = outline.map(([x, y], k): Pt => [x - out[k][0] * s, y - out[k][1] * s]), n = outline.length;
  const up = at(0, 0, 0, Math.PI, 1, 1, 1, -Math.PI / 2).multiply(m), lip: Geo = { p: [], i: [] };
  shop.put(wood, cap(inner, 0), up, { tint: colour });
  outline.forEach((a, k) => {
    const b = outline[(k + 1) % n], d = inner[k], e = inner[(k + 1) % n], q = lip.p.length / 3;
    lip.p.push(a[0], -s * 0.35, a[1], b[0], -s * 0.35, b[1], e[0], 0, e[1], d[0], 0, d[1]);
    lip.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  });
  shop.put(wood, facing(lip, () => [0, 1, 0]), up, { tint: o.lip ?? between(BURNT, side, 0.4) });
  shop.put(wood, sawn(outline, -s * 0.35, -thick), up, { tint: side });
  if (o.back) shop.put(wood, cap(outline, -thick, true), up, { tint: tone(colour, 3).scale(0.8) });
}

/** A body of level planks, `w` wide, `h` high and `d` deep, its foot at the frame's: no two of one shade, a dark line between them */
export function planks(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, colour: Color3, seed: number, wide = 0.85): void {
  const n = Math.max(1, Math.round(h / wide)), t = h / n;
  shop.put(wood, box(w - 0.12, h - 0.06, d - 0.12), m, { tint: BURNT });
  for (let k = 0; k < n; k++) shop.put(wood, box(w, t - 0.05, d), at(0, k * t, 0).multiply(m), { tint: tone(colour, seed * 31 + k) });
}

/** A roof of boards on two slopes, its ridge along z and its eaves at the frame's foot: over walls `w` wide and `d` deep and `over` m past them, `rise` m high */
export function pitched(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, rise: number, over: number, colour: Color3, seed: number, rows = 5, ridge = between(BURNT, colour, 0.55)): void {
  const slope = Math.atan2(rise, w / 2), t = (w / 2 + over) / Math.cos(slope) / rows;
  for (const s of [-1, 1]) for (let k = 0; k < rows; k++) {
    // lapped from the eave up: each board's lower edge lies on the one below it
    const c = (k + 0.5) * t;
    shop.put(wood, box(t * 1.14, 0.13, d + over * 2 - (k % 2) * 0.12), at(s * Math.cos(slope) * c, rise - Math.sin(slope) * c, 0, 0, 1, 1, 1, 0, -s * (slope - 0.06)).multiply(m), { tint: tone(colour, seed * 17 + k * 2 + (s > 0 ? 1 : 0), 0.34) });
  }
  shop.put(wood, box(0.36, 0.2, d + over * 2 + 0.16), at(0, rise + 0.03, 0).multiply(m), { tint: ridge });
}

/** A window in a wall at a place in the frame, its frame round it and a cross of bars: `w` by `h` of glass, or `lit` from inside */
export function pane(shop: ReliefShop, wood: Paint, glass: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number, frame: Color3, lit = false): void {
  shop.put(wood, box(w + 0.34, h + 0.34, 0.14), by(m, u, v - 0.17, out), { tint: frame });
  shop.put(glass, box(w, h, 0.2), by(m, u, v, out), { tint: lit ? LIT : PANE });
  shop.put(wood, box(0.1, h, 0.26), by(m, u, v, out), { tint: frame });
  shop.put(wood, box(w, 0.1, 0.26), by(m, u, v + h * 0.52, out), { tint: frame });
  shop.put(wood, box(w + 0.6, 0.12, 0.34), by(m, u, v - 0.24, out + 0.04), { tint: between(BURNT, frame, 0.7) });
}

/** A door of upright boards with its frame */
export function door(shop: ReliefShop, wood: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number, colour: Color3, frame: Color3): void {
  shop.put(wood, box(w + 0.4, h + 0.2, 0.14), by(m, u, v, out), { tint: frame });
  for (let k = 0; k < 3; k++) shop.put(wood, box(w / 3 - 0.04, h, 0.24), by(m, u + ((k - 1) * w) / 3, v, out), { tint: tone(colour, k + 5, 0.3) });
}

/** The strokes of a letter sawn from board: from one place to another, across and up, both 0 to 1 */
const STROKES: Record<string, Array<[number, number, number, number]>> = {
  A: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0.42, 1, 0.42]], B: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0.84, 0.55, 0.84, 1], [0, 0.52, 1, 0.52], [1, 0, 1, 0.5], [0, 0, 1, 0]],
  C: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0]], D: [[0, 0, 0, 1], [0, 1, 0.72, 1], [0, 0, 0.72, 0], [0.7, 1, 1, 0.76], [1, 0.24, 1, 0.76], [0.7, 0, 1, 0.24]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5], [0, 0, 1, 0]],
  F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5]], G: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0], [1, 0, 1, 0.46], [0.6, 0.46, 1, 0.46]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
  I: [[0.5, 0, 0.5, 1]], K: [[0, 0, 0, 1], [0.1, 0.42, 1, 1], [0.3, 0.56, 1, 0]], L: [[0, 0, 0, 1], [0, 0, 1, 0]], M: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 0.5, 0.42], [1, 1, 0.5, 0.42]],
  N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]], O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]], P: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 0.46, 1, 1], [0, 0.46, 1, 0.46]],
  R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 0.46, 1, 1], [0, 0.46, 1, 0.46], [0.42, 0.46, 1, 0]], S: [[0, 1, 1, 1], [0, 0.5, 0, 1], [0, 0.5, 1, 0.5], [1, 0, 1, 0.5], [0, 0, 1, 0]], T: [[0, 1, 1, 1], [0.5, 0, 0.5, 1]],
};
/** A word in letters `h` m high, cut from board and laid on a wall, its middle at the frame's own */
export function lettering(shop: ReliefShop, wood: Paint, m: Matrix, word: string, h: number, tint: Color3): void {
  const t = h * 0.2, w = h * 0.62, wide = (c: string) => (c === "I" ? t : c === "M" ? w * 1.25 : w), gap = h * 0.16, long = [...word].reduce((s, c) => s + wide(c) + gap, -gap);
  let u = -long / 2;
  for (const c of word) {
    for (const [a, b, d, e] of STROKES[c] ?? []) {
      const x0 = u + t / 2 + a * (wide(c) - t), x1 = u + t / 2 + d * (wide(c) - t), y0 = t / 2 + b * (h - t), y1 = t / 2 + e * (h - t), l = Math.hypot(x1 - x0, y1 - y0);
      // (a stroke lies along x before it is turned; -x is to the right)
      shop.put(wood, box(l + t, t, 0.1), at(0, -t / 2, 0).multiply(at(-(x0 + x1) / 2, (y0 + y1) / 2 - h / 2, 0, 0, 1, 1, 1, 0, -Math.atan2(y1 - y0, x1 - x0))).multiply(m), { tint });
    }
    u += wide(c) + gap;
  }
}

/** Ribs down a turned thing `seg` corners round: dark in each furrow, a little light on each ridge */
export function ribbed(g: Geo, seg: number, much = 0.3): Geo {
  g.c = [];
  for (let q = 0; q < g.p.length / 3; q++) { const k = (q % seg) % 2 ? 1 - much : 1 + much * 0.25; g.c.push(k, k, k, 1); }
  return g;
}

/** A cask with its hoops, standing */
export function cask(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, colour: Color3, hoop = BROWN): void {
  const f = new Profile([[0, r * 0.8], [h * 0.5, r], [h, r * 0.8]]);
  shop.put(wood, ribbed(turn(f, 20, 2), 20, 0.16), m, { tint: colour });
  shop.put(wood, turn(new Profile([[h, r * 0.7], [h + 0.02, r * 0.7]]), 16, 1), m, { tint: between(BURNT, colour, 0.5) });
  for (const t of [0.12, 0.34, 0.66, 0.88]) shop.put(wood, turn(new Profile([[h * t - h * 0.035, f.r(h * t) + 0.04], [h * t + h * 0.035, f.r(h * t) + 0.04]]), 20, 1), m, { tint: hoop });
}

/**
 * A thing built up of level beds, each a board sawn to its own outline: `section` gives the outlines at a height, 0 at the foot and 1 at the top; `colour`
 * each bed's. `bed` m is what a board is thick, more or less; the lowest goes `sunk` m into the ground.
 */
export function strata(shop: ReliefShop, wood: Paint, m: Matrix, h: number, bed: number, seed: number, section: (t: number, k: number) => Pt[][], colour: (t: number, k: number) => Color3, sunk = 0.4, scorch = 0.07): void {
  const n = Math.max(2, Math.round(h / bed)), thick = Array.from({ length: n }, (_, k) => 0.72 + 0.56 * hash(seed + k, 23)), all = thick.reduce((a, b) => a + b, 0);
  let y = 0;
  thick.forEach((q, k) => {
    const d = (q / all) * h, t = (y + d / 2) / h, c = colour(t, k);
    y += d;
    for (const l of section(t, k)) sawnBoard(shop, wood, l, y, d * 1.02 + (k ? 0 : sunk), c, scorch, between(BURNT, c, 0.62), m);
  });
}

/** What a run of places [how far, what] gives at `t`, straight between them */
export function along(run: Pt[], t: number): number {
  let k = 1;
  while (k < run.length - 1 && t > run[k][0]) k++;
  const [a, x] = run[k - 1], [b, y] = run[k], q = Math.min(1, Math.max(0, (t - a) / (b - a || 1)));
  return x + (y - x) * q;
}

/** A rounded block's outline about a place, `hx` by `hz` m across the half, a little out of true */
export function slab(x: number, z: number, hx: number, hz: number, wild: number, seed: number, n = 22): Pt[] {
  return Array.from({ length: n }, (_, k): Pt => {
    const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3) * (1 - wild * hash(seed, k));
    return [x + c * hx * q, z + s * hz * q];
  });
}

/** Four legs leaning in from `foot` to `head` m either side, `h` m high, braced twice across every side */
export function trestle(shop: ReliefShop, wood: Paint, m: Matrix, foot: number, head: number, h: number, t: number, colour: Color3): void {
  const w = (y: number) => foot + ((head - foot) * y) / h, corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corner.forEach(([a, b], k) => {
    const [c, d] = corner[(k + 1) % 4];
    strut(shop, wood, m, [a * foot, -0.3, b * foot], [a * head, h, b * head], t, tone(colour, k));
    for (const [y0, y1] of [[0.06, 0.5], [0.54, 0.96]] as const) for (const turned of [0, 1]) {
      const [p, q] = turned ? [y1, y0] : [y0, y1];
      strut(shop, wood, m, [a * w(p * h), p * h, b * w(p * h)], [c * w(q * h), q * h, d * w(q * h)], t * 0.5, tone(colour, k + 9 + turned));
    }
  });
}

/** A round well of stones under a little roof, its bucket hanging */
export function well(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, seed: number, roof: Color3): void {
  const m = at(x, y, z, Math.atan2(-x, -z) + 0.4), grey = stain(0.72, 0.64, 0.55);
  for (let j = 0; j < 3; j++) for (let k = 0; k < 9; k++) shop.put(wood, box(r * 0.72, 0.34, 0.36), at(0, j * 0.36 - 0.06, r * 0.8).multiply(at(0, 0, 0, ((k + (j % 2) / 2) / 9) * Math.PI * 2)).multiply(m), { tint: tone(grey, seed + j * 9 + k, 0.4) });
  shop.put(wood, turn(new Profile([[0.5, r * 0.62], [0.52, r * 0.62]]), 16, 1), m, { tint: stain(0.12, 0.2, 0.26) });
  for (const s of [-1, 1]) strut(shop, wood, m, [s * r * 0.82, 0, 0], [s * r * 0.82, 2.4, 0], 0.18, BROWN);
  strut(shop, wood, m, [-r, 1.9, 0], [r, 1.9, 0], 0.16, HONEY, 7);
  strut(shop, wood, m, [0, 1.9, 0], [0, 1.2, 0], 0.05, BURNT);
  cask(shop, wood, by(m, 0, 0.86, 0), 0.22, 0.36, HONEY);
  pitched(shop, wood, at(0, 2.3, 0, 90 * DEG).multiply(m), 1.7, r * 1.9, 0.72, 0.16, roof, seed, 3);
}

export const RIGHT = 90 * DEG;
