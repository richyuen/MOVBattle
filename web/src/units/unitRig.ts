import { Bone, Matrix, Quaternion, Skeleton, Vector3, type AbstractMesh, type Material, type Mesh, type Scene, type TransformNode } from "@babylonjs/core";

// A unit is drawn from joined meshes: one for each paint on it (drawBatch.ts) and one for its shadow (shadowProxy.ts), whose pieces each ride a
// bone that is given the piece's place in the world every frame. Here are those bones, one set for a unit: a piece is looked at once a frame for
// both, and the unit's bones go to the card together. Each joined mesh had a set of its own, so a man's forty-odd pieces were gone through twice
// and sent in nine parts, which with two hundred men was a quarter of the frame.

/** One piece of a unit, and where its place goes among the unit's bones (in floats; -1 where it has none) */
export interface Seat {
  readonly src: Mesh;
  /** In the batch it is drawn by, and in the shadow it throws */
  drawn: number;
  cast: number;
  /** How far its vertices reach from its own origin */
  reach: number;
  /** Drawn by its batch this frame (drawBatch.ts `_sort`), and in a paint nothing shows through */
  shown: boolean;
  solid: boolean;
  /** The bounds of its batch */
  box: Box | null;
  /** The two bones hold a place, not nothing: they are only put to nothing once */
  inDrawn: boolean;
  inCast: boolean;
}

/** What a batch's shown pieces reach over, this frame */
export interface Box { mesh: Mesh; any: boolean; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }

/** A skeleton's own matrices and the picture the card reads them from: written and sent here, since nothing else moves these bones */
type Bones = { _transformMatrices: Float32Array; _transformMatrixTexture: { update(data: Float32Array): void } | null };

export class Rig {
  readonly skeleton: Skeleton;
  readonly seats: Seat[] = [];
  readonly boxes: Box[] = [];
  private readonly _bySource = new Map<Mesh, Seat>();
  private _m: Float32Array | null = null;
  /** Who still draws from it: the batches, the shadow */
  users = 0;

  constructor(name: string, private readonly _scene: Scene) {
    this.skeleton = new Skeleton(name, name, _scene);
  }

  seat(src: Mesh): Seat {
    let s = this._bySource.get(src);
    if (!s) this._bySource.set(src, (s = { src, drawn: -1, cast: -1, reach: 0, shown: false, solid: true, box: null, inDrawn: true, inCast: true })), this.seats.push(s);
    return s;
  }

  /** A bone more; returned, its number */
  bone(): number {
    this._m = null;
    new Bone(`b${this.skeleton.bones.length}`, this.skeleton, null, Matrix.Identity());
    return this.skeleton.bones.length - 1;
  }

  follow(min: Vector3, max: Vector3): void {
    if (!this._m) {
      this.skeleton.prepare(true);
      this._m = (this.skeleton as unknown as Bones)._transformMatrices;
      for (const s of this.seats) s.inDrawn = s.inCast = true;
    }
    const m = this._m;
    for (const b of this.boxes) { b.any = false; b.x0 = b.y0 = b.z0 = Infinity; b.x1 = b.y1 = b.z1 = -Infinity; }
    for (const s of this.seats) {
      const src = s.src;
      let casts = false;
      if (s.cast >= 0) {
        // What the shadow maps ask of a piece: there, switched on, shown, and solid (a see-through mesh throws none). One its batch draws is all of that.
        if (s.shown && s.solid) casts = true;
        else { const mat = src.material; casts = !src.isDisposed() && src.isVisible && src.isEnabled() && !!mat && !mat.needAlphaBlendingForMesh(src); }
      }
      if (s.shown) {
        const o = s.drawn, b = s.box!;
        pieceWorld(src, m, o);
        s.inDrawn = true;
        if (casts) for (let k = 0, to = s.cast; k < 16; k++) m[to + k] = m[o + k];
        // Twice the reach covers a piece stretched to double
        const r = s.reach * 2, x = m[o + 12], y = m[o + 13], z = m[o + 14];
        if (x - r < b.x0) b.x0 = x - r;
        if (y - r < b.y0) b.y0 = y - r;
        if (z - r < b.z0) b.z0 = z - r;
        if (x + r > b.x1) b.x1 = x + r;
        if (y + r > b.y1) b.y1 = y + r;
        if (z + r > b.z1) b.z1 = z + r;
        b.any = true;
      } else {
        if (s.inDrawn && s.drawn >= 0) m.fill(0, s.drawn, s.drawn + 16);
        s.inDrawn = false;
        if (casts) pieceWorld(src, m, s.cast);
      }
      if (!casts && s.inCast && s.cast >= 0) m.fill(0, s.cast, s.cast + 16);
      s.inCast = casts;
    }
    (this.skeleton as unknown as Bones)._transformMatrixTexture?.update(m);
    for (const b of this.boxes) {
      if (!b.any || b.mesh.isDisposed()) continue;
      b.mesh.getBoundingInfo().reConstruct(min.copyFromFloats(b.x0, b.y0, b.z0), max.copyFromFloats(b.x1, b.y1, b.z1));
    }
  }
}

