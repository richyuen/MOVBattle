// Medieval 2, Turned wood: "the chess-piece castle". The meadow island is a felt board set down on a giant chessboard, and its castle along
// the back edge is built from turned chessmen: rooks are the drum towers, bishops and knights the outer towers, the king is the keep, the
// curtain walls are chequered maple-and-walnut boards with a row of pawns standing on top as battlements. Out in the meadow a rook lies
// toppled in the grass, a chess clock and the open chess box stand where the old cottages stood, and a resin pond lies at the front lip.
// Layout (kept): the castle's footprints (walls, drums, keep, gate), the pond, the paths, the fallen tower and the cottages come from
// map/tabs/medieval_2.ts (its numbers are copied below); every other collider gets a turned tree or a stack of draughts. The island is the
// superellipse 54 x 48 (power 3), pushed out under every placement zone.
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, resin, rgb,
  room, sheet, turn, turnedTree, workbench, type HousePaints, type Paint, type Pt, type RoomLook, type TreeKind,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------
function seeded(i: number, seed: number): number {
  const raw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}
const RIM = { a: 54, b: 48, round: 3 };
function rimAt(angle: number): [number, number] {
  const c = Math.cos(angle), s = Math.sin(angle);
  const r = (Math.abs(c / RIM.a) ** RIM.round + Math.abs(s / RIM.b) ** RIM.round) ** (-1 / RIM.round);
  return [c * r, s * r];
}
function clampToIsland(x: number, z: number): [number, number] {
  const f = Math.abs(x / RIM.a) ** RIM.round + Math.abs(z / RIM.b) ** RIM.round;
  if (f <= 1) return [x, z];
  const k = f ** (-1 / RIM.round);
  return [x * k, z * k];
}
const POND = { x: -6, z: -39, rx: 31, rz: 10, lobes: 20 };
const PATH_WIDTH = 3.4;
const GATE: [number, number] = [-10, 25];
const PATHS: Array<Array<[number, number]>> = [
  [GATE, [-6, 12], [0, 0], [3, -14], [4, -29]],
  [[-6, 12], [-22, 8], [-38, 2], [-50, -4]],
  [[-6, 12], [14, 16], [32, 20], [48, 26]],
  [[0, 0], [16, -6], [34, -8], [51, -6]],
  [[3, -14], [-14, -20], [-30, -26], [-43, -31]],
];
const WALL_Z = GATE[1] + 2;
/** Towers: offset from the gate, radius, old height, z shift */
const TOWERS: Array<[number, number, number, number]> = [[6.5, 2.7, 15.5, 0], [18, 3.1, 14, -0.8], [29, 2.9, 13.4, -2.4], [37, 2.6, 12.6, -4.6]];
/** Curtain runs between towers: from offset, to offset, z shift */
const RUNS: Array<[number, number, number]> = [[6.5, 18, 0], [18, 29, -1.6], [29, 37, -3.6]];
const WALL_DEPTH = 5.6;
const KEEP = { x: GATE[0], z: WALL_Z + 6.5, r: 4.4 };
const FALLEN: Array<[number, number]> = [[19, -38.6], [20.1, -36.74], [21.2, -34.88], [22.9, -31.9]];
const COTTAGES: Array<[number, number]> = [[33, -37], [46, -26]];

// ---- the set's own numbers -------------------------------------------------------------------------------------------
const CHESS_Y = -9;
const BENCH_Y = -10.4;
const SQUARE = 19;
const WALL_H = 9.6;
const KING_H = 23.5;

const LOOK: RoomLook = { ...WORKSHOP_DAY, lampPower: 1.45, fillPower: 0.45, haze: 8 };

interface Paints extends HousePaints {
  grass: Paint; patch: Paint; path: Paint; shore: Paint; deep: Paint; light: Paint; dark: Paint; baize: Paint; ink: Paint; cream: Paint;
  lily: Paint; clockFace: Paint;
}

function chessPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    // the meadow, matt so the lamp lays no glare over it; the patch is its mown chequer, a shade lighter
    grass: shop.paint("meadowGrass", rgb(0.34, 0.66, 0.2), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    patch: shop.paint("meadowPatch", rgb(0.44, 0.72, 0.24), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    path: shop.paint("pathFelt", rgb(0.93, 0.83, 0.62), { rough: 1, texture: h.felt, tile: 3, glow: 0.08 }),
    shore: shop.paint("shoreFelt", rgb(0.95, 0.88, 0.66), { rough: 1, texture: h.felt, tile: 3, glow: 0.08 }),
    deep: shop.paint("pondDeep", rgb(0.04, 0.42, 0.5), { rough: 0.8, glow: 0.06 }),
    // the chessmen: lacquered boxwood and ebonised walnut
    light: shop.paint("boxwood", rgb(1, 0.78, 0.46), { rough: 0.3, grain: 0.3, glow: 0.08 }),
    dark: shop.paint("ebony", rgb(0.24, 0.12, 0.07), { rough: 0.25, grain: 0.25, glow: 0.04 }),
    baize: shop.paint("baize", rgb(0.1, 0.46, 0.3), { rough: 1, turf: 0, texture: h.felt, tile: 1.5, glow: 0.05 }),
    ink: shop.paint("ink", rgb(0.08, 0.06, 0.05), { rough: 0.3, glow: 0 }),
    cream: shop.paint("ivory", rgb(0.97, 0.93, 0.82), { rough: 0.3, glow: 0.1 }),
    lily: shop.paint("lilyPad", rgb(0.3, 0.6, 0.2), { rough: 0.4, glow: 0.08 }),
    clockFace: shop.paint("clockFace", rgb(0.99, 0.97, 0.9), { rough: 0.2, glow: 0.12 }),
  };
}

