// What stands on a carved relief (relief/veneer.ts), as on the campaign's map: balls and tiered cones for trees, hills and rocks built up of sawn
// boards, faceted peaks with snow on them, ships, a brass compass let into the sea; and the panel behind it all, a sky and hills of layered boards.
// Every piece is cut from one stained wood (`ReliefShop.stained`) and told its colour, so the lot is one mesh; and told how high the ground stands under
// it (`y`), a little of its foot sunk in it. Drawn only.
import { DynamicTexture, Texture, Vector3, type Color3, type Matrix, type Scene } from "@babylonjs/core";
import { facing } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, cap, cutout, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import type { PaintedSky } from "../wood/painting";
import { noise } from "./lay";
import { ReliefShop, between, grainTile, sawn, stain } from "./veneer";

export const BURNT = stain(0.25, 0.135, 0.06), BARK = stain(0.42, 0.26, 0.14);
const WALNUT = stain(0.46, 0.28, 0.16), HONEY = stain(0.93, 0.7, 0.4);

// ---- trees ------------------------------------------------------------------------------------------------------------------

const TIERS: Pt[] = [[0, 0.32], [0.015, 0.98], [0.05, 1], [0.35, 0.4], [0.355, 0.74], [0.39, 0.77], [0.66, 0.27], [0.665, 0.5], [0.7, 0.52], [0.97, 0.05], [1, 0]];

/** A ball on a peg, `r` m across the half */
export function ballTree(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, stem: number, colour: Color3, seed: number): void {
  shop.put(wood, turn(new Profile([[-0.15, r * 0.2], [stem + r * 0.4, r * 0.15]]), 9, 1), at(x, y, z, hash(seed, 1) * 6), { tint: BARK });
  shop.put(wood, ballGeo(1, 26), at(x, y + stem + r * 0.93, z, hash(seed, 2) * 6, r, r * 0.95, r, (hash(seed, 3) - 0.5) * 0.5, (hash(seed, 4) - 0.5) * 0.5), { tint: colour });
}

/** A fir of three turned tiers, `h` m high, on a trunk `bare` m longer than a fir has of itself */
export function firTree(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, h: number, colour: Color3, seed: number, bare = 0): void {
  const r = h * 0.29, stem = h * 0.13;
  shop.put(wood, turn(new Profile([[-0.15, r * 0.17], [stem * 1.6 + bare, r * 0.15]]), 9, 1), at(x, y, z), { tint: BARK });
  const g = turn(new Profile(TIERS.map(([t, q]): Pt => [t * (h - stem), q * r])), 20, 1);
  // each tier dark at its skirt and lighter up to the next one's shade, so that from above it is rings
  g.c = [];
  for (let q = 1; q < g.p.length; q += 3) { const t = g.p[q] / (h - stem), lo = t < 0.352 ? 0 : t < 0.662 ? 0.352 : 0.662, k = 0.7 + 1.35 * (t - lo); g.c.push(k, k, k, 1); }
  shop.put(wood, g, at(x, y + stem + bare, z, hash(seed, 1) * 6, 1, 1, 1, (hash(seed, 2) - 0.5) * 0.06), { tint: colour });
}

// ---- hills and rocks of boards -------------------------------------------------------------------------------------------------

/** A sawn outline about a place: a circle a little out of true */
export function sawnRound(x: number, z: number, r: number, wild: number, seed: number, n = 26): Pt[] {
  return Array.from({ length: n }, (_, k): Pt => {
    const a = (k / n) * Math.PI * 2, q = r * (1 - wild + wild * 1.6 * noise((k / n) * 5, seed * 3.7, seed, 5));
    return [x + Math.cos(a) * q, z + Math.sin(a) * q];
  });
}

/** A board lying at height `top`, `thick` m of it showing, its edge burnt by the saw */
export function sawnBoard(shop: ReliefShop, wood: Paint, outline: Pt[], top: number, thick: number, colour: Color3, scorch = 0.09, side = between(BURNT, colour, 0.45), m?: Matrix): void {
  const n = outline.length, c = outline.reduce((s, p): Pt => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0] as Pt);
  const inner = outline.map(([x, z]): Pt => { const dx = c[0] - x, dz = c[1] - z, l = Math.hypot(dx, dz) || 1; return [x + (dx / l) * scorch, z + (dz / l) * scorch]; });
  shop.put(wood, cap(inner, top), m, { tint: colour });
  const lip: Geo = { p: [], i: [] };
  outline.forEach((a, k) => {
    const b = outline[(k + 1) % n], d = inner[k], e = inner[(k + 1) % n], q = lip.p.length / 3;
    lip.p.push(a[0], top - scorch * 0.35, a[1], b[0], top - scorch * 0.35, b[1], e[0], top, e[1], d[0], top, d[1]);
    lip.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
  });
  shop.put(wood, facing(lip, () => [0, 1, 0]), m, { tint: between(BURNT, side, 0.4) });
  shop.put(wood, sawn(outline, top - scorch * 0.35, top - thick), m, { tint: side });
}

