// Phase 1 (docs/physics-plan.md): collision shapes fitted to a unit's own rig, its body and its props.
//
// Every unit, humanoid or machine, is a tree of plain TransformNodes (joints: a humanoid's 16, a catapult's arm pivot, a mammoth's leg hips and
// knees) with meshes hung on them. The fit works on that tree alone, so one fitter serves every builder:
//   1. Each visible, solid mesh belongs to its nearest joint. Its vertices are taken into that joint's frame (rotation and position only, the
//      joint's scale removed, so a shape under a scaled node such as headTop is not distorted).
//   2. Under a joint, meshes are clustered: a small mesh mostly inside a bigger one joins it (growing its box only a little), and two meshes
//      join when the box round both is not much bigger than what they fill. A sword's blade and grip join; its crossguard, or an axe's head,
//      stays a shape of its own.
//   3. Each cluster is boxed in the tighter of its own frame and its principal axes, and split by its triangles while two shapes fit it much
//      more closely than one: a scythe's curved blade, an anchor, a horse and its legs.
//   4. A long cluster becomes a capsule; anything else an oriented box.
// A prop held in a hand is an item of its own: a flat board is a shield (one box), the rest a weapon.
//
// Shapes are kept in the joint's rigid frame and name the joint by its path through the tree (child indices from the root), so they can
// be put on any body built from the same rig: the drawn body under ?art=none is that rig exactly. Rule 4 of the plan: the fit is made from
// the unit's own rig with no ?art design (main.ts builds a throwaway copy for it), so every art style fights with the same shapes.
import { AbstractMesh, Matrix, Quaternion, TransformNode, Vector3, VertexBuffer, type Node } from "@babylonjs/core";

export type PartTag = "head" | "torso" | "arm" | "leg" | "shield" | "weapon" | "body" | "wheel";

type V3 = [number, number, number];

export interface CapsuleShape {
  kind: "capsule";
  /** The node the shape rides on, as child indices from the unit's root: a joint, or a prop held in a hand (the runtime turns it as it swings) */
  bone: number[];
  /** The biggest mesh the shape was fitted to: the shape is live while that mesh is shown (a thrown stick of dynamite leaves its hand empty) */
  src: number[];
  /** The frame's world scale at the fit (frameScale): if the runtime rescales the node, the shape grows with it */
  k: number;
  part: PartTag;
  /** End points of the core segment and the radius, in the joint's rigid frame (m) */
  a: V3;
  b: V3;
  r: number;
}

export interface BoxShape {
  kind: "box";
  bone: number[];
  src: number[];
  k: number;
  part: PartTag;
  /** Centre, orientation (x, y, z, w) and half extents, in the joint's rigid frame (m) */
  c: V3;
  q: [number, number, number, number];
  h: V3;
}

export type PartShape = CapsuleShape | BoxShape;

export interface FitInput {
  root: TransformNode;
  /** The part each joint stands for; a joint not listed takes its nearest listed ancestor's, and "body" if none */
  tags: Map<TransformNode, PartTag>;
  /** Joints whose held props are classed as shields or weapons */
  hands: Set<TransformNode>;
  /** The body's own meshes (a hand's mitt is arm, not a held prop) */
  bodyMeshes: Set<Node>;
  /** The nodes shapes may ride. Given (a humanoid's skeleton), a mesh rides the nearest of them above it, so hair locks, a perched parrot and dress
   * pivots fold into their joint (Zeus's beard was 40 nodes of its own). Left out (a machine), every joint is a frame: a catapult's arm pivot,
   * a mammoth's knees. */
  frames?: Set<TransformNode>;
}

/** A clustered mesh's box is joined into a bigger one when this share of its vertices lie inside that box, grown by CONTAIN_GROW */
const CONTAIN_SHARE = 0.7;
const CONTAIN_GROW = 0.15;
const CONTAIN_GROW_MIN = 0.02;
/** ...as long as the box round both is at most this many times the bigger one's: a Da Vinci tank's cannons lie mostly in its drum's grown box,
 * and joining them made one box 7.5 m wide */
const CONTAIN_GROWTH = 1.25;
/** In what a cluster fills (Cluster.fill), a piece counts as at least this thick (m) */
const FILL_MIN = 0.06;
/** ...or when the box round both is at most this many times their own two boxes together */
const UNION_SLACK = 1.35;
/** A pivot outside the skeleton whose meshes span this much (m) keeps a frame of its own (FitInput.frames) */
const PIVOT_KEEP = 0.3;
/** A cluster this many times longer than its next extent is a capsule */
const CAPSULE_LONG = 1.8;
const MIN_EXTENT = 0.01;
const MIN_RADIUS = 0.015;
/** A held prop is a shield when its middle extent is at least this share of its longest and its thinnest at most SHIELD_THIN of its middle */
const SHIELD_BROAD = 0.5;
const SHIELD_THIN = 0.35;
const SHIELD_MIN = 0.25;
/** ...and its biggest piece alone is a flat board taking this share of the whole's face: a pickaxe is flat and broad too, but it is a haft and a head */
const SHIELD_BOARD = 0.6;
/** A cluster is split in two (by its triangles, along one of its axes) when the two shapes take at most this share of the one shape's volume:
 * a scythe's curved blade, an anchor, a horse with its legs. Up to SPLIT_DEPTH times, and not below SPLIT_MIN (m) long. */
