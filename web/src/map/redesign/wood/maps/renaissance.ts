// Renaissance, Turned wood: "the architect's model". The city square is a master builder's presentation model standing on his drafting
// table: a grey-painted board inlaid with a grid of ivory marble strips and a compass-rose star in the middle, walled in by painted toy-block
// palazzi with pointed windows, green shutters and orange hipped roofs, the rose-and-ivory gothic palace across the back with its walk-in
// arcade, the two-storey cream loggia wrapping the back left corner, a covered bridge on an arch at the back right. A resin canal with two
// humped footbridges runs along the front, and past the low front terrace the board's front lip is a poured lagoon with toy gondolas moored at
// striped poles. Round the model lie the architect's tools at giant scale: a brass pair of dividers standing astride the right side, a goose
// quill in an inkwell at the back left, a set square, a scale ruler, rolled plans and his spectacles left on the plan sheet.
// Layout (kept): every building's footprint, the walk-in arcades, the open alley under the covered bridge, the canal and the paved square come
// from map/tabs/renaissance.ts (its numbers are copied below); the left row's end is read off its collider.
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  turnedTree, workbench, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------
const PALACE = { z: 31, wide: 36, deep: 8, arcade: 3.2 };
const STOREY = 3.2;
const PAVE = { x0: -43.5, x1: 43.5, z0: -24.45, z1: 29.55 };
const CANAL = { z0: -29.9, z1: -24.9, x: 43.4 };

// ---- the set's own numbers -----------------------------------------------------------------------------------------
const BENCH_Y = -5;
const BOARD = { x0: -56, x1: 56, z0: -52, z1: 50 };
const LAGOON_Z = -37.4;

const LOOK: RoomLook = { ...WORKSHOP_DAY, lampPower: 1.45, fillPower: 0.45, haze: 8 };

interface Paints extends HousePaints {
  field: Paint; cell: Paint; margin: Paint; inlay: Paint; ivory: Paint; rose: Paint; roseDeep: Paint; shade: Paint; glass: Paint; roof: Paint;
  shutter: Paint; walls: Paint[]; inner: Paint; water: Paint; bed: Paint; paper: Paint; ink: Paint; steel: Paint; quill: Paint;
  lens: Paint; box: Paint; bloom: Paint;
}

function modelPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const water = shop.paint("resinWater", rgb(0.1, 0.72, 0.74), { rough: 0.06, glow: 0.12, alpha: 0.82 });
  water.mat.metallic = 0.05;
  // a warm pale stone grey (Istrian stone), light enough that blue reads on it as well as red
  const field = shop.paint("pavingGrey", rgb(0.72, 0.69, 0.63), { glow: 0.06 });
  const cell = shop.paint("pavingLight", rgb(0.79, 0.77, 0.71), { glow: 0.06 });
  // the square's paint is matt (past the house gloss cap), so the floor shows its own grey and not the lamp's sheen
  field.mat.roughness = cell.mat.roughness = 0.95;
  return {
    ...h,
    // the square: a pale grey painted board, cool enough for red and light enough for blue
    field,
    cell,
    margin: shop.paint("boardGrey", rgb(0.6, 0.6, 0.57), { rough: 0.5, texture: h.grain, tile: 7, glow: 0.07 }),
    inlay: shop.paint("marbleInlay", rgb(0.98, 0.97, 0.93), { rough: 0.25, glow: 0.12 }),
    ivory: shop.paint("ivory", rgb(0.98, 0.95, 0.87), { rough: 0.3, texture: h.grain, tile: 3, glow: 0.1 }),
    rose: shop.paint("palaceRose", rgb(0.98, 0.84, 0.8), { rough: 0.3, texture: h.grain, tile: 3, glow: 0.09 }),
    roseDeep: shop.paint("palaceLozenge", rgb(0.9, 0.66, 0.62), { rough: 0.3, glow: 0.08 }),
    shade: shop.paint("shade", rgb(0.22, 0.17, 0.2), { rough: 0.4, glow: 0.02 }),
    glass: shop.paint("glass", rgb(0.55, 0.88, 0.86), { rough: 0.08, glow: 0.18 }),
    roof: shop.paint("roofTile", rgb(0.9, 0.5, 0.26), { rough: 0.35, texture: h.grain, tile: 2.5, glow: 0.08 }),
    shutter: shop.paint("shutterGreen", rgb(0.26, 0.56, 0.4), { rough: 0.3, glow: 0.06 }),
    walls: [
      shop.paint("wallOchre", rgb(0.96, 0.74, 0.4), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.08 }),
      shop.paint("wallPeach", rgb(0.97, 0.78, 0.68), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.08 }),
      shop.paint("wallCream", rgb(0.97, 0.91, 0.76), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.08 }),
      shop.paint("wallStraw", rgb(0.98, 0.86, 0.52), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.08 }),
      shop.paint("wallPistachio", rgb(0.76, 0.86, 0.62), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.08 }),
    ],
    inner: shop.paint("loggiaInner", rgb(0.84, 0.77, 0.64), { rough: 0.4, glow: 0.05 }),
    water,
    bed: shop.paint("resinBed", rgb(0.04, 0.4, 0.44), { rough: 0.8, glow: 0.05 }),
    paper: shop.paint("planPaper", rgb(0.97, 0.92, 0.78), { rough: 0.8, glow: 0.08 }),
    ink: shop.paint("ink", rgb(0.09, 0.07, 0.06), { rough: 0.3, glow: 0 }),
    steel: shop.paint("steel", rgb(0.62, 0.64, 0.66), { rough: 0.2, metal: 0.7, glow: 0.04 }),
    quill: shop.paint("quillVane", rgb(1, 0.98, 0.93), { rough: 0.45, glow: 0.12 }),
    lens: shop.paint("lens", rgb(0.8, 0.95, 0.95), { rough: 0.05, glow: 0.15, alpha: 0.45 }),
    box: shop.paint("planterBox", rgb(0.78, 0.5, 0.3), { rough: 0.4, glow: 0.06 }),
    bloom: shop.paint("bloomYellow", rgb(1, 0.84, 0.3), { rough: 0.3, glow: 0.12 }),
  };
}

