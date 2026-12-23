// The Simulation as the campaign's map would have it: the board where everything is tried out first. A great sheet of squares, a heavy line every ten metres
// and a light one every two, ruled in red for the one side and in blue for the other, the metres counted along its edge from the middle outward. About it,
// on a board of its own, stands the town a child has built to look on: a railway right round the squares with its train, streets of houses under red roofs
// on the red side and blue on the blue, a round hall at the head of the high street, a tower still going up under its crane, a quay.
// Layout (kept): flat and empty. Men may be set down to 75 m either way from the middle and 40 m before it and behind; nothing stops anyone, and there is
// no drop. So nothing stands on the squares, and what is about them is low on the side one looks from.
import type { Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, hash, housePaints, rgb, room, turn, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { by, tone } from "../joinery";
import { Lay, outside } from "../lay";
import { sawnBoard } from "../scenery";
import { BLOCKS, blockPaint, blockWall, eased, heap, oblong } from "../storeys";
import { GRAIN, circle, cut, finishSet, fleet, landGrain, seaAndTable } from "../table";
import { crane, dye, figures, frame, gateway, hipped, hoop, inlay, pale, pillar, railway, rotunda, squares, stack, star, toyHouse, train, type HouseLook } from "../toybox";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** Forenoon in the playroom: a white lamp high on the left */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.96, 0.89), lampPower: 1.24, fill: rgb(0.86, 0.93, 1.1), fillPower: 0.66, sun: { up: 50, turn: 154 } };
/** The squares, how far they go from the middle and how large they are; the board they are on; and the street, the plots of the town and the sea, how high each lies */
const FIELD = { x: 75, z: 40, side: 10, fine: 2 }, BOARD = { x: 79, z: 44 }, STREET = -0.5, PLOT = -0.24, SEA = -3.8;
const PALE = { stain: stain(0.95, 0.93, 0.88), cut: cut(0.08, 1.5, [0, 0], 70) };
/** What each side's half is ruled in, the timber between them, and what the rule along the edge is marked with */
const INK = [stain(0.78, 0.46, 0.4), stain(0.42, 0.58, 0.72)], OAK = stain(0.87, 0.75, 0.55), DARK = stain(0.36, 0.24, 0.15);
const PAVING = stain(0.66, 0.61, 0.54);
/** The town's board: as round as the table but for a straight quay on the near side, with two moles out from it */
const TOWN = { r: 102.5, x: 100, near: -57 }, MOLES = [-44, 40];
/** The railway's middle line, how sharply it turns, and where the engine stands on the far side of it */
const RAIL = { x: 82.7, z: 47.7, r: 6.5, engine: -59, cars: 5 };
/** Plots, and the rows of houses on them: from where to where, which way they look and how high they are */
interface Plot { x0: number; x1: number; z0: number; z1: number; colour: Color3; rows?: Array<[from: Pt, to: Pt, way: number, low: number, high: number]> }
const PLOTS: Plot[] = [
  { x0: -79, x1: -43, z0: 52, z1: 63.5, colour: BLOCKS.cream, rows: [[[-78, 55], [-44, 55], 180, 2.9, 5.4], [[-77, 60.4], [-44, 60.4], 180, 5, 8]] }, { x0: -37, x1: -9, z0: 52, z1: 63.5, colour: BLOCKS.white, rows: [[[-36, 55], [-10, 55], 180, 2.9, 5], [[-36, 60.4], [-10, 60.4], 180, 5, 8.4]] },
  { x0: 9, x1: 37, z0: 52, z1: 63.5, colour: BLOCKS.cream, rows: [[[10, 61], [36, 61], 180, 5, 8]] }, { x0: 43, x1: 79, z0: 52, z1: 63.5, colour: BLOCKS.white, rows: [[[44, 55], [78, 55], 180, 2.9, 5.4], [[44, 60.4], [77, 60.4], 180, 4.6, 7]] },
  { x0: -70, x1: -44, z0: 67.5, z1: 79, colour: BLOCKS.white, rows: [[[-69, 70.6], [-45, 70.6], 180, 6, 9.5], [[-64, 76], [-45, 76], 180, 8.5, 12]] }, { x0: -38, x1: -17, z0: 67.5, z1: 91, colour: BLOCKS.cream, rows: [[[-37, 70.6], [-18, 70.6], 180, 6, 9.5], [[-37, 76], [-18, 76], 180, 8.5, 12], [[-37, 84], [-18, 84], 180, 11, 15]] },
  { x0: 17, x1: 38, z0: 67.5, z1: 91, colour: BLOCKS.white, rows: [[[18, 70.6], [37, 70.6], 180, 6, 9.5], [[18, 76], [37, 76], 180, 8.5, 12], [[18, 84], [37, 84], 180, 11, 15]] }, { x0: 44, x1: 70, z0: 67.5, z1: 79, colour: BLOCKS.honey },
  { x0: -97, x1: -87, z0: -30, z1: -3, colour: BLOCKS.cream, rows: [[[-89.6, -29], [-89.6, -4], 90, 2.9, 5.4], [[-94.4, -28], [-94.4, -4], 90, 5, 8]] }, { x0: -97, x1: -87, z0: 3, z1: 30, colour: BLOCKS.white, rows: [[[-89.6, 4], [-89.6, 29], 90, 3.4, 6], [[-94.4, 4], [-94.4, 28], 90, 6, 9]] },
  { x0: 87, x1: 97, z0: 3, z1: 30, colour: BLOCKS.cream, rows: [[[89.6, 4], [89.6, 29], -90, 3.4, 6], [[94.4, 4], [94.4, 28], -90, 6, 9]] }, { x0: 87, x1: 97, z0: -30, z1: -3, colour: BLOCKS.sage },
  { x0: -13, x1: 13, z0: 64.5, z1: 92, colour: BLOCKS.honey },
];
const townAt = (x: number, z: number): number => Math.max(Math.min(-outside(x, z - (100 + TOWN.near) / 2, TOWN.x, (100 - TOWN.near) / 2, 2), TOWN.r - Math.hypot(x, z)), ...MOLES.map((m) => -outside(x - m, z + 66, 3.4, 12, 0.6)));

