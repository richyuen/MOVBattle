// The old glade as the campaign's map would have it: a blue-green country under grey peaks, at dusk. A round meadow in a ring of firs with lanterns hung on
// them, a footpath worn round its edge, camps at both ends with a light in every tent and a pot on the fire. At the back, on its knoll, a grey church with all
// its windows lit, and before it the one it is named for: a rocking horse as tall as a house, dappled and gilt, on a stone among candles and the toys
// people have left there. He rides on the spire as well. For whoever looks longer: a fairy ring in the mown grass, deer where the wood ends.
// Layout (kept): the colliders come from map/tabs/legacy.ts, the same list the Turned wood set dresses (wood/maps/legacy.ts). Only the ground's height is
// this look's own (relief/land/legacy.ts).
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { facing, grid } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, at, box, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { CANVAS, bellTent, campfire, cart, fern, fieldWall, goods, log, logPile, oldStones, oldStump, paling, ridgeTent, toadstools } from "../camp";
import { fire, hoopGeo } from "../embers";
import { candles, lanternPost, pools, railings, type Pool } from "../haunt";
import { GOLD, deer, horseVane, rockingHorse, toy } from "../heirlooms";
import { BROWN, HONEY, by, pitched, standing, strut, tone } from "../joinery";
import { CHURCH, GRID, LEVEL, LINES, PATRON, inGlade, inland, land } from "../land/legacy";
import { ease, noise } from "../lay";
import { arched, courses, stones } from "../masonry";
import { BURNT, firTree, peak, sawnBoard } from "../scenery";
import { orb } from "../shafts";
import { eased } from "../storeys";
import { GRAIN, SIDE, SPAN, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** The end of a day in the workshop: the last of the sun low from the left, long blue shades across the lawn */
const LOOK: RoomLook = {
  wallTop: rgb(0.04, 0.05, 0.15), wallLow: rgb(0.15, 0.14, 0.26), lamp: rgb(1, 0.79, 0.6), lampPower: 1.3, fill: rgb(0.52, 0.64, 1.12), fillGround: rgb(0.16, 0.16, 0.3), fillPower: 0.62,
  haze: 2, flowers: 1.1, sun: { up: 27, turn: -168 },
};
const SHORE = { stain: stain(0.6, 0.61, 0.66), cut: cut(-0.3, 1.2, [0, 0], 70) }, ROAD = { stain: stain(0.74, 0.63, 0.52), cut: cut(0.2, 1.2, [0, 0], 80) }, COURT = { stain: stain(0.72, 0.71, 0.73), cut: cut(0.1, 1, [0, 28], 40) };
/** The sea after sunset */
const DUSKY = [stain(0.5, 0.66, 0.68), stain(0.38, 0.56, 0.62), stain(0.3, 0.47, 0.57), stain(0.25, 0.39, 0.51), stain(0.22, 0.33, 0.46), stain(0.19, 0.28, 0.41)];
const PINE = stain(0.1, 0.33, 0.33), PINE_PALE = stain(0.2, 0.48, 0.44), LARCH = stain(0.8, 0.58, 0.24), FERN = stain(0.3, 0.52, 0.32), OCHRE = stain(0.84, 0.6, 0.28), TEAL = stain(0.26, 0.52, 0.52), CAPS = stain(0.85, 0.56, 0.32), HEATHER = [stain(0.6, 0.47, 0.58), stain(0.5, 0.44, 0.55), stain(0.68, 0.55, 0.6)];
const rock = stones(stain(0.46, 0.46, 0.51), stain(0.71, 0.7, 0.7)), TRIM = stain(0.84, 0.81, 0.76), SLATES = stain(0.18, 0.37, 0.41), PLAIN = stain(1, 1, 1), LIGHT = { scorch: 0.01, side: PLAIN, lip: PLAIN };
/** A fairy ring in the meadow: its middle and how far across the half */
const RING = { x: -23, z: -25, r: 2.9 };
/** Toward whoever looks on */
const FACE_ON = Math.PI;

const round = (r: number, n = 24): Pt[] => Array.from({ length: n }, (_, k): Pt => [Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r]);
/** An outline with a pointed head, `w` wide and `h` high */
const lancet = (w: number, h: number, n = 7): Pt[] => {
  const s = h - w * 0.866, side = Array.from({ length: n + 1 }, (_, k): Pt => { const a = ((k / n) * Math.PI) / 3; return [w * (Math.cos(a) - 0.5), s + w * Math.sin(a)]; });
  return [[-w / 2, 0], [w / 2, 0], ...side, ...side.slice(0, -1).reverse().map(([u, v]): Pt => [-u, v])];
};

/** A pointed window lit from inside, in a frame of stone */
function light(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number): void {
  standing(shop, wood, lancet(w + 0.46, h + 0.4), 0.3, TRIM, by(m, u, v - 0.14, out + 0.1), { scorch: 0.05 });
  standing(shop, lit, lancet(w, h), 0.05, PLAIN, by(m, u, v, out + 0.13), LIGHT);
  shop.put(wood, box(0.09, h - 0.12, 0.09), by(m, u, v, out + 0.14), { tint: BROWN });
  for (const t of [0.3, 0.6]) shop.put(wood, box(w - 0.04, 0.08, 0.09), by(m, u, v + h * t, out + 0.14), { tint: BROWN });
  shop.put(wood, eased(w + 0.7, 0.16, 0.42, 0.04), by(m, u, v - 0.28, out + 0.12), { tint: TRIM });
}

/** The gable over a wall `w` m wide: courses that draw in as they rise, `h` m to the point */
const gable = (shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, d: number, seed: number): void => { const n = Math.round(h / 0.62); for (let k = 0; k < n; k++) courses(shop, wood, by(m, 0, (k * h) / n, 0), w * (1 - (k + 0.7) / n) + 0.1, h / n, d, seed + k, undefined, rock); };

/** The church: a nave, an arm across it with the door in its gable and a round window over that, a square tower at its left with a spire of slates, the horse on it */
function church(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, C: Matrix): void {
  const wall = (m: Matrix, w: number, h: number, d: number, seed: number): void => courses(shop, wood, m, w, h, d, seed, undefined, rock);
  wall(by(C, 3.3, 0, 0), 14.4, 4.3, 6.5, 1);
  gable(shop, wood, by(C, 10.2, 4.3, 0, Math.PI / 2), 6.5, 3.5, 0.6, 20);
  pitched(shop, wood, by(C, 3.4, 4.3, 0, Math.PI / 2), 6.5, 14, 3.5, 0.5, SLATES, 3, 7);
  for (const u of [-3.1, -0.9, 1.3, 7.9, 10.2]) for (const s of [1, -1]) { shop.put(wood, eased(0.56, 2.5, 0.6, 0.06), by(C, u, -0.1, s * 3.28), { tint: rock(u * 7 + s) }); shop.put(wood, eased(0.5, 1.2, 0.36, 0.06), by(C, u, 2.38, s * 3.2, 0, -s * 0.14), { tint: rock(u * 7 + s + 3) }); }
  for (const u of [-2, 0.2, 9.05]) light(shop, wood, lit, C, u, 1.25, 3.25, 0.95, 2.4);
  for (const u of [-8, -4, -0.6, 2.6]) light(shop, wood, lit, by(C, 0, 0, 0, Math.PI), u, 1.25, 3.25, 0.95, 2.4);
  light(shop, wood, lit, by(C, 10.5, 0, 0, -Math.PI / 2), 0, 1.3, 0, 1.2, 3);
  // the arm across it: its door under the round window
  const A = by(C, 5, 0, 0);
  wall(A, 4.9, 4.7, 9.6, 2);
  pitched(shop, wood, by(A, 0, 4.7, 0), 4.9, 9.5, 3.1, 0.4, SLATES, 4, 6);
  for (const s of [1, -1]) gable(shop, wood, by(A, 0, 4.7, s * 4.52), 4.9, 3.1, 0.56, 30 + s);
  for (const s of [-1, 1]) { shop.put(wood, eased(0.62, 4.5, 0.5, 0.06), by(A, s * 2.3, -0.1, 4.8), { tint: rock(40 + s) }); shop.put(wood, eased(0.8, 0.24, 0.66, 0.06), by(A, s * 2.3, 4.38, 4.8), { tint: TRIM }); }
  standing(shop, wood, round(1.12), 0.24, TRIM, by(A, 0, 5.3, 4.94), { scorch: 0.05 });
  standing(shop, lit, round(0.86), 0.05, PLAIN, by(A, 0, 5.3, 4.98), LIGHT);
  for (let k = 0; k < 4; k++) shop.put(wood, box(0.08, 1.7, 0.09), at(0, -0.85, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, (k / 4) * Math.PI)).multiply(by(A, 0, 5.3, 4.99)), { tint: BROWN });
  standing(shop, satin, round(0.24, 14), 0.1, GOLD, by(A, 0, 5.3, 5.06), { scorch: 0.03 });
  standing(shop, wood, lancet(2.5, 3.75), 0.34, TRIM, by(A, 0, 0, 4.98), { scorch: 0.07 });
  standing(shop, wood, lancet(1.95, 3.32), 0.06, stain(0.42, 0.26, 0.16), by(A, 0, 0, 5.03), { scorch: 0.05 });
  for (let k = -2; k <= 2; k++) shop.put(wood, box(k ? 0.035 : 0.07, 3.1 - Math.abs(k) * 0.42, 0.05), by(A, k * 0.38, 0.04, 5.03), { tint: BURNT });
  for (const s of [-1, 1]) for (const v of [0.6, 1.9]) shop.put(satin, box(0.62, 0.09, 0.05), by(A, s * 0.6, v, 5.05), { tint: GOLD });
  for (const s of [-1, 1]) shop.put(satin, hoopGeo(0.12, 0.028, 12), at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2).multiply(by(A, s * 0.17, 1.3, 5.1)), { tint: GOLD });
  shop.put(wood, eased(3.5, 0.18, 0.9, 0.05), by(A, 0, -0.04, 5.3), { tint: TRIM });
  // the tower: a clock, a belfry, its spire
  const T = by(C, -5.9, 0, 0), h = 8.8, half = 2.1;
  wall(T, half * 2, h, half * 2, 5);
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (let k = 0; k < 10; k++) shop.put(wood, box(k % 2 ? 0.62 : 0.9, h / 10 - 0.05, k % 2 ? 0.9 : 0.62), by(T, x * (half - (k % 2 ? 0.24 : 0.38)), (k * h) / 10, z * (half - (k % 2 ? 0.38 : 0.24))), { tint: tone(TRIM, k * 4 + x + z * 2, 0.16) });
  for (const v of [4.1, h]) shop.put(wood, eased(half * 2 + 0.44, 0.26, half * 2 + 0.44, 0.06), by(T, 0, v, 0), { tint: TRIM });
  for (const a of [0, 1, 2, 3]) {
    const F = by(T, 0, 0, 0, (a * Math.PI) / 2);
    light(shop, wood, lit, F, 0, 5.9, half, 0.95, 2.4);
    if (a % 2 === 0) light(shop, wood, lit, F, 0, 1.3, half, 0.7, 1.7);
    standing(shop, satin, round(0.66), 0.12, stain(0.95, 0.9, 0.78), by(F, 0, 4.95, half + 0.1), { scorch: 0.05, side: GOLD });
    for (const [l, turnedBy] of [[0.36, -1.1], [0.52, 0.35]]) shop.put(satin, box(0.07, l, 0.05), at(0, -0.05, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, turnedBy)).multiply(by(F, 0, 4.95, half + 0.14)), { tint: BURNT });
  }
  const rows = 9, tall = 5.2, wide = (t: number) => (half + 0.4) * (1 - t) ** 1.12;
  for (let k = 0; k < rows; k++) for (let a = 0; a < 4; a++) {
    const [y0, y1] = [(k * tall) / rows - 0.05, ((k + 1) * tall) / rows], [r0, r1] = [wide(k / rows) + 0.09, wide((k + 1) / rows) + 0.01];
    shop.put(wood, facing(grid([[new Vector3(-r0, y0, r0), new Vector3(r0, y0, r0)], [new Vector3(-r1, y1, r1), new Vector3(r1, y1, r1)]], false), () => [0, 0.3, 1]), by(T, 0, h + 0.26, 0, (a * Math.PI) / 2), { tint: tone(SLATES, k * 5 + a, 0.34) });
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { shop.put(wood, eased(0.5, 0.8, 0.5, 0.06), by(T, x * (half - 0.06), h + 0.2, z * (half - 0.06)), { tint: TRIM }); shop.put(satin, turn(new Profile([[0, 0.32], [0.9, 0.02]]), 8, 1), by(T, x * (half - 0.06), h + 0.98, z * (half - 0.06)), { tint: SLATES }); shop.put(satin, orb(8), at(0, 1.9, 0, 0, 0.09).multiply(by(T, x * (half - 0.06), h, z * (half - 0.06))), { tint: GOLD }); }
  horseVane(shop, satin, by(T, 0, h + 0.26 + tall - 0.12, 0), 0.48);
}

