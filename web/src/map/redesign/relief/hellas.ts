// What stands on the Ancient maps, carved: temples on their steps with fluted columns before them and tiles on them, long stoas, round temples, gods and
// soldiers in marble and gilt, painted jars, braziers, the key pattern let into a floor, cypresses and olives, a long ship with her oars out. Of the one
// stained wood as all that is built (relief/joinery.ts, relief/masonry.ts), in the same frames: y up, z toward whoever stands before it, `u` to that one's
// right, which is -x. Pale stone is kept a shade under white, so that the armies are the brightest thing before it. Drawn only.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import { facing, grid, tube } from "../../../units/redesign/wood/shop";
import type { HeightField } from "../../terrain";
import { DEG, Profile, at, ballGeo, box, cap, cutout, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { RIGHT, by, door, standing, strut, tone } from "./joinery";
import { cone, courses, stones } from "./masonry";
import { BARK, BURNT } from "./scenery";
import { eased } from "./storeys";
import { ReliefShop, between, stain } from "./veneer";

export type Rock = (seed: number) => Color3;
const ROUND = Math.PI * 2, PLAIN = stain(1, 1, 1);

/** Marble, and the blocks of it; what a wall behind columns is washed with; tiles, and the ground of a painted frieze */
export const MARBLE = stain(0.94, 0.88, 0.77), MARBLES = stones(stain(0.82, 0.75, 0.63), stain(0.95, 0.89, 0.78)), WASH = stones(stain(0.76, 0.58, 0.4), stain(0.86, 0.69, 0.49)), TILES = stain(0.8, 0.44, 0.27), FRIEZE = stain(0.62, 0.36, 0.26);
export const GILT = stain(0.98, 0.76, 0.31), BRONZE = stain(0.56, 0.38, 0.2), CLAY = stain(0.84, 0.5, 0.3), SOOT = stain(0.2, 0.15, 0.13), VERDIGRIS = stain(0.35, 0.58, 0.53);

// ---- columns ---------------------------------------------------------------------------------------------------------------------

const shafts = new Map<string, Geo>();
/** The shaft of a column, `h` m high and `r` m across the half at its foot, furrowed from end to end, narrower at its neck; the same one again when it is asked for again */
export function shaft(h: number, r: number, n = 12): Geo {
  const key = `${h.toFixed(2)} ${r.toFixed(2)} ${n}`, made = shafts.get(key);
  if (made) return made;
  const c: number[] = [], rows = [[0, 1], [0.36, 0.985], [0.7, 0.92], [1, 0.82]].map(([t, q]) => Array.from({ length: n * 2 }, (_, k) => {
    const a = (k / (n * 2)) * ROUND, R = r * q * (k % 2 ? 0.87 : 1), s = k % 2 ? 0.66 : 1.07;
    c.push(s, s, s, 1);
    return new Vector3(Math.sin(a) * R, t * h, Math.cos(a) * R);
  }));
  const g = facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
  g.c = c;
  shafts.set(key, g);
  return g;
}

/** A column `h` m high in all: straight from the floor with a cushion and a slab on it; or (`scrolls`) on a turned foot, a scroll either side of its head */
export function column(shop: ReliefShop, wood: Paint, m: Matrix, h: number, r: number, tint: Color3, scrolls = false): void {
  const slab = r * 0.42, cushion = r * 0.52, base = scrolls ? r * 0.6 : 0, top = h - slab - cushion, on = (y: number) => at(0, y, 0).multiply(m);
  shop.put(wood, shaft(top - base, r), on(base), { tint });
  shop.put(wood, turn(new Profile(scrolls ? [[0, r * 0.86], [cushion * 0.4, r * 1.02], [cushion, r * 1.05]] : [[0, r * 0.84], [cushion * 0.25, r * 0.92], [cushion, r * 1.28]]), 14, 1), on(top), { tint });
  if (scrolls) {
    shop.put(wood, turn(new Profile([[0, r * 1.36], [base * 0.36, r * 1.36], [base * 0.44, r * 1.14], [base * 0.62, r * 1.22], [base, r * 1.06]]), 14, 1), m, { tint });
    for (const s of [-1, 1]) for (const [q, l, c] of [[0.52, 1.1, tint], [0.2, 1.18, between(BURNT, tint, 0.5)]] as const) shop.put(wood, turn(new Profile([[-r * l, r * q], [r * l, r * q]]), 11, 1), at(s * r * 1.02, top + cushion * 0.46, 0, 0, 1, 1, 1, RIGHT).multiply(m), { tint: c });
  }
  shop.put(wood, eased(r * 2.66, slab, r * 2.66, 0.04), on(h - slab), { tint });
}

// ---- roofs and gables ------------------------------------------------------------------------------------------------------------------

const COVER = turn(new Profile([[0, 0.1], [0.955, 0.1], [0.96, 0.17], [1, 0.17]]), 7, 1);
/**
 * A roof of tiles on two slopes, its ridge along z and its eaves at the frame's foot: over walls `w` wide and `d` deep and `over` m past them, `rise` m high.
 * Pans lapped from the ridge down, a round tile over each joint with a button at its foot.
 */
export function tiled(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, rise: number, over: number, colour: Color3, seed: number): void {
  const slope = Math.atan2(rise, w / 2), long = (w / 2 + over) / Math.cos(slope), deep = d + over * 2, n = Math.max(3, Math.round(deep / 0.86)), t = deep / n, laps = Math.max(2, Math.round(long / 1.25)), l = long / laps;
  for (const s of [0, 1]) {
    // (a slope's own frame: x down it from the ridge, y off it)
    const f = at(0, 0, 0, 0, 1, 1, 1, 0, -slope).multiply(at(0, rise, 0, s * Math.PI)).multiply(m);
    for (let k = 0; k <= n; k++) {
      const z = k * t - deep / 2, own = tone(colour, seed * 13 + k + s * 40, 0.2);
      if (k < n) for (let j = 0; j < laps; j++) shop.put(wood, box(l * 1.1, 0.1, t - 0.02), at((j + 0.5) * l, -0.02, z + t / 2, 0, 1, 1, 1, 0, 0.05).multiply(f), { tint: tone(own, seed * 7 + k * 5 + j, 0.24) });
      shop.put(wood, COVER, at(0, 0.09, Math.min(deep / 2 - 0.09, Math.max(0.09 - deep / 2, z)), 0, 1, long + 0.05, 1, 0, -RIGHT).multiply(f), { tint: own.scale(0.9) });
    }
  }
  shop.put(wood, box(0.36, 0.22, deep + 0.12), at(0, rise + 0.04, 0).multiply(m), { tint: between(BURNT, colour, 0.72) });
}

const PALM: Pt[] = (() => {
  const out: Pt[] = [[-0.1, 0], [0.1, 0]];
  for (let k = 0; k < 7; k++) { const a = (78 - k * 26) * DEG, q = 0.44 + 0.2 * Math.cos(a); for (const [e, s] of k ? [[13, 0.62], [0, 1]] : [[0, 1]]) out.push([Math.sin(a + e * DEG) * q * s, 0.12 + Math.cos(a + e * DEG) * q * s]); }
  return out;
})();
/** The leaf that stands on a gable's corners and on its point, `h` m high */
export const palmette = (shop: ReliefShop, wood: Paint, m: Matrix, h: number, tint = GILT): void => standing(shop, wood, PALM.map(([x, y]): Pt => [x * h * 1.3, y * h * 1.3]), 0.1, tint, by(m, 0, 0, 0.05), { scorch: 0.03, back: true });

/** A ray lying on z = 0: a long leaf from one place out along y to another */
const ray = (from: number, to: number, w: number, thick: number): Geo => cutout([[0, from], [w, from + (to - from) * 0.3], [0, to], [-w, from + (to - from) * 0.3]], thick);
/** A round shield, `r` m across the half, its face toward one: a rim, a low dome, a boss and rays on it (`sign`: what they are painted; none if null) */
export function roundShield(shop: ReliefShop, wood: Paint, m: Matrix, r: number, tint: Color3, rim = GILT, sign: Color3 | null = GILT): void {
  const f = at(0, 0, 0, 0, 1, 1, 1, RIGHT).multiply(m);
  shop.put(wood, turn(new Profile([[0, r], [r * 0.1, r], [r * 0.15, r * 0.84]]), 22, 1), f, { tint: rim });
  shop.put(wood, turn(new Profile([[r * 0.08, r * 0.86], [r * 0.16, r * 0.6], [r * 0.22, 0]]), 22, 2), f, { tint });
  if (!sign) return;
  for (let k = 0; k < 8; k++) shop.put(wood, ray(r * 0.16, r * 0.76, r * 0.1, r * 0.07), at(0, 0, r * 0.235, 0, 1, 1, 1, -0.17).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, k * 45 * DEG)).multiply(m), { tint: sign });
  shop.put(wood, ballGeo(r * 0.17, 10), at(0, 0, r * 0.18).multiply(m), { tint: sign });
}

/** A little figure turned like a pawn, `h` m high */
export function pawn(shop: ReliefShop, wood: Paint, m: Matrix, h: number, tint: Color3): void {
  shop.put(wood, turn(new Profile([[0, h * 0.2], [h * 0.09, h * 0.19], [h * 0.4, h * 0.1], [h * 0.62, h * 0.155], [h * 0.72, h * 0.07], [h * 0.76, h * 0.06]]), 10, 1), m, { tint });
  shop.put(wood, ballGeo(h * 0.13, 9), at(0, h * 0.86, 0).multiply(m), { tint });
}

