// The Ancient Sandbox as the campaign's map would have it: a great green island on cliffs of red earth. At its back stands the mountain, a way winding up it to
// a golden shrine and a temple cut into its foot where the road comes to it, between two terraced hills, vines on the one and olives on the other, each with a
// temple on its top. Two roads come down from it along the sides of the field, past white hamlets and old olives and what is left of an older city: columns, a
// gate, the feet of a giant still on their block and his head in the grass. Halfway down the cliffs sheep graze on lower lawns, and boats lie below the gate.
// Layout (kept): every house, hill, column, tree and rock stands on a collider of map/tabs/ancient_sandbox.ts, whose numbers and seeded() sizes are copied below;
// the low walls it drew before its hamlets, which stop no one, are left out. The ground's height is this look's own (relief/land/ancient_sandbox.ts). The two
// strips the armies are set down on ran out past the old rim over nothing: here there is ground under all of both.
// What the check still notes: the eight far ridges lie off the table, where no one gets to; the 3 m2 of things men walk through on the zones are door steps, window
// ledges and the end of a fallen drum, a hand's breadth past their colliders.
import { Vector3, type Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { facing, grid } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, cap, hash, housePaints, rgb, room, turn, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { DOME, LIME, bower, caique, dolphin, house, jetty, jug, mill, sheep, type House } from "../cyclades";
import { GILT, MARBLE, VERDIGRIS, ashlar, brazier, column, cypress, drum, fallen, giantFeet, giantHead, olive, stump, temple, tholos, treeRing, trireme } from "../hellas";
import { HONEY, RIGHT, by, standing, strata, strut, tone, well } from "../joinery";
import { GRID, ISLETS, LEVEL, ROADS, inland, land } from "../land/ancient_sandbox";
import { ease, noise, type Lay } from "../lay";
import { stones } from "../masonry";
import { twine } from "../ruins";
import { BURNT, ballTree, sawnBoard, sawnRound } from "../scenery";
import { boardTop, eased, steps } from "../storeys";
import { GRAIN, RAIL, SIDE, SPAN, cut, finishSet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, bead, between, sawn, stain, under } from "../veneer";

// ---- the old builder's numbers ------------------------------------------------------------------------------------------------------
const seeded = (i: number, seed: number): number => { const raw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return raw - Math.floor(raw); };
/** Its hamlets: where, which way turned, and what each house has here: `back` how far its middle stands behind its collider's */
const HAMLETS: Array<[x: number, z: number, yaw: number, homes: Array<Partial<House> & { back?: number }>]> = [
  [-47, 4, -RIGHT, [{ room: { u: -0.6, out: -0.9, w: 3.4, d: 3.2, h: 2, under: "dome" }, windows: [1, 3] }, { room: { u: 1, out: -1, w: 3.2, d: 3, h: 1.9, under: "vault" }, bower: { u: -1.4, out: 1, w: 2.4, d: 2.4, cloth: true }, windows: [3], pots: 2 }]],
  [47, -8, RIGHT, [{ room: { u: 0.9, out: -0.9, w: 3.2, d: 3, h: 1.9, under: "roof" }, doors: [1], windows: [3], breaks: [[0, -1.15, 1.2]], pots: 3 }, { room: { u: -0.2, out: -0.4, w: 4.4, d: 4, h: 2, under: "drum" }, windows: [1, 3], pots: 2 }]],
  [41, 32, 0.9, [{ d: 3.4, h: 2.7, tall: false, back: -0.9, windows: [1, 3], pots: 1 }]],
  [-26, -42, Math.PI, [{ d: 3.6, back: 1.3, room: { u: 0.5, out: 0.2, w: 3.2, d: 2.4, h: 1.9, under: "roof" }, doors: [2], windows: [0, 1], pots: 2 }, { room: { u: -0.7, out: 0.8, w: 3.4, d: 3.2, h: 2, under: "dome" }, doors: [0], windows: [2, 3], pots: 2 }]],
  [22, -43, Math.PI, [{ room: { u: 1.2, out: 0.8, w: 3.4, d: 3.2, h: 2, under: "vault" }, bower: { u: -1.7, out: -0.6, w: 2.6, d: 2.8 }, doors: [0, 2], windows: [1, 3], pots: 3 }]],
];
/** Its rocks along the front: x, z, how far about, and how far off that middle the upper ledge lies (a fifth is a walled garden here, before the door it lay at) */
const CRAGS: Array<[number, number, number, number, number]> = [[-17.4, -42.45, 2.75, 0.8, -0.5], [-3.02, -43.2, 3.3, -0.9, -0.6], [8.38, -43.13, 3.3, 0.9, -0.6], [27.5, -40.48, 2.25, 0.4, -0.4]];

// ---- this look's --------------------------------------------------------------------------------------------------------------------
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.94, 0.83), lampPower: 1.3, fill: rgb(0.87, 0.95, 1.1), fillPower: 0.66, sun: { up: 42, turn: 148 }, flowers: 2 };
const ROCK = { stain: stain(0.87, 0.7, 0.5), cut: cut(0.2, 1.3, [0, 0], 70) }, ROAD = { stain: stain(0.89, 0.74, 0.56), cut: cut(-0.12, 1.3, [20, 30], 60) };
/** How high the rock of the lower lawns lies, m */
const LOW = LEVEL.low - 0.35;
/** Red earth in beds, a pale one here and there */
const EARTH = [stain(0.76, 0.47, 0.32), stain(0.88, 0.63, 0.44), stain(0.7, 0.42, 0.29), stain(0.94, 0.79, 0.59), stain(0.82, 0.54, 0.37)];
const bed = (k: number): Color3 => tone(EARTH[(k * 2 + (hash(k, 71) < 0.35 ? 1 : 0)) % 5], k, 0.16);
const WORN = stones(stain(0.74, 0.68, 0.57), stain(0.9, 0.84, 0.72)), PINE = stain(0.2, 0.42, 0.25), SAGE = stain(0.5, 0.6, 0.38), LAVENDER = stain(0.6, 0.5, 0.68), GRAPE = stain(0.42, 0.24, 0.42), VINE = stain(0.38, 0.54, 0.25), LEMON = stain(0.96, 0.8, 0.3);
/** The giant who fell: weathered stone, his bronze gone green */
const OLD = { skin: stain(0.86, 0.8, 0.69), cloth: stain(0.76, 0.69, 0.58), gilt: between(VERDIGRIS, MARBLE, 0.3), plume: stain(0.7, 0.72, 0.6) };