// ---- shapes of my own ---------------------------------------------------------------------------------------------------

/** A frame for a row of buildings: local x runs along the front, y up, local z goes back into the building from its front face */
const frame = (x: number, z: number, yaw: number): Matrix => at(x, 0, z, yaw);
/** A part placed in a frame */
const on = (f: Matrix, u: number, y: number, d: number, ry = 0, rx = 0, rz = 0): Matrix => at(u, y, d, ry, 1, 1, 1, rx, rz).multiply(f);

/** A toy block with softened edges placed by a matrix (set.ts `block`, for frames) */
function bev(shop: SetShop, paint: Paint, m: Matrix, w: number, h: number, d: number): void {
  const e = Math.min(w, h, d) * 0.06;
  shop.put(paint, box(w - e * 2, h, d - e * 2), m);
  shop.put(paint, box(w, h - e * 2, d - e * 2), Matrix.Translation(0, e, 0).multiply(m));
  shop.put(paint, box(w - e * 2, h - e * 2, d), Matrix.Translation(0, e, 0).multiply(m));
}

/** A low hipped roof: a four-sided turned frustum squared to w x d, h tall */
function hipRoof(shop: SetShop, paint: Paint, m: Matrix, w: number, d: number, h: number): void {
  const g = turn(new Profile([[0, 1], [1, 0.2]]), 4, 1);
  shop.put(paint, g, Matrix.RotationY(Math.PI / 4).multiply(Matrix.Scaling(w / Math.SQRT2, h, d / Math.SQRT2)).multiply(m));
}

/** Points of a lancet arch from (a, s) up to the apex and down to (-a, s); r >= a is its radius */
function lancet(a: number, s: number, r: number, n = 6): Pt[] {
  const top = Math.acos((r - a) / r), right: Pt[] = [], left: Pt[] = [];
  for (let j = 0; j <= n; j++) {
    const t = (j / n) * top;
    right.push([-(r - a) + r * Math.cos(t), s + r * Math.sin(t)]);
  }
  for (let j = n - 1; j >= 0; j--) {
    const t = (j / n) * top;
    left.push([(r - a) - r * Math.cos(t), s + r * Math.sin(t)]);
  }
  return [...right, ...left];
}
/** Points of a round arch from (a, s) over to (-a, s) */
function roundHead(a: number, s: number, n = 10): Pt[] {
  return Array.from({ length: n + 1 }, (_, j): Pt => [Math.cos((j / n) * Math.PI) * a, s + Math.sin((j / n) * Math.PI) * a]);
}
/** A pointed-headed panel (a window, a doorway), 2a wide, springing at s */
const pointedPanel = (a: number, s: number, r: number): Pt[] => [[-a, 0], [a, 0], ...lancet(a, s, r)];
/** A round-headed panel */
const roundPanel = (a: number, s: number): Pt[] => [[-a, 0], [a, 0], ...roundHead(a, s)];
/** The board over an arch between two columns: a bay `2 hb` wide from the springing s to `top`, the arch's hole cut out of its foot */
function spandrel(hb: number, head: Pt[], s: number, top: number): Pt[] {
  return [[-hb, s], ...head.slice().reverse(), [hb, s], [hb, top], [-hb, top]];
}

/** Places a part built up +y so its +y runs along `dir` from `from` */
function along(from: Vector3, dir: Vector3): Matrix {
  const d = dir.normalizeToNew();
  const side = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = Vector3.Cross(side, d).normalize(), w = Vector3.Cross(u, d).normalize();
  return Matrix.FromValues(u.x, u.y, u.z, 0, d.x, d.y, d.z, 0, w.x, w.y, w.z, 0, from.x, from.y, from.z, 1);
}

/** A turned column standing h tall, radius r, placed by a matrix */
function pillar(shop: SetShop, paint: Paint, m: Matrix, h: number, r: number): void {
  const f = new Profile([[0, r * 1.35], [r * 0.5, r * 1.35], [r * 0.6, r * 1.02], [h * 0.5, r * 0.94], [h - r * 0.7, r * 0.9], [h - r * 0.5, r * 1.3], [h, r * 1.4]]);
  shop.put(paint, turn(f, 12, 2), m);
}

// ---- the buildings ----------------------------------------------------------------------------------------------------

