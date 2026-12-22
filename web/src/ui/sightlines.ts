// What stands on the set, coarsely: which half-metre cells of the air the scenery fills, and how densely. The cameras that choose their own place
// (ui/battleView.ts) ask it what can be seen from where: the battle's camera went to one fixed place round the fight, and on a third of the maps
// that was behind a house, inside a wall or under a hill. Worked out from the map's own meshes, a little each frame while the armies are placed
// (work(), 20 to 180 ms in all) and the rest at once if it is asked first; read by the page's cameras alone, never by the battle.
import type { Scene } from "@babylonjs/core/scene";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { groundHeightAt, groundRolls, isScenery } from "../map/terrain";

/** The part of the air it covers, in metres: .halfX by .halfZ either side of the centre, .low to .high, in cells .cell on a side */
const AIR = { cell: 0.5, halfX: 70, halfZ: 62, low: -4, high: 23 };
const NX = Math.round((AIR.halfX * 2) / AIR.cell), NZ = Math.round((AIR.halfZ * 2) / AIR.cell), NY = Math.round((AIR.high - AIR.low) / AIR.cell);
/** How far off the middle an eye may stand and still be over the set */
export const EYE_ROOM = { x: AIR.halfX - 4, z: AIR.halfZ - 4 };
/** What one face across a whole cell stops of the sight through it (a wall has two) */
const FACE = 0.7;
const clamp = (i: number, n: number): number => (i < 0 ? 0 : i >= n ? n - 1 : i);

export class Sightlines {
  private _cells: Uint8Array | null = null;
  /** The ground's height over each column of cells, m; null where it is level */
  private _ground: Float32Array | null = null;
  private _building: Generator<void, Uint8Array> | null = null;
  /** How long the last build took, ms, and how many triangles it read */
  lastBuild = { ms: 0, triangles: 0 };

  constructor(private readonly _scene: Scene) {}

  /** Another map stands: what was known of the last is dropped */
  forget(): void { this._cells = this._building = null; }

  /** Goes on with the working out for about so many milliseconds; false once it is done */
  work(ms: number): boolean {
    if (this._cells) return false;
    const t0 = performance.now();
    if (!this._building) this.lastBuild = { ms: 0, triangles: 0 };
    const building = this._building ??= this._build();
    for (;;) {
      const step = building.next(), spent = performance.now() - t0;
      if (!step.done && spent < ms) continue;
      this.lastBuild.ms += spent;
      if (!step.done) return true;
      this._cells = step.value;
      this._building = null;
      return false;
    }
  }

  private _ready(): Uint8Array {
    if (!this._cells) this.work(Infinity);
    return this._cells!;
  }