interface Crown {
  /** How far from one column's middle to the next, and how high one is: the beam's and the frieze's measure */
  gap: number; h: number; roof: Color3; trim: Color3; field: Color3; seed: number; rise?: number;
  /** What stands in the gable: a gilt shield, or a company of little figures; how high the leaf on its point is */
  sign?: "shield" | "pawns"; leaf?: number;
}
/** What lies on a temple's columns: beam, frieze, cornice, and the tiled roof with its two gables. Says how high it all is */
export function crown(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, o: Crown): number {
  const { trim, field, seed } = o, a = Math.max(0.3, o.h * 0.1), f = Math.max(0.34, o.h * 0.11), y1 = a + f + 0.22, rise = o.rise ?? w * 0.2, on = (y: number) => at(0, y, 0).multiply(m);
  shop.put(wood, eased(w, a, d, 0.03), m, { tint: trim });
  shop.put(wood, box(w + 0.1, 0.07, d + 0.1), on(a), { tint: trim });
  shop.put(wood, box(w - 0.1, f, d - 0.1), on(a + 0.05), { tint: field });
  // the frieze: pairs of upright bars, one over each column and one between
  const bar = Math.min(0.17, o.gap * 0.07);
  for (const [long, deep, ry] of [[w, d, 0], [d, w, RIGHT]] as const) {
    const n = Math.max(2, Math.round((long - bar * 5) / (o.gap / 2)));
    for (let k = 0; k <= n; k++) for (const s of [-1, 1]) for (const e of [-1, 1]) shop.put(wood, box(bar, f, 0.13), at((k / n - 0.5) * (long - bar * 5) + e * bar * 0.68, a + 0.05, s * (deep / 2 - 0.03)).multiply(at(0, 0, 0, ry)).multiply(m), { tint: trim });
  }
  shop.put(wood, eased(w + 0.62, 0.18, d + 0.62, 0.04), on(a + f + 0.05), { tint: trim });
  for (const e of [0, Math.PI]) {
    const g = at(0, y1, 0, e).multiply(m), face = d / 2 - 0.08, leaf = o.leaf ?? Math.min(0.9, 0.34 + w * 0.035);
    standing(shop, wood, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, rise]], 0.2, field, by(g, 0, 0, face), { scorch: 0.03 });
    for (const s of [-1, 1]) { strut(shop, wood, g, [s * (w / 2 + 0.32), 0.03, face + 0.22], [0, rise + 0.06, face + 0.22], 0.27, trim); palmette(shop, wood, by(g, s * (w / 2 + 0.24), 0.1, face + 0.34), leaf * 0.72); }
    palmette(shop, wood, by(g, 0, rise + 0.16, face + 0.34), leaf);
    if (o.sign === "shield") roundShield(shop, wood, by(g, 0, rise * 0.38, face), rise * 0.25, between(GILT, BRONZE, 0.5));
    // (as high as the gable lets each be)
    if (o.sign === "pawns") for (let k = -3; k <= 3; k++) { const u = k * w * 0.105, h = (rise * (1 - Math.abs(u) / (w / 2)) - 0.18) * 0.94; pawn(shop, wood, by(g, u, 0.04, face + 0.16), h, k ? MARBLES(seed + k) : GILT); }
  }
  tiled(shop, wood, on(y1 + 0.02), w, d, rise, 0.42, o.roof, seed);
  return y1 + rise;
}

// ---- temples ---------------------------------------------------------------------------------------------------------------------------

export interface Temple {
  /** Its floor, across the front and from front to back; how high its columns are, how many across its front and along each side (none: it has a porch, and its room fills the rest) */
  w: number; d: number; h: number; front: number; side?: number;
  seed: number; roof?: Color3; rock?: Rock; trim?: Color3; wall?: Rock; field?: Color3; steps?: number; rise?: number; sign?: "shield" | "pawns"; scrolls?: boolean;
  /** Its doors, and one at its back as well */
  leaf?: Color3; rear?: boolean;
}
/** A temple, its front to the frame's z: steps, columns, a room of blocks behind them, its doors shut, beam and gables and tiles. Says how high its ridge is */
export function temple(shop: ReliefShop, wood: Paint, m: Matrix, o: Temple): number {
  const { w, d, h, front, seed } = o, side = o.side ?? 0, rock = o.rock ?? MARBLES, trim = o.trim ?? MARBLE, n = o.steps ?? 3, up = 0.27, foot = n * up;
  const r = Math.min(h / 9.5, (w / front) * 0.2), c = r * 1.4, X = w / 2 - c, Z = d / 2 - c, gap = (2 * X) / (front - 1);
  for (let k = 0; k < n; k++) { const q = (n - 1 - k) * 0.36, low = k ? 0.04 : 0.6; shop.put(wood, eased(w + q * 2, up + low, d + q * 2, 0.05), at(0, k * up - low, 0).multiply(m), { tint: rock(seed + k * 7) }); }
  const place: Pt[] = [];
  for (let k = 0; k < front; k++) { place.push([-X + k * gap, Z]); if (side) place.push([-X + k * gap, -Z]); }
  for (let k = 1; k < side - 1; k++) place.push([X, Z - (2 * Z * k) / (side - 1)], [-X, Z - (2 * Z * k) / (side - 1)]);
  for (const [x, z] of place) column(shop, wood, at(x, foot, z).multiply(m), h, r, trim, o.scrolls);
  // the room behind them, a shade darker than they are
  const bay = side ? (2 * Z) / (side - 1) : 0, cw = side ? 2 * X - gap * 1.1 : w - 0.4, back = side ? -Z + bay * 0.6 : -d / 2 + 0.2, face = side ? Z - bay * 0.95 : Z - Math.min(2.2, d * 0.3), f = at(0, 0, (face + back) / 2).multiply(m), cd = face - back;
  courses(shop, wood, at(0, foot, 0).multiply(f), cw, h, cd, seed, undefined, o.wall ?? WASH);
  for (const s of [-1, 1]) for (const e of [-1, 1]) shop.put(wood, box(0.46, h, 0.46), at(s * (cw / 2 - 0.15), foot, e * (cd / 2 - 0.15)).multiply(f), { tint: trim });
  for (const e of o.rear ? [0, Math.PI] : [0]) door(shop, wood, at(0, 0, 0, e).multiply(f), 0, foot, cd / 2 + 0.06, Math.min(1.9, cw * 0.27), h * 0.74, o.leaf ?? BRONZE, trim);
  return foot + h + crown(shop, wood, at(0, foot + h, 0).multiply(m), w, d, { gap, h, roof: o.roof ?? TILES, trim, field: o.field ?? FRIEZE, seed, rise: o.rise, sign: o.sign });
}

/** A round temple under a cone of tiles, `r` m across the half: `n` columns `h` m high about a round room. Says how high its point is */
export function tholos(shop: ReliefShop, wood: Paint, m: Matrix, o: { r: number; h: number; n: number; seed: number; roof?: Color3; rock?: Rock; trim?: Color3; wall?: Rock; field?: Color3; steps?: number; rise?: number }): number {
  const { r, h, n, seed } = o, rock = o.rock ?? MARBLES, trim = o.trim ?? MARBLE, wall = o.wall ?? WASH, steps = o.steps ?? 3, up = 0.27, foot = steps * up, q = Math.min(h / 9.5, ((ROUND * r) / n) * 0.18), R = r - q * 1.4, room = R - Math.max(0.9, r * 0.3), on = (y: number) => at(0, y, 0).multiply(m);
  for (let k = 0; k < steps; k++) { const e = r + (steps - 1 - k) * 0.36; shop.put(wood, turn(new Profile([[k ? -0.04 : -0.6, e], [up - 0.05, e], [up, e - 0.05]]), 36, 1), on(k * up), { tint: rock(seed + k * 7) }); }
  for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * ROUND; column(shop, wood, at(Math.sin(a) * R, foot, Math.cos(a) * R, a).multiply(m), h, q, trim, true); }
  for (let k = 0, rows = Math.round(h / 0.7), t = h / rows; k < rows; k++) shop.put(wood, turn(new Profile([[0, room - 0.05], [0.05, room], [t - 0.05, room], [t, room - 0.05]]), 26, 1), on(foot + k * t), { tint: wall(seed + k) });
  door(shop, wood, m, 0, foot, room, Math.min(1.5, room * 0.8), h * 0.74, BRONZE, trim);
  const a = Math.max(0.3, h * 0.1), f = Math.max(0.34, h * 0.11), y1 = foot + h, rise = o.rise ?? r * 0.8, bars = n * 2;
  shop.put(wood, turn(new Profile([[0, r], [a, r]]), 36, 1), on(y1), { tint: trim });
  shop.put(wood, turn(new Profile([[0, r - 0.05], [f, r - 0.05]]), 36, 1), on(y1 + a), { tint: o.field ?? FRIEZE });
  for (let k = 0; k < bars; k++) for (const e of [-1, 1]) shop.put(wood, box(0.13, f, 0.13), at(e * 0.09, y1 + a, r - 0.03).multiply(at(0, 0, 0, ((k + 0.5) / bars) * ROUND)).multiply(m), { tint: trim });
  shop.put(wood, turn(new Profile([[0, r + 0.26], [0.17, r + 0.32]]), 36, 1), on(y1 + a + f), { tint: trim });
  cone(shop, wood, on(y1 + a + f + 0.17), r + 0.3, rise, o.roof ?? TILES, seed, Math.max(4, Math.round(r * 1.7)));
  return y1 + a + f + rise + 0.17;
}