/** What stood on the hill before the church did: two walls of it still up at their corner, a window whole and one half gone, ivy on the stones */
function ruin(shop: ReliefShop, wood: Paint, satin: Paint, R: Matrix): void {
  const old = stones(stain(0.62, 0.55, 0.47), stain(0.84, 0.77, 0.66)), ivy = [stain(0.2, 0.42, 0.3), stain(0.3, 0.52, 0.32)];
  // (each piece: from where to where along the wall, and how high it still stands; its head is broken)
  const piece = (m: Matrix, a: number, b: number, h: number, d: number, seed: number): void => {
    courses(shop, wood, by(m, (a + b) / 2, 0, 0), b - a, h, d, seed, undefined, old);
    const n = Math.max(1, Math.round((b - a) / 0.8));
    for (let k = 0; k < n; k++) shop.put(wood, eased(((b - a) / n) * 0.94, 0.26 + 0.5 * hash(seed + k, 1), d * (0.8 + 0.24 * hash(seed + k, 2)), 0.09), by(m, a + ((k + 0.5) * (b - a)) / n, h - 0.02, 0, (hash(seed + k, 3) - 0.5) * 0.3, 0, (hash(seed + k, 4) - 0.5) * 0.2), { tint: old(seed + k * 3) });
  };
  const long: Array<[number, number, number]> = [[-5.8, -4.2, 7], [-4.2, -2, 1.5], [-2, -1, 6.1], [-1, 1.2, 1.5], [1.2, 2.4, 4.6], [2.4, 3.7, 3.1], [3.7, 4.8, 2.1], [4.8, 5.8, 1.3]];
  long.forEach(([a, b, h], k) => piece(R, a, b, h, 0.86, 50 + k));
  const L = by(R, -5, 0, 4, Math.PI / 2), side: Array<[number, number, number]> = [[-3.6, -2.2, 5.4], [-2.2, -0.6, 4], [-0.6, 1.2, 2.9], [1.2, 2.6, 2], [2.6, 3.9, 1.3]];
  side.forEach(([a, b, h], k) => piece(L, -b, -a, h, 0.86, 70 + k));
  // the windows' arches: stones set round a pointed head
  for (const [u0, whole] of [[-3.1, true], [0.1, false]] as const) {
    const w = 1.1, s = 3.6;
    for (const e of [-1, 1]) {
      for (let v = 1.6; v < s; v += 0.5) if (whole || e < 0 || v < 2.2) shop.put(wood, eased(0.26, 0.46, 0.96, 0.05), by(R, u0 + e * (w - 0.1), v, 0), { tint: tone(TRIM, v * 9 + e, 0.2) });
      if (whole || e < 0) for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * 60 * DEG, x = e * (2 * w * Math.cos(a) - w), y = s + 2 * w * Math.sin(a); shop.put(wood, eased(0.4, 0.45, 0.98, 0.05), at(0, -0.225, 0).multiply(by(R, u0 + x, y, 0, 0, 0, -e * a)), { tint: tone(TRIM, k * 5 + e, 0.2) }); }
    }
    if (whole) { shop.put(wood, eased(0.2, 2.5, 0.3, 0.04), by(R, u0, 1.5, 0), { tint: TRIM }); shop.put(wood, hoopGeo(0.42, 0.1, 16), at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2).multiply(by(R, u0, 4.35, 0)), { tint: TRIM }); courses(shop, wood, by(R, u0, 5.52, 0), 2.3, 0.7, 0.8, 90, undefined, old); }
  }
  for (let k = 0; k < 26; k++) { const [m, u, v] = k % 3 ? [R, -5.7 + 1.5 * hash(k, 5), 6.6 * hash(k, 6) ** 1.4] : [L, 3.4 - 2.6 * hash(k, 5), 3.4 * hash(k, 6)], r = 0.26 + 0.3 * hash(k, 7); shop.put(satin, orb(8), at(0, 0, 0, 0, r, r * 1.1, 0.2).multiply(by(m, u, v + 0.1, 0.44)), { tint: ivy[k % 2] }); }
  for (let k = 0; k < 9; k++) { const s = 0.4 + 0.24 * hash(k, 8); shop.put(wood, eased(s * 1.4, 0.38, s, 0.08), by(R, -4 + 8 * hash(k, 9), -0.08, 0.9 + 1.1 * hash(k, 10), hash(k, 11) * 3, 0.1), { tint: old(k + 200) }); }
}

