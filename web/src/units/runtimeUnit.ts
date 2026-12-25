import { Vector3, Mesh, MeshBuilder, Color3, Quaternion, Scene, ParticleSystem, TransformNode, type Material } from "@babylonjs/core";
import { createFxAmbient } from "../combat/particleFactory";
import { getMaterialFactory } from "./materialFactory";
import { spend } from "../combat/visualEffects";
import { VAMPIRE_BAT_NODE, VAMPIRE_BAT_WING, vampireBatBeat } from "./spookyDress";
import { RAPTOR_MOUTH } from "./raptorBody";
import { ChainWhip, SpinnerMaces } from "./secretDress";
import { activeDesign } from "./redesign/kit";
import { drawApart } from "./drawBatch";
import { withOwnRandom } from "../physics/random";
import { boardsBuilt } from "./propBuilder";
import { balance, stanceScale } from "../physics/balance";
import { acting } from "../combat/tally";

/*
 * [S] spin while firing (330; card Characteristics "During battle, the machine spins around, launching cannonballs from the cannons"; renaissance.da_vinci_tank.jpg).
 * The da Vinci tank's drum (hull, cannons, muzzles) turns about the upright from its first volley on, DRUM_SPIN.rate rad/s at full speed, reached at
 * spinUp and lost at spinDown per second, and keeps turning through the wait for the next volley and DRUM_SPIN.linger s past it.
 */
const DRUM_SPIN = { rate: 3.5, spinUp: 12, spinDown: 1.5, linger: 1.0 };
// [S] 532 the Gatling crank gunner's stand behind the breech: trunk lean, both arms reached forward and down onto it, a little splay, elbows soft
const GATLING_STAND = { lean: 0.14, reach: 0.95, splay: 0.12, elbow: 0.25 };
/*
 * [S] catapult throw (351; medieval.catapult.jpg). On a shot the arm (CATAPULT_ARM in vehicleBuilder) whips from cocked to upright in CATAPULT_THROW.swing s,
 * easing out, stands there .hold s, then is hauled back down to cocked over .lower of the time left before the next shot. The shot in the bucket is
 * hidden from the throw until the arm is back down.
 */
const CATAPULT_THROW = { swing: 0.12, hold: 0.5, lower: 0.7 };
/** [S] 493 the Exiled Sentinel keeps his axes out .hold s after his last blow (_tendSentinelAxes). */
const SENTINEL_SWAP = { hold: 2.5 };
/** [S] 520 the raptor mount's run (spec at RuntimeUnit._tendRaptorGait). */
const RAPTOR_GAIT = { amp: 0.75, rate: 2.6, full: 3, ease: 8, bob: 0.06 };
/** [S] 520 the Bank Robbers' overhead carry (spec at RuntimeUnit._tendSafeCarry). */
// [S] 530 (b.3) .reach: the safe's floor rides at that share of the shorter robber's straight arm over his shoulder, so both men lock their arms
const SAFE_CARRY = { inset: 0.15, reach: 0.97 };
// [S] 526 the Present Elf's fists on the box's side walls: .out of its half-width out from its centre, .down of its half-height below it
const PRESENT_HOLD = { out: 1.02, down: 0.1 };
/** [S] 520 the Mace Spinner's fists at his hips (spec at RuntimeUnit._holdSpinnerFists). */
// 520b out .2 -> .32: the fists met before his belly (probe), the maces crossing his chest; the render holds them at his flanks
const SPINNER_FISTS = { out: 0.32, ahead: 0.08, up: 0.02 };
const ULLR_HANG = { out: 0.22, fore: -0.1, bend: -0.2 };
/*
 * [S] 549 (lady_red_jade c.3: "short downward sword chop - TABS: wide arc and full-circle polearm sweeps"; card Characteristics: she swings "in very
 * wide arcs, sometimes even in complete circles"). Through an attack on her feet both arms are held out level before the chest (shoulders .reach
 * rad forward, .inward toward the middle, elbows straight), the guandao laid level out of the weapon fist along her front (.dip below level, blade
 * first), and the whole rig turned about the hip: wound .cock rad to the weapon side over the first .wind of the run to the blow, swung through
 * her front (yaw 0, on the man) at the blow (animator blowShare), on .end rad past it to the off side by .through of the rest, then eased back.
 * Every .every-th attack is a complete circle: wound .circleCock, then round through 2 PI - .circleCock and settled a full turn on.
 */
/*
 * [S] 549 (ice_giant c.3: "punch: a short jab - TABS: long-arm slam"; secret.ice_giant.jpg: one long arm brought down straight onto the ground
 * before him; card Characteristics "long arms ... create shockwaves of ice with each punch that connects with a surface"). The fists take turns.
 * Through an attack on his feet the slamming arm is raised (shoulder .cock rad, near straight up, elbow bent .bend, trunk leaning back .back) over
 * the first .raise of the run to the blow (animator blowShare), then brought down straight, fast at the end, to .hit (forward and down to the
 * ground ahead, elbow straight, trunk pitched .pitch into it) at the blow; held on to .end by .hold of the rest and eased back to the animator's
 * pose over the last of it.
 */
const ICE_SLAM = { cock: -2.95, bend: -0.7, back: -0.12, hit: -0.8, end: -0.62, pitch: 0.32, raise: 0.55, hold: 0.6 };
/*
 * [S] 549 (shogun c.2: "walking swing with both feet planted near the target - TABS: fast dash toward the target before the attack";
 * secret.shogun.png: a long low lunge, front knee bent over the foot, rear leg stretched straight behind, trunk pitched forward over the
 * front thigh). Through the Hurricane Dash's flight (the leap's live-air state) his legs are split into that lunge: the off leg forward
 * (.frontHip rad, knee .frontKnee), the weapon-side leg back (.backHip, knee .backKnee), pelvis pitched .pelvis and trunk .trunk forward;
 * the arms are left to the swing that started with the dash (simulationSystem SHOGUN_DASH lands its blow as he comes down).
 */
const SHOGUN_LUNGE = { frontHip: -1.05, frontKnee: 1.15, backHip: 0.85, backKnee: 0.2, pelvis: 0.18, trunk: 0.42 };
const JADE_SWEEP = { reach: -1.42, inward: 0.3, dip: 0.08, cock: 1.9, end: 1.7, wind: 0.4, through: 0.7, circleCock: 0.75, every: 2 };
/*
 * [S] balloon float (332; renaissance.balloon_archer card Characteristics: "balloons attached to them that causes whatever unit the arrow has hit to float
 * upward. Heavier units may require more balloons to float"; Appearance: the arrow's ball "expand[s] into balloons"). A man a balloon arrow strikes
 * (floatOnBalloons) has `per` team balloons swell over his head in `swell` s, `size` m across on `string` m strings, up to `most` from several arrows;
 * while they hold (`seconds` from the last arrow) gravity is cancelled and he rises at `rise` m/s, divided by the square root of his mass (a heavy man
 * needs more arrows: each arrow's balloons add their share), to at most `top` m; then they pop and he falls.
 */
const BALLOON_FLOAT = { seconds: 3, rise: 1.4, top: 3.2, per: 3, most: 9, size: 0.42, string: 0.55, swell: 0.12 };
// [S] 503 the share of the torso's and neck's pitch and roll a steadfast (demon form) man keeps (see _holdSteadfastUpright)
const STEADFAST_UPRIGHT = 0.3;
/*
 * [S] drunk (342; farmer.potion_seller.jpg, card: "making them green and confused ... These tipsy units will fail to concentrate on attacking and wander about;
 * they may even struggle to stand and walk"). While drunk his skin is DRUNK.dye of the way to DRUNK.green and lit .glow of it (his clothes .6 of that), his
 * trunk rolls .roll rad side to side at .rate rad/s with the head lolling against it, and he goes at .slow of his pace; the simulation turns him on his own side (DRUNK_TURN, our change from the card's wander).
 */
/*
 * [S] 460 a bearer's aura on the men inside his ring (applyAura; the Flag Bearer's speeds them up, the Banner Bearer's holds them still): a hastened man
 * walks .haste times his pace; a ring .ring of his height across and .band thick lies at his feet while it holds.
 */
const BEARER_AURA = { haste: 1.5, ring: 0.5, band: 0.035 };
const DRUNK = { green: new Color3(0.35, 0.85, 0.2), dye: 0.8, glow: 0.35, roll: 0.22, rate: 4.5, slow: 0.55 };
/*
 * [S] gilded (351; medieval.healer card Appearance: "a golden beam connects to the unit the healer is curing, turning them gold for a moment"). While a
 * healer's beam is on him (gild) his skin is GILD.dye of the way to GILD.gold and lit .glow of it, his clothes lit .6 of that; no roll, no slow.
 */
/*
 * [S] 467 poisoned by a blow dart (audit 457 legacy.blowdarter c.3: "status:poison is recorded but the target shows no tint or effect - TABS: the hit unit
 * is poisoned and slowly dies"; card Characteristics). For POISON.seconds after a dart his skin is dyed .dye of the way to .tint and lit .glow of it (his
 * clothes .6 of that), without the drunk totter, and every .tick s he loses .dps x .tick health.
 */
export const POISON = { tint: new Color3(0.45, 0.9, 0.12), dye: 0.7, glow: 0.45, seconds: 6, dps: 4, tick: 0.5 };
const GILD = { gold: new Color3(1, 0.78, 0.2), dye: 0.85, glow: 0.45, coat: new Color3(0.95, 0.62, 0.08), coatGlow: 0.22 };
/*
 * [S] the ice crust a freeze leaves on its target (395, see _applyFrostCrust): shards of pale ice on the trunk, head, arms and thighs.
 */
const FROST = { shards: 4, wide: 0.42, color: new Color3(0.5, 0.82, 1.0), glow: 0.28 };
// [S] 475 a man kneeling before the Pharaoh (spec at RuntimeUnit._kneelUntil)
const KNEEL_POSE = { hip: 0.1, knee: 1.55, drop: 0.9, bow: 0.35, arms: 0.25 };
/** [S] 519 the Cheerleader's cheer (spec at RuntimeUnit.startCheer): s held after a buff, raised-V arm angle, forward tip, pump drop, beats per s, elbow. */
/** [S] 535 the Banshee's two-handed curse cast (spec at RuntimeUnit.startCurseCast) */
const CURSE_CAST = { fore: 1.45, inward: 0.18, hold: 0.55, ease: 0.3 };
/** [S] 535 the Solar Architect's wand lay (spec at RuntimeUnit._laySolarWands): torso-frame direction of the rod, and its middle's share of a half-length out of the fist */
const SOLAR_WAND_LAY = { out: 0.55, up: 0.75, fore: 0.35, seat: 0.6 };
/** [S] 540 Vlad's low log carry (spec at RuntimeUnit._carryVladLog): arm pitches, the log's torso-frame direction (across, up, fore) */
const VLAD_CARRY = { shoulder: -0.25, elbow: -0.95, offShoulder: -0.4, offElbow: -1.15, offIn: 0.35, across: -0.5, up: -0.42, fore: 0.75 };
const CHEER = { hold: 1.4, up: 2.5, fore: 0.35, pump: 1.1, hz: 2.5, elbow: 0.15 };
/*
 * [S] 524 the Ice Mage throws each icicle from an open hand (card secret.ice_mage: "shoot icicles out of their hands", Main and Off Hand "Icicle
 * Throw"). Her hands take turns: the throwing arm snaps straight out at the man, shoulder pitched .fore rad forward and .inward toward the midline,
 * elbow straight; the other arm draws back .back rad. Held .hold s at full reach, then eased back over .ease s. The icicle leaves that palm
 * (simulationSystem HAND_LAUNCH "palm", startIceThrow).
 */
/** Suspended in time (RuntimeUnit.suspendInTime): s after one ends before another can take, s to rise to the held height, and the shell's colour, alpha and self-light */
/** s a fallen summon's body lies before it is taken off the field in a puff (main.ts removeVanishedSummons) */
export const SUMMON_VANISH = 2.5;
/** ...and a beast's or a machine's, which the living have to walk through (a cloud takes it: render/keelOver.ts). A man lies till the battle is over: heroes and giants were gone in eight seconds too */
const WRECK_LIES = 8;

const SUSPEND = { immune: 1.5, rise: 0.35, color: new Color3(1.0, 0.86, 0.5), alpha: 0.28, glow: 0.55 };
const ICE_THROW = { fore: 1.5, inward: 0.12, back: 0.45, hold: 0.22, ease: 0.25 };
/** [S] 535 Banshee curse (spec at RuntimeUnit.applyGhostCurse): dye colour, dye share and self-light; wisps: count, length and width (torso widths), ring radius, orbit rad/s, colour. */
// [535b] look 535: on an armoured knight the dye barely showed and four small wisps were lost: brighter self-light, six bigger wisps
export const GHOST_CURSE = { blue: new Color3(0.28, 0.55, 1.25), dye: 0.85, glow: 0.75, wisps: 6, long: 1.1, wide: 0.24, ring: 1.0, orbit: 4.2, wisp: new Color3(0.75, 0.92, 1.3) };
/** [S] 519 Lovestruck hearts (spec at RuntimeUnit.applyLove), in head widths: big heart, small hearts and their size, height over the head, circle radius, orbit rad/s. */
/** [S] 536 the Witch's toadstools on a struck man (spec at RuntimeUnit.applyMushrooms), in head widths. */
const SHROOMS = { seconds: 6, size: 0.2, clear: 0.9, shoulder: 0.45, cap: 0.62, capH: 0.62, stem: 0.2, stemH: 0.5, tilt: 0.7, capC: new Color3(1, 0.22, 0.75), stemC: new Color3(0.95, 0.88, 0.74) };
const LOVE_HEARTS = { big: 0.95, small: 2, smallSize: 0.45, over: 0.85, ring: 0.75, orbit: 2.4, pink: new Color3(1, 0.18, 0.6) };
const FEAR_SKULL = { skull: 1.1, over: 0.9, purple: new Color3(0.62, 0.12, 1), dark: new Color3(0.08, 0.02, 0.12), glow: 0.95 };
const BURN = { tongues: 6 };
/*
 * [S] full gild (352; card Appearance: "turning them gold for a moment"). While gilded every opaque mesh of him (skin, clothes, armour, helm, the props in
 * his hands) wears one shared gold material, GILD.coat lit .coatGlow of it (saturated: GILD.gold lit .glow washed out to cream), the mesh's own material kept and put back when the beam lets go. Prop materials
 * come from the shared cache, so they are swapped per mesh, never tinted in place.
 */
import type { ImpactDelta } from "../combat/impactPresentation";
import type { UnitDefinition } from "../data/unitDefinitions";
import type { ContactRole, CrowdPhysicsProfile, RagdollProfile } from "../data/combatProfiles";
import type { ArticulatedBody } from "./bodyBuilder";
import { isVehicleUnit, CATAPULT_ARM, CATAPULT_ARM_PIVOT } from "./vehicleBuilder";
import { ProceduralAnimator, AnimState, type AttackMotion, type LocomotionBias } from "./proceduralAnimation";
import { resolveObstacleCollisions, type Obstacle } from "../map/obstacles";
import { isPointInsideHazard, type HazardRegion } from "../map/hazards";
import type {
  FxPreset, UnitVisualConfig, VisualStateTag, WeaponPresentationFamily,
} from "./unitVisuals";
import type {
  LinkedActionPreset, LinkedCleanupPolicy, LinkedContributionChannel, LinkedDamageRouting, LinkedMoveMode, LinkedVictoryRouting,
} from "./linkedActorPresets";

export type RuntimeSpawnRole = "placed" | "summoned" | "crew" | "mount" | "attachment";
export type LinkedRelation = "crew" | "mount" | "attachment" | "spawned-child";
export type BattleFeelState = "steady" | "pressure-loaded" | "staggered" | "toppled" | "downed" | "recovering" | "dead";

export interface LinkedEntityDescriptor {
  relation: LinkedRelation;
  label: string;
  persistent: boolean;
  runtimeUnitId?: number;
}

export interface OriginInfo {
  position: Vector3;
  source: "vehicle-socket" | "linked-role" | "parent";
  socket?: "primaryMuzzle" | "muzzleSequence" | "smokeSocket" | "impactOrigin";
  emitter?: RuntimeUnit;
}

/** The rendering group a flung body is drawn in: after the scene's see-through effects, sharing their depth (main.ts keeps its depth uncleared). */
export const FLUNG_RENDER_GROUP = 1;

// A landed heavy blow throws the struck man back off his feet, hip-led (trailer_3_sheet_01 r2c3: the red man leaves seat-first, his trunk tipped back the way
// he goes to ~57 deg from upright with his head still above his hips, one leg trailing down toward where he is going, the other knee kicked up toward the
// striker at hip height): on the land step the trunk pitches BLOW_THROW_TRUNK rad away from the striker about the pelvis (the animator anchors the hip over
// the root and lays the legs out in the flight frame, see THROWN), holds it BLOW_THROW_HOLD s, and settles over the rest of BLOW_THROW_SECONDS, while he is
// thrown back and up in proportion to the blow (its knockback times his own shove response: a club throws a light man further than a heavy one),
// BLOW_THROW_SPEED and BLOW_THROW_LIFT m/s per unit of that, capped at _MAX. Laid outside the crowd lean's clamp and his wall's bracing: while the throw runs
// (isBlowThrown) his wall lets go of him (no slot snap, no bracing) and a man struck from his front half goes straight back out of his file, the way he faced,
// not along a slanting blow into the next man. It is a stagger, not a topple: no balance pressure is loaded, no topple clocks run, he lands on his feet and
// his wall takes him back.
const BLOW_THROW_SECONDS = 0.6;
const BLOW_THROW_HOLD = 0.28;
/** A man not linked into a shield wall (RuntimeUnit.wallLinks) */
const NO_WALL_LINKS: readonly RuntimeUnit[] = [];
// Trunk back past 45 deg at the top of the throw, his seat the lowest point and the pivot (was 1.3 about the feet: laid flat, head-first and lowest)
const BLOW_THROW_TRUNK = 1.0;
const BLOW_THROW_SPEED = 0.75;
const BLOW_THROW_LIFT = 1.0;
const BLOW_THROW_SPEED_MAX = 3.5;
const BLOW_THROW_LIFT_MAX = 3.2;
// However braced or heavy he is, a landed blow puts daylight under his feet: at least BLOW_THROW_LIFT_MIN m/s up and BLOW_THROW_SPEED_MIN m/s back
const BLOW_THROW_LIFT_MIN = 5.0;
const BLOW_THROW_SPEED_MIN = 4.5;

/** What a unit fought in the worker is doing, as each frame says (mirror/unitMirror.ts) */
export interface MirroredState { toppled: boolean; downed: boolean; left: boolean; bolting: boolean; striking: boolean; counts: boolean; fists: boolean; bow: number }

export class RuntimeUnit {
  private static _nextRuntimeId = 1;
  /**
   * Runs `build` and then puts back the numbers units are built by, their ids and their boards' (propBuilder.ts boardsBuilt), so a throwaway unit
   * (physics/unitShapes.ts's fit build) takes none from the battle: ids pick sides in the simulation, and a board is cut by its number
   */
  static withoutTakingIds<T>(build: () => T): T {
    const next = RuntimeUnit._nextRuntimeId, boards = { ...boardsBuilt };
    try {
      return build();
    } finally {
      RuntimeUnit._nextRuntimeId = next;
      Object.assign(boardsBuilt, boards);
    }
  }
  /**
   * Starts those numbers again, the ids at `at`. A battle that has to be one battle whatever was built before it does: a scenario check, and a worker's
   * battle, which the highlights fight again. Any other number that units are built by and that counts on from battle to battle belongs here too
   */
  static restartIds(at = 1): void {
    RuntimeUnit._nextRuntimeId = at;
    boardsBuilt.round = boardsBuilt.slab = 0;
  }
  static timeNowSeconds: () => number = () => performance.now() / 1000;

  readonly runtimeId: number;
  readonly definition: UnitDefinition;
  readonly team: number;
  readonly body: ArticulatedBody;
  /** The skin's own self-light from the factory: the base an fx preset glows on top of and falls back to. */
  private readonly _skinGlow: Color3;
  readonly animator: ProceduralAnimator;
  readonly propMeshes: Mesh[];
  readonly visualConfig: UnitVisualConfig;

  private _ragdollProfile: RagdollProfile;
  private _crowdPhysicsProfile: CrowdPhysicsProfile;
  private _maxHealth: number;
  private _currentHealth: number;
  private _isDead = false;
  private _nextAttackAt = 0;
  private _maceWhirlUntil = 0;
  private _maceWhirlYaw = 0;
  private _deathCleanupAt = Infinity;
  private _deathTime = 0;

  // Movement
  private _moveTarget: Vector3 | null = null;
  private _isMoving = false;
  private _movementVelocity = Vector3.Zero();

  // Physics velocity (used for knockback while alive AND death slide)
  private _velocity = Vector3.Zero();
  private _grounded = true;
  /** Ground landings since spawn: the touchdown of a leap (the Longship's hurl reads it, LONGSHIP_HURL). */
  landings = 0;
  // [S] 392 the last leap was a jump-charge (Super Jump): only that leap takes the live-air pose, not a hop back or a halfling's vault
  private _leapAir = false;
  private _giantFlipElapsed = 0;
  // [S] 437 the Vampire's bat form (spookyDress VAMPIRE_BAT): set by his swoop, shown while he is off the ground, cleared on landing
  private _batForm = false;
  private _batOn = false;
  private _batNode: TransformNode | null | undefined = undefined;
  private _batHidden: Mesh[] = [];

  // Death physics
  private _physicsActive = false;

  // Hit stagger
  private _staggerTimer = 0;
  // Hung on the Reaper's tendril till then (simulationSystem REAPER_IMPALE): limp, pinned by hangAt
  private _hungUntil = 0;
  // Suspended in time (suspendInTime): until when, when it began, the spot he is held over and how high, and the shell drawn round him
  private _suspendUntil = -Infinity;
  /** held still by a freeze (SimulationSystem FREEZE_HOLD): no walking, no attacking until then */
  private _frozenUntil = -Infinity;
  static readonly FREEZE_IMMUNE = 1.5;
  private _suspendedAt = 0;
  private _suspendBase: Vector3 | null = null;
  private _suspendLift = 0;
  private _timeShell: Mesh | null = null;
  private _crowdPressure = 0;
  private _balancePressure = 0;
  private _balanceDirection = new Vector3(0, 0, 1);
  /** Phase 4b (physics/balance.ts): the balance offset across the ground, in pressure units; pushes add to it as vectors, so opposed ones cancel */
  private _leanX = 0;
  private _leanZ = 0;
  private _toppleDirection = new Vector3(0, 0, 1);
  private _toppleDirectionTag: "none" | "forward" | "backward" | "sideways" = "none";
  private _toppleForwardness = 0;
  private _toppledUntil = 0;
  private _downedUntil = 0;
  private _recoveringUntil = 0;
  private _pressureTransferred = 0;
  private _attackInterruptedCount = 0;
  private _attackInterruptedUntil = 0;
  private _lastContactRole: ContactRole | null = null;

  // Ambient FxPreset particle system
  private _fxParticleSystem: ParticleSystem | null = null;

  // Special: spinning (berserker)
  private _spinning = false;
  private _headingHold: number | null = null;
  private _slowMultiplier = 1;
  // A charge's run-in (startCharge): his walk times this until _chargeUntil
  private _chargeMultiplier = 1;
  private _chargeUntil = 0;
  private _cohesionMoveMultiplier = 1;
  private _slowUntil = 0;
  // [S] 460 a bearer's aura (applyAura, BEARER_AURA): haste or stay until _auraUntil, shown by a small ring of the bearer's colour at his feet
  private _auraKind: "haste" | "stay" | null = null;
  private _auraUntil = 0;
  private _auraRing: Mesh | null = null;
  // Drunk from a potion's splash (getDrunk, DRUNK): until when, and whether his skin is dyed green now
  private _drunkUntil = 0;
  private _drunkDyed = false;
  // Poisoned by a blow dart (poison, POISON): until when, and the next damage tick
  private _poisonUntil = 0;
  private _poisonTickAt = 0;
  // Gilded by a healer's beam (gild, GILD): until when
  private _gildUntil = 0;
  private _dyedWith: Color3 | null = null;
  private _skinBase: Color3 | null = null;
  // Gilded meshes and the material each wore before (full gild, GILD)
  private _gildWorn: Map<Mesh, Material> | null = null;

  // Spawn state for reset
  private _spawnPosition: Vector3;
  private _spawnRotationY: number;
  private _spawnRole: RuntimeSpawnRole = "placed";
  private _countsTowardVictory = true;
  private _linkedParent: RuntimeUnit | null = null;
  private _linkedRelation: LinkedRelation | null = null;
  private _linkedDescriptors: LinkedEntityDescriptor[] = [];
  private _linkedChildren = new Set<RuntimeUnit>();
  private _anchoredOffset: Vector3 | null = null;
  private _syncLinkedFacing = true;
  private _linkedRoleLabel: string | null = null;
  private _linkedParentRoleLabel: string | null = null;
  private _isAnchoredActor = false;
  private _isTargetable = true;
  private _isCombatEmitter = true;
  private _damageRouting: LinkedDamageRouting = "self";
  private _victoryRouting: LinkedVictoryRouting = "self";
  private _moveMode: LinkedMoveMode = "self";
  private _cleanupPolicy: LinkedCleanupPolicy = "self";
  private _detachOnParentDeath = false;
  private _actionPreset: LinkedActionPreset = "none";
  private _contributionChannels: LinkedContributionChannel[] = [];
  private _isImpactOrigin = false;
  private _primaryEmitterEnabled = true;
  private _emitterCursor = 0;
  private _vehicleSocketCursor = 0;
  private _attackOriginOffset: Vector3 | null = null;
  private _smokeOriginOffset: Vector3 | null = null;
  private _impactOriginOffset: Vector3 | null = null;
  private _decorativeStandinsSuppressed = false;
  private _expiresAt = Infinity;
  private _collisionPushTotal = 0;
  private _collisionPushPeak = 0;
  private _collisionContactCount = 0;

