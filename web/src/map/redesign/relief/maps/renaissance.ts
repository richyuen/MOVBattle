// The Renaissance's square as the campaign's map would have it: an ideal city on an island walled like a star, its square a floor of inlaid boards with a
// star of twelve points woven across the middle. A palace on two storeys of arches stands at the back, a gallery round the corner beside it, rows of painted
// houses down either side, and a canal before it all with gondolas on it and two bridges over to a low row of boathouses and gardens. Behind the houses, past
// where anyone walks, a bell tower, a cathedral under a ribbed dome, lawns and cypresses.
// Layout (kept): the ground is level, and the colliders and the canal are those of map/tabs/renaissance.ts. Men walk in under the palace and the gallery and
// out by the street under the covered bridge, so all within the old rim (54 by 48 m) is ground at the battle's height with nothing on it but slender columns.
import type { Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, cap, hash, housePaints, rgb, room, turn, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { by, tone } from "../joinery";
import { GALLERY, campanile, duomo, gallery, palace, passage, tempietto } from "../duomo";
import { Lay, outward } from "../lay";
import { coping, courses, pennant } from "../masonry";
import { ASHLAR, GREEN, IVORY, PLASTER, TILE, WALNUT, arcade, balustrade, cannon, cypress, gateway, gates, gondola, lamp, light, mooring, orangeTree, palazzo, parterre, sentry, teeth, tiled, upright, type House, type TownPaints } from "../palazzi";
import { BURNT, ballTree } from "../scenery";
import { eased, oblong, steps } from "../storeys";
import { GRAIN, SPAN, cut, finishSet, fleet, landGrain, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, shining, stain, under } from "../veneer";

/** An afternoon: the lamp before the square and a little to its left, so that the palace is lit and the houses' shade lies along the square's edge */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.92, 0.77), lampPower: 1.28, fill: rgb(0.9, 0.95, 1.08), fillPower: 0.66, sun: { up: 45, turn: 171 } };
const LEVEL = { canal: -1.2, sea: -2.7 };
/** The square and the canal before it (map/tabs/renaissance.ts); `seam`: where the ground is parted to be laid round the canal */
const SQUARE = { x: 43.5, z0: -24.45, z1: 29.55 }, CANAL = { x: 43, z0: -29.9, z1: -24.9, seam: -27.4 };
const GROUND = { stain: stain(0.92, 0.77, 0.58), cut: cut(0.06, 1.3, [0, 0], 90) };
/** The walls, from the middle of the front round by the right to the middle of the back: a curtain between two bastions, and so on; the left is their mirror */
const WALL: Pt[] = [[41, -50], [43, -58], [71, -66], [67, -37], [60, -35], [60, 0], [66, -1], [79, 11], [66, 23], [60, 22], [60, 45], [67, 47], [66, 73], [44, 73], [42, 66], [9, 66], [8, 70], [0, 79]];
const OUT: Pt[] = [...WALL, ...WALL.slice(0, -1).reverse().map(([x, z]): Pt => [-x, z])], POINTS: Pt[] = [[71, -66], [79, 11], [66, 73]];
const PINK = PLASTER.rose, BLUE = stain(0.36, 0.55, 0.62), PLUM = stain(0.58, 0.4, 0.52), GOLD = stain(0.95, 0.72, 0.32), SAGE = stain(0.56, 0.66, 0.5);

/** The houses down either side: how far along z each reaches from the last, its storeys, its walls */
type Plot = [to: number, floors: number, wall: House["wall"], more?: Partial<House>];
const LEFT: Plot[] = [[-19.4, 3, PLASTER.ochre, { shops: GREEN }], [-12, 4, PLASTER.salmon, { top: "teeth" }], [-2.4, 3, PLASTER.cream, { shutter: BLUE }], [3, 4, PLASTER.straw], [8.79, 3, PINK, { shops: GOLD }]];
/** (no storeys: a gate between two houses; a level of the campaign opens a street there, relief/levels/renaissance.ts) */
const RIGHT: Plot[] = [[-19, 3, PLASTER.straw, { shutter: BLUE }], [-11.5, 4, PLASTER.salmon, { top: "teeth" }], [-2.5, 3, PLASTER.cream, { shops: PLUM }], [5, 4, PLASTER.ochre], [10.2, 3, PINK], [13.8, 0, PLASTER.cream], [19, 3, PLASTER.straw, { shutter: BLUE }], [24, 4, PLASTER.sage, { top: "teeth", shutter: WALNUT }]];

/** How far inside the walls a place lies, m; less than nothing outside them */
const inland = (x: number, z: number): number => {
  let d = Infinity, inside = false;
  for (let k = 0, n = OUT.length; k < n; k++) {
    const [a, b] = OUT[k], [c, e] = OUT[(k + 1) % n], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t));
    if (b > z !== e > z && x < a + ((z - b) / (e - b)) * (c - a)) inside = !inside;
  }
  return inside ? d : -d;
};

