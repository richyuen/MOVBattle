// The old dynasty's pleasure garden as the campaign's map would have it: a board of jade turf that rolls up into a hill at every corner, canals cut down
// through it with blue boards for water, red bridges over them, and a pagoda standing in the great pool behind a paved court with a well in it. Pines are
// trained into clouds, blossom hangs over the paths, two pairs of great rocks stand in raked gravel behind their gates, and pillars of rock out at sea.
// Layout (kept): the colliders, the water and the well come from map/tabs/dynasty.ts, the same list the Turned wood set dresses (wood/maps/dynasty.ts).
// Only the ground's height is this look's own (relief/land/dynasty.ts).
import type { Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, cap, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { RIGHT, by, strut, tone } from "../joinery";
import { COURT, CROSSINGS, FALL, GRAVEL, GRID, LEVEL, LINES, OUTLETS, PAGODA, PIT, STAIR, inland, land } from "../land/dynasty";
import { Lay, noise, within } from "../lay";
import { courses, stones } from "../masonry";
import { GILT, JADE, LACQUER, bamboo, barge, blossom, carp, cascade, cloudPine, lanternFence, lotus, pagoda, pillar, stoneLantern, torii } from "../pavilion";
import { BURNT, ballTree, boardRock, sawnBoard, sawnRound } from "../scenery";
import { boardBridge, eased, heap, oblong, prism, steps } from "../storeys";
import { GRAIN, SPAN, cut, dugEdge, finishSet, fleet, footing, landGrain, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** The lamp stands before the garden and to its left, a morning's, so that the pagoda's front is lit */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.93, 0.8), lampPower: 1.3, fill: rgb(0.88, 0.96, 1.08), fillPower: 0.64, sun: { up: 40, turn: 152 } };
const ROCK = { stain: stain(0.8, 0.75, 0.65), cut: cut(-0.35, 1.15, [0, 0], 70) }, PATH = { stain: stain(0.93, 0.85, 0.69), cut: cut(0.25, 1.2, [0, 0], 80) }, GRIT = { stain: stain(0.97, 0.94, 0.87), cut: cut(1.3, 1.6, [0, 0], 60) };
/** The canals' water, a shade deeper than the shallows of the sea */
const CANAL = [stain(0.24, 0.62, 0.71), stain(0.34, 0.74, 0.79), stain(0.5, 0.83, 0.84)];
const FRONT = Math.PI;

const SLATE: [Color3, Color3] = [stain(0.46, 0.5, 0.52), stain(0.72, 0.74, 0.71)], ASHLAR = stones(stain(0.68, 0.66, 0.61), stain(0.88, 0.85, 0.77)), MOSS = stain(0.36, 0.56, 0.34);
const PINE = stain(0.2, 0.47, 0.35), LEAF = stain(0.4, 0.66, 0.38), LIME = stain(0.66, 0.79, 0.4), MAPLE = stain(0.9, 0.55, 0.26), PINK = stain(0.96, 0.66, 0.72), WHITE = stain(0.99, 0.93, 0.91), WALL = stain(0.96, 0.91, 0.79), INK = stain(0.13, 0.15, 0.2);

// ---- the court and its well ------------------------------------------------------------------------------------------------------------

