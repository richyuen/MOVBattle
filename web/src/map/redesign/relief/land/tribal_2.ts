// The lie of Tribal 2's land as it is carved: a high valley. The meadow swells behind either army and comes down to lie level at the foot of the mountain that
// closes it on the right (relief/maps/tribal_2.ts builds that, on the old map's own colliders); on the left and at the back it climbs under the ridge the woods
// stand on. The earth before the cave is trodden bare, and a trail runs from there over the meadow to the tribe's altar on the left, and past the mountain's
// far end down to a landing. Worked out once, on grids, as Tribal Hills' is (relief/land/tribal_hills.ts).
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, ease, flowing, melt, noise, offLines, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost and the sand's; the turf's edge is at 0, and the bare earth let into it lies `earth` under it */
export const LEVEL = { sea: -1.5, sand: -0.45, earth: 0.12 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };
/** How far off a board's edge the drawn ground has come down to what lies under it, m */
const STEP = 0.5;

/** The old island, m from its middle to its rim: an oval, squarer on the right, where the mountain stands on it (map/tabs/tribal_2.ts) */
const ISLAND = { a: 54, b: 48 };
export function rimAt(x: number, z: number): number {
  const a = Math.atan2(z, x), c = Math.cos(a), s = Math.sin(a), p = 2 + Math.max(0, c) ** 2;
  return (Math.abs(c / ISLAND.a) ** p + Math.abs(s / ISLAND.b) ** p) ** (-1 / p);
}
/** How far inside it a place lies, m: men have only ever been set down on it */
export const oval = (x: number, z: number): number => rimAt(x, z) - Math.hypot(x, z);
/** Which way a place lies from the middle, degrees round from x toward the back */
export const bearing = (x: number, z: number): number => (Math.atan2(z, x) * 180) / Math.PI;

/** The mountain's whole foot, far more of it off the field than on: an oval about [x, z], so far across the half */
export const MOUNT = { x: 51, z: 13, a: 28, b: 41 };
export function mount(x: number, z: number): number {
  const u = (x - MOUNT.x) / MOUNT.a, v = (z - MOUNT.z) / MOUNT.b, f = Math.hypot(u, v);
  return f < 0.01 ? MOUNT.a : ((1 - f) * f) / Math.hypot(u / MOUNT.a, v / MOUNT.b);
}
/** Where its foot runs on the field, x; and the mouth of the cave in it: the middle of it, half its width, how far in it goes */
export const FOOT = 31.8, CAVE = { z: 6, half: 2.5, deep: 6.6 };

/** Headlands and islands off the field: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[61, -25, 9.5], [26, 53, 9], [-30, -47, 9], [-52, 24, 10], [-79, 40, 7], [79, -44, 6], [-76, -42, 5.5]];
/** Where the turf leaves the shore to the sand: x, z and how far it draws back. The landing is the first */
const COVES: Array<[number, number, number]> = [[27, 58, 11], [-60, -12, 9], [3, -56, 9], [-28, 50, 8], [68, -33, 8]];
/** The field's swells: the middle of each, how high it stands and how far it reaches along x and z */
const HILLS: Array<[number, number, number, number, number]> = [[-24, -9, 2.5, 19, 21], [-13, 23, 1.7, 19, 13], [12, -21, 1.9, 17, 14], [11, 17, 1.7, 15, 15], [-30, 30, 1.2, 14, 12]];
/** What must lie level: the middle of each, how far it reaches and how far round it the ground takes to rise again. The earth before the cave, where a level builds a greater one (campaign/stagePresentation.ts `welcomeCave`), and the altar */
const FLAT: Array<[number, number, number, number]> = [[27, 6, 8.5, 9], [-36, 11.6, 3.4, 7]];

