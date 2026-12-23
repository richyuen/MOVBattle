// How a man stood when the battle began, and the way back to it (main.ts: noted by enterSimulation, put back by standAsPlaced).
//
// A battle leaves its marks on the men who fight it: pistols thrown away, a pike let go, a heavy man's body swept off the field, a demon's shape, a
// stone still out of the hand, a turret left turned, and a hundred inner values besides (what he fights with, how he last fell, what he was about to
// do). Undone one by one, by name, some always stayed, and every new ability brought another. So nothing is undone by name: all of him is noted as the
// battle begins, his pieces and what he keeps in mind, and written back after it.
//
// His pieces are the nodes under his root, the old look a design hides among them (a weapon's node carries the pieces the design hung on it). No battle
// may dispose of one, only hide it or hang it elsewhere. What he keeps in mind is the fields of his RuntimeUnit and whatever they hold that is his own:
// plain objects, lists, maps, vectors, his animator. The very object a field held is put back with its old contents, since others may hold it too. What
// is not his own (Babylon's things, another man, his type's tables, a function) is put back as the field held it and never opened.
//
// What a battle built and hung on him is thrown out by whoever built it: what his own fields name before this, for after it they name it no more
// (RuntimeUnit.resetToSpawn), and what the battle keeps a list of when the field is cleared (SimulationSystem.clearField).
import { Color3, Color4, Matrix, Mesh, Quaternion, TransformNode, Vector2, Vector3, Vector4 } from "@babylonjs/core";
import { ProceduralAnimator } from "./proceduralAnimation";
import { RuntimeUnit } from "./runtimeUnit";
import { ChainWhip, SpinnerMaces } from "./secretDress";

/** Babylon's values: kept by what they say */
const VALUES = new Set<object>([Vector3, Quaternion, Color3, Vector2, Vector4, Color4, Matrix].map((kind) => kind.prototype));
/** Plain objects, and what he has a class of his own for: opened, and each thing in them kept */
const HIS_OWN = new Set<object>([Object, RuntimeUnit, ProceduralAnimator, ChainWhip, SpinnerMaces].map((kind) => kind.prototype));
/** His type's tables, shared by every man of it and written by none */
const TABLES = new Set(["definition", "visualConfig", "_ragdollProfile", "_crowdPhysicsProfile"]);
/** What others keep on him and look after themselves: his health bar (ui/healthBars.ts), the worker's word on him (mirror/unitMirror.ts), and who rides with him
 * and the safe they carry, men and things of their own that main.ts sends away after a battle and builds anew */
const NOT_HIS = new Set(["healthBarMesh", "healthBarBg", "healthBarWidth", "mirrored", "_linkedChildren", "_linkedDescriptors", "_safeCarry"]);

/** What Babylon last worked out for a node (private to it, 7.54: check again on an upgrade; what it offers in public works it out afresh to answer) */
type Worked = { _worldMatrix: Matrix; _absolutePosition: Vector3; _isAbsoluteSynced: boolean };