/** One painted toy-block town house in a frame: u its middle along the row, w wide, D deep */
function house(shop: SetShop, p: Paints, f: Matrix, u: number, w: number, D: number, floors: number, wall: Paint, seed: number, back = false): void {
  const H = floors * STOREY;
  bev(shop, wall, on(f, u, 0, D / 2), w - 0.12, H, D);
  shop.put(p.ivory, box(w + 0.1, 0.45, D + 0.3), on(f, u, H, D / 2));
  if (hash(seed, 2) < 0.6) hipRoof(shop, p.roof, on(f, u, H + 0.45, D / 2), w * 0.98, D + 0.1, 1.8 + hash(seed, 3) * 0.9);
  else {
    // a crenellated front: a parapet course with pointed ivory merlons, the flat roof behind it tiled
    shop.put(p.roof, box(w - 0.3, 0.2, D - 0.4), on(f, u, H + 0.45, D / 2 + 0.1));
    shop.put(p.ivory, box(w + 0.1, 0.7, 0.5), on(f, u, H + 0.45, 0.1));
    const spike = turn(new Profile([[0, 0.38], [0.5, 0.38], [1.1, 0]]), 4, 1);
    for (let m = -w / 2 + 0.6; m <= w / 2 - 0.5; m += 1.25) shop.put(p.ivory, spike, on(f, u + m, H + 1.15, 0.1, Math.PI / 4));
  }
  // the ground arcade: dark round-headed openings and an ivory string course above
  const arches = Math.max(2, Math.floor(w / 2.6));
  for (let i = 0; i < arches; i++) {
    const ux = u + (i + 0.5 - arches / 2) * (w / arches);
    shop.put(p.ivory, cutout(roundPanel(0.85, 1.45), 0.08), on(f, ux, 0, -0.03));
    shop.put(p.shade, cutout(roundPanel(0.68, 1.4), 0.08), on(f, ux, 0, -0.08));
  }
  shop.put(p.ivory, box(w + 0.04, 0.24, 0.34), on(f, u, STOREY - 0.12, -0.05));
  const panes = Math.max(2, Math.floor(w / 2.4));
  for (let fl = 1; fl < floors; fl++) {
    const y = fl * STOREY + 0.55;
    for (let i = 0; i < panes; i++) {
      const ux = u + (i + 0.5 - panes / 2) * (w / panes), pick = hash(seed * 13 + fl * 5 + i, 7);
      shop.put(p.ivory, cutout(pointedPanel(0.52, 1.25, 0.7), 0.08), on(f, ux, y - 0.12, -0.03));
      shop.put(p.shade, cutout(pointedPanel(0.38, 1.15, 0.5), 0.08), on(f, ux, y, -0.08));
      for (const s of [-1, 1]) shop.put(p.shutter, box(0.4, 1.55, 0.08), on(f, ux + s * 0.78, y, -0.06));
      if (fl === 1 && pick < 0.35) {
        shop.put(p.ivory, box(1.9, 0.16, 0.9), on(f, ux, y - 0.2, -0.45));
        shop.put(p.brass, box(1.9, 0.08, 0.08), on(f, ux, y + 0.62, -0.86));
        for (let q = 0; q < 5; q++) shop.put(p.brass, box(0.07, 0.7, 0.07), on(f, ux - 0.88 + q * 0.44, y - 0.05, -0.86));
      } else if (pick < 0.6) {
        shop.put(p.box, box(1.1, 0.3, 0.4), on(f, ux, y - 0.15, -0.22));
        shop.put(p.leafLight, box(1.0, 0.22, 0.34), on(f, ux, y + 0.15, -0.22));
        for (let q = 0; q < 3; q++) shop.put(p.bloom, ballGeo(0.13, 6), on(f, ux - 0.3 + q * 0.3, y + 0.42, -0.34));
      }
    }
    if (back) {
      for (let i = 0; i < panes; i++) {
        const ux = u + (i + 0.5 - panes / 2) * (w / panes);
        shop.put(p.shade, cutout(pointedPanel(0.38, 1.15, 0.5), 0.08), on(f, ux, y, D + 0.04));
        for (const s of [-1, 1]) shop.put(p.shutter, box(0.4, 1.55, 0.08), on(f, ux + s * 0.78, y, D + 0.06));
      }
    }
  }
  if (back) {
    for (let i = 0; i < arches; i++) {
      const ux = u + (i + 0.5 - arches / 2) * (w / arches);
      shop.put(p.shade, cutout(roundPanel(0.6, 1.3), 0.08), on(f, ux, 0, D + 0.04));
    }
  }
}

/** A row of houses filling u 0..len of a frame */
function row(shop: SetShop, p: Paints, f: Matrix, len: number, D: number, floors: [number, number], seed: number, back = false): void {
  const widths: number[] = [];
  let sum = 0;
  for (let k = 0; sum < len - 6; k++) { const w = 7.5 + hash(seed + k, 31) * 3; widths.push(w); sum += w; }
  const scale = len / sum;
  let u = 0;
  widths.forEach((w0, k) => {
    const w = w0 * scale;
    const floors0 = floors[0] + Math.floor(hash(seed + k, 33) * (floors[1] - floors[0] + 1));
    const wall = p.walls[Math.floor(hash(seed + k, 35) * p.walls.length) % p.walls.length];
    house(shop, p, f, u + w / 2, w, D, floors0, wall, seed + k, back);
    u += w;
  });
}

