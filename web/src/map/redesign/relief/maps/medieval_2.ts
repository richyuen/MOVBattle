// The castle as the campaign's map would have it: a green country on a board of sand, its roads boards of their own let into the turf, and along its back the
// castle on a plinth of stone, built of sawn blocks: a gate between two towers, curtain walls with their teeth, a hall under a roof of boards and the keep
// over it all. A bay of the sea comes in where the old pond lay, a watchtower toppled into it; two cottages stand by it, and a windmill behind.
// Layout (kept): the colliders and the water come from map/tabs/medieval_2.ts, the same list the Turned wood set dresses (wood/maps/medieval_2.ts). Only the
// ground's height is this look's own (relief/land/medieval_2.ts).
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { BROWN, CREAM, HONEY, RIGHT, by, cask, door, pane, pitched, planks, standing, strut, tone, well } from "../joinery";
import { noise } from "../lay";
import { PALE, archedLight, banner, battlements, cone, courses, pennant, roundTower, slit, stone } from "../masonry";
import { COTTAGES, GATE, GRID, HALL, KEEP, LEVEL, LINES, TOWERS, WALLS, inland, land } from "../land/medieval_2";
import { BARK, BURNT, ballTree, boardRock, firTree, peak } from "../scenery";
import { GRAIN, SPAN, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** The lamp stands before the castle and to its left, a morning's: its front is lit, and its shade falls behind it */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.92, 0.78), lampPower: 1.3, fill: rgb(0.88, 0.95, 1.1), fillPower: 0.66, sun: { up: 36, turn: 158 } };
const SAND = { stain: stain(0.94, 0.84, 0.59), cut: cut(-0.35, 1.15, [0, 0], 70) }, ROAD = { stain: stain(0.92, 0.77, 0.53), cut: cut(0.25, 1.2, [0, 0], 80) }, PLINTH = { stain: stain(0.78, 0.74, 0.67), cut: cut(0.04, 1.4, [-10, 28], 60) };

const CLAY = stain(0.86, 0.47, 0.27), TEAL = stain(0.27, 0.56, 0.52), PLUM = stain(0.56, 0.36, 0.56), GOLD = stain(0.97, 0.76, 0.3), STRAW = stain(0.95, 0.8, 0.4), PLAIN = stain(1, 1, 1);
const LIME = stain(0.68, 0.81, 0.36), GRASS = stain(0.42, 0.66, 0.29), DEEP = stain(0.25, 0.5, 0.26), PINE = stain(0.17, 0.46, 0.3), AMBER = stain(0.95, 0.69, 0.2), ROSE = stain(0.97, 0.72, 0.74);

// ---- the castle ----------------------------------------------------------------------------------------------------------------

/** The gatehouse: a round-headed way through it shut by a door, the portcullis drawn half up before it, a shield over the arch */
function gatehouse(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix): void {
  const r = 2.55, spring = 3.1, h = 12, d = 5.6, face = d / 2;
  courses(shop, wood, m, 8.4, h, d, 5, (v) => (v < spring ? r : v < spring + r ? Math.sqrt(r * r - (v - spring) ** 2) : 0));
  battlements(shop, wood, m, 8.4, h, d, 6);
  // the arch's own stones, and those its feet stand on
  for (let k = 0; k < 13; k++) { const a = ((k + 0.5) / 13) * Math.PI; shop.put(wood, box(0.6, 0.8, 0.7), by(m, Math.cos(a) * r, spring + Math.sin(a) * r, face - 0.15, 0, 0, Math.PI / 2 - a), { tint: k === 6 ? PALE : tone(PALE, k, 0.24) }); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) shop.put(wood, box(k % 2 ? 0.9 : 0.66, spring / 4 - 0.05, 0.7), by(m, s * (r + (k % 2 ? 0.42 : 0.3)), (k * spring) / 4, face - 0.15), { tint: tone(PALE, k + 20 + s, 0.24) });
  for (let k = 0; k < 6; k++) { const u = (k - 2.5) * 0.86; shop.put(wood, box(0.82, spring + Math.sqrt(r * r - Math.max(0, Math.abs(u) - 0.42) ** 2), 0.3), by(m, u, 0, face - 1.3), { tint: tone(BROWN, k + 5, 0.4) }); }
  for (const v of [1, 3.2]) {
    shop.put(wood, box(4.9, 0.32, 0.12), by(m, 0, v, face - 1.1), { tint: BURNT });
    for (let k = 0; k < 6; k++) shop.put(wood, ballGeo(0.12, 7), by(m, (k - 2.5) * 0.86, v + 0.16, face - 1.02), { tint: GOLD });
  }
  for (let k = 0; k < 7; k++) {
    const u = (k - 3) * 0.72, top = spring + Math.sqrt(Math.max(0, r * r - u * u));
    shop.put(wood, box(0.15, top - 4, 0.15), by(m, u, 4, face - 0.62), { tint: BARK });
    shop.put(wood, turn(new Profile([[-0.4, 0.01], [0, 0.11]]), 6, 1), by(m, u, 4, face - 0.62), { tint: BURNT });
  }
  for (const v of [4.25, 4.95]) shop.put(wood, box(4.6, 0.13, 0.12), by(m, 0, v, face - 0.62), { tint: BARK });
  const shield: Pt[] = [[0, 0], [0.62, 0.42], [0.95, 1.1], [0.95, 2.1], [-0.95, 2.1], [-0.95, 1.1], [-0.62, 0.42]];
  standing(shop, wood, shield.map(([a, b]): Pt => [a * 1.16, b * 1.12 - 0.13]), 0.2, GOLD, by(m, 0, 7.1, face + 0.16), { scorch: 0.05 });
  standing(shop, wood, shield, 0.12, PLUM, by(m, 0, 7.1, face + 0.24), { scorch: 0.04 });
  shop.put(wood, box(0.3, 1.75, 0.1), by(m, 0, 7.2, face + 0.25), { tint: CREAM });
  shop.put(wood, box(1.6, 0.3, 0.1), by(m, 0, 8.2, face + 0.25), { tint: CREAM });
  for (const u of [-2.25, 2.25]) archedLight(shop, wood, lit, m, u, 7.4, face, 0.8, 1.7);
}

function castle(shop: ReliefShop, wood: Paint, lit: Paint, y: number): void {
  const front = (x: number, z: number): Matrix => at(x, y, z, Math.PI);
  WALLS.forEach(([x, z, hx, hz], k) => {
    const m = front(x, z), h = [8.6, 8.6, 7.8, 7.8, 7, 7][k], face = hz;
    courses(shop, wood, m, hx * 2, h, hz * 2, 20 + k);
    battlements(shop, wood, m, hx * 2, h, hz * 2, 30 + k);
    if (k < 2) for (const u of [-1.6, 1.6]) banner(shop, wood, m, u, 2.7, face + 0.2, 1.5, 4.4, u < 0 ? TEAL : PLUM, GOLD);
    else for (const u of [-1.3, 1.3]) slit(shop, wood, m, u, 3, face + 0.02);
  });
  TOWERS.forEach(([x, z, r], k) => {
    const m = front(x, z), look = [{ h: 14.4, roof: 7 }, { h: 12.2 }, { h: 10.8, roof: 6 }, { h: 9.4 }][k >> 1] as { h: number; roof?: number }, top = roundTower(shop, wood, m, r, look.h, 40 + k, { roof: look.roof, tint: TEAL }), turned = (a: number): Matrix => at(0, 0, 0, a).multiply(m);
    if (k < 2) for (const a of [-0.95, 0, 0.95]) archedLight(shop, wood, lit, turned(a), 0, 10.4, r - 0.02, 0.8, 1.7);
    for (const a of k < 2 ? [0] : [-0.6, 0.6]) slit(shop, wood, turned(a), 0, look.h * 0.42, r + 0.03);
    if (!look.roof) pennant(shop, wood, at(x, top - 0.8, z, Math.PI + 0.2), 4.6, 2.2, k % 2 ? GOLD : PLUM);
    else pennant(shop, wood, at(x, top, z, Math.PI + 0.2), 2.4, 1.7, k % 2 ? PLUM : GOLD);
  });
  gatehouse(shop, wood, lit, front(GATE[0], 27));
  // the hall behind the walls, its ridge along them, and the keep through the middle of it
  const deep = 7.2, w = 25, h = 11, back = HALL.z + HALL.hz - 0.4, hall = front(HALL.x, back - deep / 2);
  courses(shop, wood, hall, w, h, deep, 50);
  pitched(shop, wood, at(0, h, 0, RIGHT).multiply(hall), deep, w, 4.6, 0.55, CLAY, 51, 7);
  for (const s of [-1, 1]) {
    const end = at(0, 0, 0, s * RIGHT).multiply(hall);
    standing(shop, wood, [[-deep / 2, 0], [deep / 2, 0], [0, 4.6]], 0.3, PALE, by(end, 0, h, w / 2 + 0.02));
    archedLight(shop, wood, lit, end, 0, h + 0.7, w / 2 + 0.02, 1, 1.9);
  }
  const rear = at(0, 0, 0, Math.PI).multiply(hall);
  for (const u of [-10, -7.2, 7.2, 10]) { archedLight(shop, wood, lit, hall, u, 7.6, deep / 2 + 0.03, 1, 2.2); archedLight(shop, wood, lit, rear, u, 5.4, deep / 2 + 0.03, 1, 2.4); }
  door(shop, wood, rear, 4.4, 0, deep / 2 + 0.05, 2, 3.2, BROWN, PALE);
  const keep = front(KEEP.x, KEEP.z), top = roundTower(shop, wood, keep, KEEP.r, 19, 60, { roof: 8.6, tint: TEAL });
  for (const a of [-1.5, -0.75, 0, 0.75, 1.5, 2.5, 3.8]) archedLight(shop, wood, lit, at(0, 0, 0, a).multiply(keep), 0, 14.6, KEEP.r - 0.02, 0.95, 2.1);
  pennant(shop, wood, at(KEEP.x, top, KEEP.z, Math.PI + 0.2), 3.4, 2.6, GOLD);
}

// ---- about the field ------------------------------------------------------------------------------------------------------------

/** A cottage of plaster between timbers, its gable toward the field, under thatch or tiles */
function cottage(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, w: number, d: number, roof: Color3, seed: number): void {
  const h = 2.9, rise = 2.7, up = 0.35;
  courses(shop, wood, at(0, -0.4, 0).multiply(m), w + 0.24, up + 0.4, d + 0.24, seed);
  planks(shop, wood, at(0, up, 0).multiply(m), w, h, d, CREAM, seed, 1.5);
  const top = up + h, rear = at(0, 0, 0, Math.PI).multiply(m);
  for (const f of [m, rear]) {
    standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, rise]], 0.16, CREAM, by(f, 0, top, d / 2 + 0.01));
    const z = d / 2 + 0.05, beam = (a: Pt, b: Pt) => strut(shop, wood, f, [a[0], a[1], z], [b[0], b[1], z], 0.2, tone(BROWN, seed + a[0] * 3 + b[1], 0.3));
    for (const s of [-1, 1]) { beam([(s * w) / 2, up], [(s * w) / 2, top]); beam([s * w * 0.46, up + 0.1], [s * w * 0.2, top]); beam([s * w * 0.22, top], [0, top + rise * 0.55]); }
    beam([-w / 2, top], [w / 2, top]);
    beam([0, top], [0, top + rise * 0.9]);
  }
  pitched(shop, wood, at(0, top, 0).multiply(m), w, d, rise, 0.5, roof, seed, 5);
  door(shop, wood, m, 0, up, d / 2 + 0.04, 0.95, 2, TEAL, BROWN);
  for (const s of [-1, 1]) {
    const side = at(0, 0, 0, s * RIGHT).multiply(m);
    for (const u of [-0.95, 0.95]) pane(shop, wood, lit, side, u, up + 1.1, w / 2, 0.8, 0.95, BROWN, true);
    for (const u of [-d / 2, 0, d / 2]) strut(shop, wood, side, [u, up, w / 2 + 0.02], [u, top, w / 2 + 0.02], 0.2, BROWN);
  }
  pane(shop, wood, lit, rear, 0, up + 1, d / 2, 0.9, 0.95, BROWN, true);
  courses(shop, wood, at(w * 0.28, top + 0.6, -d * 0.18).multiply(m), 0.8, rise - 0.1, 0.8, seed + 3);
}