// ---- shapes of my own --------------------------------------------------------------------------------------------------

/** How far a ray from the centre at `angle` runs before it leaves the rectangle (0 when it misses) */
function rayExit(angle: number, x0: number, x1: number, z0: number, z1: number): number {
  const dx = Math.cos(angle), dz = Math.sin(angle);
  let t0 = -Infinity, t1 = Infinity;
  for (const [d, lo, hi] of [[dx, x0, x1], [dz, z0, z1]] as const) {
    if (Math.abs(d) < 1e-9) { if (lo > 0 || hi < 0) return 0; continue; }
    const a = lo / d, b = hi / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 >= Math.max(t0, 0) ? t1 : 0;
}

function ellipse(cx: number, cz: number, rx: number, rz: number, n: number, wob = 0, seed = 0): Pt[] {
  return Array.from({ length: n }, (_, j): Pt => {
    const a = (j / n) * Math.PI * 2, e = 1 + wob * Math.sin(a * 3 + seed) + wob * 0.6 * Math.sin(a * 5 + seed * 2);
    return [cx + Math.cos(a) * rx * e, cz + Math.sin(a) * rz * e];
  });
}

/** Places a part built up +y so its +y runs along `dir` from `from` */
function along(from: Vector3, dir: Vector3): Matrix {
  const d = dir.normalizeToNew();
  const side = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = Vector3.Cross(side, d).normalize(), w = Vector3.Cross(u, d).normalize();
  return Matrix.FromValues(u.x, u.y, u.z, 0, d.x, d.y, d.z, 0, w.x, w.y, w.z, 0, from.x, from.y, from.z, 1);
}

/** The pond's outline relative to its centre, as the old builder drew it, and grown copies of it */
function pondOutline(): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < POND.lobes * 3; i++) {
    const a = (i / (POND.lobes * 3)) * Math.PI * 2;
    const pull = 0.88 + seeded(Math.floor(i / 3), 5) * 0.12;
    const [x, z] = clampToIsland(POND.x + Math.cos(a) * POND.rx * pull, POND.z + Math.sin(a) * POND.rz * pull);
    out.push([x - POND.x, z - POND.z]);
  }
  return out;
}
function grownPond(outline: Pt[], f: number, add: number): Pt[] {
  return outline.map(([x, z]): Pt => {
    const d = Math.hypot(x, z) || 1;
    return clampToIsland(POND.x + x * f + (x / d) * add, POND.z + z * f + (z / d) * add);
  });
}

// ---- the chessmen -----------------------------------------------------------------------------------------------------

/** A felt pad under a piece, as real chessmen have: a thin baize ring showing round the foot */
function pad(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number): void {
  shop.put(p.baize, turn(new Profile([[0, r], [0.22, r]]), 24, 1), at(x, y, z));
}

/** Crenellations: `n` blocks round a ring of radius rr at height y */
function crenels(shop: SetShop, paint: Paint, x: number, y: number, z: number, rr: number, n: number, w: number, d: number, h: number, phase = 0): void {
  for (let k = 0; k < n; k++) {
    const a = phase + (k / n) * Math.PI * 2;
    block(shop, paint, x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, w, h, d, -a - Math.PI / 2);
  }
}

/** A rook: flared foot, waisted body, a crown ring with square merlons */
function rook(shop: SetShop, p: Paints, paint: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  const body = new Profile([
    [0, r * 1.04], [h * 0.05, r * 1.04], [h * 0.055, r * 0.94], [h * 0.1, r * 0.94], [h * 0.15, r * 0.8], [h * 0.6, r * 0.68],
    [h * 0.64, r * 0.84], [h * 0.665, r * 0.84], [h * 0.69, r * 0.74], [h * 0.74, r * 0.92], [h * 0.84, r * 0.98], [h * 0.842, r * 0.7], [h * 0.845, 0],
  ]);
  shop.put(paint, turn(body, 28, 2), at(x, y, z, hash(seed, 1) * Math.PI));
  shop.put(p.brass, turn(new Profile([[h * 0.6, r * 0.71], [h * 0.64, r * 0.87]]), 28, 1), at(x, y, z));
  crenels(shop, paint, x, y + h * 0.84, z, r * 0.8, 6, r * 0.62, r * 0.36, h * 0.15, seed);
  pad(shop, p, x, y, z, r * 1.05);
}

