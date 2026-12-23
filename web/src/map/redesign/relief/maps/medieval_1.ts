// The gorge in high summer as the campaign's map would have it: two boards of green turf on beds of grey stone with an inlet of the sea between them, and one
// arch of stone over it. The right bank is the bailey of a castle that has mostly gone: its curtain wall in steps, a gate arch standing alone, towers broken
// off, the keep a hollow on its mound behind. The left bank is an oak wood round a glade, its oldest tree held up on props, its second oldest lying where it
// fell. A ramp of planks goes down the inlet to a landing stage and a boat; a church stands over the wood.
// Layout (kept): the colliders and the water of the gorge come from map/tabs/medieval_1.ts, the same list the Turned wood set dresses
// (wood/maps/medieval_1.ts). Only the ground's height is this look's own (relief/land/medieval_1.ts).
// What the check still notes: the eight far ridges lie off the table, where no one gets to; the 3 m2 of water drawn as dry ground are the rail of the banks on
// the very line the old water ends at, less than 10 cm in; what men walk through on the zones is small crowns and bushes at the wood's edge and the four end
// posts of the bridge.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { BROWN, HONEY, RIGHT, by, cask, door, pitched, standing, strut, tone } from "../joinery";
import { noise } from "../lay";
import { BRIDGE, GRID, LEVEL, ROADS, deckAt, inland, land, lip } from "../land/medieval_1";
import { PALE, archedLight, courses, slit, stones } from "../masonry";
import { archRing, brokenTower, ivy, remains, rubble, stoneBridge } from "../ruins";
import { BARK, BURNT, ballTree, boardRock, sawnBoard, sawnRound } from "../scenery";
import { eased, heap } from "../storeys";
import { GRAIN, SPAN, cut, finishSet, fleet, footing, landGrain, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.93, 0.8), lampPower: 1.32, fill: rgb(0.88, 0.95, 1.1), fillPower: 0.66, sun: { up: 40, turn: 148 } };
const STONE = { stain: stain(0.86, 0.8, 0.67), cut: cut(-0.3, 1.2, [0, 0], 70) }, ROAD = { stain: stain(0.93, 0.78, 0.54), cut: cut(0.25, 1.2, [0, 0], 80) }, FLAGS = { stain: stain(0.8, 0.75, 0.66), cut: cut(0.04, 1.4, [20, 37], 60) };
/** The beds of stone under each bank, from the sea up; what the castle was built of, and the bridge's setts */
const bed = (k: number) => tone([stain(0.68, 0.63, 0.56), stain(0.8, 0.74, 0.63), stain(0.6, 0.56, 0.51), stain(0.86, 0.79, 0.67)][k % 4], k, 0.16);
const RUIN = stones(stain(0.68, 0.63, 0.55), stain(0.92, 0.86, 0.75)), SETT = stones(stain(0.72, 0.65, 0.54), stain(0.9, 0.82, 0.68));

const CLAY = stain(0.86, 0.47, 0.27), GOLD = stain(0.97, 0.76, 0.3), STRAW = stain(0.95, 0.8, 0.4), SLATE = stain(0.4, 0.55, 0.53), WARM = stain(0.78, 0.56, 0.36);
const LIME = stain(0.66, 0.8, 0.34), LEAF = stain(0.42, 0.67, 0.29), DEEP = stain(0.22, 0.48, 0.24);
/** Its crown hangs no lower than this over ground men are set down on, m: over their heads (a crown any lower hides who stands under it) */
const CROWN = 2.15;
/** The oldest oak, the stump of another, the tower's stump at the back of the bailey and the foot of one at its front */
const KING: Pt = [-40, 30], STUMP: Pt = [-35, -25], TOWER: Pt = [35, 25], BASE: Pt = [40, -30], TURRET: Pt = [12.6, 18], PIER: Pt = [31.8, 32];

// ---- trees ----------------------------------------------------------------------------------------------------------------------

/** What every crown is made of */
const BALL = ballGeo(1, 14), SIDE = turn(new Profile([[-1, 0], [0, 1], [1, 0]]), 12, 3), BIG = ballGeo(1, 20);

/** An old trunk that spreads into the ground in buttresses, `r` m across the half at the knee and `h` m high */
function bole(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, seed: number): void {
  const n = 30, c: number[] = [], rows = [[-0.3, 1.42], [0.12, 1.2], [0.5, 1], [1.05, 0.82], [2, 0.68], [h * 0.75, 0.6], [h, 0.66]].filter(([y]) => y <= h).map(([y, q]) => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2, deep = Math.max(0.25, 1.15 - y / 2.6), rib = 0.2 * Math.cos(a * 5 + seed) + 0.09 * Math.cos(a * 11 + seed * 2), R = r * q * (1 + rib * deep), t = 0.86 + rib * 1.3;
    c.push(t, t, t, 1);
    return new Vector3(Math.sin(a) * R, y, Math.cos(a) * R);
  }));
  const g = facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
  g.c = c;
  shop.put(wood, g, m, { tint: BARK });
}

