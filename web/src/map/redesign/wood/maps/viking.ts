// Viking, Turned wood: "the snow globe". The whole frozen island is the scene inside a big snow globe standing on the workbench: a glossy
// walnut base with a brass band and a brass name plaque, a glass dome over the set (it vanishes once the camera is inside it), and inside, a
// cotton-snow island whose middle is a giant pale pond of glossy ice, snowy turned pines round its banks, a toy longship with a striped sail
// and a row of painted shields frozen fast by the left shore, and at the back a frozen waterfall of icicle pipes pouring off a block cliff.
// Layout (kept): the lake's lobed edge, the bank's height, the island rim, the ship's and the waterfall's boxes and every pine collider come
// from map/tabs/viking.ts and the layout; the ground follows ctx.height exactly.
import { Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, paintBackdrop, rgb, room, turn, workbench,
  type Geo, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers -----------------------------------------------------------------------------------
function seeded(i: number, seed: number): number {
  const raw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}
const LAKE = { rx: 44, rz: 38, lobes: 24, wobble: 3 };
/** How far each lobe of the shore wanders out, metres (asked for at every point of the ground) */
const WANDER = Array.from({ length: LAKE.lobes }, (_, i) => seeded(i, 51) * LAKE.wobble);
function lakeR(angle: number): number {
  const c = Math.cos(angle), s = Math.sin(angle);
  const r = ((c / LAKE.rx) ** 2 + (s / LAKE.rz) ** 2) ** -0.5;
  const t = ((angle / (Math.PI * 2)) * LAKE.lobes + LAKE.lobes) % LAKE.lobes;
  const k = Math.floor(t), f = t - k;
  return r - (WANDER[k % LAKE.lobes] * (1 - f) + WANDER[(k + 1) % LAKE.lobes] * f);
}
const inLake = (x: number, z: number, margin = 0) => Math.hypot(x, z) < lakeR(Math.atan2(z, x)) - margin;
/** The island rim: superellipse 54 x 48, power 3 */
const rimR = (a: number) => (Math.abs(Math.cos(a) / 54) ** 3 + Math.abs(Math.sin(a) / 48) ** 3) ** (-1 / 3);
const onIsland = (x: number, z: number, pad = 0) => Math.hypot(x, z) < rimR(Math.atan2(z, x)) + pad;
const CRACK_GRID = 13;
const SHIP = { x: -39, z: 13, length: 22, beam: 6.4, halfX: 4.8, halfZ: 12 };
const FALL = { x: 0, z: 44.5, halfX: 9.5, halfZ: 3, pool: 35 };

// ---- the globe ---------------------------------------------------------------------------------------------------
const BENCH_Y = -12;
const LEDGE = -0.4;
const SEG = 144;
/** The globe base's inner edge: a rounded oval 65 x 52 (power 4) wide enough to hold every placement zone, never closer than 3.4 m to the
 *  island rim (the snow runs out to it and tucks down onto the ledge) */
const baseR = (a: number) => Math.max(rimR(a) + 3.4, (Math.abs(Math.cos(a) / 65) ** 4 + Math.abs(Math.sin(a) / 52) ** 4) ** (-1 / 4));
/** Where the flat snow ends and the tuck down to the ledge begins */
const snowR = (a: number) => baseR(a) - 0.85;
const DOME_H = 44;

const GLOBE_DAY: RoomLook = {
  wallTop: rgb(0.4, 0.64, 0.94),
  wallLow: rgb(0.84, 0.93, 1),
  lamp: rgb(1.0, 0.96, 0.9),
  lampPower: 1.1,
  fill: rgb(0.86, 0.94, 1.1),
  fillGround: rgb(0.46, 0.42, 0.4),
  fillPower: 0.6,
  haze: 3,
};

interface Paints extends HousePaints {
  snow: Paint; cotton: Paint; ice: Paint; frost: Paint; pool: Paint; icicle: Paint; pine: Paint; pebble: Paint; stone: Paint; stoneLight: Paint;
  glass: Paint; mist: Paint; flake: Paint; teal: Paint; sail: Paint;
}

function globePaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    snow: shop.paint("snowFelt", rgb(0.9, 0.94, 0.99), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.07 }),
    cotton: shop.paint("cottonSnow", rgb(0.96, 0.98, 1), { rough: 1, texture: h.felt, tile: 1.5, glow: 0.1 }),
    ice: shop.paint("pondIce", rgb(0.44, 0.76, 0.84), { rough: 0.5, glow: 0.12, wet: "ice" }),
    frost: shop.paint("frostLine", rgb(0.9, 0.96, 1), { rough: 0.4, glow: 0.16 }),
    pool: shop.paint("poolIce", rgb(0.42, 0.78, 0.86), { rough: 0.06, metal: 0.1, glow: 0.16, wet: "ice" }),
    icicle: shop.paint("icicle", rgb(0.74, 0.93, 1), { rough: 0.05, glow: 0.24 }),
    pine: shop.paint("pineEnamel", rgb(0.14, 0.44, 0.3), { rough: 0.22, glow: 0.06 }),
    pebble: shop.paint("pebbleGrey", rgb(0.52, 0.55, 0.64), { rough: 0.3, glow: 0.06 }),
    stone: shop.paint("cliffLilac", rgb(0.6, 0.6, 0.74), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.07 }),
    stoneLight: shop.paint("cliffPale", rgb(0.78, 0.8, 0.88), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.07 }),
    glass: shop.paint("globeGlass", rgb(0.8, 0.93, 1), { rough: 0.02, glow: 0.04, alpha: 0.07 }),
    mist: shop.paint("globeMist", rgb(0.92, 0.97, 1), { rough: 0.3, glow: 0.3, alpha: 0.22 }),
    flake: shop.paint("flake", rgb(1, 1, 1), { rough: 0.6, glow: 0.7 }),
    teal: shop.paint("shieldTeal", rgb(0.24, 0.6, 0.56), { rough: 0.3, glow: 0.07 }),
    sail: shop.paint("sailCream", rgb(0.96, 0.9, 0.76), { rough: 0.5, glow: 0.08 }),
  };
}

