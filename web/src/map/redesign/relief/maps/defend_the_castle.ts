// Defend the Castle as the campaign's map would have it: a white castle of toy blocks under blue cones, at the head of three great ramps. The ramps are
// boards sawn to a slope, with the sea a long way down between them; the castle stands over them on a bastion of blocks, its gate open, its keep behind.
// On isles behind the low ends lies the camp of whoever has come to take it, red tents and a tower on wheels.
// Layout (kept): map/tabs/defend_the_castle.ts. The ground is the map's own: nothing at the low ends, 10 m on the bastion and in the court. The drops
// between the ways up are colliders, as wide as they are, and so are the walls, the terrace at the back and the two towers before the gate; the gate is
// open and is walked through. Two levels ("Siege") seat men on what is drawn here (campaign/stagePresentation.ts): musketeers along the front walls at
// x 37.5, 15 m up within 12 m of the middle and 18 m beyond; a king and four fencers on either wing of the terrace, 14 m up.
import type { Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { HeightField } from "../../../terrain";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, ballGeo, box, hash, housePaints, rgb, room, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { by, tone } from "../joinery";
import { Lay, outside } from "../lay";
import { arched, banner, pennant } from "../masonry";
import { BURNT } from "../scenery";
import { BLOCKS, blockWall, boardTop, eased, heap, oblong, prism } from "../storeys";
import { GRAIN, cut, finishSet, fleet, landGrain, seaAndTable } from "../table";
import { archBlock, blockTower, crest, dye, inlay, isle, kerb, light, onIsle, pale, paved, siegeTower, sunken, teeth, tent, toyHouse, turret, vault, walled, type Isle } from "../toybox";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** The last of the day: a low gold lamp on the left, on every wall that looks down the ramps */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.88, 0.68), lampPower: 1.34, fill: rgb(0.88, 0.88, 1.14), fillPower: 0.64, sun: { up: 36, turn: 150 } };
/** How far down the sea lies, and the bench under it */
const SEA = -10, BENCH = -18;
/** Deep right up to the walls */
const DEEP = [stain(0.33, 0.64, 0.73), stain(0.22, 0.52, 0.67), stain(0.155, 0.42, 0.59), stain(0.11, 0.33, 0.5), stain(0.08, 0.25, 0.42), stain(0.055, 0.19, 0.34)];
/** The sheet, the ramps' foot and head and how high they climb, and the drops cut into it on either side of the middle (map/tabs/defend_the_castle.ts) */
const SHEET = { x0: -60, x1: 64, z: 30 }, RAMP = { x0: -22, x1: 14, high: 10 }, DROPS: Array<[x0: number, x1: number, z0: number, z1: number]> = [[-90, -20, 8, 15], [-22, 14, 5, 16], [-90, 14, 26, 60]];
/** How far a way's board reaches past its edge, for the blocks that stand along it; and where the ways end and the bastion begins */
const KERB = 0.6, HEAD = RAMP.x1 - KERB;
/** The castle: its front and how thick its walls are, the gate's half width, how high its walls stand and where they step up, the terrace and the keep on it */
const WALL = { x: 36, thick: 3, gate: 4, post: 6.2, step: 12, low: 15, high: 18 }, TERRACE = { x: 54, top: 14 }, KEEP = { z: 8.6, x1: 63.4, top: 25 }, POLES = { x: 29, z: 12, top: 20.4 };
const PALE = { stain: stain(0.95, 0.93, 0.88), cut: cut(0.08, 1.5, [0, 0], 70) };
/** The castle's blocks, white and a few of them grey or cream; the bastion's under it, browner; the ramps' planks */
const MIST = stain(0.78, 0.82, 0.86), SAND = stain(0.84, 0.7, 0.5), OAK = stain(0.78, 0.6, 0.4), TEAK = stain(0.68, 0.49, 0.32);
const white = (seed: number): Color3 => { const q = hash(seed, 81); return tone(q < 0.56 ? BLOCKS.white : q < 0.78 ? BLOCKS.cream : q < 0.93 ? MIST : BLOCKS.honey, seed, 0.1); };
const brown = (seed: number): Color3 => { const q = hash(seed, 81); return tone(q < 0.42 ? SAND : q < 0.68 ? BLOCKS.honey : q < 0.88 ? BLOCKS.cream : MIST, seed, 0.14).scale(0.94); };
const CASTLE = { course: 1.65, long: 3.4, paint: white, pick: true }, DRUMS: [Color3, Color3] = [BLOCKS.white, tone(BLOCKS.cream, 2, 0)];
const ISLES: Isle[] = [
  { x: -44, z: 45, r: 10, deep: 0.72, h: -3.4, way: 0.12, stacks: 0 }, { x: -20, z: 50, r: 6.4, h: -4.4, way: -0.3, stacks: 0 }, { x: -80, z: 14, r: 8, h: -4.6, way: 0.3, stacks: 0 }, { x: -78, z: -18, r: 7, h: -5.4, way: -0.2, stacks: 0 },
  { x: 18, z: 52, r: 8, deep: 0.8, h: -3, way: 0.2, stacks: 0 }, { x: -30, z: -50, r: 6, h: -7, way: 0.4 }, { x: 34, z: -54, r: 6.4, h: -6.6, way: -0.3 }, { x: 88, z: 26, r: 7, h: -4, way: 0.5, stacks: 2 }, { x: 84, z: -28, r: 6, h: -5.4, way: 0.1 },
];