/** A bishop: slim body, a collar, the mitre with its slit facing the field, a ball on top */
function bishop(shop: SetShop, p: Paints, paint: Paint, x: number, y: number, z: number, r: number, h: number): void {
  const body = new Profile([
    [0, r * 1.04], [h * 0.05, r * 1.04], [h * 0.055, r * 0.9], [h * 0.1, r * 0.9], [h * 0.15, r * 0.66], [h * 0.5, r * 0.44],
    [h * 0.53, r * 0.74], [h * 0.56, r * 0.74], [h * 0.59, r * 0.46], [h * 0.62, r * 0.6], [h * 0.75, r * 0.7], [h * 0.87, r * 0.48],
    [h * 0.93, r * 0.22], [h * 0.94, 0],
  ]);
  shop.put(paint, turn(body, 28, 3), at(x, y, z));
  shop.put(paint, ballGeo(r * 0.2, 14), at(x, y + h * 0.97, z));
  shop.put(p.brass, turn(new Profile([[h * 0.525, r * 0.76], [h * 0.565, r * 0.76]]), 28, 1), at(x, y, z));
  // the mitre's slit: a dark wedge across the front
  shop.put(p.dark, box(r * 0.16, h * 0.16, r * 0.5), at(x - r * 0.05, y + h * 0.65, z - r * 0.5, 0, 1, 1, 1, 0, 0.5));
  pad(shop, p, x, y, z, r * 1.05);
}

/** A knight: a turned foot and collar, the horse's head cut from a thick board, looking along `face` (radians about y; 0 = -z) */
function knight(shop: SetShop, p: Paints, paint: Paint, x: number, y: number, z: number, r: number, h: number, face: number): void {
  const foot = new Profile([
    [0, r * 1.04], [h * 0.06, r * 1.04], [h * 0.065, r * 0.9], [h * 0.12, r * 0.9], [h * 0.18, r * 0.72], [h * 0.26, r * 0.66],
    [h * 0.28, r * 0.84], [h * 0.3, r * 0.84], [h * 0.302, 0],
  ]);
  shop.put(paint, turn(foot, 28, 2), at(x, y, z));
  const head: Pt[] = [
    [-0.42, 0], [0.4, 0], [0.36, 0.22], [0.26, 0.4], [0.5, 0.56], [0.74, 0.66], [0.84, 0.78], [0.8, 0.9], [0.6, 1.0], [0.36, 1.06],
    [0.28, 1.22], [0.16, 1.36], [0.06, 1.22], [-0.14, 1.16], [-0.34, 0.98], [-0.46, 0.66], [-0.5, 0.3],
  ];
  const s = (h * 0.7) / 1.36;
  const m = Matrix.Translation(-0.15, 0, 0).multiply(Matrix.Scaling(s, s, 1)).multiply(at(x, y + h * 0.29, z, Math.PI / 2 + face));
  shop.put(paint, cutout(head, r * 1.05), m);
  // the eye and a brass bridle line
  for (const side of [-1, 1]) {
    const e = Matrix.Translation(0.42 * s - 0.15 * s, 0.92 * s, side * r * 0.54).multiply(at(x, y + h * 0.29, z, Math.PI / 2 + face));
    shop.put(p.ink, ballGeo(r * 0.12, 8), e);
  }
  // the mane: a row of walnut ridges down the back of the neck
  for (let k = 0; k < 6; k++) {
    const t = k / 5, mx = (-0.12 - t * 0.32) * s - 0.15 * s, my = (1.18 - t * 0.5) * s;
    shop.put(p.walnut, box(0.5, 0.5, r * 0.5), Matrix.Translation(mx, my, 0).multiply(at(x, y + h * 0.29, z, Math.PI / 2 + face)));
  }
  pad(shop, p, x, y, z, r * 1.05);
}

/** The king: a tall body, collar rings, a flared crown with a brass cross on top */
function king(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, h: number): void {
  const u = h / 23.5;
  const body = new Profile([
    [0, r * 1.02], [1.0 * u, r * 1.02], [1.05 * u, r * 0.92], [2.0 * u, r * 0.92], [2.8 * u, r * 0.74], [3.4 * u, r * 0.66],
    [11 * u, r * 0.5], [14.4 * u, r * 0.46], [14.9 * u, r * 0.66], [15.5 * u, r * 0.66], [15.9 * u, r * 0.5], [16.3 * u, r * 0.72],
    [16.9 * u, r * 0.72], [17.4 * u, r * 0.52], [21.4 * u, r * 0.82], [21.9 * u, r * 0.82], [22.5 * u, r * 0.6], [23.3 * u, 0],
  ]);
  shop.put(p.light, turn(body, 32, 3), at(x, y, z));
  for (const [y0, rr] of [[14.85, 0.68], [16.25, 0.74], [21.35, 0.84]] as const) {
    shop.put(p.brass, turn(new Profile([[y0 * u, r * rr], [(y0 + 0.4) * u, r * rr]]), 32, 1), at(x, y, z));
  }
  // the cross
  const top = y + 22.6 * u;
  block(shop, p.brass, x, top, z, 1.0, 4.2, 1.0);
  block(shop, p.brass, x, top + 2.2, z, 3.2, 1.0, 1.0);
  pad(shop, p, x, y, z, r * 1.03);
}

