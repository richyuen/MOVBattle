# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 679   Batch: night   Consecutive empty: 0   Done: 18/29   Parked: 0
Batches, in order: tribal, farmer, ancient, north, east, night, fantasy, sim_a, sim_b
<!-- Marks per a checks, b setting, c match, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked. -->

## Scoreboard
pilot: medieval_1 ++++ D | pirate ++++ D | spooky_2 ++++ D
tribal: tribal_1 ++++ D | tribal_2 ++++ D | tribal_sandbox ++++ D
farmer: farmer_1 ++++ D | farmer_2 ++++ D | farmer_snow ++++ D
ancient: ancient_1 ++++ D | ancient_2 ++++ D | ancient_sandbox ++++ D
north: viking ++++ D | viking_sandbox ++++ D | medieval_2 ++++ D
east: dynasty ++++ D | renaissance ++++ D | wild_west ++++ D
night: spooky_1 .... q | legacy .... q | fantasy_evil .... q
fantasy: fantasy_good .... q | simulation .... q
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 679: BASE f18bdb3a; dynasty (A) f69d5436 kept, renaissance (B) 0f054e64 kept, wild_west (C) 50ff9730 kept. East batch done; Batch -> night.
- 678: viking c70bbfdf, viking_sandbox eb171039, medieval_2 66588a39, all kept (north batch done).

## Last scores
- settings: renaissance 3/3 PASS, dynasty 3/3 PASS, wild_west 3/3 PASS (filler all 3/3)
- match: renaissance 3/3 PASS, dynasty 3/3 PASS, wild_west 3/3 PASS (filler all 3/3)
- pairs: renaissance 3/3 margin 6 PASS, dynasty 3/3 margin 6 PASS, wild_west 3/3 margin 6 PASS
- checks: dynasty 33 meshes 260k (0 hits, layout only), renaissance 37 meshes 153k, wild_west 27 meshes 220k; all same layout and battle

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night maps keep the old Spooky 2 palette (deep indigo, glowing lavender fog, magenta grave lights, orange pumpkins; dark navy ground). Wood stays behind ?mapart=wood, so step 7 thumbnails wait.
- Craft advice for briefs: field middle in a value that contrasts with BOTH armies; carry the toy idea onto the floor the armies fight on; no unit-scale clutter in placement zones; drawn ground under the whole zones.
- Script fix due (loop(680.0)): map-shots' ground camera landed inside a wall cube (viking_sandbox, 678) and behind a facade (renaissance, 679): nudge it to a clear spot with a view of the field; re-shoot a finished map to check nothing else moves.
- spooky_1 may borrow medieval_1.ts and spooky_2.ts. sim_* share simKit.ts: one toy idea for the family, varied per map (renaissance already used a drafting table).
- Helpers in several maps each: along() (5 maps), rayExit zone push-out (ancient_sandbox, medieval_2, wild_west), xf() (tribal_2, pirate) - promotable to set.ts. plyWall's seed must be an integer.
