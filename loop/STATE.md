# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 671   Batch: secret_4   Consecutive empty: 0   Done: 134/139   Parked: 0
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
secret_4: blackbeard .... o | samurai_giant .... o | ullr .... o | lady_red_jade ++++ D | sensei ++++ D | shogun ++++ D | tree_giant .... o | artemis ++++ D | ice_giant .... o
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter671 secret_4; BASE a3ea0eeb; designer A shogun+lady_red_jade, B sensei+artemis)
- 671.0 secret_4 roles and forbidden looks
- secret.shogun a5635f3e kept, D; secret.lady_red_jade 016e1df4 kept, D
- secret.sensei 6556cc90 kept, D; secret.artemis ba64a19c kept, D
- 4/4 kept, 134 done

## Last scores
roles: sensei 3/3 PASS; lady_red_jade 3/3 PASS; shogun 3/3 PASS; artemis 3/3 PASS (filler: ullr 1/3 taken for decoys; samurai_giant 2/3 taken for lady_red_jade; rest 3/3)
cutouts: sensei 3/3 PASS; lady_red_jade 3/3 PASS; shogun 3/3 PASS; artemis 3/3 PASS (filler all 3/3)
pairs: shogun 3/3 margin 6 PASS; lady_red_jade 3/3 margin 8 PASS; sensei 3/3 margin 6 PASS; artemis 3/3 margin 9 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: blackbeard (scale 1.95 stretched rig) and ullr (humanoid; see its Notes: the game's one read 1/3) could pair; samurai_giant, tree_giant and ice_giant are giant rigs (scale 2.45-2.85, stretched limbs): one designer alone each, "measure the rig first"; make them read as giants in the line-up. After secret_4 the next batch is good (all D): write the loop's end, not a new batch.
- Kit follow-ups: witch floats about half a metre above her shadow (666, 668, 670); artemis's and cupid's bow node points the shot at the ground in idle (nocked arrows hang down); clams' clamThrown critters keep googly eyes (664); mace_spinner maces hidden by a watcher in the unit file (663); shouter's neck node turns the head ~70 degrees (660); mad_mechanic has no game bomb node (656); chariot rig parts never move (653); tank turret never turns (654); thor's hammer on the ground (654); barrel_roller lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot.
- Craft judge 630-671 on D units (advice): shogun's rack swords through his head; sensei's abacus through arms and chest; artemis's fan hub off-centre; lady_red_jade's sword loosely held; wheelbarrow_dragon's barrow beside the driver; vlad no bigger than a peasant; bomb_cannon bandsman not at the mouthpiece; gatling grinder has no crank; cavalry rider's leg a black slab from behind.
