// The diorama workshop: every Turned wood map is a hand-built toy set on a workbench. Felt lawns on plywood boards whose cut edges show their
// layers, poured resin water, lathe-turned trees on round feet, painted toy blocks, all lit by a warm work lamp. Map designs build from these
// parts so the maps belong together; a map adds its own big idea on top.
//
// Rules the parts keep (map/redesign/kit.ts): nothing here moves the layout, no Math.random (the battle draws from it; use `hash`), only the
// ground is pickable, and no saturated red or blue anywhere (those are the teams' enamel).
import {
  Color3, DynamicTexture, StandardMaterial, Matrix, Mesh, MeshBuilder, PBRMetallicRoughnessMaterial, Texture, Vector3, VertexData,
  type Scene, type ShadowGenerator,
} from "@babylonjs/core";
import { Profile, ballGeo, facing, grained, turn, type Geo, type Pt } from "../../../units/redesign/wood/shop";
import { polishOn } from "../../../render/polish";
import { rippleTexture, SHIMMER } from "../../../render/ambient";
import { studio } from "../../../render/studio";
import { surface } from "../../../render/surfaces";
import { wet } from "../../../render/water";
import { WOOD_AT, bare, timber, woodAt } from "../../../render/wood";
import { GROUND, floorBeingLaid, groundBeingLaid, type FloorPaint } from "../../../render/floor";
import { TURN, drawnAt, highestFirst } from "../../../render/drawOrder";

import { hash } from "./hash";
import type { PaintedSky } from "./painting";
import { workshopWall } from "./workshopWall";
export { Profile, ballGeo, turn, type Geo, type Pt };
export { hash };
export { mesa, paintBackdrop, peaks, type BackdropPainting } from "./painting";

export const DEG = Math.PI / 180;
export const rgb = (r: number, g: number, b: number): Color3 => new Color3(r, g, b);

// ---- paints ------------------------------------------------------------------------------------------------------

export interface Paint {
  mat: PBRMetallicRoughnessMaterial;
  /** Lathe grain streaks for turned parts (0 = none) */
  grain: number;
  /** World-planar uv scale (metres per texture tile) when the paint carries a texture */
  tile?: number;
  /** What it is underfoot (render/floor.ts) */
  floor: FloorPaint;
  /** Drawn as wood (render/wood.ts): its parts carry where in their log they lie */
  wood?: boolean;
  /** When its parts are drawn (render/drawOrder.ts), where that is not to be told from how they lie */
  turn?: number;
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

/** What a paint is underfoot: a cloth greener than anything else is a lawn (`turf` says how tall its grass stands, 0 for a cloth that only looks green) */
function groundOf(asked: Color3, color: Color3, opts: { rough?: number; alpha?: number; turf?: number; wet?: "water" | "ice" | "mist" }): FloorPaint {
  if (opts.wet) return { kind: opts.wet === "ice" ? GROUND.hard : GROUND.water, r: color.r, g: color.g, b: color.b, turf: 0 };
  const { r, g, b } = asked, cloth = (opts.rough ?? 0.6) >= 0.9, clear = (opts.alpha ?? 1) < 1;
  const turf = clear || !cloth ? 0 : opts.turf ?? (g > r * 1.06 && g > b * 1.35 ? 1 : 0);
  const kind = clear ? ((opts.rough ?? 0.6) < 0.2 ? GROUND.water : GROUND.none) : !cloth ? GROUND.hard : turf > 0 ? GROUND.grass : Math.min(r, g, b) > 0.7 && b >= r ? GROUND.snow : GROUND.cloth;
  return { kind, r: color.r, g: color.g, b: color.b, turf };
}

/** Whether a part is a sheet on the ground, nowhere steeper than the lowest lamp: such a surface can shade nothing, itself included */
function liesFlat(p: number[], n: number[]): boolean {
  const height = groundBeingLaid();
  if (!height) return false;
  for (let q = 0; q < p.length; q += 3) if (n[q + 1] < 0.92 || p[q + 1] > height(p[q], p[q + 2]) + 0.35) return false;
  return true;
}

interface Bucket { paint: Paint; pick: boolean; flat: boolean; p: number[]; n: number[]; i: number[]; c: number[]; uv: number[]; w: number[] }

/** Collects the set's parts by paint and hands each group over as one static mesh */
export class SetShop {
  private readonly buckets = new Map<string, Bucket>();
  private count = 0;
  private parts = 0;

