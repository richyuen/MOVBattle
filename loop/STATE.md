# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 628   Batch: medieval   Consecutive empty: 0   Done: 13/139   Parked: 0
Batches, in order: medieval, dynasty, tribal, farmer, ancient, viking, renaissance, pirate, spooky, wild_west, legacy_1, legacy_2, evil, secret_1, secret_2, secret_3, secret_4, good
<!-- Marks per a checks, b role, c cut-out, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked.
Item file loop/items/<unit id>.md: Verdicts (a b c d with iteration), Forbidden (old look, one line), Attempts (iter | idea | a b c d | kept/reverted), Notes (max 3). -->

## Scoreboard
medieval: bard ++++ D | squire ++++ D | archer ++++ D | healer .... o | knight ++++ D | catapult ++++ D | king .... o
dynasty: samurai ++++ D | firework_archer .... q | monk .... q | ninja .... q | dragon .... q | hwacha .... q | monkey_king .... q
tribal: clubber .... q | protector .... q | spear_thrower .... q | stoner .... q | bone_mage .... q | chieftain .... q | mammoth .... q
farmer: halfling .... q | farmer .... q | hay_baler .... q | potion_seller .... q | harvester .... q | wheelbarrow .... q | scarecrow .... q
ancient: shield_bearer .... q | sarissa .... q | hoplite .... q | snake_archer .... q | ballista .... q | minotaur .... q | zeus .... q
viking: headbutter .... q | ice_archer .... q | brawler .... q | berserker .... q | valkyrie .... q | longship .... q | jarl .... q
renaissance: painter .... q | fencer .... q | balloon_archer .... q | musketeer .... q | halberd .... q | jouster .... q | da_vinci_tank .... q
pirate: flintlock .... q | blunderbuss .... q | bomb_thrower .... q | harpooner .... q | cannon .... q | captain .... q | pirate_queen .... q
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

## Focus (iter628 medieval; BASE 03d81b9e; designers A bard+archer, B catapult)
- medieval.bard 57a5df47 kept, D
- medieval.archer 87d617ec kept, D
- medieval.catapult 5cf05751 lost its pair 1-2, reverted, then won three more judges 3-0 (4 of 6): revert undone, D
- 3/3 kept, 3 done

## Last scores
roles: bard 3/3, archer 3/3, catapult 3/3 PASS (filler healer 2/3)
cutouts: bard 3/3, archer 3/3, catapult 3/3 PASS
pairs: bard 3/3 margin 6 PASS; archer 3/3 margin 6 PASS; catapult 1/3 margin -1 FAIL, pairs2 3/3 margin 4 PASS (4 of 6)

## Notes for next iteration (max 5 lines)
- The ten pilot units (pilot rounds 1-5, December 2026) are D and live in styles/wood.ts and wood/good.ts: never edit them in v12.
- 628 was the hand-run trial of v12 (on branch redesign-pilot, not pushed). Medieval left: healer, king (both new; their Forbidden lines were narrowed after the trial).
- Game-side (worker kit job): the game draws its own low-poly catapult stone over the wood design. The old-body shadow is fixed (628.0d).
