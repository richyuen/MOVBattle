// The lie of the old glade's land as it is carved: a thick board of turf on a board of grey stones, a round meadow in the middle of it parted from the wood's
// floor by a footpath, cart roads from the church's door to the four winds, let into the turf as boards of their own, and the church on a knoll at the back,
// paved round about. The wood's floor stands higher than the meadow, so that one looks from the glade up into it. The church, the horse before it, the
// ruin and the camps stand level, each at its own height. Worked out once, on grids, as the castle's is (relief/land/medieval_2.ts): what the set is cut by
// (relief/maps/legacy.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost, the shore's and the churchyard's; the turf's edge is at 0, and a road lies `road` under the turf beside it */
export const LEVEL = { sea: -1.5, shore: -0.45, court: 2.1, road: 0.13 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;

// ---- the map's own numbers (map/tabs/legacy.ts) ----------------------------------------------------------------------------------

/** The church's two boxes (middle, half across, half deep), and where its patron stands before it with an old tomb behind him */
export const CHURCH: Array<[number, number, number, number]> = [[1.5, 32, 9.5, 3.6], [5, 32, 2.6, 5.1]];
export const PATRON: Pt = [0, 20];
/** The roads: one from shore to shore through the camps at both ends, a way up from it to the church's door and another down to the near shore */
const ROADS: Pt[][] = [
  [[-96, 7], [-80, 9], [-65, 13.4], [-52, 12.6], [-41, 9.4], [-31, 4.6], [-20, 3.8], [-10, -0.8], [2, -2.4], [12, 1], [22, -1.4], [31, -5.8], [41, -9.6], [52, -12.6], [65, -14.4], [80, -11], [96, -9]],
  [[2.6, -2.4], [6.2, 4.6], [6.8, 13], [5.2, 21], [5, 28]],
  [[-13.6, 0.8], [-9.4, -9], [-11.4, -20], [-6, -31], [-2, -42], [1.6, -52], [1, -66]],
];
/** The camps' yards, trodden bare: x, z and how far each reaches */
const YARDS: Array<[number, number, number]> = [[-42.2, 29.6, 5.6], [42.2, -29.6, 5.6], [-43.4, 9, 3.6], [43.4, -9, 3.6], [-38.6, -29.6, 5]];
/** (the footpath is no narrower than the grid's step is long aslant: any less, and the turf closes over it here and there and leaves pools of it, which get no rim) */
const ROAD_HALF = 1.32, PATH_HALF = 0.74, DEGREE = Math.PI / 180;

// ---- the shapes -------------------------------------------------------------------------------------------------------------------

/** Where what stands on the glade's edge pushes the footpath in: at what bearing, by how much and over how many degrees. The camps' inner tents and the ruin */
const DENTS: Array<[number, number, number]> = [[143, 2.5, 13], [-37, 2.5, 13], [38, 11.8, 17]];
/** How far from the middle the footpath runs at a bearing */
export function glade(a: number): number {
  let r = 49.8 + 0.3 * Math.sin(a * 5 + 1) + 0.22 * Math.sin(a * 11);
  for (const [at, by, over] of DENTS) { let d = Math.abs(a / DEGREE - at); if (d > 180) d = 360 - d; r -= by * Math.exp(-((d / over) ** 4)); }
  return r;
}
/** (it is asked all over the land, so it is worked out once: how far, and by how much it runs aslant, at every half degree) */
const ROUND = Array.from({ length: 720 }, (_, k) => { const a = k * 0.5 * DEGREE, r = glade(a); return [r, 1 / Math.hypot(1, (glade(a + 0.02) - glade(a - 0.02)) / 0.04 / r)] as const; });
/** How far from the footpath's middle a place lies, m, less than nothing within it */
export function inGlade(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < 34 || r > 60) return r - 48;
  const t = (Math.atan2(z, x) / DEGREE + 360) * 2, k = Math.floor(t), a = ROUND[k % 720], b = ROUND[(k + 1) % 720], f = t - k;
  return (r - a[0] - (b[0] - a[0]) * f) * a[1];
}

/** Spits and islands off the field: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[-84, -30, 7], [-52, 61, 14], [50, 61, 14], [86, 26, 7], [-93, 38, 4.4], [95, -34, 4.6], [44, -58, 7], [-40, -60, 6.5], [4, 67, 11], [-80, -44, 8], [80, -44, 8]];
/** Where the turf leaves the shore to the stones: x, z and how far it draws back */
const COVES: Array<[number, number, number]> = [[-70, -44, 12], [74, -46, 13], [-84, 40, 11], [84, 44, 10]];
/** The turf's hills: the middle of each, how high it stands and how far it reaches along x and z. Low ones in the meadow, the wood's floor round it */
const HILLS: Array<[number, number, number, number, number]> = [
  [-26, -9, 1.5, 21, 18], [27, 6, 1.1, 17, 13], [30, -20, 1.4, 20, 15], [-14, -33, 0.8, 18, 12], [-33, 22, 1.2, 15, 12],
  [-61, -12, 1.7, 25, 32], [61, 8, 1.6, 26, 32], [-61, 33, 1.5, 20, 18], [-38, 55, 3, 26, 16], [6, 58, 3.1, 30, 15], [48, 55, 2.9, 25, 17], [-46, -47, 1.3, 20, 11], [50, -48, 1.4, 20, 11],
];
/** What stands level: the middle of each place, how far it reaches along x and z, at what height, and over how many metres the ground comes to it. The church's knoll, the ruin, the camps at both ends */
const FLAT: Array<[number, number, number, number, number, number]> = [[0.5, 27.5, 13, 12, 1.9, 17], [38, 28.6, 7.4, 6.2, 1, 9.5],
  [-42.4, 30, 4.4, 4.2, 0.5, 8], [42.4, -30, 4.4, 4.2, 0.55, 8], [-41, -31.6, 4, 4, 0.36, 8], [44.2, -7, 3.2, 4, 0.92, 11], [-44.2, 7, 3.2, 4, 0.3, 8]];

