// Phase 3 (?physics=ragdoll): men who fall are ragdolls (docs/physics-phase3.md).
// - The dead are free bodies; a living man toppled or down is tied to the battle by his pelvis; a man getting up is pulled back into his pose
//   and let go.
// - Physics only draws, still. The bodies step with the battle (step, from SimulationSystem.update after the units are posed) and read the
//   animated pose with physics' own PoseReader. Just before a frame is drawn their pose is written onto the joints below the unit's root;
//   right after, the joints get back what the animation gave them. The battle never sees a ragdoll, so a battle under ragdoll is the battle
//   under hits.
// - Humanoid rigs only (bodyBuilder's joints, hip straight under the root). Machines, beasts and riders keep the old fall.
import { lookId } from "../data/unitDefinitions";
import { Matrix, Node, Quaternion, Scene, TransformNode, Vector3 } from "@babylonjs/core";
import type { RuntimeUnit } from "../units/runtimeUnit";
import { isVehicleUnit } from "../units/vehicleBuilder";
import type { Obstacle } from "../map/obstacles";
import { groundHeightAt } from "../map/terrain";
import { PoseReader } from "./pose";
import { partRadii, PLAIN_TORSO_SHARE, shapeOf, type LivingShape } from "./crowd";
import { activeDesign } from "../units/redesign/kit";
import { resolvePath, type PartShape } from "./shapes";
import { BENCH_TRUNK, POINT_COUNT, RagdollWorld, SUBSTEP, type StaticShape } from "./world";

/** At most this many substeps per battle step: a long hitch is dropped rather than caught up */
const MAX_SUBSTEPS = 24;
/** A dead body asleep this long (substeps) is frozen: a collider that never wakes */
const FREEZE_AFTER = 240;
/** Beyond this many bodies in the world the oldest frozen corpse leaves it and is drawn as it lies */
export const MAX_BODIES = 160;
/**
 * The dead are drawn toward where the battle has the body, across the ground only and gently (a time constant near 0.7 s), so a corpse
 * comes to rest where the battle thinks it lies: the canned death slides a body on several metres after the ragdoll has stopped
 */
const CORPSE_PULL = 0.003;
/** A sleeping corpse this far (m) across the ground from where the battle has it is woken to be drawn over */
const CORPSE_GAP = 0.4;
/** A dead man's root this high (m, above the battle's flat ground) is in flight: his body is tied to it as a man down is */
const AIRBORNE = 0.05;
/** A man down is tied by his pelvis: this share of the gap closed per iteration */
const PELVIS_PULL = 0.25;
/** A man getting up: his points are pulled into his pose, harder over RISE_TIME, and he is let go once standing */
const RISE_TIME = 0.5;
const RISE_PULL = 0.5;
/**
 * Free (freeFallen), a living man's body starts no faster than this (m/s, each point): his fall's first step is the animation's, which can snap a
 * pose across a step (0.7 m in a sixtieth of a second is 42 m/s), and tied that was damped by the pull; free it threw a squire 2.5 m up
 */
const FREE_HANDOVER_SPEED = 6;
/**
 * Free, no point of a living man's body moves faster than this (m/s): the men standing are kinematic, of no mass, and a swinging arm deep in
 * a body lying free threw a berserker 20 m (tied, his pull held him)
 */
const FREE_SPEED = 6;
/**
 * Free, his body has a say in when he gets up (phase 4d slice 2): his scripted time down is the shortest; his body not yet calm for
 * CALM_TO_RISE substeps by then, he stays down until it is, at most RISE_LATE seconds longer (and at most his scripted time down again). Getting up early when calm was tried and not
 * kept: a man thrown down alone lies calm at once, and up early he took the arrows aimed at him standing (docs/physics-phase4.md)
 */
const CALM_TO_RISE = 20;
/**
 * Free, his root is also drawn this share of the way each step toward where his animated pelvis would lie on his body's, so the pose hits
 * read stays under the body drawn (moved by his pelvis alone, it lay 0.55 m off it while down). Only a share: put there at once, the limp
 * pose's shifting pelvis moved him 4 m back and forth over a fall that went 1 m
 */
const POSE_PULL = 0.1;
const RISE_LATE = 1;
/**
 * The soft living (the default under full; ?soft=0 turns it off): a standing man is drawn from a body of his own that follows his animated pose on springs, so he
 * sways, lags and overshoots. Only the drawing: the battle, the hits and the ragdolls' world never see it. Per point (bench/rig order):
 * a pull (share of the gap closed per iteration; the pelvis and the feet, which carry him), or a spring of its own frequency (rad/s) and
 * damping ratio. The trunk hangs from the pelvis and the limbs from the trunk, so the further out, the looser.
 */
//                          pelvis neck head  Lsho Lelb Lhand Rsho Relb Rhand Lhip Lknee Lfoot Rhip Rknee Rfoot
export const SOFT_PULL  = [0.5,   0,   0,    0,   0,   0,    0,   0,   0,    0,   0,    0.35, 0,   0,    0.35];
export const SOFT_OMEGA = [0,     30,  24,   30,  22,  18,   30,  22,  18,   40,  30,   0,    40,  30,   0];
export const SOFT_ZETA  = [0,     0.5, 0.4,  0.5, 0.4, 0.35, 0.5, 0.4, 0.35, 0.7, 0.6,  0,    0.7, 0.6,  0];
/**
 * This share of what his root moves across the ground carries his body with it, and only the rest is felt as a start or a stop: the
 * battle starts and stops a man in one step (4 m/s to none), and felt whole that threw his head 0.8 m forward at every halt
 */