/** A watchtower that has toppled, from the upper end of what is left of it down into the water: its courses slid apart like coins, its roof still on */
function toppled(shop: ReliefShop, wood: Paint, a: Vector3, b: Vector3, r: number): void {
  const d = b.subtract(a), long = d.length(), m = at(0, 0, 0, Math.atan2(d.x, d.z), 1, 1, 1, Math.atan2(Math.hypot(d.x, d.z), d.y)).multiply(Matrix.Translation(a.x, a.y, a.z)), roof = 3.2, n = 9, t = (long - roof - 1) / n;
  for (let k = 0; k < n; k++) shop.put(wood, turn(new Profile([[0, r * 0.93], [0.07, r], [t - 0.1, r], [t - 0.03, r * 0.93]]), 22, 1), at((hash(k, 61) - 0.5) * 0.3, k * t, (hash(k, 62) - 0.5) * 0.3, k, 1, 1, 1, (hash(k, 63) - 0.5) * 0.09, (hash(k, 64) - 0.5) * 0.09).multiply(m), { tint: stone(k + 700) });
  shop.put(wood, turn(new Profile([[n * t, r + 0.18], [n * t + 0.9, r + 0.18]]), 24, 1), m, { tint: PALE });
  for (let k = 0; k < 12; k++) shop.put(wood, box(0.42, 0.6, 0.16), at(0, n * t + 0.15, r + 0.2).multiply(at(0, 0, 0, k * 30 * DEG)).multiply(m), { tint: k % 2 ? BROWN : HONEY });
  cone(shop, wood, at(0, n * t + 0.95, 0).multiply(m), r + 0.42, roof, CLAY, 71, 5);
}

