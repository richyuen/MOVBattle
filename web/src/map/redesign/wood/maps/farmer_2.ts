// Farmer 2, Turned wood: "the farm in the embroidery hoop". The round field is a patchwork of felt stretched in a giant maple embroidery
// hoop lying on the workbench, its brass screw clamp at the back and the spare cloth spilling out under the hoop onto the bench. Each field is
// an appliqué patch sewn down with a running stitch: a gold wheat patch full of turned wheat, a pale stubble patch with tied sheaves, a brown
// felt cart track with stitched ruts. The dry-stone walls are strings of polished pebble beads with turned gateposts at each gap; the farmhouse
// is a toy block cottage; turned orchard trees, topiary hedges and beehive haystacks stand round the edge, and the big rim clumps are cotton
// reels wound with thread. A giant threaded needle, a thimble and more reels lie on the bench in front.
// Layout (kept): the round rim (ellipse 54 x 48), the walls and their gaps, the fence, the wheat field, the track, the farmhouse and every
// collider come from map/tabs/farmer_2.ts and the layout.
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, merge, paintBackdrop, rgb, room, turn,
  turnedTree, workbench, type Geo, type HousePaints, type Paint, type Pt, type TreeKind,
} from "../set";

// ---- the old builder's numbers -----------------------------------------------------------------------------------
const ISLAND = { a: 54, b: 48 };
/** [x0, z0, x1, z1, gap centre along the run (0..1)] */
const WALLS: Array<[number, number, number, number, number]> = [
  [-2.5, -46, -2.5, -22, 0.55],
  [-44, -20, -6, -20, 0.3],
  [-40, 24, 40, 24, 0.5],
  [-26, -16, -26, 20, 0.6],
  [22, 24, 22, 42.5, 0.45],
  [8, -31, 40, -31, 0.4],
];
const GAP = 4;
const WHEAT = { x0: 5, x1: 45, z0: -29, z1: 21 };
const PATH = { x: -37, half: 2.5, back: 22.5, front: -32 };
const FENCE = { x: -31, z0: -18, z1: 22, step: 2 };
const pathX = (z: number) => PATH.x + 2 * Math.sin(z * 0.06);
const SHEAVES = { x0: -30, x1: -6, z0: -36, z1: -16, step: 5 };
const COTTAGE = { x: -14, z: 37, w: 8, d: 6.5, wall: 3.6, roof: 4.6, eave: 0.7 };
const YARD_PINES: Array<[number, number]> = [[-24, 39], [-4, 40]];
const BUSH_HEAPS: Array<[number, number]> = [[-43, 22], [42, 27], [-4.5, -22.5], [6.5, -33.5], [-20, 33], [-8, 33]];
const PUMPKINS: Array<[number, number]> = [[-33, 30], [-21, 33], [-9, 29], [3, 34], [13, 28], [24, 32], [34, 29]];

const BENCH_Y = -3;

// ---- the round field -----------------------------------------------------------------------------------------------
function rim(deg: number): [number, number] {
  const t = deg * DEG, c = Math.cos(t), s = Math.sin(t);
  const r = ((c / ISLAND.a) ** 2 + (s / ISLAND.b) ** 2) ** -0.5;
  return [c * r, s * r];
}
const rimR = (deg: number) => Math.hypot(...rim(deg));
const degOf = (x: number, z: number) => (Math.atan2(z, x) * 180) / Math.PI;
const inField = (x: number, z: number, m = 0) => Math.hypot(x, z) <= rimR(degOf(x, z)) - m;

/** A point on the hoop: the rim at `deg`, pushed `off` m out along the radius, at height y */
function side(deg: number, y: number, off: number): Vector3 {
  const [x, z] = rim(deg), r = Math.hypot(x, z);
  return new Vector3((x / r) * (r + off), y, (z / r) * (r + off));
}

function ellipsePoly(n = 180, shrink = 0): Pt[] {
  return Array.from({ length: n }, (_, j) => {
    const [x, z] = rim((j / n) * 360), r = Math.hypot(x, z);
    return [(x / r) * (r - shrink), (z / r) * (r - shrink)] as Pt;
  });
}