/** An oak: a short trunk and a head of five balls, no two of one green, `r` m across the half and `bare` m clear of the ground */
function oak(shop: ReliefShop, wood: Paint, satin: Paint, x: number, y: number, z: number, r: number, bare: number, seed: number): void {
  shop.put(wood, turn(new Profile([[-0.2, r * 0.2], [0.5, r * 0.145], [bare + r * 0.7, r * 0.12]]), 9, 1), at(x, y, z), { tint: BARK });
  const own = hash(seed, 6);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.57 + hash(seed, 1) * 6, q = k ? r * (0.5 + 0.12 * hash(seed + k, 2)) : r * 0.74, out = k ? r * 0.55 : 0, up = k ? bare + q * 0.92 + r * 0.34 * hash(seed + k, 3) : bare + r * 1.12;
    shop.put(satin, k ? SIDE : BALL, at(x + Math.sin(a) * out, y + up, z + Math.cos(a) * out, a, q, q * 0.92, q), { tint: tone(between(DEEP, LEAF, 0.25 + 0.75 * own), seed * 3 + k, 0.24) });
  }
}

/** The oldest oak of the wood: a trunk as wide as a hut, boughs held up on props, a head of balls over it like a cloud. Says where its props stand to */
function kingOak(shop: ReliefShop, wood: Paint, satin: Paint, x: number, y: number, z: number): void {
  const m = at(x, y, z);
  bole(shop, wood, m, 2.35, 4.6, 3);
  const head: Array<[number, number, number, number]> = [[0, 9.4, 0, 3.5], [-3.6, 7.6, -0.6, 2.7], [3.7, 7.8, 0.4, 2.6], [0.6, 7.4, 3.5, 2.6], [-0.4, 7.2, -3.4, 2.5], [2.4, 9.9, -2, 2.2], [-2.4, 10, 1.8, 2.3], [-5.4, 6.4, 1.6, 1.8], [5.6, 6.7, -1.6, 1.8]];
  head.forEach(([a, b, c, q], k) => {
    if (k && k < 5 || k > 6) shop.put(wood, tube([new Vector3(0, 3.6, 0), new Vector3(a * 0.4, 4.9, c * 0.4), new Vector3(a * 0.9, b - q * 0.45, c * 0.9)], (t) => 0.62 - 0.4 * t, 8, 4), m, { tint: BARK });
    shop.put(satin, BIG, at(a, b, c, k, q, q * 0.88, q).multiply(m), { tint: tone(between(DEEP, LEAF, hash(k, 4)), k + 9, 0.2) });
  });
}

/** The sawn end of a trunk: its rings, `r` m across the half, lying at `y` */
function rings(shop: ReliefShop, wood: Paint, m: Matrix, r: number, y: number, seed: number): void {
  for (let k = 0; k < 7; k++) sawnBoard(shop, wood, sawnRound(r * 0.03 * k, r * 0.02 * k, r * (1 - k / 7.4), 0.05, seed, 24), y + k * 0.008, 0.02, between(stain(0.9, 0.7, 0.42), stain(0.72, 0.47, 0.24), k % 2 ? 0.62 : 0.05 * k), 0.035, undefined, m);
}

/** An oak that fell, along x between `x0` and `x1`: its roots torn out at one end, its boughs broken short, sawn off at the other */
function fallenOak(shop: ReliefShop, wood: Paint, satin: Paint, x0: number, x1: number, y: number, z: number): void {
  const m = at(x0, y + 0.72, z, 0, 1, 1, 1, 0, -90 * DEG), long = x1 - x0, f = new Profile([[0.2, 1.06], [0.9, 0.86], [long * 0.6, 0.74], [long, 0.68]]), g = turn(f, 22, 3);
  g.c = [];
  for (let q = 0; q < g.p.length / 3; q++) { const t = 0.86 + 0.2 * Math.cos(Math.atan2(g.p[q * 3], g.p[q * 3 + 2]) * 9 + Math.sin(g.p[q * 3 + 1] * 1.3)); g.c.push(t, t, t, 1); }
  shop.put(wood, g, m, { tint: BARK });
  rings(shop, wood, m, 0.66, long + 0.01, 5);
  shop.put(wood, turn(new Profile([[-0.28, 0.5], [-0.12, 1], [0.3, 1.02], [0.7, 0.8]]), 13, 1), m, { tint: stain(0.5, 0.33, 0.2) });
  for (let k = 0; k < 13; k++) { const a = (k / 13) * Math.PI * 2 + 0.2, q = 1.15 + 0.3 * hash(k, 52), s = Math.sin(a), c = Math.cos(a); shop.put(wood, tube([new Vector3(s * 0.5, 0.75, c * 0.5), new Vector3(s * 1.02, 0.16, c * 1.02), new Vector3(s * q, -0.35 - 0.4 * hash(k, 53), c * q)], (t) => 0.25 - 0.19 * t, 6, 3), m, { tint: tone(BARK, k, 0.3) }); }
  for (const [v, a, l] of [[3.1, 200, 1.5], [4.7, 330, 1.1], [5.9, 215, 1.2]]) { const s = Math.sin(a * DEG), c = Math.cos(a * DEG); shop.put(wood, tube([new Vector3(s * 0.4, v, c * 0.4), new Vector3(s * (0.5 + l), v + l * 0.6, c * (0.5 + l))], (t) => 0.26 - 0.1 * t, 7), m, { tint: BARK }); }
  for (let k = 0; k < 6; k++) shop.put(satin, ballGeo(0.2 + 0.12 * hash(k, 54), 8), at(x0 + 1.5 + k * 0.95, y + 1.4 - 0.05 * k, z - 0.35 + 0.5 * hash(k, 55), 0, 1, 0.5, 1), { tint: tone(LEAF, k, 0.3) });
}

