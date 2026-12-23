// Low Ground as the campaign's map would have it: a valley sawn straight down through a heap of boards. Every board cut through shows on both banks in its
// own stain, down to a floor of darker timber laid in chevrons; the piece that was sawn out leans on an isle behind, board for board; and over the
// valley's far mouth is a child's rainbow, the sea running out under it.
// Layout (kept): the ground is the map's own (map/tabs/low_ground.ts), a floor at nothing to x 10 either side, banks up to 7 m at x 20 and level from
// there. Past the sheet's edge a man is lost, so the sea comes right up to it.
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, hash, housePaints, rgb, room, type Pt, type RoomLook } from "../../wood/set";
import { by, tone } from "../joinery";
import { Lay, outside } from "../lay";
import { sawnBoard } from "../scenery";
import { BLOCKS, blockWall, boardTop, heap, oblong, prism } from "../storeys";
import { cut, finishSet, fleet, landGrain, seaAndTable } from "../table";
import { dye, frame, inlay, isle, lozenges, onIsle, pale, parted, rainbow, squares, type Isle } from "../toybox";
import { ReliefShop, Sheet, between, stain } from "../veneer";

/** After a shower, late in the day: a warm lamp low on the left, one bank in the light and the other in its own shade */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.87, 0.68), lampPower: 1.34, fill: rgb(0.86, 0.92, 1.14), fillPower: 0.62, sun: { up: 33, turn: 160 } };
const SEA = -3.6;
/** The sheet and the valley through it (map/tabs/low_ground.ts) */
const SHEET = { x: 60, z: 22 }, VALLEY = { floor: 10, bank: 20, high: 7 };
const PALE = { stain: stain(0.95, 0.93, 0.88), cut: cut(0.08, 1.5, [0, 0], 70) };
/** The boards of the heap from the sea up, and how thick they are, more or less */
const CORE = [BLOCKS.honey, BLOCKS.white, BLOCKS.cream, BLOCKS.red, BLOCKS.white, BLOCKS.honey, BLOCKS.blue, BLOCKS.cream, BLOCKS.sage, BLOCKS.white, BLOCKS.honey, BLOCKS.cream], HEAP = { bed: 0.95, seed: 1120, proud: 0.09 };
const core = (k: number) => tone(CORE[k % CORE.length], k + 3, 0.1);
/** The floor's own timber, one board and the next */
const TEAK = stain(0.66, 0.47, 0.31), DUSK = stain(0.56, 0.39, 0.27);
/** The rainbow, from the outside in, and where it stands */
const BOW = [stain(0.78, 0.44, 0.36), stain(0.9, 0.65, 0.38), stain(0.94, 0.84, 0.58), stain(0.6, 0.7, 0.49), stain(0.45, 0.61, 0.71), stain(0.5, 0.45, 0.62)], ARCH = { r: 19.4, thick: 2.35, deep: 5.4, z: 30, gap: 5 };
/** The piece sawn out: where it leans, how large against the valley itself, how much of the valley's length it is, m, and how far back it leans */
const PIECE = { x: -44, z: 41, y: -0.9, scale: 0.86, deep: 3.4, way: 0.13, lean: 50 * DEG };
const ISLES: Isle[] = [
  { x: PIECE.x, z: PIECE.z, r: 14.5, deep: 0.36, h: PIECE.y, tiers: 1, way: -PIECE.way, stacks: 0 }, { x: 46, z: 46, r: 7.4, h: 1.4, way: -0.35 }, { x: -80, z: 20, r: 6.6, h: 0.6, way: 0.5 }, { x: 80, z: 14, r: 7, h: 0.2, way: 0.8, stacks: 0 }, { x: -72, z: -30, r: 6, h: -1.2, way: 0.3 },
  { x: 74, z: -34, r: 6.4, h: -1, way: -0.2 }, { x: 22, z: -38, r: 5, h: -2.4, way: 0.4, stacks: 2, size: 0.8 }, { x: 8, z: 62, r: 6, h: 0, way: 0.9, stacks: 1 },
];
const sheetAt = (x: number, z: number): number => -outside(x, z, SHEET.x, SHEET.z, 0.6);
const feetAt = (x: number, z: number): number => -outside(Math.abs(x) - (ARCH.gap + ARCH.r + 1.2) / 2, z - ARCH.z, (ARCH.r + 1.2 - ARCH.gap) / 2, ARCH.deep / 2 + 1, 0.6);
const inland = (x: number, z: number): number => Math.max(sheetAt(x, z), feetAt(x, z), ...ISLES.map((i) => onIsle(i, x, z)));

