# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 660   Batch: secret_1   Consecutive empty: 0   Done: 108/139   Parked: 0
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
secret_1: ballooner ++++ D | bomb_on_a_stick ++++ D | fan_bearer ++++ D | raptor .... o | the_teacher ++++ D | jester ++++ D | ball_n_chain .... o | chu_ko_nu ++++ D | executioner ++++ D | shouter ++++ D
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter660 secret_1; BASE 8c3233db; designer A raptor (second attempt, alone), B fan_bearer+shouter; ball_n_chain waited)
- secret.raptor 948a09fc reverted (d0834017): role 3/3, cut-out 3/3, pairs 0-3; file in iter-660/attempts
- secret.fan_bearer 5bede937 kept, D
- secret.shouter 9508b6ba kept, D
- 2/3 kept, 108 done

## Last scores
roles: raptor 3/3 PASS; shouter 3/3 PASS; fan_bearer 3/3 PASS (filler: chu_ko_nu 2/3, once taken for jester; rest 3/3)
cutouts: raptor 3/3 PASS; shouter 3/3 PASS; fan_bearer 3/3 PASS (filler all 3/3)
pairs: fan_bearer 3/3 margin 9 PASS; shouter 3/3 margin 9 PASS; raptor 0/3 margin -6 FAIL

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: secret_1's last two: ball_n_chain (no attempt) and raptor (third attempt, one designer alone: its Notes say what it must beat, the old look is a big dark toothy beast). Keep the scratchpad free of design code (LESSONS 654).
- Kit follow-ups: shouter's neck node turns the head about 70 degrees in renders (660); mad_mechanic has no game bomb node on the hand (656); chariot rig parts never move (653); tank turret node never turns (654); thor's hammer on the ground in line-ups (654); barrel_roller dark lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot draws nothing; thrown projectiles never seen leaving the hand; gunslinger and deadeye offsets; lasso hwedge legs.
- Craft judge 630-660 on D units (advice): bomb_on_a_stick's pole too short, bomb merges with the head; executioner's stray rod behind the head, axe hatchet-sized; teacher's mortarboard hovers, foil thin; chu_ko_nu hive across the face; jester's box clipped by the arms; ballooner's hook thin; void monarch's legs poke from the gown; wizard's staff through his face.
