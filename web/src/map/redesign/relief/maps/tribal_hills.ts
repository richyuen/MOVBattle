// Tribal Hills as the campaign's map would have it: a green country laid out on a round table, its turf a thick board that swells into low hills and lies on
// a board of sand, both in a sea of blue boards with a brass compass let into it. The camp of the hill tribes stands on it: tents on the knolls, totem
// poles, palisades of stakes with burnt points, drums of straw, groves of balls and tiered firs.
// Layout (kept): the colliders come from TribalSandboxMapBuilder in map/mapBuilder.ts, the same list the Turned wood set dresses (wood/maps/tribal_hills.ts);
// the placement zones are x +-54, z +-48, all of it land here. Only the ground's height is this look's own (relief/land/tribal_hills.ts).
import { Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { floorBeingLaid } from "../../../../render/floor";
import { tube } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { BARK, BURNT, ballTree, boardRock, cutBoard, firTree, peak, stoneRing } from "../scenery";
import { noise } from "../lay";
import { GRAIN, SPAN, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { GRID, LEVEL, inland, land } from "../land/tribal_hills";
import { ReliefShop, Sheet, between, stain } from "../veneer";

const HILLS: Pt[] = [[-40, 30], [40, -30], [-35, -25], [35, 25]];
const BOULDERS: Pt[] = [[-15, 15], [18, -12], [-25, -8], [28, 10], [0, 20], [5, -18], [-45, 5], [45, -5], [-45, 31], [45, -31], [-43, -34], [43, 34]];
const BALES: Pt[] = [[24, -27], [26.6, -25.6], [-25, 27.5], [-27.6, 26], [38, -14], [-38, 14]];
const STUMPS: Pt[] = [[-33, 9], [33, -9], [-9, -30], [9, 31]];
const FIELD_TREES: Pt[] = [[-30, 18], [30, -18], [-20, -30], [20, 30]];
const WALL_R = 0.62;
/** How high the crown of a tree on the field hangs, m: a man walks under it (as low as those along the shore, they hid all who stood in the wood) */
const CROWN = 2.05;

/** The lamp stands low behind the field's left end, as on the campaign's map: every shade falls to the lower right, and the hills show their sides */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.9, 0.74), lampPower: 1.32, fill: rgb(0.86, 0.95, 1.12), fillPower: 0.66, sun: { up: 35, turn: 90 } };

const SAND = { stain: stain(0.93, 0.82, 0.55), cut: cut(-0.35, 1.15, [0, 0], 70) }, ROCK = { stain: stain(0.7, 0.6, 0.5), cut: cut(1.4, 1.05, [3, 58]) };

/** What grows where: round each place, blossom, amber woods or plain green */
const GROVES: Array<{ at: Pt; wide: number; kind: "pink" | "amber" | "green" }> = [
  { at: [-2, 0], wide: 38, kind: "green" }, { at: [-43, 33], wide: 17, kind: "pink" }, { at: [44, 30], wide: 18, kind: "amber" }, { at: [45, -31], wide: 16, kind: "green" }, { at: [-42, -33], wide: 17, kind: "amber" },
];

// ---- the camp ------------------------------------------------------------------------------------------------------------------

const CREAM = stain(0.97, 0.9, 0.72), CLAY = stain(0.84, 0.45, 0.25), TEAL = stain(0.2, 0.58, 0.54), OCHRE = stain(0.94, 0.7, 0.26), STRAW = stain(0.95, 0.8, 0.38), STAKE = stain(0.84, 0.64, 0.42);
const LIME = stain(0.68, 0.81, 0.36), GRASS = stain(0.42, 0.66, 0.29), PINE = stain(0.17, 0.46, 0.3), PINK = stain(0.98, 0.72, 0.77), AMBER = stain(0.95, 0.68, 0.16);

