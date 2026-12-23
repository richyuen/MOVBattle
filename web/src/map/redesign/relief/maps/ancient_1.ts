// The white town on its island as the campaign's map would have it: three rows of whitewashed houses with two streets between them, blue domes, vaults, arbours
// and bells on their roofs, all on a floor of crazy paving inside a low tiled wall; a meadow let into either end of it, swelling into a low hill under each
// army, with lanes through it from the streets to the gates. On a headland close behind the wall stands the giant, spear and shield, looking over the roofs;
// a temple on an islet of its own, the light at the harbour's mouth, mills on the other shore, and boats in a turquoise sea.
// Layout (kept): the walls, the houses, their stairs, the planters and the arch over the back street are map/tabs/ancient_1.ts's, its constants and its
// seeded() heights copied below. Only the ground's height is this look's own (relief/land/ancient_1.ts). Outside the wall nothing answers a click: a man set
// down there could never be reached. The giant stands nearer the wall than the old one did, or the placing view would cut him off at the knees.
// What the check still notes: the 4 m2 men walk through are door steps and window ledges along the two streets.
import type { Color3, Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, ballGeo, cutout, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { DOME, FOOT, LIME, TILE, caique, dome, house, jetty, jug, mill, pharos, potted, type Break, type House } from "../cyclades";
import { CARVED, GILT, MARBLES, ashlar, band, brazier, colossus, cornice, cypress, fallen, gateway, inlaid, keyRing, olive, sunburst, temple, trireme } from "../hellas";
import { RIGHT, by, tone } from "../joinery";
import { GATE, GRID, ISLET, LEVEL, WALL, inland, land } from "../land/ancient_1";
import { outward } from "../lay";
import { archRing } from "../ruins";
import { BURNT, boardRock } from "../scenery";
import { eased, heap, steps } from "../storeys";
import { GRAIN, SPAN, cut, finishSet, footing, landGrain, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

// ---- the old builder's numbers ------------------------------------------------------------------------------------------------------
const BANDS: Pt[] = [[-19, 14], [0, 16], [19, 14]], WIDE = 12, HOUSE = 9.8;
const seeded = (i: number, seed: number): number => { const raw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return raw - Math.floor(raw); };

// ---- this look's --------------------------------------------------------------------------------------------------------------------
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.95, 0.85), lampPower: 1.3, fill: rgb(0.86, 0.95, 1.12), fillPower: 0.66, sun: { up: 44, turn: 146 }, flowers: 1.5 };
const ROCK = { stain: stain(0.93, 0.85, 0.7), cut: cut(-0.3, 1.2, [0, 0], 70) }, FLAGS = { stain: stain(0.76, 0.69, 0.6), cut: cut(0.04, 1.4, [20, 37], 60) };
/** The shallows over white sand, and how the sea deepens off them */
const AEGEAN = [stain(0.56, 0.89, 0.85), stain(0.33, 0.79, 0.79), stain(0.18, 0.66, 0.74), stain(0.11, 0.53, 0.68), stain(0.08, 0.41, 0.59), stain(0.06, 0.31, 0.49)];
const bed = (k: number): Color3 => tone([stain(0.8, 0.71, 0.58), stain(0.91, 0.84, 0.72), stain(0.7, 0.58, 0.46), stain(0.87, 0.78, 0.64)][k % 4], k, 0.16);
const PINE = stain(0.2, 0.43, 0.27), HERB = stain(0.45, 0.57, 0.36), LAVENDER = stain(0.6, 0.5, 0.68), OCHRE = stain(0.8, 0.62, 0.38), SLATE = stain(0.5, 0.52, 0.52);
/** The giant's own place, how high his plinth is and he himself, m */
const GIANT = { x: -20, z: 38.7, plinth: 2.7, h: 10.3 };