const to = (c: Color3, much = 1): string => dye(PALE.stain, c, much);
/** The sheet of squares and the rule round it, printed over the board */
function sheetOfSquares(print: Sheet, tile: HTMLCanvasElement): void {
  const { x: X, z: Z, side, fine } = FIELD, line = (x0: number, z0: number, x1: number, z1: number, w: number): Pt[] => [[x0 - w / 2, z0 - w / 2], [x1 + w / 2, z0 - w / 2], [x1 + w / 2, z1 + w / 2], [x0 - w / 2, z1 + w / 2]];
  for (const s of [0, 1]) {
    const x0 = s ? side / 2 : -X, x1 = s ? X : -side / 2, [even, odd] = squares(x0, x1, -Z, Z, side), light: Pt[][] = [], heavy: Pt[][] = [];
    inlay(print, tile, [{ cells: even }, { cells: odd, run: 90 * DEG, dye: to(between(BLOCKS.cream, PALE.stain, 0.35)) }]);
    for (let x = x0, k = 0; x < x1 + 0.1; x += fine, k++) (k % (side / fine) ? light : heavy).push(line(x, -Z, x, Z, k % (side / fine) ? 0.15 : 0.34));
    for (let z = -Z, k = 0; z < Z + 0.1; z += fine, k++) (k % (side / fine) ? light : heavy).push(line(x0, z, x1, z, k % (side / fine) ? 0.15 : 0.34));
    inlay(print, tile, [{ cells: light, dye: to(INK[s], 0.5), much: 0, seam: 0 }, { cells: heavy, dye: to(INK[s], 0.9), much: 0.1, seam: 0 }]);
  }
  // between the halves, boards laid across
  const m = side / 2, boards = Array.from({ length: 32 }, (_, k): Pt[] => { const z = -Z + k * 2.5; return [[-m, z], [m, z], [m, z + 2.5], [-m, z + 2.5]]; });
  inlay(print, tile, [{ cells: boards, dye: to(OAK), anew: true, seam: 0.12 }]);
  // the rule along the edge
  const ticks: Pt[][] = [], marks: Pt[][] = [], tick = (k: number): [number, number] => (k % 10 ? (k % 5 ? [0.55, 0.13] : [0.95, 0.18]) : [1.35, 0.28]);
  for (const s of [-1, 1]) {
    for (let k = -X; k <= X; k++) { const [l, w] = tick(k); ticks.push(line(k, Math.min(s * (Z + 0.3), s * (Z + l)), k, Math.max(s * (Z + 0.3), s * (Z + l)), w)); if (k % 10 === 0) marks.push(...figures(`${Math.abs(k)}`, k, s * (Z + 2.65), 1.8)); }
    for (let k = -Z; k <= Z; k++) { const [l, w] = tick(k); ticks.push(line(Math.min(s * (X + 0.3), s * (X + l)), k, Math.max(s * (X + 0.3), s * (X + l)), k, w)); if (k % 10 === 0 && Math.abs(k) < Z) marks.push(...figures(`${Math.abs(k)}`, s * (X + 2.65), k, 1.5)); }
  }
  inlay(print, tile, [{ cells: frame(-BOARD.x, BOARD.x, -BOARD.z, BOARD.z, BOARD.x - X), dye: to(BLOCKS.honey), anew: true, seam: 0.2 }, { cells: ticks, dye: to(DARK), much: 0, seam: 0 }, { cells: marks, dye: to(DARK), much: 0, seam: 0 }]);
}

