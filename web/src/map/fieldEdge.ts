// Where the field ends. The battle knows no edge of its own: its men go for one another, and only walls and hazards stop them, so a unit the player steers
// (main.ts `steerManual`) could walk off the shore of 21 of the 30 maps and away over the sea (until 2026-12-23). The page holds him to the set's own ground: what
// can be clicked to set a man down on, in whichever look, where it lies at the height men walk at. It is read from the meshes while the field is laid out (render/yards.ts
// draws where men may stand by it) or a unit is held, a little each frame, by the page and for that one man: no other man is held to it, and the battle never hears of it.
import type { Scene } from "@babylonjs/core/scene";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { HazardRegion } from "./hazards";
import { resolveObstacleCollisions, type Obstacle } from "./obstacles";
import type { PlacementZone } from "./placementValidator";
import { GUIDES } from "./redesign/kit";
import { groundHeightAt, isStatic } from "./terrain";

/** What is known of a field besides its meshes: where men may be set down, where the battle drowns or drops them, and what they cannot walk through */
export interface FieldLayout {
  readonly zones: readonly PlacementZone[];
  readonly hazards: readonly HazardRegion[];
  readonly obstacles: readonly Obstacle[];
}

/** The plan it is worked out on, m: .halfX by .halfZ either side of the centre, in cells .cell on a side. Past it is outside */
const PLAN = { halfX: 112, halfZ: 104, cell: 0.5 };
const NX = Math.round((PLAN.halfX * 2) / PLAN.cell), NZ = Math.round((PLAN.halfZ * 2) / PLAN.cell), CELLS = NX * NZ;
/** Distances are passed on in thirds of a cell: so many to a metre */
const THIRDS = 3 / PLAN.cell;
/** How far over or under the walked ground a face may lie and still be what a man there stands on, m */
const UNDERFOOT = 0.35;
/** The widest gap between two boards that is no gap, and the widest strip that is no ground (one shows where a slope cuts through a board below it), m */
const GAP = 2, STRIP = 1;
/** The widest water between two halves of a field that is part of it, m: the armies wade it (the snow farm's river), and so may he */
const WADED = 12;
/** A piece of ground smaller than this share of the largest is an islet out at sea, and no part of the field */
const ISLET = 1 / 8;
/** How far in from the edge anyone stands at the least, m */
const STAND = 0.5;
/** With a tree, a rock or a house at his side, no farther off than this, m, he may stand farther out by such a share of his width: the armies' mammoths and wheelbarrows get by between a tree and the shore so */
const PRESSED = 1, SQUEEZED = 0.75;
/** Where less than this share of the zones is such ground (on some maps the old look's cannot be clicked), the field is the box round them and so many metres more */
const KNOWN = 0.5, ROUND_ZONES = 4;

/** How far every cell of a plan lies from the nearest that is `what`, in thirds of a cell: passed on from cell to cell, three to a step across and four to one aslant, once down the plan and once back up */
export function farFrom(cells: Uint8Array, what: number, nx: number, nz: number): Uint16Array {
  const count = nx * nz, d = new Uint16Array(count);
  for (let o = 0; o < count; o++) d[o] = cells[o] === what ? 0 : 60000;
  for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++, o++) {
    let v = d[o];
    if (v === 0) continue;
    if (i > 0) v = Math.min(v, d[o - 1] + 3);
    if (j > 0) {
      v = Math.min(v, d[o - nx] + 3);
      if (i > 0) v = Math.min(v, d[o - nx - 1] + 4);
      if (i < nx - 1) v = Math.min(v, d[o - nx + 1] + 4);
    }
    d[o] = v;
  }
  for (let j = nz - 1, o = count - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--, o--) {
    let v = d[o];
    if (v === 0) continue;
    if (i < nx - 1) v = Math.min(v, d[o + 1] + 3);
    if (j < nz - 1) {
      v = Math.min(v, d[o + nx] + 3);
      if (i < nx - 1) v = Math.min(v, d[o + nx + 1] + 4);
      if (i > 0) v = Math.min(v, d[o + nx - 1] + 4);
    }
    d[o] = v;
  }
  return d;
}
const far = (cells: Uint8Array, what: number): Uint16Array => farFrom(cells, what, NX, NZ);