interface Shed { shop: ReliefShop; wood: Paint; satin: Paint; lawn: Paint; lit: Paint; /** A level piece of turf, its rail about it, its side down to `low` */ sod: (loops: Pt[][], high: number, low: number) => void }

// ---- the mountain -------------------------------------------------------------------------------------------------------------------

/** Its middle, how far its foot reaches and how high its top is; the way up it: how many times round, how wide, and how much nearer the middle a turn of it lies than the one below */
const PEAK = { x: 0, z: 41, r: 9.6, h: 15.5, round: 2.5, way: 1.6, draw: 1.92 }, ROUND = Math.PI * 2, END = PEAK.round * ROUND;
/** A place on it, `a` radians round from its front toward the viewer's right and `r` m from its middle; how high the way is there, how far out its edge */
const spot = (a: number, r: number): Pt => [PEAK.x + Math.sin(a) * r, PEAK.z - Math.cos(a) * r], up = (a: number): number => (PEAK.h * Math.min(a, END)) / END, out = (a: number): number => PEAK.r - (PEAK.draw * Math.min(a, END)) / ROUND;

function mountain({ shop, wood, satin, lawn, lit, sod }: Shed): void {
  // the rock: beds of earth, each sawn to its own outline and cut back above every turn of the way
  const stand = PEAK.h + 0.4, face = (y: number, k: number): Pt[] => Array.from({ length: 88 }, (_, j) => {
    const a = (j / 88) * ROUND;
    let q = a;
    while (q < END && up(q) < y + 0.1) q += ROUND;
    return spot(a, (q < END ? out(q) - 0.28 + (0.5 * (up(q) - y)) / up(ROUND) : out(q - ROUND) - PEAK.way - 0.06) + (noise((a / ROUND) * 15, y * 0.45, 1399, 15) - 0.5) * 0.55 + (hash(k, 72) - 0.5) * 0.2);
  });
  strata(shop, wood, at(0, -0.4, 0), stand, 0.82, 61, (t, k) => [face(t * stand, k)], (_t, k) => bed(k + 20), 0.3, 0.09);
  // the way: one long board wound round it, turf on its top, a rail along its edge
  const from = 0.55, n = 120, line = (o: number, v: number): Vector3[] => Array.from({ length: n + 1 }, (_, k) => { const a = from + (k / n) * (END + 0.2 - from), [x, z] = spot(a, out(a) + o); return new Vector3(x, up(a) + v, z); });
  const away = (x: number, _y: number, z: number): [number, number, number] => [x - PEAK.x, 0, z - PEAK.z], over = (): [number, number, number] => [0, 1, 0], strip = (paint: Paint, a: Pt, b: Pt, look: (x: number, y: number, z: number) => [number, number, number], tint?: Color3): void => shop.put(paint, facing(grid([line(...a), line(...b)], false), look), undefined, { tint });
  strip(lawn, [-PEAK.way - 0.75, 0], [-0.3, 0], over);
  strip(wood, [-0.42, 0.01], [-0.26, 0.07], over, RAIL); strip(wood, [-0.26, 0.07], [-0.07, 0.03], over, RAIL); strip(wood, [-0.07, 0.03], [0, -0.1], away, RAIL.scale(0.8));
  strip(wood, [0, -0.1], [0, -0.9], away, EARTH[2]); strip(wood, [0, -0.9], [-0.7, -1.02], () => [0, -1, 0], EARTH[2].scale(0.6));
  // flat stones across it to tread on; cypresses, sage and lavender along its edge, but none before the temple's front
  for (let k = 0, a = from + 0.15; a < END; a += 0.6 / (out(a) - 0.8), k++) { const [x, z] = spot(a, out(a) - PEAK.way * 0.56); shop.put(wood, eased(0.86, 0.14, 0.4, 0.04), at(x, up(a) - 0.05, z, RIGHT - a + (hash(k, 73) - 0.5) * 0.2), { tint: WORN(k) }); }
  for (let k = 0, a = from + 0.6; a < END - 0.5; a += 2.1 / out(a), k++) {
    const [x, z] = spot(a, out(a) - 0.42), y = up(a);
    if (k % 3 === 1) cypress(shop, satin, x, y - 0.04, z, 1.9 + 1.1 * hash(k, 74), tone(PINE, k, 0.3), k);
    else if (hash(k, 75) < 0.75) for (const e of [-0.3, 0.26]) shop.put(satin, ballGeo(0.3 + 0.12 * hash(k, 76), 9), at(x + Math.cos(a) * e, y + 0.14, z + Math.sin(a) * e, k, 1, 0.82, 1), { tint: tone(k % 4 === 0 ? LAVENDER : SAGE, k, 0.3) });
  }
  // the shrine on its top, and the temple cut into its foot, a fire either side of it
  sod([face(PEAK.h - 0.2, 99)], PEAK.h + 0.03, PEAK.h - 0.6);
  tholos(shop, wood, at(PEAK.x, PEAK.h, PEAK.z, Math.PI), { r: 2.5, h: 2.3, n: 8, seed: 63, roof: GILT, steps: 2, rise: 1.9 });
  temple(shop, wood, at(PEAK.x, 0, 32.6, Math.PI), { w: 5.4, d: 3, h: 2.5, front: 4, steps: 2, seed: 62, roof: DOME, rise: 1, sign: "shield" });
  for (const s of [-1, 1]) { ashlar(shop, wood, at(s * 3.8, -0.3, 32), 1.05, 1.5, 1.05, 64 + s, WORN, { course: 0.75, long: 1.2 }); brazier(shop, wood, lit, at(s * 3.8, 1.2, 32), 1.4); }
}