/** The trail: from the cave between the rocks to the altar, and from the cave past the mountain's far end to the landing */
const TRAIL: Pt[][] = [
  [[27, 5], [21, 3.4], [13, -1.6], [5, -3.6], [-4, -2.2], [-12, 2], [-20, 4.4], [-28, 6.2], [-35, 11]],
  [[25, 8], [22.6, 13.5], [22.8, 20], [26, 27.5], [30, 33.5], [31.4, 38.4], [30.6, 43.4], [28.4, 48.6], [27.4, 55]],
];
export const LINES = TRAIL.map((r) => flowing(r, 5));
/** Half the trail's width; the earth before the cave (its middle, how far it reaches along x and z) and round the altar */
const LANE = 1.05, YARD = { x: 28.2, z: 6, a: 6.4, b: 6.6 }, ALTAR: [number, number, number] = [-36.4, 11.8, 4.4];

/** How far inland a place lies, m; less than nothing at sea */
function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 5, z * 0.045, 1235) * 12, wz = z + rough(x * 0.045 + 41, z * 0.045, 1236) * 12;
  let d = melt(-oval(wx, wz) - 4.4, -mount(wx, wz) - 4.6, 6);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 8);
  // whatever its coast does, all that men may be set down on is land, and all that the mountain stands on
  return -Math.min(d + rough(x * 0.17, z * 0.17, 1237) * 3.2, -oval(x, z) - 2.6, -mount(x, z) - 2.6);
}

/** How far in from the turf's edge a place lies, `shore` m inland: it leaves a strip of sand along the coast, broad in the coves */
function turfAt(x: number, z: number, shore: number): number {
  const beach = 0.9 + Math.max(0, (noise(x * 0.04 + 3, z * 0.04, 1238) - 0.46) * 9), w = 8 * rough(x * 0.05, z * 0.05, 1239), v = 8 * rough(x * 0.05 + 17, z * 0.05, 1240);
  let t = shore - beach;
  for (const [a, b, r] of COVES) t = melt(t, Math.hypot(x + w - a, z + v - b) - r, 5);
  return Math.min(shore - 0.9, Math.max(t, oval(x, z) + 0.9, mount(x, z) + 1));
}

function hillsAt(x: number, z: number): number {
  const wx = x + (noise(x * 0.05, z * 0.05, 1241) - 0.5) * 9, wz = z + (noise(x * 0.05 + 11, z * 0.05, 1242) - 0.5) * 9, r = Math.hypot(x, z);
  let h = 0, level = Math.max(ease((FOOT - 1.4 - x) / 10), ease((-24 - z) / 9) * ease((44 - x) / 9), ease((z - 36) / 9) * ease((36 - x) / 6));
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  h += 0.6 * noise(x * 0.08, z * 0.08, 1243);
  for (const [a, b, q, far] of FLAT) level *= ease((Math.hypot(x - a, z - b) - q) / far);
  // (the valley's side: it climbs under the ridge on the left and at the back, and a little under the woods in front)
  const side = ease((r - 33) / 17) * (1.1 + 1.5 * Math.max(ease((z + 4) / 18), ease((-22 - x) / 16))) * ease((26 - x) / 22);
  return (h + side) * level;
}

export interface ValleyLand {
  /** How far in from its edge a place on each board lies, m: the sand's; the turf with all that is let into it (`mead`), and without (`turf`); the bare earth let into it */
  shore: Lay; mead: Lay; turf: Lay; earth: Lay;
  /** How high the turf's top stands, m; and the ground as the men walk it, from board to board */
  hills: Lay; high: Lay;
}

let made: ValleyLand | null = null;
export function land(): ValleyLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12);
  // (how far off the trail and the two yards together; the greater one runs on into the cave)
  const off = new Lay(hx, hz, step, (x, z) => {
    const wild = 2.6 * rough(x * 0.16, z * 0.16, 1244), yard = (Math.hypot((x - YARD.x) / YARD.a, (z - YARD.z) / YARD.b) - 1) * 6.4 + wild, altar = Math.hypot(x - ALTAR[0], z - ALTAR[1]) - ALTAR[2] + wild, inside = Math.max(Math.abs(z - CAVE.z) - CAVE.half - 0.6, 28 - x, x - FOOT - CAVE.deep - 0.8);
    return Math.min(melt(melt(offLines(LINES, x, z) - LANE + 0.7 * rough(x * 0.2, z * 0.2, 1245), yard, 2.5), altar, 2.5), inside);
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
