// What stands in storeys on a carved map, where the map has a height of its own (a ramp, a platform, a terrace, a bridge): heaps of boards laid one on
// another with their sides sheer, tops that slope as the map's own ground does, blocks with their edges eased, stairs, and bridges of boards. The men walk on
// the map's own height there, so every top drawn is told that height (`high`) and lies on it to the hair. Drawn only.
import type { Color3, Matrix } from "@babylonjs/core";
import type { HeightField } from "../../terrain";
import { facing } from "../../../units/redesign/wood/shop";
import { at, box, hash, type Geo, type Paint, type Pt } from "../wood/set";
import { HONEY, by, standing, strut, tone } from "./joinery";
import { areaOf, outward, type Lay } from "./lay";
import { BURNT } from "./scenery";
import { GRAIN, type Timber } from "./table";
import { ReliefShop, between, stain, under } from "./veneer";

export type High = number | HeightField;
const upAt = (high: High, x: number, z: number): number => (typeof high === "number" ? high : high(x, z));

/** A rectangle's outline, its corners cut off `r` m from each */
export const oblong = (x0: number, x1: number, z0: number, z1: number, r = 0.25): Pt[] => [[x0 + r, z0], [x1 - r, z0], [x1, z0 + r], [x1, z1 - r], [x1 - r, z1], [x0 + r, z1], [x0, z1 - r], [x0, z0 + r]];

/** An outline with a corner of its own wherever it crosses a line of the grid: a board that slopes bends there and nowhere else, as the surface inside it does (`Lay.surface`) */
export function gridded(loop: Pt[], step = 1): Pt[] {
  return loop.flatMap((a, k): Pt[] => {
    const b = loop[(k + 1) % loop.length], cuts: number[] = [];
    for (const j of [0, 1]) for (let q = Math.floor(Math.min(a[j], b[j]) / step) + 1; q * step < Math.max(a[j], b[j]) - 1e-6; q++) { const t = (q * step - a[j]) / (b[j] - a[j]); if (t > 1e-4 && t < 1 - 1e-4) cuts.push(t); }
    return [a, ...cuts.sort((p, q) => p - q).filter((t, i, all) => !i || t - all[i - 1] > 1e-4).map((t): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])];
  });
}

// ---- heaps of boards ------------------------------------------------------------------------------------------------------------

export interface HeapLook {
  /** What a board of it is stained, counted from the lowest; and how thick one is, m, more or less */
  colour: (k: number) => Color3; bed?: number;
  /** How far a board may stand proud of its neighbours, m */
  proud?: number;
  /** The outlines run round a hole, and its walls face into it */
  hole?: boolean;
  seed: number;
}

/**
 * The sides of a heap of boards, from under a top that lies at `high` down to `foot`: no two boards quite flush, a dark seam between them, each eased at
 * its upper edge. Where the top slopes the boards are sawn off to it. They may be pointed at, as every board's side may (relief/table.ts `levelBoards`).
 */