// ---- helpers -----------------------------------------------------------------------------------------------------

/** An outline sampled at SEG angles (anticlockwise from above) */
function outline(r: (a: number) => number, n = SEG): Pt[] {
  return Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * r(a), Math.sin(a) * r(a)] as Pt; });
}

/** A turned profile run round an oval outline instead of a circle: each [dr, y] is a ring `dr` out from `r(a)` at height y */
function ovalLathe(r: (a: number) => number, prof: Pt[], up: number, n = SEG): Geo {
  const rows = prof.map(([dr, y]) => Array.from({ length: n }, (_, j) => {
    const a = (j / n) * Math.PI * 2, rr = r(a) + dr;
    return new Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
  }));
  return facing(grid(rows, true), (x, _y, z) => (up ? [0, up, 0] : [x, 0, z]));
}

/** The same geo with its triangles turned over (the inside of a hull) */
function flipped(g: Geo): Geo {
  const i = g.i.slice();
  for (let q = 0; q < i.length; q += 3) { const t = i[q]; i[q] = i[q + 1]; i[q + 1] = t; }
  return { p: g.p.slice(), i };
}

/** A snowy turned pine: maple foot, walnut dowel, three green cone tiers each wearing a cotton snow cap */
function snowPine(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, seed: number): void {
  shop.put(p.maple, turn(new Profile([[0, h * 0.1], [h * 0.025, h * 0.105], [h * 0.04, h * 0.08], [h * 0.05, 0]]), 16, 2), at(x, y, z));
  shop.put(p.walnut, turn(new Profile([[0, h * 0.035], [h * 0.22, h * 0.03]]), 10, 1), at(x, y + h * 0.03, z));
  const yaw = hash(seed, 9) * 6;
  const leaf = hash(seed, 7) > 0.7 ? p.leafDark : p.pine;
  for (let t = 0; t < 3; t++) {
    const yb = y + h * (0.16 + t * 0.24), th = h * (0.38 - t * 0.05), r = h * 0.3 * (1 - t * 0.26);
    const tier = new Profile([[0, r * 0.2], [th * 0.04, r], [th, 0]]);
    shop.put(leaf, turn(tier, 14, 2), at(x, yb, z, yaw));
    const s0 = th * 0.5, s1 = th * 0.75;
    shop.put(p.cotton, turn(new Profile([[s0, tier.r(s0) + 0.12], [s1, tier.r(s1) + 0.14], [th + 0.16, 0]]), 14, 2), at(x, yb, z, yaw));
    shop.put(p.cotton, turn(new Profile([[th * 0.03, tier.r(th * 0.03) + 0.08], [th * 0.1, tier.r(th * 0.1) + 0.06]]), 14, 1), at(x, yb, z, yaw));
  }
}