/** The gothic palace across the back: walk-in arcade of pointed arches, loggia, roundels, three great windows, lozenge wall, cresting */
function palace(shop: SetShop, p: Paints): void {
  const F = PALACE.z, W = PALACE.wide, B = F + PALACE.deep, A = F + PALACE.arcade;
  // the ground wall behind the walk-in arcade, with its doorways
  bev(shop, p.rose, at(0, 0, (A + B) / 2), W, 6.5, B - A);
  const n = 8, bay = W / n;
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + bay * (i + 0.5);
    shop.put(p.shade, cutout(pointedPanel(1.0, 2.5, 1.35), 0.1), at(x, 0, A - 0.04));
  }
  // the upper body rests on the arcade
  bev(shop, p.rose, at(0, 6.5, F + PALACE.deep / 2), W + 0.2, 14.5, PALACE.deep);
  // the arcade: stout turned columns and pointed spandrel boards
  for (let i = 0; i <= n; i++) pillar(shop, p.ivory, at(-W / 2 + i * bay, 0, F + 0.45), 3.5, 0.42);
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + bay * (i + 0.5);
    shop.put(p.ivory, cutout(spandrel(bay / 2, lancet(1.85, 3.5, 2.4), 3.5, 6.5), 0.9), at(x, 0, F + 0.45));
  }
  shop.put(p.ivory, box(W + 0.6, 0.3, PALACE.arcade + 0.6), at(0, 6.3, F + PALACE.arcade / 2));
  // the balustrade at the loggia's foot
  shop.put(p.ivory, box(W + 0.4, 0.35, 0.8), at(0, 6.5, F - 0.1));
  shop.put(p.ivory, box(W + 0.4, 0.22, 0.5), at(0, 7.45, F - 0.25));
  const baluster = turn(new Profile([[0, 0.14], [0.12, 0.14], [0.3, 0.2], [0.55, 0.1], [0.62, 0.14], [0.65, 0.14]]), 8, 2);
  for (let x = -W / 2 + 0.3; x <= W / 2 - 0.2; x += 0.6) shop.put(p.ivory, baluster, at(x, 6.85, F - 0.25, 0, 1, 1.0));
  // the loggia: sixteen small pointed openings framed in ivory, slim columns between
  const m = 16, lb = W / m;
  for (let i = 0; i < m; i++) {
    const x = -W / 2 + lb * (i + 0.5);
    shop.put(p.ivory, cutout(pointedPanel(0.88, 2.2, 1.1), 0.06), at(x, 7.7, F - 0.03));
    shop.put(p.shade, cutout(pointedPanel(0.68, 2.1, 0.85), 0.06), at(x, 7.75, F - 0.07));
    shop.put(p.ivory, box(0.34, 3.6, 0.4), at(x - lb / 2, 7.6, F - 0.15));
    // a roundel with a four-lobed cross
    shop.put(p.ivory, turn(new Profile([[0, 0.62], [0.14, 0.62]]), 16, 1), at(x, 11.65, F - 0.12, 0, 1, 1, 1, Math.PI / 2));
    for (const [dx, dy] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) shop.put(p.shade, ballGeo(0.17, 8), at(x + dx, 11.65 + dy, F - 0.14, 0, 1, 1, 0.5));
  }
  shop.put(p.ivory, box(W + 0.4, 0.3, 0.45), at(0, 10.9, F - 0.12));
  shop.put(p.ivory, box(W + 0.6, 0.45, 0.7), at(0, 12.45, F - 0.15));
  // the upper wall: a lozenge pattern of deeper rose, three great pointed windows of pale glass
  const wins = [-W / 3, 0, W / 3];
  for (let r = 0, y = 13.6; y < 20.6; y += 1.0, r++) {
    for (let x = -W / 2 + 0.75 + (r % 2) * 0.75; x < W / 2 - 0.5; x += 1.5) {
      if (wins.some((wx) => Math.abs(x - wx) < 2.9)) continue;
      shop.put(p.roseDeep, box(0.5, 0.5, 0.06), at(x, y - 0.25, F - 0.03, 0, 1, 1, 1, 0, Math.PI / 4));
    }
  }
  for (const x of wins) {
    shop.put(p.ivory, cutout(pointedPanel(2.35, 4.4, 3.0), 0.12), at(x, 13.4, F - 0.06));
    shop.put(p.glass, cutout(pointedPanel(2.0, 4.25, 2.6), 0.1), at(x, 13.65, F - 0.14));
    shop.put(p.ivory, box(0.2, 6.2, 0.1), at(x, 13.65, F - 0.22));
    shop.put(p.ivory, box(4.0, 0.2, 0.1), at(x, 16.4, F - 0.22));
    // a little balcony under each
    shop.put(p.ivory, box(5.0, 0.3, 1.1), at(x, 13.1, F - 0.5));
    shop.put(p.brass, box(5.0, 0.1, 0.1), at(x, 14.1, F - 1.0));
    for (let q = 0; q <= 8; q++) shop.put(p.brass, box(0.08, 0.7, 0.08), at(x - 2.4 + q * 0.6, 13.4, F - 1.0));
  }
  // the cornice and its cresting of pointed merlons
  shop.put(p.ivory, box(W + 0.8, 0.6, PALACE.deep + 0.6), at(0, 21, F + PALACE.deep / 2));
  const spike = turn(new Profile([[0, 0.34], [0.6, 0.34], [1.3, 0]]), 4, 1);
  for (let x = -W / 2 + 0.4; x <= W / 2 - 0.3; x += 1.5) shop.put(p.ivory, spike, at(x, 21.6, F + 0.1, Math.PI / 4));
  // twisted-looking corner shafts
  for (const sx of [-1, 1]) pillar(shop, p.ivory, at(sx * (W / 2 + 0.1), 0, F + 0.1), 21, 0.42);
}

/** The covered bridge from the palace's right side to the pink house: an elliptic stone arch over the open alley, a loggia on top */
function coveredBridge(shop: SetShop, p: Paints): void {
  const cx = 24, cz = 34, half = 6;
  const head: Pt[] = Array.from({ length: 17 }, (_, j): Pt => {
    const a = (j / 16) * Math.PI;
    return [Math.cos(a) * half, 3.8 + Math.sin(a) * 2.9];
  });
  shop.put(p.ivory, cutout(spandrel(half, head, 3.8, 7.3), 4.8), at(cx, 0, cz));
  shop.put(p.rose, box(12.2, 0.4, 5.2), at(cx, 7.3, cz));
  for (const z of [cz - 2.25, cz + 2.25]) {
    for (let i = 0; i <= 4; i++) pillar(shop, p.ivory, at(cx - half + i * 3, 7.7, z), 2.8, 0.2);
    shop.put(p.ivory, box(12, 0.18, 0.3), at(cx, 8.4, z));
  }
  shop.put(p.ivory, box(12.6, 0.4, 5.6), at(cx, 10.5, cz));
  hipRoof(shop, p.roof, at(cx, 10.9, cz), 12.4, 5.4, 1.6);
}

