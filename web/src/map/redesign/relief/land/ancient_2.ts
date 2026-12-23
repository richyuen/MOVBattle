// The lie of the land round the acropolis as it is carved: an island of sand with a board of turf on it, and a round field in that inside its ring wall. Where
// the roads meet a round floor of pale stone is let in; from there a broad way goes straight to the foot of the stair. The turf swells into two low hills
// under the armies and stands level along the wall, at the floor and before the terraces. Worked out once, on grids, as Tribal Hills' is
// (relief/land/tribal_hills.ts): what the set is cut by (relief/maps/ancient_2.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the sand's; the turf's edge is at 0, and a road or the floor lies `road` under the turf beside it */
export const LEVEL = { sea: -1.9, sand: -0.45, road: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;

/** The ring wall: the middle of it, m from the middle of the field (map/tabs/ancient_2.ts), and how far out the boards inside it reach, under it */
export const WALL = { r: 49.6, out: 50.5 };
/** The floor where the roads meet */
export const FLOOR = { x: 0, z: 0, r: 7.6 };
/** The front of the terraces: nothing past it is walked on */
export const FRONT = 24;
/** What stands out in the field by itself: a jar on its block */
export const JAR: Pt = [-35, -25];

/** The roads: from the harbour through the left pavilion, from the gate, on through the right pavilion to the shore; and the way to the stair, which is broader */
export const ROADS = ([
  [[-74, -10], [-60, -9.4], [-47.1, -6.6], [-30, -7.6], [-16, -4.6], [-4, -0.6]],
  [[-20.5, -60], [-16.8, -46], [-11.5, -31], [-6.5, -16], [-1.5, -4]],
  [[3, -2], [15, -11.2], [27, -22.5], [36.5, -30.6], [46, -38.4], [58, -47]],
] as Pt[][]).map((run) => flowing(run));
const WAY: Pt[] = [[0, 0], [0, FRONT + 1]];
const ROAD_HALF = 1.6, WAY_HALF = 2.7;

/** Spits and islands off the island's own shape: x, z and how far each reaches. The first is the harbour's, by the left pavilion */
const OFF: Array<[number, number, number]> = [[-68, -14, 7], [64, -44, 8], [-52, 44, 9], [58, 34, 8], [-20, -60, 7], [-86, 26, 5.5], [84, 8, 5], [-78, -52, 5], [82, 46, 6], [30, -74, 5]];
/** The hills: the middle of each, how high it stands, how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [[-26.7, -3, 2, 19.5, 24], [25, -5, 2, 19.5, 24], [-4, -33, 1, 20, 15], [-60, 26, 1.5, 15, 16], [44, -60, 1.4, 16, 12], [-46, -56, 1.4, 16, 12]];

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 9, z * 0.045, 1351) * 14, wz = z + rough(x * 0.045 + 61, z * 0.045, 1352) * 14;
  let d = outside(wx, wz + 1, 64, 57, 42);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 8);
  // whatever its coast does, there is land for a walk round the wall
  return -Math.min(d + rough(x * 0.17, z * 0.17, 1353) * 3.2, Math.hypot(x, z) - 54.5);
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves a beach, broad here and narrow there, and is whole inside the wall and just past it */
function meadAt(x: number, z: number, shore: number): number {
  const beach = 1.2 + Math.max(0, (noise(x * 0.034 + 21, z * 0.034, 1361) - 0.22) * 13), w = 5 * rough(x * 0.06, z * 0.06, 1362);
  return Math.min(shore, -melt(-(shore - beach), Math.hypot(x, z) - 52.6 + w, 5));
}

/** How far past the wall, or how far from everything that must stand level inside it, a place lies: 0 to 1 */
function levelAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r > WALL.r) return ease((r - 53) / 9);
  return ease((46 - r) / 9.5) * ease((19 - z) / 8) * ease((Math.hypot(x - FLOOR.x, z - FLOOR.z) - FLOOR.r - 0.6) / 6) * ease((Math.hypot(x - JAR[0], z - JAR[1]) - 1.8) / 5);
}

function hillsAt(x: number, z: number): number {
  const level = levelAt(x, z);
  if (level <= 0) return 0;
  const wx = x + (noise(x * 0.03, z * 0.03, 1371) - 0.5) * 5, wz = z + (noise(x * 0.03 + 11, z * 0.03, 1372) - 0.5) * 5;
  let h = 0;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  return (h + 0.3 * noise(x * 0.05, z * 0.05, 1373)) * level;
}

/** How far from the edge of a road or of the way to the stair a place lies, m, less than nothing on it */
const offRoad = (x: number, z: number): number => melt(offLines(ROADS, x, z) - ROAD_HALF, offLines([WAY], x, z) - WAY_HALF, 2);

export interface AcropolisLand {
  /** How far in from its edge a place on each board lies, m: the sand, the turf with its roads and all (`mead`), its pieces beside them, the roads' boards, the floor */
  shore: Lay; mead: Lay; turf: Lay; road: Lay; floor: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it */
  hills: Lay; high: Lay;
  coast: Pt[][];
}

let made: AcropolisLand | null = null;
export function land(): AcropolisLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12), dry = (o: number) => shore.at[o] > -2, mead = new Lay(hx, hz, step, (x, z, o) => (dry(o) ? meadAt(x, z, shore.at[o]) : shore.at[o])).mend(60);
  const off = new Lay(hx, hz, step, (x, z, o) => (dry(o) ? offRoad(x, z) : 9)), floor = new Lay(hx, hz, step, (x, z) => FLOOR.r - Math.hypot(x - FLOOR.x, z - FLOOR.z));
  const turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o], -floor.at[o])).mend(12);
  // (a road's board goes a little way under the turf on either side and out onto the sand past the turf's edge, and ends at the floor)
  const road = new Lay(hx, hz, step, (_x, _z, o) => Math.min(0.3 - off.at[o], mead.at[o] + 2, shore.at[o] - 0.6, 0.3 - floor.at[o])).mend(12);
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 8)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z);
    if (s < -1.2) return LEVEL.sea;
    const t = mead.read(x, z), q = Math.max(road.read(x, z) - 0.3, floor.read(x, z)), h = hills.read(x, z);
    let y = LEVEL.sand + (LEVEL.sea - LEVEL.sand) * ease(-s / 1.2);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP && s > 0) y += (h - LEVEL.road - y) * ease(1 + q / STEP);
    return y;
  });
  return (made = { shore, mead, turf, road, floor, hills, high, coast: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
