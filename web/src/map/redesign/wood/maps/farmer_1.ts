// Farmer 1, Turned wood: "the watering-can farm". A toy farm board stands on the workbench and a giant sunflower-yellow watering can, parked
// behind it, is watering it: its brass rose pours the river onto the back edge, the river runs down a channel cut through the felt meadow, under a
// humped toy bridge, between the two block halves of the watermill and off the front edge in a resin waterfall into a zinc pail on the bench.
// Around it a toy farm: two block cottages, hedges along the banks, gold ploughed strips, a pumpkin patch, haystacks and turned orchard trees.
// Layout (kept): the river line, the bridge hump (deckTop), the mill, the houses, the bank walls, the pines and every collider come from
// map/tabs/farmer_1.ts and the layout; the island is its ellipse 54 x 48.
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, resin, rgb, room,
  turn, turnedTree, workbench, type Geo, type HousePaints, type Paint, type Pt, type TreeKind,
} from "../set";

// ---- the old builder's numbers -------------------------------------------------------------------------------------
const RIVER = { halfWidth: 2, bend: 1.9, bendRate: 0.1 };
const riverX = (z: number) => RIVER.bend * Math.sin(z * RIVER.bendRate);
const BRIDGE = { width: 6, rise: 1.0, land: 6.5, arch: 3.2, crown: 0.5, spring: -0.4 };
function deckTop(dx: number): number {
  const u = dx / BRIDGE.land;
  return Math.abs(u) >= 1 ? 0 : BRIDGE.rise * (1 - u * u) * (1 - 0.25 * u * u);
}
const MILL = { z: -41, gap: 2.8, width: 9, depth: 10, plinth: 1.2, wall: 4.2, upper: 3, roof: 4.5, wheel: 9, wheelWide: 1.8 };
const HOUSES: Array<[number, number, number]> = [[-26, 36, 6], [-11, 39, 7.5]];
const HOUSE = { width: 7, depth: 6 };
const TRACKS: Array<Array<[number, number]>> = [
  [[-5, 0], [-14, 1], [-24, -1], [-33, -5], [-41, -11], [-47, -16]],
  [[5, 0], [13, -3], [21, -9], [28, -17], [34, -26], [38, -34]],
];
const WHEAT_STRIPS = [{ x0: 8, x1: 17, z0: 20, z1: 44 }, { x0: 21, x1: 33, z0: 20, z1: 42 }];
const PUMPKINS = { x: -34, z: 2, w: 12, d: 14 };
const ISLAND = { a: 54, b: 48 };

// ---- the set's own numbers -----------------------------------------------------------------------------------------
const BENCH_Y = -14;
const WATER_Y = -0.25;
const BED_Y = -0.8;
const CAN = { x: 17, z: 59.5, r: 7.6, h: 18 };
const PAIL = { x: riverX(-48), z: -55.5, r: 5, h: 6 };

/** The rim point at angle a (radians, 0 = +x, PI/2 = +z) */
function rim(a: number): Pt {
  const c = Math.cos(a), s = Math.sin(a);
  const r = ((c / ISLAND.a) ** 2 + (s / ISLAND.b) ** 2) ** -0.5;
  return [c * r, s * r];
}
const onBoard = (x: number, z: number, pad = 0) => (x / (ISLAND.a - pad)) ** 2 + (z / (ISLAND.b - pad)) ** 2 < 1;

/** The channel's half width each side (side 1 = left bank, 2 = right): ragged, never inside the water hazard (2 m) */
function bankHalf(z: number, side: number): number {
  const w = 0.32 * Math.sin(z * 0.37 + side * 1.7) + 0.18 * Math.sin(z * 0.91 + side * 4.1);
  return 2.5 + w * 0.6;
}
const Z_END = 47.9;