/** How far the compass reaches, m */
const COMPASS = 12.4;
/** The middle, where the armies meet: a ring marked off like a protractor, with a star in it, on a finer sheet of its own */
function compass(print: Sheet, tile: HTMLCanvasElement): void {
  const spoke = (a: number, r0: number, r1: number, w: number): Pt[] => { const [c, s] = [Math.cos(a), Math.sin(a)]; return [[r0, -w], [r1, -w], [r1, w], [r0, w]].map(([p, q]): Pt => [p * c - q * s, p * s + q * c]); };
  inlay(print, tile, [
    { cells: [hoop(0, 0, 11, 0.4)[0]], dye: to(BLOCKS.cream), anew: true, seam: 0 }, { cells: hoop(0, 0, COMPASS, 2.2), dye: to(between(BLOCKS.honey, PALE.stain, 0.2)), anew: true, seam: 0.14 }, { cells: Array.from({ length: 72 }, (_, k) => spoke((k / 72) * Math.PI * 2, k % 2 ? 11.3 : k % 6 ? 10.9 : 10.2, 12.1, k % 6 ? 0.07 : 0.13)), dye: to(DARK), seam: 0 },
    { cells: [star(0, 0, 9.2, 4, 0.42, 45 * DEG)], dye: to(between(BLOCKS.honey, PALE.stain, 0.66)), anew: true, seam: 0.12 }, { cells: [star(0, 0, 9.8, 4, 0.3)], dye: to(between(BLOCKS.honey, PALE.stain, 0.3)), anew: true, seam: 0.12 },
  ]);
}

/** A row of houses along a street, a stack of blocks or a tree here and there between them */
function terrace(shop: ReliefShop, wood: Paint, satin: Paint, [x0, z0]: Pt, [x1, z1]: Pt, way: number, low: number, high: number, seed: number): void {
  const long = Math.hypot(x1 - x0, z1 - z0);
  for (let u = 0, k = 0; u < long - 3.6; k++) {
    const s = seed * 31 + k * 7, w = Math.min(5 + 3.6 * hash(s, 61), long - u), t = (u + w / 2) / long, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, q = hash(s, 64), h = low + (high - low) * hash(s, 63), mine = x < 0 ? [BLOCKS.red, BLOCKS.red, BLOCKS.honey] : [BLOCKS.blue, BLOCKS.blue, BLOCKS.sage];
    if (q < 0.1) stack(shop, wood, satin, x, PLOT, z, 0.95, s);
    else if (q < 0.17) tree(shop, wood, satin, x, z, 2.6 + 2 * hash(s, 66));
    else toyHouse(shop, wood, at(x, PLOT, z, way * DEG + (hash(s, 65) - 0.5) * 0.07), w - 0.5, 4.4 + 0.8 * hash(s, 62), h, s, { roof: mine[Math.floor(hash(s, 67) * 3)] });
    u += w;
  }
}
/** A tree as a child has them: a ball on a peg */
function tree(shop: ReliefShop, wood: Paint, satin: Paint, x: number, z: number, h: number): void {
  shop.put(wood, turn(new Profile([[0, 0.24], [h * 0.5, 0.2]]), 9, 1), at(x, PLOT, z), { tint: BLOCKS.honey });
  shop.put(satin, ballGeo(h * 0.32, 18), at(x, PLOT + h * 0.7, z), { tint: tone(BLOCKS.sage, Math.round(x * 3 + z), 0.2) });
}

