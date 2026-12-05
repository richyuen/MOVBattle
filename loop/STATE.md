# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 657   Batch: secret_1   Consecutive empty: 0   Done: 100/139   Parked: 0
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
secret_1: ballooner .... o | bomb_on_a_stick .... o | fan_bearer .... o | raptor .... o | the_teacher .... o | jester .... o | ball_n_chain .... o | chu_ko_nu .... o | executioner .... o | shouter .... o
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter657 evil; BASE 77096b6d; designer A tempest_lich alone, B death_bringer+void_monarch)
- evil.tempest_lich b7fcd791 kept, D
- evil.death_bringer 02d8bbfd kept, D
- evil.void_monarch 83af3d01 kept, D
- 3/3 kept, 100 done; evil finished (7/7 D). No STOP (user waiver); Batch advanced to secret_1

## Last scores
roles: tempest_lich, death_bringer, void_monarch 3/3 PASS (filler all 3/3)
cutouts: tempest_lich, death_bringer, void_monarch 3/3 PASS (filler all 3/3)
pairs: void_monarch 3/3 margin 9 PASS; tempest_lich 3/3 margin 6 PASS; death_bringer 3/3 margin 6 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: secret_1 batch start (step 2: roles, decoys rewritten, forbidden looks for its q units; vehicles and four-legged units one designer alone), then pick. Keep the scratchpad free of design code (LESSONS 654). Told the user spooky.skeleton_archer read 0/3 as filler in 647; reopen only if asked.
- Kit follow-ups: mad_mechanic has no game bomb node on the hand (656); chariot rig parts never move (653); tank turret node never turns (654); thor's hammer on the ground in line-ups (654); barrel_roller dark lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot draws nothing; thrown projectiles never seen leaving the hand; gunslinger and deadeye offsets; lasso hwedge legs.
- Craft judge 630-657 on D units (advice): void monarch's legs poke from the gown, thin sword; lich small, tornado tail a blob; shadow walker's snuffer ring juts sideways; mechanic's key at the hip; wizard's staff through his face; super_peasant fists at the ground; tank lid floats.
