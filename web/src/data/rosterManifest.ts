import { FactionId } from "./factionColors";

export type UnitArchetype =
  | "tiny_melee"
  | "light_melee"
  | "shield_melee"
  | "polearm_melee"
  | "heavy_melee"
  | "boss_melee"
  | "giant_melee"
  | "archer"
  | "gunner"
  | "shotgunner"
  | "rapid_ranged"
  | "thrower"
  | "artillery"
  | "support_heal"
  | "support_buff"
  | "special_magic"
  | "charge_melee"
  | "flying_melee"
  | "flying_ranged"
  | "summoner";

export type UnitSize = "tiny" | "small" | "medium" | "large" | "giant" | "colossal";

export type AbilityKind =
  | "lunge"
  | "teleport"
  | "spin_move"
  | "jump_charge"
  | "flying_hover"
  | "lightning_strike"
  | "shotgun_blast"
  | "rapid_fire"
  | "volley_fire"
  | "summon"
  | "push_force"
  | "pull_hook"
  | "freeze"
  | "fire_dot"
  | "poison"
  | "parry"
  | "charge_impact"
  | "leap_attack"
  | "revive"
  | "clone"
  | "fear"
  | "giant_slam";

export type UnitVisualPreset =
  | "default"
  | "iconic_zeus"
  | "iconic_thor"
  | "iconic_mammoth"
  | "iconic_scarecrow"
  | "iconic_reaper"
  | "iconic_quick_draw"
  | "iconic_chronomancer"
  | "iconic_dark_peasant"
  | "custom_dark_puppetmaster"
  | "iconic_super_peasant"
  | "iconic_hwacha"
  | "iconic_da_vinci_tank"
  | "iconic_legacy_tank"
  | "iconic_monkey_king"
  | "iconic_pirate_queen"
  | "secret_ballooner"
  | "secret_bomb_on_a_stick"
  | "secret_fan_bearer"
  | "secret_raptor"
  | "secret_teacher"
  | "secret_jester"
  | "secret_ball_n_chain"
  | "secret_chu_ko_nu"
  | "secret_executioner"
  | "secret_shouter"
  | "secret_taekwondo"
  | "secret_raptor_rider"
  | "secret_cheerleader"
  | "secret_cupid"
  | "secret_mace_spinner"
  | "secret_clams"
  | "secret_present_elf"
  | "secret_ice_mage"
  | "secret_infernal_whip"
  | "secret_bank_robbers"
  | "secret_witch"
  | "secret_banshee"
  | "secret_necromancer"
  | "secret_solar_architect"
  | "secret_wheelbarrow_dragon"
  | "secret_skeleton_giant"
  | "secret_bomb_cannon"
  | "secret_cavalry"
  | "secret_vlad"
  | "secret_gatling_gun"
  | "secret_blackbeard"
  | "secret_samurai_giant"
  | "secret_ullr"
  | "secret_lady_red_jade"
  | "secret_sensei"
  | "secret_shogun"
  | "secret_tree_giant"
  | "secret_artemis"
  | "secret_ice_giant";

export type UnitBehaviorPreset =
  | "default"
  | "iconic_zeus"
  | "iconic_thor"
  | "iconic_mammoth"
  | "iconic_scarecrow"
  | "iconic_reaper"
  | "iconic_quick_draw"
  | "iconic_chronomancer"
  | "iconic_dark_peasant"
  | "custom_dark_puppetmaster"
  | "iconic_super_peasant"
  | "iconic_hwacha"
  | "iconic_da_vinci_tank"
  | "iconic_legacy_tank"
  | "iconic_monkey_king"
  | "iconic_pirate_queen"
  | "secret_balloon_lift"
  | "secret_push_fan"
  | "secret_charge_beast"
  | "secret_duelist"
  | "secret_evasive_melee"
  | "secret_spin_flail"
  | "secret_burst_crossbow"
  | "secret_executioner"
  | "secret_shout_push"
  | "secret_jump_kicker"
  | "secret_mounted_charge"
  | "secret_cheerleader"
  | "secret_flying_archer"
  | "secret_mace_spinner"
  | "secret_clams"
  | "secret_present_spawn"
  | "secret_freeze_caster"
  | "secret_fire_whip"
  | "secret_bank_robbers"
  | "secret_witch"
  | "secret_banshee"
  | "secret_necromancer"
  | "secret_solar_blast"
  | "secret_dragon_cart"
  | "secret_giant_slam"
  | "secret_bomb_cannon"
  | "secret_vlad_hook"
  | "secret_gatling"
  | "secret_blackbeard"
  | "secret_ullr"
  | "secret_lady_red_jade"
  | "secret_sensei"
  | "secret_shogun"
  | "secret_artemis"
  | "secret_ice_giant";

export type CompositionPartRelation = "crew" | "mount" | "attachment";

export interface CompositionPartSpec {
  relation: CompositionPartRelation;
  label: string;
}

export interface RosterManifestEntry {
  id: string;
  displayName: string;
  faction: FactionId;
  cost: number;
  archetype: UnitArchetype;
  size?: UnitSize;
  abilities?: AbilityKind[];
  visualPreset?: UnitVisualPreset;
  behaviorPreset?: UnitBehaviorPreset;
  projectileHint?: string;
  weaponHint?: string;
  hatHint?: string;
  shieldHint?: string;
  specialHint?: string;
  summonUnitIds?: string[];
  summonCount?: number;
  maxActiveSummons?: number;
  summonLifetimeSeconds?: number;
  burstCount?: number;
  volleyCount?: number;
  controlStrength?: number;
  statusDurationSeconds?: number;
  cooldownMultiplier?: number;
  moveSpeedOverride?: number;
  engageRangeOverride?: number;
  /** A giant drawn bigger than its size class: the whole rig, its collision footprint and its reach are scaled together by this much (see unitDefinitions). */
  giantScale?: number;
  /** A body drawn longer and wider than its class's crowd circle (the Tank's hull): the circle alone is this much bigger, reach and health as they were */
  collisionScale?: number;
  healthMultiplier?: number;
  /** Scales the attack profile's damage for this unit (loop v2 stats: the wiki's weapon damage normalised to the clubber's). */
  damageMultiplier?: number;
  compositionParts?: CompositionPartSpec[];
  /** A Custom copy of another unit (its id): drawn, dressed and fitted as that unit, with its own price and stats (unitDefinitions lookId). */
  copyOf?: string;
  /** Never offered in the shop or the loop's roster: a man the battle makes (a rider who fights on when his mount falls, simulationSystem RIDER_SPLIT) */
  hidden?: boolean;
}

type FactionEntryInput = readonly [
  id: string,
  displayName: string,
  cost: number,
  archetype: UnitArchetype,
  options?: Omit<RosterManifestEntry, "id" | "displayName" | "cost" | "archetype" | "faction">,
];

function makeFaction(
  faction: FactionId,
  slug: string,
  entries: readonly FactionEntryInput[],
): RosterManifestEntry[] {
  return entries.map(([id, displayName, cost, archetype, options]) => ({
    id: `${slug}.${id}`,
    displayName,
    faction,
    cost,
    archetype,
    ...options,
  }));
}