// ---- the floor ---------------------------------------------------------------------------------------------------------------------------

const shrunk = (loop: Pt[], much: number): Pt[] => { const out = outward(loop); return loop.map(([x, z], k): Pt => [x - out[k][0] * much, z - out[k][1] * much]); };
const quad = (x0: number, x1: number, z0: number, z1: number, g = 0.03): Pt[] => [[x0 + g, z0 + g], [x1 - g, z0 + g], [x1 - g, z1 - g], [x0 + g, z1 - g]];

/** The square's floor: warm boards and pale ones in squares, each cut from its own piece; a border round them, and the star over the middle of them */
function paving(shop: ReliefShop, floor: Paint): void {
  const pale = stain(0.96, 0.89, 0.75), warm = stain(0.91, 0.77, 0.58), rose = stain(0.93, 0.83, 0.67), rail = stain(0.74, 0.53, 0.37), side = 5.6, mid = (SQUARE.z0 + SQUARE.z1) / 2, hx = side * 7.5, hz = side * 4.5;
  let n = 0;
  const lay = (loop: Pt[], tint: House["wall"], y = 0.008, much = 0.07): void => shop.put(floor, cap(loop, y), undefined, { tint: tone(tint, ++n, much), pick: true });
  const A = 17.6, B = 14.2, oval = (q: number, t: number): Pt => [A * q * Math.sin(t), mid + B * q * Math.cos(t)];
  for (let i = 0; i < 15; i++) for (let j = 0; j < 9; j++) {
    const x = -hx + i * side, z = mid - hz + j * side, m: Pt = [x + side / 2, z + side / 2], corners: Pt[] = [[x, z], [x + side, z], [x + side, z + side], [x, z + side]];
    if (corners.every(([a, b]) => Math.hypot(a / A, (b - mid) / B) < 0.97)) continue;
    if ((i + j) % 2) { for (const s of [0, 1]) lay(i % 2 ? quad(x + (s * side) / 2, x + ((s + 1) * side) / 2, z, z + side) : quad(x, x + side, z + (s * side) / 2, z + ((s + 1) * side) / 2), pale); continue; }
    const half = corners.map(([a, b], k): Pt => [(a + corners[(k + 1) % 4][0]) / 2, (b + corners[(k + 1) % 4][1]) / 2]);
    corners.forEach((c, k) => lay(shrunk([c, half[k], half[(k + 3) % 4]], 0.04), warm));
    lay(shrunk(half, 0.04), rose);
    lay(shrunk(half.map(([a, b]): Pt => [m[0] + (a - m[0]) * 0.36, m[1] + (b - m[1]) * 0.36]), 0), warm, 0.014);
  }
  // the border: a rail, a band of pale boards with a lozenge over every joint, a rail
  for (const [x0, x1, z0, z1, long] of [[-SQUARE.x, SQUARE.x, SQUARE.z0, mid - hz, true], [-SQUARE.x, SQUARE.x, mid + hz, SQUARE.z1, true], [-SQUARE.x, -hx, mid - hz, mid + hz, false], [hx, SQUARE.x, mid - hz, mid + hz, false]] as Array<[number, number, number, number, boolean]>) {
    const w = long ? z1 - z0 : x1 - x0, l = long ? x1 - x0 : z1 - z0, many = Math.round(l / 2.8), step = l / many, place = (a: number, b: number): Pt => (long ? [x0 + a, z0 + b] : [x0 + b, z0 + a]);
    for (let k = 0; k < many; k++) {
      const strip = (b0: number, b1: number): Pt[] => [place(k * step + 0.02, b0), place((k + 1) * step - 0.02, b0), place((k + 1) * step - 0.02, b1), place(k * step + 0.02, b1)], a = k * step, c = w / 2, r = w * 0.3;
      lay(strip(0.02, 0.26), rail); lay(strip(0.3, w - 0.3), pale); lay(strip(w - 0.26, w - 0.02), rail);
      if (k) lay([place(a - r * 1.4, c), place(a, c - r), place(a + r * 1.4, c), place(a, c + r)], k % 2 ? warm : SAGE, 0.014);
    }
  }
  // the star: twelve strands of ivory each way, wound out from the middle, and a piece of wood let in wherever they leave room. (All of it lies lower than the battle's marks, 0.025)
  const J = 7, q0 = 0.17, grow = (0.9 / q0) ** (1 / J), at12 = (j: number, k: number): [number, number] => [q0 * grow ** j, (k + (j % 2 ? 0.5 : 0)) * 30 * DEG], stains = [stain(0.81, 0.61, 0.45), stain(0.91, 0.74, 0.51)];
  const run = (a: [number, number], b: [number, number]): Pt[] => Array.from({ length: 5 }, (_, k) => oval(a[0] * (b[0] / a[0]) ** (k / 5), a[1] + (b[1] - a[1]) * (k / 5)));
  lay(Array.from({ length: 96 }, (_, k) => oval(1.03, (k / 96) * Math.PI * 2)), rail, 0.011, 0);
  lay(Array.from({ length: 96 }, (_, k) => oval(1.012, (k / 96) * Math.PI * 2)), pale, 0.014, 0);
  for (let j = 0; j < J; j++) for (let k = 0; k < 12; k++) {
    const odd = j % 2, foot = at12(j, k), l = at12(j + 1, k - 1 + odd), r = at12(j + 1, k + odd), over = at12(j + 2, k);
    if (j < J - 1) lay(shrunk([...run(foot, r), ...run(r, over), ...run(over, l), ...run(l, foot)], 0.13), stains[odd], 0.017);
    else lay(shrunk([...run(foot, r), ...Array.from({ length: 5 }, (_, i) => oval(r[0], r[1] + ((l[1] - r[1]) * i) / 5)), ...run(l, foot)], 0.13), stains[odd], 0.017);
  }
  for (let k = 0; k < 24; k++) { const a = k * 15 * DEG + 0.02, b = (k + 1) * 15 * DEG - 0.02; lay([...[0, 0.5, 1].map((t) => oval(0.93, a + (b - a) * t)), ...[1, 0.5, 0].map((t) => oval(0.985, a + (b - a) * t))], k % 2 ? warm : SAGE, 0.017); }
  // its heart, a star of its own and a boss
  const heart: Pt[] = Array.from({ length: 24 }, (_, k) => oval(k % 2 ? q0 * grow : q0 * 0.9, k * 15 * DEG));
  lay(shrunk(heart, 0.12), SAGE, 0.017);
  lay(Array.from({ length: 24 }, (_, k) => oval(k % 2 ? q0 * 0.78 : q0 * 0.36, k * 15 * DEG)), GOLD, 0.0195);
  lay(Array.from({ length: 20 }, (_, k) => oval(q0 * 0.26, k * 18 * DEG)), rail, 0.022);
}