/** A tent of hides on crossed poles, bands painted round it, its door toward the middle of the field */
function tent(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, h: number): void {
  const yaw = Math.atan2(-x, -z), wide = (t: number) => r * (1 - 0.97 * t), dx = Math.sin(yaw), dz = Math.cos(yaw);
  shop.put(wood, turn(new Profile([[0, r], [h * 0.03, wide(0.03)], [h, r * 0.03]]), 22, 1), at(x, y, z, yaw), { tint: CREAM });
  for (const [a, b, tint] of [[0.1, 0.19, CLAY], [0.33, 0.39, TEAL], [0.52, 0.57, OCHRE]] as const) shop.put(wood, turn(new Profile([[h * a, wide(a) + 0.05], [h * b, wide(b) + 0.05]]), 22, 1), at(x, y, z, yaw), { tint });
  for (let k = 0; k < 4; k++) {
    const a = yaw + 0.5 + (k / 4) * Math.PI * 2;
    shop.put(wood, tube([new Vector3(x + Math.sin(a) * r * 0.22, y + h * 0.76, z + Math.cos(a) * r * 0.22), new Vector3(x - Math.sin(a) * r * 0.2, y + h * 1.17, z - Math.cos(a) * r * 0.2)], () => 0.07, 6), undefined, { tint: BARK });
  }
  shop.put(wood, cutBoard([[-r * 0.3, 0], [r * 0.3, 0], [0, h * 0.36]], 0.08), at(x + dx * r * 0.93, y + 0.02, z + dz * r * 0.93, yaw, 1, 1, 1, -Math.atan2(r, h)), { tint: BURNT });
}

/** A totem pole of turned drums, a bird with its wings out on top */
function totem(shop: ReliefShop, wood: Paint, x: number, foot: number, z: number, r: number): void {
  const yaw = Math.atan2(-x, -z), dx = Math.sin(yaw), dz = Math.cos(yaw);
  let y = foot;
  for (const [tint, h] of [[TEAL, 1.3], [OCHRE, 1.1], [CLAY, 1.2], [CREAM, 1]] as const) {
    shop.put(wood, turn(new Profile([[0, r * 0.86], [h * 0.12, r], [h * 0.86, r], [h, r * 0.86]]), 18, 1), at(x, y, z, yaw), { tint });
    for (const side of [-1, 1]) shop.put(wood, ballGeo(r * 0.17, 8), at(x + dx * r * 0.93 + dz * side * r * 0.38, y + h * 0.6, z + dz * r * 0.93 - dx * side * r * 0.38), { tint: BURNT });
    y += h;
  }
  for (const side of [-1, 1]) shop.put(wood, cutBoard([[0, 0], [1.7, 0.5], [2.3, 1.35], [1.5, 1.02], [0.9, 1.12], [0, 0.62]].map(([a, b]): Pt => [a * side, b]), 0.16), at(x + dz * side * r * 0.8, y - 0.95, z - dx * side * r * 0.8, yaw), { tint: CLAY });
  shop.put(wood, turn(new Profile([[0, r * 0.95], [0.25, r * 0.8], [0.62, 0]]), 16, 1), at(x, y, z), { tint: TEAL });
  shop.put(wood, turn(new Profile([[0, r * 0.26], [r * 1.1, 0]]), 10, 1), at(x + dx * r * 0.8, y - 0.4, z + dz * r * 0.8, yaw, 1, 1, 1, 100 * DEG), { tint: OCHRE });
}