const tribal = makeFaction(FactionId.Tribal, "tribal", [
  ["clubber", "Clubber", 55, "light_melee", { weaponHint: "club", healthMultiplier: 1.18 }],
  // Stats knobs (cost, healthMultiplier, damageMultiplier, cooldownMultiplier) are set by loop/scripts/stats.mjs from the TABS wiki, normalised to the clubber
  ["protector", "Protector", 80, "shield_melee", { shieldHint: "round", healthMultiplier: 0.539, damageMultiplier: 0.139, cooldownMultiplier: 0.58 }],
  ["spear_thrower", "Spear Thrower", 120, "archer", { projectileHint: "spear", weaponHint: "javelin", healthMultiplier: 0.467, damageMultiplier: 1.91, cooldownMultiplier: 3.64 }],
  ["stoner", "Stoner", 160, "thrower", { projectileHint: "stone", weaponHint: "stone", healthMultiplier: 0.292, damageMultiplier: 0.457, cooldownMultiplier: 2.27 }],
  ["bone_mage", "Bone Mage", 300, "special_magic", { weaponHint: "bone_staff", projectileHint: "leaves", healthMultiplier: 0.715, damageMultiplier: 1.5, cooldownMultiplier: 2.5 }],
  ["chieftain", "Chieftain", 800, "boss_melee", { weaponHint: "club", healthMultiplier: 0.148, damageMultiplier: 0.333, cooldownMultiplier: 0.13 }],
  // tabs_screenshot_01: a mammoth's back stands about three and a half men above the grass; at the colossal class's own size it stood two and three quarters
  ["mammoth", "Mammoth", 2200, "giant_melee", { size: "colossal", abilities: ["giant_slam", "charge_impact"], specialHint: "mammoth", visualPreset: "iconic_mammoth", collisionScale: 1.85, behaviorPreset: "iconic_mammoth", controlStrength: 1.6, cooldownMultiplier: 1.6, giantScale: 1.25, healthMultiplier: 0.116, damageMultiplier: 0.504 }],
]);

const farmer = makeFaction(FactionId.Farmer, "farmer", [
  ["halfling", "Halfling", 50, "tiny_melee", { weaponHint: "frying_pan", size: "tiny", healthMultiplier: 1.29, damageMultiplier: 0.371, cooldownMultiplier: 1.5 }],
  ["farmer", "Farmer", 80, "polearm_melee", { weaponHint: "pitchfork", hatHint: "straw_hat", healthMultiplier: 0.6, damageMultiplier: 0.42 }],
  ["hay_baler", "Hay Baler", 140, "shield_melee", { weaponHint: "hay_bale", hatHint: "straw_hat", size: "large", healthMultiplier: 0.34, damageMultiplier: 0.37, cooldownMultiplier: 0.29 }],
  ["potion_seller", "Potion Seller", 340, "thrower", { weaponHint: "potion", projectileHint: "bomb", healthMultiplier: 0.25, damageMultiplier: 0.04, cooldownMultiplier: 1.59 }],
  ["harvester", "Harvester", 500, "heavy_melee", { weaponHint: "scythe", healthMultiplier: 0.79, damageMultiplier: 0.403 }],
  ["wheelbarrow", "Wheelbarrow", 1700, "charge_melee", { specialHint: "cart", size: "large", abilities: ["charge_impact"], healthMultiplier: 0.49, collisionScale: 2, damageMultiplier: 0.772 }],
  ["scarecrow", "Scarecrow", 280, "summoner", { abilities: ["volley_fire"], projectileHint: "crow", specialHint: "scarecrow", visualPreset: "iconic_scarecrow", behaviorPreset: "iconic_scarecrow", volleyCount: 8, healthMultiplier: 0.403, damageMultiplier: 2.72, cooldownMultiplier: 5 }],
]);

const medieval = makeFaction(FactionId.Medieval, "medieval", [
  ["bard", "Bard", 60, "light_melee", { weaponHint: "lute", healthMultiplier: 2.76, damageMultiplier: 2.03 }],
  ["squire", "Squire", 100, "light_melee", { weaponHint: "sword", hatHint: "great_helm", healthMultiplier: 0.935, damageMultiplier: 0.987 }],
  ["archer", "Archer", 100, "archer", { weaponHint: "bow", healthMultiplier: 0.51, damageMultiplier: 1.94, cooldownMultiplier: 3.64 }],
  ["healer", "Healer", 170, "support_heal", { weaponHint: "staff", healthMultiplier: 0.199, damageMultiplier: 1 }],
  ["knight", "Knight", 790, "heavy_melee", { weaponHint: "sword", hatHint: "plume_helmet", shieldHint: "kite", healthMultiplier: 0.648, damageMultiplier: 0.4, cooldownMultiplier: 0.42 }],
  ["catapult", "Catapult", 1000, "artillery", { size: "large", projectileHint: "stone", specialHint: "catapult", healthMultiplier: 1.37, damageMultiplier: 0.383, cooldownMultiplier: 1.67 }],
  ["king", "King", 2600, "boss_melee", { weaponHint: "greatsword", hatHint: "crown", healthMultiplier: 0.453, cooldownMultiplier: 0.54, damageMultiplier: 0.737 }],
]);

const ancient = makeFaction(FactionId.Ancient, "ancient", [
  ["shield_bearer", "Shield Bearer", 100, "shield_melee", { weaponHint: "sword", shieldHint: "tower", healthMultiplier: 0.506, damageMultiplier: 0.236 }],
  ["sarissa", "Sarissa", 120, "polearm_melee", { weaponHint: "spear", healthMultiplier: 0.794, damageMultiplier: 0.274, cooldownMultiplier: 0.77 }],
  ["hoplite", "Hoplite", 230, "shield_melee", { weaponHint: "spear", shieldHint: "round", hatHint: "plume_helmet", healthMultiplier: 0.381, damageMultiplier: 0.31, cooldownMultiplier: 0.58 }],
  ["snake_archer", "Snake Archer", 300, "archer", { weaponHint: "bow", abilities: ["poison"], projectileHint: "arrow", healthMultiplier: 0.527, damageMultiplier: 1.29, cooldownMultiplier: 6.36 }],
  ["ballista", "Ballista", 1800, "artillery", { size: "large", projectileHint: "bolt", specialHint: "ballista", healthMultiplier: 0.467, damageMultiplier: 5.75, cooldownMultiplier: 1.67 }],
  ["minotaur", "Minotaur", 2800, "giant_melee", { size: "giant", abilities: ["charge_impact"], specialHint: "minotaur", healthMultiplier: 0.105, damageMultiplier: 0.299, cooldownMultiplier: 0.43 }],
  ["zeus", "Zeus", 3000, "special_magic", { abilities: ["lightning_strike"], weaponHint: "lightning_bolt", visualPreset: "iconic_zeus", behaviorPreset: "iconic_zeus", controlStrength: 1.45, cooldownMultiplier: 0.42, healthMultiplier: 0.329, damageMultiplier: 0.217 }],
]);

