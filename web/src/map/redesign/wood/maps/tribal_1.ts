// Tribal 1, Turned wood: "the field on the tom-tom". The whole round field is the head of a giant toy hand drum standing on the workbench:
// straw felt stretched over a painted shell with zigzag bands, cord lacing down its sides between two walnut hoops, and two felt-headed
// beaters as long as the field leaning on it. On the drumhead, a ring of turned birches in amber and gold, banks of cut felt leaves along
// the front and back, cairns of smooth slate pebbles where the cliffs stand, and in the right-hand corner a campfire with a dream-catcher
// post and a wooden pull-along dog sitting by it. A painted autumn sky behind.
// Layout (kept): the rim (ellipse 54 x 48), the cliff runs, the ridge benches, the fire and every collider come from map/tabs/tribal_1.ts and
// the layout; every tree is drawn on a tree collider of the layout.
import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, cap, cutout, hash, housePaints, paintBackdrop, rgb, room, turn, workbench,
  type Geo, type HousePaints, type Paint, type Pt,
} from "../set";

// ---- the old builder's numbers -----------------------------------------------------------------------------------
const ISLAND = { a: 54, b: 48 };
const CLIFF_RUNS: Array<[number, number]> = [[55, 125], [140, 195], [-75, -25]];
const CLIFF_STEP = 7;
const RIDGES: Array<[number, number]> = [[35, 145], [-165, -15]];
const RIDGE = { h: 3.6, depth: 13, taper: 12 };
const FIRE = { x: 38, z: 12 };
const DOG = { x: FIRE.x - 1.5, z: FIRE.z - 3.5 };
const POST = { x: FIRE.x + 2.4, z: FIRE.z + 3.2 };

function seeded(i: number, seed: number): number {
  const raw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}

/** The rim point at an angle (degrees from +x toward +z) */
function rim(deg: number): [number, number] {
  const t = deg * DEG, c = Math.cos(t), s = Math.sin(t);
  const r = ((c / ISLAND.a) ** 2 + (s / ISLAND.b) ** 2) ** -0.5;
  return [c * r, s * r];
}
const rimR = (deg: number) => Math.hypot(...rim(deg));
const degOf = (x: number, z: number) => (Math.atan2(z, x) * 180) / Math.PI;

function cliffHeight(deg: number, k: number): number {
  return 8 + 3 * Math.sin(deg * 0.11) + 1.5 * Math.sin(deg * 0.37 + 1) + (seeded(k, 1) - 0.5) * 3;
}

function ridgeAt(deg: number): number {
  for (const [from, to] of RIDGES) {
    if (deg < from || deg > to) continue;
    const e = Math.min(deg - from, to - deg) / RIDGE.taper;
    return e >= 1 ? 1 : e * e * (3 - 2 * e);
  }
  return 0;
}

function ridgeInner(deg: number, f: number): number {
  return rimR(deg) - RIDGE.depth * Math.max(f, 0.15) + Math.sin(deg * 0.31) * 1.5 * f;
}

/** The leaf bank's top height at (x, z): 0 off a bank */
function bankY(x: number, z: number): number {
  const deg = degOf(x, z), f = ridgeAt(deg);
  if (f <= 0) return 0;
  const r = Math.hypot(x, z), ri = ridgeInner(deg, f);
  if (r >= ri) return RIDGE.h * f;
  const foot = ri - 1.8 * f;
  return r > foot ? (RIDGE.h * f * (r - foot)) / (ri - foot) : 0;
}

const BENCH_Y = -22;

// ---- shapes of my own ------------------------------------------------------------------------------------------

