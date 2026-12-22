// Where things lie on a carved map: soft noise, the shape of a coast, and what is known all over the table on a grid (`Lay`), with its outlines and the
// surface inside them. Arithmetic alone, so that the ground can be asked for where nothing is drawn (the battle's worker).
import type { Geo, Pt } from "../wood/set";

/** A number of its own for each cell, 0 to 1 */
export const cell = (i: number, j: number, seed: number): number => {
  let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(seed + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Soft noise, 0 to 1, a cell to a unit; `wrap` cells to a repeat along x */
export function noise(x: number, z: number, seed: number, wrap = 0): number {
  const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g);
  const a = wrap ? ((i % wrap) + wrap) % wrap : i, b = wrap ? (a + 1) % wrap : i + 1;
  const p = cell(a, j, seed), q = cell(b, j, seed), r = cell(a, j + 1, seed), u = cell(b, j + 1, seed);
  return p + (q - p) * s + (r - p) * t + (p - q - r + u) * s * t;
}
/** The same with finer noise on it: a coast's, about 0 and between -0.5 and 0.5 */
export const rough = (x: number, z: number, seed: number): number => (noise(x, z, seed) * 0.54 + noise(x * 2.03 + 7.1, z * 2.03, seed) * 0.27 + noise(x * 4.1 + 3.7, z * 4.1, seed) * 0.13 + noise(x * 8.3, z * 8.3 + 9.2, seed) * 0.06) - 0.5;
/** Two shapes run together where they come within k of each other */
export function melt(a: number, b: number, k: number): number { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
/** How far outside a rounded rectangle a place is, less than nothing inside */
export function outside(x: number, z: number, hx: number, hz: number, r: number): number {
  const a = Math.abs(x) - hx + r, b = Math.abs(z) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
}
/** From 0 to 1 and level at both ends */
export const ease = (t: number): number => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** What a run of places [how far, what] gives at `t`, straight between them */
export function along(run: Pt[], t: number): number {
  let k = 1;
  while (k < run.length - 1 && t > run[k][0]) k++;
  const [a, x] = run[k - 1], [b, y] = run[k], q = Math.min(1, Math.max(0, (t - a) / (b - a || 1)));
  return x + (y - x) * q;
}

/** A line of places drawn through as a road runs, `n` to a stretch */
export function flowing(run: Pt[], n = 5): Pt[] {
  const out: Pt[] = [], p = (k: number): Pt => run[Math.min(run.length - 1, Math.max(0, k))];
  for (let k = 0; k + 1 < run.length; k++) for (let j = 0; j < n; j++) {
    const [a, b, c, d] = [p(k - 1), p(k), p(k + 1), p(k + 2)], t = j / n, w = (q: 0 | 1) => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q])));
    out.push([w(0), w(1)]);
  }
  return [...out, run[run.length - 1]];
}
/** How far a place lies from the nearest of some lines (roads, a river), m; where two meet, their corners are rounded over `k` m */
export function offLines(lines: Pt[][], x: number, z: number, k = 3): number {
  let d = 99;
  for (const run of lines) {
    let near = 1e9;
    for (let j = 1; j < run.length; j++) {
      const [a, b] = run[j - 1], [c, e] = run[j], u = c - a, v = e - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))), p = x - a - u * t, q = z - b - v * t;
      near = Math.min(near, p * p + q * q);
    }
    d = melt(d, Math.sqrt(near), k);
  }
  return d;
}