const viking = makeFaction(FactionId.Viking, "viking", [
  ["headbutter", "Headbutter", 90, "charge_melee", { abilities: ["charge_impact"], hatHint: "viking_helmet", healthMultiplier: 0.345, damageMultiplier: 0.0842, cooldownMultiplier: 0.42 }],
  ["ice_archer", "Ice Archer", 160, "archer", { weaponHint: "bow", abilities: ["freeze"], healthMultiplier: 0.45, cooldownMultiplier: 1.36 }],
  ["brawler", "Brawler", 220, "shield_melee", { weaponHint: "axe", shieldHint: "round", hatHint: "viking_helmet", healthMultiplier: 0.516, damageMultiplier: 0.468, cooldownMultiplier: 0.46, abilities: ["lunge"] }], // [S] 418 lunges on first contact (simulationSystem FIRST_LUNGE)
  ["berserker", "Berserker", 250, "charge_melee", { abilities: ["jump_charge", "spin_move"], weaponHint: "axe", hatHint: "horned_helmet", healthMultiplier: 0.334, damageMultiplier: 0.342, cooldownMultiplier: 0.42 }],
  ["valkyrie", "Valkyrie", 500, "flying_melee", { abilities: ["flying_hover"], weaponHint: "sword", shieldHint: "round", specialHint: "wings", healthMultiplier: 0.926, damageMultiplier: 1.72, cooldownMultiplier: 0.28 }],
  ["longship", "Longship", 1800, "charge_melee", { size: "large", weaponHint: "axe", specialHint: "longship", healthMultiplier: 0.355, damageMultiplier: 0.633 }],
  ["jarl", "Jarl", 1500, "boss_melee", { weaponHint: "greatsword", hatHint: "horned_helmet", healthMultiplier: 0.49, damageMultiplier: 0.58, cooldownMultiplier: 0.54 }],
]);

const dynasty = makeFaction(FactionId.Dynasty, "dynasty", [
  ["samurai", "Samurai", 200, "heavy_melee", { damageMultiplier: 0.8, healthMultiplier: 0.442, abilities: ["parry"], weaponHint: "katana", hatHint: "samurai_helmet" }],
  ["firework_archer", "Firework Archer", 180, "archer", { cooldownMultiplier: 3.64, damageMultiplier: 0.25, healthMultiplier: 0.41, projectileHint: "firework", weaponHint: "bow", hatHint: "conical_hat", abilities: ["fire_dot"] }],
  ["monk", "Monk", 250, "light_melee", { cooldownMultiplier: 0.6, damageMultiplier: 0.215, healthMultiplier: 2.34, moveSpeedOverride: 4.7, specialHint: "monk" }],
  ["ninja", "Ninja", 500, "rapid_ranged", { cooldownMultiplier: 0.36, damageMultiplier: 0.652, healthMultiplier: 0.859, abilities: ["teleport", "rapid_fire"], projectileHint: "shuriken", hatHint: "ninja_mask" }],
  ["dragon", "Dragon", 1000, "special_magic", { healthMultiplier: 0.709, abilities: ["fire_dot"], projectileHint: "fireball", specialHint: "dragon", damageMultiplier: 0.446 }],
  ["hwacha", "Hwacha", 1500, "artillery", { damageMultiplier: 1.16, healthMultiplier: 0.739, abilities: ["volley_fire"], projectileHint: "rocket_arrow", specialHint: "hwacha", size: "large", visualPreset: "iconic_hwacha", behaviorPreset: "iconic_hwacha", volleyCount: 14, cooldownMultiplier: 1.17, compositionParts: [{ relation: "crew", label: "rocketeer" }, { relation: "crew", label: "loader" }] }],
  // [S] 417 Monkey King Jump (card: "jump up a certain height when a Unit is in a reasonable distance"; audit 411 c.1): the Super Jump leap onto the man
  ["monkey_king", "Monkey King", 2000, "boss_melee", { damageMultiplier: 0.15, healthMultiplier: 0.159, abilities: ["clone", "jump_charge"], weaponHint: "bo_staff", visualPreset: "iconic_monkey_king", behaviorPreset: "iconic_monkey_king", summonCount: 2, maxActiveSummons: 4, summonLifetimeSeconds: 6.5, cooldownMultiplier: 0.18 }],
]);

const renaissance = makeFaction(FactionId.Renaissance, "renaissance", [
  ["painter", "Painter", 50, "light_melee", { weaponHint: "paintbrush", hatHint: "beret", healthMultiplier: 1.33, damageMultiplier: 0.241, cooldownMultiplier: 0.35 }],
  ["fencer", "Fencer", 150, "light_melee", { abilities: ["parry"], weaponHint: "rapier", hatHint: "plume_helmet", healthMultiplier: 0.892, damageMultiplier: 1.3 }],
  ["balloon_archer", "Balloon Archer", 200, "flying_ranged", { abilities: ["flying_hover"], weaponHint: "bow", specialHint: "balloon", healthMultiplier: 0.86, damageMultiplier: 0.553, cooldownMultiplier: 1.36 }],
  ["musketeer", "Musketeer", 250, "gunner", { weaponHint: "musket", hatHint: "plume_helmet", healthMultiplier: 0.54, cooldownMultiplier: 3.33 }],
  ["halberd", "Halberd", 400, "polearm_melee", { weaponHint: "halberd", hatHint: "helmet", healthMultiplier: 1.19, damageMultiplier: 0.58, cooldownMultiplier: 0.77 }],
  ["jouster", "Jouster", 1000, "charge_melee", { abilities: ["charge_impact"], weaponHint: "lance", specialHint: "horse", size: "large", healthMultiplier: 0.22, damageMultiplier: 0.468 }],
  ["da_vinci_tank", "Da Vinci Tank", 4000, "artillery", { abilities: ["rapid_fire"], specialHint: "tank", size: "large", projectileHint: "bolt", visualPreset: "iconic_da_vinci_tank", behaviorPreset: "iconic_da_vinci_tank", burstCount: 8, cooldownMultiplier: 1.59, compositionParts: [{ relation: "crew", label: "pilot" }], healthMultiplier: 8.46, damageMultiplier: 1.23 }],
]);

const pirate = makeFaction(FactionId.Pirate, "pirate", [
  ["flintlock", "Flintlock", 100, "gunner", { healthMultiplier: 1.11, damageMultiplier: 0.628, cooldownMultiplier: 1.39, weaponHint: "flintlock", hatHint: "tricorn" }],
  ["blunderbuss", "Blunderbuss", 160, "shotgunner", { healthMultiplier: 1.53, damageMultiplier: 0.22, cooldownMultiplier: 2.22, abilities: ["shotgun_blast"], weaponHint: "blunderbuss", hatHint: "tricorn" }],
  ["bomb_thrower", "Bomb Thrower", 250, "thrower", { healthMultiplier: 1.37, damageMultiplier: 0.17, cooldownMultiplier: 2.27, weaponHint: "bomb", projectileHint: "bomb" }],
  ["harpooner", "Harpooner", 300, "gunner", { healthMultiplier: 1.19, damageMultiplier: 0.331, abilities: ["pull_hook"], projectileHint: "spear", weaponHint: "harpoon" }],
  ["cannon", "Cannon", 1000, "artillery", { healthMultiplier: 0.834, damageMultiplier: 0.344, specialHint: "cannon", size: "large", projectileHint: "stone" }],
  ["captain", "Captain", 1500, "heavy_melee", { healthMultiplier: 0.67, damageMultiplier: 0.53, cooldownMultiplier: 0.28, weaponHint: "cutlass", hatHint: "captain_hat" }],
  ["pirate_queen", "Pirate Queen", 4500, "boss_melee", { healthMultiplier: 0.237, damageMultiplier: 0.331, weaponHint: "cutlass", hatHint: "pirate_hat", visualPreset: "iconic_pirate_queen", behaviorPreset: "iconic_pirate_queen", controlStrength: 1.38, cooldownMultiplier: 0.33 }],
]);

