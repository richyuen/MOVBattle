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
export const BODY_STOOP = { reach: 0.4, speed: 2, early: 0.05 };
/** The aim (physics/weapons.ts AIM_MOST) comes on over this long before the blow's moment and is held this long after it (s) */
export const BODY_AIM = { before: 0.18, after: 0.12 };
/** The stroke: from this long before the clock's old land moment to this long after it (s): a weapon with weight (physics/weapons.ts) arrives after the arm */
export const BODY_STROKE = { early: 0.15, late: 0.3 };
/** A type with no swing of its own (a thrust that used to land at the decision): its stroke is this share of its attack, from the decision */
export const BODY_THRUST_SHARE = 0.8;
/** Each type's usual weapon speed where it meets a man (m/s): a blow at this speed does the profile's damage */
// (measured by loop/scripts/physics-soft/body-roster.mjs: the median over its strokes that met a man; a type not here, whose weapon barely
// moves where it lands, is not scaled)
export const BODY_REF: Record<string, number> = {
  "tribal.clubber": 25.9,
  "tribal.chieftain": 14.3,
  "farmer.farmer": 11.2,
  "farmer.hay_baler": 20.1,
  "farmer.harvester": 10,
  "medieval.bard": 10.2,
  "medieval.squire": 14.3,
  "medieval.knight": 11.4,
  "medieval.king": 33.3,
  "ancient.sarissa": 4.2,
  "ancient.hoplite": 16.5,
  "viking.brawler": 8.8,
  "viking.berserker": 14.1,
  "viking.valkyrie": 21.4,
  "viking.jarl": 21.3,
  "dynasty.samurai": 11.6,
  "dynasty.monk": 7.5,
  "dynasty.monkey_king": 11.4,
  "renaissance.painter": 7.5,
  "renaissance.fencer": 5.3,
  "renaissance.halberd": 30.4,
  "renaissance.jouster": 15,
  "pirate.flintlock": 4.1,
  "pirate.captain": 11,
  "pirate.pirate_queen": 11.9,
  "spooky.skeleton_warrior": 10.8,
  "spooky.reaper": 28.8,
  "wild_west.miner": 17.5,
  "wild_west.cactus": 3.8,
  "legacy.peasant": 4.4,
  "legacy.banner_bearer": 10.5,
  "legacy.pike": 3.2,
  "legacy.boxer": 7,
  "legacy.super_boxer": 14.8,
  "good.devout_gauntlet": 10.2,
  "good.righteous_paladin": 19.3,
  "evil.shadow_walker": 4.7,
  "evil.exiled_sentinel": 3.8,
  "evil.void_cultist": 8,
  "evil.death_bringer": 19.5,
  "evil.void_monarch": 26.8,
  "secret.the_teacher": 10.7,
  "secret.ball_n_chain": 13.1,
  "secret.executioner": 32.4,
  "secret.raptor_rider": 17.1,
  "secret.mace_spinner": 13.2,
  "secret.wheelbarrow_dragon": 3.5,
  "secret.skeleton_giant": 41.1,
  "secret.cavalry": 11.3,
  "secret.vlad": 4.3,
  "secret.blackbeard": 40.8,
  "secret.lady_red_jade": 19.2,
  "secret.shogun": 31.9,
  "secret.tree_giant": 55.7,
  "custom.shadow_puppet": 6.1,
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

export interface BodyBlow { /** landed over a man on the ground (BODY_STOOP) */ stooped?: boolean; /** a miss: the man aimed at as it ended (dead, air, down, up), how far apart the two stood (m), how far the striker stepped in (m), how long the stroke was (s) */ state?: string; apart?: number; lunged?: number; span?: number; /** a miss: the nearest the weapon came to the man aimed at (m) */ gap?: number; /** the share of the weapon's travel that was level, 0 straight down to 1 */ level?: number; clash?: boolean; hit: boolean; speed: number; part: string; aimed: boolean; at: number; target: string }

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
