// The lie of Tribal 1's land as it is carved: a round island of turf on a board of sand, hollow like a dish. The open field swells behind either army and lies
// level in the middle, where the tribe dances; at the back and at the front it climbs behind a ledge of rock to the shelf the woods stand on (the old map's
// ridges, whose colliders the ledge follows). A trail of bare earth, let into the turf, runs from the idols on the left over the dancing floor to the camp and
// on to the canoes. Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts).
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the sand's; the turf's edge is at 0, and what is let into it (the trail, the dancing floor, the camp) lies `earth` under it */
export const LEVEL = { sea: -1.5, sand: -0.45, earth: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
/** How far off a board's edge the drawn ground has come down to what lies under it, m */
const STEP = 0.5;

/** The old island, an oval so far across the half, m: men have only ever been set down on it, and its ring of rock and wood stands just inside */
export const ISLAND = { a: 54, b: 48 };
/** How far inside it a place lies, m, true along its edge */
export function oval(x: number, z: number): number {
  const u = x / ISLAND.a, v = z / ISLAND.b, f = Math.hypot(u, v);
  return f < 0.01 ? ISLAND.b : ((1 - f) * f) / Math.hypot(u / ISLAND.a, v / ISLAND.b);
}
/** Which way a place lies from the middle, degrees round from x toward the back */
export const bearing = (x: number, z: number): number => (Math.atan2(z, x) * 180) / Math.PI;

/** The ledge: how far from the middle its rocks stand, m, every five degrees from `from` on */
const LEDGE = [
  { from: 45, r: [42.06, 39.54, 37.29, 37.94, 39.37, 38.03, 35.91, 36.67, 38.45, 37.55, 35.66, 36.55, 38.7, 38.26, 36.6, 37.6, 40.05, 40, 39.53], up: 2.2 },
  { from: -155, r: [43.84, 40.42, 39.55, 41.08, 41.01, 38.46, 37.44, 39.03, 39.26, 36.94, 35.99, 37.76, 38.43, 36.45, 35.63, 37.64, 38.77, 37.17, 36.48, 38.68, 40.21, 38.92, 38.25, 40.51, 42.27, 41.11, 41.34], up: 1.25 },
];

/** Headlands and islands off the field: x, z and how far each reaches. The camp's on the right, the cliffs' behind and on the left */
const OFF: Array<[number, number, number]> = [[61, 7, 13], [59, 26, 8], [1, 52, 13.5], [-54, 12, 12], [41, -39, 11], [-37, -42, 9], [-83, -30, 6.5], [84, -34, 6], [-74, 52, 6], [72, 54, 5.5]];
/** Where the turf leaves the shore to the sand: x, z and how far it draws back. The canoes lie in the first */
const COVES: Array<[number, number, number]> = [[63, 27, 10], [-61, -15, 10], [9, -56, 9], [-30, 47, 7]];
/** The field's swells: the middle of each, how high it stands and how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [[-27, -5, 2.5, 18, 24], [-22, 18, 1, 15, 12], [26, -1, 2.3, 15, 19], [3, 21, 1.1, 18, 10], [-3, -21, 1.1, 20, 11]];
/** What must lie level: the middle of each, how far it reaches and how far round it the ground takes to rise again. The dancing floor, the camp, the hollow a cave is built in (campaign/stagePresentation.ts `tribeCave`) */
const FLAT: Array<[number, number, number, number]> = [[0, 0, 9.5, 8], [38.6, 10.8, 6, 12], [23, -20, 6, 9]];

/** The trail: from the idols on the left to the dancing floor; and from there to the camp, between the trees as the old map leaves them, and out to the canoes */
const TRAIL: Pt[][] = [
  [[-41.4, -0.3], [-37, -1.4], [-30, -4.2], [-22, -3.4], [-14.5, 0.6], [-6, 1.5]],
  [[6, -1.2], [14, -4], [22, -3.4], [29, 0.6], [35, 3.6], [40, 4.2], [43.6, 4.9], [45.3, 7.6], [44.4, 10.8], [44, 13.6], [44.6, 17.6], [44.8, 21], [48, 23.8], [54, 24.4], [61, 26]],
];
export const LINES = TRAIL.map((r) => flowing(r, 5));
/** Half the trail's width; how far across the dancing floor is and the camp's bare earth, m from their middles */
export const LANE = 1.1, FLOOR = 8.6;
export const CAMP: [number, number, number] = [38.7, 10.9, 6.4];

/** How far from the middle the ledge runs at a bearing, how high the shelf behind it stands there, and how much of a shelf it is, 0 to 1 */
export function shelfAt(deg: number): { r: number; up: number; much: number } {
  for (const { from, r, up } of LEDGE) {
    const to = from + (r.length - 1) * 5, much = ease((deg - from + 11) / 13) * ease((to + 11 - deg) / 13);
    if (much <= 0) continue;
    const t = Math.min(r.length - 1.001, Math.max(0, (deg - from) / 5)), k = Math.floor(t);
    return { r: r[k] + (r[k + 1] - r[k]) * (t - k), up, much };
  }
  return { r: 40, up: 0, much: 0 };
}

/** How far inland a place lies, m; less than nothing at sea */
function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 5, z * 0.045, 1207) * 12, wz = z + rough(x * 0.045 + 41, z * 0.045, 1208) * 12;
  let d = -oval(wx, wz) - 4.2;
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 8);
  // whatever its coast does, all that men may be set down on is land
  return -Math.min(d + rough(x * 0.17, z * 0.17, 1209) * 3.2, -oval(x, z) - 2.6);
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves a strip of sand along the coast, broad in the coves */
function turfAt(x: number, z: number, shore: number): number {
  const beach = 0.9 + Math.max(0, (noise(x * 0.04 + 3, z * 0.04, 1267) - 0.44) * 9), w = 8 * rough(x * 0.05, z * 0.05, 1268), v = 8 * rough(x * 0.05 + 17, z * 0.05, 1269);
  let t = shore - beach;
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore - 0.9, Math.max(t, oval(x, z) + 0.9));
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.05, z * 0.05, 1287) - 0.5) * 9, wz = z + (noise(x * 0.05 + 11, z * 0.05, 1288) - 0.5) * 9, r = Math.hypot(x, z), shelf = shelfAt(bearing(x, z));
  let h = 0, level = 1;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  h += 0.6 * noise(x * 0.08, z * 0.08, 1289);
  for (const [a, b, q, far] of FLAT) level *= ease((Math.hypot(x - a, z - b) - q) / far);
  // (behind the ledge the shelf; at either end of the field, where there is none, the ground climbs slowly under the trees)
  const behind = ease((r - shelf.r + 3.4) / 7.4), bank = ease((r - 36) / 15) * (x < 0 ? 1.7 : 1.1) * (1 - shelf.much);
  return (h * (1 - 0.6 * behind * shelf.much) + bank) * level + shelf.up * shelf.much * behind;
}

