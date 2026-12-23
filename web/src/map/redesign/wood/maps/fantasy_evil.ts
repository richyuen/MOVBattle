// Fantasy Evil, Turned wood: "the sorcerer's hollowed-out spellbooks". The broken plateau is a towering pile of giant leather-bound
// grimoires on the workbench in a dark room: its top is the open parchment pages of the topmost books, inked with runes, the chasms are
// secret compartments cut down through the pages of the pile (hollowed-out books), lit green from inside by a seeping potion, and every cliff
// shows the stacked books' cover boards, cream page blocks and gilt edges. The stairs are stacked books, the shrine is a ritual ring of
// grimoires standing on end round a summoning disc with black candles between them, a green crystal ball sits on its claw stand behind it,
// and at the back a pewter demon idol is chained to two book piles. Green ooze drips down the pile's sides into puddles on the bench; a
// toppled potion flask lies beside it, a giant skull at the back corner. A painted night library behind.
// Layout (kept): every height comes from the layout's own height field (ctx.height), its steps copied from map/tabs/fantasy_evil.ts
// (the chambers, the seven flights, the shrine dais and the altar); the props stand on the layout's colliders.
import { DynamicTexture, Matrix, Texture, Vector3, type Scene } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, paintBackdrop, rgb, room, turn, workbench,
  type Geo, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------
