# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 666   Batch: secret_3   Consecutive empty: 0   Done: 124/139   Parked: 0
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
legacy_1: peasant ++++ D | banner_bearer ++++ D | poacher ++++ D | blowdarter ++++ D | pike ++++ D | barrel_roller ++++ D | boxer ++++ D | flag_bearer ++++ D
legacy_2: pharaoh ++++ D | wizard ++++ D | chariot ++++ D | thor ++++ D | tank ++++ D | super_boxer ++++ D | dark_peasant ++++ D | super_peasant ++++ D
evil: shadow_walker ++++ D | exiled_sentinel ++++ D | mad_mechanic ++++ D | void_cultist ++++ D | tempest_lich ++++ D | death_bringer ++++ D | void_monarch ++++ D
secret_1: ballooner ++++ D | bomb_on_a_stick ++++ D | fan_bearer ++++ D | raptor ++++ D | the_teacher ++++ D | jester ++++ D | ball_n_chain ++++ D | chu_ko_nu ++++ D | executioner ++++ D | shouter ++++ D
secret_2: taekwondo ++++ D | raptor_rider ++++ D | cheerleader ++++ D | cupid ++++ D | mace_spinner ++++ D | clams ++++ D | present_elf ++++ D | ice_mage ++++ D | infernal_whip ++++ D | bank_robbers ++++ D
secret_3: witch ++++ D | banshee ++++ D | necromancer ++++ D | solar_architect ++++ D | wheelbarrow_dragon .... o | skeleton_giant .... o | bomb_cannon .... o | cavalry .... o | vlad .... o | gatling_gun .... o
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter666 secret_3; BASE edfcb13c; designer A witch+necromancer, B banshee+solar_architect)
- 666.0 secret_3 roles and forbidden looks
- secret.witch afe3ced9 kept, D; secret.necromancer 3d947f52 kept, D
- secret.banshee d1bac082 kept, D; secret.solar_architect eea69e6d kept, D
- 4/4 kept, 124 done

## Last scores
roles: witch 3/3 PASS; banshee 3/3 PASS; necromancer 3/3 PASS; solar_architect 3/3 PASS (filler: skeleton_giant 2/3 taken for decoy; rest 3/3)
cutouts: witch 3/3 PASS; banshee 3/3 PASS; necromancer 3/3 PASS; solar_architect 3/3 PASS (filler: bomb_cannon, wheelbarrow_dragon, gatling_gun 2/3)
pairs: banshee 3/3 margin 6 PASS; solar_architect 3/3 margin 9 PASS; necromancer 3/3 margin 6 PASS; witch 3/3 margin 7 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: vlad (humanoid, 1800, size large) can pair with nothing else humanoid; the other five are vehicle/mount/giant rigs, one designer alone each with "measure the rig first": wheelbarrow_dragon (cart+driver+dragon head), skeleton_giant (colossal, scale 3), bomb_cannon (vehicleBuilder, crew), cavalry (horse+rider), gatling_gun (vehicleBuilder, crank gunner). So: A one rig unit, B vlad (or a second rig unit). Keep the scratchpad free of design code (LESSONS 654).
- Kit follow-ups: witch floats above her shadow in shots (666; game pose or design? check before her designer is blamed); clams' clamThrown critters keep googly eyes (664); mace_spinner maces hidden by a watcher in the unit file (663); shouter's neck node turns the head ~70 degrees (660); mad_mechanic has no game bomb node (656); chariot rig parts never move (653); tank turret never turns (654); thor's hammer on the ground (654); barrel_roller lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot; thrown projectiles; gunslinger and deadeye offsets; lasso legs.
- Craft judge 630-666 on D units (advice): necromancer's coffin hangs to the ground like a third leg; banshee shows legs under her rags; infernal_whip's flame coil clips the top hat; ice_mage's snowflake floats off the staff; clams' leads cut through the scrappers; cupid 1/3 role in 664 and 665; raptor_rider's rider a cluster of red flaps; bank_robbers' pistols unseen; taekwondo's chest target reads as archery.