// ---- the terraced hills ------------------------------------------------------------------------------------------------------------

interface Hill { x: number; z: number; r: number; /** How high each terrace is, m */ up: [number, number, number]; seed: number; grows: "vines" | "olives" }
const HILLS: Hill[] = [{ x: -24, z: 36, r: 9.3, up: [2.3, 4.6, 6.7], seed: 100, grows: "vines" }, { x: 23, z: 36, r: 10.1, up: [2.8, 5.5, 8], seed: 140, grows: "olives" }];

/** A hill in three terraces of red earth, a stair let into the front of each, a temple on the top one */
function terraces({ shop, wood, satin, sod }: Shed, o: Hill): void {
  const mid = (t: number): number => o.z + [0, 1.3, 2.3][t], reach = (t: number): number => o.r * [1, 0.74, 0.5][t], half = 1.15;
  o.up.forEach((y1, t) => {
    // (the lowest stair lies all in the hill, so that no one walks through its steps)
    const y0 = t ? o.up[t - 1] : 0, cz = mid(t), q = reach(t), front = cz - Math.sqrt(q * q - half * half), loop: Pt[] = [], [deep, off] = t ? [1.7, 1.3] : [2.4, 0.1];
    let open = false;
    for (const p of sawnRound(o.x, cz, q, 0.05, o.seed + t, 46)) {
      if (p[1] > cz || Math.abs(p[0] - o.x) > half + 0.1) { loop.push(p); continue; }
      if (!open) loop.push([o.x - half, front], [o.x - half, front + deep], [o.x + half, front + deep], [o.x + half, front]);
      open = true;
    }
    const sunk = t ? 0.2 : 0.5;
    strata(shop, wood, at(o.x, y0 - sunk, cz), y1 - y0 + sunk - 0.1, 0.6, o.seed + t * 7, (f, k) => { const s = 1 + 0.05 * (1 - f) + 0.03 * (hash(o.seed + t * 9 + k, 5) - 0.5); return [loop.map(([x, z]): Pt => [(x - o.x) * s, (z - cz) * s])]; }, (_f, k) => bed(o.seed + t * 5 + k), 0, 0.08);
    sod([loop], y1, y1 - 0.3);
    steps(shop, wood, at(o.x, 0, front - off, Math.PI), half * 2 - 0.2, y0, y1, deep + off - 0.05, WORN(o.seed + t), o.seed + t, { rise: 0.29 });
    if (t === 2) { temple(shop, wood, at(o.x, y1, cz + 0.55, Math.PI), { w: q * 1.12, d: q * 0.96, h: 2.1, front: 4, side: 4, seed: o.seed + 30, roof: DOME, steps: 2 }); return; }
    // what grows along it, clear of the stairs and of the terrace above
    const every = o.grows === "vines" ? 0.92 : 2.5, ring = q - 0.95, up1 = mid(t + 1), q1 = reach(t + 1) * 1.05;
    for (let k = 0, a = 172 * DEG; a < 368 * DEG; a += every / ring, k++) {
      const x = o.x + Math.cos(a) * ring, z = cz + Math.sin(a) * ring, seed = o.seed + t * 40 + k;
      if (Math.abs(x - o.x) < half + 0.75 || Math.hypot(x - o.x, z - up1) < q1 + 0.4) continue;
      if (o.grows === "olives") { olive(shop, wood, satin, x, y1, z, 0.85 + 0.25 * hash(seed, 3), 0.55, seed); continue; }
      shop.put(wood, eased(0.09, 1.15, 0.09, 0.02), at(x, y1, z), { tint: tone(HONEY, seed, 0.4) });
      for (const [e, v] of [[-0.2, 0.52], [0.18, 0.74]]) shop.put(satin, ballGeo(0.29, 8), at(x - Math.sin(a) * e, y1 + v, z + Math.cos(a) * e, seed, 1.1, 0.8, 1), { tint: tone(VINE, seed + e * 10, 0.4) });
      shop.put(satin, ballGeo(0.1, 6), at(x + Math.cos(a) * 0.27, y1 + 0.42, z + Math.sin(a) * 0.27, 0, 1, 1.6, 1), { tint: GRAPE });
    }
  });
}

