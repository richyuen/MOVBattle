import type { BodyProportions } from "./bodyBuilder";
import { FactionId } from "../data/factionColors";
import { getUnit } from "../data/unitDefinitions";
import { ROSTER_MANIFEST } from "../data/rosterManifest";

export type WeaponType =
  | "none" | "club" | "stone_axe" | "sword" | "greatsword" | "spear" | "javelin"
  | "axe" | "hammer" | "mace" | "staff" | "dagger"
  | "pickaxe" | "boxing_glove"
  | "blowgun"
  | "bow" | "crossbow" | "musket" | "flintlock" | "blunderbuss" | "cannon_hand"
  | "shield_sword" | "halberd" | "lance"
  | "scythe" | "pitchfork" | "frying_pan" | "stick" | "broom" | "wheelbarrow_weapon"
  | "bone_staff" | "lute" | "paintbrush" | "rapier"
  | "harpoon" | "cutlass" | "bomb" | "dynamite" | "torch"
  | "katana" | "nunchaku" | "shuriken_hand" | "bo_staff"
  | "stone" | "hay_bale" | "potion" | "lightning_bolt" | "lockbox" | "crow"
  | "fan" | "flail" | "whip" | "present_box" | "pom_pom" | "tree_club";

export type HatType =
  | "none" | "crown" | "royal_crown" | "floppy_hat" | "helmet" | "viking_helmet" | "horned_helmet"
  | "hood" | "turban" | "conical_hat" | "witch_hat" | "tricorn" | "bandana"
  | "cowboy_hat" | "bowler" | "flat_hat" | "miner_cap" | "peak_hat"
  | "miner_hat" | "dynamite_hat" | "poacher_hat" | "peasant_hood" | "boxer_headgear" | "shako" | "flag_helmet" | "modius" | "winged_band" | "wizard_hat"
  | "laurel" | "plume_helmet" | "straw_hat" | "beret"
  | "samurai_helmet" | "ninja_mask" | "kasa"
  | "pharaoh" | "feather_headdress" | "bone_mask" | "beast_skull" | "antler_skull"
  | "pirate_hat" | "captain_hat"
  | "great_helm" | "crusader_helm" | "armet" | "hood_liripipe" | "jester_cap" | "bull_head" | "crested_helm" | "hoplite_helm" | "legion_helm" | "dragon_head" | "pointed_cowl" | "sun_hat" | "feather_hat" | "brim_hat" | "cavalier_hat" | "morion" | "sallet" | "sack_mask";

export type ShieldType = "none" | "round" | "norse" | "kite" | "heater" | "tower" | "buckler" | "slab" | "palette" | "scutum" | "aspis" | "stiffy" | "pavise" | "plank";

export type SpecialType =
  | "none" | "mount_mammoth" | "mount_horse" | "wings" | "cape"
  | "barrel_body" | "cart" | "longship_body" | "tank_body"
  | "catapult_arm" | "cannon_base" | "hwacha_rack" | "ballista_frame"
  | "balloon" | "dragon_wings" | "scarecrow_post" | "monk_robe"
  | "raptor_mount" | "clam_shell" | "safe_bundle" | "dragon_cart" | "dragon_barrow"
  | "giant_bones" | "giant_tree" | "giant_ice" | "halo"
  | "candle_flame" | "cactus_body" | "banner_back" | "chariot_cart"
  | "vampire_collar" | "quiver_back" | "quiver_hip" | "elephant_shrine";

export type VisualStateTag = "idle" | "moving" | "attacking" | "ability-active";

export type PosePreset =
  | "default"
  | "archer"
  | "caster"
  | "shouter"
  | "duelist"
  | "gunner"
  | "brute"
  | "boxer"
  | "monarch"
  | "spinner"
  | "giant"
  | "mounted"
  | "support"
  | "beast"
  | "vehicle"
  | "crew";

export type MaterialPreset =
  | "default"
  | "tribal_hide"
  | "medieval_steel"
  | "ancient_bronze"
  | "viking_fur"
  | "dynasty_lacquer"
  | "renaissance_velvet"
  | "pirate_tar"
  | "wildwest_leather"
  | "legacy_toy"
  | "good_gold"
  | "evil_void"
  | "secret_hero"
  | "secret_ghost"
  | "secret_ice"
  | "secret_frost"
  | "secret_nature"
  | "secret_bone"
  | "secret_demon"
  | "secret_holy"
  | "secret_bandit"
  | "secret_beast"
  | "secret_pirate"
  | "secret_festive"
  | "secret_royal";

export type AttachmentPreset =
  | "none"
  | "storm_halo"
  | "crow_swarm"
  | "chrono_ring"
  | "shadow_orbit"
  | "quickdraw_smoke"
  | "reaper_aura"
  | "super_aura"
  | "fan_bearer"
  | "bow_ready"
  | "crossbow_ready"
  | "shouter"
  | "cheerleader"
  | "summoner"
  | "infernal_whip"
  | "hero_halo"
  | "ghost_trail"
  | "giant_aura"
  | "present_elf"
  | "bank_robbers"
  | "bomb_lit"
  | "dragon_cart_fx";

export type FxPreset = "none" | "frost" | "ember" | "spectral" | "solar" | "royal" | "wind";

export type WeaponPresentationFamily =
  | "default"
  | "heavy_swing"
  | "blade_slash"
  | "thrust"
  | "throw"
  | "bow_draw_release"
  | "crossbow_snap"
  | "firearm_recoil";

export type WeaponGripPreset =
  | "default"
  | "heavy_swing"
  | "blade_slash"
  | "thrust"
  | "throw"
  | "bow"
  | "crossbow"
  | "firearm";

export type LocomotionBiasPreset = "none" | "heavy_carry" | "aimed" | "braced";

export type ReleaseTimingPreset = "default" | "melee_commit" | "thrust_extend" | "bow_release" | "crossbow_release" | "firearm_recoil" | "throw_release";

export interface PresentationOffset3 {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
}

export interface UnitVisualConfig {
  proportions: Partial<BodyProportions>;
  weapon: WeaponType;
  offhandWeapon?: WeaponType;
  hat: HatType;
  shield: ShieldType;
  special: SpecialType;
  /** Extra color accent for weapon/props (hex) */
  accentColor?: string;
  posePreset?: PosePreset;
  materialPreset?: MaterialPreset;
  attachmentPreset?: AttachmentPreset;
  fxPreset?: FxPreset;
  bodyDetailLevel?: "standard" | "hero" | "operator";
  stateVariants?: Partial<Record<VisualStateTag, string[]>>;
  weaponPresentationFamily?: WeaponPresentationFamily;
  weaponGripPreset?: WeaponGripPreset;
  locomotionBiasPreset?: LocomotionBiasPreset;
  releaseTimingPreset?: ReleaseTimingPreset;
  /** [S] 452 a thrower's windup cap in s (the card's warm-up): the windup is otherwise a share of the cooldown, ~18 s at the Dynamite Thrower's cd */
  throwWindupCap?: number;
  weaponPositionOffset?: PresentationOffset3;
  weaponRotationOffset?: PresentationOffset3;
  /** A unit's own cut of a shared weapon (the balloon archer's light-grey longbow is still a "bow") */
  weaponVariant?: WeaponVariant;
  /** ...and its own cut of the off-hand weapon (the Berserker's second bearded axe is still an "axe") */
  offhandVariant?: WeaponVariant;
  /** A unit's own cut of the shared "wings" special (the Valkyrie's layered feathers; the shard fan is the default) */
  wingStyle?: "layered" | "cupid";
}

export type WeaponVariant =
  | "two_hand_katana"
  | "giant_katana"
  | "jester_dagger" | "giant_stiffy_sword" | "cavalry_spear" | "vlad_log" | "witch_staff" | "necro_knife" | "blackbeard_anchor" | "sensei_shuriken" | "ullr_axe" | "guandao" | "tree_giant"
  | "paladin_hammer" | "arbiter_book" | "radiant_glaive" | "time_gauntlet" | "bone_dagger"
  | "longbow" | "brown_longbow" | "firework_bow" | "artemis_bow" | "snake_bow" | "ice_bow" | "longsword" | "zweihander" | "priest_staff" | "arming_sword" | "bearded_axe" | "berserker_axe" | "jarl_axe" | "executioner_axe" | "giant_fan" | "bomb_stick" | "spadroon" | "repeating_crossbow" | "valkyrie_sword" | "dragon_pistol" | "revolver" | "revolver_pair" | "miner_pick" | "winchester" | "queen_cutlass" | "stiffy_sword" | "bone_bow" | "charge_flag" | "stay_banner" | "team_glove" | "long_pike" | "poacher_bow" | "heart_bow" | "pharaoh_crook" | "pharaoh_flail" | "glow_glove" | "mjolnir" | "wizard_staff" | "wizard_sword" | "devout_gauntlet" | "cultist_mace" | "mechanic_claw" | "warglaive" | "monarch_sword" | "raptor_spear" | "solar_wand";

function vis(
  proportions: Partial<BodyProportions>,
  weapon: WeaponType,
  hat: HatType,
  shield: ShieldType = "none",
  special: SpecialType = "none",
  accentColor?: string,
  offhandWeapon?: WeaponType,
  extras: Partial<Omit<UnitVisualConfig, "proportions" | "weapon" | "offhandWeapon" | "hat" | "shield" | "special" | "accentColor">> = {},
): UnitVisualConfig {
  const weaponPresentationFamily = extras.weaponPresentationFamily ?? inferWeaponPresentationFamily(weapon);
  const defaultAttachmentPreset = inferAttachmentPreset(weaponPresentationFamily);
  const config: UnitVisualConfig = {
    proportions,
    weapon,
    offhandWeapon,
    hat,
    shield,
    special,
    accentColor,
    posePreset: inferPosePreset(weaponPresentationFamily),
    materialPreset: "default",
    attachmentPreset: defaultAttachmentPreset,
    fxPreset: "none",
    bodyDetailLevel: "standard",
    weaponPresentationFamily,
    weaponGripPreset: extras.weaponGripPreset ?? inferWeaponGripPreset(weaponPresentationFamily),
    locomotionBiasPreset: extras.locomotionBiasPreset ?? inferLocomotionBiasPreset(weaponPresentationFamily),
    releaseTimingPreset: extras.releaseTimingPreset ?? inferReleaseTimingPreset(weaponPresentationFamily),
    ...extras,
  };
  config.posePreset = extras.posePreset ?? config.posePreset;
  config.attachmentPreset = extras.attachmentPreset ?? config.attachmentPreset;
  config.stateVariants = extras.stateVariants ?? inferStateVariants(config.attachmentPreset ?? "none");
  return config;
}

/**
 * Visual config for every unit in the game, keyed by unit id.
 */