/** A windmill of eight sides, its sails crossed toward the field */
function windmill(shop: ReliefShop, wood: Paint, lit: Paint, x: number, y: number, z: number): void {
  const m = at(x, y, z, Math.atan2(-x, -z)), h = 8.6, rows = 8, wide = (t: number) => 2.7 - 0.95 * t;
  shop.put(wood, turn(new Profile([[-0.5, 3.2], [0.5, 3.1]]), 16, 1), m, { tint: stone(1) });
  for (let k = 0; k < rows; k++) shop.put(wood, turn(new Profile([[0.5 + (h * k) / rows, wide(k / rows)], [0.5 + (h * (k + 1)) / rows - 0.05, wide((k + 1) / rows)]]), 8, 1), at(0, 0, 0, 22.5 * DEG).multiply(m), { tint: tone(CREAM, k + 3, 0.2) });
  shop.put(wood, turn(new Profile([[h * 0.42, wide(0.42) + 0.75], [h * 0.42 + 0.18, wide(0.42) + 0.75]]), 20, 1), m, { tint: HONEY });
  cone(shop, wood, at(0, h + 0.5, 0).multiply(m), 2.15, 2.5, CLAY, 81, 4);
  const flat = Math.cos(22.5 * DEG), side = (a: number): Matrix => at(0, 0.5, wide(0) * flat, 0, 1, 1, 1, -Math.atan2((wide(0) - wide(1)) * flat, h)).multiply(at(0, 0, 0, a * DEG)).multiply(m);
  door(shop, wood, side(0), 0, 0, 0.02, 1.1, 2.1, TEAL, BROWN);
  for (const [a, v] of [[-45, 5.4], [45, 5.4], [0, 4.6], [180, 5.4]]) pane(shop, wood, lit, side(a), 0, v, 0.02, 0.8, 1, BROWN, true);
  const hub = h + 0.9, out = 2.5;
  strut(shop, wood, m, [0, hub, 0.5], [0, hub, out + 0.3], 0.4, BARK, 9);
  for (let k = 0; k < 4; k++) {
    const arm = at(0, 0, 0, 0, 1, 1, 1, 0, (k * 90 + 24) * DEG).multiply(at(0, hub, out)).multiply(m);
    strut(shop, wood, arm, [0, 0, 0], [0, 5.9, 0], 0.18, BARK);
    standing(shop, wood, [[0.1, 1], [1.25, 1.1], [1.35, 5.8], [0.1, 5.8]], 0.06, CREAM, by(arm, 0, 0, 0.02), { scorch: 0.04, back: true });
    for (let j = 0; j < 6; j++) strut(shop, wood, arm, [0, 1.3 + j * 0.85, 0.06], [1.3, 1.3 + j * 0.85, 0.06], 0.08, BROWN);
  }
}