// ---- the hamlets --------------------------------------------------------------------------------------------------------------------

function hamlets({ shop, wood, satin }: Shed, foot: (x: number, z: number) => number): void {
  HAMLETS.forEach(([hx, hz, yaw, homes], k) => homes.forEach(({ back = 0, ...o }, i) => {
    const along = (i - (homes.length - 1) / 2) * 7.5, ry = yaw + Math.PI, x = hx + Math.cos(yaw) * along - Math.sin(ry) * back, z = hz - Math.sin(yaw) * along - Math.cos(ry) * back, h = 3.6 + seeded(k * 3 + i, 94) * 1.4;
    house(shop, wood, satin, at(x, foot(x, z), z, ry), { w: 5 + seeded(k * 3 + i, 93) * 1.5, d: 5.4, h, seed: 211 + k * 9 + i * 4, tall: true, ...o });
    // the outside stair of the one on the right, up along its front
    if (o.breaks) steps(shop, satin, at(43.64, 0, -7.2, Math.PI), 1.3, 0, h, 4.35, LIME(4), 215, { rise: 0.32 });
  }));
  // the miller's mill behind his house, its wheel over the roof; an arbour in the yard on the left with the oil jars under it
  mill(shop, wood, satin, at(43.1, 0, 34.1, Math.PI + 0.9), 2.05, 6.6, 261, 0.3, 2.95);
  bower(shop, wood, satin, at(-43.55, 0, 5.1, RIGHT), 3.9, 1.5, 262);
  for (const [z, h] of [[3.9, 1.1], [4.9, 0.9], [6.5, 1.2]]) jug(shop, wood, at(-43.7, 0, z), h, 263 + z * 3);
  // the garden before the door at the front: a white wall about it and a gate, cabbages and lavender in rows, a lemon tree in the corner
  for (const [x, z, w, d] of [[-30.75, -37.3, 0.8, 0.3], [-28.1, -37.3, 2.3, 0.3], [-31, -38.3, 0.3, 2], [-27.1, -38.3, 0.3, 2]]) { shop.put(satin, eased(w, 1.24, d, 0.06), at(x, -0.4, z), { tint: LIME(Math.round(x)) }); shop.put(satin, eased(w + 0.1, 0.13, d + 0.1, 0.05), at(x, 0.8, z), { tint: LIME(3) }); }
  const gate = at(-29.8, 0, -37.3);
  for (let k = 0; k < 5; k++) shop.put(wood, eased(0.17, 0.82 - 0.06 * Math.abs(k - 2), 0.06, 0.02), at(-0.42 + k * 0.21, 0.04, 0).multiply(gate), { tint: DOME });
  for (const y of [0.22, 0.6]) shop.put(wood, eased(1.08, 0.1, 0.1, 0.02), at(0, y, -0.06).multiply(gate), { tint: DOME.scale(0.8) });
  shop.put(wood, eased(1.9, 0.4, 1.6, 0.05), at(-28.2, -0.27, -38.35), { tint: EARTH[2].scale(0.6) });
  for (let k = 0; k < 12; k++) shop.put(satin, ballGeo(k % 4 === 2 ? 0.15 : 0.2, 8), at(-28.88 + (k % 4) * 0.44, 0.2, -37.8 - Math.floor(k / 4) * 0.5, k, 1, 0.85, 1), { tint: tone(k % 4 === 2 ? LAVENDER : SAGE, k, 0.3) });
  ballTree(shop, wood, -27.75, 0.1, -38.85, 0.8, 0.95, VINE, 265);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, y = 0.75 - k * 0.15, q = Math.sqrt(1 - y * y) * 0.8; shop.put(satin, ballGeo(0.085, 7), at(-27.75 + Math.cos(a) * q, 0.1 + 0.95 + 0.72 + y * 0.72, -38.85 + Math.sin(a) * q), { tint: LEMON }); }
}

// ---- what is left of the old city --------------------------------------------------------------------------------------------------