function signedArea(pts: Pt[]): number {
  let a = 0;
  for (let j = 0; j < pts.length; j++) { const p = pts[j], q = pts[(j + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}

/** A box centred on the origin */
function cbox(w: number, h: number, d: number): Geo {
  const g = box(w, h, d);
  for (let q = 1; q < g.p.length; q += 3) g.p[q] -= h / 2;
  return g;
}

/** A gable prism, ridge along z: `w` across the eaves, `h` tall, `d` long, sitting on y = 0 */
function gable(w: number, h: number, d: number): Geo {
  return cutout([[-w / 2, 0], [w / 2, 0], [0, h]], d);
}

/** Places a part built up +y so its +y runs along `dir` from `from` */
function along(from: Vector3, dir: Vector3): Matrix {
  const d = dir.normalizeToNew();
  const side = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = Vector3.Cross(side, d).normalize(), w = Vector3.Cross(u, d).normalize();
  return Matrix.FromValues(u.x, u.y, u.z, 0, d.x, d.y, d.z, 0, w.x, w.y, w.z, 0, from.x, from.y, from.z, 1);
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
  can: Paint; canBand: Paint; zinc: Paint; roof: Paint; gold: Paint; goldRow: Paint; soil: Paint; pumpkin: Paint; hay: Paint; hedge: Paint;
  fall: Paint; foam: Paint; ink: Paint; bridge: Paint;
}

function farmPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const fall = shop.paint("waterfall", rgb(0.3, 0.8, 0.82), { rough: 0.06, glow: 0.25, alpha: 0.78, wet: "water" });
  fall.mat.backFaceCulling = false;
  return {
    ...h,
    can: shop.paint("canEnamel", rgb(1, 0.68, 0.04), { rough: 0.18, glow: 0.16 }),
    canBand: shop.paint("canBand", rgb(0.2, 0.62, 0.52), { rough: 0.2, glow: 0.07 }),
    zinc: shop.paint("zinc", rgb(0.78, 0.8, 0.8), { rough: 0.3, metal: 0.55, glow: 0.05 }),
    roof: shop.paint("roofTeal", rgb(0.22, 0.6, 0.52), { rough: 0.3, texture: h.grain, tile: 3, glow: 0.07 }),
    gold: shop.paint("goldFelt", rgb(0.94, 0.76, 0.32), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    goldRow: shop.paint("goldRow", rgb(0.98, 0.82, 0.38), { rough: 1, texture: h.felt, tile: 2, glow: 0.1 }),
    soil: shop.paint("soilFelt", rgb(0.5, 0.34, 0.2), { rough: 1, texture: h.felt, tile: 3, glow: 0.06 }),
    pumpkin: shop.paint("pumpkin", rgb(0.98, 0.52, 0.1), { rough: 0.2, glow: 0.08 }),
    hay: shop.paint("hay", rgb(0.95, 0.8, 0.42), { rough: 0.7, texture: h.felt, tile: 1.5, glow: 0.08 }),
    hedge: shop.paint("hedgeFelt", rgb(0.3, 0.56, 0.24), { rough: 0.9, texture: h.felt, tile: 2, glow: 0.08 }),
    fall,
    foam: shop.paint("foam", rgb(0.94, 0.98, 0.96), { rough: 0.4, glow: 0.25 }),
    ink: shop.paint("ink", rgb(0.1, 0.07, 0.05), { rough: 0.3, glow: 0 }),
    bridge: shop.paint("bridgeCream", rgb(0.95, 0.88, 0.72), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.07 }),
  };
}

// ---- pieces ------------------------------------------------------------------------------------------------------

/** The felt meadow either side of the channel, its plywood rim, the channel walls, the resin river */
function boardAndRiver(shop: SetShop, p: Paints): void {
  const bank = (side: 1 | 2, z: number): Pt => [riverX(z) + (side === 1 ? -1 : 1) * bankHalf(z, side), z];
  const zs: number[] = [];
  for (let z = -Z_END; z < Z_END; z += 1) zs.push(z);
  zs.push(Z_END);
  const left = zs.map((z) => bank(1, z));
  const right = zs.map((z) => bank(2, z)).reverse();
  const arc = (a0: number, a1: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, j) => rim(a0 + ((a1 - a0) * j) / n));
  const ang = ([x, z]: Pt) => Math.atan2(z, x);
  // left half: up the left bank, then round the rim from the back over -x to the front
  const leftArc = arc(ang(left[left.length - 1]), ang(left[0]) + Math.PI * 2, 120);
  shop.put(p.meadow, cap([...left, ...leftArc.slice(1, -1)], 0), undefined, { pick: true });
  shop.put(p.ply, plyWall(leftArc, 0, BENCH_Y, { closed: false }));
  // right half: down the right bank, then round the rim from the front over +x to the back
  const rightArc = arc(ang(right[right.length - 1]), ang(right[0]), 120);
  shop.put(p.meadow, cap([...right, ...rightArc.slice(1, -1)], 0), undefined, { pick: true });
  shop.put(p.ply, plyWall(rightArc, 0, BENCH_Y, { closed: false }));
  // the channel's cut walls, facing the water; the notch walls at both ends from the river bed down
  for (const [line, want] of [[left, 1], [right.slice().reverse(), -1]] as const) {
    const ccw = signedArea(line as Pt[]) > 0;
    // a run going +z faces +x when its sign is +1
    shop.put(p.ply, plyWall(line as Pt[], 0, BED_Y, { closed: false, ply: 0.35, inward: (ccw ? 1 : -1) !== want }));
  }
  for (const z of [-Z_END, Z_END]) {
    const a = bank(1, z), b = bank(2, z);
    const notch: Pt[] = z < 0 ? [a, b] : [b, a];
    shop.put(p.ply, plyWall(notch, 0.02 + BED_Y, BENCH_Y, { closed: false, inward: true }));
    shop.put(p.ply, plyWall(notch.slice().reverse() as Pt[], 0.02 + BED_Y, BENCH_Y, { closed: false, inward: true }));
  }
  // the river: turquoise resin in the channel, pale painted ripples under it
  const channel: Pt[] = [...left, ...right];
  resin(shop, channel, WATER_Y, rgb(0.1, 0.74, 0.76), WATER_Y - BED_Y);
  for (let k = 0; k < 70; k++) {
    const z = -46 + hash(k, 41) * 92;
    if (Math.abs(z) < 3.5) continue;
    const len = 0.8 + hash(k, 43) * 1.4, off = (hash(k, 42) - 0.5) * 2.4;
    const o: Pt[] = [];
    for (let j = 0; j <= 6; j++) { const t = j / 6 - 0.5; o.push([Math.sin(t * Math.PI) * 0.16, t * len]); }
    for (let j = 6; j >= 0; j--) { const t = j / 6 - 0.5; o.push([Math.sin(t * Math.PI) * 0.16 + 0.08, t * len]); }
    shop.put(p.foam, cap(o, 0), at(riverX(z) + off, WATER_Y - 0.12, z, (hash(k, 44) - 0.5) * 0.4));
  }
}

/** The humped toy bridge: a maple deck on the hump, cream side boards with an arch cut through, spindle rails */
function bridge(shop: SetShop, p: Paints): void {
  const x0 = riverX(0), W = BRIDGE.width / 2 + 0.2;
  const under = (dx: number) => BRIDGE.spring + (BRIDGE.crown - BRIDGE.spring) * Math.sqrt(Math.max(0, 1 - (dx / BRIDGE.arch) ** 2));
  const top = facing(grid(Array.from({ length: 41 }, (_, j) => {
    const dx = -BRIDGE.land + (2 * BRIDGE.land * j) / 40;
    return [new Vector3(x0 + dx, deckTop(dx) + 0.005, -W), new Vector3(x0 + dx, deckTop(dx) + 0.005, W)];
  }), false), () => [0, 1, 0]);
  shop.put(p.maple, top, undefined, { pick: true });
  const bottom = facing(grid(Array.from({ length: 41 }, (_, j) => {
    const dx = -BRIDGE.land + (2 * BRIDGE.land * j) / 40;
    return [new Vector3(x0 + dx, Math.max(deckTop(dx) - 0.3, -0.1), -W), new Vector3(x0 + dx, Math.max(deckTop(dx) - 0.3, -0.1), W)];
  }), false), () => [0, -1, 0]);
  shop.put(p.maple, bottom);
  // walnut slats across the deck, following the hump
  for (let dx = -BRIDGE.land + 0.5; dx < BRIDGE.land - 0.3; dx += 0.75) {
    const slope = Math.atan2(deckTop(dx + 0.1) - deckTop(dx - 0.1), 0.2);
    shop.put(p.walnut, box(0.12, 0.03, W * 2 - 0.3), at(x0 + dx, deckTop(dx) - 0.01, 0, 0, 1, 1, 1, 0, slope));
  }
  // side boards: the hump on top, an arch cut out over the water
  const outline: Pt[] = [[-BRIDGE.land, BED_Y], [-BRIDGE.arch, BED_Y]];
  for (let j = 0; j <= 16; j++) { const dx = -BRIDGE.arch + (2 * BRIDGE.arch * j) / 16; outline.push([dx, under(dx)]); }
  outline.push([BRIDGE.arch, BED_Y], [BRIDGE.land, BED_Y]);
  for (let j = 40; j >= 0; j--) { const dx = -BRIDGE.land + (2 * BRIDGE.land * j) / 40; outline.push([dx, deckTop(dx) + 0.04]); }
  for (const side of [-1, 1]) {
    shop.put(p.bridge, cutout(outline, 0.32), at(x0, 0, side * (W + 0.1)));
    // ochre keystones round the arch, standing proud of the board
    for (let j = 0; j < 9; j++) {
      const t = Math.PI * (j + 0.5) / 9;
      const ex = -Math.cos(t) * (BRIDGE.arch + 0.3), ey = BRIDGE.spring + Math.sin(t) * (BRIDGE.crown - BRIDGE.spring + 0.3);
      const ang = Math.atan2(Math.sin(t) / (BRIDGE.crown - BRIDGE.spring), -Math.cos(t) / BRIDGE.arch);
      shop.put(j === 4 ? p.terracotta : p.ochre, cbox(0.5, 0.62, 0.42), at(x0 + ex, ey, side * (W + 0.12), 0, 1, 1, 1, 0, ang - Math.PI / 2));
    }
    // a spindle rail along the edge, knee high, a maple rail on top
    const spindle = new Profile([[0, 0.12], [0.1, 0.12], [0.16, 0.07], [0.4, 0.1], [0.56, 0.06], [0.7, 0.06], [0.76, 0.1], [0.8, 0.1]]);
    for (let dx = -BRIDGE.land + 0.6; dx <= BRIDGE.land - 0.59; dx += 0.85) shop.put(p.maple, turn(spindle, 8, 2), at(x0 + dx, deckTop(dx), side * W));
    const rail = Array.from({ length: 17 }, (_, j) => { const dx = -BRIDGE.land + 0.6 + ((2 * BRIDGE.land - 1.2) * j) / 16; return new Vector3(x0 + dx, deckTop(dx) + 0.82, side * W); });
    shop.put(p.walnut, tube(rail, () => 0.1, 6));
    for (const dx of [-BRIDGE.land + 0.6, BRIDGE.land - 0.6]) {
      shop.put(p.walnut, turn(new Profile([[0, 0.2], [0.9, 0.17], [1.0, 0.24], [1.15, 0]]), 10, 2), at(x0 + dx, deckTop(dx), side * W));
    }
  }
}

/** The watermill: two toy block houses either side of the river joined by a big turned waterwheel */
function watermill(shop: SetShop, p: Paints): void {
  const x0 = riverX(MILL.z);
  const { width: W, depth: D, plinth: P, wall: H, upper: U } = MILL;
  for (const side of [-1, 1]) {
    const cx = x0 + side * (MILL.gap + W / 2), z = MILL.z;
    block(shop, p.oak, cx, 0, z, W + 0.4, P, D + 0.4);
    block(shop, p.cream, cx, P, z, W, H, D);
    // walnut corner posts and a sill beam
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shop.put(p.walnut, box(0.5, H, 0.5), at(cx + (dx * W) / 2, P, z + (dz * D) / 2));
    // the upper storey, a little proud all round, in ochre with a walnut band under it
    shop.put(p.walnut, box(W + 0.7, 0.3, D + 0.7), at(cx, P + H - 0.1, z));
    block(shop, p.ochre, cx, P + H + 0.2, z, W + 0.5, U - 0.2, D + 0.5);
    // the teal roof, ridge running front to back, overhanging
    shop.put(p.roof, gable(W + 2.2, MILL.roof, D + 1.8), at(cx, P + H + U, z));
    shop.put(p.walnut, box(0.4, 0.3, D + 2), at(cx, P + H + U + MILL.roof - 0.22, z));
    // a door and windows on the front (-z) face; round windows upstairs
    const front = z - D / 2 - 0.04;
    shop.put(p.oak, box(1.8, 2.6, 0.12), at(cx - side * 2, P, front));
    for (const dx of [1.2, 3]) shop.put(p.ink, box(1.1, 1.2, 0.1), at(cx + side * dx - side * 0.6, P + 1.6, front));
    for (const dx of [-2.4, 0, 2.4]) shop.put(p.ink, turn(new Profile([[-0.06, 0.55], [0.06, 0.55]]), 14, 1), at(cx + dx, P + H + 1.5, z - D / 2 - 0.28, 0, 1, 1, 1, Math.PI / 2));
    // a turned chimney on the outer slope
    shop.put(p.terracotta, turn(new Profile([[0, 0.6], [2.4, 0.55], [2.6, 0.75], [2.9, 0.75], [3, 0]]), 12, 2), at(cx + side * 2.6, P + H + U + 1.2, z + 2.5));
  }
  // the waterwheel, axis along x: two maple rims of blocks, walnut spokes, ochre paddles, a brass hub on a walnut axle
  const R = MILL.wheel / 2, cy = R - 1.2, wz = MILL.z;
  for (const dx of [-MILL.wheelWide / 2, MILL.wheelWide / 2]) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      shop.put(p.maple, cbox(0.32, 0.4, 2 * Math.PI * R / 24 + 0.1), at(x0 + dx, cy + Math.sin(a) * R, wz + Math.cos(a) * R, 0, 1, 1, 1, -a));
    }
    for (let k = 0; k < 4; k++) shop.put(p.walnut, cbox(0.22, R * 2, 0.26), at(x0 + dx, cy, wz, 0, 1, 1, 1, (k / 4) * Math.PI));
  }
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    shop.put(p.ochre, cbox(MILL.wheelWide + 0.3, 1.2, 0.16), at(x0, cy + Math.sin(a) * (R - 0.5), wz + Math.cos(a) * (R - 0.5), 0, 1, 1, 1, -a));
  }
  shop.put(p.brass, turn(new Profile([[-1.1, 0.5], [-0.9, 0.8], [0.9, 0.8], [1.1, 0.5]]), 14, 2), at(x0, cy, wz, 0, 1, 1, 1, 0, Math.PI / 2));
  shop.put(p.walnut, turn(new Profile([[-MILL.gap - 0.2, 0.25], [MILL.gap + 0.2, 0.25]]), 10, 1), at(x0, cy, wz, 0, 1, 1, 1, 0, Math.PI / 2));
  // white water where the paddles dip
  for (let k = 0; k < 6; k++) shop.put(p.foam, ballGeo(0.5 + hash(k, 61) * 0.3, 8), at(x0 + (hash(k, 62) - 0.5) * 3, WATER_Y + 0.05, wz - 1.5 + k * 0.6, 0, 1, 0.35, 1));
}