/** A stoa: a long roof on a row of `n` columns before a wall with shields hung on it, `w` m along its front and `d` deep. Says how high its ridge is */
export function stoa(shop: ReliefShop, wood: Paint, m: Matrix, o: { w: number; d: number; h: number; n: number; seed: number; roof?: Color3; rock?: Rock; trim?: Color3; wall?: Rock; field?: Color3; shields?: Color3[] }): number {
  const { w, d, h, n, seed } = o, rock = o.rock ?? MARBLES, trim = o.trim ?? MARBLE, wall = o.wall ?? WASH, foot = 0.4, r = h / 10, X = w / 2 - r * 1.5, gap = (2 * X) / (n - 1);
  shop.put(wood, eased(w + 0.5, 0.8, d + 0.5, 0.05), at(0, -0.6, 0).multiply(m), { tint: rock(seed) });
  shop.put(wood, eased(w, 0.24, d, 0.05), at(0, foot - 0.24, 0).multiply(m), { tint: rock(seed + 5) });
  for (let k = 0; k < n; k++) column(shop, wood, at(-X + k * gap, foot, d / 2 - r * 1.5).multiply(m), h, r, trim);
  courses(shop, wood, at(0, foot, 0.3 - d / 2).multiply(m), w, h, 0.5, seed, undefined, wall);
  for (const s of [-1, 1]) courses(shop, wood, at(s * (w / 2 - 0.25), foot, -r * 1.6, RIGHT).multiply(m), d - r * 3.4, h, 0.46, seed + 2 + s, undefined, wall);
  o.shields?.forEach((c, k) => { if (k < n - 1) roundShield(shop, wood, by(m, X - (k + 0.5) * gap, foot + h * 0.56, 0.6 - d / 2), h * 0.17, c, GILT, k % 2 ? null : GILT); });
  const top = foot + h, a = 0.3, f = 0.34, rise = d * 0.24;
  shop.put(wood, eased(w, a, d, 0.03), at(0, top, 0).multiply(m), { tint: trim });
  shop.put(wood, box(w - 0.1, f, d - 0.1), at(0, top + a, 0).multiply(m), { tint: o.field ?? FRIEZE });
  for (let k = 0; k <= (n - 1) * 2; k++) for (const e of [-1, 1]) shop.put(wood, box(0.13, f, 0.13), at(-X + (k * gap) / 2 + e * 0.09, top + a, d / 2 - 0.03).multiply(m), { tint: trim });
  shop.put(wood, eased(w + 0.5, 0.17, d + 0.5, 0.04), at(0, top + a + f, 0).multiply(m), { tint: trim });
  const y1 = top + a + f + 0.17;
  for (const s of [-1, 1]) {
    const g = at(0, y1, 0, s * RIGHT).multiply(m);
    standing(shop, wood, [[-d / 2 - 0.05, 0], [d / 2 + 0.05, 0], [0, rise]], 0.2, o.field ?? FRIEZE, by(g, 0, 0, w / 2 - 0.06), { scorch: 0.03 });
    for (const e of [-1, 1]) strut(shop, wood, g, [e * (d / 2 + 0.24), 0.03, w / 2 + 0.12], [0, rise + 0.05, w / 2 + 0.12], 0.24, trim);
    palmette(shop, wood, by(g, 0, rise + 0.14, w / 2 + 0.24), 0.6);
  }
  tiled(shop, wood, at(0, y1 + 0.02, 0, RIGHT).multiply(m), d, w, rise, 0.36, o.roof ?? TILES, seed);
  return y1 + rise;
}

// ---- walls -----------------------------------------------------------------------------------------------------------------------------

/** A wall of dressed blocks, every edge eased and no joint over another, `w` wide, `h` high and `d` deep, its foot and its middle at the frame's */
export function ashlar(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, seed: number, rock: Rock = MARBLES, o: { course?: number; long?: number } = {}): void {
  const n = Math.max(1, Math.round(h / (o.course ?? 0.8))), t = h / n, long = o.long ?? 1.75;
  shop.put(wood, box(w - 0.16, h - 0.1, d - 0.2), m, { tint: BURNT });
  for (let k = 0; k < n; k++) for (let u = -w / 2, j = 0; w / 2 - u > 0.01; j++) {
    const s = seed * 131 + k * 17 + j * 3;
    let l = long * (0.8 + 0.4 * hash(s, 28)) * (j === 0 && k % 2 ? 0.55 : 1);
    if (w / 2 - u - l < long * 0.4) l = w / 2 - u;
    shop.put(wood, eased(l - 0.03, t - 0.025, d + 0.08 * (hash(s, 29) - 0.5), 0.05), by(m, u + l / 2, k * t, 0), { tint: rock(s) });
    u += l;
  }
}

/** The projecting slabs along a wall's top, `w` along, at height `h`, over `d` of wall */
export function cornice(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, seed: number, rock: Rock = MARBLES, t = 0.24): void {
  for (let k = 0, n = Math.max(1, Math.round(w / 2.3)), l = w / n; k < n; k++) shop.put(wood, eased(l - 0.03, t, d, 0.05), by(m, (k + 0.5) * l - w / 2, h, 0), { tint: rock(seed + k * 3) });
}

export interface Ring {
  /** The middle of it and of the wall's thickness; from one bearing to another, degrees, 0 along x and 90 along z */
  x: number; z: number; r: number; from: number; to: number; h: number; d: number; seed: number; rock?: Rock;
  /** What its coping and its piers are of, if not of the same */
  top?: Rock;
  foot: HeightField;
  /** Bearings where it is broken by something else: a gate */
  open?: (deg: number) => boolean;
  /** How far apart its piers are, m, and what stands on one: told its frame, its top at 0 */
  pier?: number; on?: (m: Matrix, k: number) => void;
}
/** A low wall of blocks round a place, coped, with piers in it */
export function ringWall(shop: ReliefShop, wood: Paint, o: Ring): void {
  const { x, z, r, h, d, seed } = o, rock = o.rock ?? MARBLES, top = o.top ?? rock, a0 = o.from * DEG, long = (o.to - o.from) * DEG, open = o.open ?? (() => false), rows = Math.max(1, Math.round(h / 0.8)), t = h / rows;
  const on = (a: number, up: number): Matrix => { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; return at(px, o.foot(px, pz) + up, pz, -a - RIGHT); };
  const row = (n: number, turned: number, put: (m: (up: number) => Matrix, l: number, j: number) => void): void => { for (let j = 0; j < n; j++) { const a = a0 + ((j + turned) / n) * long; if (!open(a / DEG)) put((up) => on(a, up), (long * r) / n, j); } };
  const n = Math.round((long * r) / 2.15);
  for (let k = 0; k < rows; k++) row(n, k % 2 ? 0.5 : 0.25, (m, l, j) => {
    const s = seed * 131 + k * 211 + j * 3;
    shop.put(wood, eased(l - 0.03, t - 0.025, d + 0.1 * (hash(s, 29) - 0.5), 0.07), m(k * t), { tint: rock(s) });
    if (!k) shop.put(wood, box(l + 0.1, h + 0.1, d - 0.24), m(-0.2), { tint: BURNT });
  });
  row(Math.round(n * 0.86), 0.5, (m, l, j) => shop.put(wood, eased(l - 0.03, 0.24, d + 0.34, 0.06), m(h), { tint: top(seed * 77 + j * 5) }));
  if (o.pier) for (let k = 0, c = Math.round((long * r) / o.pier); k <= c; k++) {
    const a = a0 + (k / c) * long, f = on(a, 0);
    if (open(a / DEG)) continue;
    shop.put(wood, eased(1.5, h + 0.75, d + 0.3, 0.07), at(0, -0.2, 0).multiply(f), { tint: top(seed * 31 + k) });
    shop.put(wood, eased(1.78, 0.2, d + 0.58, 0.05), at(0, h + 0.55, 0).multiply(f), { tint: top(seed * 37 + k) });
    o.on?.(at(0, h + 0.75, 0).multiply(f), k);
  }
}

/** A gateway between two piers, `w` m wide in all and `d` deep under a tiled gable, its doors shut. Says how high its ridge is */
export function gateway(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, h: number, seed: number, o: { rock?: Rock; roof?: Color3; leaf?: Color3; sign?: "shield" | "pawns" } = {}): number {
  const rock = o.rock ?? MARBLES, pier = 1.6, way = Math.min(3.6, w - pier * 2 - 0.6), leaf = o.leaf ?? BRONZE;
  for (const s of [-1, 1]) {
    ashlar(shop, wood, at(s * (w / 2 - pier / 2), -0.4, 0).multiply(m), pier, h + 0.4, d, seed + s, rock);
    ashlar(shop, wood, at(s * ((way / 2 + w / 2 - pier) / 2), -0.4, 0).multiply(m), w / 2 - pier - way / 2, h + 0.4, d - 0.5, seed + 4 + s, rock);
    // a door of upright planks with bosses on it, on either face
    for (const e of [0, Math.PI]) {
      const f = at(0, 0, 0, e).multiply(m), out = d / 2 - 0.42;
      for (let k = 0; k < 3; k++) shop.put(wood, box(way / 6 - 0.03, h + 0.05, 0.2), by(f, s * (k + 0.5) * (way / 6), 0, out), { tint: tone(leaf, seed + k + s * 5, 0.24) });
      for (const v of [0.16, 0.5, 0.84]) { shop.put(wood, box(way / 2 - 0.08, 0.16, 0.26), by(f, s * way * 0.25, h * v, out), { tint: BRONZE.scale(0.8) }); for (const u of [0.12, 0.38]) shop.put(wood, ballGeo(0.11, 8), by(f, s * way * u, h * v + 0.08, out + 0.13), { tint: GILT }); }
    }
  }
  return h + crown(shop, wood, at(0, h, 0).multiply(m), w + 0.1, d + 0.1, { gap: w / 4, h, roof: o.roof ?? TILES, trim: MARBLE, field: FRIEZE, seed, rise: w * 0.15, sign: o.sign, leaf: 0.6 });
}