export function heap(shop: ReliefShop, wood: Paint, loops: Pt[][], high: High, foot: number, look: HeapLook): void {
  const bed = look.bed ?? 0.9, proud = look.proud ?? 0.09;
  for (const raw of loops) {
    const loop = typeof high === "number" ? raw : gridded(raw), out = outward(loop).map(([x, z]): Pt => (look.hole ? [-x, -z] : [x, z])), ccw = areaOf(loop) > 0 !== !!look.hole, n = loop.length, tops = loop.map(([x, z]) => upAt(high, x, z) - 0.07), all = Math.max(...tops) - foot, beds = Math.max(1, Math.round(all / bed));
    const thick = Array.from({ length: beds }, (_, k) => 0.8 + 0.4 * hash(look.seed + k, 23)), sum = thick.reduce((a, b) => a + b, 0), off = (k: number) => (k >= beds ? -0.02 : proud * (hash(look.seed + k, 24) - 0.35));
    // (a strip round the heap from one height and one place out to another, its shade at either edge)
    const strip = (y1: number, o1: number, t1: number, y0: number, o0: number, t0: number, tint: Color3): void => {
      if (y0 >= Math.max(...tops)) return;
      const g: Geo = { p: [], i: [], c: [] };
      for (let k = 0; k < n; k++) {
        const e = (k + 1) % n, q = g.p.length / 3;
        if (Math.min(y0, tops[k]) >= tops[k] - 1e-5 && Math.min(y0, tops[e]) >= tops[e] - 1e-5) continue;
        for (const [j, y, o, t] of [[k, y1, o1, t1], [e, y1, o1, t1], [e, y0, o0, t0], [k, y0, o0, t0]] as const) { g.p.push(loop[j][0] + out[j][0] * o, Math.min(y, tops[j]), loop[j][1] + out[j][1] * o); g.c!.push(t, t, t, 1); }
        // (a face is seen from the side it runs anticlockwise from)
        if (ccw) g.i.push(q, q + 2, q + 1, q, q + 3, q + 2); else g.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
      if (g.i.length) shop.put(wood, g, undefined, { tint, pick: true });
    };
    let y = foot;
    thick.forEach((q, k) => {
      const d = (q / sum) * all, top = y + d, tint = look.colour(k), o = off(k);
      strip(top - 0.1, o, 1, y, o, 0.86, tint);
      strip(top - 0.03, o - 0.055, 1.12, top - 0.1, o, 1.02, tint);
      strip(top, Math.min(o, off(k + 1)) - 0.075, 0.5, top - 0.03, o - 0.055, 0.8, between(BURNT, tint, 0.45));
      y = top;
    });
  }
}

/** The top of a heap: a veneer that lies at `high`, sloping where it slopes, its rim eased over. `lay` is over 0 inside it, on the map's own grid */
export function boardTop(shop: ReliefShop, sheeted: Paint, lay: Lay, high: HeightField, board: Timber, light = GRAIN.light, level = 0): Pt[][] {
  const tint = under(board.stain, light), loops = lay.over(level);
  shop.drape(sheeted, lay.surface(level, high), board.cut, tint);
  for (const l of loops) shop.edge(sheeted, gridded(l, lay.step), (x, z) => high(x, z) + 0.01, 0.42, board.cut, tint);
  return loops;
}

// ---- blocks ----------------------------------------------------------------------------------------------------------------------

/** A block `w` wide, `h` high and `d` deep on y = 0, its edges eased by `c` m so that they catch the light */
export function eased(w: number, h: number, d: number, c = 0.1): Geo {
  const X = w / 2, Z = d / 2, g: Geo = { p: [], i: [], c: [] }, q = Math.min(c, w / 3, h / 3, d / 3), S = [-1, 1];
  // each corner is three places, one on each of its faces
  const place = (a: number, b: number, s: number, on: 0 | 1 | 2): [number, number, number] => [a * (on === 0 ? X : X - q), h / 2 + b * (on === 1 ? h / 2 : h / 2 - q), s * (on === 2 ? Z : Z - q)];
  const face = (pts: Array<[number, number, number]>, n: [number, number, number], shade: number): void => {
    const f = facing({ p: pts.flat(), i: pts.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2] }, () => n), k = g.p.length / 3;
    g.p.push(...f.p); g.i.push(...f.i.map((j) => j + k)); for (let j = 0; j < pts.length; j++) g.c!.push(shade, shade, shade, 1);
  };
  for (const s of S) {
    face([place(s, -1, -1, 0), place(s, 1, -1, 0), place(s, 1, 1, 0), place(s, -1, 1, 0)], [s, 0, 0], 1);
    face([place(-1, s, -1, 1), place(1, s, -1, 1), place(1, s, 1, 1), place(-1, s, 1, 1)], [0, s, 0], 1);
    face([place(-1, -1, s, 2), place(1, -1, s, 2), place(1, 1, s, 2), place(-1, 1, s, 2)], [0, 0, s], 1);
    for (const t of S) {
      face([place(s, t, -1, 0), place(s, t, 1, 0), place(s, t, 1, 1), place(s, t, -1, 1)], [s, t, 0], 1.1);
      face([place(s, -1, t, 0), place(s, 1, t, 0), place(s, 1, t, 2), place(s, -1, t, 2)], [s, 0, t], 1.1);
      face([place(-1, s, t, 1), place(1, s, t, 1), place(1, s, t, 2), place(-1, s, t, 2)], [0, s, t], 1.1);
      for (const u of S) face([place(s, t, u, 0), place(s, t, u, 1), place(s, t, u, 2)], [s, t, u], 1.12);
    }
  }
  return g;
}