/** The floor of a walk under arches: tiles of clay and of stone by turns */
function tiles(shop: ReliefShop, floor: Paint, x0: number, x1: number, z0: number, z1: number): void {
  const a = Math.round((x1 - x0) / 1.15), b = Math.round((z1 - z0) / 1.15), u = (x1 - x0) / a, v = (z1 - z0) / b, clay = stain(0.84, 0.6, 0.44), stone = stain(0.93, 0.85, 0.71);
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) shop.put(floor, cap(quad(x0 + i * u, x0 + (i + 1) * u, z0 + j * v, z0 + (j + 1) * v, 0.025), 0.012), undefined, { tint: tone((i + j) % 2 ? clay : stone, i * 31 + j, 0.1), pick: true });
}

// ---- the canal and what stands before it ----------------------------------------------------------------------------------------------------

/** The canal's walls and the kerb along them, and at either end the low arch it goes on by, under the houses */
function quays(shop: ReliefShop, wood: Paint): void {
  const { x, z0, z1 } = CANAL, foot = LEVEL.canal - 0.4, h = -foot - 0.16;
  for (const [m, w, seed] of [[at(0, foot, z1 + 0.3, Math.PI), x * 2, 1461], [at(0, foot, z0 - 0.3), x * 2, 1462], [at(x + 0.3, foot, (z0 + z1) / 2, -90 * DEG), z1 - z0, 1463], [at(-x - 0.3, foot, (z0 + z1) / 2, 90 * DEG), z1 - z0, 1464]] as Array<[Matrix, number, number]>) courses(shop, wood, m, w, h, 0.6, seed, undefined, ASHLAR);
  for (const [z, d] of [[z1 + 0.24, 0.52], [z0 - 0.3, 0.64]]) for (let k = 0, n = 48; k < n; k++) shop.put(wood, box((x * 2) / n - 0.04, 0.2, d), at(((k + 0.5) / n - 0.5) * x * 2, -0.18, z), { tint: ASHLAR(k + z), pick: true });
  for (const s of [-1, 1]) {
    shop.put(wood, box(0.7, 0.2, z1 - z0 + 1.2), at(s * (x + 0.33), -0.18, (z0 + z1) / 2), { tint: ASHLAR(s + 5), pick: true });
    const arch = (w: number, r: number): Pt[] => Array.from({ length: 13 }, (_, k): Pt => [Math.cos((k / 12) * Math.PI) * w, Math.sin((k / 12) * Math.PI) * r]), m = at(s * x, LEVEL.canal, (z0 + z1) / 2, -s * 90 * DEG);
    shop.put(wood, upright(arch(1.9, 0.98), 0.1, 0.03), by(m, 0, 0, 0.1), { tint: IVORY });
    shop.put(wood, upright(arch(1.62, 0.78), 0.04, 0.02), by(m, 0, 0, 0.13), { tint: BURNT });
  }
}