/** Pebbles piled in a cluster, each with a cotton snow cap; `r` is the cluster's reach */
function snowPebbles(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, n: number, seed: number): void {
  for (let j = 0; j < n; j++) {
    const a = hash(seed * 7 + j, 101) * Math.PI * 2, d = j === 0 ? 0 : r * (0.45 + hash(seed * 7 + j, 102) * 0.25);
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    const w = (j === 0 ? r * 0.9 : r * 0.5) * (0.85 + hash(seed * 7 + j, 103) * 0.3);
    const h = w * (0.7 + hash(seed * 7 + j, 104) * 0.3);
    const yaw = hash(seed * 7 + j, 105) * 6;
    shop.put(hash(seed * 3 + j, 106) > 0.5 ? p.stoneLight : p.pebble, ballGeo(1, 14), at(px, y + h * 0.42, pz, yaw, w, h * 0.6, w * 0.85));
    shop.put(p.cotton, ballGeo(1, 12), at(px, y + h * 0.84, pz, yaw, w * 0.78, h * 0.2, w * 0.66));
  }
}

// ---- the longship -------------------------------------------------------------------------------------------------

/** The toy longship frozen in by the left shore: alternating maple and oak strakes, upswept ends with a dragon prow and a curled stern, a
 *  row of painted shields along each rail, a striped sail, oars frozen into the ice, all heaped round with ice lumps and snow. Inside its box. */
