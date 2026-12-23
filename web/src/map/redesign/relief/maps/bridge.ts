// The Bridge as the campaign's map would have it: a strait in the block country. Two stacks of boards stand twenty metres out of a dark sea, and between
// them an arch of red and white wedges carries one narrow way of planks from the one floor of squares to the other, a ship going under it. Stairs go down
// the front of either stack from a door to a landing, and beyond the bridge, on a rock in the strait, is the light that ships steer by.
// Layout (kept): map/tabs/bridge.ts. The stacks' tops and the span lie level at nothing, so there is no ground of this look's own; off them a man is lost.
import type { MapDesign } from "../../kit";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, hash, housePaints, rgb, room, turn, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { LIT, by, door, strut, tone } from "../joinery";
import { outside } from "../lay";
import { cone, pennant } from "../masonry";
import { sawnBoard, sawnRound } from "../scenery";
import { BLOCKS, blockWall, eased, heap, oblong } from "../storeys";
import { GRAIN, cut, finishSet, fleet, landGrain, seaAndTable, seaRose } from "../table";
import { cordRail, dye, flight, frame, hoop, inlay, isle, onIsle, overVault, pale, pillar, squares, star, sunken, vault, type Isle, type Vault } from "../toybox";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** A clear morning over water: the lamp before the strait and to its left, so that the bridge's shade lies on the sea behind it */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.94, 0.82), lampPower: 1.28, fill: rgb(0.84, 0.93, 1.12), fillPower: 0.6, sun: { up: 42, turn: 158 } };
/** How far down the sea lies, and the bench under it */
const SEA = -20, BENCH = -29;
/** The stacks' tops and the span between them (map/tabs/bridge.ts) */
const TOP = { x0: 18, x1: 40, z: 23 }, WAY = 2.5;
/** The stacks come down in storeys, each standing out further than the one on it: how far out along the strait's sides and at its ends, and from what height */
const STOREYS: Array<[side: number, end: number, top: number]> = [[0, 0, 0], [0.8, 1.6, -6.8], [1.8, 3.2, -13.4]];
const PALE = { stain: stain(0.95, 0.93, 0.88), cut: cut(0.08, 1.5, [0, 0], 70) };
const ARCH: Vault = { half: 14.7, rise: 16.2, thick: 1.55, deep: 5.2, n: 29, paint: (k) => tone(k % 2 ? BLOCKS.white : BLOCKS.red, k, 0.12) };
/** How high over the sea its feet stand, and how far either side of the middle pillars stand on it */
const FOOT = 0.9, PILLARS = [6.4, 9.2, 11.9, 14.4];
/** The deep: no pale water at the foot of these */
const DEEP = [stain(0.27, 0.64, 0.73), stain(0.17, 0.51, 0.66), stain(0.115, 0.41, 0.58), stain(0.08, 0.32, 0.49), stain(0.06, 0.25, 0.41), stain(0.045, 0.2, 0.34)];
/** The light's rock, and what else stands out of the sea: towers of boards at the back, low ones in front */
const LIGHT = { x: -5, z: 43, r: 6.4 };
const ISLES: Isle[] = [
  { x: 60, z: 29, r: 6, h: -4.5, tiers: 3, way: 0.35 }, { x: -62, z: 32, r: 6.8, h: -2, tiers: 3, way: -0.3 }, { x: 36, z: 55, r: 6.2, deep: 0.8, h: -6, tiers: 3, way: 0.9 }, { x: -42, z: 60, r: 5, h: -11, way: 0.5 },
  { x: 76, z: 2, r: 5.4, h: -9, tiers: 2, way: 1.1 }, { x: -74, z: -6, r: 6, h: -10, tiers: 2, way: 0.2 }, { x: 60, z: -36, r: 5.4, h: -14, way: 0.6 }, { x: -58, z: -40, r: 5, h: -14.5, way: -0.4 }, { x: 80, z: 48, r: 6.4, h: 1, tiers: 4, way: -0.2 },
];
const ends = (s: number, a: number, b: number): [number, number] => (s < 0 ? [-b, -a] : [a, b]);
const stacksAt = (x: number, z: number): number => -outside(Math.abs(x) - (TOP.x0 + TOP.x1) / 2, z, (TOP.x1 - TOP.x0) / 2 + STOREYS[2][0], TOP.z + STOREYS[2][1], 0.6);
const inland = (x: number, z: number): number => Math.max(stacksAt(x, z), LIGHT.r - Math.hypot(x - LIGHT.x, z - LIGHT.z), ...ISLES.map((i) => onIsle(i, x, z)));

