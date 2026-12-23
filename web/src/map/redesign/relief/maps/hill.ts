// The Hill as the campaign's map would have it: a green hill in the block country, and a hill all through, for the boards it is made of are bent over it,
// their edges running up one flank and down the other. Each board across its slopes lies a metre higher than the last and is a shade paler, alike on
// either side, so that a height can be read from above. Behind it a marble run comes down both ways from a tower at the crest, a tray at either end.
// Layout (kept): the ground is the map's own (map/tabs/hill.ts), flat to x -24, a ramp to 10 m at x 22, the crest to x 28, down to 4 m at x 40 and level
// from there. Past the sheet's edge a man is lost, so the sea comes right up to it.
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, ballGeo, hash, housePaints, rgb, room, type Pt, type RoomLook } from "../../wood/set";
import { tone } from "../joinery";
import { Lay, outside } from "../lay";
import { cone, pennant } from "../masonry";
import { firTree } from "../scenery";
import { BLOCKS, blockPaint, blockWall, boardTop, eased } from "../storeys";
import { cut, finishSet, fleet, landGrain, seaAndTable } from "../table";
import { MARBLES, bent, dye, frame, gutter, inlay, isle, marbles, onIsle, pale, pillar, runThrough, squares, star, type Isle } from "../toybox";
import { ReliefShop, Sheet, between, stain } from "../veneer";

/** A bright forenoon, the lamp well round to the left: the long slope is in the light and the short one out of it */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.95, 0.83), lampPower: 1.28, fill: rgb(0.88, 0.96, 1.06), fillPower: 0.62, sun: { up: 40, turn: 158 } };
/** (well down, or the bent boards of its sides would hardly show at the low end) */
const SEA = -6.2;
/** The sheet and the lie of it (map/tabs/hill.ts) */
const SHEET = { x0: -60, x1: 76, z: 28 }, RIDGE = { foot: -24, crest0: 22, crest1: 28, back: 40, top: 10, low: 4 };
const PALE = { stain: stain(0.95, 0.93, 0.88), cut: cut(0.08, 1.5, [0, 0], 70) };
/** The slopes' boards, from the foot up */
const LEAF = stain(0.52, 0.62, 0.41), MIST = stain(0.85, 0.87, 0.71);
/** The marble run: the tower it starts from, its two ways down and the trays they end in */
const TOWER = { x: 25, z: 35, half: 3.1, top: 13 };
const LEFT: Array<[number, number, number]> = [[22.6, 13.6, 35], [14, 12.6, 36.4], [2, 10.6, 34], [-11, 8.2, 38.6], [-24, 5.4, 35], [-37, 2.4, 39.6], [-46.5, 0.1, 42.4], [-52, -1.2, 43.6]];
const RIGHT: Array<[number, number, number]> = [[27.4, 13.6, 35], [34, 12.2, 37], [42, 9.6, 34.6], [51, 6.4, 37.8], [60, 3.2, 36.6], [67, 0.4, 40.4], [71.5, -1.2, 43]];
const TRAYS: Isle[] = [{ x: -57, z: 45, r: 7, h: -2.2, tiers: 2, way: 0.25, stacks: 0 }, { x: 77, z: 46, r: 6.6, h: -2.2, tiers: 2, way: -0.4, stacks: 0 }];
const ISLES: Isle[] = [{ x: 14, z: 54, r: 7.5, deep: 0.7, h: -2, way: 0.1, stacks: 0 }, { x: -22, z: 56, r: 6, deep: 0.8, h: -1.4, way: -0.3, stacks: 0 }, { x: 48, z: 57, r: 5.6, h: -1, way: 0.5 }, { x: -82, z: 14, r: 6, h: -1.4, way: 0.7 }, { x: 96, z: 8, r: 5.6, h: -1.6, way: 0.2 }, { x: -74, z: -36, r: 6, h: -3.4, way: 0.9 }, { x: 34, z: -52, r: 6, deep: 0.7, h: -3.6, way: 0.1, stacks: 2 }, { x: 86, z: -34, r: 6.4, h: -3, way: -0.5 }];
const sheetAt = (x: number, z: number): number => -outside(x - (SHEET.x0 + SHEET.x1) / 2, z, (SHEET.x1 - SHEET.x0) / 2, SHEET.z, 0.6);
const inland = (x: number, z: number): number => Math.max(sheetAt(x, z), ...[...TRAYS, ...ISLES].map((i) => onIsle(i, x, z)), 3.4 - Math.hypot(x - TOWER.x, z - TOWER.z));
/** The boards of the hill from the top down: the turf's own green first, then pale ones with a coloured one between */
const LAYERS = [between(LEAF, MIST, 0.35), BLOCKS.white, BLOCKS.honey, BLOCKS.cream, BLOCKS.blue, BLOCKS.white, BLOCKS.cream, BLOCKS.red, BLOCKS.white, BLOCKS.honey, BLOCKS.sage, BLOCKS.cream];