/** A theatre: rows of stone seats rising in a half round behind the frame, `r` m from its middle to the first of them, a stair up through them in three places, the round floor before them where the frame stands */
export function theatre(shop: ReliefShop, wood: Paint, m: Matrix, r: number, rows: number, seed: number, rock: Rock = MARBLES): void {
  const deep = 0.86, up = 0.42;
  shop.put(wood, turn(new Profile([[-0.3, r - 0.2], [0.06, r - 0.2], [0.07, 0]]), 40, 1), m, { tint: rock(seed) });
  for (let k = 0; k < rows; k++) {
    const q = r + (k + 0.5) * deep, n = Math.round((Math.PI * q) / 1.5), h = up * (k + 1);
    for (let j = 0; j < n; j++) shop.put(wood, eased((Math.PI * q) / n - 0.03, h + 0.4, deep + 0.04, 0.06), at(0, -0.4, -q).multiply(at(0, 0, 0, ((j + 0.5) / n - 0.5) * Math.PI)).multiply(m), { tint: rock(seed + k * 40 + j) });
    for (const a of [-0.52, 0, 0.52]) shop.put(wood, box(0.62, up / 2, deep * 0.5), at(0, h - up, -q + deep * 0.72).multiply(at(0, 0, 0, a)).multiply(m), { tint: rock(seed + k + 7).scale(0.86) });
  }
}

// ---- figures ------------------------------------------------------------------------------------------------------------------------------

/** Cloth in `n` folds round a body, open at both ends: its section by [height, half across], the lowest first, the folds deepest at the hem; `flat`: how deep it is for its width */
function draped(rows: Pt[], n: number, deep: number, flat: number, shade = 0.34): Geo {
  const seg = n * 4, y0 = rows[0][0], y1 = rows[rows.length - 1][0], c: number[] = [];
  const g = facing(grid(rows.map(([y, r]) => Array.from({ length: seg }, (_, k) => {
    const t = 1 - (y - y0) / (y1 - y0), a = (k / seg) * ROUND, q = Math.cos(a * n), R = r * (1 + deep * (0.25 + 0.75 * t) * q), s = 1 - shade / 2 + (shade / 2) * q;
    c.push(s, s, s, 1);
    return new Vector3(Math.sin(a) * R, y, Math.cos(a) * R * flat);
  })), true), (x, _y, z) => [x, 0, z]);
  g.c = c;
  return g;
}
/** An arc of board standing in the plane of x and y, from the right (0 degrees) up over the top: a helmet's crest, before it is turned to run from brow to nape */
const crest = (from: number, to: number, r0: number, r1: number, d: number): Geo => { const n = 12, p = (k: number, r: number): Pt => { const a = (from + ((to - from) * k) / n) * DEG; return [Math.cos(a) * r, Math.sin(a) * r]; }; return cutout([...Array.from({ length: n + 1 }, (_, k) => p(k, r1)), ...Array.from({ length: n + 1 }, (_, k) => p(n - k, r0))], d); };

/** What a figure is made of: its flesh, its cloth, and what is gilt on it; the crest of a shut helmet, if it is not of red hair */
export interface Dress { skin: Color3; cloth: Color3; gilt: Color3; plume?: Color3 }
export const CARVED: Dress = { skin: stain(0.95, 0.89, 0.79), cloth: stain(0.88, 0.81, 0.69), gilt: GILT }, GOLDEN: Dress = { skin: stain(0.97, 0.88, 0.72), cloth: stain(0.95, 0.7, 0.27), gilt: stain(1, 0.82, 0.4) };
type Put = (g: Geo, tint: Color3, m?: Matrix) => void;

/** A head on its neck with a helmet and its crest: it runs from the brow down the back; `shut`: the helmet covers the face, all but the eyes */
function helmed(put: Put, d: Dress, shut: boolean): void {
  put(tube([new Vector3(0, 1.42, 0), new Vector3(0, 1.6, 0.012)], () => 0.058, 8), d.skin);
  put(ballGeo(0.115, 14), d.skin, at(0, 1.68, 0.012, 0, 1, 1.2, 1.05));
  // (cut in the plane of x and y, then turned so that its front end is over the brow)
  put(crest(28, 214, 0.13, 0.275, 0.05), shut ? d.plume ?? stain(0.7, 0.36, 0.24) : d.gilt, at(0, 1.7, -0.01, -RIGHT));
  if (shut) {
    put(turn(new Profile([[1.52, 0.1], [1.6, 0.128], [1.72, 0.14], [1.81, 0.1], [1.85, 0]]), 16, 2), d.gilt);
    for (const s of [-1, 1]) put(box(0.06, 0.028, 0.03), BURNT, at(s * 0.045, 1.68, 0.128, s * 0.3));
    put(box(0.022, 0.12, 0.03), BURNT, at(0, 1.55, 0.122));
  } else {
    put(turn(new Profile([[1.7, 0.138], [1.76, 0.134], [1.83, 0.09], [1.86, 0]]), 16, 2), d.gilt);
    put(turn(new Profile([[0, 0.02], [0.08, 0.012]]), 6, 1), d.skin, at(0, 1.62, 0.125, 0, 1, 1, 1, -0.25));
    put(ballGeo(0.12, 12), d.cloth, at(0, 1.62, -0.045, 0, 1, 1.15, 0.9));
    for (const s of [-1, 1]) put(tube([new Vector3(s * 0.1, 1.64, -0.01), new Vector3(s * 0.125, 1.5, 0.05), new Vector3(s * 0.12, 1.34, 0.13)], (t) => 0.034 - 0.018 * t, 6, 3), d.cloth);
  }
}

/** The figure's own measure, 1.86 to the crown of its head, brought to `h` m. Its right hand is on +x */
const figure = (shop: ReliefShop, wood: Paint, m: Matrix, h: number): Put => { const f = at(0, 0, 0, 0, h / 1.86).multiply(m); return (g, tint, q) => shop.put(wood, g, q ? q.multiply(f) : f, { tint }); };
/** An arm or a leg: from its joint, which is round, down to a hand's width */
const limb = (pts: Array<[number, number, number]>, r0: number, r1: number): Geo => { const g = tube(pts.map((p) => new Vector3(...p)), (t) => r0 + (r1 - r0) * t, 9, 4); delete g.c; for (const [p, r] of [[pts[0], r0 * 1.12], [pts[pts.length - 1], r1 * 1.25]] as const) { const b = ballGeo(r, 9), q = g.p.length / 3; for (let k = 0; k < b.p.length; k += 3) g.p.push(b.p[k] + p[0], b.p[k + 1] + p[1], b.p[k + 2] + p[2]); g.i.push(...b.i.map((j) => j + q)); } return g; };
/** A spear from the ground up at a place in the hand, `long` high */
const spear = (put: Put, x: number, z: number, long: number, wood: Color3, tip: Color3): void => { put(turn(new Profile([[0, 0.02], [long, 0.017]]), 7, 1), wood, at(x, 0, z)); put(turn(new Profile([[0, 0.016], [0.07, 0.048], [0.3, 0]]), 6, 2), tip, at(x, long - 0.02, z, 0, 1, 1, 0.5)); };

/** The goddess of the citadel, `h` m to the crown of her helmet: a long dress belted under a gilt collar, a spear in her right hand, her left on a shield that stands beside her */
export function goddess(shop: ReliefShop, wood: Paint, m: Matrix, h: number, d: Dress = CARVED): void {
  const put = figure(shop, wood, m, h), k = h / 1.86, over = between(d.cloth, d.skin, 0.4);
  put(draped([[0, 0.31], [0.12, 0.292], [0.5, 0.25], [0.98, 0.165]], 11, 0.1, 0.88), d.cloth);
  put(draped([[0.68, 0.272], [0.8, 0.252], [1, 0.172]], 11, 0.08, 0.86), over);
  put(turn(new Profile([[0.94, 0.165], [1.02, 0.166], [1.24, 0.21], [1.37, 0.205], [1.45, 0.13], [1.5, 0.05]]), 18, 2), over, at(0, 0, 0, 0, 1, 1, 0.76));
  put(draped([[1.17, 0.222], [1.3, 0.226], [1.42, 0.165], [1.48, 0.08]], 8, 0.1, 0.8), d.gilt);
  put(turn(new Profile([[0.96, 0.18], [1.02, 0.18]]), 18, 1), d.gilt, at(0, 0, 0, 0, 1, 1, 0.84));
  for (const s of [-1, 1]) put(ballGeo(0.07, 8), d.skin, at(s * 0.12, 0.03, 0.26, 0, 1, 0.55, 1.5));
  helmed(put, d, false);
  put(limb([[0.19, 1.38, 0], [0.38, 1.24, 0.06], [0.46, 1.44, 0.2]], 0.07, 0.04), d.skin);
  put(limb([[-0.19, 1.38, 0], [-0.36, 1.14, 0.03], [-0.42, 0.84, 0.13]], 0.07, 0.04), d.skin);
  spear(put, 0.47, 0.22, 2.35, d.gilt.scale(0.7), d.gilt);
  roundShield(shop, wood, at(-0.46 * k, 0.4 * k, 0.14 * k, -0.45).multiply(m), 0.4 * k, between(d.gilt, BRONZE, 0.55), d.gilt, d.gilt);
}

