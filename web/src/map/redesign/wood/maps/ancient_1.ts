// Ancient 1, Turned wood: "the sculptor's bench". A whitewashed toy island town stands in a tray of turquoise resin sea, and behind it, on its
// rocky headland, the giant hoplite statue is still being carved: his top half is finished and gleaming, his legs still sunk in the raw marble
// block, a steel chisel left stuck in the block and a huge turned carving mallet leaning on it, marble chips all round. Across the bay a toy
// temple of turned columns stands on its own islet, two columns fallen; a turned lighthouse keeps the headland's far corner.
// The town: house bands of whitewashed toy blocks with turquoise domes and doors, a balustrade of turned balusters along the town wall, cypress
// planters, an arch over the back street.
// Layout (kept): the slab (112 x 72), the walls, the three house bands and their alley and roof stairs, the outer house rows, the planters and the
// arch all come from map/tabs/ancient_1.ts; the constants and the seeded() heights below are copied from it.
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, archBlock, at, backdrop, ballGeo, block, board, box, cap, column, cone, cutout, hash, housePaints,
  paintBackdrop, resin, rgb, ripples, room, turn, turnedTree, workbench, type HousePaints, type Paint, type Pt,
} from "../set";

// ---- the old builder's numbers ---------------------------------------------------------------------------------------
const LENGTH = 112;
const WIDTH = 72;
const STREETS = [-10, 10];
const STREET_WIDTH = 4;
const BLOCK_SPAN = 24;
const BANDS: Array<[number, number]> = [[-19, 14], [0, 16], [19, 14]];
function seeded(i: number, seed: number): number {
  const raw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}

// ---- the set's own numbers -------------------------------------------------------------------------------------------
const BENCH_Y = -9;
const SEA_Y = -2.6;
const TRAY = { x0: -80, x1: 80, z0: -54, z1: 68 };
const ISLET_Y = 0.7;
const STATUE = { x: -20, z: 52 };
const LIGHT = { x: -41, z: 53 };
const TEMPLE = { x: 31, z: 52 };

interface Paints extends HousePaints {
  stone: Paint; street: Paint; white: Paint; aegean: Paint; marble: Paint; steel: Paint; lamp: Paint; ink: Paint; pebble: Paint; foam: Paint;
  shore: Paint;
}

function islandPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    stone: shop.paint("stoneFelt", rgb(0.92, 0.8, 0.6), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    street: shop.paint("streetFelt", rgb(0.96, 0.89, 0.72), { rough: 1, texture: h.felt, tile: 3, glow: 0.09 }),
    white: shop.paint("whitewash", rgb(0.98, 0.97, 0.93), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.08 }),
    aegean: shop.paint("aegean", rgb(0.1, 0.64, 0.7), { rough: 0.25, glow: 0.08 }),
    marble: shop.paint("marble", rgb(0.97, 0.96, 0.93), { rough: 0.18, glow: 0.1 }),
    steel: shop.paint("steel", rgb(0.76, 0.78, 0.8), { rough: 0.25, metal: 0.6, glow: 0.05 }),
    lamp: shop.paint("lamp", rgb(1, 0.82, 0.36), { rough: 0.2, glow: 0.7 }),
    ink: shop.paint("ink", rgb(0.1, 0.08, 0.07), { rough: 0.3, glow: 0 }),
    pebble: shop.paint("pebble", rgb(0.8, 0.74, 0.64), { rough: 0.3, glow: 0.06 }),
    foam: shop.paint("ripple", rgb(0.88, 0.97, 0.95), { rough: 0.5, glow: 0.2 }),
    shore: shop.paint("shoreFelt", rgb(0.95, 0.84, 0.58), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
  };
}

/** Places a part built up +y so its +y runs along `dir` from `from` */
function along(from: Vector3, dir: Vector3): Matrix {
  const d = dir.normalizeToNew();
  const side = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = Vector3.Cross(side, d).normalize(), w = Vector3.Cross(u, d).normalize();
  return Matrix.FromValues(u.x, u.y, u.z, 0, d.x, d.y, d.z, 0, w.x, w.y, w.z, 0, from.x, from.y, from.z, 1);
}

