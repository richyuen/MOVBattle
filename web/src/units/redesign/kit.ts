/// <reference types="vite/client" />
import { Color3, Mesh, Scene, TransformNode, type Material } from "@babylonjs/core";
import type { ArticulatedBody, BodyProportions } from "../bodyBuilder";
import { getMaterialFactory, type MatCategory } from "../materialFactory";

/** What a design gets to build one unit: the bare rig, its measurements and the team colour. Local +Z is the unit's front, +Y up, +X its right-hand side on screen when seen from behind. */
export interface DesignContext {
  scene: Scene;
  body: ArticulatedBody;
  unitId: string;
  team: number;
  teamColor: Color3;
  /** True when this build is a vehicle's linked crewman (e.g. the hwacha's rocketeer): a humanoid rig spawned under the vehicle's id, standing
   *  beside the machine. Draw the crewman then, not the machine; false for the machine itself and for every non-vehicle unit. */
  crew: boolean;
  /** Rig lengths in world units, read off the joints */
  m: RigMeasures;
  /** Parents a mesh to a joint, adds it to the unit and returns it */
  add(mesh: Mesh, joint: TransformNode, material?: Material): Mesh;
  mat(category: MatCategory, color: Color3, opts?: { emissive?: Color3; alpha?: number; roughness?: number; metallic?: number }): Material;
}

export interface RigMeasures {
  /** proportions.scale: multiply hand-picked sizes by it */
  s: number;
  hipY: number;
  torso: number;
  shoulderX: number;
  shoulderY: number;
  upperArm: number;
  foreArm: number;
  hipX: number;
  thigh: number;
  /** knee joint to the ground */
  shin: number;
  headH: number;
}

export interface UnitDesign {
  proportions?: Partial<BodyProportions>;
  build(ctx: DesignContext): void;
}

export interface ArtStyle {
  name: string;
  units: Record<string, UnitDesign>;
}

const loaders = import.meta.glob<{ default: ArtStyle }>("./styles/*.ts");
let active: ArtStyle | null = null;

/** The art style: Turned wood (`styles/wood.ts`) by default; `?art=<file in styles/>` picks another, `?art=none` draws the old look. */
export async function loadArtStyle(): Promise<string | null> {
  const id = new URLSearchParams(location.search).get("art") ?? "wood";
  const loader = id ? loaders[`./styles/${id}.ts`] : undefined;
  if (loader) active = (await loader()).default;
  return active?.name ?? null;
}

/** The unit ids the active style draws (the redesign scripts skip the rest, so a designer never sees an old look). */
export function artUnitIds(): string[] {
  return active ? Object.keys(active.units) : [];
}

export function activeDesign(unitId: string): UnitDesign | null {
  return active?.units[unitId] ?? null;
}

/** Hides everything the unit wore and builds the new design on the bare joints. Returns the new meshes. */
export function applyDesign(design: UnitDesign, scene: Scene, body: ArticulatedBody, unitId: string, team: number, teamColor: Color3, scale: number, crew = false): Mesh[] {
  // layerMask and not isVisible: the runtime toggles visibility on props and body parts
  for (const old of body.root.getChildMeshes(false)) old.layerMask = 0;
  const added: Mesh[] = [];
  const hipY = body.hip.position.y;
  const thigh = Math.abs(body.leftKnee.position.y);
  const m: RigMeasures = {
    s: scale,
    hipY,
    torso: body.neck.position.y,
    shoulderX: Math.abs(body.leftShoulder.position.x),
    shoulderY: body.leftShoulder.position.y,
    upperArm: Math.abs(body.leftElbow.position.y),
    foreArm: Math.abs(body.leftHand.position.y),
    hipX: Math.abs(body.leftHip.position.x),
    thigh,
    shin: hipY + body.leftHip.position.y - thigh,
    headH: body.headTop.position.y,
  };
  design.build({
    scene, body, unitId, team, teamColor, m, crew,
    add(mesh, joint, material) {
      mesh.parent = joint;
      if (material) mesh.material = material;
      added.push(mesh);
      return mesh;
    },
    mat: (category, color, opts) => getMaterialFactory().get(category, color, opts),
  });
  return added;
}
