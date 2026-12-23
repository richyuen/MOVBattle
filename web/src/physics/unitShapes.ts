// A unit's collision shapes (physics/shapes.ts), fitted once per unit type to a throwaway copy of its own rig.
//
// The copy is built as the game builds the unit (the factory with the same options, then the same steps main.ts takes after it: decorative
// stand-ins suppressed, a linked crewman's base body hidden). Its rig takes the active ?art design's proportions but not the design's meshes, so
// the shapes sit where the figure is drawn (rule 4 of docs/physics-plan.md, option B); the fit is cached per unit type and those proportions.
// Building it must not touch the battle (rule 3): Math.random is swapped for a seeded generator while it builds, the runtime id counter and the
// boards' are put back, and the copy is kept out of the shadows and disposed at once.
import { withPartsMerged } from "../units/redesign/wood/shop";
import { TransformNode, Vector3 } from "@babylonjs/core";
import { RuntimeUnit } from "../units/runtimeUnit";
import type { SpawnVisualOptions, UnitFactory } from "../units/unitFactory";
import { isVehicleUnit } from "../units/vehicleBuilder";
import type { ArticulatedBody } from "../units/bodyBuilder";
import { fitShapes, measureCoverage, ownName, resolvePath, type Coverage, type PartShape, type PartTag } from "./shapes";
import { PoseReader, poseError } from "./pose";
import { seededRandom, withOwnRandom } from "./random";
import { activeDesign } from "../units/redesign/kit";

/** How the game spawned a unit: what the fit build repeats */
export interface ShapeSpawn {
  options: SpawnVisualOptions;
  standinsSuppressed: boolean;
  primaryEmitterOff: boolean;
  baseBodyHidden: boolean;
}

export interface UnitFit {
  key: string;
  shapes: PartShape[];
  /** How well the shapes cover the rig they were fitted to */
  coverage: Coverage;
  /** Each shape's frame and mesh by their own names on the rig it was fitted to (checkFit: the live body must have the same at the same paths) */
  names: [string, string][];
}

const spawns = new WeakMap<RuntimeUnit, ShapeSpawn>();
const fits = new Map<string, UnitFit>();

export function recordSpawn(unit: RuntimeUnit, spawn: Partial<ShapeSpawn>): void {
  const was = spawns.get(unit) ?? { options: {}, standinsSuppressed: false, primaryEmitterOff: false, baseBodyHidden: false };
  spawns.set(unit, { ...was, ...spawn });
}

function keyOf(unitId: string, s: ShapeSpawn): string {
  const o = s.options;
  return JSON.stringify([unitId, !!o.forceArticulatedBody, !!o.suppressDecorativeOperators, o.visualOverride ?? null, s.standinsSuppressed, s.primaryEmitterOff, s.baseBodyHidden, activeDesign(unitId)?.proportions ?? null]);
}

/** The part each joint of a humanoid stands for. A machine's joints get none: all of it is "body", its wheels "wheel". */
function humanoidTags(body: ArticulatedBody): Map<TransformNode, PartTag> {
  const tags = new Map<TransformNode, PartTag>();
  const set = (part: PartTag, ...nodes: TransformNode[]) => nodes.forEach((n) => tags.set(n, part));
  set("torso", body.hip, body.torso);
  set("head", body.neck, body.headTop);
  set("arm", body.leftShoulder, body.leftElbow, body.leftHand, body.rightShoulder, body.rightElbow, body.rightHand);
  set("leg", body.leftHip, body.leftKnee, body.rightHip, body.rightKnee);
  return tags;
}

/**
 * The shapes of `unit`'s type, fitted on first use. By default they are fitted to the base rig (built to the art design's proportions); with
 * `drawn`, to the figure as drawn, the design's own meshes included: phase 4a's crowd contact takes its widths from these, since the
 * wood figures are much rounder than their rig (docs/physics-phase4.md).
 */
export function unitFit(factory: UnitFactory, unit: RuntimeUnit, drawn = false): UnitFit {
  const spawn = spawns.get(unit) ?? { options: {}, standinsSuppressed: false, primaryEmitterOff: false, baseBodyHidden: false };
  const key = keyOf(unit.definition.id, spawn) + (drawn ? ":drawn" : "");
  const known = fits.get(key);
  if (known) return known;
  const shadows = factory.shadowGenerator;
  factory.shadowGenerator = undefined;
  try {
    // A generator of its own for each fit, so a type's shapes do not depend on which types were fitted before it
    const fit = withOwnRandom(() => RuntimeUnit.withoutTakingIds(() => {
      const copy = withPartsMerged(() => factory.spawn(unit.definition, 0, Vector3.Zero(), { ...spawn.options, baseRigOnly: !drawn }));
      try {
        copy.setDecorativeStandinsSuppressed(spawn.standinsSuppressed);
        if (spawn.primaryEmitterOff) copy.setPrimaryEmitterEnabled(false);
        if (spawn.baseBodyHidden) copy.setBaseBodyVisible(false);
        const body = copy.body;
        const vehicle = isVehicleUnit(unit.definition.id) && !spawn.options.forceArticulatedBody;
        const tags = vehicle ? new Map<TransformNode, PartTag>() : humanoidTags(body);
        const shapes = fitShapes({
          root: body.root,
          tags,
          frames: vehicle ? undefined : new Set(tags.keys()),
          hands: vehicle ? new Set() : new Set([body.leftHand, body.rightHand]),
          bodyMeshes: new Set(body.allMeshes),
        });
        return { key, shapes, coverage: measureCoverage(body.root, shapes), names: shapes.map((s) => namesAt(body.root, s)) };
      } finally {
        copy.dispose();
      }
    }), seededRandom(0x5ba9e));
    fits.set(key, fit);
    return fit;
  } finally {
    factory.shadowGenerator = shadows;
  }
}

function namesAt(root: TransformNode, s: PartShape): [string, string] {
  const name = (path: readonly number[]) => {
    const n = resolvePath(root, path);
    // without the random four-letter tags the builders put in generated names (a crewman's "vehicle_operator_3jgm_torso")
    return n ? ownName(n, root).replace(/_[a-z0-9]{4}(?=_)/g, "") : "?";
  };
  return [name(s.bone), name(s.src)];
}

/**
 * Checks a live unit against its fit, outside a battle (it computes the body's world matrices): how many shapes land on a node of another name
 * than the one they were fitted to (an ?art design adds its meshes to the joints after the base rig's, so the paths should hold), and the
 * largest gap between physics' own pose (physics/pose.ts) and Babylon's over the shapes' frames.
 */
export function checkFit(factory: UnitFactory, unit: RuntimeUnit): { mismatched: number; examples: string[]; poseError: number } {
  const fit = unitFit(factory, unit);
  const root = unit.body.root;
  root.computeWorldMatrix(true);
  for (const n of root.getDescendants(false)) if (n instanceof TransformNode) n.computeWorldMatrix(true);
  let mismatched = 0;
  const examples: string[] = [];
  const frames: TransformNode[] = [];
  fit.shapes.forEach((s, i) => {
    const [bone, src] = namesAt(root, s);
    if (bone !== fit.names[i][0] || src !== fit.names[i][1]) {
      mismatched++;
      if (examples.length < 3) examples.push(`${fit.names[i][0]}/${fit.names[i][1]} -> ${bone}/${src}`);
    }
    const f = resolvePath(root, s.bone);
    if (f instanceof TransformNode) frames.push(f);
  });
  return { mismatched, examples, poseError: poseError(new PoseReader(), frames) };
}