const design: MapDesign = {
  build({ scene, height }) {
    const shop = new ReliefShop(scene, "lgrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.3, 0.42), satin = shop.stained("satin", 0.14, 0.5, 0.45);
    const plan = floorBeingLaid();
    if (plan) plan.grid = 1;

    // ---- the ground: on either height tiles of a square within a square, down the banks the boards cut through, chevrons along the floor
    const print = new Sheet(scene, "lgrel_landSheet", 124, 2048), tile = landGrain(), to = (c: ReturnType<typeof stain>, much = 1): string => dye(PALE.stain, c, much);
    for (const s of [-1, 1]) {
      const x0 = Math.min(s * VALLEY.bank, s * SHEET.x), x1 = Math.max(s * VALLEY.bank, s * SHEET.x), [even, odd] = squares(x0 + 1, x1 - 1, -SHEET.z + 1, SHEET.z - 1, 38 / 5, 42 / 6), mine = between(s < 0 ? BLOCKS.red : BLOCKS.blue, PALE.stain, 0.35);
      inlay(print, tile, [
        { cells: frame(x0, x1, -SHEET.z, SHEET.z, 1), dye: to(BLOCKS.honey), seam: 0.22 }, { cells: even, dye: to(BLOCKS.cream) }, { cells: odd, run: 90 * DEG },
        { cells: lozenges(even), run: 45 * DEG, anew: true }, { cells: lozenges(odd), run: 45 * DEG, dye: to(BLOCKS.cream), anew: true }, { cells: lozenges([...even, ...odd], 0.34), dye: to(mine), anew: true, seam: 0.12 },
      ]);
      // (a bank shows each board of the heap at the height it lies at)
      parted(VALLEY.high, SEA - 0.4, HEAP).forEach(([from, up], k) => {
        const on = (y: number): number => s * (VALLEY.floor + (VALLEY.bank - VALLEY.floor) * Math.min(1, Math.max(0, y / VALLEY.high)));
        if (up > 0.02) inlay(print, tile, [{ cells: [[[on(from), -SHEET.z], [on(up), -SHEET.z], [on(up), SHEET.z], [on(from), SHEET.z]]], run: 90 * DEG, dye: to(core(k)), seam: 0.13 }]);
      });
    }
    const chevrons: [Pt[][], Pt[][]] = [[], []], w = VALLEY.floor, wide = 1.5;
    for (let j = 0, z = -SHEET.z - 7; z < SHEET.z; z += wide, j++) for (const s of [-1, 1]) chevrons[j % 2].push([[s * w, z], [0, z + 7], [0, z + 7 + wide], [s * w, z + wide]]);
    inlay(print, tile, [{ cells: chevrons[0], run: 35 * DEG, dye: to(TEAK), seam: 0.08 }, { cells: chevrons[1], run: -35 * DEG, dye: to(DUSK), seam: 0.08 }, { cells: [-w, w].map((x): Pt[] => [[x - 0.35, -SHEET.z], [x + 0.35, -SHEET.z], [x + 0.35, SHEET.z], [x - 0.35, SHEET.z]]), run: 90 * DEG, dye: to(BLOCKS.honey), seam: 0.12, anew: true }]);
    const ground = shop.sheeted("ground", print.done(), print.span, { rings: 0.3, rough: 0.6, shine: 0.5, pick: true });
    const loops = boardTop(shop, ground, new Lay(64, 26, 1, sheetAt), height, PALE);
    heap(shop, wood, loops, height, SEA - 0.4, { ...HEAP, colour: core });

    // ---- the rainbow, a foot of boards under either end of it and the sea between
    for (const s of [-1, 1]) {
      const a = ARCH.gap, b = ARCH.r + 1.2, foot = oblong(Math.min(s * a, s * b), Math.max(s * a, s * b), ARCH.z - ARCH.deep / 2 - 1, ARCH.z + ARCH.deep / 2 + 1, 0.3);
      heap(shop, wood, [foot], -0.62, SEA - 0.4, { colour: pale(9 + s), bed: 0.7, seed: 1125 + s });
      sawnBoard(shop, wood, foot, -0.5, 0.2, BLOCKS.white, 0.12, between(BLOCKS.white, BLOCKS.honey, 0.5));
    }
    rainbow(shop, wood, at(0, -0.52, ARCH.z, Math.PI), ARCH.r, ARCH.thick, ARCH.deep, BOW, 1130);

    // ---- the sea, a sky clearing over it, and isles with an arch or two left lying about
    seaAndTable(shop, house, wood, inland, SEA, {
      sky: [[1, 0.92, 0.8], [0.93, 0.89, 0.86], [0.74, 0.8, 0.88], [0.55, 0.67, 0.83], [0.41, 0.54, 0.76]], cloud: [1, 0.97, 0.93], clouds: 9,
      hills: [{ up: 5.4, rough: 8, colour: [0.74, 0.78, 0.88], flat: true }, { up: 2.2, rough: 7, colour: [0.92, 0.82, 0.7], flat: true }, { up: -0.4, rough: 4.6, colour: [0.62, 0.66, 0.78], flat: true }],
      sea: [{ up: 0, colour: [0.56, 0.78, 0.82] }, { up: -1.6, colour: [0.34, 0.63, 0.74] }, { up: -3.2, colour: [0.2, 0.48, 0.64] }],
    });
    ISLES.forEach((i, k) => {
      isle(shop, wood, satin, i, SEA, pale(k * 5), 1140 + k);
      if (k && i.stacks === 0) for (const [u, r, c, turned] of [[-0.38, 2.7, 4, 0.5], [0.42, 1.9, 2, -0.7]] as const) rainbow(shop, wood, at(i.x + u * i.r, i.h, i.z + (hash(k, 7) - 0.5) * 2, Math.PI + turned), r, 1.05, 2.1, [BOW[c], BOW[(c + 2) % 6]], 1150 + k);
    });
    const { scale, deep, lean } = PIECE, stand = at(PIECE.x, PIECE.y, PIECE.z - 1.6, Math.PI + PIECE.way), m = at(0, (deep / 2) * Math.sin(lean), 0, 0, 1, 1, 1, -lean).multiply(stand), half = (y: number): number => scale * (VALLEY.floor + ((VALLEY.bank - VALLEY.floor) * y) / VALLEY.high);
    parted(VALLEY.high, SEA - 0.4, HEAP).forEach(([from, up], k) => { const a = Math.max(0, from), b = Math.min(VALLEY.high, up); if (b > 0.02) prism(shop, wood, m, [[-half(a), a * scale], [half(a), a * scale], [half(b), b * scale - 0.03], [-half(b), b * scale - 0.03]], deep + 0.12 * (hash(k, 24) - 0.5), core(k), { scorch: 0.06 }); });
    for (const u of [-12.3, 12.3]) blockWall(shop, wood, by(stand, u, 0, -5), 2.6, 3.4, 1.9, 1160 + u, { course: 1.7, long: 2.6 });
    fleet(shop, wood, satin, SEA, [[0.5, 28, 0.2, 6, 1.45, stain(0.99, 0.96, 0.88)], [-20, -40, 0.2, 9, 0.4, stain(0.98, 0.86, 0.56)], [72, 38, 0.2, 8, 2.4, stain(0.62, 0.74, 0.86)]]);
    finishSet(shop, house);
    return undo;
  },
};
export default design;