/** A rock built up of boards sawn to one rounded shape, its beds tilted a little, `r` m across the half and `h` high, no two boards of one shade */
export function boardRock(shop: ReliefShop, wood: Paint, x: number, foot: number, z: number, r: number, h: number, dark: Color3, pale: Color3, seed: number): void {
  const layers = Math.max(5, Math.round(h / 0.36)), sunk = 0.3, m = at(x, foot - sunk, z, hash(seed, 2) * 6, 1, 1, 1, 0.13), round = sawnRound(0, 0, r, 0.24, seed, 30);
  let y = 0;
  for (let k = 0; k < layers; k++) {
    const t = k / layers, q = Math.sqrt(1 - (t * 0.93) ** 2.4), thick = ((h + sunk) / layers) * (0.7 + 0.6 * hash(seed + k, 5)), wander = sawnRound(0, 0, 1, 0.09, seed + 7 + k, 30);
    const dx = (hash(seed + k, 6) - 0.5) * r * 0.12, dz = (hash(seed + k, 7) - 0.5) * r * 0.12, tone = between(dark, pale, hash(seed + k, 3));
    y += thick;
    sawnBoard(shop, wood, round.map(([a, b], j): Pt => { const w = q * Math.hypot(...wander[j]); return [a * w + dx, b * w + dz]; }), y, thick * 1.02 + (k ? 0 : 0.4), tone, 0.06, between(BURNT, tone, 0.6), m);
  }
}

/** A peak cut in facets, its top left white from .line of its height up */
export function peak(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, h: number, rock: Color3, seed: number, line = 0.52): void {
  const ways = 7, snow = stain(0.97, 0.97, 0.95), n = ways * 2;
  const ring = (t: number, k: number): Vector3 => {
    const a = (k / n) * Math.PI * 2 + hash(seed, 1) * 6, out = k % 2 ? 0.66 : 0.92 + 0.16 * hash(seed + k, 2), up = t <= 0 ? 0 : t >= 1 ? 1 : t + (k % 2 ? 0.07 : -0.06) + (hash(seed + k, 3) - 0.5) * 0.08;
    return new Vector3(x + Math.cos(a) * r * out * (1 - up), y - 0.1 + h * up, z + Math.sin(a) * r * out * (1 - up));
  };
  // each facet has corners of its own, so its edges stay sharp
  const face = (t0: number, t1: number, tint: Color3) => {
    const g: Geo = { p: [], i: [] };
    for (let k = 0; k < n; k++) {
      const a = ring(t0, k), b = ring(t0, (k + 1) % n), c = ring(t1, (k + 1) % n), d = ring(t1, k), q = g.p.length / 3;
      for (const v of t1 >= 1 ? [a, b, d] : [a, b, c, d]) g.p.push(v.x, v.y, v.z);
      g.i.push(q, q + 1, q + 2);
      if (t1 < 1) g.i.push(q, q + 2, q + 3);
    }
    shop.put(wood, facing(g, (px, _y, pz) => [px - x, 0.3, pz - z]), undefined, { tint });
  };
  face(0, line, rock);
  face(line, 1, snow);
}

/** Standing stones in a ring, `r` m across the half, some of them still joined by a lintel, its door toward `way` */
export function stoneRing(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, tall: number, way: number, seed: number): void {
  const n = 9, grey = stain(0.66, 0.62, 0.57), pale = stain(0.85, 0.81, 0.74), place = (k: number) => way + ((k + 0.5) / n) * Math.PI * 2;
  for (let k = 0; k < n; k++) {
    if (k === 4) continue; // one has fallen
    const a = place(k), h = tall * (0.92 + 0.16 * hash(seed + k, 1));
    shop.put(wood, box(1.5, h, 0.8), at(x + Math.cos(a) * r, y - 0.1, z + Math.sin(a) * r, Math.PI / 2 - a, 1, 1, 1, (hash(seed + k, 2) - 0.5) * 0.06, (hash(seed + k, 3) - 0.5) * 0.06), { tint: between(grey, pale, hash(seed + k, 4)) });
    if (k % 3 === 0) { const b = place(k + 1), mx = (Math.cos(a) + Math.cos(b)) / 2, mz = (Math.sin(a) + Math.sin(b)) / 2; shop.put(wood, box(r * 0.95, 0.55, 0.95), at(x + mx * r, y + tall * 1.04, z + mz * r, Math.PI / 2 - Math.atan2(mz, mx)), { tint: pale }); }
  }
  shop.put(wood, box(tall, 0.8, 1.4), at(x + Math.cos(place(4)) * r * 1.35, y - 0.05, z + Math.sin(place(4)) * r * 1.35, 0.7), { tint: grey });
}