/** The cream two-storey loggia wing: round arches on turned columns, both storeys open 2.6 m deep, a hipped roof */
function loggiaWing(shop: SetShop, p: Paints, f: Matrix, len: number, deep: number, closeFrom: boolean, closeTo: boolean): void {
  const RECESS = 2.6, S = 5.4;
  const cream = p.walls[2];
  bev(shop, p.inner, on(f, len / 2, 0, RECESS + (deep - RECESS) / 2), len, S * 2, deep - RECESS);
  const n = Math.max(2, Math.round(len / 3.3)), bay = len / n;
  for (let s = 0; s < 2; s++) {
    const y0 = s * S;
    for (let i = 0; i <= n; i++) pillar(shop, p.ivory, on(f, i * bay, y0, 0.35), 3.3, 0.28);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * bay;
      shop.put(cream, cutout(spandrel(bay / 2, roundHead(bay / 2 - 0.4, 3.3), 3.3, 5.1), 0.6), on(f, u, y0, 0.35));
      shop.put(p.shade, cutout(roundPanel(0.65, s ? 1.4 : 1.9), 0.08), on(f, u, y0, RECESS - 0.04));
    }
    shop.put(p.ivory, box(len + 0.3, 0.45, 0.9), on(f, len / 2, y0 + 5.0, 0.35));
    shop.put(cream, box(len, 0.3, RECESS), on(f, len / 2, y0 + 5.1, RECESS / 2));
  }
  shop.put(p.ivory, box(len, 0.16, 0.24), on(f, len / 2, S + 1.0, 0.2));
  for (let u = 0.3; u < len; u += 0.55) shop.put(p.ivory, box(0.14, 0.9, 0.14), on(f, u, S + 0.2, 0.2));
  for (const [close, u] of [[closeFrom, 0], [closeTo, len]] as const) if (close) bev(shop, cream, on(f, u, 0, deep / 2), 0.7, S * 2, deep);
  shop.put(p.ivory, box(len + 0.6, 0.5, deep + 0.6), on(f, len / 2, S * 2, deep / 2));
  hipRoof(shop, p.roof, on(f, len / 2, S * 2 + 0.5, deep / 2), len + 0.2, deep + 0.2, 2.0);
}

// ---- the water --------------------------------------------------------------------------------------------------------

/** A toy gondola lying along `yaw`: an ink-lacquered hull with brass trim, a combed brass prow iron and a curled stern */
function gondola(shop: SetShop, p: Paints, x: number, z: number, yaw: number): void {
  const L = 10;
  const dir = new Vector3(Math.cos(yaw), 0, Math.sin(yaw));
  const from = new Vector3(x, 0.32, z).subtract(dir.scale(L / 2));
  const m = Matrix.Scaling(1, 1, 0.55).multiply(along(from, dir));
  shop.put(p.ink, turn(new Profile([[0, 0.05], [0.6, 0.42], [2.5, 0.8], [7.5, 0.8], [9.4, 0.42], [L, 0.05]]), 14, 2), m);
  shop.put(p.brass, turn(new Profile([[4.6, 0.82], [5.4, 0.82]]), 14, 1), m);
  // a cushioned seat amidships
  shop.put(p.walls[3], box(1.2, 0.35, 1.0), at(x, 0.55, z, -yaw + Math.PI / 2));
  // the prow iron at the front end, the curled stern at the back
  const prow: Pt[] = [[-0.2, 0], [0.2, 0], [0.5, 1.0], [0.9, 1.3], [0.9, 1.6], [0.4, 1.7], [0.1, 2.3], [-0.25, 2.2], [-0.1, 1.4], [-0.3, 0.6]];
  const end = (t: number) => new Vector3(x, 0, z).add(dir.scale(t));
  const fp = end(L / 2 - 0.4), bp = end(-L / 2 + 0.4);
  shop.put(p.brass, cutout(prow, 0.16), at(fp.x, 0.45, fp.z, -yaw));
  shop.put(p.ink, cutout(prow.map(([a, b]): Pt => [-a, b * 0.8]), 0.2), at(bp.x, 0.45, bp.z, -yaw));
}

/** A mooring pole: a turned post banded in two chalk colours with a brass cap */
function pole(shop: SetShop, p: Paints, x: number, z: number, h: number, band: Paint): void {
  shop.put(p.ivory, turn(new Profile([[0, 0.24], [h, 0.22]]), 10, 1), at(x, 0, z));
  for (let y = 0.5; y < h - 0.6; y += 1.1) shop.put(band, turn(new Profile([[0, 0.255], [0.55, 0.255]]), 10, 1), at(x, y, z));
  shop.put(p.brass, ballGeo(0.34, 10), at(x, h + 0.1, z));
}

// ---- the architect's tools ----------------------------------------------------------------------------------------------

function dividers(shop: SetShop, p: Paints, hinge: Vector3, a: Vector3, b: Vector3): void {
  for (const foot of [a, b]) {
    const dir = foot.subtract(hinge), L = dir.length();
    const m = along(hinge, dir);
    shop.put(p.brass, turn(new Profile([[0, 0.75], [L * 0.1, 0.7], [L * 0.8, 0.36], [L * 0.82, 0.42], [L * 0.84, 0.3]]), 12, 2), m);
    shop.put(p.steel, turn(new Profile([[L * 0.84, 0.28], [L * 0.995, 0.03]]), 10, 1), m);
  }
  // the hinge disc, its axis across the legs' plane, and the knurled walnut handle above
  const across = Vector3.Cross(a.subtract(hinge), b.subtract(hinge)).normalize();
  const disc = along(hinge.subtract(across.scale(0.7)), across);
  shop.put(p.brass, turn(new Profile([[0, 1.6], [0.1, 1.75], [1.3, 1.75], [1.4, 1.6]]), 20, 1), disc);
  shop.put(p.walnut, ballGeo(0.5, 10), along(hinge.add(across.scale(0.75)), across));
  const up = hinge.add(new Vector3(0, 1.4, 0));
  shop.put(p.brass, turn(new Profile([[0, 0.4], [0.6, 0.4]]), 10, 1), at(up.x, up.y - 0.6, up.z));
  shop.put(p.walnut, turn(new Profile([[0, 0.45], [0.4, 0.6], [2.6, 0.55], [3.0, 0.3], [3.2, 0]]), 12, 2), at(up.x, up.y, up.z));
}