/** Two toy cottages at the back-left: cream walls, a plum roof, walnut corners, a door and windows */
function cottages(shop: SetShop, p: Paints): void {
  HOUSES.forEach(([cx, cz, wall], i) => {
    block(shop, i ? p.cream : p.sage, cx, 0, cz, HOUSE.width, wall, HOUSE.depth);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shop.put(p.walnut, box(0.45, wall, 0.45), at(cx + (dx * HOUSE.width) / 2, 0, cz + (dz * HOUSE.depth) / 2));
    shop.put(i ? p.plum : p.terracotta, gable(HOUSE.width + 1.4, 4.2, HOUSE.depth + 1.2), at(cx, wall, cz));
    const front = cz - HOUSE.depth / 2 - 0.05;
    shop.put(p.oak, box(1.3, 2.3, 0.12), at(cx + 1.6, 0, front));
    shop.put(p.brass, ballGeo(0.1, 6), at(cx + 2, 1.2, front - 0.08));
    for (const [dx, y] of [[-1.5, 1.3], [-1.5, wall - 2.4], [1.6, wall - 2.4]]) {
      shop.put(p.ink, box(1.1, 1.1, 0.1), at(cx + dx, y, front));
      shop.put(p.maple, box(1.5, 0.16, 0.3), at(cx + dx, y - 0.1, front - 0.1));
    }
    shop.put(p.cream, turn(new Profile([[0, 0.55], [2, 0.5], [2.2, 0.7], [2.5, 0.7], [2.6, 0]]), 12, 2), at(cx - 2, wall + 1.8, cz + 1.2));
  });
}