/** Places a part built up +y so its +y runs along `dir` from `from` */
function along(from: Vector3, dir: Vector3): Matrix {
  const d = dir.normalizeToNew();
  const side = Math.abs(d.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = Vector3.Cross(side, d).normalize(), w = Vector3.Cross(u, d).normalize();
  return Matrix.FromValues(u.x, u.y, u.z, 0, d.x, d.y, d.z, 0, w.x, w.y, w.z, 0, from.x, from.y, from.z, 1);
}

/** A point on the drum's side: the rim at `deg`, pushed `off` m out, at height y */
function side(deg: number, y: number, off: number): Vector3 {
  const [x, z] = rim(deg), r = Math.hypot(x, z);
  return new Vector3((x / r) * (r + off), y, (z / r) * (r + off));
}

/** A band round the drum's side from y0 down to y1, cut into `n` up and down triangles coloured a and b (a zigzag; a = b for plain) */
function zigzag(y0: number, y1: number, off: number, n: number, a: Color3, b: Color3): Geo {
  const g: Geo = { p: [], i: [], c: [] };
  const tri = (v: Vector3[], c: Color3) => {
    const base = g.p.length / 3;
    const t = facing({ p: v.flatMap((q) => [q.x, q.y, q.z]), i: [0, 1, 2] }, (x, _y, z) => [x, 0, z]);
    g.p.push(...t.p);
    g.i.push(...t.i.map((q) => q + base));
    for (let k = 0; k < 3; k++) g.c!.push(c.r, c.g, c.b, 1);
  };
  for (let j = 0; j < n; j++) {
    const d0 = (j / n) * 360, d1 = ((j + 1) / n) * 360, dm = ((j + 0.5) / n) * 360, dn = ((j + 1.5) / n) * 360;
    tri([side(d0, y1, off), side(d1, y1, off), side(dm, y0, off)], a);
    tri([side(dm, y0, off), side(dn, y0, off), side(d1, y1, off)], b);
  }
  return g;
}

/** A plain hoop round the drum: a closed band from y0 down to y1, `off` out, with a rounded lip on top */
function hoop(y0: number, y1: number, off: number, seg = 144): Geo {
  const rows = [
    Array.from({ length: seg }, (_, j) => side((j / seg) * 360, y0, off - 0.9)),
    Array.from({ length: seg }, (_, j) => side((j / seg) * 360, y0 + 0.2, off - 0.3)),
    Array.from({ length: seg }, (_, j) => side((j / seg) * 360, y0, off)),
    Array.from({ length: seg }, (_, j) => side((j / seg) * 360, y1, off)),
  ];
  return facing(grid(rows, true), (x, y, z) => [x, y > y0 - 0.05 ? 1.5 : 0, z]);
}

/** A cut felt maple leaf, about 1 m across, flat on y = 0 */
function leafOutline(seed: number): Pt[] {
  const pts: Pt[] = [];
  const lobes = 5, n = 30, tw = hash(seed, 7) * 0.5;
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2;
    // five pointed lobes, the gap at the stem deeper
    const lobe = Math.abs(Math.cos((a * lobes) / 2));
    const stem = Math.abs(Math.sin((a - Math.PI * 1.5) / 2));
    const r = 0.5 * (0.45 + 0.55 * lobe ** 0.6) * (0.55 + 0.45 * stem);
    pts.push([Math.cos(a + tw) * r, Math.sin(a + tw) * r]);
  }
  return pts;
}

// ---- the set ---------------------------------------------------------------------------------------------------

interface Paints extends HousePaints {
  straw: Paint; amberFelt: Paint; shell: Paint; cord: Paint; slate: Paint; slateLight: Paint; mossCap: Paint;
  birch: Paint; amber: Paint; gold: Paint; russet: Paint; leafGold: Paint; leafAmber: Paint; leafRusset: Paint;
  flame: Paint; flameCore: Paint; feather: Paint; malletFelt: Paint; ink: Paint;
}

function autumnPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const ridge = shop.paint("leafBank", rgb(0.86, 0.56, 0.24), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 });
  ridge.mat.backFaceCulling = false;
  return {
    ...h,
    straw: shop.paint("strawFelt", rgb(0.93, 0.78, 0.5), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.08 }),
    amberFelt: ridge,
    shell: shop.paint("drumShell", rgb(1, 1, 1), { rough: 0.4, texture: h.grain, tile: 5, glow: 0.06 }),
    cord: shop.paint("cord", rgb(0.95, 0.9, 0.76), { rough: 0.6, glow: 0.1 }),
    slate: shop.paint("slate", rgb(0.5, 0.5, 0.58), { rough: 0.3, glow: 0.06 }),
    slateLight: shop.paint("slateLight", rgb(0.7, 0.68, 0.72), { rough: 0.3, glow: 0.06 }),
    mossCap: shop.paint("mossCap", rgb(0.48, 0.66, 0.26), { rough: 1, texture: h.felt, tile: 3, glow: 0.08 }),
    birch: shop.paint("birchBark", rgb(0.96, 0.93, 0.86), { rough: 0.4, grain: 0.12, glow: 0.1 }),
    amber: shop.paint("crownAmber", rgb(0.95, 0.55, 0.12), { rough: 0.22, glow: 0.1 }),
    gold: shop.paint("crownGold", rgb(0.96, 0.78, 0.16), { rough: 0.22, glow: 0.1 }),
    russet: shop.paint("crownRusset", rgb(0.78, 0.36, 0.14), { rough: 0.22, glow: 0.08 }),
    leafGold: shop.paint("leafGold", rgb(0.95, 0.76, 0.22), { rough: 1, texture: h.felt, tile: 2, glow: 0.1 }),
    leafAmber: shop.paint("leafAmber", rgb(0.93, 0.5, 0.14), { rough: 1, texture: h.felt, tile: 2, glow: 0.1 }),
    leafRusset: shop.paint("leafRusset", rgb(0.7, 0.32, 0.14), { rough: 1, texture: h.felt, tile: 2, glow: 0.1 }),
    flame: shop.paint("flame", rgb(1, 0.5, 0.1), { rough: 0.3, glow: 1.3 }),
    flameCore: shop.paint("flameCore", rgb(1, 0.88, 0.35), { rough: 0.3, glow: 1.5 }),
    feather: shop.paint("feather", rgb(0.97, 0.95, 0.9), { rough: 0.6, glow: 0.15 }),
    malletFelt: shop.paint("malletFelt", rgb(0.94, 0.88, 0.72), { rough: 1, texture: h.felt, tile: 1.5, glow: 0.1 }),
    ink: shop.paint("ink", rgb(0.1, 0.07, 0.05), { rough: 0.3, glow: 0 }),
  };
}