  private *_build(): Generator<void, Uint8Array> {
    const area = new Float32Array(NX * NY * NZ), { cell, halfX, halfZ, low, high } = AIR;
    /** The ground's height over each cell, so a triangle need not ask the map's own formula */
    const ground = new Float32Array(NX * NZ);
    for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) ground[k * NX + i] = groundHeightAt((i + 0.5) * cell - halfX, (k + 0.5) * cell - halfZ);
    const under = (x: number, z: number): number => ground[clamp(Math.floor((z + halfZ) / cell), NZ) * NX + clamp(Math.floor((x + halfX) / cell), NX)];
    yield;
    const uneven = ground.some((h) => h !== ground[0]), rolls = groundRolls();
    let read = 0, laid = 0;
    const lay = (x: number, y: number, z: number, a: number): void => {
      laid++;
      const i = Math.floor((x + halfX) / cell), j = Math.floor((y - low) / cell), k = Math.floor((z + halfZ) / cell);
      if (i >= 0 && j >= 0 && k >= 0 && i < NX && j < NY && k < NZ) area[(k * NX + i) * NY + j] += a;
    };
    const triangle = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number): void => {
      const top = Math.max(ay, by, cy), foot = Math.min(ay, by, cy);
      if (top < low || foot > high) return;
      if (Math.max(ax, bx, cx) < -halfX || Math.min(ax, bx, cx) > halfX || Math.max(az, bz, cz) < -halfZ || Math.min(az, bz, cz) > halfZ) return;
      // the ground itself, what lies flat on it and what is under it stand in no one's way
      if (top - foot < 0.3 && top <= under((ax + bx + cx) / 3, (az + bz + cz) / 3) + 0.35) return;
      if (ay < under(ax, az) - 0.2 && by < under(bx, bz) - 0.2 && cy < under(cx, cz) - 0.2) return;
      // nor does the side of a hill: taken for a wall, it kept the lens up off four tenths of the field on Hill. It is known by following the ground, as a
      // ledge's face does not (that is in the way, and without it one could see through half of them); where the ground rolls there are no ledges, only the
      // sides of the boards it is made of
      if (uneven && ay < under(ax, az) + 1 && by < under(bx, bz) + 1 && cy < under(cx, cz) + 1) {
        const a = ay - groundHeightAt(ax, az), b = by - groundHeightAt(bx, bz), c = cy - groundHeightAt(cx, cz), mid = (ay + by + cy) / 3 - groundHeightAt((ax + bx + cx) / 3, (az + bz + cz) / 3);
        const most = Math.max(a, b, c, mid);
        if (most < 0.35 && (rolls || most - Math.min(a, b, c, mid) < 0.3)) return;
      }
      read++;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      const a = 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      const n = Math.min(400, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(vx - ux, vy - uy, vz - uz)) / (cell * 0.8)));
      if (n <= 1) { lay((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3, a); return; }
      // a big face is laid in n x n pieces, each where its middle is
      const each = a / (n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < 2 * (n - i) - 1; j++) {
        const s = (i + (j % 2 ? 2 : 1) / 3) / n, t = ((j >> 1) + (j % 2 ? 2 : 1) / 3) / n;
        lay(ax + ux * s + vx * t, ay + uy * s + vy * t, az + uz * s + vz * t, each);
      }
    };
    let at = new Float32Array(0);
    for (const m of this._scene.meshes) {
      if (!isScenery(m)) continue;
      const p = m.getVerticesData(VertexBuffer.PositionKind), idx = m.getIndices();
      if (!p || !idx) continue;
      const mesh = m as Mesh;
      const places = mesh.thinInstanceCount ? mesh.thinInstanceGetWorldMatrices().map((w) => w.multiply(mesh.computeWorldMatrix(true))) : [mesh.computeWorldMatrix(true)];
      if (at.length < p.length) at = new Float32Array(p.length);
      for (const place of places) {
        const w = place.m;
        for (let q = 0; q < p.length; q += 3) {
          const x = p[q], y = p[q + 1], z = p[q + 2];
          at[q] = x * w[0] + y * w[4] + z * w[8] + w[12]; at[q + 1] = x * w[1] + y * w[5] + z * w[9] + w[13]; at[q + 2] = x * w[2] + y * w[6] + z * w[10] + w[14];
        }
        for (let q = 0; q < idx.length; q += 3) {
          const a = idx[q] * 3, b = idx[q + 1] * 3, c = idx[q + 2] * 3;
          triangle(at[a], at[a + 1], at[a + 2], at[b], at[b + 1], at[b + 2], at[c], at[c + 1], at[c + 2]);
          if (laid > 6000) { laid = 0; yield; }
        }
        yield;
      }
    }
    const cells = new Uint8Array(area.length), full = (cell * cell) / FACE;
    for (let k = 0; k < NZ; k++) {
      for (let i = 0; i < NX; i++) {
        // under the ground there is no seeing anything
        const o = (k * NX + i) * NY, n = Math.min(NY, Math.floor((ground[k * NX + i] - 0.1 - low) / cell));
        for (let j = 0; j < NY; j++) { const a = area[o + j]; if (j < n) cells[o + j] = 255; else if (a > 0) cells[o + j] = Math.min(255, Math.round((a / full) * 255)); }
      }
      if (k % 32 === 31) yield;
    }
    this.lastBuild.triangles = read;
    this._ground = uneven ? ground : null;
    return cells;
  }

  /** How much of the sight from one place gets to another, 1 with nothing between to 0 shut out; the last `short` metres are not asked about */
  clear(ax: number, ay: number, az: number, bx: number, by: number, bz: number, short = 0): number {
    const cells = this._ready(), ground = this._ground, { cell } = AIR;
    let dx = bx - ax, dy = by - ay, dz = bz - az;
    const long = Math.hypot(dx, dy, dz);
    if (long < 0.01) return 1;
    dx /= long; dy /= long; dz /= long;
    const x = (ax + AIR.halfX) / cell, y = (ay - AIR.low) / cell, z = (az + AIR.halfZ) / cell, end = (long - short) / cell;
    let i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const si = dx > 0 ? 1 : -1, sj = dy > 0 ? 1 : -1, sk = dz > 0 ? 1 : -1;
    const ex = dx ? Math.abs(1 / dx) : Infinity, ey = dy ? Math.abs(1 / dy) : Infinity, ez = dz ? Math.abs(1 / dz) : Infinity;
    let tx = dx ? (dx > 0 ? i + 1 - x : x - i) * ex : Infinity, ty = dy ? (dy > 0 ? j + 1 - y : y - j) * ey : Infinity, tz = dz ? (dz > 0 ? k + 1 - z : z - k) * ez : Infinity;
    let through = 1, at = 0;
    for (;;) {
      if (tx <= ty && tx <= tz) { if (tx >= end) return through; i += si; at = tx; tx += ex; }
      else if (ty <= tz) { if (ty >= end) return through; j += sj; at = ty; ty += ey; }
      else { if (tz >= end) return through; k += sk; at = tz; tz += ez; }
      if (i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ) continue;
      // over the crest of a hill by its own height: the last half metre of it fills no cell
      if (ground && (y + dy * at) * cell + AIR.low < ground[k * NX + i] - 0.05) return 0;
      const o = cells[(k * NX + i) * NY + j];
      if (o === 0) continue;
      through *= 1 - o / 255;
      if (through < 0.02) return 0;
    }
  }

  /** How solid it is at a place and right round it, 0 to 1 */
  dense(x: number, y: number, z: number): number {
    const cells = this._ready(), { cell } = AIR;
    const i = Math.floor((x + AIR.halfX) / cell), j = Math.floor((y - AIR.low) / cell), k = Math.floor((z + AIR.halfZ) / cell);
    let most = 0;
    for (let c = k - 1; c <= k + 1; c++) for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      if (a >= 0 && b >= 0 && c >= 0 && a < NX && b < NY && c < NZ) most = Math.max(most, cells[(c * NX + a) * NY + b]);
    }
    return most / 255;
  }
}