let SOFT_CARRY = 0.75;
/** A soft body whose pelvis is this far (m) from his pose is put back on it (a teleport, a leap) */
const SOFT_SNAP = 1;
/** and so is one whose root moved faster than this (m/s) over the battle step: no man runs it (a slow frame is a long step, so not a distance) */
const SOFT_JUMP = 24;
/** Frames drawn with no battle step between before the soft bodies are let go (the battle has stopped: the animation has him) */
const SOFT_IDLE_FRAMES = 3;
// A man who falls or dies off his soft body: the gap to the animation he is handed over from fades out of what is drawn over this long (s)
let SOFT_FADE = 0.25;
// A blow on a standing man: his soft body is given SOFT_KICK times the square root of the push on him by his mass (m/s: a sword cut is 1.4 and
// would not show, a flying kick 8), no more than SOFT_KICK_MAX, most where
// his head (he tips about his hips, each point by its height above them) and SOFT_KICK_SPREAD more within SOFT_KICK_REACH (by his size) of where
// it landed, when the battle knows; none to the points SOFT_KICK_SHARE leaves out (the pelvis and feet are held to the animation)
let SOFT_KICK = 4.2;
let SOFT_KICK_MAX = 12;
const SOFT_KICK_REACH = 0.45;
// ...and he is slack for a moment: his springs down to SOFT_LIMP of their strength under a kick of SOFT_KICK_MAX (less under less), back over SOFT_LIMP_TIME s
let SOFT_LIMP = 0.25;
let SOFT_LIMP_TIME = 0.45;
const SOFT_KICK_SPREAD = 0.5;
/** The chest: neck and shoulders (softLean) */
const CHEST = [1, 3, 6];
const SOFT_KICK_SHARE = [0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
/** Obstacle heights the battle doesn't know (it has none): a wall or a crate comes to the waist; a tree or a pillar is tall */
const BOX_HEIGHT = 1.1;
const CYLINDER_HEIGHT = 3;

/**
 * Humanoid rigs that carry a machine on the root, outside the hip (loop listing of root children over the roster): the man would fall out of
 * his hull. They keep the canned fall. Auras, the dark peasant's hands and a planted pavise also hang off the root; they just stay put.
 */
const KEEP_CANNED = new Set(["legacy.tank", "legacy.chariot", "legacy.barrel_roller"]);

/** One living man's fall as his ragdoll had it (measuring, phase 4d) */
export interface FallTrace {
  id: string;
  start: number;
  clock: { toppledUntil: number; downedUntil: number; recoveringUntil: number };
  rows: number[][];
  /** ended by another fall before he was up */
  refallen: boolean;
}

type Want = "free" | "tied" | "rise" | "none";

// The joints written, each turned by the ragdoll: [rig key, parent's index here (-1 the root), from point, to point (-1: turns with the torso)]
const NODE_KEYS = ["hip", "torso", "neck", "leftShoulder", "leftElbow", "rightShoulder", "rightElbow", "leftHip", "leftKnee", "rightHip", "rightKnee"] as const;
const NODE_PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
const NODE_FROM = [-1, -1, 1, 3, 4, 6, 7, 9, 10, 12, 13];
const NODE_TO = [-1, -1, 2, 4, 5, 7, 8, 10, 11, 13, 14];
const NODES = NODE_KEYS.length;

interface Rig {
  nodes: TransformNode[];
  /** The 15 point nodes (the feet are their knees, with an offset) */
  points: TransformNode[];
  footL: Vector3;
  footR: Vector3;
  /** Joints that only ride along (hands, head top): their offsets are pinned to the handover's, since an animation may move them (a bow draw) */
  riders: TransformNode[];
}

interface Doll {
  /** soft, with a weapon body: his weapon fist's turn for this frame (write) */
  fistQ?: Quaternion | null;
  unit: RuntimeUnit;
  rig: Rig;
  slot: number;
  /** Handover: each written node's world rotation (x y z w) and its local position, and the points then */
  q0: Float64Array;
  local0: Vector3[];
  riderLocal0: Vector3[];
  localScale0: Vector3[];
  scale0: Vector3[];
  p0: Float64Array;
  want: Want;
  /** When the current want began (battle seconds) */
  since: number;
  /** Dead and his root has been on the ground since: a bounce after landing doesn't count as flight */
  landed: boolean;
  /** Out of the world (too many bodies): drawn from these points as it lies */
  baked: Float64Array | null;
  seen: number;
  /** The locals last written (position, rotation per joint) and the root's world matrix they were made against */
  cacheT: Float64Array;
  cacheQ: Float64Array;
  cacheRoot: Float32Array | null;
  /** Free this step (freeFallen): his body moves him; and where its pelvis was across the ground when it last moved him (NaN: not yet) */
  freed: boolean;
  /** Where the battle had his root when his body last moved him (NaN: not yet): what the battle moved him since carries his body */
  rootX: number;
  rootZ: number;
  /** His animated pelvis this step across the ground (where hits find him), for measuring it against his body's */
  animX: number;
  animZ: number;
  /** His fall as the clocks first had it (toppledUntil it was read at, its downedUntil): his shortest and longest time down are from it */
  fallTopple: number;
  fallDown: number;
  lastX: number;
  lastZ: number;
  /** Soft living only: where the world's targets will be once its substeps are run */
  aim?: Float64Array;
  /** Soft bodies: a blow not yet given to the body, [vx vy vz, where x y z (NaN: not known)] */
  kick?: Float64Array;
  /** How far his soft body stood from the animation when he fell (per point, m), fading out of what is drawn over `left` s more */
  fade?: { off: Float64Array; left: number };
  /** Soft bodies: how slack he is from the last blow, 1 to 0 */
  limp?: number;
  /** soft: how far his root has stepped under his body since its last step (softStep), which does not carry it */
  stepX?: number;
  stepZ?: number;
}

/** The private fields of a Babylon 7.54 TransformNode that recompute reads and writes */
interface FastNode {
  _isDirty: boolean; _parentNode: FastNode | null; _worldMatrix: Matrix; _localMatrix: Matrix; _billboardMode: number; _transformToBoneReferal: unknown;
  hasThinInstances?: boolean; _isWorldMatrixFrozen: boolean; _cache: { pivotMatrixUpdated: boolean }; _infiniteDistance: boolean;
  _position: { _isDirty: boolean }; _scaling: { _isDirty: boolean }; _rotation: { _isDirty: boolean }; _rotationQuaternion: { _isDirty: boolean } | null;
  _parentUpdateId: number; _childUpdateId: number; _currentRenderId: number; _boundingInfoIsDirty?: boolean; doNotSyncBoundingInfo?: boolean;
  _absolutePosition: Vector3; _isAbsoluteSynced: boolean; _worldMatrixDeterminantIsDirty: boolean;
}

interface Pending { unit: RuntimeUnit; points: Float64Array; at: number }

export class Ragdolls {
  enabled = false;
  /**
   * Phase 4a (?physics=full): every living humanoid is a kinematic body in the world, its points on his animated pose, so ragdolls land on
   * and are pushed by the men standing. Only the drawing changes: the battle still reads nothing from the world.
   */
  living = false;
  /**
   * Phase 4d (?physics=full): a man toppled or down is not tied to the battle: his body falls freely and moves him across the ground, his
   * animated pelvis kept on his body's (docs/physics-phase4.md). His clocks still say when he is up. Hung men stay tied; flying, he is tied
   * to the battle's arc until he lands.
   */
  freeFallen = false;
  /** The soft living (the default under full, ?soft=0 turns it off; SOFT_PULL above): standing men drawn from sprung bodies in a world of their own */
  soft = false;
  /**
   * Falling from the body (physics/swings.ts falls): a soft man who falls or dies is handed to his ragdoll as his soft body stood and moved,
   * not as the animation held him, so the blow that felled him carries into the fall. Off, the handover is the animated pose (the default)
   */
  bodyFalls = false;
  readonly softWorld = new RagdollWorld();
  private softDolls = new Map<RuntimeUnit, Doll>();
  private limpK = new Float64Array(POINT_COUNT);
  private limpC = new Float64Array(POINT_COUNT);
  private softIdle = 0;
  private alive = new Map<RuntimeUnit, number>();
  /** Each living man's posed points as last driven, with his root then: the crowd resolver's shapes (physics/crowd.ts) */
  private shapes = new Map<RuntimeUnit, LivingShape>();
  /** A unit type's fitted shapes (main.ts: physics/unitShapes.ts unitFit), for each part's radius in crowd contact */
  fitOf: ((unit: RuntimeUnit) => readonly PartShape[]) | null = null;
  private radii = new WeakMap<RuntimeUnit, Float64Array>();
  readonly world = new RagdollWorld();
  private reader = new PoseReader();
  private drawReader = new PoseReader();
  private rigs = new WeakMap<RuntimeUnit, Rig | null>();
  private dolls: Doll[] = [];
  private byUnit = new Map<RuntimeUnit, Doll>();
  private pending = new Map<RuntimeUnit, Pending>();
  private acc = 0;
  private now = 0;
  private stepCount = 0;
  /** Counts for the report */
  /** Measuring (phase 4d): trace up to this many living men's falls, one per fall, step by step (fallTraces; cleared with clearFallTraces) */
  traceFalls = 0;
  readonly fallTraces: FallTrace[] = [];
  private readonly _traceOpen = new Map<RuntimeUnit, { trace: FallTrace; last: Float64Array | null }>();
  clearFallTraces(): void { this.fallTraces.length = 0; this._traceOpen.clear(); }
  stats = { softMs: 0, softSnaps: 0, softKicks: 0, softKickLast: 0, freed: 0, heldDown: 0, slid: 0, followed: 0, cappedHandovers: 0, softHandovers: 0, handed: 0, released: 0, frozen: 0, baked: 0, skipped: 0, nonFinite: 0, stepMs: 0, livingMs: 0, drawMs: 0, restoreMs: 0, frames: 0, mostAwake: 0 };

  constructor() {
    this.world.groundAt = groundHeightAt;
    this.softWorld.alone = true;
    // The pose he is drawn to already stands against gravity: his springs hold him up as muscles would
    this.softWorld.gravity = 0;
  }

  /** The map's obstacles, as colliders with an assumed height */
  setObstacles(obstacles: readonly Obstacle[]): void {
    const shapes: StaticShape[] = obstacles.map((o) =>
      o.type === "box"
        ? { type: "box", x: o.center.x, z: o.center.z, halfX: o.halfX, halfZ: o.halfZ, base: groundHeightAt(o.center.x, o.center.z), height: o.height ?? BOX_HEIGHT }
        : { type: "cylinder", x: o.center.x, z: o.center.z, radius: o.radius, base: groundHeightAt(o.center.x, o.center.z), height: o.height ?? CYLINDER_HEIGHT },
    );
    this.world.setStatics(shapes);
  }

  clear(): void {
    for (const k of Object.keys(this.stats) as (keyof typeof this.stats)[]) this.stats[k] = 0;
    this.dolls = [];
    this.byUnit.clear();
    this.pending.clear();
    this.alive.clear();
    this.shapes.clear();
    this.world.clear();
    this.softDolls.clear();
    this.softWorld.clear();
    this.acc = 0;
  }

  get count(): number { return this.dolls.length; }

  private rigOf(unit: RuntimeUnit): Rig | null {
    let rig = this.rigs.get(unit);
    if (rig !== undefined) return rig;
    rig = null;
    const b = unit.body;
    const humanoid = !isVehicleUnit(unit.definition.id) && !KEEP_CANNED.has(unit.definition.id) && unit.animator.walkStyle !== "quadruped" && !!b.leftKnee && !!b.rightKnee && !!b.headTop;
    if (humanoid && b.hip.parent === b.root) {
      const nodes = NODE_KEYS.map((k) => b[k]);
      const parents = [b.root, ...nodes];
      // Every written joint must hang straight from the one this table says, or writing it would move the wrong thing
      const straight = nodes.every((n, i) => n.parent === parents[NODE_PARENT[i] + 1]) && b.leftHand.parent === b.leftElbow && b.rightHand.parent === b.rightElbow && b.headTop.parent === b.neck;
      if (straight) {
        rig = {
          nodes,
          points: [b.hip, b.neck, b.headTop, b.leftShoulder, b.leftElbow, b.leftHand, b.rightShoulder, b.rightElbow, b.rightHand, b.leftHip, b.leftKnee, b.leftKnee, b.rightHip, b.rightKnee, b.rightKnee],
          footL: new Vector3(0, b.leftLowerLeg.position.y * 2, 0),
          footR: new Vector3(0, b.rightLowerLeg.position.y * 2, 0),
          riders: [b.leftHand, b.rightHand, b.headTop],
        };
      }
    }
    if (!rig) this.stats.skipped++;
    this.rigs.set(unit, rig);
    return rig;
  }

  /** The animated pose's 15 points in the ragdoll's world (the battle's, raised onto the drawn ground under the unit) */
  private animatedPoints(unit: RuntimeUnit, rig: Rig, out: Float64Array, reader = this.reader): void {
    const lift = groundHeightAt(unit.body.root.position.x, unit.body.root.position.z);
    const v = new Vector3();
    for (let k = 0; k < POINT_COUNT; k++) {
      const m = reader.world(rig.points[k]);
      if (k === 11 || k === 14) Vector3.TransformCoordinatesToRef(k === 11 ? rig.footL : rig.footR, m, v);
      else m.getTranslationToRef(v);
      out[k * 3] = v.x;
      out[k * 3 + 1] = v.y + lift;
      out[k * 3 + 2] = v.z;
    }
  }

  /** He is drawn from a ragdoll: down, dead, or not quite up again */
  holds(unit: RuntimeUnit): boolean { return this.byUnit.has(unit); }

  private wantOf(unit: RuntimeUnit): Want {
    if (!unit.body.root.isEnabled() || unit.body.root.isDisposed()) return "none";
    // A living man in the saddle stays in it whatever holds him (the Lasso's rope, the Ballooner, the Reaper's tendril): his ragdoll hung by its
    // middle, and his horse with it, turned over and over
    if (!unit.isDead && unit.inSaddle) return "none";
    if (unit.isHung) return "tied";
    if (unit.isDead) return "free";
    if (unit.isLimp) return "tied";
    if (unit.isRecovering) return "rise";
    return "none";
  }

  /** One battle step, after the units have moved and been posed */
  step(units: readonly RuntimeUnit[], dt: number, now: number): void {
    if (!this.enabled) return;
    this.now = now;
    this.stepCount++;
    this.reader.invalidate();
    const pts = new Float64Array(POINT_COUNT * 3);
    if (this.living) { const t0 = performance.now(); this.driveLiving(units, dt, pts); this.stats.livingMs += performance.now() - t0; }
    for (const unit of units) {
      const doll = this.byUnit.get(unit);
      if (doll) { doll.seen = this.stepCount; continue; }
      const want = this.wantOf(unit);
      if (want !== "free" && want !== "tied") { this.pending.delete(unit); continue; }
      this.takeUp(unit, pts, now);
    }
    for (const unit of [...this.pending.keys()]) if (!units.includes(unit)) this.pending.delete(unit);
    // Wants, targets and leaving
    const keep: Doll[] = [];
    for (const doll of this.dolls) {
      if (doll.fade && (doll.fade.left -= dt) <= 0) doll.fade = undefined;
      if (doll.seen !== this.stepCount || doll.unit.body.root.isDisposed()) { this.drop(doll); continue; }
      if (this.carry(doll, pts, dt, now)) keep.push(doll);
    }
    this.dolls = keep;
    this.capBodies();
    this.softIdle = 0;
    if (this.soft) this.driveSoft(units, Math.min(MAX_SUBSTEPS, Math.floor((this.acc + dt) / SUBSTEP)), dt);
    else if (this.softDolls.size > 0) this.dropSoft();
    this.runSubsteps(dt);
    if (this.freeFallen) this.followBodies();
    if (this.traceFalls > 0) this.traceStep(dt, now);
  }

  /** A man who falls or has died and is no ragdoll yet: handed over a step later, so the body starts at the speed the animation was moving it (a topple's tip or a death throw) */
  private takeUp(unit: RuntimeUnit, pts: Float64Array, now: number): void {
    const rig = this.rigOf(unit);
    if (!rig) return;
    this.animatedPoints(unit, rig, pts);
    const before = this.pending.get(unit);
    if (!before) { this.pending.set(unit, { unit, points: pts.slice(), at: now }); return; }
    this.pending.delete(unit);
    this.handOver(unit, rig, before, pts, now);
  }

  /** A ragdoll's step before the world's own: what it is drawn toward, by how its man stands with the battle. False once he is back in his pose and it is let go */
  private carry(doll: Doll, pts: Float64Array, dt: number, now: number): boolean {
    const unit = doll.unit;
    // Wanting nothing more, a man is brought back into his pose before he is let go
    const raw = this.wantOf(unit);
    const want: Want = raw === "none" ? "rise" : raw;
    if (want !== doll.want) { doll.want = want; doll.since = now; doll.landed = false; }
    if (doll.baked) {
      if (want === "free") return true;
      // Out of the world and alive again (a reset in place): the animation has him back
      this.drop(doll); this.stats.released++;
      return false;
    }
    if (want === "free") {
      this.drawCorpse(doll, pts);
      this.setFreed(doll, false);
      return true;
    }
    const t = (now - doll.since) / RISE_TIME;
    if (raw === "none" && t >= 1) { this.drop(doll); this.stats.released++; return false; }
    this.animatedPoints(unit, doll.rig, pts);
    doll.animX = pts[0];
    doll.animZ = pts[2];
    const freed = this.freeFallen && want === "tied" && !unit.isHung && unit.body.root.position.y <= AIRBORNE;
    this.setFreed(doll, freed);
    if (freed) {
      this.world.setTargets(doll.slot, null);
      // What the battle did to him since (his slide from a blow or a charge, the crowd's shoves, a wall) carries his body with him as it
      // lies. Not as speed: the ragdolls' ground holds a sliding body far harder than the battle's friction, and a charge moved a clubber
      // 0.19 m, not the 1.1 it does; and machines and beasts, not in the ragdolls' world, would pass through him
      const root = unit.body.root.position;
      if (Number.isFinite(doll.rootX)) {
        const dx = root.x - doll.rootX, dz = root.z - doll.rootZ;
        if (dx !== 0 || dz !== 0) {
          this.world.translate(doll.slot, dx, dz);
          if (Number.isFinite(doll.lastX)) { doll.lastX += dx; doll.lastZ += dz; }
          this.stats.slid += Math.hypot(dx, dz);
        }
      }
      this.decideRise(doll, now, dt);
    } else {
      const pulls = new Float64Array(POINT_COUNT);
      if (want === "tied") pulls[0] = PELVIS_PULL;
      else pulls.fill(RISE_PULL * Math.min(1, Math.max(0.05, t)));
      this.world.setTargets(doll.slot, pts, pulls);
    }
    return true;
  }

  /** A dead man's body this step: drawn along after his root, and frozen once it has lain still */
  private drawCorpse(doll: Doll, pts: Float64Array): void {
    const root = doll.unit.body.root.position;
    this.animatedPoints(doll.unit, doll.rig, pts);
    const pulls = new Float64Array(POINT_COUNT);
    // Killed in flight, the battle flies his root on (a blast's arc): the body is tied to it until it lands, or it falls short, into a
    // wall the battle carried him over, and lies there for good. On the ground, the gentle pull across it alone; a dead root bounces as
    // it lands, and that pull on a 2 m gap threw the body through the fence it had caught on
    if (root.y <= AIRBORNE) doll.landed = true;
    const flying = !doll.landed;
    pulls[0] = flying ? PELVIS_PULL : CORPSE_PULL;
    this.world.setTargets(doll.slot, pts, pulls, !flying);
    // Asleep away from where the battle has him (his root slid on): wake him to be drawn over; settled there, freeze him
    this.world.readPoints(doll.slot, this.points);
    const gap = Math.hypot(this.points[0] - pts[0], this.points[2] - pts[2]);
    if (gap > CORPSE_GAP && !this.world.isFrozen(doll.slot)) this.world.wake(doll.slot);
    else if (!this.world.isFrozen(doll.slot) && this.world.isAsleep(doll.slot) && this.world.calmSteps(doll.slot) >= FREEZE_AFTER) {
      this.world.freeze(doll.slot);
      this.stats.frozen++;
    }
  }

  /** A free man still moving when his clock would stand him up is held down, a step at a time, at most RISE_LATE past his scripted time */
  private decideRise(doll: Doll, now: number, dt: number): void {
    const unit = doll.unit;
    const clock = unit.fallClock;
    if (clock.toppledUntil !== doll.fallTopple) { doll.fallTopple = clock.toppledUntil; doll.fallDown = clock.downedUntil; }
    if (now < clock.toppledUntil) return;
    // Never more than his scripted time down again: a short sprawl (the headbutter's dive, 0.22 s down) stays short
    const latest = doll.fallDown + Math.min(RISE_LATE, Math.max(0, doll.fallDown - doll.fallTopple));
    if (clock.downedUntil <= now + dt && clock.downedUntil < latest && this.world.calmSteps(doll.slot) < CALM_TO_RISE) {
      unit.setDownedUntil(Math.min(latest, now + 2 * dt));
      this.stats.heldDown++;
    }
  }

  private setFreed(doll: Doll, on: boolean): void {
    if (doll.freed === on) return;
    doll.freed = on;
    doll.lastX = doll.lastZ = NaN;
    doll.rootX = on ? doll.unit.body.root.position.x : NaN;
    doll.rootZ = on ? doll.unit.body.root.position.z : NaN;
    if (on && doll.slot >= 0 && !doll.baked) { this.world.readPoints(doll.slot, this.points); doll.lastX = this.points[0]; doll.lastZ = this.points[2]; }
    if (doll.slot >= 0 && !doll.baked) this.world.capSpeed(doll.slot, on ? FREE_SPEED : 0);
    if (on) this.stats.freed++;
  }

  /**
   * Each free man is moved across the ground as far as his body's pelvis moved. Not his animated pelvis put onto his body's: the limp pose
   * shifts the pelvis about under the root, and that moved him 4 m back and forth over a fall that went 1 m
   */
  private followBodies(): void {
    for (const doll of this.dolls) {
      if (!doll.freed || doll.slot < 0) continue;
      this.world.readPoints(doll.slot, this.points);
      const x = this.points[0], z = this.points[2];
      if (!Number.isFinite(x + z)) { this.stats.nonFinite++; continue; }
      if (Number.isFinite(doll.lastX)) {
        let dx = x - doll.lastX, dz = z - doll.lastZ;
        // and toward his animated pelvis (as this step began, so moved with him) on his body's
        if (Number.isFinite(doll.animX)) { dx += POSE_PULL * (x - (doll.animX + dx)); dz += POSE_PULL * (z - (doll.animZ + dz)); }
        doll.unit.moveWithBody(dx, dz);
        this.stats.followed += Math.hypot(dx, dz);
      }
      doll.lastX = x;
      doll.lastZ = z;
      doll.rootX = doll.unit.body.root.position.x;
      doll.rootZ = doll.unit.body.root.position.z;
    }
  }

  /**
   * One row per traced living man in the world: [t since his fall, pelvis y, head y, fastest point m/s, want 0 tied 1 rise, battle state 0..3,
   * calm steps, pelvis-to-root gap m, pelvis m/s, root x, root z, free 0/1, body's pelvis from the animated one across the ground m (as
   * this step began)]
   */
  private traceStep(dt: number, now: number): void {
    const pts = new Float64Array(POINT_COUNT * 3);
    const inWorld = new Set<RuntimeUnit>();
    for (const doll of this.dolls) {
      const unit = doll.unit;
      if (unit.isDead || doll.baked || doll.want === "free") continue;
      inWorld.add(unit);
      let open = this._traceOpen.get(unit);
      // A new fall (his topple clock moved on) starts a new trace
      if (open && unit.fallClock.toppledUntil !== open.trace.clock.toppledUntil) {
        open.trace.refallen = true;
        open = undefined;
      }
      if (!open) {
        if (this.fallTraces.length >= this.traceFalls) continue;
        const trace: FallTrace = { id: unit.definition.id, start: now, clock: unit.fallClock, rows: [], refallen: false };
        this.fallTraces.push(trace);
        open = { trace, last: null };
        this._traceOpen.set(unit, open);
      }
      this.world.readPoints(doll.slot, pts);
      let fastest = 0, pelvis = 0;
      const last = open.last;
      if (last) pelvis = Math.hypot(pts[0] - last[0], pts[1] - last[1], pts[2] - last[2]) / dt;
      if (last) for (let k = 0; k < POINT_COUNT; k++) fastest = Math.max(fastest, Math.hypot(pts[k * 3] - last[k * 3], pts[k * 3 + 1] - last[k * 3 + 1], pts[k * 3 + 2] - last[k * 3 + 2]) / dt);
      open.last = pts.slice();
      const state = unit.isToppled ? 0 : unit.isDowned ? 1 : unit.isRecovering ? 2 : 3;
      const gap = Math.hypot(pts[0] - unit.position.x, pts[2] - unit.position.z);
      open.trace.rows.push([+(now - open.trace.start).toFixed(3), +pts[1].toFixed(3), +pts[7].toFixed(3), +fastest.toFixed(2), doll.want === "rise" ? 1 : 0, state, this.world.calmSteps(doll.slot), +gap.toFixed(3), +pelvis.toFixed(2), +unit.position.x.toFixed(3), +unit.position.z.toFixed(3), doll.freed ? 1 : 0, +Math.hypot(pts[0] - doll.animX, pts[2] - doll.animZ).toFixed(3)]);
    }
    for (const unit of [...this._traceOpen.keys()]) if (!inWorld.has(unit)) this._traceOpen.delete(unit);
  }

  /** The living, as kinematic bodies on their animated pose; a man about to be handed over keeps his until the handover takes it */
  private driveLiving(units: readonly RuntimeUnit[], dt: number, pts: Float64Array): void {
    const substeps = Math.min(MAX_SUBSTEPS, Math.floor((this.acc + dt) / SUBSTEP));
    const seen = new Set<RuntimeUnit>();
    for (const unit of units) {
      if (this.byUnit.has(unit)) continue;
      // Killed this step, a man keeps his body till his handover next step; dead and never in, he has none
      if (unit.isDead && !this.alive.has(unit)) continue;
      if (!unit.body.root.isEnabled() || unit.body.root.isDisposed()) continue;
      const rig = this.rigOf(unit);
      if (!rig) continue;
      this.animatedPoints(unit, rig, pts);
      let finite = true;
      for (let i = 0; i < pts.length; i++) if (!Number.isFinite(pts[i])) { finite = false; break; }
      if (!finite) continue;
      seen.add(unit);
      const size = bodySize(pts);
      const slot = this.alive.get(unit);
      if (slot === undefined) this.alive.set(unit, this.world.addKinematic(pts, size));
      else this.world.drive(slot, pts, substeps);
      let radii = this.radii.get(unit);
      if (!radii) {
        // a figure drawn without an art design is widened (crowd.ts partRadii); a designed one is as fitted
        const plain = activeDesign(lookId(unit.definition)) ? undefined : { torsoFloor: PLAIN_TORSO_SHARE * unit.definition.collisionRadius };
        radii = partRadii(this.fitOf ? this.fitOf(unit) : null, size, partOfBoneFor(unit), plain);
        this.radii.set(unit, radii);
      }
      this.shapes.set(unit, shapeOf(pts, unit.position.x, unit.position.z, radii, this.shapes.get(unit)));
    }
    for (const [unit, slot] of [...this.alive]) {
      if (seen.has(unit)) continue;
      this.world.remove(slot);
      this.alive.delete(unit);
      this.shapes.delete(unit);
    }
  }

  /**
   * The soft living: every standing humanoid who is not a ragdoll gets a sprung body in softWorld, its targets moved to his animated pose
   * over the next `n` substeps, and what his joints hold now is kept as the pose his body's points are measured against when drawn
   */
  private driveSoft(units: readonly RuntimeUnit[], n: number, dt: number): void {
    const t0 = performance.now();
    const pts = new Float64Array(POINT_COUNT * 3), tvel = new Float64Array(POINT_COUNT * 3);
    const seen = new Set<RuntimeUnit>();
    const scale = new Vector3(), rot = new Quaternion(), tr = new Vector3();
    for (const unit of units) {
      if (this.byUnit.has(unit)) continue;
      const going = unit.isDead || this.wantOf(unit) !== "none";
      if (going && !this.softDolls.has(unit)) continue;
      if (!unit.body.root.isEnabled() || unit.body.root.isDisposed()) continue;
      const rig = this.rigOf(unit);
      if (!rig) continue;
      this.animatedPoints(unit, rig, pts);
      let finite = true;
      for (let i = 0; i < pts.length; i++) if (!Number.isFinite(pts[i])) { finite = false; break; }
      if (!finite) continue;
      const size = bodySize(pts);
      let doll = this.softDolls.get(unit);
      if (going && doll) {
        // Falling or killed: his soft body stops here, and how far it stood from the animation fades out of what is drawn (the step
        // before his ragdoll takes him, then on the ragdoll: handOver), so he does not jump back onto the animated pose
        if (!doll.fade) {
          this.softWorld.readPoints(doll.slot, this.points);
          const off = new Float64Array(POINT_COUNT * 3);
          for (let i = 0; i < off.length; i++) off[i] = this.points[i] - pts[i];
          doll.fade = { off, left: SOFT_FADE };
        } else doll.fade.left -= dt;
        if (doll.fade.left <= 0) continue;
        seen.add(unit);
        this.softRef(doll, pts, scale, rot, tr);
        continue;
      }
      seen.add(unit);
      if (!doll) {
        doll = {
          unit, rig, slot: this.softWorld.add(pts, new Float64Array(POINT_COUNT * 3), size), q0: new Float64Array(NODES * 4),
          scale0: rig.nodes.map(() => new Vector3()), local0: rig.nodes.map(() => new Vector3()), riderLocal0: rig.riders.map(() => new Vector3()),
          localScale0: rig.nodes.map(() => new Vector3()), p0: pts.slice(), want: "none", since: this.now, landed: false, baked: null, seen: this.stepCount,
          cacheT: new Float64Array(NODES * 3), cacheQ: new Float64Array(NODES * 4), cacheRoot: null,
          freed: false, rootX: NaN, rootZ: NaN, animX: NaN, animZ: NaN, fallTopple: -1, fallDown: 0, lastX: NaN, lastZ: NaN, aim: pts.slice(),
        };
        this.softDolls.set(unit, doll);
      }
      const aim = doll.aim!;
      // Thrown far from his pose (a teleport, a leap, a solver gone wrong): back onto it, at rest
      this.softWorld.readPoints(doll.slot, this.points);
      const gap = Math.hypot(this.points[0] - pts[0], this.points[1] - pts[1], this.points[2] - pts[2]);
      const root = unit.body.root.position;
      // or his root jumped: his pelvis, pulled hard, is back on him within a few substeps, and the rest of him would trail it for metres
      const jump = Number.isFinite(doll.rootX) ? Math.hypot(root.x - doll.rootX, root.z - doll.rootZ) : 0;
      if (!(gap < SOFT_SNAP) || jump > SOFT_JUMP * Math.max(dt, 1 / 60)) { this.softWorld.setPoints(doll.slot, pts); aim.set(pts); this.stats.softSnaps++; doll.rootX = root.x; doll.rootZ = root.z; }
      if (n > 0) {
        if (Number.isFinite(doll.rootX)) {
          const cx = SOFT_CARRY * (root.x - doll.rootX - (doll.stepX ?? 0)), cz = SOFT_CARRY * (root.z - doll.rootZ - (doll.stepZ ?? 0));
          doll.stepX = doll.stepZ = undefined;
          if (cx !== 0 || cz !== 0) {
            this.softWorld.translate(doll.slot, cx, cz);
            for (let k = 0; k < POINT_COUNT; k++) { aim[k * 3] += cx; aim[k * 3 + 2] += cz; }
          }
        }
        doll.rootX = root.x; doll.rootZ = root.z;
        for (let i = 0; i < tvel.length; i++) tvel[i] = (pts[i] - aim[i]) / (n * SUBSTEP);
        this.softWorld.setRest(doll.slot, pts, size);
        this.softWorld.setTargets(doll.slot, aim, SOFT_PULL);
        const kick = doll.kick;
        if (kick) doll.limp = Math.max(doll.limp ?? 0, Math.min(1, Math.hypot(kick[0], kick[1], kick[2]) / SOFT_KICK_MAX));
        const limp = doll.limp ?? 0;
        if (limp > 0) {
          // the same damping ratio on the weaker spring
          const f = 1 - (1 - SOFT_LIMP) * limp, g = Math.sqrt(f);
          for (let k = 0; k < POINT_COUNT; k++) { this.limpK[k] = SOFT_K[k] * f; this.limpC[k] = SOFT_C[k] * g; }
          this.softWorld.setSprings(doll.slot, this.limpK, this.limpC, tvel);
          doll.limp = Math.max(0, limp - n * SUBSTEP / SOFT_LIMP_TIME);
        } else this.softWorld.setSprings(doll.slot, SOFT_K, SOFT_C, tvel);
        if (kick) {
          doll.kick = undefined;
          const known = Number.isFinite(kick[3]), reach = SOFT_KICK_REACH * size;
          // He tips about his hips: each point by how high above them it is, the head the whole of it, and more where the blow landed
          const tall = Math.max(1e-3, pts[7] - pts[1]);
          for (let k = 0; k < POINT_COUNT; k++) {
            if (SOFT_KICK_SHARE[k] === 0) continue;
            let w = Math.min(1, Math.max(0, (pts[k * 3 + 1] - pts[1]) / tall));
            if (known) {
              const d = Math.hypot(pts[k * 3] - kick[3], pts[k * 3 + 1] - kick[4], pts[k * 3 + 2] - kick[5]) / reach;
              w += SOFT_KICK_SPREAD * Math.exp(-d * d);
            }
            if (w > 0) this.softWorld.kick(doll.slot, k, kick[0] * w, kick[1] * w, kick[2] * w);
          }
          this.stats.softKicks++;
          this.stats.softKickLast = Math.hypot(kick[0], kick[1], kick[2]);
        }
        aim.set(pts);
      }
      this.softRef(doll, pts, scale, rot, tr);
    }
    for (const [unit, doll] of [...this.softDolls]) {
      if (seen.has(unit)) continue;
      this.softWorld.remove(doll.slot);
      this.softDolls.delete(unit);
    }
    for (let i = 0; i < n; i++) this.softWorld.step();
    this.stats.softMs += performance.now() - t0;
  }

  /** The pose his joints hold now: the soft body's points are drawn as turns away from it */
  private softRef(doll: Doll, pts: Float64Array, scale: Vector3, rot: Quaternion, tr: Vector3): void {
    doll.p0.set(pts);
    doll.rig.nodes.forEach((node, i) => {
      this.reader.world(node).decompose(scale, rot, tr);
      doll.q0[i * 4] = rot.x; doll.q0[i * 4 + 1] = rot.y; doll.q0[i * 4 + 2] = rot.z; doll.q0[i * 4 + 3] = rot.w;
      doll.scale0[i].copyFrom(scale);
      doll.local0[i].copyFrom(node.position);
      doll.localScale0[i].copyFrom(node.scaling);
    });
    doll.rig.riders.forEach((node, i) => doll.riderLocal0[i].copyFrom(node.position));
  }

  /**
   * How far his soft body's chest (the neck and both shoulders) stands off where the animation holds it, level, into `out` (x, z, m), and his
   * size against the bench man's; false when he has no soft body, or it is fading out
   */
  softLean(unit: RuntimeUnit, out: Float64Array): boolean {
    const doll = this.soft ? this.softDolls.get(unit) : undefined;
    if (!doll || doll.fade) return false;
    this.softWorld.readPoints(doll.slot, this.points);
    let x = 0, z = 0;
    for (const k of CHEST) { x += this.points[k * 3] - doll.p0[k * 3]; z += this.points[k * 3 + 2] - doll.p0[k * 3 + 2]; }
    out[0] = x / CHEST.length; out[1] = z / CHEST.length; out[2] = bodySize(doll.p0);
    return true;
  }

  /** Whether he stands on a soft body now */
  hasSoft(unit: RuntimeUnit): boolean {
    const doll = this.soft ? this.softDolls.get(unit) : undefined;
    return !!doll && !doll.fade;
  }

  /** His root has just stepped (dx, dz) to get his feet back under his soft body: the body is not carried with it */
  softStep(unit: RuntimeUnit, dx: number, dz: number): void {
    const doll = this.soft ? this.softDolls.get(unit) : undefined;
    if (!doll) return;
    doll.stepX = (doll.stepX ?? 0) + dx; doll.stepZ = (doll.stepZ ?? 0) + dz;
  }

  /**
   * Point `k` of his soft body into `out` (x y z), where the battle has him: the soft bodies stand on the drawn ground and the battle is flat
   * (a fist left up on its hill swung over everyone's head); false when he has none, or it is fading out
   */
  softPoint(unit: RuntimeUnit, k: number, out: Float64Array): boolean {
    const doll = this.soft ? this.softDolls.get(unit) : undefined;
    if (!doll || doll.fade) return false;
    this.softWorld.readPoints(doll.slot, this.points);
    out[0] = this.points[k * 3]; out[1] = this.points[k * 3 + 1] - groundHeightAt(unit.body.root.position.x, unit.body.root.position.z); out[2] = this.points[k * 3 + 2];
    return true;
  }

  /**
   * The weapon as a body (physics/weapons.ts): for a soft man, the line of his weapon as the animation holds it and as its body lies. His
   * weapon fist is turned from the one onto the other when he is drawn
   */
  weaponTurn: ((unit: RuntimeUnit) => { d0: Vector3; d1: Vector3 } | null) | null = null;

  /** A standing man was struck (RuntimeUnit.onBlow): his soft body takes it at its next step. Draws only */
  softKick(unit: RuntimeUnit, x: number, y: number, z: number): void {
    const doll = this.soft ? this.softDolls.get(unit) : undefined;
    if (!doll) return;
    const kick = doll.kick ?? (doll.kick = new Float64Array([0, 0, 0, NaN, NaN, NaN]));
    const gain = SOFT_KICK / Math.sqrt(Math.max(1e-6, Math.hypot(x, y, z)));
    kick[0] += x * gain; kick[1] += y * gain; kick[2] += z * gain;
    const v = Math.hypot(kick[0], kick[1], kick[2]);
    if (v > SOFT_KICK_MAX) { kick[0] *= SOFT_KICK_MAX / v; kick[1] *= SOFT_KICK_MAX / v; kick[2] *= SOFT_KICK_MAX / v; }
  }

  /** ...and where on him it landed, when the battle knows (in the flat battle: raised to where his soft body stands) */
  softKickAt(unit: RuntimeUnit, x: number, y: number, z: number): void {
    const kick = this.softDolls.get(unit)?.kick;
    if (kick) { kick[3] = x; kick[4] = y + groundHeightAt(unit.body.root.position.x, unit.body.root.position.z); kick[5] = z; }
  }

  softFadeTune(seconds: number): void { SOFT_FADE = seconds; }

  softKickTune(gain: number, most: number, limp = SOFT_LIMP, limpTime = SOFT_LIMP_TIME): void { SOFT_KICK = gain; SOFT_KICK_MAX = most; SOFT_LIMP = limp; SOFT_LIMP_TIME = limpTime; }

  private dropSoft(): void {
    this.softDolls.clear();
    this.softWorld.clear();
  }

  /** Measuring: how far (m) each point of the soft bodies is from the animated pose now, mean and most over the men */
  softReport(): { men: number; mean: number[]; most: number[]; ms: number; snaps: number; kicks: number; kickLast: number } {
    const mean = new Array<number>(POINT_COUNT).fill(0), most = new Array<number>(POINT_COUNT).fill(0);
    const p = new Float64Array(POINT_COUNT * 3);
    for (const doll of this.softDolls.values()) {
      this.softWorld.readPoints(doll.slot, p);
      for (let k = 0; k < POINT_COUNT; k++) {
        const d = Math.hypot(p[k * 3] - doll.p0[k * 3], p[k * 3 + 1] - doll.p0[k * 3 + 1], p[k * 3 + 2] - doll.p0[k * 3 + 2]);
        mean[k] += d / this.softDolls.size;
        if (d > most[k]) most[k] = d;
      }
    }
    return { men: this.softDolls.size, mean: mean.map((v) => +v.toFixed(4)), most: most.map((v) => +v.toFixed(4)), ms: +this.stats.softMs.toFixed(1), snaps: this.stats.softSnaps, kicks: this.stats.softKicks, kickLast: +this.stats.softKickLast.toFixed(2) };
  }

  /** Measuring: the `index`th soft body's points less the animated pose's (45 numbers, m), with whose it is and where his root is */
  softTrace(index: number): { id: string; x: number; z: number; off: number[] } | null {
    const doll = [...this.softDolls.values()][index];
    if (!doll) return null;
    const p = new Float64Array(POINT_COUNT * 3);
    this.softWorld.readPoints(doll.slot, p);
    return { id: doll.unit.definition.id, x: doll.unit.position.x, z: doll.unit.position.z, off: Array.from(p, (v, i) => +(v - doll.p0[i]).toFixed(4)) };
  }

  /** The soft living's pulls, spring frequencies (rad/s) and damping ratios per point, for tuning */
  softTune(pull: readonly number[], omega: readonly number[], zeta: readonly number[], carry = SOFT_CARRY): void {
    SOFT_CARRY = carry;
    for (let i = 0; i < POINT_COUNT; i++) {
      SOFT_PULL[i] = pull[i];
      SOFT_K[i] = omega[i] * omega[i];
      SOFT_C[i] = 2 * zeta[i] * omega[i];
    }
  }

  /** A living man's shape for crowd contact, if he has a kinematic body */
  livingShape(unit: RuntimeUnit): LivingShape | undefined {
    return this.living && this.alive.has(unit) ? this.shapes.get(unit) : undefined;
  }

  private runSubsteps(dt: number): void {
    this.acc += dt;
    let n = Math.floor(this.acc / SUBSTEP);
    this.acc -= n * SUBSTEP;
    if (n > MAX_SUBSTEPS) n = MAX_SUBSTEPS;
    if (n === 0 || this.world.bodies === 0) return;
    const t0 = performance.now();
    for (let i = 0; i < n; i++) this.world.step();
    this.stats.stepMs += performance.now() - t0;
    this.stats.mostAwake = Math.max(this.stats.mostAwake, this.world.awakeBodies());
  }

  /**
   * After the battle: the bodies settle where they are. Those still off their feet (`falling`, SimulationSystem settleFallen) are taken up and drawn along as in the battle,
   * the dead till they lie and the living till they stand: whoever falls in its last step is no ragdoll when it ends
   */
  settle(falling: readonly RuntimeUnit[], dt: number, now: number): void {
    if (!this.enabled) return;
    this.now = now;
    this.reader.invalidate();
    const pts = new Float64Array(POINT_COUNT * 3);
    const moved = new Set(falling), had = new Set(this.byUnit.keys());
    for (const unit of falling) {
      const want = this.wantOf(unit);
      if (!had.has(unit)) {
        if (want === "free" || want === "tied") this.takeUp(unit, pts, now);
        else this.pending.delete(unit);
      }
      // (his soft body stopped as the battle did, where he then stood)
      const soft = this.byUnit.has(unit) || (want !== "free" && want !== "tied") ? this.softDolls.get(unit) : undefined;
      if (soft) { this.softWorld.remove(soft.slot); this.softDolls.delete(unit); }
    }
    const keep: Doll[] = [];
    for (const doll of this.dolls) {
      if (doll.fade && (doll.fade.left -= dt) <= 0) doll.fade = undefined;
      if (moved.has(doll.unit) && had.has(doll.unit) && !this.carry(doll, pts, dt, now)) continue;
      keep.push(doll);
    }
    this.dolls = keep;
    if (this.dolls.length > 0) this.runSubsteps(dt);
    if (this.freeFallen) this.followBodies();
  }

  private handOver(unit: RuntimeUnit, rig: Rig, before: Pending, pts: Float64Array, now: number): void {
    const dt = Math.max(1e-3, now - before.at);
    const vel = new Float64Array(POINT_COUNT * 3);
    for (let i = 0; i < vel.length; i++) vel[i] = (pts[i] - before.points[i]) / dt;
    // Falling from the body: he starts as his soft body stood, moving as it moved (the pose he is drawn from stays the animation's)
    const softDoll = this.bodyFalls && this.soft ? this.softDolls.get(unit) : undefined;
    let start: Float64Array = pts;
    if (softDoll) {
      const sp = new Float64Array(POINT_COUNT * 3), sv = new Float64Array(POINT_COUNT * 3);
      this.softWorld.readPoints(softDoll.slot, sp);
      this.softWorld.readVelocities(softDoll.slot, sv);
      // (the soft body stopped following him when he began to go: what the animation has moved him since comes with it)
      let ok = true;
      for (let i = 0; i < sp.length; i++) if (!Number.isFinite(sp[i]) || !Number.isFinite(sv[i])) { ok = false; break; }
      if (ok && Math.hypot(sp[0] - pts[0], sp[1] - pts[1], sp[2] - pts[2]) < SOFT_SNAP) { start = sp; vel.set(sv); this.stats.softHandovers++; }
    }
    if (this.freeFallen && !unit.isDead) {
      let capped = false;
      for (let k = 0; k < POINT_COUNT; k++) {
        const s = Math.hypot(vel[k * 3], vel[k * 3 + 1], vel[k * 3 + 2]);
        if (s > FREE_HANDOVER_SPEED) { capped = true; for (let c = 0; c < 3; c++) vel[k * 3 + c] *= FREE_HANDOVER_SPEED / s; }
      }
      if (capped) this.stats.cappedHandovers++;
    }
    for (let i = 0; i < pts.length; i++) if (!Number.isFinite(pts[i]) || !Number.isFinite(vel[i])) { this.stats.nonFinite++; return; }
    // A living man's kinematic body gives way to his ragdoll
    const kin = this.alive.get(unit);
    if (kin !== undefined) { this.world.remove(kin); this.alive.delete(unit); this.shapes.delete(unit); }
    const slot = this.world.add(start, vel, bodySize(pts));
    // (the links keep the lengths of the pose, not of a body caught mid-sway)
    if (start !== pts) this.world.setRest(slot, pts, bodySize(pts));
    const q0 = new Float64Array(NODES * 4);
    const scale = new Vector3(), rot = new Quaternion(), tr = new Vector3();
    const scale0: Vector3[] = [];
    rig.nodes.forEach((n, i) => {
      this.reader.world(n).decompose(scale, rot, tr);
      q0[i * 4] = rot.x; q0[i * 4 + 1] = rot.y; q0[i * 4 + 2] = rot.z; q0[i * 4 + 3] = rot.w;
      scale0.push(scale.clone());
    });
    const doll: Doll = {
      unit, rig, slot, q0, scale0,
      local0: rig.nodes.map((n) => n.position.clone()),
      riderLocal0: rig.riders.map((n) => n.position.clone()),
      localScale0: rig.nodes.map((n) => n.scaling.clone()),
      p0: pts.slice(), want: this.wantOf(unit), since: now, landed: false, baked: null, seen: this.stepCount,
      cacheT: new Float64Array(NODES * 3), cacheQ: new Float64Array(NODES * 4), cacheRoot: null,
      freed: false, rootX: NaN, rootZ: NaN, animX: NaN, animZ: NaN, fallTopple: -1, fallDown: 0, lastX: NaN, lastZ: NaN,
    };
    // What his soft body stood off the animation goes on fading on his ragdoll (driveSoft); only what is drawn
    const fade = this.softDolls.get(unit)?.fade;
    if (fade && fade.left > 0 && start === pts) doll.fade = fade;
    this.dolls.push(doll);
    this.byUnit.set(unit, doll);
    this.stats.handed++;
  }

  private drop(doll: Doll): void {
    this.setFreed(doll, false);
    if (!doll.baked) this.world.remove(doll.slot);
    this.byUnit.delete(doll.unit);
    doll.slot = -1;
  }

  /** Too many bodies: the oldest frozen corpses leave the world and stay drawn as they lie */
  private capBodies(): void {
    const living = this.alive.size;
    if (this.world.bodies - living <= MAX_BODIES) return;
    for (const doll of this.dolls) {
      if (this.world.bodies - living <= MAX_BODIES) break;
      if (doll.baked || !this.world.isFrozen(doll.slot)) continue;
      doll.baked = new Float64Array(POINT_COUNT * 3);
      this.world.readPoints(doll.slot, doll.baked);
      this.world.remove(doll.slot);
      this.stats.baked++;
    }
  }

  // ─── Drawing ───

  /** What each written joint held: its own quaternion object (or none) and the values, so the same objects are refilled on restore */
  private saved: Array<{ node: TransformNode; pos: Vector3; qObj: Quaternion | null; q: Quaternion; rot: Vector3; scl: Vector3 }> = [];

  /** Once: writes the ragdolls onto their joints before each frame and puts the joints back after. Install before the terrain lift. */
  install(scene: Scene): void {
    scene.onBeforeRenderObservable.add(() => this.drawPose());
    scene.onAfterRenderObservable.add(() => this.restorePose());
  }

  private points = new Float64Array(POINT_COUNT * 3);

  /** Writes every ragdoll's pose onto its joints, remembering what they held; also for tests (restorePose undoes it) */
  drawPose(): void {
    if (!this.enabled || (this.dolls.length === 0 && this.softDolls.size === 0)) return;
    const t0 = performance.now();
    this.drawReader.invalidate();
    // The battle has stopped stepping (the result, a menu): a man whose animation has moved on since is let go, or his soft body would
    // hold him in his last pose. One who stands as he stood (a pause) keeps it.
    if (this.softDolls.size > 0 && ++this.softIdle > SOFT_IDLE_FRAMES) {
      const now = new Float64Array(POINT_COUNT * 3);
      for (const [unit, doll] of [...this.softDolls]) {
        let moved = unit.body.root.isDisposed();
        if (!moved) {
          this.animatedPoints(unit, doll.rig, now, this.drawReader);
          for (let i = 0; i < now.length && !moved; i++) moved = !(Math.abs(now[i] - doll.p0[i]) < 1e-6);
        }
        if (moved) { this.softWorld.remove(doll.slot); this.softDolls.delete(unit); }
      }
    }
    for (const doll of this.softDolls.values()) {
      if (doll.unit.body.root.isDisposed() || !doll.unit.body.root.isEnabled()) continue;
      if (doll.fade) this.points.set(doll.p0);
      else this.softWorld.readPoints(doll.slot, this.points);
      this.addFade(doll, this.points);
      this.write(doll, this.points, true);
    }
    for (const doll of this.dolls) {
      if (doll.slot < 0 && !doll.baked) continue;
      if (doll.unit.body.root.isDisposed() || !doll.unit.body.root.isEnabled()) continue;
      if (doll.baked) this.points.set(doll.baked);
      else this.world.readPoints(doll.slot, this.points);
      this.addFade(doll, this.points);
      this.write(doll, this.points);
    }
    this.stats.drawMs += performance.now() - t0;
  }

  /** What is left of a fallen man's soft pose, eased out, onto the points he is drawn from */
  private addFade(doll: Doll, p: Float64Array): void {
    const fade = doll.fade;
    if (!fade || fade.left <= 0) return;
    const u = Math.min(1, fade.left / SOFT_FADE), w = u * u * (3 - 2 * u);
    for (let i = 0; i < p.length; i++) p[i] += fade.off[i] * w;
  }

  restorePose(): void {
    if (this.saved.length === 0) return;
    const t0 = performance.now();
    for (let i = this.saved.length - 1; i >= 0; i--) {
      const s = this.saved[i];
      s.node.position.copyFrom(s.pos);
      s.node.scaling.copyFrom(s.scl);
      // The animation may hold on to its quaternion: give the node back that very object, refilled
      if (s.qObj) s.qObj.copyFrom(s.q);
      s.node.rotationQuaternion = s.qObj;
      s.node.rotation.copyFrom(s.rot);
    }
    this.saved.length = 0;
    // The frame's world matrices hold the ragdoll, and Babylon hands a cached one back until the next frame: recompute them from the
    // animation now, so a hand or a blade the battle reads before then is where the animation has it (as the terrain lift does)
    // Only the living: they fight again, so the battle reads their hands and blades. A corpse's joints aren't read (ragdoll == hits checks it),
    // and recomputing every node of 150 wood corpses cost 176 ms a frame.
    // ...and the soft living, who are every man standing, every frame (see recompute)
    // The lazy way (the default; ?restore=eager is the recompute below): a new render id, and Babylon works out afresh each matrix the
    // battle then asks for, which is a few hands and blades and not every piece of every man. At 64 a side it was an eighth of the frame
    if (this.lazyRestore && this.checkRestores <= 0) {
      const any = this.dolls[0] ?? this.softDolls.values().next().value;
      if (any) any.unit.body.root.getScene().incrementRenderId();
      this.stats.restoreMs += performance.now() - t0;
      this.stats.frames++;
      return;
    }
    const roots: TransformNode[] = [];
    for (const doll of this.dolls) if (doll.want !== "free" && !doll.unit.body.root.isDisposed()) roots.push(doll.unit.body.root);
    for (const doll of this.softDolls.values()) if (!doll.unit.body.root.isDisposed()) roots.push(doll.unit.body.root);
    if (this.checkRestores > 0) {
      this.checkRestores--;
      const c = this.restoreCheck(roots);
      this.lastCheck = { worst: Math.max(this.lastCheck.worst, c.worst), nodes: this.lastCheck.nodes + c.nodes, forced: this.lastCheck.forced + c.forced };
    } else for (const root of roots) this.recompute(root, this.fastRestore);
    this.stats.restoreMs += performance.now() - t0;
    this.stats.frames++;
  }

  /** The fast path of recompute (off: Babylon's own, for measuring against) */
  fastRestore = true;
  /** No recompute at all after a frame, only a new render id (off: every living man's matrices recomputed, as before) */
  lazyRestore = new URLSearchParams(globalThis.location?.search ?? "").get("restore") !== "eager";

  /**
   * Every node under `root` given the world matrix its joints hold now. Babylon's own (computeWorldMatrix(true)) cost 0.25 ms a wood man
   * (130 to 280 nodes), nearly all of it bookkeeping. A node whose own position, turn and size have not changed since its matrix was last
   * computed needs only that kept local matrix times its parent's new world matrix, which is the same arithmetic to the bit (restoreCheck);
   * a joint that was written and put back is dirty and goes Babylon's way. Uses Babylon 7.54's private fields: check again on an upgrade.
   */
  private recompute(root: TransformNode, fast: boolean): void {
    root.computeWorldMatrix(true);
    const id = root.getScene().getRenderId();
    for (const child of root.getDescendants(false)) {
      if (!(child instanceof TransformNode)) continue;
      const n = child as unknown as FastNode;
      const parent = n._parentNode;
      // A joint put back: its own matrix again, on its parent's (already done, parents come first), not forced, which would redo every parent above it
      if (fast && n._isDirty && parent && !n._isWorldMatrixFrozen) { child.computeWorldMatrix(false); continue; }
      if (!fast || n._isDirty || !parent || !parent._worldMatrix || n._billboardMode !== 0 || n._transformToBoneReferal || n.hasThinInstances || n._isWorldMatrixFrozen
        || n._cache.pivotMatrixUpdated || n._infiniteDistance || n._position._isDirty || n._scaling._isDirty || n._rotation._isDirty || (n._rotationQuaternion && n._rotationQuaternion._isDirty)
        || child.onAfterWorldMatrixUpdateObservable.hasObservers()) {
        child.computeWorldMatrix(true);
        continue;
      }
      n._localMatrix.multiplyToRef(parent._worldMatrix, n._worldMatrix);
      n._parentUpdateId = parent._childUpdateId;
      n._childUpdateId += 1;
      n._currentRenderId = id;
      if (n._boundingInfoIsDirty !== undefined && !n.doNotSyncBoundingInfo) n._boundingInfoIsDirty = true;
      const m = n._worldMatrix.m;
      n._absolutePosition.copyFromFloats(m[12], m[13], m[14]);
      n._isAbsoluteSynced = false;
      n._worldMatrixDeterminantIsDirty = true;
    }
  }

  /** For tests: the next this-many frames are put back both ways and compared (restoreCheck), the outcome gathered in lastCheck */
  checkRestores = 0;
  lastCheck = { worst: 0, nodes: 0, forced: 0 };

  /**
   * For tests: the most any world-matrix entry differs between the fast path and Babylon's own (0 if it is exact), over how
   * many nodes, how many of them joints just put back, under these roots
   */
  private restoreCheck(roots: TransformNode[]): { worst: number; nodes: number; forced: number } {
    let worst = 0, nodes = 0, forced = 0;
    for (const root of roots) {
      const list = root.getDescendants(false).filter((c): c is TransformNode => c instanceof TransformNode);
      forced += list.filter((c) => (c as unknown as FastNode)._isDirty).length;
      this.recompute(root, true);
      const got = list.map((c) => Float32Array.from(c.getWorldMatrix().m));
      this.recompute(root, false);
      list.forEach((c, i) => { const m = c.getWorldMatrix().m; for (let k = 0; k < 16; k++) worst = Math.max(worst, Math.abs(m[k] - got[i][k])); });
      nodes += list.length;
    }
    return { worst, nodes, forced };
  }

  /**
   * For tests: draws every ragdoll, then measures how far its drawn joints are from its points (the drawn pose plus the lift the terrain will
   * add), and puts the joints back. Millimetres if the turns are right.
   */
  drawError(): { worst: number; at: string; dolls: number; errs?: number[] } {
    this.drawPose();
    const reader = new PoseReader();
    const p = new Float64Array(POINT_COUNT * 3);
    const v = new Vector3();
    let worst = 0, at = "";
    let errs: number[] = [];
    for (const doll of this.dolls) {
      const mine: number[] = [];
      if (doll.slot < 0 && !doll.baked) continue;
      if (doll.baked) p.set(doll.baked); else this.world.readPoints(doll.slot, p);
      const root = doll.unit.body.root;
      const lift = groundHeightAt(root.position.x, root.position.z);
      for (let k = 0; k < POINT_COUNT; k++) {
        const m = reader.world(doll.rig.points[k]);
        if (k === 11 || k === 14) Vector3.TransformCoordinatesToRef(k === 11 ? doll.rig.footL : doll.rig.footR, m, v);
        else m.getTranslationToRef(v);
        const e = Math.hypot(v.x - p[k * 3], v.y + lift - p[k * 3 + 1], v.z - p[k * 3 + 2]);
        mine.push(+e.toFixed(3));
        if (e > worst) { worst = e; at = `${doll.unit.definition.id} point ${k}`; errs = mine; }
      }
    }
    this.restorePose();
    return { worst, at, dolls: this.dolls.length, errs };
  }

  private delta = new Float64Array(NODES * 4);
  private worldQ = new Float64Array(NODES * 4);
  private m1 = new Matrix();
  private m2 = new Matrix();
  private q = new Quaternion();
  private t = new Vector3();
  private s = new Vector3();

  /** The pose in `p` onto the doll's joints. Each joint is turned from its handover rotation by how its bone has turned since. */
  write(doll: Doll, p: Float64Array, soft = false): void {
    const root = doll.unit.body.root;
    const rootW = this.drawReader.world(root);
    // A frozen or baked corpse doesn't move: its joints get what they got last frame, unless the root it hangs from has moved
    const still = !soft && !doll.fade && (doll.baked !== null || this.world.isFrozen(doll.slot));
    if (still && doll.cacheRoot && sameMatrix(doll.cacheRoot, rootW.m)) { this.apply(doll); return; }
    const lift = groundHeightAt(root.position.x, root.position.z);
    // The torso's turn: the frame of pelvis, neck and shoulders now against at handover
    const f = frame(p), f0 = frame(doll.p0);
    // delta = F · F0ᵀ as a quaternion
    const r = mul3(f, transpose3(f0));
    const dq = quatFromMat(r);
    const d = this.delta;
    for (let i = 0; i < NODES; i++) {
      const parent = NODE_PARENT[i];
      if (NODE_FROM[i] < 0) { d.set(dq, i * 4); continue; }
      const pq = d.subarray(parent * 4, parent * 4 + 4);
      const a = NODE_FROM[i], b = NODE_TO[i];
      const d0 = rotate(pq, [doll.p0[b * 3] - doll.p0[a * 3], doll.p0[b * 3 + 1] - doll.p0[a * 3 + 1], doll.p0[b * 3 + 2] - doll.p0[a * 3 + 2]]);
      const d1: V3 = [p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]];
      d.set(qmul(fromTo(d0, d1), pq), i * 4);
    }
    const q = this.q, t = this.t, s = this.s;
    const w = this.worldQ;
    for (let i = 0; i < NODES; i++) {
      const tq = qmul(d.subarray(i * 4, i * 4 + 4), doll.q0.subarray(i * 4, i * 4 + 4));
      w.set(tq, i * 4);
      let lx: number, ly: number, lz: number, lw: number;
      if (i === 0) {
        // The hip hangs from the root: local = world · rootWorld⁻¹, the one matrix inverse
        q.set(tq[0], tq[1], tq[2], tq[3]);
        t.set(p[0], p[1] - lift, p[2]);
        Matrix.ComposeToRef(doll.scale0[0], q, t, this.m2);
        rootW.invertToRef(this.m1);
        this.m2.multiplyToRef(this.m1, this.m2);
        this.m2.decompose(s, q, t);
        lx = q.x; ly = q.y; lz = q.z; lw = q.w;
        doll.cacheT[0] = t.x; doll.cacheT[1] = t.y; doll.cacheT[2] = t.z;
      } else {
        // Joints scale evenly, so a child's turn is its parent's world turn undone, then its own; it stays where it hung at handover
        const pi = NODE_PARENT[i] * 4;
        const lq = qmul([-w[pi], -w[pi + 1], -w[pi + 2], w[pi + 3]], tq);
        [lx, ly, lz, lw] = lq;
        const l0 = doll.local0[i];
        doll.cacheT[i * 3] = l0.x; doll.cacheT[i * 3 + 1] = l0.y; doll.cacheT[i * 3 + 2] = l0.z;
      }
      if (!Number.isFinite(lx + ly + lz + lw + doll.cacheT[i * 3] + doll.cacheT[i * 3 + 1] + doll.cacheT[i * 3 + 2])) { this.stats.nonFinite++; doll.cacheRoot = null; return; }
      doll.cacheQ[i * 4] = lx; doll.cacheQ[i * 4 + 1] = ly; doll.cacheQ[i * 4 + 2] = lz; doll.cacheQ[i * 4 + 3] = lw;
    }
    doll.cacheRoot ??= new Float32Array(16);
    doll.cacheRoot.set(rootW.m);
    // The weapon fist (a rider of the right forearm, node 6): turned in the world from the animated weapon's line onto its body's
    doll.fistQ = null;
    const turn = soft && !doll.fade && this.weaponTurn ? this.weaponTurn(doll.unit) : null;
    if (turn) {
      const fist = doll.rig.riders[1];
      const own = fist.rotationQuaternion ?? Quaternion.RotationYawPitchRoll(fist.rotation.y, fist.rotation.x, fist.rotation.z);
      const fore0 = doll.q0.subarray(6 * 4, 6 * 4 + 4), fore = w.subarray(6 * 4, 6 * 4 + 4);
      const world = qmul(fromTo([turn.d0.x, turn.d0.y, turn.d0.z], [turn.d1.x, turn.d1.y, turn.d1.z]), qmul(fore0, [own.x, own.y, own.z, own.w]));
      const local = qmul([-fore[0], -fore[1], -fore[2], fore[3]], world);
      if (Number.isFinite(local[0] + local[1] + local[2] + local[3])) doll.fistQ = new Quaternion(local[0], local[1], local[2], local[3]);
    }
    this.apply(doll);
  }

  /** The doll's last computed locals onto its joints, remembering what they held */
  private apply(doll: Doll): void {
    for (let i = 0; i < NODES; i++) {
      const node = doll.rig.nodes[i];
      const qObj = node.rotationQuaternion;
      this.saved.push({ node, pos: node.position.clone(), qObj, q: qObj ? qObj.clone() : new Quaternion(), rot: node.rotation.clone(), scl: node.scaling.clone() });
      node.position.set(doll.cacheT[i * 3], doll.cacheT[i * 3 + 1], doll.cacheT[i * 3 + 2]);
      // and the size it had then: an animation's squash would move the joints below it off the ragdoll's points
      node.scaling.copyFrom(doll.localScale0[i]);
      // Drawn through a quaternion of our own, so the animation's object is never written
      node.rotationQuaternion = new Quaternion(doll.cacheQ[i * 4], doll.cacheQ[i * 4 + 1], doll.cacheQ[i * 4 + 2], doll.cacheQ[i * 4 + 3]);
    }
    doll.rig.riders.forEach((node, i) => {
      const qObj = node.rotationQuaternion;
      this.saved.push({ node, pos: node.position.clone(), qObj, q: qObj ? qObj.clone() : new Quaternion(), rot: node.rotation.clone(), scl: node.scaling.clone() });
      node.position.copyFrom(doll.riderLocal0[i]);
      if (i === 1 && doll.fistQ) node.rotationQuaternion = doll.fistQ.clone();
    });
  }

  /** For tests: hand every living humanoid in `units` over as it stands, without stepping, so drawing it must leave it where it is */
  handOverNow(units: readonly RuntimeUnit[], now: number): number {
    this.reader.invalidate();
    let n = 0;
    const pts = new Float64Array(POINT_COUNT * 3);
    for (const unit of units) {
      if (this.byUnit.has(unit)) continue;
      const rig = this.rigOf(unit);
      if (!rig) continue;
      this.animatedPoints(unit, rig, pts);
      this.handOver(unit, rig, { unit, points: pts.slice(), at: now - 1 }, pts, now);
      const doll = this.byUnit.get(unit);
      if (doll) { doll.seen = this.stepCount; n++; }
    }
    return n;
  }

  /** Each body: whose, what it wants, where its pelvis is against the unit's root, and whether it sleeps */
  dollInfo(): Array<Record<string, unknown>> {
    const p = new Float64Array(POINT_COUNT * 3);
    return this.dolls.map((d) => {
      if (d.baked) p.set(d.baked); else this.world.readPoints(d.slot, p);
      const r = d.unit.body.root.position;
      return {
        id: d.unit.definition.id, runtimeId: d.unit.runtimeId, want: d.want, raw: this.wantOf(d.unit), state: d.unit.physicsState, since: +(this.now - d.since).toFixed(2), baked: !!d.baked,
        pelvis: [p[0], p[1], p[2]].map((v) => +v.toFixed(2)), root: [r.x, r.y, r.z].map((v) => +v.toFixed(2)),
        head: [p[6], p[7], p[8]].map((v) => +v.toFixed(2)),
        asleep: d.baked ? true : this.world.isAsleep(d.slot), frozen: d.baked ? true : this.world.isFrozen(d.slot),
      };
    });
  }

  /** For tests: every body turned by `angle` about the axis (ax, ay, az) through its pelvis, as a rigid whole */
  turnAll(angle: number, ax: number, ay: number, az: number): void {
    const l = Math.hypot(ax, ay, az), h = angle / 2, sn = Math.sin(h) / l;
    const q: [number, number, number, number] = [ax * sn, ay * sn, az * sn, Math.cos(h)];
    const p = new Float64Array(POINT_COUNT * 3);
    for (const d of this.dolls) {
      if (d.baked) continue;
      this.world.readPoints(d.slot, p);
      const out = new Float64Array(POINT_COUNT * 3);
      for (let k = 0; k < POINT_COUNT; k++) {
        const r = rotate(q, [p[k * 3] - p[0], p[k * 3 + 1] - p[1], p[k * 3 + 2] - p[2]]);
        out[k * 3] = p[0] + r[0]; out[k * 3 + 1] = p[1] + r[1]; out[k * 3 + 2] = p[2] + r[2];
      }
      this.world.setPoints(d.slot, out);
    }
  }

  report(): Record<string, number> {
    return { dolls: this.dolls.length, bodies: this.world.bodies, awake: this.world.awakeBodies(), inBake: this.dolls.filter((d) => d.baked).length, ...this.stats };
  }
}

