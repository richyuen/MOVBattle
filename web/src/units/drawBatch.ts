import { WOOD_AT } from "../render/wood";
import { Bone, Matrix, Mesh, Skeleton, Vector3, VertexBuffer, VertexData, type AbstractMesh, type Material, type Scene, type TransformNode } from "@babylonjs/core";
import { withOwnRandom } from "../physics/random";
import { boneBuffer, pieceWorld, pinNonUniformScaling, reversed } from "./shadowProxy";

// A unit is forty-odd pieces in about ten materials, and every pass that draws the scene (the picture itself, the glow layer) drew each piece
// on its own: the time went on the draw calls, not on the triangles. Here a unit's pieces that share a material are joined into one mesh in that
// same material. Each piece keeps its own vertices and rides a bone that is given the piece's world matrix every frame, so the joined mesh is
// drawn exactly where the pieces would have been, whatever moves them. The pieces themselves stay in the scene, untouched but for the layer
// they are drawn on: everything the battle reads or sets on them (shown or not, the material, the fade, the metadata, picking) still works,
// and a piece whose state stops matching its batch (a fade, a swapped material, another rendering group) is drawn as itself again until it matches.

/** A layer no camera looks at (theirs is 0x0fffffff) and not 0, which is how a design hides the old look (redesign/kit.ts) */
const JOINED_LAYER = 0x10000000;

/**
 * A mesh no camera draws (the old look under a design, on layer 0, or a piece riding its batch) was still walked by the scene every frame: its
 * level of detail looked up, its readiness checked, its world matrix and bounds brought up to date. A unit carries about 140 such meshes, and with
 * 128 units that walk was two fifths of a frame. A mesh marked here is left out of the walk while it is on one of those layers. Nothing is
 * lost: its matrix is still worked out the moment anything asks for it (getWorldMatrix, a pick, computeWorldMatrix(true) before reading its
 * bounds, which is how the battle code reads them).
 */
export function restWhileUndrawn(mesh: AbstractMesh): void {
  (mesh as Resting)._restsUndrawn = true;
}
type Resting = AbstractMesh & { _restsUndrawn?: boolean };

/**
 * A copy of a thing a unit carries (a shield let go, a safe hurled) is a thing of its own and draws itself: what it was copied from may ride its batch,
 * and the copy is then on that layer too; or a design keeps it out of sight in the hand and shows it only in flight (metadata.thrownOnly).
 */
export function drawApart(copy: TransformNode): void {
  for (const m of [copy, ...copy.getChildMeshes(false)]) if (m instanceof Mesh && (m.layerMask === JOINED_LAYER || m.metadata?.thrownOnly)) m.layerMask = 0x0fffffff;
}

/** The scene walks only the meshes a camera could draw: every mesh but the ones restWhileUndrawn marked, while they are on an undrawn layer */
export function walkOnlyDrawn(scene: Scene): void {
  const candidates = { data: [] as AbstractMesh[], length: 0 };
  scene.getActiveMeshCandidates = () => {
    const all = scene.meshes, data = candidates.data;
    let n = 0;
    for (let i = 0; i < all.length; i++) {
      const mesh = all[i] as Resting;
      if (mesh._restsUndrawn && (mesh.layerMask === 0 || mesh.layerMask === JOINED_LAYER)) continue;
      data[n++] = mesh;
    }
    data.length = n;
    candidates.length = n;
    return candidates;
  };
}
const BONES_WITHOUT_TEXTURE = 40;
const BONES = 240;

interface Piece {
  src: Mesh;
  /** The layer the piece is drawn on when it draws itself */
  layer: number;
  /** How far its vertices reach from its own origin */
  reach: number;
  joined: boolean;
  shown: boolean;
}

interface Batch {
  mesh: Mesh;
  skeleton: Skeleton;
  bones: { m: Float32Array; send(): void };
  material: Material;
  group: number;
  pieces: Piece[];
}