/** A bush of a few balls, its foot on the ground */
function bush(shop: ReliefShop, satin: Paint, x: number, z: number, r: number, foot: (x: number, z: number) => number, seed: number): void {
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + seed, q = k ? r * (0.48 + 0.14 * hash(seed + k, 2)) : r * 0.78, px = x + (k ? Math.sin(a) * r * 0.56 : 0), pz = z + (k ? Math.cos(a) * r * 0.56 : 0); shop.put(satin, BALL, at(px, foot(px, pz) + q * 0.62, pz, a, q, q * 0.9, q), { tint: tone(between(DEEP, LEAF, 0.3 + 0.5 * hash(seed, 4)), seed + k, 0.24) }); }
}

// ---- what men left -----------------------------------------------------------------------------------------------------------------

/** A stack of hay, bound twice (medieval_2's) */
function haystack(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number): void {
  const f = new Profile([[-0.1, r * 0.86], [r * 0.5, r], [r * 1.2, r * 0.8], [r * 1.9, 0]]), m = at(x, y, z, 0.4);
  shop.put(wood, turn(f, 20, 3), m, { tint: STRAW });
  for (const t of [0.42, 0.92]) shop.put(wood, turn(new Profile([[r * t, f.r(r * t) + 0.04], [r * t + 0.12, f.r(r * t + 0.12) + 0.04]]), 20, 1), m, { tint: CLAY });
  strut(shop, wood, m, [0, r * 1.6, 0], [0, r * 1.9 + 0.7, 0], 0.12, BROWN, 6);
}

/** A cross of stone by the wayside, a ring about its head, on three steps */
function wayCross(shop: ReliefShop, wood: Paint, m: Matrix, seed: number): void {
  for (let k = 0; k < 3; k++) shop.put(wood, eased(1.2 - k * 0.3, 0.3 + (k ? 0 : 0.2), 1.2 - k * 0.3, 0.05), at(0, k * 0.28 - (k ? 0 : 0.2), 0).multiply(m), { tint: RUIN(seed + k) });
  shop.put(wood, eased(0.32, 2.5, 0.28, 0.05), at(0, 0.8, 0).multiply(m), { tint: PALE });
  shop.put(wood, eased(1.15, 0.3, 0.28, 0.05), at(0, 2.45, 0).multiply(m), { tint: PALE });
  shop.put(wood, tube(Array.from({ length: 21 }, (_, k) => new Vector3(Math.sin(k * 18 * DEG) * 0.4, 2.6 + Math.cos(k * 18 * DEG) * 0.4, 0)), () => 0.08, 7), m, { tint: RUIN(seed + 4) });
}

/** A lantern on a post in a block of stone, to bring a boat in by */
function beacon(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, seed: number): void {
  shop.put(wood, turn(new Profile([[-0.3, 0.56], [0.5, 0.5], [0.62, 0.4]]), 12, 1), m, { tint: RUIN(seed) });
  strut(shop, wood, m, [0, 0.4, 0], [0, 3.3, 0], 0.2, BROWN);
  strut(shop, wood, m, [0, 3.1, 0], [-0.72, 3.1, 0], 0.14, BROWN);
  const f = by(m, -0.62, 2.35, 0);
  shop.put(lit, box(0.3, 0.42, 0.3), f);
  for (const v of [-0.06, 0.42]) shop.put(wood, box(0.42, 0.08, 0.42), by(f, 0, v, 0), { tint: BURNT });
  shop.put(wood, turn(new Profile([[0.5, 0.27], [0.74, 0]]), 4, 1), at(0, 0, 0, 45 * DEG).multiply(f), { tint: BURNT });
}

/** A rowing boat, `long` m from stem to stern along the frame's z, its oars shipped */
function rowboat(shop: ReliefShop, wood: Paint, m: Matrix, long: number, colour: Color3): void {
  const n = 14, half = long / 2, beam = (t: number) => long * 0.19 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.3)), rim = (t: number) => 0.46 + 0.24 * t * t;
  const skin = (q: number, low: number) => Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 - 1, b = beam(t) * q, y = rim(t); return [[-1, y], [-0.86, y * 0.45 + low * 0.5], [-0.42, low + 0.02], [0, low], [0.42, low + 0.02], [0.86, y * 0.45 + low * 0.5], [1, y]].map(([a, v]) => new Vector3(a * b, v, t * half * (q < 1 ? 0.96 : 1))); });
  shop.put(wood, facing(grid(skin(1, -0.14), false), (x, y) => [x, y - 0.5, 0]), m, { tint: colour });
  shop.put(wood, facing(grid(skin(0.88, 0.02), false), (x, _y) => [-x * 0.4, 1, 0]), m, { tint: HONEY });
  for (const s of [-1, 1]) shop.put(wood, tube(Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 - 1; return new Vector3(s * beam(t) * 0.96, rim(t) + 0.01, t * half * 0.99); }), () => 0.055, 6), m, { tint: BROWN });
  for (const t of [-0.5, 0.02, 0.55]) shop.put(wood, box(beam(t) * 1.8, 0.07, 0.3), at(0, 0.3, t * half).multiply(m), { tint: tone(HONEY, t * 9 + 7, 0.3) });
  for (const s of [-1, 1]) { strut(shop, wood, m, [s * 0.2, 0.42, -half * 0.55], [s * 0.34, 0.5, half * 0.62], 0.07, HONEY, 6); shop.put(wood, box(0.2, 0.04, 0.6), at(-s * 0.36, 0.49, half * 0.68, -s * 0.09).multiply(m), { tint: HONEY }); }
}