export const UNIT_VISUALS: Record<string, UnitVisualConfig> = {
  // ═══════════════════════ TRIBAL ═══════════════════════
  // [S] upright Wobbler (365; tribal.jpg, card Size 1.00x: an average Wobbler with long thin limbs, as tall as the spear thrower, standing straight): the
  // stooped "brute" pose (torso pitched forward, shoulders splayed) is dropped for the default upright stance, and the body is cut lanky - the spear
  // thrower's scale, longer legs and arms, a thinner build and the default head - in place of the short, stocky 0.9 body
  "tribal.clubber": vis(
    { scale: 0.95, bulk: 0.8, headSize: 1.0, legLength: 1.08, armLength: 1.1 }, "club", "none", "none", "none", "#8B4513",
    undefined,
    {
      posePreset: "default",
      weaponGripPreset: "heavy_swing",
      locomotionBiasPreset: "heavy_carry",
      releaseTimingPreset: "melee_commit",
      weaponPositionOffset: { x: 0.015, y: 0.03, z: 0.03 },
      weaponRotationOffset: { rx: 0.18, rz: -0.18 },
    },
  ),
  // The protector carries only his plank shield (units/tribal.protector, card Main Hand Wood Shield, Off Hand N/A): no spear, nothing on his back
  "tribal.protector": vis(
    { scale: 1.0, bulk: 1.1 }, "none", "bone_mask", "slab", "none", "#D2B48C",
  ),
  // [S] lanky (374; tribal.spear_thrower.red.png: long thin limbs, legs over half his height): thinner build, longer legs; his idle stands upright
  // (proceduralAnimation JAVELIN_UPRIGHT)
  "tribal.spear_thrower": vis(
    { scale: 0.95, bulk: 0.82, armLength: 1.12, legLength: 1.12 }, "javelin", "none", "none", "none", "#CD853F",
  ),
  "tribal.stoner": vis(
    { scale: 1.05, bulk: 1.15 }, "stone", "none", "none", "none", "#808080",
  ),
  "tribal.bone_mage": vis(
    { scale: 1.1, headSize: 1.15 }, "bone_staff", "antler_skull", "none", "none", "#FFFFF0",
  ),
  // The chieftain wears a beaked beast skull strapped over his crown (tribal.chieftain.red.png, card Appearance): beast_skull (363), not the protector's bone cap.
  // No small "cape" special: his hide cape to the thigh is unitFactory's dressTribalCape (TRIBAL_CAPE_UNITS)
  "tribal.chieftain": vis(
    { scale: 1.15, bulk: 1.3, headSize: 1.1 }, "stone_axe", "beast_skull", "none", "none", "#FFD700", "stone_axe",
  ),
  "tribal.mammoth": vis(
    { scale: 2.8, bulk: 2.0, headSize: 1.6, legLength: 0.8 }, "none", "none", "none", "mount_mammoth", "#8B7355",
  ),

  // ═══════════════════════ FARMER ═══════════════════════
  // [S] empty hands (339; farmer.halfling.red.png, card: Halfling Grab in both hands): no pan, the mitts are the weapon
  "farmer.halfling": vis(
    // [S] 397 a longer bare shin (shinLength) between the shorts' cuff and the foot fur: TABS shows shins about as long as the shorts (farmer.halfling.blue.png)
    // [S] 398 stretched again on the critic's read of 397 (his shin still shorter than the shorts) and his stance planted wide (HALFLING_STANCE)
    { scale: 0.55, headSize: 1.55, legLength: 0.7, shinLength: 1.95 }, "none", "none", "none", "none", "#696969",
  ),
  "farmer.farmer": vis(
    { scale: 0.95, bulk: 0.95 }, "pitchfork", "pointed_cowl", "none", "none", "#4A7A2E",
  ),
  // [S] the bale is worn, not carried (339): unitFactory's dressHayBale, fitted to an average man (345). [S] a crooked stick in the main hand (340; farmer.hay_baler.blue.png)
  "farmer.hay_baler": vis(
    { scale: 1.0, bulk: 1.0 }, "stick", "none", "none", "none", "#DAA520",
  ),
  // [S] a potion in each hand (339; farmer.potion_seller.red.png, card: Potion Throw main and off hand). [S] no hood: his own umber hair cap (343; tribalDress HAIR_CAP)
  // [S] lean build (376; farmer.potion_seller.red.png: a slim trunk on long legs; farmerDress POTION_FIT is his trunk)
  "farmer.potion_seller": vis(
    { scale: 0.95, headSize: 1.1, bulk: 0.84, legLength: 1.08 }, "potion", "none", "none", "none", "#9932CC", "potion",
  ),
  "farmer.harvester": vis(
    { scale: 1.2, bulk: 1.2, armLength: 1.1 }, "scythe", "sun_hat", "none", "none", "#556B2F",
  ),
  "farmer.wheelbarrow": vis(
    { scale: 1.4, bulk: 1.5 }, "hammer", "straw_hat", "none", "cart", "#8B4513",
  ),
  "farmer.scarecrow": vis(
    { scale: 1.3, bulk: 0.8, armLength: 1.3 }, "crow", "sack_mask", "none", "scarecrow_post", "#DAA520", "crow",
  ),

  // ═══════════════════════ MEDIEVAL ═══════════════════════
  "medieval.bard": vis(
    { scale: 0.85, bulk: 0.8 }, "lute", "floppy_hat", "none", "none", "#9B30FF",
  ),
  "medieval.squire": vis(
    { scale: 1.0, bulk: 1.0, torsoLength: 0.86, torsoDepth: 0.75 }, "sword", "crusader_helm", "none", "none", "#C0C0C0",
    undefined,
    {
      posePreset: "duelist",
      materialPreset: "medieval_steel",
      weaponVariant: "longsword",
      weaponGripPreset: "blade_slash",
      locomotionBiasPreset: "braced",
      releaseTimingPreset: "melee_commit",
    },
  ),
  "medieval.archer": vis(
    { scale: 0.95, armLength: 1.05 }, "bow", "none", "none", "quiver_hip", "#228B22",
    undefined,
    {
      posePreset: "archer",
      weaponVariant: "brown_longbow",
      attachmentPreset: "bow_ready",
      locomotionBiasPreset: "aimed",
      releaseTimingPreset: "bow_release",
      stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
    },
  ),
  "medieval.healer": vis(
    { scale: 0.95, headSize: 1.05 }, "staff", "none", "none", "none", "#FFD700",
    undefined, { weaponVariant: "priest_staff" },
  ),
  "medieval.knight": vis(
    // No small "cape" special: his team cape off the shoulders to the knee is medievalDress medievalCape (358)
    { scale: 1.25, bulk: 1.55 }, "sword", "armet", "kite", "none", "#C0C0C0",
    undefined, { weaponVariant: "arming_sword" },
  ),
  "medieval.catapult": vis(
    { scale: 1.6, bulk: 1.8, legLength: 0.7 }, "none", "helmet", "none", "catapult_arm", "#8B4513",
  ),
  "medieval.king": vis(
    // No small "cape" special: his cream cape off the shoulders is medievalDress medievalCape (357)
    { scale: 1.5, bulk: 1.3, headSize: 1.1 }, "greatsword", "royal_crown", "none", "none", "#FFD700",
    undefined, { weaponVariant: "zweihander" },
  ),

  // ═══════════════════════ ANCIENT ═══════════════════════
  "ancient.shield_bearer": vis(
    // [S] the scutum held upright in front in both hands, no sword (378; propBuilder SCUTUM, proceduralAnimation _holdSlab)
    { scale: 1.0, bulk: 1.1 }, "none", "legion_helm", "scutum", "none", "#CD853F",
    undefined,
    { materialPreset: "ancient_bronze" },
  ),
  "ancient.sarissa": vis(
    // [S] no off-hand disc: the pike is two-handed (379; card Off Hand N/A; proceduralAnimation PIKE_LEVEL)
    { scale: 1.05, armLength: 1.3 }, "spear", "crested_helm", "none", "none", "#B8860B",
    undefined,
    {
      posePreset: "support",
      materialPreset: "ancient_bronze",
      weaponGripPreset: "thrust",
      locomotionBiasPreset: "braced",
      releaseTimingPreset: "thrust_extend",
      weaponPositionOffset: { y: 0.04, z: 0.08 },
      weaponRotationOffset: { rx: 0.08 },
    },
  ),
  "ancient.hoplite": vis(
    // [S] the aspis stood upright before him chin to knee (379; propBuilder ASPIS)
    { scale: 1.15, bulk: 1.2 }, "spear", "hoplite_helm", "aspis", "none", "#DAA520",
    undefined,
    { materialPreset: "ancient_bronze" },
  ),
  "ancient.ballista": vis(
    { scale: 1.5, bulk: 1.6, legLength: 0.7 }, "none", "helmet", "none", "ballista_frame", "#8B7355",
  ),
  "ancient.snake_archer": vis(
    // [S] 388 his quiver is his own, high on the back on the baldric (ancientDress SNAKE_QUIVER), not the generic quiver_back at the hip
    { scale: 1.0, armLength: 1.1 }, "bow", "none", "none", "none", "#2E8B57",
    undefined,
    {
      posePreset: "archer",
      // [S] man-tall green snake bow, white belly panels, snake head at the top tip (384; propBuilder SNAKE_BOW)
      weaponVariant: "snake_bow",
      attachmentPreset: "bow_ready",
      locomotionBiasPreset: "aimed",
      releaseTimingPreset: "bow_release",
      stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
    },
  ),
  "ancient.minotaur": vis(
    // [S] bare-fisted, no sledgehammer (379; card Minotaur Grab both hands): fists and blow are proceduralAnimation BULL_FISTS
    // [R] 420 scale 1.4: about 1.2x the hoplite (1.15), as the card's Size 1.20x and the ancient roster jpg (2.1 stood 1.75x Zeus, CONFIRM 415 a.4)
    { scale: 1.4, bulk: 1.5, headSize: 1.7, armLength: 1.15 }, "none", "bull_head", "none", "none", "#8B0000",
  ),
  "ancient.zeus": vis(
    { scale: 1.9, bulk: 1.3, headSize: 1.3 }, "lightning_bolt", "laurel", "none", "cape", "#87CEEB",
  ),

  // ═══════════════════════ VIKING ═══════════════════════
  // [S] 392 the Headbutter's own spiked team cap is vikingDress headbutterCap; the shared viking_helmet's horns, nasal and beard are the Brawler's
  "viking.headbutter": vis(
    // [S] 403 headSize 1.8 -> 1.3 (CONFIRM 402 a.1: a ball head 28% of his height; viking.headbutter.red.png: the capped head about a fifth of it)
    // [S] 407 a longer shin and a shorter trunk under his own leg cut (vikingDress HEADBUTTER_LEGS): the leg under the belt the longer half of him
    { scale: 1.0, headSize: 1.3, bulk: 1.1, shinLength: 1.75, torsoLength: 0.82 }, "none", "none", "none", "none", "#808080",
    undefined,
    { posePreset: "brute", materialPreset: "viking_fur" },
  ),
  "viking.ice_archer": vis(
    // [S] 396 her own round cap with a pale fur brim and snow pom is vikingDress iceArcherCap; the shared hood cone is off
    { scale: 0.95, armLength: 1.05 }, "bow", "none", "none", "none", "#ADD8E6", // 410: her quiver is vikingDress ICE_ARCHER_QUIVER
    undefined,
    {
      // [S] 392 the Ice Bow: a body-height pale-ice stave with jagged icicle tips and a snowball at the upper nock (propBuilder ICE_BOW)
      weaponVariant: "ice_bow",
      posePreset: "archer",
      attachmentPreset: "bow_ready",
      materialPreset: "viking_fur",
      locomotionBiasPreset: "aimed",
      releaseTimingPreset: "bow_release",
      stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
    },
  ),
  "viking.brawler": vis(
    // [S] 394 his own full-face Norse helm (vikingDress BRAWLER_HELM): no horns, no nasal strip of the shared helm
    { scale: 1.1, bulk: 1.2 }, "axe", "none", "norse", "none", "#A0522D",
    undefined,
    // [S] 392 a bearded grey crescent on a longer haft, the head at shoulder height (propBuilder BEARDED_AXE)
    // [S] 393 his round board's own cut: a two-tone team/dark face, a big faceted boss, a brown wooden rim (propBuilder Brawler Shield)
    { materialPreset: "viking_fur", weaponVariant: "bearded_axe" },
  ),
  "viking.berserker": vis(
    { scale: 1.15, bulk: 1.2, armLength: 1.1 }, "axe", "horned_helmet", "none", "none", "#8B0000", "axe",
    // [S] 393 the two black hammer heads are the Brawler's bearded crescents: a broad grey blade on a long haft, one in each fist (propBuilder BEARDED_AXE)
    { weaponVariant: "berserker_axe", offhandVariant: "berserker_axe" },
  ),
  // [S] 391 the off hand is a second Valkyrie sword, not a round shield (viking.valkyrie.red.png, card Off Hand Valkyrie Sword; critic 391:
  // one sword and a big blue round shield). The shield comes off and the left hand takes the same sword prop as the right.
  // [S] 400 the shared plume_helmet is off: her own winged helm is vikingDress valkyrieHelm (dark team dome, bronze brow band and mounts, tall crest)
  "viking.valkyrie": vis(
    { scale: 1.2, bulk: 1.0, armLength: 1.05 }, "sword", "none", "none", "wings", "#E6E6FA", "sword",
    // [S] 394 her own layered feather wings (propBuilder VALKYRIE_WINGS_LAYERED), not the shared shard fan
    // [S] 405 ...and her own long Valkyrie Sword in each fist, a blade about her height (propBuilder VALKYRIE_SWORD)
    { wingStyle: "layered", weaponVariant: "valkyrie_sword", offhandVariant: "valkyrie_sword" },
  ),
  "viking.longship": vis(
    { scale: 1.8, bulk: 2.0, legLength: 0.6 }, "axe", "viking_helmet", "round", "longship_body", "#8B7355",
  ),
  "viking.jarl": vis(
    // [S] 392 the Jarl Axe: a long-hafted bearded poleaxe with a bronze collar, held two-handed (propBuilder JARL_AXE); the halberd's own chop swings it
    // [S] 393 the horned helm is off: his bear-head hood covers the crown (vikingDress JARL_PELT), so the helm's horns are not under it
    { scale: 1.55, bulk: 1.4, headSize: 1.1 }, "halberd", "none", "none", "cape", "#FFD700",
    undefined,
    { posePreset: "monarch", materialPreset: "viking_fur", bodyDetailLevel: "hero", weaponVariant: "jarl_axe" },
  ),

  // ═══════════════════════ DYNASTY ═══════════════════════
  "dynasty.samurai": vis(
    { scale: 1.1, bulk: 1.1 }, "katana", "none", "none", "none", "#C41E3A", // 413: his kabuto is dynastyDress KABUTO
    undefined,
    { materialPreset: "dynasty_lacquer" },
  ),
  "dynasty.firework_archer": vis(
    { scale: 0.95, armLength: 1.05 }, "bow", "none", "none", "none", "#FF4500", // 412: no hat, her hair is dynastyDress ARCHER_HAIR
    undefined,
    {
      posePreset: "archer",
      weaponVariant: "firework_bow", // 413: a tall brown bow with orange tip caps (propBuilder FIREWORK_BOW)
      materialPreset: "dynasty_lacquer",
      attachmentPreset: "bow_ready",
      locomotionBiasPreset: "aimed",
      releaseTimingPreset: "bow_release",
      stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
    },
  ),
  "dynasty.monk": vis(
    { scale: 1.1, bulk: 1.15, headSize: 1.15 }, "none", "kasa", "none", "monk_robe", "#FF8C00",
    undefined,
    { materialPreset: "dynasty_lacquer" },
  ),
  "dynasty.ninja": vis(
    { scale: 0.85, bulk: 0.85, armLength: 1.05 }, "shuriken_hand", "none", "none", "none", "#1A1A1A", "shuriken_hand", // 411 a shuriken in each fist; 411: his hood is dynastyDress NINJA_HOOD
  ),
  "dynasty.dragon": vis(
    // [S] 416 the mask off: the giant paper head is held up over him on its pole (dynastyDress DRAGON_FORM); he is its front carrier
    { scale: 1.6, bulk: 1.3 }, "none", "none", "none", "none", "#1A1A1A",
  ),
  "dynasty.hwacha": vis(
    { scale: 1.5, bulk: 1.6, legLength: 0.7 }, "none", "conical_hat", "none", "hwacha_rack", "#8B4513",
  ),
  "dynasty.monkey_king": vis(
    { scale: 1.6, bulk: 1.2, headSize: 1.4, armLength: 1.3 }, "bo_staff", "none", "none", "cape", "#8B5A2B",
  ),

  // ═══════════════════════ RENAISSANCE ═══════════════════════
  // lanky (374; renaissance.painter.red.png: khaki legs over half his height under a sweater ending at the hip, renaissanceDress PAINTER_SWEATER)
  "renaissance.painter": vis(
    { scale: 0.9, bulk: 0.85, legLength: 1.2 }, "paintbrush", "beret", "palette", "none", "#FF69B4",
    undefined,
    { materialPreset: "renaissance_velvet" },
  ),
  // No "cape" special: the grey board it built hung on his back like a slab; TABS's fencer carries nothing there (renaissance.fencer.blue.png)
  "renaissance.fencer": vis(
    { scale: 1.05, bulk: 0.9, armLength: 1.1 }, "rapier", "cavalier_hat", "none", "none", "#FFFFFF",
    undefined,
    { posePreset: "duelist", materialPreset: "renaissance_velvet" },
  ),
  "renaissance.balloon_archer": vis(
    { scale: 0.9, armLength: 1.05 }, "bow", "brim_hat", "none", "none", "#FFB6C1",
    undefined,
    {
      posePreset: "archer",
      materialPreset: "renaissance_velvet",
      weaponVariant: "longbow",
      attachmentPreset: "bow_ready",
      locomotionBiasPreset: "aimed",
      releaseTimingPreset: "bow_release",
      stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
    },
  ),
  "renaissance.musketeer": vis(
    { scale: 1.05, bulk: 1.0 }, "musket", "morion", "none", "none", "#191970",
    undefined,
    {
      posePreset: "gunner",
      materialPreset: "renaissance_velvet",
      weaponGripPreset: "firearm",
      locomotionBiasPreset: "aimed",
      releaseTimingPreset: "firearm_recoil",
    },
  ),
  // [S] long legs (376; renaissance.halberd.red.png: over half his height below the belt); his idle stands upright (proceduralAnimation _salletHalberd)
  "renaissance.halberd": vis(
    { scale: 1.25, bulk: 1.25, legLength: 1.18 }, "halberd", "sallet", "none", "none", "#4682B4",
  ),
  "renaissance.jouster": vis(
    { scale: 1.4, bulk: 1.3 }, "lance", "none", "heater", "mount_horse", "#C0C0C0",
  ),
  "renaissance.da_vinci_tank": vis(
    { scale: 2.0, bulk: 2.2, legLength: 0.5 }, "cannon_hand", "none", "none", "tank_body", "#8B7355",
  ),

  // ═══════════════════════ PIRATE ═══════════════════════
  "pirate.flintlock": vis(
    // [S] 431 no accent bandana hat: his bandana is the team dome (pirateDress CANNON_BANDANNA)
    { scale: 0.95, bulk: 0.95 }, "flintlock", "none", "none", "none", "#b3302a",
    "flintlock", // [S] 424 a second pistol in the off hand (card Off Hand Flintlock), held out mirrored by _aimPistol
    { posePreset: "gunner", materialPreset: "pirate_tar" },
  ),
  "pirate.blunderbuss": vis(
    // [S] 427 no bandana cap: his hat is the plank lid (pirateDress PLANK_HAT)
    { scale: 1.05, bulk: 1.1 }, "blunderbuss", "none", "none", "none", "#d8722a",
    undefined,
    { posePreset: "gunner", materialPreset: "pirate_tar" },
  ),
  "pirate.bomb_thrower": vis(
    // [S] 431 no accent bandana hat: his bandana is the team dome (pirateDress CANNON_BANDANNA)
    { scale: 1.0, bulk: 1.0 }, "bomb", "none", "none", "none", "#2F4F4F",
    // A bomb in each hand (units/pirate.bomb_thrower): the right one is thrown, the left one is kept
    "bomb",
    {
      posePreset: "support",
      materialPreset: "pirate_tar",
      attachmentPreset: "bomb_lit",
      weaponGripPreset: "throw",
      locomotionBiasPreset: "aimed",
      releaseTimingPreset: "throw_release",
      weaponPositionOffset: { y: 0.03, z: 0.03 },
      stateVariants: { attacking: ["lit_fuse"], "ability-active": ["lit_fuse"] },
    },
  ),
  "pirate.harpooner": vis(
    // [S] 425 a brown tricorn, brim turned up three ways (card "brown tricorn hat"), in place of the bandana
    { scale: 1.3, armLength: 1.15 }, "harpoon", "tricorn", "none", "none", "#708090",
    undefined,
    { materialPreset: "pirate_tar" },
  ),
  "pirate.captain": vis(
    { scale: 1.35, bulk: 1.3 }, "cutlass", "pirate_hat", "none", "cape", "#DAA520",
    // [S] 427 the dragon pistol held out in the off hand (card Off Hand Flintlock Blunderbuss; propBuilder DRAGON_PISTOL, _aimPistol)
    "flintlock",
    { posePreset: "monarch", materialPreset: "pirate_tar", bodyDetailLevel: "hero", offhandVariant: "dragon_pistol" },
  ),
  "pirate.cannon": vis(
    { scale: 1.6, bulk: 1.8, legLength: 0.7 }, "none", "bandana", "none", "cannon_base", "#8f2a24",
  ),
  "pirate.pirate_queen": vis(
    // [R] 435 slim, about the captain's height (pirateDress QUEEN_BOOTS build spec); [P] 439 scale 1.45 -> 1.2 toward the wiki size 1.4 (she stood ~1.15x the captain)
    { scale: 1.2, bulk: 0.85, headSize: 1.1 }, "cutlass", "pirate_hat", "none", "cape", "#FF1493",
  ),

  // ═══════════════════════ SPOOKY ═══════════════════════
  "spooky.skeleton_warrior": vis(
    { scale: 0.98, bulk: 0.82, headSize: 1.12, armLength: 1.05, limbTaper: 1.08 }, "sword", "none", "stiffy", "none", "#D8CCB0", undefined, {
      posePreset: "duelist",
      materialPreset: "secret_bone",
      // [S] 436 the Stiffy Sword: a short grey leaf blade (propBuilder STIFFY_SWORD)
      weaponVariant: "stiffy_sword",
    },
  ),
  "spooky.skeleton_archer": vis(
    { scale: 0.96, bulk: 0.78, headSize: 1.1, armLength: 1.12, limbTaper: 1.08 }, "bow", "none", "none", "quiver_back", "#D8CCB0", undefined, {
      posePreset: "archer",
      materialPreset: "secret_bone",
      // [S] 436 a long cream bone bow with knob ends and team wraps (propBuilder BONE_BOW)
      weaponVariant: "bone_bow",
      attachmentPreset: "bow_ready",
      fxPreset: "spectral",
      stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
    },
  ),
  "spooky.candlehead": vis(
    { scale: 1.02, bulk: 0.86, headSize: 1.18 }, "torch", "none", "none", "candle_flame", "#FFB347", undefined, {
      posePreset: "support",
      materialPreset: "secret_ghost",
      fxPreset: "ember",
    },
  ),
  "spooky.vampire": vis(
    // [S] 434 Hungry Hands, unarmed: no weapon in either hand, clawed fists (spookyDress VAMPIRE_CLAWS)
    // [S] 439 no shared vampire_collar wedge: his own spiked collar and cape (spookyDress VAMPIRE_COLLAR)
    // [S] 443 not the pale see-through secret_ghost cloth: his vest is the saturated team colour (spookyDress VAMPIRE_VEST)
    { scale: 1.08, bulk: 0.92, headSize: 1.04, armLength: 1.1 }, "none", "none", "none", "none", "#7A2131", undefined, {
      posePreset: "duelist",
      attachmentPreset: "ghost_trail",
      fxPreset: "spectral",
      stateVariants: { moving: ["ghost_stream"], "ability-active": ["ghost_stream"] },
    },
  ),
  "spooky.pumpkin_catapult": vis(
    { scale: 1.58, bulk: 1.82, legLength: 0.68 }, "none", "hood", "none", "catapult_arm", "#D66A1F", undefined, {
      posePreset: "vehicle",
      materialPreset: "secret_festive",
    },
  ),
  "spooky.swordcaster": vis(
    { scale: 1.08, bulk: 0.92, headSize: 1.08 }, "lockbox", "none", "none", "cape", "#A793FF", undefined, {
      // units/spooky.swordcaster: no hand sword, a lockbox chest in both hands at the belly; the cast keeps the sword's timing
      // [S] 435 no hood: a black bowl cut round the bare face (spookyDress SWORDCASTER_BOWL)
      weaponPresentationFamily: "blade_slash",
      posePreset: "caster",
      materialPreset: "secret_ghost",
      attachmentPreset: "summoner",
      fxPreset: "spectral",
      stateVariants: { attacking: ["summon_orbs"], "ability-active": ["summon_orbs"] },
    },
  ),

  // ═══════════════════════ WILD WEST ═══════════════════════
  "wild_west.dynamite_thrower": vis(
    // [R] 456 her peaked hat lifted off the eyes (wildWestDress DYNAMITE_LOOK)
    { scale: 1.0, bulk: 0.96 }, "dynamite", "dynamite_hat", "none", "none", "#B75C21", undefined, {
      // [S] 452 her throw on the card's 1 s warm-up (THROW_WINDUP_CAP), not 36% of her 99 s cooldown
      throwWindupCap: 1,
      posePreset: "support",
      materialPreset: "secret_bandit",
      attachmentPreset: "bomb_lit",
      stateVariants: { attacking: ["lit_fuse"], "ability-active": ["lit_fuse"] },
    },
  ),
  // [R] 457 MINER_BUILD (CONFIRM 455 a.1-2: "torso a wide rectangular block ... legs short and stubby"; wild_west.miner.red.png and the faction
  // lineup: a slim narrow-chested figure as wide as the dynamite thrower beside him, long thin overall legs about half his height, boots to the knee).
  // Spec: card Size 1.10 keeps scale 1.12; the trunk cut to a lanky Wobbler's (bulk .84, torsoWidth .92, the clubber's thin build), the legs
  // stretched to half the standing height (legLength 1.16), thinner thighs and shins (upperLegWidth .88, lowerLegWidth .8); his hat, moustache,
  // braces, dark legs, sleeves, gloves and boots ride the new body (all cut to its boxes)
  "wild_west.miner": vis(
    { scale: 1.12, bulk: 0.84, torsoWidth: 0.92, headSize: 1.04, legLength: 1.16, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "pickaxe", "miner_cap", "none", "none", "#6B4A2F", undefined, {
      // [S] 445 the long pick axe (propBuilder MINER_PICK), not the short stick (audit 444 b.1)
      // [S] 447 the team miner's cap (wildWestDress MINER_CAP), not the black top hat with a lamp (critic 446 a.1)
      weaponVariant: "miner_pick",
      posePreset: "brute",
      materialPreset: "wildwest_leather",
    },
  ),
  "wild_west.cactus": vis(
    { scale: 1.26, bulk: 1.34, headSize: 0.94, armLength: 0.88, legLength: 0.84 }, "none", "none", "none", "none", "#5E9B4C", undefined, {
      // The suit is dressed on in unitFactory (dressCactus); the skin under it stays team colour
      posePreset: "beast",
    },
  ),
  "wild_west.gunslinger": vis(
    { scale: 1.0, bulk: 0.9, armLength: 1.08 }, "flintlock", "bowler", "none", "none", "#7F4B24", "flintlock", {
      // [S] 445 a long dark revolver in each fist (propBuilder REVOLVER), not the pirate flintlock (audit 444 b.1)
      weaponVariant: "revolver_pair", offhandVariant: "revolver_pair", // [S] 446 two revolvers in each fist (REVOLVER pair; critic 445 b.2)
      posePreset: "gunner",
      // [S] 449 a team-cloth suit (CONFIRM 448 a.1: "tan jacket on the red team"), not the brown wildwest_leather blend
      attachmentPreset: "quickdraw_smoke",
      stateVariants: { attacking: ["quickdraw_smoke"] },
    },
  ),
  "wild_west.lasso": vis(
    { scale: 1.28, bulk: 1.02, armLength: 1.06 }, "whip", "flat_hat", "none", "mount_horse", "#8B6A3D", undefined, {
      // [S] 448 a small team flat-crown hat (wildWestDress FLAT_HAT; critic 447 lasso a.3), not the brown tall-crown hat three heads wide
      posePreset: "mounted",
      materialPreset: "wildwest_leather",
    },
  ),
  "wild_west.deadeye": vis(
    { scale: 1.02, bulk: 0.92, armLength: 1.12 }, "musket", "peak_hat", "none", "none", "#6C5136", undefined, {
      // [S] 448 the dark Winchester (propBuilder WINCHESTER; audit 444 b.1), not the silver matchlock
      weaponVariant: "winchester",
      posePreset: "gunner",
      materialPreset: "wildwest_leather",
    },
  ),

  // ═══════════════════════ LEGACY ═══════════════════════
  "legacy.peasant": vis(
    // [S] 457 the team hood framing the face (legacyDress PEASANT_HOOD; audit 457 a.2)
    // [S] 465 a full-size lanky man at card Size 1.00x (audit 457 a.1: "a short squat figure (size 0.62)"; legacy.peasant.red.png): MINER_BUILD's cut,
    // the trunk slim (bulk .82, torsoWidth .92), the legs to half his height (legLength 1.16), thin thighs and shins, a man's head under the hood
    { scale: 1.0, bulk: 0.82, torsoWidth: 0.92, headSize: 1.1, legLength: 1.16, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "none", "peasant_hood", "none", "none", "#D8D8D8",
    undefined,
    { materialPreset: "legacy_toy" },
  ),
  "legacy.banner_bearer": vis(
    // [S] 459 a tall team shako with a gold plate and a white plume (legacyDress SHAKO; audit 457 a.1)
    { scale: 1.0, bulk: 0.9 }, "staff", "shako", "none", "banner_back", "#D74A4A", undefined, {
      weaponVariant: "stay_banner", // [S] 457 two team banners on a gold cross-beam (propBuilder STAY_BANNER; audit 457 b.1)
      posePreset: "support",
      materialPreset: "legacy_toy",
    },
  ),
  "legacy.poacher": vis(
    // [S] 457 the dark wide-brim hat with a team band above the eyes (legacyDress POACHER_HAT), not the hood dome over the face (audit 457 a.1)
    { scale: 0.94, bulk: 0.84, armLength: 1.1 }, "bow", "poacher_hat", "none", "quiver_back", "#6F7D43", undefined, { // [S] 462 a quiver of arrows on his back (propBuilder quiver_back; audit 457 b.2)
      weaponVariant: "poacher_bow", // [S] 463 a chunky tan short bow with rope-wrapped grips, carried across the chest (propBuilder POACHER_BOW; audit 457 b.1)
      posePreset: "archer",
      materialPreset: "legacy_toy",
      attachmentPreset: "bow_ready",
      stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
    },
  ),
  "legacy.blowdarter": vis(
    // [S] 462 bare-headed under a dark brown bob (legacyDress BLOWDARTER_HAIR; audit 457 a.1), not the dark hood
    { scale: 0.95, bulk: 0.8, armLength: 1.08 }, "blowgun", "none", "none", "none", "#6E8A5A", undefined, {
      posePreset: "default", // [S] 463 the blowgun held at the mouth (proceduralAnimation BLOWGUN_HOLD): no archer overlay turning the arms after it
      materialPreset: "secret_nature",
    },
  ),
  "legacy.pike": vis(
    // [S] 462 a wide-brimmed team hat with a plume (the cavalier's, propBuilder CAVALIER; audit 457 a.1), not the bucket great-helm
    { scale: 1.14, bulk: 1.12, armLength: 1.3 }, "spear", "cavalier_hat", "none", "none", "#B5B5B5",
    undefined,
    {
      weaponVariant: "long_pike", // [S] 463 an orange pike four times his height, a long hooked steel blade (propBuilder LONG_PIKE; audit 457 b.1, b.2)
      materialPreset: "legacy_toy",
    },
  ),
  "legacy.barrel_roller": vis(
    // [S] 464 a dark brown tricorne (propBuilder tricorn, the harpooner's; audit 457 a.2: "bald - TABS: a dark brown tricorne")
    // [S] 458 a lanky slim pirate at card Size 1.00x (audit 457 a.1: "bulky slab torso and thick limbs (size 1.24) - TABS: a lanky slim pirate"; the
    // clubber's thin build): scale 1.0, bulk .82, longer legs and arms, thinner limbs, in place of the 1.24 / 1.48 brute
    { scale: 1.0, bulk: 0.82, headSize: 0.98, legLength: 1.08, armLength: 1.06, upperLegWidth: 0.9, lowerLegWidth: 0.85 }, "none", "tricorn", "none", "barrel_body", "#704726", undefined, {
      posePreset: "support",
      materialPreset: "secret_bandit",
    },
  ),
  "legacy.boxer": vis(
    // [S] 459 padded team headgear with ear pads (legacyDress BOXER_HEADGEAR; audit 457 a.2)
    // [S] 465 a tall lanky man at card Size 1.08x (audit 457 a.1: "a short figure (size 0.68)"; legacy.boxer.red.png): MINER_BUILD's cut, the trunk
    // slim (bulk .84, torsoWidth .92), the legs to half his height (legLength 1.16), thin thighs and shins, in place of the .68 squat
    { scale: 1.08, bulk: 0.84, torsoWidth: 0.92, headSize: 1.12, armLength: 1.08, legLength: 1.16, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "boxing_glove", "boxer_headgear", "none", "none", "#C54A4A", "boxing_glove", {
      weaponVariant: "team_glove", offhandVariant: "team_glove", // [S] 457 team mitts on the fists (propBuilder TEAM_GLOVE; audit 457 b.2)
      posePreset: "boxer",
      materialPreset: "legacy_toy",
    },
  ),
  "legacy.flag_bearer": vis(
    // [S] 459 a normal 1.00x man (audit 457 a.5: "a large bulky man (size 1.34) - TABS: a normal 1.00x man", card Size), not the 1.34 / 1.08 bulk
    // [S] 460 a white helmet with a gold band and a team crest (legacyDress FLAG_HELMET; audit 457 a.1)
    { scale: 1.0, bulk: 0.92, headSize: 1.05 }, "staff", "flag_helmet", "none", "banner_back", "#5C79D4", undefined, {
      weaponVariant: "charge_flag", // [S] 457 the team flag on a slim pole under a gold ball (propBuilder CHARGE_FLAG; audit 457 b.1)
      posePreset: "support",
      materialPreset: "legacy_toy",
    },
  ),
  "legacy.pharaoh": vis(
    // [S] 477: replace the slab build with the reference's slim trunk and long thin bare legs.
    { scale: 1.36, bulk: 0.82, torsoWidth: 0.92, headSize: 1.08, legLength: 1.3, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "staff", "modius", "none", "cape", "#E0B34A", "sword", {
      offhandVariant: "pharaoh_flail", // [S] 470 a striped flail with gold tassels in the off hand (propBuilder PHARAOH_FLAIL; audit 468 b.2)
      // kit audit 2026-12-18: a melee man now, no caster pose
      weaponVariant: "pharaoh_crook", // [S] 469 a striped team/gold crook with a curled hook (propBuilder PHARAOH_CROOK; audit 468 b.1)
      materialPreset: "secret_royal",
      fxPreset: "royal",
    },
  ),
  // The Wizard in the old look (the Custom Wizard's, kit audit 2026-12-18): sword in the right hand, the Wizard's crystal staff in the left, his pointed hat and a cape (the grey beard is the wood design's)
  "legacy.wizard": vis(
    { scale: 1.15, bulk: 0.95, headSize: 1.1 }, "sword", "wizard_hat", "none", "cape", "#5B7BD6", "staff", {
      offhandVariant: "wizard_staff",
      materialPreset: "secret_holy",
      bodyDetailLevel: "hero",
    },
  ),
  "legacy.chariot": vis(
    { scale: 1.42, bulk: 1.08, legLength: 0.82 }, "spear", "plume_helmet", "buckler", "chariot_cart", "#C7A85D", undefined, {
      posePreset: "mounted",
      materialPreset: "secret_royal",
    },
  ),
  "legacy.super_boxer": vis(
    // [S] 477: slim shirtless trunk and long thin legs, replacing the brute cut.
    { scale: 1.48, bulk: 0.84, torsoWidth: 0.92, headSize: 1.08, armLength: 1.08, legLength: 1.3, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "boxing_glove", "none", "none", "none", "#F0C24D", "boxing_glove", {
      weaponVariant: "glow_glove", offhandVariant: "glow_glove", // [S] 472 big glowing gold-white mitts on both fists (propBuilder GLOW_GLOVE; audit 468 b.1)
      posePreset: "boxer",
      materialPreset: "secret_hero",
      bodyDetailLevel: "hero",
    },
  ),

  // ═══════════════════════ GOOD ═══════════════════════
  "good.devout_gauntlet": vis(
    { scale: 1.08, bulk: 0.8, torsoWidth: 0.9, armLength: 1.08, legLength: 1.4, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "boxing_glove", "none", "none", "none", "#E3C76A", "boxing_glove", {
      posePreset: "boxer",
      weaponVariant: "devout_gauntlet", offhandVariant: "devout_gauntlet",
      materialPreset: "good_gold",
    },
  ),
  "good.celestial_aegis": vis(
    // [S] 487: a slim upright long-legged caster (good.celestial_aegis.blue.png), not a blocky crouched soldier.
    { scale: 1.12, bulk: 0.88, torsoWidth: 0.9, legLength: 1.4, upperLegWidth: 0.76, lowerLegWidth: 0.7 }, "none", "none", "none", "none", "#F0D87A", undefined, {
      // Empty casting hands, not a soldier's sword-and-board grip.
      posePreset: "caster",
      materialPreset: "good_gold",
    },
  ),
  "good.radiant_glaive": vis(
    // [S] 487: slender upright long-legged fighter (good.radiant_glaive.red.png: legs over half his height), not a broad crouch.
    { scale: 1.24, bulk: 0.92, torsoWidth: 0.92, armLength: 1.16, legLength: 1.38, upperLegWidth: 0.76, lowerLegWidth: 0.7 }, "shuriken_hand", "none", "none", "none", "#F2D55D", undefined, {
      weaponVariant: "radiant_glaive", weaponGripPreset: "default",
      materialPreset: "good_gold",
    },
  ),
  "good.righteous_paladin": vis(
    // [S] 486: tall long-legged armoured man, not the squat block (red.png: legs ~half his height).
    { scale: 1.3, bulk: 0.92, torsoWidth: 0.92, legLength: 1.38, upperLegWidth: 0.76, lowerLegWidth: 0.7 }, "hammer", "none", "kite", "cape", "#E8D89B", undefined, {
      weaponVariant: "paladin_hammer", weaponGripPreset: "default",
      posePreset: "monarch",
      materialPreset: "good_gold",
    },
  ),
  "good.divine_arbiter": vis(
    // [P] 486 card Size 1.00x: a slender caster below the Paladin (reference/factions/good.jpg), not a giant
    // [S] 488 (CONFIRM 487 a.1, red.png: long grey legs ~40% of his height): the Aegis's long-legged wobbler build, upright
    { scale: 1.12, bulk: 0.92, headSize: 1.16, torsoWidth: 0.92, legLength: 1.42, upperLegWidth: 0.78, lowerLegWidth: 0.72 }, "lightning_bolt", "none", "none", "none", "#F5D971", undefined, {
      posePreset: "caster",
      weaponVariant: "arbiter_book", weaponGripPreset: "default",
      materialPreset: "secret_holy",
      attachmentPreset: "none",
      fxPreset: "solar",
      stateVariants: { attacking: ["storm_flare"], "ability-active": ["storm_flare"] },
    },
  ),
  "good.sacred_elephant": vis(
    { scale: 2.56, bulk: 1.98, headSize: 1.42, legLength: 0.84 }, "none", "none", "none", "none", "#F3D88C", undefined, {
      posePreset: "vehicle",
      materialPreset: "good_gold",
      bodyDetailLevel: "hero",
    },
  ),

  // ═══════════════════════ EVIL ═══════════════════════
  "evil.shadow_walker": vis(
    // [S] 489 (b.2, card Off Hand None; evil.shadow_walker.blue.png): the off hand is empty, no second star
    { scale: 1.0, bulk: 0.84, armLength: 1.12 }, "dagger", "none", "none", "cape", "#5A487A", undefined, {
      // [S] 489 (b.1, evil.shadow_walker.red.png): the curved bone dagger, held point-down, in his main hand
      weaponVariant: "bone_dagger",
      posePreset: "duelist",
      materialPreset: "secret_ghost",
      attachmentPreset: "shadow_orbit",
      fxPreset: "spectral",
      stateVariants: { moving: ["shadow_orbit"], attacking: ["shadow_orbit"], "ability-active": ["shadow_orbit"] },
    },
  ),
  "evil.exiled_sentinel": vis(
    // [S] 489 (a.1): no great helm; his spiked cone hat is evilDress sentinelConeHat
    { scale: 1.14, bulk: 1.2 }, "sword", "none", "pavise", "cape", "#7B3434", undefined, {
      materialPreset: "evil_void",
    },
  ),
  "evil.mad_mechanic": vis(
    // [S] 491 (b.1, b.2; evil.mad_mechanic.red.png): a mechanical claw gauntlet on each hand (propBuilder MECHANIC_CLAW), no hammer or held bomb
    // [S] 499 (a.7; card Size 1.10x, reference/factions/evil.jpg 3rd figure, evil.mad_mechanic.red.png): a slim, ordinary man no broader than the
    // cultist beside him, not a slab-chested bruiser: his height to the card's 1.10x (scale 1.18 -> 1.1, the head kept its size), a narrow trunk
    // (bulk 1.16 -> .94, torso .84 wide) and thin arms (upper .78, fore .82) so the shirt shoulders and sleeves stop reading as blocks
    { scale: 1.1, bulk: 0.94, headSize: 1.12, torsoWidth: 0.84, upperArmWidth: 0.78, lowerArmWidth: 0.82 }, "boxing_glove", "none", "none", "none", "#8E5A3A", "boxing_glove", {
      weaponVariant: "mechanic_claw", offhandVariant: "mechanic_claw",
      posePreset: "support",
      materialPreset: "secret_bandit",
    },
  ),
  "evil.void_cultist": vis(
    { scale: 1.08, bulk: 0.96, headSize: 1.08 }, "staff", "none", "none", "none", "#6B52A8", undefined, {
      weaponVariant: "cultist_mace", // [S] 490 (b.1) a thin dark spiked-ball mace with team bands (propBuilder CULTIST_MACE)
      // [S] 493 (c.1, card "Bludgeon - Melee"): the mace is brought down in a heavy swing, not poked like a spear; it keeps its default grip
      weaponPresentationFamily: "heavy_swing", weaponGripPreset: "default",
      posePreset: "caster",
      materialPreset: "evil_void",
      attachmentPreset: "summoner",
      fxPreset: "spectral",
      stateVariants: { attacking: ["summon_orbs"], "ability-active": ["summon_orbs"] },
    },
  ),
  "evil.tempest_lich": vis(
    // [S] 494 (a.4, evil.tempest_lich.red.png): thin dark legs under the tunic (evilDress lichTunic)
    // [P] 496 (a.1, card Size 1.00x; lineup_evil): a man's height beside the 0.95x Shadow Walker (scale 1.0), not a head over the line (was 1.42)
    { scale: 1.05, bulk: 1.04, headSize: 1.14, upperLegWidth: 0.68, lowerLegWidth: 0.6 }, "staff", "none", "none", "none", "#86A7FF", undefined, {
      posePreset: "caster",
      materialPreset: "evil_void",
      attachmentPreset: "storm_halo",
      fxPreset: "spectral",
      stateVariants: { attacking: ["storm_flare"], "ability-active": ["storm_flare"] },
    },
  ),
  "evil.death_bringer": vis(
    // [S] 491 (b.1, b.2; evil.death_bringer.red.png): a gold warglaive in each fist (propBuilder WARGLAIVE), no greatsword
    // [S] 494 (a.1; card Size 1.20x, evil.death_bringer.red.png): a lanky man, not a bulky giant: a little over a man's height (rig ~2.3 -> ~1.75 m),
    // a narrow chest and thin long arms and legs; he stands upright with his arms out (duelist), not the giant's forward hunch
    { scale: 1.26, bulk: 0.9, headSize: 1.1, armLength: 1.2, legLength: 1.12, torsoWidth: 0.84, upperArmWidth: 0.7, lowerArmWidth: 0.68, upperLegWidth: 0.8, lowerLegWidth: 0.76 }, "greatsword", "none", "none", "cape", "#7D2E2E", "greatsword", {
      weaponVariant: "warglaive", offhandVariant: "warglaive",
      posePreset: "duelist",
      materialPreset: "secret_demon",
      attachmentPreset: "reaper_aura",
      fxPreset: "ember",
      stateVariants: { moving: ["reaper_trail"], attacking: ["reaper_trail", "reaper_arc"], "ability-active": ["reaper_trail", "reaper_arc"] },
    },
  ),
  "evil.void_monarch": vis(
    // [S] 491 (b.1, b.2; evil.void_monarch.red.png): a long bone sword with a spiked hilt ball in each fist (propBuilder MONARCH_SWORD), no staff
    // [S] 494 (a.1, card Size 1.10x; reference/factions/evil.jpg): a man's height, not a giant (rig 2.79 -> ~1.9 m)
    { scale: 1.2, bulk: 1.12, headSize: 1.14, armLength: 1.16 }, "staff", "none", "none", "cape", "#5A4A8E", "staff", {
      weaponVariant: "monarch_sword", offhandVariant: "monarch_sword",
      posePreset: "monarch",
      materialPreset: "evil_void",
      attachmentPreset: "shadow_orbit",
      fxPreset: "spectral",
      bodyDetailLevel: "hero",
      stateVariants: { moving: ["shadow_orbit"], attacking: ["shadow_orbit"], "ability-active": ["shadow_orbit"] },
    },
  ),
  // Custom faction: our Void Monarch, a copy of evil.void_monarch as it stood before the loop reached the Evil batch
  // The Dark Puppetmaster's Shadow Puppet: in the old look a small dark imp of a man, bare-handed, in the shadow walkers' ghost finish
  "custom.shadow_puppet": vis(
    { scale: 0.72, bulk: 0.8, headSize: 1.35, legLength: 0.9 }, "none", "none", "none", "none", "#3b2b59", undefined, {
      materialPreset: "secret_ghost",
      fxPreset: "spectral",
    },
  ),
  // Riders on foot (kit audit S8, rosterManifest riders): the old look; their wood designs draw them
  "renaissance.jouster_rider": vis({ scale: 1.1, bulk: 1.1 }, "lance", "none", "heater", "none", "#C0C0C0"),
  "secret.cavalry_rider": vis({ scale: 1.2, bulk: 1.1 }, "lance", "plume_helmet", "kite", "none", "#c4b28a"),
  "wild_west.lasso_foot": vis({ scale: 1.05, bulk: 1.0 }, "whip", "flat_hat", "none", "none", "#8B6A3D"),
  "secret.raptor_rider_foot": vis({ scale: 0.95, bulk: 0.9 }, "spear", "none", "round", "none", "#8B5A2B"),
  "dynasty.dragon_carrier": vis({ scale: 0.95, bulk: 1.0 }, "none", "none", "none", "none", "#B22222"),
  "viking.oarsman": vis({ scale: 0.95, bulk: 1.0 }, "club", "none", "none", "none", "#4682B4"),
  "legacy.chariot_driver": vis({ scale: 1.0, bulk: 1.0 }, "sword", "none", "round", "none", "#C7A85D"),
  "custom.void_monarch": vis(
    { scale: 2.08, bulk: 1.46, headSize: 1.14, armLength: 1.16 }, "staff", "none", "none", "cape", "#5A4A8E", undefined, {
      posePreset: "monarch",
      materialPreset: "evil_void",
      attachmentPreset: "shadow_orbit",
      fxPreset: "spectral",
      bodyDetailLevel: "hero",
      stateVariants: { moving: ["shadow_orbit"], attacking: ["shadow_orbit"], "ability-active": ["shadow_orbit"] },
    },
  ),
};

export function getUnitVisual(id: string): UnitVisualConfig {
  const presetVisual = getPresetVisual(id);
  if (presetVisual) return presetVisual;
  if (UNIT_VISUALS[id]) return UNIT_VISUALS[id];

  const def = getUnit(id);
  if (def) {
    throw new Error(`Missing authored visual config for ${id}`);
  }

  return inferUnitVisual(id);
}

function validateVisualCoverage(): void {
  const missing = ROSTER_MANIFEST
    .map((unit) => unit.id)
    .filter((id) => !UNIT_VISUALS[id] && !getPresetVisual(id));

  if (missing.length > 0) {
    throw new Error(`Roster units missing authored visuals: ${missing.join(", ")}`);
  }
}

function getPresetVisual(id: string): UnitVisualConfig | null {
  const def = getUnit(id);
  const preset = def?.visualPreset;
  if (!preset) return null;

  switch (preset) {
    case "iconic_zeus":
      // [S] a bolt crackling in each fist (384; card Off Hand Thunderbolt Throw)
      // [S] 388 no cape (ancient.zeus.red.png: the toga alone over his left shoulder; critic 387: a dark slab off that shoulder)
      return vis({ scale: 1.7, bulk: 1.08, headSize: 1.16, armLength: 1.16 }, "lightning_bolt", "laurel", "none", "none", "#f7dd6f", "lightning_bolt", {
        posePreset: "caster", materialPreset: "secret_holy", attachmentPreset: "storm_halo", fxPreset: "none", // [S] 388 no solar haze: its particles greyed the toga across his chest (ancient.zeus.red.png shows none)
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["storm_flare"], "ability-active": ["storm_flare"] },
      });
    case "iconic_thor":
      // [S] 477: slim Wobbler trunk and long thin legs under the knee trousers.
      return vis({ scale: 1.68, bulk: 0.84, torsoWidth: 0.92, headSize: 1.1, armLength: 1.06, legLength: 1.3, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "hammer", "winged_band", "none", "cape", "#8ec7ff", undefined, {
        weaponVariant: "mjolnir", // [S] 474 a short mallet with a chest-sized block head (propBuilder MJOLNIR; audit 468 thor b.1)
        posePreset: "duelist", materialPreset: "secret_royal", attachmentPreset: "storm_halo", fxPreset: "wind",
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["storm_flare"], "ability-active": ["storm_flare"] },
      });
    case "iconic_mammoth":
      return vis({ scale: 2.9, bulk: 2.1, headSize: 1.5, legLength: 0.82 }, "none", "none", "none", "mount_mammoth", "#8b7355", undefined, {
        posePreset: "vehicle", materialPreset: "secret_beast",
      });
    case "iconic_scarecrow":
      // [S] full-head sack mask with team button eyes (340; farmer.scarecrow.blue.png), not a brim hat. [S] a black crow in each fist, no crossbow (341; farmer.scarecrow.red.png)
      return vis({ scale: 1.34, bulk: 0.76, armLength: 1.34, legLength: 1.05 }, "crow", "sack_mask", "none", "scarecrow_post", "#d5a743", "crow", {
        posePreset: "archer", materialPreset: "secret_festive", attachmentPreset: "crow_swarm", fxPreset: "wind",
        stateVariants: { attacking: ["crow_swarm"], "ability-active": ["crow_swarm"] },
      });
    case "iconic_reaper":
      return vis({ scale: 1.92, bulk: 1.5, headSize: 1.12, armLength: 1.18 }, "scythe", "none", "none", "cape", "#3a1420", undefined, {
        posePreset: "giant", materialPreset: "secret_ghost", attachmentPreset: "reaper_aura", fxPreset: "spectral",
        bodyDetailLevel: "hero",
        stateVariants: { moving: ["reaper_trail"], attacking: ["reaper_trail", "reaper_arc"], "ability-active": ["reaper_trail", "reaper_arc"] },
      });
    case "iconic_quick_draw":
      // [S] 445 one revolver, the off hand empty (card Off Hand N/A; wild_west.quick_draw.red.png; audit 444 b.1)
      return vis({ scale: 1.08, bulk: 0.94, armLength: 1.12 }, "flintlock", "flat_hat", "none", "cape", "#a56c34", undefined, {
        // [S] 446 the gun is the long dark revolver (propBuilder REVOLVER; card "Colt Navy M1851 Revolver"; critic 445 b.2), not the flintlock cut
        weaponVariant: "revolver",
        // [S] 447 no smoke ball at the fist: each shot's own small flash (simulationSystem QUICK_FAN; critic 446 c.2)
        posePreset: "duelist", materialPreset: "secret_bandit",
      });
    case "iconic_chronomancer":
      // [S] 489 (a.6, good.chronomancer.red.png: an upright slender figure, the belt-to-sole about half his height): the long-legged slim build
      return vis({ scale: 1.3, bulk: 0.9, headSize: 1.1, torsoWidth: 0.9, legLength: 1.4, upperLegWidth: 0.76, lowerLegWidth: 0.7 }, "boxing_glove", "none", "none", "none", "#b8e6ff", "boxing_glove", {
        weaponVariant: "time_gauntlet", offhandVariant: "time_gauntlet", weaponGripPreset: "default",
        // [S] 486 the small attack-only torso hoop gives way to the big back ring (goodDress chronoBackRing)
        posePreset: "caster", materialPreset: "secret_ice", attachmentPreset: "none", fxPreset: "wind",
      });
    case "iconic_dark_peasant":
      // [S] 473 the generic Wobbler peasant body at card Size 1.15x (audit 468 dark_peasant a.1: "build: a hulking slab-armoured giant - TABS: the lanky
      // generic Wobbler peasant body, 1.15x"; legacy.dark_peasant.red.png): the Peasant's lanky cut (slim trunk, legs half his height, thin limbs) at 1.15,
      // standing upright as a caster in place of the 2.08 hunched giant
      return vis({ scale: 1.15, bulk: 0.82, torsoWidth: 0.92, headSize: 1.1, armLength: 1.06, legLength: 1.16, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "none", "none", "none", "none", "#3b2b59", undefined, {
        // [S] 474 a bare team head under messy brown hair (audit 468 a.2): no hood, no ruff cape, the plain team body in place of the ghost lavender
        posePreset: "caster", materialPreset: "legacy_toy", attachmentPreset: "shadow_orbit", fxPreset: "spectral",
        bodyDetailLevel: "hero",
        stateVariants: { moving: ["shadow_orbit"], attacking: ["shadow_orbit"], "ability-active": ["shadow_orbit"] },
      });
    case "custom_dark_puppetmaster":
      // Custom faction: the Dark Puppetmaster's old look, a copy of iconic_dark_peasant as of iteration 474 (the loop owns that one, not this)
      return vis({ scale: 1.15, bulk: 0.82, torsoWidth: 0.92, headSize: 1.1, armLength: 1.06, legLength: 1.16, upperLegWidth: 0.88, lowerLegWidth: 0.8 }, "none", "none", "none", "none", "#3b2b59", undefined, {
        posePreset: "caster", materialPreset: "legacy_toy", attachmentPreset: "shadow_orbit", fxPreset: "spectral",
        bodyDetailLevel: "hero",
        stateVariants: { moving: ["shadow_orbit"], attacking: ["shadow_orbit"], "ability-active": ["shadow_orbit"] },
      });
    case "iconic_super_peasant":
      // [S] 473 a man's size at card Size 1.15x (audit 468 super_peasant a.1: "scale: the blond giant towers about twice his neighbours' height - TABS:
      // 1.15x, barely taller than a man"; reference/factions/legacy.jpg): the Peasant's lanky cut at 1.15 in place of the 2.02 giant, standing as a boxer
      return vis({ scale: 1.15, bulk: 0.86, torsoWidth: 0.94, headSize: 1.08, armLength: 1.08, legLength: 1.16, upperLegWidth: 0.9, lowerLegWidth: 0.82 }, "none", "none", "none", "cape", "#f3d45a", undefined, {
        posePreset: "boxer", materialPreset: "secret_hero", attachmentPreset: "super_aura", fxPreset: "solar",
        bodyDetailLevel: "hero",
        stateVariants: { moving: ["super_aura"], attacking: ["super_aura"], "ability-active": ["super_aura"] },
      });
    case "iconic_hwacha":
      return vis({ scale: 1.55, bulk: 1.7, legLength: 0.72 }, "none", "conical_hat", "none", "hwacha_rack", "#8b4513", undefined, {
        posePreset: "vehicle", materialPreset: "secret_bandit",
      });
    case "iconic_da_vinci_tank":
      return vis({ scale: 2.0, bulk: 2.2, legLength: 0.52 }, "none", "none", "none", "tank_body", "#8b7355", undefined, {
        posePreset: "vehicle", materialPreset: "secret_holy",
      });
    case "iconic_legacy_tank":
      return vis({ scale: 2.2, bulk: 2.4, legLength: 0.48 }, "none", "none", "none", "tank_body", "#5f6f52", undefined, {
        posePreset: "vehicle", materialPreset: "secret_bandit",
      });
    case "iconic_monkey_king":
      // [S] 416 his staff is dynastyDress MONKEY_STAFF on the Monk's level carry, not the shared bo_staff
      // [S] 420 the torus crown is off: his gold circlet with two feather antennae is dynastyDress MONKEY_CROWN
      // [R] 430 no cape: the khaki panel on his back (CONFIRM 429 a.2); his robe is team all round (dynastyDress MONKEY_ROBE)
      // [R] 432 the slim wobbler build at about his card size (CONFIRM 422/429/430 a: bulky, 1.45x the soldiers' height, 2x their width; spec at
      // dynastyDress MONKEY_BUILD): scale 1.72 -> 1.25 (the samurai and monk are 1.1), bulk 1.18 -> .85
      return vis({ scale: 1.25, bulk: 0.85, headSize: 1.14, armLength: 1.28 }, "none", "none", "none", "none", "#9a6a2d", undefined, {
        posePreset: "duelist", materialPreset: "secret_royal", attachmentPreset: "hero_halo", fxPreset: "royal",
        bodyDetailLevel: "hero",
        stateVariants: { moving: ["halo_flare"], attacking: ["halo_flare"], "ability-active": ["halo_flare"] },
      });
    case "iconic_pirate_queen":
      // [S] 425 a sabre in the off hand (card Off Hand / Appearance "a jewel-embedded custom Sabre"), the curved CUTLASS build, in place of the pistol rod
      // [S] 427 no hat: her head is the team bandana over one eye (pirateDress QUEEN_BANDANA)
      return vis({ scale: 1.72, bulk: 1.24, headSize: 1.08, armLength: 1.08 }, "cutlass", "none", "none", "cape", "#ff4f8a", "cutlass", {
        posePreset: "duelist", materialPreset: "secret_pirate", attachmentPreset: "quickdraw_smoke",
        weaponVariant: "queen_cutlass", // [S] 430 her main-hand cutlass is the big broad curved one (propBuilder QUEEN_CUTLASS)
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["quickdraw_smoke"] },
      });
    case "secret_ballooner":
      // [S] 503 (b.1) Ballooner Grab is unarmed (card Main Hand / Off Hand): no dagger (it drew as a shuriken), glue mitts (secretDress)
      // [S] 516 (a.1) longer legs (legLength 1.2, slimmer thighs): the knee rides higher, so the knee pantaloons end there and the tan stockings
      // run the lower fifth of him (secret.ballooner.blue.png)
      return vis({ scale: 1.0, bulk: 0.9, armLength: 1.1, legLength: 1.2, upperLegWidth: 0.9 }, "none", "none", "none", "balloon", "#ff9db5", undefined, {
        posePreset: "support", materialPreset: "secret_festive", fxPreset: "wind", attachmentPreset: "ghost_trail",
        stateVariants: { moving: ["ghost_stream"], "ability-active": ["ghost_stream"] },
      });
    case "secret_bomb_on_a_stick":
      // [S] 501 (b.1) a pole longer than him in both hands topped by a big black bomb in orange rope bands with a lit fuse (propBuilder BOMB_STICK on
      // the halberd's two-handed grip, as the fan bearer's GIANT_FAN), not a fist bomb
      return vis({ scale: 1.0, bulk: 1.0, armLength: 1.1 }, "halberd", "none", "none", "none", "#3a3a3a", undefined, {
        materialPreset: "secret_bandit", weaponVariant: "bomb_stick",
        stateVariants: { attacking: ["lit_fuse"], "ability-active": ["lit_fuse"] },
      });
    case "secret_fan_bearer":
      // [S] 500 (b.1) a pole longer than him with a huge flat team half-oval fan on a crescent mount, two-handed (propBuilder GIANT_FAN on the
      // halberd's grip); the hand fan's closed/open swap is off, the gust ring stays
      return vis({ scale: 1.0, bulk: 0.9, armLength: 1.15 }, "halberd", "none", "none", "none", "#ead8a6", undefined, {
        posePreset: "caster", materialPreset: "secret_holy", attachmentPreset: "fan_bearer", fxPreset: "wind", weaponVariant: "giant_fan",
        stateVariants: { "ability-active": ["gust_ring"] },
      });
    case "secret_raptor":
      return vis({ scale: 1.2, bulk: 0.95, headSize: 0.95, armLength: 0.7, legLength: 1.2 }, "none", "none", "none", "none", "#7c8a4b", undefined, {
        posePreset: "beast", materialPreset: "secret_beast",
      });
    case "secret_teacher":
      // [S] 501 (b.1) a spadroon, a very long thin blade over a gold swept hilt, one-handed (propBuilder SPADROON on the rapier), not the katana
      // [S] 512 (a.4) no monk_robe special: its orange torso box and shoulder drape read as a yellow slab on a plain team jacket
      return vis({ scale: 1.12, bulk: 0.95, armLength: 1.15 }, "rapier", "none", "none", "none", "#3b3b3b", undefined, {
        posePreset: "duelist", materialPreset: "secret_bandit", weaponVariant: "spadroon",
      });
    case "secret_jester":
      return vis({ scale: 1.0, bulk: 0.88, headSize: 1.08 }, "dagger", "jester_cap", "none", "none", "#d43d3d", "dagger", {
        posePreset: "duelist", materialPreset: "secret_festive", weaponVariant: "jester_dagger", offhandVariant: "jester_dagger",
      });
    case "secret_ball_n_chain":
      return vis({ scale: 1.22, bulk: 1.25 }, "flail", "none", "none", "none", "#5d5d5d", undefined, {
        posePreset: "spinner", materialPreset: "secret_bandit",
      });
    case "secret_chu_ko_nu":
      // [S] 501 (b.1) a boxy repeating crossbow: square stock, box magazine on top with a lever, a wide swept bow arm (propBuilder REPEATING_CROSSBOW)
      // [S] 503 (a.1) no hat: a topknot bun and headband (secretDress chuKoNuTopknot)
      return vis({ scale: 1.0, bulk: 0.95, armLength: 1.05 }, "crossbow", "none", "none", "quiver_back", "#7e4b2d", undefined, {
        posePreset: "archer", materialPreset: "secret_bandit", attachmentPreset: "crossbow_ready", weaponVariant: "repeating_crossbow",
        stateVariants: { attacking: ["crossbow_bolt"] },
      });
    case "secret_executioner":
      // [S] 500 (b.1) a two-handed pole axe taller than him, a grey bearded crescent at the top (propBuilder EXECUTIONER_AXE on the halberd's chop)
      // [S] 513 (a.1) a lanky Wobbler 1.2x his size (card Size 1.20x; secret.executioner.jpg: tall and thin, long straight legs, a narrow trunk), not
      // the 1.42 squat slab: the slim long-legged cut (bulk .9, torsoWidth .9, legLength 1.3, thin thighs and shins), upright (PA _buildIdlePose)
      return vis({ scale: 1.22, bulk: 0.9, torsoWidth: 0.9, headSize: 1.05, legLength: 1.3, upperLegWidth: 0.9, lowerLegWidth: 0.82 }, "halberd", "none", "none", "cape", "#4a1f1f", undefined, {
        posePreset: "duelist", materialPreset: "secret_demon", weaponVariant: "executioner_axe",
      });
    case "secret_shouter":
      // [R] 513 (a.1) a standard lanky Wobbler (card Size 1.05x; secret.shouter.red.png: crotch to sole ~43% of his height, slim hips), not the
      // 1.35 squat hulk: the slim long-legged cut of the other lanky men (legLength 1.3, thin thighs and shins)
      return vis({ scale: 1.1, bulk: 0.88, torsoWidth: 0.95, headSize: 1.08, legLength: 1.3, upperLegWidth: 0.92, lowerLegWidth: 0.82 }, "none", "none", "none", "cape", "#92d7ff", undefined, {
        posePreset: "shouter", materialPreset: "secret_holy", attachmentPreset: "shouter", fxPreset: "wind",
        stateVariants: { attacking: ["shout_ring"], "ability-active": ["shout_ring"] },
      });
    case "secret_taekwondo":
      // [S] 518 (a.6) no bandana: his own hair and topknot (secretDress taekwondoHair)
      return vis({ scale: 1.05, bulk: 0.9, legLength: 1.1 }, "none", "none", "none", "none", "#f6f6f6", undefined, {
        posePreset: "duelist", materialPreset: "secret_holy",
      });
    case "secret_raptor_rider":
      // [S] 519 (b.2) the plank shield with lashed bones and a skull on the off arm (propBuilder PLANK_SHIELD)
      // [S] 526 (a.2) no bone mask: his bare team face under brown shoulder-length hair (secretDress raptorRiderHair)
      return vis({ scale: 1.24, bulk: 0.88, torsoWidth: 0.8, torsoDepth: 0.82, armLength: 1.18, upperArmWidth: 0.76, lowerArmWidth: 0.72 }, "spear", "none", "plank", "raptor_mount", "#8c6b45", undefined, {
        posePreset: "mounted", materialPreset: "secret_beast", weaponVariant: "raptor_spear",
      });
    case "secret_cheerleader":
      // [S] 518 (a.5) no bandana: her own short team hair (secretDress cheerleaderHair)
      return vis({ scale: 0.95, bulk: 0.88 }, "pom_pom", "none", "none", "none", "#f0d66a", "pom_pom", {
        posePreset: "support", materialPreset: "secret_festive", attachmentPreset: "cheerleader",
        stateVariants: { moving: ["pom_streamers"], attacking: ["pom_streamers"], "ability-active": ["pom_streamers"] },
      });
    case "secret_cupid":
      // [S] 516 (b.1) the Heart Bow (propBuilder HEART_BOW): orange, pink hearts along both limbs and at the tips
      return vis({ scale: 0.9, bulk: 0.85, armLength: 1.08 }, "bow", "none", "none", "wings", "#ffbfd1", undefined, {
        posePreset: "archer", materialPreset: "secret_holy", attachmentPreset: "bow_ready", wingStyle: "cupid", weaponVariant: "heart_bow",
        stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
      });
    case "secret_mace_spinner":
      // [S] 520 (b.2) the cross-body mace and the hip mace are off: one upright mace in each fist (secretDress SpinnerMaces, RuntimeUnit._tendSpinnerMaces)
      // [S] 520 (a.2) the team "helmet" cap is off: his round grey closed helm is secretDress maceSpinnerHelm
      return vis({ scale: 1.1, bulk: 1 }, "none", "none", "none", "none", "#8e8e8e", undefined, {
        posePreset: "spinner", materialPreset: "secret_bandit",
      });
    case "secret_clams":
      return vis({ scale: 1.2, bulk: 0.86, torsoWidth: 0.88, torsoDepth: 0.82, armLength: 1.13, legLength: 1.22, upperLegWidth: 0.84, lowerLegWidth: 0.8 }, "none", "none", "none", "clam_shell", "#8db4be", undefined, {
        posePreset: "support", materialPreset: "secret_holy", attachmentPreset: "summoner",
        stateVariants: { attacking: ["summon_orbs"], "ability-active": ["summon_orbs"] },
      });
    case "secret_present_elf":
      // [S] 519 (b.1) the small hand box off: the big present is held before the chest (secretDress presentElfPresent)
      return vis({ scale: 0.95, bulk: 0.88 }, "none", "none", "none", "none", "#7ad957", undefined, {
        posePreset: "support", materialPreset: "secret_festive", attachmentPreset: "present_elf",
        stateVariants: { attacking: ["present_spark"], "ability-active": ["present_spark"] },
      });
    case "secret_ice_mage":
      // [S] 519 (b.1) no staff: she throws her icicles from empty open hands (secret.ice_mage.red.png, card Main Hand "Icicle Throw")
      return vis({ scale: 1.08, bulk: 0.95 }, "none", "none", "none", "none", "#87d8ff", undefined, {
        // [S] 526 (a.5) team skin, not the pale secret_ice tint (secret.ice_mage.blue.png); her sleeves are secretDress iceMageSleeves
        posePreset: "caster", materialPreset: "default", attachmentPreset: "summoner", fxPreset: "frost",
        stateVariants: { attacking: ["summon_orbs"], "ability-active": ["summon_orbs"] },
      });
    case "secret_infernal_whip":
      // [S] 519 (b.1) the stick whip off: his chain whip hangs from the fist and lies out over the ground (secretDress CHAIN_WHIP, RuntimeUnit._tendChainWhip)
      return vis({ scale: 1.12, bulk: 1.0, armLength: 1.15 }, "none", "none", "none", "none", "#ff7a2f", undefined, {
        posePreset: "duelist", materialPreset: "secret_demon", attachmentPreset: "infernal_whip", fxPreset: "ember",
        stateVariants: { attacking: ["flame_lash"], "ability-active": ["flame_lash"] },
      });
    case "secret_bank_robbers":
      // [S] 527 (a.5) long-legged Wobblers under the safe (secret.bank_robbers.png): legLength 1.22, the straight stance in ProceduralAnimator ROBBER_STANCE
      // [P] 531 (b.4) armLength 1 -> 1.3 (both robbers): the straight-armed reach lifts the safe a forearm clear of the hats
      return vis({ scale: 1.08, bulk: 1.08, legLength: 1.22, armLength: 1.3 }, "flintlock", "cowboy_hat", "none", "safe_bundle", "#5b5b5b", "flintlock", {
        posePreset: "support", materialPreset: "secret_bandit", attachmentPreset: "bank_robbers",
        stateVariants: { attacking: ["loot_flash"] },
      });
    case "secret_witch":
      // [S] 528 (b.1) the Witch Staff: a knobbly branch under a big team mushroom cap (propBuilder buildWitchStaff)
      // [S] 530 (a.2) no witch_hat: her brimless team hood-hat is secretDress witchHoodHat
      return vis({ scale: 1.05, bulk: 0.95, headSize: 1.08 }, "staff", "none", "none", "cape", "#7d5ba6", undefined, {
        weaponVariant: "witch_staff", posePreset: "caster", materialPreset: "secret_ghost", attachmentPreset: "summoner", fxPreset: "spectral",
        stateVariants: { attacking: ["summon_orbs"], "ability-active": ["summon_orbs"] },
      });
    case "secret_banshee":
      // [S] 528 (b.1) no wings: TABS's Banshee has empty hands circled by spirit rings (secretDress bansheeSpiritRings)
      // [S] 537 (a.2) no hood hat: her team fan crown is secretDress bansheeCrown
      return vis({ scale: 1.12, bulk: 0.88, armLength: 1.08 }, "none", "none", "none", "none", "#e8ecff", undefined, {
        posePreset: "support", materialPreset: "secret_ghost", attachmentPreset: "ghost_trail", fxPreset: "spectral",
        stateVariants: { moving: ["ghost_stream"], "ability-active": ["ghost_stream"] },
      });
    case "secret_necromancer":
      // [S] 528 (b.1) the Necromancer Knife, a hooked sickle blade on a team grip, not the bone mage's skull staff (propBuilder buildNecroKnife)
      // [S] 536 (a.2) no hood hat: his horned team cap and lank hair are secretDress necromancerHornCap
      return vis({ scale: 1.12, bulk: 0.95, headSize: 1.08 }, "dagger", "none", "none", "cape", "#ddd4bf", undefined, {
        weaponVariant: "necro_knife", posePreset: "caster", materialPreset: "secret_bone", attachmentPreset: "summoner", fxPreset: "spectral",
        stateVariants: { attacking: ["summon_orbs"], "ability-active": ["summon_orbs"] },
      });
    case "secret_solar_architect":
      // [S] 528 (a.2) the sun halo is secretDress solarArchitectHalo; the small torus halo special retired
      // [S] 529 (b.1, b.2) a short white-and-gold wand with a gold end ring in each fist (propBuilder SOLAR_WAND), not the long orb staff
      // [S] 533 (a.1) bald: no laurel hat, so no brown hair cap and no green wreath (card Appearance "The Solar Architect is bald")
      return vis({ scale: 1.18, bulk: 0.98 }, "sword", "none", "none", "none", "#f7dd6f", "sword", {
        weaponVariant: "solar_wand", offhandVariant: "solar_wand", posePreset: "caster", materialPreset: "secret_holy", attachmentPreset: "hero_halo", fxPreset: "solar",
        stateVariants: { attacking: ["halo_flare"], "ability-active": ["halo_flare"] },
      });
    case "secret_wheelbarrow_dragon":
      // [S] 531 (a.3) no straw hat: the driver wears the Traveller's brown afro (tribalDress dressAfro, unitFactory)
      // [S] 532 (a.4) a lanky Traveller, not a slab-torsoed giant: slim (bulk 1.35 -> .78), long arms and legs (secretDress barrowDriverOveralls dresses him)
      return vis({ scale: 1.42, bulk: 0.78, armLength: 1.12, legLength: 1.14 }, "none", "none", "none", "dragon_cart", "#7f4c2c", undefined, {
        posePreset: "mounted", materialPreset: "secret_beast", attachmentPreset: "dragon_cart_fx", fxPreset: "ember",
        stateVariants: { attacking: ["dragon_glow"], "ability-active": ["dragon_glow"] },
      });
    case "secret_skeleton_giant":
      // [S] 527 (b.1) the Giant Stiffy Sword in his main hand (propBuilder buildGiantStiffySword)
      // [S] 528 (b.2) the Stiffy Shield on his off arm: a round team board, dark rim and dark studs (propBuilder STIFFY_SHIELD, STIFFY_UPRIGHT)
      // [P] 533 (a.3) scale 2.35 -> 3.0 toward TABS Size 3x
      // [S] 534 (a.1) long thin bone legs, legLength .92 -> 1.2 (unitFactory GIANT_BUILD)
      // [P] 535 (a.1, fallout of 5144914b) bulk 1.7 -> 1.2: the rib cage read about two heads wide (TABS a thin rib cage)
      return vis({ scale: 3.0, bulk: 1.2, headSize: 1.15, armLength: 1.12, legLength: 1.2 }, "sword", "none", "stiffy", "giant_bones", "#e5ddd0", undefined, {
        weaponVariant: "giant_stiffy_sword", posePreset: "giant", materialPreset: "secret_bone", attachmentPreset: "giant_aura", fxPreset: "spectral",
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["giant_shards"], "ability-active": ["giant_shards"] },
      });
    case "secret_bomb_cannon":
      return vis({ scale: 1.55, bulk: 1.65, legLength: 0.7 }, "none", "none", "none", "none", "#4a4a4a", undefined, {
        posePreset: "vehicle", materialPreset: "secret_bandit",
      });
    case "secret_cavalry":
      // [S] 527 (b.1) a flagged leaf-bladed spear, not the striped jousting lance (propBuilder buildCavalrySpear)
      return vis({ scale: 1.32, bulk: 1.15 }, "lance", "plume_helmet", "kite", "mount_horse", "#c4b28a", undefined, {
        weaponVariant: "cavalry_spear", posePreset: "mounted", materialPreset: "secret_royal",
      });
    case "secret_vlad":
      // [S] 527 (b.1) a giant whittled log with a pale pencil point (propBuilder buildVladLog)
      // [S] 528 (a.1) the crown is secretDress vladCrown (dark iron, star badge, spike fan), not the shared gold crown hat
      // [S] 537 (a.6) no dark vampire collar: his brown fur collar is secretDress vladCoat (VLAD_COAT collarH)
      return vis({ scale: 1.4, bulk: 1.22, headSize: 1.08 }, "spear", "none", "none", "none", "#822f2f", undefined, {
        weaponVariant: "vlad_log", posePreset: "duelist", materialPreset: "secret_pirate", fxPreset: "spectral",
      });
    case "secret_gatling_gun":
      return vis({ scale: 1.6, bulk: 1.75, legLength: 0.7 }, "none", "none", "none", "none", "#6f5f48", undefined, {
        posePreset: "vehicle", materialPreset: "secret_pirate",
      });
    case "secret_blackbeard":
      // [S] 543 (a.5) BB_STRETCH: the card's "stretched version of the normal wobbler ... about twice the size of the average unit" (audit 538 a.5: "man-sized
      // at lineup distance"). The uniform scale stays (its row is closed); the rig itself is drawn out before anything hangs on it: the trunk 1.32 long,
      // the legs 1.18 (from the .92 default) and the arms 1.18, the chest slimmer (bulk 1.28 -> 1.12), so his head stands about 2.2 men up and he reads
      // long and lean, not a man blown up. The coat, beard, gloves, peg and anchors are all hung on this rig after it is built.
      return vis({ scale: 1.95, bulk: 1.12, headSize: 1.08, torsoLength: 1.32, legLength: 1.18, armLength: 1.18 }, "cutlass", "tricorn", "none", "cape", "#5d3a1f", "cutlass", {
        // [S] 538 (b.1) a giant dark grey anchor in the main fist in place of the cutlass (propBuilder BB_ANCHOR)
        // [S] 539 (b.2) the same anchor in the off fist in place of the chest flintlock (card Off Hand "Blackbeard's Anchor")
        weaponVariant: "blackbeard_anchor", offhandVariant: "blackbeard_anchor",
        // [S] 540 (c.2) the anchors are swung, not thrust (audit 538: "one-handed rapier thrust - TABS: heavy anchor swing"; secret.blackbeard.jpg):
        // the heavy-weapon family, its big overhead-to-ground swing and its weighted carry, in place of the cutlass's
        weaponPresentationFamily: "heavy_swing",
        posePreset: "duelist", materialPreset: "secret_pirate", attachmentPreset: "quickdraw_smoke",
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["quickdraw_smoke"] },
      });
    case "secret_samurai_giant":
      // [S] 552 (a.4) slim shins under the shin guards (secretDress SAMURAI_SUNEATE)
      // [S] 553 (a.6: "stands less than twice Shogun's body height in lineup_secret_4 - TABS: towering giant around 3x baseline, more than twice
      // the 1.2x Shogun"; card Size 3.00x against the Shogun's 1.2x; secret.samurai_giant.blue.png: sole to hip about half his height under the
      // hakama): the rig drawn out to the giants' own height (probe 552: head top 3.25 m against the Shogun's 2.17 m and the Tree Giant's ~4.9 m),
      // scale 2.3 -> 2.9 and legs .95 -> 1.2, so he stands well over twice the Shogun, level with the other giants (probe: head top ~4.75 m)
      // [S] 554 (a.1: "a squat giant with a slab torso about as wide as it is tall ... short thick legs - TABS: a lanky magnified samurai with a
      // narrow torso, a straight hakama to the knee and long thin shins"; secret.samurai_giant.red.png: about eight helmet-widths tall, the trunk
      // some two and a half heads long and half again a head wide, the legs half the height; probe 553: head top 4.77, hip 2.41, head .97 wide,
      // trunk 1.47 wide x 1.67 tall, so five heads tall with a square trunk): the trunk drawn out (torsoLength 1.4) and thinned (bulk 1.75 -> 1.4,
      // thighs .8, head .95), the legs longer (1.2 -> 1.4), the whole cut back to scale 2.45 so he stands as tall as before (probe: head top 4.77, hip
      // 2.39, trunk 1.22 wide x 1.75 tall, hakama ~1 m wide against 2.1)
      return vis({ scale: 2.45, bulk: 1.4, torsoLength: 1.4, headSize: 0.95, armLength: 1.15, legLength: 1.4, upperLegWidth: 0.8, lowerLegWidth: 0.5 }, "katana", "samurai_helmet", "none", "cape", "#b53333", undefined, {
        weaponVariant: "giant_katana",
        posePreset: "giant", materialPreset: "secret_royal", attachmentPreset: "giant_aura", fxPreset: "royal",
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["giant_shards"], "ability-active": ["giant_shards"] },
      });
    case "secret_ullr":
      // [S] 541 (b.1) a double-headed axe in each fist, no bow, no quiver, no drawn arrow (propBuilder ULLR_AXE); he throws them (weapon family throw)
      // [S] 543 (a.1) no viking helmet: his snow cap and mane are secretDress ULLR_CAP
      return vis({ scale: 1.28, bulk: 1.05, armLength: 1.08 }, "axe", "none", "none", "cape", "#9cd5ff", "axe", {
        weaponVariant: "ullr_axe", offhandVariant: "ullr_axe", weaponPresentationFamily: "throw",
        // [S] 551 (a.7; secret.ullr.jpg: trunk, arms and trousers in the full team colour, the frost only in his cap, beard and axes): the whole-body
        // secret_frost preset in place of secret_ice, which blended the body 60% toward a pale ice blue (unitFactory resolveMaterialTint);
        // 551.1c and no frost fx, whose pulse (runtimeUnit _applyFxPreset) lit the whole body pale ice blue every frame
        posePreset: "duelist", materialPreset: "secret_frost", fxPreset: "none",
      });
    case "secret_lady_red_jade":
      // [S] 541 (b.1) one guandao upright in both fists on the halberd's two-handed grip, no second sword (propBuilder GUANDAO)
      // [S] 550 (a.4) tall and slim, not stocky (card Appearance "a substantially tall wobbler"; secret.lady_red_jade.red.png: the legs about half
      // her height under a knee-length skirt, a narrow trunk no wider than the hips): the rig drawn out under the same scale, legs 1.38, trunk 1.12,
      // girth 1.18 -> .9, so she stands a head over the Shogun and reads lean (probe 550: head top 2.14 m, as tall as the Shogun's 2.17 m)
      return vis({ scale: 1.52, bulk: 0.9, headSize: 1.0, legLength: 1.38, torsoLength: 1.12 }, "halberd", "none", "none", "cape", "#cf2f2f", undefined, {
        weaponVariant: "guandao", materialPreset: "secret_royal", fxPreset: "royal",
        bodyDetailLevel: "hero",
      });
    case "secret_sensei":
      // [S] 539 (a.1) no cone hat: the team hood-helmet is secretDress senseiHood
      return vis({ scale: 1.32, bulk: 1.0, armLength: 1.1 }, "shuriken_hand", "none", "none", "monk_robe", "#f5e4b4", "shuriken_hand", {
        posePreset: "duelist", materialPreset: "secret_holy",
        // [S] 540 (b.1) a many-pointed star in each fist (propBuilder SENSEI_SHURIKEN)
        weaponVariant: "sensei_shuriken", offhandVariant: "sensei_shuriken",
      });
    case "secret_shogun":
      return vis({ scale: 1.58, bulk: 1.3, headSize: 1.08 }, "katana", "samurai_helmet", "none", "banner_back", "#a42323", undefined, {
        weaponVariant: "two_hand_katana",
        posePreset: "duelist", materialPreset: "secret_royal", fxPreset: "royal",
        bodyDetailLevel: "hero",
      });
    case "secret_tree_giant":
      // [S] 551 (a.6: "stands roughly twice as tall as the smaller units in the same row - the TABS card specifies 3.5x baseline scale"): the whole
      // giant drawn up 2.45 -> 2.85 (probe 551: head top 4.2 -> ~4.9 m), still under the Ice Giant's head (~5.1-5.3 m), the largest unit
      return vis({ scale: 2.85, bulk: 1.24, headSize: 1.1, armLength: 1.12, legLength: 1.35,
        torsoWidth: 0.85, upperLegWidth: 0.82, lowerLegWidth: 0.76 }, "tree_club", "none", "none", "giant_tree", "#6f8a42", undefined, {
        // [S] 543 (b.2) the big tree: a thick twisted trunk and a canopy wider than his shoulders (propBuilder GIANT_TREE)
        weaponVariant: "tree_giant",
        // [S] 550 (c.1) the tree is swung like a club: the heavy-swing family runs the sideways swat (proceduralAnimation _animateTreeSwat, which the
        // inferred "default" family for tree_club never reached) and holds the blow for its sweep, not the decision
        weaponPresentationFamily: "heavy_swing",
        posePreset: "giant", materialPreset: "secret_nature", attachmentPreset: "giant_aura",
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["giant_shards"], "ability-active": ["giant_shards"] },
      });
    case "secret_artemis":
      // [S] 539 (a.1) no halo over her head (special and the hero_halo flare off): a gold band over her hair instead (secretDress ARTEMIS_BAND)
      // [R] 552 (a.1: "squat block figure ... TABS: a lanky wobbler whose legs are about half the height"): legs drawn out 1 -> 1.4 under slimmer
      // shins, the skirt over them cut to just under the knee (secretDress ARTEMIS_DRESS spec)
      return vis({ scale: 1.45, bulk: 1.02, armLength: 1.12, legLength: 1.4, lowerLegWidth: 0.85 }, "bow", "laurel", "none", "none", "#f5d566", undefined, {
        posePreset: "archer", materialPreset: "secret_hero", fxPreset: "solar",
        // [S] 540 (b.1) a tall brown wrapped longbow carried upright (propBuilder ARTEMIS_BOW)
        weaponVariant: "artemis_bow",
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] },
      });
    case "secret_ice_giant":
      // [S] 550 (a.5) the tallest unit of the faction (card Characteristics "the largest unit in the game"; secret.ice_giant.red.png: the legs about
      // two fifths of his height, the trunk as tall as the legs): the rig drawn out under the same scale, legs .92 -> 1.4 and trunk 1.3, so his head
      // stands over the Tree Giant's (probe 550: head top 3.47 m against the tree's 4.2 m before)
      // [S] 551 (a.1+2, CONFIRM 550: "legs too long ... TABS: ape build, a huge snow torso over short legs"; "arms too short ... knuckles near
      // the ground"; secret.ice_giant.red.png: belt-to-sole about .75 of shoulder-to-belt, the arms half again the trunk): the height moved from
      // the legs into the trunk, legs 1.4 -> .9 and trunk 1.3 -> 2.4, so his head still tops the Tree Giant's; the arms drawn out in ICE_APE
      return vis({ scale: 2.48, bulk: 1.88, headSize: 1.12, armLength: 1.12, legLength: 0.9, torsoLength: 2.4 }, "none", "none", "none", "none", "#9fe9ff", undefined, {
        // [S] 543 (a.3) team skin under the snow mantle (secretDress ICE_SNOW): the pale ice preset off
        // [S] 552 (a.3: "torso below the snow mantle is a pale washed-out blue/grey - TABS: saturated team colour flanks the snow V down to the
        // belt"; secret.ice_giant.red.png: trunk, arms and head one deep team colour like the legs): Ullr's whole-body secret_frost preset (the team
        // colour squared, as the trouser cloth is) in place of default, and no frost fx, whose pulse lit the whole body pale every frame
        posePreset: "giant", materialPreset: "secret_frost", attachmentPreset: "giant_aura", fxPreset: "none",
        bodyDetailLevel: "hero",
        stateVariants: { attacking: ["giant_shards"], "ability-active": ["giant_shards"] },
      });
    default:
      return null;
  }
}

