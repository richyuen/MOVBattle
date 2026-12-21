// Tribal 2, Turned wood: "the sleeping giant". The round field is spring felt on a plywood board; along its right side lies a mountain of big
// glossy river stones heaped up to a peak, and the mountain is a sleeping giant's head: a carved stone face with closed eyes, a heavy brow,
// a big nose blowing a snot bubble and painted cheek stripes looks out over the field, its open snoring mouth is the cave at the mountain's
// foot, a crown of tall painted feathers stands on its head and three wooden Z's rise from it on a brass wire. Old bones lie before the mouth.
// Autumn birches (white dowel trunks, orange and gold turned crowns) ring the field, a stepped wall of toy stone blocks closes the back-left,
// pebble heaps sit along the front and a toy stone-dog shrine stands in its notch at the front of the mountain.
// Layout (kept): the island outline, the massif's bands and foot, the cave mouth, the ledge wall, rim piles, shrine and every collider come
// from map/tabs/tribal_2.ts; the constants and outline functions below are copied from it.
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { plate, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, board, box, cap, cutout, hash, housePaints, paintBackdrop, rgb, room, turn,
  turnedTree, workbench, type Geo, type HousePaints, type Paint, type Pt, type TreeKind,
} from "../set";

// ---- the old builder's shapes -------------------------------------------------------------------------------------
const CAVE = { z: 6, width: 5, height: 4 };
function footX(z: number): number {
  if (z < -16) return 31 + ((-16 - z) / 22) ** 2 * 12;
  if (z > 30) return 31 + ((z - 30) / 14) ** 2 * 10;
  return 31;
}
const MASSIF_PROFILE: Array<[number, number]> = [[-38, 4], [-30, 6], [-20, 9], [-10, 12], [0, 14], [10, 16], [20, 20], [30, 22], [40, 18], [46, 12]];
function massifHeight(z: number): number {
  const p = MASSIF_PROFILE;
  if (z <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    if (z <= p[i][0]) return p[i - 1][1] + ((z - p[i - 1][0]) / (p[i][0] - p[i - 1][0])) * (p[i][1] - p[i - 1][1]);
  }
  return p[p.length - 1][1];
}
const ISLAND = { a: 54, b: 48 };
const rimPower = (c: number) => 2 + Math.max(0, c) ** 2;
function rim(deg: number): [number, number] {
  const t = deg * DEG, c = Math.cos(t), s = Math.sin(t);
  const p = rimPower(c);
  const r = (Math.abs(c / ISLAND.a) ** p + Math.abs(s / ISLAND.b) ** p) ** (-1 / p);
  return [c * r, s * r];
}
function rimR(x: number, z: number): number {
  const [rx, rz] = rim(Math.atan2(z, x) / DEG);
  return Math.hypot(rx, rz);
}
function rimXAt(z: number): number {
  let lo = 0, hi = 70;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (Math.hypot(mid, z) < rimR(mid, z)) lo = mid; else hi = mid;
  }
  return lo;
}
/** The old builder's own variety, so the ledge blocks land where its colliders are */
function seeded(i: number, seed: number): number {
  const raw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}
const SHRINE = { x: 43, z: -29 };
const BENCH_Y = -8;

// ---- helpers ---------------------------------------------------------------------------------------------------------

/** Applies a matrix to a geo's positions (a new geo) */
function xf(g: Geo, m: Matrix): Geo {
  const p: number[] = [];
  const v = new Vector3();
  for (let q = 0; q < g.p.length; q += 3) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v); p.push(v.x, v.y, v.z); }
  return { p, i: g.i.slice(), c: g.c?.slice() };
}

/** A frame whose x, y, z axes are the given (orthonormal) vectors, at `o` */
function frame(x: Vector3, y: Vector3, z: Vector3, o: Vector3): Matrix {
  return Matrix.FromValues(x.x, x.y, x.z, 0, y.x, y.y, y.z, 0, z.x, z.y, z.z, 0, o.x, o.y, o.z, 1);
}

