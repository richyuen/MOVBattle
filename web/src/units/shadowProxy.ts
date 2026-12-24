import { Mesh, StandardMaterial, Vector3, VertexBuffer, VertexData, type AbstractMesh, type Material, type Scene, type ShadowGenerator, type TransformNode } from "@babylonjs/core";
import { withOwnRandom } from "../physics/random";
import { restWhileUndrawn } from "./drawBatch";
import { pinNonUniformScaling, reversed, type Rig, type Seat, type UnitRigs } from "./unitRig";

// A unit is drawn as forty-odd separate pieces, and the sun's four shadow maps drew every one of them again each frame: with 32 units that was
// some 6,000 draw calls and nearly half the frame. Here a unit's shadow casters are joined into one mesh that only the shadow maps draw. Each
// piece keeps its own vertices and is carried by a bone that is given that piece's world matrix every frame (unitRig.ts), so the shadow is the one
// the pieces themselves threw, whatever moves them (animation, a ragdoll, the terrain lift, the drawn weapon's follow).

interface Owned {
  owner: TransformNode;
  rig: Rig;
  proxies: Mesh[];
  seats: Seat[];
  /** Casters that could not be joined (skinned, instanced, alpha tested, or bones the card cannot take): left in the shadow maps' list as themselves */
  loose: AbstractMesh[];
  /** How far from the owner's root a piece reaches, for the proxy's bounds */
  reach: number;
}

export class ShadowProxies {
  private readonly _owned = new Map<TransformNode, Owned>();
  private readonly _materials = new Map<string, StandardMaterial>();
  private readonly _min = new Vector3();
  private readonly _max = new Vector3();

  constructor(private readonly _scene: Scene, private readonly _generator: ShadowGenerator, private readonly _rigs: UnitRigs) {
    // After the frame's world matrices are in and before the shadow maps are drawn, as the bones are (unitRig.ts)
    _scene.onAfterActiveMeshesEvaluationObservable.add(() => this._bound());
  }

  /** Makes `casters` throw the owner's shadow: joined where they can be, as themselves where not. The owner's disposal takes the proxies with it. */
  add(owner: TransformNode, casters: AbstractMesh[]): void {
    this.release(owner);
    const owned: Owned = { owner, rig: this._rigs.open(owner), proxies: [], seats: [], loose: [], reach: 1 };
    withOwnRandom(() => this._build(owned, casters));
    for (const mesh of owned.loose) this._generator.addShadowCaster(mesh, false);
    this._owned.set(owner, owned);
    owner.onDisposeObservable.addOnce(() => this.release(owner));
  }

  /** The owner throws no shadow from here on (the see-through placement ghost) */
  release(owner: TransformNode): void {
    const owned = this._owned.get(owner);
    if (!owned) return;
    this._owned.delete(owner);
    for (const mesh of owned.loose) this._generator.removeShadowCaster(mesh, false);
    for (const mesh of owned.proxies) {
      this._generator.removeShadowCaster(mesh, false);
      if (!mesh.isDisposed()) mesh.dispose();
    }
    for (const seat of owned.seats) seat.cast = -1;
    this._rigs.close(owner);
  }

  private _material(backFaceCulling: boolean, cullBackFaces: boolean): StandardMaterial {
    const key = `${backFaceCulling}:${cullBackFaces}`;
    let mat = this._materials.get(key);
    if (!mat) {
      mat = new StandardMaterial(`shadowProxy:${key}`, this._scene);
      mat.backFaceCulling = backFaceCulling;
      mat.cullBackFaces = cullBackFaces;
      this._materials.set(key, mat);
    }
    return mat;
  }

