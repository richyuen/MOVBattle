// The diorama workshop: every Turned wood map is a hand-built toy set on a workbench. Felt lawns on plywood boards whose cut edges show their
// layers, poured resin water, lathe-turned trees on round feet, painted toy blocks, all lit by a warm work lamp. Map designs build from these
// parts so the maps belong together; a map adds its own big idea on top.
//
// Rules the parts keep (map/redesign/kit.ts): nothing here moves the layout, no Math.random (the battle draws from it; use `hash`), only the
// ground is pickable, and no saturated red or blue anywhere (those are the teams' enamel).
import {
  Color3, DynamicTexture, StandardMaterial, Matrix, Mesh, MeshBuilder, PBRMetallicRoughnessMaterial, RawCubeTexture, SphericalPolynomial, Texture, Vector3, VertexBuffer, VertexData,
  type Scene, type ShadowGenerator,
} from "@babylonjs/core";
import { Profile, ballGeo, facing, grained, turn, type Geo, type Pt } from "../../../units/redesign/wood/shop";
import { polishOn } from "../../../render/polish";
import { rippleTexture, SHIMMER } from "../../../render/ambient";

export { Profile, ballGeo, turn, type Geo, type Pt };

/** A repeatable 0..1 value for (a, b): the set's only source of variety */
export function hash(a: number, b = 0): number {
  const s = Math.sin(a * 12.9898 + b * 78.233 + 0.5) * 43758.5453;
  return s - Math.floor(s);
}

export const DEG = Math.PI / 180;
export const rgb = (r: number, g: number, b: number): Color3 => new Color3(r, g, b);

// ---- paints ------------------------------------------------------------------------------------------------------

export interface Paint {
  mat: PBRMetallicRoughnessMaterial;
  /** Lathe grain streaks for turned parts (0 = none) */
  grain: number;
  /** World-planar uv scale (metres per texture tile) when the paint carries a texture */
  tile?: number;
}

/** How much richer every set paint is than its recipe (1 = as written), and how much glossier (roughness is multiplied by GLOSS) */
export const SATURATE = 1.35;
export const GLOSS = 0.5;

/** The colour with its saturation scaled by k (value kept), clamped */
export function vivid(c: Color3, k: number): Color3 {
  const max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b);
  if (max <= 0 || max === min) return c.clone();
  const sat = Math.min(1, ((max - min) / max) * k);
  const f = (v: number) => max - (max - v) * (sat / ((max - min) / max));
  return new Color3(Math.max(0, f(c.r)), Math.max(0, f(c.g)), Math.max(0, f(c.b)));
}

interface Bucket { paint: Paint; pick: boolean; p: number[]; n: number[]; i: number[]; c: number[]; uv: number[] }

/** Collects the set's parts by paint and hands each group over as one static mesh */
export class SetShop {
  private readonly buckets = new Map<string, Bucket>();
  private count = 0;

  constructor(readonly scene: Scene, readonly prefix: string) {}

  paint(name: string, color: Color3, opts: { rough?: number; metal?: number; glow?: number; alpha?: number; grain?: number; texture?: Texture; tile?: number } = {}): Paint {
    const mat = new PBRMetallicRoughnessMaterial(`${this.prefix}_${name}`, this.scene);
    // the house finish: every paint a little richer and glossier than asked, so the sets read as lacquered toys and not as felt and chalk
    color = vivid(color, SATURATE);
    mat.baseColor = color;
    mat.roughness = Math.min(0.42, (opts.rough ?? 0.6) * GLOSS);
    mat.metallic = opts.metal ?? 0;
    // The room shows in lacquer, not in felt (studioCube): a matt recipe mirrors little of it, or the wall's pale colour lay over every lawn
    (mat as unknown as { _environmentIntensity: number })._environmentIntensity = Math.min(1, Math.max(0.12, 1.6 - 2 * (opts.rough ?? 0.6))); // PBRMaterial's environmentIntensity, which this simpler class keeps to itself
    // A little self-light, as the unit enamels have, so shade stays the paint's own hue under the lamp and not mud
    mat.emissiveColor = color.scale(opts.glow ?? 0.06);
    if (opts.texture) mat.baseTexture = opts.texture;
    if (opts.alpha !== undefined && opts.alpha < 1) {
      mat.alpha = opts.alpha;
      mat.transparencyMode = 2;
    }
    return { mat, grain: opts.grain ?? 0, tile: opts.tile };
  }

