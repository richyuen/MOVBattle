// Team bases (render/polish.ts "bases"): from a pulled-back view a man is a few pixels and the two armies are hard to tell apart at a glance,
// so each living man stands on a painted ring of his side's colour, as a miniature stands on its base. Drawn only, from the render loop: one
// flat mesh a team, a thin instance a man, laid on the drawn ground under him. It fades out as the camera comes in, where the men's own
// enamel reads and a disc would only clutter the grass. Nothing of the units is touched (a changed material would un-join a drawn batch).
// A disc lies with the slope: level, its upper half was in the ground. Where the ground folds under one, as it does under a great beast, no
// flat disc will do, and it is a sheet of points each on the ground under it (onGround.ts); beside a ledge it stays level.

import type { Scene } from "@babylonjs/core/scene";
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { TEAM_COLORS } from "../data/factionColors";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { groundHeightAt, groundInForce, markStatic, type HeightField } from "../map/terrain";
import { lieAt, sheetTriangles } from "./onGround";
import { withOwnRandom, seededRandom } from "../physics/random";
import type { RuntimeUnit } from "../units/runtimeUnit";
import type { Seat } from "../campaign/stagePresentation";

/** Unseen nearer than .near m, at full strength (.alpha) from .far m; a disc is the man's body radius times .wide plus .rim m, .lift m over the ground */
export const TEAM_BASES = { near: 26, far: 62, alpha: 0.72, wide: 1.25, rim: 0.22, lift: 0.05 };
/** A disc that follows the ground: its rings of .around points at these shares of its radius, .lift m over the ground; made so where a flat one would stand .off m off it somewhere */
const FOLDED = { around: 28, rings: [0.36, 0.72, 0.96], lift: 0.07, off: 0.06 };
const FOLDED_POINTS = 1 + FOLDED.around * FOLDED.rings.length;
/** How a disc lies where its man stands: flat, its middle `y` high and rising `sx` and `sz` over its radius, or (`at`) folded over the ground */
interface Lie { x: number; z: number; r: number; on: HeightField | null; y: number; sx: number; sz: number; at: Float32Array | null }

export class TeamBases {
  private readonly _discs: Mesh[] = [];
  private readonly _mats: StandardMaterial[] = [];
  private _buffers: Float32Array[] = [new Float32Array(16 * 64), new Float32Array(16 * 64)];
  private readonly _bound: (Float32Array | null)[] = [null, null];
  private readonly _folded: (Mesh | null)[] = [null, null];
  private readonly _foldedAt: Float32Array[] = [new Float32Array(0), new Float32Array(0)];
  private readonly _lies = new WeakMap<RuntimeUnit, Lie>();

  constructor(private readonly _scene: Scene, private readonly _camera: ArcRotateCamera) {
    withOwnRandom(() => this._build(), seededRandom(0xba5e5));
  }

  private _build(): void {
    // a thin wash of colour inside a firm painted ring: men in a press overlap theirs, and discs solid enough to see alone ran together into a glow
    const tex = new DynamicTexture("teamBase", 128, this._scene, true);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,0.12)");
    g.addColorStop(0.66, "rgba(255,255,255,0.2)");
    g.addColorStop(0.72, "rgba(255,255,255,1)");
    g.addColorStop(0.9, "rgba(255,255,255,1)");
    g.addColorStop(0.96, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    tex.update();
    tex.hasAlpha = true;
    const glow = this._scene.getGlowLayerByName("glow");
    for (const team of [0, 1]) {
      const mat = new StandardMaterial(`teamBase${team}`, this._scene);
      const c = TEAM_COLORS[team] ?? new Color3(0.5, 0.5, 0.5);
      mat.disableLighting = true;
      mat.emissiveColor = c;
      mat.diffuseColor = Color3.Black();
      mat.specularColor = Color3.Black();
      mat.opacityTexture = tex;
      mat.disableDepthWrite = true;
      mat.zOffset = -2;
      const disc = MeshBuilder.CreateDisc(`teamBases${team}`, { radius: 1, tessellation: 28 }, this._scene);
      disc.rotation.x = Math.PI / 2;
      disc.bakeCurrentTransformIntoVertices();
      disc.material = mat;
      disc.isPickable = false;
      disc.receiveShadows = false;
      disc.alwaysSelectAsActiveMesh = true;
      disc.thinInstanceSetBuffer("matrix", this._buffers[team], 16, false);
      this._bound[team] = this._buffers[team];
      disc.thinInstanceCount = 0;
      disc.setEnabled(false);
      glow?.addExcludedMesh(disc);
      this._discs.push(disc);
      this._mats.push(mat);
    }
    markStatic(this._discs);
  }

