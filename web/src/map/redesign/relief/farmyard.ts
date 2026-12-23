// What a farm has on a carved map: fields laid with ridges and rows, hedges, barns and stacks of hay, a bridge of stone over a river, the river's own falls of
// bent laths, a mill's wheel, and the small things about a yard. As what is built of boards (relief/joinery.ts) and of blocks (relief/masonry.ts), all of one
// stained wood and told its colour, in a frame of its own: y up, z toward whoever stands before it, `u` to that one's right. Drawn only.
// Lifted from finished maps, for the farms to share: the cottage, the windmill, the haystack and the poplar are the castle's (relief/maps/medieval_2.ts).
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import type { HeightField } from "../../terrain";
import { facing, grid } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BROWN, CREAM, HONEY, RIGHT, by, door, pane, pitched, planks, ribbed, standing, strut, tone } from "./joinery";
import { ease } from "./lay";
import { cone, coping, courses, stone, stones } from "./masonry";
import { BARK, BURNT, ballTree } from "./scenery";
import { eased } from "./storeys";
import { ReliefShop, between, stain } from "./veneer";

export const CLAY = stain(0.86, 0.47, 0.27), STRAW = stain(0.95, 0.8, 0.4), GOLD = stain(0.97, 0.76, 0.3), TEAL = stain(0.27, 0.56, 0.52), WHITE = stain(0.96, 0.95, 0.9);
/** Field stone, from its darkest to its palest */
export const FIELDSTONE = stones(stain(0.6, 0.57, 0.52), stain(0.87, 0.83, 0.75));

// ---- fields -------------------------------------------------------------------------------------------------------------------

/** Where a field lies: its middle, half its width and its depth, and how far round it is turned */
export interface Plot { x: number; z: number; hx: number; hz: number; turn: number }

/** The lines of a field's rows, `apart` m from one another down its length, each as far as it lies `clear` m in from the field's edge */
export function rowsOf(inside: (x: number, z: number) => number, f: Plot, apart: number, clear: number, step = 1): Pt[][] {
  const c = Math.cos(f.turn), s = Math.sin(f.turn), n = Math.floor((f.hx * 2) / apart), out: Pt[][] = [];
  for (let k = 0; k < n; k++) {
    const u = (k - (n - 1) / 2) * apart;
    let run: Pt[] = [];
    for (let v = -f.hz - 1; v <= f.hz + 1.001; v += step) {
      const x = f.x + u * c - v * s, z = f.z + u * s + v * c;
      if (inside(x, z) > clear) run.push([x, z]);
      else { if (run.length > 2) out.push(run); run = []; }
    }
    if (run.length > 2) out.push(run);
  }
  return out;
}

/** A ridge along a line, over ground that rolls: `half` m to either side of it and `up` m high, rounded over, its ends run out */
export function ridge(line: Pt[], high: HeightField, half: number, up: number): Geo {
  const n = line.length;
  return facing(grid(line.map(([x, z], k) => {
    const [a, b] = line[Math.max(0, k - 1)], [c, e] = line[Math.min(n - 1, k + 1)], l = Math.hypot(c - a, e - b) || 1, end = k === 0 || k === n - 1;
    return [-1, -0.66, 0, 0.66, 1].map((t) => {
      const r = t * half * (end ? 0.6 : 1), px = x + ((e - b) / l) * r, pz = z - ((c - a) / l) * r;
      return new Vector3(px, high(px, pz) - 0.02 + (end ? 0 : up * Math.sqrt(1 - t * t)), pz);
    });
  }), false), () => [0, 1, 0]);
}

/** A pumpkin `r` m across the half, its stalk on it */
export function pumpkin(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, seed: number): void {
  const m = at(x, y, z, seed, r, r * 0.95, r, (hash(seed, 1) - 0.5) * 0.4, (hash(seed, 2) - 0.5) * 0.4);
  shop.put(satin, ribbed(turn(new Profile([[-0.02, 0.35], [0.14, 0.8], [0.62, 1], [1.12, 0.72], [1.22, 0.16]]), 16, 2), 16, 0.22), m, { tint: tone(stain(0.93, 0.55, 0.2), seed, 0.3) });
  shop.put(satin, turn(new Profile([[1.1, 0.16], [1.5, 0.1]]), 7, 1), m, { tint: stain(0.42, 0.5, 0.22) });
}

// ---- what grows ----------------------------------------------------------------------------------------------------------------

/** A clipped hedge along a line, grown out a little since: `half` m to either side and `up` m high, its ends rounded, darker toward its foot */
export function hedge(shop: ReliefShop, satin: Paint, line: Pt[], high: HeightField, half: number, up: number, colour: Color3, bright: Color3, seed: number): void {
  const [[a, b], [c, e]] = [line[0], line[line.length - 1]], long = Math.hypot(c - a, e - b), n = Math.max(4, Math.round(long / 0.42)), ux = (c - a) / long, uz = (e - b) / long, around = 9, g: Geo = { p: [], i: [], c: [] };
  for (let k = 0; k <= n; k++) {
    const t = k / n, end = Math.min(1, Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, Math.min(t, 1 - t) * long / 0.5)) ** 2)) + 0.02), x = a + ux * long * t, z = b + uz * long * t, y = high(x, z);
    for (let j = 0; j < around; j++) {
      // (up one side, over and down the other: square in the shoulder, as shears leave it)
      const q = (j / (around - 1)) * Math.PI, cs = Math.cos(q), sn = Math.sin(q), box = (Math.abs(cs) ** 3.2 + Math.abs(sn) ** 3.2) ** (-1 / 3.2), lump = (0.9 + 0.24 * hash(seed + k * 11 + j, 1)) * (0.35 + 0.65 * end), r = cs * box * half * lump, v = sn * box * up * lump;
      g.p.push(x - uz * r, y - 0.06 + v, z + ux * r);
      const shade = (0.62 + 0.4 * (v / up)) * (0.9 + 0.2 * hash(seed + k * 11 + j, 2)); g.c!.push(shade, shade, shade, 1);
      if (k < n && j + 1 < around) { const o = k * around + j; g.i.push(o, o + around, o + 1, o + 1, o + around, o + around + 1); }
    }
  }
  shop.put(satin, facing(g, (_x, y) => [0, y, 0]), undefined, { tint: between(colour, bright, 0.45 + 0.3 * hash(seed, 3)) });
}

/** A tree clipped tall and narrow, `h` m high */
export function poplar(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, colour: Color3, seed: number): void {
  shop.put(satin, turn(new Profile([[-0.15, 0.2], [h * 0.2, 0.16]]), 9, 1), at(x, y, z), { tint: BARK });
  shop.put(satin, turn(new Profile([[0, 0], [h * 0.06, h * 0.1], [h * 0.3, h * 0.155], [h * 0.62, h * 0.11], [h * 0.86, 0]]), 18, 3), at(x, y + h * 0.14, z, hash(seed, 1) * 6, 1, 1, 1, (hash(seed, 2) - 0.5) * 0.05), { tint: colour });
}

/** An apple tree, its crown `r` m across the half and `stem` m off the ground, apples all over it and some fallen; `skirt` m of low growth about its foot */
export function appleTree(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, stem: number, colour: Color3, fruit: Color3, seed: number, skirt = 0): void {
  ballTree(shop, satin, x, y, z, r, stem, colour, seed);
  const n = 13;
  for (let k = 0; k < n; k++) {
    const v = 0.8 - (k / n) * 1.3, a = k * 2.4 + seed, q = Math.sqrt(1 - v * v);
    shop.put(satin, ballGeo(0.16, 5), at(x + Math.cos(a) * q * r * 0.99, y + stem + r * 0.93 + v * r * 0.95, z + Math.sin(a) * q * r * 0.99), { tint: tone(fruit, seed + k, 0.4) });
  }
  if (skirt) for (let k = 0; k < 5; k++) { const a = k * 1.257 + seed; shop.put(satin, ballGeo(1, 8), at(x + Math.cos(a) * skirt * 0.6, y + 0.24, z + Math.sin(a) * skirt * 0.6, 0, skirt * 0.46, 0.42 + 0.14 * hash(seed + k, 5), skirt * 0.46), { tint: tone(colour, seed + k, 0.4) }); }
}

// ---- hay and straw ---------------------------------------------------------------------------------------------------------------

/** A stack of hay, bound twice */
export function haystack(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number): void {
  const f = new Profile([[-0.1, r * 0.86], [r * 0.5, r], [r * 1.2, r * 0.8], [r * 1.9, 0]]), m = at(x, y, z, 0.4);
  shop.put(wood, ribbed(turn(f, 26, 3), 26, 0.12), m, { tint: STRAW });
  for (const t of [0.42, 0.92]) shop.put(wood, turn(new Profile([[r * t, f.r(r * t) + 0.04], [r * t + 0.12, f.r(r * t + 0.12) + 0.04]]), 26, 1), m, { tint: CLAY });
  strut(shop, wood, m, [0, r * 1.6, 0], [0, r * 1.9 + 0.7, 0], 0.12, BROWN, 6);
}