/** The court: flags in bands about the well, their joints running in to its middle, and the well itself, sunk dark into the board */
function court(shop: ReliefShop, wood: Paint): void {
  const bands: Array<[number, number, number, (k: number) => Color3]> = [
    [COURT, 6.45, 10, (k) => tone(stain(0.66, 0.65, 0.62), k, 0.2)], [6.45, 6.2, 1, () => LACQUER], [6.2, 5.1, 9, (k) => tone(stain(0.93, 0.88, 0.77), k, 0.16)], [5.1, 4.86, 1, () => JADE], [4.86, 3.7, 7, (k) => tone(k % 2 ? stain(0.9, 0.82, 0.67) : stain(0.82, 0.8, 0.73), k + 40, 0.12)], [3.7, 3.44, 1, () => GILT],
  ];
  shop.put(wood, cap(oblong(-COURT, COURT, -COURT, -PIT, 0.01), -0.03), undefined, { tint: BURNT, pick: true });
  for (const [x0, x1, z0, z1] of [[-COURT, COURT, PIT, COURT], [-COURT, -PIT, -PIT, PIT], [PIT, COURT, -PIT, PIT]]) shop.put(wood, cap(oblong(x0, x1, z0, z1, 0.01), -0.03), undefined, { tint: BURNT, pick: true });
  for (let s = 0; s < 4; s++) {
    const m = at(0, 0, 0, s * 90 * DEG);
    bands.forEach(([a, b, n, paint], j) => {
      for (let k = 0; k < n; k++) {
        const u = -1 + (2 * k) / n, v = -1 + (2 * (k + 1)) / n, g = 0.025;
        shop.put(wood, cap([[u * b + g, b + g], [v * b - g, b + g], [v * a - g, a - g], [u * a + g, a - g]], 0), m, { tint: paint(s * 20 + j * 7 + k), pick: true });
      }
    });
    // the well's kerb
    for (let k = 0; k < 4; k++) shop.put(wood, box(1.72, 0.14, 0.44), at((k - 1.5) * 1.72, 0, PIT + 0.2).multiply(m), { tint: ASHLAR(s * 7 + k), pick: true });
  }
  shop.put(wood, sawn(oblong(-COURT, COURT, -COURT, COURT, 0.02), 0, LEVEL.water - 0.1), undefined, { tint: stain(0.6, 0.56, 0.5), pick: true });
  const well = [oblong(-PIT, PIT, -PIT, PIT, 0.05)], deep = LEVEL.sea + 0.12;
  heap(shop, wood, well, 0.12, deep, { colour: (k) => between(INK, stain(0.62, 0.62, 0.6), Math.min(1, 0.06 + (k / 5) ** 1.6)), bed: 0.52, proud: 0.05, seed: 1605, hole: true });
  shop.put(wood, cap(well[0], deep), undefined, { tint: stain(0.06, 0.07, 0.11) });
}

/** One of the four stairs, from the low lawns up onto a hill: ten treads of stone between two strings, a lantern post at the foot of each */
function stair(shop: ReliefShop, wood: Paint, x: number, side: number, seed: number): void {
  const m = at(x, 0, side * STAIR.from, side > 0 ? FRONT : 0), run = STAIR.to - STAIR.from, { low, hill } = LEVEL;
  steps(shop, wood, m, STAIR.half * 2, low, hill, run, stain(0.9, 0.85, 0.74), seed, { rise: (hill - low) / STAIR.treads, pick: true });
  for (let k = 0; k < STAIR.treads; k++) shop.put(wood, box(STAIR.half * 2, 0.07, 0.07), by(m, 0, low + ((k + 1) * (hill - low)) / STAIR.treads - 0.09, -(k * run) / STAIR.treads + 0.01), { tint: stain(0.52, 0.47, 0.4) });
  // the way up the middle that no one but the emperor was carried over: a ramp of carved stone
  const line = (t: number, over: number): Pt => [t * run, low + t * (hill - low) + over];
  for (const [w, over, a, b, tint] of [[2.1, 0.17, -0.02, 1.01, stain(0.7, 0.68, 0.62)], ...[0, 1, 2, 3].map((k): [number, number, number, number, Color3] => [1.6, 0.21, 0.03 + k * 0.24, 0.24 + k * 0.24, k % 2 ? JADE : stain(0.86, 0.72, 0.46)])] as Array<[number, number, number, number, Color3]>) prism(shop, wood, by(m, 0, 0, 0, -RIGHT), [line(a, -0.3), line(b, -0.3), line(b, over), line(a, over)], w, tint, { scorch: 0.03 });
  for (const s of [-1, 1]) {
    prism(shop, wood, by(m, s * (STAIR.half + 0.18), 0, 0, -RIGHT), [[-0.5, low - 0.6], [run + 0.6, low - 0.6], [run + 0.6, hill + 0.24], [run + 0.05, hill + 0.26], [0.1, low + 0.3], [-0.5, low + 0.28]], 0.42, ASHLAR(seed + s));
    for (const [out, y] of [[0.25, low + 0.25], [-run - 0.3, hill + 0.22]]) { shop.put(wood, box(0.5, 0.62, 0.5), by(m, s * (STAIR.half + 0.18), y - 0.2, out), { tint: ASHLAR(seed + s * 3 + 9) }); shop.put(wood, turn(new Profile([[0, 0.18], [0.12, 0.25], [0.34, 0.16], [0.46, 0]]), 10, 1), by(m, s * (STAIR.half + 0.18), y + 0.42, out), { tint: GILT }); }
  }
}

