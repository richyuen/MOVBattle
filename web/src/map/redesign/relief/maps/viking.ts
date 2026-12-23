// The Viking map as the campaign's map would have it: a great lake frozen over, plates of pale ice let into one another, in a ring of thick snow set with firs;
// a longship caught fast by its left shore, a fall frozen on its cliff at the back with its stream run down to the lake, a hall of the Northmen on the right.
// Layout (kept): the ground is the map's own (map/tabs/viking.ts bankHeight): the ice at 0 and a bank round it up to 2.4 m, but for the flat about the ship. Where
// the bank begins the snow lies a hand over it, so that it has an edge on the ice; the stream before the fall lies as much under, and neither where men are set down.
import { Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing } from "../../../../units/redesign/wood/shop";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, hash, housePaints, rgb, room, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { strata, tone } from "../joinery";
import { Lay, ease, flowing, melt, noise, outside, outward, shortened } from "../lay";
import { MIDDLE, THIN, WHITE, cushion, fir, fishRack, frozen, hall, lantern, longship, narwhal, runestone, seal, shard, snowRock } from "../northmen";
import { peak, sawnBoard, sawnRound } from "../scenery";
import { SPAN, cut, dugEdge, finishSet, fleet, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose, type Timber } from "../table";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** A winter morning: the sun low over our left shoulder, so that the fall is lit and the shadows lie long over the ice */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.91, 0.78), lampPower: 1.22, fill: rgb(0.82, 0.92, 1.14), fillPower: 0.64, sun: { up: 35, turn: 176 }, flowers: 0 };
const LEVEL = { sea: -1.5, shelf: -0.4 };
const ICE: Timber = { stain: stain(0.86, 0.96, 1), cut: cut(0.5, 1.6, [0, 0], 110) }, RAIL = stain(0.8, 0.6, 0.4);
/** The sea off a cold coast */
const COLD = [stain(0.6, 0.85, 0.9), stain(0.41, 0.73, 0.83), stain(0.27, 0.6, 0.75), stain(0.17, 0.48, 0.67), stain(0.11, 0.37, 0.56), stain(0.075, 0.28, 0.46)];

// ---- the lie of it (map/tabs/viking.ts) ----------------------------------------------------------------------------------------
const LAKE = { rx: 44, rz: 38, lobes: 24, wobble: 3 }, SHIP = { x: -39, z: 13, long: 22, beam: 6.2, turn: 0.18 }, FALL = { x: 0, z: 44.5, half: 4.3 }, HALL = { x: 40, z: 50 };
const seeded = (i: number, s: number): number => { const raw = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return raw - Math.floor(raw); };
/** How far each lobe of the shore wanders in, m */
const WANDER = Array.from({ length: LAKE.lobes }, (_, i) => seeded(i, 51) * LAKE.wobble);
function lakeR(x: number, z: number, r: number): number {
  const c = x / r, s = z / r, t = ((Math.atan2(z, x) / (Math.PI * 2)) * LAKE.lobes + LAKE.lobes) % LAKE.lobes, k = Math.floor(t), f = t - k;
  return ((c / LAKE.rx) ** 2 + (s / LAKE.rz) ** 2) ** -0.5 - (WANDER[k % LAKE.lobes] * (1 - f) + WANDER[(k + 1) % LAKE.lobes] * f);
}
/** How far within the ice a place is, less than nothing on the snow: the lake, out to where its bank begins, and the stream that came down to it from the fall */
function iceAt(x: number, z: number): number {
  const r = Math.hypot(x, z) || 0.01, stream = Math.min(FALL.half + 0.7 * Math.sin(z * 0.5) - Math.abs(x + 0.8 * Math.sin(z * 0.3)), z - 24, 47 - z);
  return -melt(r - lakeR(x, z, r) - 0.95, -stream, 3.5);
}
/** How far within the old island's rim: men went no further */
const rimAt = (x: number, z: number): number => { const r = Math.hypot(x, z) || 0.01; return (Math.abs(x / r / 54) ** 3 + Math.abs(z / r / 48) ** 3) ** (-1 / 3) - r; };
/** How far within the snow's outer edge: a good way out past that rim, to the sides as far as men may be set down, and further where the hall and the cliff stand */
const snowAt = (x: number, z: number): number => -melt(melt(melt(-rimAt(x, z) - 6, outside(x, z, 66.5, 27, 12), 6), Math.hypot(x - HALL.x, z - HALL.z) - 13, 9), Math.hypot(x * 0.62, z - 55) - 12, 9) + 2.6 * (noise(x * 0.09, z * 0.09, 1411) - 0.5);

