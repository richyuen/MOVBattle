// What a town of the Renaissance is built of on a carved map: tall painted houses with a stone foot, arched windows between green shutters, balconies and
// flower boxes, under roofs of orange tiles or a crown of teeth; rows of arches on turned columns, balustrades; and what stands about it: cypresses, orange
// trees in tubs, gondolas and the striped poles they are tied to. The frames are the kit's (relief/joinery.ts): y up, z toward whoever stands before a thing,
// `u` to that one's right. What is made many times (a window, an arch, a column) is cut once and put down by matrix. Drawn only.
import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import { facing, grid } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, cap, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BROWN, HONEY, PANE, by, strut, tone } from "./joinery";
import { outward } from "./lay";
import { arched, stones } from "./masonry";
import { gather } from "./northmen";
import { BARK, BURNT } from "./scenery";
import { ReliefShop, between, sawn, stain } from "./veneer";

/** Boards and blocks; what is turned and rubbed smooth; what is lit from inside; gilding */
export interface TownPaints { wood: Paint; satin: Paint; lit: Paint; gilt: Paint }

export const IVORY = stain(0.96, 0.91, 0.81), TILE = stain(0.93, 0.52, 0.24), GREEN = stain(0.27, 0.49, 0.35), WALNUT = stain(0.5, 0.33, 0.2), CLAY = stain(0.8, 0.46, 0.29), PLAIN = stain(1, 1, 1);
export const PLASTER = { ochre: stain(0.93, 0.73, 0.4), salmon: stain(0.93, 0.66, 0.5), rose: stain(0.88, 0.6, 0.54), cream: stain(0.96, 0.88, 0.71), straw: stain(0.97, 0.83, 0.53), sage: stain(0.75, 0.78, 0.62) };
/** The pale stone of the town's walls and of its houses' feet */
export const ASHLAR = stones(stain(0.82, 0.74, 0.61), stain(0.95, 0.89, 0.77));
const LEAVES = [stain(0.2, 0.44, 0.25), stain(0.3, 0.55, 0.27), stain(0.42, 0.64, 0.3)], BLOOMS = [stain(0.98, 0.76, 0.3), stain(0.97, 0.62, 0.66), stain(0.99, 0.95, 0.9)];

// ---- pieces cut once -------------------------------------------------------------------------------------------------------------------

