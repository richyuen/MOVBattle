// The lie of the land under the white town as it is carved: an island of pale rock, a floor of flags laid over it inside the town wall, and a meadow let
// into either end of that, where the armies stand: a board of turf that swells into a low hill, cut through by two lanes that run from the town's streets
// and meet before a gate. Everything built stands level. Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts): what the set is cut
// by (relief/maps/ancient_1.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/**
 * How high the tops of the boards lie, m: the sea's uppermost and the rock's; the flags are at 0 where nothing swells, and the turf stands `turf` over the flags
 * beside it. At 0 to the last bit, and not a little under: one level holds a cart up over the back street and puts it down after every frame where it found it,
 * the ground's own lift with it (campaign/stagePresentation.ts), so that over ground at any other height it sinks frame by frame.
 */
export const LEVEL = { sea: -2.2, rock: -0.4, turf: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 78, step: 1 };
const STEP = 0.5;

/** The town wall: the middle of it, m either side of the middle of the town (map/tabs/ancient_1.ts) */
export const WALL = { x: 55, z: 35 };
/** The meadows: where each begins, and how far either side it reaches; the outer end of it lies under the wall */
export const MEAD = { x: 28.2, z: 19.3 };
/** The gardens between the town's outermost houses and the wall, level lawns: how far either side of the middle each begins and ends, and between which z */
const GARDENS: Array<[number, number, number, number]> = [[5, 23.6, -33.4, -28], [5, 19.6, 28, 33.4]];
/** Where the lanes meet, before a gate in either end of the wall */
export const GATE = 1.6;

/** The lanes over the meadows, from the mouths of the two streets */
export const LANES: Pt[][] = [-1, 1].flatMap((s) => ([
  [[s * 24, 10], [s * 29.5, 9.8], [s * 36, 7], [s * 44, 2.6], [s * 50, GATE], [s * 56, GATE]],
  [[s * 24, -10], [s * 29.5, -9.8], [s * 34.5, -7], [s * 40, -1.6], [s * 46, GATE]],
] as Pt[][]).map((run) => flowing(run)));
const LANE_HALF = 1.5;

/** What runs out from the island's own shape: x, z and how far it reaches. The statue's headland, the lighthouse's, the mills', the harbour's arm */
const HEADS: Array<[number, number, number]> = [[-20, 42, 9.5], [-63, 31, 6.5], [63, 5, 8.5], [-62, -24, 6], [38, -40, 5]];
/** What lies off it: the temple's islet first */
export const ISLET = { x: 31, z: 50.5, r: 6.8 };
const ISLES: Array<[number, number, number]> = [[ISLET.x, ISLET.z, ISLET.r], [-84, -8, 4.5], [80, 36, 5.5], [78, -40, 5], [-76, 56, 4.5], [-30, -62, 5], [18, -66, 3.5]];
/** The hills under the armies: the middle of each, how high it stands, how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [[-41, -3, 1.4, 13, 16.6], [41, -1.5, 1.35, 13, 17]];

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.05 + 9, z * 0.05, 1374) * 9, wz = z + rough(x * 0.05 + 61, z * 0.05, 1375) * 9;
  let d = outside(wx, wz, 58.4, 38.6, 9);
  for (const [a, b, r] of HEADS) d = melt(d, Math.hypot(wx - a, wz - b) - r, 7);
  for (const [a, b, r] of ISLES) d = melt(d, Math.hypot(wx - a, wz - b) - r, 1.5);
  // whatever its coast does, there is rock under the wall and a step before it
  return -Math.min(d + rough(x * 0.17, z * 0.17, 1376) * 2.6, outside(x, z, 57.2, 37.2, 3));
}

/** How far in from a meadow's edge a place lies, the lanes let into it left out */
const meadAt = (x: number, z: number): number => -Math.max(outside(Math.abs(x) - MEAD.x - 20, z, 20, MEAD.z, 4.5), Math.abs(x) - WALL.x - 0.25);
const gardenAt = (x: number, z: number): number => { let d = -99; for (const [x0, x1, z0, z1] of GARDENS) d = Math.max(d, -outside(Math.abs(x) - (x0 + x1) / 2, z - (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 1.6)); return d; };
/** How far within the town wall a place lies */
const within = (x: number, z: number): number => -outside(x, z, WALL.x + 0.25, WALL.z + 0.25, 0.5);

function hillsAt(x: number, z: number): number {
  let h = 0;
  const wx = x + (noise(x * 0.05, z * 0.05, 1377) - 0.5) * 3, wz = z + (noise(x * 0.05 + 11, z * 0.05, 1378) - 0.5) * 3;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  // (level along the wall and at the meadow's own edge)
  return (h + 0.22 * noise(x * 0.07, z * 0.07, 1379)) * ease((WALL.x - 1.2 - Math.abs(x)) / 5) * ease(meadAt(x, z) / 5);
}

export interface TownLand {
  /** How far in from its edge a place on each board lies, m: the rock, the flags, the meadows' pieces beside the lanes */
  shore: Lay; flags: Lay; turf: Lay;
  /** How far the ground has swollen, m: the flags lie so high and the turf over them; and the ground as the men walk it */
  hills: Lay; high: Lay;
  coast: Pt[][];
}

let made: TownLand | null = null;
export function land(): TownLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12);
  const turf = new Lay(hx, hz, step, (x, z) => { const m = meadAt(x, z); return m <= 0 ? Math.max(m, gardenAt(x, z)) : Math.min(m, offLines(LANES, x, z) - LANE_HALF); }).mend(8);
  // (the flags go a little way under the turf)
  const flags = new Lay(hx, hz, step, (x, z, o) => Math.min(within(x, z), 0.35 - turf.at[o]));
  const hills = new Lay(hx, hz, step, (x, z) => (meadAt(x, z) <= 0 ? 0 : hillsAt(x, z)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z);
    if (s < -1.2) return LEVEL.sea;
    const w = within(x, z), h = hills.read(x, z);
    let y = LEVEL.rock + (LEVEL.sea - LEVEL.rock) * ease(-s / 1.2);
    if (w > -STEP) y += (h - y) * ease(1 + w / STEP);
    const t = turf.read(x, z);
    if (t > -STEP) y += (h + LEVEL.turf - y) * ease(1 + t / STEP);
    return y;
  });
  return (made = { shore, flags, turf, hills, high, coast: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