const SPLIT_GAIN = 0.6;
const SPLIT_DEPTH = 3;
const SPLIT_MIN = 0.15;

export function isJoint(n: Node | null | undefined): n is TransformNode {
  return n instanceof TransformNode && !(n instanceof AbstractMesh);
}

/** The node's path from `root`: its index among its parent's children, at each level down */
export function nodePath(root: TransformNode, node: TransformNode): number[] {
  const path: number[] = [];
  let n: Node = node;
  while (n !== root) {
    const parent = n.parent;
    if (!parent) throw new Error(`${node.name} is not under ${root.name}`);
    path.unshift(parent.getChildren().indexOf(n));
    n = parent;
  }
  return path;
}

/** The node a shape rides on, on the body under `root` (null when that body has no such node) */
export function shapeFrame(root: TransformNode, s: PartShape): TransformNode | null {
  const n = resolvePath(root, s.bone);
  return n instanceof TransformNode ? n : null;
}

export function resolvePath(root: TransformNode, path: readonly number[]): Node | null {
  let n: Node = root;
  for (const i of path) {
    const next: Node | undefined = n.getChildren()[i];
    if (!next) return null;
    n = next;
  }
  return n;
}

/** Whether the shape stands for something there now: its mesh is shown (by the game: an ?art design hides the old meshes by layer, which does not count) */
export function isShapeLive(root: TransformNode, s: PartShape): boolean {
  const m = resolvePath(root, s.src);
  return m instanceof AbstractMesh && m.isEnabled() && m.isVisible && m.visibility > 0;
}

/** A joint's world matrix with its scale taken out: the frame shapes are kept in */
export function rigidWorld(joint: TransformNode, out = new Matrix()): Matrix {
  const scale = new Vector3();
  const rot = new Quaternion();
  const pos = new Vector3();
  joint.getWorldMatrix().decompose(scale, rot, pos);
  return Matrix.ComposeToRef(Vector3.OneReadOnly, rot, pos, out);
}

/** A joint's world scale, one number (the cube root of its three) */
export function frameScale(joint: TransformNode): number {
  const scale = new Vector3();
  joint.getWorldMatrix().decompose(scale);
  return Math.cbrt(Math.abs(scale.x * scale.y * scale.z)) || 1;
}

/** Where the shape's frame is now: the joint's rigid world, grown evenly by however much the joint has been scaled since the fit (the runtime
 * shrinks a held stick of dynamite as it lights it) */
export function shapeWorld(joint: TransformNode, s: PartShape, out = new Matrix()): { world: Matrix; grow: number } {
  const scale = new Vector3();
  const rot = new Quaternion();
  const pos = new Vector3();
  joint.getWorldMatrix().decompose(scale, rot, pos);
  const grow = (Math.cbrt(Math.abs(scale.x * scale.y * scale.z)) || 1) / s.k;
  return { world: Matrix.ComposeToRef(new Vector3(grow, grow, grow), rot, pos, out), grow };
}

// Name rules read a node's own name: the body's generated names carry the unit's id ("0_legacy.flag_bearer_tdbi_torsoM"), and its props are
// often named after the unit too ("flagHelmet", "bannerPole"), so a rule matching anywhere in a name took the Flag Bearer's whole body for a flag.

/** The node's name without the body's generated prefix (the root's name up to "root") */
export function ownName(n: Node, root: TransformNode): string {
  const prefix = root.name.replace(/root$/, "");
  return prefix && n.name.startsWith(prefix) ? n.name.slice(prefix.length) : n.name;
}

/** A name's words: camelCase and snake_case split, digits dropped */
function words(name: string): string[] {
  return name.split(/(?=[A-Z])|[_\d.]+/).filter(Boolean).map((w) => w.toLowerCase());
}

/** Cloth that hangs free of the body gets no shape, as in TABS: a knight's cape flares 1.7 m wide round his legs. Cloth worn close (skirts, robes) keeps its shape. */
const CLOTH = /^(cape|cloak|banner|flag|streamer|ribbon|pennant|tassel)s?$/;
/** ...what a name starting with a cloth word goes on to name when it is the cloth itself (bannerCloth, flagEdge, ribbonA), not its pole or helmet */
const CLOTH_PART = /^(cloth|edge|tail|emblem|fabric|[a-z])$/;