function quillAndInk(shop: SetShop, p: Paints, x: number, z: number, s: number): void {
  const y = BENCH_Y;
  // the inkwell: a squat turned walnut pot with a brass collar, ink inside
  shop.put(p.walnut, turn(new Profile([[0, 3.2], [0.4, 3.5], [2.6, 3.4], [3.4, 2.4], [3.9, 1.6], [4.3, 1.7]]), 24, 3), at(x, y, z, 0, s));
  shop.put(p.brass, turn(new Profile([[3.9, 1.75], [4.4, 1.75]]), 24, 1), at(x, y, z, 0, s));
  shop.put(p.ink, turn(new Profile([[0, 1.5], [4.15, 1.5]]), 20, 1), at(x, y, z, 0, s));
  // the goose quill standing in it, leaning back and out
  const base = new Vector3(x, y + 1.2 * s, z), dir = new Vector3(-0.32, 1, 0.3);
  const m = Matrix.Scaling(s, s, s).multiply(along(base, dir));
  shop.put(p.ivory, turn(new Profile([[0, 0.1], [1.5, 0.28], [30, 0.2], [33, 0.06]]), 10, 2), m);
  const vane: Pt[] = [[0.2, 7], [1.5, 10], [2.6, 15], [2.8, 22], [2.1, 28], [0.4, 33.5], [-0.2, 33], [-1.4, 29], [-2.1, 23], [-1.9, 15], [-1.1, 10], [-0.2, 7]];
  shop.put(p.quill, cutout(vane, 0.18), m);
  // ochre barring across the vane
  for (const t of [12, 16, 20, 24, 28]) {
    const wide = t < 20 ? 4.6 : 4.0 - (t - 20) * 0.25;
    shop.put(p.ochre, box(wide, 0.5, 0.22), Matrix.Translation(0.3, t, 0).multiply(m));
  }
}

function setSquare(shop: SetShop, p: Paints, x: number, z: number, yaw: number): void {
  const outline: Pt[] = [[0, 0], [16, 0], [0, 10]];
  const m = at(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2).multiply(at(x, BENCH_Y + 0.2, z, yaw));
  shop.put(p.maple, cutout(outline, 0.4), m);
  for (let k = 1; k < 16; k++) shop.put(p.ink, box(0.08, 0.05, k % 5 ? 0.5 : 1.0), Matrix.Translation(k, 0.21, -(k % 5 ? 0.25 : 0.5)).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, 0)).multiply(at(x, BENCH_Y + 0.2, z, yaw)));
}

function spectacles(shop: SetShop, p: Paints, x: number, z: number, yaw: number): void {
  const y = BENCH_Y + 0.02;
  for (const s of [-1, 1]) {
    const c = at(s * 2.3, 0, 0).multiply(at(x, y, z, yaw));
    shop.put(p.brass, turn(new Profile([[0, 2.0], [0.35, 2.0]]), 24, 1), c);
    shop.put(p.lens, turn(new Profile([[0.05, 1.9], [0.25, 1.9]]), 24, 1), c);
    // the folded temple arm
    shop.put(p.brass, box(0.18, 0.18, 4.8), at(s * 4.1, 0.08, 2.3, s * 0.08).multiply(at(x, y, z, yaw)));
  }
  shop.put(p.brass, box(1.0, 0.2, 0.25), at(0, 0.25, -0.6).multiply(at(x, y, z, yaw)));
}

function rolledPlans(shop: SetShop, p: Paints, x: number, z: number, yaw: number): void {
  for (const [dx, dz, r, l] of [[0, 0, 1.5, 22], [2.2, 3.4, 1.3, 18], [1.0, 1.6, 1.2, 20]] as const) {
    const y = BENCH_Y + r + (dz === 1.6 ? 2.4 : 0);
    const m = at(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2).multiply(at(x + dx, y, z + dz, yaw));
    shop.put(p.paper, turn(new Profile([[-l / 2, r], [l / 2, r]]), 18, 1), m);
    shop.put(p.ochre, turn(new Profile([[-0.4, r + 0.05], [0.4, r + 0.05]]), 18, 1), m);
    shop.put(p.walnut, turn(new Profile([[-l / 2 - 0.05, r * 0.45], [l / 2 + 0.05, r * 0.45]]), 10, 1), m);
  }
}