/** The landing: a head of planks at the gorge's lip, a ramp down along the rock, a stage on piles in the water with a boat beside it. In the drowning water, so not to be pointed at */
function landing(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint): void {
  const m = at(0, 0, 0), head = [-4.25, -0.2, -19.4], end = [-3.25, -2.72, -11], sea = LEVEL.sea - 1, rod = (a: number[], b: number[], t: number, c: Color3) => strut(shop, wood, m, [-a[0], a[1], a[2]], [-b[0], b[1], b[2]], t, c), wide = 1.1;
  const deck = (x0: number, x1: number, y: number, z0: number, z1: number, seed: number): void => { for (let k = 0, n = Math.round((z1 - z0) / 0.4); k < n; k++) shop.put(wood, box(x1 - x0 + 0.12 * hash(seed + k, 61), 0.11, (z1 - z0) / n - 0.04), at((x0 + x1) / 2, y - 0.11, z0 + ((k + 0.5) * (z1 - z0)) / n), { tint: tone(HONEY, seed + k, 0.34) }); };
  deck(-5.75, -3.05, head[1], -22, head[2], 11);
  deck(-4.4, -1.5, end[1], end[2], -5.2, 41);
  const run = Math.hypot(end[0] - head[0], end[2] - head[2]), way = Math.atan2(end[0] - head[0], end[2] - head[2]), fall = Math.atan2(head[1] - end[1], run), slope = at(0, 0, 0, 0, 1, 1, 1, fall).multiply(at(head[0], head[1], head[2], way)), long = Math.hypot(run, head[1] - end[1]), n = Math.round(long / 0.4);
  for (let k = 0; k < n; k++) shop.put(wood, box(wide * 2 + 0.1 * hash(k, 62), 0.1, long / n - 0.04), at(0, -0.1, ((k + 0.5) * long) / n).multiply(slope), { tint: tone(HONEY, k + 70, 0.34) });
  for (const s of [-1, 1]) strut(shop, wood, slope, [s * (wide - 0.15), -0.2, 0], [s * (wide - 0.15), -0.2, long], 0.18, BROWN);
  // the piles under the ramp's outer side with a rail along them, and the stage's own
  const side = (t: number): number[] => [head[0] + (end[0] - head[0]) * t + wide * Math.cos(way), head[1] + (end[1] - head[1]) * t, head[2] + (end[2] - head[2]) * t - wide * Math.sin(way)];
  for (let k = 0; k <= 4; k++) { const [x, y, z] = side(k / 4); rod([x, sea, z], [x, y + 0.95, z], 0.2, BROWN); if (k) { const p = side((k - 1) / 4); rod([p[0], p[1] + 0.86, p[2]], [x, y + 0.86, z], 0.1, HONEY); rod([p[0], p[1] + 0.45, p[2]], [x, y + 0.45, z], 0.08, HONEY); } }
  rod([-3.1, sea, -21.9], [-3.1, 0.75, -21.9], 0.2, BROWN);
  for (const [x, z] of [[-1.6, -10.8], [-1.6, -8], [-1.6, -5.3], [-4.2, -5.3]]) { strut(shop, wood, m, [-x, sea, z], [-x, end[1] + 0.6, z], 0.3, tone(BROWN, z + 30), 9); shop.put(wood, ballGeo(0.17, 9), at(x, end[1] + 0.62, z, 0, 1, 0.6, 1), { tint: BARK }); }
  cask(shop, wood, at(-3.7, end[1], -6.2), 0.36, 0.86, tone(WARM, 3)); cask(shop, wood, at(-3, end[1], -5.8, 1), 0.33, 0.8, tone(WARM, 8));
  shop.put(wood, eased(0.8, 0.6, 0.7, 0.04), at(-3.8, end[1], -7.4, 0.2), { tint: tone(HONEY, 6) });
  beacon(shop, wood, lit, at(-2.1, end[1] - 0.4, -5.7, -0.6, 0.8), 77);
  rowboat(shop, satin, at(-0.35, LEVEL.sea - 0.02, -9.2, 0.1), 3.9, stain(0.36, 0.6, 0.56));
  rod([-1.6, end[1] + 0.4, -8], [-0.7, LEVEL.sea + 0.5, -7.6], 0.05, STRAW);
}