interface Paints extends HousePaints {
  stones: Paint[]; face: Paint; cave: Paint; birch: Paint; autumn: Paint[]; bubble: Paint; teal: Paint; bone: Paint; ink: Paint;
}

function makePaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    stones: [
      shop.paint("riverStone", rgb(0.6, 0.55, 0.5), { rough: 0.3, glow: 0.06 }),
      shop.paint("riverStoneLight", rgb(0.75, 0.7, 0.62), { rough: 0.3, glow: 0.06 }),
      shop.paint("riverStoneDark", rgb(0.46, 0.42, 0.4), { rough: 0.3, glow: 0.06 }),
      shop.paint("sandstone", rgb(0.84, 0.68, 0.48), { rough: 0.3, glow: 0.06 }),
    ],
    face: shop.paint("faceStone", rgb(0.76, 0.69, 0.6), { rough: 0.32, glow: 0.07 }),
    cave: shop.paint("caveDark", rgb(0.05, 0.035, 0.04), { rough: 0.9, glow: 0 }),
    birch: shop.paint("birchDowel", rgb(0.95, 0.93, 0.86), { rough: 0.35, glow: 0.08 }),
    autumn: [
      shop.paint("leafOrange", rgb(0.95, 0.52, 0.14), { rough: 0.22, glow: 0.1 }),
      shop.paint("leafGold", rgb(0.96, 0.76, 0.2), { rough: 0.22, glow: 0.1 }),
      shop.paint("leafAmber", rgb(0.93, 0.62, 0.16), { rough: 0.22, glow: 0.1 }),
    ],
    bubble: shop.paint("snotBubble", rgb(0.86, 0.96, 0.9), { rough: 0.04, glow: 0.25, alpha: 0.55 }),
    teal: shop.paint("tealPaint", rgb(0.16, 0.66, 0.62), { rough: 0.3, glow: 0.08 }),
    bone: shop.paint("bone", rgb(0.93, 0.88, 0.76), { rough: 0.35, glow: 0.1 }),
    ink: shop.paint("ink", rgb(0.08, 0.06, 0.05), { rough: 0.3, glow: 0 }),
  };
}

/** A glossy river stone: a flattened ball turned at random, its foot sunk a little */
function pebble(shop: SetShop, paint: Paint, x: number, y: number, z: number, d: number, seed: number, squash = 0.8): void {
  const r = d / 2;
  const sx = 1 + (hash(seed, 7) - 0.5) * 0.3, sz = 1 + (hash(seed, 9) - 0.5) * 0.3, sy = squash + hash(seed, 8) * 0.15;
  shop.put(paint, ballGeo(1, 12), at(x, y, z, hash(seed, 11) * Math.PI * 2, r * sx, r * sy, r * sz, (hash(seed, 10) - 0.5) * 0.5, (hash(seed, 12) - 0.5) * 0.5));
}

/** An autumn birch: a white dowel trunk with walnut marks and an orange or gold turned crown on a round maple foot */
function birch(shop: SetShop, p: Paints, x: number, z: number, h: number, seed: number): void {
  const kinds: TreeKind[] = ["lollipop", "pear", "lollipop", "poplar"];
  const leaf = hash(seed, 61) < 0.22 ? p.leafLight : p.autumn[Math.floor(hash(seed, 62) * p.autumn.length)];
  const kind = kinds[Math.floor(hash(seed, 63) * kinds.length)];
  turnedTree(shop, { ...p, walnut: p.birch }, kind, x, 0, z, h, leaf, seed);
  for (const f of [0.1, 0.17, 0.24]) {
    if (kind === "poplar" && f > 0.2) continue;
    shop.put(p.walnut, turn(new Profile([[0, h * 0.033], [h * 0.012, h * 0.033]]), 10, 1), at(x, h * f, z));
  }
}

// ---- the giant's face ---------------------------------------------------------------------------------------------

