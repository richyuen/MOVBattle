// Farmer Snow, Turned wood: "the winter music box". The snowy farm is the scene on top of a big cherry-wood wind-up music box standing on
// the workbench: cotton-snow felt inside a maple-lipped tray, the frozen river laid as the box's long mirror skating strip in a brass frame,
// a giant brass wind-up key in the box's front, and beside it a little glass window showing the pinned brass drum and the steel comb that
// play the tune. On top, two toy cottages with snow roofs and lit windows, the mill as a pair of painted blocks with a water wheel between,
// a toy arch bridge over the mirror, snowy turned pines, snow-capped pebbles, toy carts of logs, a decorated tree. A winter sky behind.
// Layout (kept): the river course, bridge, houses, mill, grove, rocks, boulder, carts and every collider come from map/tabs/farmer_snow.ts and
// the layout; each prop stands on a collider of the layout. The field is flat (height 0).
import { Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn, workbench,
  type Geo, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers -----------------------------------------------------------------------------------
const ICE = { halfWidth: 2, bend: 1.4, bendRate: 0.075 };
const iceX = (z: number) => ICE.bend * Math.sin(z * ICE.bendRate);
const BRIDGE = { span: 10, width: 6 };
const HOUSES: Array<[number, number]> = [[-26, 36], [-11, 39]];
const MILL = { z: -41, gap: 2.8, width: 9, depth: 10 };
const MILL_HALVES: Array<[number, number]> = [MILL.z, MILL.z + MILL.depth + MILL.gap].map((z) => [iceX(z) + ICE.halfWidth + 0.6 + MILL.width / 2, z]);
const MILL_GAP_Z = (MILL_HALVES[0][1] + MILL_HALVES[1][1]) / 2;
const XMAS = { x: -18.5, z: 31 };
const BOULDER = { x: 30, z: -28 };
const CARTS: Array<[number, number, number]> = [[11, -20, 0.55], [22, -12, -0.26]];
const WOODPILE = { x: 17, z: -29, yaw: 0.2 };
const ROCKS: Array<[number, number, number]> = [
  [-14, -31, 3], [-31, -14, 4], [-24, -40, 2], [-40, -2, 3], [24, 9, 3], [37, 5, 2], [12, 26, 3], [32, 24, 4], [-6, 24, 2],
];

const CORNER_TREES: Array<[number, number]> = [[19, -41], [-5, 42], [-47, -8], [-40, -22], [44, 14], [36, 30]];

// ---- the music box ---------------------------------------------------------------------------------------------
const BENCH_Y = -15;
const LID_Y = 0.6;
const BOX = { hx: 59.4, hz: 53.4, bottom: BENCH_Y + 1.6 };
const SEG = 144;

/** The field's own rim (the old island outline): the ellipse 54 x 48, at `deg` */
function ellipseR(a: number): number {
  return ((Math.cos(a) / 54) ** 2 + (Math.sin(a) / 48) ** 2) ** -0.5;
}
/** The box's top: a squared-off superellipse hx x hz (power 6), its radius at angle a */
function boxR(a: number, hx = BOX.hx, hz = BOX.hz): number {
  return (Math.abs(Math.cos(a) / hx) ** 6 + Math.abs(Math.sin(a) / hz) ** 6) ** (-1 / 6);
}
/** An outline sampled at SEG angles (anticlockwise from above) */
function outline(r: (a: number) => number): Pt[] {
  return Array.from({ length: SEG }, (_, j) => { const a = (j / SEG) * Math.PI * 2; return [Math.cos(a) * r(a), Math.sin(a) * r(a)] as Pt; });
}
const inField = (x: number, z: number, k = 1) => (x / 54) ** 2 + (z / 48) ** 2 < k;

const WINTER_DAY: RoomLook = {
  wallTop: rgb(0.42, 0.66, 0.94),
  wallLow: rgb(0.84, 0.92, 1),
  lamp: rgb(1.0, 0.96, 0.9),
  lampPower: 1.25,
  fill: rgb(0.86, 0.94, 1.1),
  fillGround: rgb(0.46, 0.42, 0.4),
  fillPower: 0.6,
  haze: 3,
  // a low winter sun
  sun: { up: 30, turn: -20 },
};

interface Paints extends HousePaints {
  snow: Paint; cotton: Paint; mirror: Paint; cherry: Paint; ice: Paint; pine: Paint; pebble: Paint; pebbleLight: Paint;
  steel: Paint; lit: Paint; roof: Paint; slateWall: Paint; ornGold: Paint; ornPlum: Paint; glass: Paint;
}

function winterPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    snow: shop.paint("snowFelt", rgb(0.87, 0.91, 0.96), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.06 }),
    cotton: shop.paint("cottonSnow", rgb(0.95, 0.97, 1), { rough: 1, texture: h.felt, tile: 1.5, glow: 0.1 }),
    mirror: shop.paint("mirrorIce", rgb(0.5, 0.78, 0.9), { rough: 0.04, metal: 0.25, glow: 0.14, wet: "ice" }),
    cherry: shop.paint("cherryBox", rgb(0.56, 0.24, 0.12), { rough: 0.35, texture: h.grain, tile: 10, glow: 0.04 }),
    ice: shop.paint("icicle", rgb(0.78, 0.92, 1), { rough: 0.05, glow: 0.2, alpha: 0.85 }),
    pine: shop.paint("pineEnamel", rgb(0.16, 0.42, 0.28), { rough: 0.22, glow: 0.06 }),
    pebble: shop.paint("pebbleGrey", rgb(0.52, 0.54, 0.62), { rough: 0.3, glow: 0.06 }),
    pebbleLight: shop.paint("pebbleLight", rgb(0.68, 0.68, 0.74), { rough: 0.3, glow: 0.06 }),
    steel: shop.paint("combSteel", rgb(0.8, 0.82, 0.86), { rough: 0.2, metal: 0.6, glow: 0.08 }),
    lit: shop.paint("litWindow", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 }),
    roof: shop.paint("roofOak", rgb(0.5, 0.26, 0.12), { rough: 0.4, texture: h.grain, tile: 3, glow: 0.04 }),
    slateWall: shop.paint("millTeal", rgb(0.36, 0.6, 0.58), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.07 }),
    ornGold: shop.paint("ornGold", rgb(1, 0.78, 0.2), { rough: 0.15, metal: 0.4, glow: 0.3 }),
    ornPlum: shop.paint("ornPlum", rgb(0.72, 0.3, 0.6), { rough: 0.15, glow: 0.2 }),
    glass: shop.paint("glassPane", rgb(0.8, 0.9, 1), { rough: 0.05, glow: 0.1, alpha: 0.3 }),
  };
}