export interface TribalLand {
  /** How far in from its edge a place on each board lies, m: the sand's; the turf with all that is let into it (`mead`), and without (`turf`); the bare earth let into it */
  shore: Lay; mead: Lay; turf: Lay; earth: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board */
  hills: Lay; high: Lay;
}

let made: TribalLand | null = null;
export function land(): TribalLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12);
  // (how far off the trail, the dancing floor and the camp together)
  const off = new Lay(hx, hz, step, (x, z) => {
    const camp = Math.hypot(x - CAMP[0], z - CAMP[1]) - CAMP[2] + 2.4 * rough(x * 0.16, z * 0.16, 1270);
    return melt(melt(offLines(LINES, x, z) - LANE + 0.7 * rough(x * 0.2, z * 0.2, 1233), camp, 2.5), Math.hypot(x, z) - FLOOR, 2);
  });
  const mead = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : turfAt(x, z, shore.at[o]))).mend(12), turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o])).mend(12);
  // (the bare earth is a board that goes a little way under the turf, and out onto the sand past its edge)
  const earth = new Lay(hx, hz, step, (_x, _z, o) => Math.min(0.3 - off.at[o], mead.at[o] + 1.4, shore.at[o] - 0.6)).mend(12);
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 10)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = mead.read(x, z), q = earth.read(x, z) - 0.3, h = hills.read(x, z);
    let y = LEVEL.sand + (LEVEL.sea - LEVEL.sand) * ease(-s / 1.4);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP) y += (h - LEVEL.earth - y) * ease(1 + q / STEP);
    return y;
  });
  return (made = { shore, mead, turf, earth, hills, high });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
