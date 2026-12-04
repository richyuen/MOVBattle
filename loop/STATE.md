# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 642   Batch: pirate   Consecutive empty: 0   Done: 55/139   Parked: 0
Batches, in order: medieval, dynasty, tribal, farmer, ancient, viking, renaissance, pirate, spooky, wild_west, legacy_1, legacy_2, evil, secret_1, secret_2, secret_3, secret_4, good
<!-- Marks per a checks, b role, c cut-out, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked.
Item file loop/items/<unit id>.md: Verdicts (a b c d with iteration), Forbidden (old look, one line), Attempts (iter | idea | a b c d | kept/reverted), Notes (max 3). -->

## Scoreboard
medieval: bard ++++ D | squire ++++ D | archer ++++ D | healer ++++ D | knight ++++ D | catapult ++++ D | king ++++ D
dynasty: samurai ++++ D | firework_archer ++++ D | monk ++++ D | ninja ++++ D | dragon ++++ D | hwacha ++++ D | monkey_king ++++ D
tribal: clubber ++++ D | protector ++++ D | spear_thrower ++++ D | stoner ++++ D | bone_mage ++++ D | chieftain ++++ D | mammoth ++++ D
farmer: halfling ++++ D | farmer ++++ D | hay_baler ++++ D | potion_seller ++++ D | harvester ++++ D | wheelbarrow ++++ D | scarecrow ++++ D
ancient: shield_bearer ++++ D | sarissa ++++ D | hoplite ++++ D | snake_archer ++++ D | ballista ++++ D | minotaur ++++ D | zeus ++++ o
viking: headbutter ++++ D | ice_archer ++++ D | brawler ++++ D | berserker ++++ D | valkyrie ++++ D | longship ++++ D | jarl ++++ D
renaissance: painter ++++ D | fencer ++++ D | balloon_archer ++++ D | musketeer ++++ D | halberd ++++ D | jouster ++++ D | da_vinci_tank ++++ D
pirate: flintlock .... o | blunderbuss .... o | bomb_thrower .... o | harpooner .... o | cannon .... o | captain .... o | pirate_queen .... o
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


## Focus (iter643 pirate; BASE 90aeb286; designer A cannon alone, B flintlock+blunderbuss) - in progress; below: 642
- renaissance.fencer 5d121882 kept, D (attempt 2: broad shears blade)
- renaissance.musketeer d00716c7 kept, D (body-length gunmetal musket)
- 2/2 kept, 56 done; renaissance finished (7/7 D). No STOP (user waiver); Batch advanced to pirate

## Last scores
roles: fencer, musketeer 3/3 PASS (filler painter 1/3 taken for decoy x2 FAIL; others 3/3)
cutouts: fencer, musketeer 3/3 PASS (filler all 3/3)
pairs: fencer 3/3 margin 6 PASS; musketeer 3/3 margin 3 PASS

## Notes for next iteration (max 5 lines)
- The ten pilot units (pilot rounds 1-5, December 2026) are D and live in styles/wood.ts and wood/good.ts: never edit them in v12.
- USER (2026-12-04, after signing off medieval, dynasty, tribal): keep going without stopping. Step 8 writes no STOP from now on: advance Batch and go on.
- USER (2026-12-04): Zeus looks too feminine; ancient.zeus reopened (o): pick him first in 644 with designer A, his item Notes say what to change.
- Next: pirate batch start (step 2: roles, decoys, forbidden looks for all 7 q units), then pick 4. The cannon is a vehicle (designer alone, measure the rig first).
- Kit follow-ups: wheelbarrow's old crewApple fires a pale stone under ?art; longship hulls interpenetrate in battle, one drew as a translucent ghost; a design-shots run once drew the old look; da_vinci_tank's ctx.crew pilot draws nothing.
- Craft judge 630-642 on D units (advice, not gates): painter's brush a stub (role 1/3 as filler: paint pot read as a bomb); halberd's pole reads in two pieces; jouster's lance upright like a carousel pole; fencer's cream panel behind the legs; balloon archer small under the balloon.