function isHangingCloth(name: string): boolean {
  const w = words(name);
  if (w.length === 1) return /cape|cloak|banner|flag|streamer|ribbon|pennant|tassel/.test(w[0]);
  return w.slice(1).some((x) => CLOTH.test(x)) || (CLOTH.test(w[0]) && w.slice(1).every((x) => CLOTH_PART.test(x)));
}

/** Opaque effects: a fuse's spark rays flicker about the stick, smoke puffs, auras. ("glow" and "flare" name a glove and trousers too.) */
const EFFECT = /^(sparks?|smoke|embers?|aura)$/;
/** A mesh more see-through than this (material alpha) is an effect */
const SEE_THROUGH = 0.9;
/** A shield by name, carried or worn ("aegis" is a unit's name, not a shield) */
const SHIELD_NAME = /shield|buckler|pavise/i;

function isShieldName(n: Node, root: TransformNode): boolean {
  return SHIELD_NAME.test(ownName(n, root));
}

/** A machine's wheel by name (twheel, wheelRim), not a wheelbarrow's tub */
function isWheelName(n: Node, root: TransformNode): boolean {
  return words(ownName(n, root)).some((w) => w.includes("wheel") && !w.includes("barrow"));
}

/** A mesh that has a body to collide with: shown, solid, with vertices. See-through effects (auras, glows), ground decals and hanging cloth are left out. */
export function isSolidMesh(m: AbstractMesh, root: TransformNode): boolean {
  if (!m.isEnabled() || !m.isVisible || m.visibility < 1 || m.layerMask === 0) return false;
  // See-through: an aura or glow. A body drawn a shade translucent (the Swordcaster's ghostly legs, alpha .94) is still solid
  if ((m.material?.alpha ?? 1) < SEE_THROUGH || m.hasVertexAlpha) return false;
  if (m.getTotalVertices() === 0) return false;
  const name = ownName(m, root);
  if (isHangingCloth(name) || words(name).some((w) => EFFECT.test(w))) return false;
  const box = m.getBoundingInfo().boundingBox;
  const groundY = root.getAbsolutePosition().y;
  if (box.maximumWorld.y - box.minimumWorld.y < 0.05 && box.minimumWorld.y - groundY < 0.1) return false;
  return true;
}

/** The meshes shown on the body that get no shape, and why: coverage counts only solid meshes, so this is what it cannot see */
export function unshapedMeshes(root: TransformNode): string[] {
  const out: string[] = [];
  for (const m of root.getChildMeshes(false)) {
    if (!m.isEnabled() || !m.isVisible || m.visibility <= 0 || m.layerMask === 0 || m.getTotalVertices() === 0 || isSolidMesh(m, root)) continue;
    const name = ownName(m, root);
    const why = isHangingCloth(name) ? "cloth" : words(name).some((w) => EFFECT.test(w)) ? "effect" : (m.material?.alpha ?? 1) < SEE_THROUGH || m.hasVertexAlpha || m.visibility < 1 ? "see-through" : "ground";
    out.push(`${name} (${why})`);
  }
  return [...new Set(out)];
}

/** The frame `m`'s shapes ride (the nearest frame above it, the root at the last) and the item `m` is a piece of: the node just under that frame on its way */
function frameAndItem(m: AbstractMesh, root: TransformNode, frames?: Set<TransformNode>): { frame: TransformNode; item: TransformNode } {
  if (frames?.has(m)) return { frame: m, item: m };
  let item: TransformNode = m;
  let n = m.parent;
  while (n && n !== root && !(frames ? frames.has(n as TransformNode) : isJoint(n))) {
    item = n as TransformNode;
    n = n.parent;
  }
  return { frame: (n as TransformNode | null) ?? root, item };
}

function tagOf(joint: TransformNode, tags: Map<TransformNode, PartTag>): PartTag {
  let n: Node | null = joint;
  while (n) {
    const t = tags.get(n as TransformNode);
    if (t) return t;
    n = n.parent;
  }
  return "body";
}

// ---- Clusters: vertices in the joint's frame, boxed in a frame of their own ----

interface Frame {
  q: Quaternion;
  axes: [Vector3, Vector3, Vector3];
}

function frameOf(q: Quaternion): Frame {
  return {
    q,
    axes: [new Vector3(1, 0, 0).applyRotationQuaternion(q), new Vector3(0, 1, 0).applyRotationQuaternion(q), new Vector3(0, 0, 1).applyRotationQuaternion(q)],
  };
}

interface Box {
  min: V3;
  max: V3;
}

function boxIn(verts: Float32Array, f: Frame): Box {
  const min: V3 = [Infinity, Infinity, Infinity];
  const max: V3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < verts.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = f.axes[k];
      const d = verts[i] * a.x + verts[i + 1] * a.y + verts[i + 2] * a.z;
      if (d < min[k]) min[k] = d;
      if (d > max[k]) max[k] = d;
    }
  }
  return { min, max };
}

