// Ambient life (render/polish.ts "motes" and "shimmer"): the set is not frozen while nothing fights. Dust drifts in the lamp light between
// the eye and the diorama, and the light on the resin water sways. Both only draw, and both move by the game's own clock (setAmbientClock,
// which main.ts sets to the world time each frame and each advanceTime), never the wall clock and never Math.random, so a capture stepped to
// the same moment shows the same picture.

import type { Scene } from "@babylonjs/core/scene";
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import type { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { markStatic } from "../map/terrain";
import { withOwnRandom, seededRandom } from "../physics/random";

let clock = 0;
export function setAmbientClock(seconds: number): void { clock = seconds; }
/** The world time the picture stands at, in seconds */
export function ambientClock(): number { return clock; }

const hash = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- the water's light ---------------------------------------------------------------------------------------------

/** The resin's ripples: a normal map .tile m across of strength .level, swaying .sway of a tile about its place every .period s or so */
export const SHIMMER = { tile: 7, level: 0.28, sway: 0.045, period: 9 };
const ripples = new Set<Texture>();

/** A tiling normal map of low crossing swells, for a water surface; it sways while the "shimmer" polish is on. No Math.random. */
export function rippleTexture(scene: Scene, name: string, size = 256): DynamicTexture {
  const tex = new DynamicTexture(name, size, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  const img = ctx.createImageData(size, size);
  // whole-number wave counts, so the map tiles
  const waves: [number, number, number, number][] = [[2, 1, 1, 0.3], [-1, 3, 0.7, 1.9], [3, -2, 0.5, 4.1], [5, 2, 0.28, 2.6], [-4, 5, 0.2, 0.8]];
  const height = (u: number, v: number) => waves.reduce((sum, [a, b, amp, ph]) => sum + amp * Math.sin((u * a + v * b) * Math.PI * 2 + ph), 0);
  const e = 1 / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const dx = (height(u + e, v) - height(u - e, v)) * 0.09 * size * e, dy = (height(u, v + e) - height(u, v - e)) * 0.09 * size * e;
    const l = Math.hypot(dx, dy, 1), o = (y * size + x) * 4;
    img.data[o] = 255 * (0.5 - (dx / l) * 0.5);
    img.data[o + 1] = 255 * (0.5 - (dy / l) * 0.5);
    img.data[o + 2] = 255 * (0.5 + (1 / l) * 0.5);
    img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  tex.update();
  ripples.add(tex);
  tex.onDisposeObservable.add(() => ripples.delete(tex));
  return tex;
}

// ---- dust in the lamp light -----------------------------------------------------------------------------------------

/** .count motes in a box round what the camera looks at, .span of the camera's distance across and .tall of it high; each .size of that distance wide, drifting at .drift of it a second */
export const MOTES = { count: 40, span: 1.5, tall: 0.5, size: 0.0017, drift: 0.012, alpha: 0.2 };

export class Ambient {
  private _motes: Mesh | null = null;
  private readonly _buffer = new Float32Array(16 * MOTES.count);

  constructor(private readonly _scene: Scene, private readonly _camera: ArcRotateCamera, private readonly _on: { motes: boolean; shimmer: boolean }) {
    if (_on.motes) withOwnRandom(() => this._build(), seededRandom(0xd057));
  }

  private _build(): void {
    const mat = new StandardMaterial("dustMote", this._scene);
    mat.disableLighting = true;
    mat.emissiveColor = new Color3(1, 0.95, 0.82);
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.alpha = MOTES.alpha;
    mat.disableDepthWrite = true;
    mat.fogEnabled = false;
    const mote = MeshBuilder.CreateIcoSphere("dustMotes", { radius: 1, subdivisions: 1 }, this._scene);
    mote.material = mat;
    mote.isPickable = false;
    mote.receiveShadows = false;
    mote.alwaysSelectAsActiveMesh = true;
    mote.thinInstanceSetBuffer("matrix", this._buffer, 16, false);
    this._scene.getGlowLayerByName("glow")?.addExcludedMesh(mote);
    markStatic([mote]);
    this._motes = mote;
  }

  /** Once a drawn frame, before the scene is drawn; `motes` false hides the dust (a capture shot) */
  sync(motes = true): void {
    if (this._on.shimmer) {
      const w = (Math.PI * 2) / SHIMMER.period;
      for (const tex of ripples) {
        tex.uOffset = SHIMMER.sway * Math.sin(clock * w);
        tex.vOffset = SHIMMER.sway * Math.sin(clock * w * 0.73 + 1.3);
      }
    }
    const mote = this._motes;
    if (!mote) return;
    if (mote.isEnabled() !== motes) mote.setEnabled(motes);
    if (!motes) return;
    const M = MOTES, cam = this._camera, r = Math.min(70, Math.max(6, cam.radius));
    const span = r * M.span, tall = r * M.tall, t = cam.target, m = this._buffer;
    const wrap = (v: number, size: number) => v - Math.floor(v / size) * size - size / 2;
    for (let i = 0; i < M.count; i++) {
      // each mote has a place in a lattice the size of the box, which it drifts through; the box follows the camera and the lattice wraps
      const sway = 0.5 * Math.sin(clock * 0.21 + i * 1.7);
      const x = wrap(hash(i, 1) * span + clock * r * M.drift * (0.4 + hash(i, 4)) + sway - t.x, span);
      const y = wrap(hash(i, 2) * tall - clock * r * M.drift * 0.35 * (0.5 + hash(i, 5)) - t.y, tall);
      const z = wrap(hash(i, 3) * span + clock * r * M.drift * 0.6 * (hash(i, 6) - 0.5) - t.z, span);
      const s = r * M.size * (0.6 + 0.9 * hash(i, 7)), o = i * 16;
      m[o] = s; m[o + 1] = 0; m[o + 2] = 0; m[o + 3] = 0;
      m[o + 4] = 0; m[o + 5] = s; m[o + 6] = 0; m[o + 7] = 0;
      m[o + 8] = 0; m[o + 9] = 0; m[o + 10] = s; m[o + 11] = 0;
      m[o + 12] = t.x + x; m[o + 13] = t.y + tall / 2 + y + r * 0.04; m[o + 14] = t.z + z; m[o + 15] = 1;
    }
    mote.thinInstanceBufferUpdated("matrix");
  }
}