/** The church over the wood: a nave of pale stone under tiles, its tower under a spire of slate */
function church(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix): void {
  const w = 8.6, d = 5, h = 3.5, rise = 3.1, s = 3.5, up = 8.2, tm = by(m, -w / 2 - s / 2 + 0.1, 0, 0.2), rock = stones(stain(0.82, 0.77, 0.68), stain(0.97, 0.93, 0.84));
  courses(shop, wood, at(0, -0.6, 0).multiply(m), w, h + 0.6, d, 301, undefined, rock);
  pitched(shop, wood, at(0, h, 0, RIGHT).multiply(m), d, w, rise, 0.36, CLAY, 302, 6);
  for (const e of [-1, 1]) standing(shop, wood, [[-d / 2, 0], [d / 2, 0], [0, rise]], 0.3, rock(3), by(at(0, 0, 0, e * RIGHT).multiply(m), 0, h, w / 2 + 0.02));
  for (const u of [-2.5, 0.1, 2.7]) { archedLight(shop, wood, lit, m, u, 0.95, d / 2, 0.78, 1.8); shop.put(wood, eased(0.5, h - 0.5, 0.6, 0.05), by(m, u + 1.3, -0.2, d / 2 + 0.2), { tint: rock(u + 9) }); }
  courses(shop, wood, at(0, -0.6, 0).multiply(tm), s, up + 0.6, s, 303, undefined, rock);
  door(shop, wood, tm, 0, 0, s / 2 + 0.04, 1.15, 2, BROWN, PALE);
  for (let k = 0; k < 4; k++) {
    const f = at(0, 0, 0, k * RIGHT).multiply(tm);
    archedLight(shop, wood, lit, f, 0, up - 2.7, s / 2, 0.72, 1.7);
    slit(shop, wood, f, 0, up - 5, s / 2 + 0.02);
    shop.put(wood, eased(s + 0.5, 0.26, 0.5, 0.05), by(f, 0, up - 0.02, s / 2 + 0.05), { tint: rock(k + 20) });
    for (const u of [-1.5, 0, 1.5]) shop.put(wood, eased(0.74, 0.7, 0.46, 0.05), by(f, u, up + 0.24, s / 2 + 0.05), { tint: rock(k * 3 + u + 30) });
  }
  const spire = 6.6, rows = 8, wide = (t: number) => 1.62 * (1 - t) + 0.05;
  for (let k = 0; k < rows; k++) shop.put(wood, turn(new Profile([[up + 0.2 + (spire * k) / rows, wide(k / rows) + 0.09], [up + 0.2 + (spire * (k + 1)) / rows, wide((k + 1) / rows) + 0.02]]), 8, 1), at(0, 0, 0, 22.5 * DEG).multiply(tm), { tint: tone(SLATE, k + 3, 0.26) });
  shop.put(wood, ballGeo(0.2, 10), at(0, up + spire + 0.35, 0).multiply(tm), { tint: GOLD });
}

/** The keep, what there is of it: two walls and a half about a hollow, the gate's arch still up, a round tower at its back corner, all grown over */
function keep(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, ground: (x: number, z: number) => number, x: number, z: number): void {
  const w = 12.4, d = 10.5, step = (run: Pt[]) => (u: number): number => { for (const [a, h] of run) if (u < a) return h; return run[run.length - 1][1]; };
  const back = step([[-5, 10.8], [-3.2, 9.6], [-1.2, 11.6], [0.8, 10], [2.2, 7.4], [3.8, 6.2], [9, 8.2]]), left = step([[-3.6, 3.6], [-1.6, 5.8], [0.6, 7.6], [2.4, 9.4], [9, 10.8]]), front = step([[-4.4, 4.4], [-2.9, 3.4], [-1.9, 5.6], [1.9, 7.2], [3.3, 5], [4.4, 2.6], [9, 1.4]]);
  const rear = by(m, 0, 0, -d / 2), west = at(0, 0, 0, RIGHT).multiply(by(m, -w / 2 + 0.6, 0, 0)), fore = by(m, 0, 0, d / 2);
  remains(shop, wood, at(0, -0.5, 0).multiply(rear), w, 1.3, (u) => back(u) + 0.5, 401, { rock: RUIN, gaps: [{ u: -2.6, w: 1.5, sill: 5.6, spring: 7.4, ring: 0.4 }, { u: 1.4, w: 1.5, sill: 5.6, spring: 7.4, ring: 0.4 }] });
  remains(shop, wood, at(0, -0.5, 0).multiply(west), d, 1.3, (u) => left(-u) + 0.5, 402, { rock: RUIN, gaps: [{ u: 1.6, w: 1.4, sill: 4.4, spring: 6, ring: 0.4 }] });
  remains(shop, wood, at(0, -0.5, 0).multiply(fore), w, 1.4, (u) => front(u) + 0.5, 403, { rock: RUIN, gaps: [{ u: 0, w: 3.6, sill: -1, spring: 3.3, ring: 0.62 }] });
  archRing(shop, wood, by(fore, 0, 2.8, 0), 1.8, 0.62, 1.75, 404, { rock: RUIN });
  for (const [f, u, v, r] of [[rear, -2.6, 6.9, 0.75], [rear, 1.4, 6.9, 0.75], [west, 1.6, 5.5, 0.7]] as const) archRing(shop, wood, by(f, u, v, 0), r, 0.42, 1.5, 405, { rock: RUIN });
  brokenTower(shop, wood, by(m, w / 2 - 0.2, -0.5, -d / 2 + 0.6), 2.5, (a) => 8.6 + 1.9 * Math.cos(a - 2.6) + 0.9 * Math.cos(a * 3), 406, { rock: RUIN });
  ballTree(shop, satin, x - 1.6, ground(x - 1.6, z + 1.4), z + 1.4, 1.9, 2.2, LIME, 413);
  // the ends of the floors' beams, still in the wall
  for (let k = 0; k < 7; k++) strut(shop, wood, rear, [-4.6 + k * 1.3, 4.6, 0.5], [-4.6 + k * 1.3, 4.6, 1.3 + 0.9 * hash(k, 57)], 0.3, tone(BROWN, k, 0.3));
  ivy(shop, satin, fore, -4.6, 3.4, 4, 0.74, 407, (u, v) => v < front(u) - 0.1); ivy(shop, satin, fore, 3.4, 2.4, 3, 0.74, 408, (u, v) => v < front(u) - 0.1); ivy(shop, satin, rear, 4, 4, 6, 0.7, 409, (u, v) => v < back(u) - 0.1); ivy(shop, satin, rear, -4.8, 2.6, 8, 0.7, 410, (u, v) => v < back(u) - 0.1);
  rubble(shop, wood, x + 1.5, z + 0.5, 3.4, 26, 411, ground, RUIN, 1.15); rubble(shop, wood, x + 5.2, z - 5.4, 2, 12, 412, ground, RUIN);
}