/** A standard on the field: a long banner on a pole stood in a block of stone */
function standard(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, colour: Color3): void {
  const m = at(x, y, z, Math.atan2(-x, -z));
  shop.put(wood, turn(new Profile([[-0.2, 0.6], [0.42, 0.55], [0.5, 0.48]]), 12, 1), m, { tint: stone(x) });
  strut(shop, wood, m, [0, 0.4, 0], [0, 6.7, 0], 0.16, HONEY, 8);
  shop.put(wood, ballGeo(0.2, 10), by(m, 0, 6.8, 0), { tint: GOLD });
  banner(shop, wood, m, 0, 2.9, 0.12, 1.3, 3.5, colour, GOLD);
}

/** A stack of hay, bound twice */
function haystack(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number): void {
  const f = new Profile([[-0.1, r * 0.86], [r * 0.5, r], [r * 1.2, r * 0.8], [r * 1.9, 0]]), m = at(x, y, z, 0.4);
  shop.put(wood, turn(f, 20, 3), m, { tint: STRAW });
  for (const t of [0.42, 0.92]) shop.put(wood, turn(new Profile([[r * t, f.r(r * t) + 0.04], [r * t + 0.12, f.r(r * t + 0.12) + 0.04]]), 20, 1), m, { tint: CLAY });
  strut(shop, wood, m, [0, r * 1.6, 0], [0, r * 1.9 + 0.7, 0], 0.12, BROWN, 6);
}

