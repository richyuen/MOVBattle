// A citadel over its field as the campaign's map would have it: a round meadow inside a ring wall, two low hills in it under the armies, the roads let into
// the turf as boards of their own and meeting on a floor of inlaid stone; and at its back a rock built up in three storeys, dressed blocks along the front
// of each, with temples on all of them, a gilded goddess before the greatest, and one straight stair from the field to its door. A stoa stands at the rock's
// foot, two marble figures by the stair; the wall is broken by a gate and by two little temples that the roads run through, down to the harbour and the shore.
// Layout (kept): the colliders are map/tabs/ancient_2.ts's, the same list the Turned wood set dresses (wood/maps/ancient_2.ts). Only the ground's height is
// this look's own (relief/land/ancient_2.ts). Outside the wall nothing answers a click, as in the old look, where the ground ends there: a man set down
// beyond it could never be reached.
// What the check still notes: of the colliders off the drawn ground eight are the far ridges, which lie off the table, and four are stones of the ring at the
// back, buried in the citadel's rock; what men walk through on the zones is the outermost of cypresses and olives, a hand's breadth past their colliders.
import type { Color3, Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { HeightField } from "../../../terrain";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, ballGeo, cap, hash, housePaints, rgb, room, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { BRONZE, CLAY, GILT, GOLDEN, MARBLE, MARBLES, SOOT, VERDIGRIS, amphora, ashlar, band, brazier, cornice, cypress, gateway, goddess, hoplite, keyRing, olive, pedestal, ringWall, roundShield, stoa, sunburst, temple, theatre, tholos, tiled, treeRing, trireme } from "../hellas";
import { RIGHT, by, door, standing, tone } from "../joinery";
import { FLOOR, GRID, JAR, LEVEL, ROADS, WALL, inland, land } from "../land/ancient_2";
import { Lay, outward } from "../lay";
import { stones } from "../masonry";
import { BURNT, boardRock } from "../scenery";
import { eased, heap, oblong, steps } from "../storeys";
import { GRAIN, RAIL, SIDE, SPAN, cut, finishSet, footing, landGrain, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, bead, between, sawn, stain, under } from "../veneer";

const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.93, 0.8), lampPower: 1.3, fill: rgb(0.88, 0.95, 1.1), fillPower: 0.66, sun: { up: 42, turn: 148 } };
const SAND = { stain: stain(0.95, 0.85, 0.64), cut: cut(-0.3, 1.2, [0, 0], 70) }, ROAD = { stain: stain(0.93, 0.79, 0.56), cut: cut(0.25, 1.2, [0, 0], 80) }, FLAGS = { stain: stain(0.88, 0.81, 0.68), cut: cut(0.04, 1.4, [20, 37], 60) };
/** What the storeys and the ring are walled with, a warmer stone than the temples'; the rock they stand on, bed by bed */
const LIME = stones(stain(0.77, 0.66, 0.49), stain(0.91, 0.81, 0.64)), bed = (k: number): Color3 => tone([stain(0.72, 0.6, 0.45), stain(0.84, 0.74, 0.57), stain(0.65, 0.54, 0.42), stain(0.88, 0.79, 0.62)][k % 4], k, 0.16);
const PINE = stain(0.2, 0.43, 0.26), OCHRE = stain(0.79, 0.61, 0.36), BRICK = stain(0.72, 0.46, 0.34), SLATE = stain(0.56, 0.53, 0.48), KERB = stain(0.86, 0.77, 0.61);
/** Its crown hangs no lower than this over ground men are set down on, m: over their heads */
const CROWN = 2.2;

// ---- the citadel's rock ----------------------------------------------------------------------------------------------------------