const inDrop = (x: number, z: number, less: number): number => Math.max(...DROPS.map(([x0, x1, z0, z1]) => -outside(x - (x0 + x1) / 2, Math.abs(z) - (z0 + z1) / 2, (x1 - x0) / 2 - less, (z1 - z0) / 2 - less, 0.05)));
const wayAt = (x: number, z: number): number => Math.min(-outside(x - (SHEET.x0 + HEAD) / 2, z, (HEAD - SHEET.x0) / 2, SHEET.z, 0.3), -inDrop(x, z, KERB));
const bastionAt = (x: number, z: number): number => -outside(x - (HEAD + SHEET.x1) / 2, z, (SHEET.x1 - HEAD) / 2, SHEET.z, 0.3);
const inland = (x: number, z: number): number => Math.max(wayAt(x, z), bastionAt(x, z), ...ISLES.map((i) => onIsle(i, x, z)));

/** What is let into the ground: planks along the low ends and across the ramps, flags in the castle, and a blue way from the ramp's head to the keep's door */
function lettered(print: Sheet): void {
  const tile = landGrain(), to = (c: Color3): string => dye(PALE.stain, c), plate = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ways: Array<[z0: number, z1: number, foot0: number, foot1: number]> = [[-8.6, 8.6, -5.6, 5.6], [14.4, 26.6, 15.4, 26.6], [-26.6, -14.4, -26.6, -15.4]], boards: Pt[][][] = [[], [], []], treads: Pt[][][] = [[], [], []];
  ways.forEach(([z0, z1, f0, f1], w) => {
    const rows = Math.round((z1 - z0) / 1.7), t = (z1 - z0) / rows;
    for (let j = 0; j < rows; j++) for (let x = SHEET.x0, k = 0; x < RAMP.x0 - 0.01; k++) { const s = w * 97 + j * 13 + k, l = Math.min(RAMP.x0 - x, (7 + 5 * hash(s, 41)) * (k || j % 2 ? 1 : 0.5)), e = RAMP.x0 - x - l < 2.6 ? RAMP.x0 : x + l; boards[Math.floor(hash(s, 43) * 3)].push(plate(x, e, z0 + j * t, z0 + (j + 1) * t)); x = e; }
    for (let k = 0; k < 24; k++) { const step = (RAMP.x1 - RAMP.x0) / 24, x = RAMP.x0 + k * step; treads[Math.floor(hash(k + w * 31, 44) * 3)].push(plate(x, x + step, f0, f1)); }
  });
  inlay(print, tile, [{ cells: boards[0], dye: to(between(PALE.stain, BLOCKS.cream, 0.5)) }, { cells: boards[1], dye: to(BLOCKS.cream) }, { cells: boards[2], dye: to(between(BLOCKS.cream, BLOCKS.honey, 0.22)) }, ...[OAK, between(OAK, BLOCKS.honey, 0.45), between(OAK, TEAK, 0.5)].map((c, k) => ({ cells: treads[k], run: 90 * DEG, dye: to(c), seam: 0.16 }))]);
  // flags, a joint never over a joint
  const flags: Pt[][][] = [[], [], [], []], deep = 2.5;
  for (let j = 0, z = -SHEET.z; z < SHEET.z - 0.01; z += deep, j++) for (let x = RAMP.x1 - 1, k = 0; x < SHEET.x1; k++) { const s = j * 41 + k, l = (2.6 + 2.6 * hash(s, 45)) * (k || j % 2 ? 1 : 0.5); flags[[0, 0, 0, 1, 1, 1, 2, 3][Math.floor(hash(s, 46) * 8)]].push(plate(x, Math.min(SHEET.x1, x + l), z, z + deep)); x += l; }
  inlay(print, tile, [{ cells: flags[0] }, { cells: flags[1], run: 90 * DEG, dye: to(between(BLOCKS.cream, PALE.stain, 0.3)) }, { cells: flags[2], dye: to(between(MIST, PALE.stain, 0.45)) }, { cells: flags[3], run: 90 * DEG, dye: to(between(BLOCKS.cream, BLOCKS.honey, 0.25)) }]);
  const x0 = RAMP.x1 + 0.6, x1 = TERRACE.x + 1, cloth = between(BLOCKS.blue, PALE.stain, 0.25), n = 9, step = (x1 - x0) / n;
  inlay(print, tile, [
    { cells: [plate(x0, x1, -2.7, 2.7)], dye: to(BLOCKS.honey), anew: true, seam: 0.14 }, { cells: [plate(x0 + 0.4, x1, -2.2, 2.2)], dye: to(cloth), anew: true, seam: 0.12 },
    { cells: Array.from({ length: n }, (_, k): Pt[] => { const x = x0 + (k + 0.5) * step; return [[x - 1.5, 0], [x, -1.3], [x + 1.5, 0], [x, 1.3]]; }), dye: to(BLOCKS.white), anew: true, seam: 0.1 },
  ]);
}