/** A blob outline round (cx, cz), rx by rz, wobbling */
function blobOutline(cx: number, cz: number, rx: number, rz: number, seed: number, n = 36): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2, e = 1 + 0.07 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 5 + seed * 2.1);
    out.push([cx + Math.cos(a) * rx * e, cz + Math.sin(a) * rz * e]);
  }
  return out;
}

/** A turned terracotta pot with a green ball of a plant */
function pot(shop: SetShop, p: Paints, x: number, y: number, z: number, s: number): void {
  shop.put(p.terracotta, turn(new Profile([[0, 0.22 * s], [0.08 * s, 0.3 * s], [0.5 * s, 0.36 * s], [0.62 * s, 0.32 * s], [0.7 * s, 0.38 * s]]), 10, 2), at(x, y, z));
  shop.put(p.leafLight, ballGeo(0.34 * s, 8), at(x, y + 0.78 * s, z));
}

/** A whitewashed toy house: block, turquoise roof band, terrace slab, an upper room, maybe a dome, pots on the roof */
function house(shop: SetShop, p: Paints, x: number, z: number, w: number, h: number, d: number, room: { x: number; z: number; w: number; d: number }, dome: boolean, seed: number): void {
  block(shop, p.white, x, 0, z, w, h - 0.3, d);
  shop.put(p.aegean, box(w + 0.16, 0.26, d + 0.16), at(x, h - 0.56, z));
  block(shop, p.white, x, h - 0.3, z, w + 0.3, 0.42, d + 0.3);
  // the terrace parapet: a low lip round the roof
  for (const s of [-1, 1]) {
    shop.put(p.white, box(w + 0.3, 0.4, 0.26), at(x, h + 0.1, z + s * (d / 2 + 0.02)));
    shop.put(p.white, box(0.26, 0.4, d + 0.3), at(x + s * (w / 2 + 0.02), h + 0.1, z));
  }
  block(shop, p.white, room.x, h + 0.1, room.z, room.w, 2.1, room.d);
  shop.put(p.aegean, box(room.w + 0.14, 0.2, room.d + 0.14), at(room.x, h + 2.2, room.z));
  if (dome) {
    const r = Math.min(room.w, room.d) * 0.46;
    shop.put(p.aegean, turn(new Profile([[0, r], [r * 0.5, r * 0.88], [r * 0.85, r * 0.5], [r, 0]]), 18, 3), at(room.x, h + 2.4, room.z));
    shop.put(p.brass, ballGeo(0.26, 8), at(room.x, h + 2.45 + r, room.z));
  } else {
    // a flat roof with a little turned chimney
    shop.put(p.white, turn(new Profile([[0, 0.38], [1.1, 0.34], [1.25, 0.5], [1.5, 0.5], [1.6, 0]]), 10, 2), at(room.x + room.w * 0.25, h + 2.3, room.z - room.d * 0.2));
  }
  // pots on the terrace, clear of the room
  let placed = 0;
  for (let t = 0; t < 16 && placed < 3; t++) {
    const px = x - w / 2 + 0.9 + hash(seed * 31 + t, 54) * (w - 1.8), pz = z - d / 2 + 0.9 + hash(seed * 31 + t, 55) * (d - 1.8);
    if (Math.abs(px - room.x) < room.w / 2 + 0.7 && Math.abs(pz - room.z) < room.d / 2 + 0.7) continue;
    pot(shop, p, px, h + 0.12, pz, 0.9 + hash(seed + t, 56) * 0.4);
    placed++;
  }
}

/** A door and two shutters on a house face at z = fz looking along `out` (+1 / -1 in z) */
function frontage(shop: SetShop, p: Paints, x: number, fz: number, out: number, gap: number): void {
  shop.put(p.aegean, box(1.3, 2.1, 0.14), at(x, 0, fz + out * 0.05));
  shop.put(p.brass, ballGeo(0.1, 6), at(x + 0.4, 1.05, fz + out * 0.15));
  for (const dx of [-gap, gap]) {
    shop.put(p.ink, box(0.8, 1.0, 0.08), at(x + dx, 1.05, fz + out * 0.03));
    for (const s of [-1, 1]) shop.put(p.aegean, box(0.42, 1.1, 0.1), at(x + dx + s * 0.64, 1.0, fz + out * 0.06));
  }
}

