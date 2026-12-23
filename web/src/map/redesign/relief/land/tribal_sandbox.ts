// The lie of the Tribal Sandbox's land as it is carved: a wide dry plain, half as large again as the other maps (its island is spread so in map/tabs/tribal_sandbox.ts).
// It lies lowest in its middle, where the beasts come to drink: a waterhole, dry by now, the paths they have worn running in to it from every side. From there it
// rises in long swells to the rocks that stand round it. Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts).
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the sand's; the turf's edge is at 0, and the bare earth let into it lies `earth` under it */
export const LEVEL = { sea: -1.5, sand: -0.45, earth: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
/** How far off a board's edge the drawn ground has come down to what lies under it, m */
const STEP = 0.5;

/** The old island, m from its middle to its rim: between an oval and a square (map/tabs/tribal_sandbox.ts `rimPoint`, spread) */
const ISLAND = { a: 78.3, b: 69.6, p: 3 };
export function rimAt(x: number, z: number): number {
  const a = Math.atan2(z, x), { p } = ISLAND;
  return (Math.abs(Math.cos(a) / ISLAND.a) ** p + Math.abs(Math.sin(a) / ISLAND.b) ** p) ** (-1 / p);
}
/** How far inside it a place lies, m: men have only ever been set down on it */
export const oval = (x: number, z: number): number => rimAt(x, z) - Math.hypot(x, z);

/** Headlands off the field: x, z and how far each reaches. The first is the beach the flamingos stand on */
const OFF: Array<[number, number, number]> = [[-68, -60, 10], [66, 62, 11], [-70, 60, 8], [70, -58, 9], [10, -73, 8]];
/** Where the turf leaves the shore to the sand: x, z and how far it draws back */
const COVES: Array<[number, number, number]> = [[-74, -64, 15], [82, 8, 9], [-84, -2, 8], [4, 78, 8], [36, -76, 8]];
/** The plain's swells: the middle of each, how high it stands and how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [[-29, 6, 2.7, 20, 24], [27, 7, 2.4, 19, 21], [-23, 46, 2, 22, 13], [3, -42, 2.3, 27, 15], [54, 14, 1.8, 17, 21], [-55, -9, 2.2, 15, 18], [32, -31, 1.6, 17, 13], [-58, 32, 1.6, 15, 18]];
/** What must lie level: the middle of each, how far it reaches and how far round it the ground takes to rise again. The waterhole, and the ring of stones */
const FLAT: Array<[number, number, number, number]> = [[-1, -3, 9, 13], [6.1, 35, 11, 9]];

/** The waterhole: its middle, and how far it reaches along x and z */
export const PAN = { x: -1, z: -3, a: 10, b: 7 };
/** The ring of stones: the middle of the horseshoe the old map's rocks stand in, open toward the plain's middle */
export const RING = { x: 6.1, z: 33.6, r: 5.6 };
/** The paths, each from the waterhole out: to the ring of stones, the balanced rock, the beach, and into the rocks on the right */
const TRAIL: Pt[][] = [
  [[-0.5, 1], [-1.4, 9], [1.6, 17], [6.2, 24], [6.6, 31]],
  [[-7, -2], [-16, 1.4], [-26, 5.6], [-37, 4.4], [-46, 1.6], [-52.6, 4.6]],
  [[-6, -6], [-14, -10.6], [-18.6, -21], [-25.4, -30.6], [-34, -38.6], [-39, -42.2], [-43.4, -43], [-48.4, -46.6], [-53.4, -51.6], [-60, -57.4], [-66, -60.5]],
  [[6, -4], [15, -8.4], [27, -9.6], [38, -5.6], [47.6, -6.6]],
];
export const LINES = TRAIL.map((r) => flowing(r, 5));
/** Half a path's width; how far the ground is trodden bare about the waterhole and in the ring; the trodden place among the rocks on the right, and the one about the balanced rock's foot */
const LANE = 0.85, TRODDEN = 2.1, YARD: [number, number, number] = [49, -6.6, 4.2], STALK: [number, number, number] = [-58, 5.8, 5.4];

/** How far inland a place lies, m; less than nothing at sea */
function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.04 + 5, z * 0.04, 1218) * 12, wz = z + rough(x * 0.04 + 41, z * 0.04, 1219) * 12;
  let d = -oval(wx, wz) - 4.6;
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 8);
  // whatever its coast does, all that men may be set down on is land; and it stays on the sheet it is printed on
  return -Math.max(Math.min(d + rough(x * 0.16, z * 0.16, 1220) * 3.4, -oval(x, z) - 2.6), Math.abs(x) - 90.5, Math.abs(z) - 84.5);
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves a strip of sand along the coast, broad in the coves */
function turfAt(x: number, z: number, shore: number): number {
  const beach = 0.9 + Math.max(0, (noise(x * 0.04 + 3, z * 0.04, 1221) - 0.46) * 9), w = 8 * rough(x * 0.05, z * 0.05, 1222), v = 8 * rough(x * 0.05 + 17, z * 0.05, 1223);
  let t = shore - beach;
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore - 0.9, Math.max(t, oval(x, z) + 0.9));
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.045, z * 0.045, 1224) - 0.5) * 11, wz = z + (noise(x * 0.045 + 11, z * 0.045, 1225) - 0.5) * 11;
  let h = 0, level = 1;
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  h += 0.7 * noise(x * 0.07, z * 0.07, 1226);
  for (const [a, b, q, far] of FLAT) level *= ease((Math.hypot(x - a, z - b) - q) / far);
  return h * level;
}