const signedArea = (p: Pt[]) => p.reduce((s, a, j) => { const b = p[(j + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** Sutherland-Hodgman: the part of `subject` inside the convex `clipper` */
function clipConvex(subject: Pt[], clipper: Pt[]): Pt[] {
  const sgn = Math.sign(signedArea(clipper));
  let out = subject;
  for (let j = 0; j < clipper.length && out.length; j++) {
    const a = clipper[j], b = clipper[(j + 1) % clipper.length];
    const side = (p: Pt) => sgn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    const input = out;
    out = [];
    for (let k = 0; k < input.length; k++) {
      const p = input[k], q = input[(k + 1) % input.length];
      const sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) {
        const t = sp / (sp - sq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
  }
  return out;
}

const rect = (x0: number, z0: number, x1: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

function superellipse(cx: number, cz: number, rx: number, rz: number, n = 96): Pt[] {
  return Array.from({ length: n }, (_, j) => {
    const a = (j / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const r = (c ** 4 + s ** 4) ** -0.25;
    return [cx + c * r * rx, cz + s * r * rz] as Pt;
  });
}

/** Places a part built up +y so its +y runs along `dir` from `from` */
function along(from: Vector3, dir: Vector3): Matrix {
  const d = dir.normalizeToNew();
  const s = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = Vector3.Cross(s, d).normalize(), w = Vector3.Cross(u, d).normalize();
  return Matrix.FromValues(u.x, u.y, u.z, 0, d.x, d.y, d.z, 0, w.x, w.y, w.z, 0, from.x, from.y, from.z, 1);
}

/** A closed band round the hoop: a rounded-top ring from offIn to offOut, yTop down to yBot */
function hoopBand(offIn: number, offOut: number, yTop: number, yBot: number, seg = 200): Geo {
  const e = Math.min(0.3, (offOut - offIn) / 3);
  const prof: Pt[] = [[offIn, yBot], [offIn, yTop - e], [offIn + e * 0.3, yTop - e * 0.3], [offIn + e, yTop], [offOut - e, yTop], [offOut - e * 0.3, yTop - e * 0.3], [offOut, yTop - e], [offOut, yBot]];
  const rows = prof.map(([o, y]) => Array.from({ length: seg }, (_, j) => side((j / seg) * 360, y, o)));
  return facing(grid(rows, true), () => [0, 1, 0]);
}

/** Running-stitch dashes along a polyline (only where it lies well inside the field) */
function stitches(shop: SetShop, thread: Paint, pts: Pt[], y: number, closed: boolean, pitch = 1.4, dash = 0.75): void {
  const segs = closed ? pts.length : pts.length - 1;
  let carry = 0;
  for (let j = 0; j < segs; j++) {
    const a = pts[j], b = pts[(j + 1) % pts.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 1e-6) continue;
    const yaw = Math.atan2(dx, dz);
    let s = carry;
    for (; s < l; s += pitch) {
      const x = a[0] + (dx / l) * s, z = a[1] + (dz / l) * s;
      if (!inField(x, z, 1.6)) continue;
      shop.put(thread, box(0.16, 0.07, dash), at(x, y, z, yaw));
    }
    carry = s - l;
  }
}

// ---- the set ---------------------------------------------------------------------------------------------------
interface Paints extends HousePaints {
  wheatFelt: Paint; stubble: Paint; track: Paint; thread: Paint; threadGold: Paint;
  pebbles: Paint[]; stem: Paint; ear: Paint; steel: Paint; lit: Paint; ink: Paint;
  reelThreads: Paint[]; pumpkin: Paint; hay: Paint; twine: Paint; cabbage: Paint;
}

function farmPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const felt = (name: string, c: ReturnType<typeof rgb>) => shop.paint(name, c, { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 });
  const skirt = shop.paint("clothSkirt", rgb(0.5, 0.66, 0.3), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 });
  skirt.mat.backFaceCulling = false;
  return {
    ...h,
    // the cloth: a lighter, softer spring green than the house felt, so both armies show on it from the picker's height
    meadow: felt("clothMeadow", rgb(0.6, 0.74, 0.42)),
    wheatFelt: felt("wheatFelt", rgb(0.93, 0.72, 0.34)),
    stubble: felt("stubbleFelt", rgb(0.86, 0.8, 0.52)),
    track: felt("trackFelt", rgb(0.66, 0.48, 0.3)),
    thread: shop.paint("thread", rgb(0.98, 0.94, 0.82), { rough: 0.6, glow: 0.12 }),
    threadGold: shop.paint("threadGold", rgb(0.96, 0.7, 0.18), { rough: 0.5, glow: 0.1 }),
    pebbles: [
      shop.paint("pebbleWarm", rgb(0.7, 0.62, 0.52), { rough: 0.25, glow: 0.06 }),
      shop.paint("pebbleGrey", rgb(0.58, 0.56, 0.52), { rough: 0.25, glow: 0.06 }),
      shop.paint("pebbleSand", rgb(0.8, 0.71, 0.56), { rough: 0.25, glow: 0.06 }),
    ],
    stem: shop.paint("wheatStem", rgb(0.86, 0.62, 0.22), { rough: 0.5, glow: 0.12 }),
    ear: shop.paint("wheatEar", rgb(1, 0.82, 0.34), { rough: 0.4, glow: 0.16 }),
    steel: shop.paint("needleSteel", rgb(0.9, 0.91, 0.92), { rough: 0.2, metal: 0.35, glow: 0.12 }),
    lit: shop.paint("windowLight", rgb(1, 0.85, 0.4), { rough: 0.3, glow: 1.1 }),
    ink: shop.paint("ink", rgb(0.1, 0.07, 0.05), { rough: 0.3, glow: 0 }),
    reelThreads: [
      shop.paint("reelSage", rgb(0.46, 0.7, 0.42), { rough: 0.7, glow: 0.08 }),
      shop.paint("reelMustard", rgb(0.95, 0.72, 0.2), { rough: 0.7, glow: 0.08 }),
      shop.paint("reelCream", rgb(0.96, 0.9, 0.76), { rough: 0.7, glow: 0.08 }),
      shop.paint("reelPlum", rgb(0.6, 0.38, 0.52), { rough: 0.7, glow: 0.08 }),
    ],
    pumpkin: shop.paint("pumpkin", rgb(0.96, 0.52, 0.12), { rough: 0.3, glow: 0.08 }),
    hay: shop.paint("hay", rgb(0.95, 0.8, 0.42), { rough: 0.5, grain: 0.3, glow: 0.08 }),
    twine: shop.paint("twine", rgb(0.55, 0.36, 0.18), { rough: 0.6, glow: 0.04 }),
    cabbage: shop.paint("cabbage", rgb(0.6, 0.78, 0.36), { rough: 0.3, glow: 0.08 }),
    sand: skirt,
  };
}

/** Wheat tuft variants: [stems, ears], three stalks each, splayed, ~0.8 m to the ear tips */
function wheatTufts(): Array<[Geo, Geo]> {
  const out: Array<[Geo, Geo]> = [];
  for (let v = 0; v < 4; v++) {
    const stems: Geo[] = [], ears: Geo[] = [];
    for (let s = 0; s < 3; s++) {
      const ry = (s / 3) * Math.PI * 2 + v, lean = 0.12 + hash(v * 3 + s, 1) * 0.16, L = 0.5 + hash(v * 3 + s, 2) * 0.18;
      const m = at(Math.sin(ry) * 0.08, 0, Math.cos(ry) * 0.08, ry, 1, 1, 1, lean);
      const st = turn(new Profile([[0, 0.035], [L, 0.022]]), 4, 1);
      const er = turn(new Profile([[L - 0.02, 0], [L + 0.1, 0.075], [L + 0.3, 0]]), 5, 1);
      for (const [g, list] of [[st, stems], [er, ears]] as const) {
        const p: number[] = [];
        const t = new Vector3();
        for (let q = 0; q < g.p.length; q += 3) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, t); p.push(t.x, t.y, t.z); }
        list.push({ p, i: g.i.slice() });
      }
    }
    out.push([merge(...stems), merge(...ears)]);
  }
  return out;
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "f2wood");
    const p = farmPaints(shop);
    const undo = room(shop, WORKSHOP_DAY);
    const g0 = height(0, 0);

    // ---- the room: a painted summer sky over rolling green and gold hills, the bench
    const painting = paintBackdrop(scene, "f2wood_backdropTex", {
      skyTop: "#4fa9ec", skyLow: "#dcf0ff", cloud: "#ffffff", clouds: 7,
      hills: ["#c9de78", "#f0cf62", "#7cc251"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { radius: 108, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 40 });
    workbench(shop, p, BENCH_Y);

    // ---- the cloth: spring felt over the whole round field, patches appliquéd on top, each sewn down with a running stitch
    const field = ellipsePoly(180);
    shop.put(p.meadow, cap(field, g0), undefined, { pick: true });
    const inner = ellipsePoly(180, 0.4);
    const patches: Array<[Pt[], Paint, number]> = [
      [clipConvex(rect(-60, -60, -2.5, -20), inner), p.stubble, 0.025],
      [clipConvex(rect(8, -60, 60, -31), inner), p.lime, 0.025],
      [clipConvex(rect(-60, 24, 60, 60), inner), p.lime, 0.025],
      [clipConvex(rect(-31, -18, -26, 22), inner), p.moss, 0.025],
      [clipConvex(superellipse((WHEAT.x0 + WHEAT.x1) / 2, (WHEAT.z0 + WHEAT.z1) / 2, (WHEAT.x1 - WHEAT.x0) / 2 + 0.3, (WHEAT.z1 - WHEAT.z0) / 2 + 0.3), inner), p.wheatFelt, 0.04],
    ];
    for (const [poly, paint, y] of patches) {
      if (poly.length < 3) continue;
      shop.put(paint, cap(poly, g0 + y), undefined, { pick: true });
      stitches(shop, p.thread, poly, g0 + y, true);
    }
    // the middle paddock, where the armies meet, is a patch of pale green gingham: soft checks, the one woven cloth on the hoop
    {
      const gBase = shop.paint("ginghamBase", rgb(0.86, 0.89, 0.72), { rough: 1, turf: 0, texture: p.felt, tile: 3.5, glow: 0.08 });
      const gBand = shop.paint("ginghamBand", rgb(0.74, 0.82, 0.58), { rough: 1, turf: 0, texture: p.felt, tile: 3.5, glow: 0.08 });
      const gCross = shop.paint("ginghamCross", rgb(0.62, 0.74, 0.46), { rough: 1, turf: 0, texture: p.felt, tile: 3.5, glow: 0.08 });
      for (const q of [gBase, gBand, gCross, p.meadow]) q.mat.roughness = 0.9;
      const X0 = -25.4, X1 = 4.4, Z0 = -19.4, Z1 = 23.4, P = 3, W = 1.5, y = g0 + 0.03;
      const patch: Pt[] = rect(X0, Z0, X1, Z1);
      shop.put(gBase, cap(patch, y), undefined, { pick: true });
      for (let x = X0 + 0.75; x + W <= X1; x += P) shop.put(gBand, cap(rect(x, Z0, x + W, Z1), y + 0.004), undefined, { pick: true });
      for (let z = Z0 + 0.75; z + W <= Z1; z += P) {
        shop.put(gBand, cap(rect(X0, z, X1, z + W), y + 0.004), undefined, { pick: true });
        for (let x = X0 + 0.75; x + W <= X1; x += P) shop.put(gCross, cap(rect(x, z, x + W, z + W), y + 0.008), undefined, { pick: true });
      }
      stitches(shop, p.thread, patch, y + 0.01, true);
    }

    // ---- the cart track: a brown felt ribbon down the left side, its ruts two lines of stitching
    {
      const left: Vector3[] = [], right: Vector3[] = [];
      for (let z = PATH.back; z >= PATH.front - 0.01; z -= 1) {
        left.push(new Vector3(pathX(z) - PATH.half, g0 + 0.055, z));
        right.push(new Vector3(pathX(z) + PATH.half, g0 + 0.055, z));
      }
      shop.put(p.track, facing(grid([left, right], false), () => [0, 1, 0]), undefined, { pick: true });
      for (const off of [-0.9, 0.9]) {
        const pts: Pt[] = [];
        for (let z = PATH.back - 0.8; z >= PATH.front + 0.8; z -= 0.5) pts.push([pathX(z) + off, z]);
        stitches(shop, p.walnut, pts, g0 + 0.06, false, 1.1, 0.7);
      }
      for (const s of [-1, 1]) {
        const pts: Pt[] = [];
        for (let z = PATH.back; z >= PATH.front; z -= 0.5) pts.push([pathX(z) + s * PATH.half, z]);
        stitches(shop, p.thread, pts, g0 + 0.06, false);
      }
    }

    // ---- the stone walls: two courses of polished pebble beads with a top course riding the seam, a turned gatepost each side of the gap
    WALLS.forEach(([x0, z0, x1, z1, gapAt], w) => {
      const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
      const gapFrom = gapAt * len - GAP / 2, gapTo = gapAt * len + GAP / 2;
      let k = w * 500;
      for (let a = 0.55; a < len; a += 1.05) {
        if (a > gapFrom - 0.2 && a < gapTo + 0.2) continue;
        const courses: Array<[number, number, number]> = [[-0.36, 0.42, 1.0], [0.36, 0.42, 1.0], [0, 1.08, 0.86]];
        courses.forEach(([sd, y, d], c) => {
          k++;
          if (c === 2 && hash(k, 3) < 0.15) return;
          const r = (d + hash(k, 4) * 0.25) / 2;
          const ax = Math.min(len - 0.45, Math.max(0.45, a + (hash(k, 5) - 0.5) * 0.25 + (c === 2 ? 0.52 : 0)));
          if (c === 2 && ax > gapFrom - 0.5 && ax < gapTo + 0.5) return;
          const x = x0 + ux * ax - uz * sd, z = z0 + uz * ax + ux * sd;
          shop.put(p.pebbles[Math.floor(hash(k, 6) * 3)], ballGeo(1, 10), at(x, height(x, z) + y, z, hash(k, 7) * 6, r * 1.12, r * 0.8, r * 0.95));
        });
      }
      for (const e of [gapFrom - 0.35, gapTo + 0.35]) {
        const x = x0 + ux * e, z = z0 + uz * e;
        shop.put(p.maple, turn(new Profile([[0, 0.42], [0.25, 0.4], [0.35, 0.28], [1.7, 0.24], [1.85, 0.34], [2.0, 0.2]]), 12, 2), at(x, height(x, z), z));
        shop.put(p.brass, ballGeo(0.3, 10), at(x, height(x, z) + 2.25, z));
      }
    });

    // ---- the fence between the track and the alley: oak posts, maple rails, a stretch missing, a few rails hanging
    {
      let k = 0;
      for (let z = FENCE.z0; z < FENCE.z1; z += FENCE.step) {
        k++;
        if (z > 2 && z < 7) continue;
        const y = height(FENCE.x, z);
        const down = hash(k, 51) < 0.12;
        if (down) shop.put(p.oak, box(0.32, 0.32, 1.6), at(FENCE.x + 0.3, y, z, 0.4));
        else {
          shop.put(p.oak, turn(new Profile([[0, 0.2], [1.45, 0.17], [1.55, 0.22], [1.7, 0]]), 8, 1), at(FENCE.x, y, z));
        }
        if (z + FENCE.step >= FENCE.z1 || (z + FENCE.step > 2 && z + FENCE.step < 7) || down) continue;
        for (const ry of [0.45, 1.05]) {
          const hanging = hash(k * 3 + ry * 10, 54) < 0.18;
          shop.put(p.maple, box(0.14, 0.18, FENCE.step + 0.15), at(FENCE.x, y + (hanging ? ry - 0.25 : ry), z + FENCE.step / 2, 0, 1, 1, 1, hanging ? 0.3 : 0));
        }
      }
    }

    // ---- the wheat: turned golden tufts in rows over the gold patch
    {
      const tufts = wheatTufts();
      const cx = (WHEAT.x0 + WHEAT.x1) / 2, cz = (WHEAT.z0 + WHEAT.z1) / 2;
      const rx = (WHEAT.x1 - WHEAT.x0) / 2, rz = (WHEAT.z1 - WHEAT.z0) / 2;
      let k = 0;
      for (let x = WHEAT.x0 + 0.5; x <= WHEAT.x1; x += 1.1) {
        for (let z = WHEAT.z0 + 0.5; z <= WHEAT.z1; z += 0.95) {
          k++;
          if (((x - cx) / rx) ** 4 + ((z - cz) / rz) ** 4 > 0.96) continue;
          const px = x + (hash(k, 31) - 0.5) * 0.35, pz = z + (hash(k, 32) - 0.5) * 0.5;
          if (!inField(px, pz, 1.2)) continue;
          const s = 0.9 + hash(k, 33) * 0.3;
          const [st, er] = tufts[k % tufts.length];
          const m = at(px, height(px, pz) + 0.04, pz, hash(k, 34) * 6.3, s);
          shop.put(p.stem, st, m);
          shop.put(p.ear, er, m);
        }
      }
    }

    // ---- the sheaves: turned bundles pinched at a twine band over the stubble patch, one in four lying down
    const near = (x: number, z: number, pad: number) => layout.obstacles.some((o: Obstacle) =>
      o.type === "box" ? Math.abs(x - o.center.x) < o.halfX + pad && Math.abs(z - o.center.z) < o.halfZ + pad : Math.hypot(x - o.center.x, z - o.center.z) < o.radius + pad);
    {
      const body = turn(new Profile([[0, 0.38], [0.5, 0.2], [0.6, 0.19], [0.9, 0.3], [1.15, 0.42], [1.22, 0.3], [1.25, 0]]), 10, 2);
      const band = turn(new Profile([[0.5, 0.22], [0.64, 0.22]]), 10, 1);
      // the ears: a ring of golden heads splaying out of the top
      const earParts: Geo[] = [];
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * Math.PI * 2, lean = j % 3 === 0 ? 0.25 : 0.6;
        const g = turn(new Profile([[0, 0], [0.12, 0.07], [0.32, 0]]), 5, 1);
        const m = at(Math.sin(a) * 0.22, 1.1, Math.cos(a) * 0.22, a, 1, 1, 1, lean);
        const pp: number[] = [];
        const v = new Vector3();
        for (let q = 0; q < g.p.length; q += 3) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v); pp.push(v.x, v.y, v.z); }
        earParts.push({ p: pp, i: g.i.slice() });
      }
      const ears = merge(...earParts);
      let k = 0;
      for (let x = SHEAVES.x0; x <= SHEAVES.x1; x += SHEAVES.step) {
        for (let z = SHEAVES.z0; z <= SHEAVES.z1; z += SHEAVES.step) {
          k++;
          if (hash(k, 60) < 0.12) continue;
          const px = x + (hash(k, 61) - 0.5) * 3, pz = z + (hash(k, 62) - 0.5) * 3;
          if (!inField(px, pz, 4) || near(px, pz, 1.4)) continue;
          if (Math.abs(px - pathX(pz)) < PATH.half + 1) continue;
          const s = (0.85 + hash(k, 64) * 0.3) * 1.5, yaw = hash(k, 65) * 6.3, y = height(px, pz);
          const m = hash(k, 63) < 0.25 ? at(0, 0.32 * s, -0.55 * s, 0, s, s, s, Math.PI / 2).multiply(at(px, y, pz, yaw)) : at(px, y, pz, yaw, s);
          shop.put(p.hay, body, m);
          shop.put(p.twine, band, m);
          shop.put(p.ear, ears, m);
        }
      }
    }

    // ---- the back yard: pumpkins with leaves on the lime patch; cabbages in rows on the front-right patch
    PUMPKINS.forEach(([bx, bz], b) => {
      const n = 2 + (b % 2);
      for (let j = 0; j < n; j++) {
        const x = bx + (hash(b * 5 + j, 86) - 0.5) * 3.5, z = bz - 1 + (hash(b * 5 + j, 87) - 0.5) * 2;
        if (near(x, z, 0.8) || !inField(x, z, 2)) continue;
        const d = 0.8 + hash(b * 5 + j, 85) * 0.4, y = height(x, z);
        shop.put(p.pumpkin, turn(new Profile([[0, 0.15], [0.08, 0.42], [0.3, 0.52], [0.55, 0.42], [0.68, 0.12], [0.7, 0]]), 14, 2), at(x, y, z, j, d));
        shop.put(p.walnut, turn(new Profile([[0, 0.05], [0.25, 0.04]]), 5, 1), at(x, y + d * 0.66, z));
        shop.put(p.leafDark, ballGeo(1, 8), at(x + 0.5, y + 0.1, z + 0.4, j, 0.5, 0.12, 0.4));
      }
    });
    for (let x = 12; x <= 38; x += 2.4) {
      for (let z = -34; z >= -46; z -= 2.2) {
        const px = x + (hash(x, z) - 0.5) * 0.4, pz = z;
        if (!inField(px, pz, 2.5) || near(px, pz, 1)) continue;
        const s = 0.42 + hash(px, 71) * 0.12;
        shop.put(p.cabbage, ballGeo(1, 10), at(px, height(px, pz) + s * 0.55, pz, hash(px, 72) * 6, s, s * 0.8, s));
      }
    }

    // ---- the farmhouse: a toy block cottage, cream walls on a pebble sill, walnut battens, a terracotta gable roof, lit windows, a chimney
    {
      const { x: cx, z: cz, w: W, d: D, wall: H } = COTTAGE;
      const y = height(cx, cz);
      block(shop, p.pebbles[1], cx, y, cz, W + 0.4, 0.5, D + 0.4);
      block(shop, p.cream, cx, y + 0.5, cz, W, H, D);
      for (let i = 0; i <= 10; i += 2) shop.put(p.walnut, box(0.16, H, 0.12), at(cx - W / 2 + (i * W) / 10, y + 0.5, cz - D / 2 - 0.05));
      shop.put(p.walnut, box(W + 0.3, 0.26, D + 0.3), at(cx, y + 0.5 + H - 0.2, cz));
      shop.put(p.oak, box(1.3, 2.2, 0.2), at(cx, y + 0.5, cz - D / 2 - 0.1));
      shop.put(p.brass, ballGeo(0.1, 6), at(cx + 0.4, y + 1.6, cz - D / 2 - 0.24));
      for (const s of [-1, 1]) {
        shop.put(p.lit, box(1.1, 1, 0.2), at(cx + s * 2.5, y + 1.9, cz - D / 2 - 0.1));
        shop.put(p.walnut, box(1.4, 0.14, 0.3), at(cx + s * 2.5, y + 1.82, cz - D / 2 - 0.15));
        shop.put(p.lit, box(0.2, 1, 1.1), at(cx + s * (W / 2 + 0.1), y + 1.9, cz));
      }
      // the gable: a board cut to the roof's triangle, front and back, under two roof boards
      const top = y + 0.5 + H, rise = COTTAGE.roof;
      shop.put(p.cream, cutout([[-W / 2, 0], [W / 2, 0], [0, rise]], D), at(cx, top, cz));
      shop.put(p.lit, box(0.9, 0.9, 0.2), at(cx, top + 1.1, cz - D / 2 - 0.05));
      const theta = Math.atan2(rise, W / 2), slope = Math.hypot(rise, W / 2) + COTTAGE.eave;
      for (const s of [-1, 1]) {
        const mx = cx + s * (slope / 2) * Math.cos(theta), my = top + rise - (slope / 2) * Math.sin(theta);
        shop.put(p.terracotta, box(slope, 0.35, D + 1.4), Matrix.Translation(0, 0.02, 0).multiply(at(mx, my, cz, 0, 1, 1, 1, 0, -s * theta)));
      }
      shop.put(p.brass, turn(new Profile([[-(D / 2 + 0.7), 0.22], [D / 2 + 0.7, 0.22]]), 8, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(cx, top + rise + 0.3, cz)));
      block(shop, p.terracotta, cx + 2.2, top + 1.2, cz + 1.2, 1, 3.6, 1);
      block(shop, p.walnut, cx + 2.2, top + 4.8, cz + 1.2, 1.25, 0.3, 1.25);
    }

    // ---- props on every collider: walls, fence and house are drawn above; reels, hedges, haystacks and turned trees for the rest
    const onWall = (o: Obstacle) => o.type === "box" && WALLS.some(([x0, z0, x1, z1]) =>
      x0 === x1 ? Math.abs(o.center.x - x0) < 0.3 && o.center.z >= Math.min(z0, z1) - 0.5 && o.center.z <= Math.max(z0, z1) + 0.5
        : Math.abs(o.center.z - z0) < 0.3 && o.center.x >= Math.min(x0, x1) - 0.5 && o.center.x <= Math.max(x0, x1) + 0.5);
    const kinds: TreeKind[] = ["lollipop", "pear", "lollipop", "poplar", "pear"];
    const leaves = [p.leafLight, p.leafDark, p.leafLight, p.leafOlive];
    let t = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      if (!inField(x, z, -0.5)) continue;
      const y = height(x, z);
      t++;
      if (o.type === "box") {
        if (onWall(o) || Math.abs(x - FENCE.x) < 0.3 || Math.hypot(x - COTTAGE.x, z - COTTAGE.z) < 1) continue;
        block(shop, [p.ochre, p.cream, p.sage][t % 3], x, y, z, o.halfX * 2, 1.4 + hash(t, 221), o.halfZ * 2);
        continue;
      }
      const r = o.radius;
      if (BUSH_HEAPS.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 0.5)) {
        // a topiary hedge: a big round clipped bush on a low maple tub
        shop.put(p.maple, turn(new Profile([[0, r * 0.75], [0.7, r * 0.82], [0.8, r * 0.7], [0.9, 0]]), 18, 1), at(x, y, z));
        shop.put(t % 2 ? p.leafDark : p.leafLight, turn(new Profile([[0, r * 0.3], [0.6, r * 0.92], [2, r * 1.02], [3.4, r * 0.85], [4.6, 0]]), 20, 3), at(x, y + 0.7, z, hash(t, 5)));
        continue;
      }
      if (r >= 2.8) {
        // a cotton reel: maple flanges round a core wound with thread, the loose end trailing down
        const h = 4.2 + hash(t, 6) * 1.2, thread = p.reelThreads[t % p.reelThreads.length];
        shop.put(p.maple, turn(new Profile([[0, r], [0.55, r], [0.65, r * 0.92]]), 24, 1), at(x, y, z));
        shop.put(thread, turn(new Profile([[0.6, r * 0.84], [h - 0.6, r * 0.84]]), 24, 1), at(x, y, z));
        shop.put(p.maple, turn(new Profile([[h - 0.65, r * 0.92], [h - 0.55, r], [h, r], [h + 0.01, r * 0.28]]), 24, 1), at(x, y, z));
        shop.put(p.walnut, turn(new Profile([[h, r * 0.28], [h + 0.02, 0]]), 16, 1), at(x, y, z));
        const a = hash(t, 7) * 6.3, ux = Math.cos(a), uz = Math.sin(a);
        shop.put(thread, tube([new Vector3(x + ux * r * 0.86, y + h * 0.7, z + uz * r * 0.86), new Vector3(x + ux * (r + 0.4), y + h * 0.35, z + uz * (r + 0.4)), new Vector3(x + ux * (r + 1.4), y + 0.06, z + uz * (r + 1.2))], () => 0.07, 5, 4));
        continue;
      }
      if (r >= 1.6) {
        // a beehive haystack with a twine band
        shop.put(p.hay, turn(new Profile([[0, r * 1.02], [r * 0.6, r], [r * 1.2, r * 0.8], [r * 1.6, r * 0.42], [r * 1.75, 0]]), 18, 3), at(x, y, z, hash(t, 8)));
        shop.put(p.twine, turn(new Profile([[r * 0.55, r * 1.01], [r * 0.7, r * 0.99]]), 18, 1), at(x, y, z));
        continue;
      }
      if (YARD_PINES.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.5)) {
        turnedTree(shop, p, "pine", x, y, z, 11 + hash(t, 9), p.leafDark, t);
        continue;
      }
      const kind = kinds[t % kinds.length], h = 6.5 + hash(t, 91) * 3;
      turnedTree(shop, p, kind, x, y, z, h, leaves[t % leaves.length], t);
      // golden apples on the round crowns
      if (kind !== "poplar") {
        const crownY = y + h * 0.04 + h * 0.32 + (h - h * 0.36) * 0.5, cr = h * 0.28 * 0.9;
        for (let j = 0; j < 5; j++) {
          const a = hash(t * 7 + j, 92) * 6.3, e = (hash(t * 7 + j, 93) - 0.5) * 1.2;
          shop.put(p.ochre, ballGeo(0.28, 8), at(x + Math.cos(a) * cr * 0.92, crownY + e, z + Math.sin(a) * cr * 0.92));
        }
      }
    }

    // ---- the hoop: an inner and an outer maple ring round the rim, a brass screw clamp at the back, the spare cloth spilling onto the bench
    shop.put(p.maple, hoopBand(-0.35, 0.9, g0 + 0.55, BENCH_Y));
    shop.put(p.maple, hoopBand(0.9, 2.3, g0 + 0.85, BENCH_Y));
    {
      const rows: Vector3[][] = [];
      const seg = 220;
      for (const [o, yy, wave] of [[2.25, BENCH_Y + 0.9, 0], [3.4, BENCH_Y + 0.6, 0.25], [5.2, BENCH_Y + 0.25, 0.6], [7, BENCH_Y + 0.06, 1.4]] as const) {
        rows.push(Array.from({ length: seg }, (_, j) => {
          const deg = (j / seg) * 360;
          const fold = Math.sin(deg * DEG * 23) * 0.5 + Math.sin(deg * DEG * 9 + 1) * 0.5;
          return side(deg, yy + (wave > 0 ? Math.max(0, fold) * 0.18 * wave : 0), o + fold * wave);
        }));
      }
      shop.put(p.sand, facing(grid(rows, true), () => [0, 1, 0]));
    }
    {
      const deg = 84, out = side(deg, 0, 2.3), r = Math.hypot(out.x, out.z), ux = out.x / r, uz = out.z / r, tx = -uz, tz = ux;
      for (const s of [-1, 1]) {
        const c = side(deg, 0, 3.1).add(new Vector3(tx * s * 0.9, 0, tz * s * 0.9));
        block(shop, p.maple, c.x, BENCH_Y + 0.6, c.z, 1.6, g0 - BENCH_Y + 0.2, 1.2, Math.atan2(ux, uz));
      }
      const c = side(deg, g0 - 0.8, 3.1);
      const screw = new Profile([[-2.2, 0.32], [2.2, 0.32]]);
      const yawT = Math.atan2(tx, tz);
      shop.put(p.brass, turn(screw, 12, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.RotationY(yawT)).multiply(Matrix.Translation(c.x, c.y, c.z)));
      const nut = c.add(new Vector3(tx * 2.4, 0, tz * 2.4));
      shop.put(p.brass, turn(new Profile([[-0.5, 0.75], [-0.3, 0.85], [0.3, 0.85], [0.5, 0.75]]), 10, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.RotationY(yawT)).multiply(Matrix.Translation(nut.x, nut.y, nut.z)));
    }

    // ---- on the bench: a giant threaded needle in front, its thread looping up over the hoop into the cloth; a thimble; two more reels
    {
      const from = new Vector3(-34, BENCH_Y + 0.62, -63), to = new Vector3(18, BENCH_Y + 0.62, -59.5);
      const dir = to.subtract(from), len = dir.length();
      const m = along(from, dir);
      shop.put(p.steel, turn(new Profile([[0, 0], [3.2, 0.5], [len - 3, 0.62], [len - 0.4, 0.5], [len, 0]]), 14, 2), m);
      const eye = from.add(dir.scale((len - 2.2) / len));
      shop.put(p.ink, ballGeo(1, 10), Matrix.Scaling(0.18, 0.1, 1.1).multiply(Matrix.RotationY(Math.atan2(dir.x, dir.z))).multiply(Matrix.Translation(eye.x, eye.y + 0.55, eye.z)));
      const enter = side(256, g0 + 0.85, 1.6);
      const path = [eye.add(new Vector3(0, 0.6, 0)), eye.add(new Vector3(3, 1.6, 2)), new Vector3(enter.x * 0.6 + eye.x * 0.4 + 2, BENCH_Y + 4.5, (enter.z + eye.z) / 2), enter.add(new Vector3(0, 0.5, 0)), side(256, g0 + 0.05, -1.2)];
      shop.put(p.threadGold, tube(path, () => 0.14, 6, 6));
      const tail = [eye.add(new Vector3(0, 0.6, 0)), eye.add(new Vector3(-2, 0.3, -1.5)), eye.add(new Vector3(-6, -0.5, -0.8)), eye.add(new Vector3(-9, -0.55, -2.4))];
      shop.put(p.threadGold, tube(tail, () => 0.14, 6, 6));
      // a few gold stitches running in from where it went through the cloth, out on the rim
      for (let j = 0; j < 3; j++) {
        const d = 258 + j * 2.6, a = side(d, 0, -1.6), b = side(d + 1, 0, -1.6);
        shop.put(p.threadGold, box(0.22, 0.09, 1.2), at(a.x, g0 + 0.06, a.z, Math.atan2(b.x - a.x, b.z - a.z)));
      }
      // the thimble
      shop.put(p.brass, turn(new Profile([[0, 2.2], [3.2, 2.0], [3.9, 1.5], [4.2, 0]]), 20, 3), at(32, BENCH_Y, -61));
      for (let j = 0; j < 6; j++) shop.put(p.ink, turn(new Profile([[0.6 + j * 0.5, 2.18 - j * 0.04], [0.68 + j * 0.5, 2.18 - j * 0.04]]), 20, 1), at(32, BENCH_Y, -61));
      // two reels standing on the bench
      for (const [rx, rz, rr, rh, tp] of [[-66, -36, 4, 7.5, 1], [66, -30, 3.4, 6.2, 0]] as const) {
        shop.put(p.maple, turn(new Profile([[0, rr], [0.7, rr], [0.85, rr * 0.9]]), 24, 1), at(rx, BENCH_Y, rz));
        shop.put(p.reelThreads[tp], turn(new Profile([[0.8, rr * 0.82], [rh - 0.8, rr * 0.82]]), 24, 1), at(rx, BENCH_Y, rz));
        shop.put(p.maple, turn(new Profile([[rh - 0.85, rr * 0.9], [rh - 0.7, rr], [rh, rr], [rh + 0.01, rr * 0.25]]), 24, 1), at(rx, BENCH_Y, rz));
        shop.put(p.walnut, turn(new Profile([[rh, rr * 0.25], [rh + 0.02, 0]]), 16, 1), at(rx, BENCH_Y, rz));
      }
    }

    shop.finish();
    return undo;
  },
};
export default design;