const near = (o: Obstacle, list: Pt[]): boolean => list.some(([x, z]) => Math.hypot(o.center.x - x, o.center.z - z) < 0.3);

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "threl"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and carved things show their grain; turned balls and firs are rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4);
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the sand: one board on the sea's, its coast burnt by the saw, and the rock's along the back shore
    const coast = lie.sand, stones = lie.rock.over(0), sheet = new Sheet(scene, "threl_landSheet", SPAN.land, 2048), print = landGrain();
    sheet.grain(coast, print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(stones, print, ROCK.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.burn(stones, 0.24);
    sheet.burn(coast, 0.36);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    levelBoards(shop, ground, wood, coast, LEVEL.sand, LEVEL.sea - 0.4, SAND);
    levelBoards(shop, ground, wood, stones, LEVEL.rock, LEVEL.sand - 0.1, ROCK);

    // ---- the turf: a thick board lying on the sand, its bare edge showing round the lawn, which is that of the Turned wood sets, blades and all
    const lawn = shop.paint("lawn", rgb(0.5, 0.71, 0.3), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), hills = (x: number, z: number) => lie.hills.read(x, z), top: Geo = lie.turf.surface(0.3, hills);
    // the crests a little sunnier and the hollows a little deeper than the lamp alone makes them
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, top.p[q] / 3.6)); top.c.push(0.9 + 0.26 * t, 0.94 + 0.14 * t, 1 - 0.12 * t, 1); }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.sand - 0.1);

    // ---- the sea, the table and the panel behind, and what sails there
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.86, 0.94, 0.93], [0.7, 0.88, 0.93], [0.54, 0.8, 0.91], [0.41, 0.7, 0.87], [0.31, 0.6, 0.82]], cloud: [1, 0.98, 0.94], clouds: 8,
      hills: [{ up: 6, rough: 7, colour: [0.6, 0.76, 0.82], steep: true }, { up: 5.4, rough: 5.2, colour: [0.52, 0.74, 0.66] }, { up: 2.4, rough: 6, colour: [0.6, 0.76, 0.42], trees: true }],
      sea: [{ up: 2.6, colour: [0.5, 0.8, 0.84] }, { up: 0.9, colour: [0.3, 0.66, 0.76] }, { up: -1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, 81, 38, 8.5, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-84, 8, 0.2, 9, 0.5, stain(0.99, 0.96, 0.88)], [78, 4, 0.2, 8, 2.5, stain(0.9, 0.5, 0.26)], [40, -78, 0.4, 9, 2.9, stain(0.99, 0.96, 0.88)]]);

    // ---- a thing on every collider, standing on the ground as it lies there: on its lowest under a wide foot
    const { low: foot, floor } = footing(shop, wood, height);
    /** A tent stands on a round floor of boards laid level into the slope */
    const camp = (x: number, z: number, r: number, h: number, seed: number) => tent(shop, wood, x, floor(x, z, r, seed), z, r, h);
    const ring: Obstacle[] = [], walls: Obstacle[] = [];
    let n = 0;
    for (const o of layout.obstacles) {
      n++;
      const { x, z } = o.center;
      if (Math.abs(x) > 57 || Math.abs(z) > 51) continue; // the far ridges stand off the set
      const r = o.type === "cylinder" ? o.radius : Math.max(o.halfX, o.halfZ);
      if (near(o, HILLS)) camp(x, z, r * 0.92, r * 2.7, n);
      else if (near(o, BOULDERS)) boardRock(shop, wood, x, foot(x, z, r), z, r + 0.15, r * 1.25, stain(0.6, 0.52, 0.45), stain(0.84, 0.78, 0.69), n);
      else if (near(o, BALES)) {
        const y = foot(x, z, r);
        shop.put(wood, turn(new Profile([[0, r * 0.94], [0.08, r], [1.22, r], [1.34, r * 0.9]]), 22, 1), at(x, y, z, hash(n, 1) * 6), { tint: STRAW });
        for (const up of [0.34, 0.92]) shop.put(wood, turn(new Profile([[up, r + 0.035], [up + 0.1, r + 0.035]]), 22, 1), at(x, y, z), { tint: CLAY });
      }
      else if (near(o, STUMPS) && Math.abs(r - WALL_R) > 0.01) totem(shop, wood, x, foot(x, z, r), z, r);
      else if (Math.abs(r - WALL_R) < 0.005) walls.push(o);
      else if (near(o, FIELD_TREES)) ballTree(shop, satin, x, height(x, z), z, 2.1 + hash(n, 3) * 0.4, 1.6, x * z > 0 ? PINK : LIME, n);
      else ring.push(o);
    }
    walls.forEach((o, j) => {
      const { x, z } = o.center, h = 1.9 + hash(j, 31) * 0.8, y = foot(x, z, 0.5), m = at(x, y, z, hash(j, 32) * 6, 1, 1, 1, (hash(j, 33) - 0.5) * 0.08, (hash(j, 34) - 0.5) * 0.08);
      shop.put(wood, turn(new Profile([[0, 0.5], [h - 0.75, 0.46]]), 12, 1), m, { tint: between(STAKE, stain(0.68, 0.44, 0.26), hash(j, 35) * 0.7) });
      shop.put(wood, turn(new Profile([[h - 0.75, 0.46], [h, 0]]), 12, 1), m, { tint: BURNT });
      for (const p of walls.slice(j + 1)) {
        const { x: a, z: b } = p.center;
        if (Math.hypot(a - x, b - z) < 1.5) for (const up of [0.62, 1.12]) shop.put(wood, tube([new Vector3(x, y + up, z), new Vector3(a, foot(a, b, 0.5) + up, b)], () => 0.09, 6), undefined, { tint: CREAM });
      }
    });

    // ---- the groves: what grows in each country grows there on the campaign's map
    const grow = (x: number, z: number, seed: number, low: boolean, walked: boolean) => {
      const a = hash(seed, 41), b = noise(x * 0.09, z * 0.09, 33), c = hash(seed, 43), y = height(x, z), far = (g: (typeof GROVES)[number]) => Math.hypot(x - g.at[0], z - g.at[1]) - g.wide;
      const { kind } = GROVES.reduce((best, g) => (far(g) < far(best) ? g : best)), green = between(GRASS, LIME, c);
      if (z > 47 ? b < 0.62 : b < (kind === "pink" ? 0.3 : 0.44)) {
        const h = (4.4 + a * 2.6) * (low ? 0.62 : 1);
        firTree(shop, satin, x, y, z, h, between(PINE, stain(0.24, 0.55, 0.36), c), seed, walked ? CROWN + 0.3 * c - h * 0.13 : 0);
        return;
      }
      const tint = kind === "pink" ? (c < 0.58 ? between(PINK, stain(0.97, 0.6, 0.68), a) : GRASS) : kind === "amber" ? (c < 0.4 ? AMBER : green) : green;
      ballTree(shop, satin, x, y, z, (1.35 + a * 0.75 + (hash(seed, 44) > 0.88 ? 0.7 : 0)) * (low ? 0.8 : 1), walked ? CROWN + hash(seed, 45) * 0.3 : 0.45 + hash(seed, 45) * 0.6, tint, seed);
    };
    ring.forEach((o, t) => grow(o.center.x, o.center.z, 900 + t, o.center.z < -34, true));
    // and on along the shore, where no one walks: more of the same, a ring of old stones, a village of tents, the high peaks
    const kept: Array<[number, number, number]> = [[-31, 58, 7.5], [27, 57.5, 8], [3, 60, 9]];
    for (let j = -20; j <= 20; j++) for (let i = -21; i <= 21; i++) {
      const s = 5000 + j * 50 + i, x = i * 4.3 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.3 + (hash(s, 2) - 0.5) * 2.6;
      if ((Math.abs(x) < 56 && Math.abs(z) < 50) || noise(x * 0.075, z * 0.075, 35) < 0.42 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      // (not on a board's edge)
      if (lie.shore.read(x, z) < 1.8 || Math.abs(lie.turf.read(x, z)) < 0.9 || Math.abs(lie.rock.read(x, z)) < 0.9) continue;
      grow(x, z, s, z < -34, false);
    }
    stoneRing(shop, wood, -31, foot(-31, 58, 6), 58, 4.6, 3.4, 250 * DEG, 71);
    for (const [x, z, r] of [[23.4, 55.4, 1.9], [28.6, 59.4, 2.2], [32, 54.6, 1.8]] as const) camp(x, z, r, r * 2.8, 80 + r * 10);
    const grey = stain(0.62, 0.57, 0.52);
    peak(shop, wood, 0.5, foot(0.5, 60, 4), 60, 6, 9.5, grey, 1);
    peak(shop, wood, 7.6, foot(7.6, 58.4, 3), 58.4, 4.4, 6.6, stain(0.66, 0.6, 0.54), 2);
    peak(shop, wood, 7, foot(7, 81, 3), 81, 5, 8.4, grey, 3);

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/tribal_hills";
