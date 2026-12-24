export enum AttackType {
  Melee,
  Ranged,
  Siege,
  Support,
}

export enum TargetPriority {
  Nearest,
  LowestHealth,
  HighestCost,
}

export interface AttackProfile {
  id: string;
  type: AttackType;
  damage: number;
  cooldown: number;
  windup: number;
  knockback: number;
  splashRadius: number;
  projectileId?: string;
}

export interface AIProfile {
  id: string;
  targetPriority: TargetPriority;
  retargetInterval: number;
  aggression: number;
  formationBias: number;
  prefersRangedDistance: boolean;
}

export interface RagdollProfile {
  id: string;
  impactMultiplier: number;
  deathImpulseMultiplier: number;
  cleanupDelaySeconds: number;
}

export type ContactRole = "skirmisher" | "lineholder" | "charger" | "brute" | "colossus";

export interface CrowdPhysicsProfile {
  id: string;
  separationStrength: number;
  crowdResistance: number;
  shoveResponse: number;
  staggerResponse: number;
  braceAbsorption: number;
  pressureTransferScale: number;
  staggerThreshold: number;
  attackInterruptThreshold: number;
  downedSeconds: number;
  downedBlockRadiusScale: number;
  leanResponse: number;
  recoveryRate: number;
  balanceCapacity: number;
  pressureLoadedThreshold: number;
  compressionToppleScale: number;
  impactToppleScale: number;
  forwardToppleBias: number;
  pressureMovePenalty: number;
  recoveryMovePenalty: number;
  topplePitchStrength: number;
  toppleRollStrength: number;
  toppleCarry: number;
  toppleThreshold: number;
  launchThreshold: number;
  toppleSeconds: number;
  recoverySeconds: number;
}

export const ATTACK_PROFILES: AttackProfile[] = [
  { id: "melee.light", type: AttackType.Melee, damage: 22, cooldown: 1.0, windup: 0.15, knockback: 2.5, splashRadius: 0 },
  { id: "melee.medium", type: AttackType.Melee, damage: 35, cooldown: 1.3, windup: 0.2, knockback: 4, splashRadius: 0 },
  { id: "melee.heavy", type: AttackType.Melee, damage: 55, cooldown: 1.8, windup: 0.3, knockback: 6, splashRadius: 0.5 },
  { id: "ranged.light", type: AttackType.Ranged, damage: 24, cooldown: 1.1, windup: 0.2, knockback: 1.5, splashRadius: 0, projectileId: "projectile.arrow" },
  { id: "ranged.heavy", type: AttackType.Ranged, damage: 45, cooldown: 1.8, windup: 0.35, knockback: 3.5, splashRadius: 0, projectileId: "projectile.bolt" },
  { id: "throw.explosive", type: AttackType.Siege, damage: 60, cooldown: 2.2, windup: 0.45, knockback: 7, splashRadius: 2.2, projectileId: "projectile.bomb" },
  { id: "siege.catapult", type: AttackType.Siege, damage: 85, cooldown: 3.0, windup: 0.6, knockback: 9, splashRadius: 3, projectileId: "projectile.stone" },
  { id: "support.heal", type: AttackType.Support, damage: 0, cooldown: 2.0, windup: 0.2, knockback: 0, splashRadius: 0 },
  { id: "boss.legendary", type: AttackType.Melee, damage: 95, cooldown: 2.3, windup: 0.5, knockback: 11, splashRadius: 2 },
];

export const AI_PROFILES: AIProfile[] = [
  { id: "ai.rush", targetPriority: TargetPriority.Nearest, retargetInterval: 0.2, aggression: 1.1, formationBias: 0.1, prefersRangedDistance: false },
  { id: "ai.brace", targetPriority: TargetPriority.Nearest, retargetInterval: 0.25, aggression: 0.9, formationBias: 0.55, prefersRangedDistance: false },
  { id: "ai.ranged", targetPriority: TargetPriority.LowestHealth, retargetInterval: 0.18, aggression: 1, formationBias: 0.2, prefersRangedDistance: true },
  { id: "ai.boss", targetPriority: TargetPriority.HighestCost, retargetInterval: 0.15, aggression: 1.4, formationBias: 0, prefersRangedDistance: false },
  { id: "ai.support", targetPriority: TargetPriority.LowestHealth, retargetInterval: 0.2, aggression: 0.7, formationBias: 0.35, prefersRangedDistance: true },
];

export const RAGDOLL_PROFILES: RagdollProfile[] = [
  { id: "ragdoll.light", impactMultiplier: 1.2, deathImpulseMultiplier: 1.4, cleanupDelaySeconds: 90 },
  { id: "ragdoll.medium", impactMultiplier: 1.0, deathImpulseMultiplier: 1.2, cleanupDelaySeconds: 90 },
  { id: "ragdoll.heavy", impactMultiplier: 0.7, deathImpulseMultiplier: 0.9, cleanupDelaySeconds: 90 },
  { id: "ragdoll.boss", impactMultiplier: 0.45, deathImpulseMultiplier: 0.7, cleanupDelaySeconds: 90 },
];

