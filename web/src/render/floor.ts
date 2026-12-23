// What the ground is made of, place by place: grass, soft cloth, snow, water or something hard, its colour and its height as drawn. A set is built
// from parts (map/redesign/wood/set.ts SetShop.put), and each part that lies on or near the ground is laid into this plan as it is built, the
// highest on top. The grass (render/grass.ts) grows by it, the battle's marks (render/battleMarks.ts) and its dust (render/cotton.ts) take after it.
// Drawn only: the battle never reads it. The old look (?mapart=none), the battle worker and a headless page have none.

import type { Scene } from "@babylonjs/core/scene";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import type { HeightField } from "../map/terrain";
import { seededRandom, withOwnRandom } from "../physics/random";
import { polishOn } from "./polish";

export const GROUND = { none: 0, hard: 1, cloth: 2, snow: 3, water: 4, grass: 5 } as const;
export type Ground = (typeof GROUND)[keyof typeof GROUND];

/** What a paint is as a ground. `turf` is how tall grass stands on it (1 a lawn), for grass alone. */
export interface FloorPaint { kind: Ground; r: number; g: number; b: number; turf: number }

/**
 * The plan covers .halfX by .halfZ m either side of the centre, .res cells a metre. A hard part counts as ground up to .step m over the walked
 * ground (a kerb, a tree's foot, a path of boards), so a trunk or a wall leaves the lawn it stands on alone.
 */
export const FLOOR = { halfX: 84, halfZ: 76, res: 6, step: 0.6 };

/** How far out from its banks a water's depth is told apart, m (render/water.ts) */
export const SHORE = 9;

export class Floor {
  readonly nx = Math.round(FLOOR.halfX * 2 * FLOOR.res);
  readonly nz = Math.round(FLOOR.halfZ * 2 * FLOOR.res);
  readonly kind = new Uint8Array(this.nx * this.nz);
  /** the paint's light-linear colour, a square root kept in a byte so the dark greens hold their steps */
  readonly rgb = new Uint8Array(this.nx * this.nz * 3);
  readonly turf = new Uint8Array(this.nx * this.nz);
  readonly y = new Float32Array(this.nx * this.nz).fill(-1e4);

  /** how thick flowers stand in its grass: 1 a meadow's drifts, 0 none (a set's look says, map/redesign/wood/set.ts RoomLook) */
  flowers = 1;
  /**
   * the grid the set's rolling ground is laid on, m, a corner of it at (0, 0); 0 where the set does not say. The battle's marks are laid on the same
   * (render/battleMarks.ts), so neither comes through the other, and the grass is shaded by the slopes it stands on (render/grass.ts).
   */
  grid = 0;
  /** how many times as steep as it is a lawn or a drift of snow is shaded, its cloth and its blades alike: from above, a low swell hardly shows by its own fall alone */
  shade = 1;

  constructor(readonly height: HeightField) {}

  /** The cell under (x, z), or -1 off the plan */
  cell(x: number, z: number): number {
    const i = Math.floor((x + FLOOR.halfX) * FLOOR.res), j = Math.floor((z + FLOOR.halfZ) * FLOOR.res);
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }

  kindAt(x: number, z: number): Ground {
    const c = this.cell(x, z);
    return c < 0 ? GROUND.none : (this.kind[c] as Ground);
  }

  /** 1 where a sheet of water lies, whatever stands over it (a bridge is no bank), 2 where a wall goes down through it */
  private readonly _wet = new Uint8Array(this.nx * this.nz);
  /** The heights water lies at, and the parts tall enough to stand in it, kept while the set is built */
  private readonly _levels = new Set<number>();
  private _tall: { p: ArrayLike<number>; index: ArrayLike<number>; lo: number; hi: number }[] = [];

  /** The set is built: where its walls, piers and cliffs cut the water's face are its banks, with the sheets' own edges */
  settle(): void {
    const wet = this._wet;
    for (const level of this._levels) for (const { p, index, lo, hi } of this._tall) {
      if (lo > level - 0.02 || hi < level + 0.02) continue;
      for (let t = 0; t < index.length; t += 3) {
        const cut: number[] = [];
        for (let k = 0; k < 3; k++) {
          const a = index[t + k] * 3, b = index[t + ((k + 1) % 3)] * 3, u = p[a + 1] - level, v = p[b + 1] - level;
          if (u > 0 === v > 0) continue;
          const s = u / (u - v);
          cut.push(p[a] + (p[b] - p[a]) * s, p[a + 2] + (p[b + 2] - p[a + 2]) * s);
        }
        if (cut.length !== 4) continue;
        const n = Math.ceil(Math.hypot(cut[2] - cut[0], cut[3] - cut[1]) * FLOOR.res * 1.5) + 1;
        for (let k = 0; k <= n; k++) {
          const c = this.cell(cut[0] + ((cut[2] - cut[0]) * k) / n, cut[1] + ((cut[3] - cut[1]) * k) / n);
          if (c >= 0 && c < wet.length && wet[c] === 1) wet[c] = 2;
        }
      }
    }
    this._tall = [];
  }

