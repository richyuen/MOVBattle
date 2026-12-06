# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 674   Batch: farmer   Consecutive empty: 0   Done: 6/29   Parked: 0
Batches, in order: tribal, farmer, ancient, north, east, night, fantasy, sim_a, sim_b
<!-- Marks per a checks, b setting, c match, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked. -->

## Scoreboard
pilot: medieval_1 ++++ D | pirate ++++ D | spooky_2 ++++ D
tribal: tribal_1 ++++ D | tribal_2 ++++ D | tribal_sandbox ++++ D
farmer: farmer_1 .... q | farmer_2 .... q | farmer_snow .... q
ancient: ancient_1 .... q | ancient_2 .... q | ancient_sandbox .... q
north: viking .... q | viking_sandbox .... q | medieval_2 .... q
east: dynasty .... q | renaissance .... q | wild_west .... q
night: spooky_1 .... q | legacy .... q | fantasy_evil .... q
fantasy: fantasy_good .... q | simulation .... q
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 674: BASE 596a3788; tribal_1 (A) df428837 kept, tribal_2 (B) 6c877a6f kept, tribal_sandbox (C) c801abc1 kept. Tribal batch done; Batch -> farmer.

## Last scores
- settings: tribal_2 3/3 PASS, tribal_1 3/3 PASS, tribal_sandbox 3/3 PASS (filler pilot 3/3)
- match: tribal_2 3/3 PASS, tribal_1 3/3 PASS, tribal_sandbox 3/3 PASS (filler pilot 3/3)
- pairs: tribal_1 3/3 margin 6 PASS, tribal_sandbox 3/3 margin 6 PASS, tribal_2 3/3 margin 6 PASS
- checks: tribal_1 29 meshes 470k tris, tribal_2 30 meshes 281k, tribal_sandbox 22 meshes 347k; all same layout and battle

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night maps keep the old Spooky 2 palette. Wood stays behind ?mapart=wood, so step 7 thumbnails wait (skipped for tribal at 674).
- Kit check first at 675: the craft judge saw a thin pink vertical line at the field centre in tribal_1 and tribal_2 overviews (a sliver in tribal_2's ground shot). Find whether kit.ts or map-shots leaks a marker; fix as loop(675.0) if so.
- Dynasty's baseline battle lands 0 hits (zones 58 m apart): its gate a rests on the layout alone; give its fight a closer start before judging it.
- spooky_1 may borrow medieval_1.ts and spooky_2.ts. sim_* share simKit.ts: one toy idea for the family (a drafting table?), varied per map.
- 674 removed the stale v12 STOP (older than the v13 rules); helpers asked for by designers: along() (tribal_1 + spooky_2), xf() (tribal_2 + pirate) - promotable to set.ts.