/** The station beside the line: a platform under its roof, a long house, and a clock over that */
function station(shop: ReliefShop, wood: Paint, satin: Paint, x: number): void {
  const m = at(x, STREET, 50.7, Math.PI), look: HouseLook = { kind: "ridge", roof: BLOCKS.blue, body: BLOCKS.white }, house = at(x, PLOT, 56.2, Math.PI), face = (r: number, d: number, out: number, tint: Color3): void => { shop.put(satin, turn(new Profile([[0, r], [d, r], [d + 0.04, r - 0.05]]), 26, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(by(house, 0, 9.4, out)), { tint }); };
  shop.put(wood, eased(27, 0.62, 2.7, 0.08), m, { tint: BLOCKS.cream });
  for (let k = 0; k < 6; k++) pillar(shop, wood, by(m, (k - 2.5) * 4.6, 0.62, -0.6), 0.2, 2.7, BLOCKS.white);
  shop.put(wood, eased(26, 0.3, 3, 0.08), by(m, 0, 3.3, -0.5), { tint: BLOCKS.blue });
  shop.put(wood, eased(26.3, 0.16, 3.3, 0.05), by(m, 0, 3.18, -0.5), { tint: BLOCKS.white });
  toyHouse(shop, wood, house, 21, 5, 4.6, 1121, look);
  blockWall(shop, wood, house, 4, 11, 4.4, 1122, { course: 2.2, long: 4, paint: (s) => tone(s % 2 ? BLOCKS.white : BLOCKS.cream, s, 0.1) });
  hipped(shop, wood, by(house, 0, 11.1, 0), 4.6, 5, 3.4, BLOCKS.blue, 1123);
  face(1.5, 0.2, 2.2, BLOCKS.honey); face(1.25, 0.26, 2.2, BLOCKS.white);
  for (const [a, l, w] of [[0.9, 0.95, 0.14], [-1.2, 0.66, 0.2]]) shop.put(wood, box(w, l, 0.08), at(0, 0, 0, 0, 1, 1, 1, 0, a).multiply(by(house, 0, 9.4, 2.5)), { tint: DARK });
}

/** The tower that is still going up: walls as high as they have got, and the crane with the next block */
function risingTower(shop: ReliefShop, wood: Paint, satin: Paint, x: number, z: number): void {
  const m = at(x, PLOT, z, Math.PI + 0.06), w = 9, t = 1.7;
  for (const [ry, h, long] of [[180, 10.2, w], [90, 7.65, w - 0.1], [-90, 5.1, w - 0.1]]) blockWall(shop, wood, by(at(0, 0, 0, ry * DEG).multiply(m), 0, 0, w / 2 - t / 2), long, h, t, 1125 + ry, { course: 1.27, long: 2.8, paint: blockPaint });
  for (const [u, h] of [[-3.1, 3.8], [3.1, 2.55]]) blockWall(shop, wood, by(m, u, 0, w / 2 - t / 2), 2.7, h, t, 1130 + u, { course: 1.27, long: 2.7, paint: blockPaint });
  crane(shop, wood, at(x + 11.6, PLOT, z - 1, 0.1), 17, 9.6, 3.4, BLOCKS.red);
  for (const [k, [u, out]] of [[-7.5, 3], [-8.6, -1], [7, 6.4], [2.4, 7.4]].entries()) { if (k % 2) stack(shop, wood, satin, x + u, PLOT, z - out, 0.8, 1132 + k); else for (let j = 0; j < 3; j++) shop.put(wood, eased(2.4, 1.1, 1.3), at(x + u + 0.3 * j, PLOT + j * 1.1, z - out, k + j * 0.25), { tint: blockPaint(1136 + k * 5 + j) }); }
}

const design: MapDesign = {
  build({ scene }) {
    const shop = new ReliefShop(scene, "smrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.3, 0.42), satin = shop.stained("satin", 0.14, 0.5, 0.45);

    // ---- the board of squares
    const print = new Sheet(scene, "smrel_landSheet", 162, 2048), middle = new Sheet(scene, "smrel_compassSheet", (COMPASS + 0.1) * 2, 1024), tile = landGrain(), polish = { rings: 0.3, rough: 0.6, shine: 0.5, pick: true };
    sheetOfSquares(print, tile);
    compass(middle, tile);
    const ground = shop.sheeted("ground", print.done(), print.span, polish), tint = under(PALE.stain, GRAIN.light), board = oblong(-BOARD.x, BOARD.x, -BOARD.z, BOARD.z, 0.3);
    shop.veneer(ground, board, 0, PALE.cut, tint);
    shop.edge(ground, board, 0.008, 0.42, PALE.cut, tint);
    shop.veneer(shop.sheeted("compass", middle.done(), middle.span, polish), circle(COMPASS + 0.05), 0.012, PALE.cut, tint);
    heap(shop, wood, [board], 0, STREET - 0.1, { colour: () => BLOCKS.honey, bed: 0.7, seed: 1101 });

    // ---- the town's own board, its plots and what stands on them
    const coast = new Lay(106, 106, 1, townAt).over(0, 40, 0.05), bed = pale(4);
    for (const l of coast) sawnBoard(shop, wood, l, STREET, 0.5, PAVING, 0.14, between(PAVING, BLOCKS.white, 0.4));
    heap(shop, wood, coast, STREET - 0.44, SEA - 0.4, { colour: bed, bed: 0.62, seed: 1103 });
    PLOTS.forEach(({ x0, x1, z0, z1, colour, rows }, k) => {
      sawnBoard(shop, wood, oblong(x0, x1, z0, z1, 0.8), PLOT, 0.3, tone(colour, k, 0.1), 0.1, BLOCKS.white);
      rows?.forEach(([from, to, way, low, high], j) => terrace(shop, wood, satin, from, to, way, low, high, 1105 + k * 3 + j));
    });
    railway(shop, wood, 0, RAIL.x, RAIL.z, RAIL.r, STREET);
    train(shop, wood, satin, at(RAIL.engine, STREET + 0.22, RAIL.z, Math.PI), RAIL.cars, 1140);
    station(shop, wood, satin, 23);
    gateway(shop, wood, at(0, PLOT, 65.8, Math.PI), 13, 8.4, 3, [BLOCKS.white, BLOCKS.honey, BLOCKS.red]);
    rotunda(shop, wood, satin, at(0, PLOT, 79, Math.PI), 9, 8.6, BLOCKS.sage);
    risingTower(shop, wood, satin, 54, 73.4);
    // a green with its trees, and the quay with what was landed on it
    for (let k = 0; k < 13; k++) tree(shop, wood, satin, 88.6 + 7 * hash(k, 71), -28.4 + k * 2, 3 + 2.6 * hash(k, 72));
    for (let k = -9; k <= 9; k++) shop.put(satin, turn(new Profile([[0, 0.34], [0.5, 0.28], [0.62, 0.42], [0.8, 0.42], [0.92, 0.2]]), 14, 1), at(k * 8 + 2, STREET, TOWN.near + 1.6), { tint: BLOCKS.white });
    for (const [k, x] of [-70, -31, -12, 22, 55, 72].entries()) stack(shop, wood, satin, x, STREET, -52.6, 0.62, 1150 + k * 3);
    for (const m of MOLES) { pillar(shop, wood, at(m, STREET, -75.6), 0.7, 1.8, BLOCKS.white); shop.put(satin, ballGeo(0.8, 20), at(m, STREET + 2.5, -75.6), { tint: m < 0 ? BLOCKS.red : BLOCKS.blue }); }

    // ---- the sea, and other towns a long way off
    seaAndTable(shop, house, wood, townAt, SEA, {
      sky: [[0.98, 0.96, 0.9], [0.86, 0.92, 0.94], [0.7, 0.84, 0.92], [0.54, 0.73, 0.88], [0.41, 0.62, 0.82]], cloud: [1, 1, 0.98], clouds: 8,
      hills: [{ up: 5, rough: 9, colour: [0.74, 0.82, 0.9], flat: true }, { up: 2, rough: 8, colour: [0.88, 0.82, 0.72], flat: true }, { up: -0.6, rough: 5, colour: [0.66, 0.74, 0.68], flat: true }],
      sea: [{ up: -1, colour: [0.46, 0.77, 0.82] }, { up: -2.4, colour: [0.28, 0.62, 0.74] }, { up: -3.8, colour: [0.16, 0.47, 0.62] }],
    });
    fleet(shop, wood, satin, SEA, [[-56, -68, 0.2, 9, 0.3, stain(0.99, 0.96, 0.88)], [-8, -72, 0.2, 10, 2.9, stain(0.98, 0.86, 0.56)], [24, -66, 0.2, 7, 0.5, stain(0.62, 0.74, 0.86)], [60, -70, 0.2, 9, 2.6, stain(0.99, 0.96, 0.88)]]);
    finishSet(shop, house);
    return undo;
  },
};
export default design;