/** The gate: a post either side, a block with a round way through it across them, the grating drawn up into its head */
function gate(shop: ReliefShop, wood: Paint, satin: Paint): void {
  const { x, thick, gate: half, post } = WALL, mid = x + thick / 2, m = at(mid, RAMP.high, 0, -90 * DEG), r = half - 0.35;
  for (const s of [-1, 1]) {
    const p = by(m, (s * (half + post)) / 2, 0, 0);
    blockWall(shop, wood, p, post - half, 9.9, thick + 0.3, 1105 + s, { ...CASTLE, long: 3 });
    turret(shop, wood, satin, by(p, 0, 9.9, 0), 1.05, 0.6, { roof: 4.4, drums: DRUMS });
  }
  prism(shop, wood, by(m, 0, 4.2, 0), archBlock(half * 2, r + 1.7, r), thick - 0.3, between(BLOCKS.cream, BLOCKS.honey, 0.55), { scorch: 0.1 });
  for (const s of [-1, 1]) vault(shop, wood, by(m, 0, 4.2, s * (thick / 2 - 0.1)), { half: r, rise: r, thick: 0.72, deep: 0.36, n: 11, paint: (k) => tone(k % 2 ? BLOCKS.white : BLOCKS.blue, k, 0.1), key: BLOCKS.honey });
  shop.put(wood, eased(half * 2, 0.4, thick + 0.4), by(m, 0, 5.9 + r, 0), { tint: BLOCKS.honey });
  for (const s of [-1, 1]) teeth(shop, wood, m, -half, half, 6.3 + r, s * (thick / 2 - 0.2), [1, 0.95, 0.7], [BLOCKS.white, MIST]);
  for (let k = -3; k <= 3; k++) shop.put(wood, box(0.2, 3.1, 0.2), by(m, k * 0.98, 5.6, 0.2), { tint: BURNT });
  for (const v of [6.1, 7.2]) shop.put(wood, box(r * 2, 0.2, 0.16), by(m, 0, v, 0.2), { tint: BURNT });
  crest(shop, wood, satin, by(m, 0, 6 + r, thick / 2 + 0.1), 1.25, BLOCKS.blue);
}