/** A humped footbridge of stone over the canal: its steps, its sides cut to an arch, a balustrade that goes over with it */
function footbridge(shop: ReliefShop, p: TownPaints, x: number): void {
  const half = 3.15, wide = 1.6, hump = 1.25, m = at(x, 0, (CANAL.z0 + CANAL.z1) / 2, 90 * DEG), deck = (u: number): number => hump * (1 - (u / half) ** 2) + 0.03, n = 14;
  for (let k = 0; k < n; k++) { const u = -half + ((k + 0.5) * half * 2) / n, y = Math.max(deck(u - half / n), deck(u + half / n)); shop.put(p.wood, eased((half * 2) / n + 0.02, 0.34, wide * 2, 0.03), at(u, y - 0.34, 0).multiply(m), { tint: ASHLAR(k + x) }); }
  const over = Array.from({ length: 15 }, (_, k): Pt => { const u = -half + (k / 14) * half * 2; return [u, deck(u) + 0.12]; }), under = Array.from({ length: 13 }, (_, k): Pt => { const a = (k / 12) * Math.PI; return [Math.cos(a) * 2.35, LEVEL.canal + 0.1 + Math.sin(a) * 1.75]; });
  for (const s of [0, 1]) {
    const f = at(0, 0, 0, s * Math.PI).multiply(m), post = turn(new Profile([[0.06, 0.07], [0.24, 0.115], [0.44, 0.05], [0.66, 0.08]]), 7, 1);
    shop.put(p.wood, upright([...over, [half, LEVEL.canal - 0.1], [2.35, LEVEL.canal - 0.1], ...under, [-2.35, LEVEL.canal - 0.1], [-half, LEVEL.canal - 0.1]], 0.3, 0.04, true), by(f, 0, 0, wide + 0.2), { tint: PLASTER.cream });
    for (let k = 0; k < 11; k++) { const a = ((k + 0.5) / 11) * Math.PI; shop.put(p.wood, box(0.3, 0.56, 0.12), by(f, Math.cos(a) * 2.35, LEVEL.canal + 0.1 + Math.sin(a) * 1.75, wide + 0.2, 0, 0, Math.PI / 2 - a), { tint: k === 5 ? IVORY : ASHLAR(k + 40) }); }
    for (let k = 0; k < 14; k++) {
      const u = (k - 6.5) * 0.44, lean = Math.atan2(deck(u + 0.05) - deck(u - 0.05), 0.1);
      shop.put(p.satin, post, by(f, u, deck(u) + 0.1, wide + 0.06), { tint: IVORY });
      shop.put(p.wood, box(0.5, 0.13, 0.32), by(f, u, deck(u) + 0.76, wide + 0.06, 0, 0, -lean), { tint: IVORY });
    }
    for (const e of [-1, 1]) { shop.put(p.wood, box(0.44, 1.05, 0.44), by(f, e * half, 0, wide + 0.06), { tint: IVORY }); shop.put(p.wood, ballGeo(0.24, 9), by(f, e * half, 1.25, wide + 0.06), { tint: IVORY }); }
  }
}

/** A garden on a terrace of stone, a balustrade before it and behind, trees clipped round and small */
function terrace(shop: ReliefShop, p: TownPaints, lawn: Paint, x: number, z: number, w: number, d: number, seed: number): void {
  const h = 0.95, m = at(x, 0, z), rear = at(0, 0, 0, Math.PI).multiply(m);
  courses(shop, p.wood, m, w, h - 0.08, d, seed, undefined, ASHLAR);
  shop.put(p.wood, box(w + 0.1, 0.16, d + 0.16), at(0, h - 0.12, 0).multiply(m), { tint: IVORY });
  shop.put(lawn, cap(oblong(-w / 2 + 0.6, w / 2 - 0.6, -d / 2 + 0.6, d / 2 - 0.6, 0.3), h + 0.07), m);
  for (const f of [m, rear]) balustrade(shop, p, f, 0, h + 0.04, d / 2 - 0.22, w - 0.2, 0.7);
  for (const s of [-1, 1]) { orangeTree(shop, p, at(x + s * w * 0.3, h + 0.05, z), 0.9, seed + s); for (const e of [-1, 1]) ballTree(shop, p.satin, x + s * w * 0.1, h + 0.1, z + e * 1.3, 0.42, 0.06, GREEN, seed + s + e * 2); }
  shop.put(p.satin, turn(new Profile([[0, 0.5], [0.24, 0.5], [0.3, 0.3], [0.9, 0.16], [1, 0.34], [1.4, 0.4], [1.5, 0.22]]), 14, 2), at(x, h + 0.05, z), { tint: IVORY });
  shop.put(p.gilt, ballGeo(0.24, 9), at(x, h + 1.7, z));
}

