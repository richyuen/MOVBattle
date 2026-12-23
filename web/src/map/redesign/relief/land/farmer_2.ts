// The lie of the walled farm's land as it is carved: one thick board of turf on one of sand, lanes let into it, and every field a board of its own laid on it.
// It rolls in broad swells, a long one under the wheat and another under the pastures, and the walls ride over them (relief/farmyard.ts `stoneWall`); only the
// houses stand level. The lanes go through every gap the old map leaves in its walls, so that they make one round of the whole farm. Worked out once, on
// grids, as Tribal Hills' is (relief/land/tribal_hills.ts): what the set is cut by (relief/maps/farmer_2.ts) and how high the ground stands.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the sand's; the turf's edge is at 0, a lane lies `road` under the turf beside it, a field `field` over it */
export const LEVEL = { sea: -1.6, sand: -0.45, road: 0.13, field: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
/** How far off a board's edge the drawn ground has come down to what lies under it, m */
const STEP = 0.5;

/** Spits and islands off the field: x, z and how far each reaches. The mill's knoll at the back left, the barn's headland at the back right */
const OFF: Array<[number, number, number]> = [[-47, 46, 13], [37, 49, 13], [-6, 53, 12], [-60, -6, 9], [59, -18, 9], [-46, -46, 9], [48, -42, 10], [20, -52, 7], [-84, 26, 6], [82, 34, 5.5], [-78, -40, 5.5], [84, -34, 6.5]];
/** Where the turf leaves the shore to the sand: x, z and how far it draws back */
const COVES: Array<[number, number, number]> = [[62, 8, 10], [-62, 18, 9], [22, -56, 9], [-22, -56, 7], [14, 58, 8], [-61, -26, 7]];
/** The turf's hills: the middle of each, how high it stands and how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [
  [-13, 9, 1.7, 17, 17], [-14, -12, 0.9, 16, 13], [27, 3, 2.5, 22, 25], [25, -21, 1, 18, 14], [-30, -36, 1.4, 24, 15], [-48, 0, 1, 14, 22], [-46, 43, 2.1, 21, 20], [36, -42, 0.9, 16, 11], [12, 36, 0.8, 16, 12], [50, 14, 1.2, 12, 18],
];
/** What must stand level: the middle of each and how far it reaches along x and z. The farmhouse and its yard, the granary, the shepherd's hut, the barn */
const FLAT: Array<[number, number, number, number]> = [[-14, 35, 6, 6], [-34.7, 26, 3, 3], [35.4, 25.3, 3, 3], [36, 46, 4.5, 5.5]];

/** The lanes: from the granary down past the garden, through the front field and up the middle to the farmhouse; across the pasture by the gap in the garden's fence; and through the wheat to the ploughland and the front shore */
const LANES: Pt[][] = [
  [[-35.4, 21], [-35.5, 13], [-35.4, 4], [-35, -8], [-33.2, -16], [-32.4, -20.5], [-30.4, -25.5], [-26, -31], [-18, -34], [-9, -33.8], [-2.5, -32.8], [1, -30.4], [1.9, -25], [1.5, -12], [1.2, 2], [0.9, 14], [0, 24], [-3.2, 27.6], [-9, 28.3], [-13.6, 30], [-14, 33]],
  [[1.2, 1], [-8, 2.4], [-18, 5], [-26, 5.6], [-31, 4.7], [-35.4, 4.6]],
  [[1.4, -4], [8, -7.4], [15, -13.6], [19.4, -22], [20.8, -31], [20.4, -38], [21.6, -46], [23, -56]],
];
export const LINES = LANES.map((r) => flowing(r, 5));
/** Half a lane's width, m, and the turf left between a lane and a field */
export const LANE = 1.5, VERGE = 1.9;

/** The fields: the middle of each, half its width and its depth, how far it is turned (its rows run down its depth), and what grows on it */
export interface Field { x: number; z: number; hx: number; hz: number; turn: number; what: "wheat" | "reaped" | "stubble" | "plough" | "cabbages" | "pumpkins" | "bloom" }
export const FIELDS: Field[] = [
  { x: 23.2, z: -3.5, hx: 19.2, hz: 25.8, turn: 0, what: "wheat" },
  { x: 12.4, z: -17.4, hx: 8.4, hz: 11.9, turn: 0, what: "reaped" },
  { x: -28.4, z: -34.2, hx: 12.6, hz: 24.2, turn: Math.PI / 2, what: "stubble" },
  { x: 11.8, z: -41.2, hx: 6.9, hz: 6, turn: 0.05, what: "plough" },
  { x: 33.8, z: -41, hx: 9.6, hz: 6, turn: -0.04, what: "cabbages" },
  { x: -28.65, z: -12.6, hx: 1.95, hz: 4.6, turn: 0, what: "pumpkins" },
  { x: -28.65, z: -2.8, hx: 1.95, hz: 4.4, turn: 0, what: "bloom" },
  { x: -28.65, z: 14.8, hx: 1.95, hz: 5.9, turn: 0, what: "cabbages" },
];
/** Where the reapers have got to: the lane through the wheat, as how far back it lies at each x. In front of it the corn is cut */
const reaped = (x: number, z: number): boolean => { const run = LINES[2]; let at = -Infinity; for (let k = 1; k < run.length; k++) if (x >= run[k - 1][0] && x < run[k][0]) at = Math.max(at, run[k - 1][1]); return x < 20.8 && z < at; };
/** How far in from its edge a place in a field lies, m; its corners round and its sides a little out of true, as they were ploughed */
export function inField(f: Field, x: number, z: number): number {
  const c = Math.cos(f.turn), s = Math.sin(f.turn), u = (x - f.x) * c + (z - f.z) * s, v = (z - f.z) * c - (x - f.x) * s, small = Math.min(1, f.hx / 6);
  let d = -outside(u, v, f.hx, f.hz, 2.6 * small) - 1.1 * small * rough(x * 0.13, z * 0.13, 1232);
  // (the corn stops short of the corner where its stacks are built)
  if (f.what === "wheat") d = Math.min(melt(d, Math.hypot(x - 38.6, z + 29) - 7.6, 3), reaped(x, z) ? -1 : 9);
  if (f.what === "reaped") d = Math.min(d, reaped(x, z) ? 9 : -1);
  return d;
}

/** How far inside the old field's oval a place lies, m, true along its edge: men have only ever been set down within it (54 by 48 m) */
export function oval(x: number, z: number): number {
  const u = x / 54, v = z / 48, f = Math.hypot(u, v);
  return f < 0.01 ? 48 : ((1 - f) * f) / Math.hypot(u / 54, v / 48);
}

/** How far inland a place lies, m; less than nothing at sea */
function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 13, z * 0.045, 1204) * 13, wz = z + rough(x * 0.045 + 50, z * 0.045, 1205) * 13;
  let d = outside(wx, wz, 58, 51.5, 21);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 8);
  // whatever its coast does, all that men may be set down on is land, and so is what the mill and the barn stand on
  return -Math.min(d + rough(x * 0.17, z * 0.17, 1206) * 3.2, -oval(x, z) - 2.6, Math.hypot(x + 46, z - 44) - 8, Math.hypot(x - 36, z - 46) - 9);
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves a strip of sand along the coast, broad here and narrow there */
function turfAt(x: number, z: number, shore: number): number {
  const beach = 0.9 + Math.max(0, (noise(x * 0.04 + 8, z * 0.04, 1264) - 0.46) * 10), w = 8 * rough(x * 0.05, z * 0.05, 1265), v = 8 * rough(x * 0.05 + 17, z * 0.05, 1266);
  let t = shore - beach;
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore - 0.9, Math.max(t, oval(x, z) + 0.9));
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.04, z * 0.04, 1284) - 0.5) * 9, wz = z + (noise(x * 0.04 + 11, z * 0.04, 1285) - 0.5) * 9;
  let h = 0, level = 1;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, hx, hz] of FLAT) level *= ease((outside(x - a, z - b, hx, hz, 1) - 0.6) / 8);
  return (h + 0.7 * noise(x * 0.075, z * 0.075, 1286)) * level;
}

