// The Corridor as the campaign's map would have it: a great wall of toy blocks right across the table, from where its builder stopped at one end to the
// mountains at the other, and one way through it. A square of boards stands in the sea on either side. On the side one looks from, the wall is open down
// its middle, a giant's stair between two walks, so that whoever is in the way through is seen; on the other stands a colonnade under a blue gable.
// Layout (kept): map/tabs/corridor.ts. The squares and the way between lie level at nothing, so there is no ground of this look's own; the wall is two
// colliders, 16 m thick and from 2 to 26 m either side of the middle. Nobody goes up on it, but the level "Wall" seats five Berserkers along either
// crown, drawn at x 6, z 4 to 12 from the middle and 7 m up (campaign/stagePresentation.ts), so there is a walk there at that height. All else is a drop.
import type { MapDesign } from "../../kit";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, hash, housePaints, rgb, room, turn, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { by, tone } from "../joinery";
import { outside } from "../lay";
import { arched, pennant } from "../masonry";
import { BLOCKS, blockWall, eased, heap, oblong, prism } from "../storeys";
import { GRAIN, cut, finishSet, fleet, landGrain, seaAndTable, seaRose } from "../table";
import { blockTower, dye, flight, inlay, isle, onIsle, pale, paved, pillar, sunken, teeth, type Isle } from "../toybox";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** Clear noon in the hills, the lamp before the wall and to its right: its shade lies along the left square's inner edge */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.95, 0.85), lampPower: 1.28, fill: rgb(0.84, 0.92, 1.12), fillPower: 0.62, sun: { up: 47, turn: 268 } };
/** How far down the sea lies, and the bench under it */
const SEA = -12, BENCH = -20;
/** The squares either side and the wall between, with the way through it (map/tabs/corridor.ts) */
const PAD = { x0: 8, x1: 38, z: 15 }, WALL = { half: 7.8, z1: 26, top: 7 }, SLOT = 2;
const PALE = { stain: stain(0.95, 0.93, 0.88), cut: cut(0.08, 1.5, [0, 0], 70) };
/** The wall's blocks: sandstone, a pale one here and there and a redder one */
const SAND = stain(0.9, 0.74, 0.49), CLAY = stain(0.83, 0.59, 0.42);
const block = (seed: number) => { const q = hash(seed, 81); return tone(q < 0.52 ? SAND : q < 0.78 ? BLOCKS.cream : q < 0.93 ? CLAY : BLOCKS.white, seed, 0.14); };
/** Its walk: pale down the middle and the wall's own blocks along either edge */
const walk = (seed: number, row: number, rows: number) => (row && row < rows - 1 ? tone(hash(seed, 82) < 0.6 ? BLOCKS.cream : BLOCKS.white, seed, 0.16) : block(seed));
const SLATE = stain(0.7, 0.78, 0.84), TEAK = stain(0.68, 0.49, 0.32);
/** The walk along either edge of the near side: how wide it is, and from where it goes outward; the stair between them, each step of it from where to where and how high; and the flight beside those for men, how wide */
const WALK = { wide: 2.9, z: -3.3 }, STEPS: Array<[z0: number, z1: number, top: number]> = [[-6.4, WALK.z, 1.9], [-11.8, -6.4, 3.3], [-17.4, -11.8, 5]], FLIGHT = 1.5;
/** Where it goes beyond the field, from one watchtower to the next, and how it was left at the near end: blocks to be laid yet */
const ON: Pt[] = [[0, 26], [1, 36], [10, 48], [5, 62], [-10, 72], [-13, 86], [-3, 100]], LEFT: Array<[z0: number, z1: number, wide: number, top: number]> = [[-31, -26, 13, 3.4], [-36, -31, 11, -0.4], [-41, -36, 9, -4.6], [-45, -41, 6, -8.6]];
const ISLES: Isle[] = [
  { x: -46, z: 42, r: 7.5, deep: 0.8, h: -3, way: 0.3 }, { x: 52, z: 40, r: 7, h: -2.4, tiers: 3, way: -0.3 }, { x: -68, z: 8, r: 6, h: -5, way: 0.6 }, { x: 70, z: 4, r: 6.4, h: -5.4, way: 0.25 }, { x: -52, z: -34, r: 6, h: -7, way: -0.3 },
  { x: 54, z: -36, r: 5.6, h: -7.4, way: 0.5 }, { x: 34, z: 74, r: 6.4, h: -1, tiers: 3, way: 0.8 }, { x: -44, z: 78, r: 7, h: -1.6, tiers: 3, way: 0.1 },
];
const padAt = (x: number, z: number): number => -outside(Math.abs(x) - (PAD.x0 + PAD.x1) / 2, z, (PAD.x1 - PAD.x0) / 2 + 1.3, PAD.z + 1.3, 0.6);
const wallAt = (x: number, z: number): number => Math.max(-outside(x, z, WALL.half, WALL.z1, 0.6), ...ON.slice(1).map(([a, b], k) => { const [c, d] = ON[k], l = Math.hypot(a - c, b - d), t = Math.min(1, Math.max(0, ((x - c) * (a - c) + (z - d) * (b - d)) / (l * l))); return 4.4 - Math.hypot(x - c - (a - c) * t, z - d - (b - d) * t); }), ...LEFT.map(([z0, z1, w]) => -outside(x, z - (z0 + z1) / 2, w / 2, (z1 - z0) / 2, 0.4)));
const inland = (x: number, z: number): number => Math.max(padAt(x, z), wallAt(x, z), ...ISLES.map((i) => onIsle(i, x, z)));

