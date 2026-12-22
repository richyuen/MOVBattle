// What things are made of, close to: felt with its matted fibres, teased wool, wood with its rings and pores. Each is a small addition to the
// engine's own material (a plugin in its shader), so it still takes the lamp, the room, the shadows and the finish like everything else, and any
// paint or printed cloth keeps its colours. Nothing is downloaded: the fibres and the noise are worked out here, once a page, on a generator of
// their own. Drawn only, and never in the worker or headless.

import type { Scene } from "@babylonjs/core/scene";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { Material } from "@babylonjs/core/Materials/material";
import type { MaterialDefines } from "@babylonjs/core/Materials/materialDefines";
import type { PBRBaseMaterial } from "@babylonjs/core/Materials/PBR/pbrBaseMaterial";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import type { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Constants } from "@babylonjs/core/Engines/constants";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { RawTexture3D } from "@babylonjs/core/Materials/Textures/rawTexture3D";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { seededRandom } from "../physics/random";
import { polishOn } from "./polish";
import { FLOOR } from "./floor";

/** Whether this engine can draw them at all (the noise is a solid, which WebGL 1 has no texture for) and is asked to (render/polish.ts "grain") */
export const able = (engine: AbstractEngine): boolean => polishOn("grain") && engine.name !== "NULL" && (engine as unknown as { webGLVersion?: number }).webGLVersion !== 1;

let clouds: { scene: Scene; tex: RawTexture3D } | null = null, fibres: { scene: Scene; tex: RawTexture } | null = null;

/** A block of noise that tiles every way: its height in the last channel, the way it slopes in the first three */
export function noiseBlock(scene: Scene): RawTexture3D {
  if (clouds?.scene === scene) return clouds.tex;
  const N = 48, rand = seededRandom(0x3d0153), height = new Float32Array(N * N * N);
  for (const [cells, amp] of [[4, 1], [8, 0.55], [16, 0.3]] as const) {
    const g = new Float32Array(cells * cells * cells * 3);
    for (let i = 0; i < g.length; i += 3) { const y = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - y * y); g[i] = Math.cos(a) * r; g[i + 1] = y; g[i + 2] = Math.sin(a) * r; }
    // where each texel falls in its cell, the same on every axis
    const at = new Int32Array(N), next = new Int32Array(N), f = new Float32Array(N), s = new Float32Array(N);
    for (let i = 0; i < N; i++) { const v = (i / N) * cells; at[i] = Math.floor(v); next[i] = (at[i] + 1) % cells; f[i] = v - at[i]; s[i] = f[i] * f[i] * f[i] * (f[i] * (f[i] * 6 - 15) + 10); }
    const corner = (x: number, y: number, z: number, dx: number, dy: number, dz: number) => { const o = ((z * cells + y) * cells + x) * 3; return g[o] * dx + g[o + 1] * dy + g[o + 2] * dz; };
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const x0 = at[x], x1 = next[x], y0 = at[y], y1 = next[y], z0 = at[z], z1 = next[z], fx = f[x], fy = f[y], fz = f[z], u = s[x], v = s[y], w = s[z];
      const a = corner(x0, y0, z0, fx, fy, fz), b = corner(x1, y0, z0, fx - 1, fy, fz), c = corner(x0, y1, z0, fx, fy - 1, fz), d = corner(x1, y1, z0, fx - 1, fy - 1, fz);
      const e = corner(x0, y0, z1, fx, fy, fz - 1), h = corner(x1, y0, z1, fx - 1, fy, fz - 1), i = corner(x0, y1, z1, fx, fy - 1, fz - 1), j = corner(x1, y1, z1, fx - 1, fy - 1, fz - 1);
      const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (h - e) * u, t = i + (j - i) * u, m = p + (q - p) * v, n = r + (t - r) * v;
      height[(z * N + y) * N + x] += (m + (n - m) * w) * amp;
    }
  }
  const data = new Uint8Array(N * N * N * 4), byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const read = (x: number, y: number, z: number) => height[(((z + N) % N) * N + ((y + N) % N)) * N + ((x + N) % N)];
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = ((z * N + y) * N + x) * 4;
    data[o] = byte(0.5 + (read(x + 1, y, z) - read(x - 1, y, z)) * 1.1);
    data[o + 1] = byte(0.5 + (read(x, y + 1, z) - read(x, y - 1, z)) * 1.1);
    data[o + 2] = byte(0.5 + (read(x, y, z + 1) - read(x, y, z - 1)) * 1.1);
    data[o + 3] = byte(0.5 + read(x, y, z) * 0.75);
  }
  const tex = new RawTexture3D(data, N, N, N, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.name = "noiseBlock";
  clouds = { scene, tex };
  return tex;
}

