// The snow farm as the campaign's map would have it: two boards of snow parted by a frozen river, on a board of ice in a cold sea. On them the farm in
// winter: cabins of logs with their windows lit, the mill and its wheel, a humped bridge, firs and rocks iced over, a tree with baubles on it, haystacks,
// sledges of logs, a snowman; and out on the ice, where no one walks, an igloo and its penguins.
// Layout (kept): the colliders come from map/tabs/farmer_snow.ts, the same list the Turned wood set dresses (wood/maps/farmer_snow.ts); men may be set down
// where they always could, in the field's oval. Only the ground's height is this look's own (relief/land/farmer_snow.ts).
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { floorBeingLaid } from "../../../../render/floor";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, cap, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { BRIDGE, GRID, LEVEL, RIVER, deckAt, inland, land, riverAt } from "../land/farmer_snow";
import { BROWN, CREAM, HONEY, by, door, pane, pitched, planks, standing, strata, strut, tone } from "../joinery";
import { along, noise } from "../lay";
import { BARK, BURNT, peak, sawnBoard, sawnRound } from "../scenery";
import { GRAIN, SIDE, SPAN, cut, finishSet, fleet, footing, landGrain, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** A low winter sun from where the lamp stands on Tribal Hills, and a bluer room */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.92, 0.8), lampPower: 1.2, fill: rgb(0.82, 0.92, 1.14), fillPower: 0.66, sun: { up: 31, turn: 90 }, flowers: 0 };
const ICE = { stain: stain(0.77, 0.93, 0.98), cut: cut(0.5, 1.6, [0, 0], 110) };
/** The sea off a cold coast */
const COLD = [stain(0.6, 0.85, 0.9), stain(0.41, 0.73, 0.83), stain(0.27, 0.6, 0.75), stain(0.17, 0.48, 0.67), stain(0.11, 0.37, 0.56), stain(0.075, 0.28, 0.46)];
const RAIL = stain(0.8, 0.6, 0.4);

const WHITE = stain(0.97, 0.98, 1), SHADE = stain(0.84, 0.9, 0.97), GREY = stain(0.5, 0.52, 0.57), PALE = stain(0.7, 0.71, 0.74), PINE = stain(0.13, 0.4, 0.3), PINE_PALE = stain(0.24, 0.53, 0.4), TEAL = stain(0.36, 0.6, 0.6), STRAW = stain(0.94, 0.77, 0.36), GOLD = stain(0.98, 0.76, 0.26), PLUM = stain(0.72, 0.4, 0.62);

// ---- snow on things ------------------------------------------------------------------------------------------------------------

/** How far down snow has slid at a bearing round a thing, between -1 and 1 */
const ragged = (seed: number) => (a: number): number => Math.sin(a * 3 + hash(seed, 71) * 6) * 0.5 + Math.sin(a * 5 + hash(seed, 72) * 6) * 0.35 + Math.sin(a * 8 + hash(seed, 73) * 6) * 0.15;

/** Snow over a turned thing from a wandering edge `lo` up to `hi`, or over its crown where `hi` is not given, `off` m thick */
function icing(f: Profile, lo: (a: number) => number, off: number, seg: number, n: number, hi?: number): Geo {
  const rows: Vector3[][] = [], end = hi ?? f.hi, at1 = (a: number, y: number, r: number) => new Vector3(Math.sin(a) * r, y, Math.cos(a) * r), turned = (of: (a: number) => Vector3) => rows.push(Array.from({ length: seg }, (_, k) => of((k / seg) * Math.PI * 2)));
  turned((a) => at1(a, lo(a) - off * 0.3, f.r(lo(a)) - off * 0.5));
  // (rows crowd toward a crown, which closes round)
  for (let s = 0; s < n; s++) { const t = hi === undefined ? Math.sin(((s / n) * Math.PI) / 2) : s / n; turned((a) => { const y = lo(a) + (end - lo(a)) * t; return at1(a, y + off * t, f.r(y) + off); }); }
  if (hi === undefined) turned(() => new Vector3(0, end + off, 0)); else turned((a) => at1(a, end, f.r(end) - off * 0.5));
  return facing(grid(rows, true), (x, _y, z) => [x, 0.4, z]);
}

/** A fir of three tiers with the snow lying on each; `dressed` with baubles and a star */
function snowFir(shop: ReliefShop, satin: Paint, lit: Paint, x: number, y: number, z: number, h: number, seed: number, dressed = false): void {
  const r = h * 0.29, stem = h * 0.13, tall = h - stem, green = between(PINE, PINE_PALE, hash(seed, 3)), m = at(x, y + stem, z, hash(seed, 1) * 6, 1, 1, 1, (hash(seed, 2) - 0.5) * 0.06);
  shop.put(satin, turn(new Profile([[-0.15, r * 0.17], [stem * 1.6, r * 0.15]]), 9, 1), at(x, y, z), { tint: BARK });
  ([[0, 1, 0.48], [0.31, 0.77, 0.41], [0.6, 0.53, 0.4]] as const).forEach(([from, wide, long], k) => {
    const w = r * wide, t = tall * long, f = new Profile([[0, w * 0.35], [t * 0.04, w * 0.98], [t * 0.11, w * 0.95], [t * 0.55, w * 0.46], [t, 0]]), slid = ragged(seed + k * 7), up = at(0, tall * from, 0).multiply(m);
    shop.put(satin, turn(f, 16, 1), up, { tint: green });
    shop.put(satin, icing(f, (a) => t * (0.2 + 0.075 * slid(a)), 0.05 + h * 0.006, 18, k < 2 ? 3 : 4, k < 2 ? t * 0.76 : undefined), up, { tint: WHITE });
    if (dressed) for (let j = 0; j < 7 - k; j++) { const a = (j / (7 - k)) * Math.PI * 2 + k, q = f.r(t * 0.1) + 0.06; shop.put(satin, ballGeo(0.2, 9), at(Math.cos(a) * q, t * 0.08, Math.sin(a) * q).multiply(up), { tint: [GOLD, PLUM, CREAM][(j + k) % 3] }); }
  });
  if (!dressed) return;
  const star = Array.from({ length: 10 }, (_, j): Pt => { const a = (j / 10) * Math.PI * 2 + Math.PI / 2, q = j % 2 ? 0.3 : 0.72; return [Math.cos(a) * q, Math.sin(a) * q]; });
  standing(shop, lit, star, 0.18, stain(1, 1, 1), at(x, y + h + 0.45, z + 0.09, Math.PI), { back: true, side: GOLD, lip: GOLD });
}