function extents(b: Box): V3 {
  return [Math.max(b.max[0] - b.min[0], MIN_EXTENT), Math.max(b.max[1] - b.min[1], MIN_EXTENT), Math.max(b.max[2] - b.min[2], MIN_EXTENT)];
}

function volume(b: Box): number {
  const e = extents(b);
  return e[0] * e[1] * e[2];
}

interface Cluster {
  part: PartTag;
  frame: Frame;
  verts: Float32Array;
  /** Triangles, three indices into verts each: a split keeps a triangle whole */
  tris: Uint32Array;
  /** Each triangle's mesh, as an index into meshes */
  owner: Uint16Array;
  box: Box;
  vol: number;
  /** The volume its pieces take: the sum of their own boxes */
  fill: number;
  meshes: AbstractMesh[];
}

function makeCluster(part: PartTag, frame: Frame, verts: Float32Array, tris: Uint32Array, meshes: AbstractMesh[], owner: Uint16Array = new Uint16Array(tris.length / 3)): Cluster {
  const box = boxIn(verts, frame);
  const vol = volume(box);
  // A thin piece (a lock of beard, a plate) counts as FILL_MIN thick: they join each other the way their boxes do
  const fill = extents(box).reduce((p, x) => p * Math.max(x, FILL_MIN), 1);
  return { part, frame, verts, tris, owner, box, vol, fill, meshes };
}

function setFrame(c: Cluster, frame: Frame): void {
  c.frame = frame;
  c.box = boxIn(c.verts, frame);
  c.vol = volume(c.box);
}

/** The frame of the vertices' principal axes (Jacobi on their covariance); null for too few */
function principalFrame(verts: Float32Array): Frame | null {
  const n = verts.length / 3;
  if (n < 4) return null;
  const m = [0, 0, 0];
  for (let i = 0; i < verts.length; i += 3) for (let k = 0; k < 3; k++) m[k] += verts[i + k] / n;
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < verts.length; i += 3) {
    for (let r = 0; r < 3; r++) for (let s = 0; s < 3; s++) C[r][s] += (verts[i + r] - m[r]) * (verts[i + s] - m[s]);
  }
  const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 24; sweep++) {
    if (C[0][1] ** 2 + C[0][2] ** 2 + C[1][2] ** 2 < 1e-20) break;
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(C[p][q]) < 1e-14) continue;
      const theta = (C[q][q] - C[p][p]) / (2 * C[p][q]);
      const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const cs = 1 / Math.sqrt(t * t + 1);
      const sn = t * cs;
      for (let k = 0; k < 3; k++) {
        const kp = C[k][p];
        const kq = C[k][q];
        C[k][p] = cs * kp - sn * kq;
        C[k][q] = sn * kp + cs * kq;
      }
      for (let k = 0; k < 3; k++) {
        const pk = C[p][k];
        const qk = C[q][k];
        C[p][k] = cs * pk - sn * qk;
        C[q][k] = sn * pk + cs * qk;
      }
      for (let k = 0; k < 3; k++) {
        const kp = V[k][p];
        const kq = V[k][q];
        V[k][p] = cs * kp - sn * kq;
        V[k][q] = sn * kp + cs * kq;
      }
    }
  }
  const a0 = new Vector3(V[0][0], V[1][0], V[2][0]).normalize();
  const a2 = Vector3.Cross(a0, new Vector3(V[0][1], V[1][1], V[2][1])).normalize();
  const a1 = Vector3.Cross(a2, a0).normalize();
  if (!Number.isFinite(a1.x + a2.x)) return null;
  return frameOf(Quaternion.RotationQuaternionFromAxis(a0, a1, a2));
}

/** Boxes the cluster in the tighter of its own frame and its principal axes: a curved blade or a horse's body sits askew in its mesh's frame */
function tighten(c: Cluster): void {
  const pf = principalFrame(c.verts);
  if (!pf) return;
  const box = boxIn(c.verts, pf);
  if (volume(box) < 0.98 * c.vol) setFrame(c, pf);
}

/** The cluster's triangles that `keep` takes, as a cluster of their own (null for none) */
function subCluster(c: Cluster, keep: (tri: number) => boolean): Cluster | null {
  const map = new Int32Array(c.verts.length / 3).fill(-1);
  const verts: number[] = [];
  const tris: number[] = [];
  const owners: number[] = [];
  const used = new Set<number>();
  for (let t = 0; t < c.tris.length; t += 3) {
    if (!keep(t / 3)) continue;
    for (let k = 0; k < 3; k++) {
      const v = c.tris[t + k];
      if (map[v] < 0) {
        map[v] = verts.length / 3;
        verts.push(c.verts[3 * v], c.verts[3 * v + 1], c.verts[3 * v + 2]);
      }
      tris.push(map[v]);
    }
    owners.push(c.owner[t / 3]);
    used.add(c.owner[t / 3]);
  }
  if (!tris.length) return null;
  // Only the meshes it holds, in the cluster's order (biggest first): the piece is live while the first of them is shown
  const kept = c.meshes.map((_, i) => i).filter((i) => used.has(i));
  const index = new Map(kept.map((i, j) => [i, j]));
  return makeCluster(c.part, c.frame, Float32Array.from(verts), Uint32Array.from(tris), kept.map((i) => c.meshes[i]), Uint16Array.from(owners, (o) => index.get(o)!));
}