/** A flight of stair blocks: `n` steps, each `stepW` across x and `stepD` along z, rising to `top` */
function stairs(shop: SetShop, p: Paints, steps: Array<{ x: number; z: number; w: number; d: number; rise: number }>): void {
  for (const s of steps) block(shop, p.white, s.x, 0, s.z, s.w, s.rise, s.d);
}

/** The three bands of houses, their alley stairs and roof stairs, exactly where the old builder put them */
function town(shop: SetShop, p: Paints): void {
  const houseWidth = (BLOCK_SPAN * 2) / 4;
  const ALLEY = 2.2;
  BANDS.forEach(([bandZ, bandDepth], row) => {
    const heights: number[] = [];
    for (let col = 0; col < 4; col++) heights.push(2.8 + seeded(row * 4 + col, 31) * 1.6);
    for (let col = 0; col < 3; col++) {
      const x = -BLOCK_SPAN + houseWidth * (col + 1);
      const top = Math.min(heights[col], heights[col + 1]);
      const toward = col === 1 ? (row === 2 ? 1 : -1) : (col + row) % 2 === 0 ? 1 : -1;
      const z0 = bandZ + toward * (bandDepth / 2 - 0.2);
      const steps = [];
      for (let i = 0; i < 7; i++) steps.push({ x, z: z0 - toward * (0.25 + 0.5 * i), w: 1.5, d: 0.5, rise: top * (i + 1) / 7 });
      stairs(shop, p, steps);
    }
    for (let col = 0; col < 4; col++) {
      const k = row * 4 + col;
      const height = heights[col];
      const x = -BLOCK_SPAN + houseWidth * (col + 0.5);
      const w = houseWidth - ALLEY;
      const depth = bandDepth - 1 - seeded(k, 34) * 2.5;
      const z = bandZ + (seeded(k, 35) < 0.5 ? -1 : 1) * (bandDepth - depth) / 2;
      const tx = x + (seeded(k, 32) - 0.5) * 3, tz = z + (seeded(k, 33) - 0.5) * (depth - 6);
      house(shop, p, x, z, w, height, depth, { x: tx, z: tz, w: 5.1, d: 5 }, k % 3 !== 1, k);
      for (const face of [-1, 1]) {
        if ((row === 0 && face < 0) || (row === 2 && face > 0)) continue;
        frontage(shop, p, x, z + face * (depth / 2), face, 3);
      }
      if (col === 0 || col === 3) {
        const side = col === 0 ? -1 : 1;
        const end = BLOCK_SPAN - ALLEY / 2;
        const steps = [];
        for (let i = 0; i < 8; i++) steps.push({ x: side * (end + 2.3 - 0.32 * i), z: z - depth * 0.3, w: 0.42, d: 2.1, rise: height * (i + 1) / 8 });
        stairs(shop, p, steps);
      }
    }
  });
  // the outer rows along the long walls, past each end of the front and back bands
  let k = 0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const [x0, x1] of [[28.5, 39.5], [41, 52]]) {
        const x = sx * (x0 + x1) / 2, w = x1 - x0, z = sz * 26.5, d = 10;
        const h = 3 + seeded(k, 41) * 1.4;
        const ux = x + sx * (seeded(k, 42) - 0.5) * 3, uz = z + sz * 1.5;
        house(shop, p, x, z, w, h, d, { x: ux, z: uz, w: 4.6, d: 4.4 }, hash(k, 61) > 0.4, 100 + k);
        frontage(shop, p, x, z - sz * (d / 2), -sz, 3.2);
        if (x0 === 28.5) {
          const steps = [];
          for (let i = 0; i < 8; i++) steps.push({ x: sx * (x0 - 2.4 + 0.3 * i), z: z + sz * 2, w: 0.4, d: 2.1, rise: h * (i + 1) / 8 });
          stairs(shop, p, steps);
        }
        k++;
      }
    }
  }
  // the arch over the back street at x 0: a whitewashed arch block with turquoise keystones
  archBlock(shop, p.white, 0, 0, STREETS[1], 7.4, 6.2, 1.6, Math.PI / 2);
  shop.put(p.aegean, box(1.8, 0.3, 7.6), at(0, 6.2, STREETS[1]));
  shop.put(p.terracotta, box(1.9, 0.7, 0.9), at(0, 4.7, STREETS[1]));
}