// ---- props -------------------------------------------------------------------------------------------------------

/** A snowy turned pine: maple foot, walnut dowel, three green cone tiers each wearing a cotton snow cap; ornaments for the decorated one */
function snowPine(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, seed: number, decorated = false): void {
  shop.put(p.maple, turn(new Profile([[0, h * 0.1], [h * 0.025, h * 0.105], [h * 0.04, h * 0.08], [h * 0.05, 0]]), 16, 2), at(x, y, z));
  shop.put(p.walnut, turn(new Profile([[0, h * 0.035], [h * 0.22, h * 0.03]]), 10, 1), at(x, y + h * 0.03, z));
  const yaw = hash(seed, 9) * 6;
  for (let t = 0; t < 3; t++) {
    const yb = y + h * (0.16 + t * 0.24), th = h * (0.38 - t * 0.05), r = h * 0.3 * (1 - t * 0.26);
    const tier = new Profile([[0, r * 0.2], [th * 0.04, r], [th, 0]]);
    shop.put(decorated ? p.leafDark : p.pine, turn(tier, 14, 2), at(x, yb, z, yaw));
    // the snow: a cap over the upper half of the tier and a soft band along its rim, each a hair proud of the cone
    const s0 = th * 0.5, s1 = th * 0.75;
    shop.put(p.cotton, turn(new Profile([[s0, tier.r(s0) + 0.12], [s1, tier.r(s1) + 0.14], [th + 0.16, 0]]), 14, 2), at(x, yb, z, yaw));
    shop.put(p.cotton, turn(new Profile([[th * 0.03, tier.r(th * 0.03) + 0.08], [th * 0.1, tier.r(th * 0.1) + 0.06]]), 14, 1), at(x, yb, z, yaw));
    if (decorated) {
      for (let k = 0; k < 6; k++) {
        const yy = yb + th * 0.2, a = (k / 6) * Math.PI * 2 + t, rr = tier.r(th * 0.2) + 0.1;
        shop.put(k % 2 ? p.ornGold : p.ornPlum, ballGeo(0.22, 8), at(x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr));
      }
    }
  }
  if (decorated) {
    const top = y + h * (0.16 + 2 * 0.24) + h * 0.28;
    const star: Pt[] = [];
    for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2 + Math.PI / 2, rr = j % 2 ? 0.28 : 0.7; star.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    shop.put(p.ornGold, cutout(star, 0.2), at(x, top + 0.3, z, -0.3));
  }
}

/** A round-crowned turned tree with a snow dome on its crown */
function snowTree(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, seed: number): void {
  const yaw = hash(seed, 5) * 6;
  shop.put(p.maple, turn(new Profile([[0, h * 0.1], [h * 0.025, h * 0.105], [h * 0.04, h * 0.08], [h * 0.05, 0]]), 16, 2), at(x, y, z, yaw));
  const trunkH = h * 0.38;
  shop.put(p.walnut, turn(new Profile([[0, h * 0.035], [trunkH * 0.5, h * 0.028], [trunkH + h * 0.05, h * 0.03]]), 10, 1), at(x, y + h * 0.03, z));
  const ch = h - trunkH - h * 0.04, cr = h * 0.27 * (0.9 + hash(seed, 3) * 0.2);
  const top = y + h * 0.04 + trunkH;
  const crown = new Profile([[0, 0], [ch * 0.12, cr * 0.7], [ch * 0.45, cr], [ch * 0.8, cr * 0.7], [ch, 0]]);
  shop.put(hash(seed, 6) > 0.5 ? p.leafDark : p.pine, turn(crown, 18, 3), at(x, top, z, yaw));
  // the snow dome: a turned cap that follows the crown's top from 62% up, a hair proud
  const s0 = ch * 0.62;
  shop.put(p.cotton, turn(new Profile([[s0, crown.r(s0) + 0.12], [ch * 0.8, crown.r(ch * 0.8) + 0.16], [ch + 0.18, 0]]), 18, 3), at(x, top, z, yaw));
  shop.put(p.brass, turn(new Profile([[-h * 0.012, h * 0.045], [h * 0.012, h * 0.045]]), 12, 1), at(x, top, z));
}