export const CROWD_PHYSICS_PROFILES: CrowdPhysicsProfile[] = [
  {
    id: "crowd.light",
    separationStrength: 1.15,
    crowdResistance: 0.8,
    shoveResponse: 1.1,
    staggerResponse: 1.2,
    braceAbsorption: 0.08,
    pressureTransferScale: 0.34,
    staggerThreshold: 0.18,
    attackInterruptThreshold: 0.28,
    downedSeconds: 0.46,
    downedBlockRadiusScale: 0.78,
    leanResponse: 1.2,
    recoveryRate: 2.8,
    balanceCapacity: 0.92,
    pressureLoadedThreshold: 0.22,
    compressionToppleScale: 1.15,
    impactToppleScale: 1.18,
    forwardToppleBias: 1.22,
    pressureMovePenalty: 0.34,
    recoveryMovePenalty: 0.54,
    topplePitchStrength: 1.14,
    toppleRollStrength: 0.48,
    toppleCarry: 0.22,
    toppleThreshold: 0.42,
    launchThreshold: 0.82,
    toppleSeconds: 0.82,
    recoverySeconds: 0.55,
  },
  {
    id: "crowd.medium",
    separationStrength: 1.0,
    crowdResistance: 1.0,
    shoveResponse: 1.0,
    staggerResponse: 1.0,
    braceAbsorption: 0.18,
    pressureTransferScale: 0.28,
    staggerThreshold: 0.24,
    attackInterruptThreshold: 0.38,
    downedSeconds: 0.52,
    downedBlockRadiusScale: 0.86,
    leanResponse: 1.0,
    recoveryRate: 2.4,
    balanceCapacity: 1.05,
    pressureLoadedThreshold: 0.26,
    compressionToppleScale: 1.0,
    impactToppleScale: 1.05,
    forwardToppleBias: 1.18,
    pressureMovePenalty: 0.3,
    recoveryMovePenalty: 0.58,
    topplePitchStrength: 1.08,
    toppleRollStrength: 0.44,
    toppleCarry: 0.2,
    toppleThreshold: 0.58,
    launchThreshold: 1.0,
    toppleSeconds: 0.94,
    recoverySeconds: 0.62,
  },
  {
    id: "crowd.braced",
    separationStrength: 0.82,
    crowdResistance: 1.35,
    shoveResponse: 0.82,
    staggerResponse: 0.72,
    braceAbsorption: 0.42,
    pressureTransferScale: 0.16,
    staggerThreshold: 0.34,
    attackInterruptThreshold: 0.56,
    downedSeconds: 0.58,
    downedBlockRadiusScale: 0.94,
    leanResponse: 0.7,
    recoveryRate: 2.1,
    balanceCapacity: 1.36,
    pressureLoadedThreshold: 0.3,
    compressionToppleScale: 0.82,
    impactToppleScale: 0.9,
    forwardToppleBias: 1.08,
    pressureMovePenalty: 0.24,
    recoveryMovePenalty: 0.64,
    topplePitchStrength: 0.98,
    toppleRollStrength: 0.38,
    toppleCarry: 0.18,
    toppleThreshold: 0.74,
    launchThreshold: 1.16,
    toppleSeconds: 1.02,
    recoverySeconds: 0.72,
  },
  {
    id: "crowd.heavy",
    separationStrength: 0.74,
    crowdResistance: 1.65,
    shoveResponse: 0.72,
    staggerResponse: 0.62,
    braceAbsorption: 0.36,
    pressureTransferScale: 0.22,
    staggerThreshold: 0.4,
    attackInterruptThreshold: 0.62,
    downedSeconds: 0.64,
    downedBlockRadiusScale: 1.0,
    leanResponse: 0.68,
    recoveryRate: 1.8,
    balanceCapacity: 1.7,
    pressureLoadedThreshold: 0.34,
    compressionToppleScale: 0.74,
    impactToppleScale: 0.86,
    forwardToppleBias: 1.05,
    pressureMovePenalty: 0.22,
    recoveryMovePenalty: 0.68,
    topplePitchStrength: 0.92,
    toppleRollStrength: 0.34,
    toppleCarry: 0.16,
    toppleThreshold: 0.9,
    launchThreshold: 1.36,
    toppleSeconds: 1.08,
    recoverySeconds: 0.82,
  },
  {
    id: "crowd.boss",
    separationStrength: 0.58,
    crowdResistance: 2.35,
    shoveResponse: 0.55,
    staggerResponse: 0.45,
    braceAbsorption: 0.5,
    pressureTransferScale: 0.18,
    staggerThreshold: 0.52,
    attackInterruptThreshold: 0.78,
    downedSeconds: 0.72,
    downedBlockRadiusScale: 1.12,
    leanResponse: 0.55,
    recoveryRate: 1.45,
    balanceCapacity: 2.28,
    pressureLoadedThreshold: 0.42,
    compressionToppleScale: 0.62,
    impactToppleScale: 0.74,
    forwardToppleBias: 0.96,
    pressureMovePenalty: 0.16,
    recoveryMovePenalty: 0.78,
    topplePitchStrength: 0.84,
    toppleRollStrength: 0.28,
    toppleCarry: 0.12,
    toppleThreshold: 1.08,
    launchThreshold: 1.72,
    toppleSeconds: 1.18,
    recoverySeconds: 0.95,
  },
];