export interface WalledLand {
  /** How far in from its edge a place on each board lies, m: the sand's; the turf with its lanes and all (`mead`) and its pieces between them; the lanes', the fields' together */
  shore: Lay; mead: Lay; turf: Lay; lane: Lay; crop: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board */
  hills: Lay; high: Lay;
}

let made: WalledLand | null = null;
export function land(): WalledLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12), off = new Lay(hx, hz, step, (x, z) => offLines(LINES, x, z));
  const mead = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : turfAt(x, z, shore.at[o]))).mend(12), turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o] - LANE)).mend(12);
  // (a lane's board goes a little way under the turf on either side, and out onto the sand past the turf's edge)
  const lane = new Lay(hx, hz, step, (_x, _z, o) => Math.min(LANE + 0.3 - off.at[o], mead.at[o] + 1.4, shore.at[o] - 0.6)).mend(12);
  const crop = new Lay(hx, hz, step, (x, z, o) => { let c = -9; for (const f of FIELDS) c = Math.max(c, inField(f, x, z)); return Math.min(c, turf.at[o] - VERGE); });
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 12)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = mead.read(x, z), q = lane.read(x, z) - 0.3, f = crop.read(x, z), h = hills.read(x, z);
    let y = LEVEL.sand + (LEVEL.sea - LEVEL.sand) * ease(-s / 1.4);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP) y += (h - LEVEL.road - y) * ease(1 + q / STEP);
    if (f > -STEP) y += (h + LEVEL.field - y) * ease(1 + f / STEP);
    return y;
  });
  return (made = { shore, mead, turf, lane, crop, hills, high });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