  /** Shared obstacle list — set once from main.ts after map build */
  static obstacles: readonly Obstacle[] = [];
  /** A man was struck and lives: the push on him, by his mass (m/s). Only the drawing may listen (the soft living's hit reaction) */
  static onBlow: ((unit: RuntimeUnit, x: number, y: number, z: number) => void) | null = null;
  /**
   * Falling from the body (physics/swings.ts falls): whether this man's soft body says if a blow fells him (SimulationSystem._stepBodyBalance).
   * A blow on such a man neither topples him by its pressure nor throws him by rule; the crowd's press still topples by his stance
   */
  static fallsFromBody: ((unit: RuntimeUnit) => boolean) | null = null;
  /**
   * True while a force push lands (push_force: Blackbeard, the Reaper, the magic pushers): a push is a blast, not a stroke, and keeps the rule
   * throw and topple a blast keeps under falling from the body (user, 2026-12-16; without it a boss's footing shrugged off Blackbeard's push)
   */
  static blastBlow = false;
  private _fallsFromBody(): boolean {
    return !RuntimeUnit.blastBlow && (RuntimeUnit.fallsFromBody?.(this) ?? false);
  }
  /** ...which it may for a man free on his feet: not braced in a wall, steadfast, hung, carried or on a horse */
  get canFallFromBody(): boolean {
    return !this._isDead && !this.wallBraced && !this.steadfast && !this.isHung && !this._isAnchoredActor && !this.keepsLevel;
  }
  /**
   * A vehicle, or a man on a horse: nothing knocks it over while it lives. A blast rocks it back along the ground and a press leans it no more than
   * a cart. (December 2026, the user: the jouster "fall[s] over and clip[s] the floor": a topple is drawn from the rider's ragdoll, which carries the
   * horse over with it and has no body for its barrel to rest on, so it sank into the ground.)
   */
  get keepsLevel(): boolean {
    return isVehicleUnit(this.definition.id) || this.rides;
  }
  /**
   * On a horse: the Jouster, the Lasso, the Cavalry (the knight and his horse, an actor of its own that passes its blows on to him: until 2026-12-23
   * only the horse was asked, so no blow ever knocked the knight off it, and he fell off by himself, lay beside it and was back in the saddle at once)
   */
  get rides(): boolean {
    return this.visualConfig.special === "mount_horse" || this._beast === "mount_horse";
  }
  /** On a horse or on the raptor: whatever befalls him while he lives, he is drawn in the saddle. The Raptor Rider is knocked out of the fight like a man on foot, slumped where he sits */
  get inSaddle(): boolean {
    return this.rides || this._beast === "raptor_mount";
  }
  /** What he sits on, where that is an actor of its own linked to him */
  private get _beast(): string | null {
    for (const c of this._linkedChildren) if (c._linkedRelation === "mount") return c.visualConfig.special;
    return null;
  }
  /**
   * Set by the battle: called with every blow (its push) and blast (its throw and lift) a man on a horse takes, before it is dealt, to decide
   * whether it knocks him off (SimulationSystem UNHORSE)
   */
  static onRiderBlow: ((unit: RuntimeUnit, push: number, dir: Vector3) => void) | null = null;
  private _bolt: { targetable: boolean; counts: boolean } | null = null;
  private _left = false;
  /** A horse thrown of its rider bolts (SimulationSystem UNHORSE): nothing aims at it and its side no longer counts it */
  bolt(): void {
    if (this._bolt) return;
    this._bolt = { targetable: this._isTargetable, counts: this._countsTowardVictory };
    this._isTargetable = false;
    this._countsTowardVictory = false;
  }
  get isBolting(): boolean { return this.mirrored ? this.mirrored.bolting : this._bolt !== null; }
  /** ...and once off the field it is gone: still and out of the crowd */
  leaveField(): void {
    this._left = true;
    this.stopMoving();
  }
  get hasLeft(): boolean { return this.mirrored ? this.mirrored.left : this._left; }
  /** The mount he came off, a man the battle made (SimulationSystem UNHORSE, RIDER_SPLIT): whoever steered it steers him (main.ts steerManual) */
  cameOff: RuntimeUnit | null = null;
  /** The unit he was set down as or belongs to: himself, or that of his mount, his cart, or the man who raised him. What he does is told of that one (combat/tally.ts) */
  company: RuntimeUnit = this;
  /** The harm his company has done in this battle, and the enemy who last struck him */
  harmDone = 0;
  struckBy: RuntimeUnit | null = null;
  /** Whose doing it is, what is done to him now: remembered with him, for the fire or the curse it leaves. A friend turned on him is the doing of whoever turned that friend */
  noteStriker(): RuntimeUnit | null {
    const by = acting.unit === this ? null : acting.unit?.team === this.team ? acting.unit.struckBy : acting.unit ?? this.struckBy;
    if (by) this.struckBy = by;
    return by;
  }
  /** A man who steps off a horse keeps the share of its health it had left */
  setHealthShare(share: number): void {
    if (this._isDead) return;
    this._currentHealth = Math.max(1, this._maxHealth * Math.min(1, share));
    this._updateHealthBar();
  }
  /**
   * How much further than an ordinary man's his soft body must lean before he steps or falls: his crowd profile's old resistance to a
   * blow's pressure (threshold x resistance / response) against the medium profile's, rooted because the kick on a soft body grows as the
   * root of the push. A boss 3.7, a heavy 2.2, a light man 0.65. Without it a lone hero was felled by squires as easily as they by him
   */
  get bodyFooting(): number {
    const p = this._crowdPhysicsProfile;
    return Math.sqrt((p.toppleThreshold * Math.max(0.45, p.crowdResistance)) / (p.staggerResponse * p.impactToppleScale) / 0.552);
  }
  /** His soft body has gone past his feet along (dx, dz): he falls that way */
  fallFromBody(now: number, dx: number, dz: number): void {
    if (this._isDead || this.isToppled || this.isDowned) return;
    this._enterTopple(now, this._crowdPhysicsProfile.toppleThreshold, new Vector3(dx, 0, dz), false);
  }
  /** ...or only off them: a step that way to get them back under him, his own doings held up for `seconds` */
  staggerStep(dx: number, dz: number, seconds: number): void {
    if (this._isDead) return;
    this.moveWithBody(dx, dz);
    this._staggerTimer = Math.max(this._staggerTimer, seconds);
  }
  static hazards: readonly HazardRegion[] = [];

  // Health bar
  healthBarMesh: Mesh | null = null;
  healthBarBg: Mesh | null = null;
  healthBarWidth = 1;

  get currentHealth(): number { return this._currentHealth; }
  get maxHealth(): number { return this._maxHealth; }
  get isDead(): boolean { return this._isDead; }
  /** ?mirror=1, the page: the worker's battle decides health and death; this side only shows them (health bars, sounds, the result shot) */
  setMirroredHealth(health: number, dead: boolean): void {
    if (this._currentHealth === health && this._isDead === dead) return;
    this._currentHealth = health;
    this._isDead = dead;
    this._updateHealthBar();
  }
  /** ...and what else of his state the drawing reads (render/unitLife.ts, the team bases, the result's count); null in a battle of this side's own */
  mirrored: MirroredState | null = null;
  get deathCleanupAt(): number { return this._deathCleanupAt; }
  /** When he died (battle seconds), if he has */
  get diedAt(): number { return this._deathTime; }
  get position(): Vector3 { return this.body.root.position; }
  get spawnRole(): RuntimeSpawnRole { return this._spawnRole; }
  get countsTowardVictory(): boolean { return this.mirrored ? this.mirrored.counts : this._countsTowardVictory; }
  get linkedParent(): RuntimeUnit | null { return this._linkedParent; }
  get linkedRelation(): LinkedRelation | null { return this._linkedRelation; }
  get linkedEntities(): readonly LinkedEntityDescriptor[] { return this._linkedDescriptors; }
  get linkedChildren(): readonly RuntimeUnit[] { return [...this._linkedChildren]; }
  get isAnchoredActor(): boolean { return this._isAnchoredActor; }
  get isTargetable(): boolean { return this._isTargetable; }
  get isCombatEmitter(): boolean { return this._isAnchoredActor ? this._isCombatEmitter : this._primaryEmitterEnabled; }
  get linkedRoleLabel(): string | null { return this._linkedRoleLabel; }
  get linkedParentRoleLabel(): string | null { return this._linkedParentRoleLabel; }
  get damageRouting(): LinkedDamageRouting { return this._damageRouting; }
  get victoryRouting(): LinkedVictoryRouting { return this._victoryRouting; }
  get moveMode(): LinkedMoveMode { return this._moveMode; }
  get cleanupPolicy(): LinkedCleanupPolicy { return this._cleanupPolicy; }
  get detachOnParentDeath(): boolean { return this._detachOnParentDeath; }
  get actionPreset(): LinkedActionPreset { return this._actionPreset; }
  get contributionChannels(): readonly LinkedContributionChannel[] { return this._contributionChannels; }
  get isImpactOrigin(): boolean { return this._isImpactOrigin; }
  get decorativeStandinsSuppressed(): boolean { return this._decorativeStandinsSuppressed; }
  get collisionVelocity(): Vector3 {
    return new Vector3(
      this._movementVelocity.x + this._velocity.x,
      0,
      this._movementVelocity.z + this._velocity.z,
    );
  }
  get collisionPushTotal(): number { return this._collisionPushTotal; }
  get collisionPushPeak(): number { return this._collisionPushPeak; }
  get collisionContactCount(): number { return this._collisionContactCount; }
  /**
   * A man killed drops what he carried (trailer_2_sheet_02 r1c2: shields and blades lie among the dead): his shield and the weapon in his fist leave his hands as
   * free copies placed where they were in the world, for the battle's litter to throw and keep, and his own are hidden until he is reset. Once per death.
   * A design's pieces right on his hand are the hand itself, fist or glove, and stay on him (his weapon hangs on a node of its own, render/unitLife.ts, or on
   * the old look's); what he throws is there as well, a piece a paint, and falls as one thing. `were`: how many pieces once fell, each on four of the
   * battle's random numbers, his fist among them.
   */
  shedGear(): { gear: TransformNode[]; were: number } {
    if (this._shedGear.length > 0 || isVehicleUnit(this.definition.id)) return { gear: [], were: 0 };
    const carried = [
      ...this.body.leftHand.getChildren().filter((n) => /shield$/.test(n.name)),
      ...this.body.rightHand.getChildren().filter((n) => !/HandM$/.test(n.name) && (this.propMeshes.includes(n as Mesh) || /bolt|weapon|sword|club|spear|axe|hammer|mace/i.test(n.name))),
    ].filter((n): n is TransformNode => n instanceof TransformNode && n.isEnabled());
    this._shedGear.push(...carried);
    const copies: TransformNode[] = [];
    let thrown: TransformNode | null = null;
    for (const node of carried) {
      if ((node.name === "wood" && !node.metadata?.thrown) || node.name === "darkFistAura") continue;
      node.computeWorldMatrix(true);
      const copy = (node as Mesh).clone(`${node.name}_shed`, null);
      if (!copy) continue;
      drawApart(copy);
      if (node.metadata?.thrown) {
        if (thrown) {
          copy.parent = thrown;
          copy.position.setAll(0); copy.rotationQuaternion = Quaternion.Identity(); copy.scaling.setAll(1);
          node.setEnabled(false);
          continue;
        }
        thrown = copy;
      }
      // Off the hand: a clone keeps its source's parent, and left on the hand it rode the corpse into the air
      copy.parent = null;
      copy.position.copyFrom(node.getAbsolutePosition());
      copy.rotationQuaternion = node.absoluteRotationQuaternion.clone();
      copy.scaling.copyFrom(node.absoluteScaling);
      node.setEnabled(false);
      copies.push(copy);
    }
    return { gear: copies, were: carried.length };
  }
  private _shedGear: TransformNode[] = [];

  get isAirborne(): boolean { return !this._grounded || this.position.y > 0.01; }
  get crowdPressure(): number { return this._crowdPressure; }
  get balancePressure(): number { return this._balancePressure; }
  get pressureLoad(): number {
    return Math.min(1.8, this._balancePressure / Math.max(0.0001, this._crowdPhysicsProfile.balanceCapacity));
  }
  get contactRole(): ContactRole { return this.definition.contactRole; }
  get braceAbsorption(): number { return this.definition.braceAbsorption; }
  get pressureTransferScale(): number { return this.definition.pressureTransferScale; }
  get attackInterruptThreshold(): number { return this.definition.attackInterruptThreshold; }
  get pressureTransferred(): number { return this._pressureTransferred; }
  get attackInterruptedCount(): number { return this._attackInterruptedCount; }
  get attackInterrupted(): boolean { return RuntimeUnit.timeNowSeconds() < this._attackInterruptedUntil; }
  get downedSecondsRemaining(): number {
    return Math.max(0, this._downedUntil - RuntimeUnit.timeNowSeconds());
  }
  get downedBlockActive(): boolean { return this.isDowned && this._grounded; }
  get lastContactRole(): ContactRole | null { return this._lastContactRole; }
  get isPressureLoaded(): boolean {
    return this.pressureLoad >= this._crowdPhysicsProfile.pressureLoadedThreshold;
  }
  get isDowned(): boolean {
    if (this.mirrored) return this.mirrored.downed;
    const now = RuntimeUnit.timeNowSeconds();
    return !this._isDead && now >= this._toppledUntil && now < this._downedUntil && this._grounded && this.position.y <= 0.05;
  }
  get battleFeelState(): "steady" | "pressure-loaded" | "staggered" | "toppled" | "downed" | "recovering" | "dead" {
    if (this._isDead) return "dead";
    if (this.isToppled) return "toppled";
    if (this.isDowned) return "downed";
    if (this.isRecovering) return "recovering";
    if (this.isStaggered) return "staggered";
    if (this.isPressureLoaded) return "pressure-loaded";
    return "steady";
  }
  get balanceState(): "steady" | "pressure-loaded" | "toppled" | "downed" | "recovering" {
    if (this.isToppled) return "toppled";
    if (this.isDowned) return "downed";
    if (this.isRecovering) return "recovering";
    if (this.isPressureLoaded) return "pressure-loaded";
    return "steady";
  }
  get toppleDirectionTag(): "none" | "forward" | "backward" | "sideways" { return this._toppleDirectionTag; }
  get toppleForwardness(): number { return this._toppleForwardness; }
  get crowdPhysicsProfileId(): string { return this._crowdPhysicsProfile.id; }
  get crowdResistance(): number { return this._crowdPhysicsProfile.crowdResistance; }
  get crowdSeparationStrength(): number { return this._crowdPhysicsProfile.separationStrength; }
  get horizontalSpeed(): number { return Math.sqrt(this._velocity.x * this._velocity.x + this._velocity.z * this._velocity.z); }
  get isStaggered(): boolean { return this._staggerTimer > 0.02; }
  get isToppled(): boolean { return this.mirrored ? this.mirrored.toppled : !this._isDead && RuntimeUnit.timeNowSeconds() < this._toppledUntil; }
  /** Striking, and how far his bow is drawn, as the drawing asks (render/unitLife.ts) */
  get isStriking(): boolean { return this.mirrored ? this.mirrored.striking : this.animator.state === AnimState.Attacking; }
  get bowDraw(): number { return this.mirrored ? this.mirrored.bow : this.animator.bowDraw; }
  /** Pinned by hangAt (the Reaper's tendril), alive or dead */
  get isHung(): boolean { return RuntimeUnit.timeNowSeconds() < this._hungUntil; }
  /** Suspended in time by the Chronomancer (suspendInTime): held still in the air, out of his own fight */
  /** A freeze holds the man still for `seconds` (bosses half as long: they resist interruption, hasMeleePoise) */
  freezeHold(seconds: number, now: number): void {
    // a man just held is not held again for FREEZE_IMMUNE s after (a caster's every shot would otherwise keep him frozen for good)
    if (this._isDead || now < this._frozenUntil + RuntimeUnit.FREEZE_IMMUNE) return;
    this._frozenUntil = now + (this.hasMeleePoise ? seconds * 0.5 : seconds);
  }

  get isSuspended(): boolean { return !this._isDead && RuntimeUnit.timeNowSeconds() < this._suspendUntil; }
  /** Drawn limp: toppled, down, blasted and still in the air, or hung (the animator's setLimp in update) */
  /** When his topple, down and recovery end (battle seconds; past when over), for measuring them against his ragdoll */
  get fallClock(): { toppledUntil: number; downedUntil: number; recoveringUntil: number } {
    return { toppledUntil: this._toppledUntil, downedUntil: this._downedUntil, recoveringUntil: this._recoveringUntil };
  }
  /**
   * Down until `t` (battle seconds), not before his topple ends; recovering after for as long as he was to (physics/ragdolls.ts: a free
   * man's body holds him down while it moves, phase 4d)
   */
  setDownedUntil(t: number): void {
    if (this._isDead) return;
    const recovery = this._recoveringUntil - this._downedUntil;
    this._downedUntil = Math.max(this._toppledUntil, t);
    this._recoveringUntil = this._downedUntil + Math.max(0, recovery);
  }
  /** His body moved him by (dx, dz) across the ground: out of a wall as anyone is (physics/ragdolls.ts, phase 4d) */
  moveWithBody(dx: number, dz: number): void {
    if (this._linkedParent && this._isAnchoredActor) return;
    this.body.root.position.x += dx;
    this.body.root.position.z += dz;
    resolveObstacleCollisions(this.body.root.position, this.collisionBodyRadius, RuntimeUnit.obstacles);
  }
  get isLimp(): boolean { return this.isToppled || this.isDowned || this._pendingBlastSprawlSeconds > 0 || this.isHung; }
  get isRecovering(): boolean {
    const now = RuntimeUnit.timeNowSeconds();
    return !this._isDead && now >= this._downedUntil && now < this._recoveringUntil;
  }
  get collisionBodyRadius(): number {
    const radiusScale = this.isDowned ? this.definition.downedBlockRadiusScale : 1;
    return this.definition.collisionRadius * radiusScale;
  }
  private _drawnFlung = false;
  get physicsState(): "steady" | "airborne" | "toppled" | "downed" | "recovering" | "dead" {
    if (this._isDead) return "dead";
    const now = RuntimeUnit.timeNowSeconds();
    if (now < this._toppledUntil) return "toppled";
    if (now < this._downedUntil && this._grounded && this.position.y <= 0.05) return "downed";
    if (!this._grounded || this.position.y > 0.04) return "airborne";
    if (now < this._recoveringUntil) return "recovering";
    return "steady";
  }

  constructor(
    definition: UnitDefinition,
    team: number,
    body: ArticulatedBody,
    propMeshes: Mesh[],
    visualConfig: UnitVisualConfig,
    ragdollProfile: RagdollProfile,
    crowdPhysicsProfile: CrowdPhysicsProfile,
  ) {
    this.runtimeId = RuntimeUnit._nextRuntimeId++;
    this.definition = definition;
    this.team = team;
    this.body = body;
    this._skinGlow = body.skinMaterial.emissiveColor.clone();
    this.propMeshes = propMeshes;
    this.visualConfig = visualConfig;
    this._ragdollProfile = ragdollProfile;
    this._crowdPhysicsProfile = crowdPhysicsProfile;
    this._maxHealth = definition.maxHealth;
    this._currentHealth = this._maxHealth;
    this.animator = new ProceduralAnimator(body);
    // each man's own blow and reaction (one-blow-per-man): his share of the line's spread of timing and shape, fixed by his runtime id
    this.animator.variety = this.vary(31);
    this.animator.defaultAttackMotion = this._resolvePrimaryAttackMotion();
    this.animator.locomotionBias = this._resolveLocomotionBias();
    // [S] the minotaur fights bare-fisted: fists carried before the belly, grab then punch (379; proceduralAnimation BULL_FISTS)
    this.animator.bullFists = definition.id === "ancient.minotaur";
    // [S] 463 the Boxer jabs straight out, the gloves taking turns (proceduralAnimation BOXER_JAB; audit 457 boxer c.1)
    this.animator.jabs = definition.id === "legacy.boxer";
    // [S] the sarissa levels his pike in both fists (379; proceduralAnimation PIKE_LEVEL)
    // [S] 463 ...and so does the Pike: levelled two-handed at the hip, thrust along its line (audit 457 pike b.3: "held upright one-handed - TABS:
    // two-handed, levelled forward at the hip"; c.1: "the pike stays vertical when the hit is recorded - TABS: a long levelled pike thrust")
    this.animator.levelsPike = definition.id === "ancient.sarissa" || definition.id === "legacy.pike";
    // [S] the hoplite carries his dory low at the weapon hip, point forward and down (380; proceduralAnimation DORY_CARRY)
    this.animator.carriesDory = definition.id === "ancient.hoplite";
    // [S] 549 Lady Red Jade's sweep is posed by JADE_SWEEP: her blow lands when the guandao crosses her front
    // [S] 549 ...and the Ice Giant's slam by ICE_SLAM: his blow lands when the arm comes down
    this.animator.landsLate = definition.id === "secret.lady_red_jade" || definition.id === "secret.ice_giant";
    this._spawnPosition = body.root.position.clone();
    this._spawnRotationY = body.root.rotation.y;
  }

  /** Initialize ambient particles for FxPreset units. Call after spawn. */
  initFxParticles(scene: Scene): void {
    const preset = this.visualConfig.fxPreset;
    if (!preset || preset === "none") return;
    const emitter = this.body.torsoMesh;
    if (!emitter) return;
    const ps = createFxAmbient(scene, emitter, preset, 8);
    if (ps) {
      ps.start();
      this._fxParticleSystem = ps;
    }
  }

  canAttack(now: number): boolean {
    return !this._isDead && this._staggerTimer <= 0.05 && now >= this._nextAttackAt && this.hasCapability("attack", now);
  }

  setSpawnRole(role: RuntimeSpawnRole, countsTowardVictory = true): void {
    this._spawnRole = role;
    this._countsTowardVictory = countsTowardVictory;
  }

  setLifetime(seconds: number, now = RuntimeUnit.timeNowSeconds()): void {
    this._expiresAt = now + Math.max(0.1, seconds);
  }

  setPrimaryEmitterEnabled(enabled: boolean): void {
    this._primaryEmitterEnabled = enabled;
  }

  configureAnchoredLink(options: {
    roleLabel: string;
    parentRoleLabel?: string;
    offset: Vector3;
    syncFacing?: boolean;
    targetable: boolean;
    combatEmitter: boolean;
    damageRouting: LinkedDamageRouting;
    victoryRouting: LinkedVictoryRouting;
    moveMode: LinkedMoveMode;
    cleanupPolicy: LinkedCleanupPolicy;
    detachOnParentDeath: boolean;
    actionPreset: LinkedActionPreset;
    contributionChannels?: LinkedContributionChannel[];
    healthOverride?: number;
    impactOrigin?: boolean;
    attackOriginOffset?: Vector3;
    smokeOriginOffset?: Vector3;
    impactOriginOffset?: Vector3;
  }): void {
    this._isAnchoredActor = true;
    this._linkedRoleLabel = options.roleLabel;
    this._linkedParentRoleLabel = options.parentRoleLabel ?? null;
    this._anchoredOffset = options.offset.clone();
    this._syncLinkedFacing = options.syncFacing ?? true;
    this._isTargetable = options.targetable;
    this._isCombatEmitter = options.combatEmitter;
    this._damageRouting = options.damageRouting;
    this._victoryRouting = options.victoryRouting;
    this._moveMode = options.moveMode;
    this._cleanupPolicy = options.cleanupPolicy;
    this._detachOnParentDeath = options.detachOnParentDeath;
    this._actionPreset = options.actionPreset;
    this._contributionChannels = [...(options.contributionChannels ?? [])];
    this._maxHealth = options.healthOverride ?? this.definition.maxHealth;
    this._currentHealth = Math.min(this._currentHealth, this._maxHealth);
    this._isImpactOrigin = options.impactOrigin ?? false;
    this._attackOriginOffset = options.attackOriginOffset?.clone() ?? null;
    this._smokeOriginOffset = options.smokeOriginOffset?.clone() ?? null;
    this._impactOriginOffset = options.impactOriginOffset?.clone() ?? null;
  }

  setDecorativeStandinsSuppressed(suppressed: boolean): void {
    this._decorativeStandinsSuppressed = suppressed;
  }

  setBaseBodyVisible(visible: boolean): void {
    for (const mesh of this.body.allMeshes) {
      mesh.isVisible = visible;
    }
    // The skirt hung on a man is part of his body: a hidden crewman (the da Vinci tank's pilot) must not leave it floating over the machine
    for (const mesh of this.propMeshes) {
      if (/Skirt$|Kilt$|^furCollar$/.test(mesh.name)) mesh.isVisible = visible;
    }
  }

  setHealthBarVisible(visible: boolean): void {
    if (this.healthBarMesh) this.healthBarMesh.isVisible = visible;
    if (this.healthBarBg) this.healthBarBg.isVisible = visible;
  }

  addLinkedDescriptor(relation: LinkedRelation, label: string, persistent = true, runtimeUnitId?: number): void {
    this._linkedDescriptors.push({ relation, label, persistent, runtimeUnitId });
  }

  attachLinkedChild(child: RuntimeUnit, relation: LinkedRelation): void {
    this._linkedChildren.add(child);
    child._linkedParent = this;
    child._linkedRelation = relation;
    this.addLinkedDescriptor(
      relation,
      child._linkedRoleLabel ?? child.definition.displayName,
      relation !== "spawned-child",
      child.runtimeId,
    );
  }

  detachLinkedChild(child: RuntimeUnit): void {
    if (!this._linkedChildren.delete(child)) return;
    this._linkedDescriptors = this._linkedDescriptors.filter((descriptor) => descriptor.runtimeUnitId !== child.runtimeId);
    if (child._linkedParent === this) {
      child._linkedParent = null;
      child._linkedRelation = null;
    }
  }

  /**
   * [S] 425 a gunman who has thrown his guns away fights on bare-fisted (card pirate.flintlock: "They throw away the pistols as soon as a shot is
   * fired, and will proceed by punching enemy units"): from now on a light melee man at fist reach who rushes in, his blows plain strikes, and his
   * next blow due `ready` s from `now` instead of after the gun's reload.
   */
  disarmToFists(now: number, ready: number): void {
    (this as { definition: UnitDefinition }).definition = {
      ...this.definition, attackProfileId: "melee.light", aiProfileId: "ai.rush", engageRange: 1.4, weaponHint: undefined, projectileHint: undefined,
    };
    this._fists = true;
    this._nextAttackAt = Math.min(this._nextAttackAt, now + ready);
  }
  private _fists = false;
  /** True once disarmToFists has turned him into a bare-fisted brawler. */
  get fistsOnly(): boolean { return this.mirrored ? this.mirrored.fists : this._fists; }

  /**
   * Boosts the battle sets on a man (kit audit, December 2026): his attacks come rateBoost times as often (the Jarl's Enrage, the Cheerleader's
   * cheer), he walks paceBoost times as fast (Enrage after the first), and no harm reaches him before invulnerableUntil (Enrage's moment).
   */
  rateBoost = 1;
  paceBoost = 1;
  invulnerableUntil = -Infinity;
  /**
   * Another shape stands where his own body is, and that body is switched off (the clam a CLAMS throws is a Halfling under a shell): he is there to be hit all the same
   * (physics/hits.ts). From 14 to 24 December 2026, a swing landing only on what it meets, swords, spears and clubs went through the clams.
   */
  underCover = false;
  /** When a missile last struck him (the Minotaur charges at it) */
  lastMissileAt = -Infinity;

  /** Each Cheerleader's cheer on him, until when (simulationSystem CHEER): each adds .per to his attack rate, so they stack */
  readonly cheers = new Map<object, number>();
  /** His attack rate from the cheers on him at `now` */
  cheerRate(now: number): number {
    let n = 0;
    for (const [k, until] of this.cheers) { if (until > now) n++; else this.cheers.delete(k); }
    return 1 + RuntimeUnit.CHEER_PER * n;
  }
  static CHEER_PER = 0.3;

  setAttackCooldown(now: number, cooldown: number): void {
    cooldown /= this.rateBoost * (this.cheers.size > 0 ? this.cheerRate(now) : 1);
    this._nextAttackAt = now + Math.max(0.05, cooldown);
    if (this.definition.id === "secret.mace_spinner") this._maceWhirlUntil = this._nextAttackAt;
    // Trigger attack animation
    this.animator.triggerAttack(this._resolvePrimaryAttackWindup(cooldown), this._resolvePrimaryAttackMotion());
    // ...and the reload it starts (the scarecrow's A-pose, TPOSE)
    this.animator.noteReload(cooldown);
    // A spinning drum (the da Vinci tank) keeps turning from this volley through the wait for the next one
    this._drumTimer = Math.max(this._drumTimer, cooldown + DRUM_SPIN.linger);
    // A catapult throws (CATAPULT_THROW): the shot leaves on this step, so the arm is already half way through its whip and the bucket empty
    this._throwT = CATAPULT_THROW.swing * 0.5;
    this._throwCd = cooldown;
    this._throwArm(0);
  }