/** The plates the ice has cracked into: whatever lies nearest to one of some scattered places, a finger short of its neighbours */
function plates(): Pt[][] {
  const seeds: Pt[] = [];
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) seeds.push([(i + (j % 2 ? 0.5 : 0)) * 13 + 7.6 * (hash(i + j * 31, 1) - 0.5), j * 11.4 + 7 * (hash(i + j * 31, 2) - 0.5)]);
  return seeds.filter(([x, z]) => Math.hypot(x, z) < 84).map(([x, z]) => {
    let cell: Pt[] = [[x - 16, z - 16], [x + 16, z - 16], [x + 16, z + 16], [x - 16, z + 16]];
    for (const [a, b] of seeds) {
      const dx = a - x, dz = b - z, l = Math.hypot(dx, dz);
      if (l < 0.1 || l > 34) continue;
      const over = ([p, q]: Pt): number => ((p - x) * dx + (q - z) * dz) / l - l / 2 + 0.16;
      cell = cell.flatMap((p, k): Pt[] => { const q = cell[(k + 1) % cell.length], u = over(p), v = over(q), t = u / (u - v), mid: Pt = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return u <= 0 ? (v <= 0 ? [p] : [p, mid]) : v <= 0 ? [mid] : []; });
    }
    return shortened(cell, 1.3);
  });
}