/** The town wall: a white plinth course, turned balusters, a turquoise handrail, newel posts with brass balls */
function balustrade(shop: SetShop, p: Paints): void {
  const runs = [
    { cx: 0, cz: -35, len: 111.8, alongX: true }, { cx: 0, cz: 35, len: 111.8, alongX: true },
    { cx: -55, cz: 0, len: 69.2, alongX: false }, { cx: 55, cz: 0, len: 69.2, alongX: false },
  ];
  const baluster = turn(new Profile([[0, 0.22], [0.12, 0.22], [0.18, 0.12], [0.45, 0.27], [0.7, 0.12], [0.86, 0.12], [0.92, 0.2], [1.0, 0.2]]), 8, 2);
  const newel = turn(new Profile([[0, 0.55], [1.55, 0.5], [1.65, 0.62], [1.8, 0.62]]), 12, 1);
  for (const { cx, cz, len, alongX } of runs) {
    const W = 0.9;
    shop.put(p.white, box(alongX ? len : W, 0.42, alongX ? W : len), at(cx, 0, cz));
    shop.put(p.aegean, box(alongX ? len + 0.2 : 1.0, 0.24, alongX ? 1.0 : len + 0.2), at(cx, 1.42, cz));
    const n = Math.round(len / 0.8);
    for (let j = 0; j <= n; j++) {
      const t = -len / 2 + (len * j) / n;
      const x = alongX ? cx + t : cx, z = alongX ? cz : cz + t;
      if (j % 14 === 0) {
        shop.put(p.white, newel, at(x, 0, z));
        shop.put(p.brass, ballGeo(0.4, 10), at(x, 2.05, z));
      } else shop.put(p.white, baluster, at(x, 0.42, z));
    }
  }
}

/** One cypress planter box on a planter collider: white box, turquoise rim, four tall turned cypresses */
function planter(shop: SetShop, p: Paints, x: number, z: number, hx: number, hz: number, seed: number): void {
  block(shop, p.white, x, 0, z, hx * 2, 1.1, hz * 2);
  shop.put(p.aegean, box(hx * 2 + 0.2, 0.16, hz * 2 + 0.2), at(x, 1.1, z));
  shop.put(p.oak, box(hx * 2 - 0.5, 0.05, hz * 2 - 0.5), at(x, 1.2, z));
  for (let i = 0; i < 4; i++) {
    const h = 6 + hash(seed * 4 + i, 171) * 2.4;
    turnedTree(shop, p, "poplar", x - hx + 0.9 + i * ((hx * 2 - 1.8) / 3), 1.2, z + (hash(seed * 4 + i, 175) - 0.5) * 0.4, h, i % 2 ? p.leafDark : p.leafLight, seed * 4 + i);
  }
}