/** A square of matted fibre that tiles: which way it slopes (two channels), how high it stands, and how thick the mat is there */
export function fibreMat(scene: Scene): RawTexture {
  if (fibres?.scene === scene) return fibres.tex;
  const N = 512, rand = seededRandom(0xf3175), h = new Float32Array(N * N).fill(0.2);
  // hairs laid one over another, each a loose curve a couple of texels wide, the later ones on top
  for (let i = 0; i < 15000; i++) {
    let x = rand() * N, y = rand() * N, a = rand() * Math.PI * 2;
    const len = 8 + rand() * 20, bend = (rand() - 0.5) * 0.22, top = 0.3 + 0.7 * (i / 15000) * (0.65 + 0.35 * rand());
    for (let k = 0; k < len; k++) {
      const up = top * Math.sin(((k + 0.5) / len) * Math.PI);
      const ix = Math.floor(x), iy = Math.floor(y);
      for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) {
        const o = ((iy + dy + N) % N) * N + ((ix + dx + N) % N), w = Math.max(0, 1 - Math.hypot(ix + dx - x, iy + dy - y) * 0.75);
        const v = up * w;
        if (v > h[o]) h[o] += (v - h[o]) * 0.8;
      }
      x += Math.cos(a); y += Math.sin(a); a += bend + (rand() - 0.5) * 0.16;
    }
  }
  // the mat's own thickness: broad soft swellings
  const thick = new Float32Array(N * N);
  for (const [cells, amp] of [[7, 0.6], [19, 0.4]] as const) {
    const g = Float32Array.from({ length: cells * cells }, () => rand());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x / N) * cells, v = (y / N) * cells, x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, s = fx * fx * (3 - 2 * fx), t = fy * fy * (3 - 2 * fy), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
      const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
      thick[y * N + x] += (a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t) * amp;
    }
  }
  const data = new Uint8Array(N * N * 4), byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const read = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4;
    data[o] = byte(0.5 + (read(x + 1, y) - read(x - 1, y)) * 0.5);
    data[o + 1] = byte(0.5 + (read(x, y + 1) - read(x, y - 1)) * 0.5);
    data[o + 2] = byte(read(x, y));
    data[o + 3] = byte(thick[y * N + x]);
  }
  const tex = new RawTexture(data, N, N, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.name = "fibreMat";
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  fibres = { scene, tex };
  return tex;
}

const lampOf = (scene: Scene) => scene.lights.find((l) => l.getClassName() === "DirectionalLight") as DirectionalLight | undefined;

/** The set's one lamp (main.ts "dir"): which way it lies from the ground, a unit vector */
export function lampSide(scene: Scene): { x: number; y: number; z: number } {
  const d = lampOf(scene)?.direction;
  const l = d ? Math.hypot(d.x, d.y, d.z) || 1 : 1;
  return d ? { x: -d.x / l, y: -d.y / l, z: -d.z / l } : { x: 0, y: 1, z: 0 };
}

