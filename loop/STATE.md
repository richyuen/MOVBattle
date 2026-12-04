# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 646   Batch: spooky   Consecutive empty: 0   Done: 66/139   Parked: 0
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
spooky: skeleton_warrior ++++ D | skeleton_archer ++++ D | candlehead .... o | vampire .... o | pumpkin_catapult ++++ D | swordcaster .... o | reaper .... o
wild_west: dynamite_thrower .... q | miner .... q | cactus .... q | gunslinger .... q | lasso .... q | deadeye .... q | quick_draw .... q
legacy_1: peasant .... q | banner_bearer .... q | poacher .... q | blowdarter .... q | pike .... q | barrel_roller .... q | boxer .... q | flag_bearer .... q
legacy_2: pharaoh .... q | wizard .... q | chariot .... q | thor .... q | tank .... q | super_boxer .... q | dark_peasant .... q | super_peasant .... q
evil: shadow_walker .... q | exiled_sentinel .... q | mad_mechanic .... q | void_cultist .... q | tempest_lich .... q | death_bringer .... q | void_monarch .... q
secret_1: ballooner .... q | bomb_on_a_stick .... q | fan_bearer .... q | raptor .... q | the_teacher .... q | jester .... q | ball_n_chain .... q | chu_ko_nu .... q | executioner .... q | shouter .... q
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter646 spooky; BASE d275a489; designer A pumpkin_catapult alone, B skeleton_warrior+skeleton_archer)
- 646.0 d275a489: spooky roles and forbidden looks (7 units q -> o)
- spooky.pumpkin_catapult 8bae97c3 kept, D (vehicle, designer A alone)
- spooky.skeleton_warrior de0d7dea kept, D
- spooky.skeleton_archer 14c1d4e2 kept, D: pairs 1-2, rerun 3-0, 4 of 6
- 3/3 kept, 66 done; spooky left: candlehead, vampire, swordcaster, reaper

## Last scores
roles: pumpkin_catapult, skeleton_warrior, skeleton_archer 3/3 PASS (filler all 3/3)
cutouts: pumpkin_catapult, skeleton_warrior, skeleton_archer 3/3 PASS (filler all 3/3)
pairs: pumpkin_catapult 3/3 margin 9 PASS; skeleton_warrior 3/3 margin 5 PASS; skeleton_archer 1/3 margin -2 FAIL
pairs2: skeleton_archer 3/3 margin 6 (4 of 6: kept)

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next pick: candlehead + vampire with designer A, swordcaster + reaper with designer B (the reaper is the legend, giant: big budget). The bomb thrower already wears a candlestick hat and the archer a snuffer-cone hat: the candlehead must not repeat them.
- Kit follow-ups: wheelbarrow's old crewApple fires a pale stone under ?art; longship hulls interpenetrate in battle (one ghost); a design-shots run once drew the old look; da_vinci_tank's ctx.crew pilot draws nothing; cannon ball never seen leaving the spyglass; captain's muzzle flash off the barrel; pumpkin launch point unconfirmed.
- Craft judge 630-646 on D units (advice): blunderbuss gun only a ring from the front; flintlock T-pose; captain's wheel hides his head; cannon gunner hidden; queen's legs thin; skeleton archer's bow flat against the cage; skeleton warrior's sword merges with the leg; pumpkin witch not gripping the crank.
