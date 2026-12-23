// The lie of the land of the Ancient Sandbox as it is carved: a great green island on cliffs of red earth. Its turf lies on a board of ochre rock and swells
// into a broad low crown in the middle of the field, where the armies meet, with a hill under the front of either of them; two roads of clay
// let into the turf come down either side from the foot of the mountain, past the hamlets and the ruins, to a stair in the cliffs. Halfway down those lie lower
// lawns, where no one fights. Everything built stands level. Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts): what the set is cut by (relief/maps/ancient_sandbox.ts) and how
// high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost, the lower lawns' and the rock's; the field's turf is at 0 where nothing swells, the road `road` under the turf beside it */
export const LEVEL = { sea: -6, low: -3, rock: -0.45, road: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 78, step: 1 };
const STEP = 0.5;

/** The field as the old look has it, a round-cornered oval, m either side along x and z (map/tabs/ancient_sandbox.ts `RIM`); the strips the armies are set down on, which run out past it; and the mountain's foot */
const RIM = { a: 54, b: 48 }, STRIP = { x: 61, z: 20 }, FOOT = { x: 0, z: 41, r: 10 };
/** The lower lawns: x, z and how far each reaches */
const LAWNS: Array<[number, number, number]> = [[-63, -28, 13], [-49, -47, 11], [30, -54, 10], [51, -43, 13], [67, -28, 10], [66, 26, 12], [53, 43, 8], [-61, 30, 12.5], [-45, 46, 7]];
/** Rocks standing off it in the sea */
export const ISLETS: Array<[number, number, number]> = [[-85, 47, 5.5], [85, 52, 6], [-93, -3, 4], [91, -12, 4.5], [-30, -77, 4.5], [70, -66, 5]];

/** The roads, from the round place before the mountain down the left side to the stair in the cliff there, and down the right side and through the ruined gate to the other; and a way off each to the doors of the houses along the front */
export const ROADS: Pt[][] = ([
  [[0, 28.2], [-8, 27], [-16, 24.4], [-25, 24], [-32, 27.2], [-37.6, 26], [-41.4, 20], [-41.9, 13], [-40.7, 5], [-41.2, -5], [-41.4, -14], [-43.8, -20.4], [-48.8, -23.4], [-56, -24.6]],
  [[0, 28.2], [8, 26.8], [15, 23.8], [24, 23.2], [31.4, 22.4], [37.4, 18.4], [40.6, 10], [40.9, 2], [40.5, -6], [41, -14], [40.4, -20], [37.4, -25.4], [32, -28.8], [31, -33], [31.4, -38], [33.4, -47]],
  [[-43.6, -20], [-43.4, -27.2], [-39, -33], [-31.4, -34.9], [-24.4, -35.4]],
  [[33.6, -28], [26.4, -31.4], [21.4, -36]],
] as Pt[][]).map((run) => flowing(run, 4));
const ROAD_HALF = 1.45;
/** Where they widen: before the mountain, and before those doors; x, z, how far about */
const PLACES: Array<[number, number, number]> = [[0, 27, 4.4], [-24.4, -35.3, 2.4], [21.6, -36.4, 2.4]];

/** What the ground swells into: the middle of each, how high it stands, how far it reaches along x and z. Each has run out by itself before anything that is built */
const HILLS: Array<[number, number, number, number, number]> = [[2, -6, 2.3, 25, 21], [-28.5, -4, 1.15, 12, 15], [28.5, 4, 1.05, 11.5, 14], [-13, 15, 0.6, 13, 8], [15, -26, 0.55, 14, 8]];
/** Where things stand, x, z and how far about: level */
const BUILT: Array<[number, number, number]> = [[-47, 4, 8.2], [-47, 14.2, 2.6], [-45.8, -14.1, 2.6], [-43.6, 23.1, 1.8], [-43, 30.6, 5.4], [-35.6, 21.6, 5.4], [-24, 36, 10.4], [0, 41, 11], [23, 36, 11.4], [35, 25, 2.4], [42.4, 32.6, 5], [45.2, 26.5, 2.4], [44, 21, 2.6], [45.8, 14.2, 1.8], [46.6, -8, 8], [47, -18, 2.6], [43.6, -23.4, 2.2], [42.6, -30.5, 5.6], [31, -33, 3.8], [-35, -25, 2.4], [-38, -30, 3.2], [-43, -34, 3]];

/** What stands so near the edge that the turf must run out under it: x, z, how far about */
const BRINK: Array<[number, number, number]> = [[43, 34, 2.8], [45, -31, 3.1], [-45, 31, 3.1], [-43, -34, 2.8]];
const brink = (x: number, z: number): number => BRINK.reduce((d, [a, b, r]) => Math.min(d, Math.hypot(x - a, z - b) - r), 99);

