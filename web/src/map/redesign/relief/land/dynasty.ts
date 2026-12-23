// The lie of the garden's land as it is carved. The old map stands in steps: lawns a metre up beside the canals, four more a man and a half up behind them,
// sheer on every side. Here the lawns are one board of turf that rolls, a low rise along the middle and a hill in each quarter, as high where they were
// high, and only the water is cut into it with a wall on either hand: the pools and their arms, the moat round the paved court, the two outlets that run
// off the front of the island. A path runs round it all and one along either axis. What men cross water and climb by (bridges, the four stairs) is told
// here to the hair, since they walk on it.
// Worked out once, on grids: what the set is cut by (relief/maps/dynasty.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost, the rock's round the shore, the canals' water, a path under the turf beside it, the turf in the middle and on its hills */
export const LEVEL = { sea: -3.2, rock: -0.5, water: -0.6, path: 0.11, low: 0.97, hill: 2.52 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };

// ---- the map's own numbers (map/tabs/dynasty.ts) ------------------------------------------------------------------------------------

type Rect = [x0: number, x1: number, z0: number, z1: number];
/** Half of the paved court, m, and of the pit in it */
export const COURT = 7, PIT = 3;
/** The outlets' middles, and where each runs over the edge */
export const OUTLETS = [-34, 17], FALL = -48.2;
/** The pools and all that joins them: the moat's arms, the pools behind and before, the arms that run on from them between the hills, the side branches */
export const WATER: Rect[] = [
  // (one that runs into another runs a little way on in it, or there would be a crack where they meet)
  [-10, -7, -7, 9], [7, 10, -9, 9], [-19.6, 16, 7, 17], [31, 36.6, 7, 17], [-36.6, -31, -17, -7], [-3, 19.6, -17, -7],
  [32, 36, 16.5, 27], [-19, -15, 16.5, 27], [-36, -32, -27, -16.5], [15, 19, -27, -16.5], [-43.5, -40.5, -7, 7], [40.5, 43.5, -7, 7],
];
export const RUNS: Rect[] = OUTLETS.map((x): Rect => [x - 1.5, x + 1.5, -56, -30]);
/** The pagoda's footprint: men cannot walk there */
export const PAGODA = { x: 0, z: 19, half: 7.5, high: 3 };
/** The four stairs: middle, half across, where they begin and where they end, out from the middle line */
export const STAIR = { x: 27, half: 4, from: 13, to: 18, treads: 10 };

/** (`slab`: one long stone laid from bank to bank) */
export interface Crossing { x: number; z: number; half: number; wide: number; way: number; deck: (u: number) => number; slab?: boolean }
const arch = (half: number, up: number) => (u: number): number => up * (1 - (u / half) ** 2);
/** What crosses the water: its middle, half its length and its width, which way it runs, and how high it lies so far along it. (None from the front to the court, where the old map draws one: the water runs on under it, and whoever stepped on it drowned. A boat lies there instead.) */
export const CROSSINGS: Crossing[] = [
  // over the moat, from the court up to the lawns
  ...[0, Math.PI].map((way): Crossing => ({ x: 8.3 * Math.cos(way), z: 0, half: 4, wide: 2.4, way, deck: (u) => { const t = u / 8 + 0.5; return LEVEL.low * t + 0.72 * Math.sin(t * Math.PI); } })),
  // on either side of the pagoda, from the low lawns up onto the hill
  ...[-12.5, 12.5].map((x): Crossing => ({ x, z: 12.6, half: 5.6, wide: 2.4, way: Math.PI / 2, deck: (u) => { const t = u / 11.2 + 0.5; return LEVEL.low + (LEVEL.hill - LEVEL.low) * t + 0.8 * Math.sin(t * Math.PI); } })),
  ...OUTLETS.map((x): Crossing => ({ x, z: -39, half: 4.5, wide: 2.5, way: 0, deck: arch(4.5, 0.95) })),
  ...[-42, 42].map((x): Crossing => ({ x, z: 0, half: 2, wide: 2.4, way: 0, deck: (u) => LEVEL.low + arch(2, 0.1)(u) })),
  // where a pool ends and the arm beyond it begins there is a foot of dry ground
  ...[[-17, 17.3], [34, 17.3], [-34, -17.3], [17, -17.3]].map(([x, z]): Crossing => ({ x, z, half: 2.3, wide: 0.4, way: 0, deck: () => 2.42, slab: true })),
];

