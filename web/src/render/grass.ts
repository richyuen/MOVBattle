// Grass (render/polish.ts "grass"): the static grass of a model railway, standing on every lawn of a set. One square patch of blades is drawn over
// and over on the graphics card, wherever the ground's plan (render/floor.ts) says a lawn is; each blade reads there how tall it may stand, what
// colour the felt under it is and how high the ground, and from the battle's marks (render/battleMarks.ts) where it has been trodden down or burnt.
// Near the eye the patch is dense; further off its blades thin out and widen, so the lawn keeps its cover and never shimmers. Daisies and
// buttercups stand in drifts in it, and a blast bowls the grass over as it passes. Drawn only: nothing of the battle is read but the marks and
// where a blast went off, it throws no shadow, and it moves by the world clock.

import type { Scene } from "@babylonjs/core/scene";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh";
import type { UniformBuffer } from "@babylonjs/core/Materials/uniformBuffer";
import type { MaterialDefines } from "@babylonjs/core/Materials/materialDefines";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";
import type { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import type { Observer } from "@babylonjs/core/Misc/observable";
import { Constants } from "@babylonjs/core/Engines/constants";
import { MaterialPluginBase } from "@babylonjs/core/Materials/materialPluginBase";
import { PBRMetallicRoughnessMaterial } from "@babylonjs/core/Materials/PBR/pbrMetallicRoughnessMaterial";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { markStatic } from "../map/terrain";
import { seededRandom, withOwnRandom } from "../physics/random";
import { FLOOR, GROUND, floorNow, type Floor } from "./floor";

/**
 * A patch is .patch m square with .blades blades a square metre, .tall m high (a man stands about two), .wide m broad at the foot. Out to .near m
 * from the eye every blade stands; beyond, the share left falls with the distance to the power .thin, never under .least, and what is left widens.
 */
export const GRASS = { patch: 4, blades: 230, tall: 0.21, wide: 0.034, near: 14, thin: 1.6, least: 0.06, wind: 1 };

/** Flowers: .per a patch stood ready, those in a drift grown; the head .wide m across the petals' radius and .tall m up; none past .far m */
export const FLOWERS = { per: 26, wide: 0.075, tall: 0.25, far: 72 };

/** A blast's wind through the grass: how fast its front runs (m/s), how many of the blast's radius it reaches, how far over it bowls a blade, seconds it lasts */
export const GUST = { speed: 15, reach: 7, push: 1.7, last: 1.4 };

/** The steepest a lawn is shaded, metres up to a metre along */
const FALLS = 0.75;

/** The shares of the patch each of its three drawings holds; a patch is drawn by the least that still has every blade wanted at its distance */
const SHARES = [1, 0.42, 0.12];
const reachOf = (share: number): number => (share >= 1 ? 0 : GRASS.near * Math.pow(1 / share, 1 / GRASS.thin));

class GrassPlugin extends MaterialPluginBase {
  map: BaseTexture | null = null;
  heights: BaseTexture | null = null;
  /** How the ground under the lawn falls away, where it rolls (floor.ts `grid`) */
  falls: BaseTexture | null = null;
  marks: BaseTexture | null = null;
  now = 0;
  marked = 0;
  flowers = 1;
  /** The last blasts: where, how wide and when */
  readonly gusts: { x: number; z: number; r: number; at: number }[] = [];
  private _lamp: DirectionalLight | null = null;
  constructor(material: PBRMetallicRoughnessMaterial, private readonly _eye: () => { x: number; y: number; z: number; pixel: number }, private readonly _bloom: boolean) {
    super(material, "turf", 210, { TURF: false, TURF_BLOOM: false });
    this._enable(true);
  }
  override getClassName(): string { return "GrassPlugin"; }
  override prepareDefines(defines: MaterialDefines): void { const d = defines as unknown as Record<string, boolean>; d.TURF = true; d.TURF_BLOOM = this._bloom; }
  override getSamplers(samplers: string[]): void { samplers.push("turfMap", "turfHeights", "turfMarks", "turfFalls"); }
  /** On a set with no lawn it draws nothing, and is no reason to wait for the scene */
  override isReadyForSubMesh(): boolean { return !this.map || (this.map.isReady() && !!this.heights?.isReady() && !!this.marks?.isReady() && this.falls?.isReady() !== false); }
  override getUniforms() {
    const names = ["turfField", "turfEye", "turfLook", "turfShare", "turfLamp", "turfGust0", "turfGust1", "turfGust2", "turfRoll"];
    const lines = names.map((n) => `uniform vec4 ${n};`).join("\n");
    return { ubo: names.map((name) => ({ name, size: 4, type: "vec4" })), vertex: lines, fragment: "uniform vec4 turfLamp;" };
  }
  override bindForSubMesh(u: UniformBuffer, scene: Scene, _engine: AbstractEngine, _part: SubMesh): void {
    const eye = this._eye(), lamp = (this._lamp ??= (scene.lights.find((l) => l.getClassName() === "DirectionalLight") as DirectionalLight | undefined) ?? null)?.direction;
    u.updateFloat4("turfField", -FLOOR.halfX, -FLOOR.halfZ, 0.5 / FLOOR.halfX, 0.5 / FLOOR.halfZ);
    u.updateFloat4("turfEye", eye.x, eye.y, eye.z, eye.pixel);
    u.updateFloat4("turfLook", GRASS.tall, GRASS.wide, this.now % 3600, GRASS.wind);
    u.updateFloat4("turfShare", GRASS.near, GRASS.thin, GRASS.least, this.marked);
    const l = lamp ? Math.hypot(lamp.x, lamp.y, lamp.z) || 1 : 1;
    u.updateFloat4("turfLamp", lamp ? -lamp.x / l : 0, lamp ? -lamp.y / l : 1, lamp ? -lamp.z / l : 0, this.flowers);
    for (let k = 0; k < 3; k++) {
      const g = this.gusts[k], age = g ? this.now - g.at : 0;
      u.updateFloat4(`turfGust${k}`, g?.x ?? 0, g?.z ?? 0, g && age >= 0 && age < GUST.last ? g.r : 0, Math.max(0, age));
    }
    u.updateFloat4("turfRoll", this.falls ? 1 : 0, 0, 0, 0);
    u.setTexture("turfFalls", this.falls ?? this.marks);
    u.setTexture("turfMap", this.map);
    u.setTexture("turfHeights", this.heights);
    u.setTexture("turfMarks", this.marks);
  }
  override getCustomCode(shader: string): Record<string, string> | null {
    if (shader === "vertex") return {
      CUSTOM_VERTEX_DEFINITIONS: `
        uniform sampler2D turfMap; uniform highp sampler2D turfHeights; uniform sampler2D turfMarks; uniform sampler2D turfFalls;
        varying vec4 vTurf;
        // the patch's place (a page that asks whether the grass is ready before any patch is drawn has the shader made without instances)
        #ifdef INSTANCES
        #define TURF_PATCH world3.xyz
        #else
        #define TURF_PATCH world[3].xyz
        #endif
        // the wind of a blast (place, radius, age), running out over the grass
        vec2 turfBlow(vec4 gust, vec2 at) {
          vec2 off = at - gust.xy;
          float far = length(off) + 0.05, front = gust.w * ${GUST.speed.toFixed(1)}, band = (far - front) / (0.7 + front * 0.3);
          return off / far * exp(-band * band) * clamp(1.0 - far / max(gust.z * ${GUST.reach.toFixed(1)}, 0.001), 0.0, 1.0) * ${GUST.push.toFixed(2)};
        }`,
      // a corner of a blade: where the blade stands in the patch and how far up it this is; its normal carries which side, its rank in the thinning and the way it faces
      CUSTOM_VERTEX_UPDATE_POSITION: `
        // each patch lies its own way round, so the lawn never repeats in rows
        vec2 turfTurn = fract(sin(vec2(dot(TURF_PATCH.xz, vec2(12.71, 31.17)), dot(TURF_PATCH.xz, vec2(26.95, 18.33)))) * 4375.85);
        vec2 turfSign = vec2(turfTurn.x < 0.5 ? -1.0 : 1.0, turfTurn.y < 0.5 ? -1.0 : 1.0);
        vec2 turfIn = position.xz - ${(GRASS.patch / 2).toFixed(2)};
        turfIn = (fract(turfTurn.x * 7.3) < 0.5 ? turfIn.yx : turfIn) * turfSign + ${(GRASS.patch / 2).toFixed(2)};
        vec3 turfAt = TURF_PATCH + vec3(turfIn.x, 0.0, turfIn.y);
        vec2 turfUv = (turfAt.xz - turfField.xy) * turfField.zw;
        vec4 turfHere = textureLod(turfMap, turfUv, 0.0);
        turfAt.y = textureLod(turfHeights, turfUv, 0.0).r;
        float turfOff = distance(turfAt, turfEye.xyz), turfUp = position.y;
        vec4 turfTrod = turfShare.w > 0.5 ? textureLod(turfMarks, vec2((turfAt.x + 80.0) / 160.0, (turfAt.z + 60.0) / 120.0), 0.0) : vec4(0.0);
        float turfPress = clamp(turfTrod.a * 1.5, 0.0, 1.0) * step(abs(turfAt.x), 80.0) * step(abs(turfAt.z), 60.0);
        float turfR = fract(sin(dot(turfAt.xz, vec2(12.9898, 78.233))) * 43758.5453), turfQ = fract(turfR * 57.31 + normal.y * 13.7);
        // the air over the lawn: slow swells that run across it, and each blade's own tremble
        float turfGust = sin(dot(turfAt.xz, vec2(0.21, 0.15)) - turfLook.z * 1.25) * 0.55 + sin(dot(turfAt.xz, vec2(0.53, -0.31)) - turfLook.z * 2.1 + turfR * 1.5) * 0.3;
        vec2 turfPush = turfBlow(turfGust0, turfAt.xz) + turfBlow(turfGust1, turfAt.xz) + turfBlow(turfGust2, turfAt.xz);
        #ifdef TURF_BLOOM
        // a flower: its foot, a stalk, and a head of petals (the normal carries where on the head) tipped toward the lamp; they grow in drifts, with strays
        float bloomStalk = step(5.0, normal.x);
        vec2 bloomPetal = vec2(normal.x - 10.0 * bloomStalk, normal.z);
        float bloomDrift = sin(turfAt.x * 0.31 + 2.1 * sin(turfAt.z * 0.19 + 0.7)) * sin(turfAt.z * 0.27 + 1.9 * sin(turfAt.x * 0.16 + 4.0));
        float bloomKeep = step(normal.y, (0.05 + 0.85 * smoothstep(0.25, 0.85, bloomDrift)) * turfLamp.w) * step(0.4, turfHere.a) * (1.0 - smoothstep(0.3, 0.7, turfPress)) * (1.0 - smoothstep(${(FLOWERS.far * 0.75).toFixed(1)}, ${FLOWERS.far.toFixed(1)}, turfOff));
        float bloomTall = ${FLOWERS.tall.toFixed(3)} * (0.75 + 0.5 * turfR) * turfHere.a * 2.0 * bloomKeep, bloomWide = max(${FLOWERS.wide.toFixed(3)} * (0.75 + 0.5 * turfQ), turfOff * turfEye.w * 1.3) * bloomKeep;
        vec3 bloomFace = normalize(vec3(turfLamp.x * 0.7 + (turfR - 0.5) * 0.9 + turfPush.x, 1.0, turfLamp.z * 0.7 + (turfQ - 0.5) * 0.9 + turfPush.y));
        vec3 bloomSide = normalize(cross(bloomFace, vec3(0.0, 0.0, 1.0))), bloomFore = cross(bloomSide, bloomFace);
        vec3 bloomTop = turfAt + vec3(0.16 * turfGust * turfLook.w + turfPush.x * 0.5, 1.0 - 0.3 * min(1.6, dot(turfPush, turfPush)), 0.12 * turfGust * turfLook.w + turfPush.y * 0.5) * bloomTall;
        positionUpdated = bloomStalk > 0.5
          ? mix(turfAt, bloomTop, turfUp) + vec3(bloomPetal.x * 0.012 * bloomKeep, 0.0, 0.0)
          : bloomTop + (bloomSide * bloomPetal.x + bloomFore * bloomPetal.y + bloomFace * (0.22 * dot(bloomPetal, bloomPetal) - 0.05)) * bloomWide;
        positionUpdated -= TURF_PATCH;
        // most white with a yellow heart, some all yellow, a few pale lilac
        vec3 turfDye = turfR < 0.62 ? vec3(0.9, 0.88, 0.8) : turfR < 0.86 ? vec3(0.95, 0.62, 0.05) : vec3(0.58, 0.44, 0.8);
        vTurf = vec4(turfDye, bloomStalk > 0.5 ? 2.0 : length(bloomPetal));
        #else
        float turfLeft = clamp(pow(turfShare.x / turfOff, turfShare.y), turfShare.z, 1.0);
        float turfKeep = 1.0 - smoothstep(turfLeft * 0.75, turfLeft, normal.y);
        // from far off the lawn is one nap: its blades draw together in colour, or they would glitter
        float turfFar = smoothstep(16.0, 70.0, turfOff);
        // broad drifts where the lawn grows taller and greener, a few metres across
        float turfDrift = 0.5 + 0.25 * sin(turfAt.x * 0.31 + 1.7 * sin(turfAt.z * 0.19)) + 0.25 * sin(turfAt.z * 0.37 + 1.3 * sin(turfAt.x * 0.23 + 2.0));
        float turfTall = turfLook.x * (0.62 + 0.55 * turfQ + 0.35 * turfDrift) * turfHere.a * 2.0 * turfKeep * (1.0 - 0.72 * turfPress);
        vec2 turfWay = vec2(cos(normal.z), sin(normal.z));
        turfWay = (fract(turfTurn.x * 7.3) < 0.5 ? turfWay.yx : turfWay) * turfSign;
        vec2 turfLean = turfWay * (0.2 + 0.45 * turfR + 1.1 * turfPress) + (vec2(0.8, 0.6) * (0.1 + 0.2 * turfGust) * turfLook.w + turfPush) * (1.0 - turfPress);
        float turfWide = max(turfLook.y * pow(turfLeft, -0.62), turfOff * turfEye.w * 1.15) * (1.0 - 0.55 * turfUp) * normal.x * step(0.004, turfTall);
        positionUpdated = turfAt + vec3(-turfWay.y, 0.0, turfWay.x) * turfWide + vec3(turfLean.x, max(0.1, 1.0 - 0.25 * dot(turfLean, turfLean)), turfLean.y) * turfTall * vec3(turfUp * turfUp, turfUp, turfUp * turfUp);
        positionUpdated -= TURF_PATCH;
        // some blades yellow at the tip, some a cooler green; the drifts a shade deeper
        vec3 turfDye = mix(vec3(1.0), mix(vec3(0.74, 0.92, 0.95), vec3(1.26, 1.06, 0.66), turfQ), (0.25 + 0.4 * turfUp) * (1.0 - 0.75 * turfFar)) * (1.06 - 0.22 * turfDrift + 0.2 * (turfR - 0.5) * (1.0 - turfFar));
        turfDye *= turfHere.rgb * turfHere.rgb;
        turfDye *= mix(vec3(1.0), turfTrod.rgb * turfTrod.rgb, turfTrod.a * 0.8);
        vTurf = vec4(turfDye, mix(turfUp, 0.62, turfFar * 0.85));
        #endif`,
      CUSTOM_VERTEX_UPDATE_NORMAL: `
        #ifdef TURF_BLOOM
        normalUpdated = bloomFace;
        #else
        // a hillside's blades take the lamp as the hillside does
        vec2 turfFall = turfRoll.x > 0.5 ? (textureLod(turfFalls, turfUv, 0.0).rg - 0.5) * ${(2 * FALLS).toFixed(1)} : vec2(0.0);
        normalUpdated = normalize(vec3(turfWay.x * 0.42 + turfLean.x * 0.3 + turfFall.x * (1.0 + turfFar), 1.0 + turfFar, turfWay.y * 0.42 + turfLean.y * 0.3 + turfFall.y * (1.0 + turfFar)));
        #endif`,
    };
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: "varying vec4 vTurf;",
      CUSTOM_FRAGMENT_UPDATE_ALPHA: `
        alpha = 1.0;
        #ifdef TURF_BLOOM
        surfaceAlbedo = vTurf.a > 1.5 ? vec3(0.1, 0.24, 0.03) : vTurf.a < 0.36 ? vec3(0.86, 0.45, 0.02) : vTurf.rgb * (0.72 + 0.3 * vTurf.a);
        #else
        // dark at the foot, where its neighbours hide the sky
        surfaceAlbedo = vTurf.rgb * mix(0.4, 1.14, smoothstep(0.0, 0.9, vTurf.a));
        #endif`,
      // looking toward the lamp, the light comes through the blades and the petals
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
        finalDiffuse *= 1.0 + 1.1 * min(vTurf.a, 1.0) * pow(clamp(dot(-viewDirectionW, turfLamp.xyz), 0.0, 1.0), 2.0);`,
    };
  }
}

interface Patch { x: number; z: number; y: number; r: number }

export class Grass {
  /** The three drawings of the grass, then the flowers */
  private readonly _meshes: Mesh[] = [];
  private readonly _buffers: Float32Array[] = [];
  private readonly _plugins: GrassPlugin[] = [];
  private readonly _planes = Array.from({ length: 6 }, () => new Plane(0, 0, 0, 0));
  private readonly _bare: RawTexture;
  private readonly _onDraw: Observer<Camera> | null;
  private _floor: Floor | null = null;
  private _patches: Patch[] = [];
  private readonly _view = new Float32Array(17);
  private readonly _eye = { x: 0, y: 0, z: 0, pixel: 0.001 };
  private _next = 0;
  /** Off on a card that cannot draw it (render/pace.ts) */
  shown = true;
  /** How many patches of each drawing were drawn last (the probes read it) */
  readonly drawn = [0, 0, 0, 0];

  constructor(private readonly _scene: Scene) {
    this._bare = RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, _scene, false, false, Texture.NEAREST_SAMPLINGMODE);
    withOwnRandom(() => this._build(), seededRandom(0x6a55));
    // which patches the eye sees is settled as the frame is drawn, once the camera stands where it will be drawn from
    this._onDraw = _scene.onBeforeCameraRenderObservable.add((camera) => this._look(camera));
  }

  private _material(name: string, bloom: boolean): PBRMetallicRoughnessMaterial {
    const mat = new PBRMetallicRoughnessMaterial(name, this._scene);
    mat.baseColor = Color3.White();
    mat.roughness = bloom ? 0.6 : 0.9;
    mat.metallic = 0;
    mat.backFaceCulling = false;
    this._plugins.push(new GrassPlugin(mat, () => this._eye, bloom));
    return mat;
  }

  private _mesh(name: string, mat: PBRMetallicRoughnessMaterial, p: number[], n: number[], i: number[]): void {
    const mesh = new Mesh(name, this._scene), data = new VertexData();
    data.positions = p; data.normals = n; data.indices = i;
    data.applyToMesh(mesh);
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.doNotSyncBoundingInfo = true;
    mesh.setEnabled(false);
    this._scene.getGlowLayerByName("glow")?.addExcludedMesh(mesh);
    this._meshes.push(mesh);
    this._buffers.push(new Float32Array(0));
  }

  private _build(): void {
    const mat = this._material("standingGrass", false);
    const rand = seededRandom(0x9a55b1), G = GRASS, tufts = Math.round((G.patch * G.patch * G.blades) / 5);
    // blades in tufts of five, leaning out from their middle; each blade's rank is its own, so a tuft thins and never vanishes at once
    const blades: { x: number; z: number; way: number; rank: number }[] = [];
    for (let t = 0; t < tufts; t++) {
      const cx = rand() * G.patch, cz = rand() * G.patch, turn = rand() * 6.283;
      for (let k = 0; k < 5; k++) {
        const way = turn + (k / 5) * 6.283 + (rand() - 0.5) * 0.9, r = 0.015 + rand() * 0.11;
        blades.push({ x: cx + Math.cos(way) * r, z: cz + Math.sin(way) * r, way, rank: rand() });
      }
    }
    SHARES.forEach((share, level) => {
      const p: number[] = [], n: number[] = [], i: number[] = [];
      // up close a blade bends in two; further off it is one triangle
      const rows = level === 0 ? [0, 0.5] : [0];
      for (const b of blades) {
        if (b.rank > share) continue;
        const base = p.length / 3;
        for (const up of rows) for (const side of [-0.5, 0.5]) { p.push(b.x, up, b.z); n.push(side, b.rank, b.way); }
        p.push(b.x, 1, b.z); n.push(0, b.rank, b.way);
        for (let r = 0; r + 1 < rows.length; r++) i.push(base + r * 2, base + r * 2 + 1, base + r * 2 + 2, base + r * 2 + 1, base + r * 2 + 3, base + r * 2 + 2);
        const top = base + (rows.length - 1) * 2;
        i.push(top, top + 1, top + 2);
      }
      this._mesh(`standingGrass_${level}`, mat, p, n, i);
    });
    // the flowers: seven round petals and a stalk each
    const p: number[] = [], n: number[] = [], i: number[] = [];
    for (let f = 0; f < FLOWERS.per; f++) {
      const x = 0.1 + rand() * (G.patch - 0.2), z = 0.1 + rand() * (G.patch - 0.2), rank = rand(), turn = rand() * 6.283, base = p.length / 3;
      const put = (up: number, px: number, pz: number) => { p.push(x, up, z); n.push(px, rank, pz); };
      put(0, 9.5, 0); put(0, 10.5, 0); put(1, 10, 0);
      i.push(base, base + 1, base + 2);
      put(1, 0, 0);
      const petals = 7, rim: [number, number][] = [[0, 0.4], [0.24, 0.95], [0.5, 1], [0.76, 0.95]];
      for (let k = 0; k < petals; k++) for (const [t, r] of rim) { const a = turn + ((k + t) / petals) * 6.283; put(1, Math.cos(a) * r, Math.sin(a) * r); }
      const count = petals * rim.length;
      for (let k = 0; k < count; k++) i.push(base + 3, base + 4 + k, base + 4 + ((k + 1) % count));
    }
    this._mesh("standingFlowers", this._material("standingFlowers", true), p, n, i);
    markStatic(this._meshes);
  }

  /** The lawns of a set that has just been built; null takes the grass away */
  private _plant(floor: Floor | null): void {
    this._floor = floor;
    this._patches = [];
    this._view.fill(0);
    const [first] = this._plugins;
    first.map?.dispose();
    first.heights?.dispose();
    first.falls?.dispose();
    for (const plugin of this._plugins) { plugin.map = plugin.heights = plugin.falls = null; plugin.gusts.length = 0; }
    if (!floor) return;
    const { nx, nz, kind, rgb, turf, y } = floor, data = new Uint8Array(nx * nz * 4);
    // the lawn runs out toward its edges: a blade there is shorter by what is not lawn round it, so paths, lines and flagstones keep their edge
    const row = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0, o = j * nx; i < nx; i++, o++) {
      let s = 0;
      for (let d = -2; d <= 2; d++) { const q = i + d; if (q >= 0 && q < nx && kind[o + d] === GROUND.grass) s++; }
      row[o] = s;
    }
    let any = false;
    for (let j = 0; j < nz; j++) for (let i = 0, o = j * nx; i < nx; i++, o++) {
      data[o * 4] = rgb[o * 3]; data[o * 4 + 1] = rgb[o * 3 + 1]; data[o * 4 + 2] = rgb[o * 3 + 2];
      if (kind[o] !== GROUND.grass) continue;
      let s = 0;
      for (let d = -2; d <= 2; d++) if (j + d >= 0 && j + d < nz) s += row[o + d * nx];
      const k = Math.max(0, Math.min(1, (s / 25 - 0.3) / 0.6));
      data[o * 4 + 3] = Math.round(turf[o] * k);
      any = true;
    }
    if (!any) return;
    const span = Math.round(GRASS.patch * FLOOR.res);
    for (let pj = 0; pj * span < nz; pj++) for (let pi = 0; pi * span < nx; pi++) {
      let lo = Infinity, hi = -Infinity;
      for (let j = pj * span; j < Math.min(nz, (pj + 1) * span); j += 2) for (let i = pi * span; i < Math.min(nx, (pi + 1) * span); i += 2) {
        const o = j * nx + i;
        if (!data[o * 4 + 3]) continue;
        if (y[o] < lo) lo = y[o];
        if (y[o] > hi) hi = y[o];
      }
      if (hi < lo) continue;
      const half = GRASS.patch / 2;
      this._patches.push({ x: pi * GRASS.patch - FLOOR.halfX, z: pj * GRASS.patch - FLOOR.halfZ, y: (lo + hi) / 2, r: Math.hypot(half, half, (hi - lo) / 2) + 0.8 });
    }
    withOwnRandom(() => {
      const map = RawTexture.CreateRGBATexture(data, nx, nz, this._scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
      const heights = RawTexture.CreateRTexture(y, nx, nz, this._scene, false, false, Texture.NEAREST_SAMPLINGMODE, Constants.TEXTURETYPE_FLOAT);
      const falls = floor.grid ? this._slopes(floor) : null;
      for (const t of [map, heights, falls]) if (t) t.wrapU = t.wrapV = Texture.CLAMP_ADDRESSMODE;
      for (const plugin of this._plugins) { plugin.map = map; plugin.heights = heights; plugin.falls = falls; plugin.flowers = floor.flowers; }
      this._meshes.forEach((mesh, k) => {
        this._buffers[k] = new Float32Array(this._patches.length * 16);
        mesh.thinInstanceSetBuffer("matrix", this._buffers[k], 16, false);
        mesh.thinInstanceCount = 0;
      });
    }, seededRandom(0x6a56));
  }

  /** How the ground falls away over the plan, a metre to a cell: toward x in red and toward z in green, level at a half */
  private _slopes(floor: Floor): RawTexture {
    const nx = FLOOR.halfX * 2, nz = FLOOR.halfZ * 2, data = new Uint8Array(nx * nz * 4), h = floor.height;
    const say = (fall: number): number => Math.round((Math.max(-1, Math.min(1, (fall * floor.shade) / FALLS)) * 0.5 + 0.5) * 254);
    for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++, o += 4) {
      const x = i + 0.5 - FLOOR.halfX, z = j + 0.5 - FLOOR.halfZ;
      data[o] = say((h(x - 0.8, z) - h(x + 0.8, z)) / 1.6);
      data[o + 1] = say((h(x, z - 0.8) - h(x, z + 0.8)) / 1.6);
    }
    return RawTexture.CreateRGBATexture(data, nx, nz, this._scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
  }

  /** A blast goes off at (x, z), `r` m wide: its wind runs out through the grass */
  gust(x: number, z: number, r: number, at: number): void {
    for (const plugin of this._plugins) plugin.gusts[this._next] = { x, z, r, at };
    this._next = (this._next + 1) % 3;
  }

  /** Once a drawn frame, before it. `marks`: where the battle has pressed the ground, null for none. */
  sync(now: number, marks: BaseTexture | null): void {
    const floor = floorNow();
    if (floor !== this._floor) this._plant(floor);
    for (const plugin of this._plugins) { plugin.now = now; plugin.marks = marks ?? this._bare; plugin.marked = marks ? 1 : 0; }
  }

  /** Which patches this camera sees, and how close */
  private _look(camera: Camera): void {
    if (!this._patches.length || !this.shown) { this._view.fill(0); for (const mesh of this._meshes) if (mesh.isEnabled()) mesh.setEnabled(false); return; }
    const eye = camera.globalPosition, view = this._scene.getTransformMatrix(), pixel = (2 * Math.tan(camera.fov / 2)) / this._scene.getEngine().getRenderHeight();
    let moved = this._view[16] !== Math.fround(pixel);
    for (let k = 0; k < 16; k++) if (this._view[k] !== Math.fround(view.m[k])) moved = true;
    if (!moved) return;
    this._view.set(view.m as unknown as ArrayLike<number>);
    this._view[16] = pixel;
    this._eye.x = eye.x; this._eye.y = eye.y; this._eye.z = eye.z; this._eye.pixel = pixel;
    Frustum.GetPlanesToRef(view, this._planes);
    const half = GRASS.patch / 2, far = SHARES.map(reachOf);
    this.drawn.fill(0);
    for (const p of this._patches) {
      const cx = p.x + half, cz = p.z + half;
      let seen = true;
      for (const plane of this._planes) if (plane.normal.x * cx + plane.normal.y * p.y + plane.normal.z * cz + plane.d < -p.r - 1) { seen = false; break; }
      if (!seen) continue;
      const near = Math.max(0, Math.hypot(cx - eye.x, p.y - eye.y, cz - eye.z) - p.r);
      this._stand(near >= far[2] ? 2 : near >= far[1] ? 1 : 0, p);
      if (near < FLOWERS.far && this._plugins[1].flowers > 0) this._stand(3, p);
    }
    this._meshes.forEach((mesh, k) => {
      const n = this.drawn[k];
      if (mesh.isEnabled() !== n > 0) mesh.setEnabled(n > 0);
      if (!n) return;
      mesh.thinInstanceCount = n;
      mesh.thinInstanceBufferUpdated("matrix");
    });
  }

  /** One more patch in one of the drawings */
  private _stand(level: number, p: Patch): void {
    const o = this.drawn[level]++ * 16, m = this._buffers[level];
    m[o] = m[o + 5] = m[o + 10] = m[o + 15] = 1;
    m[o + 12] = p.x; m[o + 13] = 0; m[o + 14] = p.z;
  }

  dispose(): void {
    if (this._onDraw) this._scene.onBeforeCameraRenderObservable.remove(this._onDraw);
    this._plant(null);
    for (const mesh of this._meshes) mesh.dispose(false, true);
    this._bare.dispose();
  }
}