const design: MapDesign = {
  build({ scene, height }) {
    const shop = new ReliefShop(scene, "hlrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.3, 0.42), satin = shop.stained("satin", 0.14, 0.5, 0.45);
    const plan = floorBeingLaid();
    if (plan) { plan.grid = 1; plan.shade = 1.5; }

    // ---- the ground: squares on the levels, boards laid across the slopes, a band of honey along the crest
    const print = new Sheet(scene, "hlrel_landSheet", 156, 2048), tile = landGrain(), honey = dye(PALE.stain, BLOCKS.honey), cream = dye(PALE.stain, BLOCKS.cream), leaf = (h: number): string => dye(PALE.stain, between(LEAF, MIST, (h + 0.5) / 10));
    const [low, lowOdd] = squares(SHEET.x0 + 1, RIDGE.foot - 1, -SHEET.z + 1, SHEET.z - 1, 2 * 27 / 14), [far, farOdd] = squares(RIDGE.back + 1, SHEET.x1 - 1, -SHEET.z + 1, SHEET.z - 1, 2 * 27 / 14);
    inlay(print, tile, [
      { cells: frame(SHEET.x0, RIDGE.foot, -SHEET.z, SHEET.z, 1), dye: honey, seam: 0.2 }, { cells: low }, { cells: lowOdd, run: 90 * DEG, dye: cream },
      { cells: frame(RIDGE.back, SHEET.x1, -SHEET.z, SHEET.z, 1), dye: leaf(4), seam: 0.2 }, { cells: far, dye: leaf(8) }, { cells: farOdd, run: 90 * DEG, dye: leaf(4) },
    ]);
    // (each of these a metre higher than the one below it, and of the one stain on either side of the crest)
    const across = (a: number, b: number): Pt[] => [[a, -SHEET.z], [b, -SHEET.z], [b, SHEET.z], [a, SHEET.z]], up = (h: number): number => RIDGE.foot + ((RIDGE.crest0 - RIDGE.foot) * h) / RIDGE.top, down = (h: number): number => RIDGE.back - ((RIDGE.back - RIDGE.crest1) * (h - RIDGE.low)) / (RIDGE.top - RIDGE.low);
    for (let h = 0; h < RIDGE.top; h++) inlay(print, tile, [{ cells: [across(up(h), up(h + 1)), ...(h >= RIDGE.low ? [across(down(h + 1), down(h))] : [])], run: 90 * DEG + (h % 2) * 0.02, dye: leaf(h), seam: 0.16 }]);
    const mid = (RIDGE.crest0 + RIDGE.crest1) / 2;
    inlay(print, tile, [{ cells: [across(RIDGE.crest0, RIDGE.crest1)], run: 90 * DEG, dye: honey, seam: 0.24 }, ...[-1, 0, 1].map((k) => ({ cells: [star(mid, k * 17, k ? 1.9 : 2.6, 4, 0.36)], dye: dye(PALE.stain, k ? BLOCKS.white : BLOCKS.red), seam: 0.1, anew: true }))]);
    const ground = shop.sheeted("ground", print.done(), print.span, { rings: 0.3, rough: 0.6, shine: 0.5, pick: true });
    const loops = boardTop(shop, ground, new Lay(80, 30, 1, sheetAt), height, PALE);
    bent(shop, wood, loops, height, SEA - 0.4, { colour: (k) => tone(LAYERS[k % LAYERS.length], k + 5, 0.12), bed: 0.86, seed: 1140 });

    // ---- the marble run: its tower beside the crest, where no one stands, and what carries it down to either tray
    const floor = SEA - 0.4, tower = at(TOWER.x, floor, TOWER.z, Math.PI), wide = TOWER.half * 2;
    blockWall(shop, wood, tower, wide, TOWER.top - floor - 0.5, wide, 1150, { course: 2, long: 3.4 });
    shop.put(wood, eased(wide + 0.9, 0.5, wide + 0.9, 0.12), at(0, TOWER.top - floor - 0.5, 0).multiply(tower), { tint: BLOCKS.white });
    for (const a of [-1, 1]) for (const b of [-1, 1]) pillar(shop, wood, at(a * 2.75, TOWER.top - floor, b * 2.75).multiply(tower), 0.42, 4.4, BLOCKS.red);
    shop.put(wood, eased(wide + 0.6, 0.5, wide + 0.6, 0.12), at(0, TOWER.top - floor + 4.4, 0).multiply(tower), { tint: BLOCKS.honey });
    cone(shop, wood, at(0, TOWER.top - floor + 4.9, 0).multiply(tower), 3.3, 4.2, BLOCKS.blue, 1155, 6);
    pennant(shop, wood, at(0, TOWER.top - floor + 9, 0).multiply(tower), 2.6, 2.4, BLOCKS.red);
    for (const [places, seed, rolling] of [[LEFT, 1, [0.09, 0.3, 0.47, 0.71, 0.86]], [RIGHT, 3, [0.16, 0.4, 0.66, 0.9]]] as const) {
      const path = runThrough(places as Array<[number, number, number]>, 120), n = Math.round(path.length / 13);
      gutter(shop, wood, path, 2.5, BLOCKS.cream);
      marbles(shop, satin, path, rolling as unknown as number[], 1.2, seed);
      for (let k = 1; k < n; k++) { const p = path[Math.round((k / n) * (path.length - 1))], h = p.y - 0.5 - floor; if (h > 1.4) { pillar(shop, wood, at(p.x, floor, p.z), 0.44, h - 0.2, blockPaint(1160 + k + seed * 20)); shop.put(wood, eased(1.5, 0.3, 1.5, 0.06), at(p.x, p.y - 0.75, p.z), { tint: BLOCKS.honey }); } }
    }
    TRAYS.forEach((t, k) => {
      isle(shop, wood, satin, t, SEA, pale(k * 4), 1170 + k);
      // a ring of blocks to hold them, open where the run comes in, and those that have come down lying in it
      const r = t.r * 0.68, into = Math.atan2((k ? 40.4 : 42.4) - t.z, (k ? 67 : -46.5) - t.x), m = 18;
      for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2, d = Math.abs(((a - into + Math.PI * 5) % (Math.PI * 2)) - Math.PI); if (d > 0.42) shop.put(wood, eased(0.7, 1 + 0.1 * (j % 2), (r * Math.PI * 2) / m - 0.06, 0.1), at(t.x + Math.cos(a) * r, t.h, t.z + Math.sin(a) * r, -a), { tint: j % 2 ? BLOCKS.white : BLOCKS.blue }); }
      for (let j = 0; j < 7; j++) { const a = j * 1.05, q = j === 6 ? 0 : 2.3 + 0.3 * hash(j, 5 + k); shop.put(satin, ballGeo(1.06, 24), at(t.x + Math.cos(a) * q, t.h + 1.04, t.z + Math.sin(a) * q), { tint: MARBLES[(j + k) % MARBLES.length] }); }
    });

    // ---- the sea, green hills behind it, and isles with a few turned trees
    seaAndTable(shop, house, wood, inland, SEA, {
      sky: [[0.98, 0.96, 0.88], [0.86, 0.94, 0.92], [0.67, 0.85, 0.92], [0.48, 0.73, 0.88], [0.34, 0.61, 0.82]], cloud: [1, 0.99, 0.96], clouds: 6,
      hills: [{ up: 6, rough: 7, colour: [0.7, 0.8, 0.84] }, { up: 2, rough: 6, colour: [0.74, 0.8, 0.62] }, { up: -1.4, rough: 4.2, colour: [0.58, 0.68, 0.46], trees: "firs", leaf: [0.4, 0.54, 0.36] }],
      sea: [{ up: -2.6, colour: [0.5, 0.8, 0.84] }, { up: -4.2, colour: [0.3, 0.66, 0.76] }, { up: -5.8, colour: [0.17, 0.5, 0.65] }],
    });
    ISLES.forEach((i, k) => {
      isle(shop, wood, satin, i, SEA, pale(k * 5), 1180 + k);
      if (i.stacks === 0) for (let j = 0; j < 5; j++) { const q = hash(j, 41 + k) - 0.5, x = i.x + ((j - 2) / 2.6) * i.r * 0.8, z = i.z + q * i.r * 0.6; firTree(shop, wood, x, i.h, z, 3 + 2.2 * hash(j, 43 + k), between(LEAF, BLOCKS.sage, hash(j, 45 + k)), 1190 + j); }
    });
    fleet(shop, wood, satin, SEA, [[-22, -46, 0.2, 9, 0.3, stain(0.98, 0.86, 0.56)], [-80, 38, 0.2, 8, 2.4, stain(0.99, 0.96, 0.88)], [98, 30, 0.2, 8, 1.7, stain(0.62, 0.74, 0.86)]]);
    finishSet(shop, house);
    return undo;
  },
};
export default design;
