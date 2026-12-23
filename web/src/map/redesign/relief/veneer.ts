// The carved relief: a battlefield laid out on a table as the campaign's map is (ui/campaignMap.ts), one country of that map seen from close by. The land
// is boards, each a piece of its own with a burnt edge, one lying on another: sand on the sea's, turf on the sand, rock on the turf. The turf swells into
// low hills that are truly there (relief/land/tribal_hills.ts), with the lawn of the Turned wood sets growing on it; round the land the sea steps down into
// the deep in blue boards, and behind it all stand more boards, cut as hills and clouds.
//
// The game's own look since December 2026. The shapes and the finish are the Turned wood workshop's (wood/set.ts), so no new shader is asked for. What is
// new is here: how a veneer is cut from its log (`Cut`), the edges of a board, and the sheet laid over veneers for their grain and the scorch along a cut
// (`Sheet`).
import { Color3, DynamicTexture, Mesh, Texture, VertexData, type Scene } from "@babylonjs/core";
import { WOOD_AT } from "../../../render/wood";
import { GROUND, floorBeingLaid } from "../../../render/floor";
import { TURN, drawnAt, highestFirst } from "../../../render/drawOrder";
import type { HeightField } from "../../terrain";
import { SetShop, cap, type Geo, type Paint, type Pt } from "../wood/set";
import { areaOf, cell, outward } from "./lay";

const WHITE = new Color3(1, 1, 1);
/** A colour as the level map gives it (0 to 1, as the eye sees it) for the light to work with */
export const stain = (r: number, g: number, b: number): Color3 => new Color3(r * r, g * g, b * b);
export const between = (a: Color3, b: Color3, t: number): Color3 => new Color3(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);

// ---- veneers --------------------------------------------------------------------------------------------------------------

/** How a veneer is cut from its log: which way its grain runs (radians round from x), how wide its rings are (m), where the log's heart lies across it, how deep under it, in rings, and how often its rings sway along it (1: as a sound board's do) */
export interface Cut { run: number; ring: number; heart: Pt; deep?: number; sway?: number }

/** The veneers under one printed sheet, laid into one mesh of their own: `span` m the sheet is across */
interface Veneers { paint: Paint; span: number; pick: boolean; p: number[]; n: number[]; i: number[]; c: number[]; uv: number[]; wood: number[] }

/** The set's workshop, with a bench for veneers: flat pieces whose grain and printed sheet go by where they lie, not by their own size */
export class ReliefShop extends SetShop {
  private readonly _laid = new Map<Paint, Veneers>();

  /** The paint of veneers under a printed sheet `span` m across; `pick`: units may be stood on them */
  sheeted(name: string, sheet: Texture, span: number, look: { rings: number; rough: number; gloss?: number; shine?: number; pick?: boolean }): Paint {
    const paint = this.paint(name, WHITE, { rough: 0.8, texture: sheet, wood: look.rings, gloss: look.gloss ?? 0, glow: 0 });
    paint.mat.roughness = look.rough;
    shining(paint, look.shine ?? 1);
    this._laid.set(paint, { paint, span, pick: !!look.pick, p: [], n: [], i: [], c: [], uv: [], wood: [] });
    return paint;
  }

  /** Stained wood, any colour: what a part is stained is its tint, so everything cut from it is one mesh */
  stained(name: string, rings: number, rough: number, shine = 1): Paint {
    const paint = this.paint(name, WHITE, { rough: 0.8, wood: rings, gloss: 0, glow: 0 });
    paint.mat.roughness = rough;
    shining(paint, shine);
    return paint;
  }

  private _lay(paint: Paint, x: number, y: number, z: number, cut: Cut, tint: Color3, nx = 0, ny = 1, nz = 0): void {
    const v = this._laid.get(paint)!, c = Math.cos(cut.run), s = Math.sin(cut.run), k = 1 / cut.ring, dx = x - cut.heart[0], dz = z - cut.heart[1];
    v.p.push(x, y, z);
    v.n.push(nx, ny, nz);
    v.c.push(tint.r, tint.g, tint.b, 1);
    v.uv.push(x / v.span + 0.5, z / v.span + 0.5);
    v.wood.push((dz * c - dx * s) * k, (dx * c + dz * s) * k * (cut.sway ?? 0.75), cut.deep ?? 5);
  }