/** Straw rolled up, two rolls and one on them, their ends toward one: `r` m each across the half */
export function rolls(shop: ReliefShop, wood: Paint, m: Matrix, r: number, long: number, seed: number): void {
  for (const [k, u, v] of [[0, -r * 1.02, r * 0.94], [1, r * 1.02, r * 0.94], [2, 0, r * 2.66]] as const) {
    const lie = at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(by(m, u, v, 0, (hash(seed + k, 1) - 0.5) * 0.16));
    shop.put(wood, ribbed(turn(new Profile([[-long / 2, r * 0.96], [-long / 2 + 0.06, r], [long / 2 - 0.06, r], [long / 2, r * 0.96]]), 22, 1), 22, 0.14), lie, { tint: tone(STRAW, seed + k, 0.2) });
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) shop.put(wood, turn(new Profile([[0, r * (0.94 - j * 0.24)], [0.02 + j * 0.012, r * (0.94 - j * 0.24)]]), 18, 1), at(0, 0, 0, 0, 1, 1, 1, s > 0 ? 0 : 180 * DEG).multiply(at(0, (s * long) / 2, 0)).multiply(lie), { tint: tone(j % 2 ? STRAW : between(STRAW, BROWN, 0.35), seed + j, 0.12) });
  }
}

/** A cart's wheel standing across the frame, `r` m across the half */
function cartWheel(shop: ReliefShop, wood: Paint, m: Matrix, r: number): void {
  const n = 18;
  shop.put(wood, facing(grid([-0.09, 0.09].flatMap((z) => (z < 0 ? [r * 0.8, r] : [r, r * 0.8]).map((q) => Array.from({ length: n }, (_, k) => new Vector3(Math.cos((k / n) * Math.PI * 2) * q, Math.sin((k / n) * Math.PI * 2) * q, z)))), true), (x, y) => [x, y, 0]), m, { tint: BROWN });
  for (let k = 0; k < 4; k++) shop.put(wood, box(r * 1.7, 0.12, 0.1), at(0, -0.06, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, k * 45 * DEG)).multiply(m), { tint: HONEY });
  shop.put(wood, turn(new Profile([[-0.16, 0.16], [0.16, 0.16]]), 10, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: BARK });
}

/** A cart piled with hay, its shafts down before it, `long` m from end to end */
export function hayCart(shop: ReliefShop, wood: Paint, m: Matrix, long: number, seed: number): void {
  const w = long * 0.42, bed = 0.95, body = long * 0.62;
  for (let k = 0; k < 7; k++) shop.put(wood, box(w, 0.12, body / 7 - 0.04), at(0, bed, (k - 3) * (body / 7) - 0.3).multiply(m), { tint: tone(HONEY, seed + k, 0.3) });
  for (const s of [-1, 1]) {
    cartWheel(shop, wood, at((s * (w + 0.34)) / 2, 0.82, -0.3, 90 * DEG).multiply(m), 0.86);
    for (const v of [0.2, 0.55]) shop.put(wood, box(0.1, 0.24, body), at((s * w) / 2, bed + v, -0.3).multiply(m), { tint: tone(BROWN, seed + s, 0.3) });
    strut(shop, wood, m, [s * w * 0.34, bed, body / 2 - 0.4], [s * w * 0.3, 0.12, long * 0.52], 0.13, HONEY);
  }
  for (const [x, y, z, r, up] of [[0, 0.35, -0.3, 1, 0.86], [w * 0.2, 0.75, -0.8, 0.7, 0.7], [-w * 0.18, 0.8, 0.25, 0.66, 0.66]] as const) shop.put(wood, ribbed(ballGeo(1, 18), 19, 0.12), at(x, bed + y, z, seed, w * 0.62 * r, up, body * 0.5 * r).multiply(m), { tint: tone(STRAW, seed + y * 9, 0.16) });
}

// ---- houses ----------------------------------------------------------------------------------------------------------------------

/** A cottage of plaster between timbers, its gable toward one, under thatch or tiles */
export function cottage(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, w: number, d: number, roof: Color3, seed: number, h = 2.9): void {
  const rise = 2.7, up = 0.35;
  courses(shop, wood, at(0, -0.4, 0).multiply(m), w + 0.24, up + 0.4, d + 0.24, seed);
  planks(shop, wood, at(0, up, 0).multiply(m), w, h, d, CREAM, seed, 1.5);
  const top = up + h, rear = at(0, 0, 0, Math.PI).multiply(m);
  for (const f of [m, rear]) {
    standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, rise]], 0.16, CREAM, by(f, 0, top, d / 2 + 0.01));
    const z = d / 2 + 0.05, beam = (a: Pt, b: Pt) => strut(shop, wood, f, [a[0], a[1], z], [b[0], b[1], z], 0.2, tone(BROWN, seed + a[0] * 3 + b[1], 0.3));
    for (const s of [-1, 1]) { beam([(s * w) / 2, up], [(s * w) / 2, top]); beam([s * w * 0.46, up + 0.1], [s * w * 0.2, top]); beam([s * w * 0.22, top], [0, top + rise * 0.55]); }
    beam([-w / 2, top], [w / 2, top]);
    beam([0, top], [0, top + rise * 0.9]);
  }
  pitched(shop, wood, at(0, top, 0).multiply(m), w, d, rise, 0.5, roof, seed, 5);
  door(shop, wood, m, 0, up, d / 2 + 0.04, 0.95, 2, TEAL, BROWN);
  for (const s of [-1, 1]) {
    const side = at(0, 0, 0, s * RIGHT).multiply(m);
    for (const u of [-0.95, 0.95]) pane(shop, wood, lit, side, u, up + 1.1, w / 2, 0.8, 0.95, BROWN, true);
    for (const u of [-d / 2, 0, d / 2]) strut(shop, wood, side, [u, up, w / 2 + 0.02], [u, top, w / 2 + 0.02], 0.2, BROWN);
  }
  pane(shop, wood, lit, rear, 0, up + 1, d / 2, 0.9, 0.95, BROWN, true);
  courses(shop, wood, at(w * 0.28, top + 0.6, -d * 0.18).multiply(m), 0.8, rise - 0.1, 0.8, seed + 3);
}

/** A slope of a roof, boards lapped from its eave up: from one place across the frame [right, up] to another, `long` m deep */
function lapped(shop: ReliefShop, wood: Paint, m: Matrix, a: Pt, b: Pt, long: number, rows: number, colour: Color3, seed: number): void {
  const dx = a[0] - b[0], dy = b[1] - a[1], t = Math.hypot(dx, dy) / rows, side = Math.sign(dx) || 1, lean = Math.atan2(dy, Math.abs(dx)) - 0.06;
  for (let k = 0; k < rows; k++) { const q = (k + 0.5) / rows; shop.put(wood, box(t * 1.14, 0.13, long - (k % 2) * 0.12), by(m, a[0] - dx * q, a[1] + dy * q, 0, 0, 0, side * lean), { tint: tone(colour, seed * 17 + k * 3 + side, 0.34) }); }
}

/** A body of upright boards, `w` wide, `h` high and `d` deep, its foot at the frame's */
export function boarded(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, colour: Color3, seed: number, wide = 0.56): void {
  shop.put(wood, box(w - 0.1, h, d - 0.1), m, { tint: BURNT });
  for (let f = 0; f < 4; f++) {
    const [long, out] = f % 2 ? [d, w] : [w, d], n = Math.max(1, Math.round(long / wide)), face = at(0, 0, 0, f * RIGHT).multiply(m);
    for (let k = 0; k < n; k++) shop.put(wood, box(long / n - 0.045, h, 0.12), by(face, (k + 0.5) * (long / n) - long / 2, 0, out / 2 - 0.02), { tint: tone(colour, seed + f * 23 + k, 0.24) });
  }
}

/** A barn of upright boards under a roof broken twice, its wide doors toward one and braced across, a hoist over the loft's */
export function barn(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, colour: Color3, roof: Color3, trim: Color3, seed: number): void {
  const h = 2.6, knee: Pt = [w * 0.31, h + 1.75], top = h + 2.75, over = 0.42;
  courses(shop, wood, at(0, -0.4, 0).multiply(m), w + 0.2, 0.62, d + 0.2, seed);
  boarded(shop, wood, at(0, 0.2, 0).multiply(m), w, h - 0.2, d, colour, seed);
  for (const f of [m, at(0, 0, 0, Math.PI).multiply(m)]) {
    standing(shop, wood, [[-w / 2, h], [w / 2, h], knee, [0, top], [-knee[0], knee[1]]], 0.16, tone(colour, seed, 0.1), by(f, 0, 0, d / 2 + 0.03));
    // the trim along its eaves, and the doors with their braces
    const z = d / 2 + 0.1, bar = (a: Pt, b: Pt, t = 0.17) => strut(shop, wood, f, [a[0], a[1], z], [b[0], b[1], z], t, trim);
    for (const s of [-1, 1]) { bar([(s * w) / 2, 0.2], [(s * w) / 2, h]); bar([(s * w) / 2, h], [s * knee[0], knee[1]]); bar([s * knee[0], knee[1]], [0, top]); }
    bar([-w / 2, h], [w / 2, h]);
    const wide = 1.35, tall = 2.2;
    shop.put(wood, box(wide * 2, tall, 0.1), by(f, 0, 0.1, d / 2 + 0.04), { tint: tone(colour, seed + 9, 0.1).scale(0.72) });
    for (const s of [-1, 1]) { const [a, b] = [s * 0.06, s * wide]; bar([a, 0.1], [a, tall + 0.1], 0.13); bar([b, 0.1], [b, tall + 0.1], 0.15); bar([a, 0.2], [b, tall], 0.12); bar([b, 0.2], [a, tall], 0.12); for (const v of [0.18, tall + 0.05]) bar([a, v], [b, v], 0.14); }
    shop.put(wood, box(1.1, 1.05, 0.12), by(f, 0, h + 0.55, d / 2 + 0.06), { tint: BURNT });
    for (const [a, b] of [[[-0.6, h + 0.5], [0.6, h + 0.5]], [[-0.6, h + 1.65], [0.6, h + 1.65]], [[-0.6, h + 0.5], [-0.6, h + 1.65]], [[0.6, h + 0.5], [0.6, h + 1.65]]] as Array<[Pt, Pt]>) bar(a, b, 0.13);
  }
  strut(shop, wood, m, [0, top - 0.3, d / 2 - 0.4], [0, top - 0.3, d / 2 + 1.1], 0.2, BROWN);
  strut(shop, wood, m, [0, top - 0.3, d / 2 + 0.95], [0, h + 1.2, d / 2 + 0.95], 0.06, HONEY);
  for (const s of [-1, 1]) {
    lapped(shop, wood, m, [s * (w / 2 + over * 0.7), h - over], [s * knee[0], knee[1] + 0.02], d + over * 2, 4, roof, seed + 1);
    lapped(shop, wood, m, [s * (knee[0] + 0.12), knee[1] - 0.02], [0, top + 0.06], d + over * 2 + 0.1, 3, roof, seed + 2);
  }
  shop.put(wood, box(0.36, 0.2, d + over * 2 + 0.2), at(0, top + 0.05, 0).multiply(m), { tint: between(BURNT, roof, 0.55) });
}

