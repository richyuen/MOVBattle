# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 664   Batch: secret_2   Consecutive empty: 0   Done: 119/139   Parked: 0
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
secret_2: taekwondo ++++ D | raptor_rider ++++ D | cheerleader ++++ D | cupid ++++ D | mace_spinner ++++ D | clams +-++ o | present_elf ++++ D | ice_mage ++++ D | infernal_whip ++++ D | bank_robbers ++++ D
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter664 secret_2; BASE 44cc9ec9; designer A bank_robbers (alone), B infernal_whip+clams)
- kit 664.0: the infernal whip's game chain whip hidden under ?art (still times the lash)
- secret.bank_robbers 16a44642 kept, D
- secret.infernal_whip 50a391a8 kept, D
- secret.clams 7e37a4d2 kept (d 5/6), role failed 1/3: stays o
- 3/3 kept, 119 done

## Last scores
roles: infernal_whip 3/3 PASS; bank_robbers 3/3 PASS; clams 1/3 taken for: secret.cupid, secret.cheerleader FAIL (filler: cupid 1/3 taken for clams twice; rest 3/3)
cutouts: infernal_whip 3/3 PASS; bank_robbers 3/3 PASS; clams 2/3 taken for: secret.present_elf PASS (filler: present_elf 2/3; rest 3/3)
pairs: infernal_whip 3/3 margin 9 PASS; bank_robbers 3/3 margin 6 PASS; clams 2/3 margin 1 PASS -> pairs2 clams 3/3 margin 6 PASS (5/6)

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: clams, secret_2's last (second attempt, one designer alone; its kept 664 file is the starting point: role failed, the pod over the head reads as a jester hat, see its Notes). Only one pick is left, so one designer. Keep the scratchpad free of design code (LESSONS 654).
- Kit follow-ups: clams' thrown clamThrown critters keep round googly eyes (664); mace_spinner's game maces hidden by a watcher in the unit file, not kit.ts (663); shouter's neck node turns the head about 70 degrees (660); mad_mechanic has no game bomb node (656); chariot rig parts never move (653); tank turret never turns (654); thor's hammer on the ground (654); barrel_roller lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot; thrown projectiles; gunslinger and deadeye offsets; lasso legs.
- Craft judge 630-664 on D units (advice): cupid 1/3 role in 664, no bow from the front; raptor_rider's rider a cluster of red flaps; bank_robbers' pistols unseen; present_elf's hand gift reads as a card; mace_spinner's maces held upright read as scepters; taekwondo's chest target reads as archery; bomb_on_a_stick's pole too short; jester 0/3 role in 661; wizard's staff through his face.