/** What each house of the town has on its roof, a row at a time from the front, left to right; `u` runs to the right, `out` toward the placing view */
const ROOFS: Array<Partial<House>> = [
  { room: { u: -1.7, out: -2.4, w: 5, d: 5, h: 2.1, under: "dome" }, bower: { u: 2.3, out: 3, w: 3.6, d: 3.2 }, windows: [1] },
  { room: { u: 1.4, out: -2.2, w: 5, d: 5.4, h: 2, under: "vault" }, bower: { u: -2.3, out: 3.2, w: 3.4, d: 3, cloth: true }, smoke: [-3.4, -4.4] },
  { room: { u: -1.4, out: -1.8, w: 5, d: 5, h: 2.1, under: "dome" }, smoke: [3.4, -4] },
  { room: { u: 1.6, out: -2.5, w: 4.8, d: 4.8, h: 2, under: "roof" }, bower: { u: -2, out: 3, w: 3.8, d: 3 }, windows: [3] },
  { room: { u: 1.7, out: -3.6, w: 4.8, d: 5, h: 2, under: "vault" }, bower: { u: -1.8, out: 2.4, w: 4.2, d: 3.6, cloth: true }, windows: [1], doors: [0, 2] },
  { room: { u: 0.4, out: -1.6, w: 6.4, d: 6.4, h: 2.3, under: "drum" }, bells: [0.2, 5.2, 3], doors: [0, 2] },
  { room: { u: -1.5, out: -2.6, w: 4.8, d: 5, h: 2, under: "roof" }, bower: { u: 1.9, out: 3.2, w: 4, d: 3.4 }, doors: [0, 2] },
  { room: { u: 1.3, out: -1.8, w: 5, d: 5, h: 2.1, under: "dome" }, smoke: [-3.6, -4.6], windows: [3], doors: [0, 2] },
  { room: { u: -1.4, out: -1.4, w: 5, d: 5, h: 2.1, under: "dome" }, smoke: [3.2, -3.8], windows: [1] },
  { room: { u: 1.5, out: -2.2, w: 4.8, d: 4.8, h: 2, under: "roof" }, bower: { u: -2.2, out: 2.6, w: 3.6, d: 3 } },
  { room: { u: 1.2, out: -1.6, w: 5, d: 5, h: 2.1, under: "dome" }, bower: { u: -2.9, out: 3.2, w: 2.8, d: 2.8, cloth: true } },
  { room: { u: -1.3, out: -2.2, w: 5, d: 5.2, h: 2, under: "vault" }, bower: { u: 2.1, out: 3.2, w: 3.6, d: 2.8 }, windows: [3] },
];
/** The same for the houses at the town's four corners: the left ones first, the front ones of those first, the inner of each two first */
const CORNERS: Array<Partial<House>> = [
  { room: { u: 1.6, out: 1.6, w: 4.6, d: 4.4, h: 2, under: "vault" }, bower: { u: -2.8, out: -2, w: 3.8, d: 3.2 } }, { room: { u: -1.8, out: 1.5, w: 4.6, d: 4.4, h: 2.1, under: "dome" }, smoke: [3.8, 3] },
  { room: { u: -1.8, out: -1.5, w: 4.6, d: 4.4, h: 2, under: "roof" }, bower: { u: 2.8, out: 2.4, w: 3.8, d: 3, cloth: true } }, { room: { u: 1.2, out: -1.5, w: 4.6, d: 4.4, h: 2.1, under: "dome" }, bower: { u: -3.2, out: 2.3, w: 3, d: 3 } },
  { room: { u: -1.6, out: 1.5, w: 4.6, d: 4.4, h: 2, under: "roof" }, bower: { u: 2.9, out: -1.8, w: 3.6, d: 3.4, cloth: true } }, { room: { u: 1.6, out: 1.5, w: 4.6, d: 4.4, h: 2, under: "vault" }, smoke: [-3.6, 3] },
  { room: { u: 1.2, out: -1.5, w: 4.6, d: 4.4, h: 2.1, under: "dome" }, smoke: [-3.8, -3.4] }, { room: { u: -1.4, out: -1.5, w: 4.6, d: 4.4, h: 2, under: "vault" }, bower: { u: 3, out: 2.3, w: 3.4, d: 3 } },
];

