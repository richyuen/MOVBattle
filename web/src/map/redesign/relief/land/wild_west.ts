// The lie of the Wild West's land as it is carved: a thick board of orange timber on a board of sand, with dunes on it at either end of the town, their
// windward sides long and their lee sides short. The town, the street and the ground under every mesa are level. Worked out once, on grids, as Tribal
// Hills' is (relief/land/tribal_hills.ts): what the set is cut by (relief/maps/wild_west.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, melt, noise, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the sand's; the desert's edge is at 0 */
export const LEVEL = { sea: -1.5, sand: -0.45 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;

/** Spits and islands off the town: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[67, 3, 9], [-66, 21, 9], [-67, -19, 8], [38, 56, 11], [-34, 57, 10], [62, -40, 10], [-54, -46, 10], [14, -57, 10], [2, 59, 9], [-83, 40, 6], [80, 44, 6.5], [-80, -48, 7], [30, -80, 6], [86, -30, 4.5], [-22, 80, 5.5]];
/** Where the desert leaves the shore to the sand: x, z and how far it draws back */
const COVES: Array<[number, number, number]> = [[-62, 50, 23], [62, -48, 21], [-10, -58, 9], [24, 60, 10]];
/** The dunes: the middle of each, how high it stands, how far its ridge reaches either way and how wide it is, and which way it drifts (radians round from x): its lee side is that way */
const DUNES: Array<[x: number, z: number, up: number, along: number, wide: number, way: number]> = [
  [-46, 6, 2.5, 34, 27, 0.25], [-30, -9, 1.5, 21, 22, 0.05], [-55, -23, 2.2, 20, 23, 0.5], [-52, 27, 1.7, 18, 21, -0.1],
  [47, -4, 2.5, 34, 27, 2.95], [31, 11, 1.5, 20, 22, 3.2], [55, 22, 2.2, 20, 23, 3.5], [53, -26, 1.7, 17, 21, 3.05],
  [3, -8, 0.75, 19, 26, 0.7],
];
/** What must stand level: the middle of each and how far it reaches along x and z. The shops, the chapel, the mesas */
const FLAT: Array<[number, number, number, number]> = [
  [-22.9, 34.3, 4.1, 5.7], [-11.4, 36.1, 3.9, 5.7], [0, 34.3, 3.9, 5.7], [11.4, 36.1, 4, 5.7], [22.9, 34.3, 4.1, 5.7], [5.8, -36.8, 4.5, 5.7], [18.5, -38.6, 4.5, 5.7], [31.2, -36.8, 4.6, 5.7],
  [-17.5, -22.3, 4.4, 5.7], [-5.2, -24.1, 4.4, 5.7], [39, 35, 3.7, 5.7], [-36, 32, 4.5, 4.5], [-30, -36, 4.5, 4.5], [38, -32, 4.5, 4.5],
];

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 9, z * 0.045, 201) * 13, wz = z + rough(x * 0.045 + 40, z * 0.045, 202) * 13;
  let d = outside(wx, wz, 65, 54, 24);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 7);
  // whatever its coast does, all that men may be set down on is land, corners and all
  return -Math.min(d + rough(x * 0.17, z * 0.17, 203) * 3.4, outside(x, z, 64, 50.5, 22));
}

/** How far in from the desert's edge a place lies, `shore` m inland: along the coast it leaves a beach, broad here and none there; where men may be set down it is all desert */
function desertAt(x: number, z: number, shore: number): number {
  const beach = Math.max(0, (noise(x * 0.034 + 4, z * 0.034, 261) - 0.24) * 15), w = 9 * rough(x * 0.05, z * 0.05, 262), v = 9 * rough(x * 0.05 + 17, z * 0.05, 263);
  let t = -melt(-(shore - beach), outside(x + 1.2 * w, z + 1.2 * v, 63, 50, 22), 5);
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore, Math.max(t, -outside(x, z, 62.4, 28.4, 3)));
}

function dunesAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.05, z * 0.05, 281) - 0.5) * 9, wz = z + (noise(x * 0.05 + 11, z * 0.05, 282) - 0.5) * 9;
  let h = 0;
  for (const [a, b, up, along, wide, way] of DUNES) {
    const c = Math.cos(way), s = Math.sin(way), u = ((wx - a) * c + (wz - b) * s) / wide, v = ((wz - b) * c - (wx - a) * s) / along;
    if (v * v >= 1) continue;
    // (its ends trail round to windward, as a crescent's do, and lie lower)
    const t = u + 0.34 * v * v, end = (1 - v * v) ** 1.5;
    h = Math.max(h, up * end * (t < 0.14 ? ease((t + 0.5) / 0.64) : ease((0.5 - t) / 0.36)));
  }
  let level = ease((Math.hypot(x, z * 1.3) - 7) / 12) * 0.75 + 0.25;
  for (const [a, b, hx, hz] of FLAT) level *= ease((outside(x - a, z - b, hx, hz, 1.5) - 0.8) / 7);
  return (h + 0.5 * noise(x * 0.08, z * 0.08, 283)) * level;
}

export interface WestLand {
  /** How far in from its edge a place on each board lies, m */
  shore: Lay; desert: Lay;
  /** How high the desert's top stands, m; and the ground as the men walk it, from board to board */
  dunes: Lay; high: Lay;
  sand: Pt[][];
}

let made: WestLand | null = null;
export function land(): WestLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland), desert = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : desertAt(x, z, shore.at[o]))).mend(12);
  // (a board is level at its edge and swells behind it)
  const dunes = new Lay(hx, hz, step, (x, z, o) => (desert.at[o] <= 0 ? 0 : dunesAt(x, z) * ease(desert.at[o] / 14)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = desert.read(x, z);
    let y = LEVEL.sand + (LEVEL.sea - LEVEL.sand) * ease(-s / 1.2);
    if (t > -STEP) y += (dunes.read(x, z) - y) * ease(1 + t / STEP);
    return y;
  });
  return (made = { shore, desert, dunes, high, sand: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
