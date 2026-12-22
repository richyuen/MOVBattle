// The Wild West as the campaign's map would have it: a country of orange timber on a shore of sand, dunes at either end of its one street. The town is built
// of boards: false fronts with their signs sawn out, a white chapel, a water tower and a wind pump; round it stand mesas, arches and hoodoos of level
// beds, saguaros in bloom and a corral.
// Layout (kept): the colliders come from map/tabs/wild_west.ts, the same list the Turned wood set dresses (wood/maps/wild_west.ts). Only the ground's height
// is this look's own (relief/land/wild_west.ts).
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { floorBeingLaid } from "../../../../render/floor";
import { tube } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, hash, housePaints, rgb, room, turn, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { BROWN, CREAM, HONEY, along, by, cask, door, lettering, pane, pitched, planks, ribbed, slab, standing, strata, strut, tone, trestle, well } from "../joinery";
import { noise } from "../lay";
import { BURNT, sawnRound } from "../scenery";
import { GRAIN, SPAN, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { GRID, LEVEL, inland, land } from "../land/wild_west";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** As on Tribal Hills the lamp stands low behind the field's left end; a warmer one */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.88, 0.68), lampPower: 1.36, fill: rgb(0.88, 0.94, 1.1), fillPower: 0.62, sun: { up: 33, turn: 90 } };
const SAND = { stain: stain(0.95, 0.84, 0.58), cut: cut(-0.35, 1.15, [0, 0], 70) }, DESERT = { stain: stain(0.98, 0.76, 0.49), cut: cut(1.2, 1.3, [0, 0], 90) };

// ---- rock ------------------------------------------------------------------------------------------------------------------

const RUST = stain(0.8, 0.37, 0.17), AMBER = stain(0.93, 0.55, 0.27), PALE = stain(0.98, 0.77, 0.5);
/** A bed's colour: rust and amber turn about, and now and then a pale seam */
const seam = (seed: number) => (_t: number, k: number): Color3 => (hash(seed + k, 5) > 0.8 ? PALE : between(RUST, AMBER, hash(seed + k, 6)));

/** A flat-topped hill in three storeys, `r` m across the half */
function mesa(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  const round = sawnRound(0, 0, 1, 0.2, seed, 30), run: Pt[] = [[0, 1], [0.38, 0.95], [0.39, 0.77], [0.7, 0.72], [0.71, 0.5], [1, 0.46]];
  strata(shop, wood, at(x, y, z), h, 0.8, seed, (t, k) => {
    const q = along(run, t) * r, dx = (hash(seed + k, 8) - 0.5) * 0.2 - t * r * 0.08, dz = (hash(seed + k, 9) - 0.5) * 0.2;
    return [round.map(([a, b], j): Pt => { const w = q * (1 + 0.05 * (hash(j, seed + k) - 0.5)); return [a * w + dx, b * w + dz]; })];
  }, seam(seed));
}

/** A pillar worn thin in the middle, a harder bed left on it as a cap */
function hoodoo(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  const round = sawnRound(0, 0, 1, 0.24, seed, 18), waist = 0.46 + 0.12 * hash(seed, 1), run: Pt[] = [[0, 1], [0.12, 0.88], [0.42, waist + 0.1], [0.7, waist], [0.78, waist + 0.06], [0.8, 0.86], [0.93, 0.78], [1, 0.5]], lean = (hash(seed, 2) - 0.5) * 0.5;
  strata(shop, wood, at(x, y, z), h, 0.62, seed, (t, k) => {
    const q = along(run, t) * r, dx = lean * t + (hash(seed + k, 8) - 0.5) * 0.12 * r, dz = (hash(seed + k, 9) - 0.5) * 0.12 * r;
    return [round.map(([a, b]): Pt => [a * q + dx, b * q + dz])];
  }, (t, k) => (t > 0.8 ? tone(RUST, seed + k) : seam(seed)(t, k)));
}

/** An arch of the same beds between two piers `half` m either side of its middle, `h` m high at its crown */
function arch(shop: ReliefShop, wood: Paint, m: Matrix, half: number, h: number, seed: number): void {
  const hole = half - 1.35, spring = 0.2, crown = 0.77, outer = half + 1.9;
  strata(shop, wood, m, h, 0.72, seed, (t, k) => {
    const open = t < spring ? hole : hole * Math.sqrt(Math.max(0, 1 - ((t - spring) / (crown - spring)) ** 2)), out = outer * (1 - 0.1 * t - 3 * Math.max(0, t - 0.86) ** 1.2) - 0.35 * hash(seed + k, 3), deep = 1.85 * (1 - 0.24 * t);
    if (open < 0.3) return [slab((hash(seed + k, 4) - 0.5) * 0.4, 0, out, deep, 0.07, seed + k, 34)];
    return [-1, 1].map((s) => slab((s * (open + out)) / 2, (hash(seed + k, 6 + s) - 0.5) * 0.2, (out - open) / 2, deep, 0.1, seed + k * 2 + s, 18));
  }, seam(seed));
}

// ---- what grows --------------------------------------------------------------------------------------------------------------

const CACTUS = stain(0.25, 0.5, 0.2), CACTUS_PALE = stain(0.4, 0.66, 0.3), BLOOM = [stain(0.99, 0.75, 0.62), stain(0.99, 0.9, 0.6), stain(0.95, 0.56, 0.66)];

/** A saguaro, its arms crooked up, ribbed all the way; some in bloom */
function saguaro(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, seed: number): void {
  const r = 0.27 + 0.045 * h * (0.8 + 0.4 * hash(seed, 1)), green = between(CACTUS, CACTUS_PALE, hash(seed, 2)), yaw = hash(seed, 3) * Math.PI * 2, m = at(x, y, z, yaw, 1, 1, 1, (hash(seed, 4) - 0.5) * 0.08, (hash(seed, 5) - 0.5) * 0.08), seg = 14;
  shop.put(satin, ribbed(turn(new Profile([[-0.12, r * 0.84], [h * 0.3, r], [h - r * 1.1, r * 0.96], [h, 0]]), seg, 2), seg), m, { tint: green });
  const tips: Vector3[] = [new Vector3(0, h, 0)], arms = h < 2.6 ? 1 : 2 + (hash(seed, 6) > 0.72 ? 1 : 0);
  for (let k = 0; k < arms; k++) {
    const a = k * 2.6 + hash(seed + k, 7) * 0.7, from = h * (0.3 + 0.17 * k + 0.1 * hash(seed + k, 8)), out = r + 0.48 + 0.24 * hash(seed + k, 9), up = Math.min(h - from - 0.2, h * (0.24 + 0.16 * hash(seed + k, 10))), q = r * 0.68, c = Math.cos(a), s = Math.sin(a);
    const path = [[r * 0.4, 0], [out * 0.72, 0.02], [out * 0.96, 0.14], [out, 0.42], [out, up - q * 0.7], [out, up - q * 0.22], [out, up]].map(([o, v]) => new Vector3(c * o, from + v, s * o));
    shop.put(satin, ribbed(tube(path, (t) => q * (t > 0.9 ? 0.28 : t > 0.8 ? 0.8 : 1), 10), 10), m, { tint: green });
    tips.push(path[path.length - 1]);
  }
  if (hash(seed, 11) < 0.42) for (const v of tips) shop.put(satin, ballGeo(0.17, 7), at(v.x, v.y, v.z).multiply(m), { tint: BLOOM[Math.floor(hash(seed, 12) * 3)] });
}

/** A barrel cactus with a crown of flowers */
function barrelCactus(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, seed: number): void {
  const m = at(x, y, z, hash(seed, 1) * 6);
  shop.put(satin, ribbed(turn(new Profile([[-0.1, r * 0.74], [r * 0.6, r], [r * 1.22, r * 0.62], [r * 1.36, 0]]), 18, 2), 18, 0.36), m, { tint: between(CACTUS, CACTUS_PALE, 0.3 + 0.7 * hash(seed, 2)) });
  for (let k = 0; k < 4; k++) shop.put(satin, ballGeo(r * 0.19, 6), at(k ? Math.cos(k * 2.1) * r * 0.3 : 0, r * (k ? 1.3 : 1.4), k ? Math.sin(k * 2.1) * r * 0.3 : 0).multiply(m), { tint: BLOOM[Math.floor(hash(seed, 3) * 3)] });
}

// ---- the town ----------------------------------------------------------------------------------------------------------------

const TEAL = stain(0.33, 0.65, 0.63), OCHRE = stain(0.94, 0.74, 0.33), MAUVE = stain(0.77, 0.64, 0.78), BARE = stain(0.88, 0.65, 0.42), SAGE = stain(0.63, 0.73, 0.46), CLAY = stain(0.84, 0.5, 0.31);
/** The street, from the near left to the far right: what each front is stained, what trims it and what its sign says */
const FRONTS: Array<[Color3, Color3, string]> = [
  [TEAL, OCHRE, "STABLE"], [OCHRE, TEAL, "FEED"], [SAGE, CLAY, "SMITH"], [BARE, TEAL, "GOLD"], [MAUVE, OCHRE, "BARBER"],
  [TEAL, CLAY, "BANK"], [OCHRE, MAUVE, "SALOON"], [SAGE, OCHRE, "STORE"], [BARE, TEAL, "POST"], [MAUVE, SAGE, "HOTEL"],
];

/** A shop: a planked house under a roof of boards, a false front standing over it, a porch before it */
function shopfront(shop: ReliefShop, wood: Paint, glass: Paint, o: Obstacle & { type: "box" }, y: number, k: number): void {
  const [paint, trim, word] = FRONTS[k % FRONTS.length], m = at(o.center.x, y, o.center.z, o.center.z < 0 ? 0 : Math.PI);
  const w = o.halfX * 2 - 0.2, deep = 2.4, front = o.halfZ - deep, back = -o.halfZ, d = front - back, h = 6.2 + hash(k, 2) * 0.9, rise = 1.9, tall = h + 2.6 + hash(k, 4) * 0.7, hw = w / 2;
  planks(shop, wood, at(0, 0, (front + back) / 2).multiply(m), w - 0.3, h, d - 0.2, paint, k);
  pitched(shop, wood, at(0, h, (front + back) / 2 - 0.1).multiply(m), w - 0.3, d - 0.5, rise, 0.35, between(BROWN, k % 2 ? trim : HONEY, 0.45), k);
  // (its back is seen from the field's near side: a gable, a door, two windows)
  const rear = at(0, 0, 0, Math.PI).multiply(m);
  standing(shop, wood, [[-hw + 0.15, 0], [hw - 0.15, 0], [0, rise]], 0.2, tone(paint, k + 40), by(rear, 0, h, -back + 0.02));
  door(shop, wood, rear, 0, 0, -back, 1.3, 2.4, BROWN, CREAM);
  for (const u of [-w * 0.3, w * 0.3]) pane(shop, wood, glass, rear, u, h - 3, -back, 1.2, 1.5, CREAM);
  // the false front, its top stepped, bowed or peaked
  const bow = Array.from({ length: 13 }, (_, j): Pt => [Math.cos((j / 12) * Math.PI) * hw * 0.58, tall + Math.sin((j / 12) * Math.PI) * hw * 0.4]);
  const top: Pt[] = [[[hw, tall], [hw * 0.5, tall], [hw * 0.5, tall + 1.15], [-hw * 0.5, tall + 1.15], [-hw * 0.5, tall], [-hw, tall]], [[hw, tall], ...bow, [-hw, tall]], [[hw, tall - 0.4], [hw * 0.8, tall - 0.4], [0, tall + 1.3], [-hw * 0.8, tall - 0.4], [-hw, tall - 0.4]]][k % 3] as Pt[];
  standing(shop, wood, [[-hw, 0], [hw, 0], ...top], 0.42, paint, by(m, 0, 0, front + 0.3), { scorch: 0.13, back: true });
  for (const s of [-1, 1]) shop.put(wood, box(0.38, tall - (k % 3 === 2 ? 0.5 : 0.1), 0.2), by(m, s * (hw - 0.3), 0, front + 0.36), { tint: trim });
  // the cornice, on its brackets
  shop.put(wood, box(w + 0.5, 0.26, 0.75), by(m, 0, h - 0.05, front + 0.5), { tint: trim });
  for (let j = 0; j < 6; j++) shop.put(wood, box(0.2, 0.42, 0.5), by(m, (j / 5 - 0.5) * (w - 0.7), h - 0.45, front + 0.5), { tint: CREAM });
  // its sign over the porch's roof, letters and all
  const size = Math.min(1.02, (w - 1.9) / (word.length * 0.78));
  standing(shop, wood, [[-w * 0.41, 0], [w * 0.41, 0], [w * 0.41, 1.6], [-w * 0.41, 1.6]], 0.16, between(BURNT, trim, 0.32), by(m, 0, h + 0.62, front + 0.5));
  lettering(shop, wood, by(m, 0, h + 1.42, front + 0.53), word, size, CREAM);
  for (const u of [-w * 0.29, 0, w * 0.29]) pane(shop, wood, glass, m, u, h - 2.15, front + 0.36, 1.1, 1.4, CREAM);
  for (const u of [-w * 0.32, w * 0.32]) pane(shop, wood, glass, m, u, 0.95, front + 0.36, 1.35, 1.5, CREAM);
  door(shop, wood, m, 0, 0.2, front + 0.34, 1.5, 2.4, between(BROWN, trim, 0.5), CREAM);
  // the porch: a deck of boards, four posts, a roof that falls toward the street
  for (let j = 0; j < 4; j++) shop.put(wood, box(w - 0.1, 0.24, deep / 4 - 0.05), by(m, 0, 0, front + 0.35 + ((j + 0.5) * (deep - 0.4)) / 4), { tint: tone(HONEY, k * 5 + j, 0.3) });
  const post = turn(new Profile([[0, 0.2], [0.25, 0.15], [2.7, 0.13], [2.95, 0.2], [3.05, 0.2]]), 9, 1);
  for (let j = 0; j < 4; j++) shop.put(wood, post, by(m, (j / 3 - 0.5) * (w - 0.7), 0.22, o.halfZ - 0.34), { tint: CREAM });
  const eave = 9;
  for (let j = 0; j < eave; j++) shop.put(wood, box(w / eave - 0.04, 0.12, deep + 0.35), by(m, ((j + 0.5) / eave - 0.5) * w, 3.35, front + 0.3 + deep / 2, 0, 0.13), { tint: tone(j % 2 ? CREAM : trim, k * 9 + j, 0.14) });
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { const a = s * (0.5 - 0.22 * j) * (w - 0.7), b = s * (0.5 - 0.22 * (j + 1)) * (w - 0.7); strut(shop, wood, m, [a, 0.95, o.halfZ - 0.34], [b, 0.95, o.halfZ - 0.34], 0.1, CREAM); }
  if (k % 2) cask(shop, wood, by(m, w * 0.36, 0.22, front + 1.05), 0.42, 0.95, HONEY);
}

/** The chapel, white, its tower before it */
function chapel(shop: ReliefShop, wood: Paint, glass: Paint, o: Obstacle & { type: "box" }, y: number): void {
  const m = at(o.center.x, y, o.center.z, Math.PI), white = stain(0.96, 0.93, 0.86), slate = stain(0.34, 0.5, 0.5), w = o.halfX * 2 - 0.5, h = 5, tower = 3.1, front = o.halfZ - tower + 0.1, back = -o.halfZ + 0.3, d = front - back, mid = (front + back) / 2;
  planks(shop, wood, at(0, 0, mid).multiply(m), w, h, d, white, 71, 0.7);
  pitched(shop, wood, at(0, h, mid).multiply(m), w, d, 4.2, 0.4, slate, 72, 7);
  for (const [f, z] of [[m, front], [at(0, 0, 0, Math.PI).multiply(m), -back]] as const) standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, 4.2]], 0.24, white, by(f, 0, h, z + 0.02));
  planks(shop, wood, at(0, 0, front + tower / 2 - 0.1).multiply(m), tower, 9.6, tower - 0.2, white, 73, 0.7);
  const face = o.halfZ - 0.15;
  shop.put(wood, box(tower + 0.7, 0.3, tower + 0.5), by(m, 0, 9.6, front + tower / 2 - 0.1), { tint: slate });
  shop.put(wood, turn(new Profile([[0, 2.35], [0.5, 1.75], [5.6, 0]]), 4, 1), at(0, 9.9, front + tower / 2 - 0.1, 45 * DEG).multiply(m), { tint: slate });
  strut(shop, wood, m, [0, 15, front + 1.45], [0, 17, front + 1.45], 0.2, HONEY);
  strut(shop, wood, m, [-0.6, 16.3, front + 1.45], [0.6, 16.3, front + 1.45], 0.2, HONEY);
  // a bell in its opening, a round window, an arched door
  shop.put(wood, box(1.7, 1.9, 0.12), by(m, 0, 7.3, face), { tint: BURNT });
  shop.put(wood, turn(new Profile([[0, 0.55], [0.18, 0.44], [0.75, 0.32], [1, 0]]), 12, 2), by(m, 0, 7.65, face + 0.05), { tint: stain(0.95, 0.72, 0.3) });
  const disc = (r: number, out: number, tint: Color3, p = wood) => shop.put(p, turn(new Profile([[0, r], [0.12, r]]), 22, 1), by(m, 0, 5.6, face + out, 0, 90 * DEG), { tint });
  disc(0.95, 0, HONEY); disc(0.74, 0.05, stain(0.3, 0.52, 0.6), glass);
  for (const a of [0, 60, 120]) strut(shop, wood, m, [Math.cos(a * DEG) * 0.74, 5.6 + Math.sin(a * DEG) * 0.74, face + 0.2], [-Math.cos(a * DEG) * 0.74, 5.6 - Math.sin(a * DEG) * 0.74, face + 0.2], 0.1, HONEY);
  standing(shop, wood, [[-0.85, 0], [0.85, 0], [0.85, 2.3], [0.6, 2.9], [0, 3.2], [-0.6, 2.9], [-0.85, 2.3]], 0.16, BROWN, by(m, 0, 0, face + 0.16));
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) pane(shop, wood, glass, at(0, 0, 0, s * 90 * DEG).multiply(m), s * (mid + (j - 1) * 2.5), 1.7, w / 2, 0.9, 2, HONEY);
}

