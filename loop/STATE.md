# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 644   Batch: pirate   Consecutive empty: 0   Done: 62/139   Parked: 0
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
pirate: flintlock ++++ D | blunderbuss ++++ D | bomb_thrower ++++ D | harpooner ++++ D | cannon ++++ D | captain ++++ D | pirate_queen .... o
spooky: skeleton_warrior .... q | skeleton_archer .... q | candlehead .... q | vampire .... q | pumpkin_catapult .... q | swordcaster .... q | reaper .... q
wild_west: dynamite_thrower .... q | miner .... q | cactus .... q | gunslinger .... q | lasso .... q | deadeye .... q | quick_draw .... q
legacy_1: peasant .... q | banner_bearer .... q | poacher .... q | blowdarter .... q | pike .... q | barrel_roller .... q | boxer .... q | flag_bearer .... q
legacy_2: pharaoh .... q | wizard .... q | chariot .... q | thor .... q | tank .... q | super_boxer .... q | dark_peasant .... q | super_peasant .... q
evil: shadow_walker .... q | exiled_sentinel .... q | mad_mechanic .... q | void_cultist .... q | tempest_lich .... q | death_bringer .... q | void_monarch .... q
secret_1: ballooner .... q | bomb_on_a_stick .... q | fan_bearer .... q | raptor .... q | the_teacher .... q | jester .... q | ball_n_chain .... q | chu_ko_nu .... q | executioner .... q | shouter .... q
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter644 pirate+zeus; BASE a3f57560; designer A zeus+bomb_thrower, B harpooner+captain)
- ancient.zeus 01932294 kept, D again (user feedback "too feminine": recut as a burly bearded storm god; judged on the ancient sheets, beat the 637 version 3-0)
- pirate.bomb_thrower a1c1f727 kept, D
- pirate.harpooner cd21b6fe kept, D
- pirate.captain 67ba78ee kept, D
- 4/4 kept, 62 done; pirate left: pirate_queen

## Last scores
roles: bomb_thrower, harpooner, captain 3/3 PASS (pirate filler all 3/3); zeus 3/3 PASS (ancient filler: snake_archer 1/3 FAIL, taken for decoy x2)
cutouts: bomb_thrower, harpooner, captain 3/3 PASS; zeus 3/3 PASS (all filler 3/3)
pairs: zeus 3/3 margin 6 PASS; bomb_thrower 3/3 margin 6 PASS; harpooner 3/3 margin 6 PASS; captain 3/3 margin 5 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on.
- USER (2026-12-04) said Zeus looked too feminine: done in 644 (recut, 3/3 on every test). Further user notes come first, as this one did.
- Next pick: pirate.pirate_queen alone with designer A (the legend; blades clear of her body), then the batch is done: advance Batch to spooky in the same iteration's step 8.
- Kit follow-ups: wheelbarrow's old crewApple fires a pale stone under ?art; longship hulls interpenetrate in battle (one ghost); a design-shots run once drew the old look; da_vinci_tank's ctx.crew pilot draws nothing; cannon ball never seen leaving the spyglass; captain's muzzle flash off the barrel.
- Craft judge 630-644 on D units (advice): painter brush a stub; halberd pole in two pieces; jouster lance upright; cannon gunner hidden from the front; blunderbuss fish unreadable from the front; captain's wheel hides his head from behind; snake archer's green glow reads as a healer.
