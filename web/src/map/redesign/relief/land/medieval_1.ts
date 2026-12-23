// The lie of the land at the gorge as it is carved: two thick boards of summer turf on beds of grey stone, which drop sheer into an inlet of the sea and to
// the sea all round. A road comes over the bridge, runs out through the wood on the left and to the shore on the right, and forks to the church and to the
// ruined keep; a track goes down to the head of the landing's ramp. The turf swells into low hills behind each army and stands level along the gorge, at the
// bridge and under every wall. It is Spooky 1's land by day (relief/land/spooky_1.ts: the two maps have one layout), its coast, its hills and its roads its
// own. Worked out once, on grids: what the set is cut by (relief/maps/medieval_1.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, along, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the bare stone's; the turf's edge is at 0, and a road lies `road` under the turf beside it */
export const LEVEL = { sea: -3.2, stone: -0.4, road: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;

/** How far from the middle the gorge's lip lies at a z: a hand's breadth past what drowns (map/tabs/medieval_1.ts), and opening on the sea at both ends */
const LIP: Pt[] = [[-70, 34], [-53, 17.5], [-43, 12], [-35, 9.1], [-34, 9.1], [-33.2, 7.1], [-23, 7.1], [-22.2, 5.6], [-10, 5.6], [-9.2, 4.6], [17.2, 4.6], [18, 6.9], [30.2, 6.9], [31, 9.6], [40, 12.5], [52, 14], [70, 24]];
export const lip = (z: number): number => along(LIP, z);
/** How far back from the gorge's lip a place lies, m: rock is not sawn straight, so the lip wanders a little */
const gapAt = (x: number, z: number): number => Math.abs(x) - lip(z) - 0.5 * rough(z * 0.6 + (x > 0 ? 40 : 0), 3.3, 1304);

/** The bridge over it: its middle, how far its ends lie from that, how wide it is either side, how high its crown stands */
export const BRIDGE = { z: 1, half: 6.2, wide: 4, crown: 0.75 };
export const deckAt = (x: number): number => -LEVEL.road + (BRIDGE.crown + LEVEL.road) * Math.max(0, 1 - (x / BRIDGE.half) ** 2);

/** The road: over the bridge, through the one gap there is in the wood to the shore on the left, and to the shore on the right; to the church; to the keep */
export const ROADS = ([
  [[-66, 12], [-54, 11.4], [-45.2, 6], [-37, -1.6], [-24, -1.6], [-11, 1], [11, 1], [22, -1.4], [34, 2.6], [47, 9], [66, 17]],
  [[-22, -1.4], [-22.6, 9], [-23.2, 19], [-22.6, 28], [-21.8, 35], [-21, 40.5], [-25, 46], [-29.5, 48.5]],
  [[21, -1.2], [19.4, 9], [17.4, 20], [17.2, 31], [18.4, 39.4], [22.4, 43.6], [27, 44], [30.4, 43.6]],
] as Pt[][]).map((run) => flowing(run));
/** The track down to the landing: from the bridge's left end along the gorge to the head of the ramp */
const TRACK = flowing([[-11.5, 0], [-10, -7], [-9.6, -14], [-8.6, -19.4], [-5.3, -20.7]]);
const ROAD_HALF = 1.5, TRACK_HALF = 0.95;

/** The castle's yard, paved with flags: the middle of each of its parts, how far that reaches along x and z. Its edge is where the years have broken it away */
const YARD: Array<[number, number, number, number]> = [[17.4, 35.4, 5.7, 7.6], [28, 39.6, 9, 4.9]];
const yardAt = (x: number, z: number): number => { let d = 99; for (const [a, b, hx, hz] of YARD) d = melt(d, outside(x - a, z - b, hx, hz, 2), 2); return -d - 2.6 * rough(x * 0.24, z * 0.24, 1341) - 0.3; };

/** Spits and islands off the field: x, z and how far each reaches. The church's hill and the keep's are the two behind it */
const OFF: Array<[number, number, number]> = [[62, 17, 9], [-62, 12, 9], [-58, 38, 8], [56, 45, 8], [58, -32, 9], [-50, -44, 8], [-31, 54, 12], [31, 51, 13], [-87, 14, 5], [85, -12, 5.5], [-80, -34, 5.5], [81, 41, 5]];
/** The hills: the middle of each, how high it stands, how far it reaches along x and z. The last two lift the church and the keep */
const HILLS: Array<[number, number, number, number, number]> = [
  [-34, -12, 2.3, 31, 31], [36, -13, 2.3, 31, 29], [-36, 20, 1.4, 21, 20], [36, 15, 1.2, 22, 17], [-20, -36, 1, 17, 15], [-50, 2, 0.8, 16, 22], [52, 6, 0.8, 16, 20], [30, -38, 0.9, 17, 14],
  [-31, 55, 2.7, 19, 14], [33, 53, 2.2, 20, 14],
];
/** What must stand level: the middle of each, how far it reaches along x and z, and how level. The bridge's ends, the walls, the towers' feet, the fallen oak */
const FLAT: Array<[number, number, number, number, number]> = [
  [0, 1, 8, 5.5, 1], [12, -23, 1, 7.6, 0.6], [11, 21.5, 1.6, 9, 0.6], [24, 35.5, 1, 6.2, 0.6], [35, 25, 2, 2, 0.5], [-16.5, 24, 4, 1, 0.6], [40, -30, 2.4, 2.4, 0.5], [-40, 30, 2.4, 2.4, 0.5], [-35, -25, 2, 2, 0.5],
];

/** How far inland a place lies, m; less than nothing at sea and in the gorge */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 9, z * 0.045, 1301) * 13, wz = z + rough(x * 0.045 + 61, z * 0.045, 1302) * 13;
  let d = outside(wx, wz, 57, 45, 25);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 7);
  // whatever its coast does, all the old plateaus were is land
  const land = Math.min(d + rough(x * 0.17, z * 0.17, 1303) * 3.4, outside(x, z, 54.5, 42, 25));
  return Math.min(-land, gapAt(x, z));
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves bare stone, broad here and none there, and a ledge of it along the gorge's lip */
function meadAt(x: number, z: number, shore: number): number {
  const bare = Math.max(0, (noise(x * 0.034 + 21, z * 0.034, 1311) - 0.28) * 13), w = 9 * rough(x * 0.05, z * 0.05, 1312), v = 9 * rough(x * 0.05 + 17, z * 0.05, 1313), gap = gapAt(x, z), ledge = 0.15 + 1.1 * noise(x * 0.16, z * 0.16, 1314) ** 1.5;
  const t = -melt(-(shore - (gap < 12 ? bare * ease(gap / 12) : bare)), outside(x + 1.3 * w, z + 1.3 * v, 57, 48, 24), 5);
  return Math.min(shore, gap - ledge, Math.max(t, -outside(x, z, 51.5, 39, 22)));
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.04, z * 0.04, 1321) - 0.5) * 9, wz = z + (noise(x * 0.04 + 11, z * 0.04, 1322) - 0.5) * 9;
  let h = 0, level = 1;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, hx, hz, much] of FLAT) level *= 1 - (1 - ease((outside(x - a, z - b, hx, hz, 1.5) - 0.5) / 11)) * much;
  return (h + 0.7 * noise(x * 0.06, z * 0.06, 1323)) * level;
}

