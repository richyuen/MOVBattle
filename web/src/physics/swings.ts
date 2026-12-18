// Stage 3 of the soft living work: physical swings. A swing struck at a man is followed step by step (physics/hits.ts trackSwing), its weapon
// swept against his part shapes from the step it starts, so that the blow can land when and where the weapon meets him instead of on the
// swing's clock.
// - shadow: the battle is the clock's; every followed swing is logged (when the weapon first touched him against when the clock landed it,
//   on what part, how near it came), for measuring.
// - on: see SimulationSystem._landPendingBlows.
// Poses are the animated ones (physics/pose.ts), never the soft bodies', which only draw.
import type { PartTag } from "./shapes";

// - body (the weapon-body prototype, ?swings=body): for the types in BODY_UNITS no clock lands the blow. Through the stroke the weapon is swept
//   against every enemy; the first it meets takes the blow, there, scaled by how fast the weapon was moving against the type's usual speed
//   (BODY_REF), pushed the way the weapon was going. A stroke that meets no one is a miss. With it on, the battle is no longer the clock's.
export type SwingMode = "off" | "shadow" | "on" | "body";

/** The prototype's types */
export const BODY_UNITS = new Set(["tribal.clubber", "medieval.squire", "medieval.knight", "ancient.hoplite"]);
/** Types that strike with another part than the weapon or the arms: that part is what the stroke sweeps (physics/hits.ts) */
export const STRIKE_WITH: Record<string, PartTag> = { "tribal.protector": "shield", "ancient.shield_bearer": "shield" };
/** Men in shape who strike with neither arm nor weapon (a bite): on the clock */
// (a dive, a charge, a flying kick, a small man who climbs on: the whole body is the blow, and no part of it sweeps as a weapon does)
export const KEEP_CLOCK = new Set(["secret.raptor", "viking.headbutter", "secret.ballooner", "ancient.minotaur", "secret.taekwondo", "farmer.halfling"]);
/**
 * The step into the blow: a stroke under way whose weapon is still short of the man aimed at carries the striker toward him, at .speed m/s,
 * no farther than .most m in all (both times his size) and never closer than .close of their two radii (.bare for a man who strikes with his hands or feet, or a weapon shorter than .short of his height, who has to come nearer), and only until the blow's moment (.least s of it at the least, for a blow whose moment is its start)
 * (a weapon that has stopped is not pushed into him), and not at all once his fist is within .within of the weapon's length of the man, level (it reaches). The clock landed a blow from as
 * far as the engage range reached, whether or not the weapon did; a weapon that has to arrive needs the man behind it to close
 */
export const BODY_LUNGE = { speed: 5, most: 0.7, close: 0.85, bare: { most: 1, close: 0.6 }, short: 0.4, least: 0.2, within: 0.85 };
/**
 * A man on the ground: the stroke is aimed down at him as the blow comes, by a wider turn, and from .early s before its moment it lands when the weapon, having closed on him at .speed m/s or
 * more, has met no one by the stroke's end and is then within .reach of the striker's height of him (never before: the stroke may yet arrive). A fist or a short blade swung from a standing man's shoulder cannot touch
 * the ground; the stoop that would take it there is not animated, so it is allowed for here (a hanging fist is about this far off the ground)
 */