/** The half-carved hoplite: the marble block, his finished top half, the chisel left in the block, the mallet leaning on it */
function sculpture(shop: SetShop, p: Paints): void {
  const { x, z } = STATUE, y0 = ISLET_Y;
  // the raw block, with a couple of rough slabs knocked half off its corners
  const B = { w: 9, h: 7, d: 8 };
  block(shop, p.marble, x, y0, z, B.w, B.h, B.d);
  block(shop, p.marble, x - 3.3, y0 + B.h - 0.4, z + 2.2, 2.6, 1.4, 3.4, 0.25);
  block(shop, p.marble, x + 3.8, y0, z - 3.6, 2.4, 2.2, 2.2, 0.5);
  // tool marks: shallow grooves raked across the block's front
  for (let j = 0; j < 7; j++) {
    const gy = y0 + 1 + j * 0.8 + hash(j, 501) * 0.3;
    shop.put(p.pebble, box(2 + hash(j, 502) * 3, 0.1, 0.06), at(x - 2 + hash(j, 503) * 4, gy, z - B.d / 2 - 0.02, 0, 1, 1, 1, 0, (hash(j, 504) - 0.5) * 0.5));
  }
  const top = y0 + B.h;
  // the legs are still only roughed out: a stack of chunky hewn slabs, each a little skewed, narrowing up to the finished kilt
  for (const [w, h, d, yaw, dx, y] of [[4.4, 1.4, 3.4, 0.12, 0.1, 0], [3.9, 1.3, 3.0, -0.16, -0.15, 1.3], [3.5, 1.2, 2.7, 0.08, 0.1, 2.5]] as const) {
    block(shop, p.marble, x + dx, top + y - 0.1, z, w, h, d, yaw);
  }
  // kilt, torso, shoulders
  shop.put(p.marble, turn(new Profile([[0, 2.0], [0.9, 1.75], [1.6, 1.5]]), 16, 2), at(x, top + 3.6, z));
  shop.put(p.marble, turn(new Profile([[0, 1.45], [1.2, 1.55], [2.4, 1.95], [3.1, 2.05], [3.4, 1.4], [3.6, 0.6]]), 16, 3), at(x, top + 5.1, z, 0, 1, 1, 0.72));
  shop.put(p.marble, turn(new Profile([[0, 0.45], [0.7, 0.42]]), 10, 1), at(x, top + 8.5, z));
  // the helmet with a terracotta horsehair crest running front to back
  shop.put(p.marble, turn(new Profile([[0, 0.95], [0.4, 1.15], [1.3, 1.1], [1.9, 0.75], [2.2, 0]]), 16, 3), at(x, top + 9.0, z));
  shop.put(p.marble, box(1.6, 0.5, 0.25), at(x, top + 9.25, z - 1.05));
  const crest: Pt[] = [[-1.6, 0]];
  for (let j = 0; j <= 10; j++) { const a = Math.PI - (j / 10) * Math.PI; crest.push([Math.cos(a) * 1.6, Math.sin(a) * 1.3]); }
  crest.push([1.6, 0]);
  shop.put(p.terracotta, cutout(crest, 0.45), at(x, top + 10.8, z, Math.PI / 2));
  // arms: the right one down to the spear, the left one forward under the shield
  const shoulderY = top + 8.0;
  shop.put(p.marble, turn(new Profile([[0, 0.62], [1.4, 0.55], [2.8, 0.48], [3.2, 0.5]]), 10, 2), along(new Vector3(x + 2.1, shoulderY, z), new Vector3(0.35, -1, -0.15)));
  shop.put(p.marble, turn(new Profile([[0, 0.62], [1.4, 0.55], [2.6, 0.5]]), 10, 2), along(new Vector3(x - 2.1, shoulderY, z), new Vector3(-0.25, -0.6, -1)));
  // the spear upright in the right hand, the shield on the left arm, both painted, as the statues once were
  const sx = x + 3.3, sz = z - 0.6;
  shop.put(p.maple, turn(new Profile([[0, 0.22], [19, 0.17]]), 8, 1), at(sx, top + 0.6, sz));
  shop.put(p.brass, turn(new Profile([[0, 0.3], [0.4, 0.55], [1.6, 0]]), 8, 2), at(sx, top + 19.5, sz));
  const shield = new Profile([[0, 3.1], [0.25, 3.2], [0.45, 3.0], [0.7, 2.2], [0.85, 0]]);
  const sm = Matrix.RotationX(-Math.PI / 2).multiply(Matrix.RotationY(0.3)).multiply(Matrix.Translation(x - 2.9, top + 6.2, z - 2.4));
  shop.put(p.brass, turn(shield, 24, 2), sm);
  shop.put(p.aegean, turn(new Profile([[0.84, 1.2], [0.9, 1.1], [0.95, 0]]), 20, 1), sm);
  // the chisel, stuck in the block's front face, its walnut handle sticking out toward the town
  const out = new Vector3(0.35, 0.3, -1), C = 1.4;
  const tip = new Vector3(x + 0.6, top + 1.6, z - 0.2);
  shop.put(p.steel, turn(new Profile([[0, 0.05], [0.3, 0.42], [3.0, 0.32], [3.3, 0.38]], C), 8, 2), along(tip, out));
  const hilt = tip.add(out.normalizeToNew().scale(3.2 * C));
  shop.put(p.brass, turn(new Profile([[0, 0.48], [0.5, 0.48]], C), 12, 1), along(hilt, out));
  shop.put(p.walnut, turn(new Profile([[0, 0.45], [0.5, 0.55], [3.2, 0.62], [3.6, 0.78], [4.0, 0.7], [4.1, 0]], C), 12, 2), along(hilt.add(out.normalizeToNew().scale(0.45 * C)), out));
  // the carving mallet leaning on the block's right side
  const foot = new Vector3(x + B.w / 2 + 7.0, y0, z - 2.2), M = 1.5;
  const lean = new Vector3(-0.5, 1, 0.12);
  shop.put(p.maple, turn(new Profile([[0, 0.5], [0.3, 0.62], [0.5, 0.5], [5.4, 0.44], [5.6, 0.5]], M), 12, 2), along(foot, lean));
  shop.put(p.oak, turn(new Profile([[0, 1.3], [0.3, 1.6], [3.6, 2.0], [4.4, 2.0], [4.6, 1.8], [4.7, 0]], M), 20, 3), along(foot.add(lean.normalizeToNew().scale(5.5 * M)), lean));
  shop.put(p.brass, turn(new Profile([[0, 1.62], [0.35, 1.62]], M), 20, 1), along(foot.add(lean.normalizeToNew().scale(6.0 * M)), lean));
  // marble chips and dust round the foot of the block
  for (let k = 0; k < 34; k++) {
    const a = hash(k, 511) * Math.PI * 2, r = B.w * 0.62 + hash(k, 512) * 6;
    const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r * 0.8;
    const s = 0.35 + hash(k, 513) * 0.7;
    block(shop, p.marble, cx, y0, cz, s, s * 0.6, s * 0.8, hash(k, 514) * 3);
  }
}

