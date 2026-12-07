// Candidate A: Havok (WASM) through Babylon's physics v2. One dynamic body per capsule, a 6DoF constraint per joint with the rig's limits,
// stepped by hand at the fixed substep (the scene's own physics step is switched off).
import { Scene } from "@babylonjs/core/scene";
import { Vector3, Quaternion } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { PhysicsBody } from "@babylonjs/core/Physics/v2/physicsBody";
import { PhysicsShapeBox, PhysicsShapeCapsule } from "@babylonjs/core/Physics/v2/physicsShape";
import { BallAndSocketConstraint, HingeConstraint, Physics6DoFConstraint } from "@babylonjs/core/Physics/v2/physicsConstraint";
import { PhysicsConstraintAxis, PhysicsMotionType } from "@babylonjs/core/Physics/v2/IPhysicsEnginePlugin";
import type { Physics6DoFLimit } from "@babylonjs/core/Physics/v2/physicsConstraint";
import { HavokPlugin } from "@babylonjs/core/Physics/v2/Plugins/havokPlugin";
import type { PhysicsEngine } from "@babylonjs/core/Physics/v2/physicsEngine";
import "@babylonjs/core/Physics/v2/physicsEngineComponent";
import HavokPhysics from "@babylonjs/havok";
import wasmUrl from "@babylonjs/havok/lib/esm/HavokPhysics.wasm?url";
import { BenchWorld, JOINTS, PARTS, POINTS, SUBSTEP, Spawn, placeDir, placePoint, shoveVelocity } from "./rig";

let hkModule: unknown = null;
export async function loadHavok(): Promise<{ ms: number }> {
  const t0 = performance.now();
  if (!hkModule) hkModule = await HavokPhysics({ locateFile: () => wasmUrl });
  return { ms: performance.now() - t0 };
}

const v = (a: number[]) => new Vector3(a[0], a[1], a[2]);

export class HavokWorld implements BenchWorld {
  readonly name = "havok";
  readonly bodyCount: number;
  stepIndex = 0;
  private scene: Scene;
  private seed: number;
  private bodies: PhysicsBody[] = [];
  private nodes: TransformNode[] = [];
  private engine: PhysicsEngine;
  private tmp = new Vector3();
  private pivots: { a: TransformNode; b: TransformNode; pa: Vector3; pb: Vector3 }[] = [];

