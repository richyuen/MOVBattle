// The lie of the haunted garden's land as it is carved: the garden of Dynasty (relief/land/dynasty.ts) turned about, by night and long untended. Two old
// canals cross it from shore to shore, run dry, and mist lies in them, which men wade: they cut the island into three pieces of turf. Where the old map
// has terraces a man high, sheer on every side, burial mounds swell out of the ground; between the canals it rises a little to either side of a paved court.
// Paths run through the hollows and over the canals, by four bridges bent like a moon and two low ones in the middle, and up to a pagoda behind.
// Worked out once, on grids: what the set is cut by (relief/maps/spooky_2.ts) and how high the ground stands, for the men and the worker's battle.
import type { HeightField } from "../../../terrain";
import type { Pt } from "../../wood/set";
import { Lay, cell, ease, flowing, melt, noise, offLines, outside, rough } from "../lay";

/** How high the tops of the boards lie, m: the sea's uppermost, the ash's round the shore, the mist's bed in the canals, a path under the turf beside it, the turf between the canals at its highest and along their outer banks */
export const LEVEL = { sea: -3.2, ash: -0.45, mist: -0.55, path: 0.11, lawn: 0.8, bank: 0.42 };
/** The grid the boards are cut by: its corners a metre apart, on the whole metres, as the battle's marks are */
export const GRID = { hx: 92, hz: 86, step: 1 };

// ---- the map's own numbers (map/tabs/spooky_2.ts) -----------------------------------------------------------------------------------

/** The canals: how far from the middle line either one begins and ends, and how far out it runs, over the island's edge */
export const CANAL = { from: 7, to: 17, mouth: 57.5 };
/** Half of the paved court, from canal to canal, and of the grate in it */
export const COURT = { x: 8.5, z: 7 }, GRATE = 3;
/** Where the pagoda stands, on a level place in its own rise */
export const PAGODA = { x: 14, z: 38, r: 6.5, high: 1.1 };
/** The gravel before the gate that is shut: middle, and how far it reaches along x and z */
export const GRAVEL: [number, number, number, number] = [-42, 30.8, 7.6, 5.7];
/** The mounds, one of each in every quarter: middle, how high, how far along x and z */
const MOUNDS: Array<[number, number, number, number, number]> = [[16, 23.6, 2, 13.5, 8.2], [37.8, 23.6, 1.5, 8.6, 7.8]];

// ---- the shapes ----------------------------------------------------------------------------------------------------------------------

/** The paths, each a line down its middle: through the hollows on three lines from front to back, across the front, along either side between the canals, and behind to the pagoda */
export const LINES: Pt[][] = [
  flowing([[0, -16.5], [0, -26], [0.4, -32.2]], 5),
  flowing([[0, 16.5], [-1.5, 19], [-2.9, 21.7], [-2.3, 25.4], [1.6, 28.4], [7.6, 28.4], [13, 29.6], [14, 34]], 5),
  flowing([[-30, -16.5], [-30, -26], [-28.4, -30.8], [-23, -32.4], [-12, -32.9], [0.4, -32.2], [12, -32.8], [23, -32.4], [28.4, -30.8], [30, -26], [30, -16.5]], 5),
  flowing([[-30, 16.5], [-30.4, 25], [-28, 31], [-22, 33.8], [-12, 33.2], [-4.6, 30.8], [1.6, 28.4]], 5),
  flowing([[30, 16.5], [30, 23.6], [28.2, 28.6], [23, 31], [17, 30.6], [13, 29.6]], 5),
  flowing([[-30, -7.5], [-30, 7.5]], 5), flowing([[30, -7.5], [30, 7.5]], 5),
  flowing([[-7.6, 0], [-16, 0.4], [-24, -0.4], [-30, 0], [-35.4, -1.7], [-41, -2.4]], 5),
  flowing([[7.6, 0], [16, -0.4], [24, 0.4], [30, -0.8], [35, -4], [41, -4.4]], 5),
  flowing([[-30.4, 25], [-33.6, 27.6], [-37.4, 28.6]], 5),
];
const PATH_HALF = 1.45;

/** Spits and islands off the garden: x, z and how far each reaches */
const OFF: Array<[number, number, number]> = [[-60, 44, 9], [-22, 58, 9], [31, 58, 8.5], [62, -30, 8], [-63, -32, 8], [64, 22, 6], [-86, 12, 5.5], [85, 2, 5], [-76, -56, 5], [80, 56, 6], [-78, 62, 5.5], [66, -60, 4.5]];
/** Hills off the field, as they are told on the other maps: middle, how high, how far along x and z */
const HILLS: Array<[number, number, number, number, number]> = [[-60, 43, 2.4, 15, 14], [-22, 56, 2, 17, 11], [31, 58, 2.4, 14, 12], [62, -30, 1.4, 11, 13], [-62, -32, 1.4, 11, 13], [-54, 0, 0.9, 9, 7], [54, 0, 0.9, 9, 7]];