const UP = at(0, 0, 0, Math.PI, 1, 1, 1, -Math.PI / 2), grey = (k: number): Color3 => new Color3(k, k * 0.95, k * 0.88), ready = new Map<string, Geo>();
/** A piece the town is full of: made the first time it is asked for */
const once = (key: string, make: () => Geo): Geo => { let g = ready.get(key); if (!g) ready.set(key, (g = make())); return g; };
const code = (c: Color3): string => `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;

/** A board stood up, cut to an outline (right, up), its face at z = 0 and burnt a little along the cut: as `standing` in the kit, but in one piece that can be put down many times */
export function upright(outline: Pt[], thick: number, scorch = 0.045, back = false): Geo {
  const out = outward(outline), inner = outline.map(([u, v], k): Pt => [u - out[k][0] * scorch, v - out[k][1] * scorch]), lip: Geo = { p: [], i: [] };
  outline.forEach(([a, b], k) => {
    const j = (k + 1) % outline.length, q = lip.p.length / 3;
    lip.p.push(a, -scorch * 0.4, b, outline[j][0], -scorch * 0.4, outline[j][1], inner[j][0], 0, inner[j][1], inner[k][0], 0, inner[k][1]);
    lip.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  });
  const parts: Array<[Geo, Matrix, Color3]> = [[cap(inner, 0), UP, PLAIN], [facing(lip, () => [0, 1, 0]), UP, grey(0.55)], [sawn(outline, -scorch * 0.4, -thick), UP, grey(0.66)]];
  if (back) parts.push([cap(outline, -thick, true), UP, grey(0.8)]);
  return gather(parts);
}

/** A small round thing, a fruit or a blossom, of eight faces that take the light as a ball's do */
const gem = (r: number): Geo => ({ p: [0, r, 0, r, 0, 0, 0, 0, r, -r, 0, 0, 0, 0, -r, 0, -r, 0], i: [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1].flatMap((_, k, a) => (k % 3 ? [] : [a[k], a[k + 1], a[k + 2]])) });

export type Head = "round" | "pointed" | "square";
/** How high over its spring an opening `w` wide rises */
const rise = (head: Head, w: number): number => (head === "round" ? w / 2 : head === "pointed" ? w * 0.866 : 0);
/** The round of an opening's head from its right spring over to its left one, the spring at height 0 */
const crown = (head: Head, w: number): Pt[] => {
  const r = w / 2;
  if (head === "square") return [[r, 0], [-r, 0]];
  if (head === "round") return Array.from({ length: 11 }, (_, k): Pt => { const a = (k / 10) * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const half = Array.from({ length: 6 }, (_, k): Pt => { const a = (k / 5) * 60 * DEG; return [Math.cos(a) * w - r, Math.sin(a) * w]; });
  return [...half, ...half.slice(0, -1).reverse().map(([u, v]): Pt => [-u, v])];
};
/** An opening `w` wide and `h` high, its foot at height 0 */
export const opening = (head: Head, w: number, h: number): Pt[] => { const s = h - rise(head, w); return [[-w / 2, 0], [w / 2, 0], ...crown(head, w).map(([u, v]): Pt => [u, v + s])]; };

/** A window: a frame of stone with its sill, bars before the glass, shutters folded back if it has any. Its sill is at `v` */
export function light(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, w: number, h: number, o: { head?: Head; shutter?: Color3; trim?: Color3; lit?: boolean; glass?: Color3 } = {}): void {
  const head = o.head ?? "round", trim = o.trim ?? IVORY, s = h - rise(head, w), leaf = w * 0.5, place = by(m, u, v, out);
  shop.put(p.wood, once(`light ${head} ${w} ${h} ${code(trim)} ${o.shutter ? code(o.shutter) : ""}`, () => {
    const parts: Array<[Geo, Matrix, Color3]> = [[upright(opening(head, w + 0.34, h + 0.17), 0.16), at(0, 0, 0.1), trim], [box(w + 0.6, 0.14, 0.22), at(0, -0.14, 0.11), trim], [box(0.08, s, 0.05), at(0, 0, 0.14), trim], [box(w, 0.08, 0.05), at(0, s * 0.97, 0.14), trim]];
    if (o.shutter) for (const e of [-1, 1]) {
      const x = e * (w / 2 + 0.2 + leaf / 2);
      parts.push([box(leaf, s + 0.05, 0.07), at(x, 0, 0.05), o.shutter]);
      for (const t of [0.07, 0.54]) parts.push([box(leaf - 0.14, s * 0.4, 0.03), at(x, s * t, 0.095), o.shutter.scale(0.62)]);
    }
    return gather(parts);
  }), place);
  shop.put(o.lit ? p.lit : p.satin, once(`glass ${head} ${w} ${h}`, () => gather([[cap(opening(head, w, h), 0), UP.multiply(Matrix.Translation(0, 0, 0.115)), PLAIN]])), place, { tint: o.lit ? PLAIN : o.glass ?? PANE });
}

/** A turned column `h` m high to where an arch springs from it, `r` m across the half */
export function column(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, h: number, r: number, shaft = IVORY, trim = IVORY): void {
  shop.put(p.satin, once(`column ${h.toFixed(2)} ${r} ${code(shaft)} ${code(trim)}`, () => gather([
    [box(r * 3.1, 0.14, r * 3.1), at(0, 0, 0), trim], [turn(new Profile([[0.14, r * 1.5], [0.28, r * 1.1], [h * 0.4, r * 1.06], [h - 0.46, r * 0.88], [h - 0.4, r * 1.08], [h - 0.16, r * 1.45]]), 10, 1), at(0, 0, 0), shaft], [box(r * 3.2, 0.16, r * 3.2), at(0, h - 0.16, 0), trim],
  ])), by(m, u, v, out));
}

/** A rail on turned balusters, `w` wide and `h` high */
export function balustrade(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, w: number, h = 0.8, trim = IVORY): void {
  const n = Math.max(2, Math.round(w / 0.46)), post = once(`baluster ${h}`, () => turn(new Profile([[0.08, 0.07], [h * 0.3, 0.12], [h * 0.62, 0.045], [h - 0.1, 0.085]]), 6, 1));
  shop.put(p.wood, box(w, 0.1, 0.26), by(m, u, v, out), { tint: trim });
  shop.put(p.wood, box(w + 0.06, 0.13, 0.32), by(m, u, v + h - 0.12, out), { tint: trim });
  for (let k = 0; k < n; k++) shop.put(p.satin, post, by(m, u + ((k + 0.5) / n - 0.5) * w, v, out), { tint: trim });
}

export interface Arcade {
  /** How many arches, how far from column to column, how high the columns are and how thick across the half */
  n: number; bay: number; h: number; r: number;
  /** How high over the arches' spring the wall goes on, and how thick it is, m */
  top: number; thick?: number;
  head: Head; wall: Color3; trim?: Color3; shaft?: Color3; roundel?: Color3;
  /** Without the first or the last column, where it leans on something */
  bare?: "first" | "last" | "both";
}
/** A row of arches on columns, its middle at the frame's and its face at z = 0; seen from behind as well */
export function arcade(shop: ReliefShop, p: TownPaints, m: Matrix, o: Arcade): void {
  const { n, bay, h, r, top, head, wall } = o, thick = o.thick ?? 0.5, trim = o.trim ?? IVORY, w = bay - r * 2.6, ring = Math.min(0.24, bay * 0.07);
  const arch = once(`arch ${head} ${bay.toFixed(3)} ${w.toFixed(2)} ${top} ${thick} ${code(wall)} ${code(trim)} ${o.roundel ? code(o.roundel) : ""}`, () => {
    const over = crown(head, w), wide = crown(head, w + ring * 2), key = rise(head, w);
    const parts: Array<[Geo, Matrix, Color3]> = [[upright([[-bay / 2, 0], [-bay / 2, top], [bay / 2, top], [bay / 2, 0], ...over], thick, 0.02, true), Matrix.Identity(), wall]];
    for (const [side, turned] of [[0.05, 0], [-thick - 0.05, Math.PI]]) parts.push([upright([...wide, ...over.slice().reverse()], 0.09, 0.02), at(0, 0, side, turned), trim]);
    parts.push([box(ring * 1.3, ring * 1.9, 0.16), at(0, key - ring * 0.2, 0.06), trim]);
    if (o.roundel) for (const e of [-1, 1]) { const q = Math.min(0.34, bay * 0.13), y = Math.min(top - q - 0.12, key * 0.96); parts.push([upright(Array.from({ length: 12 }, (_, k): Pt => [Math.cos(k * 30 * DEG) * q, Math.sin(k * 30 * DEG) * q]), 0.06, 0.05), at((e * bay) / 2, y, 0.045), o.roundel]); }
    return gather(parts);
  });
  for (let k = 0; k < n; k++) shop.put(p.wood, arch, by(m, (k + 0.5 - n / 2) * bay, h, 0));
  for (let k = o.bare === "first" || o.bare === "both" ? 1 : 0; k <= (o.bare === "last" || o.bare === "both" ? n - 1 : n); k++) column(shop, p, m, (k - n / 2) * bay, 0, -thick / 2, h, r, o.shaft ?? IVORY, trim);
}

// ---- roofs ---------------------------------------------------------------------------------------------------------------------------

/**
 * A roof of tiles, each with its back up in a ridge, over walls `w` wide and `d` deep and `over` m past them, its eaves at the frame's foot and its ridge `high` m over them: it falls to all
 * four sides, or with `gable` to the front and the back alone.
 */
export function tiled(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, high: number, over: number, colour: Color3, seed: number, gable = false): void {
  const W = w / 2 + over, D = d / 2 + over, q = gable ? D : Math.min(W, D), rows = Math.max(3, Math.round(Math.hypot(q, high) / 0.62)), g: Geo = { p: [], i: [], c: [] };
  const face = (a: number[], b: number[], c: number[], e: number[], lo: number, hi: number): void => { const k = g.p.length / 3; g.p.push(...a, ...b, ...c, ...e); g.i.push(k, k + 2, k + 1, k, k + 3, k + 2); for (const t of [lo, lo, hi, hi]) g.c!.push(t, t, t, 1); };
  for (let s = 0; s < 4; s++) {
    if (gable && s % 2) continue;
    const [half, far] = s % 2 ? [D, W] : [W, D], c = Math.cos(s * 90 * DEG), e = Math.sin(s * 90 * DEG), cols = Math.max(2, Math.round((half * 2) / 0.56)), step = (half * 2) / cols;
    const place = (u: number, y: number, out: number): number[] => [u * c + out * e, y, out * c - u * e];
    for (let k = 0; k < rows; k++) {
      const a = k / rows, b = (k + 1) / rows, h0 = gable ? half : half - q * a, h1 = gable ? half : half - q * b;
      for (let j = 0; j < cols; j++) {
        const u0 = -half + j * step, f = (u: number, h: number) => Math.max(-h, Math.min(h, u)), up = (u: number) => 0.03 + 0.13 * (1 - Math.abs(((u - u0) * 2) / step - 1));
        if (f(u0 + step, h0) - f(u0, h0) < 0.02) continue;
        const t = 0.9 + 0.2 * hash(seed + j * 7 + k * 31 + s * 3, 3), z0 = far - q * a, z1 = far - q * b;
        for (const e of [0, 0.5]) {
          const l = u0 + e * step, r = l + step / 2, x0 = f(l, h0), x1 = f(r, h0), x2 = f(r, h1), x3 = f(l, h1);
          if (x1 - x0 < 0.01) continue;
          face(place(x0, high * a + up(x0), z0), place(x1, high * a + up(x1), z0), place(x2, high * b + up(x2) - 0.07, z1), place(x3, high * b + up(x3) - 0.07, z1), t, t * 0.86);
          face(place(x0, high * a - 0.06, z0), place(x1, high * a - 0.06, z0), place(x1, high * a + up(x1), z0), place(x0, high * a + up(x0), z0), t * 0.45, t * 0.62);
        }
      }
    }
  }
  shop.put(wood, g, m, { tint: colour });
  const dark = between(BURNT, colour, 0.78), end = W - q, ridge = gable ? W : end;
  // (its underside, and the caps along its ridge and down its corners)
  shop.put(wood, box(W * 2 - 0.06, 0.1, D * 2 - 0.06), by(m, 0, -0.1, 0), { tint: between(BURNT, colour, 0.5) });
  if (ridge > 0.1 || gable) strut(shop, wood, m, [-ridge, high + 0.05, 0], [ridge, high + 0.05, 0], 0.26, dark, 7);
  else if (D - q > 0.1) strut(shop, wood, m, [0, high + 0.05, q - D], [0, high + 0.05, D - q], 0.26, dark, 7);
  if (!gable) for (const a of [-1, 1]) for (const b of [-1, 1]) strut(shop, wood, m, [a * W, 0.08, b * D], [a * (W - q), high + 0.05, b * (D - q)], 0.24, dark, 7);
}

/** A row of teeth along a wall's top, each with a notch in it as swallows' tails have */
export function teeth(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, w: number, colour = IVORY): void {
  const n = Math.max(2, Math.round(w / 1.15)), tooth = once("tooth", () => upright([[-0.36, 0], [0.36, 0], [0.36, 0.95], [0, 0.62], [-0.36, 0.95]], 0.3, 0.05, true));
  shop.put(p.wood, box(w, 0.5, 0.34), by(m, u, v, out), { tint: colour });
  for (let k = 0; k < n; k++) shop.put(p.wood, tooth, by(m, u + ((k + 0.5) / n - 0.5) * w, v + 0.48, out + 0.15), { tint: tone(colour, k + 3, 0.1) });
}

/** A chimney with the wide pot of a town on the water */
export function chimney(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, h: number, wall: Color3): void {
  shop.put(p.wood, box(0.52, h, 0.52), by(m, u, v, out), { tint: wall });
  shop.put(p.wood, turn(new Profile([[0, 0.28], [0.5, 0.45], [0.62, 0.45], [0.64, 0.3]]), 9, 1), by(m, u, v + h, out), { tint: CLAY });
}

// ---- houses --------------------------------------------------------------------------------------------------------------------------

/** How high a house's ground floor is, and each over it */
export const GROUND = 3.3, STOREY = 2.95;

/** A trough of flowers under a window */
export function flowers(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, w: number, seed: number): void {
  const kind = Math.floor(hash(seed, 41) * 3);
  shop.put(p.satin, once(`flowers ${w} ${kind}`, () => {
    const ball = ballGeo(0.23, 5), bud = gem(0.12), n = Math.max(3, Math.round(w / 0.36)), parts: Array<[Geo, Matrix, Color3]> = [[box(w, 0.24, 0.28), at(0, 0, 0), CLAY]];
    for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n - 0.5) * w; parts.push([ball, at(x, 0.3, 0.02), LEAVES[1 + (k % 2)]], [bud, at(x + 0.07, 0.46 + 0.05 * (k % 2), 0.14), BLOOMS[kind]], [bud, at(x - 0.09, 0.32, 0.22), BLOOMS[kind]]); }
    return gather(parts);
  }), by(m, u, v, out));
}

/** A blind of striped cloth over a shop's door */
export function awning(shop: ReliefShop, p: TownPaints, m: Matrix, u: number, v: number, out: number, w: number, colour: Color3): void {
  shop.put(p.satin, once(`awning ${w} ${code(colour)}`, () => {
    const n = Math.max(4, Math.round(w / 0.34) | 1), t = w / n, parts: Array<[Geo, Matrix, Color3]> = [];
    for (let k = 0; k < n; k++) { const x = (k + 0.5) * t - w / 2, c = k % 2 ? IVORY : colour; parts.push([box(t, 0.05, 1), at(x, 0, 0.42, 0, 1, 1, 1, 0.42), c], [box(t, 0.2 + 0.05 * (k % 2), 0.04), at(x, -0.42, 0.86), c]); }
    return gather(parts);
  }), by(m, u, v, out));
}

export interface House {
  w: number; d: number; floors: number; wall: Color3; seed: number;
  shutter?: Color3; bays?: number;
  /** Tiles falling to all sides, a crown of teeth round a flat roof, or nothing: another house goes on from there */
  top?: "tiles" | "teeth" | "none";
  /** What is at its foot: a door, or shops under blinds of this colour */
  shops?: Color3;
  /** Which of its other faces are seen: its rear, and the ends to one's right and left */
  rear?: boolean; right?: boolean; left?: boolean;
}

/** One face of a house, `w` wide: blocks along its foot, a door or shops, a balcony over it, windows above */
function facade(shop: ReliefShop, p: TownPaints, f: Matrix, out: number, w: number, o: House, main: boolean, seed: number): void {
  const n = Math.max(1, w < 4 ? 1 : (main && o.bays) || Math.round(w / 2.5)), step = (w - 0.6) / n, at0 = (k: number) => (k + 0.5 - n / 2) * step, wide = Math.min(0.95, step * 0.36), shutter = wide * 2 + 0.5 < step ? o.shutter ?? GREEN : undefined, mid = Math.floor(n / 2 - (n % 2 ? 0 : hash(seed, 5) > 0.5 ? 1 : 0));
  // the foot, in blocks with their joints open
  const rows = 4, t = (GROUND - 0.5) / rows, cuts = Math.max(2, Math.round(w / 1.5));
  for (let k = 0; k < rows; k++) for (let j = 0; j <= cuts; j++) { const a = Math.max(-w / 2, -w / 2 + ((j - (k % 2 ? 0.5 : 0)) * w) / cuts), b = Math.min(w / 2, -w / 2 + ((j + (k % 2 ? 0.5 : 1)) * w) / cuts); if (b - a > 0.15) shop.put(p.wood, box(b - a - 0.05, t - 0.05, 0.16), by(f, (a + b) / 2, 0.45 + k * t, out), { tint: between(o.wall, ASHLAR(seed + k * 9 + j), 0.62) }); }
  for (let k = 0; k < n; k++) {
    const u = at0(k), s = seed * 13 + k;
    if (main && o.shops && step > 2.1) {
      light(shop, p, f, u, 0.42, out + 0.06, 1.7, 2.35, { trim: IVORY, lit: hash(s, 6) > 0.5 });
      awning(shop, p, f, u, 3.05, out + 0.12, 2.1, o.shops);
    } else if (main && k === mid) {
      shop.put(p.wood, once(`door ${code(o.shutter ?? GREEN)}`, () => gather([[upright(opening("round", 1.86, 2.86), 0.2), at(0, 0, 0.14), IVORY], [upright(opening("round", 1.4, 2.6), 0.06), at(0, 0, 0.17), o.shutter ?? GREEN], [box(0.05, 1.9, 0.04), at(0, 0, 0.18), BURNT], [box(1.4, 0.1, 0.06), at(0, 1.86, 0.19), IVORY], ...[-0.36, 0.36].flatMap((x): Array<[Geo, Matrix, Color3]> => [0.2, 1.05].map((y): [Geo, Matrix, Color3] => [box(0.44, 0.66, 0.04), at(x, y, 0.18), (o.shutter ?? GREEN).scale(0.6)]))])), by(f, u, 0.02, out + 0.03));
      shop.put(p.gilt, ballGeo(0.07, 6), by(f, u + 0.12, 1.15, out + 0.17));
      shop.put(p.wood, box(2.3, 0.2, 0.7), by(f, u, 0, out + 0.3), { tint: ASHLAR(s) });
    } else light(shop, p, f, u, 1.05, out + 0.02, Math.min(0.9, wide), 1.45, { lit: hash(s, 7) > 0.8 });
  }
  for (let q = 1; q < o.floors; q++) {
    const y = GROUND + (q - 1) * STOREY, small = q > 2 && q === o.floors - 1, balcony = main && q === 1 && o.floors > 2;
    for (let k = 0; k < n; k++) {
      const u = at0(k), s = seed * 17 + q * 5 + k, on = balcony && (n < 4 ? k === mid : Math.abs(k - (n - 1) / 2) < 1.1), h = small ? 1.3 : q === 1 ? 1.95 : 1.7;
      light(shop, p, f, u, y + (on ? 0.32 : small ? 0.95 : 0.72), out, wide, on ? 2.25 : h, { head: small ? "square" : "round", shutter, lit: hash(s, 8) > 0.86 });
      if (!on && !small && main && hash(s, 9) > 0.5) flowers(shop, p, f, u, y + 0.44, out + 0.32, 1.3, s);
    }
    if (balcony) {
      const long = n < 4 ? Math.min(step, 2.4) : 2 * step + (n % 2 ? 0 : -step) + 1.6, u = n < 4 ? at0(mid) : 0;
      shop.put(p.wood, box(long, 0.16, 0.86), by(f, u, y + 0.1, out + 0.42), { tint: IVORY });
      for (const e of [-1, 1]) shop.put(p.wood, box(0.2, 0.42, 0.6), by(f, u + e * (long / 2 - 0.35), y - 0.3, out + 0.28), { tint: IVORY });
      balustrade(shop, p, f, u, y + 0.24, out + 0.72, long, 0.78);
      for (const e of [-1, 1]) shop.put(p.wood, box(0.24, 0.9, 0.3), by(f, u + e * (long / 2 - 0.12), y + 0.24, out + 0.72), { tint: IVORY });
    }
  }
}

/** A house, its front toward one, its foot and its middle at the frame's. Says how high its walls are */
export function palazzo(shop: ReliefShop, p: TownPaints, m: Matrix, o: House): number {
  const { w, d, floors, wall, seed } = o, H = GROUND + (floors - 1) * STOREY, back = at(0, 0, 0, Math.PI).multiply(m), side = (e: number) => at(0, 0, 0, -e * 90 * DEG).multiply(m);
  for (let k = 0; k < floors; k++) shop.put(p.wood, box(w - 0.04, k ? STOREY : GROUND, d - 0.04), by(m, 0, k ? GROUND + (k - 1) * STOREY : 0, 0), { tint: tone(k ? wall : between(wall, WALNUT, 0.35), seed + k, 0.1) });
  shop.put(p.wood, box(w + 0.04, 0.46, d + 0.3), m, { tint: ASHLAR(seed) });
  for (let k = 1; k < floors; k++) shop.put(p.wood, box(w + 0.02, 0.18, d + 0.26), by(m, 0, GROUND + (k - 1) * STOREY - 0.09, 0), { tint: IVORY });
  facade(shop, p, m, d / 2, w, o, true, seed);
  if (o.rear) facade(shop, p, back, d / 2, w, o, false, seed + 31);
  for (const [on, e] of [[o.right, 1], [o.left, -1]] as const) if (on) facade(shop, p, side(e), w / 2, d, { ...o, floors }, false, seed + 47 + e);
  // the corners' long and short stones
  const tall = Math.round((H - GROUND) / 0.52), faces: Array<[Matrix, number, number]> = [[m, w / 2, d / 2]];
  if (o.rear) faces.push([back, w / 2, d / 2]);
  for (const [f, a, b] of faces) for (const e of [-1, 1]) for (let k = 0; k < tall; k++) { const l = k % 2 ? 0.34 : 0.56; shop.put(p.wood, box(l, 0.47, 0.12), by(f, e * (a - l / 2), GROUND + k * 0.52 + 0.02, b), { tint: IVORY }); }
  // the cornice, on a row of brackets
  const n = Math.round(w / 0.56);
  for (const f of o.rear ? [m, back] : [m]) for (let k = 0; k < n; k++) shop.put(p.wood, box(0.22, 0.24, 0.3), by(f, ((k + 0.5) / n - 0.5) * w, H - 0.34, d / 2 + 0.14), { tint: IVORY });
  shop.put(p.wood, box(w + 0.1, 0.16, d + 0.74), by(m, 0, H - 0.12, 0), { tint: IVORY });
  if (o.top === "none") return H;
  if (o.top === "teeth") {
    shop.put(p.wood, box(w - 0.3, 0.1, d - 0.3), by(m, 0, H + 0.03, 0), { tint: tone(HONEY, seed, 0.2) });
    for (const f of [m, back]) teeth(shop, p, f, 0, H + 0.04, d / 2 - 0.02, w - 0.05);
    for (const e of [-1, 1]) teeth(shop, p, side(e), 0, H + 0.04, w / 2 - 0.2, d - 0.7);
    chimney(shop, p, m, (hash(seed, 11) - 0.5) * w * 0.5, H, -d * 0.2, 1.9, wall);
    return H;
  }
  const high = 1 + Math.min(w, d) * 0.15;
  tiled(shop, p.wood, by(m, 0, H + 0.1, 0), w - 0.1, d, high, 0.42, tone(TILE, seed, 0.16), seed);
  for (const e of hash(seed, 12) > 0.45 ? [-1, 1] : [hash(seed, 13) > 0.5 ? 1 : -1]) chimney(shop, p, m, e * w * 0.27, H + 0.3, (hash(seed + e, 14) - 0.5) * d * 0.5, high * 0.8 + 0.5, wall);
  return H;
}

/** How high a gate's arch springs and how high its wall is */
const GATE = { spring: 2.7, top: 5.5 };
/** The way between two houses, `w` wide, its front at the frame's: an arch in a wall of blocks. What is in the arch is the caller's; says how wide it is across the half */
export function gateway(shop: ReliefShop, p: TownPaints, m: Matrix, w: number, wall: Color3, seed: number): number {
  const a = w / 2 - 0.6, { spring, top } = GATE, over = Array.from({ length: 15 }, (_, k): Pt => [Math.cos((k / 14) * Math.PI) * a, spring + Math.sin((k / 14) * Math.PI) * a]), e = w / 2 - 0.02, t = spring / 5;
  shop.put(p.wood, upright([[-e, 0], [-e, top], [e, top], [e, 0], [a, 0], ...over, [-a, 0]], 0.3, 0.02), m, { tint: wall });
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) shop.put(p.wood, box(k % 2 ? 0.46 : 0.6, t - 0.05, 0.14), by(m, s * (a + (k % 2 ? 0.23 : 0.3)), k * t + 0.04, 0.05), { tint: ASHLAR(seed + k * 2 + s) });
  for (let k = 0; k < 9; k++) { const q = ((k + 0.5) / 9) * Math.PI; shop.put(p.wood, box((a * Math.PI) / 9 + 0.1, k === 4 ? 0.62 : 0.5, 0.14), by(m, Math.cos(q) * (a + 0.02), spring + Math.sin(q) * (a + 0.02), k === 4 ? 0.09 : 0.05, 0, 0, Math.PI / 2 - q), { tint: k === 4 ? IVORY : ASHLAR(seed + 20 + k) }); }
  shop.put(p.wood, box(w, 0.16, 0.42), by(m, 0, top - 0.7, 0), { tint: IVORY });
  return a;
}

/** Its two leaves of oak, shut */
export function gates(shop: ReliefShop, p: TownPaints, m: Matrix, a: number): void {
  const { spring } = GATE, leaf = (r: number): Pt[] => [[-r, 0], [r, 0], ...Array.from({ length: 13 }, (_, k): Pt => [Math.cos((k / 12) * Math.PI) * r, spring + Math.sin((k / 12) * Math.PI) * r])];
  shop.put(p.wood, upright(leaf(a), 0.05, 0.02), by(m, 0, 0, 0.02), { tint: WALNUT });
  shop.put(p.wood, box(0.07, spring + a - 0.1, 0.05), by(m, 0, 0, 0.03), { tint: BURNT });
  for (const y of [0.5, 1.6, 2.7]) shop.put(p.wood, box(a * 2 - 0.1, 0.2, 0.05), by(m, 0, y, 0.04), { tint: tone(BROWN, y, 0.2) });
  for (const s of [-1, 1]) for (const y of [0.6, 1.7, 2.8]) for (const u of [0.3, 0.75]) shop.put(p.gilt, ballGeo(0.075, 5), by(m, s * u, y, 0.07));
}

// ---- about the town ------------------------------------------------------------------------------------------------------------------

/** A cypress, `h` m high: a flame of leaves turned in one with the edges of its boughs cut round it */
export function cypress(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, seed: number): void {
  const kind = Math.floor(hash(seed, 21) * 3), g = once(`cypress ${kind}`, () => {
    const n = 6, f: Pt[] = [[0, 0]], wide = (t: number) => 0.115 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.13)) ** 0.75;
    for (let k = 0; k < n; k++) f.push([k / n + 0.012, wide(k / n) * 1.12], [(k + 0.86) / n, wide((k + 0.86) / n) * 0.86]);
    f.push([1, 0]);
    const g = turn(new Profile(f), 11, 1);
    g.c = [];
    for (let q = 0; q < g.p.length; q += 3) { const a = Math.atan2(g.p[q], g.p[q + 2]), t = 0.86 + 0.2 * hash(Math.round(a * 3) + kind * 9, Math.round(g.p[q + 1] * 7)) + 0.12 * g.p[q + 1]; g.c.push(t, t, t, 1); }
    return g;
  });
  const m = at(x, y, z, hash(seed, 22) * 6.28, h, h, h, (hash(seed, 23) - 0.5) * 0.05);
  shop.put(satin, turn(new Profile([[-0.2, 0.2], [h * 0.1, 0.16]]), 8, 1), at(x, y, z), { tint: BARK });
  shop.put(satin, g, at(0, 0.055, 0, 0, 1, 0.945, 1).multiply(m), { tint: between(LEAVES[0], LEAVES[1], hash(seed, 24) * 0.7) });
}

/** An orange tree in a tub */
export function orangeTree(shop: ReliefShop, p: TownPaints, m: Matrix, s: number, seed: number): void {
  shop.put(p.satin, once(`orange ${seed % 3}`, () => {
    const fruit = gem(0.15), parts: Array<[Geo, Matrix, Color3]> = [[turn(new Profile([[0, 0.42], [0.62, 0.56], [0.64, 0.62], [0.78, 0.62], [0.72, 0.5]]), 10, 1), at(0, 0, 0), CLAY], [turn(new Profile([[0.6, 0.1], [1.7, 0.08]]), 7, 1), at(0, 0, 0), BARK], [ballGeo(0.82, 11), at(0, 2.2, 0), LEAVES[1]]];
    for (let k = 0; k < 11; k++) { const a = k * 2.4 + seed, b = -0.5 + 1.5 * hash(k + seed, 25), c = Math.cos(b); parts.push([fruit, at(Math.sin(a) * c * 0.8, 2.2 + Math.sin(b) * 0.8, Math.cos(a) * c * 0.8), stain(0.98, 0.62, 0.16)]); }
    return gather(parts);
  }), at(0, 0, 0, hash(seed, 26) * 6, s).multiply(m));
}

/** A garden of clipped box, `w` by `d`: a hedge round it open in the middle of each side, a ring within and hedges to its corners, green balls and a cone, all on a bed of gravel laid on a lawn at `y` */
export function parterre(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, w: number, d: number, seed: number): void {
  const hedge = (a: number, b: number, long: number, way: number, k: number): void => shop.put(satin, box(long, 0.5, 0.46), at(x + a, y, z + b, way), { tint: tone(LEAVES[k % 3 ? 1 : 0], seed + k, 0.18) });
  const r = Math.min(w, d) * 0.27, side = (long: number) => (long - 1.7) / 2;
  let n = 0;
  for (const [grow, high, tint] of [[1.5, 0.05, stain(0.7, 0.46, 0.28)], [1.1, 0.09, stain(0.96, 0.86, 0.68)]] as const) shop.put(satin, box(w + grow, 0.2 + high, d + grow), at(x, y - 0.2, z), { tint });
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    hedge(e * (w / 2 - side(w) / 2), s * (d / 2), side(w), 0, ++n); hedge(s * (w / 2), e * (d / 2 - side(d) / 2), side(d), 90 * DEG, ++n);
    const a = e * (w / 2 - 0.5), b = s * (d / 2 - 0.5), l = Math.hypot(a, b), from = r + 0.5; hedge((a / l) * (l + from) / 2, (b / l) * (l + from) / 2, l - from, -Math.atan2(b, a), ++n);
    shop.put(satin, ballGeo(0.52, 9), at(x + e * (w / 2), y + 0.72, z + s * (d / 2)), { tint: LEAVES[1] });
  }
  for (let k = 0; k < 16; k++) if (k % 4) hedge(Math.cos(k * 22.5 * DEG) * r, Math.sin(k * 22.5 * DEG) * r, r * 0.42, 90 * DEG - k * 22.5 * DEG, ++n);
  shop.put(satin, turn(new Profile([[0, 0.3], [0.3, 0.78], [1.1, 0.62], [2.5, 0]]), 11, 2), at(x, y, z), { tint: LEAVES[0] });
  for (let k = 0; k < 14; k++) { const a = hash(seed + k, 71) * 6.28, q = r * (0.42 + 0.3 * hash(seed + k, 72)); shop.put(satin, gem(0.17), at(x + Math.cos(a) * q, y + 0.14, z + Math.sin(a) * q, a), { tint: BLOOMS[(k + seed) % 3] }); }
}

/** A pole to tie a boat to, two stripes running round it, a gilt ball on its head */
export function mooring(shop: ReliefShop, p: TownPaints, x: number, y: number, z: number, h: number, colour: Color3, seed: number): void {
  const m = at(x, y, z, hash(seed, 27) * 6, 1, 1, 1, (hash(seed, 28) - 0.5) * 0.09, (hash(seed, 29) - 0.5) * 0.09), n = 9, seg = 8, r = 0.15, g: Geo = { p: [], i: [], c: [] }, other = IVORY;
  // (a strip climbing one step a turn, then the other)
  for (let k = 0; k < n * 2 + 2; k++) for (let j = 0; j < seg; j++) {
    const a = (j / seg) * Math.PI * 2, b = ((j + 1) / seg) * Math.PI * 2, y0 = (k + (j / seg) * 2 - 2) * (h / (n * 2)), dy = (2 / seg) * (h / (n * 2)), t = h / (n * 2), q = g.p.length / 3, c = k % 2 ? colour : other, lim = (v: number) => Math.max(0, Math.min(h, v));
    if (lim(y0 + t) - lim(y0) < 1e-3 && lim(y0 + dy + t) - lim(y0 + dy) < 1e-3) continue;
    for (const [w, v] of [[a, lim(y0)], [b, lim(y0 + dy)], [b, lim(y0 + dy + t)], [a, lim(y0 + t)]]) { g.p.push(Math.sin(w) * r, v, Math.cos(w) * r); g.c!.push(c.r, c.g, c.b, 1); }
    g.i.push(q, q + 2, q + 1, q, q + 3, q + 2);
  }
  shop.put(p.satin, facing(g, (px, _y, pz) => [px, 0, pz]), m);
  shop.put(p.gilt, ballGeo(0.2, 8), at(0, h + 0.12, 0).multiply(m));
}

/** A gondola `long` m from end to end, her iron prow toward the frame's right, a cabin of cloth amidships */
export function gondola(shop: ReliefShop, p: TownPaints, m: Matrix, long: number, cloth: Color3): void {
  const half = long / 2, n = 18, beam = long * 0.082, up = (t: number): number => 0.1 + long * 0.13 * Math.abs(t) ** 3.1, wide = (t: number): number => beam * Math.max(0, 1 - Math.abs(t) ** 2.6), ink = stain(0.17, 0.16, 0.2), seat = stain(0.62, 0.42, 0.26);
  for (const s of [-1, 1]) for (const inner of [false, true]) {
    const rows: Vector3[][] = [0, 0.5, 1].map((q) => Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 - 1, w = wide(t) * (0.55 + 0.45 * Math.sqrt(q)) - (inner ? 0.05 : 0); return new Vector3(-t * half * (0.93 + 0.07 * q), up(t) + q * long * 0.052 * (1 - 0.4 * Math.abs(t)) - 0.02, s * Math.max(0, w)); }));
    shop.put(p.satin, facing(grid(rows, false), () => [0, 0, inner ? -s : s]), m, { tint: inner ? seat : ink });
  }
  shop.put(p.satin, facing(grid([-1, 1].map((s) => Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 - 1; return new Vector3(-t * half * 0.94, up(t) + 0.03, s * wide(t) * 0.62); })), false), () => [0, 1, 0]), m, { tint: seat.scale(0.8) });
  // the gilt line along her sides, the thwarts, the comb on her prow and the curl at her stern
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const t = (k / 8) * 1.8 - 0.9, e = t + 1.8 / 8, y = (q: number) => up(q) + long * 0.052 * (1 - 0.4 * Math.abs(q)) - 0.03; strut(shop, p.gilt, m, [t * half, y(t), s * wide(t)], [e * half, y(e), s * wide(e)], 0.06, PLAIN); }
  for (const t of [-0.42, 0.34, 0.5]) shop.put(p.wood, box(long * 0.05, 0.05, wide(t) * 1.9), by(m, t * half, up(t) + long * 0.035, 0), { tint: seat });
  const head = up(1) + long * 0.035, comb: Pt[] = [[-0.12, -0.5], [0.12, -0.55], [0.18, 0.5], [0.42, 0.72], [0.3, 0.98], [-0.02, 0.96], [-0.2, 0.62]];
  shop.put(p.gilt, upright(comb, 0.07, 0.02, true), by(m, half * 0.985, head, 0.035));
  for (let k = 0; k < 5; k++) shop.put(p.gilt, box(0.3, 0.06, 0.06), by(m, half * 0.985 + 0.24, head - 0.34 + k * 0.17, 0));
  strut(shop, p.satin, m, [-half * 0.97, up(-0.97) + long * 0.03, 0], [-half * 1.03, up(1) + long * 0.09, 0], 0.1, ink, 6);
  const c = by(m, -long * 0.02, up(0) + long * 0.045, 0), w = long * 0.09;
  for (const a of [-1, 1]) for (const b of [-1, 1]) strut(shop, p.wood, c, [a * w, -0.1, b * beam * 0.82], [a * w, 0.72, b * beam * 0.82], 0.07, WALNUT);
  shop.put(p.satin, facing(grid([-1, 1].map((a) => Array.from({ length: 9 }, (_, k) => { const q = (k / 8) * Math.PI; return new Vector3(a * w * 1.14, 0.7 + Math.sin(q) * 0.3, Math.cos(q) * beam * 0.98); })), false), () => [0, 1, 0]), c, { tint: cloth });
  shop.put(p.satin, facing(grid([-1, 1].map((a) => Array.from({ length: 9 }, (_, k) => { const q = (k / 8) * Math.PI; return new Vector3(a * w * 1.14, 0.67 + Math.sin(q) * 0.28, Math.cos(q) * beam * 0.95); })), false), () => [0, -1, 0]), c, { tint: cloth.scale(0.5) });
}

/** A lamp on an iron post, three globes round its head */
export function lamp(shop: ReliefShop, p: TownPaints, m: Matrix, h: number): void {
  const iron = stain(0.24, 0.3, 0.3);
  shop.put(p.satin, turn(new Profile([[0, 0.32], [0.16, 0.3], [0.3, 0.16], [0.5, 0.1], [h - 0.5, 0.07], [h - 0.4, 0.14], [h - 0.3, 0.07], [h, 0.05]]), 9, 1), m, { tint: iron });
  for (const [u, v] of [[0, h + 0.02], [-0.5, h - 0.42], [0.5, h - 0.42]]) {
    if (u) strut(shop, p.satin, m, [0, h - 0.5, 0], [u, v - 0.04, 0], 0.06, iron);
    shop.put(p.lit, ballGeo(0.19, 9), by(m, u, v + 0.16, 0));
    shop.put(p.satin, turn(new Profile([[0, 0.12], [0.05, 0.12], [0.16, 0]]), 8, 1), by(m, u, v + 0.33, 0), { tint: iron });
  }
}

/** A sentry's box of stone on the point of a bastion, under a cap of tiles */
export function sentry(shop: ReliefShop, p: TownPaints, m: Matrix, seed: number): void {
  shop.put(p.wood, turn(new Profile([[-1.3, 0.2], [-0.2, 1.15], [0, 1.25], [0.14, 1.25], [0.17, 1.04], [2.66, 1.02], [2.7, 1.22], [2.9, 1.22]]), 14, 1), m, { tint: ASHLAR(seed) });
  for (let k = 0; k < 5; k++) shop.put(p.wood, box(0.24, 0.9, 0.1), at(0, 1.4, 1.02).multiply(at(0, 0, 0, k * 72 * DEG)).multiply(m), { tint: BURNT });
  for (let k = 0; k < 4; k++) shop.put(p.wood, turn(new Profile([[2.86 + k * 0.4, 1.42 - k * 0.36], [3.3 + k * 0.4, 1.02 - k * 0.34]]), 14, 1), m, { tint: tone(TILE, seed + k, 0.24) });
  shop.put(p.gilt, ballGeo(0.18, 8), at(0, 4.62, 0).multiply(m));
}

/** A cannon of bronze on a carriage of oak, its mouth toward one */
export function cannon(shop: ReliefShop, p: TownPaints, m: Matrix): void {
  for (const s of [-1, 1]) {
    shop.put(p.wood, upright([[-1.3, 0.2], [0.9, 0.55], [0.9, 1.05], [0.4, 1.12], [-1.3, 0.55]], 0.16, 0.04, true), at(s * 0.36 + 0.08, 0, 0, -90 * DEG).multiply(m), { tint: tone(BROWN, s + 4, 0.2) });
    shop.put(p.wood, turn(new Profile([[0, 0.62], [0.16, 0.62]]), 14, 1), at(0, 0, 0, 0, 1, 1, 1, 0, -s * 90 * DEG).multiply(at(s * 0.5, 0.6, 0.35)).multiply(m), { tint: HONEY });
    shop.put(p.gilt, turn(new Profile([[0, 0.14], [0.24, 0.12], [0.26, 0]]), 9, 1), at(0, 0, 0, 0, 1, 1, 1, 0, -s * 90 * DEG).multiply(at(s * 0.5, 0.6, 0.35)).multiply(m));
  }
  shop.put(p.gilt, turn(new Profile([[-0.95, 0.06], [-0.8, 0.16], [-0.7, 0.32], [0, 0.31], [0.05, 0.36], [0.12, 0.3], [1.5, 0.2], [1.6, 0.28], [1.74, 0.28], [1.76, 0.15]]), 13, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG - 0.12).multiply(at(0, 1.12, 0.25)).multiply(m));
}