const SOFT_K = SOFT_OMEGA.map((w) => w * w);
const SOFT_C = SOFT_OMEGA.map((w, i) => 2 * SOFT_ZETA[i] * w);

/** Which crowd part (bench PARTS index) a shape riding the node at `bone` (child indices from the root) stands for, or -1 */
function partOfBoneFor(unit: RuntimeUnit): (bone: readonly number[]) => number {
  const b = unit.body;
  const parts = new Map<Node, number>([
    [b.hip, 0], [b.torso, 0], [b.neck, 1], [b.headTop, 1],
    [b.leftShoulder, 2], [b.leftElbow, 3], [b.leftHand, 3], [b.rightShoulder, 4], [b.rightElbow, 5], [b.rightHand, 5],
    [b.leftHip, 6], [b.leftKnee, 7], [b.rightHip, 8], [b.rightKnee, 9],
  ].filter(([n]) => !!n) as [Node, number][]);
  // A shape on a node of its own (a wood head's ball, a pauldron's pivot) counts for the nearest joint above it
  return (bone) => {
    for (let n: Node | null = resolvePath(b.root, bone); n && n !== b.root; n = n.parent) {
      const i = parts.get(n);
      if (i !== undefined) return i;
    }
    return -1;
  };
}

/** A body's size against the bench man's, from its trunk */
function bodySize(pts: ArrayLike<number>): number {
  return Math.max(0.2, Math.hypot(pts[3] - pts[0], pts[4] - pts[1], pts[5] - pts[2]) / BENCH_TRUNK);
}