/** The light: a turned tower in red and white bands on a rock of boards, a gallery round its lantern */
function lighthouse(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint): void {
  const { x, z, r } = LIGHT, bed = pale(5);
  let y = SEA - 0.4;
  for (let k = 0; k < 6; k++) { const t = 0.85 + 0.4 * hash(k, 61); y += t; sawnBoard(shop, wood, sawnRound(x, z, r * (1 - k * 0.11), 0.16, 70 + k), y, t + 0.05, bed(k)); }
  const m = at(x, y, z, Math.PI), tall = 19, wide = (v: number): number => 2.75 - 1.1 * (v / tall) ** 0.8, bands = 7;
  for (let k = 0; k < bands; k++) { const a = (k / bands) * tall, b = ((k + 1) / bands) * tall; shop.put(satin, turn(new Profile([[a, wide(a)], [a + 0.05, wide(a) + 0.04], [b - 0.05, wide(b) + 0.04], [b, wide(b)]]), 28, 2), m, { tint: k % 2 ? BLOCKS.white : BLOCKS.red }); }
  shop.put(wood, eased(1.5, 2.4, 0.5, 0.1), by(m, 0, 0, wide(1) - 0.05), { tint: BLOCKS.blue });
  for (const v of [6.4, 11.8, 16]) shop.put(wood, eased(0.8, 1.2, 0.4, 0.1), by(m, 0, v, wide(v) - 0.1), { tint: stain(0.24, 0.33, 0.4) });
  shop.put(wood, turn(new Profile([[tall, 2.5], [tall + 0.4, 2.7]]), 28, 1), m, { tint: BLOCKS.honey });
  for (let k = 0; k < 14; k++) shop.put(wood, box(0.13, 0.95, 0.13), at(0, tall + 0.4, 2.45).multiply(at(0, 0, 0, (k / 14) * Math.PI * 2)).multiply(m), { tint: BLOCKS.white });
  shop.put(wood, turn(new Profile([[tall + 1.3, 2.56], [tall + 1.44, 2.56]]), 28, 1), m, { tint: BLOCKS.white });
  shop.put(lit, turn(new Profile([[tall + 0.4, 1.15], [tall + 2.7, 1.15]]), 16, 1), m, { tint: LIT });
  for (let k = 0; k < 8; k++) shop.put(wood, box(0.14, 2.3, 0.14), at(0, tall + 0.4, 1.2).multiply(at(0, 0, 0, (k / 8) * Math.PI * 2)).multiply(m), { tint: BLOCKS.white });
  cone(shop, wood, at(0, tall + 2.7, 0).multiply(m), 1.75, 2.3, BLOCKS.red, 12, 4);
}

/** Down the front of a stack: a door and windows over its upper ledge, a flight to the lower one, another to a landing where a boat ties up. `s`: which stack */
function wayDown(shop: ReliefShop, wood: Paint, s: number): void {
  const [, one, high] = STOREYS[1], [, two, low] = STOREYS[2], z1 = -TOP.z - one, z2 = -TOP.z - two, land = SEA + 0.9, wide = 1.4, face = at(0, high, -TOP.z, Math.PI);
  door(shop, wood, face, s * 23.5, 0, 0.06, 1.5, 2.5, BLOCKS.blue.scale(0.7), BLOCKS.white);
  for (const u of [20.3, 27.4, 31, 34.6, 38]) { shop.put(wood, eased(1.5, 1.7, 0.2, 0.06), by(face, s * u, 2.5, 0.06), { tint: BLOCKS.white }); shop.put(wood, box(1, 1.2, 0.2), by(face, s * u, 2.75, 0.12), { tint: stain(0.24, 0.33, 0.4) }); }
  // (each flight comes down beside a heap over the ledge of the one below; a flight rises to the right as one looks, so one of each pair is seen from its back)
  const down = (foot: number, top: number, y0: number, y1: number, z: number): void => flight(shop, wood, foot < top ? at(foot, y0, z - wide, Math.PI) : at(foot, y0, z, 0), Math.abs(top - foot), y1 - y0, wide, BLOCKS.honey);
  down(s * 36.4, s * 26.8, low, high, z1);
  down(s * 27.8, s * 37.4, land, low, z2);
  const [x0, x1] = ends(s, 21.4, 28.2);
  sawnBoard(shop, wood, oblong(x0, x1, z2 - 3.4, z2 + 0.3, 0.2), land, 0.34, BLOCKS.honey, 0.1);
  for (const [x, z] of [[21.8, 3], [24.8, 3.1], [27.8, 3]]) { strut(shop, wood, at(0, 0, 0), [-s * x, SEA - 1, z2 - z], [-s * x, land + 0.9, z2 - z], 0.34, BLOCKS.cream, 9); }
}

