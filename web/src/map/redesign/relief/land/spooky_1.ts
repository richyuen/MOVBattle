// The lie of the haunted land as it is carved: two thick boards of dusky turf with a chasm full of fog between them, each on a heap of violet boards that
// drops sheer to the sea a man's height and more below. A path of pale boards comes over the bridge and forks to the graves and the tower. The turf swells
// into low hills behind each army and stands level along the chasm, at the bridge and round the graves. Worked out once, on grids, as Tribal Hills' is
// (relief/land/tribal_hills.ts): what the set is cut by (relief/maps/spooky_1.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, along, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the ash's; the turf's edge is at 0, and the path lies `road` under the turf beside it */
export const LEVEL = { sea: -3.2, ash: -0.45, road: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;

/** How far from the middle the chasm's lip lies at a z: a hand's breadth past what kills (map/tabs/spooky_1.ts), and opening on the sea at both ends */
const LIP: Pt[] = [[-64, 44], [-51, 21], [-43, 12], [-35, 9.1], [-34, 9.1], [-33.2, 7.1], [-23, 7.1], [-22.2, 5.6], [-10, 5.6], [-9.2, 4.6], [17.2, 4.6], [18, 6.9], [30.2, 6.9], [31, 9.6], [40, 12.5], [50, 19], [64, 40]];
export const lip = (z: number): number => along(LIP, z);
/** The bridge over it: its middle, how far its ends lie from that, how wide it is either side, how high its crown stands */
export const BRIDGE = { z: 1, half: 6.2, wide: 4, crown: 0.75 };
export const deckAt = (x: number): number => -LEVEL.road + (BRIDGE.crown + LEVEL.road) * Math.max(0, 1 - (x / BRIDGE.half) ** 2);

/** The path: over the bridge from the shore on the left, and on to the graves, the tower and the shore on the right; and up to the house */
export const PATHS = ([
  [[-62, -14], [-44, -8], [-26, 1], [-11, 1], [11, 1], [20, 4], [36, 0], [52, -9], [64, -16]],
  [[20, 4], [24, 11], [33, 20], [38, 28], [36, 40]],
  [[-26, 1], [-27, 14], [-24, 28], [-28, 42], [-30, 47]],
] as Pt[][]).map((run) => flowing(run));
const PATH_HALF = 1.5;

/** Spits and islands off the field: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[62, 20, 9], [-62, -14, 9], [-58, 34, 9], [54, 46, 9], [58, -34, 8], [-46, -46, 8], [-29, 53, 11], [31, 56, 10], [-86, 8, 5.5], [84, -10, 5], [-80, -44, 5], [80, 46, 6]];
/** The hills: the middle of each, how high it stands, how far it reaches along x and z. The last three lift the tower, the house and the great tree */
const HILLS: Array<[number, number, number, number, number]> = [
  [-31, -4, 2.5, 22, 30], [31, -10, 2.5, 22, 26], [-34, 22, 1.7, 18, 16], [27, -30, 1.4, 17, 13], [-26, -30, 1.7, 18, 15], [-46, 8, 1.4, 12, 18], [46, 4, 1.3, 12, 18],
  [34, 38, 2.4, 15, 13], [-29, 53, 2.6, 15, 12], [31, 58, 2, 13, 11],
];
/** What must stand level: the middle of each, how far it reaches along x and z, and how level. The bridge's ends, the graves on the field, the old wall */
const FLAT: Array<[number, number, number, number, number]> = [[0, 1, 8, 5.5, 1], [22, 21, 9.5, 8, 0.75], [-15, -12, 1, 10, 1]];

/** How far inland a place lies, m; less than nothing at sea and in the chasm */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 9, z * 0.045, 701) * 13, wz = z + rough(x * 0.045 + 61, z * 0.045, 702) * 13;
  let d = outside(wx, wz, 57, 45, 25);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 7);
  // whatever its coast does, all the old plateaus were is land
  const land = Math.min(d + rough(x * 0.17, z * 0.17, 703) * 3.4, outside(x, z, 54.5, 42, 25));
  return Math.min(-land, Math.abs(x) - lip(z));
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves a beach of ash, broad here and none there, and runs right to the chasm's lip */
function meadAt(x: number, z: number, shore: number): number {
  const beach = Math.max(0, (noise(x * 0.034 + 21, z * 0.034, 711) - 0.28) * 13), w = 9 * rough(x * 0.05, z * 0.05, 712), v = 9 * rough(x * 0.05 + 17, z * 0.05, 713), gap = Math.abs(x) - lip(z);
  const t = -melt(-(shore - (gap < 12 ? beach * ease(gap / 12) : beach)), outside(x + 1.3 * w, z + 1.3 * v, 57, 48, 24), 5);
  return Math.min(shore, Math.max(t, Math.min(gap, -outside(x, z, 51.5, 39, 22))));
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.04, z * 0.04, 721) - 0.5) * 9, wz = z + (noise(x * 0.04 + 11, z * 0.04, 722) - 0.5) * 9;
  let h = 0, level = ease((Math.abs(x) - lip(z) - 1.5) / 12);
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, hx, hz, much] of FLAT) level *= 1 - (1 - ease((outside(x - a, z - b, hx, hz, 1.5) - 0.5) / 7)) * much;
  return (h + 0.8 * noise(x * 0.075, z * 0.075, 723)) * level;
}

/** How far from the middle of the path a place lies, m: as wide as the bridge where it comes to it */
const offPath = (x: number, z: number): number => melt(offLines(PATHS, x, z), outside(x, z - BRIDGE.z, 9.6, 2.4, 1.5) + 0.1, 3);

export interface HauntedLand {
  /** How far in from its edge a place on each board lies, m: the turf with its path and all (`mead`), its pieces beside it, the path's boards */
  shore: Lay; mead: Lay; turf: Lay; path: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board and over the bridge */
  hills: Lay; high: Lay;
  ash: Pt[][];
}

let made: HauntedLand | null = null;
export function land(): HauntedLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12), mead = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : meadAt(x, z, shore.at[o]))).mend(12);
  const off = new Lay(hx, hz, step, offPath), turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o] - PATH_HALF)).mend(12);
  // (the path's board goes a little way under the turf on either side, right to the chasm's lip, and out onto the beach past the turf's edge)
  const path = new Lay(hx, hz, step, (_x, _z, o) => Math.min(PATH_HALF + 0.3 - off.at[o], mead.at[o] + 1.5, shore.at[o])).mend(12);
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 14)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = mead.read(x, z), q = path.read(x, z) - 0.3, h = hills.read(x, z), over = Math.abs(z - BRIDGE.z);
    let y = LEVEL.ash + (LEVEL.sea - LEVEL.ash) * ease(-s / 1.2);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP && s > 0) y += (h - LEVEL.road - y) * ease(1 + q / STEP);
    if (over < BRIDGE.wide + 0.5 && Math.abs(x) < BRIDGE.half) y += (Math.max(y, deckAt(x)) - y) * (1 - ease((over - BRIDGE.wide) / 0.5));
    return y;
  });
  return (made = { shore, mead, turf, path, hills, high, ash: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