/** The face's frame: local x runs across the face (to the giant's left), y up, z out of the face toward the field */
const FACE_YAW = -112 * DEG;
const FACE_O = new Vector3(33.0, 0, CAVE.z);
const FACE = at(FACE_O.x, 0, FACE_O.z, FACE_YAW);
const onFace = (x: number, y: number, z: number, ry = 0, s = 1, sy = s, sz = s, rx = 0, rz = 0) => at(x, y, z, ry, s, sy, sz, rx, rz).multiply(FACE);

function giantFace(shop: SetShop, p: Paints): void {
  // the head: a thick stone slab cut to a broad face, the cave mouth notched out of its foot
  const head: Pt[] = [[-2.6, 0], [-5.6, 0], [-7.6, 2.5], [-9.1, 6], [-9.7, 10], [-9.2, 13.6], [-7.2, 16], [-3.8, 17.3], [0, 17.7], [3.8, 17.3], [7.2, 16], [9.2, 13.6], [9.7, 10], [9.1, 6], [7.6, 2.5], [5.6, 0], [2.6, 0]];
  for (let j = 1; j < 12; j++) { const a = (j / 12) * Math.PI; head.push([Math.cos(a) * 2.6, Math.sin(a) * 4.3]); }
  shop.put(p.face, xf(plate(head, 3.6, 0.7), onFace(0, 0, -1.8)));
  // the cave behind the mouth: dark all the way back
  shop.put(p.cave, box(5.4, 4.5, 5), onFace(0, 0, -2.8));
  // lips round the mouth: a fat oak roll
  const lip: Vector3[] = [];
  for (let j = 0; j <= 16; j++) { const a = (j / 16) * Math.PI; lip.push(new Vector3(Math.cos(a) * 3.05, Math.sin(a) * 4.75, 0.15)); }
  shop.put(p.terracotta, xf(tube(lip, () => 0.5, 10), FACE));
  // two teeth hanging in the mouth
  for (const s of [-1, 1]) shop.put(p.bone, turn(new Profile([[0, 0], [1.1, 0.42], [1.25, 0.4]]), 10, 2), onFace(s * 1.05, 3.0, 0.1));
  // the brow: a heavy rounded ridge right across
  const brow: Vector3[] = [];
  for (let j = 0; j <= 12; j++) { const t = j / 12 - 0.5; brow.push(new Vector3(t * 16.5, 12.7 + Math.cos(t * Math.PI) * 0.6 - Math.abs(t) * 0.8, 0.2)); }
  shop.put(p.stones[2], xf(tube(brow, (t) => 0.75 + 0.35 * Math.sin(t * Math.PI), 10, 0), FACE));
  // closed eyes: heavy lids with a walnut lash line curving down (fast asleep), little lashes
  for (const s of [-1, 1]) {
    const cx = s * 4.4;
    shop.put(p.face, ballGeo(1, 14), onFace(cx, 10.6, 0, 0, 2.3, 1.4, 0.7));
    const lash: Vector3[] = [];
    for (let j = 0; j <= 10; j++) { const t = j / 10 - 0.5; lash.push(new Vector3(cx + t * 4.2, 10.0 - Math.cos(t * Math.PI) * 0.7, 0.62 - Math.abs(t) * 0.5)); }
    shop.put(p.walnut, xf(tube(lash, () => 0.24, 8), FACE));
    for (const t of [-0.3, 0, 0.3]) {
      shop.put(p.walnut, xf(turn(new Profile([[0, 0.11], [0.8, 0.05]]), 6, 1), Matrix.RotationZ(Math.PI + t * 0.9).multiply(Matrix.Translation(cx + t * 4.2, 10.0 - Math.cos(t * Math.PI) * 0.7, 0.62 - Math.abs(t) * 0.5)).multiply(FACE)));
    }
  }
  // the nose: a big round lump with two dark nostrils, a snot bubble swelling from one
  shop.put(p.face, ballGeo(1, 16), onFace(0, 7.3, 0.4, 0, 1.6, 2.3, 1.9));
  shop.put(p.face, ballGeo(1, 12), onFace(0, 5.9, 0.9, 0, 2.1, 0.9, 1.5));
  for (const s of [-1, 1]) shop.put(p.ink, ballGeo(0.34, 8), onFace(s * 0.75, 5.3, 2.1, 0, 1, 0.7, 1));
  shop.put(p.bubble, ballGeo(1.25, 18), onFace(-0.95, 4.6, 3.1));
  // cheek paint: three slanted stripes a side, ochre, cream and teal
  const stripes = [p.ochre, p.cream, p.teal];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    shop.put(stripes[k], box(3.2, 0.5, 0.12), onFace(s * (6.0 + k * 0.1), 7.6 - k * 1.0, 0.02 + k * 0.01, 0, 1, 1, 1, 0, s * 0.25));
  }
  // a white chin stripe
  shop.put(p.cream, box(0.6, 0.12, 2.0), onFace(0, 0.04, 0.2));
}