/** A turned toy lighthouse, cream with a turquoise band and cap, its lamp glowing */
function lighthouse(shop: SetShop, p: Paints): void {
  const { x, z } = LIGHT, y = ISLET_Y;
  shop.put(p.white, turn(new Profile([[0, 3.3], [1.6, 3.1], [1.8, 2.4]]), 20, 2), at(x, y, z));
  shop.put(p.white, turn(new Profile([[0, 2.3], [14, 1.6]]), 20, 2), at(x, y + 1.8, z));
  for (const by of [5, 10]) shop.put(p.aegean, turn(new Profile([[0, 2.3 - (by / 14) * 0.7 + 0.06], [1.2, 2.3 - ((by + 1.2) / 14) * 0.7 + 0.06]]), 20, 1), at(x, y + 1.8 + by, z));
  shop.put(p.maple, turn(new Profile([[0, 2.4], [0.4, 2.4]]), 20, 1), at(x, y + 15.8, z));
  shop.put(p.lamp, turn(new Profile([[0, 1.15], [2.2, 1.15]]), 16, 1), at(x, y + 16.2, z));
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2;
    shop.put(p.walnut, box(0.2, 2.2, 0.2), at(x + Math.cos(a) * 1.25, y + 16.2, z + Math.sin(a) * 1.25));
  }
  cone(shop, p.aegean, x, y + 18.4, z, 2.4, 1.8);
  shop.put(p.brass, ballGeo(0.35, 8), at(x, y + 20.9, z));
}