const KINDS = [VertexBuffer.NormalKind, VertexBuffer.ColorKind, VertexBuffer.UVKind, VertexBuffer.UV2Kind] as const;

export class DrawBatches {
  private readonly _owned = new Map<TransformNode, Batch[]>();
  /** Pieces already in a batch: a rider is a child of his mount's root, and is joined under his own */
  private readonly _taken = new WeakSet<AbstractMesh>();
  /** While set, every piece draws itself: the same frame can then be drawn both ways and compared (loop/scripts/perf/batch-diff.mjs) */
  paused = false;
  /** No piece is waiting to change sides (see _sort) */
  settled = true;
  private readonly _min = new Vector3();
  private readonly _max = new Vector3();

  constructor(private readonly _scene: Scene) {
    // Which pieces ride their batch is settled before the frame picks what to draw, so a piece that leaves its batch is drawn as itself the
    // same frame; where they are is read after, when the frame's world matrices are in
    _scene.onBeforeActiveMeshesEvaluationObservable.add(() => this._sort());
    _scene.onAfterActiveMeshesEvaluationObservable.add(() => this._follow());
  }

  /** Joins the owner's drawn pieces by material. The owner's disposal takes the batches with it. */
  add(owner: TransformNode, meshes: AbstractMesh[]): void {
    this.release(owner);
    const batches = withOwnRandom(() => this._build(owner, meshes));
    if (batches.length === 0) return;
    this._owned.set(owner, batches);
    owner.onDisposeObservable.addOnce(() => this.release(owner));
  }

  /** Every piece of the owner draws itself again */
  release(owner: TransformNode): void {
    const batches = this._owned.get(owner);
    if (!batches) return;
    this._owned.delete(owner);
    for (const b of batches) {
      for (const p of b.pieces) {
        this._taken.delete(p.src);
        if (!p.src.isDisposed() && p.src.layerMask === JOINED_LAYER) p.src.layerMask = p.layer;
      }
      if (!b.mesh.isDisposed()) b.mesh.dispose();
      b.skeleton.dispose();
    }
  }

  private _build(owner: TransformNode, meshes: AbstractMesh[]): Batch[] {
    const glow = this._scene.getGlowLayerByName?.("glow") as unknown as { hasMesh(m: AbstractMesh): boolean; addExcludedMesh(m: Mesh): void } | null;
    const groups = new Map<string, Mesh[]>();
    for (const mesh of new Set(meshes)) {
      const mat = mesh.material;
      const plain = mesh instanceof Mesh && mat && mesh.layerMask !== 0 && !this._taken.has(mesh) && !mesh.skeleton && !mesh.morphTargetManager && !mesh.hasThinInstances && mesh.instances.length === 0
        && mesh.subMeshes?.length === 1 && mesh.getTotalVertices() > 0 && mesh.getTotalIndices() > 0 && mesh.billboardMode === 0 && !mesh.infiniteDistance
        && !mesh.hasVertexAlpha && !mat.shadowDepthWrapper && !mat.needAlphaTesting() && !mat.needAlphaBlendingForMesh(mesh) && !mesh.isVertexBufferUpdatable(VertexBuffer.PositionKind)
        && !mesh.isVerticesDataPresent(VertexBuffer.TangentKind) && !mesh.edgesRenderer
        && !mesh.onBeforeRenderObservable.hasObservers() && !mesh.onBeforeDrawObservable.hasObservers() && !mesh.onAfterRenderObservable.hasObservers();
      if (!plain) continue;
      const m = mesh as Mesh;
      const key = [mat.uniqueId, m.renderingGroupId, m.receiveShadows, m.applyFog, m.useVertexColors, glow ? glow.hasMesh(m) : true,
        ...KINDS.map((kind) => m.isVerticesDataPresent(kind))].join(":");
      let list = groups.get(key);
      if (!list) groups.set(key, (list = []));
      list.push(m);
    }
    const limit = this._scene.getEngine().getCaps().textureFloat ? BONES : BONES_WITHOUT_TEXTURE;
    const batches: Batch[] = [];
    for (const list of groups.values()) {
      // One piece alone gains nothing from a bone
      if (list.length < 2) continue;
      for (let at = 0; at < list.length; at += limit) batches.push(this._join(owner, list.slice(at, at + limit), glow));
    }
    return batches;
  }