// ---- the sea's --------------------------------------------------------------------------------------------------------------------

/** The compass, brass let into the resin: a star of eight points in two rings, `r` m from its middle to a long point */
export function compass(shop: ReliefShop, bright: Paint, dark: Paint, x: number, z: number, r: number, y: number): void {
  for (const [ways, long, wide, turned, up] of [[4, 0.62, 0.13, 45, 0], [4, 1, 0.17, 0, 0.03]] as const) for (let k = 0; k < ways; k++) for (const side of [-1, 1]) {
    // each point is two slopes that meet along its middle, one in the light and one out of it
    const a = (turned + k * 90) * DEG, tip: Pt = [x + Math.sin(a) * r * long, z + Math.cos(a) * r * long], b = a + side * 45 * DEG, w = r * wide * 1.42;
    shop.put(side > 0 ? bright : dark, facing({ p: [x, y + up, z, tip[0], y + up, tip[1], x + Math.sin(b) * w, y + up, z + Math.cos(b) * w], i: [0, 1, 2] }, () => [0, 1, 0]));
  }
  for (const [q, w] of [[0.7, 0.008], [0.78, 0.018]] as const) {
    const g: Geo = { p: [], i: [] }, n = 72;
    for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2; for (const s of [-1, 1]) g.p.push(x + Math.sin(a) * r * (q + s * w), y - 0.01, z + Math.cos(a) * r * (q + s * w)); if (k < n) g.i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); }
    shop.put(bright, facing(g, () => [0, 1, 0]));
  }
}

/** A toy ship under two sails, `long` m from stem to stern, its bow toward `way` (radians round from x) */
export function ship(shop: ReliefShop, wood: Paint, cloth: Paint, x: number, y: number, z: number, long: number, way: number, sail: Color3): void {
  const half = long / 2, beam = (t: number) => half * 0.33 * (1 - t * t) * (t < 0 ? 1.12 : 1), n = 14;
  const hull = (out: number): Pt[] => [...Array.from({ length: n + 1 }, (_, k): Pt => { const t = (k / n) * 2 - 1; return [t * half * out, beam(t) * out]; }), ...Array.from({ length: n - 1 }, (_, k): Pt => { const t = 1 - ((k + 1) / n) * 2; return [t * half * out, -beam(t) * out]; })];
  const m = at(x, y, z, -way), deck = long * 0.1;
  shop.put(wood, sawn(hull(1), deck, -0.4), m, { tint: stain(0.62, 0.34, 0.15) });
  shop.put(wood, cap(hull(1), deck), m, { tint: stain(0.5, 0.26, 0.1) });
  shop.put(wood, cap(hull(0.8), deck + 0.03), m, { tint: stain(0.9, 0.68, 0.4) });
  for (const [mx, tall, wide] of [[0.14, 0.62, 0.3], [-0.18, 0.5, 0.25]] as const) {
    shop.put(wood, turn(new Profile([[0, long * 0.014], [long * tall, long * 0.01]]), 7, 1), at(mx * long, deck, 0).multiply(m), { tint: BARK });
    // a square sail filled by the wind
    const g: Geo = { p: [], i: [] }, rows = 4, cols = 6;
    for (let j = 0; j <= rows; j++) for (let k = 0; k <= cols; k++) { const u = (k / cols) * 2 - 1, v = j / rows; g.p.push(mx * long + long * (0.02 + 0.07 * (1 - u * u) * (0.35 + 0.65 * Math.sin(v * Math.PI))), deck + long * (0.1 + (tall - 0.14) * v), u * long * wide * (1 - 0.12 * v)); }
    for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) { const q = j * (cols + 1) + k, e = q + cols + 1; g.i.push(q, e, q + 1, q + 1, e, e + 1); }
    for (const side of [1, -1]) shop.put(cloth, facing({ p: g.p.slice(), i: g.i.slice() }, () => [side, 0, 0]), m, { tint: sail });
  }
}