  // A catapult's arm pivot and the shot in its bucket (CATAPULT_ARM), looked up once; time since its last throw (-1: none yet) and that shot's cooldown
  private _catapultArm: TransformNode | null | undefined = undefined;
  private _catapultShot: TransformNode | null = null;
  private _throwT = -1;
  private _throwCd = 1;
  private _throwArm(dt: number): void {
    if (this._catapultArm === undefined) {
      this._catapultArm = this.body.root.getDescendants(false, (n) => n.name === CATAPULT_ARM_PIVOT)[0] as TransformNode | undefined ?? null;
      this._catapultShot = this._catapultArm?.getChildren().find((n): n is TransformNode => n.name === "boulderPayload" || n.name === "pumpkinPayload") ?? null;
    }
    const pivot = this._catapultArm;
    if (!pivot) return;
    const C = CATAPULT_THROW;
    let k = 0; // 0 cocked, 1 upright
    if (this._throwT >= 0) {
      this._throwT += dt;
      const t = this._throwT;
      const lower = Math.max(0.3, (this._throwCd - C.swing - C.hold) * C.lower);
      if (t < C.swing) { const u = t / C.swing; k = 1 - (1 - u) * (1 - u); }
      else if (t < C.swing + C.hold) k = 1;
      else if (t < C.swing + C.hold + lower) { const u = (t - C.swing - C.hold) / lower; k = 1 - u * u * (3 - 2 * u); }
      else { k = 0; this._throwT = -1; }
    }
    pivot.rotation.x = -CATAPULT_ARM.cocked + (CATAPULT_ARM.thrown + CATAPULT_ARM.cocked) * k;
    this._catapultShot?.setEnabled(this._throwT < 0);
  }

  // The da Vinci tank's drum (see DRUM_SPIN), looked up once, its spin (0 still, 1 full speed) and how long it has left to keep turning
  private _drum: TransformNode | null | undefined = undefined;
  private _drumSpin = 0;
  private _drumTimer = 0;
  private _spinDrum(dt: number): void {
    if (this._drum === undefined) this._drum = this.body.root.getChildren().find((n): n is TransformNode => n.name === "davinci_spin") ?? null;
    if (!this._drum) return;
    this._drumTimer -= dt;
    const want = this._drumTimer > 0 && !this._isDead ? 1 : 0;
    this._drumSpin += (want - this._drumSpin) * Math.min(1, dt * (want > this._drumSpin ? DRUM_SPIN.spinUp : DRUM_SPIN.spinDown));
    this._drum.rotation.y += this._drumSpin * DRUM_SPIN.rate * dt;
  }

  moveTo(target: Vector3): void {
    if (this._isDead) return;
    this._moveTarget = target.clone();
    if (!this._isMoving) {
      this._isMoving = true;
      this.animator.setState(AnimState.Walking);
    }
  }

  /** In melee reach of its target, pressing or bracing: humanoids pitch into the shove and flail instead of standing upright. */
  leanIntoShove(): void {
    if (isVehicleUnit(this.definition.id)) return;
    this.animator.leanIntoShove();
  }

  /** In range of its target with a ranged weapon: a gun held level at the man between shots (WINCHESTER_AIM). */
  readyAim(at?: Vector3): void {
    if (isVehicleUnit(this.definition.id)) return;
    this.animator.readyAim(at);
  }

  /** Closing on its target, a few strides out: a heavy weapon comes up cocked over the shoulder; within striking distance it is brought down on its own beat. */
  readyBlow(striking = false, target: RuntimeUnit | null = null, behindRank = false): void {
    if (isVehicleUnit(this.definition.id)) return;
    // A man thrown, toppled or down is no press mark: the beat's club would chase his crown to the ground
    const standing = target && !target.isDead && !target.isBlowThrown && !target.isToppled && !target.isDowned;
    this.animator.readyBlow(striking, behindRank, standing ? target.body.headTop : null);
    if (striking) this._blowTarget = target;
  }
  // The man a press blow lands on: he flinches (head and trunk snapped back) on each slam that reaches him
  private _blowTarget: RuntimeUnit | null = null;

  private _blowStagger = 0;
  private readonly _blowStaggerDir = new Vector3(0, 0, 1);

  /** Thrown by a landed blow and not yet settled (BLOW_THROW): his shield wall lets go of him until he is. */
  get isBlowThrown(): boolean {
    return this._blowStagger > 0;
  }

  // A dwelling blow's club rests on him until then: no flinch snaps him off it before the throw (see SimulationSystem._landMeleeBlow)
  private _flinchHeldUntil = 0;
  holdFlinch(seconds: number): void {
    this._flinchHeldUntil = RuntimeUnit.timeNowSeconds() + seconds;
  }

  /** A heavy blow from `from` with `knockback` m/s of push has just landed on him: he is thrown back off his feet (BLOW_THROW), shown on this very frame. */
  staggerFromBlow(from: Vector3, knockback: number, along?: Vector3): void {
    if (isVehicleUnit(this.definition.id)) return;
    if (this._isDead || this.isToppled || this.isDowned || (this._linkedParent && this._isAnchoredActor)) return;
    // (falling from the body: no throw by rule, but for a push)
    if (this._fallsFromBody()) return;
    const away = this.position.subtract(from);
    away.y = 0;
    const back = this._getFacingVector().scale(-1);
    back.y = 0;
    // Struck from his front half: straight back out of his file
    if (away.lengthSquared() < 0.0001 || Vector3.Dot(away, back) > 0) away.copyFrom(back);
    // the weapon-body prototype (physics/swings.ts): thrown the way the blow drove him, whichever way he faced
    if (along && along.x * along.x + along.z * along.z > 1e-6) away.set(along.x, 0, along.z);
    this._blowStaggerDir.copyFrom(away.normalize());
    this._blowStagger = BLOW_THROW_SECONDS;
    this._staggerTimer = Math.max(this._staggerTimer, BLOW_THROW_SECONDS);
    // Thrown back and up: the feet leave the ground
    const push = knockback * this._crowdPhysicsProfile.shoveResponse;
    const speed = Math.max(BLOW_THROW_SPEED_MIN, Math.min(BLOW_THROW_SPEED_MAX, push * BLOW_THROW_SPEED));
    this._velocity.x = this._blowStaggerDir.x * speed;
    this._velocity.z = this._blowStaggerDir.z * speed;
    this._velocity.y = Math.max(this._velocity.y, Math.max(BLOW_THROW_LIFT_MIN, Math.min(BLOW_THROW_LIFT_MAX, push * BLOW_THROW_LIFT)));
    this._grounded = false;
    // The blow lands after this step's lean was set: put the full pitch on now, before the pose is re-laid on this frame, so the hip is anchored under it
    const [x, z] = this._blowStaggerLean(1);
    this.body.root.rotation.x = x;
    this.body.root.rotation.z = z;
    // His board is knocked off his face, arms flung out and legs laid out in the flight frame, on this frame too
    this.animator.knockBoardOff();
    this.animator.throwBack(BLOW_THROW_SECONDS, BLOW_THROW_HOLD);
    this.animator.update(0);
  }

  /**
   * Root pitch and roll of the blow throw at strength `k`: his trunk tips the way the blow drove him (away from the striker), in his own facing frame, about
   * his pelvis. A positive root pitch tips his top toward his facing (+z local) and a positive roll tips it toward his left, so a man driven back takes a
   * negative pitch.
   */
  private _blowStaggerLean(k: number): [number, number] {
    const forward = Vector3.Dot(this._blowStaggerDir, this._getFacingVector());
    const side = Vector3.Dot(this._blowStaggerDir, this._getRightVector());
    return [forward * BLOW_THROW_TRUNK * k, -side * BLOW_THROW_TRUNK * k];
  }

  /** In a shield wall that is closing on or fighting this enemy: the spear comes down at him. */
  levelSpearAt(enemyGround: Vector3, enemyRadius: number, rearRank: boolean): void {
    this.animator.levelSpearAt(enemyGround, enemyRadius, rearRank);
  }

  /** Slotted into a shield wall this step: the spear stands on the wall's heading. */
  holdSpearInWall(heading: number, boardPlane: number | null = null, slotAt: Vector3 | null = null): void {
    this.animator.holdSpearInWall(heading, boardPlane, slotAt);
  }

  /**
   * Held on his slot in a shield wall this step (see SimulationSystem._holdShieldFrames). Off `full`, crowd pressure does not topple a braced
   * man; under it, a crowd push on him is shared with the men he is linked to (wallLinks). A blast still throws him either way.
   */
  wallBraced = false;
  /**
   * Phase 4d (?physics=full): the braced men of his wall he is linked to this step, his neighbours across and the rank behind or ahead
   * (SimulationSystem._linkShieldWalls). A crowd push on him is shared evenly among him and them, each man's stance deciding his own fall;
   * a man who falls or is thrown is out of his wall, so his links break. Empty off `full`.
   */
  wallLinks: RuntimeUnit[] = [];
  /** [S] 502 the Void Monarch's demon form floats over the press: no shove or blow pitches him over (set by standFirm). */
  steadfast = false;
  /** Steadfast from now on, and a topple under way ends here: he rights himself into the hover. */
  standFirm(): void {
    this.steadfast = true;
    this._toppledUntil = 0; this._downedUntil = 0; this._recoveringUntil = 0;
    this._balancePressure = 0; this._leanX = 0; this._leanZ = 0; this._toppleDirectionTag = "none"; this._toppleForwardness = 0;
  }

  get isMoving(): boolean {
    return this._isMoving;
  }

  /** Formation pacing: scales approach speed so a rank advances with its slowest neighbour. */
  setCohesionMoveMultiplier(multiplier: number): void {
    this._cohesionMoveMultiplier = Math.max(0.5, Math.min(1, multiplier));
  }

  stopMoving(): void {
    this._moveTarget = null;
    this._cohesionMoveMultiplier = 1;
    if (this._isMoving) {
      this._isMoving = false;
      if (this.animator.state === AnimState.Walking) {
        this.animator.setState(AnimState.Idle);
      }
    }
  }

  /** In the air, limp, held up, or getting up again */
  get offHisFeet(): boolean { return this.isAirborne || this.isLimp || this.isRecovering || this.isSuspended; }

  /**
   * The battle is over, and what is left of it in him is a fall and the getting up from it (SimulationSystem.settleFallen): he walks nowhere, no poison and no end of his time
   * takes a winner away, and nothing holds him up
   */
  standDown(): void {
    this.stopMoving();
    this._poisonTickAt = this._expiresAt = Infinity;
    if (this.position.y > 0.01) this._grounded = false;
  }

  teleportTo(pos: Vector3): void {
    if (this._isDead) return;
    this.body.root.position.copyFrom(pos);
  }

  /**
   * [S] 442 held aloft on the Reaper's tendril (simulationSystem REAPER_IMPALE): pinned at `pos` alive or dead, no fall, no tumble, limp and out of
   * his own fight till `until` (re-pinned every step while he hangs).
   */
  hangAt(pos: Vector3, until: number): void {
    this.body.root.position.copyFrom(pos);
    this._velocity.setAll(0);
    this._grounded = false;
    this._deathSpinX = 0;
    this._deathSpinY = 0;
    this._hungUntil = until;
    if (!this._isDead) {
      this.stopMoving();
      this._staggerTimer = Math.max(this._staggerTimer, 0.25);
    }
  }

  /**
   * [S] 514 glued in the Ballooner's grip (simulationSystem GLUE_HOLD): kept on his feet, any topple, sprawl or recovery the crowd push between the
   * two glued men started this step cleared (probe 514: both toppled apart, torsos 2.2 m off with roots .72 m off).
   */
  holdUpright(): void {
    if (this._isDead) return;
    this._toppledUntil = 0; this._downedUntil = 0; this._recoveringUntil = 0;
    this._balancePressure = 0; this._leanX = 0; this._leanZ = 0;
  }

  /**
   * Suspended in time (the Chronomancer's time cubes, eye laser and dial): till `until` he hangs `lift` m over the spot he stood on, rising there
   * over SUSPEND.rise s; gravity, his walk and his blows are stopped and his pose is held as it was. Damage still lands. When it ends he falls from
   * there. While he is held, and for SUSPEND.immune s after he is let go, he cannot be suspended again: a fast caster cannot hold one man for good.
   */
  suspendInTime(until: number, lift: number, now: number): boolean {
    if (this._isDead || this._isAnchoredActor) return false;
    if (now < this._suspendUntil + SUSPEND.immune) return false;
    this._suspendBase = this.body.root.position.clone();
    this._suspendedAt = now;
    this._suspendLift = lift;
    this._suspendUntil = until;
    this.stopMoving();
    this._velocity.setAll(0);
    return true;
  }

  private _holdSuspended(now: number): void {
    const base = this._suspendBase ?? this.body.root.position;
    const k = Math.min(1, (now - this._suspendedAt) / SUSPEND.rise), e = k * k * (3 - 2 * k);
    this.body.root.position.set(base.x, base.y + this._suspendLift * e, base.z);
    this._velocity.setAll(0);
    this._movementVelocity.setAll(0);
    this._grounded = false;
    this._isMoving = false;
    this._moveTarget = null;
    this._updateTimeShell(now);
  }

  private _endSuspension(): void {
    this._timeShell?.dispose(false, false);
    this._timeShell = null;
    this._suspendBase = null;
    if (!this._isDead && this.body.root.position.y > 0.01) this._grounded = false;
  }

  /** A pale gold-white shell round him while he is held, faintly pulsing like a held breath */
  private _updateTimeShell(now: number): void {
    if (!this._timeShell) {
      const scene = this.body.root.getScene();
      const shell = MeshBuilder.CreateIcoSphere("timeSuspendShell", { radius: 1, subdivisions: 1 }, scene);
      shell.material = getMaterialFactory().get("cloth",SUSPEND.color, { alpha: SUSPEND.alpha, emissive: SUSPEND.color.scale(SUSPEND.glow), roughness: 0.2 });
      shell.isPickable = false;
      shell.convertToFlatShadedMesh();
      this._timeShell = shell;
    }
    const lo = new Vector3(Infinity, Infinity, Infinity), hi = new Vector3(-Infinity, -Infinity, -Infinity);
    for (const part of this.body.allMeshes) {
      if (part.isDisposed() || !part.isEnabled() || !part.isVisible) continue;
      part.computeWorldMatrix(true);
      const box = part.getBoundingInfo().boundingBox;
      lo.minimizeInPlace(box.minimumWorld);
      hi.maximizeInPlace(box.maximumWorld);
    }
    if (!Number.isFinite(lo.x)) { lo.copyFrom(this.body.root.position); hi.copyFrom(lo).addInPlaceFromFloats(0, 1.8, 0); }
    const size = hi.subtract(lo), pulse = 1 + 0.04 * Math.sin((now - this._suspendedAt) * 6);
    const r = Math.max(size.x, size.z, size.y * 0.5) * 0.62 * pulse;
    this._timeShell.position.copyFrom(lo.add(hi).scale(0.5));
    this._timeShell.scaling.set(r, size.y * 0.62 * pulse, r);
    this._timeShell.rotation.y = (now - this._suspendedAt) * 0.6;
  }

  /** Let go off the tendril: he falls from where he hangs (a corpse's fall wakes its death physics). */
  dropFromHang(): void {
    this._hungUntil = 0;
    this._grounded = false;
    if (this._isDead) this._physicsActive = true;
  }

  /**
   * A leap (simulationSystem HALFLING_JUMP): thrown off the ground at `rise` m/s up and along flat `dir` fast enough that, under gravity (22) and the
   * air drag of the physics step (1.5 per second), he comes down `dist` metres on. Only from the ground.
   */
  leap(dir: Vector3, dist: number, rise: number): boolean {
    if (this._isDead || !this._grounded || this.position.y > 0.05) return false;
    const airtime = 2 * rise / 22;
    const v = dist / ((1 - Math.exp(-1.5 * airtime)) / 1.5);
    this.stopMoving();
    this._velocity.set(dir.x * v, rise, dir.z * v);
    this._grounded = false;
    // [S] 513 the Ball 'n' Chain's Foolish Jump flies too: the animator takes his stone-first dive from it (STONE_POUND)
    this._leapAir = (this.definition.abilities ?? []).includes("jump_charge" as never)
      || this.definition.id === "secret.ball_n_chain" || this.definition.id === "secret.shogun";
    if (this.definition.id === "secret.samurai_giant") {
      this._leapAir = true;
      this._giantFlipElapsed = 0;
    }
    return true;
  }

  /** [S] 437 the Vampire turns into a bat for this flight (his swoop); he turns back when he lands. */
  startBatForm(): void {
    if (!this._isDead) this._batForm = true;
  }

  get inBatForm(): boolean { return this._batOn; }

  /**
   * Swaps the bat (spookyDress VAMPIRE_BAT) in for the whole body while the bat form flies, and beats its wings. Where a design has put the bat out of sight
   * with the rest of the old look (redesign/kit.ts), what the design draws stays: its vampire has wings of his own, and hidden for a bat no one sees he was
   * gone from the picture. The old look goes in either case: a blow is struck on its pieces, and none finds one that is hidden (physics/hits.ts isLive).
   */
  private _tendBatForm(now: number): void {
    if (this._batNode === undefined) this._batNode = (this.body.root.getChildren().find((n) => n.name === VAMPIRE_BAT_NODE) as TransformNode | undefined) ?? null;
    const bat = this._batNode;
    if (!bat) return;
    const on = this._batForm && !this._grounded && !this._isDead;
    if (on !== this._batOn) {
      this._batOn = on;
      if (on) {
        const seen = bat.getChildMeshes(false).some((m) => m.layerMask !== 0);
        this._batHidden = this.body.root.getChildMeshes(false).filter((m): m is Mesh => m instanceof Mesh && m.isVisible && (seen || m.layerMask === 0) && !m.isDescendantOf(bat));
        for (const m of this._batHidden) m.isVisible = false;
      } else {
        for (const m of this._batHidden) m.isVisible = true;
        this._batHidden = [];
      }
      bat.setEnabled(on);
    }
    if (!on) return;
    for (const n of bat.getChildren()) {
      if (n.name !== VAMPIRE_BAT_WING) continue;
      const side = Math.sign((n as TransformNode).position.x) || 1;
      (n as TransformNode).rotation.z = side * vampireBatBeat(now);
    }
  }

  /*
   * [S] 493 the Exiled Sentinel's shield-to-axe swap (card Characteristics: the shields "turn into deadly axes when within melee range"): while he
   * fights (attacking, and for SENTINEL_SWAP.hold s after a blow) the two bloodied axes (propBuilder SENTINEL_AXE, "sentinelAxe") are on and the
   * two pavises off; out of the fight the boards come back.
   */
  private _sentinelGear: { axes: TransformNode[]; boards: TransformNode[] } | null | undefined = undefined;
  private _sentinelHold = 0;
  private _sentinelOn = false;
  private _tendSentinelAxes(dt: number): void {
    if (this._sentinelGear === undefined) {
      const axes = this.body.root.getDescendants(false, (n) => n.name === "sentinelAxe") as TransformNode[];
      const boards = this.body.root.getDescendants(false, (n) => n.name === "paviseShield" || n.name === "paviseShieldRight") as TransformNode[];
      this._sentinelGear = axes.length ? { axes, boards } : null;
    }
    const gear = this._sentinelGear;
    if (!gear) return;
    if (this.animator.state === AnimState.Attacking) this._sentinelHold = SENTINEL_SWAP.hold;
    else this._sentinelHold -= dt;
    const on = this._sentinelHold > 0 && !this._isDead;
    if (on === this._sentinelOn) return;
    this._sentinelOn = on;
    for (const a of gear.axes) a.setEnabled(on);
    for (const b of gear.boards) b.setEnabled(!on);
  }

  faceTarget(target: Vector3): void {
    const dx = target.x - this.body.root.position.x;
    const dz = target.z - this.body.root.position.z;
    if (dx * dx + dz * dz > 0.001) {
      this.body.root.rotation.y = Math.atan2(dx, dz);
    }
  }

  /** Stands facing this yaw whichever way it steps, until released with null. */
  holdHeading(yaw: number | null): void {
    this._headingHold = yaw;
    if (yaw !== null && !this._isDead) this.body.root.rotation.y = yaw;
  }

  setSpinning(spinning: boolean): void {
    this._spinning = spinning;
  }

  get isSpinning(): boolean { return this._spinning; }

  /** A giant or colossus keeps his footing under missiles and gunfire: a ranged hit hurts and shoves him but does not reset his attack (user, 2026-12-12) */
  get hasRangedPoise(): boolean {
    const size = this.definition.size;
    return size === "giant" || size === "colossal";
  }

  /**
   * A boss (boss_melee, 1000 and up) has poise against blows: a melee hit does not break off his attack. A push still does (RuntimeUnit.blastBlow).
   * (user, 2026-12-16: the Captain, attacking every 0.4 s, broke off every stroke of the Pirate Queen and the Monkey King; the Chieftain at 800 is
   * no boss for this)
   */
  get hasMeleePoise(): boolean {
    return this.definition.archetype === "boss_melee" && this.definition.cost >= 1000;
  }

  /** ranged: the hit is a missile's or a gun's direct hit (not a splash, a blow or a blast), which a giant's poise shrugs off (hasRangedPoise) */
  applyDamage(damage: number, impulse: Vector3, ranged = false): ImpactDelta | null {
    if (this._linkedParent && this._isAnchoredActor && this._damageRouting === "parent") {
      return this._linkedParent.applyDamage(damage, impulse, ranged);
    }
    if (this._isDead || damage <= 0) return null;
    if (RuntimeUnit.timeNowSeconds() < this.invulnerableUntil) return null;
    if (ranged) this.lastMissileAt = RuntimeUnit.timeNowSeconds();
    if (RuntimeUnit.onRiderBlow && this.rides) RuntimeUnit.onRiderBlow(this, impulse.length(), impulse);
    const healthBefore = this._currentHealth;
    const wasDead = this._isDead;
    const stateBefore = this.battleFeelState;
    const by = this.noteStriker();
    if (by) by.company.harmDone += Math.min(damage, healthBefore);
    this._currentHealth -= damage;

    if (this._currentHealth <= 0) {
      this._die(impulse);
      return this._buildImpactDelta(damage, healthBefore, wasDead, stateBefore, impulse);
    }

    // Velocity-based knockback for living units
    const mult = this._ragdollProfile.impactMultiplier;
    const knockScale = mult / Math.max(0.5, this.definition.mass);
    const knockVel = impulse.scale(knockScale * 0.8);
    const horizontalImpulse = Math.sqrt(impulse.x * impulse.x + impulse.z * impulse.z);
    const liftFromHorizontal = horizontalImpulse * knockScale * 0.06;
    const liftFromVertical = Math.max(0, impulse.y * knockScale * 0.22);
    // Keep living-hit lift shallow so topples read as forward pitch, not balloon launches.
    knockVel.y = Math.min(
      0.95,
      Math.max(knockVel.y * 0.12, liftFromHorizontal, liftFromVertical),
    );
    this._velocity.addInPlace(knockVel);
    if (knockVel.y > 0.04) {
      this._grounded = false;
    }

    // Stagger: briefly interrupt movement
    this._staggerTimer = Math.min(0.3, knockScale * 0.15);
    this._crowdPressure = Math.min(
      1.6,
      Math.max(
        this._crowdPressure,
        (impulse.length() * 0.04 * this._crowdPhysicsProfile.staggerResponse) / Math.max(0.45, this._crowdPhysicsProfile.crowdResistance),
      ),
    );
    const impactPressure = (impulse.length() * 0.04 * this._crowdPhysicsProfile.staggerResponse)
      / Math.max(0.45, this._crowdPhysicsProfile.crowdResistance);
    // (falling from the body: the blow reaches his balance through his soft body, kicked below)
    if (!this._fallsFromBody()) this._updateCrowdPhysicsState(
      impactPressure,
      impulse,
      this._crowdPhysicsProfile.impactToppleScale,
    );
    if (!(ranged && this.hasRangedPoise) && !(!ranged && !RuntimeUnit.blastBlow && this.hasMeleePoise)) this._maybeInterruptAttack(impactPressure * this._crowdPhysicsProfile.impactToppleScale, RuntimeUnit.timeNowSeconds());

    // The soft living's hit reaction (physics/ragdolls.ts softKick), which only draws
    if (RuntimeUnit.onBlow && (impulse.x !== 0 || impulse.y !== 0 || impulse.z !== 0)) RuntimeUnit.onBlow(this, impulse.x * knockScale, impulse.y * knockScale, impulse.z * knockScale);

    // Flinch: tilt body toward impact (not while a dwelling blow's club rests on him, see holdFlinch)
    if (RuntimeUnit.timeNowSeconds() >= this._flinchHeldUntil) this.animator.triggerFlinch();
    this._updateHealthBar();
    return this._buildImpactDelta(damage, healthBefore, wasDead, stateBefore, impulse);
  }