/** A ball on a peg with snow on its crown */
function snowBall(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, stem: number, seed: number): void {
  const f = new Profile([[-1, 0], [0, 1], [1, 0]]), slid = ragged(seed), m = at(x, y + stem + r * 0.93, z, hash(seed, 2) * 6, r, r * 0.95, r);
  shop.put(satin, turn(new Profile([[-0.15, r * 0.2], [stem + r * 0.4, r * 0.15]]), 9, 1), at(x, y, z), { tint: BARK });
  shop.put(satin, ballGeo(1, 24), m, { tint: between(PINE_PALE, stain(0.42, 0.64, 0.4), hash(seed, 3)) });
  shop.put(satin, icing(f, (a) => 0.2 + 0.17 * slid(a), 0.05, 24, 5), m, { tint: WHITE });
}

/** A rock of beds, `r` m across the half and `h` high, a cushion of snow lying on the topmost and hanging over its edge here and there */
function snowRock(shop: ReliefShop, wood: Paint, wool: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  const n = 28, rows = 6, bare = h * 0.58, slid = ragged(seed), round = sawnRound(0, 0, r, 0.24, seed, n), m = at(x, y, z, hash(seed, 2) * 6, 1, 1, 1, 0.08), g: Geo = { p: [], i: [] };
  strata(shop, wood, m, bare, 0.4, seed, (t, k) => { const q = along([[0, 1], [0.55, 0.99], [1, 0.9]], t) * (0.95 + 0.07 * hash(seed + k, 4)), dx = (hash(seed + k, 6) - 0.5) * r * 0.1, dz = (hash(seed + k, 7) - 0.5) * r * 0.1; return [round.map(([a, b]): Pt => [a * q + dx, b * q + dz])]; }, (_t, k) => between(GREY, PALE, hash(seed + k, 3)));
  for (let j = 0; j <= rows; j++) for (let k = 0; k < n; k++) {
    const slide = slid((k / n) * Math.PI * 2), a = (Math.max(0, j - 1) / (rows - 1)) * 90 * DEG, q = j ? (0.985 + 0.02 * slide) * Math.cos(a) ** 0.62 : 0.93, up = j ? 0.06 - 0.1 * slide * Math.cos(a) + Math.sin(a) * (h - bare) : -0.28 - 0.16 * slide;
    g.p.push(round[k][0] * q, bare + up, round[k][1] * q);
    if (j < rows) { const b = j * n + k, c = j * n + ((k + 1) % n); g.i.push(b, b + n, c, c, b + n, c + n); }
  }
  shop.put(wool, facing(g, (a, _b, c) => [a, h, c]), m);
}

/** Snow lying along the top of a log, a rail or a wall, from one place to another */
function ridge(shop: ReliefShop, satin: Paint, m: Matrix, a: [number, number, number], b: [number, number, number], wide: number): void {
  const n = 6, p = Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return new Vector3(-(a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); });
  shop.put(satin, tube(p, (t) => wide * (0.72 + 0.28 * Math.sin(t * Math.PI)), 8), m, { tint: WHITE });
}

/** Thick snow on the two slopes of a roof as `pitched` lays it, its lower edge hanging uneven over the eaves */
function snowRoof(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, w: number, d: number, rise: number, over: number, seed: number): void {
  const slope = Math.atan2(rise, w / 2), long = (w / 2 + over) / Math.cos(slope), half = d / 2 + over + 0.06, n = 16;
  for (const s of [-1, 1]) {
    const foot = Array.from({ length: n + 1 }, (_, k): Pt => { const u = (k / n) * 2 - 1; return [u * half, -0.05 + 0.2 * noise(k * 0.7, s * 3.1, seed) - (k % 2 ? 0.1 : 0)]; });
    const lie = at(0, 0, 0, 0, 1, 1, 1, -(Math.PI / 2 - slope)).multiply(Matrix.Translation(0, -Math.tan(slope) * over + 0.42, w / 2 + over + 0.1)).multiply(at(0, 0, 0, s * 90 * DEG)).multiply(m);
    standing(shop, wood, [...foot, [half, long], [-half, long]], 0.36, WHITE, lie, { side: SHADE, lip: WHITE, scorch: 0.12 });
  }
  ridge(shop, satin, m, [0, rise + 0.4, -half], [0, rise + 0.4, half], 0.34);
}

// ---- the farm -----------------------------------------------------------------------------------------------------------------

