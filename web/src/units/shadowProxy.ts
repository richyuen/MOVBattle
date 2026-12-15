import { Bone, Matrix, Mesh, Quaternion, Skeleton, StandardMaterial, Vector3, VertexBuffer, VertexData, type AbstractMesh, type Material, type Scene, type ShadowGenerator, type TransformNode } from "@babylonjs/core";
import { withOwnRandom } from "../physics/random";

// A unit is drawn as forty-odd separate pieces, and the sun's four shadow maps drew every one of them again each frame: with 32 units that was
// some 6,000 draw calls and nearly half the frame. Here a unit's shadow casters are joined into one mesh that only the shadow maps draw. Each
// piece keeps its own vertices and is carried by a bone that is given that piece's world matrix every frame, so the shadow is the one the
// pieces themselves threw, whatever moves them (animation, a ragdoll, the terrain lift, the drawn weapon's follow).

/** Bones in one proxy when the bone matrices cannot ride in a texture (WebGL 1): they are uniforms then, and few */
const BONES_WITHOUT_TEXTURE = 40;
const BONES = 240;

/**
 * A skeleton's own matrix buffer, sixteen floats a bone. The proxies and batches write each piece's world matrix straight into it and send it
 * to the GPU themselves: going through the bones (a local matrix each, marked dirty, multiplied out again by the skeleton) cost as much as
 * the drawing it saved. Nothing else moves these bones, so the skeleton never recomputes over what was written.
 */
export function boneBuffer(skeleton: Skeleton): { m: Float32Array; send(): void } {
  skeleton.prepare(true);
  const s = skeleton as unknown as { _transformMatrices: Float32Array; _transformMatrixTexture: { update(data: Float32Array): void } | null };
  return { m: s._transformMatrices, send: () => s._transformMatrixTexture?.update(s._transformMatrices) };
}

interface Proxy {
  mesh: Mesh;
  skeleton: Skeleton;
  bones: { m: Float32Array; send(): void };
  sources: Mesh[];
  /** Whether each source threw a shadow last frame: a bone is only rewritten to nothing once */
  cast: boolean[];
}

interface Owned {
  owner: TransformNode;
  proxies: Proxy[];
  /** Casters that could not be joined (skinned, instanced, alpha tested): left in the shadow maps' list as themselves */
  loose: AbstractMesh[];
  /** How far from the owner's root a piece reaches, for the proxy's bounds */
  reach: number;
}

/** Whether a pass draws this mesh's triangles with the winding turned over (shadowGenerator.js _renderSubMeshForShadowMap) */
export function reversed(material: Material, mesh: Mesh): boolean {
  let side = (material as unknown as { _getEffectiveOrientation(m: Mesh): number })._getEffectiveOrientation(mesh);
  if ((mesh as unknown as { _getWorldMatrixDeterminant(): number })._getWorldMatrixDeterminant() < 0) side = side === 0 ? 1 : 0;
  return side === 0;
}

/**
 * A mesh's normals are sent through the inverse transpose only while one of its ancestors is scaled unevenly, and each change of that state
 * drops its shader lookups in every pass. A unit's arms stretch and settle all battle long, so its pieces flipped back and forth several
 * times a second. Pinned on, the normals are right either way and nothing is looked up again.
 */
export function pinNonUniformScaling(mesh: AbstractMesh): void {
  const m = mesh as unknown as { _nonUniformScaling: boolean; _updateNonUniformScalingState(value: boolean): boolean; _markSubMeshesAsMiscDirty(): void };
  if (!m._nonUniformScaling) {
    m._nonUniformScaling = true;
    m._markSubMeshesAsMiscDirty();
  }
  m._updateNonUniformScalingState = () => false;
}

const TURN = new Quaternion();
interface Kept { frame: number; world: Float32Array; local: Matrix; from: Float64Array }
/**
 * A unit piece's world matrix, written into a batch's or a shadow proxy's bones. A piece is nearly always a plain child of a joint that never
 * moves under it, so its own matrix is kept and only multiplied by the joint's world each frame, once for both callers; Babylon's own way
 * composes it afresh (and brings the piece's bounds and caches up to date) for each of a unit's forty-odd pieces. A piece with a pivot, a
 * billboard or no parent goes Babylon's way. The piece's own world matrix is left for Babylon to work out whenever something asks for it.
 * `plain` (?piecematrix=0) takes Babylon's for every piece.
 */
