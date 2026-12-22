// The lie of the castle's land as it is carved: a thick board of turf on a board of sand, the roads let into the turf as boards of their own that go with
// it over its low hills, a plinth of stone under the castle, and the old pond a bay of the sea. The castle, the cottages and the bay's shore stand level.
// Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts): what the set is cut by (relief/maps/medieval_2.ts) and how high the ground stands,
// for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, melt, noise, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost, the sand's and the plinth's; the turf's edge is at 0, and a road lies `road` under the turf beside it */
export const LEVEL = { sea: -1.5, sand: -0.45, stone: 0.22, road: 0.13 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;

// ---- the map's own numbers (map/tabs/medieval_2.ts) ------------------------------------------------------------------------------

/** The water that drowns a man: x, z and how far each circle of it reaches */
const BAY: Array<[number, number, number]> = [[-28, -41, 4.5], [-20, -40, 6.4], [-12, -40, 6.4], [-4, -40, 6.4], [4, -40, 6.4], [12, -40, 6.4], [20, -41, 4.5]];
/** The gate's middle */
export const GATE: Pt = [-10, 25];
/** The castle's plan: its curtain walls (middle, half across, half deep), its round towers (middle, half across) and the hall with the keep in it */
export const WALLS: Array<[number, number, number, number]> = [[-22.25, 27, 5.75, 2.8], [2.25, 27, 5.75, 2.8], [-33.5, 25.4, 5.5, 2.8], [13.5, 25.4, 5.5, 2.8], [-43, 23.4, 4, 2.8], [23, 23.4, 4, 2.8]];
export const TOWERS: Array<[number, number, number]> = [[-16.5, 26.4, 2.9], [-3.5, 26.4, 2.9], [-28, 25.6, 3.3], [8, 25.6, 3.3], [-39, 24, 3.1], [19, 24, 3.1], [-47, 21.8, 2.8], [27, 21.8, 2.8]];
export const HALL = { x: -10, z: 31, hx: 14.9, hz: 6.9 }, KEEP = { x: -10, z: 33.5, r: 4.4 };
export const COTTAGES: Pt[] = [[33, -37], [46, -26]];
/** The roads, from the gate to the bay and out to the shore on either hand, each run on past the turf's edge */
const ROADS: Pt[][] = [
  [[-10, 26], [-10, 22], [-6, 12], [0, 0], [3, -14], [4, -29], [4.4, -37]],
  [[-6, 12], [-22, 8], [-38, 2], [-50, -4], [-62, -10]],
  [[-6, 12], [14, 16], [32, 20], [48, 26], [60, 31]],
  [[0, 0], [16, -6], [34, -8], [51, -6], [64, -4]],
  [[3, -14], [-14, -20], [-30, -26], [-43, -31], [-55, -36]],
];
const ROAD_HALF = 1.7;

// ---- the shapes -------------------------------------------------------------------------------------------------------------------

/** Spits and islands off the field: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[60, 30, 9], [-62, 20, 9], [-60, -26, 8], [38, 54, 11], [-36, 55, 11], [2, 58, 10], [58, -40, 9], [-50, -48, 8], [44, -50, 7], [-83, -8, 6], [80, -8, 5.5], [-74, 52, 6.5], [70, 62, 7], [84, 46, 4], [-20, 80, 6]];
/** Where the turf leaves the shore to the sand: x, z and how far it draws back */
const COVES: Array<[number, number, number]> = [[-61, -8, 11], [62, 6, 13], [-60, 44, 15], [56, 48, 13], [-52, -46, 12]];
/** The turf's hills: the middle of each, how high it stands and how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [
  [-35, -11, 2.5, 25, 23], [-16, -4, 0.8, 15, 14], [35, 6, 2.5, 25, 23], [33, -21, 1.9, 21, 16], [-33, 12, 1, 18, 11], [13, -22, 1.1, 15, 12], [45, 40, 2.3, 18, 15], [-40, 43, 1.6, 20, 12], [6, 45, 1.4, 22, 11],
];
/** What else must stand level: the middle of each and how far it reaches along x and z. The cottages, the well, the windmill */
const FLAT: Array<[number, number, number, number]> = [[33, -37, 2.5, 2.5], [46, -26, 2.5, 2.5], [18, -10, 1.5, 1.5], [44.5, 42, 3, 3]];

/** A line of places drawn through as a road runs, `n` to a stretch */
function flowing(run: Pt[], n: number): Pt[] {
  const out: Pt[] = [], p = (k: number): Pt => run[Math.min(run.length - 1, Math.max(0, k))];
  for (let k = 0; k + 1 < run.length; k++) for (let j = 0; j < n; j++) {
    const [a, b, c, d] = [p(k - 1), p(k), p(k + 1), p(k + 2)], t = j / n, w = (q: 0 | 1) => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q])));
    out.push([w(0), w(1)]);
  }
  return [...out, run[run.length - 1]];
}
/** The roads as they are drawn, each a line down its middle */
export const LINES = ROADS.map((r) => flowing(r, 5));