function longship(shop: SetShop, p: Paints): void {
  const yaw = 0.08, L = SHIP.length, B = SHIP.beam;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  // ship-local (u across to starboard (+x), y up, v along to the bow (+z)) to the world
  const W = (u: number, y: number, v: number) => new Vector3(SHIP.x + u * cs + v * sn, y, SHIP.z - u * sn + v * cs);
  const M = (u: number, y: number, v: number, ry = 0, s = 1, sy = s, sz = s, rx = 0, rz = 0) => {
    const w = W(u, y, v);
    return at(w.x, w.y, w.z, ry + yaw, s, sy, sz, rx, rz);
  };
  const half = (t: number) => (B / 2) * Math.sin(Math.PI * Math.min(0.995, Math.max(0.005, t))) ** 0.55;
  const sheer = (t: number) => 2.6 + 2.4 * Math.abs(2 * t - 1) ** 3.2;
  const keel = -1.2;
  // strakes: each band k0..k1 of the hull's cross-section round from port rail (k = 0) to starboard rail (k = K)
  const K = 12, S = 28;
  const pt = (s: number, k: number) => {
    const t = s / S, v = (t - 0.5) * L, w = half(t), top = sheer(t);
    const th = Math.PI + (Math.PI * k) / K;
    const depth = top - keel;
    return W(w * Math.cos(th), top + Math.sin(th) * depth * (0.35 + 0.65 * Math.sin(Math.PI * t)), v);
  };
  for (let band = 0; band < K / 2; band++) {
    const paint = band % 2 ? p.oak : p.maple;
    for (const side of [0, 1]) {
      const k0 = side ? K - band - 1 : band, k1 = k0 + 1;
      const rows: Vector3[][] = [];
      for (const k of [k0, k1]) rows.push(Array.from({ length: S + 1 }, (_, s) => pt(s, k)));
      const g = grid(rows, false);
      const out = facing(g, (x, _y, z) => {
        const lx = (x - SHIP.x) * cs - (z - SHIP.z) * sn;
        return [cs * lx, 0, -sn * lx];
      });
      shop.put(paint, out);
      shop.put(p.walnut, flipped(out));
    }
  }
  // the deck under a blanket of snow, and a walnut gunwale cap along each rail
  const deckOut: Pt[] = [];
  for (let s = 2; s <= S - 2; s++) { const t = s / S, w = W(half(t) * 0.92, 0, (t - 0.5) * L); deckOut.push([w.x, w.z]); }
  for (let s = S - 2; s >= 2; s--) { const t = s / S, w = W(-half(t) * 0.92, 0, (t - 0.5) * L); deckOut.push([w.x, w.z]); }
  shop.put(p.oak, cap(deckOut, 1.6));
  for (let k = 0; k < 7; k++) {
    const v = -7 + k * 2.3;
    shop.put(p.cotton, ballGeo(1, 10), M((hash(k, 501) - 0.5) * 1.6, 1.7, v, hash(k, 502) * 3, 1.7, 0.4, 1.4));
  }
  for (const sgn of [-1, 1]) {
    const rail = Array.from({ length: S - 3 }, (_, j) => { const s = j + 2; return pt(s, sgn < 0 ? 0 : K).add(new Vector3(0, 0.08, 0)); });
    shop.put(p.walnut, tube(rail, () => 0.2, 6));
  }
  // stem and stern posts: tall curls of walnut, a dragon head on the prow
  const stem = (sgn: number) => {
    const pts: Vector3[] = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      const v = sgn * (L / 2 - 0.4 + Math.sin(t * Math.PI * 0.75) * 1.0);
      pts.push(W(0, sheer(1) - 0.4 + t * 3.6, v));
    }
    return pts;
  };
  shop.put(p.walnut, tube(stem(1), (t) => 0.42 - t * 0.12, 8));
  const tail = stem(-1);
  // the stern curls back over on itself
  const last = tail[tail.length - 1];
  for (let j = 1; j <= 6; j++) { const a = (j / 6) * Math.PI * 1.3; tail.push(new Vector3(last.x + 0, last.y + Math.sin(a) * 0.9, last.z + (1 - Math.cos(a)) * 0.9)); }
  shop.put(p.walnut, tube(tail, (t) => 0.4 - t * 0.22, 8));
  // the dragon: a head cut from a board, a brass eye on each side, an ochre crest
  const head: Pt[] = [[-0.6, -0.5], [0.2, -0.6], [1.3, -0.4], [2.2, -0.2], [2.4, 0.2], [1.7, 0.35], [1.2, 0.6], [0.9, 1.1], [0.3, 1.2], [-0.3, 0.9], [-0.6, 0.3]];
  const hp = stem(1)[10];
  shop.put(p.walnut, cutout(head, 0.6), at(hp.x, hp.y - 0.1, hp.z, yaw - Math.PI / 2));
  for (const sgn of [-1, 1]) {
    const e = new Vector3(hp.x + sgn * 0.32 * cs, hp.y + 0.55, hp.z + 0.6 * cs);
    shop.put(p.brass, ballGeo(0.16, 8), at(e.x, e.y, e.z));
  }
  for (let j = 0; j < 4; j++) {
    const c = W(0, 0, (hp.z - SHIP.z) / cs - 0.2 - j * 0.45);
    shop.put(p.ochre, turn(new Profile([[0, 0.18], [0.55, 0]]), 6, 1), at(c.x, hp.y + 1.0 - j * 0.3, c.z, 0, 1, 1, 1, -0.6));
  }
  // shields along both rails, painted in turn, each with a brass boss
  const shieldPaints = [p.ochre, p.teal, p.cream, p.sage, p.plum];
  for (const sgn of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const v = -6.6 + k * 2.2, t = v / L + 0.5;
      const w = half(t) + 0.12, y = sheer(t) - 0.35;
      const face = W(sgn * w, y, v);
      const disc = turn(new Profile([[0, 0.95], [0.12, 0.95], [0.16, 0.8], [0.2, 0]]), 16, 1);
      shop.put(shieldPaints[(k + (sgn > 0 ? 2 : 0)) % shieldPaints.length], disc, at(face.x, face.y, face.z, yaw, 1, 1, 1, 0, -sgn * Math.PI / 2));
      const boss = W(sgn * (w + 0.18), y, v);
      shop.put(p.brass, ballGeo(0.26, 8), at(boss.x, boss.y, boss.z));
    }
  }
  // the mast, a yard, and a striped sail (cream and ochre) with snow along the yard
  const mf = W(0, 1.6, -0.6);
  shop.put(p.oak, turn(new Profile([[0, 0.32], [10.5, 0.2], [10.8, 0.28]]), 10, 1), at(mf.x, 1.6, mf.z));
  const yardY = 11.4;
  const yd = W(0, yardY, -0.6);
  shop.put(p.walnut, turn(new Profile([[-4.4, 0.16], [0, 0.22], [4.4, 0.16]]), 8, 1), at(yd.x, yardY, yd.z, yaw, 1, 1, 1, 0, Math.PI / 2));
  shop.put(p.cotton, turn(new Profile([[-4.0, 0.0], [-3.6, 0.16], [3.6, 0.16], [4.0, 0]]), 8, 1), at(yd.x, yardY + 0.22, yd.z, yaw, 1, 0.6, 1, 0, Math.PI / 2));
  const stripes = 6, sw = 8 / stripes;
  for (let k = 0; k < stripes; k++) {
    const u = -4 + sw * (k + 0.5);
    const c = W(u, 0, -0.3);
    // the sail bellies forward a little in the middle stripes
    const belly = 0.35 * Math.cos(((k + 0.5) / stripes - 0.5) * Math.PI);
    shop.put(k % 2 ? p.ochre : p.sail, box(sw, 5.4, 0.12), at(c.x + sn * belly, yardY - 5.6, c.z + cs * belly, yaw));
  }
  // oars frozen into the ice, three a side, their blades sunk in an ice lump
  for (const sgn of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const v = -4 + k * 4;
      const a = W(sgn * (half(v / L + 0.5) - 0.1), sheer(v / L + 0.5) - 0.6, v);
      const b = W(sgn * 4.2, 0.1, v + 0.6);
      shop.put(p.maple, tube([a, b], () => 0.12, 6));
    }
  }
  // the ice collar: glossy lumps and cotton drifts all round the waterline, all inside the ship's box
  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * Math.PI * 2;
    const u = Math.cos(ang) * (B / 2 + 0.2), v = Math.sin(ang) * (L / 2 - 0.2);
    const s = 1.0 + hash(i, 511) * 0.8;
    const c = W(Math.max(-SHIP.halfX + s, Math.min(SHIP.halfX - s, u)), 0, v);
    shop.put(i % 3 ? p.icicle : p.cotton, ballGeo(1, 10), at(c.x, 0.05, c.z, hash(i, 512) * 6, s, 0.35 + hash(i, 513) * 0.35, s * 1.2));
  }
}

