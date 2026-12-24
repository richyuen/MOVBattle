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

/** A unit's nodes are gone over whole every so many frames, whatever they were last given (`apply`) */
const SWEEP = 8;

/** What nothing that is thrown or shot goes faster than, m/s: what does has been put there */
export const LEAP = 130;
const TURN_ROUND = Math.PI * 2;
/** One node of one unit as one number */
const NODES = 65536;
export const nodeKey = (ref: [number, number]): number => ref[0] * NODES + ref[1];

/**
 * How a node stands `k` of the way from one frame to the next: its twelve numbers from `a[i]`, those it goes over to from `b[j]`, written at `out[0]`. False
 * if it does not move, or has been put elsewhere (over `leap` away): then it is where the first frame has it until the next is there.
 */
export function between(a: Float32Array, i: number, b: Float32Array, j: number, k: number, leap: number, out: Float32Array): boolean {
  let same = true;
  for (let n = 0; same && n < 12; n++) if (a[i + n] !== b[j + n] && !(n === 6 && Number.isNaN(a[i + 6]) && Number.isNaN(b[j + 6]))) same = false;
  if (same) return false;
  const dx = b[j] - a[i], dy = b[j + 1] - a[i + 1], dz = b[j + 2] - a[i + 2];
  if (dx * dx + dy * dy + dz * dz > leap * leap) return false;
  out[0] = a[i] + dx * k; out[1] = a[i + 1] + dy * k; out[2] = a[i + 2] + dz * k;
  const w0 = a[i + 6], w1 = b[j + 6];
  if (Number.isNaN(w0) !== Number.isNaN(w1)) for (let n = 3; n < 7; n++) out[n] = a[i + n];
  else if (Number.isNaN(w0)) {
    for (let n = 3; n < 6; n++) { const d = b[j + n] - a[i + n]; out[n] = a[i + n] + (d - TURN_ROUND * Math.round(d / TURN_ROUND)) * k; }
    out[6] = NaN;
  } else {
    // (the short way round)
    const s = a[i + 3] * b[j + 3] + a[i + 4] * b[j + 4] + a[i + 5] * b[j + 5] + w0 * w1 < 0 ? -k : k, r = 1 - k;
    const x = a[i + 3] * r + b[j + 3] * s, y = a[i + 4] * r + b[j + 4] * s, z = a[i + 5] * r + b[j + 5] * s, w = w0 * r + w1 * s, l = 1 / (Math.hypot(x, y, z, w) || 1);
    out[3] = x * l; out[4] = y * l; out[5] = z * l; out[6] = w * l;
  }
  for (let n = 7; n < 10; n++) out[n] = a[i + n] + (b[j + n] - a[i + n]) * k;
  out[10] = a[i + 10];
  out[11] = a[i + 11] + (b[j + 11] - a[i + 11]) * k;
  return true;
}

/** Whether a node's twelve numbers are the same in both (one that turns by its angles has no w) */
function same(a: Float32Array, i: number, b: Float32Array, j: number): boolean {
  for (let n = 0; n < PER_NODE; n++) if (a[i + n] !== b[j + n] && !(n === 6 && Number.isNaN(a[i + 6]) && Number.isNaN(b[j + 6]))) return false;
  return true;
}

interface Mirrored {
  /** Page: the numbers each node was last given */
  last?: Float32Array;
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
    for (const m of this._list) m.last = undefined;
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

  /**
   * Page: writes a packed frame onto this side's units, or with `next` how they stand `k` of the way from it to that one (mirror/playout.ts), but for the nodes
   * it hangs elsewhere (`held`) and those that leap. A unit missing from the frame (gone in the worker) is hidden.
   *
   * Of a unit's ninety nodes some twenty move, its joints: one whose numbers are those it was last given is passed over unlooked at, since to go
   * through the nodes themselves took a tenth of the frame in a big battle. Should anything on this side have moved one meanwhile, it is put right
   * within SWEEP frames, when the unit's turn comes to be gone over whole.
   */
  apply(frame: Float32Array, next: Float32Array | null = null, k = 0, leap = 0, held: ReadonlySet<number> | null = null): void {
    const seen = new Set<number>(), on = this._on, turn = (this._turn = (this._turn + 1) % SWEEP);
    let o = 0, n = 0;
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
      // (both list their units in one order)
      let to = -1;
      if (next) {
        while (n < next.length && next[n] < id) n += 2 + next[n + 1] * PER_NODE;
        if (next[n] === id && next[n + 1] === count) to = n + 2;
      }
      const whole = !m.last || id % SWEEP === turn, last = (m.last ??= new Float32Array(count * PER_NODE));
      for (let i = 0, l = 0; i < count; i++, o += PER_NODE, l += PER_NODE) {
        const goes = to >= 0 && !held?.has(id * NODES + i) && between(frame, o, next!, to + i * PER_NODE, k, leap, on), from = goes ? on : frame, at = goes ? 0 : o;
        if (!whole && same(from, at, last, l)) continue;
        const node = m.nodes[i];
        if (node.isDisposed()) continue;
        this._write(node, from, at);
        for (let q = 0; q < PER_NODE; q++) last[l + q] = from[at + q];
      }
    }
    for (let i = 0; i < this._list.length; i++) {
      const root = this._list[i].unit.body.root;
      if (!seen.has(i) && !this._warned.has(i) && !root.isDisposed() && root.isEnabled(false)) root.setEnabled(false);
    }
  }

  private _on = new Float32Array(PER_NODE);
  private _turn = 0;

  private _write(node: TransformNode, from: Float32Array, o: number): void {
    const p = node.position;
    if (p.x !== from[o] || p.y !== from[o + 1] || p.z !== from[o + 2]) p.copyFromFloats(from[o], from[o + 1], from[o + 2]);
    const w = from[o + 6];
    if (Number.isNaN(w)) {
      const r = node.rotation;
      if (node.rotationQuaternion) node.rotationQuaternion = null;
      if (r.x !== from[o + 3] || r.y !== from[o + 4] || r.z !== from[o + 5]) r.copyFromFloats(from[o + 3], from[o + 4], from[o + 5]);
    } else {
      const q = node.rotationQuaternion;
      if (!q) node.rotationQuaternion = new Quaternion(from[o + 3], from[o + 4], from[o + 5], w);
      else if (q.x !== from[o + 3] || q.y !== from[o + 4] || q.z !== from[o + 5] || q.w !== w) q.copyFromFloats(from[o + 3], from[o + 4], from[o + 5], w);
    }
    const s = node.scaling;
    if (s.x !== from[o + 7] || s.y !== from[o + 8] || s.z !== from[o + 9]) s.copyFromFloats(from[o + 7], from[o + 8], from[o + 9]);
    const flags = from[o + 10], visibility = from[o + 11];
    const enabled = (flags & ENABLED) !== 0;
    if (node.isEnabled(false) !== enabled) node.setEnabled(enabled);
    if (node instanceof Mesh) {
      const visible = (flags & VISIBLE) !== 0;
      if (node.isVisible !== visible) node.isVisible = visible;
      if (node.visibility !== visibility) node.visibility = visibility;
    }
  }
}
