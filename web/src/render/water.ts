// Water and ice on a set, close to: resin poured in the bed of a model, with a moving face, and polished ice. The water deepens away from its
// shores (render/floor.ts knows where they are) from pale shallows with a web of light on the bottom to a dark middle, foams along its edge, and
// where it stands on end it falls, in white streaks. The ice has frost blown across it and cloud and cracks lying under its face, which slide
// against each other as the eye moves. Both ask the finish (render/finish.ts "gloss") to mirror what stands on them. An addition to the engine's
// own material, as the cloths are (render/surfaces.ts); it moves by the world clock and only draws.

import type { Scene } from "@babylonjs/core/scene";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { MaterialDefines } from "@babylonjs/core/Materials/materialDefines";
import type { PBRMetallicRoughnessMaterial } from "@babylonjs/core/Materials/PBR/pbrMetallicRoughnessMaterial";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { ambientClock } from "./ambient";
import { FLOOR, SHORE, floorNow } from "./floor";
import { polishOn } from "./polish";
import { SurfacePlugin, able, lampSide, noiseBlock } from "./surfaces";

let open: { scene: Scene; tex: RawTexture } | null = null;
/** What stands for the shore where there is none: open water */
function openWater(scene: Scene): RawTexture {
  if (open?.scene !== scene) open = { scene, tex: RawTexture.CreateRTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, scene, false, false, Texture.NEAREST_SAMPLINGMODE, 0) };
  return open!.tex;
}

const across = `vec2(${(FLOOR.halfX * 2).toFixed(1)}, ${(FLOOR.halfZ * 2).toFixed(1)})`, half = `vec2(${FLOOR.halfX.toFixed(1)}, ${FLOOR.halfZ.toFixed(1)})`;