/** Pebbles piled in a cluster, each with a cotton snow cap; `r` is the cluster's reach */
function snowPebbles(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, n: number, seed: number): void {
  for (let j = 0; j < n; j++) {
    const a = hash(seed * 7 + j, 101) * Math.PI * 2, d = j === 0 ? 0 : r * (0.45 + hash(seed * 7 + j, 102) * 0.25);
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    const w = (j === 0 ? r * 0.9 : r * 0.5) * (0.85 + hash(seed * 7 + j, 103) * 0.3);
    const h = w * (0.7 + hash(seed * 7 + j, 104) * 0.3);
    const yaw = hash(seed * 7 + j, 105) * 6;
    shop.put(hash(seed * 3 + j, 106) > 0.6 ? p.pebbleLight : p.pebble, ballGeo(1, 14), at(px, y + h * 0.42, pz, yaw, w, h * 0.6, w * 0.85));
    shop.put(p.cotton, ballGeo(1, 12), at(px, y + h * 0.42 + h * 0.42, pz, yaw, w * 0.78, h * 0.2, w * 0.66));
  }
}

/** A toy cottage: block walls on a footing, a gable roof with its ridge along z, snow on both roof planes, lit windows on the `face` end */
function cottage(shop: SetShop, p: Paints, x: number, y: number, z: number, w: number, d: number, base: number, wallH: number, roofH: number, wall: Paint, face: number): void {
  block(shop, p.cream, x, y, z, w + 0.6, base, d + 0.6);
  block(shop, wall, x, y + base, z, w, wallH, d);
  const top = y + base + wallH;
  // the gable: a triangle of wall the house's depth, then two oak roof boards each under a thick cotton snow slab
  shop.put(wall, cutout([[-w / 2, 0], [w / 2, 0], [0, roofH]], d), at(x, top, z));
  const pitch = Math.atan2(roofH, w / 2), slope = Math.hypot(w / 2, roofH) + 0.7;
  for (const side of [-1, 1]) {
    const cx = x + side * (w / 4 + 0.15), cy = top + roofH / 2 - 0.15;
    shop.put(p.roof, box(slope, 0.28, d + 1.0), at(cx, cy, z, 0, 1, 1, 1, 0, -side * pitch));
    const nx = side * Math.sin(pitch), ny = Math.cos(pitch);
    shop.put(p.cotton, box(slope - 0.1, 0.42, d + 0.8), at(cx + nx * 0.26, cy + ny * 0.26, z, 0, 1, 1, 1, 0, -side * pitch));
  }
  shop.put(p.cotton, ballGeo(1, 10), at(x, top + roofH + 0.45, z, 0, 0.55, 0.35, d / 2 + 0.3));
  // the field end: two lit windows, a door, one lit window up in the gable
  const fz = z + face * (d / 2 + 0.02);
  for (const dx of [-w * 0.28, w * 0.28]) {
    shop.put(p.lit, box(1.1, 1.2, 0.12), at(x + dx, y + base + wallH * 0.45, fz));
    shop.put(p.walnut, box(1.4, 0.16, 0.24), at(x + dx, y + base + wallH * 0.45 - 0.12, fz));
  }
  shop.put(p.lit, box(0.9, 1.0, 0.12), at(x, top + roofH * 0.2, fz));
  shop.put(p.sage, box(1.3, 2.3, 0.14), at(x, y + base, fz));
  shop.put(p.brass, ballGeo(0.1, 6), at(x + 0.4, y + base + 1.15, fz + face * 0.1));
}

