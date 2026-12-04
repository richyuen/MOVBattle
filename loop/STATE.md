# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 633   Batch: farmer   Consecutive empty: 0   Done: 28/139   Parked: 0
Batches, in order: medieval, dynasty, tribal, farmer, ancient, viking, renaissance, pirate, spooky, wild_west, legacy_1, legacy_2, evil, secret_1, secret_2, secret_3, secret_4, good
<!-- Marks per a checks, b role, c cut-out, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked.
Item file loop/items/<unit id>.md: Verdicts (a b c d with iteration), Forbidden (old look, one line), Attempts (iter | idea | a b c d | kept/reverted), Notes (max 3). -->

## Scoreboard
medieval: bard ++++ D | squire ++++ D | archer ++++ D | healer ++++ D | knight ++++ D | catapult ++++ D | king ++++ D
dynasty: samurai ++++ D | firework_archer ++++ D | monk ++++ D | ninja ++++ D | dragon ++++ D | hwacha ++++ D | monkey_king ++++ D
tribal: clubber ++++ D | protector ++++ D | spear_thrower ++++ D | stoner ++++ D | bone_mage ++++ D | chieftain ++++ D | mammoth ++++ D
farmer: halfling .... o | farmer .... o | hay_baler .... o | potion_seller .... o | harvester .... o | wheelbarrow .... o | scarecrow .... o
ancient: shield_bearer .... q | sarissa .... q | hoplite .... q | snake_archer .... q | ballista .... q | minotaur .... q | zeus .... q
viking: headbutter .... q | ice_archer .... q | brawler .... q | berserker .... q | valkyrie .... q | longship .... q | jarl .... q
renaissance: painter .... q | fencer .... q | balloon_archer .... q | musketeer .... q | halberd .... q | jouster .... q | da_vinci_tank .... q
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

## Focus (iter633 tribal; BASE 3f31e840; designer A mammoth alone, B bone_mage+chieftain)
- tribal.mammoth 280c9615 kept, D (pairs 2-1, then 3-0 on fresh sheets: 5 of 6)
- tribal.bone_mage a2091f64 kept, D
- tribal.chieftain c358a0f3 kept, D
- 3/3 kept, 3 done; tribal finished (7/7 D): STOP written for the user's sign-off; Batch advanced to farmer

## Last scores
roles: mammoth, bone_mage, chieftain 3/3 PASS (filler all 3/3)
cutouts: mammoth, bone_mage, chieftain 3/3 PASS (filler all 3/3)
pairs: chieftain 3/3 margin 5 PASS; mammoth 2/3 margin 1 PASS; bone_mage 3/3 margin 6 PASS; pairs2: mammoth 3/3 margin 6 PASS

## Notes for next iteration (max 5 lines)
- The ten pilot units (pilot rounds 1-5, December 2026) are D and live in styles/wood.ts and wood/good.ts: never edit them in v12.
- USER (2026-12-04, after signing off medieval, dynasty, tribal): keep going without stopping. Step 8 writes no STOP from now on: advance Batch and go on. Farmer starts with step 2 (roles, forbidden looks); its wheelbarrow is a vehicle: check linkedActorPresets for crew.
- The stoner's flying rock is shape "stone", the 629.0 smooth catapult stone (0.5 m) whenever the catapult has a design: check it at his throw size in a render.
- Craft judge 630-633 on D units (advice, not gates): samurai's hat hovers; ninja has loose red pegs at its feet; monk a grey spike at the right hip; protector shows a second disc at his side.
