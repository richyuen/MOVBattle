// Spooky 2, Turned wood: "the pumpkin-carving bench at night". The square island is a thick plywood board on the workbench, dressed in
// charcoal felt with mushroom-felt terraces; the two fog canals are poured smoky resin with cotton-wool mist spilling out of their mouths and
// dripping down the board's edge; a giant carved pumpkin lantern glows on a stack of turned walnut discs, little gourds and pumpkins lie about
// the field, candles burn on the stumps, black-lacquered peg trees ring the board, toy headstones stand in rows, and the two side paths are
// buried under heaps of curly lathe shavings. A painted night backdrop with a moon behind; a warm candle-lamp key so both armies read.
// Layout (kept): the outline, terraces, bridges and stairs, canals, court, loop path, shrine, torii and every collider come from
// map/tabs/spooky_2.ts; each prop is placed on a collider of the layout, standing at the layout's own ground height.
import { Matrix, Vector3, type PBRMetallicRoughnessMaterial } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, grid } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  workbench, type Geo, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

const BENCH_Y = -8;
/** The island outline (the rim with every cut taken out), from the old builder */
const OUTLINE: Pt[] = [
  [-42, -48], [42, -48], [42, -36], [54, -36], [54, -17], [47.5, -17], [47.5, -7], [54, -7], [54, 7], [47.5, 7], [47.5, 17],
  [54, 17], [54, 30], [36, 30], [36, 48], [-42, 48], [-42, 36], [-54, 36], [-54, 17], [-47.5, 17], [-47.5, 7], [-54, 7],
  [-54, -7], [-47.5, -7], [-47.5, -17], [-54, -17], [-54, -36], [-42, -36],
];
function inside(x: number, z: number): boolean {
  let inn = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [ax, az] = OUTLINE[j], [bx, bz] = OUTLINE[i];
    if ((bz > z) !== (az > z) && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) inn = !inn;
  }
  return inn;
}

const SHRINE = { x: 14, z: 38 };
const TORII = { x: -40, z: 33 };
const DEAD = [[-34, -24], [-36, 8], [34, -20], [36, 12], [-8, 36], [10, -36]];
const CANDLES = [[-33, 9], [33, -9], [-9, -30], [9, 31]];
const BONES = { x: 18, z: -12 };

/** A night in the workshop: a dim plum room, a warm candle-lamp key, a soft cool fill */
// Moonlight, as the old Spooky 2 was lit: a deep indigo night, a cool blue moon for the key, a violet fill
const MOON_NIGHT: RoomLook = {
  wallTop: rgb(0.02, 0.03, 0.1),
  wallLow: rgb(0.06, 0.09, 0.24),
  lamp: rgb(0.66, 0.76, 1.15),
  lampPower: 0.92,
  fill: rgb(0.5, 0.58, 1.15),
  fillGround: rgb(0.12, 0.12, 0.3),
  fillPower: 0.42,
  haze: 2.4,
  flowers: 0,
  // a low moon off to one side: long shadows across the board
  sun: { up: 26, turn: -35 },
};

// ---- shapes of my own ------------------------------------------------------------------------------------------

/** Places a part built up +y so its +y runs along `dir` from `from` */
function along(from: Vector3, dir: Vector3): Matrix {
  const d = dir.normalizeToNew();
  const side = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = Vector3.Cross(side, d).normalize(), w = Vector3.Cross(u, d).normalize();
  return Matrix.FromValues(u.x, u.y, u.z, 0, d.x, d.y, d.z, 0, w.x, w.y, w.z, 0, from.x, from.y, from.z, 1);
}

/** A ribbed lathe piece (pumpkin, gourd): the profile's radius pinched into `lobes` grooves `depth` deep */
function lobed(f: Profile, lobes: number, depth: number, seg = 40, n = 4): Geo {
  const rows = f.rows(n).map((y) => {
    const r = f.r(y);
    return Array.from({ length: seg }, (_, j) => {
      const a = (j / seg) * Math.PI * 2, k = r * (1 - depth * Math.pow(Math.abs(Math.cos((a * lobes) / 2)), 8));
      return new Vector3(Math.sin(a) * k, y, Math.cos(a) * k);
    });
  });
  return facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
}

/** Two copies of a surface, one per side, so a thin ribbon shows from both */
function bothSides(shop: SetShop, paint: Paint, g: Geo, ref: (x: number, y: number, z: number) => [number, number, number]): void {
  const front = facing({ p: g.p.slice(), i: g.i.slice() }, ref);
  shop.put(paint, front);
  const back = { p: g.p.slice(), i: front.i.slice() };
  for (let q = 0; q < back.i.length; q += 3) { const t = back.i[q]; back.i[q] = back.i[q + 1]; back.i[q + 1] = t; }
  shop.put(paint, back);
}

