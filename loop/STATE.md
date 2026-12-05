# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 656   Batch: evil   Consecutive empty: 0   Done: 97/139   Parked: 0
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
evil: shadow_walker ++++ D | exiled_sentinel ++++ D | mad_mechanic ++++ D | void_cultist ++++ D | tempest_lich .... o | death_bringer .... o | void_monarch .... o
secret_1: ballooner .... q | bomb_on_a_stick .... q | fan_bearer .... q | raptor .... q | the_teacher .... q | jester .... q | ball_n_chain .... q | chu_ko_nu .... q | executioner .... q | shouter .... q
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter656 evil; BASE 7778682e; designer A shadow_walker+void_cultist, B exiled_sentinel+mad_mechanic)
- 656.0 7778682e: evil roles, decoys rewritten, forbidden looks
- evil.shadow_walker a0ba9f48 kept, D
- evil.void_cultist 686d4409 kept, D
- evil.exiled_sentinel 9dac8dd1 kept, D
- evil.mad_mechanic ea214c02 kept, D
- 4/4 kept, 97 done

## Last scores
roles: shadow_walker, exiled_sentinel, mad_mechanic, void_cultist 3/3 PASS (filler tempest_lich 2/3, others 3/3)
cutouts: shadow_walker, exiled_sentinel, mad_mechanic, void_cultist 3/3 PASS (filler all 3/3)
pairs: mad_mechanic 3/3 margin 7 PASS; void_cultist 3/3 margin 6 PASS; exiled_sentinel 3/3 margin 6 PASS; shadow_walker 3/3 margin 6 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: evil's last three, tempest_lich (hovers; must not read like legacy.thor or ancient.zeus), death_bringer, void_monarch (custom.void_monarch is the Custom faction's copy: never touch it). Keep the scratchpad free of design code (LESSONS 654). Told the user spooky.skeleton_archer read 0/3 as filler in 647; reopen only if asked.
- Kit follow-ups: mad_mechanic has no game bomb node on the hand (656); chariot rig parts never move (653); tank turret node never turns (654); thor's hammer on the ground in line-ups (654); barrel_roller dark lumps; wheelbarrow crewApple; longship hulls; da_vinci_tank pilot draws nothing; thrown projectiles never seen leaving the hand; gunslinger and deadeye offsets; lasso hwedge legs.
- Craft judge 630-656 on D units (advice): shadow walker's snuffer ring juts sideways, stick limbs; mechanic's key at the hip, loupe floats; wizard's staff through his face; super_peasant fists at the ground; tank lid floats; pharaoh thin; thor's bolts float.
