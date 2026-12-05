# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 672   Batch: secret_4   Consecutive empty: 0   Done: 137/139   Parked: 0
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
secret_3: witch ++++ D | banshee ++++ D | necromancer ++++ D | solar_architect ++++ D | wheelbarrow_dragon ++++ D | skeleton_giant ++++ D | bomb_cannon ++++ D | cavalry ++++ D | vlad ++++ D | gatling_gun ++++ D
secret_4: blackbeard ++++ D | samurai_giant ++++ D | ullr ++++ D | lady_red_jade ++++ D | sensei ++++ D | shogun ++++ D | tree_giant .... o | artemis ++++ D | ice_giant .... o
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter672 secret_4; BASE 32fc3a3a; designer A blackbeard+ullr, B samurai_giant)
- secret.blackbeard ead1c71b kept, D; secret.ullr 849d3e29 kept, D
- secret.samurai_giant 71b42f46 kept, D
- 3/3 kept, 137 done

## Last scores
roles: samurai_giant 2/3 taken for: secret.shogun PASS; blackbeard 3/3 PASS; ullr 3/3 PASS (filler: shogun 2/3 taken for samurai_giant; tree_giant 1/3 and ice_giant 1/3 taken for each other, game's own look; rest 3/3)
cutouts: samurai_giant 3/3 PASS; blackbeard 3/3 PASS; ullr 3/3 PASS (filler all 3/3)
pairs: ullr 3/3 margin 6 PASS; samurai_giant 3/3 margin 5 PASS; blackbeard 3/3 margin 6 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: tree_giant and ice_giant, the last two units: giant rigs, one designer alone each, "measure the rig first"; their roles must not read alike (the game's two were taken for each other 672); ice_giant must read as the biggest (sizes 672: samurai_giant 4.05, tree_giant 4.08, ice_giant 3.14). Setting any `proportions` drops a giant's default rig (samurai_giant 672): tell the designers. After secret_4 the next batch is good (all D): write the loop's end into STOP, not a new batch.
- Kit follow-ups: witch floats about half a metre above her shadow (666, 668, 670); artemis's and cupid's bow node points the shot at the ground in idle (nocked arrows hang down); clams' clamThrown critters keep googly eyes (664); mace_spinner maces hidden by a watcher in the unit file (663); shouter's neck node turns the head ~70 degrees (660); mad_mechanic has no game bomb node (656); chariot rig parts never move (653); tank turret never turns (654); thor's hammer on the ground (654); barrel_roller lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot.
- Craft judge 630-672 on D units (advice): blackbeard's cutlass across his face; ullr's hatchets read as ice shards; samurai_giant's sword in front of his face, barely taller than men; shogun's rack swords through his head; sensei's abacus through arms and chest; artemis's fan hub off-centre; lady_red_jade's sword a hairline; wheelbarrow_dragon's barrow beside the driver; vlad no bigger than a peasant.