const LOLLIPOP: Pt[] = [[0, 0], [0.12, 0.62], [0.5, 1], [0.88, 0.62], [1, 0]];
const PEAR: Pt[] = [[0, 0], [0.12, 0.7], [0.4, 0.95], [0.7, 0.62], [0.9, 0.36], [1, 0]];
const EGG: Pt[] = [[0, 0], [0.1, 0.55], [0.35, 0.9], [0.65, 0.85], [0.9, 0.45], [1, 0]];

/** A turned birch: a maple foot, a white dowel trunk ringed with walnut marks, a glossy autumn crown on a brass band */
function birch(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, seed: number): void {
  const crowns = [p.amber, p.gold, p.russet, p.amber, p.russet, p.gold];
  const shapes = [LOLLIPOP, PEAR, EGG];
  const trunkH = h * 0.45, crownH = h * 0.52, crownR = h * 0.22 * (0.9 + hash(seed, 3) * 0.25);
  const yaw = hash(seed, 5) * Math.PI * 2, lean = (hash(seed, 4) - 0.5) * 0.08;
  shop.put(p.maple, turn(new Profile([[0, h * 0.1], [h * 0.025, h * 0.105], [h * 0.04, h * 0.08], [h * 0.05, 0]]), 16, 2), at(x, y, z, yaw));
  const r = h * 0.032;
  shop.put(p.birch, turn(new Profile([[0, r * 1.15], [trunkH * 0.5, r], [trunkH + h * 0.05, r * 0.9]]), 10, 1), at(x, y + h * 0.03, z, yaw, 1, 1, 1, lean));
  for (let k = 0; k < 4; k++) {
    const by = h * 0.03 + trunkH * (0.18 + k * 0.2 + hash(seed * 5 + k, 6) * 0.08);
    const band = new Profile([[-h * 0.006, r * 1.12], [h * 0.006, r * 1.12]]);
    shop.put(p.walnut, turn(band, 10, 1), at(x - Math.sin(lean) * by, y + by, z, yaw, 1, 1, 1, lean));
  }
  const top = y + h * 0.03 + trunkH, cx = x - Math.sin(lean) * trunkH;
  const crown = new Profile(shapes[seed % shapes.length].map(([t, rr]) => [t * crownH, rr * crownR] as Pt));
  shop.put(crowns[Math.floor(hash(seed, 8) * crowns.length)], turn(crown, 18, 3), at(cx, top, z, yaw, 1, 1, 1, lean));
  shop.put(p.brass, turn(new Profile([[-h * 0.012, h * 0.045], [h * 0.012, h * 0.045]]), 12, 1), at(cx, top, z, yaw, 1, 1, 1, lean));
}

/** A dark evergreen among the birches: a stacked-cone turned pine on a maple foot */
function pine(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, seed: number): void {
  shop.put(p.maple, turn(new Profile([[0, h * 0.09], [h * 0.025, h * 0.095], [h * 0.04, h * 0.07], [h * 0.05, 0]]), 16, 2), at(x, y, z));
  shop.put(p.walnut, turn(new Profile([[0, h * 0.03], [h * 0.2, h * 0.026]]), 10, 1), at(x, y + h * 0.03, z));
  const r = h * 0.27, ch = h * 0.8;
  const tiers: Pt[] = [[0, r * 0.1], [0.02, r], [0.3, r * 0.14], [0.31, r * 0.8], [0.58, r * 0.12], [0.59, r * 0.6], [0.84, r * 0.1], [0.86, r * 0.36], [1, 0]];
  shop.put(p.leafDark, turn(new Profile(tiers.map(([t, rr]) => [t * ch, rr] as Pt)), 16, 2), at(x, y + h * 0.18, z, hash(seed, 9) * 6));
}

