import { lichCollar, lichTendrils } from "./evilDress";
import { archerHair, archerLegs, archerRobe, dragonForm, dragonTrim, samuraiCuirass, samuraiHakama, monkArmPlates, monkeyCrown, monkeyFace, monkeyHair, monkeyRobe, monkeyShorts, monkeyStaff, monkeyTail, monkeyTrunk, monkStaff, monkTrousers, ninjaGi, ninjaHood, ninjaTrousers, samuraiKabuto, tenguMask } from "./dynastyDress";
import { barrelArmour, barrelBracers, barrelGreaves, captainLegs, flintlockLocks, harpoonerPants, harpoonerShoes, blunderbussHair, bombSash, cannonBandanna, captainBeard, captainCoat, captainParrots, queenHair, queenShirt, queenBoots, queenSkirt, queenFrame, flintlockSocks, openCoat, pirateBeard, pirateBelt,pirateHair, piratePants, pirateShorts, pirateSocks, pirateVest, plankHat, queenBandana, queenSash } from "./pirateDress";
import { cactusBoots, cactusFlower, cactusRobe, cactusSleeves, deadeyeShirt, dynamiteBandanna, dynamiteBoots, dynamiteShirt, dynamiteSkirtCloth, dynamiteSkirtTrim, gunBelt, gunslingerJacket, gunslingerShoes, gunslingerSideburns, gunslingerSuit, lassoMoustache, lassoShirt, lassoShirtCloth, minerBoots, minerLegs, minerMoustache, minerSleeves, minerOveralls, quickDrawShirt, quickDrawVest, westernBraid, CACTUS_ROBE, DYNAMITE_SKIRT, GUNSLINGER_JACKET } from "./wildWestDress";
import { bannerCoatee, bannerCuffs, blowdarterHair, bearerRing, boxerBoots, boxerShorts, flagJacket, peasantBelt, peasantDress, peasantFringe, peasantLegs, pikePlume, pikeVest, barrelVest, peasantSleeves, boxerBareChest, flagCuffs, flagBoots, pikeBelt, pikeHair, poacherKnees, barrelWraps, blowdarterScarf, blowdarterShorts, barrelHair, barrelLegs, superPeasantCuffs, wizardBeard, pharaohGarb, superBoxerHair, thorHair, superBoxerShorts, superBoxerEyes, pharaohKilt, pharaohCollar, pharaohBands, thorCoat, thorBelt, thorLegs, wizardPipe, wizardRobe, darkPeasantHands, darkPeasantHair, superPeasantTunic, poacherBelt, poacherBoots, peasantDressCloth, peasantDressPoint, poacherCoat, poacherCoatCloth, poacherHair, PEASANT_DRESS, POACHER_COAT } from "./legacyDress";
import { deathBringerHair, deathBringerMask } from "./evilDress";
import {
  Scene, Vector3, Color3, Mesh, MeshBuilder, Quaternion, TransformNode, VertexBuffer, VertexData,
  type AbstractMesh, type Material, type ShadowGenerator,
} from "@babylonjs/core";
import { getUnit, type UnitDefinition } from "../data/unitDefinitions";
import { cultistSleeves } from "./evilDress";
import { getCrowdPhysicsProfile, getRagdollProfile } from "../data/combatProfiles";
import { FACTION_COLORS, FactionId, TEAM_COLORS } from "../data/factionColors";
import { buildArticulatedBody, crewProportions, type ArticulatedBody } from "./bodyBuilder";
import { getUnitVisual, type MaterialPreset, type UnitVisualConfig } from "./unitVisuals";
import { attachProps, buildPerchedCrow, RAPTOR_MOUNT } from "./propBuilder";
import { dressRaptorBody, dressRaptorSpots, dressRaptorTeeth } from "./raptorBody";
import { isVehicleUnit, buildVehicleBody, dressCannonCrew, wheelbarrowCrew, type WheelbarrowCrew } from "./vehicleBuilder";
import { RuntimeUnit } from "./runtimeUnit";
import { activeDesign, applyDesign } from "./redesign/kit";
import type { ShadowProxies } from "./shadowProxy";
import { pinNonUniformScaling } from "./unitRig";
import { restWhileUndrawn, type DrawBatches } from "./drawBatch";
import { getMaterialFactory } from "./materialFactory";
import { mechanicHair } from "./evilDress";
import { getLinkedActorPreset } from "./linkedActorPresets";
import { vampireClaws, vampireBat, vampireHair, swordcasterBowl, reaperTendrils, candleArms, candleTower, swordcasterCuirass, swordcasterSkirt, stiffyHelmet, skeletonArcherHood, skeletonArcherBelt, stiffyShorts, skeletonArcherKit, candleRobe, vampireCollar, reaperLegs } from "./spookyDress";
import { stiffyGreaves } from "./spookyDress";
import { candleBoots } from "./spookyDress";
import { vampireBeard } from "./spookyDress";
import { skeletonBone, unglowBone } from "./spookyDress";
import { reaperRobe } from "./spookyDress";
import { vampireVest } from "./spookyDress";
import { dressAfro, dressBeard, dressTribalBracelets, dressTribalHair, dressTribalHideDress, dressTribalLoincloth, dressTribalNecklace, dressTribalPauldrons, hasTribalNecklace, trunkBand, wearsHideDress } from "./tribalDress";
import { aegisField, aegisOrbits } from "../combat/goodMagic";
import { cultistBeard, cultistBoots, cultistBuckler, cultistCoatLength, cultistDarkRobe, cultistHalo, monarchBeak, monarchBone, monarchCrown, monarchElbowBalls, monarchHarness, monarchKneePlates, monarchTunic, lichCoat, lichStaffCrystal, lichStaffFoot, lichStaffPole, lichTunic, mechanicGoggles, mechanicHairFall, mechanicOveralls, mechanicSleeves, mechanicTank, mechanicTrousers, sentinelConeHat, sentinelLeggings, sentinelMane, sentinelShoulderSpikes, walkerBoots, walkerHair, walkerHelm, walkerHornBone, walkerKneePads, walkerVest } from "./evilDress";
import { deathBringerBareTorso, deathBringerBelt, deathBringerShinWraps, sentinelUniform } from "./evilDress";
import { taekwondoTrousers, taekwondoHair, cheerleaderHair, cupidFeet, ballStone, balloonerGlueMitts, balloonerPack, bomberHair, chuKoNuRobe, chuKoNuTopknot, executionerHood, executionerVest, jesterCap, prisonerCap, prisonerShirt, prisonerTrousers, shouterHelm, shouterVest, teacherHair, chuKoNuHarness, chuKoNuBelt, teacherJabot, shouterFurTrim, shouterKneeWraps, shouterBreeches, shouterBracers, bomberShirt, fanBearerDress, jesterToeKnives, jesterShorts, jesterBelt, balloonerDoublet, teacherShoes, executionerBoots, bomberVest, jesterTunic, bomberHeadband, bomberBreeches, teacherTrousers, teacherSleeves, fanBearerWristGuards, balloonerRuff, chuKoNuSleeves, chuKoNuMitts, balloonerHead, balloonerBreeches, chuKoNuLeggings, clamsHands, taekwondoGi, cupidHair, cheerleaderSkirt, clamsHat, elfCap, presentElfPresent, iceMageHair, infernalRockHair, taekwondoBelt, cupidDiaper, cheerleaderSocks, maceSpinnerHelm, maceSpinnerBreastplate, maceSpinnerGreaves, cheerleaderTop, cheerleaderSash, bareRaptorRiderChest, infernalShirt, iceMagePinafore, iceMageFrostHands, presentElfShirt, clamsShirt, clamsCollar, bankRobberSleeves, bankRobberBoots, bankRobberVest, bankRobberBandana, bankRobberBelt, bansheeSpiritRings, bansheeGown, bansheeChainLegs, necromancerLantern, solarArchitectHalo, vladCrown, skeletonGiantHelm, cavalryHelm, gatlingGunnerHair, iceMageSash, presentElfVest, presentElfTrousers, iceMageShorts, clamsTrousers, clamsBoots, presentElfBoots, iceMageBoots, iceMageSleeves, infernalArmbands, infernalTrousers, raptorRiderHair, raptorRiderFeathers, raptorRiderLoincloth, witchHoodHat, barrowDriverOveralls, cavalryArmour, gatlingGunnerShirt, skeletonGiantGreaves, bombCrewCap, bombGunnerStripes, barrowDriverAfro, vladCoat } from "./secretDress";
import { aegisButterflyHair, arbiterMitre, paladinCuirass, paladinLegArmour, chronoBackRing, radiantVest, aegisHoodie, aegisSkirt, arbiterPetalCollar, devoutArmWraps, devoutCirclet, devoutMoustache, devoutShoulders, devoutTrousers, chronoCrown, paladinHair, radiantHelmet, radiantTrousers, radiantCape, arbiterRobe, arbiterCoatSkirt, chronoCropTop, chronoBreeches, chronoArmBands } from "./goodDress";
import { bardTunic, dressMedieval, healerRobeTrim, knightCuirass, squireTabardTrim } from "./medievalDress";
import { buildDarkMagicHands } from "../combat/darkPeasant";
import { halflingFootFur, halflingJacket, halflingMop, harvesterBraids, potionHead, potionJerkin } from "./farmerDress";
import { dressHoplite, dressMinotaur, dressSarissa, dressShieldBearer, dressSnakeArcher, dressZeus, dressZeusToga, heldSnake, sarissaKit, snakeArcherKit, zeusLegs } from "./ancientDress";
import { balloonArcherFront, featherClump, fencerTrim, halberdBreeches, halberdHose, heldBalloonArrow, musketeerHose, PAINTER_SWEATER, painterJabot, painterSweaterRib } from "./renaissanceDress";
import { headbutterBraids, headbutterCap, headbutterKit, headbutterLegs, headbutterTunic, headbutterTunicCloth, iceArcherCoat, iceArcherCoatCloth, iceArcherQuiver, ICE_ARCHER_COAT, brawlerHelm, brawlerBeard, brawlerLegs, jarlPelt, jarlBeard, jarlArmWraps, jarlBelt, berserkerBeard, berserkerBelt, berserkerArmpits, iceArcherCap, iceArcherMantle, valkyrieHelm, valkyrieCollar, valkyrieArmour } from "./vikingDress";
import { lichHover } from "./evilDress";
import { secretSamuraiCuirass, ullrBeard, witchBroom, witchRobe, witchRobeDark, solarArchitectCoat, solarArchitectLegs, necromancerHornCap, necromancerVest, bansheeCrown, bansheeFace, bansheeHair, vladHair, vladMustache, bansheeBodyChains, bansheeArmbands, necromancerDark, NECRO_SHORTS, necromancerBoots, vladBoots, blackbeardBeard, blackbeardGloves, necromancerArmbands, blackbeardHat, artemisBand, artemisDress, artemisChiton, artemisSandals, ladyRedJadeHair, ladyRedJadeBodice, ladyRedJadeSkirt, ullrJacket, ullrSnowCap, ullrBelt, ullrBoots, samuraiGiantKabuto, shogunSashimono, shogunMenpo, shogunHakama, samuraiGiantHakama, samuraiGiantGreaves, shogunVambraces, artemisQuiver, shogunTassets, senseiHood, senseiBracers, blackbeardPegLeg, blackbeardCoat, senseiVest, senseiWaistBand, iceGiantApeBuild, iceGiantFists, iceGiantSnowMantle, iceGiantSnowCap, iceGiantBelt, treeGiantBeard, treeGiantHair, treeGiantShorts } from "./secretDress";

export interface SpawnVisualOptions {
  visualOverride?: UnitVisualConfig;
  suppressDecorativeOperators?: boolean;
  forceArticulatedBody?: boolean;
  /** Build the unit's own rig, to the ?art design's proportions but without the design's meshes (physics/shapes.ts fits its collision shapes to this) */
  baseRigOnly?: boolean;
}

const TEAM_DOMINANT_BODY_PRESETS = new Set<MaterialPreset>([
  "evil_void",
  "secret_beast",
  "secret_bone",
  "secret_demon",
  "secret_ghost",
  "secret_ice",
  "secret_frost",
  "secret_nature",
]);

// How much of each preset's flesh tone / cloth tone survives over the team color.
const SKIN_FLESH_WEIGHT = 0.25;
// Red skin takes more of the flesh tone: the red team colour nearly pure is a crimson, and TABS red skin is a duller rose red.
const WARM_SKIN_FLESH_WEIGHT = 1.0;
// Bare skin is part self-lit with the hue of its team colour, so the faces lit by the sun are a bright team colour and not a dull one.
const SKIN_GLOW = 0.4;
const SKIN_GLOW_BLUE = 1.5;
// Red skin keeps three quarters of its blue: the blue sky light on the whole of it turned the lit faces pink.
const WARM_SKIN_BLUE = 0.75;
// ...and is lightened: red well past white, green and blue lifted a little, so its sunlit faces are a coral red: lifted 0.18 and 0.30 they were pink. Red alone, to 1.8, left them at the same level and only more saturated.
const WARM_SKIN_RED = 2.5;
const WARM_SKIN_GREEN_LIFT = 0.14; // at 0.10 the sunlit faces were a duller, bluer red than the coral of TABS
const WARM_SKIN_BLUE_LIFT = 0.06; // at 0.12 the lit skin still carried a blue cast, a rose pink beside the crimson of TABS red
// Its glow is a quarter of the cool skin's, so its shaded side is a deep crimson: at full strength the red stayed a bright scarlet however the base was greyed, and at three quarters its shaded side was as light as its lit one. At 0.35 its lit side was a bubblegum pink.
const WARM_SKIN_GLOW = 0.25;
// Red has next to no blue above its weakest channel to glow with, so its shaded side was a brick: this much blue glows on it flat, and the shade is a crimson toward plum.
const WARM_SKIN_GLOW_BLUE = 0.03;
// The head is kept out of the glow layer for its eyes' sake, and so glows this much more in its own material to stay the tone of the arms.
const HEAD_GLOW = 1.9;
const BODY_PRESET_WEIGHT = 0.45;
// Preset metal is quartered: an unlit-environment metal body goes grey or near-black and loses its team colour.
const BODY_METAL_WEIGHT = 0.25;
// Cloth and armour are a different hue from the team-coloured skin they are worn over, not just a darker one:
// rotated away from the skin hue and a little darker, but nearly as saturated so it still reads as the team's.
const CLOTH_HUE_SHIFT = 18;
// Cool cloth turns less far: at 18 a tunic was teal beside the navy tabards and periwinkle skin in the same rank, three hues on one team.
const COOL_CLOTH_HUE_SHIFT = 8;
const CLOTH_SATURATION = 0.92;
// Cloth is a fifth darker than the skin it is worn over: at the same value a tunic and the arms out of it were one tone.
const CLOTH_SHADE = 0.8;
// Cool cloth is at least this saturated: at the pale team blue’s own it was the grey-blue of the skin beside it, and every tunic in a lineup was one tone.
const COOL_CLOTH_SATURATION = 0.7; // at 0.55 a tunic was a washed pale cyan beside the 0.75 tabards in the same rank
// A tunic takes a twentieth of its unit’s accent colour before it is shaded, so a bard’s, an archer’s and a healer’s are three blues and not one: at a fifth a green or gold accent turned the tunic teal beside the navy tabards.
const CLOTH_ACCENT_WEIGHT = 0.05;
// Trousers are a darker shade of the tunic cloth, so the legs break from the torso at the waist and from the boot at the ankle.
const TROUSER_SHADE = 0.68;
// Clothed humanoids take more of their preset's cloth tone, so the torso is a different hue from the skin.
const CLOTHED_PRESET_WEIGHT = 0.75;
// Armour is the team colour itself, only darker (TABS): a light wash of its metal, no hue rotation for warm plate. More grey or a
// turn toward orange and red plate goes brown-maroon.
const ARMOUR_PRESET_WEIGHT = 0.2;
// Plate is a clearly darker value than the skin of the head and hands beside it, on top of the cloth shade.
const ARMOUR_SHADE = 0.65;
// Cool plate is hardly darkened and turned toward royal blue: the sky-blue team colour at the warm shade is a dark teal.
const COOL_ARMOUR_SHADE = 0.9;
const COOL_ARMOUR_HUE_SHIFT = 12;
// Cool plate and surcoats are never paler than this: the sky-blue team colour only darkened is slate, and TABS knights are a deep blue.
const COOL_ARMOUR_SATURATION = 0.85;
// Boots are the trouser cloth a shade darker, so the foot ends the leg and does not sit under it as a black block.
const BOOT_SHADE = 0.7;
// Under cool plate the boot is a neutral grey and the leg is the plate itself: a darker blue leg and boot ran into one navy with the cuirass, or near black.
const COOL_ARMOUR_BOOT = new Color3(0.40, 0.42, 0.46);
const BARE_FOOT_SHADE = 0.72;
// Red darkened as far as blue goes brick-maroon, so warm cloth, plate, trousers and boots keep only a quarter of each darkening and stay coral.
const WARM_SHADE_KEEP = 0.25;
// ...but trousers and boots keep four fifths of theirs, so red legs step clearly down from the tunic, and warm cloth and
// plate are pushed more saturated instead of washing out to salmon.
const WARM_LEG_SHADE_KEEP = 0.8;
const WARM_SATURATION = 1.18;
// A surcoat is the team colour a shade deeper (nine tenths of it, never paled toward cream) with a cream cross on the chest, the
// full width of the chest it covers and long enough to hang a third of the torso's height below it as a short skirt,
// cinched by a dark belt.
const TABARD_COLOR = new Color3(0.93, 0.9, 0.8);
const TABARD_SHADE = 0.9;
// A cool surcoat is turned half as far toward royal blue as the plate and is deeper: the sky-blue team colour at nine tenths is a pale cyan board on the chest, and at six tenths the surcoat was a navy mass beside the teal cloth of its own rank.
const COOL_TABARD_HUE_SHIFT = 6;
const COOL_TABARD_SHADE = 0.78;
const TABARD_WIDTH = 1.02;
const TABARD_LENGTH = 1.6;
const TABARD_DEPTH = 1.18;
// Under the tabard the arms are sleeves of pale grey mail, not bare team-coloured skin.
const MAIL_COLOR = new Color3(0.78, 0.8, 0.84);
// [S] the knight's steel fauld (357; medieval.knight.png): a short steel skirt over the hips under his cuirass, .long thighs long, .flare pelvises wide at the hem
// [S] 531 the Cavalry rider's seat on his horse actor (spec at its use in createUnit)
const CAVALRY_SEAT = { lift: 0.5 };
const KNIGHT_FAULD = { long: 0.42, flare: 1.4, steel: new Color3(0.6, 0.6, 0.65) };
const BELT_COLOR = new Color3(0.2, 0.14, 0.1);
// Zeus wears a plain off-white tunic with a red sash from one shoulder to the other hip, not a breastplate.
const ZEUS_TUNIC_COLOR = new Color3(0.94, 0.92, 0.86);
// Tribal units wear nothing but a hide loincloth: the only part of them that is not team-coloured skin.
const LOINCLOTH_COLOR = new Color3(0.42, 0.27, 0.15);
// ...and a dark shaggy mop of hair over the crown and the back of the head.
const TRIBAL_HAIR_COLOR = new Color3(0.16, 0.1, 0.06);
/*
 * The tribal hide garment (tribal.stoner.jpg, card Appearance: "a simple brown garment held by a shoulder strap on their right side"): a brown tunic over
 * the trunk from under the arms, hanging on below the waist as a skirt to mid-thigh with a ragged hem, held up by one strap over the right shoulder, the
 * left shoulder bare. The trunk part is a faceted sleeve round the torso's bounds, its top TUNIC.top of the trunk high; the skirt TUNIC.skirt of the thigh long,
 * flaring TUNIC.flare; TUNIC.tatters points hang off its hem. Self-lit so the brown does not go black in the shade.
 */
// The protector wears the same garment (card Appearance: "a brown garment held by a shoulder strap on one side"; tribal.protector.png)
// (the stoner wears her own one-strap hide dress since 362: tribalDress dressTribalHideDress)
const TRIBAL_TUNIC_UNITS = new Set(["tribal.protector"]);
const TUNIC = { top: 0.88, skirt: 0.6, flare: 1.25, tatters: 5, strap: 0.22 };
const TUNIC_COLOR = new Color3(0.5, 0.29, 0.18);
/*
 * The tribal hide cape (tribal.bone_mage.blue.png, card Appearance: "a primitive hide cape that extends to their thigh"): a stiff brown hide hung from the
 * shoulders down the back to the thigh, not cloth: a jittered faceted slab HIDE_CAPE.wide shoulder spans across and HIDE_CAPE.thick of the trunk's depth,
 * tilted HIDE_CAPE.tilt off the back, HIDE_CAPE.points pointed tatters off its hem, and a pointed flap forward over each shoulder. Self-lit dark brown.
 */
const TRIBAL_CAPE_UNITS = new Set(["tribal.bone_mage", "tribal.chieftain"]);
const HIDE_CAPE = { wide: 1.25, thick: 0.35, tilt: 0.12, jitter: 0.12, points: 4, drop: 0.55 };
const HIDE_CAPE_COLOR = new Color3(0.38, 0.23, 0.14);
/*
 * Skeletons are bones, not men (250; units/spooky.skeleton_warrior: cream bone limbs about a third as thick as a man's, a rib cage of hoops round a thin
 * spine in place of the chest block, a bare skull for a head under a team-coloured hood, and a ragged team-coloured skirt from the hips to the knees with
 * tatters hanging off its hem). Team colour lives on the cloth: hood, skirt, shield.
 *   Limbs SKELETON_LIMB of their width; spine SKELETON_SPINE of the chest width; SKELETON_RIBS hoops from SKELETON_RIB_TOP down to SKELETON_RIB_LOW of the
 *   chest height, narrowing from the chest's width; skirt SKELETON_SKIRT of the thigh long, its hem SKELETON_HEM pelvis widths across, SKELETON_TATTERS tatters.
 */
const SKELETON_UNITS = new Set(["spooky.skeleton_warrior", "spooky.skeleton_archer",
  // [S] 531 (a.1) the Skeleton Giant is a Stiffy too (card Appearance "unsurprisingly, is a Stiffy"): cream bone limbs, spine and ribs
  "secret.skeleton_giant",
  // [S] 531 (a.1) and so is the Necromancer (secret.necromancer.red.png; card Appearance): cream bone under his dress
  "secret.necromancer",
  // [S] 535 (a.1) and the Witch (card Appearance "looks like a Stiffy"; secret.witch.red.png: cream bone arms, legs and skull under her hat and robe)
  "secret.witch"]);
/*
 * [S] 534 (secret.skeleton_giant a.1; CONFIRM 533: "squat build: a wide team cloth block runs from mid-chest to the knees over short legs";
 * secret.skeleton_giant.jpg, .blue.png: a lanky Stiffy, a thin rib cage, long thin bone legs, ragged team shorts only from the hips to mid-thigh,
 * bare bone knees above the greaves). GIANT_BUILD: no pelvis-to-knee skirt; the pelvis box slimmed to .pelvisW wide, .pelvisD deep, .pelvisH tall;
 * the Skeleton Warrior's ragged shorts (spookyDress STIFFY_SHORTS) cut to .hem of the thigh, .out of the bone's half-width round; his legs
 * lengthened in unitVisuals (legLength .legs).
 */
// [P] 535 hem .42 -> .3: the shorts ended just above the knee (TABS mid-thigh)
const GIANT_BUILD = { pelvisW: 0.62, pelvisD: 0.72, pelvisH: 0.7, hem: 0.3, out: 2.8, legs: 1.2 };
// Bone: spookyDress SKELETON_BONE (441: shared, self-lit)
const SKELETON_LIMB = 0.42;
const SKELETON_SPINE = 0.16;
const SKELETON_RIBS = 4;
const SKELETON_RIB_TOP = 0.86;
const SKELETON_RIB_LOW = 0.42;
const SKELETON_SKIRT = 0.7;
const SKELETON_HEM = 1.45;
const SKELETON_TATTERS = 6;
const SKELETON_CLOTH = 0.72;
/*
 * The reaper (251; units/spooky.reaper): a skeleton in a hooded robe. Read off the reference: the cowl is deep and drawn down over the brow, about 1.7 heads
 * across, the bone skull and its bead eyes looking out of the opening; the robe hangs from the shoulders, wider than the chest, in wide sleeves to the wrist,
 * and falls in a ragged hem to mid-shin, the bone shins and feet showing below it; the cloth is near-black maroon, tinted toward the team.
 *   REAPER_HOOD heads across, REAPER_HOOD_OPEN of its round open at the face, REAPER_HOOD_FORWARD heads set forward (negative: back); robe REAPER_ROBE chest widths at the hem
 *   of the bodice, skirt REAPER_SKIRT thighs long flaring to REAPER_HEM pelvis widths, REAPER_TATTERS rags off the hem; sleeves REAPER_SLEEVE thicker than an arm.
 * 252: the cowl set back off the face and opened wider so the bone skull stands proud of it, with a long bone jaw (REAPER_JAW*); the hem raised to mid-shin, rags included.
 */
const REAPER_HOOD = 1.7;
const REAPER_HOOD_OPEN = 0.46;
const REAPER_HOOD_FORWARD = -0.24;
const REAPER_JAW = 0.5;
const REAPER_JAW_LONG = 0.5;
// 441: bodice, skirt, hem and tatters are spookyDress REAPER_ROBE (was ROBE 1.3, SKIRT .85, HEM 2.1, TATTERS 7)
const REAPER_SLEEVE = 1.35;
const REAPER_CLOTH = new Color3(0.3, 0.06, 0.09);
const REAPER_TEAM = 0.4;
/*
 * The tree giant (253; units/secret.tree_giant): not a tree-man but a giant woodsman carrying a whole tree. Read off the reference: team-coloured bare skin on
 * the forearms, legs and face; a dark teal short-sleeved tunic over the chest and upper arms, a rope belt at the waist; a dark hood drawn over the crown, open on
 * the face so the bead eyes show, running into a long beard that hangs from the chin onto the chest; ragged shorts over each thigh.
 */
// 551 (.08,.18,.2) blended 25% toward the team colour x .3 -> dark green-teal (palette.png teal row between x .25 and x .45, a touch greener)
const TREE_GIANT_TUNIC = new Color3(0.06, 0.26, 0.21);
/*
 * The painter (255; units/renaissance.painter): a two-tone man, not one team colour. A dark team doublet and sleeves, tan hose to the ankle, red-brown shoes, a
 * cream ruff in two stacked collars round the neck, a dark team beret; the palette rides in the off hand (propBuilder "palette").
 *   doublet PAINTER_DOUBLET of the team colour, beret PAINTER_BERET; cravat at the throat PAINTER_CRAVAT.
 */
const PAINTER_DOUBLET = 0.6;
const PAINTER_BERET = 0.42;
const PAINTER_HOSE = new Color3(0.92, 0.6, 0.3);
const PAINTER_SHOE = new Color3(0.66, 0.22, 0.12);
/*
 * The righteous paladin (units/good.righteous_paladin): white plate trimmed in gold over the team skin, not a plain team tunic. Read off the reference: white
 * chest, hips, thighs, greaves and feet; bare team-skin arms; bright orange-gold bands at the waist and round each knee with a pointed gold knee plate on the
 * front; a white-steel helm with a gold band round its rim and a gold comb over its crown; a white shield with a gold rim and a gold device on the face.
 *   white PALADIN_WHITE and gold PALADIN_GOLD are self-lit (PALADIN_GLOW, PALADIN_GOLD_GLOW) so they stay white and gold in the lineup shade;
 *   waist band PALADIN_BELT of the chest's height, helm band PALADIN_HELM_BAND of the helm's height.
 */
const PALADIN_WHITE = new Color3(0.93, 0.94, 0.96);
const PALADIN_GOLD = new Color3(0.95, 0.52, 0.06);
const PALADIN_GLOW = 0.2;
const PALADIN_GOLD_GLOW = 0.22;
const PALADIN_BELT = 0.14;
const PALADIN_HELM_BAND = 0.16;
/*
 * The void cultist (units/evil.void_cultist): a bald, bearded priest in a long dark robe, not a man in a plain hood. Read off the reference: a dark
 * maroon-brown robe from the neck to the shins, banded in the team colour twice near its hem, at the neck and at the cuffs; bare team-skin head with a long
 * grey-tan beard hanging in strands to the chest; a wooden sun wheel (a ring ~2 heads across with ~10 spokes to a hub) standing upright behind the head;
 * a dark round wooden shield studded with spikes round its rim and one at the boss; a staff topped with a spiked iron ball.
 *   robe VOID_ROBE, self-lit VOID_GLOW; bands team, self-lit VOID_BAND_GLOW; skirt to the knee (evilDress cultistCoatLength), hem VOID_HEM pelvises wide;
 *   wheel VOID_WHEEL heads across, VOID_SPOKES spokes; beard VOID_BEARD heads long in VOID_STRANDS strands; shield VOID_SHIELD chests across, VOID_STUDS rim spikes.
 */
const VOID_ROBE = new Color3(0.3, 0.15, 0.12);
const VOID_WOOD = new Color3(0.36, 0.22, 0.15);
const VOID_BEARD_COLOR = new Color3(0.62, 0.52, 0.4);
const VOID_GLOW = 0.12;
const VOID_BAND_GLOW = 0.3;
/*
 * [S] the healer's priest robe (354; medieval.healer.blue.png: one long team robe from the shoulders to the shins, not a shirt ending at the hip). The team
 * shirt runs on into a robe skirt hung from the hips (hangSkirt), HEALER_ROBE.long thighs long and .hem pelvises wide at the hem, in the team cloth.
 */
const HEALER_ROBE = { long: 1.75, hem: 1.5 };
const VOID_HEM = 1.6;
const VOID_WHEEL = 2.1;
const VOID_SPOKES = 10;
const VOID_BEARD = 0.85;
const VOID_STRANDS = 5;
const VOID_SHIELD = 1.5;
const VOID_STUDS = 8;
/*
 * The horned evil (units/evil.shadow_walker, evil.death_bringer): a horned head over dark armour, not a man in a plain hood. Read off the references:
 *   shadow_walker: a dark iron cap on the crown, a mask of ~5 cream bone teeth hanging down over the face, and two long pale horns that run out level from the
 *   cap's sides for about a head, then turn and rise ~1.5 heads above the crown in a wide U (span ~3 heads); a dark navy jerkin, dark brown breeches and boots,
 *   cream spikes standing off the forearm guards, the shins and the shoulders; team-skin arms.
 *   death_bringer: a cream skull over the whole head with dark sockets, and two dark purple horns from the crown that rise ~1.8 heads and sweep back; a black
 *   tunic and short dark breeches; shins wrapped in pale bandage bands.
 *   Horn paths are head-local points in heads (x out to the side, y up, z to the face), each horn EVIL_HORN_ROOT x thick heads across at the root, tapering to a point;
 *   the dark cloth self-lit EVIL_GLOW and the pale bone EVIL_BONE_GLOW so neither greys out in the lineup shade; EVIL_SPIKE heads long per spike.
 *   tempest_lich (units/evil.tempest_lich): no hood. A crown of ~7 dark red-brown branch tines rises straight off the crown, the tallest ~2.4 heads, each kinking
 *   out and back like a dead twig; a dark purple robe to the ankle with its hem torn into long rags. LICH_TINES tines, LICH_TINE_TALL heads at the tallest.
 *   mad_mechanic (factions/evil, third from left): no hood. A dark leather cap with a pair of round pale-blue goggles on the brow, a dark leather apron to the knee.
 *   void_monarch (units/evil.void_monarch): no gold. A grey-olive bone crown: a band round the brow and ~7 straight four-sided spikes standing off it, the front
 *   one tallest (~1.5 heads), the flanking ones falling away to ~0.5 heads at the sides; two bone pauldrons, each rising off the shoulder to about the crown's
 *   height, then running out level ~0.6 chests to the side and hooking down, with spikes along the top; dark navy armour, bone spikes on gauntlets and greaves.
 *   MONARCH_SPIKES [angle round the band from the face, heads tall]; pauldron MONARCH_PAULDRON chests out, MONARCH_PAULDRON_THICK chests thick.
 */
type HornedEvilStyle = {
  horn: [number, number, number][]; hornColor: Color3; cloth: Color3; legs: Color3; helm: Color3 | null; teeth: number; skull: boolean;
  spikes: boolean; wraps: boolean; skirt: number; thick: number; tines?: number; goggles?: boolean; rags?: number; boneCrown?: boolean; bone?: Color3;
  harness?: boolean;
};
const HORNED_EVIL: Record<string, HornedEvilStyle> = {
  "evil.shadow_walker": {
    // [S] 491 (a.1, evil.shadow_walker.red.png): the horns run out near level from the helmet's upper sides to ~2 heads off the
    // middle (span ~4.4 heads across, render: 480 px of horn over an 85 px head), bend up only in the last .4 heads and rise ~1.25 heads
    // from there; the 489 path rose from 1.4 heads out to 2 heads up, which read as a tall U over the cap.
    horn: [[0.42, 0.24, 0], [1.05, 0.27, 0], [1.65, 0.31, 0], [2.0, 0.4, 0], [2.14, 0.68, 0], [2.2, 1.08, 0.02], [2.2, 1.5, 0.04]],
    hornColor: new Color3(0.9, 0.8, 0.55), cloth: new Color3(0.1, 0.11, 0.24), legs: new Color3(0.26, 0.17, 0.12),
    // [S] 492 (a.2): no box cap or hanging teeth; the enclosing helm with four tan face bars is evilDress walkerHelm (WALKER_HELM)
    helm: null, teeth: 0, skull: false, spikes: true, wraps: false, skirt: 0, thick: 1,
  },
  "evil.death_bringer": {
    horn: [[0.24, 0.42, -0.05], [0.4, 0.95, -0.18], [0.46, 1.45, -0.5], [0.36, 1.85, -1.0], [0.24, 2.05, -1.45]],
    hornColor: new Color3(0.22, 0.12, 0.32), cloth: new Color3(0.1, 0.07, 0.13), legs: new Color3(0.14, 0.09, 0.2),
    helm: null, teeth: 0, skull: true, spikes: false, wraps: true, skirt: 0.55, thick: 1.5,
  },
  "evil.tempest_lich": {
    horn: [], hornColor: new Color3(0.3, 0.13, 0.11), cloth: new Color3(0.17, 0.09, 0.22), legs: new Color3(0.12, 0.07, 0.15),
    // [S] 494 (a.4): no bell skirt or rags; a team tunic over thin dark legs with black strips trailing is evilDress lichTunic
    helm: new Color3(0.13, 0.08, 0.15), teeth: 0, skull: false, spikes: false, wraps: false, skirt: 0, thick: 1, tines: 7,
  },
  "evil.mad_mechanic": {
    horn: [], hornColor: new Color3(0.3, 0.2, 0.13), cloth: new Color3(0.24, 0.15, 0.1), legs: new Color3(0.16, 0.11, 0.09),
    // [S] 494 (a.1): no cap and no goggles over the eyes; the goggles pushed up on the brow and the top bun are evilDress mechanicGoggles
    helm: null, teeth: 0, skull: false, spikes: false, wraps: false, skirt: 0.95, thick: 1,
  },
  "evil.void_monarch": {
    horn: [], hornColor: new Color3(0.6, 0.6, 0.46), cloth: new Color3(0.08, 0.09, 0.2), legs: new Color3(0.07, 0.07, 0.11),
    helm: null, teeth: 0, skull: false, spikes: true, wraps: false, skirt: 0, thick: 1, boneCrown: true, bone: new Color3(0.6, 0.6, 0.46), harness: true,
  },
  // Custom faction copy of evil.void_monarch (not loop-owned)
  "custom.void_monarch": {
    horn: [], hornColor: new Color3(0.6, 0.6, 0.46), cloth: new Color3(0.08, 0.09, 0.2), legs: new Color3(0.07, 0.07, 0.11),
    helm: null, teeth: 0, skull: false, spikes: true, wraps: false, skirt: 0, thick: 1, boneCrown: true, bone: new Color3(0.6, 0.6, 0.46),
  },
};
const MONARCH_SPIKES: [number, number][] = [[0, 1.5], [-0.55, 0.9], [0.55, 0.9], [-1.2, 0.65], [1.2, 0.65], [-2.0, 0.5], [2.0, 0.5]];
const MONARCH_PAULDRON = 0.62;
const MONARCH_PAULDRON_THICK = 0.17;
const LICH_TINE_TALL = 2.4;
const GOGGLE_GLASS = new Color3(0.55, 0.85, 1);
const EVIL_HORN_ROOT = 0.24;
const EVIL_BONE = new Color3(0.9, 0.82, 0.62);
const EVIL_GLOW = 0.15;
const EVIL_BONE_GLOW = 0.3;
const EVIL_SPIKE = 0.32;
/*
 * The super peasant (units/legacy.super_peasant): a giant farmhand with a shock of straw hair in a plain sack, not a laurel-crowned hero. Read off the reference:
 * a mop of pale straw hair, thick spiky locks swept up and back off the crown (~12 seen), standing ~1 head off the scalp and hanging over the brow; an off-white
 * sack tunic from the shoulders to mid-thigh, belted with a thick tan rope; bare team-skin arms, legs and feet.
 *   hair STRAW_LOCKS locks each STRAW_LOCK heads long, swept STRAW_SWEEP back off upright, self-lit STRAW_GLOW; sack SACK_COLOR, skirt SACK_SKIRT knees long.
 */
const STRAW_COLOR = new Color3(0.92, 0.66, 0.24);
const STRAW_GLOW = 0.2;
const STRAW_LOCKS = 16;
const STRAW_LOCK = 1.1;
const STRAW_SWEEP = 0.75;
const SACK_COLOR = new Color3(0.9, 0.88, 0.82);
const SACK_GLOW = 0.18;
const SACK_SKIRT = 0.62;
const SACK_ROPE = new Color3(0.78, 0.64, 0.4);
/*
 * The cactus (256; units/wild_west.cactus): a man in a full-length cactus suit, not a man holding a green plank. Read off the reference: one dark green robe from
 * the shoulders to the ankle, flaring a little to the hem, with green sleeves to the wrist; a squarish green hood over the head with a window cut on the face so the
 * team-skin face and bead eyes show; team-skin shins and dark shoes under the hem; the whole suit studded with fat brown-maroon four-sided spines (about 40 seen
 * on one side), standing straight out of the cloth; a lilac flower with a yellow eye on the crown of the hood and one low on the robe front.
 *   [R] 451 the robe, its spike grid, the flowers and the boots are wildWestDress CACTUS_ROBE / CACTUS_BOOTS; hood CACTUS_HOOD heads across, CACTUS_HOOD_OPEN of its round open on the face;
 *   sleeves CACTUS_SLEEVE thick; CACTUS_SLEEVE_SPINES per arm segment, CACTUS_HOOD_SPINES on the hood, each CACTUS_SPINE heads tall.
 */
const CACTUS_HOOD = 1.6;
const CACTUS_HOOD_OPEN = 0.26;
const CACTUS_SLEEVE = 1.4;
const CACTUS_SLEEVE_SPINES = 3;
const CACTUS_HOOD_SPINES = 12; // [S] 452 a ring of 8 round the hood and 4 on its crown (critic 451 cactus a.3: "the hood carries one or two")
const CACTUS_SPINE = 0.4;
const CACTUS_GREEN = new Color3(0.12, 0.36, 0.2);
// [S] 452 tan, not maroon (critic 451 cactus a.3: "dark maroon-brown and small - TABS: broad-based tan pyramid spikes"; palette.png cloth tan x1 row)
const CACTUS_SPINE_COLOR = new Color3(0.8, 0.58, 0.32);

// Clothes are solids hung on the body, not a colour painted on it. The lower half of a garment is a faceted bell hung from the waist over the pelvis and the tops of
// the thighs, standing off the legs at its hem: it rides the hips and not the legs, so a stride swings the knees out from under it. length is in thighs, flare is the
// hem's width over the pelvis's.
const SKIRT_WAIST = 1.15;
const ARMOUR_SKIRT_SHADE = 0.8;
const FUR_COLOR = new Color3(0.3, 0.2, 0.13);
function hangSkirt(scene: Scene, body: ArticulatedBody, name: string, length: number, flare: number, material: Material | null): Mesh | null {
  const pelvis = body.allMeshes.find((m) => /_pelvis$/.test(m.name));
  if (!pelvis) return null;
  const size = pelvis.getBoundingInfo().boundingBox.extendSize;
  const drop = Math.abs(body.leftKnee.position.y) * length;
  const skirt = MeshBuilder.CreateCylinder(name, {
    height: drop, diameterTop: size.x * 2 * SKIRT_WAIST, diameterBottom: size.x * 2 * flare, tessellation: 6,
  }, scene);
  skirt.convertToFlatShadedMesh();
  skirt.scaling.z = Math.max(0.7, size.z / size.x * 1.25);
  skirt.position.y = pelvis.position.y + size.y - drop / 2;
  skirt.parent = body.hip;
  skirt.material = material;
  return skirt;
}

// A fur collar is a fat faceted ring laid over the shoulders round the neck, as wide as the chest
function furCollar(scene: Scene, body: ArticulatedBody): Mesh {
  const chest = body.torsoMesh.getBoundingInfo().boundingBox.extendSize;
  const span = chest.x * 2 * body.torsoMesh.scaling.x;
  const collar = MeshBuilder.CreateTorus("furCollar", { diameter: span * 0.64, thickness: span * 0.32, tessellation: 7 }, scene);
  collar.convertToFlatShadedMesh();
  collar.scaling.set(1, 0.85, Math.max(0.75, chest.z * body.torsoMesh.scaling.z / (chest.x * body.torsoMesh.scaling.x) * 1.3));
  collar.position.y = body.torsoMesh.position.y + chest.y * 0.9;
  collar.parent = body.torsoMesh.parent;
  collar.material = getMaterialFactory().getCloth(FUR_COLOR);
  return collar;
}

function shouldFavorTeamBodyColor(materialPreset: MaterialPreset): boolean {
  return TEAM_DOMINANT_BODY_PRESETS.has(materialPreset);
}

export class UnitFactory {
  private _scene: Scene;
  shadowGenerator?: ShadowGenerator;
  /** Joins each unit's shadow casters into one mesh for the shadow maps (shadowProxy.ts); without it every piece is its own caster */
  shadowProxies?: ShadowProxies;
  /** Joins each unit's pieces by material so a pass draws ten meshes for it and not fifty (drawBatch.ts) */
  drawBatches?: DrawBatches;

  constructor(scene: Scene) {
    this._scene = scene;
  }

  spawn(
    unitDefinition: UnitDefinition,
    team: number,
    position: Vector3,
    options: SpawnVisualOptions = {},
  ): RuntimeUnit {
    // A Custom copy (copyOf) is built as the unit it copies: every look keyed by id or faction reads the original's; the runtime unit keeps its own
    const original = unitDefinition.copyOf ? getUnit(unitDefinition.copyOf) : undefined;
    const definition = original ? { ...unitDefinition, id: original.id, faction: original.faction } : unitDefinition;
    const ragdoll = getRagdollProfile(definition.ragdollProfileId);
    const crowdPhysics = getCrowdPhysicsProfile(definition.crowdPhysicsProfileId);
    // The ?art design sets the rig's proportions; baseRigOnly keeps them (physics fits its shapes to the rig the figure is drawn on, rule 4 of
    // docs/physics-plan.md) and leaves off only the design's meshes (dress)
    const design = activeDesign(definition.id);
    const dress = options.baseRigOnly ? null : design;
    // A vehicle's linked crewman (main.ts spawnLinkedActor) spawns under the vehicle's own id on a humanoid rig: its design draws him, not the machine
    const designCrew = !!options.forceArticulatedBody && isVehicleUnit(definition.id);
    const ownVisual = options.visualOverride ?? getUnitVisual(definition.id);
    const visual = design?.proportions && !designCrew ?{ ...ownVisual, proportions: design.proportions as UnitVisualConfig["proportions"] } : ownVisual;
    const linkedPreset = getLinkedActorPreset(definition.id);
    const materialPreset = visual.materialPreset ?? "default";

    // Team color is the skin and dominates the body; faction color and material preset only tint it,
    // with low-skin/non-skin units biased even further toward team ownership.
    const factionColor = FACTION_COLORS[definition.faction] ?? new Color3(0.5, 0.5, 0.5);
    const teamColor = TEAM_COLORS[team] ?? new Color3(0.5, 0.5, 0.5);
    const shouldUseVehicleBody = isVehicleUnit(definition.id) && !options.forceArticulatedBody;
    const isArmored = materialPreset === "medieval_steel" || materialPreset === "ancient_bronze"
      || materialPreset === "good_gold" || materialPreset === "secret_hero" || materialPreset === "secret_holy";
    const bodyColor = Color3.Lerp(
      factionColor,
      teamColor,
      isArmored ? 0.95 : shouldUseVehicleBody || shouldFavorTeamBodyColor(materialPreset) ? 0.9 : 0.85,
    );
    const skinColor = teamColor.scale(0.9);
    const isZeus = definition.id === "ancient.zeus";
    const bareSkinned = definition.faction === FactionId.Tribal && !shouldFavorTeamBodyColor(materialPreset);

    let body;
    let propMeshes: Mesh[] = [];

    if (shouldUseVehicleBody) {
      // Build as vehicle/equipment instead of humanoid
      body = buildVehicleBody(this._scene, definition.id, bodyColor, {
        showOperators: options.suppressDecorativeOperators ? false : true,
      });
      // [S] the wheelbarrow's three men dressed as themselves (349; WHEELBARROW_OVERALLS)
      const crew = wheelbarrowCrew(body);
      if (crew) propMeshes.push(...dressWheelbarrowCrew(this._scene, crew, teamColor));
    } else {
      // Build articulated humanoid body
      body = buildArticulatedBody(
        this._scene,
        `${team}_${definition.id}_${Math.random().toString(36).slice(2, 6)}`,
        // Linked gun crew are built to the infantry's widths like a machine's own operator
        visual.posePreset === "crew" ? crewProportions(visual.proportions) : visual.proportions,
        bodyColor,
        {
          detailLevel: visual.bodyDetailLevel ?? "standard",
          showNeck: true,
          // [S] 471b the Super Boxer is shirtless: no armour pads or belt plate (audit 468 super_boxer a.2)
          showShoulderPads: isArmored && !isZeus && definition.id !== "legacy.super_boxer" && definition.id !== "good.devout_gauntlet" && definition.id !== "good.righteous_paladin" && definition.id !== "good.radiant_glaive" && definition.id !== "good.celestial_aegis",
          showBelt: isArmored && definition.id !== "legacy.super_boxer" && definition.id !== "good.devout_gauntlet" && definition.id !== "good.righteous_paladin" && definition.id !== "good.radiant_glaive" && definition.id !== "good.celestial_aegis",
        },
      );
      // [S] 541 (a.1): the Ice Giant's rig restretched to an ape's before anything hangs on it: long thick arms set wide, a small waist (secretDress ICE_APE)
      if (definition.id === "secret.ice_giant") iceGiantApeBuild(body);
      // Attach weapon, hat, shield, special props
      propMeshes = attachProps(this._scene, body, visual, visual.proportions.scale ?? 1.0, teamColor);
      // [S] 518 (a.1): the Raptor Rider sits on his raptor's back: his hip lifts as the mount's does (propBuilder buildRaptorMount)
      if (definition.id === "secret.raptor_rider" && visual.special !== "raptor_mount") body.hip.position.y *= 1 + RAPTOR_MOUNT.lift;
      // [S] 531 (a.2; secret.cavalry.png: the knight sits high in the saddle, his head well over the horse's): the horse is its own actor (scale 1.3,
      // legLength .78, back at its hip x (1 + HORSE_LIFT .9)), so the rider's hip lifts CAVALRY_SEAT.lift of its own height onto that back
      if (definition.id === "secret.cavalry" && visual.special !== "mount_horse") body.hip.position.y *= 1 + CAVALRY_SEAT.lift;
      // Arms are bare team-coloured skin (TABS); the torso and thighs keep the cloth or armour colour as a
      // tunic and trousers down to the ankle, and the feet are boots a shade darker than the trousers. Whole-body presets (ghost, bone, void...)
      // stay one material.
      if (bareSkinned) {
        // Bare from head to foot (TABS tribal): only the pelvis block keeps the body material, as the loincloth;
        // the thigh heads that sink into its corners are bare leg.
        for (const mesh of body.root.getChildMeshes(false)) {
          if (mesh.material !== body.bodyMaterial || propMeshes.includes(mesh as Mesh)) continue;
          if (!/_pelvis$/.test(mesh.name)) mesh.material = body.skinMaterial;
        }
        // Hair mop: a coarse faceted lump half as big again as the head, set up and back so the face stays bare. Not under a bone skull cap: the cap is his crown.
        // ...or his own hair (tribalDress: the stoner's long locks)
        const ownHair = dressTribalHair(this._scene, body, definition.id);
        if (ownHair) propMeshes.push(...ownHair);
        else if (visual.hat !== "bone_mask" && visual.hat !== "beast_skull" && visual.hat !== "antler_skull") {
          const headSize = body.headMesh.getBoundingInfo().boundingBox.extendSize.y * 2;
          const hair = MeshBuilder.CreateSphere(`${body.headMesh.name}_hair`, { diameter: headSize * 1.5, segments: 3 }, this._scene);
          hair.position.set(0, headSize * 0.24, -headSize * 0.14);
          hair.material = getMaterialFactory().getCloth(TRIBAL_HAIR_COLOR);
          hair.convertToFlatShadedMesh();
          hair.parent = body.headMesh;
          propMeshes.push(hair);
        }
        if (TRIBAL_TUNIC_UNITS.has(definition.id)) propMeshes.push(...dressTribalTunic(this._scene, body));
        propMeshes.push(...dressTribalHideDress(this._scene, body, definition.id));
        if (TRIBAL_CAPE_UNITS.has(definition.id)) propMeshes.push(...dressTribalCape(this._scene, body));
        // A strung necklace (tribalDress) in place of the dark fur collar
        propMeshes.push(...dressTribalNecklace(this._scene, body, definition.id));
        // ...and the rope, skull and bones over the loincloth (tribalDress)
        propMeshes.push(...dressTribalLoincloth(this._scene, body, definition.id));
        // ...and bone bracelets round the wrists (tribalDress)
        propMeshes.push(...dressTribalBracelets(this._scene, body, definition.id));
        // ...and skulls strapped to the upper arms as shoulder guards (tribalDress)
        propMeshes.push(...dressTribalPauldrons(this._scene, body, definition.id));
      } else if (!shouldFavorTeamBodyColor(materialPreset)) {
        for (const limb of [body.leftUpperArm, body.rightUpperArm]) {
          limb.material = body.skinMaterial;
        }
      }
    }

    const clothed = !shouldUseVehicleBody && !shouldFavorTeamBodyColor(materialPreset);
    applyMaterialPreset(body, visual, bodyColor, skinColor, clothed ? (isArmored ? ARMOUR_PRESET_WEIGHT : CLOTHED_PRESET_WEIGHT) : BODY_PRESET_WEIGHT, shouldUseVehicleBody ? 0 : SKIN_GLOW);
    if (!shouldUseVehicleBody && body.headMesh.material === body.skinMaterial) {
      const headMaterial = body.skinMaterial.clone(`${body.skinMaterial.name}_head`);
      headMaterial.emissiveColor = body.skinMaterial.emissiveColor.scale(HEAD_GLOW);
      body.headMesh.material = headMaterial;
    }
    if (bareSkinned && clothed) {
      body.bodyMaterial.baseColor = LOINCLOTH_COLOR;
      // Bare feet are a slightly darker shade of the skin, so a bare leg still ends in a foot and not a point.
      const soleMaterial = getMaterialFactory().getCloth(body.skinMaterial.baseColor.scale(BARE_FOOT_SHADE));
      for (const mesh of [...body.leftKnee.getChildMeshes(true), ...body.rightKnee.getChildMeshes(true)]) {
        if (/_[lr]FootM$/.test(mesh.name)) mesh.material = soleMaterial;
      }
    } else if (clothed) {
      // Warm cloth rotates toward orange and tan, cool cloth toward teal, so neither drifts into the other team's colour.
      const accentTint = !isArmored && visual.accentColor ? Color3.FromHexString(visual.accentColor) : null;
      const hsv = (accentTint ? Color3.Lerp(body.bodyMaterial.baseColor, accentTint, CLOTH_ACCENT_WEIGHT) : body.bodyMaterial.baseColor).toHSV();
      const cool = hsv.r > 150 && hsv.r < 300;
      const shade = (factor: number) => cool ? factor : 1 - (1 - factor) * WARM_SHADE_KEEP;
      const legShade = (factor: number) => cool ? factor : 1 - (1 - factor) * WARM_LEG_SHADE_KEEP;
      const hue = isArmored ? hsv.r + (cool ? COOL_ARMOUR_HUE_SHIFT : 0) : (hsv.r + (cool ? -COOL_CLOTH_HUE_SHIFT : CLOTH_HUE_SHIFT) + 360) % 360;
      const saturation = cool ? (isArmored ? Math.max(hsv.g, COOL_ARMOUR_SATURATION) : Math.max(hsv.g * CLOTH_SATURATION, COOL_CLOTH_SATURATION)) : Math.min(1, hsv.g * WARM_SATURATION);
      body.bodyMaterial.baseColor = Color3.HSVtoRGBToRef(hue, saturation, hsv.b * shade(CLOTH_SHADE) * (isArmored ? (cool ? COOL_ARMOUR_SHADE : shade(ARMOUR_SHADE)) : 1), new Color3());
      // Trousers and boots are shades of the team skin, not of the tunic: orange-tan legs vanish against the autumn grass, and cool legs shaded from the tunic were one navy with it.
      const legBase = isArmored ? body.bodyMaterial.baseColor : body.skinMaterial.baseColor;
      const plateLegs = isArmored && cool;
      const trouserMaterial = getMaterialFactory().getCloth(plateLegs ? legBase : legBase.scale(legShade(TROUSER_SHADE)));
      for (const leg of [body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) {
        leg.material = trouserMaterial;
      }
      const bootMaterial = getMaterialFactory().getCloth(plateLegs ? COOL_ARMOUR_BOOT : legBase.scale(legShade(TROUSER_SHADE) * legShade(BOOT_SHADE)));
      for (const mesh of [...body.leftKnee.getChildMeshes(true), ...body.rightKnee.getChildMeshes(true)]) {
        if (/_[lr]FootM$/.test(mesh.name)) mesh.material = bootMaterial;
      }
    }

    if (SKELETON_UNITS.has(definition.id) && !shouldUseVehicleBody) {
      propMeshes.push(...dressSkeleton(this._scene, body, teamColor, definition.id));
    }
    if (definition.id === "good.celestial_aegis" && !shouldUseVehicleBody) propMeshes.push(...aegisButterflyHair(this._scene, body, teamColor));
    // [S] 486 cropped sleeveless team hoodie, bare waist, gold toggle (goodDress)
    if (definition.id === "good.celestial_aegis" && !shouldUseVehicleBody) propMeshes.push(...aegisHoodie(this._scene, body, teamColor));
    // [S] 486 flared team skirt with black waist, gold hem and bordered gold front (goodDress)
    if (definition.id === "good.celestial_aegis" && !shouldUseVehicleBody) propMeshes.push(...aegisSkirt(this._scene, body, teamColor));
    // [S] 488 her field bubble and six orbs stand round her from spawn (goodMagic; the battle finds and runs them)
    if (definition.id === "good.celestial_aegis" && !shouldUseVehicleBody && !design) { aegisField(body.root); aegisOrbits(body.root, teamColor); }
    if (definition.id === "good.radiant_glaive" && !shouldUseVehicleBody) propMeshes.push(...radiantHelmet(this._scene, body, teamColor));
    // [S] 486 gold-trimmed team vest over baggy white uneven sleeves (goodDress)
    if (definition.id === "good.radiant_glaive" && !shouldUseVehicleBody) propMeshes.push(...radiantVest(this._scene, body, teamColor));
    // [S] 487 team trousers with gold half-diamond, knee and shin bands, white gold-banded shoes (goodDress)
    if (definition.id === "good.radiant_glaive" && !shouldUseVehicleBody) propMeshes.push(...radiantTrousers(this._scene, body, teamColor));
    // [S] 487 team cape with a gold bottom line and gold shoulder clasps (goodDress)
    if (definition.id === "good.radiant_glaive" && !shouldUseVehicleBody) propMeshes.push(...radiantCape(this._scene, body, teamColor));
    if (definition.id === "good.chronomancer" && !shouldUseVehicleBody) propMeshes.push(...chronoCrown(this._scene, body));
    // [S] 489 tall black cone hat studded with team spikes (evilDress)
    if (definition.id === "evil.exiled_sentinel" && !shouldUseVehicleBody) { propMeshes.push(...sentinelConeHat(this._scene, body, teamColor)); propMeshes.push(...sentinelMane(this._scene, body)); propMeshes.push(...sentinelShoulderSpikes(this._scene, body)); propMeshes.push(...sentinelLeggings(this._scene, body, teamColor)); propMeshes.push(...sentinelUniform(this._scene, body, teamColor)); }
    // [S] 486 the huge gold spiked clock ring behind his shoulders (goodDress)
    if (definition.id === "good.chronomancer" && !shouldUseVehicleBody) propMeshes.push(...chronoBackRing(this._scene, body));
    // [S] 488 white gold-trimmed crop top over a bare team midriff (goodDress)
    if (definition.id === "good.chronomancer" && !shouldUseVehicleBody) propMeshes.push(...chronoCropTop(this._scene, body));
    // [S] 488 baggy white knee breeches, belt with gold buckle, white gold-banded boots (goodDress)
    if (definition.id === "good.chronomancer" && !shouldUseVehicleBody) propMeshes.push(...chronoBreeches(this._scene, body));
    // [S] 488 gold arm bands with white winglets (goodDress)
    if (definition.id === "good.chronomancer" && !shouldUseVehicleBody) propMeshes.push(...chronoArmBands(this._scene, body));
    if (definition.id === "good.divine_arbiter" && !shouldUseVehicleBody) propMeshes.push(...arbiterPetalCollar(this._scene, body));
    if (definition.id === "good.divine_arbiter" && !shouldUseVehicleBody) propMeshes.push(...arbiterMitre(this._scene, body, teamColor));
    // [S] 487 team robe with puffed elbow sleeves and yellow gloves (goodDress)
    if (definition.id === "good.divine_arbiter" && !shouldUseVehicleBody) propMeshes.push(...arbiterRobe(this._scene, body, teamColor));
    // [S] 487 short split team skirt with gold hems over grey trousers, bare feet (goodDress)
    if (definition.id === "good.divine_arbiter" && !shouldUseVehicleBody) propMeshes.push(...arbiterCoatSkirt(this._scene, body, teamColor));
    if (definition.id === "good.devout_gauntlet" && !shouldUseVehicleBody) {
      propMeshes.push(...devoutTrousers(this._scene, body, teamColor));
      propMeshes.push(...devoutCirclet(this._scene, body));
      propMeshes.push(...devoutShoulders(this._scene, body));
      propMeshes.push(...devoutMoustache(this._scene, body));
      propMeshes.push(...devoutArmWraps(this._scene, body));
      // His narrow chest is bare team skin, including the shoulder hull.
      body.torsoMesh.material = body.skinMaterial;
      for (const mesh of body.torso.getChildMeshes(true)) {
        if (mesh.name.endsWith("_yoke") || mesh.name.endsWith("_UpperArm")) mesh.material = body.skinMaterial;
      }
      body.leftUpperArm.material = body.skinMaterial;
      body.rightUpperArm.material = body.skinMaterial;
    }
    if (definition.id === "spooky.reaper" && !shouldUseVehicleBody) {
      propMeshes.push(...dressReaper(this._scene, body, teamColor));
      // [S] 435 the Reaper Wings: six dark tendrils fanned from his upper back, three each side (spookyDress REAPER_TENDRILS)
      propMeshes.push(...reaperTendrils(this._scene, body));
      // [S] 439 cream bone legs hanging loose under him as he hovers (spookyDress REAPER_LEGS, proceduralAnimation REAPER_HOVER)
      propMeshes.push(...reaperLegs(this._scene, body));
    }
    if (definition.id === "secret.tree_giant" && !shouldUseVehicleBody) {
      propMeshes.push(...dressTreeGiant(this._scene, body, teamColor));
    }
    // Medieval units' own hair, cloth and ornaments (medievalDress)
    if (definition.faction === FactionId.Medieval && !shouldUseVehicleBody) {
      propMeshes.push(...dressMedieval(this._scene, body, definition.id, teamColor));
    }
    if (definition.id === "renaissance.painter" && !shouldUseVehicleBody) {
      propMeshes.push(...dressPainter(this._scene, body, teamColor, propMeshes));
      // ...and his long dark hair from under the beret (tribalDress)
      propMeshes.push(...(dressTribalHair(this._scene, body, definition.id) ?? []));
    }
    // [S] the halfling's shaggy brown mop (340; tribalDress SHAGGY)
    if (definition.id === "farmer.halfling" && !shouldUseVehicleBody) {
      // [S] ...now a bushy mop of splayed locks (382; farmerDress HALFLING_MOP)
      propMeshes.push(...halflingMop(this._scene, body));
      // [S] ...and his shorts and hairy feet (342-343; HALFLING_SHORTS, HALFLING_FEET)
      propMeshes.push(...dressHalfling(this._scene, body, teamColor));
      // [S] ...his long open jacket over a light vest, white shirt V, dark belt and big grey buckle (376; farmerDress HALFLING_COAT)
      propMeshes.push(...halflingJacket(this._scene, body, teamColor));
    }
    // [S] the minotaur in his own brown fur, team colour only on his belt and pauldron, a leather sash (378; ancientDress dressMinotaur)
    if (definition.id === "ancient.minotaur" && !shouldUseVehicleBody) {
      propMeshes.push(...dressMinotaur(this._scene, body, teamColor, propMeshes));
    }
    // [S] the sarissa's dark team cape to the calves and folded collar (383; ancientDress dressSarissa)
    if (definition.id === "ancient.sarissa" && !shouldUseVehicleBody) {
      propMeshes.push(...dressSarissa(this._scene, body, teamColor));
      // [S] big brown belt, a dagger down his left hip, brown bracers (384; ancientDress sarissaKit)
      propMeshes.push(...sarissaKit(this._scene, body));
    }
    // [S] the shield bearer's lorica segmentata: fitted brown hoops round the trunk, flat shoulder strips (384; ancientDress dressShieldBearer)
    if (definition.id === "ancient.shield_bearer" && !shouldUseVehicleBody) {
      propMeshes.push(...dressShieldBearer(this._scene, body));
    }
    // [S] the hoplite's dark brown greaves over brown strapped sandals (384; ancientDress dressHoplite)
    if (definition.id === "ancient.hoplite" && !shouldUseVehicleBody) {
      propMeshes.push(...dressHoplite(this._scene, body));
    }
    // [S] Zeus's dirty-blond bolt-hair beard and locks, olive leaves at the temples (379; ancientDress dressZeus)
    if (definition.id === "ancient.zeus" && !shouldUseVehicleBody) {
      propMeshes.push(...dressZeus(this._scene, body, propMeshes));
    }
    // [S] the snake archer's team hood, face wrap and tied collar, no khaki box (382; ancientDress dressSnakeArcher)
    if (definition.id === "ancient.snake_archer" && !shouldUseVehicleBody) {
      propMeshes.push(...dressSnakeArcher(this._scene, body, teamColor));
      // [S] the snake nocked in his draw fist (385; ancientDress SNAKE)
      propMeshes.push(...heldSnake(this._scene, body).getChildMeshes() as Mesh[]);
      // [S] ...a brown baldric to the back quiver, brown belt and gold buckle, brown knee boots over strap sandals (386; ancientDress SNAKE_KIT)
      propMeshes.push(...snakeArcherKit(this._scene, body));
    }
    // [S] the Ice Archer's round team cap with a pale fur brim and snow pom, in place of the shared hood cone (396; vikingDress ICE_ARCHER_CAP)
    if (definition.id === "viking.ice_archer" && !shouldUseVehicleBody) {
      propMeshes.push(...iceArcherCap(this._scene, body, teamColor));
      // [S] ...and her pale jagged snow mantle over both shoulders (402; vikingDress ICE_ARCHER_MANTLE)
      propMeshes.push(...iceArcherMantle(this._scene, body));
      // [S] 404 ...and the Brawler's leg kit: puffy team trousers, cream fur calf cuffs over brown boots (re-audit 403 a.2/a.3: "slim blue legs straight
      // down to the boots, no fur", "team-blue boots"; viking.ice_archer.red.png: the same cut as the Brawler's). The shared BRAWLER_LEGS cut.
      // [S] 411 with khaki shin wraps in place of the fur cuffs (CONFIRM 405 a.4; .red.png: baggy khaki wraps knee to mid-shin; vikingDress LEG_WRAPS)
      propMeshes.push(...brawlerLegs(this._scene, body, teamColor, { wrap: 1 }));
      // [S] 409 ...and her long-sleeved belted team coat over the fur-tinted trunk (vikingDress ICE_ARCHER_COAT; its skirt below in the same cloth)
      propMeshes.push(...iceArcherCoat(this._scene, body, teamColor));
      // [S] 410 ...and her broad leather quiver slab at the off hip, in place of the back tube (vikingDress ICE_ARCHER_QUIVER)
      propMeshes.push(...iceArcherQuiver(this._scene, body));
    }
    // [S] 416 the Monkey King's long team staff with gold banded ends and his tail over his head (dynastyDress MONKEY_STAFF, MONKEY_TAIL)
    if (definition.id === "dynasty.monkey_king" && !shouldUseVehicleBody) {
      propMeshes.push(...monkeyTrunk(this._scene, body, teamColor)); // [S] 428 slim trunk and shoulders, team waist wrap; first, so his dress is cut on it (dynastyDress MONKEY_TRUNK)
      propMeshes.push(...monkeyStaff(this._scene, body, teamColor), ...monkeyTail(this._scene, body, teamColor));
      propMeshes.push(...monkeyCrown(this._scene, body, teamColor)); // [S] 420 gold swirl circlet with two team feather antennae (dynastyDress MONKEY_CROWN)
      propMeshes.push(...monkeyFace(this._scene, body, teamColor)); // [R] 430 light peach baboon mask, jutting muzzle, team nose strip (dynastyDress MONKEY_FACE)
      propMeshes.push(...monkeyHair(this._scene, body)); // [S] 429 orange-blonde ring of curls round the face, hair over the crown (dynastyDress MONKEY_HAIR)
      propMeshes.push(...monkeyShorts(this._scene, body, teamColor)); // [S] 422 puffy team shorts to gold knee cuffs, pointy shoes (dynastyDress MONKEY_SHORTS)
      propMeshes.push(...monkeyRobe(this._scene, body, teamColor)); // [S] 422 team robe over the left side only, gold strips, scarf (dynastyDress MONKEY_ROBE)
    }
    // [S] 423 the Flintlock's open team vest over a bare team chest (pirateDress PIRATE_VEST)
    if (definition.id === "pirate.flintlock" && !shouldUseVehicleBody) propMeshes.push(...pirateVest(this._scene, body, teamColor));
    // [S] 424 the Flintlock's brown rolled-up pants to mid-shin with a turned cuff (pirateDress PIRATE_PANTS)
    if (definition.id === "pirate.flintlock" && !shouldUseVehicleBody) propMeshes.push(...piratePants(this._scene, body));
    // [S] 432 the Flintlock's ginger locks, three thin strands either side of the face from under the bandana to the jaw (pirateDress FLINTLOCK_LOCKS;
    // in place of the 429 PIRATE_HAIR team-dark panels, CONFIRM 430 a.2)
    if (definition.id === "pirate.flintlock" && !shouldUseVehicleBody) propMeshes.push(...flintlockLocks(this._scene, body));
    // [S] 430 the Flintlock's plain grey socks from the pant cuff into the shoe (pirateDress PLAIN_SOCKS)
    if (definition.id === "pirate.flintlock" && !shouldUseVehicleBody) propMeshes.push(...flintlockSocks(this._scene, body, teamColor));
    // [S] 431 the Flintlock's and the Bomb Thrower's bandana is the team colour, a cloth dome down to the brow with a knot behind, in place of the fixed
    // accent "bandana" hat (CONFIRM 430 flintlock a.1, bomb_thrower a.1; pirateDress CANNON_BANDANNA, the cannon rider's)
    if ((definition.id === "pirate.flintlock" || definition.id === "pirate.bomb_thrower") && !shouldUseVehicleBody) propMeshes.push(...cannonBandanna(this._scene, body, teamColor));
    // [S] 423 the Bomb Thrower's open vest over his bare team chest, the same cut (pirate.bomb_thrower.red.png; pirateDress PIRATE_VEST)
    if (definition.id === "pirate.bomb_thrower" && !shouldUseVehicleBody) propMeshes.push(...pirateVest(this._scene, body, teamColor));
    // [S] 424 the Bomb Thrower's ripped tan shorts to above the knee, their hem torn into points (pirateDress PIRATE_SHORTS)
    if (definition.id === "pirate.bomb_thrower" && !shouldUseVehicleBody) propMeshes.push(...pirateShorts(this._scene, body));
    // [S] 429 the Bomb Thrower's team-and-grey ringed socks from below the knee into the shoe (pirateDress PIRATE_SOCKS)
    if (definition.id === "pirate.bomb_thrower" && !shouldUseVehicleBody) propMeshes.push(...pirateSocks(this._scene, body, teamColor));
    // [S] 430 the Bomb Thrower's team sash from the belt across the front to a pouch and bomb at his right hip (pirateDress BOMB_SASH)
    if (definition.id === "pirate.bomb_thrower" && !shouldUseVehicleBody) propMeshes.push(...bombSash(this._scene, body, teamColor));
    // [S] 431 the Bomb Thrower's wide orange-brown leather belt over the vest's foot, a big square tan buckle (pirateDress PIRATE_BELT)
    if (definition.id === "pirate.bomb_thrower" && !shouldUseVehicleBody) propMeshes.push(...pirateBelt(this._scene, body));
    // [S] 426 the Blunderbuss's barrel armour: upright brown staves, two dark hoops, straps over the shoulders (pirateDress BARREL_ARMOUR)
    if (definition.id === "pirate.blunderbuss" && !shouldUseVehicleBody) propMeshes.push(...barrelArmour(this._scene, body));
    // [S] 427 the Blunderbuss's flat plank hat, a barrel lid worn on the crown (pirateDress PLANK_HAT)
    if (definition.id === "pirate.blunderbuss" && !shouldUseVehicleBody) propMeshes.push(...plankHat(this._scene, body));
    // [S] 428 ...and his barrel bracers, brown staves with black straps round each forearm and upper arm (pirateDress BARREL_BRACERS)
    if (definition.id === "pirate.blunderbuss" && !shouldUseVehicleBody) propMeshes.push(...barrelBracers(this._scene, body));
    // [S] 432 ...and his barrel greaves, stave barrels with black straps round each thigh and each shin (pirateDress BARREL_GREAVES)
    if (definition.id === "pirate.blunderbuss" && !shouldUseVehicleBody) propMeshes.push(...barrelGreaves(this._scene, body));
    // [S] 430 the Blunderbuss's dark-brown hair from under the plank hat to his shoulders either side of the face (pirateDress PIRATE_HAIR, BLUNDERBUSS_HAIR)
    if (definition.id === "pirate.blunderbuss" && !shouldUseVehicleBody) propMeshes.push(...blunderbussHair(this._scene, body));
    // [S] 426 the Harpooner's open team coat with tan lapels over a white V undershirt (pirateDress OPEN_COAT)
    if (definition.id === "pirate.harpooner" && !shouldUseVehicleBody) propMeshes.push(...openCoat(this._scene, body, teamColor));
    // [S] 432 the Harpooner's beige pants rolled to mid-calf over bare team-skin shins (pirateDress HARPOONER_PANTS)
    if (definition.id === "pirate.harpooner" && !shouldUseVehicleBody) propMeshes.push(...harpoonerPants(this._scene, body));
    // [S] 433 the Harpooner's brown buckled shoes under short grey socks (pirateDress HARPOONER_SHOES)
    if (definition.id === "pirate.harpooner" && !shouldUseVehicleBody) propMeshes.push(...harpoonerShoes(this._scene, body));
    // [S] 430 the Harpooner's short full dark-brown beard round the jaw under the eyes (pirateDress PIRATE_BEARD)
    if (definition.id === "pirate.harpooner" && !shouldUseVehicleBody) propMeshes.push(...pirateBeard(this._scene, body));
    // [S] 434 the Vampire's empty clawed Hungry Hands (spookyDress VAMPIRE_CLAWS)
    if (definition.id === "spooky.vampire" && !shouldUseVehicleBody) propMeshes.push(...vampireClaws(this._scene, body));
    // [S] 437 the Vampire's bat form, built hidden, swapped in for him while his swoop flies (spookyDress VAMPIRE_BAT, RuntimeUnit._tendBatForm)
    if (definition.id === "spooky.vampire" && !shouldUseVehicleBody) propMeshes.push(...vampireBat(this._scene, body, teamColor));
    // [S] 438 the Vampire's dark brown slicked-back hair with a widow's peak, as on his bat (spookyDress VAMPIRE_HAIR)
    if (definition.id === "spooky.vampire" && !shouldUseVehicleBody) propMeshes.push(...vampireHair(this._scene, body));
    // [S] 439 the Vampire's short pointed team cape and a fan of tall team spikes standing up behind his head (spookyDress VAMPIRE_COLLAR)
    if (definition.id === "spooky.vampire" && !shouldUseVehicleBody) propMeshes.push(...vampireCollar(this._scene, body, teamColor));
    // [S] 440 ...a dark brown beard round the jaw with a goatee point and two white fangs at the mouth (spookyDress VAMPIRE_BEARD)
    if (definition.id === "spooky.vampire" && !shouldUseVehicleBody) propMeshes.push(...vampireBeard(this._scene, body));
    // [S] 441 ...white shirt sleeves, a white V at the chest under the team vest, a dark belt (spookyDress VAMPIRE_VEST)
    if (definition.id === "spooky.vampire" && !shouldUseVehicleBody) propMeshes.push(...vampireVest(this._scene, body, teamColor));
    // [S] 436 the Candlehead's forearms sheathed in lumpy cream candles with cyan flames at the foot, the torch stick hidden (spookyDress CANDLE_ARMS)
    if (definition.id === "spooky.candlehead" && !shouldUseVehicleBody) propMeshes.push(...candleArms(this._scene, body));
    // [S] 438 the Candlehead's melted cream wax cap and candle tower over the head, a big cyan flame on top (spookyDress CANDLE_TOWER)
    if (definition.id === "spooky.candlehead" && !shouldUseVehicleBody) propMeshes.push(...candleTower(this._scene, body));
    // [S] 439 the Candlehead's square team robe to mid-thigh, a dark hem band and a gold-edged white V bib (spookyDress CANDLE_ROBE)
    if (definition.id === "spooky.candlehead" && !shouldUseVehicleBody) propMeshes.push(...candleRobe(this._scene, body, teamColor));
    // [S] 440 ...and dark team boots to the knee with two gold rings at the top (spookyDress CANDLE_BOOTS)
    if (definition.id === "spooky.candlehead" && !shouldUseVehicleBody) propMeshes.push(...candleBoots(this._scene, body, teamColor));
    // [S] 435 the Swordcaster's black bowl cut round his bare face in place of the closed hood (spookyDress SWORDCASTER_BOWL)
    if (definition.id === "spooky.swordcaster" && !shouldUseVehicleBody) propMeshes.push(...swordcasterBowl(this._scene, body));
    // [S] 436 the Swordcaster's charcoal locked cuirass, team studs and a chained grey padlock on the chest (spookyDress SWORDCASTER_CUIRASS)
    if (definition.id === "spooky.swordcaster" && !shouldUseVehicleBody) propMeshes.push(...swordcasterCuirass(this._scene, body, teamColor));
    // [S] 437 the Swordcaster's flared team tunic skirt to mid-thigh with dark stripes (spookyDress SWORDCASTER_SKIRT)
    if (definition.id === "spooky.swordcaster" && !shouldUseVehicleBody) propMeshes.push(...swordcasterSkirt(this._scene, body, teamColor));
    // [S] 437 the Skeleton Warrior's team Roman helmet with cheek guards to the jaw, in place of the round hood (spookyDress STIFFY_HELMET)
    if (definition.id === "spooky.skeleton_warrior" && !shouldUseVehicleBody) propMeshes.push(...stiffyHelmet(this._scene, body, teamColor));
    // [S] 439 ...and baggy team shorts to the knee with rag-point hems and a brown belt, in place of the skirt (spookyDress STIFFY_SHORTS)
    if (definition.id === "spooky.skeleton_warrior" && !shouldUseVehicleBody) propMeshes.push(...stiffyShorts(this._scene, body, teamColor));
    // [S] 534 the Skeleton Giant's are cut to mid-thigh (spec at GIANT_BUILD)
    if (definition.id === "secret.skeleton_giant" && !shouldUseVehicleBody) propMeshes.push(...stiffyShorts(this._scene, body, teamColor, { hem: GIANT_BUILD.hem, out: GIANT_BUILD.out }));
    // [S] 536 (a.4) the Witch's tattered dark team robe with light bands, sash and belt, over shorts ripped to the femurs (secretDress WITCH_ROBE)
    if (definition.id === "secret.witch" && !shouldUseVehicleBody) {
      propMeshes.push(...stiffyShorts(this._scene, body, witchRobeDark(teamColor), { hem: 0.5 }));
      propMeshes.push(...witchRobe(this._scene, body, teamColor));
    }
    // [S] 440 ...and team greaves from the knee down the shin over slim bare bone feet (spookyDress STIFFY_GREAVES)
    if (definition.id === "spooky.skeleton_warrior" && !shouldUseVehicleBody) propMeshes.push(...stiffyGreaves(this._scene, body, teamColor));
    // [S] 437 the Skeleton Archer's team hood round the skull with a ragged shoulder capelet (spookyDress SKELETON_HOOD)
    if (definition.id === "spooky.skeleton_archer" && !shouldUseVehicleBody) propMeshes.push(...skeletonArcherHood(this._scene, body, teamColor));
    // [S] 438 ...and no skirt: a brown belt round his bare bone pelvis, small team tassels hung off it (spookyDress SKELETON_BELT)
    if (definition.id === "spooky.skeleton_archer" && !shouldUseVehicleBody) propMeshes.push(...skeletonArcherBelt(this._scene, body, teamColor));
    // [S] 439 ...team bracers round his forearms and low brown boots with turned cuffs (spookyDress ARCHER_KIT)
    if (definition.id === "spooky.skeleton_archer" && !shouldUseVehicleBody) propMeshes.push(...skeletonArcherKit(this._scene, body, teamColor));
    // [S] 442 the shared bone is flat unlit cream: every bone mesh out of the glow layer (spookyDress SKELETON_BONE)
    if ((/^spooky\.(skeleton_warrior|skeleton_archer|reaper)$/.test(definition.id) || SKELETON_UNITS.has(definition.id)) && !shouldUseVehicleBody) unglowBone(this._scene, body.root);
    // [S] 437 the Pirate Queen's body cut narrow before her dress is fitted to it: trunk, yoke, shoulders, pelvis, hips (pirateDress QUEEN_FRAME)
    if (definition.id === "pirate.pirate_queen" && !shouldUseVehicleBody) queenFrame(body);
    // [S] 427 the Pirate Queen's team bandana, its flap down over her left eye (pirateDress QUEEN_BANDANA)
    if (definition.id === "pirate.pirate_queen" && !shouldUseVehicleBody) propMeshes.push(...queenBandana(this._scene, body, teamColor));
    // [S] 428 the Pirate Queen's brown bomb sash from her right shoulder to her left hip, four black bombs on it (pirateDress QUEEN_SASH)
    if (definition.id === "pirate.pirate_queen" && !shouldUseVehicleBody) propMeshes.push(...queenSash(this._scene, body));
    // [S] 430 the Pirate Queen's long black curly locks with tan beads from under the bandana to her shoulders (pirateDress QUEEN_HAIR)
    if (definition.id === "pirate.pirate_queen" && !shouldUseVehicleBody) propMeshes.push(...queenHair(this._scene, body));
    // [S] 431 the Pirate Queen's team wrap skirt to the knees, its slanted hem beaded green, over pale trousers (pirateDress QUEEN_SKIRT)
    if (definition.id === "pirate.pirate_queen" && !shouldUseVehicleBody) propMeshes.push(...queenSkirt(this._scene, body, teamColor));
    // [S] 433 the Pirate Queen's team shirt, puffy short sleeves, laced V at the neck (pirateDress QUEEN_SHIRT)
    if (definition.id === "pirate.pirate_queen" && !shouldUseVehicleBody) propMeshes.push(...queenShirt(this._scene, body, teamColor));
    // [R] 435 the Pirate Queen's knee-high red-brown boots with a team band (pirateDress QUEEN_BOOTS)
    if (definition.id === "pirate.pirate_queen" && !shouldUseVehicleBody) propMeshes.push(...queenBoots(this._scene, body, teamColor));
    // [S] 428 the Captain's long team coat open to the knees over a tan shirt and white cravat (pirateDress CAPTAIN_COAT; no tunic skirt under it)
    if (definition.id === "pirate.captain" && !shouldUseVehicleBody) propMeshes.push(...captainCoat(this._scene, body, teamColor));
    // [S] 446 the Gunslinger's team suit jacket: full sleeves, beige cuffs, shirt V and lapels; its skirts are the tunic skirt to mid-thigh (wildWestDress GUNSLINGER_JACKET)
    if (definition.id === "wild_west.gunslinger" && !shouldUseVehicleBody) propMeshes.push(...gunslingerJacket(this._scene, body, teamColor));
    // [S] 448 black bushy sideburns (wildWestDress GUNSLINGER_SIDEBURNS)
    if (definition.id === "wild_west.gunslinger" && !shouldUseVehicleBody) propMeshes.push(...gunslingerSideburns(this._scene, body));
    // [S] 451 a dark gun belt with a holster on each hip (wildWestDress GUN_BELT)
    if (definition.id === "wild_west.gunslinger" && !shouldUseVehicleBody) propMeshes.push(...gunBelt(this._scene, body, [1, -1], []));
    // [S] 453 small black shoes, not the chunky suit-cloth feet (wildWestDress GUNSLINGER_SHOES)
    if (definition.id === "wild_west.gunslinger" && !shouldUseVehicleBody) propMeshes.push(...gunslingerShoes(this._scene, body));
    // [S] 448 the Quick Draw's beige shirt, sleeves rolled past the elbow (wildWestDress QUICK_DRAW_SHIRT)
    if (definition.id === "wild_west.quick_draw" && !shouldUseVehicleBody) propMeshes.push(...quickDrawShirt(this._scene, body));
    // [S] 451 a dark gun belt, a holster on the gun hip and a slanting ammo pouch on the other (wildWestDress GUN_BELT)
    if (definition.id === "wild_west.quick_draw" && !shouldUseVehicleBody) propMeshes.push(...gunBelt(this._scene, body, [1], [-1]));
    // [S] 452 the Quick Draw's buttoned team vest: team cloth for the bandit-tinted body cloth, grey buttons (wildWestDress QUICK_DRAW_VEST)
    if (definition.id === "wild_west.quick_draw" && !shouldUseVehicleBody) propMeshes.push(...quickDrawVest(this._scene, body, teamColor));
    // [S] 451 the Deadeye's off-white puffy shirt: full sleeves to the wrist, collar V (wildWestDress DEADEYE_SHIRT)
    if (definition.id === "wild_west.deadeye" && !shouldUseVehicleBody) propMeshes.push(...deadeyeShirt(this._scene, body));
    // [S] 452 the Deadeye's belt with a brass-studded cartridge pouch on each hip (wildWestDress GUN_BELT)
    if (definition.id === "wild_west.deadeye" && !shouldUseVehicleBody) propMeshes.push(...gunBelt(this._scene, body, [], [1, -1]));
    // [S] 453 a brown braid from under the hat over her off shoulder (wildWestDress WESTERN_BRAID)
    if (definition.id === "wild_west.deadeye" && !shouldUseVehicleBody) propMeshes.push(...westernBraid(this._scene, body, -1));
    // [S] 455 the Dynamite Thrower's team shirt, sleeves to the wrist (wildWestDress DYNAMITE_SHIRT), before her boots take the feet
    if (definition.id === "wild_west.dynamite_thrower" && !shouldUseVehicleBody) propMeshes.push(...dynamiteShirt(this._scene, body, teamColor));
    // [R] 456 the Dynamite Thrower's lighter team bandanna over the collar (wildWestDress DYNAMITE_LOOK)
    if (definition.id === "wild_west.dynamite_thrower" && !shouldUseVehicleBody) propMeshes.push(...dynamiteBandanna(this._scene, body, teamColor));
    // [S] 454 the Dynamite Thrower's brown braid over her off shoulder (wildWestDress WESTERN_BRAID, the Deadeye's)
    if (definition.id === "wild_west.dynamite_thrower" && !shouldUseVehicleBody) propMeshes.push(...westernBraid(this._scene, body, -1));
    // [S] 458 the Poacher's pale side locks and braids under the brim (legacyDress POACHER_HAIR)
    if (definition.id === "legacy.poacher" && !shouldUseVehicleBody) propMeshes.push(...poacherHair(this._scene, body));
    // [S] 459 the Poacher's brown sleeveless coat and white fur collar (legacyDress POACHER_COAT; its skirt hangs below)
    if (definition.id === "legacy.poacher" && !shouldUseVehicleBody) propMeshes.push(...poacherCoat(this._scene, body));
    // [S] 459 the Peasant's team dress body and short sleeves (legacyDress PEASANT_DRESS; its skirt hangs below)
    if (definition.id === "legacy.peasant" && !shouldUseVehicleBody) propMeshes.push(...peasantDress(this._scene, body, teamColor));
    // [S] 460 the Banner Bearer's team coatee, gold epaulettes, white cross-belt (legacyDress BANNER_COATEE)
    if (definition.id === "legacy.banner_bearer" && !shouldUseVehicleBody) propMeshes.push(...bannerCoatee(this._scene, body, teamColor));
    // [S] 460 the Boxer's long dark-team shorts and gold striped waistband (legacyDress BOXER_SHORTS)
    if (definition.id === "legacy.boxer" && !shouldUseVehicleBody) propMeshes.push(...boxerShorts(this._scene, body, teamColor));
    // [S] 460 the Peasant's cream braided rope belt over the dress (legacyDress PEASANT_BELT)
    if (definition.id === "legacy.peasant" && !shouldUseVehicleBody) propMeshes.push(...peasantBelt(this._scene, body));
    // [S] 460 the Poacher's tan belt with a grey buckle at the coat's waist (legacyDress POACHER_BELT)
    if (definition.id === "legacy.poacher" && !shouldUseVehicleBody) propMeshes.push(...poacherBelt(this._scene, body));
    // [S] 461 the Banner Bearer's white cuffs at the wrists (legacyDress BANNER_CUFFS)
    if (definition.id === "legacy.banner_bearer" && !shouldUseVehicleBody) propMeshes.push(...bannerCuffs(this._scene, body));
    // [S] 461 the Boxer's tall team boots with white crossed laces (legacyDress BOXER_BOOTS)
    if (definition.id === "legacy.boxer" && !shouldUseVehicleBody) propMeshes.push(...boxerBoots(this._scene, body, teamColor));
    // [S] 461 the Flag Bearer's team jacket with a gold placket and collar (legacyDress FLAG_JACKET)
    if (definition.id === "legacy.flag_bearer" && !shouldUseVehicleBody) propMeshes.push(...flagJacket(this._scene, body, teamColor));
    // [S] 461 the Peasant's cuffed team pants to mid-shin, tan socks, brown shoes (legacyDress PEASANT_LEGS)
    if (definition.id === "legacy.peasant" && !shouldUseVehicleBody) propMeshes.push(...peasantLegs(this._scene, body, teamColor));
    // [S] 461 the Peasant's dark fringe hanging out of the hood (legacyDress PEASANT_FRINGE)
    if (definition.id === "legacy.peasant" && !shouldUseVehicleBody) propMeshes.push(...peasantFringe(this._scene, body));
    // [S] 461 the Poacher's tan boots with a turned-down top (legacyDress POACHER_BOOTS)
    if (definition.id === "legacy.poacher" && !shouldUseVehicleBody) propMeshes.push(...poacherBoots(this._scene, body));
    // [S] 462 the Blowdarter's dark brown bob over a bare head (legacyDress BLOWDARTER_HAIR)
    if (definition.id === "legacy.blowdarter" && !shouldUseVehicleBody) propMeshes.push(...blowdarterHair(this._scene, body));
    // [P] 463 the Pike's cavalier plume tan, not team (legacyDress PIKE_PLUME)
    if (definition.id === "legacy.pike" && !shouldUseVehicleBody) pikePlume(body);
    // [S] 465 the Pike's cream armour vest with a team half-disc on the chest (legacyDress PIKE_VEST)
    if (definition.id === "legacy.pike" && !shouldUseVehicleBody) propMeshes.push(...pikeVest(this._scene, body, teamColor));
    // [S] 465 the Barrel Roller's team vest over a white open shirt V (legacyDress BARREL_VEST)
    if (definition.id === "legacy.barrel_roller" && !shouldUseVehicleBody) propMeshes.push(...barrelVest(this._scene, body, teamColor));
    // [S] 466 the Peasant's tan undersleeves to the wrist (legacyDress PEASANT_SLEEVES)
    if (definition.id === "legacy.peasant" && !shouldUseVehicleBody) propMeshes.push(...peasantSleeves(this._scene, body));
    // [S] 466 the Boxer's bare team-skin chest (legacyDress boxerBareChest)
    if (definition.id === "legacy.boxer" && !shouldUseVehicleBody) boxerBareChest(body);
    // [S] 471 the Super Boxer is shirtless too: the trunk and yoke in his arm skin, no plated vest (audit 468 super_boxer a.2; legacyDress boxerBareChest)
    if (definition.id === "legacy.super_boxer" && !shouldUseVehicleBody) boxerBareChest(body);
    // [S] 472 the Super Boxer's yellow eyes (audit 468 super_boxer a.6; legacyDress superBoxerEyes)
    if (definition.id === "legacy.super_boxer" && !shouldUseVehicleBody) superBoxerEyes(body);
    // [S] 466 the Flag Bearer's white cuffs banded in gold (legacyDress FLAG_CUFFS)
    if (definition.id === "legacy.flag_bearer" && !shouldUseVehicleBody) propMeshes.push(...flagCuffs(this._scene, body));
    // [S] 467 the Flag Bearer's white boots with gold tops (legacyDress FLAG_BOOTS)
    if (definition.id === "legacy.flag_bearer" && !shouldUseVehicleBody) propMeshes.push(...flagBoots(this._scene, body));
    // [S] 467 the Pike's dark belt over baggy team trousers (legacyDress PIKE_BELT)
    if (definition.id === "legacy.pike" && !shouldUseVehicleBody) propMeshes.push(...pikeBelt(this._scene, body, teamColor));
    // [S] 467 the Pike's brown hair under the brim (legacyDress PIKE_HAIR)
    if (definition.id === "legacy.pike" && !shouldUseVehicleBody) propMeshes.push(...pikeHair(this._scene, body));
    // [S] 467 the Poacher's tan knee caps (legacyDress POACHER_KNEES)
    if (definition.id === "legacy.poacher" && !shouldUseVehicleBody) propMeshes.push(...poacherKnees(this._scene, body));
    // [S] 467 the Barrel Roller's brown forearm wraps (legacyDress BARREL_WRAPS)
    if (definition.id === "legacy.barrel_roller" && !shouldUseVehicleBody) propMeshes.push(...barrelWraps(this._scene, body));
    // [S] 468 the Blowdarter's tan feathered V scarf (legacyDress BLOWDARTER_SCARF)
    if (definition.id === "legacy.blowdarter" && !shouldUseVehicleBody) propMeshes.push(...blowdarterScarf(this._scene, body));
    // [S] 469 the Blowdarter's team knee shorts with a tan fringed hem (legacyDress BLOWDARTER_SHORTS)
    if (definition.id === "legacy.blowdarter" && !shouldUseVehicleBody) propMeshes.push(...blowdarterShorts(this._scene, body, teamColor));
    // [S] 468 the Barrel Roller's white hair under the tricorn (legacyDress BARREL_HAIR)
    if (definition.id === "legacy.barrel_roller" && !shouldUseVehicleBody) propMeshes.push(...barrelHair(this._scene, body));
    // [S] 468 the Barrel Roller's baggy pants, cream socks and tan shoes (legacyDress BARREL_LEGS)
    if (definition.id === "legacy.barrel_roller" && !shouldUseVehicleBody) propMeshes.push(...barrelLegs(this._scene, body, teamColor));
    // [S] 459 the Flag and Banner Bearers' team aura ring on the ground (legacyDress BEARER_RING)
    if ((definition.id === "legacy.flag_bearer" || definition.id === "legacy.banner_bearer") && !shouldUseVehicleBody) propMeshes.push(...bearerRing(this._scene, body, teamColor, definition.id));
    // [S] 448 the Miner's overalls: lighter team shirt, dark braces, team trousers' waist (wildWestDress MINER_OVERALLS)
    if (definition.id === "wild_west.miner" && !shouldUseVehicleBody) propMeshes.push(...minerOveralls(this._scene, body, teamColor));
    // [S] 449 the Miner's black handlebar moustache (wildWestDress MINER_MOUSTACHE)
    if (definition.id === "wild_west.miner" && !shouldUseVehicleBody) propMeshes.push(...minerMoustache(this._scene, body));
    // [S] 455 the Miner's dark team overall legs into the boots (wildWestDress MINER_LEGS)
    if (definition.id === "wild_west.miner" && !shouldUseVehicleBody) propMeshes.push(...minerLegs(this._scene, body, teamColor));
    // [S] 455 the Miner's dark team sleeves, tan glove cuffs and gloves (wildWestDress MINER_SLEEVES)
    if (definition.id === "wild_west.miner" && !shouldUseVehicleBody) propMeshes.push(...minerSleeves(this._scene, body, teamColor));
    // [S] 452 the Miner's dark brown knee boots (wildWestDress MINER_BOOTS)
    if (definition.id === "wild_west.miner" && !shouldUseVehicleBody) propMeshes.push(...minerBoots(this._scene, body));
    // [S] 453 the Dynamite Thrower's black boots with a folded cuff (wildWestDress DYNAMITE_BOOTS)
    if (definition.id === "wild_west.dynamite_thrower" && !shouldUseVehicleBody) propMeshes.push(...dynamiteBoots(this._scene, body));
    // [S] 456 the Lasso rider's team shirt and trousers, short dark team sleeves (wildWestDress LASSO_SHIRT)
    if (definition.id === "wild_west.lasso" && !shouldUseVehicleBody) propMeshes.push(...lassoShirt(this._scene, body, teamColor));
    // [S] 455 the Lasso rider's dark curled moustache (wildWestDress LASSO_MOUSTACHE)
    if (definition.id === "wild_west.lasso" && !shouldUseVehicleBody) propMeshes.push(...lassoMoustache(this._scene, body));
    // [S] 432 the Captain's tan pants tucked into black knee boots with brass buckles (pirateDress CAPTAIN_LEGS)
    if (definition.id === "pirate.captain" && !shouldUseVehicleBody) propMeshes.push(...captainLegs(this._scene, body));
    // [S] 431 the Captain's long brown beard with a moustache under the eyes, run down onto his chest (pirateDress CAPTAIN_BEARD)
    if (definition.id === "pirate.captain" && !shouldUseVehicleBody) propMeshes.push(...captainBeard(this._scene, body));
    // [S] 430 the Captain's two parrots, blue and red, on his tricorn's front corners (pirateDress CAPTAIN_PARROTS)
    if (definition.id === "pirate.captain" && !shouldUseVehicleBody) propMeshes.push(...captainParrots(this._scene, body));
    // [S] 416 the Dragon's giant paper head on a pole and its long body ribbon (dynastyDress DRAGON_FORM)
    if (definition.id === "dynasty.dragon" && !shouldUseVehicleBody) propMeshes.push(...dragonForm(this._scene, body, teamColor), ...dragonTrim(this._scene, body)); // [S] 429 orange collar, hem, cuffs on every carrier (DRAGON_TRIM)
    // [S] 413 the Samurai's team kabuto with a flared gold-trimmed neck guard and a crest (dynastyDress KABUTO)
    if (definition.id === "dynasty.samurai" && !shouldUseVehicleBody) {
      propMeshes.push(...samuraiKabuto(this._scene, body, teamColor));
      propMeshes.push(...samuraiCuirass(this._scene, body, teamColor)); // [S] 419 lamellar cuirass, gold rows, sode plates (dynastyDress SAMURAI_CUIRASS)
      propMeshes.push(...samuraiHakama(this._scene, body, teamColor)); // [S] 420 wide flared hakama over gold-rimmed greaves (dynastyDress SAMURAI_HAKAMA)
    }
    // [S] 412 the Firework Archer's dark long hair with side locks and a knot, no hat (dynastyDress ARCHER_HAIR)
    if (definition.id === "dynasty.firework_archer" && !shouldUseVehicleBody) {
      propMeshes.push(...archerHair(this._scene, body));
      propMeshes.push(...archerRobe(this._scene, body, teamColor)); // [S] 417 her crossed-lapel robe to the knee, orange-brown sash (dynastyDress ARCHER_ROBE)
      propMeshes.push(...archerLegs(this._scene, body, teamColor)); // [S] 421 banded shin wraps over bare feet in strap sandals (dynastyDress ARCHER_LEGS)
    }
    // [S] 411 the Monk's bo staff held level across his chest in both fists (dynastyDress MONK_STAFF; proceduralAnimation _restMonkBo)
    if (definition.id === "dynasty.monk" && !shouldUseVehicleBody) {
      propMeshes.push(...monkStaff(this._scene, body));
      propMeshes.push(...tenguMask(this._scene, body, teamColor)); // [S] 412 his tengu mask (dynastyDress TENGU_MASK)
      propMeshes.push(...monkTrousers(this._scene, body, teamColor)); // [S] 414 wide trousers over gold-banded greaves (dynastyDress MONK_TROUSERS)
      propMeshes.push(...monkArmPlates(this._scene, body, teamColor)); // [S] 415 team lamellar rows down both arms (dynastyDress MONK_ARM_PLATES)
    }
    // [S] 411 the Ninja's boxy team hood and face mask with an open eye band, in place of the shared ninja_mask ball (dynastyDress NINJA_HOOD)
    if (definition.id === "dynasty.ninja" && !shouldUseVehicleBody) {
      propMeshes.push(...ninjaHood(this._scene, body, teamColor));
      propMeshes.push(...ninjaGi(this._scene, body, teamColor)); // [S] 412 his loose gi (dynastyDress NINJA_GI)
      propMeshes.push(...ninjaTrousers(this._scene, body, teamColor)); // [S] 413 wide trousers over wrapped shins (dynastyDress NINJA_TROUSERS)
    }
    // [S] the Headbutter's own spiked team cap in place of the shared horned viking helmet (392; vikingDress HEADBUTTER_CAP)
    if (definition.id === "viking.headbutter" && !shouldUseVehicleBody) {
      propMeshes.push(...headbutterCap(this._scene, body, teamColor));
      // [S] ...and two tan braids from under the ear flaps down onto the chest, a dark tie at each end (393; vikingDress HEADBUTTER_BRAID)
      propMeshes.push(...headbutterBraids(this._scene, body));
      // [S] ...and his belt, fur-cuffed bracers and cream fur boot cuffs over brown boots (395; vikingDress HEADBUTTER_KIT)
      propMeshes.push(...headbutterKit(this._scene, body));
      // [S] 405 ...and the Brawler's leg kit in place of the kit's knee cuffs: puffy team trousers to fur cuffs at mid-shin over brown boots
      // (critic 403 a.2; viking.headbutter.blue.png). 407: his own cut of it, the trousers on down to cuffs at mid-shin (vikingDress HEADBUTTER_LEGS).
      propMeshes.push(...headbutterLegs(this._scene, body, teamColor));
      // [S] 408 ...and his short-sleeved team tunic over the fur-tinted trunk (vikingDress HEADBUTTER_TUNIC; its skirt below takes the same cloth)
      propMeshes.push(...headbutterTunic(this._scene, body, teamColor));
    }
    // [S] the Valkyrie's own winged helm: dark team dome, bronze brow band and wing mounts, tall team-dark crest, in place of the shared plume_helmet
    // (400; vikingDress VALKYRIE_HELM)
    if (definition.id === "viking.valkyrie" && !shouldUseVehicleBody) {
      propMeshes.push(...valkyrieHelm(this._scene, body, teamColor));
      // [S] ...and her pale fur collar and two cream plaits over the chest (402; vikingDress VALKYRIE_COLLAR)
      propMeshes.push(...valkyrieCollar(this._scene, body));
      // [S] ...and her brown belt and gold ring, gold arm bands, dark bracers and brown boots (403; vikingDress VALKYRIE_ARMOUR)
      propMeshes.push(...valkyrieArmour(this._scene, body, teamColor));
    }
    // [S] the Jarl's bear-head hood and the pelt draping to his hips, in place of the horned helm (393; vikingDress JARL_PELT)
    if (definition.id === "viking.jarl" && !shouldUseVehicleBody) {
      propMeshes.push(...jarlPelt(this._scene, body));
      // [S] ...and his brown beard ending in a long tied plait, between the hood's curtains (402; vikingDress JARL_BEARD)
      propMeshes.push(...jarlBeard(this._scene, body));
      // [S] 404 ...and maroon forearm wraps with a tan fur roll at each elbow (vikingDress JARL_WRAPS)
      propMeshes.push(...jarlArmWraps(this._scene, body));
      // [S] 405 ...and the Brawler's leg kit: puffy team trousers, big cream fur calf cuffs over brown boots (re-audit 403 a.4: "slim blue legs
      // straight to plain blue boots"; viking.jarl.red.png: the faction's cut). The shared BRAWLER_LEGS cut, as the ice archer took it in 404.
      // 410: his cut has tan cloth shin wraps in place of the fur cuffs (vikingDress LEG_WRAPS)
      propMeshes.push(...brawlerLegs(this._scene, body, teamColor, { wrap: 1 }));
      // [S] 406 ...and a dark leather belt with a round buckle at the waist over his bare chest, no tunic hem under it (vikingDress JARL_BELT)
      propMeshes.push(...jarlBelt(this._scene, body));
    }
    // [S] the Brawler's full-face Norse helm, no horns (394; vikingDress BRAWLER_HELM), and the dark beard spilling out under its mask (396; VIKING_BEARD)
    if (definition.id === "viking.brawler" && !shouldUseVehicleBody) {
      propMeshes.push(...brawlerHelm(this._scene, body, teamColor));
      propMeshes.push(...brawlerBeard(this._scene, body));
      // [S] puffy team trousers, cream fur calf cuffs and brown boots (397; vikingDress BRAWLER_LEGS)
      propMeshes.push(...brawlerLegs(this._scene, body, teamColor));
    }
    // [S] the Berserker's own big dark beard with a braid tied at the end (395; vikingDress VIKING_BEARD)
    if (definition.id === "viking.berserker" && !shouldUseVehicleBody) {
      propMeshes.push(...berserkerBeard(this._scene, body));
      // [S] ...and his thick cream fur belt with the big navy Landfall buckle (396; vikingDress BERSERKER_BELT)
      propMeshes.push(...berserkerBelt(this._scene, body));
      // [S] ...and the dark tuft in each armpit (397; vikingDress BERSERKER_ARMPITS)
      propMeshes.push(...berserkerArmpits(this._scene, body));
      // [S] 399 ...and the Brawler's leg kit: puffy team trousers, cream fur calf cuffs over brown boots (viking.berserker.red.png, card Appearance
      // "Like other members of the Viking faction"; critic 398: slim blue legs and plain blue boots). The same BRAWLER_LEGS cut, shared.
      propMeshes.push(...brawlerLegs(this._scene, body, teamColor));
    }
    if (definition.id === "renaissance.halberd" && !shouldUseVehicleBody) {
      propMeshes.push(...dressHalberd(this._scene, body));
      // ...and his dark stockings and low leather shoes with a turned cuff (374, renaissanceDress halberdHose)
      propMeshes.push(...halberdHose(this._scene, body, teamColor));
      // ...and puffed, slashed team breeches from the hip to the knee (375, renaissanceDress halberdBreeches)
      propMeshes.push(...halberdBreeches(this._scene, body, teamColor));
    }
    if (definition.id === "renaissance.fencer" && !shouldUseVehicleBody) {
      propMeshes.push(...dressFencer(this._scene, body, teamColor));
      // ...and his dark hair from under the hat and a curled moustache (tribalDress)
      propMeshes.push(...(dressTribalHair(this._scene, body, definition.id) ?? []));
    }
    if (definition.id === "renaissance.musketeer" && !shouldUseVehicleBody) {
      propMeshes.push(...dressMusketeer(this._scene, body, teamColor));
      // ...and his curled moustache and goatee (tribalDress)
      propMeshes.push(...(dressTribalHair(this._scene, body, definition.id) ?? []));
    }
    if (definition.id === "renaissance.balloon_archer" && !shouldUseVehicleBody) {
      propMeshes.push(...dressBalloonArcher(this._scene, body, teamColor));
      // ...and the balloon arrow in his draw fist (renaissanceDress HELD_BALLOON_ARROW)
      propMeshes.push(...heldBalloonArrow(this._scene, body, teamColor));
    }
    if (definition.id === "renaissance.jouster" && !shouldUseVehicleBody) {
      propMeshes.push(...dressJouster(this._scene, body, teamColor));
    }
    if (definition.id === "farmer.farmer" && !shouldUseVehicleBody) {
      // [S] white socks and brown slip-on shoes (341; FARMER_SOCK)
      propMeshes.push(...dressFarmerLegs(this._scene, body));
      // [S] ...the leaf-cut hem of his shirt and the strap belt at his waist (348; FARMER_SHIRT)
      propMeshes.push(...dressFarmerShirt(this._scene, body, teamColor));
    }
    if (definition.id === "farmer.potion_seller" && !shouldUseVehicleBody) {
      // [S] a round head under a close umber hair cap following its curve, no hood (343; 377 farmerDress POTION_HEAD)
      propMeshes.push(...potionHead(this._scene, body));
      // [S] a slim fitted dark team jerkin in place of the trunk, laced V, copper buttons, light skirt band (376; farmerDress POTION_FIT)
      propMeshes.push(...potionJerkin(this._scene, body, teamColor));
      // [S] dark team hosen and brown cuffed boots (345; POTION_BOOT)
      propMeshes.push(...dressPotionSellerLegs(this._scene, body, teamColor));
    }
    if (definition.id === "farmer.harvester" && !shouldUseVehicleBody) {
      // [S] two peg handles on the snath, the upper one where his off fist takes it (342; SNATH_PEG, proceduralAnimation SCYTHE_LOW)
      propMeshes.push(...addSnathPegs(this._scene, body));
      propMeshes = propMeshes.filter((m) => !m.isDisposed()); // its grip wraps are taken off (344)
      // [S] beige shoulder collar, rope belt and two stitched team patches on his tunic (348; HARVESTER_TRIM)
      propMeshes.push(...dressHarvester(this._scene, body, teamColor));
      // [S] ...and two braids from beside the cheeks down onto the chest, hung from the torso (376; farmerDress CHEST_BRAID)
      propMeshes.push(...harvesterBraids(this._scene, body, teamColor));
    }
    if (definition.id === "farmer.scarecrow" && !shouldUseVehicleBody) {
      // [S] a crow perched on each elbow (344; propBuilder buildPerchedCrow), kept upright by the animator's T-pose (proceduralAnimation TPOSE)
      for (const [shoulder, elbow] of [[body.leftShoulder, body.leftElbow], [body.rightShoulder, body.rightElbow]] as const) {
        const perch = buildPerchedCrow(this._scene, visual.proportions.scale ?? 1.0);
        perch.parent = shoulder;
        perch.position.copyFrom(elbow.position);
        propMeshes.push(...perch.getChildMeshes(false).filter((m): m is Mesh => m instanceof Mesh));
      }
      // [S] team shirt, patched brown trousers on team-buttoned suspenders, hay at the cuffs and ankles, brown shoes (346; SCARECROW_DRESS)
      propMeshes.push(...dressScarecrow(this._scene, body, teamColor));
    }
    if (definition.id === "farmer.hay_baler" && !shouldUseVehicleBody) {
      propMeshes.push(...dressHayBale(this._scene, body));
      // [S] ...and his brown bowl cut, no hat (341; tribalDress BOWL)
      propMeshes.push(...(dressTribalHair(this._scene, body, definition.id) ?? []));
    }
    if (definition.id === "wild_west.cactus" && !shouldUseVehicleBody) {
      propMeshes.push(...dressCactus(this._scene, body, teamColor));
    }
    if (definition.id === "good.righteous_paladin" && !shouldUseVehicleBody) {
      propMeshes.push(...dressPaladin(this._scene, body, propMeshes));
      propMeshes.push(...paladinHair(this._scene, body, teamColor));
      // [S] 486 split grey cuirass, brown shoulder straps, gold device, team sleeves (goodDress)
      propMeshes.push(...paladinCuirass(this._scene, body, teamColor));
      // [S] 486 front thigh, knee and shin plates over puffed team trousers (goodDress)
      propMeshes.push(...paladinLegArmour(this._scene, body, teamColor));
    }
    if (definition.id === "medieval.healer" && !shouldUseVehicleBody) {
      const robe = hangSkirt(this._scene, body, "healerRobe", HEALER_ROBE.long, HEALER_ROBE.hem, getMaterialFactory().get("cloth", teamColor));
      if (robe) propMeshes.push(robe, ...healerRobeTrim(this._scene, body, robe));
    }
    if (definition.id === "evil.void_cultist" && !shouldUseVehicleBody) {
      propMeshes.push(...dressVoidCultist(this._scene, body, teamColor, propMeshes));
    }
    if (definition.id === "secret.fan_bearer" && !shouldUseVehicleBody) {
      // [R] 517 (a): one dress pass: saturated team sash and three-piece skirt, bare team legs to small dark shoes (secretDress fanBearerDress)
      propMeshes.push(...fanBearerDress(this._scene, body, teamColor));
      // [S] 514 (a.4): brown leather wrist guards with dark end straps (secretDress fanBearerWristGuards)
      propMeshes.push(...fanBearerWristGuards(this._scene, body));
    }
    if (definition.id === "secret.raptor" && !shouldUseVehicleBody) {
      propMeshes.push(...dressRaptorBody(this._scene, body, teamColor));
      propMeshes.push(...dressRaptorTeeth(this._scene, body));
      propMeshes.push(...dressRaptorSpots(this._scene, body, teamColor));
    }
    if (definition.id === "secret.bomb_on_a_stick" && !shouldUseVehicleBody) {
      propMeshes.push(...bomberHair(this._scene, body));
      propMeshes.push(...bomberShirt(this._scene, body));
      propMeshes.push(...bomberVest(this._scene, body, teamColor));
      // [S] 513 (a.2): a team headband over the hair above the eyes, knotted at the back (secretDress bomberHeadband)
      propMeshes.push(...bomberHeadband(this._scene, body, teamColor));
      // [S] 513 (a.5): baggy team knee breeches, cuffs and a stitched patch, bare shins (secretDress bomberBreeches)
      propMeshes.push(...bomberBreeches(this._scene, body, teamColor));
    }
    if (definition.id === "secret.executioner" && !shouldUseVehicleBody) {
      propMeshes.push(...executionerHood(this._scene, body));
      propMeshes.push(...executionerVest(this._scene, body, teamColor));
      propMeshes.push(...executionerBoots(this._scene, body, teamColor));
    }
    if (definition.id === "secret.shouter" && !shouldUseVehicleBody) {
      // [S] 500 (a.1): a dark iron Nordic helmet, nose guard and cheek plates, curled brown horns (secretDress shouterHelm)
      propMeshes.push(...shouterHelm(this._scene, body));
      propMeshes.push(...shouterVest(this._scene, body, teamColor));
      propMeshes.push(...shouterFurTrim(this._scene, body));
      propMeshes.push(...shouterKneeWraps(this._scene, body));
      propMeshes.push(...shouterBreeches(this._scene, body, teamColor));
      propMeshes.push(...shouterBracers(this._scene, body, teamColor));
    }
    if (definition.id === "secret.ballooner" && !shouldUseVehicleBody) {
      // [S] 501 (a.1): a leather satchel on the back with a cluster of small balloons on strings over it, in place of the pink sphere (secretDress balloonerPack)
      propMeshes.push(...balloonerPack(this._scene, body, teamColor));
      // [S] 503 (b.1): empty glue-covered hands, the Ballooner Grab, no shuriken (secretDress balloonerGlueMitts)
      propMeshes.push(...balloonerGlueMitts(this._scene, body));
      propMeshes.push(...balloonerDoublet(this._scene, body, teamColor));
      // [S] 514 (a.4): a wide grey pleated ruff round the neck under the chin (secretDress balloonerRuff)
      propMeshes.push(...balloonerRuff(this._scene, body));
      // [S] 514 (a.5): brown shoulder-length hair and round goggle rims round the eyes (secretDress balloonerHead)
      propMeshes.push(...balloonerHead(this._scene, body));
      // [S] 515 (a.6): team knee pantaloons, tan stockings, orange shoes (secretDress balloonerBreeches)
      propMeshes.push(...balloonerBreeches(this._scene, body, teamColor));
    }
    if (definition.id === "secret.chu_ko_nu" && !shouldUseVehicleBody) {
      // [S] 503 (a.1): black hair with a tall bun on the crown and a black headband with a team stripe, no hat (secretDress chuKoNuTopknot)
      propMeshes.push(...chuKoNuTopknot(this._scene, body, teamColor));
      propMeshes.push(...chuKoNuRobe(this._scene, body, teamColor));
      propMeshes.push(...chuKoNuHarness(this._scene, body));
      propMeshes.push(...chuKoNuBelt(this._scene, body));
      // [S] 514 (a.1): loose team shirt sleeves from the shoulder to the wrist (secretDress chuKoNuSleeves)
      propMeshes.push(...chuKoNuSleeves(this._scene, body, teamColor));
      // [S] 514 (a.2): cream cloth mitts over both hands (secretDress chuKoNuMitts)
      propMeshes.push(...chuKoNuMitts(this._scene, body));
      // [S] 515 (a.4): dark team leggings with three orange wrap bands from the knee to the ankle (secretDress chuKoNuLeggings)
      propMeshes.push(...chuKoNuLeggings(this._scene, body, teamColor));
    }
    if (definition.id === "secret.taekwondo" && !shouldUseVehicleBody) {
      // [S] 516 (a.1): team gi jacket with crossed cream lapels, wide sleeves to the wrist and a knotted black belt (secretDress taekwondoGi)
      propMeshes.push(...taekwondoGi(this._scene, body, teamColor));
      // [S] 518 (a.4): wide straight gi trousers with deep cream ankle cuffs, bare feet (secretDress taekwondoTrousers)
      propMeshes.push(...taekwondoTrousers(this._scene, body, teamColor));
      // [S] 518 (a.6): dark hair cap with a topknot bun tied by a team hairband, the bandana off (secretDress taekwondoHair)
      propMeshes.push(...taekwondoHair(this._scene, body, teamColor));
    }
    if (definition.id === "secret.cupid" && !shouldUseVehicleBody) {
      // [S] 516 (a.3): a golden curly mop over the crown (secretDress cupidHair)
      propMeshes.push(...cupidHair(this._scene, body));
      // [S] 517 (a.4): a cream diaper at the hips on a bare team body, no vest or tunic (secretDress cupidDiaper)
      propMeshes.push(...cupidDiaper(this._scene, body));
      // [S] 518 (a.5): bare team feet, the grey boot gone (secretDress cupidFeet)
      cupidFeet(this._scene, body);
    }
    if (definition.id === "secret.raptor_rider" && visual.special !== "raptor_mount" && !shouldUseVehicleBody) { bareRaptorRiderChest(body); propMeshes.push(...raptorRiderHair(this._scene, body), ...raptorRiderFeathers(this._scene, body), ...raptorRiderLoincloth(this._scene, body)); }
    if (definition.id === "secret.cheerleader" && !shouldUseVehicleBody) {
      // [S] 516 (a.2): a purple pleated skirt to mid-thigh (secretDress cheerleaderSkirt), no tunic skirt
      propMeshes.push(...cheerleaderSkirt(this._scene, body), ...cheerleaderTop(this._scene, body));
      // [S] 517 (a.3): cream knee socks with vertical team stripes (secretDress cheerleaderSocks)
      propMeshes.push(...cheerleaderSocks(this._scene, body, teamColor));
      // [S] 518 (a.5): a short team-colour hair cap with a fringe, the bandana off (secretDress cheerleaderHair)
      propMeshes.push(...cheerleaderHair(this._scene, body, teamColor), ...cheerleaderSash(this._scene, body, teamColor));
    }
    if (definition.id === "secret.clams" && !shouldUseVehicleBody) {
      // [S] 515 (b.1): a grey clam with bead eyes in place of each hand (secretDress clamsHands)
      propMeshes.push(...clamsHands(this._scene, body));
      // [S] 516 (a.2): a grey scalloped clam shell fanned up behind the head (secretDress clamsHat)
      propMeshes.push(...clamsHat(this._scene, body));
      if (visual.special !== "clam_shell") propMeshes.push(...clamsShirt(this._scene, body));
      // [S] 524 (a.3): a clam's lower half-shell round the neck, team inside, dark underside (secretDress clamsCollar)
      if (visual.special !== "clam_shell") propMeshes.push(...clamsCollar(this._scene, body, teamColor));
      // [S] 525 (a.5): tan trousers with a rope belt and knot (secretDress clamsTrousers)
      if (visual.special !== "clam_shell") propMeshes.push(...clamsTrousers(this._scene, body), ...clamsBoots(this._scene, body));
    }
    // [S] 524 (a.3): charcoal shirt sleeves with turned cuffs on both robbers, not the safe actor (secretDress bankRobberSleeves)
    if (definition.id === "secret.bank_robbers" && !shouldUseVehicleBody && visual.special !== "safe_bundle") propMeshes.push(...bankRobberSleeves(this._scene, body));
    // [S] 527 (a.4): broad near-black boot shafts with turned cuffs (secretDress bankRobberBoots)
    if (definition.id === "secret.bank_robbers" && !shouldUseVehicleBody && visual.special !== "safe_bundle") propMeshes.push(...bankRobberBoots(this._scene, body));
    // [S] 527 (a.2): a fitted team vest with a charcoal V and a button row over a charcoal shirt (secretDress bankRobberVest)
    if (definition.id === "secret.bank_robbers" && !shouldUseVehicleBody && visual.special !== "safe_bundle") propMeshes.push(...bankRobberVest(this._scene, body));
    // [S] 528 (a.1): a magenta bandana over the lower face with a point over the chest (secretDress bankRobberBandana)
    if (definition.id === "secret.bank_robbers" && !shouldUseVehicleBody && visual.special !== "safe_bundle") propMeshes.push(...bankRobberBandana(this._scene, body));
    // [S] 529 (a.2): a dark brown gun belt with a holstered handgun on each hip (secretDress bankRobberBelt)
    if (definition.id === "secret.bank_robbers" && !shouldUseVehicleBody && visual.special !== "safe_bundle") propMeshes.push(...bankRobberBelt(this._scene, body));
    // [S] 528 (b.1): the Banshee's empty hands, a pale-blue spirit ring round each wrist (secretDress bansheeSpiritRings); no wings (unitVisuals)
    if (definition.id === "secret.banshee" && !shouldUseVehicleBody) propMeshes.push(...bansheeSpiritRings(this._scene, body));
    // [S] 529 (a.2): a ragged off-white gown below the knee with a team zigzag hem and torn holes (secretDress bansheeGown)
    if (definition.id === "secret.banshee" && !shouldUseVehicleBody) propMeshes.push(...bansheeGown(this._scene, body, teamColor));
    // [S] 534 (a.1): no legs, three dark chains hang from under the hem in their place (secretDress bansheeChainLegs)
    if (definition.id === "secret.banshee" && !shouldUseVehicleBody) propMeshes.push(...bansheeChainLegs(this._scene, body));
    // [S] 538 (a.5): a dark chain round her waist, iron manacles on the forearms with short chains hanging (secretDress BANSHEE_WAIST)
    if (definition.id === "secret.banshee" && !shouldUseVehicleBody) propMeshes.push(...bansheeBodyChains(this._scene, body));
    // [S] 538 (a.6): two gold armbands round each upper arm (secretDress BANSHEE_ARMBAND)
    if (definition.id === "secret.banshee" && !shouldUseVehicleBody) propMeshes.push(...bansheeArmbands(this._scene, body));
    // [S] 537 (a.2): a team fan crown behind her head, gold ribs and spikes (secretDress BANSHEE_CROWN)
    if (definition.id === "secret.banshee" && !shouldUseVehicleBody) propMeshes.push(...bansheeCrown(this._scene, body, teamColor));
    // [S] 537 (a.3): a long pointed team face with two glowing white eyes (secretDress BANSHEE_FACE)
    if (definition.id === "secret.banshee" && !shouldUseVehicleBody) propMeshes.push(...bansheeFace(this._scene, body));
    // [S] 537 (a.4): long dark wild hair framing her face, spiky tufts over the top (secretDress BANSHEE_HAIR)
    if (definition.id === "secret.banshee" && !shouldUseVehicleBody) propMeshes.push(...bansheeHair(this._scene, body));
    // [S] 530 (a.2): the Witch's brimless team hood-hat with a crooked spire (secretDress witchHoodHat)
    if (definition.id === "secret.witch" && !shouldUseVehicleBody) propMeshes.push(...witchHoodHat(this._scene, body, teamColor));
    // [S] 536 (a.5): she rides a long floating broom, legs hanging either side (secretDress witchBroom)
    if (definition.id === "secret.witch" && !shouldUseVehicleBody) propMeshes.push(...witchBroom(this._scene, body));
    // [S] 529 (b.2): the Necromancer's team kerosene lantern in the off hand, a ghost flame inside and a glowing ring round it (secretDress necromancerLantern)
    if (definition.id === "secret.necromancer" && !shouldUseVehicleBody) propMeshes.push(...necromancerLantern(this._scene, body, teamColor));
    // [S] 536 (a.2): a dark team leather cap with two long curved horns and lank dark hair (secretDress NECRO_CAP)
    if (definition.id === "secret.necromancer" && !shouldUseVehicleBody) propMeshes.push(...necromancerHornCap(this._scene, body, teamColor));
    // [S] 537 (a.3): a tattered dark team vest over the ribs, a front seam crossed by pale laces (secretDress NECRO_VEST)
    if (definition.id === "secret.necromancer" && !shouldUseVehicleBody) propMeshes.push(...necromancerVest(this._scene, body, teamColor));
    // [S] 538 (a.4): ragged dark shorts to mid-thigh with a pink rope belt, in place of the rag skirt (secretDress NECRO_SHORTS)
    if (definition.id === "secret.necromancer" && !shouldUseVehicleBody) propMeshes.push(...stiffyShorts(this._scene, body, necromancerDark(teamColor), NECRO_SHORTS));
    // [S] 538 (a.5): tall worn brown boots to the knee, pale laces crossed up the front (secretDress NECRO_BOOT)
    if (definition.id === "secret.necromancer" && !shouldUseVehicleBody) propMeshes.push(...necromancerBoots(this._scene, body));
    // [S] 539 (a.6): two broad grey metal armbands round each upper arm bone, a dark ring between (secretDress NECRO_ARMBAND)
    if (definition.id === "secret.necromancer" && !shouldUseVehicleBody) propMeshes.push(...necromancerArmbands(this._scene, body));
    // [S] 528 (a.2): the Solar Architect's gold sun halo of rings and spikes behind the head (secretDress solarArchitectHalo)
    if (definition.id === "secret.solar_architect" && !shouldUseVehicleBody) propMeshes.push(...solarArchitectHalo(this._scene, body));
    // [S] 536 (a.3): a long open white coat edged gold, high collar, wide gold-cuffed sleeves, over a team front (secretDress SOLAR_COAT)
    if (definition.id === "secret.solar_architect" && !shouldUseVehicleBody) propMeshes.push(...solarArchitectCoat(this._scene, body));
    // [S] 536 (a.4): team ankle pants with gold cuffs and white shoes (secretDress SOLAR_LEGS)
    if (definition.id === "secret.solar_architect" && !shouldUseVehicleBody) propMeshes.push(...solarArchitectLegs(this._scene, body));
    // [S] 528 (a.1): Vlad's dark iron crown with a gold star badge and a fan of iron spikes (secretDress vladCrown)
    if (definition.id === "secret.vlad" && !shouldUseVehicleBody) propMeshes.push(...vladCrown(this._scene, body));
    // [S] 533 (a.4): his long team coat with a fur mantle, stole ends and gold star buttons (secretDress vladCoat)
    if (definition.id === "secret.vlad" && !shouldUseVehicleBody) propMeshes.push(...vladCoat(this._scene, body, teamColor));
    // [S] 537 (a.3): long dark hair down the sides of his face and over his shoulders onto the chest (secretDress VLAD_HAIR)
    if (definition.id === "secret.vlad" && !shouldUseVehicleBody) propMeshes.push(...vladHair(this._scene, body));
    // [S] 537 (a.2): a big dark brown handlebar mustache under his eyes (secretDress VLAD_STACHE)
    if (definition.id === "secret.vlad" && !shouldUseVehicleBody) propMeshes.push(...vladMustache(this._scene, body));
    // [S] 538 (a.5): worn tan boots under the coat hem in place of team feet (secretDress VLAD_BOOT)
    if (definition.id === "secret.vlad" && !shouldUseVehicleBody) propMeshes.push(...vladBoots(this._scene, body));
    // [S] 538 (a.2): Blackbeard's huge black beard from under the eyes to the belly, two red-tied braids (secretDress BEARD_BB)
    if (definition.id === "secret.blackbeard" && !shouldUseVehicleBody) propMeshes.push(...blackbeardBeard(this._scene, body));
    // [S] 542 (a.2): oversized tan leather gloves with flared cuffs over both fists (secretDress BB_GLOVE)
    if (definition.id === "secret.blackbeard" && !shouldUseVehicleBody) propMeshes.push(...blackbeardGloves(this._scene, body));
    // [S] 539 (a.1): the plain tricorn in black felt, burning fuse cords hanging from under its brim (secretDress BB_HAT)
    if (definition.id === "secret.blackbeard" && !shouldUseVehicleBody) propMeshes.push(...blackbeardHat(this._scene, body));
    // [S] 540 (a.4): the left shin and foot off, a dark wooden peg from the knee to the ground (secretDress BB_PEG)
    if (definition.id === "secret.blackbeard" && !shouldUseVehicleBody) propMeshes.push(...blackbeardPegLeg(this._scene, body));
    // [S] 541 (a.3): a team long coat to the knees, cloth wound twice round the waist, a sash end on the left hip (secretDress BB_COAT)
    if (definition.id === "secret.blackbeard" && !shouldUseVehicleBody) propMeshes.push(...blackbeardCoat(this._scene, body, teamColor));
    // [S] 539 (a.1): Artemis wears no halo: a gold band over her hair, the laurel wreath hidden (secretDress ARTEMIS_BAND)
    if (definition.id === "secret.artemis" && !shouldUseVehicleBody) propMeshes.push(...artemisBand(this._scene, body));
    // [S] 542 (b.1): the Ice Giant's arms end in huge club fists (secretDress ICE_FIST)
    if (definition.id === "secret.ice_giant" && !shouldUseVehicleBody) propMeshes.push(...iceGiantFists(this._scene, body));
    // [S] 543 (a.3): a white faceted snow mantle over the chest and shoulders, a V down the front, on team skin (secretDress ICE_SNOW)
    if (definition.id === "secret.ice_giant" && !shouldUseVehicleBody) propMeshes.push(...iceGiantSnowMantle(this._scene, body), ...iceGiantSnowCap(this._scene, body), ...iceGiantBelt(this._scene, body, teamColor));
    // [S] 542 (a.1): Lady Red Jade's black hair, bun and red bead ring in place of the crown (secretDress JADE_HAIR)
    if (definition.id === "secret.lady_red_jade" && !shouldUseVehicleBody) propMeshes.push(...ladyRedJadeHair(this._scene, body), ...ladyRedJadeBodice(this._scene, body, teamColor), ...ladyRedJadeSkirt(this._scene, body, teamColor));
    // [S] 543 (a.1): the Samurai Giant's team kabuto, gold crescent maedate, tiered neck guard (secretDress KABUTO); the Shogun's helmet is left as it is
    if ((definition.id === "secret.samurai_giant" || definition.id === "secret.shogun") && !shouldUseVehicleBody) {
      propMeshes.push(...samuraiGiantKabuto(this._scene, body, teamColor));
    }
    // [S] 543 (a.3): the Shogun's sashimono, a dark pole up his back over the helmet, a tall team banner with a mon (secretDress SASHIMONO)
    if (definition.id === "secret.samurai_giant" && !shouldUseVehicleBody) propMeshes.push(...secretSamuraiCuirass(this._scene, body, teamColor));
    // [S] 552 (samurai_giant a.3: "narrow segmented thighs - TABS: flared knee-length hakama legs"; secret.samurai_giant.blue.png): the Shogun's
    // flared team hakama on his thighs too (secretDress SHOGUN_HAKAMA), the grey tunic skirt off
    if (definition.id === "secret.samurai_giant" && !shouldUseVehicleBody) propMeshes.push(...samuraiGiantHakama(this._scene, body, teamColor)); // [S] 554 (a.1) his own straight hakama
    // [S] 552 (samurai_giant a.4): slim orange-banded team shin guards over open sandals in place of the box boots (secretDress SAMURAI_SUNEATE)
    if (definition.id === "secret.samurai_giant" && !shouldUseVehicleBody) propMeshes.push(...samuraiGiantGreaves(this._scene, body, teamColor), ...artemisSandals(this._scene, body, "samuraiSandal"));
    if (definition.id === "secret.shogun" && !shouldUseVehicleBody) {
      propMeshes.push(...shogunSashimono(this._scene, body, teamColor), ...shogunMenpo(this._scene, body), ...secretSamuraiCuirass(this._scene, body, teamColor));
      // [S] 550 (a.6): wide flared team hakama legs ending just over the knee (secretDress SHOGUN_HAKAMA)
      propMeshes.push(...shogunHakama(this._scene, body, teamColor));
      // [S] 551 (a.4): tapered gold-edged team vambraces on both forearms (secretDress SHOGUN_KOTE)
      propMeshes.push(...shogunVambraces(this._scene, body, teamColor));
      // [S] 550 (a.5): gold-edged layered tassets down each outer thigh, the flared tunic skirt off (secretDress SHOGUN_TASSET)
      propMeshes.push(...shogunTassets(this._scene, body, teamColor));
    }
    // [S] 543 (a.1): Ullr's dark snow cap with two mini axes, shaggy brown hair round the face (secretDress ULLR_CAP)
    if (definition.id === "secret.ullr" && !shouldUseVehicleBody) propMeshes.push(...ullrSnowCap(this._scene, body), ...ullrJacket(this._scene, body, teamColor), ...ullrBeard(this._scene, body)); // [S] 549 (a.2) ULLR_BEARD
    // [S] 550 (a.5): a wide brown belt with two dark straps and buckles at the waist (secretDress ULLR_BELT)
    if (definition.id === "secret.ullr" && !shouldUseVehicleBody) propMeshes.push(...ullrBelt(this._scene, body));
    // [S] 550 (a.6): dark brown lace-up boots, a tan cuff and crossed tan ties (secretDress ULLR_BOOT)
    if (definition.id === "secret.ullr" && !shouldUseVehicleBody) propMeshes.push(...ullrBoots(this._scene, body));
    // [S] 542 (a.4): a long darker team dress from the belt to mid-shin over the trousers (secretDress ARTEMIS_DRESS)
    if (definition.id === "secret.artemis" && !shouldUseVehicleBody) propMeshes.push(...artemisDress(this._scene, body, teamColor));
    // [S] 550 (a.2): open strap sandals on bare team feet, the dark boot cuff cut down (secretDress ARTEMIS_SANDAL)
    if (definition.id === "secret.artemis" && !shouldUseVehicleBody) propMeshes.push(...artemisSandals(this._scene, body));
    // [S] 543 (a.3): a team sleeveless chiton top with a brown strap shoulder to hip, the grey yoke and pads off (secretDress ARTEMIS_CHITON)
    if (definition.id === "secret.artemis" && !shouldUseVehicleBody) propMeshes.push(...artemisChiton(this._scene, body, teamColor));
    // [R] 551 (a.1): a leather quiver across her back, a fan of arrows over her right shoulder behind the head (secretDress ARTEMIS_QUIVER)
    if (definition.id === "secret.artemis" && !shouldUseVehicleBody) propMeshes.push(...artemisQuiver(this._scene, body, teamColor));
    // [S] 539 (a.1): the Sensei's team hood-helmet, dark brow band and shuriken emblem, flared neck flap (secretDress SENSEI_HOOD)
    if (definition.id === "secret.sensei" && !shouldUseVehicleBody) propMeshes.push(...senseiHood(this._scene, body, teamColor));
    // [S] 540 (a.4): team forearm guards with a row of swept-back steel spikes (secretDress SENSEI_BRACER)
    if (definition.id === "secret.sensei" && !shouldUseVehicleBody) propMeshes.push(...senseiBracers(this._scene, body, teamColor));
    // [S] 541 (a.2): a team vest open down the front, orange strips down its edges, the gold robe board off (secretDress SENSEI_VEST)
    if (definition.id === "secret.sensei" && !shouldUseVehicleBody) propMeshes.push(...senseiVest(this._scene, body, teamColor));
    // [S] 541 (a.3): two stacked team bands round the waist, each edged orange top and bottom (secretDress SENSEI_BAND)
    if (definition.id === "secret.sensei" && !shouldUseVehicleBody) propMeshes.push(...senseiWaistBand(this._scene, body, teamColor));
    // [S] 531 (a.3): the Wheelbarrow Dragon's driver wears the Traveller's big round brown afro, no hat (secret.wheelbarrow_dragon.red.png);
    // the actors share the id: the dragon head poses "beast", the barrow carries "dragon_barrow"; the driver's own special is suppressed (531.2b)
    if (definition.id === "secret.wheelbarrow_dragon" && !shouldUseVehicleBody && visual.posePreset === "mounted" && visual.special !== "dragon_barrow") propMeshes.push(...barrowDriverAfro(this._scene, body)); // [S] 533 (a.3) his own round afro (secretDress)
    // [S] 532 (a.4) and the Traveller's team overalls over a bare team chest (secretDress barrowDriverOveralls)
    if (definition.id === "secret.wheelbarrow_dragon" && !shouldUseVehicleBody && visual.posePreset === "mounted" && visual.special !== "dragon_barrow") propMeshes.push(...barrowDriverOveralls(this._scene, body, teamColor));
    // [S] 531 (a.1): the Gatling crank gunner's bare head of short dark hair (secretDress gatlingGunnerHair); the loader keeps his bandana
    if (definition.id === "secret.gatling_gun" && !shouldUseVehicleBody && visual.hat === "none") propMeshes.push(...gatlingGunnerHair(this._scene, body));
    // [S] 532 (a.3): and his beige shirt under a team vest (secretDress gatlingGunnerShirt)
    if (definition.id === "secret.gatling_gun" && !shouldUseVehicleBody && visual.hat === "none") propMeshes.push(...gatlingGunnerShirt(this._scene, body, teamColor));
    // [S] 533 (a.3): the Bomb Cannon crew's floppy team pirate caps (secretDress bombCrewCap), in place of the kettle helmet and the beret
    if (definition.id === "secret.bomb_cannon" && !shouldUseVehicleBody && visual.hat === "none") propMeshes.push(...bombCrewCap(this._scene, body, teamColor));
    // [R] 535 (a.1): and the one crewman on foot, the gunner behind the breech, wears a striped shirt (secretDress bombGunnerStripes)
    if (definition.id === "secret.bomb_cannon" && !shouldUseVehicleBody && visual.hat === "none") propMeshes.push(...bombGunnerStripes(this._scene, body));
    // [S] 531 (b.2; secret.bomb_cannon.jpg: the crewman's cutlass blade stands up from his fist, held blade-up overhead at the reload): on the
    // crew rig the cutlass's +Z (blade) runs down the fist, so it is re-seated under a pivot at the hand turned half round its x (LESSONS: flip a
    // held blade at its grip, not by a rotation offset, which turns it about its middle). Blade and guard swap ends round the fist together.
    if (definition.id === "secret.bomb_cannon" && !shouldUseVehicleBody && visual.weapon === "cutlass") {
      const held = body.rightHand.getChildren().find((n) => n.name === "blade" && n.getChildren().some((c) => c.name === "cutlassJewel"));
      if (held instanceof TransformNode) {
        const pivot = new TransformNode("cutlassReseat", this._scene);
        pivot.parent = body.rightHand; pivot.rotation.x = Math.PI;
        held.parent = pivot;
      }
    }
    // [S] 527 (a.2): the Skeleton Giant's team Greek helmet in place of the grey crown ball (secretDress skeletonGiantHelm)
    if (definition.id === "secret.skeleton_giant" && !shouldUseVehicleBody) propMeshes.push(...skeletonGiantHelm(this._scene, body, teamColor));
    // [S] 532 (a.5): his team greaves over the bone shins (secretDress skeletonGiantGreaves)
    if (definition.id === "secret.skeleton_giant" && !shouldUseVehicleBody) propMeshes.push(...skeletonGiantGreaves(this._scene, body, teamColor));
    // [S] 527 (a.1): the Cavalry rider's grey knight helm with a bevor and team crest (secretDress cavalryHelm)
    // (527.7b: the horse actor carries the "mount_horse" special; the rider is the one without it)
    if (definition.id === "secret.cavalry" && !shouldUseVehicleBody && visual.special !== "mount_horse") propMeshes.push(...cavalryHelm(this._scene, body, teamColor));
    // [S] 532 (a.3): his grey plate, pauldrons and gorget under a team tabard (secretDress cavalryArmour)
    if (definition.id === "secret.cavalry" && !shouldUseVehicleBody && visual.special !== "mount_horse") propMeshes.push(...cavalryArmour(this._scene, body, teamColor));
    // [S] 517 (a.1): an elf cap with a cream fur band and pompom, the face bare (secretDress elfCap)
    if (definition.id === "secret.present_elf" && !shouldUseVehicleBody) propMeshes.push(...elfCap(this._scene, body));
    // [S] 519 (b.1): a torso-sized team present with gold-edged ribbons, a big bow and bells, held before the chest (secretDress presentElfPresent)
    if (definition.id === "secret.present_elf" && !shouldUseVehicleBody) propMeshes.push(...presentElfPresent(this._scene, body, teamColor), ...presentElfShirt(this._scene, body), ...presentElfVest(this._scene, body, teamColor), ...presentElfTrousers(this._scene, body), ...presentElfBoots(this._scene, body));
    // [S] 517 (a.1): long cream-white hair either side of the face (secretDress iceMageHair)
    if (definition.id === "secret.ice_mage" && !shouldUseVehicleBody) propMeshes.push(...iceMageHair(this._scene, body), ...iceMagePinafore(this._scene, body), ...iceMageFrostHands(this._scene, body), ...iceMageSash(this._scene, body, teamColor), ...iceMageShorts(this._scene, body, teamColor), ...iceMageBoots(this._scene, body), ...iceMageSleeves(this._scene, body, teamColor));
    // [S] 517 (a.1): spiky igneous rock over the crown, the face bare (secretDress infernalRockHair)
    if (definition.id === "secret.infernal_whip" && !shouldUseVehicleBody) propMeshes.push(...infernalRockHair(this._scene, body), ...infernalShirt(this._scene, body, teamColor), ...infernalArmbands(this._scene, body), ...infernalTrousers(this._scene, body, teamColor));
    // [S] 520 (a.2): a round grey closed helm with a gold brow band and nose guard (secretDress maceSpinnerHelm)
    if (definition.id === "secret.mace_spinner" && !shouldUseVehicleBody) propMeshes.push(...maceSpinnerHelm(this._scene, body), ...maceSpinnerBreastplate(this._scene, body), ...maceSpinnerGreaves(this._scene, body));
    if (definition.id === "secret.jester" && !shouldUseVehicleBody) {
      // [S] 503 (a.1): a team hood round the head, two drooping team points with bell balls and a brown centre spike (secretDress jesterCap)
      propMeshes.push(...jesterCap(this._scene, body, teamColor));
      propMeshes.push(...jesterToeKnives(this._scene, body));
      propMeshes.push(...jesterShorts(this._scene, body, teamColor));
      propMeshes.push(...jesterBelt(this._scene, body));
    }
    if (definition.id === "secret.ball_n_chain" && !shouldUseVehicleBody) {
      // [S] 501 (b.1): a huge faceted grey stone ball hugged at the chest, a thick chain hanging from it, in place of the flail (secretDress ballStone)
      propMeshes.push(...ballStone(this._scene, body));
      propMeshes.push(...prisonerCap(this._scene, body, teamColor));
      propMeshes.push(...prisonerShirt(this._scene, body));
      propMeshes.push(...prisonerTrousers(this._scene, body, teamColor));
    }
    if (definition.id === "secret.the_teacher" && !shouldUseVehicleBody) {
      // [S] 502 (a.1): long dark brown renaissance hair, a crown cap and bushy sides to the jaw, a back mass to the nape (secretDress teacherHair)
      propMeshes.push(...teacherHair(this._scene, body));
      propMeshes.push(...teacherJabot(this._scene, body));
      propMeshes.push(...teacherShoes(this._scene, body));
      // [S] 513 (a.1): dark trousers in the jacket's cloth down to the shoes (secretDress teacherTrousers)
      propMeshes.push(...teacherTrousers(this._scene, body));
      // [S] 513 (a.2): the jacket's sleeves to the wrist, hands bare (secretDress teacherSleeves)
      propMeshes.push(...teacherSleeves(this._scene, body));
    }
    if (HORNED_EVIL[definition.id] && !shouldUseVehicleBody) {
      propMeshes.push(...dressHornedEvil(this._scene, body, HORNED_EVIL[definition.id]));
      if (definition.id === "evil.shadow_walker") propMeshes.push(...walkerHelm(this._scene, body));
      // [S] 499 (a.7): the horns in the helm bars' tan bone, out of the glow (evilDress walkerHornBone)
      if (definition.id === "evil.shadow_walker") walkerHornBone(this._scene, propMeshes);
      // [S] 496 (a.3): a near-black sleeveless vest with a jagged hem over team skin (evilDress walkerVest)
      if (definition.id === "evil.shadow_walker") propMeshes.push(...walkerVest(this._scene, body));
      // [S] 497 (a.6): long near-black hair from under the helm to the shoulders (evilDress walkerHair)
      if (definition.id === "evil.shadow_walker") propMeshes.push(...walkerHair(this._scene, body));
      // [S] 498 (a.4): near-black boots with three tan fins up each shin, in place of the navy shin guards (evilDress walkerBoots)
      if (definition.id === "evil.shadow_walker") propMeshes.push(...walkerBoots(this._scene, body, propMeshes));
      // [S] 498 (a.5): a round dark pad on each knee with a tan spike out of its front (evilDress walkerKneePads)
      if (definition.id === "evil.shadow_walker") propMeshes.push(...walkerKneePads(this._scene, body));
      // [S] 495 (a.3): long black hair from the crown over the chest to the waist (evilDress deathBringerHair)
      if (definition.id === "evil.death_bringer") propMeshes.push(...deathBringerHair(this._scene, body));
      // [S] 496 (a.2): a bone-tan faceted skull mask with sad sockets, team-coloured horns (evilDress deathBringerMask)
      if (definition.id === "evil.death_bringer") propMeshes.push(...deathBringerMask(this._scene, body, teamColor));
      // [S] 499 (a.4): bare team skin on the arms below the feather mantle (evilDress deathBringerBareTorso)
      if (definition.id === "evil.death_bringer") propMeshes.push(...deathBringerBareTorso(this._scene, body));
      // [S] 500 (a.5): dark team puffed shorts to the knee over grey banded shin wraps (evilDress deathBringerShinWraps)
      if (definition.id === "evil.death_bringer") propMeshes.push(...deathBringerShinWraps(this._scene, body, teamColor));
      // [S] 500 (a.6): a dark belt hung with bone tusks over each hip (evilDress deathBringerBelt)
      if (definition.id === "evil.death_bringer") propMeshes.push(...deathBringerBelt(this._scene, body));

      if (definition.id === "evil.mad_mechanic") propMeshes.push(...mechanicGoggles(this._scene, body), ...mechanicHair(this._scene, body));
      // [S] 496 (a.3): a grey collared shirt under a dark bib with a bone-white tool emblem (evilDress mechanicOveralls)
      if (definition.id === "evil.mad_mechanic") propMeshes.push(...mechanicOveralls(this._scene, body));
      // [S] 497 (a.5): the Mechanic Tank, a dark spiked ball floating behind him with soul smoke out of its mouth (evilDress mechanicTank)
      if (definition.id === "evil.mad_mechanic") propMeshes.push(...mechanicTank(this._scene, body));
      // [S] 497 (a.4): grey shirt sleeves rolled up at the elbow over the upper arms (evilDress mechanicSleeves)
      if (definition.id === "evil.mad_mechanic") propMeshes.push(...mechanicSleeves(this._scene, body));
      // [S] 498 (a.6): near-black trousers torn open on the team skin, a bone tool ring round the left knee (evilDress mechanicTrousers)
      if (definition.id === "evil.mad_mechanic") propMeshes.push(...mechanicTrousers(this._scene, body));
      // [S] 499 (a.9): long blond-brown hair over the shoulders onto the shirt front and down the back (evilDress mechanicHairFall)
      if (definition.id === "evil.mad_mechanic") propMeshes.push(...mechanicHairFall(this._scene, body));
      if (definition.id === "evil.tempest_lich") propMeshes.push(...lichTunic(this._scene, body, teamColor));
      // [S] 495 (a.2): headless; black tendrils rise from the neck (evilDress lichTendrils hides the head, cap and tines)
      if (definition.id === "evil.tempest_lich") propMeshes.push(...lichTendrils(this._scene, body));
      // [S] 496 (a.3): a jagged ochre-brown collar round the tendrils' socket (evilDress lichCollar)
      if (definition.id === "evil.tempest_lich") propMeshes.push(...lichCollar(this._scene, body));
      // [S] 498 (a): the trunk and sleeves in the tunic's team cloth, flared cuffs, a dark front seam (evilDress lichCoat)
      if (definition.id === "evil.tempest_lich") propMeshes.push(...lichCoat(this._scene, body, teamColor));


      // [S] 495 (c.2, card Abilities "Hover"): he floats off the ground, legs hanging (evilDress lichHover, proceduralAnimation REAPER_HOVER)
      if (definition.id === "evil.tempest_lich") lichHover(this._scene, body);
      // [S] 494 (b.1): the staff's orb gives way to a jagged team crystal blade (evilDress lichStaffCrystal)
      const lichStaff = definition.id === "evil.tempest_lich" ? propMeshes.find((m) => m.name === "staff") : undefined;
      if (lichStaff) propMeshes.push(...lichStaffCrystal(this._scene, lichStaff, teamColor));
      // [S] 497 (b.3): a thin near-black banded pole in place of the thick grey rod (evilDress lichStaffPole)
      if (lichStaff) propMeshes.push(...lichStaffPole(this._scene, lichStaff));
      // [S] 497 (b.2): a flat team lightning bolt hangs from the staff's foot (evilDress lichStaffFoot)
      if (lichStaff) propMeshes.push(...lichStaffFoot(this._scene, lichStaff, teamColor));
    }
    if (definition.id === "legacy.super_peasant" && !shouldUseVehicleBody) {
      propMeshes.push(...dressSuperPeasant(this._scene, body));
    }
    // [S] 474 the Dark Peasant's messy brown hair over a bare head (audit 468 dark_peasant a.2; legacyDress DARK_PEASANT_HAIR)
    if ((definition.id === "legacy.dark_peasant" || definition.id === "custom.dark_puppetmaster") && !shouldUseVehicleBody) propMeshes.push(...darkPeasantHair(this._scene, body, definition.id === "legacy.dark_peasant"));
    // [S] 473 the sphere of big black floating hands (audit 468 dark_peasant b.1; legacyDress DARK_HANDS): the Dark Puppetmaster's old look keeps it;
    // the Dark Peasant has two magic hands of his own since 2026-12-11 (combat/darkPeasant.ts buildDarkMagicHands, after the design below)
    if (definition.id === "custom.dark_puppetmaster" && !shouldUseVehicleBody) propMeshes.push(...darkPeasantHands(this._scene, body));
    // [S] 468 the Super Peasant's glowing gold wrist cuffs (legacyDress SUPER_CUFFS)
    if (definition.id === "legacy.super_peasant" && !shouldUseVehicleBody) propMeshes.push(...superPeasantCuffs(this._scene, body));
    // [S] 474 the Super Peasant's white mid-thigh tunic with a laced collar (audit 468 super_peasant a.2; legacyDress SUPER_TUNIC)
    if (definition.id === "legacy.super_peasant" && !shouldUseVehicleBody) propMeshes.push(...superPeasantTunic(this._scene, body));
    // [S] 468 the Wizard's long grey beard and moustache (legacyDress WIZARD_BEARD)
    if (definition.id === "legacy.wizard" && !shouldUseVehicleBody) propMeshes.push(...wizardBeard(this._scene, body));
    // [S] 471 the Wizard's curved brown pipe from the mouth over the beard (legacyDress WIZARD_PIPE)
    if (definition.id === "legacy.wizard" && !shouldUseVehicleBody) propMeshes.push(...wizardPipe(this._scene, body));
    // [S] 472 the Wizard's long team coat-robe to the knees with a dark belt (audit 468 wizard a.4; legacyDress WIZARD_ROBE)
    if (definition.id === "legacy.wizard" && !shouldUseVehicleBody) propMeshes.push(...wizardRobe(this._scene, body, teamColor));
    // [S] 470 the Pharaoh's team garb banded in gold at the chest and waist (legacyDress PHARAOH_GARB)
    if (definition.id === "legacy.pharaoh" && !shouldUseVehicleBody) propMeshes.push(...pharaohGarb(this._scene, body, teamColor));
    // [S] 471 the Pharaoh's flared team kilt to mid-thigh over bare legs (legacyDress PHARAOH_KILT)
    if (definition.id === "legacy.pharaoh" && !shouldUseVehicleBody) propMeshes.push(...pharaohKilt(this._scene, body, teamColor));
    // [S] 472 the Pharaoh's gold broad collar (audit 468 pharaoh a.3; legacyDress PHARAOH_COLLAR)
    if (definition.id === "legacy.pharaoh" && !shouldUseVehicleBody) propMeshes.push(...pharaohCollar(this._scene, body));
    // [S] 474 the Pharaoh's gold armlets and wrist cuffs (audit 468 pharaoh a.5; legacyDress PHARAOH_BANDS)
    if (definition.id === "legacy.pharaoh" && !shouldUseVehicleBody) propMeshes.push(...pharaohBands(this._scene, body));
    // [S] 470 the Super Boxer's tall pale-gold spikes over a team headband (legacyDress SUPER_BOXER_HAIR)
    if (definition.id === "legacy.super_boxer" && !shouldUseVehicleBody) propMeshes.push(...superBoxerHair(this._scene, body, teamColor));
    // [S] 471 the Super Boxer's white shorts with team side stripes under a gold waistband (legacyDress SUPER_BOXER_SHORTS)
    if (definition.id === "legacy.super_boxer" && !shouldUseVehicleBody) propMeshes.push(...superBoxerShorts(this._scene, body, teamColor));
    // [S] 470 Thor's blond shoulder-length hair under the winged band (legacyDress THOR_HAIR)
    if (definition.id === "legacy.thor" && !shouldUseVehicleBody) propMeshes.push(...thorHair(this._scene, body));
    // [S] 471 Thor's short-sleeved team coat open on his chest, gold-trimmed, a gold chain across (legacyDress THOR_COAT)
    if (definition.id === "legacy.thor" && !shouldUseVehicleBody) propMeshes.push(...thorCoat(this._scene, body, teamColor));
    // [S] 472 Thor's wide grey belt with a big round buckle (audit 468 thor a.4; legacyDress THOR_BELT)
    if (definition.id === "legacy.thor" && !shouldUseVehicleBody) propMeshes.push(...thorBelt(this._scene, body));
    // [S] 475 Thor's knee-length team trousers, ragged fur cuffs, leather boots (audit 468 thor a.5; legacyDress THOR_LEGS)
    if (definition.id === "legacy.thor" && !shouldUseVehicleBody) propMeshes.push(...thorLegs(this._scene, body, teamColor));

    if (isZeus && !shouldUseVehicleBody) {
      body.bodyMaterial.baseColor = ZEUS_TUNIC_COLOR;
      body.bodyMaterial.metallic = 0;
      const chest = body.torsoMesh.getBoundingInfo().boundingBox.extendSize;
      // [S] 385 the white toga over his left shoulder on a bare chest, gold bolt emblem, triple gold belt, in place of the brown sash (ancientDress ZEUS_TOGA)
      propMeshes.push(...dressZeusToga(this._scene, body));
      // [S] 386 bare team legs in short brown strap sandals, no trousers or boots (ancientDress ZEUS_SANDAL)
      propMeshes.push(...zeusLegs(this._scene, body));
      // The tunic hangs on below the waist as a skirt to just above the knee: the torso's own shape turned over,
      // so it is narrow at the waist and flares to the hem.
      const skirtLength = Math.abs(body.leftKnee.position.y) * 0.9;
      const skirt = body.torsoMesh.clone("zeusSkirt");
      skirt.scaling.set(body.torsoMesh.scaling.x * 1.08, skirtLength / (chest.y * 2), body.torsoMesh.scaling.z * 1.15);
      skirt.rotation.z = Math.PI;
      skirt.position.y = body.torsoMesh.position.y - chest.y * 0.92 - skirtLength / 2;
      skirt.material = getMaterialFactory().get("unlit", new Color3(0.94, 0.94, 0.92), { emissive: new Color3(0.94, 0.94, 0.92) });
      // [R] 398 the skirt white, out of the glow (391: the belt read khaki against a grey-blue skirt)
      this._scene.getGlowLayerByName("glow")?.addExcludedMesh(skirt);
      propMeshes.push(skirt);
    }

    // Helmed medieval men-at-arms wear a tabard: team-coloured cloth down the chest and back with a pale cross on the front.
    if (!shouldUseVehicleBody && definition.faction === FactionId.Medieval && (visual.hat === "great_helm" || visual.hat === "crusader_helm" || visual.hat === "armet" || visual.hat === "plume_helmet")) {
      // It is the torso's own tapered shape, a skin thicker front and back, so it hugs the chest, narrows with the
      // waist and ends above the hip instead of standing off the body as a board.
      const chest = body.torsoMesh.getBoundingInfo().boundingBox.extendSize;
      const tabard = body.torsoMesh.clone("tabard");
      tabard.scaling.set(body.torsoMesh.scaling.x * TABARD_WIDTH, TABARD_LENGTH, body.torsoMesh.scaling.z * TABARD_DEPTH);
      tabard.position.y = body.torsoMesh.position.y + chest.y * (1 - TABARD_LENGTH) * 0.8;
      const teamHsv = teamColor.toHSV();
      const coolTabard = teamHsv.r > 150 && teamHsv.r < 300;
      const tabardColor = coolTabard
        ? Color3.HSVtoRGBToRef(teamHsv.r + COOL_TABARD_HUE_SHIFT, Math.max(teamHsv.g, COOL_ARMOUR_SATURATION), teamHsv.b, new Color3())
        : teamColor;
      tabard.material = getMaterialFactory().getCloth(tabardColor.scale(coolTabard ? COOL_TABARD_SHADE : TABARD_SHADE));
      // ...not on the knight (357; medieval.knight.png: his chest is grey plate, medievalDress knightCuirass), who keeps only the mail arms
      if (definition.id === "medieval.knight") tabard.dispose(); else propMeshes.push(tabard);
      const mailMaterial = getMaterialFactory().getCloth(MAIL_COLOR);
      for (const limb of [body.leftUpperArm, body.rightUpperArm, body.leftLowerArm, body.rightLowerArm]) {
        limb.material = mailMaterial;
      }
      // The cross is two thin cream bars sunk into the front of the cloth, so only their faces show on the chest.
      // Not on the knight (356; medieval.knight.png: his chest is plate, and the cream T read as a second sword hilt floating over his shield)
      const crossDepth = chest.z * body.torsoMesh.scaling.z * 0.3;
      const crossMaterial = getMaterialFactory().getCloth(TABARD_COLOR);
      // ...nor on the squire, whose cross is his own pattee (medievalDress squireTabardTrim)
      for (const [width, height] of definition.id === "medieval.knight" || definition.id === "medieval.squire" ? [] : [[0.2, 1.3], [1.0, 0.18]]) {
        const bar = MeshBuilder.CreateBox("tabardCross", {
          width: chest.x * body.torsoMesh.scaling.x * width, height: chest.y * height, depth: crossDepth,
        }, this._scene);
        bar.parent = body.torsoMesh.parent;
        bar.position.y = body.torsoMesh.position.y + chest.y * 0.25;
        bar.position.z = chest.z * body.torsoMesh.scaling.z * (TABARD_DEPTH + 0.04) - crossDepth / 2;
        bar.material = crossMaterial;
        propMeshes.push(bar);
      }
      // The belt is a thin dark band round the waist, just proud of the cloth, so the skirt below it reads as a hem.
      // It is a faceted ring of the torso's own section and not a box, whose corners stood out of the waist as a plate.
      const belt = MeshBuilder.CreateCylinder("tabardBelt", {
        diameter: Math.max(chest.x, chest.z) * 2 * body.torsoMesh.scaling.x * 0.88, height: chest.y * 0.14,
        tessellation: visual.bodyDetailLevel === "hero" ? 8 : 6,
      }, this._scene);
      belt.scaling.z = body.torsoMesh.scaling.z / body.torsoMesh.scaling.x * (TABARD_DEPTH / 1.06);
      belt.parent = body.torsoMesh.parent;
      belt.position.y = body.torsoMesh.position.y - chest.y * 0.85;
      belt.material = getMaterialFactory().getCloth(BELT_COLOR);
      if (definition.id === "medieval.knight") belt.dispose(); else propMeshes.push(belt);
    }

    // Every dressed man's garment ends in a skirt of its own: the tabard's long one, a tunic's short hem, a cloth kilt under a cuirass, and on a bare tribesman a hide
    // kilt in place of the painted loincloth, with a fur collar over his shoulders.
    // (not the scarecrow: his shirt is tucked into the trousers his suspenders hold up, SCARECROW_DRESS)
    // (nor the king: his short blouse ends at the belt over puffy breeches to the knee, medievalDress kingDress)
    // (nor the minotaur: bare fur under his scrolled team girdle, 386 ancientDress MINO_SCROLL; the tunic skirt hid the girdle as a plain flared band)
    // (nor the jarl: a bare chest down to his belt over straight trousers, 406 vikingDress JARL_BELT)
    // (nor the captain: his coat's own skirts hang open to the knee, 428 pirateDress CAPTAIN_COAT)
    // (nor the Pirate Queen: her own wrap skirt is cut short over pale thighs, and the tunic's dark band hung wider than it round her hips, [R] 450 pirateDress QUEEN_LEGLINE)
    const hasSecretTrousers = definition.id === "secret.shouter" || definition.id === "secret.ball_n_chain";
    if (!shouldUseVehicleBody && !shouldFavorTeamBodyColor(materialPreset) && !isZeus && visual.posePreset !== "crew" && definition.id !== "farmer.scarecrow" && definition.id !== "medieval.king" && definition.id !== "ancient.minotaur" && definition.id !== "viking.jarl" && definition.id !== "pirate.captain" && definition.id !== "pirate.pirate_queen" && definition.id !== "legacy.super_peasant" && !hasSecretTrousers) {
      const tabard = propMeshes.find((mesh) => mesh.name === "tabard");
      const knight = definition.id === "medieval.knight";
      const skirt = knight
        ? hangSkirt(this._scene, body, "knightFauld", KNIGHT_FAULD.long, KNIGHT_FAULD.flare, getMaterialFactory().get("stone", KNIGHT_FAULD.steel, { emissiveIntensity: 0.05 }))
        : bareSkinned && (wearsHideDress(definition.id) || definition.id === "tribal.spear_thrower")
        ? null
        // [R] 430 no tunic skirt on the Monkey King: his waist wrap sits straight on the puffy shorts, and the skirt was the maroon panel (MONKEY_ROBE)
        // [S] 453 nor the Quick Draw: his vest stops at the belt and the team trousers run straight down from it (CONFIRM 451 quick_draw a.2)
        : definition.id === "dynasty.monkey_king" || definition.id === "wild_west.miner" || definition.id === "wild_west.quick_draw" || definition.id === "good.devout_gauntlet" // Devout's trousers have their own waist folds.
          || definition.id === "secret.fan_bearer" // [S] 513 his own layered skirt ([R] 517 secretDress fanBearerDress)
          || definition.id === "secret.ballooner" // [S] 515 knee pantaloons from the belt (secretDress balloonerBreeches)
          || definition.id === "secret.cheerleader" // [S] 516 her own pleated skirt (secretDress cheerleaderSkirt)
          || definition.id === "secret.cupid" // [S] 517 a diaper on a bare body, no tunic (secretDress cupidDiaper)
          || definition.id === "secret.clams" // [S] 525 tan trousers up to the rope belt (secretDress clamsTrousers)
          || definition.id === "secret.present_elf" // [S] 525 green trousers up to the vest (secretDress presentElfTrousers)
          || definition.id === "secret.raptor_rider" // [S] 526 a fur loincloth on bare hips (secretDress raptorRiderLoincloth)
          || definition.id === "secret.bank_robbers" // [S] 527 a straight vest to the belt, no flare (secretDress bankRobberVest)
          || definition.id === "secret.ice_giant" // The hip belt and shields occupy the waist.
          || definition.id === "secret.shogun" // [S] 550 layered tassets at the sides over the hakama (secretDress SHOGUN_TASSET)
          || definition.id === "secret.samurai_giant" // [S] 552 the Shogun's hakama from the cuirass down (secretDress SHOGUN_HAKAMA)
          || definition.id === "secret.lady_red_jade" // [S] 551 her team skirt runs unbroken from the sash (secretDress ladyRedJadeSkirt)
        ? null
        : bareSkinned
        ? hangSkirt(this._scene, body, "hideKilt", 0.5, 1.45, body.bodyMaterial)
        : tabard
          ? hangSkirt(this._scene, body, "tabardSkirt", 0.7, 1.6, tabard.material)
          : isArmored
            ? hangSkirt(this._scene, body, "armourKilt", 0.6, 1.55, getMaterialFactory().getCloth(body.bodyMaterial.baseColor.scale(ARMOUR_SKIRT_SHADE)))
            // the painter's sweater ends at the hip in a snug ribbed band, not a flared tunic to mid-thigh (374, renaissanceDress PAINTER_SWEATER)
            : definition.id === "renaissance.painter"
              ? hangSkirt(this._scene, body, "painterSweaterHem", PAINTER_SWEATER.long, PAINTER_SWEATER.flare, body.bodyMaterial)
              // [S] 409 the Ice Archer's coat skirt to mid-thigh in her coat cloth (vikingDress ICE_ARCHER_COAT)
              : definition.id === "wild_west.gunslinger"
                ? hangSkirt(this._scene, body, "tunicSkirt", GUNSLINGER_JACKET.skirt, GUNSLINGER_JACKET.skirtFlare, gunslingerSuit(teamColor))
              // [S] 452 the Dynamite Thrower's team skirt to the knee (wildWestDress DYNAMITE_SKIRT; gold stripes and hem band below)
              : definition.id === "wild_west.dynamite_thrower"
                ? hangSkirt(this._scene, body, "tunicSkirt", DYNAMITE_SKIRT.long, DYNAMITE_SKIRT.flare, dynamiteSkirtCloth(teamColor))
              // [S] 456 the Lasso rider's tunic hem in his team shirt cloth (wildWestDress LASSO_SHIRT), not the olive-brown leather body cloth
              : definition.id === "wild_west.lasso"
                ? hangSkirt(this._scene, body, "tunicSkirt", 0.45, 1.5, lassoShirtCloth(teamColor))
              // [S] 459 the Peasant's dress skirt to the knee in the dress cloth, a point hung on its front (legacyDress PEASANT_DRESS)
              // [S] 459 the Poacher's coat skirt to mid-thigh in its leather (legacyDress POACHER_COAT)
              : definition.id === "legacy.poacher"
                ? hangSkirt(this._scene, body, "tunicSkirt", POACHER_COAT.long, POACHER_COAT.flare, poacherCoatCloth())
              : definition.id === "legacy.peasant"
                ? hangSkirt(this._scene, body, "tunicSkirt", PEASANT_DRESS.long, PEASANT_DRESS.flare, peasantDressCloth(teamColor))
              : definition.id === "viking.ice_archer"
                ? hangSkirt(this._scene, body, "tunicSkirt", ICE_ARCHER_COAT.skirt, ICE_ARCHER_COAT.flare, iceArcherCoatCloth(teamColor))
                : hangSkirt(this._scene, body, "tunicSkirt", 0.45, 1.5, definition.id === "viking.headbutter" ? headbutterTunicCloth(teamColor) : body.bodyMaterial);
      if (skirt) propMeshes.push(skirt);
      // [S] 517 (a.3): the gi's black belt over the jacket's skirt top, a front knot and two splayed tails (secretDress taekwondoBelt)
      if (definition.id === "secret.taekwondo" && skirt) propMeshes.push(...taekwondoBelt(this._scene, body, skirt));
      if (definition.id === "renaissance.painter" && skirt) propMeshes.push(...painterSweaterRib(this._scene, skirt, teamColor));
      if (knight && skirt) propMeshes.push(...knightCuirass(this._scene, body, skirt));
      if (definition.id === "medieval.bard" && skirt) propMeshes.push(...bardTunic(this._scene, skirt, teamColor));
      if (definition.id === "wild_west.dynamite_thrower" && skirt) propMeshes.push(...dynamiteSkirtTrim(this._scene, skirt));
      if (definition.id === "legacy.peasant" && skirt) propMeshes.push(...peasantDressPoint(this._scene, body, skirt, teamColor));
      if (definition.id === "medieval.squire" && tabard && skirt) propMeshes.push(...squireTabardTrim(this._scene, body, tabard, skirt));
      // ...not under a hide cape: its flaps lie over the shoulders where the collar would (the chieftain)
      if (bareSkinned && !hasTribalNecklace(definition.id) && !TRIBAL_CAPE_UNITS.has(definition.id)) propMeshes.push(furCollar(this._scene, body));
    }

    // Linked gun crew wear the same hooped shirt and brown trousers as the cannon's own operator, under their own headgear
    if (visual.posePreset === "crew" && !shouldUseVehicleBody) dressCannonCrew(this._scene, body, bodyColor, false);
    // [S] 513 (a.1): the Jester's whole outfit in the hood's team cloth, the tunic skirt included (secretDress jesterTunic)
    if (definition.id === "secret.jester" && !shouldUseVehicleBody) jesterTunic(this._scene, body, teamColor, propMeshes);

    if (dress) propMeshes.push(...applyDesign(dress, this._scene, body, definition.id, team, teamColor, visual.proportions.scale ?? 1, designCrew));
    // The Dark Peasant's two magic hands and his fists' auras, in every art style: built after the design so it does not hide them (DarkPeasantKit moves them)
    if (definition.id === "legacy.dark_peasant" && !shouldUseVehicleBody) propMeshes.push(...buildDarkMagicHands(this._scene, body));

    body.root.position = position.clone();
    // Face the border: red (team 0) faces right (+X), blue (team 1) faces left (-X)
    body.root.rotation.y = team === 0 ? Math.PI / 2 : -Math.PI / 2;

    // Tag all meshes for raycasting
    const unit = new RuntimeUnit(unitDefinition, team, body, propMeshes, visual, ragdoll, crowdPhysics);
    unit.initFxParticles(this._scene);
    if (!linkedPreset) {
      for (const part of definition.compositionParts ?? []) {
        unit.addLinkedDescriptor(part.relation, part.label, true);
      }
    }

    // Set animation style for special units
    if (definition.id === "tribal.mammoth" || definition.id === "good.sacred_elephant") {
      unit.animator.attackStyle = "mammoth";
      unit.animator.walkStyle = "quadruped";
    }
    // The elbow stub that runs up into the sleeve wears whatever the upper arm ended up in (sleeve, bare skin or mail), never the forearm's own skin
    for (const mesh of body.allMeshes) {
      const side = /_([lr])LowerArm_stub$/.exec(mesh.name)?.[1];
      if (side) mesh.material = (side === "l" ? body.leftUpperArm : body.rightUpperArm).material;
    }
    for (const mesh of [...body.allMeshes, ...propMeshes]) {
      // (380) a shield root keeps the hold's holeUp (propBuilder scutum): wiping it seated the scutum on his eyes, a head over him
      const holeUp = (mesh.metadata as { holeUp?: number } | null)?.holeUp;
      // a design's thrown thing keeps its tag (wood/shop.ts Workshop.thrown), and so does one drawn only in flight (the wheelbarrow's apple), and a
      // lance the place it is held at (wood/shop.ts heldAt)
      const thrown = { ...(mesh.metadata?.thrown ? { thrown: true } : {}), ...(mesh.metadata?.thrownOnly ? { thrownOnly: true } : {}), ...(mesh.metadata?.grip ? { grip: mesh.metadata.grip } : {}) };
      mesh.metadata = holeUp === undefined ? { runtimeUnit: unit, ...thrown } : { runtimeUnit: unit, holeUp, ...thrown };
    }

    // Register shadow casters
    if (this.shadowGenerator) {
      // layerMask 0 is a mesh an ?art design hid (redesign/kit.ts applyDesign): it must not leave the old look's shadow on the ground
      const casters = new Set<AbstractMesh>();
      for (const mesh of body.allMeshes) {
        if (mesh.layerMask === 0) continue;
        casters.add(mesh);
        for (const child of mesh.getChildMeshes(false)) casters.add(child);
      }
      // Solid props cast too, so a shield or a spear shows in the shadow; see-through effect props do not
      for (const mesh of propMeshes) {
        if (mesh.layerMask !== 0 && (mesh.material?.alpha ?? 1) >= 1 && mesh.visibility >= 1) casters.add(mesh);
      }
      if (this.shadowProxies) this.shadowProxies.add(body.root, [...casters]);
      else for (const mesh of casters) this.shadowGenerator.addShadowCaster(mesh, false);
    }
    for (const mesh of body.root.getChildMeshes(false)) { pinNonUniformScaling(mesh); restWhileUndrawn(mesh); }
    // Only a unit that is really drawn (it throws a shadow): the bare rigs physics measures (unitShapes.ts) are left as they are
    if (this.shadowGenerator) this.drawBatches?.add(body.root, body.root.getChildMeshes(false));

    // No per-unit health bars: TABS never draws them; damage reads from the body alone.

    return unit;
  }
}

/** Strips a skeleton's body to bone (see SKELETON_*): thin bone limbs, a spine and rib hoops for the chest, a skull under a team hood, a ragged team skirt. */
function dressSkeleton(scene: Scene, body: ArticulatedBody, teamColor: Color3, unitId = ""): Mesh[] {
  const added: Mesh[] = [];
  // [S] 441 the shared cream self-lit bone (spookyDress SKELETON_BONE)
  const bone = skeletonBone();
  const cloth = getMaterialFactory().getCloth(teamColor.scale(SKELETON_CLOTH));
  const flesh = new Set<Material | null>([body.bodyMaterial, body.skinMaterial]);
  for (const limb of [body.leftUpperArm, body.rightUpperArm, body.leftLowerArm, body.rightLowerArm, body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) {
    limb.scaling.x *= SKELETON_LIMB;
    limb.scaling.z *= SKELETON_LIMB;
    limb.material = bone;
  }
  // Hands, feet, neck and stubs: every part of the body left in flesh or cloth goes bone, whatever it was given
  for (const mesh of [...body.allMeshes, ...body.leftElbow.getChildMeshes(false), ...body.rightElbow.getChildMeshes(false), ...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name) || flesh.has(mesh.material)) mesh.material = bone;
  }
  // Chest: the block thins to a spine; rib hoops round it, widest at the top
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const foot = chest.position.y - H / 2;
  chest.scaling.x *= SKELETON_SPINE;
  chest.scaling.z *= SKELETON_SPINE * 2;
  chest.material = bone;
  // The shoulder yoke is the trunk's hull and trapezius: a skeleton has none, the ribs stand in for it
  for (const mesh of body.torso.getChildMeshes(true)) {
    if (/_yoke/.test(mesh.name)) mesh.setEnabled(false);
  }
  for (let i = 0; i < SKELETON_RIBS; i++) {
    const k = i / (SKELETON_RIBS - 1);
    const across = W * (0.95 - 0.3 * k);
    const rib = MeshBuilder.CreateTorus(`${chest.name}_rib`, { diameter: across, thickness: W * 0.07, tessellation: 8 }, scene);
    rib.scaling.z = (D * 0.9) / across;
    rib.position.set(0, foot + H * (SKELETON_RIB_TOP - (SKELETON_RIB_TOP - SKELETON_RIB_LOW) * k), D * 0.05);
    rib.material = bone;
    rib.convertToFlatShadedMesh();
    rib.parent = body.torso;
    added.push(rib);
  }
  const collar = MeshBuilder.CreateBox(`${chest.name}_collarbone`, { width: W * 1.05, height: W * 0.08, depth: W * 0.08 }, scene);
  collar.position.set(0, foot + H * 0.97, D * 0.1);
  collar.material = bone;
  collar.parent = body.torso;
  added.push(collar);
  // Skull and hood: the head goes bone; a team-coloured hood sits up and back over the crown, the face and its bead eyes clear in front
  body.headMesh.material = bone;
  const headSize = body.headMesh.getBoundingInfo().boundingBox.extendSize.y * 2;
  // [S] 531 the secret Stiffies wear their own headgear (the giant's Greek helm): no hood
  if (!unitId.startsWith("secret.")) {
    const hood = MeshBuilder.CreateSphere(`${body.headMesh.name}_hood`, { diameter: headSize * 1.32, segments: 4 }, scene);
    hood.position.set(0, headSize * 0.12, -headSize * 0.26);
    hood.material = cloth;
    hood.convertToFlatShadedMesh();
    hood.parent = body.headMesh;
    added.push(hood);
  }
  // Ragged skirt from the pelvis to the knees, tatters hanging off the hem
  const pelvis = body.hip.getChildMeshes(true).find((m) => /_pelvis$/.test(m.name));
  // [S] 438 not on the Skeleton Archer: a bare bone pelvis under his belt and tassels (spookyDress SKELETON_BELT)
  if (pelvis && unitId === "spooky.skeleton_archer") pelvis.material = bone;
  // [S] 439 not on the Skeleton Warrior either: he wears two-legged shorts (spookyDress STIFFY_SHORTS)
  else if (pelvis && (unitId === "spooky.skeleton_warrior" || unitId === "secret.witch" || unitId === "secret.necromancer")) pelvis.material = cloth; // [S] 536 the Witch: robe + shorts (secretDress WITCH_ROBE); [S] 538 the Necromancer's shorts (NECRO_SHORTS)
  // [S] 534 nor on the Skeleton Giant: short ragged shorts over a slim pelvis (spec at GIANT_BUILD)
  else if (pelvis && unitId === "secret.skeleton_giant") {
    pelvis.material = cloth;
    pelvis.scaling.x *= GIANT_BUILD.pelvisW; pelvis.scaling.z *= GIANT_BUILD.pelvisD; pelvis.scaling.y *= GIANT_BUILD.pelvisH;
  }
  else if (pelvis) {
    pelvis.material = cloth;
    const pExt = pelvis.getBoundingInfo().boundingBox.extendSize;
    const thigh = body.leftUpperLeg.getBoundingInfo().boundingBox.extendSize.y * 2 * body.leftUpperLeg.scaling.y;
    const long = thigh * SKELETON_SKIRT;
    const top = pExt.x * 2.1, hem = pExt.x * 2 * SKELETON_HEM;
    const skirt = MeshBuilder.CreateCylinder(`${pelvis.name}_skirt`, { height: long, diameterTop: top, diameterBottom: hem, tessellation: 9 }, scene);
    skirt.scaling.z = (pExt.z * 2.2) / top;
    skirt.position.y = pelvis.position.y + pExt.y - long / 2;
    skirt.material = cloth;
    skirt.convertToFlatShadedMesh();
    skirt.parent = body.hip;
    added.push(skirt);
    for (let i = 0; i < SKELETON_TATTERS; i++) {
      const a = ((i + 0.5) / SKELETON_TATTERS) * Math.PI * 2;
      const drop = long * (0.25 + 0.2 * ((i * 7) % 3) / 2);
      const tatter = MeshBuilder.CreateCylinder(`${pelvis.name}_tatter`, { height: drop, diameterTop: hem * 0.32, diameterBottom: 0, tessellation: 3 }, scene);
      tatter.position.set(Math.sin(a) * hem * 0.42, -long / 2 - drop / 2, Math.cos(a) * hem * 0.42);
      tatter.rotation.y = a;
      tatter.material = cloth;
      tatter.parent = skirt;
      added.push(tatter);
    }
  }
  return added;
}

/** Dresses the tree giant as a hooded, bearded woodsman (see TREE_GIANT_*): team skin on the limbs and face, a dark tunic and rope belt, a hood into a long beard, a rag skirt. */
function dressTreeGiant(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  // [S] 551 (a.4: "blue-black shirt across the torso and upper arms - TABS has a dark green-teal shirt"; secret.tree_giant.red.png: the same dark
  // teal on both teams): no blend toward the team colour (which turned it navy on blue), the dress modules' self-lit cloth so the shade reads teal
  const tunic = getMaterialFactory().get("cloth", TREE_GIANT_TUNIC, { emissive: TREE_GIANT_TUNIC.scale(0.12), roughness: 1 });
  // The tunic is whatever the body wore; forearms and legs go bare team skin, feet dark leather
  for (const mesh of body.allMeshes) {
    if (mesh.material === body.bodyMaterial) mesh.material = tunic;
  }
  for (const limb of [body.leftLowerArm, body.rightLowerArm, body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) {
    limb.material = body.skinMaterial;
  }
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = getMaterialFactory().getCloth(new Color3(0.28, 0.18, 0.12));
  }
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const belt = MeshBuilder.CreateTorus(`${chest.name}_rope`, { diameter: W * 0.92, thickness: W * 0.08, tessellation: 10 }, scene);
  belt.scaling.z = (D * 1.05) / (W * 0.92);
  belt.position.set(0, chest.position.y - H * 0.42, 0);
  belt.material = getMaterialFactory().getCloth(new Color3(0.56, 0.22, 0.18));
  belt.parent = body.torso;
  added.push(belt);
  added.push(...treeGiantHair(scene, body));
  added.push(...treeGiantBeard(scene, body));
  added.push(...treeGiantShorts(scene, body));
  // [S] 550 (a.3): open brown strap sandals on bare team feet, the dark boot cuff cut down (secretDress ARTEMIS_SANDAL, shared)
  added.push(...artemisSandals(scene, body, "treeGiantSandal"));
  return added;
}

/** Dresses the painter two-tone (see PAINTER_*): dark team doublet, tan hose, red-brown shoes, a cream ruff at the neck, a dark team beret. */
function dressPainter(scene: Scene, body: ArticulatedBody, teamColor: Color3, props: Mesh[]): Mesh[] {
  const added: Mesh[] = [];
  // The doublet is the body's own cloth turned dark team; the tunic hem hung later follows it
  body.bodyMaterial.baseColor = teamColor.scale(PAINTER_DOUBLET);
  const hose = getMaterialFactory().getCloth(PAINTER_HOSE);
  for (const leg of [body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) {
    leg.material = hose;
  }
  const shoe = getMaterialFactory().getCloth(PAINTER_SHOE);
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = shoe;
  }
  const beret = props.find((m) => m.name === "beret");
  if (beret) beret.material = getMaterialFactory().getCloth(teamColor.scale(PAINTER_BERET));
  // The jabot (renaissanceDress, spec at PAINTER_JABOT), in place of the 335 cravat
  added.push(...painterJabot(scene, body));
  return added;
}

/*
 * [S] halberdier's dress (333; renaissance.halberd.blue.png: a cream half-tabard down the right side of the chest from the shoulder to mid-thigh, the left
 * side of the doublet team; padded brown sleeves in HALBERD_DRESS.bands rolls to the upper arm and to the forearm; dark-grey gauntlets with a flared cuff
 * over the wrist; a brown belt round the waist over all of it). Sizes are shares of the chest (W, H, D) and of each arm mesh's own girth.
 *   tabard: HALBERD_DRESS.tabard of the chest across on the weapon side, over the chest front and back (HALBERD_DRESS.wrap of its depth), its flaps hanging
 *   HALBERD_DRESS.skirt of the chest's height below the waist; belt HALBERD_BELT_FIT; rolls HALBERD_DRESS.roll of the arm's girth proud;
 *   cuff HALBERD_DRESS.cuff of the forearm's girth, flared, over its last third.
 */
const HALBERD_DRESS = { tabard: 0.55, wrap: 1.12, skirt: 0.45, bands: 3, roll: 1.22, cuff: 1.5 };
// [S] tan tabard and proud belt (336; renaissance.halberd.blue.png: the half-tabard is a warm tan, not white; a brown belt with a buckle stands out over
// it at the waist): the tabard on self-lit tan cloth (HALBERD_TAN, HALBERD_TAN_GLOW; plain cream cloth greyed white), the belt HALBERD_BELT_FIT.proud of
// the tabard round it and .tall of the chest high, a squared buckle .buckle of the chest across on its front.
const HALBERD_TAN = new Color3(0.8, 0.56, 0.28);
const HALBERD_TAN_GLOW = 0.3;
const HALBERD_BELT_FIT = { proud: 1.14, tall: 0.14, buckle: 0.2 };
const HALBERD_BUCKLE = new Color3(0.78, 0.62, 0.3);
const HALBERD_SLEEVE = new Color3(0.5, 0.24, 0.16);
/*
 * [S] quilted sleeves (370; renaissance.halberd.jpg: both sleeves are fat quilted rust-brown padding, puffed bands packed edge to edge from the shoulder
 * to the gauntlet, light and dark by turns, the arm twice as thick as bare; black gauntlets flaring wide toward the elbow over the forearm's lower half).
 * Not the 333 rolls: three thin dark rings spaced down a plain arm. Each arm mesh in its own frame: the upper arm HALBERD_QUILT.upper puffs over its whole
 * length, the forearm .lower puffs over its top (1 - .cuffLong); a puff .swell of the arm's girth across and .tall of its band long (overlapping the next);
 * colours .light / .dark self-lit .glow; the cuff .cuffLong of the forearm long, .cuffFlare of its girth across at the elbow end.
 */
const HALBERD_QUILT = { upper: 5, lower: 3, swell: 1.6, tall: 1.25, light: new Color3(0.66, 0.32, 0.2), dark: new Color3(0.48, 0.21, 0.13), glow: 0.12, cuffLong: 0.48, cuffFlare: 1.75 };
const HALBERD_GAUNTLET = new Color3(0.19, 0.2, 0.21);
const HALBERD_BELT = new Color3(0.32, 0.17, 0.1);
/*
 * [S] hay-bale armour (339; farmer.hay_baler.red.png, card Appearance: a thick tan bale worn over the whole torso from the shoulders to the knees, the
 * arms and head out of it; its top edge breaks into big flat blades of hay standing up and out past the head, the bottom into a flared hem of pointed
 * blades over the knees; two dark straps round its middle, at the lower chest and the waist; the top a darker brown than the sunlit lower bale).
 * [S] fitted to the man (345; factions/farmer.jpg: an average man, the farmer's height, inside a bale about twice his shoulders across): the barrel is
 * measured off his own skeleton, not off the chest box (which bulk swells): from the shoulder line (the neck joint) down to HAY_BALE.knee of the thigh
 * above the knee joint, HAY_BALE.top of the shoulder span S across at the top and .bottom at the foot, .deep of S through. W below is S.
 * Other sizes are shares of S and of the chest height H:
 *   HAY_BALE.blades top blades .blade of H long (every other one .short of that), .bladeWide of W at the root, leaning out .lean (rad);
 *   HAY_BALE.hems hem blades .hem of H long, flaring out .flare; straps .strap of H tall at .straps (shares of the barrel down from its top), .proud round it.
 * Self-lit tan cloth (HAY_TAN / HAY_TOP, HAY_GLOW): plain tan greys out under this light.
 * [S] flat planks, not spikes (375; farmer.hay_baler.red.png: the top breaks into a few broad flat hay planks, each about half the shoulders wide,
 * squared off at a slant at the tip, fanning up and out past the head; below the lower strap a flared skirt of wide flat tongues overlapping round
 * the bale and hanging to mid-shin. Not the 339 rings of thin diamond cones, which read as spikes). Each blade is a flat four-sided plank, its
 * section HAY_PLANK.flat of its width deep, narrowing to .tip of its root width at the tip:
 *   top: HAY_BALE.blades planks .bladeWide of W across, .blade of H long (every other one .short of that), leaning out .lean;
 *   skirt: HAY_BALE.hems tongues .hemWide of W across, .hem of H long (every third .75 of that), from .hemAt of H above the bale's foot, leaning .flare.
 */
const HAY_BALE = { knee: 0.12, top: 1.95, bottom: 2.15, deep: 1.45, blades: 7, blade: 0.8, short: 0.7, bladeWide: 0.72, lean: 0.75, hems: 11, hem: 0.75, hemWide: 0.62, hemAt: 0.3, flare: 0.3, strap: 0.09, straps: [0.38, 0.68], proud: 1.05 };
const HAY_PLANK = { flat: 0.14, tip: 0.6, hemTip: 0.3 };
const HAY_TAN = new Color3(0.7, 0.46, 0.22);
const HAY_TOP = new Color3(0.5, 0.32, 0.18);
const HAY_STRAP = new Color3(0.26, 0.16, 0.11);
const HAY_GLOW = 0.2;
/** Dresses the hay baler (spec at HAY_BALE): the bale over his torso, its blade fringe top and bottom and two straps. */
function dressHayBale(scene: Scene, body: ArticulatedBody): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const B = HAY_BALE;
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const H = ext.y * 2 * chest.scaling.y;
  // the man's own frame, in torso space (the torso joint sits on the hip joint): shoulder span, shoulder line, knee line
  const W = Math.abs(body.leftShoulder.position.x - body.rightShoulder.position.x);
  const top = body.neck.position.y;
  const kneeY = body.leftHip.position.y + body.leftKnee.position.y;
  const foot = kneeY - body.leftKnee.position.y * B.knee;
  const tall = top - foot;
  const tan = mf.get("cloth", HAY_TAN, { emissiveIntensity: HAY_GLOW });
  const dark = mf.get("cloth", HAY_TOP, { emissiveIntensity: HAY_GLOW * 0.8 });
  // depth over width of the barrel's section: a round bale, a little shallower than wide
  const deepK = B.deep / B.top;
  const barrel = MeshBuilder.CreateCylinder("hayBarrel", { height: tall, diameterTop: W * B.top, diameterBottom: W * B.bottom, tessellation: 10 }, scene);
  barrel.scaling.z = deepK;
  barrel.position.y = (top + foot) * 0.5;
  barrel.material = tan;
  barrel.convertToFlatShadedMesh();
  barrel.parent = body.torso;
  added.push(barrel);
  // A ring of flat planks round a rim at height y and half-widths rx, rz, each leaning out from upright by `lean` (down when > PI/2): a four-sided
  // frustum turned square to the rim and flattened to HAY_PLANK.flat, narrowing to `tip` of its root width
  const ring = (name: string, n: number, y: number, rx: number, rz: number, long: (i: number) => number, wide: number, lean: number, material: typeof tan, tip: number): void => {
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * (Math.PI * 2) / n;
      const at = new TransformNode(name + "At", scene);
      at.parent = body.torso;
      at.position.set(Math.sin(a) * rx, y, Math.cos(a) * rz);
      at.rotation.y = a;
      const L = long(i);
      const blade = MeshBuilder.CreateCylinder(name, { height: L, diameterTop: wide * Math.SQRT2 * tip, diameterBottom: wide * Math.SQRT2, tessellation: 4 }, scene);
      blade.rotation.y = Math.PI / 4;
      blade.bakeCurrentTransformIntoVertices();
      blade.scaling.z = HAY_PLANK.flat;
      blade.setPivotPoint(new Vector3(0, -L * 0.5, 0));
      blade.position.y = L * 0.5;
      blade.rotation.x = lean + ((i * 37) % 5 - 2) * 0.05;
      blade.material = material;
      blade.convertToFlatShadedMesh();
      blade.parent = at;
      added.push(blade);
    }
  };
  // the top fringe, darker, standing up past the head (the blades over the shoulders the longest)
  ring("hayBlade", B.blades, top - H * 0.08, W * B.top * 0.46, W * B.top * 0.46 * deepK, (i) => H * B.blade * (i % 2 ? B.short : 1), W * B.bladeWide, B.lean, dark, HAY_PLANK.tip);
  // the skirt below the lower strap: wide flat tongues overlapping round the bale, flaring out and hanging to mid-shin
  ring("hayHem", B.hems, foot + H * B.hemAt, W * B.bottom * 0.47, W * B.bottom * 0.47 * deepK, (i) => H * B.hem * (i % 3 === 1 ? 0.75 : 1), W * B.hemWide, Math.PI - B.flare, tan, HAY_PLANK.hemTip);
  // two dark straps round its middle
  for (const share of B.straps) {
    const y = top - tall * share;
    const k = share;
    const across = W * (B.top + (B.bottom - B.top) * k) * B.proud;
    const strap = MeshBuilder.CreateCylinder("hayStrap", { height: H * B.strap, diameter: across, tessellation: 10 }, scene);
    strap.scaling.z = deepK;
    strap.position.y = y;
    strap.material = mf.getCloth(HAY_STRAP);
    strap.convertToFlatShadedMesh();
    strap.parent = body.torso;
    added.push(strap);
  }
  return added;
}

/** Dresses the halberdier (spec at HALBERD_DRESS): cream half-tabard, rolled brown sleeves, dark gauntlets, belt. */
function dressHalberd(scene: Scene, body: ArticulatedBody): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const D_ = HALBERD_DRESS;
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const waist = chest.position.y - H * 0.5;
  const side = Math.sign(body.rightShoulder.position.x) || 1;
  const cream = mf.get("cloth", HALBERD_TAN, { emissiveIntensity: HALBERD_TAN_GLOW });
  const tabW = W * D_.tabard;
  // Tabard over the chest, on the weapon side, from the shoulder to the waist
  const tabard = MeshBuilder.CreateBox("halberdTabard", { width: tabW, height: H * 0.96, depth: D * D_.wrap }, scene);
  tabard.position.set(side * (W * 0.5 - tabW * 0.5 + W * 0.03), chest.position.y - H * 0.02, 0);
  tabard.material = cream;
  tabard.parent = body.torso;
  added.push(tabard);
  // and its two flaps hanging below the belt, front and back, a little splayed
  for (const face of [1, -1]) {
    const flap = MeshBuilder.CreateBox("halberdTabardFlap", { width: tabW * 0.95, height: H * D_.skirt, depth: D * 0.07 }, scene);
    flap.setPivotPoint(new Vector3(0, H * D_.skirt * 0.5, 0));
    flap.position.set(side * (W * 0.5 - tabW * 0.5 + W * 0.03), waist - H * D_.skirt * 0.5, face * D * (D_.wrap * 0.5 - 0.04));
    flap.rotation.x = face * 0.12;
    flap.material = cream;
    flap.parent = body.torso;
    added.push(flap);
  }
  // Belt round the waist, standing proud over the tabard, a squared buckle on its front
  const B = HALBERD_BELT_FIT;
  const belt = MeshBuilder.CreateCylinder("halberdBelt", { height: H * B.tall, diameter: 1, tessellation: 8 }, scene);
  belt.scaling.x = W * B.proud;
  belt.scaling.z = D * D_.wrap * B.proud;
  belt.position.set(0, waist + H * B.tall * 0.5, 0);
  belt.material = mf.getCloth(HALBERD_BELT);
  belt.convertToFlatShadedMesh();
  belt.parent = body.torso;
  added.push(belt);
  const buckle = MeshBuilder.CreateBox("halberdBuckle", { width: W * B.buckle, height: H * B.tall * 1.25, depth: D * 0.08 }, scene);
  buckle.position.set(0, waist + H * B.tall * 0.5, D * D_.wrap * B.proud * 0.5 + D * 0.02);
  buckle.material = mf.get("cloth", HALBERD_BUCKLE, { emissiveIntensity: 0.15 });
  buckle.parent = body.torso;
  added.push(buckle);
  const hole = MeshBuilder.CreateBox("halberdBuckleHole", { width: W * B.buckle * 0.55, height: H * B.tall * 0.7, depth: D * 0.09 }, scene);
  hole.position.copyFrom(buckle.position);
  hole.position.z += D * 0.005;
  hole.material = mf.getCloth(HALBERD_BELT);
  hole.parent = body.torso;
  added.push(hole);
  // Sleeves: brown, rolled; gauntlets dark with a flared cuff
  const sleeve = mf.getCloth(HALBERD_SLEEVE);
  const quiltLight = mf.get("cloth", HALBERD_QUILT.light, { emissiveIntensity: HALBERD_QUILT.glow });
  const quiltDark = mf.get("cloth", HALBERD_QUILT.dark, { emissiveIntensity: HALBERD_QUILT.glow });
  const steel = mf.getMetal(HALBERD_GAUNTLET, 0.6);
  for (const arm of [body.leftUpperArm, body.rightUpperArm, body.leftLowerArm, body.rightLowerArm]) {
    arm.material = sleeve;
    const e = arm.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2;
    const long = e.y * 2;
    const lower = arm === body.leftLowerArm || arm === body.rightLowerArm;
    // the quilted sleeve (370, HALBERD_QUILT): puffed bands packed edge to edge down the arm, light and dark rust by turns; on the forearm they stop
    // where the gauntlet's cuff starts
    const Q = HALBERD_QUILT;
    const span = lower ? 1 - Q.cuffLong : 1;
    const count = lower ? Q.lower : Q.upper;
    const step = (long * span) / count;
    for (let i = 0; i < count; i++) {
      const puff = MeshBuilder.CreateSphere("halberdQuilt", { diameterX: girth * Q.swell, diameterY: step * Q.tall, diameterZ: girth * Q.swell, segments: 3 }, scene);
      puff.position.y = long * 0.5 - step * (i + 0.5);
      puff.rotation.y = (i % 2) * 0.4;
      puff.material = i % 2 ? quiltDark : quiltLight;
      puff.convertToFlatShadedMesh();
      puff.parent = arm;
      added.push(puff);
    }
    if (lower) {
      const cuff = MeshBuilder.CreateCylinder("halberdCuff", { height: long * Q.cuffLong, diameterTop: girth * Q.cuffFlare, diameterBottom: girth * 1.05, tessellation: 7 }, scene);
      cuff.position.y = -long * 0.5 + long * Q.cuffLong * 0.5;
      cuff.material = steel;
      cuff.convertToFlatShadedMesh();
      cuff.parent = arm;
      added.push(cuff);
    }
  }
  for (const hand of [body.leftHand, body.rightHand]) {
    for (const m of hand.getChildMeshes(true)) if (/_[lr]HandM$/.test(m.name)) m.material = steel;
  }
  return added;
}

/*
 * [S] fencer's doublet and breeches (334; renaissance.fencer.red.png: a team doublet over the chest with a cream band round the top of each sleeve under a
 * short team shoulder wing, a ring of short team tabs below the waist; puffed knee breeches paned in upright stripes, team and cream by turns). Sizes are
 * shares of the chest (W, H, D) and of each limb mesh's own girth and length.
 *   doublet FENCER_DRESS.doublet of the chest round it; wings, bands, belt and tabs are renaissanceDress FENCER_TRIM (373); the breeches are the thigh
 *   rolls (FENCER_ROLL, 337).
 */
const FENCER_DRESS = { doublet: 1.08 };
const FENCER_CREAM = new Color3(0.8, 0.56, 0.28);
const FENCER_GLOW = 0.3;
/*
 * [S] thigh rolls (337; renaissance.fencer.red.png: each thigh in its own short puffed roll, round and fat, from the hip down about two thirds of the
 * thigh, paned in upright panes team and tan by turns, a pane as wide as the gap beside it; the plain team thigh shows below it to the knee; the two
 * rolls stand apart, not one skirt). Each roll is FENCER_ROLL.panes flat-faced pane slices of a lathe, the slices team and self-lit tan by turns:
 *   FENCER_ROLL.long of the thigh long from the hip; .swell of the thigh's girth across at its middle, .end of it at top and foot. The thighs stand
 *   close, so a roll that would cross .apart of the half-gap between the hips is pushed out sideways by the overlap: the rolls swell out over the
 *   hips, never into each other.
 */
// 374 (critic 373: the tabs had to flare 2x to clear rolls swelling from the hip): each roll starts .drop of the thigh long below the hip, so the
// waist tabs hang near-straight over its top (renaissanceDress FENCER_TRIM hip)
const FENCER_ROLL = { panes: 8, long: 0.68, swell: 2.1, end: 1.3, apart: 0.9, drop: 0.24 };
// [S] boots (336; renaissance.fencer.blue.png: brown knee-high boots, a wide cuff turned down under the knee): shaft .shaft of the shin's girth at its
// top, cuff .cuff of it at its rim, .cuffLong of the shin long
const FENCER_BOOTS = { shaft: 1.3, cuff: 1.85, cuffLong: 0.36 };
const FENCER_BOOT = new Color3(0.42, 0.17, 0.12);
/** Dresses the fencer (spec at FENCER_DRESS): team doublet with cream shoulder bands and waist tabs, paned team-and-cream puffed breeches. */
function dressFencer(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const F = FENCER_DRESS;
  const team = mf.getCloth(teamColor.scale(0.82));
  const cream = mf.get("cloth", FENCER_CREAM, { emissiveIntensity: FENCER_GLOW });
  const put = (m: Mesh, mat: Material, parent: TransformNode): Mesh => {
    m.material = mat;
    m.convertToFlatShadedMesh();
    m.parent = parent;
    added.push(m);
    return m;
  };
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const waist = chest.position.y - H * 0.5;
  const doublet = put(MeshBuilder.CreateBox("fencerDoublet", { width: W * F.doublet, height: H * 0.9, depth: D * F.doublet }, scene), team, body.torso);
  doublet.position.set(0, chest.position.y - H * 0.04, 0);
  // rolled shoulder wings with tan bands, a dark belt and a flared skirt of tabs (373, renaissanceDress FENCER_TRIM)
  added.push(...fencerTrim(scene, body, teamColor, { W: W * F.doublet, H, D: D * F.doublet, waist }));
  // a puffed roll round each thigh, paned team and tan by turns (FENCER_ROLL)
  const R = FENCER_ROLL;
  const hipsApart = Math.abs(body.leftHip.position.x - body.rightHip.position.x);
  for (const [leg, hipJoint] of [[body.leftUpperLeg, body.leftHip], [body.rightUpperLeg, body.rightHip]] as const) {
    const e = leg.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2 * R.long;
    const swell = girth * R.swell / 2;
    const end = girth * R.end / 2;
    const outward = Math.max(0, swell - hipsApart * 0.5 * R.apart) * Math.sign(hipJoint.position.x || 1);
    // the roll's side in profile: tucked in at hip and foot, round and full at the middle
    const shape = [
      new Vector3(end, -long / 2, 0), new Vector3(swell * 0.9, -long * 0.28, 0), new Vector3(swell, 0, 0),
      new Vector3(swell * 0.92, long * 0.28, 0), new Vector3(end, long / 2, 0),
    ];
    for (let i = 0; i < R.panes; i++) {
      const pane = put(MeshBuilder.CreateLathe("fencerRollPane", { shape, arc: 1 / R.panes, tessellation: 1, sideOrientation: Mesh.DOUBLESIDE }, scene), i % 2 ? team : cream, leg);
      pane.rotation.y = (i / R.panes) * Math.PI * 2 + Math.PI / R.panes;
      pane.position.set(outward, e.y - e.y * 2 * R.drop - long / 2, 0);
    }
  }
  // knee-high brown boots: the shaft over the shin, a wide cuff turned down at its top under the knee, brown feet
  const boot = mf.getCloth(FENCER_BOOT);
  const bootCuff = mf.getCloth(FENCER_BOOT.scale(1.12));
  for (const shin of [body.leftLowerLeg, body.rightLowerLeg]) {
    shin.material = boot;
    const e = shin.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2;
    const shaft = put(MeshBuilder.CreateCylinder("fencerBootShaft", { height: long * 0.75, diameterTop: girth * FENCER_BOOTS.shaft, diameterBottom: girth * 1.1, tessellation: 7 }, scene), boot, shin);
    shaft.position.y = -long * 0.5 + long * 0.375;
    const cuff = put(MeshBuilder.CreateCylinder("fencerBootCuff", { height: long * FENCER_BOOTS.cuffLong, diameterTop: girth * FENCER_BOOTS.cuff, diameterBottom: girth * FENCER_BOOTS.shaft * 1.04, tessellation: 7 }, scene), bootCuff, shin);
    cuff.position.y = long * 0.5 - long * FENCER_BOOTS.cuffLong * 0.5 - long * 0.02;
  }
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = boot;
  }
  return added;
}

/*
 * [S] musketeer's vest and blouse (335; renaissance.musketeer.red.png, card Appearance "a chestplate, a blouse, ruffled pants, boots"): a team vest over
 * the chest, standing off it, with short team wings over the shoulders; the arms in cream blouse sleeves, puffed over the upper arm; a cream collar laid
 * flat round the neck's foot; puffy team knee breeches swelling out to the knee and gathered there in a dark band; team stockings banded dark twice down
 * the shin; tan shoes. Cream is self-lit (MUSKETEER_GLOW) so it stays cream and does not grey out. Sizes are shares of the chest (W, H, D), of each
 * limb's girth and length, and of the head's height.
 *   vest MUSKETEER_DRESS.vest of the chest round it; wings .wing of the arm's girth; sleeve puff .puff of the arm's girth; collar .collar heads across;
 *   breeches .breech of the thigh's girth at the top swelling to .knee at the knee. The hose below is renaissanceDress MUSKETEER_HOSE (371).
 */
const MUSKETEER_DRESS = { vest: 1.1, wing: 1.5, puff: 1.4, collar: 1.25, breech: 1.3, knee: 1.65 };
const MUSKETEER_CREAM = new Color3(0.8, 0.6, 0.36);
const MUSKETEER_GLOW = 0.15;
/*
 * [S] vest hem (337; renaissance.musketeer.red.png: the team vest stops at the waist in a short skirt flaring out over the hips, a dark belt line at
 * its top, and the breeches below it a deeper, duller team). Shares of the chest (W, D, H):
 *   vest MUSKETEER_VEST.shade of the team; hem skirt .hem of H deep, .flare of the vest round at its foot; belt .belt of H deep, .beltOut of the vest
 *   round; breeches and thighs .breech of the team.
 */
const MUSKETEER_VEST = { shade: 0.95, hem: 0.2, flare: 1.28, belt: 0.07, beltOut: 1.06, breech: 0.6 };
/*
 * [S] falling collar (370; renaissance.musketeer.red.png, .jpg: a broad pale tan collar turned down over the top of the team breastplate, from the neck
 * out to near the shoulders, two points down the front). Not the 335 flat cream disc at the neck's foot, which the head hid. Shares of the chest (W, H,
 * D): an eight-sided cape .tall of H tall from .neck of W across at the neck to .out of W at its foot, .deep of D front to back, its foot .over of its
 * height down over the vest's top edge; two front tabs from under its front foot, .tab of H long, .tabWide of W across at the top, .tabAt of W either side of the middle, splayed
 * .splay out at the foot. Matte pale tan .color self-lit .glow.
 */
const MUSKETEER_COLLAR = { tall: 0.17, neck: 0.75, out: 1.55, deep: 1.7, over: 0.1, tab: 0.3, tabWide: 0.34, tabAt: 0.13, splay: 0.3, color: new Color3(0.86, 0.74, 0.55), glow: 0.22 };
/** Dresses the musketeer (spec at MUSKETEER_DRESS): team vest, cream blouse sleeves and collar, puffy team breeches, banded stockings, tan shoes. */
function dressMusketeer(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const M = MUSKETEER_DRESS;
  const V = MUSKETEER_VEST;
  const team = mf.getCloth(teamColor.scale(0.82));
  const vestCloth = mf.getCloth(teamColor.scale(V.shade));
  const breechCloth = mf.getCloth(teamColor.scale(V.breech));
  const deep = mf.getCloth(teamColor.scale(0.4));
  const cream = mf.get("cloth", MUSKETEER_CREAM, { emissiveIntensity: MUSKETEER_GLOW });
  const put = (m: Mesh, mat: Material, parent: TransformNode): Mesh => {
    m.material = mat;
    m.convertToFlatShadedMesh();
    m.parent = parent;
    added.push(m);
    return m;
  };
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const headSize = body.headMesh.getBoundingInfo().boundingBox.extendSize.y * 2;
  // the vest over the chest, and the collar laid flat round the neck's foot
  const vest = put(MeshBuilder.CreateBox("musketeerVest", { width: W * M.vest, height: H * 0.92, depth: D * M.vest }, scene), vestCloth, body.torso);
  vest.position.set(0, chest.position.y - H * 0.03, 0);
  // the vest's foot at the waist: a dark belt line, and under it a short skirt flaring out over the hips all round (MUSKETEER_VEST)
  const vestFoot = vest.position.y - H * 0.46;
  const round = (W * M.vest) * Math.SQRT2;
  const hem = put(MeshBuilder.CreateCylinder("musketeerVestHem", { height: H * V.hem, diameterTop: round * 0.98, diameterBottom: round * V.flare, tessellation: 8 }, scene), vestCloth, body.torso);
  hem.rotation.y = Math.PI / 8;
  hem.scaling.z = D / W;
  hem.position.y = vestFoot - H * V.hem * 0.45;
  const belt = put(MeshBuilder.CreateCylinder("musketeerBelt", { height: H * V.belt, diameter: round * V.beltOut, tessellation: 8 }, scene), deep, body.torso);
  belt.rotation.y = Math.PI / 8;
  belt.scaling.z = D / W;
  belt.position.y = vestFoot + H * V.belt * 0.3;
  // the falling collar (370, MUSKETEER_COLLAR): a pale tan cape sloping from the neck out over the vest's top edge, two pointed tabs down the front
  const C = MUSKETEER_COLLAR;
  const collarCloth = mf.get("cloth", C.color, { emissiveIntensity: C.glow });
  const vestTop = vest.position.y + H * 0.46;
  const cape = put(MeshBuilder.CreateCylinder("musketeerCollar", { height: H * C.tall, diameterTop: W * C.neck, diameterBottom: W * C.out, tessellation: 8, cap: Mesh.CAP_START }, scene), collarCloth, body.torso);
  cape.rotation.y = Math.PI / 8;
  cape.scaling.z = (D * C.deep) / (W * C.out);
  cape.position.set(0, vestTop + H * C.tall * (0.5 - C.over), D * 0.03);
  for (const side of [-1, 1]) {
    const tab = put(MeshBuilder.CreateCylinder("musketeerCollarTab", { height: H * C.tab, diameterTop: W * C.tabWide, diameterBottom: 0, tessellation: 4 }, scene), collarCloth, body.torso);
    tab.scaling.z = 0.22;
    tab.rotation.z = side * C.splay;
    // hung from under the cape's front foot, down the breastplate
    tab.position.set(side * W * C.tabAt, vestTop - H * C.tall * C.over - H * C.tab * 0.4, D * M.vest * 0.5 + D * 0.04);
  }
  // blouse sleeves, puffed over the upper arm, under a team wing at the shoulder
  for (const arm of [body.leftUpperArm, body.rightUpperArm, body.leftLowerArm, body.rightLowerArm]) {
    arm.material = cream;
  }
  for (const arm of [body.leftUpperArm, body.rightUpperArm]) {
    const e = arm.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2;
    const puff = put(MeshBuilder.CreateCylinder("musketeerPuff", { height: long * 0.6, diameterTop: girth * M.puff * 0.9, diameterBottom: girth * M.puff, tessellation: 7 }, scene), cream, arm);
    puff.position.y = -long * 0.08;
    const wing = put(MeshBuilder.CreateCylinder("musketeerWing", { height: long * 0.18, diameter: girth * M.wing, tessellation: 7 }, scene), team, arm);
    wing.position.y = long * 0.5 - long * 0.1;
  }
  // puffy breeches swelling to the knee and gathered there, over team thighs
  for (const leg of [body.leftUpperLeg, body.rightUpperLeg]) {
    leg.material = breechCloth;
    const e = leg.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2;
    const breech = put(MeshBuilder.CreateCylinder("musketeerBreech", { height: long * 0.85, diameterTop: girth * M.breech, diameterBottom: girth * M.knee, tessellation: 8 }, scene), breechCloth, leg);
    breech.position.y = long * 0.5 - long * 0.45;
    const band = put(MeshBuilder.CreateCylinder("musketeerKneeBand", { height: long * 0.1, diameter: girth * M.knee * 0.86, tessellation: 8 }, scene), deep, leg);
    band.position.y = -long * 0.5 + long * 0.04;
  }
  // the hose below the knee band: garter and bow, tan sock tops, orange shoes (371, renaissanceDress musketeerHose)
  added.push(...musketeerHose(scene, body, teamColor));
  return added;
}

/*
 * [S] halfling's shorts (342; farmer.halfling.red.png, card Appearance "a pair of dark team-colored shorts"): dark team shorts from the waist over the
 * hips and down each thigh past the knee, a little flared at the hem (the jacket, vest, shirt and buckled belt are farmerDress HALFLING_COAT, 376). Shares
 * of the chest (W, H, D) and of the thigh: seat HALFLING_SHORTS.seat round the chest and .seatTall of H tall; leg .leg of the thigh's girth, .flare more
 * at the hem, .long of the thigh long. Team shade .dark, self-lit .glow so it reads dark team, not black.
 * [S] 400 the hem to just below the knee (critic 399 a.5: the bare shin read about twice the shorts): the thigh tube runs .long (to the knee) and a hem
 * tube hangs off each shin's top, .hemLift of the shin above its knee and .hemLong of the shin long, .hemFlare wider at its foot, with the turned cuff
 * .cuff of the shin tall and .cuffOut proud at the hem's lip. So the shorts read knee-length and the bare shin under them about the shorts' own length.
 */
// 383 [S]: the cuff a step proud and lighter, team x .cuffShade, and the foot fur sits low on the foot (HALFLING_FEET clumpTall, rise), so the bare
// shin shows between them (critic 379: shins barely visible above the hairy feet)
// [S] 402 the shorts cloth is its own UNLIT cut (critic 400/401 a.4: "still light team blue, near the jacket's"; farmer.halfling.blue.png: dark slate
// team shorts, clearly darker than the jacket): HALFLING_SHORTS_CLOTH.dark of the team colour as an unlit plate with emissive = colour, out of the
// glow (LESSONS: ACES lifts a lit mid value toward pale, an unlit plate keeps a deep value - the palette's right wall, blue x .14: at x .3 the idle's
// bloom still lifted them to the jacket's blue, 402.7). The turned cuff keeps its lit lighter cloth.
const HALFLING_SHORTS = {
  seat: 1.04, seatTall: 0.3, leg: 1.3, flare: 1.12, long: 0.99, dark: 0.45, glow: 0.14,
  hemLift: 0.03, hemLong: 0.22, hemWide: 0.98, hemFlare: 1.05, cuff: 0.06, cuffOut: 1.1, cuffShade: 0.62,
};
const HALFLING_SHORTS_CLOTH = { dark: 0.14 };
/*
 * [S] potionseller's hosen and boots (345; farmer.potion_seller.red.png, card Appearance "a pair of dark team-colored hosen along with a pair of brown
 * boots"): both legs in dark team hosen from the hip to the ankle; over the lower shin a brown boot shaft standing a little off the leg, its top turned
 * down in a fatter flared cuff with a dark band under its lip; the foot is the brown boot. Shares of the shin's girth and length: shaft POTION_BOOT.shaft
 * round it and .long of the shin long; cuff .cuff round at its lip, .cuffTall long; band .band long. Hosen team shade .dark; all self-lit (.glow) so
 * brown and dark team do not go black in the shade.
 */
const POTION_BOOT = { shaft: 1.24, long: 0.46, cuff: 1.62, cuffTall: 0.16, band: 0.035, dark: 0.42, glow: 0.18 };
const POTION_BOOT_BROWN = new Color3(0.52, 0.3, 0.2);
const POTION_BOOT_BAND = new Color3(0.26, 0.14, 0.1);
/** Dresses the potionseller's legs (spec at POTION_BOOT): dark team hosen, brown boots with flared cuffs. */
function dressPotionSellerLegs(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const B = POTION_BOOT;
  const hosen = mf.get("cloth", teamColor.scale(B.dark), { emissiveIntensity: B.glow });
  const boot = mf.get("cloth", POTION_BOOT_BROWN, { emissiveIntensity: B.glow });
  const band = mf.get("cloth", POTION_BOOT_BAND, { emissiveIntensity: 0.12 });
  const put = (m: Mesh, mt: Material, parent: TransformNode): Mesh => {
    m.material = mt;
    m.convertToFlatShadedMesh();
    m.parent = parent;
    added.push(m);
    return m;
  };
  for (const thigh of [body.leftUpperLeg, body.rightUpperLeg]) thigh.material = hosen;
  for (const shin of [body.leftLowerLeg, body.rightLowerLeg]) {
    shin.material = hosen;
    const e = shin.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2;
    const foot = -long * 0.5;
    const shaftTall = long * B.long;
    const shaft = put(MeshBuilder.CreateCylinder("potionBootShaft", { height: shaftTall, diameterTop: girth * B.shaft, diameterBottom: girth * B.shaft * 1.04, tessellation: 7 }, scene), boot, shin);
    shaft.position.y = foot + shaftTall * 0.5 - long * 0.02;
    const top = foot + shaftTall - long * 0.02;
    const cuff = put(MeshBuilder.CreateCylinder("potionBootCuff", { height: long * B.cuffTall, diameterTop: girth * B.cuff, diameterBottom: girth * B.shaft * 1.08, tessellation: 7 }, scene), boot, shin);
    cuff.position.y = top + long * B.cuffTall * 0.5 - long * 0.03;
    const lip = put(MeshBuilder.CreateCylinder("potionBootBand", { height: long * B.band, diameter: girth * B.shaft * 1.12, tessellation: 7 }, scene), band, shin);
    lip.position.y = top - long * 0.04;
  }
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = boot;
  }
  return added;
}

/*
 * [S] scarecrow's clothes (346; farmer.scarecrow.red.png, card Appearance "a team-colored long sleeves shirt that has a patch on it, along with hay
 * sticking out of their cuffs ... a pair of brown pants, with two patches, and are suspended with two straps on either side by a team-colored button
 * ... brown shoes tightened with rope and hay sticking out"): shirt and sleeves plain team cloth; pelvis and both legs brown trousers; two brown
 * suspender straps from the shoulders down the chest and back to the waistband, a team button at each strap's front foot; a team patch on the right
 * thigh and the left shin, a darker team patch on the shirt; a fan of straw tufts out of each sleeve end and each trouser end; brown shoes with a
 * rope tie. Shares (of the chest W/H/D or the limb's girth/length): straps SCARECROW_DRESS.strap of W wide, .apart of W apart; button .button of W;
 * patch .patch of the limb girth; tufts .tufts per cuff, .tuft of the limb long, splayed .splay rad. Brown and straw self-lit (.glow).
 */
const SCARECROW_DRESS = { strap: 0.13, apart: 0.46, button: 0.14, patch: 0.85, tufts: 7, tuft: 0.3, splay: 0.6, glow: 0.22 };
const SCARECROW_BROWN = new Color3(0.5, 0.31, 0.2);
const SCARECROW_STRAP = new Color3(0.42, 0.25, 0.16);
const SCARECROW_STRAW = new Color3(0.86, 0.68, 0.3);
const SCARECROW_ROPE = new Color3(0.72, 0.58, 0.36);
/** Dresses the scarecrow (spec at SCARECROW_DRESS). */
function dressScarecrow(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const C = SCARECROW_DRESS;
  const shirt = mf.get("cloth", teamColor, { emissiveIntensity: 0.12 });
  const brown = mf.get("cloth", SCARECROW_BROWN, { emissiveIntensity: C.glow });
  const strapMat = mf.get("cloth", SCARECROW_STRAP, { emissiveIntensity: C.glow });
  const straw = mf.get("cloth", SCARECROW_STRAW, { emissiveIntensity: 0.28 });
  const rope = mf.get("cloth", SCARECROW_ROPE, { emissiveIntensity: 0.25 });
  const patchMat = mf.get("cloth", Color3.Lerp(teamColor, new Color3(1, 1, 1), 0.2), { emissiveIntensity: 0.14 });
  const shirtPatch = mf.get("cloth", teamColor.scale(0.62), { emissiveIntensity: 0.14 });
  const put = (m: Mesh, mt: Material, parent: TransformNode): Mesh => {
    m.material = mt;
    m.convertToFlatShadedMesh();
    m.parent = parent;
    added.push(m);
    return m;
  };
  // the body's own cloth: trousers from the waist down, the shirt above
  const legs = [body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg];
  for (const mesh of body.root.getChildMeshes(false)) {
    if (mesh.material !== body.bodyMaterial) continue;
    mesh.material = /_pelvis$/.test(mesh.name) || legs.includes(mesh as Mesh) ? brown : shirt;
  }
  for (const leg of legs) leg.material = brown;
  // suspenders: a strap down the front and the back of each side of the chest, a team button at each front foot
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const face = D * 0.5 + D * 0.03;
  for (const side of [-1, 1]) {
    for (const front of [1, -1]) {
      const strap = put(MeshBuilder.CreateBox("scarecrowStrap", { width: W * C.strap, height: H * 1.02, depth: D * 0.05 }, scene), strapMat, body.torso);
      strap.position.set(side * W * C.apart * 0.5, chest.position.y, front * face);
    }
    const button = put(MeshBuilder.CreateCylinder("scarecrowButton", { height: D * 0.07, diameter: W * C.button, tessellation: 8 }, scene), shirt, body.torso);
    button.rotation.x = Math.PI / 2;
    button.position.set(side * W * C.apart * 0.5, chest.position.y - H * 0.42, face + D * 0.03);
  }
  // a darker team patch on the shirt, off the left strap
  const sp = put(MeshBuilder.CreateBox("scarecrowShirtPatch", { width: W * 0.2, height: H * 0.18, depth: D * 0.03 }, scene), shirtPatch, body.torso);
  sp.position.set(W * 0.08, chest.position.y + H * 0.05, face);
  sp.rotation.z = 0.25;
  // two team patches on the trousers: the right thigh and the left shin, on the front
  for (const leg of [body.rightUpperLeg, body.leftLowerLeg]) {
    const e = leg.getBoundingInfo().boundingBox.extendSize;
    const g = Math.max(e.x, e.z) * 2;
    const patch = put(MeshBuilder.CreateBox("scarecrowPatch", { width: g * C.patch * 0.5, height: g * C.patch * 0.5, depth: g * 0.05 }, scene), patchMat, leg);
    patch.position.set(0, e.y * 0.1, e.z + g * 0.02);
    patch.rotation.z = 0.35;
  }
  // straw out of each sleeve end and each trouser end, fanned outward round the limb's foot
  const tufts = (limb: Mesh): void => {
    const e = limb.getBoundingInfo().boundingBox.extendSize;
    const g = Math.max(e.x, e.z), long = e.y * 2;
    for (let i = 0; i < C.tufts; i++) {
      const a = (i / C.tufts) * Math.PI * 2;
      const pivot = new TransformNode("scarecrowStrawPivot", scene);
      pivot.parent = limb;
      pivot.position.set(Math.cos(a) * g * 0.7, -e.y * 0.92, Math.sin(a) * g * 0.7);
      pivot.rotation.set(-Math.sin(a) * C.splay, 0, Math.cos(a) * C.splay);
      const len = long * C.tuft * (0.8 + 0.4 * ((i * 37) % 7) / 7);
      const tuft = put(MeshBuilder.CreateCylinder("scarecrowStraw", { height: len, diameterTop: 0, diameterBottom: g * 0.28, tessellation: 4 }, scene), straw, pivot);
      tuft.rotation.x = Math.PI;
      tuft.position.y = -len * 0.5;
    }
  };
  for (const limb of [body.leftLowerArm, body.rightLowerArm, body.leftLowerLeg, body.rightLowerLeg]) tufts(limb);
  // brown shoes tied with a rope round the ankle
  for (const shin of [body.leftLowerLeg, body.rightLowerLeg]) {
    const e = shin.getBoundingInfo().boundingBox.extendSize;
    const tie = put(MeshBuilder.CreateTorus("scarecrowRope", { diameter: Math.max(e.x, e.z) * 2.2, thickness: Math.max(e.x, e.z) * 0.22, tessellation: 10 }, scene), rope, shin);
    tie.position.y = -e.y * 0.8;
  }
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = brown;
  }
  return added;
}

/** Dresses the halfling below the jacket (spec at HALFLING_SHORTS, HALFLING_FEET): dark team shorts, hairy feet. */
function dressHalfling(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const put = (m: Mesh, mat: Material): Mesh => {
    m.material = mat;
    m.convertToFlatShadedMesh();
    m.parent = body.torso;
    added.push(m);
    return m;
  };
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  // the jacket, vest, shirt V and buckled belt are farmerDress halflingJacket since 376 (HALFLING_COAT)
  // [S] dark team knee shorts (342; spec at HALFLING_SHORTS)
  const S = HALFLING_SHORTS;
  // [S] 402 dark team shorts as an unlit plate (spec at HALFLING_SHORTS_CLOTH); the 342-401 lit cloth (team x .dark, .glow) read near the jacket
  const shortsDark = teamColor.scale(HALFLING_SHORTS_CLOTH.dark);
  const shortsCloth = mf.get("unlit", shortsDark, { emissive: shortsDark });
  const cuffCloth = mf.get("cloth", teamColor.scale(S.cuffShade), { emissiveIntensity: S.glow });
  const waist = chest.position.y - H * 0.5;
  // the seat of the shorts under the jacket's hem, from the waist down over the hips
  const seat = put(MeshBuilder.CreateBox("halflingShortsSeat", { width: W * S.seat, height: H * S.seatTall, depth: D * S.seat }, scene), shortsCloth);
  seat.position.set(0, waist - H * S.seatTall * 0.5 + H * 0.06, 0);
  // a short flared leg of the shorts down each thigh to the knee
  let hemGirth = 0;
  for (const leg of [body.leftUpperLeg, body.rightUpperLeg]) {
    leg.material = shortsCloth;
    const e = leg.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2;
    const tube = MeshBuilder.CreateCylinder("halflingShortsLeg", { height: long * S.long, diameterTop: girth * S.leg * 0.94, diameterBottom: girth * S.leg * S.flare, tessellation: 8 }, scene);
    tube.material = shortsCloth;
    tube.convertToFlatShadedMesh();
    tube.parent = leg;
    tube.position.y = long * 0.5 - long * S.long * 0.5;
    added.push(tube);
    hemGirth = Math.max(hemGirth, girth * S.leg * S.flare);
  }
  // [S] 400 the hem below the knee: a tube off each shin's top carrying the turned cuff at its lip (spec at HALFLING_SHORTS)
  for (const shin of [body.leftLowerLeg, body.rightLowerLeg]) {
    const e = shin.getBoundingInfo().boundingBox.extendSize;
    const long = e.y * 2;
    const top = long * 0.5 + long * S.hemLift, tall = long * S.hemLong;
    const tube = MeshBuilder.CreateCylinder("halflingShortsHem", {
      height: tall, diameterTop: hemGirth * S.hemWide, diameterBottom: hemGirth * S.hemFlare, tessellation: 8,
    }, scene);
    tube.material = shortsCloth;
    tube.convertToFlatShadedMesh();
    tube.parent = shin;
    tube.position.y = top - tall * 0.5;
    added.push(tube);
    const cuff = MeshBuilder.CreateCylinder("halflingShortsCuff", {
      height: long * S.cuff, diameter: hemGirth * S.hemFlare * S.cuffOut, tessellation: 8,
    }, scene);
    cuff.material = cuffCloth;
    cuff.convertToFlatShadedMesh();
    cuff.parent = shin;
    cuff.position.y = top - tall - long * S.cuff * 0.5;
    added.push(cuff);
  }
  // [S] 389 his hairy feet: a compact dark tuft on top of each foot (farmerDress HALFLING_TUFT; the 343 splayed clump HALFLING_FEET retired)
  added.push(...halflingFootFur(scene, body));
  // the unlit shorts sit out of the glow layer, so the bloom does not lift their dark team value (402)
  const glow = scene.getGlowLayerByName("glow");
  for (const m of [...added, body.leftUpperLeg, body.rightUpperLeg]) if (m.material === shortsCloth) glow?.addExcludedMesh(m);
  return added;
}

/*
 * [S] harvester's snath pegs (342; farmer.harvester.red.png: two short peg handles stand off the snath, one under each fist). Shares of the snath's length L
 * from its middle: the lower peg SNATH_PEG.low (the weapon fist's, which sits SCYTHE_GRIP below the middle), the upper .high; each .long of L long and
 * .thick across, standing out square to the snath. The upper is named "snathPeg", the POLE_GRIP mark that puts his off fist on the snath (_twoHandPole).
 * [S] rooted (343; farmer.harvester.red.png: the pegs grow out of a red-brown snath under a grey blade): the snath bows away from the blade (the prop's
 * SCYTHE_BOW), so each peg's root is set on the bow's own line at its height, sunk SNATH_PEG.sink of its length into the pole, not on the straight chord a
 * hand-width off it. His snath is red-brown SNATH_WOOD, his blade, heel and collar a mid grey SNATH_STEEL (the reaper's scythe keeps its own).
 * [S] plain snath (344; farmer.harvester.red.png: no rings on the pole, only the two pegs): the shared scythe's grip-wrap hoops ride the straight chord,
 * a hand-width off his bowed snath, so they hang beside it as loose rings; his are taken off, and the pegs are the only grips.
 */
const SNATH_PEG = { low: -0.15, high: 0.15, long: 0.09, thick: 0.03, sink: 0.2 };
const SNATH_WOOD = new Color3(0.5, 0.24, 0.17);
const SNATH_STEEL = new Color3(0.5, 0.51, 0.53);
/** Adds the two peg handles to the harvester's scythe (spec at SNATH_PEG). */
function addSnathPegs(scene: Scene, body: ArticulatedBody): Mesh[] {
  const carry = body.rightHand.getChildren().find((n) => n.name === "scytheCarry");
  const snath = carry?.getChildren().find((n): n is Mesh => n instanceof Mesh && n.name === "shaft");
  if (!snath) return [];
  const box = snath.getBoundingInfo().boundingBox;
  const L = box.extendSize.y * 2;
  // the bow: the snath's line runs z = bow * (1 - 4 t^2) at t of its length from the middle (its ends on z 0), the pole's radius round it
  const bow = box.maximum.z - box.extendSize.x;
  const wood = getMaterialFactory().get("wood", SNATH_WOOD, { emissiveIntensity: 0.18 });
  const steel = getMaterialFactory().get("metal", SNATH_STEEL, { emissiveIntensity: 0.12 });
  snath.material = wood;
  for (const m of snath.getChildMeshes(false)) {
    if (m.name === "gripWrap") m.dispose(false, false);
    else m.material = steel;
  }
  const added: Mesh[] = [];
  for (const [name, at] of [["snathPegLow", SNATH_PEG.low], ["snathPeg", SNATH_PEG.high]] as const) {
    const peg = MeshBuilder.CreateCylinder(name, { height: L * SNATH_PEG.long, diameterTop: L * SNATH_PEG.thick * 0.8, diameterBottom: L * SNATH_PEG.thick, tessellation: 6 }, scene);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(-L * SNATH_PEG.long * (0.5 - SNATH_PEG.sink), at * L, bow * (1 - 4 * at * at));
    peg.material = wood;
    peg.convertToFlatShadedMesh();
    peg.parent = snath;
    added.push(peg);
  }
  return added;
}

/*
 * [S] farmer's socks and shoes (341; farmer.farmer.red.png, card Appearance "a pair of long white socks along with a pair of brown medieval slip-on
 * shoes"): from under the knee-length shorts to the ankle a white sock, a tube standing a little off the shin, its top turned down in a fatter cuff just
 * under the knee; at the ankle the brown shoe's raised collar wraps the foot of the sock, and the foot is the brown shoe. Shares of the shin's girth and
 * length: sock FARMER_SOCK.sock round it and .long of the shin long; cuff .cuff round and .cuffTall long; shoe collar .collar round and .collarTall long.
 * White is self-lit (.glow) so it reads white and not grey in the shade.
 */
const FARMER_SOCK = { sock: 1.14, long: 0.9, cuff: 1.3, cuffTall: 0.12, collar: 1.36, collarTall: 0.13, glow: 0.22 };
const FARMER_SOCK_WHITE = new Color3(0.9, 0.88, 0.84);
const FARMER_SHOE = new Color3(0.5, 0.29, 0.18);
/** Dresses the farmer's lower legs (spec at FARMER_SOCK): white socks with turned cuffs, brown slip-on shoes with raised collars. */
function dressFarmerLegs(scene: Scene, body: ArticulatedBody): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const F = FARMER_SOCK;
  const sock = mf.get("cloth", FARMER_SOCK_WHITE, { emissiveIntensity: F.glow });
  const shoe = mf.get("cloth", FARMER_SHOE, { emissiveIntensity: 0.15 });
  const put = (m: Mesh, mt: Material, parent: TransformNode): Mesh => {
    m.material = mt;
    m.convertToFlatShadedMesh();
    m.parent = parent;
    added.push(m);
    return m;
  };
  for (const shin of [body.leftLowerLeg, body.rightLowerLeg]) {
    shin.material = sock;
    const e = shin.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2;
    const tube = put(MeshBuilder.CreateCylinder("farmerSock", { height: long * F.long, diameterTop: girth * F.sock, diameterBottom: girth * F.sock * 0.94, tessellation: 7 }, scene), sock, shin);
    tube.position.y = long * 0.5 - long * F.long * 0.5 - long * 0.03;
    const cuff = put(MeshBuilder.CreateCylinder("farmerSockCuff", { height: long * F.cuffTall, diameterTop: girth * F.cuff, diameterBottom: girth * F.cuff * 1.04, tessellation: 7 }, scene), sock, shin);
    cuff.position.y = long * 0.5 - long * 0.03 - long * F.cuffTall * 0.5;
    const collar = put(MeshBuilder.CreateCylinder("farmerShoeCollar", { height: long * F.collarTall, diameterTop: girth * F.collar, diameterBottom: girth * F.collar * 0.92, tessellation: 7 }, scene), shoe, shin);
    collar.position.y = -long * 0.5 + long * F.collarTall * 0.35;
  }
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = shoe;
  }
  return added;
}

/*
 * [S] farmer's shirt hem and strap belt (348; farmer.farmer.blue.png, card Appearance "a team-colored shirt with its bottom cut into a leaf-like pattern
 * ... knee-length shorts belted with straps"): round the hem of the team shirt's skirt hangs a ring of FARMER_SHIRT.dags pointed leaf dags, each a flat
 * downward triangle standing out with the skirt's flare, alternate ones a shade darker so the cut reads; round the waist where the skirt meets the chest a
 * brown leather strap, a buckle loop at the front and its tongue hanging down over the shirt. Sizes are shares of the pelvis (the skirt's own measure, as
 * hangSkirt hangs it): dags .dag of the hem's circumference across each, .dagLong of the thigh long, tilted out .tilt rad; strap .strap of the thigh tall,
 * .strapProud round the skirt's waist; tongue .tongue of the thigh long. Brown self-lit (.glow) so it reads brown and not black.
 */
const FARMER_SHIRT = { dags: 10, dag: 1.25, dagLong: 0.24, tilt: 0.32, shade: 0.82, strap: 0.1, strapProud: 1.1, tongue: 0.22, glow: 0.2 };
const FARMER_STRAP = new Color3(0.5, 0.27, 0.17);
/*
 * [S] The wheelbarrow's crew (349; farmer.wheelbarrow.red.png/.blue.png, card Characteristics "three sub-units: the Traveller, the Apple Thrower and the
 * Farmer"): the front rider is the Farmer, in his own liripipe hood (the farmer's pointed_cowl, through attachProps), white socks and brown shoes
 * (dressFarmerLegs) and leaf-cut hem with the strap belt (dressFarmerShirt); the Apple Thrower behind him is bald with a brown beard (dressBeard); the
 * Traveller on the handles wears a big round brown afro (dressAfro) and overalls: a bib over the front of his trunk from WHEELBARROW_OVERALLS.lo to .hi of
 * the neck's height, .bib of the trunk across, in the team colour darkened to .shade, two straps .strap of the trunk across from the bib's top corners up
 * over the shoulders and down his back to .backLo, a pale button at the foot of each strap. Self-lit (.glow) so the dark shade stays cloth.
 */
const WHEELBARROW_OVERALLS = { lo: 0.05, hi: 0.62, bib: 0.62, shade: 0.55, strap: 0.13, backLo: 0.35, proud: 0.03, button: 0.07, glow: 0.18 };
/** Dresses the wheelbarrow's three men (spec at WHEELBARROW_OVERALLS). */
function dressWheelbarrowCrew(scene: Scene, crew: WheelbarrowCrew, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  added.push(...attachProps(scene, crew.farmer, { ...getUnitVisual("farmer.farmer"), weapon: "none" }, 0.46, teamColor));
  added.push(...dressFarmerLegs(scene, crew.farmer));
  added.push(...dressFarmerShirt(scene, crew.farmer, teamColor));
  added.push(...dressBeard(scene, crew.thrower));
  added.push(...dressAfro(scene, crew.traveller));
  // the Traveller's overalls: bib, straps over the shoulders, buttons
  const O = WHEELBARROW_OVERALLS;
  const body = crew.traveller;
  const dark = teamColor.scale(O.shade);
  const cloth = getMaterialFactory().get("cloth", dark, { emissive: dark.scale(O.glow) });
  const pale = getMaterialFactory().get("cloth", new Color3(0.86, 0.8, 0.66), { emissiveIntensity: 0.2 });
  const band = trunkBand(body, O.lo, O.hi);
  const top = trunkBand(body, O.hi, 1);
  const across = band.halfX * 2;
  const thin = O.proud * across;
  const put = (m: Mesh, mt: Material): Mesh => { m.material = mt; m.parent = body.torso; added.push(m); return m; };
  const tall = band.trunk * (O.hi - O.lo);
  const bib = put(MeshBuilder.CreateBox("overallBib", { width: across * O.bib, height: tall, depth: thin }, scene), cloth);
  bib.position.set(band.midX, band.trunk * (O.lo + O.hi) * 0.5, band.maxZ + thin * 0.5);
  const strapW = across * O.strap;
  for (const side of [-1, 1]) {
    const x = band.midX + side * across * O.bib * 0.35;
    const front = new Vector3(x, band.trunk * O.hi, top.maxZ + thin * 0.5);
    const over = new Vector3(x, band.trunk * 1.02, (top.maxZ + top.minZ) * 0.5);
    const back = new Vector3(x, band.trunk * O.backLo, top.minZ - thin * 0.5);
    for (const [a, b] of [[front, over], [over, back]]) {
      const span = b.subtract(a);
      const strap = put(MeshBuilder.CreateBox("overallStrap", { width: strapW, height: span.length(), depth: thin }, scene), cloth);
      strap.position.copyFrom(a.add(b).scale(0.5));
      strap.rotation.x = Math.atan2(span.z, span.y);
    }
    const button = put(MeshBuilder.CreateCylinder("overallButton", { height: thin, diameter: across * O.button, tessellation: 6 }, scene), pale);
    button.rotation.x = Math.PI / 2;
    button.position.set(x, band.trunk * O.hi - strapW * 0.4, band.maxZ + thin * 1.2);
  }
  return added;
}

/** Dresses the farmer's shirt (spec at FARMER_SHIRT): leaf-cut dags round the skirt's hem, a brown strap belt at the waist. */
function dressFarmerShirt(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const pelvis = body.allMeshes.find((m) => /_pelvis$/.test(m.name));
  if (!pelvis) return added;
  const mf = getMaterialFactory();
  const S = FARMER_SHIRT;
  const size = pelvis.getBoundingInfo().boundingBox.extendSize;
  const thigh = Math.abs(body.leftKnee.position.y);
  // the tunic skirt as hangSkirt hangs it (length .45, flare 1.5)
  const drop = thigh * 0.45;
  const depthScale = Math.max(0.7, size.z / size.x * 1.25);
  const waistY = pelvis.position.y + size.y;
  const hemY = waistY - drop;
  const hemR = size.x * 1.5;
  const put = (m: Mesh, mt: Material, parent: TransformNode): Mesh => {
    m.material = mt;
    m.parent = parent;
    added.push(m);
    return m;
  };
  // the leaf dags round the hem
  const light = mf.get("cloth", teamColor, { emissiveIntensity: 0.12 });
  const dark = mf.get("cloth", teamColor.scale(S.shade), { emissiveIntensity: 0.12 });
  const across = 2 * Math.PI * hemR / S.dags * S.dag;
  const long = thigh * S.dagLong;
  for (let k = 0; k < S.dags; k++) {
    const a = (k + 0.5) / S.dags * Math.PI * 2;
    const seat = new TransformNode("farmerDagSeat", scene);
    seat.parent = body.hip;
    seat.position.set(Math.sin(a) * hemR, hemY + long * 0.12, Math.cos(a) * hemR * depthScale);
    seat.rotation.y = a;
    seat.rotation.x = S.tilt;
    // a downward triangle: its flat top along the hem, its point below
    const dag = MeshBuilder.CreateDisc("farmerDag", { radius: 1, tessellation: 3, sideOrientation: Mesh.DOUBLESIDE }, scene);
    dag.rotation.z = -Math.PI / 2;
    dag.scaling.set(long / 1.5, across / Math.sqrt(3), 1);
    dag.position.y = -long / 3 + long * 0.1;
    dag.convertToFlatShadedMesh();
    put(dag, k % 2 ? dark : light, seat);
  }
  // the brown strap belt round the waist, its buckle loop at the front and the tongue hanging from it
  const strapMat = mf.get("cloth", FARMER_STRAP, { emissiveIntensity: S.glow });
  const strapTall = thigh * S.strap;
  const strap = put(MeshBuilder.CreateCylinder("farmerStrap", { height: strapTall, diameter: size.x * 2 * SKIRT_WAIST * S.strapProud, tessellation: 8 }, scene), strapMat, body.hip);
  strap.scaling.z = depthScale;
  strap.position.y = waistY - strapTall * 0.5;
  strap.convertToFlatShadedMesh();
  const front = size.x * SKIRT_WAIST * S.strapProud * depthScale;
  const loop = put(MeshBuilder.CreateTorus("farmerBuckle", { diameter: strapTall * 1.3, thickness: strapTall * 0.32, tessellation: 8 }, scene), strapMat, body.hip);
  loop.rotation.x = Math.PI / 2;
  loop.position.set(size.x * 0.25, waistY - strapTall * 0.5, front + strapTall * 0.1);
  const tongueLong = thigh * S.tongue;
  const tongue = put(MeshBuilder.CreateBox("farmerStrapEnd", { width: strapTall * 0.7, height: tongueLong, depth: strapTall * 0.18 }, scene), strapMat, body.hip);
  tongue.position.set(size.x * 0.25 + strapTall * 0.4, waistY - strapTall * 0.6 - tongueLong * 0.5, front + strapTall * 0.12);
  tongue.rotation.z = 0.12;
  return added;
}

/*
 * [S] harvester's tunic trim (348; farmer.harvester.red.png, card Appearance "a team-colored ragged tunic with a beige collar that extends to their
 * shoulders ... ragged pants that is belted with a rope ... patched with two light team-colored cloths stitched together with twine"): a beige collar
 * laid over the top of the chest, a low faceted cone from round the neck out past the shoulders, its V dipping down the front; a beige rope round the
 * waist, knotted at the front with two cord ends hanging down the tunic; a light team patch on the tunic's belly and one on the right thigh, each
 * crossed with tan twine stitches at its edges. Shares of the chest (W, H, D) or the thigh: collar HARVESTER_TRIM.collar of W across at its foot,
 * .collarTall of H tall, .neck of W at its top, its V .vee of H deep; rope .rope of H thick, ends .ends of H long; patches .patch of W (belly) and of the
 * thigh's girth (leg), team lightened .light; .stitches stitches on each patch. Beige and tan self-lit (.glow) so they read light, not grey.
 */
const HARVESTER_TRIM = { collar: 1.42, collarTall: 0.26, neck: 0.56, vee: 0.3, rope: 0.055, ends: 0.42, patch: 0.3, light: 0.45, stitches: 3, glow: 0.2 };
const HARVESTER_BEIGE = new Color3(0.86, 0.76, 0.6);
const HARVESTER_ROPE = new Color3(0.8, 0.66, 0.46);
/** Dresses the harvester's tunic (spec at HARVESTER_TRIM): beige shoulder collar, rope belt, two light team patches stitched with twine. */
function dressHarvester(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const T = HARVESTER_TRIM;
  const put = (m: Mesh, mt: Material, parent: TransformNode): Mesh => {
    m.material = mt;
    m.convertToFlatShadedMesh();
    m.parent = parent;
    added.push(m);
    return m;
  };
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const top = chest.position.y + H * 0.5;
  const foot = chest.position.y - H * 0.5;
  const beige = mf.get("cloth", HARVESTER_BEIGE, { emissiveIntensity: T.glow });
  const rope = mf.get("cloth", HARVESTER_ROPE, { emissiveIntensity: T.glow });
  // the beige collar over the shoulders, a low cone round the neck
  const collarTall = H * T.collarTall;
  const collar = put(MeshBuilder.CreateCylinder("harvesterCollar", { height: collarTall, diameterTop: W * T.neck, diameterBottom: W * T.collar, tessellation: 8 }, scene), beige, body.torso);
  collar.scaling.z = (D * 1.3) / W;
  collar.position.y = top - collarTall * 0.1;
  // ...its V dipping down the front of the chest
  const vee = put(MeshBuilder.CreateDisc("harvesterCollarVee", { radius: 1, tessellation: 3, sideOrientation: Mesh.DOUBLESIDE }, scene), beige, body.torso);
  vee.rotation.z = -Math.PI / 2;
  vee.scaling.set(H * T.vee / 1.5, W * T.neck * 0.9 / Math.sqrt(3), 1);
  vee.position.set(0, top - collarTall * 0.5 - H * T.vee / 3, D * 0.5 + D * 0.04);
  // the rope round the waist, knotted at the front, two cord ends hanging
  const ropeThick = H * T.rope;
  const belt = put(MeshBuilder.CreateTorus("harvesterRope", { diameter: W * 1.08, thickness: ropeThick, tessellation: 10 }, scene), rope, body.torso);
  belt.scaling.z = (D * 1.12) / (W * 1.08);
  belt.position.y = foot + H * 0.04;
  const front = D * 0.56;
  const knot = put(MeshBuilder.CreateIcoSphere("harvesterRopeKnot", { radius: ropeThick * 1.2, subdivisions: 1, flat: true }, scene), rope, body.torso);
  knot.position.set(-W * 0.16, foot + H * 0.04, front);
  for (const [dx, lean] of [[-0.2, 0.12], [-0.1, -0.06]] as const) {
    const endLong = H * T.ends;
    const end = put(MeshBuilder.CreateCylinder("harvesterRopeEnd", { height: endLong, diameter: ropeThick * 0.8, tessellation: 5 }, scene), rope, body.torso);
    end.position.set(W * dx, foot + H * 0.04 - endLong * 0.5, front + ropeThick * 0.3);
    end.rotation.z = lean;
    const tuft = put(MeshBuilder.CreateCylinder("harvesterRopeTuft", { height: ropeThick * 1.4, diameterTop: ropeThick * 0.8, diameterBottom: ropeThick * 1.5, tessellation: 5 }, scene), rope, body.torso);
    tuft.position.set(W * dx + Math.sin(-lean) * endLong * 0.5, foot + H * 0.04 - endLong, front + ropeThick * 0.3);
  }
  // two light team patches, each stitched at its edges with tan twine
  const patchMat = mf.get("cloth", Color3.Lerp(teamColor, new Color3(1, 1, 1), T.light), { emissiveIntensity: 0.14 });
  const patchOn = (parent: TransformNode, side: number, y: number, z: number, size: number, tilt: number) => {
    const patch = put(MeshBuilder.CreateBox("harvesterPatch", { width: size, height: size * 0.9, depth: size * 0.06 }, scene), patchMat, parent);
    patch.position.set(side, y, z);
    patch.rotation.z = tilt;
    for (let k = 0; k < T.stitches; k++) {
      for (const edge of [-1, 1]) {
        const stitch = put(MeshBuilder.CreateBox("harvesterStitch", { width: size * 0.3, height: size * 0.06, depth: size * 0.04 }, scene), rope, parent);
        const along = (k - (T.stitches - 1) / 2) * size * 0.3;
        stitch.position.set(side + Math.cos(tilt) * edge * size * 0.5 - Math.sin(tilt) * along, y + Math.sin(tilt) * edge * size * 0.5 + Math.cos(tilt) * along, z + size * 0.04);
        stitch.rotation.z = tilt;
      }
    }
  };
  patchOn(body.torso, W * 0.18, foot + H * 0.32, D * 0.5 + D * 0.03, W * T.patch, 0.18);
  const thigh = body.rightUpperLeg;
  const te = thigh.getBoundingInfo().boundingBox.extendSize;
  const girth = Math.max(te.x, te.z) * 2;
  const legPatch = W * T.patch * 0.75;
  // on the thigh: the patch rides the thigh mesh, on its front face below the skirt's hem
  const legFront = te.z + girth * 0.12;
  patchOn(thigh, 0, -te.y * 0.35, legFront, Math.min(legPatch, girth * 0.95), -0.15);
  return added;
}

/*
 * [S] balloon archer's striped doublet (336; renaissance.balloon_archer.blue.png, card Appearance "a 1300s style hat and tunic that have stripes"): a team
 * doublet over the chest striped in upright tan bands all the way round (front, sides and back, so it reads from behind too); the upper arms in puffed
 * team sleeves slashed with tan panes; a brown belt round the waist; puffed team knee breeches; tan stockings to the shoe; orange-tan shoes. Tan is
 * self-lit so it stays tan. Sizes are shares of the chest (W, H, D) and of each limb's girth and length. 371: the stripes and arm puffs gave way to a solid
 * doublet with a tan placket and big slashed shoulder puffs (renaissanceDress ARCHER_FRONT).
 *   doublet ARCHER_DRESS.doublet of the chest round it; belt .belt of the chest tall; breeches .breech of the thigh's girth.
 */
const ARCHER_DRESS = { doublet: 1.1, belt: 0.12, breech: 1.45 };
const ARCHER_STOCKING = new Color3(0.66, 0.5, 0.32);
const ARCHER_BELT = new Color3(0.36, 0.17, 0.1);
const ARCHER_SHOE = new Color3(0.78, 0.36, 0.18);
/** Dresses the balloon archer (spec at ARCHER_DRESS): solid team doublet with tan placket, slashed shoulder puffs, belt, puffed breeches, tan stockings. */
function dressBalloonArcher(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const A = ARCHER_DRESS;
  const team = mf.getCloth(teamColor.scale(0.82));
  const put = (m: Mesh, mat: Material, parent: TransformNode): Mesh => {
    m.material = mat;
    m.convertToFlatShadedMesh();
    m.parent = parent;
    added.push(m);
    return m;
  };
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const waist = chest.position.y - H * 0.5;
  const dW = W * A.doublet, dD = D * A.doublet, dH = H * 0.94;
  const doublet = put(MeshBuilder.CreateBox("archerDoublet", { width: dW, height: dH, depth: dD }, scene), team, body.torso);
  doublet.position.set(0, chest.position.y - H * 0.02, 0);
  // a solid doublet: the tan placket, buttons and neck edge down its front, and the slashed shoulder puffs (371, renaissanceDress balloonArcherFront)
  added.push(...balloonArcherFront(scene, body, teamColor, { W: dW, H: dH, D: dD, y: doublet.position.y }));
  // the belt round the waist
  const belt = put(MeshBuilder.CreateBox("archerBelt", { width: dW * 1.05, height: H * A.belt, depth: dD * 1.08 }, scene), mf.getCloth(ARCHER_BELT), body.torso);
  belt.position.set(0, waist + H * A.belt * 0.5, 0);
  for (const arm of [body.leftUpperArm, body.rightUpperArm, body.leftLowerArm, body.rightLowerArm]) arm.material = team;
  // puffed team breeches over the thighs, and tan stockings below
  for (const leg of [body.leftUpperLeg, body.rightUpperLeg]) {
    leg.material = team;
    const e = leg.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2;
    const breech = put(MeshBuilder.CreateCylinder("archerBreech", { height: long * 0.95, diameterTop: girth * A.breech * 0.92, diameterBottom: girth * A.breech, tessellation: 8 }, scene), team, leg);
    breech.position.y = long * 0.5 - long * 0.5;
  }
  const stocking = mf.get("cloth", ARCHER_STOCKING, { emissiveIntensity: 0.22 });
  for (const shin of [body.leftLowerLeg, body.rightLowerLeg]) shin.material = stocking;
  const shoe = mf.getCloth(ARCHER_SHOE);
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = shoe;
  }
  return added;
}

/*
 * [S] plate rider (335; renaissance.jouster.blue.png / .red.png, card Appearance "Renaissance-style armor ... colored feathers depending on the team"): the
 * rider in grey plate from the neck to the feet, not plain team cloth: a rounded breastplate, a flared fauld over the hips, domed pauldrons with a lame
 * under each, dark gauntlets and sabatons; a close helm in place of a hat: a grey dome down to the brow, a grey bevor up to under the eyes, cheek and back
 * plates between, so only the face round the eyes shows through the slot; a tall team plume of stacked tufts rising off its crown. Sizes are shares of the
 * chest (W, H, D), of each arm's girth and length, and of the head's half extents (in its own frame).
 *   steel JOUSTER_STEEL, self-lit JOUSTER_GLOW (plain metal reads navy under the blue sky light); helm JOUSTER_HELM: dome .wide of the head round it, its
 *   rim .brow of the half-height over the middle, bevor's top .chin under it; plume a feather clump .clump heads across (renaissanceDress FEATHER_CLUMP, 371).
 */
const JOUSTER_STEEL = new Color3(0.5, 0.52, 0.56);
const JOUSTER_GLOW = 0.16;
const JOUSTER_HELM = { wide: 1.2, brow: 0.5, chin: -0.28, clump: 1.0 };
const JOUSTER_PLATE = { breast: 1.2, fauld: 0.3, flare: 1.3, pauldron: 2.1, lame: 1.6 };
/** Dresses the jouster's rider (spec at JOUSTER_HELM, JOUSTER_PLATE): grey plate, close helm, team plume. */
function dressJouster(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const P = JOUSTER_PLATE, J = JOUSTER_HELM;
  const put = (m: Mesh, mat: Material, parent: TransformNode): Mesh => {
    m.material = mat;
    m.convertToFlatShadedMesh();
    m.parent = parent;
    added.push(m);
    return m;
  };
  // The plate is the body's own material turned grey steel, a little self-lit
  body.bodyMaterial.baseColor = JOUSTER_STEEL;
  body.bodyMaterial.metallic = 0;
  body.bodyMaterial.roughness = 0.5;
  body.bodyMaterial.emissiveColor = JOUSTER_STEEL.scale(JOUSTER_GLOW);
  const steel = mf.get("cloth", JOUSTER_STEEL, { emissiveIntensity: JOUSTER_GLOW });
  const dark = mf.get("cloth", JOUSTER_STEEL.scale(0.62), { emissiveIntensity: JOUSTER_GLOW });
  for (const limb of [body.leftUpperArm, body.rightUpperArm, body.leftLowerArm, body.rightLowerArm, body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) {
    limb.material = steel;
  }
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = dark;
  }
  for (const hand of [body.leftHand, body.rightHand]) {
    for (const m of hand.getChildMeshes(true)) if (/_[lr]HandM$/.test(m.name)) m.material = dark;
  }
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const waist = chest.position.y - H * 0.5;
  // the breastplate's round over the upper chest, and the fauld flaring over the hips
  const breast = put(MeshBuilder.CreateSphere("jousterBreast", { diameterX: W * 1.04, diameterY: H * 0.72, diameterZ: D * P.breast, segments: 5 }, scene), steel, body.torso);
  breast.position.set(0, chest.position.y + H * 0.1, D * 0.06);
  const fauld = put(MeshBuilder.CreateCylinder("jousterFauld", { height: H * P.fauld, diameterTop: W * 1.06, diameterBottom: W * P.flare, tessellation: 8 }, scene), steel, body.torso);
  fauld.scaling.z = (D * 1.12) / W;
  fauld.position.y = waist - H * P.fauld * 0.3;
  // domed pauldrons over the shoulders, a lame under each
  for (const arm of [body.leftUpperArm, body.rightUpperArm]) {
    const e = arm.getBoundingInfo().boundingBox.extendSize;
    const girth = Math.max(e.x, e.z) * 2, long = e.y * 2;
    const cap = put(MeshBuilder.CreateSphere("jousterPauldron", { diameterX: girth * P.pauldron, diameterY: girth * 1.3, diameterZ: girth * P.pauldron, segments: 5, slice: 0.5 }, scene), steel, arm);
    cap.position.y = long * 0.5 - long * 0.14;
    const lame = put(MeshBuilder.CreateCylinder("jousterLame", { height: long * 0.13, diameterTop: girth * P.lame * 0.92, diameterBottom: girth * P.lame, tessellation: 7 }, scene), steel, arm);
    lame.position.y = long * 0.5 - long * 0.27;
  }
  // The close helm, in the head's own frame
  const head = body.headMesh;
  const he = head.getBoundingInfo().boundingBox.extendSize;
  const hx = he.x, hy = he.y, hz = he.z;
  const top = hy * 1.22;
  const dome = put(MeshBuilder.CreateSphere("jousterHelm", { diameterX: hx * 2 * J.wide, diameterY: (top - hy * J.brow) * 2, diameterZ: hz * 2 * J.wide, segments: 6, slice: 0.5 }, scene), steel, head);
  dome.position.y = hy * J.brow;
  const low = hy * 1.18;
  const bevor = put(MeshBuilder.CreateSphere("jousterBevor", { diameterX: hx * 2 * (J.wide - 0.04), diameterY: (low + hy * J.chin) * 2, diameterZ: hz * 2 * (J.wide + 0.06), segments: 6, slice: 0.5 }, scene), steel, head);
  bevor.rotation.x = Math.PI;
  bevor.position.set(0, hy * J.chin, hz * 0.06);
  // cheek plates and the back plate across the slot's height, so the slot is open at the face only
  const slot = hy * (J.brow - J.chin);
  for (const side of [-1, 1]) {
    const cheek = put(MeshBuilder.CreateBox("jousterCheek", { width: hx * 0.14, height: slot * 1.04, depth: hz * 1.7 }, scene), steel, head);
    cheek.position.set(side * hx * (J.wide - 0.08), hy * (J.brow + J.chin) * 0.5, -hz * 0.22);
  }
  const back = put(MeshBuilder.CreateBox("jousterHelmBack", { width: hx * 2 * (J.wide - 0.06), height: slot * 1.04, depth: hz * 0.16 }, scene), steel, head);
  back.position.set(0, hy * (J.brow + J.chin) * 0.5, -hz * (J.wide - 0.1));
  // the team plume: a packed clump of fat lumps off the crown, rising and curling back (371, renaissanceDress featherClump)
  added.push(...featherClump(scene, head, new Vector3(0, top - hy * 0.05, -hz * 0.15), hx * 2 * J.clump, teamColor, "jousterPlume"));
  return added;
}

/** Dresses the paladin in white plate with gold trim (see PALADIN_*): white body, legs and feet, gold waist and knee bands, gold-banded helm, white-and-gold shield. */
function dressPaladin(scene: Scene, body: ArticulatedBody, props: Mesh[]): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  // The plate is the body's own material turned white and matte, a little self-lit
  body.bodyMaterial.baseColor = PALADIN_WHITE;
  body.bodyMaterial.metallic = 0;
  body.bodyMaterial.roughness = 0.6;
  body.bodyMaterial.emissiveColor = PALADIN_WHITE.scale(PALADIN_GLOW);
  const white = mf.get("cloth", PALADIN_WHITE, { emissiveIntensity: PALADIN_GLOW });
  const gold = mf.get("cloth", PALADIN_GOLD, { emissiveIntensity: PALADIN_GOLD_GLOW });
  const sabaton = mf.get("cloth", PALADIN_WHITE.scale(0.86), { emissiveIntensity: PALADIN_GLOW });
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = sabaton;
  }
  // Gold waist band round the bottom of the chest
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const belt = MeshBuilder.CreateBox(`${chest.name}_paladinBelt`, { width: W * 1.06, height: H * PALADIN_BELT, depth: D * 1.12 }, scene);
  belt.position.set(0, chest.position.y - H * 0.42, 0);
  belt.material = gold;
  belt.parent = body.torso;
  added.push(belt);
  // [S] 486 the leg plates and puffed team trousers are goodDress paladinLegArmour
  // The helm goes white steel with a gold band round its rim and a gold ridge up the face
  const helm = props.find((m) => m.name === "ghelm");
  if (helm) {
    helm.material = white;
    const hb = helm.getBoundingInfo().boundingBox;
    const tall = hb.maximum.y - hb.minimum.y;
    const rim = (hb.maximum.x - hb.minimum.x) * 1.06;
    const band = MeshBuilder.CreateCylinder("paladinHelmBand", { height: tall * PALADIN_HELM_BAND, diameter: rim, tessellation: 8 }, scene);
    band.rotation.y = Math.PI / 8;
    band.position.y = hb.minimum.y + tall * PALADIN_HELM_BAND * 0.5;
    band.material = gold;
    band.convertToFlatShadedMesh();
    band.parent = helm;
    added.push(band);
    // A gold comb front to back over the crown, clear of the eye slit
    const ridge = MeshBuilder.CreateBox("paladinHelmRidge", { width: rim * 0.12, height: tall * 0.2, depth: rim * 0.92 }, scene);
    ridge.position.set(0, hb.maximum.y + tall * 0.06, 0);
    ridge.material = gold;
    ridge.parent = helm;
    added.push(ridge);
  }
  // The kite shield: white board, gold rim and gold cross
  const shield = props.find((m) => m.name === "kshield");
  if (shield) {
    shield.material = white;
    for (const m of shield.getChildMeshes(true)) {
      m.material = m.name === "kpoint" ? white : gold;
    }
  }
  return added;
}

/** Dresses the void cultist as a robed, bearded sun priest (see VOID_*): dark banded robe, beard strands, spoked wheel behind the head, spiked shield and mace head. */
function dressVoidCultist(scene: Scene, body: ArticulatedBody, teamColor: Color3, props: Mesh[]): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const keep = (m: Mesh, parent: TransformNode, material: Material): Mesh => {
    m.convertToFlatShadedMesh();
    m.parent = parent;
    m.material = material;
    added.push(m);
    return m;
  };
  // The robe is the body's own cloth turned dark maroon-brown, a little self-lit; legs and feet go with it
  body.bodyMaterial.baseColor = VOID_ROBE;
  body.bodyMaterial.metallic = 0;
  body.bodyMaterial.emissiveColor = VOID_ROBE.scale(VOID_GLOW);
  const robe = mf.get("cloth", VOID_ROBE.scale(0.85), { emissiveIntensity: VOID_GLOW });
  for (const leg of [body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) leg.material = robe;
  const wood = mf.get("cloth", VOID_WOOD, { emissiveIntensity: VOID_GLOW });
  const iron = mf.get("cloth", new Color3(0.2, 0.17, 0.16), { emissiveIntensity: VOID_GLOW });
  const band = mf.get("cloth", teamColor, { emissiveIntensity: VOID_BAND_GLOW });
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const headSize = body.headMesh.getBoundingInfo().boundingBox.extendSize.y * 2;
  // Long robe skirt to the shins, two team bands round it near the hem
  // [S] 496 (a.2) the coat is cut at the knee, team-cuffed boots under the trousers (evilDress cultistCoatLength, cultistBoots, CULTIST_COAT)
  const skirt = hangSkirt(scene, body, "voidRobe", cultistCoatLength(body), VOID_HEM, robe);
  added.push(...cultistBoots(scene, body, teamColor));
  if (skirt) {
    added.push(skirt);
    const sb = skirt.getBoundingInfo().boundingBox;
    const long = sb.maximum.y - sb.minimum.y;
    const hemD = (sb.maximum.x - sb.minimum.x);
    for (const at of [0.06, 0.22]) {
      const ring = MeshBuilder.CreateCylinder("voidRobeBand", { height: long * 0.07, diameter: hemD * (1.03 - at * 0.18), tessellation: 6 }, scene);
      ring.position.y = sb.minimum.y + long * at;
      keep(ring, skirt, band);
    }
  }
  // A team band round the neck and round each cuff
  const neck = MeshBuilder.CreateCylinder("voidNeckBand", { height: H * 0.08, diameter: W * 0.62, tessellation: 8 }, scene);
  neck.scaling.z = Math.min(1.2, (D * 1.1) / (W * 0.62));
  neck.position.set(0, chest.position.y + H * 0.48, 0);
  keep(neck, body.torso, band);
  for (const hand of [body.leftHand, body.rightHand]) {
    const cuff = MeshBuilder.CreateCylinder("voidCuff", { height: headSize * 0.16, diameter: headSize * 0.5, tessellation: 6 }, scene);
    cuff.position.y = headSize * 0.1;
    keep(cuff, hand, band);
  }
  // [S] 494 (a.3) the robe goes unlit near-black with a team stripe down the front (evilDress cultistDarkRobe, CULTIST_ROBE)
  added.push(...cultistDarkRobe(scene, body, teamColor, robe, skirt));
  // [S] 495 (a.1) dark coat sleeves to the wrist with a team cuff band (evilDress cultistSleeves, CULTIST_SLEEVE)
  added.push(...cultistSleeves(scene, body, teamColor));
  // [S] 493 (a.2) the beard is evilDress cultistBeard (CULTIST_BEARD): a big dark pointed beard to mid-chest with a drooping moustache
  added.push(...cultistBeard(scene, body));
  // [S] 492 (a.1) the spoked wheel is evilDress cultistHalo (CULTIST_HALO): a dark ring with inward black spikes
  added.push(...cultistHalo(scene, body));
  // [S] 491 (b.2) the off-hand shield is evilDress cultistBuckler (CULTIST_BUCKLER), sized in the world, not the hand's frame
  added.push(...cultistBuckler(scene, body));
  // The staff's glowing orb gives way to a spiked iron ball
  const staff = props.find((m) => m.name === "staff");
  if (staff) {
    const orb = staff.getChildMeshes(true).find((m) => m.name === "orb");
    if (orb) orb.isVisible = false;
    const top = staff.getBoundingInfo().boundingBox.maximum.y;
    const ball = MeshBuilder.CreateIcoSphere("voidMace", { radius: headSize * 0.26, subdivisions: 1 }, scene);
    ball.position.y = top + headSize * 0.16;
    keep(ball, staff, iron);
    for (const dir of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0]] as const) {
      const v = new Vector3(dir[0], dir[1], dir[2]).normalize();
      const spike = MeshBuilder.CreateCylinder("voidMaceSpike", { height: headSize * 0.3, diameterTop: 0, diameterBottom: headSize * 0.12, tessellation: 4 }, scene);
      spike.position.copyFrom(v.scale(headSize * 0.32));
      // Its +y turned onto the spike's direction
      spike.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Up(), v, new Quaternion());
      keep(spike, ball, iron);
    }
  }
  return added;
}

/** A tapered tube through head-local points: one faceted segment per pair, its root `thick` across narrowing to a point. */
function taperedPath(scene: Scene, name: string, points: Vector3[], thick: number, parent: TransformNode, material: Material, added: Mesh[]): void {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const dir = b.subtract(a);
    const len = dir.length();
    const seg = MeshBuilder.CreateCylinder(name, {
      height: len * 1.08, diameterBottom: thick * (1 - i / (points.length - 1)), diameterTop: thick * (1 - (i + 1) / (points.length - 1)) + thick * 0.04, tessellation: 5,
    }, scene);
    seg.position.copyFrom(a.add(b).scale(0.5));
    seg.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Up(), dir.normalize(), new Quaternion());
    seg.convertToFlatShadedMesh();
    seg.material = material;
    seg.parent = parent;
    added.push(seg);
  }
}

/** A four-sided spike `len` long standing off `parent` at `at` along `dir`. */
function spikeOut(scene: Scene, parent: TransformNode, at: Vector3, dir: Vector3, len: number, material: Material, added: Mesh[]): void {
  const v = dir.normalize();
  const spike = MeshBuilder.CreateCylinder("evilSpike", { height: len, diameterTop: 0, diameterBottom: len * 0.42, tessellation: 4 }, scene);
  spike.position.copyFrom(at.add(v.scale(len * 0.5)));
  spike.rotationQuaternion = Quaternion.FromUnitVectorsToRef(Vector3.Up(), v, new Quaternion());
  spike.material = material;
  spike.parent = parent;
  added.push(spike);
}

/** Dresses shadow_walker / death_bringer horned over dark armour (see HORNED_EVIL): horns, iron cap and tooth mask or a full skull, dark cloth, spikes or wraps. */
function dressHornedEvil(scene: Scene, body: ArticulatedBody, style: HornedEvilStyle): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  const keep = (m: Mesh, parent: TransformNode, material: Material): Mesh => {
    m.convertToFlatShadedMesh();
    m.parent = parent;
    m.material = material;
    added.push(m);
    return m;
  };
  // The armour is the body's own cloth turned dark and matte, a little self-lit; the legs go dark breeches
  body.bodyMaterial.baseColor = style.cloth;
  body.bodyMaterial.metallic = 0;
  body.bodyMaterial.roughness = 0.75;
  body.bodyMaterial.alpha = 1;
  body.bodyMaterial.emissiveColor = style.cloth.scale(EVIL_GLOW * 2);
  const legs = mf.get("cloth", style.legs, { emissiveIntensity: EVIL_GLOW });
  for (const leg of [body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) leg.material = legs;
  const boot = mf.get("cloth", style.cloth.scale(0.8), { emissiveIntensity: EVIL_GLOW });
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = boot;
  }
  // [S] 501 (a.3) the evil monarch's bone is the crown's tan, its own material out of the glow (evilDress monarchBone); custom keeps the grey bone
  const bone = style.harness ? monarchBone(scene) : mf.get("cloth", style.bone ?? EVIL_BONE, { emissiveIntensity: EVIL_BONE_GLOW });
  const hornMat = mf.get("cloth", style.hornColor, { emissiveIntensity: style.skull ? EVIL_GLOW * 2 : EVIL_BONE_GLOW });
  const head = body.headMesh;
  const hExt = head.getBoundingInfo().boundingBox.extendSize;
  const headSize = hExt.y * 2;
  const face = hExt.z;
  if (style.helm) {
    // An iron cap boxed over the block head's crown down to the brow, a low dome on top
    const iron = mf.get("cloth", style.helm, { emissiveIntensity: EVIL_GLOW });
    const cap = MeshBuilder.CreateBox("evilCap", { width: hExt.x * 2.24, height: headSize * 0.42, depth: face * 2.24 }, scene);
    cap.position.y = headSize * 0.32;
    keep(cap, head, iron);
    const dome = MeshBuilder.CreateSphere("evilCapDome", { diameter: 1, segments: 4, slice: 0.5 }, scene);
    dome.scaling.set(hExt.x * 2.1, headSize * 0.5, face * 2.1);
    dome.position.y = headSize * 0.5;
    keep(dome, head, iron);
  }
  if (style.skull) {
    // A cream skull boxed over the whole block head (cranium, then a narrower jaw), dark sockets and a nose hole on its face; the bead eyes go
    const skull = MeshBuilder.CreateBox("evilSkull", { width: hExt.x * 2.3, height: headSize * 0.8, depth: face * 2.3 }, scene);
    skull.position.set(0, headSize * 0.16, face * 0.04);
    keep(skull, head, bone);
    const jaw = MeshBuilder.CreateBox("evilJaw", { width: hExt.x * 1.7, height: headSize * 0.42, depth: face * 1.9 }, scene);
    jaw.position.set(0, -headSize * 0.36, face * 0.16);
    keep(jaw, head, bone);
    body.leftEye?.setEnabled(false);
    body.rightEye?.setEnabled(false);
    const socket = mf.get("cloth", new Color3(0.08, 0.05, 0.08), { emissiveIntensity: 0 });
    for (const side of [-1, 1]) {
      const eye = MeshBuilder.CreateBox("evilSocket", { width: hExt.x * 0.6, height: headSize * 0.24, depth: face * 0.2 }, scene);
      eye.position.set(side * hExt.x * 0.46, headSize * 0.08, face * 1.13);
      keep(eye, head, socket);
    }
    const nose = MeshBuilder.CreateCylinder("evilNose", { height: headSize * 0.16, diameterTop: 0, diameterBottom: headSize * 0.18, tessellation: 3 }, scene);
    nose.rotation.x = Math.PI;
    nose.scaling.z = 0.4;
    nose.position.set(0, -headSize * 0.12, face * 1.16);
    keep(nose, head, socket);
  }
  for (let i = 0; i < style.teeth; i++) {
    // Bone teeth hanging from the cap's brim down over the face
    const t = i / (style.teeth - 1) - 0.5;
    const tooth = MeshBuilder.CreateCylinder("evilTooth", { height: headSize * 0.55, diameterTop: headSize * 0.16, diameterBottom: headSize * 0.1, tessellation: 5 }, scene);
    tooth.scaling.z = 0.6;
    tooth.position.set(t * hExt.x * 1.35, -headSize * 0.08, face * (1.12 - Math.abs(t) * 0.35));
    tooth.rotation.y = t * 0.9;
    keep(tooth, head, bone);
  }
  for (const side of [-1, 1]) {
    const pts = style.horn.map(([x, y, z]) => new Vector3(side * x * headSize, y * headSize, z * headSize));
    taperedPath(scene, "evilHorn", pts, headSize * EVIL_HORN_ROOT * style.thick, head, hornMat, added);
  }
  for (let i = 0; i < (style.tines ?? 0); i++) {
    // Branch crown: tines round the crown, the middle (front-on) ones tallest, each kinking out then back up like a dead twig
    const n = style.tines ?? 1;
    const t = i / (n - 1) - 0.5;
    const a = t * 2.6;
    const tall = LICH_TINE_TALL * (1 - Math.abs(t) * 0.75) * (0.85 + 0.15 * ((i * 7) % 3) / 2);
    const out = new Vector3(Math.sin(a), 0, Math.cos(a) * 0.4 - 0.25);
    const root = new Vector3(out.x * 0.34, 0.5, out.z * 0.3).scale(headSize);
    const kink = (i % 2 ? 1 : -1) * 0.12;
    const pts = [
      root,
      root.add(new Vector3(out.x * 0.12 + kink, tall * 0.35, out.z * 0.1).scale(headSize)),
      root.add(new Vector3(out.x * 0.34 - kink, tall * 0.68, out.z * 0.2).scale(headSize)),
      root.add(new Vector3(out.x * 0.42 + kink * 0.5, tall, out.z * 0.26).scale(headSize)),
    ];
    taperedPath(scene, "lichTine", pts, headSize * 0.2, head, hornMat, added);
    if (Math.abs(t) < 0.3) {
      // A side twig off the taller tines
      const fork = pts[2];
      taperedPath(scene, "lichTwig", [fork, fork.add(new Vector3((kink > 0 ? 1 : -1) * 0.3, 0.42, 0).scale(headSize))], headSize * 0.1, head, hornMat, added);
    }
  }
  if (style.goggles) {
    // A strap round the cap at the brow, two round pale-blue lenses in brass rims on it
    const brass = mf.get("cloth", new Color3(0.62, 0.45, 0.2), { emissiveIntensity: EVIL_BONE_GLOW });
    const glass = mf.get("cloth", GOGGLE_GLASS, { emissiveIntensity: 0.55 });
    const strap = MeshBuilder.CreateBox("goggleStrap", { width: hExt.x * 2.32, height: headSize * 0.14, depth: face * 2.32 }, scene);
    strap.position.y = headSize * 0.16;
    keep(strap, head, mf.get("cloth", new Color3(0.08, 0.06, 0.05), { emissiveIntensity: 0 }));
    for (const side of [-1, 1]) {
      const rim = MeshBuilder.CreateCylinder("goggleRim", { height: face * 0.32, diameter: headSize * 0.36, tessellation: 8 }, scene);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(side * hExt.x * 0.48, headSize * 0.17, face * 1.2);
      keep(rim, head, brass);
      const lens = MeshBuilder.CreateCylinder("goggleLens", { height: face * 0.06, diameter: headSize * 0.26, tessellation: 8 }, scene);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(side * hExt.x * 0.48, headSize * 0.17, face * 1.37);
      keep(lens, head, glass);
    }
  }
  if (style.boneCrown) {
    // A bone band round the brow, straight spikes standing off its rim, the front one tallest
    const rx = hExt.x * 1.16, rz = face * 1.16;
    const band = MeshBuilder.CreateCylinder("monarchBand", { height: headSize * 0.28, diameterTop: rx * 2.08, diameterBottom: rx * 2, tessellation: 8 }, scene);
    band.scaling.z = rz / rx;
    band.rotation.y = Math.PI / 8;
    band.position.y = headSize * 0.4;
    keep(band, head, bone);
    for (const [a, tall] of MONARCH_SPIKES) {
      const h = tall * headSize;
      const spike = MeshBuilder.CreateCylinder("monarchSpike", { height: h, diameterTop: 0, diameterBottom: headSize * (tall > 1 ? 0.3 : 0.22), tessellation: 4 }, scene);
      spike.position.set(Math.sin(a) * rx * 0.92, headSize * 0.52 + h / 2, Math.cos(a) * rz * 0.92);
      spike.rotation.y = a + Math.PI / 4;
      keep(spike, head, bone);
    }
    // Bone pauldrons off the shoulders: up to the crown's height, out level, hooked down at the end, spikes along the top
    const chest = body.torsoMesh;
    const ext = chest.getBoundingInfo().boundingBox.extendSize;
    const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
    const top = chest.position.y + H * 0.5;
    // [S] 496 (a.3) the evil preset wears a bone V harness with spiked wing-arms in place of the pauldrons (evilDress monarchHarness); custom keeps them
    if (style.harness) added.push(...monarchHarness(scene, body, bone));
    // [S] 497 (a.4) ...over a dark tunic with three bone chevron ribs and a bone-studded belt (evilDress monarchTunic); evil preset only
    if (style.harness) added.push(...monarchTunic(scene, body, bone));
    // [S] 498 (a.5) ...and big spiked bone plates over both knees (evilDress monarchKneePlates); evil preset only
    if (style.harness) added.push(...monarchKneePlates(scene, body, bone));
    // [S] 500 (a.2) ...and a bone-tan crown of flared rays with a tall black-wrapped pole ringed in pink, over the band and spikes (evilDress monarchCrown)
    if (style.harness) added.push(...monarchCrown(scene, body));
    // [S] 502 (a.2) ...and a bone beak mask over the face under the eyes (evilDress monarchBeak); evil preset only
    if (style.harness) added.push(...monarchBeak(scene, body, bone));
    // [S] 499 (a.6) ...and spiked bone balls at both elbows (evilDress monarchElbowBalls); evil preset only
    if (style.harness) added.push(...monarchElbowBalls(scene, body, bone));
    else for (const side of [-1, 1]) {
      const cap = MeshBuilder.CreateSphere("monarchShoulder", { diameter: W * 0.46, segments: 4, slice: 0.5 }, scene);
      cap.position.set(side * W * 0.46, top - H * 0.04, 0);
      keep(cap, body.torso, bone);
      const pts = [
        new Vector3(side * W * 0.44, top, -D * 0.1),
        new Vector3(side * W * 0.62, top + H * 0.62, -D * 0.2),
        new Vector3(side * W * (0.62 + MONARCH_PAULDRON), top + H * 0.7, -D * 0.2),
        new Vector3(side * W * (0.78 + MONARCH_PAULDRON), top + H * 0.42, -D * 0.12),
      ];
      taperedPath(scene, "monarchPauldron", pts, W * MONARCH_PAULDRON_THICK, body.torso, bone, added);
      for (let k = 0; k < 3; k++) {
        const at = Vector3.Lerp(pts[1], pts[2], 0.2 + k * 0.3);
        spikeOut(scene, body.torso, at.add(new Vector3(0, W * 0.05, 0)), new Vector3(side * 0.25, 1, 0), W * 0.2, bone, added);
      }
    }
  }
  const spikeLen = headSize * EVIL_SPIKE;
  if (style.spikes) {
    // Dark guards on the forearms and shins, cream spikes standing off them; a spike off each shoulder
    const guard = mf.get("cloth", style.cloth.scale(1.4), { emissiveIntensity: EVIL_GLOW });
    for (const limb of [body.leftLowerArm, body.rightLowerArm, body.leftLowerLeg, body.rightLowerLeg]) {
      const e = limb.getBoundingInfo().boundingBox.extendSize;
      const r = Math.max(e.x, e.z);
      const band = MeshBuilder.CreateCylinder("evilGuard", { height: e.y * 1.1, diameter: r * 2.5, tessellation: 6 }, scene);
      band.position.y = -e.y * 0.2;
      keep(band, limb, guard);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, -1]] as const) {
        spikeOut(scene, limb, new Vector3(dx * r * 1.15, -e.y * 0.2, dz * r * 1.15), new Vector3(dx, 0.35, dz), spikeLen, bone, added);
      }
    }
    for (const arm of [body.leftUpperArm, body.rightUpperArm]) {
      const e = arm.getBoundingInfo().boundingBox.extendSize;
      spikeOut(scene, arm, new Vector3(0, e.y * 0.8, 0), new Vector3(0, 1, -0.3), spikeLen * 1.1, bone, added);
    }
  }
  if (style.wraps) {
    // Pale bandage bands wound round the shins
    const wrap = mf.get("cloth", new Color3(0.84, 0.82, 0.76), { emissiveIntensity: EVIL_BONE_GLOW });
    for (const shin of [body.leftLowerLeg, body.rightLowerLeg]) {
      const e = shin.getBoundingInfo().boundingBox.extendSize;
      const r = Math.max(e.x, e.z);
      for (let k = 0; k < 5; k++) {
        const ring = MeshBuilder.CreateCylinder("evilWrap", { height: e.y * 0.36, diameter: r * (2.35 - k * 0.06), tessellation: 6 }, scene);
        ring.position.y = e.y * (0.75 - k * 0.38);
        ring.rotation.set(0.12 * (k % 2 ? 1 : -1), k, 0);
        keep(ring, shin, wrap);
      }
    }
  }
  if (style.skirt > 0) {
    const robe = mf.get("cloth", style.rags ? style.cloth : style.legs, { emissiveIntensity: EVIL_GLOW });
    const skirt = hangSkirt(scene, body, "evilBreech", style.skirt, 1.35, robe);
    if (skirt) {
      added.push(skirt);
      // A robe's hem torn into long rags
      const sExt = skirt.getBoundingInfo().boundingBox.extendSize;
      const rim = sExt.x * 2;
      for (let i = 0; i < (style.rags ?? 0); i++) {
        const a = ((i + 0.5) / (style.rags ?? 1)) * Math.PI * 2;
        const drop = sExt.y * 2 * (0.2 + 0.14 * ((i * 5) % 3));
        const rag = MeshBuilder.CreateCylinder("evilRag", { height: drop, diameterTop: rim * 0.42, diameterBottom: 0, tessellation: 3 }, scene);
        rag.position.set(Math.sin(a) * rim * 0.4, -sExt.y - drop / 2, Math.cos(a) * rim * 0.4);
        rag.rotation.y = a;
        keep(rag, skirt, robe);
      }
    }
  }
  if (style.harness) {
    const glow = scene.getGlowLayerByName("glow");
    for (const m of [...added, ...body.allMeshes]) for (const k of [m, ...m.getChildMeshes(false)]) if (k.material === bone) glow?.addExcludedMesh(k as Mesh);
  }
  return added;
}

/** Dresses the super peasant as a giant farmhand (see STRAW_*, SACK_*): a spiky straw mop swept up and back, an off-white sack tunic with a rope belt. */
function dressSuperPeasant(scene: Scene, body: ArticulatedBody): Mesh[] {
  const added: Mesh[] = [];
  const mf = getMaterialFactory();
  // The sack is the body's own cloth turned off-white and matte; legs go bare team skin
  body.bodyMaterial.baseColor = SACK_COLOR;
  body.bodyMaterial.metallic = 0;
  body.bodyMaterial.roughness = 0.85;
  body.bodyMaterial.emissiveColor = SACK_COLOR.scale(SACK_GLOW);
  const sack = mf.get("cloth", SACK_COLOR.scale(0.94), { emissiveIntensity: SACK_GLOW });
  for (const leg of [body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) leg.material = body.skinMaterial;
  for (const mesh of [...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr]FootM$/.test(mesh.name)) mesh.material = body.skinMaterial;
  }
  const skirt = hangSkirt(scene, body, "sackSkirt", SACK_SKIRT, 1.5, sack);
  if (skirt) added.push(skirt);
  // A thick rope belt round the waist
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const rope = MeshBuilder.CreateTorus("sackRope", { diameter: W * 0.98, thickness: W * 0.11, tessellation: 10 }, scene);
  rope.scaling.z = (D * 1.1) / (W * 0.98);
  rope.position.set(0, chest.position.y - H * 0.4, 0);
  rope.material = mf.get("cloth", SACK_ROPE, { emissiveIntensity: SACK_GLOW });
  rope.convertToFlatShadedMesh();
  rope.parent = body.torso;
  added.push(rope);
  // The straw mop: a cap on the crown, then locks fanned round it, each a long tapered spike swept up and back, the front ones hanging over the brow
  const head = body.headMesh;
  const hExt = head.getBoundingInfo().boundingBox.extendSize;
  const headSize = hExt.y * 2;
  const straw = mf.get("cloth", STRAW_COLOR, { emissiveIntensity: STRAW_GLOW });
  // The block head's crown and back are boxed in straw (a sphere left its corners bare), a fringe over the brow
  const cap = MeshBuilder.CreateBox("strawCap", { width: hExt.x * 2.2, height: headSize * 0.36, depth: hExt.z * 2.2 }, scene);
  cap.position.y = headSize * 0.36;
  const back = MeshBuilder.CreateBox("strawBack", { width: hExt.x * 2.2, height: headSize * 0.8, depth: hExt.z * 0.5 }, scene);
  back.position.set(0, headSize * 0.05, -hExt.z * 0.9);
  const fringe = MeshBuilder.CreateBox("strawFringe", { width: hExt.x * 2.1, height: headSize * 0.16, depth: hExt.z * 0.3 }, scene);
  fringe.position.set(0, headSize * 0.24, hExt.z * 1.0);
  for (const m of [cap, back, fringe]) {
    m.convertToFlatShadedMesh();
    m.material = straw;
    m.parent = head;
    added.push(m);
  }
  for (let i = 0; i < STRAW_LOCKS; i++) {
    // Rooted over the crown box in a jittered grid; every lock rises and sweeps back, the front row hanging forward over the brow
    const col = (i % 4) / 3 - 0.5, row = Math.floor(i / 4) / Math.max(1, Math.floor((STRAW_LOCKS - 1) / 4)) - 0.5;
    const root = new Vector3(col * hExt.x * 1.7, headSize * 0.5, row * -hExt.z * 1.7);
    const front = row < -0.4;
    const dir = (front ? new Vector3(col * 0.6, 0.35, 1) : new Vector3(col * 1.4, 1, -STRAW_SWEEP * (1 + row))).normalize();
    const len = headSize * STRAW_LOCK * (front ? 0.55 : 0.85 + 0.35 * ((i * 5) % 4) / 3);
    const tip = root.add(dir.scale(len));
    taperedPath(scene, "strawLock", [root, root.add(tip).scale(0.5).add(new Vector3(0, len * 0.1, 0)), tip], headSize * 0.42, head, straw, added);
  }
  return added;
}

/** Dresses the cactus in a full-length spiked cactus suit (see CACTUS_*): green robe, sleeves and face-window hood, brown spines all over, lilac flowers. */
function dressCactus(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  // The suit is the body's own cloth turned green, so the tunic hem hung later follows it
  body.bodyMaterial.baseColor = Color3.Lerp(CACTUS_GREEN, teamColor.scale(0.3), 0.08);
  const green = body.bodyMaterial;
  const spineMat = getMaterialFactory().get("cloth", CACTUS_SPINE_COLOR, { emissive: CACTUS_SPINE_COLOR.scale(0.15) });
  const headSize = body.headMesh.getBoundingInfo().boundingBox.extendSize.y * 2;
  const spineTall = headSize * CACTUS_SPINE;
  // A four-sided spine on a parent, at a point on its surface, pointing out along `out` (unit, horizontal or not)
  const spine = (parent: Mesh | ArticulatedBody["hip"], at: Vector3, out: Vector3): void => {
    const s = MeshBuilder.CreateCylinder("cactusSpine", { height: spineTall, diameterTop: 0, diameterBottom: spineTall * 0.85, tessellation: 4 }, scene);
    s.parent = parent;
    s.position.copyFrom(at.add(out.scale(spineTall * 0.35)));
    // The cylinder's +y turned onto `out`: pitch it off upright, then yaw it round
    s.rotation.set(Math.acos(Math.max(-1, Math.min(1, out.y))), Math.atan2(out.x, out.z), 0);
    s.material = spineMat;
    s.convertToFlatShadedMesh();
    added.push(s);
  };
  // Arms go green sleeves, wider than the arm
  for (const arm of [body.leftUpperArm, body.rightUpperArm, body.leftLowerArm, body.rightLowerArm]) {
    arm.scaling.x *= CACTUS_SLEEVE;
    arm.scaling.z *= CACTUS_SLEEVE;
    arm.material = green;
    const ext = arm.getBoundingInfo().boundingBox.extendSize;
    const r = Math.max(ext.x * arm.scaling.x, ext.z * arm.scaling.z);
    const len = ext.y * 2 * arm.scaling.y;
    const holder = arm.parent as Mesh;
    for (let i = 0; i < CACTUS_SLEEVE_SPINES; i++) {
      const a = i * 2.3 + (arm === body.leftUpperArm || arm === body.leftLowerArm ? 0.7 : 0);
      const out = new Vector3(Math.sin(a), 0, Math.cos(a));
      spine(holder, arm.position.add(new Vector3(out.x * r, len * (0.3 - 0.3 * i), out.z * r)), out);
    }
  }
  // [S] 447 fat spiked cactus sleeves over the forearms, past the hands (wildWestDress CACTUS_SLEEVE)
  added.push(...cactusSleeves(scene, body, green, spineMat));
  added.push(...cactusBoots(scene, body));
  // [R] 451 the robe to the knee with its regular spike grid, the shoulder and hem flowers, the hands hidden in the mittens (wildWestDress CACTUS_ROBE)
  added.push(...cactusRobe(scene, body, green, spineMat));
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  const bodiceTop = W * 1.12, depthScale = (D * 1.3) / W;
  // Hood: a blocky green shell over the head, its arc gap on the face (+z, see dressReaper), into a mantle over the shoulders
  const hood = MeshBuilder.CreateSphere(`${body.headMesh.name}_cactusHood`, { diameter: 1, segments: 5, arc: 1 - CACTUS_HOOD_OPEN, sideOrientation: Mesh.DOUBLESIDE }, scene);
  hood.scaling.set(headSize * CACTUS_HOOD, headSize * CACTUS_HOOD * 1.15, headSize * CACTUS_HOOD);
  hood.rotation.y = -Math.PI / 2 + Math.PI * CACTUS_HOOD_OPEN;
  hood.position.set(0, headSize * 0.1, -headSize * 0.08);
  hood.material = green;
  hood.convertToFlatShadedMesh();
  hood.parent = body.headMesh;
  added.push(hood);
  const mantle = MeshBuilder.CreateCylinder(`${body.headMesh.name}_cactusMantle`, { height: headSize * 0.5, diameterTop: headSize * 1.2, diameterBottom: bodiceTop * 1.02, tessellation: 8 }, scene);
  mantle.position.set(0, chest.position.y + H * 0.48, -D * 0.05);
  mantle.scaling.z = depthScale;
  mantle.material = green;
  mantle.convertToFlatShadedMesh();
  mantle.parent = body.torso;
  added.push(mantle);
  const hoodR = headSize * CACTUS_HOOD * 0.5;
  for (let i = 0; i < CACTUS_HOOD_SPINES; i++) {
    // [S] 452 a ring of 8 round the hood's sides and back (the face window, +z, left clear), then 4 over the crown
    const ring = i < 8;
    const a = ring ? Math.PI * 0.25 + (Math.PI * 1.5 * i) / 7 : (Math.PI / 2) * (i - 8) + Math.PI / 4;
    const tilt = ring ? 1.35 : 0.55;
    const out = new Vector3(Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt));
    spine(body.headMesh, new Vector3(0, headSize * 0.1, -headSize * 0.08).add(out.scale(hoodR)), out);
  }
  // [R] 451 a big salmon-pink flower on the hood's crown (wildWestDress CACTUS_ROBE)
  added.push(...cactusFlower(scene, body.headMesh, new Vector3(headSize * 0.08, headSize * 0.1 + hoodR * 1.02, headSize * 0.12), 0.85, headSize * CACTUS_ROBE.hoodFlower));
  return added;
}

/** Dresses the reaper as a robed skeleton (see REAPER_*): bone skull, hands, shins and feet; a deep forward cowl; a robe with wide sleeves and a ragged hem. */
function dressReaper(scene: Scene, body: ArticulatedBody, teamColor: Color3): Mesh[] {
  const added: Mesh[] = [];
  const bone = skeletonBone();
  const robe =getMaterialFactory().getCloth(Color3.Lerp(REAPER_CLOTH, teamColor.scale(0.45), REAPER_TEAM));
  const flesh = new Set<Material | null>([body.bodyMaterial, body.skinMaterial]);
  // Everything the body wore goes robe, hands and feet go bone
  for (const mesh of [...body.allMeshes, ...body.leftElbow.getChildMeshes(false), ...body.rightElbow.getChildMeshes(false), ...body.leftKnee.getChildMeshes(false), ...body.rightKnee.getChildMeshes(false)]) {
    if (/_[lr](Hand|HandM|FootM)$/.test(mesh.name)) mesh.material = bone;
    else if (flesh.has(mesh.material)) mesh.material = robe;
  }
  // Wide sleeves to the wrist; bone legs, thin as a skeleton's, under the skirt
  for (const arm of [body.leftUpperArm, body.rightUpperArm, body.leftLowerArm, body.rightLowerArm]) {
    arm.scaling.x *= REAPER_SLEEVE;
    arm.scaling.z *= REAPER_SLEEVE;
    arm.material = robe;
  }
  for (const leg of [body.leftUpperLeg, body.rightUpperLeg, body.leftLowerLeg, body.rightLowerLeg]) {
    leg.scaling.x *= SKELETON_LIMB;
    leg.scaling.z *= SKELETON_LIMB;
    leg.material = bone;
  }
  // [S] 441 the robe is a straight narrow coat to mid-thigh with a torn hem, not a bell (spookyDress REAPER_ROBE)
  const chest = body.torsoMesh;
  const ext = chest.getBoundingInfo().boundingBox.extendSize;
  const W = ext.x * 2 * chest.scaling.x, H = ext.y * 2 * chest.scaling.y, D = ext.z * 2 * chest.scaling.z;
  added.push(...reaperRobe(scene, body, robe));
  // Skull in the cowl: the head goes bone, the cowl shell round it opens wide to the face (the giant stands side-on in the lineup, so the bone face must clear the cowl in profile), its crown pulled up into a peak
  body.headMesh.material = bone;
  const headSize = body.headMesh.getBoundingInfo().boundingBox.extendSize.y * 2;
  const cowl = MeshBuilder.CreateSphere(`${body.headMesh.name}_cowl`, { diameter: 1, segments: 10, arc: 1 - REAPER_HOOD_OPEN, sideOrientation: Mesh.DOUBLESIDE }, scene);
  cowl.scaling.set(headSize * REAPER_HOOD, headSize * REAPER_HOOD * 1.12, headSize * REAPER_HOOD * 1.05);
  // The sphere's arc gap opens on the face (+z): until 252 it was turned half a turn the wrong way, the opening at the back of the head and the face walled in
  cowl.rotation.y = -Math.PI / 2 + Math.PI * REAPER_HOOD_OPEN;
  cowl.position.set(0, headSize * 0.08, headSize * REAPER_HOOD_FORWARD);
  cowl.material = robe;
  cowl.convertToFlatShadedMesh();
  cowl.parent = body.headMesh;
  added.push(cowl);
  // The skull's long bone jaw thrust out of the cowl under the bead eyes, REAPER_JAW heads wide at the cheek narrowing down and forward, REAPER_JAW_LONG heads long,
  // standing proud of the cowl's rim so the face reads in profile as well as from the front
  const jaw = MeshBuilder.CreateCylinder(`${body.headMesh.name}_reaperJaw`, { height: headSize * REAPER_JAW_LONG, diameterTop: headSize * REAPER_JAW, diameterBottom: headSize * REAPER_JAW * 0.55, tessellation: 6 }, scene);
  jaw.scaling.z = 0.75;
  jaw.rotation.x = 0.35;
  jaw.position.set(0, -headSize * 0.32, headSize * 0.36);
  jaw.material = bone;
  jaw.convertToFlatShadedMesh();
  jaw.parent = body.headMesh;
  added.push(jaw);
  const peak = MeshBuilder.CreateCylinder(`${body.headMesh.name}_cowlPeak`, { height: headSize * 0.6, diameterTop: 0, diameterBottom: headSize * 0.9, tessellation: 7 }, scene);
  peak.position.set(0, headSize * 0.78, -headSize * 0.12);
  peak.rotation.x = -0.55;
  peak.material = robe;
  peak.convertToFlatShadedMesh();
  peak.parent = body.headMesh;
  added.push(peak);
  const mantle = MeshBuilder.CreateCylinder(`${body.headMesh.name}_mantle`, { height: headSize * 0.5, diameterTop: headSize * 1.1, diameterBottom: W * 1.14, tessellation: 8 }, scene);
  mantle.position.set(0, chest.position.y + H * 0.48, -D * 0.05);
  mantle.scaling.z = (D * 1.35) / (W * 1.14);
  mantle.material = robe;
  mantle.convertToFlatShadedMesh();
  mantle.parent = body.torso;
  added.push(mantle);
  return added;
}

function applyMaterialPreset(
  body: ReturnType<typeof buildArticulatedBody>,
  visual: UnitVisualConfig,
  bodyColor: Color3,
  skinColor: Color3,
  presetWeight: number,
  skinGlow: number,
): void {
  const tint = resolveMaterialTint(visual.materialPreset ?? "default", bodyColor, skinColor, presetWeight);
  body.bodyMaterial.baseColor = tint.bodyDiffuse;
  body.bodyMaterial.emissiveColor = tint.bodyEmissive;
  body.bodyMaterial.metallic = tint.metallic * BODY_METAL_WEIGHT;
  body.bodyMaterial.roughness = tint.roughness;
  body.bodyMaterial.alpha = tint.alpha;
  const warmSkin = skinColor.r > skinColor.g && skinColor.r > skinColor.b;
  body.skinMaterial.baseColor = warmSkin ? new Color3(tint.skinDiffuse.r * WARM_SKIN_RED, tint.skinDiffuse.g + WARM_SKIN_GREEN_LIFT, tint.skinDiffuse.b * WARM_SKIN_BLUE + WARM_SKIN_BLUE_LIFT) : tint.skinDiffuse;
  // Only the part of the team colour above its weakest channel glows: the whole colour would wash the skin toward white.
  // Blue glows half again as strongly, so blue skin is a clear sky blue and not a teal grey; red skin has next to no blue above its weakest channel and is unchanged.
  const grey = Math.min(skinColor.r, skinColor.g, skinColor.b);
  body.skinMaterial.emissiveColor = tint.skinEmissive.add(new Color3(skinColor.r - grey, skinColor.g - grey, (skinColor.b - grey) * SKIN_GLOW_BLUE).scale(skinGlow * (warmSkin ? WARM_SKIN_GLOW : 1))).add(new Color3(0, 0, warmSkin && skinGlow > 0 ? WARM_SKIN_GLOW_BLUE : 0));
}

interface MaterialTint {
  bodyDiffuse: Color3;
  bodyEmissive: Color3;
  skinDiffuse: Color3;
  skinEmissive: Color3;
  alpha: number;
  metallic: number;
  roughness: number;
}

function resolveMaterialTint(materialPreset: MaterialPreset, bodyColor: Color3, skinColor: Color3, presetWeight: number): MaterialTint {
  const skinBase = skinColor;
  // Skin is the team color (TABS); presets only nudge it a little toward their flesh tone.
  const fleshWeight = skinColor.r > skinColor.g && skinColor.r > skinColor.b ? WARM_SKIN_FLESH_WEIGHT : SKIN_FLESH_WEIGHT;
  const flesh = (target: Color3, amount: number) => Color3.Lerp(skinBase, target, amount * fleshWeight);
  const zero = new Color3(0, 0, 0);
  const blend = (target: Color3, amount: number) => Color3.Lerp(bodyColor, target, amount * presetWeight);
  // Defaults: cloth-like (non-metallic, fairly rough)
  const base = { metallic: 0.0, roughness: 0.9 };
  switch (materialPreset) {
    case "tribal_hide":
      return { ...base, roughness: 0.85, bodyDiffuse: blend(new Color3(0.46, 0.32, 0.2), 0.58), bodyEmissive: new Color3(0.01, 0.01, 0.0), skinDiffuse: flesh(new Color3(0.84, 0.74, 0.62), 0.16), skinEmissive: zero, alpha: 1 };
    case "medieval_steel":
      return { metallic: 0.8, roughness: 0.3, bodyDiffuse: blend(new Color3(0.62, 0.64, 0.68), 0.46), bodyEmissive: new Color3(0.01, 0.01, 0.01), skinDiffuse: flesh(new Color3(0.9, 0.84, 0.76), 0.12), skinEmissive: zero, alpha: 1 };
    case "ancient_bronze":
      return { metallic: 0.7, roughness: 0.35, bodyDiffuse: blend(new Color3(0.72, 0.56, 0.28), 0.5), bodyEmissive: new Color3(0.02, 0.01, 0.0), skinDiffuse: flesh(new Color3(0.92, 0.8, 0.68), 0.16), skinEmissive: zero, alpha: 1 };
    case "viking_fur":
      return { ...base, roughness: 0.85, bodyDiffuse: blend(new Color3(0.5, 0.4, 0.28), 0.54), bodyEmissive: zero, skinDiffuse: flesh(new Color3(0.88, 0.78, 0.68), 0.14), skinEmissive: zero, alpha: 1 };
    case "dynasty_lacquer":
      return { metallic: 0.15, roughness: 0.35, bodyDiffuse: blend(new Color3(0.62, 0.16, 0.14), 0.5), bodyEmissive: new Color3(0.02, 0.0, 0.0), skinDiffuse: flesh(new Color3(0.92, 0.84, 0.72), 0.12), skinEmissive: zero, alpha: 1 };
    case "renaissance_velvet":
      return { ...base, roughness: 0.92, bodyDiffuse: blend(new Color3(0.38, 0.32, 0.52), 0.48), bodyEmissive: new Color3(0.01, 0.01, 0.02), skinDiffuse: flesh(new Color3(0.9, 0.82, 0.74), 0.12), skinEmissive: zero, alpha: 1 };
    case "pirate_tar":
      return { metallic: 0.05, roughness: 0.7, bodyDiffuse: blend(new Color3(0.24, 0.18, 0.14), 0.62), bodyEmissive: new Color3(0.01, 0.01, 0.0), skinDiffuse: flesh(new Color3(0.84, 0.68, 0.55), 0.14), skinEmissive: zero, alpha: 1 };
    case "wildwest_leather":
      return { ...base, roughness: 0.8, bodyDiffuse: blend(new Color3(0.46, 0.3, 0.18), 0.54), bodyEmissive: zero, skinDiffuse: flesh(new Color3(0.86, 0.72, 0.6), 0.14), skinEmissive: zero, alpha: 1 };
    case "legacy_toy":
      return { metallic: 0.1, roughness: 0.5, bodyDiffuse: blend(new Color3(0.74, 0.74, 0.74), 0.4), bodyEmissive: new Color3(0.01, 0.01, 0.01), skinDiffuse: flesh(new Color3(0.92, 0.86, 0.8), 0.08), skinEmissive: zero, alpha: 1 };
    case "good_gold":
      return { metallic: 0.85, roughness: 0.2, bodyDiffuse: blend(new Color3(0.92, 0.82, 0.56), 0.48), bodyEmissive: new Color3(0.04, 0.03, 0.01), skinDiffuse: flesh(new Color3(0.98, 0.9, 0.8), 0.2), skinEmissive: zero, alpha: 1 };
    case "evil_void":
      return { metallic: 0.2, roughness: 0.6, bodyDiffuse: blend(new Color3(0.3, 0.22, 0.42), 0.62), bodyEmissive: new Color3(0.03, 0.01, 0.05), skinDiffuse: flesh(new Color3(0.82, 0.72, 0.84), 0.14), skinEmissive: zero, alpha: 0.98 };
    case "secret_hero":
      return { metallic: 0.6, roughness: 0.3, bodyDiffuse: blend(new Color3(0.92, 0.84, 0.45), 0.45), bodyEmissive: new Color3(0.08, 0.06, 0.01), skinDiffuse: flesh(new Color3(0.98, 0.92, 0.82), 0.25), skinEmissive: zero, alpha: 1 };
    case "secret_ghost":
      return { metallic: 0.1, roughness: 0.3, bodyDiffuse: blend(new Color3(0.82, 0.78, 0.96), 0.55), bodyEmissive: new Color3(0.06, 0.04, 0.08), skinDiffuse: flesh(new Color3(0.9, 0.9, 1.0), 0.4), skinEmissive: new Color3(0.02, 0.02, 0.04), alpha: 0.94 };
    case "secret_ice":
      return { metallic: 0.15, roughness: 0.2, bodyDiffuse: blend(new Color3(0.62, 0.88, 0.98), 0.6), bodyEmissive: new Color3(0.03, 0.06, 0.08), skinDiffuse: flesh(new Color3(0.88, 0.96, 1.0), 0.45), skinEmissive: zero, alpha: 1 };
    case "secret_frost":
      // One whole-body material in the team colour itself (no pale blend; skin unblended), a little smoother, with a faint cool self-light
      // 551.1b: the code value squared (LESSONS 1: PBR colours are linear), as the team garments are, or the trunk and legs render pale
      return { ...base, roughness: 0.7, bodyDiffuse: new Color3(bodyColor.r ** 2, bodyColor.g ** 2, bodyColor.b ** 2), bodyEmissive: new Color3(0.0, 0.01, 0.02), skinDiffuse: skinBase, skinEmissive: zero, alpha: 1 };
    case "secret_nature":
      return { ...base, roughness: 0.85, bodyDiffuse: blend(new Color3(0.4, 0.54, 0.28), 0.6), bodyEmissive: new Color3(0.02, 0.04, 0.01), skinDiffuse: flesh(new Color3(0.68, 0.58, 0.46), 0.35), skinEmissive: zero, alpha: 1 };
    case "secret_bone":
      return { ...base, roughness: 0.5, bodyDiffuse: blend(new Color3(0.88, 0.84, 0.76), 0.58), bodyEmissive: new Color3(0.03, 0.03, 0.02), skinDiffuse: flesh(new Color3(0.92, 0.88, 0.8), 0.3), skinEmissive: zero, alpha: 1 };
    case "secret_demon":
      return { metallic: 0.3, roughness: 0.5, bodyDiffuse: blend(new Color3(0.56, 0.16, 0.12), 0.62), bodyEmissive: new Color3(0.06, 0.02, 0.01), skinDiffuse: flesh(new Color3(0.88, 0.66, 0.58), 0.15), skinEmissive: zero, alpha: 1 };
    case "secret_holy":
      return { metallic: 0.5, roughness: 0.25, bodyDiffuse: blend(new Color3(0.94, 0.9, 0.72), 0.42), bodyEmissive: new Color3(0.05, 0.04, 0.01), skinDiffuse: flesh(new Color3(0.98, 0.9, 0.8), 0.22), skinEmissive: zero, alpha: 1 };
    case "secret_bandit":
      return { ...base, roughness: 0.75, bodyDiffuse: blend(new Color3(0.24, 0.24, 0.28), 0.55), bodyEmissive: zero, skinDiffuse: flesh(new Color3(0.8, 0.66, 0.56), 0.12), skinEmissive: zero, alpha: 1 };
    case "secret_beast":
      return { ...base, roughness: 0.85, bodyDiffuse: blend(new Color3(0.48, 0.52, 0.24), 0.55), bodyEmissive: zero, skinDiffuse: flesh(new Color3(0.78, 0.68, 0.5), 0.2), skinEmissive: zero, alpha: 1 };
    case "secret_pirate":
      return { metallic: 0.05, roughness: 0.7, bodyDiffuse: blend(new Color3(0.3, 0.18, 0.14), 0.58), bodyEmissive: new Color3(0.02, 0.01, 0.0), skinDiffuse: flesh(new Color3(0.84, 0.68, 0.55), 0.14), skinEmissive: zero, alpha: 1 };
    case "secret_festive":
      return { ...base, roughness: 0.8, bodyDiffuse: blend(new Color3(0.34, 0.6, 0.28), 0.46), bodyEmissive: new Color3(0.02, 0.03, 0.01), skinDiffuse: flesh(new Color3(0.94, 0.82, 0.72), 0.12), skinEmissive: zero, alpha: 1 };
    case "secret_royal":
      return { metallic: 0.4, roughness: 0.4, bodyDiffuse: blend(new Color3(0.62, 0.18, 0.18), 0.52), bodyEmissive: new Color3(0.03, 0.01, 0.0), skinDiffuse: flesh(new Color3(0.92, 0.82, 0.74), 0.15), skinEmissive: zero, alpha: 1 };
    default:
      return { ...base, bodyDiffuse: bodyColor, bodyEmissive: zero, skinDiffuse: skinBase, skinEmissive: zero, alpha: 1 };
  }
}

/** Hangs the tribal hide tunic on a bare man (spec at TUNIC): trunk wrap below the shoulders, skirt to mid-thigh with ragged points, one strap over the right shoulder. */
function dressTribalTunic(scene: Scene, body: ArticulatedBody): Mesh[] {
  const added: Mesh[] = [];
  const hide = getMaterialFactory().get("cloth", TUNIC_COLOR, { emissiveIntensity: 0.15 });
  const trunk = body.neck.position.y;
  const thigh = Math.abs(body.leftKnee.position.y);
  const shoulderX = Math.abs(body.rightShoulder.position.x);
  const side = Math.sign(body.rightShoulder.position.x) || 1;
  const chest = body.torsoMesh.getBoundingInfo().boundingBox.extendSize;
  const depth = chest.z * body.torsoMesh.scaling.z;
  // The trunk wrap: a faceted sleeve round the whole trunk (its bounding half widths a skin out, so no corner of the wedge pokes through), from just over the
  // waist to TUNIC.top of the trunk, a little narrower at the waist
  // Read off the trunk's own vertices in the torso joint's frame (the torso wedge and the shoulder yoke hull that is the trunk's real silhouette, each with its
  // own offset, lean and scale; bounding boxes go stale once the body builder reshapes the chest): the box they fill below the shoulders, and the widest
  // half width below the trunk's middle for the wrap's foot
  let minX = Infinity, maxXs = -Infinity, minZ = Infinity, maxZs = -Infinity, lowX = 0;
  body.torso.computeWorldMatrix(true);
  const toTorso = body.torso.getWorldMatrix().clone().invert();
  for (const part of body.torso.getChildMeshes(true).filter((m) => m === body.torsoMesh || /_yoke$/.test(m.name))) {
    const local = part.computeWorldMatrix(true).multiply(toTorso);
    const at = part.getVerticesData(VertexBuffer.PositionKind) ?? [];
    for (let v = 0; v < at.length; v += 3) {
      const p = Vector3.TransformCoordinates(new Vector3(at[v], at[v + 1], at[v + 2]), local);
      if (p.y > trunk * 0.92) continue;
      minX = Math.min(minX, p.x); maxXs = Math.max(maxXs, p.x);
      minZ = Math.min(minZ, p.z); maxZs = Math.max(maxZs, p.z);
      if (p.y < trunk * 0.45) lowX = Math.max(lowX, Math.abs(p.x));
    }
  }
  if (!Number.isFinite(minX)) { minX = -chest.x; maxXs = chest.x; minZ = -depth; maxZs = depth; }
  const midX = (minX + maxXs) * 0.5, midZ = (minZ + maxZs) * 0.5;
  const maxX = (maxXs - minX) * 0.5, maxZ = (maxZs - minZ) * 0.5;
  const halfX = maxX * 1.06;
  const halfZ = maxZ * 1.08;
  const wrapLong = trunk * (TUNIC.top + 0.04);
  // Four-sided and turned an eighth so its faces lie on the trunk's faces: the trunk is a box in section, and a round sleeve its own width left the corners out
  const SQ = Math.SQRT2;
  const wrap = MeshBuilder.CreateCylinder("tunicWrap", { height: wrapLong, diameterTop: 2 * halfX * SQ, diameterBottom: 2 * Math.max(lowX * 1.06, halfX * 0.7) * SQ, tessellation: 4 }, scene);
  wrap.rotation.y = Math.PI / 4;
  wrap.bakeCurrentTransformIntoVertices();
  wrap.scaling.z = halfZ / halfX;
  wrap.position.set(midX, wrapLong * 0.5 - trunk * 0.04, midZ);
  wrap.material = hide;
  wrap.convertToFlatShadedMesh();
  added.push(wrap);
  // The skirt: a flared faceted sleeve from the waist to mid-thigh, round the loincloth block
  const pelvis = body.hip.getChildMeshes(true).find((m) => /_pelvis$/.test(m.name));
  const pelvisHalf = pelvis ? pelvis.getBoundingInfo().boundingBox.extendSize : chest;
  const skirtTop = Math.max(halfX * 0.92, pelvisHalf.x * 1.12);
  const skirtLong = thigh * TUNIC.skirt + trunk * 0.06;
  const skirt = MeshBuilder.CreateCylinder("tunicSkirt", { height: skirtLong, diameterTop: 2 * skirtTop * SQ, diameterBottom: 2 * skirtTop * TUNIC.flare * SQ, tessellation: 4 }, scene);
  skirt.rotation.y = Math.PI / 4;
  skirt.bakeCurrentTransformIntoVertices();
  skirt.scaling.z = Math.max(halfZ, pelvisHalf.z * 1.15) / skirtTop;
  skirt.position.set(midX, trunk * 0.06 - skirtLong * 0.5, midZ);
  skirt.material = hide;
  skirt.convertToFlatShadedMesh();
  added.push(skirt);
  // Ragged hem: flat points hanging off the skirt's foot round its front, sides and back
  for (let i = 0; i < TUNIC.tatters; i++) {
    const a = (i / TUNIC.tatters) * Math.PI * 2 + 0.4;
    const point = MeshBuilder.CreateCylinder("tunicTatter", { height: thigh * 0.22, diameterTop: 0, diameterBottom: chest.x * 0.55, tessellation: 3 }, scene);
    point.scaling.z = 0.3;
    point.rotation.set(Math.PI, -a, 0);
    point.position.set(Math.sin(a) * skirtTop * TUNIC.flare * 0.92, trunk * 0.06 - skirtLong - thigh * 0.09, Math.cos(a) * skirtTop * skirt.scaling.z * TUNIC.flare * 0.92);
    point.material = hide;
    point.parent = body.torso;
    point.convertToFlatShadedMesh();
    added.push(point);
  }
  // The strap: a band over the right shoulder from the wrap's top at the chest to its top at the back
  const strapWide = shoulderX * TUNIC.strap * 2;
  const over = MeshBuilder.CreateBox("tunicStrap", { width: strapWide, height: trunk * 0.06, depth: depth * 2.5 }, scene);
  over.position.set(side * shoulderX * 0.5, trunk * 1.0, 0);
  over.material = hide;
  over.parent = body.torso;
  added.push(over);
  for (const face of [-1, 1]) {
    const drop = MeshBuilder.CreateBox("tunicStrap", { width: strapWide, height: trunk * 0.3, depth: trunk * 0.05 }, scene);
    drop.position.set(side * shoulderX * 0.5, trunk * 0.86, face * depth * 1.2);
    drop.material = hide;
    drop.parent = body.torso;
    added.push(drop);
  }
  for (const mesh of [wrap, skirt]) mesh.parent = body.torso;
  return added;
}

/** Hangs the tribal hide cape on a bare man's back (spec at HIDE_CAPE): a faceted slab from the shoulders to the thigh, pointed hem, a flap over each shoulder. */
function dressTribalCape(scene: Scene, body: ArticulatedBody): Mesh[] {
  const added: Mesh[] = [];
  const hide = getMaterialFactory().get("cloth", HIDE_CAPE_COLOR, { emissiveIntensity: 0.16 });
  const trunk = body.neck.position.y;
  const thigh = Math.abs(body.leftKnee.position.y);
  const shoulderX = Math.abs(body.rightShoulder.position.x);
  const chest = body.torsoMesh.getBoundingInfo().boundingBox.extendSize;
  const depth = chest.z * body.torsoMesh.scaling.z;
  const top = trunk * 1.02;
  const foot = -thigh * HIDE_CAPE.drop;
  const halfWide = shoulderX * HIDE_CAPE.wide;
  const halfTall = (top - foot) * 0.5;
  const halfThick = depth * HIDE_CAPE.thick * 0.5;
  // The slab: a faceted ball pressed flat and stretched to the back's span, every vertex pushed in or out by its own share, narrower at the neck
  const slab = MeshBuilder.CreateIcoSphere("hideCape", { radius: 1, subdivisions: 1, flat: true }, scene);
  const at = slab.getVerticesData(VertexBuffer.PositionKind);
  if (at) {
    for (let v = 0; v < at.length; v += 3) {
      const seed = Math.sin(Math.round(at[v] * 89 + at[v + 1] * 53 + at[v + 2] * 37) * 311.7 + 41.3) * 43758.5453;
      const k = 1 - HIDE_CAPE.jitter + 2 * HIDE_CAPE.jitter * (seed - Math.floor(seed));
      const neckIn = 0.8 + 0.2 * (1 - (at[v + 1] + 1) * 0.5);
      at[v] = at[v] * halfWide * neckIn * k;
      at[v + 1] = Math.max(-0.9, Math.min(0.95, at[v + 1])) * halfTall;
      at[v + 2] = at[v + 2] * halfThick * k;
    }
    slab.setVerticesData(VertexBuffer.PositionKind, at);
    const normals: number[] = [];
    VertexData.ComputeNormals(at, slab.getIndices() ?? [], normals);
    slab.setVerticesData(VertexBuffer.NormalKind, normals);
    slab.refreshBoundingInfo();
  }
  slab.rotation.x = HIDE_CAPE.tilt;
  slab.position.set(0, (top + foot) * 0.5, -(depth * 1.05 + halfThick) - Math.sin(HIDE_CAPE.tilt) * halfTall * 0.5);
  slab.material = hide;
  slab.parent = body.torso;
  added.push(slab);
  // Pointed tatters hanging off the hem, tips down
  for (let i = 0; i < HIDE_CAPE.points; i++) {
    const x = ((i + 0.5) / HIDE_CAPE.points - 0.5) * 2 * halfWide * 0.85;
    const point = MeshBuilder.CreateCylinder("hideCapePoint", { height: thigh * 0.28, diameterTop: 0, diameterBottom: halfWide * 0.5, tessellation: 3 }, scene);
    point.scaling.z = 0.3;
    point.rotation.x = Math.PI;
    point.position.set(x, foot * 0.9 - thigh * 0.12, 0);
    point.material = hide;
    point.parent = slab;
    point.convertToFlatShadedMesh();
    added.push(point);
  }
  // A pointed flap forward over each shoulder, the hide's corners falling onto the chest
  for (const side of [-1, 1]) {
    const flap = MeshBuilder.CreateCylinder("hideCapeFlap", { height: trunk * 0.4, diameterTop: 0, diameterBottom: shoulderX * 0.8, tessellation: 3 }, scene);
    flap.scaling.z = 0.3;
    flap.rotation.set(Math.PI - 0.45, 0, side * 0.15);
    flap.position.set(side * shoulderX * 0.75, trunk * 0.92, depth * 0.55);
    flap.material = hide;
    flap.parent = body.torso;
    flap.convertToFlatShadedMesh();
    added.push(flap);
  }
  return added;
}
