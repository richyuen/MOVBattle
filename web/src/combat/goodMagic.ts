import { Color3, FresnelParameters, Mesh, MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import { TEAM_COLORS } from "../data/factionColors";
import type { RuntimeUnit } from "../units/runtimeUnit";

/** [R] 489 Aegis Shield rebuild (good.celestial_aegis.red.png, reference/factions/good.jpg, card Appearance
 * "see through shield with a faded yellow border"; six team-coloured orbs inside).
 * Spec read off the renders:
 * - a sphere 6 m across (three units), centred 1.7 m up, standing from spawn; no collision with bodies.
 * - near-clear glass: everything behind and inside keeps its colour. Face-on alpha ~.02; the alpha stays
 *   under ~.1 out to 90% of the disc radius and climbs to ~.6 only in the last few percent: a thin rim.
 * - the rim is a faded pale yellow; face-on the (nearly invisible) tint is cream. No drawn rings.
 * - six soft orbs at chest height, ~1.8 m out, in the team colour lifted a quarter toward white,
 *   never over 1 in any channel (at 1.6x the blue team's orbs blew out white).
 * Babylon fresnel term t = |n.v|^power is 1 face-on and 0 at the silhouette; the opacity fresnel ADDS
 * left*(1-t) + right*t to alpha. A power under 1 keeps t near 1 until the very edge, so the rim is thin;
 * at power 3 (488) half the disc sat at alpha .2-.5 and read as an opaque amber wash.
 * Built once per unit: a second call returns the field already on her root. */
const AEGIS = { diameter: 6, lift: 1.7, power: .25, rimAlpha: .62, faceAlpha: .02,
  rim: new Color3(1, .82, .3), face: new Color3(1, .97, .86), orbs: 6, orbOut: 1.8, orbBob: .45, orbR: .17, orbWhite: .25 };
export function aegisField(root0: TransformNode): TransformNode {
  const had = root0.getChildren().find(n => n.name === "aegisField");
  if (had instanceof TransformNode) return had;
  const scene = root0.getScene(), root = new TransformNode("aegisField", scene);
  root.parent = root0; root.position.y = AEGIS.lift;
  const glass = new StandardMaterial("aegisGlass", scene);
  // all colour from the emissive (diffuse black, unlit), so the sun and the IBL never tint the glass
  glass.diffuseColor = Color3.Black(); glass.specularColor = Color3.Black(); glass.emissiveColor = Color3.White();
  glass.alpha = 0; glass.backFaceCulling = true; glass.disableLighting = true;
  const a = (v: number) => new Color3(v, v, v);
  glass.opacityFresnelParameters = new FresnelParameters({ leftColor: a(AEGIS.rimAlpha), rightColor: a(AEGIS.faceAlpha), bias: 0, power: AEGIS.power });
  glass.emissiveFresnelParameters = new FresnelParameters({ leftColor: AEGIS.rim, rightColor: AEGIS.face, bias: 0, power: AEGIS.power });
  // only the outer shell: inner faces would read their fresnel as all rim (look 488)
  const sphere = MeshBuilder.CreateSphere("aegisTransparentField", { diameter: AEGIS.diameter, segments: 32 }, scene);
  sphere.parent = root; sphere.material = glass; sphere.isPickable = false;
  scene.getGlowLayerByName("glow")?.addExcludedMesh(sphere);
  return root;
}

/** Six soft team-light satellites float inside the field at chest height (from spawn; the battle spins them). */
export function aegisOrbits(root0: TransformNode, team: Color3): TransformNode {
  const had = root0.getChildren().find(n => n.name === "aegisOrbit");
  if (had instanceof TransformNode) return had;
  const scene = root0.getScene(), root = new TransformNode("aegisOrbit", scene);
  root.parent = root0; root.position.y = AEGIS.lift;
  const mat = new StandardMaterial("aegisOrbitLight", scene);
  const tint = Color3.Lerp(team, Color3.White(), AEGIS.orbWhite);
  mat.diffuseColor = Color3.Black(); mat.specularColor = Color3.Black();
  mat.emissiveColor = new Color3(Math.min(1, tint.r), Math.min(1, tint.g), Math.min(1, tint.b)); mat.disableLighting = true;
  for (let k = 0; k < AEGIS.orbs; k++) {
    const ang = k * 2 * Math.PI / AEGIS.orbs, orb = MeshBuilder.CreateSphere("aegisOrbitOrb", { diameter: AEGIS.orbR * 2, segments: 8 }, scene);
    orb.parent = root; orb.position.set(Math.sin(ang) * AEGIS.orbOut, Math.sin(ang * 2) * AEGIS.orbBob, Math.cos(ang) * AEGIS.orbOut); orb.material = mat;
  }
  return root;
}

/** [S] 485 Shockwave Hammer (card Characteristics: "summon a giant glowing
 * hammer on top of enemy units, in which will smash down"). Spec: a pale-gold
 * see-through hammer about 1.5 men tall: haft 2.6 m, head 1.5 x .8 x .8 m with
 * brighter faces, hinged at the haft's foot (the returned node's origin) and
 * standing along its +Y; the caller swings the hinge's x rotation. */
export function paladinGiantHammer(unit: RuntimeUnit): TransformNode {
  const scene = unit.body.root.getScene(), hinge = new TransformNode("paladinHammerHinge", scene);
  const glow = new StandardMaterial("paladinHammerGlow", scene);
  glow.emissiveColor = new Color3(1, .86, .45); glow.alpha = .78; glow.disableLighting = true;
  const face = new StandardMaterial("paladinHammerFace", scene);
  face.emissiveColor = new Color3(1.25, 1.15, .8); face.alpha = .9; face.disableLighting = true;
  const haft = MeshBuilder.CreateCylinder("paladinGiantHaft", { height: 2.6, diameter: .2, tessellation: 6 }, scene);
  haft.parent = hinge; haft.position.y = 1.3; haft.material = glow;
  const head = MeshBuilder.CreateBox("paladinGiantHead", { width: .8, height: .8, depth: 1.5 }, scene);
  head.parent = hinge; head.position.y = 2.6; head.material = glow;
  for (const side of [-1, 1]) {
    const plate = MeshBuilder.CreateBox("paladinGiantFace", { width: .62, height: .62, depth: .06 }, scene);
    plate.parent = head; plate.position.z = side * .76; plate.material = face;
  }
  return hinge;
}

/** [S] 486 Chronomancer Transformation (good.chronomancer.png): bright white
 * and pale-gold cubes drift round the transformed man. Spec: ten cubes .14-.26
 * m, on a 1.4 m circle round his root, at .3-2.1 m, every second one gold;
 * the caller turns the node. */
export function chronoLights(unit: RuntimeUnit): TransformNode {
  const scene = unit.body.root.getScene(), root = new TransformNode("chronoLights", scene);
  root.parent = unit.body.root;
  const white = new StandardMaterial("chronoLightWhite", scene);
  white.emissiveColor = new Color3(1.3, 1.3, 1.2); white.disableLighting = true;
  const gold = new StandardMaterial("chronoLightGold", scene);
  gold.emissiveColor = new Color3(1.2, .95, .4); gold.disableLighting = true;
  for (let k = 0; k < 10; k++) {
    const a = k * Math.PI * 2 / 10, size = .14 + (k % 3) * .06;
    const cube = MeshBuilder.CreateBox("chronoLightCube", { size }, scene);
    cube.parent = root; cube.position.set(Math.sin(a) * 1.4, .3 + ((k * 7) % 10) * .2, Math.cos(a) * 1.4);
    cube.rotation.set(k * .7, k * 1.1, k * .4); cube.material = k % 2 ? gold : white;
  }
  return root;
}

/** The lit ring of the transformed Chronomancer: the gold turns to glowing gold-white. */
export function chronoRingLit(scene: import("@babylonjs/core").Scene): StandardMaterial {
  const lit = new StandardMaterial("chronoRingLit", scene);
  lit.emissiveColor = new Color3(1.35, 1.1, .55); lit.disableLighting = true;
  return lit;
}

/*
 * The Chronomancer's two forms (SimulationSystem CHRONO). Everything here is built at battle time and parented to his own nodes, so it is drawn over
 * either art (a spawn-time mesh would be hidden with the old look under a redesign). Sizes are in his body's own units, from its metrics.
 * - hand cubes: four small glowing cubes circling each fist (eight in all), his first-form weapon;
 * - clock: a dial standing behind his shoulders whose single hand goes once round over his eight landed hits (drawn only where the old look's
 *   back ring is hidden; under ?art=none that ring is the clock);
 * - wings: two mosaic wings of coloured glass tiles, shown from the transformation;
 * - eye: the hidden eye in his chest, opened at the transformation; the laser leaves it.
 */
export const CHRONO_LOOK = {
  cube: .14, cubeOrbit: .24, cubesPerHand: 4,
  dial: .27, dialBack: .32, rimC: new Color3(.95, .68, .25), faceC: new Color3(.85, .8, .65), faceAlpha: .14, handC: new Color3(.25, .2, .45),
  tile: .3, wingRows: 5, wingTiles: [new Color3(.25, .85, 1.1), new Color3(1.2, .9, .3), new Color3(1.1, 1.1, 1.05), new Color3(.7, .35, 1.1)], wingAlpha: .82,
  eye: .13, eyeC: new Color3(1.5, 1.3, .7), pupilC: new Color3(.1, .05, .2),
};

function chronoMat(scene: import("@babylonjs/core").Scene, name: string, c: Color3, alpha = 1): StandardMaterial {
  const m = new StandardMaterial(name, scene);
  m.emissiveColor = c; m.diffuseColor = Color3.Black(); m.specularColor = Color3.Black(); m.disableLighting = true; m.alpha = alpha;
  if (alpha < 1) m.backFaceCulling = false;
  return m;
}

export interface ChronoRig {
  /** One circling node per fist (left, right), each with its cubes */
  orbits: TransformNode[];
  cubes: Mesh[][];
  /** The dial behind his shoulders and its hand; null where the old look's ring stands in for it */
  clock: TransformNode | null;
  clockHand: TransformNode | null;
  wings: TransformNode;
  wingHalves: TransformNode[];
  eye: Mesh;
  dispose(): void;
}

export function chronoRig(unit: RuntimeUnit, oldRingShown: boolean): ChronoRig {
  const L = CHRONO_LOOK, b = unit.body, scene = b.root.getScene(), m = b.metrics, H = m.headTopY;
  const owned: TransformNode[] = [], mats: StandardMaterial[] = [];
  const mat = (name: string, c: Color3, alpha = 1): StandardMaterial => { const x = chronoMat(scene, name, c, alpha); mats.push(x); return x; };
  const white = mat("chronoCubeWhite", new Color3(1.5, 1.45, 1.25)), gold = mat("chronoCubeGold", new Color3(1.3, .95, .4));

  const orbits: TransformNode[] = [], cubes: Mesh[][] = [];
  for (const hand of [b.leftHand, b.rightHand]) {
    const orbit = new TransformNode("chronoHandOrbit", scene); orbit.parent = hand; owned.push(orbit);
    const row: Mesh[] = [];
    for (let k = 0; k < L.cubesPerHand; k++) {
      const a = k * Math.PI * 2 / L.cubesPerHand;
      const cube = MeshBuilder.CreateBox("chronoHandCube", { size: L.cube }, scene);
      cube.parent = orbit; cube.position.set(Math.sin(a) * L.cubeOrbit, (k % 2 ? .05 : -.05), Math.cos(a) * L.cubeOrbit);
      cube.rotation.set(k * .8, k * .5, 0); cube.material = k % 2 ? gold : white; cube.isPickable = false;
      row.push(cube);
    }
    orbits.push(orbit); cubes.push(row);
  }

  let clock: TransformNode | null = null, clockHand: TransformNode | null = null;
  if (!oldRingShown) {
    const R = H * L.dial;
    clock = new TransformNode("chronoClock", scene); clock.parent = b.root; owned.push(clock);
    clock.position.set(0, H * .78, -H * L.dialBack * .5 - R * .15);
    const rim = MeshBuilder.CreateTorus("chronoClockRim", { diameter: R * 2, thickness: R * .09, tessellation: 32 }, scene);
    rim.parent = clock; rim.rotation.x = Math.PI / 2; rim.material = mat("chronoClockRimMat", L.rimC);
    const face = MeshBuilder.CreateDisc("chronoClockFace", { radius: R * .96, tessellation: 32, sideOrientation: Mesh.DOUBLESIDE }, scene);
    face.parent = clock; face.material = mat("chronoClockFaceMat", L.faceC, L.faceAlpha);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, tick = MeshBuilder.CreateBox("chronoClockTick", { width: R * .06, height: R * .2, depth: R * .04 }, scene);
      tick.parent = clock; tick.position.set(Math.sin(a) * R * .8, Math.cos(a) * R * .8, -.01); tick.rotation.z = -a; tick.material = rim.material;
    }
    clockHand = new TransformNode("chronoClockHand", scene); clockHand.parent = clock;
    const needle = MeshBuilder.CreateBox("chronoClockNeedle", { width: R * .07, height: R * .78, depth: R * .04 }, scene);
    needle.parent = clockHand; needle.position.set(0, R * .39, -.02); needle.material = mat("chronoClockHandMat", L.handC);
    for (const n of [rim, face, needle]) n.isPickable = false;
    // kept out of the glow: lit, a dial this size blooms into a white disc over the whole man
    for (const n of clock.getChildMeshes(false)) scene.getGlowLayerByName("glow")?.addExcludedMesh(n as Mesh);
  }

  // Mosaic wings: rows of glass tiles, shorter toward the bottom, swept up and back
  const wings = new TransformNode("chronoWings", scene); wings.parent = b.root; owned.push(wings);
  wings.position.set(0, H * .8, -H * .2);
  const tileMats = L.wingTiles.map((c, i) => mat("chronoWingTile" + i, c, L.wingAlpha));
  const wingHalves: TransformNode[] = [];
  for (const side of [-1, 1]) {
    const half = new TransformNode("chronoWing", scene); half.parent = wings; half.position.x = side * H * .1; wingHalves.push(half);
    for (let r = 0; r < L.wingRows; r++) {
      for (let c = 0; c < L.wingRows + 1 - r; c++) {
        const tile = MeshBuilder.CreatePlane("chronoWingTile", { size: L.tile * H / 1.8 * .92, sideOrientation: Mesh.DOUBLESIDE }, scene);
        const step = L.tile * H / 1.8;
        tile.parent = half; tile.position.set(side * (step * .6 + c * step), step * (1.2 - r) + c * step * .32, 0);
        tile.rotation.z = side * (.15 + c * .06); tile.material = tileMats[(r + c * 3 + (side > 0 ? 1 : 0)) % tileMats.length]; tile.isPickable = false;
      }
    }
  }
  wings.setEnabled(false);

  // The chest eye: a glowing almond with a dark pupil, closed (hidden) until he transforms
  const eye = MeshBuilder.CreateSphere("chronoEye", { diameter: L.eye * H / 1.8 * 2, segments: 10 }, scene);
  eye.parent = b.root; eye.position.set(0, H * .6, H * .13); eye.scaling.set(1.5, .8, .45); eye.material = mat("chronoEyeMat", L.eyeC); eye.isPickable = false;
  const pupil = MeshBuilder.CreateSphere("chronoPupil", { diameter: L.eye * H / 1.8 * .8, segments: 8 }, scene);
  pupil.parent = eye; pupil.position.z = L.eye * H / 1.8 * .9; pupil.material = mat("chronoPupilMat", L.pupilC); pupil.isPickable = false;
  owned.push(eye);
  eye.setEnabled(false);

  return {
    orbits, cubes, clock, clockHand, wings, wingHalves, eye,
    dispose: () => { for (const n of owned) n.dispose(false, false); for (const x of mats) x.dispose(); },
  };
}