const GROUND = 6;
const CHAMBERS = [
  { x0: -18, x1: 18, z0: -14, z1: 22 },
  { x0: -26, x1: 26, z0: -36, z1: -22 },
  { x0: -42, x1: -26, z0: 22, z1: 36 },
  { x0: 26, x1: 42, z0: 22, z1: 36 },
];
type Flight = { ax: "z" | "x"; c0: number; c1: number; f: number; t: number };
const FLIGHTS: Flight[] = [
  { ax: "z", c0: -16, c1: -9, f: -4, t: -14 }, { ax: "z", c0: 9, c1: 16, f: -4, t: -14 },
  { ax: "x", c0: -2, c1: 4, f: -10, t: -18 }, { ax: "x", c0: -2, c1: 4, f: 10, t: 18 },
  { ax: "z", c0: -4, c1: 4, f: -32, t: -22 },
  { ax: "z", c0: -37, c1: -31, f: 32, t: 22 }, { ax: "z", c0: 31, c1: 37, f: 32, t: 22 },
];
const STEPS = 16;
const uv = (f: Flight, x: number, z: number) => (f.ax === "z" ? [x, z] : [z, x]);
const flightAt = (x: number, z: number) => FLIGHTS.find((f) => {
  const [u, v] = uv(f, x, z);
  return u > f.c0 && u < f.c1 && v > Math.min(f.f, f.t) && v < Math.max(f.f, f.t);
});
const inChamber = (x: number, z: number) => CHAMBERS.some((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1);
const SHRINE = { x: 0, z: 1, dais: 7.4, r: 6.2, segs: 16 };
const ALTAR = { x: 0, z: 12 };
const STATUE = { x: 0, z: 30, scale: 1.05 };
const SPIRE = { x: 56, z: 34 };
const SHRINE_SPOTS = [[-8, 42], [14, 41], [-40, -31], [40, -31], [-50, 24], [-20, -43], [22, -43]] as const;
const GATE = [[-38, 38, 16], [-27, 41, 12]] as const;

// ---- the set's own numbers ------------------------------------------------------------------------------------------
const BENCH_Y = -6;
/** The pile's outline: big books of different sizes stacked a little out of square (whole metres, so the cells fit it) */
const OUTLINE: Pt[] = [
  [-54, -30], [-50, -30], [-50, -42], [-44, -42], [-44, -49], [42, -49], [42, -38], [50, -38], [50, -28], [55, -28], [55, 32],
  [48, 32], [48, 42], [40, 42], [40, 48], [-40, 48], [-40, 40], [-48, 40], [-48, 30], [-54, 30],
];
function inside(x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, zi] = OUTLINE[i], [xj, zj] = OUTLINE[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
/** The books of the pile, top down: thickness of each (the top one lies open) */
const LAYERS = [2.2, 1.8, 2.0, 2.4, 1.6, 2.0];
/** Muted leathers (never a team's red or blue) */
const LEATHERS: Array<[number, number, number]> = [
  [0.34, 0.15, 0.3], [0.12, 0.3, 0.2], [0.36, 0.22, 0.12], [0.09, 0.08, 0.1], [0.48, 0.36, 0.12], [0.24, 0.22, 0.2],
];
const PAGE: [number, number, number] = [0.94, 0.87, 0.7];
const GILT: [number, number, number] = [1, 0.74, 0.3];
/** Open-book spreads on the top: 16 x 12 m, every other row shifted half a book */
const SPREAD = { w: 16, d: 12, x0: -64, z0: -60 };

const LOOK: RoomLook = {
  wallTop: rgb(0.008, 0.006, 0.018),
  wallLow: rgb(0.03, 0.018, 0.055),
  lamp: rgb(1, 0.86, 0.68),
  lampPower: 0.85,
  fill: rgb(0.55, 0.78, 0.62),
  fillGround: rgb(0.08, 0.2, 0.1),
  fillPower: 0.36,
  haze: 2.6,
  flowers: 0,
};

// ---- textures -----------------------------------------------------------------------------------------------------------

/** Parchment pages: faint lines of hand-inked runes in two columns, now and then a sigil ring */
function runeTexture(scene: Scene): DynamicTexture {
  const S = 512;
  const tex = new DynamicTexture("feWood_runes", { width: S, height: S }, scene, true);
  const c = tex.getContext() as CanvasRenderingContext2D;
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, S, S);
  // soft foxing blotches
  for (let k = 0; k < 26; k++) {
    const x = hash(k, 401) * S, y = hash(k, 402) * S, r = 20 + hash(k, 403) * 60;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(170,140,90,0.12)");
    g.addColorStop(1, "rgba(170,140,90,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.strokeStyle = "rgba(60,40,30,0.13)"; // faint: full-strength ink read as clutter under the figures
  c.lineWidth = 2;
  for (let row = 0; row < 26; row++) {
    const y = 14 + row * 19.2;
    for (const [x0, x1] of [[18, 238], [274, 494]]) {
      let x = x0 + hash(row, x0) * 10;
      while (x < x1 - 10) {
        const len = 8 + hash(row * 31 + x, 411) * 26;
        c.beginPath();
        c.moveTo(x, y);
        for (let s = 1; s <= 4; s++) c.lineTo(x + (len * s) / 4, y + (hash(row + s, x + 412) - 0.5) * 7);
        c.stroke();
        x += len + 6;
      }
    }
  }
  // two sigils
  for (const [x, y, r] of [[128, 360, 58], [384, 120, 44]] as const) {
    c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(x, y, r + 8, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "rgba(50,30,25,0.2)";
    c.lineWidth = 3;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(x, y, r * 0.72, 0, Math.PI * 2); c.stroke();
    c.beginPath();
    for (let k = 0; k <= 5; k++) { const a = -Math.PI / 2 + k * (Math.PI * 4) / 5; c[k ? "lineTo" : "moveTo"](x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); }
    c.stroke();
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

/** Page edges: fine horizontal lines */
function pageLines(scene: Scene): DynamicTexture {
  const S = 128;
  const tex = new DynamicTexture("feWood_pageLines", { width: S, height: S }, scene, true);
  const c = tex.getContext() as CanvasRenderingContext2D;
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 4) {
    c.fillStyle = `rgba(90,70,50,${0.08 + hash(y, 421) * 0.12})`;
    c.fillRect(0, y, S, 1);
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

// ---- paints -------------------------------------------------------------------------------------------------------------
interface Paints extends HousePaints {
  parchment: Paint; hollow: Paint; pages: Paint; seam: Paint; shade: Paint; ink: Paint; gilt: Paint;
  wax: Paint; flame: Paint; ooze: Paint; oozePool: Paint; pewter: Paint; iron: Paint; bone: Paint; glass: Paint; orb: Paint; slate: Paint;
  rune: Paint; eye: Paint;
}
function paints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const scene = shop.scene;
  const runes = runeTexture(scene), lines = pageLines(scene);
  return {
    ...h,
    parchment: shop.paint("parchment", rgb(1, 0.87, 0.67), { rough: 0.8, texture: runes, tile: 8, glow: 0.15 }),
    hollow: shop.paint("hollowPage", rgb(0.76, 0.96, 0.62), { rough: 0.8, texture: runes, tile: 8, glow: 0.22 }),
    pages: shop.paint("pageEdges", rgb(1, 1, 1), { rough: 0.7, texture: lines, tile: 1.2, glow: 0.08 }),
    seam: shop.paint("coverSeam", rgb(0.2, 0.12, 0.14), { rough: 0.5, glow: 0.04 }),
    shade: shop.paint("gutterShade", rgb(0.88, 0.75, 0.55), { rough: 0.8, glow: 0.13 }),
    ink: shop.paint("ink", rgb(0.06, 0.04, 0.05), { rough: 0.6, glow: 0 }),
    gilt: shop.paint("gilt", rgb(1, 0.75, 0.28), { rough: 0.25, metal: 0.6, glow: 0.1 }),
    wax: shop.paint("blackWax", rgb(0.16, 0.1, 0.18), { rough: 0.3, glow: 0.06 }),
    flame: shop.paint("greenFlame", rgb(0.55, 1, 0.35), { rough: 0.3, glow: 1.6 }),
    ooze: shop.paint("ooze", rgb(0.35, 1, 0.3), { rough: 0.08, glow: 1.0 }),
    oozePool: shop.paint("oozePool", rgb(0.3, 1, 0.3), { rough: 0.1, glow: 0.9, alpha: 0.55 }),
    pewter: shop.paint("pewter", rgb(0.6, 0.64, 0.68), { rough: 0.35, metal: 0.55, glow: 0.12 }),
    iron: shop.paint("chainIron", rgb(0.42, 0.42, 0.46), { rough: 0.3, metal: 0.7, glow: 0.06 }),
    bone: shop.paint("bone", rgb(0.92, 0.86, 0.7), { rough: 0.35, glow: 0.12 }),
    glass: shop.paint("greenGlass", rgb(0.3, 0.75, 0.4), { rough: 0.05, glow: 0.35, alpha: 0.55 }),
    orb: shop.paint("orbCore", rgb(0.5, 1, 0.45), { rough: 0.1, glow: 1.3 }),
    slate: shop.paint("slateDisc", rgb(0.2, 0.2, 0.24), { rough: 0.5, glow: 0.08 }),
    rune: shop.paint("runeGlow", rgb(0.45, 1, 0.4), { rough: 0.4, glow: 1.4 }),
    eye: shop.paint("eyeGlow", rgb(0.6, 1, 0.3), { rough: 0.3, glow: 2 }),
  };
}

// ---- geometry helpers -------------------------------------------------------------------------------------------------

/** Appends a quad (4 corners, 12 numbers) to g, wound to face n, in colour col */
function quad(g: Geo, pts: number[], n: [number, number, number], col: [number, number, number] = [1, 1, 1]): void {
  const q = facing({ p: pts, i: [0, 1, 2, 0, 2, 3] }, () => n);
  const base = g.p.length / 3;
  g.p.push(...pts);
  g.i.push(...q.i.map((k) => k + base));
  for (let k = 0; k < 4; k++) g.c!.push(col[0], col[1], col[2], 1);
}
const newGeo = (): Geo => ({ p: [], i: [], c: [] });

/** The pile's bands (top, bottom, colour) from y = GROUND down: each book a cover, its page block, a cover; the top book's gilt edge */
function bands(top: number, bottom: number): Array<[number, number, [number, number, number]]> {
  const out: Array<[number, number, [number, number, number]]> = [];
  let y = GROUND;
  LAYERS.forEach((t, k) => {
    const lea = LEATHERS[k % LEATHERS.length];
    const parts: Array<[number, [number, number, number]]> = k === 0
      ? [[0.35, GILT], [t - 0.65, PAGE], [0.3, lea]]
      : [[0.3, lea], [t - 0.6, PAGE.map((v, j) => v * (0.92 + hash(k, j) * 0.1)) as [number, number, number]], [0.2, lea]];
    for (const [h, col] of parts) {
      const a = Math.min(top, y), b = Math.max(bottom, y - h);
      if (a > b + 1e-4) out.push([a, b, col]);
      y -= h;
    }
  });
  if (y > bottom + 1e-4) out.push([Math.min(top, y), bottom, LEATHERS[3]]);
  return out;
}

/** A wall of stacked book edges from (ax, az) to (bx, bz), facing n, between top and bottom */
type Walls = { pages: Geo; leather: Map<string, { col: [number, number, number]; g: Geo }> };
/** A wall of stacked book edges from (ax, az) to (bx, bz), facing n, between top and bottom: page blocks in one geo, each leather its own */
function bookWall(w: Walls, ax: number, az: number, bx: number, bz: number, n: [number, number, number], top: number, bottom: number): void {
  for (const [y0, y1, col] of bands(top, bottom)) {
    const pts = [ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az];
    if (LEATHERS.includes(col)) {
      const key = col.join(",");
      let e = w.leather.get(key);
      if (!e) w.leather.set(key, (e = { col, g: newGeo() }));
      quad(e.g, pts, n);
    } else quad(w.pages, pts, n, col);
  }
}

/** One paint per leather colour (a vertex tint on a white paint washes out to pastel) */
const leatherCache = new WeakMap<SetShop, Map<string, Paint>>();
function leatherOf(shop: SetShop, col: [number, number, number]): Paint {
  let m = leatherCache.get(shop);
  if (!m) leatherCache.set(shop, (m = new Map()));
  const key = col.join(",");
  let paint = m.get(key);
  if (!paint) m.set(key, (paint = shop.paint(`leather${m.size}`, rgb(...col), { rough: 0.45, glow: 0.05 })));
  return paint;
}

function book(shop: SetShop, p: Paints, x: number, y: number, z: number, w: number, t: number, d: number, ry: number, col: [number, number, number]): void {
  const m = at(x, y, z, ry);
  const board = Math.min(0.24, t * 0.2);
  shop.put(leatherOf(shop, col), box(w, board, d), m);
  shop.put(leatherOf(shop, col), box(w, board, d), at(0, t - board, 0).multiply(m));
  // the spine along -x, rounded a little
  shop.put(leatherOf(shop, col), box(board * 1.6, t, d), at(-w / 2 + board * 0.8, 0, 0).multiply(m));
  shop.put(p.pages, box(w - board * 2.2, t - board * 2, d - board * 1.2), at(board * 0.5, board, 0).multiply(m), { tint: rgb(...PAGE) });
  // gilt bands across the spine
  for (const f of [0.22, 0.78]) shop.put(p.gilt, box(board * 1.7, t * 0.9, d * 0.04), at(-w / 2 + board * 0.8, t * 0.05, (f - 0.5) * d).multiply(m));
}

/** A crooked pile of closed books, about `w` x `d` across, `n` books high; returns its top */
function bookPile(shop: SetShop, p: Paints, x: number, y: number, z: number, w: number, d: number, n: number, seed: number, thick = 0.7): number {
  let top = y;
  for (let k = 0; k < n; k++) {
    const s = 1 - k * 0.07, t = thick * (0.8 + hash(seed, k + 1) * 0.5);
    const ry = (hash(seed, k + 11) - 0.5) * 0.7, ox = (hash(seed, k + 21) - 0.5) * w * 0.1, oz = (hash(seed, k + 31) - 0.5) * d * 0.1;
    book(shop, p, x + ox, top, z + oz, w * s, t, d * s, ry, LEATHERS[(seed + k) % LEATHERS.length]);
    top += t;
  }
  return top;
}

/** A black wax candle with drips and a green flame, standing at y; a brass dish under it when `dish` */
function candle(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, h: number, seed: number, dish = true): void {
  if (dish) shop.put(p.brass, turn(new Profile([[0, r * 1.6], [r * 0.12, r * 1.7], [r * 0.3, r * 1.25]]), 16, 1), at(x, y, z));
  const y0 = y + (dish ? r * 0.22 : 0);
  shop.put(p.wax, turn(new Profile([[0, r], [h, r * 0.96], [h + r * 0.15, r * 0.75]]), 14, 1), at(x, y0, z));
  for (let k = 0; k < 3; k++) {
    const a = hash(seed, k + 41) * Math.PI * 2, len = h * (0.15 + hash(seed, k + 44) * 0.3);
    shop.put(p.wax, ballGeo(r * 0.28, 8), at(x + Math.cos(a) * r * 0.92, y0 + h - len / 2, z + Math.sin(a) * r * 0.92, 0, 1, len / (r * 0.56), 1));
  }
  shop.put(p.ink, box(r * 0.08, r * 0.4, r * 0.08), at(x, y0 + h + r * 0.1, z));
  const fh = Math.max(0.5, r * 1.6);
  shop.put(p.flame, turn(new Profile([[0, 0], [fh * 0.12, r * 0.42], [fh * 0.4, r * 0.4], [fh, 0]]), 10, 2), at(x, y0 + h + r * 0.35, z));
}

/** A little bone skull of radius r sitting on y, looking along yaw, green sparks in its eyes */
function skull(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, yaw: number): void {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  shop.put(p.bone, ballGeo(r, 12), at(x, y + r * 0.95, z, yaw, 1, 0.92, 1.12));
  shop.put(p.bone, box(r * 1.1, r * 0.55, r * 0.9), at(x + fx * r * 0.45, y, z + fz * r * 0.45, yaw));
  for (const s of [-1, 1]) {
    const ex = x + fx * r * 0.88 + fz * s * r * 0.38, ez = z + fz * r * 0.88 - fx * s * r * 0.38;
    shop.put(p.ink, ballGeo(r * 0.24, 8), at(ex, y + r * 0.95, ez));
    shop.put(p.eye, ballGeo(r * 0.09, 6), at(ex + fx * r * 0.12, y + r * 0.95, ez + fz * r * 0.12));
  }
}

/** A soft green glow pool on the ground */
function glowPool(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number): void {
  const disc = (rr: number): Pt[] => Array.from({ length: 22 }, (_, j) => [x + Math.cos((j / 22) * Math.PI * 2) * rr, z + Math.sin((j / 22) * Math.PI * 2) * rr * (1 + 0.12 * Math.sin(j * 1.7))] as Pt);
  shop.put(p.oozePool, cap(disc(r), y + 0.04));
}

/** An oval chain link centred at c, its long axis along dir, its plane spanned by dir and nrm */
function link(shop: SetShop, paint: Paint, c: Vector3, dir: Vector3, nrm: Vector3, len: number): void {
  const pts: Vector3[] = [];
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    pts.push(c.add(dir.scale(Math.cos(a) * len * 0.5)).add(nrm.scale(Math.sin(a) * len * 0.3)));
  }
  shop.put(paint, tube(pts, () => len * 0.09, 6));
}
/** A sagging chain from a to b */
function chain(shop: SetShop, paint: Paint, a: Vector3, b: Vector3, sag: number, len = 1.1): void {
  const n = Math.ceil(Vector3.Distance(a, b) / (len * 0.75));
  const pt = (t: number) => { const q = Vector3.Lerp(a, b, t); q.y -= Math.sin(t * Math.PI) * sag; return q; };
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = pt(t), d = pt(Math.min(1, t + 0.01)).subtract(pt(Math.max(0, t - 0.01))).normalize();
    const side = Vector3.Cross(d, Vector3.Up()).normalize();
    const nrm = i % 2 ? side : Vector3.Cross(side, d).normalize();
    link(shop, paint, c, d, nrm, len);
  }
}

// ---- the design -------------------------------------------------------------------------------------------------------
const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "feWood");
    const p = paints(shop);
    // the pages are matt bone: the one pale thing in a dark room, so red and blue both stand out on them
    for (const q of [p.parchment, p.hollow, p.shade]) q.mat.roughness = 0.9;
    const undo = room(shop, LOOK);

    // ---- the room: a painted night library behind, the bench
    const painting = paintBackdrop(scene, "feWood_backdropTex", {
      skyTop: "#030108", skyLow: "#160b26", cloud: "#1a0f2c", clouds: 0, hills: [], extras: ["stars"],
    });
    {
      const c = painting.getContext() as CanvasRenderingContext2D;
      const W = 2048, H = 512;
      // a green glow low in the middle, as if from a cauldron out of sight
      const g = c.createRadialGradient(W * 0.5, H * 0.95, 0, W * 0.5, H * 0.95, H * 0.9);
      g.addColorStop(0, "rgba(90,255,120,0.38)");
      g.addColorStop(0.5, "rgba(40,160,80,0.14)");
      g.addColorStop(1, "rgba(20,80,40,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      // tall bookcases in silhouette: shelves of spines
      for (let k = 0; k < 9; k++) {
        const x0 = k * (W / 9) + 12, x1 = (k + 1) * (W / 9) - 12, top = H * (0.32 + hash(k, 431) * 0.12);
        c.fillStyle = "#0b0612";
        c.fillRect(x0 - 6, top - 10, x1 - x0 + 12, H - top + 10);
        for (let s = 0; top + s * 46 < H; s++) {
          const y1 = top + (s + 1) * 46;
          let x = x0;
          while (x < x1 - 6) {
            const w = 6 + hash(k * 97 + s * 13 + x, 432) * 9, hh = 26 + hash(k + x, 433 + s) * 16;
            const tone = Math.floor(hash(x, s + 434) * 5);
            c.fillStyle = ["#24122a", "#14261b", "#2a1a10", "#1b1b26", "#30260d"][tone];
            c.fillRect(x, y1 - hh, w - 1.5, hh);
            if (hash(x, s + 435) > 0.6) { c.fillStyle = "rgba(200,160,70,0.35)"; c.fillRect(x, y1 - hh * 0.8, w - 1.5, 2); }
            x += w;
          }
          c.fillStyle = "#1a1020";
          c.fillRect(x0 - 6, y1, x1 - x0 + 12, 4);
        }
      }
      painting.update();
    }
    backdrop(shop, p, painting, { radius: 118, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 52 });
    workbench(shop, p, BENCH_Y);

    // ---- the ground: 1 m cells at the layout's height, parchment on top, the hollows' pages lit green below
    const top = newGeo(), floor = newGeo(), seams = newGeo(), shade = newGeo(), inkG = newGeo();
    const spreadOf = (x: number, z: number) => {
      const row = Math.floor((z - SPREAD.z0) / SPREAD.d), ox = SPREAD.x0 + (row % 2) * (SPREAD.w / 2);
      const col = Math.floor((x - ox) / SPREAD.w);
      return { row, col, x0: ox + col * SPREAD.w, z0: SPREAD.z0 + row * SPREAD.d };
    };
    const island = (x: number, z: number) => inside(x, z);
    const pit = (x: number, z: number) => inChamber(2 * Math.floor(x / 2) + 1, 2 * Math.floor(z / 2) + 1);
    const route = (x: number, z: number) => island(x, z) && !pit(x, z) && !flightAt(x, z);
    for (let x = -56; x < 56; x++) for (let z = -50; z < 50; z++) {
      const cx = x + 0.5, cz = z + 0.5;
      if (!island(cx, cz)) continue;
      if (flightAt(cx, cz)) continue;
      const y = height(cx, cz);
      if (pit(cx, cz)) {
        // the hollow's floor at 0 (the dais and the altar draw over it)
        quad(floor, [x, 0, z, x + 1, 0, z, x + 1, 0, z + 1, x, 0, z + 1], [0, 1, 0]);
        continue;
      }
      void y;
      const s = spreadOf(cx, cz), tone = 0.9 + hash(s.row, s.col) * 0.12;
      quad(top, [x, GROUND, z, x + 1, GROUND, z, x + 1, GROUND, z + 1, x, GROUND, z + 1], [0, 1, 0], [tone, tone * 0.99, tone * 0.96]);
      // the spreads' cover edges and gutters, on this cell's edges
      const Y = GROUND + 0.012;
      const gutter = s.x0 + SPREAD.w / 2;
      if (x === s.x0) quad(seams, [x, Y, z, x + 0.22, Y, z, x + 0.22, Y, z + 1, x, Y, z + 1], [0, 1, 0]);
      if (x + 1 === s.x0 + SPREAD.w) quad(seams, [x + 0.78, Y, z, x + 1, Y, z, x + 1, Y, z + 1, x + 0.78, Y, z + 1], [0, 1, 0]);
      if (z === s.z0) quad(seams, [x, Y, z, x + 1, Y, z, x + 1, Y, z + 0.22, x, Y, z + 0.22], [0, 1, 0]);
      if (z + 1 === s.z0 + SPREAD.d) quad(seams, [x, Y, z + 0.78, x + 1, Y, z + 0.78, x + 1, Y, z + 1, x, Y, z + 1], [0, 1, 0]);
      if (x === gutter || x + 1 === gutter) {
        const e = x === gutter ? x : x + 1, sgn = x === gutter ? 1 : -1;
        const a = e, b = e + sgn * 0.7;
        quad(shade, [Math.min(a, b), Y - 0.004, z, Math.max(a, b), Y - 0.004, z, Math.max(a, b), Y - 0.004, z + 1, Math.min(a, b), Y - 0.004, z + 1], [0, 1, 0]);
        const c0 = e, c1 = e + sgn * 0.06;
        quad(inkG, [Math.min(c0, c1), Y, z, Math.max(c0, c1), Y, z, Math.max(c0, c1), Y, z + 1, Math.min(c0, c1), Y, z + 1], [0, 1, 0]);
      }
      // the outer rim: a leather board edge round the open top book
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        if (island(cx + dx, cz + dz)) continue;
        const w = 0.45;
        const r = dx < 0 ? [x, z, x + w, z + 1] : dx > 0 ? [x + 1 - w, z, x + 1, z + 1] : dz < 0 ? [x, z, x + 1, z + w] : [x, z + 1 - w, x + 1, z + 1];
        quad(seams, [r[0], Y, r[1], r[2], Y, r[1], r[2], Y, r[3], r[0], Y, r[3]], [0, 1, 0]);
      }
    }
    shop.put(p.parchment, top, undefined, { pick: true });
    shop.put(p.hollow, floor, undefined, { pick: true });
    shop.put(p.seam, seams);
    shop.put(p.shade, shade);
    shop.put(p.ink, inkG);

    // ---- the cliffs: the pile's outer edge down to the bench, and the hollows' walls, all stacked book edges
    const walls: Walls = { pages: newGeo(), leather: new Map() };
    for (let k = 0; k < OUTLINE.length; k++) {
      const [ax, az] = OUTLINE[k], [bx, bz] = OUTLINE[(k + 1) % OUTLINE.length];
      const l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const out: [number, number, number] = inside(mx + nx * 0.2, mz + nz * 0.2) ? [-nx, 0, -nz] : [nx, 0, nz];
      bookWall(walls, ax, az, bx, bz, out, GROUND, BENCH_Y);
    }
    const glowStrips = newGeo();
    for (const c of CHAMBERS) {
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
      const edges: Array<[number, number, number, number]> = [[c.x0, c.z0, c.x1, c.z0], [c.x1, c.z0, c.x1, c.z1], [c.x1, c.z1, c.x0, c.z1], [c.x0, c.z1, c.x0, c.z0]];
      for (const [ax, az, bx, bz] of edges) {
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        const n: [number, number, number] = [Math.sign(cx - mx) * (ax === bx ? 1 : 0), 0, Math.sign(cz - mz) * (az === bz ? 1 : 0)];
        bookWall(walls, ax, az, bx, bz, n, GROUND, 0);
        // the potion's glow seeping along the wall's foot
        const w = 0.55;
        const ox = n[0] * w, oz = n[2] * w;
        quad(glowStrips, [ax, 0.03, az, bx, 0.03, bz, bx + ox, 0.03, bz + oz, ax + ox, 0.03, az + oz], [0, 1, 0]);
      }
    }
    shop.put(p.pages, walls.pages);
    for (const { col, g } of walls.leather.values()) shop.put(leatherOf(shop, col), g);
    shop.put(p.ooze, glowStrips);

    // ---- green bookmark ribbons hanging down the hollows' walls, glowing, a forked tail each
    for (const [ci, c] of CHAMBERS.entries()) {
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
      const runs: Array<[number, number, number, number, number, number]> = [
        [c.x0, c.x1, c.z0, 0, 0, 1], [c.x0, c.x1, c.z1, 0, 0, -1], [c.z0, c.z1, c.x0, 1, 1, 0], [c.z0, c.z1, c.x1, 1, -1, 0],
      ];
      for (const [ri, [lo, hi, at0, alongZ, nx, nz]] of runs.entries()) {
        for (let s = lo + 2.5 + hash(ci, ri) * 3; s < hi - 2; s += 5 + hash(ci * 7 + ri, s) * 5) {
          const x = alongZ ? at0 : s, z = alongZ ? s : at0;
          if (FLIGHTS.some((f) => { const [u, v] = uv(f, x, z); return u > f.c0 - 1.5 && u < f.c1 + 1.5 && v > Math.min(f.f, f.t) - 1 && v < Math.max(f.f, f.t) + 1; })) continue;
          const len = 2.2 + hash(s, ri + ci * 5) * 3.2, w = 0.55;
          const ox = nx * 0.05, oz = nz * 0.05;
          const yb = GROUND - len;
          shop.put(p.ooze, box(alongZ ? 0.05 : w, len, alongZ ? w : 0.05), at(x + ox, yb, z + oz));
          // the forked tail
          for (const sd of [-1, 1]) shop.put(p.ooze, box(alongZ ? 0.05 : w * 0.45, 0.5, alongZ ? w * 0.45 : 0.05), at(x + ox + (alongZ ? 0 : sd * w * 0.27), yb - 0.35, z + oz + (alongZ ? sd * w * 0.27 : 0), 0, 1, 1, 1, alongZ ? sd * 0.3 : 0, alongZ ? 0 : -sd * 0.3));
        }
      }
      void cx; void cz;
    }

    // ---- the stairs: each flight a run of stacked books, one more per tread, walnut stringers along both sides
    FLIGHTS.forEach((f, fi) => {
      const going = (f.t - f.f) / STEPS, rise = GROUND / STEPS, w = f.c1 - f.c0, cu = (f.c0 + f.c1) / 2;
      const put = (paint: Paint, wu: number, h: number, dv: number, u: number, y: number, v: number, pick = false, tint?: [number, number, number]) => {
        const g = f.ax === "z" ? box(wu, h, dv) : box(dv, h, wu);
        shop.put(paint, g, f.ax === "z" ? at(u, y, v) : at(v, y, u), { pick, tint: tint ? rgb(...tint) : undefined });
      };
      for (let i = 0; i < STEPS; i++) {
        const t = rise * (i + 1), v = f.f + going * (i + 0.5), d = Math.abs(going) + 0.01;
        const col = LEATHERS[(i + fi) % LEATHERS.length];
        // this tread's book: page block on the one below, its cover the walking surface
        put(p.pages, w - 0.3, rise - 0.12, d - 0.06, cu + 0.1, t - rise + 0.04, v, false, PAGE);
        put(leatherOf(shop, col), w, 0.08, d, cu, t - rise, v);
        put(leatherOf(shop, col), w, 0.08, d, cu, t - 0.08, v, true);
        put(p.gilt, 0.25, rise - 0.12, d * 0.98, f.c0 + 0.15, t - rise + 0.04, v);
        for (const e of [f.c0, f.c1]) put(p.walnut, 0.7, t + 0.7, d + 0.01, e, 0, v);
      }
    });

    // ---- the shrine: a summoning disc, a ring of grimoires on end, black candles between them
    {
      const { x: X, z: Z } = SHRINE;
      shop.put(p.maple, turn(new Profile([[0, SHRINE.dais - 0.1], [0.1, SHRINE.dais], [0.7, SHRINE.dais], [0.8, SHRINE.dais - 0.12]]), 64, 1), at(X, 0, Z));
      shop.put(p.slate, cap(Array.from({ length: 64 }, (_, j): Pt => [X + Math.cos((j / 64) * Math.PI * 2) * (SHRINE.dais - 0.35), Z + Math.sin((j / 64) * Math.PI * 2) * (SHRINE.dais - 0.35)]), 0.81), undefined, { pick: true });
      // the circle: two glowing rings and a five-point star
      const ringAt = (r: number, w: number) => {
        const o: Pt[] = [], n = 64;
        for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2; o.push([X + Math.cos(a) * (r + w / 2), Z + Math.sin(a) * (r + w / 2)]); }
        for (let j = n; j >= 0; j--) { const a = (j / n) * Math.PI * 2; o.push([X + Math.cos(a) * (r - w / 2), Z + Math.sin(a) * (r - w / 2)]); }
        const g: Geo = { p: [], i: [] };
        for (let j = 0; j < n; j++) {
          const a0 = (j / n) * Math.PI * 2, a1 = ((j + 1) / n) * Math.PI * 2;
          const b = g.p.length / 3;
          g.p.push(X + Math.cos(a0) * (r + w / 2), 0.83, Z + Math.sin(a0) * (r + w / 2), X + Math.cos(a1) * (r + w / 2), 0.83, Z + Math.sin(a1) * (r + w / 2),
            X + Math.cos(a1) * (r - w / 2), 0.83, Z + Math.sin(a1) * (r - w / 2), X + Math.cos(a0) * (r - w / 2), 0.83, Z + Math.sin(a0) * (r - w / 2));
          g.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
        void o;
        shop.put(p.rune, facing(g, () => [0, 1, 0]));
      };
      ringAt(5.2, 0.16);
      ringAt(4.5, 0.1);
      const star: Pt[] = [];
      for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * (Math.PI * 4) / 5; star.push([X + Math.cos(a) * 4.5, Z + Math.sin(a) * 4.5]); }
      for (let k = 0; k < 5; k++) {
        const [ax, az] = star[k], [bx, bz] = star[(k + 1) % 5], l = Math.hypot(bx - ax, bz - az);
        shop.put(p.rune, box(0.12, 0.02, l), at((ax + bx) / 2, 0.82, (az + bz) / 2, Math.atan2(bx - ax, bz - az)));
      }
      const step = (Math.PI * 2) / SHRINE.segs;
      for (let i = 0; i < SHRINE.segs; i++) {
        const a = (i + 0.5) * step;
        if (Math.abs(Math.cos(a)) <= 0.93) {
          // a grimoire standing on end, spine out
          const h = 4.1 + hash(i, 501) * 1.3, col = LEATHERS[i % LEATHERS.length];
          const cx = X + Math.cos(a) * SHRINE.r, cz = Z + Math.sin(a) * SHRINE.r, ry = Math.PI / 2 - a;
          const m = at(cx, 0.8, cz, ry);
          shop.put(leatherOf(shop, col), box(1.45, h, 1.3), m);
          shop.put(p.pages, box(1.2, h - 0.2, 0.1), at(0, 0.1, -0.68).multiply(m), { tint: rgb(...PAGE) });
          for (const f of [0.14, 0.3, 0.8]) shop.put(p.gilt, box(1.47, 0.12, 0.08), at(0, h * f, 0.63).multiply(m));
          shop.put(p.gilt, box(0.6, 0.5, 0.06), at(0, h * 0.5, 0.66).multiply(m));
        }
        const pa = (i + 1) * step;
        candle(shop, p, X + Math.cos(pa) * (SHRINE.r + 0.15), 0.8, Z + Math.sin(pa) * (SHRINE.r + 0.15), 0.42, 4.6 + hash(i, 502) * 1.6, i);
      }
    }

    // ---- the altar: a green crystal ball on a brass claw stand, on a squat pile of books
    {
      const { x: X, z: Z } = ALTAR;
      const y = bookPile(shop, p, X, 0, Z, 5.6, 5, 2, 3, 0.55);
      shop.put(p.brass, turn(new Profile([[0, 1.6], [0.2, 1.7], [0.4, 1.0], [1.0, 0.6], [1.3, 0.9]]), 20, 2), at(X, y, Z));
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + 0.4;
        shop.put(p.brass, tube([new Vector3(X + Math.cos(a) * 0.8, y + 1.2, Z + Math.sin(a) * 0.8), new Vector3(X + Math.cos(a) * 1.5, y + 2.2, Z + Math.sin(a) * 1.5), new Vector3(X + Math.cos(a) * 1.1, y + 3.2, Z + Math.sin(a) * 1.1)], (t) => 0.2 - t * 0.12, 6, 3));
      }
      shop.put(p.glass, ballGeo(1.75, 24), at(X, y + 3.0, Z));
      shop.put(p.orb, ballGeo(0.9, 16), at(X, y + 3.0, Z));
      glowPool(shop, p, X, 0, Z, 4.6);
    }

    // ---- the chained idol: a pewter demon with bat wings on a pile of books, chained by the wrists to the two piles behind it
    const ANCHORS: Vector3[] = [];
    {
      const S = STATUE.scale, X = STATUE.x, Z = STATUE.z;
      const pose = Matrix.Scaling(S, S, S).multiply(Matrix.Translation(X, GROUND, Z));
      const put = (paint: Paint, g: Geo, m: Matrix) => shop.put(paint, g, m.multiply(pose));
      book(shop, p, X, GROUND, Z, 5.8, 1.3, 5.8, 0.1, LEATHERS[3]);
      book(shop, p, X, GROUND + 1.3, Z, 4.6, 1.1, 4.6, -0.15, LEATHERS[0]);
      const foot = 2.4 / S;
      put(p.pewter, turn(new Profile([[0, 2.0], [0.4, 1.95], [3.0, 1.55], [6.3, 0.95], [6.6, 1.1]]), 14, 2), at(0, foot, 0));
      put(p.pewter, ballGeo(1.3, 14), at(0, foot + 7.2, 0, 0, 1.15, 0.85, 0.8));
      put(p.pewter, ballGeo(0.85, 14), at(0, foot + 8.9, -0.15));
      for (const ex of [-0.3, 0.3]) put(p.eye, ballGeo(0.13, 8), at(ex, foot + 9.0, -0.92));
      for (const s of [-1, 1]) {
        put(p.pewter, turn(new Profile([[0, 0.24], [1.9, 0]]), 8, 2), at(s * 0.55, foot + 9.4, 0.1, 0, 1, 1, 1, -0.5, -s * 0.55));
        // arms raised to the manacles
        const sh = new Vector3(s * 1.15, foot + 7.6, 0), wr = new Vector3(s * 3.4, foot + 10.2, 0);
        put(p.pewter, tube([sh, wr], (t) => 0.4 - t * 0.12, 8), Matrix.Identity());
        put(p.iron, turn(new Profile([[-0.3, 0.42], [0.3, 0.42]]), 12, 1), at(wr.x, wr.y - 0.0, wr.z, 0, 1, 1, 1, 0, s * 0.85));
        // wings: ragged bat wings fanned behind the shoulders
        const wing: Pt[] = [[0, 0], [1.6, 1.4], [3.6, 3.4], [6.2, 4.9], [6.9, 3.8], [6.0, 2.9], [5.6, 1.5], [4.5, 2.1], [3.9, 0.5], [2.8, 1.0], [2.0, -0.7], [0.8, -0.4]];
        const o = s > 0 ? wing : wing.map(([x, y]): Pt => [-x, y]).reverse();
        put(p.pewter, cutout(o, 0.22), at(s * 0.6, foot + 6.6, 0.9, s * 0.35, 1.35, 1.35, 1));
        ANCHORS.push(Vector3.TransformCoordinates(wr, pose));
      }
    }

    // ---- the seven book piles round the rim, a tall candle on each; two tall candlesticks at the back-left gate
    const pileTops: Array<[number, number, number]> = [];
    SHRINE_SPOTS.forEach(([x, z], k) => {
      const y = height(x, z), back = z > 20;
      let t = bookPile(shop, p, x, y, z, 7.4, 5.8, back ? 6 : 4, 60 + k, back ? 1.25 : 1.0);
      if (back || k === 4) {
        // an upright tome leaning on the pile
        const col = LEATHERS[(k + 2) % LEATHERS.length], h = 9 + hash(k, 511) * 3;
        const m = at(x + 2.2, y, z + 1.6, 0.4 + k, 1, 1, 1, 0, -0.12);
        shop.put(leatherOf(shop, col), box(1.6, h, 6.2), m);
        shop.put(p.pages, box(1.62, h - 0.4, 5.9), at(0.0, 0.2, 0.2).multiply(m), { tint: rgb(...PAGE) });
        for (const f of [0.15, 0.85]) shop.put(p.gilt, box(1.66, 0.2, 0.1), at(0, h * f, -3.1).multiply(m));
      }
      pileTops.push([x, t, z]);
      candle(shop, p, x - 1, t, z - 0.5, 0.7, back ? 3.5 : 2.4, 70 + k);
      t += 0;
    });
    for (const [x, z, h] of GATE) {
      const y = height(x, z);
      shop.put(p.brass, turn(new Profile([[0, 1.85], [0.3, 1.85], [0.6, 1.2], [0.9, 0.7], [2.6, 0.5], [2.9, 0.8], [3.2, 0.55], [h * 0.42, 0.45], [h * 0.42 + 0.2, 1.3], [h * 0.42 + 0.45, 1.2]]), 18, 2), at(x, y, z));
      candle(shop, p, x, y + h * 0.42 + 0.45, z, 0.75, h * 0.58 - 0.6, x | 0, false);
    }
    // the idol's chains run back to the two tall piles
    for (const [k, a] of ANCHORS.entries()) {
      const [px, py, pz] = pileTops[k === 0 ? 0 : 1];
      chain(shop, p.iron, a, new Vector3(px + (k === 0 ? 1.5 : -1.5), py - 1.2, pz - 2.4), 2.5, 1.2);
    }

    // ---- the giant skull on the back right corner (the old spire's collider)
    {
      const x = 52, z = 29, y = GROUND, R = 3.8;
      shop.put(p.bone, ballGeo(R, 24), at(x, y + R * 0.95, z, 0, 1, 0.95, 1.1));
      shop.put(p.bone, box(R * 1.2, R * 0.7, R * 1.0), at(x, y, z - R * 0.45, -0.5));
      for (const s of [-1, 1]) {
        const ex = x + Math.cos(-0.5 + Math.PI / 2) * 0 + s * R * 0.42 * Math.cos(0.5), ez = z - R * 0.85 + s * R * 0.42 * Math.sin(0.5);
        shop.put(p.ink, ballGeo(R * 0.27, 12), at(ex, y + R * 0.95, ez));
        shop.put(p.eye, ballGeo(R * 0.1, 8), at(ex - 0.15, y + R * 0.95, ez - 0.55));
      }
      for (let k = -2; k <= 2; k++) shop.put(p.bone, box(0.5, 0.6, 0.4), at(x + k * 0.6 * Math.cos(0.5), y + R * 0.5, z - R * 1.0 - k * 0.6 * Math.sin(0.5) * -1, -0.5));
      candle(shop, p, x + 1.0, y + R * 1.85, z + 0.6, 0.45, 1.6, 81, false);
    }

    // ---- every other collider: a candle, a pile of books or a block of books
    const known = (o: Obstacle) => {
      const { x, z } = o.center;
      if (o.type === "box") return true;
      const ds = Math.hypot(x - SHRINE.x, z - SHRINE.z);
      if (ds > 5.6 && ds < 7) return true;
      if (Math.hypot(x - ALTAR.x, z - ALTAR.z) < 0.5 || Math.hypot(x - STATUE.x, z - STATUE.z) < 0.5 || Math.hypot(x - SPIRE.x, z - SPIRE.z) < 0.5) return true;
      if (SHRINE_SPOTS.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 0.5)) return true;
      return GATE.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 0.5);
    };
    let t = 0;
    for (const o of layout.obstacles) {
      if (o.type === "box") {
        // the hollows' walls and the stair stringers are drawn; any other box gets a block of books
        const { x, z } = o.center;
        const onWall = CHAMBERS.some((c) => (Math.abs(x - c.x0) < 0.01 || Math.abs(x - c.x1) < 0.01 || Math.abs(z - c.z0) < 0.01 || Math.abs(z - c.z1) < 0.01));
        const onCheek = FLIGHTS.some((f) => { const [u] = uv(f, x, z); return Math.abs(u - f.c0) < 0.01 || Math.abs(u - f.c1) < 0.01; });
        if (onWall || onCheek || !island(x, z)) continue;
        t++;
        bookPile(shop, p, x, height(x, z), z, o.halfX * 2, o.halfZ * 2, 3, 200 + t, 0.8);
        continue;
      }
      if (known(o)) continue;
      const { x, z } = o.center;
      if (!island(x, z)) continue;
      t++;
      const y = height(x, z), r = o.radius;
      if (r < 0.8) {
        // the small stuff: a candle stub, a book or two, a little skull, all under a man's knee
        const kind = hash(t, 520);
        if (kind < 0.35) candle(shop, p, x, y, z, Math.max(0.28, r * 0.7), 0.35 + hash(t, 521) * 0.45, t);
        else if (kind < 0.75) bookPile(shop, p, x, y, z, Math.max(0.9, r * 2.2), Math.max(0.7, r * 1.7), 1 + (t % 2), 500 + t, 0.3);
        else skull(shop, p, x, y, z, Math.max(0.35, r * 0.8), hash(t, 523) * 6);
      }
      else if (r < 2.2) {
        const tp = bookPile(shop, p, x, y, z, r * 2.0, r * 1.6, 2 + (t % 2), 300 + t, 0.6);
        if (t % 2 === 0) candle(shop, p, x, tp, z, 0.32, 1.0 + hash(t, 522), t + 7);
      } else {
        const tp = bookPile(shop, p, x, y, z, r * 1.8, r * 1.4, 3 + (t % 3), 400 + t, 0.9);
        candle(shop, p, x + r * 0.2, tp, z, 0.5, 1.8, t + 9);
      }
    }

    // ---- green ooze dripping down the pile's sides into puddles on the bench
    for (let k = 0; k < OUTLINE.length; k++) {
      const [ax, az] = OUTLINE[k], [bx, bz] = OUTLINE[(k + 1) % OUTLINE.length];
      const l = Math.hypot(bx - ax, bz - az);
      if (l < 9 || hash(k, 531) < 0.35) continue;
      const f = 0.3 + hash(k, 532) * 0.4, x = ax + (bx - ax) * f, z = az + (bz - az) * f;
      let nx = (bz - az) / l, nz = -(bx - ax) / l;
      if (inside(x + nx * 0.3, z + nz * 0.3)) { nx = -nx; nz = -nz; }
      const w = 1.2 + hash(k, 533) * 1.4, along = Math.atan2(bx - ax, bz - az);
      shop.put(p.ooze, box(w, GROUND - BENCH_Y + 0.05, 0.16), at(x + nx * 0.08, BENCH_Y, z + nz * 0.08, along + Math.PI / 2));
      shop.put(p.ooze, ballGeo(w * 0.5, 10), at(x + nx * 0.1, GROUND - 0.05, z + nz * 0.1, 0, 1, 0.35, 1));
      shop.put(p.ooze, ballGeo(w * 0.36, 10), at(x + nx * 0.25, GROUND - 2.2 - hash(k, 534) * 3, z + nz * 0.25, 0, 1, 1.6, 1));
      glowPool(shop, p, x + nx * 2.4, BENCH_Y, z + nz * 2.4, 2.4 + w);
    }

    // ---- on the bench: a toppled potion flask spilling green, a quill-less ink pot of ooze, a loose closed book
    {
      const fx = 66, fz = -34;
      const flask = new Profile([[0, 0], [0.3, 2.6], [2.4, 3.2], [4.4, 2.4], [5.2, 1.0], [7.2, 0.9], [7.6, 1.15]]);
      const m = at(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2 - 0.08).multiply(at(fx, BENCH_Y + 3.15, fz, 0.6));
      shop.put(p.glass, turn(flask, 24, 2), m);
      shop.put(p.ooze, turn(new Profile([[0.4, 0], [0.5, 2.3], [2.4, 2.8], [4, 1.9], [4.2, 0]]), 16, 2), at(0, 0, 0, 0, 1, 1, 1, 0, 0).multiply(m));
      shop.put(p.walnut, turn(new Profile([[7.4, 0.95], [8.6, 0.8], [8.8, 0.5]]), 12, 1), m);
      glowPool(shop, p, fx - 9, BENCH_Y, fz - 6, 7);
      book(shop, p, -70, BENCH_Y, -26, 14, 2.4, 10, 0.35, LEATHERS[1]);
      book(shop, p, -69, BENCH_Y + 2.4, -25, 12, 2, 9, 0.15, LEATHERS[0]);
      candle(shop, p, -70, BENCH_Y + 4.4, -25, 1.0, 4.5, 91);
    }

    shop.finish();
    return undo;
  },
};

export default design;
