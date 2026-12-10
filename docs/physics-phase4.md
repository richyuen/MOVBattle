# Physics phase 4: physics drives the battle (started 2026-12-08)

Plan: [physics-plan.md](physics-plan.md), phase 4. Ragdolls: [physics-phase3.md](physics-phase3.md).

4a (crowd contact) and 4b (balance) are in under `?physics=full`; see their sections. 4a was built in three slices, each with its own check:
1. **Measure** what living bodies cost in the solver. Done; it decided slice 2's design and is why slice 3 needs a cheaper body.
2. **The living in the world, pose-driven.** Done:
   - ragdolls land on and are pushed by the men standing;
   - the battle still reads nothing from physics.
3. **The battle reads the contacts,** under `full` only. Done for the crowd (see Slice 3): under `full` two living men touch where their parts,
   as wide as the figures are drawn, do.
   - Changed from the plan: the living stay kinematic, and the crowd resolver takes its overlap and direction from part capsules instead of
     circles. Its rules stay: resistance, shield walls, colossus, plain meets.
   - The root doesn't follow the pelvis yet. That needs free bodies, which slice 1 showed are too dear for all 200; it waits for 4b.

## Slice 1: what living bodies cost

The costs below are from `world.ts` alone, headless desktop, in ms per 1/120 s substep (`living-bench.mjs`, scratch):
- The 200 living men are the bench's battle lines, two blocks marching through each other.
- The 60 dead are dropped lying among them.
- The test's own posing of the 200, about 0.7 ms, is taken out.

| In the world | ms per substep |
|---|---|
| 60 dead alone (they settle and sleep) | 0.24 falling, 0.05 at rest |
| 200 living, kinematic | about 0.3 |
| 200 living, kinematic, + 60 dead | about 2.1 (the men walk through the dead, so they never sleep) |
| 200 living as free bodies tied to their pose (what slice 3 would be) + 60 dead | 3.5 to 6 |

- **A kinematic body is cheap:** about 1.5 µs a body per substep, against about 21 µs for an awake ragdoll in the heap. Two kinematic bodies are never paired.
  - The cost is the corpses the living keep awake by walking through them.
- **Free living bodies for all 200 are too dear.**
  - Phase 0 put an iPhone at about 70–90 awake ragdolls, and its 150-body heap took 3.2 ms per substep here.
  - 260 free bodies take 6 ms here, about twice that.
  - So slice 3 can't make every living man a full 15-point free body. It needs one of:
    - a cheaper living body (a few points: pelvis, neck, feet);
    - full bodies only for men in contact with something.
- **The same adds give the same hash,** kinematic bodies included.

## Slice 2: the living in the world (`?physics=full`)

- **`world.ts`: kinematic bodies.**
  - `addKinematic(points, size)` adds one and `drive(b, points, substeps)` moves it. The new pose is reached evenly over the battle step's
    substeps.
  - Its points carry no mass in contacts: they push free bodies and are never pushed.
  - It skips integration, links, ground, obstacles, pulls, friction and sleep, but its speed is still measured. That speed pads its boxes,
    and it wakes a sleeping body it walks into fast enough.
  - Two kinematic bodies are never paired: the battle keeps the living apart, as before.
- **`ragdolls.ts`: `living` (on under `full`, `mode.ts` `livingInWorld`).**
  - Every living humanoid with a ragdoll rig gets a kinematic body on his animated pose, read with the same `PoseReader` as the handover.
  - A man killed this step keeps his until his handover next step. The handover removes it and adds the ragdoll.
  - The cap of 160 bodies counts ragdolls only.
- **Hooks:**
  - `main.ts` sets `ragdolls.living` from the mode at start and on reset;
  - `window.game.setLivingInWorld(on)` switches it for the next battle.

### Results

- **Same battle.** At fixed steps (`renderFrames`, `same-battle16.mjs`), seeded 6-against-6:
  - `full == hits` and `full == ragdoll`, on the flat map;
  - `full == hits` on farmer 2.
- **Same ragdolls run to run.** Hashed over every doll's points, two `full` runs match each other, and so does a `full` run drawn at 3
  frames in a row each second (`same-battle18.mjs`). The hash differs from `ragdoll`'s, since the living now push the bodies.
- **Dead fall against the living, not through them.** Staged (`fall-into.mjs`):
  - a 4 × 4 block of squires; the second rank is killed at 0.2 s and thrown forward into the front rank;
  - measured over the next second, against the living men's animated part capsules.

  | | deepest a dead capsule sat in a living one | summed overlap, per frame |
  |---|---|---|
  | `ragdoll` | 17 cm | 22 cm |
  | `full` | 8 cm | 4 cm |

  Under `ragdoll` the thrown bodies pass through the front rank and lie beyond it. Under `full` they pile against it, at the men's feet.
- **In a battle** (80 against 80, 20 s, wood, headless, `full-check.mjs`):
  - The solver takes 1.7–1.9 s under `full`, against 1.1–1.3 s under `ragdoll`.
  - Reading the living men's poses (`livingMs` in the report) takes another 1.6–2.0 s. That is as much as the solver.
  - In all, `full` adds about 2 ms per 1/60 s step here. Slice 3 has to budget for both costs.
  - 74–84 living men were in the world at the end.
  - At most 2–5 cm of corpse sat inside a living man at the end, in one or two places.
  - Whole runs vary too much here (20–27 s) to see the difference in them.
  - **No pops.** A man rising inside a pile, or summoned onto a corpse, could have flung it, since contact correction is uncapped. It doesn't
    show:
    - the fastest a ragdoll point moved in one substep is 0.64–0.69 m under `full`, against 0.73–0.75 m under `ragdoll` (blast flights);
    - substeps with a point moving over 5 cm are about as common under both (27–31 thousand).
- **Scenarios under `full` (wood):** 98/108. These are the same 10 failures as under `off` and `ragdoll`. The `off` and `ragdoll` lists
  are from before this change.
- **Ragdolls alone unchanged:** with no living bodies in it, `world-test.mjs` gives the same hash as before (`fb83569d`), and the drapes come
  out the same.
  - Its heap timings ran slightly slower on a quiet machine: 3.5 ms per substep settling and 0.80 ms at rest, against 3.2 and 0.68 before.
  - The new kinematic checks in the loops may cost a little; run-to-run noise may also explain it.

### Not done in slice 2

- **A frozen corpse is never woken,** so men walk through the oldest dead. The freeze keeps the cost down. A walker could wake one, at the
  price of a woken heap.
- **The residual 8 cm is unexplained.** It isn't lag: the test reads the pose the kinematic body has already reached by the end of the step.
  The likelier cause is a body still tied, in flight, to a root that the battle carries through the rank. Not checked.