/** What still stands on the old builder's columns, by where they are: how high, m */
const STUMPS: Array<[number, number, number]> = [[-36, 22, 5], [-32.5, 24.5, 2.9], [-39, 18.5, 3.9], [-40, -28, 4.2], [-36, -32, 2.2]];

function relics({ shop, wood, satin }: Shed, height: (x: number, z: number) => number, foot: (x: number, z: number) => number): void {
  STUMPS.forEach(([x, z, h], k) => stump(shop, wood, at(x, foot(x, z), z, k), 0.5, h, 301 + k * 9, WORN));
  for (const [x, z, way] of [[-31, 19, -0.5], [-14, -38, 0.1], [10, -40, 2.7]]) fallen(shop, wood, x - Math.cos(way) * 1.35, z - Math.sin(way) * 1.35, way, 0.45, 2, height, 340 + x, WORN);
  // the gate the road goes out by: two columns and most of a beam, with a corner of its gable
  const g = at(31, 0, -33);
  for (const s of [-1, 1]) { shop.put(wood, eased(1.45, 0.7, 1.45, 0.06), by(g, s * 2.6, -0.3, 0), { tint: WORN(350 + s) }); column(shop, wood, by(g, s * 2.6, 0.4, 0), 4.5, 0.46, WORN(353 + s)); }
  for (const [u, w, k] of [[-2.2, 2.5, 0], [0.5, 2.86, 1], [2.75, 1.6, 2]]) shop.put(wood, eased(w, 0.66, 1.24, 0.06), by(g, u, 4.9 + (k === 2 ? 0.01 : 0), k * 0.03 - 0.03, k === 1 ? 0.012 : 0), { tint: WORN(360 + k) });
  shop.put(wood, eased(4.6, 0.26, 1.6, 0.05), by(g, -1.4, 5.56, 0), { tint: WORN(365) });
  standing(shop, wood, [[-3.4, 0], [0.7, 0], [0.15, 0.55], [-0.35, 0.5], [-0.75, 1], [-1.15, 0.93]], 0.5, WORN(367), by(g, 0, 5.8, 0.25), { scorch: 0.05, back: true });
  twine(shop, satin, by(g, -2.6, 0.4, 0), 0.44, 4.3, 355); twine(shop, satin, by(g, 2.6, 0.4, 0), 0.45, 1.8, 356);
  // a pier on the right with its beam slid down against it
  const p = at(44, 0, 21, Math.PI);
  ashlar(shop, wood, by(p, 1, -0.3, 0), 1.16, 5.4, 1.16, 370, WORN, { course: 0.9, long: 1.6 });
  for (const [w, h, y, k] of [[1.6, 0.62, -0.3, 0], [1.4, 0.2, 4.9, 1], [1.72, 0.34, 5.08, 2]]) shop.put(wood, eased(w, h, w, 0.06), by(p, 1, y, 0), { tint: WORN(373 + k) });
  shop.put(wood, eased(0.8, 5, 1.1, 0.06), at(0, 0, 0, 0, 1, 1, 1, 0, 0.4).multiply(by(p, -1.5, -0.25, 0)), { tint: WORN(372) });
  // the giant: his feet on their block, his head where it rolled
  const f = at(-43, 0, -34, Math.atan2(43, 34));
  for (const [w, h, d, y, k] of [[4.7, 0.6, 3.5, -0.3, 0], [4.1, 0.95, 2.95, 0.3, 1], [4.4, 0.24, 3.2, 1.25, 2]]) shop.put(wood, eased(w, h, d, 0.07), at(0, y, 0).multiply(f), { tint: WORN(380 + k) });
  giantFeet(shop, wood, at(0, 1.49, -0.15).multiply(f), 11.6, OLD);
  giantHead(shop, wood, at(0, -1.05, 0).multiply(at(-35, foot(-35, -25) + 0.72, -25, Math.PI - 0.5, 1, 1, 1, -0.86, 0.34)), 12.8, OLD);
  // a round temple of which two columns still carry their beam
  const c = at(40, 0, -30, 0.5), high = [0.6, 2.7, 2.7, 1.5, 0.4, 0.9, 2.1];
  for (const [r, y0, y1, k] of [[2.42, -0.4, 0.26, 0], [2.08, 0.24, 0.54, 1]]) shop.put(wood, turn(new Profile([[y0, r], [y1 - 0.05, r], [y1, r - 0.05]]), 30, 1), c.multiply(at(0, 0, 0)), { tint: WORN(390 + k) });
  high.forEach((h, k) => { const a = (k / 7) * ROUND; shop.put(wood, drum(0.24, h, h === 2.7 ? 0 : 0.5), at(Math.sin(a) * 1.72, 0.54, Math.cos(a) * 1.72, k).multiply(c), { tint: WORN(394 + k) }); });
  const arc = (r: number, back: boolean): Pt[] => { const l = Array.from({ length: 9 }, (_, k): Pt => { const a = (0.82 + (k / 8) * 1.36) * (ROUND / 7); return [Math.sin(a) * r, Math.cos(a) * r]; }); return back ? l.reverse() : l; };
  sawnBoard(shop, wood, [...arc(2, false), ...arc(1.44, true)], 3.62, 0.38, WORN(402), 0.05, undefined, c);
}