/** The volume of the shape the cluster would become */
function shapeVolume(c: Cluster): number {
  const s = shapeIn(c, [], false);
  if (s.kind === "box") return 8 * s.h[0] * s.h[1] * s.h[2];
  const len = Math.hypot(s.a[0] - s.b[0], s.a[1] - s.b[1], s.a[2] - s.b[2]);
  return Math.PI * s.r * s.r * (len + (4 / 3) * s.r);
}

/** The cluster tightened, and split by its triangles wherever two shapes fit it much more closely than one (SPLIT_GAIN) */
function refine(c: Cluster, depth = 0): Cluster[] {
  tighten(c);
  const e = extents(c.box);
  if (depth >= SPLIT_DEPTH || c.tris.length < 6 || Math.max(...e) < SPLIT_MIN) return [c];
  let best: [Cluster, Cluster] | null = null;
  let bestVol = SPLIT_GAIN * shapeVolume(c);
  const centre = new Float32Array(c.tris.length / 3);
  for (let k = 0; k < 3; k++) {
    const a = c.frame.axes[k];
    for (let t = 0; t < c.tris.length; t += 3) {
      let d = 0;
      for (let j = 0; j < 3; j++) {
        const v = 3 * c.tris[t + j];
        d += c.verts[v] * a.x + c.verts[v + 1] * a.y + c.verts[v + 2] * a.z;
      }
      centre[t / 3] = d / 3;
    }
    for (const f of [0.25, 0.5, 0.75]) {
      const cut = c.box.min[k] + f * (c.box.max[k] - c.box.min[k]);
      const lo = subCluster(c, (t) => centre[t] < cut);
      const hi = subCluster(c, (t) => centre[t] >= cut);
      if (!lo || !hi) continue;
      tighten(lo);
      tighten(hi);
      const v = shapeVolume(lo) + shapeVolume(hi);
      if (v < bestVol) {
        bestVol = v;
        best = [lo, hi];
      }
    }
  }
  return best ? [...refine(best[0], depth + 1), ...refine(best[1], depth + 1)] : [c];
}

function shareInside(verts: Float32Array, f: Frame, b: Box): number {
  const e = extents(b);
  const grow = e.map((x) => Math.max(x * CONTAIN_GROW, CONTAIN_GROW_MIN));
  let inside = 0;
  for (let i = 0; i < verts.length; i += 3) {
    let ok = true;
    for (let k = 0; k < 3 && ok; k++) {
      const a = f.axes[k];
      const d = verts[i] * a.x + verts[i + 1] * a.y + verts[i + 2] * a.z;
      ok = d >= b.min[k] - grow[k] && d <= b.max[k] + grow[k];
    }
    if (ok) inside++;
  }
  return inside / (verts.length / 3);
}

function concat(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

/** b's triangles after a's, b's indices moved past a's `aVerts` vertices */
function concatTris(a: Uint32Array, b: Uint32Array, aVerts: number): Uint32Array {
  const out = new Uint32Array(a.length + b.length);
  out.set(a);
  for (let i = 0; i < b.length; i++) out[a.length + i] = b[i] + aVerts;
  return out;
}

/** b's triangle owners after a's, moved past a's `aMeshes` meshes */
function concatOwners(a: Uint16Array, b: Uint16Array, aMeshes: number): Uint16Array {
  const out = new Uint16Array(a.length + b.length);
  out.set(a);
  for (let i = 0; i < b.length; i++) out[a.length + i] = b[i] + aMeshes;
  return out;
}

/** Joins `small` into `big` when it fits; returns whether it did */
function tryJoin(big: Cluster, small: Cluster): boolean {
  const verts = concat(big.verts, small.verts);
  const union = boxIn(verts, big.frame);
  // A piece inside may grow the box a little, but only against what the box holds, so it can't grow a little at a time without end
  const contained = shareInside(small.verts, big.frame, big.box) >= CONTAIN_SHARE && volume(union) <= Math.max(1.001 * big.vol, CONTAIN_GROWTH * big.fill);
  // Against what the two take up, not their boxes: a ring of cannons chained one barrel at a time, each join passing against a box that was
  // mostly empty already
  if (!contained && volume(union) > UNION_SLACK * (big.fill + small.fill)) return false;
  big.tris = concatTris(big.tris, small.tris, big.verts.length / 3);
  big.owner = concatOwners(big.owner, small.owner, big.meshes.length);
  big.verts = verts;
  big.box = union;
  big.vol = volume(union);
  if (!contained) big.fill += small.fill;
  big.meshes.push(...small.meshes);
  return true;
}

function clusterAll(pieces: Cluster[]): Cluster[] {
  const sorted = [...pieces].sort((a, b) => b.vol - a.vol);
  const clusters: Cluster[] = [];
  for (const p of sorted) {
    if (!clusters.some((c) => c.part === p.part && tryJoin(c, p))) clusters.push(p);
  }
  // Clusters grown in the first pass may now take each other in
  for (let changed = true; changed; ) {
    changed = false;
    clusters.sort((a, b) => b.vol - a.vol);
    outer: for (let i = 0; i < clusters.length; i++) {
      for (let j = clusters.length - 1; j > i; j--) {
        if (clusters[i].part === clusters[j].part && tryJoin(clusters[i], clusters[j])) {
          clusters.splice(j, 1);
          changed = true;
          break outer;
        }
      }
    }
  }
  return clusters;
}

function v3(v: Vector3): V3 {
  return [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)];
}

