// The lie of Tribal Hills' land as it is carved: three boards one on another, the sand's lowest, the turf's on it and the rock's on that, each with an edge
// of its own. The turf swells into low hills, a long one behind each army and a knoll under each of the tents, with a level vale between, where the title
// stands. All of it is worked out once, on grids: what the set is cut by (relief/maps/tribal_hills.ts) and how high the ground stands, which the men, the fallen
// and the worker's battle stand on (map/redesign/kit.ts `ground`).
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, melt, noise, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost, the sand's, the rock's; the turf's edge is at 0 */
export const LEVEL = { sea: -1.5, sand: -0.45, rock: 0.55 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
/** How far off a board's edge the drawn ground has come down to what lies under it, m: a man steps down, he does not drop */
const STEP = 0.5;

/** Spits and islands off the field: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[58, 20, 8], [-61, -8, 11], [28, 56, 10], [-30, 55, 11], [-52, 50, 9], [54, -46, 10], [-20, -56, 9], [-82, 34, 6.5], [66, 58, 7.5], [-76, -44, 6.5], [6, 80, 6.5], [84, -20, 4.5], [3, 60, 9], [-57, -50, 9]];
/** Where the turf leaves a corner of the field to the sand: x, z and how far it draws back */
const COVES: Array<[number, number, number]> = [[58, 45, 23], [-59, -47, 23]];
/** The turf's hills: where each has its middle, how high it stands and how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [
  [-38, 3, 2.5, 29, 46], [39, -3, 2.5, 29, 46],
  [-39, 29, 1.9, 21, 19], [39, -29, 1.9, 21, 19], [-34, -25, 1.6, 19, 18], [34, 25, 1.6, 19, 18],
  [2, 38, 1.9, 28, 24], [-6, -40, 1.6, 28, 24],
];

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045, z * 0.045, 1) * 13, wz = z + rough(x * 0.045 + 31, z * 0.045, 2) * 13;
  let d = outside(wx, wz, 60.5, 54.5, 20);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 7);
  // whatever its coast does, all that men may be set down on is land, corners and all
  return -Math.min(d + rough(x * 0.17, z * 0.17, 3) * 3.4, outside(x, z, 57, 51, 6));
}

/** How far in from the turf's edge a place lies, `shore` m inland: along the coast it leaves a beach, broad here and none there; the field is turf but for its coves and a strip of sand here and there along its ends */
function turfAt(x: number, z: number, shore: number): number {
  const beach = Math.max(0, (noise(x * 0.034, z * 0.034, 61) - 0.3) * 17), w = 9 * rough(x * 0.05, z * 0.05, 62), v = 9 * rough(x * 0.05 + 17, z * 0.05, 63);
  let t = -melt(-(shore - beach), outside(x + 1.5 * w, z + 1.5 * v, 54, 48, 18), 5);
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore, t);
}

/** How far in from the rock's edge: it lies along the back shore, past where men may be set down */
function rockAt(x: number, z: number, shore: number): number {
  const wx = x + rough(x * 0.07, z * 0.07, 71) * 9, wz = z + rough(x * 0.07 + 23, z * 0.07, 72) * 7;
  return Math.min(shore - 0.8, z - 50.6, 13 - Math.hypot((wx - 4) * 0.72, wz - 61));
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.04, z * 0.04, 81) - 0.5) * 10, wz = z + (noise(x * 0.04 + 11, z * 0.04, 82) - 0.5) * 10;
  let h = 0;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  // and small swells everywhere but in the vale
  return h + 0.8 * noise(x * 0.075, z * 0.075, 83) * ease((Math.hypot(x, z * 1.2) - 12) / 14);
}

export interface Land {
  /** How far in from its edge a place on each board lies, m */
  shore: Lay; turf: Lay; rock: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board */
  hills: Lay; high: Lay;
  sand: Pt[][];
}

let made: Land | null = null;
export function land(): Land {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland), turf = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : turfAt(x, z, shore.at[o]))).mend(12);
  const rock = new Lay(hx, hz, step, (x, z, o) => (z < 48 ? -9 : rockAt(x, z, shore.at[o]))).mend(12);
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (turf.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(turf.at[o] / 20)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = turf.read(x, z), r = rock.read(x, z);
    let y = LEVEL.sand + (LEVEL.sea - LEVEL.sand) * ease(-s / 1.2);
    if (t > -STEP) y += (hills.read(x, z) - y) * ease(1 + t / STEP);
    if (r > -STEP) y += (Math.max(y, LEVEL.rock) - y) * ease(1 + r / STEP);
    return y;
  });
  return (made = { shore, turf, rock, hills, high, sand: shore.over(0) });
}

let table: Lay | null = null;
/** How high the ground stands: a table read, since every joint of every fallen man asks at every step */
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
