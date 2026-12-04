# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 648   Batch: wild_west   Consecutive empty: 0   Done: 74/139   Parked: 0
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
wild_west: dynamite_thrower ++++ D | miner ++++ D | cactus ++++ D | gunslinger ++++ D | lasso .... o | deadeye .... o | quick_draw .... o
legacy_1: peasant .... q | banner_bearer .... q | poacher .... q | blowdarter .... q | pike .... q | barrel_roller .... q | boxer .... q | flag_bearer .... q
legacy_2: pharaoh .... q | wizard .... q | chariot .... q | thor .... q | tank .... q | super_boxer .... q | dark_peasant .... q | super_peasant .... q
evil: shadow_walker .... q | exiled_sentinel .... q | mad_mechanic .... q | void_cultist .... q | tempest_lich .... q | death_bringer .... q | void_monarch .... q
secret_1: ballooner .... q | bomb_on_a_stick .... q | fan_bearer .... q | raptor .... q | the_teacher .... q | jester .... q | ball_n_chain .... q | chu_ko_nu .... q | executioner .... q | shouter .... q
secret_2: taekwondo .... q | raptor_rider .... q | cheerleader .... q | cupid .... q | mace_spinner .... q | clams .... q | present_elf .... q | ice_mage .... q | infernal_whip .... q | bank_robbers .... q
secret_3: witch .... q | banshee .... q | necromancer .... q | solar_architect .... q | wheelbarrow_dragon .... q | skeleton_giant .... q | bomb_cannon .... q | cavalry .... q | vlad .... q | gatling_gun .... q
secret_4: blackbeard .... q | samurai_giant .... q | ullr .... q | lady_red_jade .... q | sensei .... q | shogun .... q | tree_giant .... q | artemis .... q | ice_giant .... q
good: devout_gauntlet ++++ D | celestial_aegis ++++ D | radiant_glaive ++++ D | righteous_paladin ++++ D | divine_arbiter ++++ D | sacred_elephant ++++ D | chronomancer ++++ D


## Focus (iter648 wild_west; BASE a42f4a68; designer A dynamite_thrower+miner, B cactus+gunslinger)
- 648.0 a42f4a68: wild_west roles (decoys: healer, drummer, shield spearman, stone siege engine, ice caster) and forbidden looks
- wild_west.dynamite_thrower bff79131 kept, D
- wild_west.miner 74cf12fa kept, D
- wild_west.cactus 259db94c kept, D
- wild_west.gunslinger 10c429d7 kept, D
- 4/4 kept, 74 done

## Last scores
roles: dynamite_thrower, miner, cactus, gunslinger 3/3 PASS (filler lasso, deadeye, quick_draw in the old look also 3/3)
cutouts: dynamite_thrower, miner, cactus, gunslinger 3/3 PASS (filler all 3/3)
pairs: dynamite_thrower 3/3 margin 6 PASS; miner 3/3 margin 6 PASS; cactus 3/3 margin 9 PASS; gunslinger 3/3 margin 6 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on. User notes come first (Zeus "too feminine" was done in 644).
- Next: pick wild_west.lasso alone for one designer ("measure the rig first": a rider on the game's horse, like renaissance.jouster), deadeye + quick_draw to the other. Told the user spooky.skeleton_archer read 0/3 as filler in 647; reopen only if asked.
- Kit follow-ups: wheelbarrow crewApple pale stone; longship hulls interpenetrate; design-shots once drew the old look; da_vinci_tank ctx.crew pilot draws nothing; cannon ball / pumpkin / dynamite never seen leaving the hand in battle.png; captain's muzzle flash; gunslinger's revolverTwin muzzle sits 0.11 m off the pepperbox.
- Craft judge 630-648 on D units (advice): blunderbuss ring-only gun; flintlock T-pose; captain's wheel hides head; skeleton archer's bow flat; reaper splits at waist; swordcaster chains thin; candlehead tomato; gunslinger guns point down like crutches (charm 2); miner hides face and gold.
