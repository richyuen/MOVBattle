// What lies flat on the ground and is wide enough to meet its folds: the discs under the men (teamBases.ts) and the slab under the man about to be set down (main.ts).
// Flat, each was cut in half by any ground that rose under it. So a sheet is a middle and rings of points round it, every one laid on the ground under it, in the world's
// own place (its mesh stands at the origin and is no man's: the terrain's lift passes it over). Drawn only.

import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { groundHeightAt, markStatic } from "../map/terrain";

/** Ground steeper than this, rise over run from the middle, is a ledge or a wall: there a sheet stays level with its middle */
const STEEP = 0.9;

/** Where a sheet about (cx, cz), whose middle is on ground `mid` high, lies at (x, z) */
export function lieAt(mid: number, cx: number, cz: number, x: number, z: number): number {
  const h = groundHeightAt(x, z);
  return Math.abs(h - mid) > STEEP * Math.hypot(x - cx, z - cz) + 0.05 ? mid : h;
}

/** The triangles of `sheets` sheets of a middle and `rings` rings of `around` points, facing up (the last ring let down makes it a slab with sides) */
export function sheetTriangles(around: number, rings: number, sheets = 1): number[] {
  const out: number[] = [], size = 1 + around * rings;
  for (let s = 0; s < sheets; s++) for (let i = 0; i < around; i++) {
    const at = (ring: number, k: number): number => s * size + 1 + ring * around + (k % around);
    out.push(s * size, at(0, i), at(0, i + 1));
    for (let r = 1; r < rings; r++) out.push(at(r - 1, i), at(r, i), at(r, i + 1), at(r - 1, i), at(r, i + 1), at(r - 1, i + 1));
  }
  return out;
}

/** A six-sided slab lying on the ground, `high` m thick over it, its sides down into it */
export class GroundSlab {
  readonly mesh: Mesh;
  private readonly _at: Float32Array;
  private static readonly SIDE = 4;
  private static readonly RINGS = [1 / 3, 2 / 3, 1, 1];

  constructor(scene: Scene, name: string, private readonly _radius: number, private readonly _high: number) {
    const around = 6 * GroundSlab.SIDE, points = 1 + around * GroundSlab.RINGS.length;
    this._at = new Float32Array(points * 3);
    const data = new VertexData();
    data.positions = this._at;
    data.indices = sheetTriangles(around, GroundSlab.RINGS.length);
    data.normals = new Float32Array(points * 3).map((_, i) => (i % 3 === 1 ? 1 : 0));
    data.uvs = new Float32Array(points * 2);
    this.mesh = new Mesh(name, scene);
    data.applyToMesh(this.mesh, true);
    this.mesh.isPickable = false;
    this.mesh.alwaysSelectAsActiveMesh = true;
    markStatic([this.mesh]);
  }

  lay(x: number, z: number): void {
    const p = this._at, side = GroundSlab.SIDE, mid = groundHeightAt(x, z);
    p[0] = x; p[1] = mid + this._high; p[2] = z;
    let o = 3;
    GroundSlab.RINGS.forEach((out, ring) => {
      const foot = ring === GroundSlab.RINGS.length - 1;
      for (let i = 0; i < 6 * side; i++, o += 3) {
        const a = (Math.floor(i / side) * Math.PI) / 3, b = a + Math.PI / 3, k = (i % side) / side, r = this._radius * out;
        p[o] = x + r * (Math.cos(a) * (1 - k) + Math.cos(b) * k);
        p[o + 2] = z + r * (Math.sin(a) * (1 - k) + Math.sin(b) * k);
        p[o + 1] = lieAt(mid, x, z, p[o], p[o + 2]) + (foot ? -0.1 : this._high);
      }
    });
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, p);
  }
}
