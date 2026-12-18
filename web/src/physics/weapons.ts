// The weapon as a body (the weapon-body prototype, physics/swings.ts body). A prototype type's weapon has weight: its far end is a mass on
// a rod from the fist, pulled toward where the animation holds it by a sprung muscle (WEAPON_MUSCLE). So it lags the arm into a stroke,
// carries past its end, and is stopped by what it strikes (stop). The fist is the soft body's, when the man has one.
// - Stepped by the battle, in substeps of the ragdolls' own length, from poses the battle read (never Babylon's matrices), with no random
//   numbers: the same battle every time, at any frame rate.
// - The battle's strokes are swept from this weapon, not the animated one (PartHits.overrideSwing), so with the prototype on the soft
//   bodies are part of the battle: ?soft=0 is then another battle.
// - It is drawn by turning the weapon fist from the animated line onto the body's (Ragdolls.weaponTurn).
import { lookId } from "../data/unitDefinitions";
import { Vector3 } from "@babylonjs/core";
import type { RuntimeUnit } from "../units/runtimeUnit";
import type { PartHits } from "./hits";
import type { Ragdolls } from "./ragdolls";
import { swings } from "./swings";
import { SUBSTEP } from "./world";

/** The muscle on each type's weapon: how fast it answers (rad/s) and how damped (1 is no overshoot). Heavier is slower and looser */
export const WEAPON_MUSCLE: Record<string, [number, number]> = {
  "tribal.clubber": [24, 0.45],
  "medieval.knight": [28, 0.5],
  "medieval.squire": [32, 0.55],
  "ancient.hoplite": [32, 0.6],
};
/** A type not in the table: by its weapon's length (m), a long one slower */
const muscleFor = (length: number): [number, number] => [Math.min(34, Math.max(18, 36 - 10 * length)), 0.5];
/** Thrown this many weapon lengths off its line (a teleport, a pose cut): put back on it, at rest */
const SNAP_LENGTHS = 1.6;
/** The weapon keeps this share of its speed when it strikes a man */
export const STRUCK_KEEPS = 0.15;
const RIGHT_HAND = 8;
/**
 * The aim: through a stroke the muscle pulls the weapon off the animated line toward the man it is meant for, by no more than this angle
 * (rad). The animation swings at where a man of the striker's own size would stand; the arm that holds a real weapon brings it onto the one
 * in front of it, a giant's down onto a small man
 */
export const AIM_MOST = 1.1;
/** ...and at a man on the ground, where the stroke has to come down from wherever the animation had it */
export const AIM_MOST_DOWN = 2.2;

interface WeaponBody {
  /** the far end and its speed */
  tip: Vector3;
  vel: Vector3;
  /** the fist and the animated line (fist to far end) at the last step */
  hand: Vector3;
  line: Vector3;
  /** this step's lines, for drawing: the animation's and the body's */
  d0: Vector3;
  d1: Vector3;
  step: number;
}

export class WeaponBodies {
  enabled = false;
  private readonly _bodies = new Map<RuntimeUnit, WeaponBody>();
  private readonly _buf = new Float64Array(3);
  private _step = 0;
  stats = { bodies: 0, snaps: 0, lag: 0, lagMost: 0, steps: 0 };

  private readonly _aims = new Map<RuntimeUnit, { at: Vector3; w: number; most: number }>();

  constructor(private readonly _hits: PartHits, private readonly _ragdolls: Ragdolls) {}

  /** For the next step: his weapon is meant for the point `at`, by the share `w` (0 to 1) of the way the aim allows (AIM_MOST) */
  aim(unit: RuntimeUnit, at: Vector3, w: number, most = AIM_MOST): void {
    this._aims.set(unit, { at, w, most });
  }

  clear(): void {
    this._aims.clear();
    this._bodies.clear();
  }

