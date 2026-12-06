# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 678   Batch: east   Consecutive empty: 0   Done: 15/29   Parked: 0
Batches, in order: tribal, farmer, ancient, north, east, night, fantasy, sim_a, sim_b
<!-- Marks per a checks, b setting, c match, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked. -->

## Scoreboard
pilot: medieval_1 ++++ D | pirate ++++ D | spooky_2 ++++ D
tribal: tribal_1 ++++ D | tribal_2 ++++ D | tribal_sandbox ++++ D
farmer: farmer_1 ++++ D | farmer_2 ++++ D | farmer_snow ++++ D
ancient: ancient_1 ++++ D | ancient_2 ++++ D | ancient_sandbox ++++ D
north: viking ++++ D | viking_sandbox ++++ D | medieval_2 ++++ D
east: dynasty .... q | renaissance .... q | wild_west .... q
night: spooky_1 .... q | legacy .... q | fantasy_evil .... q
fantasy: fantasy_good .... q | simulation .... q
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 678: BASE 9d9ae59c; viking (A) c70bbfdf kept, viking_sandbox (B) eb171039 kept, medieval_2 (C) 66588a39 kept. North batch done; Batch -> east.
- 677: ancient_sandbox e6c92d01 kept (attempt 2; ancient batch done).

## Last scores
- settings: viking 3/3 PASS, medieval_2 3/3 PASS, viking_sandbox 3/3 PASS (filler all 3/3)
- match: viking 3/3 PASS, medieval_2 3/3 PASS, viking_sandbox 3/3 PASS (filler all 3/3)
- pairs: viking 3/3 margin 4 PASS, medieval_2 3/3 margin 6 PASS, viking_sandbox 3/3 margin 7 PASS
- checks: viking 28 meshes 524k tris, viking_sandbox 23 meshes 184k, medieval_2 27 meshes 141k; all same layout and battle

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night maps keep the old Spooky 2 palette. Wood stays behind ?mapart=wood, so step 7 thumbnails wait (skipped for tribal, farmer, ancient, north).
- Craft advice to carry into briefs: calm field middle in a value that contrasts with BOTH armies (pale cyan ice hid blue); drawn ground under the whole placement zones; crisp from the high overview.
- Dynasty's baseline battle lands 0 hits (zones 58 m apart): its gate a rests on the layout alone; give its fight a closer start before judging it.
- Script candidate: map-shots' ground camera can land inside a wall collider (viking_sandbox at 678); consider nudging it clear of obstacles as a loop(N.0) fix. spooky_1 may borrow medieval_1.ts and spooky_2.ts; sim_* share simKit.ts.
- Helpers in several maps each: along() (tribal_1, spooky_2, farmer_1, ancient_1, medieval_2), rayExit zone push-out (ancient_sandbox, medieval_2), xf() (tribal_2, pirate) - promotable to set.ts.