/** A soldier of the line, `h` m to the crown of his helmet: greaves, a pleated skirt under a cuirass, a cloak behind, his shield up and his spear grounded */
export function hoplite(shop: ReliefShop, wood: Paint, m: Matrix, h: number, d: Dress = CARVED): void {
  const put = figure(shop, wood, m, h), scale = h / 1.86;
  for (const [s, z] of [[1, -0.05], [-1, 0.14]]) {
    put(limb([[s * 0.1, 0.92, 0], [s * 0.115, 0.5, z * 0.6 + 0.03], [s * 0.125, 0.07, z - 0.03]], 0.095, 0.052), d.skin);
    put(turn(new Profile([[0, 0.058], [0.2, 0.078], [0.38, 0.07], [0.44, 0.03]]), 9, 1), d.gilt, at(s * 0.125, 0.09, z - 0.02, 0, 1, 1, 1, s > 0 ? 0.1 : -0.02));
    put(ballGeo(0.07, 8), d.skin, at(s * 0.13, 0.035, z + 0.05, 0, 1, 0.6, 1.7));
  }
  put(draped([[0.62, 0.232], [0.76, 0.212], [0.98, 0.16]], 12, 0.1, 0.86), d.cloth);
  put(turn(new Profile([[0.92, 0.172], [1, 0.162], [1.22, 0.214], [1.37, 0.206], [1.46, 0.12], [1.5, 0.05]]), 18, 2), d.gilt, at(0, 0, 0, 0, 1, 1, 0.78));
  put(turn(new Profile([[0.93, 0.182], [0.99, 0.176]]), 18, 1), d.cloth, at(0, 0, 0, 0, 1, 1, 0.84));
  // the cloak: a sheet that hangs from his shoulders behind him, in folds, seen from either side
  const n = 14, fall = (out: number) => [0, 0.3, 0.65, 1].map((v) => Array.from({ length: n + 1 }, (_, k) => { const u = (k / n) * 2 - 1, a = u * 1.25, q = 0.21 + 0.13 * v + 0.022 * v * Math.cos(k * 2.6) + out; return new Vector3(Math.sin(a) * q * 1.12, 1.42 - v * 1.02, 0.03 - Math.cos(a) * q * 0.86); }));
  put(facing(grid(fall(0.012), false), () => [0, 0, -1]), d.cloth);
  put(facing(grid(fall(0), false), () => [0, 0, 1]), d.cloth.scale(0.7));
  helmed(put, d, true);
  put(limb([[0.2, 1.38, 0], [0.36, 1.16, 0], [0.42, 1.08, 0.22]], 0.07, 0.042), d.skin);
  put(limb([[-0.2, 1.38, 0], [-0.36, 1.18, 0.06], [-0.26, 1.08, 0.2]], 0.07, 0.042), d.skin);
  spear(put, 0.43, 0.24, 2.3, BRONZE, d.gilt);
  roundShield(shop, wood, at(-0.27 * scale, 1.06 * scale, 0.27 * scale, -0.3).multiply(m), 0.42 * scale, between(d.gilt, BRONZE, 0.6), d.gilt, d.gilt);
}

/** An arm or a leg with its muscles: how thick it is at places evenly along it */
const brawn = (pts: Array<[number, number, number]>, thick: number[]): Geo => tube(pts.map((p) => new Vector3(...p)), (t) => { const q = t * (thick.length - 1), k = Math.min(thick.length - 2, Math.floor(q)); return thick[k] + (thick[k + 1] - thick[k]) * (q - k); }, 12, 4);
/** The giant of a headland, `h` m to the crown of his helmet: at ease on one leg, his spear upright in a hand held high, a great shield on his arm, a cloak behind him to his heels. With all that shows at his size: his muscles, the straps of his skirt, the key round his shield */
export function colossus(shop: ReliefShop, wood: Paint, m: Matrix, h: number, d: Dress = CARVED): void {
  const put = figure(shop, wood, m, h), scale = h / 1.86, mail = between(d.gilt, BRONZE, 0.34), hide = stain(0.52, 0.33, 0.2), boss = (r: number, x: number, y: number, z: number, tint: Color3, sx = 1, sy = 1, sz = 1): void => put(ballGeo(r, 12), tint, at(x, y, z, 0, sx, sy, sz));
  for (const [s, knee, foot] of [[1, 0.035, -0.03], [-1, 0.16, 0.09]]) {
    const x = s > 0 ? 0.125 : -0.16, end = s > 0 ? 0.135 : -0.2;
    put(brawn([[s * 0.1, 0.94, 0], [(s * 0.1 + x) / 2, 0.73, knee * 0.55], [x, 0.51, knee], [(x + end) / 2, 0.3, (knee + foot) / 2 - 0.02], [end, 0.09, foot]], [0.11, 0.104, 0.068, 0.08, 0.046]), d.skin);
    put(brawn([[x, 0.47, knee + 0.012], [(x + end) / 2, 0.3, (knee + foot) / 2 - 0.004], [end, 0.13, foot + 0.008]], [0.07, 0.088, 0.054]), mail);
    boss(0.066, x, 0.515, knee + 0.02, d.gilt, 1, 1.1, 0.95);
    boss(0.07, end, 0.05, foot + 0.07, d.skin, 0.9, 0.62, 1.9);
    put(eased(0.15, 0.032, 0.34, 0.01), hide, at(end, 0, foot + 0.07));
  }
  put(draped([[0.58, 0.222], [0.74, 0.21], [0.98, 0.165]], 13, 0.1, 0.86), d.cloth);
  // the straps of his skirt, two rows of them, a gilt end to each
  for (const [y, long, r, turned] of [[0.93, 0.25, 0.196, 0], [0.99, 0.17, 0.186, 0.5]]) for (let j = 0; j < 18; j++) {
    const f = at(0, 0, 0, 0, 1, 1, 1, -0.17).multiply(at(0, y, r)).multiply(at(0, 0, 0, ((j + turned) / 18) * ROUND)).multiply(at(0, 0, 0, 0, 1, 1, 0.84));
    put(box(0.058, long, 0.02), tone(hide, j + y * 10, 0.3), at(0, -long, 0).multiply(f)); put(box(0.062, 0.04, 0.028), d.gilt, at(0, -long - 0.006, 0).multiply(f));
  }
  put(turn(new Profile([[0.92, 0.172], [1, 0.163], [1.1, 0.178], [1.22, 0.212], [1.34, 0.214], [1.44, 0.15], [1.5, 0.06]]), 26, 3), mail, at(0, 0, 0, 0, 1, 1, 0.76));
  for (const s of [-1, 1]) {
    boss(0.1, s * 0.083, 1.29, 0.092, mail, 1.05, 0.74, 0.66);
    for (const y of [1.17, 1.105, 1.04]) boss(0.044, s * 0.042, y, 0.128 - (1.17 - y) * 0.12, mail, 1, 0.74, 0.55);
    put(tube([new Vector3(s * 0.1, 1.38, -0.13), new Vector3(s * 0.125, 1.485, 0), new Vector3(s * 0.1, 1.36, 0.155)], () => 0.034, 8, 4), hide);
    boss(0.03, s * 0.1, 1.355, 0.17, d.gilt); boss(0.05, s * 0.17, 1.45, 0.05, d.gilt, 1, 1, 0.6);
    boss(0.09, s * 0.205, 1.395, 0, d.skin);
  }
  put(turn(new Profile([[0.93, 0.186], [0.99, 0.18]]), 24, 1), hide, at(0, 0, 0, 0, 1, 1, 0.84));
  boss(0.04, 0, 0.96, 0.155, d.gilt, 1, 1, 0.5);
  // the cloak, its folds deeper toward the hem, darker inside
  const n = 26, rows = [0, 0.14, 0.36, 0.64, 1], fold = (k: number) => Math.cos(k * 1.95), fall = (out: number): Geo => { const g = grid(rows.map((v) => Array.from({ length: n + 1 }, (_, k) => { const a = ((k / n) * 2 - 1) * 1.32, q = 0.215 + 0.16 * v + 0.034 * (0.2 + v) * fold(k) + out; return new Vector3(Math.sin(a) * q * 1.2, 1.45 - v * 1.4, 0.02 - Math.cos(a) * q * 0.9 - 0.05 * v); })), false); g.c = rows.flatMap((v) => Array.from({ length: n + 1 }, (_, k) => 0.86 + 0.2 * (0.3 + 0.7 * v) * fold(k)).flatMap((s) => [s, s, s, 1])); return g; };
  put(facing(fall(0.014), () => [0, 0, -1]), d.cloth); put(facing(fall(0), () => [0, 0, 1]), d.cloth.scale(0.66));
  helmed(put, d, true);
  put(tube(([[-0.137, 1.69, 0.03], [-0.085, 1.72, 0.118], [0, 1.7, 0.152], [0.085, 1.72, 0.118], [0.137, 1.69, 0.03]] as const).map((p) => new Vector3(...p)), () => 0.015, 6, 3), d.gilt.scale(0.86));
  for (let k = 0; k < 15; k++) put(box(0.011, 0.135, 0.058), stain(0.45, 0.2, 0.15), at(0, 0.136, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, (36 + k * 12.2 - 90) * DEG)).multiply(at(0, 1.7, -0.01, -RIGHT)));
  // his right hand high on the spear, his left behind the shield
  put(brawn([[0.2, 1.4, 0], [0.33, 1.35, 0.03], [0.45, 1.3, 0.07], [0.48, 1.45, 0.14], [0.485, 1.6, 0.2]], [0.084, 0.08, 0.056, 0.064, 0.042]), d.skin);
  put(tube([new Vector3(0.484, 1.52, 0.168), new Vector3(0.485, 1.58, 0.192)], () => 0.056, 10), d.gilt);
  boss(0.06, 0.488, 1.655, 0.215, d.skin, 1, 1.15, 1.05);
  for (let k = 0; k < 4; k++) put(eased(0.1, 0.026, 0.05, 0.008), d.skin, at(0.49, 1.6 + k * 0.03, 0.262, -0.2));
  put(brawn([[-0.2, 1.4, 0], [-0.31, 1.26, 0.02], [-0.37, 1.12, 0.05], [-0.4, 1.06, 0.14], [-0.42, 1.02, 0.22]], [0.084, 0.08, 0.056, 0.064, 0.042]), d.skin);
  spear(put, 0.49, 0.222, 2.16, stain(0.5, 0.32, 0.18), d.gilt);
  const R = 0.46 * scale, face = at(-0.45 * scale, 0.98 * scale, 0.25 * scale, -0.42).multiply(m);
  roundShield(shop, wood, face, R, between(VERDIGRIS, BRONZE, 0.2), d.gilt, d.gilt);
  shop.put(wood, inlaid((u, v) => { const a = (u / 20) * ROUND, q = 0.67 + 0.14 * v; return [Math.cos(a) * q * R, Math.sin(a) * q * R, 0.158 * R]; }, 20, 0.085, () => [0, 0, 1]), face, { tint: between(BRONZE, SOOT, 0.3) });
}

