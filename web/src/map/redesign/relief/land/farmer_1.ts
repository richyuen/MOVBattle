// The lie of the river farm's land as it is carved: two thick boards of turf on one of sand, that one on a broader one of earth, and the river cut through the
// upper two from a pool under the spring's rocks at the back to the front shore, where it falls into a sea lying lower than on the other maps. The turf swells
// into low hills behind each army; lanes are let into it, and every field is a board of its own laid on it. The river's banks, the farm, the mill and the
// bridge's ends are level, and the bridge is humped as the map's own is. Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts): what the
// set is cut by (relief/maps/farmer_1.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost, the earth's, the sand's and the river's; the turf's edge is at 0, a lane lies `road` under the turf beside it, a field `field` over it */
export const LEVEL = { sea: -3, earth: -1.75, sand: -0.5, water: -0.85, road: 0.13, field: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;
/** How far the board of earth runs out past the sand's edge, m */
export const SKIRT = 2.1;

// ---- the map's own numbers (map/tabs/farmer_1.ts) --------------------------------------------------------------------------------

/** How far the river's banks lie either side of its middle. It drowns a man in boxes, each about a middle of its own: the river bends from one's to the next's */
export const RIVER = 2;
const MIDDLES = [0, 1.36, 1.9, 1.28, -0.11, -1.44, -1.89], ENDS = [4, 12, 20, 28, 36, 44];
export function riverAt(z: number): number {
  let x = 0;
  for (let k = 0; k < ENDS.length; k++) x += (MIDDLES[k + 1] - MIDDLES[k]) * ease((Math.abs(z) - ENDS[k] + 2.4) / 4.8);
  return z < 0 ? -x : x;
}
/** The bridge: how far its ends lie from the river's middle, how far its deck and its walls reach either way; and how high the deck lies */
export const BRIDGE = { half: 6.5, deck: 2.6, rail: 3.2 };
export const deckAt = (x: number): number => { const u = Math.min(1, Math.abs(x) / BRIDGE.half); return (1 - u * u) * (1 - 0.25 * u * u); };
/** The two houses of the mill, the wheel between them */
export const MILL = { z: -41, west: -5.75, east: 8.86, hx: 4.7, hz: 5.2 };

// ---- the shapes -------------------------------------------------------------------------------------------------------------------

/** The pool under the spring: its middle and how far it reaches */
export const POOL = { x: -1.9, z: 53.6, r: 4.2 };
/** Spits and islands off the field: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[-3, 63, 13], [50, 46, 12], [-50, 46, 12], [-26, 56, 9], [-52, -42, 9], [49, -44, 9], [61, 6, 8], [-62, -14, 8], [82, 26, 5.5], [-81, 12, 6], [76, -40, 5], [-72, -52, 5.5], [26, 60, 8]];
/** Where the turf leaves the shore to the sand: x, z and how far it draws back */
const COVES: Array<[number, number, number]> = [[63, 2, 7], [-61, -20, 8.5], [59, 30, 8], [-61, 22, 9], [26, -55, 7], [-30, -56, 8]];
/** The turf's hills: the middle of each, how high it stands and how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [
  [-33, -13, 2.1, 22, 21], [-16, 14, 1, 15, 14], [-46, 14, 1.4, 16, 18], [31, 7, 2.2, 23, 21], [17, -20, 0.9, 14, 15], [44, -17, 1.6, 18, 18], [27, 33, 1.2, 18, 16], [-47, 44, 1.5, 16, 14], [48, 42, 1.4, 16, 15],
];
/** What else must stand level: the middle of each and how far it reaches along x and z. The farm's houses and its yard, the mill, the dovecote, the windmill */
const FLAT: Array<[number, number, number, number]> = [[-26, 36, 3.5, 3], [-11, 39, 3.5, 3], [-19, 36, 4, 4], [-5.75, -41, 4.7, 5.2], [8.86, -41, 4.7, 5.2], [-40, 30, 2.5, 2.5], [47, 43, 3.2, 3.2]];

/** The lanes, from the bridge out to the shore on either hand, up to the farm's yard and down to the mill */
const LANES: Pt[][] = [
  [[-5, 0], [-13, 0.6], [-24, -1.4], [-35, -5.6], [-47, -10], [-60, -15], [-70, -18]],
  [[-13, 0.6], [-17.4, 8], [-20, 18], [-20, 30], [-18.6, 38]],
  [[5, 0], [13, -1.6], [24, -5], [36, -6.4], [48, -3.6], [61, 1], [70, 4]],
  [[8.5, -0.6], [8.4, -10], [8.4, -22], [8.8, -36]],
];
export const LINES = LANES.map((r) => flowing(r, 5));
export const LANE = 1.5;

/** The fields: the middle of each, half its width and depth, how far round it lies (radians) and what grows there */
export interface Field { x: number; z: number; hx: number; hz: number; turn: number; what: "wheat" | "barley" | "plough" | "lavender" | "pumpkins" | "cabbages" | "sunflowers" }
export const FIELDS: Field[] = [
  { x: 12.8, z: 31.4, hx: 5.2, hz: 11.4, turn: 0.03, what: "wheat" },
  { x: 26.6, z: 31.4, hx: 6.4, hz: 10.8, turn: -0.05, what: "barley" },
  { x: 17, z: -20, hx: 6.2, hz: 11, turn: 0.05, what: "plough" },
  { x: -14.6, z: -18.6, hx: 6.3, hz: 10.4, turn: 0.04, what: "lavender" },
  { x: -35, z: 5.4, hx: 6.6, hz: 6.4, turn: -0.22, what: "pumpkins" },
  // (and two in the front corners, off the old field)
  { x: -47.5, z: -42.6, hx: 6.4, hz: 4.4, turn: 0.1, what: "cabbages" },
  { x: 46.5, z: -42.8, hx: 6, hz: 4, turn: -0.12, what: "sunflowers" },
];
/** How far in from its edge a place in a field lies, m; its corners round and its sides a little out of true, as they were ploughed */
export function inField(f: Field, x: number, z: number): number {
  const c = Math.cos(f.turn), s = Math.sin(f.turn), u = (x - f.x) * c + (z - f.z) * s, v = (z - f.z) * c - (x - f.x) * s;
  return -outside(u, v, f.hx, f.hz, 2) - 0.9 * rough(x * 0.13, z * 0.13, 1231);
}

/** How far inside the old field's oval a place lies, m, true along its edge: men have only ever been set down within it (54 by 48 m) */
export function oval(x: number, z: number): number {
  const u = x / 54, v = z / 48, f = Math.hypot(u, v);
  return f < 0.01 ? 48 : ((1 - f) * f) / Math.hypot(u / 54, v / 48);
}

/** How far a place lies from the river's water and the pool's, m; less than nothing in it */
export function dry(x: number, z: number): number {
  const past = Math.max(0, z - POOL.z), river = Math.hypot(x - riverAt(Math.min(z, POOL.z)), past) - RIVER;
  return melt(river, Math.hypot(x - POOL.x, z - POOL.z) - POOL.r, 2.5);
}

/** How far inland a place lies, m, the river left out of it; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 3, z * 0.045, 1201) * 13, wz = z + rough(x * 0.045 + 40, z * 0.045, 1202) * 13;
  let d = outside(wx, wz, 58.5, 52, 22);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 7);
  d = melt(d, outside(wx + 2, wz - 58, 21, 14, 11), 9); // (the spring's own headland, broad enough that no slot of sea is left on either side of it)
  // whatever its coast does, all that men may be set down on is land, and the mill and the spring stand on it
  return -Math.min(d + rough(x * 0.17, z * 0.17, 1203) * 3.2, -oval(x, z) - 2.6, outside(x - 1.6, z + 41, 15, 9.6, 4), Math.hypot(x + 2, z - 61) - 12);
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves a strip of sand along the coast, broad here and narrow there, and a ledge of it along the river */
function turfAt(x: number, z: number, shore: number): number {
  const beach = 0.9 + Math.max(0, (noise(x * 0.04 + 8, z * 0.04, 1261) - 0.48) * 9), w = 8 * rough(x * 0.05, z * 0.05, 1262), v = 8 * rough(x * 0.05 + 17, z * 0.05, 1263);
  let t = shore - beach;
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore - 0.9, Math.max(t, oval(x, z) + 0.9), dry(x, z) - 0.32);
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.04, z * 0.04, 1281) - 0.5) * 9, wz = z + (noise(x * 0.04 + 11, z * 0.04, 1282) - 0.5) * 9;
  let h = 0, level = ease((dry(x, z) - 2.6) / 11) * ease((outside(x, z, 6.5, 2.8, 1) - 0.8) / 7);
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, hx, hz] of FLAT) level *= ease((outside(x - a, z - b, hx, hz, 1) - 0.6) / 7);
  return (h + 0.7 * noise(x * 0.075, z * 0.075, 1283)) * level;
}