/** A cabin of logs crossed at the corners, a door between lit windows toward the field, smoke from its chimney */
function cabin(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, wool: Paint, x: number, y: number, z: number, w: number, d: number, seed: number): void {
  const m = at(x, y, z, Math.PI), r = 0.27, rows = 7, h = rows * r * 1.9, log = (l: number): Geo => turn(new Profile([[-l / 2, r * 0.94], [0, r], [l / 2, r * 0.94]]), 10, 1);
  shop.put(wood, box(w - 0.1, h, d - 0.1), m, { tint: BURNT });
  for (let k = 0; k < rows; k++) for (const s of [-1, 1]) {
    shop.put(wood, log(w + 1), at(0, (k + 0.45) * r * 1.9, (s * d) / 2, 0, 1, 1, 1, 0, 90 * DEG).multiply(m), { tint: tone(HONEY, seed + k * 4 + s, 0.4) });
    shop.put(wood, log(d + 1), at((s * w) / 2, (k + 0.95) * r * 1.9, 0, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: tone(HONEY, seed + k * 4 + s + 9, 0.4) });
  }
  const top = h + r * 0.8, rise = 2.5;
  for (const f of [m, at(0, 0, 0, Math.PI).multiply(m)]) standing(shop, wood, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, rise]], 0.22, tone(BROWN, seed, 0.3), by(f, 0, top, d / 2 + 0.1));
  pitched(shop, wood, at(0, top, 0).multiply(m), w, d, rise, 0.5, BROWN, seed, 4);
  snowRoof(shop, wood, satin, at(0, top, 0).multiply(m), w, d, rise, 0.5, seed);
  const face = d / 2 + r;
  door(shop, wood, m, 0, 0, face, 1.3, 2.4, TEAL, CREAM);
  for (const u of [-w * 0.31, w * 0.31]) lightIn(shop, wood, lit, m, u, 1.15, face, 1.1, 1.2);
  lightIn(shop, wood, lit, m, 0, top + 0.62, d / 2 + 0.12, 0.8, 0.8);
  shop.put(wood, box(2, 0.2, 1), by(m, 0, 0, face + 0.5), { tint: tone(HONEY, seed) });
  // the chimney, and wool for its smoke
  const side = seed % 2 ? 1 : -1, cy = top + rise;
  planks(shop, wood, at(side * w * 0.26, top + 0.6, -d * 0.2).multiply(m), 0.95, rise + 0.4, 0.95, PALE, seed, 0.42);
  shop.put(satin, turn(new Profile([[0, 0.66], [0.16, 0.62], [0.3, 0]]), 12, 2), at(side * w * 0.26, cy + 1, -d * 0.2).multiply(m), { tint: WHITE });
  for (const [k, q] of [0.34, 0.46, 0.62].entries()) shop.put(wool, ballGeo(q, 12), at(side * w * 0.26 - side * k * 0.42, cy + 1.6 + k * 0.85, -d * 0.2 + k * 0.2).multiply(m));
}

/** A window lit from inside */
function lightIn(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number): void {
  pane(shop, wood, lit, m, u, v, out, w, h, CREAM, true);
  shop.put(wood, box(w + 0.66, 0.1, 0.34), by(m, u, v - 0.13, out + 0.06), { tint: WHITE });
}

/** The mill: two houses on footings of boards, the wheel between them over the river's edge */
function mill(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, o: Obstacle & { type: "box" }, y: number): void {
  const { x, z } = o.center, west = x - o.halfX, deep = 8.6;
  for (const s of [-1, 1]) {
    const cz = z + s * (o.halfZ - deep / 2), px = x + 0.7, w = 5.8, d = 6.6, m = at(px, y + 0.9, cz, s < 0 ? 0 : Math.PI), h = s < 0 ? 5.4 : 4.5;
    for (let k = 0; k < 2; k++) sawnBoard(shop, wood, sawnRound(0, 0, 1, 0, 1, 4).map((_, j): Pt => { const [a, b] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][j]; return [px + a * (o.halfX - 0.75 - k * 0.2), cz + b * (deep / 2 - k * 0.2)]; }), y + 0.45 + k * 0.45, 0.6, k ? WHITE : GREY, 0.08, k ? PALE : between(BURNT, GREY, 0.5));
    planks(shop, wood, m, w, h, d, TEAL, 90 + s, 0.62);
    for (const f of [m, at(0, 0, 0, Math.PI).multiply(m)]) standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, 2.7]], 0.2, tone(TEAL, 95 + s, 0.3), by(f, 0, h, d / 2 + 0.03));
    pitched(shop, wood, at(0, h, 0).multiply(m), w, d, 2.7, 0.45, BROWN, 91 + s, 4);
    snowRoof(shop, wood, satin, at(0, h, 0).multiply(m), w, d, 2.7, 0.45, 92 + s);
    door(shop, wood, m, 0, 0, d / 2 + 0.02, 1.3, 2.3, BROWN, CREAM);
    for (const u of [-1.9, 1.9]) lightIn(shop, wood, lit, m, u, 1.2, d / 2 + 0.02, 0.9, 1.2);
    lightIn(shop, wood, lit, m, 0, h - 0.9, d / 2 + 0.02, 0.9, 1.1);
    const river = at(0, 0, 0, -90 * DEG).multiply(at(px, y + 0.9, cz));
    for (const u of [-1.6, 1.6]) lightIn(shop, wood, lit, river, u, 1.6, w / 2 + 0.02, 0.9, 1.2);
  }
  // the race: ice let in from the river under the wheel, a log along either side
  const mouth = riverAt(z) + RIVER + 0.7, end = x + 1.6;
  shop.put(satin, facing({ p: [mouth, y + 0.03, z - 1.15, end, y + 0.03, z - 1.15, end, y + 0.03, z + 1.15, mouth, y + 0.03, z + 1.15], i: [0, 1, 2, 0, 2, 3] }, () => [0, 1, 0]), undefined, { tint: stain(0.5, 0.79, 0.9) });
  for (const s of [-1, 1]) strut(shop, wood, at(0, y, z), [-mouth + 0.2, 0.08, s * 1.25], [-end, 0.08, s * 1.25], 0.4, RAIL, 9);
  // the wheel: two rims, twelve paddles, its axle borne by both houses
  const R = 2.5, wx = west + R - 0.5, wy = y + 1.9, m = at(wx, wy, z);
  for (const dz of [-0.75, 0.75]) shop.put(wood, tube(Array.from({ length: 29 }, (_, k) => new Vector3(Math.cos((k / 28) * Math.PI * 2) * R, Math.sin((k / 28) * Math.PI * 2) * R, dz)), () => 0.17, 7), m, { tint: BROWN });
  for (let k = 0; k < 12; k++) {
    shop.put(wood, box(1, 0.12, 1.8), at(R - 0.42, -0.06, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, k * 30 * DEG)).multiply(m), { tint: tone(HONEY, k, 0.3) });
    if (k % 2 === 0) for (const dz of [-0.75, 0.75]) shop.put(wood, box(R, 0.18, 0.14), at(R / 2, -0.09, dz).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, k * 30 * DEG)).multiply(m), { tint: BROWN });
  }
  shop.put(wood, turn(new Profile([[-1.9, 0.26], [1.9, 0.26]]), 12, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: BARK });
}