/** A toy farm cart with logs (or just a stacked woodpile), snow along the logs */
function logCart(shop: SetShop, p: Paints, x: number, y: number, z: number, yaw: number, cart: boolean, seed: number): void {
  const P = (dx: number, dz: number) => [x + Math.cos(yaw) * dx + Math.sin(yaw) * dz, z - Math.sin(yaw) * dx + Math.cos(yaw) * dz];
  let base = y;
  if (cart) {
    block(shop, p.ochre, x, y + 0.75, z, 2.0, 0.35, 3.0, yaw);
    for (const dx of [-0.95, 0.95]) {
      const [sx, sz] = P(dx, 0);
      block(shop, p.ochre, sx, y + 1.1, sz, 0.16, 0.55, 3.0, yaw);
      for (const dz of [-0.9, 0.9]) {
        const [wx, wz] = P(dx * 1.12, dz);
        shop.put(p.maple, turn(new Profile([[-0.12, 0.62], [0.12, 0.62]]), 16, 1), at(wx, y + 0.62, wz, yaw, 1, 1, 1, 0, Math.PI / 2));
        shop.put(p.brass, turn(new Profile([[-0.16, 0.16], [0.16, 0.16]]), 10, 1), at(wx, y + 0.62, wz, yaw, 1, 1, 1, 0, Math.PI / 2));
      }
    }
    const [tx, tz] = P(0, 2.2);
    shop.put(p.walnut, box(0.16, 0.16, 1.6), at(tx, y + 0.8, tz, yaw));
    base = y + 1.1;
  }
  for (let i = 0; i < 5; i++) {
    const dx = ((i % 3) - 1) * 0.5 + (i >= 3 ? 0.25 : 0), yy = base + 0.26 + Math.floor(i / 3) * 0.44;
    const [lx, lz] = P(dx, (hash(seed + i, 87) - 0.5) * 0.3);
    shop.put(p.walnut, turn(new Profile([[-1.1, 0.24], [1.1, 0.24]]), 8, 1), at(lx, yy, lz, yaw, 1, 1, 1, Math.PI / 2));
    shop.put(p.oak, turn(new Profile([[1.1, 0.2], [1.13, 0.2]]), 8, 1), at(lx, yy, lz, yaw, 1, 1, 1, Math.PI / 2));
    if (i >= 3 || !cart) shop.put(p.cotton, ballGeo(1, 8), at(lx, yy + 0.24, lz, yaw, 0.2, 0.1, 0.95));
  }
}

/** A turned lamp post: a walnut post on a maple foot, a brass lantern with a glowing pane, snow on its cap */
function lamp(shop: SetShop, p: Paints, x: number, y: number, z: number): void {
  shop.put(p.maple, turn(new Profile([[0, 0.55], [0.15, 0.55], [0.3, 0.35], [0.4, 0]]), 14, 2), at(x, y, z));
  shop.put(p.walnut, turn(new Profile([[0, 0.16], [2.8, 0.12], [2.9, 0.22]]), 10, 1), at(x, y + 0.3, z));
  shop.put(p.brass, box(0.7, 0.12, 0.7), at(x, y + 3.15, z));
  shop.put(p.lit, turn(new Profile([[0, 0.26], [0.35, 0.3], [0.7, 0.24]]), 8, 1), at(x, y + 3.27, z));
  shop.put(p.brass, turn(new Profile([[0, 0.45], [0.3, 0.2], [0.45, 0]]), 8, 1), at(x, y + 3.97, z));
  shop.put(p.cotton, ballGeo(1, 8), at(x, y + 4.15, z, 0, 0.36, 0.14, 0.36));
}

/** A low split-rail fence over a box collider, snow along its top rail */
function fence(shop: SetShop, p: Paints, x: number, y: number, z: number, hx: number, hz: number): void {
  const alongX = hx >= hz, len = (alongX ? hx : hz) * 2, ry = alongX ? 0 : Math.PI / 2;
  const n = Math.max(2, Math.round(len / 1.9));
  for (let k = 0; k <= n; k++) {
    const t = -len / 2 + 0.2 + (k / n) * (len - 0.4);
    const px = x + (alongX ? t : 0), pz = z + (alongX ? 0 : t);
    shop.put(p.oak, turn(new Profile([[0, 0.17], [1.5, 0.15], [1.65, 0]]), 8, 1), at(px, y, pz));
    shop.put(p.cotton, ballGeo(1, 6), at(px, y + 1.6, pz, 0, 0.22, 0.12, 0.22));
  }
  for (const ry0 of [0.55, 1.1]) shop.put(p.maple, box(len, 0.18, 0.16), at(x, y + ry0, z, ry));
  shop.put(p.cotton, box(len - 0.3, 0.12, 0.3), at(x, y + 1.28, z, ry));
}