// ---- the frozen waterfall ---------------------------------------------------------------------------------------------

/** A cliff of stacked lilac and pale toy blocks with snow on every top, and a frozen fall of turned icicle pipes down its front, in its box */
function waterfall(shop: SetShop, p: Paints, height: (x: number, z: number) => number): void {
  const x0 = FALL.x - FALL.halfX + 0.3, z0 = FALL.z - FALL.halfZ + 0.3, z1 = FALL.z + FALL.halfZ - 0.3;
  const y0 = Math.min(height(x0, z0), height(-x0, z0), height(0, z0));
  // columns of blocks: taller toward the middle, the fall notch between them
  const cols = 8, cw = (FALL.halfX * 2 - 0.6) / cols;
  for (let c = 0; c < cols; c++) {
    const cx = x0 + cw * (c + 0.5), mid = Math.abs(cx - FALL.x);
    const courses = Math.max(2, Math.round(6 - mid * 0.35 + (hash(c, 601) - 0.5) * 1.4));
    const notch = mid < 3;
    let y = y0;
    for (let k = 0; k < (notch ? courses - 1 : courses); k++) {
      const h = 1.8 + hash(c * 9 + k, 602) * 0.5;
      const d = (z1 - z0) - (k % 2) * 0.6 - k * 0.25;
      block(shop, (c + k) % 3 === 0 ? p.stoneLight : p.stone, cx + (hash(c * 9 + k, 603) - 0.5) * 0.2, y, (z0 + z1) / 2 + k * 0.12, cw - 0.06, h, d, (hash(c * 9 + k, 604) - 0.5) * 0.08);
      y += h;
    }
    shop.put(p.cotton, ballGeo(1, 10), at(cx, y, (z0 + z1) / 2 + 0.3, hash(c, 605), cw * 0.62, 0.45, (z1 - z0) * 0.42));
  }
  // the fall: icicle pipes hung from the notch's lip down the cliff's front face, longest in the middle, an ice mound at their feet
  const lip = y0 + 4 * 2.05;
  for (let k = 0; k < 11; k++) {
    const x = FALL.x - 2.6 + k * 0.52, len = (lip - y0) * (0.55 + 0.45 * Math.cos(((k - 5) / 6) * Math.PI * 0.5)) + hash(k, 606) * 0.6;
    const z = z0 - 0.05 + hash(k, 607) * 0.25;
    shop.put(p.icicle, turn(new Profile([[0, 0.05], [len * 0.15, 0.26], [len, 0.34]]), 10, 2), at(x, lip - len, z));
  }
  shop.put(p.icicle, ballGeo(1, 14), at(FALL.x, y0, z0 + 0.6, 0, 3.4, 1.1, 0.9));
  shop.put(p.cotton, ballGeo(1, 10), at(FALL.x, lip + 0.2, z0 + 0.8, 0, 3.2, 0.35, 0.9));
}