export interface FarmLand {
  /** How far in from its edge a place on each board lies, m: the land's whole (`coast`), the sand's board with the river cut out of it, the river's own; the turf with its lanes and all (`mead`) and its pieces between them; the lanes', the fields' together */
  coast: Lay; shore: Lay; river: Lay; mead: Lay; turf: Lay; lane: Lay; crop: Lay;
  /** How far a place lies from the middle of the nearest lane, m */
  off: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board and over the bridge */
  hills: Lay; high: Lay;
}

let made: FarmLand | null = null;
export function land(): FarmLand {
  if (made) return made;
  const { hx, hz, step } = GRID, coast = new Lay(hx, hz, step, inland).mend(12), wet = new Lay(hx, hz, step, dry), off = new Lay(hx, hz, step, (x, z) => offLines(LINES, x, z));
  const shore = new Lay(hx, hz, step, (_x, _z, o) => Math.min(coast.at[o], wet.at[o]));
  // (the river's board goes a little way under its banks, and stands out over the shore where it falls)
  const river = new Lay(hx, hz, step, (_x, _z, o) => Math.min(0.4 - wet.at[o], coast.at[o] + 0.5));
  const mead = new Lay(hx, hz, step, (x, z, o) => (coast.at[o] < -2 ? coast.at[o] : turfAt(x, z, coast.at[o]))).mend(12), turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o] - LANE)).mend(12);
  // (and a lane's a little way under the turf on either side, and out onto the sand past the turf's edge)
  const lane = new Lay(hx, hz, step, (_x, _z, o) => Math.min(LANE + 0.3 - off.at[o], mead.at[o] + 1.4, coast.at[o] - 0.6, wet.at[o] - 0.5)).mend(12);
  const crop = new Lay(hx, hz, step, (x, z, o) => { let c = -9; for (const f of FIELDS) c = Math.max(c, inField(f, x, z)); return Math.min(c, turf.at[o] - 0.75); });
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 14)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const c = coast.read(x, z), s = shore.read(x, z), t = mead.read(x, z), q = lane.read(x, z) - 0.3, f = crop.read(x, z), h = hills.read(x, z), over = Math.abs(z);
    let y = c > 0 ? LEVEL.sand + (LEVEL.water - LEVEL.sand) * ease(-s / STEP) : LEVEL.sand + (LEVEL.sea - LEVEL.sand) * ease(-c / 2.4);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP) y += (h - LEVEL.road - y) * ease(1 + q / STEP);
    if (f > -STEP) y += (h + LEVEL.field - y) * ease(1 + f / STEP);
    if (over < BRIDGE.rail && Math.abs(x) < BRIDGE.half) y += (Math.max(y, deckAt(x)) - y) * (1 - ease((over - BRIDGE.deck) / (BRIDGE.rail - BRIDGE.deck)));
    return y;
  });
  return (made = { coast, shore, river, mead, turf, lane, crop, off, hills, high });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