/** The frozen fall: two shoulders of slate in storeys, each to its own height, the snow lying on their ledges, and between them the water stopped as it fell: over three lips, in columns behind and icicles before */
function fall(shop: ReliefShop, wood: Paint, satin: Paint, wool: Paint, x: number, y: number, z: number, hx: number, hz: number): void {
  const m = at(x, y, z), slate = stain(0.46, 0.49, 0.57), worn = stain(0.74, 0.77, 0.83);
  const wild = (l: Pt[], seed: number, much: number): Pt[] => shortened(l, 1.5).map(([a, b], k): Pt => [a + much * (hash(seed * 50 + k, 1) - 0.5), b + much * (hash(seed * 50 + k, 2) - 0.5)]), oblong = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  for (const e of [-1, 1]) (e < 0 ? [[0, 5.6, 0, 4.1, 0], [5.6, 10.4, 1.2, 3.6, 1], [10.4, 14.6, 2.3, 3, 1.8]] : [[0, 4.2, 0, 4.2, 0], [4.2, 9, 1.5, 3.8, 0.9], [9, 13.2, 3, 3.1, 2]]).forEach(([low, high, in_, w, back], j) => {
    // (wider at each storey's foot than at its head, a bed here and there standing out)
    const plan = (t: number, k: number, less = 0): Pt[] => { const g = 0.5 * (1 - t) + 0.5 * (hash(k + j * 9 + e, 3) - 0.5) - less, a = e * (w + less), b = e * (hx - 0.6 - in_ + g); return wild(oblong(Math.min(a, b), Math.max(a, b), -hz + 0.5 + back - g, 6.4 - in_ * 0.5 - less), k + j * 13 + e * 40, 0.42); };
    strata(shop, wood, at(0, low, 0).multiply(m), high - low, 0.68, 7 + j * 5 + e, (t, k) => [plan(t, k)], (t, k) => tone(between(slate, worn, 0.15 + 0.5 * hash(k + j * 7 + e, 4) + 0.35 * ((low + t * (high - low)) / 15)), k, 0.12), j ? 0.4 : 2.6);
    cushion(shop, wool, m, plan(1, 70 + j, 0.25), high, 0.75, j + e * 5 + 9);
  });
  strata(shop, wood, m, 12.6, 0.8, 41, (_t, k) => [wild(oblong(-4.6, 4.6, 1.6, 6), k + 90, 0.4)], (_t, k) => tone(slate, k + 7, 0.2), 2.6);
  cushion(shop, wool, m, wild(oblong(-4.2, 4.2, 2.6, 6), 99, 0.4), 12.6, 0.9, 77);
  // each lip: how high, how far toward us, half its width; how far down it falls
  for (const [j, [lip, out, w, foot]] of ([[12.8, -0.7, 3.2, 8.3], [8.5, 0.7, 3.9, 4], [4.2, 2, 4.3, -1.6]] as const).entries()) {
    for (const k of [0, 1]) sawnBoard(shop, satin, wild(oblong(-w - 0.2, w + 0.2, -out + 0.25 * k, 2.2), j * 5 + k + 60, 0.3), lip - 0.3 + k * 0.32, 0.5, k ? WHITE : THIN, 0.16, MIDDLE, m);
    frozen(shop, satin, m, w, lip, out, foot, j);
  }
  // where it lands: ice heaped up in rounds, shards of what has come down, and a few firs that hold on to the ledges
  for (let k = 0; k < 7; k++) { const a = (k - 3) * 1.25, r = 1.35 + 0.5 * hash(k, 41); for (const q of [0, 1, 2]) sawnBoard(shop, satin, sawnRound(a, -hz + 0.7 + 0.5 * hash(k, 42), r * (1 - q * 0.24), 0.16, k * 3 + q), 0.1 + q * (0.42 + 0.2 * hash(k, 43)), 1.2, between(MIDDLE, WHITE, 0.4 + q * 0.28), 0.16, MIDDLE, m); }
  for (const [u, h, lean] of [[-5.6, 2.6, 0.3], [5.4, 3.1, -0.25], [6.6, 2, -0.45], [-6.9, 1.8, 0.4]]) shard(shop, satin, at(x + u, y - 0.3, z - hz + 0.2, 0.2 * lean, 1, 1, 1, 0, lean), 1.3, h, 0.7, Math.round(u * 10));
  for (const [u, v, up, h] of [[-7.8, 0.6, 5.9, 3.6], [-6.2, 2.4, 10.7, 3], [7.4, 0.4, 4.6, 4], [6, 3, 9.4, 3.2]]) fir(shop, satin, x + u, y + up, z + v, h, Math.round(u * 7 + 90));
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "vkrel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.1, 0.5, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 }), gilt = shop.paint("gilt", rgb(0.95, 0.7, 0.3), { rough: 0.42, metal: 0.45, glow: 0.07 });
    const field = shop.paint("snow", rgb(0.87, 0.91, 0.96), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.06 }), wool = shop.paint("wool", rgb(0.95, 0.97, 1), { rough: 1, texture: house.felt, tile: 1.5, glow: 0.1 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = 1; plan.shade = 1.3; }

    // ---- what is ice and what is snow: the lake, the snow the wind has laid across it, the bank round it (it stops under the rim, or a line of it shows below), the shelf of ice all that stands on
    const blown = (x: number, z: number, in_: number): number => { const u = x * 0.94 + z * 0.34, v = z * 0.94 - x * 0.34; return noise(u * 0.055, v * 0.23, 1412) * 0.74 + noise(u * 0.14, v * 0.5, 1413) * 0.26 - 0.715 + 0.1 * (1 - ease(in_ / 7)); };
    const inIce = new Lay(80, 80, 1, iceAt), snow = new Lay(80, 80, 1, (x, z, o) => Math.min(snowAt(x, z), -inIce.at[o] - 0.14)), lake = inIce.over(0), drift = new Lay(80, 80, 1, (x, z, o) => (inIce.at[o] > 0.6 && z < 34 ? 10 * blown(x, z, inIce.at[o]) : -1)).mend(5), drifts = drift.over(0, 5);
    const shelf = new Lay(90, 90, 2, (x, z) => snowAt(x, z) + 3.4 + 3 * (noise(x * 0.13, z * 0.13, 1414) - 0.5)), shelves = shelf.over(0);
    // (a hand of snow where the bank is no height yet; and out past where men went, low hills)
    const lie = (x: number, z: number): number => { const h = height(x, z), far = ease((-rimAt(x, z) - 1) / 7) * ease((Math.abs(z) - 23) / 8); return h + 0.22 * (1 - ease(h / 0.6)) + far * (0.5 + 1.5 * noise(x * 0.1, z * 0.1, 1415)); };
    const bed = (x: number, z: number): number => height(x, z) - 0.22 * ease((height(x, z) - 0.05) / 0.4);

    // ---- the sheet: each plate of ice cut from a log of its own and lit along its rim, a shadow under the snow's edges, a whale and a shoal under it all
    const sheet = new Sheet(scene, "vkrel_landSheet", SPAN.land, 2048), { ctx } = sheet, print = landGrain(), ice = plates(), trace = (l: Pt[]): void => l.forEach((p, k) => ctx[k ? "lineTo" : "moveTo"](...p));
    ice.forEach((l, k) => {
      const t = hash(k, 21), way = hash(k, 22) * 3.1;
      ctx.save(); ctx.beginPath(); trace(l); ctx.closePath();
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = `rgb(${Math.round(150 + 46 * t)},${Math.round(203 + 26 * t)},${Math.round(228 + 14 * t)})`; ctx.fill(); ctx.clip();
      ctx.globalCompositeOperation = "source-over";
      for (const [w, c] of [[4.4, 0.09], [2.4, 0.12], [1, 0.2]]) { ctx.lineWidth = w; ctx.strokeStyle = `rgba(255,255,255,${c})`; ctx.stroke(); }
      ctx.restore();
      sheet.grain([l], print, way, 90, 46, 0.3, [hash(k, 23) * 60, hash(k, 24) * 40]);
    });
    ctx.fillStyle = "rgba(24,74,112,0.2)";
    const swimmer = (x: number, z: number, s: number, a: number, whale: boolean): void => {
      ctx.save(); ctx.translate(x, z); ctx.rotate(a); ctx.scale(s, s); ctx.beginPath();
      if (whale) { ctx.moveTo(5.6, 0); ctx.bezierCurveTo(5.4, 1.7, 2.6, 2, 0.6, 1.5); ctx.bezierCurveTo(-1.6, 1.1, -3.4, 0.5, -5, 0.3); ctx.quadraticCurveTo(-6, 1.2, -7, 1.7); ctx.quadraticCurveTo(-6.6, 0.6, -6.1, 0); ctx.quadraticCurveTo(-6.6, -0.6, -7, -1.7); ctx.quadraticCurveTo(-6, -1.2, -5, -0.3); ctx.bezierCurveTo(-3.4, -0.5, -1.6, -1.1, 0.6, -1.5); ctx.bezierCurveTo(2.6, -2, 5.4, -1.7, 5.6, 0); for (const e of [-1, 1]) { ctx.moveTo(2.4, e * 1.6); ctx.quadraticCurveTo(1.6, e * 3.2, 0.2, e * 3.5); ctx.quadraticCurveTo(0.6, e * 2.4, 0.9, e * 1.5); } }
      else { ctx.moveTo(1, 0); ctx.quadraticCurveTo(0.2, 0.42, -0.8, 0.06); ctx.lineTo(-1.3, 0.36); ctx.lineTo(-1.3, -0.36); ctx.lineTo(-0.8, -0.06); ctx.quadraticCurveTo(0.2, -0.42, 1, 0); }
      ctx.fill(); ctx.restore();
    };
    swimmer(14, -15, 1.1, 0.55, true);
    for (let k = 0; k < 13; k++) swimmer(-17 + 7 * hash(k, 25) + k * 0.5, 21 + 6 * hash(k, 26), 0.75 + 0.3 * hash(k, 27), 2.75 + 0.3 * hash(k, 28), false);
    // (a crack wanders, and now and then one leaves it)
    const crack = (x: number, z: number, way: number, long: number, seed: number, wide: number): void => {
      const path: Pt[] = [[x, z]];
      for (let k = 0; k < long; k++) { way += (hash(seed + k, 51) - 0.5) * 1.1; x += Math.cos(way) * 0.9; z += Math.sin(way) * 0.9; path.push([x, z]); if (wide > 0.06 && hash(seed + k, 52) > 0.78) crack(x, z, way + (hash(seed + k, 53) > 0.5 ? 0.9 : -0.9), 4 + 5 * hash(seed + k, 54), seed + k * 13 + 1, wide * 0.55); }
      for (const [w, c, off] of [[wide * 1.6, "rgba(50,110,150,0.3)", 0.05], [wide, "rgba(255,255,255,0.85)", 0]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); path.forEach(([a, b], k) => ctx[k ? "lineTo" : "moveTo"](a + off, b - off)); ctx.stroke(); }
    };
    for (let k = 0; k < 20; k++) { const l = ice[Math.floor(hash(k, 55) * ice.length)], p = l[Math.floor(hash(k, 56) * l.length)]; if (iceAt(...p) > 2) crack(...p, hash(k, 57) * 6.28, 5 + 7 * hash(k, 58), 100 + k * 17, 0.11); }
    // (a sledge has been from the hall to the ship and back)
    const ride = flowing([[33, 40], [25, 27], [8, 17], [-13, 13], [-29, 5]], 8);
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 0.12;
    for (const off of [-0.5, 0.5]) { ctx.beginPath(); outward(ride).forEach(([a, b], k) => { if (k && k < ride.length - 1) ctx[k > 1 ? "lineTo" : "moveTo"](ride[k][0] + a * off, ride[k][1] + b * off); }); ctx.stroke(); }
    const along = (loops: Pt[][], wide: number, c: string): void => { ctx.lineWidth = wide; ctx.strokeStyle = c; ctx.beginPath(); for (const l of loops) { trace(l); ctx.closePath(); } ctx.stroke(); };
    along(lake, 5, "rgba(255,255,255,0.22)"); along(lake, 3, "rgba(255,255,255,0.34)"); along(lake, 1.6, "rgba(255,255,255,0.5)"); along(drifts, 1.5, "rgba(255,255,255,0.3)"); along(drifts, 0.5, "rgba(70,120,160,0.28)");
    const ground = shop.sheeted("ice", sheet.done(), SPAN.land, { rings: 0.22, rough: 0.3, gloss: 0.4, shine: 0.35, pick: true }), tint = under(ICE.stain);

    // ---- the boards: the shelf, the lake's ice, the drifts let into it level with it, and the snow
    levelBoards(shop, ground, wood, shelves, LEVEL.shelf, LEVEL.sea - 0.4, ICE);
    shop.drape(ground, new Lay(80, 80, 1, (_x, _z, o) => Math.min(inIce.at[o] + 0.35, -drift.at[o])).surface(0, bed), ICE.cut, tint);
    shop.put(field, drift.surface(0, height), undefined, { pick: true, tint: stain(1, 1, 1) });
    const top = snow.surface(0, lie);
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, top.p[q] / 3)); top.c.push(0.9 + 0.12 * t, 0.94 + 0.07 * t, 1, 1); } // (its hollows bluer)
    shop.put(field, top, undefined, { pick: true });
    rolledEdge(shop, wood, snow.over(0), lie, LEVEL.shelf - 0.1, RAIL);
    dugEdge(shop, wood, lake, lie, (x, z) => bed(x, z) - 0.1, RAIL);

    // ---- pressed into the snow, a little bluer than it: the sledge's way round the lake to the hall, and where a hare went
    const pressed = shop.paint("pressed", rgb(0.68, 0.77, 0.93), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), print1 = (g: Geo): void => shop.put(pressed, facing(g, () => [0, 1, 0]));
    const round = Array.from({ length: 150 }, (_, k): Pt => { const a = (46 - k * 1.62) * DEG, w = 1 + 0.05 * (noise(k * 0.09, 3, 1416) - 0.5); return [59 * Math.cos(a) * w, 50 * Math.sin(a) * w]; }), aside = outward(round);
    for (const off of [-0.55, 0.55]) { const g: Geo = { p: [], i: [] }; round.slice(1, -1).forEach(([a, b], k) => { for (const w of [-0.15, 0.15]) { const x = a + aside[k + 1][0] * (off + w), z = b + aside[k + 1][1] * (off + w); g.p.push(x, lie(x, z) + 0.024, z); } if (k) g.i.push(k * 2 - 2, k * 2 - 1, k * 2 + 1, k * 2 - 2, k * 2 + 1, k * 2); }); print1(g); }
    for (const run of [[[-64, 16], [-58, 3], [-62, -12], [-55, -26]], [[63, -14], [56, -1], [61, 12], [55, 24]], [[-30, -50], [-12, -47], [8, -50], [22, -46]]] as Pt[][]) flowing(run, 9).forEach(([x, z], k) => { if (snow.read(x, z) < 1) return; for (const [a, b, r] of [[-0.24, 0, 0.13], [0.24, 0.1, 0.13], [0, 0.6 + 0.1 * (k % 2), 0.1], [0, 1, 0.1]]) { const c = sawnRound(x + a, z + b, r, 0.1, k, 7); print1({ p: c.flatMap(([p, q]) => [p, lie(p, q) + 0.024, q]), i: c.slice(2).flatMap((_, j) => [0, j + 1, j + 2]) }); } });

    // ---- the sea, the table, and peaks behind under a sky just light
    seaAndTable(shop, house, wood, (x, z) => shelf.read(x, z), LEVEL.sea, {
      sky: [[1, 0.93, 0.84], [0.95, 0.91, 0.89], [0.8, 0.87, 0.93], [0.6, 0.77, 0.9], [0.42, 0.64, 0.84]], cloud: [1, 0.98, 0.96], clouds: 6,
      hills: [{ up: 9, rough: 11, colour: [0.66, 0.76, 0.87], steep: true }, { up: 5.4, rough: 7, colour: [0.8, 0.88, 0.94], steep: true }, { up: 2.4, rough: 5, colour: [0.95, 0.97, 0.99], trees: "firs", leaf: [0.24, 0.45, 0.42] }],
      sea: [{ up: 2, colour: [0.58, 0.81, 0.87] }, { up: 0.6, colour: [0.36, 0.66, 0.78] }, { up: -1.1, colour: [0.19, 0.49, 0.65] }],
    }, COLD);
    seaRose(shop, 86, -26, 8, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[90, 20, 0.2, 9, 2.4, stain(0.98, 0.84, 0.5)], [-88, 34, 0.2, 8.5, 0.6, stain(0.99, 0.96, 0.88)]]);

    // ---- a thing on every collider
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (Math.abs(x) > 60 || Math.abs(z) > 56) return; // the far ridges stand off the set
      if (o.type === "box") {
        if (o.halfZ < 8) { fall(shop, wood, satin, wool, x, height(x, z) - 0.6, z, o.halfX, o.halfZ); return; }
        longship(shop, wood, satin, gilt, at(SHIP.x, 0, SHIP.z, Math.PI + SHIP.turn), SHIP.long, SHIP.beam);
        // the ice has risen round her in shards, leaning off her sides
        for (let j = 0; j < 30; j++) { const a = (j / 30) * Math.PI * 2 + 0.1 * hash(j, 31), c = Math.cos(a), s = Math.sin(a), m = at(SHIP.x + c * 3.9, 0, SHIP.z + s * 10.6, Math.atan2(c, s * 0.5) + 0.3 * (hash(j, 32) - 0.5), 1, 1, 1, 0.35 + 0.5 * hash(j, 33), 0.4 * (hash(j, 34) - 0.5)); shard(shop, satin, m, 1.5 + 0.9 * hash(j, 35), 1.2 + 1.3 * hash(j, 36), 0.35, 200 + j); }
        return;
      }
      const r = o.radius, inside = (bx: number, bz: number, hx: number, hz: number): boolean => Math.abs(x - bx) < hx && Math.abs(z - bz) < hz;
      if (inside(FALL.x, FALL.z, 9.4, 3) || inside(SHIP.x, SHIP.z, 4.8, 12)) return; // (within a greater one)
      const y = lie(x, z);
      if (Math.abs(r - 2) < 0.01) { snowRock(shop, wood, wool, x, y - 0.1, z, r + 0.1, 1, 60 + k); runestone(shop, wood, satin, at(x, y + 0.6, z - 0.2, Math.PI + (x < 0 ? -0.5 : 0.5)), z < 0 ? 3.1 : 4, k); }
      else if (r > 1.9) snowRock(shop, wood, wool, x, y, z, r + 0.15, r * (z < 0 ? 0.75 : 1.05), 60 + k);
      else if (iceAt(x, z) > 3.4) { cushion(shop, wool, at(x, 0, z), sawnRound(0, 0, 0.8, 0.2, k, 14), 0.1, 0.24, k); lantern(shop, wood, satin, lit, x, 0.1, z); } // (out on the lake: a lamp to find her by)
      else { const walked = Math.abs(z) < 24; fir(shop, satin, x, y, z, walked ? 6.8 + 1.7 * hash(k, 4) : z < 0 ? 3.1 + 1.3 * hash(k, 4) : 5.2 + 2.4 * hash(k, 4), k, walked); }
    });

    // ---- and where no one walks: the hall with its door to the lake, more firs, peaks behind the fall, seals on the shelf, floes, a narwhal
    const door = Math.atan2(-HALL.x, 8 - HALL.z), H = at(HALL.x, Math.min(...[-5, 0, 5].map((d) => lie(HALL.x + d, HALL.z + d))) - 0.1, HALL.z, door);
    hall(shop, wood, satin, lit, gilt, wool, H, 7, 13, 3);
    fishRack(shop, wood, satin, at(29.6, lie(29.6, 48.5), 48.5, 2.7), 5);
    for (const e of [-1, 1]) { const p = Vector3.TransformCoordinates(new Vector3(e * 2.4, 0, 9.4), H); lantern(shop, wood, satin, lit, p.x, lie(p.x, p.z), p.z); }
    for (const [x, z, r, h, seed] of [[1, 60, 10, 21, 1], [-12.5, 55, 8, 14, 2], [12, 56, 7.6, 15, 3], [-22, 55, 6, 9, 4], [21, 57, 5.4, 8.6, 5]] as const) peak(shop, wood, x, lie(x, z) - 0.3, z, r, h, stain(0.6, 0.64, 0.72), seed, 0.36);
    const kept: Array<[number, number, number]> = [[0, 56, 14], [-15, 57, 10], [16, 58, 9], [HALL.x, HALL.z, 10], [33, 42, 5], [29.6, 48.5, 3.6]];
    for (let j = -17; j <= 17; j++) for (let i = -17; i <= 17; i++) {
      const s = 9000 + j * 40 + i, x = i * 4 + (hash(s, 1) - 0.5) * 2.6, z = j * 4 + (hash(s, 2) - 0.5) * 2.6;
      if (Math.abs(z) < 25 || snow.read(x, z) < 1.4 || rimAt(x, z) > -0.6 || noise(x * 0.09, z * 0.09, 37) < 0.36 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      fir(shop, satin, x, lie(x, z), z, (4.6 + 3 * hash(s, 3)) * (z < 0 ? 0.62 : 1), s);
    }
    // (out from the middle along a bearing to the bare ice under the snow's edge)
    for (const [bearing, s, way] of [[-141, 3, 0.7], [-135, 2.5, 5.4], [-33, 2.9, 5.6]]) for (let r = 44; r < 84; r += 0.4) { const x = Math.cos(bearing * DEG) * r, z = Math.sin(bearing * DEG) * r; if (snow.read(x, z) < -1.5) { if (shelf.read(x, z) > 1) seal(shop, satin, at(x, LEVEL.shelf, z, way), s); break; } }
    for (const [k, [x, z, r]] of ([[-74, 14, 3], [-78, 7, 1.6], [-72, -22, 2.2], [75, 4, 2.6], [79, -2, 1.5], [70, -30, 2.2], [48, -62, 2.6], [-40, -63, 2.8], [-34, -66, 1.5], [4, -64, 2.2], [10, -67, 1.4], [-60, 58, 2.6], [76, 44, 2.4]] as const).entries()) {
      if (shelf.read(x, z) > -r - 0.8) continue;
      sawnBoard(shop, satin, sawnRound(x, z, r, 0.34, 80 + k, 13), LEVEL.sea + 0.34, 0.55, WHITE, 0.14, MIDDLE);
      if (k === 0 || k === 5) seal(shop, satin, at(x, LEVEL.sea + 0.34, z, k ? 5 : 1.2), 2.6);
      if (k === 3 || k === 11) for (const q of [0, 1, 2]) shard(shop, satin, at(x + q * 1.2 - 1, LEVEL.sea + 0.3, z + 0.7 * (q % 2), 0.4 * q, 1, 1, 1, 0.1, 0.16 * (1 - q)), 1.7, 3.6 - q * 0.8, 1.1, 90 + q + k);
    }
    narwhal(shop, satin, at(-84, LEVEL.sea - 0.2, -6, 2.5));
    finishSet(shop, house);
    return undo;
  },
};
export default design;
