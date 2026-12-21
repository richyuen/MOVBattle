// Ancient 2, Turned wood: "the victor's gold medal". The round walled field is a giant gold medal lying on a round plum velvet display stand
// on the workbench (the stand lies under every placement zone): its raised rim is
// the wall, a glossy green laurel wreath runs round the rim's top from the front tie to the back, its milled edge drops to the bench, and its
// striped ribbon, threaded through a brass loop at the front, trails off across the bench. Inside the rim is a spring felt field, and across the
// back a toy acropolis climbs four stacked plywood terraces: cream block temples with turned columns and terracotta roofs, a stoa along the
// front, a maple stair up the middle to the crowning temple roofed in gold. Two big turned amphorae on plinths guard the foot of the stair.
// Layout (kept): the rim, the terraces' fronts and widths, the stair, the statues, the pavilions, the gate and every collider come from
// map/tabs/ancient_2.ts and the layout; the island is its circle of 51 m.
import { Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn, turnedTree,
  workbench, type Geo, type HousePaints, type Paint, type Pt,
} from "../set";
import type { Matrix } from "@babylonjs/core";

// ---- the old builder's numbers -------------------------------------------------------------------------------------
const TERRACES = [
  { front: 24, half: 42, h: 4 },
  { front: 30, half: 33, h: 9 },
  { front: 36, half: 23, h: 14.5 },
  { front: 42, half: 13, h: 20 },
];
const STAIR_HALF = 3;
const STATUES: Array<[number, number]> = [[-11, 21.5], [11, 21.5]];
const GATE_DEG = 250;
const ROUTES: Array<Array<[number, number]>> = [
  [[-46, -7], [-30, -7], [-13, -4], [0, 0], [16, -12], [31, -25], [36, -30]],
  [[-15, -42], [-10, -31], [-6, -15], [0, 0], [0, 11], [0, 23.6]],
];

// ---- the set's own numbers -----------------------------------------------------------------------------------------
/** The rim's inside face (the ring wall's colliders reach in to 48.4) */
const RIM_IN = 48.4;
/** The medal's outer edge */
const EDGE = 51.3;
const RIM_TOP = 1.8;
/** The first terrace's face, behind the stoa that stands on the field's edge */
const STOA_BACK = 25.4;
const BENCH_Y = -6.5;
/** The round velvet display stand the medal lies on: wide enough to lie under every placement zone */
const STAND = { r: 67, y: -2.6 };

// ---- shapes of my own ----------------------------------------------------------------------------------------------

/** Places local (lx, ly, lz) in a frame at (x, y, z) turned by yaw */
const frame = (x: number, y: number, z: number, yaw: number) => (lx: number, ly: number, lz: number, s = 1, sy = s, sz = s): Matrix =>
  at(lx, ly, lz, 0, s, sy, sz).multiply(at(x, y, z, yaw));

/** A toy block with softened edges, placed by a matrix (its base at the matrix origin) */
function bev(shop: SetShop, paint: Paint, m: Matrix, w: number, h: number, d: number): void {
  const e = Math.min(w, h, d) * 0.06;
  shop.put(paint, box(w - e * 2, h, d - e * 2), m);
  shop.put(paint, box(w, h - e * 2, d - e * 2), at(0, e, 0).multiply(m));
  shop.put(paint, box(w - e * 2, h - e * 2, d), at(0, e, 0).multiply(m));
}

/** A gable prism, ridge along z: `w` across the eaves, `h` tall, `d` long, sitting on y = 0 */
const gable = (w: number, h: number, d: number): Geo => cutout([[-w / 2, 0], [w / 2, 0], [0, h]], d);

/** A turned column h tall, r round */
const columnGeo = (h: number, r: number): Geo =>
  turn(new Profile([[0, r * 1.35], [r * 0.4, r * 1.35], [r * 0.5, r * 1.02], [h * 0.5, r * 0.94], [h - r * 0.6, r * 0.9], [h - r * 0.45, r * 1.3], [h, r * 1.35]]), 12, 2);

/** An arc of points (x, z) on radius r from angle a0 to a1 */
const arc = (r: number, a0: number, a1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / n; return [Math.cos(a) * r, Math.sin(a) * r] as Pt; });

/**
 * A lathe sweep of an open cross-section [r, y] round the y axis from angle a0 to a1 (radians, 0 = +x, PI/2 = +z), each section edge its
 * own band so corners stay crisp. `out` turns the faces away from the section's centre.
 */