function inferUnitVisual(id: string): UnitVisualConfig {
  const def = getUnit(id);
  if (!def) return vis({ scale: 1.0 }, "club", "none");

  return vis(
    inferProportions(def.size, def.archetype),
    inferWeapon(def.weaponHint, def.displayName),
    inferHat(def.hatHint, def.faction, def.displayName),
    inferShield(def.shieldHint, def.displayName),
    inferSpecial(def.specialHint, def.displayName),
    inferAccent(def.faction),
  );
}

validateVisualCoverage();

function inferProportions(size: string | undefined, archetype: string): Partial<BodyProportions> {
  switch (size) {
    case "tiny":
      return { scale: 0.68, headSize: 1.25, legLength: 0.72, bulk: 0.8 };
    case "large":
      return { scale: 1.25, bulk: 1.22, headSize: 1.05 };
    case "giant":
      return { scale: 1.7, bulk: 1.45, headSize: 1.15, armLength: 1.1 };
    case "colossal":
      return { scale: 2.25, bulk: 1.85, headSize: 1.25, armLength: 1.15, legLength: 0.9 };
    default:
      break;
  }

  if (archetype === "flying_melee" || archetype === "flying_ranged") {
    return { scale: 1.05, armLength: 1.08 };
  }
  if (archetype === "boss_melee") {
    return { scale: 1.45, bulk: 1.3, headSize: 1.08 };
  }
  if (archetype === "artillery") {
    return { scale: 1.45, bulk: 1.6, legLength: 0.7 };
  }
  if (archetype === "shield_melee") {
    return { scale: 1.05, bulk: 1.1 };
  }
  return { scale: 1.0 };
}