function shapeOf(c: Cluster, root: TransformNode, frame: TransformNode, forceBox = false): PartShape {
  const bone = nodePath(root, frame);
  const shape = shapeIn(c, bone, forceBox);
  shape.src = nodePath(root, c.meshes[0]);
  shape.k = +frameScale(frame).toFixed(5);
  return shape;
}

function shapeIn(c: Cluster, bone: number[], forceBox: boolean): PartShape {
  const e = extents(c.box);
  const centreLocal = [0, 1, 2].map((k) => (c.box.min[k] + c.box.max[k]) / 2);
  const centre = c.frame.axes[0].scale(centreLocal[0]).add(c.frame.axes[1].scale(centreLocal[1])).add(c.frame.axes[2].scale(centreLocal[2]));
  const order = [0, 1, 2].sort((i, j) => e[j] - e[i]);
  if (!forceBox && e[order[0]] >= CAPSULE_LONG * e[order[1]]) {
    // Sized to the vertices and not to the box: a box's corners lie outside a capsule as wide as the box, and a flat plate at the edge of a
    // cluster is all corners. The radius reaches the farthest vertex from the axis; each end goes just far enough for its cap to cover the rest.
    const u = c.frame.axes[order[0]];
    const d = new Array<number>(c.verts.length / 3);
    const t = new Array<number>(c.verts.length / 3);
    let r = MIN_RADIUS;
    for (let i = 0, j = 0; i < c.verts.length; i += 3, j++) {
      const x = c.verts[i] - centre.x;
      const y = c.verts[i + 1] - centre.y;
      const z = c.verts[i + 2] - centre.z;
      t[j] = x * u.x + y * u.y + z * u.z;
      d[j] = Math.sqrt(Math.max(0, x * x + y * y + z * z - t[j] * t[j]));
      r = Math.max(r, d[j]);
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (let j = 0; j < t.length; j++) {
      const reach = Math.sqrt(Math.max(0, r * r - d[j] * d[j]));
      lo = Math.min(lo, t[j] + reach);
      hi = Math.max(hi, t[j] - reach);
    }
    if (lo > hi) lo = hi = (lo + hi) / 2;
    return { kind: "capsule", bone, src: [], k: 1, part: c.part, a: v3(centre.add(u.scale(lo))), b: v3(centre.add(u.scale(hi))), r: +(r + 0.0005).toFixed(4) };
  }
  const q = c.frame.q;
  return { kind: "box", bone, src: [], k: 1, part: c.part, c: v3(centre), q: [+q.x.toFixed(5), +q.y.toFixed(5), +q.z.toFixed(5), +q.w.toFixed(5)], h: [+(e[0] / 2).toFixed(4), +(e[1] / 2).toFixed(4), +(e[2] / 2).toFixed(4)] };
}

/** The box's biggest face (m²) */
function face(b: Box): number {
  const e = extents(b).sort((x, y) => y - x);
  return e[0] * e[1];
}

function isShieldLike(b: Box): boolean {
  const e = extents(b).sort((x, y) => y - x);
  return e[0] >= SHIELD_MIN && e[1] >= SHIELD_BROAD * e[0] && e[2] <= SHIELD_THIN * e[1];
}

/** Fits the shapes of the unit under `input.root`. World matrices are brought up to date first. */
export function fitShapes(input: FitInput): PartShape[] {
  const { root } = input;
  root.computeWorldMatrix(true);
  for (const n of root.getDescendants(false)) (n as TransformNode).computeWorldMatrix?.(true);

  // Something big enough to matter as it moves keeps a frame of its own, whatever the runtime does to it: a pivot outside the skeleton (a
  // perched crow, wings) or a prop hung on a joint (a carried safe, which the runtime lifts off the hip). A smaller one (a lock of Zeus's beard,
  // a belt pouch) folds into the joint above it. Props in a hand already ride themselves.
  let frames = input.frames;
  if (frames) {
    frames = new Set(frames);
    const span = (n: TransformNode): number => {
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      const own = n instanceof AbstractMesh ? [n] : [];
      for (const m of [...own, ...n.getChildMeshes(false)]) {
        if (!isSolidMesh(m, root)) continue;
        const b = m.getBoundingInfo().boundingBox;
        const a = b.minimumWorld.asArray();
        const c = b.maximumWorld.asArray();
        for (let k = 0; k < 3; k++) {
          lo[k] = Math.min(lo[k], a[k]);
          hi[k] = Math.max(hi[k], c[k]);
        }
      }
      return Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    };
    for (const n of root.getDescendants(false) as TransformNode[]) {
      if (frames.has(n)) continue;
      const pivot = isJoint(n);
      const prop = n instanceof AbstractMesh && !input.bodyMeshes.has(n) && !(n.parent instanceof AbstractMesh) && !input.hands.has(n.parent as TransformNode);
      if ((pivot || prop) && span(n) >= PIVOT_KEEP) frames.add(n);
    }
  }

  // Meshes by joint, then by item (the prop or body part each is a piece of)
  const byJoint = new Map<TransformNode, Map<TransformNode, AbstractMesh[]>>();
  for (const m of root.getChildMeshes(false)) {
    if (!isSolidMesh(m, root)) continue;
    const { frame, item } = frameAndItem(m, root, frames);
    const items = byJoint.get(frame) ?? new Map<TransformNode, AbstractMesh[]>();
    byJoint.set(frame, items);
    items.set(item, [...(items.get(item) ?? []), m]);
  }

  const shapes: PartShape[] = [];
  const inv = new Matrix();
  const toJoint = new Matrix();
  const scale = new Vector3();
  const rot = new Quaternion();
  const pos = new Vector3();
  const p = new Vector3();
  for (const [joint, items] of byJoint) {
    const jointPart = tagOf(joint, input.tags);
    const jointInv = rigidWorld(joint).invert();
    // Each mesh as a piece: its vertices in the frame `inv` undoes (the joint's or a held prop's), boxed in its own orientation
    const pieceOf = (m: AbstractMesh, part: PartTag, inv = jointInv): Cluster => {
      m.getWorldMatrix().multiplyToRef(inv, toJoint);
      toJoint.decompose(scale, rot, pos);
      const local = m.getVerticesData(VertexBuffer.PositionKind) ?? [];
      const verts = new Float32Array(local.length);
      for (let i = 0; i < local.length; i += 3) {
        Vector3.TransformCoordinatesFromFloatsToRef(local[i], local[i + 1], local[i + 2], toJoint, p);
        verts[i] = p.x;
        verts[i + 1] = p.y;
        verts[i + 2] = p.z;
      }
      const index = m.getIndices();
      const tris = index?.length ? Uint32Array.from(index) : Uint32Array.from({ length: verts.length / 3 - ((verts.length / 3) % 3) }, (_, i) => i);
      return makeCluster(part, frameOf(rot.clone()), verts, tris, [m]);
    };
    const bodyPieces: Cluster[] = [];
    for (const [item, meshes] of items) {
      const held = input.hands.has(joint) && !input.bodyMeshes.has(item);
      if (!held) {
        // A shield worn on the arm or back is a shield too
        const partOf = (m: AbstractMesh): PartTag =>
          isShieldName(joint, root) || isShieldName(item, root) || isShieldName(m, root) ? "shield" : jointPart === "body" && (isWheelName(item, root) || isWheelName(m, root)) ? "wheel" : jointPart;
        for (const m of meshes) bodyPieces.push(pieceOf(m, partOf(m)));
        continue;
      }
      // A held prop rides itself. Its whole box, in the frame of its biggest piece, says shield or weapon.
      rigidWorld(item, inv).invert();
      const pieces = meshes.map((m) => pieceOf(m, "weapon", inv)).sort((a, b) => b.vol - a.vol);
      let whole = pieces[0];
      for (const c of pieces.slice(1)) {
        whole = makeCluster("weapon", whole.frame, concat(whole.verts, c.verts), concatTris(whole.tris, c.tris, whole.verts.length / 3), [...whole.meshes, ...c.meshes], concatOwners(whole.owner, c.owner, whole.meshes.length));
      }
      const named = isShieldName(item, root) || meshes.some((m) => isShieldName(m, root));
      if (!named && isShieldLike(whole.box) && isShieldLike(pieces[0].box) && face(pieces[0].box) >= SHIELD_BOARD * face(whole.box)) {
        whole.part = "shield";
        tighten(whole);
        shapes.push(shapeOf(whole, root, item, true));
      } else {
        // A shield by name is fitted like a weapon, its pieces split as they need (a curved scutum, a slab with moss on top), and tagged a shield
        for (const p of pieces) if (named) p.part = "shield";
        for (const c of clusterAll(pieces)) for (const r of refine(c)) shapes.push(shapeOf(r, root, item));
      }
    }
    for (const c of clusterAll(bodyPieces)) for (const r of refine(c)) shapes.push(shapeOf(r, root, joint));
  }
  return shapes;
}

// ---- Placing shapes on a body, and how well they cover it ----

export interface PlacedCapsule {
  kind: "capsule";
  a: Vector3;
  b: Vector3;
  r: number;
}

export interface PlacedBox {
  kind: "box";
  c: Vector3;
  axes: [Vector3, Vector3, Vector3];
  h: V3;
}

export type PlacedShape = (PlacedCapsule | PlacedBox) & { part: PartTag };

/** The shape in world space on the body under `root` (null when the body has no such joint) */
export function placeShape(root: TransformNode, s: PartShape, joint = shapeFrame(root, s)): PlacedShape | null {
  if (!joint) return null;
  const { world: w, grow } = shapeWorld(joint, s);
  if (s.kind === "capsule") {
    return { kind: "capsule", part: s.part, a: Vector3.TransformCoordinates(Vector3.FromArray(s.a), w), b: Vector3.TransformCoordinates(Vector3.FromArray(s.b), w), r: s.r * grow };
  }
  const q = new Quaternion(...s.q);
  const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)].map((a) => Vector3.TransformNormal(a.applyRotationQuaternion(q), w).normalize()) as [Vector3, Vector3, Vector3];
  return { kind: "box", part: s.part, c: Vector3.TransformCoordinates(Vector3.FromArray(s.c), w), axes, h: [s.h[0] * grow, s.h[1] * grow, s.h[2] * grow] };
}