/** A length of the wall from one place to another, `wide` m thick, from `foot` up to a walk at `top` with teeth along those of its `edges` that are said */
function rampart(shop: ReliefShop, wood: Paint, [x0, z0]: Pt, [x1, z1]: Pt, wide: number, foot: number, top: number, seed: number, edges = [-1, 1]): void {
  const long = Math.hypot(x1 - x0, z1 - z0), m = at((x0 + x1) / 2, foot, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0)), h = top - foot - 0.3, skin = Math.min(2.2, wide / 3), look = { course: 1.95, long: 4.3, paint: block, pick: true };
  for (const s of [-1, 1]) {
    blockWall(shop, wood, by(m, 0, 0, s * (wide / 2 - skin / 2), s < 0 ? Math.PI : 0), long, h, skin, seed + s, look);
    blockWall(shop, wood, by(m, s * (long / 2 - skin / 2), 0, 0, s * 90 * DEG), wide - 0.5, h, skin - 0.1, seed + 5 + s, look);
    if (edges.includes(s)) teeth(shop, wood, m, -long / 2 + 0.1, long / 2 - 0.1, h + 0.3, s * (wide / 2 - 0.42), [1.35, 1.15, 0.8], [BLOCKS.white, SAND]);
  }
  shop.put(wood, eased(long - 0.2, 0.3, wide - 0.2, 0.06), at(0, h - 0.35, 0).multiply(m), { tint: CLAY.scale(0.5), pick: true });
  paved(shop, wood, m, long, wide, h + 0.3, seed + 9, { paint: walk, pick: true, rows: Math.max(3, Math.round(wide / 2.6)) });
}