/** A pawn standing h tall */
function pawn(shop: SetShop, paint: Paint, x: number, y: number, z: number, h: number): void {
  const body = new Profile([
    [0, h * 0.3], [h * 0.08, h * 0.3], [h * 0.1, h * 0.24], [h * 0.16, h * 0.24], [h * 0.22, h * 0.16], [h * 0.52, h * 0.1],
    [h * 0.55, h * 0.2], [h * 0.58, h * 0.2], [h * 0.6, h * 0.1], [h * 0.64, h * 0.08], [h * 0.65, 0],
  ]);
  shop.put(paint, turn(body, 16, 2), at(x, y, z));
  shop.put(paint, ballGeo(h * 0.19, 14), at(x, y + h * 0.8, z));
}

/** A curtain wall: an oak board block whose field face is a chessboard of maple and walnut squares, pawns standing along its top */
function curtain(shop: SetShop, p: Paints, x: number, z: number, span: number, seed: number): void {
  const front = z - WALL_DEPTH / 2;
  block(shop, p.oak, x, 0, z, span, WALL_H, WALL_DEPTH);
  const cols = Math.max(4, Math.round(span / 1.6)), rows = Math.round((WALL_H - 0.6) / 1.6);
  const sw = (span - 0.4) / cols, sh = (WALL_H - 0.6) / rows;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const paint = (c + r + seed) % 2 ? p.light : p.dark;
      shop.put(paint, box(sw, sh, 0.08), at(x - span / 2 + 0.2 + sw * (c + 0.5), 0.3 + r * sh, front - 0.04));
    }
  }
  // a maple rail along the top edge, then the pawns
  shop.put(p.maple, box(span, 0.4, WALL_DEPTH + 0.3), at(x, WALL_H, z));
  const n = Math.max(2, Math.round(span / 2.3));
  for (let k = 0; k < n; k++) {
    const px = x - span / 2 + (span * (k + 0.5)) / n;
    pawn(shop, (k + seed) % 2 ? p.light : p.dark, px, WALL_H + 0.4, front + 1.1, 2.5);
  }
}

/** The gatehouse: a boxwood board with a round-headed gateway, an oak door shut in it, a chequer band and pawns on top */
function gatehouse(shop: SetShop, p: Paints): void {
  const [gx, gz] = GATE;
  const W = 10.4, H = 12.4, R = 4, SPRING = 3.8;
  const outline: Pt[] = [[-W / 2, 0], [-R, 0], [-R, SPRING]];
  for (let j = 1; j < 16; j++) { const a = Math.PI - (j / 16) * Math.PI; outline.push([Math.cos(a) * R, SPRING + Math.sin(a) * R]); }
  outline.push([R, SPRING], [R, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]);
  shop.put(p.light, cutout(outline, 6), at(gx, 0, WALL_Z));
  // the door: oak planks in the arch, walnut strap hinges, brass studs and a ring
  const door: Pt[] = [[-R, 0], [R, 0], [R, SPRING]];
  for (let j = 1; j < 16; j++) { const a = (j / 16) * Math.PI; door.push([Math.cos(a) * R, SPRING + Math.sin(a) * R]); }
  door.push([-R, SPRING]);
  shop.put(p.oak, cutout(door, 0.6), at(gx, 0, gz + 0.1));
  for (let k = -3; k <= 3; k++) {
    const hgt = SPRING + Math.sqrt(Math.max(0, R * R - (k * 1.1) ** 2)) - 0.3;
    shop.put(p.walnut, box(0.12, hgt, 0.1), at(gx + k * 1.1 + 0.55, 0, gz - 0.25));
  }
  for (const y of [1.6, 5.2]) {
    shop.put(p.ink, box(7.2, 0.4, 0.14), at(gx, y, gz - 0.28));
    for (let k = -3; k <= 3; k++) shop.put(p.brass, ballGeo(0.16, 8), at(gx + k * 1.05, y + 0.2, gz - 0.36));
  }
  shop.put(p.brass, turn(new Profile([[-0.08, 0.5], [0.08, 0.5]]), 16, 1), at(gx + 1.4, 3.2, gz - 0.4, 0, 1, 1, 1, Math.PI / 2));
  // a chequer band under the top and pawns along it
  const cols = 8, sw = (W - 0.4) / cols;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < 2; r++) shop.put((c + r) % 2 ? p.light : p.dark, box(sw, 1.3, 0.08), at(gx - W / 2 + 0.2 + sw * (c + 0.5), H - 3 + r * 1.3, WALL_Z - 3.04));
  }
  shop.put(p.maple, box(W + 0.3, 0.4, 6.3), at(gx, H, WALL_Z));
  for (let k = 0; k < 4; k++) pawn(shop, k % 2 ? p.dark : p.light, gx - W / 2 + (W * (k + 0.5)) / 4, H + 0.4, WALL_Z - 1.9, 2.5);
}