/** How far from the edge of the road a place lies, m, less than nothing on it: as wide as the bridge where it comes to it */
const offRoad = (x: number, z: number): number => melt(melt(offLines(ROADS, x, z) - ROAD_HALF, offLines([TRACK], x, z) - TRACK_HALF, 2), outside(x, z - BRIDGE.z, 9.6, 2.4, 1.5) - 1.4, 3);

export interface GorgeLand {
  /** How far in from its edge a place on each board lies, m: the stone, the turf with its roads and all (`mead`), its pieces beside them, the roads' boards, the yard's */
  shore: Lay; mead: Lay; turf: Lay; road: Lay; yard: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board and over the bridge */
  hills: Lay; high: Lay;
  coast: Pt[][];
}

let made: GorgeLand | null = null;
export function land(): GorgeLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12), mead = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : meadAt(x, z, shore.at[o]))).mend(12);
  const off = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? 9 : offRoad(x, z))), yard = new Lay(hx, hz, step, (x, z, o) => (x < 6 || z < 20 ? -9 : Math.min(yardAt(x, z), mead.at[o] - 0.8))).mend(12);
  const turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o], -yard.at[o])).mend(12);
  // (a road's board goes a little way under the turf on either side, right to the gorge's lip, and out onto the bare stone past the turf's edge)
  const road = new Lay(hx, hz, step, (_x, _z, o) => Math.min(0.3 - off.at[o], mead.at[o] + 1.5, shore.at[o], 0.3 - yard.at[o])).mend(12);
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease((mead.at[o] - 0.5) / 17)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z);
    if (s < -1.2 && Math.abs(x) > BRIDGE.half) return LEVEL.sea;
    const t = mead.read(x, z), q = Math.max(road.read(x, z) - 0.3, yard.read(x, z)), h = hills.read(x, z), over = Math.abs(z - BRIDGE.z);
    let y = LEVEL.stone + (LEVEL.sea - LEVEL.stone) * ease(-s / 1.2);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP && s > 0) y += (h - LEVEL.road - y) * ease(1 + q / STEP);
    if (over < BRIDGE.wide + 0.5 && Math.abs(x) < BRIDGE.half) y += (Math.max(y, deckAt(x)) - y) * (1 - ease((over - BRIDGE.wide) / 0.5));
    return y;
  });
  return (made = { shore, mead, turf, road, yard, hills, high, coast: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