/** Notes a man as he stands; what it returns puts him back so */
export function keepAsPlaced(unit: RuntimeUnit): () => void {
  const back: (() => void)[] = [], seen = new Set<unknown>();

  const keep = (v: unknown): void => {
    if (v === null || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    const kind = Object.getPrototypeOf(v) as object;
    if (VALUES.has(kind)) {
      const value = v as Vector3, was = value.clone();
      back.push(() => { if (!value.equals(was)) value.copyFrom(was); });
    } else if (HIS_OWN.has(kind)) {
      if (kind === RuntimeUnit.prototype && v !== unit) return; // (another man)
      const o = v as Record<string, unknown>, his = (k: string): boolean => v !== unit || !NOT_HIS.has(k);
      const keys = Object.keys(o).filter(his), was = keys.map((k) => o[k]);
      back.push(() => {
        keys.forEach((k, i) => { if (o[k] !== was[i]) o[k] = was[i]; });
        const had = new Set(keys);
        for (const k of Object.keys(o)) if (!had.has(k) && his(k)) o[k] = undefined;
      });
      keys.forEach((k, i) => { if (!TABLES.has(k)) keep(was[i]); });
    } else if (Array.isArray(v)) {
      const was = v.slice();
      back.push(() => { v.length = was.length; for (let i = 0; i < was.length; i++) v[i] = was[i]; });
      for (const x of was) keep(x);
    } else if (v instanceof Map) {
      const was = [...v];
      back.push(() => { v.clear(); for (const [k, x] of was) v.set(k, x); });
      for (const [k, x] of was) { keep(k); keep(x); }
    } else if (v instanceof Set) {
      const was = [...v];
      back.push(() => { v.clear(); for (const x of was) v.add(x); });
      for (const x of was) keep(x);
    } else if (ArrayBuffer.isView(v)) {
      const list = v as Float64Array, was = list.slice();
      back.push(() => list.set(was));
    }
  };
  keep(unit);

  // His pieces, a hundred and sixty of them on a man: a line each, and their numbers in one row, so that an army is noted within a frame
  const pieces = [unit.body.root, ...unit.body.root.getDescendants(false)].filter((n): n is TransformNode => n instanceof TransformNode).map((n) => {
    const mesh = n instanceof Mesh ? n : null;
    if (!mesh) keep(n.metadata); // (a sword of the Swordcaster's ring counts down in it)
    return { n, mesh, parent: n.parent, position: n.position, rotation: n.rotation, turn: n.rotationQuaternion, scaling: n.scaling, on: n.isEnabled(false),
      isVisible: mesh?.isVisible, visibility: mesh?.visibility, material: mesh?.material, group: mesh?.renderingGroupId };
  });
  const stood = new Float64Array(pieces.length * 13), worlds = new Float32Array(pieces.length * 16);
  pieces.forEach(({ n, position, rotation, turn, scaling }, i) => {
    let at = i * 13;
    for (const v of [position, rotation, scaling]) { stood[at++] = v.x; stood[at++] = v.y; stood[at++] = v.z; }
    if (turn) { stood[at++] = turn.x; stood[at++] = turn.y; stood[at++] = turn.z; stood[at] = turn.w; }
    // Where Babylon last had it, too: the animator reads some of that as it lies, and for a piece its batch draws no frame works it out again (how wide
    // the Stoner's rock is, by which he holds his hands apart). Read as it lies here as well: to ask for it would work it out
    (n as unknown as Worked)._worldMatrix.copyToArray(worlds, i * 16);
  });
  back.push(() => pieces.forEach((was, i) => {
    const { n, mesh, position, rotation, turn, scaling } = was;
    if (n.isDisposed()) return; // (a wood chip, or his health bar: the page's own, come and gone meanwhile)
    if (n.parent !== was.parent) n.parent = was.parent;
    // The vectors themselves, for some moves hang a new one on the piece, and then what they say
    if (n.position !== position) n.position = position;
    if (n.scaling !== scaling) n.scaling = scaling;
    if (n.rotation !== rotation) n.rotation = rotation;
    if (n.rotationQuaternion !== turn) n.rotationQuaternion = turn; // (after the angles, which take it off)
    let at = i * 13;
    for (const v of [position, rotation, scaling]) {
      const x = stood[at++], y = stood[at++], z = stood[at++];
      if (v.x !== x || v.y !== y || v.z !== z) v.copyFromFloats(x, y, z);
    }
    if (turn) turn.copyFromFloats(stood[at], stood[at + 1], stood[at + 2], stood[at + 3]);
    if (n.isEnabled(false) !== was.on) n.setEnabled(was.on);
    if (mesh) {
      if (mesh.isVisible !== was.isVisible) mesh.isVisible = was.isVisible!;
      if (mesh.visibility !== was.visibility) mesh.visibility = was.visibility!;
      if (mesh.material !== was.material) mesh.material = was.material!;
      if (mesh.renderingGroupId !== was.group) mesh.renderingGroupId = was.group!;
      // (not its layer: the batches move a piece they draw onto one of their own, units/drawBatch.ts)
    }
    const worked = n as unknown as Worked, w = i * 16;
    Matrix.FromArrayToRef(worlds, w, worked._worldMatrix);
    worked._isAbsoluteSynced = false;
    worked._absolutePosition.copyFromFloats(worlds[w + 12], worlds[w + 13], worlds[w + 14]);
    n.markAsDirty(); // (whoever does ask has it worked out from what the piece says now)
  }));
  // The two paints that are his alone, which a potion dyes and a spell lights
  for (const paint of new Set([unit.body.bodyMaterial, unit.body.skinMaterial])) {
    const { baseColor, emissiveColor } = paint;
    keep(baseColor);
    keep(emissiveColor);
    back.push(() => {
      if (paint.baseColor !== baseColor) paint.baseColor = baseColor;
      if (paint.emissiveColor !== emissiveColor) paint.emissiveColor = emissiveColor;
    });
  }
  return () => { for (const b of back) b(); };
}
