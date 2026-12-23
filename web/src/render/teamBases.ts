// Team bases (render/polish.ts "bases"): from a pulled-back view a man is a few pixels and the two armies are hard to tell apart at a glance,
// so each living man stands on a painted ring of his side's colour, as a miniature stands on its base. Drawn only, from the render loop: one
// flat mesh a team, a thin instance a man, laid on the drawn ground under him. It fades out as the camera comes in, where the men's own
// enamel reads and a disc would only clutter the grass. Nothing of the units is touched (a changed material would un-join a drawn batch).
// On ground that rolls (map/terrain.ts `rolls`) a disc lies with the slope: level, its upper half was in the ground.

import type { Scene } from "@babylonjs/core/scene";
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { TEAM_COLORS } from "../data/factionColors";
import { groundHeightAt, groundRolls, markStatic } from "../map/terrain";
import { withOwnRandom, seededRandom } from "../physics/random";
import type { RuntimeUnit } from "../units/runtimeUnit";
import type { Seat } from "../campaign/stagePresentation";

/** Unseen nearer than .near m, at full strength (.alpha) from .far m; a disc is the man's body radius times .wide plus .rim m, .lift m over the ground */
export const TEAM_BASES = { near: 26, far: 62, alpha: 0.72, wide: 1.25, rim: 0.22, lift: 0.05 };

export class TeamBases {
  private readonly _discs: Mesh[] = [];
  private readonly _mats: StandardMaterial[] = [];
  private _buffers: Float32Array[] = [new Float32Array(16 * 64), new Float32Array(16 * 64)];
  private readonly _bound: (Float32Array | null)[] = [null, null];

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

  /** Once a drawn frame, before the scene is drawn. A man a level seats up on the scenery (campaign/stagePresentation.ts `seatOf`) has his disc there with him. */
  sync(units: readonly RuntimeUnit[], seatOf: (unit: RuntimeUnit) => Seat | null): void {
    const B = TEAM_BASES;
    const k = Math.min(1, Math.max(0, (this._camera.radius - B.near) / (B.far - B.near)));
    const alpha = B.alpha * k * k * (3 - 2 * k);
    if (alpha < 0.02) {
      for (const d of this._discs) if (d.isEnabled()) d.setEnabled(false);
      return;
    }
    const counts = [0, 0], rolls = groundRolls();
    for (const unit of units) {
      if (unit.isDead || unit.hasLeft || unit.isBolting || unit.linkedParent || !(unit.team === 0 || unit.team === 1)) continue;
      const t = unit.team, n = counts[t]++;
      if ((n + 1) * 16 > this._buffers[t].length) {
        const grown = new Float32Array(this._buffers[t].length * 2);
        grown.set(this._buffers[t]);
        this._buffers[t] = grown;
      }
      const m = this._buffers[t], o = n * 16, p = unit.position, r = unit.collisionBodyRadius * B.wide + B.rim, seat = seatOf(unit), slope = rolls && !seat;
      m[o] = r; m[o + 1] = slope ? (groundHeightAt(p.x + r, p.z) - groundHeightAt(p.x - r, p.z)) / 2 : 0; m[o + 2] = 0; m[o + 3] = 0;
      m[o + 4] = 0; m[o + 5] = 1; m[o + 6] = 0; m[o + 7] = 0;
      m[o + 8] = 0; m[o + 9] = slope ? (groundHeightAt(p.x, p.z + r) - groundHeightAt(p.x, p.z - r)) / 2 : 0; m[o + 10] = r; m[o + 11] = 0;
      m[o + 12] = p.x + (seat?.dx ?? 0); m[o + 13] = groundHeightAt(p.x, p.z) + (seat?.up ?? 0) + B.lift; m[o + 14] = p.z; m[o + 15] = 1;
    }
    for (const t of [0, 1]) {
      const d = this._discs[t];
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