/** A tank of staves on four legs, a cone for its lid */
function waterTower(shop: ReliefShop, wood: Paint, x: number, y: number, z: number): void {
  const m = at(x, y, z, 0.5);
  trestle(shop, wood, m, 1.45, 1.05, 5.2, 0.26, BROWN);
  shop.put(wood, turn(new Profile([[5.2, 1.95], [5.42, 1.95]]), 22, 1), m, { tint: HONEY });
  cask(shop, wood, at(0, 5.42, 0).multiply(m), 1.72, 3, stain(0.8, 0.5, 0.28), BURNT);
  shop.put(wood, ribbed(turn(new Profile([[8.42, 2], [8.6, 1.9], [9.9, 0]]), 20, 2), 20, 0.2), m, { tint: TEAL });
  strut(shop, wood, m, [1.25, 5.5, 1.25], [2.05, 4.2, 2.05], 0.3, HONEY);
}

/** A pump turned by the wind, its wheel of blades toward the field */
function windPump(shop: ReliefShop, wood: Paint, x: number, y: number, z: number): void {
  const m = at(x, y, z, Math.atan2(-x, -z)), hub = 9.4;
  trestle(shop, wood, m, 1.35, 0.3, 9, 0.24, BROWN);
  for (let k = 0; k < 12; k++) shop.put(wood, box(0.62, 1.55, 0.07), at(0, 0.6, 0, 0.5).multiply(at(0, hub, 0.75, 0, 1, 1, 1, 0, k * 30 * DEG)).multiply(m), { tint: k % 2 ? CREAM : CLAY });
  shop.put(wood, turn(new Profile([[0, 0.34], [0.5, 0.3], [0.6, 0]]), 12, 1), by(m, 0, hub, 0.5, 0, 90 * DEG), { tint: TEAL });
  strut(shop, wood, m, [0, hub, 0.7], [0, hub, -2], 0.14, BROWN);
  standing(shop, wood, [[-0.9, -0.75], [0.9, -0.5], [0.9, 0.5], [-0.9, 0.75]], 0.1, TEAL, at(0, hub, -2.4, 90 * DEG).multiply(m), { back: true });
}

