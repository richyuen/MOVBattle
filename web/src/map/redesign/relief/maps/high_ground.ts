// High Ground as the campaign's map would have it: the pale block country of its simulations, a heap of boards rising straight out of the sea. A floor of
// inlaid squares lies low at one end, a broad ramp climbs from it, and at the top a gate of toy blocks stands between two walls, a wedge up the back of each.
// Layout (kept): the ground is the map's own (map/tabs/high_ground.ts), flat to x -24, a ramp to 12 m at x 10, the platform on to x 48; the walls' tops at
// 19 with their ramps behind them, the gate's crown at 24. Past the sheet's edge a man is lost, so the sea comes right up to it.
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, Profile, WORKSHOP_DAY, at, hash, housePaints, rgb, room, turn, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { by, tone } from "../joinery";
import { Lay, noise, outside } from "../lay";
import { pennant } from "../masonry";
import { sawnBoard } from "../scenery";
import { BLOCKS, blockPaint, blockWall, boardTop, eased, heap, prism } from "../storeys";
import { SPAN, cut, finishSet, fleet, landGrain, seaAndTable, seaRose } from "../table";
import { inlay, pale, squares, stack } from "../toybox";
import { ReliefShop, Sheet, between, stain } from "../veneer";

/** A clear morning, the lamp before the heap and to its left, so that the ramp and the long side are lit */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.94, 0.82), lampPower: 1.26, fill: rgb(0.88, 0.95, 1.1), fillPower: 0.64, sun: { up: 38, turn: 152 } };
const SEA = -1.5;
/** The sheet men stand on, the ramp up it, the gate's walls and the wedges behind them (map/tabs/high_ground.ts) */
const SHEET = { x0: -60, x1: 48, z: 22 }, RAMP = { foot: -24, top: 10 }, WALL = { x0: 28, x1: 36, z0: 5, z1: 20 }, WEDGE = { z0: 8, z1: 17, x1: 48 }, KEEP = { x0: 27, x1: 37, z: 5.5, under: 4.5 };
const PALE = { stain: stain(0.95, 0.93, 0.88), cut: cut(0.08, 1.5, [0, 0], 70) };
/** How far inside the sheet a place lies, m; less than nothing off it */
const sheetAt = (x: number, z: number): number => -outside(x - (SHEET.x0 + SHEET.x1) / 2, z, (SHEET.x1 - SHEET.x0) / 2, SHEET.z, 0.6);
/** Little islands of the same boards off it, a few blocks left standing on each: x, z, how wide, how high */
const ISLETS: Array<[number, number, number, number]> = [[-76, 26, 7, 1], [-36, 46, 8.5, 1.4], [10, 50, 7, 1], [66, 40, 9, 1.8], [80, 2, 6, 0.8], [66, -40, 7.5, 1.2], [-80, -22, 5.5, 0.8]];
const inland = (x: number, z: number): number => ISLETS.reduce((d, [a, b, r]) => Math.max(d, r - Math.hypot(x - a, z - b) - 1.1 * (noise(x * 0.2, z * 0.2, 611) - 0.5)), sheetAt(x, z));

/** The paint its doors are cut from: a mesh of their own, for a level that has them open (relief/levels/high_ground.ts) */
export const DOORS = "doors";

/**
 * The gate: an arch cut from one block, courses over it, a crown with teeth where no one stands. Its pillars keep behind x 27.6, where the walls' faces stop a man: they stood
 * out before them, and one could be set down inside a pillar. (The doors stay before x 27.5: behind it the ground is the crown's, and a click on them put a man up there)
 */