/** Its storeys: where the front of each lies, how far either side of the stair it runs, how high its top is, m, and the round its back is cut to. Low enough that the placing view has the temples whole */
interface Storey { front: number; half: number; top: number; r: number }
const LOW: Storey = { front: 24.02, half: 43.7, top: 2.2, r: 50.9 }, MIDDLE: Storey = { front: 28.42, half: 26.2, top: 4.3, r: 50 }, HIGH: Storey = { front: 32.62, half: 12.3, top: 6.4, r: 49.2 };
/** How thick a front's blocks are; how far either side of the middle the stair's own walls stand; where the stoa's bay in the lowest storey ends; how thick the turf on them lies */
const DEEP = 0.9, CHEEK = 3.45, BAY: Pt = [-26.6, 28.7], TURF = 0.24;
/** The two that stand by the stair's foot */
const FIGURES: Pt = [11, 21.5];

const arc = (r: number, from: number, to: number, n = 20): Pt[] => Array.from({ length: n + 1 }, (_, k): Pt => { const a = (from + ((to - from) * k) / n) * DEG; return [Math.cos(a) * r, Math.sin(a) * r]; });
/** The bearing at which a line across (`z`) or one along (`x`) leaves a round, on the right-hand side */
const leaves = (r: number, o: { x: number } | { z: number }): number => ("z" in o ? Math.asin(o.z / r) : Math.acos(o.x / r)) / DEG;
/** A storey's rock, behind its dressed front and round the stair */
function rock({ front, half, top, r }: Storey, bay?: Pt): Pt[] {
  const z = front + DEEP / 2, wide = Math.min(half, Math.sqrt(r * r - z * z)), side = half > 40 ? leaves(r, { z }) : leaves(r, { x: half }), slot = top < 6 ? [[-3.1, z], [-3.1, z + 4], [3.1, z + 4], [3.1, z]] as Pt[] : [];
  return [...arc(r, side, bay ? 180 - leaves(r, { z: bay[1] }) : 180 - side), ...(bay ? [bay, [bay[0], z] as Pt] : [[-wide, z] as Pt]), ...slot, ...(half > 40 ? [] : [[wide, z] as Pt])];
}

/** The dressed front of a storey between two places along it: blocks, a pilaster every few of them, slabs along the top; `hung`: shields between */
function front(shop: ReliefShop, wood: Paint, s: Storey, foot: number, x0: number, x1: number, seed: number, hung = false): void {
  const w = x1 - x0, h = s.top - foot, m = at((x0 + x1) / 2, foot, s.front + DEEP / 2, Math.PI), n = Math.max(1, Math.round(w / 3.4));
  ashlar(shop, wood, by(m, 0, -0.35, 0), w, h + 0.27, DEEP, seed, LIME, { course: 0.7 });
  cornice(shop, wood, m, w + 0.1, h - 0.1, DEEP + 0.34, seed, MARBLES, 0.22);
  for (let k = 0; k <= n; k++) {
    const u = (k / n - 0.5) * (w - 0.6);
    shop.put(wood, eased(0.56, h + 0.1, 0.3, 0.04), by(m, u, -0.2, DEEP / 2 + 0.04), { tint: MARBLES(seed + k * 3) });
    if (hung && k < n) roundShield(shop, wood, by(m, u + (w - 0.6) / n / 2, h * 0.47, DEEP / 2 + 0.02), 0.56, between(k % 2 ? VERDIGRIS : BRONZE, GILT, 0.25), k % 2 ? BRONZE : GILT, k % 2 ? null : GILT);
  }
}

/** The stair up all three storeys between two stepped walls, a fire or a jar on every step of those */
function stairway(shop: ReliefShop, wood: Paint, lit: Paint, low: number): void {
  const run = HIGH.front - LOW.front + DEEP / 2, n = 5, deep = run / n;
  steps(shop, wood, at(0, 0, LOW.front, Math.PI), 6.2, low, HIGH.top, run, stain(0.9, 0.83, 0.7), 1301, { rise: 0.26 });
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
    const h = low + ((HIGH.top - low) * (k + 1)) / n + 0.28, z = LOW.front + (k + 0.5) * deep, x = s * CHEEK;
    ashlar(shop, wood, at(x, low - 0.3, z, RIGHT), deep, h - low + 0.3, 0.82, 1310 + k * 2 + s, MARBLES, { course: 0.7, long: 1.5 });
    shop.put(wood, eased(1.02, 0.16, deep + 0.02, 0.04), at(x, h, z), { tint: MARBLES(1320 + k + s) });
    if (k % 2) amphora(shop, wood, at(x, h + 0.16, z, s), 1.05); else brazier(shop, wood, lit, at(x, h + 0.16, z, 0.5), 0.95);
  }
}