/** The roads as they are drawn, each a line down its middle */
export const LINES = ROADS.map((r) => flowing(r, 5));

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 3, z * 0.045, 1571) * 12, wz = z + rough(x * 0.045 + 44, z * 0.045, 1572) * 12;
  let d = outside(wx, wz - 6, 84, 56, 40);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 6);
  // whatever its coast does, all that men may be set down on is land, and the ring of firs stands on it
  return -Math.min(d + rough(x * 0.17, z * 0.17, 1573) * 3.2, outside(x, z, 79.5, 44.5, 5), Math.hypot(x, z) - 57);
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves a beach of stones, broad here and none there */
function turfAt(x: number, z: number, shore: number): number {
  const beach = Math.max(0, (noise(x * 0.034 + 8, z * 0.034, 1574) - 0.3) * 15), w = 9 * rough(x * 0.05, z * 0.05, 1575), v = 9 * rough(x * 0.05 + 17, z * 0.05, 1576);
  let t = shore - beach;
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore, Math.max(t, -outside(x, z, 77, 42, 8), 55 - Math.hypot(x, z)));
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.04, z * 0.04, 1577) - 0.5) * 9, wz = z + (noise(x * 0.04 + 11, z * 0.04, 1578) - 0.5) * 9;
  let h = 0.7 * noise(x * 0.075, z * 0.075, 1579), free = 1, set = 0;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, hx, hz, up, over] of FLAT) { const t = ease(1 - outside(x - a, z - b, hx, hz, 4) / over); free *= 1 - t; set += up * t; }
  return h * free + set;
}

/** How far from what is paved round the church and its patron a place lies, m */
function paved(x: number, z: number): number {
  let d = Math.hypot(x - PATRON[0], z - 20.6) - 4.4;
  for (const [a, b, hx, hz] of CHURCH) d = melt(d, outside(x - a, z - b, hx + 1.3, hz + 1.3, 1.2), 2.4);
  return melt(d, outside(x - 3.6, z - 24, 3.4, 3.4, 1), 2);
}

export interface GladeLand {
  /** How far in from its edge a place on each board lies, m: the turf with its roads and all (`mead`), its pieces between them, the roads' boards, the churchyard's paving */
  shore: Lay; mead: Lay; turf: Lay; road: Lay; court: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board */
  hills: Lay; high: Lay;
  stones: Pt[][];
}

let made: GladeLand | null = null;
export function land(): GladeLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12);
  // (how far off any way a place lies: a road, the footpath, a camp's yard)
  const off = new Lay(hx, hz, step, (x, z, o) => {
    if (shore.at[o] < -3) return 9;
    let d = Math.min(offLines(LINES, x, z) - ROAD_HALF, Math.abs(inGlade(x, z)) - PATH_HALF);
    for (const [a, b, r] of YARDS) { const q = Math.hypot(x - a, z - b); if (q < r + 8) d = melt(d, q - r + 0.9 * rough(x * 0.3, z * 0.3, 1580), 1.6); }
    return d;
  });
  const mead = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : turfAt(x, z, shore.at[o]))).mend(12), court = new Lay(hx, hz, step, (x, z) => -paved(x, z));
  const turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o])).mend(12);
  // (a road's board goes a little way under the turf on either side, under the paving, and out onto the stones past the turf's edge)
  const road = new Lay(hx, hz, step, (_x, _z, o) => Math.min(0.3 - off.at[o], mead.at[o] + 1.5, shore.at[o] - 0.7, 0.8 - court.at[o])).mend(12);
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 16)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z);
    if (s < -1.5) return LEVEL.sea;
    const t = mead.read(x, z), q = road.read(x, z) - 0.3, c = court.read(x, z), h = hills.read(x, z);
    let y = LEVEL.shore + (LEVEL.sea - LEVEL.shore) * ease(-s / 1.2);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP) y += (h - LEVEL.road - y) * ease(1 + q / STEP);
    if (c > -STEP) y += (LEVEL.court - y) * ease(1 + c / STEP);
    return y;
  });
  return (made = { shore, mead, turf, road, court, hills, high, stones: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