/** How far a place lies from the middle of the nearest road, m; where two meet their corners are rounded */
export function offRoad(x: number, z: number): number {
  let d = 99;
  for (const run of LINES) {
    let near = 1e9;
    for (let k = 1; k < run.length; k++) {
      const [a, b] = run[k - 1], [c, e] = run[k], u = c - a, v = e - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))), p = x - a - u * t, q = z - b - v * t;
      near = Math.min(near, p * p + q * q);
    }
    d = melt(d, Math.sqrt(near), 3);
  }
  return d;
}

/** How far a place lies from the bay's water, m; less than nothing in it. It runs along the old pond's circles and lies open to the sea */
function dry(x: number, z: number): number {
  let d = outside(x + 4, z + 66, 25, 20, 7);
  for (const [a, b, r] of BAY) d = melt(d, Math.hypot(x - a, z - b) - r, 4);
  return d - 0.1;
}

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 3, z * 0.045, 501) * 13, wz = z + rough(x * 0.045 + 44, z * 0.045, 502) * 13;
  let d = outside(wx, wz - 2, 57, 50, 24);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 7);
  // whatever its coast does, all that men may be set down on is land, and all that is built stands on it; and then the bay
  const land = Math.min(d + rough(x * 0.17, z * 0.17, 503) * 3.4, outside(x, z - 3, 53, 38.5, 10), outside(x - 37, z + 32, 15.5, 11.5, 6), outside(x + 42, z + 30, 11, 9, 6));
  return Math.min(-land, dry(x, z) + 0.7 * rough(x * 0.3, z * 0.3, 504));
}

/** How far from the castle a place lies, m */
function castle(x: number, z: number): number {
  let d = outside(x - HALL.x, z - HALL.z, HALL.hx, HALL.hz, 0.6);
  for (const [a, b, hx, hz] of WALLS) d = Math.min(d, outside(x - a, z - b, hx, hz, 0.4));
  for (const [a, b, r] of TOWERS) d = melt(d, Math.hypot(x - a, z - b) - r, 2.5);
  // (and the court before the gate)
  return melt(d, Math.hypot((x - GATE[0]) * 0.8, z - 22) - 2.4, 4);
}

/** How far in from the turf's edge a place lies, `shore` m inland: along the coast it leaves a beach, broad here and none there, and a strip of one all along the bay */
function turfAt(x: number, z: number, shore: number): number {
  const beach = Math.max(0, (noise(x * 0.034 + 8, z * 0.034, 561) - 0.3) * 16), w = 9 * rough(x * 0.05, z * 0.05, 562), v = 9 * rough(x * 0.05 + 17, z * 0.05, 563);
  let t = -melt(-(shore - beach), outside(x + 1.3 * w, z + 1.3 * v, 54, 49, 20), 5);
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore, Math.max(t, -outside(x, z - 4, 47, 35, 8)), dry(x, z) - 1.7 - 2 * Math.max(0, rough(x * 0.12, z * 0.12, 564)));
}

function hillsAt(x: number, z: number, keep: number): number {
  const wx = x + (noise(x * 0.04, z * 0.04, 581) - 0.5) * 9, wz = z + (noise(x * 0.04 + 11, z * 0.04, 582) - 0.5) * 9;
  let h = 0, level = ease((keep - 1.8) / 9);
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, hx, hz] of FLAT) level *= ease((outside(x - a, z - b, hx, hz, 1) - 0.4) / 6);
  return (h + 0.7 * noise(x * 0.075, z * 0.075, 583) * ease((Math.hypot(x, z * 1.2) - 9) / 14)) * level;
}

export interface CastleLand {
  /** How far in from its edge a place on each board lies, m: the turf with its roads and all (`mead`), its pieces between them, the roads' boards, the plinth */
  shore: Lay; mead: Lay; turf: Lay; road: Lay; stone: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board */
  hills: Lay; high: Lay;
  sand: Pt[][];
}

let made: CastleLand | null = null;
export function land(): CastleLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12), keep = new Lay(hx, hz, step, castle), off = new Lay(hx, hz, step, offRoad);
  const mead = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : turfAt(x, z, shore.at[o]))).mend(12), stone = new Lay(hx, hz, step, (_x, _z, o) => 1.5 - keep.at[o]);
  const turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o] - ROAD_HALF)).mend(12);
  // (a road's board goes a little way under the turf on either side, under the plinth, and out onto the beach past the turf's edge)
  const road = new Lay(hx, hz, step, (_x, _z, o) => Math.min(ROAD_HALF + 0.3 - off.at[o], mead.at[o] + 1.5, shore.at[o] - 0.7, 0.8 - stone.at[o])).mend(12);
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z, keep.at[o]) * ease(mead.at[o] / 15)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = mead.read(x, z), q = road.read(x, z) - 0.3, c = stone.read(x, z), h = hills.read(x, z);
    let y = LEVEL.sand + (LEVEL.sea - LEVEL.sand) * ease(-s / 1.2);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP) y += (h - LEVEL.road - y) * ease(1 + q / STEP);
    if (c > -STEP) y += (LEVEL.stone - y) * ease(1 + c / STEP);
    return y;
  });
  return (made = { shore, mead, turf, road, stone, hills, high, sand: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
