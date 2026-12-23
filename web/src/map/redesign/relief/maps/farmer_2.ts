// The walled farm as the campaign's map would have it, at harvest: a quilt of fields, each a piece of its own laid on the turf, and the dry-stone walls that
// part them riding over the swells of the ground. A long thatched farmhouse stands at the back between its rose bushes, a post mill on the knoll behind it; one
// lane runs round the whole of it, by the granary, the garden and the stubble and up between the pastures and the wheat.
// Layout (kept): the colliders come from map/tabs/farmer_2.ts, the same list the Turned wood set dresses (wood/maps/farmer_2.ts). Only the ground's height is
// this look's own (relief/land/farmer_2.ts); what is drawn where no collider is lies low enough to be walked over.
import { Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, ballGeo, hash, housePaints, rgb, room, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import {
  FIELDSTONE, TEAL, WHITE, appleTree, barn, bush, cabbage, cairn, farmhouse, fieldGate, gatePost, granary, hayCart, haystack, lying, poplar, postMill, pressed, pumpkin, pumpkinHeap, rails, rick, ridge, rolls, rowsOf, scarecrow, sheaf, sheep, shepherdHut,
  signpost, skep, stoneWall, stook,
} from "../farmyard";
import { tone } from "../joinery";
import { Lay, noise } from "../lay";
import { FIELDS, GRID, LANE, LEVEL, LINES, VERGE, inField, land, oval } from "../land/farmer_2";
import { BURNT, ballTree, boardRock, firTree } from "../scenery";
import { BLUE, GRAIN, SPAN, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** The lamp of a late afternoon in August, low and golden over one's left shoulder: the walls' stones stand out, and the wheat is lit along its swell */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.87, 0.66), lampPower: 1.38, fill: rgb(0.86, 0.94, 1.12), fillPower: 0.66, sun: { up: 34, turn: 212 } };
const SAND = { stain: stain(0.93, 0.81, 0.54), cut: cut(-0.35, 1.15, [0, 0], 70) }, ROAD = { stain: stain(0.9, 0.74, 0.5), cut: cut(0.25, 1.2, [0, 0], 80) }, LOAM = { stain: stain(0.52, 0.35, 0.23), cut: cut(1.5, 1.1, [0, 0], 60) };

const LIME = stain(0.72, 0.8, 0.36), GRASS = stain(0.46, 0.64, 0.28), DEEP = stain(0.28, 0.5, 0.26), PINE = stain(0.2, 0.46, 0.3), TURNING = stain(0.93, 0.7, 0.28), APPLE = stain(0.86, 0.34, 0.22), PEAR = stain(0.95, 0.78, 0.3);
const ROSE = stain(0.95, 0.62, 0.66), CREAMY = stain(0.99, 0.93, 0.78), GORSE = stain(0.99, 0.8, 0.26), COAT = stain(0.5, 0.44, 0.5), WEATHERED = stain(0.72, 0.58, 0.4), MOSS = stain(0.5, 0.46, 0.36);
const ROCK = [stain(0.55, 0.51, 0.47), stain(0.83, 0.78, 0.7)] as const;
/** Where crowns begin over ground men walk on, m: over their heads, so that no one is lost in the wood (relief/maps/tribal_hills.ts) */
const CROWN = 2.05;
/** The middle of the great circle in the wheat: the scarecrow stands eleven metres off, in a lesser one's */
const RINGS: Pt = [27.5, 0.5];
/** How far apart the rows of each crop lie, m, and for what stands in a row how many half metres from one to the next */
const APART = { plough: 1.05, cabbages: 1.15, pumpkins: 1.15, bloom: 1.15 }, EVERY = { cabbages: 2, pumpkins: 4 };

