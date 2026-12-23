// A child's box of bricks, for the maps of the block country (the simulations): boards let into one another as a floor of squares, wedges sprung into an
// arch with a key at its crown, turned pillars, stacks left standing by whoever was building, and isles of boards for them to stand on. All of it is cut
// from the one stained wood and told its colour (relief/veneer.ts), in frames as the joinery's are: y up, z toward whoever looks, `u` to that one's right.
// The heaps, the blocks and the plank bridges are relief/storeys.ts. Drawn only.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import type { HeightField } from "../../terrain";
import { facing, grid, spline } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { by, strut, tone } from "./joinery";
import { areaOf, outside, outward } from "./lay";
import { arched, pennant } from "./masonry";
import { BURNT, sawnBoard } from "./scenery";
import { BLOCKS, blockPaint, blockWall, eased, gridded, heap, oblong, prism, type HeapLook } from "./storeys";
import { TABLE } from "./table";
import { ReliefShop, between, stain, type Sheet } from "./veneer";

/** The boards of a heap from the sea up: mostly pale, one here and there of another stain. `salt` shuffles them, so that no two maps are of one heap */
export const pale = (salt = 0) => (k: number): Color3 => tone((k + salt) % 9 === 4 ? BLOCKS.blue : (k + salt) % 9 === 7 ? BLOCKS.red : hash(k + salt, 82) < 0.34 ? BLOCKS.honey : hash(k + salt, 82) < 0.64 ? BLOCKS.cream : BLOCKS.white, k + salt, 0.14);

/** Lays a sea deeper than the bench under the table is low: the bench goes down with it, and comes back up for whoever is next */
export function sunken(foot: number, lay: () => void): void {
  const was = TABLE.foot;
  TABLE.foot = foot;
  try { lay(); } finally { TABLE.foot = was; }
}

/** How high each board of a heap lies, from its foot up: where `heap` (relief/storeys.ts) parts one from the next, for a slope sawn down through them to show the same boards as its sides do */
export function parted(top: number, foot: number, look: { bed?: number; seed: number }): Array<[from: number, to: number]> {
  const all = top - 0.07 - foot, thick = Array.from({ length: Math.max(1, Math.round(all / (look.bed ?? 0.9))) }, (_, k) => 0.8 + 0.4 * hash(look.seed + k, 23)), sum = thick.reduce((a, b) => a + b, 0);
  let y = foot;
  return thick.map((q): [number, number] => [y, (y += (q / sum) * all)]);
}

/**
 * The sides of a heap whose boards are bent to the ground over them (`heap` in relief/storeys.ts lays its boards level and saws them off to the slope):
 * every one lies as the top does, so its edge runs up one flank of a hill and down the other. From under a top that lies at `high` down to `foot`, the
 * colours counted from the top. They may be pointed at, as every board's side may.
 */
export function bent(shop: ReliefShop, wood: Paint, loops: Pt[][], high: HeightField, foot: number, look: HeapLook): void {
  const bed = look.bed ?? 0.8, proud = look.proud ?? 0.09;
  for (const raw of loops) {
    const loop = gridded(raw), out = outward(loop), ccw = areaOf(loop) > 0, n = loop.length, tops = loop.map(([x, z]) => high(x, z) - 0.07), all = Math.max(...tops) - foot, off = (k: number): number => (k < 0 ? -0.02 : proud * (hash(look.seed + k, 24) - 0.35));
    // (a strip round the heap from one depth under its top and one place out to another, its shade at either edge)
    const strip = (d1: number, o1: number, t1: number, d0: number, o0: number, t0: number, tint: Color3): void => {
      const g: Geo = { p: [], i: [], c: [] };
      for (let k = 0; k < n; k++) {
        const e = (k + 1) % n, q = g.p.length / 3;
        if (tops[k] - d1 <= foot + 1e-5 && tops[e] - d1 <= foot + 1e-5) continue;
        for (const [j, d, o, t] of [[k, d1, o1, t1], [e, d1, o1, t1], [e, d0, o0, t0], [k, d0, o0, t0]] as const) { g.p.push(loop[j][0] + out[j][0] * o, Math.max(foot, tops[j] - d), loop[j][1] + out[j][1] * o); g.c!.push(t, t, t, 1); }
        if (ccw) g.i.push(q, q + 2, q + 1, q, q + 3, q + 2); else g.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
      if (g.i.length) shop.put(wood, g, undefined, { tint, pick: true });
    };
    for (let k = 0, d = 0; d < all; k++) {
      const t = bed * (0.8 + 0.4 * hash(look.seed + k, 23)), o = off(k), tint = look.colour(k);
      strip(d, Math.min(o, off(k - 1)) - 0.075, 0.5, d + 0.03, o - 0.055, 0.8, between(BURNT, tint, 0.45));
      strip(d + 0.03, o - 0.055, 1.12, d + 0.1, o, 1.02, tint);
      strip(d + 0.1, o, 1, d + t, o, 0.86, tint);
      d += t;
    }
  }
}

// ---- what is let into a floor ------------------------------------------------------------------------------------------------------

/** What to lay over a board stained `from` for it to look stained `to`, `much` of it, on the sheet printed over it */
export const dye = (from: Color3, to: Color3, much = 1): string => { const q = (a: number, b: number): number => Math.round(255 * Math.min(1, Math.sqrt(b / Math.max(a, 1e-4)))); return `rgba(${q(from.r, to.r)},${q(from.g, to.g)},${q(from.b, to.b)},${much})`; };

/** Squares over a rectangle, `side` m across and `deep`, those of the one colour and those of the other */
export function squares(x0: number, x1: number, z0: number, z1: number, side: number, deep = side): [Pt[][], Pt[][]] {
  const out: [Pt[][], Pt[][]] = [[], []];
  for (let x = x0, i = 0; x < x1 - 0.01; x += side, i++) for (let z = z0, j = 0; z < z1 - 0.01; z += deep, j++) out[(i + j) % 2].push([[x, z], [Math.min(x1, x + side), z], [Math.min(x1, x + side), Math.min(z1, z + deep)], [x, Math.min(z1, z + deep)]]);
  return out;
}
/** Of each square the one that stands on its corner within it, reaching `much` of the way to its sides */
export const lozenges = (cells: Pt[][], much = 1): Pt[][] => cells.map(([[x0, z0], , [x1, z1]]): Pt[] => { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, a = ((x1 - x0) / 2) * much, b = ((z1 - z0) / 2) * much; return [[x - a, z], [x, z - b], [x + a, z], [x, z + b]]; });
/** A star of `ways` points about a place, its long corners `r` m out and the ones between them `r` times `waist`, turned by `ry` */
export const star = (x: number, z: number, r: number, ways: number, waist: number, ry = 0): Pt[] => Array.from({ length: ways * 2 }, (_, k): Pt => { const a = ry + (k / ways) * Math.PI, q = k % 2 ? r * waist : r; return [x + Math.sin(a) * q, z + Math.cos(a) * q]; });
/** A ring about a place, as its two outlines: laid together they are filled between */
export const hoop = (x: number, z: number, r: number, wide: number, n = 72): Pt[][] => [r, r - wide].map((q, i) => Array.from({ length: n }, (_, k): Pt => { const a = ((i ? n - k : k) / n) * Math.PI * 2; return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }));

/** A frame round a rectangle, as its two outlines */
export const frame = (x0: number, x1: number, z0: number, z1: number, wide: number): Pt[][] => [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [[x0 + wide, z0 + wide], [x0 + wide, z1 - wide], [x1 - wide, z1 - wide], [x1 - wide, z0 + wide]]];

/** The strokes a figure is made of, each from one place to another, across and up, 0 to 1 */
const FIGURES: Array<Array<[number, number, number, number]>> = [
  [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]], [[0.5, 0, 0.5, 1], [0.12, 1, 0.5, 1], [0.12, 0, 0.88, 0]], [[0, 1, 1, 1], [1, 0.5, 1, 1], [0, 0.5, 1, 0.5], [0, 0, 0, 0.5], [0, 0, 1, 0]], [[0, 1, 1, 1], [1, 0, 1, 1], [0.2, 0.5, 1, 0.5], [0, 0, 1, 0]],
  [[0, 0.42, 0, 1], [0, 0.42, 1, 0.42], [1, 0, 1, 1]], [[0, 1, 1, 1], [0, 0.5, 0, 1], [0, 0.5, 1, 0.5], [1, 0, 1, 0.5], [0, 0, 1, 0]], [[0, 1, 1, 1], [0, 0, 0, 1], [0, 0.5, 1, 0.5], [1, 0, 1, 0.5], [0, 0, 1, 0]], [[0, 1, 1, 1], [1, 0, 1, 1]],
  [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0.5, 1, 0.5], [0, 0, 1, 0]], [[0, 1, 1, 1], [0, 0.5, 0, 1], [0, 0.5, 1, 0.5], [1, 0, 1, 1], [0, 0, 1, 0]],
];
/** A number let into a floor about a place, its figures `h` m high, to be read from the side one looks from */
export function figures(word: string, x: number, z: number, h: number): Pt[][] {
  const w = h * 0.6, t = h * 0.18, step = w + h * 0.22;
  return [...word].flatMap((c, k) => FIGURES[+c].map(([a, b, d, e]): Pt[] => {
    const x0 = x + (k - (word.length - 1) / 2) * step - w / 2, z0 = z - h / 2, [p, q, r, s] = [x0 + a * (w - t), x0 + d * (w - t) + t, z0 + b * (h - t), z0 + e * (h - t) + t];
    return [[p, r], [q, r], [q, s], [p, s]];
  }));
}