const spooky = makeFaction(FactionId.Spooky, "spooky", [
  ["skeleton_warrior", "Skeleton Warrior", 80, "light_melee", { weaponHint: "sword", healthMultiplier: 0.57 }],
  ["skeleton_archer", "Skeleton Archer", 95, "archer", { weaponHint: "bow", healthMultiplier: 0.691, damageMultiplier: 0.1, cooldownMultiplier: 2.27 }],
  ["candlehead", "Candlehead", 200, "special_magic", { abilities: ["fire_dot"], weaponHint: "torch", projectileHint: "spirit_fire", healthMultiplier: 0.24, damageMultiplier: 0.19, cooldownMultiplier: 1.12 }],
  ["vampire", "Vampire", 200, "flying_melee", { abilities: ["flying_hover", "leap_attack"], weaponHint: "dagger", healthMultiplier: 0.88, cooldownMultiplier: 1.39, damageMultiplier: 0.672 }],
  ["pumpkin_catapult", "Pumpkin Catapult", 1000, "artillery", { specialHint: "catapult", projectileHint: "pumpkin", size: "large", healthMultiplier: 1.54, damageMultiplier: 0.428, cooldownMultiplier: 1.67 }],
  ["swordcaster", "Swordcaster", 1000, "special_magic", { weaponHint: "sword", projectileHint: "sword", healthMultiplier: 0.437, damageMultiplier: 0.729 }],
  ["reaper", "Reaper", 2500, "boss_melee", { abilities: ["fear"], engageRangeOverride: 3, weaponHint: "scythe", size: "giant", visualPreset: "iconic_reaper", behaviorPreset: "iconic_reaper", controlStrength: 1.75, healthMultiplier: 0.126, damageMultiplier: 0.511, cooldownMultiplier: 0.54 }],
]);

const wildWest = makeFaction(FactionId.WildWest, "wild_west", [
  ["dynamite_thrower", "Dynamite Thrower", 100, "thrower", { healthMultiplier: 1.93, damageMultiplier: 0.282, cooldownMultiplier: 22.5, weaponHint: "bomb", projectileHint: "bomb" }],
  ["miner", "Miner", 200, "heavy_melee", { healthMultiplier: 0.627, damageMultiplier: 0.337, cooldownMultiplier: 1.94, weaponHint: "hammer", hatHint: "hood" }],
  ["cactus", "Cactus", 400, "heavy_melee", { healthMultiplier: 0.374, damageMultiplier: 0.0584, cooldownMultiplier: 0.69, specialHint: "cactus", size: "large" }],
  ["gunslinger", "Gunslinger", 650, "rapid_ranged", { healthMultiplier: 0.14, damageMultiplier: 0.71, cooldownMultiplier: 5.45, abilities: ["rapid_fire"], weaponHint: "flintlock", hatHint: "bandana" }],
  ["lasso", "Lasso", 740, "charge_melee", { healthMultiplier: 0.546, abilities: ["pull_hook", "charge_impact"], collisionScale: 2.2, specialHint: "horse", weaponHint: "spear", damageMultiplier: 0.791 }],
  ["deadeye", "Deadeye", 900, "gunner", { healthMultiplier: 0.153, damageMultiplier: 3.85, cooldownMultiplier: 1.39, weaponHint: "musket", hatHint: "bandana", engageRangeOverride: 16 }],
  ["quick_draw", "Quick Draw", 1200, "rapid_ranged", { abilities: ["rapid_fire"], weaponHint: "flintlock", hatHint: "captain_hat", visualPreset: "iconic_quick_draw", behaviorPreset: "iconic_quick_draw", burstCount: 6, healthMultiplier: 0.261, damageMultiplier: 2.35, cooldownMultiplier: 0.09 }],
]);

const legacy = makeFaction(FactionId.Legacy, "legacy", [
  ["peasant", "Peasant", 30, "tiny_melee", { size: "tiny", damageMultiplier: 0.281, cooldownMultiplier: 0.75, healthMultiplier: 1.13 }],
  ["banner_bearer", "Banner Bearer", 25, "polearm_melee", { weaponHint: "staff", healthMultiplier: 1.59, damageMultiplier: 0.63, cooldownMultiplier: 2.31 }],
  ["poacher", "Poacher", 120, "archer", { weaponHint: "bow", projectileHint: "small_arrow", healthMultiplier: 0.386, damageMultiplier: 0.51 }],
  ["blowdarter", "Blowdarter", 220, "rapid_ranged", { abilities: ["poison", "rapid_fire"], weaponHint: "staff", projectileHint: "blowdart", healthMultiplier: 0.265, damageMultiplier: 0.0621, cooldownMultiplier: 0.82 }],
  ["pike", "Pike", 300, "polearm_melee", { weaponHint: "spear", engageRangeOverride: 3.1, healthMultiplier: 0.387, damageMultiplier: 2.25 }],
  ["barrel_roller", "Barrel Roller", 200, "thrower", { weaponHint: "bomb", projectileHint: "barrel", engageRangeOverride: 1.6, size: "large", healthMultiplier: 0.271, damageMultiplier: 3.7, cooldownMultiplier: 0.34 }],
  ["boxer", "Boxer", 450, "tiny_melee", { size: "tiny", healthMultiplier: 3.33, cooldownMultiplier: 0.6, damageMultiplier: 2.44 }],
  ["flag_bearer", "Flag Bearer", 110, "polearm_melee", { weaponHint: "staff", healthMultiplier: 0.641, damageMultiplier: 0.63, cooldownMultiplier: 2.31 }],
  // kit audit (user 2026-12-18): TABS's melee Pharaoh, sickle and flail, his kneel on its own clock (simulationSystem PHARAOH_KNEEL); refitted at 750
  ["pharaoh", "Pharaoh", 750, "heavy_melee", { hatHint: "pharaoh", weaponHint: "mace", healthMultiplier: 0.717, damageMultiplier: 1.43 }],
  // The Wizard (kit audit, user 2026-12-18: the Custom Wizard of that day takes his place): a grey-bearded wizard in a pointed cap with a sword in
  // his right hand and a crystal-headed staff in his left. His sword knocks back every man in its sweep; raising his staff bursts a knot of the
  // enemy out of its reach, or sends TABS's spinning burst at a man alone (simulationSystem WIZARD_BLAST, WIZARD_CLEAVE). Kept at 1,200, his
  // health and damage fitted at it (loop/scripts/balance/fit.mjs)
  ["wizard", "Wizard", 1200, "heavy_melee", { weaponHint: "sword", hatHint: "wizard_hat", healthMultiplier: 0.45, damageMultiplier: 0.45 }],
  ["chariot", "Chariot", 1800, "charge_melee", { abilities: ["charge_impact"], specialHint: "horse", size: "large", healthMultiplier: 0.204, collisionScale: 3.1, damageMultiplier: 0.656 }],
  ["thor", "Thor", 4000, "special_magic", { abilities: ["lightning_strike"], weaponHint: "lightning_bolt", visualPreset: "iconic_thor", behaviorPreset: "iconic_thor", controlStrength: 1.35, cooldownMultiplier: 0.56, healthMultiplier: 0.239, damageMultiplier: 1.04 }],
  // kit audit (user 2026-12-18): TABS's Tank drives in, rams through and bashes with its barrel, no shelling from afar (simulationSystem TANK_RAM,
  // TANK_BASH); a toy battle tank in its wood design; refitted at its price
  ["tank", "Tank", 10000, "giant_melee", { specialHint: "tank", size: "colossal", collisionScale: 1.9, visualPreset: "iconic_legacy_tank", behaviorPreset: "iconic_legacy_tank", healthMultiplier: 0.115, compositionParts: [{ relation: "crew", label: "driver" }, { relation: "crew", label: "gunner" }], damageMultiplier: 0.357 }],
  ["super_boxer", "Super Boxer", 7000, "boss_melee", { moveSpeedOverride: 5.2, size: "large", healthMultiplier: 0.651, damageMultiplier: 1.31, cooldownMultiplier: 0.05 }],
  // [S] our own kit since 2026-12-11 (combat/darkPeasant.ts DARK_KIT, after the TABS wiki's description): two magic hands that grab, throw, slam and fling,
  // guard him from missiles and blast away whoever closes; his bolts burst. Numbers reset to a starting point for loop/scripts/balance to fit
  ["dark_peasant", "Dark Peasant", 6000, "special_magic", { abilities: [], size: "giant", visualPreset: "iconic_dark_peasant", behaviorPreset: "iconic_dark_peasant", healthMultiplier: 0.127, damageMultiplier: 0.469, cooldownMultiplier: 1 }],
  ["super_peasant", "Super Peasant", 8000, "boss_melee", { abilities: ["flying_hover", "charge_impact"], size: "giant", moveSpeedOverride: 7.1, visualPreset: "iconic_super_peasant", behaviorPreset: "iconic_super_peasant", controlStrength: 2.05, cooldownMultiplier: 0.04, healthMultiplier: 0.0702, damageMultiplier: 1.31 }],
]);