/** How far off a blow can be decided and still be a stroke of the arm (SimulationSystem._withinStroke): an arm of .arm of his height and .slack m over the rest */
export const BODY_REACH = { arm: 0.45, slack: 0.5 };
export const BODY_STOOP ={ reach: 0.4, speed: 2, early: 0.05 };
/** The aim (physics/weapons.ts AIM_MOST) comes on over this long before the blow's moment and is held this long after it (s) */
export const BODY_AIM = { before: 0.18, after: 0.12 };
/** The stroke: from this long before the clock's old land moment to this long after it (s): a weapon with weight (physics/weapons.ts) arrives after the arm */
export const BODY_STROKE = { early: 0.15, late: 0.3 };
/** A type with no swing of its own (a thrust that used to land at the decision): its stroke is this share of its attack, from the decision */
export const BODY_THRUST_SHARE = 0.8;
/** ...but a whirl is one long stroke: it lasts until his next one */
export const BODY_WHIRL = new Set(["secret.mace_spinner"]);
/** Each type's usual weapon speed where it meets a man (m/s): a blow at this speed does the profile's damage */
// (measured by loop/scripts/physics-soft/body-roster.mjs and written here by body-ref.mjs: the median over its strokes that met a man,
// a type with few strokes in a run keeping part or all of its last value; a type not here, whose weapon barely moves where it lands, is
// not scaled)
export const BODY_REF: Record<string, number> = {
  "tribal.clubber": 26.1,
  "tribal.chieftain": 15.8,
  "farmer.farmer": 10.6,
  "farmer.hay_baler": 15.3,
  "farmer.harvester": 15.1,
  "medieval.bard": 8.4,
  "medieval.squire": 15.3,
  "medieval.knight": 10.2,
  "medieval.king": 25.1,
  "ancient.sarissa": 6.3,
  "ancient.hoplite": 18.3,
  "viking.brawler": 8.6,
  "viking.berserker": 14.2,
  "viking.valkyrie": 19,
  "viking.jarl": 26.3,
  "dynasty.samurai": 11.9,
  "dynasty.monk": 8.8,
  "dynasty.monkey_king": 12,
  "renaissance.painter": 6.7,
  "renaissance.fencer": 5.4,
  "renaissance.halberd": 23.9,
  "renaissance.jouster": 18.1,
  "pirate.flintlock": 3.8,
  "pirate.captain": 9.5,
  "pirate.pirate_queen": 12,
  "spooky.skeleton_warrior": 10.6,
  "spooky.reaper": 31.5,
  // kit audit 2026-12-18 (output/balance/bodyref36.json): the reworked Pharaoh and Wizard, the riders on foot
  "legacy.pharaoh": 12.3,
  "legacy.wizard": 12.8,
  "renaissance.jouster_rider": 3.5,
  "secret.raptor_rider_foot": 10.2,
  "dynasty.dragon_carrier": 4.8,
  "viking.oarsman": 24.7,
  "legacy.chariot_driver": 8.4,
  "wild_west.miner": 12.4,
  "legacy.peasant": 4.4,
  "legacy.banner_bearer": 7.3,
  "legacy.pike": 3.7,
  "legacy.boxer": 10.2,
  "legacy.super_boxer": 14.8,
  "good.devout_gauntlet": 9,
  "good.righteous_paladin": 17,
  "evil.shadow_walker": 5.2,
  "evil.exiled_sentinel": 4.5,
  "evil.void_cultist": 6.9,
  "evil.death_bringer": 18.6,
  "evil.void_monarch": 25.2,
  "secret.the_teacher": 8,
  "secret.ball_n_chain": 12.8,
  "secret.executioner": 32.9,
  "secret.raptor_rider": 17.6,
  "secret.mace_spinner": 16.3,
  "secret.bank_robbers": 4.9,
  "secret.skeleton_giant": 42.1,
  "secret.cavalry": 10.1,
  "secret.vlad": 5.2,
  "secret.blackbeard": 30.9,
  "secret.lady_red_jade": 22.4,
  "secret.shogun": 28.6,
  "secret.tree_giant": 56.4,
  "custom.shadow_puppet": 4.8,
};
/**
 * The struck man's reaction comes from the blow: no dwell under the club and no throw on a timer. A heavy blow throws him off his feet at
 * once, the way the weapon was going, when its speed share times the level share of its travel reaches this; a slower or steeper one only
 * pushes him, and drives his soft body down by .down of its push
 */
