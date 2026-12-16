// The battle off the main thread, a prototype (?mirror=1): the battle runs headless in a worker (mirror/battleWorker.ts) and the page draws it.
// Both sides build the same units from the same calls, so a unit's nodes (its joints, its pieces) are the same nodes in the same order on both.
// Each battle step the worker packs every unit's node transforms into one array; the page writes them onto its own copy and draws.
//
// The units placed before the battle are listed as it starts; a unit made in the battle (a summon) is built on the page from the same spawn
// call and appended on both sides in the same order. Missiles and effects are sceneMirror.ts's.
import { Mesh, Quaternion, TransformNode, type AbstractMesh, type Node } from "@babylonjs/core";
import type { RuntimeUnit } from "../units/runtimeUnit";

/** Per node: position (3), rotation (4; w is NaN when the node turns by its Euler angles), scaling (3), flags, visibility */
const PER_NODE = 12;
const ENABLED = 1, VISIBLE = 2;

interface Mirrored {
  unit: RuntimeUnit;
  nodes: TransformNode[];
  /** Which of the nodes are meshes (they carry shown and visibility) */
  meshes: boolean[];
}

/**
 * A unit's nodes as both sides list them: the root and every node under it, but for meshes on layer 0, the old look a design hides (redesign/kit.ts),
 * which no camera draws (a unit under a design carries about as many of those as it has drawn pieces). Their children are kept.
 */
function nodesOf(unit: RuntimeUnit): TransformNode[] {
  const root = unit.body.root;
  return [root, ...root.getDescendants(false, (n) => n instanceof TransformNode && !(n instanceof Mesh && n.layerMask === 0)) as TransformNode[]];
}

export class UnitMirror {
  private _list: Mirrored[] = [];
  private _warned = new Set<number>();
  private _ref = new Map<Node, [number, number]>();
  private _units = new Set<RuntimeUnit>();
  /** Units whose node count differed between the two sides (they are not drawn from the worker) */
  mismatched = 0;

  /** Takes the units to mirror and their nodes as they stand now: call on both sides at the same moment (the battle's start) */
  register(units: readonly RuntimeUnit[]): void {
    this._list = [];
    this._ref.clear();
    this._units.clear();
    this._warned.clear();
    this.mismatched = 0;
    this.append(units);
  }

  /** Adds the units not listed yet, in their order (a summon, on both sides after the same spawn calls) */
  append(units: readonly RuntimeUnit[]): number {
    let added = 0;
    for (const unit of units) {
      if (this._units.has(unit) || unit.body.root.isDisposed()) continue;
      const nodes = nodesOf(unit);
      const i = this._list.length;
      this._list.push({ unit, nodes, meshes: nodes.map((n) => n instanceof Mesh) });
      this._units.add(unit);
      nodes.forEach((n, k) => this._ref.set(n, [i, k]));
      added++;
    }
    return added;
  }

  /** A node's place in the lists: [unit, node] */
  refOf(node: Node): [number, number] | null {
    return this._ref.get(node) ?? null;
  }

  /** The node at a place in the lists */
  nodeAt(ref: [number, number]): TransformNode | null {
    return this._list[ref[0]]?.nodes[ref[1]] ?? null;
  }

  /** The listed units, in order */
  get units(): RuntimeUnit[] {
    return this._list.map((m) => m.unit);
  }

  get size(): number {
    return this._list.length;
  }