/** The feather crown on the giant's head: a band and a ring of tall painted feathers leaning out, walnut tips */
function featherCrown(shop: SetShop, p: Paints): void {
  const C = new Vector3(0, 15.6, -5.6), RU = 8.6, RW = 6.2;
  const band: Vector3[] = [];
  for (let j = 0; j <= 40; j++) { const a = (j / 40) * Math.PI * 2; band.push(new Vector3(C.x + Math.cos(a) * RU, C.y, C.z + Math.sin(a) * RW)); }
  shop.put(p.ochre, xf(tube(band, () => 0.7, 10), FACE));
  const L = 10.5, W = 1.35;
  const quill: Pt[] = [];
  for (let j = 0; j <= 12; j++) { const t = j / 12; quill.push([W * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.6 * (1 - t * 0.25), t * L]); }
  quill.push([0, L * 1.04]);
  for (let j = 12; j >= 0; j--) { const t = j / 12; quill.push([-W * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.6 * (1 - t * 0.25), t * L]); }
  const body = cutout(quill, 0.3);
  const tip = cutout(quill.filter(([, y]) => y >= L * 0.72).map(([x, y]): Pt => [x * 1.06, y]), 0.42);
  const colours = [p.cream, p.ochre, p.teal, p.terracotta, p.cream, p.sage];
  const n = 15;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + 0.1;
    const out = new Vector3(Math.cos(a), 0, Math.sin(a) * (RU / RW));
    out.normalize();
    const tilt = 22 * DEG + hash(k, 71) * 8 * DEG;
    const yAxis = new Vector3(out.x * Math.sin(tilt), Math.cos(tilt), out.z * Math.sin(tilt));
    const xAxis = new Vector3(-out.z, 0, out.x);
    const zAxis = Vector3.Cross(xAxis, yAxis).normalize();
    const base = new Vector3(C.x + Math.cos(a) * RU, C.y - 0.6, C.z + Math.sin(a) * RW);
    const m = frame(xAxis, yAxis, zAxis, base).multiply(FACE);
    const s = 0.85 + hash(k, 72) * 0.3;
    shop.put(colours[k % colours.length], xf(body, Matrix.Scaling(s, s, 1).multiply(m)));
    shop.put(p.walnut, xf(tip, Matrix.Scaling(s, s, 1).multiply(m)));
  }
}

/** Snoring: a bent brass wire rising off the back of the head with three wooden Z's along it, growing as they go */
function snore(shop: SetShop, p: Paints): void {
  const path = [new Vector3(2, 16, -8), new Vector3(4, 21, -9.5), new Vector3(7, 25, -10), new Vector3(11, 28.5, -9.5), new Vector3(15, 31, -9)];
  shop.put(p.brass, xf(tube(path, () => 0.14, 6, 24), FACE));
  const zee = (s: number): Pt[] => [[-1 * s, 1 * s], [1 * s, 1 * s], [1 * s, 0.62 * s], [-0.35 * s, -0.62 * s], [1 * s, -0.62 * s], [1 * s, -1 * s], [-1 * s, -1 * s], [-1 * s, -0.62 * s], [0.35 * s, 0.62 * s], [-1 * s, 0.62 * s]];
  [[1, 1.0, p.cream], [2, 1.5, p.ochre], [4, 2.1, p.cream]].forEach(([i, s, paint]) => {
    const c = path[i as number];
    shop.put(paint as Paint, cutout(zee(s as number), 0.45), at(c.x, c.y + (s as number) * 1.05, c.z, 0, 1, 1, 1, 0, -0.15).multiply(FACE));
  });
}