  veneer(paint: Paint, outline: Pt[], y: number, cut: Cut, tint: Color3): void {
    const g = cap(outline, y), v = this._laid.get(paint)!, base = v.p.length / 3;
    for (let q = 0; q < g.p.length; q += 3) this._lay(paint, g.p[q], y, g.p[q + 2], cut, tint);
    for (const q of g.i) v.i.push(q + base);
  }

  /**
   * A veneer laid over ground that rolls (`Lay.surface`): its rings go by where a place lies, as on a level board, and not by how high it is, or they would
   * run round every hill as contour lines do. Shaded as steep as the set says its ground is (render/floor.ts `shade`), as a lawn is.
   */
  drape(paint: Paint, g: Geo, cut: Cut, tint: Color3): void {
    const v = this._laid.get(paint)!, base = v.p.length / 3, n: number[] = [], lean = floorBeingLaid()?.shade ?? 1, c = new Color3();
    VertexData.ComputeNormals(g.p, g.i, n);
    for (let q = 0; q < g.p.length; q += 3) {
      const x = n[q] * lean, z = n[q + 2] * lean, l = Math.hypot(x, n[q + 1], z) || 1, k = (q / 3) * 4;
      if (g.c) c.set(tint.r * g.c[k], tint.g * g.c[k + 1], tint.b * g.c[k + 2]); else c.copyFrom(tint);
      this._lay(paint, g.p[q], g.p[q + 1], g.p[q + 2], cut, c, x / l, n[q + 1] / l, z / l);
    }
    for (const q of g.i) v.i.push(q + base);
  }

  /** The rounded edge of a board: a strip inside its outline that takes the light as a bevel does, though it lies flat; `tilt` is how far it leans out, 0 to 1 */
  edge(paint: Paint, outline: Pt[], y: number | HeightField, wide: number, cut: Cut, tint: Color3, tilt = 0.8): void {
    const n = outline.length, high = (x: number, z: number): number => (typeof y === "number" ? y : y(x, z)), v = this._laid.get(paint)!, turn = areaOf(outline) > 0 ? 1 : -1, up = Math.sqrt(1 - tilt * tilt), out = outward(outline);
    for (let k = 0; k < n; k++) {
      const e = (k + 1) % n, q = v.p.length / 3;
      for (const j of [k, e]) {
        const [x, z] = outline[j], [ox, oz] = out[j];
        this._lay(paint, x, high(x, z), z, cut, tint, ox * tilt, up, oz * tilt);
        this._lay(paint, x - ox * wide, high(x - ox * wide, z - oz * wide), z - oz * wide, cut, tint);
      }
      // (anticlockwise from above)
      if (turn > 0) v.i.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); else v.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
    }
  }

  override finish(): Mesh[] {
    const out = super.finish();
    for (const v of this._laid.values()) {
      if (!v.i.length) continue;
      const mesh = new Mesh(`${v.paint.mat.name}_veneer`, this.scene), d = new VertexData();
      d.positions = v.p; d.normals = v.n; d.indices = highestFirst(v.p, v.i); d.colors = v.c; d.uvs = v.uv;
      d.applyToMesh(mesh);
      drawnAt(mesh, v.paint.floor.kind === GROUND.water ? TURN.sea : TURN.ground);
      mesh.setVerticesData(WOOD_AT, v.wood, false, 3);
      mesh.material = v.paint.mat;
      mesh.isPickable = v.pick;
      // a sheet on the ground takes shadows and throws none
      mesh.receiveShadows = true;
      mesh.freezeWorldMatrix();
      floorBeingLaid()?.lay(v.p, v.i, v.n, v.paint.floor, undefined, v.c);
      out.push(mesh);
    }
    this._laid.clear();
    return out;
  }
}

/** How much a paint mirrors, of what lacquer does: the lamp's glint and the room's window in it alike */
export function shining(paint: Paint, much: number): void { (paint.mat as unknown as { _metallicF0Factor: number })._metallicF0Factor = much; }

