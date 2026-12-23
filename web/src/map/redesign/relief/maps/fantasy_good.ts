// The sky-land as the campaign's map would have it: its cream country, all white and gilt, on a deck sawn to the shape of a cloud that floats over a sea of
// boards in the colours of a dawn. Four wells are cut right through the deck, a rail round each, and there is sky at the bottom of them: a ship sails under
// one, trees and a temple stand up out of the others. Behind the court where the armies meet stands a rainbow sawn from one block, its feet in cotton clouds,
// and far off under its arch a castle on a cloud of its own.
// Layout (kept): the colliders come from map/tabs/fantasy_good.ts, the same list the Turned wood set dresses (wood/maps/fantasy_good.ts). Only the ground's
// height is this look's own (relief/land/fantasy_good.ts).
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { GROUND, floorBeingLaid } from "../../../../render/floor";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { by, pitched, ribbed, standing, tone } from "../joinery";
import { noise } from "../lay";
import { coping, courses, pennant, roundTower, stones } from "../masonry";
import { GRID, LEVEL, WELL, WELLS, inland, land, plaque } from "../land/fantasy_good";
import { BARK, ballTree, sawnBoard, sawnRound } from "../scenery";
import { GILT, balustrade, cloud, orb, shaft } from "../shafts";
import { eased, heap, prism } from "../storeys";
import { circle, cut, finishSet, fleet, landGrain, rolledEdge, seaAndTable } from "../table";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** Early morning: a low warm lamp before the court and to its left, a rosy room behind it */
const LOOK: RoomLook = { ...WORKSHOP_DAY, wallTop: rgb(0.6, 0.68, 0.95), wallLow: rgb(1, 0.88, 0.8), lamp: rgb(1, 0.91, 0.76), lampPower: 1.22, fill: rgb(0.95, 0.93, 1.1), fillPower: 0.62, sun: { up: 40, turn: 154 }, flowers: 1.7 };
const DECK = { stain: stain(0.93, 0.865, 0.735), cut: cut(0.06, 1.3, [0, 0], 80) };
/** The boards of the heap the deck lies on, from the sky up */
const BEDS = [stain(0.78, 0.68, 0.7), stain(0.86, 0.76, 0.7), stain(0.92, 0.83, 0.71), stain(0.95, 0.88, 0.76)];
const bed = (k: number): Color3 => tone(BEDS[k % 4], k, 0.12);
/** The sky it floats over, from under it out to the rim: blue, then lilac and rose, and a glow all round where the sun will come up */
const DAWN = [stain(0.55, 0.76, 0.9), stain(0.6, 0.73, 0.9), stain(0.74, 0.71, 0.88), stain(0.89, 0.74, 0.8), stain(0.96, 0.81, 0.72), stain(0.98, 0.89, 0.74)];

const WHITE = stain(0.99, 0.965, 0.905), ROSE = stain(0.93, 0.68, 0.68), GOLD = stain(0.95, 0.76, 0.34), MINT = stain(0.65, 0.79, 0.55), LEAF = stain(0.5, 0.67, 0.43), DUSK = stain(0.62, 0.62, 0.8);
const marble = stones(stain(0.93, 0.89, 0.83), stain(1, 0.98, 0.93));
/** What grows in this country is clipped to balls, white, rose, gilt and green */
const crown = (seed: number): Color3 => { const q = hash(seed, 71); return tone(q < 0.3 ? WHITE : q < 0.55 ? ROSE : q < 0.76 ? GOLD : q < 0.9 ? MINT : LEAF, seed, 0.12); };

/** How far across the printed sheet reaches, m: no farther than the deck, so its lines are fine */
const SHEET = 144;
/** The rainbow: where its middle stands, how far out its innermost and its outermost band reach, how deep it is; its bands from the outside in */
const BOW = { x: 2.5, z: 38.1, r0: 9.4, r1: 14.5, deep: 2.6 };
const BANDS = [stain(0.9, 0.63, 0.59), stain(0.95, 0.76, 0.56), stain(0.97, 0.89, 0.62), stain(0.68, 0.82, 0.63), stain(0.6, 0.78, 0.88), stain(0.74, 0.68, 0.86)];
/** The gates (map/tabs/fantasy_good.ts): the far one stands whole, the near one is no higher than a man, or it would hide the corner behind it */
const FAR = { x: -40, z: 30 }, NEAR = { x: 40, z: -30 };
/** Clouds of board adrift under the deck: x, z and how wide; and the one the castle stands on */
const DRIFT: Array<[number, number, number]> = [[-87, 26, 11], [-84, -34, 9], [88, 30, 10], [87, -24, 11.5], [-56, 74, 12], [58, 72, 11], [-34, -76, 11], [30, -74, 9.5], [-92, -2, 6], [94, 4, 6]], KEEP = { x: 4, z: 84, r: 15 };

// ---- clouds --------------------------------------------------------------------------------------------------------------------

