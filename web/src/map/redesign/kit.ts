/// <reference types="vite/client" />
// Map art styles (map redesign pilot, December 2026). A style redraws a map's scenery and keeps its layout: the map's own builder still runs and
// returns every zone, obstacle, hazard and height the battle uses, its meshes are hidden, and the style's design draws new scenery over the same
// layout. So a style can never change a battle. `?mapart=<file in styles/>` picks the style; with none (the default) every map draws as before.
import type { AbstractMesh, Scene } from "@babylonjs/core";
import type { MapBuildResult } from "../mapBuilder";
import type { HeightField } from "../terrain";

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

export interface MapStyle {
  name: string;
  maps: Record<string, MapDesign>;
}

const styles = import.meta.glob<{ default: MapStyle }>("./styles/*.ts", { eager: true });
const styleId = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("mapart");
const active: MapStyle | null = (styleId && styles[`./styles/${styleId}.ts`]?.default) || null;

/** The active map style's name, or null for the old look */
export function mapArtName(): string | null {
  return active?.name ?? null;
}

/** The map keys the active style redraws */
export function mapArtIds(): string[] {
  return active ? Object.keys(active.maps) : [];
}

let scenerySeed = 0x5ce7e;
/** Mulberry32: the scenery's own random numbers (only Babylon's ids draw from it; designs use set.ts `hash`) */
function sceneryRandom(): number {
  scenerySeed = (scenerySeed + 0x6d2b79f5) | 0;
  let t = Math.imul(scenerySeed ^ (scenerySeed >>> 15), 1 | scenerySeed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// The placement guides stay: setPlacementGuidesVisible() switches them by name during placement.
const GUIDES = /^(border$|zone_overlay_|campaign_zone_)/;

/** Builds a map, and when the active style has a design for it, hides the build's meshes and draws the design over the same layout. */
export function dressMap(scene: Scene, mapId: string, build: () => MapBuildResult): MapBuildResult {
  const design = active?.maps[mapId];
  if (!design) return build();
  const prior = new Set(scene.meshes);
  const layout = build();
  const old = scene.meshes.filter((mesh) => !prior.has(mesh) && !GUIDES.test(mesh.name));
  for (const mesh of old) {
    mesh.setEnabled(false);
    mesh.isPickable = false;
  }
  const field = layout.height;
  // Babylon names every new geometry with a random GUID (32 Math.random calls each), and the battle draws from Math.random too: while the design
  // builds, Math.random is a generator of its own, so the scenery's meshes never shift the battle's random numbers
  const battleRandom = Math.random;
  Math.random = sceneryRandom;
  let undo: (() => void) | void;
  try {
    undo = design.build({ scene, mapId, layout, height: field ?? (() => 0), old });
  } finally {
    Math.random = battleRandom;
  }
  return {
    ...layout,
    dispose: () => {
      undo?.();
      layout.dispose?.();
    },
  };
}