/** The plan with every cell within `r` m of one that is `what` made the same */
function spread(cells: Uint8Array, what: number, r: number): Uint8Array {
  const d = far(cells, what), most = r * THIRDS, out = new Uint8Array(CELLS);
  for (let o = 0; o < CELLS; o++) out[o] = d[o] <= most ? what : 1 - what;
  return out;
}

const clamp = (v: number, most: number): number => (v < 0 ? 0 : v > most ? most : v);
/** The first and the last cell of a row, or of a column, whose middle lies between two places */
const cellsBetween = (a: number, b: number, half: number, n: number): [number, number] =>
  [Math.max(0, Math.ceil((a + half) / PLAN.cell - 0.5)), Math.min(n - 1, Math.floor((b + half) / PLAN.cell - 0.5))];

/** The cell a place lies in, or the nearest on the plan */
const cellOf = (x: number, z: number): number => clamp(Math.floor((z + PLAN.halfZ) / PLAN.cell), NZ - 1) * NX + clamp(Math.floor((x + PLAN.halfX) / PLAN.cell), NX - 1);

/** Marks every cell of a box, or of a disc in it, as ground */
function fill(on: Uint8Array, x0: number, x1: number, z0: number, z1: number, disc?: { x: number; z: number; r: number }): void {
  const [i0, i1] = cellsBetween(x0, x1, PLAN.halfX, NX), [j0, j1] = cellsBetween(z0, z1, PLAN.halfZ, NZ);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (disc && Math.hypot((i + 0.5) * PLAN.cell - PLAN.halfX - disc.x, (j + 0.5) * PLAN.cell - PLAN.halfZ - disc.z) > disc.r) continue;
    on[j * NX + i] = 1;
  }
}

export class FieldEdge {
  /** How far in from the edge the middle of every cell lies, m, less than 0 past it */
  private _in: Float32Array | null = null;
  private _building: Generator<void, Float32Array> | null = null;
  /** What the battle keeps men out of, trees and houses and the canals too, as it was when the field was worked out */
  obstacles: readonly Obstacle[] = [];
  /** How long the last build took, ms, in how many pieces its ground lay, and whether it had to do with the box of the zones */
  lastBuild = { ms: 0, pieces: 0, box: false };

  constructor(private readonly _scene: Scene, private readonly _layout: () => FieldLayout) {}

  get known(): boolean { return this._in !== null; }

  /** The set, or what a level stands on it, has changed */
  forget(): void { this._in = this._building = null; }

  /** Goes on with the working out for about so many milliseconds; nothing once it is done */
  work(ms: number): void {
    if (this._in) return;
    const t0 = performance.now();
    if (!this._building) this.lastBuild = { ms: 0, pieces: 0, box: false };
    const building = this._building ??= this._build();
    for (;;) {
      const step = building.next(), spent = performance.now() - t0;
      if (!step.done && spent < ms) continue;
      this.lastBuild.ms += spent;
      if (step.done) { this._in = step.value; this._building = null; }
      return;
    }
  }