  constructor(scene: Scene, spawns: Spawn[], seed: number, simpleJoints = false) {
    if (!hkModule) throw new Error("loadHavok() first");
    this.scene = scene;
    this.seed = seed;
    this.bodyCount = spawns.length;
    const plugin = new HavokPlugin(false, hkModule);
    scene.enablePhysics(new Vector3(0, -9.81, 0), plugin);
    this.engine = scene.getPhysicsEngine() as unknown as PhysicsEngine;
    this.engine.setTimeStep(SUBSTEP);
    (scene as unknown as { physicsEnabled: boolean }).physicsEnabled = false;

    const ground = new TransformNode("ground", scene);
    ground.position.y = -0.5;
    const groundBody = new PhysicsBody(ground, PhysicsMotionType.STATIC, false, scene);
    groundBody.shape = new PhysicsShapeBox(Vector3.Zero(), Quaternion.Identity(), new Vector3(400, 1, 400), scene);
    groundBody.shape.material = { friction: 0.6, restitution: 0 };

    const shapes = PARTS.map((part) => {
      const h = Vector3.Distance(v(POINTS[part.a]), v(POINTS[part.b]));
      const s = new PhysicsShapeCapsule(new Vector3(0, -h / 2, 0), new Vector3(0, h / 2, 0), part.radius, scene);
      s.material = { friction: 0.6, restitution: 0 };
      return s;
    });

    const rot = new Quaternion();
    const inv = new Quaternion();
    spawns.forEach((s, b) => {
      const partBodies: PhysicsBody[] = [];
      const partRot: Quaternion[] = [];
      const partPos: Vector3[] = [];
      PARTS.forEach((part, k) => {
        const a = v(placePoint(POINTS[part.a], s));
        const e = v(placePoint(POINTS[part.b], s));
        const dir = e.subtract(a).normalize();
        // Turn +y onto the bone, then keep the rig's own twist by building the frame from the placed rig x axis
        const xAxis = v(placeDir([1, 0, 0], s));
        const zAxis = Vector3.Cross(xAxis, dir).normalize();
        const xFix = Vector3.Cross(dir, zAxis).normalize();
        Quaternion.RotationQuaternionFromAxisToRef(xFix, dir, zAxis, rot);
        const node = new TransformNode(`b${b}p${k}`, scene);
        node.position.copyFrom(a.add(e).scale(0.5));
        node.rotationQuaternion = rot.clone();
        const body = new PhysicsBody(node, PhysicsMotionType.DYNAMIC, false, scene);
        body.shape = shapes[k];
        body.setMassProperties({ mass: part.mass });
        body.setLinearDamping(0.05);
        body.setAngularDamping(0.1);
        partBodies.push(body);
        partRot.push(rot.clone());
        partPos.push(node.position.clone());
        this.bodies.push(body);
        this.nodes.push(node);
      });
      const toLocal = (k: number, world: Vector3, isDir: boolean): Vector3 => {
        partRot[k].conjugateToRef(inv);
        const d = isDir ? world : world.subtract(partPos[k]);
        return d.applyRotationQuaternion(inv);
      };
      for (const j of JOINTS) {
        const at = v(placePoint(POINTS[j.at], s));
        const axis = v(placeDir([1, 0, 0], s));
        const perp = v(placeDir([0, 1, 0], s));
        const lock = (axisId: PhysicsConstraintAxis): Physics6DoFLimit => ({ axis: axisId, minLimit: 0, maxLimit: 0 });
        const limits: Physics6DoFLimit[] = [lock(PhysicsConstraintAxis.LINEAR_X), lock(PhysicsConstraintAxis.LINEAR_Y), lock(PhysicsConstraintAxis.LINEAR_Z)];
        if (j.kind === "hinge") {
          limits.push({ axis: PhysicsConstraintAxis.ANGULAR_X, minLimit: j.min, maxLimit: j.max });
          limits.push(lock(PhysicsConstraintAxis.ANGULAR_Y), lock(PhysicsConstraintAxis.ANGULAR_Z));
        } else {
          const sw = j.swing ?? 1;
          limits.push({ axis: PhysicsConstraintAxis.ANGULAR_X, minLimit: -sw, maxLimit: sw });
          limits.push({ axis: PhysicsConstraintAxis.ANGULAR_Y, minLimit: -sw * 0.5, maxLimit: sw * 0.5 });
          limits.push({ axis: PhysicsConstraintAxis.ANGULAR_Z, minLimit: -sw, maxLimit: sw });
        }
        const pa = toLocal(j.parent, at, false), pb = toLocal(j.child, at, false);
        this.pivots.push({ a: this.nodes[b * PARTS.length + j.parent], b: this.nodes[b * PARTS.length + j.child], pa, pb });
        if (simpleJoints) {
          // Unlimited ball and hinge joints: the cheapest Havok joints, to see what the limits cost
          const aa = toLocal(j.parent, axis, true), ab = toLocal(j.child, axis, true);
          const c = j.kind === "hinge" ? new HingeConstraint(pa, pb, aa, ab, scene) : new BallAndSocketConstraint(pa, pb, aa, ab, scene);
          partBodies[j.parent].addConstraint(partBodies[j.child], c);
          continue;
        }
        const c = new Physics6DoFConstraint({
          pivotA: pa, pivotB: pb,
          axisA: toLocal(j.parent, axis, true), axisB: toLocal(j.child, axis, true),
          perpAxisA: toLocal(j.parent, perp, true), perpAxisB: toLocal(j.child, perp, true),
          collision: false,
        }, limits, scene);
        partBodies[j.parent].addConstraint(partBodies[j.child], c);
      }
    });
  }

  step(): void {
    const per = PARTS.length;
    for (let b = 0; b < this.bodyCount; b++) {
      // The pelvis is the torso capsule's lower end
      const torso = this.nodes[b * per];
      const h = Vector3.Distance(v(POINTS[0]), v(POINTS[1]));
      new Vector3(0, -h / 2, 0).applyRotationQuaternionToRef(torso.rotationQuaternion!, this.tmp);
      const shove = shoveVelocity(this.stepIndex, b, torso.position.x + this.tmp.x, this.seed);
      if (!shove) continue;
      const vel = v(shove);
      for (let k = 0; k < per; k++) this.bodies[b * per + k].setLinearVelocity(vel);
    }
    this.engine._step(SUBSTEP);
    this.stepIndex++;
  }

  readPose(out: Float64Array): void {
    let o = 0;
    for (const node of this.nodes) {
      const q = node.rotationQuaternion!;
      out[o] = node.position.x; out[o + 1] = node.position.y; out[o + 2] = node.position.z;
      out[o + 3] = q.x; out[o + 4] = q.y; out[o + 5] = q.z; out[o + 6] = q.w;
      o += 7;
    }
  }

  /** The worst gap between a joint's pivot as its parent part sees it and as its child part sees it */
  jointGap(): number {
    let worst = 0;
    for (const j of this.pivots) {
      const wa = j.pa.applyRotationQuaternion(j.a.rotationQuaternion!).addInPlace(j.a.position);
      const wb = j.pb.applyRotationQuaternion(j.b.rotationQuaternion!).addInPlace(j.b.position);
      worst = Math.max(worst, Vector3.Distance(wa, wb));
    }
    return worst;
  }

  awakeParts(): number {
    let n = 0;
    for (const body of this.bodies) {
      body.getLinearVelocityToRef(this.tmp);
      if (this.tmp.lengthSquared() > 0.05 * 0.05) n++;
    }
    return n;
  }

  dispose(): void {
    for (const node of this.nodes) node.dispose();
    this.scene.dispose();
  }
}
