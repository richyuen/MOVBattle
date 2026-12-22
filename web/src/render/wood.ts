// Wood, close to: every part of a set and every piece of a unit is cut from a log of its own. Rings grown a little crooked round a pith that lies
// off to one side, so a turned leg shows long arches down its flank and circles on its end; pores running with the grain; and over it a hand-rubbed
// lacquer, not quite flat, that breaks up the lamp's glint. Bare timber shows all of it, paint lets a little through. Marble and field stone
// get veins and mottle instead. A polished top asks the finish (render/finish.ts "gloss") to mirror what stands on it.
//
// Which way the grain runs is a part's own business, known where the part is made and lost once it is merged with others, so it is written then
// (`woodAt`) as one more thing each vertex carries: where in its log it lies, counted in rings. Drawn only.

import type { Scene } from "@babylonjs/core/scene";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { Material } from "@babylonjs/core/Materials/material";
import type { MaterialDefines } from "@babylonjs/core/Materials/materialDefines";
import type { Color3 } from "@babylonjs/core/Maths/math.color";
import { SurfacePlugin, able, noiseBlock } from "./surfaces";

/** The vertex data that says where in its log a part lies (three numbers, in rings, the grain running along the second) */
export const WOOD_AT = "woodAt";

const dice = (a: number, b: number): number => { const s = Math.sin(a * 12.9898 + b * 78.233 + 0.5) * 43758.5453; return s - Math.floor(s); };

/**
 * Cuts a part out of a log: appends where each of its vertices lies in it to `out`. p: the part's own corners before it is stood in place.
 * share: how wide a ring is for the part's width, held between fine and coarse metres.
 */
export function woodAt(p: ArrayLike<number>, seed: number, share: number, fine: number, coarse: number, out: number[]): void {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let q = 0; q < p.length; q++) { const a = q % 3, v = p[q]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
  const d = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], flat = Math.max(d[0], d[2]);
  // the grain runs the long way; a thing turned on the lathe stands on its own Y; a square board either way
  const even = Math.abs(d[0] - d[2]) < 0.12 * flat, turned = even && d[1] > 0.35 * flat;
  const along = turned || d[1] > flat ? 1 : even ? (dice(seed, 1) > 0.5 ? 0 : 2) : d[0] > d[2] ? 0 : 2;
  const a = along === 0 ? 1 : 0, b = along === 2 ? 1 : 2;
  const wide = Math.max(d[a], d[b], 1e-4), step = 1 / Math.min(coarse, Math.max(fine, wide * share));
  // where the pith lies: beside the middle of a round part, and under a board, so its face is cut across the curve of the rings
  let pa = (lo[a] + hi[a]) / 2, pb = (lo[b] + hi[b]) / 2;
  if (turned) { const t = dice(seed, 2) * Math.PI * 2, r = wide * (0.1 + 0.34 * dice(seed, 3)); pa += Math.cos(t) * r; pb += Math.sin(t) * r; }
  else {
    const side = (dice(seed, 2) - 0.5) * wide * 0.7, under = wide * (0.08 + 0.42 * dice(seed, 3));
    if (d[a] >= d[b]) { pa += side; pb -= d[b] / 2 + under; } else { pb += side; pa -= d[a] / 2 + under; }
  }
  const shift = dice(seed, 4) * 97;
  for (let q = 0; q < p.length; q += 3) out.push((p[q + a] - pa) * step, p[q + along] * step + shift, (p[q + b] - pb) * step);
}

/** How much of the timber shows through a finish of this colour: all of it in a brown stain, a little in paint */
export function bare(c: Color3): number {
  const max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b);
  if (max <= 0 || (max - min) / max < 0.5 || c.r < max) return 0.16;
  const hue = (60 * (c.g - c.b)) / (max - min);
  return hue > 11 && hue < 40 ? (max > 0.9 && (max - min) / max < 0.65 ? 0.4 : 1) : 0.16;
}

export interface Timber {
  /** how strongly rings and pores show, 0 to 1 */
  rings: number;
  /** how well its upward faces mirror what stands on them, 0 to 1 */
  gloss?: number;
  /** veined and mottled stone in place of wood */
  stone?: boolean;
  /** the most the lamp may glint on a flat face: a whole board at the lamp's own angle turned white. A curved part keeps its sparkle. */
  glare?: number;
}