/** A cloud's outline, a few rounds run together about a place, `r` m across the half and half as deep */
function cloudRound(x: number, z: number, r: number, seed: number, n = 84): Pt[] {
  const lobes = Array.from({ length: 8 }, (_, k): [number, number, number] => { const a = (k / 8) * Math.PI * 2 + hash(seed, 1), q = 0.42 + 0.2 * hash(seed + k, 2); return [Math.cos(a) * r * q * 1.15, Math.sin(a) * r * q * 0.62, r * (0.3 + 0.16 * hash(seed + k, 3))]; });
  return Array.from({ length: n }, (_, k): Pt => {
    const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let far = r * 0.3;
    for (const [u, v, q] of lobes) { const b = c * u + s * v, d = b * b - u * u - v * v + q * q; if (d > 0) far = Math.max(far, b + Math.sqrt(d)); }
    return [x + c * far, z + s * far];
  });
}
/** A cloud of three boards lying on the sky, as those on the panel are; how high its top is */
function cloudBoards(shop: ReliefShop, wood: Paint, x: number, z: number, r: number, seed: number): number {
  let top = LEVEL.sea;
  for (const [k, q] of [1, 0.74, 0.46].entries()) {
    top += 0.55 + 0.2 * hash(seed + k, 4);
    sawnBoard(shop, wood, cloudRound(x + (hash(seed, 5) - 0.5) * r * 0.2 * k, z + r * 0.05 * k, r * q, seed), top, 0.8, tone(between(stain(0.93, 0.86, 0.84), WHITE, k / 2), seed + k, 0.06), 0.14, stain(0.82, 0.7, 0.68));
  }
  return top;
}

// ---- what is built ----------------------------------------------------------------------------------------------------------------

/** A round temple, `r` m across the half: three steps, columns, a ring laid over them and a gilt dome */
function temple(shop: ReliefShop, white: Paint, satin: Paint, m: Matrix, r: number, h: number): void {
  for (let k = 0; k < 3; k++) { const q = r + 0.95 - k * 0.34; shop.put(white, turn(new Profile([[k * 0.3, q], [k * 0.3 + 0.24, q], [k * 0.3 + 0.3, q - 0.06]]), 40, 1), m, { tint: tone(WHITE, k + 3, 0.12) }); }
  const foot = 0.9, n = 8, post = turn(new Profile([[0, 0.44], [0.18, 0.44], [0.26, 0.32], [h - 0.6, 0.26], [h - 0.5, 0.29], [h - 0.28, 0.44], [h, 0.46]]), 16, 7);
  ribbed(post, 16, 0.16);
  for (let k = 0; k < n; k++) shop.put(satin, post, at(0, foot, r - 0.35).multiply(at(0, 0, 0, ((k + 0.5) / n) * Math.PI * 2)).multiply(m), { tint: WHITE });
  const top = foot + h;
  shop.put(white, turn(new Profile([[top, r + 0.12], [top + 0.42, r + 0.12]]), 40, 1), m, { tint: WHITE });
  shop.put(white, turn(new Profile([[top + 0.42, r + 0.2], [top + 0.5, r + 0.42], [top + 0.68, r + 0.42]]), 40, 1), m, { tint: GILT });
  const dome = turn(new Profile(Array.from({ length: 9 }, (_, k): Pt => { const a = (k / 8) * 88 * DEG; return [top + 0.68 + Math.sin(a) * r * 0.86, Math.cos(a) * r * 0.98]; })), 32, 8);
  shop.put(satin, ribbed(dome, 32, 0.22), m, { tint: GILT });
  shop.put(satin, turn(new Profile([[0, 0.34], [0.3, 0.3], [0.42, 0.12], [1.1, 0.1]]), 12, 3), at(0, top + 0.6 + r * 0.86, 0).multiply(m), { tint: WHITE });
  shop.put(satin, ballGeo(0.3, 14), at(0, top + 1.9 + r * 0.86, 0).multiply(m), { tint: GILT });
  // a gilt ball on a stand in the middle of it
  shop.put(satin, turn(new Profile([[0.9, 0.7], [1.1, 0.7], [1.2, 0.34], [2, 0.28], [2.1, 0.5], [2.25, 0.5]]), 16, 5), m, { tint: WHITE });
  shop.put(satin, ballGeo(0.62, 18), at(0, 2.8, 0).multiply(m), { tint: GILT });
}

/** A sun with its rays, sawn from board, its face toward one */
function sunburst(shop: ReliefShop, wood: Paint, m: Matrix, r: number): void {
  const n = 24;
  standing(shop, wood, Array.from({ length: n }, (_, k): Pt => { const a = (k / n) * Math.PI * 2, q = r * (k % 2 ? 0.62 : k % 4 ? 0.88 : 1); return [Math.sin(a) * q, Math.cos(a) * q]; }), 0.14, GILT, m, { scorch: 0.05 });
  standing(shop, wood, Array.from({ length: 24 }, (_, k): Pt => [Math.sin((k / 24) * Math.PI * 2) * r * 0.46, Math.cos((k / 24) * Math.PI * 2) * r * 0.46]), 0.12, tone(GOLD, 2, 0), by(m, 0, 0, 0.1), { scorch: 0.05 });
}

