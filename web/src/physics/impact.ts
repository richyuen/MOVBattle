// Phase 4c (docs/physics-phase4.md): impact damage, under full only.
// - A blow's damage is scaled by how fast the two men were coming together along it (physics/hits.ts closingSpeed): a man run onto a blade
//   takes more, one already flying off it less. Not the weapon's own speed at the land moment: the land moment is still scripted, so where
//   the drawn swing happens to be then is noise (a knight's blows read 0.7 to 8.9 m/s, some props jump metres a step), see the doc.
// - A blow the swing touched him on the head with does more, by his hat (combatProfiles HEAD_MULTIPLIER).
// - A blunt weapon's push (combatProfiles BLUNT_WEAPONS) grows with the closing speed.
// The rosterManifest knobs are already in the base damage and still apply. Speeds come from the roots the part hits note, never Babylon's
// world matrices; nothing here draws a random number.
import { BLUNT_WEAPONS, headMultiplier } from "../data/combatProfiles";
import type { RuntimeUnit } from "../units/runtimeUnit";
import { getUnitVisual } from "../units/unitVisuals";
import type { StrikeMotion } from "./hits";
import type { PartTag } from "./shapes";

export type ImpactMode = "off" | "shadow" | "on";

/** Each m/s of closing speed adds this share to the blow's damage */
export const DAMAGE_PER_MPS = 0.1;
export const MIN_FACTOR = 0.6;
export const MAX_FACTOR = 1.4;
/** ...and this share to a blunt weapon's push, closing speed only (a blunt blow on a man flying off still pushes as before) */
export const BLUNT_PUSH_PER_MPS = 0.15;
export const MAX_BLUNT_PUSH = 1.6;

export interface BlowRecord {
  t: number; speed: number; rel: number; root: number; peak: number; closing: number; part: string; state: string; target: string;
}

export interface ImpactScale {
  /** what the damage is multiplied by */
  damage: number;
  /** what the push is multiplied by */
  push: number;
  head: boolean;
}

export const impact = {
  mode: "off" as ImpactMode,
  /** shadow: every landed blow, by attacker type (for measuring; grows with the battle, so only in shadow) */
  log: new Map<string, BlowRecord[]>(),
  /** shadow/on: totals, cheap to keep */
  totals: { blows: 0, head: 0, blunt: 0, noSpeed: 0, damageBefore: 0, damageAfter: 0 },
  record(id: string, t: number, m: StrikeMotion | null, closing: number | null, part: PartTag | undefined, state: string, target: string): void {
    let e = this.log.get(id);
    if (!e) this.log.set(id, (e = []));
    e.push({
      t, speed: m?.speed ?? -1, rel: m?.rel ?? -1, root: m?.root ?? -1, peak: m?.peak ?? -1, closing: closing ?? NaN,
      part: part ?? "none", state, target,
    });
  },
  clearLog(): void {
    this.log.clear();
    for (const k of Object.keys(this.totals) as (keyof typeof this.totals)[]) this.totals[k] = 0;
  },
};

/** The damage factor for a closing speed (m/s); 1 when there is none */
export function closingFactor(closing: number | null): number {
  if (closing === null || !Number.isFinite(closing)) return 1;
  return Math.min(MAX_FACTOR, Math.max(MIN_FACTOR, 1 + DAMAGE_PER_MPS * closing));
}

/** Whether the unit strikes blunt */
export function strikesBlunt(unit: RuntimeUnit): boolean {
  return BLUNT_WEAPONS.has(getUnitVisual(unit.definition.id).weapon);
}

/**
 * What a blow from `attacker` that met `target` on `part` (touched: the swing swept through it) is scaled by, `closing` m/s apart. Counted
 * into the totals with `damage`, the blow's damage before.
 */
export function impactScale(attacker: RuntimeUnit, target: RuntimeUnit, part: PartTag, touched: boolean, closing: number | null, damage: number): ImpactScale {
  const head = touched && part === "head";
  let scale = closingFactor(closing);
  if (head) scale *= headMultiplier(getUnitVisual(target.definition.id).hat);
  const blunt = strikesBlunt(attacker);
  const push = blunt && closing !== null && Number.isFinite(closing) ? Math.min(MAX_BLUNT_PUSH, 1 + BLUNT_PUSH_PER_MPS * Math.max(0, closing)) : 1;
  const t = impact.totals;
  t.blows++;
  if (head) t.head++;
  if (blunt) t.blunt++;
  if (closing === null) t.noSpeed++;
  t.damageBefore += damage;
  t.damageAfter += damage * scale;
  return { damage: scale, push, head };
}