/** A cairn: smooth slate pebbles stacked to height h, the bottom one w across, standing at (x, y, z) facing `face` */
function cairn(shop: SetShop, p: Paints, x: number, y: number, z: number, w: number, d: number, h: number, face: number, seed: number): void {
  const n = h > 7 ? 4 : h > 3.5 ? 3 : 2;
  let yy = y - 0.3;
  const share = [0.36, 0.28, 0.21, 0.15].slice(0, n);
  const sum = share.reduce((s, v) => s + v, 0);
  for (let k = 0; k < n; k++) {
    const sh = (share[k] / sum) * h, s = 1 - k * 0.16;
    const ox = (hash(seed * 7 + k, 11) - 0.5) * w * 0.12, oz = (hash(seed * 7 + k, 12) - 0.5) * d * 0.12;
    const paint = hash(seed * 3 + k, 13) > 0.7 ? p.slateLight : p.slate;
    shop.put(paint, ballGeo(1, 12), at(x + ox, yy + sh * 0.5, z + oz, face + (hash(seed * 7 + k, 14) - 0.5) * 0.5, (w / 2) * s, sh * 0.62, (d / 2) * s, 0, (hash(seed * 7 + k, 15) - 0.5) * 0.16));
    yy += sh * 0.92;
  }
  if (hash(seed, 16) > 0.55) shop.put(p.mossCap, ballGeo(1, 10), at(x, yy + 0.05, z, face, w * 0.22, 0.25, d * 0.22));
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "t1wood");
    const p = autumnPaints(shop);
    const undo = room(shop, WORKSHOP_DAY);

    // ---- the room: a painted autumn sky with rolling amber hills, the bench
    const painting = paintBackdrop(scene, "t1wood_backdropTex", {
      skyTop: "#4aa8ea", skyLow: "#def1ff", cloud: "#ffffff", clouds: 7,
      hills: ["#f0c25a", "#e39a3a", "#c4722e"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { radius: 104, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 40 });
    workbench(shop, p, BENCH_Y);

    // ---- the drumhead: straw felt over the whole round field, standing on the layout's own ground height
    {
      const seg = 160, rings = 14;
      const rows: Vector3[][] = [];
      for (let k = 0; k <= rings; k++) {
        const t = k === 0 ? 0.001 : k / rings;
        rows.push(Array.from({ length: seg }, (_, j) => {
          const [x, z] = rim((j / seg) * 360);
          return new Vector3(x * t, height(x * t, z * t), z * t);
        }));
      }
      shop.put(p.straw, facing(grid(rows, true), () => [0, 1, 0]), undefined, { pick: true });
      p.straw.mat.roughness = 0.9;
    }
    // ---- the drumhead's painting: a sun in a ring of teeth, brushed on in a deeper straw so the fight over it still reads; every
    // vertex sits on the layout's own height
    {
      const paintD = shop.paint("drumPaint", rgb(0.86, 0.64, 0.38), { rough: 1, texture: p.felt, tile: 3, glow: 0.08 });
      paintD.mat.roughness = 0.9;
      const lift = (g: Geo): Geo => { for (let q = 0; q < g.p.length; q += 3) g.p[q + 1] = height(g.p[q], g.p[q + 2]) + 0.035; return g; };
      const pt = (deg: number, t: number): [number, number] => { const [x, z] = rim(deg); return [x * t, z * t]; };
      const ringGeo = (t0: number, t1: number, n = 120): Geo => {
        const g: Geo = { p: [], i: [] };
        for (let j = 0; j <= n; j++) { const d = (j / n) * 360, [ax, az] = pt(d, t0), [bx, bz] = pt(d, t1); g.p.push(ax, 0, az, bx, 0, bz); }
        for (let j = 0; j < n; j++) { const b = j * 2; g.i.push(b, b + 1, b + 3, b, b + 3, b + 2); }
        return facing(g, () => [0, 1, 0]);
      };
      // two thin rings with a band of teeth between them, as on the shell
      shop.put(paintD, lift(ringGeo(0.52, 0.535)));
      shop.put(paintD, lift(ringGeo(0.62, 0.635)));
      const teeth: Geo = { p: [], i: [] };
      const TEETH = 44;
      for (let j = 0; j < TEETH; j++) {
        const d0 = (j / TEETH) * 360, d1 = ((j + 1) / TEETH) * 360, dm = (d0 + d1) / 2;
        const tri = [pt(d0, 0.535), pt(dm, 0.62), pt(d1, 0.535)];
        const b = teeth.p.length / 3;
        for (const [x, z] of tri) teeth.p.push(x, 0, z);
        teeth.i.push(b, b + 1, b + 2);
      }
      shop.put(paintD, lift(facing(teeth, () => [0, 1, 0])));
      // the sun in the middle: a disc and short rays
      shop.put(paintD, lift(ringGeo(0, 0.07, 48)));
      const rays: Geo = { p: [], i: [] };
      for (let j = 0; j < 12; j++) {
        const d = (j / 12) * 360, w = 4;
        const tri = [pt(d - w, 0.09), pt(d, 0.16), pt(d + w, 0.09)];
        const b = rays.p.length / 3;
        for (const [x, z] of tri) rays.p.push(x, 0, z);
        rays.i.push(b, b + 1, b + 2);
      }
      shop.put(paintD, lift(facing(rays, () => [0, 1, 0])));
    }

    // ---- the drum's shell: a counterhoop, zigzag bands, cord lacing between two walnut hoops
    const terra = rgb(0.84, 0.44, 0.24), cream = rgb(0.98, 0.92, 0.78), teal = rgb(0.2, 0.62, 0.58), ochreC = rgb(0.95, 0.68, 0.26);
    shop.put(p.walnut, hoop(0.55, -2.4, 1.2));
    shop.put(p.shell, zigzag(-2.4, -5.2, 0.4, 72, terra, cream));
    shop.put(p.shell, zigzag(-5.2, -6.2, 0.4, 72, ochreC, ochreC));
    shop.put(p.shell, zigzag(-6.2, -16.4, 0.4, 72, cream, cream));
    shop.put(p.shell, zigzag(-16.4, -17.4, 0.4, 72, ochreC, ochreC));
    shop.put(p.shell, zigzag(-17.4, -19.6, 0.4, 72, teal, cream));
    shop.put(p.walnut, hoop(-19.4, BENCH_Y, 1.2));
    // the lacing: a V of cords from the top hoop to the bottom one, a brass knot at each end, a walnut tab where each pair crosses
    const LACES = 40;
    for (let j = 0; j < LACES; j++) {
      const dt = (j / LACES) * 360, db = ((j + 0.5) / LACES) * 360, dn = ((j + 1) / LACES) * 360;
      const t0 = side(dt, -2.2, 0.75), b0 = side(db, -19.3, 0.75), t1 = side(dn, -2.2, 0.75);
      shop.put(p.cord, tube([t0, b0], () => 0.2, 6));
      shop.put(p.cord, tube([b0, t1], () => 0.2, 6));
      shop.put(p.brass, ballGeo(0.42, 8), at(t0.x, t0.y, t0.z));
      shop.put(p.brass, ballGeo(0.42, 8), at(b0.x, b0.y, b0.z));
    }

    // ---- the leaf banks: amber felt mounds along the back and front rim, buried under cut felt leaves
    for (const [from, to] of RIDGES) {
      const paths: Vector3[][] = [[], [], [], []];
      for (let deg = from; deg <= to; deg += 2) {
        const [rx, rz] = rim(deg);
        const rr = Math.hypot(rx, rz), ux = rx / rr, uz = rz / rr;
        const f = ridgeAt(deg), h = RIDGE.h * f, ri = ridgeInner(deg, f);
        paths[0].push(new Vector3(ux * (ri - 1.8 * f), 0.03, uz * (ri - 1.8 * f)));
        paths[1].push(new Vector3(ux * ri, h + 0.03, uz * ri));
        paths[2].push(new Vector3(ux * (rr - 0.3), h + 0.03, uz * (rr - 0.3)));
        paths[3].push(new Vector3(ux * rr, -0.4, uz * rr));
      }
      shop.put(p.amberFelt, facing(grid(paths, false), () => [0, 1, 0]));
    }
    const leafPaints = [p.leafGold, p.leafAmber, p.leafRusset, p.leafAmber];
    for (let k = 0; k < 520; k++) {
      const [from, to] = RIDGES[k % 2];
      const deg = from + hash(k, 201) * (to - from), f = ridgeAt(deg);
      if (f < 0.2) continue;
      const rr = rimR(deg), ri = ridgeInner(deg, f);
      const r = ri - 1.4 * f + hash(k, 202) * (rr - 0.6 - ri + 1.4 * f);
      const [ux, uz] = rim(deg).map((v) => v / rr);
      const x = ux * r, z = uz * r, s = 1.1 + hash(k, 203) * 1.3;
      shop.put(leafPaints[k % leafPaints.length], cap(leafOutline(k), 0), at(x, bankY(x, z) + 0.06 + hash(k, 204) * 0.12, z, hash(k, 205) * 6.3, s, s, s, (hash(k, 206) - 0.5) * 0.3, (hash(k, 207) - 0.5) * 0.3));
    }
    // a few fallen leaves blown onto the drumhead, out by the rim, flat
    for (let k = 0; k < 70; k++) {
      const deg = hash(k, 211) * 360, rr = rimR(deg), r = rr * (0.8 + hash(k, 212) * 0.17);
      const [ux, uz] = rim(deg).map((v) => v / rr);
      const x = ux * r, z = uz * r;
      if ((x / 47) ** 2 + (z / 32) ** 2 < 1.05) continue;
      if (bankY(x, z) > 0) continue;
      const s = 0.9 + hash(k, 213) * 0.8;
      shop.put(leafPaints[(k + 1) % leafPaints.length], cap(leafOutline(k + 900), 0), at(x, height(x, z) + 0.04, z, hash(k, 214) * 6.3, s, s, s));
    }

    // ---- the cliffs: deep walls of slate-pebble cairns on the rim, a back rank and a lower front rank (the front run kept lower)
    let k = 0;
    for (const [from, to] of CLIFF_RUNS) {
      const front = from < 0;
      for (let deg = from; deg <= to; deg += 3) {
        k++;
        const [rx, rz] = rim(deg), rr = Math.hypot(rx, rz);
        const face = Math.PI / 2 - Math.atan2(rz, rx);
        const h = cliffHeight(deg, k) * (front ? 0.75 : 1.2);
        for (const [pull, tall, row] of [[1.6, 1, 0], [5, 0.55 + seeded(k, 2) * 0.2, 1]] as const) {
          const x = rx * (1 - pull / rr), z = rz * (1 - pull / rr);
          const w = 5.6 + seeded(k * 2 + row, 3) * 2.6;
          cairn(shop, p, x, bankY(x, z), z, w, w * 0.72, h * tall, face, k * 2 + row);
        }
      }
    }

    // ---- props on the colliders: the cliff and ridge colliders are covered by the cairns and banks; the fire, post and dog get theirs;
    // ---- every other one is a birch (or a pebble for a big one)
    const cliffCols: Array<[number, number]> = [];
    for (const [from, to] of CLIFF_RUNS) for (let deg = from; deg <= to; deg += CLIFF_STEP) {
      const [rx, rz] = rim(deg), pull = 1 - 3.5 / Math.hypot(rx, rz);
      cliffCols.push([rx * pull, rz * pull]);
    }
    const ridgeCols: Array<[number, number]> = [];
    for (const [from, to] of RIDGES) for (let deg = from; deg <= to; deg += 5) {
      const f = ridgeAt(deg);
      if (f < 0.5) continue;
      const rr = rimR(deg), ri = ridgeInner(deg, f) + 2, [rx, rz] = rim(deg);
      ridgeCols.push([(rx / rr) * ri, (rz / rr) * ri]);
    }
    const near = (o: Obstacle, list: Array<[number, number]>, d = 0.3) => list.some(([x, z]) => Math.hypot(o.center.x - x, o.center.z - z) < d);
    // the ridge face: a pebble at every ridge collider, half buried in the bank's face
    for (const [x, z] of ridgeCols) {
      const deg = degOf(x, z), f = ridgeAt(deg);
      const face = Math.PI / 2 - Math.atan2(z, x);
      cairn(shop, p, x * (1 - 0.6 / Math.hypot(x, z)), 0, z * (1 - 0.6 / Math.hypot(x, z)), 5.6, 3.6, RIDGE.h * f + 1 + hash(x, z) * 1.5, face, Math.round(deg * 10));
    }
    let t = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      if (near(o, cliffCols) || near(o, ridgeCols)) continue;
      if (Math.hypot(x - FIRE.x, z - FIRE.z) < 0.3 || Math.hypot(x - DOG.x, z - DOG.z) < 0.3 || Math.hypot(x - POST.x, z - POST.z) < 0.3) continue;
      if (Math.hypot(x, z) > rimR(degOf(x, z)) + 0.5) continue; // off the drum: nothing can reach it
      const y = Math.max(height(x, z), bankY(x, z));
      t++;
      if (o.type === "box") {
        block(shop, [p.ochre, p.cream, p.sage][t % 3], x, y, z, o.halfX * 2, 1.4 + hash(t, 221), o.halfZ * 2);
        continue;
      }
      if (o.radius > 1.6) cairn(shop, p, x, y, z, o.radius * 2.1, o.radius * 1.8, o.radius * 1.4, hash(t, 222) * 6, 500 + t);
      else if (hash(t, 224) < 0.14) pine(shop, p, x, y, z, 6.5 + hash(t, 223) * 2.5, t);
      else birch(shop, p, x, y, z, 5.8 + hash(t, 223) * 2.8, t);
    }

    // ---- the campfire: a ring of pebbles round crossed oak logs, a tall glowing flame
    {
      const { x, z } = FIRE;
      const y = height(x, z);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, s = 0.5 + hash(i, 231) * 0.2;
        shop.put(i % 3 ? p.slate : p.slateLight, ballGeo(1, 10), at(x + Math.cos(a) * 1.8, y + 0.2, z + Math.sin(a) * 1.8, a, s, s * 0.7, s));
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const foot = new Vector3(x + Math.cos(a) * 1.35, y + 0.05, z + Math.sin(a) * 1.35);
        shop.put(i % 2 ? p.oak : p.walnut, turn(new Profile([[0, 0.22], [2.2, 0.17]]), 8, 1), along(foot, new Vector3(-Math.cos(a), 1.2, -Math.sin(a))));
      }
      // the flame: a turned teardrop in orange with a yellow heart
      shop.put(p.flame, turn(new Profile([[0, 0.3], [0.5, 0.95], [1.2, 0.8], [2.2, 0.3], [2.8, 0]]), 14, 3), at(x, y + 0.2, z));
      shop.put(p.flameCore, turn(new Profile([[0, 0.25], [0.4, 0.62], [1, 0.48], [1.8, 0]]), 12, 3), at(x + 0.1, y + 0.3, z - 0.35));
    }

    // ---- the dream-catcher post: a turned maple pole, a brass hoop with a cord web facing the field, white feathers on cords
    {
      const { x, z } = POST;
      const y = height(x, z);
      shop.put(p.maple, turn(new Profile([[0, 0.42], [0.3, 0.38], [0.45, 0.24], [5.4, 0.18], [5.6, 0.26], [5.9, 0]]), 12, 2), at(x, y, z));
      const look = new Vector3(-x, 0, -z).normalize();
      const right = new Vector3(look.z, 0, -look.x);
      const c = new Vector3(x, y + 4.4, z).add(look.scale(0.35));
      const R = 1.05;
      const ringPts = Array.from({ length: 25 }, (_, j) => {
        const a = (j / 24) * Math.PI * 2;
        return c.add(right.scale(Math.cos(a) * R)).add(new Vector3(0, Math.sin(a) * R, 0));
      });
      shop.put(p.brass, tube(ringPts, () => 0.09, 8));
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * Math.PI;
        const d = right.scale(Math.cos(a) * R * 0.95).add(new Vector3(0, Math.sin(a) * R * 0.95, 0));
        shop.put(p.cord, tube([c.add(d), c.subtract(d)], () => 0.035, 4));
      }
      shop.put(p.terracotta, ballGeo(0.16, 8), at(c.x, c.y, c.z));
      const feather: Pt[] = [];
      for (let j = 0; j <= 8; j++) { const tt = j / 8; feather.push([Math.sin(tt * Math.PI) * 0.2, -tt * 1.1]); }
      for (let j = 8; j >= 0; j--) { const tt = j / 8; feather.push([-Math.sin(tt * Math.PI) * 0.2, -tt * 1.1]); }
      for (const off of [-0.7, 0, 0.7]) {
        const top = c.add(right.scale(off)).add(new Vector3(0, -Math.sqrt(R * R - off * off) * 0.98, 0));
        const drop = 0.5 + Math.abs(off) * 0.3;
        shop.put(p.cord, tube([top, top.add(new Vector3(0, -drop, 0))], () => 0.03, 4));
        const tip = top.add(new Vector3(0, -drop, 0));
        const yaw = Math.atan2(right.x, right.z) + Math.PI / 2;
        shop.put(p.feather, cutout(feather, 0.06), at(tip.x, tip.y, tip.z, yaw));
        shop.put(p.terracotta, cutout(feather.map(([a, b]): Pt => [a * 0.7, b * 0.28 - 0.82]), 0.08), at(tip.x, tip.y, tip.z, yaw));
      }
    }

    // ---- the dog: a wooden pull-along toy dog sitting by the fire on its wheeled board, looking at the flame
    {
      const { x, z } = DOG;
      const y = height(x, z);
      const yaw = Math.atan2(FIRE.x - x, FIRE.z - z);
      const P = (lx: number, ly: number, lz: number) => {
        const c = Math.cos(yaw), s = Math.sin(yaw);
        return new Vector3(x + lx * c + lz * s, y + ly, z - lx * s + lz * c);
      };
      // the board on four wheels
      block(shop, p.oak, x, y + 0.35, z, 1.7, 0.25, 2.1, yaw);
      for (const [wx, wz] of [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]]) {
        const w = P(wx, 0.32, wz);
        shop.put(p.terracotta, turn(new Profile([[-0.12, 0.32], [0.12, 0.32]]), 14, 1), Matrix.RotationZ(Math.PI / 2).multiply(Matrix.RotationY(yaw)).multiply(Matrix.Translation(w.x, w.y, w.z)));
      }
      // haunches, chest, head, snout, ears, tail
      const hip = P(0, 0.6, -0.4), chest = P(0, 1.2, 0.25), head = P(0, 2.15, 0.45), snout = P(0, 2.0, 1.0);
      shop.put(p.maple, ballGeo(1, 14), at(hip.x, hip.y + 0.2, hip.z, yaw, 0.75, 0.55, 0.8));
      shop.put(p.maple, turn(new Profile([[0, 0.55], [0.5, 0.5], [1.1, 0.38], [1.3, 0]]), 14, 2), at(chest.x, chest.y - 0.4, chest.z, yaw));
      shop.put(p.maple, ballGeo(0.5, 14), at(head.x, head.y, head.z));
      const fwd = P(0, 0, 1).subtract(P(0, 0, 0));
      shop.put(p.maple, turn(new Profile([[0, 0.26], [0.45, 0.22], [0.55, 0]]), 10, 2), along(snout.subtract(fwd.scale(0.2)), fwd));
      const nose = P(0, 2.0, 1.3);
      shop.put(p.ink, ballGeo(0.11, 8), at(nose.x, nose.y, nose.z));
      for (const ex of [-0.2, 0.2]) {
        const eye = P(ex, 2.3, 0.88);
        shop.put(p.ink, ballGeo(0.07, 8), at(eye.x, eye.y, eye.z));
        const ear = P(ex * 2.2, 2.35, 0.35);
        shop.put(p.walnut, ballGeo(1, 10), at(ear.x, ear.y - 0.25, ear.z, yaw, 0.12, 0.42, 0.24, 0, ex > 0 ? -0.35 : 0.35));
      }
      const tail = P(0, 0.9, -1.15);
      shop.put(p.walnut, ballGeo(1, 8), at(tail.x, tail.y, tail.z, yaw, 0.12, 0.12, 0.45, 0.6));
      // its pull cord, lying on the felt
      const c0 = P(0, 0.5, 1.05), c1 = P(0.6, 0.06, 2.3), c2 = P(-0.2, 0.06, 3.2);
      shop.put(p.cord, tube([c0, c1, c2], () => 0.05, 4, 4));
    }

    // ---- the beaters: two felt-headed drumsticks as long as the field, one leaning on the drum, one lying on the bench
    const beater = (foot: Vector3, dir: Vector3, len: number) => {
      const m = along(foot, dir);
      shop.put(p.maple, turn(new Profile([[0, 0.8], [0.3, 0.9], [1.5, 0.75], [len * 0.5, 0.62], [len, 0.5]]), 14, 2), m);
      shop.put(p.walnut, turn(new Profile([[2.2, 0.82], [2.9, 0.82]]), 14, 1), m);
      const head = foot.add(dir.normalizeToNew().scale(len + 2.3));
      shop.put(p.malletFelt, ballGeo(3, 18), at(head.x, head.y, head.z));
      shop.put(p.brass, turn(new Profile([[len - 0.1, 0.62], [len + 0.4, 0.66]]), 14, 1), m);
    };
    {
      for (const [deg, lean] of [[198, -14], [214, 14]]) {
        const top = side(deg, 0.4, 3.4), foot = side(deg + lean, BENCH_Y + 0.8, 22);
        beater(foot, top.subtract(foot), top.subtract(foot).length() - 1.8);
      }
    }

    shop.finish();
    return undo;
  },
};
export default design;