/** Rows of vines on their stakes, over a slope */
function vineyard(shop: ReliefShop, wood: Paint, satin: Paint, floor: HeightField, x: number, z: number, turned: number): void {
  const berry = ballGeo(0.4, 8), c = Math.cos(turned), s = Math.sin(turned);
  for (let k = 0; k < 6; k++) for (let j = 0; j < 9; j++) {
    const u = (j - 4) * 1.35, v = (k - 2.5) * 1.9, px = x + u * c - v * s, pz = z + u * s + v * c, y = floor(px, pz), q = k * 9 + j;
    shop.put(satin, berry, at(px, y + 0.72, pz, q, 1.2 + 0.3 * hash(q, 3), 1, 1.05), { tint: tone(stain(0.46, 0.6, 0.27), q, 0.34) });
    if (j % 2 === 0) shop.put(wood, eased(0.12, 1.5, 0.12, 0.02), at(px + c * 0.6, y - 0.1, pz + s * 0.6, turned), { tint: stain(0.6, 0.42, 0.26) });
    if (j % 3 === 1) shop.put(satin, berry, at(px + s * 0.4, y + 0.5, pz - c * 0.4, 0, 0.42), { tint: stain(0.42, 0.26, 0.42) });
  }
}

/** A storehouse of washed boards under a tiled roof, its two doors toward the ships */
function storehouse(shop: ReliefShop, wood: Paint, m: Matrix): void {
  ashlar(shop, wood, at(0, -0.3, 0).multiply(m), 7.4, 2.9, 4.4, 1388, stones(stain(0.86, 0.78, 0.66), stain(0.95, 0.89, 0.78)), { course: 0.9, long: 2.6 });
  for (const u of [-1.8, 1.8]) door(shop, wood, m, u, 0, 2.24, 1.4, 1.9, BRONZE, MARBLE);
  for (const s of [-1, 1]) standing(shop, wood, [[-2.2, 0], [2.2, 0], [0, 1.2]], 0.3, stain(0.9, 0.83, 0.71), by(at(0, 0, 0, s * RIGHT).multiply(m), 0, 2.6, 3.7), { scorch: 0.04 });
  tiled(shop, wood, at(0, 2.62, 0, RIGHT).multiply(m), 4.4, 7.4, 1.2, 0.35, stain(0.8, 0.44, 0.27), 1389);
}