// ---- the shapes ----------------------------------------------------------------------------------------------------------------------

/** The paths, each a line down its middle: one round the garden, one from the landing to the court, one to either side, going by the gap in each fence of lanterns */
export const LINES: Pt[][] = [
  flowing([[-34, -39], [-12, -39.4], [0, -38.6], [17, -39], [34, -38.6], [46, -39.5], [51.5, -31], [50.5, -14], [51.5, 0], [50.5, 16], [51.5, 32], [44, 40.5], [26, 39], [6, 40], [-14, 38.6], [-34, 40], [-47, 40], [-51.5, 31], [-50.5, 15], [-51.5, 0], [-50.5, -15], [-51, -31], [-45, -38.6], [-34, -39]], 5),
  flowing([[0, -16.5], [0, -26], [0.6, -33], [0, -43], [-0.6, -56]], 5),
  flowing([[-12, 0], [-20, 0.2], [-28, -0.6], [-35.6, -1.75], [-42, 0], [-51.5, 0]], 5),
  flowing([[12, 0], [20, -0.4], [28, -2], [35.5, -3.8], [42, 0], [51.5, 0]], 5),
];
const PATH_HALF = 1.6;

/** The two gravel gardens, each round a pair of great rocks behind a gate: middle, and how far each reaches along x and z */
export const GRAVEL: Array<[number, number, number, number]> = [[-42.6, 29.8, 6.6, 5.4], [42.6, -31, 6.6, 4.8]];

/** Spits and islands off the garden: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[-58, 47, 10], [58, 46, 11], [-30, 58, 9], [30, 59, 8.5], [0, 60, 7], [63, -38, 7.5], [-60, -40, 6], [-82, 22, 5.5], [83, 6, 5], [-78, -30, 4.5], [76, 64, 5], [-74, 66, 5]];
/** Hills off the field, as they are told on the other maps: middle, how high, how far along x and z */
const HILLS: Array<[number, number, number, number, number]> = [[-59, -22, 1.5, 12, 13], [59, 24, 1.6, 12, 13], [-58, 44, 2.6, 17, 14], [57, 45, 2.8, 17, 14], [0, 52, 2.2, 40, 11], [60, -33, 1.5, 12, 12], [-22, -46, 0.7, 11, 6], [31, -46, 0.8, 11, 6]];

const box = (x: number, z: number, [a, b, c, d]: Rect): number => outside(x - (a + b) / 2, z - (c + d) / 2, (b - a) / 2, (d - c) / 2, 0.05);
/** How far into the canals a place lies, m, less than nothing on dry land; and into the outlets, which run on past the shore */
const pools = (x: number, z: number): number => -Math.min(...WATER.map((r) => box(x, z, r)));
const runs = (x: number, z: number): number => -Math.min(...RUNS.map((r) => box(x, z, r)));

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 3, z * 0.045, 1601) * 12, wz = z + rough(x * 0.045 + 44, z * 0.045, 1602) * 12;
  let d = outside(wx, wz - 1, 60, 46, 17);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 6);
  // whatever its coast does, all that men may be set down on is land, and all that is built stands on it; it draws back only where the outlets fall
  const land = Math.min(d + rough(x * 0.16, z * 0.16, 1603) * 3, outside(x, z, 65.5, 34.5, 7), outside(x, z + 4, 50, 45.5, 6));
  return Math.min(-land, ...OUTLETS.map((o) => outside(x - o, z + 60, 1.9, -FALL - 48.4 + 12, 0.3)));
}