const attackMap = new Map(ATTACK_PROFILES.map((p) => [p.id, p]));
const aiMap = new Map(AI_PROFILES.map((p) => [p.id, p]));
const ragdollMap = new Map(RAGDOLL_PROFILES.map((p) => [p.id, p]));
const crowdMap = new Map(CROWD_PHYSICS_PROFILES.map((p) => [p.id, p]));

export function getAttackProfile(id: string): AttackProfile {
  return attackMap.get(id) ?? ATTACK_PROFILES[0];
}

export function getAIProfile(id: string): AIProfile {
  return aiMap.get(id) ?? AI_PROFILES[0];
}

export function getRagdollProfile(id: string): RagdollProfile {
  return ragdollMap.get(id) ?? RAGDOLL_PROFILES[0];
}

export function getCrowdPhysicsProfile(id: string): CrowdPhysicsProfile {
  return crowdMap.get(id) ?? CROWD_PHYSICS_PROFILES[1];
}

/**
 * ?physics=hits (physics/hits.ts, phase 2 of docs/physics-plan.md): the share of a blow or missile a shield takes off when it is the part struck,
 * by the unit's shield (unitVisuals ShieldType). Big boards stop nearly all of it, a buckler or a painter's palette half or less. A shield-tagged
 * part of a unit whose visual names no shield (a shield the unit's own dress builds) takes SHIELD_BLOCK_DEFAULT.
 */
export const SHIELD_BLOCK: Record<string, number> = {
  tower: 0.9,
  pavise: 0.9,
  scutum: 0.85,
  aspis: 0.8,
  kite: 0.8,
  slab: 0.8,
  heater: 0.75,
  round: 0.7,
  norse: 0.7,
  plank: 0.7,
  stiffy: 0.5,
  buckler: 0.5,
  palette: 0.4,
};
export const SHIELD_BLOCK_DEFAULT = 0.6;

/**
 * Missile armour that is no shield (kit audit S6, December 2026): a missile that strikes one of these men on one of .parts is cut by .block, as
 * a shield's block cuts it. The Hay Baler's bale before him (card: "absorb most projectiles"), the Blunderbuss's barrel round his chest ("absorbs
 * almost every projectile"), the boulder the Stoner cradles at his belly. Missiles only: a blow still lands on them as on any man.
 */
export const MISSILE_ARMOUR: Record<string, { parts: readonly string[]; block: number }> = {
  "farmer.hay_baler": { parts: ["torso", "leg"], block: 0.85 },
  "pirate.blunderbuss": { parts: ["torso"], block: 0.85 },
  "tribal.stoner": { parts: ["torso", "weapon"], block: 0.7 },
};

export function shieldBlock(shield: string | undefined): number {
  return (shield ? SHIELD_BLOCK[shield] : undefined) ?? SHIELD_BLOCK_DEFAULT;
}

/**
 * ?physics=full (physics/impact.ts, phase 4c): how much more a blow that the swing touched him on the head with does, by the struck man's
 * hat (unitVisuals HatType). A bare or cloth-covered head takes HEAD_MULTIPLIER_DEFAULT; a metal helm or a skull mask takes less.
 */
export const HEAD_MULTIPLIER: Record<string, number> = {
  helmet: 1.1, viking_helmet: 1.1, horned_helmet: 1.1, great_helm: 1.05, crusader_helm: 1.05, armet: 1.05, crested_helm: 1.1,
  hoplite_helm: 1.05, legion_helm: 1.1, samurai_helmet: 1.1, morion: 1.1, sallet: 1.1, plume_helmet: 1.1, modius: 1.1, flag_helmet: 1.1,
  boxer_headgear: 1.15, bull_head: 1.1, dragon_head: 1.1, beast_skull: 1.15, antler_skull: 1.15, bone_mask: 1.2,
};
export const HEAD_MULTIPLIER_DEFAULT = 1.3;

export function headMultiplier(hat: string | undefined): number {
  return (hat ? HEAD_MULTIPLIER[hat] : undefined) ?? HEAD_MULTIPLIER_DEFAULT;
}

/** ?physics=full (phase 4c): the weapons (unitVisuals WeaponType) that strike with weight rather than an edge or a point; fists among them */
export const BLUNT_WEAPONS: ReadonlySet<string> = new Set([
  "none", "club", "mace", "hammer", "frying_pan", "hay_bale", "stick", "tree_club", "boxing_glove", "staff", "bo_staff", "bone_staff",
  "nunchaku", "flail", "broom", "lute", "lockbox", "present_box",
]);