/** A windmill of eight sides, its sails crossed toward the field */
export function windmill(shop: ReliefShop, wood: Paint, lit: Paint, x: number, y: number, z: number, roof = CLAY): void {
  const m = at(x, y, z, Math.atan2(-x, -z)), h = 8.6, rows = 8, wide = (t: number) => 2.7 - 0.95 * t;
  shop.put(wood, turn(new Profile([[-0.5, 3.2], [0.5, 3.1]]), 16, 1), m, { tint: stone(1) });
  for (let k = 0; k < rows; k++) shop.put(wood, turn(new Profile([[0.5 + (h * k) / rows, wide(k / rows)], [0.5 + (h * (k + 1)) / rows - 0.05, wide((k + 1) / rows)]]), 8, 1), at(0, 0, 0, 22.5 * DEG).multiply(m), { tint: tone(CREAM, k + 3, 0.2) });
  shop.put(wood, turn(new Profile([[h * 0.42, wide(0.42) + 0.75], [h * 0.42 + 0.18, wide(0.42) + 0.75]]), 20, 1), m, { tint: HONEY });
  cone(shop, wood, at(0, h + 0.5, 0).multiply(m), 2.15, 2.5, roof, 81, 4);
  const flat = Math.cos(22.5 * DEG), side = (a: number): Matrix => at(0, 0.5, wide(0) * flat, 0, 1, 1, 1, -Math.atan2((wide(0) - wide(1)) * flat, h)).multiply(at(0, 0, 0, a * DEG)).multiply(m);
  door(shop, wood, side(0), 0, 0, 0.02, 1.1, 2.1, TEAL, BROWN);
  for (const [a, v] of [[-45, 5.4], [45, 5.4], [0, 4.6], [180, 5.4]]) pane(shop, wood, lit, side(a), 0, v, 0.02, 0.8, 1, BROWN, true);
  const hub = h + 0.9, out = 2.5;
  strut(shop, wood, m, [0, hub, 0.5], [0, hub, out + 0.3], 0.4, BARK, 9);
  sails(shop, wood, at(0, hub, out).multiply(m), 5.9);
}

/** A mill's four sails, crossed about the frame's middle, `r` m from there to a tip */
function sails(shop: ReliefShop, wood: Paint, m: Matrix, r: number): void {
  for (let k = 0; k < 4; k++) {
    const arm = at(0, 0, 0, 0, r / 5.9, r / 5.9, r / 5.9, 0, (k * 90 + 24) * DEG).multiply(m);
    strut(shop, wood, arm, [0, 0, 0], [0, 5.9, 0], 0.18, BARK);
    standing(shop, wood, [[0.1, 1], [1.25, 1.1], [1.35, 5.8], [0.1, 5.8]], 0.06, CREAM, by(arm, 0, 0, 0.02), { scorch: 0.04, back: true });
    for (let j = 0; j < 6; j++) strut(shop, wood, arm, [0, 1.3 + j * 0.85, 0.06], [1.3, 1.3 + j * 0.85, 0.06], 0.08, BROWN);
  }
}

/** A post mill, the oldest kind: a boarded house on one great post, trestled over four piers of stone, its steps down behind */
export function postMill(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, body: Color3, roof: Color3, seed: number): void {
  const foot = 2.7, w = 3.3, h = 4.3, d = 4.2, top = foot + h;
  for (const [x, z] of [[2.1, 0], [-2.1, 0], [0, 2.1], [0, -2.1]] as const) {
    courses(shop, wood, at(x, -0.6, z).multiply(m), 1, 1.15, 1, seed + x + z * 3, undefined, FIELDSTONE);
    strut(shop, wood, m, [x * 0.95, 0.6, z * 0.95], [0, foot - 0.2, 0], 0.3, BROWN, 8);
    strut(shop, wood, m, [x, 0.62, z], [-x, 0.62, -z], 0.3, BROWN);
  }
  strut(shop, wood, m, [0, 0.5, 0], [0, foot + 0.4, 0], 0.62, BARK, 12);
  boarded(shop, wood, at(0, foot, 0).multiply(m), w, h, d, body, seed, 0.5);
  for (const f of [m, at(0, 0, 0, Math.PI).multiply(m)]) {
    standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, 1.6]], 0.16, tone(body, seed, 0.1), by(f, 0, top, d / 2 + 0.03));
    for (const v of [foot + 0.05, top]) strut(shop, wood, f, [-w / 2 - 0.05, v, d / 2 + 0.05], [w / 2 + 0.05, v, d / 2 + 0.05], 0.2, BROWN);
  }
  pitched(shop, wood, at(0, top, 0).multiply(m), w, d, 1.6, 0.4, roof, seed, 4);
  for (const s of [-1, 1]) pane(shop, wood, lit, at(0, 0, 0, s * RIGHT).multiply(m), 0, foot + 2, w / 2 + 0.02, 0.8, 0.9, BROWN, true);
  const rear = at(0, 0, 0, Math.PI).multiply(m);
  door(shop, wood, rear, 0, foot + 0.05, d / 2 + 0.06, 0.95, 1.9, TEAL, BROWN);
  for (const s of [-1, 1]) strut(shop, wood, rear, [s * 0.62, foot + 0.05, d / 2 + 0.1], [s * 0.62, 0.05, d / 2 + 3.4], 0.16, BROWN);
  for (let k = 0; k < 9; k++) shop.put(wood, box(1.3, 0.07, 0.3), by(rear, 0, foot - 0.12 - (k / 9) * (foot - 0.1), d / 2 + 0.28 + (k / 9) * 3.25), { tint: tone(HONEY, seed + k, 0.3) });
  strut(shop, wood, m, [0, top - 0.5, d / 2 - 0.2], [0, top - 0.5, d / 2 + 0.85], 0.4, BARK, 9);
  sails(shop, wood, at(0, top - 0.5, d / 2 + 0.75).multiply(m), 5.3);
}

// ---- the river's ------------------------------------------------------------------------------------------------------------------

const POURING = [stain(0.42, 0.78, 0.84), stain(0.64, 0.88, 0.91), stain(0.9, 0.96, 0.97)];

/**
 * Water falling, as laths bent over a lip: `wide` m of them side by side, each run through places [how far out toward one, how far up] from the frame's own,
 * no two quite as far out; and where they come down, foam of turned balls.
 */
export function fall(shop: ReliefShop, satin: Paint, m: Matrix, wide: number, path: Pt[], seed: number, o: { laths?: number; foam?: number } = {}): void {
  const n = o.laths ?? 7, w = wide / n, last = path.length - 1;
  for (let k = 0; k < n; k++) {
    const far = 0.94 + 0.12 * hash(seed + k, 1), tint = POURING[Math.floor(hash(seed + k, 2) * 2.4)], x = (k + 0.5) * w - wide / 2, half = w * 0.49;
    const rows = path.map(([out, up], j) => {
      const [a, b] = path[Math.max(0, j - 1)], [c, e] = path[Math.min(last, j + 1)], l = Math.hypot(c - a, e - b) || 1, nz = -(e - b) / l, ny = (c - a) / l;
      return [[-half, -0.05], [-half * 0.72, 0.07], [half * 0.72, 0.07], [half, -0.05]].map(([u, t]) => new Vector3(x + u, up + ny * t, out * far + nz * t));
    });
    const g = facing(grid(rows, false), () => [0, 0.4, 1]);
    g.c = [];
    path.forEach((_, j) => { const t = 1.06 - 0.2 * Math.sin((j / last) * Math.PI); for (const e of [0.82, 1, 1, 0.82]) g.c!.push(t * e, t * e, t * e, 1); });
    shop.put(satin, g, m, { tint });
  }
  const [out, up] = path[last], balls = o.foam ?? Math.round(wide * 3.2);
  for (let k = 0; k < balls; k++) {
    const r = 0.26 + 0.3 * hash(seed + k, 5), u = ((k + 0.5) / balls - 0.5) * (wide + 1.1), d = (hash(seed + k, 6) - 0.35) * 1.1;
    shop.put(satin, ballGeo(1, 10), at(u, up + 0.05, out + d, 0, r, r * 0.72, r).multiply(m), { tint: WHITE });
  }
}