class WetPlugin extends SurfacePlugin {
  private readonly _deep: Color3;
  private readonly _pale: Color3;
  private readonly _ice: boolean;
  constructor(material: PBRMetallicRoughnessMaterial, scene: Scene, private readonly _kind: "water" | "ice" | "mist") {
    super(material, "wet", "WET", { wetNoise: noiseBlock(scene) }, ["WET_ICE", "WET_MIST"]);
    const _ice = _kind === "ice";
    this._ice = _ice;
    const t = material.baseColor;
    this._deep = _ice ? new Color3(t.r * 0.42, t.g * 0.6, t.b * 0.72) : new Color3(t.r * 0.16, t.g * 0.21, t.b * 0.34);
    if (_kind === "mist") { this._deep = new Color3(t.r * 0.13, t.g * 0.16, t.b * 0.34); this._pale = t.scale(0.74); return; }
    this._pale = _ice ? Color3.Lerp(t, new Color3(0.8, 0.95, 1), 0.35) : Color3.Lerp(t, new Color3(0.7, 0.95, 0.82), 0.22).scale(0.72);
  }
  override getClassName(): string { return "WetPlugin"; }
  override prepareDefines(defines: MaterialDefines): void { super.prepareDefines(defines); const d = defines as unknown as Record<string, boolean>; d.WET_ICE = this._ice; d.WET_MIST = this._kind === "mist"; }
  override getSamplers(samplers: string[]): void { super.getSamplers(samplers); samplers.push("wetShore"); }
  override getUniforms() {
    const names = ["wetLook", "wetLamp", "wetDeep", "wetPale"];
    return { ubo: names.map((name) => ({ name, size: 4, type: "vec4" })), vertex: "", fragment: names.map((n) => `uniform vec4 ${n};`).join("\n") };
  }
  override bindForSubMesh(u: UniformBuffer, scene: Scene, engine: AbstractEngine, part: SubMesh): void {
    super.bindForSubMesh(u, scene, engine, part);
    const lamp = lampSide(scene), fov = scene.activeCamera?.fov ?? 0.8, shore = floorNow()?.shore(scene) ?? null;
    u.updateFloat4("wetLook", polishOn("shimmer") ? ambientClock() % 3600 : 0, this._ice ? 0.9 : this._kind === "mist" ? 0.4 : 0.62, shore ? 1 : 0, (2 * Math.tan(fov / 2)) / engine.getRenderHeight());
    u.updateFloat4("wetLamp", lamp.x, lamp.y, lamp.z, 0);
    u.updateColor4("wetDeep", this._deep, 1);
    u.updateColor4("wetPale", this._pale, 1);
    u.setTexture("wetShore", shore ?? openWater(scene));
  }
  override getCustomCode(shader: string): Record<string, string> | null {
    if (shader !== "fragment") return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        uniform sampler2D wetShore; uniform highp sampler3D wetNoise;
        #ifdef WET_ICE
        // how near a crack is: the walls between the cells of a jittered lattice
        float wetCrack(vec2 p) {
          vec2 c = floor(p), f = p - c;
          float a = 8.0, b = 8.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 o = vec2(float(x), float(y)), h = fract(sin(vec2(dot(c + o, vec2(127.1, 311.7)), dot(c + o, vec2(269.5, 183.3)))) * 43758.5453);
            float d = length(o + h * 0.9 - f);
            if (d < a) { b = a; a = d; } else if (d < b) b = d;
          }
          return b - a;
        }
        #endif`,
      CUSTOM_FRAGMENT_UPDATE_ALPHA: `
        alpha = 1.0;
        vec2 wetAt = vPositionW.xz;
        float wetFar = distance(vEyePosition.xyz, vPositionW), wetPixel = wetFar * wetLook.w, wetGloss = wetLook.y, wetFoam = 0.0;
        if (abs(geometricNormalW.y) > 0.6) {
        #ifdef WET_ICE
          vec2 wetUnder = viewDirectionW.xz / max(viewDirectionW.y, 0.3);
          vec4 wetCloud = texture(wetNoise, vec3((wetAt - wetUnder * 0.6) * 0.075, 0.31)), wetBlow = texture(wetNoise, vec3(wetAt * 0.12, 0.77)), wetFine = texture(wetNoise, vec3(wetAt * 0.85, 0.12)), wetField = texture(wetNoise, vec3(wetAt.yx * 0.017 + 0.4, 0.55));
          wetFoam = smoothstep(0.62, 0.95, wetBlow.a * 0.75 + (wetFine.a - 0.5) * 0.35 + (wetField.a - 0.5) * 1.5 + 0.22);
          float wetTop = wetCrack(wetAt * 0.17 + (wetFine.xy - 0.5) * 0.07), wetBelow = wetCrack((wetAt - wetUnder * 0.4) * 0.31 + 7.3 + (wetFine.zy - 0.5) * 0.06);
          float wetSplit = (1.0 - smoothstep(0.003, 0.012 + wetPixel * 0.2, wetTop)) * 0.75 + (1.0 - smoothstep(0.0, 0.04 + wetPixel * 0.35, wetBelow)) * 0.35;
          surfaceAlbedo = mix(wetDeep.rgb, wetPale.rgb, clamp(0.36 + (wetCloud.a - 0.5) * 0.9 + (wetField.x - 0.5) * 1.6, 0.0, 1.0));
          surfaceAlbedo = mix(surfaceAlbedo, vec3(0.84, 0.92, 0.96), clamp(wetFoam * 0.5 + wetSplit * 0.55 / (1.0 + wetPixel * 9.0), 0.0, 1.0));
          normalW = normalize(normalW - vec3(wetBlow.x - 0.5, 0.0, wetBlow.y - 0.5) * 0.035 - vec3(wetFine.x - 0.5, 0.0, wetFine.y - 0.5) * (0.012 + 0.22 * wetFoam));
        #elif defined(WET_MIST)
          // fog lying in a trough: slow wreaths of it folding over dark water
          float wetT = wetLook.x;
          vec4 wetFold = texture(wetNoise, vec3(wetAt * 0.045 + vec2(wetT * 0.006, wetT * 0.003), wetT * 0.012));
          vec4 wetWreath = texture(wetNoise, vec3(wetAt * vec2(0.07, 0.13) + (wetFold.xy - 0.5) * 0.55 + vec2(wetT * 0.011, 0.0), wetT * 0.018 + 0.4));
          vec4 wetWisp = texture(wetNoise, vec3(wetAt * vec2(0.2, 0.42) + (wetWreath.xy - 0.5) * 0.7 + vec2(wetT * 0.02, 0.0), wetT * 0.03 + 0.7));
          wetFoam = smoothstep(0.34, 0.7, wetWreath.a * 0.66 + wetWisp.a * 0.34);
          surfaceAlbedo = mix(wetDeep.rgb, wetPale.rgb, wetFoam);
          normalW = normalize(normalW - vec3(wetWreath.x - 0.5, 0.0, wetWreath.y - 0.5) * 0.25);
        #else
          float wetT = wetLook.x;
          vec4 wetSwell = texture(wetNoise, vec3(wetAt * 0.037 + vec2(wetT * 0.006, -wetT * 0.004), wetT * 0.013));
          vec4 wetWave = texture(wetNoise, vec3(wetAt * 0.125 + vec2(-wetT * 0.015, wetT * 0.01), wetT * 0.034 + 0.3));
          vec4 wetLap = texture(wetNoise, vec3(wetAt * 0.46 + vec2(wetT * 0.03, wetT * 0.046), wetT * 0.09 + 0.6));
          vec2 wetSlope = ((wetSwell.xy - 0.5) * 0.12 + (wetWave.xy - 0.5) * 0.22 + (wetLap.xy - 0.5) * 0.16) / (1.0 + wetPixel * 4.0);
          normalW = normalize(vec3(-wetSlope.x, 1.0, -wetSlope.y));
          vec2 wetUv = (wetAt + ${half}) / ${across};
          float wetReach = wetUv.x < 0.0 || wetUv.y < 0.0 || wetUv.x > 1.0 || wetUv.y > 1.0 ? ${SHORE.toFixed(1)} : texture2D(wetShore, wetUv).r * ${SHORE.toFixed(1)};
          float wetDark = clamp(1.0 - exp(-wetReach * 0.42) + (wetSwell.a - 0.5) * 0.5, 0.0, 1.0);
          surfaceAlbedo = mix(wetPale.rgb, wetDeep.rgb, wetDark);
          // the lamp through the ripples: a web of light on the bottom where it is shallow
          float wetWeb = 1.0 - abs(texture(wetNoise, vec3(wetAt * 0.3 + wetSlope * 1.5, wetT * 0.05)).a * 2.0 - 1.0);
          surfaceAlbedo += wetPale.rgb * pow(wetWeb, 9.0) * (0.12 + 0.75 * (1.0 - wetDark)) / (1.0 + wetPixel * 6.0);
          // it laps at its edge: a white line that breathes, and a broken one a little way out
          float wetEdge = wetReach - 0.12 - 0.06 * sin(wetT * 0.8 + wetSwell.a * 14.0) - (wetLap.a - 0.5) * 0.4;
          float wetLine = abs(wetReach - 0.8 - 0.18 * sin(wetT * 0.55 + wetSwell.a * 11.0) - (wetLap.a - 0.5) * 0.35);
          wetFoam = max(1.0 - smoothstep(0.0, 0.1 + wetPixel, wetEdge), (1.0 - smoothstep(0.01, 0.05 + wetPixel, wetLine)) * smoothstep(0.45, 0.65, wetWave.a) * 0.4);
          surfaceAlbedo = mix(surfaceAlbedo, vec3(0.9, 0.95, 0.93), wetFoam);
        #endif
        } else {
          // falling, or the side of the ice
          float wetRun = abs(geometricNormalW.x) > abs(geometricNormalW.z) ? vPositionW.z : vPositionW.x;
          #ifdef WET_MIST
          vec4 wetSheet = texture(wetNoise, vec3(wetRun * 0.16, (vPositionW.y + wetLook.x * 0.5) * 0.09, 0.4)), wetThread = texture(wetNoise, vec3(wetRun * 0.4, (vPositionW.y + wetLook.x * 0.7) * 0.2, 0.9));
        #else
          vec4 wetSheet = texture(wetNoise, vec3(wetRun * 0.5, (vPositionW.y + wetLook.x * 3.2) * 0.075, 0.4)), wetThread = texture(wetNoise, vec3(wetRun * 1.6, (vPositionW.y + wetLook.x * 4.4) * 0.14, 0.9));
        #endif
          wetFoam = smoothstep(0.42, 0.72, wetSheet.a * 0.55 + wetThread.a * 0.5);
          surfaceAlbedo = mix(mix(wetDeep.rgb, wetPale.rgb, 0.7), vec3(0.9, 0.97, 1.0), wetFoam * 0.85);
          normalW = normalize(normalW + (wetThread.xyz - 0.5) * 0.35);
          wetGloss = 0.0;
        }
        wetGloss *= 1.0 - 0.8 * wetFoam;`,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
        // the lamp glittering on the ripples, where it reaches
        float wetLit = dot(finalDiffuse / max(surfaceAlbedo, vec3(0.02)), vec3(0.333));
        float wetGlint = pow(clamp(dot(normalW, normalize(viewDirectionW + wetLamp.xyz)), 0.0, 1.0), mix(1500.0, 260.0, smoothstep(8.0, 70.0, wetFar)));
        finalEmissive += vec3(1.0, 0.95, 0.85) * wetGlint * wetLit * 7.0 * (1.0 - wetFoam);`,
      CUSTOM_FRAGMENT_MAIN_END: `
        #ifdef PREPASS_NORMAL
        gl_FragData[PREPASS_NORMAL_INDEX].a = 1.0 - 0.95 * clamp(wetGloss, 0.0, 1.0);
        #endif`,
    };
  }
}

/** Makes a material water, ice, or fog lying in a trough; false, and nothing done, where the engine cannot */
export function wet(material: PBRMetallicRoughnessMaterial, scene: Scene, kind: "water" | "ice" | "mist"): boolean {
  if (!able(scene.getEngine())) return false;
  const inner = material as unknown as { _forceIrradianceInFragment: boolean; _environmentIntensity: number; _specularIntensity: number };
  inner._forceIrradianceInFragment = true;
  // the room's window in it, but not the glint of the fill light, which stands for the whole ceiling and would lie on the water as a white sun
  inner._environmentIntensity = kind === "ice" ? 0.7 : 0.6;
  inner._specularIntensity = 0.05;
  material.metallic = 0;
  material.roughness = 0.05;
  new WetPlugin(material, scene, kind);
  material.emissiveColor = material.baseColor.scale(kind === "mist" ? 0.05 : 0.02);
  return true;
}