// ---- the set ---------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "vkwood");
    const p = globePaints(shop);
    const undo = room(shop, GLOBE_DAY);

    // ---- the room: a painted winter sky over snowy hills, the bench
    const painting = paintBackdrop(scene, "vkwood_backdropTex", {
      skyTop: "#4a9ae4", skyLow: "#e2f2ff", cloud: "#ffffff", clouds: 6,
      hills: ["#eef5fc", "#d2e4f4", "#b4cfe8"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { radius: 108, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 50 });
    workbench(shop, p, BENCH_Y);

    // ---- the island's snow: one cotton felt sheet from just inside the lake edge out past the rim, on the bank's height, tucked down onto
    // the globe's walnut ledge at its outer edge
    {
      const rings: Vector3[][] = [];
      const R = 16;
      for (let j = 0; j <= R; j++) {
        rings.push(Array.from({ length: SEG }, (_, i) => {
          const a = (i / SEG) * Math.PI * 2, from = lakeR(a) - 0.6, to = snowR(a);
          const r = from + (to - from) * (j / R) ** 1.25;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          return new Vector3(x, height(x, z) + 0.02, z);
        }));
      }
      // the tuck: a rounded snow edge rolling down to the ledge
      for (const [dr, k] of [[-0.45, 0.75], [-0.15, 0.35], [0.05, 0]] as const) {
        rings.push(Array.from({ length: SEG }, (_, i) => {
          const a = (i / SEG) * Math.PI * 2, r = baseR(a) + dr, x = Math.cos(a) * r, z = Math.sin(a) * r;
          const top = height(Math.cos(a) * snowR(a), Math.sin(a) * snowR(a));
          return new Vector3(x, LEDGE + 0.05 + (top - LEDGE) * k, z);
        }));
      }
      shop.put(p.snow, facing(grid(rings, true), () => [0, 1, 0]), undefined, { pick: true });
    }

    // ---- the pond: a glossy pale ice sheet on the lake's own lobed edge, a frost line round it, fine frost cracks, a few skate loops
    const lakeOut = outline(lakeR);
    shop.put(p.ice, cap(lakeOut, 0.03), undefined, { pick: true });
    {
      const inner = outline((a) => lakeR(a) - 0.55), outer = outline((a) => lakeR(a) + 0.05);
      const g = grid([inner.map(([x, z]) => new Vector3(x, 0.045, z)), outer.map(([x, z]) => new Vector3(x, 0.045, z))], true);
      shop.put(p.frost, facing(g, () => [0, 1, 0]));
    }
    {
      const nx = Math.ceil((LAKE.rx * 2) / CRACK_GRID) + 1, nz = Math.ceil((LAKE.rz * 2) / CRACK_GRID) + 1;
      const node = (i: number, j: number): [number, number] => {
        const k = i * 31 + j;
        return [-LAKE.rx + i * CRACK_GRID + (seeded(k, 61) - 0.5) * CRACK_GRID * 0.6, -LAKE.rz + j * CRACK_GRID + (seeded(k, 62) - 0.5) * CRACK_GRID * 0.6];
      };
      const band = (ax: number, az: number, bx: number, bz: number, k: number) => {
        const mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az);
        const push = (seeded(k, 63) - 0.5) * len * 0.35;
        const kx = mx + (-(bz - az) / len) * push, kz = mz + ((bx - ax) / len) * push;
        for (const [px, pz, qx, qz] of [[ax, az, kx, kz], [kx, kz, bx, bz]]) {
          if (!inLake(px, pz, 1) || !inLake(qx, qz, 1)) continue;
          const l = Math.hypot(qx - px, qz - pz);
          shop.put(p.frost, box(l, 0.01, 0.16), at((px + qx) / 2, 0.035, (pz + qz) / 2, -Math.atan2(qz - pz, qx - px)));
        }
      };
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const [ax, az] = node(i, j), k = i * 31 + j;
        if (i + 1 < nx && seeded(k, 65) > 0.25) band(ax, az, ...node(i + 1, j), k * 2);
        if (j + 1 < nz && seeded(k, 66) > 0.25) band(ax, az, ...node(i, j + 1), k * 2 + 1);
      }
      // skate loops: figure-eights scratched near the shore, thin rings
      for (const [cx, cz, s] of [[22, -24, 1], [-20, -26, 0.9], [28, 20, 1.1], [-8, 26, 0.8]] as const) {
        for (const side of [-1, 1]) {
          const inner = outline(() => 2.6 * s, 32).map(([x, z]): Pt => [cx + side * 2.6 * s + x, cz + z * 0.7]);
          const outer = outline(() => 2.78 * s, 32).map(([x, z]): Pt => [cx + side * 2.6 * s + x, cz + z * 0.7]);
          const g = grid([inner.map(([x, z]) => new Vector3(x, 0.036, z)), outer.map(([x, z]) => new Vector3(x, 0.036, z))], true);
          shop.put(p.frost, facing(g, () => [0, 1, 0]));
        }
      }
    }
    // the plunge pool under the waterfall: a brighter aqua disc laid on the ground
    {
      const pool: Pt[] = outline(() => 1, 40).map(([x, z]) => [FALL.x + x * 6.5, FALL.pool + z * 4]);
      const pts = pool.map(([x, z]) => new Vector3(x, height(x, z) + 0.06, z));
      const c = new Vector3(FALL.x, height(FALL.x, FALL.pool) + 0.06, FALL.pool);
      const g: Geo = { p: [c.x, c.y, c.z, ...pts.flatMap((v) => [v.x, v.y, v.z])], i: [] };
      for (let j = 0; j < pts.length; j++) g.i.push(0, 1 + j, 1 + ((j + 1) % pts.length));
      shop.put(p.pool, facing(g, () => [0, 1, 0]), undefined, { pick: true });
    }

    // ---- the globe's base: a walnut ledge round the island, a brass band, a deep moulded walnut body, a flared foot on the bench
    shop.put(p.walnut, ovalLathe(baseR, [[-0.4, LEDGE], [2.7, LEDGE]], 1));
    shop.put(p.brass, ovalLathe(baseR, [[2.7, LEDGE], [2.95, LEDGE - 0.25], [2.95, LEDGE - 1.5], [2.7, LEDGE - 1.75]], 0));
    shop.put(p.walnut, ovalLathe(baseR, [[2.7, LEDGE - 1.75], [3.3, -2.8], [3.9, -3.8], [4.0, -4.7], [3.5, -5.6], [3.2, -6.2], [3.2, -9.3], [3.6, -9.9], [4.4, -10.5], [4.7, -11.1], [4.7, BENCH_Y]], 0));
    shop.put(p.brass, ovalLathe(baseR, [[3.25, -6.3], [3.38, -6.4], [3.38, -6.75], [3.25, -6.85]], 0));
    shop.put(p.brass, ovalLathe(baseR, [[3.25, -8.75], [3.38, -8.85], [3.38, -9.2], [3.25, -9.3]], 0));
    // the name plaque on the front: a brass oval with a walnut longship and a little snowflake inlaid
    {
      const fz = -(baseR(-Math.PI / 2) + 3.2), py = -7.8;
      const oval: Pt[] = outline(() => 1, 40).map(([x, z]) => [x * 7, z * 1.15]);
      shop.put(p.brass, cutout(oval, 0.3), at(0, py, fz - 0.1));
      const hull: Pt[] = [[-3.6, 0.2], [-2.6, -0.45], [2.6, -0.45], [3.6, 0.2], [3.2, 0.6], [2.4, 0.05], [-2.4, 0.05], [-3.2, 0.6]];
      shop.put(p.walnut, cutout(hull, 0.2), at(-0.6, py - 0.15, fz - 0.3));
      shop.put(p.walnut, box(0.14, 1.3, 0.2), at(-0.6, py - 0.15, fz - 0.3));
      shop.put(p.walnut, cutout([[-0.9, 0], [0.9, 0], [0.7, 0.75], [-0.7, 0.75]], 0.2), at(-0.6, py + 0.35, fz - 0.32));
      for (let k = 0; k < 3; k++) shop.put(p.walnut, box(1.4, 0.16, 0.2), at(4.6, py, fz - 0.3, 0, 1, 1, 1, 0, k * 60 * DEG));
    }

    // ---- the glass dome over the set: seen from outside only (its faces look outward, so a camera inside the globe sees through it)
    {
      const rows: Vector3[][] = [];
      const steps = 14;
      for (let s = 0; s <= steps; s++) {
        const ph = (s / steps) * (Math.PI / 2);
        rows.push(Array.from({ length: 96 }, (_, i) => {
          const a = (i / 96) * Math.PI * 2, r = (baseR(a) + 1.2) * Math.cos(ph);
          return new Vector3(Math.cos(a) * r, LEDGE + DOME_H * Math.sin(ph), Math.sin(a) * r);
        }));
      }
      const shell = facing(grid(rows, true), (x, y, z) => [x, y - LEDGE, z]);
      // both faces: from inside, the glass veils only the bench and the backdrop beyond it, so its edge shows as a bubble round the set
      shop.put(p.glass, shell);
      shop.put(p.glass, flipped(shell));
      // frost on the glass round its foot, both faces: a misted band that shows where the globe's wall stands
      {
        const band: Vector3[][] = [0, 3, 6].map((deg) => Array.from({ length: 96 }, (_, i) => {
          const a = (i / 96) * Math.PI * 2, ph = deg * DEG, r = (baseR(a) + 1.15) * Math.cos(ph);
          return new Vector3(Math.cos(a) * r, LEDGE + 0.6 + (DOME_H - 0.6) * Math.sin(ph),Math.sin(a) * r);
        }));
        const frostBand = facing(grid(band, true), (x, y, z) => [x, y - LEDGE, z]);
        shop.put(p.mist, frostBand);
        shop.put(p.mist, flipped(frostBand));
      }
      // a brass collar where the glass meets the ledge
      shop.put(p.brass, ovalLathe(baseR, [[0.8, LEDGE], [0.8, LEDGE + 0.7], [1.6, LEDGE + 0.7], [1.6, LEDGE]], 0));
      // the globe's snow, hanging in the air as if it had just been shaken: little white balls high over the island
      for (let k = 0; k < 160; k++) {
        const a = hash(k, 801) * Math.PI * 2, y = 13 + hash(k, 802) * 24;
        const reach = baseR(a) * Math.cos(Math.asin(Math.min(1, (y - LEDGE) / DOME_H))) * 0.92;
        const r = reach * Math.sqrt(hash(k, 803));
        shop.put(p.flake, ballGeo(0.14 + hash(k, 804) * 0.16, 6), at(Math.cos(a) * r, y, Math.sin(a) * r));
      }
    }

    // ---- the ship and the waterfall
    longship(shop, p);
    waterfall(shop, p, height);

    // ---- props on every collider the units can reach: pines on the small posts, snowy pebbles on anything bigger
    const near = (cx: number, cz: number, x: number, z: number, d: number) => Math.abs(cx - x) < d && Math.abs(cz - z) < d;
    let t = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      if (!onIsland(x, z, 3)) continue;
      const y = height(x, z);
      if (o.type === "box") {
        if (near(x, z, SHIP.x, SHIP.z, 0.5) || near(x, z, FALL.x, FALL.z, 0.5)) continue;
        // anything else boxed: a snowy stack of toy blocks
        block(shop, p.stoneLight, x, y, z, o.halfX * 2, 1.6, o.halfZ * 2);
        shop.put(p.cotton, box(o.halfX * 2 - 0.2, 0.3, o.halfZ * 2 - 0.2), at(x, y + 1.6, z));
        continue;
      }
      // colliders under the cliff or the hull are already covered by them
      if (Math.abs(x - FALL.x) < FALL.halfX && Math.abs(z - FALL.z) < FALL.halfZ) continue;
      if (Math.abs(x - SHIP.x) < SHIP.halfX && Math.abs(z - SHIP.z) < SHIP.halfZ) continue;
      t++;
      if (o.radius > 1.2) snowPebbles(shop, p, x, y, z, o.radius, 3, 300 + t);
      else snowPine(shop, p, x, y, z, 6 + hash(t, 104) * 3.4, t);
    }
    // a few small drawn pines tucked against the base's rim, outside the rim where no one walks
    for (let k = 0; k < 56; k++) {
      const a = ((k + hash(k, 701) * 0.6) / 56) * Math.PI * 2;
      const r = rimR(a) + 1.2 + hash(k, 702) * Math.max(0.5, snowR(a) - rimR(a) - 3);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x - SHIP.x, z - SHIP.z) < 14 || (Math.abs(x) < 12 && z > 30)) continue;
      // never inside a placement zone
      if ((layout.placementZones ?? layout.zones).some((zn) => Math.abs(x - zn.center.x) < zn.size.x / 2 + 1.5 && Math.abs(z - zn.center.z) < zn.size.z / 2 + 1.5)) continue;
      if (layout.obstacles.some((o) => Math.hypot(o.center.x - x, o.center.z - z) < 2.4)) continue;
      snowPine(shop, p, x, height(x, z), z, 3.2 + hash(k, 703) * 1.8, 900 + k);
    }
    // two cotton snowmen on the front corners of the globe, past the rim and clear of every zone
    for (const [sx, sz, yaw] of [[-44, -40, 0.5], [46, -38, -0.4]] as const) {
      const y = height(sx, sz);
      const balls: [number, number][] = [[1.5, 1.3], [1.1, 3.45], [0.8, 5.15]];
      for (const [r, cy] of balls) shop.put(p.cotton, ballGeo(r, 14), at(sx, y + cy, sz));
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      // a carrot nose (ochre), walnut eyes and buttons, a walnut stovepipe hat with a brass band, a teal scarf
      shop.put(p.ochre, turn(new Profile([[0, 0.16], [0.9, 0]]), 8, 1), at(sx + fx * 0.7, y + 5.1, sz + fz * 0.7, yaw, 1, 1, 1, -Math.PI / 2));
      for (const s of [-1, 1]) {
        shop.put(p.walnut, ballGeo(0.1, 6), at(sx + fx * 0.72 + Math.cos(yaw) * s * 0.28, y + 5.4, sz + fz * 0.72 - Math.sin(yaw) * s * 0.28));
      }
      for (const by of [2.9, 3.5, 4.0]) shop.put(p.walnut, ballGeo(0.12, 6), at(sx + fx * (Math.sqrt(1.1 ** 2 - (by - 3.45) ** 2) + 0.02), y + by, sz + fz * (Math.sqrt(1.1 ** 2 - (by - 3.45) ** 2) + 0.02)));
      shop.put(p.teal, turn(new Profile([[0, 0.86], [0.35, 0.86]]), 14, 1), at(sx, y + 4.3, sz));
      shop.put(p.walnut, turn(new Profile([[0, 0.95], [0.12, 0.95], [0.13, 0.55], [1.2, 0.52], [1.21, 0]]), 14, 1), at(sx, y + 5.75, sz));
      shop.put(p.brass, turn(new Profile([[0, 0.57], [0.25, 0.57]]), 14, 1), at(sx, y + 5.95, sz));
    }

    shop.finish();
    return undo;
  },
};
export default design;