/** How far into the canals a place lies, m, less than nothing beside them; and into the court */
const canals = (z: number): number => { const a = Math.abs(z); return Math.min(a - CANAL.from, CANAL.to - a); };
const paved = (x: number, z: number): number => Math.min(COURT.x - Math.abs(x), COURT.z - Math.abs(z));

/** How far inland a place lies, m; less than nothing at sea */
export function inland(x: number, z: number): number {
  const wx = x + rough(x * 0.045 + 7, z * 0.045, 1701) * 12, wz = z + rough(x * 0.045 + 52, z * 0.045, 1702) * 12;
  let d = outside(wx, wz, 58, 46, 17);
  for (const [a, b, r] of OFF) d = melt(d, Math.hypot(wx - a, wz - b) - r, 6);
  // the corner that is broken out of the old map is a bay
  d = Math.max(d, 10 - Math.hypot(wx - 58, (wz - 47) * 1.2));
  // whatever its coast does, all that the old map was is land, and the mist runs out over its edge on a straight sill
  const land = Math.min(d + rough(x * 0.16, z * 0.16, 1703) * 3, outside(x, z, 55, 36.5, 6), outside(x + 1, z, 44, 49, 7), outside(x, z, 60, 19.5, 3));
  return Math.min(-land, outside(Math.abs(x) - CANAL.mouth - 25, Math.abs(z) - 12, 25, 5.1, 0.3));
}

/** The mist lies on the canals' beds in thin boards one over another: how high the top of each lies over the bed, m */
export const LAYERS = [0.11, 0.22, 0.33];
/** Each is cut in long bands with round ends that run together, as painters of screens drew mist: where along x a band begins and ends, its z, and half of it across */
const bands = LAYERS.map((_, layer) => {
  const out: Array<[number, number, number, number]> = [];
  for (const s of [-1, 1]) for (let row = 0; row < 6; row++) for (let k = 0, x = -58.5 - 5 * cell(row, s, 1761 + layer); x < 57; k++) {
    const c = (j: number): number => cell(row * 40 + k, j + s, 1764 + layer), long = (6 + 13 * c(3)) * (1 - 0.2 * layer), half = (1.08 + 0.3 * c(6)) * (1 - 0.17 * layer);
    out.push([x, Math.min(x + long, 57.6 + 1.6 * c(9)), s * (12 + (row - 2.5) * 1.74 + (c(12) - 0.5) * 0.5), half]);
    x += long + 2 * half + 0.8 + (4.5 + 7 * layer) * c(15);
  }
  return out;
});
const misted = (layer: number, x: number, z: number): number => {
  let d = 9;
  for (const [a, b, c, r] of bands[layer]) if (Math.abs(z - c) < r + 0.9 && x > a - 3 && x < b + 3) d = melt(d, Math.hypot(Math.max(a - x, x - b, 0), z - c) - r, 0.45);
  return -d;
};

/** How far into the gravel a place lies */
const gravel = (x: number, z: number): number => { const [a, b, u, v] = GRAVEL; return (1 - Math.hypot((x - a) / u, (z - b) / v)) * v + 1.5 * rough(x * 0.13, z * 0.13, 1711); };

/** The turf's top, m */
function hillsAt(x: number, z: number): number {
  const ax = Math.abs(x), az = Math.abs(z);
  // between the canals: a swell to either side of the court, lower along the banks and where the briars are, level across under a bridge's foot
  if (az < 12) return LEVEL.path + (LEVEL.lawn - LEVEL.path) * ease((ax - COURT.x) / 8) * (1 - 0.6 * ease((ax - 36) / 9)) * (1 - 0.5 * ease((az - 2.2) / 4.6));
  const wx = ax + (noise(x * 0.07, z * 0.07, 1722) - 0.5) * 5, wz = az + (noise(x * 0.07 + 9, z * 0.07, 1723) - 0.5) * 4, still = ease((outside(x - GRAVEL[0], z - GRAVEL[1], GRAVEL[2] - 1, GRAVEL[3] - 1, 3) - 0.6) / 6);
  let h = 0;
  for (const [a, b, up, u, v] of MOUNDS) { const t = 1 - ((wx - a) / u) ** 2 - ((wz - b) / v) ** 2; if (t > 0) h += up * t * t; }
  for (const [a, b, up, u, v] of HILLS) { const t = 1 - ((x - a) / u) ** 2 - ((z - b) / v) ** 2; if (t > 0) h += up * t * t; }
  h += 0.6 * (noise(x * 0.085, z * 0.085, 1721) - 0.2) * ease((az - 19.5) / 6);
  h = LEVEL.bank + h * still * ease((az - 17) / 2.5);
  return h + (PAGODA.high - h) * (1 - ease((Math.hypot(x - PAGODA.x, z - PAGODA.z) - PAGODA.r - 0.4) / 6));
}