/** A post with boards pointing out of town */
function signpost(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, seed: number): void {
  const m = at(x, y, z, Math.atan2(-x, -z), 1, 1, 1, 0.04, -0.05);
  strut(shop, wood, m, [0, -0.2, 0], [0, 3.1, 0], 0.24, BROWN);
  ([[2.45, 0.35, OCHRE], [1.85, -0.5, TEAL], [1.3, 0.15, CREAM]] as Array<[number, number, Color3]>).forEach(([v, a, tint], k) => {
    const s = (k + seed) % 2 ? 1 : -1;
    standing(shop, wood, [[-s * 0.45, 0], [s * 0.95, 0], [s * 1.35, 0.22], [s * 0.95, 0.44], [-s * 0.45, 0.44]], 0.1, tint, at(0, v, 0, a).multiply(at(0, 0, 0.17)).multiply(m), { scorch: 0.05, back: true });
  });
}

/** A corral's posts, each a split log, and two rails from every one to the next */
function corral(shop: ReliefShop, wood: Paint, posts: Obstacle[], foot: (x: number, z: number, r?: number) => number): void {
  posts.forEach((o, j) => {
    const { x, z } = o.center, y = foot(x, z, 0.3), h = 1.55 + hash(j, 31) * 0.4;
    shop.put(wood, turn(new Profile([[-0.2, 0.27], [h - 0.12, 0.24], [h, 0.12]]), 8, 1), at(x, y, z, hash(j, 32) * 6, 1, 1, 1, (hash(j, 33) - 0.5) * 0.1, (hash(j, 34) - 0.5) * 0.1), { tint: tone(HONEY, j, 0.5) });
    for (const p of posts.slice(j + 1)) {
      const { x: a, z: b } = p.center;
      if (Math.hypot(a - x, b - z) < 1.5) [0.55, 1.15].forEach((up, k) => shop.put(wood, tube([new Vector3(x, y + up + 0.06 * hash(j, 35 + k), z), new Vector3(a, foot(a, b, 0.3) + up, b)], () => 0.1, 7), undefined, { tint: tone(BROWN, j * 2 + k, 0.5) }));
    }
  });
}