/** The parts every surface shares: its textures bound, its code put into the shader's slots */
export abstract class SurfacePlugin extends MaterialPluginBase {
  constructor(material: Material, name: string, private readonly _define: string, private readonly _textures: Record<string, RawTexture | RawTexture3D>, more: string[] = []) {
    super(material, name, 210, Object.fromEntries([_define, ...more].map((d) => [d, false])));
    this._enable(true);
  }
  override prepareDefines(defines: MaterialDefines): void { (defines as unknown as Record<string, boolean>)[this._define] = true; }
  override getSamplers(samplers: string[]): void { samplers.push(...Object.keys(this._textures)); }
  override isReadyForSubMesh(): boolean { return Object.values(this._textures).every((t) => t.isReady()); }
  override bindForSubMesh(uniforms: UniformBuffer, _scene: Scene, _engine: AbstractEngine, _part: SubMesh): void {
    for (const [name, tex] of Object.entries(this._textures)) uniforms.setTexture(name, tex);
  }
}

/** Teased wool, or cotton: soft tufts, its edge catching the light; hot, it glows at the roots of the tufts first and last. The instance's alpha is its heat. */
class WoolPlugin extends SurfacePlugin {
  constructor(material: Material, scene: Scene) { super(material, "wool", "WOOL", { woolNoise: noiseBlock(scene) }); }
  override getUniforms() { return { ubo: [{ name: "woolSide", size: 4, type: "vec4" }, { name: "woolLamp", size: 4, type: "vec4" }], vertex: "", fragment: "uniform vec4 woolSide, woolLamp;" }; }
  override bindForSubMesh(uniforms: UniformBuffer, scene: Scene, engine: AbstractEngine, part: SubMesh): void {
    super.bindForSubMesh(uniforms, scene, engine, part);
    // by day the room's own light is enough; the darker its walls, the more of the lamp's has to come through
    const side = lampSide(scene), lamp = lampOf(scene), k = lamp?.isEnabled() ? lamp.intensity * Math.min(1, Math.max(0, (0.5 - scene.clearColor.g) / 0.3)) : 0;
    uniforms.updateFloat4("woolSide", side.x, side.y, side.z, 0);
    uniforms.updateFloat4("woolLamp", (lamp?.diffuse.r ?? 0) * k, (lamp?.diffuse.g ?? 0) * k, (lamp?.diffuse.b ?? 0) * k, 0);
  }
  override getClassName(): string { return "WoolPlugin"; }
  override getCustomCode(shader: string): Record<string, string> | null {
    if (shader === "vertex") return {
      CUSTOM_VERTEX_DEFINITIONS: "varying vec4 vWool;",
      // where on the ball, in metres along the world's axes from its middle: its fibres go with it and keep their size as it swells
      CUSTOM_VERTEX_MAIN_END: "vWool = vec4(mat3(finalWorld) * position, clamp((length(position) - 0.27) / 0.23, 0.0, 1.0));",
    };
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "varying vec4 vWool; uniform highp sampler3D woolNoise;",
      CUSTOM_FRAGMENT_UPDATE_ALPHA: `
        alpha = 1.0;
        vec3 woolAt = vWool.xyz + vColor.rgb * 5.3;
        vec4 woolSoft = texture(woolNoise, woolAt * 1.15), woolFine = texture(woolNoise, woolAt * 4.1);
        // it has no hard edge: toward its outline it is loose fibres with the light between them
        float woolEdge = clamp(dot(normalize(vNormalW), viewDirectionW), 0.0, 1.0);
        if (woolEdge < 0.42 && woolEdge < 0.42 * smoothstep(0.3, 0.72, texture(woolNoise, woolAt * vec3(7.3, 9.1, 8.2)).a) && vColor.a < 0.3) discard;
        normalW = normalize(normalW - (woolSoft.xyz - 0.5) * 0.55 - (woolFine.xyz - 0.5) * 0.6);
        float woolRoot = 1.0 - vWool.w;
        float woolHot = clamp(vColor.a * 1.75 - (1.0 - woolRoot) * 0.55 - (woolSoft.a - 0.5) * 0.9, 0.0, 1.0) * step(0.004, vColor.a);
        surfaceAlbedo *= (0.8 + 0.2 * smoothstep(0.0, 0.6, vWool.w)) * (0.88 + 0.24 * woolFine.a);
        // charred while it burns, going to pale smoke as it dies
        surfaceAlbedo *= mix(1.0, 0.16, smoothstep(0.02, 0.3, vColor.a)) * (1.0 - 0.8 * woolHot);`,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
        float woolFace = clamp(dot(normalize(vNormalW), viewDirectionW), 0.0, 1.0);
        // light goes some way into it and comes out all over: its shaded side is never dark
        finalDiffuse *= 0.78 + 0.7 * pow(1.0 - woolFace, 2.0);
        // (the sky's light is there only where a room is mirrored: ?mapart=none has none)
        #ifdef REFLECTION
        finalDiffuse += surfaceAlbedo * finalIrradiance / max(surfaceAlbedo, vec3(0.05)) * 0.8;
        #else
        finalDiffuse += surfaceAlbedo * 0.3;
        #endif
        // the lamp's own light among it: what keeps wool pale on a night set, whose room lends its shade next to nothing
        vec3 woolThrough = surfaceAlbedo * mix(vec3(dot(woolLamp.rgb, vec3(0.3, 0.6, 0.1))), woolLamp.rgb, 0.6) * (0.1 + 0.13 * (0.5 + 0.5 * dot(normalW, woolSide.xyz)));
        finalDiffuse = pow(pow(max(finalDiffuse, vec3(1e-3)), vec3(8.0)) + pow(max(woolThrough, vec3(1e-3)), vec3(8.0)), vec3(0.125));
        // (wool dyed blue burns blue)
        float woolCold = step(vColor.r, vColor.b);
        finalEmissive += mix(mix(mix(vec3(0.7, 0.05, 0.003), vec3(0.004, 0.06, 0.62), woolCold), mix(vec3(1.35, 0.42, 0.02), vec3(0.03, 0.46, 1.5), woolCold), smoothstep(0.0, 0.45, woolHot)),
          mix(vec3(2.6, 1.9, 0.42), vec3(0.75, 1.9, 2.6), woolCold), smoothstep(0.55, 1.0, woolHot)) * smoothstep(0.0, 0.3, woolHot);`,
    };
  }
}

/**
 * Felt: matted fibres over whatever the cloth is dyed or printed, catching the light at a glance; laid by the world, so it never stretches or
 * repeats with a printed pattern. A lawn's has grass standing on it (render/grass.ts), so what shows between the blades lies in their shade.
 * Snow's is white cotton: heaped in soft drifts, blue in the shade, with crystals that wink as the eye moves.
 */
class FeltPlugin extends SurfacePlugin {
  constructor(material: Material, scene: Scene, private readonly _kind: "felt" | "lawn" | "snow") { super(material, "felt", "FELT", { feltMat: fibreMat(scene) }, ["FELT_LAWN", "FELT_SNOW"]); }
  override prepareDefines(defines: MaterialDefines): void {
    super.prepareDefines(defines);
    const d = defines as unknown as Record<string, boolean>;
    d.FELT_LAWN = this._kind === "lawn";
    d.FELT_SNOW = this._kind === "snow";
  }
  override getUniforms() { return { ubo: [{ name: "feltLamp", size: 4, type: "vec4" }], vertex: "", fragment: "uniform vec4 feltLamp;" }; }
  override bindForSubMesh(uniforms: UniformBuffer, scene: Scene, engine: AbstractEngine, part: SubMesh): void {
    super.bindForSubMesh(uniforms, scene, engine, part);
    const lamp = lampSide(scene), fov = scene.activeCamera?.fov ?? 0.8;
    uniforms.updateFloat4("feltLamp", lamp.x, lamp.y, lamp.z, (2 * Math.tan(fov / 2)) / engine.getRenderHeight());
  }
  override getClassName(): string { return "FeltPlugin"; }
  override getCustomCode(shader: string): Record<string, string> | null {
    if (shader !== "fragment") return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "uniform sampler2D feltMat;",
      CUSTOM_FRAGMENT_UPDATE_ALPHA: `
        vec3 feltFace = abs(geometricNormalW);
        vec2 feltAt = feltFace.y > 0.5 ? vPositionW.xz : feltFace.x > feltFace.z ? vPositionW.zy : vPositionW.xy;
        vec4 feltNear = texture2D(feltMat, feltAt * 1.27), feltMid = texture2D(feltMat, vec2(feltAt.x * 0.59 - feltAt.y * 0.41, feltAt.x * 0.41 + feltAt.y * 0.59)), feltFar = texture2D(feltMat, vec2(feltAt.x * 0.071 - feltAt.y * 0.043, feltAt.x * 0.043 + feltAt.y * 0.071));
        vec2 feltLean = (feltNear.xy - 0.5) * 1.1 + (feltMid.xy - 0.5) * 0.8;
        normalW = normalize(normalW - (feltFace.y > 0.5 ? vec3(feltLean.x, 0.0, feltLean.y) : feltFace.x > feltFace.z ? vec3(0.0, feltLean.y, feltLean.x) : vec3(feltLean, 0.0)));
        float feltHigh = feltNear.z * 0.5 + feltMid.z * 0.5, feltThick = feltFar.w * 0.65 + feltMid.w * 0.35;
        #ifdef FELT_SNOW
        normalW = normalize(normalW - vec3(feltFar.x - 0.5, 0.0, feltFar.y - 0.5) * 0.5);
        surfaceAlbedo = min(surfaceAlbedo * (1.06 + 0.14 * feltHigh + 0.2 * (feltThick - 0.5)), vec3(1.15));
        #else
        surfaceAlbedo *= 0.7 + 0.46 * feltHigh + 0.3 * (feltThick - 0.5);
        surfaceAlbedo = mix(surfaceAlbedo, surfaceAlbedo * surfaceAlbedo / (dot(surfaceAlbedo, vec3(0.333)) + 0.02), 0.35 * (1.0 - feltHigh));
        #endif
        #ifdef FELT_LAWN
        if (feltFace.y > 0.5 && abs(vPositionW.x) < ${FLOOR.halfX}.0 && abs(vPositionW.z) < ${FLOOR.halfZ}.0) surfaceAlbedo *= mix(0.62, 0.94, smoothstep(14.0, 80.0, distance(vEyePosition.xyz, vPositionW)));
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
        finalDiffuse *= 1.0 + 0.55 * pow(1.0 - clamp(dot(geometricNormalW, viewDirectionW), 0.0, 1.0), 3.0);
        #ifdef FELT_SNOW
        // light goes into snow and comes back out of its shade blue
        finalDiffuse *= 1.16;
        #ifdef REFLECTION
        finalDiffuse += surfaceAlbedo * finalIrradiance / max(surfaceAlbedo, vec3(0.05)) * vec3(0.16, 0.24, 0.4);
        #endif
        // the crystals: one to a cell a pixel or two across whatever the distance, each a mirror lying its own way
        float snowCell = exp2(ceil(log2(max(distance(vEyePosition.xyz, vPositionW) * feltLamp.w * 1.7, 0.016))));
        vec2 snowAt = floor(feltAt / snowCell);
        vec3 snowDice = fract(sin(vec3(dot(snowAt, vec2(127.1, 311.7)), dot(snowAt, vec2(269.5, 183.3)), dot(snowAt, vec2(419.2, 371.9)))) * 43758.5453);
        vec3 snowFacet = normalize(vec3(snowDice.x - 0.5, 0.62, snowDice.y - 0.5));
        float snowWink = pow(clamp(dot(snowFacet, normalize(viewDirectionW + feltLamp.xyz)), 0.0, 1.0), 420.0) * step(0.35, snowDice.z);
        finalEmissive += finalDiffuse * snowWink * 5.0;
        #endif`,
    };
  }
}