export interface PlainLand {
  /** How far in from its edge a place on each board lies, m: the sand's; the turf with all that is let into it (`mead`), and without (`turf`); the bare earth let into it, and the waterhole's clay in that */
  shore: Lay; mead: Lay; turf: Lay; earth: Lay; pan: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board */
  hills: Lay; high: Lay;
}

let made: PlainLand | null = null;
export function land(): PlainLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12);
  const pool = (x: number, z: number) => (Math.hypot((x - PAN.x) / PAN.a, (z - PAN.z) / PAN.b) - 1) * 8 + 3.4 * rough(x * 0.13, z * 0.13, 1227);
  // (how far off all that is trodden bare)
  const off = new Lay(hx, hz, step, (x, z) => {
    const wild = 2.2 * rough(x * 0.16, z * 0.16, 1228);
    const near = (x < 0 ? Math.hypot(x - STALK[0], z - STALK[1]) - STALK[2] : Math.hypot(x - YARD[0], z - YARD[1]) - YARD[2]) + wild * (x < 0 ? 0.6 : 1);
    return melt(melt(melt(offLines(LINES, x, z) - LANE + 0.7 * rough(x * 0.2, z * 0.2, 1229), pool(x, z) - TRODDEN + wild * 0.6, 3), Math.hypot(x - RING.x, z - RING.z) - RING.r + wild * 0.5, 2.5), near, 2.5);
  });
  const mead = new Lay(hx, hz, step, (x, z, o) => (shore.at[o] < -2 ? shore.at[o] : turfAt(x, z, shore.at[o]))).mend(12), turf = new Lay(hx, hz, step, (_x, _z, o) => Math.min(mead.at[o], off.at[o])).mend(12);
  // (the bare earth is a board that goes a little way under the turf, and out onto the sand past its edge)
  const earth = new Lay(hx, hz, step, (_x, _z, o) => Math.min(0.3 - off.at[o], mead.at[o] + 1.4, shore.at[o] - 0.6)).mend(12), pan = new Lay(hx, hz, step, (x, z) => (Math.abs(x) > 24 || Math.abs(z) > 24 ? -9 : -pool(x, z))).mend(12);
  // (a board is level at its edge and swells behind it)
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 12)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = mead.read(x, z), q = earth.read(x, z) - 0.3, h = hills.read(x, z);
    let y = LEVEL.sand + (LEVEL.sea - LEVEL.sand) * ease(-s / 1.4);
    if (t > -STEP) y += (h - y) * ease(1 + t / STEP);
    if (q > -STEP) y += (h - LEVEL.earth - y) * ease(1 + q / STEP);
    return y;
  });
  return (made = { shore, mead, turf, earth, pan, hills, high });
}

let table: Lay | null = null;
export const ground: HeightField = Object.assign((x: number, z: number) => (table ??= land().high).read(x, z), { rolls: true });