export const areaOf = (l: Pt[]): number => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Is a place inside an outline? */
export function within(l: Pt[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > z !== l[j][1] > z && x < ((l[j][0] - l[i][0]) * (z - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) c = !c;
  return c;
}

/** Corners eased twice over, then the points that say nothing left out */
function eased(loop: Pt[], slack: number): Pt[] {
  let out = loop;
  for (let k = 0; k < 2; k++) out = out.flatMap((p, i): Pt[] => { const q = out[(i + 1) % out.length]; return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; });
  const kept: Pt[] = [out[0]];
  let last = 0;
  // from each kept point, as far on as no point passed over lies more than `slack` off the straight
  for (let i = 2; i <= out.length; i++) {
    const a = out[last], b = out[i % out.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    let far = l > 5;
    for (let j = last + 1; j < i && !far; j++) far = Math.abs((out[j][0] - a[0]) * dz - (out[j][1] - a[1]) * dx) / l > slack;
    if (far) kept.push(out[(last = i - 1)]);
  }
  return kept.length > 3 ? kept : out;
}

/** An outline with no side longer than `most` */
export const shortened = (loop: Pt[], most: number): Pt[] => loop.flatMap((a, i): Pt[] => {
  const b = loop[(i + 1) % loop.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / most) || 1;
  return Array.from({ length: n }, (_, k): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
});

/** Which way out of an outline is at each of its corners */
export function outward(outline: Pt[]): Pt[] {
  const n = outline.length, turn = areaOf(outline) > 0 ? 1 : -1;
  return outline.map((_, k): Pt => { const a = outline[(k + n - 1) % n], b = outline[(k + 1) % n], dx = (b[0] - a[0]) * turn, dz = (b[1] - a[1]) * turn, l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; });
}

/** Something known all over the table at the corners of a grid `step` m apart, out to hx and hz: how far inland a place is, how high it stands */
export class Lay {
  /** Row by row from the near left corner; `of` is told which it is asked for, so that one lay may be made of others on the same grid */
  readonly at: Float32Array;
  private readonly _nx: number;
  private readonly _nz: number;
  constructor(readonly hx: number, readonly hz: number, readonly step: number, of: (x: number, z: number, o: number) => number) {
    this._nx = Math.round((hx * 2) / step) + 1;
    this._nz = Math.round((hz * 2) / step) + 1;
    this.at = new Float32Array(this._nx * this._nz);
    for (let j = 0, o = 0; j < this._nz; j++) for (let i = 0; i < this._nx; i++, o++) this.at[o] = of(i * step - hx, j * step - hz, o);
  }

  /** What it is at a place, evenly between the corners round it; past the grid's edge as at the edge */
  read(x: number, z: number): number {
    const { _nx: nx, _nz: nz, at, step } = this;
    const u = Math.min(nx - 1.001, Math.max(0, (x + this.hx) / step)), v = Math.min(nz - 1.001, Math.max(0, (z + this.hz) / step)), i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * nx + i;
    const a = at[o] + (at[o + 1] - at[o]) * f, b = at[o + nx] + (at[o + nx + 1] - at[o + nx]) * f;
    return a + (b - a) * g;
  }

  /** Takes away the pieces of it over 0 that are smaller than `least` square metres: too small to be boards */
  mend(least: number): this {
    const { _nx: nx, _nz: nz, at, step } = this;
    for (const l of this.over(0, 0)) {
      if (areaOf(l) >= least) continue;
      const xs = l.map((p) => p[0]), zs = l.map((p) => p[1]), i1 = Math.min(nx - 1, Math.ceil((Math.max(...xs) + this.hx) / step)), j1 = Math.min(nz - 1, Math.ceil((Math.max(...zs) + this.hz) / step));
      for (let j = Math.max(0, Math.floor((Math.min(...zs) + this.hz) / step)); j <= j1; j++) for (let i = Math.max(0, Math.floor((Math.min(...xs) + this.hx) / step)); i <= i1; i++) if (within(l, i * step - this.hx, j * step - this.hz)) at[j * nx + i] = Math.min(at[j * nx + i], -1);
    }
    return this;
  }

  /** How far it stands over a level at a corner of the grid: never at the grid's own edge, so that every outline closes */
  private _over(i: number, j: number, level: number): number { return i <= 0 || j <= 0 || i >= this._nx - 1 || j >= this._nz - 1 ? -1 : this.at[j * this._nx + i] - level; }
  /** The sides of the grid's cells, each with a number of its own: below, right, above, left */
  private _side(i: number, j: number, s: number): number { return 2 * ((s === 2 ? j + 1 : j) * this._nx + (s === 1 ? i + 1 : i)) + (s % 2); }
  /** Where the line at a level crosses a side */
  private _cross(id: number, level: number): Pt {
    const { _nx: nx } = this, up = id % 2, o = id >> 1, i = o % nx, j = (o - i) / nx, a = this._over(i, j, level), b = up ? this._over(i, j + 1, level) : this._over(i + 1, j, level), t = a / (a - b);
    return [(i + (up ? 0 : t)) * this.step - this.hx, (j + (up ? t : 0)) * this.step - this.hz];
  }

  /** The outlines of the places where it is over a level, anticlockwise from above (its pools, and scraps under `least` square metres, are left out) */
  over(level: number, least = 12, slack = 0.03): Pt[][] {
    const { _nx: nx, _nz: nz } = this, next = new Map<number, number>(), at = (i: number, j: number) => this._over(i, j, level);
    // from which side to which the line runs for each set of corners inside, those on its left
    const RUNS = [[], [0, 3], [1, 0], [1, 3], [2, 1], [0, 3, 2, 1], [2, 0], [2, 3], [3, 2], [0, 2], [1, 0, 3, 2], [1, 2], [3, 1], [0, 1], [3, 0], []];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const runs = RUNS[(at(i, j) > 0 ? 1 : 0) | (at(i + 1, j) > 0 ? 2 : 0) | (at(i + 1, j + 1) > 0 ? 4 : 0) | (at(i, j + 1) > 0 ? 8 : 0)];
      for (let k = 0; k < runs.length; k += 2) next.set(this._side(i, j, runs[k]), this._side(i, j, runs[k + 1]));
    }
    const out: Pt[][] = [];
    while (next.size) {
      const first = next.keys().next().value!, loop: Pt[] = [];
      for (let id: number | undefined = first; id !== undefined; ) { loop.push(this._cross(id, level)); const to = next.get(id); next.delete(id); id = to === first ? undefined : to; }
      if (loop.length > 3 && areaOf(loop) > least) out.push(eased(loop, slack));
    }
    return out;
  }

  /**
   * The surface over the places where it is over a level, `high` m up at each, its cells cut along the line. A whole cell is split from its near right
   * corner to its far left, as the battle's marks are laid (render/battleMarks.ts): on the same grid neither comes through the other.
   */
  surface(level: number, high: (x: number, z: number) => number): Geo {
    const { _nx: nx, _nz: nz, step } = this, g: Geo = { p: [], i: [] }, corners = new Int32Array(nx * nz).fill(-1), crossed = new Map<number, number>();
    const put = (x: number, z: number): number => { g.p.push(x, high(x, z), z); return g.p.length / 3 - 1; };
    const corner = (i: number, j: number): number => { const o = j * nx + i; return corners[o] < 0 ? (corners[o] = put(i * step - this.hx, j * step - this.hz)) : corners[o]; };
    const cross = (id: number): number => { let q = crossed.get(id); if (q === undefined) crossed.set(id, (q = put(...this._cross(id, level)))); return q; };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const round: Array<[number, number]> = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = round.map(([a, b]) => this._over(a, b, level));
      if (v.every((q) => q <= 0)) continue;
      if (v.every((q) => q > 0)) { const [a, b, c, d] = round.map((q) => corner(...q)); g.i.push(a, b, d, b, c, d); continue; }
      const poly: number[] = [];
      for (let k = 0; k < 4; k++) {
        if (v[k] > 0) poly.push(corner(...round[k]));
        if (v[k] > 0 !== v[(k + 1) % 4] > 0) poly.push(cross(this._side(i, j, k)));
      }
      for (let k = 1; k + 1 < poly.length; k++) g.i.push(poly[0], poly[k], poly[k + 1]);
    }
    return g;
  }
}