const good = makeFaction(FactionId.Good, "good", [
  ["devout_gauntlet", "Devout Gauntlet", 200, "light_melee", { weaponHint: "mace", healthMultiplier: 1.5, damageMultiplier: 2.02 }],
  ["celestial_aegis", "Celestial Aegis", 300, "shield_melee", { shieldHint: "tower", weaponHint: "sword", healthMultiplier: 0.283, damageMultiplier: 1.89 }],
  ["radiant_glaive", "Radiant Glaive", 500, "polearm_melee", { weaponHint: "halberd", healthMultiplier: 0.33, damageMultiplier: 0.512, cooldownMultiplier: 0.48 }],
  ["righteous_paladin", "Righteous Paladin", 800, "heavy_melee", { weaponHint: "greatsword", shieldHint: "kite", healthMultiplier: 0.609, damageMultiplier: 0.354, cooldownMultiplier: 0.56 }],
  ["divine_arbiter", "Divine Arbiter", 1000, "special_magic", { abilities: ["lightning_strike"], weaponHint: "lightning_bolt", healthMultiplier: 0.05, cooldownMultiplier: 1.53 }],
  ["sacred_elephant", "Sacred Elephant", 2000, "giant_melee", { size: "colossal", abilities: ["giant_slam"], specialHint: "mammoth", healthMultiplier: 0.0858, collisionScale: 1.8, damageMultiplier: 0.536 }],
  ["chronomancer", "Chronomancer", 3000, "special_magic", { abilities: ["push_force", "freeze"], weaponHint: "staff", visualPreset: "iconic_chronomancer", behaviorPreset: "iconic_chronomancer", controlStrength: 1.45, statusDurationSeconds: 3.8, cooldownMultiplier: 0.27, healthMultiplier: 0.331, damageMultiplier: 0.323 }],
]);

const evil = makeFaction(FactionId.Evil, "evil", [
  ["shadow_walker", "Shadow Walker", 200, "light_melee", { abilities: ["teleport"], weaponHint: "dagger", healthMultiplier: 1.95, damageMultiplier: 1.23, cooldownMultiplier: 1.5 }],
  ["exiled_sentinel", "Exiled Sentinel", 300, "shield_melee", { shieldHint: "tower", weaponHint: "sword", healthMultiplier: 1.86, damageMultiplier: 0.38, cooldownMultiplier: 0.77 }],
  // [S] 493 (c.1, card range 4.5): close in to spray claw fire (simulationSystem MECHANIC_FIRE), not lob bombs from 6 m
  ["mad_mechanic", "Mad Mechanic", 500, "thrower", { weaponHint: "hammer", projectileHint: "bomb", engageRangeOverride: 4.5,healthMultiplier: 0.286, damageMultiplier: 0.163, cooldownMultiplier: 0.45 }],
  // [S] 493 (c.1, card Weapons "Void Cultist Mace": Bludgeon - Melee, range 2, cooldown 2 s): he walks in and clubs with the spiked mace
  // (heavy_melee, mace), not a caster firing spears from 7.8 m; the summon (c.2) stays for now
  // [S] 494 (c.2): no summon; his Sword Implosion pulls the enemies round him into one point (simulationSystem CULTIST_IMPLOSION)
  ["void_cultist", "Void Cultist", 800, "heavy_melee", { abilities: [], weaponHint: "mace", healthMultiplier: 0.76, damageMultiplier: 0.43, cooldownMultiplier: 0.56 }],
  ["tempest_lich", "Tempest Lich", 1000, "special_magic", { abilities: ["lightning_strike", "push_force"], weaponHint: "staff", healthMultiplier: 0.0265, damageMultiplier: 0.902, cooldownMultiplier: 3.33 }],
  ["death_bringer", "Death Bringer", 2000, "boss_melee", { weaponHint: "greatsword", abilities: [], healthMultiplier: 0.39, damageMultiplier: 0.37, cooldownMultiplier: 0.22 }],
  // [S] 492 (c.1, card Weapons "Void Monarch Sword": Sword - Melee, range 2.5, explosion radius 2): a melee swordsman whose blows burst in a radius-2
  // splash (boss.legendary), not a caster firing darts
  // [S] 493 (c.1): no summon (the card has none; custom.void_monarch keeps his); each blow bursts pink (simulationSystem MONARCH_BURST)
  // [S] 494 (a.1, card Size 1.10x): no giant size class; he stands a little over a man (custom.void_monarch keeps his)
  ["void_monarch", "Void Monarch", 3000, "boss_melee", { abilities: [], weaponHint: "sword", healthMultiplier: 0.431, damageMultiplier: 0.4, cooldownMultiplier: 0.43 }],
]);