  /** One battle step, after the part hits noted the animated swings and the soft bodies stepped */
  step(units: readonly RuntimeUnit[], dt: number): void {
    if (!this.enabled) { this._aims.clear(); if (this._bodies.size > 0) this._bodies.clear(); return; }
    this._step++;
    const n = Math.max(1, Math.round(dt / SUBSTEP)), h = dt / n;
    const hand = new Vector3(), target = new Vector3(), hs = new Vector3(), ls = new Vector3(), before = new Vector3();
    for (const unit of units) {
      if (!swings.bodyUnit(lookId(unit.definition))) continue;
      if (unit.isDead || unit.isToppled || unit.isDowned) { this._bodies.delete(unit); continue; }
      const held = this._hits.weaponLine(unit);
      if (!held) { this._bodies.delete(unit); continue; }
      if (this._ragdolls.softPoint(unit, RIGHT_HAND, this._buf)) hand.set(this._buf[0], this._buf[1], this._buf[2]);
      else hand.copyFrom(held.hand);
      const line = held.tip.subtract(held.hand);
      const length = line.length();
      if (!(length > 0.15)) { this._bodies.delete(unit); continue; }
      const anim = line.clone();
      const aim = this._aims.get(unit);
      if (aim && aim.w > 0) {
        // turned from the animated line toward the man, as far as the aim allows
        const want = aim.at.subtract(hand);
        const wl = want.length();
        if (wl > 1e-6) {
          want.scaleInPlace(1 / wl);
          const from = line.scale(1 / length);
          const angle = Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(from, want))));
          const sin = Math.sin(angle);
          if (angle > 1e-3 && sin > 1e-4) {
            const t = aim.w * Math.min(1, aim.most / angle);
            from.scaleInPlace(Math.sin((1 - t) * angle) / sin).addInPlace(want.scale(Math.sin(t * angle) / sin));
            line.copyFrom(from.normalize().scaleInPlace(length));
          }
        }
      }
      let b = this._bodies.get(unit);
      if (!b) {
        b = { tip: hand.add(line), vel: new Vector3(), hand: hand.clone(), line: line.clone(), d0: line.clone(), d1: line.clone(), step: this._step };
        this._bodies.set(unit, b);
      }
      const [omega, zeta] = WEAPON_MUSCLE[unit.definition.id] ?? muscleFor(length / Math.max(0.2, unit.body.root.scaling.y));
      const k = omega * omega, c = 2 * zeta * omega;
      // how the animated far end is moving, for the damper: the muscle resists the weapon leaving the stroke, not the stroke
      const tvx = (hand.x + line.x - b.hand.x - b.line.x) / dt, tvy = (hand.y + line.y - b.hand.y - b.line.y) / dt, tvz = (hand.z + line.z - b.hand.z - b.line.z) / dt;
      for (let s = 1; s <= n; s++) {
        const u = s / n;
        Vector3.LerpToRef(b.hand, hand, u, hs);
        Vector3.LerpToRef(b.line, line, u, ls);
        hs.addToRef(ls, target);
        before.copyFrom(b.tip);
        b.vel.x += (k * (target.x - b.tip.x) - c * (b.vel.x - tvx)) * h;
        b.vel.y += (k * (target.y - b.tip.y) - c * (b.vel.y - tvy)) * h;
        b.vel.z += (k * (target.z - b.tip.z) - c * (b.vel.z - tvz)) * h;
        b.tip.addInPlaceFromFloats(b.vel.x * h, b.vel.y * h, b.vel.z * h);
        // the rod: the far end stays the weapon's length from the fist
        const rx = b.tip.x - hs.x, ry = b.tip.y - hs.y, rz = b.tip.z - hs.z;
        const len = Math.hypot(rx, ry, rz);
        if (len > 1e-6) b.tip.set(hs.x + (rx * length) / len, hs.y + (ry * length) / len, hs.z + (rz * length) / len);
        b.vel.set((b.tip.x - before.x) / h, (b.tip.y - before.y) / h, (b.tip.z - before.z) / h);
      }
      hand.addToRef(line, target);
      let off = Vector3.Distance(b.tip, target);
      if (!(off < SNAP_LENGTHS * length) || b.step !== this._step - 1 && b.step !== this._step) {
        b.tip.copyFrom(target); b.vel.set(0, 0, 0); off = 0;
        this.stats.snaps++;
      }
      b.step = this._step;
      b.hand.copyFrom(hand);
      b.line.copyFrom(line);
      b.d0.copyFrom(anim);
      b.tip.subtractToRef(hand, b.d1);
      this.stats.lag += off; this.stats.lagMost = Math.max(this.stats.lagMost, off); this.stats.steps++;
      // the stroke the battle sweeps: the fist, the middle and the far end of the weapon as it really is
      this._hits.overrideSwing(unit, [hand.clone(), Vector3.Center(hand, b.tip), b.tip.clone()]);
    }
    this._aims.clear();
    this.stats.bodies = this._bodies.size;
  }

  /** His weapon has struck: it keeps `keeps` of its speed */
  stop(unit: RuntimeUnit, keeps = STRUCK_KEEPS): void {
    this._bodies.get(unit)?.vel.scaleInPlace(keeps);
  }

  /** For drawing: the animated line of his weapon (fist to far end) and the body's, as of the last step; null with no weapon body */
  turnOf(unit: RuntimeUnit): { d0: Vector3; d1: Vector3 } | null {
    const b = this._bodies.get(unit);
    return b && b.step === this._step ? b : null;
  }
}