function inside(s: PlacedShape, p: Vector3, tol: number): boolean {
  if (s.kind === "capsule") {
    const ab = s.b.subtract(s.a);
    const len2 = ab.lengthSquared();
    const t = len2 > 0 ? Math.min(1, Math.max(0, Vector3.Dot(p.subtract(s.a), ab) / len2)) : 0;
    return Vector3.DistanceSquared(p, s.a.add(ab.scale(t))) <= (s.r + tol) ** 2;
  }
  const d = p.subtract(s.c);
  return s.axes.every((a, k) => Math.abs(Vector3.Dot(d, a)) <= s.h[k] + tol);
}

export interface Coverage {
  /** Solid vertices on the body, and how many lie in some shape (within `tol`) */
  verts: number;
  covered: number;
  /** Meshes with under 90% of their vertices covered, worst first */
  loose: { name: string; verts: number; covered: number }[];
  /** Shapes with no vertex of the body inside: floating loose */
  empty: number;
  shapes: number;
  /** Shapes not live now (their mesh hidden): left out of the rest */
  idle: number;
}

/** How well `shapes`, put on the body under `root`, cover its solid meshes (`meshes`, default: all of them) */
// The body's world matrices are read as they were last computed (by a draw, or by fitShapes), never forced: the battle reads some of them
// (hidden props a draw skips), and refreshing those from here shifted a seeded battle. Draw a frame before measuring a body that has moved.
export function measureCoverage(root: TransformNode, shapes: readonly PartShape[], meshes?: AbstractMesh[], tol = 0.01): Coverage {
  const live = shapes.filter((s) => isShapeLive(root, s));
  const placed = live.map((s) => placeShape(root, s)).filter((s): s is PlacedShape => !!s);
  const hits = new Array(placed.length).fill(0);
  const list = (meshes ?? root.getChildMeshes(false)).filter((m) => isSolidMesh(m, root));
  const result: Coverage = { verts: 0, covered: 0, loose: [], empty: 0, shapes: shapes.length, idle: shapes.length - live.length };
  const p = new Vector3();
  for (const m of list) {
    const local = m.getVerticesData(VertexBuffer.PositionKind) ?? [];
    const w = m.getWorldMatrix();
    let covered = 0;
    for (let i = 0; i < local.length; i += 3) {
      Vector3.TransformCoordinatesFromFloatsToRef(local[i], local[i + 1], local[i + 2], w, p);
      let any = false;
      for (let k = 0; k < placed.length; k++) {
        if (inside(placed[k], p, tol)) {
          hits[k]++;
          any = true;
        }
      }
      if (any) covered++;
    }
    const n = local.length / 3;
    result.verts += n;
    result.covered += covered;
    if (covered < 0.9 * n) result.loose.push({ name: m.name, verts: n, covered });
  }
  result.loose.sort((a, b) => a.covered / a.verts - b.covered / b.verts);
  result.empty = hits.filter((h) => h === 0).length + (live.length - placed.length);
  return result;
}