/** A mill's wheel, its axle across the frame: `r` m across the half and `wide` m deep, its paddles between two rims */
export function millWheel(shop: ReliefShop, wood: Paint, m: Matrix, r: number, wide: number, axle: number, paddles = 14): void {
  const n = 30, across = at(0, 0, 0, RIGHT).multiply(m);
  for (const s of [-1, 1]) {
    const z = (s * wide) / 2, ring = (q: number, d: number) => Array.from({ length: n }, (_, k) => new Vector3(Math.cos((k / n) * Math.PI * 2) * q, Math.sin((k / n) * Math.PI * 2) * q, z + d));
    shop.put(wood, facing(grid([ring(r - 0.42, -0.09), ring(r, -0.09), ring(r, 0.09), ring(r - 0.42, 0.09), ring(r - 0.42, -0.09)], true), (x, y) => [x, y, 0]), across, { tint: BROWN });
    for (let k = 0; k < 4; k++) shop.put(wood, box(r * 1.8, 0.2, 0.14), at(0, -0.1, z).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, k * 45 * DEG)).multiply(across), { tint: tone(BROWN, k + 7, 0.3) });
  }
  for (let k = 0; k < paddles; k++) shop.put(wood, box(0.95, 0.1, wide + 0.16), at(r - 0.36, -0.05, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, ((k + 0.5) / paddles) * Math.PI * 2)).multiply(across), { tint: tone(HONEY, k, 0.34) });
  shop.put(wood, turn(new Profile([[-axle / 2, 0.24], [axle / 2, 0.24]]), 12, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(across), { tint: BARK });
}

/** What a bridge of stone is: how far either side of its middle it runs and how high its deck lies so far along it; how far either side the deck and the walls beside it reach, and how far along they stand; the water's height, and half the arch's span */
export interface StoneBridge { half: number; deck: (x: number) => number; wide: number; wall: number; along: number; water: number; span: number }

/** A humped bridge of stone along x over a river, its middle at x, z: setts over one arch, a low wall with a coping along either side, a pier at each end of it */
export function stoneBridge(shop: ReliefShop, wood: Paint, x: number, z: number, o: StoneBridge, rock = FIELDSTONE): void {
  const { half, deck, wide, wall, along, water, span } = o, m = at(x, 0, z), rail = 0.72, crown = deck(0) - 0.52, spring = water - 0.12, rise = crown - spring, R = (span * span + rise * rise) / (2 * rise), heart = crown - R, thick = wall - wide;
  const lean = (u: number) => Math.atan2(deck(u + 0.05) - deck(u - 0.05), 0.1), open = (v: number) => (v < crown && v > heart ? Math.sqrt(Math.max(0, R * R - (v - heart) ** 2)) : 0);
  // the setts, and one sheet of stone under them: neither a click nor the eye falls through their joints
  const n = Math.round((half * 2) / 0.62), step = (half * 2) / n, across = 5;
  for (let k = 0; k < n; k++) {
    const u = -half + (k + 0.5) * step, lie = at(u, deck(u), 0, 0, 1, 1, 1, 0, lean(u)).multiply(m), long = step / Math.cos(lean(u));
    shop.put(wood, box(long + 0.04, 0.12, wide * 2), at(0, -0.17, 0).multiply(lie), { tint: BURNT, pick: true });
    for (let j = 0, a = -wide; j < across; j++) { const w = j === across - 1 ? wide - a : ((wide * 2) / across) * (0.8 + 0.4 * hash(k * 7 + j, 1)); shop.put(wood, box(long - 0.05, 0.24, w - 0.05), at(0, -0.235 + 0.02 * hash(k * 7 + j, 2), a + w / 2).multiply(lie), { tint: tone(rock(k * 7 + j), k + j, 0.1), pick: true }); a += w; }
  }
  // the vault, dark under it
  const turnAt = Math.asin(Math.min(1, span / R));
  shop.put(wood, facing(grid([-wide, wide].map((d) => Array.from({ length: 13 }, (_, k) => { const a = ((k / 12) * 2 - 1) * turnAt; return new Vector3(Math.sin(a) * R, heart + Math.cos(a) * R, d); })), false), (px, py) => [-px, heart - py, 0]), m, { tint: rock(4).scale(0.45) });
  for (const s of [-1, 1]) {
    const f = at(0, 0, 0, s < 0 ? Math.PI : 0).multiply(m), mid = wide + thick / 2, top = (u: number) => deck(u) + rail, course = 0.36;
    // its walls, course by course, from the water to where the coping follows the hump
    for (let k = 0, v = spring - 0.2; v < top(0); k++, v += course) {
      const c = v + course / 2, o0 = open(c), end = Math.min(along, c < rail ? along : half * 0.98);
      for (let u = -end, j = 0; u < end - 0.05; j++) {
        const q = k * 31 + j * 3 + (s > 0 ? 500 : 0);
        let l = 0.62 + 0.5 * hash(q, 3);
        if (u < -o0 && u + l > -o0 && o0 > 0) l = -o0 - u;
        if (end - u - l < 0.3) l = end - u;
        const a = u + l / 2;
        if ((Math.abs(a) > o0 || !o0) && c < top(a) + course * 0.4) {
          const tall = Math.min(course - 0.04, top(a) - v + 0.06);
          shop.put(wood, box(Math.max(0.06, l - 0.045), tall, thick + 0.07 * (hash(q, 4) - 0.5)), by(f, a, v, mid), { tint: rock(q + 11) });
          shop.put(wood, box(l + 0.02, tall + 0.05, thick * 0.6), by(f, a, v - 0.01, mid), { tint: BURNT }); // (the dark of the joints)
        }
        u += l;
        if (o0 && Math.abs(u + o0) < 0.01) u = o0;
      }
    }
    // the arch's own stones, and the coping
    const bits = 13;
    for (let k = 0; k < bits; k++) { const a = ((k + 0.5) / bits - 0.5) * 2 * turnAt; shop.put(wood, box((2 * turnAt * (R + 0.24)) / bits - 0.04, k === 6 ? 0.62 : 0.5, thick + 0.16), by(f, Math.sin(a) * R, heart + Math.cos(a) * R, mid + 0.02, 0, 0, a), { tint: tone(k === 6 ? stain(0.93, 0.88, 0.78) : rock(k * 5 + 2), k, 0.1) }); }
    const slabs = 11, l = (along * 2 - 0.5) / slabs;
    for (let k = 0; k < slabs; k++) { const u = (k + 0.5) * l - along + 0.25; shop.put(wood, box(l / Math.cos(lean(u)) - 0.04, 0.2, thick + 0.22), by(f, u, top(u) - 0.02, mid, 0, 0, -lean(u)), { tint: tone(stain(0.9, 0.85, 0.75), k + s * 4, 0.24) }); }
    for (const e of [-1, 1]) {
      const u = e * (along - 0.26), y = deck(u);
      shop.put(wood, box(0.74, rail + 0.62 + y, thick + 0.2), by(f, u, -0.12, mid), { tint: rock(e + 40 + s) });
      shop.put(wood, box(0.92, 0.18, thick + 0.4), by(f, u, y + rail + 0.48, mid), { tint: stain(0.9, 0.85, 0.75) });
      shop.put(wood, ballGeo(0.27, 12), by(f, u, y + rail + 0.86, mid), { tint: stain(0.88, 0.82, 0.71) });
    }
  }
}

// ---- about the yard ----------------------------------------------------------------------------------------------------------------

/** A scarecrow on a cross of poles, in a coat and a straw hat, its arms out */
export function scarecrow(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, coat: Color3, seed: number): void {
  strut(shop, wood, m, [0, -0.2, 0], [0, 1.9, 0], 0.13, BROWN);
  strut(shop, wood, m, [-0.95, 1.42, 0], [0.95, 1.5, 0], 0.11, BROWN);
  standing(shop, wood, [[-0.42, 0.62], [0.42, 0.56], [0.34, 1.2], [0.86, 1.3], [0.84, 1.62], [0.2, 1.68], [-0.2, 1.68], [-0.84, 1.6], [-0.86, 1.28], [-0.34, 1.2]], 0.2, coat, by(m, 0, 0, 0.1), { scorch: 0.04, back: true });
  shop.put(wood, box(0.26, 0.24, 0.06), by(m, 0.16, 0.74, 0.12, 0, 0, 0.12), { tint: tone(GOLD, seed) });
  shop.put(satin, ballGeo(1, 12), at(0, 1.98, 0, 0, 0.26, 0.29, 0.26).multiply(m), { tint: stain(0.9, 0.76, 0.52) });
  for (const s of [-1, 1]) {
    shop.put(satin, ballGeo(0.045, 6), by(m, s * 0.1, 2.02, 0.24), { tint: BURNT });
    for (let k = 0; k < 4; k++) strut(shop, wood, m, [s * 0.84, 1.46, 0], [s * (1.08 + 0.05 * (k % 2)), 1.32 + k * 0.1, (k - 1.5) * 0.06], 0.045, STRAW);
  }
  shop.put(wood, turn(new Profile([[2.1, 0.5], [2.15, 0.52], [2.18, 0.3], [2.5, 0.2], [2.54, 0]]), 14, 1), at(0, 0, 0, seed, 1, 1, 1, 0.06, 0.07).multiply(m), { tint: STRAW });
}

