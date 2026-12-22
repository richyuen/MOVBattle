// The lie of the snow farm's land as it is carved: two boards of snow with the frozen river between them, both on one board of ice that runs out past them
// into a cold sea. The snow drifts into low hills behind each army; the river's banks, the farm, the mill and the bridge's ends are level, and the
// bridge is humped. Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts): what the set is cut by (relief/maps/farmer_snow.ts) and how high
// the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, melt, noise, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the ice's; the snow's edge is at 0 */
export const LEVEL = { sea: -1.5, ice: -0.42 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;

/** The river's middle, and how far its banks lie either side of it (map/tabs/farmer_snow.ts) */
export const RIVER = 2;
export const riverAt = (z: number): number => 1.4 * Math.sin(z * 0.075);
/** The bridge: how far its ends lie from the river's middle, how high its crown stands, how far its deck and its parapets reach either way */
export const BRIDGE = { half: 5.4, crown: 0.75, deck: 2.6, rail: 3.15 };
export const deckAt = (x: number): number => BRIDGE.crown * Math.max(0, 1 - (x / BRIDGE.half) ** 2);

const OFF: Array<[number, number, number]> = [[60, 24, 7], [-61, -12, 8], [30, 57, 9], [-32, 56, 10], [-50, 44, 9], [52, -42, 9], [-22, -57, 9], [-84, 30, 6], [70, 54, 7], [-72, -46, 6], [84, -22, 4.5], [2, 59, 10], [-52, -42, 8], [20, -58, 8]];
/** The snow's hills: the middle of each, how high it stands, how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [
  [-31, -3, 2.7, 25, 36], [32, 3, 2.7, 25, 36], [-35, 18, 1.5, 19, 17], [30, 25, 2, 21, 18], [-27, -28, 1.9, 20, 18], [34, -19, 1.4, 17, 15], [14, 38, 1.3, 15, 14],
];
/** What must stand level: the middle of each and how far it reaches along x and z. The houses, the fence, the mill, the great boulder, the bridge's ends */
const FLAT: Array<[number, number, number, number]> = [[-26, 36, 3.8, 3.3], [-11, 39, 3.8, 3.3], [-16.5, 24, 3.8, 0.9], [7, -34.6, 4.5, 11.4], [30, -28, 4.1, 4.1], [0, 0, 7, 3.4]];

/** How far inside the field's oval a place lies, m, true along its edge: men have only ever been set down within it (54 by 48 m) */
export function field(x: number, z: number): number {
  const u = x / 54, v = z / 48, f = Math.hypot(u, v);
  return f < 0.01 ? 48 : ((1 - f) * f) / Math.hypot(u / 54, v / 48);
}

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 5, z * 0.045, 401) * 12, wz = z + rough(x * 0.045 + 50, z * 0.045, 402) * 12;
  let d = -field(wx * 0.965, wz * 0.95) - 1;
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 7);
  // (sawn into flatter bays than sand is; and some of it shows all round the snow)
  return -Math.min(d + rough(x * 0.13, z * 0.13, 403) * 4, -field(x, z) - 2.2);
}

/** How far in from the snow's edge a place lies: the field's oval where men may be set down, drifting out past it along the back shore and the front, and parted by the river */
function snowAt(x: number, z: number, shore: number): number {
  const drift = ease((Math.abs(z) - 41) / 5) * Math.max(0, rough(x * 0.06, z * 0.06, 411) * 22 + 3.5);
  return Math.min(field(x, z) + drift, shore - 1.4, Math.abs(x - riverAt(z)) - RIVER);
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.04, z * 0.04, 421) - 0.5) * 9, wz = z + (noise(x * 0.04 + 11, z * 0.04, 422) - 0.5) * 9;
  let h = 0, level = ease((Math.abs(x) - 4) / 14);
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, hx, hz] of FLAT) level *= ease((outside(x - a, z - b, hx, hz, 1.5) - 0.8) / 7);
  return (h + 0.7 * noise(x * 0.075, z * 0.075, 423)) * level;
}

export interface SnowLand {
  /** How far in from its edge a place on each board lies, m */
  shore: Lay; snow: Lay;
  /** How high the snow's top stands, m; and the ground as the men walk it, from board to board and over the bridge */
  drifts: Lay; high: Lay;
  ice: Pt[][];
}

let made: SnowLand | null = null;
export function land(): SnowLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12), snow = new Lay(hx, hz, step, (x, z, o) => snowAt(x, z, shore.at[o]));
  // (a board is level at its edge and swells behind it)
  const drifts = new Lay(hx, hz, step, (x, z, o) => (snow.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(snow.at[o] / 16)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = snow.read(x, z), over = Math.abs(z);
    let y = LEVEL.ice + (LEVEL.sea - LEVEL.ice) * ease(-s / 1.2);
    if (t > -STEP) y += (drifts.read(x, z) - y) * ease(1 + t / STEP);
    if (over < BRIDGE.rail && Math.abs(x) < BRIDGE.half) y += (Math.max(y, deckAt(x)) - y) * (1 - ease((over - BRIDGE.deck) / (BRIDGE.rail - BRIDGE.deck)));
    return y;
  });
  return (made = { shore, snow, drifts, high, ice: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