  /**
   * Explosion fling: throws the body up and outward from a blast centre. Bypasses the shallow
   * living-hit and death lift caps, which exist to keep ordinary melee hits from ballooning.
   */
  applyBlastLaunch(outward: Vector3, speed: number, lift: number, replaceVelocity = false): void {
    if (this._isAnchoredActor) return;
    if (RuntimeUnit.onRiderBlow && this.rides && !this._isDead) RuntimeUnit.onRiderBlow(this, speed + lift, outward);
    // A signature launch can own the whole trajectory after lethal damage;
    // otherwise the shallow death impulse still supplies an enormous side slide.
    if (replaceVelocity) this._velocity.setAll(0);
    // One launch per flight: rapid shells must not juggle a body across the map.
    if (!replaceVelocity && !this._grounded && this.position.y > 0.2) return;
    const scale = this._ragdollProfile.impactMultiplier / Math.max(0.8, this.definition.mass);
    // Per-body spread keyed on the runtime id (deterministic): each body gets its own height,
    // heading and tumble rate, so a blast scatters a group instead of lifting it as one plane.
    const spread = (salt: number): number => {
      const v = Math.sin(this.runtimeId * 12.9898 + salt * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    const swing = (spread(2) - 0.5) * 1.1;
    const cos = Math.cos(swing);
    const sin = Math.sin(swing);
    const dirX = outward.x * cos - outward.z * sin;
    const dirZ = outward.x * sin + outward.z * cos;
    // Never faster sideways than the base throw: rapid shells have to keep finding the body.
    const throwSpeed = speed * (0.7 + 0.3 * spread(3)) * scale;
    // [S] 503 (void_monarch c.1) a steadfast man (the demon form, standFirm) is slid back a little and keeps floating upright: no lift, no
    // tumble, no sprawl (probe 503: a blast .4 s after the form flung him end over end, root pitched 1.5 rad, "downed" in _ability_after)
    if (this.steadfast && !this._isDead) {
      this._velocity.x += dirX * throwSpeed * 0.2;
      this._velocity.z += dirZ * throwSpeed * 0.2;
      return;
    }
    if (this.keepsLevel) {
      // A vehicle (or a horse) is rocked back along the ground by a blast, not flung end over end.
      this._velocity.x += dirX * throwSpeed * 0.35;
      this._velocity.z += dirZ * throwSpeed * 0.35;
      if (this._isDead) this._physicsActive = true;
      return;
    }
    if (!this._isDead) {
      this._enterTopple(RuntimeUnit.timeNowSeconds(), this._crowdPhysicsProfile.launchThreshold, outward, true);
    }
    this._velocity.x += dirX * throwSpeed;
    this._velocity.z += dirZ * throwSpeed;
    this._velocity.y = Math.max(this._velocity.y, lift * (0.7 + 0.3 * spread(1)) * scale);
    this._grounded = false;

    // End-over-end tumble about the axis across the throw, in the body's own pitch/roll frame.
    const spinRate = 6 + 6 * spread(4);
    const spinX = -(dirX * this._getFacingVector().x + dirZ * this._getFacingVector().z) * spinRate;
    const spinZ = (dirX * this._getRightVector().x + dirZ * this._getRightVector().z) * spinRate;
    if (this._isDead) {
      // A settled corpse is asleep: wake it so the throw and the spin both play.
      this._physicsActive = true;
      this._bounceCount = 0;
      this._deathSpinX = spinX;
      this._deathSpinY = (spread(5) - 0.5) * 6;
      this._corpseYaw = this.body.root.rotation.y + (spread(5) - 0.5) * Math.PI * 2;
    } else {
      this._blastSpinX = spinX;
      this._blastSpinZ = spinZ;
      this._blastTumbling = true;
      this._pendingBlastSprawlSeconds = 3;
    }
  }

  private _buildImpactDelta(
    damageApplied: number,
    healthBefore: number,
    wasDead: boolean,
    stateBefore: BattleFeelState,
    impulse: Vector3,
  ): ImpactDelta {
    const stateAfter = this.battleFeelState;
    return {
      targetRuntimeId: this.runtimeId,
      targetUnitId: this.definition.id,
      damageApplied,
      healthBefore,
      healthAfter: this._currentHealth,
      wasDead,
      isDead: this._isDead,
      stateBefore,
      stateAfter,
      impulseMagnitude: impulse.length(),
      killed: !wasDead && this._isDead,
      toppled: stateBefore !== "toppled" && stateAfter === "toppled",
      downed: stateBefore !== "downed" && stateAfter === "downed",
      staggered: stateBefore !== "staggered" && stateAfter === "staggered",
    };
  }

  applyCollisionImpulse(
    impulse: Vector3,
    contactDirection?: Vector3,
    pressureScale = 1,
    contactRole?: ContactRole,
    toppleScale = 1,
  ): void {
    if (this._isDead || (this._linkedParent && this._isAnchoredActor)) return;
    const horizontalImpulse = new Vector3(impulse.x, 0, impulse.z);
    const magnitude = horizontalImpulse.length();
    if (magnitude <= 0.0001) return;

    this._collisionContactCount += 1;
    if (contactRole) this._lastContactRole = contactRole;
    this._collisionPushTotal += magnitude;
    this._collisionPushPeak = Math.max(this._collisionPushPeak, magnitude);

    const pushScale = 0.42 / Math.max(0.55, this.definition.mass);
    this._velocity.addInPlace(horizontalImpulse.scale(pushScale));
    this._staggerTimer = Math.max(this._staggerTimer, Math.min(0.22, 0.04 + magnitude * 0.025));
    this._crowdPressure = Math.min(
      1.8,
      Math.max(this._crowdPressure, magnitude * 0.18 * this._crowdPhysicsProfile.staggerResponse),
    );
    const adjustedPressure = Math.min(
      1.8,
      (magnitude * 0.18 * this._crowdPhysicsProfile.staggerResponse) / Math.max(0.45, this._crowdPhysicsProfile.crowdResistance),
    );
    this._updateCrowdPhysicsState(
      adjustedPressure,
      contactDirection ?? horizontalImpulse.scale(-1),
      pressureScale * toppleScale * this._crowdPhysicsProfile.compressionToppleScale,
    );
    this._maybeInterruptAttack(adjustedPressure * pressureScale, RuntimeUnit.timeNowSeconds(), contactRole);
    if (magnitude >= 0.9) {
      this.animator.triggerFlinch();
    }
  }

  applyCollisionSeparation(offset: Vector3): void {
    if (this._isDead || (this._linkedParent && this._isAnchoredActor)) return;
    this.body.root.position.addInPlace(offset);
    if (this.body.root.position.y < 0) {
      this.body.root.position.y = 0;
    }
    resolveObstacleCollisions(this.body.root.position, this.collisionBodyRadius, RuntimeUnit.obstacles);
  }

  applyCrowdDisplacement(
    offset: Vector3,
    pressure: number,
    contactDirection?: Vector3,
    pressureScale = 1,
    contactRole?: ContactRole,
  ): void {
    if (this._isDead || this._isAnchoredActor) return;
    if (offset.lengthSquared() <= 0.000001) return;
    if (contactRole) this._lastContactRole = contactRole;

    this.body.root.position.addInPlace(offset);
    if (this.body.root.position.y < 0) {
      this.body.root.position.y = 0;
    }
    resolveObstacleCollisions(this.body.root.position, this.collisionBodyRadius, RuntimeUnit.obstacles);
    this._velocity.x += offset.x * 5.2 * this._crowdPhysicsProfile.shoveResponse;
    this._velocity.z += offset.z * 5.2 * this._crowdPhysicsProfile.shoveResponse;

    const adjustedPressure = pressure / Math.max(0.45, this._crowdPhysicsProfile.crowdResistance);
    this._crowdPressure = Math.min(
      1.8,
      Math.max(this._crowdPressure, adjustedPressure * this._crowdPhysicsProfile.staggerResponse),
    );
    this._staggerTimer = Math.max(
      this._staggerTimer,
      Math.min(0.52, adjustedPressure * 0.11 * this._crowdPhysicsProfile.staggerResponse),
    );
    this._updateCrowdPhysicsState(
      adjustedPressure,
      contactDirection ?? new Vector3(
        -offset.x * 6.5 * this._crowdPhysicsProfile.shoveResponse,
        0,
        -offset.z * 6.5 * this._crowdPhysicsProfile.shoveResponse,
      ),
      pressureScale * this._crowdPhysicsProfile.compressionToppleScale,
    );
    this._maybeInterruptAttack(adjustedPressure * pressureScale, RuntimeUnit.timeNowSeconds(), contactRole);
  }

  registerPressureTransfer(amount: number, contactRole?: ContactRole): void {
    if (this._isDead || amount <= 0) return;
    this._pressureTransferred = Math.max(this._pressureTransferred, amount);
    if (contactRole) this._lastContactRole = contactRole;
  }

  heal(amount: number): void {
    if (this._isDead || amount <= 0) return;
    this._currentHealth = Math.min(this._maxHealth, this._currentHealth + amount);
    this._updateHealthBar();
  }

  /** A charge: he runs in at `multiplier` times his walking speed until world time `until` (or endCharge). */
  startCharge(multiplier: number, until: number): void {
    if (this._isDead) return;
    this._chargeMultiplier = Math.max(1, multiplier);
    this._chargeUntil = until;
  }

  endCharge(): void {
    this._chargeMultiplier = 1;
    this._chargeUntil = 0;
  }

  get isCharging(): boolean {
    return this._chargeMultiplier > 1;
  }

  applySlow(multiplier: number, durationSeconds: number, now: number): void {
    if (this._isDead) return;
    this._slowMultiplier = Math.min(this._slowMultiplier, Math.max(0.2, multiplier));
    this._slowUntil = Math.max(this._slowUntil, now + Math.max(0.1, durationSeconds));
  }

  /**
   * [S] 460 inside a bearer's ring (card: the Flag Bearer "boosts its teammates' movement speed", the Banner Bearer "keeps ally Units stationary"):
   * haste walks him BEARER_AURA.haste times his pace, stay holds him where he stands (he still fights what comes to him), for `seconds`. A flat ring
   * BEARER_AURA.ring of his height across lies at his feet in the bearer's ring material while it holds.
   */
  applyAura(kind: "haste" | "stay", seconds: number, now: number, ringMaterial: Material | null): void {
    if (this._isDead || this._isAnchoredActor) return;
    this._auraKind = kind;
    this._auraUntil = Math.max(this._auraUntil, now + seconds);
    if (!ringMaterial) return;
    if (!this._auraRing) {
      const H = this.body.metrics.overallHeight;
      const ring = MeshBuilder.CreateTorus("auraRing", { diameter: BEARER_AURA.ring * H, thickness: BEARER_AURA.band * H, tessellation: 24 }, this.body.root.getScene());
      ring.scaling.y = 0.25;
      ring.position.y = 0.03 * H;
      ring.isPickable = false;
      ring.parent = this.body.root;
      this._auraRing = ring;
    }
    this._auraRing.material = ringMaterial;
    this._auraRing.setEnabled(true);
  }

  /** His walk under a bearer's aura: 0 held by a Stay banner, BEARER_AURA.haste hastened by a Flag Bearer, else 1. */
  private _auraMove(now: number): number {
    if (now >= this._auraUntil || !this._auraKind) return 1;
    return this._auraKind === "stay" ? 0 : BEARER_AURA.haste;
  }

  /** Splashed by a potion (DRUNK): green and tottering, slowed, for `seconds`; while isDrunk the simulation has him strike his own side instead (DRUNK_TURN). */
  getDrunk(seconds: number): void {
    if (this._isDead || this._isAnchoredActor) return;
    const now = RuntimeUnit.timeNowSeconds();
    this._drunkUntil = Math.max(this._drunkUntil, now + seconds);
    this.applySlow(DRUNK.slow, seconds, now);
  }

  /** Struck by a blow dart (POISON): green and losing health for POISON.seconds. */
  poison(): void {
    if (this._isDead) return;
    const now = RuntimeUnit.timeNowSeconds();
    if (now >= this._poisonUntil) this._poisonTickAt = now + POISON.tick;
    this._poisonUntil = now + POISON.seconds;
  }

  get isPoisoned(): boolean {
    return !this._isDead && RuntimeUnit.timeNowSeconds() < this._poisonUntil;
  }

  /*
   * [S] 535 Banshee curse (card Weapons Banshee Hands: "Units that are cursed will have ghostly effects twirling around them, turning them blue"). For
   * `seconds` the man is dyed GHOST_CURSE.blue (skin and body lit blue, as POISON dyes green) and .wisps pale ghost wisps, long thin unlit spindles,
   * circle his trunk at .ring torso widths, rising and falling as they go.
   */
  private _ghostUntil = 0;
  private _ghostWisps: TransformNode | null = null;
  applyGhostCurse(seconds: number): void {
    if (this._isDead || this._isAnchoredActor) return;
    this._ghostUntil = Math.max(this._ghostUntil, RuntimeUnit.timeNowSeconds() + Math.max(0.1, seconds));
  }
  get isGhostCursed(): boolean { return !this._isDead && RuntimeUnit.timeNowSeconds() < this._ghostUntil; }
  private _applyGhostWisps(now: number): void {
    if (!this.isGhostCursed) {
      if (this._ghostWisps) { this._ghostWisps.dispose(false, false); this._ghostWisps = null; }
      return;
    }
    const torso = this.body.torso;
    const G = GHOST_CURSE;
    if (!this._ghostWisps) {
      const scene = torso.getScene();
      const box = this.body.headMesh?.getBoundingInfo().boundingBox.extendSize;
      const w = Math.max(0.3, (box ? Math.max(box.x, box.z) * 2 : 0.25) * 1.6);
      const mat = getMaterialFactory().get("unlit", G.wisp, { emissive: G.wisp });
      const root = new TransformNode("ghostWisps", scene);
      for (let i = 0; i < G.wisps; i++) {
        const wisp = MeshBuilder.CreateIcoSphere("ghostWisp", { radius: 0.5, subdivisions: 1 }, scene);
        wisp.parent = root; wisp.material = mat; wisp.isPickable = false;
        wisp.scaling.set(w * G.wide, w * G.wide, w * G.long);
      }
      root.metadata = { w };
      this._ghostWisps = root;
    }
    const w = this._ghostWisps.metadata.w as number;
    torso.computeWorldMatrix(true);
    const at = torso.getAbsolutePosition();
    this._ghostWisps.position.set(at.x, at.y, at.z);
    let i = 0;
    for (const child of this._ghostWisps.getChildMeshes(true)) {
      const a = now * G.orbit + (i / G.wisps) * Math.PI * 2;
      // each wisp runs along its circle (its long axis on the tangent), at its own height, bobbing
      child.position.set(Math.cos(a) * w * G.ring, (i % 2 ? 0.25 : -0.2) * w + Math.sin(now * 3 + i) * w * 0.15, Math.sin(a) * w * G.ring);
      child.rotation.set(0.35 * Math.sin(a * 2), -a, 0);
      i++;
    }
  }

  /** Under a healer's beam (GILD): gold for `seconds`. */
  gild(seconds: number): void {
    if (this._isDead) return;
    this._gildUntil = Math.max(this._gildUntil, RuntimeUnit.timeNowSeconds() + seconds);
  }

  get isGilded(): boolean {
    return !this._isDead && RuntimeUnit.timeNowSeconds() < this._gildUntil;
  }

  get isDrunk(): boolean {
    return !this._isDead && RuntimeUnit.timeNowSeconds() < this._drunkUntil;
  }

  /** Struck by a balloon arrow (BALLOON_FLOAT): team balloons swell over his head and float him up until they pop. */
  floatOnBalloons(color: Color3): void {
    if (this._isDead || this._isAnchoredActor) return;
    const now = RuntimeUnit.timeNowSeconds();
    this._floatUntil = now + BALLOON_FLOAT.seconds;
    this._grounded = false;
    const scene = this.body.root.getScene();
    this._balloonRig ??= new TransformNode("balloonRig", scene);
    const paint = getMaterialFactory().get("bone", color, { emissiveIntensity: 0.12 });
    const string = getMaterialFactory().get("cloth", new Color3(0.85, 0.85, 0.82));
    for (let i = 0; i < BALLOON_FLOAT.per && this._balloons.length < BALLOON_FLOAT.most; i++) {
      const k = this._balloons.length;
      // Round the head in a loose bunch, each a little higher and further out than the last
      const a = k * 2.4;
      const out = 0.12 + 0.05 * (k % 3);
      const up = BALLOON_FLOAT.string + 0.08 * (k % 3);
      const holder = new TransformNode("balloon", scene);
      holder.parent = this._balloonRig;
      holder.rotation.set(Math.cos(a) * out, 0, Math.sin(a) * out);
      const ball = MeshBuilder.CreateSphere("balloonBall", { diameter: BALLOON_FLOAT.size, segments: 6 }, scene);
      ball.scaling.set(1, 1.18, 1);
      ball.bakeCurrentTransformIntoVertices();
      ball.convertToFlatShadedMesh();
      ball.material = paint;
      ball.position.y = up + BALLOON_FLOAT.size * 0.55;
      ball.parent = holder;
      const cord = MeshBuilder.CreateCylinder("balloonString", { height: up, diameter: 0.012, tessellation: 3 }, scene);
      cord.material = string;
      cord.position.y = up * 0.5;
      cord.parent = holder;
      holder.scaling.setAll(0.01);
      this._balloons.push({ node: holder, born: now });
    }
  }
  private _floatUntil = 0;
  private _balloonRig: TransformNode | null = null;
  private _balloons: { node: TransformNode; born: number }[] = [];

  /** The balloons ride over his head, swelling in; dead or out of time, they pop. */
  private _tendBalloons(now: number): void {
    if (!this._balloonRig) return;
    if (this._isDead || now >= this._floatUntil) {
      this._balloonRig.dispose(false, false);
      this._balloonRig = null;
      this._balloons = [];
      return;
    }
    this.body.headTop.computeWorldMatrix(true);
    this._balloonRig.position.copyFrom(this.body.headTop.getAbsolutePosition());
    for (const b of this._balloons) b.node.scaling.setAll(Math.max(0.01, Math.min(1, (now - b.born) / BALLOON_FLOAT.swell)));
  }

  update(dt: number, now: number): void {
    // Suspended in time: no gravity, no step, no swing, the pose frozen where it was (the animator does not run); the shell goes when it ends or he dies
    if (this._timeShell && (this._isDead || now >= this._suspendUntil)) this._endSuspension();
    if (!this._isDead && now < this._suspendUntil) {
      this._holdSuspended(now);
      return;
    }
    this._tendBalloons(now);
    // a poisoned man slowly dies (POISON)
    if (this.isPoisoned && now >= this._poisonTickAt) {
      this._poisonTickAt = now + POISON.tick;
      this.applyDamage(POISON.dps * POISON.tick, Vector3.Zero());
    }
    // Animate
    // A blasted body stays limp for its whole flight, not just until the topple clock runs out mid-air.
    this.animator.setLimp(this.isToppled || this.isDowned || this._pendingBlastSprawlSeconds > 0 || now < this._hungUntil);
    const flung = !this._grounded && this.position.y > 0.35;
    this.animator.setAirborne(flung);
    // the live-air shape is only for a jump-charge arc (the leap pose), not for a hop back or a blasted body (that one is limp and takes its own)
    this.animator.setLeapAir(this._leapAir && !this._grounded);
    this._tendBatForm(now);
    this._tendSentinelAxes(dt);
    // A flung body is drawn over the blast it is thrown through (FLUNG_RENDER_GROUP: after the fire and smoke sprites, still depth-tested against the solid
    // scene), so it stays a dark, solid figure against the fireball and the smoke instead of being lit pale by the additive fire in front of it
    if (flung !== this._drawnFlung) {
      this._drawnFlung = flung;
      for (const mesh of this.body.root.getChildMeshes()) mesh.renderingGroupId = flung ? FLUNG_RENDER_GROUP : 0;
    }
    this._tendSafeCarry();
    this._tendPresentHold();
    this._holdSpinnerFists();
    if (this._maceWhirlYaw) {
      this.body.hip.rotation.y -= this._maceWhirlYaw;
      this._maceWhirlYaw = 0;
    }
    this.animator.update(dt);
    this._spinDrum(dt);
    this._throwArm(dt);
    if (this.animator.takeBlowsLanded() > 0 && this._blowTarget && !this._blowTarget.isDead && Vector3.Distance(this._blowTarget.position, this.position) < 3
      && now >= this._blowTarget._flinchHeldUntil) {
      this._blowTarget.animator.triggerFlinch();
    }
    this._applyVisualPresentation(now);
    this._tendChainWhip(dt);
    this._tendRaptorGait(dt);
    this._tendSpinnerMaces(this._maceWhirling(now));
    this._movementVelocity.setAll(0);

    if (this._linkedParent && this._isAnchoredActor) {
      this._updateAnchoredActor(now);
      return;
    }

    if (this._isDead) {
      this._updateDead(dt, now);
      return;
    }

    if (now >= this._expiresAt) {
      this._expire(now);
      return;
    }

    const pos = this.body.root.position;
    this._crowdPressure = Math.max(0, this._crowdPressure - dt * this._crowdPhysicsProfile.recoveryRate);
    this._balancePressure = Math.max(0, this._balancePressure - dt * this._crowdPhysicsProfile.recoveryRate * 0.68);
    if (balance.mode !== "off") {
      const lean = Math.hypot(this._leanX, this._leanZ);
      const kept = lean > 0 ? Math.max(0, lean - dt * this._crowdPhysicsProfile.recoveryRate * 0.68) / lean : 0;
      this._leanX *= kept;
      this._leanZ *= kept;
    }
    this._pressureTransferred = Math.max(0, this._pressureTransferred - dt * this._crowdPhysicsProfile.recoveryRate * 0.8);
    if (this._balancePressure <= 0.001 && !this.isToppled && !this.isDowned && !this.isRecovering) {
      this._balancePressure = 0; this._leanX = 0; this._leanZ = 0;
      this._toppleForwardness = 0;
      this._toppleDirectionTag = "none";
      this._balanceDirection.copyFrom(this._getFacingVector());
    }
    if (this._auraRing && (now >= this._auraUntil || this._isDead)) this._auraRing.setEnabled(false);
    if (now >= this._slowUntil) {
      this._slowMultiplier = 1;
    }
    if (now >= this._chargeUntil) this._chargeMultiplier = 1;
    const physicsState = this.physicsState;

    // ── Physics: gravity + velocity for knockback ──
    if (!this._grounded || this._velocity.lengthSquared() > 0.001) {
      // Gravity, or his balloons holding him up (BALLOON_FLOAT): rising to the top of the float and hanging there
      if (now < this._floatUntil) {
        this._grounded = false;
        const lift = BALLOON_FLOAT.rise * Math.min(1, this._balloons.length / BALLOON_FLOAT.per) / Math.sqrt(Math.max(1, this.definition.mass));
        const want = pos.y < BALLOON_FLOAT.top ? lift : 0;
        this._velocity.y += (want - this._velocity.y) * Math.min(1, dt * 5);
      } else {
        this._velocity.y -= 22 * dt;
      }

      // Apply velocity
      pos.addInPlace(this._velocity.scale(dt));

      // Ground collision (not while the balloons lift him off it)
      if (pos.y <= 0 && now >= this._floatUntil) {
        pos.y = 0;
        if (this._velocity.y < -1) {
          // Bounce slightly
          this._velocity.y *= -0.25;
        } else {
          this._velocity.y = 0;
          if (!this._grounded) this.landings += 1;
          this._grounded = true;
          this._leapAir = false;
          this._batForm = false;
          if (this._pendingBlastSprawlSeconds > 0 && !this._isDead) {
            // The topple clocks ran out mid-flight: restart the downed window where the body comes to rest.
            const now = RuntimeUnit.timeNowSeconds();
            this._downedUntil = Math.max(this._downedUntil, now + this._pendingBlastSprawlSeconds);
            this._recoveringUntil = Math.max(this._recoveringUntil, this._downedUntil + this._crowdPhysicsProfile.recoverySeconds);
          }
          this._pendingBlastSprawlSeconds = 0;
        }
      }

      // Horizontal friction (ground friction stronger than air)
      const friction = this._grounded ? 8.0 : 1.5;
      const decay = Math.max(0, 1 - friction * dt);
      this._velocity.x *= decay;
      this._velocity.z *= decay;

      // Stop tiny residual velocity
      if (this._grounded && this._velocity.lengthSquared() < 0.01) {
        this._velocity.setAll(0);
      }

      // Resolve obstacle collisions after knockback
      resolveObstacleCollisions(pos, this.collisionBodyRadius, RuntimeUnit.obstacles);
    }

    // The stomp's somersault follows its own leap, including frames spent staggering.
    // Turn at the hips so the head clears the ground at the top of the arc.
    if (this._leapAir && this.definition.id === "secret.samurai_giant" && !this._grounded) {
      this._giantFlipElapsed += dt;
      const progress = Math.min(1, this._giantFlipElapsed / 0.52);
      this.body.hip.rotation.x = -2 * Math.PI * progress;
    }

    // ── Stagger: skip movement while staggered ──
    if (this._staggerTimer > 0) {
      this._staggerTimer -= dt;
      this._applyCrowdLean(dt);
      this._updateHealthBar();
      return;
    }

    if (physicsState === "toppled" || physicsState === "airborne" || physicsState === "downed") {
      this.stopMoving();
      this._applyCrowdLean(dt);
      if (physicsState === "airborne" && this._leapAir && this.definition.id === "secret.lady_red_jade") {
        this.body.root.rotation.y += dt * 16;
      }
      this._updateHealthBar();
      return;
    }

    // ── Movement toward target ──
    if (this._moveTarget) {
      const offset = this._moveTarget.subtract(pos);
      offset.y = 0;
      const distSq = offset.lengthSquared();
      if (distSq <= 0.01) {
        this._moveTarget = null;
        this._isMoving = false;
        if (this.animator.state === AnimState.Walking) {
          this.animator.setState(AnimState.Idle);
        }
      } else {
        const dir = offset.normalize();
        const recoveryMoveMultiplier = physicsState === "recovering"
          ? this._crowdPhysicsProfile.recoveryMovePenalty
          : 1;
        const pressureMoveMultiplier = this.isPressureLoaded
          ? Math.max(0.22, 1 - this.pressureLoad * this._crowdPhysicsProfile.pressureMovePenalty)
          : 1;
        const appliedDistance = Math.min(
          this.definition.moveSpeed * this.paceBoost * this._slowMultiplier * this._chargeMultiplier * this._cohesionMoveMultiplier * recoveryMoveMultiplier * pressureMoveMultiplier * this._auraMove(now) * dt,
          Math.sqrt(distSq),
        );
        const proposedPosition = pos.add(dir.scale(appliedDistance));
        const wouldEnterHazard = RuntimeUnit.hazards.some((hazard) => isPointInsideHazard(
          proposedPosition,
          hazard,
          Math.max(0.15, this.collisionBodyRadius * 0.2),
        ));
        if (wouldEnterHazard) {
          this._movementVelocity.setAll(0);
          this._applyCrowdLean(dt);
          this._updateHealthBar();
          return;
        }
        pos.copyFrom(proposedPosition);
        this._movementVelocity.copyFrom(dir.scale(appliedDistance / Math.max(dt, 0.0001)));

        // Face movement direction
        if (this._spinning) {
          this.body.root.rotation.y += dt * 20;
        } else {
          const angle = Math.atan2(dir.x, dir.z);
          this.body.root.rotation.y = this._headingHold ?? angle;
        }

        // Resolve obstacle collisions after movement step
        resolveObstacleCollisions(pos, this.collisionBodyRadius, RuntimeUnit.obstacles);
      }
    }

    this._applyCrowdLean(dt);
    this._updateHealthBar();
  }

  /**
   * A horse or a raptor that is an actor of its own dies with its rider and lies by him, till his body is cleared away (render/keelOver.ts draws it down); it went out of
   * sight the moment he fell. Whatever else is linked to a man or a machine goes with it
   */
  private get _liesDead(): boolean {
    return this._linkedRelation === "mount" && (this.visualConfig.special === "mount_horse" || this.visualConfig.special === "raptor_mount");
  }

  private _updateAnchoredActor(now: number): void {
    const parent = this._linkedParent;
    if (!parent) return;

    if (this._isDead) {
      if (this._liesDead) return;
      this.setBaseBodyVisible(false);
      for (const mesh of this.propMeshes) {
        mesh.isVisible = false;
      }
      this.setHealthBarVisible(false);
      return;
    }

    if (parent.isDead) {
      this._isDead = true;
      this._currentHealth = 0;
      this._deathCleanupAt = this._liesDead ? parent.deathCleanupAt : now;
      this.setHealthBarVisible(false);
      if (this._liesDead) {
        if (this.animator.state !== AnimState.Idle) this.animator.setState(AnimState.Idle);
        return;
      }
      this.setBaseBodyVisible(false);
      for (const mesh of this.propMeshes) {
        mesh.isVisible = false;
      }
      return;
    }

    const offset = this._anchoredOffset ?? Vector3.Zero();
    const yaw = parent.body.root.rotation.y;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const rotatedOffset = new Vector3(
      offset.x * cos + offset.z * sin,
      offset.y,
      -offset.x * sin + offset.z * cos,
    );
    this.body.root.position.copyFrom(parent.position.add(rotatedOffset));
    if (this._syncLinkedFacing) {
      this.body.root.rotation.y = parent.body.root.rotation.y;
    }

    const shouldMirrorWalking =
      this._linkedRelation === "mount" ||
      this._actionPreset === "charge-mount";

    if (parent.animator.state === AnimState.Walking && shouldMirrorWalking) {
      this.animator.setState(AnimState.Walking);
    } else if (this.animator.state !== AnimState.Attacking) {
      this.animator.setState(AnimState.Idle);
    }

    this.setHealthBarVisible(false);
    this._updateHealthBar();
  }

  /** [S] 535 called once as he dies, whatever killed him (SimulationSystem NECRO_CURSE raises a skull-cursed man on the spot); cleared after */
  onDeath: ((unit: RuntimeUnit) => void) | null = null;
  private _die(impulse: Vector3): void {
    this._isDead = true;
    this._currentHealth = 0;
    const onDeath = this.onDeath;
    this.onDeath = null;
    onDeath?.(this);
    this._moveTarget = null;
    this._isMoving = false;
    this._deathTime = RuntimeUnit.timeNowSeconds();
    // a summon's body goes SUMMON_VANISH s after he falls (main.ts removeVanishedSummons): a summoner kept at it all battle left hundreds of bodies
    this._deathCleanupAt = this._deathTime + (this._spawnRole === "summoned" ? SUMMON_VANISH : isVehicleUnit(this.definition.id) ? WRECK_LIES : this._ragdollProfile.cleanupDelaySeconds);
    this._physicsActive = true;

    // Strong launch: scale by impulse and ragdoll profile, inversely by mass
    const massInv = 1.0 / Math.max(0.5, this.definition.mass);
    const deathMult = this._ragdollProfile.deathImpulseMultiplier;
    const launchDir = impulse.scale(deathMult * massInv * 1.2);
    const horizontalImpulse = Math.sqrt(impulse.x * impulse.x + impulse.z * impulse.z);
    const deathLift = Math.max(
      launchDir.y * 0.18,
      horizontalImpulse * deathMult * massInv * 0.1,
    );
    // Death launches should read as knockdown, not sky-high ragdoll balloons.
    launchDir.y = Math.min(1.35, Math.max(0.16, deathLift));
    // Add any existing knockback velocity
    this._velocity.addInPlace(launchDir);

    // Random spin on death
    // Half fall on their faces and half on their backs, and each comes to rest on a heading of its own, so a
    // row of the dead is a litter of bodies and not a rank of planks.
    const fall = Math.random();
    const turn = Math.random();
    this._deathSpinX = isVehicleUnit(this.definition.id) ? 0 : (fall < 0.5 ? -1 : 1) * (1.5 + (fall * 2 % 1) * 3) * massInv;
    this._deathSpinY = (turn - 0.5) * 4 * massInv;
    this._corpseYaw = this.body.root.rotation.y + (turn - 0.5) * Math.PI * 2;

    // Switch to death animation (ragdoll joints)
    this.animator.setState(AnimState.Dead);

    // Hide health bar
    if (this.healthBarMesh) this.healthBarMesh.isVisible = false;
    if (this.healthBarBg) this.healthBarBg.isVisible = false;
  }

  private _expire(now: number): void {
    this._isDead = true;
    this._currentHealth = 0;
    this._moveTarget = null;
    this._isMoving = false;
    this._physicsActive = false;
    this._velocity.setAll(0);
    this._deathTime = now;
    this._deathCleanupAt = now;
    this.setBaseBodyVisible(false);
    for (const mesh of this.propMeshes) {
      mesh.isVisible = false;
    }
    this.setHealthBarVisible(false);
  }

  private _deathSpinX = 0;
  private _deathSpinY = 0;
  private _bounceCount = 0;

  private _updateDead(dt: number, _now: number): void {
    if (!this._physicsActive) return;

    const pos = this.body.root.position;

    // Gravity
    this._velocity.y -= 22 * dt;

    // Apply velocity
    pos.addInPlace(this._velocity.scale(dt));

    // Spin body
    this.body.root.rotation.x += this._deathSpinX * dt;
    this.body.root.rotation.y += this._deathSpinY * dt;

    // Ground collision with bounce
    let flatError = 0;
    if (pos.y <= 0) {
      pos.y = 0;
      if (this._velocity.y < -1.5 && this._bounceCount < 3) {
        // Bounce with energy loss
        this._velocity.y *= -0.3;
        this._velocity.x *= 0.7;
        this._velocity.z *= 0.7;
        this._deathSpinX *= 0.5;
        this._deathSpinY *= 0.5;
        this._bounceCount++;
      } else {
        this._velocity.y = 0;
        // Ground friction
        const friction = 6.0;
        const decay = Math.max(0, 1 - friction * dt);
        this._velocity.x *= decay;
        this._velocity.z *= decay;
        this._deathSpinX *= decay;
        this._deathSpinY *= decay;
        flatError = this._layCorpseFlat(dt);
      }
    } else {
      // Air drag (very light)
      this._velocity.x *= (1 - 0.5 * dt);
      this._velocity.z *= (1 - 0.5 * dt);
    }

    // Settle
    if (pos.y <= 0.01 && this._velocity.lengthSquared() < 0.02 && flatError < 0.02) {
      this._physicsActive = false;
      this._velocity.setAll(0);
    }
  }

  /** A grounded humanoid corpse rolls onto its back or its front rather than resting at a lean or on edge, and tells its animator which. */
  private _layCorpseFlat(dt: number): number {
    if (isVehicleUnit(this.definition.id) || this.animator.walkStyle === "quadruped") return 0;
    const rot = this.body.root.rotation;
    const nearestFlat = (angle: number): number =>
      Math.round((angle - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
    const onSide = Math.abs(Math.sin(rot.z)) > 0.8;
    // A body down on its flank is a plank on edge: it rolls on over about its own length, onto its back or its front.
    const targetX = nearestFlat(rot.x);
    const targetZ = onSide ? rot.z : Math.round(rot.z / Math.PI) * Math.PI;
    // The body's front points along -sin(rot.x) in height, so that is the face left open to the sky.
    this.animator.setLandedFace(-Math.sin(targetX));
    const settle = Math.min(1, dt * 9);
    rot.x += (targetX - rot.x) * settle;
    rot.z += (targetZ - rot.z) * settle;
    // It slews round to its own resting heading as it goes down, slower than it falls.
    const yawLeft = this._corpseYaw === null ? 0 : this._corpseYaw - rot.y;
    rot.y += yawLeft * Math.min(1, dt * 4);
    return Math.abs(targetX - rot.x) + Math.abs(targetZ - rot.z) + Math.abs(yawLeft) * 0.2;
  }

  /** Heading a corpse turns to as it comes to rest; null until the unit dies. */
  private _corpseYaw: number | null = null;

  private _blastTumbling = false;
  private _blastSpinX = 0;
  /** Seconds a blast survivor lies sprawled, counted from the landing and not from the launch. */
  private _pendingBlastSprawlSeconds = 0;
  private _blastSpinZ = 0;

  private _applyCrowdLean(dt: number): void {
    if (this.keepsLevel || this.inSaddle) {
      // Vehicles stay level on their wheels/feet: settle out any pitch or roll.
      const rot = this.body.root.rotation;
      const settle = Math.min(1, dt * 10);
      rot.x -= rot.x * settle;
      rot.z -= rot.z * settle;
      this._blastTumbling = false;
      return;
    }
    if (this._blastTumbling) {
      const rot = this.body.root.rotation;
      if (!this._grounded && (this._velocity.y > 0 || this.position.y > 0.02)) {
        // Blast flight: spin freely instead of settling toward the topple lean.
        rot.x += this._blastSpinX * dt;
        rot.z += this._blastSpinZ * dt;
        return;
      }
      // Landed: drop whole turns so the lay-flat settle below takes the short way round.
      this._blastTumbling = false;
      rot.x = Math.atan2(Math.sin(rot.x), Math.cos(rot.x));
      rot.z = Math.atan2(Math.sin(rot.z), Math.cos(rot.z));
    }
    const horizontalSpeed = this.horizontalSpeed;
    const facing = this._getFacingVector();
    const right = this._getRightVector();
    const balanceDirection = this._balanceDirection.lengthSquared() > 0.0001
      ? this._balanceDirection
      : facing;
    const forwardLoad = Vector3.Dot(balanceDirection, facing);
    const sideLoad = Vector3.Dot(balanceDirection, right);
    if (this.physicsState === "toppled" || this.isDowned) {
      this._blowStagger = 0;
      // Fall all the way over along the dominant push axis: toppled bodies tip past 70 deg,
      // downed ones lie flat on the ground instead of hanging at a lean with their feet planted.
      const settle = Math.min(1, dt * (this.isDowned ? 10 : 7));
      const flat = this.isDowned ? 1.5 : 1.3;
      const pitchDominant = Math.abs(forwardLoad) >= Math.abs(sideLoad);
      const targetLeanX = pitchDominant ? (forwardLoad >= 0 ? -flat : flat) : -forwardLoad * 0.5;
      const targetLeanZ = pitchDominant ? sideLoad * 0.5 : (sideLoad >= 0 ? flat : -flat);
      this.body.root.rotation.x += (targetLeanX - this.body.root.rotation.x) * settle;
      this.body.root.rotation.z += (targetLeanZ - this.body.root.rotation.z) * settle;
      return;
    }
    const targetLeanX = Math.max(
      -0.18,
      Math.min(
        0.18,
        (
          -this._velocity.z * 0.02
          - this._crowdPressure * 0.05
          - forwardLoad * this.pressureLoad * 0.18
        ) * this._crowdPhysicsProfile.leanResponse,
      ),
    );
    const targetLeanZ = Math.max(
      -0.36,
      Math.min(
        0.36,
        (
          this._velocity.x * 0.025
          + sideLoad * this.pressureLoad * 0.16
        ) * this._crowdPhysicsProfile.leanResponse,
      ),
    );
    let settle = Math.min(1, dt * (8 + this._crowdPhysicsProfile.recoveryRate * 2 + horizontalSpeed));
    let staggerX = 0;
    let staggerZ = 0;
    if (this._blowStagger > 0) {
      const before = this._blowStagger;
      this._blowStagger = Math.max(0, this._blowStagger - dt);
      const k = Math.min(1, this._blowStagger / (BLOW_THROW_SECONDS - BLOW_THROW_HOLD));
      [staggerX, staggerZ] = this._blowStaggerLean(k);
      if (before > BLOW_THROW_SECONDS - BLOW_THROW_HOLD) settle = 1;
    }
    this.body.root.rotation.x += (targetLeanX + staggerX - this.body.root.rotation.x) * settle;
    this.body.root.rotation.z += (targetLeanZ + staggerZ - this.body.root.rotation.z) * settle;
  }

  hasCapability(channel: LinkedContributionChannel, now = RuntimeUnit.timeNowSeconds()): boolean {
    if (!this.hasContribution(channel)) return false;
    if (this._isDead) return false;
    if (this.isStaggered) return false;
    if (now < this._toppledUntil) return false;
    if (now < this._downedUntil) return false;
    if (now < this._kneelUntil) return false; // [S] 475 kneeling before the Pharaoh (KNEEL_POSE)
    if (now < this._fireworkUntil) return false; // [S] 475 spun up by the Wizard's spell (fireworkLaunch)
    if (now < this._suspendUntil) return false; // suspended in time by the Chronomancer (suspendInTime)
    if (now < this._frozenUntil) return false; // held by a freeze (freezeHold)
    if (!this._grounded || this.position.y > 0.04) return false;
    if (channel === "attack" && now < this._attackInterruptedUntil) return false;
    if (channel === "attack" && now < this._recoveringUntil) return false;
    return true;
  }

  getPhysicsDisabledChannels(now = RuntimeUnit.timeNowSeconds()): LinkedContributionChannel[] {
    const disabled: LinkedContributionChannel[] = [];
    if (!this.hasCapability("move", now)) disabled.push("move");
    if (!this.hasCapability("attack", now)) disabled.push("attack");
    return disabled;
  }

  private _updateCrowdPhysicsState(pressure: number, impulse: Vector3, pressureScale = 1): void {
    if (this._isDead || this._isAnchoredActor) return;
    if (pressure <= 0) return;
    const now = RuntimeUnit.timeNowSeconds();
    const direction = this._normalizeHorizontal(impulse);
    const facing = this._getFacingVector();
    const contactDirection = direction.lengthSquared() > 0.0001 ? direction : facing;
    const forwardDot = Vector3.Dot(contactDirection, facing);
    const directionalScale = forwardDot >= 0
      ? 1 + forwardDot * Math.max(0, this._crowdPhysicsProfile.forwardToppleBias - 1)
      : Math.max(0.7, 1 + forwardDot * 0.55);
    const appliedPressure = Math.max(0, pressure * pressureScale * directionalScale);

    const weightedDirection = this._balanceDirection.scale(this._balancePressure)
      .add(contactDirection.scale(appliedPressure));
    if (weightedDirection.lengthSquared() > 0.0001) {
      this._balanceDirection.copyFrom(weightedDirection.normalize());
    } else {
      this._balanceDirection.copyFrom(contactDirection);
    }

    this._balancePressure = Math.min(
      this._crowdPhysicsProfile.balanceCapacity,
      this._balancePressure + appliedPressure,
    );
    // Under full a braced man takes only his share of the push: the rest goes to the men of his wall he is linked to
    const linked = balance.mode === "on" && this.wallBraced && !this.steadfast ? this.wallLinks : NO_WALL_LINKS;
    const own = appliedPressure / (1 + linked.length);
    const stance = balance.mode === "off" ? undefined : this._stanceBalance(contactDirection, own);

    const alreadyToppled = now < this._downedUntil;
    const stillAirborneFromTopple = this._toppleDirectionTag !== "none" && (!this._grounded || this.position.y > 0.05);
    if (alreadyToppled || stillAirborneFromTopple) {
      return;
    }

    if (this.steadfast) return;
    // A man held in his shield wall is braced by it: the shove moves the wall, it does not fold him. Under full the wall is linked men
    // instead: each takes his share, and his stance says whether it folds him
    if (this.wallBraced && !(stance && balance.mode === "on" && linked.length > 0)) return;
    for (const other of linked) other._takeWallShare(contactDirection, own, now);
    if (stance && balance.mode === "on") {
      const before = this._toppledUntil;
      this._toppleFromStance(now, stance, own);
      if (linked.length > 0 && this._toppledUntil !== before) balance.log.wallTopples++;
      return;
    }
    if (this._balancePressure >= this._crowdPhysicsProfile.launchThreshold) {
      this._enterTopple(now, Math.max(appliedPressure, this._balancePressure), this._balanceDirection, true);
      return;
    }
    if (this._balancePressure >= this._crowdPhysicsProfile.toppleThreshold) {
      this._enterTopple(now, Math.max(appliedPressure, this._balancePressure), this._balanceDirection, false);
    }
  }

  /** Under full: his stance's lean against his thresholds that way topples or launches him */
  private _toppleFromStance(now: number, stance: { lean: number; dx: number; dz: number; scale: number }, applied: number): void {
    this._balanceDirection.set(stance.dx, 0, stance.dz);
    if (stance.lean >= this._crowdPhysicsProfile.launchThreshold * stance.scale) this._enterTopple(now, Math.max(applied, stance.lean), this._balanceDirection, true);
    else if (stance.lean >= this._crowdPhysicsProfile.toppleThreshold * stance.scale) this._enterTopple(now, Math.max(applied, stance.lean), this._balanceDirection, false);
  }

  /**
   * Phase 4d (?physics=full): his share of a crowd push on a man of his wall he is linked to. It goes into his lean as a push of his own
   * would, and may fold him; it is not passed on again. Nothing reaches a man already out of his wall (fallen, thrown, in the air).
   */
  private _takeWallShare(direction: Vector3, amount: number, now: number): void {
    if (this._isDead || this._isAnchoredActor || this.steadfast || !this.wallBraced || amount <= 0) return;
    if (now < this._downedUntil || this.isBlowThrown) return;
    if (this._toppleDirectionTag !== "none" && (!this._grounded || this.position.y > 0.05)) return;
    const stance = this._stanceBalance(direction, amount);
    if (!stance) return;
    balance.log.wallShares++;
    const before = this._toppledUntil;
    this._toppleFromStance(now, stance, amount);
    if (this._toppledUntil !== before) balance.log.wallTopples++;
  }

  /**
   * Phase 4b (physics/balance.ts): adds a push to the balance offset and returns the lean, its direction and the stance's scale on the
   * thresholds that way; in shadow, counts how its topple decision compares with the accumulator's. Undefined when the man has no stance (no
   * kinematic body): the accumulator decides.
   */
  private _stanceBalance(direction: Vector3, applied: number): { lean: number; dx: number; dz: number; scale: number } | undefined {
    const before = Math.hypot(this._leanX, this._leanZ);
    const opposed = before > 0.01 && (this._leanX * direction.x + this._leanZ * direction.z) < 0;
    this._leanX += direction.x * applied;
    this._leanZ += direction.z * applied;
    let lean = Math.hypot(this._leanX, this._leanZ);
    const cap = this._crowdPhysicsProfile.balanceCapacity;
    if (lean > cap) { this._leanX *= cap / lean; this._leanZ *= cap / lean; lean = cap; }
    const log = balance.log;
    log.pushes++;
    if (opposed) log.opposed++;
    const shape = balance.stanceOf?.(this);
    if (!shape) { log.noStance++; return undefined; }
    const dx = lean > 1e-6 ? this._leanX / lean : direction.x, dz = lean > 1e-6 ? this._leanZ / lean : direction.z;
    const scale = stanceScale(shape, dx, dz);
    const free = !this.wallBraced && !this.steadfast && !this.isToppled && !this.isDowned;
    if (free) {
      const byAccumulator = this._balancePressure >= this._crowdPhysicsProfile.toppleThreshold;
      const byStance = lean >= this._crowdPhysicsProfile.toppleThreshold * scale;
      if (byAccumulator && byStance) {
        log.both++;
        if (dx * this._balanceDirection.x + dz * this._balanceDirection.z < Math.SQRT1_2) log.turned45++;
      } else if (byAccumulator) log.accumulatorOnly++;
      else if (byStance) log.stanceOnly++;
    }
    return { lean, dx, dz, scale };
  }

  /**
   * [S] 400 the Headbutter's ram ends on the ground (viking.headbutter.png, card "they can be seen flipping over enemy units from time to time ... After the
   * initial attack, they get up and attack"): a forward topple from the blow, with the sprawl shortened to the butt's own beat - the crowd profile's whole
   * topple + down + recover would leave him on the floor for some 2.6 s - so the dive lands prone and he is up again inside the butt's .5 s recover.
   */
  headbuttSprawl(now: number): void {
    if (this._isDead || this.isToppled || this.isDowned) return;
    this._enterTopple(now, this._crowdPhysicsProfile.launchThreshold, this._getFacingVector(), true);
    const flat = now + 0.36;
    this._toppledUntil = flat;
    this._downedUntil = flat + 0.22;
    this._recoveringUntil = flat + 0.5;
  }

  private _enterTopple(now: number, pressure: number, direction: Vector3, launched: boolean): void {
    // A vehicle has no balance to lose: a blow shoves it, it never pitches over onto its nose (nor does a horse: keepsLevel).
    if (this.keepsLevel || this.steadfast) return;
    const toppleDirection = direction.lengthSquared() > 0.0001
      ? direction
      : this._getFacingVector();
    const facing = this._getFacingVector();
    const right = this._getRightVector();
    this._toppleDirection.copyFrom(toppleDirection);
    const forwardness = Vector3.Dot(toppleDirection, facing);
    this._toppleForwardness = Number(forwardness.toFixed(3));
    if (forwardness >= 0.2) {
      this._toppleDirectionTag = "forward";
    } else if (forwardness <= -0.2) {
      this._toppleDirectionTag = "backward";
    } else {
      this._toppleDirectionTag = "sideways";
    }
    this._toppledUntil = Math.max(this._toppledUntil, now + this._crowdPhysicsProfile.toppleSeconds);
    const downedSeconds = this.definition.downedSeconds;
    this._downedUntil = Math.max(this._downedUntil, this._toppledUntil + downedSeconds);
    this._recoveringUntil = Math.max(this._recoveringUntil, this._downedUntil + this._crowdPhysicsProfile.recoverySeconds);
    this._grounded = false;
    const carry = toppleDirection.scale(Math.max(0.22, pressure * this._crowdPhysicsProfile.shoveResponse * this._crowdPhysicsProfile.topplePitchStrength));
    this._velocity.x = this._velocity.x * 0.35 + carry.x;
    this._velocity.z = this._velocity.z * 0.35 + carry.z;
    const toppleLift = (launched ? 0.24 : 0.12) + pressure * this._crowdPhysicsProfile.toppleCarry;
    this._velocity.y = Math.min(0.7, Math.max(this._velocity.y * 0.45, toppleLift));
    this._staggerTimer = Math.max(
      this._staggerTimer,
      this._crowdPhysicsProfile.toppleSeconds * (launched ? 0.45 : 0.35),
    );
    if (this._attackInterruptedUntil < now + 0.05) {
      this._attackInterruptedUntil = now + Math.min(0.52, 0.2 + pressure * 0.1);
      this._attackInterruptedCount += 1;
    }
    this.stopMoving();
    const rollInfluence = Vector3.Dot(toppleDirection, right);
    this.body.root.rotation.z = Math.max(
      -0.92,
      Math.min(0.92, rollInfluence * this._crowdPhysicsProfile.toppleRollStrength * 2),
    );
    this.animator.triggerFlinch();
  }

  private _maybeInterruptAttack(pressure: number, now: number, contactRole?: ContactRole): void {
    if (pressure < this.attackInterruptThreshold) return;
    if (this.isDowned) return;
    if (now < this._attackInterruptedUntil - 0.05) return;
    this._attackInterruptedUntil = now + Math.min(0.48, 0.18 + pressure * 0.12);
    this._nextAttackAt = Math.max(this._nextAttackAt, now + Math.min(0.52, 0.22 + pressure * 0.14));
    this._staggerTimer = Math.max(this._staggerTimer, Math.min(0.28, 0.08 + pressure * 0.05));
    this._attackInterruptedCount += 1;
    if (contactRole) this._lastContactRole = contactRole;
    if (this.animator.state === AnimState.Attacking) {
      this.animator.setState(AnimState.Idle);
    }
  }

  private _getFacingVector(): Vector3 {
    return new Vector3(Math.sin(this.body.root.rotation.y), 0, Math.cos(this.body.root.rotation.y));
  }

  private _getRightVector(): Vector3 {
    return new Vector3(Math.cos(this.body.root.rotation.y), 0, -Math.sin(this.body.root.rotation.y));
  }

  private _normalizeHorizontal(vector: Vector3): Vector3 {
    const horizontal = new Vector3(vector.x, 0, vector.z);
    if (horizontal.lengthSquared() <= 0.000001) {
      return Vector3.Zero();
    }
    return horizontal.normalize();
  }

  private _updateHealthBar(): void {
    if (!this.healthBarMesh || !this.healthBarBg) return;
    if (this._isAnchoredActor) {
      this.healthBarMesh.isVisible = false;
      this.healthBarBg.isVisible = false;
      return;
    }
    const ratio = this._currentHealth / Math.max(1, this._maxHealth);
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    this.healthBarMesh.isVisible = clampedRatio > 0;
    this.healthBarBg.isVisible = !this._isDead;
    this.healthBarMesh.scaling.x = Math.max(0.01, clampedRatio);
    this.healthBarMesh.position.x = -(1 - clampedRatio) * this.healthBarWidth * 0.5;
  }

  private _applyVisualPresentation(now: number): void {
    const isAttacking = this.animator.state === AnimState.Attacking;
    // A type with state variants shows the props keyed to his states; without (most types) every keyed prop is hidden, with no sets made a step
    const variants = this.visualConfig.stateVariants;
    let activeKeys: Set<string> | null = null;
    if (variants) {
      const activeStates = new Set<VisualStateTag>();
      activeStates.add(this._isMoving ? "moving" : "idle");
      if (isAttacking) activeStates.add("attacking");
      if (isAttacking || this._spinning) activeStates.add("ability-active");
      activeKeys = new Set<string>();
      for (const state of activeStates) {
        for (const key of variants[state] ?? []) {
          activeKeys.add(key);
        }
      }
    }

    for (const mesh of this.propMeshes) {
      const key = mesh.metadata?.visualKey as string | undefined;
      if (!key) continue;
      mesh.isVisible = activeKeys?.has(key) ?? false;
    }

    this._applyPoseOverlay(isAttacking);
    if (this._maceWhirling(now)) this._applyMaceWhirl(now);
    if (this.definition.id === "secret.lady_red_jade") this._applyJadeSweep(isAttacking);
    if (this.definition.id === "secret.ice_giant") this._applyIceSlam(isAttacking);
    if (this.definition.id === "secret.shogun" && this._leapAir && !this._grounded && !this._isDead) {
      const L = SHOGUN_LUNGE, b = this.body;
      b.leftHip.rotation.set(L.frontHip, 0, 0);
      b.leftKnee.rotation.set(L.frontKnee, 0, 0);
      b.rightHip.rotation.set(L.backHip, 0, 0);
      b.rightKnee.rotation.set(L.backKnee, 0, 0);
      b.hip.rotation.x += L.pelvis;
      b.torso.rotation.x += L.trunk;
    }
    this._applyCheer(now);
    this._applyIceThrow(now);
    this._applyCurseCast(now);
    if (this.definition.id === "secret.solar_architect") this._laySolarWands();
    if (this.definition.id === "secret.vlad" && !isAttacking) this._carryVladLog();
    if (this.definition.id === "secret.ullr" && !isAttacking && !this._isDead) this._hangUllrAxes();
    this._holdTeacherParry(now);
    this._updateRaptorBite(now);
    this._applyFxPreset(this.visualConfig.fxPreset ?? "none", isAttacking, now);
    this._applyFrostCrust(now);
    this._applyBurnFlames(now);
    this._applyFearSkull(now);
    this._applyLoveHearts(now);
    this._applyShrooms(now);
    this._applyGhostWisps(now);
    this._applyKneelPose(now);
    this._applyFireworkSpin(now);
    this._holdSteadfastUpright();
  }

  /**
   * [S] 503 (void_monarch c.1: "the recorded demon_form ... shows only the unit tipping flat inside the melee pile") the demon form floats
   * upright: his twin-sword swing rolled the torso ~.95 rad and pitched the head flat beside it (probe 503, capture seed: torso z .95, head up
   * y ~0 at demon_form +6..12 ticks, root level). Once steadfast, after every pose layer, the torso's and neck's pitch and roll keep only
   * STEADFAST_UPRIGHT of what the layers set (the twist about y stays, so the swing still reads).
   */
  private _holdSteadfastUpright(): void {
    if (!this.steadfast || this._isDead) return;
    const keep = STEADFAST_UPRIGHT;
    for (const n of [this.body.torso, this.body.neck]) {
      if (n.rotationQuaternion) continue;
      n.rotation.x *= keep; n.rotation.z *= keep;
    }
  }

  private _raptorBite: { jaw: TransformNode; skull: TransformNode; neck: Mesh; rest: Vector3; neckRest: Vector3; reach: Vector3; at: number } | null = null;

  startRaptorBite(now: number, target: RuntimeUnit): boolean {
    if (this.definition.id !== "secret.raptor") return false;
    const skull = this.body.hip.getChildTransformNodes(true).find(node => node.name === "raptorSkullPivot");
    const jaw = skull?.getChildTransformNodes(true).find(node => node.name === "raptorJawPivot");
    const neck = this.body.hip.getChildMeshes(true).find(mesh => mesh.name === "raptorNeck");
    if (!skull || !jaw || !(neck instanceof Mesh)) return false;
    const rest = this._raptorBite?.rest ?? skull.position.clone();
    const neckRest = this._raptorBite?.neckRest ?? neck.position.clone();
    const scale = this.body.metrics.overallHeight / 2;
    const chest = target.body.torsoMesh;
    chest.computeWorldMatrix(true);
    const aim = Vector3.TransformCoordinates(chest.getBoundingInfo().boundingBox.centerWorld,
      this.body.hip.computeWorldMatrix(true).clone().invert());
    const reach = aim.subtract(rest).subtractInPlace(new Vector3(0, 0, scale * 0.53));
    reach.x = Math.max(-scale * 0.22, Math.min(scale * 0.22, reach.x));
    reach.y = Math.max(-scale * 1.05, Math.min(scale * 0.28, reach.y));
    reach.z = Math.max(0, Math.min(scale * 0.68, reach.z));
    this._raptorBite = { jaw, skull, neck, rest, neckRest, reach, at: now };
    this._updateRaptorBite(now);
    return true;
  }

  private _updateRaptorBite(now: number): void {
    const bite = this._raptorBite;
    if (!bite) return;
    const elapsed = Math.max(0, now - bite.at);
    const thrust = Math.max(0, 1 - Math.max(0, elapsed - 0.07) / 0.23);
    const shift = bite.reach.scale(thrust);
    bite.skull.position.copyFrom(bite.rest).addInPlace(shift);
    const scale = this.body.metrics.overallHeight / 2;
    const axis = new Vector3(0, Math.cos(0.44), Math.sin(0.44)).scaleInPlace(scale * 0.62);
    axis.addInPlace(shift);
    bite.neck.position.copyFrom(bite.neckRest).addInPlace(shift.scale(0.5));
    bite.neck.scaling.y = axis.length() / (2 * scale);
    bite.neck.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Up(), axis.normalize(), new Quaternion());
    bite.skull.rotation.x = Math.atan2(-shift.y, scale * 1.1);
    bite.jaw.rotation.x = RAPTOR_MOUTH.jawRest - (RAPTOR_MOUTH.jawRest - RAPTOR_MOUTH.jawShut) * thrust;
    if (elapsed >= 0.3) this._raptorBite = null;
  }

  private _teacherParryUntil = -Infinity;
  private _teacherParryHand: Vector3 | null = null;

  /**
   * The parry by unit: the seconds after a parry before he can parry again (kit audit S3, December 2026; cards: the Captain's and Pirate Queen's
   * "Teacher Parry", the Shogun's dodge-and-parry). The Queen parries with either sword, so sooner.
   */
  static readonly PARRY_REST: Record<string, number> = {
    "secret.the_teacher": 0.55, "pirate.captain": 0.7, "pirate.pirate_queen": 0.45, "secret.shogun": 0.55,
  };

  tryTeacherParry(from: Vector3, now: number): Vector3 | null {
    const rest = RuntimeUnit.PARRY_REST[this.definition.id];
    if (rest === undefined || this.isDead || this.isToppled || this.isDowned ||
      now < this._teacherParryUntil + rest) return null;
    const toward = from.subtract(this.position);
    toward.y = 0;
    if (toward.lengthSquared() < 1e-6) return null;
    const yaw = this.body.root.rotation.y;
    if (Vector3.Dot(toward.normalize(), new Vector3(Math.sin(yaw), 0, Math.cos(yaw))) < 0.45) return null;
    this._teacherParryUntil = now + 0.24;
    this._teacherParryHand = this.body.rightHand.rotation.clone();
    this._holdTeacherParry(now);
    const hand = this.body.rightHand;
    for (let n: TransformNode | null = hand; n; n = n.parent as TransformNode | null) n.computeWorldMatrix(true);
    return hand.getAbsolutePosition().add(toward.scale(0.24)).add(new Vector3(0, 0.19, 0));
  }

  /**
   * [S] 542 (ullr b.1, b.2) out of a throw Ullr stands with both arms hanging a little out from his sides, an axe hanging head-down out of each
   * fist (secret.ullr.red.png; propBuilder seatUllrAxe): the duelist idle raised the off fist by the face and laid the main axe up his back,
   * edge-on. ULLR_HANG: shoulders .out rad off the sides (spread is left -z, right +z, as the caster overlay), elbows .bend, fists square.
   */
  private _hangUllrAxes(): void {
    const H = ULLR_HANG, b = this.body;
    b.leftShoulder.rotation.set(H.fore, 0, -H.out);
    b.rightShoulder.rotation.set(H.fore, 0, H.out);
    b.leftElbow.rotation.set(H.bend, 0, 0);
    b.rightElbow.rotation.set(H.bend, 0, 0);
    b.leftHand.rotation.setAll(0);
    b.rightHand.rotation.setAll(0);
  }

  private _iceSlams = 0;
  private _iceSlamOn = false;
  private _applyIceSlam(isAttacking: boolean): void {
    const on = isAttacking && this._grounded && !this._isDead && !this.isToppled && !this.isDowned;
    if (on && !this._iceSlamOn) this._iceSlams++;
    this._iceSlamOn = on;
    if (!on) return;
    const S = ICE_SLAM, b = this.body;
    const p = this.animator.attackShare, f = Math.min(0.85, Math.max(0.2, this.animator.blowShare));
    const smooth = (u: number) => u * u * (3 - 2 * u);
    const up = f * S.raise, t = f + (1 - f) * S.hold;
    // the arm's angle and bend, the trunk's pitch, and how much of the animator's pose they take
    let arm: number, bend: number, pitch: number, w: number;
    if (p < up) { const u = smooth(p / up); arm = S.cock * u; bend = S.bend * u; pitch = S.back * u; w = Math.min(1, p / (up * 0.4)); }
    else if (p < f) { const u = (p - up) / (f - up), d = u * u; arm = S.cock + (S.hit - S.cock) * d; bend = S.bend * (1 - d); pitch = S.back + (S.pitch - S.back) * d; w = 1; }
    else if (p < t) { const u = (p - f) / (t - f); arm = S.hit + (S.end - S.hit) * u; bend = 0; pitch = S.pitch; w = 1; }
    else { arm = S.end; bend = 0; pitch = S.pitch; w = 1 - smooth((p - t) / (1 - t)); }
    const right = this._iceSlams % 2 === 1;
    const shoulder = right ? b.rightShoulder : b.leftShoulder, elbow = right ? b.rightElbow : b.leftElbow;
    shoulder.rotation.x += (arm - shoulder.rotation.x) * w;
    shoulder.rotation.y *= 1 - w;
    shoulder.rotation.z *= 1 - w;
    elbow.rotation.x += (bend - elbow.rotation.x) * w;
    elbow.rotation.y *= 1 - w;
    elbow.rotation.z *= 1 - w;
    b.torso.rotation.x += pitch * w;
  }

  // Lady Red Jade's guandao (the mesh carrying guandaoGuard) and its seat in the fist, looked up once (JADE_SWEEP)
  private _jadeShaft: { node: TransformNode; pos: Vector3; rest: Quaternion; quat: boolean } | null | undefined = undefined;
  private _jadeSweeps = 0;
  private _jadeOn = false;
  private _applyJadeSweep(isAttacking: boolean): void {
    if (this._jadeShaft === undefined) {
      const node = this.body.rightHand.getDescendants(false, (n) => (n as TransformNode).getChildren?.().some((c) => c.name === "guandaoGuard"))[0] as TransformNode | undefined;
      this._jadeShaft = node ? {
        node, pos: node.position.clone(), quat: !!node.rotationQuaternion,
        rest: node.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z),
      } : null;
    }
    const s = this._jadeShaft;
    const on = isAttacking && this._grounded && !this._isDead && !this.isToppled && !this.isDowned && !!s;
    if (on && !this._jadeOn) this._jadeSweeps++;
    if (!on) {
      if (this._jadeOn && s) {
        s.node.position.copyFrom(s.pos);
        if (s.quat) s.node.rotationQuaternion = s.rest.clone();
        else s.node.rotationQuaternion = null;
      }
      this._jadeOn = false;
      return;
    }
    this._jadeOn = true;
    const J = JADE_SWEEP, b = this.body, side = Math.sign(b.rightShoulder.position.x) || 1;
    const p = this.animator.attackShare, f = Math.min(0.85, Math.max(0.15, this.animator.blowShare));
    const full = this._jadeSweeps % J.every === 0;
    const cock = full ? J.circleCock : J.cock, end = full ? 2 * Math.PI - J.circleCock : J.end, settle = full ? -2 * Math.PI : 0;
    const smooth = (u: number) => u * u * (3 - 2 * u);
    let yaw: number;
    const w = f * J.wind, t = f + (1 - f) * J.through;
    if (p < w) yaw = cock * smooth(p / w);
    else if (p < f) { const u = (p - w) / (f - w); yaw = cock * (1 - u * u); }
    else if (p < t) yaw = -end * Math.sin(((p - f) / (t - f)) * Math.PI / 2);
    else yaw = -end + (settle + end) * smooth((p - t) / (1 - t));
    b.hip.rotation.y += side * yaw;
    b.leftShoulder.rotation.set(J.reach, 0, J.inward);
    b.rightShoulder.rotation.set(J.reach, 0, -J.inward);
    b.leftElbow.rotation.setAll(0);
    b.rightElbow.rotation.setAll(0);
    b.leftHand.rotation.setAll(0);
    b.rightHand.rotation.setAll(0);
    // the pole laid level along her turned front, blade first, its seat along its own line out of the fist as the carry holds it
    const holder = s!.node.parent as TransformNode;
    const chain: TransformNode[] = [];
    for (let n: TransformNode | null = holder; n; n = n.parent as TransformNode | null) chain.unshift(n);
    for (const n of chain) n.computeWorldMatrix(true);
    const heading = b.root.rotation.y + side * yaw;
    const dir = new Vector3(Math.sin(heading), -J.dip, Math.cos(heading)).normalize();
    const attitude = Quaternion.FromUnitVectorsToRef(Vector3.UpReadOnly, dir, new Quaternion());
    const turn = Quaternion.Inverse(holder.absoluteRotationQuaternion).multiply(attitude);
    s!.node.rotationQuaternion = turn;
    s!.node.position.copyFrom(new Vector3(0, s!.pos.length(), 0).rotateByQuaternionToRef(turn, new Vector3()));
  }

  private _holdTeacherParry(now: number): void {
    if (!this._teacherParryHand) return;
    if (now >= this._teacherParryUntil || this._isDead || this.isToppled || this.isDowned) {
      this.body.rightHand.rotation.copyFrom(this._teacherParryHand);
      this._teacherParryHand = null;
      return;
    }
    this.body.rightShoulder.rotation.set(-0.9, -0.32, -0.23);
    this.body.rightElbow.rotation.x = -1.42;
    this.body.rightHand.rotation.set(0.3, 0.45, 0.55);
  }

  private _applyPoseOverlay(isAttacking: boolean): void {
    const body = this.body;
    switch (this.visualConfig.posePreset) {
      case "archer":
        body.leftShoulder.rotation.z -= 0.18;
        body.rightShoulder.rotation.z += 0.1;
        if (isAttacking) {
          body.leftShoulder.rotation.x -= 0.35;
          body.rightShoulder.rotation.x += 0.22;
          body.torso.rotation.z -= 0.05;
        }
        break;
      case "caster":
        // A caster with a rod in his hand stands and casts from his own hold: only one with nothing to hold has his arms spread for him
        if (this.animator.castsFromHold) break;
        body.leftShoulder.rotation.z -= 0.22;
        body.rightShoulder.rotation.z += 0.22;
        body.leftElbow.rotation.x -= 0.15;
        body.rightElbow.rotation.x -= 0.15;
        if (isAttacking) {
          body.torso.rotation.x -= 0.08;
          body.neck.rotation.x += 0.1;
        }
        break;
      case "shouter":
        body.torso.rotation.x -= isAttacking ? 0.18 : 0.06;
        body.neck.rotation.x += isAttacking ? 0.26 : 0.08;
        body.leftShoulder.rotation.z -= 0.28;
        body.rightShoulder.rotation.z += 0.28;
        break;
      case "duelist":
        body.torso.rotation.z += 0.04;
        body.leftShoulder.rotation.z -= 0.12;
        body.rightShoulder.rotation.z += 0.04;
        if (isAttacking) {
          body.torso.rotation.x -= 0.1;
          body.neck.rotation.z += 0.08;
        }
        break;
      case "gunner": {
        // [S] 455 a levelled Winchester (WINCHESTER_AIM) keeps the arms the aim solved: this overlay after it pitched the barrel ~17° up (probe 455)
        const free = 1 - this.animator.levelledGun;
        body.torso.rotation.z += 0.02;
        body.leftShoulder.rotation.z -= 0.1 * free;
        body.rightShoulder.rotation.z += 0.18 * free;
        body.leftElbow.rotation.x -= 0.14 * free;
        body.rightElbow.rotation.x -= 0.18 * free;
        if (isAttacking) {
          body.torso.rotation.x -= 0.06 * free;
          body.neck.rotation.x += 0.06;
        }
        break;
      }
      case "brute":
        body.torso.rotation.x += isAttacking ? 0.12 : 0.06;
        body.leftShoulder.rotation.z -= 0.16;
        body.rightShoulder.rotation.z += 0.16;
        body.leftElbow.rotation.x -= 0.08;
        body.rightElbow.rotation.x -= 0.08;
        break;
      case "boxer":
        if (this.animator.jabbing) break; // [S] 463 the jab (BOXER_JAB) solved the arms: turning them after would lift the glove off its line
        body.leftShoulder.rotation.z -= 0.24;
        body.rightShoulder.rotation.z += 0.24;
        body.leftElbow.rotation.x -= 0.32;
        body.rightElbow.rotation.x -= 0.32;
        body.torso.rotation.x -= isAttacking ? 0.14 : 0.05;
        break;
      case "monarch":
        body.torso.rotation.x += isAttacking ? 0.02 : 0.06;
        body.torso.rotation.z += 0.02;
        body.leftShoulder.rotation.z -= 0.08;
        body.rightShoulder.rotation.z += 0.08;
        body.neck.rotation.x -= 0.04;
        break;
      case "spinner":
        body.leftShoulder.rotation.z -= 0.42;
        body.rightShoulder.rotation.z += 0.42;
        body.leftElbow.rotation.x -= 0.24;
        body.rightElbow.rotation.x -= 0.24;
        break;
      case "giant":
        body.leftShoulder.rotation.z -= 0.24;
        body.rightShoulder.rotation.z += 0.24;
        body.torso.rotation.x += isAttacking ? 0.12 : 0.05;
        body.neck.rotation.x -= 0.04;
        break;
      case "mounted":
        body.torso.rotation.x += 0.12;
        body.leftHip.rotation.x += 0.08;
        body.rightHip.rotation.x += 0.08;
        break;
      case "crew": {
        // Gun crew lunge at the carriage: leaning into it on a near-straight back with both hands on it, one leg stepped forward on a bent
        // knee and the other braced back. The loader leads with the other leg and bends less, so the two are not twins.
        // The lead thigh is raised near level with the shin dropped back under it and the arms reach out to the gun, a
        // deep lunge and not a straight-legged plank lean with hanging arms.
        const loader = this._linkedRoleLabel === "loader";
        const lead = loader ? body.leftHip : body.rightHip;
        const leadKnee = loader ? body.leftKnee : body.rightKnee;
        const brace = loader ? body.rightHip : body.leftHip;
        body.torso.rotation.x += loader ? 0.42 : 0.5;
        body.neck.rotation.x -= loader ? 0.15 : 0.2;
        lead.rotation.x -= loader ? 0.6 : 0.7;
        leadKnee.rotation.x += loader ? 0.6 : 0.7;
        brace.rotation.x += 0.4;
        body.leftShoulder.rotation.x -= loader ? 1.15 : 1.3;
        body.rightShoulder.rotation.x -= loader ? 1.4 : 1.3;
        body.leftElbow.rotation.x -= 0.3;
        body.rightElbow.rotation.x -= 0.3;
        break;
      }
      case "vehicle":
        // [S] 532 GATLING_STAND: the Gatling's crank gunner stands upright behind the breech, leaning a little into it with both hands
        // down on its top (secret.gatling_gun.jpg, .red.png); the loader and every other vehicle crewman keep their own pose
        if (this.definition.id === "secret.gatling_gun" && this._linkedRoleLabel === "crank gunner") {
          body.torso.rotation.x += GATLING_STAND.lean;
          body.neck.rotation.x -= GATLING_STAND.lean * 0.8;
          body.leftShoulder.rotation.x -= GATLING_STAND.reach;
          body.rightShoulder.rotation.x -= GATLING_STAND.reach;
          body.leftShoulder.rotation.z -= GATLING_STAND.splay;
          body.rightShoulder.rotation.z += GATLING_STAND.splay;
          body.leftElbow.rotation.x -= GATLING_STAND.elbow;
          body.rightElbow.rotation.x -= GATLING_STAND.elbow;
        }
        break;
      case "support":
        if (this.animator.holdingBearerPole) break; // [S] 464 the bearer's two-hand pole hold (BEARER_HOLD) solved the arms onto the pole
        body.leftShoulder.rotation.z -= 0.18;
        body.rightShoulder.rotation.z += 0.18;
        body.leftElbow.rotation.x -= 0.1;
        body.rightElbow.rotation.x -= 0.1;
        break;
      case "beast":
        body.neck.rotation.x += 0.12;
        body.leftShoulder.rotation.x += 0.12;
        body.rightShoulder.rotation.x += 0.12;
        break;
      default:
        break;
    }
  }

  /** The drunk look (DRUNK): skin dyed green and lit green, the trunk rolling side to side and the head lolling; undone when it wears off. */
  private _applyDrunk(now: number): boolean {
    const drunk = this.isDrunk;
    // A healer's beam gilds him (GILD) the same way, gold and lit, without the totter; drunk wins when both hold
    // a blow dart's poison dyes him green the same way (POISON), without the totter; drunk wins, then poison, then gild
    const poisoned = !drunk && this.isPoisoned;
    // [S] 535 a Banshee's curse dyes him blue the same way (GHOST_CURSE), after poison
    const ghosted = !drunk && !poisoned && this.isGhostCursed;
    const gilded = !drunk && !poisoned && !ghosted && this.isGilded;
    this._gildMeshes(gilded);
    const tint = drunk ? DRUNK.green : poisoned ? POISON.tint : ghosted ? GHOST_CURSE.blue : GILD.gold;
    const dye = drunk ? DRUNK.dye : poisoned ? POISON.dye : ghosted ? GHOST_CURSE.dye : GILD.dye;
    const glow = drunk ? DRUNK.glow : poisoned ? POISON.glow : ghosted ? GHOST_CURSE.glow : GILD.glow;
    const skin = this.body.skinMaterial;
    const dyed = drunk || poisoned || gilded || ghosted;
    if (dyed && (!this._drunkDyed || this._dyedWith !== tint)) {
      if (!this._drunkDyed) this._skinBase = skin.baseColor.clone();
      skin.baseColor = Color3.Lerp(this._skinBase ?? skin.baseColor, tint, dye);
      this._drunkDyed = true;
      this._dyedWith = tint;
    } else if (!dyed && this._drunkDyed) {
      if (this._skinBase) skin.baseColor = this._skinBase;
      this._drunkDyed = false;
      this._dyedWith = null;
    }
    if (!dyed) return false;
    skin.emissiveColor = this._skinGlow.add(tint.scale(glow));
    this.body.bodyMaterial.emissiveColor = tint.scale(glow * 0.6);
    if (gilded || poisoned || ghosted) return true;
    const b = this.body;
    b.torso.rotation.z += Math.sin(now * DRUNK.rate) * DRUNK.roll;
    b.neck.rotation.z -= Math.sin(now * DRUNK.rate + 0.8) * DRUNK.roll * 1.4;
    b.neck.rotation.x += DRUNK.roll * 0.6;
    return true;
  }

  /** The full gild (GILD): every opaque mesh of him onto the shared gold material while `on`, each back to its own when it goes off. */
  private _gildMeshes(on: boolean): void {
    if (on && !this._gildWorn) {
      const gold = getMaterialFactory().get("stone", GILD.coat, { emissiveIntensity: GILD.coatGlow });
      this._gildWorn = new Map();
      for (const mesh of this.body.root.getChildMeshes(false)) {
        const worn = mesh.material;
        if (!(mesh instanceof Mesh) || !worn || worn.alpha < 1) continue;
        this._gildWorn.set(mesh, worn);
        mesh.material = gold;
      }
    } else if (!on && this._gildWorn) {
      for (const [mesh, worn] of this._gildWorn) if (!mesh.isDisposed()) mesh.material = worn;
      this._gildWorn = null;
    }
  }

  /** Frozen by an ice arrow (FROST): the crust is worn until `_frostUntil`. */
  private _frostUntil = 0;
  private _frostCrust: Mesh[] = [];
  private _iceBlockUntil = 0;
  private _iceBlock: Mesh | null = null;
  /**
   * [S] the ice crust a freeze leaves on the man it hits (395; viking.ice_archer card Characteristics "it will freeze enemy units, causing them to move
   * slower", viking.ice_archer.jpg; critic 391: the target only recoiled, `status:freeze` showed no frost). Pale-blue faceted shards stand out of the
   * trunk, the head, both upper arms and both thighs for the status's length: FROST.shards spikes per part, each a four-sided cone .long of that part's
   * smaller half-extent standing out along a fixed spiral so the ring reads all the way round, self-lit ice so it stays pale blue under the ACES curve.
   */
  applyFrost(seconds: number, now: number, enclose = false): void {
    if (enclose) {
      this._iceBlockUntil = Math.max(this._iceBlockUntil, now + Math.max(0.1, seconds));
      this._updateIceBlock(now);
      return;
    }
    this._frostUntil = Math.max(this._frostUntil, now + Math.max(0.1, seconds));
  }
  private _applyFrostCrust(now: number): void {
    this._updateIceBlock(now);
    const on = now < this._frostUntil;
    if (!on) {
      if (this._frostCrust.length > 0) {
        for (const m of this._frostCrust) m.dispose(false, false);
        this._frostCrust = [];
      }
      return;
    }
    if (this._frostCrust.length > 0) return;
    const ice = getMaterialFactory().get("cloth", FROST.color, { emissiveIntensity: FROST.glow });
    const parts: Mesh[] = [this.body.torsoMesh, this.body.headMesh, this.body.leftUpperArm, this.body.rightUpperArm, this.body.leftUpperLeg, this.body.rightUpperLeg];
    for (let pi = 0; pi < parts.length; pi++) {
      const parent = parts[pi];
      if (!parent || parent.isDisposed()) continue;
      const e = parent.getBoundingInfo().boundingBox.extendSize;
      const size = (e.x + e.y + e.z) / 3;
      const n = FROST.shards;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + pi * 0.8;
        const high = 0.85 - (i / Math.max(1, n - 1)) * 1.5;
        const long = Math.max(0.12, size * 2.4 * (0.8 + 0.2 * i));
        const shard = MeshBuilder.CreateCylinder("frostShard", { height: long, diameterTop: 0, diameterBottom: long * FROST.wide, tessellation: 4 }, parent.getScene());
        shard.parent = parent;
        shard.position.set(e.x * Math.cos(a) * 1.02, e.y * high, e.z * Math.sin(a) * 1.02);
        const out = new Vector3(Math.cos(a), high * 0.8, Math.sin(a)).normalize();
        shard.rotationQuaternion = Quaternion.FromUnitVectorsToRef(new Vector3(0, 1, 0), out, new Quaternion());
        shard.material = ice;
        shard.convertToFlatShadedMesh();
        shard.isPickable = false;
        this._frostCrust.push(shard);
      }
    }
  }

  private _updateIceBlock(now: number): void {
    if (now >= this._iceBlockUntil || this._isDead) {
      this._iceBlock?.dispose(false, false);
      this._iceBlock = null;
      return;
    }
    const body = this.body;
    if (!this._iceBlock) {
      const scene = body.torsoMesh.getScene();
      const profile = [[0, -0.5], [0.42, -0.5], [0.55, -0.34], [0.54, 0.32], [0.36, 0.5], [0, 0.5]];
      this._iceBlock = MeshBuilder.CreateLathe("iceMageFreezeBlock", {
        shape: profile.map(([radius, y]) => new Vector3(radius, y, 0)), tessellation: 8,
      }, scene);
      const ice = new Color3(0.34, 0.77, 1);
      this._iceBlock.material = getMaterialFactory().get("cloth", ice, { alpha: 0.53, emissive: ice.scale(0.24), roughness: 0.22 });
      this._iceBlock.isPickable = false;
      this._iceBlock.convertToFlatShadedMesh();
      scene.getGlowLayerByName("glow")?.addExcludedMesh(this._iceBlock);
    }
    // Follow the target's rig through knockback and recovery with one continuous shell.
    const lo = new Vector3(Infinity, Infinity, Infinity);
    const hi = new Vector3(-Infinity, -Infinity, -Infinity);
    for (const part of body.allMeshes) {
      if (part.isDisposed() || !part.isEnabled() || !part.isVisible) continue;
      part.computeWorldMatrix(true);
      const box = part.getBoundingInfo().boundingBox;
      lo.minimizeInPlace(box.minimumWorld);
      hi.maximizeInPlace(box.maximumWorld);
    }
    if (!Number.isFinite(lo.x)) return;
    const size = hi.subtract(lo);
    const width = Math.max(size.x, size.z, size.y * 0.47) * 1.25;
    this._iceBlock.position.copyFrom(lo.add(hi).scale(0.5));
    this._iceBlock.scaling.set(width, size.y * 1.2, width);
  }

  /*
   * [S] 435 burning (audit 434 spooky.skeleton_archer c.2: "missing: burn on hit (target set alight, spreading)"; card Characteristics: Fire Arrows set
   * the target on fire and the fire spreads). A burning man stands in flames of cotton (`onBurning`, every step he burns: render/cotton.ts) until
   * `_burnUntil`. SimulationSystem._stepBurning ticks the damage and spreads it to the men touching him. (He wore flat orange cones, BURN.tongues of
   * them round his trunk and fewer on his head and arms; the random numbers they took are still taken.)
   */
  private _burnUntil = 0;
  private _alight = false;
  /** Where a burning man stands, how tall he stands or lies, and how wide */
  static onBurning: ((at: Vector3, tall: number, wide: number) => void) | null = null;
  applyBurn(seconds: number, now = RuntimeUnit.timeNowSeconds()): void {
    this.noteStriker();
    this._burnUntil = Math.max(this._burnUntil, now + Math.max(0.1, seconds));
    this._applyBurnFlames(now);
  }
  isBurning(now: number): boolean { return !this._isDead && now < this._burnUntil; }
  get burnUntil(): number { return this._burnUntil; }
  private _applyBurnFlames(now: number): void {
    const was = this._alight;
    this._alight = this.isBurning(now);
    if (!this._alight) return;
    if (!was) {
      const parts: Mesh[] = [this.body.torsoMesh, this.body.headMesh, this.body.leftUpperArm, this.body.rightUpperArm];
      parts.forEach((part, i) => { if (part && !part.isDisposed()) spend(31 * ((i === 0 ? BURN.tongues : Math.max(2, BURN.tongues - 2)) + 1)); });
    }
    if (!RuntimeUnit.onBurning) return;
    const root = this.body.root, tall = this.body.metrics.overallHeight * root.scaling.y, flat = now < this._toppledUntil || now < this._downedUntil;
    RuntimeUnit.onBurning(root.position, flat ? tall * 0.35 : tall, flat ? tall * 0.35 : Math.max(tall * 0.17, this.collisionBodyRadius * 0.75));
  }

  /*
   * [S] 435 Stiffy Fear (audit 434 spooky.skeleton_warrior c.1: "missing: Stiffy Fear (purple skull over a struck enemy, enemy flees)"; card Abilities
   * "a bright purple skull to appear over enemy units' heads which makes them run away from the battle in fear"). While `_fearUntil` a frightened man
   * wears a self-lit purple skull FEAR_SKULL.over head-heights above his head: a cranium ball .skull of a head wide, a jaw box under it, two dark eye
   * sockets and a nose notch on its front, bobbing; SimulationSystem._processUnitDecision runs him away from `_fearFrom` and he does not fight.
   */
  private _fearUntil = 0;
  private _fearFrom = Vector3.Zero();
  private _fearSkull: TransformNode | null = null;
  applyFear(seconds: number, from: Vector3, now: number): void {
    this._fearUntil = Math.max(this._fearUntil, now + Math.max(0.1, seconds));
    this._fearFrom = from.clone();
  }
  isAfraid(now: number): boolean { return !this._isDead && now < this._fearUntil; }

  /*
   * [S] 475 Pharaoh Kneel (audit 468 pharaoh c.2: "the knight reels backwards, standing, arms raised - TABS: enemies stop in front of him and kneel"; card
   * Characteristics "forces enemy units to stop before it and kneel"). While `_kneelUntil` a man is stopped where he stands (his knock-back cleared), faces
   * the one who made him kneel and kneels on both knees: KNEEL_POSE thighs .hip rad off upright, shins folded .knee rad back to lie on the ground, the
   * pelvis dropped .drop of a thigh, the trunk bowed .bow rad, the arms hung .arms rad forward; no moving, no fighting (hasCapability).
   */
  private _kneelUntil = 0;
  private _kneelYaw = 0;
  private _kneelHipY: number | null = null;
  applyKneel(seconds: number, before: Vector3, now: number): void {
    if (this._isDead || this._isAnchoredActor) return;
    this._kneelUntil = Math.max(this._kneelUntil, now + Math.max(0.1, seconds));
    this._kneelYaw = Math.atan2(before.x - this.position.x, before.z - this.position.z);
    this._velocity.x = 0;
    this._velocity.z = 0;
    this.stopMoving();
  }
  isKneeling(now: number): boolean { return !this._isDead && now < this._kneelUntil; }

  /*
   * [S] 475 the Wizard's firework (spec at projectileSystem WIZARD_FIREWORK): shot straight up `up` m/s off where he stands, his sideways drift cleared,
   * and spun round his upright `spin` rad/s, tipped `tip` rad, until `seconds` on (RuntimeUnit._applyFireworkSpin, after the animator).
   */
  private _fireworkUntil = 0;
  private _fireworkFrom = 0;
  private _fireworkYaw = 0;
  private _fireworkSpin = 0;
  private _fireworkTip = 0;
  private _fireworkBaseY = 0;
  private _fireworkLift = 0;
  fireworkLaunch(up: number, spin: number, tip: number, seconds: number): void {
    if (this._isAnchoredActor || isVehicleUnit(this.definition.id)) return;
    const now = RuntimeUnit.timeNowSeconds();
    this._velocity.set(0, Math.max(this._velocity.y, up), 0);
    this._grounded = false;
    if (this._isDead) this._physicsActive = true;
    this._fireworkFrom = now;
    this._fireworkBaseY = this.position.y;
    this._fireworkLift = up;
    this._fireworkUntil = now + seconds;
    this._fireworkYaw = this.body.root.rotation.y;
    this._fireworkSpin = spin;
    this._fireworkTip = tip;
    this.stopMoving();
  }
  isFireworkSpinning(now: number): boolean { return now < this._fireworkUntil; }
  private _applyFireworkSpin(now: number): void {
    if (now >= this._fireworkUntil) return;
    const age = now - this._fireworkFrom;
    // [S] 479: spell lift owns the height until the burst; gravity/ground recovery
    // must not put the spinning victim back on his feet before it detonates.
    this.body.root.position.y = this._fireworkBaseY + Math.min(1.8, age * this._fireworkLift);
    this._velocity.set(0, 0, 0);
    this._grounded = false;
    this.body.root.rotation.y = this._fireworkYaw + age * this._fireworkSpin;
    this.body.torso.rotation.z = this._fireworkTip;
    for (const sh of [this.body.leftShoulder, this.body.rightShoulder]) sh.rotation.z = (sh === this.body.leftShoulder ? -1 : 1) * 1.2;
  }
  private _applyKneelPose(now: number): void {
    const body = this.body;
    if (!this.isKneeling(now)) {
      if (this._kneelHipY !== null) { body.hip.position.y = this._kneelHipY; this._kneelHipY = null; }
      return;
    }
    const K = KNEEL_POSE;
    if (this._kneelHipY === null) this._kneelHipY = body.hip.position.y;
    body.root.rotation.y = this._kneelYaw;
    for (const [hip, knee] of [[body.leftHip, body.leftKnee], [body.rightHip, body.rightKnee]] as const) {
      hip.rotation.set(-K.hip, 0, 0);
      knee.rotation.set(K.knee, 0, 0);
    }
    body.hip.position.y = this._kneelHipY - Math.abs(body.leftKnee.position.y) * K.drop;
    body.torso.rotation.x = K.bow;
    body.torso.rotation.z = 0;
    for (const sh of [body.leftShoulder, body.rightShoulder]) sh.rotation.x = -K.arms;
  }
  /*
   * [S] 519 the Cheerleader's cheer (card Weapons: pom-poms shaken at the friend; secret.cheerleader.png: both poms thrown up over the head in a V and shaken):
   * while `_cheerUntil` (refreshed by each buff, SimulationSystem._handleSupportAction) the arms are set outright, after the animator and the pose preset,
   * to a raised V (CHEER.up rad out from the sides) tipped CHEER.fore rad toward the friend she faces, the two arms pumping in turn at CHEER.hz: one up at
   * .up while the other drops by .pump, so any two frames differ. Full weight from the buff's own tick (the release shot is that tick, LESSONS 393, 437).
   */
  private _cheerUntil = 0;
  startCheer(now: number): void {
    if (this._isDead) return;
    this._cheerUntil = now + CHEER.hold;
    this._applyCheer(now);
  }
  /** [S] 524 ICE_THROW: the next hand throws now; the pose is applied at once so the icicle leaves that palm on this tick. Returns the palm. */
  private _iceThrowAt = -1;
  private _iceThrowLeft = true;
  startIceThrow(): TransformNode | null {
    const b = this.body;
    if (!b.leftHand || !b.rightHand) return null;
    this._iceThrowLeft = !this._iceThrowLeft;
    this._iceThrowAt = RuntimeUnit.timeNowSeconds();
    this._applyIceThrow(this._iceThrowAt);
    return this._iceThrowLeft ? b.leftHand : b.rightHand;
  }
  private _applyIceThrow(now: number): void {
    if (this._iceThrowAt < 0 || this._isDead || this.isToppled || this.isDowned) return;
    const C = ICE_THROW, t = now - this._iceThrowAt;
    if (t > C.hold + C.ease) { this._iceThrowAt = -1; return; }
    const k = t <= C.hold ? 1 : 1 - (t - C.hold) / C.ease;
    const b = this.body;
    const [throwS, throwE, restS, side] = this._iceThrowLeft
      ? [b.leftShoulder, b.leftElbow, b.rightShoulder, 1] as const
      : [b.rightShoulder, b.rightElbow, b.leftShoulder, -1] as const;
    throwS.rotation.x += (-C.fore - throwS.rotation.x) * k;
    throwS.rotation.y += (0 - throwS.rotation.y) * k;
    throwS.rotation.z += (side * C.inward - throwS.rotation.z) * k;
    throwE.rotation.x += (0 - throwE.rotation.x) * k;
    restS.rotation.x += C.back * k;
  }
  /**
   * [S] 535 (solar_architect b.2; secret.solar_architect.red.png: in each fist a wand rising up and out from the body, its ring high beside the
   * shoulder, a gold knob under the fist) the sword mount laid both wands back along the forearms, where they read as bracers (probe: rod axis
   * -z in the torso frame). Each tick, after the pose, each wand is turned in its fist so its rod (+y) runs SOLAR_WAND_LAY in the torso frame
   * (.out to his side, .up, .fore ahead), its middle .seat of its length out of the fist, so the butt knob shows under it.
   */
  private _laySolarWands(): void {
    const L = SOLAR_WAND_LAY, b = this.body;
    if (this._isDead) return;
    b.torso.computeWorldMatrix(true);
    const torso = b.torso.getWorldMatrix();
    for (const [hand, side] of [[b.leftHand, -1], [b.rightHand, 1]] as const) {
      if (!hand) continue;
      const wand = hand.getChildMeshes(true).find((m) => m.name === "solarWand");
      if (!wand) continue;
      const world = Vector3.TransformNormal(new Vector3(side * L.out, L.up, L.fore), torso).normalize();
      hand.computeWorldMatrix(true);
      const inv = hand.getWorldMatrix().clone().invert();
      const d = Vector3.TransformNormal(world, inv).normalize();
      const half = wand.getBoundingInfo().boundingBox.extendSize.y;
      wand.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Up(), d, wand.rotationQuaternion ?? new Quaternion());
      wand.position.copyFrom(d.scale(half * L.seat));
    }
  }