/** A hive of straw rope on a stool */
export function skep(shop: ReliefShop, wood: Paint, m: Matrix, r: number, seed: number): void {
  for (let k = 0; k < 3; k++) { const a = k * 120 * DEG + seed; strut(shop, wood, m, [Math.cos(a) * r * 0.9, -0.1, Math.sin(a) * r * 0.9], [Math.cos(a) * r * 0.6, 0.55, Math.sin(a) * r * 0.6], 0.12, BROWN); }
  shop.put(wood, turn(new Profile([[0.5, r * 1.15], [0.62, r * 1.15]]), 16, 1), m, { tint: HONEY });
  const rope = 6;
  for (let k = 0; k < rope; k++) { const t = k / rope, q = r * Math.sqrt(1 - t * t * 0.92), up = 0.62 + (k * r * 1.5) / rope, tall = (r * 1.5) / rope; shop.put(wood, turn(new Profile([[up, q * 0.93], [up + tall * 0.5, q], [up + tall, q * 0.93]]), 16, 1), m, { tint: tone(STRAW, seed + k, 0.3) }); }
  shop.put(wood, turn(new Profile([[0.62 + r * 1.5, r * 0.3], [0.68 + r * 1.5, 0]]), 12, 1), m, { tint: STRAW });
  shop.put(wood, box(0.2, 0.16, 0.1), by(m, 0, 0.64, r * 0.98), { tint: BURNT });
}

/** A signpost in a cairn of stones, its boards pointing this way and that */
export function signpost(shop: ReliefShop, wood: Paint, m: Matrix, ways: number[], seed: number): void {
  for (let k = 0; k < 7; k++) shop.put(wood, box(0.4, 0.34, 0.34), at(Math.cos(k * 0.9) * 0.36, k > 4 ? 0.26 : -0.06, Math.sin(k * 0.9) * 0.36, k).multiply(m), { tint: FIELDSTONE(seed + k) });
  strut(shop, wood, m, [0, 0, 0], [0, 2.7, 0], 0.18, BROWN);
  ways.forEach((a, k) => standing(shop, wood, [[-0.15, 0], [1.05, 0], [1.32, 0.18], [1.05, 0.36], [-0.15, 0.36]], 0.1, tone(HONEY, seed + k, 0.3), by(m, 0, 2.2 - k * 0.46, 0, a), { scorch: 0.05, back: true }));
  shop.put(wood, turn(new Profile([[2.66, 0.18], [2.84, 0]]), 4, 1), at(0, 0, 0, 45 * DEG).multiply(m), { tint: HONEY });
}

/** A sheep, turned; about a metre long */
export function sheep(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, way: number, s: number, seed: number): void {
  const m = at(x, y, z, way, s), dark = stain(0.27, 0.22, 0.2), fleece = tone(WHITE, seed, 0.12);
  for (const [px, pz] of [[-0.16, 0.26], [0.16, 0.26], [-0.16, -0.26], [0.16, -0.26]] as const) shop.put(satin, turn(new Profile([[0, 0.055], [0.36, 0.07]]), 7, 1), at(px, 0, pz).multiply(m), { tint: dark });
  for (const [px, py, pz, r] of [[0, 0.54, 0, 0.34], [0, 0.56, 0.24, 0.27], [0, 0.55, -0.26, 0.28], [0.12, 0.66, 0.05, 0.24], [-0.12, 0.65, -0.08, 0.24]] as const) shop.put(satin, ballGeo(r, 10), at(px, py, pz).multiply(m), { tint: fleece });
  const down = hash(seed, 3) < 0.5 ? 0.2 : 0;
  shop.put(satin, ballGeo(1, 9), at(0, 0.66 - down, 0.55, 0, 0.12, 0.13, 0.2, 0.3).multiply(m), { tint: dark });
  shop.put(satin, ballGeo(1, 8), at(0, 0.76 - down, 0.46, 0, 0.14, 0.09, 0.12).multiply(m), { tint: fleece });
  for (const q of [-1, 1]) shop.put(satin, ballGeo(1, 6), at(q * 0.15, 0.7 - down, 0.48, 0, 0.09, 0.03, 0.05, 0, q * -0.4).multiply(m), { tint: dark });
}

/** A duck on the water, `s` times half a metre long */
export function duck(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, way: number, s: number, body: Color3, head: Color3): void {
  const m = at(x, y, z, way, s);
  shop.put(satin, turn(new Profile([[-0.34, 0], [-0.2, 0.14], [0.05, 0.2], [0.24, 0.12], [0.3, 0]]), 12, 2), at(0, 0.09, 0, 0, 1, 1, 0.8, 90 * DEG).multiply(m), { tint: body });
  shop.put(satin, ballGeo(0.115, 10), at(0, 0.36, 0.21).multiply(m), { tint: head });
  shop.put(satin, turn(new Profile([[0.1, 0.05], [0.3, 0.075], [0.36, 0.06]]), 8, 1), at(0, 0.06, 0.17, 0, 1, 0.9).multiply(m), { tint: head });
  shop.put(satin, ballGeo(1, 7), at(0, 0.34, 0.34, 0, 0.05, 0.022, 0.09).multiply(m), { tint: stain(0.96, 0.66, 0.2) });
  shop.put(satin, ballGeo(1, 8), at(0, 0.2, -0.3, 0, 0.07, 0.04, 0.12, 0.5).multiply(m), { tint: body });
}

/** A sunflower `h` m high, its face toward `way` */
export function sunflower(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, way: number, seed: number): void {
  const m = at(x, y, z, way + (hash(seed, 1) - 0.5) * 0.5), face = at(0, 0, 0, 0, 1, 1, 1, 62 * DEG).multiply(at(0, h, 0.02)).multiply(m), green = stain(0.36, 0.58, 0.24);
  shop.put(satin, turn(new Profile([[-0.1, 0.05], [h, 0.035]]), 6, 1), m, { tint: green });
  const g = turn(new Profile([[-0.03, 0.12], [0, 0.36], [0.03, 0.3], [0.05, 0.16]]), 22, 1), n = g.p.length / 3;
  // (petals: every other point round its rim drawn in)
  for (let q = 0; q < n; q++) if (q % 2 && Math.hypot(g.p[q * 3], g.p[q * 3 + 2]) > 0.25) { g.p[q * 3] *= 0.72; g.p[q * 3 + 2] *= 0.72; }
  shop.put(satin, g, face, { tint: tone(stain(0.99, 0.8, 0.22), seed, 0.14) });
  shop.put(satin, turn(new Profile([[0.03, 0.17], [0.09, 0.15], [0.12, 0]]), 14, 1), face, { tint: stain(0.36, 0.22, 0.12) });
  for (const s of [-1, 1]) shop.put(satin, ballGeo(1, 6), at(0, 0, 0, 0, 0.19, 0.035, 0.1).multiply(by(m, s * 0.18, h * (0.45 + 0.12 * s), 0.02, 0, 0, s * -0.5)), { tint: green });
}

/** A cabbage `r` m across the half */
export function cabbage(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, seed: number): void {
  const m = at(x, y, z, seed), dark = tone(stain(0.36, 0.6, 0.36), seed, 0.3);
  shop.put(satin, turn(new Profile([[-0.05, r * 0.4], [r * 0.16, r * 1.02], [r * 0.3, r * 1.06], [r * 0.34, r * 0.5]]), 9, 1), m, { tint: dark });
  shop.put(satin, ballGeo(1, 8), at(0, r * 0.42, 0, 0, r * 0.68, r * 0.6, r * 0.68).multiply(m), { tint: between(dark, stain(0.78, 0.9, 0.56), 0.75) });
}

/** A punt lying on the water, `long` m from end to end, whatever it carries put in it by `load` (told the frame of its floor) */
export function punt(shop: ReliefShop, wood: Paint, m: Matrix, long: number, wide: number, colour: Color3, load?: (floor: Matrix) => void): void {
  const a = long / 2, side = at(0, 0, 0, RIGHT).multiply(m), run: Pt[] = [[-a, 0.42], [-a * 0.72, -0.16], [a * 0.72, -0.16], [a, 0.42], [a * 0.86, 0.36], [a * 0.68, 0.3], [-a * 0.68, 0.3], [-a * 0.86, 0.36]];
  for (const s of [-1, 1]) standing(shop, wood, run, 0.1, colour, by(side, 0, 0, (s * wide) / 2 + 0.05), { scorch: 0.04, back: true });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const t = 0.7 + k * 0.1; shop.put(wood, box(wide, 0.08, a * 0.12), at(0, -0.16 + ((t - 0.7) / 0.28) * 0.5, s * a * t, 0, 1, 1, 1, -s * 0.56).multiply(m), { tint: tone(HONEY, k + s, 0.3) }); }
  const n = Math.round(long * 1.2);
  for (let k = 0; k < n; k++) shop.put(wood, box(wide - 0.08, 0.06, (long * 0.72) / n - 0.03), at(0, -0.04, (k + 0.5 - n / 2) * ((long * 0.72) / n)).multiply(m), { tint: tone(HONEY, k + 5, 0.3) });
  for (const t of [-0.5, 0.5]) shop.put(wood, box(wide, 0.07, 0.3), at(0, 0.2, t * a).multiply(m), { tint: BROWN });
  load?.(at(0, 0.02, 0).multiply(m));
}