/** The boathouse in the middle of the low row: a hall of one storey, its doors behind arches on either side */
function boathouse(shop: ReliefShop, p: TownPaints, m: Matrix, w: number, d: number): void {
  const rear = at(0, 0, 0, Math.PI).multiply(m), n = 4, bay = (w - 0.5) / n;
  shop.put(p.wood, box(w - 0.3, 3.9, d - 1.8), m, { tint: PLASTER.ochre });
  shop.put(p.wood, box(w, 0.12, d + 0.1), m, { tint: ASHLAR(3) });
  for (const f of [m, rear]) {
    arcade(shop, p, by(f, 0, 0.1, d / 2 - 0.1), { n, bay, h: 1.75, r: 0.2, top: 2.05, thick: 0.4, head: "round", wall: PLASTER.cream, roundel: BLUE });
    for (let k = 0; k < n; k++) light(shop, p, f, (k + 0.5 - n / 2) * bay, 0.15, (d - 1.8) / 2, 1.5, 2.5, { lit: k % 2 === 0 });
  }
  for (const s of [-1, 1]) shop.put(p.wood, box(0.4, 3.9, d - 0.3), at(s * (w / 2 - 0.2), 0, 0).multiply(m), { tint: PLASTER.cream });
  shop.put(p.wood, box(w + 0.3, 0.2, d + 0.4), at(0, 3.9, 0).multiply(m), { tint: IVORY });
  tiled(shop, p.wood, at(0, 4.1, 0).multiply(m), w, d, 1.5, 0.4, TILE, 1470);
}