/** A wing, a door: a flat thing sawn from board */
export const cutBoard = cutout;

/** The frame round a table `r` m across the half: walnut with a pale bead, standing a little over what is laid on it at `top`, down to the bench */
export function rimRound(shop: ReliefShop, wood: Paint, r: number, top: number, foot: number): void {
  const n = 144, bands: Array<[Pt, Pt, Color3]> = [];
  const walk: Array<[number, number, Color3]> = [[-0.1, -0.3, BARK], [0.1, 0.75, BARK], [0.6, 1.05, WALNUT], [1.5, 1.05, WALNUT], [1.6, 1.3, HONEY], [2.2, 1.3, HONEY], [2.3, 0.95, WALNUT], [3.1, 0.6, WALNUT], [3.3, foot - top, WALNUT]];
  for (let k = 1; k < walk.length; k++) bands.push([[walk[k - 1][0], walk[k - 1][1]], [walk[k][0], walk[k][1]], walk[k][2]]);
  for (const [a, b, tint] of bands) {
    const g: Geo = { p: [], i: [] };
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      g.p.push(c * (r + a[0]), top + a[1], s * (r + a[0]), c * (r + b[0]), top + b[1], s * (r + b[0]));
      if (k < n) { const q = k * 2; g.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const out = a[1] - b[1], up = b[0] - a[0];
    shop.put(wood, facing(g, (x, _y, z) => { const l = Math.hypot(x, z) || 1; return [(x / l) * out, up, (z / l) * out]; }), undefined, { tint });
  }
}

// ---- the panel behind -----------------------------------------------------------------------------------------------------------------

export interface PanelLook {
  /** How long the panel is round its curve, and where its foot and its top are, m */
  long: number; foot: number; top: number;
  /** The sky's boards from the horizon up, the hills' from the farthest to the nearest: rolling, `steep` as peaks, or `flat` as mesas are, in storeys; `leaf`: what grows on them, green unless told */
  sky: Color3Like[]; hills: Array<{ up: number; rough: number; colour: Color3Like; steep?: boolean; flat?: boolean; trees?: boolean | "firs"; leaf?: Color3Like }>;
  /** The sea before them, from the horizon down: how high each board stands */
  sea?: Array<{ up: number; colour: Color3Like }>;
  cloud: Color3Like; clouds: number;
  /** At night: a moon laid on the sky, how far along it (0 to 1), how high its middle and how far across the half, m; and how many stars */
  moon?: { at: number; up: number; r: number; colour?: Color3Like }; stars?: number;
}
type Color3Like = readonly [number, number, number];

/** A sky and hills of boards laid one before another, each with its grain, its burnt edge and the shade it throws on the one behind */
export function boardSky(scene: Scene, name: string, look: PanelLook): DynamicTexture {
  const w = 4096, h = 1024, tall = look.top - look.foot, tex = new DynamicTexture(name, { width: w, height: h }, scene, true), ctx = tex.getContext() as CanvasRenderingContext2D;
  const css = (c: Color3Like, k = 1) => `rgb(${c.map((v) => Math.round(Math.min(1, v * k) * 255)).join(",")})`;
  // drawn in metres: along the panel, and up from the ground
  ctx.setTransform(w / look.long, 0, 0, -h / tall, 0, (h * look.top) / tall);
  ctx.lineJoin = ctx.lineCap = "round";
  const grains = [ctx.createPattern(grainTile(11, 3.2, 3), "repeat")!, ctx.createPattern(grainTile(14, 4.4, 9), "repeat")!];
  /** One board: `path` traces it. The shade falls to the lower right, as on the campaign's map */
  const lay = (path: () => void, colour: string, o: { shade?: number; edge?: number; grain?: number; run?: number; across?: number; way?: Pt }) => {
    ctx.save();
    if (o.shade) { ctx.shadowColor = `rgba(24,34,58,${o.shade})`; ctx.shadowBlur = 18; ctx.shadowOffsetX = (o.way ?? [5, 9])[0]; ctx.shadowOffsetY = (o.way ?? [5, 9])[1]; }
    ctx.beginPath(); path(); ctx.fillStyle = colour; ctx.fill();
    ctx.restore();
    if (o.grain) {
      ctx.save();
      const across = o.across ?? 9, pattern = grains[o.run ? 1 : 0];
      pattern.setTransform(new DOMMatrix().rotate(((o.run ?? 0) * 180) / Math.PI).scale((across * 3.4) / 512, across / 256));
      ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = o.grain;
      ctx.beginPath(); path(); ctx.fillStyle = pattern; ctx.fill();
      ctx.restore();
    }
    if (o.edge) for (const [q, a] of [[3.4, 0.12], [1.8, 0.2], [0.8, 0.62]] as const) { ctx.lineWidth = o.edge * q; ctx.strokeStyle = `rgba(62,34,16,${a})`; ctx.beginPath(); path(); ctx.stroke(); }
  };
  const over = (edge: (s: number) => number, to: number) => () => { ctx.moveTo(-4, to); for (let s = -4; s <= look.long + 4; s += 1.2) ctx.lineTo(s, edge(s)); ctx.lineTo(look.long + 4, to); ctx.closePath(); };
  // the sky: pale at the horizon, each board above it a deeper blue and in front
  ctx.fillStyle = css(look.sky[0]);
  ctx.fillRect(-1, look.foot - 1, look.long + 2, tall + 2);
  lay(() => ctx.rect(-1, look.foot - 1, look.long + 2, tall + 2), css(look.sky[0]), { grain: 0.32, across: 16 });
  look.sky.slice(1).forEach((c, k) => {
    const y = 13 + k * 7.2, edge = (s: number) => y + (noise(s * 0.021, k * 3.1, 50 + k) - 0.5) * 9 + (noise(s * 0.085, k, 60 + k) - 0.5) * 2;
    lay(over(edge, look.top + 3), css(c), { shade: 0.34, grain: 0.42, across: 15 + k, way: [4, 12] });
  });
  // the stars, pegs let into the sky, and the moon with its hollows, a board of its own
  for (let k = 0; k < (look.stars ?? 0); k++) {
    const s = hash(k, 31) * look.long, y = 15 + hash(k, 32) ** 0.8 * (look.top - 17), r = 0.09 + 0.17 * hash(k, 33) ** 3, g = ctx.createRadialGradient(s, y, r * 0.3, s, y, r * 4);
    g.addColorStop(0, "rgba(255,240,200,0.5)"); g.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s, y, r * 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgb(255,244,214)"; ctx.beginPath(); ctx.arc(s, y, r, 0, Math.PI * 2); ctx.fill();
  }
  if (look.moon) {
    const { at: q, up, r, colour = [1, 0.95, 0.8] } = look.moon, s = q * look.long, g = ctx.createRadialGradient(s, up, r * 0.9, s, up, r * 3.4);
    g.addColorStop(0, "rgba(255,238,196,0.42)"); g.addColorStop(0.4, "rgba(214,214,255,0.14)"); g.addColorStop(1, "rgba(214,214,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s, up, r * 3.4, 0, Math.PI * 2); ctx.fill();
    lay(() => ctx.arc(s, up, r, 0, Math.PI * 2), css(colour), { shade: 0.5, edge: 0.12, grain: 0.3, across: 6, run: 0.3 });
    for (const [a, b, w] of [[-0.34, 0.3, 0.2], [0.3, 0.06, 0.26], [-0.1, -0.42, 0.16], [0.42, 0.5, 0.11], [-0.55, -0.16, 0.1]]) { ctx.fillStyle = css(colour, 0.86); ctx.strokeStyle = "rgba(120,84,50,0.3)"; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.arc(s + a * r, up + b * r, w * r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  }
  // clouds, each of two or three boards
  for (let k = 0; k < look.clouds; k++) {
    const s = ((k + 0.5 + (hash(k, 11) - 0.5) * 0.7) / look.clouds) * look.long, y = 17 + hash(k, 12) * 11, wide = 11 + hash(k, 13) * 13;
    const lobes = Array.from({ length: 6 }, (_, j) => ({ x: ((j + 0.5) / 6 - 0.5) * wide * 1.5, r: wide * (0.17 + 0.2 * Math.sin(((j + 0.5) / 6) * Math.PI) * (0.7 + 0.6 * hash(k * 7 + j, 14))) }));
    [1, 0.76, 0.5].forEach((q, j) => {
      const up = j * wide * 0.018;
      // a heap of rounds on a flat foot, run into one outline by drawing them before the edge is
      const path = () => { for (const l of lobes) { ctx.moveTo(s + l.x * q + l.r * q, y + up + l.r * 0.5); ctx.arc(s + l.x * q, y + up + l.r * 0.5, l.r * q, 0, Math.PI * 2); } };
      ctx.save();
      ctx.beginPath(); ctx.rect(s - wide * 2, y + up - wide * 0.02 * (3 - j), wide * 4, wide * 3); ctx.clip();
      if (j === 0) { ctx.save(); ctx.shadowColor = "rgba(24,44,84,0.4)"; ctx.shadowBlur = 22; ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 14; }
      ctx.strokeStyle = "rgba(96,70,48,0.75)"; ctx.lineWidth = 0.34; ctx.beginPath(); path(); ctx.stroke();
      if (j === 0) ctx.restore();
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.rect(s - wide * 2, y + up - wide * 0.02 * (3 - j), wide * 4, wide * 3); ctx.clip();
      lay(path, css(look.cloud, 0.95 + j * 0.04), { grain: 0.24, across: 7, run: 0.02 });
      ctx.restore();
    });
  }
  // the land, board before board (a storey of a mesa: its side steep, its top level)
  const storey = (n: number, from: number): number => { const t = Math.min(1, Math.max(0, (n - from) / 0.035)); return t * t * (3 - 2 * t); };
  look.hills.forEach((b, k) => {
    const edge = (s: number) => {
      const u = noise(s * 0.028, k * 5.3, 70 + k), v = noise(s * 0.09, k * 2.7, 80 + k);
      if (b.flat) return b.up + b.rough * (0.62 * storey(noise(s * 0.036, k * 5.3, 70 + k), 0.46) + 0.38 * storey(noise(s * 0.036, k * 5.3, 70 + k), 0.62)) + (v - 0.5) * 0.7;
      return b.up + (b.steep ? (Math.abs(((s * 0.047 + u * 1.5) % 1) - 0.5) * 2 * 0.8 + 0.35 * v) * b.rough : (u - 0.5) * 2 * b.rough + (v - 0.5) * b.rough * 0.5);
    };
    const run = k % 2 ? 0.16 : -0.12;
    lay(over(edge, look.foot - 3), css(b.colour), { shade: 0.42, edge: 0.1 + 0.05 * k, grain: 0.62, run, across: 7, way: [9, -5] });
    // a second board on it, a little down from its edge
    lay(over((s) => edge(s) - 1.5 - 1.6 * noise(s * 0.05, k, 90 + k), look.foot - 3), css(b.colour, 0.95), { shade: 0.3, edge: 0.05 + 0.04 * k, grain: 0.62, run, across: 7, way: [6, -4] });
    if (!b.trees) return;
    for (let j = 0; j < 90; j++) {
      const s = hash(j, 21 + k) * look.long, thick = noise(s * 0.07, 4, 95 + k);
      if (thick < 0.45) continue;
      const y = edge(s) - 0.4 - hash(j, 22) * 1.6, r = 0.7 + hash(j, 23) * 0.8;
      if (thick > 0.62 || b.trees === "firs") { for (let t = 0; t < 3; t++) { ctx.beginPath(); ctx.moveTo(s - r * (1 - t * 0.24), y + t * r * 0.95); ctx.lineTo(s, y + (t + 1.7) * r * 0.95); ctx.lineTo(s + r * (1 - t * 0.24), y + t * r * 0.95); ctx.closePath(); ctx.fillStyle = css(b.leaf ?? [0.2, 0.42, 0.3], 1 + t * 0.12); ctx.fill(); } continue; }
      const g = ctx.createRadialGradient(s - r * 0.35, y + r * 1.4, r * 0.1, s, y + r, r * 1.05);
      const leaf = b.leaf; g.addColorStop(0, css(leaf ?? [0.72, 0.84, 0.36], leaf ? 1.5 : 1)); g.addColorStop(0.6, css(leaf ?? [0.46, 0.66, 0.22])); g.addColorStop(1, css(leaf ?? [0.26, 0.44, 0.16], leaf ? 0.6 : 1));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s, y + r, r, 0, Math.PI * 2); ctx.fill();
    }
  });
  look.sea?.forEach((b, k) => {
    const edge = (s: number) => b.up + (noise(s * 0.035, k * 4.7, 110 + k) - 0.5) * 1.5 * (k ? 1 : 0.35) + (noise(s * 0.16, k, 120 + k) - 0.5) * 0.35;
    lay(over(edge, look.foot - 3), css(b.colour), { shade: 0.34, grain: 0.42, across: 9 + k * 2, way: [5, -4] });
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const top = look.sky[look.sky.length - 1];
  tex.metadata = { skyTop: [top[0] * 255, top[1] * 255, top[2] * 255] } satisfies PaintedSky;
  tex.update();
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  return tex;
}