/** The toppled rook in the meadow: lying along the old fallen tower's colliders, its crown toward the castle */
function fallenRook(shop: SetShop, p: Paints): void {
  const [a, b] = [FALLEN[0], FALLEN[FALLEN.length - 1]];
  const dir = new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize();
  const r = 1.36, h = 10.2;
  const foot = new Vector3(a[0], r, a[1]).subtract(dir.scale(1.4));
  const m = along(foot, dir);
  const body = new Profile([
    [0, r * 1.04], [h * 0.05, r * 1.04], [h * 0.055, r * 0.94], [h * 0.1, r * 0.94], [h * 0.15, r * 0.8], [h * 0.6, r * 0.68],
    [h * 0.64, r * 0.84], [h * 0.665, r * 0.84], [h * 0.69, r * 0.74], [h * 0.74, r * 0.92], [h * 0.84, r * 0.98], [h * 0.842, r * 0.7], [h * 0.845, 0],
  ]);
  shop.put(p.dark, turn(body, 24, 2), m);
  shop.put(p.brass, turn(new Profile([[h * 0.6, r * 0.71], [h * 0.64, r * 0.87]]), 24, 1), m);
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2 + 0.3;
    // a merlon in rook space, carried to the world by the lying matrix
    const local = at(Math.cos(ang) * r * 0.8, h * 0.84, Math.sin(ang) * r * 0.8, -ang - Math.PI / 2);
    shop.put(p.dark, box(r * 0.62, h * 0.15, r * 0.36), local.multiply(m));
  }
  shop.put(p.baize, turn(new Profile([[0, r * 1.05], [0.2, r * 1.05]]), 24, 1), m);
  // two merlons knocked off and lying in the grass
  block(shop, p.dark, b[0] + 2.2, 0, b[1] + 1.6, 0.9, 0.5, 0.85, 0.7);
  block(shop, p.dark, b[0] - 1.6, 0, b[1] + 2.6, 0.9, 0.5, 0.85, 2.1);
}

/** A chess clock on the old cottage's footprint: a walnut case with a sloped front, two ivory dials, two brass plungers */
function chessClock(shop: SetShop, p: Paints, x: number, z: number, yaw: number): void {
  const W = 4.8, D = 4.6, HB = 3.2, HF = 2.0;
  // the case in profile (depth along local x' = local z): built as a cutout in (depth, height), then turned so its width runs along local x
  const side: Pt[] = [[-D / 2, 0], [D / 2, 0], [D / 2, HB], [-D / 2 + 0.8, HF + 0.2], [-D / 2, HF]];
  const place = (lx: number, ly: number, lz: number) => at(lx, ly, lz).multiply(at(x, 0, z, yaw));
  shop.put(p.walnut, cutout(side.map(([d, hh]): Pt => [d, hh]), W), Matrix.RotationY(-Math.PI / 2).multiply(place(0, 0, 0)));
  // the dials on the sloped front (facing local -z), tilted back
  const tilt = Math.atan2(HB - HF - 0.2, D - 0.8);
  for (const side2 of [-1, 1]) {
    const cx = side2 * W * 0.24;
    const m = at(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2 + tilt).multiply(place(cx, (HF + HB) / 2 + 0.05, 0.05));
    shop.put(p.brass, turn(new Profile([[0, 1.0], [0.18, 1.0]]), 24, 1), m);
    shop.put(p.clockFace, turn(new Profile([[0, 0.86], [0.24, 0.86]]), 24, 1), m);
    // the hands
    const hand = at(0, 0.26, 0, side2 * 0.6).multiply(m);
    shop.put(p.ink, box(0.1, 0.06, 0.7), Matrix.Translation(0, 0, 0.3).multiply(hand));
    shop.put(p.ink, box(0.08, 0.06, 0.5), Matrix.Translation(0.2, 0, 0).multiply(at(0, 0.26, 0, side2 * 0.6 + 1.6)).multiply(m));
    // the plungers on top
    shop.put(p.brass, turn(new Profile([[0, 0.22], [0.6, 0.2], [0.65, 0.42], [0.85, 0.42], [0.9, 0]]), 12, 2), place(cx, HB - 0.25 + (side2 > 0 ? 0 : -0.3), D / 2 - 0.9));
  }
  // little turned feet
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shop.put(p.brass, ballGeo(0.22, 8), place(dx * (W / 2 - 0.4), 0, dz * (D / 2 - 0.4)));
}

