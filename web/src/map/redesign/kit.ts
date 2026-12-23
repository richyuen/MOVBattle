/// <reference types="vite/client" />
// Map art styles (map redesign pilot, December 2026). A style redraws a map's scenery and keeps its layout: the map's own builder still runs and
// returns every zone, obstacle, hazard and height the battle uses, its meshes are hidden, and the style's design draws new scenery over the same
// layout. So a style can never change a battle. The carved relief is the default; `?mapart=<file in styles/>` picks another (`wood`), `?mapart=none` the old look.
// (One thing of a battle a style may shape: how high the ground stands. See `MapStyle.grounds`.)
import { Color3, Mesh, MeshBuilder, NullEngine, Vector3, VertexData, type AbstractMesh, type LinesMesh, type Scene } from "@babylonjs/core";
import type { MapBuildResult } from "../mapBuilder";
import type { RuntimeUnit } from "../../units/runtimeUnit";
import { drape, groundHeightAt, markStatic, type HeightField } from "../terrain";
import { amendFloor, beginFloor, endFloor } from "../../render/floor";
import relief from "./styles/relief";

/** What a map design gets: the scene, the layout it must keep, and the old build's meshes (already hidden; a design may read their shapes). */
export interface MapSetContext {
  scene: Scene;
  /** The map's key without the `map.` prefix (`medieval_1`) */
  mapId: string;
  layout: Readonly<MapBuildResult>;
  /** The layout's ground height; 0 everywhere on a flat map */
  height: HeightField;
  old: readonly AbstractMesh[];
}

export interface MapDesign {
  /** Builds the scenery; returns what undoes its changes to the scene's sky, fog and lights (its meshes and materials are disposed for it). */
  build(ctx: MapSetContext): (() => void) | void;
}

/** What the design of a level's own pieces gets (campaign/stagePresentation.ts says what they are and how high the ground is with them) */
export interface LevelContext {
  scene: Scene;
  /** The ground as the level has it, its own hill or stair and all */
  height: HeightField;
  /** The map's, without them */
  base: HeightField;
  /** Its men where they start; the player's are not there yet */
  units: readonly RuntimeUnit[];
}

/** Draws what a level stands on its map besides the set (its meshes and materials are disposed for it); returns what undoes anything else it did there */
export type LevelDesign = (ctx: LevelContext) => void | (() => void);

export interface MapStyle {
  name: string;
  maps: Record<string, MapDesign>;
  /** By the level's id (`dynasty.samurai`): a cave, a hill, a stair of its own, drawn the style's way. A level without one keeps the old look's. */
  levels?: Record<string, LevelDesign>;
  /**
   * The ground some of its maps stand on, where that is not the layout's own: gentle hills on a map that was flat. Heights are drawn only (map/terrain.ts)
   * but for the fallen, who lie and slide on what is drawn, so whoever fights the battle must stand on the same ground: the worker, which draws nothing, is
   * told whose by `?ground=<style>` (main.ts `startBattleWorker`).
   */
  grounds?: Record<string, HeightField>;
}

// The carved relief (`styles/relief.ts`) by default; `?mapart=<file in styles/>` picks another, `?mapart=none` draws the old look on its own flat ground
const asked = (what: string): string | null => typeof location === "undefined" ? null : new URLSearchParams(location.search).get(what);
const styleId = typeof location === "undefined" ? null : asked("mapart") ?? "relief", groundId = asked("ground") ?? styleId;
let active: MapStyle | null = styleId === "relief" ? relief : null;
let grounds = (groundId === "relief" && relief.grounds) || {};
// Every other look is a file of its own, fetched when the address asks for it: no one else pays for a set they will not see
const others = import.meta.glob<{ default: MapStyle }>(["./styles/*.ts", "!./styles/relief.ts"]);
const fetched = (id: string | null, then: (style: MapStyle) => void) => { const file = id ? others[`./styles/${id}.ts`] : undefined; return file ? file().then((of) => then(of.default)) : null; };
const look = fetched(styleId, (style) => { active = style; }), land = fetched(groundId, (style) => { grounds = style.grounds ?? {}; });
/** Another look than the game's own is on its way: settles once it is here, and the map that stands has to be put up again (main.ts). Null when there is none. */
export const mapArtComing: Promise<unknown> | null = look || land ? Promise.all([look, land]) : null;