/** The town: its houses as the old builder sized and set them, and the stairs up to their roofs, each telling the house it leads to where to leave its wall open */
function town(shop: ReliefShop, wood: Paint, satin: Paint): void {
  const stair = (m: Matrix, w: number, top: number, run: number, seed: number): void => steps(shop, satin, m, w, 0, top, run, LIME(seed), seed, { rise: 0.32 });
  BANDS.forEach(([middle, deep], row) => {
    const high = [0, 1, 2, 3].map((c) => 2.8 + seeded(row * 4 + c, 31) * 1.6), open: Break[][] = [[], [], [], []];
    const lot = high.map((_, c) => { const k = row * 4 + c, d = deep - 1 - seeded(k, 34) * 2.5; return { x: (c - 1.5) * WIDE, z: middle + ((seeded(k, 35) < 0.5 ? -1 : 1) * (deep - d)) / 2, d }; });
    for (let c = 0; c < 3; c++) {
      const x = (c - 1) * WIDE, toward = c === 1 ? (row === 2 ? 1 : -1) : (c + row) % 2 === 0 ? 1 : -1, z = middle + toward * (deep / 2 - 0.2), right = high[c + 1] < high[c], end = z - toward * 3;
      stair(at(x, 0, z, toward > 0 ? 0 : Math.PI), 1.5, Math.min(high[c], high[c + 1]), 3.7, 1301 + row * 4 + c);
      // (the lower of its two neighbours is the one it leads to)
      if (right) open[c + 1].push([1, -(end - lot[c + 1].z), 1.5]); else open[c].push([3, end - lot[c].z, 1.5]);
    }
    lot.forEach(({ x, z, d }, c) => {
      const s = c === 0 ? -1 : c === 3 ? 1 : 0, k = row * 4 + c;
      if (s) { stair(at(s * 25.35, 0, z - d * 0.3, s * RIGHT), 2.1, high[c], 2.45, 1313 + k); open[c].push([s < 0 ? 1 : 3, s < 0 ? d * 0.3 : -d * 0.3, 1.9]); }
      house(shop, wood, satin, at(x, 0, z, Math.PI), { w: HOUSE, d, h: high[c], seed: 21 + k * 3, breaks: open[c], ...ROOFS[k] });
    });
  });
  let k = 0;
  for (const s of [-1, 1]) for (const e of [-1, 1]) for (const x of [34, 46.5]) {
    const h = 3 + seeded(k, 41) * 1.4, z = e * 26.5, breaks: Break[] = [];
    if (x === 34) { stair(at(s * 26.05, 0, z + e * 2, -s * RIGHT), 2.1, h, 2.45, 1327 + k); breaks.push([s < 0 ? 3 : 1, s < 0 ? e * 2 : -e * 2, 1.9]); }
    house(shop, wood, satin, at(s * x, 0, z, Math.PI), { w: 11, d: 10, h, seed: 61 + k * 5, breaks, doors: e < 0 ? [0, 2] : [0], ...CORNERS[k++] });
  }
}

/** The town's wall: whitewash on a foot of stone, half-round tiles laid across its top, a pillar every nine metres, a gate at either end where the lanes come to it */
function wall(shop: ReliefShop, wood: Paint, satin: Paint): void {
  const h = 1.12;
  const run = (m: Matrix, long: number, seed: number, gate?: number): void => {
    const n = Math.round(long / 4.6), l = long / n, clear = (u: number, much: number) => gate === undefined || Math.abs(u - gate) > much;
    for (let k = 0; k < n; k++) for (const [a, b] of gate === undefined || Math.abs((k + 0.5) * l - long / 2 - gate) > l / 2 + 2.6 ? [[k * l, (k + 1) * l]] : [[k * l, Math.min((k + 1) * l, gate + long / 2 - 2.6)], [Math.max(k * l, gate + long / 2 + 2.6), (k + 1) * l]]) {
      if (b - a < 0.3) continue;
      shop.put(satin, eased(b - a - 0.02, h + 0.6, 0.8, 0.09), by(m, (a + b) / 2 - long / 2, -0.6, 0), { tint: LIME(seed + k) });
      shop.put(wood, eased(b - a - 0.02, 0.76, 0.94, 0.06), by(m, (a + b) / 2 - long / 2, -0.6, 0), { tint: FOOT(seed + k) });
    }
    for (let k = 0, t = Math.round(long / 0.55); k < t; k++) { const u = ((k + 0.5) / t - 0.5) * long; if (clear(u, 2.6)) shop.put(satin, TILE, at(0, 0, 0, 0, 1, 1, 1, -RIGHT).multiply(by(m, u, h - 0.02, 0)), { tint: tone(DOME, seed * 7 + k, 0.3) }); }
    for (let k = 0, p = Math.round(long / 9.3); k <= p; k++) {
      const u = (k / p - 0.5) * long;
      if (!clear(u, 3.6)) continue;
      shop.put(satin, eased(1.14, h + 1.1, 1.14, 0.1), by(m, u, -0.6, 0), { tint: LIME(seed * 3 + k) }); shop.put(wood, eased(1.36, 0.16, 1.36, 0.05), by(m, u, h + 0.5, 0), { tint: FOOT(seed + k) });
      if (k % 2) jug(shop, wood, by(m, u, h + 0.66, 0), 1.15, seed + k); else potted(shop, wood, satin, by(m, u, h + 0.64, 0), 1.35, seed * 5 + k);
    }
  };
  run(at(0, 0, -WALL.z, Math.PI), WALL.x * 2, 1331); run(at(0, 0, WALL.z), WALL.x * 2, 1341);
  for (const s of [-1, 1]) { run(at(s * WALL.x, 0, 0, s * RIGHT), WALL.z * 2, 1351 + s * 4, s * GATE); gateway(shop, wood, at(s * WALL.x, 0, GATE, s * RIGHT), 5.2, 1.15, 2.7, 1360 + s, { rock: LIME, leaf: stain(0.27, 0.49, 0.61) }); }
}