/** A headstone `h` m high, a cross burnt into it, leaning as the ground has let it */
function headstone(shop: ReliefShop, wood: Paint, m: Matrix, h: number, k: number): void {
  const up = by(m, 0, -0.1, 0, 0, (hash(k, 71) - 0.5) * 0.12, (hash(k, 72) - 0.5) * 0.14), w = 0.62 + 0.2 * hash(k, 73);
  standing(shop, wood, k % 3 ? arched(w, h) : lancet(w, h), 0.24, rock(k * 3 + 1), up, { scorch: 0.045, back: true });
  shop.put(wood, box(0.06, h * 0.42, 0.04), by(up, 0, h * 0.36, 0), { tint: BURNT }); shop.put(wood, box(0.28, 0.06, 0.04), by(up, 0, h * 0.6, 0), { tint: BURNT });
}
/** The founder's: a chest of stone under a slab, a wreath on it */
function tomb(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix): void {
  shop.put(wood, eased(2.4, 0.36, 1.5, 0.06), at(0, -0.1, 0).multiply(m), { tint: rock(3) }); shop.put(wood, eased(1.96, 0.8, 1.06, 0.05), at(0, 0.24, 0).multiply(m), { tint: rock(8) });
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) shop.put(wood, eased(0.16, 0.76, 0.1, 0.03), at((k - 1.5) * 0.54, 0.26, s * 0.55).multiply(m), { tint: TRIM });
  shop.put(wood, eased(2.3, 0.2, 1.4, 0.06), at(0, 1.03, 0).multiply(m), { tint: TRIM });
  shop.put(satin, hoopGeo(0.36, 0.1, 18), at(0, 1.3, 0).multiply(m), { tint: PINE_PALE });
}