  private _join(owner: TransformNode, sources: Mesh[], glow: { hasMesh(m: AbstractMesh): boolean; addExcludedMesh(m: Mesh): void } | null): Batch {
    const first = sources[0], material = first.material!;
    const mesh = new Mesh(`drawBatch:${owner.name}`, this._scene);
    const skeleton = new Skeleton(mesh.name, mesh.name, this._scene);
    mesh.material = material;
    const turned = reversed(material, mesh);
    const has = KINDS.map((kind) => first.isVerticesDataPresent(kind));
    const positions: number[] = [], normals: number[] = [], colors: number[] = [], uvs: number[] = [], uvs2: number[] = [], indices: number[] = [], bones: number[] = [], weights: number[] = [], logs: number[] = [];
    const cut = sources.some((s) => s.isVerticesDataPresent(WOOD_AT));
    const pieces: Piece[] = [];
    sources.forEach((src, bone) => {
      new Bone(`b${bone}`, skeleton, null, Matrix.Identity());
      this._taken.add(src);
      src.computeWorldMatrix(true);
      const p = src.getVerticesData(VertexBuffer.PositionKind)!;
      const tris = Array.from(src.getIndices()!);
      // A mirrored piece is drawn with its winding turned over: its triangles are turned to match the batch, which is not mirrored
      if (reversed(material, src) !== turned) {
        for (let i = 0; i < tris.length; i += 3) { const t = tris[i + 1]; tris[i + 1] = tris[i + 2]; tris[i + 2] = t; }
      }
      const base = positions.length / 3, count = p.length / 3;
      for (let i = 0; i < p.length; i++) positions.push(p[i]);
      if (has[0]) { const n = src.getVerticesData(VertexBuffer.NormalKind)!; for (let i = 0; i < count * 3; i++) normals.push(n[i]); }
      if (has[1]) {
        const c = src.getVerticesData(VertexBuffer.ColorKind)!, size = src.getVertexBuffer(VertexBuffer.ColorKind)!.getSize();
        for (let i = 0; i < count; i++) colors.push(c[i * size], c[i * size + 1], c[i * size + 2], size > 3 ? c[i * size + 3] : 1);
      }
      if (has[2]) { const u = src.getVerticesData(VertexBuffer.UVKind)!; for (let i = 0; i < count * 2; i++) uvs.push(u[i]); }
      if (has[3]) { const u = src.getVerticesData(VertexBuffer.UV2Kind)!; for (let i = 0; i < count * 2; i++) uvs2.push(u[i]); }
      if (cut) {
        // a piece that does not say where in its log it lies is given the place the shader would give it by itself (render/wood.ts)
        const w = src.getVerticesData(WOOD_AT);
        for (let i = 0; i < count * 3; i++) logs.push(w ? w[i] : p[i] * 20 + (i % 3 === 0 ? 2.3 : i % 3 === 2 ? 1.1 : 0));
      }
      for (let i = 0; i < count; i++) { bones.push(bone, 0, 0, 0); weights.push(1, 0, 0, 0); }
      for (const i of tris) indices.push(base + i);
      const sphere = src.getBoundingInfo().boundingSphere;
      pieces.push({ src, layer: src.layerMask, reach: sphere.center.length() + sphere.radius, joined: false, shown: false });
    });
    const data = new VertexData();
    data.positions = positions; data.indices = indices; data.matricesIndices = bones; data.matricesWeights = weights;
    if (has[0]) data.normals = normals;
    if (has[1]) data.colors = colors;
    if (has[2]) data.uvs = uvs;
    if (has[3]) data.uvs2 = uvs2;
    data.applyToMesh(mesh);
    if (cut) mesh.setVerticesData(WOOD_AT, logs, false, 3);
    mesh.skeleton = skeleton;
    mesh.numBoneInfluencers = 1;
    mesh.renderingGroupId = first.renderingGroupId;
    mesh.receiveShadows = first.receiveShadows;
    mesh.applyFog = first.applyFog;
    mesh.useVertexColors = first.useVertexColors;
    mesh.isPickable = false;
    mesh.doNotSyncBoundingInfo = true;
    mesh.freezeWorldMatrix();
    pinNonUniformScaling(mesh);
    // Until its first frame gives it its pieces' bounds, wide enough to be picked for drawing wherever the owner stands
    const at = owner.getAbsolutePosition();
    mesh.getBoundingInfo().reConstruct(new Vector3(at.x - 50, at.y - 50, at.z - 50), new Vector3(at.x + 50, at.y + 50, at.z + 50));
    if (glow && !glow.hasMesh(first)) glow.addExcludedMesh(mesh);
    return { mesh, skeleton, bones: boneBuffer(skeleton), material, group: first.renderingGroupId, pieces };
  }