/** A fence of split rails through some places on ground that rolls */
export function rails(shop: ReliefShop, wood: Paint, line: Pt[], high: HeightField, seed: number, tall = 1.05): void {
  line.forEach(([x, z], k) => {
    const y = high(x, z);
    shop.put(wood, turn(new Profile([[-0.25, 0.13], [tall, 0.12], [tall + 0.1, 0.05]]), 7, 1), at(x, y, z), { tint: tone(HONEY, seed + k, 0.4) });
    if (!k) return;
    const [a, b] = line[k - 1], w = high(a, b);
    for (const v of [0.42, 0.86]) strut(shop, wood, Matrix.Identity(), [-a, w + v * tall + 0.05 * hash(seed + k, 41), b], [-x, y + v * tall, z], 0.12, tone(BROWN, seed + k + v * 9, 0.4), 6);
  });
}

/** A pier of planks on tall posts, from a place at the shore out over the water: `long` m of it toward one, `wide` m across, its boards at the frame's height and its posts down to `foot` below them */
export function pier(shop: ReliefShop, wood: Paint, m: Matrix, long: number, wide: number, foot: number, seed: number): void {
  const n = Math.round(long / 0.5), bays = Math.max(1, Math.round(long / 2.6));
  for (let k = 0; k < n; k++) shop.put(wood, box(wide + 0.16 * (hash(seed + k, 1) - 0.5), 0.12, long / n - 0.05), at(0, -0.12, (k + 0.5) * (long / n)).multiply(m), { tint: tone(HONEY, seed + k, 0.36) });
  for (const s of [-1, 1]) {
    strut(shop, wood, m, [s * wide * 0.36, -0.22, 0], [s * wide * 0.36, -0.22, long], 0.2, BROWN);
    for (let k = 0; k <= bays; k++) { const z = 0.3 + (k / bays) * (long - 0.6); shop.put(wood, turn(new Profile([[-foot, 0.17], [k === bays ? 0.75 : 0.1, 0.15], [k === bays ? 0.82 : 0.14, 0.05]]), 8, 1), by(m, s * (wide / 2 + 0.05), 0, z), { tint: tone(BROWN, seed + k * 2 + s, 0.4) }); }
  }
  for (let k = 0; k < bays; k++) { const [a, b] = [0.3 + (k / bays) * (long - 0.6), 0.3 + ((k + 1) / bays) * (long - 0.6)]; for (const s of [-1, 1]) strut(shop, wood, m, [s * (wide / 2 + 0.05), -0.35, a], [s * (wide / 2 + 0.05), -foot + 0.3, b], 0.11, BROWN); }
}

/** A light for the boats: a tower turned and banded, its lamp lit under a little roof; `h` m to the gallery */
export function beacon(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, h: number): void {
  const bands = 5, wide = (t: number) => h * (0.2 - 0.075 * t);
  shop.put(wood, turn(new Profile([[-0.6, wide(0) * 1.3], [0.35, wide(0) * 1.26], [0.42, wide(0) * 1.05]]), 18, 1), m, { tint: FIELDSTONE(3) });
  for (let k = 0; k < bands; k++) { const a = 0.4 + (k / bands) * (h - 0.4), b = 0.4 + ((k + 1) / bands) * (h - 0.4); shop.put(wood, turn(new Profile([[a, wide(a / h)], [b, wide(b / h)]]), 18, 1), m, { tint: k % 2 ? CLAY : WHITE }); }
  shop.put(wood, turn(new Profile([[h, wide(1) * 0.9], [h + 0.08, wide(1) * 1.7], [h + 0.2, wide(1) * 1.7], [h + 0.22, 0]]), 18, 1), m, { tint: HONEY });
  shop.put(lit, turn(new Profile([[h + 0.2, wide(1) * 0.7], [h + 1, wide(1) * 0.7]]), 12, 1), m);
  for (let k = 0; k < 6; k++) { const a = k * 60 * DEG, r = wide(1) * 0.78; strut(shop, wood, m, [Math.cos(a) * r, h + 0.2, Math.sin(a) * r], [Math.cos(a) * r, h + 1.05, Math.sin(a) * r], 0.08, BURNT); }
  shop.put(wood, turn(new Profile([[h + 1, wide(1) * 1.2], [h + 1.12, wide(1) * 1.2], [h + 1.7, 0.08], [h + 2, 0.03]]), 16, 1), m, { tint: CLAY });
  door(shop, wood, m, 0, 0.4, wide(0.1) * 0.97, 0.62, 1.25, TEAL, CREAM);
}

/** Sacks of meal, a few on the floor and one on them */
export function sacks(shop: ReliefShop, satin: Paint, m: Matrix, seed: number): void {
  const cloth = stain(0.88, 0.76, 0.56);
  for (const [k, x, y, z, lie] of [[0, -0.42, 0, 0, 0], [1, 0.36, 0, 0.1, 0], [2, 0, 0, -0.5, 0], [3, -0.05, 0.62, -0.05, 1]] as const) {
    const at1 = at(x, y + (lie ? 0.24 : 0), z, seed + k * 1.3, 1, 1, 1, lie ? 1.35 : 0).multiply(m);
    shop.put(satin, turn(new Profile([[0, 0.24], [0.1, 0.34], [0.42, 0.33], [0.62, 0.14], [0.66, 0.1], [0.78, 0.17]]), 12, 2), at1, { tint: tone(cloth, seed + k, 0.2) });
    shop.put(satin, turn(new Profile([[0.6, 0.15], [0.67, 0.14]]), 10, 1), at1, { tint: BROWN });
  }
}

// ---- walls ------------------------------------------------------------------------------------------------------------------------

/** The lie of a wall: its frame at a place `t` m along it from one end, x running on toward the other, tilted as the ground is there */
export type Along = (t: number) => Matrix;
export function lying([a, b]: Pt, [c, e]: Pt, high: HeightField): { long: number; lie: Along } {
  const long = Math.hypot(c - a, e - b), ux = (c - a) / long, uz = (e - b) / long, yaw = Math.atan2(-uz, ux), d = 0.45;
  return { long, lie: (t) => { const x = a + ux * t, z = b + uz * t; return at(x, high(x, z), z, yaw, 1, 1, 1, 0, Math.atan2(high(x + ux * d, z + uz * d) - high(x - ux * d, z - uz * d), 2 * d)); } };
}

/** A dry-stone wall from one place to another, riding over the ground: courses of field stones drawing in as they rise, and along the top a row of stones on edge, leaning on one another as books do. `half` m to either side at its foot, `up` m high */
export function stoneWall(shop: ReliefShop, wood: Paint, from: Pt, to: Pt, high: HeightField, half: number, up: number, seed: number, rock = FIELDSTONE): void {
  const { long, lie } = lying(from, to, high), rows = 3, cope = 0.34, tall = (up - cope) / rows, bays = Math.ceil(long / 1.3), joint = between(BURNT, rock(1), 0.3);
  for (let k = 0; k < bays; k++) shop.put(wood, box(long / bays - 0.02, up - cope, half * 1.05), at(0, -0.02, 0).multiply(lie(((k + 0.5) * long) / bays)), { tint: joint }); // (the dark of the joints)
  for (let k = 0; k < rows; k++) for (let t = 0, j = 0; t < long - 0.02; j++) {
    const q = seed + k * 211 + j * 3, wide = 2 * half * (1 - 0.12 * k);
    let l = (j ? 1 : 0.5 + (k % 2) * 0.5) * (0.5 + 0.55 * hash(q, 1));
    if (long - t - l < 0.34) l = long - t;
    shop.put(wood, eased(l - 0.035, k ? tall - 0.025 : tall + 0.26, wide * (0.94 + 0.1 * hash(q, 2)), 0.055), at(0, k ? k * tall : -0.28, (hash(q, 3) - 0.5) * 0.07).multiply(lie(t + l / 2)), { tint: rock(q) });
    t += l;
  }
  for (let t = 0.04, j = 0; t < long - 0.1; j++) {
    const q = seed + 811 + j * 5, l = 0.17 + 0.17 * hash(q, 1);
    shop.put(wood, eased(l - 0.02, cope + 0.12 * hash(q, 2), 2 * half * (0.84 + 0.16 * hash(q, 3)), 0.06), at(0, rows * tall - 0.06, 0, (hash(q, 4) - 0.5) * 0.14, 1, 1, 1, 0, -0.22 + 0.1 * hash(q, 5)).multiply(lie(Math.min(long - 0.12, t + l / 2))), { tint: tone(rock(q + 1), q, 0.24) });
    t += l;
  }
}

/** A gatepost: one long stone stood on end, a little out of true */
export function gatePost(shop: ReliefShop, wood: Paint, m: Matrix, up: number, seed: number): void {
  shop.put(wood, eased(0.64, up + 0.4, 0.62, 0.14), at(0, -0.4, 0, (hash(seed, 1) - 0.5) * 0.3, 1, 1, 1, (hash(seed, 2) - 0.5) * 0.06, (hash(seed, 3) - 0.5) * 0.06).multiply(m), { tint: between(FIELDSTONE(seed), stain(0.9, 0.86, 0.78), 0.45) });
}

