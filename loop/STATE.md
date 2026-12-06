# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 680   Batch: fantasy   Consecutive empty: 0   Done: 21/29   Parked: 0
Batches, in order: tribal, farmer, ancient, north, east, night, fantasy, sim_a, sim_b
<!-- Marks per a checks, b setting, c match, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked. -->

## Scoreboard
pilot: medieval_1 ++++ D | pirate ++++ D | spooky_2 ++++ D
tribal: tribal_1 ++++ D | tribal_2 ++++ D | tribal_sandbox ++++ D
farmer: farmer_1 ++++ D | farmer_2 ++++ D | farmer_snow ++++ D
ancient: ancient_1 ++++ D | ancient_2 ++++ D | ancient_sandbox ++++ D
north: viking ++++ D | viking_sandbox ++++ D | medieval_2 ++++ D
east: dynasty ++++ D | renaissance ++++ D | wild_west ++++ D
night: spooky_1 ++++ D | legacy ++++ D | fantasy_evil ++++ D
fantasy: fantasy_good .... q | simulation .... q
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 680: kit d7d97e45 (map-shots ground camera pulled clear of colliders); BASE d7d97e45; spooky_1 (A) 0f725842 kept, legacy (B) e682ae8d kept (pairs 2-1 then 3/3), fantasy_evil (C) 3003c50b kept. Night batch done; Batch -> fantasy.
- 679: BASE f18bdb3a; dynasty f69d5436, renaissance 0f054e64, wild_west 50ff9730, all kept (east batch done).
- 678: viking c70bbfdf, viking_sandbox eb171039, medieval_2 66588a39, all kept (north batch done).

## Last scores
- settings: spooky_1 3/3 PASS, legacy 3/3 PASS, fantasy_evil 3/3 PASS (filler all 3/3)
- match: spooky_1 3/3 PASS, legacy 3/3 PASS, fantasy_evil 3/3 PASS (filler all 3/3)
- pairs: spooky_1 3/3 margin 9, fantasy_evil 3/3 margin 8, legacy 2/3 margin 1 then pairs2 3/3 margin 6 (5 of 6)
- checks: spooky_1 26 meshes 179k, legacy 42 meshes 415k, fantasy_evil 38 meshes 240k; all same layout and battle

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night maps keep the old Spooky 2 palette (deep indigo, glowing lavender fog, magenta grave lights, orange pumpkins) but the fighting floor must contrast with the blue army (680 craft: navy floors swallowed it). Wood stays behind ?mapart=wood, so step 7 thumbnails wait.
- Craft advice for briefs: field middle in a value that contrasts with BOTH armies; carry the toy idea onto the floor; no figure-sized clutter on the field (fantasy_evil's ~380 props); drops read as drops to their ends; every collider has a prop of its size.
- Briefs list toy ideas taken: castle play-set, washtub cove, pumpkin bench, hand drum, sleeping giant, zen garden, watering can, embroidery hoop, music box, sculptor's bench, gold medal, marble run, snow globe, ice-cube fort, chessmen (x2), mahjong table, drafting table, shooting gallery, Christmas village, spellbook pile.
- sim_* share simKit.ts: one toy idea for the family, varied per map (renaissance already used a drafting table).
- Helpers in several maps each: along() (5 maps), rayExit zone push-out (ancient_sandbox, medieval_2, wild_west, legacy), xf() (tribal_2, pirate) - promotable to set.ts. plyWall's seed must be an integer.
