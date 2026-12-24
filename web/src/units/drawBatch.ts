import { WOOD_AT } from "../render/wood";
import { AbstractMesh, Mesh, Vector3, VertexBuffer, VertexData, type Material, type Scene, type TransformNode } from "@babylonjs/core";
import { withOwnRandom } from "../physics/random";
import { pinNonUniformScaling, reversed, type Box, type Rig, type Seat, type UnitRigs } from "./unitRig";

// A unit is forty-odd pieces in about ten materials, and every pass that draws the scene (the picture itself, the glow layer) drew each piece
// on its own: the time went on the draw calls, not on the triangles. Here a unit's pieces that share a material are joined into one mesh in that
// same material. Each piece keeps its own vertices and rides a bone that is given the piece's world matrix every frame (unitRig.ts), so the joined mesh is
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
  moved?.(mesh);
}
type Resting = AbstractMesh & { _restsUndrawn?: boolean };

/**
 * A copy of a thing a unit carries (a shield let go, a safe hurled) is a thing of its own and draws itself: what it was copied from may ride its batch,
 * and the copy is then on that layer too; or a design keeps it out of sight in the hand and shows it only in flight (metadata.thrownOnly).
 */
export function drawApart(copy: TransformNode): void {
  for (const m of [copy, ...copy.getChildMeshes(false)]) if (m instanceof Mesh && (m.layerMask === JOINED_LAYER || m.metadata?.thrownOnly)) m.layerMask = 0x0fffffff;
}

/** Told of a mesh that restWhileUndrawn has just marked, or of a marked one whose layer has changed */
let moved: ((mesh: Resting) => void) | null = null;
const LAYER = Object.getOwnPropertyDescriptor(AbstractMesh.prototype, "layerMask")!;

/**
 * The scene walks only the meshes a camera could draw: every mesh but the ones restWhileUndrawn marked, while they are on an undrawn layer. Two
 * hundred men are some 36,000 meshes of which 2,000 are drawn, and only to look each of them over took 3 ms a frame, so the list is kept, and put
 * right as a mesh is made, goes, is marked, or changes layer. It is in the order the meshes were made in, which is the scene's own.
 */
export function walkOnlyDrawn(scene: Scene): void {
  const data: AbstractMesh[] = [], candidates = { data, length: 0 };
  const settle = (mesh: Resting, gone = false): void => {
    let at = data.length;
    if (at > 0 && data[at - 1].uniqueId >= mesh.uniqueId) {
      let low = 0;
      while (low < at) { const mid = (low + at) >> 1; if (data[mid].uniqueId < mesh.uniqueId) low = mid + 1; else at = mid; }
    }
    const there = data[at] === mesh, walked = !gone && !(mesh._restsUndrawn && (mesh.layerMask === 0 || mesh.layerMask === JOINED_LAYER));
    if (walked === there) return;
    if (walked) data.splice(at, 0, mesh); else data.splice(at, 1);
    candidates.length = data.length;
  };
  const add = scene.addMesh.bind(scene), remove = scene.removeMesh.bind(scene);
  scene.addMesh = (mesh, recursive) => { const n = scene.meshes.length; add(mesh, recursive); if (scene.meshes.length > n) settle(mesh); };
  scene.removeMesh = (mesh, recursive) => { settle(mesh, true); return remove(mesh, recursive); };
  for (const mesh of scene.meshes) settle(mesh);
  moved = (mesh) => { if (mesh.getScene() === scene && !mesh.isDisposed()) settle(mesh); };
  Object.defineProperty(AbstractMesh.prototype, "layerMask", { ...LAYER, set(this: Resting, mask: number) { LAYER.set!.call(this, mask); if (this._restsUndrawn) moved?.(this); } });
  scene.getActiveMeshCandidates = () => candidates;
}

interface Piece {
  src: Mesh;
  seat: Seat;
  /** The layer the piece is drawn on when it draws itself */
  layer: number;
  joined: boolean;
}

interface Batch {
  mesh: Mesh;
  box: Box;
  material: Material;
  group: number;
  pieces: Piece[];
}

interface Owned { rig: Rig; batches: Batch[] }

const KINDS = [VertexBuffer.NormalKind, VertexBuffer.ColorKind, VertexBuffer.UVKind, VertexBuffer.UV2Kind] as const;

export class DrawBatches {
  private readonly _owned = new Map<TransformNode, Owned>();
  /** Pieces already in a batch: a rider is a child of his mount's root, and is joined under his own */
  private readonly _taken = new WeakSet<AbstractMesh>();
  /** While set, every piece draws itself: the same frame can then be drawn both ways and compared (loop/scripts/perf/batch-diff.mjs) */
  paused = false;
  /** No piece is waiting to change sides (see _sort) */
  settled = true;

