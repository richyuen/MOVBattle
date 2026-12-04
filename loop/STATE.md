# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 641   Batch: renaissance   Consecutive empty: 0   Done: 54/139   Parked: 0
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
renaissance: painter ++++ D | fencer .... o | balloon_archer ++++ D | musketeer ++-+ o | halberd ++++ D | jouster ++++ D | da_vinci_tank ++++ D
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


## Focus (iter641 renaissance; BASE 4550fea0; designer A da_vinci_tank alone, B halberd+jouster)
- renaissance.da_vinci_tank 70522b8a kept, D (vehicle, designer A alone)
- renaissance.halberd b12b08a8 kept, D
- renaissance.jouster 15370ee8 kept, D: pairs 2-1, rerun 3-0, 5 of 6
- 3/3 kept, 54 done; renaissance left: fencer (attempt 2), musketeer (c)

## Last scores
roles: da_vinci_tank, halberd, jouster 3/3 PASS (filler: painter 2/3, fencer old look, musketeer, balloon_archer 3/3)
cutouts: da_vinci_tank 3/3, halberd 2/3 (taken for jouster), jouster 2/3 (taken for halberd) PASS (filler musketeer 3/3, painter, fencer, balloon_archer 3/3)
pairs: da_vinci_tank 3/3 margin 6, halberd 3/3 margin 6 PASS; jouster 2/3 margin 2
pairs2: jouster 3/3 margin 5 (5 of 6: kept)

## Notes for next iteration (max 5 lines)
- The ten pilot units (pilot rounds 1-5, December 2026) are D and live in styles/wood.ts and wood/good.ts: never edit them in v12.
- USER (2026-12-04, after signing off medieval, dynasty, tribal): keep going without stopping. Step 8 writes no STOP from now on: advance Batch and go on.
- Next pick: fencer (attempt 2: read its Last attempt; the blade must read in every view) and musketeer (cut-out was 3/3 as filler in 641; lengthen the musket), with designer A and B one each. Then the pirate batch.
- Kit follow-ups: wheelbarrow's old crewApple fires a pale stone under ?art; longship hulls interpenetrate in battle, one drew as a translucent ghost; a design-shots run once drew the old look; da_vinci_tank's ctx.crew pilot draws nothing.
- Craft judge 630-641 on D units (advice, not gates): minotaur's gloves mid-forearm; berserker's blades hang below the hafts; painter's brush end-on; balloon archer stands on the ground; halberd's pole reads in two pieces; jouster's lance stands upright like a carousel pole.