class WoodPlugin extends SurfacePlugin {
  constructor(material: Material, scene: Scene, private readonly _look: Timber) { super(material, "wood", "WOOD", { woodNoise: noiseBlock(scene) }, ["WOOD_CUT", "WOOD_STONE", "WOOD_GLOSS"]); }
  override getClassName(): string { return "WoodPlugin"; }
  override prepareDefines(defines: MaterialDefines, _scene?: Scene, mesh?: AbstractMesh): void {
    super.prepareDefines(defines);
    const d = defines as unknown as Record<string, boolean>;
    d.WOOD_CUT = !!mesh?.isVerticesDataPresent(WOOD_AT);
    d.WOOD_STONE = !!this._look.stone;
    d.WOOD_GLOSS = (this._look.gloss ?? 0) > 0;
  }
  override getAttributes(attributes: string[], _scene: Scene, mesh: AbstractMesh): void { if (mesh.isVerticesDataPresent(WOOD_AT)) attributes.push(WOOD_AT); }
  override getUniforms() { return { ubo: [{ name: "woodLook", size: 4, type: "vec4" }], vertex: "", fragment: "uniform vec4 woodLook;" }; }
  override bindForSubMesh(uniforms: UniformBuffer, scene: Scene, engine: AbstractEngine, part: SubMesh): void {
    super.bindForSubMesh(uniforms, scene, engine, part);
    uniforms.updateFloat4("woodLook", this._look.rings, this._look.gloss ?? 0, this._look.glare ?? 0.3, 0);
  }
  override getCustomCode(shader: string): Record<string, string> | null {
    if (shader === "vertex") return {
      CUSTOM_VERTEX_DEFINITIONS: `varying vec3 vWood;
        #ifdef WOOD_CUT
        attribute vec3 ${WOOD_AT};
        #endif`,
      CUSTOM_VERTEX_MAIN_END: `
        #ifdef WOOD_CUT
        vWood = ${WOOD_AT};
        #else
        vWood = position * 20.0 + vec3(2.3, 0.0, 1.1);
        #endif`,
    };
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "varying vec3 vWood; uniform highp sampler3D woodNoise;",
      CUSTOM_FRAGMENT_UPDATE_ALPHA: `
        #ifdef WOOD_STONE
        {
          vec3 at = vPositionW * 0.052;
          vec4 a = texture(woodNoise, at), b = texture(woodNoise, at * 2.7 + (a.xyz - 0.5) * 0.7), c = texture(woodNoise, at * 8.3 + (b.xyz - 0.5) * 0.5), grit = texture(woodNoise, at * 31.0);
          float vein = (1.0 - smoothstep(0.0, 0.045, abs(b.a - 0.5 + (c.a - 0.5) * 0.4))) * smoothstep(0.36, 0.62, a.a);
          float fine = (1.0 - smoothstep(0.0, 0.03, abs(c.a - 0.52 + (grit.a - 0.5) * 0.3))) * smoothstep(0.62, 0.4, a.a);
          surfaceAlbedo *= 0.95 + 0.22 * (a.a - 0.5) + 0.12 * (c.a - 0.5) + 0.12 * (grit.a - 0.5);
          surfaceAlbedo *= mix(vec3(1.0), vec3(0.64, 0.6, 0.57), clamp(vein * 0.75 + fine * 0.3, 0.0, 1.0));
          normalW = normalize(normalW + (b.xyz - 0.5) * 0.02 + (grit.xyz - 0.5) * 0.03);
        }
        #else
        {
          vec4 bend = texture(woodNoise, vWood * vec3(0.031, 0.007, 0.031) + 0.37), lean = texture(woodNoise, vWood * vec3(0.1, 0.021, 0.1));
          vec2 heart = vWood.xz + (bend.xz - 0.5) * 6.0 + (lean.xz - 0.5) * 1.5;
          float year = length(heart) + vWood.y * 0.013, wide = fwidth(year), which = floor(year), part = year - which;
          // pale spring wood darkening through the summer to a hard line where the winter stopped it, no two years alike; run together once too fine to tell
          float late = smoothstep(0.08, 0.94, part);
          late *= late * (1.0 - smoothstep(0.94, 1.0, part)) * (0.5 + 0.75 * fract(sin(which * 12.9898) * 43758.5453));
          late = mix(late, 0.27, smoothstep(0.35, 0.95, wide));
          vec4 fibre = texture(woodNoise, vWood * vec3(1.9, 0.055, 1.9)), pore = texture(woodNoise, vWood * vec3(5.6, 0.17, 5.6));
          float dark = clamp(late * 0.95 + (fibre.a - 0.5) * 0.62 + max(0.0, pore.a - 0.56) * 1.5, 0.0, 1.0);
          surfaceAlbedo *= mix(vec3(1.0), mix(vec3(1.13, 1.1, 1.05), vec3(0.52, 0.4, 0.3), dark), woodLook.x);
          // the lacquer lies a little uneven over it, and dips where a pore is open
          normalW = normalize(normalW + (lean.xyz - 0.5) * 0.035 + (fibre.xyz - 0.5) * 0.03 + (pore.xyz - 0.5) * (0.03 + 0.09 * woodLook.x));
        }
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
        #ifdef SPECULARTERM
        float woodTurn = length(fwidth(geometricNormalW)) / max(length(fwidth(vPositionW)), 1e-4);
        finalSpecularScaled = min(finalSpecularScaled, vec3(mix(woodLook.z, 40.0, smoothstep(0.02, 0.5, woodTurn))));
        #endif`,
      CUSTOM_FRAGMENT_MAIN_END: `
        #if defined(WOOD_GLOSS) && defined(PREPASS_NORMAL)
        gl_FragData[PREPASS_NORMAL_INDEX].a = 1.0 - 0.95 * clamp(woodLook.y, 0.0, 1.0) * smoothstep(0.93, 0.985, geometricNormalW.y);
        #endif`,
    };
  }
}

/** Makes a material wood or stone; false, and nothing done, where the engine cannot draw it */
export function timber(material: Material, scene: Scene, look: Timber): boolean {
  if (!able(scene.getEngine())) return false;
  new WoodPlugin(material, scene, look);
  return true;
}

/** Whether the parts of a scene should carry where in their log they lie */
export const cutsWood = (scene: Scene): boolean => able(scene.getEngine());