// Our own versions of units, kept as they were before the TABS-fidelity loop reworked the originals. The loop never audits this faction
// (loop/scripts/lib/roster.mjs skips it), so give these units their own preset names and id-keyed visuals instead of sharing the originals'.
// A copy meant to stay the original's unit at other numbers (copyOf) shares them on purpose, and changes with it.
const custom = makeFaction(FactionId.Custom, "custom", [
  // The Dark Puppetmaster (2026-12-11; the Dark Peasant's wood puppeteer, which the new Dark Peasant gave up): a summoner boss who lets his
  // Shadow Puppets off their strings and pulls the enemy in on his own (behavior custom_dark_puppetmaster, the pre-loop Dark Peasant's summon-and-pull).
  // Placeholder numbers until loop/scripts/balance fits them; at most six puppets stand at once, each for 12 s
  ["dark_puppetmaster", "Dark Puppetmaster", 5550, "summoner", { abilities: ["summon", "fear"], summonUnitIds: ["custom.shadow_puppet"], summonCount: 2, maxActiveSummons: 4, summonLifetimeSeconds: 12, size: "giant", visualPreset: "custom_dark_puppetmaster", behaviorPreset: "custom_dark_puppetmaster", controlStrength: 2.7, statusDurationSeconds: 3.4, cooldownMultiplier: 0.7, healthMultiplier: 0.0917, damageMultiplier: 0.168 }],
  // His Shadow Puppet: a little horned ink imp cut loose from its strings; also sold on its own
  ["shadow_puppet", "Shadow Puppet", 100, "light_melee", { size: "small", weaponHint: "none", healthMultiplier: 0.824, damageMultiplier: 0.824 }],
  // Void Monarch before the loop, named Void Sovereign (2026-12-10): a staff-carrying giant who summons shadow walkers and causes fear. At most
  // two walkers of his stand at once (user, 2026-12-12; uncapped he summoned all battle, and a long fight left hundreds of their bodies on the field).
  // His own damage is set so his bolts and his walkers land about equal damage over a fight (loop/scripts/balance/summon-share.mjs: 0.95 with two)
  ["void_monarch", "Void Sovereign", 4000, "special_magic", { abilities: ["summon", "fear"], weaponHint: "staff", size: "giant", summonUnitIds: ["evil.shadow_walker"], summonCount: 2, maxActiveSummons: 2, damageMultiplier: 0.95, healthMultiplier: 0.484 }],
  // The two units the game once sold at its top price, 9,999,999, kept at it with their old health and damage (user, 2026-12-17): the Super Peasant
  // and the Dark Peasant before the balance pass of e639d33a. Each is a copy of the Legacy unit (copyOf), so it looks and fights as that one does;
  // only his price and stats are the old ones. The Dark Peasant copy has the new hands kit (the old summon-and-pull is the Dark Puppetmaster's), so its
  // old cooldown, which paced the summons, is not restored
  ["super_peasant", "Super Peasant", 9999999, "boss_melee", { copyOf: "legacy.super_peasant", abilities: ["flying_hover", "charge_impact"], size: "giant", moveSpeedOverride: 7.1, visualPreset: "iconic_super_peasant", behaviorPreset: "iconic_super_peasant", controlStrength: 2.05, cooldownMultiplier: 0.04, healthMultiplier: 0.005, damageMultiplier: 115.79 }],
  ["dark_peasant", "Dark Peasant", 9999999, "special_magic", { copyOf: "legacy.dark_peasant", abilities: [], size: "giant", visualPreset: "iconic_dark_peasant", behaviorPreset: "iconic_dark_peasant", healthMultiplier: 0.08, damageMultiplier: 0.64, cooldownMultiplier: 1 }],
]);

