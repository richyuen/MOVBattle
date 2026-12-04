# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 652   Batch: legacy_2   Consecutive empty: 0   Done: 85/139   Parked: 0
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
legacy_2: pharaoh .... o | wizard .... o | chariot .... o | thor .... o | tank .... o | super_boxer .... o | dark_peasant .... o | super_peasant .... o
evil: shadow_walker .... q | exiled_sentinel .... q | mad_mechanic .... q | void_cultist .... q | tempest_lich .... q | death_bringer .... q | void_monarch .... q
secret_1: ballooner .... q | bomb_on_a_stick .... q | fan_bearer .... q | raptor .... q | the_teacher .... q | jester .... q | ball_n_chain .... q | chu_ko_nu .... q | executioner .... q | shouter .... q
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter652 legacy_1; BASE 9f2e1224; designer A pike+boxer, B barrel_roller+flag_bearer)
- 652.0 9f2e1224: kit - design-shots skips ground aura rings and caps width at 2x height (flag bearer 2.84 -> 1.28, pike 3.35 -> 1.73; catapult, longship unchanged)
- legacy.pike 1f572823 kept, D
- legacy.boxer 9af788ef kept, D
- legacy.barrel_roller c5fe1a08 kept, D
- legacy.flag_bearer a4072170 kept, D
- 4/4 kept, 85 done; legacy_1 finished (8/8 D). No STOP (user waiver); Batch advanced to legacy_2

## Last scores
roles: pike, boxer, barrel_roller, flag_bearer 3/3 PASS (filler all 3/3)
cutouts: pike, boxer, barrel_roller, flag_bearer 3/3 PASS (filler all 3/3)
pairs: boxer 3/3 margin 9 PASS; barrel_roller 3/3 margin 6 PASS; flag_bearer 3/3 margin 5 PASS; pike 3/3 margin 3 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: legacy_2 batch start (step 2: roles, decoys rewritten, forbidden looks for its 8 q units; chariot and tank are vehicles, one designer alone each), then pick. Told the user spooky.skeleton_archer read 0/3 as filler in 647; reopen only if asked.
- Kit follow-ups: barrel_roller shows dark blue-black lumps behind shoulders and head (game-drawn? craft 652); wheelbarrow crewApple pale stone; longship hulls interpenetrate; da_vinci_tank ctx.crew pilot draws nothing; cannon ball / pumpkin / dynamite / lasso rope never seen leaving the hand; gunslinger revolverTwin 0.11 m off; deadeye flash off its muzzle; lasso hwedge legs may not swing.
- Craft judge 630-652 on D units (advice): flag bearer's pole floats by the ear; pike's twig body vanishes at range; banner bearer's banner over his face; gunslinger tube guns; quick_draw revolver small; lasso rope through horse; skeleton archer's bow flat.
