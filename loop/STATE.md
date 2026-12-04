# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 636   Batch: ancient   Consecutive empty: 0   Done: 39/139   Parked: 0
Batches, in order: medieval, dynasty, tribal, farmer, ancient, viking, renaissance, pirate, spooky, wild_west, legacy_1, legacy_2, evil, secret_1, secret_2, secret_3, secret_4, good
<!-- Marks per a checks, b role, c cut-out, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked.
Item file loop/items/<unit id>.md: Verdicts (a b c d with iteration), Forbidden (old look, one line), Attempts (iter | idea | a b c d | kept/reverted), Notes (max 3). -->

## Scoreboard
medieval: bard ++++ D | squire ++++ D | archer ++++ D | healer ++++ D | knight ++++ D | catapult ++++ D | king ++++ D
dynasty: samurai ++++ D | firework_archer ++++ D | monk ++++ D | ninja ++++ D | dragon ++++ D | hwacha ++++ D | monkey_king ++++ D
tribal: clubber ++++ D | protector ++++ D | spear_thrower ++++ D | stoner ++++ D | bone_mage ++++ D | chieftain ++++ D | mammoth ++++ D
farmer: halfling ++++ D | farmer ++++ D | hay_baler ++++ D | potion_seller ++++ D | harvester ++++ D | wheelbarrow ++++ D | scarecrow ++++ D
ancient: shield_bearer ++++ D | sarissa ++++ D | hoplite ++++ D | snake_archer ++++ D | ballista .... o | minotaur .... o | zeus .... o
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

## Focus (iter636 ancient; BASE de653fd4; designer A shield_bearer+hoplite, B sarissa+snake_archer) - done
- 636.0 de653fd4: ancient roles and forbidden looks (7 units q -> o)
- ancient.shield_bearer 9432bd10 kept, D
- ancient.hoplite e54955d7 kept, D (pairs 2-1, rerun 3-0)
- ancient.sarissa 836cb902 kept, D
- ancient.snake_archer e31b2182 kept, D
- 4/4 kept, 39 done; ancient left: ballista (vehicle: one designer alone), minotaur, zeus

## Last scores
roles: shield_bearer, sarissa, hoplite, snake_archer 3/3 PASS (filler 3/3)
cutouts: shield_bearer, sarissa, hoplite, snake_archer 3/3 PASS
pairs: sarissa 3/3 margin 4 PASS; shield_bearer 3/3 margin 6 PASS; hoplite 2/3 margin 1 PASS; snake_archer 3/3 margin 6 PASS
pairs2: hoplite 3/3 margin 8 PASS (5/6)

## Notes for next iteration (max 5 lines)
- The ten pilot units (pilot rounds 1-5, December 2026) are D and live in styles/wood.ts and wood/good.ts: never edit them in v12.
- USER (2026-12-04, after signing off medieval, dynasty, tribal): keep going without stopping. Step 8 writes no STOP from now on: advance Batch and go on.
- Next pick: ballista alone with designer A ("measure the rig first"; its crewman is built into the vehicle), minotaur and zeus with designer B. Both 636 designers made a temple column (hoplite, sarissa): briefs ask for ideas unlike those and the tumbler toys.
- Kit follow-ups: the wheelbarrow's old crewApple node still fires a pale 0.5 m stone from above the heap under ?art (simulationSystem _crewsFight); check the stoner's rock at throw size.
- Craft judge 630-636 on D units (advice, not gates): samurai's hat hovers; scarecrow's turnip face murky; sarissa's pike rises steeply one-handed; snake archer's bow reads as a staff.