/** The far gate: three ways through a wall of white blocks, a gable with the sun in it over the middle one, two turrets under gilt cones at either end */
function farGate(shop: ReliefShop, wood: Paint, white: Paint, satin: Paint): void {
  const m = at(FAR.x, 0, FAR.z, Math.PI), d = 7, half = (r: number, v: number, n = 14): Pt[] => Array.from({ length: n + 1 }, (_, k): Pt => { const a = Math.PI * (1 - k / n); return [Math.cos(a) * r, v + Math.sin(a) * r]; });
  for (const s of [-1, 1]) {
    courses(shop, white, by(m, s * 4.2, 0, 0), 2, 5.7, d, 5 + s, undefined, marble);
    courses(shop, white, by(m, s * 9, 0, 0), 2, 4.4, d, 15 + s, undefined, marble);
    courses(shop, white, by(m, s * 11.25, 0, 0), 2.5, 8.6, 9, 25 + s, undefined, marble);
    // the side ways' arch, one block, from the middle pier to the end
    const side: Pt[] = [[5.2, 4.4], ...half(1.4, 4.4, 10).map(([u, v]): Pt => [u + 6.6, v]), [10, 4.4], [10, 7.4], [5.2, 7.4]];
    prism(shop, white, m, side.map(([u, v]): Pt => [u * s, v]), d - 0.5, tone(WHITE, 7 + s, 0.08));
    shop.put(wood, box(5.1, 0.32, d + 0.3), by(m, s * 7.6, 7.4, 0), { tint: GILT });
    for (const [u, v, w] of [[4.2, 5.55, 2.3], [9, 4.25, 2.3]] as const) shop.put(wood, box(w, 0.3, d + 0.34), by(m, s * u, v, 0), { tint: GILT });
    shop.put(wood, box(3, 0.4, 9.5), by(m, s * 11.25, 8.6, 0), { tint: GILT });
    for (const out of [-1, 1]) {
      const t = by(m, s * 11.25, 9, out * 3), top = roundTower(shop, white, t, 1.05, 2.5, 35 + s * 2 + out, { roof: 3.9, tint: GILT, rock: marble });
      if (out > 0) pennant(shop, wood, at(0, top, 0, 0.2).multiply(t), 1.9, 1.7, s < 0 ? ROSE : DUSK);
    }
    shop.put(satin, ballGeo(0.42, 16), by(m, s * 8.9, 8.12, d / 2 - 0.9), { tint: GILT });
    shop.put(satin, ballGeo(0.42, 16), by(m, s * 8.9, 8.12, 0.9 - d / 2), { tint: GILT });
  }
  prism(shop, white, m, [[-5.2, 5.85], ...half(3.2, 5.85), [5.2, 5.85], [5.2, 10.4], [-5.2, 10.4]], d - 0.3, tone(WHITE, 3, 0.06));
  // the middle way's own stones, front and back
  for (const f of [m, at(0, 0, 0, Math.PI).multiply(m)]) {
    for (let k = 0; k < 13; k++) { const a = ((k + 0.5) / 13) * Math.PI; shop.put(white, box(0.72, 0.95, 0.4), by(f, Math.cos(a) * 3.15, 5.85 + Math.sin(a) * 3.15, d / 2 - 0.1, 0, 0, Math.PI / 2 - a), { tint: k === 6 ? GILT : marble(k + 40) }); }
    prism(shop, white, by(f, 0, 10.8, d / 2 - 0.35), [[-5.1, 0], [5.1, 0], [0, 2.9]], 0.4, tone(WHITE, 9, 0.06));
    sunburst(shop, wood, by(f, 0, 11.95, d / 2 - 0.02), 1.02);
  }
  shop.put(wood, box(11.2, 0.42, d + 0.5), by(m, 0, 10.4, 0), { tint: GILT });
  pitched(shop, wood, at(0, 10.82, 0).multiply(m), 10.5, d - 0.4, 3, 0.4, GILT, 4, 5, tone(GILT, 1, 0).scale(0.8));
}

/** A hedge clipped square, its edges rubbed round, `w` by `d` m and `h` high, balls standing up out of it along its length */
function hedge(shop: ReliefShop, satin: Paint, m: Matrix, w: number, h: number, d: number, balls: number, r: number, colour: Color3, seed: number): void {
  shop.put(satin, eased(w, h, d, 0.16), m, { tint: tone(LEAF, seed, 0.12) });
  for (let k = 0; k < balls; k++) shop.put(satin, ballGeo(r * (0.92 + 0.16 * hash(seed + k, 38)), 22), by(m, ((k + 0.5) / balls - 0.5) * (w - 0.2), h + r * 0.62, 0, k), { tint: tone(colour, seed + k, 0.1) });
}

/** The near gate: its piers are walls a man could look over, a hedge along each, white and gilt balls at the ends */
function nearGate(shop: ReliefShop, white: Paint, satin: Paint): void {
  const m = at(NEAR.x, 0, NEAR.z, Math.PI);
  for (const s of [-1, 1]) for (const [u, w, d] of [[4.2, 2, 7], [9, 2, 7], [11.25, 2.5, 9]] as const) {
    const end = u > 10, h = end ? 1.15 : 0.8, f = at(0, 0, 0, 90 * DEG).multiply(by(m, s * u, 0, 0)), seed = 60 + s * 3 + u;
    courses(shop, white, f, d - 0.1, h, w - 0.1, seed, undefined, marble);
    coping(shop, white, f, d - 0.1, h, w - 0.1, seed, marble);
    hedge(shop, satin, at(0, h + 0.1, 0).multiply(f), end ? d - 3.6 : d - 1.5, 0.42, w - 1, end ? 3 : 4, 0.42, u === 9 ? ROSE : WHITE, Math.round(seed));
    if (end) for (const e of [-1, 1]) {
      shop.put(white, eased(1.15, 0.5, 1.15), by(f, e * 3.75, h + 0.18, 0), { tint: WHITE });
      shop.put(satin, ballGeo(0.56, 22), by(f, e * 3.75, h + 1.18, 0), { tint: GILT });
    }
  }
}

