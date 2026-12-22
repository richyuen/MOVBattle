# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 685   Batch: (none-left)   Consecutive empty: 0   Done: 30/30   Parked: 0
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
fantasy: fantasy_good ++++ D | simulation ++++ D
sim_a: bridge ++++ D | hill ++++ D | corridor ++++ D
sim_b: defend_the_castle ++++ D | high_ground ++++ D | low_ground ++++ D
home: tribal_hills ++++ D

## Focus
- 2026-12-20, outside the loop: user-asked polish of eight maps (simulation, defend_the_castle, hill, low_ground, corridor, legacy, fantasy_evil, fantasy_good): plain ground made richer, ground made paler so armies show. Layout and battle kept, pairs 3/3 vs the old version each (hill and fantasy_evil on a second round). Settings, match and craft judges not run. Thumbnails re-rendered.
- 685: user-asked tortoise pass on tribal_hills (5af15848): opaque joined head, scute rim, legs, tail; settings, match 3/3, pairs 3/3 vs 684, kept. Thumbnail re-rendered.
- 684: wood made the default map art; the sandbox picker in faction order; Tribal Hills (sandbox.tribal, key tribal_hills) wired into dressMap and designed: ff2d6bbe kept (settings, match, pairs 3/3). Picker thumbnails re-rendered in wood.
- 683: BASE 936d09da; defend_the_castle (A) 7c48cf30, high_ground (B) a0ab2fa4, low_ground (C) b86c8c72, all kept. sim_b batch done: every map is D. STOP written (step 7).
- 682: bridge 454ba165, hill daf6da77, corridor 12283cb8, all kept (sim_a done).
- 681: fantasy_good f37ce665, simulation e50b3464, both kept (fantasy done).

## Last scores
- settings: defend_the_castle 3/3 PASS, high_ground 3/3 PASS, low_ground 3/3 PASS (filler all 3/3)
- match: defend_the_castle 3/3 PASS, high_ground 3/3 PASS, low_ground 3/3 PASS (filler all 3/3)
- pairs: high_ground 3/3 margin 9 PASS, defend_the_castle 3/3 margin 9 PASS, low_ground 3/3 margin 9 PASS
- checks: defend_the_castle 40 meshes 71k (78 hits), high_ground 40 meshes 96k (83 hits), low_ground 31 meshes 34k (83 hits); all same layout and battle

## Notes for next iteration (max 5 lines)
- Loop v13 is finished: all 30 sandbox maps (29 TABS + Tribal Hills) have a Turned wood diorama. It was the default map art until 2026-12-22, when the user made the carved relief the default (AGENTS.md); ?mapart=wood shows these, ?mapart=none the old look. Re-run map-thumbs.mjs after any map change.
- Polish candidates from craft notes (charm 2/5): simulation (empty mat, teal grid hides blue), defend_the_castle (plain pleats, ground camera into a wall); armies weak on hill, corridor, low_ground, legacy, fantasy_evil, fantasy_good.
- Helper promotion into set.ts is overdue (mat kit copied across 7 sim maps; along(), rayExit, stick, uprightFace, drawers, gridGeo); it needs someone allowed to read design files.
- map-shots' battle and ground cameras can be blocked by tall walls or pleats (corridor, defend_the_castle): a camera pass like 680.0's groundView for the battle shot would help any re-judging.