/** What is left of a giant of stone who stood `h` m high. His head, upright on the frame, chin down: tip the frame to lay it in the grass */
export function giantHead(shop: ReliefShop, wood: Paint, m: Matrix, h: number, d: Dress = CARVED): void {
  const put = figure(shop, wood, at(0, (-1.53 * h) / 1.86, 0).multiply(m), h), plume = d.plume ?? stain(0.7, 0.36, 0.24), pale = between(d.gilt, d.skin, 0.4), on = at(0, 1.7, -0.01, -RIGHT);
  const eye = (s: number): Pt[] => ([[-0.046, 0.002], [-0.02, 0.018], [0.02, 0.013], [0.044, -0.006], [0.016, -0.015], [-0.022, -0.013]] as Pt[]).map(([x, y]): Pt => [x * s, y * s]);
  put(tube([new Vector3(0, 1.39, -0.012), new Vector3(0, 1.6, 0.012)], () => 0.07, 12), d.skin);
  put(ballGeo(0.072, 12), d.cloth, at(0, 1.39, -0.012, 0, 1, 0.3, 1, 0.3, 0.25));
  put(turn(new Profile([[1.5, 0.116], [1.52, 0.138], [1.58, 0.129], [1.7, 0.143], [1.79, 0.113], [1.84, 0.052], [1.855, 0]]), 26, 2), d.gilt);
  for (const [y, r] of [[1.505, 0.143], [1.728, 0.148]]) put(turn(new Profile([[y, r], [y + 0.02, r]]), 26, 1), pale);
  // the eyes and the slit between the cheek pieces, a rim about each
  for (const s of [-1, 1]) { const f = at(s * 0.054, 1.672, 0.124, s * 0.4); put(cutout(eye(1.32), 0.032), pale, f); put(cutout(s > 0 ? eye(1) : eye(1).map(([x, y]): Pt => [-x, y]).reverse(), 0.042), BURNT, f); }
  put(cutout([[-0.018, -0.075], [0.018, -0.075], [0.01, 0.07], [-0.01, 0.07]], 0.03), BURNT, at(0, 1.58, 0.126, 0, 1, 1, 1, 0.06));
  put(box(0.02, 0.11, 0.024), pale, at(0, 1.65, 0.142));
  // the crest on its holder, its hair in locks
  put(crest(20, 220, 0.118, 0.176, 0.036), pale, on); put(crest(26, 214, 0.17, 0.3, 0.052), plume, on);
  for (let k = 0; k < 17; k++) { const a = (31.5 + k * 11.06) * DEG; put(box(0.118, 0.007, 0.058), plume.scale(0.66), at(Math.cos(a) * 0.238, Math.sin(a) * 0.238, 0, 0, 1, 1, 1, 0, a).multiply(on)); }
}
/** His feet in their sandals, where he stood, the shins broken off */
export function giantFeet(shop: ReliefShop, wood: Paint, m: Matrix, h: number, d: Dress = CARVED): void {
  const put = figure(shop, wood, m, h);
  for (const [s, turned, up] of [[1, 0.14, 0.52], [-1, -0.24, 0.31]]) {
    const f = at(s * 0.15, 0, s * -0.02, turned), on = (g: Geo, tint: Color3, q = at(0, 0, 0)): void => put(g, tint, q.multiply(f));
    on(eased(0.17, 0.032, 0.37, 0.01), d.gilt, at(0, 0, 0.06));
    on(brawn([[0, 0.07, -0.06], [0, up * 0.36, -0.05], [0, up, -0.03]], [0.052, 0.062, up > 0.4 ? 0.084 : 0.07]), d.skin);
    // (broken through aslant)
    on(ballGeo(up > 0.4 ? 0.084 : 0.07, 12), d.cloth, at(0, up, -0.03, 0, 1, 0.3, 1, 0.35, s * 0.25));
    on(ballGeo(0.07, 12), d.skin, at(0, 0.062, 0.05, 0, 0.98, 0.72, 1.75));
    // the toes, the great one toward the other foot
    for (let k = 0; k < 5; k++) on(ballGeo(k ? 0.021 : 0.029, 8), d.skin, at(s * (-0.046 + k * 0.0235), 0.052, 0.182 - (k > 1 ? (k - 1) * 0.014 : 0), 0, 1, 0.95, 1.35));
    for (const [z, r, y] of [[0.105, 0.078, 0.05], [0.02, 0.078, 0.09], [-0.045, 0.066, 0.16]]) on(tube(Array.from({ length: 7 }, (_, k) => { const a = (k / 6) * Math.PI; return new Vector3(Math.cos(a) * r, y * 0.6 + Math.sin(a) * y * 0.75, z); }), () => 0.013, 6, 2), d.gilt);
  }
}

/** The block a figure stands on, `r` m across the half: a step, a drum of stone with a band let into it, a cornice. Says how high its top is */
export function pedestal(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, seed: number, rock: Rock = MARBLES): number {
  for (const [y0, y1, q, k] of [[-0.4, 0.26, 1, 0], [0.26, h - 0.24, 0.8, 1], [h - 0.24, h, 0.94, 2]] as const) shop.put(wood, turn(new Profile([[y0, r * q], [y1 - 0.05, r * q], [y1, r * q - 0.05]]), 26, 1), m, { tint: rock(seed + k * 3) });
  shop.put(wood, turn(new Profile([[h * 0.44, r * 0.8 + 0.03], [h * 0.44 + 0.2, r * 0.8 + 0.03]]), 26, 1), m, { tint: FRIEZE });
  return h;
}

// ---- jars, fires ------------------------------------------------------------------------------------------------------------------------------

const JAR = new Profile([[0, 0.17], [0.035, 0.18], [0.07, 0.09], [0.12, 0.12], [0.34, 0.29], [0.52, 0.335], [0.66, 0.29], [0.76, 0.14], [0.82, 0.105], [0.93, 0.115], [0.96, 0.17], [1, 0.175]]);
/** A painted jar with two handles, `h` m high: bands of slip round it and the key pattern on its belly */
export function amphora(shop: ReliefShop, wood: Paint, m: Matrix, h: number, clay = CLAY, slip = SOOT): void {
  const g = at(0, 0, 0, 0, h).multiply(m), e = 0.008, wrap = (y0: number, y1: number, tint: Color3) => shop.put(wood, turn(new Profile([[y0, JAR.r(y0) + e], [(y0 + y1) / 2, JAR.r((y0 + y1) / 2) + e], [y1, JAR.r(y1) + e]]), 26, 2), g, { tint });
  shop.put(wood, turn(JAR, 26, 2), g, { tint: clay });
  for (const [a, b] of [[0.005, 0.1], [0.2, 0.225], [0.42, 0.62], [0.68, 0.7], [0.8, 0.92], [0.97, 1.004]]) wrap(a, b, slip);
  shop.put(wood, inlaid((u, v) => { const y = 0.45 + v * 0.14, q = JAR.r(y) + e + 0.007, a = (u / 13) * ROUND; return [Math.sin(a) * q, y, Math.cos(a) * q]; }, 13, 0.055, (x, _y, z) => [x, 0, z]), g, { tint: clay });
  for (const s of [-1, 1]) shop.put(wood, tube([new Vector3(s * 0.1, 0.92, 0), new Vector3(s * 0.21, 0.93, 0), new Vector3(s * 0.27, 0.84, 0), new Vector3(s * 0.235, 0.7, 0)], () => 0.022, 7, 4), g, { tint: slip });
}