/** The toy blocks of the campaign map's own block country, kept a shade quieter than the armies' red and blue */
export const BLOCKS = { white: stain(0.95, 0.93, 0.88), cream: stain(0.95, 0.86, 0.68), honey: stain(0.92, 0.71, 0.44), red: stain(0.8, 0.5, 0.4), blue: stain(0.5, 0.64, 0.73), sage: stain(0.66, 0.73, 0.58) };
/** What one block of a heap is painted: most are bare or white */
export const blockPaint = (seed: number): Color3 => { const q = hash(seed, 81); return tone(q < 0.42 ? BLOCKS.white : q < 0.64 ? BLOCKS.cream : q < 0.78 ? BLOCKS.honey : q < 0.87 ? BLOCKS.blue : q < 0.94 ? BLOCKS.red : BLOCKS.sage, seed, 0.1); };

/** A wall of blocks in courses, `w` wide, `h` high and `d` deep, its foot and its middle at the frame's: no two courses break at one place */
export function blockWall(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, seed: number, o: { course?: number; long?: number; paint?: (seed: number) => Color3; pick?: boolean } = {}): void {
  const rows = Math.max(1, Math.round(h / (o.course ?? 1.75))), t = h / rows, long = o.long ?? 3.6, paint = o.paint ?? blockPaint;
  for (let k = 0; k < rows; k++) for (let u = -w / 2, j = 0; w / 2 - u > 0.01; j++) {
    const s = seed * 131 + k * 17 + j * 3;
    let l = long * (0.75 + 0.55 * hash(s, 28)) * (j === 0 && k % 2 ? 0.55 : 1);
    if (w / 2 - u - l < long * 0.42) l = w / 2 - u;
    shop.put(wood, eased(l - 0.02, t - 0.02, d + (k < rows - 1 ? 0.1 * (hash(s, 29) - 0.5) : 0)), by(m, u + l / 2, k * t, 0), { tint: paint(s), pick: o.pick });
    u += l;
  }
}

/** A thing with one outline all along it, as one sees it from before it (right, up), `d` deep about the frame's middle: a wedge, an arch cut from one block */
export function prism(shop: ReliefShop, wood: Paint, m: Matrix, outline: Pt[], d: number, colour: Color3, o: { scorch?: number; pick?: boolean } = {}): void {
  standing(shop, wood, outline, d, colour, by(m, 0, 0, d / 2), { scorch: o.scorch ?? 0.07, side: colour, lip: tone(colour, 1, 0).scale(1.08), back: true, pick: o.pick });
}

// ---- bridges and stairs --------------------------------------------------------------------------------------------------------------

export interface BridgeLook {
  /** How far either side of its middle it runs, how far either side its boards reach, and how high they lie so far along it, m */
  half: number; wide: number; deck: (u: number) => number;
  /** How high the banks and the beams' own foot stand, and how high under it a man could stand at its middle */
  foot: number; clear: number;
  /** Which way it runs, radians round from x; what its boards and its beams are stained */
  way?: number; board?: Color3; beam?: Color3;
  /** Posts on either side, and how high its rail stands; 0 for none */
  posts?: number; rail?: number; seed?: number; pick?: boolean;
  /** The arch under it closed with a board of this stain, let in a little: where the ground goes on under it, a click that found its way in there would put a man on the bridge */
  dark?: Color3;
}

