// The Vikings' arena on a winter's evening, northern lights over it: a floor of ice laid like a great round shield, a ring of runes let in about it, inside cliffs of
// ice that rise in tiers from a low bank before us to three storeys behind; the great gate of oak between two towers on the left, a jarl's high seat on the ledge at the
// back, a fall frozen on its way down all three tiers, crystals grown out of the right shoulder. Outside, the shore they came to: a longship at the gate, their tents.
// Layout (kept): flat. The ice wall stands on its ring of colliders, 40.4 to 47.4 m out, a buttress on each that juts from it, the gate on its box (map/tabs/viking_sandbox.ts).
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, ballGeo, box, cap, hash, housePaints, rgb, room, turn, Profile, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { tube } from "../../../../units/redesign/wood/shop";
import { BROWN, CREAM, HONEY, by, cask, pitched, planks, standing, strut, tone } from "../joinery";
import { Lay, areaOf, ease, melt, noise, outside, shortened } from "../lay";
import { banner } from "../masonry";
import { MIDDLE, OCHRE, PLUM, RUNES, TEAL, WHITE, brazier, crystal, cushion, dragon, fir, frozen, gabled, hall, iceBlock, icicles, longship, rounds, runes, seal, shard, shield, snowRoof, snowRock, tent } from "../northmen";
import { BURNT, peak, sawnBoard, sawnRound } from "../scenery";
import { boardBridge } from "../storeys";
import { SPAN, cut, finishSet, fleet, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose, type Timber } from "../table";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** The last of the light, from over our right shoulder: the gate and the cliffs behind are lit, and their shadows fall away from the floor */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.88, 0.75), lampPower: 1.2, fill: rgb(0.8, 0.88, 1.18), fillPower: 0.62, sun: { up: 40, turn: 262 }, flowers: 0 };
const LEVEL = { sea: -1.5, shelf: -0.4 };
const ICE: Timber = { stain: stain(0.86, 0.96, 1), cut: cut(0.5, 1.6, [0, 0], 110) }, RAIL = stain(0.8, 0.6, 0.4), PLAIN = stain(1, 1, 1);
const COLD = [stain(0.52, 0.76, 0.84), stain(0.35, 0.64, 0.77), stain(0.23, 0.51, 0.68), stain(0.15, 0.4, 0.59), stain(0.1, 0.31, 0.49), stain(0.07, 0.24, 0.41)];
const flat = (): number => 0;

/** The shield on the floor and the ring of runes round it, m from the middle; then two rings of plates out to the wall */
const DISC = { boss: 2.3, face: 11.6, rim: 12.2, runes: 16.6, line: 17.1, mid: 28.5, end: 46 };
/** Where the ice stands: how far out each tier's face is, and where the last ends */
const TIER = [40.7, 45, 49.6, 55], GATE = { x: -47, half: 14 };
/** The bearing the frozen fall comes down at */
const FALL = 119.5;
/** How much of its height the wall has at a bearing: all of it behind, next to none before us */
const rise = (a: number): number => ease((Math.sin(a * DEG) + 0.42) / 0.95);
const top = (tier: number, a: number): number => (tier === 0 ? 1.8 + 3 * rise(a) : tier === 1 ? 2.1 + 7.6 * rise(a) : 1 + 14.4 * rise(a));