function sameMatrix(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false;
  return true;
}

// ─── Small rotation math (Hamilton quaternions x y z w, column vectors; Babylon's Quaternion is the same rotation) ───

type V3 = [number, number, number];
type Q = ArrayLike<number>;

function qmul(a: Q, b: Q): [number, number, number, number] {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}

function rotate(q: Q, v: V3): V3 {
  const [x, y, z, w] = [q[0], q[1], q[2], q[3]];
  // t = 2 q×v; v' = v + w t + q×t
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}

/** The shortest turn taking direction a onto direction b */
function fromTo(a: V3, b: V3): [number, number, number, number] {
  const la = Math.hypot(a[0], a[1], a[2]), lb = Math.hypot(b[0], b[1], b[2]);
  if (la < 1e-9 || lb < 1e-9) return [0, 0, 0, 1];
  const ax = a[0] / la, ay = a[1] / la, az = a[2] / la, bx = b[0] / lb, by = b[1] / lb, bz = b[2] / lb;
  const dot = ax * bx + ay * by + az * bz;
  if (dot < -0.999999) {
    // Opposite: half a turn about any axis square to a
    let px = 0, py = -az, pz = ay;
    if (Math.hypot(px, py, pz) < 1e-6) { px = az; py = 0; pz = -ax; }
    const l = Math.hypot(px, py, pz);
    return [px / l, py / l, pz / l, 0];
  }
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
  const w = 1 + dot, l = Math.hypot(cx, cy, cz, w);
  return [cx / l, cy / l, cz / l, w / l];
}

