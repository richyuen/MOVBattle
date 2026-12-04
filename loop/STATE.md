# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 640   Batch: renaissance   Consecutive empty: 0   Done: 51/139   Parked: 0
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
renaissance: painter ++++ D | fencer .... o | balloon_archer ++++ D | musketeer ++-+ o | halberd .... o | jouster .... o | da_vinci_tank .... o
pirate: flintlock .... q | blunderbuss .... q | bomb_thrower .... q | harpooner .... q | cannon .... q | captain .... q | pirate_queen .... q
spooky: skeleton_warrior .... q | skeleton_archer .... q | candlehead .... q | vampire .... q | pumpkin_catapult .... q | swordcaster .... q | reaper .... q
wild_west: dynamite_thrower .... q | miner .... q | cactus .... q | gunslinger .... q | lasso .... q | deadeye .... q | quick_draw .... q
legacy_1: peasant .... q | banner_bearer .... q | poacher .... q | blowdarter .... q | pike .... q | barrel_roller .... q | boxer .... q | flag_bearer .... q
legacy_2: pharaoh .... q | wizard .... q | chariot .... q | thor .... q | tank .... q | super_boxer .... q | dark_peasant .... q | super_peasant .... q
evil: shadow_walker .... q | exiled_sentinel .... q | mad_mechanic .... q | void_cultist .... q | tempest_lich .... q | death_bringer .... q | void_monarch .... q
secret_1: ballooner .... q | bomb_on_a_stick .... q | fan_bearer .... q | raptor .... q | the_teacher .... q | jester .... q | ball_n_chain .... q | chu_ko_nu .... q | executioner .... q | shouter .... q
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D

## Focus (iter640 renaissance; BASE b7f35ae4; designer A painter+fencer, B balloon_archer+musketeer) - done
- 640.0 b7f35ae4: renaissance roles and forbidden looks (7 units q -> o)
- renaissance.painter 811b5117 kept, D
- renaissance.fencer 35d36989 reverted (76c34445): pairs 1-2, rerun 2-1, 3 of 6; attempt saved at output/redesign/iter-640/attempts/
- renaissance.balloon_archer adc92126 kept, D (big budget, 2.67 m)
- renaissance.musketeer 79052b5c kept, stays o: cut-out 0/3 (swapped with the old jouster)
- 3/4 kept, 51 done; renaissance left: halberd, jouster, da_vinci_tank (vehicle), fencer, musketeer (c)

## Last scores
roles: painter, fencer, balloon_archer, musketeer 3/3 PASS (filler 3/3)
cutouts: painter, fencer, balloon_archer 3/3 PASS; musketeer 0/3 taken for jouster x3 FAIL (filler jouster 0/3, taken for musketeer)
pairs: painter 3/3 margin 5 PASS; fencer 1/3 margin -1 FAIL; balloon_archer 3/3 margin 9 PASS; musketeer 3/3 margin 6 PASS
pairs2: fencer 2/3 margin 0 (3 of 6: lost)

## Notes for next iteration (max 5 lines)
- The ten pilot units (pilot rounds 1-5, December 2026) are D and live in styles/wood.ts and wood/good.ts: never edit them in v12.
- USER (2026-12-04, after signing off medieval, dynasty, tribal): keep going without stopping. Step 8 writes no STOP from now on: advance Batch and go on.
- Next pick: da_vinci_tank alone with designer A ("measure the rig first"; compositionParts crew "pilot", burst of eight bolts), halberd and jouster with designer B (the jouster rides a horse: measure it; its lance must not read like the musketeer's long gun in cut-out). Then fencer and musketeer.
- Kit follow-ups: wheelbarrow's old crewApple fires a pale stone under ?art; longship hulls interpenetrate in battle, one drew as a translucent ghost; a design-shots run once drew the old look (look at a line-up before judging).
- Craft judge 630-640 on D units (advice, not gates): minotaur's gloves mid-forearm; berserker's blades hang below the hafts; painter's brush end-on in front view; balloon archer stands on the ground in solo shots.