export const BODY_THROW = { least: 0.55, down: 0.6 };
/**
 * Falling from the body (stage 4; with swings body, ?falls=0 turns it off): a man on his feet stands or falls by his soft body. Each step his
 * chest's level offset from where the animation holds it is set against how far his feet reach that way (physics/balance.ts supportAlong):
 * past .fall of it he falls that way, his ragdoll starting as his soft body stood and moved; past .step he takes a step that way, at .speed
 * m/s (times his size) at most, held up for .hold s. Blows only: the crowd's press, the shield wall, blasts and the scripted sprawls keep their rules
 */
// (loop/scripts/physics-soft/body-falls.mjs, six fights on two seeds, a man thrown by a blow counted as down: at these, men leave their feet 9.3 times a
// man-minute and are off them 25% of the time, against 10.5 and 20% under the rules it replaces and 11.2 and 22% in the clock's battle; at fall 8, 7.9 and 20%)
// (a step shoves the men beside him, and they go down by the crowd's rule: at step 1.6 and 3 m/s the steps alone put a sixth more men on the ground)
export const BODY_FALL = { fall: 5, step: 2.5, speed: 2, hold: 0.12 };
/** A speed past this many times the usual is the prop snapping between poses, not a stroke: the blow is not scaled */
export const BODY_POP = 3;
/** The blow's damage and push are scaled by speed / BODY_REF within these */
export const BODY_SCALE = { least: 0.5, most: 1.5 };

export interface BodyBlow { /** landed over a man on the ground (BODY_STOOP) */ stooped?: boolean; /** a miss: the man aimed at as it ended (dead, air, down, up), how far apart the two stood (m), how far the striker stepped in (m), how long the stroke was (s) */ state?: string; apart?: number; lunged?: number; span?: number; /** a miss: how far apart they stood when the blow was decided (m), and whether the striker was held in a shield wall */ apart0?: number; braced?: boolean; /** a miss: the nearest the weapon came to the man aimed at (m) */ gap?: number; /** the share of the weapon's travel that was level, 0 straight down to 1 */ level?: number; clash?: boolean; hit: boolean; speed: number; part: string; aimed: boolean; at: number; target: string }

export interface SwingRecord {
  /** the weapon's first touch, seconds after the clock's land moment (negative: before it); null if it never touched him while followed */
  touch: number | null;
  part: PartTag | "none";
  /** the nearest the weapon came to him while followed (m, 0 touching), and when, against the land moment */
  gap: number;
  gapAt: number;
  /** how long the swing was followed before the land moment (s) */
  lead: number;
  /** what the clock did with it: landed, or dropped (striker down, man dead or out of reach) */
  clock: "landed" | "dropped" | "open";
  /** the man when the clock landed it */
  state: string;
  target: string;
}

export const swings = {
  mode: "off" as SwingMode,
  /** body: standing and falling from the soft body (BODY_FALL) */
  falls: true,
  /** ...counted, for measuring: men felled and steps taken by it, and the most any chest stood off its feet' reach */
  fallLog: { falls: 0, steps: 0, most: 0 },
  /** body: every type, not only BODY_UNITS (?swings=all) */
  everyone: false,
  /** Whether this type's blows are the weapon's to land */
  bodyUnit(id: string): boolean {
    return this.mode === "body" && !KEEP_CLOCK.has(id) && (this.everyone || BODY_UNITS.has(id));
  },
  /** shadow: every followed swing, by striker type */
  log: new Map<string, SwingRecord[]>(),
  /** blows that land at the decision, with no swing to follow, by striker type */
  instant: new Map<string, number>(),
  /** body: every stroke, by striker type */
  body: new Map<string, BodyBlow[]>(),
  recordBody(id: string, b: BodyBlow): void {
    let e = this.body.get(id);
    if (!e) this.body.set(id, (e = []));
    e.push(b);
  },
  record(id: string, r: SwingRecord): void {
    let e = this.log.get(id);
    if (!e) this.log.set(id, (e = []));
    e.push(r);
  },
  clearLog(): void {
    this.log.clear();
    this.instant.clear();
    this.body.clear();
    this.fallLog.falls = this.fallLog.steps = this.fallLog.most = 0;
  },
};