  constructor(private readonly _scene: Scene, private readonly _rigs: UnitRigs) {
    // Which pieces ride their batch is settled before the frame picks what to draw, so a piece that leaves its batch is drawn as itself the
    // same frame; where they are is read after, when the frame's world matrices are in (unitRig.ts)
    _scene.onBeforeActiveMeshesEvaluationObservable.add(() => this._sort());
  }

  /** Joins the owner's drawn pieces by material. The owner's disposal takes the batches with it. */
  add(owner: TransformNode, meshes: AbstractMesh[]): void {
    this.release(owner);
    if (!this._rigs.able) return;
    const rig = this._rigs.open(owner), batches = withOwnRandom(() => this._build(owner, rig, meshes));
    if (batches.length === 0) { this._rigs.close(owner); return; }
    this._owned.set(owner, { rig, batches });
    owner.onDisposeObservable.addOnce(() => this.release(owner));
  }

  /** Every piece of the owner draws itself again */
  release(owner: TransformNode): void {
    const owned = this._owned.get(owner);
    if (!owned) return;
    this._owned.delete(owner);
    for (const b of owned.batches) {
      for (const p of b.pieces) {
        this._taken.delete(p.src);
        p.seat.drawn = -1; p.seat.box = null; p.seat.shown = false;
        if (!p.src.isDisposed() && p.src.layerMask === JOINED_LAYER) p.src.layerMask = p.layer;
      }
      if (!b.mesh.isDisposed()) b.mesh.dispose();
      owned.rig.boxes.splice(owned.rig.boxes.indexOf(b.box), 1);
    }
    this._rigs.close(owner);
  }

  private _build(owner: TransformNode, rig: Rig, meshes: AbstractMesh[]): Batch[] {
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
    const batches: Batch[] = [];
    // One piece alone gains nothing from a bone
    for (const list of groups.values()) if (list.length > 1) batches.push(this._join(owner, rig, list, glow));
    return batches;
  }

  private _join(owner: TransformNode, rig: Rig, sources: Mesh[], glow: { hasMesh(m: AbstractMesh): boolean; addExcludedMesh(m: Mesh): void } | null): Batch {
    const first = sources[0], material = first.material!;
    const mesh = new Mesh(`drawBatch:${owner.name}`, this._scene);
    const box: Box = { mesh, any: false, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 };
    mesh.material = material;
    const turned = reversed(material, mesh);
    const has = KINDS.map((kind) => first.isVerticesDataPresent(kind));
    const positions: number[] = [], normals: number[] = [], colors: number[] = [], uvs: number[] = [], uvs2: number[] = [], indices: number[] = [], bones: number[] = [], weights: number[] = [], logs: number[] = [];
    const cut = sources.some((s) => s.isVerticesDataPresent(WOOD_AT));
    const pieces: Piece[] = [];
    sources.forEach((src) => {
      const bone = rig.bone(), seat = rig.seat(src);
      seat.drawn = bone * 16; seat.box = box;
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
      seat.reach = sphere.center.length() + sphere.radius;
      pieces.push({ src, seat, layer: src.layerMask, joined: false });
    });
    const data = new VertexData();
    data.positions = positions; data.indices = indices; data.matricesIndices = bones; data.matricesWeights = weights;
    if (has[0]) data.normals = normals;
    if (has[1]) data.colors = colors;
    if (has[2]) data.uvs = uvs;
    if (has[3]) data.uvs2 = uvs2;
    data.applyToMesh(mesh);
    if (cut) mesh.setVerticesData(WOOD_AT, logs, false, 3);
    mesh.skeleton = rig.skeleton;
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
    rig.boxes.push(box);
    return { mesh, box, material, group: first.renderingGroupId, pieces };
  }

  private _sort(): void {
    this.settled = true;
    for (const { batches } of this._owned.values()) {
      for (const b of batches) {
        let any = false;
        let batchReady: boolean | undefined;
        const solid = !b.material.needAlphaBlendingForMesh(b.mesh);
        for (const p of b.pieces) {
          const src = p.src, seat = p.seat;
          seat.solid = solid;
          if (src.isDisposed()) { p.joined = false; seat.shown = false; continue; }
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
          const layer = p.joined ? JOINED_LAYER : p.layer;
          if (src.layerMask !== layer) src.layerMask = layer;
          seat.shown = p.joined && src.isVisible && src.isEnabled();
          any ||= seat.shown;
        }
        if (!b.mesh.isDisposed()) b.mesh.isVisible = any;
      }
    }
  }
}