/** The bridge: boards laid over its hump between two beams cut to an arch, a rail either side */
function bridge(shop: ReliefShop, wood: Paint, satin: Paint): void {
  const n = 20, half = BRIDGE.half, step = (half * 2) / n;
  for (let k = 0; k < n; k++) {
    const x = -half + (k + 0.5) * step, lean = Math.atan2(deckAt(x + 0.05) - deckAt(x - 0.05), 0.1);
    shop.put(wood, box(step / Math.cos(lean) - 0.05, 0.16, BRIDGE.deck * 2 + 0.3), at(0, -0.14, 0).multiply(at(x, deckAt(x) + 0.015, 0, 0, 1, 1, 1, 0, lean)), { tint: tone(HONEY, k + 3, 0.36) });
  }
  const over = Array.from({ length: 17 }, (_, k): Pt => { const x = -half + (k / 16) * half * 2; return [x, deckAt(x) + 0.05]; }), below = Array.from({ length: 13 }, (_, k): Pt => { const a = (k / 12) * Math.PI; return [Math.cos(a) * 2.7, LEVEL.ice - 0.05 + Math.sin(a) * 0.82]; });
  for (const s of [-1, 1]) {
    const m = at(0, 0, 0, s < 0 ? Math.PI : 0);
    standing(shop, wood, [...over, [half, LEVEL.ice - 0.1], ...below, [-half, LEVEL.ice - 0.1]], 0.24, BROWN, by(m, 0, 0, 2.95), { back: true });
    const posts = [-4.7, -2.35, 0, 2.35, 4.7];
    posts.forEach((u, k) => {
      const y = deckAt(u);
      strut(shop, wood, m, [u, y - 0.25, 2.92], [u, y + 1.15, 2.92], 0.26, tone(HONEY, k + 20, 0.3));
      shop.put(satin, ballGeo(1, 10), at(0, 0, 0, 0, 0.24, 0.15, 0.24).multiply(by(m, u, y + 1.17, 2.92)), { tint: WHITE });
      if (k) for (const up of [0.5, 0.95]) { const p = posts[k - 1]; strut(shop, wood, m, [p, deckAt(p) + up, 2.92], [u, y + up, 2.92], 0.13, BROWN); if (up > 0.6) ridge(shop, satin, m, [p + 0.2, deckAt(p) + up + 0.1, 2.92], [u - 0.2, y + up + 0.1, 2.92], 0.1); }
    });
  }
}

/** Logs in a heap, three and two and one, snow on the top of it */
function logs(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, long: number, r: number, seed: number, rows = 3): void {
  for (let j = 0; j < rows; j++) for (let k = 0; k < rows - j; k++) {
    const u = (k - (rows - j - 1) / 2) * r * 2.05, y = r + j * r * 1.75, l = long * (0.92 + 0.16 * hash(seed + j * 3 + k, 1));
    shop.put(wood, turn(new Profile([[-l / 2, r], [l / 2, r]]), 11, 1), at(u, y, (hash(seed + j * 3 + k, 2) - 0.5) * 0.2, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: tone(BROWN, seed + j * 3 + k, 0.5) });
    for (const s of [-1, 1]) shop.put(wood, turn(new Profile([[0, r * 0.82], [0.03, r * 0.82]]), 11, 1), at(u, y, (hash(seed + j * 3 + k, 2) - 0.5) * 0.2 + (s * l) / 2, 0, 1, 1, 1, s * 90 * DEG).multiply(m), { tint: HONEY });
    if (j === rows - 1 || k === 0 || k === rows - j - 1) ridge(shop, satin, m, [-u, y + r * 0.8, -l * 0.46], [-u, y + r * 0.8, l * 0.46], r * 0.55);
  }
}

