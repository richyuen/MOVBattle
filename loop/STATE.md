# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 676   Batch: ancient   Consecutive empty: 0   Done: 11/29   Parked: 0
Batches, in order: tribal, farmer, ancient, north, east, night, fantasy, sim_a, sim_b
<!-- Marks per a checks, b setting, c match, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked. -->

## Scoreboard
pilot: medieval_1 ++++ D | pirate ++++ D | spooky_2 ++++ D
tribal: tribal_1 ++++ D | tribal_2 ++++ D | tribal_sandbox ++++ D
farmer: farmer_1 ++++ D | farmer_2 ++++ D | farmer_snow ++++ D
ancient: ancient_1 ++++ D | ancient_2 ++++ D | ancient_sandbox .... o
north: viking .... q | viking_sandbox .... q | medieval_2 .... q
east: dynasty .... q | renaissance .... q | wild_west .... q
night: spooky_1 .... q | legacy .... q | fantasy_evil .... q
fantasy: fantasy_good .... q | simulation .... q
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 676: BASE 16ae7ac7; ancient_1 (A) e1fbac91 kept, ancient_2 (B) 0e2b4528 kept, ancient_sandbox (C) 3531131b reverted (7e07a4fe): d lost 3/6.
- 675: farmer_1 041a3ec9, farmer_2 d5674622, farmer_snow 4531b10b, all kept (farmer batch done).

## Last scores
- settings: ancient_1 3/3 PASS, ancient_2 3/3 PASS, ancient_sandbox 3/3 PASS (filler all 3/3)
- match: ancient_1 3/3 PASS, ancient_2 3/3 PASS, ancient_sandbox 3/3 PASS (filler all 3/3)
- pairs: ancient_1 3/3 margin 6 PASS, ancient_sandbox 2/3 margin 2 PASS, ancient_2 3/3 margin 3 PASS
- pairs2 (seed 776): ancient_sandbox 1/3 margin -2 FAIL (3 of 6 in all: lost)

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night maps keep the old Spooky 2 palette. Wood stays behind ?mapart=wood, so step 7 thumbnails wait (skipped for tribal and farmer).
- Craft advice to carry into briefs: keep the field's middle calm in value; put drawn ground under the whole placement zones, which often reach past the rim.
- Next: ancient_sandbox alone in the ancient batch (attempt 2, from output/maps/iter-676/attempts/ancient_sandbox.ts). Dynasty's baseline battle lands 0 hits: its gate a rests on the layout alone.
- spooky_1 may borrow medieval_1.ts and spooky_2.ts. sim_* share simKit.ts: one toy idea for the family (a drafting table?), varied per map.
- Helpers in several maps each: along() (tribal_1, spooky_2, farmer_1, ancient_1), xf() (tribal_2, pirate) - promotable to set.ts as a loop(N.0) commit.
