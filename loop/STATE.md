# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 675   Batch: ancient   Consecutive empty: 0   Done: 9/29   Parked: 0
Batches, in order: tribal, farmer, ancient, north, east, night, fantasy, sim_a, sim_b
<!-- Marks per a checks, b setting, c match, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked. -->

## Scoreboard
pilot: medieval_1 ++++ D | pirate ++++ D | spooky_2 ++++ D
tribal: tribal_1 ++++ D | tribal_2 ++++ D | tribal_sandbox ++++ D
farmer: farmer_1 ++++ D | farmer_2 ++++ D | farmer_snow ++++ D
ancient: ancient_1 .... q | ancient_2 .... q | ancient_sandbox .... q
north: viking .... q | viking_sandbox .... q | medieval_2 .... q
east: dynasty .... q | renaissance .... q | wild_west .... q
night: spooky_1 .... q | legacy .... q | fantasy_evil .... q
fantasy: fantasy_good .... q | simulation .... q
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 675: BASE a226e220; farmer_1 (A) 041a3ec9 kept, farmer_2 (B) d5674622 kept, farmer_snow (C) 4531b10b kept. Farmer batch done; Batch -> ancient.
- 674: tribal_1 df428837, tribal_2 6c877a6f, tribal_sandbox c801abc1, all kept (tribal batch done).

## Last scores
- settings: farmer_1 3/3 PASS, farmer_2 3/3 PASS, farmer_snow 3/3 PASS (filler pilot + tribal all 3/3)
- match: farmer_1 3/3 PASS, farmer_2 3/3 PASS, farmer_snow 3/3 PASS (filler all 3/3)
- pairs: farmer_2 3/3 margin 6 PASS, farmer_1 3/3 margin 6 PASS, farmer_snow 3/3 margin 6 PASS
- checks: farmer_1 35 meshes 97k tris, farmer_2 39 meshes 518k, farmer_snow 31 meshes 149k; all same layout and battle

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night maps keep the old Spooky 2 palette. Wood stays behind ?mapart=wood, so step 7 thumbnails wait (skipped for tribal and farmer).
- Craft advice to carry into briefs: keep the field's middle calm in value; put drawn ground (board, apron, skirt) under the whole placement zones, which often reach past the rim.
- Dynasty's baseline battle lands 0 hits (zones 58 m apart): its gate a rests on the layout alone; give its fight a closer start before judging it.
- spooky_1 may borrow medieval_1.ts and spooky_2.ts. sim_* share simKit.ts: one toy idea for the family (a drafting table?), varied per map.
- Helpers designers asked for, in two maps each: along() (tribal_1, spooky_2, farmer_1), xf() (tribal_2, pirate) - promotable to set.ts as a loop(N.0) commit.