/** A curled lathe shaving: a thin ribbon coiled round an axis, lying on the ground at (x, y, z) */
function shaving(shop: SetShop, paint: Paint, x: number, y: number, z: number, seed: number): void {
  const R = 0.7 + hash(seed, 1) * 0.9, turns = 1.6 + hash(seed, 2) * 1.6, w = 0.5 + hash(seed, 3) * 0.5, pitch = w * 1.1;
  const steps = Math.round(turns * 18);
  const rows: Vector3[][] = [];
  for (let s = 0; s <= steps; s++) {
    const t = s / steps, a = t * turns * Math.PI * 2, r = R * (1 - t * 0.35);
    const c = new Vector3(Math.cos(a) * r, Math.sin(a) * r, t * pitch * turns);
    rows.push([c.add(new Vector3(0, 0, -w / 2)), c.add(new Vector3(0, 0, w / 2))]);
  }
  const g = grid(rows, false);
  // stand the coil's axis level, turn it, rest it on the ground
  const yaw = hash(seed, 4) * Math.PI * 2, tilt = (hash(seed, 5) - 0.5) * 0.8;
  const m = at(0, 0, -pitch * turns * 0.5).multiply(at(x, y + R * 0.9, z, yaw, 1, 1, 1, tilt));
  const v = new Vector3();
  for (let q = 0; q < g.p.length; q += 3) {
    Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v);
    g.p[q] = v.x; g.p[q + 1] = v.y; g.p[q + 2] = v.z;
  }
  const centre = Vector3.TransformCoordinates(new Vector3(0, 0, pitch * turns * 0.5), m);
  bothSides(shop, paint, g, (px, py, pz) => [px - centre.x, py - centre.y, pz - centre.z]);
}

/** A flat ribbon down a closed polyline, `half` wide each side, at height y (mitred corners), facing up */
function ribbon(pts: Pt[], half: number, y: number): Geo {
  const n = pts.length, p: number[] = [], i: number[] = [];
  const nrm = (a: Pt, b: Pt): Pt => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
  for (let k = 0; k <= n; k++) {
    const c = pts[k % n], n1 = nrm(pts[(k - 1 + n) % n], c), n2 = nrm(c, pts[(k + 1) % n]);
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const miter = half / Math.max(0.3, mx * n1[0] + mz * n1[1]);
    p.push(c[0] + mx * miter, y, c[1] + mz * miter, c[0] - mx * miter, y, c[1] - mz * miter);
    if (k < n) { const e = k * 2; i.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); }
  }
  return facing({ p, i }, () => [0, 1, 0]);
}

// ---- the set ---------------------------------------------------------------------------------------------------

interface Paints extends HousePaints {
  night: Paint; mushroom: Paint; oatmeal: Paint; lacquer: Paint; flame: Paint; pumpkin: Paint; wax: Paint; bone: Paint;
  resinTop: Paint; resinBed: Paint; mist: Paint; cotton: Paint; stone: Paint; plumLacquer: Paint; birch: Paint;
  graveLight: Paint; glowPool: Paint;
}

/** A soft magenta pool of grave light on the ground: a see-through glowing disc with a brighter heart */
function glowPool(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number): void {
  const disc = (rr: number): Pt[] => Array.from({ length: 20 }, (_, j) => [x + Math.cos((j / 20) * Math.PI * 2) * rr, z + Math.sin((j / 20) * Math.PI * 2) * rr] as Pt);
  shop.put(p.glowPool, cap(disc(r), y + 0.06));
  shop.put(p.glowPool, cap(disc(r * 0.5), y + 0.08));
  shop.put(p.graveLight, ballGeo(0.22, 8), at(x, y + 0.9, z));
}

function nightPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    night: shop.paint("nightFelt", rgb(0.08, 0.085, 0.15), { rough: 0.7, texture: h.felt, tile: 3.5, glow: 0.1 }),
    mushroom: shop.paint("mushroomFelt", rgb(0.14, 0.145, 0.24), { rough: 0.6, texture: h.felt, tile: 3.5, glow: 0.1 }),
    oatmeal: shop.paint("oatmealFelt", rgb(0.72, 0.76, 1), { rough: 0.5, texture: h.felt, tile: 3, glow: 0.3 }),
    lacquer: shop.paint("blackLacquer", rgb(0.09, 0.07, 0.08), { rough: 0.18, glow: 0.05 }),
    plumLacquer: shop.paint("plumLacquer", rgb(0.5, 0.14, 0.42), { rough: 0.2, glow: 0.15 }),
    flame: shop.paint("flame", rgb(1, 0.66, 0.2), { rough: 0.3, glow: 1.4 }),
    pumpkin: shop.paint("pumpkinPaint", rgb(0.9, 0.52, 0.18), { rough: 0.28, glow: 0.12 }),
    wax: shop.paint("wax", rgb(0.95, 0.88, 0.7), { rough: 0.35, glow: 0.18 }),
    bone: shop.paint("bone", rgb(0.92, 0.85, 0.68), { rough: 0.35, glow: 0.1, grain: 0.15 }),
    resinTop: shop.paint("smokeResin", rgb(0.82, 0.84, 1), { rough: 0.05, glow: 0.5, alpha: 0.88, wet: "mist" }),
    resinBed: shop.paint("smokeResinBed", rgb(0.36, 0.4, 0.72), { rough: 0.9, glow: 0.2 }),
    mist: shop.paint("mistPaint", rgb(0.95, 0.95, 1), { rough: 0.6, glow: 0.6 }),
    cotton: shop.paint("cottonMist", rgb(0.5, 0.55, 0.86), { rough: 1, glow: 0.14, alpha: 0.24 }),
    stone: shop.paint("headstone", rgb(0.56, 0.6, 0.78), { rough: 0.4, texture: h.grain, tile: 2, glow: 0.1 }),
    graveLight: shop.paint("graveLight", rgb(1, 0.35, 0.85), { rough: 0.3, glow: 1.3 }),
    glowPool: shop.paint("glowPool", rgb(0.95, 0.25, 0.75), { rough: 0.8, glow: 0.9, alpha: 0.32 }),
    birch: shop.paint("birchSlice", rgb(0.88, 0.8, 0.64), { rough: 0.5, glow: 0.08, grain: 0.25 }),
  };
}

/** The giant pumpkin lantern on its stack of turned discs */
function pumpkinShrine(shop: SetShop, p: Paints, y0: number): void {
  const { x, z } = SHRINE;
  let y = y0;
  for (const [r, h] of [[8, 1.3], [6.2, 1.3], [4.4, 1.2]] as const) {
    shop.put(p.walnut, turn(new Profile([[0, r * 0.96], [h * 0.15, r], [h * 0.85, r], [h, r * 0.94]]), 40, 2), at(x, y, z));
    y += h;
  }
  // the pumpkin, 4.6 m across, ten ribs
  const R = 2.3, H = 3.6;
  const body = new Profile([[0, 0], [0.04 * H, R * 0.62], [0.25 * H, R * 0.96], [0.5 * H, R], [0.75 * H, R * 0.9], [0.95 * H, R * 0.5], [H, 0]]);
  shop.put(p.pumpkin, lobed(body, 10, 0.12, 60, 4), at(x, y - 0.1, z));
  // the stem, a curled walnut peg
  shop.put(p.walnut, turn(new Profile([[0, 0.38], [0.6, 0.3], [1.1, 0.26], [1.2, 0.3]]), 10, 2), at(x, y + H - 0.3, z, 0, 1, 1, 1, 0.25));
  // the carved face toward the field (-z): two triangle eyes and a toothed mouth, flame-lit, standing just proud of the skin
  const faceZ = z - R * 0.97, fy = y + H * 0.5;
  const tri = (cx: number, cy: number, s: number): Pt[] => [[cx - s, cy - s * 0.6], [cx + s, cy - s * 0.6], [cx, cy + s * 0.7]];
  for (const ex of [-0.85, 0.85]) shop.put(p.flame, cutout(tri(ex, 0.55, 0.42), 0.6), at(x, fy, faceZ));
  shop.put(p.flame, cutout(tri(0, 0.05, 0.22), 0.6), at(x, fy, faceZ));
  const mouth: Pt[] = [[-1.3, -0.5], [-0.9, -0.5], [-0.75, -0.3], [-0.55, -0.5], [-0.25, -0.5], [-0.1, -0.3], [0.1, -0.5], [0.4, -0.5], [0.55, -0.3],
    [0.75, -0.5], [1.3, -0.5], [0.9, -1.05], [0.5, -1.2], [0.35, -1.0], [0.15, -1.2], [-0.15, -1.2], [-0.35, -1.0], [-0.5, -1.2], [-0.9, -1.05]];
  shop.put(p.flame, cutout(mouth, 0.6), at(x, fy + 0.2, faceZ));
  // little pumpkins round the bottom disc, some with lit faces
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI / 2 + (k - 4) * 0.42 + (hash(k, 3) - 0.5) * 0.2, r = 6.9, s = 0.45 + hash(k, 4) * 0.3;
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    smallPumpkin(shop, p, px, y0 + 1.3, pz, s, k % 2 === 0, k);
  }
}