  /** The sheet for a side's folded discs, with room for `n` of them */
  private _sheetFor(team: number, n: number): Mesh {
    const had = this._folded[team], room = this._foldedAt[team].length / 3 / FOLDED_POINTS;
    if (had && n <= room) return had;
    had?.dispose(false, false);
    const sheets = Math.max(8, n, room * 2), points = sheets * FOLDED_POINTS, uvs: number[] = [];
    for (let s = 0; s < sheets; s++) {
      uvs.push(0.5, 0.5);
      for (const out of FOLDED.rings) for (let i = 0; i < FOLDED.around; i++) { const a = (i / FOLDED.around) * Math.PI * 2; uvs.push(0.5 + (Math.cos(a) * out) / 2, 0.5 + (Math.sin(a) * out) / 2); }
    }
    const data = new VertexData(), at = (this._foldedAt[team] = new Float32Array(points * 3));
    data.positions = at;
    data.indices = sheetTriangles(FOLDED.around, FOLDED.rings.length, sheets);
    data.normals = new Float32Array(points * 3).map((_, i) => (i % 3 === 1 ? 1 : 0));
    data.uvs = uvs;
    const mesh = new Mesh(`teamBasesFolded${team}`, this._scene);
    data.applyToMesh(mesh, true);
    mesh.material = this._mats[team];
    mesh.isPickable = false;
    mesh.receiveShadows = false;
    mesh.alwaysSelectAsActiveMesh = true;
    // (one instance, so that the flat discs' program draws it)
    mesh.thinInstanceSetBuffer("matrix", new Float32Array(Matrix.Identity().m), 16, true);
    this._scene.getGlowLayerByName("glow")?.addExcludedMesh(mesh);
    markStatic([mesh]);
    this._folded[team] = mesh;
    return mesh;
  }

  /** How the disc of radius `r` of a man at (x, z) lies, worked out as he moves */
  private _lieOf(unit: RuntimeUnit, x: number, z: number, r: number): Lie {
    const on = groundInForce(), had = this._lies.get(unit);
    if (had && had.on === on && had.r === r && Math.abs(had.x - x) + Math.abs(had.z - z) < 0.02) return had;
    const lie: Lie = { x, z, r, on, y: 0, sx: 0, sz: 0, at: null };
    this._lies.set(unit, lie);
    if (!on) return lie;
    // The slope that suits eight points of its rim best, and how far off it the ground is there
    const mid = (lie.y = groundHeightAt(x, z)), rim: number[] = [];
    for (let i = 0; i < 8; i++) {
      const c = Math.cos((i * Math.PI) / 4), s = Math.sin((i * Math.PI) / 4), h = lieAt(mid, x, z, x + c * r, z + s * r) - mid;
      rim.push(h); lie.sx += (h * c) / 4; lie.sz += (h * s) / 4;
    }
    const off = rim.map((h, i) => h - lie.sx * Math.cos((i * Math.PI) / 4) - lie.sz * Math.sin((i * Math.PI) / 4)), most = Math.max(0, ...off);
    lie.y += most;
    if (most <= FOLDED.off && Math.min(...off) >= -FOLDED.off * 1.5) return lie;
    const at = (lie.at = new Float32Array(FOLDED_POINTS * 3));
    at[0] = x; at[1] = mid + FOLDED.lift; at[2] = z;
    let o = 3;
    for (const out of FOLDED.rings) for (let i = 0; i < FOLDED.around; i++, o += 3) {
      const a = (i / FOLDED.around) * Math.PI * 2, px = x + Math.cos(a) * r * out, pz = z + Math.sin(a) * r * out;
      at[o] = px; at[o + 1] = lieAt(mid, x, z, px, pz) + FOLDED.lift; at[o + 2] = pz;
    }
    return lie;
  }