// ---- the rest of the field ----------------------------------------------------------------------------------------------------------

function pasture({ shop, wood, satin, sod }: Shed, foot: (x: number, z: number) => number): void {
  // two olives as old as the city, each in a ring of stones; the well by the road
  for (const [x, z, r, k] of [[-45, 31, 2.75, 0], [-40, 30, 2.3, 1]]) { const y = foot(x, z); treeRing(shop, wood, at(x, y, z), r * 0.62, 0.5, 410 + k, WORN); olive(shop, wood, satin, x, y + 0.3, z, r, 1.95, 413 + k); }
  well(shop, wood, 35, foot(35, 25), 25, 1.3, 416, DOME);
  // a fold of dry stones with a hurdle across its mouth
  const f = at(45, 0, -31, Math.atan2(-45, 31)), n = 19;
  for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) { const a = ((k + (j % 2) / 2) / n) * ROUND; if (Math.cos(a) < 0.9) shop.put(wood, eased(0.94, 0.4, 0.62, 0.09), at((hash(j * n + k, 81) - 0.5) * 0.1, j * 0.33 - 0.1, 2.6, (hash(j * n + k, 82) - 0.5) * 0.16).multiply(at(0, 0, 0, a)).multiply(f), { tint: WORN(420 + j * n + k) }); }
  for (const v of [0.3, 0.62, 0.94]) strut(shop, wood, f, [-1.15, v, 2.6], [1.15, v, 2.6], 0.1, HONEY);
  for (const s of [-1.15, 0, 1.15]) strut(shop, wood, f, [s, 0, 2.6], [s, 1.12, 2.6], 0.12, HONEY);
  for (const [u, v, ry, k] of [[-0.9, 0.5, 0.6, 0], [0.8, 0.9, -2, 1], [0.1, -1.1, 2.4, 2]]) sheep(shop, wood, satin, at(u, 0, v, ry).multiply(f), 1, 480 + k);
  // rock that comes through the turf along the front, in two ledges: herbs on the lower, an olive or a sheep on the upper
  CRAGS.forEach(([x, z, r, u, v], k) => {
    let low = foot(x, z);
    for (const t of [0, 1]) {
      const cx = x + t * u, cz = z + t * v, tall = (t ? 0.7 : 0.8) + 0.35 * hash(k * 2 + t, 83), top = low + tall, loop = sawnRound(0, 0, (t ? 0.55 : 1) * r * 0.92, 0.2, 440 + k * 2 + t, 32);
      strata(shop, wood, at(cx, low - 0.35, cz), tall + 0.26, 0.4, 446 + k * 5 + t, (f, j) => { const s = 1.08 - 0.08 * f + 0.07 * (hash(k * 9 + j + t * 4, 85) - 0.5); return [loop.map(([a, b]): Pt => [a * s, b * s])]; }, (_f, j) => bed(k * 3 + j + t), 0, 0.09);
      sod([loop.map(([a, b]): Pt => [cx + a, cz + b])], top, top - 0.25);
      if (t && k % 2) for (const [e, i] of [[-0.75, 0], [0.7, 1]]) sheep(shop, wood, satin, at(cx + e, top, cz + 0.3 * i, 0.6 - i * 2.2), 0.95, 484 + k * 2 + i);
      else if (t) olive(shop, wood, satin, cx, top, cz, 1 + 0.25 * hash(k, 86), 0.7, 490 + k);
      else for (let j = 0; j < 5; j++) { const a = (0.12 + j * 0.19) * Math.PI, q = 0.26 + 0.1 * hash(k * 9 + j, 84); shop.put(satin, ballGeo(q, 9), at(x + Math.cos(a) * r * 0.72, top + q * 0.4, z + Math.sin(a) * r * 0.72, j, 1, 0.82, 1), { tint: tone(j % 2 ? LAVENDER : SAGE, k * 5 + j, 0.3) }); }
      low = top;
    }
  });
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "asrel"), paints = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and blocks show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 });
    const lawn = shop.paint("lawn", rgb(0.5, 0.69, 0.27), { rough: 1, texture: paints.felt, tile: 3.5, glow: 0.08 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }
    const hills = (x: number, z: number) => lie.hills.read(x, z), trod = (x: number, z: number) => hills(x, z) - LEVEL.road, { low: foot } = footing(shop, wood, height);
    // (no one is ever set down on one of these, so no click finds it)
    const sod: Shed["sod"] = (loops, high, low) => {
      for (const l of loops) {
        shop.put(lawn, cap(l, high));
        shop.put(wood, bead(l, [[0.62, 0.02, 1], [0.4, 0.045, 0.94], [0.16, 0.042, 0.7], [0.03, 0.022, 0.45], [0, 0.002, 0.36], [0, -0.09, 0.3]], () => high), undefined, { tint: RAIL });
        shop.put(wood, sawn(l, high - 0.08, low), undefined, { tint: SIDE });
      }
    };
    const shed: Shed = { shop, wood, satin, lawn, lit, sod };

    // ---- the cliffs: beds of red earth, each a little farther out than the one on it
    const cliff = (of: Lay, top: number, seed: number): void => strata(shop, wood, at(0, LEVEL.sea - 0.5, 0), top - LEVEL.sea + 0.5, 0.8, seed, (t, k) => of.over((t - 1) * 2 + (hash(seed + k, 7) - 0.5) * 0.8, 12, 0.06), (_t, k) => bed(seed + k), 0, 0.1);
    cliff(lie.shore, LEVEL.rock - 0.34, 1); cliff(lie.low, LOW - 0.34, 30);

    // ---- the rock on them and the road over it: veneers under one printed sheet
    const runs = lie.road.over(0), hole = (l: Pt[]) => l.slice().reverse(), sheet = new Sheet(scene, "asrel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet;
    sheet.grain([...lie.coast, ...lie.ledge, ...runs.map(hole)], print, ROCK.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(runs, print, ROAD.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    // the ruts of carts along the road
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = "rgba(150,92,56,0.24)"; ctx.lineWidth = 0.24;
    for (const run of ROADS) for (const s of [-0.7, 0.7]) {
      ctx.beginPath();
      run.forEach(([x, z], k) => { const [a, b] = run[Math.max(0, k - 1)], [c, e] = run[Math.min(run.length - 1, k + 1)], l = Math.hypot(c - a, e - b) || 1; ctx[k ? "lineTo" : "moveTo"](x - ((e - b) / l) * s, z + ((c - a) / l) * s); });
      ctx.stroke();
    }
    ctx.restore();
    // (the lower boards' scorched edge, only where the upper one does not lie over them)
    ctx.save();
    ctx.beginPath(); ctx.rect(-SPAN.land / 2, -SPAN.land / 2, SPAN.land, SPAN.land);
    for (const l of lie.coast) { l.forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
    ctx.clip("evenodd"); sheet.burn(lie.ledge, 0.3);
    ctx.restore();
    sheet.burn(lie.coast, 0.34);
    const tex = sheet.done(), ground = shop.sheeted("ground", tex, SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true }), bank = shop.sheeted("bank", tex, SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35 }), rock = under(ROCK.stain, GRAIN.light);
    levelBoards(shop, ground, wood, lie.coast, LEVEL.rock, LEVEL.rock - 0.36, ROCK);
    for (const l of lie.ledge) { shop.veneer(bank, l, LOW, ROCK.cut, rock); shop.edge(bank, l, LOW + 0.008, 0.42, ROCK.cut, rock); shop.put(wood, sawn(l, LOW, LOW - 0.36), undefined, { tint: SIDE }); }
    boardTop(shop, ground, lie.road, trod, ROAD);
    for (const l of runs) shop.put(wood, sawn(l, trod, LEVEL.rock - 0.1), undefined, { tint: between(BURNT, ROAD.stain, 0.4), pick: true });

    // ---- the turf: thick boards with the Turned wood sets' own lawn on them, the crests sunnier, broad swathes of it a darker olive
    const turf = lie.turf.surface(0.3, hills);
    turf.c = [];
    for (let q = 0; q < turf.p.length; q += 3) {
      const [x, y, z] = [turf.p[q], turf.p[q + 1], turf.p[q + 2]], t = Math.min(1, Math.max(0, y) / 2.2), w = ease((Math.sin(x * 0.09 + 0.7) * Math.cos(z * 0.11 - 0.3) + Math.sin((x - z) * 0.05) * 0.6 + 0.9 * (noise(x * 0.2, z * 0.2, 1398) - 0.5) - 0.1) / 0.8);
      turf.c.push((0.95 + 0.21 * t) * (1 - 0.27 * w), (0.96 + 0.11 * t) * (1 - 0.17 * w), 1 - 0.1 * t, 1);
    }
    shop.put(lawn, turf, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.rock - 0.1);
    sod(lie.lawn.over(0), LEVEL.low, LOW - 0.1);

    // ---- the sea and the table, other islands along the sky
    seaAndTable(shop, paints, wood, inland, LEVEL.sea, {
      sky: [[1, 0.94, 0.82], [0.87, 0.93, 0.91], [0.62, 0.84, 0.93], [0.4, 0.7, 0.9], [0.26, 0.55, 0.83]], cloud: [1, 0.99, 0.96], clouds: 7,
      hills: [{ up: 7.5, rough: 8, colour: [0.74, 0.78, 0.87] }, { up: 4, rough: 5.5, colour: [0.8, 0.68, 0.58] }],
      sea: [{ up: 2.4, colour: [0.5, 0.82, 0.86] }, { up: 0.6, colour: [0.28, 0.67, 0.78] }, { up: -1.4, colour: [0.15, 0.5, 0.67] }],
    });
    seaRose(shop, 86, -38, 8, LEVEL.sea);

    mountain(shed);
    for (const o of HILLS) terraces(shed, o);
    hamlets(shed, foot);
    relics(shed, height, foot);
    pasture(shed, foot);
    for (const [k, o] of layout.obstacles.entries()) if (o.type === "cylinder" && Math.abs(o.radius - 0.55) < 0.01) cypress(shop, satin, o.center.x, foot(o.center.x, o.center.z), o.center.z, 4.3 + 2.3 * hash(k, 86), tone(PINE, k, 0.3), k);

    // ---- the stairs down the cliffs, one from the lane on the left, one from the gate, and the landing stage below that
    const brink = (of: Lay, x: number, z: number, way: number): Pt => { while (of.read(x, z) > 0) { x += Math.sin(way) * 0.25; z += Math.cos(way) * 0.25; } return [x, z]; };
    for (const [x, z, way] of [[-48.4, -23.4, -RIGHT - 0.16], [32, -41, Math.PI - 0.2]]) { const [a, b] = brink(lie.shore, x, z, way); steps(shop, wood, at(a + Math.sin(way) * 3, 0, b + Math.cos(way) * 3, way), 2.7, LEVEL.low, LEVEL.rock, 3.3, WORN(5), 1386, { rise: 0.26 }); }
    const [jx, jz] = brink(lie.low, 34.5, -52, Math.PI), quay = at(jx, 0, jz - 2.5, Math.PI);
    steps(shop, wood, quay, 2.7, LEVEL.sea + 0.75, LOW, 2.9, WORN(6), 1387, { rise: 0.27 });
    jetty(shop, wood, at(0, LEVEL.sea, -0.3).multiply(quay), 11, 500);
    ([[-3.4, 4, 0.2, stain(0.9, 0.87, 0.8), DOME], [3.6, 7, -0.5, stain(0.33, 0.55, 0.6), stain(0.93, 0.78, 0.48)], [-3.8, 10.4, 0.7, stain(0.82, 0.6, 0.36), stain(0.9, 0.87, 0.8)]] as const).forEach(([u, off, way, hull, strake], k) => caique(shop, wood, satin, at(u, LEVEL.sea, off, way).multiply(quay), 4.6, hull, strake, 510 + k));

    // ---- the lower lawns: olives, cypresses, and the flock
    const taken: Pt[] = [];
    for (let k = 0; k < 900 && taken.length < 62; k++) {
      const x = (hash(k, 87) - 0.5) * 164, z = (hash(k, 88) - 0.5) * 140, kind = hash(k, 89);
      if (lie.lawn.read(x, z) < 1.4 || lie.shore.read(x, z) > -3.6 || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 3.1)) continue;
      taken.push([x, z]);
      if (kind < 0.3) olive(shop, wood, satin, x, LEVEL.low, z, 1.2 + 0.5 * hash(k, 90), 0.8, 520 + k);
      else if (kind < 0.48) cypress(shop, satin, x, LEVEL.low, z, 3.6 + 2.4 * hash(k, 91), tone(PINE, k, 0.3), k);
      else sheep(shop, wood, satin, at(x, LEVEL.low, z, hash(k, 92) * 6), 1.05, 600 + k);
    }

    // ---- rocks off the coast, ships, and dolphins before them
    ISLETS.forEach(([x, z, r], k) => {
      const top = LEVEL.sea + 1.7 + 0.32 * r, loop = sawnRound(0, 0, r - 0.5, 0.2, 700 + k, 30), f = at(x, LEVEL.sea - 0.5, z);
      strata(shop, wood, f, top - LEVEL.sea + 0.4, 0.6, 710 + k, (t, j) => { const s = 1.14 - 0.14 * t + 0.05 * (hash(k * 9 + j, 93) - 0.5); return [loop.map(([a, b]): Pt => [a * s, b * s])]; }, (_t, j) => bed(k * 7 + j), 0, 0.09);
      sod([loop.map(([a, b]): Pt => [x + a * 0.93, z + b * 0.93])], top, top - 0.3);
      for (let j = 0; j < 3; j++) { const a = k * 2 + j * 2.1, d = r * 0.42; if (j < 2) cypress(shop, satin, x + Math.cos(a) * d, top, z + Math.sin(a) * d, 3 + 1.8 * hash(k * 3 + j, 94), tone(PINE, k + j, 0.3), 720 + k * 3 + j); else olive(shop, wood, satin, x + Math.cos(a) * d, top, z + Math.sin(a) * d, 1.1, 0.7, 740 + k); }
    });
    trireme(shop, wood, satin, 78, LEVEL.sea, 6, 15, 2.2, { hull: stain(0.36, 0.5, 0.54), sail: stain(0.94, 0.86, 0.7) }); trireme(shop, wood, satin, -80, LEVEL.sea, 14, 14, -0.9, { sail: stain(0.96, 0.92, 0.82) });
    for (const [x, z, way, k] of [[-74, 50, 2.2, 0], [-71.6, 51.6, 2.3, 1], [-76.4, 53.4, 2.1, 2], [76, 40, 3.6, 3], [74, 42.6, 3.7, 4]]) dolphin(shop, satin, at(x, LEVEL.sea + 0.05, z, way), 4.2, k);

    finishSet(shop, paints);
    return undo;
  },
};
export default design;
export { ground } from "../land/ancient_sandbox";
