// The battle off the main thread (main.ts "The worker's battle"): the battle runs headless in a worker (mirror/battleWorker.ts) and the page draws it.
// Both sides build the same units from the same calls, so a unit's nodes (its joints, its pieces) are the same nodes in the same order on both.
// Each battle step the worker packs every unit's node transforms into one array; the page writes them onto its own copy and draws.
//
// A unit's nodes are listed as it is built (note()), before anything of one side alone hangs on it (a health bar, a wood chip, what an earlier
// battle left on him). The units placed before the battle are listed as it starts, each root and then its linked men; a unit made in the battle
// (a summon) is built on the page from the same spawn call and appended on both sides in the same order. Missiles and effects are sceneMirror.ts's.
import { Mesh, Quaternion, TransformNode, type AbstractMesh, type Material, type Node } from "@babylonjs/core";
import type { RuntimeUnit } from "../units/runtimeUnit";

/** Per node: position (3), rotation (4; w is NaN when the node turns by its Euler angles), scaling (3), flags, visibility */
const PER_NODE = 12;
const ENABLED = 1, VISIBLE = 2;
/** Per unit: health, flags, how far the bow is drawn */
export const PER_STATE = 3;
const DEAD = 1, TOPPLED = 2, DOWNED = 4, LEFT = 8, BOLTING = 16, STRIKING = 32, COUNTS = 64, FISTS = 128;
/** A node the battle hung elsewhere (a weapon thrown from the hand) or a piece it painted over (a gilded man), or gave its own paint back (`own`) */
export interface UnitChange { ref: [number, number]; parent?: Node | null; material?: Material | null; own?: boolean }

interface Mirrored {
  unit: RuntimeUnit;
  nodes: TransformNode[];
  hidden: TransformNode[];
  /** Which of the nodes are meshes (they carry shown and visibility) */
  meshes: boolean[];
  /** What each hung on and was painted with when last looked at, and its own paint */
  parents: (Node | null)[];
  materials: (Material | null)[];
  own: (Material | null)[];
}

/**
 * A unit's nodes as both sides list them: the root and every node under it, but for meshes on layer 0, the old look a design hides (redesign/kit.ts),
 * which no camera draws (a unit under a design carries about as many of those as it has drawn pieces). Of those, the ones that carry something
 * drawn are listed with the rest: a design hangs its sword on the old one, and what the battle does to a weapon (aims it, puts it away, throws
 * it) it does to the old one.
 */
interface UnitNodes { nodes: TransformNode[]; hidden: TransformNode[] }
function nodesOf(unit: RuntimeUnit): UnitNodes {
  const root = unit.body.root, nodes: TransformNode[] = [root], hidden: TransformNode[] = [], below = root.getDescendants(false);
  const carries = new Set<Node>();
  for (const n of below) if (n instanceof Mesh && n.layerMask !== 0) for (let p = n.parent; p && p !== root && !carries.has(p); p = p.parent) carries.add(p);
  for (const n of below) if (n instanceof TransformNode) (n instanceof Mesh && n.layerMask === 0 && !carries.has(n) ? hidden : nodes).push(n);
  // The hidden ones ride their joints and are not sent, but flames and frost hang on them: they are numbered after the rest
  return { nodes, hidden };
}

/** The units in an order both sides share whatever was placed, removed or replayed: each root, then the men linked to it */
export function mirrorOrder(units: readonly RuntimeUnit[]): RuntimeUnit[] {
  const out: RuntimeUnit[] = [];
  const add = (u: RuntimeUnit): void => { out.push(u); for (const c of u.linkedChildren) add(c); };
  for (const u of units) if (!u.linkedParent) add(u);
  return out;
}

const noted = new WeakMap<RuntimeUnit, UnitNodes>();

export class UnitMirror {
  private _list: Mirrored[] = [];
  private _rest: Float32Array | null = null;
  private _warned = new Set<number>();
  private _ref = new Map<Node, [number, number]>();
  private _units = new Set<RuntimeUnit>();
  /** Units whose node count differed between the two sides (they are not drawn from the worker) */
  mismatched = 0;

  /** A unit's place in the list, which is the same on both sides (manual control names its unit to the worker by it); -1 if not listed */
  indexOf(unit: RuntimeUnit): number {
    return this._list.findIndex((m) => m.unit === unit);
  }

  unitAt(i: number): RuntimeUnit | null {
    return this._list[i]?.unit ?? null;
  }

  /** Lists a unit's nodes as it is built */
  note(unit: RuntimeUnit): void {
    noted.set(unit, nodesOf(unit));
  }

  /** How many nodes each listed unit has, for the other side to check its own against */
  counts(): number[] {
    return this._list.map((m) => m.nodes.length + m.hidden.length);
  }