/** A trough of white blocks with a hedge in it: balls standing out of the ones before the court, tall narrow trees out of those behind it */
function trough(shop: ReliefShop, white: Paint, satin: Paint, x: number, z: number, w: number, d: number, tall: boolean, seed: number): void {
  const m = at(x, 0, z, Math.PI), colour = [ROSE, GOLD, WHITE][Math.floor(hash(seed, 44) * 3)];
  courses(shop, white, m, w, 0.62, d, seed, undefined, marble);
  coping(shop, white, m, w, 0.62, d - 0.1, seed, marble);
  hedge(shop, satin, at(0, 0.72, 0).multiply(m), w - 0.9, 0.5, d - 1.3, tall ? 0 : 4, 0.56, colour, seed);
  if (tall) for (let k = 0; k < 3; k++) { const s = seed * 11 + k; spire(shop, satin, x + ((k + 0.5) / 3 - 0.5) * (w - 1.4), 1, z + 0.2, 5 + 1.8 * hash(s, 1), tone(colour, s, 0.1), s); }
}

// ---- what grows -------------------------------------------------------------------------------------------------------------------

/** A tree clipped tall and narrow, `h` m high */
function spire(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, colour: Color3, seed: number): void {
  shop.put(satin, turn(new Profile([[-0.15, 0.17], [h * 0.2, 0.13]]), 9, 1), at(x, y, z), { tint: BARK });
  shop.put(satin, turn(new Profile([[0, 0], [h * 0.05, h * 0.09], [h * 0.28, h * 0.145], [h * 0.6, h * 0.105], [h * 0.88, 0]]), 18, 3), at(x, y + h * 0.12, z, hash(seed, 1) * 6, 1, 1, 1, (hash(seed, 2) - 0.5) * 0.04), { tint: colour });
}

/** The great tree: a trunk as thick as a house that comes up out of the clouds, and crowns like balls let go */
function greatTree(shop: ReliefShop, wood: Paint, satin: Paint, x: number, y: number, z: number): void {
  const V = (a: number, b: number, c: number) => new Vector3(x + a, b, z + c), head = V(0.4, 1.6, 0.2);
  shop.put(wood, tube([V(0, y - 0.5, 0), V(-0.3, y + 2, 0.1), V(0.3, y + 4.6, 0), head], (t) => 1.7 - 0.75 * t + 0.9 * (1 - t) ** 6, 12), undefined, { tint: stain(0.6, 0.42, 0.28) });
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; shop.put(wood, tube([V(Math.cos(a) * 0.9, y + 1, Math.sin(a) * 0.9), V(Math.cos(a) * 2.3, y + 0.1, Math.sin(a) * 2.3), V(Math.cos(a) * 3.6, y - 0.5, Math.sin(a) * 3.6)], (t) => 0.62 - 0.4 * t, 7), undefined, { tint: stain(0.56, 0.39, 0.26) }); }
  const CROWNS: Array<[number, number, number, number, Color3]> = [[0.6, 6.9, 0.6, 3.1, ROSE], [-3.9, 4.5, 0.6, 2.4, WHITE], [4.4, 4.7, 1.2, 2.5, GOLD], [0.8, 3.7, -4.2, 2.1, tone(ROSE, 4, 0.1)], [-1.8, 4.6, 4.3, 2.2, MINT], [-3.2, 2.6, -3, 1.5, GOLD], [4.2, 2.6, -2.5, 1.55, WHITE]];
  for (const [a, up, c, r, colour] of CROWNS) {
    const elbow = V(a * 0.45, Math.max(1.4, up - r * 1.2), c * 0.45);
    shop.put(wood, tube([V(0.2, 0.2, 0.1), elbow, V(a, up - r * 0.3, c)], (t) => 0.62 - 0.36 * t, 8), undefined, { tint: stain(0.6, 0.42, 0.28) });
    shop.put(satin, orb(40), at(x + a, up, z + c, a, r), { tint: colour });
  }
}

// ---- the rainbow --------------------------------------------------------------------------------------------------------------------