/** The gravel's edge: how far into it a place lies */
const gravel = (x: number, z: number): number => Math.max(...GRAVEL.map(([a, b, u, v]) => (1 - Math.hypot((x - a) / u, (z - b) / v)) * v + 1.5 * rough(x * 0.13, z * 0.13, 1611)));

/** The turf's top, m: a rise along the middle, a hill in every quarter, low ground off it, level where anything is built */
function hillsAt(x: number, z: number): number {
  const ax = Math.abs(x), az = Math.abs(z), back = z > 0;
  const mid = LEVEL.low * (1 - ease(outside(x, z, 45, 14, 3) / 8));
  // (behind, the two hills are one, with the pagoda standing in it)
  const u = Math.max(0, back ? 0 : (14 - ax) / 9.5, (ax - 35) / 10), v = Math.max(0, (18.2 - az) / 5.2, (az - 27) / 9.5), up = 1 - ease(Math.hypot(u, v));
  let h = mid + (LEVEL.hill - mid) * up;
  // the way in from the front, and the gravel, lie low
  h *= ease((outside(x, z + 25, 2.6, 8, 1.5) - 0.2) / 7) * ease((Math.min(...GRAVEL.map(([a, b, p, q]) => outside(x - a, z - b, p - 1, q - 1, 3))) - 0.6) / 6);
  // (under a stair it runs straight up, a hand below the treads)
  if (Math.abs(ax - STAIR.x) <= STAIR.half && az >= STAIR.from && az <= STAIR.to) return LEVEL.low - 0.14 + ((LEVEL.hill - LEVEL.low) * (az - STAIR.from)) / (STAIR.to - STAIR.from);
  for (const [a, b, top, p, q] of HILLS) { const t = 1 - ((x - a) / p) ** 2 - ((z - b) / q) ** 2; if (t > 0) h += top * t * t; }
  // small swells where nothing stands: never by the water, on a stair or at a bridge's foot
  const clear = Math.min(-pools(x, z), outside(ax - STAIR.x, az - 15.5, STAIR.half, 3.5, 0.5), outside(x, z, 13, 8, 1), Math.hypot(ax - 12.5, z - 19) - 1);
  return h + 0.55 * (noise(x * 0.085, z * 0.085, 1621) - 0.2) * ease((clear - 1) / 5) * ease((outside(x, z + 25, 2.6, 8, 1.5) - 0.2) / 7);
}

export interface GardenLand {
  /** How far in from its edge a place on each board lies, m: the island, the turf with all that is let into it (`mead`), its pieces, the paths, the gravel, the canals with the outlets, and all that is cut down into the turf (`dug`: canals and court) */
  shore: Lay; mead: Lay; turf: Lay; path: Lay; gravel: Lay; canal: Lay; dug: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, but for the water, the court and what crosses them */
  hills: Lay; high: Lay;
}

let made: GardenLand | null = null;
export function land(): GardenLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12), off = new Lay(hx, hz, step, (x, z) => offLines(LINES, x, z)), canal = new Lay(hx, hz, step, (x, z) => Math.max(pools(x, z), runs(x, z)));
  const dug = new Lay(hx, hz, step, (x, z, o) => Math.max(canal.at[o], COURT - Math.max(Math.abs(x), Math.abs(z)))), grit = new Lay(hx, hz, step, (x, z) => gravel(x, z)).mend(12);
  // a ledge of rock shows along the shore, broad here and none there
  const mead = new Lay(hx, hz, step, (x, z, o) => shore.at[o] - 0.9 - Math.max(0, (noise(x * 0.05 + 8, z * 0.05, 1631) - 0.42) * 9)).mend(12);
  const turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], -dug.at[o], off.at[o] - PATH_HALF, -grit.at[o])).mend(6);
  const path = new Lay(hx, hz, step, (_x, _z, o) => Math.min(PATH_HALF + 0.3 - off.at[o], mead.at[o] + 1.2, shore.at[o] - 0.4, -dug.at[o] + 0.05, 0.6 - grit.at[o])).mend(6);
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 9)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = mead.read(x, z), q = Math.max(path.read(x, z) - 0.3, grit.read(x, z)), h = hills.read(x, z);
    let y = LEVEL.rock + (LEVEL.sea - LEVEL.rock) * ease(-s / 0.6);
    if (t > -0.5) y += (h - y) * ease(1 + t / 0.5);
    if (q > -0.5) y += (h - LEVEL.path - y) * ease(1 + q / 0.5);
    return y;
  });
  return (made = { shore, mead, turf, path, gravel: grit, canal, dug, hills, high });
}

