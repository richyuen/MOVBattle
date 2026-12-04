# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 647   Batch: wild_west   Consecutive empty: 0   Done: 70/139   Parked: 0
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
wild_west: dynamite_thrower .... q | miner .... q | cactus .... q | gunslinger .... q | lasso .... q | deadeye .... q | quick_draw .... q
legacy_1: peasant .... q | banner_bearer .... q | poacher .... q | blowdarter .... q | pike .... q | barrel_roller .... q | boxer .... q | flag_bearer .... q
legacy_2: pharaoh .... q | wizard .... q | chariot .... q | thor .... q | tank .... q | super_boxer .... q | dark_peasant .... q | super_peasant .... q
evil: shadow_walker .... q | exiled_sentinel .... q | mad_mechanic .... q | void_cultist .... q | tempest_lich .... q | death_bringer .... q | void_monarch .... q
secret_1: ballooner .... q | bomb_on_a_stick .... q | fan_bearer .... q | raptor .... q | the_teacher .... q | jester .... q | ball_n_chain .... q | chu_ko_nu .... q | executioner .... q | shouter .... q
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter647 spooky; BASE 852a0529; designer A candlehead+vampire, B swordcaster+reaper)
- spooky.candlehead ab172e60 kept, D
- spooky.vampire c712df9e kept, D
- spooky.swordcaster b4bd68c0 kept, D
- spooky.reaper 28cc2f66 kept, D (giant, big budget)
- 4/4 kept, 70 done; spooky finished (7/7 D). No STOP (user waiver); Batch advanced to wild_west

## Last scores
roles: candlehead, vampire, swordcaster, reaper 3/3 PASS (filler: skeleton_archer 0/3 FAIL, taken for decoy x3; others 3/3)
cutouts: candlehead, vampire, swordcaster, reaper 3/3 PASS (filler all 3/3)
pairs: candlehead 3/3 margin 6 PASS; swordcaster 3/3 margin 5 PASS; reaper 3/3 margin 3 PASS; vampire 3/3 margin 9 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: wild_west batch start (step 2: roles, decoys rewritten, forbidden looks for all 7 q units), then pick 4. Told the user spooky.skeleton_archer read 0/3 as filler in 647 (bow unreadable); reopen it only if the user asks.
- Kit follow-ups: wheelbarrow's old crewApple fires a pale stone under ?art; longship hulls interpenetrate in battle (one ghost); a design-shots run once drew the old look; da_vinci_tank's ctx.crew pilot draws nothing; cannon ball never seen leaving the spyglass; captain's muzzle flash off the barrel; pumpkin launch point unconfirmed.
- Craft judge 630-647 on D units (advice): blunderbuss gun only a ring from the front; flintlock T-pose; captain's wheel hides his head; skeleton archer's bow flat against the cage; reaper's clock splits at the waist in battle; swordcaster's chains too thin (swords float); candlehead reads as a tomato.