/** Six arches one within another, each with its edges eased, no two quite flush */
function rainbow(shop: ReliefShop, wood: Paint, foot: number): void {
  const n = 48, wide = (BOW.r1 - BOW.r0) / BANDS.length, c = 0.12;
  BANDS.forEach((tint, k) => {
    const b = BOW.r1 - k * wide - 0.03, a = b - wide + 0.06, d = BOW.deep / 2 - (k % 2) * 0.09 - 0.05 * hash(k, 61);
    const section: Pt[] = [[a, -d + c], [a + c, -d], [b - c, -d], [b, -d + c], [b, d - c], [b - c, d], [a + c, d], [a, d - c]], g: Geo = { p: [], i: [] };
    // (each side has corners of its own, so its edges stay sharp; the legs go straight down into the clouds)
    section.forEach((p, j) => {
      const q = section[(j + 1) % section.length], from = g.p.length / 3, rows = n + 3;
      for (let i = 0; i < rows; i++) { const t = Math.min(n, Math.max(0, i - 1)), w = (t / n) * Math.PI, drop = i === 0 || i === rows - 1 ? foot : 0; for (const [r, z] of [p, q]) g.p.push(BOW.x - Math.cos(w) * r, Math.sin(w) * r + drop, BOW.z + z); }
      for (let i = 0; i + 1 < rows; i++) { const e = from + i * 2; g.i.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); }
    });
    const mid = (a + b) / 2;
    shop.put(wood, facing(g, (x, y, z) => { const u = x - BOW.x, v = Math.max(0, y), l = Math.hypot(u, v) || 1, r = l - mid; return Math.abs(z - BOW.z) > d - c * 0.6 ? [(u / l) * r * 0.2, (v / l) * r * 0.2, z - BOW.z] : [(u / l) * r, (v / l) * r, (z - BOW.z) * 0.1]; }), undefined, { tint });
  });
}

// ---- the deck's inlay ----------------------------------------------------------------------------------------------------------------

/** What a sheet is drawn with: an outline, grain over what is traced, and gilt let into it with a dark line either side */
function pen({ ctx }: Sheet, tile: HTMLCanvasElement) {
  const trace = (l: Pt[], shut = true): void => { l.forEach((p, k) => ctx[k ? "lineTo" : "moveTo"](...p)); if (shut) ctx.closePath(); };
  const grained = (paths: () => void, run: number, wide: number, high: number, much: number, from: Pt): void => {
    const print = ctx.createPattern(tile, "repeat")!;
    print.setTransform(new DOMMatrix().translateSelf(...from).rotateSelf((run * 180) / Math.PI).scaleSelf(wide / tile.width, high / tile.height));
    ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = much; ctx.fillStyle = print; ctx.beginPath(); paths(); ctx.fill(); ctx.restore();
  };
  const gilt = (path: () => void, w: number): void => { for (const [q, c] of [[w + 0.17, "rgba(112,76,36,0.6)"], [w, "rgb(247,210,118)"]] as const) { ctx.lineWidth = q; ctx.strokeStyle = c; ctx.beginPath(); path(); ctx.stroke(); } };
  return { ctx, trace, grained, gilt };
}

/** Chevrons over the whole of it, long boards down the two avenues, gilt lines let in along them, round the wells and along the coast */
function inlay(sheet: Sheet, tile: HTMLCanvasElement, coast: Pt[][], lines: Array<[Pt[][], number]>): void {
  const { ctx, trace, grained, gilt } = pen(sheet, tile), W = 6, P = 2.1, lean = W * 0.62;
  for (const s of [0, 1]) {
    const board = (i: number, j: number): Pt[] => { const x = i * W, z = j * P, up = s ? -lean : lean; return [[x, z], [x + W, z + up], [x + W, z + up + P], [x, z + P]]; }, all: Array<[Pt[], number]> = [];
    for (let i = -12 + s; i < 12; i += 2) for (let j = -27; j < 27; j++) all.push([board(i, j), hash(i * 60 + j, 51)]);
    ctx.save(); ctx.globalCompositeOperation = "multiply";
    for (const [l, q] of all) { ctx.fillStyle = `rgba(${s ? "214,196,172" : "232,216,194"},${0.12 + 0.24 * q})`; ctx.beginPath(); trace(l); ctx.fill(); }
    ctx.restore();
    grained(() => all.forEach(([l]) => trace(l)), Math.atan2(s ? -lean : lean, W), 34, 9, 0.24, [s * 17, s * 9]);
    ctx.strokeStyle = "rgba(120,90,62,0.4)"; ctx.lineWidth = 0.085; ctx.beginPath(); all.forEach(([l]) => trace(l)); ctx.stroke();
  }
  // the avenues: boards the length of them, their ends met at random
  for (const across of [true, false]) {
    const far = across ? 72 : 52, half = 3.6, n = 6, w = (half * 2) / n, at2 = (u: number, v: number): Pt => (across ? [u, v] : [v, u]), whole = (): void => trace([at2(-far, -half), at2(far, -half), at2(far, half), at2(-far, half)]);
    ctx.fillStyle = "rgb(236,231,222)"; ctx.beginPath(); whole(); ctx.fill();
    grained(whole, across ? 0 : Math.PI / 2, 60, 22, 0.32, [5, 3]);
    ctx.strokeStyle = "rgba(104,76,50,0.4)"; ctx.lineWidth = 0.08; ctx.beginPath();
    for (let k = 0; k < n; k++) { const v = -half + k * w; ctx.moveTo(...at2(-far, v)); ctx.lineTo(...at2(far, v)); for (let u = -far + hash(k, 52) * 6; u < far; u += 6 + 3 * hash(k * 30 + Math.round(u), 53)) { ctx.moveTo(...at2(u, v)); ctx.lineTo(...at2(u, v + w)); } }
    ctx.stroke();
  }
  // gilt let into it
  gilt(() => { for (const s of [-1, 1]) for (const e of [-1, 1]) { trace([[s * 72, e * 3.6], [s * 3.6, e * 3.6], [s * 3.6, e * 52]], false); } }, 0.3);
  for (const [loops, w] of lines) gilt(() => loops.forEach((l) => trace(l)), w);
  sheet.burn(coast, 0.3);
}