function sweep(section: Pt[], a0: number, a1: number, n: number): Geo {
  const rc = section.reduce((s, [r]) => s + r, 0) / section.length, yc = section.reduce((s, [, y]) => s + y, 0) / section.length;
  const g: Geo = { p: [], i: [] };
  for (let e = 0; e < section.length - 1; e++) {
    const rows = [section[e], section[e + 1]].map(([r, y]) => Array.from({ length: n + 1 }, (_, j) => {
      const a = a0 + ((a1 - a0) * j) / n;
      return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    }));
    const band = facing(grid(rows, false), (x, y, z) => {
      const a = Math.atan2(z, x);
      return [x - Math.cos(a) * rc, y - yc, z - Math.sin(a) * rc];
    });
    const base = g.p.length / 3;
    g.p.push(...band.p);
    g.i.push(...band.i.map((q) => q + base));
  }
  return g;
}

/** The medal's milled edge: a reeded drum from y0 down to y1 */
function milledEdge(r: number, y0: number, y1: number, ridges: number): Geo {
  const n = ridges * 4;
  const rows = [y0, y1].map((y) => Array.from({ length: n }, (_, j) => {
    const a = (j / n) * Math.PI * 2, rr = r + (j % 4 < 2 ? 0.22 : 0);
    return new Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
  }));
  return facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
}