  constructor(readonly scene: Scene, readonly prefix: string) {}

  paint(name: string, color: Color3, opts: { rough?: number; metal?: number; glow?: number; alpha?: number; grain?: number; texture?: Texture; tile?: number; turf?: number; wet?: "water" | "ice" | "mist"; wood?: number; stone?: boolean; gloss?: number; quilt?: "satin" | "velvet" } = {}): Paint {
    const mat = new PBRMetallicRoughnessMaterial(`${this.prefix}_${name}`, this.scene);
    // the house finish: every paint a little richer and glossier than asked, so the sets read as lacquered toys and not as felt and chalk
    const asked = color;
    color = vivid(color, SATURATE);
    mat.baseColor = color;
    // cloth (a recipe rough all the way) stays matt: at the lacquer's gloss the lamp's glint lay over every lawn as a grey veil
    mat.roughness = (opts.rough ?? 0.6) >= 0.9 ? 0.95 : Math.min(0.42, (opts.rough ?? 0.6) * GLOSS);
    mat.metallic = opts.metal ?? 0;
    const floor = groundOf(asked, color, opts);
    if (opts.quilt) surface(mat, this.scene, opts.quilt);
    else if ((opts.rough ?? 0.6) >= 0.9) surface(mat, this.scene, floor.turf > 0 ? "lawn" : floor.kind === GROUND.snow ? "snow" : "felt");
    // A little self-light, as the unit enamels have, so shade stays the paint's own hue under the lamp and not mud
    mat.emissiveColor = color.scale(opts.glow ?? 0.06);
    if (opts.texture) mat.baseTexture = opts.texture;
    // water and ice are drawn whole (render/water.ts): how deep they look is worked out, not looked through
    if (opts.wet && wet(mat, this.scene, opts.wet)) return { mat, grain: 0, tile: opts.tile, floor };
    if (opts.alpha !== undefined && opts.alpha < 1) {
      mat.alpha = opts.alpha;
      mat.transparencyMode = 2;
    }
    const rough = opts.rough ?? 0.6, clear = opts.alpha !== undefined && opts.alpha < 1;
    // everything hard is wood, bare or painted, or stone; metal, glass, and what is lit from inside are not
    if (rough < 0.9 && !opts.quilt && !clear && (opts.metal ?? 0) < 0.3 && (opts.glow ?? 0) < 0.5) {
      const stone = opts.stone ?? /marble|stone|pebble/i.test(name), board = /_grainTex$/.test(opts.texture?.name ?? ""), print = !!opts.texture && !board;
      const rings = opts.wood ?? (stone || print ? 0 : opts.grain ? Math.min(1, 0.6 + opts.grain) : bare(color) * (board ? 0.9 : 0.7) + (board ? 0.1 : 0));
      if (timber(mat, this.scene, { rings, stone, gloss: opts.gloss ?? (rough <= 0.6 ? 0.18 + 0.32 * (1 - mat.roughness / 0.42) : 0) })) {
        // the grain that was drawn on a texture or on the vertices goes, and the share of the light it took with it
        if (board) {
          const drawn = opts.texture!;
          mat.baseTexture = null;
          mat.baseColor = color.scale(0.86);
          // no material holds the texture now, so none would take it along when the map goes
          mat.onDisposeObservable.addOnce(() => drawn.dispose());
        }
        else if (opts.grain) mat.baseColor = color.scale(1 - opts.grain * 0.4);
        return { mat, grain: 0, tile: opts.tile, floor, wood: !stone };
      }
    }
    return { mat, grain: opts.grain ?? 0, tile: opts.tile, floor };
  }