  private *_build(): Generator<void, Float32Array> {
    const { zones, hazards, obstacles } = this._layout(), { cell, halfX, halfZ } = PLAN;
    this.obstacles = obstacles;
    let on: Uint8Array = new Uint8Array(CELLS);
    const walked = new Float32Array(CELLS).fill(NaN);
    // (listed at once: the battle goes on making and dropping meshes while this is worked out)
    const ground = this._scene.meshes.filter((m) => m.isPickable && m.isVisible && m.isEnabled() && isStatic(m) && !GUIDES.test(m.name));
    let at = new Float32Array(0), read = 0;
    for (const m of ground) {
      const p = m.getVerticesData(VertexBuffer.PositionKind), index = m.getIndices();
      if (!p || !index) continue;
      const w = m.computeWorldMatrix(true).m;
      if (at.length < p.length) at = new Float32Array(p.length);
      for (let q = 0; q < p.length; q += 3) {
        const x = p[q], y = p[q + 1], z = p[q + 2];
        at[q] = x * w[0] + y * w[4] + z * w[8] + w[12]; at[q + 1] = x * w[1] + y * w[5] + z * w[9] + w[13]; at[q + 2] = x * w[2] + y * w[6] + z * w[10] + w[14];
      }
      for (let q = 0; q < index.length; q += 3) {
        if (++read % 20000 === 0) yield;
        const a = index[q] * 3, b = index[q + 1] * 3, c = index[q + 2] * 3;
        const ax = at[a], az = at[a + 2], bx = at[b], bz = at[b + 2], cx = at[c], cz = at[c + 2], det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(det) < 1e-9) continue;
        const [i0, i1] = cellsBetween(Math.min(ax, bx, cx), Math.max(ax, bx, cx), halfX, NX);
        if (i0 > i1) continue;
        const [j0, j1] = cellsBetween(Math.min(az, bz, cz), Math.max(az, bz, cz), halfZ, NZ);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const o = j * NX + i;
          if (on[o]) continue;
          const x = (i + 0.5) * cell - halfX, z = (j + 0.5) * cell - halfZ;
          const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
          if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
          if (walked[o] !== walked[o]) walked[o] = groundHeightAt(x, z);
          if (Math.abs(u * at[a + 1] + v * at[b + 1] + (1 - u - v) * at[c + 1] - walked[o]) < UNDERFOOT) on[o] = 1;
        }
      }
      yield;
    }
    on = spread(spread(on, 0, STRIP / 2), 1, STRIP / 2);
    yield;
    on = spread(spread(on, 1, GAP / 2), 0, GAP / 2);
    yield;
    const sea = (o: number): void => { on[o] = 0; };
    const rim = (): void => { for (let i = 0; i < NX; i++) { sea(i); sea(CELLS - 1 - i); } for (let j = 0; j < NZ; j++) { sea(j * NX); sea(j * NX + NX - 1); } };
    rim();
    // the pieces it lies in, without the islets
    const seen = new Uint16Array(CELLS), stack = new Int32Array(CELLS);
    const flood = (from: number, what: number, mark: number): number => {
      let top = 0, size = 0;
      const go = (o: number): void => { if (o >= 0 && o < CELLS && on[o] === what && seen[o] === 0) { seen[o] = mark; stack[top++] = o; } };
      go(from);
      while (top > 0) { const o = stack[--top]; size++; go(o - 1); go(o + 1); go(o - NX); go(o + NX); }
      return size;
    };
    const sizes = [0];
    for (let o = 0; o < CELLS; o++) if (on[o] && !seen[o]) sizes.push(flood(o, 1, sizes.length));
    const least = Math.max(...sizes) * ISLET;
    for (let o = 0; o < CELLS; o++) if (on[o] && sizes[seen[o]] < least) on[o] = 0;
    this.lastBuild.pieces = sizes.filter((size) => size > 0 && size >= least).length;
    yield;
    if (this.lastBuild.pieces > 1) { on = spread(spread(on, 1, WADED / 2), 0, WADED / 2); yield; }
    // where the battle drowns or drops a man it stops him itself, at the brink and on the bridge over it: no edge there
    for (const h of hazards) {
      const hx = h.shape === "box" ? h.halfX : h.radius, hz = h.shape === "box" ? h.halfZ : h.radius, { x, z } = h.center;
      fill(on, x - hx, x + hx, z - hz, z + hz, h.shape === "box" ? undefined : { x, z, r: h.radius });
    }
    // what the ground lies round (a pond, a house, a level's own hill, the snow farm's bridge) is part of the field: only the open sea is outside it
    rim();
    seen.fill(0);
    flood(0, 0, 1);
    for (let o = 0; o < CELLS; o++) on[o] = seen[o] ? 0 : 1;
    yield;
    let known = 0;
    for (const { center, size } of zones) for (let k = 0; k < 25; k++) if (on[cellOf(center.x + size.x * ((k % 5) - 2) * 0.2, center.z + size.z * (Math.floor(k / 5) - 2) * 0.2)]) known++;
    if (known < zones.length * 25 * KNOWN) {
      this.lastBuild.box = true;
      on = new Uint8Array(CELLS);
      const x0 = Math.min(...zones.map((q) => q.center.x - q.size.x / 2)), x1 = Math.max(...zones.map((q) => q.center.x + q.size.x / 2));
      const z0 = Math.min(...zones.map((q) => q.center.z - q.size.z / 2)), z1 = Math.max(...zones.map((q) => q.center.z + q.size.z / 2));
      fill(on, x0 - ROUND_ZONES, x1 + ROUND_ZONES, z0 - ROUND_ZONES, z1 + ROUND_ZONES);
      rim();
    }
    const inside = far(on, 0);
    yield;
    const outside = far(on, 1), out = new Float32Array(CELLS);
    // (half a cell less: the edge runs between the middles of two cells)
    for (let o = 0; o < CELLS; o++) out[o] = (on[o] ? inside[o] - 1.5 : 1.5 - outside[o]) / THIRDS;
    return out;
  }

  /** How far in from the edge a place lies, m, less than 0 past it; Infinity while it is not worked out */
  at(x: number, z: number): number {
    const far = this._in;
    if (!far) return Infinity;
    const p = (x + PLAN.halfX) / PLAN.cell - 0.5, q = (z + PLAN.halfZ) / PLAN.cell - 0.5, u = clamp(p, NX - 1.001), v = clamp(q, NZ - 1.001);
    const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, o = j * NX + i;
    // (off the plan it is as much farther out as that is off it)
    return (far[o] * (1 - s) + far[o + 1] * s) * (1 - t) + (far[o + NX] * (1 - s) + far[o + NX + 1] * s) * t - Math.hypot(p - u, q - v) * PLAN.cell;
  }

  /**
   * What the edge leaves of the step (x, z), up to 1 long, of a man at `at`, so many metres wide: over the last `brake` m he slows to his line, then goes on along it.
   * Going straight out he stops with all of himself on the ground, going along it with his middle on it, and beside a tree a little past it (SQUEEZED). Out past his
   * line, where a blow may throw him, he goes no further, and back as he likes.
   */
  keep(at: { readonly x: number; readonly z: number }, x: number, z: number, wide: number, brake: number): [number, number] {
    const far = this.at(at.x, at.z), whole = Math.max(STAND, wide);
    if (far >= whole + brake) return [x, z];
    // which way is out
    let ox = this.at(at.x - 0.75, at.z) - this.at(at.x + 0.75, at.z), oz = this.at(at.x, at.z - 0.75) - this.at(at.x, at.z + 0.75);
    const l = Math.hypot(ox, oz), step = Math.hypot(x, z);
    if (l < 0.1 || step === 0) return [x, z];
    ox /= l; oz /= l;
    const beside = this.obstacles.filter((o) => {
      const dx = Math.abs(at.x - o.center.x), dz = Math.abs(at.z - o.center.z);
      return (o.type === "box" ? Math.max(dx - o.halfX, dz - o.halfZ) : Math.hypot(dx, dz) - o.radius) < wide + PRESSED;
    });
    const out = x * ox + z * oz, along = Math.abs(x * oz - z * ox);
    const line = STAND + (beside.length ? -SQUEEZED * wide : (whole - STAND) * Math.max(0, out / step)), left = far - line;
    // (a little past his line, as he is after rounding a point, he is brought back to it as he goes)
    const over = out - (left >= 0 ? left / brake : Math.max(left / brake, -0.5 * along));
    if (over > 0) {
      x -= over * ox; z -= over * oz;
      // going nearly straight at it he stands still in the end, and does not mark time
      if (Math.hypot(x, z) < 0.12 * step) return [0, 0];
    }
    if (beside.length) {
      // nor does he go where what he walks along would push him out past it
      const to = new Vector3(at.x + x * 0.3, 0, at.z + z * 0.3);
      resolveObstacleCollisions(to, wide, beside);
      const then = this.at(to.x, to.z);
      if (then < line && then < far - 0.01) return [0, 0];
    }
    return [x, z];
  }
}
