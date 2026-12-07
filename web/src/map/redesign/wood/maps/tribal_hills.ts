// Tribal Hills, Turned wood: "the meadow on the tortoise's back". The whole field is the flat top of a giant wooden toy tortoise standing on
// the workbench: a spring-green felt meadow laid over its shell, the shell's plates stitched into the felt as faint seams, and the shell's sides
// below painted in honey-and-walnut scutes down to a rolled rim. Its friendly turned head with big eyes and a feathered headband looks out of
// the left end, four stumpy legs stand on the bench and a little tail pokes out the right end. On its back is a tribal camp: painted tipis on
// little felt hillocks, carved totem poles, clay pots, palisades of lashed stakes, river-stone cairns, and groves of turned trees round the edge.
// Layout (kept): the colliders (hills, boulders, walls, bales, stumps, trees) come from TribalSandboxMapBuilder in map/mapBuilder.ts; the map is
// flat (no height field) and the placement zones are the rectangle x +-54, z +-48, all of which the meadow covers.
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, cap, cutout, hash, housePaints, paintBackdrop, rgb, room, turn, workbench,
  type Geo, type HousePaints, type Paint, type Pt,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------
const HILLS: Array<[number, number]> = [[-40, 30], [40, -30], [-35, -25], [35, 25]];
const BOULDERS: Array<[number, number]> = [
  [-15, 15], [18, -12], [-25, -8], [28, 10], [0, 20], [5, -18], [-45, 5], [45, -5], [-45, 31], [45, -31], [-43, -34], [43, 34],
];
const BALES: Array<[number, number]> = [[24, -27], [26.6, -25.6], [-25, 27.5], [-27.6, 26], [38, -14], [-38, 14]];
const STUMPS: Array<[number, number]> = [[-33, 9], [33, -9], [-9, -30], [9, 31]];
const FIELD_TREES: Array<[number, number]> = [[-30, 18], [30, -18], [-20, -30], [20, 30]];
const WALL_R = 0.62;

// ---- the tortoise ---------------------------------------------------------------------------------------------------
/** The meadow on its back: a rounded rectangle that holds the placement rectangle (x +-54, z +-48) with room to spare */
const TOP = { hx: 57, hz: 51, r: 10 };
/** The shell's side: how far out and down it curves from the meadow's edge */
const SHELL = { d: 10, h: 8 };
const BENCH_Y = -17;
/** The glossy rim bead round the felt: how far out it reaches and the height its outer foot meets the shell's side at */
const BEAD_D = 3, BEAD_Y = 0.5;

interface Edge { x: number; z: number; nx: number; nz: number; s: number }

/** Points round the rounded rectangle, anticlockwise from above, with outward normals and the distance along the edge */
function edgeLoop(step: number): Edge[] {
  const { hx, hz, r } = TOP;
  const out: Edge[] = [];
  let s = 0;
  const push = (x: number, z: number, nx: number, nz: number) => {
    const last = out[out.length - 1];
    if (last) s += Math.hypot(x - last.x, z - last.z);
    out.push({ x, z, nx, nz, s });
  };
  const straight = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let k = 0; k < n; k++) push(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n, nx, nz);
  };
  const arc = (cx: number, cz: number, a0: number) => {
    const n = Math.max(4, Math.round((r * Math.PI) / 2 / step));
    for (let k = 0; k < n; k++) {
      const a = a0 + ((Math.PI / 2) * k) / n;
      push(cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a));
    }
  };
  straight(hx, -hz + r, hx, hz - r, 1, 0);
  arc(hx - r, hz - r, 0);
  straight(hx - r, hz, -hx + r, hz, 0, 1);
  arc(-hx + r, hz - r, Math.PI / 2);
  straight(-hx, hz - r, -hx, -hz + r, -1, 0);
  arc(-hx + r, -hz + r, Math.PI);
  straight(-hx + r, -hz, hx - r, -hz, 0, -1);
  arc(hx - r, -hz + r, Math.PI * 1.5);
  return out;
}

const offsetPts = (loop: Edge[], d: number): Pt[] => loop.map((e) => [e.x + e.nx * d, e.z + e.nz * d]);

/** Places a part built up +y so its +y runs along `dir` from `from` */
function along(from: Vector3, dir: Vector3, scale = 1): Matrix {
  const d = dir.normalizeToNew();
  const side = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = Vector3.Cross(side, d).normalize(), w = Vector3.Cross(u, d).normalize();
  return Matrix.Scaling(scale, 1, scale).multiply(Matrix.FromValues(u.x, u.y, u.z, 0, d.x, d.y, d.z, 0, w.x, w.y, w.z, 0, from.x, from.y, from.z, 1));
}

/** Thin flat strips gathered into one geo, all facing up (the seams stitched into the felt) */
class Strips {
  p: number[] = [];
  i: number[] = [];
  seg(ax: number, az: number, bx: number, bz: number, w: number, y: number): void {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * w, nz = (dx / l) * w;
    const base = this.p.length / 3;
    this.p.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz, ax - nx, y, az - nz);
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  line(pts: Pt[], w: number, y: number, closed = false): void {
    for (let k = 0; k < pts.length - (closed ? 0 : 1); k++) {
      const a = pts[k], b = pts[(k + 1) % pts.length];
      // a hair of overlap at every joint so the stitch line has no notches
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, e = w * 0.8;
      this.seg(a[0] - (dx / l) * e, a[1] - (dz / l) * e, b[0] + (dx / l) * e, b[1] + (dz / l) * e, w, y);
    }
  }
  geo(): Geo {
    // each quad on its own, flipped to face up where it does not
    const out: Geo = { p: this.p, i: [] };
    for (let q = 0; q < this.i.length; q += 3) {
      const [a, b, c] = [this.i[q], this.i[q + 1], this.i[q + 2]];
      const ux = this.p[b * 3] - this.p[a * 3], uz = this.p[b * 3 + 2] - this.p[a * 3 + 2];
      const vx = this.p[c * 3] - this.p[a * 3], vz = this.p[c * 3 + 2] - this.p[a * 3 + 2];
      // y of the normal (u x v) = uz*vx - ux*vz
      if (uz * vx - ux * vz >= 0) out.i.push(a, b, c);
      else out.i.push(a, c, b);
    }
    // all wound alike now; let the lathe's own test pick which way is up
    return facing(out, () => [0, 1, 0]);
  }
}