/** The farm's walls, each a pair of boxes with a gap between them wide enough for a cart: a post at either side of the gap, and a gate folded back against the wall */
function walls(shop: ReliefShop, wood: Paint, boxes: Obstacle[], high: (x: number, z: number) => number): void {
  const runs = boxes.map((o): [Pt, Pt] => { const { x, z } = o.center, a = o.type === "box" ? o.halfX : 0, b = o.type === "box" ? o.halfZ : 0; return a > b ? [[x - a, z], [x + a, z]] : [[x, z - b], [x, z + b]]; });
  runs.forEach(([a, b], k) => {
    stoneWall(shop, wood, a, b, high, 0.5, 1.12, 700 + k * 1000);
    for (const [end, far] of [[a, b], [b, a]] as const) {
      const over = runs.some((r, j) => j !== k && r.some((p) => { const across = Math.hypot(p[0] - end[0], p[1] - end[1]); return across > 3 && across < 4.6 && (Math.abs(p[0] - end[0]) < 0.01 || Math.abs(p[1] - end[1]) < 0.01); }));
      if (!over) continue;
      const { lie } = lying(end, far, high);
      gatePost(shop, wood, lie(0.27), 1.42, k * 9 + end[0]);
      // (one gate to a gap)
      if (end === b) fieldGate(shop, wood, at(0.3, 0, (k % 2 ? 1 : -1) * 0.66).multiply(lie(0)), 3.5, k);
    }
  });
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "f2rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and blocks show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the sand and the lanes: veneers under one printed sheet
    const hills = (x: number, z: number) => lie.hills.read(x, z), bed = (x: number, z: number) => hills(x, z) - LEVEL.road, field = (x: number, z: number) => hills(x, z) + LEVEL.field;
    const { hx, hz, step } = GRID, shore = lie.shore.over(0), lanes = lie.lane.over(0);
    const sheet = new Sheet(scene, "f2rel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet;
    sheet.grain([...shore, ...lanes.map((l) => l.slice().reverse())], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(lanes, print, ROAD.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    // the ruts of carts along the lanes
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.strokeStyle = "rgba(118,78,42,0.3)"; ctx.lineWidth = 0.24;
    for (const run of LINES) for (const s of [-0.66, 0.66]) {
      ctx.beginPath();
      run.forEach(([x, z], k) => { const [a, b] = run[Math.max(0, k - 1)], [c, e] = run[Math.min(run.length - 1, k + 1)], l = Math.hypot(c - a, e - b) || 1; ctx[k ? "lineTo" : "moveTo"](x - ((e - b) / l) * s, z + ((c - a) / l) * s); });
      ctx.stroke();
    }
    ctx.restore();
    sheet.burn(shore, 0.32);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    levelBoards(shop, ground, wood, shore, LEVEL.sand, LEVEL.sea - 0.4, SAND);
    shop.drape(ground, lie.lane.surface(0, bed), ROAD.cut, under(ROAD.stain, GRAIN.light));
    for (const l of lanes) shop.put(wood, sawn(l, bed, LEVEL.sand - 0.1), undefined, { tint: between(BURNT, ROAD.stain, 0.4) });

    // ---- the turf, in pieces between the lanes: thick boards with the Turned wood sets' own lawn on them, ripened by the summer
    const lawn = shop.paint("lawn", rgb(0.56, 0.7, 0.28), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), top: Geo = lie.turf.surface(0.3, hills);
    // the crests a little sunnier and the hollows a little deeper than the lamp alone makes them, and here and there a patch gone to hay
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) {
      const t = Math.min(1, Math.max(0, top.p[q] / 2.8)), dry = Math.max(0, noise(top.p[q - 1] * 0.06, top.p[q + 1] * 0.06, 1293) - 0.45);
      top.c.push(0.88 + 0.26 * t + 0.5 * dry, 0.93 + 0.14 * t + 0.1 * dry, 1 - 0.12 * t, 1);
    }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.sand - 0.1);

    // ---- the fields, each a board of its own laid on the turf
    const cloth = (name: string, r: number, g: number, b: number, turf: number): Paint => shop.paint(name, rgb(r, g, b), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.1, turf });
    const corn = cloth("corn", 0.84, 0.63, 0.26, 2), stubble = cloth("stubble", 0.93, 0.81, 0.52, 0.5), bloom = cloth("bloom", 0.55, 0.43, 0.68, 1.5);
    const clear = (x: number, z: number, by: number): boolean => layout.obstacles.every((o) => (o.type === "box" ? Math.max(Math.abs(o.center.x - x) - o.halfX, Math.abs(o.center.z - z) - o.halfZ) : Math.hypot(o.center.x - x, o.center.z - z) - o.radius) > by);
    for (const [n, f] of FIELDS.entries()) {
      const piece = new Lay(hx, hz, step, (x, z, o) => Math.min(inField(f, x, z), lie.turf.at[o] - VERGE)).mend(12), inside = (x: number, z: number) => piece.read(x, z), c = Math.cos(f.turn), s = Math.sin(f.turn);
      rolledEdge(shop, wood, piece.over(0), field, -0.3);
      if (f.what === "wheat" || f.what === "reaped" || f.what === "stubble") {
        // (corn stands in the strips it was drilled in, one a little riper than the next, and leaves its stubble so)
        const stand = piece.surface(0.3, field);
        stand.c = [];
        for (let q = 0; q < stand.p.length; q += 3) { const u = (stand.p[q] - f.x) * c + (stand.p[q + 2] - f.z) * s, t = (Math.floor(u / 2 + 40) % 2 ? 1.07 : 0.93) * (0.92 + 0.16 * noise(stand.p[q] * 0.12, stand.p[q + 2] * 0.12, 1296)); stand.c.push(t, t, t, 1); }
        shop.put(f.what === "wheat" ? corn : stubble, stand, undefined, { pick: true, tint: f.what === "wheat" ? new Color3(1, 1.07, 1.2) : undefined });
        if (f.what === "wheat") continue;
        // (and its sheaves lie where the reapers dropped them, too low to stop a man)
        rowsOf(inside, f, 3.6, 1.4, 3.3).forEach((l, k) => l.forEach(([x, z], j) => {
          const q = n * 1000 + k * 40 + j, a = x + (hash(q, 1) - 0.5) * 1.3, e = z + (hash(q, 2) - 0.5) * 1.3;
          if (hash(q, 3) < 0.72 && clear(a, e, 0.9)) sheaf(shop, wood, at(0, 0, 0, 0, 1, 1, 1, 86 * DEG).multiply(at(a, field(a, e) + 0.16, e, hash(q, 4) * 6.3)), q);
        }));
        continue;
      }
      shop.drape(ground, piece.surface(0, field), LOAM.cut, under(LOAM.stain, GRAIN.light));
      rowsOf(inside, f, APART[f.what], 0.72, 0.5).forEach((l, k) => {
        if (f.what === "plough") { shop.put(wood, ridge(l, field, 0.47, 0.2), undefined, { tint: tone(LOAM.stain, k + 3, 0.34), pick: true }); return; }
        if (f.what === "bloom") { shop.put(bloom, ridge(l, field, 0.42, 0.18), undefined, { pick: true }); return; }
        const every = EVERY[f.what as "cabbages" | "pumpkins"];
        l.forEach(([x, z], j) => {
          const q = n * 1000 + k * 60 + j, a = x + (hash(q, 1) - 0.5) * 0.2, e = z + (hash(q, 2) - 0.5) * 0.3;
          if ((j + (k % 2)) % every || !clear(a, e, 0.45)) return;
          if (f.what === "cabbages") cabbage(shop, satin, a, field(a, e), e, 0.37 + 0.07 * hash(q, 4), q);
          else { shop.put(satin, ballGeo(1, 8), at(a - 0.2, field(a, e), e + 0.3, q, 0.6, 0.1, 0.5), { tint: tone(GRASS, q, 0.4) }); pumpkin(shop, satin, a, field(a, e), e, 0.26 + 0.1 * hash(q, 4), q); }
        });
      });
    }

    // what came in the night: circles pressed flat in the corn, the scarecrow in the middle of one of them
    const over = (x: number, z: number) => field(x, z) + 0.05, flat = (g: Geo): void => shop.put(stubble, g, undefined, { pick: true, tint: new Color3(1, 0.94, 0.8) });
    const [cx, cz] = RINGS;
    flat(pressed(cx, cz, 0.2, 3.3, over));
    flat(pressed(cx, cz, 5.1, 6.3, over));
    for (const a of [-60, 60, 180]) {
      const c = Math.cos(a * DEG), s = Math.sin(a * DEG), x = cx + c * 11, z = cz + s * 11;
      flat(pressed(x, z, 0.2, 1.7, over));
      flat(pressed(x, z, 2.8, 3.8, over));
      flat(ridge([6.2, 6.8, 7.3].map((r): Pt => [cx + c * r, cz + s * r]), over, 0.5, 0));
    }

    // ---- the sea, the table, a harvest country behind
    seaAndTable(shop, house, wood, (x, z) => lie.shore.read(x, z), LEVEL.sea, {
      sky: [[1, 0.87, 0.6], [0.94, 0.93, 0.8], [0.72, 0.87, 0.89], [0.5, 0.75, 0.87], [0.36, 0.63, 0.82]], cloud: [1, 0.98, 0.92], clouds: 7,
      hills: [{ up: 5.4, rough: 5, colour: [0.62, 0.74, 0.76] }, { up: 5, rough: 5, colour: [0.72, 0.76, 0.5] }, { up: 3.4, rough: 5, colour: [0.88, 0.76, 0.42] }, { up: 2, rough: 6, colour: [0.6, 0.72, 0.36], trees: true }],
      sea: [{ up: 2.2, colour: [0.52, 0.79, 0.82] }, { up: 0.6, colour: [0.3, 0.65, 0.74] }, { up: -1.2, colour: [0.17, 0.49, 0.63] }],
    });
    seaRose(shop, -86, -4, 7.5, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[88, 6, 0.2, 9, 2.2, stain(0.99, 0.95, 0.86)], [-40, -74, 0.4, 8, 0.7, stain(0.98, 0.86, 0.56)]]);

    // ---- a thing on every collider
    const { low: foot } = footing(shop, wood, height), front = (x: number, z: number, r = 1) => at(x, foot(x, z, r), z, Math.PI);
    walls(shop, wood, layout.obstacles.filter((o) => o.type === "box" && Math.min(o.halfX, o.halfZ) === 0.5), height);
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (Math.abs(x) > 58 || Math.abs(z) > 52) return; // the far ridges stand off the set
      if (o.type === "box") {
        if (o.halfX > 4 && o.halfZ > 3) farmhouse(shop, wood, lit, front(x, z), 7.9, 6.2, 61);
        // (a fence of split rails along the garden, a post every two metres)
        else if (o.halfX < 0.4) { const n = Math.round(o.halfZ); rails(shop, wood, Array.from({ length: n + 1 }, (_, j): Pt => [x, z - o.halfZ + 0.1 + ((o.halfZ * 2 - 0.2) * j) / n]), height, 900 + k * 40); }
        return;
      }
      const r = o.radius, y = foot(x, z, r * 0.7), near = (a: number, b: number) => Math.hypot(a - x, b - z) < 0.7, mix = hash(k, 4);
      // (a small collider inside a great one needs nothing: what stands on the great one covers both)
      if (layout.obstacles.some((g) => g.type === "cylinder" && g !== o && g.radius > r + 0.4 && Math.hypot(g.center.x - x, g.center.z - z) < g.radius)) return;
      if (near(-34.7, 26)) granary(shop, wood, front(x, z, 2.4), 4.3, WEATHERED, MOSS, 71);
      else if (near(35.4, 25.3)) shepherdHut(shop, wood, lit, at(x, y, z + 1.05, -0.1), 5, TEAL, 72); // (its steps on the side away from the wall)
      else if (near(34.7, -26)) rick(shop, wood, x, y, z, 2.85, 2.6, k);
      else if (near(-35.4, -25.3)) rick(shop, wood, x, y, z, 2.85, 3.6, k);
      else if (near(40, -30)) hayCart(shop, wood, at(x, y, z, 2.2), 4.9, 52);
      else if (near(-41, -25) || near(-40, 30)) haystack(shop, wood, x, y, z, r - 0.1);
      else if (near(-4.5, -22.5)) bush(shop, satin, x, y, z, r, 2, between(DEEP, GRASS, 0.5), k, ROSE);
      else if (near(6.5, -33.5)) bush(shop, satin, x, y, z, r, 1.9, DEEP, k, GORSE);
      else if (near(-20, 33) || near(-8, 33)) bush(shop, satin, x, y, z, r, 2.2, between(DEEP, GRASS, 0.6), k, x < -14 ? ROSE : CREAMY);
      else if (near(1.5, -40)) bush(shop, satin, x, y, z, r, 1.6, GRASS, k, CREAMY);
      else if (near(12, -36)) cairn(shop, wood, x, y, z, r, 1.5, k);
      else if (near(25, -37)) pumpkinHeap(shop, satin, x, height(x, z), z, r, k);
      else if (near(-6, -41) || near(36, -34)) rolls(shop, wood, at(x, y, z, Math.PI + (x < 0 ? 0.5 : -0.4)), 0.92, 2.2, k);
      // (great trees with brambles all about their feet)
      else if (r > 2.9) { bush(shop, satin, x, y, z, r, 1.3, DEEP, k); ballTree(shop, satin, x, y, z, 3.1, 2.2, between(GRASS, LIME, 0.3 + 0.4 * mix), k); }
      else if (near(9, 31)) skep(shop, wood, front(x, z), 0.52, k);
      else if (near(-9, -30)) stook(shop, wood, at(x, y, z, 0.4), k);
      else if (near(33, -9)) scarecrow(shop, wood, satin, front(x, z), COAT, k);
      else if (near(-33, 9)) signpost(shop, wood, at(x, y, z, Math.PI), [0.2, 2.9, -0.9], k);
      else if (near(-24, 39) || near(-4, 40)) poplar(shop, satin, x, y, z, 9.5, between(DEEP, GRASS, mix), k);
      // (an orchard behind the back wall, poplars down the lane, and old trees along the other side)
      else if (r > 0.8 || z > 30) appleTree(shop, satin, x, y, z, 1.45 + 0.3 * hash(k, 3), CROWN, between(GRASS, LIME, mix), hash(k, 5) < 0.6 ? APPLE : PEAR, k, r);
      else if (x < -38) poplar(shop, satin, x, y, z, 6.4 + 1.8 * hash(k, 5), between(DEEP, GRASS, mix), k);
      else ballTree(shop, satin, x, y, z, 1.7 + 0.5 * hash(k, 3), CROWN, mix < 0.3 ? TURNING : between(GRASS, LIME, mix), k);
    });

    // ---- and on round the shore, where no one walks: the mill on its knoll, the barn, sheep, trees
    postMill(shop, wood, lit, at(-47, foot(-47, 43, 2.4) + 0.1, 43, Math.atan2(47, -43)), WHITE, MOSS, 81);
    barn(shop, wood, at(36, foot(36, 46, 5), 46, Math.PI - 0.35), 8, 9, stain(0.68, 0.45, 0.28), MOSS, stain(0.96, 0.9, 0.76), 83);
    for (const [k, [x, z]] of ([[49, 33], [51.4, 30.6], [48.6, 37.4], [52.6, 21], [-4, 51.6], [-8.4, 54], [-1.8, 55.4], [-5.6, 57.6]] as const).entries()) if (lie.mead.read(x, z) > 0.8 && oval(x, z) < -0.8) sheep(shop, satin, x, height(x, z), z, k * 1.7 + 2.4, 1.35, k);
    const kept: Array<[number, number, number]> = [[-47, 43, 8.5], [36, 46, 9], [49.5, 33.5, 5.5], [-5, 55, 5.5]];
    for (let j = -20; j <= 20; j++) for (let i = -21; i <= 21; i++) {
      const s = 5000 + j * 50 + i, x = i * 4.1 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.1 + (hash(s, 2) - 0.5) * 2.6, thick = noise(x * 0.075, z * 0.075, 1294), mead = lie.mead.read(x, z);
      // (off the field and clear of the lanes, the crops and every board's edge)
      if (oval(x, z) > -1.4 || thick < 0.36 || lie.shore.read(x, z) < 1.8 || Math.abs(mead) < 0.8 || lie.lane.read(x, z) > LANE * -1 || lie.crop.read(x, z) > -1 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      const y = height(x, z), small = z < -34 ? 0.6 : 1, a = hash(s, 41), c = hash(s, 43), b = noise(x * 0.09, z * 0.09, 1297);
      if (mead < 0) { if (a < 0.34) boardRock(shop, wood, x, y, z, 0.7 + c, 0.5 + 0.9 * c, ROCK[0], ROCK[1], s); continue; } // (no tree on the beaches: a boulder here and there)
      if (b < 0.36) firTree(shop, satin, x, y, z, (4.4 + a * 2.6) * small, between(PINE, stain(0.28, 0.54, 0.34), c), s);
      else if (b > 0.66) bush(shop, satin, x, y, z, 1.3 + 0.7 * a, (1.2 + 0.5 * c) * (0.4 + 0.6 * small), between(DEEP, GRASS, c), s, c < 0.4 ? CREAMY : undefined);
      else ballTree(shop, satin, x, y, z, (1.5 + a * 0.9) * small, 0.5 + 0.6 * c, c < 0.34 ? TURNING : between(GRASS, LIME, c), s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/farmer_2";
