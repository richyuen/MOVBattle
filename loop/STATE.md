# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 677   Batch: north   Consecutive empty: 0   Done: 12/29   Parked: 0
Batches, in order: tribal, farmer, ancient, north, east, night, fantasy, sim_a, sim_b
<!-- Marks per a checks, b setting, c match, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked. -->

## Scoreboard
pilot: medieval_1 ++++ D | pirate ++++ D | spooky_2 ++++ D
tribal: tribal_1 ++++ D | tribal_2 ++++ D | tribal_sandbox ++++ D
farmer: farmer_1 ++++ D | farmer_2 ++++ D | farmer_snow ++++ D
ancient: ancient_1 ++++ D | ancient_2 ++++ D | ancient_sandbox ++++ D
north: viking .... q | viking_sandbox .... q | medieval_2 .... q
east: dynasty .... q | renaissance .... q | wild_west .... q
night: spooky_1 .... q | legacy .... q | fantasy_evil .... q
fantasy: fantasy_good .... q | simulation .... q
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 677: BASE b83df23f; ancient_sandbox (A) e6c92d01 kept (attempt 2). Ancient batch done; Batch -> north.
- 676: ancient_1 e1fbac91 kept, ancient_2 0e2b4528 kept, ancient_sandbox 3531131b reverted (7e07a4fe).

## Last scores
- settings: ancient_sandbox 3/3 PASS (filler all 3/3)
- match: ancient_sandbox 3/3 PASS (filler all 3/3)
- pairs: ancient_sandbox 3/3 margin 6 PASS
- checks: ancient_sandbox 32 meshes 153k tris, same layout and battle

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night maps keep the old Spooky 2 palette. Wood stays behind ?mapart=wood, so step 7 thumbnails wait (skipped for tribal, farmer, ancient).
- Craft advice to carry into briefs: keep the field's middle calm in value (not lime-bright, no stripes); put drawn ground under the whole placement zones; read crisp and contrasty from the high overview.
- Dynasty's baseline battle lands 0 hits (zones 58 m apart): its gate a rests on the layout alone; give its fight a closer start before judging it.
- spooky_1 may borrow medieval_1.ts and spooky_2.ts. sim_* share simKit.ts: one toy idea for the family (a drafting table?), varied per map.
- Helpers in several maps each: along() (tribal_1, spooky_2, farmer_1, ancient_1), xf() (tribal_2, pirate) - promotable to set.ts as a loop(N.0) commit.