// ---- the set -----------------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "a2rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and blocks show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }
    const hills = (x: number, z: number) => lie.hills.read(x, z), trod = (x: number, z: number) => hills(x, z) - LEVEL.road, { low: foot } = footing(shop, wood, height);
    /** a piece of a board: where it is over nothing and `of` is too */
    const part = (lay: Lay, of: (x: number, z: number) => number) => new Lay(GRID.hx, GRID.hz, GRID.step, (x, z, o) => (lay.at[o] <= 0 ? lay.at[o] : Math.min(lay.at[o], of(x, z)))), inside = (x: number, z: number) => WALL.out - Math.hypot(x, z);
    const field = part(lie.turf, (x, z) => Math.min(inside(x, z), (x < BAY[0] ? 29 : 24.6) - z)), meadow = part(lie.turf, (x, z) => -inside(x, z)), way = part(lie.road, (x, z) => Math.min(z - 4.4, 24.6 - z)), roads = part(lie.road, (x, z) => Math.min(inside(x, z), 4.6 - z)), tracks = part(lie.road, (x, z) => -inside(x, z));

    // ---- the sand, the roads and what is paved: veneers under one printed sheet, what lies inside the wall apart from what lies outside it
    const lowest = rock(LOW, BAY), middle = rock(MIDDLE), high = rock(HIGH), runs = [...roads.over(0), ...tracks.over(0)], paved = [...way.over(0), ...lie.floor.over(-0.3), lowest], hole = (l: Pt[]) => l.slice().reverse(), sheet = new Sheet(scene, "a2rel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet;
    sheet.grain([...lie.coast, ...runs.map(hole), ...paved.map(hole)], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(runs, print, ROAD.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.grain(paved, print, FLAGS.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [11, 47]);
    // the ruts of carts along the roads; the joints of the flags on the way to the stair and on the storeys, and round the floor
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = "rgba(128,86,46,0.2)"; ctx.lineWidth = 0.24;
    for (const run of ROADS) for (const s of [-0.72, 0.72]) {
      ctx.beginPath();
      run.forEach(([x, z], k) => { const [a, b] = run[Math.max(0, k - 1)], [c, e] = run[Math.min(run.length - 1, k + 1)], l = Math.hypot(c - a, e - b) || 1; if (Math.hypot(x, z) > FLOOR.r) ctx[k && Math.hypot(...run[k - 1]) > FLOOR.r ? "lineTo" : "moveTo"](x - ((e - b) / l) * s, z + ((c - a) / l) * s); });
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(88,64,42,0.42)"; ctx.lineWidth = 0.13;
    ctx.beginPath();
    for (const l of paved) { l.forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
    ctx.clip();
    ctx.beginPath();
    for (const [x0, x1, z0, z1, t] of [[-3.1, 3.1, 7.4, 24, 1.2], [-46, 46, 24.4, 51, 1.3]]) for (let z = z0, k = 0; z < z1; z += t, k++) { ctx.moveTo(x0, z); ctx.lineTo(x1, z); for (let x = x0 + 2 * hash(k + x1, 91), j = 0; x < x1; j++, x += 1.4 + 1.2 * hash(k * 40 + j, 92)) { ctx.moveTo(x, z); ctx.lineTo(x, Math.min(z1, z + t)); } }
    for (const [r, r1, n] of [[2.4, 4.3, 16], [4.3, 6.9, 24]]) { ctx.moveTo(r, 0); ctx.arc(0, 0, r, 0, Math.PI * 2); for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); } }
    ctx.stroke();
    ctx.restore();
    sheet.burn(lie.coast, 0.34);
    const tex = sheet.done(), ground = shop.sheeted("ground", tex, SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true }), bank = shop.sheeted("bank", tex, SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35 });
    const sand = under(SAND.stain, GRAIN.light), flags = under(FLAGS.stain, GRAIN.light);
    for (const l of lie.coast) {
      shop.veneer(bank, l, LEVEL.sand, SAND.cut, sand); shop.edge(bank, l, LEVEL.sand + 0.008, 0.42, SAND.cut, sand);
      // (its sides three boards deep, each a hand's breadth in under the last)
      const out = outward(l), thick = (LEVEL.sand - LEVEL.sea + 0.3) / 3;
      for (let k = 0; k < 3; k++) shop.put(wood, sawn(l.map(([x, z], j): Pt => [x - out[j][0] * 0.09 * k, z - out[j][1] * 0.09 * k]), LEVEL.sand - k * thick, LEVEL.sand - (k + 1) * thick), undefined, { tint: bed(k + 1) });
    }
    for (const [paint, lay, board] of [[ground, roads, ROAD], [bank, tracks, ROAD], [ground, way, FLAGS]] as const) {
      shop.drape(paint, lay.surface(0, trod), board.cut, under(board.stain, GRAIN.light));
      for (const l of lay.over(0)) shop.put(wood, sawn(l, trod, LEVEL.sand - 0.1), undefined, { tint: between(BURNT, board.stain, 0.4) });
    }
    shop.drape(ground, lie.floor.surface(-0.3, (x, z) => trod(x, z) + 0.012), FLAGS.cut, flags);
    // the floor's sun, and the key round it: thin stone let into the flags
    const lay = (up: number) => FLOOR.x + foot(0, 0) + up;
    sunburst(shop, wood, FLOOR.x, lay(0.03), FLOOR.z, 2.15, 12, OCHRE, BRICK, OCHRE);
    for (const [r0, r1, tint] of [[2.3, 2.5, SLATE], [4.42, 4.62, BRICK], [6.72, 6.92, BRICK], [7.42, 7.96, SLATE]] as const) shop.put(wood, band(FLOOR.x, lay(0.028), FLOOR.z, r0, r1), undefined, { tint });
    shop.put(wood, keyRing(FLOOR.x, lay(0.03), FLOOR.z, 5.06, 6.28, 21), undefined, { tint: SLATE });

    // ---- the turf, in pieces between the roads: thick boards with the Turned wood sets' own lawn on them, and boards of it on every storey
    const lawn = shop.paint("lawn", rgb(0.47, 0.7, 0.28), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 });
    // (the crests a little sunnier and the hollows a little deeper than the lamp alone makes them)
    const sunny = (g: Geo, foot0 = 0): Geo => { g.c = []; for (let q = 1; q < g.p.length; q += 3) { const t = Math.min(1, Math.max(0, (g.p[q] - foot0) / 2.6)); g.c.push(0.9 + 0.26 * t, 0.94 + 0.14 * t, 1 - 0.12 * t, 1); } return g; };
    // the field is mown in rings about its floor, one a little lighter than the next
    const mown = sunny(field.surface(0.3, hills));
    for (let q = 0, k = 0; q < mown.p.length; q += 3, k += 4) { const t = 1 + 0.08 * Math.max(-1, Math.min(1, 2.6 * Math.sin((Math.hypot(mown.p[q], mown.p[q + 2]) - FLOOR.r) * (Math.PI / 4.6)))); for (let j = 0; j < 3; j++) mown.c![k + j] *= t; }
    shop.put(lawn, mown, undefined, { pick: true });
    shop.put(lawn, sunny(meadow.surface(0.3, hills)));
    rolledEdge(shop, wood, field.over(0), hills, LEVEL.sand - 0.1);
    /** the rolled rim of a board no one can point at */
    const rim = (loops: Pt[][], high: (x: number, z: number) => number, low: number, rail = RAIL, side = SIDE): void => { for (const l of loops) { shop.put(wood, bead(l, [[0.62, 0.02, 1], [0.4, 0.045, 0.94], [0.16, 0.04, 0.7], [0.04, -0.01, 0.42], [0, -0.09, 0.3]], high), undefined, { tint: rail }); shop.put(wood, sawn(l, (x, z) => high(x, z) - 0.08, low), undefined, { tint: side }); } };
    rim(meadow.over(0), hills, LEVEL.sand - 0.1);
    const bedded = (l: Pt[], y: number): void => { const out = outward(l); shop.put(lawn, sunny(cap(l.map(([x, z], k): Pt => [x - out[k][0] * 0.35, z - out[k][1] * 0.35]), y + TURF), y)); rim([l], () => y + TURF, y - 0.05, KERB, KERB.scale(0.8)); };

    // ---- the sea and what sails there, the table, pale mountains behind
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.99, 0.94, 0.82], [0.86, 0.92, 0.9], [0.63, 0.83, 0.92], [0.43, 0.7, 0.89], [0.3, 0.57, 0.82]], cloud: [1, 0.99, 0.95], clouds: 7,
      hills: [{ up: 8.5, rough: 9, colour: [0.74, 0.79, 0.86], steep: true }, { up: 5, rough: 6, colour: [0.62, 0.72, 0.68] }, { up: 2.4, rough: 5, colour: [0.6, 0.7, 0.42], trees: true, leaf: [0.34, 0.5, 0.32] }],
      sea: [{ up: 2.2, colour: [0.52, 0.82, 0.84] }, { up: 0.7, colour: [0.3, 0.68, 0.76] }, { up: -1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, 86, -20, 8, LEVEL.sea);

    // ---- the rock, storey on storey, its flags and its lawns
    for (const [loop, s, from, seed] of [[lowest, LOW, -0.6, 1331], [middle, MIDDLE, LOW.top - 0.2, 1335], [high, HIGH, MIDDLE.top - 0.2, 1339]] as const) {
      heap(shop, wood, [loop], s.top, from, { colour: bed, bed: 0.62, proud: 0.12, seed });
      shop.veneer(ground, loop, s.top, FLAGS.cut, flags); shop.edge(ground, loop, s.top + 0.008, 0.42, FLAGS.cut, flags);
    }
    const edge = CHEEK + 0.4;
    front(shop, wood, LOW, 0, BAY[0], -edge, 1341, true); front(shop, wood, LOW, 0, edge, LOW.half, 1342, true);
    for (const s of [-1, 1]) { const [a, b] = [s * edge, s * MIDDLE.half].sort((p, q) => p - q), [c, d] = [s * edge, s * HIGH.half].sort((p, q) => p - q); front(shop, wood, MIDDLE, LOW.top, a, b, 1345 + s); front(shop, wood, HIGH, MIDDLE.top, c, d, 1348 + s); }
    stairway(shop, wood, lit, foot(0, 24));

    // ---- what stands on it, from the top down: no lower thing hides a higher one from the placing view
    const near = Math.PI, on = (s: Storey, x: number, z: number, ry = near): Matrix => at(x, s.top, z, ry);
    temple(shop, wood, on(HIGH, 0, 40.3), { w: 14.4, d: 11.8, h: 4.4, front: 6, side: 5, seed: 1351, rise: 2, sign: "pawns" });
    for (const s of [-1, 1]) brazier(shop, wood, lit, on(HIGH, s * 9.7, 34.3), 1.5);
    temple(shop, wood, on(MIDDLE, -19, 34.9), { w: 7.8, d: 8.8, h: 3.5, front: 4, side: 4, seed: 1354, sign: "shield" });
    tholos(shop, wood, on(MIDDLE, 19.2, 34.4), { r: 4, h: 3.4, n: 10, seed: 1357 });
    bedded(oblong(-13.6, -4.6, 29.8, 32.9, 0.4), MIDDLE.top); bedded(oblong(4.6, 13.6, 29.8, 32.9, 0.4), MIDDLE.top);
    const gold = pedestal(shop, wood, on(MIDDLE, -9.3, 31.2), 1.35, 1, 1358);
    goddess(shop, wood, at(-9.3, MIDDLE.top + gold, 31.2, near - 0.1), 5.4, GOLDEN);
    treeRing(shop, wood, on(MIDDLE, 9.2, 31.3), 1.4, 0.6, 1359, MARBLES);
    olive(shop, wood, satin, 9.2, MIDDLE.top + 0.4, 31.3, 1.75, 1.5, 1360);
    // the lowest storey: a stoa in its bay, a treasury either side of the stair, a temple and a round monument on the right
    stoa(shop, wood, at(-33.2, foot(-33, 23.9), 26.35, near), { w: 12.2, d: 4.1, h: 2.9, n: 7, seed: 1363, shields: [BRONZE, VERDIGRIS, BRONZE, VERDIGRIS, BRONZE, VERDIGRIS] });
    bedded(oblong(-25.8, -4.6, 25.5, 28.8, 0.4), LOW.top);
    bedded([[4.6, 25.5], [32.6, 25.5], [32.6, 27.4], [37.4, 27.4], [37.4, 25.5], [41.8, 25.5], ...arc(50.1, 32, leaves(50.1, { x: 26.4 }), 8), [26.4, 28.8], [4.6, 28.8]], LOW.top);
    bedded([...arc(50.1, 180 - leaves(50.1, { x: 26.4 }), 143.4, 8), [-26.4, 30]], LOW.top);
    temple(shop, wood, on(LOW, -16.4, 27.1), { w: 4.6, d: 2.9, h: 2.2, front: 4, seed: 1364, steps: 2 });
    temple(shop, wood, on(LOW, 14.8, 27.1), { w: 4.6, d: 2.9, h: 2.2, front: 4, seed: 1365, steps: 2 });
    temple(shop, wood, on(LOW, 30.4, 33.4), { w: 6.4, d: 6.6, h: 3, front: 4, side: 3, seed: 1366, sign: "shield" });
    const drumTop = pedestal(shop, wood, at(35, foot(35, 23.4), 25, near), 1.95, 2.4, 1367, LIME);
    tholos(shop, wood, at(35, foot(35, 23.4) + drumTop, 25, near), { r: 1.35, h: 2, n: 6, seed: 1368, steps: 1, rise: 1.3 });
    for (const [x, z, h] of [[-22.6, 27, 5.4], [-9.8, 27.1, 4.6], [21.6, 27, 5.6], [-30.2, 32.6, 6.6], [-34.6, 32, 5.6], [-29.4, 37.4, 7], [40.2, 27.6, 5.6], [37.6, 31.6, 6.6], [-41, 25.6, 5]]) cypress(shop, satin, x, x === -41 ? foot(x, 24) : LOW.top + TURF, z, h, tone(PINE, x + 90, 0.3), x + 90);
    for (const [x, z, r] of [[25.4, 27.6, 1.2], [9.4, 27, 1.1], [-38.6, 31, 1.3], [37, 36, 1.4]]) olive(shop, wood, satin, x, LOW.top + TURF, z, r, 0.9, x + 200);

    // ---- a thing on every collider of the field
    for (const s of [-1, 1]) {
      const x = s * FIGURES[0], y = foot(x, FIGURES[1], 1.8), up = pedestal(shop, wood, at(x, y, FIGURES[1], near), 1.75, 1.2, 1369 + s);
      (s < 0 ? goddess : hoplite)(shop, wood, at(x, y + up, FIGURES[1], near + s * 0.25), 4.1);
    }
    const jar = pedestal(shop, wood, at(JAR[0], foot(...JAR, 1.8), JAR[1]), 1.8, 0.9, 1371);
    amphora(shop, wood, at(JAR[0], foot(...JAR, 1.8) + jar, JAR[1], 0.6), 2.9);
    for (const [x, z] of [[-45, 5], [45, -5]] as Pt[]) {
      const y = foot(x, z, 2.2);
      treeRing(shop, wood, at(x, y, z), 2.2, 0.5, 1372 + x, MARBLES);
      olive(shop, wood, satin, x, y + 0.36, z, 2.3, CROWN - 0.36, 1373 + x);
    }
    for (const o of layout.obstacles) if (o.type === "cylinder" && o.radius < 0.7) cypress(shop, satin, o.center.x, foot(o.center.x, o.center.z, 0.5), o.center.z, 6 + 1.6 * hash(o.center.x, 7), tone(PINE, o.center.z + 60, 0.3), o.center.x + 60);
    // the ring wall, open where the roads go through: at a gate, and at two little temples with a door on either side
    const HOUSES: Pt[] = [[-47.14, -6.62], [36.46, -30.6]], GATE: Pt = [-16.76, -46.05], turned = ([x, z]: Pt) => Math.atan2(-x, -z), bearing = ([x, z]: Pt) => (Math.atan2(z, x) / DEG + 360) % 360, gaps: Pt[] = [...HOUSES.map((p): Pt => [bearing(p), 3.1]), [bearing(GATE), 5]];
    ringWall(shop, wood, {
      x: 0, z: 0, r: WALL.r, from: 146, to: 389, h: 1.7, d: 1.9, seed: 1374, rock: LIME, top: MARBLES, foot: height, open: (deg) => gaps.some(([a, w]) => Math.abs((deg % 360) - a) < w), pier: 9,
      on: (m, k) => { if (k % 2) shop.put(satin, ballGeo(0.52, 14), at(0, 0.44, 0).multiply(m), { tint: MARBLE }); else amphora(shop, wood, m, 1.5, CLAY, SOOT); },
    });
    HOUSES.forEach((p, k) => temple(shop, wood, at(p[0], foot(...p, 3), p[1], turned(p)), { w: 5.2, d: 4.2, h: 2.7, front: 4, seed: 1375 + k, rear: true, steps: 2 }));
    gateway(shop, wood, at(GATE[0], foot(...GATE, 2), GATE[1], turned(GATE)), 9.2, 2, 3.2, 1378, { rock: LIME, sign: "shield" });

    // ---- outside it: olives and cypresses on the shore, a long ship in the harbour and another under sail
    const grove = (x: number, z: number): number => lie.mead.read(x, z) - 1.4;
    for (let k = 0; k < 90; k++) {
      const a = 360 * hash(k, 71), r = 53.6 + 15 * hash(k, 72), x = Math.cos(a * DEG) * r, z = Math.sin(a * DEG) * r;
      if (grove(x, z) < 0 || lie.road.read(x, z) > -2.4 || (a > 60 && a < 120) || Math.hypot(x - 57, z - 11) < 9.5 || Math.hypot(x + 51.5, z + 33.5) < 9.5) continue;
      const y = hills(x, z), tall = z > -30 && hash(k, 73) < 0.5;
      if (tall) cypress(shop, satin, x, y, z, 4.4 + 2.4 * hash(k, 74), tone(PINE, k, 0.3), k); else olive(shop, wood, satin, x, y, z, 1.1 + 0.6 * hash(k, 75), 0.7, k + 300);
    }
    // a theatre cut into the shore, looking out to sea; rows of vines; the mole with a long ship lying to at it, and the storehouse behind
    theatre(shop, wood, at(58.4, hills(58.4, 11), 11, RIGHT - 0.18), 2.7, 6, 1381, MARBLES);
    vineyard(shop, wood, satin, hills, -51.5, -33.5, 0.62);
    const quay = at(-73, LEVEL.sea - 0.6, -3.4, -0.12), deck = LEVEL.sand - LEVEL.sea + 0.75;
    ashlar(shop, wood, quay, 15, deck, 3.2, 1383, LIME, { course: 0.7 });
    cornice(shop, wood, quay, 15.2, deck, 1.72, 1384, MARBLES, 0.18); cornice(shop, wood, at(0, 0, 0.86).multiply(quay), 15.2, deck + 0.004, 1.72, 1385, MARBLES, 0.18); cornice(shop, wood, at(0, 0, -0.86).multiply(quay), 15.2, deck + 0.002, 1.72, 1386, MARBLES, 0.18);
    for (let k = 0; k < 9; k++) amphora(shop, wood, by(quay, -4.6 + (k % 5) * 0.8 + (k > 4 ? 0.4 : 0), deck + 0.18, k > 4 ? -0.2 : 0.5, k), 1.2, tone(CLAY, k, 0.3));
    storehouse(shop, wood, at(-70.5, LEVEL.sand, -15.4, 0.2));
    trireme(shop, wood, satin, -74.6, LEVEL.sea, 1.6, 15, Math.PI - 0.12, { bare: true });
    trireme(shop, wood, satin, 86, LEVEL.sea, 34, 17, 2.7, {});
    trireme(shop, wood, satin, 40, LEVEL.sea, 84, 14, 0.3, { sail: stain(0.95, 0.78, 0.5) });
    for (const [x, z, r, h, seed] of [[-60, 40, 2.6, 2.4, 1], [66, -42, 2.4, 2, 2], [-64, -40, 2.2, 1.6, 3], [70, 26, 2.8, 2.6, 4]]) boardRock(shop, wood, x, LEVEL.sand, z, r, h, stain(0.7, 0.6, 0.46), stain(0.88, 0.79, 0.63), seed + 40);

    finishSet(shop, house);
    return undo;
  },
};

export default design;
export { ground } from "../land/ancient_2";