  private _shore: RawTexture | null | undefined;
  /** How far each place in the water lies from the nearest bank, over SHORE; null where the set has no water */
  shore(scene: Scene): RawTexture | null {
    if (this._shore !== undefined) return this._shore;
    const { nx, nz, _wet: wet } = this, d = new Uint16Array(nx * nz), far = Math.round(SHORE * FLOOR.res * 3) + 6;
    let any = false;
    for (let o = 0; o < d.length; o++) if (wet[o] === 1) { d[o] = far; any = true; }
    if (!any) return (this._shore = null);
    // the distance passed on from cell to cell, three to a step across and four to one aslant, once down the plan and once back up
    for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++, o++) {
      if (!d[o]) continue;
      let v = d[o];
      if (i > 0) v = Math.min(v, d[o - 1] + 3);
      if (j > 0) { v = Math.min(v, d[o - nx] + 3); if (i > 0) v = Math.min(v, d[o - nx - 1] + 4); if (i < nx - 1) v = Math.min(v, d[o - nx + 1] + 4); }
      d[o] = v;
    }
    const out = new Uint8Array(nx * nz);
    for (let j = nz - 1, o = nx * nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--, o--) {
      if (!d[o]) continue;
      let v = d[o];
      if (i < nx - 1) v = Math.min(v, d[o + 1] + 3);
      if (j < nz - 1) { v = Math.min(v, d[o + nx] + 3); if (i < nx - 1) v = Math.min(v, d[o + nx + 1] + 4); if (i > 0) v = Math.min(v, d[o + nx - 1] + 4); }
      d[o] = v;
      out[o] = Math.min(255, Math.round(((v - 1.5) / 3 / FLOOR.res / SHORE) * 255));
    }
    this._shore = withOwnRandom(() => RawTexture.CreateRTexture(out, nx, nz, scene, false, false, Texture.BILINEAR_SAMPLINGMODE, 0), seededRandom(0x5407e));
    this._shore.wrapU = this._shore.wrapV = Texture.CLAMP_ADDRESSMODE;
    return this._shore;
  }

  private _lent = false;
  dispose(): void {
    if (!this._lent) this._shore?.dispose();
    this._shore = null;
  }

  /** The same plan over again under another ground, for what a level lays on it besides (`amendFloor`) */
  copy(height: HeightField): Floor {
    const f = new Floor(height);
    f.kind.set(this.kind); f.rgb.set(this.rgb); f.turf.set(this.turf); f.y.set(this.y); f._wet.set(this._wet);
    for (const level of this._levels) f._levels.add(level);
    f.flowers = this.flowers; f.grid = this.grid; f.shade = this.shade;
    // (a level stands nothing in the water, so its banks are the set's: their picture is lent, not made again)
    if (this._shore !== undefined) { f._shore = this._shore; f._lent = true; }
    return f;
  }

  /** Lays the parts of a built piece that face up: `p` its corners, `n` their normals, in the world */
  lay(p: ArrayLike<number>, index: ArrayLike<number>, n: ArrayLike<number>, paint: FloorPaint, tint: { r: number; g: number; b: number } | undefined, c: ArrayLike<number> | undefined): void {
    const { nx, nz, kind, rgb, turf, y } = this, res = FLOOR.res, hx = FLOOR.halfX, hz = FLOOR.halfZ;
    const water = paint.kind === GROUND.water;
    if (!water) {
      let lo = Infinity, hi = -Infinity;
      for (let q = 1; q < p.length; q += 3) { if (p[q] < lo) lo = p[q]; if (p[q] > hi) hi = p[q]; }
      if (hi - lo > 0.25) this._tall.push({ p, index, lo, hi });
    }
    if (paint.kind === GROUND.none) return;
    const hard = paint.kind === GROUND.hard;
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t] * 3, b = index[t + 1] * 3, d = index[t + 2] * 3;
      if (n[a + 1] + n[b + 1] + n[d + 1] < 1.5) continue;
      const ax = p[a], ay = p[a + 1], az = p[a + 2], bx = p[b], by = p[b + 1], bz = p[b + 2], dx = p[d], dy = p[d + 1], dz = p[d + 2];
      const z0 = Math.min(az, bz, dz), z1 = Math.max(az, bz, dz);
      const j0 = Math.max(0, Math.ceil((z0 + hz) * res - 0.5)), j1 = Math.min(nz - 1, Math.floor((z1 + hz) * res - 0.5));
      if (j1 < j0) continue;
      const det = (bx - ax) * (dz - az) - (dx - ax) * (bz - az);
      if (Math.abs(det) < 1e-9) continue;
      if (hard && Math.min(ay, by, dy) > this.height((ax + bx + dx) / 3, (az + bz + dz) / 3) + FLOOR.step) continue;
      // the plane the three corners lie in, for the height of every cell under it
      const sx = ((by - ay) * (dz - az) - (dy - ay) * (bz - az)) / det, sz = ((bx - ax) * (dy - ay) - (dx - ax) * (by - ay)) / det;
      const k = c ? index[t] * 4 : 0;
      const R = Math.sqrt(Math.min(1, paint.r * (tint?.r ?? 1) * (c ? c[k] : 1))) * 255, G = Math.sqrt(Math.min(1, paint.g * (tint?.g ?? 1) * (c ? c[k + 1] : 1))) * 255, B = Math.sqrt(Math.min(1, paint.b * (tint?.b ?? 1) * (c ? c[k + 2] : 1))) * 255;
      const tall = Math.round(Math.min(2, paint.turf) * 127);
      if (water) this._levels.add(Math.round(ay * 100) / 100);
      for (let j = j0; j <= j1; j++) {
        const z = (j + 0.5) / res - hz;
        // where this row crosses the three sides
        let lo = Infinity, hi = -Infinity;
        const cut = (px: number, pz: number, qx: number, qz: number) => {
          if ((pz <= z) === (qz <= z)) return;
          const x = px + ((z - pz) / (qz - pz)) * (qx - px);
          if (x < lo) lo = x;
          if (x > hi) hi = x;
        };
        cut(ax, az, bx, bz); cut(bx, bz, dx, dz); cut(dx, dz, ax, az);
        const i0 = Math.max(0, Math.ceil((lo + hx) * res - 0.5)), i1 = Math.min(nx - 1, Math.floor((hi + hx) * res - 0.5));
        for (let i = i0, o = j * nx + i0; i <= i1; i++, o++) {
          const x = (i + 0.5) / res - hx, h = ay + (x - ax) * sx + (z - az) * sz;
          if (water) this._wet[o] = 1;
          if (h < y[o]) continue;
          if (hard && h > this.height(x, z) + FLOOR.step) continue;
          y[o] = h;
          kind[o] = paint.kind;
          turf[o] = tall;
          rgb[o * 3] = R; rgb[o * 3 + 1] = G; rgb[o * 3 + 2] = B;
        }
      }
    }
  }
}