/** The far side of the way through: on a step of its own, pillars carrying a beam and a gable, and doors between them that are shut */
function colonnade(shop: ReliefShop, wood: Paint, satin: Paint): void {
  const m = at(0, 0, SLOT, Math.PI), w = WALL.half * 2, high = 5.3, sill = 0.42;
  shop.put(wood, eased(w, 0.9 + sill, 2.6, 0.06), by(m, 0, -0.9, -1.35), { tint: BLOCKS.white, pick: true });
  for (let k = 0; k < 5; k++) pillar(shop, wood, by(m, (k - 2) * 3.55, sill, -0.95), 0.62, high - sill, k % 2 ? BLOCKS.white : tone(BLOCKS.cream, k, 0.06));
  for (let k = 0; k < 4; k++) {
    const u = (k - 1.5) * 3.55, leaf = by(m, u, sill, -2.42);
    prism(shop, wood, leaf, arched(2.3, 4.3), 0.3, BLOCKS.white, { scorch: 0.05 });
    prism(shop, wood, by(leaf, 0, 0, 0.12), arched(1.8, 4), 0.3, tone(BLOCKS.blue, k, 0.1).scale(0.62), { scorch: 0.05 });
    shop.put(satin, ballGeo(0.12, 10), by(leaf, 0.5, 1.7, 0.32), { tint: BLOCKS.honey });
  }
  shop.put(wood, eased(w, 1, 2.5, 0.12), by(m, 0, high, -1.3), { tint: BLOCKS.white, pick: true });
  for (let k = 0; k < 11; k++) shop.put(wood, eased(0.62, 0.62, 0.2, 0.06), by(m, (k - 5) * 1.36, high + 0.2, 0), { tint: k % 2 ? BLOCKS.red : BLOCKS.honey });
  shop.put(wood, eased(w + 0.3, 0.34, 2.8, 0.1), by(m, 0, high + 1, -1.35), { tint: BLOCKS.honey, pick: true });
  // (the walk goes on over it, right up to the gable's back)
  paved(shop, wood, by(m, 0, 0, -1.9), w, 1.4, WALL.top, 1163, { rows: 1, block: 2.6, paint: (s) => block(s), pick: true });
  prism(shop, wood, by(m, 0, high + 1.34, -0.65), [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, 3.5]], 1, tone(BLOCKS.blue, 3, 0.05), { scorch: 0.14 });
  shop.put(satin, ballGeo(0.8, 22), by(m, 0, high + 2.55, -0.1), { tint: BLOCKS.honey });
}