/** The mill: two painted blocks on stone plinths with snow roofs, a water wheel turning in the gap between them */
function mill(shop: SetShop, p: Paints): void {
  // the collider runs x mx-4.5..mx+4.5: plinths sit back from its river edge, the wheel stands in the gap at its river end
  const mx = MILL_HALVES[0][0], west = mx - MILL.width / 2;
  MILL_HALVES.forEach(([, z], h) => {
    const px0 = west + 1.7, px1 = mx + MILL.width / 2, pcx = (px0 + px1) / 2;
    block(shop, p.pebbleLight, pcx, 0, z, px1 - px0, 1.6, MILL.depth);
    shop.put(p.cotton, box(px1 - px0 - 0.3, 0.3, MILL.depth - 0.3), at(pcx, 1.6, z));
    const tw = 5.4, td = 6.6, wallH = h === 0 ? 6.2 : 5.2;
    cottage(shop, p, mx + 1.7, 1.6, z, tw, td, 0.4, wallH, 3.2, p.slateWall, h === 0 ? -1 : 1);
    // a rail along the plinth's river edge
    for (const dz of [-4.4, -1.5, 1.5, 4.4]) shop.put(p.cream, turn(new Profile([[0, 0.14], [1.2, 0.12], [1.3, 0.18]]), 8, 1), at(px0 + 0.3, 1.6, z + dz));
    shop.put(p.walnut, box(0.22, 0.2, 9.4), at(px0 + 0.3, 2.75, z));
  });
  // the wheel: two oak rims on a brass hub, axle along z, twelve paddles; it stands inside the mill's collider between the halves
  const R = 2.9, wx = west + R + 0.15, wz = MILL_GAP_Z, wy = R + 0.25;
  for (const dz of [-0.7, 0.7]) {
    const ring: Vector3[] = [];
    for (let j = 0; j <= 32; j++) { const a = (j / 32) * Math.PI * 2; ring.push(new Vector3(wx + Math.cos(a) * R, wy + Math.sin(a) * R, wz + dz)); }
    shop.put(p.oak, tube(ring, () => 0.22, 8));
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    shop.put(p.maple, box(0.14, 0.9, 1.7), at(wx + Math.cos(a) * (R - 0.75), wy + Math.sin(a) * (R - 0.75), wz, 0, 1, 1, 1, 0, a - Math.PI / 2));
    if (i % 3 === 0) shop.put(p.oak, tube([new Vector3(wx, wy, wz), new Vector3(wx + Math.cos(a) * R, wy + Math.sin(a) * R, wz)], () => 0.14, 6));
  }
  shop.put(p.brass, turn(new Profile([[-1.0, 0.45], [1.0, 0.45]]), 14, 1), at(wx, wy, wz, 0, 1, 1, 1, Math.PI / 2));
  // snow along the wheel's top
  shop.put(p.cotton, ballGeo(1, 10), at(wx, wy + R + 0.15, wz, 0, 1.4, 0.18, 0.9));
}