function inferWeapon(hint: string | undefined, name: string): WeaponType {
  switch (hint) {
    case "club":
    case "sword":
    case "greatsword":
    case "spear":
    case "javelin":
    case "axe":
    case "hammer":
    case "mace":
    case "staff":
    case "dagger":
    case "bow":
    case "crossbow":
    case "musket":
    case "flintlock":
    case "blunderbuss":
    case "cannon_hand":
    case "halberd":
    case "lance":
    case "scythe":
    case "pitchfork":
    case "frying_pan":
    case "broom":
    case "bone_staff":
    case "lute":
    case "paintbrush":
    case "rapier":
    case "harpoon":
    case "cutlass":
    case "bomb":
    case "dynamite":
    case "torch":
    case "katana":
    case "nunchaku":
    case "bo_staff":
    case "stone":
    case "hay_bale":
    case "potion":
    case "lightning_bolt":
      return hint;
    default:
      break;
  }

  const lower = name.toLowerCase();
  if (lower.includes("archer") || lower.includes("cupid") || lower.includes("poacher")) return "bow";
  if (lower.includes("musketeer") || lower.includes("deadeye")) return "musket";
  if (lower.includes("flintlock") || lower.includes("gunslinger") || lower.includes("quick draw") || lower.includes("bank robbers")) return "flintlock";
  if (lower.includes("blunderbuss")) return "blunderbuss";
  if (lower.includes("bomb")) return "bomb";
  if (lower.includes("harpoon")) return "harpoon";
  if (lower.includes("wizard") || lower.includes("mage") || lower.includes("cultist") || lower.includes("lich") || lower.includes("monarch") || lower.includes("architect")) return "staff";
  if (lower.includes("samurai") || lower.includes("shogun") || lower.includes("teacher")) return "katana";
  if (lower.includes("fencer")) return "rapier";
  if (lower.includes("halberd") || lower.includes("glaive")) return "halberd";
  if (lower.includes("lasso") || lower.includes("cavalry") || lower.includes("jouster")) return "lance";
  if (lower.includes("scythe") || lower.includes("harvester") || lower.includes("reaper")) return "scythe";
  if (lower.includes("bard")) return "lute";
  if (lower.includes("painter")) return "paintbrush";
  if (lower.includes("samurai") || lower.includes("ninja")) return "katana";
  return "club";
}