/** A bridge of boards laid across two beams cut to an arch, a rail either side, its middle at x, z */
export function boardBridge(shop: ReliefShop, wood: Paint, x: number, z: number, o: BridgeLook): void {
  const m = at(x, 0, z, -(o.way ?? 0)), { half, wide, deck } = o, n = Math.max(6, Math.round((half * 2) / 0.58)), step = (half * 2) / n, seed = o.seed ?? 1, board = o.board ?? HONEY, beam = o.beam ?? stain(0.56, 0.35, 0.19), rail = o.rail ?? 1.05, posts = o.posts ?? 5;
  for (let k = 0; k < n; k++) {
    const u = -half + (k + 0.5) * step, lean = Math.atan2(deck(u + 0.05) - deck(u - 0.05), 0.1);
    shop.put(wood, box(step / Math.cos(lean) - 0.05, 0.16, wide * 2 + 0.3), at(0, -0.145, 0).multiply(at(u, deck(u) + 0.01, 0, 0, 1, 1, 1, 0, lean)).multiply(m), { tint: tone(board, seed + k + 3, 0.34), pick: o.pick });
  }
  // (what they are nailed to runs on under the gaps between them: neither a click nor the eye falls through)
  const under = 16;
  for (let k = 0; k < under; k++) {
    const u = (k + 0.5 - under / 2) * ((half * 2) / under), lean = Math.atan2(deck(u + 0.05) - deck(u - 0.05), 0.1);
    shop.put(wood, box((half * 2) / under / Math.cos(lean) + 0.04, 0.08, wide * 2), at(0, -0.2, 0).multiply(at(u, deck(u) - 0.05, 0, 0, 1, 1, 1, 0, lean)).multiply(m), { tint: beam, pick: o.pick });
  }
  const arch = half * 0.8, over = Array.from({ length: 17 }, (_, k): Pt => { const u = -half + (k / 16) * half * 2; return [u, deck(u) + 0.05]; }), below = Array.from({ length: 15 }, (_, k): Pt => { const a = (k / 14) * Math.PI; return [Math.cos(a) * arch, o.foot + Math.sin(a) * o.clear]; });
  for (const s of [-1, 1]) {
    const side = at(0, 0, 0, s < 0 ? Math.PI : 0).multiply(m), out = wide + 0.2;
    // (seen from its own side the frame's right is -x, or x: the deck is asked by the place it lies over)
    const deckAt = (u: number) => deck(s < 0 ? u : -u);
    standing(shop, wood, [...over.map(([u]): Pt => [u, deckAt(u) + 0.05]), [half, o.foot - 0.1], ...below, [-half, o.foot - 0.1]], 0.26, beam, by(side, 0, 0, out), { back: true, pick: o.pick });
    if (o.dark) standing(shop, wood, [...below].reverse(), 0.1, o.dark, by(side, 0, 0, out - 0.3), { back: true, pick: o.pick });
    if (!rail) continue;
    const place = Array.from({ length: posts }, (_, k) => (k / (posts - 1) - 0.5) * 2 * (half - 0.35));
    place.forEach((u, k) => {
      const y = deckAt(u);
      strut(shop, wood, side, [u, y - 0.3, out - 0.05], [u, y + rail, out - 0.05], 0.24, tone(board, seed + k + 20, 0.3));
      if (k) for (const up of [rail * 0.44, rail * 0.84]) { const p = place[k - 1]; strut(shop, wood, side, [p, deckAt(p) + up, out - 0.05], [u, y + up, out - 0.05], 0.13, beam); }
    });
  }
}

/** Steps from `low` up to `high` m, `w` wide: they rise away from whoever stands before the frame, the lowest at its own place, `run` m deep in all */
export function steps(shop: ReliefShop, wood: Paint, m: Matrix, w: number, low: number, high: number, run: number, colour: Color3, seed: number, o: { rise?: number; pick?: boolean } = {}): void {
  const n = Math.max(1, Math.round((high - low) / (o.rise ?? 0.3))), rise = (high - low) / n, deep = run / n;
  for (let k = 0; k < n; k++) shop.put(wood, eased(w, rise * (k + 1) - 0.01 + 0.2, deep + 0.03, 0.05), by(m, 0, low - 0.2, -(k + 0.5) * deep), { tint: tone(colour, seed + k, 0.2), pick: o.pick });
}