// ---- the mountain -------------------------------------------------------------------------------------------------

function mountain(shop: SetShop, p: Paints): void {
  const faceBand = (z: number) => Math.abs(z - CAVE.z) < 10.5;
  // the peak: a cairn of five stones, 20 m across at its foot
  [[20, 5.5], [16, 12.5], [12, 18.5], [9, 23.5], [6, 27]].forEach(([d, y], i) => {
    pebble(shop, p.stones[i % 2 ? 1 : 0], 41 + (hash(i, 13) - 0.5) * 3, y, 25 + (hash(i, 14) - 0.5) * 3, d, 900 + i, 0.8);
  });
  let band = 0;
  for (let z = -38; z <= 46; z += 5) {
    band++;
    const x0 = footX(z), x1 = rimXAt(z) * 0.96;
    if (x1 - x0 < 3) continue;
    const n = Math.max(2, Math.min(4, Math.round((x1 - x0) / 5)));
    for (let j = 0; j < n; j++) {
      const k = band * 10 + j;
      const frac = (j + 0.5) / n;
      const zz = z + (hash(k, 2) - 0.5) * 2.5;
      // behind the face the head's crown is lower, so the feathers stand clear
      let h = massifHeight(zz) * (0.55 + 0.45 * frac) * (0.9 + hash(k, 6) * 0.2);
      if (faceBand(zz)) { if (j === 0) continue; h = Math.min(h, 15.5); }
      let d = Math.min(12, Math.max(6, ((x1 - x0) / n) * 1.6, h * 0.55));
      const x = j === 0 ? x0 + d * 0.45 : x0 + frac * (x1 - x0) + (hash(k, 1) - 0.5) * 1.5;
      if (Math.hypot(x - SHRINE.x, zz - SHRINE.z) < 7) continue;
      let y = d * 0.3, s = 0;
      while (y < h) {
        const kk = k * 7 + s;
        pebble(shop, p.stones[Math.floor(hash(kk, 3) * 4)], x + (hash(kk, 15) - 0.5) * 2, y, zz + (hash(kk, 16) - 0.5) * 2, d, kk);
        y += d * 0.55;
        d = Math.max(4, d * 0.8);
        s++;
      }
    }
  }
}

/** The ledge wall at the back-left rim: the old builder's two tiers of blocks, as toy stone blocks, small birches on some tops */
function ledgeWall(shop: SetShop, p: Paints): void {
  const tiers = [{ at: 0.94, h0: 4, h1: 5.5, deep: 4, birchEvery: 4 }, { at: 0.975, h0: 8, h1: 10, deep: 3, birchEvery: 3 }];
  const chalk = [p.stones[1], p.stones[3], p.stones[0], p.cream];
  tiers.forEach((tier, t) => {
    let i = 0;
    for (let deg = 85 + t * 2; deg <= 210; deg += 4, i++) {
      const k = t * 100 + i;
      const d = deg + (seeded(k, 71) - 0.5) * 1.5;
      const [rx, rz] = rim(d);
      const cx = rx * tier.at, cz = rz * tier.at;
      const along = 6 + seeded(k, 72) * 2, high = tier.h0 + seeded(k, 73) * (tier.h1 - tier.h0);
      const yaw = -d * DEG - Math.PI / 2;
      block(shop, chalk[(i + t) % chalk.length], cx, -0.2, cz, along, high + 0.2, tier.deep, yaw);
      if (i % tier.birchEvery === 1) birchOn(shop, p, cx, high, cz, 4.5 + hash(k, 79) * 2, k + 700);
    }
  });
}

