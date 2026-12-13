import { Material, type AbstractMesh, type Scene } from "@babylonjs/core";

// Babylon answers every change to a material that matters to its shader (a texture given, lighting switched off, culling, alpha crossing 1) by
// walking every mesh in the scene to find the ones that wear it. A battle effect builds a fresh material and sets four or five such things on it
// before any mesh wears it, and with 128 units on the field (some 25,000 meshes, most of them the old look's hidden ones) those walks were
// 40% of a frame. A material made after this is called keeps the list of its own meshes (Babylon's meshMap), and the walk goes over that list.

type Defines = { markAllAsDirty?: () => void };
interface Marked {
  getScene(): Scene;
  meshMap: Record<string, AbstractMesh | undefined> | null;
  _blockDirtyMechanism: boolean;
  _materialContext: unknown;
  _markAllSubMeshesAsDirty(func: (defines: Defines) => void): void;
}

let patched = false;

/** For a scene made with `useMaterialMeshMap: true`; a material without the list (another scene's) is walked the old way */
export function markMaterialsByOwnMeshes(): void {
  if (patched) return;
  patched = true;
  const proto = Material.prototype as unknown as Marked;
  const walkScene = proto._markAllSubMeshesAsDirty;
  proto._markAllSubMeshesAsDirty = function (this: Marked, func: (defines: Defines) => void): void {
    const scene = this.getScene();
    const map = this.meshMap;
    // The default material is worn by every mesh that names none, which no list holds
    if (!map || (scene as unknown as { _defaultMaterial?: unknown })._defaultMaterial === this) { walkScene.call(this, func); return; }
    if (scene.blockMaterialDirtyMechanism || this._blockDirtyMechanism) return;
    for (const id in map) {
      const mesh = map[id];
      // A mesh that took another material or was disposed leaves its key behind
      if (!mesh) { delete map[id]; continue; }
      if (!mesh.subMeshes) continue;
      for (const subMesh of mesh.subMeshes) {
        if ((subMesh.getMaterial() as unknown) !== this) continue;
        for (const wrapper of (subMesh as unknown as { _drawWrappers: ({ defines?: Defines; materialContext?: unknown } | undefined)[] })._drawWrappers) {
          if (!wrapper || !wrapper.defines || !wrapper.defines.markAllAsDirty) continue;
          if (this._materialContext === wrapper.materialContext) func(wrapper.defines);
        }
      }
    }
  };
}
