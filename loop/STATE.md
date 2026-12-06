# Loop state (v13: map redesign as Turned wood toy dioramas, one batch at a time; procedure loop/ITERATE.md)
Iteration: 682   Batch: sim_b   Consecutive empty: 0   Done: 26/29   Parked: 0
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
sim_b: defend_the_castle .... q | high_ground .... q | low_ground .... q

## Focus
- 682: BASE 9ac5996d; no kit commit (designers copied simulation.ts's mat helpers); bridge (A) 454ba165, hill (B) daf6da77, corridor (C) 12283cb8, all kept. sim_a batch done; Batch -> sim_b (the last).
- 681: fantasy_good f37ce665, simulation e50b3464, both kept (fantasy batch done).
- 680: kit d7d97e45 (ground camera); spooky_1 0f725842, legacy e682ae8d (pairs 5 of 6), fantasy_evil 3003c50b, all kept.

## Last scores
- settings: bridge 3/3 PASS, hill 3/3 PASS, corridor 3/3 PASS (filler all 3/3)
- match: bridge 3/3 PASS, hill 3/3 PASS, corridor 3/3 PASS (filler all 3/3)
- pairs: bridge 3/3 margin 9 PASS, corridor 3/3 margin 9 PASS, hill 3/3 margin 9 PASS
- checks: bridge 46 meshes 36k (64 hits), hill 33 meshes 38k (83 hits), corridor 45 meshes 33k (77 hits); all same layout and battle

## Notes for next iteration (max 5 lines)
- Pilot look (user-signed): glossy and vivid, sky-blue backdrops by day; night floors must contrast with the blue army. Wood stays behind ?mapart=wood, so step 7 thumbnails wait. After sim_b, write STOP per ITERATE step 7.
- sim family = the model-maker's desk: simulation (cutting mat + masking tape), bridge (kit-box stacks + balsa truss), hill (hot-wire foam block), corridor (books on end with one pulled). Brief sim_b as more desk things (not boxes, foam or books again); designers copy the mat kit from simulation.ts (now copied in 3+ files; set.ts promotion needs a reader of design files, so it waits for the user).
- Craft advice for briefs: calm floor that contrasts with BOTH armies but not pale-and-empty (hill's pale lemon swallowed the figures); a deep slot or wall must not hide the fight from the battle/ground cameras (corridor); every collider has a prop; skip far-off colliders; no coplanar floors.
- Toy ideas taken: castle play-set, washtub cove, pumpkin bench, hand drum, sleeping giant, zen garden, watering can, embroidery hoop, music box, sculptor's bench, gold medal, marble run, snow globe, ice-cube fort, chessmen (x2), mahjong table, drafting table, shooting gallery, Christmas village, spellbook pile, jewellery box, cutting mat, balsa bridge, foam hill, bookshelf gap.
- Helpers in several maps: along(), rayExit zone push-out, xf(), stick(), kitBox, flatBook/uprightBook, uprightFace. plyWall's seed must be an integer.