/** A small birch standing on a block top at height y */
function birchOn(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, seed: number): void {
  const leaf = p.autumn[Math.floor(hash(seed, 62) * p.autumn.length)];
  turnedTree(shop, { ...p, walnut: p.birch }, hash(seed, 63) > 0.5 ? "lollipop" : "pear", x, y, z, h, leaf, seed);
}

/** The stone-dog shrine: two turned stone steps, a gate of posts and a lintel facing the field, two seated toy dogs before it */
function shrine(shop: SetShop, p: Paints): void {
  const { x, z } = SHRINE;
  const face = Math.atan2(-z, -x), fx = Math.cos(face), fz = Math.sin(face), sx = -fz, sz = fx;
  shop.put(p.cream, turn(new Profile([[0, 3.2], [0.35, 3.2], [0.36, 2.4], [0.7, 2.4], [0.71, 0]]), 24, 1), at(x, 0, z));
  const yaw = -face + Math.PI / 2;
  for (const s of [-1, 1]) shop.put(p.terracotta, turn(new Profile([[0, 0.32], [2.6, 0.26], [2.7, 0.34]]), 12, 1), at(x + sx * s * 1.6, 0.7, z + sz * s * 1.6));
  shop.put(p.walnut, box(4.6, 0.4, 0.6), at(x, 3.4, z, yaw));
  shop.put(p.terracotta, box(3.6, 0.3, 0.5), at(x, 2.95, z, yaw));
  for (const s of [-1, 1]) {
    const dx = x + fx * 3.6 + sx * s * 2.1, dz = z + fz * 3.6 + sz * s * 2.1;
    const put = (paint: Paint, g: Geo, f: number, side: number, y: number, sc: [number, number, number] = [1, 1, 1]) =>
      shop.put(paint, g, at(dx + fx * f + sx * side, y, dz + fz * f + sz * side, yaw, sc[0], sc[1], sc[2]));
    block(shop, p.walnut, dx, 0, dz, 1.3, 0.7, 1.7, yaw);
    put(p.cream, ballGeo(1, 12), -0.3, 0, 1.2, [0.6, 0.48, 0.72]);
    put(p.cream, ballGeo(1, 12), 0.25, 0, 1.75, [0.45, 0.7, 0.42]);
    put(p.cream, ballGeo(0.42, 12), 0.45, 0, 2.55);
    put(p.cream, box(0.3, 0.26, 0.42), 0.85, 0, 2.35);
    put(p.ink, ballGeo(0.08, 6), 0.8, 0.16, 2.68);
    put(p.ink, ballGeo(0.08, 6), 0.8, -0.16, 2.68);
    for (const e of [-0.22, 0.22]) put(p.ochre, turn(new Profile([[0, 0.13], [0.35, 0]]), 6, 1), 0.4, e, 2.85);
  }
}