// ---- the set ----------------------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene }) {
    const shop = new ReliefShop(scene, "rnrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.5, 0.45), lit = shop.paint("lit", rgb(1, 0.78, 0.42), { rough: 0.3, glow: 0.6 }), gilt = shop.paint("gilt", rgb(0.94, 0.66, 0.24), { rough: 0.45, metal: 0.45, glow: 0.05 });
    /** the floor is rubbed and waxed: it mirrors a little of what stands on it */
    const floor = shop.paint("floor", rgb(1, 1, 1), { rough: 0.8, wood: 0.34, gloss: 0.22, glow: 0 }), p: TownPaints = { wood, satin, lit, gilt };
    floor.mat.roughness = 0.42; shining(floor, 0.5);
    const lawn = shop.paint("lawn", rgb(0.5, 0.71, 0.3), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 });
    const plan = floorBeingLaid();
    if (plan) plan.grid = 1;

    // ---- the island: one board, parted along the canal's middle, flags drawn on it where there are streets
    const { x, z0, z1, seam } = CANAL, back = OUT.filter(([, z]) => z > seam), front = OUT.filter(([, z]) => z < seam), first = front.findIndex(([a]) => a < 0), sheet = new Sheet(scene, "rnrel_landSheet", SPAN.land, 2048), { ctx } = sheet;
    sheet.grain([OUT], landGrain(), GROUND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    ctx.save();
    ctx.strokeStyle = "rgba(108,74,44,0.4)"; ctx.lineWidth = 0.1;
    ctx.beginPath();
    for (let k = 0; k < 64; k++) { const z = -50 + k * 1.9; ctx.moveTo(-60, z); ctx.lineTo(60, z); for (let u = -60 + 3 * hash(k, 91), j = 0; u < 60; j++, u += 2.2 + 1.8 * hash(k * 70 + j, 92)) { ctx.moveTo(u, z); ctx.lineTo(u, z + 1.9); } }
    ctx.stroke();
    // (what shows between the boards of the square's floor)
    ctx.fillStyle = "rgb(118,84,56)"; ctx.fillRect(-SQUARE.x, SQUARE.z0, SQUARE.x * 2, SQUARE.z1 - SQUARE.z0);
    ctx.restore();
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true }), tint = under(GROUND.stain, GRAIN.light);
    shop.veneer(ground, [[60, seam], ...back, [-60, seam], [-x, seam], [-x, z1], [x, z1], [x, seam]], 0, GROUND.cut, tint);
    shop.veneer(ground, [[-60, seam], ...front.slice(first), ...front.slice(0, first), [60, seam], [x, seam], [x, z0], [-x, z0], [-x, seam]], 0, GROUND.cut, tint);
    paving(shop, floor);
    for (const [a, b, c, d] of [[-18, 18, 30.3, 34.2], [-44, -18.5, 30.3, 33.6], [-46.6, -43.7, 8.8, 30.3]]) tiles(shop, floor, a, b, c, d);

    // ---- the sea, the table, blue hills and golden ones behind
    const sea = seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[1, 0.94, 0.8], [0.9, 0.92, 0.86], [0.7, 0.86, 0.9], [0.5, 0.75, 0.88], [0.36, 0.63, 0.82]], cloud: [1, 0.98, 0.93], clouds: 7,
      hills: [{ up: 7, rough: 9, colour: [0.62, 0.72, 0.84], steep: true }, { up: 5.4, rough: 5.5, colour: [0.6, 0.72, 0.6] }, { up: 2.6, rough: 5.5, colour: [0.74, 0.74, 0.42], trees: "firs" }],
      sea: [{ up: 2.2, colour: [0.5, 0.8, 0.84] }, { up: 0.6, colour: [0.3, 0.66, 0.76] }, { up: -1.1, colour: [0.17, 0.5, 0.65] }],
    });
    seaRose(shop, -34, -84, 8, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[26, -82, 0.2, 9, 2.8, GOLD], [-90, -38, 0.2, 9, 0.6, stain(0.99, 0.96, 0.88)], [92, -34, 0.3, 8, 2.1, stain(0.74, 0.8, 0.62)], [-92, 40, 0.2, 7, 1.2, PLUM], [91, 42, 0.2, 8, 4.4, GOLD]]);

    // ---- the walls: blocks down to the water, a rounded course, a parapet
    OUT.forEach(([a, b], k) => {
      const [c, e] = OUT[(k + 1) % OUT.length], l = Math.hypot(c - a, e - b), nx = (e - b) / l, nz = (a - c) / l, m = (inside: number, y: number) => at((a + c) / 2 - nx * inside, y, (b + e) / 2 - nz * inside, Math.atan2(nx, nz)), foot = LEVEL.sea - 0.4;
      courses(shop, wood, m(0.45, foot), l, -foot - 0.02, 0.9, 1480 + k, undefined, ASHLAR);
      shop.put(wood, turn(new Profile([[-l / 2 - 0.1, 0.2], [l / 2 + 0.1, 0.2]]), 8, 1), at(0, 0, 0, 0, 1, 1, 1, 0, 90 * DEG).multiply(m(0, -0.1)), { tint: IVORY });
      // (the front one is open in the middle, where the stage is)
      for (const [u, long] of k === OUT.length - 1 ? [-1, 1].map((s) => [s * (l / 4 + 1.6), l / 2 - 3.2]) : [[0, l]]) {
        courses(shop, wood, by(m(0.5, 0), u, 0, 0), long - 0.2, 0.8, 0.6, 1530 + k, undefined, ASHLAR);
        coping(shop, wood, by(m(0.5, 0), u, 0, 0), long, 0.8, 0.6, 1580 + k, ASHLAR);
      }
    });

    // ---- the canal
    shop.veneer(sea, [[-x - 0.1, z0 - 0.1], [x + 0.1, z0 - 0.1], [x + 0.1, z1 + 0.1], [-x - 0.1, z1 + 0.1]], LEVEL.canal, { ...cut(0.06, 1.8, [0, 0], 170), sway: 1.2 }, under(stain(0.24, 0.62, 0.71)));
    quays(shop, wood);
    for (const s of [-1, 1]) footbridge(shop, p, s * 26);

    // ---- a house, or a palace, on every collider
    const N = Math.PI, E = 90 * DEG;
    palace(shop, p, at(0, 0, 31, N));
    gallery(shop, p, at(-31.25, 0, 31, N), { w: 25.5, n: 8, walk: 2.6, deep: 3.4, seed: 1441 });
    gallery(shop, p, at(-44, 0, 19.895, E), { w: 22.21, n: 7, walk: 2.6, deep: 2.4, seed: 1442 });
    // (the corner where they meet, a lookout on it)
    shop.put(wood, box(5, GALLERY.top, 6), at(-46.5, 0, 34), { tint: PLASTER.straw });
    shop.put(wood, box(5.6, 0.24, 6.6), at(-46.5, GALLERY.top, 34), { tint: IVORY });
    tiled(shop, wood, at(-34, GALLERY.top + 0.2, 34, N), 31, 6, 2.3, 0.5, TILE, 1443);
    tiled(shop, wood, at(-46.5, GALLERY.top + 0.2, 21, E), 24.6, 5, 2.1, 0.5, TILE, 1444);
    palazzo(shop, p, at(-46.4, 0, 34, N), { w: 4.4, d: 4.4, floors: 5, wall: PLASTER.cream, seed: 1445, rear: true, left: true, right: true });
    passage(shop, p, at(24, 0, 31.6, N), 12, 4.8, 3.3, 1446);
    palazzo(shop, p, at(35, 0, 34.5, N), { w: 10, d: 7, floors: 4, wall: PINK, seed: 1447, rear: true, right: true });
    for (const [z, v, w, h] of [[33, 1.05, 0.9, 1.45], [36.2, 1.05, 0.9, 1.45], [37, 4.2, 0.9, 1.7]]) light(shop, p, at(30, 0, z, -E), 0, v, 0.02, w, h, { shutter: v > 2 ? GREEN : undefined });
    palazzo(shop, p, at(44.5, 0, 28, -E), { w: 7, d: 7, floors: 5, wall: PLASTER.ochre, seed: 1448, rear: true, left: true, right: true });
    for (const [plots, s, d] of [[LEFT, -1, 6], [RIGHT, 1, 6]] as Array<[Plot[], number, number]>) plots.reduce((from, [to, floors, wall, more], k) => {
      const m = at(s * 47, 0, (from + to) / 2, -s * E);
      if (!floors) {
        const w = to - from, f = by(m, 0, 0, d / 2);
        shop.put(wood, box(w, 5.5, d - 0.6), m, { tint: wall });
        gates(shop, p, by(m, 0, 0, d / 2 - 0.28), gateway(shop, p, f, w, wall, 1449));
        for (const g of [f, by(m, 0, 0, -d / 2 + 0.3, N)]) teeth(shop, p, g, 0, 5.5, -0.16, w);
      } else palazzo(shop, p, m, { w: to - from, d, floors, wall, seed: 1400 + k * 3 + s, rear: true, left: k === 0 && s < 0, right: k === 0 && s > 0, ...more });
      return to;
    }, -28);
    // the low row beyond the canal, no higher than the lens can look over
    for (const s of [-1, 1]) {
      palazzo(shop, p, at(s * 40.25, 0, -33.25), { w: 7.5, d: 5.5, floors: 2, wall: s < 0 ? PLASTER.salmon : PLASTER.ochre, seed: 1450 + s, rear: true, left: s < 0, right: s > 0, shutter: s < 0 ? GREEN : BLUE });
      palazzo(shop, p, at(s * 26, 0, -33.25), { w: 6, d: 5.5, floors: 1, bays: 1, wall: PLASTER.cream, seed: 1453 + s, rear: true, left: true, right: true, top: "teeth" });
      palazzo(shop, p, at(s * 18.5, 0, -33.25), { w: 9, d: 5.5, floors: 2, wall: s < 0 ? PLASTER.straw : PINK, seed: 1456 + s, rear: true, left: true, right: true, shops: s < 0 ? undefined : GREEN });
      terrace(shop, p, lawn, s * 32.75, -33.25, 7.3, 5.5, 1459 + s);
      terrace(shop, p, lawn, s * 9.75, -33.25, 8.3, 5.5, 1463 + s);
    }
    boathouse(shop, p, at(0, 0, -33.25), 11, 5.5);

    // ---- past where anyone walks: the bell tower and the cathedral, each on a yard of its own
    campanile(shop, p, at(29.4, 0, 53.4, N));
    duomo(shop, p, at(-33, 0, 48.4, N));

    // ---- lawns between the houses and the walls, streets left between them, cypresses in rows
    const yards: Array<[number, number, number, number]> = [[-52.4, 52.4, -40, 40.5], [-43, -23, 38, 66], [20, 38.8, 38, 60], [-2.4, 2.4, 38, 70], [-3, 3, -52, -38], [-67, -50, 8.8, 13.2], [50, 67, 8.8, 13.2], [-40, 40, 40, 43.6]];
    const green = new Lay(82, 82, 1, (a, b) => { const q = inland(a, b); return q < 1 ? q - 2 : Math.min(q - 2, ...yards.map(([a0, a1, b0, b1]) => Math.max(a0 - a, a - a1, b0 - b, b - b1)), ...[-1, 1].map((s) => Math.hypot(a - s * 68.5, b - 11) - 5.4)); }).mend(14), flush = (): number => 0.05;
    shop.put(lawn, green.surface(0.3, flush), undefined, { pick: true });
    rolledEdge(shop, wood, green.over(0, 14), flush, -0.05);
    let n = 0;
    const tall = (a: number, b: number, h: number): void => { n++; if (green.read(a, b) > 0.7) cypress(shop, satin, a, 0.04, b, h + 1.6 * hash(n, 61), n); };
    for (const s of [-1, 1]) {
      for (let b = -31; b < 42; b += 5.1) tall(s * 56.3, b, 7.4);
      for (const [a, b, h] of [[64, -56, 6.4], [60, -51, 7.4], [55, -58, 5.6], [63, -44, 6.6], [58, 55, 7.6], [62, 60, 8.4], [57, 64, 7], [51, 68, 7.8], [62, 52, 6.4], [50, 60, 8.8], [46, 54, 7.2], [73, 6, 6.2], [73, 16, 6.2]] as const) tall(s * a, b, h);
      for (let b = 47; b < 65; b += 4.4) tall(s * 5.4, b, 6.4);
      for (const b of [-24, -11, 2, 20, 33]) orangeTree(shop, p, at(s * 53.6, 0.04, b), 1, n + b);
    }
    // two round places on the bastions at either side: a temple on the one, a fountain on the other
    tempietto(shop, p, at(-68.5, 0.02, 11, E), 3.4);
    const well = at(68.5, 0, 11);
    for (const [r, y, h, c] of [[4.2, 0, 0.55, IVORY], [1.5, 0.4, 0.9, IVORY], [0.42, 1.2, 1.9, IVORY], [1.1, 2.9, 0.22, IVORY], [0.24, 3.1, 0.9, IVORY]] as const) shop.put(wood, turn(new Profile([[y, r * 0.96], [y + h * 0.3, r], [y + h, r]]), 26, 1), well, { tint: tone(c, r, 0.08) });
    for (const [r, y] of [[3.7, 0.6], [1, 3.16]]) shop.veneer(sea, Array.from({ length: 30 }, (_, k): Pt => [68.5 + Math.cos(k * 12 * DEG) * r, 11 + Math.sin(k * 12 * DEG) * r]), y, { ...cut(0.06, 1.8, [68, 11], 170), sway: 1.2 }, under(stain(0.34, 0.74, 0.79)));
    shop.put(gilt, ballGeo(0.42, 12), at(68.5, 4.4, 11));

    // ---- on the walls: a sentry's box at every point, guns at the corners, flags
    for (const s of [-1, 1]) for (const [k, [a, b]] of POINTS.entries()) {
      const l = Math.hypot(a, b), u = (s * a) / l, v = b / l, way = Math.atan2(u, v);
      sentry(shop, p, at(s * a - u * 1.5, 0, b - v * 1.5, way), k * 3 + s);
      const deep = k === 1 ? 4.6 : 9, off = k === 1 ? 2 : 3.4;
      for (const e of [-1, 1]) cannon(shop, p, at(s * a - u * deep + v * e * off, 0.05, b - v * deep - u * e * off, way + e * 0.3));
      if (k !== 1) pennant(shop, wood, at(s * a - u * 6, 0, b - v * 6, N + 0.2), 7.5, 3.2, s < 0 ? GOLD : PLUM);
    }

    // ---- gondolas on the canal, at the landing before the walls and about the sea, and what they are tied to
    for (const [a, b, way, c] of [[-10.6, -28.5, 0.03, PLUM], [15.4, -28.4, N - 0.05, GREEN], [36, -26.4, 0.1, GOLD]] as const) gondola(shop, p, at(a, LEVEL.canal - 0.08, b, way), 8.2, c);
    for (const [k, a] of [-15.4, -6, 10.6, 20.4, 40.4].entries()) mooring(shop, p, a, LEVEL.canal - 0.4, -29.4, 3, k % 2 ? GREEN : GOLD, k);
    // (a stage on piles, and steps from it down to a raft)
    shop.put(wood, eased(9, 0.24, 5.4, 0.06), at(0, -0.2, -52.6), { tint: tone(WALNUT, 4) });
    for (const a of [-4.1, -1.9, 1.9, 4.1]) for (const b of [-51.2, -54.9]) shop.put(satin, turn(new Profile([[LEVEL.sea - 0.5, 0.2], [0, 0.17]]), 9, 1), at(a, -0.1, b), { tint: tone(WALNUT, a + b, 0.2) });
    steps(shop, wood, at(0, 0, -58.4, N), 3.2, LEVEL.sea + 0.3, -0.02, 3.2, stain(0.82, 0.6, 0.38), 1475);
    shop.put(wood, eased(5.4, 0.34, 2.2, 0.08), at(0, LEVEL.sea - 0.02, -59.3), { tint: tone(WALNUT, 9, 0.2) });
    for (const s of [-1, 1]) { shop.put(wood, eased(0.7, 1.15, 0.8, 0.05), at(s * 3.05, 0, -49.5), { tint: IVORY }); shop.put(wood, ballGeo(0.34, 11), at(s * 3.05, 1.42, -49.5), { tint: IVORY }); }
    for (let k = 0; k < 14; k++) shop.put(wood, box(0.6, 0.12, 5.6), at((k - 6.5) * 0.64, 0.02, -52.6), { tint: tone(stain(0.86, 0.64, 0.42), k, 0.24) });
    for (const s of [-1, 1]) {
      lamp(shop, p, at(s * 4.1, 0.1, -54.6, 0), 3);
      for (const b of [-51.4, -56.6]) mooring(shop, p, s * 6.6, LEVEL.sea - 0.6, b, 5, s < 0 ? GREEN : GOLD, b + s);
      gondola(shop, p, at(s * 9.6, LEVEL.sea - 0.08, -55, s * 0.12 + (s > 0 ? N : 0)), 8.6, s < 0 ? GOLD : PLUM);
      gondola(shop, p, at(s * 66, LEVEL.sea - 0.08, s < 0 ? -18 : 34, 90 * DEG + s * 0.14), 8.2, s < 0 ? PLUM : GREEN);
      mooring(shop, p, s * 63, LEVEL.sea - 0.6, s < 0 ? -22 : 38, 5, s < 0 ? GOLD : GREEN, s + 9);
      for (const a of [10.6, 22.6, 34.6]) parterre(shop, satin, s * a, 0.05, -44.3, 9.4, 5.6, a + s);
      for (const a of [4.6, 16.6, 28.6]) orangeTree(shop, p, at(s * a, 0.04, -44.3), 1.1, a + s);
      parterre(shop, satin, s * 10, 0.05, 56, 7, 9, s + 5);
    }
    finishSet(shop, house);
    return undo;
  },
};
export default design;