const RUN = CROSSINGS.map((c) => ({ ...c, across: Math.abs(Math.sin(c.way)) > 0.5, sign: Math.sign(Math.abs(Math.sin(c.way)) > 0.5 ? Math.sin(c.way) : Math.cos(c.way)) }));
/** How high what men cross the water or climb by lies over a place, or null where there is none */
export function deckAt(x: number, z: number): number | null {
  for (const c of RUN) {
    const u = (c.across ? z - c.z : x - c.x) * c.sign, v = c.across ? x - c.x : z - c.z;
    if (Math.abs(u) <= c.half && Math.abs(v) <= c.wide) return c.deck(u);
  }
  const az = Math.abs(z);
  if (az >= STAIR.from && az <= STAIR.to && Math.abs(Math.abs(x) - STAIR.x) <= STAIR.half) return LEVEL.low + (Math.ceil(((az - STAIR.from) / (STAIR.to - STAIR.from)) * STAIR.treads - 1e-6) / STAIR.treads) * (LEVEL.hill - LEVEL.low);
  return null;
}

const wet = (x: number, z: number): boolean => { for (const [a, b, c, d] of WATER) if (x > a && x < b && z > c && z < d) return true; for (const [a, b, c, d] of RUNS) if (x > a && x < b && z > c && z < d) return true; return false; };
/** The cells of a grid, a metre square, where something other than the turf may be stood on: everywhere else, and it is asked for at every point of the ground, its height is read straight off */
function marked(): Uint8Array {
  const { hx, hz } = GRID, out = new Uint8Array(hx * 2 * hz * 2), mark = ([a, b, c, d]: Rect): void => { for (let j = Math.max(0, Math.floor(c + hz)); j <= Math.min(hz * 2 - 1, d + hz); j++) for (let i = Math.max(0, Math.floor(a + hx)); i <= Math.min(hx * 2 - 1, b + hx); i++) out[j * hx * 2 + i] = 1; };
  for (const r of [...WATER, ...RUNS]) mark(r);
  mark([-COURT, COURT, -COURT, COURT]);
  for (const c of RUN) mark(c.across ? [c.x - c.wide, c.x + c.wide, c.z - c.half, c.z + c.half] : [c.x - c.half, c.x + c.half, c.z - c.wide, c.z + c.wide]);
  for (const x of [-STAIR.x, STAIR.x]) for (const [a, b] of [[STAIR.from, STAIR.to], [-STAIR.to, -STAIR.from]]) mark([x - STAIR.half, x + STAIR.half, a, b]);
  return out;
}
let table: Lay | null = null, busy: Uint8Array | null = null;
/** (it says nothing of rolling: a canal's wall is a wall) */
export const ground: HeightField = (x, z) => {
  const i = Math.floor(x + GRID.hx), j = Math.floor(z + GRID.hz);
  if (i < 0 || j < 0 || i >= GRID.hx * 2 || j >= GRID.hz * 2 || !(busy ??= marked())[j * GRID.hx * 2 + i]) return (table ??= land().high).read(x, z);
  const over = deckAt(x, z);
  if (over !== null) return over;
  if (Math.abs(x) < COURT && Math.abs(z) < COURT) return 0;
  return wet(x, z) && z > FALL ? LEVEL.water : (table ??= land().high).read(x, z);
};