/** The temple on its islet: a stepped plinth, a ring of turned columns (two fallen), an entablature and a terracotta pediment roof */
function temple(shop: SetShop, p: Paints): void {
  const { x, z } = TEMPLE, y = ISLET_Y;
  const L = 24, D = 11, colH = 7.5;
  for (let s = 0; s < 3; s++) block(shop, p.marble, x, y + s * 0.5, z, L + 3 - s, 0.5, D + 3 - s);
  const base = y + 1.5;
  const fallen = new Set([1, 13]);
  const spots: Array<[number, number]> = [];
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) spots.push([x - L / 2 + 0.8 + (i * (L - 1.6)) / 7, z + s * (D / 2 - 0.8)]);
  for (const s of [-1, 1]) for (const dz of [-1.6, 1.6]) spots.push([x + s * (L / 2 - 0.8), z + dz]);
  spots.forEach(([cx, cz], k) => {
    if (fallen.has(k)) {
      // a broken stump where it stood
      column(shop, p.marble, cx, base, cz, 1.8, 0.62, k);
      return;
    }
    column(shop, p.marble, cx, base, cz, colH, 0.62, k);
  });
  // the entablature: cream architrave, a turquoise frieze band, the terracotta gable roof with cream pediments
  block(shop, p.marble, x, base + colH, z, L, 0.9, D);
  shop.put(p.aegean, box(L + 0.1, 0.45, D + 0.1), at(x, base + colH + 0.9, z));
  block(shop, p.marble, x, base + colH + 1.35, z, L + 0.6, 0.35, D + 0.6);
  const roofY = base + colH + 1.7;
  shop.put(p.terracotta, cutout([[-D / 2 - 0.5, 0], [D / 2 + 0.5, 0], [0, 3.2]], L + 0.8), at(x, roofY, z, Math.PI / 2));
  for (const s of [-1, 1]) shop.put(p.marble, cutout([[-D / 2 + 0.2, 0], [D / 2 - 0.2, 0], [0, 2.7]], 0.3), at(x + s * (L / 2 + 0.45), roofY, z, Math.PI / 2));
  shop.put(p.brass, ballGeo(0.45, 8), at(x - L / 2 - 0.5, roofY + 3.3, z));
  shop.put(p.brass, ballGeo(0.45, 8), at(x + L / 2 + 0.5, roofY + 3.3, z));
  // the two fallen columns lie in drums on the islet's front, rolled apart
  for (const [fx, fz, yaw] of [[x - 9, z - D / 2 - 3.8, 0.2], [x + 6, z - D / 2 - 4.2, -0.35]] as const) {
    for (let d = 0; d < 3; d++) {
      const cx = fx + Math.cos(yaw) * d * 2.1 + d * 0.2, cz = fz + Math.sin(yaw) * d * 2.1;
      shop.put(p.marble, turn(new Profile([[0, 0.62], [1.9, 0.6]]), 14, 1), at(cx, y + 0.62, cz, yaw, 1, 1, 1, 0, Math.PI / 2));
    }
  }
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "a1wood");
    const p = islandPaints(shop);
    const undo = room(shop, WORKSHOP_DAY);

    // ---- the room: a painted summer sea, the bench, a tray of turquoise resin
    const painting = paintBackdrop(scene, "a1wood_backdropTex", {
      skyTop: "#43a6ec", skyLow: "#e2f6ff", cloud: "#ffffff", clouds: 6,
      hills: ["#d9e6a8", "#b4d77e"], sea: "#22bccb", extras: [],
    });
    backdrop(shop, p, painting, { cz: 4, radius: 116, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 44 });
    workbench(shop, p, BENCH_Y);
    const { x0, x1, z0, z1 } = TRAY;
    const t = 1.4;
    shop.put(p.ply, board([[x0 - t, z0 - t], [x1 + t, z0 - t], [x1 + t, z1 + t], [x0 - t, z1 + t]], SEA_Y + 0.8, BENCH_Y, 0.7)[1]);
    for (const [cx, cz, w, d] of [[(x0 + x1) / 2, z0 - t / 2, x1 - x0 + t * 2, t], [(x0 + x1) / 2, z1 + t / 2, x1 - x0 + t * 2, t], [x0 - t / 2, (z0 + z1) / 2, t, z1 - z0], [x1 + t / 2, (z0 + z1) / 2, t, z1 - z0]]) {
      shop.put(p.maple, box(w, 0.1, d), at(cx, SEA_Y + 0.8, cz));
    }
    resin(shop, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], SEA_Y, rgb(0.08, 0.72, 0.78), SEA_Y - BENCH_Y - 0.1);
    ripples(shop, p.foam, x0 + 3, x1 - 3, z0 + 3, z1 - 3, SEA_Y - 0.2, 170, 17);

    // ---- the town board: stone felt on plywood, the streets a paler felt
    const hx = LENGTH / 2, hz = WIDTH / 2;
    const [top, edge] = board([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]], 0, BENCH_Y, 1.0);
    shop.put(p.stone, top, undefined, { pick: true });
    shop.put(p.ply, edge);
    for (const z of STREETS) {
      const half = STREET_WIDTH / 2;
      shop.put(p.street, cap([[-BLOCK_SPAN - 2, z - half], [BLOCK_SPAN + 2, z - half], [BLOCK_SPAN + 2, z + half], [-BLOCK_SPAN - 2, z + half]], 0.02), undefined, { pick: true });
    }
    // a turquoise tile course painted round the board's top edge, outside the wall
    for (const s of [-1, 1]) {
      shop.put(p.aegean, box(LENGTH + 0.1, 0.12, 0.5), at(0, -0.4, s * (hz + 0.02)));
      shop.put(p.aegean, box(0.5, 0.12, WIDTH + 0.1), at(s * (hx + 0.02), -0.4, 0));
    }

    // ---- the headland and the temple islet across the bay behind the town, smooth sea pebbles on their shores
    const headland = blobOutline(-24, 53.5, 25, 9.5, 1.3);
    const islet = blobOutline(TEMPLE.x, TEMPLE.z, 20, 10, 4.1);
    for (const o of [headland, islet]) {
      const [ht, he] = board(o, ISLET_Y, BENCH_Y, 0.8);
      shop.put(p.shore, ht);
      shop.put(p.ply, he);
      o.forEach(([ox, oz], j) => {
        if (hash(j + ox, 521) < 0.45) return;
        const r = 0.9 + hash(j + oz, 522) * 1.4;
        const cx = ox, cz = oz;
        shop.put(p.pebble, ballGeo(1, 12), at(cx, SEA_Y + 0.1, cz, hash(j, 523) * 6, r, r * 0.55, r * 0.85));
      });
    }
    sculpture(shop, p);
    lighthouse(shop, p);
    temple(shop, p);
    // olive trees and cypresses on the islands, away from the monuments
    const kinds = [["lollipop", p.leafOlive], ["poplar", p.leafDark], ["pear", p.leafOlive], ["poplar", p.leafLight]] as const;
    const greens: Array<[number, number, number]> = [[-6, 50, 6], [-3, 56, 7.5], [-33, 57.5, 5.5], [-46, 51, 4.6], [-9, 58, 5], [13, 47, 5.5], [15, 56, 6.5], [49, 50, 6], [47, 57, 5]];
    greens.forEach(([gx, gz, gh], k) => {
      const [kind, leaf] = kinds[k % kinds.length];
      turnedTree(shop, p, kind, gx, ISLET_Y, gz, gh, leaf, 600 + k);
    });

    // ---- the town
    town(shop, p);
    balustrade(shop, p);
    let n = 0;
    for (const o of layout.obstacles) {
      if (o.type !== "box") continue;
      if (Math.abs(o.halfX - 3.5) < 0.01 && Math.abs(o.halfZ - 1.2) < 0.01) planter(shop, p, o.center.x, o.center.z, o.halfX, o.halfZ, n++);
    }
    void height;

    // ---- a couple of toy rocks in the sea off the front corners
    for (const [rx, rz, r] of [[-66, -44, 2.6], [-70, -38, 1.6], [68, -46, 2.2], [64, 44, 2.4], [-70, 22, 2]] as const) {
      shop.put(p.pebble, ballGeo(1, 14), at(rx, SEA_Y - 0.2, rz, rx, r, r * 0.6, r * 0.85));
    }

    shop.finish();
    return undo;
  },
};
export default design;