/** The sawn side of a board, from its top down, facing out, or into it where the outline is that of a hole (`hole`); either may be told place by place, for a board that lies on ground that rolls */
export function sawn(outline: Pt[], top: number | HeightField, bottom: number | HeightField, hole = false): Geo {
  const g: Geo = { p: [], i: [] }, turn = areaOf(outline) > 0 !== hole ? 1 : -1, up = (y: number | HeightField, [x, z]: Pt): number => (typeof y === "number" ? y : y(x, z));
  outline.forEach((a, k) => {
    const b = outline[(k + 1) % outline.length], base = g.p.length / 3;
    g.p.push(a[0], up(top, a), a[1], b[0], up(top, b), b[1], b[0], up(bottom, b), b[1], a[0], up(bottom, a), a[1]);
    // (a face is seen from the side it runs anticlockwise from)
    if (turn > 0) g.i.push(base, base + 2, base + 1, base, base + 3, base + 2); else g.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return g;
}

/**
 * A bead run along the edge of a board whose top is not level: its section from the inside out, each place so far in from the outline and so far over the
 * ground there. `tone` gives each its shade, dark at the saw's cut.
 */
export function bead(outline: Pt[], section: Array<[inside: number, over: number, tone: number]>, high: HeightField): Geo {
  const g: Geo = { p: [], i: [], c: [] }, n = outline.length, m = section.length, out = outward(outline), ccw = areaOf(outline) > 0;
  outline.forEach(([x, z], k) => {
    for (const [inside, over, tone] of section) { const a = x - out[k][0] * inside, b = z - out[k][1] * inside; g.p.push(a, high(a, b) + over, b); g.c!.push(tone, tone, tone, 1); }
  });
  for (let k = 0; k < n; k++) for (let j = 0; j + 1 < m; j++) {
    const a = k * m + j, b = ((k + 1) % n) * m + j;
    // (anticlockwise from above, the inside on the left)
    if (ccw) g.i.push(a, a + 1, b, b, a + 1, b + 1); else g.i.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return g;
}

// ---- what is drawn over them -------------------------------------------------------------------------------------------------

/** How bright the sheet is where nothing is drawn: what is lighter than the stain has room above it */
const BARE = 0.86;
/** A stain as it is laid under a sheet, or under one with grain printed on it, which is darker for it by so much */
export const under = (c: Color3, grain = 1): Color3 => c.scale(1 / (BARE * grain) ** 2.2);

/** A sheet `span` m across laid over veneers, drawn on in metres (x across, z up the sheet): it darkens or lightens what they are stained */
export class Sheet {
  readonly ctx: CanvasRenderingContext2D;
  private readonly _tex: DynamicTexture;
  private readonly _px: number;
  constructor(scene: Scene, name: string, readonly span: number, size: number) {
    this._tex = new DynamicTexture(name, { width: size, height: size }, scene, true);
    this.ctx = this._tex.getContext() as CanvasRenderingContext2D;
    this._px = size / span;
    const b = Math.round(BARE * 255);
    this.ctx.fillStyle = `rgb(${b},${b},${b})`;
    this.ctx.fillRect(0, 0, size, size);
    this.ctx.setTransform(this._px, 0, 0, -this._px, size / 2, size / 2);
    this.ctx.lineJoin = this.ctx.lineCap = "round";
  }

  private _trace(loops: Pt[][]): void {
    for (const l of loops) {
      const n = l.length, mid = (i: number): Pt => { const a = l[i % n], b = l[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
      this.ctx.moveTo(...mid(0));
      for (let i = 1; i <= n; i++) this.ctx.quadraticCurveTo(...l[i % n], ...mid(i));
      this.ctx.closePath();
    }
  }

  /** Long soft bands of grain over what lies inside: a tile of timber (`grainTile`) `wide` by `high` m, running .run radians round from x, `much` of its darkness */
  grain(loops: Pt[][], tile: HTMLCanvasElement, run: number, wide: number, high: number, much = 1, from: Pt = [0, 0]): void {
    const { ctx } = this, print = ctx.createPattern(tile, "repeat")!;
    print.setTransform(new DOMMatrix().translateSelf(from[0], from[1]).rotateSelf((run * 180) / Math.PI).scaleSelf(wide / tile.width, high / tile.height));
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = much;
    ctx.fillStyle = print;
    ctx.beginPath(); this._trace(loops); ctx.fill();
    ctx.restore();
  }

  /** A cut burnt by the saw: a dark line, and the scorch beside it */
  burn(loops: Pt[][], wide: number, much = 1): void {
    const { ctx } = this;
    ctx.beginPath(); this._trace(loops);
    for (const [w, a] of [[7, 0.05], [4.4, 0.08], [2.6, 0.16], [1, 0.66]] as const) { ctx.lineWidth = wide * w; ctx.strokeStyle = `rgba(66,34,14,${a * much})`; ctx.stroke(); }
  }

  done(): DynamicTexture {
    this._tex.update();
    this._tex.wrapU = this._tex.wrapV = Texture.CLAMP_ADDRESSMODE;
    this._tex.anisotropicFilteringLevel = 16;
    return this._tex;
  }
}

/** Soft noise over a tile w by h pixels, nx by ny cells to it and the same at both ends: its cells worked out once, read row by row */
function tiled(w: number, h: number, nx: number, ny: number, seed: number): (x: number, y: number) => number {
  const at = new Float32Array(nx * ny), from = new Uint16Array(w), to = new Uint16Array(w), part = new Float32Array(w);
  for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) at[o] = cell(i, j, seed);
  for (let x = 0; x < w; x++) { const u = (x / w) * nx, i = Math.floor(u), f = u - i; from[x] = i; to[x] = (i + 1) % nx; part[x] = f * f * (3 - 2 * f); }
  let row = -1, a = 0, b = 0, k = 0;
  return (x, y) => {
    if (y !== row) { const v = (y / h) * ny, j = Math.floor(v), f = v - j; row = y; a = j * nx; b = ((j + 1) % ny) * nx; k = f * f * (3 - 2 * f); }
    const i = from[x], e = to[x], t = part[x], lo = at[a + i] + (at[a + e] - at[a + i]) * t, hi = at[b + i] + (at[b + e] - at[b + i]) * t;
    return lo + (hi - lo) * k;
  };
}

const tiles = new Map<string, HTMLCanvasElement>();
/** Sawn timber as a tile that repeats both ways, white with its rings and fibres darker, the grain along x: laid over flat colours. `thin`: fainter rings inside each, as the campaign's map has them. Every map asks for the same three, so they are kept: not to be drawn on */
export function grainTile(rings: number, wild: number, seed: number, w = 512, h = 256, thin = 0): HTMLCanvasElement {
  const kept = `${rings},${wild},${seed},${w},${h},${thin}`, had = tiles.get(kept);
  if (had) return had;
  const c = document.createElement("canvas"), ctx = c.getContext("2d")!, img = ctx.createImageData(w, h);
  c.width = w; c.height = h;
  const bend = tiled(w, h, 2, 1, seed), sway = tiled(w, h, 3, 3, seed + 1), shake = tiled(w, h, 9, 9, seed + 2), fibre = tiled(w, h, 9, 75, seed + 4);
  const years = Array.from({ length: rings }, (_, k) => 0.25 + 0.75 * cell(k, 0, seed + 3));
  const late = (f: number, from: number, to: number) => { const t = Math.min(1, Math.max(0, (f - from) / (to - from))); return t * t * (3 - 2 * t) * Math.min(1, (1 - f) / (1 - to)); };
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
    const r = (y / h) * rings + (bend(x, y) + 0.42 * sway(x, y) + 0.1 * shake(x, y)) * wild, ring = Math.floor(r), f = r - ring;
    const dark = late(f, 0.1, 0.93) * years[ring % rings] + (thin ? thin * late(r * 3 - Math.floor(r * 3), 0.3, 0.9) : 0);
    const l = Math.min(255, 255 * (0.97 - 0.34 * dark + 0.12 * (fibre(x, y) - 0.5)));
    img.data[o] = l; img.data[o + 1] = l * (1 - 0.05 * dark); img.data[o + 2] = l * (1 - 0.12 * dark); img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  tiles.set(kept, c);
  return c;
}