  private _build(owned: Owned, casters: AbstractMesh[]): void {
    const groups = new Map<StandardMaterial, Mesh[]>();
    owned.owner.computeWorldMatrix(true);
    const origin = owned.owner.getAbsolutePosition();
    for (const mesh of new Set(casters)) {
      const mat = mesh.material;
      const plain = this._rigs.able && mesh instanceof Mesh && mat && !mesh.skeleton && !mesh.morphTargetManager && !mesh.hasThinInstances && mesh.instances.length === 0
        && mesh.subMeshes?.length === 1 && !mat.needAlphaTesting() && !mat.shadowDepthWrapper && mesh.getTotalVertices() > 0 && mesh.getTotalIndices() > 0;
      if (!plain) { owned.loose.push(mesh); continue; }
      const group = this._material(mat.backFaceCulling, mat.cullBackFaces);
      let list = groups.get(group);
      if (!list) groups.set(group, (list = []));
      list.push(mesh as Mesh);
      mesh.computeWorldMatrix(true);
      const sphere = mesh.getBoundingInfo().boundingSphere;
      owned.reach = Math.max(owned.reach, Vector3.Distance(sphere.centerWorld, origin) + sphere.radiusWorld);
    }
    for (const [material, list] of groups) owned.proxies.push(this._join(owned, material, list));
  }

  private _join(owned: Owned, material: StandardMaterial, sources: Mesh[]): Mesh {
    const mesh = new Mesh(`shadowProxy:${owned.owner.name}`, this._scene);
    const positions: number[] = [], normals: number[] = [], indices: number[] = [], bones: number[] = [], weights: number[] = [];
    mesh.material = material;
    const turned = reversed(material, mesh);
    sources.forEach((src) => {
      const bone = owned.rig.bone(), seat = owned.rig.seat(src);
      seat.cast = bone * 16;
      owned.seats.push(seat);
      const p = src.getVerticesData(VertexBuffer.PositionKind) ?? [];
      const tris = Array.from(src.getIndices() ?? []);
      // A mirrored piece (or one whose material faces the other way) is culled the other way round: its triangles are turned over to match
      if (material.backFaceCulling && reversed(src.material!, src) !== turned) {
        for (let i = 0; i < tris.length; i += 3) { const t = tris[i + 1]; tris[i + 1] = tris[i + 2]; tris[i + 2] = t; }
      }
      let n = src.getVerticesData(VertexBuffer.NormalKind) as number[] | Float32Array | null;
      if (!n) { n = []; VertexData.ComputeNormals(p, tris, n); }
      const base = positions.length / 3;
      for (let i = 0; i < p.length; i++) { positions.push(p[i]); normals.push(n[i]); }
      for (let i = 0; i < p.length / 3; i++) { bones.push(bone, 0, 0, 0); weights.push(1, 0, 0, 0); }
      for (const i of tris) indices.push(base + i);
    });
    const data = new VertexData();
    data.positions = positions; data.normals = normals; data.indices = indices; data.matricesIndices = bones; data.matricesWeights = weights;
    data.applyToMesh(mesh);
    mesh.skeleton = owned.rig.skeleton;
    mesh.numBoneInfluencers = 1;
    // Only the shadow maps draw it: their list is not checked against a camera's layers (the old look's hidden meshes are kept out of it for that reason)
    mesh.layerMask = 0;
    mesh.isPickable = false;
    mesh.doNotSyncBoundingInfo = true;
    mesh.freezeWorldMatrix();
    pinNonUniformScaling(mesh);
    restWhileUndrawn(mesh);
    this._generator.addShadowCaster(mesh, false);
    return mesh;
  }

  private _bound(): void {
    const min = this._min, max = this._max;
    for (const owned of this._owned.values()) {
      const at = owned.owner.getAbsolutePosition(), r = owned.reach * 1.5;
      min.copyFromFloats(at.x - r, at.y - r, at.z - r);
      max.copyFromFloats(at.x + r, at.y + r, at.z + r);
      for (const mesh of owned.proxies) if (!mesh.isDisposed()) mesh.getBoundingInfo().reConstruct(min, max);
    }
  }
}