/** 3×3, row-major: rows are... columns are the frame's x (shoulders, left to right), y (pelvis to neck), z */
function frame(p: ArrayLike<number>): number[] {
  let yx = p[3] - p[0], yy = p[4] - p[1], yz = p[5] - p[2];
  let l = Math.hypot(yx, yy, yz) || 1;
  yx /= l; yy /= l; yz /= l;
  let xx = p[18] - p[9], xy = p[19] - p[10], xz = p[20] - p[11];
  const k = xx * yx + xy * yy + xz * yz;
  xx -= k * yx; xy -= k * yy; xz -= k * yz;
  l = Math.hypot(xx, xy, xz) || 1;
  xx /= l; xy /= l; xz /= l;
  const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
  return [xx, yx, zx, xy, yy, zy, xz, yz, zz];
}

function transpose3(m: number[]): number[] {
  return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
}

function mul3(a: number[], b: number[]): number[] {
  const o = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) o[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
  return o;
}

/** A rotation matrix (row-major, column vectors) as a quaternion */
function quatFromMat(m: number[]): [number, number, number, number] {
  const tr = m[0] + m[4] + m[8];
  let x: number, y: number, z: number, w: number;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    w = s / 4; x = (m[7] - m[5]) / s; y = (m[2] - m[6]) / s; z = (m[3] - m[1]) / s;
  } else if (m[0] > m[4] && m[0] > m[8]) {
    const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2;
    w = (m[7] - m[5]) / s; x = s / 4; y = (m[1] + m[3]) / s; z = (m[2] + m[6]) / s;
  } else if (m[4] > m[8]) {
    const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2;
    w = (m[2] - m[6]) / s; x = (m[1] + m[3]) / s; y = s / 4; z = (m[5] + m[7]) / s;
  } else {
    const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2;
    w = (m[3] - m[1]) / s; x = (m[2] + m[6]) / s; y = (m[5] + m[7]) / s; z = s / 4;
  }
  const l = Math.hypot(x, y, z, w) || 1;
  return [x / l, y / l, z / l, w / l];
}
