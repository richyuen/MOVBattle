# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 663   Batch: secret_2   Consecutive empty: 0   Done: 117/139   Parked: 0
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
secret_2: taekwondo ++++ D | raptor_rider ++++ D | cheerleader ++++ D | cupid ++++ D | mace_spinner ++++ D | clams .... o | present_elf ++++ D | ice_mage ++++ D | infernal_whip .... o | bank_robbers .... o
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter663 secret_2; BASE beaac402; designer A cupid+mace_spinner, B present_elf+ice_mage)
- secret.cupid 0c6030e1 kept, D
- secret.mace_spinner 55e57575 kept, D
- secret.present_elf de526ea7 kept, D (pairs 1-2, pairs2 3-0: 4/6)
- secret.ice_mage f6175a34 kept, D
- 4/4 kept, 117 done

## Last scores
roles: cupid, mace_spinner, present_elf, ice_mage 3/3 PASS (old looks and filler all 3/3)
cutouts: cupid, mace_spinner, present_elf, ice_mage 3/3 PASS (all 3/3)
pairs: cupid 3/3 margin 6 PASS; mace_spinner 3/3 margin 6 PASS; ice_mage 3/3 margin 5 PASS; present_elf 1/3 margin -1 FAIL -> pairs2 present_elf 3/3 margin 5 PASS (4/6)

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: secret_2's last three: infernal_whip (no attempt; fire, must not read like the ice mage or the wizard), clams and bank_robbers (linked-actor units: one designer alone each, measure the rig first; the checks now measure every actor). Keep the scratchpad free of design code (LESSONS 654).
- Kit follow-ups: mace_spinner's game maces (spinnerMace) are hung after build, hidden by a watcher in the unit file, not kit.ts (663); shouter's neck node turns the head about 70 degrees (660); mad_mechanic has no game bomb node (656); chariot rig parts never move (653); tank turret never turns (654); thor's hammer on the ground in line-ups (654); barrel_roller dark lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot; thrown projectiles; gunslinger and deadeye offsets; lasso hwedge legs.
- Craft judge 630-663 on D units (advice): raptor_rider's slab plumage clips the rider, red comb merges with him; taekwondo's stiff headband rod; cheerleader's fingers merge into blobs at 15 m; bomb_on_a_stick's pole too short; executioner's stray rod; teacher's blade a thermometer; chu_ko_nu's bow a rolling pin; shouter's stray blob; jester 0/3 role in 661; wizard's staff through his face.