/** As bright as a sheet is where nothing has been drawn on it (relief/veneer.ts) */
const BARE = "rgb(219,219,219)";
/** Pieces let into a board under its printed sheet: which way their grain runs, what they are stained, how much of their grain shows and how broad the seam about each is, m; `anew` where they are let into others, which are cut away under them */
export interface Inlay { cells: Pt[][]; run?: number; dye?: string; much?: number; seam?: number; anew?: boolean }
export function inlay(print: Sheet, tile: HTMLCanvasElement, sets: Inlay[]): void {
  const { ctx } = print;
  ctx.save();
  ctx.lineJoin = "miter";
  sets.forEach(({ cells, run = 0, dye: stained, much = 0.36, seam = 0.09, anew }, k) => {
    const grain = ctx.createPattern(tile, "repeat")!;
    grain.setTransform(new DOMMatrix().translateSelf(k * 13, k * 29).rotateSelf((run * 180) / Math.PI).scaleSelf(46 / tile.width, 20 / tile.height));
    ctx.beginPath();
    for (const l of cells) { l.forEach((p, j) => (j ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); }
    if (anew) { ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = BARE; ctx.fill(); }
    ctx.globalCompositeOperation = "multiply";
    if (stained) { ctx.fillStyle = stained; ctx.fill(); }
    ctx.globalAlpha = much; ctx.fillStyle = grain; ctx.fill();
    ctx.globalAlpha = 1;
    if (seam) { ctx.strokeStyle = "rgba(96,78,60,0.5)"; ctx.lineWidth = seam; ctx.stroke(); }
  });
  ctx.restore();
}

// ---- what is built of blocks -------------------------------------------------------------------------------------------------------

/** An arch to be sprung from wedges: how far either side of the frame's middle its opening reaches and how high it is, how thick the ring and how deep, and how many wedges (an odd number: the middle one is the key) */
export interface Vault { half: number; rise: number; thick: number; deep: number; n: number; paint: (k: number) => Color3; key?: Color3; pick?: boolean }
export function vault(shop: ReliefShop, wood: Paint, m: Matrix, o: Vault): void {
  // (every wedge as long as the next along the curve, which is no circle)
  const steps = 300, on = (t: number, out: number): Pt => { const c = Math.cos(t) / o.half, s = Math.sin(t) / o.rise, l = Math.hypot(c, s); return [Math.cos(t) * o.half + (c / l) * out, Math.sin(t) * o.rise + (s / l) * out]; };
  const run = [0];
  for (let k = 1; k <= steps; k++) { const a = on(((k - 1) / steps) * Math.PI, 0), b = on((k / steps) * Math.PI, 0); run.push(run[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const along = (s: number): number => { let k = 1; while (k < steps && run[k] < s) k++; return ((k - 1 + (s - run[k - 1]) / (run[k] - run[k - 1])) / steps) * Math.PI; };
  for (let k = 0; k < o.n; k++) {
    const mid = k === (o.n - 1) / 2, a = along((k / o.n) * run[steps] + 0.025), b = along(((k + 1) / o.n) * run[steps] - 0.025), c = (a + b) / 2, thick = o.thick * (mid ? 1.22 : 1.18 - 0.18 * Math.sin(c));
    prism(shop, wood, m, [on(a, thick), on(c, thick), on(b, thick), on(b, mid ? -0.18 : 0), on(c, mid ? -0.18 : 0), on(a, mid ? -0.18 : 0)], o.deep + (mid ? 0.5 : 0), mid ? o.key ?? BLOCKS.honey : o.paint(k), { pick: o.pick, scorch: 0.08 });
  }
}

/** A child's rainbow: arches standing one inside another, `r` m the outermost's half across and `thick` m each, `deep` m from front to back, no two of them quite flush */
export function rainbow(shop: ReliefShop, wood: Paint, m: Matrix, r: number, thick: number, deep: number, colours: Color3[], seed: number): void {
  const n = 44, arc = (q: number): Pt[] => Array.from({ length: n + 1 }, (_, k): Pt => [Math.cos((k / n) * Math.PI) * q, Math.sin((k / n) * Math.PI) * q]);
  colours.forEach((c, k) => prism(shop, wood, by(m, 0, 0, (hash(seed + k, 34) - 0.5) * 0.7), [...arc(r - k * thick), ...arc(r - (k + 1) * thick + 0.07).reverse()], deep, c, { scorch: 0.14 }));
}

/** How high over its springing the outside of a vault stands `u` m from its middle */
export const overVault = (o: Vault, u: number): number => (o.rise + o.thick) * Math.sqrt(Math.max(0, 1 - (u / (o.half + o.thick * 1.12)) ** 2));

/** A roof of four slopes over `w` by `d` m, coming to a point `h` m up: rows of boards lapped one on another, a ball on the top. Its foot is the frame's */
export function hipped(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, h: number, colour: Color3, seed: number, rows = 4): void {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  shop.put(wood, eased(w + 0.34, 0.2, d + 0.34, 0.06), at(0, -0.12, 0).multiply(m), { tint: tone(colour, seed, 0.1).scale(0.8) });
  for (let k = 0; k < rows; k++) {
    const [a, b] = [k / rows, (k + 1) / rows], out = 0.1, g: Geo = { p: [], i: [] };
    corners.forEach(([p, q], j) => {
      const [r, s] = corners[(j + 1) % 4], e = g.p.length / 3, X = (w / 2) * (1 - a) + out, Z = (d / 2) * (1 - a) + out, x = (w / 2) * (1 - b) + 0.02, z = (d / 2) * (1 - b) + 0.02;
      g.p.push(p * X, h * a - 0.06, q * Z, r * X, h * a - 0.06, s * Z, r * x, h * b, s * z, p * x, h * b, q * z);
      g.i.push(e, e + 1, e + 2, e, e + 2, e + 3);
    });
    shop.put(wood, facing(g, (x, _y, z) => [x, 0, z]), m, { tint: tone(colour, seed * 7 + k, 0.26) });
  }
  shop.put(wood, ballGeo(0.14 + 0.05 * Math.min(w, d), 12), at(0, h + 0.06, 0).multiply(m), { tint: BLOCKS.honey });
}

/** Teeth along the edge of a wall, from one place in the frame to another: `size` is how wide, high and deep each is, and they are of two stains by turns */
export function teeth(shop: ReliefShop, wood: Paint, m: Matrix, u0: number, u1: number, v: number, out: number, size: [number, number, number] = [1.2, 1.05, 0.8], stains: [Color3, Color3] = [BLOCKS.white, BLOCKS.honey]): void {
  const n = Math.max(2, Math.round((u1 - u0) / (size[0] * 2.05))), step = (u1 - u0) / n;
  for (let k = 0; k < n; k++) shop.put(wood, eased(...size), by(m, u0 + (k + 0.5) * step, v, out), { tint: tone(stains[k % 2], k, 0.1) });
}

/** The top of a thick wall as the heads of the blocks it is built of: `long` m of it along the frame and `wide` across, at height `v`; no two joints abreast and none of them quite level. `paint` is told which row a block lies in */
export function paved(shop: ReliefShop, wood: Paint, m: Matrix, long: number, wide: number, v: number, seed: number, o: { rows?: number; block?: number; paint?: (seed: number, row: number, rows: number) => Color3; pick?: boolean } = {}): void {
  const rows = o.rows ?? Math.max(1, Math.round(wide / 2.6)), t = wide / rows, len = o.block ?? 3.8, paint = o.paint ?? blockPaint;
  for (let k = 0; k < rows; k++) for (let u = -long / 2, j = 0; long / 2 - u > 0.01; j++) {
    const s = seed * 131 + k * 17 + j * 3;
    let l = len * (0.72 + 0.56 * hash(s, 28)) * (j === 0 && k % 2 ? 0.55 : 1);
    if (long / 2 - u - l < len * 0.42) l = long / 2 - u;
    shop.put(wood, eased(l - 0.03, 0.5, t - 0.03, 0.09), by(m, u + l / 2, v - 0.5 - 0.1 * hash(s, 30), (k + 0.5) * t - wide / 2), { tint: paint(s, k, rows), pick: o.pick });
    u += l;
  }
}

/** How a tower of blocks is finished: under a roof so high, or toothed; what its roof, its blocks and its head are stained; how high its courses are and how long its blocks */
export interface TowerLook { roof?: number; tint?: Color3; paint?: (seed: number) => Color3; trim?: Color3; course?: number; long?: number; pick?: boolean }
/** A square tower of blocks, every course laid across the one below it, `w` m across and `h` high to a head that stands out over it. Says how high its top is */
export function blockTower(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, seed: number, o: TowerLook = {}): number {
  const rows = Math.max(1, Math.round(h / (o.course ?? 1.9))), t = h / rows;
  for (let k = 0; k < rows; k++) blockWall(shop, wood, at(0, k * t, 0, k % 2 ? 90 * DEG : 0).multiply(m), w, t, w, seed + k * 3, { course: t, long: o.long ?? w * 0.6, paint: o.paint, pick: o.pick });
  const head = w + Math.min(1.1, w * 0.22), trim = o.trim ?? BLOCKS.white;
  shop.put(wood, eased(head, 0.5, head, 0.12), at(0, h, 0).multiply(m), { tint: trim, pick: o.pick });
  if (o.roof) { hipped(shop, wood, at(0, h + 0.62, 0).multiply(m), head - 0.1, head - 0.1, o.roof, o.tint ?? BLOCKS.blue, seed, Math.max(3, Math.round(o.roof / 0.95))); return h + 0.62 + o.roof; }
  for (let q = 0; q < 4; q++) teeth(shop, wood, at(0, h + 0.5, 0, q * 90 * DEG).multiply(m), -head / 2 + 0.1, head / 2 - 0.1, 0, head / 2 - 0.36, [w * 0.17, 0.95, 0.66], [trim, o.tint ?? BLOCKS.honey]);
  return h + 1.45;
}

/** Walls of blocks round a rectangle, their outer faces on its sides, `skin` m thick, from one height up to another: the near one, the far, the left and the right, or those of them that are said */
export function walled(shop: ReliefShop, wood: Paint, [x0, x1, z0, z1]: [number, number, number, number], y0: number, y1: number, skin: number, seed: number, look: { course?: number; long?: number; paint?: (seed: number) => Color3; pick?: boolean }, sides = "nflr"): void {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, half = skin / 2;
  for (const [key, m, w] of [["n", at(x, y0, z0 + half, Math.PI), x1 - x0], ["f", at(x, y0, z1 - half), x1 - x0], ["l", at(x0 + half, y0, z, -90 * DEG), z1 - z0 - skin * 1.8], ["r", at(x1 - half, y0, z, 90 * DEG), z1 - z0 - skin * 1.8]] as const) if (sides.includes(key)) blockWall(shop, wood, m, w, y1 - y0, skin, seed + key.charCodeAt(0), look);
}

/** Blocks laid end to end along the edge of a way, `wide` and `tall` m, each lying as the way does under it (`high`) */
export function kerb(shop: ReliefShop, wood: Paint, run: Pt[], high: HeightField, seed: number, o: { wide?: number; tall?: number; long?: number; paint?: (seed: number) => Color3 } = {}): void {
  for (let j = 0; j < run.length - 1; j++) {
    const [[x0, z0], [x1, z1]] = [run[j], run[j + 1]], all = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(all / (o.long ?? 2.4))), way = -Math.atan2(z1 - z0, x1 - x0);
    for (let k = 0; k < n; k++) {
      const [a, b] = [k / n, (k + 1) / n].map((t) => high(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)), t = (k + 0.5) / n, l = Math.hypot(all / n, b - a), s = seed + j * 50 + k;
      shop.put(wood, eased(l - 0.04, (o.tall ?? 0.75) + 0.2 + 0.08 * hash(s, 42), o.wide ?? 0.56), at(x0 + (x1 - x0) * t, (a + b) / 2 - 0.2, z0 + (z1 - z0) * t, way, 1, 1, 1, 0, Math.atan2(b - a, all / n)), { tint: (o.paint ?? blockPaint)(s), pick: true });
    }
  }
}

/** A window with a round head in a wall, its frame white: `w` by `h` m of dark glass, its foot at a place on the wall's face */
export function light(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number): void {
  prism(shop, wood, by(m, 0, -0.14, 0), arched(w + 0.34, h + 0.3), 0.18, BLOCKS.white, { scorch: 0.04 });
  prism(shop, wood, by(m, 0, 0, 0.05), arched(w, h), 0.18, PANE, { scorch: 0.03 });
}

/** A round shield on a wall, `r` m across the half: a honey rim, a white star on a field of its own colour */
export function crest(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, r: number, field: Color3): void {
  const disc = (q: number, d: number, tint: Color3): void => { shop.put(satin, turn(new Profile([[0, q], [d - 0.05, q], [d, q - 0.05]]), 28, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint }); };
  disc(r, 0.24, BLOCKS.honey); disc(r * 0.86, 0.32, field);
  prism(shop, wood, by(m, 0, 0, 0.32), star(0, 0, r * 0.68, 5, 0.42), 0.14, BLOCKS.white, { scorch: 0.04 });
}

/** How a round tower is finished: the two stains its drums are of by turns, its cone, how high and what stained (without one, teeth), how far it tapers away under its frame where it hangs on a wall, and its windows: which way each looks, degrees from the frame's front, and how high up */
export interface TurretLook { drums?: [Color3, Color3]; roof?: number; tint?: Color3; taper?: number; lights?: Array<[way: number, up: number]>; drum?: number }
/** A round tower of drums turned on the lathe and set one on another, `r` m across the half and `h` high to its head. Says how high its top is */
export function turret(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, r: number, h: number, o: TurretLook = {}): number {
  const n = Math.max(1, Math.round(h / (o.drum ?? r * 1.15))), t = h / n, drums = o.drums ?? [BLOCKS.white, BLOCKS.cream], R = r * 1.12 + 0.14;
  if (o.taper) shop.put(wood, turn(new Profile([[-o.taper, 0.12], [-o.taper * 0.62, r * 0.5], [-0.12, r * 0.95], [0, r * 0.95]]), 26, 1), m, { tint: BLOCKS.honey });
  for (let k = 0; k < n; k++) shop.put(wood, turn(new Profile([[k * t + 0.01, r - 0.09], [k * t + 0.1, r], [(k + 1) * t - 0.1, r], [(k + 1) * t - 0.01, r - 0.09]]), 26, 1), at(0, 0, 0, k * 1.9).multiply(m), { tint: tone(drums[k % 2], k + 3, 0.12) });
  shop.put(wood, turn(new Profile([[h - 0.02, r - 0.05], [h + 0.3, R], [h + 0.72, R], [h + 0.8, R - 0.08]]), 28, 1), m, { tint: BLOCKS.white });
  for (const [way, up] of o.lights ?? []) light(shop, wood, by(at(0, 0, 0, way * DEG).multiply(m), 0, up, r), Math.min(0.9, r * 0.42), Math.min(1.9, r * 0.9));
  if (!o.roof) {
    const k = Math.max(6, Math.round(R * 2.5));
    for (let j = 0; j < k; j++) shop.put(wood, eased((R * 6.28) / k * 0.56, 0.85, 0.56), by(at(0, 0, 0, (j / k) * Math.PI * 2).multiply(m), 0, h + 0.76, R - 0.3), { tint: tone(j % 2 ? BLOCKS.white : BLOCKS.cream, j, 0.1) });
    return h + 1.6;
  }
  // (the cone is one piece, glossy, with two grooves turned in it)
  const q = R + 0.3, c = (u: number): [number, number] => [h + 0.8 + o.roof! * u, q * (1 - u)], tint = o.tint ?? BLOCKS.blue;
  for (const [a, b, k] of [[0, 0.36, 0], [0.37, 0.68, 1], [0.69, 0.985, 2]]) { const [y0, r0] = c(a), [y1, r1] = c(b); shop.put(satin, turn(new Profile([[y0, r0 - 0.12], [y0 + 0.02, r0], [y1, r1]]), 28, 1), m, { tint: tone(tint, k + 5, 0.12) }); }
  shop.put(satin, ballGeo(0.13 + r * 0.07, 12), at(0, h + 0.8 + o.roof, 0).multiply(m), { tint: BLOCKS.honey });
  return h + 0.8 + o.roof;
}

/** A tent of the turner's: a skirt and a cone in stripes, its way in dark, a pennant on it */
export function tent(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, r: number, h: number, colour: Color3): void {
  const parts: Array<[y0: number, r0: number, y1: number, r1: number, tint: Color3]> = [[0, r, h * 0.34, r * 0.93, BLOCKS.white], [h * 0.34, r * 1.12, h * 0.6, r * 0.62, colour], [h * 0.6, r * 0.62, h * 0.8, r * 0.28, BLOCKS.white], [h * 0.8, r * 0.28, h, 0.05, colour]];
  for (const [y0, r0, y1, r1, tint] of parts) shop.put(satin, turn(new Profile([[y0, r0 - 0.04], [y0 + 0.02, r0], [y1, r1]]), 24, 1), m, { tint });
  prism(shop, wood, by(m, 0, 0, r * 0.94), [[-r * 0.34, 0], [r * 0.34, 0], [0, h * 0.32]], 0.2, PANE, { scorch: 0.03 });
  pennant(shop, wood, at(0, h, 0).multiply(m), 1.8, 1.7, colour);
}

/** A siege tower on wheels: storeys of blocks, a bridge let down from its head toward whoever stands before it, a roof of four slopes */
export function siegeTower(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, colour: Color3, seed: number): void {
  shop.put(wood, eased(w + 1.4, 0.7, w + 1), by(m, 0, 0.9, 0), { tint: BLOCKS.honey });
  for (const s of [-1, 1]) for (const u of [-1, 1]) wheel(shop, wood, by(m, u * w * 0.42, 1, s * (w / 2 + 0.5), s < 0 ? Math.PI : 0), 1, BLOCKS.cream);
  for (let k = 0, n = Math.max(2, Math.round(h / 2.6)); k < n; k++) {
    const t = h / n, q = w * (1 - k * 0.06), y = 1.6 + k * t;
    shop.put(wood, eased(q, t - 0.34, q), by(m, 0, y, 0), { tint: tone(k % 2 ? BLOCKS.cream : colour, seed + k, 0.1) });
    shop.put(wood, eased(q + 0.4, 0.34, q + 0.4, 0.08), by(m, 0, y + t - 0.34, 0), { tint: BLOCKS.honey });
    if (k) for (const u of [-0.24, 0.24]) light(shop, wood, by(m, u * q, y + 0.4, q / 2), 0.6, 1.2);
  }
  shop.put(wood, eased(w * 0.7, 0.24, w * 0.9, 0.06), by(m, 0, 1.4 + h, w * 0.86, 0, 0.32), { tint: BLOCKS.honey });
  for (const u of [-1, 1]) for (const o of [-1, 1]) shop.put(wood, box(0.3, 2.2, 0.3), by(m, u * w * 0.34, 1.6 + h, o * w * 0.34), { tint: BLOCKS.honey });
  hipped(shop, wood, by(m, 0, 3.9 + h, 0), w, w, w * 0.62, colour, seed + 9, 3);
}

/** A pillar turned with a foot and a head, `r` m across the half and `h` high */
export function pillar(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, colour: Color3): void {
  const f = Math.min(r * 1.1, h * 0.16);
  shop.put(wood, turn(new Profile([[0, r * 1.42], [f, r * 1.42], [f * 1.12, r * 1.06], [h - f * 1.15, r * 0.94], [h - f, r * 1.36], [h, r * 1.36]]), 18, 1), m, { tint: colour });
}

/** A flight of stairs cut from one block, `d` m wide: it rises to the right of whoever stands before the frame, from its foot at the frame's own place, `run` m along and `rise` m up; its front face is at the frame's */
export function flight(shop: ReliefShop, wood: Paint, m: Matrix, run: number, rise: number, d: number, colour: Color3, step = 0.36): void {
  const n = Math.max(1, Math.round(rise / step)), saw = Array.from({ length: n }, (_, k): Pt[] => [[((n - k) / n) * run, ((n - k) / n) * rise], [((n - k - 1) / n) * run, ((n - k) / n) * rise]]).flat();
  prism(shop, wood, by(m, 0, 0, -d / 2), [[0, 0], [run, 0], ...saw], d, colour, { scorch: 0.05 });
  // (a board on every tread, a shade lighter than the block)
  for (let k = 0; k < n; k++) shop.put(wood, eased(run / n + 0.05, 0.07, d + 0.08, 0.02), by(m, ((k + 0.5) / n) * run, ((k + 1) / n) * rise - 0.02, -d / 2), { tint: tone(BLOCKS.white, k, 0.12) });
}

/** A block with a round way cut out of its foot, `r` m either side of its middle, as one sees it from before it */
export const archBlock = (w: number, h: number, r: number, n = 18): Pt[] => [[-w / 2, 0], [-r, 0], ...Array.from({ length: n - 1 }, (_, k): Pt => { const a = Math.PI * (1 - (k + 1) / n); return [Math.cos(a) * r, Math.sin(a) * r]; }), [r, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
/** A gateway: the one block with a way through it, laid on two, a wedge on its head */
export function gateway(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, stains: [legs: Color3, arch: Color3, head: Color3]): void {
  const r = w * 0.27, legs = h * 0.4;
  for (const s of [-1, 1]) shop.put(wood, eased(w / 2 - r, legs, d), by(m, (s * (w / 2 + r)) / 2, 0, 0), { tint: stains[0] });
  prism(shop, wood, by(m, 0, legs, 0), archBlock(w, h - legs, r), d, stains[1]);
  shop.put(wood, eased(w + 0.5, 0.36, d + 0.5, 0.1), by(m, 0, h, 0), { tint: BLOCKS.white });
  prism(shop, wood, by(m, 0, h + 0.36, 0), [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, w * 0.26]], d, stains[2]);
}

/** What a house of blocks is stained, and what lies on it: a wedge with its ridge along the front or its gable to it, four slopes, or nothing yet */
export interface HouseLook { body?: Color3; roof?: Color3; kind?: "ridge" | "gable" | "hip" | "bare" }
const PANE = stain(0.26, 0.36, 0.44);
/** A house of a few blocks, `w` m wide, `d` deep and `h` high to its eaves, one block to a storey, its door and windows on the side toward one */
export function toyHouse(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, h: number, seed: number, o: HouseLook = {}): void {
  const storeys = Math.max(1, Math.round(h / 2.9)), t = h / storeys, body = o.body ?? [BLOCKS.white, BLOCKS.cream, BLOCKS.honey, BLOCKS.cream, BLOCKS.white][Math.floor(hash(seed, 91) * 5)], roof = o.roof ?? [BLOCKS.red, BLOCKS.blue, BLOCKS.sage, BLOCKS.red][Math.floor(hash(seed, 92) * 4)], kind = o.kind ?? (["ridge", "gable", "hip"] as const)[Math.floor(hash(seed, 93) * 3)];
  const n = Math.max(1, Math.round(w / 2.3)), step = w / n, way = Math.floor(hash(seed, 94) * n), rise = Math.min(w, d) * 0.42;
  for (let k = 0; k < storeys; k++) {
    shop.put(wood, eased(w, t - 0.02, d), at(0, k * t, 0, (hash(seed + k, 95) - 0.5) * 0.05).multiply(m), { tint: tone(k % 2 ? between(body, BLOCKS.white, 0.5) : body, seed + k, 0.12) });
    for (let j = 0; j < n; j++) { const u = (j + 0.5) * step - w / 2, isDoor = !k && j === way; shop.put(wood, box(isDoor ? 1.3 : 1.05, isDoor ? 2.1 : 1.25, 0.16), by(m, u, k * t + (isDoor ? 0 : 0.95), d / 2), { tint: BLOCKS.white }); shop.put(wood, box(isDoor ? 0.95 : 0.72, isDoor ? 1.9 : 0.92, 0.2), by(m, u, k * t + (isDoor ? 0 : 1.1), d / 2 + 0.02), { tint: isDoor ? roof.scale(0.7) : PANE }); }
  }
  if (kind === "ridge") prism(shop, wood, at(0, h, 0, 90 * DEG).multiply(m), [[-d / 2 - 0.35, 0], [d / 2 + 0.35, 0], [0, rise]], w + 0.5, roof);
  else if (kind === "gable") prism(shop, wood, at(0, h, 0).multiply(m), [[-w / 2 - 0.35, 0], [w / 2 + 0.35, 0], [0, rise]], d + 0.5, roof);
  else if (kind === "hip") hipped(shop, wood, at(0, h + 0.1, 0).multiply(m), w + 0.5, d + 0.5, rise * 1.2, roof, seed, 3);
  if (kind === "ridge" && hash(seed, 96) < 0.6) shop.put(wood, eased(0.8, rise + 0.7, 0.8, 0.08), by(m, w * 0.28, h, -d * 0.12), { tint: BLOCKS.honey });
}

/** A round hall: steps, a ring of pillars, and a half ball for its roof, `r` m across the half */
export function rotunda(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, r: number, h: number, dome: Color3): void {
  for (const [k, q] of [1.24, 1.12].entries()) shop.put(wood, turn(new Profile([[k * 0.35, r * q], [k * 0.35 + 0.35, r * q]]), 32, 1), m, { tint: k ? BLOCKS.white : BLOCKS.cream });
  shop.put(wood, turn(new Profile([[0.7, r * 0.66], [h, r * 0.66]]), 24, 1), m, { tint: BLOCKS.honey });
  for (let k = 0; k < 10; k++) { const a = ((k + 0.5) / 10) * Math.PI * 2; pillar(shop, wood, at(Math.sin(a) * r * 0.92, 0.7, Math.cos(a) * r * 0.92).multiply(m), r * 0.09, h - 0.7, BLOCKS.white); }
  shop.put(wood, turn(new Profile([[h, r * 1.08], [h + 0.55, r * 1.08]]), 32, 1), m, { tint: BLOCKS.white });
  shop.put(satin, turn(new Profile([[h + 0.55, r * 0.98], [h + 0.55 + r * 0.34, r * 0.91], [h + 0.55 + r * 0.66, r * 0.68], [h + 0.55 + r * 0.92, 0]]), 32, 5), m, { tint: dome });
  shop.put(satin, ballGeo(r * 0.12, 14), at(0, h + 0.6 + r * 0.98, 0).multiply(m), { tint: BLOCKS.honey });
}

/** A crane for blocks: a mast on a cross of beams, its jib toward `way` with a block hanging from it */
export function crane(shop: ReliefShop, wood: Paint, m: Matrix, h: number, reach: number, drop: number, load: Color3): void {
  for (const a of [0, 90]) shop.put(wood, eased(4.4, 0.5, 0.7), at(0, 0, 0, a * DEG).multiply(m), { tint: BLOCKS.honey });
  shop.put(wood, eased(0.8, h, 0.8, 0.08), m, { tint: BLOCKS.red });
  shop.put(wood, eased(reach + 4.2, 0.6, 0.6, 0.08), by(m, reach / 2 - 1.4, h, 0), { tint: BLOCKS.blue });
  strut(shop, wood, m, [0, h - 3.4, 0], [reach * 0.46, h + 0.1, 0], 0.36, BLOCKS.honey);
  shop.put(wood, eased(1.7, 1.5, 1.5), by(m, -2.8, h - 1.3, 0), { tint: BLOCKS.cream });
  for (const s of [-1, 1]) strut(shop, wood, m, [reach - 0.6, h + 0.1, 0], [reach - 0.6 + s * 0.75, h - drop, 0], 0.1, BLOCKS.white, 5);
  shop.put(wood, eased(2.3, 1.5, 1.6), by(m, reach - 0.6, h - drop - 1.5, 0), { tint: load });
}

// ---- a railway ---------------------------------------------------------------------------------------------------------------------

/** The wooden railway: lengths of board with two grooves in them, laid round a rectangle with its corners rounded. `hx`, `hz`, `r` are its middle line, and it lies on `y` */
export function railway(shop: ReliefShop, wood: Paint, z0: number, hx: number, hz: number, r: number, y: number): void {
  const wide = 1.36, slot = 0.74, high = 0.24, dark = stain(0.52, 0.34, 0.2);
  const straight = (x: number, z: number, long: number, turned: number, k: number): void => {
    const m = at(x, y, z, turned);
    shop.put(wood, eased(long - 0.05, high, wide * 2, 0.07), m, { tint: tone(BLOCKS.honey, k, 0.24) });
    for (const s of [-1, 1]) shop.put(wood, box(long - 0.05, 0.02, 0.34), at(0, high - 0.008, s * slot).multiply(m), { tint: dark });
  };
  for (const s of [-1, 1]) {
    const nx = Math.round(((hx - r) * 2) / 6), nz = Math.round(((hz - r) * 2) / 6);
    for (let k = 0; k < nx; k++) straight(((k + 0.5) / nx - 0.5) * (hx - r) * 2, z0 + s * hz, ((hx - r) * 2) / nx, 0, k + s * 40);
    for (let k = 0; k < nz; k++) straight(s * hx, z0 + ((k + 0.5) / nz - 0.5) * (hz - r) * 2, ((hz - r) * 2) / nz, 90 * DEG, k + s * 60);
    for (const t of [-1, 1]) for (let k = 0; k < 3; k++) {
      const a0 = (k / 3) * 90 * DEG, a1 = ((k + 1) / 3) * 90 * DEG - 0.004, arc = (q: number): Pt[] => Array.from({ length: 7 }, (_, j): Pt => { const a = a0 + ((a1 - a0) * j) / 6; return [s * (hx - r + Math.cos(a) * q), z0 + t * (hz - r + Math.sin(a) * q)]; }), piece = (q0: number, q1: number): Pt[] => { const l = [...arc(q1), ...arc(q0).reverse()]; return s * t > 0 ? l : l.reverse(); };
      sawnBoard(shop, wood, piece(r - wide, r + wide), y + high, high, tone(BLOCKS.honey, k + s * 7 + t * 3, 0.24), 0.07, BLOCKS.honey.scale(0.7));
      for (const q of [-slot, slot]) sawnBoard(shop, wood, piece(r + q - 0.17, r + q + 0.17), y + high + 0.012, 0.02, dark, 0.02, dark);
    }
  }
}

/** A wheel standing along the frame's z, `r` m across the half */
const wheel = (shop: ReliefShop, wood: Paint, m: Matrix, r: number, colour: Color3): void => { shop.put(wood, turn(new Profile([[0, r * 0.94], [0.05, r], [0.27, r], [0.32, r * 0.94]]), 20, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: colour }); shop.put(wood, turn(new Profile([[0.3, r * 0.3], [0.44, r * 0.26]]), 10, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: BLOCKS.honey }); };
/** A wooden train standing on the line, its engine at the frame's place and heading to the left as one looks, `cars` wagons of blocks behind it */
export function train(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, cars: number, seed: number): void {
  const wheels = (u: number, long: number, n: number, r: number, c: Color3): void => { for (let k = 0; k < n; k++) for (const s of [-1, 1]) wheel(shop, wood, by(m, u + ((k + 0.5) / n - 0.5) * long, r, s * 0.62, s < 0 ? Math.PI : 0), r, c); };
  shop.put(wood, eased(6.2, 0.55, 1.9), by(m, 0, 0.62, 0), { tint: BLOCKS.honey });
  shop.put(satin, turn(new Profile([[0, 0.82], [0.08, 0.92], [3.5, 0.92], [3.58, 0.82]]), 26, 1), at(0, 0, 0, 0, 1, 1, 1, 0, -90 * DEG).multiply(by(m, 0.7, 2.05, 0)), { tint: BLOCKS.red });
  shop.put(satin, ballGeo(0.2, 12), by(m, -2.95, 2.05, 0), { tint: BLOCKS.honey });
  shop.put(wood, eased(2, 2.5, 2), by(m, 1.9, 1.15, 0), { tint: BLOCKS.blue });
  for (const s of [-1, 1]) shop.put(wood, box(1.1, 0.95, 0.1), by(m, 1.9, 2.3, s * 1), { tint: PANE });
  shop.put(wood, eased(2.7, 0.3, 2.5, 0.1), by(m, 1.9, 3.65, 0), { tint: BLOCKS.white });
  shop.put(wood, turn(new Profile([[2.7, 0.34], [3.6, 0.3], [3.7, 0.5], [4.1, 0.56]]), 16, 1), by(m, -1.9, 0, 0), { tint: BLOCKS.white });
  shop.put(satin, ballGeo(0.42, 16), by(m, -0.4, 2.95, 0), { tint: BLOCKS.honey });
  wheels(-0.2, 5.2, 3, 0.62, BLOCKS.white);
  for (let c = 0; c < cars; c++) {
    const u = 6.7 + c * 6.2;
    shop.put(wood, turn(new Profile([[0, 0.12], [1.3, 0.12]]), 8, 1), at(0, 0, 0, 0, 1, 1, 1, 0, 90 * DEG).multiply(by(m, u - 3.4, 0.85, 0)), { tint: BLOCKS.white });
    shop.put(wood, eased(5.2, 0.5, 1.9), by(m, u, 0.62, 0), { tint: tone(c % 2 ? BLOCKS.cream : BLOCKS.honey, c, 0.1) });
    wheels(u, 4.4, 2, 0.55, BLOCKS.white);
    let q = -2.3;
    for (let k = 0; q < 1.9; k++) { const s = seed + c * 9 + k, w = Math.min(1 + 1.2 * hash(s, 3), 2.4 - q), h = 0.9 + 0.7 * hash(s, 4); shop.put(wood, eased(w - 0.05, h, 1.6), by(m, u + q + w / 2, 1.12, 0, (hash(s, 5) - 0.5) * 0.12), { tint: MARBLES[(s + k) % MARBLES.length] }); if (hash(s, 6) > 0.55) shop.put(satin, ballGeo(0.45, 14), by(m, u + q + w / 2, 1.1 + h + 0.42, 0), { tint: MARBLES[(s + 2) % MARBLES.length] }); q += w; }
  }
}

/** A stack left standing by whoever built here last: blocks, and on the top a cone, a ball or a pillar */
export function stack(shop: ReliefShop, wood: Paint, satin: Paint, x: number, y: number, z: number, size: number, seed: number): void {
  const m = at(x, y, z, hash(seed, 1) * 6), a = 1.5 * size, tall = 1 + Math.floor(hash(seed, 2) * 3);
  let h = 0;
  for (let k = 0; k < tall; k++) { const t = a * (0.8 + 0.4 * hash(seed + k, 3)); shop.put(wood, eased(a * (1.5 - k * 0.2), t, a * (1.2 - k * 0.12)), at(0, h, 0, (hash(seed + k, 4) - 0.5) * 0.7).multiply(m), { tint: blockPaint(seed + k * 7) }); h += t; }
  const top = hash(seed, 5), tint = blockPaint(seed + 40);
  if (top < 0.34) shop.put(satin, turn(new Profile([[0, a * 0.5], [0.06, a * 0.52], [a * 1.1, 0.02]]), 20, 1), at(0, h, 0).multiply(m), { tint });
  else if (top < 0.67) shop.put(satin, ballGeo(a * 0.42, 18), at(0, h + a * 0.4, 0).multiply(m), { tint });
  else shop.put(wood, turn(new Profile([[0, a * 0.36], [a * 1.3, a * 0.36], [a * 1.34, a * 0.32]]), 20, 1), at(0, h, 0).multiply(m), { tint });
  for (const [k, q] of [0.55, 0.4].entries()) shop.put(wood, eased(a * q * 1.6, a * q, a * q), at(Math.cos(k * 2.4 + 1) * a * 1.7, 0, Math.sin(k * 2.4 + 1) * a * 1.7, k * 1.3).multiply(m), { tint: blockPaint(seed + k + 60) });
}

/** An isle of boards standing in the sea off a map: heaps of them laid one on another, no two quite square to each other, a few stacks left on the top. Where, how far across the half each way, how high, how many heaps, and which way round it lies */
export interface Isle { x: number; z: number; r: number; deep?: number; h: number; tiers?: number; way?: number; stacks?: number; size?: number; top?: Color3 }
/** A rectangle's outline, `hx` by `hz` m across the half, turned by `way` about its middle */
export const askew = (x: number, z: number, hx: number, hz: number, way: number, r = 0.3): Pt[] => oblong(-hx, hx, -hz, hz, r).map(([a, b]): Pt => [x + a * Math.cos(way) - b * Math.sin(way), z + a * Math.sin(way) + b * Math.cos(way)]);
/** How far inside an isle's lowest heap a place lies, for the sea round it */
export const onIsle = (i: Isle, x: number, z: number): number => { const c = Math.cos(i.way ?? 0), s = Math.sin(i.way ?? 0), dx = x - i.x, dz = z - i.z; return -outside(dx * c + dz * s, dz * c - dx * s, i.r, i.r * (i.deep ?? 1), 0.6); };
export function isle(shop: ReliefShop, wood: Paint, satin: Paint, i: Isle, sea: number, bed: (k: number) => Color3, seed: number): void {
  const tiers = i.tiers ?? 2, tall = i.h - sea, n = i.stacks ?? 3, way = i.way ?? 0, deep = i.deep ?? 1;
  let y = sea - 0.4;
  for (let k = 0; k < tiers; k++) {
    const q = 1 - (0.36 * k) / tiers, top = k === tiers - 1 ? i.h : sea + (tall * (k + 0.8 + 0.4 * hash(seed + k, 9))) / tiers, off = (j: number): number => (k ? (hash(seed + k, j) - 0.5) * i.r * 0.16 : 0);
    const l = askew(i.x + off(11), i.z + off(12), i.r * q, i.r * deep * q, way + (k ? (hash(seed + k, 10) - 0.5) * 0.5 : 0));
    heap(shop, wood, [l], top - 0.12, y, { colour: (j) => bed(j + k * 7 + seed), bed: 0.62, seed: seed + k * 9 });
    sawnBoard(shop, wood, l, top, 0.2, k === tiers - 1 ? i.top ?? BLOCKS.cream : BLOCKS.white, 0.12, between(BLOCKS.white, BLOCKS.honey, 0.5));
    y = top - 0.1;
  }
  const room = i.r * (1 - (0.36 * (tiers - 1)) / tiers) * 0.52;
  for (let j = 0; j < n; j++) { const a = hash(seed, 7) * 6 + (j / n) * 6.28, q = n > 1 ? room : 0; stack(shop, wood, satin, i.x + Math.cos(a) * q, i.h, i.z + Math.sin(a) * q * deep, (i.size ?? 1) * (0.8 + 0.5 * hash(seed * 7 + j, 8)), seed * 10 + j); }
}

/** A rail beside a way: a rounded kerb, posts with a ball on each and a cord hung from one to the next. From one place in the frame to another at one height, `h` m high */
export function cordRail(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, u0: number, u1: number, y: number, out: number, h: number, posts: number, seed: number): void {
  const long = u1 - u0, turned = 90 * DEG;
  shop.put(wood, turn(new Profile([[0, 0.17], [long, 0.17]]), 10, 1), at(0, 0, 0, 0, 1, 1, 1, 0, turned).multiply(by(m, u0, y + 0.06, out)), { tint: tone(BLOCKS.honey, seed, 0.1) });
  for (let k = 0; k < posts; k++) {
    const u = u0 + (k / (posts - 1)) * long;
    shop.put(wood, turn(new Profile([[-0.3, 0.12], [h - 0.16, 0.1]]), 9, 1), by(m, u, y, out), { tint: BLOCKS.white });
    shop.put(satin, ballGeo(0.2, 12), by(m, u, y + h, out), { tint: k % 2 ? BLOCKS.blue : BLOCKS.red });
    if (!k) continue;
    // (the cord sags: four straight lengths of it)
    const step = long / (posts - 1), sag = (t: number): number => h - 0.24 - 0.9 * h * 0.34 * Math.sin(t * Math.PI);
    for (let j = 0; j < 4; j++) { const a = u - step + (j / 4) * step, b = a + step / 4, ya = sag(j / 4), yb = sag((j + 1) / 4), l = Math.hypot(b - a, yb - ya); shop.put(wood, turn(new Profile([[0, 0.045], [l, 0.045]]), 6, 1), at(0, 0, 0, 0, 1, 1, 1, 0, turned - Math.atan2(yb - ya, b - a)).multiply(by(m, a, y + ya, out)), { tint: BLOCKS.cream }); }
  }
}

// ---- a marble run --------------------------------------------------------------------------------------------------------------------

/** A run for marbles through its places in turn (x, y, z), every so many steps along it a place of its own */
export const runThrough = (places: Array<[number, number, number]>, steps = 110): Vector3[] => spline(places, steps).map(([x, y, z]) => new Vector3(x, y, z));
/** The run itself: a trough `w` m across inside with rounded lips, its bed worn dark, following `path` */
export function gutter(shop: ReliefShop, wood: Paint, path: Vector3[], w: number, colour: Color3): void {
  const h = w / 2, sect: Array<[side: number, up: number, shade: number]> = [[-h - 0.14, -0.42, 0.78], [-h - 0.3, 0.7, 0.96], [-h - 0.17, 0.88, 1.14], [-h, 0.76, 1.06], [-h * 0.74, 0.24, 0.84], [-h * 0.3, -0.04, 0.7], [h * 0.3, -0.04, 0.7], [h * 0.74, 0.24, 0.84], [h, 0.76, 1.06], [h + 0.17, 0.88, 1.14], [h + 0.3, 0.7, 0.96], [h + 0.14, -0.42, 0.78], [0, -0.56, 0.7]];
  const rows = path.map((p, k) => { const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, sx = (b.z - a.z) / l, sz = -(b.x - a.x) / l; return sect.map(([s, u]) => new Vector3(p.x + sx * s, p.y + u, p.z + sz * s)); });
  // (which way round it is wound is told by its underside: the middle of its foot looks down)
  const g = facing(grid(rows, true), (x, y, z) => [0, path.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 0.01 && y < p.y - 0.5) ? -1 : 0, 0]);
  g.c = path.flatMap(() => sect.flatMap(([, , t]) => [t, t, t, 1]));
  shop.put(wood, g, undefined, { tint: colour });
}
/** Marbles lying in a run, each so far along it (0 to 1) */
export function marbles(shop: ReliefShop, satin: Paint, path: Vector3[], places: number[], r: number, seed: number): void {
  places.forEach((t, k) => { const p = path[Math.round(t * (path.length - 1))]; shop.put(satin, ballGeo(r, 24), at(p.x, p.y + r - 0.02, p.z), { tint: MARBLES[(k + seed) % MARBLES.length] }); });
}
export const MARBLES = [BLOCKS.red, BLOCKS.blue, BLOCKS.honey, BLOCKS.white, BLOCKS.sage];