export function inferWeaponPresentationFamily(weapon: WeaponType): WeaponPresentationFamily {
  switch (weapon) {
    case "club":
    case "stone_axe":
    case "mace":
    case "hammer":
    case "pickaxe":
    case "frying_pan":
    case "hay_bale":
    case "stick":
      return "heavy_swing";
    case "sword":
    case "greatsword":
    case "axe":
    case "dagger":
    case "shield_sword":
    case "scythe":
    case "cutlass":
    case "katana":
    case "nunchaku":
    case "bo_staff":
    case "rapier":
    case "boxing_glove":
    case "broom":
    case "flail":
    case "whip":
    case "torch":
      return "blade_slash";
    case "spear":
    case "halberd":
    case "lance":
    case "pitchfork":
    case "harpoon":
      return "thrust";
    case "javelin":
    case "bomb":
    case "dynamite":
    case "stone":
    case "potion":
    case "crow":
    case "shuriken_hand":
      return "throw";
    case "bow":
      return "bow_draw_release";
    case "crossbow":
    case "blowgun":
      return "crossbow_snap";
    case "musket":
    case "flintlock":
    case "blunderbuss":
    case "cannon_hand":
      return "firearm_recoil";
    default:
      return "default";
  }
}

export function inferWeaponGripPreset(family: WeaponPresentationFamily): WeaponGripPreset {
  switch (family) {
    case "heavy_swing":
      return "heavy_swing";
    case "blade_slash":
      return "blade_slash";
    case "thrust":
      return "thrust";
    case "throw":
      return "throw";
    case "bow_draw_release":
      return "bow";
    case "crossbow_snap":
      return "crossbow";
    case "firearm_recoil":
      return "firearm";
    default:
      return "default";
  }
}