/** A smooth line through points (Catmull-Rom) */
function smooth(pts: Array<[number, number]>, per = 6): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < per; s++) {
      const u = s / per, u2 = u * u, u3 = u2 * u;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

interface Paints extends HousePaints {
  gold: Paint; goldDeep: Paint; laurel: Paint; laurelLight: Paint; marble: Paint; stone: Paint; terraceTop: Paint; roofTeal: Paint;
  frieze: Paint; door: Paint; path: Paint; ribbonA: Paint; ribbonB: Paint; amphora: Paint; ink: Paint; velvet: Paint;
}

function medalPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const ribbonA = shop.paint("ribbonTeal", rgb(0.1, 0.62, 0.6), { rough: 0.3, glow: 0.08 });
  const ribbonB = shop.paint("ribbonCream", rgb(0.98, 0.93, 0.78), { rough: 0.3, glow: 0.08 });
  ribbonA.mat.backFaceCulling = false;
  ribbonB.mat.backFaceCulling = false;
  return {
    ...h,
    gold: shop.paint("gold", rgb(1, 0.78, 0.26), { rough: 0.22, metal: 0.55, glow: 0.14 }),
    goldDeep: shop.paint("goldDeep", rgb(0.9, 0.64, 0.18), { rough: 0.3, metal: 0.5, glow: 0.1 }),
    laurel: shop.paint("laurel", rgb(0.2, 0.52, 0.24), { rough: 0.2, glow: 0.08 }),
    laurelLight: shop.paint("laurelLight", rgb(0.42, 0.68, 0.26), { rough: 0.2, glow: 0.08 }),
    marble: shop.paint("marble", rgb(0.97, 0.94, 0.86), { rough: 0.3, texture: h.grain, tile: 3, glow: 0.1 }),
    stone: shop.paint("stoneCream", rgb(0.9, 0.82, 0.66), { rough: 0.35, texture: h.grain, tile: 4, glow: 0.08 }),
    terraceTop: shop.paint("terraceFelt", rgb(0.6, 0.72, 0.34), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    roofTeal: shop.paint("roofTeal", rgb(0.2, 0.6, 0.56), { rough: 0.3, texture: h.grain, tile: 3, glow: 0.07 }),
    frieze: shop.paint("frieze", rgb(0.22, 0.5, 0.56), { rough: 0.3, glow: 0.07 }),
    door: shop.paint("doorway", rgb(0.24, 0.14, 0.08), { rough: 0.4, glow: 0.02 }),
    path: shop.paint("pathFelt", rgb(0.86, 0.82, 0.62), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    velvet: shop.paint("velvet", rgb(0.36, 0.16, 0.32), { rough: 1, texture: h.felt, tile: 2, glow: 0.06 }),
    ribbonA, ribbonB,
    amphora: shop.paint("amphora", rgb(0.86, 0.5, 0.24), { rough: 0.25, glow: 0.08 }),
    ink: shop.paint("ink", rgb(0.1, 0.07, 0.05), { rough: 0.3, glow: 0 }),
  };
}

// ---- pieces ------------------------------------------------------------------------------------------------------

/** A toy Greek temple facing local -z: stepped base, a coloured cella, columns front and back, a frieze, a gable roof with its pediment */
function temple(shop: SetShop, p: Paints, x: number, y: number, z: number, w: number, yaw: number, seed: number, roof?: Paint): void {
  const M = frame(x, y, z, yaw);
  const d = w * 0.8, eave = w * 0.52, base = 0.7;
  bev(shop, p.stone, M(0, 0, 0), w + 1, 0.38, d + 1);
  bev(shop, p.marble, M(0, 0.38, 0), w + 0.45, 0.32, d + 0.45);
  const cella = [p.ochre, p.sage, p.cream, p.terracotta][Math.floor(hash(seed, 11) * 4)];
  bev(shop, cella, M(0, base, d * 0.06), w * 0.64, eave, d * 0.62);
  shop.put(p.door, box(w * 0.18, eave * 0.62, 0.1), M(0, base, d * 0.06 - d * 0.31 - 0.04));
  const cols = w > 7.5 ? 6 : 4, cr = w * 0.045;
  const col = columnGeo(eave, cr);
  for (let c = 0; c < cols; c++) {
    const lx = -w * 0.42 + (c * w * 0.84) / (cols - 1);
    for (const lz of [-d * 0.4, d * 0.4]) shop.put(p.marble, col, M(lx, base, lz));
  }
  bev(shop, p.marble, M(0, base + eave, 0), w + 0.15, w * 0.07, d + 0.15);
  shop.put(p.frieze, box(w + 0.2, w * 0.035, d + 0.2), M(0, base + eave + w * 0.018, 0));
  const top = base + eave + w * 0.07;
  shop.put(roof ?? (hash(seed, 12) < 0.72 ? p.terracotta : p.roofTeal), gable(w + 0.6, w * 0.24, d + 0.5), M(0, top, 0));
  // the pediment's cream face and a brass finial at each gable peak
  shop.put(p.marble, cutout([[-w / 2 + 0.2, 0], [w / 2 - 0.2, 0], [0, w * 0.2]], 0.1), M(0, top + 0.03, -d / 2 - 0.27));
  for (const lz of [-d / 2 - 0.25, d / 2 + 0.25]) shop.put(p.brass, ballGeo(w * 0.035 + 0.08, 8), M(0, top + w * 0.24, lz));
}

/** A big turned amphora on a plinth, two looped handles and painted bands */
function amphora(shop: SetShop, p: Paints, x: number, z: number, scale: number, seed: number): void {
  const plinth = 1.6 * scale;
  bev(shop, p.marble, at(x, 0, z), 3 * scale, plinth, 3 * scale);
  bev(shop, p.stone, at(x, plinth, z), 3.3 * scale, 0.25 * scale, 3.3 * scale);
  const y0 = plinth + 0.25 * scale, s = scale;
  const body = new Profile([[0, 0.5], [0.25, 0.62], [0.5, 0.42], [0.9, 0.9], [1.8, 1.42], [2.6, 1.38], [3.4, 0.82], [3.8, 0.5], [4.4, 0.46], [4.55, 0.72], [4.7, 0.7], [4.72, 0]], s, s);
  const yaw = hash(seed, 3) * Math.PI;
  shop.put(p.amphora, turn(body, 20, 3), at(x, y0, z, yaw));
  // dark bands round the belly and shoulder, a little proud of the clay
  for (const [h0, h1] of [[1.5, 1.75], [2.75, 2.9], [3.55, 3.65]] as const) {
    const r0 = body.r(h0 * s) + 0.04, r1 = body.r(h1 * s) + 0.04;
    shop.put(p.ink, turn(new Profile([[h0 * s, r0], [h1 * s, r1]]), 20, 1), at(x, y0, z, yaw));
  }
  for (const side of [-1, 1]) {
    const pts = [new Vector3(side * 0.55 * s, 4.25 * s, 0), new Vector3(side * 1.25 * s, 4.45 * s, 0), new Vector3(side * 1.35 * s, 3.9 * s, 0), new Vector3(side * 1.15 * s, 3.3 * s, 0)];
    shop.put(p.amphora, tube(pts.map((v) => Vector3.TransformCoordinates(v, at(x, y0, z, yaw))), () => 0.13 * s, 8, 4));
  }
}

/** The medal: felt field, the raised gold rim with its gap at the gate, the milled edge, the laurel wreath on the rim's top */
function medal(shop: SetShop, p: Paints): void {
  // the medal's face: a light, matt spring felt (red and blue both stand out on it), mown in broad rings round the centre like a medal's
  // turned guilloche, a hair lighter every other ring; a Greek key band in pale ochre felt runs round inside the flower drifts
  const field = shop.paint("medalFelt", rgb(0.55, 0.73, 0.36), { rough: 1, texture: p.felt, tile: 3.5, glow: 0.08 });
  const ring = shop.paint("medalRing", rgb(0.66, 0.81, 0.46), { rough: 1, texture: p.felt, tile: 3.5, glow: 0.08 });
  const key = shop.paint("meanderFelt", rgb(0.9, 0.8, 0.54), { rough: 1, texture: p.felt, tile: 3, glow: 0.08 });
  for (const q of [field, ring, key]) q.mat.roughness = 0.9;
  shop.put(field, cap(arc(RIM_IN + 0.2, 0, Math.PI * 2, 160).slice(0, -1), 0), undefined, { pick: true });
  const up = () => [0, 1, 0] as [number, number, number];
  for (let r = 6; r < 38; r += 8) shop.put(ring, facing(sweep([[r, 0.006], [r + 4, 0.006]], 0, Math.PI * 2, 120), up), undefined, { pick: true });
  shop.put(ring, facing(sweep([[0, 0.006], [1.6, 0.006]], 0, Math.PI * 2, 24), up), undefined, { pick: true });
  // the key: a base line and one hooked spiral every 3.2 m round the ring, skipped behind the acropolis and at the gate
  {
    const R0 = 40.2, U = 3.2, W = 0.36;
    const strokes: Array<[number, number, number, number]> = [[0, 0, 0, 2.4], [0, 2.4, 2.4, 2.4], [2.4, 2.4, 2.4, 0.8], [2.4, 0.8, 1.2, 0.8], [1.2, 0.8, 1.2, 1.6]];
    const units = Math.floor((Math.PI * 2 * R0) / U);
    const toWorld = (u: number, v: number): Pt => { const a = u / R0, r = R0 - v; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const geo: Geo = { p: [], i: [] };
    const quad = (u0: number, v0: number, u1: number, v1: number) => {
      // a strip from (u0, v0) to (u1, v1), W wide, as a flat quad in world space
      const du = u1 - u0, dv = v1 - v0, l = Math.hypot(du, dv) || 1, nu = (-dv / l) * W / 2, nv = (du / l) * W / 2;
      const ex = (du / l) * W / 2, ev = (dv / l) * W / 2;
      const pts = [toWorld(u0 - ex + nu, v0 - ev + nv), toWorld(u1 + ex + nu, v1 + ev + nv), toWorld(u1 + ex - nu, v1 + ev - nv), toWorld(u0 - ex - nu, v0 - ev - nv)];
      const b = geo.p.length / 3;
      for (const [x, z] of pts) geo.p.push(x, 0.012, z);
      geo.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
    };
    for (let k = 0; k < units; k++) {
      const u = k * U, [cx, cz] = toWorld(u + U / 2, 1.2);
      const ga = Math.atan2(cz, cx) - GATE_DEG * DEG;
      if (cz > 20 || Math.abs(Math.atan2(Math.sin(ga), Math.cos(ga))) < 9 * DEG) continue;
      quad(u, 0, u + U, 0);
      for (const [a, b, c, d] of strokes) quad(u + a, b, u + c, d);
    }
    shop.put(key, facing(geo, up), undefined, { pick: true });
  }
  const gap = 4.7 * DEG, g = GATE_DEG * DEG;
  const section: Pt[] = [[RIM_IN, -0.05], [RIM_IN, RIM_TOP - 0.45], [RIM_IN + 0.45, RIM_TOP], [EDGE - 0.45, RIM_TOP], [EDGE, RIM_TOP - 0.45], [EDGE, -0.2]];
  shop.put(p.gold, sweep(section, g + gap, g - gap + Math.PI * 2, 240));
  // a fine bead along the rim's inner lip
  shop.put(p.goldDeep, sweep([[RIM_IN - 0.12, 0.02], [RIM_IN - 0.12, 0.3], [RIM_IN, 0.42]], g + gap, g - gap + Math.PI * 2, 240));
  shop.put(p.goldDeep, milledEdge(EDGE, -0.2, STAND.y, 220));
  // the gold floor under the gate's opening
  shop.put(p.gold, facing(sweep([[RIM_IN, 0.02], [EDGE, 0.02]], g - gap - 0.01, g + gap + 0.01, 8), () => [0, 1, 0]));
  // the display stand: a velvet top, a turned maple edge with a brass band down to the bench
  shop.put(p.velvet, cap(arc(STAND.r, 0, Math.PI * 2, 160).slice(0, -1), STAND.y));
  shop.put(p.maple, sweep([[STAND.r, STAND.y], [STAND.r + 0.7, STAND.y - 0.5], [STAND.r + 0.7, STAND.y - 1.2]], 0, Math.PI * 2, 180));
  shop.put(p.brass, sweep([[STAND.r + 0.8, STAND.y - 1.2], [STAND.r + 0.8, STAND.y - 1.7]], 0, Math.PI * 2, 180));
  shop.put(p.maple, sweep([[STAND.r + 0.7, STAND.y - 1.7], [STAND.r + 0.7, BENCH_Y + 0.6], [STAND.r + 1.3, BENCH_Y]], 0, Math.PI * 2, 180));
  // the laurel wreath: two branches from the tie at the front (270 deg) round both sides to meet at the back (90 deg), leaves in pairs
  const leaf = ballGeo(1, 8);
  const R = (RIM_IN + EDGE) / 2;
  for (let k = 0; k < 220; k++) {
    const a = (k / 220) * Math.PI * 2;
    // skip the gate and the tie
    const off = (d: number) => Math.abs(((a - d * DEG + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (off(GATE_DEG) < gap + 1.2 * DEG || off(270) < 2.2 * DEG) continue;
    // the branch's direction: from the front toward the back
    const toBack = Math.sin(a - 270 * DEG) > 0 ? 1 : -1;
    const x = Math.cos(a) * R, z = Math.sin(a) * R;
    const tx = -Math.sin(a) * toBack, tz = Math.cos(a) * toBack;
    const yawT = Math.atan2(tx, tz);
    for (const side of [-1, 1]) {
      const spread = side * 0.55;
      const nx = Math.cos(a), nz = Math.sin(a);
      const lx = x + nx * side * 0.35, lz = z + nz * side * 0.35;
      shop.put((k + (side > 0 ? 1 : 0)) % 3 ? p.laurel : p.laurelLight, leaf, at(lx, RIM_TOP + 0.12, lz, yawT + spread, 0.36, 0.13, 0.95, -0.12));
    }
    if (k % 5 === 2) shop.put(p.goldDeep, ballGeo(0.2, 8), at(x, RIM_TOP + 0.2, z));
  }
  // the stem along the wreath's middle
  for (const [a0, a1] of [[270 * DEG + 2 * DEG, GATE_DEG * DEG + Math.PI * 2 - gap - 1.2 * DEG], [GATE_DEG * DEG + gap + 1.2 * DEG, 270 * DEG - 2 * DEG]]) {
    const pts = arc(R, a0, a1 > a0 ? a1 : a1 + Math.PI * 2, 120).map(([x, z]) => new Vector3(x, RIM_TOP + 0.08, z));
    shop.put(p.laurel, tube(pts, () => 0.12, 6));
  }
}

/** The ribbon: a brass suspension loop at the front edge and a striped ribbon threaded through it, trailing across the bench */
function ribbon(shop: SetShop, p: Paints): void {
  const ringZ = -EDGE - 2.6, ringY = STAND.y + 0.7;
  // the tab and the loop, lying flat like the medal
  bev(shop, p.gold, at(0, STAND.y, -EDGE + 0.4), 3.6, 1.4, 3);
  const loop = Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return new Vector3(Math.cos(a) * 3.2, ringY, ringZ + Math.sin(a) * 2); });
  shop.put(p.gold, tube(loop, () => 0.55, 10));
  // the ribbon's centre line: over the loop's front bar, along the velvet, over the stand's edge and away across the bench
  const W = 12;
  const line: Vector3[] = [];
  for (let j = 0; j <= 80; j++) {
    const t = j / 80, z = ringZ - 1.4 - t * 52;
    const x = Math.sin(t * 3.2) * 7 * t;
    const rho = Math.hypot(x, z);
    const fall = Math.min(1, Math.max(0, (rho - STAND.r - 0.9) / 3));
    const lift = Math.max(0, 1 - t * 14) * 0.6;
    const y = STAND.y + 0.06 + lift - (STAND.y - BENCH_Y) * (fall * fall * (3 - 2 * fall));
    line.push(new Vector3(x, y + (fall >= 1 ? Math.max(0, Math.sin(t * 11)) * 0.4 : 0), z));
  }
  const bands: Array<[number, number, Paint]> = [[-1, -0.82, p.ribbonB], [-0.82, -0.3, p.ribbonA], [-0.3, 0.3, p.ribbonB], [0.3, 0.82, p.ribbonA], [0.82, 1, p.ribbonB]];
  for (const [u0, u1, paint] of bands) {
    const rows = line.map((c, j) => {
      const n = line[Math.min(j + 1, line.length - 1)].subtract(line[Math.max(j - 1, 0)]);
      const across = new Vector3(n.z, 0, -n.x).normalize();
      // the swallow-tail cut at the end
      const last = j === line.length - 1;
      const cut = (u: number) => (last ? (1 - Math.abs(u)) * 4 : 0);
      return [u0, u1].map((u) => c.add(across.scale(u * W / 2)).add(new Vector3(0, 0, cut(u))));
    });
    shop.put(paint, facing(grid(rows, false), () => [0, 1, 0]));
  }
  // the end that comes back up over the loop and tucks under the medal
  const back: Vector3[] = [new Vector3(0, ringY + 0.6, ringZ - 1.4), new Vector3(0, ringY + 0.9, ringZ), new Vector3(0, ringY + 0.4, ringZ + 1.6)];
  for (const [u0, u1, paint] of bands) {
    const rows = back.map((c) => [u0, u1].map((u) => c.add(new Vector3(u * W / 2 * 0.5, 0, 0))));
    shop.put(paint, facing(grid(rows, false), () => [0, 1, 0]));
  }
}

/** The plywood terraces, the stoa along the first one's face, the stair, the temples and their hedges */
function acropolis(shop: SetShop, p: Paints): void {
  const back = (x: number) => Math.sqrt(Math.max(0, (RIM_IN + 0.1) ** 2 - x * x));
  const SH = STAIR_HALF + 0.5;
  TERRACES.forEach((t, k) => {
    const zs = back(t.half);
    const a0 = Math.atan2(zs, t.half), a1 = Math.PI - a0;
    // the first terrace's face stands back behind its stoa; every board is notched where the stair climbs through it
    const fz = k === 0 ? STOA_BACK : t.front, zn = 23.5 + t.h;
    const outline: Pt[] = [[-t.half, fz], [-SH, fz], [-SH, zn], [SH, zn], [SH, fz], [t.half, fz], ...arc(RIM_IN + 0.1, a0, a1, 40)];
    shop.put(p.terraceTop, cap(outline, t.h));
    shop.put(p.ply, plyWall(outline, t.h, 0, { ply: 0.8, seed: k }));
    // a marble coping along the front edge, both sides of the stair
    for (const side of [-1, 1]) shop.put(p.marble, box(t.half - SH + 0.25, 0.35, 0.9), at(side * (t.half + SH) / 2, t.h, fz + 0.35));
    // hedges of turned bushes along the front, between the temples
    for (let x = -t.half + 1.2; x < t.half - 1; x += 2.3) {
      if (Math.abs(x) < STAIR_HALF + 1.2) continue;
      const s = 0.65 + hash(x * 3 + k, 21) * 0.3;
      shop.put(hash(x + k * 7, 22) < 0.5 ? p.leafDark : p.leafLight, ballGeo(1, 10), at(x, t.h + 0.35 + s * 0.5, fz + 1.3, 0, s, s * 0.8, s));
    }
    // temples along the terrace, both sides of the stair
    for (let j = 0, x = 7.5; ; j++, x += 9.6 + hash(k, j) * 0.8) {
      const w = 4.8 + hash(k * 13 + j, 31) * 1.6;
      if (x + w / 2 + 0.8 > t.half) break;
      const room = (k + 1 < TERRACES.length && x - w / 2 < TERRACES[k + 1].half ? TERRACES[k + 1].front : back(x + w / 2)) - fz - 2.2;
      const ww = Math.min(w, room / 0.8 - 1);
      if (ww < 3.4) continue;
      for (const side of [-1, 1]) {
        const xx = side * x + (hash(k + side, j + 40) - 0.5) * 1.2;
        temple(shop, p, xx, t.h, fz + 2 + (ww * 0.8) / 2, ww, 0, k * 40 + j * 2 + side);
      }
    }
  });
  // the stoa along the first terrace's face: a column row, an architrave, a dark wall behind (the stair keeps its gap)
  const t0 = TERRACES[0];
  const col = columnGeo(t0.h - 0.9, 0.3);
  for (const side of [-1, 1]) {
    const x0 = SH, x1 = t0.half;
    const deep = STOA_BACK - t0.front;
    // its floor, columns, architrave and frieze, all behind the field's edge (z 24)
    shop.put(p.marble, box(x1 - x0, 0.3, deep), at(side * (x0 + x1) / 2, 0, t0.front + deep / 2));
    for (let x = SH + 1.1; x < t0.half - 0.6; x += 2.6) shop.put(p.marble, col, at(side * x, 0.3, t0.front + 0.5));
    shop.put(p.marble, box(x1 - x0, 0.6, deep), at(side * (x0 + x1) / 2, t0.h - 0.6, t0.front + deep / 2));
    shop.put(p.frieze, box(x1 - x0, 0.22, 0.06), at(side * (x0 + x1) / 2, t0.h - 0.45, t0.front + 0.02));
    // doorways in the shade of the stoa
    for (let x = SH + 2.4; x < t0.half - 2; x += 5.2) shop.put(p.door, box(1.5, 2.5, 0.06), at(side * x, 0.3, STOA_BACK - 0.02));
  }
  // the stair: maple and cream treads from the field to the crowning temple, brass-capped newel posts on the landings
  const top = TERRACES[TERRACES.length - 1];
  const run = top.front + 2 - t0.front, steps = Math.round(top.h / 0.5);
  for (let s = 0; s < steps; s++) {
    const y = (s + 1) * 0.5, z0 = t0.front + (s / steps) * run;
    shop.put(s % 2 ? p.maple : p.marble, box(STAIR_HALF * 2, 0.5, run - (z0 - t0.front)), at(0, y - 0.5, (z0 + t0.front + run) / 2));
  }
  for (const side of [-1, 1]) {
    // the stair's side walls, cream boards with a brass rail
    const pts: Pt[] = [[t0.front, 0], [t0.front, 1.1]];
    for (let s = 0; s <= steps; s++) pts.push([t0.front + (s / steps) * run + 0.2, s * 0.5 + 1.1]);
    pts.push([t0.front + run, 0]);
    const wall: Pt[] = pts.map(([z, y]): Pt => [z, y]);
    shop.put(p.stone, cutout(wall, 0.5), at(side * (STAIR_HALF + 0.25), 0, 0, -Math.PI / 2));
    for (const k of [0, 1, 2, 3]) {
      const t = TERRACES[k], fz = k === 0 ? STOA_BACK : t.front;
      shop.put(p.marble, columnGeo(1.4, 0.22), at(side * (SH + 0.45), t.h + 0.35, fz + 0.45));
      shop.put(p.brass, ballGeo(0.32, 10), at(side * (SH + 0.45), t.h + 2.05, fz + 0.45));
    }
  }
  // the crowning temple on its podium behind the stair's head, roofed in gold
  bev(shop, p.marble, at(0, top.h, 46.8), 13, 1.2, 5.6);
  bev(shop, p.stone, at(0, top.h + 1.2, 46.8), 11.4, 1, 4.8);
  temple(shop, p, 0, top.h + 2.2, 46.9, 6, 0, 99, p.gold);
  // cypress poplars at the terraces' outer ends
  TERRACES.forEach((t, k) => {
    for (const side of [-1, 1]) {
      const x = side * (t.half - 1.6), z = t.front + 1.6;
      if (Math.hypot(x, z) > RIM_IN - 1.5) continue;
      turnedTree(shop, p, "poplar", x, t.h, z, 5 + hash(k, side + 5) * 1.5, p.leafDark, 60 + k * 2 + side);
    }
  });
}

const design: MapDesign = {
  build({ scene, layout }) {
    const shop = new SetShop(scene, "a2wood");
    const p = medalPaints(shop);
    const undo = room(shop, WORKSHOP_DAY);

    // ---- the room: a painted Aegean coast behind the bench
    const painting = paintBackdrop(scene, "a2wood_backdropTex", {
      skyTop: "#3f9fea", skyLow: "#dff3ff", cloud: "#ffffff", clouds: 6,
      hills: ["#cfd98c", "#a2c862", "#78b04a"], sea: "#2ec0c8",
    });
    backdrop(shop, p, painting, { cz: -6, radius: 104, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 44 });
    workbench(shop, p, BENCH_Y);

    // ---- the medal and its ribbon
    medal(shop, p);
    ribbon(shop, p);

    // ---- light lime felt paths across the field, toward the gate, the pavilions and the stair
    ROUTES.forEach((pts, t) => {
      const line = smooth(pts);
      const l: Pt[] = [], r: Pt[] = [];
      line.forEach(([x, z], i) => {
        const [qx, qz] = line[Math.min(i + 1, line.length - 1)], [ox, oz] = line[Math.max(i - 1, 0)];
        const dx = qx - ox, dz = qz - oz, n = Math.hypot(dx, dz) || 1;
        const w = 1.7 * (0.9 + 0.2 * Math.sin(i * 0.8 + t));
        l.push([x + (dz / n) * w, z - (dx / n) * w]);
        r.push([x - (dz / n) * w, z + (dx / n) * w]);
      });
      shop.put(p.path, cap([...l, ...r.reverse()], 0.02 + t * 0.006), undefined, { pick: true });
    });

    // ---- flowers: turned pins with cream and ochre heads in drifts along the foot of the rim
    const pin = new Profile([[0, 0.05], [0.4, 0.035], [0.5, 0.035]]);
    const head = turn(new Profile([[-0.14, 0], [0, 0.15], [0.14, 0]]), 8, 2);
    for (let c = 0; c < 36; c++) {
      const a = hash(c, 111) * Math.PI * 2, r = RIM_IN - 1.4 - hash(c, 112) * 3;
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      if (cz > 20 && Math.abs(cx) < 45) continue;
      for (let k = 0; k < 7; k++) {
        const x = cx + (hash(c * 7 + k, 113) - 0.5) * 3, z = cz + (hash(c * 7 + k, 114) - 0.5) * 2;
        if (Math.hypot(x, z) > RIM_IN - 0.4) continue;
        shop.put(p.walnut, turn(pin, 5, 1), at(x, 0, z));
        shop.put((c + k) % 3 ? p.cream : p.ochre, head, at(x, 0.55, z));
      }
    }

    // ---- the acropolis
    acropolis(shop, p);

    // ---- props on every collider: the rim, the terraces and the gate are drawn above; amphorae on the statues, toy temples on the
    // pavilions, poplars on the cypresses, a block or a tree on anything else
    const g = GATE_DEG * DEG;
    const gate = new Vector3(Math.cos(g) * 49, 0, Math.sin(g) * 49);
    let n = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      const dist = Math.hypot(x, z);
      n++;
      // the ring wall's and the gate's colliders lie in the gold rim; nothing past it is reachable
      if (dist > RIM_IN + 0.5) continue;
      if (o.type === "box") {
        if (z >= TERRACES[0].front - 0.01 && Math.abs(x) <= TERRACES[0].half + 0.01) continue;
        bev(shop, [p.stone, p.ochre, p.sage][n % 3], at(x, 0, z), o.halfX * 2, 1.4 + hash(n, 221), o.halfZ * 2);
        continue;
      }
      const r = o.radius;
      if (Math.abs(r - 1.2) < 0.05 && Math.abs(dist - 49.6) < 0.4) continue;
      if (Math.abs(r - 1) < 0.05 && Math.hypot(x - gate.x, z - gate.z) < 5) continue;
      if (Math.abs(r - 1.8) < 0.05 && STATUES.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 0.5)) {
        amphora(shop, p, x, z, 1.05, n);
        continue;
      }
      if (Math.abs(r - 3.4) < 0.05) {
        const a = Math.atan2(z, x);
        temple(shop, p, x, 0, z, 5.4, Math.PI / 2 - a, 500 + n, p.roofTeal);
        continue;
      }
      if (r <= 1.05) {
        turnedTree(shop, p, "poplar", x, 0, z, 5.5 + hash(n, 223) * 2, hash(n, 224) < 0.5 ? p.leafDark : p.laurel, n);
        continue;
      }
      amphora(shop, p, x, z, Math.min(1, r / 1.8), n);
    }

    // ---- the gate through the rim: two cream piers, columns on both faces, an architrave and a pediment, facing the field
    {
      const yaw = Math.PI / 2 - g, M = frame(gate.x, 0, gate.z, yaw);
      const W = 8.4, D = 5.4, H = 4.4;
      bev(shop, p.marble, M(0, 0, 0), W + 0.8, 0.3, D + 0.6);
      for (const side of [-1, 1]) {
        bev(shop, p.stone, M(side * (W / 2 - 0.45), 0.3, 0), 0.95, H, D);
        for (const lx of [1.6, 2.75]) for (const face of [-1, 1]) shop.put(p.marble, columnGeo(H, 0.28), M(side * lx, 0.3, face * (D / 2 - 0.45)));
      }
      bev(shop, p.marble, M(0, 0.3 + H, 0), W + 0.4, 0.6, D + 0.4);
      shop.put(p.frieze, box(W + 0.45, 0.22, D + 0.45), M(0, 0.3 + H + 0.18, 0));
      shop.put(p.terracotta, gable(W + 0.8, 2, D + 0.6), M(0, 0.9 + H, 0));
      shop.put(p.marble, cutout([[-W / 2, 0], [W / 2, 0], [0, 1.7]], 0.1), M(0, 0.95 + H, -D / 2 - 0.32));
      shop.put(p.brass, ballGeo(0.3, 8), M(0, 2.9 + H, -D / 2 - 0.3));
    }

    shop.finish();
    return undo;
  },
};
export default design;