export function pieceWorld(src: Mesh, out: Float32Array, at: number, frame: number): void {
  const own = src as unknown as { _usePivotMatrix?: boolean; _postMultiplyPivotMatrix?: boolean; _pieceWorld?: Kept };
  const parent = src.parent;
  if (pieceWorld.plain || !parent || src.billboardMode !== 0 || own._usePivotMatrix || own._postMultiplyPivotMatrix || src.infiniteDistance || src.scalingDeterminant !== 1 || src.isWorldMatrixFrozen) {
    src.getWorldMatrix().copyToArray(out, at);
    return;
  }
  const kept = (own._pieceWorld ??= { frame: -1, world: new Float32Array(16), local: new Matrix(), from: new Float64Array(10).fill(NaN) });
  if (kept.frame !== frame) {
    kept.frame = frame;
    const pos = src.position, scale = src.scaling, quat = src.rotationQuaternion, rot = src.rotation, from = kept.from;
    const a = quat ? quat.x : rot.x, b = quat ? quat.y : rot.y, c = quat ? quat.z : rot.z, d = quat ? quat.w : 2;
    if (from[0] !== pos.x || from[1] !== pos.y || from[2] !== pos.z || from[3] !== scale.x || from[4] !== scale.y || from[5] !== scale.z
      || from[6] !== a || from[7] !== b || from[8] !== c || from[9] !== d) {
      from[0] = pos.x; from[1] = pos.y; from[2] = pos.z; from[3] = scale.x; from[4] = scale.y; from[5] = scale.z; from[6] = a; from[7] = b; from[8] = c; from[9] = d;
      Matrix.ComposeToRef(scale, quat ?? Quaternion.RotationYawPitchRollToRef(rot.y, rot.x, rot.z, TURN), pos, kept.local);
    }
    kept.local.multiplyToArray(parent.getWorldMatrix(), kept.world, 0);
  }
  out.set(kept.world, at);
}
pieceWorld.plain = false;

export class ShadowProxies {
  private readonly _owned = new Map<TransformNode, Owned>();
  private readonly _materials = new Map<string, StandardMaterial>();

  constructor(private readonly _scene: Scene, private readonly _generator: ShadowGenerator) {
    // After the frame's world matrices are in (every before-render pose is on the joints by then) and before the shadow maps are drawn
    _scene.onAfterActiveMeshesEvaluationObservable.add(() => this._follow());
  }

  /** Makes `casters` throw the owner's shadow: joined where they can be, as themselves where not. The owner's disposal takes the proxies with it. */
  add(owner: TransformNode, casters: AbstractMesh[]): void {
    this.release(owner);
    const owned: Owned = { owner, proxies: [], loose: [], reach: 1 };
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
    for (const p of owned.proxies) this._drop(p);
  }

  private _drop(p: Proxy): void {
    this._generator.removeShadowCaster(p.mesh, false);
    if (!p.mesh.isDisposed()) p.mesh.dispose();
    p.skeleton.dispose();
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
      const plain = mesh instanceof Mesh && mat && !mesh.skeleton && !mesh.morphTargetManager && !mesh.hasThinInstances && mesh.instances.length === 0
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
    const limit = this._scene.getEngine().getCaps().textureFloat ? BONES : BONES_WITHOUT_TEXTURE;
    for (const [material, list] of groups) {
      for (let at = 0; at < list.length; at += limit) owned.proxies.push(this._join(owned.owner, material, list.slice(at, at + limit)));
    }
  }

  private _join(owner: TransformNode, material: StandardMaterial, sources: Mesh[]): Proxy {
    const mesh = new Mesh(`shadowProxy:${owner.name}`, this._scene);
    const skeleton = new Skeleton(mesh.name, mesh.name, this._scene);
    const positions: number[] = [], normals: number[] = [], indices: number[] = [], bones: number[] = [], weights: number[] = [];
    mesh.material = material;
    const turned = reversed(material, mesh);
    sources.forEach((src, bone) => {
      new Bone(`b${bone}`, skeleton, null, Matrix.Identity());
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
    mesh.skeleton = skeleton;
    mesh.numBoneInfluencers = 1;
    // Only the shadow maps draw it: their list is not checked against a camera's layers (the old look's hidden meshes are kept out of it for that reason)
    mesh.layerMask = 0;
    mesh.isPickable = false;
    mesh.doNotSyncBoundingInfo = true;
    mesh.freezeWorldMatrix();
    pinNonUniformScaling(mesh);
    this._generator.addShadowCaster(mesh, false);
    return { mesh, skeleton, bones: boneBuffer(skeleton), sources, cast: sources.map(() => true) };
  }

  private _follow(): void {
    const min = new Vector3(), max = new Vector3(), frame = this._scene.getFrameId();
    for (const owned of this._owned.values()) {
      const at = owned.owner.getAbsolutePosition(), r = owned.reach * 1.5;
      min.copyFromFloats(at.x - r, at.y - r, at.z - r);
      max.copyFromFloats(at.x + r, at.y + r, at.z + r);
      for (const p of owned.proxies) {
        if (p.mesh.isDisposed()) continue;
        const m = p.bones.m;
        for (let i = 0; i < p.sources.length; i++) {
          const src = p.sources[i];
          // What the shadow maps asked of the piece itself: there, switched on, shown, and solid (a see-through mesh throws none)
          const mat = src.material;
          const casts = !src.isDisposed() && src.isVisible && src.isEnabled() && !!mat && !mat.needAlphaBlendingForMesh(src);
          if (!casts && !p.cast[i]) continue;
          p.cast[i] = casts;
          if (casts) pieceWorld(src, m, i * 16, frame);
          else m.fill(0, i * 16, i * 16 + 16);
        }
        p.bones.send();
        p.mesh.getBoundingInfo().reConstruct(min, max);
      }
    }
  }
}