export function inferPosePreset(family: WeaponPresentationFamily): PosePreset {
  switch (family) {
    case "bow_draw_release":
    case "crossbow_snap":
      return "archer";
    case "firearm_recoil":
      return "gunner";
    default:
      return "default";
  }
}

export function inferLocomotionBiasPreset(family: WeaponPresentationFamily): LocomotionBiasPreset {
  switch (family) {
    case "heavy_swing":
      return "heavy_carry";
    case "bow_draw_release":
    case "crossbow_snap":
      return "aimed";
    case "firearm_recoil":
    case "thrust":
      return "braced";
    default:
      return "none";
  }
}

export function inferReleaseTimingPreset(family: WeaponPresentationFamily): ReleaseTimingPreset {
  switch (family) {
    case "thrust":
      return "thrust_extend";
    case "bow_draw_release":
      return "bow_release";
    case "crossbow_snap":
      return "crossbow_release";
    case "firearm_recoil":
      return "firearm_recoil";
    case "throw":
      return "throw_release";
    case "heavy_swing":
    case "blade_slash":
      return "melee_commit";
    default:
      return "default";
  }
}

export function inferAttachmentPreset(family: WeaponPresentationFamily): AttachmentPreset {
  switch (family) {
    case "bow_draw_release":
      return "bow_ready";
    case "crossbow_snap":
      return "crossbow_ready";
    default:
      return "none";
  }
}