/** The open chess box: an oak tray lined with baize, its chequered lid stood up open behind, spare pawns lying in it */
function chessBox(shop: SetShop, p: Paints, x: number, z: number, yaw: number): void {
  const W = 4.8, D = 4.6, H = 1.4, T = 0.3;
  const place = (lx: number, ly: number, lz: number, ry = 0, rx = 0) => at(lx, ly, lz, ry, 1, 1, 1, rx).multiply(at(x, 0, z, yaw));
  shop.put(p.oak, box(W, 0.3, D), place(0, 0, 0));
  shop.put(p.oak, box(W, H, T), place(0, 0, -D / 2 + T / 2));
  shop.put(p.oak, box(W, H, T), place(0, 0, D / 2 - T / 2));
  shop.put(p.oak, box(T, H, D), place(-W / 2 + T / 2, 0, 0));
  shop.put(p.oak, box(T, H, D), place(W / 2 - T / 2, 0, 0));
  shop.put(p.baize, box(W - T * 2, 0.05, D - T * 2), place(0, 0.3, 0));
  // the lid: hinged on the back edge and stood upright, its inner face a small chessboard
  shop.put(p.oak, box(W, D * 0.9, 0.3), place(0, H, D / 2 - 0.15));
  const n = 6, sw = (W - 0.4) / n, sh = (D * 0.9 - 0.4) / n;
  for (let c = 0; c < n; c++) for (let r = 0; r < n; r++) {
    shop.put((c + r) % 2 ? p.light : p.dark, box(sw, sh, 0.06), place(-W / 2 + 0.2 + sw * (c + 0.5), H + 0.2 + r * sh, D / 2 - 0.33));
  }
  shop.put(p.brass, box(0.5, 0.5, 0.12), place(-W / 2 + 0.8, H - 0.3, D / 2 - 0.02));
  shop.put(p.brass, box(0.5, 0.5, 0.12), place(W / 2 - 0.8, H - 0.3, D / 2 - 0.02));
  // spare pawns lying in the tray
  const lying = (lx: number, lz: number, ry: number, paint: Paint) => {
    const hh = 1.9, rr = hh * 0.3;
    const body = new Profile([[0, hh * 0.3], [hh * 0.08, hh * 0.3], [hh * 0.1, hh * 0.24], [hh * 0.16, hh * 0.24], [hh * 0.22, hh * 0.16], [hh * 0.52, hh * 0.1], [hh * 0.55, hh * 0.2], [hh * 0.58, hh * 0.2], [hh * 0.6, hh * 0.1], [hh * 0.64, hh * 0.08], [hh * 0.65, 0]]);
    const m = at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2).multiply(place(lx, 0.35 + rr, lz, ry));
    shop.put(paint, turn(body, 14, 2), m);
    shop.put(paint, ballGeo(hh * 0.19, 12), at(0, hh * 0.8, 0).multiply(m));
  };
  lying(-1.2, -1.4, 0.2, p.light);
  lying(0.6, -0.6, -0.3, p.dark);
  lying(-0.4, 0.6, 1.4, p.light);
}

/** A stack of draughts: turned discs piled a little askew, for a big round collider */
function draughts(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, seed: number): void {
  const disc = turn(new Profile([[0, r * 0.94], [0.06, r], [0.5, r], [0.56, r * 0.94]]), 24, 1);
  const n = 3 + Math.floor(hash(seed, 7) * 3);
  for (let k = 0; k < n; k++) {
    const dx = (hash(seed + k, 8) - 0.5) * r * 0.12, dz = (hash(seed + k, 9) - 0.5) * r * 0.12;
    shop.put(k % 2 ? p.dark : p.light, disc, at(x + dx, y + k * 0.56, z + dz));
  }
}