  /** Adds a part (`m` places it in the world). `pick`: units may be placed on it (the ground). `tint` multiplies its vertex colours. */
  put(paint: Paint, g: Geo, m?: Matrix, opts: { pick?: boolean; tint?: Color3 } = {}): void {
    if (paint.grain && !g.c) grained(g, paint.grain);
    const pick = !!opts.pick;
    const key = `${paint.mat.uniqueId}:${pick}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, (b = { paint, pick, p: [], n: [], i: [], c: [], uv: [] }));
    const base = b.p.length / 3;
    const p: number[] = [];
    const v = new Vector3();
    for (let q = 0; q < g.p.length; q += 3) {
      if (m) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v); p.push(v.x, v.y, v.z); }
      else p.push(g.p[q], g.p[q + 1], g.p[q + 2]);
    }
    const n: number[] = [];
    VertexData.ComputeNormals(p, g.i, n);
    const t = opts.tint;
    for (let q = 0; q < p.length / 3; q++) {
      b.p.push(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]);
      b.n.push(n[q * 3], n[q * 3 + 1], n[q * 3 + 2]);
      const c = g.c ? [g.c[q * 4], g.c[q * 4 + 1], g.c[q * 4 + 2]] : [1, 1, 1];
      b.c.push(c[0] * (t?.r ?? 1), c[1] * (t?.g ?? 1), c[2] * (t?.b ?? 1), 1);
      // world-planar uvs: top faces take x, z; walls take their run and height
      const tile = paint.tile ?? 4;
      const steep = Math.abs(n[q * 3 + 1]) < 0.6;
      const across = Math.abs(n[q * 3]) > Math.abs(n[q * 3 + 2]) ? p[q * 3 + 2] : p[q * 3];
      b.uv.push((steep ? across : p[q * 3]) / tile, (steep ? p[q * 3 + 1] : p[q * 3 + 2]) / tile);
    }
    for (const q of g.i) b.i.push(q + base);
  }

  /** Makes the meshes: static, shadowed, unpickable except the ground */
  finish(): Mesh[] {
    const shadows = this.scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    const out: Mesh[] = [];
    for (const b of this.buckets.values()) {
      if (!b.i.length) continue;
      // 32-bit indices are fine on every target; one mesh per paint keeps the draw calls to the paint count
      const mesh = new Mesh(`${this.prefix}_${b.paint.mat.name}_${this.count++}`, this.scene);
      const d = new VertexData();
      d.positions = b.p; d.normals = b.n; d.indices = b.i; d.colors = b.c; d.uvs = b.uv;
      d.applyToMesh(mesh);
      mesh.material = b.paint.mat;
      mesh.isPickable = b.pick;
      mesh.receiveShadows = true;
      if (b.paint.mat.alpha >= 1) shadows?.addShadowCaster(mesh, false);
      mesh.freezeWorldMatrix();
      out.push(mesh);
    }
    this.buckets.clear();
    return out;
  }
}

// ---- textures -----------------------------------------------------------------------------------------------------

/** Felt: fine fibres in two tones over a soft mottle, tiling */
export function feltTexture(scene: Scene, name: string, size = 256): DynamicTexture {
  const tex = new DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#e6e6e6";
  ctx.fillRect(0, 0, size, size);
  // mottle: big soft blots
  for (let k = 0; k < 60; k++) {
    const x = hash(k, 1) * size, y = hash(k, 2) * size, r = 10 + hash(k, 3) * 40, l = 170 + hash(k, 4) * 70;
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, `rgba(${l},${l},${l},0.35)`);
      g.addColorStop(1, `rgba(${l},${l},${l},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  // fibres: short curled strokes, light and dark
  for (let k = 0; k < 2600; k++) {
    const x = hash(k, 11) * size, y = hash(k, 12) * size, a = hash(k, 13) * Math.PI * 2, len = 2 + hash(k, 14) * 6;
    const l = hash(k, 15) > 0.5 ? 240 : 150;
    ctx.strokeStyle = `rgba(${l},${l},${l},${0.1 + hash(k, 16) * 0.12})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + 0.8) * len * 0.6, y + Math.sin(a + 0.8) * len * 0.6, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

/** Board grain: long wavy streaks with a few knots, for plank tops, the bench and block faces */
export function grainTexture(scene: Scene, name: string, size = 256): DynamicTexture {
  const tex = new DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#efefef";
  ctx.fillRect(0, 0, size, size);
  for (let row = 0; row < size; row += 1) {
    const v = Math.sin(row * 0.21 + Math.sin(row * 0.037) * 4) * 0.5 + Math.sin(row * 0.73 + 1.3) * 0.25;
    const l = Math.round(232 + v * 22);
    ctx.fillStyle = `rgb(${l},${l},${l})`;
    // each streak wanders a little across the board
    ctx.fillRect(0, row, size, 1);
  }
  for (let k = 0; k < 14; k++) {
    const y = hash(k, 21) * size, amp = 2 + hash(k, 22) * 4, ph = hash(k, 23) * 6;
    ctx.strokeStyle = `rgba(90,90,90,${0.12 + hash(k, 24) * 0.12})`;
    ctx.lineWidth = 0.8 + hash(k, 25) * 1.4;
    ctx.beginPath();
    for (let x = -2; x <= size + 2; x += 4) {
      const yy = y + Math.sin(x / size * Math.PI * 2 * 2 + ph) * amp;
      if (x < 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  for (let k = 0; k < 2; k++) {
    const x = hash(k, 31) * size, y = hash(k, 32) * size;
    for (let r = 9; r > 1; r -= 2) {
      ctx.strokeStyle = `rgba(80,80,80,${0.25})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.8, r * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

// ---- the house palette -------------------------------------------------------------------------------------------

/** The paints every map shares. Colours are muted on purpose: the armies' red and blue enamel must be the loudest thing on the board. */
export function housePaints(shop: SetShop) {
  const scene = shop.scene;
  const felt = feltTexture(scene, `${shop.prefix}_feltTex`);
  const grain = grainTexture(scene, `${shop.prefix}_grainTex`);
  return {
    felt,
    grain,
    /** spring felt: the lawn */
    meadow: shop.paint("meadowFelt", rgb(0.5, 0.66, 0.3), { rough: 1, texture: felt, tile: 3.5, glow: 0.08 }),
    /** a darker felt for paths and shade */
    moss: shop.paint("mossFelt", rgb(0.36, 0.5, 0.22), { rough: 1, texture: felt, tile: 3.5, glow: 0.08 }),
    /** a light buttercup felt for appliqué patches */
    lime: shop.paint("limeFelt", rgb(0.66, 0.76, 0.34), { rough: 1, texture: felt, tile: 3.5, glow: 0.08 }),
    /** sand felt */
    sand: shop.paint("sandFelt", rgb(0.88, 0.76, 0.52), { rough: 1, texture: felt, tile: 3.5, glow: 0.08 }),
    /** plywood edges: white base, the layers come from vertex colours (`plyWall`) */
    ply: shop.paint("plyEdge", rgb(1, 1, 1), { rough: 0.7, texture: grain, tile: 6, glow: 0.05 }),
    /** the workbench and boards */
    bench: shop.paint("benchOak", rgb(0.62, 0.38, 0.18), { rough: 0.55, texture: grain, tile: 9, glow: 0.04 }),
    maple: shop.paint("maple", rgb(1, 0.66, 0.32), { rough: 0.45, grain: 0.35, glow: 0.06 }),
    oak: shop.paint("oak", rgb(0.6, 0.3, 0.1), { rough: 0.45, grain: 0.5, glow: 0.04 }),
    walnut: shop.paint("walnut", rgb(0.2, 0.08, 0.03), { rough: 0.4, grain: 0.35, glow: 0.02 }),
    brass: shop.paint("brass", rgb(0.9, 0.62, 0.2), { rough: 0.3, metal: 0.45, glow: 0.05 }),
    /** chalk paints for toy blocks: muted so they never read as a team */
    ochre: shop.paint("ochre", rgb(0.86, 0.62, 0.22), { rough: 0.35, texture: grain, tile: 3, glow: 0.07 }),
    sage: shop.paint("sage", rgb(0.55, 0.66, 0.46), { rough: 0.35, texture: grain, tile: 3, glow: 0.07 }),
    cream: shop.paint("cream", rgb(0.93, 0.87, 0.72), { rough: 0.35, texture: grain, tile: 3, glow: 0.07 }),
    plum: shop.paint("plum", rgb(0.46, 0.3, 0.38), { rough: 0.35, texture: grain, tile: 3, glow: 0.07 }),
    terracotta: shop.paint("terracotta", rgb(0.78, 0.46, 0.28), { rough: 0.35, texture: grain, tile: 3, glow: 0.07 }),
    /** turned tree crowns: glossy enamel greens */
    leafLight: shop.paint("leafLight", rgb(0.52, 0.68, 0.26), { rough: 0.22, glow: 0.08 }),
    leafDark: shop.paint("leafDark", rgb(0.3, 0.48, 0.2), { rough: 0.22, glow: 0.08 }),
    leafOlive: shop.paint("leafOlive", rgb(0.6, 0.62, 0.26), { rough: 0.22, glow: 0.08 }),
  };
}
export type HousePaints = ReturnType<typeof housePaints>;

// ---- shapes ------------------------------------------------------------------------------------------------------

/** Signed area of an outline (x, z): > 0 when it runs anticlockwise seen from above (+Y) */
function area(pts: Pt[]): number {
  let a = 0;
  for (let j = 0; j < pts.length; j++) { const p = pts[j], q = pts[(j + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}

/** Ear-clipping triangulation of a simple outline; returns index triples into `pts` */
export function earclip(pts: Pt[]): number[] {
  const idx = pts.map((_, j) => j);
  if (area(pts) < 0) idx.reverse();
  const out: number[] = [];
  const cross = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p: Pt, a: Pt, b: Pt, c: Pt) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    let clipped = false;
    for (let j = 0; j < idx.length; j++) {
      const ia = idx[(j + idx.length - 1) % idx.length], ib = idx[j], ic = idx[(j + 1) % idx.length];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      if (cross(a, b, c) <= 1e-9) continue;
      let ok = true;
      for (const o of idx) if (o !== ia && o !== ib && o !== ic && inside(pts[o], a, b, c)) { ok = false; break; }
      if (!ok) continue;
      out.push(ia, ib, ic);
      idx.splice(j, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (idx.length === 3) out.push(idx[0], idx[1], idx[2]);
  return out;
}

/** A flat cap over an outline (x, z) at height y, facing up (or down) */
export function cap(outline: Pt[], y: number, down = false): Geo {
  const tri = earclip(outline);
  const p = outline.flatMap(([x, z]) => [x, y, z]);
  return facing({ p, i: tri }, () => [0, down ? -1 : 1, 0]);
}

/** Joins two geos into one */
export function merge(...gs: Geo[]): Geo {
  const out: Geo = { p: [], i: [], c: [] };
  const withColour = gs.some((g) => g.c);
  for (const g of gs) {
    const base = out.p.length / 3;
    out.p.push(...g.p);
    out.i.push(...g.i.map((q) => q + base));
    if (withColour) for (let q = 0; q < g.p.length / 3; q++) out.c!.push(...(g.c ? g.c.slice(q * 4, q * 4 + 4) : [1, 1, 1, 1]));
  }
  if (!withColour) delete out.c;
  return out;
}

/** Plywood layers from the top down: thick pale birch plies with a thin dark glue line between, every ply a slightly different shade */
const PLY_TONES: [number, number, number][] = [[1, 0.86, 0.6], [0.95, 0.76, 0.5], [1, 0.9, 0.66], [0.9, 0.7, 0.44]];

/**
 * A cut plywood edge along a closed (or open) outline, from `top` down to `bottom`, facing outward. Its face shows the stack of plies as
 * horizontal bands (vertex colours over the `ply` paint), each ply `ply` m thick with a dark glue line.
 */
export function plyWall(outline: Pt[], top: number, bottom: number, opts: { closed?: boolean; ply?: number; inward?: boolean; seed?: number } = {}): Geo {
  const plyH = opts.ply ?? 0.9;
  const closed = opts.closed ?? true;
  const ccw = area(outline) > 0;
  const g: Geo = { p: [], i: [], c: [] };
  const bands: [number, number, [number, number, number]][] = [];
  let y = top, k = opts.seed ?? 0;
  while (y > bottom + 1e-4) {
    const glue = Math.min(0.06, y - bottom);
    bands.push([y, y - glue, [0.3, 0.17, 0.08]]);
    y -= glue;
    const h = Math.min(plyH * (0.8 + hash(k, 7) * 0.4), y - bottom);
    if (h <= 0) break;
    bands.push([y, y - h, PLY_TONES[k % PLY_TONES.length]]);
    y -= h;
    k++;
  }
  const segs = closed ? outline.length : outline.length - 1;
  for (let s = 0; s < segs; s++) {
    const a = outline[s], b = outline[(s + 1) % outline.length];
    for (const [y0, y1, col] of bands) {
      const base = g.p.length / 3;
      g.p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
      for (let q = 0; q < 4; q++) g.c!.push(col[0], col[1], col[2], 1);
      // the face looks to the outline's right when it runs anticlockwise (its outside); `inward` turns it to the inside (a tray's inner wall)
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const sgn = (ccw ? 1 : -1) * (opts.inward ? -1 : 1);
      const quad = facing({ p: g.p.slice(base * 3), i: [0, 1, 2, 0, 2, 3] }, () => [dz * sgn, 0, -dx * sgn]);
      g.i.push(...quad.i.map((q) => q + base));
    }
  }
  return g;
}

/** A flat-topped board cut to an outline: felt (or any paint) on top, plywood layers round its edge. Returns [top, edge] geos. */
export function board(outline: Pt[], top: number, bottom: number, ply = 0.9): [Geo, Geo] {
  return [cap(outline, top), plyWall(outline, top, bottom, { ply })];
}

/** A grid sheet over a rectangle shaped by a height field; cells for which `keep` is false are left out */
export function sheet(height: (x: number, z: number) => number, x0: number, x1: number, z0: number, z1: number, step: number, keep: (x: number, z: number) => boolean = () => true): Geo {
  const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step));
  const p: number[] = [], i: number[] = [];
  for (let a = 0; a <= nz; a++) for (let b = 0; b <= nx; b++) {
    const x = x0 + ((x1 - x0) * b) / nx, z = z0 + ((z1 - z0) * a) / nz;
    p.push(x, height(x, z), z);
  }
  for (let a = 0; a < nz; a++) for (let b = 0; b < nx; b++) {
    const cx = x0 + ((x1 - x0) * (b + 0.5)) / nx, cz = z0 + ((z1 - z0) * (a + 0.5)) / nz;
    if (!keep(cx, cz)) continue;
    const e = a * (nx + 1) + b, f = e + nx + 1;
    i.push(e, f, e + 1, e + 1, f, f + 1);
  }
  return { p, i };
}

/** A rectangular box (w along x, h up, d along z) sitting on y = 0, with flat faces */
export function box(w: number, h: number, d: number): Geo {
  const x = w / 2, z = d / 2;
  const faces: number[][] = [
    [-x, h, -z, -x, h, z, x, h, z, x, h, -z], // top
    [-x, 0, z, -x, 0, -z, x, 0, -z, x, 0, z], // bottom
    [-x, 0, -z, -x, h, -z, x, h, -z, x, 0, -z], // -z
    [x, 0, z, x, h, z, -x, h, z, -x, 0, z], // +z
    [-x, 0, z, -x, h, z, -x, h, -z, -x, 0, -z], // -x
    [x, 0, -z, x, h, -z, x, h, z, x, 0, z], // +x
  ];
  const normals = [[0, 1, 0], [0, -1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]];
  const p: number[] = [], i: number[] = [];
  faces.forEach((f, k) => {
    const base = p.length / 3;
    p.push(...f);
    const quad = facing({ p: f, i: [0, 1, 2, 0, 2, 3] }, () => normals[k] as [number, number, number]);
    i.push(...quad.i.map((q) => q + base));
  });
  return { p, i };
}

/** A shape cut from a board: an outline in x (across) and y (up), `d` thick along z, centred on z = 0 */
export function cutout(outline: Pt[], d: number): Geo {
  // the outline is drawn in x, y; reuse the cap/wall builders in x, z and stand it up
  const capTop = cap(outline, d / 2);
  const capBot = cap(outline, -d / 2, true);
  const wall = plyWall(outline, d / 2, -d / 2, { ply: 99 });
  delete wall.c;
  const g = merge(capTop, capBot, wall);
  // (x, y=thickness, z=up) -> (x, up, thickness)
  for (let q = 0; q < g.p.length; q += 3) { const t = g.p[q + 1]; g.p[q + 1] = g.p[q + 2]; g.p[q + 2] = -t; }
  return g;
}

/** Places geometry: scale, then turn about x, y, then move */
export const at = (x: number, y: number, z: number, ry = 0, s = 1, sy = s, sz = s, rx = 0, rz = 0): Matrix =>
  Matrix.Scaling(s, sy, sz).multiply(Matrix.RotationZ(rz)).multiply(Matrix.RotationX(rx)).multiply(Matrix.RotationY(ry)).multiply(Matrix.Translation(x, y, z));

// ---- turned trees ----------------------------------------------------------------------------------------------

export type TreeKind = "lollipop" | "pine" | "poplar" | "pear";

const CROWNS: Record<TreeKind, Pt[]> = {
  // [height, radius] in crown units; each crown is one turned piece
  lollipop: [[0, 0], [0.12, 0.62], [0.5, 1], [0.88, 0.62], [1, 0]],
  poplar: [[0, 0], [0.1, 0.4], [0.45, 0.52], [0.85, 0.32], [1, 0]],
  pear: [[0, 0], [0.12, 0.7], [0.4, 0.95], [0.7, 0.62], [0.9, 0.36], [1, 0]],
  pine: [[0, 0.08], [0.02, 1], [0.3, 0.12], [0.31, 0.8], [0.58, 0.1], [0.59, 0.6], [0.84, 0.08], [0.86, 0.36], [1, 0]],
};

/**
 * A toy tree: a turned crown on a dowel trunk standing in a round turned foot. `h` is its full height. Adds it to `shop` at (x, y, z).
 * Crowns take one of the leaf paints; trunk and foot are wood.
 */
export function turnedTree(shop: SetShop, paints: HousePaints, kind: TreeKind, x: number, y: number, z: number, h: number, leaf: Paint, seed = 0): void {
  const trunkH = h * (kind === "pine" ? 0.14 : kind === "poplar" ? 0.22 : 0.32);
  const crownH = h - trunkH - h * 0.04;
  const crownR = h * (kind === "pine" ? 0.32 : kind === "poplar" ? 0.3 : 0.28) * (0.9 + hash(seed, 3) * 0.2);
  const lean = (hash(seed, 4) - 0.5) * 0.08;
  const yaw = hash(seed, 5) * Math.PI * 2;
  const foot = new Profile([[0, h * 0.11], [h * 0.025, h * 0.115], [h * 0.04, h * 0.09], [h * 0.05, 0]]);
  shop.put(paints.maple, turn(foot, 16, 2), at(x, y, z, yaw));
  const trunk = new Profile([[0, h * 0.034], [trunkH * 0.5, h * 0.028], [trunkH + h * 0.05, h * 0.03]]);
  shop.put(paints.walnut, turn(trunk, 10, 1), at(x, y + h * 0.03, z, yaw, 1, 1, 1, lean));
  const crown = new Profile(CROWNS[kind].map(([t, r]) => [t * crownH, r * crownR] as Pt));
  const c = turn(crown, 18, 3);
  shop.put(leaf, c, at(x + Math.sin(lean) * -trunkH, y + h * 0.04 + trunkH, z, yaw, 1, 1, 1, lean));
  // a thin brass band where crown meets trunk, the lathe's signature
  const band = new Profile([[-h * 0.012, h * 0.05], [h * 0.012, h * 0.05]]);
  shop.put(paints.brass, turn(band, 12, 1), at(x + Math.sin(lean) * -trunkH, y + h * 0.04 + trunkH, z, yaw, 1, 1, 1, lean));
}

// ---- toy blocks --------------------------------------------------------------------------------------------------

/** A toy building block with softened edges: a box shrunk a hair and wrapped in bevels by a second, slightly smaller box */
export function block(shop: SetShop, paint: Paint, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0): void {
  const e = Math.min(w, h, d) * 0.06;
  shop.put(paint, box(w - e * 2, h, d - e * 2), at(x, y, z, ry));
  shop.put(paint, box(w, h - e * 2, d - e * 2), at(x, y + e, z, ry));
  shop.put(paint, box(w - e * 2, h - e * 2, d), at(x, y + e, z, ry));
}

/** A turned column block: base ring, fluted-looking shaft, capital */
export function column(shop: SetShop, paint: Paint, x: number, y: number, z: number, h: number, r: number, seed = 0): void {
  const f = new Profile([[0, r * 1.3], [r * 0.4, r * 1.3], [r * 0.5, r * 1.02], [h * 0.5, r * 0.94], [h - r * 0.6, r * 0.92], [h - r * 0.45, r * 1.25], [h, r * 1.3]]);
  shop.put(paint, turn(f, 14, 2), at(x, y, z, hash(seed, 9) * Math.PI));
}

/** A cone roof block */
export function cone(shop: SetShop, paint: Paint, x: number, y: number, z: number, h: number, r: number): void {
  shop.put(paint, turn(new Profile([[0, r], [h * 0.06, r * 0.98], [h, 0]]), 14, 2), at(x, y, z));
}

/** An arch block: a board with a round-headed doorway cut through, `w` wide, `h` tall, `d` thick, facing along z */
export function archBlock(shop: SetShop, paint: Paint, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0): void {
  const hole = w * 0.28, spring = h * 0.5;
  const out: Pt[] = [[-w / 2, 0], [-hole, 0], [-hole, spring]];
  for (let j = 1; j < 10; j++) { const a = Math.PI - (j / 10) * Math.PI; out.push([Math.cos(a) * hole, spring + Math.sin(a) * hole]); }
  out.push([hole, spring], [hole, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]);
  shop.put(paint, cutout(out, d), at(x, y, z, ry));
}

// ---- water ---------------------------------------------------------------------------------------------------------

/**
 * How much of the lights' own glint the resin shows. At 1 the sky fill's glint on a sheet this smooth (a hemispheric light glints as a lamp
 * straight overhead would) was a white sun under the bloom from the placement view; the room's reflection (studioCube) is the water's shine.
 */
const RESIN_GLINT = 0.06;

/** Poured resin: a glossy, slightly see-through sheet over a painted bed. `outline` (x, z) at height y. */
export function resin(shop: SetShop, outline: Pt[], y: number, tone: Color3, bedDepth = 0.6): void {
  const top = shop.paint(`resin${shop.scene.materials.length}`, tone, { rough: 0.06, glow: 0.12, alpha: 0.82 });
  top.mat.metallic = 0.05;
  // a sheet this smooth mirrors the lamp whole, and the bloom made a white sun of it: the water takes a share of the room's shine
  (top.mat as unknown as { _environmentIntensity: number })._environmentIntensity = 0.38;
  (top.mat as unknown as { _specularIntensity: number })._specularIntensity = RESIN_GLINT;
  // low swells on the surface, so the lamp's reflection breaks up and (render/ambient.ts) sways: flat, the sheet mirrored nothing but one tone
  if (polishOn("shimmer")) {
    const swell = (shop.scene.getTextureByName(`${shop.prefix}_ripple`) as Texture | null) ?? rippleTexture(shop.scene, `${shop.prefix}_ripple`);
    swell.level = SHIMMER.level;
    top.mat.normalTexture = swell;
    top.tile = SHIMMER.tile;
  }
  const bed = shop.paint(`resinBed${shop.scene.materials.length}`, tone.scale(0.55), { rough: 0.8, glow: 0.05 });
  shop.put(bed, cap(outline, y - bedDepth));
  shop.put(top, cap(outline, y));
}

/** Painted ripple strokes under the resin: thin pale arcs scattered over a rectangle */
export function ripples(shop: SetShop, paint: Paint, x0: number, x1: number, z0: number, z1: number, y: number, count: number, seed = 0): void {
  for (let k = 0; k < count; k++) {
    const x = x0 + hash(k + seed, 41) * (x1 - x0), z = z0 + hash(k + seed, 42) * (z1 - z0), len = 1.2 + hash(k + seed, 43) * 2.4;
    const outline: Pt[] = [];
    for (let j = 0; j <= 8; j++) { const t = j / 8 - 0.5; outline.push([t * len, Math.sin(t * Math.PI) * 0.18]); }
    for (let j = 8; j >= 0; j--) { const t = j / 8 - 0.5; outline.push([t * len, Math.sin(t * Math.PI) * 0.18 + 0.09]); }
    shop.put(paint, cap(outline, 0), at(x, y, z, hash(k + seed, 44) * 0.6 - 0.3));
  }
}

// ---- the room ----------------------------------------------------------------------------------------------------

export interface RoomLook {
  /** the far wall overhead and at the horizon */
  wallTop: Color3;
  wallLow: Color3;
  /** the lamp: warm key light colour and strength */
  lamp: Color3;
  lampPower: number;
  /** the fill from the room */
  fill: Color3;
  fillGround: Color3;
  fillPower: number;
  /** how far the haze is pushed back (1 = the game's own aerial perspective) */
  haze: number;
  /**
   * Where the lamp stands, if not where the game's sun does (42 degrees up, across the field from the battle lens): .up degrees above the
   * table and .turn degrees round from the game's own bearing. A low lamp throws long shadows (an evening, a moon); the light's colour is .lamp.
   */
  sun?: { up: number; turn: number };
}

/** How strongly the room shows in the lacquer (studioCube) */
const ROOM_SHINE = 1.6;

export const WORKSHOP_DAY: RoomLook = {
  wallTop: rgb(0.45, 0.72, 0.95),
  wallLow: rgb(0.82, 0.93, 1),
  lamp: rgb(1.0, 0.95, 0.85),
  lampPower: 1.2,
  fill: rgb(0.9, 0.97, 1.1),
  fillGround: rgb(0.5, 0.42, 0.34),
  fillPower: 0.6,
  // 7, as the later maps set it for themselves: at 3 the trees round a set, 60 m from the battle's low camera, were mixed an eighth toward the
  // pale wall, which in the light before the grade is enough to halve their colour (measured on Tribal Hills: saturation 0.73 to 0.42)
  haze: 7,
};

/**
 * The room as the lacquer mirrors it: a small cube of the wall's colours from floor to ceiling with the work lamp as a wide soft box where the
 * key light stands and a tall window opposite it. Without it a glossy paint had nothing to reflect and read as matt plastic. It lights nothing:
 * its diffuse part is left empty, so the lamp and the fill still set every colour and only the shine is new.
 */
export function studioCube(scene: Scene, look: RoomLook): RawCubeTexture {
  const N = 64;
  const sun = scene.getLightByName("dir") as import("@babylonjs/core").DirectionalLight | null;
  const lamp = (sun ? sun.direction.scale(-1) : new Vector3(0.5, 0.7, 0.5)).normalize();
  const window = new Vector3(-lamp.x, 0.25, -lamp.z).normalize();
  // GL cube faces, +x -x +y -y +z -z, each texel's direction from its (s, t)
  const dirs: ((s: number, t: number) => [number, number, number])[] = [
    (s, t) => [1, -t, -s], (s, t) => [-1, -t, s], (s, t) => [s, 1, t], (s, t) => [s, -1, -t], (s, t) => [s, -t, 1], (s, t) => [-s, -t, -1],
  ];
  const smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const dim = 0.22; // the walls are far dimmer than the lamp: a byte cube has no headroom, so the room is drawn down and the lamp fills the range
  const faces = dirs.map((dir) => {
    const data = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = dir(((x + 0.5) / N) * 2 - 1, ((y + 0.5) / N) * 2 - 1);
      const l = Math.hypot(d[0], d[1], d[2]), dx = d[0] / l, dy = d[1] / l, dz = d[2] / l;
      const wall = Color3.Lerp(look.wallLow, look.wallTop, smooth(0, 0.8, dy));
      const c = Color3.Lerp(look.fillGround.scale(0.6), wall, smooth(-0.25, 0.05, dy)).scale(dim);
      const key = smooth(0.86, 0.97, dx * lamp.x + dy * lamp.y + dz * lamp.z) * Math.min(1.6, look.lampPower);
      const pane = smooth(0.9, 0.96, dx * window.x + dy * window.y + dz * window.z) * 0.45;
      const o = (y * N + x) * 4;
      data[o] = Math.min(255, 255 * (c.r + look.lamp.r * key + wall.r * pane));
      data[o + 1] = Math.min(255, 255 * (c.g + look.lamp.g * key + wall.g * pane));
      data[o + 2] = Math.min(255, 255 * (c.b + look.lamp.b * key + wall.b * pane));
      data[o + 3] = 255;
    }
    return data;
  });
  const cube = new RawCubeTexture(scene, faces, N, 5 /* RGBA */, 0 /* unsigned byte */, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  cube.name = "studioCube";
  cube.gammaSpace = true;
  cube.sphericalPolynomial = new SphericalPolynomial();
  return cube;
}

/**
 * Puts the set in the workshop: a soft wall all round in place of the sky (the old sky dome is hidden), fog of the wall's colour, the lamp's
 * light. Returns what puts the scene back.
 */
export function room(shop: SetShop, look: RoomLook): () => void {
  const scene = shop.scene;
  const clear = scene.clearColor.clone(), fog = scene.fogColor.clone();
  const sky = scene.getMeshByName("skyDome");
  const skyOn = sky?.isEnabled();
  sky?.setEnabled(false);
  const wall = MeshBuilder.CreateSphere(`${shop.prefix}_room`, { diameter: 1800, segments: 24, sideOrientation: Mesh.BACKSIDE }, scene);
  const pos = wall.getVerticesData(VertexBuffer.PositionKind) ?? [];
  const cols: number[] = [];
  for (let q = 0; q < pos.length; q += 3) {
    const t = Math.min(1, Math.max(0, pos[q + 1] / 600));
    const c = Color3.Lerp(look.wallLow, look.wallTop, t);
    cols.push(c.r, c.g, c.b, 1);
  }
  wall.setVerticesData(VertexBuffer.ColorKind, cols);
  // unlit and coloured by its vertices, as the game's own sky dome is (a PBR emissive would paint over the gradient)
  const mat = new StandardMaterial(`${shop.prefix}_room`, scene);
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.emissiveColor = Color3.White();
  mat.disableLighting = true;
  mat.fogEnabled = false;
  wall.material = mat;
  wall.infiniteDistance = true;
  wall.applyFog = false;
  wall.isPickable = false;
  wall.alwaysSelectAsActiveMesh = true;
  scene.getGlowLayerByName("glow")?.addExcludedMesh(wall);
  scene.clearColor.set(look.wallLow.r, look.wallLow.g, look.wallLow.b, 1);
  scene.fogColor = look.wallLow.clone();
  const hemi = scene.getLightByName("hemi") as import("@babylonjs/core").HemisphericLight | null;
  const dir = scene.getLightByName("dir") as import("@babylonjs/core").DirectionalLight | null;
  const h = hemi ? { i: hemi.intensity, d: hemi.diffuse.clone(), g: hemi.groundColor.clone() } : null;
  const d = dir ? { i: dir.intensity, d: dir.diffuse.clone(), dir: dir.direction.clone(), pos: dir.position.clone() } : null;
  if (hemi) { hemi.intensity = look.fillPower; hemi.diffuse = look.fill.clone(); hemi.groundColor = look.fillGround.clone(); }
  if (dir) {
    dir.intensity = look.lampPower;
    dir.diffuse = look.lamp.clone();
    if (look.sun) {
      // the game's bearing, turned; the height set; the shadow camera stood off along it as main.ts stands it
      // the bearing from the game's own sun (main.ts), not from the light as found: a set built while another's lamp still stood would turn it twice
      const base = Math.atan2(-0.53, -0.52) + (look.sun.turn * Math.PI) / 180, up = (look.sun.up * Math.PI) / 180;
      dir.direction.set(Math.cos(base) * Math.cos(up), -Math.sin(up), Math.sin(base) * Math.cos(up));
      dir.position = dir.direction.scale(-100);
    }
  }
  const priorEnv = scene.environmentTexture, priorShine = scene.environmentIntensity;
  const env = polishOn("reflections") ? studioCube(scene, look) : null;
  if (env) { scene.environmentTexture = env; scene.environmentIntensity = ROOM_SHINE; }
  // after the game's own haze keying (main.ts sets fogStart/fogEnd each frame from the camera), stretch it: a tabletop is close and clear
  const haze = scene.onBeforeRenderObservable.add(() => {
    scene.fogEnd = scene.fogStart + (scene.fogEnd - scene.fogStart) * look.haze;
  });
  return () => {
    scene.onBeforeRenderObservable.remove(haze);
    if (env) { scene.environmentTexture = priorEnv; scene.environmentIntensity = priorShine; env.dispose(); }
    sky?.setEnabled(skyOn ?? true);
    scene.clearColor.copyFrom(clear);
    scene.fogColor = fog;
    if (hemi && h) { hemi.intensity = h.i; hemi.diffuse = h.d; hemi.groundColor = h.g; }
    if (dir && d) { dir.intensity = d.i; dir.diffuse = d.d; dir.direction.copyFrom(d.dir); dir.position = d.pos; }
  };
}

/** The workbench the set stands on: a planked top far out on every side at height y, its planks running along x */
export function workbench(shop: SetShop, paints: HousePaints, y: number, half = 420): void {
  const plank = 9;
  for (let z = -half, k = 0; z < half; z += plank, k++) {
    const tone = 0.86 + hash(k, 51) * 0.22;
    shop.put(paints.bench, box(half * 2, 0.4, plank - 0.12), at(0, y - 0.4, z + plank / 2), { tint: rgb(tone, tone * 0.97, tone * 0.93) });
  }
}

/** A diorama tray: a plywood frame round a rectangle (x0..x1, z0..z1) standing from `floor` to `rim`, `t` thick */
export function tray(shop: SetShop, paints: HousePaints, x0: number, x1: number, z0: number, z1: number, floor: number, rim: number, t = 1.2): void {
  const outer: Pt[] = [[x0 - t, z0 - t], [x1 + t, z0 - t], [x1 + t, z1 + t], [x0 - t, z1 + t]];
  const inner: Pt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  shop.put(paints.ply, plyWall(outer, rim, floor, { ply: 0.7 }));
  shop.put(paints.ply, plyWall(inner, rim, floor, { ply: 0.7, inward: true }));
  // the rim's top: four strips of maple
  shop.put(paints.maple, box(x1 - x0 + t * 2, 0.08, t), at((x0 + x1) / 2, rim, z0 - t / 2));
  shop.put(paints.maple, box(x1 - x0 + t * 2, 0.08, t), at((x0 + x1) / 2, rim, z1 + t / 2));
  shop.put(paints.maple, box(t, 0.08, z1 - z0), at(x0 - t / 2, rim, (z0 + z1) / 2));
  shop.put(paints.maple, box(t, 0.08, z1 - z0), at(x1 + t / 2, rim, (z0 + z1) / 2));
}

// ---- the painted backdrop ------------------------------------------------------------------------------------------

export interface BackdropPainting {
  /** sky from the top of the panel to the horizon */
  skyTop: string;
  skyLow: string;
  /** the hill bands, far to near (empty for none) */
  hills: string[];
  cloud: string;
  /** how many clouds across the panel */
  clouds: number;
  /** a flat sea in place of the nearest hills, its colour */
  sea?: string;
  /** small extras on the nearest ridge: "trees" (lollipops), "castle", "moon", "stars" */
  extras?: string[];
}

/** Paints a backdrop: soft gouache sky, round cartoon clouds with a darker underside, rolling hill bands, a few extras */
export function paintBackdrop(scene: Scene, name: string, look: BackdropPainting, w = 2048, h = 512): DynamicTexture {
  const tex = new DynamicTexture(name, { width: w, height: h }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, look.skyTop);
  sky.addColorStop(0.75, look.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // brush texture: faint horizontal strokes over the sky
  for (let k = 0; k < 900; k++) {
    const x = hash(k, 301) * w, y = hash(k, 302) * h * 0.8, len = 20 + hash(k, 303) * 80;
    ctx.strokeStyle = `rgba(255,255,255,${0.03 + hash(k, 304) * 0.05})`;
    ctx.lineWidth = 2 + hash(k, 305) * 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (hash(k, 306) - 0.5) * 6); ctx.stroke();
  }
  if (look.extras?.includes("stars")) {
    for (let k = 0; k < 140; k++) {
      const x = hash(k, 311) * w, y = hash(k, 312) * h * 0.55, r = 1 + hash(k, 313) * 2.2;
      ctx.fillStyle = `rgba(255,240,200,${0.5 + hash(k, 314) * 0.5})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (look.extras?.includes("moon")) {
    const x = w * 0.62, y = h * 0.22;
    ctx.fillStyle = "rgba(255,236,180,0.95)";
    ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = look.skyTop;
    ctx.beginPath(); ctx.arc(x + 20, y - 10, 40, 0, Math.PI * 2); ctx.fill();
  }
  // clouds: clusters of overlapping circles, a flat bottom, a darker belly line
  for (let k = 0; k < look.clouds; k++) {
    const cx = ((k + 0.5) / look.clouds) * w + (hash(k, 321) - 0.5) * (w / look.clouds) * 0.6;
    const cy = h * (0.18 + hash(k, 322) * 0.22), size = 40 + hash(k, 323) * 50;
    const puffs: [number, number, number][] = [];
    const n = 4 + Math.floor(hash(k, 324) * 3);
    for (let j = 0; j < n; j++) {
      const t = j / (n - 1) - 0.5;
      puffs.push([cx + t * size * 2.6, cy - Math.cos(t * Math.PI) * size * 0.45 * (0.7 + hash(k * 7 + j, 325) * 0.6), size * (0.5 + 0.5 * Math.cos(t * Math.PI)) * (0.8 + hash(k * 3 + j, 326) * 0.4)]);
    }
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x + 4, y + 6, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = look.cloud;
    for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillRect(cx - size * 1.3, cy, size * 2.6, size * 0.28);
  }
  // hill bands, far to near: rolling sines, each band a little lower and darker
  const bands = look.hills.length;
  look.hills.forEach((colour, b) => {
    const base = h * (0.62 + (b / Math.max(1, bands)) * 0.22), amp = h * (0.08 - b * 0.012), ph = b * 1.7;
    const ridge = (x: number) => base - amp * (0.6 * Math.sin((x / w) * Math.PI * (3 + b) + ph) + 0.4 * Math.sin((x / w) * Math.PI * (7 + b * 2) + ph * 2.1));
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, ridge(x));
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    if (b === bands - 1 && look.extras?.includes("trees")) {
      for (let k = 0; k < 26; k++) {
        const x = hash(k, 331) * w, y = ridge(x) + 4, s = 10 + hash(k, 332) * 10;
        ctx.fillStyle = "rgba(60,40,25,0.9)";
        ctx.fillRect(x - 1.5, y - s * 1.6, 3, s * 1.6);
        ctx.fillStyle = colour === look.hills[0] ? "#6b8a46" : `rgba(70,100,50,0.95)`;
        ctx.beginPath(); ctx.arc(x, y - s * 1.9, s, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (b === Math.max(0, bands - 2) && look.extras?.includes("castle")) {
      const x = w * 0.3, y = ridge(x) + 6;
      ctx.fillStyle = "rgba(150,140,120,0.9)";
      ctx.fillRect(x - 40, y - 50, 80, 50);
      for (const dx of [-46, 34]) {
        ctx.fillRect(x + dx, y - 78, 12, 78);
        ctx.beginPath(); ctx.moveTo(x + dx - 4, y - 78); ctx.lineTo(x + dx + 6, y - 98); ctx.lineTo(x + dx + 16, y - 78); ctx.fill();
      }
      for (let c = -40; c < 40; c += 14) ctx.fillRect(x + c, y - 58, 8, 8);
    }
  });
  if (look.sea) {
    const top = h * 0.74;
    ctx.fillStyle = look.sea;
    ctx.fillRect(0, top, w, h - top);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    for (let k = 0; k < 60; k++) {
      const x = hash(k, 341) * w, y = top + 10 + hash(k, 342) * (h - top - 20);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 6, x + 28, y); ctx.stroke();
    }
  }
  tex.update();
  tex.wrapU = Texture.CLAMP_ADDRESSMODE;
  tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  return tex;
}

/** The backdrop's top moulding, painted along the panel's top edge: .height m of maple with a pale bead on top and a shadow line under it */
const BACKDROP_MOULDING = { height: 1.5, wood: "#d9a05b", bead: "#f3cf93", dark: "#8a5a2b", shadow: "rgba(40,30,20,0.28)" };

/**
 * A painted backdrop: a curved plywood panel standing round the back of the set (the side the cameras look toward, +z), the painting on its
 * inside, bare plies on its back and top edge. Centred on (cx, cz), `radius` out, from angle a0 to a1 (radians, 0 = +x, PI/2 = +z), from y0 to y1.
 */
export function backdrop(shop: SetShop, paints: HousePaints, painting: DynamicTexture, opts: { cx?: number; cz?: number; radius: number; a0: number; a1: number; y0: number; y1: number }): Mesh {
  const { radius, a0, a1, y0, y1 } = opts;
  const cx = opts.cx ?? 0, cz = opts.cz ?? 0;
  const seg = 64;
  const p: number[] = [], uv: number[] = [], i: number[] = [];
  for (let s = 0; s <= seg; s++) {
    const a = a1 + ((a0 - a1) * s) / seg; // left to right as seen from inside
    const x = cx + Math.cos(a) * radius, z = cz + Math.sin(a) * radius;
    p.push(x, y0, z, x, y1, z);
    uv.push(s / seg, 0, s / seg, 1);
    if (s < seg) { const e = s * 2; i.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); }
  }
  // A maple moulding along the top: from the battle's low camera the panel's top edge crossed the frame as a bare curve between the painted
  // sky and the room's wall, a seam in the sky. Framed, it is plainly the edge of a painted panel. Painted on (the panel takes no fog and
  // lights itself, so the wood keeps its colour at this distance; a part of its own would be one more mesh on every map).
  try {
    const M = BACKDROP_MOULDING, ctx = painting.getContext() as CanvasRenderingContext2D;
    const { width: w, height: h } = painting.getSize();
    const band = Math.max(4, Math.round((h * M.height) / (y1 - y0)));
    // as bright as the sky it frames: the panel lights itself, and full maple over a night sky was a glowing orange hoop
    const sky = ctx.getImageData(Math.floor(w / 2), 1, 1, 1).data;
    const lit = Math.min(1, 0.3 + ((0.2126 * sky[0] + 0.7152 * sky[1] + 0.0722 * sky[2]) / 255) * 1.3);
    const tone = (hex: string) => `rgb(${[1, 3, 5].map((k) => Math.round(parseInt(hex.slice(k, k + 2), 16) * lit)).join(",")})`;
    ctx.fillStyle = tone(M.wood); ctx.fillRect(0, 0, w, band);
    ctx.fillStyle = tone(M.bead); ctx.fillRect(0, Math.round(band * 0.18), w, Math.max(1, Math.round(band * 0.2)));
    ctx.fillStyle = tone(M.dark); ctx.fillRect(0, band - Math.max(1, Math.round(band * 0.16)), w, Math.max(1, Math.round(band * 0.16)));
    ctx.fillStyle = M.shadow; ctx.fillRect(0, band, w, Math.max(2, Math.round(band * 0.5)));
    painting.update();
  } catch { /* a canvas that cannot be read back (a headless engine's stand-in): the panel goes unframed */ }
  const front = facing({ p, i }, (x, _y, z) => [cx - x, 0, cz - z]);
  const mesh = new Mesh(`${shop.prefix}_backdrop`, shop.scene);
  const d = new VertexData();
  d.positions = front.p; d.indices = front.i; d.uvs = uv;
  const n: number[] = [];
  VertexData.ComputeNormals(front.p, front.i, n);
  d.normals = n;
  d.applyToMesh(mesh);
  const mat = new PBRMetallicRoughnessMaterial(`${shop.prefix}_backdropPaint`, shop.scene);
  mat.baseColor = rgb(0.35, 0.35, 0.35);
  mat.baseTexture = painting;
  mat.emissiveTexture = painting;
  mat.emissiveColor = rgb(0.92, 0.92, 0.92);
  mat.roughness = 0.95;
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.applyFog = false;
  mesh.receiveShadows = false;
  shop.scene.getGlowLayerByName("glow")?.addExcludedMesh(mesh);
  // its back and top edge: bare plies a hand thick
  const outline: Pt[] = [];
  for (let s = 0; s <= seg; s++) { const a = a0 + ((a1 - a0) * s) / seg; outline.push([cx + Math.cos(a) * (radius + 0.6), cz + Math.sin(a) * (radius + 0.6)]); }
  shop.put(paints.ply, plyWall(outline, y1, y0, { closed: false, ply: 2.5 }));
  const rim: Pt[] = [...outline, ...outline.slice().reverse().map(([x, z]): Pt => {
    const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz);
    return [cx + (dx / l) * (l - 0.62), cz + (dz / l) * (l - 0.62)];
  })];
  shop.put(paints.maple, cap(rim, y1));
  return mesh;
}