// ---- the build ---------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, old }) {
    const shop = new SetShop(scene, "t2wood");
    const p = makePaints(shop);
    const undo = room(shop, WORKSHOP_DAY);

    const painting = paintBackdrop(scene, "t2wood_backdropTex", {
      skyTop: "#4aa8e8", skyLow: "#dcf2ff", cloud: "#ffffff", clouds: 6,
      hills: ["#f0c060", "#e09a3c", "#8cc04c"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { radius: 92, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 40 });
    workbench(shop, p, BENCH_Y);

    // the board: spring felt on thick plywood cut to the island's round outline
    const outline: Pt[] = Array.from({ length: 144 }, (_, k) => rim((k / 144) * 360));
    const [top, edge] = board(outline, 0, BENCH_Y, 0.9);
    // the field: a light, matt spring felt (the house meadow was dark and loud enough to swallow both armies at a distance)
    const field = shop.paint("t2Field", rgb(0.54, 0.72, 0.35), { rough: 1, texture: p.felt, tile: 3.5, glow: 0.08 });
    const buttercup = shop.paint("t2Buttercup", rgb(0.67, 0.8, 0.4), { rough: 1, texture: p.felt, tile: 3.5, glow: 0.08 });
    for (const q of [field, buttercup]) q.mat.roughness = 0.9;
    shop.put(field, top, undefined, { pick: true });
    shop.put(p.ply, edge);
    // felt daisies sewn flat on the field in loose drifts: a cream petal star with an ochre button, never more than a few together
    {
      const petals: Pt[] = Array.from({ length: 20 }, (_, j): Pt => { const a = (j / 20) * Math.PI * 2, r = j % 2 ? 0.32 : 0.62; return [Math.cos(a) * r, Math.sin(a) * r]; });
      const button: Pt[] = Array.from({ length: 10 }, (_, j): Pt => { const a = (j / 10) * Math.PI * 2; return [Math.cos(a) * 0.24, Math.sin(a) * 0.24]; });
      for (let c = 0; c < 26; c++) {
        const cx = -44 + hash(c, 61) * 72, cz = -40 + hash(c, 62) * 80;
        for (let k = 0; k < 4; k++) {
          const x = cx + (hash(c * 5 + k, 63) - 0.5) * 4, z = cz + (hash(c * 5 + k, 64) - 0.5) * 4;
          if (Math.hypot(x, z) > rimR(x, z) - 4 || x > footX(z) - 2) continue;
          const m = at(x, 0.035, z, hash(c * 5 + k, 65) * 3, 0.8 + hash(c * 5 + k, 66) * 0.5);
          shop.put(p.cream, cap(petals, 0), m);
          shop.put(p.ochre, cap(button, 0.012), m);
        }
      }
    }
    // appliqué: buttercup patches over the open field, a sand apron fanning out of the cave mouth
    for (let k = 0; k < 14; k++) {
      const x = -40 + hash(k, 41) * 66, z = -36 + hash(k, 42) * 72, r = 2.5 + hash(k, 43) * 4;
      if (Math.hypot(x, z) + r > rimR(x, z) - 6 || x > footX(z) - r - 1) continue;
      const blob: Pt[] = [];
      for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2, e = r * (1 + 0.18 * Math.sin(a * 3 + k) + 0.1 * Math.sin(a * 5 + k * 2)); blob.push([x + Math.cos(a) * e, z + Math.sin(a) * e * 0.8]); }
      shop.put(buttercup, cap(blob, 0.03), undefined, { pick: true });
    }
    const apron: Pt[] = [];
    for (let j = 0; j <= 16; j++) { const a = Math.PI / 2 + (j / 16) * Math.PI, e = 1 + 0.12 * Math.sin(j * 1.7); apron.push([31.5 + Math.cos(a) * 9 * e, CAVE.z + Math.sin(a) * 11 * e]); }
    shop.put(p.sand, cap(apron, 0.04), undefined, { pick: true });
    // flat stepping slabs and old bones before the mouth (flat on the felt: units walk over them)
    for (let k = 0; k < 8; k++) {
      const x = 30 - hash(k, 51) * 7, z = CAVE.z + (hash(k, 52) - 0.5) * 12, r = 0.8 + hash(k, 53) * 0.7;
      shop.put(p.stones[1], turn(new Profile([[0, r], [0.12, r * 0.94]]), 7, 1), at(x, 0.02, z, hash(k, 54) * 3, 1, 1, 0.7));
    }
    const boneGeo = turn(new Profile([[-0.6, 0], [-0.58, 0.13], [-0.45, 0.15], [-0.36, 0.08], [0.36, 0.08], [0.45, 0.15], [0.58, 0.13], [0.6, 0]]), 8, 2);
    for (let k = 0; k < 9; k++) {
      const x = 30.5 - hash(k, 55) * 6, z = CAVE.z + (hash(k, 56) - 0.5) * 11;
      shop.put(p.bone, boneGeo, at(x, 0.12, z, hash(k, 57) * Math.PI, 1, 1, 1, Math.PI / 2));
    }
    shop.put(p.bone, ballGeo(0.4, 12), at(27.6, 0.3, CAVE.z - 2.6, 0.4, 1, 0.85, 1.15));
    shop.put(p.ink, ballGeo(0.09, 6), at(27.3, 0.36, CAVE.z - 2.9));

    // the mountain, the giant's face, his crown and his snore
    mountain(shop, p);
    giantFace(shop, p);
    featherCrown(shop, p);
    snore(shop, p);
    ledgeWall(shop, p);
    shrine(shop, p);

    // a prop on every reachable collider
    const boxes = layout.obstacles.filter((o) => o.type === "box");
    const inBox = (x: number, z: number) => boxes.some((o) => o.type === "box" && Math.abs(x - o.center.x) <= o.halfX + 0.5 && Math.abs(z - o.center.z) <= o.halfZ + 0.5);
    const named = old.filter((m) => !m.parent).map((m) => { m.computeWorldMatrix(true); const q = m.getAbsolutePosition(); return { name: m.name, x: q.x, z: q.z }; });
    const nameAt = (x: number, z: number) => named.find((m) => Math.hypot(m.x - x, m.z - z) < 0.6)?.name ?? "";
    let k = 0;
    for (const o of layout.obstacles) {
      if (o.type !== "cylinder") continue;
      const { x, z } = o.center, r = o.radius;
      k++;
      if (inBox(x, z) || Math.hypot(x, z) > rimR(x, z) + 0.5) continue;
      if (Math.abs(r - 3.2) < 0.01) continue; // the ledge wall's blocks
      if (Math.abs(r - 2.6) < 0.01 && Math.hypot(x - SHRINE.x, z - SHRINE.z) < 0.5) continue; // the shrine
      const name = nameAt(x, z);
      if (Math.abs(r - 2.8) < 0.01) {
        // a heap of river stones by the front rim
        const n = 3 + Math.floor(hash(k, 81) * 3);
        for (let b = 0; b < n; b++) {
          const d = 2.4 + hash(k * 10 + b, 83) * 2.4, a = hash(k * 10 + b, 87) * Math.PI * 2, off = b === 0 ? 0 : 1.4 + hash(k * 10 + b, 88) * 1.2;
          pebble(shop, p.stones[(b + k) % 4], x + Math.cos(a) * off, d * 0.32 + (b === n - 1 && n > 3 ? d * 0.45 : 0), z + Math.sin(a) * off, d, k * 10 + b, 0.75);
        }
        continue;
      }
      if (name === "trunk" || (r < 0.8 && name !== "boulder" && name !== "wallStone" && name !== "hayBale" && name !== "stump")) {
        birch(shop, p, x, z, 6 + hash(k, 91) * 3, k);
      } else if (name === "hayBale") {
        shop.put(p.ochre, turn(new Profile([[-r, r * 0.9], [-r * 0.9, r], [r * 0.9, r], [r, r * 0.9]]), 16, 2), at(x, r * 0.9, z, hash(k, 92) * 3, 1, 1, 1, Math.PI / 2));
      } else if (name === "stump") {
        shop.put(p.oak, turn(new Profile([[0, r * 1.05], [r * 0.9, r * 0.95], [r, r * 0.9]]), 14, 1), at(x, 0, z));
        shop.put(p.maple, turn(new Profile([[0, r * 0.88], [0.02, r * 0.88]]), 14, 1), at(x, r, z));
      } else {
        // field stones: a cluster of glossy river stones the collider's size
        pebble(shop, p.stones[k % 4], x, r * 0.3, z, r * 1.9, k, 0.6);
        pebble(shop, p.stones[(k + 1) % 4], x + r * 0.7, r * 0.18, z - r * 0.5, r * 0.9, k + 500, 0.6);
      }
    }
    shop.finish();
    return undo;
  },
};
export default design;