const design: MapDesign = {
  build({ scene }) {
    const shop = new ReliefShop(scene, "bgrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.3, 0.42), satin = shop.stained("satin", 0.14, 0.5, 0.45), lit = shop.paint("lit", rgb(1, 0.86, 0.5), { rough: 0.3, glow: 0.7 });

    // ---- the floors: a frame, squares within it, and the way from the bridge let in as far as a star in the middle
    const print = new Sheet(scene, "bgrel_landSheet", 84, 2048), tile = landGrain(), honey = dye(PALE.stain, BLOCKS.honey), cream = dye(PALE.stain, BLOCKS.cream), slate = dye(PALE.stain, between(BLOCKS.blue, PALE.stain, 0.25)), brick = dye(PALE.stain, between(BLOCKS.red, PALE.stain, 0.2));
    for (const s of [-1, 1]) {
      const mid = (s * (TOP.x0 + TOP.x1)) / 2, [even, odd] = squares(...ends(s, TOP.x0 + 1, TOP.x1 - 1), -22, 22, 4), way: Pt[][] = [], mine = s < 0 ? brick : slate;
      for (let k = 0; k < 14; k++) { const [a, b] = ends(s, TOP.x0 + k * 0.62, TOP.x0 + (k + 1) * 0.62); way.push([[a, -WAY], [b, -WAY], [b, WAY], [a, WAY]]); }
      inlay(print, tile, [
        { cells: frame(...ends(s, TOP.x0, TOP.x1), -TOP.z, TOP.z, 1), dye: honey, seam: 0.2 }, { cells: even }, { cells: odd, run: 90 * DEG, dye: cream }, { cells: way, run: 90 * DEG, dye: honey, seam: 0.12, anew: true },
        { cells: [hoop(mid, 0, 6.4, 1)[0]], dye: honey, seam: 0.2, anew: true }, { cells: [hoop(mid, 0, 5.7, 1)[0]], seam: 0.12, anew: true }, { cells: [star(mid, 0, 5.4, 8, 0.52)], dye: mine, seam: 0.12 }, { cells: [star(mid, 0, 3.2, 4, 0.36)], dye: cream, seam: 0.1, anew: true },
      ]);
    }
    const ground = shop.sheeted("ground", print.done(), print.span, { rings: 0.3, rough: 0.6, shine: 0.5, pick: true }), tint = under(PALE.stain, GRAIN.light);
    for (const s of [-1, 1]) {
      const top = oblong(...ends(s, TOP.x0, TOP.x1), -TOP.z, TOP.z, 0.3);
      shop.veneer(ground, top, 0, PALE.cut, tint);
      shop.edge(ground, top, 0.008, 0.42, PALE.cut, tint);
      // (thin boards, and darker the nearer the sea: so many of them is what says how far down it is)
      STOREYS.forEach(([side, end, high], k) => {
        const l = k ? oblong(...ends(s, TOP.x0 - side, TOP.x1 + side), -TOP.z - end, TOP.z + end, 0.3) : top, bed = pale(3 + s * 4 + k * 6), foot = STOREYS[k + 1]?.[2] ?? SEA - 0.4, deep = (y: number): number => 1 - 0.36 * Math.min(1, y / SEA);
        if (k) sawnBoard(shop, wood, l, high, 0.3, BLOCKS.cream.scale(deep(high)), 0.12, BLOCKS.honey.scale(deep(high)));
        const n = Math.round((high - foot) / 0.62);
        heap(shop, wood, [l], k ? high - 0.24 : 0, foot, { colour: (j) => bed(j).scale(deep(foot + ((high - foot) * j) / n)), bed: 0.62, proud: 0.1, seed: 11 + (s + 1) * 10 + k * 5 });
      });
      wayDown(shop, wood, s);
    }

    // ---- the bridge: the arch and its feet, pillars standing on it, beams along their heads and planks across those
    const m = at(0, SEA + FOOT, 0, Math.PI), level = at(0, 0, 0, Math.PI), half = TOP.x0;
    vault(shop, wood, m, ARCH);
    for (const s of [-1, 1]) {
      blockWall(shop, wood, at(s * 16.2, SEA - 0.4, 0, 90 * DEG), 7.4, FOOT + 0.4, 4.8, 40 + s, { course: 1.3 });
      // (the stone the beams bear on: a click made under the bridge ends on it, and not on the stack behind)
      shop.put(wood, eased(0.9, 6.4, 5.7, 0.1), by(level, s * 17.55, -6.75, 0), { tint: BLOCKS.white.scale(0.9), pick: true });
      for (const z of [-1, 1]) {
        for (const u of PILLARS) { const v = SEA + FOOT + overVault(ARCH, u) - 0.25; pillar(shop, wood, by(level, s * u, v, z * 1.95), 0.36, -0.95 - v, tone(BLOCKS.cream, u * 3 + s, 0.12)); }
        // a tower either side of each mouth, against its stack: low on the side one looks from
        const tall = z > 0 ? 1.1 : 3.4, tower = by(level, s * 16.62, SEA - 0.4, z * 4.5);
        blockWall(shop, wood, tower, 2.4, tall - SEA + 0.4, 2.4, 50 + s * 2 + z, { course: 1.8, long: 2.6 });
        shop.put(wood, eased(2.72, 0.42, 2.9, 0.1), by(tower, 0, tall - SEA + 0.4, 0), { tint: BLOCKS.honey });
        if (z > 0) shop.put(satin, ballGeo(0.62, 18), by(tower, 0, tall - SEA + 1.4, 0), { tint: s < 0 ? BLOCKS.red : BLOCKS.blue });
        else { cone(shop, wood, by(tower, 0, tall - SEA + 0.82, 0), 1.3, 2.3, s < 0 ? BLOCKS.red : BLOCKS.blue, 60 + s, 4); pennant(shop, wood, by(tower, 0, tall - SEA + 3, 0), 2.4, 1.9, BLOCKS.honey); }
      }
      shop.put(wood, eased(half * 2, 0.42, 0.55, 0.08), by(level, 0, -0.6, s * 1.95), { tint: tone(BLOCKS.honey, 5, 0.1) });
      cordRail(shop, wood, satin, level, -half + 0.4, half - 0.4, 0, s * 2.7, 1.05, 9, 7 + s);
    }
    for (const u of PILLARS.flatMap((q) => [-q, q])) shop.put(wood, eased(0.95, 0.38, 5, 0.07), by(level, u, -0.96, 0), { tint: BLOCKS.white });
    const n = 58, step = (half * 2) / n;
    for (let k = 0; k < n; k++) shop.put(wood, box(step - 0.05, 0.16, WAY * 2 + 0.2), by(level, (k + 0.5) * step - half, -0.14 + 0.018 * hash(k, 4), 0), { tint: tone(BLOCKS.honey, k + 9, 0.3), pick: true });
    // (what they are nailed to runs on under the gaps between them: neither a click nor the eye falls through)
    shop.put(wood, box(half * 2 + 0.4, 0.07, WAY * 2 + 0.1), by(level, 0, -0.2, 0), { tint: stain(0.5, 0.33, 0.19), pick: true });

    // ---- the strait, what sails and stands in it, and a far shore of cliffs
    sunken(BENCH, () => seaAndTable(shop, house, wood, inland, SEA, {
      sky: [[0.98, 0.95, 0.88], [0.84, 0.92, 0.93], [0.64, 0.83, 0.93], [0.46, 0.72, 0.89], [0.33, 0.61, 0.83]], cloud: [1, 0.99, 0.96], clouds: 7,
      hills: [{ up: 1, rough: 11, colour: [0.72, 0.82, 0.9], flat: true }, { up: -5, rough: 10, colour: [0.9, 0.86, 0.79], flat: true }, { up: -13, rough: 7, colour: [0.6, 0.73, 0.83], flat: true }],
      sea: [{ up: -16.2, colour: [0.4, 0.72, 0.79] }, { up: -17.7, colour: [0.24, 0.56, 0.7] }, { up: -19.4, colour: [0.14, 0.42, 0.58] }],
    }, DEEP));
    lighthouse(shop, wood, satin, lit);
    seaRose(shop, 15.5, 47, 6.2, SEA);
    ISLES.forEach((i, k) => isle(shop, wood, satin, i, SEA, pale(k * 5), 30 + k));
    fleet(shop, wood, satin, SEA, [[2.5, -14, 0.2, 9, 1.3, stain(0.98, 0.86, 0.56)], [-3, 24, 0.2, 7, 1.9, stain(0.99, 0.96, 0.88)], [52, 6, 0.2, 7, 2.5, stain(0.99, 0.96, 0.88)], [-55, 8, 0.2, 8, 0.7, stain(0.62, 0.74, 0.86)], [25, -31.4, 0.25, 3.6, 3.1, stain(0.99, 0.96, 0.88)]]);
    finishSet(shop, house);
    return undo;
  },
};
export default design;
