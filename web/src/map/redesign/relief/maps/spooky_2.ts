// The old dynasty's garden long after, by night, in the campaign map's haunted country: dusky turf on heaps of violet timber, its two canals run dry and
// full of mist, which lies in them in long bands as painters of screens drew it and goes over the edge at their mouths; burial mounds with rows of graves on
// them, bridges bent like the moon, embers under the grate where the well was. The pagoda is gone; somebody has built another in its place, of pumpkins. To
// the left a gate that is shut with a boulder, roped as such stones are; along the front small stone watchers, a bib on each.
// Layout (kept): the colliders come from map/tabs/spooky_2.ts, the same list the Turned wood set dresses (wood/maps/spooky_2.ts). Nothing on this map
// kills: men wade the mist. Only the ground's height is this look's own (relief/land/spooky_2.ts).
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { GROUND, floorBeingLaid } from "../../../../render/floor";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, cap, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { FACE_ON, SOOT, bareTree, bats, briars, candles, grave, headstone, lanternPost, pools, pumpkin, starTree, type Pool } from "../haunt";
import { strut, tone } from "../joinery";
import { CANAL, COURT, CROSSINGS, GRATE, GRAVEL, GRID, LAYERS, LEVEL, LINES, PAGODA, inland, land } from "../land/spooky_2";
import { Lay, noise } from "../lay";
import { bamboo, cloudPine, court, finial, flagged, lanternFence, pillar, raked, stoneLantern, sweptRoof, torii } from "../pavilion";
import { boardRock, sawnBoard, sawnRound, ship } from "../scenery";
import { boardBridge, eased, heap, oblong } from "../storeys";
import { GRAIN, NIGHT, SPAN, cut, finishSet, footing, landGrain, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** A night in the workshop: an indigo room, a low moon behind the set and to its left, long shades toward whoever looks on */
const LOOK: RoomLook = {
  wallTop: rgb(0.02, 0.03, 0.1), wallLow: rgb(0.06, 0.09, 0.24), lamp: rgb(0.72, 0.8, 1.16), lampPower: 1.05, fill: rgb(0.54, 0.58, 1.1), fillGround: rgb(0.14, 0.13, 0.3), fillPower: 0.55,
  haze: 2.4, flowers: 0, sun: { up: 29, turn: 34 },
};
const ASH = { stain: stain(0.5, 0.42, 0.64), cut: cut(-0.3, 1.2, [0, 0], 70) }, PATH = { stain: stain(0.7, 0.6, 0.7), cut: cut(0.2, 1.2, [0, 0], 80) };
/** The mist, from its bed up */
const HAZE = [stain(0.4, 0.39, 0.68), stain(0.56, 0.56, 0.82), stain(0.72, 0.72, 0.93), stain(0.9, 0.9, 1)], GRIT = { stain: stain(0.8, 0.76, 0.86), cut: cut(1.3, 1.6, [0, 0], 60) };
/** The boards of the heap the garden stands on, from the sea up */
const bed = (k: number) => tone([stain(0.4, 0.33, 0.52), stain(0.5, 0.42, 0.62), stain(0.44, 0.35, 0.5), stain(0.54, 0.46, 0.68)][k % 4], k, 0.16);

const INK = stain(0.24, 0.18, 0.31), PLUM = stain(0.36, 0.24, 0.42), LACQUER = stain(0.55, 0.2, 0.28), TILE = stain(0.27, 0.27, 0.48), GILT = stain(0.78, 0.55, 0.27), BONE = stain(0.9, 0.86, 0.76), NEEDLE = stain(0.21, 0.27, 0.34);
/** The pumpkins the pagoda is built of, from the ground up: half of each across, m, and how high the roof over it rises */
const STOREYS = [{ r: 3.9, rise: 1.75 }, { r: 2.7, rise: 1.3 }, { r: 1.85, rise: 1.9 }];
/** The gate that is shut, its posts, and the stone before it */
const GATE = { x: -40, z: 33, half: 2.8 }, SEAL = [-40, 30];

// ---- what is this garden's alone -----------------------------------------------------------------------------------------------------------

/** A pagoda of pumpkins on three round steps: each with a face, a light in it and a swept roof for a hat, posts at the corners of the lowest */
function tower(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, y: number): void {
  const { x, z, r } = PAGODA;
  [r + 0.15, r - 0.6, r - 1.35].forEach((q, k) => sawnBoard(shop, wood, sawnRound(x, z, q, 0.015, 1760 + k, 44), y + 0.42 * (k + 1), k ? 0.44 : 1.6, tone(stain(0.56, 0.5, 0.68), k, 0.24), 0.09));
  let up = y + 1.26;
  STOREYS.forEach(({ r: q, rise }, k) => {
    const tall = q * 1.27, eaves = q * 1.16, next = STOREYS[k + 1];
    pumpkin(shop, satin, lit, x, up, z, q, FACE_ON + (k - 1) * 0.05, 1764 + k * 3);
    if (!k) for (const a of [-1, 1]) for (const b of [-1, 1]) strut(shop, wood, at(x, up, z), [a * q * 0.95, -0.1, b * q * 0.95], [a * q * 0.95, tall + 0.4, b * q * 0.95], 0.44, tone(LACQUER, a + b * 3, 0.14), 9);
    sweptRoof(shop, wood, at(x, up + tall, z, FACE_ON), { half: eaves, top: next ? next.r * 0.62 : 0.14, rise, lift: rise * (next ? 0.5 : 0.3), colour: TILE, ridge: GILT, eaves: LACQUER, seed: 1770 + k * 11 });
    up += tall + rise - (next ? 0.12 : 0);
  });
  finial(shop, wood, at(x, up, z), 2, GILT);
  // those that were left over, and candles, on the steps
  for (let k = 0; k < 9; k++) {
    const a = -90 * DEG + (k - 4) * 0.36, out = k % 2 ? r - 0.25 : r - 1, s = 0.42 + 0.2 * hash(k, 88), px = x + Math.cos(a) * out, pz = z + Math.sin(a) * out, on = y + (k % 2 ? 0.42 : 0.84);
    if (k % 3 === 1) candles(shop, satin, lit, px, on, pz, 3, k); else pumpkin(shop, satin, k % 3 ? null : lit, px, on, pz, s, FACE_ON - (a + 90 * DEG) * 0.8, 1790 + k);
  }
}

/** A small stone watcher, `h` m high, as they stand in rows where the dead are remembered: hands together, a bib tied on by whoever comes, a cap on some; it looks along the frame's +z */
function watcher(shop: ReliefShop, wood: Paint, m: Matrix, h: number, seed: number): void {
  const s = h / 1.36, body = tone(between(stain(0.55, 0.53, 0.66), stain(0.74, 0.72, 0.8), hash(seed, 1)), seed, 0.14), cloth = tone(hash(seed, 2) < 0.7 ? LACQUER : stain(0.62, 0.52, 0.34), seed, 0.2), on = m.clone(), f = (x: number, y: number, z: number, rx = 0, k = 1) => at(x * s, y * s, z * s, 0, k, k, k, rx).multiply(on);
  shop.put(wood, eased(0.84 * s, 0.24 * s, 0.76 * s, 0.05), on, { tint: tone(body, seed + 1, 0.24).scale(0.8) });
  shop.put(wood, turn(new Profile([[0.22, 0.3], [0.3, 0.33], [0.62, 0.29], [0.84, 0.22], [0.93, 0.13], [0.95, 0]].map(([y, r]): Pt => [y * s, r * s])), 14, 1), on, { tint: body });
  shop.put(wood, ballGeo(0.235 * s, 14), f(0, 1.1, 0.02), { tint: body.scale(1.08) });
  shop.put(wood, turn(new Profile([[0.7, 0.335], [0.74, 0.35], [0.95, 0.2], [0.96, 0.12]].map(([y, r]): Pt => [y * s, r * s])), 14, 1), on, { tint: cloth });
  // (the bib hangs down its front, round as it is)
  const bib: Geo = { p: [], i: [] }, ways = 8;
  for (let j = 0; j <= ways; j++) { const a = ((j / ways) * 2 - 1) * 0.72, low = 0.78 - 0.34 * Math.sqrt(1 - ((j / ways) * 2 - 1) ** 2); for (const y of [0.78, low]) { const r = 0.345 + (0.78 - y) * 0.03; bib.p.push(Math.sin(a) * r * s, y * s, Math.cos(a) * r * s); } if (j < ways) { const q = j * 2; bib.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
  shop.put(wood, facing(bib, (x, _y, z) => [x, 0, z]), on, { tint: cloth });
  if (hash(seed, 3) < 0.4) shop.put(wood, ballGeo(0.255 * s, 14), at(0, 1.19 * s, -0.01 * s, 0, 1, 0.66, 1).multiply(on), { tint: cloth });
  for (const a of [-1, 1]) shop.put(wood, box(0.085 * s, 0.022 * s, 0.03 * s), f(a * 0.085, 1.09, 0.243), { tint: SOOT });
}

/** The rope round a stone that must not be moved, two strands of it, with folded papers hanging from it */
function rope(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number): void {
  const n = 44, m = at(x, y, z), at2 = (k: number, out = 0): [number, number, number] => { const a = (k / n) * Math.PI * 2; return [Math.cos(a) * (r + out), 0.09 * Math.sin(a * 2), Math.sin(a) * (r + out)]; };
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const t = (q: number) => Math.sin(q * 2.2) * 0.11 * s, [a, b, c] = at2(k, t(k)), [d, e, f] = at2(k + 1, t(k + 1)); strut(shop, wood, m, [-a, b + Math.cos(k * 2.2) * 0.1 * s, c], [-d, e + Math.cos((k + 1) * 2.2) * 0.1 * s, f], 0.22, tone(stain(0.78, 0.66, 0.44), k * 2 + s, 0.24), 6); }
  for (let k = 0; k < 7; k++) {
    const a = -90 * DEG + (k - 3) * 0.42, f = at(x + Math.cos(a) * (r + 0.16), y - 0.1, z + Math.sin(a) * (r + 0.16), -a - 90 * DEG);
    for (let j = 0; j < 3; j++) shop.put(wood, box(0.34, 0.36, 0.05), at((j % 2 ? 0.12 : -0.1), -0.36 - j * 0.31, 0.02 * j, 0, 1, 1, 1, 0, 0.28 * (j % 2 ? 1 : -1)).multiply(f), { tint: stain(0.97, 0.95, 0.96) });
  }
}

/** What is left of a dragon that lay down in the canal: the arch of its back, its ribs, its skull along the ground */
function dragon(shop: ReliefShop, satin: Paint, m: Matrix): void {
  const back = ([[-4.4, 0.05, 0.9], [-3.4, 0.5, 0.5], [-2.3, 1.3, 0.1], [-1.1, 1.85, 0], [0.2, 1.9, 0], [1.3, 1.5, 0.05], [2.1, 1, 0.1], [2.8, 0.95, 0.1]] as const).map(([u, v, w]) => new Vector3(u, v, w)), bone = (k: number) => tone(BONE, k, 0.16);
  shop.put(satin, tube(back, (t) => 0.07 + 0.13 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.75), 7), m, { tint: bone(1) });
  for (let k = 0; k < 15; k++) { const t = (k / 14) * (back.length - 1.001), j = Math.floor(t), p = back[j].scale(1 - (t - j)).add(back[j + 1].scale(t - j)), s = 0.13 + 0.12 * Math.sin((k / 14) * Math.PI); shop.put(satin, ballGeo(s, 8), at(p.x, p.y, p.z, 0, 1, 1.1, 1.1).multiply(m), { tint: bone(k) }); shop.put(satin, turn(new Profile([[0, s * 0.6], [s * 2.4, 0]]), 5, 1), at(p.x, p.y + s * 0.6, p.z, 0, 1, 1, 1, 0, 0.35).multiply(m), { tint: bone(k + 20) }); }
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const u = -2 + k * 0.62, v = [1.45, 1.7, 1.88, 1.92, 1.85, 1.62][k], w = [1.1, 1.35, 1.5, 1.5, 1.35, 1.1][k]; shop.put(satin, tube([[u, v - 0.05, 0], [u - 0.02, v * 0.98, s * w * 0.55], [u - 0.1, v * 0.62, s * w], [u - 0.16, v * 0.16, s * w * 0.95], [u - 0.2, -0.2, s * w * 0.7]].map(([a, b, c]) => new Vector3(a, b, c)), (t) => 0.13 - 0.06 * t, 6), m, { tint: bone(k * 2 + s) }); }
  // the skull, its jaw fallen open, two horns swept back
  shop.put(satin, ballGeo(0.6, 14), at(3.2, 1.05, 0.1, 0, 1.15, 0.8, 0.95).multiply(m), { tint: bone(41) });
  shop.put(satin, tube([new Vector3(3.3, 1.02, 0.1), new Vector3(4, 0.86, 0.1), new Vector3(4.7, 0.78, 0.1)], (t) => 0.44 - 0.2 * t, 9), m, { tint: bone(42) });
  shop.put(satin, tube([new Vector3(3.2, 0.66, 0.1), new Vector3(3.9, 0.36, 0.1), new Vector3(4.5, 0.26, 0.1)], (t) => 0.24 - 0.1 * t, 8), m, { tint: bone(43) });
  for (const s of [-1, 1]) {
    shop.put(satin, ballGeo(0.17, 8), at(3.62, 1.2, 0.1 + s * 0.36).multiply(m), { tint: INK });
    shop.put(satin, tube([new Vector3(3, 1.4, 0.1 + s * 0.3), new Vector3(2.5, 1.95, 0.1 + s * 0.6), new Vector3(1.9, 2.1, 0.1 + s * 0.85)], (t) => 0.13 - 0.1 * t, 6), m, { tint: bone(44) });
    for (let k = 0; k < 4; k++) shop.put(satin, turn(new Profile([[0, 0.055], [0.22, 0]]), 5, 1), at(3.9 + k * 0.22, 0.78 - k * 0.03, 0.1 + s * (0.27 - k * 0.03), 0, 1, 1, 1, Math.PI).multiply(m), { tint: bone(45) });
  }
}