const polar = (r: number, a: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
/** A piece of a ring from one bearing (radians) to another, turned on by `twist` toward its outer edge */
function piece(r0: number, r1: number | ((a: number) => number), a0: number, a1: number, twist = 0): Pt[] {
  const far = typeof r1 === "number" ? () => r1 : r1, n = Math.max(3, Math.ceil(((a1 - a0) * far(a0)) / 1.1)), side = twist ? 9 : 4, on = (a: number, t: number): Pt => { const r = r0 + (far(a) - r0) * t; return polar(r, a + twist * t); };
  return [...Array.from({ length: n }, (_, k) => on(a0 + ((a1 - a0) * k) / n, 0)), ...Array.from({ length: side }, (_, k) => on(a1, k / side)), ...Array.from({ length: n }, (_, k) => on(a1 - ((a1 - a0) * k) / n, 1)), ...Array.from({ length: side }, (_, k) => on(a0, 1 - k / side))];
}

/** A little roof run round a tower `w` m wide, its eave `out` m off the wall, snow on it */
function skirt(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, w: number, y: number, out: number, up: number): void {
  const sq = (a: number): Pt[] => [[-a, -a], [a, -a], [a, a], [-a, a]];
  for (const [lift, a, c, paint] of [[0, w / 2 + out, BROWN, wood], [0.3, w / 2 + out + 0.12, WHITE, satin]] as const) shop.put(paint, rounds([[sq(w / 2 - 0.1), y + up + lift], [sq(a), y + lift], [sq(a - 0.05), y + lift - 0.34]], [[c, c], [c, c.scale(0.8)]]), m);
}

/** The gate in its frame, the field before it: two leaves of oak in iron, a shield on each and runes burnt in over and under it, a snowed-over beam across them, dragons on its ridge; a tower either side */
function gate(shop: ReliefShop, wood: Paint, satin: Paint, wool: Paint, lit: Paint, gilt: Paint, m: Matrix): void {
  const tall = 12.6, wide = 11.8, iron = stain(0.3, 0.29, 0.33), n = 9, front = 2.9;
  for (const e of [-1, 1]) {
    const T = at(e * 15.4, 0, 0).multiply(m);
    hall(shop, wood, satin, lit, gilt, wool, T, 6.6, 6.6, e + 4, 13.4);
    skirt(shop, wood, satin, T, 6.6, 7.4, 1, 1.3);
    shop.put(wood, box(wide, tall - 0.2, 1.2), at((e * wide) / 2, 0, front - 0.75).multiply(m), { tint: BURNT });
    for (let k = 0; k < n; k++) for (const [z, seed] of [[front - 0.2, 0], [front - 1.3, 40]]) shop.put(wood, box(wide / n - 0.07, tall - 0.12 * (k % 2), 0.4), at((e * (k + 0.5) * wide) / n, 0, z).multiply(m), { tint: tone(between(HONEY, BROWN, 0.4), k + e * 10 + seed + 30, 0.26) });
    for (const y of [1.2, 6.3, 11.3]) {
      for (const z of [front + 0.05, front - 1.55]) shop.put(wood, box(wide - 0.5, 0.62, 0.14), at((e * wide) / 2, y, z).multiply(m), { tint: iron });
      for (let k = 0; k < 8; k++) shop.put(gilt, ballGeo(0.13, 6), at(e * (0.9 + k * 1.43), y + 0.31, front + 0.12).multiply(m));
    }
    shield(shop, satin, gilt, by(m, e * 6, 6.6, front + 0.18), 2.75, e > 0 ? 4 : 1);
    shop.put(gilt, tube(Array.from({ length: 25 }, (_, k) => new Vector3(e * 1.3 + Math.sin((k / 12) * Math.PI) * 0.78, 4.2 + Math.cos((k / 12) * Math.PI) * 0.78, front + 0.26)), () => 0.11, 7), m); shop.put(gilt, ballGeo(0.24, 8), at(e * 1.3, 5, front + 0.24).multiply(m));
    for (const y of [2.6, 9.8]) runes(shop, wood, m, e > 0 ? 2.2 : -9.9, y - 0.2, front + 0.02, 1.15, 9, e * 7 + y * 10, CREAM);
  }
  const beam = tall + 0.05;
  planks(shop, wood, at(0, beam, 0).multiply(m), 24, 1.7, 5.9, between(HONEY, BROWN, 0.2), 9, 0.85);
  runes(shop, wood, m, -9.4, beam + 0.38, 3, 0.95, 25, 60, stain(0.36, 0.2, 0.1));
  const R = at(0, beam + 1.7, 0, 90 * DEG).multiply(m);
  pitched(shop, wood, R, 5.8, 22.6, 2.5, 0.5, BROWN, 3, 4);
  snowRoof(shop, satin, satin, R, 5.8, 22.6, 2.5, 0.5, 6);
  icicles(shop, satin, m, [-11, beam + 1.15, 3.5], [11, beam + 1.15, 3.5], 30, 1.3, 5);
  for (const e of [-1, 1]) dragon(shop, wood, gilt, by(m, e * 1.9, beam + 5.2, 0, e > 0 ? 0 : Math.PI), 1.9, OCHRE);
  shop.put(wood, box(1.5, 3, 0.7), at(0, beam + 1.9, 0).multiply(m), { tint: BROWN });
}

/** The high seat over the field: a floor of planks on the ledge, a rail hung with shields, four carved posts and a steep roof; banners down the ice before it */
function highSeat(shop: ReliefShop, wood: Paint, satin: Paint, wool: Paint, lit: Paint, gilt: Paint, m: Matrix): void {
  const w = 9.6, d = 5.6, face = d / 2;
  planks(shop, wood, at(0, -0.9, 0).multiply(m), w, 0.9, d, BROWN, 2, 0.45);
  for (let k = 0; k < 12; k++) shop.put(wood, box(w / 12 - 0.05, 0.14, d + 0.2), at((k - 5.5) * (w / 12), 0, 0).multiply(m), { tint: tone(HONEY, k + 5, 0.3) });
  planks(shop, wood, at(0, 0.1, face - 0.15).multiply(m), w, 1.05, 0.26, HONEY, 4, 0.36);
  shop.put(wood, box(w + 0.3, 0.16, 0.5), at(0, 1.15, face - 0.15).multiply(m), { tint: BROWN });
  for (let k = 0; k < 7; k++) shield(shop, satin, gilt, by(m, (k - 3) * 1.32, 0.62, face + 0.05), 0.6, k + 1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    shop.put(wood, turn(new Profile([[0, 0.34], [0.5, 0.34], [0.6, 0.2], [1.1, 0.24], [1.9, 0.2], [2, 0.3], [2.2, 0.3], [2.3, 0.2], [3.2, 0.22], [3.4, 0.38], [3.7, 0.38]]), 12, 1), at(x * (w / 2 - 0.4), 0, z * (face - 0.45)).multiply(m), { tint: OCHRE });
    if (z > 0) strut(shop, wood, m, [x * (w / 2 - 0.4), 2.5, face - 0.45], [x * (w / 2 - 1.7), 3.7, face - 0.45], 0.2, BROWN);
  }
  gabled(shop, wood, satin, gilt, at(0, 3.7, 0).multiply(m), w, d, 4.4, 1);
  icicles(shop, satin, m, [-w / 2 - 0.6, 3.1, -face], [-w / 2 - 0.6, 3.1, face + 0.5], 6, 0.8, 7); icicles(shop, satin, m, [w / 2 + 0.6, 3.1, -face], [w / 2 + 0.6, 3.1, face + 0.5], 6, 0.8, 8);
  // the seat: a back of board cut to a round head between two dragon posts, a cloth down it, a fur on the seat
  const S = at(0, 0.7, 0.5).multiply(m);
  for (const [k, w1] of [4.6, 3.4].entries()) shop.put(wood, box(w1, 0.42, 3 - k * 0.7), at(0, k * 0.4 - 0.6, -0.2).multiply(S), { tint: k ? OCHRE : BROWN });
  shop.put(wood, box(2.6, 0.12, 1.7), at(0, 0.2, -0.1).multiply(S), { tint: BROWN }); shop.put(wood, box(1.9, 0.75, 1.1), at(0, 0.3, 0).multiply(S), { tint: HONEY });
  standing(shop, wood, [[-1, 0.3], [1, 0.3], [1, 2.5], ...Array.from({ length: 7 }, (_, k): Pt => [Math.cos((k / 6) * Math.PI) * 0.94, 2.55 + Math.sin((k / 6) * Math.PI) * 0.7]), [-1, 2.5]], 0.24, OCHRE, by(S, 0, 0, -0.4), { back: true });
  standing(shop, satin, [[-0.6, 0.9], [0.6, 0.9], [0.6, 2.5], [0, 2.95], [-0.6, 2.5]], 0.06, PLUM, by(S, 0, 0, -0.34), { scorch: 0.04 }); shield(shop, satin, gilt, by(S, 0, 2.2, -0.3), 0.36, 3);
  cushion(shop, wool, S, sawnRound(0, 0.12, 0.72, 0.16, 3, 18).map(([a, b]): Pt => [a * 1.25, b * 0.74]), 1.06, 0.16, 3);
  for (const e of [-1, 1]) { shop.put(wood, box(0.26, 2.2, 0.26), at(e * 1.15, 0.3, -0.45).multiply(S), { tint: BROWN }); dragon(shop, wood, gilt, by(S, e * 1.15, 2.7, -0.45, e > 0 ? 0 : Math.PI), 0.55, OCHRE); }
}

const design: MapDesign = {
  build({ scene, layout }) {
    const shop = new ReliefShop(scene, "varel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.1, 0.5, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 }), gilt = shop.paint("gilt", rgb(0.95, 0.7, 0.3), { rough: 0.42, metal: 0.45, glow: 0.07 });
    const field = shop.paint("snow", rgb(0.87, 0.91, 0.96), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.06 }), wool = shop.paint("wool", rgb(0.95, 0.97, 1), { rough: 1, texture: house.felt, tile: 1.5, glow: 0.1 });
    const plan = floorBeingLaid();
    if (plan) plan.grid = 1;

    // ---- what is ice and what is snow: within the wall, snow swept round by the wind and lying against its foot; without, the shore it stands on
    const within = (x: number, z: number): number => Math.max(42.6 - Math.hypot(x, z), Math.min(11.5 - Math.abs(z), x - GATE.x - 1.5, -x - 30));
    const inside = new Lay(82, 82, 1, within), swept = (x: number, z: number): number => { const r = Math.hypot(x, z), a = Math.atan2(z, x) / (Math.PI * 2) + 0.5 - r * 0.0024; return noise(a * 8, r * 0.3, 1421, 8) * 0.72 + noise(a * 19, r * 0.62, 1422, 19) * 0.28 - 0.7 + 0.62 * ease((r - 31) / 10.5) - 0.4 * ease((20 - r) / 3); };
    // (its scraps taken away, and then rounded, for taking one away may leave a tooth in the edge beside it)
    const raw = new Lay(82, 82, 1, (x, z, o) => (inside.at[o] > -3 ? Math.min(10 * swept(x, z), inside.at[o]) : -3)).mend(9), drift = new Lay(82, 82, 1, (x, z) => (raw.read(x - 0.8, z) + raw.read(x + 0.8, z) + raw.read(x, z - 0.8) + raw.read(x, z + 0.8)) / 4), drifts = drift.over(0, 5);
    const shore = (x: number, z: number): number => -melt(outside(x, z, 65.5, 61, 34), Math.hypot(x * 0.55, z - 72) - 24, 12) + 2.8 * (noise(x * 0.09, z * 0.09, 1423) - 0.5), land = new Lay(82, 82, 1, (x, z, o) => Math.min(shore(x, z), -inside.at[o] + 0.6)), shelf = new Lay(90, 90, 2, (x, z) => shore(x, z) + 3.4 + 3 * (noise(x * 0.13, z * 0.13, 1424) - 0.5));
    // (level wherever the old ground was walked, low hills before and behind)
    const lie = (x: number, z: number): number => ease((Math.abs(z) - 26) / 9) * ease((Math.hypot(x, z) - 45) / 6) * (0.5 + 1.7 * noise(x * 0.1, z * 0.1, 1425));

    // ---- the floor, inlaid in ice of several depths and in oak: a shield, the runes about it, plates laid round them in two rings
    const sheet = new Sheet(scene, "varel_landSheet", SPAN.land, 2048), { ctx } = sheet, print = landGrain(), trace = (l: Pt[]): void => { ctx.beginPath(); l.forEach((p, k) => ctx[k ? "lineTo" : "moveTo"](...p)); ctx.closePath(); };
    const lay = (l: Pt[], c: [number, number, number], way: number, seed: number, much = 0.24): void => {
      ctx.save(); trace(l);
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = `rgb(${c.join(",")})`; ctx.fill(); ctx.clip(); ctx.globalCompositeOperation = "source-over";
      for (const [w, o] of [[2.2, 0.1], [0.9, 0.2]]) { ctx.lineWidth = w; ctx.strokeStyle = `rgba(255,255,255,${o})`; ctx.stroke(); }
      ctx.restore();
      sheet.grain([l], print, way, 90, 46, much, [hash(seed, 23) * 60, hash(seed, 24) * 40]);
    }, tau = Math.PI * 2, oak = "rgba(168,116,66,0.9)";
    const arms = 10;
    for (let k = 0; k < arms; k++) lay(piece(DISC.boss, DISC.face, (k / arms) * tau, ((k + 1) / arms) * tau, 0.95), k % 2 ? [204, 236, 248] : [138, 196, 224], (k / arms) * tau + 1.2, k);
    lay(piece(DISC.rim, DISC.runes, 0, tau - 0.001), [122, 182, 214], 0.4, 31, 0.18);
    // (two rings of plates, their joints askew, a hand between them)
    const bend = (a: number): number => DISC.mid + 5 * (noise((a / tau) * 9, 3, 1426, 9) - 0.5);
    for (const [n, r0, r1, s] of [[13, DISC.line, bend, 50], [21, bend, DISC.end, 90]] as const) for (let k = 0; k < n; k++) {
      const joint = (q: number): number => ((q + 0.55 * (hash(s + (q % n), 1) - 0.5)) / n) * tau, a0 = joint(k) + 0.004, a1 = k === n - 1 ? joint(0) + tau - 0.004 : joint(k + 1) - 0.004, t = hash(s + k, 2);
      const l = typeof r0 === "number" ? piece(r0, r1 as (a: number) => number, a0, a1) : piece(0.2, r1 as number, a0, a1).map(([x, z]): Pt => { const r = Math.hypot(x, z), a = Math.atan2(z, x), low = r0(a < 0 ? a + tau : a) + 0.22; return r < low ? polar(low, a) : [x, z]; });
      lay(shortened(l, 1.4), [Math.round(150 + 46 * t), Math.round(203 + 26 * t), Math.round(228 + 14 * t)], (a0 + a1) / 2 + 1.57 + 0.5 * (hash(s + k, 3) - 0.5), s + k);
    }
    for (const [r, w, c] of [[DISC.boss + 0.35, 0.7, oak], [(DISC.face + DISC.rim) / 2, DISC.rim - DISC.face, oak], [(DISC.runes + DISC.line) / 2, DISC.line - DISC.runes, oak], [DISC.boss, 0.12, "rgba(255,255,255,0.7)"], [DISC.line + 0.3, 0.2, "rgba(255,255,255,0.6)"], [DISC.rim + 0.2, 0.14, "rgba(255,255,255,0.6)"], [DISC.runes - 0.2, 0.14, "rgba(255,255,255,0.6)"]] as const) { ctx.beginPath(); ctx.arc(0, 0, r, 0, tau); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); }
    ctx.lineCap = "round";
    for (let k = 0; k < 28; k++) {
      ctx.save(); ctx.rotate((k / 28) * tau); ctx.translate(-0.8, DISC.rim + 0.95); ctx.scale(2.6, 2.6);
      for (const [w, c, off] of [[0.17, "rgba(40,100,140,0.35)", 0.03], [0.14, oak, 0]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); for (const [a, b, d, e] of RUNES[(k * 7) % RUNES.length]) { ctx.moveTo(a + off, b - off); ctx.lineTo(d + off, e - off); } ctx.stroke(); }
      ctx.restore();
    }
    // (a star of eight on the boss)
    ctx.fillStyle = oak; ctx.beginPath(); for (let k = 0; k < 16; k++) ctx[k ? "lineTo" : "moveTo"](...polar(k % 2 ? 0.55 : 1.7, (k / 16) * tau)); ctx.closePath(); ctx.fill();
    ctx.lineCap = "butt";
    for (const [w, c] of [[1.5, "rgba(255,255,255,0.32)"], [0.5, "rgba(70,120,160,0.26)"]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; for (const l of drifts) { trace(l); ctx.stroke(); } }
    const ground = shop.sheeted("ice", sheet.done(), SPAN.land, { rings: 0.22, rough: 0.3, gloss: 0.4, shine: 0.35, pick: true }), tint = under(ICE.stain);

    // ---- the boards: a shelf of ice under all, the floor, the snow on it level with it, the snow outside
    levelBoards(shop, ground, wood, shelf.over(0), LEVEL.shelf, LEVEL.sea - 0.4, ICE);
    shop.drape(ground, new Lay(82, 82, 1, (_x, _z, o) => Math.min(inside.at[o], -drift.at[o])).surface(0, flat), ICE.cut, tint);
    shop.put(field, drift.surface(0, flat), undefined, { pick: true, tint: PLAIN });
    shop.put(field, land.surface(0, lie), undefined, { pick: true, tint: stain(0.96, 0.98, 1) });
    rolledEdge(shop, wood, land.over(0), lie, LEVEL.shelf - 0.1, RAIL);

    // ---- the wall: blocks side by side in three tiers, no two of a height, snow on each; a buttress on every collider that stands out from it
    const heaped = (l: Pt[], y: number, h: number, seed: number, m = Matrix.Identity()): void => cushion(shop, wool, m, shortened(l, 1.3).map(([a, b], k): Pt => [a + 0.3 * (hash(seed + k, 1) - 0.5), b + 0.3 * (hash(seed + k, 2) - 0.5)]), y - 0.04, h, seed);
    for (const tier of [2, 1, 0]) {
      const n = [27, 24, 15][tier], from = [-166, -34, 14][tier], to = [165.5, 157, 158][tier];
      for (let k = 0; k < n; k++) {
        const s = tier * 100 + k, joint = (q: number): number => from + ((to - from) * (q + (q > 0 && q < n ? 0.5 * (hash(tier * 100 + q, 31) - 0.5) : 0))) / n, a0 = joint(k) - 0.5, a1 = joint(k + 1) + 0.5, a = (a0 + a1) / 2, seat = tier === 0 && Math.abs(a - 90) < 9;
        const h = seat ? 4.6 : top(tier, a) + (hash(s, 32) - 0.5) * [0.9, 1.7, 2.6][tier] * (0.35 + rise(a)), r0 = TIER[tier] + (tier ? 0.9 : 0.5) * hash(s, 33) - (tier ? 0.6 : 0.1), side = Math.abs(TIER[2] * Math.sin(a * DEG)) < 24, r1 = tier === 0 ? TIER[1] + 1.4 : side ? 47.8 : TIER[tier + 1] + 1;
        const near: Pt[] = [0, 0.36, 0.7, 1].map((t, j): Pt => polar(r0 + (j === 2 ? -0.1 : j ? 0.35 + (tier ? 1.1 : 0.6) * hash(s * 3 + j, 34) : 0.4 * hash(s + j, 35)), (a0 + (a1 - a0) * t) * DEG)), far: Pt[] = [1, 0.5, 0].map((t) => polar(r1, (a0 + (a1 - a0) * t) * DEG)), l = [...near, ...far];
        const ccw = areaOf(l) > 0 ? l : l.slice().reverse(), [cx, cz] = polar((r0 + r1) / 2, a * DEG), lean = seat ? 0 : (hash(s, 37) - 0.5) * 0.13 * (0.3 + rise(a));
        // (none stands quite level: each is leant a little along the wall)
        const M = Matrix.Translation(-cx, -h, -cz).multiply(at(0, 0, 0, a * DEG)).multiply(at(0, 0, 0, 0, 1, 1, 1, lean)).multiply(at(0, 0, 0, -a * DEG)).multiply(Matrix.Translation(cx, h, cz));
        iceBlock(shop, satin, ccw, -0.9, h, s, 1.5, M);
        heaped(ccw, h, 0.5 + 0.35 * hash(s, 36), s, M);
        for (let j = 0; j < 3; j++) if (h > 2.6 && !seat) icicles(shop, satin, M, [near[j][0] * 0.997, h - 0.06, near[j][1] * 0.997], [near[j + 1][0] * 0.997, h - 0.06, near[j + 1][1] * 0.997], 2 + (tier ? 1 : 0), tier ? 2.3 : 1.2, s * 5 + j);
      }
    }
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center, r = o.type === "box" ? 0 : o.radius, d = Math.hypot(x, z), a = Math.atan2(z, x) / DEG;
      if (o.type === "box" || Math.abs(r - 3.5) < 0.01 || d > 43 || d < 38) return; // (the gate, the wall itself, what lies within it, the far ridges)
      const h = 1.4 + 2.7 * rise(a) * (0.7 + 0.6 * hash(k, 41));
      for (const [j, [q, way, d1, up]] of [[0.76, 180, 0.2, 1], [0.52, 62, 0.52, 0.66], [0.44, -70, 0.6, 0.4]].entries()) {
        const b = (a + 180 + way * (hash(k, 45) > 0.5 ? 1 : -1)) * DEG, bx = x + Math.cos(b) * r * d1, bz = z + Math.sin(b) * r * d1, l = sawnRound(bx, bz, r * q, 0.24, k * 3 + j, 6 + (j % 2)), c = areaOf(l) > 0 ? l : l.slice().reverse(), M = Matrix.Translation(-bx, 0, -bz).multiply(at(0, 0, 0, 0, 1, 1, 1, 0.16 * (hash(k + j, 46) - 0.5), 0.16 * (hash(k + j, 47) - 0.5))).multiply(Matrix.Translation(bx, 0, bz));
        iceBlock(shop, satin, c, -0.5, h * up, 300 + k * 3 + j, 1.25, M); heaped(c, h * up, 0.34, 320 + k * 3 + j, M);
      }
    });

    // ---- what is set in the wall
    gate(shop, wood, satin, wool, lit, gilt, at(GATE.x, 0, 0, 90 * DEG));
    const facing1 = (r: number, a: number, y: number): Matrix => { const [x, z] = polar(r, a * DEG); return at(x, y, z, -(a + 90) * DEG); };
    highSeat(shop, wood, satin, wool, lit, gilt, facing1(44, 90, 5.4));
    for (const e of [-1, 1]) banner(shop, wood, facing1(40.75, 90, 0), e * 3, 0.7, 0.15, 1.7, 3.5, e > 0 ? TEAL : OCHRE, e > 0 ? OCHRE : CREAM);
    // (a fire on the ledge every so often)
    for (const a of [106, 74, 146, 40, 8, -24, 216, 252, -72]) brazier(shop, wood, lit, facing1(42.6, a, top(0, a) + 0.45), rise(a) > 0.2 ? 1.9 : 1.2);
    // the fall, down two ledges and into the snow at the foot
    for (const [r, high, low, w, s] of [[49.4, 13.6, 8.6, 3, 1], [44.4, 9, 4.4, 3.4, 2], [40.6, 4.6, -0.2, 3.8, 3]] as const) { const F = at(0, 0, 0, Math.PI).multiply(facing1(r, FALL, 0)); frozen(shop, satin, F, w, high, 0, low, s); cushion(shop, wool, F, sawnRound(0, 0.5, 1, 0.16, s, 18).map(([a, b]): Pt => [a * (w + 0.3), 0.5 + (b - 0.5) * 0.95]), high + 0.1, 0.55, s); }
    // the crystals, out of two of its shoulders
    for (const [a, n] of [[27, 10], [49, 9]]) for (let k = 0; k < n; k++) { const s = a * 10 + k, q = (k / (n - 1)) * 6.28 + hash(s, 51), d = k ? 1 + 1.7 * hash(s, 52) : 0, [x, z] = polar(46.6, a * DEG); crystal(shop, satin, at(x + Math.cos(q) * d, top(1, a) - 1.2, z + Math.sin(q) * d, hash(s, 53) * 6, 1, 1, 1, Math.sin(q) * 0.2 * d, -Math.cos(q) * 0.2 * d), k ? 0.45 + 0.45 * hash(s, 54) : 1.15, k ? 3.4 + 3.4 * hash(s, 55) : 10, s); }
    for (let k = 0; k < 40; k++) { const tier = k % 2, a = 8 + 146 * hash(k, 61), y = top(tier, a) + 0.1; if (Math.abs(a - 90) < 11 || Math.abs(a - FALL) < 7 || (tier && (Math.abs(a - 27) < 7 || Math.abs(a - 49) < 7))) continue; const [x, z] = polar(TIER[tier] + 2.3 + hash(k, 62), a * DEG); fir(shop, satin, x, y, z, 2.3 + 1.6 * hash(k, 63), k); }

    // ---- the sea and the table under the northern lights, peaks behind
    seaAndTable(shop, house, wood, (x, z) => shelf.read(x, z), LEVEL.sea, {
      sky: [[0.99, 0.85, 0.72], [0.82, 0.75, 0.84], [0.44, 0.58, 0.77], [0.5, 0.84, 0.74], [0.25, 0.4, 0.64]], cloud: [0.96, 0.9, 0.92], clouds: 3, stars: 60,
      hills: [{ up: 9.5, rough: 11, colour: [0.58, 0.66, 0.82], steep: true }, { up: 5.4, rough: 7, colour: [0.74, 0.8, 0.9], steep: true }, { up: 2.4, rough: 5, colour: [0.91, 0.93, 0.98], trees: "firs", leaf: [0.2, 0.38, 0.4] }],
      sea: [{ up: 2, colour: [0.5, 0.72, 0.81] }, { up: 0.6, colour: [0.31, 0.57, 0.72] }, { up: -1.1, colour: [0.17, 0.42, 0.6] }],
    }, COLD);
    seaRose(shop, 87, -28, 8, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[90, 18, 0.2, 9, 2.4, stain(0.98, 0.84, 0.5)], [-86, 46, 0.2, 8.5, 0.6, stain(0.99, 0.96, 0.88)]]);
    for (const [x, z, r, h, s] of [[-25, 77, 19, 31, 1], [4, 84, 23, 38, 2], [31, 76, 17, 27, 3], [-45, 62, 9, 17, 5]] as const) peak(shop, wood, x, -0.4, z, r, h, stain(0.55, 0.62, 0.76), s, 0.4);

    // ---- the shore they came to: a longship at a landing before the gate, their tents this side of the ice, firs
    longship(shop, wood, satin, gilt, at(-76, LEVEL.sea + 0.3, 9, 0.08), 21, 6);
    boardBridge(shop, wood, -68.6, -1, { half: 7.4, wide: 1.5, deck: () => 0.22, foot: LEVEL.sea - 0.2, clear: 0.9, rail: 0.9, posts: 6, seed: 4 });
    for (const [x, z, way, c] of [[-24, -53, 0.5, OCHRE], [-15, -56, -0.2, TEAL], [27, -53.5, -0.6, TEAL], [35.5, -50.5, -0.9, OCHRE]] as const) tent(shop, wood, satin, at(x, lie(x, z) - 0.1, z, way), 4.4, 5, 3, c, Math.round(x));
    // (the way up from it, trodden; what they have unloaded beside it)
    const pressed = shop.paint("pressed", rgb(0.7, 0.79, 0.93), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), way = Array.from({ length: 13 }, (_, k): Pt => { const t = k / 12; return [-63.4 + t * 13.2, -1 + 0.9 * Math.sin(t * 4)]; });
    shop.put(pressed, cap([...way.map(([x, z], k): Pt => [x, z - 1.5 - 0.5 * hash(k, 71) - (k > 9 ? k - 9 : 0)]), ...way.slice().reverse().map(([x, z], k): Pt => [x, z + 1.5 + 0.5 * hash(k, 72) + (k < 3 ? 3 - k : 0)])], 0.02));
    for (const [k, [x, z, r, y]] of ([[-61.6, -5.4, 0.55, 0], [-60.2, -5.9, 0.6, 0], [-61, -7, 0.55, 0], [-60.8, -6, 0.5, 1.22]] as const).entries()) cask(shop, wood, at(x, y, z, k), r, 1.25, tone(HONEY, k, 0.2), stain(0.3, 0.29, 0.33));
    brazier(shop, wood, lit, at(-18.5, lie(-18.5, -50.4), -50.4), 1.3); brazier(shop, wood, lit, at(29.4, lie(29.4, -48.6), -48.6), 1.3);
    for (const [x, z, r] of [[52, -28, 2], [-52, -30, 2.2], [6, -58, 1.8], [55, 30, 2.4]] as const) snowRock(shop, wood, wool, x, lie(x, z), z, r, r * 0.8, Math.round(x + z), stain(0.45, 0.48, 0.56), stain(0.66, 0.69, 0.76));
    const kept: Array<[number, number, number]> = [[-20, -53, 9], [31, -51, 9], [6, -58, 4], [-60, 0, 9]];
    for (let j = -17; j <= 17; j++) for (let i = -17; i <= 17; i++) {
      const s = 9000 + j * 40 + i, x = i * 4 + (hash(s, 1) - 0.5) * 2.6, z = j * 4 + (hash(s, 2) - 0.5) * 2.6;
      if (land.read(x, z) < 1.6 || Math.hypot(x, z) < (z > 20 ? 59 : 50.5) || Math.abs(z) < 24 || noise(x * 0.09, z * 0.09, 1427) < 0.42 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      fir(shop, satin, x, lie(x, z), z, (4.4 + 2.6 * hash(s, 3)) * (z < 0 ? 0.62 : 1), s);
    }
    for (const [k, [x, z, r]] of ([[-73, -20, 2.6], [-78, -27, 1.6], [76, 6, 2.6], [80, 0, 1.5], [72, -34, 2.3], [46, -66, 2.6], [-40, -67, 2.8], [2, -70, 2.2], [9, -73, 1.4], [70, 48, 2.6]] as const).entries()) {
      if (shelf.read(x, z) > -r - 0.8) continue;
      sawnBoard(shop, satin, sawnRound(x, z, r, 0.34, 80 + k, 13), LEVEL.sea + 0.34, 0.55, WHITE, 0.14, MIDDLE);
      if (k === 0 || k === 7) seal(shop, satin, at(x, LEVEL.sea + 0.34, z, k ? 5 : 1.2), 2.6);
      if (k === 2 || k === 6 || k === 9) for (const q of [0, 1, 2]) shard(shop, satin, at(x + q * 1.2 - 1, LEVEL.sea + 0.3, z + 0.7 * (q % 2), 0.4 * q, 1, 1, 1, 0.1, 0.16 * (1 - q)), 1.7, 3.6 - q * 0.8, 1.1, 90 + q + k);
    }
    finishSet(shop, house);
    return undo;
  },
};
export default design;