  /** Adds a part (`m` places it in the world). `pick`: units may be placed on it (the ground). `tint` multiplies its vertex colours. */
  put(paint: Paint, g: Geo, m?: Matrix, opts: { pick?: boolean; tint?: Color3 } = {}): void {
    if (paint.grain && !g.c) grained(g, paint.grain);
    const pick = !!opts.pick;
    const p: number[] = [];
    const v = new Vector3();
    for (let q = 0; q < g.p.length; q += 3) {
      if (m) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v); p.push(v.x, v.y, v.z); }
      else p.push(g.p[q], g.p[q + 1], g.p[q + 2]);
    }
    const n: number[] = [];
    VertexData.ComputeNormals(p, g.i, n);
    const t = opts.tint;
    const plan = floorBeingLaid();
    plan?.lay(p, g.i, n, paint.floor, t, g.c);
    // a sheet lying on the ground only takes shadows: under a low lamp it hatched itself with its own, texel by texel
    const flat = liesFlat(p, n);
    if (plan && plan.shade !== 1 && (paint.floor.turf > 0 || (pick && paint.floor.kind === GROUND.snow))) for (let q = 0; q < n.length; q += 3) {
      const x = n[q] * plan.shade, z = n[q + 2] * plan.shade, l = Math.hypot(x, n[q + 1], z) || 1;
      n[q] = x / l; n[q + 1] /= l; n[q + 2] = z / l;
    }
    const key = `${paint.mat.uniqueId}:${pick}:${flat}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, (b = { paint, pick, flat, p: [], n: [], i: [], c: [], uv: [], w: [] }));
    const base = b.p.length / 3;
    if (paint.wood) woodAt(g.p, ++this.parts, 0.075, 0.05, 0.4, b.w);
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
      // (what one sees through shows the order it is drawn in, and keeps its own)
      d.positions = b.p; d.normals = b.n; d.indices = b.paint.mat.alpha < 1 ? b.i : highestFirst(b.p, b.i); d.colors = b.c; d.uvs = b.uv;
      d.applyToMesh(mesh);
      drawnAt(mesh, b.paint.turn ?? (!b.flat ? 0 : b.paint.floor.kind === GROUND.water ? TURN.sea : TURN.ground));
      if (b.w.length) mesh.setVerticesData(WOOD_AT, b.w, false, 3);
      mesh.material = b.paint.mat;
      mesh.isPickable = b.pick;
      mesh.receiveShadows = true;
      if (b.paint.mat.alpha >= 1 && !b.flat) shadows?.addShadowCaster(mesh, false);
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
    const x = hash(k, 1) * size, y = hash(k, 2) * size, r = 16 + hash(k, 3) * 40, l = 200 + hash(k, 4) * 40;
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
    bench: { ...shop.paint("benchOak", rgb(0.62, 0.38, 0.18), { rough: 0.55, texture: grain, tile: 9, glow: 0.04 }), turn: TURN.behind },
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
  blockAt(shop, paint, at(x, y, z, ry), w, h, d);
}

/** The same block stood wherever .m puts its foot: on a thing that is itself turned and moved */
export function blockAt(shop: SetShop, paint: Paint, m: Matrix, w: number, h: number, d: number): void {
  const e = Math.min(w, h, d) * 0.06, up = Matrix.Translation(0, e, 0).multiply(m);
  shop.put(paint, box(w - e * 2, h, d - e * 2), m);
  shop.put(paint, box(w, h - e * 2, d - e * 2), up);
  shop.put(paint, box(w - e * 2, h - e * 2, d), up);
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
 * straight overhead would) was a white sun under the bloom from the placement view; the room's reflection (render/studio.ts) is the water's shine.
 */
const RESIN_GLINT = 0.06;

/**
 * Poured resin, `outline` (x, z) at height y: water with a moving face (render/water.ts). Where the engine cannot draw that, or `?polish=-grain`,
 * a glossy, slightly see-through sheet over a painted bed.
 */
export function resin(shop: SetShop, outline: Pt[], y: number, tone: Color3, bedDepth = 0.6): void {
  const top = shop.paint(`resin${shop.scene.materials.length}`, tone, { rough: 0.06, glow: 0.12, alpha: 0.82, wet: "water" });
  if (top.mat.alpha === 1) {
    shop.put(top, cap(outline, y));
    return;
  }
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
  /** how thick daisies and buttercups stand in its lawns (render/grass.ts): 1 if not said, 0 none */
  flowers?: number;
}

/**
 * The lamp against the room. Lit as the recipes were first written, the sky fill outshone the lamp two to one on open ground (the engine divides a
 * lamp's light by pi and not a sky's), so a shadow kept seventy parts in a hundred of the light and everything lay flat. A model photographed on a
 * bench is the other way about: the lamp makes the picture and the room only opens its shadows. LAMP and FILL turn the recipes round, keeping the
 * brightness of open ground where it was.
 */
const LAMP = 2.35, FILL = 0.4;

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
 * Puts the set in the workshop: a soft wall all round in place of the sky (the old sky dome is hidden), fog of the wall's colour, the lamp's
 * light. Returns what puts the scene back.
 */
export function room(shop: SetShop, look: RoomLook): () => void {
  const scene = shop.scene;
  const plan = floorBeingLaid();
  if (plan) plan.flowers = look.flowers ?? 1;
  const clear = scene.clearColor.clone(), fog = scene.fogColor.clone();
  const sky = scene.getMeshByName("skyDome");
  const skyOn = sky?.isEnabled();
  sky?.setEnabled(false);
  const wall = MeshBuilder.CreateSphere(`${shop.prefix}_room`, { diameter: 1800, segments: 24, sideOrientation: Mesh.BACKSIDE }, scene);
  // unlit, its colours painted on (workshopWall.ts), as the game's own sky dome is (a PBR emissive would paint over the gradient)
  const mat = new StandardMaterial(`${shop.prefix}_room`, scene);
  mat.diffuseColor = Color3.Black();
  mat.specularColor = Color3.Black();
  mat.emissiveColor = Color3.Black();
  mat.emissiveTexture = workshopWall(`${shop.prefix}_roomWall`, scene, {
    wallTop: look.wallTop, wallLow: look.wallLow, lamp: look.lamp, window: look.fill, lampBearing: (Math.atan2(0.53, 0.52) * 180) / Math.PI + (look.sun?.turn ?? 0),
  });
  mat.disableLighting = true;
  mat.fogEnabled = false;
  wall.material = mat;
  wall.infiniteDistance = true;
  wall.applyFog = false;
  wall.isPickable = false;
  wall.alwaysSelectAsActiveMesh = true;
  drawnAt(wall, TURN.behind);
  scene.getGlowLayerByName("glow")?.addExcludedMesh(wall);
  scene.clearColor.set(look.wallLow.r, look.wallLow.g, look.wallLow.b, 1);
  scene.fogColor = look.wallLow.clone();
  const hemi = scene.getLightByName("hemi") as import("@babylonjs/core").HemisphericLight | null;
  const dir = scene.getLightByName("dir") as import("@babylonjs/core").DirectionalLight | null;
  const h = hemi ? { i: hemi.intensity, d: hemi.diffuse.clone(), g: hemi.groundColor.clone() } : null;
  const d = dir ? { i: dir.intensity, d: dir.diffuse.clone(), dir: dir.direction.clone(), pos: dir.position.clone() } : null;
  // with the room lighting the set (render/studio.ts) the sky light is only what the plain unshaded materials need
  const lit = polishOn("reflections");
  if (hemi) { hemi.intensity = look.fillPower * (lit ? 0.08 : FILL * 1.1); hemi.diffuse = look.fill.clone(); hemi.groundColor = look.fillGround.clone(); }
  if (dir) {
    dir.intensity = look.lampPower * LAMP;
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
  const env = lit ? studio(scene, {
    lamp: (dir ? dir.direction.scale(-1) : new Vector3(0.5, 0.7, 0.5)).normalize(), lampColor: look.lamp.scale(look.lampPower),
    window: look.fill.scale(look.fillPower * FILL), bounce: look.fillGround.scale(look.fillPower), wallTop: look.wallTop, wallLow: look.wallLow,
  }) : null;
  if (env) { scene.environmentTexture = env; scene.environmentIntensity = 1; }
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

/** The backdrop's top moulding, painted along the panel's top edge: .height m of maple with a pale bead on top and a shadow line under it */
const BACKDROP_MOULDING = { height: 1.5, wood: "#d9a05b", bead: "#f3cf93", dark: "#8a5a2b", shadow: "rgba(40,30,20,0.28)" };
/** How far the panel goes on past the painting at either end, radians, the end of the painting over again in mirror image: the battle's camera runs behind an army along the field, and the panel's edge stood in its frame */
export const BACKDROP_MORE = 0.35;

/**
 * A painted backdrop: a curved plywood panel standing round the back of the set (the side the cameras look toward, +z), the painting on its
 * inside, bare plies on its back and top edge. Centred on (cx, cz), `radius` out, from angle a0 to a1 (radians, 0 = +x, PI/2 = +z), from y0 to y1.
 * `round`, the painting goes on all the way: the shot of the winners looks any way there is, and the sky ended beside them. What the panel leaves open is
 * filled with the whole painting over again in mirror image, drawn in to fit, so that it meets itself on both sides; or, where something in it must not be
 * seen twice (a moon), with that share of it past its left end (`joint`) and the rest past its right, a batten over where the two meet.
 */
export function backdrop(shop: SetShop, paints: HousePaints, painting: DynamicTexture, opts: { cx?: number; cz?: number; radius: number; a0: number; a1: number; y0: number; y1: number; round?: boolean; joint?: number }): Mesh {
  const { radius, a0, a1, y0, y1, round, joint } = opts;
  const cx = opts.cx ?? 0, cz = opts.cz ?? 0;
  const seg = round ? 116 : 80;
  const p: number[] = [], uv: number[] = [], i: number[] = [];
  // (in lengths of the painting: how far the panel goes on past either end of it, and how much of the picture is laid on that)
  const open = (2 * Math.PI) / (a1 - a0) - 1, left = !round ? BACKDROP_MORE / (a1 - a0) : joint ?? open / 2, right = round ? open - left : left, drawnIn = round && joint === undefined ? 1 / open : 1;
  painting.wrapU = Texture.MIRROR_ADDRESSMODE;
  for (let s = 0; s <= seg; s++) {
    const t = -left + (1 + left + right) * (s / seg), a = a1 + (a0 - a1) * t; // left to right as seen from inside
    const u = t < 0 ? t * drawnIn : t > 1 ? 1 + (t - 1) * drawnIn : t;
    const x = cx + Math.cos(a) * radius, z = cz + Math.sin(a) * radius;
    p.push(x, y0, z, x, y1, z);
    uv.push(u, 0, u, 1);
    if (s < seg) { const e = s * 2; i.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); }
  }
  // A maple moulding along the top: from the battle's low camera the panel's top edge crossed the frame as a bare curve between the painted
  // sky and the room's wall, a seam in the sky. Framed, it is plainly the edge of a painted panel. Painted on (the panel takes no fog and
  // lights itself, so the wood keeps its colour at this distance; a part of its own would be one more mesh on every map).
  try {
    const M = BACKDROP_MOULDING, ctx = painting.getContext() as CanvasRenderingContext2D;
    const { width: w, height: h } = painting.getSize();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // the painter's sheet is scaled up on the canvas
    const band = Math.max(4, Math.round((h * M.height) / (y1 - y0)));
    // as bright as the sky it frames: the panel lights itself, and full maple over a night sky was a glowing orange hoop
    const sky = (painting.metadata as PaintedSky | null)?.skyTop ?? ctx.getImageData(Math.floor(w / 2), 1, 1, 1).data;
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
  drawnAt(mesh, TURN.behind);
  shop.scene.getGlowLayerByName("glow")?.addExcludedMesh(mesh);
  // A batten over the joint. Like the painting it is there from inside alone, and past BACKDROP_MORE the panel has no back: zoomed out the lens stands beyond it, looking in
  if (round && joint !== undefined) {
    const at = a1 + (a1 - a0) * joint, half = 0.6 / radius, strip: number[] = [];
    for (const [a, y] of [[at - half, y0], [at - half, y1], [at + half, y1], [at + half, y0]]) strip.push(cx + Math.cos(a) * (radius - 0.3), y, cz + Math.sin(a) * (radius - 0.3));
    shop.put(paints.maple, facing({ p: strip, i: [0, 1, 2, 0, 2, 3] }, (x, _y, z) => [cx - x, 0, cz - z]));
  }
  // its back and top edge: bare plies a hand thick
  const outline: Pt[] = [];
  for (let s = 0; s <= seg; s++) { const a = a0 - BACKDROP_MORE + ((a1 - a0 + 2 * BACKDROP_MORE) * s) / seg; outline.push([cx + Math.cos(a) * (radius + 0.6), cz + Math.sin(a) * (radius + 0.6)]); }
  shop.put(paints.ply, plyWall(outline, y1, y0, { closed: false, ply: 2.5 }));
  const rim: Pt[] = [...outline, ...outline.slice().reverse().map(([x, z]): Pt => {
    const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz);
    return [cx + (dx / l) * (l - 0.62), cz + (dz / l) * (l - 0.62)];
  })];
  shop.put(paints.maple, cap(rim, y1));
  return mesh;
}