/** The keep in the middle of the terrace: four walls, a turret on each corner, and out of the midst of it a great round tower */
function keep(shop: ReliefShop, wood: Paint, satin: Paint): void {
  const { z, x1, top } = KEEP, x0 = TERRACE.x + 0.05, mid = (x0 + x1) / 2, front = at(x0, RAMP.high, 0, -90 * DEG), near = at(mid, TERRACE.top, -z, Math.PI);
  walled(shop, wood, [x0, x1, -z, z], RAMP.high, top, 1.6, 1110, { ...CASTLE, course: 1.9, long: 4 });
  paved(shop, wood, at(mid, 0, 0, 90 * DEG), z * 2 - 1, x1 - x0 - 1, top, 1112, { rows: 3, paint: white });
  for (const [m, w] of [[front, z * 2], [near, x1 - x0], [at(mid, TERRACE.top, z, 0), x1 - x0]] as const) teeth(shop, wood, m, -w / 2 + 1.6, w / 2 - 1.6, top - (m === front ? RAMP.high : TERRACE.top), -0.4, [1.25, 1.1, 0.8], [BLOCKS.white, MIST]);
  // its door, shut; windows over it, and between them the long banners
  prism(shop, wood, front, arched(5, 6.2), 0.5, BLOCKS.honey, { scorch: 0.06 }); prism(shop, wood, by(front, 0, 0, 0.12), arched(4, 5.6), 0.5, BLOCKS.blue.scale(0.62), { scorch: 0.06 });
  for (const u of [-0.45, 0.45]) shop.put(satin, ballGeo(0.2, 12), by(front, u, 2.4, 0.46), { tint: BLOCKS.honey });
  crest(shop, wood, satin, by(front, 0, 9.2, 0.05), 1.7, BLOCKS.blue);
  for (const s of [-1, 1]) { banner(shop, wood, front, s * 4.3, 5.4, 0.2, 1.9, 7.4, BLOCKS.blue, BLOCKS.white); light(shop, wood, by(front, s * 6.6, 5.6, 0), 1, 2.4); light(shop, wood, by(front, s * 6.6, 10.4, 0), 1, 2.4); }
  for (const u of [-2.4, 0, 2.4]) light(shop, wood, by(near, u, 5, 0), 0.95, 2.6);
  for (const u of [-4.4, 0, 4.4]) for (const v of [5.4, 10.4]) light(shop, wood, at(x1, RAMP.high + v, u, 90 * DEG), 1, 2.4);
  for (const [x, s, h] of [[x0 + 0.5, -1, 10], [x0 + 0.5, 1, 12], [x1 - 0.5, -1, 9], [x1 - 0.5, 1, 14]]) turret(shop, wood, satin, at(x, 19.5, s * (z - 0.4), -90 * DEG), 1.75, h, { roof: 5.6, drums: DRUMS, taper: 3, lights: [[0, h - 2.6], [-90, h - 2.6]] });
  const high = turret(shop, wood, satin, at(mid + 0.4, top - 0.2, 0, -90 * DEG), 3.3, 8.6, { roof: 8.4, drums: DRUMS, lights: [[0, 4.6], [-90, 4.6], [0, 1.4]], drum: 2.9 });
  pennant(shop, wood, at(mid + 0.4, top - 0.2 + high, 0, Math.PI), 2.6, 2.8, BLOCKS.honey);
}