/** The pagoda on its platform of stone, half of it standing in the pool, a stair down to the court */
function tower(shop: ReliefShop, wood: Paint, lit: Paint): void {
  const { x, z, half, high } = PAGODA, foot = LEVEL.water - 0.1, m = at(x, foot, z, FRONT), tall = high - foot;
  courses(shop, wood, m, half * 2 - 0.3, tall, half * 2 - 0.3, 1610, undefined, ASHLAR);
  shop.put(wood, box(half * 2 + 0.1, 0.2, half * 2 + 0.1), at(0, tall - 0.02, 0).multiply(m), { tint: stain(0.88, 0.83, 0.72) });
  shop.put(wood, box(half * 2 - 0.9, 0.06, half * 2 - 0.9), at(0, tall + 0.18, 0).multiply(m), { tint: tone(stain(0.78, 0.58, 0.38), 4) });
  // the rail round it, open at the stair
  const gate = 2.7, rail = half - 0.35, up = tall + 0.18;
  for (let s = 0; s < 4; s++) {
    const f = at(0, up, 0, s * 90 * DEG).multiply(m), runs: Pt[] = s ? [[-rail, rail]] : [[-rail, -gate], [gate, rail]];
    for (const [a, b] of runs) {
      const n = Math.max(1, Math.round((b - a) / 1.9));
      for (let k = 0; k <= n; k++) { const u = a + ((b - a) * k) / n; shop.put(wood, box(0.24, 1.02, 0.24), by(f, u, 0, rail), { tint: tone(LACQUER, k + s * 9, 0.16) }); shop.put(wood, ballGeo(0.15, 8), by(f, u, 1.12, rail), { tint: GILT }); }
      for (const [v, t] of [[0.78, 0.13], [0.36, 0.1]]) shop.put(wood, box(b - a, t, 0.12), by(f, (a + b) / 2, v, rail), { tint: LACQUER });
    }
  }
  // the stair to the court, between two walls of stone
  const run = 4.5, s0 = at(0, 0, z - half - run, FRONT);
  courses(shop, wood, at(0, foot, z - half - run / 2, FRONT), gate * 2 - 0.5, -foot, run, 1620, undefined, ASHLAR);
  steps(shop, wood, s0, gate * 2, 0, high, run, stain(0.92, 0.87, 0.76), 1621, { rise: 0.3 });
  for (const s of [-1, 1]) {
    prism(shop, wood, by(s0, s * (gate + 0.28), 0, 0, -RIGHT), [[0, foot], [run, foot], [run, high + 0.5], [run - 0.5, high + 0.5], [0.55, 0.62], [0, 0.62]], 0.56, ASHLAR(31 + s));
    stoneLantern(shop, wood, lit, by(s0, s * (gate + 0.28), 0.55, -0.3), 1.7, stain(0.84, 0.81, 0.74), 32 + s);
  }
  pagoda(shop, wood, at(x, high + 0.2, z, FRONT), [{ half: 4.5, tall: 3.5, eave: 7.1, rise: 2.1 }, { half: 3.3, tall: 2.6, eave: 5.5, rise: 1.8 }, { half: 2.2, tall: 2.2, eave: 4.1, rise: 2.7 }], { wall: WALL, post: LACQUER, roof: JADE, ridge: GILT, seed: 1625 });
}