/** A fire in a bronze bowl on three legs, `h` m to its rim */
export function brazier(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, h: number): void {
  const r = h * 0.34;
  for (let k = 0; k < 3; k++) { const a = k * 120 * DEG; strut(shop, wood, m, [Math.sin(a) * r * 0.95, -0.05, Math.cos(a) * r * 0.95], [Math.sin(a) * r * 0.62, h * 0.82, Math.cos(a) * r * 0.62], h * 0.06, BRONZE, 6); }
  shop.put(wood, turn(new Profile([[h * 0.7, r * 0.2], [h * 0.8, r * 0.72], [h * 0.96, r], [h, r * 1.06]]), 18, 2), m, { tint: BRONZE });
  shop.put(wood, turn(new Profile([[h, r * 0.94], [h + 0.02, r * 0.94]]), 18, 1), m, { tint: SOOT });
  for (let k = 0; k < 5; k++) { const a = k * 72 * DEG, q = k ? r * 0.42 : 0, t = h * (k ? 0.36 + 0.14 * hash(k, 3) : 0.7); shop.put(lit, turn(new Profile([[0, r * 0.2], [t * 0.3, r * (k ? 0.3 : 0.42)], [t, 0]]), 8, 2), at(Math.sin(a) * q, h - 0.02, Math.cos(a) * q, a, 1, 1, 1, k ? 0.16 : 0).multiply(m), { tint: k % 2 ? stain(1, 0.62, 0.2) : stain(1, 0.86, 0.42) }); }
}

// ---- inlay ------------------------------------------------------------------------------------------------------------------------------------

/** The strokes of the key pattern, along and up, both 0 to 1 */
const KEY: Array<[number, number, number, number]> = [[0, 0, 1, 0], [0.14, 0, 0.14, 1], [0.14, 1, 0.84, 1], [0.84, 0.36, 0.84, 1], [0.44, 0.36, 0.84, 0.36], [0.44, 0.36, 0.44, 0.68]];
/** The key pattern, `n` times over, as strips laid on something: `on` says where a place in it is (0 to `n` along, 0 to 1 up), `line` is a strip's half width for the pattern's height */
export function inlaid(on: (u: number, v: number) => [number, number, number], n: number, line: number, look: (x: number, y: number, z: number) => [number, number, number] = () => [0, 1, 0]): Geo {
  const g: Geo = { p: [], i: [] };
  for (let k = 0; k < n; k++) for (const [a, b, c, d] of KEY) {
    const q = g.p.length / 3;
    g.p.push(...on(k + a - line, b - line), ...on(k + c + line, b - line), ...on(k + c + line, d + line), ...on(k + a - line, d + line));
    g.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  return facing(g, look);
}
/** The key pattern round a place, from `r0` to `r1` m out, lying at `y` */
export const keyRing = (x: number, y: number, z: number, r0: number, r1: number, n: number): Geo => inlaid((u, v) => { const a = (u / n) * ROUND, r = r0 + (r1 - r0) * v; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }, n, 0.09);
/** A flat ring */
export const band = (x: number, y: number, z: number, r0: number, r1: number, n = 72): Geo => { const g: Geo = { p: [], i: [] }; for (let k = 0; k <= n; k++) { const a = (k / n) * ROUND; g.p.push(x + Math.cos(a) * r0, y, z + Math.sin(a) * r0, x + Math.cos(a) * r1, y, z + Math.sin(a) * r1); if (k < n) g.i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); } return facing(g, () => [0, 1, 0]); };
/** The sun of so many rays, let into a floor: a leaf to each, long and short by turns */
export function sunburst(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, ways: number, long: Color3, short: Color3, heart: Color3): void {
  for (let k = 0; k < ways; k++) {
    const a = (k / ways) * ROUND, q = k % 2 ? r * 0.7 : r, w = (ROUND / ways) * 0.42, near = r * 0.36, p = (s: number, b: number): Pt => [x + Math.cos(a + b) * s, z + Math.sin(a + b) * s];
    shop.put(wood, cap([p(near, -w), p(q, 0), p(near, w)], y), undefined, { tint: k % 2 ? short : long });
  }
  shop.put(wood, cap(Array.from({ length: 24 }, (_, k): Pt => [x + Math.cos((k / 24) * ROUND) * r * 0.27, z + Math.sin((k / 24) * ROUND) * r * 0.27]), y), undefined, { tint: heart });
}

// ---- trees --------------------------------------------------------------------------------------------------------------------------------------

/** A cypress: a flame clipped in furrows, `h` m high, on a short stem */
export function cypress(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, colour: Color3, seed: number): void {
  const n = 9, rows = [[0, 0.02], [0.03, 0.075], [0.12, 0.118], [0.3, 0.13], [0.5, 0.112], [0.7, 0.078], [0.88, 0.038], [1, 0.002]], c: number[] = [];
  const g = facing(grid(rows.map(([t, q]) => Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * ROUND + t * 0.7, R = h * q * (k % 2 ? 0.84 : 1.04), s = (k % 2 ? 0.72 : 1.05) * (0.86 + 0.26 * t); c.push(s, s, s, 1); return new Vector3(Math.sin(a) * R, t * h * 0.9, Math.cos(a) * R); })), true), (px, _y, pz) => [px, 0, pz]);
  g.c = c;
  shop.put(satin, turn(new Profile([[-0.15, h * 0.022 + 0.08], [h * 0.14, h * 0.016 + 0.06]]), 8, 1), at(x, y, z), { tint: BARK });
  shop.put(satin, g, at(x, y + h * 0.1, z, hash(seed, 1) * 6, 1, 1, 1, (hash(seed, 2) - 0.5) * 0.05, (hash(seed, 3) - 0.5) * 0.05), { tint: colour });
}

const PUFF = turn(new Profile([[-1, 0], [0, 1], [1, 0]]), 13, 3);
/** An olive: three strands of trunk wound about one another, each to a head or two of grey green, `r` m across the half in all and `bare` m clear of the ground */
export function olive(shop: ReliefShop, wood: Paint, satin: Paint, x: number, y: number, z: number, r: number, bare: number, seed: number, leaf = stain(0.56, 0.65, 0.42)): void {
  const m = at(x, y, z, hash(seed, 1) * 6), thick = 0.1 + r * 0.075, pale = between(leaf, stain(0.74, 0.8, 0.58), 0.45), head = (a: number, out: number, up: number, q: number, tint: Color3) => shop.put(satin, PUFF, at(Math.sin(a) * out, up, Math.cos(a) * out, a, q, q * 0.8, q).multiply(m), { tint });
  for (let k = 0; k < 3; k++) {
    const a = k * 2.09, p = (q: number, b: number, h: number) => new Vector3(Math.sin(a + b) * q, h, Math.cos(a + b) * q), up = bare + r * (0.42 + 0.2 * hash(seed + k, 2)), out = r * (0.44 + 0.12 * hash(seed + k, 3)), q = r * (0.5 + 0.1 * hash(seed + k, 4));
    shop.put(wood, tube([p(thick * 2.1, -0.4, -0.2), p(thick * 1.05, 0.5, bare * 0.42), p(thick * 1.25, 1.5, bare * 0.86), p(out * 0.95, 2, up)], (s) => thick * (1.15 - 0.72 * s), 7, 3), m, { tint: between(tone(BARK, seed + k, 0.4), stain(0.62, 0.54, 0.44), 0.4) });
    head(a + 2, out, up + q * 0.42, q, tone(leaf, seed * 3 + k, 0.24));
    head(a + 3, out * 0.9, up + q * 0.75, q * 0.72, tone(pale, seed * 5 + k, 0.24));
  }
  head(1, 0, bare + r * 1.12, r * 0.58, tone(pale, seed * 7, 0.2));
}

/** A ring of stones about a tree's foot with earth in it, `r` m across the half and `h` high, to sit on */
export function treeRing(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, seed: number, rock: Rock = MARBLES): void {
  const n = Math.max(8, Math.round(r * 5.2));
  shop.put(wood, turn(new Profile([[-0.3, r - 0.2], [h - 0.12, r - 0.2]]), 24, 1), m, { tint: stain(0.36, 0.25, 0.17) });
  for (let k = 0; k < n; k++) shop.put(wood, eased(((ROUND * r) / n) * 0.96, h + 0.3 + 0.04 * hash(seed + k, 3), 0.62, 0.06), at(0, -0.3, r - 0.32).multiply(at(0, 0, 0, (k / n) * ROUND)).multiply(m), { tint: rock(seed + k * 3) });
}

// ---- what has fallen ---------------------------------------------------------------------------------------------------------------------------------

