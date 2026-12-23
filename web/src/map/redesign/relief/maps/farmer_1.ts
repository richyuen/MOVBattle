// The river farm as the campaign's map would have it, at the height of summer: a green country parted by its river, every field a piece of its own laid on the
// turf. The river springs from rocks at the back, runs under a humped bridge of stone and through the mill's wheel, and falls off the front shore into the sea.
// Layout (kept): the colliders and the water come from map/tabs/farmer_1.ts, the same list the Turned wood set dresses (wood/maps/farmer_1.ts). Only the
// ground's height is this look's own (relief/land/farmer_1.ts): it rolls, and carries the map's own hump over the bridge.
import { Color3, type Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { GROUND, floorBeingLaid } from "../../../../render/floor";
import { WORKSHOP_DAY, at, ballGeo, cap, hash, housePaints, rgb, room, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import {
  CLAY, FIELDSTONE, TEAL, WHITE, appleTree, barn, beacon, boarded, cabbage, cottage, duck, fall, hayCart, haystack, hedge, millWheel, pier, poplar, pumpkin, punt, ridge, rolls, rowsOf, sacks, scarecrow, sheep, signpost, skep, stoneBridge, sunflower,
  windmill,
} from "../farmyard";
import { BROWN, CREAM, HONEY, RIGHT, by, cask, door, pane, pitched, standing, strut, tone, well } from "../joinery";
import { Lay, ease, noise } from "../lay";
import { BRIDGE, FIELDS, GRID, LEVEL, LINES, MILL, POOL, RIVER, SKIRT, deckAt, dry, inField, inland, land, oval, riverAt } from "../land/farmer_1";
import { coping, courses, roundTower } from "../masonry";
import { BURNT, ballTree, boardRock, firTree, sawnBoard, sawnRound } from "../scenery";
import { oblong } from "../storeys";
import { BLUE, GRAIN, RAIL, SPAN, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** A high summer's lamp, over one's left shoulder: the river's banks and the mill's walls are lit, and shades fall short */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.92, 0.77), lampPower: 1.32, fill: rgb(0.88, 0.95, 1.1), fillPower: 0.66, sun: { up: 40, turn: 150 } };
const SAND = { stain: stain(0.93, 0.81, 0.54), cut: cut(-0.35, 1.15, [0, 0], 70) }, EARTH = { stain: stain(0.7, 0.5, 0.3), cut: cut(-0.2, 1.3, [10, 0], 90) }, ROAD = { stain: stain(0.92, 0.77, 0.53), cut: cut(0.25, 1.2, [0, 0], 80) };
const WATER = { stain: BLUE[1], cut: cut(Math.PI / 2, 1.5, [0, 0], 60) }, LOAM = { stain: stain(0.55, 0.36, 0.22), cut: cut(1.5, 1.1, [0, 0], 60) };

const LIME = stain(0.68, 0.81, 0.36), GRASS = stain(0.42, 0.66, 0.29), DEEP = stain(0.25, 0.5, 0.26), PINE = stain(0.17, 0.46, 0.3), APPLE = stain(0.86, 0.34, 0.22), PEAR = stain(0.95, 0.78, 0.3), DENIM = stain(0.45, 0.5, 0.46), PLUM = stain(0.56, 0.36, 0.56);
const ROCK = [stain(0.55, 0.51, 0.47), stain(0.83, 0.78, 0.7)] as const;
/** The meadow being mown, its hay lying in swaths about the cart */
const MOWN = { x: 38, z: -23.5, hx: 9.5, hz: 8.5, turn: -0.5 };
/** Where crowns begin over ground men walk on, m: over their heads, so that no one is lost in the wood (relief/maps/tribal_hills.ts) */
const CROWN = 2.05;

/** A house of the mill on its quay of stone, its gable toward one: stone below and boards over that, its door before it and windows on the river's side (`river`: 1 to one's right, -1 to one's left) */
function millHouse(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, x: number, y: number, z: number, river: 1 | -1, seed: number, look: { low: number; up: number; board: Color3 }): void {
  const w = 7.2, d = 8.2, { low, up, board } = look, rise = 2.7, quay = 0.55, front = at(x, y, z, Math.PI), m = at(0, quay + 0.06, 0).multiply(front), rear = at(0, 0, 0, Math.PI).multiply(m), top = low + up;
  courses(shop, wood, at(0, -1, 0).multiply(front), MILL.hx * 2 - 0.2, quay + 1, MILL.hz * 2 - 0.2, seed + 2, undefined, FIELDSTONE);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) sawnBoard(shop, wood, oblong(x - MILL.hx + (i / 6) * MILL.hx * 2 + 0.03, x - MILL.hx + ((i + 1) / 6) * MILL.hx * 2 - 0.03, z - MILL.hz + (j / 7) * MILL.hz * 2 + 0.03, z - MILL.hz + ((j + 1) / 7) * MILL.hz * 2 - 0.03, 0.12), y + quay + 0.08 + 0.02 * hash(seed + j * 7 + i, 1), 0.14, FIELDSTONE(seed + j * 7 + i), 0.05);
  courses(shop, wood, m, w + 0.16, low, d + 0.16, seed, undefined, FIELDSTONE);
  boarded(shop, wood, at(0, low, 0).multiply(m), w, up, d, board, seed);
  for (const f of [m, rear]) {
    standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, rise]], 0.18, tone(board, seed, 0.1), by(f, 0, top, d / 2 + 0.03));
    for (const u of [-w / 2 + 0.06, w / 2 - 0.06]) strut(shop, wood, f, [u, low, d / 2 + 0.05], [u, top, d / 2 + 0.05], 0.22, CREAM);
    strut(shop, wood, f, [-w / 2, top, d / 2 + 0.08], [w / 2, top, d / 2 + 0.08], 0.2, CREAM);
    strut(shop, wood, f, [-w / 2, low + 0.08, d / 2 + 0.08], [w / 2, low + 0.08, d / 2 + 0.08], 0.2, CREAM);
    pane(shop, wood, lit, f, 0, top + 0.65, d / 2 + 0.03, 0.85, 0.95, CREAM, true);
    for (const u of [-2.2, 2.2]) pane(shop, wood, lit, f, u, low + 0.62, d / 2 + 0.03, 0.9, 1, CREAM, true);
  }
  door(shop, wood, m, 0, 0, d / 2 + 0.1, 1.5, 2.15, TEAL, CREAM);
  door(shop, wood, rear, 1.6, 0, d / 2 + 0.1, 1.1, 2, TEAL, CREAM);
  const flank = at(0, 0, 0, river * RIGHT).multiply(m);
  for (const u of [-2.6, 2.6]) pane(shop, wood, lit, flank, u, low + 0.62, w / 2 + 0.03, 0.9, 1, CREAM, true);
  pitched(shop, wood, at(0, top, 0).multiply(m), w, d, rise, 0.5, TEAL, seed, 6);
  courses(shop, wood, at(river * -1.9, top + 0.7, -1.9).multiply(m), 1, 2.5, 1, seed + 9, undefined, FIELDSTONE);
  coping(shop, wood, at(river * -1.9, top + 3.2, -1.9).multiply(m), 1.1, 0.16, 1.1, seed + 8, FIELDSTONE);
  // what waits on the quay, away from the river
  const u = -river * (w / 2 - 0.5);
  sacks(shop, satin, by(m, u, 0, -d / 2 - 0.62), seed);
  for (const [k, q] of [[0, 0], [1, -river * -1.05]] as const) cask(shop, wood, by(m, u + q, 0, d / 2 + 0.62), 0.44, 1.05 - 0.2 * k, tone(HONEY, seed + k, 0.4));
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "f1rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and blocks show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the earth, the sand, the lanes and the river's own board: veneers under one printed sheet
    const hills = (x: number, z: number) => lie.hills.read(x, z), bed = (x: number, z: number) => hills(x, z) - LEVEL.road, field = (x: number, z: number) => hills(x, z) + LEVEL.field;
    const { hx, hz, step } = GRID, mouth = riverAt(-50), shore = lie.shore.over(0), river = lie.river.over(0), lanes = lie.lane.over(0);
    // (the earth draws back where the river falls, so that the water comes down past it into the sea)
    const earth = new Lay(hx, hz, step, (x, z, o) => { const by = Math.max(0, 1 - Math.max(0, Math.abs(x - mouth) - 2.6) / 1.6) * (z < -44 ? 1 : 0); return lie.coast.at[o] + SKIRT * (1 - by) - 0.4 * by; }).mend(12).over(0);
    const sheet = new Sheet(scene, "f1rel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet, hole = (l: Pt[]) => l.slice().reverse();
    sheet.grain([...earth, ...lanes.map(hole), ...river.map(hole)], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(lanes, print, ROAD.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.grain(river, print, WATER.cut.run, GRAIN.long * 0.6, GRAIN.across * 0.6, 0.7, [7, 3]);
    // the ruts of carts along the lanes
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = "rgba(128,86,46,0.24)"; ctx.lineWidth = 0.22;
    for (const run of LINES) for (const s of [-0.66, 0.66]) {
      ctx.beginPath();
      run.forEach(([x, z], k) => { const [a, b] = run[Math.max(0, k - 1)], [c, e] = run[Math.min(run.length - 1, k + 1)], l = Math.hypot(c - a, e - b) || 1; ctx[k ? "lineTo" : "moveTo"](x - ((e - b) / l) * s, z + ((c - a) / l) * s); });
      ctx.stroke();
    }
    ctx.restore();
    sheet.burn(shore, 0.32);
    const print1 = sheet.done(), ground = shop.sheeted("ground", print1, SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true }), stream = shop.sheeted("river", print1, SPAN.land, { rings: 0.42, rough: 0.34, gloss: 0.3, shine: 0.1 });
    stream.floor.kind = GROUND.water;
    levelBoards(shop, ground, wood, earth, LEVEL.earth, LEVEL.sea - 0.4, EARTH);
    levelBoards(shop, ground, wood, shore, LEVEL.sand, LEVEL.earth - 0.1, SAND);
    for (const l of river) { shop.veneer(stream, l, LEVEL.water, WATER.cut, under(WATER.stain, GRAIN.light)); shop.put(wood, sawn(l, LEVEL.water, LEVEL.sea), undefined, { tint: BLUE[2] }); }
    shop.drape(ground, lie.lane.surface(0, bed), ROAD.cut, under(ROAD.stain, GRAIN.light));
    for (const l of lanes) shop.put(wood, sawn(l, bed, LEVEL.sand - 0.1), undefined, { tint: between(BURNT, ROAD.stain, 0.4) });

    // ---- the turf, in pieces between the lanes and the river: thick boards with the Turned wood sets' own lawn on them
    const lawn = shop.paint("lawn", rgb(0.5, 0.71, 0.3), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), top: Geo = lie.turf.surface(0.3, hills);
    // the crests a little sunnier and the hollows a little deeper than the lamp alone makes them
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) {
      // (and the meadow paler where it is mown)
      const t = Math.min(1, Math.max(0, top.p[q] / 2.8)), m = ease((inField({ ...MOWN, what: "wheat" }, top.p[q - 1], top.p[q + 1]) + 0.8) / 1.6);
      top.c.push((0.9 + 0.26 * t) * (1 + 0.2 * m), (0.94 + 0.14 * t) * (1 + 0.08 * m), (1 - 0.12 * t) * (1 + 0.1 * m), 1);
    }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.sand - 0.1);

    // ---- the fields, each a board of its own laid on the turf
    const corn = shop.paint("corn", rgb(0.84, 0.63, 0.26), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.1, turf: 2 }), bloom = shop.paint("bloom", rgb(0.55, 0.43, 0.68), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.1, turf: 1.5 });
    for (const [n, f] of FIELDS.entries()) {
      const piece = new Lay(hx, hz, step, (x, z, o) => Math.min(inField(f, x, z), lie.turf.at[o] - 0.75)).mend(12), inside = (x: number, z: number) => piece.read(x, z);
      rolledEdge(shop, wood, piece.over(0), field, -0.3);
      if (f.what === "wheat" || f.what === "barley") {
        // (corn stands in the strips it was drilled in, one a little riper than the next)
        const stand = piece.surface(0.3, field), c = Math.cos(f.turn), e = Math.sin(f.turn);
        stand.c = [];
        for (let q = 0; q < stand.p.length; q += 3) { const u = (stand.p[q] - f.x) * c + (stand.p[q + 2] - f.z) * e, t = (Math.floor(u / 2 + 40) % 2 ? 1.07 : 0.93) * (0.94 + 0.12 * noise(stand.p[q] * 0.3, stand.p[q + 2] * 0.3, 1295)); stand.c.push(t, t, t, 1); }
        shop.put(corn, stand, undefined, { pick: true, tint: f.what === "wheat" ? undefined : new Color3(0.95, 1.16, 1.5) });
        continue;
      }
      shop.drape(ground, piece.surface(0, field), LOAM.cut, under(LOAM.stain, GRAIN.light));
      const rows = rowsOf(inside, f, { plough: 1.02, lavender: 1.3, pumpkins: 2.1, cabbages: 1.15, sunflowers: 1.3 }[f.what], 0.75, 0.5);
      rows.forEach((l, k) => {
        if (f.what === "plough") { shop.put(wood, ridge(l, field, 0.47, 0.2), undefined, { tint: tone(LOAM.stain, k + 3, 0.34), pick: true }); return; }
        if (f.what === "lavender") { shop.put(bloom, ridge(l, field, 0.46, 0.2), undefined, { pick: true }); return; }
        // (what stands in rows: so many half metres from one to the next, and none where a post stands)
        const every = { pumpkins: 4, cabbages: 2, sunflowers: 2 }[f.what as "pumpkins" | "cabbages" | "sunflowers"];
        l.forEach(([x, z], j) => {
          const q = n * 1000 + k * 60 + j, a = x + (hash(q, 1) - 0.5) * 0.3, c = z + (hash(q, 2) - 0.5) * 0.3;
          if ((j + (k % 2)) % every || layout.obstacles.some((o) => o.type === "cylinder" && Math.hypot(o.center.x - a, o.center.z - c) < o.radius + 0.5)) return;
          if (f.what === "pumpkins") { shop.put(satin, ballGeo(1, 9), at(a - 0.3, field(a, c), c + 0.2, q, 0.75, 0.1, 0.55), { tint: tone(GRASS, q, 0.4) }); if (hash(q, 3) < 0.8) pumpkin(shop, satin, a, field(a, c), c, 0.27 + 0.1 * hash(q, 4), q); }
          else if (f.what === "cabbages") cabbage(shop, satin, a, field(a, c), c, 0.42 + 0.08 * hash(q, 4), q);
          else sunflower(shop, satin, a, field(a, c), c, 1.25 + 0.35 * hash(q, 4), Math.PI, q);
        });
      });
    }

    // (and hay, lying as the scythes left it)
    for (const l of rowsOf((x, z) => Math.min(inField({ ...MOWN, what: "wheat" }, x, z), ...layout.obstacles.map((o) => Math.hypot(o.center.x - x, o.center.z - z) - (o.type === "cylinder" ? o.radius : 3))), MOWN, 2.5, 0.6)) shop.put(corn, ridge(l, hills, 0.55, 0.16), undefined, { pick: true, tint: new Color3(0.88, 1.12, 1.25) });

    // ---- the river's bridge and its fall
    stoneBridge(shop, wood, 0, 0, { half: BRIDGE.half, deck: deckAt, wide: BRIDGE.deck, wall: BRIDGE.rail, along: 5.15, water: LEVEL.water, span: RIVER + 0.4 });
    let lip = -48;
    while (lie.coast.read(mouth, lip) > -0.35) lip -= 0.1;
    fall(shop, satin, at(mouth, LEVEL.water, lip, Math.PI), RIVER * 2 + 0.5, [[-0.5, 0.02], [0, 0], [0.45, -0.12], [0.8, -0.45], [1.02, -1], [1.14, -1.6], [1.2, LEVEL.sea - LEVEL.water]], 7);
    // (the spring: rocks about the pool, the water coming out between the two greatest and down into it)
    for (const [x, z, r, h, seed] of [[-6.6, 64.4, 6.4, 9.6, 1], [5.2, 64.8, 5.8, 7.6, 2], [-0.9, 62.6, 3.6, 4.6, 3], [-13.4, 60.6, 3.8, 4.6, 4], [11.4, 60.8, 3.2, 3.6, 5], [-7.6, 57, 1.9, 1.7, 6], [4.2, 57.4, 2, 1.6, 7]] as const) {
      const y = height(x, z);
      boardRock(shop, wood, x, y, z, r, h, ROCK[0], ROCK[1], seed);
      if (r < 3.1) continue;
      // (the greater ones are turfed over, a fir or two on them)
      const q = r * 0.5, cap1 = sawnRound(x, z, q, 0.2, seed + 9, 18);
      sawnBoard(shop, wood, cap1, y + h + 0.16, 0.5, RAIL, 0.05);
      shop.put(lawn, cap(cap1.map(([a, b]): Pt => [x + (a - x) * 0.94, z + (b - z) * 0.94]), y + h + 0.18));
      if (seed !== 3) for (let k = 0; k < (r > 5 ? 3 : 1); k++) firTree(shop, satin, x + Math.cos(k * 2.3 + seed) * q * 0.5, y + h + 0.15, z + Math.sin(k * 2.3 + seed) * q * 0.5, 2.6 + 1.5 * hash(seed + k, 8), between(PINE, stain(0.24, 0.55, 0.36), hash(seed + k, 9)), seed + k);
    }
    fall(shop, satin, at(-1.2, 4.05, 59.5, Math.PI), 2.7, [[-1.6, 0.12], [-0.6, 0.1], [0, 0], [0.45, -0.25], [0.8, -0.95], [1.05, -2.2], [1.2, -3.6], [1.28, LEVEL.water - 4.05]], 17, { laths: 5 });

    // ---- the sea, the table, green hills behind
    seaAndTable(shop, house, wood, (x, z) => inland(x, z) + SKIRT, LEVEL.sea, {
      sky: [[0.95, 0.95, 0.86], [0.78, 0.91, 0.92], [0.58, 0.81, 0.92], [0.42, 0.7, 0.88], [0.31, 0.6, 0.83]], cloud: [1, 0.99, 0.96], clouds: 8,
      hills: [{ up: 5.6, rough: 7, colour: [0.6, 0.76, 0.84], steep: true }, { up: 5.2, rough: 5, colour: [0.56, 0.76, 0.6] }, { up: 2.6, rough: 6, colour: [0.66, 0.78, 0.38], trees: true }],
      sea: [{ up: 2.4, colour: [0.5, 0.8, 0.84] }, { up: 0.8, colour: [0.3, 0.66, 0.76] }, { up: -1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, 87, 3, 7.5, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-84, -22, 0.2, 9, 0.5, stain(0.99, 0.96, 0.88)], [30, -72, 0.4, 8, 2.6, stain(0.98, 0.86, 0.56)]]);

    // ---- a thing on every collider
    const { low: foot } = footing(shop, wood, height), front = (x: number, z: number): Matrix => at(x, foot(x, z, 1), z, Math.PI);
    millHouse(shop, wood, satin, lit, MILL.west, 0, MILL.z, -1, 31, { low: 2.1, up: 2, board: CREAM });
    millHouse(shop, wood, satin, lit, MILL.east, 0, MILL.z, 1, 37, { low: 1.2, up: 1.9, board: HONEY });
    millWheel(shop, wood, at(riverAt(MILL.z), 1.2, MILL.z), 3.1, 2.7, MILL.east - MILL.west - 7);
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (Math.abs(x) > 58 || Math.abs(z) > 52) return; // the far ridges stand off the set
      if (o.type === "box") {
        if (o.halfX > 4) return; // (the bridge's walls and the mill's houses are up)
        if (o.halfX > 3) { if (x < -20) cottage(shop, wood, lit, front(x, z), 6, 5, CLAY, 41); else barn(shop, wood, front(x, z), 6.1, 5.2, stain(0.68, 0.45, 0.28), stain(0.5, 0.46, 0.38), CREAM, 43); return; }
        hedge(shop, satin, [[x - o.halfX * (o.halfX > 1 ? 1 : 0), z - o.halfZ * (o.halfZ > 1 ? 1 : 0)], [x + o.halfX * (o.halfX > 1 ? 1 : 0), z + o.halfZ * (o.halfZ > 1 ? 1 : 0)]], height, 0.6, 1.3, DEEP, GRASS, 300 + k * 50);
        return;
      }
      const r = o.radius, y = foot(x, z, r * 0.8), near = (a: number, b: number) => Math.hypot(a - x, b - z) < 0.6;
      // (two of the old trees have a small collider in a great one: what stands on the great one covers both)
      if (r < 0.5) return;
      if (near(-40, 30)) roundTower(shop, wood, at(x, y, z, Math.PI), 1.95, 4.4, 51, { roof: 3.2, tint: CLAY, rock: FIELDSTONE });
      else if (near(40, -30)) hayCart(shop, wood, at(x, y, z, 2.5), 4.9, 52);
      else if (r > 1.9) haystack(shop, wood, x, y, z, r);
      else if (near(-26, -26)) well(shop, wood, x, y + 0.05, z, r - 0.1, k, CLAY);
      else if (near(-24, 24)) rolls(shop, wood, at(x, y, z, 2.7), 0.76, 1.5, k);
      else if (r > 0.8) appleTree(shop, satin, x, y, z, 1.45 + 0.25 * hash(k, 3), CROWN, between(GRASS, LIME, hash(k, 4)), hash(k, 5) < 0.6 ? APPLE : PEAR, k, r);
      else if (near(-33, 9)) scarecrow(shop, wood, satin, front(x, z), DENIM, k);
      else if (near(9, 31)) scarecrow(shop, wood, satin, front(x, z), PLUM, k);
      else if (near(33, -9)) signpost(shop, wood, at(x, y, z, Math.PI), [0.3, 2.7, -0.5], k);
      else if (near(-9, -30)) skep(shop, wood, front(x, z), 0.52, k);
      else poplar(shop, satin, x, y, z, z < -30 ? 4.2 : 6 + 1.6 * hash(k, 5), between(DEEP, GRASS, hash(k, 4)), k);
    });
    // the gate into the yard, a post at either end of the hedge
    for (const x of [-22.35, -17.65]) { const m = at(x, height(x, 30), 30); courses(shop, wood, m, 0.8, 1.75, 0.8, x, undefined, FIELDSTONE); shop.put(satin, ballGeo(0.36, 14), at(0, 2, 0).multiply(m), { tint: stain(0.88, 0.82, 0.71) }); }
    // on the water: ducks, and a punt with the day's pumpkins
    for (const [x, z, way, s] of [[-2.6, 51.6, 2.6, 1.7], [-0.6, 53, 3.6, 1.7], [-3.4, 54.4, 1.2, 1.6], [1.5, -13, 0.4, 1.6], [2.3, -14.6, 0.1, 1.5], [2.6, 14.4, 3.4, 1.6]] as const) duck(shop, satin, x < 0 || z > 40 ? x : riverAt(z) + (x - 1.9), LEVEL.water, z, way, s, WHITE, hash(z, 1) < 0.5 ? WHITE : stain(0.24, 0.42, 0.3));
    punt(shop, wood, at(riverAt(24.5) - 0.5, LEVEL.water + 0.2, 24.5, 0.12), 5, 1.5, BROWN, (floor) => { for (let k = 0; k < 7; k++) { const p = at(((k % 3) - 1) * 0.42, 0.02, (k - 3) * 0.42).multiply(floor); pumpkin(shop, satin, p.m[12], p.m[13], p.m[14], 0.3, 70 + k); } });

    // ---- and on round the shore, where no one walks: the windmill and its meadow, the orchard, hives, trees
    windmill(shop, wood, lit, 47, foot(47, 43, 2.8), 43);
    // (the lane runs out onto a pier, and a boat lies at it)
    let quay = 58;
    while (lie.coast.read(quay, 1) > 0.4) quay += 0.2;
    pier(shop, wood, at(quay - 0.8, LEVEL.sand + 0.16, 1.3, RIGHT), 9.5, 2.4, LEVEL.sand - LEVEL.sea + 0.6, 5);
    punt(shop, wood, at(quay + 5.6, LEVEL.sea + 0.24, -1.6, RIGHT + 0.1), 4.4, 1.4, TEAL, (floor) => sacks(shop, satin, floor, 9));
    // (a boat drawn up on the beach where the other lane comes down, and a light on the islet for whoever is still out)
    punt(shop, wood, at(-61.6, LEVEL.sand + 0.2, -18.6, 0.75, 1, 1, 1, 0, 0.1), 4.6, 1.5, TEAL);
    beacon(shop, wood, lit, at(82, height(82, 29), 29, 0.8 * Math.PI), 5.6);
    const orchard: Array<[number, number, number]> = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
      const x = -61 + i * 5 + (j % 2) * 1.6, z = 37.5 + j * 5, q = 600 + j * 7 + i;
      if (oval(x, z) > -1.6 || lie.mead.read(x, z) < 1.2) continue;
      appleTree(shop, satin, x, foot(x, z, 0.4), z, 1.35 + 0.25 * hash(q, 3), 1.05, between(GRASS, LIME, hash(q, 4)), q % 3 ? APPLE : PEAR, q);
      orchard.push([x, z, 3.2]);
    }
    for (const [k, [x, z]] of ([[-55.6, 33.6], [-57.2, 32.4], [-58.6, 30.8]] as const).entries()) skep(shop, wood, at(x, foot(x, z, 0.5), z, 2.3), 0.5, k);
    for (const [k, [x, z]] of ([[41, 49.5], [43.5, 51], [52.5, 38.6], [55.4, 41.6], [54.2, 47], [38, 51.2], [57, 36]] as const).entries()) if (lie.mead.read(x, z) > 0.8) sheep(shop, satin, x, height(x, z), z, k * 1.7 + 2.4, 1.35, k);
    const kept: Array<[number, number, number]> = [[82, 29, 6], [47, 43, 9.5], [-57, 32, 4], [-1, 60, 14], [-47, -43, 8.5], [46, -43, 8], [1.6, -44, 14], ...orchard];
    for (let j = -20; j <= 20; j++) for (let i = -21; i <= 21; i++) {
      const s = 5000 + j * 50 + i, x = i * 4.1 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.1 + (hash(s, 2) - 0.5) * 2.6, thick = noise(x * 0.075, z * 0.075, 1291);
      // (off the field and clear of the river, the lanes and every board's edge)
      if (oval(x, z) > -1.4 || thick < 0.36 || lie.coast.read(x, z) < 1.8 || Math.abs(lie.mead.read(x, z)) < 0.8 || lie.lane.read(x, z) > -1.6 || dry(x, z) < 2 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      const y = height(x, z), small = z < -34 ? 0.6 : 1, a = hash(s, 41), c = hash(s, 43), b = noise(x * 0.09, z * 0.09, 1292);
      if (lie.mead.read(x, z) < 0) { if (a < 0.34) boardRock(shop, wood, x, y, z, 0.7 + c, 0.5 + 0.9 * c, ROCK[0], ROCK[1], s); continue; } // (no tree on the beaches: a boulder here and there)
      if (b < 0.42) firTree(shop, satin, x, y, z, (4.4 + a * 2.6) * small, between(PINE, stain(0.24, 0.55, 0.36), c), s);
      else if (b > 0.66) poplar(shop, satin, x, y, z, (5.4 + a * 2) * small, between(DEEP, GRASS, c), s);
      else ballTree(shop, satin, x, y, z, (1.4 + a * 0.8) * small, 0.5 + 0.6 * c, c < 0.16 ? PEAR : between(GRASS, LIME, c), s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/farmer_1";