/** The arch over the back street: two piers in the mouths of the alleys, a ring of cut stones, and a flat top over it, low enough that what a level lays on it covers it */
function archway(shop: ReliefShop, wood: Paint, satin: Paint): void {
  const m = at(0, 0, 10, RIGHT), spring = 4.1, r = 1.8, top = 6.5;
  for (const s of [-1, 1]) {
    ashlar(shop, satin, by(m, s * 2.4, -0.3, 0), 1.15, spring + 0.3, 1.5, 1364 + s, LIME, { course: 0.8, long: 1.2 });
    shop.put(wood, eased(1.36, 0.22, 1.72, 0.05), by(m, s * 2.38, spring - 0.1, 0), { tint: MARBLES(3 + s) });
  }
  const over: Pt[] = [[-3, 0], ...Array.from({ length: 13 }, (_, k): Pt => { const a = Math.PI * (1 - k / 12); return [Math.cos(a) * (r + 0.5), Math.sin(a) * (r + 0.5)]; }), [3, 0], [3, top - spring - 0.24], [-3, top - spring - 0.24]];
  shop.put(satin, cutout(over, 1.36), at(0, spring + 0.1, 0).multiply(m), { tint: LIME(7) });
  archRing(shop, wood, at(0, spring + 0.1, 0).multiply(m), r, 0.56, 1.54, 1367, { rock: MARBLES });
  cornice(shop, wood, m, 6.3, top - 0.14, 1.8, 1368, MARBLES, 0.22);
}

