// The lie of the sky-land as it is carved: one deck of pale boards sawn to the shape of a cloud, high over a sea that is the dawn sky, with four wells cut
// right through it. The court between the wells, where the armies meet, is level; behind each of them lie gardens of turf, cloud-shaped too, that swell
// into low hills on either side of an avenue. Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts): what the set is cut by
// (relief/maps/fantasy_good.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, melt, noise, outside } from "../lay";

/** How high the tops of the boards lie, m: the sky's uppermost and the turf's edge; the deck is at 0 */
export const LEVEL = { sea: -6, turf: 0.3 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
const STEP = 0.5;

/** The wells (map/tabs/fantasy_good.ts): the middle of each. What stops a man is `hx` by `hz` across the half; the hole is cut `rim` inside that, for the rail to stand on, a round bite out of each corner */
export const WELLS: Pt[] = [[-16.5, -18.5], [16.5, -18.5], [-16.5, 18.5], [16.5, 18.5]];
export const WELL = { hx: 10.5, hz: 12.5, rim: 0.95, bite: 2.4 };
/** The avenue through the gardens: how far either side of its middle the turf keeps off it */
export const AVENUE = 5.2;

/** The lobes of the cloud: x, z and how far each reaches */
const LOBES: Array<[number, number, number]> = [
  [-52, -33, 10.5], [-38, -38, 8.5], [-25, -38.5, 7.4], [-11, -37.5, 9.4], [4, -39, 7.6], [18, -37.5, 9.2], [32, -39, 8], [46, -36, 10.6], [57, -25, 10], [60, -10, 8.8], [59.5, 4, 10.4], [59, 19, 9.2], [54, 33, 10.8],
  [41, 40.5, 8.8], [27, 41.5, 8], [12, 41, 9.6], [-4, 42.5, 9], [-19, 40.5, 8.8], [-33, 41.5, 8.4], [-47, 37.5, 10.6], [-57.5, 25, 9.6], [-60, 11, 8.6], [-60.5, -3, 10.2], [-58.5, -18, 9.4],
];
/** The gardens on the right, each a few lobes run together: x, z and how far each reaches. Those on the left are the same turned half round, as the two gates are */
const GARDENS: Array<[number, number, number]> = [[38, 12.6, 7], [46.5, 14.6, 9.1], [55, 12.2, 6.8], [51.5, 22.5, 7.6], [40.5, 21.8, 7.3], [37.4, -12, 6.5], [46, -13.6, 8.1], [54.6, -12.2, 6.8], [57, -20, 5.8]];
/** Their hills: the middle of each, how high it stands and how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [[45.5, 16.5, 1.7, 17, 13], [55, 13, 0.5, 9, 9], [47.5, -14, 1.35, 15, 10.5], [36.5, 13, 0.4, 8, 8]];

/** A rectangle's outline with a round bite out of each corner, as a frame's is, anticlockwise from above: `hx` by `hz` m across the half, `bite` m the bite's */
export function plaque(x: number, z: number, hx: number, hz: number, bite: number, n = 7): Pt[] {
  const out: Pt[] = [], H = Math.PI / 2;
  for (const [sx, sz, from] of [[1, -1, 2], [1, 1, 3], [-1, 1, 4], [-1, -1, 1]] as const) for (let k = 0; k <= n; k++) { const a = (from - k / n) * H; out.push([x + sx * hx + Math.cos(a) * bite, z + sz * hz + Math.sin(a) * bite]); }
  return out;
}
/** How far inside such an outline a place lies, m; less than nothing outside it */
export function inPlaque(x: number, z: number, hx: number, hz: number, bite: number): number {
  const a = Math.abs(x) - hx, b = Math.abs(z) - hz;
  return Math.min(Math.hypot(a, b) - bite, a > 0 && b > 0 ? -Math.hypot(a, b) : -Math.max(a, b));
}

/** How far inland a place lies, m; less than nothing over the sky */
export function inland(x: number, z: number): number {
  let d = outside(x, z, 58, 37, 8);
  for (const [a, b, r] of LOBES) d = melt(d, Math.hypot(x - a, z - b) - r, 0.9);
  return -d;
}
/** How far inside the nearest well's hole a place lies, m; less than nothing on the deck */
export function sunk(x: number, z: number): number {
  let d = -99;
  for (const [a, b] of WELLS) d = Math.max(d, inPlaque(x - a, z - b, WELL.hx - WELL.rim, WELL.hz - WELL.rim, WELL.bite));
  return d;
}
/** How far in from a garden's edge a place lies, m */
function garden(x: number, z: number): number {
  const s = x < 0 ? -1 : 1;
  let d = 99;
  for (const [a, b, r] of GARDENS) d = melt(d, Math.hypot(x * s - a, z * s - b) - r, 1.2);
  return Math.min(-d, Math.abs(z) - AVENUE);
}
function hillsAt(x: number, z: number): number {
  const s = x < 0 ? -1 : 1, wx = x * s + (noise(x * 0.06, z * 0.06, 1511) - 0.5) * 5, wz = z * s + (noise(x * 0.06 + 11, z * 0.06, 1512) - 0.5) * 5;
  let h = 0;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  return h + 0.35 * noise(x * 0.11, z * 0.11, 1513);
}

export interface SkyLand {
  /** How far in from its edge a place on each board lies, m: the deck with its wells cut out of it, the gardens' turf */
  shore: Lay; deck: Lay; turf: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board */
  hills: Lay; high: Lay;
  coast: Pt[][];
}

let made: SkyLand | null = null;
export function land(): SkyLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland), hole = new Lay(hx, hz, step, sunk), turf = new Lay(hx, hz, step, (x, z, o) => (Math.abs(x) < 28 || shore.at[o] < 0 ? -9 : garden(x, z))).mend(12);
  // (the hole in the deck's own top is cut a little wide: the rail round it covers that)
  const deck = new Lay(hx, hz, step, (_x, _z, o) => Math.min(shore.at[o], -hole.at[o] - 0.25));
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => LEVEL.turf + (turf.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(turf.at[o] / 7.5)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = turf.read(x, z);
    let y = LEVEL.sea * ease(-s / 1.2);
    if (t > -STEP) y += (hills.read(x, z) - y) * ease(1 + t / STEP);
    // (what falls into a well falls to the clouds; but not close by its rail, or the ring under a man beside it would tip over the edge)
    const w = Math.abs(x) < 29 ? hole.read(x, z) : -9;
    return w > 1 ? LEVEL.sea * ease(w - 1) : y;
  });
  return (made = { shore, deck, turf, hills, high, coast: shore.over(0) });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