// ---- the design ----------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "renwood");
    const p = modelPaints(shop);
    const undo = room(shop, LOOK);

    // ---- the room: a painted lagoon skyline, the bench, the plan sheet the model stands on
    const painting = paintBackdrop(scene, "renwood_backdropTex", {
      skyTop: "#3d9de6", skyLow: "#d8f0ff", cloud: "#ffffff", clouds: 7,
      hills: ["#b5d98c", "#8cc566"], sea: "#3cbfc4",
    });
    backdrop(shop, p, painting, { radius: 122, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 46 });
    workbench(shop, p, BENCH_Y);
    shop.put(p.paper, box(150, 0.06, 128), at(0, BENCH_Y, -2));
    // the drawing on the sheet round the model: a double border, dimension lines with ticks
    const line = (x0: number, z0: number, x1: number, z1: number, w = 0.22) => {
      const l = Math.hypot(x1 - x0, z1 - z0);
      shop.put(p.ink, box(w, 0.03, l), at((x0 + x1) / 2, BENCH_Y + 0.06, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0)));
    };
    for (const g of [2, 3.2]) {
      line(-73 + g, -64 + g, 73 - g, -64 + g); line(-73 + g, 60 - g, 73 - g, 60 - g);
      line(-73 + g, -64 + g, -73 + g, 60 - g); line(73 - g, -64 + g, 73 - g, 60 - g);
    }
    line(BOARD.x0, -56, BOARD.x1, -56, 0.16);
    for (const x of [BOARD.x0, 0, BOARD.x1]) line(x, -54.5, x, -57.5, 0.16);
    line(-60, BOARD.z0, -60, BOARD.z1, 0.16);
    for (const z of [BOARD.z0, BOARD.z1]) line(-58.5, z, -61.5, z, 0.16);

    // ---- the model's base: a thick grey-painted board, plywood edges, a walnut lip, a brass plaque in front
    const rect: Pt[] = [[BOARD.x0, BOARD.z0], [BOARD.x1, BOARD.z0], [BOARD.x1, BOARD.z1], [BOARD.x0, BOARD.z1]];
    let flat = true;
    for (let x = -56; x <= 56 && flat; x += 4) for (let z = -50; z <= 50; z += 4) if (Math.abs(height(x, z)) > 0.01) { flat = false; break; }
    if (!flat) console.warn("renaissance wood: the layout has ground height; the board is drawn flat");
    shop.put(p.margin, cap(rect, 0), undefined, { pick: true });
    shop.put(p.ply, plyWall(rect, 0, BENCH_Y, { ply: 1.1 }));
    const lip: Pt[] = rect.map(([x, z]): Pt => [x + Math.sign(x) * 0.12, z + Math.sign(z) * 0.12]);
    shop.put(p.walnut, plyWall(lip, 0.14, -0.35, { ply: 99 }));
    shop.put(p.brass, box(14, 2.2, 0.16), at(0, BENCH_Y + 1.4, BOARD.z0 - 0.08));
    for (const sx of [-1, 1]) shop.put(p.walnut, ballGeo(0.3, 8), at(sx * 6.4, BENCH_Y + 2.5, BOARD.z0 - 0.2));

    // ---- the square: a pale grey paved field with a grid of ivory marble strips, a border band, a star in the middle
    const pave: Pt[] = [[PAVE.x0, PAVE.z0], [PAVE.x1, PAVE.z0], [PAVE.x1, PAVE.z1], [PAVE.x0, PAVE.z1]];
    shop.put(p.field, cap(pave, 0.015), undefined, { pick: true });
    const strip = (x0: number, z0: number, x1: number, z1: number) =>
      shop.put(p.inlay, cap([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.03), undefined, { pick: true });
    const nx = 12, nz = 9, cw = (PAVE.x1 - PAVE.x0) / nx, ch = (PAVE.z1 - PAVE.z0) / nz;
    // every other cell a shade lighter, a quiet chequer of big flagstones
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if ((i + j) % 2) continue;
      const x0 = PAVE.x0 + i * cw, z0 = PAVE.z0 + j * ch;
      shop.put(p.cell, cap([[x0, z0], [x0 + cw, z0], [x0 + cw, z0 + ch], [x0, z0 + ch]], 0.022), undefined, { pick: true });
    }
    // in every darker flagstone a lozenge of thin ivory strips, corner to corner of the cell's middle, as the palace front's lozenges
    const lozenge = (cx: number, cz: number, rx: number, rz: number, w: number) => {
      const pts: Pt[] = [[cx + rx, cz], [cx, cz + rz], [cx - rx, cz], [cx, cz - rz]];
      for (let e = 0; e < 4; e++) {
        const [ax, az] = pts[e], [bx, bz] = pts[(e + 1) % 4], l = Math.hypot(bx - ax, bz - az), nx2 = (-(bz - az) / l) * w, nz2 = ((bx - ax) / l) * w;
        shop.put(p.inlay, cap([[ax + nx2, az + nz2], [ax - nx2, az - nz2], [bx - nx2, bz - nz2], [bx + nx2, bz + nz2]], 0.028), undefined, { pick: true });
      }
    };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (!((i + j) % 2)) continue;
      const cx = PAVE.x0 + (i + 0.5) * cw, cz = PAVE.z0 + (j + 0.5) * ch;
      if (Math.hypot(cx, cz) < 6) continue;
      lozenge(cx, cz, cw * 0.36, ch * 0.36, 0.06);
    }
    for (let k = 0; k <= nx; k++) { const x = PAVE.x0 + k * cw; strip(x - 0.13, PAVE.z0, x + 0.13, PAVE.z1); }
    for (let k = 0; k <= nz; k++) { const z = PAVE.z0 + k * ch; strip(PAVE.x0, z - 0.13, PAVE.x1, z + 0.13); }
    const star = (r0: number, r1: number, pts: number, phase: number): Pt[] =>
      Array.from({ length: pts * 2 }, (_, j): Pt => { const a = phase + (j / (pts * 2)) * Math.PI * 2, r = j % 2 ? r1 : r0; return [Math.cos(a) * r, Math.sin(a) * r]; });
    shop.put(p.inlay, cap(star(4.6, 1.5, 8, Math.PI / 2), 0.035), undefined, { pick: true });
    shop.put(p.ochre, cap(star(2.6, 0.9, 8, Math.PI / 2 + Math.PI / 8), 0.04), undefined, { pick: true });

    // ---- the canal: poured resin between low ivory quay curbs, two humped footbridges
    {
      const water: Pt[] = [[-CANAL.x, CANAL.z0], [CANAL.x, CANAL.z0], [CANAL.x, CANAL.z1], [-CANAL.x, CANAL.z1]];
      shop.put(p.bed, cap(water, 0.03));
      shop.put(p.water, cap(water, 0.12));
      for (const z of [CANAL.z1 + 0.16, CANAL.z0 - 0.16]) shop.put(p.ivory, box(CANAL.x * 2 + 0.6, 0.16, 0.32), at(0, 0, z));
      for (const sx of [-1, 1]) shop.put(p.ivory, box(0.32, 0.16, CANAL.z1 - CANAL.z0 + 0.64), at(sx * (CANAL.x + 0.16), 0, (CANAL.z0 + CANAL.z1) / 2));
      for (const bx of [-26, 26]) {
        const steps = 12, z0 = CANAL.z0 - 0.6, z1 = CANAL.z1 + 0.6;
        for (let i = 0; i < steps; i++) {
          const t0 = i / steps, t1 = (i + 1) / steps, za = z0 + (z1 - z0) * t0, zb = z0 + (z1 - z0) * t1;
          const ya = 0.1 + Math.sin(t0 * Math.PI) * 1.1, yb = 0.1 + Math.sin(t1 * Math.PI) * 1.1;
          const len = Math.hypot(zb - za, yb - ya) + 0.05, tilt = -Math.atan2(yb - ya, zb - za);
          shop.put(p.maple, box(3.0, 0.22, len), at(bx, (ya + yb) / 2 - 0.11, (za + zb) / 2, 0, 1, 1, 1, tilt));
          for (const s of [-1, 1]) shop.put(p.ivory, box(0.22, 0.55, len), at(bx + s * 1.5, (ya + yb) / 2 - 0.05, (za + zb) / 2, 0, 1, 1, 1, tilt));
        }
      }
    }

    // ---- the lagoon past the front terrace: resin on the board's front lip, gondolas at striped poles
    {
      const lagoon: Pt[] = [[BOARD.x0 + 0.4, BOARD.z0 + 0.4], [BOARD.x1 - 0.4, BOARD.z0 + 0.4], [BOARD.x1 - 0.4, LAGOON_Z], [BOARD.x0 + 0.4, LAGOON_Z]];
      shop.put(p.bed, cap(lagoon, 0.03));
      shop.put(p.water, cap(lagoon, 0.14));
      shop.put(p.ivory, box(BOARD.x1 - BOARD.x0 - 0.8, 0.2, 0.36), at(0, 0, LAGOON_Z - 0.1));
      gondola(shop, p, -30, -43.5, 0.12);
      gondola(shop, p, -8, -46.5, -0.08);
      gondola(shop, p, 20, -43, 0.05);
      gondola(shop, p, 41, -47, -0.2);
      const poles: Array<[number, number]> = [[-36, -40.2], [-24, -40.4], [-13, -42.6], [14, -40.3], [26, -40.4], [35, -44.2], [47, -43.6]];
      poles.forEach(([x, z], k) => pole(shop, p, x, z, 4.2 + hash(k, 61) * 1.8, k % 2 ? p.shutter : p.ochre));
    }

    // ---- the buildings, on their colliders
    const leftRow = layout.obstacles.find((o): o is Extract<Obstacle, { type: "box" }> => o.type === "box" && Math.abs(o.center.x + 47) < 0.6 && Math.abs(o.halfX - 3) < 0.2);
    const E = leftRow ? leftRow.center.z + leftRow.halfZ : 2;
    row(shop, p, frame(44, 24, Math.PI / 2), 52, 6, [3, 5], 100);
    row(shop, p, frame(-44, -28, -Math.PI / 2), E + 28, 6, [3, 5], 200);
    row(shop, p, frame(44, -30.5, Math.PI), 88, 5.5, [2, 2], 300, true);
    house(shop, p, frame(30, 31, 0), 5, 10, 7, 5, p.walls[1], 401);
    house(shop, p, frame(41, 31.5, Math.PI / 2), 3.5, 7, 7, 4, p.walls[0], 402);
    palace(shop, p);
    coveredBridge(shop, p);
    loggiaWing(shop, p, frame(-44, 31, 0), 25.5, 6, false, true);
    loggiaWing(shop, p, frame(-44, E, -Math.PI / 2), 31 - E, 5, true, false);
    bev(shop, p.walls[2], at(-46.5, 0, 34), 5, 10.8, 6);
    shop.put(p.ivory, box(5.6, 0.5, 6.6), at(-46.5, 10.8, 34));
    hipRoof(shop, p.roof, at(-46.5, 11.3, 34), 5.2, 6.2, 2.0);

    // ---- anything else the layout keeps solid gets a plain block or a turned tree
    const claimed: Array<[number, number, number, number]> = [
      [-50.5, -43.5, -28.5, E + 0.5], [-49.5, -43.5, E - 0.5, 31.5], [-49.5, -43.5, 30.5, 37.5], [-44.5, -18, 30.5, 37.5],
      [-18.5, 18.5, 30.5, 39.5], [29.5, 40.5, 30.5, 38.5], [40.5, 48.5, 24, 32], [43.5, 50.5, -28.5, 24.5], [-44.5, 44.5, -36.5, -30],
    ];
    let t = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      if (claimed.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) continue;
      // past the square's rim (superellipse 54 x 48, power 3) no unit can reach: the old base's leftovers there stay undrawn
      if (Math.abs(x / 54) ** 3 + Math.abs(z / 48) ** 3 > 1) continue;
      t++;
      if (o.type === "box") bev(shop, p.walls[t % p.walls.length], at(x, height(x, z), z), o.halfX * 2, 2 + hash(t, 71) * 1.5, o.halfZ * 2);
      else if (o.radius < 1.3) turnedTree(shop, p, "poplar", x, height(x, z), z, 6 + hash(t, 72) * 2, p.leafDark, t);
      else shop.put(p.ivory, turn(new Profile([[0, o.radius], [2.4, o.radius]]), 20, 1), at(x, height(x, z), z));
    }

    // ---- cypresses on the board's back corners, outside the square's rim
    const cypress: Array<[number, number]> = [[-53, 41], [-50, 45.5], [-53.5, 47], [51, 42.5], [53.5, 46], [49, 47], [45.5, 45]];
    cypress.forEach(([x, z], k) => turnedTree(shop, p, k % 3 === 2 ? "lollipop" : "poplar", x, 0, z, 7 + hash(k, 81) * 3, k % 3 === 2 ? p.leafLight : p.leafDark, 50 + k));

    // ---- the architect's tools round the model
    // (on the bench behind the model, where the high view sees them over the roofs)
    dividers(shop, p, new Vector3(38, BENCH_Y + 15, 62), new Vector3(29, BENCH_Y + 0.1, 61), new Vector3(47, BENCH_Y + 0.1, 63));
    quillAndInk(shop, p, -38, 60, 0.75);
    setSquare(shop, p, -66, 56, 0.35);
    spectacles(shop, p, -12, 58, 0.15);
    rolledPlans(shop, p, 8, 64, 0);
    setSquare(shop, p, -72, -44, 0.35);
    // the scale ruler along the front of the sheet
    shop.put(p.maple, box(70, 0.35, 3.2), at(-6, BENCH_Y, -60));
    for (let k = 0, x = -40; x <= 28; x += 1.7, k++) shop.put(p.ink, box(0.12, 0.04, k % 5 ? 0.8 : 1.6), at(x, BENCH_Y + 0.35, -61.6 + (k % 5 ? 0.4 : 0.8)));

    shop.finish();
    return undo;
  },
};
export default design;