/** A gate of five bars, `long` m from the post it hangs on to its other end, along the frame's x */
export function fieldGate(shop: ReliefShop, wood: Paint, m: Matrix, long: number, seed: number): void {
  // (a strut's right is the frame's -x)
  for (const u of [0.07, long - 0.07]) strut(shop, wood, m, [-u, 0.1, 0], [-u, u > 1 ? 1.12 : 1.28, 0], 0.13, tone(HONEY, seed + u, 0.2));
  for (let k = 0; k < 5; k++) { const v = 0.2 + k * 0.2 + k * k * 0.006; strut(shop, wood, m, [-0.05, v, 0], [0.05 - long, v, 0], 0.09, tone(HONEY, seed + k, 0.3)); }
  strut(shop, wood, m, [-0.1, 0.2, 0.06], [0.1 - long, 1.05, 0.06], 0.09, BROWN);
}

/** Stones cleared from a field and heaped, `r` m across the half and `h` m high */
export function cairn(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, h: number, seed: number, rock = FIELDSTONE): void {
  const n = Math.round(9 * r * r * 0.62), m = at(x, y, z);
  shop.put(wood, turn(new Profile([[-0.3, r * 0.86], [h * 0.5, r * 0.5], [h * 0.86, 0]]), 12, 1), m, { tint: BURNT });
  for (let k = 0; k < n; k++) {
    const q = seed + k * 7, t = Math.sqrt((k + 0.5) / n), a = k * 2.4 + seed, big = 0.46 + 0.34 * hash(q, 1);
    shop.put(wood, eased(big * 1.3, big * 0.8, big, 0.1), at(Math.cos(a) * t * (r - 0.36), h * (1 - t) ** 0.8 - 0.22, Math.sin(a) * t * (r - 0.36), hash(q, 2) * 6, 1, 1, 1, (hash(q, 3) - 0.5) * 0.7, (hash(q, 4) - 0.5) * 0.7).multiply(m), { tint: rock(q) });
  }
}

/** A great bush, `r` m across the half and `up` m high; in blossom, if it is told a colour */
export function bush(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, up: number, colour: Color3, seed: number, blossom?: Color3): void {
  const m = at(x, y, z), balls: Array<[number, number, number, number, number]> = [[0, up * 0.56, 0, r * 0.5, up * 0.44]];
  // (three rings of tufts, the lowest the widest)
  for (const [n, q, w, at1, v1] of r > 2.2 ? [[9, 0.68, 0.32, 0.27, 0.3], [6, 0.44, 0.34, 0.54, 0.28]] : [[6, 0.62, 0.4, 0.27, 0.3], [4, 0.36, 0.42, 0.54, 0.28]]) for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + seed + n, b = 0.88 + 0.24 * hash(seed + k + n, 1); balls.push([Math.cos(a) * q * r, up * at1 * b, Math.sin(a) * q * r, r * w * b, up * v1 * b]); }
  balls.forEach(([a, b, c, w, v], k) => {
    shop.put(satin, ballGeo(1, 8), at(a, b, c, k, w, v, w).multiply(m), { tint: tone(between(colour, stain(0.8, 0.88, 0.5), k === 0 ? 0.2 : k > 9 ? 0.12 : 0), seed + k, 0.26) });
    if (blossom) for (let j = 0; j < 3; j++) { const u = 0.3 + 0.62 * hash(seed + k * 9 + j, 3), e = Math.sqrt(1 - u * u), g = k ? Math.atan2(c, a) + (hash(seed + k * 9 + j, 4) - 0.5) * 2.2 : j * 2.1 + seed; shop.put(satin, ballGeo(0.13, 4), at(a + Math.cos(g) * e * w, b + u * v, c + Math.sin(g) * e * w).multiply(m), { tint: tone(blossom, seed + k * 9 + j, 0.3) }); }
  });
}

// ---- the harvest -------------------------------------------------------------------------------------------------------------------

/** A sheaf bound at its waist, standing on its butt in the frame, about a metre high */
export function sheaf(shop: ReliefShop, wood: Paint, m: Matrix, seed: number): void {
  shop.put(wood, turn(new Profile([[0, 0.24], [0.46, 0.12]]), 9, 1), m, { tint: tone(STRAW, seed, 0.2) });
  shop.put(wood, turn(new Profile([[0.42, 0.14], [0.52, 0.14]]), 9, 1), m, { tint: BROWN });
  shop.put(wood, ribbed(turn(new Profile([[0.5, 0.12], [0.84, 0.29], [1.04, 0.2], [1.1, 0]]), 14, 1), 14, 0.3), m, { tint: tone(GOLD, seed + 1, 0.24) });
}

/** Sheaves set up together to dry */
export function stook(shop: ReliefShop, wood: Paint, m: Matrix, seed: number): void {
  for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1, u = (Math.floor(k / 2) - 1) * 0.44; sheaf(shop, wood, at(0, 0, 0, hash(seed, k) * 3, 1.05, 1.05, 1.05).multiply(at(0, 0, 0, 0, 1, 1, 1, -s * 0.3)).multiply(at(u, 0, s * 0.42)).multiply(m), seed + k * 3); }
}

/** A rick: straw built up round and thatched to a point, a ladder left leaning on it */
export function rick(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, way: number, seed: number): void {
  const m = at(x, y, z, way), h = r * 0.72, thatch = stain(0.8, 0.64, 0.36), rows = 5;
  shop.put(wood, ribbed(turn(new Profile([[-0.3, r * 0.84], [h * 0.8, r * 0.96], [h + 0.1, r * 0.9]]), 28, 2), 28, 0.1), m, { tint: STRAW });
  for (const t of [0.3, 0.66]) shop.put(wood, turn(new Profile([[h * t, r * (0.9 + 0.08 * t)], [h * t + 0.09, r * (0.9 + 0.08 * t)]]), 28, 1), m, { tint: BROWN });
  for (let k = 0; k < rows; k++) { const a = k / rows, b = (k + 1) / rows, up = (t: number) => h + r * 1.02 * t - 0.12, out = (t: number) => r * 1.06 * (1 - t) ** 0.86; shop.put(wood, ribbed(turn(new Profile([[up(a) - 0.1, out(a) * 0.97], [up(a), out(a) + 0.05], [up(b) + 0.03, out(b) * 0.98]]), 24, 1), 24, 0.07), m, { tint: tone(thatch, seed + k, 0.26) }); }
  sheaf(shop, wood, at(0, h + r * 0.86, 0, 0, 0.8).multiply(m), seed);
  const [a, b] = [r * 1.02, h + 0.5];
  for (const s of [-1, 1]) strut(shop, wood, m, [s * 0.26, 0.02, a + 0.75], [s * 0.22, b, a - 0.14], 0.1, BROWN, 6);
  for (let k = 1; k < 7; k++) { const t = k / 7; strut(shop, wood, m, [-0.26, b * t, a + 0.75 - 0.89 * t], [0.26, b * t, a + 0.75 - 0.89 * t], 0.07, HONEY, 6); }
}

/** A ring pressed flat in standing corn, from `r0` m out from its middle to `r1`: what is laid over the corn's own cloth */
export function pressed(x: number, z: number, r0: number, r1: number, high: HeightField): Geo {
  const n = Math.max(20, Math.round(r1 * 7)), steps = Math.max(1, Math.round((r1 - r0) / 1.1));
  return facing(grid(Array.from({ length: steps + 1 }, (_, j) => { const r = r0 + ((r1 - r0) * j) / steps; return Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; return new Vector3(px, high(px, pz), pz); }); }), false), () => [0, 1, 0]);
}

/** A heap of pumpkins, `r` m across the half */
export function pumpkinHeap(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, seed: number): void {
  for (const [n, q, up] of [[11, 0.78, 0], [7, 0.46, 0.5], [3, 0.18, 0.98]] as const) for (let k = 0; k < n; k++) { const a = (k / n) * 6.283 + up, s = 0.42 + 0.14 * hash(seed + k, 7 + up * 2); pumpkin(shop, satin, x + Math.cos(a) * r * q, y + up, z + Math.sin(a) * r * q, s, seed + k + up * 40); }
}

// ---- more houses -------------------------------------------------------------------------------------------------------------------