// ---- the set ---------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "fswood");
    const p = winterPaints(shop);
    const undo = room(shop, WINTER_DAY);

    // ---- the room: a painted winter sky over snowy hills, the bench
    const painting = paintBackdrop(scene, "fswood_backdropTex", {
      skyTop: "#4f9fe2", skyLow: "#e4f3ff", cloud: "#ffffff", clouds: 6,
      hills: ["#eaf3fb", "#cfe2f2", "#b7d2ea"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { radius: 104, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 42 });
    workbench(shop, p, BENCH_Y);

    // ---- the box: cherry walls, a maple lip round the snow tray, a brass band, a walnut plinth, brass ball feet
    // the box's top is a cherry lid with an oval opening; the snow field fills the opening (the old island's own ellipse)
    const field = outline(ellipseR);
    const lidOut = outline((a) => boxR(a));
    const solid = (g: Geo): Geo => { delete g.c; return g; };
    const ringTop = (a: Pt[], b: Pt[], y: number): Geo =>
      facing(grid([a.map(([x, z]) => new Vector3(x, y, z)), b.map(([x, z]) => new Vector3(x, y, z))], true), () => [0, 1, 0]);
    shop.put(p.snow, cap(field, 0), undefined, { pick: true });
    p.snow.mat.roughness = 0.9;
    // ---- what the children left in the snow: snow angels, and a sled's twin runner tracks looping over each field, pressed in a faint
    // blue shade of the snow
    {
      const pressed = shop.paint("pressedSnow", rgb(0.64, 0.74, 0.92), { rough: 1, texture: p.felt, tile: 3.5, glow: 0.08 });
      pressed.mat.roughness = 0.9;
      const fan = (cx: number, cz: number, r: number, a0: number, a1: number, n = 10): Pt[] =>
        [[cx, cz] as Pt, ...Array.from({ length: n + 1 }, (_, j): Pt => { const a = (a0 + ((a1 - a0) * j) / n) * DEG; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; })];
      const blob = (cx: number, cz: number, rx: number, rz: number, n = 12): Pt[] =>
        Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; });
      const ANGELS: Array<[number, number, number]> = [[-31, 8, 0.3], [-19, -9, -0.2], [15, 3, 0.5], [31, -7, -0.4], [-8, -19, 0.1], [8, 17, -0.3]];
      for (const [x, z, yaw] of ANGELS) {
        const m = at(x, 0.02, z, yaw, 1.5);
        // the wings swept by the arms either side, the skirt swept by the legs, the body between, the head apart at the top
        shop.put(pressed, cap(fan(-0.35, 0.9, 1.7, 105, 195, 8), 0), m);
        shop.put(pressed, cap(fan(0.35, 0.9, 1.7, -15, 75, 8), 0), m);
        shop.put(pressed, cap(fan(0, 0.1, 2, 236, 304, 8), 0), m);
        shop.put(pressed, cap([[-0.42, -0.4], [0.42, -0.4], [0.42, 1.2], [-0.42, 1.2]], 0.002), m);
        shop.put(pressed, cap(blob(0, 1.85, 0.45, 0.5), 0.004), m);
      }
      const runner = (cx: number, cz: number, rx: number, rz: number, a0: number, a1: number) => {
        for (const off of [-0.45, 0.45]) {
          const g: Geo = { p: [], i: [] };
          const n = 48;
          for (let j = 0; j <= n; j++) {
            const a = (a0 + ((a1 - a0) * j) / n) * DEG, c = Math.cos(a), s = Math.sin(a);
            for (const w of [-0.16, 0.16]) g.p.push(cx + c * (rx + off + w), 0.022, cz + s * (rz + off + w));
          }
          for (let j = 0; j < n; j++) { const b = j * 2; g.i.push(b, b + 1, b + 3, b, b + 3, b + 2); }
          shop.put(pressed, facing(g, () => [0, 1, 0]));
        }
      };
      runner(-24, -2, 13, 17, 100, 330);
      runner(25, 0, 12, 16, -80, 150);
    }
    shop.put(p.maple, solid(plyWall(field, LID_Y, -0.2, { inward: true })));
    shop.put(p.cherry, ringTop(lidOut, field, LID_Y));
    // a maple stringing line inlaid round the lid's edge, and a second round the opening
    shop.put(p.maple, ringTop(outline((a) => boxR(a, BOX.hx - 1.6, BOX.hz - 1.6)), outline((a) => boxR(a, BOX.hx - 2.1, BOX.hz - 2.1)), LID_Y + 0.02));
    shop.put(p.brass, ringTop(outline((a) => ellipseR(a) + 0.9), outline((a) => ellipseR(a) + 0.5), LID_Y + 0.02));
    shop.put(p.cherry, solid(plyWall(lidOut, LID_Y, BOX.bottom)));
    shop.put(p.brass, solid(plyWall(outline((a) => boxR(a, BOX.hx + 0.08, BOX.hz + 0.08)), -0.3, -1.0)));
    const plinthO = outline((a) => boxR(a, BOX.hx + 0.7, BOX.hz + 0.7));
    shop.put(p.walnut, solid(plyWall(plinthO, BOX.bottom + 1.4, BOX.bottom)));
    shop.put(p.walnut, ringTop(plinthO, lidOut, BOX.bottom + 1.4));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      shop.put(p.brass, ballGeo(1, 14), at(sx * (BOX.hx - 3), BENCH_Y + 0.8, sz * (BOX.hz - 3), 0, 1.9, 0.85, 1.9));
    }
    const FZ = -BOX.hz;
    // icicles hanging under the brass band along the front
    for (let k = 0; k < 40; k++) {
      const x = -44 + (k / 39) * 88;
      const len = 0.7 + hash(k, 31) * 1.8;
      shop.put(p.ice, turn(new Profile([[-len, 0], [0, 0.26]]), 8, 2), at(x + (hash(k, 32) - 0.5), -1.0, FZ - 0.2));
    }
    // cotton snow drifted on the lid's corners
    for (let k = 0; k < 60; k++) {
      const a = hash(k, 41) * Math.PI * 2, r0 = ellipseR(a) + 1.4, r1 = boxR(a) - 2.4;
      if (r1 - r0 < 5) continue;
      const r = r0 + hash(k, 42) * (r1 - r0);
      const s = 0.9 + hash(k, 43) * 1.6;
      shop.put(p.cotton, ballGeo(1, 10), at(Math.cos(a) * r, LID_Y, Math.sin(a) * r, hash(k, 44) * 6, s, 0.3 + hash(k, 45) * 0.25, s * 0.7));
    }

    // ---- the wind-up key: standing up out of the lid's back right corner, its bow turned a little toward the room
    {
      const kx = 49, kz = 45, ky = LID_Y, S = 1.4;
      shop.put(p.brass, turn(new Profile([[0, 2.0], [0.3, 2.0], [0.5, 1.4], [0.7, 0.75], [4.2, 0.7], [4.3, 1.2], [5.0, 1.2], [5.1, 0.7], [6.2, 0.8]], S), 16, 2), at(kx, ky, kz));
      const bow: Pt[] = [];
      for (let j = 0; j < 56; j++) {
        const a = (j / 56) * Math.PI * 2, c = Math.abs(Math.cos(a)), r = 7.2 * S * (0.32 + 0.68 * c ** 0.7);
        bow.push([Math.cos(a) * r, Math.sin(a) * r * 0.66]);
      }
      const yaw = -0.35, bowY = ky + (6.2 + 4.0) * S;
      // the bow stands upright: its long axis across, a walnut inlay in each lobe, a brass boss at its middle
      shop.put(p.brass, cutout(bow, 1.2), at(kx, bowY, kz, yaw));
      for (const sgn of [-1, 1]) {
        const lobe = Array.from({ length: 20 }, (_, j): Pt => { const t = (j / 20) * Math.PI * 2; return [S * (sgn * 4.2 + Math.cos(t) * 1.9), S * Math.sin(t) * 1.4]; });
        shop.put(p.walnut, cutout(lobe, 1.3), at(kx, bowY, kz, yaw));
      }
      shop.put(p.brass, ballGeo(1.2 * S, 14), at(kx, bowY, kz));
    }

    // ---- the music: under a glass case on the lid's front left corner, the pinned brass drum and the steel comb it plucks
    {
      const cx = -46, cz = -45.5, len = 10, y0 = LID_Y;
      block(shop, p.walnut, cx, y0, cz, len + 2.4, 0.5, 6.2);
      const dy = y0 + 0.5 + 1.5;
      shop.put(p.brass, turn(new Profile([[0, 1.3], [len, 1.3]]), 20, 1), at(cx + len / 2, dy, cz + 0.8, 0, 1, 1, 1, 0, Math.PI / 2));
      for (const ex of [-1, 1]) shop.put(p.brass, box(0.5, 1.8, 1.2), at(cx + ex * (len / 2 + 0.5), y0 + 0.5, cz + 0.8));
      for (let k = 0; k < 110; k++) {
        const px = cx - len / 2 + hash(k, 51) * len, a = hash(k, 52) * Math.PI * 2;
        shop.put(p.steel, ballGeo(0.13, 6), at(px, dy + Math.sin(a) * 1.32, cz + 0.8 + Math.cos(a) * 1.32));
      }
      // the comb: graduated steel teeth lying toward the drum from a steel bar
      shop.put(p.steel, box(len, 0.5, 0.9), at(cx, y0 + 0.5, cz - 2.2));
      for (let k = 0; k < 30; k++) {
        const px = cx - len / 2 + 0.2 + (k / 29) * (len - 0.4), tl = 1.9 - (k / 29) * 0.8;
        shop.put(p.steel, box(0.24, 0.12, tl), at(px, y0 + 0.5 + 0.38, cz - 1.8 + tl / 2));
      }
      // the case: a maple frame round a glass box
      shop.put(p.glass, box(len + 2.2, 4.2, 6.0), at(cx, y0 + 0.5, cz));
      for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) shop.put(p.maple, box(0.3, 4.3, 0.3), at(cx + ex * (len / 2 + 1.1), y0 + 0.5, cz + ez * 3.0));
      for (const ez of [-1, 1]) shop.put(p.maple, box(len + 2.5, 0.25, 0.3), at(cx, y0 + 4.7, cz + ez * 3.0));
      for (const ex of [-1, 1]) shop.put(p.maple, box(0.3, 0.25, 6.3), at(cx + ex * (len / 2 + 1.1), y0 + 4.7, cz));
    }

    // ---- the front wall: a window onto a second drum and comb
    {
      // the window: a walnut recess with a brass frame, the pinned drum and the graduated steel comb inside, a pane of glass over it
      const wx = -28, wy = -9.4, ww = 18, wh = 7;
      shop.put(p.walnut, box(ww, wh, 0.3), at(wx, wy, FZ - 0.15));
      for (const [bx, by, bw, bh] of [[0, -0.4, ww + 1.2, 0.6], [0, wh - 0.2, ww + 1.2, 0.6], [-ww / 2 - 0.3, -0.4, 0.6, wh + 0.8], [ww / 2 + 0.3, -0.4, 0.6, wh + 0.8]]) {
        shop.put(p.brass, box(bw, bh, 1.4), at(wx + bx, wy + by, FZ - 0.7));
      }
      const dy = wy + 4.6, dz = FZ - 1.1;
      shop.put(p.brass, turn(new Profile([[0, 1.25], [ww - 3, 1.25]]), 20, 1), at(wx + (ww - 3) / 2, dy, dz, 0, 1, 1, 1, 0, Math.PI / 2));
      for (let k = 0; k < 90; k++) {
        const px = wx - (ww - 3) / 2 + hash(k, 51) * (ww - 3), a = -0.3 + hash(k, 52) * 2.4;
        shop.put(p.steel, ballGeo(0.14, 6), at(px, dy + Math.sin(a) * 1.28, dz - Math.cos(a) * 1.28));
      }
      for (let k = 0; k < 28; k++) {
        const px = wx - (ww - 4) / 2 + (k / 27) * (ww - 4), len = 2.9 - (k / 27) * 1.3;
        shop.put(p.steel, box(0.38, len, 0.14), at(px, dy - 1.35 - len, dz - 0.5));
      }
      shop.put(p.steel, box(ww - 2.5, 0.7, 0.5), at(wx, wy + 0.1, dz - 0.5));
      shop.put(p.glass, box(ww, wh - 0.2, 0.08), at(wx, wy, FZ - 1.38));
    }

    // ---- the frozen river: a mirror strip in a brass frame, from the back wall to the front wall
    {
      const left: Pt[] = [], right: Pt[] = [];
      for (let z = -47.7; z <= 47.7 + 1e-6; z += 0.9) {
        left.push([iceX(z) - ICE.halfWidth, z]);
        right.push([iceX(z) + ICE.halfWidth, z]);
      }
      shop.put(p.mirror, cap([...left, ...right.slice().reverse()], 0.04), undefined, { pick: true });
      for (const [line, sgn] of [[left, -1], [right, 1]] as const) {
        const outerLine = line.map(([x, z]): Pt => [x + sgn * 0.45, z]);
        const strip = [...line, ...outerLine.slice().reverse()];
        shop.put(p.brass, cap(strip, 0.07), undefined, { pick: true });
      }
      // a few painted frost swirls on the mirror, near the banks only
      const frost = shop.paint("frostSwirl", rgb(0.93, 0.97, 1), { rough: 0.4, glow: 0.2 });
      for (let k = 0; k < 18; k++) {
        const z = -46 + k * 5.3 + hash(k, 61) * 2;
        if (Math.abs(z) < 5) continue;
        const sgn = k % 2 ? 1 : -1, cx = iceX(z) + sgn * (ICE.halfWidth - 0.6);
        const arc: Pt[] = [];
        for (let j = 0; j <= 10; j++) { const a = (j / 10) * Math.PI * 1.3; arc.push([Math.cos(a) * 0.9, Math.sin(a) * 0.9]); }
        for (let j = 10; j >= 0; j--) { const a = (j / 10) * Math.PI * 1.3; arc.push([Math.cos(a) * 0.75, Math.sin(a) * 0.75]); }
        shop.put(frost, cap(arc, 0), at(cx, 0.05, z, hash(k, 62) * 6));
      }
    }

    // ---- the bridge: a maple deck over the mirror, cream parapets with maple rails and snow along them, brass-knobbed newel posts
    {
      const bx = iceX(0);
      shop.put(p.maple, box(BRIDGE.span, 0.1, BRIDGE.width - 0.8), at(bx, -0.05, 0), { pick: true });
      for (let k = 0; k < 9; k++) shop.put(p.oak, box(0.06, 0.02, BRIDGE.width - 0.9), at(bx - BRIDGE.span / 2 + 1 + k * 1.0, 0.04, 0));
      for (const side of [-1, 1]) {
        const z = side * (BRIDGE.width / 2 - 0.1);
        // the parapet humps up toward the middle: three courses of blocks
        for (let k = 0; k < 5; k++) {
          const ax = bx - BRIDGE.span / 2 + 1 + k * 2, hh = 0.8 + 0.35 * Math.cos(((ax - bx) / BRIDGE.span) * Math.PI);
          block(shop, k % 2 ? p.cream : p.pebbleLight, ax, 0, z, 1.96, hh, 0.6);
          shop.put(p.cotton, ballGeo(1, 8), at(ax, hh + 0.04, z, 0, 0.9, 0.18, 0.36));
        }
        for (const end of [-1, 1]) {
          const nx = bx + end * (BRIDGE.span / 2 - 0.1);
          shop.put(p.maple, turn(new Profile([[0, 0.36], [0.2, 0.36], [0.3, 0.26], [1.3, 0.24], [1.4, 0.34], [1.55, 0.34]]), 12, 2), at(nx, 0, z));
          shop.put(p.brass, ballGeo(0.3, 10), at(nx, 1.8, z));
        }
      }
    }

    // ---- buildings
    for (const [x, z] of HOUSES) cottage(shop, p, x, height(x, z), z, 7, 6, 0.6, 4.4, 3.8, x < -20 ? p.ochre : p.terracotta, -1);
    mill(shop, p);
    // the decorated tree between the cottages
    snowPine(shop, p, XMAS.x, height(XMAS.x, XMAS.z), XMAS.z, 6.6, 77, true);

    // ---- props on every collider
    const near = (o: Obstacle, x: number, z: number, d = 0.6) => Math.hypot(o.center.x - x, o.center.z - z) < d;
    let t = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      // the old base's colliders far off the island stand over the bench, where no one can reach: nothing to draw there
      if (!inField(x, z, 1.05)) continue;
      const y = height(x, z);
      if (o.type === "box") {
        if (HOUSES.some(([hx, hz]) => near(o, hx, hz, 1))) continue;
        if (near(o, MILL_HALVES[0][0], MILL_GAP_Z, 1.5)) continue;
        if (Math.abs(x - iceX(0)) < 1 && Math.abs(Math.abs(z) - (BRIDGE.width / 2 - 0.1)) < 0.4) continue;
        fence(shop, p, x, y, z, o.halfX, o.halfZ);
        continue;
      }
      if (near(o, XMAS.x, XMAS.z)) continue;
      if (near(o, BOULDER.x, BOULDER.z)) { snowPebbles(shop, p, x, y, z, 4.1, 3, 900); continue; }
      const cart = CARTS.find(([cx, cz]) => near(o, cx, cz));
      if (cart) { logCart(shop, p, x, y, z, cart[2], true, t++); continue; }
      if (near(o, WOODPILE.x, WOODPILE.z)) { logCart(shop, p, x, y, z, WOODPILE.yaw, false, 40); continue; }
      const rock = ROCKS.findIndex(([rx, rz]) => near(o, rx, rz));
      if (rock >= 0) { snowPebbles(shop, p, x, y, z, o.radius * 0.95, ROCKS[rock][2], rock); continue; }
      t++;
      if (CORNER_TREES.some(([cx, cz]) => near(o, cx, cz))) snowTree(shop, p, x, y, z, 9 + hash(t, 131) * 3, t);
      else if (o.radius > 1.6) snowPebbles(shop, p, x, y, z, o.radius, 3, 300 + t);
      else if (o.radius < 0.65) lamp(shop, p, x, y, z);
      else if (Math.abs(o.radius - 0.7) < 0.05) snowPine(shop, p, x, y, z, 6.5 + hash(t, 104) * 3.2, t);
      else snowPine(shop, p, x, y, z, 4.2 + hash(t, 223) * 1.6, t);
    }

    shop.finish();
    return undo;
  },
};
export default design;
