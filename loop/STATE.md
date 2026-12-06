# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 681   Batch: sim_a   Consecutive empty: 0   Done: 23/29   Parked: 0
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
sim_a: bridge .... q | hill .... q | corridor .... q
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 681: BASE 74d4a777; fantasy_good (A) f37ce665 kept, simulation (B) e50b3464 kept. Fantasy batch done; Batch -> sim_a.
- 680: kit d7d97e45 (ground camera); spooky_1 0f725842, legacy e682ae8d (pairs 5 of 6), fantasy_evil 3003c50b, all kept (night batch done).
- 679: dynasty f69d5436, renaissance 0f054e64, wild_west 50ff9730, all kept (east batch done).

## Last scores
- settings: fantasy_good 3/3 PASS, simulation 3/3 PASS (filler all 3/3)
- match: fantasy_good 3/3 PASS, simulation 3/3 PASS (filler all 3/3)
- pairs: fantasy_good 3/3 margin 5 PASS, simulation 3/3 margin 9 PASS
- checks: fantasy_good 20 meshes 379k (75 hits), simulation 31 meshes 48k (82 hits); all same layout and battle

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night maps keep the old Spooky 2 palette but the fighting floor must contrast with the blue army. Wood stays behind ?mapart=wood, so step 7 thumbnails wait.
- sim_a/sim_b share simKit.ts with simulation: simulation.ts's cutting mat + masking tape (testMat, matPrint, tapeLine, tapeRoll, digits, stroke) is the family idea. Two designers will want it: promote those helpers into set.ts as loop(682.0) first (re-shoot simulation, compare), and brief each sim map as a variation on the mat (blocks as test blocks, offcuts, rulers). fantasy_good offers torusGeo, pearls, ringRolls.
- Craft advice for briefs: calm field in a value that contrasts with BOTH armies (no busy pattern or studs, no team-coloured lines under the zones); carry the idea onto the floor; no figure-sized clutter on the field; drops read as drops; every collider has a prop of its size; skip old-builder colliders far outside the ground; no coplanar floors (z-fighting).
- Briefs list toy ideas taken: castle play-set, washtub cove, pumpkin bench, hand drum, sleeping giant, zen garden, watering can, embroidery hoop, music box, sculptor's bench, gold medal, marble run, snow globe, ice-cube fort, chessmen (x2), mahjong table, drafting table, shooting gallery, Christmas village, spellbook pile, jewellery box, cutting mat.
- Other helpers in several maps: along() (5 maps), rayExit zone push-out (ancient_sandbox, medieval_2, wild_west, legacy), xf() (tribal_2, pirate). plyWall's seed must be an integer.
