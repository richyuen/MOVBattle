# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 651   Batch: legacy_1   Consecutive empty: 0   Done: 81/139   Parked: 0
Batches, in order: medieval, dynasty, tribal, farmer, ancient, viking, renaissance, pirate, spooky, wild_west, legacy_1, legacy_2, evil, secret_1, secret_2, secret_3, secret_4, good
<!-- Marks per a checks, b role, c cut-out, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked.
Item file loop/items/<unit id>.md: Verdicts (a b c d with iteration), Forbidden (old look, one line), Attempts (iter | idea | a b c d | kept/reverted), Notes (max 3). -->

## Scoreboard
medieval: bard ++++ D | squire ++++ D | archer ++++ D | healer ++++ D | knight ++++ D | catapult ++++ D | king ++++ D
dynasty: samurai ++++ D | firework_archer ++++ D | monk ++++ D | ninja ++++ D | dragon ++++ D | hwacha ++++ D | monkey_king ++++ D
tribal: clubber ++++ D | protector ++++ D | spear_thrower ++++ D | stoner ++++ D | bone_mage ++++ D | chieftain ++++ D | mammoth ++++ D
farmer: halfling ++++ D | farmer ++++ D | hay_baler ++++ D | potion_seller ++++ D | harvester ++++ D | wheelbarrow ++++ D | scarecrow ++++ D
ancient: shield_bearer ++++ D | sarissa ++++ D | hoplite ++++ D | snake_archer ++++ D | ballista ++++ D | minotaur ++++ D | zeus ++++ D
viking: headbutter ++++ D | ice_archer ++++ D | brawler ++++ D | berserker ++++ D | valkyrie ++++ D | longship ++++ D | jarl ++++ D
renaissance: painter ++++ D | fencer ++++ D | balloon_archer ++++ D | musketeer ++++ D | halberd ++++ D | jouster ++++ D | da_vinci_tank ++++ D
pirate: flintlock ++++ D | blunderbuss ++++ D | bomb_thrower ++++ D | harpooner ++++ D | cannon ++++ D | captain ++++ D | pirate_queen ++++ D
spooky: skeleton_warrior ++++ D | skeleton_archer ++++ D | candlehead ++++ D | vampire ++++ D | pumpkin_catapult ++++ D | swordcaster ++++ D | reaper ++++ D
wild_west: dynamite_thrower ++++ D | miner ++++ D | cactus ++++ D | gunslinger ++++ D | lasso ++++ D | deadeye ++++ D | quick_draw ++++ D
legacy_1: peasant ++++ D | banner_bearer ++++ D | poacher ++++ D | blowdarter ++++ D | pike .... o | barrel_roller .... o | boxer .... o | flag_bearer .... o
legacy_2: pharaoh .... q | wizard .... q | chariot .... q | thor .... q | tank .... q | super_boxer .... q | dark_peasant .... q | super_peasant .... q
evil: shadow_walker .... q | exiled_sentinel .... q | mad_mechanic .... q | void_cultist .... q | tempest_lich .... q | death_bringer .... q | void_monarch .... q
secret_1: ballooner .... q | bomb_on_a_stick .... q | fan_bearer .... q | raptor .... q | the_teacher .... q | jester .... q | ball_n_chain .... q | chu_ko_nu .... q | executioner .... q | shouter .... q
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter651 legacy_1; BASE 50f750a9; designer A peasant+banner_bearer, B poacher+blowdarter)
- 651.0 50f750a9: legacy_1 roles (decoys: stone siege engine, ice caster, lance rider, musket gunner, fire beast) and forbidden looks
- legacy.peasant 65fb9bdd kept, D
- legacy.banner_bearer 6dd1eca4 kept, D
- legacy.poacher b60c445b kept, D
- legacy.blowdarter 55a4725b kept, D
- 4/4 kept, 81 done

## Last scores
roles: peasant, banner_bearer, poacher, blowdarter 3/3 PASS (filler all 3/3)
cutouts: peasant, banner_bearer, poacher 3/3 PASS; blowdarter 2/3 PASS (taken for pike once; filler pike 2/3, others 3/3)
pairs: peasant 3/3 margin 6 PASS; banner_bearer 3/3 margin 9 PASS; poacher 3/3 margin 4 PASS; blowdarter 3/3 margin 6 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: first fix design-shots framing as 652.0 (kit): it frames a unit by its whole box, so the old pike (size 3.35), flag bearer (2.84) and banner bearer (2.88) render as specks; judges could not read them (craft 651, pairs). Then pick pike, barrel_roller, boxer, flag_bearer.
- Kit follow-ups: wheelbarrow crewApple pale stone; longship hulls interpenetrate; da_vinci_tank ctx.crew pilot draws nothing; cannon ball / pumpkin / dynamite / lasso rope never seen leaving the hand; captain's muzzle flash; gunslinger revolverTwin 0.11 m off; deadeye flash 0.13-0.27 m off its muzzle; lasso hwedge legs may not swing.
- Craft judge 630-651 on D units (advice): gunslinger tube guns; quick_draw revolver small; lasso rope through horse; banner bearer's banner hides his head; blowdarter pipe at the cheek; skeleton archer's bow flat; captain's wheel hides head.