/** A tree clipped tall and narrow, `h` m high */
function poplar(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, colour: Color3, seed: number): void {
  shop.put(satin, turn(new Profile([[-0.15, 0.2], [h * 0.2, 0.16]]), 9, 1), at(x, y, z), { tint: BARK });
  shop.put(satin, turn(new Profile([[0, 0], [h * 0.06, h * 0.1], [h * 0.3, h * 0.155], [h * 0.62, h * 0.11], [h * 0.86, 0]]), 18, 3), at(x, y + h * 0.14, z, hash(seed, 1) * 6, 1, 1, 1, (hash(seed, 2) - 0.5) * 0.05), { tint: colour });
}

// ---- the set -----------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "m2rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and blocks show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the sand, the roads and the plinth: veneers under one printed sheet
    const hills = (x: number, z: number) => lie.hills.read(x, z), bed = (x: number, z: number) => hills(x, z) - LEVEL.road, coast = lie.sand, roads = lie.road.over(0), plinth = lie.stone.over(0);
    const sheet = new Sheet(scene, "m2rel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet, hole = (l: Pt[]) => l.slice().reverse();
    sheet.grain([...coast, ...roads.map(hole), ...plinth.map(hole)], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(roads, print, ROAD.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.grain(plinth, print, PLINTH.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [11, 47]);
    // the ruts of carts along the roads, and the plinth's flags
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = "rgba(128,86,46,0.22)"; ctx.lineWidth = 0.24;
    for (const run of LINES) for (const s of [-0.72, 0.72]) {
      ctx.beginPath();
      run.forEach(([x, z], k) => { const [a, b] = run[Math.max(0, k - 1)], [c, e] = run[Math.min(run.length - 1, k + 1)], l = Math.hypot(c - a, e - b) || 1; ctx[k ? "lineTo" : "moveTo"](x - ((e - b) / l) * s, z + ((c - a) / l) * s); });
      ctx.stroke();
    }
    ctx.beginPath();
    for (const l of plinth) { l.forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
    ctx.clip();
    ctx.strokeStyle = "rgba(70,56,44,0.42)"; ctx.lineWidth = 0.13;
    ctx.beginPath();
    for (let k = 0; k < 18; k++) { const z = 15 + k * 1.5; ctx.moveTo(-56, z); ctx.lineTo(36, z); for (let x = -56 + 2 * hash(k, 91), j = 0; x < 36; j++, x += 1.6 + 1.5 * hash(k * 40 + j, 92)) { ctx.moveTo(x, z); ctx.lineTo(x, z + 1.5); } }
    ctx.stroke();
    ctx.restore();
    sheet.burn(coast, 0.36);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    levelBoards(shop, ground, wood, coast, LEVEL.sand, LEVEL.sea - 0.4, SAND);
    shop.drape(ground, lie.road.surface(0, bed), ROAD.cut, under(ROAD.stain, GRAIN.light));
    for (const l of roads) shop.put(wood, sawn(l, bed, LEVEL.sand - 0.1), undefined, { tint: between(BURNT, ROAD.stain, 0.4) });
    levelBoards(shop, ground, wood, plinth, LEVEL.stone, -0.2, PLINTH);

    // ---- the turf, in pieces between the roads: thick boards with the Turned wood sets' own lawn on them
    const lawn = shop.paint("lawn", rgb(0.5, 0.71, 0.3), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), top: Geo = lie.turf.surface(0.3, hills);
    // the crests a little sunnier and the hollows a little deeper than the lamp alone makes them
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, top.p[q] / 3.2)); top.c.push(0.9 + 0.26 * t, 0.94 + 0.14 * t, 1 - 0.12 * t, 1); }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.sand - 0.1);

    // ---- the sea and what sails there, the table, green hills behind
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.97, 0.93, 0.82], [0.8, 0.91, 0.91], [0.6, 0.82, 0.92], [0.44, 0.71, 0.88], [0.32, 0.6, 0.82]], cloud: [1, 0.98, 0.94], clouds: 7,
      hills: [{ up: 6.4, rough: 7.5, colour: [0.62, 0.75, 0.84], steep: true }, { up: 5.4, rough: 5, colour: [0.55, 0.75, 0.62] }, { up: 2.6, rough: 6, colour: [0.62, 0.77, 0.4], trees: true }],
      sea: [{ up: 2.4, colour: [0.5, 0.8, 0.84] }, { up: 0.8, colour: [0.3, 0.66, 0.76] }, { up: -1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, 84, 24, 8, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-14, -46, 0.2, 7, 0.25, stain(0.98, 0.86, 0.56)], [-86, 14, 0.2, 9, 0.5, stain(0.99, 0.96, 0.88)], [86, -26, 0.3, 8, 2.6, stain(0.74, 0.55, 0.72)]]);

    // ---- a thing on every collider
    castle(shop, wood, lit, LEVEL.stone);
    const { low: foot, floor } = footing(shop, wood, height), built: Array<[number, number, number]> = [[GATE[0], GATE[1], 1], [HALL.x, HALL.z, 1], [KEEP.x, KEEP.z, 1], ...WALLS.map(([x, z]): [number, number, number] => [x, z, 1]), ...TOWERS], fallen: Pt[] = [];
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (lie.shore.read(x, z) < 0 && Math.hypot(x, z) > 60) return; // the far ridges stand off the set
      if (built.some(([a, b]) => Math.hypot(a - x, b - z) < 0.5)) return;
      if (o.type === "box") {
        const n = COTTAGES.findIndex(([a, b]) => Math.hypot(a - x, b - z) < 1);
        cottage(shop, wood, lit, at(x, foot(x, z, 2), z, n === 0 ? 0.12 : -0.1), o.halfX * 2 - 0.9, o.halfZ * 2 - 0.7, n === 0 ? STRAW : CLAY, 110 + k);
        return;
      }
      const r = o.radius, y = foot(x, z, r * 0.8), low = z > 10 && z < 23.5;
      // (the old map has small colliders inside great ones: what stands on the great one covers both)
      if (r < 1.05 && layout.obstacles.some((q) => q.type === "cylinder" && q.radius > 1.05 && Math.hypot(q.center.x - x, q.center.z - z) < q.radius)) return;
      if (Math.abs(r - 1.4) < 0.01) fallen.push([x, z]);
      else if (r > 1.9) boardRock(shop, wood, x, y, z, r + 0.15, r * 1.2, stain(0.58, 0.53, 0.49), stain(0.82, 0.77, 0.7), k);
      else if (Math.abs(r - 1.61) < 0.006) haystack(shop, wood, x, y, z, r);
      else if (Math.abs(r - 1.54) < 0.006) { for (let j = 0; j < 3; j++) cask(shop, wood, at(x + Math.sin(j * 2.1 + 0.4) * 0.82, y, z + Math.cos(j * 2.1 + 0.4) * 0.82, j), 0.68, 1.5, tone(HONEY, j + 4, 0.4)); cask(shop, wood, at(x, y + 1.5, z, 1), 0.62, 1.3, tone(HONEY, 9, 0.4)); }
      else if (Math.abs(r - 1.47) < 0.006) well(shop, wood, x, floor(x, z, r + 0.1, k), z, r - 0.1, k, CLAY);
      else if (Math.abs(r - 0.6) < 0.006) standard(shop, wood, x, y, z, x < 0 ? PLUM : TEAL);
      // before the walls what grows is clipped low, or it would hide them
      else if (Math.abs(r - 0.9) < 0.006) ballTree(shop, satin, x, y, z, 1.15 + 0.15 * hash(k, 3), 0.12, between(DEEP, GRASS, hash(k, 4)), k);
      else if (Math.abs(r - 0.8) < 0.006) poplar(shop, satin, x, y, z, 6 + 1.6 * hash(k, 5), between(DEEP, GRASS, hash(k, 4)), k);
      else if (low) ballTree(shop, satin, x, y, z, 1.5 + 0.3 * hash(k, 3), 0.9, hash(k, 6) < 0.4 ? ROSE : between(GRASS, LIME, hash(k, 4)), k);
      else if (hash(k, 7) < 0.45) firTree(shop, satin, x, y, z, 5 + 2 * hash(k, 3), between(PINE, stain(0.24, 0.55, 0.36), hash(k, 4)), k);
      else ballTree(shop, satin, x, y, z, 1.7 + 0.5 * hash(k, 3), 1.1, hash(k, 6) < 0.35 ? AMBER : between(GRASS, LIME, hash(k, 4)), k);
    });
    if (fallen.length > 1) {
      fallen.sort((a, b) => a[1] - b[1]);
      const [a, b] = [fallen[0], fallen[fallen.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, x1 = b[0] + u * 1.5, z1 = b[1] + v * 1.5;
      toppled(shop, wood, new Vector3(a[0] - u * 1.6, LEVEL.sea + 0.35, a[1] - v * 1.6), new Vector3(x1, foot(x1, z1, 1) + 0.75, z1), 1.3);
    }

    // ---- and on round the shore, where no one walks
    windmill(shop, wood, lit, 44.5, foot(44.5, 42, 2.6), 42);
    const grey = stain(0.64, 0.6, 0.56);
    for (const [x, z, r, h, seed] of [[-46, 50, 6, 10.5, 1], [-38.5, 53, 4.4, 7, 2], [-54, 45.5, 4, 6.2, 3]] as const) peak(shop, wood, x, foot(x, z, r * 0.7), z, r, h, grey, seed);
    const kept: Array<[number, number, number]> = [[44.5, 42, 7], [-46, 50, 7], [-38.5, 53, 5.4], [-54, 45.5, 5], [33, -37, 5], [46, -26, 5], [21, -35.5, 6]];
    for (let j = -20; j <= 20; j++) for (let i = -21; i <= 21; i++) {
      const s = 5000 + j * 50 + i, x = i * 4.1 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.1 + (hash(s, 2) - 0.5) * 2.6, thick = noise(x * 0.075, z * 0.075, 39);
      // (off the field and clear of the castle, its roads and every board's edge)
      if ((Math.abs(x) < 54 && z > -36 && z < 40.5) || thick < 0.4 || lie.shore.read(x, z) < 1.7 || Math.abs(lie.mead.read(x, z)) < 0.9 || lie.road.read(x, z) > -1.6 || lie.stone.read(x, z) > -1.2 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      const y = height(x, z), small = z < -34 ? 0.62 : 1, a = hash(s, 41), c = hash(s, 43), b = noise(x * 0.09, z * 0.09, 33);
      if (b < 0.47) firTree(shop, satin, x, y, z, (4.4 + a * 2.6) * small, between(PINE, stain(0.24, 0.55, 0.36), c), s);
      else if (b > 0.72) poplar(shop, satin, x, y, z, (5.4 + a * 2) * small, between(DEEP, GRASS, c), s);
      else ballTree(shop, satin, x, y, z, (1.4 + a * 0.8) * small, 0.5 + 0.6 * c, c < 0.2 ? AMBER : c < 0.3 ? ROSE : between(GRASS, LIME, c), s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/medieval_2";