// ---- paints ---------------------------------------------------------------------------------------------------------

interface Paints extends HousePaints {
  skinFold: Paint; grass: Paint; grassEdge: Paint; grassSide: Paint; marginFelt: Paint; seam: Paint; seamPale: Paint; mossPad: Paint; lip: Paint; shell: Paint; skin: Paint; nail: Paint; eyeWhite: Paint; ink: Paint;
  canvas: Paint; terra: Paint; teal: Paint; ochreP: Paint; cord: Paint; feather: Paint; clay: Paint;
  granite: Paint; slate: Paint; sandstone: Paint; hillock: Paint;
  spring: Paint; amberLeaf: Paint; goldLeaf: Paint; pineGreen: Paint;
}

function meadowPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    grass: shop.paint("backMeadow", rgb(0.5, 0.71, 0.3), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    grassEdge: shop.paint("backMeadowEdge", rgb(0.62, 0.8, 0.34), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    grassSide: shop.paint("backMeadowSide", rgb(0.56, 0.76, 0.3), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    marginFelt: shop.paint("backMeadowMargin", rgb(0.44, 0.66, 0.27), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    seam: shop.paint("plateSeam", rgb(0.86, 0.7, 0.4), { rough: 0.8, texture: h.felt, tile: 2, glow: 0.08 }),
    mossPad: shop.paint("mossPad", rgb(0.36, 0.56, 0.22), { rough: 1, texture: h.felt, tile: 2.5, glow: 0.07 }),
    seamPale: shop.paint("plateSeamPale", rgb(0.86, 0.9, 0.66), { rough: 0.8, texture: h.felt, tile: 2, glow: 0.1 }),
    lip: shop.paint("shellLip", rgb(1, 1, 1), { rough: 0.22, glow: 0.05 }),
    shell: shop.paint("shellPaint", rgb(1, 1, 1), { rough: 0.35, texture: h.grain, tile: 7, glow: 0.06 }),
    skin: shop.paint("tortoiseSkin", rgb(0.46, 0.66, 0.2), { rough: 0.3, grain: 0.15, glow: 0.05 }),
    skinFold: shop.paint("tortoiseFold", rgb(0.34, 0.52, 0.16), { rough: 0.3, glow: 0.04 }),
    nail: shop.paint("toenail", rgb(0.95, 0.88, 0.7), { rough: 0.3, glow: 0.08 }),
    eyeWhite: shop.paint("eyeWhite", rgb(0.98, 0.97, 0.93), { rough: 0.2, glow: 0.15 }),
    ink: shop.paint("ink", rgb(0.1, 0.07, 0.05), { rough: 0.2, glow: 0 }),
    canvas: shop.paint("tipiCanvas", rgb(0.96, 0.9, 0.74), { rough: 0.6, texture: h.felt, tile: 2, glow: 0.1 }),
    terra: shop.paint("terraBand", rgb(0.82, 0.42, 0.24), { rough: 0.4, glow: 0.08 }),
    teal: shop.paint("tealBand", rgb(0.18, 0.62, 0.58), { rough: 0.4, glow: 0.08 }),
    ochreP: shop.paint("ochreBand", rgb(0.95, 0.7, 0.24), { rough: 0.4, glow: 0.08 }),
    cord: shop.paint("cord", rgb(0.95, 0.9, 0.76), { rough: 0.6, glow: 0.1 }),
    feather: shop.paint("feather", rgb(0.98, 0.96, 0.9), { rough: 0.5, glow: 0.15 }),
    clay: shop.paint("clayPot", rgb(0.8, 0.5, 0.3), { rough: 0.45, grain: 0.15, glow: 0.07 }),
    granite: shop.paint("granite", rgb(0.66, 0.63, 0.6), { rough: 0.22, glow: 0.06 }),
    slate: shop.paint("slate", rgb(0.38, 0.4, 0.45), { rough: 0.2, glow: 0.06 }),
    sandstone: shop.paint("sandstone", rgb(0.9, 0.7, 0.46), { rough: 0.22, glow: 0.07 }),
    hillock: shop.paint("hillock", rgb(0.42, 0.66, 0.26), { rough: 1, texture: h.felt, tile: 2.5, glow: 0.08 }),
    spring: shop.paint("springLeaf", rgb(0.5, 0.78, 0.24), { rough: 0.22, glow: 0.09 }),
    amberLeaf: shop.paint("amberLeaf", rgb(0.98, 0.62, 0.16), { rough: 0.22, glow: 0.1 }),
    goldLeaf: shop.paint("goldLeaf", rgb(0.98, 0.84, 0.28), { rough: 0.22, glow: 0.1 }),
    pineGreen: shop.paint("pineGreen", rgb(0.2, 0.44, 0.24), { rough: 0.22, glow: 0.08 }),
  };
}

// ---- props ------------------------------------------------------------------------------------------------------------

const PEBBLE = new Profile([[0, 0], [0.05, 0.72], [0.22, 0.97], [0.5, 1], [0.78, 0.82], [0.94, 0.48], [1, 0]]);
const pebbleGeo = turn(PEBBLE, 20, 3);

/** A turned tree on a maple foot: crown shapes [height, radius] in crown units */
const CROWNS: Record<string, Pt[]> = {
  lollipop: [[0, 0], [0.12, 0.62], [0.5, 1], [0.88, 0.62], [1, 0]],
  pear: [[0, 0], [0.12, 0.7], [0.4, 0.95], [0.7, 0.62], [0.9, 0.36], [1, 0]],
  poplar: [[0, 0], [0.1, 0.42], [0.45, 0.52], [0.85, 0.32], [1, 0]],
  egg: [[0, 0], [0.1, 0.55], [0.35, 0.9], [0.65, 0.85], [0.9, 0.45], [1, 0]],
};

function tree(shop: SetShop, p: Paints, kind: string, x: number, y: number, z: number, h: number, leaf: Paint, seed: number): void {
  const yaw = hash(seed, 5) * Math.PI * 2, lean = (hash(seed, 4) - 0.5) * 0.08;
  shop.put(p.maple, turn(new Profile([[0, h * 0.1], [h * 0.025, h * 0.105], [h * 0.04, h * 0.08], [h * 0.05, 0]]), 12, 1), at(x, y, z, yaw));
  if (kind === "pine") {
    shop.put(p.walnut, turn(new Profile([[0, h * 0.03], [h * 0.22, h * 0.026]]), 8, 1), at(x, y + h * 0.03, z));
    const r = h * 0.28, ch = h * 0.8;
    const tiers: Pt[] = [[0, r * 0.1], [0.02, r], [0.3, r * 0.14], [0.31, r * 0.8], [0.58, r * 0.12], [0.59, r * 0.6], [0.84, r * 0.1], [0.86, r * 0.36], [1, 0]];
    shop.put(leaf, turn(new Profile(tiers.map(([t, rr]) => [t * ch, rr] as Pt)), 14, 1), at(x, y + h * 0.18, z, yaw));
    return;
  }
  if (kind === "bush") {
    // a low broad shrub sat right on the felt: neighbours overlap into one tidy hedge-like grove
    shop.put(leaf, turn(new Profile([[0, h * 0.55], [0.15, h * 0.66], [0.5, h * 0.66], [0.85, h * 0.42], [1, 0]].map(([t, rr]) => [t * h * 0.62, rr] as Pt)), 14, 2), at(x, y - 0.05, z, yaw));
    return;
  }
  const trunkH = h * (kind === "poplar" ? 0.24 : 0.36), crownH = h * 0.6, crownR = h * (kind === "poplar" ? 0.3 : 0.25) * (0.9 + hash(seed, 3) * 0.2);
  shop.put(p.walnut, turn(new Profile([[0, h * 0.032], [trunkH * 0.5, h * 0.027], [trunkH + h * 0.05, h * 0.028]]), 8, 1), at(x, y + h * 0.03, z, yaw, 1, 1, 1, lean));
  const top = y + h * 0.03 + trunkH, cx = x - Math.sin(lean) * trunkH;
  shop.put(leaf, turn(new Profile(CROWNS[kind].map(([t, rr]) => [t * crownH, rr * crownR] as Pt)), 16, 2), at(cx, top, z, yaw, 1, 1, 1, lean));
  shop.put(p.brass, turn(new Profile([[-h * 0.012, h * 0.045], [h * 0.012, h * 0.045]]), 10, 1), at(cx, top, z, yaw, 1, 1, 1, lean));
}

/** A painted tipi on a little felt hillock, the whole as wide as the hill's collider */
function hillTipi(shop: SetShop, p: Paints, x: number, z: number, r: number, seed: number): void {
  const R = r + 0.35, mh = 1.3;
  shop.put(p.hillock, turn(new Profile([[0, R], [mh * 0.35, R * 0.93], [mh * 0.8, R * 0.7], [mh, 0]]), 24, 3), at(x, -0.05, z, hash(seed, 1) * 6));
  const base = mh * 0.72, tr = r * 0.78, th = r * 2.6;
  const yaw = Math.atan2(-x, -z); // the door looks toward the middle of the field
  const rAt = (y: number) => tr * (1 - y / th);
  shop.put(p.canvas, turn(new Profile([[0, tr], [th * 0.05, rAt(th * 0.05)], [th, 0]]), 16, 1), at(x, base, z, yaw));
  // painted bands round the cover: a terracotta band low down, a teal one higher, an ochre one near the smoke flap
  const band = (paint: Paint, y0: number, y1: number) =>
    shop.put(paint, turn(new Profile([[y0, rAt(y0) + 0.05], [y1, rAt(y1) + 0.05]]), 16, 1), at(x, base, z, yaw));
  band(p.terra, th * 0.12, th * 0.2);
  band(p.teal, th * 0.32, th * 0.37);
  band(p.ochreP, th * 0.5, th * 0.54);
  // the poles crossing out of the top
  for (let k = 0; k < 5; k++) {
    const a = yaw + (k / 5) * Math.PI * 2 + 0.3;
    const lo = new Vector3(x + Math.sin(a) * tr * 0.25, base + th * 0.72, z + Math.cos(a) * tr * 0.25);
    const hi = new Vector3(x - Math.sin(a) * tr * 0.18, base + th * 1.12, z - Math.cos(a) * tr * 0.18);
    shop.put(p.walnut, tube([lo, hi], () => 0.07, 5));
  }
  // the door: a dark flap on the side facing the field
  const door: Pt[] = [[-tr * 0.32, 0], [tr * 0.32, 0], [0, th * 0.34]];
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  shop.put(p.walnut, cutout(door, 0.08), at(x + dx * (tr * 0.9 - 0.02), base + 0.02, z + dz * (tr * 0.9 - 0.02), yaw, 1, 1, 1, -Math.atan2(tr, th) * 0.98));
}

/** A carved totem pole on the stump's spot, a beaked bird on top with its wings out, facing the field */
function totem(shop: SetShop, p: Paints, x: number, z: number, r: number, seed: number): void {
  const yaw = Math.atan2(-x, -z);
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const tiers: Array<[Paint, number]> = [[p.teal, 1.3], [p.ochreP, 1.1], [p.terra, 1.2], [p.teal, 1.0]];
  let y = 0;
  tiers.forEach(([paint, th], k) => {
    const rr = r * (1 - k * 0.04);
    shop.put(paint, turn(new Profile([[0, rr * 0.92], [th * 0.15, rr], [th * 0.8, rr * 0.96], [th, rr * 0.86]]), 14, 2), at(x, y, z, yaw));
    // two eyes on each face, a walnut ball in a cream ring
    const ey = y + th * 0.6;
    for (const side of [-1, 1]) {
      const ex = x + fx * rr * 0.92 + fz * side * rr * 0.4, ez = z + fz * rr * 0.92 - fx * side * rr * 0.4;
      shop.put(p.feather, ballGeo(rr * 0.24, 8), at(ex, ey, ez));
      shop.put(p.ink, ballGeo(rr * 0.13, 8), at(ex + fx * rr * 0.13, ey, ez + fz * rr * 0.13));
    }
    y += th;
  });
  // the beak and the wings
  shop.put(p.ochreP, turn(new Profile([[0, r * 0.32], [r * 1.0, 0]]), 10, 1), along(new Vector3(x + fx * r * 0.7, y - 0.45, z + fz * r * 0.7), new Vector3(fx, -0.35, fz)));
  const wing: Pt[] = [[0, 0], [1.6, 0.5], [2.2, 1.3], [1.5, 1.0], [0.9, 1.1], [0, 0.6]];
  for (const side of [-1, 1]) {
    const w = wing.map(([a, b]): Pt => [a * side, b]);
    shop.put(p.terra, cutout(w, 0.14), at(x + fz * side * r * 0.85, y - 0.9, z - fx * side * r * 0.85, yaw));
  }
  shop.put(p.walnut, turn(new Profile([[0, r * 0.9], [0.3, r * 0.6], [0.45, 0]]), 14, 1), at(x, y, z));
  void seed;
}

/** A clay pot where a hay bale stood: a fat turned pot with a cream zigzag band and a dark mouth */
function pot(shop: SetShop, p: Paints, x: number, z: number, r: number, seed: number): void {
  const h = 1.7 + hash(seed, 2) * 0.4;
  const f = new Profile([[0, r * 0.55], [h * 0.1, r * 0.82], [h * 0.45, r * 1.0], [h * 0.8, r * 0.7], [h * 0.9, r * 0.55], [h, r * 0.66]]);
  shop.put(p.clay, turn(f, 18, 2), at(x, 0, z, hash(seed, 1) * 6));
  shop.put(p.ink, cap(Array.from({ length: 14 }, (_, j): Pt => [x + Math.cos((j / 14) * Math.PI * 2) * r * 0.55, z + Math.sin((j / 14) * Math.PI * 2) * r * 0.55]), h - 0.05));
  // the painted band: cream triangles round the belly
  const n = 10, y0 = h * 0.42, y1 = h * 0.62;
  for (let j = 0; j < n; j++) {
    const a0 = (j / n) * Math.PI * 2, a1 = ((j + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
    const rr = f.r((y0 + y1) / 2) + 0.03;
    const pts = [new Vector3(x + Math.sin(a0) * rr, y0, z + Math.cos(a0) * rr), new Vector3(x + Math.sin(a1) * rr, y0, z + Math.cos(a1) * rr), new Vector3(x + Math.sin(am) * rr, y1, z + Math.cos(am) * rr)];
    shop.put(p.feather, facing({ p: pts.flatMap((v) => [v.x, v.y, v.z]), i: [0, 1, 2] }, (px, _y, pz) => [px - x, 0, pz - z]));
  }
}

/** A river-stone cairn where a boulder heap stood */
function cairn(shop: SetShop, p: Paints, x: number, z: number, r: number, seed: number): void {
  const stones = [p.granite, p.slate, p.sandstone];
  const yaw = hash(seed, 1) * 6;
  shop.put(stones[seed % 3], pebbleGeo, at(x, -0.1, z, yaw, r * 1.02, r * 0.9, r * 0.85));
  // two smaller ones leaning on its flanks and one on top
  for (let j = 0; j < 2; j++) {
    const a = yaw + j * 2.6 + 0.8, rr = r * (0.45 + hash(seed, 3 + j) * 0.12);
    shop.put(stones[(seed + 1 + j) % 3], pebbleGeo, at(x + Math.cos(a) * r * 0.62, -0.05, z + Math.sin(a) * r * 0.55, a, rr, rr * 1.1, rr * 0.9));
  }
  const tr = r * 0.48;
  shop.put(stones[(seed + 2) % 3], pebbleGeo, at(x + (hash(seed, 6) - 0.5) * r * 0.2, r * 0.82, z, yaw + 1, tr, tr * 0.9, tr * 0.85, 0, (hash(seed, 7) - 0.5) * 0.2));
}

// ---- the design -------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout }) {
    const shop = new SetShop(scene, "thwood");
    const p = meadowPaints(shop);
    const undo = room(shop, WORKSHOP_DAY);

    // ---- the room: a sky-blue painted backdrop of rolling green hills, the bench
    const painting = paintBackdrop(scene, "thwood_backdropTex", {
      skyTop: "#3f9fe8", skyLow: "#e2f3ff", cloud: "#ffffff", clouds: 7,
      hills: ["#b6e08a", "#86cc5e", "#5fb046"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { radius: 112, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 44 });
    workbench(shop, p, BENCH_Y);

    // ---- the meadow on its back: the flat felt top, a lighter band round its edge, the shell's plates stitched in as seams
    const loop = edgeLoop(1.0);
    const outer = offsetPts(loop, 0);
    shop.put(p.grass, cap(outer, 0), undefined, { pick: true });
    const MARGIN = 6;
    const inner = offsetPts(loop, -MARGIN);
    shop.put(p.marginFelt, cap([...outer, outer[0], inner[0], ...inner.slice().reverse()], 0.045));
    // the side plates either side of the middle row: felt patches in two greens, alternating
    const HZI = TOP.hz - MARGIN, HXI = TOP.hx - MARGIN;
    const zigX = [-HXI, -35, -19, 0, 19, 35, HXI], zigZ = [9, 14, 10, 14, 10, 14, 9];
    const zigAt = (x: number) => {
      for (let j = 0; j < zigX.length - 1; j++) if (x <= zigX[j + 1]) return zigZ[j] + ((zigZ[j + 1] - zigZ[j]) * (x - zigX[j])) / (zigX[j + 1] - zigX[j]);
      return zigZ[zigZ.length - 1];
    };
    const DIV: Array<[number, number]> = [[-HXI, -HXI], [-35, -38], [0, 0], [35, 38], [HXI, HXI]];
    for (const side of [-1, 1]) {
      for (let j = 0; j < DIV.length - 1; j++) {
        const [a0, a1] = DIV[j], [b0, b1] = DIV[j + 1];
        const poly: Pt[] = [];
        for (let s = 0; s <= 8; s++) { const x = a0 + ((b0 - a0) * s) / 8; poly.push([x, zigAt(x) * side]); }
        // round the outer corners of the end plates to the inner edge's corner
        const corner = (x: number) => Math.abs(x) >= HXI - 0.01;
        if (corner(b1)) poly.push([b1, (HZI - 4) * side], [b1 - Math.sign(b1) * 1.2, (HZI - 1.2) * side], [b1 - Math.sign(b1) * 4, HZI * side]);
        else poly.push([b1, HZI * side]);
        if (corner(a1)) poly.push([a1 - Math.sign(a1) * 4, HZI * side], [a1 - Math.sign(a1) * 1.2, (HZI - 1.2) * side], [a1, (HZI - 4) * side]);
        else poly.push([a1, HZI * side]);
        shop.put((j + (side > 0 ? 0 : 1)) % 2 ? p.grassEdge : p.grassSide, cap(poly, 0.04));
      }
    }
    const seams = new Strips();
    const SY = 0.06, SW = 0.3;
    seams.line(inner, SW, SY, true);
    // short dividers across the edge band every ~11 m: the marginal plates
    const per = loop[loop.length - 1].s;
    const nMarg = Math.round(per / 11);
    for (let k = 0; k < nMarg; k++) {
      const e = loop[Math.round((k / nMarg) * loop.length) % loop.length];
      seams.line([[e.x - e.nx * MARGIN, e.z - e.nz * MARGIN], [e.x - e.nx * 0.4, e.z - e.nz * 0.4]], SW, SY);
    }
    // the dividers between the side plates
    for (const side of [-1, 1]) {
      for (const [x0, x1] of [[-35, -38], [0, 0], [35, 38]]) seams.line([[x0, 14 * side], [x1, HZI * side]], SW, SY);
    }
    shop.put(p.seam, seams.geo());
    // the middle row's seams, where the armies meet: thinner and pale, so a figure never stands on a dark line
    const midSeams = new Strips();
    for (const side of [-1, 1]) midSeams.line(zigX.map((x, j) => [x, zigZ[j] * side] as Pt), 0.14, SY);
    for (const x of [-19, 19]) midSeams.line([[x, -10], [x * 1.04, 0], [x, 10]], 0.14, SY);
    shop.put(p.seamPale, midSeams.geo());

    // ---- the shell's sides: honey scutes with walnut seams, curving out and down to a rolled rim
    {
      const T = [0, 0.04, 0.12, 0.21, 0.31, 0.41, 0.5, 0.57, 0.6, 0.64, 0.72, 0.8, 0.88, 0.95, 1];
      const yOf = (t: number) => -SHELL.h * t ** 1.7, dOf = (t: number) => SHELL.d * t;
      const COSTAL = 14, MARGINAL = 34;
      const seamC = rgb(0.28, 0.14, 0.05), rimC = rgb(0.36, 0.19, 0.08);
      const heart = rgb(0.98, 0.76, 0.32), border = rgb(0.72, 0.42, 0.15);
      const g: Geo = { p: [], i: [], c: [] };
      const quad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3, col: Color3) => {
        const base = g.p.length / 3;
        g.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
        for (let q = 0; q < 4; q++) g.c!.push(col.r, col.g, col.b, 1);
        const f = facing({ p: g.p.slice(base * 3), i: [0, 1, 2, 0, 2, 3] }, (x, _y, z) => [x, 0.4, z]);
        g.i.push(...f.i.map((q) => q + base));
      };
      // the sides start just outside the raised rim bead
      const pt = (e: Edge, t: number) => new Vector3(e.x + e.nx * (BEAD_D + dOf(t)), BEAD_Y + yOf(t), e.z + e.nz * (BEAD_D + dOf(t)));
      // ---- the rim bead: a glossy domed row of marginal scutes standing a little proud of the felt all round, dark grooves between them
      {
        const B: Array<[number, number]> = [[0, -0.05], [0.12, 0.7], [0.55, 1.2], [1.3, 1.45], [2.1, 1.3], [2.7, 0.95], [BEAD_D, BEAD_Y]];
        const nB = Math.round(per / 11);
        const amber = rgb(0.8, 0.42, 0.1), honey = rgb(0.96, 0.62, 0.18), groove = rgb(0.22, 0.1, 0.03);
        const bead: Geo = { p: [], i: [], c: [] };
        const segLen = per / nB;
        const bq = (a: Vector3, b: Vector3, c: Vector3, d: Vector3, col: Color3, ref: [number, number, number]) => {
          const base = bead.p.length / 3;
          bead.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
          for (let q = 0; q < 4; q++) bead.c!.push(col.r, col.g, col.b, 1);
          const f = facing({ p: bead.p.slice(base * 3), i: [0, 1, 2, 0, 2, 3] }, () => ref);
          bead.i.push(...f.i.map((q) => q + base));
        };
        const uOf = (s: number) => ((s / segLen) % 1 + 1) % 1;
        // each scute domes up between its grooves
        const bp = (e: Edge, s: number, k: number) => {
          const u = uOf(s), dome = Math.sin(Math.PI * u) ** 0.5;
          const [d, y] = B[k], inner = k === 0 || k === B.length - 1;
          return new Vector3(e.x + e.nx * d, inner ? y : y * (0.55 + 0.45 * dome), e.z + e.nz * d);
        };
        for (let j = 0; j < loop.length; j++) {
          const e0 = loop[j], e1 = loop[(j + 1) % loop.length];
          const s0 = e0.s, s1 = j + 1 < loop.length ? e1.s : per;
          const um = uOf((s0 + s1) / 2), distG = Math.min(um, 1 - um) * segLen;
          for (let k = 0; k < B.length - 1; k++) {
            const col = distG < 0.5 ? groove : k >= 2 && k <= 3 ? honey : amber;
            bq(bp(e0, s0, k), bp(e1, s1, k), bp(e1, s1, k + 1), bp(e0, s0, k + 1), col, k === 0 ? [-e0.nx, 0.2, -e0.nz] : [e0.nx * 0.5, 1, e0.nz * 0.5]);
          }
        }
        shop.put(p.lip, bead);
      }
      const seamW = 0.55;
      for (let j = 0; j < loop.length; j++) {
        const e0 = loop[j], e1 = loop[(j + 1) % loop.length];
        const sMid = (e0.s + (j + 1 < loop.length ? e1.s : per)) / 2;
        for (let r = 0; r < T.length - 1; r++) {
          const t0 = T[r], t1 = T[r + 1], tm = (t0 + t1) / 2;
          let col: Color3;
          if (r === 0) col = rimC;
          else if (t0 >= 0.57 && t1 <= 0.6001) col = seamC;
          else {
            const upper = tm < 0.58;
            const n = upper ? COSTAL : MARGINAL;
            // the upper plates are offset half a plate from the lower ones, as on a real shell
            const u = ((sMid / per) * n + (upper ? 0.5 : 0)) % 1;
            const along = Math.min(u, 1 - u) * (per / n);
            if (along < seamW) col = seamC;
            else {
              // each plate's heart is light honey, darkening to its border in growth rings
              const across = upper ? Math.min(tm - 0.04, 0.57 - tm) / 0.27 : Math.min(tm - 0.6, 1 - tm) / 0.2;
              const k = Math.min(1, Math.min(along / (per / n / 2), across));
              const ringy = 0.92 + 0.08 * Math.cos(k * Math.PI * 5);
              col = Color3Lerp(border, heart, k ** 0.8).scale(ringy);
            }
          }
          quad(pt(e0, t0), pt(e1, t0), pt(e1, t1), pt(e0, t1), col);
        }
      }
      shop.put(p.shell, g);
      // the rolled rim and the pale plastron underneath
      const rim: Vector3[][] = [[], [], [], []];
      const D = SHELL.d + BEAD_D, H = SHELL.h - BEAD_Y;
      const lip: Array<[number, number]> = [[D, -H], [D + 0.5, -H - 0.6], [D - 0.3, -H - 1.4], [D - 2.5, -H - 1.6]];
      for (const e of loop) lip.forEach(([d, y], k) => rim[k].push(new Vector3(e.x + e.nx * d, y, e.z + e.nz * d)));
      const rows = rim.map((row) => row);
      const lipGeo: Geo = { p: [], i: [] };
      for (const row of rows) for (const v of row) lipGeo.p.push(v.x, v.y, v.z);
      const w = loop.length;
      for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < w; b++) {
        const c = (b + 1) % w, e = a * w, f = e + w;
        lipGeo.i.push(e + b, f + b, e + c, e + c, f + b, f + c);
      }
      shop.put(p.walnut, facing(lipGeo, (x, _y, z) => [x, 0, z]));
      shop.put(p.nail, cap(offsetPts(loop, D - 2.5), -H - 1.6, true));
    }

    // ---- the legs: four stumpy turned legs splayed out to the bench, three pale toenails on each foot
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      // splayed out past the shell's ends, so the feet stand on the bench beside it where the high camera sees them
      const top = new Vector3(sx * 52, -SHELL.h - 1.5, sz * 36), foot = new Vector3(sx * 74, BENCH_Y, sz * 45);
      const dir = top.subtract(foot), len = dir.length();
      shop.put(p.skin, turn(new Profile([[0, 6.2], [0.8, 6.0], [2.2, 5.0], [len * 0.55, 4.6], [len + 1, 5.4]]), 22, 2), along(foot, dir));
      const out = new Vector3(sx, 0, sz * 0.45).normalize();
      for (const k of [-1, 0, 1]) {
        const a = Math.atan2(out.z, out.x) + k * 0.45;
        shop.put(p.nail, ballGeo(1, 10), at(foot.x + Math.cos(a) * 5.6, BENCH_Y + 0.6, foot.z + Math.sin(a) * 5.6, -a, 1.3, 0.9, 1.1));
      }
    }

    // ---- the head: out of the left end, on a thick neck, big eyes and a smile, a beaded headband with two feathers
    {
      // out of the back-left corner of the shell, craned round to look over the field at whoever is at the bench
      // a thick neck out from under the shell's rolled rim, bending up to the head; a collar of skin folds where it leaves the shell
      const hc = new Vector3(-66.5, 8, 61);
      const neckPath = [new Vector3(-52, -8.5, 46), new Vector3(-59, -9.2, 53), new Vector3(-64.5, -6.5, 58.5), new Vector3(-66.6, -0.5, 60.8), new Vector3(-66.6, 5.5, 61)];
      shop.put(p.skin, tube(neckPath, (t) => 5.2 - t * 1.0, 18, 4));
      for (const [k, r] of [[1.7, 6.0], [2.05, 5.6]] as const) {
        const a = neckPath[Math.floor(k)], b = neckPath[Math.min(neckPath.length - 1, Math.floor(k) + 1)], f = k % 1;
        const c = Vector3.Lerp(a, b, f), d = b.subtract(a);
        shop.put(p.skinFold, turn(new Profile([[-0.5, r * 0.96], [0, r], [0.5, r * 0.96]]), 20, 1), along(c, d));
      }
      const HX = 6.6, HY = 5.8, HZ = 6.6;
      shop.put(p.skin, ballGeo(1, 22), at(hc.x, hc.y, hc.z, 0, HX, HY, HZ));
      // the face turns out to the front-left, toward the cameras
      const fd = new Vector3(-0.62, 0, -0.78).normalize(), sd = new Vector3(-fd.z, 0, fd.x), up = new Vector3(0, 1, 0);
      const onHead = (v: Vector3, out = 1) => { const n = v.normalizeToNew(); return new Vector3(hc.x + n.x * HX * out, hc.y + n.y * HY * out, hc.z + n.z * HZ * out); };
      for (const side of [-1, 1]) {
        const v = fd.scale(0.8).add(up.scale(0.5)).add(sd.scale(side * 0.42));
        const eye = onHead(v, 0.86), n = v.normalizeToNew();
        shop.put(p.eyeWhite, ballGeo(2.0, 14), at(eye.x, eye.y, eye.z));
        const pupil = eye.add(n.scale(1.45)).add(fd.scale(0.25));
        shop.put(p.ink, ballGeo(1.05, 12), at(pupil.x, pupil.y, pupil.z));
        const glint = pupil.add(n.scale(0.85)).add(up.scale(0.4));
        shop.put(p.feather, ballGeo(0.32, 8), at(glint.x, glint.y, glint.z));
      }
      // the smile, a walnut cord round the snout
      const smile: Vector3[] = [];
      for (let k = 0; k <= 10; k++) {
        const a = -0.8 + (k / 10) * 1.6;
        const v = fd.scale(Math.cos(a)).add(sd.scale(Math.sin(a))).add(up.scale(-0.22 - 0.16 * Math.cos(a * 1.8)));
        smile.push(onHead(v, 0.99));
      }
      shop.put(p.ink, tube(smile, () => 0.22, 6, 3));
      // the headband: teal with ochre beads, round the top of the head
      const by = HY * 0.62, bx = HX * Math.sqrt(1 - 0.62 ** 2), bz = HZ * Math.sqrt(1 - 0.62 ** 2);
      shop.put(p.teal, turn(new Profile([[-0.55, 1.04], [0.55, 1.04]]), 28, 1), at(hc.x, hc.y + by, hc.z, 0, bx, 1, bz));
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        shop.put(p.ochreP, ballGeo(0.32, 8), at(hc.x + Math.cos(a) * bx * 1.07, hc.y + by, hc.z + Math.sin(a) * bz * 1.07));
      }
      // two feathers standing up out of the back of the band
      const featherOut: Pt[] = [];
      for (let j = 0; j <= 10; j++) { const t = j / 10; featherOut.push([Math.sin(t * Math.PI) * 0.9 * (1 - t * 0.3), t * 6]); }
      for (let j = 10; j >= 0; j--) { const t = j / 10; featherOut.push([-Math.sin(t * Math.PI) * 0.9 * (1 - t * 0.3), t * 6]); }
      const tip: Pt[] = featherOut.filter(([, y]) => y >= 4.2).map(([a, y]): Pt => [a * 1.08, y]);
      for (const [dz, tilt] of [[-1.1, 0.22], [1.1, -0.18]]) {
        const fx = hc.x - fd.x * bx * 0.6 + sd.x * dz, fz = hc.z - fd.z * bz * 0.6 + sd.z * dz, fy = hc.y + by - 0.2, ry = Math.atan2(fd.x, fd.z);
        shop.put(p.feather, cutout(featherOut, 0.12), at(fx, fy, fz, ry, 1, 1, 1, 0, tilt));
        shop.put(p.terra, cutout(tip, 0.16), at(fx, fy, fz, ry, 1, 1, 1, 0, tilt));
      }
    }

    // ---- the tail: a little turned point out of the right end
    {
      const t0 = new Vector3(TOP.hx + SHELL.d, -SHELL.h + 1, 0);
      shop.put(p.skin, turn(new Profile([[0, 3.4], [3, 2.6], [7, 1.2], [9, 0]]), 18, 2), along(t0, new Vector3(1, -0.3, 0.12)));
    }

    // ---- name the colliders and put a prop on each
    const near = (o: Obstacle, list: Array<[number, number]>, d = 0.3) => list.some(([x, z]) => Math.hypot(o.center.x - x, o.center.z - z) < d);
    const onTop = (x: number, z: number) => Math.abs(x) < TOP.hx && Math.abs(z) < TOP.hz;
    const ring: Obstacle[] = [];
    const walls: Obstacle[] = [];
    let k = 0;
    for (const o of layout.obstacles) {
      k++;
      const { x, z } = o.center;
      if (!onTop(x, z)) continue; // the far ridges stand off the set
      const r = o.type === "cylinder" ? o.radius : Math.max(o.halfX, o.halfZ);
      if (near(o, HILLS)) hillTipi(shop, p, x, z, r, k);
      else if (near(o, BOULDERS)) cairn(shop, p, x, z, r, k);
      else if (near(o, BALES)) pot(shop, p, x, z, r, k);
      else if (near(o, STUMPS) && Math.abs(r - WALL_R) > 0.01) totem(shop, p, x, z, r, k);
      else if (Math.abs(r - WALL_R) < 0.005) walls.push(o);
      else if (near(o, FIELD_TREES)) tree(shop, p, "pear", x, 0, z, 8 + hash(k, 3) * 1.5, [p.spring, p.amberLeaf, p.leafLight, p.goldLeaf][FIELD_TREES.findIndex(([a, b]) => Math.hypot(a - x, b - z) < 0.3)], k);
      else ring.push(o);
    }

    // ---- the palisades: lashed stakes on every wall stone, cord rails between neighbours
    walls.forEach((o, j) => {
      const { x, z } = o.center;
      const h = 1.9 + hash(j, 31) * 0.8;
      shop.put(j % 3 === 1 ? p.maple : p.oak, turn(new Profile([[0, 0.5], [0.15, 0.54], [h - 0.7, 0.48], [h, 0]]), 10, 1), at(x, 0, z, hash(j, 32) * 6, 1, 1, 1, (hash(j, 33) - 0.5) * 0.08, (hash(j, 34) - 0.5) * 0.08));
    });
    for (let a = 0; a < walls.length; a++) for (let b = a + 1; b < walls.length; b++) {
      const A = walls[a].center, B = walls[b].center;
      if (Math.hypot(A.x - B.x, A.z - B.z) > 1.5) continue;
      for (const y of [0.75, 1.45]) shop.put(p.cord, tube([new Vector3(A.x, y, A.z), new Vector3(B.x, y, B.z)], () => 0.07, 5));
    }

    // ---- the groves round the edge: the ring of trees cut into groves of one kind each, tallest in the middle of each grove, low shrubs between
    const GROVES: Array<{ kind: string; leaves: Paint[]; h: number }> = [
      { kind: "pine", leaves: [p.pineGreen, p.leafDark], h: 7.5 },
      { kind: "lollipop", leaves: [p.spring, p.leafLight], h: 6 },
      { kind: "bush", leaves: [p.leafOlive, p.spring, p.leafDark], h: 2.4 },
      { kind: "pear", leaves: [p.amberLeaf, p.goldLeaf, p.spring], h: 6.5 },
      { kind: "poplar", leaves: [p.leafLight, p.spring], h: 8 },
      { kind: "bush", leaves: [p.spring, p.leafOlive], h: 2.2 },
      { kind: "egg", leaves: [p.goldLeaf, p.leafLight, p.amberLeaf], h: 6 },
    ];
    const SECTOR = 16;
    ring.forEach((o, t) => {
      const { x, z } = o.center;
      const deg = ((Math.atan2(z / 36, x / 42) / DEG) + 360) % 360;
      const sector = Math.floor(deg / SECTOR), u = (deg / SECTOR) % 1;
      const grove = GROVES[(sector * 3 + (hash(sector, 41) > 0.6 ? 1 : 0)) % GROVES.length];
      const front = deg > 220 && deg < 320; // the camera side stays low
      const bump = 0.72 + 0.42 * Math.sin(u * Math.PI);
      const h = grove.h * bump * (0.85 + hash(t, 42) * 0.3) * (front && grove.kind !== "bush" ? 0.72 : 1);
      if (grove.kind === "bush") {
        // a shrub grove: one green per grove, low broad shrubs that run together, on a pad of moss felt
        tree(shop, p, "bush", x, 0, z, 1.9 + hash(t, 44) * 0.5, grove.leaves[sector % grove.leaves.length], 900 + t);
        shop.put(p.mossPad, cap(Array.from({ length: 16 }, (_, j): Pt => [x + Math.cos((j / 16) * Math.PI * 2) * 2.3, z + Math.sin((j / 16) * Math.PI * 2) * 2.3]), 0.09));
        return;
      }
      tree(shop, p, grove.kind, x, 0, z, Math.max(h, 3.4), grove.leaves[Math.floor(hash(t, 43) * grove.leaves.length)], 900 + t);
    });

    // the tortoise stands outside the room's haze: opaque, full colour, never fogged pale
    const clear = new Set([p.skin, p.skinFold, p.eyeWhite, p.ink, p.teal, p.ochreP, p.feather, p.terra, p.nail, p.lip, p.shell, p.walnut].map((q) => q.mat));
    for (const mesh of shop.finish()) {
      if (!clear.has(mesh.material as never)) continue;
      mesh.applyFog = false;
      mesh.hasVertexAlpha = false;
      mesh.visibility = 1;
    }
    for (const q of [p.skin, p.skinFold]) { q.mat.alpha = 1; q.mat.transparencyMode = 0; }
    return undo;
  },
};
export default design;

function Color3Lerp(a: Color3, b: Color3, t: number): Color3 {
  return rgb(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
}