const secret = makeFaction(FactionId.Secret, "secret", [
  ["ballooner", "Ballooner", 120, "flying_melee", { abilities: ["flying_hover", "pull_hook"], specialHint: "balloon", visualPreset: "secret_ballooner", behaviorPreset: "secret_balloon_lift", controlStrength: 1.3, statusDurationSeconds: 2.2, damageMultiplier: 0.0326, cooldownMultiplier: 0.56, healthMultiplier: 0.819 }],
  // [S] 503 (c.1) he walks in to his pole's reach (card range 3) and smacks with the bomb (simulationSystem BOMB_SMACK)
  ["bomb_on_a_stick", "Bomb on a Stick", 150, "thrower", { engageRangeOverride: 2.6, weaponHint: "bomb", projectileHint: "bomb", visualPreset: "secret_bomb_on_a_stick", healthMultiplier: 0.253, damageMultiplier: 0.415, cooldownMultiplier: 0.23 }],
  ["fan_bearer", "Fan Bearer", 200, "special_magic", { abilities: ["push_force"], weaponHint: "staff", visualPreset: "secret_fan_bearer", behaviorPreset: "secret_push_fan", controlStrength: 1.5, healthMultiplier: 0.19, damageMultiplier: 0.00064, cooldownMultiplier: 0.11 }],
  ["raptor", "Raptor", 300, "charge_melee", { abilities: ["charge_impact"], size: "large", visualPreset: "secret_raptor", behaviorPreset: "secret_charge_beast", controlStrength: 1.15, healthMultiplier: 0.237, damageMultiplier: 0.741 }],
  ["the_teacher", "The Teacher", 200, "heavy_melee", { abilities: ["parry"], weaponHint: "katana", visualPreset: "secret_teacher", behaviorPreset: "secret_duelist", cooldownMultiplier: 0.82, healthMultiplier: 0.28, damageMultiplier: 0.509 }],
  ["jester", "Jester", 300, "light_melee", { moveSpeedOverride: 5.1, weaponHint: "dagger", visualPreset: "secret_jester", behaviorPreset: "secret_evasive_melee", cooldownMultiplier: 1.25, healthMultiplier: 0.328, damageMultiplier: 3.64 }],
  ["ball_n_chain", "Ball 'n' Chain", 350, "heavy_melee", { weaponHint: "mace", visualPreset: "secret_ball_n_chain", behaviorPreset: "secret_spin_flail", controlStrength: 1.1, healthMultiplier: 0.65, damageMultiplier: 0.65 }],
  ["chu_ko_nu", "Chu Ko Nu", 350, "rapid_ranged", { abilities: ["rapid_fire"], weaponHint: "crossbow", projectileHint: "bolt", visualPreset: "secret_chu_ko_nu", behaviorPreset: "secret_burst_crossbow", burstCount: 6, damageMultiplier: 7.97, engageRangeOverride: 18, cooldownMultiplier: 5.45, healthMultiplier: 1.06 }],
  ["executioner", "Executioner", 500, "heavy_melee", { weaponHint: "axe", size: "large", visualPreset: "secret_executioner", behaviorPreset: "secret_executioner", controlStrength: 1.15, healthMultiplier: 0.339, damageMultiplier: 0.571, cooldownMultiplier: 0.56 }],
  ["shouter", "Shouter", 400, "special_magic", { abilities: ["push_force"], weaponHint: "staff", visualPreset: "secret_shouter", behaviorPreset: "secret_shout_push", controlStrength: 2.1, healthMultiplier: 0.54, damageMultiplier: 0.08, cooldownMultiplier: 0.33 }],
  ["taekwondo", "Taekwondo", 400, "charge_melee", { abilities: ["jump_charge"], moveSpeedOverride: 5.4, visualPreset: "secret_taekwondo", behaviorPreset: "secret_jump_kicker", cooldownMultiplier: 0.42, healthMultiplier: 0.419, damageMultiplier: 0.16 }],
  ["raptor_rider", "Raptor Rider", 850, "charge_melee", { abilities: ["charge_impact"], size: "large", specialHint: "horse", visualPreset: "secret_raptor_rider", behaviorPreset: "secret_mounted_charge", controlStrength: 1.25, healthMultiplier: 0.205, compositionParts: [{ relation: "mount", label: "raptor" }, { relation: "crew", label: "rider" }] }],
  ["cheerleader", "Cheerleader", 200, "support_buff", { weaponHint: "staff", visualPreset: "secret_cheerleader", behaviorPreset: "secret_cheerleader", cooldownMultiplier: 0.8, healthMultiplier: 0.0258, damageMultiplier: 1 }],
  ["cupid", "Cupid", 500, "flying_ranged", { abilities: ["flying_hover"], weaponHint: "bow", specialHint: "wings", visualPreset: "secret_cupid", behaviorPreset: "secret_flying_archer", volleyCount: 2, cooldownMultiplier: 0.85, healthMultiplier: 0.495, damageMultiplier: 0.303 }],
  // damageMultiplier 0.1 -> 0.08 by hand (2026-12-10, docs/physics-phase4.md "Balance after the finer run"): under ?physics=full it won 10 of 12
  // cost-matched fights against 7 under off; at 0.08 it wins 8. A stats.mjs rerun would put the wiki ratio back
  ["mace_spinner", "Mace Spinner", 500, "heavy_melee", { abilities: ["spin_move"], weaponHint: "mace", visualPreset: "secret_mace_spinner", behaviorPreset: "secret_mace_spinner", controlStrength: 1.35, healthMultiplier: 1.18, damageMultiplier: 0.08, cooldownMultiplier: 0.28 }],
  ["clams", "CLAMS", 95, "summoner", { abilities: ["summon"], summonUnitIds: ["farmer.halfling"], summonCount: 3, specialHint: "cannon", size: "large", visualPreset: "secret_clams", behaviorPreset: "secret_clams", cooldownMultiplier: 3.33, healthMultiplier: 0.427, damageMultiplier: 0.71, compositionParts: [{ relation: "attachment", label: "clam shell" }, { relation: "crew", label: "bomb diver" }] }],
  ["present_elf", "Present Elf", 220, "summoner", { abilities: ["summon"], summonUnitIds: ["legacy.peasant", "farmer.halfling", "medieval.squire"], summonCount: 2, weaponHint: "staff", visualPreset: "secret_present_elf", behaviorPreset: "secret_present_spawn", cooldownMultiplier: 4.17, healthMultiplier: 0.22, damageMultiplier: 1 }],
  ["ice_mage", "Ice Mage", 650, "special_magic", { abilities: ["freeze"], weaponHint: "staff", projectileHint: "bolt", visualPreset: "secret_ice_mage", behaviorPreset: "secret_freeze_caster", statusDurationSeconds: 3.4, healthMultiplier: 0.265, damageMultiplier: 0.422, cooldownMultiplier: 0.28 }],
  ["infernal_whip", "Infernal Whip", 800, "special_magic", { abilities: ["fire_dot"], weaponHint: "torch", visualPreset: "secret_infernal_whip", behaviorPreset: "secret_fire_whip", statusDurationSeconds: 2.8, healthMultiplier: 0.349, damageMultiplier: 0.28 }],
  ["bank_robbers", "Bank Robbers", 850, "rapid_ranged", { abilities: ["rapid_fire"], weaponHint: "flintlock", visualPreset: "secret_bank_robbers", behaviorPreset: "secret_bank_robbers", burstCount: 4, cooldownMultiplier: 0.78, healthMultiplier: 0.972, compositionParts: [{ relation: "attachment", label: "safe" }, { relation: "crew", label: "lead robber" }, { relation: "crew", label: "flank robber" }], damageMultiplier: 1.28 }],
  ["witch", "Witch", 1000, "summoner", { abilities: ["clone"], summonCount: 2, maxActiveSummons: 2, summonLifetimeSeconds: 8, weaponHint: "staff", hatHint: "hood", visualPreset: "secret_witch", behaviorPreset: "secret_witch", cooldownMultiplier: 0.72, healthMultiplier: 0.109, damageMultiplier: 0.605 }],
  ["banshee", "Banshee", 1100, "flying_melee", { engageRangeOverride: 8, abilities: ["flying_hover", "fear"], specialHint: "wings", visualPreset: "secret_banshee", behaviorPreset: "secret_banshee", controlStrength: 1.3, healthMultiplier: 0.828, damageMultiplier: 2.37 }],
  ["necromancer", "Necromancer", 1200, "summoner", { abilities: ["revive", "summon"], summonUnitIds: ["spooky.skeleton_warrior"], summonCount: 2, weaponHint: "bone_staff", visualPreset: "secret_necromancer", behaviorPreset: "secret_necromancer", cooldownMultiplier: 0.56, healthMultiplier: 0.0504, damageMultiplier: 2.04 }],
  ["solar_architect", "Solar Architect", 1200, "special_magic", { abilities: ["lightning_strike"], weaponHint: "staff", visualPreset: "secret_solar_architect", behaviorPreset: "secret_solar_blast", controlStrength: 1.2, healthMultiplier: 0.286, damageMultiplier: 0.135 }],
  ["wheelbarrow_dragon", "Wheelbarrow Dragon", 1400, "charge_melee", { engageRangeOverride: 5, abilities: ["fire_dot"], size: "large", specialHint: "cart", visualPreset: "secret_wheelbarrow_dragon", behaviorPreset: "secret_dragon_cart", controlStrength: 1.2, compositionParts: [{ relation: "attachment", label: "wheelbarrow cart" }, { relation: "crew", label: "driver" }, { relation: "mount", label: "dragon head" }], healthMultiplier: 0.3, damageMultiplier: 0.39 }],
  ["skeleton_giant", "Skeleton Giant", 1700, "giant_melee", { size: "colossal", abilities: ["giant_slam"], visualPreset: "secret_skeleton_giant", behaviorPreset: "secret_giant_slam", controlStrength: 1.4, healthMultiplier: 0.14, damageMultiplier: 0.167, cooldownMultiplier: 0.43 }],
  ["bomb_cannon", "Bomb Cannon", 1500, "artillery", { projectileHint: "bomb", specialHint: "cannon", size: "large", visualPreset: "secret_bomb_cannon", behaviorPreset: "secret_bomb_cannon", volleyCount: 2, compositionParts: [{ relation: "crew", label: "gunner" }], healthMultiplier: 2.79, damageMultiplier: 1.12 }],
  ["cavalry", "Cavalry", 1800, "charge_melee", { abilities: ["charge_impact"], specialHint: "horse", size: "large", weaponHint: "lance", visualPreset: "secret_cavalry", behaviorPreset: "secret_mounted_charge", controlStrength: 1.35, compositionParts: [{ relation: "mount", label: "horse" }, { relation: "crew", label: "rider" }], healthMultiplier: 0.304, damageMultiplier: 0.952 }],
  ["vlad", "Vlad", 1800, "heavy_melee", { abilities: ["pull_hook"], weaponHint: "spear", size: "large", visualPreset: "secret_vlad", behaviorPreset: "secret_vlad_hook", controlStrength: 1.7, healthMultiplier: 0.38, damageMultiplier: 0.76, cooldownMultiplier: 0.28 }],
  ["gatling_gun", "Gatling Gun", 2000, "rapid_ranged", { abilities: ["rapid_fire"], specialHint: "cannon", projectileHint: "bolt", size: "large", visualPreset: "secret_gatling_gun", behaviorPreset: "secret_gatling", burstCount: 8, cooldownMultiplier: 0.45, compositionParts: [{ relation: "crew", label: "crank gunner" }], healthMultiplier: 1.51, damageMultiplier: 2.41 }],
  ["blackbeard", "Blackbeard", 4500, "boss_melee", { engageRangeOverride: 3, weaponHint: "cutlass", hatHint: "captain_hat", visualPreset: "secret_blackbeard", behaviorPreset: "secret_blackbeard", controlStrength: 1.7, healthMultiplier: 0.209, damageMultiplier: 0.373, cooldownMultiplier: 0.65 }],
  ["samurai_giant", "Samurai Giant", 3000, "giant_melee", { size: "colossal", weaponHint: "katana", abilities: ["giant_slam"], visualPreset: "secret_samurai_giant", behaviorPreset: "secret_giant_slam", controlStrength: 1.4, healthMultiplier: 0.0781, damageMultiplier: 0.538 }],
  ["ullr", "Ullr", 3000, "archer", { weaponHint: "bow", abilities: ["freeze"], engageRangeOverride: 15, visualPreset: "secret_ullr", behaviorPreset: "secret_ullr", volleyCount: 3, statusDurationSeconds: 2.8, healthMultiplier: 0.655, cooldownMultiplier: 1.82, damageMultiplier: 1.42 }],
  ["lady_red_jade", "Lady Red Jade", 3500, "boss_melee", { abilities: ["jump_charge"], weaponHint: "sword", visualPreset: "secret_lady_red_jade", behaviorPreset: "secret_lady_red_jade", cooldownMultiplier: 0.33, healthMultiplier: 0.379, damageMultiplier: 0.672 }],
  ["sensei", "Sensei", 3500, "rapid_ranged", { abilities: ["rapid_fire"], projectileHint: "shuriken", hatHint: "conical_hat", visualPreset: "secret_sensei", behaviorPreset: "secret_sensei", burstCount: 7, cooldownMultiplier: 0.11, healthMultiplier: 0.16, damageMultiplier: 1.15 }],
  ["shogun", "Shogun", 3500, "boss_melee", { abilities: ["parry"], weaponHint: "katana", hatHint: "samurai_helmet", visualPreset: "secret_shogun", behaviorPreset: "secret_shogun", cooldownMultiplier: 0.15, healthMultiplier: 0.207, damageMultiplier: 1.49 }],
  ["tree_giant", "Tree Giant", 7000, "giant_melee", { size: "colossal", abilities: ["giant_slam"], specialHint: "mammoth", visualPreset: "secret_tree_giant", behaviorPreset: "secret_giant_slam", controlStrength: 1.6, healthMultiplier: 0.0469, damageMultiplier: 0.506, cooldownMultiplier: 0.43 }],
  ["artemis", "Artemis", 5500, "special_magic", { abilities: ["volley_fire"], projectileHint: "arrow", weaponHint: "bow", visualPreset: "secret_artemis", behaviorPreset: "secret_artemis", volleyCount: 8, cooldownMultiplier: 0.14, healthMultiplier: 0.245, damageMultiplier: 0.925 }],
  ["ice_giant", "Ice Giant", 6000, "giant_melee", { size: "colossal", abilities: ["freeze", "giant_slam"], specialHint: "mammoth", visualPreset: "secret_ice_giant", behaviorPreset: "secret_ice_giant", controlStrength: 1.55, statusDurationSeconds: 3.4, healthMultiplier: 0.111, damageMultiplier: 0.681 }],
]);