/** A roof of thatch along the frame's x, `long` m of wall and `deep` m across under it, combed straw a hand thick, its ends hipped and its ridge pegged down */
function thatched(shop: ReliefShop, wood: Paint, m: Matrix, long: number, deep: number, rise: number, over: number, seed: number): void {
  const straw = stain(0.83, 0.67, 0.38), half = deep / 2 + over, end = long / 2 + over, n = 44, arc = 9, thick = 0.42;
  const rows = Array.from({ length: n + 1 }, (_, j) => {
    const t = (j / n) * 2 - 1, hip = ease((1 - Math.abs(t)) / 0.2), k = 0.62 + 0.38 * hip, comb = j % 2 ? 0.025 : -0.025, x = t * end;
    const run: Vector3[] = [];
    for (let q = 0; q <= arc; q++) { const u = (q / arc) * 2 - 1, y = rise * k * (1 - Math.abs(u) ** 1.35) + 0.04; run.push(new Vector3(x, y + comb, u * half * (0.93 + 0.07 * hip))); }
    run.push(new Vector3(x * 0.985, -thick, half * 0.95), new Vector3(x * 0.985, -thick, -half * 0.95));
    return run;
  });
  shop.put(wood, facing(grid(rows, true), (_x, y, z) => [0, y + 0.1 - rise * 0.25, z * 0.6]), m, { tint: straw });
  for (const s of [-1, 1]) standing(shop, wood, rows[s < 0 ? 0 : n].slice(0, arc + 3).map((v): Pt => [v.z, v.y]), 0.06, tone(straw, seed, 0.1).scale(0.86), at(0, 0, 0, s * RIGHT).multiply(at(s * end, 0, 0)).multiply(m), { scorch: 0.04 });
  // its ridge, and the pegs across it
  const ridge1 = long * 0.36;
  strut(shop, wood, m, [-ridge1 - 0.4, rise + 0.06, 0], [ridge1 + 0.4, rise + 0.06, 0], 0.42, tone(straw, seed + 2, 0.1).scale(0.82), 9);
  for (const s of [-1, 1]) for (let k = 0; k < 10; k++) { const a = -ridge1 + (k / 10) * 2 * ridge1, b = a + ridge1 / 5, y = (z: number) => rise * (1 - (z / half) ** 1.35) + 0.1; strut(shop, wood, m, [a, y(k % 2 ? 0.75 : 0.28), s * (k % 2 ? 0.75 : 0.28)], [b, y(k % 2 ? 0.28 : 0.75), s * (k % 2 ? 0.28 : 0.75)], 0.07, BROWN, 5); }
}

/** A long farmhouse of plaster between timbers under a deep thatch, its door in its long side toward one */
export function farmhouse(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, w: number, d: number, seed: number): void {
  const up = 0.32, h = 2.5, top = up + h;
  courses(shop, wood, at(0, -0.5, 0).multiply(m), w + 0.24, up + 0.5, d + 0.24, seed, undefined, FIELDSTONE);
  planks(shop, wood, at(0, up, 0).multiply(m), w, h, d, CREAM, seed, 1.6);
  for (let f = 0; f < 4; f++) {
    const face = at(0, 0, 0, f * RIGHT).multiply(m), [long, out] = f % 2 ? [d, w] : [w, d], z = out / 2 + 0.04, beam = (a: Pt, b: Pt) => strut(shop, wood, face, [a[0], a[1], z], [b[0], b[1], z], 0.2, tone(BROWN, seed + a[0] * 3 + b[1], 0.3)), bays = Math.round(long / 1.9);
    for (let k = 0; k <= bays; k++) { const u = (k / bays - 0.5) * long; beam([u, up], [u, top]); if (k === 0) beam([u, up + 0.1], [u + long / bays, top - 0.5]); if (k === bays) beam([u, up + 0.1], [u - long / bays, top - 0.5]); }
    beam([-long / 2, top - 0.1], [long / 2, top - 0.1]);
    if (f === 0) {
      door(shop, wood, face, 0, up, z, 1.05, 2, TEAL, BROWN);
      for (const u of [-1, 1]) for (const q of [0.26, 0.4]) pane(shop, wood, lit, face, u * long * q, up + 1, z - 0.02, 0.85, 0.95, BROWN, true);
      // a porch on two posts
      for (const s of [-1, 1]) strut(shop, wood, face, [s * 0.95, 0, z + 1], [s * 0.95, up + 2.1, z + 1], 0.15, BROWN);
      for (const s of [-1, 1]) shop.put(wood, box(1.35, 0.14, 1.5), by(face, s * 0.55, up + 2.3, z + 0.55, 0, 0, s * 0.5), { tint: tone(stain(0.8, 0.64, 0.36), seed + s, 0.2) });
      shop.put(wood, eased(1.5, 0.26, 0.7, 0.06), by(face, 0, -0.06, z + 0.4), { tint: FIELDSTONE(seed) });
    } else pane(shop, wood, lit, face, 0, up + 1, z - 0.02, 0.85, 0.95, BROWN, true);
  }
  thatched(shop, wood, at(0, top + 0.1, 0).multiply(m), w, d, 2.9, 0.55, seed);
  courses(shop, wood, at(-w * 0.27, top + 1, -0.2).multiply(m), 0.95, 3, 0.95, seed + 3, undefined, FIELDSTONE);
  coping(shop, wood, at(-w * 0.27, top + 4, -0.2).multiply(m), 1.05, 0.16, 1.05, seed + 4, FIELDSTONE);
}

/** A granary stood on nine stones like mushrooms, that no rat can climb: boards under a steep roof, and steps that stop short of its door */
export function granary(shop: ReliefShop, wood: Paint, m: Matrix, w: number, colour: Color3, roof: Color3, seed: number): void {
  const foot = 0.92, h = 2.1;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) shop.put(wood, turn(new Profile([[-0.4, 0.27], [0.56, 0.17], [0.58, 0.46], [0.72, 0.4], [0.82, 0]]), 12, 1), at(i * w * 0.4, 0, j * w * 0.4).multiply(m), { tint: FIELDSTONE(seed + i * 3 + j) });
  for (const s of [-1, 0, 1]) strut(shop, wood, m, [-w / 2, foot - 0.08, s * w * 0.4], [w / 2, foot - 0.08, s * w * 0.4], 0.22, BROWN);
  boarded(shop, wood, at(0, foot, 0).multiply(m), w, h, w, colour, seed);
  for (const f of [m, at(0, 0, 0, Math.PI).multiply(m)]) {
    standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, 2.1]], 0.16, tone(colour, seed, 0.1), by(f, 0, foot + h, w / 2 + 0.03));
    for (const s of [-1, 1]) strut(shop, wood, f, [(s * w) / 2, foot, w / 2 + 0.03], [(s * w) / 2, foot + h, w / 2 + 0.03], 0.2, BROWN);
    strut(shop, wood, f, [-w / 2, foot + h, w / 2 + 0.06], [w / 2, foot + h, w / 2 + 0.06], 0.18, BROWN);
  }
  door(shop, wood, m, 0, foot, w / 2 + 0.08, 1.2, 1.85, TEAL, BROWN);
  pitched(shop, wood, at(0, foot + h, 0).multiply(m), w, w, 2.1, 0.45, roof, seed, 5);
  for (let k = 0; k < 3; k++) shop.put(wood, eased(1.6, 0.26, 0.42, 0.06), by(m, 0, k * 0.24 - 0.02, w / 2 + 1.25 - k * 0.36), { tint: FIELDSTONE(seed + 20 + k) });
}

/** A shepherd's hut on iron wheels, `long` m from end to end along the frame's x: boards under a bowed roof, a stove's pipe through it, steps up to its door */
export function shepherdHut(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, long: number, colour: Color3, seed: number): void {
  const w = long * 0.52, foot = 0.78, h = 1.75, arc = 8, rise = 0.62;
  for (const s of [-1, 1]) for (const e of [-1, 1]) cartWheel(shop, wood, at(e * long * 0.33, 0.5, s * (w / 2 + 0.02)).multiply(m), 0.52);
  boarded(shop, wood, at(0, foot, 0).multiply(m), long, h, w, colour, seed, 0.42);
  const bow = (u: number): number => foot + h + rise * (1 - u * u);
  for (const e of [-1, 1]) {
    const face = at(0, 0, 0, e * RIGHT).multiply(m);
    standing(shop, wood, Array.from({ length: arc + 1 }, (_, k): Pt => { const u = (k / arc) * 2 - 1; return [(u * w) / 2, bow(u) - foot - h]; }), 0.12, tone(colour, seed, 0.1), by(face, 0, foot + h, long / 2 + 0.02));
    for (const s of [-1, 1]) strut(shop, wood, face, [(s * w) / 2, foot, long / 2 + 0.03], [(s * w) / 2, foot + h, long / 2 + 0.03], 0.16, CREAM);
    strut(shop, wood, face, [-w / 2, foot + h, long / 2 + 0.05], [w / 2, foot + h, long / 2 + 0.05], 0.14, CREAM);
  }
  for (let k = 0; k < arc; k++) { const a = ((k + 0.5) / arc) * 2 - 1; shop.put(wood, box(long + 0.7, 0.08, (w * 1.16) / arc), at(0, bow(a) + 0.03, (a * w * 1.1) / 2, 0, 1, 1, 1, Math.atan2(2 * rise * a * 2, w)).multiply(m), { tint: tone(stain(0.6, 0.6, 0.56), seed + k, 0.24) }); }
  const face = m;
  door(shop, wood, face, 0, foot, w / 2 + 0.05, 0.85, 1.6, CREAM, CREAM);
  for (const f of [face, at(0, 0, 0, Math.PI).multiply(m)]) for (const u of [-1, 1]) pane(shop, wood, lit, f, u * long * 0.31, foot + 0.7, w / 2 + 0.02, 0.75, 0.7, CREAM, true);
  for (let k = 0; k < 3; k++) shop.put(wood, box(1, 0.08, 0.32), by(face, 0, foot - 0.12 - k * 0.25, w / 2 + 0.3 + k * 0.3), { tint: tone(HONEY, seed + k, 0.3) });
  shop.put(wood, turn(new Profile([[0, 0.1], [1.15, 0.1], [1.17, 0.2], [1.3, 0.05]]), 9, 1), by(m, long * 0.3, foot + h + rise * 0.6, -w * 0.18), { tint: BURNT });
}