/** (`way`: from the middle of the garden outward) */
export interface Crossing { x: number; z: number; half: number; wide: number; way: number; moon: boolean; deck: (u: number) => number }
const IN = hillsAt(30, 5) - LEVEL.path, OUT = LEVEL.bank - LEVEL.path;
/** What crosses the canals: its middle, half its length and its width, which way it runs, and how high it lies so far along it */
export const CROSSINGS: Crossing[] = [-1, 1].flatMap((s) => [
  ...[-30, 30].map((x): Crossing => ({ x, z: s * 12, half: 7, wide: 2.2, way: (s * Math.PI) / 2, moon: true, deck: (u) => { const t = u / 14 + 0.5; return IN + (OUT - IN) * t + 1.9 * Math.sin(t * Math.PI); } })),
  { x: 0, z: s * 12, half: 5.7, wide: 2.4, way: (s * Math.PI) / 2, moon: false, deck: (u: number) => { const t = u / 11.4 + 0.5; return OUT * t + 0.55 * Math.sin(t * Math.PI); } },
]);

export interface GardenLand {
  /** How far in from its edge a place on each board lies, m: the island, the turf with all that is let into it (`mead`), its pieces, the paths, the gravel, the canals */
  shore: Lay; mead: Lay; turf: Lay; path: Lay; gravel: Lay; canal: Lay;
  /** And on each layer of the mist, on a finer grid of the canals alone */
  mist: Lay[];
  /** How high the turf's top stands, m; and the ground as the men walk it, but for the mist, the court and what crosses them */
  hills: Lay; high: Lay;
}

let made: GardenLand | null = null;
export function land(): GardenLand {
  if (made) return made;
  const { hx, hz, step } = GRID, shore = new Lay(hx, hz, step, inland).mend(12), off = new Lay(hx, hz, step, (x, z) => offLines(LINES, x, z)), canal = new Lay(hx, hz, step, (_x, z) => canals(z)), grit = new Lay(hx, hz, step, gravel).mend(12);
  // a ledge of ash shows along the shore, broad here and none there
  const mead = new Lay(hx, hz, step, (x, z, o) => shore.at[o] - 0.9 - Math.max(0, (noise(x * 0.05 + 8, z * 0.05, 1731) - 0.4) * 9)).mend(12);
  const turf = new Lay(hx, hz, step, (x, z, o) => Math.min(mead.at[o], -canal.at[o], -paved(x, z), off.at[o] - PATH_HALF, -grit.at[o])).mend(6);
  const path = new Lay(hx, hz, step, (x, z, o) => Math.min(PATH_HALF + 0.3 - off.at[o], mead.at[o] + 1.2, shore.at[o] - 0.4, 0.05 - canal.at[o], 0.05 - paved(x, z), 0.6 - grit.at[o])).mend(6);
  const hills = new Lay(hx, hz, step, (x, z, o) => (mead.at[o] <= 0 ? 0 : hillsAt(x, z) * ease(mead.at[o] / 9)));
  const high = new Lay(hx, hz, step / 2, (x, z) => {
    const s = shore.read(x, z), t = mead.read(x, z), q = Math.max(path.read(x, z) - 0.3, grit.read(x, z)), h = hills.read(x, z);
    let y = LEVEL.ash + (LEVEL.sea - LEVEL.ash) * ease(-s / 0.6);
    if (t > -0.5) y += (h - y) * ease(1 + t / 0.5);
    if (q > -0.5) y += (h - LEVEL.path - y) * ease(1 + q / 0.5);
    return y;
  });
  // (each layer lies well inside the one under it, and runs in under the banks)
  const mist: Lay[] = [];
  LAYERS.forEach((_, k) => mist.push(new Lay(64, 18, 0.5, (x, z, o) => Math.min(misted(k, x, z), canals(z) + 0.4, k ? mist[k - 1].at[o] - 0.26 : 9)).mend(14)));
  return (made = { shore, mead, turf, path, gravel: grit, canal, mist, hills, high });
}

const SPAN = Math.max(...CROSSINGS.map((c) => Math.abs(c.z) + c.half));
/** How high what crosses the canals lies over a place, or null where nothing does */
export function deckAt(x: number, z: number): number | null {
  for (const c of CROSSINGS) if (Math.abs(x - c.x) <= c.wide && Math.abs(z - c.z) <= c.half) return c.deck((z - c.z) * Math.sign(c.z));
  return null;
}

let table: Lay | null = null;
/** (it says nothing of rolling: a canal's wall is a wall) */
export const ground: HeightField = (x, z) => {
  const az = Math.abs(z);
  if (az <= SPAN) {
    const over = deckAt(x, z);
    if (over !== null) return over;
    if (Math.abs(x) < COURT.x && az < COURT.z) return 0;
    if (az > CANAL.from && az < CANAL.to && Math.abs(x) < CANAL.mouth) {
      const { mist } = land();
      for (let k = mist.length; k--;) if (mist[k].read(x, z) > 0) return LEVEL.mist + LAYERS[k];
      return LEVEL.mist;
    }
  }
  return (table ??= land().high).read(x, z);
};
