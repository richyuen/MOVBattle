# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 673   Batch: tribal   Consecutive empty: 0   Done: 3/29   Parked: 0
Batches, in order: tribal, farmer, ancient, north, east, night, fantasy, sim_a, sim_b
<!-- Marks per a checks, b setting, c match, d better: + pass, - fail, . not judged yet. Status q queued (no item file), o open, D done, p parked. -->

## Scoreboard
pilot: medieval_1 ++++ D | pirate ++++ D | spooky_2 ++++ D
tribal: tribal_1 .... q | tribal_2 .... q | tribal_sandbox .... q
farmer: farmer_1 .... q | farmer_2 .... q | farmer_snow .... q
ancient: ancient_1 .... q | ancient_2 .... q | ancient_sandbox .... q
north: viking .... q | viking_sandbox .... q | medieval_2 .... q
east: dynasty .... q | renaissance .... q | wild_west .... q
night: spooky_1 .... q | legacy .... q | fantasy_evil .... q
fantasy: fantasy_good .... q | simulation .... q
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- (none yet: v13 starts at iteration 674)

## Last scores
- pilot (Dec 2026): the user signed off all three by eye; layer 1 passed (same layout and battle, 22-30 meshes, 117k-360k triangles)

## Notes for next iteration (max 5 lines)
- The pilot's look, signed off by the user: glossy and vivid (SetShop.paint's SATURATE and GLOSS), sky-blue painted backdrops by day; night maps keep the old Spooky 2 palette (deep indigo, glowing lavender fog, magenta grave lights, orange pumpkins).
- Wood maps are behind ?mapart=wood until the user makes them the default, so step 7's thumbnails wait until then.
- The baseline battle (output/maps/baseline, 15 s) lands 30-83 hits on every map but dynasty (0: its zones are 58 m apart across canals), so dynasty's gate a rests on the layout alone; give its fight a closer start before judging it.
- spooky_1 is Medieval 1's two plateaus at night: its designer may borrow medieval_1.ts and spooky_2.ts. The sim_* maps share simKit.ts (grid blocks in haze): one toy idea for the family (a drafting table?), varied per map.