/** A drum of a column, its flutes and both its ends; `slant`: how much of its width its top falls from one side to the other */
export function drum(r: number, h: number, slant = 0, n = 12): Geo {
  const c: number[] = [], ring = (y: number, q: number, s: number) => Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * ROUND, R = r * q * (k % 2 ? 0.87 : 1), t = s * (k % 2 && q ? 0.68 : 1.06); c.push(t, t, t, 1); return new Vector3(Math.sin(a) * R, y + (y > 0 ? Math.sin(a) * slant * r * q : 0), Math.cos(a) * R); });
  // (the ends' rings are apart from the side's, so that the rim is sharp)
  const g = facing(grid([ring(0, 0, 0.9), ring(0, 1, 0.9), ring(0, 1, 1), ring(h, 1, 1), ring(h, 1, 1.05), ring(h, 0, 1.05)], true), (x, _y, z) => [x, 0, z]);
  g.c = c;
  return g;
}
/** What still stands of a column, `h` m of it in drums, the topmost broken off aslant; on its foot */
export function stump(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, seed: number, rock: Rock = MARBLES): void {
  shop.put(wood, eased(r * 2.9, 0.62, r * 2.9, 0.06), at(0, -0.4, 0).multiply(m), { tint: rock(seed) });
  shop.put(wood, turn(new Profile([[0.22, r * 1.3], [0.36, r * 1.3], [0.42, r * 1.1], [0.5, r * 1.16], [0.56, r * 1.04]]), 16, 1), m, { tint: rock(seed + 1) });
  const n = Math.max(1, Math.round(h / (r * 2.1))), t = h / n;
  for (let k = 0; k < n; k++) shop.put(wood, drum(r * (1 - (0.06 * k) / n), t - 0.03, k === n - 1 ? 0.55 : 0), at((hash(seed + k, 5) - 0.5) * 0.1 * r, 0.56 + k * t, (hash(seed + k, 6) - 0.5) * 0.1 * r, seed + k).multiply(m), { tint: rock(seed + k * 3 + 2) });
}
/** A column that fell and broke: its drums in a row from a place on `way` (radians round from x), each settled into the ground, the head beyond the last */
export function fallen(shop: ReliefShop, wood: Paint, x: number, z: number, way: number, r: number, drums: number, floor: HeightField, seed: number, rock: Rock = MARBLES): void {
  let s = 0;
  for (let k = 0; k <= drums; k++) {
    const head = k === drums, l = head ? r * 0.9 : r * (2 + 0.7 * hash(seed + k, 5)), mid = s + l / 2, px = x + Math.cos(way) * mid + (hash(seed + k, 6) - 0.5) * r * 0.5, pz = z + Math.sin(way) * mid + (hash(seed + k, 7) - 0.5) * r * 0.5, turned = -way + (hash(seed + k, 8) - 0.5) * 0.34;
    // (laid down along its own x: its axis, y, tipped over)
    const f = at(-l / 2, 0, 0, 0, 1, 1, 1, 0, -RIGHT).multiply(at(px, floor(px, pz) + r * 0.82, pz, turned));
    if (head) { shop.put(wood, turn(new Profile([[0, r * 0.86], [r * 0.2, r * 0.95], [r * 0.5, r * 1.25]]), 16, 1), f, { tint: rock(seed + 40) }); shop.put(wood, eased(r * 2.6, r * 0.4, r * 2.6, 0.05), at(0, r * 0.5, 0, 0.4).multiply(f), { tint: rock(seed + 41) }); }
    else shop.put(wood, drum(r * (1 - 0.03 * k), l), at(0, 0, 0, seed + k).multiply(f), { tint: rock(seed + k * 3) });
    s += l + r * (0.16 + 0.5 * hash(seed + k, 9));
  }
}

// ---- the sea's -------------------------------------------------------------------------------------------------------------------------------------------

/** A long ship with her oars out, `long` m from her ram to her stern, an eye either side of her bow, one square sail (`bare`: lying to, without it); her bow toward `way` (radians round from x) */
export function trireme(shop: ReliefShop, wood: Paint, cloth: Paint, x: number, y: number, z: number, long: number, way: number, o: { hull?: Color3; band?: Color3; sail?: Color3; sign?: Color3; bare?: boolean } = {}): void {
  const m = at(x, y, z, -way), half = long / 2, n = 18, T = (k: number) => (k / n) * 2 - 1, beam = (t: number) => long * 0.085 * Math.max(0, 1 - Math.abs(t) ** 2.6) ** 0.7, rim = (t: number) => long * (0.072 + (t > 0 ? 0.05 : 0.1) * t ** 4), hull = o.hull ?? stain(0.52, 0.31, 0.17), stripe = o.band ?? stain(0.78, 0.4, 0.27);
  const run = <A>(of: (t: number) => A): A[] => Array.from({ length: n + 1 }, (_, k) => of(T(k)));
  shop.put(wood, facing(grid(run((t) => { const b = beam(t), h = rim(t); return [[-1, h], [-1, h * 0.45], [-0.62, -long * 0.02], [0, -long * 0.045], [0.62, -long * 0.02], [1, h * 0.45], [1, h]].map(([a, v]) => new Vector3(t * half, v, a * b)); }), false), (_x, v, w) => [0, v - 1, w * 3]), m, { tint: hull });
  shop.put(wood, facing(grid(run((t) => [-1, 1].map((a) => new Vector3(t * half * 0.985, rim(t) * 0.84, a * beam(t) * 0.94))), false), () => [0, 1, 0]), m, { tint: stain(0.86, 0.66, 0.4) });
  for (const s of [-1, 1]) {
    // her rail and the painted strake under it
    shop.put(wood, tube(run((t) => new Vector3(t * half, rim(t), s * beam(t))), () => long * 0.0085, 6), m, { tint: stripe });
    shop.put(wood, facing(grid(run((t) => [0.86, 0.6].map((v) => new Vector3(t * half, rim(t) * v, s * (beam(t) + 0.02)))), false), () => [0, 0, s]), m, { tint: stripe });
    // her eye, and her oars dipping together
    const e = 0.8, f = at(e * half, rim(e) * 0.72, s * (beam(e) + 0.03), s > 0 ? 0.42 : Math.PI - 0.42).multiply(m);
    for (const [q, d, c] of [[0.021, 0.04, PLAIN], [0.0115, 0.07, SOOT]] as const) shop.put(wood, turn(new Profile([[0, long * q], [d, long * q]]), 14, 1), at(0, 0, 0, 0, 1.25, 1, 1, RIGHT).multiply(f), { tint: c });
    for (let k = 0; k < 13; k++) { const t = -0.62 + k * 0.095; shop.put(wood, tube([new Vector3(t * half, rim(t) * 0.5, s * beam(t) * 0.9), new Vector3(t * half - long * 0.035, -long * 0.03, s * (beam(t) + long * 0.13))], (q) => long * (q > 0.8 ? 0.0058 : 0.0034), 5), m, { tint: stain(0.9, 0.7, 0.42) }); }
  }
  // the ram, the stern that curls in over the helmsman, the stem
  shop.put(wood, turn(new Profile([[0, long * 0.02], [long * 0.05, long * 0.017], [long * 0.07, long * 0.005]]), 8, 1), at(half * 0.95, long * 0.006, 0, 0, 1, 1, 1, 0, -RIGHT).multiply(m), { tint: GILT });
  for (const [q, w] of [[1, 0], [0.8, 0.12], [0.8, -0.12]]) shop.put(wood, tube([[-0.97, 0.1], [-1.07, 0.24], [-1.04, 0.38], [-0.9, 0.44 * q + 0.02]].map(([a, v]) => new Vector3(a * half, v * long * 0.6, w * long * 0.1)), (t) => long * (0.014 - 0.008 * t), 7, 4), m, { tint: GILT });
  shop.put(wood, tube([[0.94, 0.06], [1.03, 0.17], [1, 0.25]].map(([a, v]) => new Vector3(a * half, v * long * 0.6, 0)), (t) => long * (0.013 - 0.006 * t), 7, 4), m, { tint: stripe });
  const deck = rim(0) * 0.84, tall = long * 0.5, mx = long * 0.04;
  shop.put(wood, turn(new Profile([[0, long * 0.012], [tall, long * 0.008]]), 8, 1), at(mx, deck, 0).multiply(m), { tint: BARK });
  shop.put(wood, tube([new Vector3(mx + 0.05, deck + tall * 0.9, -long * 0.2), new Vector3(mx + 0.05, deck + tall * 0.9, long * 0.2)], () => long * 0.006, 6), m, { tint: BARK });
  if (o.bare) { shop.put(cloth, tube([new Vector3(mx + 0.05, deck + tall * 0.86, -long * 0.18), new Vector3(mx + 0.05, deck + tall * 0.84, 0), new Vector3(mx + 0.05, deck + tall * 0.86, long * 0.18)], () => long * 0.013, 7, 4), m, { tint: o.sail ?? stain(0.97, 0.92, 0.8) }); return; }
  // a sail filled by the wind, a sun painted on it
  const rows = 5, cols = 8, bulge = (u: number, v: number) => mx + long * (0.02 + 0.075 * (1 - u * u) * (0.3 + 0.7 * Math.sin(v * Math.PI)));
  const cut = grid(Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, k) => { const u = (k / cols) * 2 - 1, v = j / rows; return new Vector3(bulge(u, v), deck + tall * (0.2 + 0.7 * v), u * long * 0.19 * (1 - 0.06 * v)); })), false);
  for (const s of [1, -1]) shop.put(cloth, facing({ p: cut.p.slice(), i: cut.i.slice() }, () => [s, 0, 0]), m, { tint: o.sail ?? stain(0.97, 0.92, 0.8) });
  for (let k = 0; k < 8; k++) shop.put(cloth, ray(long * 0.022, long * 0.075, long * 0.012, long * 0.006), at(0, 0, 0, 0, 1, 1, 1, 0, k * 45 * DEG).multiply(at(bulge(0, 0.55) + 0.06, deck + tall * 0.58, 0, RIGHT)).multiply(m), { tint: o.sign ?? stripe });
}