/** A sledge loaded with logs, its runners turned up in front */
function sledge(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, seed: number): void {
  const run: Pt[] = [[-1.6, 0], [1.25, 0], [1.7, 0.28], [1.85, 0.75], [1.66, 0.78], [1.5, 0.42], [1.15, 0.2], [-1.6, 0.2]];
  for (const s of [-1, 1]) {
    standing(shop, wood, run, 0.14, stain(0.86, 0.45, 0.24), at(0, 0, 0.07).multiply(at(s * 0.72, 0, 0, -90 * DEG)).multiply(m), { scorch: 0.03, back: true });
    for (const z of [-1.1, 0, 0.95]) strut(shop, wood, m, [s * 0.72, 0.1, z], [s * 0.62, 0.55, z], 0.13, BROWN);
  }
  for (let k = 0; k < 6; k++) shop.put(wood, box(1.7, 0.1, 0.42), at(0, 0.52, -1.25 + k * 0.48).multiply(m), { tint: tone(HONEY, seed + k, 0.3) });
  logs(shop, wood, satin, at(0, 0.62, -0.1).multiply(m), 2.5, 0.27, seed);
}

/** A lamp on a post, lit */
function lantern(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, x: number, y: number, z: number): void {
  const m = at(x, y, z);
  shop.put(wood, turn(new Profile([[-0.1, 0.34], [0.3, 0.3], [0.45, 0.15], [2.9, 0.11], [3, 0.3], [3.12, 0.3]]), 10, 1), m, { tint: BROWN });
  shop.put(lit, turn(new Profile([[3.12, 0.22], [3.45, 0.28], [3.8, 0.2]]), 10, 1), m);
  shop.put(wood, turn(new Profile([[3.8, 0.42], [3.95, 0.36], [4.25, 0]]), 10, 1), m, { tint: BROWN });
  shop.put(satin, turn(new Profile([[3.9, 0.4], [4.08, 0.33], [4.42, 0]]), 12, 2), m, { tint: WHITE });
}

/** A stack of hay under snow */
function haystack(shop: ReliefShop, wood: Paint, satin: Paint, x: number, y: number, z: number, r: number, seed: number): void {
  const f = new Profile([[-0.1, r * 0.86], [r * 0.5, r], [r * 1.3, r * 0.82], [r * 2.1, 0]]), slid = ragged(seed), m = at(x, y, z, seed);
  shop.put(wood, turn(f, 18, 2), m, { tint: STRAW });
  for (const t of [0.42, 0.92]) shop.put(wood, turn(new Profile([[r * t, f.r(r * t) + 0.04], [r * t + 0.1, f.r(r * t + 0.1) + 0.04]]), 18, 1), m, { tint: BROWN });
  shop.put(satin, icing(f, (a) => r * (1.3 + 0.16 * slid(a)), 0.07, 20, 5), m, { tint: WHITE });
}

/** A snowman, in a scarf */
function snowman(shop: ReliefShop, wood: Paint, satin: Paint, wool: Paint, x: number, y: number, z: number, r: number): void {
  const m = at(x, y, z, Math.atan2(-x, -z)), head = r * 2.72;
  for (const [q, up] of [[r, r * 0.8], [r * 0.72, r * 1.95], [r * 0.5, head]] as const) shop.put(wool, ballGeo(q, 18), at(0, up, 0).multiply(m));
  shop.put(wood, turn(new Profile([[0, r * 0.09], [r * 0.6, 0]]), 8, 1), by(m, 0, head, r * 0.45, 0, 90 * DEG), { tint: stain(0.95, 0.55, 0.2) });
  for (const s of [-1, 1]) {
    shop.put(satin, ballGeo(r * 0.08, 7), by(m, s * r * 0.18, head + r * 0.14, r * 0.45), { tint: BURNT });
    strut(shop, wood, m, [s * r * 0.6, r * 2.1, 0], [s * r * 1.5, r * 2.6, r * 0.2], 0.09, BARK, 6);
  }
  for (const v of [1.75, 2.05]) shop.put(satin, ballGeo(r * 0.08, 7), by(m, 0, r * v, r * 0.7), { tint: BURNT });
  shop.put(wood, turn(new Profile([[r * 2.28, r * 0.52], [r * 2.38, r * 0.56], [r * 2.5, r * 0.5]]), 16, 2), m, { tint: PLUM });
  shop.put(wood, box(r * 0.24, r * 0.7, r * 0.1), by(m, r * 0.26, r * 1.66, r * 0.68, 0, -0.1), { tint: PLUM });
  shop.put(wood, turn(new Profile([[head + r * 0.36, r * 0.66], [head + r * 0.43, r * 0.66], [head + r * 0.44, r * 0.42], [head + r, r * 0.4]]), 16, 1), m, { tint: stain(0.24, 0.2, 0.22) });
}

/** A fence of rails with snow along the top one */
function fence(shop: ReliefShop, wood: Paint, satin: Paint, o: Obstacle & { type: "box" }, y: number): void {
  const m = at(o.center.x, y, o.center.z), n = 5, u = (k: number) => (k / (n - 1) - 0.5) * (o.halfX * 2 - 0.4);
  for (let k = 0; k < n; k++) {
    shop.put(wood, turn(new Profile([[-0.2, 0.2], [1.4, 0.18], [1.52, 0.1]]), 9, 1), by(m, u(k), 0, 0), { tint: tone(HONEY, k + 40, 0.4) });
    shop.put(satin, turn(new Profile([[1.4, 0.22], [1.52, 0.2], [1.66, 0]]), 10, 2), by(m, u(k), 0, 0), { tint: WHITE });
    if (k) for (const v of [0.5, 1.05]) { strut(shop, wood, m, [u(k - 1), v + 0.05 * hash(k, 41), 0], [u(k), v, 0], 0.17, tone(BROWN, k + 45, 0.4), 7); if (v > 1) ridge(shop, satin, m, [u(k - 1) + 0.15, v + 0.12, 0], [u(k) - 0.15, v + 0.09, 0], 0.1); }
  }
}