  /**
   * [S] 540 (vlad a.2) Vlad carries his log low (secret.vlad.red.png: both fists together at the belt, the log running from them across his body
   * toward his off side, point down and forward to the ground ahead, his chest and its two gold rosettes clear above it). Out of a blow, both
   * upper arms hang VLAD_CARRY.shoulder / .offShoulder forward with the forearms bent .elbow / .offElbow up to the belt, the off arm turned .offIn
   * across to the log; the log (root "shaft" with its "vladLogUpper", in the main fist) is re-laid each step along the torso-frame direction
   * (.across, .up, .fore), its grip kept in the fist. Full weight from spawn; a blow's own animation owns the arms.
   */
  private _carryVladLog(): void {
    if (this._isDead || this.isToppled || this.isDowned) return;
    const V = VLAD_CARRY, b = this.body;
    b.rightShoulder.rotation.x = V.shoulder; b.rightShoulder.rotation.z = 0;
    b.rightElbow.rotation.x = V.elbow;
    b.leftShoulder.rotation.x = V.offShoulder; b.leftShoulder.rotation.z = -V.offIn * 0.4; b.leftShoulder.rotation.y = -V.offIn;
    b.leftElbow.rotation.x = V.offElbow;
    const hand = b.rightHand;
    if (!hand) return;
    const log = hand.getChildMeshes(false).find((m) => m.name === "shaft" && m.getChildMeshes(true).some((c) => c.name === "vladLogUpper"));
    const holder = log?.parent as TransformNode | null;
    if (!log || !holder) return;
    b.torso.computeWorldMatrix(true);
    const world = Vector3.TransformNormal(new Vector3(V.across, V.up, V.fore), b.torso.getWorldMatrix()).normalize();
    holder.computeWorldMatrix(true);
    const d = Vector3.TransformNormal(world, holder.getWorldMatrix().clone().invert()).normalize();
    // the shaft mesh is the log's lower half (VLAD_LOG: its middle sits half a half-length minus .grip of the log above the fist)
    const e = log.getBoundingInfo().boundingBox.extendSize.y, grip = e - 4 * e * 0.22;
    log.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Up(), d, log.rotationQuaternion ?? new Quaternion());
    log.position.copyFrom(d.scale(grip));
  }

  /**
   * [S] 535 the Banshee casts her curse from both open hands (card Weapons Banshee Hands, main and off): both arms thrust straight out at the man,
   * shoulders pitched CURSE_CAST.fore forward and .inward toward the midline, elbows straight, held .hold s, eased back over .ease s. Applied at once,
   * so the casting frame already has the hands out. Returns both palms (where her streams leave).
   */
  private _curseCastAt = -1;
  startCurseCast(): TransformNode[] {
    const b = this.body;
    if (!b.leftHand || !b.rightHand) return [];
    this._curseCastAt = RuntimeUnit.timeNowSeconds();
    this._applyCurseCast(this._curseCastAt);
    return [b.leftHand, b.rightHand];
  }
  private _applyCurseCast(now: number): void {
    if (this._curseCastAt < 0 || this._isDead || this.isToppled || this.isDowned) return;
    const C = CURSE_CAST, t = now - this._curseCastAt;
    if (t > C.hold + C.ease) { this._curseCastAt = -1; return; }
    const k = t <= C.hold ? 1 : 1 - (t - C.hold) / C.ease;
    const b = this.body;
    for (const [s, e, side] of [[b.leftShoulder, b.leftElbow, 1], [b.rightShoulder, b.rightElbow, -1]] as const) {
      s.rotation.x += (-C.fore - s.rotation.x) * k;
      s.rotation.y += (0 - s.rotation.y) * k;
      s.rotation.z += (side * C.inward - s.rotation.z) * k;
      e.rotation.x += (0 - e.rotation.x) * k;
    }
  }
  private _applyCheer(now: number): void {
    if (now >= this._cheerUntil || this._isDead || this.isToppled || this.isDowned) return;
    const C = CHEER, b = this.body;
    const s = Math.sin(now * C.hz * Math.PI * 2);
    const lift = (k: number): number => C.up - C.pump * Math.max(0, k);
    b.leftShoulder.rotation.set(-C.fore, 0, -lift(s));
    b.rightShoulder.rotation.set(-C.fore, 0, lift(-s));
    b.leftElbow.rotation.set(-C.elbow, 0, 0);
    b.rightElbow.rotation.set(-C.elbow, 0, 0);
  }
  /*
   * [S] 519 Lovestruck (card secret.cupid Characteristics: "units who are shot with this arrow will lose interest in attacking their enemies for 10 seconds
   * and instead draw their attention toward their allies ... they will kiss them relentlessly, draining their hitpoints"). While `_loveUntil` a struck man
   * wears LOVE_HEARTS over his head (a big unlit pink heart and two small ones circling it, bobbing); SimulationSystem._processUnitDecision walks him to his
   * nearest friend and drains that friend while he is close.
   */
  private _loveUntil = 0;
  private _loveHearts: TransformNode | null = null;
  applyLove(seconds: number): void {
    if (this._isDead || this._isAnchoredActor) return;
    this.noteStriker();
    const now = RuntimeUnit.timeNowSeconds();
    this._loveUntil = Math.max(this._loveUntil, now + Math.max(0.1, seconds));
  }
  isLovestruck(now: number): boolean { return !this._isDead && now < this._loveUntil; }
  private _applyLoveHearts(now: number): void {
    if (!this.isLovestruck(now)) {
      if (this._loveHearts) { this._loveHearts.dispose(false, false); this._loveHearts = null; }
      return;
    }
    const head = this.body.headMesh;
    if (!head || head.isDisposed()) return;
    const L = LOVE_HEARTS;
    if (!this._loveHearts) {
      const scene = head.getScene();
      const e = head.getBoundingInfo().boundingBox.extendSize;
      const w = Math.max(0.12, Math.max(e.x, e.z) * 2);
      const pink = getMaterialFactory().get("unlit", L.pink, { emissive: L.pink });
      const root = new TransformNode("loveHearts", scene);
      const heart = (size: number, name: string): TransformNode => {
        const node = new TransformNode(name, scene);
        node.parent = root;
        for (const side of [-1, 1]) {
          const lobe = MeshBuilder.CreateIcoSphere("loveHeartLobe", { radius: size * 0.3, subdivisions: 1 }, scene);
          lobe.parent = node; lobe.material = pink; lobe.isPickable = false; lobe.position.set(side * size * 0.22, size * 0.12, 0); lobe.scaling.z = 0.6;
        }
        const point = MeshBuilder.CreateBox("loveHeartPoint", { width: size * 0.5, height: size * 0.5, depth: size * 0.3 }, scene);
        point.parent = node; point.material = pink; point.isPickable = false; point.position.set(0, -size * 0.1, 0); point.rotation.z = Math.PI / 4;
        return node;
      };
      heart(w * L.big, "loveHeartBig");
      for (let i = 0; i < L.small; i++) heart(w * L.smallSize, "loveHeartSmall");
      root.metadata = { w, headTop: e.y };
      this._loveHearts = root;
    }
    const w = this._loveHearts.metadata.w as number;
    head.computeWorldMatrix(true);
    const top = head.getAbsolutePosition();
    this._loveHearts.position.set(top.x, top.y + (this._loveHearts.metadata.headTop as number) * head.absoluteScaling.y + w * L.over + Math.sin(now * 5) * w * 0.1, top.z);
    const f = this._getFacingVector();
    this._loveHearts.rotation.y = Math.atan2(f.x, f.z);
    let i = 0;
    for (const child of this._loveHearts.getChildren() as TransformNode[]) {
      if (child.name !== "loveHeartSmall") continue;
      const a = now * L.orbit + (i++ / L.small) * Math.PI * 2;
      child.position.set(Math.cos(a) * w * L.ring, Math.sin(a * 1.7) * w * 0.15 - w * 0.1, Math.sin(a) * w * L.ring * 0.4);
    }
  }
  /*
   * [S] 536 (witch c.3; card secret.witch Characteristics: "They throw spells that make those who were hit grow mushrooms, and making the units hit start
   * attacking their allies whilst ignoring the real enemies, all while they are poisoned to death"; secret.witch.red.png: small magenta toadstools on
   * her bones and hat). A man her mushroom spell strikes is poisoned (POISON) and for SHROOMS.seconds grows toadstools: .head on his head (on its top
   * and sides), one on each shoulder; each a pale stem .stemH of the head's width tall under an unlit magenta cap .cap across, tilted outward .tilt
   * rad. Built on the strike itself (the struck shot is that tick). SimulationSystem._processUnitDecision turns him on his nearest friend meanwhile.
   */
  private _shroomUntil = 0;
  private _shrooms: TransformNode[] = [];
  applyMushrooms(seconds = SHROOMS.seconds): void {
    if (this._isDead || this._isAnchoredActor) return;
    this.noteStriker();
    const now = RuntimeUnit.timeNowSeconds();
    this._shroomUntil = Math.max(this._shroomUntil, now + seconds);
    this.poison();
    this._applyShrooms(now);
  }
  isShroomed(now: number): boolean { return !this._isDead && now < this._shroomUntil; }
  private _applyShrooms(now: number): void {
    if (!this.isShroomed(now)) {
      for (const n of this._shrooms) n.dispose(false, false);
      this._shrooms = [];
      return;
    }
    if (this._shrooms.length) return;
    const head = this.body.headMesh;
    if (!head || head.isDisposed()) return;
    const S = SHROOMS, scene = head.getScene(), mf = getMaterialFactory(), glow = scene.getGlowLayerByName("glow");
    const capM = mf.get("unlit", S.capC, { emissive: S.capC });
    const stemM = mf.get("unlit", S.stemC, { emissive: S.stemC });
    // 536.3c the head's box with all it wears (helmet, hood, hat) read into its own frame, the toadstools .size of his height (look: a helmet
    // swallowed head-sized ones)
    const toHead = head.computeWorldMatrix(true).clone().invert();
    const lo = new Vector3(Infinity, Infinity, Infinity), hi = new Vector3(-Infinity, -Infinity, -Infinity);
    for (const m of [head, ...head.getChildMeshes(false)]) {
      if (!m.isEnabled() || !m.isVisible) continue;
      m.computeWorldMatrix(true);
      for (const v of m.getBoundingInfo().boundingBox.vectorsWorld) { const p = Vector3.TransformCoordinates(v, toHead); lo.minimizeInPlace(p); hi.maximizeInPlace(p); }
    }
    const c = lo.add(hi).scale(0.5), e = hi.subtract(lo).scale(0.5);
    const w = (this.body.metrics.overallHeight * S.size) / Math.max(1e-3, head.absoluteScaling.y);
    const grow =(parent: TransformNode, at: Vector3, tiltX: number, tiltZ: number, size: number): void => {
      const node = new TransformNode("witchShroom", scene);
      node.parent = parent; node.position.copyFrom(at); node.rotation.set(tiltX, 0, tiltZ);
      const stem = MeshBuilder.CreateCylinder("witchShroomStem", { height: size * S.stemH, diameterTop: size * S.stem * 0.8, diameterBottom: size * S.stem, tessellation: 6 }, scene);
      stem.parent = node; stem.position.y = size * S.stemH / 2; stem.material = stemM;
      const cap = MeshBuilder.CreateSphere("witchShroomCap", { diameter: size * S.cap, segments: 4, slice: 0.5 }, scene);
      cap.parent = node; cap.position.y = size * S.stemH * 0.92; cap.scaling.y = S.capH; cap.material = capM;
      for (const m of [stem, cap]) { m.isPickable = false; m.convertToFlatShadedMesh(); glow?.addExcludedMesh(m); }
      this._shrooms.push(node);
    };
    // on his head: one on the crown, the others on its sides, leaning out
    const top = c.y + e.y * S.clear, side = e.x * S.clear;
    grow(head, new Vector3(c.x - e.x * 0.2, top, c.z), 0, 0.25, w);
    grow(head, new Vector3(c.x + side, c.y + e.y * 0.35, c.z - e.z * 0.2), 0, -S.tilt, w * 0.8);
    grow(head, new Vector3(c.x - side, c.y + e.y * 0.1, c.z + e.z * 0.2), 0.2, S.tilt, w * 0.7);
    // one on each shoulder, standing over the pauldron or the cloth there (in the torso's frame, a share of his height over the joint)
    const torso = this.body.torso, toTorso = torso.computeWorldMatrix(true).clone().invert(), tw = (this.body.metrics.overallHeight * S.size) / Math.max(1e-3, torso.absoluteScaling.y);
    for (const [joint, sd] of [[this.body.leftShoulder, -1], [this.body.rightShoulder, 1]] as const) {
      if (!joint) continue;
      const at = Vector3.TransformCoordinates(joint.getAbsolutePosition(), toTorso);
      grow(torso, at.add(new Vector3(sd * tw * 0.15, tw * S.shoulder, 0)), 0, -sd * S.tilt * 0.6, tw * 0.8);
    }
  }
  get fearFrom(): Vector3 { return this._fearFrom; }
  private _applyFearSkull(now: number): void {
    const on = this.isAfraid(now);
    if (!on) {
      if (this._fearSkull) { this._fearSkull.dispose(false, false); this._fearSkull = null; }
      return;
    }
    const head = this.body.headMesh;
    if (!head || head.isDisposed()) return;
    if (!this._fearSkull) {
      const F = FEAR_SKULL;
      const scene = head.getScene();
      const e = head.getBoundingInfo().boundingBox.extendSize;
      const w = Math.max(0.12, Math.max(e.x, e.z) * 2) * F.skull;
      const factory = getMaterialFactory();
      const bone = factory.get("cloth", F.purple, { emissive: F.purple.scale(F.glow) });
      const dark = factory.get("cloth", F.dark, { emissive: F.dark.scale(0.2) });
      const root = new TransformNode("fearSkull", scene);
      const cranium = MeshBuilder.CreateSphere("fearSkullCranium", { diameter: w, segments: 8 }, scene);
      cranium.scaling.set(1, 0.92, 1);
      const jaw = MeshBuilder.CreateBox("fearSkullJaw", { width: w * 0.62, height: w * 0.32, depth: w * 0.6 }, scene);
      jaw.position.set(0, -w * 0.45, w * 0.1);
      const eyes: Mesh[] = [];
      for (const side of [-1, 1]) {
        const eye = MeshBuilder.CreateSphere("fearSkullEye", { diameter: w * 0.26, segments: 6 }, scene);
        eye.position.set(side * w * 0.2, -w * 0.05, w * 0.41);
        eye.scaling.set(1, 1.1, 0.5);
        eyes.push(eye);
      }
      const nose = MeshBuilder.CreateBox("fearSkullNose", { width: w * 0.1, height: w * 0.14, depth: w * 0.1 }, scene);
      nose.position.set(0, -w * 0.24, w * 0.44);
      for (const m of [cranium, jaw]) { m.material = bone; m.parent = root; m.isPickable = false; }
      for (const m of [...eyes, nose]) { m.material = dark; m.parent = root; m.isPickable = false; }
      root.metadata = { w, headTop: e.y };
      this._fearSkull = root;
    }
    const w = this._fearSkull.metadata.w as number;
    head.computeWorldMatrix(true);
    const top = head.getAbsolutePosition();
    this._fearSkull.position.set(top.x, top.y + (this._fearSkull.metadata.headTop as number) * head.absoluteScaling.y + w * FEAR_SKULL.over + Math.sin(now * 6) * w * 0.08, top.z);
    // face the way he faces, so the sockets read from the front three-quarter
    const f = this._getFacingVector();
    this._fearSkull.rotation.y = Math.atan2(f.x, f.z);
  }

  private _applyFxPreset(fxPreset: FxPreset, isAttacking: boolean, now: number): void {
    if (this._applyDrunk(now)) return;
    const pulse = 0.08 + (isAttacking ? 0.14 : 0.04) * (0.5 + 0.5 * Math.sin(now * 8));
    let color: Color3 | null = null;
    switch (fxPreset) {
      case "frost":
        color = new Color3(0.6, 0.9, 1.0);
        break;
      case "ember":
        color = new Color3(1.0, 0.45, 0.12);
        break;
      case "spectral":
        color = new Color3(0.75, 0.7, 1.0);
        break;
      case "solar":
        color = new Color3(1.0, 0.88, 0.35);
        break;
      case "royal":
        color = new Color3(0.95, 0.78, 0.3);
        break;
      case "wind":
        color = new Color3(0.75, 0.95, 1.0);
        break;
      default:
        break;
    }

    if (!color) {
      this.body.bodyMaterial.emissiveColor.set(0, 0, 0);
      this.body.skinMaterial.emissiveColor.copyFrom(this._skinGlow);
      return;
    }

    this.body.bodyMaterial.emissiveColor = color.scale(pulse);
    this.body.skinMaterial.emissiveColor = this._skinGlow.add(color.scale(pulse * 0.25));
  }

  /** Reset unit to its original spawn state (position, health, alive). */
  /** Meshes of his the battle hid when his riders stepped off (simulationSystem RIDER_SPLIT); shown again when he is reset */
  readonly hiddenForSplit: { isVisible: boolean }[] = [];

  resetToSpawn(): void {
    this.mirrored = null;
    for (const m of this.hiddenForSplit) m.isVisible = true;
    this.hiddenForSplit.length = 0;
    if (this._bolt) {
      this._isTargetable = this._bolt.targetable;
      this._countsTowardVictory = this._bolt.counts;
      this._bolt = null;
    }
    this._left = false;
    // Every status a battle left on him ends with it, and what it drew goes now: no step runs before the next battle to tidy it (the user,
    // 2026-12-18: men the Balloon Archer struck still floated under their balloons after a reset)
    this._floatUntil = 0;
    this._balloonRig?.dispose(false, false);
    this._balloonRig = null;
    this._balloons = [];
    this._burnUntil = 0;
    this._cheerUntil = 0;
    this._fearUntil = 0;
    this._fireworkUntil = 0;
    this._frostUntil = 0;
    this._frozenUntil = -Infinity;
    this._hungUntil = 0;
    this._iceBlockUntil = 0;
    this._kneelUntil = 0;
    this._flinchHeldUntil = 0;
    this._chargeUntil = 0;
    this._chargeMultiplier = 1;
    this._iceBlock?.dispose(false, false);
    this._iceBlock = null;
    for (const m of this._frostCrust) m.dispose(false, false);
    this._frostCrust = [];
    this._clearWraps();
    if (this._fearSkull) { this._fearSkull.dispose(false, false); this._fearSkull = null; }
    if (this._loveHearts) { this._loveHearts.dispose(false, false); this._loveHearts = null; }
    this._isDead = false;
    this._drunkUntil = 0;
    this._loveUntil = 0;
    this._shroomUntil = 0;
    this._ghostUntil = 0;
    this.onDeath = null;
    this._poisonUntil = 0;
    this._gildUntil = 0;
    this._auraUntil = 0;
    this._auraKind = null;
    this._auraRing?.dispose(false, false);
    this._auraRing = null;
    for (const n of this._shrooms) n.dispose(false, false);
    this._shrooms = [];
    this._gildMeshes(false);
    this._throwT = -1;
    if (this._drunkDyed && this._skinBase) this.body.skinMaterial.baseColor = this._skinBase;
    this._drunkDyed = false;
    this._dyedWith = null;
    this._maxHealth = this.definition.maxHealth;
    this._currentHealth = this._maxHealth;
    this._moveTarget = null;
    this._isMoving = false;
    this._velocity.setAll(0);
    this._movementVelocity.setAll(0);
    this._staggerTimer = 0;
    this._crowdPressure = 0;
    this._balancePressure = 0; this._leanX = 0; this._leanZ = 0;
    this._balanceDirection.copyFromFloats(0, 0, 1);
    this._toppleDirection.copyFromFloats(0, 0, 1);
    this._toppleDirectionTag = "none";
    this._toppleForwardness = 0;
    this._toppledUntil = 0;
    this._downedUntil = 0;
    this._recoveringUntil = 0;
    this._pendingBlastSprawlSeconds = 0;
    this._suspendUntil = -Infinity;
    this._endSuspension();
    this._grounded = true;
    this._collisionPushTotal = 0;
    this._collisionPushPeak = 0;
    this._collisionContactCount = 0;
    this._pressureTransferred = 0;
    this._attackInterruptedCount = 0;
    this._attackInterruptedUntil = 0;
    this._lastContactRole = null;
    this._spinning = false;
    this._slowMultiplier = 1;
    this.rateBoost = 1;
    this.paceBoost = 1;
    this.invulnerableUntil = -Infinity;
    this.lastMissileAt = -Infinity;
    this.cheers.clear();
    // a parry's clock starts again with the battle's (a replay's clock starts from 0, so an old parry time would bar his parries)
    if (this._teacherParryHand) this.body.rightHand.rotation.copyFrom(this._teacherParryHand);
    this._teacherParryUntil = -Infinity;
    this._teacherParryHand = null;
    this._slowUntil = 0;
    this._physicsActive = false;
    this._bounceCount = 0;
    this._corpseYaw = null;
    for (const node of this._shedGear) node.setEnabled(true);
    this._shedGear.length = 0;
    this._deathSpinX = 0;
    this._deathSpinY = 0;
    this._blastTumbling = false;
    this._nextAttackAt = 0;
    this._maceWhirlUntil = 0;
    this.body.hip.rotation.y -= this._maceWhirlYaw;
    this._maceWhirlYaw = 0;
    this._spawnRole = "placed";
    this._countsTowardVictory = true;
    this._linkedParent = null;
    this._linkedRelation = null;
    this._linkedChildren.clear();
    this._anchoredOffset = null;
    this._syncLinkedFacing = true;
    this._linkedRoleLabel = null;
    this._linkedParentRoleLabel = null;
    this._isAnchoredActor = false;
    this._isTargetable = true;
    this._isCombatEmitter = true;
    this._damageRouting = "self";
    this._victoryRouting = "self";
    this._moveMode = "self";
    this._cleanupPolicy = "self";
    this._detachOnParentDeath = false;
    this._actionPreset = "none";
    this._contributionChannels = [];
    this._isImpactOrigin = false;
    this._primaryEmitterEnabled = true;
    this._emitterCursor = 0;
    this._vehicleSocketCursor = 0;
    this._attackOriginOffset = null;
    this._smokeOriginOffset = null;
    this._impactOriginOffset = null;
    this._decorativeStandinsSuppressed = false;
    this._expiresAt = Infinity;
    this._linkedDescriptors = this._linkedDescriptors.filter((descriptor) => descriptor.persistent);
    // (the men and things linked to him are built anew, the Bank Robbers' safe among them: he looks for it again, and carries it)
    this._safeCarry = null;

    // Restore position and clear rotation
    this.body.root.position.copyFrom(this._spawnPosition);
    this.body.root.rotation.set(0, this._spawnRotationY, 0);

    // Reset all joint rotations
    for (const joint of this.body.allJoints) {
      joint.rotation.set(0, 0, 0);
    }

    // Restore mesh visibility (corpses may have been hidden)
    for (const mesh of this.body.allMeshes) {
      mesh.isVisible = true;
    }

    // Restore health bar
    if (this.healthBarMesh) {
      this.healthBarMesh.isVisible = true;
      this.healthBarMesh.scaling.x = 1;
      this.healthBarMesh.position.x = 0;
    }
    if (this.healthBarBg) this.healthBarBg.isVisible = true;

    this.animator.setState(AnimState.Idle);
  }

  /** Where he was set down, and is put back to */
  get spawnPosition(): Vector3 { return this._spawnPosition; }

  /** Turns him where he was set down, by so many radians, for good: he is put back to it (resetToSpawn) as to his place */
  turnAtSpawn(by: number): void {
    this._spawnRotationY += by;
    this.body.root.rotation.y = this._spawnRotationY;
  }

  /** [S] 519 the Infernal Whip's chain (secretDress CHAIN_WHIP): laid out at his first frame, then pinned to his fist and dragged each step. */
  private _chainWhips: [ChainWhip, ChainWhip] | null = null;
  private _tendChainWhip(dt: number): void {
    if (this.definition.id !== "secret.infernal_whip" || this._isAnchoredActor) return;
    if (!this._chainWhips) {
      const head = this.body.headMesh;
      head.computeWorldMatrix(true);
      const height = head.getAbsolutePosition().y - this.position.y + head.getBoundingInfo().boundingBox.extendSize.y * head.absoluteScaling.y;
      const scene = head.getScene();
      const facing = this._getFacingVector();
      this._chainWhips = [
        new ChainWhip(scene, this.body.rightHand, height, facing),
        new ChainWhip(scene, this.body.leftHand, height, facing, -1),
      ];
      // An ?art design draws its own whip (redesign/kit.ts): the chain still runs the lash's timing, unseen
      if (activeDesign(this.definition.id)) for (const whip of this._chainWhips) for (const m of whip.meshes) m.layerMask = 0;
      return;
    }
    for (const whip of this._chainWhips) whip.step(dt);
  }

  /**
   * [S] 520 the Raptor Rider's raptor runs (audit 515 c.2 "the mount static while the rider thrusts from a standing pose"; secret.raptor_rider.jpg):
   * its two legs (propBuilder buildRaptorMount "raptorMountLeg" pivots at the hip sockets) swing fore and aft in turn, .amp rad at a run, their
   * stride rate .rate rad per metre covered, and the trunk bobs .bob of the hip height twice a stride; at rest they ease back to standing.
   */
  private _raptorGait: { legs: TransformNode[]; last: Vector3; phase: number; amp: number; rest: number } | null = null;
  private _tendRaptorGait(dt: number): void {
    if (this.visualConfig.special !== "raptor_mount" || dt <= 0) return;
    const G = RAPTOR_GAIT;
    if (!this._raptorGait) {
      const legs = this.body.hip.getDescendants(false, (n) => n.name === "raptorMountLeg") as TransformNode[];
      if (legs.length === 0) return;
      this._raptorGait = { legs, last: this.position.clone(), phase: 0, amp: 0, rest: this.body.hip.position.y };
      return;
    }
    const g = this._raptorGait;
    const moved = Math.hypot(this.position.x - g.last.x, this.position.z - g.last.z);
    g.last.copyFrom(this.position);
    const speed = moved / dt;
    g.phase += moved * G.rate;
    g.amp += (Math.min(1, speed / G.full) * G.amp - g.amp) * Math.min(1, dt * G.ease);
    g.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(g.phase + i * Math.PI) * g.amp; });
    this.body.hip.position.y = g.rest + Math.abs(Math.sin(g.phase)) * g.amp / G.amp * G.bob * g.rest;
  }

  /**
   * [S] 520 the Bank Robbers carry the safe overhead (audit 515 b.1: "TABS: both men with hands raised under the safe; ours both point pistols
   * forward"; secret.bank_robbers.png; card "a duo of outlaws carrying an enormous safe"). While the pair's safe (the "safe" box on the safe actor,
   * propBuilder OVERHEAD_SAFE) is up, each robber's fists are held under its floor straight over his shoulders, .inset of the shoulder span in
   * toward his middle, the arms solved up onto them (ProceduralAnimator.carryOverheadAt); his pistols are put away (the "flintlock" props hidden).
   * Off once the safe is gone or hidden, or he is down.
   */
  private _safeCarry: { safe: TransformNode | null; pistols: TransformNode[] } | null = null;
  private _tendSafeCarry(): void {
    if (this.definition.id !== "secret.bank_robbers" || this.visualConfig.special === "safe_bundle") return;
    if (!this._safeCarry) {
      const lead = this._linkedParent ?? this;
      const actor = [...lead._linkedChildren].find((c) => c.visualConfig.special === "safe_bundle");
      const safe = actor?.body.hip.getChildMeshes(false).find((m) => m.name === "safe") ?? null;
      if (!safe) return;
      const pistols = [this.body.rightHand, this.body.leftHand].flatMap((h) => h.getDescendants(false, (n) => n.name === "flintlock") as TransformNode[]);
      this._safeCarry = { safe, pistols };
    }
    const c = this._safeCarry!;
    const up = c.safe && !c.safe.isDisposed() && c.safe.isEnabled() && !this._isDead;
    // [S] 526 once the safe has left their hands they fight with their fists: the pistols stay put away
    for (const p of c.pistols) p.setEnabled(!up && !this._fists);
    if (!up) { this.animator.carryOverheadAt = null; return; }
    const safe = c.safe as Mesh;
    const chain: TransformNode[] = [];
    for (let n: TransformNode | null = safe; n; n = n.parent as TransformNode | null) chain.unshift(n);
    for (const n of chain) n.computeWorldMatrix(true);
    // [S] 530 (b.3; secret.bank_robbers.red.png, .blue.png: both men's arms locked straight overhead, mitts pressed under the safe's base) the lead
    // sets the safe's floor each frame at SAFE_CARRY.reach of the shorter man's straight reach (shoulder + upper arm + forearm), so neither elbow folds
    if (!this._linkedParent) {
      const men = [this, ...[...this._linkedChildren].filter((m) => m.definition.id === this.definition.id && m.visualConfig.special !== "safe_bundle" && !m._isDead)];
      let reach = Infinity;
      for (const m of men) {
        const mb = m.body;
        for (const n of [mb.root, mb.hip, mb.torso, mb.rightShoulder]) n.computeWorldMatrix(true);
        const arm = (mb.rightElbow.position.length() + mb.rightHand.position.length()) * mb.rightShoulder.absoluteScaling.y;
        reach = Math.min(reach, mb.rightShoulder.getAbsolutePosition().y + arm * SAFE_CARRY.reach);
      }
      const lift = reach - safe.getBoundingInfo().boundingBox.minimumWorld.y;
      const sy = (safe.parent as TransformNode | null)?.absoluteScaling.y || 1;
      if (Number.isFinite(lift) && Math.abs(lift) > 1e-4) { safe.position.y += lift / sy; safe.computeWorldMatrix(true); }
    }
    const box = safe.getBoundingInfo().boundingBox;
    const floor = box.minimumWorld.y;
    const b = this.body;
    for (const n of [b.root, b.hip, b.torso, b.rightShoulder, b.leftShoulder]) n.computeWorldMatrix(true);
    const r = b.rightShoulder.getAbsolutePosition(), l = b.leftShoulder.getAbsolutePosition();
    const mid = r.add(l).scale(0.5);
    const at = (s: Vector3) => new Vector3(s.x + (mid.x - s.x) * SAFE_CARRY.inset, floor, s.z + (mid.z - s.z) * SAFE_CARRY.inset);
    this.animator.carryOverheadAt = [at(r), at(l)];
  }

  /**
   * [S] 526 the Present Elf holds his present by its sides (secret.present_elf.blue.png: both arms down the box's flanks, his fists on its side
   * walls). While the present (secretDress PRESENT, "presentRoot" on the torso) is in his hands, each fist is solved onto the middle of its side wall,
   * PRESENT_HOLD.down of the box's height below its centre, the arms laid on by ProceduralAnimator.carryOverheadAt. Off while it is away (thrown,
   * rearming) or he is down.
   */
  private _presentHold: { root: TransformNode; halfW: number; halfH: number } | null | undefined = undefined;
  private _tendPresentHold(): void {
    if (this.definition.id !== "secret.present_elf") return;
    if (this._presentHold === undefined) {
      const root = this.body.torso.getChildTransformNodes(true).find((n) => n.name === "presentRoot") ?? null;
      const box = root?.getChildMeshes(true).find((m) => m.name === "presentBox");
      const wall = root?.getChildMeshes(true).find((m) => m.name === "presentWall" && Math.abs(m.position.z) > 1e-4);
      this._presentHold = root && box && wall
        ? { root, halfW: box.getBoundingInfo().boundingBox.extendSize.x, halfH: wall.getBoundingInfo().boundingBox.extendSize.y }
        : null;
    }
    const h = this._presentHold;
    if (!h) return;
    if (h.root.isDisposed() || !h.root.isEnabled() || this._isDead || this.isDowned) { this.animator.carryOverheadAt = null; return; }
    for (let n: TransformNode | null = h.root; n; n = n.parent as TransformNode | null) n.computeWorldMatrix(true);
    const m = h.root.getWorldMatrix();
    const side = Math.sign(this.body.rightShoulder.position.x) || 1;
    const at = (s: number) => Vector3.TransformCoordinates(new Vector3(s * h.halfW * PRESENT_HOLD.out, -h.halfH * PRESENT_HOLD.down, 0), m);
    this.animator.carryOverheadAt = [at(side), at(-side)];
  }

  /**
   * [S] 520 the Mace Spinner's two upright maces (secretDress SPINNER_MACE): built with him (buildMaces), laid on his fists every frame after the pose.
   * Out of an attack his fists are held at his hips, SPINNER_FISTS.out of his height out to each side and .ahead of it before him, .up over the hip
   * joint (secret.mace_spinner.blue.png), so the maces stand at his flanks; in the attack his arms are the animator's.
   */
  private _spinnerMaces: SpinnerMaces | null = null;
  private _spinnerHeight = 0;
  private _maceWhirling(now: number): boolean {
    return this.definition.id === "secret.mace_spinner" && !this._isDead &&
      !this._isAnchoredActor && !this.isToppled && !this.isDowned && (this._spinning || now < this._maceWhirlUntil);
  }

  private _applyMaceWhirl(now: number): void {
    const body = this.body;
    body.leftShoulder.rotation.set(0, 0, -Math.PI / 2);
    body.rightShoulder.rotation.set(0, 0, Math.PI / 2);
    body.leftElbow.rotation.set(0, 0, 0);
    body.rightElbow.rotation.set(0, 0, 0);
    // Movement spin already rotates the root. The attack spin rotates the rig in place.
    if (!this._spinning) {
      this._maceWhirlYaw = (now * 15) % (Math.PI * 2);
      body.hip.rotation.y += this._maceWhirlYaw;
    }
  }

  /** As he is built (main.ts buildRuntimeUnit), so that the page and the worker have them alike: made later, in his first step, they were in neither's list */
  buildMaces(): void {
    if (this.definition.id !== "secret.mace_spinner" || this._spinnerMaces) return;
    this._spinnerMaces = withOwnRandom(() => new SpinnerMaces(this.body.headMesh.getScene(), this.body, this._heightOfHead()));
  }
  private _heightOfHead(): number {
    const head = this.body.headMesh;
    head.computeWorldMatrix(true);
    return head.getAbsolutePosition().y - this.position.y + head.getBoundingInfo().boundingBox.extendSize.y * head.absoluteScaling.y;
  }

  private _tendSpinnerMaces(whirling: boolean): void {
    if (this.definition.id !== "secret.mace_spinner" || this._isAnchoredActor || !this._spinnerMaces) return;
    if (this._spinnerHeight <= 0) {
      this._spinnerHeight = this._heightOfHead();
      spend(SpinnerMaces.SPENT); // (they were made here once, on the battle's numbers)
    }
    this._spinnerMaces.place(whirling);
  }
  private _holdSpinnerFists(): void {
    if (this.definition.id !== "secret.mace_spinner" || this._isAnchoredActor || this._spinnerHeight <= 0) return;
    if (this._isDead || this._maceWhirling(RuntimeUnit.timeNowSeconds()) || this.animator.state === AnimState.Attacking) { this.animator.carryOverheadAt = null; return; }
    const F = SPINNER_FISTS, b = this.body, H = this._spinnerHeight;
    b.root.computeWorldMatrix(true);
    b.hip.computeWorldMatrix(true);
    const fwd = Vector3.TransformNormal(new Vector3(0, 0, 1), b.root.getWorldMatrix());
    fwd.y = 0;
    if (fwd.lengthSquared() < 1e-6) fwd.set(0, 0, 1);
    fwd.normalize();
    const right = Vector3.Cross(Vector3.Up(), fwd).normalize();
    const hip = b.hip.getAbsolutePosition().add(new Vector3(0, H * F.up, 0)).add(fwd.scale(H * F.ahead));
    this.animator.carryOverheadAt = [hip.add(right.scale(H * F.out)), hip.subtract(right.scale(H * F.out))];
  }

  /** [S] 520 throws the Infernal Whip's chain out at `to()` (secretDress ChainWhip.lash); false without a chain or while a lash is out. */
  lashWhipAt(to: () => Vector3 | null, out: number, hold: number, back: number): boolean {
    if (!this._chainWhips) return false;
    const [main, off] = this._chainWhips;
    if (!main.lash(to, out, hold, back)) return false;
    off.lash(to, out, hold, back);
    return true;
  }
  get whipLashing(): boolean { return this._chainWhips?.[0].lashing ?? false; }

  /** The shell of a man held in time and the wisps round a cursed one stand in the scene, not on his body */
  private _clearWraps(): void {
    this._timeShell?.dispose(false, false);
    this._timeShell = null;
    this._ghostWisps?.dispose(false, false);
    this._ghostWisps = null;
  }

  dispose(): void {
    this._iceBlock?.dispose(false, false);
    this._iceBlock = null;
    this._clearWraps();
    // The balloon rig is a scene-root node (not under body.root): a man disposed while floating left his balloons in the next stage
    this._balloonRig?.dispose(false, false);
    this._balloonRig = null;
    this._balloons = [];
    for (const whip of this._chainWhips ?? []) whip.dispose();
    this._chainWhips = null;
    this._spinnerMaces?.dispose(); this._spinnerMaces = null;
    if (this._fearSkull) { this._fearSkull.dispose(false, false); this._fearSkull = null; }
    if (this._loveHearts) { this._loveHearts.dispose(false, false); this._loveHearts = null; }
    if (this._fxParticleSystem) {
      this._fxParticleSystem.stop();
      this._fxParticleSystem.dispose(false);
      this._fxParticleSystem = null;
    }
    if (this._linkedParent) {
      this._linkedParent.detachLinkedChild(this);
    }
    for (const child of [...this._linkedChildren]) {
      this.detachLinkedChild(child);
    }
    if (this.healthBarMesh) this.healthBarMesh.dispose();
    if (this.healthBarBg) this.healthBarBg.dispose();
    for (const m of this.propMeshes) {
      m.dispose();
    }
    // Dispose all body meshes
    for (const m of this.body.allMeshes) {
      m.dispose();
    }
    this.body.root.dispose();
  }

  getAttackEmitter(): RuntimeUnit {
    const emitters: RuntimeUnit[] = [];
    if (this._primaryEmitterEnabled) {
      emitters.push(this);
    }
    for (const child of this._linkedChildren) {
      if (!child.isDead && child._isCombatEmitter) {
        emitters.push(child);
      }
    }
    if (emitters.length === 0) return this;
    const emitter = emitters[this._emitterCursor % emitters.length];
    this._emitterCursor += 1;
    return emitter;
  }

  getImpactEmitter(): RuntimeUnit {
    for (const child of this._linkedChildren) {
      if (!child.isDead && child._isImpactOrigin) {
        return child;
      }
    }
    return this.getAttackEmitter();
  }

  requiresContribution(channel: LinkedContributionChannel): boolean {
    for (const child of this._linkedChildren) {
      if (child._contributionChannels.includes(channel)) return true;
    }
    return false;
  }

  hasContribution(channel: LinkedContributionChannel): boolean {
    if (!this.requiresContribution(channel)) return true;
    for (const child of this._linkedChildren) {
      if (!child.isDead && child._contributionChannels.includes(channel)) return true;
    }
    return false;
  }

  getMissingContributionRoles(channel: LinkedContributionChannel): string[] {
    if (!this.requiresContribution(channel)) return [];
    return Array.from(this._linkedChildren)
      .filter((child) => child.isDead && child._contributionChannels.includes(channel))
      .map((child) => `${child._linkedRoleLabel ?? child.definition.displayName}:${channel}`);
  }

  getAttackOrigin(advanceSequence = true): OriginInfo {
    const sockets = this.body.vehicleSockets;
    if (sockets?.muzzleSequence && sockets.muzzleSequence.length > 0) {
      const cursor = this._vehicleSocketCursor % sockets.muzzleSequence.length;
      const socket = sockets.muzzleSequence[cursor];
      if (advanceSequence) {
        this._vehicleSocketCursor += 1;
      }
      return {
        position: socket.getAbsolutePosition(),
        source: "vehicle-socket",
        socket: "muzzleSequence",
      };
    }
    if (sockets?.primaryMuzzle) {
      return {
        position: sockets.primaryMuzzle.getAbsolutePosition(),
        source: "vehicle-socket",
        socket: "primaryMuzzle",
      };
    }
    const emitter = this.getAttackEmitter();
    const position = emitter._resolveCustomOrigin(emitter._attackOriginOffset);
    return {
      position,
      source: emitter === this ? "parent" : "linked-role",
      emitter,
    };
  }

  getSmokeOrigin(advanceSequence = true): OriginInfo {
    const sockets = this.body.vehicleSockets;
    if (sockets?.smokeSocket) {
      return {
        position: sockets.smokeSocket.getAbsolutePosition(),
        source: "vehicle-socket",
        socket: "smokeSocket",
      };
    }
    // A long gun in the fist smokes at its own mouth, where the aim has put it, not at a point off the chest (renaissance.musketeer.jpg)
    const muzzle = this._gunMuzzle();
    if (muzzle) {
      muzzle.computeWorldMatrix(true);
      return { position: muzzle.getAbsolutePosition().clone(), source: "vehicle-socket", socket: "smokeSocket" };
    }
    const emitter = this.getAttackEmitter();
    return {
      position: emitter._resolveCustomOrigin(emitter._smokeOriginOffset ?? emitter._attackOriginOffset),
      source: emitter === this ? "parent" : "linked-role",
      emitter,
    };
  }

  private _gunMuzzleNode: TransformNode | null | undefined = undefined;
  private _gunMuzzle(): TransformNode | null {
    if (this._gunMuzzleNode === undefined) {
      const found = this.body.vehicleSockets ? undefined : this.body.rightHand?.getDescendants(false, (n) => n.name === "musketMuzzle")[0];
      this._gunMuzzleNode = found instanceof TransformNode ? found : null;
    }
    // (a gun thrown away is only hidden when its time is up: from then on he has none)
    return this._gunMuzzleNode && !this._gunMuzzleNode.isDisposed() && this._gunMuzzleNode.isEnabled(false) ? this._gunMuzzleNode : null;
  }

  getImpactOrigin(advanceSequence = true): OriginInfo {
    const sockets = this.body.vehicleSockets;
    if (sockets?.impactOrigin) {
      return {
        position: sockets.impactOrigin.getAbsolutePosition(),
        source: "vehicle-socket",
        socket: "impactOrigin",
      };
    }
    const emitter = this.getImpactEmitter();
    return {
      position: emitter._resolveCustomOrigin(emitter._impactOriginOffset),
      source: emitter === this ? "parent" : "linked-role",
      emitter,
    };
  }

  private _resolveCustomOrigin(offset: Vector3 | null): Vector3 {
    if (!offset) return this.position.clone();
    const yaw = this.body.root.rotation.y;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    return this.position.add(new Vector3(
      offset.x * cos + offset.z * sin,
      offset.y,
      -offset.x * sin + offset.z * cos,
    ));
  }

  triggerLinkedRoleActions(durationSeconds: number): void {
    for (const child of this._linkedChildren) {
      if (child.isDead || child._actionPreset === "none") continue;
      switch (child._actionPreset) {
        case "reload":
          child.animator.triggerAttack(Math.max(0.12, durationSeconds * 0.18), "reload");
          break;
        case "crank":
          child.animator.triggerAttack(Math.max(0.16, durationSeconds * 0.28), "crank");
          break;
        case "charge-mount":
        case "dragon-breath":
          child.animator.triggerAttack(Math.max(0.18, durationSeconds * 0.26), "breath");
          break;
        case "cart-brace":
        case "shell-guard":
          child.animator.triggerAttack(Math.max(0.1, durationSeconds * 0.16), "brace");
          break;
        case "carry-safe":
          child.animator.triggerAttack(Math.max(0.1, durationSeconds * 0.16), "carry");
          break;
        default:
          break;
      }
    }
  }

  /** A number in [0, 1) fixed for this man and this salt (deterministic, keyed on the runtime id): his own share of a spread every man draws from. */
  vary(salt: number): number {
    const v = Math.sin(this.runtimeId * 12.9898 + salt * 78.233) * 43758.5453;
    return v - Math.floor(v);
  }

  /** His own attack is a swing that comes down on a man: heavy (club, hammer, axe) or a blade's slash. */
  get swingsAtMan(): boolean {
    const motion = this._resolvePrimaryAttackMotion();
    return motion === "heavy_swing" || motion === "blade_slash";
  }

  /** The swing he has just started is struck at this man's head (null: at nobody). */
  aimBlowAt(target: RuntimeUnit | null, landsIn = 0): void {
    this.animator.aimBlowAt(target ? target.body.headTop : null, landsIn);
  }

  /** Seconds until the swing he has just started is on the man it is struck at; 0 when his attack is no such swing. */
  blowLandsIn(): number {
    return this.animator.blowLandsIn();
  }

  /** Re-runs this frame's pose without advancing time, so something that happened to him later in the step (a blow landing) shows on this very frame. */
  reposeNow(): void {
    if (!this._isDead) this.animator.update(0);
  }

  triggerAttackVisual(durationSeconds: number): void {
    let motion = this._resolvePrimaryAttackMotion();
    switch (this._actionPreset) {
      case "reload":
        motion = "reload";
        break;
      case "crank":
        motion = "crank";
        break;
      case "cart-brace":
      case "shell-guard":
        motion = "brace";
        break;
      case "carry-safe":
        motion = "carry";
        break;
      case "charge-mount":
      case "dragon-breath":
        motion = "breath";
        break;
      default:
        break;
    }
    this.animator.triggerAttack(durationSeconds, motion);
  }

  private _resolvePresentationFamily(): WeaponPresentationFamily {
    return this.visualConfig.weaponPresentationFamily ?? "default";
  }

  private _resolvePrimaryAttackMotion(): AttackMotion {
    if (this._fists) return "strike";
    switch (this._resolvePresentationFamily()) {
      case "heavy_swing":
        return "heavy_swing";
      case "blade_slash":
        return "blade_slash";
      case "thrust":
        return "thrust";
      case "throw":
        return "throw";
      case "bow_draw_release":
        return "bow_draw_release";
      case "crossbow_snap":
        return "crossbow_snap";
      case "firearm_recoil":
        return "firearm_recoil";
      default:
        return "strike";
    }
  }

  private _resolveLocomotionBias(): LocomotionBias {
    const bias = this.visualConfig.locomotionBiasPreset ?? "none";
    switch (bias) {
      case "heavy_carry":
      case "aimed":
      case "braced":
        return bias;
      default:
        return "none";
    }
  }

  private _resolvePrimaryAttackWindup(cooldown: number): number {
    const base = cooldown * 0.3;
    const timing = this.visualConfig.releaseTimingPreset ?? "default";
    switch (timing) {
      case "bow_release":
        return Math.max(0.2, cooldown * 0.46);
      case "crossbow_release":
        return Math.max(0.18, cooldown * 0.4);
      case "firearm_recoil":
        return Math.max(0.16, cooldown * 0.34);
      case "thrust_extend":
        return Math.max(0.14, cooldown * 0.32);
      case "throw_release":
        return Math.max(0.16, Math.min(cooldown * 0.36, this.visualConfig.throwWindupCap ?? Infinity));
      case "melee_commit":
        return Math.max(0.12, cooldown * 0.3);
      default:
        return Math.max(0.12, base);
    }
  }
}