/** Every drawn unit's bones */
export class UnitRigs {
  /** Bones ride in a float texture; a card without one (none that draws this game's own light) draws each piece by itself */
  readonly able: boolean;
  private readonly _rigs = new Map<TransformNode, Rig>();
  private readonly _min = new Vector3();
  private readonly _max = new Vector3();

  constructor(private readonly _scene: Scene) {
    const caps = _scene.getEngine().getCaps();
    this.able = !!caps.textureFloat && caps.maxVertexTextureImageUnits > 0;
    // After the frame's world matrices are in (every before-render pose is on the joints by then) and before anything is drawn
    _scene.onAfterActiveMeshesEvaluationObservable.add(() => { for (const rig of this._rigs.values()) rig.follow(this._min, this._max); });
  }

  open(owner: TransformNode): Rig {
    let rig = this._rigs.get(owner);
    if (!rig) this._rigs.set(owner, (rig = new Rig(`rig:${owner.name}`, this._scene)));
    rig.users++;
    return rig;
  }

  close(owner: TransformNode): void {
    const rig = this._rigs.get(owner);
    if (!rig || --rig.users > 0) return;
    this._rigs.delete(owner);
    rig.skeleton.dispose();
  }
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
interface Kept { local: Matrix; from: Float64Array }
/**
 * A unit piece's world matrix, written into its unit's bones. A piece is nearly always a plain child of a joint that never moves under it, so its
 * own matrix is kept and only multiplied by the joint's world each frame; Babylon's own way composes it afresh (and brings the piece's bounds and
 * caches up to date) for each of a unit's forty-odd pieces. A piece with a pivot, a billboard or no parent goes Babylon's way. The piece's own
 * world matrix is left for Babylon to work out whenever something asks for it. `plain` (?piecematrix=0) takes Babylon's for every piece.
 */
export function pieceWorld(src: Mesh, out: Float32Array, at: number): void {
  const own = src as unknown as { _usePivotMatrix?: boolean; _postMultiplyPivotMatrix?: boolean; _pieceWorld?: Kept };
  const parent = src.parent;
  if (pieceWorld.plain || !parent || src.billboardMode !== 0 || own._usePivotMatrix || own._postMultiplyPivotMatrix || src.infiniteDistance || src.scalingDeterminant !== 1 || src.isWorldMatrixFrozen) {
    src.getWorldMatrix().copyToArray(out, at);
    return;
  }
  const kept = (own._pieceWorld ??= { local: new Matrix(), from: new Float64Array(10).fill(NaN) });
  const pos = src.position, scale = src.scaling, quat = src.rotationQuaternion, from = kept.from;
  let a: number, b: number, c: number, d: number;
  if (quat) { a = quat.x; b = quat.y; c = quat.z; d = quat.w; } else { const rot = src.rotation; a = rot.x; b = rot.y; c = rot.z; d = 2; }
  if (from[0] !== pos.x || from[1] !== pos.y || from[2] !== pos.z || from[3] !== scale.x || from[4] !== scale.y || from[5] !== scale.z
    || from[6] !== a || from[7] !== b || from[8] !== c || from[9] !== d) {
    from[0] = pos.x; from[1] = pos.y; from[2] = pos.z; from[3] = scale.x; from[4] = scale.y; from[5] = scale.z; from[6] = a; from[7] = b; from[8] = c; from[9] = d;
    Matrix.ComposeToRef(scale, quat ?? Quaternion.RotationYawPitchRollToRef(b, a, c, TURN), pos, kept.local);
  }
  kept.local.multiplyToArray(parent.getWorldMatrix(), out, at);
}
pieceWorld.plain = false;
