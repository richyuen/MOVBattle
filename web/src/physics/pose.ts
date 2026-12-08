// Where a body's joints are now, read without Babylon. Each node's world matrix is composed here from its own position, rotation and scaling
// up its parents, into matrices physics owns. Babylon's cached world matrices are never read or forced: forcing them mid-battle shifted a
// seeded battle (docs/physics-phase1.md), and reading them unforced gives the pose of the last render, not of this step.
//
// The local matrix is the one TransformNode.computeWorldMatrix builds for a plain node: scaling, then rotationQuaternion (or rotation as
// yaw-pitch-roll), then position, with a pivot matrix around it when the node has one, times the parent's world. Billboards and infinite distance are not modelled: no joint or
// prop that carries a shape uses them (physicsReport's pose check compares against Babylon outside a battle).
import { Matrix, Quaternion, TransformNode, type Node } from "@babylonjs/core";

interface Cached {
  stamp: number;
  m: Matrix;
}

export class PoseReader {
  private _stamp = 0;
  private readonly _cache = new WeakMap<Node, Cached>();
  private readonly _q = new Quaternion();
  private readonly _local = new Matrix();
  private readonly _pivoted = new Matrix();

  /** Forgets every pose read so far: call it once the bodies may have moved (each simulation step) */
  invalidate(): void {
    this._stamp++;
  }

  /** The node's world matrix as its own transforms place it now. Do not keep it past the next invalidate. */
  world(n: TransformNode): Matrix {
    let c = this._cache.get(n);
    if (c && c.stamp === this._stamp) return c.m;
    if (!c) {
      c = { stamp: -1, m: new Matrix() };
      this._cache.set(n, c);
    }
    // The parent first: it composes through the same scratch matrices
    const parent = n.parent instanceof TransformNode ? this.world(n.parent) : null;
    const rot = n.rotationQuaternion ?? Quaternion.RotationYawPitchRollToRef(n.rotation.y, n.rotation.x, n.rotation.z, this._q);
    Matrix.ComposeToRef(n.scaling, rot, n.position, this._local);
    // A pivot (setPivotPoint: the jouster's lance turns about its grip) is applied before the node's own transform, and undone after it
    const pivot = n.getPivotMatrix();
    if (!pivot.isIdentity()) {
      pivot.multiplyToRef(this._local, this._pivoted);
      const back = (n as unknown as { _postMultiplyPivotMatrix?: boolean; _pivotMatrixInverse?: Matrix | null });
      if (back._postMultiplyPivotMatrix && back._pivotMatrixInverse) this._pivoted.multiplyToRef(back._pivotMatrixInverse, this._local);
      else this._local.copyFrom(this._pivoted);
    }
    if (parent) this._local.multiplyToRef(parent, c.m);
    else c.m.copyFrom(this._local);
    c.stamp = this._stamp;
    return c.m;
  }
}

/** The largest gap between Babylon's world matrix and ours over `nodes`, entry by entry (rotation and scale as well as position): for the check
 * outside a battle, after the scene has computed them */
export function poseError(reader: PoseReader, nodes: readonly TransformNode[]): number {
  let worst = 0;
  for (const n of nodes) {
    const ours = reader.world(n).m;
    const theirs = n.getWorldMatrix().m;
    for (let i = 0; i < 16; i++) worst = Math.max(worst, Math.abs(ours[i] - theirs[i]));
  }
  return worst;
}