/** A penguin, turned; `s` m tall or so */
function penguin(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, s: number, way: number): void {
  const m = at(x, y, z, way, s), coal = stain(0.2, 0.2, 0.24), beak = stain(0.97, 0.62, 0.2);
  shop.put(satin, turn(new Profile([[0.03, 0.2], [0.1, 0.33], [0.45, 0.36], [0.8, 0.22], [0.95, 0.22], [1.14, 0]]), 14, 2), m, { tint: coal });
  shop.put(satin, ballGeo(1, 12), at(0, 0.42, 0.13, 0, 0.26, 0.36, 0.26).multiply(m), { tint: WHITE });
  shop.put(satin, turn(new Profile([[0, 0.07], [0.2, 0]]), 8, 1), at(0, 0.92, 0.17, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: beak });
  for (const q of [-1, 1]) {
    shop.put(satin, ballGeo(1, 8), at(q * 0.37, 0.52, 0, 0, 0.06, 0.26, 0.13, 0, q * 0.22).multiply(m), { tint: coal });
    shop.put(satin, ballGeo(1, 8), at(q * 0.13, 0.04, 0.16, 0, 0.11, 0.05, 0.16).multiply(m), { tint: beak });
  }
}

/** A house of snow blocks, its door toward `way` */
function igloo(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, way: number): void {
  const m = at(x, y, z, way), rings = 6;
  for (let j = 0; j < rings; j++) {
    const a = ((j + 0.5) / rings) * 90 * DEG, q = r * Math.cos(a), n = Math.max(5, Math.round((q * Math.PI * 2) / (r * 0.5))), tall = (r * Math.PI) / 2 / rings;
    for (let k = 0; k < n; k++) {
      const b = ((k + (j % 2) / 2) / n) * Math.PI * 2;
      if (j < 2 && Math.abs(Math.atan2(Math.sin(b), Math.cos(b))) < 0.42) continue;
      shop.put(wood, box(((q * Math.PI * 2) / n) * 0.94, tall * 0.95, r * 0.16), at(0, -tall / 2, 0, 0, 1, 1, 1, -a).multiply(at(0, r * Math.sin(a), q, 0)).multiply(at(0, 0, 0, b)).multiply(m), { tint: tone(k % 3 ? WHITE : SHADE, j * 20 + k, 0.1) });
    }
  }
  shop.put(wood, ballGeo(r * 0.93, 16), m, { tint: stain(0.6, 0.74, 0.86) });
  shop.put(wood, turn(new Profile([[0, r * 0.46], [r * 1.5, r * 0.46]]), 16, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: SHADE });
  shop.put(wood, turn(new Profile([[0, r * 0.36], [0.02, r * 0.36]]), 16, 1), at(0, 0, r * 1.5, 0, 1, 1, 1, 90 * DEG).multiply(m), { tint: stain(0.2, 0.3, 0.4) });
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI; for (const dz of [0, 1]) shop.put(wood, box(r * 0.2, r * 0.25, r * 0.28), at(0, 0, 0, 0, 1, 1, 1, 0, a - 90 * DEG).multiply(at(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * (1.02 + dz * 0.28))).multiply(m), { tint: tone(WHITE, k + dz * 9, 0.12) }); }
}