/** A small pumpkin (radius s), with a lit face toward -z when `lit` */
function smallPumpkin(shop: SetShop, p: Paints, x: number, y: number, z: number, s: number, lit: boolean, seed: number): void {
  const H = s * 1.5;
  const body = new Profile([[0, 0], [0.06 * H, s * 0.6], [0.4 * H, s], [0.8 * H, s * 0.85], [H, 0]]);
  shop.put(hash(seed, 9) > 0.75 ? p.ochre : p.pumpkin, lobed(body, 8, 0.14, 32, 3), at(x, y, z, hash(seed, 8) * 6));
  shop.put(p.walnut, turn(new Profile([[0, s * 0.14], [s * 0.4, s * 0.1]]), 8, 1), at(x, y + H - 0.05, z));
  if (lit) {
    for (const ex of [-0.35, 0.35]) shop.put(p.flame, ballGeo(s * 0.13, 8), at(x + ex * s, y + H * 0.55, z - s * 0.93));
    shop.put(p.flame, box(s * 0.7, s * 0.12, s * 0.1), at(x, y + H * 0.3, z - s * 0.92));
  }
}

/** A gourd heap on a big collider: one gourd of the collider's size and a couple of small ones */
function gourds(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, seed: number): void {
  const paints = [p.ochre, p.sage, p.cream, p.leafOlive];
  const kind = Math.floor(hash(seed, 21) * 3);
  const H = kind === 0 ? r * 1.2 : kind === 1 ? r * 1.6 : r * 2.2;
  const f = kind === 0
    ? new Profile([[0, 0], [0.05 * H, r * 0.7], [0.4 * H, r], [0.8 * H, r * 0.86], [H, 0]])
    : kind === 1 ? new Profile([[0, 0], [0.1 * H, r * 0.8], [0.4 * H, r], [0.75 * H, r * 0.78], [H, 0]])
      : new Profile([[0, 0], [0.08 * H, r * 0.7], [0.28 * H, r], [0.5 * H, r * 0.55], [0.62 * H, r * 0.4], [0.85 * H, r * 0.36], [H, 0]]);
  shop.put(paints[seed % paints.length], kind === 2 ? turn(f, 28, 3) : lobed(f, 8, 0.1, 36, 3), at(x, y, z, hash(seed, 22) * 6, 1, 1, 1, (hash(seed, 23) - 0.5) * 0.12));
  shop.put(p.walnut, turn(new Profile([[0, r * 0.1], [r * 0.35, r * 0.07]]), 8, 1), at(x, y + H - 0.05, z));
  for (let k = 0; k < 2; k++) {
    const a = hash(seed, 24 + k) * Math.PI * 2, s = r * (0.3 + hash(seed, 26 + k) * 0.15), d = r + s * 0.7;
    const sh = new Profile([[0, 0], [0.1 * s * 1.3, s * 0.8], [0.5 * s * 1.3, s], [s * 1.3, 0]]);
    shop.put(paints[(seed + k + 1) % paints.length], lobed(sh, 6, 0.1, 24, 2), at(x + Math.cos(a) * d, y, z + Math.sin(a) * d));
  }
}

/** A black-lacquered peg tree: a turned trunk with angled dowel limbs ending in balls */
function pegTree(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, r: number, seed: number): void {
  const trunk = new Profile([[0, r * 1.6], [h * 0.04, r * 1.7], [h * 0.07, r * 1.1], [h * 0.4, r * 0.95], [h * 0.42, r * 1.15], [h * 0.45, r * 0.85], [h, r * 0.35]]);
  const yaw = hash(seed, 31) * Math.PI * 2;
  shop.put(p.lacquer, turn(trunk, 12, 2), at(x, y, z, yaw));
  const n = 4 + Math.floor(hash(seed, 32) * 3);
  for (let k = 0; k < n; k++) {
    const hy = h * (0.45 + (k / n) * 0.5), a = yaw + k * 2.4, len = h * (0.32 - (k / n) * 0.14), tilt = 0.7 + hash(seed, 33 + k) * 0.4;
    const dir = new Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a));
    const peg = new Profile([[0, r * 0.42], [len, r * 0.22]]);
    shop.put(p.lacquer, turn(peg, 8, 1), along(new Vector3(x, y + hy, z), dir));
    const tip = new Vector3(x, y + hy, z).add(dir.scale(len));
    shop.put(p.lacquer, ballGeo(r * 0.42, 10), at(tip.x, tip.y, tip.z));
  }
  shop.put(p.plumLacquer, ballGeo(r * 0.7, 12), at(x, y + h, z));
}

/** A toy headstone: a round-topped slab on a little plinth, its broad face across `ry` */
function headstone(shop: SetShop, p: Paints, x: number, y: number, z: number, ry: number, seed: number): void {
  const w = 1.0 + hash(seed, 41) * 0.2, h = 1.1 + hash(seed, 42) * 0.35;
  const out: Pt[] = [[-w / 2, 0], [w / 2, 0], [w / 2, h - w / 2]];
  for (let j = 1; j < 8; j++) { const a = (j / 8) * Math.PI; out.push([Math.cos(a) * (w / 2), h - w / 2 + Math.sin(a) * (w / 2)]); }
  out.push([-w / 2, h - w / 2]);
  const tilt = (hash(seed, 43) - 0.5) * 0.16;
  shop.put(p.stone, cutout(out, 0.28), at(x, y + 0.18, z, ry, 1, 1, 1, tilt));
  block(shop, p.walnut, x, y, z, w + 0.3, 0.2, 0.7, ry);
  // an inlaid cross
  shop.put(p.lacquer, box(0.1, 0.5, 0.04), at(0, h * 0.42, 0.15).multiply(at(x, y + 0.18, z, ry, 1, 1, 1, tilt)));
  shop.put(p.lacquer, box(0.34, 0.1, 0.04), at(0, h * 0.62, 0.15).multiply(at(x, y + 0.18, z, ry, 1, 1, 1, tilt)));
}