const design: MapDesign = {
  build({ scene, height }) {
    const shop = new ReliefShop(scene, "dcrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.3, 0.42), satin = shop.stained("satin", 0.14, 0.5, 0.45);
    const plan = floorBeingLaid(), high: HeightField = (x) => height(x, 0), foot = SEA - 0.4;
    if (plan) plan.grid = 1;

    // ---- the three ways up, each a heap of boards sawn off to its slope, blocks laid along both its edges
    const print = new Sheet(scene, "dcrel_landSheet", 130, 2048), tint = under(PALE.stain, GRAIN.light);
    lettered(print);
    const ground = shop.sheeted("ground", print.done(), print.span, { rings: 0.3, rough: 0.6, shine: 0.5, pick: true });
    const loops = boardTop(shop, ground, new Lay(66, 32, 1, wayAt), high, PALE), bed = pale(6);
    heap(shop, wood, loops, high, foot, { colour: bed, bed: 0.95, seed: 1101 });
    for (const s of [-1, 1]) {
      const inner: Pt[] = [[-60, 8.3], [-21.7, 8.3], [-21.7, 5.3], [13.7, 5.3], [13.7, 15.7], [-21.7, 15.7], [-21.7, 14.7], [-60, 14.7]], outer: Pt[] = [[-60, 26.3], [13.7, 26.3], [13.7, 29.8]];
      for (const [k, run] of [inner, outer].entries()) kerb(shop, wood, run.map(([x, z]): Pt => [x, s * z]), high, 1200 + k * 400 + s * 1000, { paint: (q) => (q % 5 ? white(q) : tone(BLOCKS.red, q, 0.1)) });
    }

    // ---- the bastion, and the castle on it
    const floor = oblong(HEAD, SHEET.x1, -SHEET.z, SHEET.z, 0.3), look = { course: 2.45, long: 5, paint: brown, pick: true };
    shop.veneer(ground, floor, RAMP.high, PALE.cut, tint);
    shop.edge(ground, floor, RAMP.high + 0.008, 0.42, PALE.cut, tint);
    walled(shop, wood, [HEAD, SHEET.x1, -SHEET.z, SHEET.z], foot, RAMP.high - 1, 2, 1115, look, "nfr");
    // (dark between the blocks, and nothing to be seen or clicked through them)
    shop.put(wood, box(SHEET.x1 - HEAD - 0.5, RAMP.high - 0.8 - foot, SHEET.z * 2 - 0.5), at((HEAD + SHEET.x1) / 2, foot, 0), { tint: BURNT, pick: true });
    for (const s of [-1, 1]) for (const [z, w] of [[10.5, 10.6], [28.1, 3.8]]) blockWall(shop, wood, at(HEAD + 1, foot, s * z, -90 * DEG), w, RAMP.high - 1 - foot, 2, 1117 + s * w, look);
    walled(shop, wood, [HEAD - 0.12, SHEET.x1 + 0.12, -SHEET.z - 0.12, SHEET.z + 0.12], RAMP.high - 1, RAMP.high - 0.07, 1.4, 1118, { course: 1, long: 4.4, paint: (s) => tone(s % 2 ? BLOCKS.white : BLOCKS.cream, s, 0.08), pick: true });

    const mid = WALL.x + WALL.thick / 2, side = SHEET.z - WALL.thick / 2;
    gate(shop, wood, satin);
    for (const s of [-1, 1]) {
      // (a wall's face toward the ramps, from one place to another along it; then the side of the court, lower along its middle)
      const face = (z0: number, z1: number, top: number, seed: number): void => {
        const m = at(mid, RAMP.high, (s * (z0 + z1)) / 2, -90 * DEG), w = z1 - z0, h = top - RAMP.high;
        blockWall(shop, wood, m, w, h, WALL.thick, seed, CASTLE);
        teeth(shop, wood, m, -w / 2 + 0.2, w / 2 - 0.2, h, WALL.thick / 2 - 0.34, [1.15, 1.05, 0.7], [BLOCKS.white, MIST]);
      };
      face(WALL.post, WALL.step, WALL.low, 1120 + s); face(WALL.step, SHEET.z - 0.4, WALL.high, 1123 + s);
      const front = at(WALL.x, RAMP.high, s * 19.5, -90 * DEG);
      for (const u of [-4.6, 4.6]) banner(shop, wood, front, u, 1.5, 0.12, 1.8, 5.4, BLOCKS.blue, BLOCKS.white);
      for (const u of [-2, 0, 2]) light(shop, wood, by(front, u, 3, 0.02), 0.62, 1.8);
      for (const [x0, x1, top] of [[39, 44, WALL.high], [44, 52, WALL.low], [52, 62, WALL.high]]) {
        const m = at((x0 + x1) / 2, RAMP.high, s * side, s < 0 ? Math.PI : 0);
        blockWall(shop, wood, m, x1 - x0, top - RAMP.high, WALL.thick, 1126 + s * 2 + x0, CASTLE);
        teeth(shop, wood, m, -(x1 - x0) / 2 + 0.2, (x1 - x0) / 2 - 0.2, top - RAMP.high, WALL.thick / 2 - 0.34, [1.15, 1.05, 0.7], [BLOCKS.white, MIST]);
      }
      // round towers at the corners, up out of the sea; the one nearest whoever looks on is low and open, so that it hides no one before the wall
      if (s < 0) { turret(shop, wood, satin, at(38.8, foot, -29.4, -90 * DEG), 2.75, 18.9 - foot, { drums: DRUMS, drum: 3 }); pennant(shop, wood, at(38.8, 19.6, -29.4, Math.PI), 3, 2.4, BLOCKS.blue); }
      else turret(shop, wood, satin, at(38.8, foot, 29.4, -90 * DEG), 2.75, 24.4 - foot, { roof: 8, drums: DRUMS, drum: 3.1, lights: [[0, 21 - foot], [-90, 21 - foot]] });
      turret(shop, wood, satin, at(62.4, foot, s * 28.8, -90 * DEG), 3.3, (s < 0 ? 22 : 26) - foot, { roof: 8, drums: DRUMS, drum: 3.2, lights: [[0, (s < 0 ? 18.6 : 22.4) - foot]] });
      // the terrace's wing: shut doors along its foot, a walk on it, windows and a parapet at its back
      const wing = at(TERRACE.x, RAMP.high, (s * (KEEP.z + 27)) / 2, -90 * DEG), long = 27 - KEEP.z, deep = SHEET.x1 - TERRACE.x, rear = by(wing, 0, 0, -deep, Math.PI);
      blockWall(shop, wood, by(wing, 0, 0, -0.8), long, 3.6, 1.6, 1130 + s, { ...CASTLE, course: 1.8 });
      blockWall(shop, wood, by(rear, 0, 0, -0.8), long, 3.6, 1.6, 1139 + s, { ...CASTLE, course: 1.8 });
      for (let k = 0; k < 4; k++) light(shop, wood, by(rear, (k - 1.5) * 4.4, 0.9, 0.02), 0.8, 1.6);
      teeth(shop, wood, rear, -long / 2 + 0.3, long / 2 - 0.3, TERRACE.top - RAMP.high, -0.34, [1.15, 1.05, 0.7], [BLOCKS.white, MIST]);
      paved(shop, wood, by(wing, 0, 0, -deep / 2), long, deep, TERRACE.top - RAMP.high, 1133 + s, { paint: (q, row) => (row ? white(q) : BLOCKS.honey), pick: true });
      shop.put(wood, eased(long, 0.4, deep - 0.4), by(wing, 0, 3.05, -deep / 2), { tint: SAND.scale(0.6), pick: true });
      for (let k = 0; k < 4; k++) { const leaf = by(wing, (k - 1.5) * 4.4, 0, 0); prism(shop, wood, leaf, arched(2.3, 3.2), 0.24, BLOCKS.honey, { scorch: 0.05 }); prism(shop, wood, by(leaf, 0, 0, 0.1), arched(1.8, 2.9), 0.24, tone(BLOCKS.blue, k, 0.1).scale(0.62), { scorch: 0.05 }); }
      // the towers before the gate
      const pole = at(POLES.x, RAMP.high, s * POLES.z, -90 * DEG), up = blockTower(shop, wood, pole, 2.9, POLES.top - RAMP.high, 1136 + s, { roof: 3.8, tint: BLOCKS.blue, paint: white, trim: BLOCKS.honey, course: 1.7, long: 2.9, pick: true });
      banner(shop, wood, pole, 0, 3.4, 1.55, 1.5, 5.6, BLOCKS.blue, BLOCKS.white);
      pennant(shop, wood, at(POLES.x, RAMP.high + up, s * POLES.z, Math.PI), 2, 2, BLOCKS.honey);
    }
    keep(shop, wood, satin);

    // ---- the sea, the evening, and on the isles the camp and a hamlet
    sunken(BENCH, () => seaAndTable(shop, house, wood, inland, SEA, {
      sky: [[1, 0.92, 0.76], [1, 0.84, 0.68], [0.96, 0.77, 0.69], [0.85, 0.76, 0.77], [0.64, 0.7, 0.82]], cloud: [1, 0.93, 0.84], clouds: 7,
      hills: [{ up: 5, rough: 12, colour: [0.74, 0.69, 0.78], steep: true }, { up: 1.4, rough: 8, colour: [0.86, 0.68, 0.56] }, { up: -2, rough: 6, colour: [0.6, 0.56, 0.5] }],
      sea: [{ up: -6.2, colour: [0.62, 0.7, 0.74] }, { up: -8, colour: [0.34, 0.55, 0.68] }, { up: -9.8, colour: [0.18, 0.4, 0.57] }],
    }, DEEP));
    ISLES.forEach((i, k) => isle(shop, wood, satin, i, SEA, pale(k * 5), 1140 + k));
    const on = (k: number, dx: number, dz: number, way = Math.PI) => at(ISLES[k].x + dx, ISLES[k].h, ISLES[k].z + dz, way);
    siegeTower(shop, wood, on(0, 4.4, 0.4, Math.PI - 0.7), 3.8, 7.4, BLOCKS.red, 1160);
    for (const [k, dx, dz, r, h] of [[0, -1.6, -2, 2, 4.4], [0, -5.4, 1.4, 1.7, 3.8], [1, -1.4, -1, 2.1, 4.6], [1, 2, 1.6, 1.5, 3.4], [2, -2, 1.6, 2.4, 5.2], [2, 2.6, -2, 1.8, 4], [2, 1.8, 3, 1.5, 3.4], [3, -1, 0.6, 2.2, 4.8], [3, 2.4, -2, 1.5, 3.3]]) tent(shop, wood, satin, on(k, dx, dz, Math.PI + dx * 0.1), r, h, BLOCKS.red);
    for (const [k, [dx, dz, w, h]] of [[-3.6, -1.4, 4.4, 3.4], [1.2, 0.8, 4.8, 5.4], [4.4, -1.8, 3.6, 3]].entries()) toyHouse(shop, wood, on(4, dx, dz, Math.PI + dx * 0.06), w, 3.8, h, 1170 + k, { roof: BLOCKS.blue, body: BLOCKS.white });
    fleet(shop, wood, satin, SEA, [[-66, 40, 0.2, 9, 0.5, stain(0.8, 0.5, 0.4)], [-56, -46, 0.2, 9, 0.3, stain(0.8, 0.5, 0.4)], [4, -52, 0.2, 10, 2.7, stain(0.99, 0.96, 0.88)], [44, 50, 0.2, 8, 2.9, stain(0.62, 0.74, 0.86)]]);
    finishSet(shop, house);
    return undo;
  },
};
export default design;