/** The stone he stands on: eight-sided, steps about its foot; how high its top is */
function pedestal(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix): number {
  const eight = (r: number): Pt[] => Array.from({ length: 8 }, (_, k): Pt => [Math.cos((k + 0.5) * 45 * DEG) * r, Math.sin((k + 0.5) * 45 * DEG) * r]);
  let y = 0;
  for (const [k, [r, h]] of ([[2.16, 0.24], [1.84, 0.24], [1.5, 0.3], [1.3, 0.66], [1.3, 0.66], [1.5, 0.2], [1.78, 0.24]] as const).entries()) { y += h; sawnBoard(shop, wood, eight(r), y, h + (k ? 0 : 0.3), k > 4 ? TRIM : rock(k * 7 + 2), 0.05, tone(k > 4 ? TRIM : rock(k * 7 + 2), k, 0.1), m); }
  sawnBoard(shop, satin, eight(1.36), 1.5, 0.08, GOLD, 0.02, GOLD, m);
  return y;
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "lgrel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.5, 0.45), lit = shop.paint("lit", rgb(1, 0.68, 0.22), { rough: 0.3, glow: 1.1 }), burning = fire(shop);
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }
    const hills = (x: number, z: number) => lie.hills.read(x, z), trod = (x: number, z: number) => hills(x, z) - LEVEL.road, { low: foot, floor } = footing(shop, wood, height);

    // ---- what is lit, and the light it throws on the ground; and the shade under the firs
    const lamps: Pool[] = [], glow = (x: number, z: number, r: number, much = 1): void => { lamps.push({ x, z, r, colour: [2.7 * much, 1.08 * much, 0.12 * much] }); };
    const cylinders = layout.obstacles.flatMap((o, k) => (o.type === "cylinder" && Math.hypot(o.center.x, o.center.z) < 80 ? [{ x: o.center.x, z: o.center.z, r: o.radius, k }] : [])), is = (r: number, o: { r: number }) => Math.abs(o.r - r) < 0.012;
    const ring = cylinders.filter((o) => Math.abs(Math.hypot(o.x, o.z) - 52) < 0.9 && o.r < 0.6).sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
    const camped = (o: { x: number; z: number }) => cylinders.some((q) => q.r > 2.4 && Math.hypot(q.x - o.x, q.z - o.z) < 6.5);
    const lit4 = ring.filter((o, k) => k % 4 === 1 && !camped(o)).map((o) => { const l = Math.hypot(o.x, o.z); return { x: o.x - (o.x / l) * 1.9, z: o.z - (o.z / l) * 1.9 }; });
    for (const o of ring) lamps.push({ x: o.x, z: o.z, r: 2.6, colour: [-0.34, -0.3, -0.24] });
    for (const o of lit4) glow(o.x - o.x * 0.02, o.z - o.z * 0.02, 4.8, 0.8);
    for (const o of cylinders) if (is(0.6, o) && o.z < 20) glow(o.x, o.z, 6.2, 1);
    for (const [x, z, r, much] of [[-1.9, 27, 4.4, 0.8], [9, 27.2, 4, 0.8], [5, 25, 4.6, 0.7], [-5.9, 27.6, 4, 0.7], [PATRON[0], PATRON[1] - 1, 5.6, 0.8], [-40, 30, 9, 1.1], [40, -30, 9, 1.1], [-44, 9, 5, 0.7], [44, -9, 5, 0.7], [-40, -30.5, 4.6, 0.6]] as const) glow(x, z, r, much);

    // ---- the stones of the shore, the roads and the churchyard: veneers under one printed sheet
    const roads = lie.road.over(0), yard = lie.court.over(0), sheet = new Sheet(scene, "lgrel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet, hole = (l: Pt[]) => l.slice().reverse();
    sheet.grain([...lie.stones, ...roads.map(hole), ...yard.map(hole)], print, SHORE.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(roads, print, ROAD.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.grain(yard, print, COURT.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [11, 47]);
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = "rgba(110,76,48,0.24)"; ctx.lineWidth = 0.22;
    for (const run of LINES) for (const s of [-0.66, 0.66]) {
      ctx.beginPath();
      run.forEach(([x, z], k) => { const [a, b] = run[Math.max(0, k - 1)], [c, e] = run[Math.min(run.length - 1, k + 1)], l = Math.hypot(c - a, e - b) || 1; ctx[k ? "lineTo" : "moveTo"](x - ((e - b) / l) * s, z + ((c - a) / l) * s); });
      ctx.stroke();
    }
    // (the churchyard's flags, in rings about the horse)
    ctx.beginPath();
    for (const l of yard) { l.forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
    ctx.clip();
    ctx.strokeStyle = "rgba(56,50,52,0.5)"; ctx.lineWidth = 0.12;
    ctx.beginPath();
    for (let k = 1; k < 15; k++) { const r = 1.1 + k * 1.3, n = Math.round(r * 3.4); ctx.moveTo(PATRON[0] + r, PATRON[1]); ctx.arc(PATRON[0], PATRON[1], r, 0, Math.PI * 2); for (let j = 0; j < n; j++) { const a = ((j + 0.7 * hash(k * 60 + j, 91)) / n) * Math.PI * 2; ctx.moveTo(PATRON[0] + Math.cos(a) * r, PATRON[1] + Math.sin(a) * r); ctx.lineTo(PATRON[0] + Math.cos(a) * (r + 1.3), PATRON[1] + Math.sin(a) * (r + 1.3)); } }
    ctx.stroke();
    ctx.restore();
    sheet.burn(lie.stones, 0.36);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    /** A board's top with the lamps' light on it */
    const shone = (g: Geo, much: number): Geo => { g.c = []; for (let q = 0; q < g.p.length; q += 3) { const c = pools(lamps, g.p[q], g.p[q + 2]); g.c.push(1 + (c[0] - 1) * much, 1 + (c[1] - 1) * much, 1 + (c[2] - 1) * much, 1); } return g; };
    levelBoards(shop, ground, wood, lie.stones, LEVEL.shore, LEVEL.sea - 0.4, SHORE);
    shop.drape(ground, shone(lie.road.surface(0, trod), 0.5), ROAD.cut, under(ROAD.stain, GRAIN.light));
    for (const l of roads) shop.put(wood, sawn(l, trod, LEVEL.shore - 0.1), undefined, { tint: between(BURNT, ROAD.stain, 0.4) });
    shop.drape(ground, shone(lie.court.surface(0, () => LEVEL.court), 0.5), COURT.cut, under(COURT.stain, GRAIN.light));
    for (const l of yard) { shop.edge(ground, l, LEVEL.court + 0.008, 0.42, COURT.cut, under(COURT.stain, GRAIN.light)); shop.put(wood, sawn(l, LEVEL.court, LEVEL.court - 0.7), undefined, { tint: SIDE, pick: true }); }

    // ---- the turf: thick boards with the Turned wood sets' own lawn on them, a meadow within the footpath and the wood's darker floor without
    // (what grows on the wood's floor, and where heather does the grass about it has its colour: no wider, or in the shade it is a pond)
    const growing = Array.from({ length: 420 }, (_, k) => ({ k, x: (hash(k, 51) - 0.5) * 158, z: (hash(k, 52) - 0.5) * 94 })).filter(({ x, z }) => inGlade(x, z) > 2.6 && lie.turf.read(x, z) > 1.4 && !layout.obstacles.some((o) => Math.hypot(o.center.x - x, o.center.z - z) < (o.type === "cylinder" ? o.radius : 6) + 1)).map((q) => ({ ...q, thick: noise(q.x * 0.09, q.z * 0.09, 1582) }));
    for (const { x, z, thick } of growing) if (thick > 0.6) lamps.push({ x, z, r: 3.1, colour: [0.5, -0.26, 0.24] });
    const lawn = shop.paint("lawn", rgb(0.38, 0.53, 0.37), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), top: Geo = lie.turf.surface(0.3, hills);
    top.c = [];
    for (let q = 0; q < top.p.length; q += 3) {
      const x = top.p[q], z = top.p[q + 2], t = Math.min(1, Math.max(0, top.p[q + 1] / 3)), wild = ease(inGlade(x, z) + 0.5), c = pools(lamps, x, z), dry = ease((noise(x * 0.05 + 5, z * 0.07, 1583) - 0.34) * 3.2) - 0.45;
      const mown = 0.085 * Math.max(-1, Math.min(1, 2.4 * Math.sin(((x * 0.927 + z * 0.377) / 3.4) * Math.PI))) * ease((-0.8 - inGlade(x, z)) / 1.6) * ease((5 - z) / 6), lush = 0.3 * Math.exp(-(((Math.hypot(x - RING.x, z - RING.z) - RING.r) / 0.9) ** 2));
      top.c.push((0.9 + 0.24 * t) * (1 - 0.4 * wild) * (1 + 0.42 * dry) * (1 + 1.15 * mown - 1.3 * lush) * c[0], (0.93 + 0.15 * t) * (1 - 0.26 * wild) * (1 + 0.15 * dry) * (1 + mown - 0.6 * lush) * c[1], (1 - 0.06 * t) * (1 + 0.04 * wild) * (1 - 0.16 * dry) * (1 + 0.7 * mown - lush) * c[2], 1);
    }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.shore - 0.1);

    // ---- the sea and what sails there, the table, the peaks after sunset and the first stars
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.99, 0.76, 0.54], [0.93, 0.6, 0.53], [0.68, 0.5, 0.62], [0.4, 0.42, 0.62], [0.22, 0.28, 0.5]], cloud: [0.93, 0.7, 0.68], clouds: 5, stars: 60, moon: { at: 0.79, up: 31, r: 2.6, colour: [0.98, 0.94, 0.82] },
      hills: [{ up: 9.5, rough: 11, colour: [0.62, 0.62, 0.76], steep: true }, { up: 6.5, rough: 8, colour: [0.38, 0.46, 0.58], steep: true }, { up: 3.4, rough: 5, colour: [0.16, 0.34, 0.37], trees: "firs", leaf: [0.1, 0.27, 0.3] }],
      sea: [{ up: 2.2, colour: [0.66, 0.6, 0.64] }, { up: 0.7, colour: [0.4, 0.5, 0.59] }, { up: -1, colour: [0.25, 0.37, 0.49] }],
    }, DUSKY);
    seaRose(shop, 88, -46, 8, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-96, -22, 0.2, 7, 0.6, stain(0.97, 0.88, 0.68)], [99, 8, 0.2, 8, 2.4, stain(0.95, 0.82, 0.6)]]);

    // ---- the church, the one it is named for, and what else is old
    church(shop, wood, satin, lit, at(0, LEVEL.court, 32, FACE_ON));
    ruin(shop, wood, satin, at(38, height(38, 30), 32, FACE_ON));
    const stand = at(PATRON[0], LEVEL.court, PATRON[1], FACE_ON), up = pedestal(shop, wood, satin, stand);
    rockingHorse(shop, wood, satin, at(PATRON[0], LEVEL.court + up, PATRON[1], 0, 1.3), 7, 0.13);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + 0.2, r = k % 2 ? 1.98 : 1.68, x = PATRON[0] + Math.cos(a) * r, z = PATRON[1] + Math.sin(a) * r, y = LEVEL.court + (r > 1.8 ? 0.24 : 0.48);
      if (k % 2) toy(shop, wood, satin, at(x, y, z, FACE_ON + (hash(k, 21) - 0.5) * 0.8, 0.94), k >> 1, k); else candles(shop, satin, lit, x, y, z, 2, k);
    }
    toy(shop, wood, satin, at(PATRON[0] - 1, LEVEL.court + 0.24, PATRON[1] - 1.76, FACE_ON + 0.3), 4, 31);

    // ---- a thing on every collider
    const hut = CHURCH.map(([x, z]) => [x, z]), rows: Record<string, Array<[number, number, number]>> = { left: [], right: [], back: [], near: [] };
    const door = (x: number, z: number, more = 0) => Math.atan2(-x, -z) + more;
    let stacked = 0;
    for (const o of cylinders) {
      const { x, z, r, k } = o, y = foot(x, z, r * 0.8), near = z < -41;
      if (Math.hypot(x - PATRON[0], z - PATRON[1]) < 0.5 || hut.some(([a, b]) => Math.hypot(a - x, b - z) < 0.5) || (is(0.6, o) && z > 20) || Math.hypot(x, z - 24) < 0.5 && r < 1) continue;
      if (is(0.62, o)) rows[x < -30 ? "left" : x > 30 ? "right" : z > 0 ? "back" : "near"].push([x, y, z]);
      else if (is(1.33, o)) { tomb(shop, wood, satin, at(x, LEVEL.court, z, 0.1)); candles(shop, satin, lit, x - 0.95, LEVEL.court, z - 1, 3, 4); }
      else if (is(0.6, o)) lanternPost(shop, wood, lit, at(x, y, z, FACE_ON + (x < 0 ? -0.2 : 0.2)), 3.1);
      else if (ring.includes(o as never)) {
        if (camped(o)) goods(shop, wood, at(x, y, z, FACE_ON + (hash(k, 6) - 0.5)), stacked++, x < 0 ? TEAL : OCHRE, k);
        else firTree(shop, satin, x, y, z, near ? 3.4 + hash(k, 3) : 5.4 + 4 * hash(k, 3), hash(k, 5) < 0.1 ? LARCH : between(PINE, PINE_PALE, hash(k, 4)), k, near ? 0.9 : 1.55 - 0.13 * (4 * hash(k, 3)));
      }
      else if (is(3, o)) ridgeTent(shop, wood, lit, at(x, floor(x, z, r - 0.5, k), z, door(x, z)), 3.7, 4.6, 3.3, CANVAS, x < 0 ? OCHRE : TEAL, k);
      else if (is(2.25, o) && Math.abs(x) > 40) bellTent(shop, wood, lit, at(x, floor(x, z, r - 0.3, k), z, x < 0 ? FACE_ON - 0.6 : FACE_ON + 0.6), r - 0.15, 3.9, CANVAS, x < 0 ? OCHRE : TEAL, x < 0 ? TEAL : OCHRE, k);
      else if (is(2.63, o)) ridgeTent(shop, wood, lit, at(x, floor(x, z, r - 0.6, k), z, door(x, z, 0.5)), 3.1, 4, 2.6, CANVAS, OCHRE, k);
      else if (is(2.5, o)) campfire(shop, wood, satin, burning, at(x, y, z), r - 0.05, k);
      else if (is(2, o)) logPile(shop, wood, at(x, y, z, 0.5), 3.4, 0.34, k);
      else if (is(2.1, o)) cart(shop, wood, satin, at(x, y, z, 2.6), k);
      else if (is(1.35, o)) oldStump(shop, wood, satin, at(x, y, z), r * 0.8, 0.95, k, true);
      else if (is(0.9, o)) { if (Math.abs(x) > 30) logPile(shop, wood, at(x, y, z, x < 0 ? 1.1 : 1.1), 1.6, 0.25, k, 2); else if (z > 0) firTree(shop, satin, x, y, z, 5 + hash(k, 3), PINE, k, 1.5); else { oldStump(shop, wood, satin, at(x, y, z), 0.62, 0.72, k); toadstools(shop, satin, x - 0.7, y, z - 0.6, 4, CAPS, k); } }
      else if (is(1.65, o)) continue;
      else { oldStones(shop, wood, x, y, z, r, k); toadstools(shop, satin, x - r * 0.8, y, z - r * 0.9, 5, CAPS, k); }
    }
    const along = (l: Array<[number, number, number]>, by1: 0 | 2) => l.sort((a, b) => a[by1] - b[by1]);
    paling(shop, wood, along(rows.left, 2), 1.35, HONEY, 3); paling(shop, wood, along(rows.right, 2), 1.35, HONEY, 9);
    railings(shop, wood, along(rows.back, 0)); fieldWall(shop, wood, along(rows.near, 0), 1.1, 5);

    // ---- the graves: low stones with a slab before each, taller ones where the railings and the church's wall keep people off them
    for (const [k, [x, y, z]] of rows.back.entries()) if (k % 3 !== 1) headstone(shop, wood, at(x + 0.5, y, z + 0.46, FACE_ON), 1 + 0.2 * hash(k, 74), 40 + k);
    for (const [k, x] of [-2, 0.2].entries()) headstone(shop, wood, at(x, LEVEL.court, 28.6, FACE_ON), 1, 60 + k);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) {
      const k = j * 11 + i, x = (i < 6 ? -25 + i * 2.6 : 14.6 + (i - 6) * 2.6) + 0.5 * hash(k, 31), z = 26 + j * 3.6 + 0.6 * hash(k, 32);
      if ((i < 6 && j === 0) || lie.court.read(x, z) > -1.2 || lie.road.read(x, z) > -1.4 || hash(k, 33) < 0.16 || layout.obstacles.some((o) => Math.hypot(o.center.x - x, o.center.z - z) < 1.7)) continue;
      const m = at(x, height(x, z), z, FACE_ON + (hash(k, 34) - 0.5) * 0.2), grey = rock(k * 3), lean = Math.atan2(height(x, z + 0.8) - height(x, z - 0.8), 1.6);
      standing(shop, wood, k % 3 ? arched(0.82, 0.4) : [[-0.4, 0], [0.4, 0], [0.4, 0.3], [0, 0.41], [-0.4, 0.3]], 0.2, grey, by(m, 0, -0.04, -0.85, 0, 0, (hash(k, 35) - 0.5) * 0.14), { scorch: 0.04, back: true });
      shop.put(wood, eased(0.92, 0.26, 1.6, 0.05), at(0, -0.17, 0, 0, 1, 1, 1, lean).multiply(m), { tint: rock(k * 3 + 1) });
      if (k % 6 === 2) candles(shop, satin, lit, x + 0.62, height(x + 0.62, z - 0.6), z - 0.6, 1, k);
    }

    // ---- lanterns on the glade's firs
    for (const [k, { x, z }] of lit4.entries()) {
      const y = height(x, z) + (z < -41 ? 1.75 : 2.15), I = Matrix.Identity(), l = Math.hypot(x, z), o = 1.9 / l;
      strut(shop, wood, I, [-x, y + 0.62, z], [-(x + x * o), y + 0.5, z + z * o], 0.09, BROWN);
      shop.put(lit, turn(new Profile([[0, 0.15], [0.36, 0.18]]), 6, 1), at(x, y, z, k));
      for (const [v, q] of [[-0.07, 0.21], [0.35, 0.24]] as const) shop.put(wood, turn(new Profile([[0, q], [0.07, q]]), 6, 1), at(x, y + v, z, k), { tint: BURNT });
      shop.put(wood, turn(new Profile([[0, 0.23], [0.2, 0.03]]), 6, 1), at(x, y + 0.42, z, k), { tint: BURNT });
    }

    // ---- the wood beyond, where no one walks, and the peaks over it
    const grey = stain(0.55, 0.57, 0.63), peaks = [[-50, 60, 10.5, 18, 1], [-37, 64, 8, 12.5, 2], [-63, 57, 7.5, 11, 3], [46, 60, 11, 19, 4], [59, 57, 8, 12.5, 5], [33, 64, 7.5, 12, 6], [6, 66, 9, 12.5, 7], [-14, 66, 7.5, 10.5, 8]] as const;
    for (const [x, z, r, h, seed] of peaks) peak(shop, wood, x, Math.max(LEVEL.sea, foot(x, z, r * 0.6)), z, r, h, grey, seed);
    for (let j = -16; j <= 19; j++) for (let i = -23; i <= 23; i++) {
      const s = 5000 + j * 50 + i, x = i * 3.8 + (hash(s, 1) - 0.5) * 2.4, z = j * 3.8 + (hash(s, 2) - 0.5) * 2.4, l = Math.hypot(x, z);
      if ((Math.abs(x) < 78.4 && Math.abs(z) < 43) || l < 54.5 || noise(x * 0.07, z * 0.07, 1581) < 0.3 || lie.mead.read(x, z) < 1 || lie.road.read(x, z) > -1.7 || peaks.some(([a, b, r]) => Math.hypot(x - a, z - b) < r * 0.92)) continue;
      const small = z < -36 ? 0.56 : 1, a = hash(s, 41), c = hash(s, 43);
      firTree(shop, satin, x, height(x, z), z, (5.4 + a * 3.4) * small, c < 0.07 ? LARCH : between(PINE, PINE_PALE, (c - 0.07) * 1.05), s, 0.3);
    }
    for (let k = 0; k < 19; k++) { const a = (k / 19) * Math.PI * 2 + 0.16 * hash(k, 63), r = RING.r + 0.3 * (hash(k, 64) - 0.5), x = RING.x + Math.cos(a) * r, z = RING.z + Math.sin(a) * r; toadstools(shop, satin, x, height(x, z), z, 1 + (k % 3 === 0 ? 1 : 0), CAPS, k + 80); }
    // heather in cushions, ferns and toadstools on the wood's floor, none of it knee high; stones along the shore
    for (const { k, x, z, thick } of growing) {
      if (thick > 0.6) for (let j = 0; j < 9; j++) { const a = j * 2.4 + k, q = 0.62 * j ** 0.62, r = (0.78 - 0.055 * j) * (0.8 + 0.4 * hash(k + j, 55)), u = x + Math.cos(a) * q * 1.3, v = z + Math.sin(a) * q; shop.put(satin, orb(8), at(u, height(u, v) - 0.05, v, 0, r, 0.18 + 0.2 * r, r), { tint: tone(HEATHER[(k + (j % 4 > 2 ? 1 : 0)) % 3], k + j, 0.2) }); }
      else if (k % 6 === 0) toadstools(shop, satin, x, height(x, z), z, 5, CAPS, k);
      else if (thick > 0.4 || k % 3 === 0) fern(shop, satin, x, height(x, z), z, 0.9 + 0.5 * hash(k, 53), FERN, k);
    }
    for (const [k, [x, z]] of ([[-60, 46], [62, 46], [-79, -34], [80, -30], [-46, -52], [50, -53]] as Pt[]).entries()) if (lie.shore.read(x, z) > 1) oldStones(shop, wood, x, foot(x, z, 1.4), z, 1.8 + hash(k, 61), 300 + k);
    // deer come out to graze where the wood ends, off the field
    for (const [x, z, a, stag] of [[-53.6, 45.2, 0.35, true], [-66.4, 44.4, 2.5, false], [55.5, 45, 2.9, false]] as const) deer(shop, satin, at(x, foot(x, z, 0.7), z, a), stain(0.62, 0.4, 0.24), stag);
    log(shop, wood, at(-62, height(-62, -44) + 0.3, -44, 0.7), 4.6, 0.4, 77);

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/legacy";
