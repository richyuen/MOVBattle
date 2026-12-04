# Loop state (v12: unit redesign in Turned wood, one faction at a time; procedure loop/ITERATE.md)
Iteration: 643   Batch: pirate   Consecutive empty: 0   Done: 58/139   Parked: 0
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
pirate: flintlock ++++ D | blunderbuss ++++ D | bomb_thrower .... o | harpooner .... o | cannon ++++ D | captain .... o | pirate_queen .... o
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


## Focus (iter643 pirate; BASE 90aeb286; designer A cannon alone, B flintlock+blunderbuss)
- 643.0 90aeb286: pirate roles and forbidden looks (7 units q -> o); 6021c7f4: user feedback, ancient.zeus reopened
- pirate.cannon 05d5150d kept, D (vehicle, designer A alone)
- pirate.flintlock 120c19b3 kept, D
- pirate.blunderbuss 99f7007d kept, D
- 3/3 kept, 58 done; pirate left: bomb_thrower, harpooner, captain, pirate_queen; plus ancient.zeus (user)

## Last scores
roles: flintlock, cannon, blunderbuss 3/3 PASS (filler all 3/3)
cutouts: flintlock, cannon, blunderbuss 3/3 PASS (filler all 3/3)
pairs: blunderbuss 3/3 margin 5 PASS; cannon 3/3 margin 8 PASS; flintlock 3/3 margin 6 PASS

## Notes for next iteration (max 5 lines)
- Pilot units (styles/wood.ts, wood/good.ts) are D: never edit them in v12. USER (2026-12-04): keep going without stopping; step 8 writes no STOP, advance Batch and go on.
- USER (2026-12-04): Zeus looks too feminine; ancient.zeus reopened (o). Next pick: zeus first with designer A (his item Notes say what to change; pairs against his 637 version) plus pirate.bomb_thrower; designer B harpooner + captain; then pirate_queen.
- Pick sheets for zeus: judge him on the ancient batch's sheets (roles, cut-outs with all 7 ancient units), not the pirate ones.
- Kit follow-ups: wheelbarrow's old crewApple fires a pale stone under ?art; longship hulls interpenetrate in battle (one ghost); a design-shots run once drew the old look; da_vinci_tank's ctx.crew pilot draws nothing; cannon ball never seen leaving the spyglass.
- Craft judge 630-643 on D units (advice): painter's brush a stub (role 1/3 filler); halberd pole in two pieces; jouster lance upright; fencer cream panel; cannon barrel red not brass; flintlock tricorn small; blunderbuss fish unreadable from the front.