  private _sort(): void {
    this.settled = true;
    for (const batches of this._owned.values()) {
      for (const b of batches) {
        let any = false;
        let batchReady: boolean | undefined;
        for (const p of b.pieces) {
          const src = p.src;
          if (src.isDisposed()) { p.joined = false; p.shown = false; continue; }
          // Someone else moved the piece to another layer (a design hiding it, say): that is its own layer from here on
          if (src.layerMask !== (p.joined ? JOINED_LAYER : p.layer)) { p.layer = src.layerMask; }
          const want = !this.paused && src.material === b.material && src.visibility === 1 && src.renderingGroupId === b.group && p.layer !== 0 && p.layer !== JOINED_LAYER
            && !src.renderOutline && !src.renderOverlay && !src.showBoundingBox;
          if (want !== p.joined) {
            // A piece changes sides only when the side it goes to can draw it: the first time a shader is needed it is still compiling for a few
            // frames, and a piece that had never drawn itself (or a batch new this session) would be missing for as long. Until then it is drawn
            // as it was, which is what Babylon does for a lone mesh whose shader changes. A piece hidden on layer 0 has nothing to wait for.
            const ready = want ? (batchReady ??= !b.mesh.isDisposed() && b.mesh.isReady(true)) : p.layer === 0 || src.isReady(true);
            if (ready) p.joined = want; else this.settled = false;
          }
          src.layerMask = p.joined ? JOINED_LAYER : p.layer;
          p.shown = p.joined && src.isVisible && src.isEnabled();
          any ||= p.shown;
        }
        if (!b.mesh.isDisposed()) b.mesh.isVisible = any;
      }
    }
  }

  private _follow(): void {
    const min = this._min, max = this._max, frame = this._scene.getFrameId();
    for (const batches of this._owned.values()) {
      for (const b of batches) {
        if (b.mesh.isDisposed()) continue;
        const buffer = b.bones.m;
        let any = false;
        min.setAll(Infinity); max.setAll(-Infinity);
        for (let i = 0; i < b.pieces.length; i++) {
          const p = b.pieces[i];
          if (!p.shown) { buffer.fill(0, i * 16, i * 16 + 16); continue; }
          const o = i * 16;
          pieceWorld(p.src, buffer, o, frame);
          // Twice the reach covers a piece stretched to double
          const r = p.reach * 2, x = buffer[o + 12], y = buffer[o + 13], z = buffer[o + 14];
          min.x = Math.min(min.x, x - r); min.y = Math.min(min.y, y - r); min.z = Math.min(min.z, z - r);
          max.x = Math.max(max.x, x + r); max.y = Math.max(max.y, y + r); max.z = Math.max(max.z, z + r);
          any = true;
        }
        b.bones.send();
        if (any) b.mesh.getBoundingInfo().reConstruct(min, max);
      }
    }
  }
}