function candle(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, h: number): void {
  shop.put(p.brass, turn(new Profile([[0, r * 1.45], [0.08, r * 1.5], [0.16, r * 1.2]]), 18, 1), at(x, y, z));
  shop.put(p.wax, turn(new Profile([[0, r], [h, r * 0.97], [h + 0.05, r * 0.85]]), 16, 1), at(x, y + 0.12, z));
  shop.put(p.wax, ballGeo(r * 0.3, 8), at(x + r * 0.9, y + h * 0.75, z, 0, 1, 1.8, 1));
  shop.put(p.lacquer, box(0.04, 0.12, 0.04), at(x, y + h + 0.12, z));
  shop.put(p.flame, turn(new Profile([[0, 0], [0.06, r * 0.32], [0.2, r * 0.3], [0.45, 0]]), 10, 2), at(x, y + h + 0.18, z));
}

// ---- the build ---------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "s2wood");
    const p = nightPaints(shop);
    const undo = room(shop, MOON_NIGHT);

    // the painted night behind: plum sky, a crescent moon, stars, dark rolling hills and a little haunted castle
    const painting = paintBackdrop(scene, "s2wood_backdropTex", {
      skyTop: "#070c26", skyLow: "#1d2a66", cloud: "#2a3878", clouds: 5,
      hills: ["#1a2456", "#121a42", "#0b1130"], extras: ["moon", "stars", "castle"],
    });
    backdrop(shop, p, painting, { radius: 84, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 38 });
    workbench(shop, p, BENCH_Y);

    // the board: charcoal felt on a thick plywood slab standing on the bench
    shop.put(p.night, cap(OUTLINE, 0), undefined, { pick: true });
    shop.put(p.ply, plyWall(OUTLINE, 0, BENCH_Y, { ply: 0.8 }));

    // the fog canals: smoky resin over a dark bed with pale mist painted under it, cotton-wool mist along the banks
    for (const sz of [-1, 1]) {
      const cz = sz * 12;
      const rect: Pt[] = [[-47.5, cz - 5], [47.5, cz - 5], [47.5, cz + 5], [-47.5, cz + 5]];
      shop.put(p.resinBed, cap(rect, 0.02), undefined, { pick: true });
      for (let k = 0; k < 70; k++) {
        const x = -46 + hash(k + sz * 100, 51) * 92, z = cz - 4.4 + hash(k + sz * 100, 52) * 8.8, len = 1.5 + hash(k + sz * 100, 53) * 3.5;
        const wisp: Pt[] = [];
        for (let j = 0; j <= 8; j++) { const t = j / 8 - 0.5; wisp.push([x + t * len, z + Math.sin(t * Math.PI * 2) * 0.25]); }
        for (let j = 8; j >= 0; j--) { const t = j / 8 - 0.5; wisp.push([x + t * len, z + Math.sin(t * Math.PI * 2) * 0.25 + 0.16 * Math.cos(t * Math.PI)]); }
        shop.put(p.mist, cap(wisp, 0.035));
      }
      shop.put(p.resinTop, cap(rect, 0.07));
      // dowel kerbs along both banks, gaps where the paths cross (x 0 and the ends)
      for (const bank of [cz - 5, cz + 5]) {
        for (const [from, to] of [[-41.5, -2.5], [2.5, 41.5]]) {
          shop.put(p.walnut, turn(new Profile([[0, 0.24], [to - from, 0.24]]), 10, 1), along(new Vector3(from, 0.24, bank), new Vector3(1, 0, 0)));
        }
      }
      // cotton-wool mist hugging the banks, and tumbling out of each mouth
      for (let k = 0; k < 16; k++) {
        const x = -44 + hash(k + sz * 50, 61) * 88;
        if (Math.abs(x) < 4 || Math.abs(Math.abs(x) - 30) < 3.5) continue;
        const z = cz + (hash(k + sz * 50, 62) > 0.5 ? 1 : -1) * (3.6 + hash(k + sz * 50, 63) * 0.8), r = 0.7 + hash(k + sz * 50, 64) * 0.7;
        shop.put(p.cotton, ballGeo(r * 1.4, 12), at(x, 0.1, z, 0, 1.6, 0.28, 1));
      }
      for (const sx of [-1, 1]) {
        // the resin pours over the board's edge in a thick tongue and pools on the bench
        const ex = sx * 47.5;
        shop.put(p.resinTop, box(0.3, -BENCH_Y + 0.07, 9.4), at(ex + sx * 0.2, BENCH_Y, cz));
        const pool: Pt[] = [];
        for (let j = 0; j < 18; j++) { const a = (j / 18) * Math.PI * 2; pool.push([ex + sx * 3 + Math.cos(a) * 3.6, cz + Math.sin(a) * 6.4 * (1 + 0.1 * Math.sin(a * 3))]); }
        shop.put(p.resinTop, cap(pool, BENCH_Y + 0.05));
        for (let k = 0; k < 6; k++) {
          const y = -0.3 - hash(k + sx * 7 + sz * 13, 71) * 5, z = cz - 4 + hash(k + sx * 7 + sz * 13, 72) * 8;
          shop.put(p.cotton, ballGeo(0.9 + hash(k, 73) * 0.8, 12), at(ex + sx * (1 + hash(k, 74)), y + 0.4, z, 0, 1, 0.6, 1.2));
        }
      }
    }

    // the loop path: oatmeal felt with birch slices for stepping stones
    const loop: Pt[] = [
      [-44, -33.25], [-39.25, -33.25], [-39.25, -38], [39.25, -38], [39.25, -33.25], [44, -33.25],
      [44, 26], [32, 26], [32, 38], [-39.25, 38], [-39.25, 33.25], [-44, 33.25],
    ];
    shop.put(p.oatmeal, ribbon(loop, 2.75, 0.04), undefined, { pick: true });
    for (let e = 0, k = 0; e < loop.length; e++) {
      const [ax, az] = loop[e], [bx, bz] = loop[(e + 1) % loop.length], len = Math.hypot(bx - ax, bz - az);
      for (let s = 1.2; s < len - 0.5; s += 2.6, k++) {
        const x = ax + ((bx - ax) * s) / len, z = az + ((bz - az) * s) / len;
        if (Math.abs(Math.abs(z) - 12) < 5.2) continue;
        const r = 0.6 + hash(k, 81) * 0.3, off = (hash(k, 82) - 0.5) * 2.4;
        const nx = -(bz - az) / len, nz = (bx - ax) / len;
        shop.put(p.birch, turn(new Profile([[0, r], [0.06, r]]), 14, 1), at(x + nx * off, 0.04, z + nz * off));
      }
    }

    // the court: a maple carving board with a brass grille over an ember glow, candles on its corners
    shop.put(p.maple, box(15, 0.1, 15), at(0, 0, 0), { pick: true });
    for (const s of [-1, 1]) {
      shop.put(p.maple, box(4.6, 0.08, 4), at(0, 0, s * 9.2), { pick: true });
      shop.put(p.maple, box(6, 0.08, 4.6), at(s * 10.4, 0, 0), { pick: true });
      for (const t of [-1, 1]) candle(shop, p, s * 6.6, 0.1, t * 6.6, 0.32, 0.45);
      shop.put(p.walnut, box(8.1, 0.2, 0.55), at(0, 0, s * 3.78));
      shop.put(p.walnut, box(0.55, 0.2, 8.1), at(s * 3.78, 0, 0));
    }
    shop.put(p.flame, box(7, 0.04, 7), at(0, 0.11, 0));
    for (let i = -4; i <= 4; i++) {
      shop.put(p.brass, box(0.22, 0.05, 7), at(i * 0.85, 0.15, 0));
      shop.put(p.brass, box(7, 0.05, 0.22), at(0, 0.15, i * 0.85));
    }

    // the terraces: mushroom felt on plywood, a walnut kerb along each long edge, block steps down their inner end
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const spans: [number, number, number, number, number][] = [
        ...[[9, 27.6], [32.4, 41]].map(([a, b]) => [a, b, 0.8, 6.4, 0.7] as [number, number, number, number, number]),
        ...[[4, 27.6], [32.4, 40]].map(([a, b]) => [a, b, 18.6, 29.5, 1.6] as [number, number, number, number, number]),
      ];
      for (const [a, b, za, zb, h] of spans) {
        const x0 = Math.min(sx * a, sx * b), x1 = Math.max(sx * a, sx * b), z0 = Math.min(sz * za, sz * zb), z1 = Math.max(sz * za, sz * zb);
        const top = h + 0.06, rect: Pt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
        shop.put(p.mushroom, cap(rect, top), undefined, { pick: true });
        shop.put(p.ply, plyWall(rect, top, 0, { ply: 0.32 }));
        for (const zz of [z0 + 0.25, z1 - 0.25]) shop.put(p.walnut, box(x1 - x0, 0.14, 0.5), at((x0 + x1) / 2, top, zz));
        const dir = -sx, edge = dir > 0 ? x1 : x0, cz = (z0 + z1) / 2;
        for (let i = 0; ; i++) {
          const t = h - (i + 1) * 0.35;
          if (t <= 0) break;
          block(shop, p.ochre, edge + dir * (i + 0.5) * 0.6, 0, cz, 0.6, t, 4);
        }
      }
    }

    // the bridges: bent maple planks over the canals at x +-30 with walnut rails; a flat plank with steps at x 0
    const HALF = 7, RISE = 3, SEGS = 14;
    const arch = (dz: number) => RISE * Math.max(0, 1 - (dz / HALF) ** 2);
    for (const sz of [-1, 1]) {
      const cz = sz * 12;
      for (const x of [-30, 30]) {
        for (let s = 0; s < SEGS; s++) {
          const z0 = -HALF + (s * 2 * HALF) / SEGS, z1 = z0 + (2 * HALF) / SEGS;
          const y0 = arch(z0), y1 = arch(z1), len = Math.hypot(z1 - z0, y1 - y0) + 0.05;
          const tilt = -Math.atan2(y1 - y0, z1 - z0), ym = (y0 + y1) / 2, zm = cz + (z0 + z1) / 2;
          shop.put(p.maple, box(4.4, 0.3, len), at(0, -0.3, 0).multiply(at(x, ym, zm, 0, 1, 1, 1, tilt)), { pick: true });
          for (const side of [-1, 1]) shop.put(p.walnut, box(0.3, 0.5, len), at(x + side * 2.05, ym, zm, 0, 1, 1, 1, tilt));
          if (s % 2 === 0) for (const side of [-1, 1]) shop.put(p.maple, turn(new Profile([[0, 0.12], [0.8, 0.1], [0.9, 0.14]]), 8, 1), at(x + side * 2.05, ym + 0.5, zm));
        }
        // plum spandrel boards under the hump, a round-headed opening under the crown
        const shape: Pt[] = [];
        for (let j = 0; j <= 16; j++) { const dz = -HALF + (j / 16) * 2 * HALF; shape.push([dz, Math.max(0.05, arch(dz) - 0.3)]); }
        shape.push([HALF, 0]);
        for (let j = 0; j <= 10; j++) { const a = (j / 10) * Math.PI; shape.push([Math.cos(a) * 1.6, Math.sin(a) * 2.4]); }
        shape.push([-HALF, 0]);
        shape.reverse();
        for (const side of [-1.9, 1.9]) shop.put(p.plumLacquer, cutout(shape, 0.3), at(x + side, 0, cz, Math.PI / 2));
      }
      // the timber bridge at the middle: a maple plank deck at 1 m with block steps down to the banks
      shop.put(p.maple, box(5, 0.25, 12), at(0, 0.75, cz), { pick: true });
      for (const side of [-1, 1]) shop.put(p.walnut, box(0.3, 0.45, 12), at(side * 2.4, 1.0, cz));
      for (const end of [-1, 1]) for (let i = 1; i <= 3; i++) block(shop, p.ochre, 0, 0, cz + end * (6 + 0.5 * i - 0.25), 5, 1 - 0.25 * i, 0.5);
      for (const [px, pz] of [[-2, -3.5], [2, -3.5], [-2, 3.5], [2, 3.5]]) shop.put(p.walnut, turn(new Profile([[0, 0.22], [0.8, 0.18]]), 8, 1), at(px, 0, cz + pz));
    }

    // the torii: turned black-lacquer posts on walnut plinths, plum beams with upswept ends
    {
      const [tx, tz] = [TORII.x, TORII.z];
      for (const s of [-1, 1]) {
        shop.put(p.lacquer, turn(new Profile([[0, 0.42], [0.3, 0.4], [7.2, 0.34]]), 14, 2), at(tx + s * 2.8, 0.55, tz));
        block(shop, p.walnut, tx + s * 2.8, 0, tz, 1.1, 0.6, 1.1);
        shop.put(p.plumLacquer, box(1.6, 0.42, 0.75), at(tx + s * 4.1, 7.35, tz, 0, 1, 1, 1, 0, s * 0.3));
      }
      shop.put(p.lacquer, box(7.4, 0.45, 0.4), at(tx, 5.2, tz));
      shop.put(p.plumLacquer, box(6.9, 0.45, 0.75), at(tx, 7.2, tz));
      shop.put(p.lacquer, box(0.4, 1.3, 0.35), at(tx, 5.65, tz));
    }

    // a prop on every collider of the layout
    const near = (o: Obstacle, list: number[][], d = 1.2) => list.some(([x, z]) => Math.hypot(o.center.x - x, o.center.z - z) < d);
    const done: Obstacle[] = [];
    let k = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      k++;
      if (!inside(x, z)) continue;
      const y = height(x, z);
      if (o.type === "box") {
        // the side paths' thickets: heaps of curly shavings, maple and oak
        for (let n = 0; n < 46; n++) {
          const sx = x + (hash(n + k, 91) - 0.5) * o.halfX * 2, szz = z + (hash(n + k, 92) - 0.5) * o.halfZ * 2;
          shaving(shop, n % 3 ? p.maple : p.oak, sx, n % 4 === 0 ? 0.9 + hash(n, 93) * 0.8 : 0, szz, n + k * 100);
        }
        continue;
      }
      const r = o.radius;
      if (r >= 6) { pumpkinShrine(shop, p, y); continue; }
      if (near(o, [[TORII.x - 2.8, TORII.z], [TORII.x + 2.8, TORII.z]], 0.3)) continue;
      // one prop per spot: a second collider on the same spot (a tree's crown) is skipped
      if (done.some((q) => Math.hypot(q.center.x - x, q.center.z - z) < 0.3)) continue;
      done.push(o);
      const twin = layout.obstacles.some((q) => q !== o && q.type === "cylinder" && q.radius < r && Math.hypot(q.center.x - x, q.center.z - z) < 0.3);
      if (Math.hypot(x - BONES.x, z - BONES.z) < 0.5) {
        for (let n = 0; n < 9; n++) {
          const a = n * 2.1, len = 1.3 + hash(n, 101) * 0.8, rr = 0.6 * hash(n, 102) * r;
          const dir = new Vector3(Math.cos(a * 1.7), 0.15, Math.sin(a * 1.7));
          const bm = along(new Vector3(x + Math.cos(a) * rr, y + 0.15 + (n % 3) * 0.24, z + Math.sin(a) * rr), dir);
          shop.put(p.bone, turn(new Profile([[-len / 2, 0], [-len / 2 + 0.05, 0.16], [-len / 2 + 0.2, 0.17], [-len / 2 + 0.3, 0.09], [len / 2 - 0.3, 0.09], [len / 2 - 0.2, 0.17], [len / 2 - 0.05, 0.16], [len / 2, 0]]), 10, 2), bm);
        }
        shop.put(p.bone, ballGeo(0.5, 14), at(x, y + 0.75, z, 0, 1, 0.9, 1.1));
        for (const ex of [-0.18, 0.18]) shop.put(p.lacquer, ballGeo(0.11, 8), at(x + ex, y + 0.82, z - 0.48));
      } else if (r > 1.25 && !twin) gourds(shop, p, x, y, z, r, k);
      else if (r >= 0.85 && r <= 1) smallPumpkin(shop, p, x, y, z, r, true, k);
      else if (Math.abs(r - 0.62) < 0.01) {
        // a headstone row: its slabs stand along the row, broad faces across it
        const mate = layout.obstacles.find((q) => q !== o && q.type === "cylinder" && Math.abs(q.radius - 0.62) < 0.01 && Math.hypot(q.center.x - x, q.center.z - z) < 2.5);
        const ry = mate ? Math.atan2(mate.center.x - x, mate.center.z - z) + Math.PI / 2 : 0;
        headstone(shop, p, x, y, z, ry, k);
        if (k % 3 === 0) glowPool(shop, p, x, y, z, 2.4);
      } else if (near(o, CANDLES)) candle(shop, p, x, y, z, 0.42, 1.0 + hash(k, 111) * 0.5);
      else if (Math.abs(x) < 0.5 && Math.abs(z - 24) < 0.5) {
        // the old totem: a turned lantern post
        shop.put(p.walnut, turn(new Profile([[0, 0.55], [0.3, 0.5], [0.45, 0.32], [3.6, 0.26], [3.8, 0.4]]), 14, 2), at(x, y, z));
        shop.put(p.brass, turn(new Profile([[0, 0.45], [0.9, 0.42], [1.2, 0.1], [1.35, 0]]), 8, 1), at(x, y + 3.8, z));
        shop.put(p.graveLight, ballGeo(0.3, 10), at(x, y + 4.2, z));
        glowPool(shop, p, x, y, z, 3.2);
      } else {
        const dead = near(o, DEAD), base = twin ? 1 : 0;
        const h = dead ? 8 + hash(k, 121) * 2 : 5.5 + hash(k, 122) * 3 + base;
        pegTree(shop, p, x, y, z, h, Math.max(0.28, r * (dead ? 0.85 : 0.75)), k);
      }
    }

    // toy headstones where the old graveyard rows stood (drawn only: they stand clear of every collider)
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      for (const [tx, tz] of [[side * (8 + i * 4), -31.5], [side * (10 + i * 4), 31.5]]) {
        if (layout.obstacles.some((o) => Math.hypot(o.center.x - tx, o.center.z - tz) < 1.6)) continue;
        headstone(shop, p, tx, height(tx, tz), tz, 0, 300 + i * 2 + side);
      }
    }

    shop.finish();
    return undo;
  },
};
export default design;