  /** Worker: every mirrored unit still in the scene, as [its place in the list, node count, nodes...] (both sides list the same units in one order).
   * Written into `into` when it is the right length (the page hands each buffer back), so the worker does not make a megabyte of garbage a step */
  pack(into?: Float32Array | null): Float32Array {
    let n = 0;
    for (const m of this._list) if (!m.unit.body.root.isDisposed()) n += 2 + m.nodes.length * PER_NODE;
    const out = into && into.length === n ? into : new Float32Array(n);
    let o = 0;
    for (let i = 0; i < this._list.length; i++) {
      const m = this._list[i];
      if (m.unit.body.root.isDisposed()) continue;
      out[o++] = i;
      out[o++] = m.nodes.length;
      const nodes = m.nodes, meshes = m.meshes;
      for (let k = 0; k < nodes.length; k++) {
        const node = nodes[k];
        const p = node.position, q = node.rotationQuaternion, r = node.rotation, s = node.scaling;
        out[o++] = p.x; out[o++] = p.y; out[o++] = p.z;
        if (q) { out[o++] = q.x; out[o++] = q.y; out[o++] = q.z; out[o++] = q.w; }
        else { out[o++] = r.x; out[o++] = r.y; out[o++] = r.z; out[o++] = NaN; }
        out[o++] = s.x; out[o++] = s.y; out[o++] = s.z;
        const mesh = meshes[k] ? (node as AbstractMesh) : null;
        out[o++] = (node.isEnabled(false) ? ENABLED : 0) | (mesh && mesh.isVisible ? VISIBLE : 0);
        out[o++] = mesh ? mesh.visibility : 1;
      }
    }
    return out;
  }

  /** Page: writes a packed frame onto this side's units; a unit missing from it (gone in the worker) is hidden */
  apply(frame: Float32Array): void {
    const seen = new Set<number>();
    let o = 0;
    while (o < frame.length) {
      const id = frame[o++], count = frame[o++];
      const m = this._list[id];
      if (!m || m.nodes.length !== count) {
        if (m && !this._warned.has(id)) { this._warned.add(id); this.mismatched++; console.warn(`mirror: unit ${id} (${m.unit.definition.id}) has ${m.nodes.length} nodes here, ${count} in the worker`); }
        if (!m) console.warn(`mirror: the worker has a unit ${id} this side does not`);
        o += count * PER_NODE;
        continue;
      }
      seen.add(id);
      for (const node of m.nodes) {
        const p = node.position;
        if (p.x !== frame[o] || p.y !== frame[o + 1] || p.z !== frame[o + 2]) p.copyFromFloats(frame[o], frame[o + 1], frame[o + 2]);
        o += 3;
        const w = frame[o + 3];
        if (Number.isNaN(w)) {
          const r = node.rotation;
          if (node.rotationQuaternion) node.rotationQuaternion = null;
          if (r.x !== frame[o] || r.y !== frame[o + 1] || r.z !== frame[o + 2]) r.copyFromFloats(frame[o], frame[o + 1], frame[o + 2]);
        } else {
          const q = node.rotationQuaternion;
          if (!q) node.rotationQuaternion = new Quaternion(frame[o], frame[o + 1], frame[o + 2], w);
          else if (q.x !== frame[o] || q.y !== frame[o + 1] || q.z !== frame[o + 2] || q.w !== w) q.copyFromFloats(frame[o], frame[o + 1], frame[o + 2], w);
        }
        o += 4;
        const s = node.scaling;
        if (s.x !== frame[o] || s.y !== frame[o + 1] || s.z !== frame[o + 2]) s.copyFromFloats(frame[o], frame[o + 1], frame[o + 2]);
        o += 3;
        const flags = frame[o++], visibility = frame[o++];
        const enabled = (flags & ENABLED) !== 0;
        if (node.isEnabled(false) !== enabled) node.setEnabled(enabled);
        if (node instanceof Mesh) {
          const visible = (flags & VISIBLE) !== 0;
          if (node.isVisible !== visible) node.isVisible = visible;
          if (node.visibility !== visibility) node.visibility = visibility;
        }
      }
    }
    for (let i = 0; i < this._list.length; i++) {
      const root = this._list[i].unit.body.root;
      if (!seen.has(i) && !this._warned.has(i) && !root.isDisposed() && root.isEnabled(false)) root.setEnabled(false);
    }
  }
}