/** A round hay bale lying on its side, r across */
function hayBale(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, yaw: number): void {
  const len = r * 1.5;
  shop.put(p.hay, turn(new Profile([[-len / 2, r * 0.9], [-len / 2 + 0.08 * r, r], [len / 2 - 0.08 * r, r], [len / 2, r * 0.9]]), 18, 2), at(x, y + r, z, yaw, 1, 1, 1, 0, Math.PI / 2));
  for (const t of [-0.22, 0.22]) shop.put(p.walnut, turn(new Profile([[t * len - 0.04, r * 1.01], [t * len + 0.04, r * 1.01]]), 18, 1), at(x, y + r, z, yaw, 1, 1, 1, 0, Math.PI / 2));
}

/** A haystack: a turned straw dome round a maple pole */
function haystack(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, seed: number): void {
  const h = r * 1.5;
  shop.put(p.hay, turn(new Profile([[0, r * 0.94], [h * 0.12, r], [h * 0.45, r * 0.86], [h * 0.8, r * 0.48], [h, 0]]), 20, 3), at(x, y, z, hash(seed, 3) * 6));
  shop.put(p.walnut, turn(new Profile([[-0.05, r * 0.88], [0.05, r * 0.88]]), 20, 1), at(x, y + h * 0.3, z));
  shop.put(p.maple, turn(new Profile([[0, 0.14], [h * 0.5, 0.12], [h * 0.5 + 0.1, 0]]), 8, 1), at(x, y + h * 0.75, z));
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "f1wood");
    const p = farmPaints(shop);
    const undo = room(shop, WORKSHOP_DAY);

    // ---- the room: a painted summer countryside, the bench
    const painting = paintBackdrop(scene, "f1wood_backdropTex", {
      skyTop: "#4eaaea", skyLow: "#d8f0ff", cloud: "#ffffff", clouds: 7,
      hills: ["#b8de78", "#86c856", "#5cae3e"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { cz: -4, radius: 100, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 38 });
    workbench(shop, p, BENCH_Y);

    // ---- the board, the channel and the river
    boardAndRiver(shop, p);
    bridge(shop, p);

    // ---- dirt tracks off the bridge ends: sand felt ribbons
    TRACKS.forEach((pts, t) => {
      const line = smooth(pts);
      const l: Pt[] = [], r: Pt[] = [];
      line.forEach(([x, z], i) => {
        const [qx, qz] = line[Math.min(i + 1, line.length - 1)], [ox, oz] = line[Math.max(i - 1, 0)];
        const dx = qx - ox, dz = qz - oz, n = Math.hypot(dx, dz) || 1;
        const w = 1.5 * (0.88 + 0.24 * Math.sin(i * 0.9 + t));
        if (!onBoard(x, z, 1.2)) return;
        l.push([x + (dz / n) * w, z - (dx / n) * w]);
        r.push([x - (dz / n) * w, z + (dx / n) * w]);
      });
      shop.put(p.sand, cap([...l, ...r.reverse()], 0.02), undefined, { pick: true });
    });

    // ---- the ploughed gold strips at the back right: gold felt, low furrow ridges running back to the rim
    WHEAT_STRIPS.forEach((s, i) => {
      const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2, rx = (s.x1 - s.x0) / 2 + 0.3, rz = (s.z1 - s.z0) / 2 + 0.3;
      const outline: Pt[] = [];
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        const r = (Math.abs(c / rx) ** 4 + Math.abs(sn / rz) ** 4) ** -0.25;
        let px = cx + c * r, pz = cz + sn * r;
        const f = (px / (ISLAND.a - 1)) ** 2 + (pz / (ISLAND.b - 1)) ** 2;
        if (f > 1) { px /= Math.sqrt(f); pz /= Math.sqrt(f); }
        outline.push([px, pz]);
      }
      shop.put(p.gold, cap(outline, 0.025), undefined, { pick: true });
      for (let x = s.x0 + 0.6; x < s.x1 - 0.3; x += 1.4) {
        // the row's ends inside the strip's rounded outline and the rim
        const u = (x - cx) / rx, half = rz * (1 - u ** 4) ** 0.25 - 0.8;
        let z0 = cz - half, z1 = cz + half;
        while (z1 > z0 && !onBoard(x, z1, 1.6)) z1 -= 0.5;
        if (z1 - z0 < 2) continue;
        block(shop, p.goldRow, x, 0.03, (z0 + z1) / 2, 0.6, 0.16, z1 - z0);
      }
      // a scarecrow-ish brass sprinkler post in each strip's far end (drawn small)
      void i;
    });

    // ---- the pumpkin patch: brown felt, turned pumpkins with walnut stems, felt leaves
    {
      const soil: Pt[] = [];
      for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2, e = 1 + 0.06 * Math.sin(a * 3); soil.push([PUMPKINS.x + Math.cos(a) * PUMPKINS.w * 0.5 * e, PUMPKINS.z + Math.sin(a) * PUMPKINS.d * 0.5 * e]); }
      shop.put(p.soil, cap(soil, 0.03), undefined, { pick: true });
      const pumpkinGeo = turn(new Profile([[0, 0.2], [0.08, 0.42], [0.3, 0.5], [0.52, 0.4], [0.6, 0.12]]), 12, 2);
      for (let k = 0; k < 24; k++) {
        const row = k % 4, col = Math.floor(k / 4);
        const x = PUMPKINS.x - PUMPKINS.w * 0.33 + row * (PUMPKINS.w * 0.66 / 3) + (hash(k, 71) - 0.5) * 1.4;
        const z = PUMPKINS.z - PUMPKINS.d * 0.36 + col * (PUMPKINS.d * 0.72 / 5) + (hash(k, 72) - 0.5) * 1.2;
        const s = 0.8 + hash(k, 73) * 0.5;
        shop.put(p.pumpkin, pumpkinGeo, at(x, 0.02, z, hash(k, 74) * 6, s, s * 0.9, s));
        shop.put(p.walnut, turn(new Profile([[0, 0.06], [0.2, 0.04], [0.24, 0]]), 6, 1), at(x, 0.02 + 0.56 * s * 0.9, z));
        const leaf: Pt[] = [];
        for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2, rr = 0.42 * (0.7 + 0.3 * Math.abs(Math.cos(a * 2.5))); leaf.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
        shop.put(p.leafDark, cap(leaf, 0), at(x + (hash(k, 75) - 0.5) * 1.6, 0.06, z + 0.6 + hash(k, 76) * 0.4, hash(k, 77) * 6));
      }
    }

    // ---- the mill and the cottages
    watermill(shop, p);
    cottages(shop, p);

    // ---- the watering can, parked behind the board, pouring the river onto it
    {
      const { x, z, r, h } = CAN;
      shop.put(p.can, turn(new Profile([[0, r], [0.4, r * 1.02], [h * 0.85, r * 0.96], [h * 0.95, r * 0.82], [h, r * 0.4], [h + 0.6, 0]]), 32, 3), at(x, BENCH_Y, z));
      for (const y of [1.2, h * 0.8]) shop.put(p.canBand, turn(new Profile([[0, r * 1.035], [0.9, r * 1.02]]), 32, 1), at(x, BENCH_Y + y, z));
      // the can stands side-on to the field: `u` points from its body toward the spout's end over the river's head
      const s1 = new Vector3(0.6, 3.8, 50.6);
      const u = new Vector3(s1.x - x, 0, s1.z - z).normalize();
      const P = (f: number, y: number) => new Vector3(x + u.x * f, BENCH_Y + y, z + u.z * f);
      const cap0 = P(-2.2, h + 0.1);
      shop.put(p.brass, turn(new Profile([[0, 1.4], [0.8, 1.3], [1, 1.6], [1.4, 1.6]]), 16, 2), at(cap0.x, cap0.y, cap0.z));
      // the handle arching over the top, and a grip at the back
      shop.put(p.can, tube([P(r * 0.55, h - 0.6), P(1, h + 6), P(-3, h + 6), P(-r * 0.7, h - 0.6)], () => 0.7, 12, 6));
      shop.put(p.can, tube([P(-r * 0.95, h * 0.75), P(-r - 3.5, h * 0.55), P(-r * 0.95, h * 0.25)], () => 0.65, 12, 6));
      // the spout, from low on the front up over the board's back edge, a brass rose on its end
      const s0 = P(r - 0.6, 3.5), sm = P(r + 3, 7);
      shop.put(p.can, tube([s0, sm, s1], (t) => 1.5 - t * 0.6, 12, 6));
      const dir = s1.subtract(sm).normalize();
      shop.put(p.brass, turn(new Profile([[0, 0.55], [0.4, 0.7], [1.4, 1.5], [1.6, 1.5], [1.7, 0]]), 18, 2), along(s1.subtract(dir.scale(0.3)), dir));
      // the pour: a fan of resin streams from the rose down onto the river's head, splash at the foot
      const rose = s1.add(dir.scale(1.5));
      for (let k = 0; k < 7; k++) {
        const ox = (k - 3) * 0.32;
        const foot = new Vector3(riverX(46.5) + ox * 1.6, WATER_Y, 46.2 - Math.abs(k - 3) * 0.2);
        const mid = new Vector3(rose.x + ox * 1.2, rose.y - 0.6, rose.z - 1.4);
        shop.put(p.fall, tube([rose.add(new Vector3(ox * 0.8, 0, 0)), mid, foot], (t) => 0.2 + t * 0.08, 6, 6));
      }
      for (let k = 0; k < 7; k++) shop.put(p.foam, ballGeo(0.45 + hash(k, 81) * 0.3, 8), at(riverX(46) + (hash(k, 82) - 0.5) * 3.2, WATER_Y, 46.2 + (hash(k, 83) - 0.5) * 1.6, 0, 1, 0.45, 1));
    }

    // ---- the waterfall off the front edge into a zinc pail on the bench
    {
      const x0 = riverX(-Z_END);
      const rows: Vector3[][] = [];
      for (let j = 0; j <= 14; j++) {
        const t = j / 14;
        const half = 2.3 + t * 0.5;
        const zz = -Z_END - 0.1 - 6.2 * Math.sin((t * Math.PI) / 2) * 0.9 - t * 0.6, yy = WATER_Y - t * t * (WATER_Y - (BENCH_Y + PAIL.h - 0.4));
        rows.push([new Vector3(x0 - half, yy, zz), new Vector3(x0 + half, yy, zz)]);
      }
      shop.put(p.fall, facing(grid(rows, false), () => [0, 0.3, -1]));
      // foam streaks down the fall
      for (let k = 0; k < 5; k++) {
        const ox = (k - 2) * 1.0;
        const pts = rows.filter((_, j) => j % 2 === 0).map(([a, b]) => Vector3.Lerp(a, b, 0.5 + ox / ((b.x - a.x) || 1)).add(new Vector3(0, 0, -0.06)));
        shop.put(p.foam, tube(pts, () => 0.1, 5), undefined);
      }
      // the pail: a turned zinc bucket full of resin, a brass rim and a wire handle
      const { x, z, r, h } = PAIL;
      shop.put(p.zinc, turn(new Profile([[0, r * 0.82], [0.2, r * 0.84], [h - 0.3, r], [h, r]]), 32, 2), at(x, BENCH_Y, z));
      for (const y of [0.9, h * 0.55]) shop.put(p.zinc, turn(new Profile([[0, r * (0.86 + (y / h) * 0.15) + 0.12], [0.3, r * (0.86 + (y / h) * 0.15) + 0.12]]), 32, 1), at(x, BENCH_Y + y, z));
      shop.put(p.brass, turn(new Profile([[0, r + 0.2], [0.35, r + 0.2]]), 32, 1), at(x, BENCH_Y + h - 0.3, z));
      const water: Pt[] = Array.from({ length: 28 }, (_, k): Pt => { const a = (k / 28) * Math.PI * 2; return [x + Math.cos(a) * (r - 0.05), z + Math.sin(a) * (r - 0.05)]; });
      shop.put(p.fall, cap(water, BENCH_Y + h + 0.05));
      for (let k = 0; k < 9; k++) shop.put(p.foam, ballGeo(0.5 + hash(k, 91) * 0.5, 8), at(x + (hash(k, 92) - 0.5) * 4.6, BENCH_Y + h + 0.1, z + 2.2 + (hash(k, 93) - 0.5) * 2.4, 0, 1, 0.4, 1));
      shop.put(p.zinc, tube([new Vector3(x - r - 0.2, BENCH_Y + h - 0.6, z), new Vector3(x - r - 1.5, BENCH_Y + h - 2.5, z - 1), new Vector3(x, BENCH_Y + h - 4.5, z - r - 1.6), new Vector3(x + r + 1.5, BENCH_Y + h - 2.5, z - 1), new Vector3(x + r + 0.2, BENCH_Y + h - 0.6, z)], () => 0.14, 6, 6));
    }

    // ---- props on the colliders: the bridge rails, mill and cottages are drawn above; hedges on the bank walls; trees, bales, stacks on the rest
    const isBridge = (x: number, z: number) => Math.abs(Math.abs(z) - 2.9) < 0.2 && Math.abs(x - riverX(0)) < 1;
    const isMill = (x: number, z: number) => Math.abs(z - MILL.z) < 0.5 && Math.abs(Math.abs(x - riverX(MILL.z)) - (MILL.gap + MILL.width / 2)) < 0.5;
    const isHouse = (x: number, z: number) => HOUSES.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 0.5);
    const kinds: TreeKind[] = ["pine", "lollipop", "pear", "poplar", "lollipop"];
    const leaves = [p.leafLight, p.leafDark, p.leafOlive];
    let t = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      if (!onBoard(x, z, -0.5)) continue;
      if (isBridge(x, z) || isMill(x, z) || isHouse(x, z)) continue;
      const y = height(x, z);
      t++;
      if (o.type === "box") {
        const hedge = (o.halfX === 0.5 && o.halfZ === 2) || (o.halfX === 2 && o.halfZ === 0.5);
        if (hedge) {
          const w = o.halfX * 2 - (o.halfX > 1 ? 0.05 : 0), d = o.halfZ * 2 - (o.halfZ > 1 ? 0.05 : 0);
          block(shop, p.hedge, x, y, z, w, 1.15, d);
          shop.put(p.hedge, ballGeo(1, 10), at(x, y + 1.1, z, 0, Math.min(w, d) * 0.5, 0.25, Math.max(w, d) * 0.48));
          continue;
        }
        block(shop, [p.ochre, p.cream, p.sage][t % 3], x, y, z, o.halfX * 2, 1.4 + hash(t, 221), o.halfZ * 2);
        continue;
      }
      const r = o.radius;
      if (r <= 1) {
        const h = 7 + hash(t, 223) * 3;
        const kind = kinds[t % kinds.length];
        turnedTree(shop, p, kind, x, y, z, kind === "pine" ? h * 0.85 : h, kind === "pine" ? p.leafDark : leaves[t % leaves.length], t);
      } else if (r < 2.4) hayBale(shop, p, x, y, z, r, hash(t, 225) * 6);
      else haystack(shop, p, x, y, z, r, t);
    }

    // ---- a few small orchard trees and bales out on the rim, drawn only, away from the field
    for (let k = 0; k < 26; k++) {
      const a = hash(k, 301) * Math.PI * 2, [rx, rz] = rim(a), f = 0.92 + hash(k, 302) * 0.04;
      const x = rx * f, z = rz * f;
      if (Math.abs(x - riverX(z)) < 7 || (z < -34 && Math.abs(x) < 18) || (z > 30 && x < -4 && x > -32)) continue;
      if (layout.obstacles.some((o) => Math.hypot(o.center.x - x, o.center.z - z) < ("radius" in o ? o.radius : Math.max(o.halfX, o.halfZ)) + 2.5)) continue;
      if (WHEAT_STRIPS.some((s) => x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1)) continue;
      turnedTree(shop, p, kinds[(k + 1) % kinds.length], x, 0, z, 3.6 + hash(k, 303) * 2, leaves[(k + 2) % leaves.length], 400 + k);
    }

    shop.finish();
    return undo;
  },
};
export default design;