// ---- the design ------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "m2wood");
    const p = chessPaints(shop);
    const undo = room(shop, LOOK);

    // ---- the room: a painted summer countryside, the bench, and the giant chessboard the island stands on
    const painting = paintBackdrop(scene, "m2wood_backdropTex", {
      skyTop: "#3f9fe8", skyLow: "#d4efff", cloud: "#ffffff", clouds: 7,
      hills: ["#a8dc70", "#6cc04a", "#46a43a"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { radius: 118, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 44 });
    workbench(shop, p, BENCH_Y);
    const half = SQUARE * 4;
    shop.put(p.walnut, box(half * 2 + 6, CHESS_Y - BENCH_Y, half * 2 + 6), at(0, BENCH_Y, 0));
    for (let c = 0; c < 8; c++) for (let r = 0; r < 8; r++) {
      const x0 = -half + c * SQUARE, z0 = -half + r * SQUARE;
      shop.put((c + r) % 2 ? p.maple : p.walnut, cap([[x0, z0], [x0 + SQUARE, z0], [x0 + SQUARE, z0 + SQUARE], [x0, z0 + SQUARE]], CHESS_Y + 0.01));
    }

    // ---- the island's outline: the old rim, pushed out wherever a placement zone reaches past it
    const zones = (layout.placementZones ?? layout.zones).map((zn) => [
      zn.center.x - zn.size.x / 2, zn.center.x + zn.size.x / 2, zn.center.z - zn.size.z / 2, zn.center.z + zn.size.z / 2,
    ] as const);
    const islandR = (a: number) => {
      const [x, z] = rimAt(a);
      let r = Math.hypot(x, z) + 0.8;
      for (const [x0, x1, z0, z1] of zones) {
        const t = rayExit(a, x0, x1, z0, z1);
        if (t > 0) r = Math.max(r, t + 1.5);
      }
      return r;
    };
    const STEP = 2;
    const raw = Array.from({ length: 360 / STEP }, (_, k) => islandR(k * STEP * DEG));
    const radii = raw.map((r, k) => {
      const n = raw.length;
      let m = r;
      for (let d = -3; d <= 3; d++) m = Math.max(m, raw[(k + d + n) % n] - Math.abs(d) * 0.9);
      return m;
    });
    const outlineAt = (extra: number): Pt[] => radii.map((r, k) => {
      const a = k * STEP * DEG;
      return [Math.cos(a) * (r + extra), Math.sin(a) * (r + extra)];
    });
    const radiusAt = (x: number, z: number) => {
      const a = (Math.atan2(z, x) / DEG + 360) % 360, k = a / STEP, k0 = Math.floor(k) % radii.length, k1 = (k0 + 1) % radii.length, t = k - Math.floor(k);
      return radii[k0] * (1 - t) + radii[k1] * t;
    };
    const onBoard = (x: number, z: number, pad = 0) => Math.hypot(x, z) < radiusAt(x, z) - pad;

    // ---- the island: green felt on a thick board, its plies down to the chessboard
    const rim = outlineAt(0);
    let flat = true;
    for (let x = -60; x <= 60 && flat; x += 3) for (let z = -54; z <= 54; z += 3) if (Math.abs(height(x, z)) > 0.01) { flat = false; break; }
    if (flat) shop.put(p.grass, cap(rim, 0), undefined, { pick: true });
    else shop.put(p.grass, sheet(height, -64, 64, -58, 58, 1, (x, z) => onBoard(x, z, -0.3)), undefined, { pick: true });
    shop.put(p.ply, plyWall(rim, 0, CHESS_Y, { ply: 1.1 }));
    shop.put(p.walnut, plyWall(outlineAt(0.1), 0.08, -0.3, { ply: 99 }));

    // ---- the lawn mown in a chequer of 6 m squares, every other one a hair lighter: the board under the board, faint enough to fight on
    p.grass.mat.roughness = p.patch.mat.roughness = 0.9;
    if (flat) {
      const S = 6, shoreOf = (x: number, z: number) => ((x - POND.x) / (POND.rx + 4)) ** 2 + ((z - POND.z) / (POND.rz + 4)) ** 2 < 1;
      for (let i = -10; i < 10; i++) for (let j = -9; j < 9; j++) {
        if ((i + j) & 1) continue;
        const x0 = i * S, z0 = j * S, x1 = x0 + S, z1 = z0 + S;
        const corners: Pt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
        if (corners.some(([x, z]) => !onBoard(x, z, 1.2) || shoreOf(x, z))) continue;
        shop.put(p.patch, cap(corners, 0.008), undefined, { pick: true });
      }
    }

    // ---- the dirt paths: pale sand felt, straight runs with round joints
    PATHS.forEach((line, n) => {
      const y = 0.03 + n * 0.003;
      line.forEach(([x1, z1], i) => {
        shop.put(p.path, cap(ellipse(x1, z1, PATH_WIDTH / 2, PATH_WIDTH / 2, 16), y), undefined, { pick: true });
        if (i === 0) return;
        const [x0, z0] = line[i - 1];
        const l = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / l) * PATH_WIDTH / 2, nz = ((x1 - x0) / l) * PATH_WIDTH / 2;
        shop.put(p.path, cap([[x0 + nx, z0 + nz], [x0 - nx, z0 - nz], [x1 - nx, z1 - nz], [x1 + nx, z1 + nz]], y), undefined, { pick: true });
      });
    });

    // ---- the pond: a sand shore, the deep bed, poured resin, lily pads
    {
      const base = pondOutline();
      const water = grownPond(base, 1, 0), shore = grownPond(base, 1, 1.6), deep = grownPond(base, 0.6, 0);
      shop.put(p.shore, cap(shore, 0.05), undefined, { pick: true });
      resin(shop, water, 0.12, rgb(0.08, 0.72, 0.74), 0.05);
      shop.put(p.deep, cap(deep, 0.08));
      for (let k = 0; k < 9; k++) {
        const x = POND.x + (hash(k, 401) - 0.5) * 44, z = POND.z + (hash(k, 402) - 0.5) * 12;
        if (((x - POND.x) / (POND.rx * 0.8)) ** 2 + ((z - POND.z) / (POND.rz * 0.75)) ** 2 > 1) continue;
        const pad: Pt[] = [];
        for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 1.8 + 0.3; pad.push([x + Math.cos(a) * 1.1, z + Math.sin(a) * 1.1]); }
        pad.push([x, z]);
        shop.put(p.lily, cap(pad, 0.14));
        if (k % 3 === 0) shop.put(p.cream, ballGeo(0.3, 8), at(x + 0.3, 0.14, z - 0.2, 0, 1, 0.6, 1));
      }
    }

    // ---- the castle of chessmen
    const [gx] = GATE;
    RUNS.forEach(([from, to, dz], k) => {
      for (const side of [-1, 1]) curtain(shop, p, gx + side * (from + (to - from) / 2), WALL_Z + dz, to - from, k + (side > 0 ? 1 : 0));
    });
    for (const side of [-1, 1]) {
      TOWERS.forEach(([offset, r, h, dz], k) => {
        const x = gx + side * offset, z = WALL_Z + dz - 0.6;
        if (k === 0) rook(shop, p, p.light, x, 0, z, r, h, k * 2 + side);
        else if (k === 1) bishop(shop, p, p.light, x, 0, z, r, h + 1.5);
        else if (k === 2) rook(shop, p, p.dark, x, 0, z, r, h, k * 2 + side);
        // the knights look in along the wall toward the gate, turned a little to the field, so their heads show in profile
        else knight(shop, p, p.dark, x, 0, z, r, h, side * 1.1);
      });
    }
    king(shop, p, KEEP.x, 0, KEEP.z, KEEP.r, KING_H);
    gatehouse(shop, p);

    // ---- the meadow's chess props
    fallenRook(shop, p);
    chessClock(shop, p, COTTAGES[0][0], COTTAGES[0][1], -0.35);
    chessBox(shop, p, COTTAGES[1][0], COTTAGES[1][1], 0.5);

    // ---- every other collider: turned trees, draughts stacks, blocks
    const near = (o: Obstacle, x: number, z: number, d = 0.7) => Math.hypot(o.center.x - x, o.center.z - z) < d;
    const castleBits: Array<[number, number]> = [[KEEP.x, KEEP.z], GATE];
    for (const side of [-1, 1]) {
      TOWERS.forEach(([offset, , , dz]) => castleBits.push([gx + side * offset, WALL_Z + dz - 0.6]));
      RUNS.forEach(([from, to, dz]) => castleBits.push([gx + side * (from + (to - from) / 2), WALL_Z + dz]));
    }
    const kinds: TreeKind[] = ["lollipop", "pear", "poplar", "lollipop", "pine"];
    const leaves = [p.leafLight, p.leafDark, p.leafOlive];
    let t = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center, y = height(x, z);
      if (castleBits.some(([cx, cz]) => near(o, cx, cz))) continue;
      if (FALLEN.some(([fx, fz]) => near(o, fx, fz)) || COTTAGES.some(([cx, cz]) => near(o, cx, cz))) continue;
      if (!onBoard(x, z, -1)) continue;
      t++;
      if (o.type === "box") {
        block(shop, [p.ochre, p.cream, p.sage][t % 3], x, y, z, o.halfX * 2, 1.4 + hash(t, 221), o.halfZ * 2);
        continue;
      }
      if (o.radius > 1.05) { draughts(shop, p, x, y, z, o.radius, t); continue; }
      // a small collider inside a big round one is covered by its draughts stack
      if (layout.obstacles.some((q) => q !== o && q.type === "cylinder" && q.radius > 1.05 && Math.hypot(q.center.x - x, q.center.z - z) < q.radius)) continue;
      // trees in front of the wall stay short so the chessmen show over them
      const front = z > 12 && z < 26 && Math.abs(x - gx) < 46;
      const h = front ? 4.6 + hash(t, 223) * 1.6 : 6 + hash(t, 223) * 3;
      const kind = front ? (t % 2 ? "lollipop" : "pear") : kinds[t % kinds.length];
      turnedTree(shop, p, kind, x, y, z, h, kind === "pine" ? p.leafDark : leaves[t % leaves.length], t);
    }

    // ---- flower drifts along the edge of the lawn, clear of the castle
    const pin = turn(new Profile([[0, 0.05], [0.45, 0.035], [0.55, 0.035]]), 5, 1);
    const head = turn(new Profile([[-0.15, 0], [0, 0.17], [0.15, 0]]), 8, 2);
    for (let c = 0; c < 30; c++) {
      const a = hash(c, 111) * Math.PI * 2, [rx, rz] = rimAt(a), rr = Math.hypot(rx, rz), f = (rr - 3 - hash(c, 112) * 4) / rr;
      const cx = rx * f, cz = rz * f;
      if (cz > 14 && Math.abs(cx - gx) < 44) continue;
      if (((cx - POND.x) / (POND.rx + 4)) ** 2 + ((cz - POND.z) / (POND.rz + 4)) ** 2 < 1) continue;
      if (layout.obstacles.some((o) => Math.hypot(o.center.x - cx, o.center.z - cz) < ("radius" in o ? o.radius : Math.max(o.halfX, o.halfZ)) + 2)) continue;
      for (let k = 0; k < 7; k++) {
        const x = cx + (hash(c * 7 + k, 113) - 0.5) * 3, z = cz + (hash(c * 7 + k, 114) - 0.5) * 2.2;
        shop.put(p.walnut, pin, at(x, 0, z));
        shop.put((c + k) % 3 ? p.cream : p.ochre, head, at(x, 0.6, z));
      }
    }

    shop.finish();
    return undo;
  },
};
export default design;

