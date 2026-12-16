import type { Matrix, TransformNode } from "@babylonjs/core";

// Babylon's private fields this reads (7.54): check again on an upgrade
type Synced = {
  _isDirty: boolean;
  _isWorldMatrixFrozen: boolean;
  _worldMatrix: Matrix;
  _parentNode: TransformNode | null;
  _transformToBoneReferal: TransformNode | null;
};

/**
 * `node`'s world matrix as its joints hold it now, recomputing only what changed: the same matrix as `node.computeWorldMatrix(true)`, to the bit.
 *
 * A forced computeWorldMatrix forces every ancestor too, so the animator's reads (a hand's place after a shoulder turned, in loops from the root down)
 * redid each chain up to the root, an Euler-to-quaternion conversion and two matrix products a node, many times a step. Babylon's own unforced call
 * would skip the work but trusts a node already computed this render id, which a joint turned since then is not. Here each node from the top down
 * is recomputed when it is dirty or out of step with its parent (Babylon's own test: its position, turn or size marked changed, or its parent
 * recomputed since), and left as it is otherwise, which is the matrix a recompute would give: the same inputs through the same arithmetic.
 */
export function worldNow(node: TransformNode): Matrix {
  const n = node as unknown as Synced;
  if (n._isWorldMatrixFrozen && !n._isDirty) return n._worldMatrix;
  // A node parented through a bone or billboarded: Babylon's own way
  if (n._transformToBoneReferal || node.billboardMode !== 0) return node.computeWorldMatrix(true);
  const parent = n._parentNode;
  if (parent) worldNow(parent);
  if (!n._isDirty && node.isSynchronized()) return n._worldMatrix;
  n._isDirty = true;
  return node.computeWorldMatrix(false);
}