- **A corpse held more than `CORPSE_GAP` from its root** (by the living, now) is woken every step and never freezes.
- **Not in the world:** vehicles, quadrupeds, the units kept on the canned death, and props (shields, weapons).
- **A failed handover** (non-finite pose) leaves a dead man's kinematic body standing.
- **`mostAwake` counts the living** under `full`.
- **Phone:** about 0.5 ms more per step on the desktop. Not measured on a phone.

## Baselines under `off` that phase 4 will meet

Both of these fail under `off` today. They also failed in the baseline taken before phase 1, so they predate the physics work. Phase 4e gives
them new values under `full` only; their `off` expectations are not edited.
- **`physics_mammoth_shove_line`:**
  - The mammoth's blows knock all three men down (the farmer dies; the squire and hoplite are downed) before any body touches the mammoth.
  - So every collision push reads 0 against the expected 0.6–0.9.
  - The position shifts pass: the men are moved by the blows.
- **`crowd_topple_clubber_vs_protector`:** the clubber moves 0.29 m against the expected 0.3.

## Slice 3: crowd contact from part shapes

- **`physics/crowd.ts`: `partContact(a, b)`.** It gives the deepest touch between two living men's part capsules, as overlap and a direction
  across the ground, or null.
  - Each man's capsules are his animated pose as `ragdolls.ts` last drove it, with his root then, shifted by how far his root has moved since.
    So the battle reads the previous step's pose.
  - Radii are each type's fitted shapes, fitted to the figure as drawn (`unitFit(…, drawn)`, below), per joint: a shape counts for the joint
    it rides, or for the nearest one above it (a wood head's ball hangs on a node of its own). A box gives its middle half extent. Held
    weapons and shields don't count; a shield strapped to the forearm does, as forearm. The bench man's radius, scaled, is used only where a
    part has nothing.
  - Allies' radii are scaled by 0.9, or 0.8 for two bracers, as the circles are.
- **`simulationSystem.ts` `crowdParts`:** off | shadow | on, plus `crowdArms`.
  - In shadow the circles decide and `crowdLog` counts where the two disagree. In on the parts decide.
  - It stays on circles when either man has no kinematic body (vehicles, quadrupeds, ragdolls) or stands in a shield wall, since boards have
    no shapes.
  - Pairs are asked in the resolver's own order. Nothing is gathered by world slot.
- **`full` runs on** since the drawn widths (below). Before that it ran shadow, and its battle was the `hits` battle.

### Shadow results (80 against 80, 20 s, wood, headless, `crowd-shadow.mjs`)

| | pairs touching by circle only | by parts only | by both | allies' nearest | enemies' nearest |
|---|---|---|---|---|---|
| circles (today) | | | | 1.03 m | 1.91 m |
| parts, arms in (switched on) | 5,119 | 9,805 | 1,046 | 0.96 m | 1.82 m |
| parts, trunk and legs only (switched on) | 6,528 | 1,266 | 163 | 0.91 m | 1.90 m |

The touch counts come from the shadow runs, the distances from the runs switched on.

- **Arms touch where circles don't.** An arm swung at an enemy, or reaching past a neighbour, makes most of the parts-only contacts. Without
  arms, men touch far less often than their circles do and stand closer.
- **Cost:** the circle resolver alone takes 4.8 s of the 20 s here (every pair, every pass). The part test adds 4.7 s with arms and 1.9 s
  without. That has to come down before it can be switched on.
- With the bench man's radii (first try), allies stood at 0.88 m. The fitted radii are used now.
- **Cheaper test:** each part's box is kept with the shape. Whole bodies, then part pairs, are tested by box before any capsule pair. The test's
  added cost fell from 4.7 s to 1.3–3.4 s per 20 s battle (noisy).

### First try switched on, with the rig's widths: not kept

`full` was run with the parts deciding, their radii fitted to the base rig. It went back to shadow until the widths were fixed.
- **Scenarios with parts deciding** (wood): 96/108 with arms in, and 96/108 with arms out.
  - With arms in:
    - `crowd_topple_clubber_vs_protector` gets worse: the clubber moves 0.26 m against 0.3 (0.29 under `off`). With arms out it passed.
    - `crowd_physics_halfling_vs_knight` fails: the two never touch. They stop at striking distance, inside their circles but short of their
      parts. Run alone it missed by 0.01 (push peak 0.27 against 0.28).
    - `physics_crowd_separation` fails: of three allies spawned on one spot, two end 0.17 m apart. The scenario wants 0.7.
  - With arms out, `crowd_physics_clubber_vs_protector` fails too: the men never touch.
- **Why: the fitted parts are thinner than the drawn figures.**
  - The fits are taken from the base rig (`unitShapes.ts`), not the wood art. Torso 0.11 m, head 0.04–0.09 m, arms 0.05 m, legs
    0.08–0.13 m (farmer, squire, hoplite).
  - The wood figures are round and much wider, so with parts deciding the men stand inside each other where the circles kept them apart.
  - Three men spawned on one spot spread unevenly: some runs stay 0.2 m apart, others spread 2 m (`clump.mjs`, unseeded). The circles
    spread them to 0.85–1.5 m every time.
- **The choice before switching on:**
  - fit crowd shapes to the drawn (art) meshes;
  - widen each type's parts until the body is as wide as its circle;
  - or keep circles for the crowd and leave part contact for hits and ragdolls.
- With parts deciding, `full` repeated exactly: in fresh pages, at 1 and at 3 frames, and on farmer 2. `ragdoll == hits` held.

### Widths fitted to the figure as drawn (2026-12-08, the user's choice)

- **`unitFit(factory, unit, drawn)`** fits a second set of shapes per type with the design's own meshes on (no `baseRigOnly`). It is cached
  apart from the base-rig fit, which hits and the debug view still use. Crowd radii come from it (`main.ts` `ragdolls.fitOf`).
- **The widths now match the circles** (at rest, half-width = shoulder out plus arm radius):

  | unit | torso | head | arm | leg | half-width | circle |
  |---|---|---|---|---|---|---|
  | farmer | 0.17 | 0.45 | 0.07 | 0.15 | 0.36 | 0.46 |
  | squire | 0.21 | 0.23 | 0.07 | 0.08 | 0.38 | 0.42 |
  | hoplite | 0.27 | 0.19 | 0.25 | 0.08 | 0.52 | 0.48 |
  | halfling | 0.18 | 0.16 | 0.06 | 0.06 | 0.25 | 0.26 |
  | knight | 0.40 | 0.33 | 0.35 | 0.14 | 0.85 | 0.56 |
  | protector | 0.33 | 0.20 | 0.38 | 0.07 | 0.65 | 0.48 |
  | berserker | 0.25 | 0.25 | 0.07 | 0.08 | 0.36 | 0.68 |
  | chieftain | 0.45 | 0.33 | 0.13 | 0.14 | 0.62 | 0.72 |
  | pirate captain | 0.58 | 0.24 | 0.13 | 0.17 | 0.44 | 0.56 |

  The widest shape per tag is used, so some parts are wide: the farmer's hat brim makes his head 0.45; the knight's shoulder pieces his arms
  0.35. The shapes stay centred on the bench skeleton's bones; the drawn shapes' offsets from them aren't kept.
- **Clump** (three allies spawned on one spot, seeded): they spread to 0.89 / 0.96 / 1.78 m in 0.9 s, against 0.85 / 1.12 / 1.51 m with
  circles. With the rig's widths they stayed as close as 0.2 m.
- **80 against 80** (20 s, wood, headless):
  - allies' nearest 1.03–1.05 m and enemies' 1.90–1.91 m, the same as with circles;
  - the resolver takes 5.1–6.6 s, against 3.5–3.8 s with circles (both noisy).
- **Determinism:** `full` repeats exactly in fresh pages and at 1 and 3 frames. `ragdoll == hits` holds. `full` is now a battle of its own.
- **Scenarios** (wood):
  - `off`: 98/108, the same 10 failures as before. Its expectations aren't edited.
  - `full`: 97/108 in the suite.
- **Changed under `full`, against `off`:**
  - **Now pass:**
    - `battlefeel_impact_projectile_splash_legacy_tank_shell`;
    - the three crowd scenarios that failed with the rig's widths: `physics_crowd_separation`, `crowd_physics_halfling_vs_knight` and
      `crowd_physics_clubber_vs_protector`.
  - **`physics_mammoth_shove_line`** (fails under both, but changed): the mammoth now really meets the line. Alone, the squire's push
    passes; the farmer's is 0.26 against 0.9, the hoplite's 0.41 against 0.6. In the suite the farmer read 0.34.
  - **`crowd_topple_clubber_vs_protector`:** the clubber moves 0.19–0.20 m, against 0.3 (0.29 under `off`). It fails under both.
  - **Failed in the suite but passed run alone in a fresh page:** `battlefeel_shield_wall_vs_light_swarm` (protector moved 2.09 m, at most
    2 allowed) and `boss_super_peasant_pursuit` (the captain untouched at 1.9 s). Seeded and alone, the captain falls at 1.0 s under both
    circles and parts. The suite runs every scenario in one page, unseeded, so these depend on what ran before them.
  - New expected values under `full`, with reasons, are phase 4e's.

### Per joint, and the checks on the drawn fit (2026-12-08)

- **Per joint, not per tag.** At first the widest shape per tag set every part of it, so the knight's shoulder pieces widened his forearms
  and his half-width was 0.85 m against a 0.56 m circle.
  - Now each shape counts for the joint it hangs under. The knight is 0.67 m; his upper arm is 0.17 m and his forearm 0.35 m (the shield
    on it).
  - The first try at per joint read only the joint's own shapes. The heads came out 0.02–0.09 m, since a wood head's ball hangs on a node
    of its own.
  - Clump: 0.79 / 0.90 / 1.58 m at 0.9 s.

  | unit | torso | head | upper arm | forearm | thigh | shin | half-width | circle |
  |---|---|---|---|---|---|---|---|---|
  | farmer | 0.17 | 0.45 | 0.07 | 0.05 | 0.07 | 0.15 | 0.36 | 0.46 |
  | squire | 0.21 | 0.23 | 0.07 | 0.06 | 0.08 | 0.07 | 0.38 | 0.42 |
  | hoplite | 0.27 | 0.19 | 0.07 | 0.25 | 0.07 | 0.08 | 0.33 | 0.48 |
  | knight | 0.40 | 0.33 | 0.17 | 0.35 | 0.14 | 0.13 | 0.67 | 0.56 |
  | protector | 0.33 | 0.20 | 0.06 | 0.38 | 0.07 | 0.07 | 0.33 | 0.48 |
  | berserker | 0.25 | 0.25 | 0.07 | 0.05 | 0.07 | 0.08 | 0.36 | 0.68 |
  | pirate captain | 0.58 | 0.24 | 0.13 | 0.08 | 0.10 | 0.17 | 0.44 | 0.56 |

- **80 against 80:**
  - allies' nearest 1.00–1.01 m and enemies' 1.91 m, against 1.02–1.04 m and 1.88–1.90 m with circles;
  - the resolver takes 5.1–6.4 s, against 3.4–3.5 s with circles;
  - 83–86% of enemy contacts have an arm in them. That count includes forearms carrying shields, so it doesn't tell a swinging arm from a
    shield.
- **The drawn fit doesn't touch the battle.** It spawns and disposes an art copy mid-battle, so `full` was run on shadow with it: still
  `full == hits` at fixed steps. A mid-battle shot under `full` shows the wood figures and their materials whole.
- **Scenarios with per-joint widths** (wood, the suite run alone): `full` passes 98/108, the same count as `off`.
  - Against `off`:
    - `battlefeel_impact_projectile_splash_legacy_tank_shell` passes;
    - `battlefeel_shield_wall_vs_light_swarm` fails: the protector is pushed 2.13 m, at most 2 allowed.
  - `physics_mammoth_shove_line` reads no push again: the mammoth's blows drop the line before it meets it, as under `off`.
  - `crowd_topple_clubber_vs_protector`: 0.22 m against 0.3 (0.29 under `off`).
  - `boss_pirate_queen_duel` fails under both. Under `full` it also reads 3.41 m of the queen's movement against at least 3.5.
- **Suite-only failures are unseeded draws, not timing.** The scenario pages don't seed `Math.random`, so every run of a scenario is a
  different battle: under `off`, four runs of the shield wall in one page gave four different end states.
  - A scenario near its limit then passes on some runs and fails on others:
    - the shield wall under `full` failed 1 of 3 with the page's frame loop running (2.21 m), and passed 5 of 5 with it stubbed;
    - `boss_super_peasant_pursuit` failed once in the suite and passed 10 of 10 repeated.
  - So the shield wall's push is a real shift under `full`, close to the line. Phase 4e should seed the scenario runs before setting new
    values.

## Phase 4b: balance from the stance (2026-12-08)

A lumped model, not a free body.
- Each man keeps a balance offset across the ground (`RuntimeUnit` `_leanX/_leanZ`, in the crowd profile's pressure units).
- Pushes add to it as vectors, so opposed pushes cancel; today's accumulator adds them up whatever their direction. Recovery shrinks it at
  the accumulator's rate, and it's capped at `balanceCapacity`.
- He topples when it passes `toppleThreshold` × the stance's scale that way, or launches past `launchThreshold` × the scale. The direction is
  the offset's.
- **The stance's scale** (`physics/balance.ts`) is how far his feet reach that way, against a man standing with his ankles under him (foot
  0.12 m plus the shin's radius):
  - the feet are his animated pose's ankle points as the ragdolls' world last drove it (the crowd's `LivingShape`), so there are no new pose
    reads;
  - it's clamped to 0.6–1.8;
  - so a planted foot holds that way and a lifted one doesn't, and a man at rest pushed along his facing meets today's threshold.
- **Hooks:** the push (`_updateCrowdPhysicsState`), the recovery line and the resets. A man with no stance (vehicles, quadrupeds, the first
  step) keeps the accumulator.
- **Modes:** `balance.mode` is off | shadow | on (`mode.ts` `balanceFor`), on under `full`. `window.game.setBalance` and `balanceLog`.
- **No grace time:** the plan's short grace isn't added; nothing flickered without it.

### Results

- **The battle:**
  - With balance on shadow, `full` is unchanged: it matches `full` with balance off, at fixed steps.
  - With it on, `full` repeats exactly in fresh pages.
- **Staged:** a squire standing still, one push from the front or from the side at rising strength (`balance-staged.mjs`).

  | | 0.5 | 1.0 | 1.5 | 2.0 | 3.0 | 4.0 | 6.0 |
  |---|---|---|---|---|---|---|---|
  | accumulator, front | | | down | down | down | down | down |
  | accumulator, side | | | down | down | down | down | down |
  | stance, front | | | down | down | down | down | down |
  | stance, side | | | | | down | down | down |

  His feet are spread sideways (ankles 0.13–0.15 m out), so a side push takes twice the strength. The accumulator can't tell the two apart.
- **80 against 80** (20 s, shadow, `balance-check.mjs`), of the pushes on a free man:
  - **Topple calls:** where either rule would topple him, they agree on 54; the accumulator alone calls 74, the stance alone 22.
    Directions never differ by more than 45°.
  - **Opposed pushes:** 9% of pushes push against his lean, and cancel in the vector.
  - **No stance:** 15% of pushes land on a man without one (vehicles, quadrupeds, his first step).
  - **Down as often:** sampled every 0.5 s, men are down 707 times with the accumulator, 733 with the stance rule on, and 777 in shadow
    (a different battle each, from the crowd).
- **Scenarios under `full` with balance on** (wood, run alone): 97/108.
  - Every topple scenario passes (`physics_topple_thresholds`, topple direction, chain topples).
  - Against `off`:
    - `battlefeel_shield_wall_vs_light_swarm` passes again;
    - `battlefeel_impact_projectile_splash_legacy_tank_shell` fails, as under `off`;
    - `physics_crowd_separation` fails by 2 cm (0.68 against 0.7). It is near its limit, and the scenario pages are unseeded.
  - `physics_mammoth_shove_line`: the pushes now read 0.28 / 0.85 / 0.07.
  - `crowd_topple_clubber_vs_protector`: 0.18 m against 0.3.

### Not done in 4b

- **Downed and recovering** still run on the clocks. The plan reads them from the ragdoll (pelvis low and still; standing again). That would
  be the first time the battle reads the free-body world. It waits until that world is shown deterministic under load with
  `renderWhenReady`.
- **Feet are ankle points,** with a fixed foot length (scaled by nothing). The fit has the feet's drawn shapes; they aren't used.

## Phase 4c: impact damage (2026-12-08)

Under `full` (`physics/impact.ts`, hooked in `SimulationSystem._landMeleeBlow`; `game.setImpact(off|shadow|on)`, `game.impactLog()`):
- **Damage × a closing-speed factor:** `1 + 0.1 × closing`, clamped to 0.6–1.4. Closing is how fast the two men came together along the
  blow over the last step (m/s), from the roots the part hits note at each step's start (`PartHits.closingSpeed`). A man run onto a blade
  takes up to 1.4×; one already flying off it as little as 0.6×.
- **Head:** a blow the swing swept through his head (not the nearest-part fallback) is multiplied by his hat's `HEAD_MULTIPLIER`
  (`combatProfiles.ts`): 1.3 bare or cloth, 1.05–1.2 for helms and skull masks.
- **Blunt push:** a blunt weapon (`BLUNT_WEAPONS`: clubs, maces, hammers, staves, fists...) pushes `1 + 0.15 × closing` harder, up to 1.6×;
  never softer.
- Both are applied before the dwell is judged (it weighs damage against health), and the withheld dwell throw takes the scaled push.
- The `rosterManifest` knobs are in the base damage already and still apply. A body without shapes, or a blow without noted roots, is
  scaled by nothing.

### Changed from the plan: closing speed, not the weapon's speed

The plan scaled damage by the weapon part's speed at contact. Measured in shadow first (`impact-duels.mjs`: each type against four squires,
seeded; each blow's weapon speed in the world, relative to the root, and the faster of the swept window's two steps):
- **The same type's clean blows don't repeat.** A knight's eight blows on a standing man read 0.7–8.9 m/s (0.6–26.6 over the window), a
  hoplite's alternate 0.1 and 13. The land moment is still scripted, so where the drawn swing happens to be at it is the animation's phase,
  not the blow's force.
- **Some props jump.** The captain's weapon reads about 34 m/s every blow, standing still, and peaks at 82 and 142 m/s (1.4–2.4 m in a
  step): its box's ends trade places or the prop snaps between poses.
- **A fixed reference would be a hidden stat change.** Medians by type ran from 0.2 (hoplite) to 34 (captain), so one reference speed
  would pin some types at 0.6 and others at 1.4 for good.

So a factor from it would be a dice roll per blow, and a re-balance by type. Closing speed is physical and steady: in the 80 against 80
(seeded, 20 s) its median is 0 (men trading blows in place), its 95th percentile +3.1 m/s (a charge), its 5th −6.5 (a man thrown off by
the last blow). The weapon's speed stays in the shadow log (`PartHits.strikeSpeed`) for when blows land on contact instead of on a clock.

### Results

- **Shadow changes nothing:** the same battle with 4c on shadow is identical to it off (`same-battle21.mjs`, wood, `full:impoff` against
  `full:impshadow`). With 4c on, `full` gives the same state twice.
- **`off` suite:** 98/108, the same ten failures.
- **`full` suite** with 4c on (wood, run alone): 99/108: nine of the ten `off` failures; `battlefeel_impact_projectile_splash_legacy_tank_shell` passes.
  Under 4b it was 97/108; these pages are unseeded, so ±1–2 is the run.
- **Total damage** (80 against 80, seeded, 20 s, `impact-totals.mjs`): about 720 blows a battle; 4c scales their damage by 0.986 overall
  in shadow and 0.971 on. Head blows are 4–5% of them; blunt 15–18%. So 4c moves who takes the damage more than how much there is.

### Not done in 4c

- **Survivors** aren't compared: the 80 against 80s in `impact-totals.mjs` run one after another on one page, so each draws different random
  numbers and is a different battle (11/80, 13/78, 16/79 alive). A side-by-side on fresh seeded pages belongs to 4e.

### Frames drew the battle's random numbers (2026-12-08)

A frame drawn after a real-time pause drew from the battle's `Math.random`: Babylon's particles emit by the real time since the last frame
and draw random numbers as they do. Measured (`render-random.mjs`, under `off`): mid-battle, a frame drawn straight after another drew
none, one drawn 120 ms later drew 10, and every number the battle drew after that was shifted.
- **Fix:** under `hits`, `ragdoll` and `full`, `scene.render` runs inside `withOwnRandom` with a frame generator of its own (`main.ts`).
  `off` and `debug` still draw from the battle's numbers, so their battles stay byte-for-byte what they were.
- **Checked:** the same count under `ragdoll` draws none; one seeded battle with 0, 150 and 400 ms pauses before each frame ends in the
  same state under `off`, `ragdoll` and `full` (`pause-battle.mjs`; its frames happened to draw nothing under `off` either);
  `ragdoll == hits` still holds, and `full` gives the state it gave before.
- **Not shown to be phase 3's case** (one corpse 1 cm off, ragdoll runs only, under load with `renderWhenReady`). Rerun under load
  (`same-battle17.mjs`, `renderWhenReady`, a 160-man battle running beside it): ragdoll matched hits 5 of 5 with the fix, and 4 of 4
  with it switched off. That case no longer shows at all, so its cause is still unknown; a shifted random stream would also have
  changed the whole battle, not one corpse by 1 cm.
- **Still real-time:** the camera's shake (`cameraController.update`, run only by the live frame loop) draws `Math.random`, and the
  impact shake's cooldown is on `performance.now`.

## Phase 4d: the port (2026-12-08)

The list of every topple and downed use is [physics-port.md](physics-port.md). First port tried: blasts weighed by the stance. Not kept:
every blast and heavy-blow throw lifts the man clear of the ground (3.2–11 m/s and at least 5 m/s), so the script's forced throw is
already what physics gives; see the port list. The next step is the one every "read" row waits on: the toppled, downed and recovering
states read from the ragdoll, once the free-body
world is shown deterministic under load (phase 3's case no longer reproduces; above).

### Reading downed and recovering from the ragdoll: measured, not built (2026-12-08)

The plan reads the states from the active ragdoll: downed while the pelvis is low and still, up when the springs have him standing.
Traced (`Ragdolls.traceFalls`, one trace per fall, `fall-trace2.mjs`; seeded 40 against 40 melee, 12 s):

| | `ragdoll` | `full` |
|---|---|---|
| falls traced (ended by another fall) | 65 (15) | 83 (26) |
| toppled: fastest point, median m/s (share over 5 / over 15) | 7.2 (59% / 12%) | 8.2 (67% / 16%) |
| downed: the same | 1.8 (39% / 15%) | 5.1 (51% / 18%) |
| pelvis from root across the ground, median m | 0.64–0.74 | 0.63–0.67 |
| clean falls calm for 20 steps before he is up | 2 of 12 | 1 of 12 |

- **The fallen are tied, so the doll reads the script back.** A toppled or downed man's pelvis is pulled to his scripted root (`tied`),
  and the rest of him follows the limp pose; getting up is a pull to the animated pose over a fixed time (`rise`). "Low and still" would
  be the script's own fall, blurred.
- **It is rarely still.** Toppled bodies move fast in both modes, so not because of the living: it is the scripted fall itself. Almost
  no fall is calm before the clock has him up.
- **Under `full` the standing kick the downed:** the downed body's fastest point moves nearly three times as fast as under `ragdoll`,
  from standing men's kinematic legs inside it. That is what `full` draws today. (Freeing them showed it was mostly the tie: below.)

So the getters stay on the clocks. The real fork is the tie: free the fallen (the root follows the pelvis, the clocks only limits), or
keep falls scripted and the ragdoll drawing only. That is put to the user.

### The fallen freed: the body moves the man (2026-12-08, the user's choice; slice 1)

Under `full` a man toppled or down is no longer tied to his scripted root. His ragdoll falls freely, and the battle's man is moved across
the ground as far as its pelvis moves (`Ragdolls.freeFallen`, `freeFallenOn` in `mode.ts`; `RuntimeUnit.moveWithBody`). This slice leaves
his clocks alone: they still say when he is up. `ragdoll` keeps the tie, so `ragdoll == hits` still holds.

- **Who is freed.** Only a man with a ragdoll (humanoid rigs; machines, beasts, riders and `KEEP_CANNED` keep the scripted fall) who wants
  `tied`, is not hung, and whose root is on the ground. In flight (a blast's arc) he is tied to the battle's arc until he lands, as the dead are.
- **What moves him.** His root moves by his pelvis's own movement across the ground, then is put out of walls as anyone is. Not his
  animated pelvis put onto his body's: the limp pose shifts the pelvis about under the root, and that moved men 4 m back and forth over
  falls that went 1 m. Height stays the battle's.
- **What reaches his body.** Whatever the battle does to his root between steps (his slide from a blow or a charge, the crowd's shoves, a
  wall) carries his body with it as it lies (`RagdollWorld.translate`, which keeps its speed and its calm count). So his root moves by what
  the battle did plus what his body did. Two ways were tried first and dropped. Giving the battle's pushes to the body as speed: the crowd's
  separation, given each step, pushed downed men 3 m on average and up to 21 m. Leaving the crowd's touch to the ragdolls' world: the
  world's ground holds a sliding body far harder than the battle's friction, and machines and beasts are not in it, so a wheelbarrow's
  charge moved a toppled clubber 0.19 m, not the 1.1 the scenario asks.
- **Two limits.** A living man's body starts no faster than 6 m/s a point (`FREE_HANDOVER_SPEED`): the fall's first step is the animation's,
  which snaps a pose across a step, and free that threw a squire 2.5 m up. Free, no point of his moves faster than 6 m/s (`FREE_SPEED`,
  `RagdollWorld.capSpeed`): the men standing are kinematic, of no mass, and a swinging arm deep in a body lying free threw a berserker 20 m.
- **The battle's ground is no longer flat under `full`.** The ragdolls lie on the drawn terrain (`groundAt`) and on obstacles of assumed
  height, and a free man's root follows his body, so the hills and the assumed heights now move the fallen.

Traced as before (`fall-trace3.mjs free|tied`; the same seeded 40 against 40, 12 s, `full`; clean falls are those not ended by another):

| | tied | free |
|---|---|---|
| falls traced (ended by another fall) | 83 (26) | 63 (10) |
| toppled: pelvis, median m/s (fastest point) | 1.77 (8.2) | 0.05 (1.8) |
| downed: the same | 0.66 (5.1) | 0.00 (0.13) |
| root moved while down, net, median (most) m | 0.62 (4.1) | 0.59 (1.6) (before the carry above; 1.0 (3.6) with it) |
| clean falls calm for 20 steps before he is up | 6 of 57 | 30 of 53 |

- **The downed were moving because of the tie, not the legs.** Free, a downed body's pelvis is still and its fastest point moves at 0.13
  m/s: the "kick" read above was the pelvis dragged after a root the crowd shoves about, more than the standing men's legs.
- **Freed, more than half the falls lie still before the clock stands them up**, so reading downed and recovering from the body has something to
  read. That is slice 2: the clocks become a shortest and a longest time down, and he gets up when his body is calm between them.

Checks on slice 1 as first committed (with the push hooks slice 2 replaced): `off` passes 98 of 108 with the same failures; `ragdoll ==
hits` still; `full` run four times under render load (`renderWhenReady`) is the same battle each time; impact damage (4c) x0.975 overall
under `full` (x0.971 before). Its one `full` suite run, 99 of 108, was luck: the harness draws unseeded random numbers, and the charge
scenarios below fail now and then.

### Held down while the body moves (2026-12-08; slice 2)

Free, a man's body now has a say in when he gets up (`Ragdolls.decideRise`, `RuntimeUnit.setDownedUntil`). His scripted time down is the
shortest. If his body has not been calm for 20 substeps (`CALM_TO_RISE`) by then, he is held down until it is, at most a second longer
(`RISE_LATE`), and never more than his scripted time down again: the headbutter's dive is down 0.22 s by design, and is now down
0.75–0.77 s against 0.53 s tied (a seeded 40 headbutters). His recovery keeps its length.

**The pose hits read is kept under the body.** The battle's hits read the animated limp pose around the root, not the ragdoll. Moved by his
pelvis alone, that pose lay a median 0.55 m off the body drawn while he was down (0.01 m tied), so blows and arrows on a fallen man would
land beside him. Each step his root is also drawn a tenth of the way (`POSE_PULL`) toward where his animated pelvis would lie on his body's:
0.14 m off, median. A gentler 0.03 left 0.29 m. The cost: his root sits among the men standing, who shove it, and the shoves carry his body,
so a downed body's pelvis moves at 0.43 m/s median (0.02 without the pull).

Traced the same way:

| | clocks only (slice 1) | held while moving |
|---|---|---|
| clean falls: time down, median s (scripted median 1.21) | the clock | 1.63 |
| clean falls calm for 20 steps before he is up | 30 of 53 | 33 of 54 |
| root moved while down, net, median (most) m | 0.59 (1.6) | 1.03 (3.2), with the carry and the pull |

The charge scenarios move: `crowd_topple_wheelbarrow_charge` and `battlefeel_impact_heavy_charge` fail now and then freed (the wheelbarrow 1 of 8 runs with the code as it stands, the heavy charge 0 of 8; 3 of 16 together before the carry stopped waking bodies), never in 16 runs tied
(the harness draws unseeded random numbers, so each run is its own battle). Not traced: likely the toppled clubber's root, going where his body
falls, passes the charge to the halfling behind him differently. That is an expected result for 4e to redraw. `full` otherwise passes 99 of 108, its failures `off`'s plus `physics_crowd_separation`, which misses by a few centimetres now and then tied too (1 of 5 runs).

Getting up early when calm was tried first and not kept, at 40% and at 75% of the scripted time. A squire thrown down alone lies calm at
once. Up early, he took the arrows aimed at him standing instead of having them pass over (`hits_arrow_over_downed_unit` failed under
`full`), and at 75% whether he did turned on the battle run before it. Reading the getters themselves from the body (downed while the pelvis
is low and still) is not done. The clocks, now moved by the body, still answer `isDowned` and `isRecovering`, so every "read" row in the
port list reads the body through them.

Checks on slice 2 as committed: `full` run three times under render load is the same battle each time; `ragdoll == hits`; one `full`
suite run passes 98 of 108, every failure one `off` has too; impact damage x0.970 overall under `full`, so the free roots do not inflate
closing speed.

### The shield wall as links (2026-12-09; slice 3)

The port list's constraint rows. Off `full` a braced man (on his slot in a shield wall) cannot be toppled by crowd pressure at all. Under
`full` the wall is linked men instead (`SimulationSystem._linkShieldWalls`, `RuntimeUnit.wallLinks`, `_takeWallShare`): each braced man is
linked to the braced men of his side whose slots lie within 0.9 m of his (`WALL_LINK_REACH`: the next man across at 0.54 m and the men
diagonally behind or ahead at 0.80 m, not two along at 1.08 m). A crowd push on a linked man is shared evenly among him and his links; each
share goes into that man's lean as a push of his own would (4b), his stance decides whether it folds him, and a share is not passed on
again. A man who falls or is thrown is out of his wall that step, so his links break and the men beside him have fewer to share with. A
braced man with no links keeps the old immunity.

- **The slot snap stays scripted** (open question 5). It is what keeps a wall in its formation and look (the boards lapped into one band);
  done by links in the crowd solver it would be a new solver for one look. Rank keeping still reads `wallBraced`, which is now the same men
  as those linked.
- **No joint stiffness.** The plan asked for "joint stiffness plus a link between neighbours". The standing are kinematic bodies on their
  animated pose: they have no joints to stiffen. Sharing the push is the brace's stiffness.
- **Blasts and blows are untouched.** They throw a braced man as before (a launch is already an impulse; port list).

Measured (`wall-trace.mjs`: a seeded wall of 8 protectors and 8 hoplites two deep, charged by 24 men for 10 s, `full`):

| | light charge (farmers, halflings, clubbers) | heavy charge (berserkers, clubbers, chieftains, knights) |
|---|---|---|
| links per braced man, mean | 3.59 | 3.27 |
| shares passed | 1496 | 419 |
| topples through the wall's shares | 0 | 5 (of 11 wall topples) |
| share of the wall braced, before / after | 0.987 / 0.992 | 0.871 / 0.731 |

So a wall holds against a light press as it did, and a heavy press can now fold it man by man. The heavy wall is lost either way (one
or no man left of 16, all 24 attackers standing). In isolation (`wall-probe.mjs`: one wheelbarrow into a lone protector, a pair, the
middle and the end of an eight-wide wall, four seeds) no share folded anyone: the wheelbarrow throws men by its trample launch, not by
crowd pressure, and that fells a wall with or without links. Which way a heavy wall's men go over (ends first or middle) is not traced.

Scenario runs, seeded now (the harness's `Math.random` replaced by the seeded one the battle scripts use, `scen-seeded.mjs`), 12 runs of
each crowd, charge and wall scenario under `full`, failures before / after: `crowd_topple_clubber_vs_protector` 6 / 3,
`crowd_topple_mammoth_pressure` 5 / 3, `crowd_topple_recovery_state` 1 / 0, `crowd_topple_wheelbarrow_charge` 0 / 1,
`battlefeel_impact_heavy_charge` 1 / 1, `battlefeel_shield_wall_vs_light_swarm` 6 / 6, `physics_crowd_separation` 3 / 3; 74 / 79 of 96 pass.
Each rep is its own battle (the seeded stream runs on through them), so these are rates, not one battle compared.

Checks: `off` passes 98 of 108 with the same ten failures; `ragdoll == hits`; `full` run three times under render load is the same battle
each time; impact damage x0.969 overall under `full` (x0.970 before).

### The headbutt dive: closed, measured (2026-12-09)

The port list marked the dive "physics": `headbuttSprawl` forces a launched topple along his facing and then writes the three clocks by
hand (down 0.22 s after he lands flat at 0.36 s, up by 0.86 s), open question 3. Measured before porting it (`headbutt-rows.mjs`, the seeded
40 headbutters against 40 of 4d's mixed line, `full`):

- **The dive is already an impulse.** As with the blast launches: a forced topple with its carry and lift, the fall itself the free body's
  (slice 1).
- **The topple clock already agrees with the body.** The pelvis is down flat (0.13 m) by 0.3 s in 39 of 40 dives, before the clock's 0.36
  s. Ending the topple when the body lands would move nothing.
- **The hold is a flat +0.22 s for a dive.** A diving body is rarely calm: at his scripted rise (0.55 s after the dive) it had 0 calm
  substeps in 39 of 40 dives; it is still sliding from the dive. Calm needs 20 substeps (0.17 s), so slice 2's hold almost always runs to
  its cap, his scripted time down again: 42 of 63 dives traced are down 0.75-0.77 s, against 0.53 s tied (44 of the 63 kept the dive's own
clock; the rest were knocked down again on top of it). This is slice 2's outcome, not new.
  Scaling the calm to the time down would not change it (no calm at all), and getting up before calm failed `hits_arrow_over_downed_unit`
  in slice 2. The headbutter is about 0.2 s slower per dive under `full`; that is for 4e's balance pass.

So the dive's rows close as the blast rows did: they stay as they are, the hand-written clocks being its shortest times.

## Phase 4e: new expected results and balance (2026-12-09)

The scripts are in `loop/scripts/physics-4e/` (they need the dev server on 5173).

### Scenarios: seeded, and no new expected values needed

`runScenarioCheck` now runs each scenario, replays included, on its own `Math.random` seeded by the scenario's name (`main.ts`
`scenarioSeed`). Before, the harness drew unseeded numbers and a check could pass or fail by luck (the charge scenarios above). The whole
suite run twice in one page (`scen-seeded.mjs`) gives the same result for every scenario.

| | passes | failures |
|---|---|---|
| `off` | 98 of 108 | the ten known ones (`crowd_topple_clubber_vs_protector` among them: its seed gives 0.29 against 0.3) |
| `full` | 99 of 108 | nine, every one of them also an `off` failure |

So no scenario fails only under `full`, and none needs a new expected value under it. The ten `off` failures (health bar, projectile
impact paths, mounts cleanup, the Dark Peasant, Monkey King and Pirate Queen bosses, the mammoth shove line, the clubber's topple) are not
physics, and are left as they were.

### Campaign: no winner flips

`campaign-flip.mjs`: every one of the 70 stages fought to its end (`runCampaignSmokeCheck` with the suggested player army, 120 s at most),
each on its own seeded random, under `off` and under `full`.

| | player wins | enemy wins | unfinished at 120 s |
|---|---|---|---|
| `off` | 1 | 66 | 3 |
| `full` | 2 | 66 | 2 |

No stage goes from one side's win to the other's. Three differ, each one ending unfinished in one mode: `adventure.a_fierce_rider` (enemy
win 6 of 7 standing under `off`, unfinished at 7 against 1 under `full`), `dynasty.zeus_and_other_folks` (level at 1 against 1 under
`off`, a player win with 4 of 6 standing under `full`), `spooky.cave` (unfinished at 9 against 2 under `off`, an enemy win with all 21
standing under `full`). The median share of the enemy left standing is 1.00 in both. The test is weak: the suggested army loses 66 of 70
stages either way, so it can show a flip on very few of them. No balance pass is called for by it.

### Sandbox balance: the flag is too coarse to act on

`balance-sweep.mjs`: each of the 139 roster units (Custom left out) in cost-matched fights, 1500 a side, against four reference
opponents (clubber, knight, archer, berserker), each fight seeded by its pair, 60 s at most, won on the health share left.

- The mean win rate moves +1.1 points from `off` to `full`.
- 37 units move more than the plan's 15 points, but with four fights a unit one fight is 25 points, so the flag catches any single fight
  that turns. 18 lose a fight and 15 gain one.
- Four move two fights (+50): `secret.mace_spinner`, `legacy.wizard`, `good.righteous_paladin`, `secret.solar_architect`.
- A pattern: the shield and spear men all gain a fight (`tribal.protector`, `ancient.shield_bearer`, `ancient.hoplite`, `medieval.squire`),
  which the shield-wall links and part hits would explain; and `viking.headbutter` loses one, as his longer dive would.

The plan's balance pass (knobs on the units that move, not on stages) needs a finer run first: more opponents or more seeds a unit, so a
move of 15 points means something. That, and the user's sign-off on the side-by-side below, are what the gate still waits on.

### Side by side

[physics-4e-off-vs-full.png](physics-4e-off-vs-full.png) (`sbs.mjs`): the same seeded 18 against 18 melee under `off` (left) and `full`
(right) at 1.5, 3, 4.5, 6.5 and 9 s. Under `full` the fallen lie as their ragdolls fell and the press is tighter; it is for the user to
sign off.

### The old look under full (2026-12-09)

The user signed off `full` under the wood art, and saw a lot of clipping under `?art=none&physics=full`.
- **Cause.** The crowd's part widths come from each type's fit to the drawn figure. The plain figures are much thinner than the wood ones (a clubber's torso 0.16 m against 0.25 m; the fit covers about 98% of what is drawn, so it is not wrong), and their shields are tagged as shields and left out, while a wood design's boards count as the arm that holds them. In the 18 v 18 probe (`loop/scripts/physics-4e/clip-probe.mjs`: nearest living neighbour over the two crowd circles) the plain men stood at a median 0.68 under `full` (53% under 0.7) against wood's 0.79 (40%) and `off`'s 0.91 (27%).
- **Counting shields for everyone was tried and dropped**: it changed the wood battle (a part of the wood farmer is tagged a shield) and did nothing measurable for the plain look.
- **The fix (the user's option A):** only a figure drawn without an art design (`activeDesign` null) is widened: its carried shield counts for the part that holds it, and its torso is at least `PLAIN_TORSO_SHARE` (0.6) of its crowd circle, a wood clubber's own share (`crowd.ts` `partRadii`, `ragdolls.ts`).
- **Checked:**
  - the wood radii are identical for the ten probe types, and the wood probe battle gives the same numbers as before; wood `full` still passes 99/108, the same nine failures;
  - plain `full` over four seeds: median 0.73-0.80, 39-46% under 0.7, in wood's range (0.76-0.82, 39-45%);
  - plain `full` passes 98/108 twice with the same results, and every failure is one plain `off` fails too (`off` 98/108 under `art=none`).

### Speed after the shield-wall links (2026-12-09)

`full` became the default on the user's word on 2026-12-09, ahead of this check and the finer balance run.
- **Headless** (`loop/scripts/physics-4e/perf-probe.mjs`: 100 against 100 wood humanoids, 20 s, each second's 60 battle steps timed and its one render taken off; two runs each):

  | | ms per 1/60 s step | of it, the ragdoll solver | of it, reading the living men's poses |
  |---|---|---|---|
  | `off` | 100.5, 101.9 | - | - |
  | `full` | 123.0, 119.3 | 2.4, 2.3 | 7.2, 6.9 |

  So `full` adds about 20 ms a step, a fifth, at 200 men. Reading the living poses is the larger part and grew faster than the men (1.6-2.0 s
  over 20 s at 80 against 80, about 1.5 ms a step); that read is where to cut first.
- **The plan's limit (200 humanoids at 60 fps on desktop) does not hold here under `off` either.** The step is about 100 ms headless, and in
  the desktop app's own browser on this laptop (Intel UHD graphics) 200 wood men drew 0.7 frames a second under `off`. The limit needs a
  desktop to measure on; on this machine physics is not what decides it.

### The finer balance run (2026-12-10)

`loop/scripts/physics-4e/balance-sweep.mjs` with `OPP=tribal.clubber,medieval.knight,medieval.archer,viking.berserker,ancient.hoplite,dynasty.samurai SIDES=2`:
every one of the 139 units (Custom left out) in 12 cost-matched fights, six opponents from both sides, each fight seeded by its pairing,
under `off` and `full` (wood art). One fight is about 8 points.
- **Mean shift: -0.3 points.** 82 units win the same number of fights; 33 move by one fight, 18 by two, 6 by three or four.
- **Moves of one or two fights go both ways about evenly** (16 up and 17 down by one, 5 up and 14 down by two) and are taken as the noise of
  seeded fights that a small change tips.
- **Moves of three or four fights (25 points or more):**

  | unit | wins off → full |
  |---|---|
  | `medieval.knight` | 5 → 9 |
  | `ancient.shield_bearer` | 0 → 4 |
  | `secret.mace_spinner` | 7 → 11 |
  | `tribal.protector` | 3 → 7 |
  | `secret.sensei` | 2 → 5 |
  | `evil.exiled_sentinel` | 5 → 2 |

  The four-fight run flagged the mace spinner (+2 of 4) and had the shield units up one each, so those are consistent. The shield units'
  gain fits what `full` does on purpose: blows and missiles land on parts and a shield takes them (`SHIELD_BLOCK`), and a braced wall shares
  a push. No knob is changed until the user has seen this list.

### Balance after the finer run (2026-12-10)

The user agreed to trim the Mace Spinner and to look into the Sensei and the Exiled Sentinel first. Each unit's 12 fights were run again on
their own (`loop/scripts/physics-4e/unit-fights.mjs`, one line a fight) under `off`, `hits`, `ragdoll` and `full`.
- **The sweep's per-unit numbers carry what ran before them on the page.** A unit run alone repeats exactly (the Mace Spinner under `full`:
  10 wins, margin 5.72, twice), but run after another unit it won 9, and in the sweep 11; the Sensei under `off` won 4 alone against 2 in
  the sweep. Each fight is seeded, but the page's state (ids, fitted shapes, clocks) is not reset between units. So a sweep move of two or
  three fights can be this alone; the health margin is the steadier measure.
- **Mace Spinner: trimmed.** Alone it wins 7 under `off` and 10 under `full` (margin 3.65 → 5.72), every way it was run. It comes from the
  `full`-only layers (under `hits` and `ragdoll` it wins 6): its fights against the berserker and the samurai turn from close losses into
  clear wins. `damageMultiplier` 0.1 → 0.08 (`rosterManifest.ts`, noted on the row): 8 wins under `full`, margin 4.13. At 0.09 it still won
  10. This is a hand change against the wiki ratio the stats script sets; a `stats.mjs` rerun would put it back. No scenario or campaign
  stage uses the unit.
- **Sensei: left.** Alone it wins 4 under `off` and 4 under `full`; the sweep's 2 → 5 was the page's history. Its single matchups do swing
  with part hits (against the knight it loses under `off` and wins under `hits` and `full`; against the berserker and the hoplite the
  reverse), and they cancel.
- **Exiled Sentinel: left, a change from part hits.** Alone: 4 wins under `off`, 2 under `hits` and `ragdoll`, 3 under `full` (margin
  -1.30 → -3.18). It is the `hits` layer, where blows land on parts and a shield takes them: its even fights with the hoplite turn into
  losses, and it loses wider to the clubber. That is the mechanic working rather than a fault in it.