// ---- the set -----------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "wwrel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards show their grain; what is turned is rubbed smooth, glass smoother */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.5, 0.45);
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the ground: the desert's board, its dunes drawn out along the grain, on the sand's
    const coast = lie.sand, desert = lie.desert.over(0), sheet = new Sheet(scene, "wwrel_landSheet", SPAN.land, 2048), print = landGrain(), dunes = (x: number, z: number) => lie.dunes.read(x, z);
    // (the shore's grain stops at the desert's edge: a loop run the other way round is a hole)
    sheet.grain([...coast, ...desert.map((l) => l.slice().reverse())], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(desert, print, DESERT.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.burn(coast, 0.36);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    levelBoards(shop, ground, wood, coast, LEVEL.sand, LEVEL.sea - 0.4, SAND);
    shop.drape(ground, lie.desert.surface(0.3, dunes), DESERT.cut, under(DESERT.stain, GRAIN.light));
    rolledEdge(shop, wood, desert, dunes, LEVEL.sand - 0.1);

    // ---- the sea, the table, and far mesas on the panel under an evening sky
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[1, 0.88, 0.68], [0.97, 0.82, 0.66], [0.78, 0.84, 0.8], [0.5, 0.76, 0.84], [0.34, 0.63, 0.8]], cloud: [1, 0.96, 0.88], clouds: 6,
      hills: [{ up: 7.5, rough: 6, colour: [0.87, 0.67, 0.57], flat: true }, { up: 3.6, rough: 7.5, colour: [0.86, 0.56, 0.4], flat: true }, { up: 3.2, rough: 2.4, colour: [0.93, 0.68, 0.42] }],
      sea: [{ up: 2.2, colour: [0.5, 0.8, 0.84] }, { up: 0.7, colour: [0.3, 0.66, 0.76] }, { up: -1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, 83, 34, 8, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-86, 6, 0.2, 9, 0.5, stain(0.99, 0.96, 0.88)], [84, 8, 0.2, 7.5, 2.5, stain(0.9, 0.6, 0.3)], [-34, -80, 0.4, 9, 2.9, stain(0.99, 0.96, 0.88)]]);

    // ---- a thing on every collider
    const { low: foot } = footing(shop, wood, height), boxes = layout.obstacles.filter((o): o is Obstacle & { type: "box" } => o.type === "box"), near = (o: Obstacle, x: number, z: number) => Math.hypot(o.center.x - x, o.center.z - z) < 0.8;
    const steeple = boxes.find((o) => near(o, 39, 35));
    if (steeple) chapel(shop, wood, satin, steeple, foot(39, 35));
    boxes.filter((o) => o !== steeple).sort((a, b) => a.center.z - b.center.z || a.center.x - b.center.x).forEach((o, k) => shopfront(shop, wood, satin, o, foot(o.center.x, o.center.z), k));
    const round = layout.obstacles.filter((o): o is Obstacle & { type: "cylinder" } => o.type === "cylinder" && Math.abs(o.center.x) < 60 && Math.abs(o.center.z) < 54), posts = round.filter((o) => Math.abs(o.radius - 0.62) < 0.006), piers = round.filter((o) => Math.abs(o.radius - 2) < 0.02), spanned = new Set<Obstacle>();
    for (const a of piers) {
      const b = spanned.has(a) ? undefined : piers.find((q) => q !== a && !spanned.has(q) && Math.hypot(q.center.x - a.center.x, q.center.z - a.center.z) < 8);
      if (!b) continue;
      spanned.add(a); spanned.add(b);
      const x = (a.center.x + b.center.x) / 2, z = (a.center.z + b.center.z) / 2, dx = b.center.x - a.center.x, dz = b.center.z - a.center.z, half = Math.hypot(dx, dz) / 2;
      arch(shop, wood, at(x, Math.min(foot(a.center.x, a.center.z, 2), foot(b.center.x, b.center.z, 2)), z, -Math.atan2(dz, dx)), half, z > 0 ? 13 : 10.5, 300 + Math.round(x));
    }
    corral(shop, wood, posts, foot);
    round.forEach((o, k) => {
      const { x, z } = o.center, r = o.radius, y = foot(x, z, r * 0.8);
      if (posts.includes(o) || spanned.has(o)) return;
      if (r > 4) mesa(shop, wood, x, y, z, r + 0.25, 7.4 + hash(k, 3) * 1.6, 40 + k);
      else if (piers.includes(o)) { if (x > 0) waterTower(shop, wood, x, y, z); else windPump(shop, wood, x, y, z); }
      else if (r > 1.3) hoodoo(shop, wood, x, y, z, r + 0.1, Math.abs(r - 2.1) < 0.02 ? 9 + hash(k, 4) * 3.5 : r > 2.4 ? 4.2 + hash(k, 5) * 1.6 : 4.6 + hash(k, 6) * 2.4, 60 + k);
      else if (Math.abs(r - 1.1) < 0.02) well(shop, wood, x, y, z, r, k, CLAY);
      else if (Math.abs(r - 0.9) < 0.01) cask(shop, wood, at(x, y, z, k), r, 1.7, tone(stain(0.86, 0.56, 0.3), k, 0.4));
      else if (Math.abs(r - 0.6) < 0.004) signpost(shop, wood, x, y, z, k);
      else if (hash(k, 72) < 0.22) barrelCactus(shop, satin, x, y, z, Math.max(0.62, r), k);
      else saguaro(shop, satin, x, y, z, 2.3 + 2.1 * hash(k, 73), k);
    });

    // ---- and on along the shore, where no one walks
    for (const [x, z, r, h] of [[-34, 57.5, 5.6, 10.5], [-24.5, 55, 3.2, 6], [38.5, 57, 6, 11.5], [29, 58, 3.4, 6.5], [14, -57, 3.6, 5]] as const) mesa(shop, wood, x, foot(x, z, r), z, r, h, 500 + Math.round(x));
    for (const [x, z, r, h] of [[-66, 21, 2, 9], [-61.5, -47, 2.3, 7], [66.5, 6, 2.1, 10], [62, -41, 2.6, 6], [13, 57, 1.9, 7.5]] as const) hoodoo(shop, wood, x, foot(x, z, r), z, r, h, 520 + Math.round(x));
    const taken: Array<[number, number, number]> = [[-34, 57.5, 7], [-24.5, 55, 4.4], [38.5, 57, 7.4], [29, 58, 4.6], [14, -57, 4.8], [-66, 21, 3], [-61.5, -47, 3.4], [66.5, 6, 3], [62, -41, 3.6], [13, 57, 3]];
    for (let j = -15; j <= 15; j++) for (let i = -15; i <= 15; i++) {
      const s = 7000 + j * 40 + i, x = i * 5.2 + (hash(s, 1) - 0.5) * 3.6, z = j * 5.2 + (hash(s, 2) - 0.5) * 3.6;
      if ((Math.abs(x) < 62 && Math.abs(z) < 46) || lie.desert.read(x, z) < 1.2 || noise(x * 0.08, z * 0.08, 35) < 0.36 || taken.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      const y = foot(x, z, 0.4);
      if (hash(s, 3) < 0.3) barrelCactus(shop, satin, x, y, z, 0.5 + 0.35 * hash(s, 4), s); else saguaro(shop, satin, x, y, z, 2.2 + 2.4 * hash(s, 5), s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/wild_west";