function gate(shop: ReliefShop, wood: Paint, doors: Paint, floor: number, crown: number): void {
  const m = at((KEEP.x0 + KEEP.x1) / 2, floor, 0, -90 * DEG), deep = KEEP.x1 - KEEP.x0, r = 4.1, head = KEEP.under - 0.15;
  const round = Array.from({ length: 19 }, (_, k): Pt => { const a = (k / 18) * Math.PI; return [Math.cos(a) * r, Math.sin(a) * head]; });
  prism(shop, wood, m, [[-5, 0], [-r, 0], ...round.slice(1, -1).reverse(), [r, 0], [5, 0], [5, 6.6], [-5, 6.6]], deep - 0.7, tone(BLOCKS.honey, 4, 0.1), { pick: true });
  blockWall(shop, wood, by(m, 0, 6.6, 0), 11, crown - floor - 7.1, deep, 12, { course: 1.65, long: 3.2, pick: true });
  // shut: men stand on it, and none goes through. A leaf of planks in either mouth, two bars across
  for (const out of [-1, 1]) {
    const leaf = by(m, 0, 0, out * (deep / 2 - 0.75)), n = 8, w = (r * 2) / n;
    prism(shop, doors, leaf, [[-r, 0], ...round.slice(1, -1).reverse(), [r, 0]], 0.2, tone(BLOCKS.blue, 3, 0.1).scale(0.6), { pick: true });
    for (let k = 0; k < n; k++) { const u = -r + (k + 0.5) * w, far = Math.abs(u) + w / 2; shop.put(doors, eased(w - 0.07, Math.max(0.6, head * Math.sqrt(Math.max(0, 1 - (far / r) ** 2)) - 0.1), 0.22, 0.05), by(leaf, u, 0, out * 0.16), { tint: tone(BLOCKS.blue, k + 40, 0.2), pick: true }); }
    for (const y of [1, 3.1]) shop.put(doors, eased(r * 1.62, 0.42, 0.16, 0.05), by(leaf, 0, y, out * 0.33), { tint: BLOCKS.honey });
  }
  // the crown's slab, and its teeth along the rim
  shop.put(wood, eased(12, 0.5, deep + 1, 0.12), by(m, 0, crown - floor - 0.5, 0), { tint: BLOCKS.cream, pick: true });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) shop.put(wood, eased(1.15, 1.1, 0.8), by(m, (k - 2) * 2.6, crown - floor, s * (deep / 2 + 0.05)), { tint: k % 2 ? BLOCKS.white : BLOCKS.blue });
    for (let k = 0; k < 3; k++) shop.put(wood, eased(0.8, 1.1, 1.15), by(m, s * 5.6, crown - floor, (k - 1) * 2.7), { tint: k % 2 ? BLOCKS.blue : BLOCKS.white });
  }
  // a turned pillar let into the wall beside either jamb
  for (const s of [-1, 1]) for (const out of [-1, 1]) {
    shop.put(wood, turn(new Profile([[0, 0.42], [0.45, 0.42], [0.55, 0.32], [5.4, 0.3], [5.5, 0.42], [6.05, 0.42]]), 20, 1), by(m, s * 5.44, 0, out * (deep / 2 - 1.04)), { tint: BLOCKS.red });
  }
}