  /** Page: how the listed units stand now, to be put back when the worker's battle is over (its last poses are nothing this side could undo) */
  keepRest(): void {
    this._rest = this.pack();
  }

  restoreRest(): void {
    if (!this._rest) return;
    this._list.forEach((m) => m.nodes.forEach((n, k) => {
      if (n.isDisposed()) return;
      if (n.parent !== m.parents[k]) n.parent = m.parents[k];
      if (n instanceof Mesh && n.material !== m.materials[k]) n.material = m.materials[k];
    }));
    this.apply(this._rest);
    this._rest = null;
    for (const m of this._list) m.unit.mirrored = null;
    this._list = [];
    this._units.clear();
    this._ref.clear();
  }

  /** Takes the units to mirror (the battle's start, on both sides in mirrorOrder) */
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
      const { nodes, hidden } = noted.get(unit) ?? nodesOf(unit);
      const i = this._list.length;
      const own = nodes.map((n) => (n instanceof Mesh ? n.material : null));
      this._list.push({ unit, nodes, hidden, meshes: nodes.map((n) => n instanceof Mesh), parents: nodes.map((n) => n.parent), materials: [...own], own });
      this._units.add(unit);
      nodes.forEach((n, k) => this._ref.set(n, [i, k]));
      hidden.forEach((n, k) => this._ref.set(n, [i, nodes.length + k]));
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
    const m = this._list[ref[0]];
    return (m && (m.nodes[ref[1]] ?? m.hidden[ref[1] - m.nodes.length])) ?? null;
  }

  /** Worker: what the page has the piece at a place in the lists painted with */
  paintAt(ref: [number, number]): Material | null {
    const m = this._list[ref[0]];
    return (m && (ref[1] < m.nodes.length ? m.materials[ref[1]] : (m.hidden[ref[1] - m.nodes.length] as Mesh | undefined)?.material)) ?? null;
  }

  /** The listed units, in order */
  get units(): RuntimeUnit[] {
    return this._list.map((m) => m.unit);
  }

  get size(): number {
    return this._list.length;
  }

  /** Worker: each listed unit's state, PER_STATE numbers a unit */
  packState(): Float32Array {
    const out = new Float32Array(this._list.length * PER_STATE);
    let o = 0;
    for (const { unit: u } of this._list) {
      out[o++] = u.currentHealth;
      out[o++] = (u.isDead ? DEAD : 0) | (u.isToppled ? TOPPLED : 0) | (u.isDowned ? DOWNED : 0) | (u.hasLeft ? LEFT : 0) | (u.isBolting ? BOLTING : 0) | (u.isStriking ? STRIKING : 0) | (u.countsTowardVictory ? COUNTS : 0) | (u.fistsOnly ? FISTS : 0);
      out[o++] = u.isDead ? 0 : u.bowDraw;
    }
    return out;
  }

  applyState(state: Float32Array): void {
    for (let i = 0, o = 0; i < this._list.length && o < state.length; i++, o += PER_STATE) {
      const u = this._list[i].unit, f = state[o + 1];
      const s = (u.mirrored ??= { toppled: false, downed: false, left: false, bolting: false, striking: false, counts: true, fists: false, bow: 0 });
      s.toppled = (f & TOPPLED) !== 0; s.downed = (f & DOWNED) !== 0; s.left = (f & LEFT) !== 0; s.bolting = (f & BOLTING) !== 0;
      s.striking = (f & STRIKING) !== 0; s.counts = (f & COUNTS) !== 0; s.fists = (f & FISTS) !== 0; s.bow = state[o + 2];
      u.setMirroredHealth(state[o], (f & DEAD) !== 0);
    }
  }

  /** Worker: the nodes hung elsewhere or painted over since last asked */
  changes(): UnitChange[] {
    const out: UnitChange[] = [];
    this._list.forEach((m, i) => {
      if (m.unit.body.root.isDisposed()) return;
      for (let k = 0; k < m.nodes.length; k++) {
        const n = m.nodes[k];
        if (n.isDisposed()) continue;
        if (n.parent !== m.parents[k]) { m.parents[k] = n.parent; out.push({ ref: [i, k], parent: n.parent }); }
        if (m.meshes[k] && (n as Mesh).material !== m.materials[k]) { const material = (m.materials[k] = (n as Mesh).material); out.push({ ref: [i, k], material, own: material === m.own[k] }); }
      }
    });
    return out;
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
        out[o++] = (node.isEnabled(false) && !node.isDisposed() ? ENABLED : 0) | (mesh && mesh.isVisible ? VISIBLE : 0);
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
        if (node.isDisposed()) { o += PER_NODE; continue; }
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