/** How far outside the old field's oval a place lies, m, near enough */
function past(x: number, z: number): number {
  const q = Math.cbrt((Math.abs(x) / RIM.a) ** 3 + (Math.abs(z) / RIM.b) ** 3);
  return q < 0.01 ? -RIM.b : Math.hypot(x, z) * (1 - 1 / q);
}
/** How far in from the edge of the high ground a place lies, m; less than nothing past it. Whatever that edge does, there is rock under the old field, the strips and the mountain */
function highAt(x: number, z: number): number {
  const wx = x + rough(x * 0.05 + 9, z * 0.05, 1386) * 9, wz = z + rough(x * 0.05 + 61, z * 0.05, 1387) * 9;
  const d = melt(melt(past(wx, wz) - 2.6, outside(wx, wz, STRIP.x + 1.8, STRIP.z + 2.2, 8), 8), Math.hypot(wx - FOOT.x, wz - FOOT.z - 3) - 12.5, 6);
  const must = Math.min(past(x, z), outside(x, z, STRIP.x, STRIP.z, 0.5), Math.hypot(x - FOOT.x, z - FOOT.z) - FOOT.r, brink(x, z) - 0.7);
  return -Math.min(d + rough(x * 0.17, z * 0.17, 1388) * 2.8, must - 1.3);
}
/** The same for the lower lawns */
function lowAt(x: number, z: number): number {
  const wx = x + rough(x * 0.06 + 3, z * 0.06, 1389) * 9, wz = z + rough(x * 0.06 + 40, z * 0.06, 1390) * 9;
  let d = 99;
  for (const [a, b, r] of LAWNS) d = melt(d, Math.hypot(wx - a, wz - b) - r, 5);
  return -(d + rough(x * 0.19, z * 0.19, 1391) * 2.6);
}
export const isleAt = (x: number, z: number): number => ISLETS.reduce((d, [a, b, r]) => Math.max(d, r - Math.hypot(x - a, z - b) - 2.2 * (noise(x * 0.24, z * 0.24, 1392) - 0.5)), -99);
/** How far inland a place lies, on whichever board; less than nothing at sea */
export const inland = (x: number, z: number): number => Math.max(highAt(x, z), lowAt(x, z), isleAt(x, z));

/** How far off the roads a place lies, less than nothing on one, wider here and narrower there (in the middle of the field, far from all of them, only that) */
const offRoad = (x: number, z: number): number => ((x / 30) ** 2 + ((z + 5) / 22) ** 2 < 1 ? 5 : PLACES.reduce((d, [a, b, r]) => melt(d, Math.hypot(x - a, z - b) - r, 2), offLines(ROADS, x, z) - ROAD_HALF - rough(x * 0.13, z * 0.13, 1342) * 0.8));

function hillsAt(x: number, z: number, edge: number): number {
  if (edge <= 0) return 0;
  let h = 0, clear = z + 36.6;
  const wx = x + (noise(x * 0.05, z * 0.05, 1393) - 0.5) * 3, wz = z + (noise(x * 0.05 + 11, z * 0.05, 1394) - 0.5) * 3;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, r] of BUILT) clear = Math.min(clear, Math.hypot(x - a, z - b) - r);
  return (h + 0.24 * noise(x * 0.07, z * 0.07, 1395)) * ease(clear / 4.5) * ease(edge / 5);
}

export interface SandboxLand {
  /** How far in from its edge a place on each board lies, m: the rock of the field, its turf, the road; the rock halfway down the cliffs, and the turf on that */
  shore: Lay; turf: Lay; road: Lay; low: Lay; lawn: Lay;
  /** How far the turf has swollen, m; and the ground as the men walk it */
  hills: Lay; high: Lay;
  /** The outlines of the rock, above and below */
  coast: Pt[][]; ledge: Pt[][];
}

let made: SandboxLand | null = null;
export function land(): SandboxLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, highAt).mend(30);
  // (the lower rock runs in under the upper where the two are near, so that no hole is left between them)
  const low = new Lay(hx, hz, step, (x, z, o) => { const l = lowAt(x, z); return l < -7 ? l : -melt(-l, Math.max(-0.3 - shore.at[o], -7 - l), 5); }).mend(30);
  const in1 = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < 0 ? shore.at[o] : Math.max(shore.at[o] - 1.3 - 1.5 * noise(x * 0.16, z * 0.16, 1396), 0.6 - brink(x, z)))), way = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? 9 : offRoad(x, z)));
  const turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(in1.at[o], way.at[o])).mend(8);
  // (the road goes a little way under the turf, and out over the rock to where the stairs go down)
  const road = new Lay(hx, hz, step, (_x, _z, o) => Math.min(shore.at[o] - 0.5, 0.35 - way.at[o]));
  const lawn = new Lay(hx, hz, step, (x, z, o) => Math.min(low.at[o] - 1.2 - 1.2 * noise(x * 0.18, z * 0.18, 1397), 2.4 - shore.at[o]));
  const hills = new Lay(hx, hz, step, (x, z, o) => hillsAt(x, z, in1.at[o]));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), l = low.read(x, z);
    let y = LEVEL.sea;
    const lay = (d: number, top: number): void => { if (d > -STEP) y += (top - y) * ease(1 + d / STEP); };
    lay(l, LEVEL.low);
    if (s <= -STEP) return y;
    lay(s, LEVEL.rock);
    const h = hills.read(x, z);
    lay(road.read(x, z), h - LEVEL.road); lay(turf.read(x, z), h);
    return y;
  });
  return (made = { shore, turf, road, low, lawn, hills, high, coast: shore.over(0), ledge: low.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