const design: MapDesign = {
  build({ scene }) {
    const shop = new ReliefShop(scene, "crrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.3, 0.42), satin = shop.stained("satin", 0.14, 0.5, 0.45);

    // ---- the squares: frames one within another, their corners mitred, and the way through let in from the middle of the one to the middle of the other
    const print = new Sheet(scene, "crrel_landSheet", 80, 2048), tile = landGrain(), to = (c: ReturnType<typeof stain>): string => dye(PALE.stain, c), rings = 6, ring = PAD.z / rings, way: Pt[][] = [];
    for (const s of [-1, 1]) {
      const x = (s * (PAD.x0 + PAD.x1)) / 2, mine = between(s < 0 ? BLOCKS.red : BLOCKS.blue, PALE.stain, 0.12);
      for (let k = 0; k < rings; k++) {
        const a = PAD.z - k * ring, b = a - ring, c = k === rings - 1 ? to(mine) : k === 0 ? to(BLOCKS.honey) : k % 2 ? undefined : to(SLATE);
        const side = (q: number): Pt[] => { const t = q * 90 * DEG, turned = (u: number, v: number): Pt => [x + u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t)]; return [turned(-a, -a), turned(a, -a), turned(b, -b), turned(-b, -b)]; };
        inlay(print, tile, [{ cells: [side(0), side(2)], dye: c, seam: 0.11 }, { cells: [side(1), side(3)], run: 90 * DEG, dye: c, seam: 0.11 }]);
      }
    }
    for (let k = 0; k < 40; k++) { const a = -20.5 + (k * 41) / 40, b = a + 41 / 40; way.push([[a, -SLOT], [b, -SLOT], [b, SLOT], [a, SLOT]]); }
    inlay(print, tile, [{ cells: way, run: 90 * DEG, dye: to(TEAK), anew: true, seam: 0.1 }, ...[-1, 1].map((z) => ({ cells: [[[-20.5, z * SLOT - 0.22], [20.5, z * SLOT - 0.22], [20.5, z * SLOT + 0.22], [-20.5, z * SLOT + 0.22]] as Pt[]], dye: to(BLOCKS.honey), anew: true, seam: 0.1 }))]);
    const ground = shop.sheeted("ground", print.done(), print.span, { rings: 0.3, rough: 0.6, shine: 0.5, pick: true }), tint = under(PALE.stain, GRAIN.light);
    const X = PAD.x1, I = PAD.x0, Z = PAD.z, S = SLOT, floor: Pt[] = [[-X, -Z], [-I, -Z], [-I, -S], [I, -S], [I, -Z], [X, -Z], [X, Z], [I, Z], [I, S], [-I, S], [-I, Z], [-X, Z]];
    shop.veneer(ground, floor, 0, PALE.cut, tint);
    shop.edge(ground, floor, 0.008, 0.42, PALE.cut, tint);
    for (const s of [-1, 1]) {
      const pad = (out: number): Pt[] => oblong(Math.min(s * (I - (out ? 0.2 : 0)), s * (X + out)), Math.max(s * (I - (out ? 0.2 : 0)), s * (X + out)), -Z - out, Z + out, 0.2), bed = pale(14 + s * 3);
      heap(shop, wood, [pad(0)], 0, -5.4, { colour: (k) => bed(k + 9), bed: 0.62, seed: 1141 + s });
      shop.put(wood, eased(X - I + 1.3, 0.3, Z * 2 + 2.6, 0.12), at((s * (I + X + 1.3)) / 2, -5.5, 0), { tint: BLOCKS.white });
      heap(shop, wood, [pad(1.3)], -5.36, SEA - 0.4, { colour: (k) => bed(k).scale(0.86), bed: 0.62, seed: 1144 + s });
    }

    // ---- the wall
    const foot = SEA - 0.4, w = WALL.half * 2, inner = WALL.half - WALK.wide;
    const step = (x: number, z0: number, z1: number, wide: number, top: number, seed: number, rows: number): void => {
      const m = at(x, -0.8, (z0 + z1) / 2, Math.PI);
      blockWall(shop, wood, m, wide, top + 0.45, z1 - z0 - 0.02, seed, { course: 1.95, long: 3.4, paint: block, pick: true });
      paved(shop, wood, m, wide, z1 - z0, top + 0.8, seed + 40, { rows, block: 3.4, paint: (s) => block(s), pick: true });
    };
    rampart(shop, wood, [0, -WALL.z1], [0, STEPS[STEPS.length - 1][0]], inner * 2, foot, WALL.top, 1150, []);
    for (const s of [-1, 1]) {
      const x = s * (WALL.half - WALK.wide / 2);
      rampart(shop, wood, [x, -WALL.z1], [x, WALK.z], WALK.wide, foot, WALL.top, 1152 + s, [-s]);
      // (either mouth of the way through has its gatepost, a ball on a pillar)
      pillar(shop, wood, at(x, STEPS[0][2], (WALK.z - SLOT) / 2), 0.46, 1.2, BLOCKS.white);
      shop.put(satin, ballGeo(0.64, 20), at(x, STEPS[0][2] + 1.74, (WALK.z - SLOT) / 2), { tint: s < 0 ? BLOCKS.red : BLOCKS.blue });
    }
    step(0, WALK.z, -SLOT, w, STEPS[0][2], 1154, 1);
    STEPS.forEach(([z0, z1, top], k) => step(k ? -FLIGHT / 2 : 0, z0, z1, inner * 2 - (k ? FLIGHT : 0), top, 1155 + k, 2));
    const rise = STEPS[0][2], run = STEPS[0][1] - 0.9 - STEPS[STEPS.length - 1][0];
    flight(shop, wood, at(inner - FLIGHT, rise, STEPS[0][1] - 0.9, -90 * DEG), run, WALL.top - rise, FLIGHT, BLOCKS.cream);
    shop.put(wood, eased(FLIGHT, rise + 0.8, STEPS[0][0] - STEPS[STEPS.length - 1][0]), at(inner - FLIGHT / 2, -0.8, (STEPS[0][0] + STEPS[STEPS.length - 1][0]) / 2), { tint: SAND });
    // what the builder left on the stair
    for (const [x, k, high, foot, head, colour] of [[-3.5, 1, 2.3, 1, 0.03, BLOCKS.red], [-3.3, 2, 1.8, 0.85, 0.85, BLOCKS.white], [1.2, 2, 1.3, 0.95, 0.95, BLOCKS.blue]] as const) shop.put(satin, turn(new Profile([[0, foot], [high, head], [high + 0.05, Math.max(0.01, head - 0.06)]]), 22, 1), at(x, STEPS[k][2] - 0.05, (STEPS[k][0] + STEPS[k][1]) / 2 - 0.4), { tint: colour });
    rampart(shop, wood, [0, SLOT + 2.5], [0, WALL.z1], w, foot, WALL.top, 1160);
    colonnade(shop, wood, satin);
    // towers at either end of what is fought over, and a watchtower wherever it turns beyond
    for (const s of [-1, 1]) {
      const top = blockTower(shop, wood, at(s * 4.8, WALL.top - 0.1, 22.2), 5, 8, 1165 + s, { roof: 5, tint: s < 0 ? BLOCKS.red : BLOCKS.blue, paint: block, trim: BLOCKS.white });
      pennant(shop, wood, at(s * 4.8, WALL.top - 0.1 + top, 22.2, Math.PI), 2.4, 2.2, BLOCKS.honey);
    }
    ON.slice(1).forEach((b, k) => {
      const a = ON[k];
      rampart(shop, wood, a, b, 6.4, foot, 5.4, 1170 + k * 9);
      if (k < ON.length - 2) blockTower(shop, wood, at(b[0], foot, b[1], (0.4 + k) * 0.5), 7, 8.4 - foot, 1180 + k, { roof: k % 2 ? 4.4 : 0, tint: k % 2 ? BLOCKS.sage : BLOCKS.white, paint: block, trim: BLOCKS.cream });
    });
    LEFT.forEach(([z0, z1, wide, top], k) => blockWall(shop, wood, at(0, foot, (z0 + z1) / 2, Math.PI), wide, top - foot, z1 - z0 - 0.05, 1190 + k, { course: 2.1, long: 3.6, paint: block }));
    for (const [x, z, y, a] of [[9.6, -34, 0, 0.4], [-9, -38, 0.1, 1.2], [6.4, -45, 0, 2.2], [-6.8, -45.5, -0.2, 0.2], [12.4, -40, -0.2, 0.9]]) shop.put(wood, eased(3.6, 2, 2, 0.12), at(x, SEA - 0.5 + y, z, a, 1, 1, 1, 0.12 * Math.sin(a * 9), 0.1 * Math.cos(a * 7)), { tint: block(Math.round(x * 7 + 200)) });

    // ---- the sea, and the mountains the wall goes to
    sunken(BENCH, () => seaAndTable(shop, house, wood, inland, SEA, {
      sky: [[0.96, 0.96, 0.91], [0.8, 0.91, 0.94], [0.6, 0.8, 0.92], [0.42, 0.68, 0.87], [0.29, 0.56, 0.8]], cloud: [1, 1, 0.98], clouds: 6,
      hills: [{ up: 2, rough: 15, colour: [0.7, 0.8, 0.89], steep: true }, { up: -2, rough: 10, colour: [0.58, 0.69, 0.78], steep: true }, { up: -5.6, rough: 5, colour: [0.86, 0.76, 0.58] }],
      sea: [{ up: -8.4, colour: [0.46, 0.77, 0.82] }, { up: -10, colour: [0.28, 0.62, 0.74] }, { up: -11.6, colour: [0.16, 0.47, 0.62] }],
    }));
    seaRose(shop, -30, -38, 7, SEA);
    ISLES.forEach((i, k) => isle(shop, wood, satin, i, SEA, pale(k * 5 + 2), 1195 + k));
    fleet(shop, wood, satin, SEA, [[-58, 26, 0.2, 9, 0.5, stain(0.99, 0.96, 0.88)], [32, -44, 0.2, 9, 2.8, stain(0.98, 0.86, 0.56)], [66, 24, 0.2, 8, 2.1, stain(0.62, 0.74, 0.86)]]);
    finishSet(shop, house);
    return undo;
  },
};
export default design;