// Riders who fight on when their mount or machine falls (kit audit S8, user 2026-12-18; simulationSystem RIDER_SPLIT). Hidden: the battle makes them.
// Their price sets their health (unitDefinitions); they are fitted with the unit they ride (loop/scripts/balance/fit.mjs on the mounted unit).
const riders = [
  ...makeFaction(FactionId.Renaissance, "renaissance", [
    ["jouster_rider", "Jouster on Foot", 200, "polearm_melee", { hidden: true, weaponHint: "lance", shieldHint: "heater" }],
  ]),
  ...makeFaction(FactionId.Secret, "secret", [
    ["raptor_rider_foot", "Raptor Rider on Foot", 90, "shield_melee", { hidden: true, weaponHint: "spear", shieldHint: "round" }],
    // knocked off his horse (SimulationSystem UNHORSE)
    ["cavalry_rider", "Cavalry Rider", 300, "polearm_melee", { hidden: true, weaponHint: "lance", shieldHint: "kite" }],
  ]),
  ...makeFaction(FactionId.WildWest, "wild_west", [
    // knocked off his horse (SimulationSystem UNHORSE): the lasso still drags men to him
    ["lasso_foot", "Lasso on Foot", 100, "light_melee", { hidden: true, abilities: ["pull_hook"], weaponHint: "whip" }],
  ]),
  ...makeFaction(FactionId.Dynasty, "dynasty", [
    ["dragon_carrier", "Dragon Carrier", 40, "light_melee", { hidden: true, weaponHint: "none" }],
  ]),
  ...makeFaction(FactionId.Viking, "viking", [
    ["oarsman", "Oarsman", 60, "light_melee", { hidden: true, weaponHint: "club" }],
  ]),
  ...makeFaction(FactionId.Legacy, "legacy", [
    ["chariot_driver", "Chariot Driver", 250, "shield_melee", { hidden: true, weaponHint: "sword", shieldHint: "round" }],
  ]),
];

export const ROSTER_MANIFEST: RosterManifestEntry[] = [
  ...tribal,
  ...farmer,
  ...medieval,
  ...ancient,
  ...viking,
  ...dynasty,
  ...renaissance,
  ...pirate,
  ...spooky,
  ...wildWest,
  ...legacy,
  ...good,
  ...evil,
  ...secret,
  ...custom,
  ...riders,
];

export const EXPECTED_FACTION_COUNTS: Record<FactionId, number> = {
  [FactionId.Tribal]: 7,
  [FactionId.Farmer]: 7,
  [FactionId.Medieval]: 7,
  [FactionId.Ancient]: 7,
  [FactionId.Viking]: 7,
  [FactionId.Dynasty]: 7,
  [FactionId.Renaissance]: 7,
  [FactionId.Pirate]: 7,
  [FactionId.Spooky]: 7,
  [FactionId.WildWest]: 7,
  [FactionId.Legacy]: 16,
  [FactionId.Good]: 7,
  [FactionId.Evil]: 7,
  [FactionId.Secret]: 39,
  [FactionId.Custom]: 3,
};