  /** Once a drawn frame, before the scene is drawn. A man a level seats up on the scenery (campaign/stagePresentation.ts `seatOf`) has his disc there with him. */
  sync(units: readonly RuntimeUnit[], seatOf: (unit: RuntimeUnit) => Seat | null): void {
    const B = TEAM_BASES;
    const k = Math.min(1, Math.max(0, (this._camera.radius - B.near) / (B.far - B.near)));
    const alpha = B.alpha * k * k * (3 - 2 * k);
    if (alpha < 0.02) {
      for (const d of [...this._discs, ...this._folded]) if (d?.isEnabled()) d.setEnabled(false);
      return;
    }
    const counts = [0, 0], folded: Float32Array[][] = [[], []];
    for (const unit of units) {
      if (unit.isDead || unit.hasLeft || unit.isBolting || unit.linkedParent || !(unit.team === 0 || unit.team === 1)) continue;
      const t = unit.team, p = unit.position, r = unit.collisionBodyRadius * B.wide + B.rim, seat = seatOf(unit), lie = this._lieOf(unit, p.x, p.z, r);
      if (!seat && lie.at) { folded[t].push(lie.at); continue; }
      const n = counts[t]++;
      if ((n + 1) * 16 > this._buffers[t].length) {
        const grown = new Float32Array(this._buffers[t].length * 2);
        grown.set(this._buffers[t]);
        this._buffers[t] = grown;
      }
      const m = this._buffers[t], o = n * 16;
      m[o] = r; m[o + 1] = seat ? 0 : lie.sx; m[o + 2] = 0; m[o + 3] = 0;
      m[o + 4] = 0; m[o + 5] = 1; m[o + 6] = 0; m[o + 7] = 0;
      m[o + 8] = 0; m[o + 9] = seat ? 0 : lie.sz; m[o + 10] = r; m[o + 11] = 0;
      m[o + 12] = p.x + (seat?.dx ?? 0); m[o + 13] = (seat ? groundHeightAt(p.x, p.z) + seat.up : lie.y) + B.lift; m[o + 14] = p.z; m[o + 15] = 1;
    }
    for (const t of [0, 1]) {
      const d = this._discs[t], n = folded[t].length;
      if (n === 0) { if (this._folded[t]?.isEnabled()) this._folded[t]!.setEnabled(false); } else {
        const sheet = this._sheetFor(t, n), at = this._foldedAt[t];
        // (the sheets left over are folded to nothing)
        folded[t].forEach((one, i) => at.set(one, i * FOLDED_POINTS * 3));
        at.fill(0, n * FOLDED_POINTS * 3);
        sheet.updateVerticesData(VertexBuffer.PositionKind, at);
        if (!sheet.isEnabled()) sheet.setEnabled(true);
        this._mats[t].alpha = alpha;
      }
      if (counts[t] === 0) { if (d.isEnabled()) d.setEnabled(false); continue; }
      if (!d.isEnabled()) d.setEnabled(true);
      this._mats[t].alpha = alpha;
      // a new buffer only when the array grew; otherwise the same one, refilled
      if (this._bound[t] !== this._buffers[t]) { d.thinInstanceSetBuffer("matrix", this._buffers[t], 16, false); this._bound[t] = this._buffers[t]; }
      else d.thinInstanceBufferUpdated("matrix");
      d.thinInstanceCount = counts[t];
    }
  }
}