// ---- the set -----------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "m1rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and blocks show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }
    const hills = (x: number, z: number) => lie.hills.read(x, z), trod = (x: number, z: number) => hills(x, z) - LEVEL.road, { low: foot } = footing(shop, wood, height), stood = (x: number, z: number) => foot(x, z);

    // ---- the bare stone and the roads: veneers under one printed sheet, on beds of stone that drop to the sea and into the gorge
    const roads = lie.road.over(0), yard = lie.yard.over(-0.15), hole = (l: Pt[]) => l.slice().reverse(), sheet = new Sheet(scene, "m1rel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet;
    sheet.grain([...lie.coast, ...roads.map(hole), ...yard.map(hole)], print, STONE.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(roads, print, ROAD.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.grain(yard, print, FLAGS.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [11, 47]);
    // the ruts of carts along the roads, and the joints of the yard's flags
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = "rgba(128,86,46,0.22)"; ctx.lineWidth = 0.24;
    for (const run of ROADS) for (const s of [-0.72, 0.72]) {
      ctx.beginPath();
      run.forEach(([x, z], k) => { const [a, b] = run[Math.max(0, k - 1)], [c, e] = run[Math.min(run.length - 1, k + 1)], l = Math.hypot(c - a, e - b) || 1; ctx[k ? "lineTo" : "moveTo"](x - ((e - b) / l) * s, z + ((c - a) / l) * s); });
      ctx.stroke();
    }
    ctx.beginPath();
    for (const l of yard) { l.forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
    ctx.clip();
    ctx.strokeStyle = "rgba(70,56,44,0.5)"; ctx.lineWidth = 0.14;
    ctx.beginPath();
    for (let k = 0; k < 16; k++) { const z = 26 + k * 1.3; ctx.moveTo(8, z); ctx.lineTo(40, z); for (let x = 8 + 2 * hash(k, 91), j = 0; x < 40; j++, x += 1.3 + 1.2 * hash(k * 40 + j, 92)) { ctx.moveTo(x, z); ctx.lineTo(x, z + 1.3); } }
    ctx.stroke();
    ctx.restore();
    sheet.burn(lie.coast, 0.34);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    for (const l of lie.coast) { shop.veneer(ground, l, LEVEL.stone, STONE.cut, under(STONE.stain, GRAIN.light)); shop.edge(ground, l, LEVEL.stone + 0.008, 0.42, STONE.cut, under(STONE.stain, GRAIN.light)); }
    heap(shop, wood, lie.coast, LEVEL.stone, LEVEL.sea - 0.4, { colour: bed, bed: 0.6, proud: 0.14, seed: 11 });
    shop.drape(ground, lie.road.surface(0, trod), ROAD.cut, under(ROAD.stain, GRAIN.light));
    for (const l of roads) shop.put(wood, sawn(l, trod, LEVEL.stone - 0.1), undefined, { tint: between(BURNT, ROAD.stain, 0.4) });
    shop.drape(ground, lie.yard.surface(-0.15, (x, z) => trod(x, z) + 0.015), FLAGS.cut, under(FLAGS.stain, GRAIN.light));

    // ---- the turf, in pieces between the roads: thick boards with the Turned wood sets' own lawn on them
    const lawn = shop.paint("lawn", rgb(0.47, 0.7, 0.28), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), top: Geo = lie.turf.surface(0.3, hills);
    // (the crests a little sunnier and the hollows a little deeper than the lamp alone makes them)
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, top.p[q] / 3)); top.c.push(0.9 + 0.26 * t, 0.94 + 0.14 * t, 1 - 0.12 * t, 1); }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.stone - 0.1);

    // ---- the sea and what sails there, the table, green downs behind
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.97, 0.94, 0.84], [0.8, 0.92, 0.92], [0.59, 0.82, 0.93], [0.42, 0.7, 0.89], [0.3, 0.58, 0.82]], cloud: [1, 0.99, 0.95], clouds: 9,
      hills: [{ up: 6, rough: 6.4, colour: [0.6, 0.76, 0.8] }, { up: 5, rough: 5, colour: [0.5, 0.73, 0.5] }, { up: 2.6, rough: 5.6, colour: [0.5, 0.71, 0.32], trees: true }],
      sea: [{ up: 2.4, colour: [0.5, 0.8, 0.84] }, { up: 0.8, colour: [0.3, 0.66, 0.76] }, { up: -1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, 84, 22, 8, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[2, 62, 0.2, 7.5, 1.3, stain(0.98, 0.86, 0.56)], [-84, 38, 0.2, 9, 0.5, stain(0.99, 0.96, 0.88)], [84, -36, 0.3, 8, 2.6, stain(0.9, 0.72, 0.42)]]);

    // ---- over the gorge and down into it
    stoneBridge(shop, wood, 0, BRIDGE.z, { half: BRIDGE.half, wide: BRIDGE.wide, deck: deckAt, foot: LEVEL.sea, arch: 3.95, thick: 0.62, wall: 4.75, seed: 21, rock: RUIN, sett: SETT });
    landing(shop, wood, satin, lit);

    // ---- a thing on every collider: the bailey on the right
    const near = (x: number, z: number, [a, b]: Pt, d = 0.6) => Math.hypot(a - x, b - z) < d, steps = (run: Pt[]) => (u: number): number => { for (const [a, h] of run) if (u < a) return h; return run[run.length - 1][1]; };
    /** A wall along z, from `z0` to `z1`: how high it still stands up to each place along it, m from its near end */
    const curtain = (x: number, z0: number, z1: number, run: Pt[], seed: number, vines: Array<[number, number, number, 1 | -1]>): void => {
      const half = (z1 - z0) / 2, zc = z0 + half, tall = steps(run), y = Math.min(...[-1, -0.5, 0, 0.5, 1].map((t) => foot(x, zc + t * half, 0.8))), m = at(x, y - 0.1, zc, RIGHT);
      remains(shop, wood, m, half * 2, 1.36, (u) => tall(u + half) + 0.1, seed, { rock: RUIN });
      for (const [w0, w, h, s] of vines) { const f = s > 0 ? m : at(0, 0, 0, Math.PI).multiply(m); ivy(shop, satin, f, s * (w0 - half), w, h, 0.72, seed + w0, (u, v) => Math.abs(u) < half && v < tall(s * u + half) - 0.05); }
    };
    curtain(12, -30.5, -15.5, [[1.6, 1.3], [4.4, 2], [6, 1.3], [8.4, 2.6], [11, 1.9], [12.8, 1.3], [15, 0.9]], 501, [[3.4, 2.4, 1.8, -1], [9, 3, 2.4, 1]]);
    curtain(10.5, 12.5, 30.5, [[1.4, 1.2], [3, 2.6], [6.6, 4], [8.4, 3.2], [10.6, 2.6], [12.4, 4], [15.2, 5.4], [18, 6.6]], 502, [[8, 4, 3, -1], [15.4, 3.4, 5.6, -1], [15, 3, 5, 1]]);
    curtain(24, 29.5, 41.5, [[2.4, 6.3], [4.2, 4.9], [6.4, 3.4], [8.4, 3], [10, 4.4], [12, 6.2]], 503, [[6, 3.4, 3, 1], [10.6, 2.6, 5, -1]]);
    const own = (x: number, z: number, r: number): number => foot(x, z, r) - 0.1;
    brokenTower(shop, wood, at(TURRET[0], own(...TURRET, 1), TURRET[1]), 1.16, (a) => 5.6 + 1.3 * Math.cos(a + 0.6) + 0.5 * Math.cos(a * 3), 511, { rock: RUIN, deep: 0.5 });
    brokenTower(shop, wood, at(15.4, own(15.4, -27.7, 1), -27.7), 1.16, (a) => 1.7 + 0.5 * Math.cos(a - 0.5), 512, { rock: RUIN, deep: 0.5 });
    brokenTower(shop, wood, at(TOWER[0], own(...TOWER, 1.8), TOWER[1]), 1.96, (a) => 8.6 + 2.3 * Math.cos(a - 0.9) + 0.7 * Math.cos(a * 3 + 1), 513, { rock: RUIN });
    brokenTower(shop, wood, at(BASE[0], own(...BASE, 2.2), BASE[1]), 2.45, (a) => 1.35 + 0.45 * Math.cos(a - 0.3) + 0.2 * Math.cos(a * 4), 514, { rock: RUIN, deep: 0.8 });
    // the gate between the wall's near end and a turret: its arch springs over everyone's head, and some of the wall over it still stands
    const py = own(...PIER, 1), spring = 3.4, reach = Math.hypot(PIER[0] - 24, PIER[1] - 30.7) / 2 - 0.75, gate = at((24 + PIER[0]) / 2, py, (30.7 + PIER[1]) / 2, -Math.atan2(PIER[1] - 30.7, PIER[0] - 24));
    brokenTower(shop, wood, at(PIER[0], py, PIER[1]), 1.16, (a) => 8.9 + 1.2 * Math.cos(a - 0.8) + 0.5 * Math.cos(a * 3), 515, { rock: RUIN, deep: 0.5 });
    remains(shop, wood, gate, reach * 2 + 0.9, 1.15, steps([[-2.6, 8.4], [-1.2, 9.1], [0.4, 8.4], [1.6, 7.7], [2.7, 6.6], [9, 6]]), 516, { rock: RUIN, gaps: [{ u: 0, w: reach * 2, sill: -1, spring, ring: 0.7 }] });
    archRing(shop, wood, at(0, spring, 0).multiply(gate), reach - 0.04, 0.7, 1.4, 517, { rock: RUIN });
    ivy(shop, satin, at(PIER[0], py, PIER[1], Math.PI + 0.3), 0, 1.7, 5.4, 1.12, 518);
    keep(shop, wood, satin, at(31, foot(31, 49.5, 4), 49.5, Math.PI + 0.15), stood, 31, 49.5);
    // blocks sunk in the turf by the walls they fell from, no higher than a man's shin: he steps over them
    for (const [x0, z0, z1, n] of [[12, -30, -15, 8], [10.5, 12, 29, 9], [24, 32, 41, 6], [34, 21, 30, 5]] as const) for (let k = 0; k < n; k++) {
      const q = 5200 + x0 * 40 + k, x = x0 + (hash(q, 1) < 0.5 ? -1 : 1) * (1.5 + 1.3 * hash(q, 2) + (x0 > 30 ? 1.4 : 0)), z = z0 + ((z1 - z0) * (k + hash(q, 3))) / n;
      if (lie.turf.read(x, z) > 0.8) shop.put(wood, eased(0.8 + 0.5 * hash(q, 4), 0.55, 0.6 + 0.2 * hash(q, 5), 0.07), at(x, foot(x, z, 0.5) - 0.3 + 0.08 * hash(q, 9), z, hash(q, 6) * 6, 1, 1, 1, (hash(q, 7) - 0.5) * 0.3, (hash(q, 8) - 0.5) * 0.3), { tint: RUIN(q) });
    }

    // ---- and the wood on the left, with what else there is on either bank
    kingOak(shop, wood, satin, KING[0], foot(...KING, 2), KING[1]);
    const sy = foot(...STUMP, 1.8);
    bole(shop, wood, at(STUMP[0], sy, STUMP[1]), 1.72, 1.3, 7);
    rings(shop, wood, at(STUMP[0], sy, STUMP[1]), 1.36, 1.31, 8);
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (Math.abs(z) > 60) return; // the far ridges stand off the set
      if (o.type === "box") { if (x < 0) fallenOak(shop, wood, satin, x - o.halfX + 0.1, x + o.halfX - 0.1, foot(x, z, 1.4), z); return; }
      const r = o.radius, side = Math.sign(x) || 1, y = foot(x, z, r * 0.8);
      if (r > 1) return;
      // (the old map has small colliders inside great ones: what stands on the great one covers both)
      if (layout.obstacles.some((q) => q.type === "cylinder" && q.radius > r + 0.1 && Math.hypot(q.center.x - x, q.center.z - z) < q.radius)) return;
      if (Math.abs(r - 0.6) < 0.01 && Math.abs(x) < 12) { const u = side * (lip(z) + 1); beacon(shop, wood, lit, at(u, foot(u, z, 0.4), z, side > 0 ? Math.PI : 0), k); return; }
      if (Math.abs(r - 0.6) < 0.01) wayCross(shop, wood, at(x, y, z, Math.PI + side * 0.3), k);
      else if (Math.abs(r - 0.9) < 0.01) { if (x > 0) haystack(shop, wood, x, y, z, r); else bush(shop, satin, x, z, r + 0.1, stood, k); }
      else if (Math.hypot(x - KING[0], z - KING[1]) < 6.4) { const a = (x - KING[0]) * 0.72, c = (z - KING[1]) * 0.72; strut(shop, wood, at(0, 0, 0), [-x, y - 0.2, z], [-(KING[0] + a), foot(...KING, 2) + 5.6, KING[1] + c], 0.34, tone(BROWN, k, 0.3), 7); }
      // (before the broken tower what grows is low, or it would hide it)
      else if (near(x, z, TOWER, 5.4)) bush(shop, satin, x, z, 0.72, stood, k);
      // (nothing tall on the near side: it would stand before the field; and over the ground men are set down on no crown lower than their heads)
      else if (z < -24) ballTree(shop, satin, x, y, z, 0.95 + 0.3 * hash(k, 3), Math.abs(x) < 44 && z > -34.5 ? CROWN : 0.9 + 0.3 * hash(k, 5), between(DEEP, hash(k, 6) < 0.3 ? LIME : LEAF, hash(k, 4)), k);
      else if (noise(x * 0.12, z * 0.12, 1331) < 0.66) oak(shop, wood, satin, x, y, z, 1.35 + 1.05 * hash(k, 3), CROWN + 1.3 * hash(k, 5) ** 2, k);
      else ballTree(shop, satin, x, y, z, 1.2 + 0.7 * hash(k, 3), CROWN + 0.9 * hash(k, 5) ** 2, between(LEAF, LIME, hash(k, 4)), k);
    });

    // ---- and on round the shore, where no one walks
    church(shop, wood, lit, at(-31.5, foot(-31.5, 54, 4), 54, Math.PI - 0.2));
    for (const [x, z, r, h] of [[-15.5, -47.5, 1.6, 1.5], [16.5, -49, 2, 1.7], [19.5, -46.4, 1.2, 1], [-17.5, 57, 2.2, 1.9], [15.6, 60, 1.7, 1.5]] as const) boardRock(shop, wood, x, LEVEL.sea - 0.5, z, r, h, bed(2), bed(3), x + 90);
    const kept: Array<[number, number, number]> = [[-31.5, 54, 8.4], [31, 49.5, 9.8], [25, 44, 3.4], [-23, 45, 2.5]];
    for (let j = -20; j <= 20; j++) for (let i = -21; i <= 21; i++) {
      const s = 9000 + j * 50 + i, x = i * 4.1 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.1 + (hash(s, 2) - 0.5) * 2.6;
      // (off the field and clear of what is built, the roads and every board's edge)
      if (Math.hypot(x / 54, z / 42.5) < 1 || noise(x * 0.075, z * 0.075, 1339) < 0.38 || lie.shore.read(x, z) < 1.7 || Math.abs(lie.mead.read(x, z)) < 0.9 || lie.road.read(x, z) > -1.6 || lie.yard.read(x, z) > -1.2 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      const y = foot(x, z, 0.4), small = z < -30 ? 0.6 : 1, a = hash(s, 41), c = hash(s, 43), b = noise(x * 0.09, z * 0.09, 1333);
      if (b < 0.6) oak(shop, wood, satin, x, y, z, (1.6 + a * 0.8) * small, (1.1 + 0.5 * c) * small, s);
      else ballTree(shop, satin, x, y, z, (1.3 + a * 0.8) * small, (0.5 + 0.6 * c) * small, between(LEAF, LIME, c), s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/medieval_1";