// ---- the set ---------------------------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "s2rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land(), { hx, hz, step } = GRID;
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.5, 0.45), lit = shop.paint("lit", rgb(1, 0.68, 0.22), { rough: 0.3, glow: 1.15 }), ghost = shop.paint("ghost", rgb(1, 0.38, 0.86), { rough: 0.3, glow: 1.1 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = step; plan.shade = 1.8; }
    const hills = (x: number, z: number) => lie.hills.read(x, z), trod = (x: number, z: number) => hills(x, z) - LEVEL.path, grit = (x: number, z: number) => trod(x, z) - 0.05, { low: foot } = footing(shop, wood, height);

    // ---- what is lit, and the light it throws on the ground
    const lamps: Pool[] = [], glow = (x: number, z: number, r: number, much = 1): void => { lamps.push({ x, z, r, colour: [2.4 * much, 1.15 * much, 0.25 * much] }); }, haunted = (x: number, z: number, r: number): void => { lamps.push({ x, z, r, colour: [1.5, 0.2, 1.1] }); };
    glow(0, 0, 12, 0.62);
    glow(PAGODA.x, PAGODA.z - 7.5, 10, 0.8);
    haunted(GATE.x, GATE.z + 1.5, 6);

    // ---- the ash, the paths, the gravel and the mist: veneers under one printed sheet
    const shore = lie.shore.over(0), paths = lie.path.over(0), beds = lie.gravel.over(-0.3), base = LEVEL.mist - 0.1, hole = (l: Pt[]) => l.slice().reverse();
    const flow = new Lay(hx, hz, step, (_x, _z, o) => Math.min(lie.canal.at[o], lie.shore.at[o])), mists = flow.over(-0.25), layers = lie.mist.map((l) => l.over(0));
    const ledge = new Lay(hx, hz, step, (x, _z, o) => Math.min(lie.shore.at[o], -lie.canal.at[o] + (Math.abs(x) > 46 ? 0.1 : -0.5), 1.3 - Math.max(lie.turf.at[o], lie.path.at[o], lie.gravel.at[o])));
    const sheet = new Sheet(scene, "s2rel_landSheet", SPAN.land, 2048), print = landGrain(), { ctx } = sheet;
    sheet.grain([...shore, ...paths.map(hole), ...beds.map(hole), ...mists.map(hole)], print, ASH.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(paths, print, PATH.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    flagged(sheet, paths, LINES, "rgba(38,26,58,0.55)");
    raked(sheet, beds, [GRAVEL], layout.obstacles.filter((o) => o.type === "cylinder" && o.radius > 1).map((o) => [o.center.x, o.center.z, (o as { radius: number }).radius] as const).filter(([x, z]) => lie.gravel.read(x, z) > -0.5));
    sheet.burn(shore, 0.34);
    // the mist's bands burnt along their edges, and a pale line let into each a hand's breadth inside (where they run out over the shore its burn is under them)
    layers.forEach((loops, k) => {
      ctx.fillStyle = "rgb(219,219,219)"; ctx.beginPath();
      for (const l of loops) { l.forEach(([x, z], j) => ctx[j ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
      ctx.fill();
      sheet.burn(loops, 0.17, 0.75);
      ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 0.11;
      ctx.beginPath();
      for (const l of lie.mist[k].over(0.4)) { l.forEach(([x, z], j) => ctx[j ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
      ctx.stroke();
    });
    const printed = sheet.done(), look = { rings: 0.4, rough: 0.75, shine: 0.4, pick: true }, ground = shop.sheeted("ground", printed, SPAN.land, look), haze = shop.sheeted("haze", printed, SPAN.land, look), ash = under(ASH.stain, GRAIN.light);
    haze.floor.kind = GROUND.none; // (no foot leaves a mark on it)
    shop.drape(ground, ledge.surface(0, () => LEVEL.ash), ASH.cut, ash);
    for (const l of shore) shop.edge(ground, l, LEVEL.ash + 0.008, 0.42, ASH.cut, ash);
    heap(shop, wood, shore, (x, z) => (lie.canal.read(x, z) > -0.4 ? LEVEL.mist - 0.02 : LEVEL.ash), LEVEL.sea - 0.4, { colour: bed, bed: 0.62, proud: 0.12, seed: 1701 });
    const drift = { ...cut(0.02, 1.6, [0, 0], 150), sway: 1.3 };
    for (const l of mists) shop.veneer(haze, l, LEVEL.mist, drift, under(HAZE[0]));
    layers.forEach((loops, k) => {
      const y = LEVEL.mist + LAYERS[k], tint = under(HAZE[k + 1]);
      for (const l of loops) {
        shop.veneer(haze, l, y, { ...drift, deep: 7 + k * 3 }, tint);
        shop.edge(haze, l, y + 0.004, 0.26, drift, tint);
        shop.put(wood, sawn(l, y, y - 0.2), undefined, { tint: between(HAZE[k + 1], HAZE[0], 0.45), pick: true });
      }
    });
    shop.drape(ground, lie.gravel.surface(-0.3, grit), GRIT.cut, under(GRIT.stain));

    // ---- a thing on every collider
    const near = (x: number, z: number, [a, b]: readonly number[], d = 0.6) => Math.hypot(a - x, b - z) < d, rows: Array<Array<[number, number]>> = [[], [], []], kept: Array<[number, number, number]> = [[GATE.x, GATE.z, 4.5]], toward = (x: number, z: number) => Math.atan2(-x * 0.35, -44 - z);
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (lie.shore.read(x, z) < 0 && Math.hypot(x, z) > 60) return; // the far ridges stand off the set
      if (o.type === "box") { briars(shop, satin, ghost, height, x, z, o.halfX, o.halfZ, 1800 + Math.sign(x) * 60); haunted(x, z, 8); kept.push([x, z, 8]); return; }
      const r = o.radius, y = foot(x, z, r * 0.8), is = (q: number) => Math.abs(r - q) < 0.006;
      // (the old map has small colliders inside great ones: what stands on the great one covers both)
      if (layout.obstacles.some((q) => q.type === "cylinder" && q.radius > r + 0.1 && Math.hypot(q.center.x - x, q.center.z - z) < q.radius - 0.1)) return;
      kept.push([x, z, r + 2.2]);
      const lantern = (h: number): void => { stoneLantern(shop, wood, lit, at(x, y, z, FACE_ON), h, stain(0.58, 0.56, 0.72), k); glow(x, z, 5.5, 0.8); };
      const face = (q: number, up = 0): void => { pumpkin(shop, satin, lit, x, y + up, z, q, toward(x, z), k); glow(x - Math.sin(-toward(x, z)) * r * 1.5, z - r * 1.7, 2 + r * 2.8, 0.9); };
      if (r > 6) tower(shop, wood, satin, lit, y);
      else if (near(x, z, SEAL)) { boardRock(shop, wood, x, y, z, r + 0.1, 4.3, bed(0), bed(3), k); rope(shop, wood, x, y + 2.1, z, r + 0.02); }
      else if (near(x, z, [18, -12])) dragon(shop, satin, at(x, y, z, 0.32, 0.86));
      else if (near(x, z, [28, 10])) { pillar(shop, wood, satin, x, y, z, r + 0.1, 5.6, [bed(0), bed(3)], stain(0.3, 0.36, 0.36), 1807, 0); candles(shop, satin, lit, x, y + 5.5, z, 4, 3); }
      else if (near(x, z, [18, 18])) bareTree(shop, wood, x, y, z, 9.5, 0.8, between(INK, PLUM, 0.5), 1809);
      else if (near(x, z, [-45, 31]) || near(x, z, [43, 34]) || near(x, z, [-43, -34]) || near(x, z, [-25, -8])) { boardRock(shop, wood, x, y, z, r + 0.1, r * (r > 2.8 ? 1.5 : 1.1), bed(0), bed(3), k); if (z < 0) candles(shop, satin, lit, x + r * 0.1, y + r * 1.02, z, 3, k); }
      else if (r > 1.2) face(r + 0.08);
      else if (is(0.62)) rows[x < -30 ? 0 : x > 30 ? 1 : 2].push([x, z]);
      else if (Math.abs(z - GATE.z) < 0.5 && Math.abs(Math.abs(x - GATE.x) - GATE.half) < 0.2) return; // the gate's own posts
      else if (is(0.6)) lantern(2.4);
      else if (r > 0.6 && r < 0.75) face(r + 0.14);
      else if (is(0.9)) cloudPine(shop, satin, x, y, z, 5.6 + 0.9 * hash(k, 5), tone(NEEDLE, k, 0.2), k, 2.35);
      else if (near(x, z, [0, 24])) { lanternPost(shop, wood, lit, at(x, y, z, FACE_ON), 3.2); glow(x - 0.8, z, 5.5); }
      else {
        const front = z < -34, h = (front ? 3.6 : 5.4) + (front ? 1 : 2.6) * hash(k, 3);
        if (front && noise(x * 0.11, z * 0.11, 1742) > 0.3) {
          if (hash(k, 6) < 0.14) lantern(1.7); else watcher(shop, wood, at(x, y, z, FACE_ON + (hash(k, 7) - 0.5) * 0.7), 1.35 + 0.4 * hash(k, 8), k);
        } else if (noise(x * 0.09, z * 0.09, 1741) < 0.36) starTree(shop, wood, x, y, z, h * 0.9, between(INK, PLUM, hash(k, 4)), k);
        else bareTree(shop, wood, x, y, z, h, 0.22 + 0.1 * hash(k, 5), between(INK, stain(0.32, 0.26, 0.36), hash(k, 4)), k);
      }
    });
    // fences of lanterns beside the briars, and graves along the backs of two of the mounds
    for (const row of [rows[0], rows[1]]) {
      row.sort((a, b) => a[1] - b[1]);
      lanternFence(shop, wood, lit, row.map(([x, z]) => { const y = hills(x, z); return [x, y, z, Math.max(0, y - height(x, z))]; }), LACQUER, TILE, 1820);
      row.forEach(([x, z], k) => { if (k % 4 === 0) glow(x, z, 4.6, 0.62); });
    }
    rows[2].forEach(([x, z], k) => { headstone(shop, wood, at(x, foot(x, z, 0.5), z, FACE_ON + (hash(k, 9) - 0.5) * 0.3), 1.02 + 0.3 * hash(k, 8), 1830 + k); if (k % 3 === 1) { haunted(x, z - 0.6, 3.6); candles(shop, satin, ghost, x + 0.62, height(x + 0.62, z - 0.66), z - 0.66, 2, k); } });
    torii(shop, wood, at(GATE.x, foot(GATE.x, GATE.z, 2.6), GATE.z, FACE_ON), GATE.half, 6.4, LACQUER, INK, 0.74);

    // ---- the turf, in pieces between the paths and the canals: thick boards with the Turned wood sets' own lawn on them, dark but where a lamp stands
    const lawn = shop.paint("lawn", rgb(0.27, 0.36, 0.34), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08, turf: 1 }), top: Geo = lie.turf.surface(0.1, hills);
    top.c = [];
    for (let q = 0; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, top.p[q + 1] / 2.6)), c = pools(lamps, top.p[q], top.p[q + 2]); top.c.push((0.86 + 0.28 * t) * c[0], (0.88 + 0.24 * t) * c[1], (0.95 + 0.12 * t) * c[2], 1); }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, base, stain(0.46, 0.36, 0.5));
    const way: Geo = lie.path.surface(0, trod);
    way.c = [];
    for (let q = 0; q < way.p.length; q += 3) { const c = pools(lamps, way.p[q], way.p[q + 2]); way.c.push(1 + (c[0] - 1) * 0.6, 1 + (c[1] - 1) * 0.6, 1 + (c[2] - 1) * 0.6, 1); }
    shop.drape(ground, way, PATH.cut, under(PATH.stain, GRAIN.light));
    for (const l of paths) shop.put(wood, sawn(l, trod, base), undefined, { tint: bed(2), pick: true });

    // ---- the court, and the grate over what still burns where the well was
    const flag = (c: Color3) => (k: number): Color3 => tone(c, k, 0.2);
    court(shop, wood, [[COURT.z, 6.5, 10, flag(stain(0.48, 0.44, 0.6))], [6.5, 6.26, 1, () => LACQUER], [6.26, 5.1, 9, flag(stain(0.72, 0.6, 0.62))], [5.1, 4.86, 1, () => INK], [4.86, 3.66, 7, flag(stain(0.86, 0.62, 0.5))], [3.66, 3.44, 1, () => GILT]], GRATE, (k) => tone(stain(0.6, 0.42, 0.42), k, 0.2));
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) shop.put(wood, cap(oblong(Math.min(s * COURT.z, s * COURT.x) + 0.03, Math.max(s * COURT.z, s * COURT.x) - 0.03, -COURT.z + k * 1.75 + 0.03, -COURT.z + (k + 1) * 1.75 - 0.03, 0.02), 0), undefined, { tint: grave(k + s * 9), pick: true });
    shop.put(wood, sawn(oblong(-COURT.x, COURT.x, -COURT.z, COURT.z, 0.02), 0, base), undefined, { tint: stain(0.42, 0.36, 0.52), pick: true });
    for (let j = 0; j < 9; j++) for (let k = 0; k < 9; k++) { const w = (GRATE * 2) / 9, x0 = -GRATE + j * w, z0 = -GRATE + k * w, hot = hash(j * 9 + k, 58) * 0.75 + 0.25 * (1 - Math.hypot(j - 4, k - 4) / 6); shop.put(lit, cap([[x0, z0], [x0 + w, z0], [x0 + w, z0 + w], [x0, z0 + w]], -0.34), undefined, { tint: between(stain(0.5, 0.14, 0.08), stain(1, 0.86, 0.6), hot), pick: true }); }
    for (let j = 1; j < 9; j++) { const u = -GRATE + (j * GRATE * 2) / 9; shop.put(wood, box(0.2, 0.16, GRATE * 2), at(u, -0.16, 0), { tint: SOOT, pick: true }); shop.put(wood, box(GRATE * 2, 0.15, 0.2), at(0, -0.17, u), { tint: SOOT, pick: true }); }

    // ---- over the canals: bridges bent like the moon, a lantern on every post at their ends, and two low ones to the court
    CROSSINGS.forEach((c, k) => {
      boardBridge(shop, wood, c.x, c.z, { half: c.half, wide: c.wide, deck: c.deck, foot: LEVEL.mist, clear: c.moon ? 2.1 : 0.7, way: c.way, board: stain(0.62, 0.5, 0.6), beam: c.moon ? LACQUER : stain(0.4, 0.3, 0.44), posts: c.moon ? 7 : 5, rail: c.moon ? 1.05 : 0.75, seed: 1850 + k * 9, pick: true, dark: stain(0.17, 0.13, 0.26) });
      // whatever lives under it looks out
      for (const s of [-1, 1]) for (let j = 0; j < (c.moon ? 3 : 1); j++) { const q = k * 7 + j * 3 + s, u = (hash(q, 81) - 0.5) * c.half * 0.9, y = LEVEL.mist + 0.5 + hash(q, 82) * (c.moon ? 0.7 : 0), w = 0.07 + 0.04 * hash(q, 83); for (const e of [-1, 1]) shop.put(hash(q, 84) < 0.6 ? lit : ghost, ballGeo(w, 8), at(c.x + s * (c.wide - 0.04), y, c.z + u + e * w * 1.7, 0, 0.6, 1.25, 1)); }
      if (c.moon) for (const e of [-1, 1]) for (const s of [-1, 1]) { const u = e * (c.half - 0.1); lanternFence(shop, wood, lit, [[c.x + s * (c.wide + 0.15), c.deck(u), c.z + u * Math.sign(c.z), 0.4]], LACQUER, TILE, 1900 + k + s); if (e > 0 && s > 0) glow(c.x, c.z + u * Math.sign(c.z), 5, 0.7); }
    });

    // ---- the mist where it goes over the edge at the canals' mouths: boards one below another, each further out, their fronts in lobes as clouds have them
    for (const s of [-1, 1]) for (const e of [-1, 1]) for (let k = 0; k < 6; k++) {
      const q = k * 9 + s * 50 + e * 120, wide = 4.7 + 0.42 * k, out = 0.9 + 1.65 * k + 0.7 * hash(q, 61), top = LEVEL.mist - 0.16 + ((LEVEL.sea + 0.3 - LEVEL.mist) * (k + 0.4)) / 5.4, n = 3 + (k % 2), l: Pt[] = [[-2, -wide], [-2, wide]], sizes = Array.from({ length: n }, (_, j) => 0.75 + 0.5 * hash(q + j, 62)), all = sizes.reduce((a, b) => a + b, 0);
      let v = wide;
      for (const z of sizes) { const r = (z / all) * wide; v -= r; for (let j = 0; j <= 10; j++) { const a = (0.5 - j / 10) * Math.PI * 0.94; l.push([out + Math.cos(a) * r * 1.05 - r * 0.3, v + Math.sin(a) * r]); } v -= r; }
      sawnBoard(shop, wood, l.reverse(), top, 0.62, between(HAZE[3], HAZE[0], 0.1 + k * 0.15), 0.1, between(HAZE[1], HAZE[0], 0.4), at(e * CANAL.mouth, 0, s * 12, e > 0 ? 0 : Math.PI));
    }

    // ---- the sea by night, what sails and floats there, the table, a country of dark pillars under the moon behind
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.42, 0.38, 0.68], [0.28, 0.28, 0.59], [0.19, 0.2, 0.48], [0.12, 0.14, 0.38], [0.07, 0.1, 0.28]], cloud: [0.42, 0.44, 0.7], clouds: 6, stars: 120, moon: { at: 0.35, up: 27, r: 7 },
      hills: [{ up: 8.5, rough: 11, colour: [0.25, 0.26, 0.52], steep: true }, { up: 6, rough: 8.5, colour: [0.19, 0.18, 0.41], steep: true }, { up: 2.4, rough: 5.4, colour: [0.13, 0.12, 0.28], trees: "firs", leaf: [0.08, 0.08, 0.2] }],
      sea: [{ up: 2.2, colour: [0.3, 0.38, 0.64] }, { up: 0.6, colour: [0.2, 0.28, 0.54] }, { up: -1.1, colour: [0.13, 0.18, 0.42] }],
    }, NIGHT);
    seaRose(shop, 82, -26, 8, LEVEL.sea);
    for (const [x, z, long, way] of [[-82, -22, 9, 0.5], [84, 34, 8, 2.7]] as const) ship(shop, wood, satin, x, LEVEL.sea - 0.2, z, long, way, stain(0.55, 0.5, 0.66));
    // lights set afloat for the dead: out of the canals' mouths and away on the tide
    for (let k = 0; k < 34; k++) {
      const s = hash(k, 71) < 0.5 ? -1 : 1, e = hash(k, 72) < 0.5 ? -1 : 1, t = hash(k, 73), x = e * (69 + 20 * t), z = s * (12 + (hash(k, 74) - 0.5) * (9 + 22 * t));
      if (inland(x, z) > -1.4) continue;
      const m = at(x, LEVEL.sea - 0.02 - 0.34 * Math.min(2, Math.floor(t * 3)), z, hash(k, 75) * 3);
      shop.put(wood, box(0.9, 0.1, 0.9), m, { tint: SOOT });
      shop.put(lit, box(0.52, 0.62, 0.52), at(0, 0.1, 0).multiply(m), { tint: stain(1, 0.9, 0.74) });
      shop.put(wood, box(0.64, 0.07, 0.64), at(0, 0.72, 0).multiply(m), { tint: SOOT });
    }

    // ---- and on round the shore, where no one walks
    bareTree(shop, wood, 31, foot(31, 57, 1), 57, 13, 0.75, between(INK, PLUM, 0.5), 1911);
    bats(shop, wood, (x, z) => foot(x, z), ([[-24, 53, 10, 2.4, 3], [-52, 42, 9, 2, 3.5], [24, 52, 13, 2.3, 2.8], [4, 50, 11, 2.6, 3.4], [-34, 48, 12, 1.9, 2.9]] as Array<[number, number, number, number, number]>).filter(([x, z]) => lie.shore.read(x, z) > 0.5));
    for (const [x, z, r, h, seed] of [[-59, 45, 3.4, 11, 1], [-22, 59, 3, 8, 2], [-86, 12, 3, 11, 3], [85, 2, 2.6, 8.5, 4], [80, 56, 3.4, 12, 5], [-78, 62, 3, 10, 6], [-76, -56, 2.4, 5, 7], [66, -60, 2.2, 4.4, 8], [57, 24, 1.9, 5, 9]] as const) { if (lie.shore.read(x, z) < r * 0.5) continue; pillar(shop, wood, satin, x, foot(x, z, r * 0.6), z, r, h, [stain(0.34, 0.3, 0.47), stain(0.55, 0.5, 0.7)], stain(0.24, 0.28, 0.33), 1920 + seed * 7, 2); kept.push([x, z, r + 1.8]); }
    kept.push([31, 57, 3]);
    for (let j = -17; j <= 17; j++) for (let i = -19; i <= 19; i++) {
      const s = 7000 + j * 50 + i, x = i * 4 + (hash(s, 1) - 0.5) * 2.6, z = j * 4 + (hash(s, 2) - 0.5) * 2.6;
      // (off the field and clear of every board's edge)
      if ((Math.abs(x) < 49 && Math.abs(z) < 47) || noise(x * 0.075, z * 0.075, 1739) < 0.36 || lie.turf.read(x, z) < 1.2 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      const y = height(x, z), a = hash(s, 41), b = noise(x * 0.1, z * 0.1, 1740), front = z < -34 ? 0.66 : 1, zone = Math.abs(x) < 75 && Math.abs(z) < 40;
      if (zone && a < 0.4) continue;
      if (b < 0.34 && !zone) bamboo(shop, satin, x, y, z, 6, 5.4 * front + a, stain(0.27, 0.36, 0.36), s);
      else if (b < 0.52) cloudPine(shop, satin, x, y, z, (5.4 + a * 1.4) * front, tone(NEEDLE, s, 0.2), s, zone ? 2.4 : 1.2);
      else if (b > 0.7) starTree(shop, wood, x, y, z, (5 + a * 2.2) * front, between(INK, PLUM, hash(s, 43)), s);
      else bareTree(shop, wood, x, y, z, (5.4 + a * 3) * front, 0.26, between(INK, stain(0.32, 0.26, 0.36), hash(s, 43)), s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/spooky_2";