/** The block the giant stands on: two steps, a die of white stone with the key round it, a cornice; how high its top is over the frame */
function plinth(shop: ReliefShop, wood: Paint, m: Matrix, h: number): void {
  shop.put(wood, eased(7.6, 1.2, 5.6, 0.07), at(0, -0.85, 0).multiply(m), { tint: MARBLES(1) }); shop.put(wood, eased(6.7, 0.4, 4.8, 0.06), at(0, 0.34, 0).multiply(m), { tint: MARBLES(5) });
  ashlar(shop, wood, at(0, 0.72, 0).multiply(m), 5.8, h - 1.06, 4, 1370, MARBLES, { course: 0.86 });
  cornice(shop, wood, m, 6.3, h - 0.34, 4.5, 1371, MARBLES, 0.34);
  for (const [w, out, side] of [[5.2, 2.03, 0], [3.5, 2.93, 1], [3.5, 2.93, 3]]) {
    const f = at(0, 0, 0, side * RIGHT).multiply(m), n = Math.round(w / 0.86);
    shop.put(wood, eased(w + 0.24, 1.02, 0.1, 0.03), by(f, 0, h * 0.5 - 0.5, out), { tint: DOME });
    shop.put(wood, inlaid((u, v) => [(u / n - 0.5) * w, h * 0.5 - 0.33 + v * 0.68, out + 0.065], n, 0.075, () => [0, 0, 1]), f, { tint: GILT });
  }
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "a1rel"), paints = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and blocks show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }
    const trod = (x: number, z: number) => lie.hills.read(x, z), hills = (x: number, z: number) => trod(x, z) + LEVEL.turf, { low: foot } = footing(shop, wood, height);

    // ---- the rock of the island and the floor of the town: veneers under one printed sheet
    const paved = lie.flags.over(0), hole = (l: Pt[]) => l.slice().reverse(), sheet = new Sheet(scene, "a1rel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet;
    sheet.grain([...lie.coast, ...paved.map(hole)], print, ROCK.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(paved, print, FLAGS.cut.run, GRAIN.long, GRAIN.across, 0.26, [11, 47]);
    // crazy paving: rows of stones whose corners have all slipped a little, no two of one shade, whitewash in the joints
    ctx.save();
    ctx.beginPath();
    for (const l of paved) { l.forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
    ctx.clip();
    const long = 1.25, wide = 1.75, corner = (i: number, j: number): Pt => [-57 + i * long + (hash(i * 71 + j, 61) - 0.5) * 0.95, -37 + j * wide + (hash(i * 71 + j, 62) - 0.5) * 0.95];
    ctx.strokeStyle = "rgba(255,247,228,0.62)"; ctx.lineWidth = 0.17; ctx.lineJoin = "round";
    for (let j = 0; j < 43; j++) for (let i = j % 2; i < 92; i += 2) {
      ctx.beginPath();
      [corner(i, j), corner(i + 1, j), corner(i + 2, j), corner(i + 2, j + 1), corner(i + 1, j + 1), corner(i, j + 1)].forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z));
      ctx.closePath();
      ctx.fillStyle = hash(i * 13 + j, 63) < 0.5 ? `rgba(70,52,40,${(0.2 * hash(i + j * 50, 64)).toFixed(3)})` : `rgba(255,236,205,${(0.24 * hash(i + j * 50, 65)).toFixed(3)})`;
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    sheet.burn(lie.coast, 0.34);
    const tex = sheet.done(), ground = shop.sheeted("ground", tex, SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true }), bank = shop.sheeted("bank", tex, SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35 });
    const rock = under(ROCK.stain, GRAIN.light);
    for (const l of lie.coast) {
      shop.veneer(bank, l, LEVEL.rock, ROCK.cut, rock); shop.edge(bank, l, LEVEL.rock + 0.008, 0.42, ROCK.cut, rock);
      // (its sides four beds deep, some standing out and some worn back)
      const out = outward(l), thick = (LEVEL.rock - LEVEL.sea + 0.3) / 4;
      for (let k = 0; k < 4; k++) { const back = [0, 0.16, 0.07, 0.24][k]; shop.put(wood, sawn(l.map(([x, z], j): Pt => [x - out[j][0] * back, z - out[j][1] * back]), LEVEL.rock - k * thick, LEVEL.rock - (k + 1) * thick), undefined, { tint: bed(k) }); }
    }
    shop.drape(ground, lie.flags.surface(0, trod), FLAGS.cut, under(FLAGS.stain, GRAIN.light));
    for (const l of paved) shop.put(wood, sawn(l, trod, LEVEL.rock - 0.1), undefined, { tint: between(BURNT, FLAGS.stain, 0.4) });
    // a round of thin stone let into the paving before the town and behind it
    for (const z of [-30.6, 30.6]) {
      const y = 0.02;
      sunburst(shop, wood, 0, y, z, 1.5, 12, DOME, OCHRE, OCHRE);
      for (const [r0, r1, tint] of [[1.62, 1.8, SLATE], [2.66, 2.86, SLATE]] as const) shop.put(wood, band(0, y, z, r0, r1, 48), undefined, { tint });
      shop.put(wood, keyRing(0, y, z, 1.94, 2.52, 15), undefined, { tint: DOME });
    }

    // ---- the turf of the meadows and the gardens, let in between the lanes: thick boards with the Turned wood sets' own lawn on them
    const lawn = shop.paint("lawn", rgb(0.47, 0.7, 0.29), { rough: 1, texture: paints.felt, tile: 3.5, glow: 0.08 });
    // (the crests a little sunnier and the hollows a little deeper than the lamp alone makes them)
    const turf: Geo = lie.turf.surface(0.3, hills);
    turf.c = [];
    for (let q = 1; q < turf.p.length; q += 3) { const t = Math.min(1, turf.p[q] / 1.7); turf.c.push(0.9 + 0.24 * t, 0.94 + 0.13 * t, 1 - 0.1 * t, 1); }
    shop.put(lawn, turf, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.rock - 0.1);

    // ---- the sea and what sails there, the table, other islands along the sky
    seaAndTable(shop, paints, wood, inland, LEVEL.sea, {
      sky: [[1, 0.95, 0.84], [0.85, 0.93, 0.92], [0.6, 0.84, 0.93], [0.38, 0.69, 0.9], [0.24, 0.54, 0.83]], cloud: [1, 0.99, 0.96], clouds: 5,
      hills: [{ up: 6, rough: 9, colour: [0.7, 0.77, 0.87] }, { up: 3.4, rough: 6.5, colour: [0.62, 0.69, 0.76] }],
      sea: [{ up: 2.4, colour: [0.5, 0.84, 0.86] }, { up: 0.8, colour: [0.27, 0.7, 0.79] }, { up: -1, colour: [0.14, 0.52, 0.68] }],
    }, AEGEAN);
    seaRose(shop, 88, -34, 8, LEVEL.sea);

    town(shop, wood, satin);
    wall(shop, wood, satin);
    archway(shop, wood, satin);

    // ---- the planters: cypresses in those at the back; in the near ones herbs, low enough to look over
    for (const o of layout.obstacles) {
      if (o.type !== "box" || o.halfX !== 3.5 || o.halfZ !== 1.2) continue;
      const { x, z } = o.center, y = foot(x, z), k = Math.round(x) + 60;
      shop.put(satin, eased(7, 1.3, 2.4, 0.12), at(x, y - 0.3, z), { tint: LIME(k) }); shop.put(wood, eased(7.12, 0.6, 2.52, 0.05), at(x, y - 0.3, z), { tint: FOOT(k) });
      for (const [w, d, u, v] of [[7.16, 0.4, 0, 1.08], [7.16, 0.4, 0, -1.08], [0.4, 1.8, 3.38, 0], [0.4, 1.8, -3.38, 0]]) shop.put(wood, eased(w, 0.18, d, 0.05), at(x + u, y + 0.98, z + v), { tint: FOOT(k + 1) });
      shop.put(wood, eased(6.5, 0.2, 1.9, 0.04), at(x, y + 0.86, z), { tint: stain(0.36, 0.25, 0.17) });
      if (z > 0) for (let j = 0; j < 4; j++) cypress(shop, satin, x - 2.4 + j * 1.6, y + 1, z + (hash(k + j, 5) - 0.5) * 0.5, 4.8 + 1.8 * hash(k + j, 6), tone(PINE, k + j, 0.3), k + j);
      else for (let j = 0; j < 9; j++) { const r = 0.5 + 0.2 * hash(k + j, 7); shop.put(satin, ballGeo(r, 11), at(x - 2.8 + j * 0.7, y + 1.12 + r * 0.42, z + (j % 2 ? 0.36 : -0.36), j, 1, 0.84, 1), { tint: tone(j % 3 === 1 ? LAVENDER : HERB, k + j, 0.3) }); }
    }
    // jugs and pots by the houses' walls, where those stand back from the street and no one is set down
    for (const [x, z] of [[-9.8, 14.3], [-3, 14.4], [-21.6, 14.5], [-9.6, -13.6], [-2.4, -13.6], [3, -14], [9.4, -14], [14, -5.4], [2.4, -5.8], [22, -5.3], [-21.6, -7]] as Pt[]) { const y = foot(x, z), k = Math.round(x * 7 + z + 400); jug(shop, wood, at(x, y, z), 0.95, k); potted(shop, wood, satin, at(x + 0.66, y, z + 0.06), 1.05, k); }

    // ---- behind the wall: the giant on his headland, fires before him
    const front = Math.PI, base = at(GIANT.x, LEVEL.rock, GIANT.z, front);
    plinth(shop, wood, base, GIANT.plinth);
    colossus(shop, wood, at(0, GIANT.plinth, 0).multiply(base), GIANT.h, { ...CARVED, skin: stain(0.95, 0.9, 0.8), cloth: stain(0.89, 0.83, 0.72) });
    for (const s of [-1, 1]) { ashlar(shop, wood, at(GIANT.x + s * 5.4, LEVEL.rock - 0.2, 37.6), 1.3, 1.7, 1.3, 1373 + s, MARBLES, { course: 0.8, long: 1.4 }); brazier(shop, wood, lit, at(GIANT.x + s * 5.4, LEVEL.rock + 1.5, 37.6), 1.7); }
    const crag = (x: number, z: number, r: number, h: number, seed: number): void => boardRock(shop, wood, x, LEVEL.rock - 0.1, z, r, h, stain(0.72, 0.61, 0.48), stain(0.93, 0.86, 0.74), seed);
    crag(-28, 43, 2.6, 3.2, 41); crag(-13.4, 45, 2.2, 2.4, 42); crag(-23.4, 47.4, 3, 2.6, 43);
    // the temple on its islet
    const isle = at(ISLET.x, LEVEL.rock, ISLET.z - 1.4, front);
    temple(shop, wood, isle, { w: 8.4, d: 6.2, h: 3.1, front: 6, side: 4, seed: 1376, sign: "shield", field: DOME });
    fallen(shop, wood, ISLET.x - 6.4, ISLET.z - 2.6, 0.9, 0.36, 3, () => LEVEL.rock, 1377);
    // the light at the harbour's mouth, and the mills on the other shore
    pharos(shop, wood, satin, lit, at(-63.4, LEVEL.rock, 30.6, front + 0.35), 9.6, 1378);
    mill(shop, wood, satin, at(63.6, LEVEL.rock, 0.4, front + 0.95), 2.3, 4.6, 1380, 0.2); mill(shop, wood, satin, at(66.6, LEVEL.rock, 9.2, front + 0.85), 2, 4, 1381, 0.5);
    // trees along the shore, and a chapel on the harbour's arm
    for (const [x, z, h] of [[-26.6, 39, 5.4], [-12.6, 39.4, 4.8], [36.8, 49.4, 4.4], [25.6, 51.4, 4.8], [-66, 27, 4], [60.6, 14, 4.6], [5, 38.6, 4.6], [7.4, 39.2, 5.4], [47, 38.8, 5]]) cypress(shop, satin, x, LEVEL.rock, z, h, tone(PINE, x + 90, 0.3), Math.round(x) + 90);
    for (const [x, z, r] of [[-31, 39.6, 1.2], [-16.4, 48, 1.3], [-9, 40, 1.1], [36, 53, 1.2], [58.6, -6, 1.2], [68, 3.4, 1.1], [-60, -20, 1.2], [40, -39.6, 1.2], [18, 38.8, 1.2]]) olive(shop, wood, satin, x, LEVEL.rock, z, r, 0.7, Math.round(x) + 200);
    house(shop, wood, satin, at(-63.4, LEVEL.rock, -25.4, front), { w: 4.4, d: 5, h: 2.4, seed: 97, pots: 1, doors: [0] });
    dome(shop, wood, satin, at(-63.4, LEVEL.rock + 2.4, -25.4), 1.7, DOME, 98, 0.6);

    // ---- the harbour under the left gate: a stair down to a jetty, boats at it, a long ship lying off
    const sea = LEVEL.sea;
    steps(shop, wood, at(-61.4, 0, GATE, -RIGHT), 3.2, sea + 0.75, LEVEL.rock, 2.6, FOOT(8), 1384, { rise: 0.3 });
    jetty(shop, wood, at(-61.35, sea, GATE, -RIGHT), 11, 0);
    for (const [x, z, long, way, hull, strake] of [[-65, 4.6, 4.6, 0.2, stain(0.9, 0.87, 0.8), DOME], [-69.4, -1.6, 5, 1.4, stain(0.33, 0.55, 0.6), stain(0.93, 0.78, 0.48)], [-64.6, -5, 4.2, 2.5, stain(0.82, 0.6, 0.36), stain(0.9, 0.87, 0.8)], [44, 42.4, 4.4, 1.1, stain(0.88, 0.85, 0.78), stain(0.76, 0.5, 0.34)]] as const) caique(shop, wood, satin, at(x, sea, z, way), long, hull, strake, Math.round(x) + 99);
    trireme(shop, wood, satin, -76, sea, 14, 15, -1.9, { bare: true });
    trireme(shop, wood, satin, 84, sea, 22, 16, 2.6, { sign: DOME });
    trireme(shop, wood, satin, 4, sea, 66, 14, 0.2, { sail: stain(0.95, 0.8, 0.54) });
    crag(-84, -8, 2.4, 2, 44); crag(80, 36, 2.8, 2.6, 45); crag(78, -40, 2.4, 1.8, 46); crag(-76, 56, 2.2, 2, 47);
    heap(shop, wood, [Array.from({ length: 20 }, (_, k): Pt => { const a = k * 18 * DEG, r = 3 + 0.7 * hash(k, 9); return [ISLET.x + Math.cos(a) * r * 1.9, ISLET.z + 3.4 + Math.sin(a) * r * 0.5]; })], LEVEL.rock + 0.8, LEVEL.rock - 0.2, { colour: bed, seed: 1385 });
    finishSet(shop, paints);
    return undo;
  },
};

export default design;
export { ground } from "../land/ancient_1";