/**
 * Quilting: cloth sewn down along two sets of slanting seams and stuffed, so each diamond swells between them and is drawn in at the buttons where
 * they cross. The pattern is the texture's own (its uvs, four seams to a tile each way). Satin shines along the swell, velvet at its edges.
 */
class QuiltPlugin extends SurfacePlugin {
  constructor(material: Material, scene: Scene, private readonly _satin: boolean) { super(material, "quilt", "QUILT", { quiltNoise: noiseBlock(scene) }, ["QUILT_SATIN"]); }
  override getClassName(): string { return "QuiltPlugin"; }
  override prepareDefines(defines: MaterialDefines): void {
    super.prepareDefines(defines);
    (defines as unknown as Record<string, boolean>).QUILT_SATIN = this._satin;
  }
  override getCustomCode(shader: string): Record<string, string> | null {
    if (shader !== "fragment") return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `uniform highp sampler3D quiltNoise;
        // how far the stuffing stands up at a place, 0 at the seams to 1 between them
        float quiltHigh(vec2 at) { vec2 s = abs(sin(at * 3.14159265)); return sqrt(s.x * s.y) * (0.75 + 0.25 * min(s.x, s.y)); }`,
      CUSTOM_FRAGMENT_UPDATE_ALPHA: `
        #ifdef ALBEDO
        vec2 quiltAt = vec2(vAlbedoUV.x + vAlbedoUV.y, vAlbedoUV.x - vAlbedoUV.y) * 2.0;
        vec4 quiltSoft = texture(quiltNoise, vPositionW * 0.31), quiltFine = texture(quiltNoise, vPositionW * 1.3);
        quiltAt += (quiltSoft.xy - 0.5) * 0.05;
        float quiltFar = 1.0 - smoothstep(0.25, 0.8, max(fwidth(quiltAt.x), fwidth(quiltAt.y)));
        float quiltH = quiltHigh(quiltAt);
        // the way it leans, in the plane of the cloth: worked out from the pattern, then turned back from the seams' slant to the cloth's own axes
        const float quiltStep = 0.02;
        vec2 quiltLean = vec2(quiltHigh(quiltAt + vec2(quiltStep, 0.0)) - quiltHigh(quiltAt - vec2(quiltStep, 0.0)), quiltHigh(quiltAt + vec2(0.0, quiltStep)) - quiltHigh(quiltAt - vec2(0.0, quiltStep))) / (2.0 * quiltStep);
        quiltLean = vec2(quiltLean.x + quiltLean.y, quiltLean.x - quiltLean.y) * 0.16 * quiltFar;
        vec3 quiltFace = abs(geometricNormalW);
        normalW = normalize(normalW - (quiltFace.y > 0.5 ? vec3(quiltLean.x, 0.0, quiltLean.y) : quiltFace.x > quiltFace.z ? vec3(0.0, quiltLean.y, quiltLean.x) : vec3(quiltLean, 0.0))
          - (quiltSoft.xyz - 0.5) * 0.12 - (quiltFine.xyz - 0.5) * 0.09 * (1.0 - quiltH));
        surfaceAlbedo *= mix(1.0, 0.5 + 0.56 * smoothstep(0.0, 0.55, quiltH), 0.35 + 0.65 * quiltFar);
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
        #ifdef ALBEDO
        float quiltRim = 1.0 - clamp(dot(normalW, viewDirectionW), 0.0, 1.0);
        #ifdef QUILT_SATIN
        #ifdef SPECULARTERM
        finalSpecularScaled = min(finalSpecularScaled, vec3(0.55)) * (0.4 + 0.6 * quiltH);
        #endif
        #else
        finalDiffuse *= 1.0 + 1.1 * quiltRim * quiltRim;
        #endif
        #endif`,
    };
  }
}

/** Makes a material wool, felt, the felt of a lawn, snow, or quilted satin or velvet (over a texture that lays out its seams); nothing where the engine cannot */
export function surface(material: PBRBaseMaterial, scene: Scene, kind: "wool" | "felt" | "lawn" | "snow" | "satin" | "velvet"): void {
  if (!able(scene.getEngine())) return;
  if (kind === "satin" || kind === "velvet") { new QuiltPlugin(material, scene, kind === "satin"); return; }
  (material as unknown as { forceIrradianceInFragment: boolean; _forceIrradianceInFragment: boolean })._forceIrradianceInFragment = true;
  if (kind === "wool") new WoolPlugin(material, scene);
  else new FeltPlugin(material, scene, kind === "lawn" && !polishOn("grass") ? "felt" : kind);
}
