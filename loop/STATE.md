# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 662   Batch: secret_2   Consecutive empty: 0   Done: 113/139   Parked: 0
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
secret_2: taekwondo ++++ D | raptor_rider ++++ D | cheerleader ++++ D | cupid .... o | mace_spinner .... o | clams .... o | present_elf .... o | ice_mage .... o | infernal_whip .... o | bank_robbers .... o
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter662 secret_2; BASE 8d8f9358; designer A raptor_rider (alone), B taekwondo+cheerleader)
- kit: design-checks measures every linked actor (rider + mount)
- secret.raptor_rider 8d98cc96 kept, D
- secret.taekwondo 31974c92 kept, D
- secret.cheerleader 6cfd3edc kept, D
- 3/3 kept, 113 done

## Last scores
roles: taekwondo 3/3 PASS; cheerleader 3/3 PASS; raptor_rider 3/3 PASS (old looks: clams 1/3, the rest 3/3)
cutouts: taekwondo 3/3 PASS; cheerleader 3/3 PASS; raptor_rider 3/3 PASS (all 3/3)
pairs: taekwondo 3/3 margin 6 PASS; cheerleader 3/3 margin 9 PASS; raptor_rider 3/3 margin 6 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: secret_2's open seven: cupid, mace_spinner, clams, present_elf, ice_mage, infernal_whip, bank_robbers (all no attempt). bank_robbers (two crooks + a safe) and clams (shell + crew) are linked-actor units: one designer alone each, measure the rig first. ice_mage and infernal_whip are the closest old silhouettes: keep them apart. Keep the scratchpad free of design code (LESSONS 654).
- Kit follow-ups: shouter's neck node turns the head about 70 degrees in renders (660); mad_mechanic has no game bomb node on the hand (656); chariot rig parts never move (653); tank turret node never turns (654); thor's hammer on the ground in line-ups (654); barrel_roller dark lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot draws nothing; thrown projectiles never seen leaving the hand; gunslinger and deadeye offsets; lasso hwedge legs.
- Craft judge 630-662 on D units (advice): raptor_rider's red comb and cloth merge with the rider; taekwondo's stiff headband rod; bomb_on_a_stick's pole too short; executioner's stray rod behind the head; teacher's blade reads as a thermometer; chu_ko_nu's bow reads as a rolling pin; shouter's stray blob on the head; jester failed role 0/3 in 661 (box read as a drum); ballooner's hook thin; wizard's staff through his face.