/** How far the sun reaches with the ring about it, m */
const SUN = 6.9;
/** The sun the armies meet on, asleep, on a sheet of its own: on the deck's, at seven centimetres a pixel, its rays had the teeth of a saw from close by. Each ray is of two pieces, one in the light and one out of it, their grain running out along them */
function sun(sheet: Sheet, tile: HTMLCanvasElement): void {
  const { ctx, trace, grained, gilt } = pen(sheet, tile), round = (r: number): void => { ctx.moveTo(r, 0); ctx.arc(0, 0, r, 0, Math.PI * 2); }, disc = (r: number, c: string): void => { ctx.fillStyle = c; ctx.beginPath(); round(r); ctx.fill(); };
  disc(6.6, "rgb(204,190,214)"); gilt(() => round(6.6), 0.42); disc(5.7, "rgb(246,241,232)"); grained(() => round(5.7), 0.06, 20, 9, 0.2, [3, 2]); gilt(() => round(5.7), 0.12);
  for (const [ways, long, turn0] of [[8, 4.3, 22.5], [8, 5.5, 0]] as const) for (let k = 0; k < ways; k++) for (const s of [-1, 1]) {
    const a = (turn0 + k * 45) * DEG, b = a + s * 0.27, ray = (): void => trace([[0, 0], [Math.sin(a) * long, Math.cos(a) * long], [Math.sin(b) * 2.1, Math.cos(b) * 2.1]]);
    ctx.fillStyle = s > 0 ? "rgb(248,202,106)" : "rgb(212,152,68)"; ctx.beginPath(); ray(); ctx.fill();
    grained(ray, Math.PI / 2 - a, 14, 4, 0.34, [k * 1.7, k * 0.9 + s]);
    ctx.strokeStyle = "rgba(92,56,22,0.7)"; ctx.lineWidth = 0.055; ctx.beginPath(); ray(); ctx.stroke();
  }
  disc(1.95, "rgb(250,208,118)"); grained(() => round(1.95), 0.3, 12, 5, 0.3, [2, 1]); gilt(() => round(1.95), 0.12);
  ctx.strokeStyle = "rgba(96,56,20,0.85)"; ctx.lineWidth = 0.12; ctx.beginPath();
  for (const s of [-1, 1]) { ctx.moveTo(s * 0.95, 0.34); ctx.quadraticCurveTo(s * 0.62, 0.02, s * 0.3, 0.34); }
  ctx.moveTo(0, 0.2); ctx.lineTo(-0.14, -0.34); ctx.lineTo(0.06, -0.36); ctx.moveTo(-0.62, -0.72); ctx.quadraticCurveTo(0, -1.2, 0.62, -0.72); ctx.stroke();
}