export function inferStateVariants(attachmentPreset: AttachmentPreset): Partial<Record<VisualStateTag, string[]>> {
  switch (attachmentPreset) {
    case "bow_ready":
      return { attacking: ["drawn_arrow"], "ability-active": ["drawn_arrow"] };
    case "crossbow_ready":
      return { attacking: ["crossbow_bolt"], "ability-active": ["crossbow_bolt"] };
    default:
      return {};
  }
}

function inferHat(hint: string | undefined, faction: FactionId, name: string): HatType {
  switch (hint) {
    case "crown":
    case "helmet":
    case "viking_helmet":
    case "horned_helmet":
    case "hood":
    case "turban":
    case "conical_hat":
    case "tricorn":
    case "bandana":
    case "laurel":
    case "plume_helmet":
    case "straw_hat":
    case "beret":
    case "samurai_helmet":
    case "ninja_mask":
    case "kasa":
    case "pharaoh":
    case "feather_headdress":
    case "bone_mask":
    case "pirate_hat":
    case "captain_hat":
    case "great_helm":
    case "armet":
    case "hood_liripipe":
    case "pointed_cowl":
    case "sun_hat":
    case "feather_hat":
      return hint;
    default:
      break;
  }

  const lower = name.toLowerCase();
  if (lower.includes("king") || lower.includes("queen")) return "crown";
  if (lower.includes("samurai") || lower.includes("shogun")) return "samurai_helmet";
  if (lower.includes("ninja")) return "ninja_mask";
  if (lower.includes("captain") || lower.includes("blackbeard")) return "captain_hat";
  if (lower.includes("pirate")) return "pirate_hat";
  if (lower.includes("pharaoh")) return "pharaoh";

  switch (faction) {
    case FactionId.Farmer:
      return "straw_hat";
    case FactionId.Medieval:
      return "helmet";
    case FactionId.Viking:
      return "viking_helmet";
    case FactionId.Dynasty:
      return "conical_hat";
    case FactionId.Renaissance:
      return "beret";
    case FactionId.Pirate:
      return "tricorn";
    case FactionId.Spooky:
      return "hood";
    case FactionId.WildWest:
      return "bandana";
    case FactionId.Good:
      return "laurel";
    case FactionId.Evil:
      return "hood";
    case FactionId.Secret:
      return "none";
    default:
      return "none";
  }
}