const design: MapDesign = {
  build({ scene, height }) {
    const shop = new ReliefShop(scene, "hgrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.3, 0.42), satin = shop.stained("satin", 0.14, 0.5, 0.45);
    const plan = floorBeingLaid();
    if (plan) plan.grid = 1;
    const floor = height(20, 0), crown = height(32, 0);

    // ---- the floor: squares let into it, their grain turned about, and arrows up the ramp
    const sheet = new Lay(66, 28, 1, sheetAt), high = (x: number, z: number): number => (x <= RAMP.top ? height(x, z) : floor), isles = new Lay(100, 70, 1, (x, z) => (sheetAt(x, z) > -3 ? -1 : inland(x, z)));
    const print = new Sheet(scene, "hgrel_landSheet", SPAN.land, 2048), { ctx } = print, [even, odd] = squares(SHEET.x0, SHEET.x1, -24, 24, 4);
    inlay(print, landGrain(), [{ cells: even, seam: 0 }, { cells: odd, run: 90 * DEG, dye: "rgba(214,200,178,0.3)", seam: 0 }]);
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = "rgba(96,78,60,0.5)"; ctx.lineWidth = 0.09; ctx.beginPath();
    for (const l of [...even, ...odd]) { l.forEach((p, k) => (k ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); }
    ctx.stroke();
    ctx.restore();
    // where one board ends and the next begins a broad dark line, and the arrows let in along the ramp
    ctx.strokeStyle = "rgba(92,62,40,0.75)"; ctx.lineWidth = 0.26; ctx.beginPath();
    for (const x of [RAMP.foot, RAMP.top]) { ctx.moveTo(x, -SHEET.z); ctx.lineTo(x, SHEET.z); }
    ctx.stroke();
    ctx.lineJoin = "miter";
    for (const z of [-15, 15]) for (let k = 0; k < 5; k++) { const x = RAMP.foot + 5.2 + k * 5.4; ctx.beginPath(); ctx.moveTo(x, z - 2.6); ctx.lineTo(x + 2.4, z); ctx.lineTo(x, z + 2.6); ctx.lineTo(x + 1.5, z + 2.6); ctx.lineTo(x + 3.9, z); ctx.lineTo(x + 1.5, z - 2.6); ctx.closePath(); ctx.fillStyle = z < 0 ? "rgba(92,132,158,0.6)" : "rgba(178,104,78,0.6)"; ctx.fill(); }
    print.burn(isles.over(0), 0.3);
    const ground = shop.sheeted("ground", print.done(), SPAN.land, { rings: 0.3, rough: 0.6, shine: 0.5, pick: true });
    const loops = boardTop(shop, ground, sheet, high, PALE);
    heap(shop, wood, loops, high, SEA - 0.4, { colour: pale(), bed: 0.95, seed: 3 });

    // ---- the gate, its walls and the wedges up their backs
    for (const s of [-1, 1]) {
      const z = (s * (WALL.z0 + WALL.z1)) / 2, m = at((WALL.x0 + WALL.x1) / 2, floor, z, -90 * DEG), top = height((WALL.x0 + WALL.x1) / 2, z), wide = WALL.z1 - WALL.z0, deep = WALL.x1 - WALL.x0;
      blockWall(shop, wood, m, wide, top - floor, deep, 20 + s, { pick: true });
      // teeth on a ledge that stands out before the wall, clear of who stands on it
      shop.put(wood, eased(wide, 0.45, 0.9), by(m, 0, top - floor - 0.45, deep / 2 + 0.3), { tint: BLOCKS.cream });
      for (let k = 0; k < 6; k++) shop.put(wood, eased(1.2, 1.05, 0.7), by(m, (k - 2.5) * 2.5, top - floor, deep / 2 + 0.4), { tint: k % 2 ? BLOCKS.white : BLOCKS.red });
      const zc = (s * (WEDGE.z0 + WEDGE.z1)) / 2, long = WEDGE.x1 - WALL.x1, side = at((WALL.x1 + WEDGE.x1) / 2, floor, zc, Math.PI);
      prism(shop, wood, side, [[-long / 2, 0], [long / 2, 0], [-long / 2, top - floor]], WEDGE.z1 - WEDGE.z0, BLOCKS.blue, { pick: true, scorch: 0.02 });
      // (battens to climb by)
      const lean = Math.atan2(top - floor, long), rise = Math.hypot(top - floor, long);
      for (let j = 1; j < 10; j++) shop.put(wood, eased(0.24, 0.07, WEDGE.z1 - WEDGE.z0 - 1, 0.03), at(-rise / 2 + (j * rise) / 10, -0.02, 0).multiply(at((WALL.x1 + WEDGE.x1) / 2, (top + floor) / 2, zc, 0, 1, 1, 1, 0, -lean)), { tint: BLOCKS.cream });
      pennant(shop, wood, at(WALL.x0 - 0.5, top, s * (WALL.z1 - 0.2), Math.PI + 0.2), 4.4, 2.4, s < 0 ? BLOCKS.honey : stain(0.62, 0.44, 0.66));
    }
    gate(shop, wood, shop.stained(DOORS, 0.3, 0.42), floor, crown);

    // ---- the sea, the table, and blocks for a skyline
    seaAndTable(shop, house, wood, inland, SEA, {
      sky: [[0.98, 0.95, 0.88], [0.84, 0.92, 0.93], [0.64, 0.83, 0.93], [0.46, 0.72, 0.89], [0.33, 0.61, 0.83]], cloud: [1, 0.99, 0.96], clouds: 7,
      hills: [{ up: 5.6, rough: 9, colour: [0.72, 0.82, 0.9], flat: true }, { up: 3.4, rough: 7.5, colour: [0.9, 0.86, 0.79], flat: true }, { up: 1.4, rough: 4.6, colour: [0.6, 0.73, 0.83], flat: true }],
      sea: [{ up: 2.2, colour: [0.5, 0.8, 0.84] }, { up: 0.6, colour: [0.3, 0.66, 0.76] }, { up: -1.1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, -28, -52, 9, SEA);
    fleet(shop, wood, satin, SEA, [[28, -48, 0.2, 9, 2.9, stain(0.98, 0.86, 0.56)], [-66, 52, 0.2, 9, 0.4, stain(0.99, 0.96, 0.88)], [86, -22, 0.3, 8, 1.9, stain(0.62, 0.74, 0.86)]]);
    ISLETS.forEach(([x, z, r, h], k) => {
      const round = isles.over(0).find((l) => l.some(([a, b]) => Math.hypot(a - x, b - z) < r + 2.5));
      if (round) heap(shop, wood, [round], h, SEA - 0.4, { colour: pale(k), bed: 0.7, seed: 30 + k });
      if (round) sawnBoard(shop, wood, round, h, 0.12, BLOCKS.white, 0.12, between(BLOCKS.white, BLOCKS.honey, 0.5));
      const n = 2 + Math.floor(hash(k, 6) * 2);
      for (let j = 0; j < n; j++) { const a = hash(k, 7) * 6 + (j / n) * 6.28, q = r * 0.45; stack(shop, wood, satin, x + Math.cos(a) * q, h, z + Math.sin(a) * q, 0.9 + 0.5 * hash(k * 7 + j, 8), 100 + k * 10 + j); }
      if (hash(k, 9) < 0.5) shop.put(wood, eased(2.6, 1.3, 1.3), at(x + r + 1.6, SEA - 0.35, z - r * 0.3, k, 1, 1, 1, 0.2, 0.1), { tint: blockPaint(k + 200) });
    });
    finishSet(shop, house);
    return undo;
  },
};
export default design;