let laying: Floor | null = null, current: Floor | null = null, over: HeightField | null = null, under: Floor | null = null;

/** A set is about to be built over a map's layout (map/redesign/kit.ts) */
export function beginFloor(height: HeightField): void {
  over = height;
  under = null;
  laying = polishOn("grass") || polishOn("marks") ? new Floor(height) : null;
}

/** A level is about to stand pieces of its own on the set (map/redesign/kit.ts `dressLevel`), on ground it may have raised: they are laid on a copy of the set's plan */
export function amendFloor(height: HeightField): void {
  over = height;
  under = current;
  laying = current?.copy(height) ?? null;
}

/** The walked ground under the set being built; null outside a build */
export function groundBeingLaid(): HeightField | null { return over; }

/** The plan being laid, for the set's kit; null outside a build */
export function floorBeingLaid(): Floor | null { return laying; }

/** The set, or the level's pieces, are built: the plan becomes the ground's. Returns what takes it away again with them, and brings back the plan it was laid on. */
export function endFloor(): () => void {
  const mine = laying, was = under;
  mine?.settle();
  laying = null;
  over = null;
  under = null;
  current = mine;
  return () => { mine?.dispose(); if (current === mine) current = was; };
}

/** The ground of the set that stands, or null where there is none (the old look) */
export function floorNow(): Floor | null { return current; }