/** The active map style's name (of one still on its way too), or null for the old look */
export function mapArtName(): string | null {
  return active?.name ?? (look ? styleId : null);
}

let scenerySeed = 0x5ce7e;
/** Mulberry32: the scenery's own random numbers (only Babylon's ids draw from it; designs use set.ts `hash`) */
function sceneryRandom(): number {
  scenerySeed = (scenerySeed + 0x6d2b79f5) | 0;
  let t = Math.imul(scenerySeed ^ (scenerySeed >>> 15), 1 | scenerySeed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

let lastStats: { map: string; meshes: number; triangles: number } | null = null;
/** What the last dressed map's design drew: enabled meshes (about the draw calls) and triangles, thin instances counted */
export function sceneryStats() {
  return lastStats;
}

/** The placement guides, by name: they stay when a map is dressed, and setPlacementGuidesVisible() (mapBuilder.ts) shows them in placement */
export const GUIDES = /^(border$|zone_overlay_|campaign_zone_)/;

let unseen = false;
/**
 * True while a map is built that no one will look at: one a design is about to cover, or any where nothing is drawn (the battle's worker). Its builder
 * may then leave out work that only shows, as long as it still makes every mesh it would: each new one draws from the battle's random numbers.
 */
export const mapUnseen = (): boolean => unseen;

/**
 * A shape on a map no one will look at: of all its corners the six that lie farthest out, with whatever was known of them. How large it is and where it ends,
 * which is all a builder reads back of its shapes, stays as it was, and the card is spared the rest: a third of the time a map took to be put up went on it.
 */
function outermost(shape: VertexData): VertexData {
  const p = shape.positions, n = p ? p.length / 3 : 0;
  // (a box has 24, and is not worth the looking)
  if (!p || n <= 32) return shape;
  const far = [0, 0, 0, 0, 0, 0];
  for (let k = 1; k < n; k++) for (let a = 0; a < 3; a++) {
    const v = p[k * 3 + a];
    if (v < p[far[a] * 3 + a]) far[a] = k;
    if (v > p[far[a + 3] * 3 + a]) far[a + 3] = k;
  }
  const few = new VertexData(), from = shape as unknown as Record<string, ArrayLike<number> | undefined>, to = few as unknown as Record<string, number[]>;
  // (positions, normals, uvs, colours and so on: so many numbers to a corner)
  for (const kind in shape) {
    const all = from[kind], each = all?.length ? all.length / n : 0;
    if (kind === "indices" || !all || !each || !Number.isInteger(each) || typeof all[0] !== "number") continue;
    const kept: number[] = (to[kind] = []);
    for (const k of far) for (let j = 0; j < each; j++) kept.push(all[k * each + j]);
  }
  few.indices = [0, 1, 2, 3, 4, 5];
  return few;
}

/** Builds a map, and when the active style has a design for it, hides the build's meshes and draws the design over the same layout. */
export function dressMap(scene: Scene, mapId: string, build: () => MapBuildResult): MapBuildResult {
  const design = active?.maps[mapId];
  const prior = new Set(scene.meshes);
  let layout: MapBuildResult;
  // (nor one that stands only until the look asked for has come)
  unseen = !!design || (!!look && !active) || scene.getEngine() instanceof NullEngine;
  const lay = VertexData.prototype.applyToMesh;
  if (unseen) VertexData.prototype.applyToMesh = function (this: VertexData, mesh, updatable) { return lay.call(GUIDES.test(mesh.name) ? this : outermost(this), mesh, updatable); };
  try { layout = build(); } finally { unseen = false; VertexData.prototype.applyToMesh = lay; }
  const own = grounds[mapId] as HeightField | undefined;
  if (own) layout = { ...layout, height: own };
  if (!design) return layout;
  const old = scene.meshes.filter((mesh) => !prior.has(mesh) && !GUIDES.test(mesh.name));
  for (const mesh of old) {
    mesh.setEnabled(false);
    mesh.isPickable = false;
    // the scene asks hidden meshes too whether they are ready, and has their shaders built to find out: a dozen that nothing draws
    mesh.isReady = () => true;
  }
  const field = layout.height;
  // Babylon names every new geometry with a random GUID (32 Math.random calls each), and the battle draws from Math.random too: while the design
  // builds, Math.random is a generator of its own, so the scenery's meshes never shift the battle's random numbers
  const battleRandom = Math.random;
  Math.random = sceneryRandom;
  const beforeDesign = new Set(scene.meshes);
  let undo: (() => void) | void, lift: () => void;
  beginFloor(field ?? (() => 0));
  try {
    if (own) for (const mesh of scene.meshes) if (!prior.has(mesh) && GUIDES.test(mesh.name) && mesh instanceof Mesh) drape(mesh, own);
    undo = design.build({ scene, mapId, layout, height: field ?? (() => 0), old });
  } finally {
    Math.random = battleRandom;
    lift = endFloor();
  }
  let triangles = 0, meshes = 0;
  for (const mesh of scene.meshes) {
    if (beforeDesign.has(mesh) || !mesh.isEnabled()) continue;
    meshes++;
    triangles += (mesh.getTotalIndices() / 3) * Math.max(1, (mesh as { thinInstanceCount?: number }).thinInstanceCount ?? 1);
  }
  lastStats = { map: mapId, meshes, triangles: Math.round(triangles) };
  return {
    ...layout,
    dispose: () => {
      lift();
      undo?.();
      layout.dispose?.();
    },
  };
}

/**
 * Stands a level's own pieces on its map (`put`, the old look's), and where the active style draws that level's its own way hides those and has the style's
 * drawn instead, over the same ground. Returns what takes the style's away again.
 */
export function dressLevel(scene: Scene, level: string, units: readonly RuntimeUnit[], base: HeightField | null, put: () => void): () => void {
  const prior = new Set(scene.meshes);
  put();
  const design = active?.levels?.[level];
  if (!design) return () => {};
  for (const mesh of scene.meshes) if (!prior.has(mesh)) { mesh.setEnabled(false); mesh.isReady = () => true; }
  const meshes = new Set(scene.meshes), materials = new Set(scene.materials), battleRandom = Math.random;
  let lift: () => void, undo: void | (() => void);
  Math.random = sceneryRandom;
  amendFloor(groundHeightAt);
  try {
    undo = design({ scene, height: groundHeightAt, base: base ?? (() => 0), units });
  } finally {
    Math.random = battleRandom;
    lift = endFloor();
  }
  const drawn = scene.meshes.filter((mesh) => !meshes.has(mesh)), painted = scene.materials.filter((material) => !materials.has(material));
  markStatic(drawn);
  return () => {
    lift();
    undo?.();
    for (const mesh of drawn) if (!mesh.isDisposed()) mesh.dispose();
    for (const material of painted) material.dispose(true, true);
  };
}

/**
 * The layout drawn over the scenery, for the loop's top-down plan shot: obstacles magenta, hazards cyan, placement zones yellow, each at the
 * ground height and drawn over everything. Returns what removes it.
 */
export function layoutOverlay(scene: Scene, layout: MapBuildResult): () => void {
  const lift = (x: number, z: number) => (layout.height?.(x, z) ?? 0) + 0.3;
  const lines: Vector3[][] = [], colors: Color3[] = [];
  const ring = (x: number, z: number, r: number) => Array.from({ length: 25 }, (_, j) => {
    const a = (j / 24) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    return new Vector3(px, lift(px, pz), pz);
  });
  const rect = (x: number, z: number, hx: number, hz: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => {
    const px = x + a * hx, pz = z + b * hz;
    return new Vector3(px, lift(px, pz), pz);
  });
  const add = (shape: { center: Vector3 } & ({ radius: number } | { halfX: number; halfZ: number }), c: Color3) => {
    lines.push("radius" in shape ? ring(shape.center.x, shape.center.z, shape.radius) : rect(shape.center.x, shape.center.z, shape.halfX, shape.halfZ));
    colors.push(c);
  };
  for (const o of layout.obstacles) add(o, new Color3(1, 0, 1));
  for (const h of layout.hazards) add(h, new Color3(0, 1, 1));
  for (const z of layout.placementZones ?? layout.zones) add({ center: z.center, halfX: z.size.x / 2, halfZ: z.size.z / 2 }, new Color3(1, 1, 0));
  const meshes: LinesMesh[] = lines.map((points, k) => {
    const m = MeshBuilder.CreateLines(`layoutOverlay${k}`, { points }, scene);
    m.color = colors[k];
    m.isPickable = false;
    m.renderingGroupId = 3;
    return m;
  });
  scene.setRenderingAutoClearDepthStencil(3, true, true, true);
  return () => { for (const m of meshes) m.dispose(); };
}