// ---- the set -----------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "fgrel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    const wood = shop.stained("stain", 0.4, 0.5), satin = shop.stained("satin", 0.14, 0.5, 0.45), white = shop.stained("ivory", 0.1, 0.55, 0.6);
    /** clouds that have some height to them are cotton wool */
    const cotton = shop.paint("cotton", rgb(0.97, 0.93, 0.93), { rough: 1, texture: house.felt, tile: 2, glow: 0.3 });
    cotton.floor.kind = GROUND.none;
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the deck: veneers under one printed sheet, on boards that draw in under it, and the wells through them all
    const holes = WELLS.map(([x, z]) => plaque(x, z, WELL.hx - WELL.rim, WELL.hz - WELL.rim, WELL.bite)), frames = WELLS.map(([x, z]) => plaque(x, z, WELL.hx + 1.25, WELL.hz + 1.25, WELL.bite + 0.9));
    const sheet = new Sheet(scene, "fgrel_landSheet", SHEET, 2048), middle = new Sheet(scene, "fgrel_sunSheet", SUN * 2, 1024), tile = landGrain();
    sun(middle, tile);
    inlay(sheet, tile, lie.coast, [[lie.shore.over(1.7), 0.34], [lie.shore.over(2.5), 0.1], [frames, 0.3], [lie.turf.over(-0.95), 0.12]]);
    const polish = { rings: 0.3, rough: 0.6, shine: 0.45, pick: true }, ground = shop.sheeted("ground", sheet.done(), SHEET, polish), tint = under(DECK.stain);
    shop.veneer(shop.sheeted("sun", middle.done(), middle.span, polish), circle(SUN - 0.05), 0.012, DECK.cut, tint);
    shop.drape(ground, lie.deck.surface(0, () => 0), DECK.cut, tint);
    for (const l of lie.coast) shop.edge(ground, l, 0.008, 0.42, DECK.cut, tint);
    for (const [k, [inside, top, foot]] of ([[0, 0, -1.5], [3.2, -1.5, -3.2], [7.5, -3.2, LEVEL.sea - 0.2]] as const).entries()) heap(shop, wood, inside ? lie.shore.over(inside) : lie.coast, top, foot, { colour: (j) => bed(j + 2 - k), bed: 0.72, seed: 3 + k });
    holes.forEach((l, k) => shaft(shop, wood, l, 0, LEVEL.sea - 0.2, { colour: (j) => bed(j + k), bed: 0.72, foot: 0.66, rail: GILT, seed: 11 + k }));
    WELLS.forEach(([x, z]) => {
      const r = WELL.rim - 0.42, line = plaque(x, z, WELL.hx - r, WELL.hz - r, WELL.bite - 0.42), n = line.length / 4;
      balustrade(shop, wood, satin, line, 0, line.filter((_p, j) => j % n === 0 || j % n === n - 1), { pale: WHITE, rail: GILT, ball: GILT });
    });

    // ---- the gardens
    const hills = (x: number, z: number) => lie.hills.read(x, z), lawn = shop.paint("lawn", rgb(0.55, 0.74, 0.38), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 }), top: Geo = lie.turf.surface(0.3, hills);
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, (top.p[q] - LEVEL.turf) / 1.8)); top.c.push(0.9 + 0.26 * t, 0.94 + 0.14 * t, 1 - 0.1 * t, 1); }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, -0.1, GILT);

    // ---- the sky under it all, what drifts and sails there, and the sky behind
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[1, 0.9, 0.76], [1, 0.82, 0.72], [0.92, 0.78, 0.84], [0.76, 0.75, 0.9], [0.6, 0.72, 0.9]], cloud: [1, 0.97, 0.94], clouds: 11,
      hills: [{ up: 4.5, rough: 6, colour: [0.86, 0.74, 0.84] }, { up: 2.6, rough: 5, colour: [0.96, 0.82, 0.78] }, { up: 0.4, rough: 4.4, colour: [0.99, 0.92, 0.84] }],
    }, DAWN);
    fleet(shop, wood, satin, LEVEL.sea, [[16.4, -18.6, 0.1, 10, 3.2, stain(0.99, 0.93, 0.8)], [-82, -10, 0.2, 8.5, 0.5, stain(0.99, 0.96, 0.9)], [84, -46, 0.2, 9, 2.6, ROSE], [82, 12, 0.2, 7, 1.7, GOLD]]);
    DRIFT.forEach(([x, z, r], k) => {
      const y = cloudBoards(shop, wood, x, z, r, 20 + k * 9);
      if (r < 7) return;
      // on some of them a tower the level map would know, on others a few trees
      if (k % 3 === 0) { const m = at(x, y - 0.1, z, k), h = roundTower(shop, white, m, 1.35, 5, 80 + k, { roof: 3.8, tint: GILT, rock: marble }); pennant(shop, wood, at(x, y - 0.1 + h, z, Math.PI + 0.3), 1.6, 1.5, ROSE); }
      for (let j = 0; j < 3; j++) { const a = hash(k, 8) * 6 + j * 2.1, q = r * 0.24; ballTree(shop, satin, x + Math.cos(a) * q * 1.4, y - (k % 3 ? 0.05 : 0.7), z + Math.sin(a) * q, 0.9 + 0.5 * hash(k * 5 + j, 9), 0.4, crown(k * 5 + j + 300), k * 5 + j); }
    });
    // (a castle, far off under the rainbow's arch)
    const crag = cloudBoards(shop, wood, KEEP.x, KEEP.z, KEEP.r, 7) - 0.2;
    for (const [u, z, r, h, roof] of [[0, 1, 2.2, 10, 6], [-3.9, 0, 1.5, 7, 4.6], [3.9, 0, 1.5, 8.4, 4.8], [-7, -1, 1.2, 4.6, 3.6], [7, -1, 1.2, 4.6, 3.6]]) {
      const top = roundTower(shop, white, at(KEEP.x + u, crag, KEEP.z + z), r, h, 90 + u, { roof, tint: GILT, rock: marble });
      pennant(shop, wood, at(KEEP.x + u, crag + top, KEEP.z + z, Math.PI + 0.2), 1.6, 1.5, u ? DUSK : ROSE);
    }
    courses(shop, white, at(KEEP.x, crag, KEEP.z - 0.8, Math.PI), 13, 4, 1.6, 95, undefined, marble);
    coping(shop, wood, at(KEEP.x, crag, KEEP.z - 0.8, Math.PI), 13, 4, 1.6, 96, () => GILT);

    // ---- cotton: heaped under the deck all round, drifting into the wells, about the rainbow's feet
    let n = 0;
    for (const l of lie.shore.over(-0.6)) {
      let left = 0;
      l.forEach((a, k) => {
        const b = l[(k + 1) % l.length], u = b[0] - a[0], v = b[1] - a[1], long = Math.hypot(u, v);
        for (; left < long; left += 6 + 2.6 * hash(n, 12)) { const r = 2.5 + 1.5 * hash(n, 14), out = 0.3 + 2 * hash(n, 13); cloud(shop, cotton, a[0] + (u * left + v * out) / long, LEVEL.sea - 0.05, a[1] + (v * left - u * out) / long, r, Math.atan2(-v, u) + 0.5 * (hash(n, 15) - 0.5), n++); }
        left -= long;
      });
    }
    // (in each well they lie along its sides, and leave the sky open in the middle)
    WELLS.forEach(([x, z], w) => { for (const [k, [u, v, r, way]] of ([[-0.25, 1, 2.2, 0], [0.72, 0.86, 1.6, 0.5], [1, 0.1, 1.9, 1.57], [0.8, -0.8, 2.1, 2.4], [-0.1, -1, 1.7, 0], [-0.86, -0.62, 2, 0.9], [-1, 0.42, 1.6, 1.57]] as const).entries()) { const s = 400 + w * 20 + k, t = w % 2 ? -1 : 1; cloud(shop, cotton, x + t * u * (WELL.hx - 1.5 - r), LEVEL.sea - 0.05, z + v * (WELL.hz - 1.5 - r), r * (0.85 + 0.3 * hash(s, 14)), t * way, s); } });
    for (const [x, r] of [[-10.2, 1.6], [-6.6, 1.9], [-2.7, 1.35], [0.9, 1.1], [13.4, 1.7], [17, 1.45]] as const) cloud(shop, cotton, x, -0.02, BOW.z - 0.45, r, 0.12 * (hash(Math.round(x), 11) - 0.5), 500 + Math.round(x));
    for (let k = 0; k < 6; k++) cloud(shop, cotton, KEEP.x + (k - 2.5) * 4.2, crag - 0.3, KEEP.z - 3 - 1.6 * hash(k, 16), 1.5 + 0.8 * hash(k, 17), 0, 600 + k);

    // ---- what comes up out of the wells
    const [grove, , great, isle] = WELLS;
    greatTree(shop, wood, satin, great[0], LEVEL.sea, great[1]);
    for (let k = 0; k < 6; k++) sawnBoard(shop, wood, sawnRound(isle[0], isle[1] + 0.4, 6.3 - 0.32 * k + 0.5 * hash(k, 18), 0.12, 30 + k), LEVEL.sea + (k + 1) * 0.9, 1, bed(k + 1), 0.1, bed(k + 1).scale(0.86));
    temple(shop, white, satin, at(isle[0], LEVEL.sea + 5.38, isle[1] + 0.4, 0), 3.7, 3.6);
    sawnBoard(shop, wood, sawnRound(grove[0], grove[1], 6.6, 0.16, 41), LEVEL.sea + 1.1, 1.4, bed(3), 0.12);
    sawnBoard(shop, wood, sawnRound(grove[0], grove[1], 5.7, 0.16, 41), LEVEL.sea + 1.5, 0.4, MINT, 0.12, GILT);
    for (const [k, [u, v, r]] of ([[0, 0.4, 1.7], [-3.3, 2.2, 1.35], [3.2, 2.4, 1.3], [-2.6, -2.8, 1.25], [2.5, -2.9, 1.5], [0.3, 4.3, 1.1], [-4.6, -0.5, 1]] as const).entries()) ballTree(shop, satin, grove[0] + u, LEVEL.sea + 1.4, grove[1] + v, r, 1.2 + 0.7 * hash(k, 19), [ROSE, WHITE, GOLD, MINT, WHITE, GOLD, ROSE][k], 60 + k);

    // ---- a thing on every collider
    farGate(shop, wood, white, satin);
    nearGate(shop, white, satin);
    rainbow(shop, wood, 0);
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (o.type !== "box" || Math.abs(z) < 35 || Math.abs(z) > 60 || o.halfX < 2) return;
      // (the rainbow's clouds lie on the two behind the court's middle)
      if (z > 0 && Math.abs(x + 4) < 6) return;
      trough(shop, white, satin, x, z, o.halfX * 2 - 0.8, o.halfZ * 2 - 0.6, z > 0, k);
    });
    // the back edge runs in aslant by the rainbow's right foot, a rail along it (map/tabs/fantasy_good.ts, the rear jog)
    const jog: Pt[] = [[13.2, 34.75], [27.5, 40.1]];
    balustrade(shop, wood, satin, [...jog, jog[1], jog[0]], 0, jog, { pale: WHITE, rail: GILT, ball: GILT });
    for (const [k, x] of [20.6, 22.6, 24.6, 26.6].entries()) spire(shop, satin, x, 0, 39.3 + 0.3 * hash(k, 20), 4.2 + 1.6 * hash(k, 21), crown(k + 700), k);

    // ---- and on round the rim, where no one walks
    for (let j = -20; j <= 20; j++) for (let i = -21; i <= 21; i++) {
      const s = 5000 + j * 50 + i, x = i * 3.6 + (hash(s, 1) - 0.5) * 2.2, z = j * 3.6 + (hash(s, 2) - 0.5) * 2.2, a = hash(s, 41), low = z < -30;
      if ((Math.abs(x) < 60.8 && z > -42 && z < 42.4) || lie.shore.read(x, z) < 1.9 || noise(x * 0.11, z * 0.11, 1521) < 0.28 || (z > 36 && Math.abs(x - 3) < 13)) continue;
      if (!low && hash(s, 42) < 0.3) spire(shop, satin, x, height(x, z), z, 4.6 + 2.4 * a, crown(s), s);
      else ballTree(shop, satin, x, height(x, z), z, (low ? 0.7 : 1.15) + a * (low ? 0.4 : 0.8), 0.3 + 0.5 * hash(s, 43), crown(s), s);
    }
    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/fantasy_good";