// ---- the set ----------------------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "dyrel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land(), { hx, hz, step } = GRID;
    /** boards and blocks show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.42), { rough: 0.3, glow: 0.9 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = step; plan.shade = 1.8; }

    // ---- the rock, the paths and the gravel: veneers under one printed sheet
    const hills = (x: number, z: number) => lie.hills.read(x, z), bed = (x: number, z: number) => hills(x, z) - LEVEL.path, grit = (x: number, z: number) => bed(x, z) - 0.05;
    const shore = lie.shore.over(0), paths = lie.path.over(0), beds = lie.gravel.over(-0.3), foot = LEVEL.water - 0.1, hole = (l: Pt[]) => l.slice().reverse();
    // (what shows of it, and what lies under a crack between two boards; well back from a canal's walls, but where the outlets are cut through the bare rock)
    const ledge = new Lay(hx, hz, step, (_x, z, o) => Math.min(lie.shore.at[o], -lie.dug.at[o] + (z < FALL + 5 ? 0.05 : -0.5), 1.3 - Math.max(lie.turf.at[o], lie.path.at[o], lie.gravel.at[o])));
    const sheet = new Sheet(scene, "dyrel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet, trace = (loops: Pt[][]): void => { ctx.beginPath(); for (const l of loops) { l.forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); } };
    sheet.grain([...shore, ...paths.map(hole), ...beds.map(hole)], print, ROCK.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(paths, print, PATH.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    // the paths' flags: joints across them, and one along the middle of every other pair
    ctx.save();
    trace(paths); ctx.clip();
    ctx.strokeStyle = "rgba(92,66,40,0.5)"; ctx.lineWidth = 0.12;
    ctx.beginPath();
    for (const run of LINES) {
      let gone = 0, next = 0, n = 0;
      for (let k = 1; k < run.length; k++) {
        const [a, b] = run[k - 1], [c, e] = run[k], l = Math.hypot(c - a, e - b), u = (c - a) / l, v = (e - b) / l;
        for (; next < gone + l; next += 0.95 + 0.5 * hash(n, 71), n++) { const t = next - gone, x = a + u * t, z = b + v * t, w = 0.7 * (hash(n, 72) - 0.5); ctx.moveTo(x - v * 2.4, z + u * 2.4); ctx.lineTo(x + v * 2.4, z - u * 2.4); if (n % 2) { ctx.moveTo(x - v * w, z + u * w); ctx.lineTo(x - v * w + u * 1.15, z + u * w + v * 1.15); } }
        gone += l;
      }
    }
    ctx.stroke();
    ctx.restore();
    // the gravel as it is raked: in rings about each rock, straight across elsewhere
    const rocks = layout.obstacles.filter((o) => o.type === "cylinder" && o.radius > 1).map((o) => [o.center.x, o.center.z, (o as { radius: number }).radius] as const).filter(([x, z]) => lie.gravel.read(x, z) > -0.5);
    const rake = (path: () => void): void => { for (const [dx, colour] of [[0, "rgba(120,100,74,0.42)"], [0.13, "rgba(255,255,255,0.5)"]] as const) { ctx.save(); ctx.translate(dx * 0.7, -dx); ctx.strokeStyle = colour; ctx.lineWidth = 0.13; ctx.beginPath(); path(); ctx.stroke(); ctx.restore(); } };
    ctx.save();
    trace(beds); ctx.clip();
    for (const [x, z, u, v] of GRAVEL) rake(() => { for (let k = -v - 3; k < v + 3; k += 0.46) { ctx.moveTo(x - u - 3, z + k); ctx.lineTo(x + u + 3, z + k); } });
    ctx.fillStyle = "rgb(219,219,219)";
    for (const [x, z, r] of rocks) { ctx.beginPath(); ctx.arc(x, z, r + 1.75, 0, Math.PI * 2); ctx.fill(); }
    for (const [x, z, r] of rocks) rake(() => { for (let k = 0; k < 4; k++) { ctx.moveTo(x + r + 0.4 + k * 0.45, z); ctx.arc(x, z, r + 0.4 + k * 0.45, 0, Math.PI * 2); } });
    ctx.restore();
    sheet.burn(shore, 0.36);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true }), rock = under(ROCK.stain, GRAIN.light);
    shop.drape(ground, ledge.surface(0, () => LEVEL.rock), ROCK.cut, rock);
    for (const l of shore) shop.edge(ground, l, LEVEL.rock + 0.008, 0.42, ROCK.cut, rock);
    heap(shop, wood, shore, (x, z) => (lie.canal.read(x, z) > -0.4 ? LEVEL.water - 0.02 : LEVEL.rock), LEVEL.sea - 0.4, { colour: (k) => tone([stain(0.6, 0.55, 0.48), stain(0.73, 0.67, 0.57), stain(0.54, 0.5, 0.46), stain(0.7, 0.63, 0.55)][k % 4], k, 0.14), bed: 0.62, proud: 0.12, seed: 1601 });
    shop.drape(ground, lie.path.surface(0, bed), PATH.cut, under(PATH.stain, GRAIN.light));
    for (const l of paths) shop.put(wood, sawn(l, bed, foot), undefined, { tint: between(BURNT, PATH.stain, 0.4), pick: true });
    shop.drape(ground, lie.gravel.surface(-0.3, grit), GRIT.cut, under(GRIT.stain));

    // ---- the turf, in pieces between the paths: thick boards with the Turned wood sets' own lawn on them
    const lawn = shop.paint("lawn", rgb(0.44, 0.69, 0.35), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), top: Geo = lie.turf.surface(0.1, hills);
    // the crests a little sunnier and the hollows a little deeper than the lamp alone makes them
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, top.p[q] / 3)); top.c.push(0.86 + 0.32 * t, 0.92 + 0.16 * t, 1 - 0.1 * t, 1); }
    shop.put(lawn, top, undefined, { pick: true });
    const pieces = lie.turf.over(0);
    rolledEdge(shop, wood, pieces, hills, foot);
    // (what lies wholly within one of them, canal or gravel, is a hole in it, and its outline runs round what is not turf)
    dugEdge(shop, wood, new Lay(hx, hz, step, (_x, _z, o) => -lie.turf.at[o]).over(0).filter((l) => pieces.some((t) => l.every(([x, z]) => within(t, x, z)))), hills, () => foot);

    // ---- the sea and what sails there, the table, a country of pillars behind
    const sea = seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.98, 0.93, 0.8], [0.86, 0.92, 0.86], [0.66, 0.85, 0.86], [0.5, 0.75, 0.83], [0.38, 0.64, 0.78]], cloud: [1, 0.98, 0.93], clouds: 7,
      hills: [{ up: 9.5, rough: 12, colour: [0.68, 0.81, 0.82], steep: true }, { up: 7, rough: 10, colour: [0.5, 0.7, 0.69], steep: true }, { up: 3.2, rough: 5.5, colour: [0.44, 0.65, 0.48], trees: true }],
      sea: [{ up: 2.4, colour: [0.5, 0.8, 0.84] }, { up: 0.8, colour: [0.3, 0.66, 0.76] }, { up: -1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, 80, -22, 8, LEVEL.sea);
    const OCHRE = stain(0.9, 0.62, 0.28);
    fleet(shop, wood, satin, LEVEL.sea, [[-6, -62, 0.2, 7.5, 0.2, OCHRE], [-86, -6, 0.2, 9, 0.7, OCHRE], [84, 36, 0.3, 8, 2.7, stain(0.97, 0.88, 0.66)]]);

    // ---- the canals: the same blue boards, let down into the turf, and over the island's edge at two places
    const flow = new Lay(hx, hz, step, (_x, _z, o) => Math.min(lie.canal.at[o], lie.shore.at[o])), swell = { ...cut(0.06, 1.8, [0, 0], 170), sway: 1.2 };
    for (const l of flow.over(-0.25)) shop.veneer(sea, l, LEVEL.water, swell, under(CANAL[0]));
    for (const x of OUTLETS) cascade(shop, satin, satin, at(x, LEVEL.water + 0.02, FALL + 0.15, FRONT), 2.7, LEVEL.water - LEVEL.sea, CANAL, 1640 + x);

    // ---- what the men walk on beside the ground
    court(shop, wood);
    tower(shop, wood, lit);
    CROSSINGS.forEach((c, k) => {
      const flat = c.half < 3, a = c.deck(-c.half), b = c.deck(c.half);
      if (c.slab) { for (const s of [-1, 1]) shop.put(wood, eased(c.half + 0.1, 0.3, c.wide * 2 + 0.1, 0.06), at(c.x + s * (c.half + 0.12) * 0.5, a - 0.3, c.z), { tint: ASHLAR(k * 3 + s), pick: true }); return; }
      boardBridge(shop, wood, c.x, c.z, { half: c.half, wide: c.wide, deck: c.deck, foot: Math.min(a, b) - 0.35, clear: flat ? 0.12 : Math.max(0.3, c.deck(0) - Math.min(a, b) + 0.05), way: c.way, board: stain(0.86, 0.6, 0.36), beam: LACQUER, posts: flat ? 2 : 5, rail: flat ? 0.7 : 1.05, seed: 1650 + k * 9, pick: true });
    });
    for (const x of [-STAIR.x, STAIR.x]) for (const s of [-1, 1]) stair(shop, wood, x, s, 1700 + x + s * 3);

    // the landing before the court, its boat, and stones let into the turf from each stair to the paths
    for (let k = 0; k < 9; k++) shop.put(wood, eased(0.6, 0.24, 2.6, 0.04), at((k - 4) * 0.62, -0.2, -18.35), { tint: tone(stain(0.84, 0.6, 0.36), k + 60, 0.3), pick: true });
    for (const x of [-2.6, 2.9]) { strut(shop, wood, at(0, 0, 0), [-x, LEVEL.water - 0.1, -16.75], [-x, 0.95, -16.75], 0.3, LACQUER, 9); shop.put(wood, ballGeo(0.2, 10), at(x, 1.02, -16.75), { tint: GILT }); }
    barge(shop, wood, at(1.9, LEVEL.water - 0.05, -14.9, FRONT + 0.08), 6.6, LACQUER, JADE, 1690);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [z0, z1, bend] of [[3.2, 12.4, 0.8], [19.2, 37.4, 1.7]]) for (let t = 0, j = 0; ; j++, t += 1.32) {
      if (t > z1 - z0) break;
      const x = sx * (STAIR.x + bend * Math.sin((t / (z1 - z0)) * Math.PI * 2) + (hash(j, 77) - 0.5) * 0.3), z = sz * (z0 + t);
      if (lie.turf.read(x, z) > 0.95) sawnBoard(shop, wood, sawnRound(x, z, 0.52 + 0.12 * hash(j + sx * 7 + sz * 3, 78), 0.16, j + sx * 9 + sz * 5, 11), hills(x, z) + 0.07, 0.3, tone(stain(0.84, 0.8, 0.72), j + sx + sz * 4, 0.2), 0.05);
    }

    // ---- a thing on every collider
    const { low } = footing(shop, wood, height), rows: Array<Array<[number, number]>> = [[], [], [], []], kept: Array<[number, number, number]> = [];
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (o.type === "box" || (lie.shore.read(x, z) < 0 && Math.hypot(x, z) > 60)) return; // the pagoda; and the far ridges stand off the set
      const r = o.radius, y = low(x, z, r * 0.8), is = (q: number) => Math.abs(r - q) < 0.006;
      if (Math.abs(x) < PAGODA.half && Math.abs(z - PAGODA.z) < PAGODA.half) return;
      // (the old map has small colliders inside great ones: what stands on the great one covers both)
      if (r < 1.05 && layout.obstacles.some((q) => q.type === "cylinder" && q.radius > 1.05 && Math.hypot(q.center.x - x, q.center.z - z) < q.radius - 0.1)) return;
      kept.push([x, z, r + 2.4]);
      if (r > 1.2) {
        const wet = lie.canal.read(x, z) > 0;
        boardRock(shop, wood, x, y, z, r + 0.12, r * (r > 2.8 ? 1.9 : r > 2.3 ? 1.45 : 1.15), SLATE[0], SLATE[1], k + 3);
        if (wet || r > 2.8) ballTree(shop, satin, x + r * 0.2, y + r * (r > 2.8 ? 1.8 : 1.05), z + r * 0.1, r * 0.36, 0.1, MOSS, k);
      } else if (is(0.62)) rows[x < -30 ? 0 : x > 30 ? 1 : z < 0 ? 2 : 3].push([x, z]);
      else if (is(0.6)) stoneLantern(shop, wood, lit, at(x, y, z, FRONT), 2.5, stain(0.8, 0.79, 0.74), k);
      else if (is(0.28)) stoneLantern(shop, wood, lit, at(x, y, z, FRONT), 1.7, stain(0.84, 0.81, 0.74), k);
      else if (is(0.36)) return; // a gate's posts
      else if (is(0.9)) {
        const field = Math.abs(z) < 28 && Math.abs(x) < 42;
        if (field) cloudPine(shop, satin, x, y, z, 5.4 + 0.8 * hash(k, 5), PINE, k, 2.35);
        else blossom(shop, satin, x, y, z, 6 + 1.2 * hash(k, 5), PINK, hash(k, 6) < 0.4 ? WHITE : stain(0.99, 0.82, 0.85), k, 2.2);
      } else for (let j = 0; j < 3; j++) ballTree(shop, satin, x + (j - 1) * 0.42, y - 0.1, z + (j % 2) * 0.3, 0.46 + 0.16 * hash(k, j + 7), 0, j === 1 ? tone(PINK, k, 0.2) : tone(LEAF, k + j, 0.3), k + j);
    });
    for (const [n, row] of rows.entries()) { row.sort((a, b) => (n < 2 ? a[1] - b[1] : a[0] - b[0])); lanternFence(shop, wood, lit, row.map(([x, z]) => { const y = hills(x, z); return [x, y, z, Math.max(0, y - height(x, z))]; }), LACQUER, JADE, 1720 + n * 30); }
    for (const [x, z] of [[-43, 28], [40, -33]]) torii(shop, wood, at(x, low(x, z, 2.6), z, FRONT), 2.7, 5.2, LACQUER);

    // ---- on the water, and off the field
    for (const [x, z, n, w] of [[-12.4, 15.2, 6, 1.5], [12.6, 15.4, 5, 1.2], [-17.6, 9.4, 7, 1.6], [9, -14.8, 8, 1.8], [33.6, 14.6, 6, 1.5], [-33.6, -9.2, 6, 1.4], [-34, -21, 4, 1.1], [34, 20.5, 4, 1.1], [15.4, -8.6, 5, 1.3]] as const) lotus(shop, wood, satin, x, LEVEL.water, z, n, w, PINK, 1740 + n + x);
    for (const [x, z, way, k] of [[6.2, -9.4, 0.4, 0], [7.4, -10.6, 2.9, 1], [-8.4, 4.4, 1.4, 0], [8.4, -4.6, 4.4, 1], [-15.8, 11.4, 0.2, 1], [33.4, 9.4, 1.9, 0], [-33.8, -13.6, 5, 1], [13, 11.2, 2.2, 0], [-34, -31.8, 1.7, 0], [17, -31.4, 1.4, 1]] as const) carp(shop, wood, x, LEVEL.water, z, 1.25, way, k ? stain(0.95, 0.55, 0.25) : stain(0.99, 0.95, 0.9), k ? WHITE : stain(0.93, 0.5, 0.24));
    const house2 = (x: number, z: number, way: number, seed: number): void => {
      const y = low(x, z, 3), m = at(x, y, z, way);
      courses(shop, wood, at(0, -0.6, 0).multiply(m), 6.4, 1.3, 6.4, seed, undefined, ASHLAR);
      steps(shop, wood, by(m, 0, 0, 4.4), 2, 0, 0.7, 1.2, stain(0.9, 0.85, 0.74), seed, { rise: 0.24 });
      pagoda(shop, wood, at(0, 0.7, 0).multiply(m), [{ half: 2.3, tall: 2.6, eave: 4.3, rise: 2.7 }], { wall: WALL, post: LACQUER, roof: JADE, ridge: GILT, seed });
      kept.push([x, z, 6.2]);
    };
    house2(-57, 44, FRONT + 0.5, 1761);
    house2(58.5, -20, FRONT - 0.4, 1767);
    for (const [x, z, r, h, seed] of [[56, 48, 4.6, 14, 1], [63.5, 42.5, 3.2, 9.5, 2], [48.5, 53, 3, 8, 3], [-31, 58.5, 3.4, 9.5, 4], [30, 59.5, 3.6, 11, 5], [-82, 22, 3.2, 12, 6], [-79, 17.5, 2, 6.5, 7], [83, 6, 3, 10.5, 8], [-78, -30, 2.6, 8, 9], [76, 64, 3, 11, 10], [-74, 66, 3, 12, 11], [62, 30, 2, 5, 12]] as const) { pillar(shop, wood, satin, x, low(x, z, r * 0.6), z, r, h, SLATE, MOSS, 1780 + seed * 7); kept.push([x, z, r + 1.8]); }
    for (let j = -17; j <= 17; j++) for (let i = -19; i <= 19; i++) {
      const s = 5000 + j * 50 + i, x = i * 4 + (hash(s, 1) - 0.5) * 2.6, z = j * 4 + (hash(s, 2) - 0.5) * 2.6, thick = noise(x * 0.075 + 5, z * 0.075, 1639);
      // (off the field and clear of every board's edge)
      if ((Math.abs(x) < 47.5 && z > -45 && z < 37) || thick < 0.38 || lie.turf.read(x, z) < 1.3 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      const zone = Math.abs(x) < 65 && Math.abs(z) < 34, y = height(x, z), a = hash(s, 41), c = hash(s, 43), b = noise(x * 0.1, z * 0.1, 1640);
      // where men may be set down nothing hangs low, and it stands thin
      if (zone && a < 0.55) continue;
      const front = z < -34;
      if (!zone && b < 0.34) bamboo(shop, satin, x, y, z, 6, front ? 3.4 : 5.4 + a, LEAF, s);
      else if (b < 0.56) cloudPine(shop, satin, x, y, z, (front ? 3.8 : 5.4) + a * 1.4, tone(PINE, s, 0.2), s, zone ? 2.4 : 1.2);
      else if (b > 0.7) blossom(shop, satin, x, y, z, (front ? 4 : 5.6) + a * 1.4, PINK, c < 0.5 ? WHITE : stain(0.99, 0.82, 0.85), s, zone ? 2.2 : 1.2);
      else ballTree(shop, satin, x, y, z, 1.3 + a * 0.7, zone ? 2 : 0.7, c < 0.42 ? tone(MAPLE, s, 0.2) : between(LEAF, LIME, c), s);
    }
    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/dynasty";