// ---- the set -----------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "fsrel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.1, 0.5, 0.4), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the ice: one board under both of snow, cracked, a deeper blue along the river, snow blown over it from its banks
    const shelf = lie.ice, snow = lie.snow.over(0), sheet = new Sheet(scene, "fsrel_landSheet", SPAN.land, 2048), drifts = (x: number, z: number) => lie.drifts.read(x, z), { ctx } = sheet;
    sheet.grain(shelf, landGrain(), ICE.cut.run, GRAIN.long, GRAIN.across, 0.22);
    ctx.save();
    ctx.globalCompositeOperation = "multiply"; ctx.lineWidth = RIVER * 2 + 1.4; ctx.strokeStyle = "rgba(104,178,222,0.8)";
    ctx.beginPath(); for (let z = -60; z <= 60; z += 2) ctx[z === -60 ? "moveTo" : "lineTo"](riverAt(z), z); ctx.stroke();
    ctx.restore();
    // (a crack wanders, and now and then one leaves it)
    const crack = (x: number, z: number, way: number, long: number, seed: number, wide: number): void => {
      const path: Pt[] = [[x, z]];
      for (let k = 0; k < long; k++) { way += (hash(seed + k, 51) - 0.5) * 1.1; x += Math.cos(way) * 0.8; z += Math.sin(way) * 0.8; path.push([x, z]); if (wide > 0.06 && hash(seed + k, 52) > 0.78) crack(x, z, way + (hash(seed + k, 53) > 0.5 ? 0.9 : -0.9), 4 + 5 * hash(seed + k, 54), seed + k * 13 + 1, wide * 0.55); }
      for (const [w, c, off] of [[wide * 1.6, "rgba(60,120,160,0.35)", 0.05], [wide, "rgba(255,255,255,0.9)", 0]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); path.forEach(([a, b], k) => ctx[k ? "lineTo" : "moveTo"](a + off, b - off)); ctx.stroke(); }
    };
    for (let k = 0; k < 13; k++) { const z = -45 + k * 7.4; crack(riverAt(z) + (hash(k, 55) - 0.5) * 3, z, 1.57 + (hash(k, 56) - 0.5) * 2, 6 + 6 * hash(k, 57), 100 + k * 17, 0.11); }
    for (let k = 0; k < 34; k++) { const a = (k / 34) * Math.PI * 2; crack(Math.cos(a) * 57.5, Math.sin(a) * 51.5, a + (hash(k, 58) - 0.5) * 2, 5 + 7 * hash(k, 59), 700 + k * 17, 0.13); }
    // (skaters' rounds)
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 0.07;
    for (const [z, r, a] of [[12, 1.2, 0], [15, 1.05, 2], [-10, 1.25, 1], [-17, 1.1, 3], [27, 1.2, 4], [-22, 1, 5]] as const) { ctx.beginPath(); ctx.arc(riverAt(z), z, r, a, a + 4.4); ctx.stroke(); }
    const drift = (wide: number, much: number): void => { ctx.lineWidth = wide; ctx.strokeStyle = `rgba(255,255,255,${much})`; ctx.beginPath(); for (const l of snow) { l.forEach(([a, b], k) => ctx[k ? "lineTo" : "moveTo"](a, b)); ctx.closePath(); } ctx.stroke(); };
    drift(3.2, 0.2); drift(2, 0.35); drift(1.1, 0.6);
    const ground = shop.sheeted("ice", sheet.done(), SPAN.land, { rings: 0.22, rough: 0.3, gloss: 0.4, shine: 0.35 }), floe = between(SIDE, ICE.stain, 0.72);
    for (const l of shelf) {
      shop.veneer(ground, l, LEVEL.ice, ICE.cut, under(ICE.stain));
      shop.edge(ground, l, LEVEL.ice + 0.008, 0.42, ICE.cut, under(ICE.stain));
      shop.put(wood, sawn(l, LEVEL.ice, LEVEL.sea - 0.4), undefined, { tint: floe });
    }

    // ---- the snow: that of the Turned wood set, laid over two thick boards
    const field = shop.paint("snow", rgb(0.87, 0.91, 0.96), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.06 }), top: Geo = lie.snow.surface(0, drifts);
    // the hollows a little bluer than the lamp alone makes them
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, top.p[q] / 3.4)); top.c.push(0.9 + 0.12 * t, 0.94 + 0.07 * t, 1, 1); }
    shop.put(field, top, undefined, { pick: true });
    rolledEdge(shop, wood, snow, drifts, LEVEL.ice - 0.1, RAIL);
    // what the children left on it: angels, and the tracks of a sled round each half, a little bluer than the snow
    const pressed = shop.paint("pressed", rgb(0.68, 0.77, 0.93), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08 });
    const lay = (g: Geo, m?: Matrix): void => {
      const v = new Vector3(), p: number[] = [];
      for (let q = 0; q < g.p.length; q += 3) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], 0, g.p[q + 2], m ?? Matrix.IdentityReadOnly, v); p.push(v.x, height(v.x, v.z) + 0.022, v.z); }
      shop.put(pressed, facing({ p, i: g.i }, () => [0, 1, 0]));
    };
    const fan = (x: number, z: number, r: number, a0: number, a1: number): Pt[] => [[x, z], ...Array.from({ length: 9 }, (_, k): Pt => { const a = (a0 + ((a1 - a0) * k) / 8) * DEG; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; })];
    for (const [x, z, yaw] of [[-31, 8, 0.3], [-19, -9, -0.2], [15, 3, 0.5], [31, -7, -0.4], [-8, -19, 0.1], [8, 17, -0.3]] as const) {
      const m = at(x, 0, z, yaw, 1.5);
      for (const part of [fan(-0.35, 0.9, 1.7, 105, 195), fan(0.35, 0.9, 1.7, -15, 75), fan(0, 0.9, 2.7, 242, 298), [[-0.45, -0.6], [0.45, -0.6], [0.4, 1.35], [-0.4, 1.35]] as Pt[], sawnRound(0, 1.95, 0.5, 0, 1, 12)]) lay(cap(part, 0), m);
    }
    for (const [x, z, rx, rz, a0, a1] of [[-24, -2, 13, 17, 100, 330], [25, 0, 12, 16, -80, 150]] as const) for (const off of [-0.45, 0.45]) {
      const g: Geo = { p: [], i: [] }, n = 64;
      for (let k = 0; k <= n; k++) { const a = (a0 + ((a1 - a0) * k) / n) * DEG; for (const w of [-0.15, 0.15]) g.p.push(x + Math.cos(a) * (rx + off + w), 0, z + Math.sin(a) * (rz + off + w)); if (k < n) g.i.push(k * 2, k * 2 + 1, k * 2 + 3, k * 2, k * 2 + 3, k * 2 + 2); }
      lay(g);
    }

    // ---- the sea, the table and the panel behind: peaks and snow hills under a pale sky
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.93, 0.95, 0.95], [0.8, 0.9, 0.95], [0.64, 0.82, 0.93], [0.48, 0.72, 0.89], [0.36, 0.61, 0.83]], cloud: [1, 1, 1], clouds: 7,
      hills: [{ up: 7, rough: 9, colour: [0.68, 0.79, 0.88], steep: true }, { up: 5, rough: 5, colour: [0.83, 0.9, 0.95] }, { up: 2.6, rough: 5, colour: [0.95, 0.97, 0.99], trees: "firs" }],
      sea: [{ up: 2.2, colour: [0.55, 0.8, 0.87] }, { up: 0.7, colour: [0.34, 0.65, 0.78] }, { up: -1, colour: [0.18, 0.48, 0.65] }],
    }, COLD);
    seaRose(shop, 84, 36, 8, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-87, 2, 0.2, 9, 0.5, stain(0.99, 0.96, 0.88)], [70, -62, 0.4, 8.5, 2.6, stain(0.78, 0.56, 0.7)]]);

    // ---- a thing on every collider
    const { low: foot } = footing(shop, wood, height), wool = shop.paint("wool", rgb(0.95, 0.97, 1), { rough: 1, texture: house.felt, tile: 1.5, glow: 0.1 }), near = (x: number, z: number, list: Array<readonly [number, number]>, d = 0.5) => list.some(([a, b]) => Math.hypot(a - x, b - z) < d);
    bridge(shop, wood, satin);
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (Math.abs(x) > 58 || Math.abs(z) > 52) return; // the far ridges stand off the set
      if (o.type === "box") {
        if (o.halfZ > 8) mill(shop, wood, satin, lit, o, foot(x, z));
        else if (o.halfZ > 2) cabin(shop, wood, satin, lit, wool, x, foot(x, z), z, o.halfX * 2 - 1.5, o.halfZ * 2 - 1.5, 30 + k);
        else if (Math.abs(x) > 6) fence(shop, wood, satin, o, foot(x, z));
        return; // (the bridge's rails stand with it)
      }
      const r = o.radius, y = foot(x, z, r * 0.8);
      if (r > 1.9) snowRock(shop, wood, wool, x, y, z, r + 0.15, r * (r > 4 ? 1.2 : 0.85), 60 + k);
      else if (Math.abs(r - 1.65) < 0.01) sledge(shop, wood, satin, at(x, y, z, x < 15 ? 0.55 : -0.26), k);
      else if (Math.abs(r - 1.2) < 0.01) snowFir(shop, satin, lit, x, y, z, 7.4, k, true);
      else if (Math.abs(r - 1.1) < 0.01) logs(shop, wood, satin, at(x, y, z, 0.2), 2.3, 0.33, k);
      else if (Math.abs(r - 0.9) < 0.01) { if (near(x, z, [[38, -14]])) snowman(shop, wood, satin, wool, x, y, z, r); else if (near(x, z, [[-38, 14]])) snowFir(shop, satin, lit, x, y, z, 5.6, k); else haystack(shop, wood, satin, x, y, z, r, k); }
      else if (near(x, z, [[-33, 9], [33, -9], [-9, -30], [9, 31]])) lantern(shop, wood, satin, lit, x, y, z);
      else if (near(x, z, [[19, -41], [-5, 42], [-47, -8], [-40, -22], [44, 14], [36, 30]])) snowBall(shop, satin, x, y, z, 1.7 + 0.5 * hash(k, 3), z < -30 ? 0.6 : 1.3, k);
      else snowFir(shop, satin, lit, x, y, z, 4.6 + 2.4 * hash(k, 4), k);
    });

    // ---- and on round the shore, where no one walks
    for (const [x, z, r, h, seed] of [[2.5, 60, 6.4, 11, 1], [10, 57.5, 4.4, 7, 2], [-31.5, 57.5, 5.2, 8.6, 3], [31, 58.5, 5, 8, 4], [-38.5, 55, 3.6, 5.4, 5]] as const) peak(shop, wood, x, foot(x, z, r * 0.7), z, r, h, stain(0.6, 0.63, 0.7), seed, 0.34);
    const kept: Array<[number, number, number]> = [[2.5, 60, 8], [10, 57.5, 5.6], [-31.5, 57.5, 6.6], [31, 58.5, 6.4], [-38.5, 55, 4.8], [-26, 36, 6.5], [-11, 39, 6.5], [7, -34.6, 14], [-18.5, 31, 4], [-5, 42, 3], [19, -41, 3], [-24, -40, 3.4]];
    for (let j = -15; j <= 15; j++) for (let i = -16; i <= 16; i++) {
      const s = 9000 + j * 40 + i, x = i * 4.1 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.1 + (hash(s, 2) - 0.5) * 2.6;
      if (Math.abs(z) < 41.6 || lie.snow.read(x, z) < 1.2 || Math.abs(x) < 4 || noise(x * 0.09, z * 0.09, 37) < 0.4 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      snowFir(shop, satin, lit, x, foot(x, z, 0.6), z, (4 + 3 * hash(s, 3)) * (z < 0 ? 0.6 : 1), s);
    }
    igloo(shop, wood, 62.5, LEVEL.ice, 24.5, 2.3, 200 * DEG);
    for (const [x, z, s, way] of [[59.6, 19.4, 1.5, 3.6], [61.6, 18.4, 1.35, 4.4], [-62.5, -9, 1.55, 1.2], [-60.6, -11.6, 1.4, 0.7], [-62.6, -13.4, 1.3, 1.8]] as const) penguin(shop, satin, x, LEVEL.ice, z, s, way);
    for (const [k, [x, z, r]] of ([[-71, 14, 2.6], [-74, 8, 1.5], [-66, 40, 2], [71, 6, 2.8], [76.5, 1, 1.5], [69, -14, 1.8], [44, -58, 2.4], [-44, -58, 2.6], [-39, -62, 1.4], [0, -60, 2.2], [5, -63.5, 1.3], [-14, 70, 2.4]] as const).entries()) {
      if (lie.shore.read(x, z) > -r - 0.6) continue;
      sawnBoard(shop, wood, sawnRound(x, z, r, 0.34, 80 + k, 13), LEVEL.sea + 0.3, 0.5, WHITE, 0.12, SHADE);
      if (k === 0 || k === 3) penguin(shop, satin, x, LEVEL.sea + 0.3, z, 1.4, x < 0 ? 1.3 : 4.6);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/farmer_snow";