function inferShield(hint: string | undefined, name: string): ShieldType {
  switch (hint) {
    case "round":
    case "kite":
    case "tower":
    case "buckler":
      return hint;
    default:
      break;
  }

  if (name.toLowerCase().includes("shield")) return "tower";
  return "none";
}

function inferSpecial(hint: string | undefined, name: string): SpecialType {
  switch (hint) {
    case "mammoth":
      return "mount_mammoth";
    case "horse":
      return "mount_horse";
    case "wings":
      return "wings";
    case "cart":
      return "cart";
    case "longship":
      return "longship_body";
    case "tank":
      return "tank_body";
    case "catapult":
      return "catapult_arm";
    case "cannon":
      return "cannon_base";
    case "hwacha":
      return "hwacha_rack";
    case "ballista":
      return "ballista_frame";
    case "balloon":
      return "balloon";
    case "dragon":
      return "dragon_wings";
    case "scarecrow":
      return "scarecrow_post";
    case "monk":
      return "monk_robe";
    default:
      break;
  }

  const lower = name.toLowerCase();
  if (lower.includes("balloon")) return "balloon";
  if (lower.includes("dragon")) return "dragon_wings";
  if (lower.includes("valkyrie") || lower.includes("cupid") || lower.includes("banshee")) return "wings";
  return "none";
}

function inferAccent(faction: FactionId): string {
  switch (faction) {
    case FactionId.Tribal: return "#8B5A2B";
    case FactionId.Farmer: return "#C8A24A";
    case FactionId.Medieval: return "#8FA4D8";
    case FactionId.Ancient: return "#C5A24B";
    case FactionId.Viking: return "#C8DDF5";
    case FactionId.Dynasty: return "#C73131";
    case FactionId.Renaissance: return "#5777BE";
    case FactionId.Pirate: return "#6E6E6E";
    case FactionId.Spooky: return "#9C7FCC";
    case FactionId.WildWest: return "#B7722C";
    case FactionId.Legacy: return "#B9B9B9";
    case FactionId.Good: return "#E6C75A";
    case FactionId.Evil: return "#7D3434";
    case FactionId.Secret: return "#B8B8B8";
    case FactionId.Custom: return "#5A4A8E";
  }
}
