# Physics phase 0: engine test results (2026-12-07)

Plan: [physics-plan.md](physics-plan.md), phase 0.

- **Bench page:** `web/physics-bench.html`, with its code in `web/src/physics/bench/`. It isn't part of the game bundle, since Vite builds
  only `index.html`.
- **Script:** `loop/scripts/physics-bench.mjs`. It runs headless Chrome on swiftshader, like the loop's captures, and starts its own Vite
  dev server.
- **Raw numbers:** `output/physics-bench/results.json`.
- **Havok was removed after this test.** The package, `bench/havok.ts` and its cases in the script are gone. To rerun the comparison, check
  out the phase 0 commit (`physics: phase 0 engine test`), which still has them.

## The test

Both candidates build the same scene from `bench/rig.ts`:
- A humanoid is 10 capsules: torso, head, two upper arms, two forearms, two thighs and two shins.
- It has 9 joints: ball joints at the neck, shoulders and hips, and limited hinge joints at the elbows and knees.
- At rest no capsule touches another it isn't jointed to, and the scenes start with no overlaps.

There are two scenes of 200 bodies, each run for 720 substeps of 1/120 s (6 s):

- **heap**: five crossed layers of bodies lying on their backs, dropped on a 7.8 x 7.5 m patch. At 3 s the two halves are thrown into
  each other at 5 m/s; at 4.5 s every body gets a seeded kick.
- **lines**: two blocks of 100 standing bodies, 10 deep, charging at 4 m/s. They meet, topple and pile up, and get the same kick at 4.5 s.

Times are for the physics step only, per 1/60 s frame (two substeps). After each run, two **residuals** measure quality, the same check
for both engines:
- **overlap:** the deepest overlap between capsules of different bodies.
- **joint gap:** the worst joint gap. For Havok this is the distance between a joint's two pivots; for our solver, the worst bone stretch.

The candidates:

- **A. Havok** (`@babylonjs/havok` 1.3.14). One dynamic body per capsule, stepped by hand at the fixed substep. It was tested with a
  limited 6DoF constraint per joint, and with plain ball and hinge joints.
- **B. Our own solver** (`bench/xpbd.ts`, 360 lines).
  - Each body is 15 points, with its capsules running between them.
  - Distance constraints hold the bones and a rigid torso.
  - Minimum distances stand in for the elbow, knee and hip limits.
  - Capsules of different bodies are pushed apart at their closest points.
  - Pairs are found with a 2D spatial hash of bodies, then capsule boxes, then exact distance. The pair list is rebuilt every second
    substep.
  - It was tested at 2 and 3 iterations per substep.

## Results (one clean run, browser pane idle)

ms per 1/60 s frame, mean of the first 3 s / last 3 s (p95 in brackets), and the residuals at 6 s:

| Candidate | heap | lines | overlap at 6 s | joint gap at 6 s |
|---|---|---|---|---|
| **B. own solver, 2 iterations** | 7.8 / 8.5 (12.5) | 5.1 / 5.6 (7.0) | 0.9–1.3 cm | 1.6–2.7 cm |
| B. own solver, 3 iterations | 9.3 / 9.4 (13.2) | 5.2 / 6.4 (7.5) | 0.8–1.0 cm | 1.5–1.8 cm |
| **A. Havok, 6DoF joints** | 20.9 / 21.3 (24.6) | 18.4 / 19.9 (22.2) | 0.4–0.7 cm | 0.9–1.1 cm |
| A. Havok, plain joints | 18.7 / 21.5 (24.8) | 17.7 / 20.3 (22.7) | 0.4–1.0 cm | 0.9–1.1 cm |

- **Scaling (lines scene, mean ms per frame):** our solver takes 1.0 at 50 bodies and 2.3 at 100. Havok takes 4.1 at 50 and 9.0 at 100.
- **Over the run:** our solver's worst overlap at any moment, sampled every 30 substeps, was 2.2–3.6 cm, during the shoves. It ends at
  about 1 cm.

### Against the pass lines

| Pass line | B. own solver (2 it.) | A. Havok (6DoF) |
|---|---|---|
| **Desktop, 60 fps with 200 humanoids** | Physics alone takes 5–9 ms of the 16.7 ms frame. **Open:** today's frame cost isn't measured (below). | Physics alone takes 18–21 ms, which is over the whole frame. ✗ |
| **Phone, at least 30 fps** (proxy: 4x CPU throttle) | lines 20–24 ms (p95 30) ✓ for physics alone; heap 34–37 ms ✗ | lines 105–117 ms ✗, heap 119–125 ms ✗ |
| **Phone, at least 30 fps** (a real iPhone, Safari; the user's run) | **lines about 45 ms, heap about 55 ms ✗** (by the end of the run, physics alone) | not run |
| **Headless capture at most 1.5x slower** (today: 19.6 s per simulated second, 100 v 100) | 1.02 ✓ | 1.06 ✓ |
| **Same positions on two runs** (pose hash after 6 s) | ✓ identical across two fresh loads and under jittered frame times | ✓ identical across loads, under jitter, and across two separate script runs |

Other numbers:
- Havok's download is a 2.09 MB wasm file. It loads in 60–120 ms from the local server. Its world for 200 bodies takes 50–140 ms to set
  up (0.5–0.7 s throttled). Our solver sets up in under 5 ms.
- **Plain joints don't rescue Havok.** It costs the same with plain ball and hinge joints as with limited 6DoF ones. Its cost is the
  contact solver on about 2,000 touching capsules, plus Babylon's wrapper. Before the clean run, Babylon's per-body transform sync added
  about 3.5 ms per substep around Havok's own step, which alone is about our solver's whole frame.
- **Babylon's `Ragdoll` helper can't be used as it is.** It takes a `Skeleton` (`ragdoll.d.ts`), and our bodies are TransformNode joint
  trees. That holds with either engine.

## Sleeping (added after the iPhone run, 2026-12-07)

**Why it was needed:** the iPhone missed the phone line, and sleeping was the first fix.

**How it works** (`xpbd.ts`):
- Each body keeps a smoothed speed for its fastest point. A body that stays under 0.12 m/s for a quarter of a second sleeps.
- A sleeping body isn't stepped. In contacts it acts as a fixed obstacle.
- It wakes when shoved, when a contact presses into it deeper than 3 cm, or when an awake neighbour moves faster than 0.5 m/s.
- The speed is smoothed because a settled body's hand or foot spikes to 0.5–0.9 m/s now and then (the median is 0.04 m/s). Without
  smoothing, those spikes kept almost every body awake.

**Bench changes:** the run is now 12 s. Its last 3 s are a **settled** window, and the corner display shows the bodies asleep and the
settled cost.

Results (one run, our solver at 2 iterations, ms per 1/60 s mean, 200 bodies):

| | start 0–3 s | shoves 3–6 s | settled 9–12 s | asleep at 12 s | overlap / joint gap at 12 s |
|---|---|---|---|---|---|
| lines, sleeping | 3.7 | 4.6 | **2.1** | 183 | 0.45 / 1.3 cm |
| lines, no sleeping | 3.8 | 4.8 | 4.7 | 0 | 0.66 / 1.3 cm |
| heap, sleeping | 6.9 | 6.7 | **3.6** | 168 | 0.47 / 1.4 cm |
| heap, no sleeping | 6.3 | 6.5 | 6.2 | 0 | 0.55 / 1.3 cm |

- **The settled window costs about half.** Bodies are still falling asleep during it. Once 191 of 200 sleep, a frame costs about 1.1 ms.
- **The shoves cost the same,** because the bench wakes every body at once. A real battle rarely does.
- **At 4x throttle,** settled costs 12 ms (lines) and 19 ms (heap), against 27 and 34 without sleeping.
- **Scaling, lines, with sleeping:** 0.9 ms in the shoves and 0.1 ms settled at 50 bodies; 2.6 and 1.0 at 100.
- **Determinism holds.** Hashes are identical across loads and under jitter, with sleeping on and off.
- **No sleeper is left floating.** After waking every sleeper at 12 s, the biggest pelvis drop was 9.5 cm, a slumped body settling, and
  every sleeper had a point on the ground.
- **Capture ratio:** 1.01–1.02.

**On the iPhone, with sleeping** (Safari, the user's second run):

| | settled (mean 9–12 s) | live figure at 12 s | shoves |
|---|---|---|---|
| lines | **13 ms** | about 4 ms | higher than settled (not recorded) |
| heap | **29 ms** | about 27 ms | higher than settled (not recorded) |

- **That's 6–8x this PC's settled figures,** the same gap as before sleeping, so sleeping works the same in Safari. The phone is simply
  that much slower.
  - The pile isn't fragile either. Seven heap seeds on this PC all settle at 3.5–5.0 ms, with 152–189 of 200 asleep at 12 s.
- **Lines:** settling battle lines fit a phone's budget (13 ms, falling to about 4 ms as the field sleeps).
- **Heap:** a dense pile of 200 is still over budget at 12 s. All 200 bodies shoved at once stays over budget on a phone in both scenes.
- **For the later phases:**
  - Phases 1–3 can cap active ragdolls on phones.
  - Phase 4 needs more before it can run on phones: no work at all for sleeping bodies (their shapes and pairs are still rechecked every
    other substep), a Web Worker, and profiling in Safari.

## How the numbers were made fair

Each of these was fixed before the clean run:

1. **Arms touching the body at rest.** The arms first sat 0.20 m out, touching the torso and thighs. Havok collides parts of the same
   body that aren't jointed and our solver doesn't, so every Havok body started with four contacts fighting its joints. Moving the arms
   to 0.24 m cut Havok's cost by about a third.
2. **The heap starting with bodies overlapping.** The heap first spawned bodies on their sides with too much jitter, overlapping by up to
   12 cm at the start. They now lie on their backs, with nothing touching.
3. **Our solver missing contacts.** Its broadphase skipped some body pairs: a dedup stamp wasn't reset between passes. Shins of two
   bodies crossed and stayed 12.9 cm deep. Fixed; that case now ends at 1.1 cm.
4. **Run-to-run speed varies by about 1.5x on this machine** (power state). Today's baseline was 28.4 s in one run and 19.6 s in the
   next. So compare candidates within a run, as the table does: our solver is 2.5–4x cheaper at every size.

## What these numbers do not settle

- **Desktop 60 fps is open.** I tried to time today's 100 v 100 frame on the real GPU. Headless Chrome on the Intel UHD with the game's
  render loop stubbed took 880 ms per `advanceTime(16)`. That isn't how the game runs live, so I don't trust it. The browser pane's script
  tool failed on the large spawn.
  - Our solver needs today's frame to stay under about 8–11 ms to keep 60 fps with 200 ragdolls active. That has to be measured with
    physics hooked into the live game.
- **The phone line fails at 200 active bodies.** On a real iPhone in Safari (2026-12-07), our solver took about 45 ms per 1/60 s on the
  lines and about 55 ms on the heap. That is over the whole 33 ms frame of 30 fps before the game draws anything, and 2.5–3x over the
  15–20 ms that would leave the game room.
  - The 4x CPU throttle underestimated the iPhone by about 2x, so throttled figures are not a stand-in for a phone.
  - The iPhone was about 8x slower than this PC per body. At that rate a phone's budget is roughly 70–90 active bodies in a pile.
  - Phases 1–3 keep their ragdolls cosmetic, so a phone can run fewer at once. Phase 4, where physics decides the battle for every unit,
    can't do that, and needs the cost brought down first (sleeping, a Web Worker, profiling in Safari).
  - Phones need the plan's fallbacks: sleeping settled bodies, the active-ragdoll cap (phase 3), and a lower step rate far from the
    camera.
  - A real-device run is the user's to do, before phase 3 sets its caps:
    1. On the PC, run `npm --prefix web run dev -- --host`.
    2. On a phone on the same Wi-Fi, open `<Network address>/physics-bench.html?scenario=lines&iters=2`, then the same with
       `scenario=heap`.
    3. Read the corner: physics ms per 1/60 s of game time (the unit of the tables above), its worst value during the shoves, the
       settled value (9–12 s, with sleeping), and fps. About 15–20 ms or less leaves the game room in a 33 ms phone frame.
- **Quality differs.** Havok holds joints about 1.5x tighter and overlaps about 2x shallower. Our 1–3 cm is within a capsule radius and
  reads as the springy TABS feel, but feel was only seen in short pane runs.
- **Determinism is per browser.** Ours is deterministic by construction only within one JavaScript engine: `Math.hypot` and `sin`/`cos`
  aren't bit-exact across browsers. Captures and scenarios always run in Chrome, so this matches today's guarantee.
- **The bench runs from the Vite dev server** (unminified). Hot loops are optimised by the JIT either way.

## Trade-offs for the later phases

- **Twist:** our solver's bones are point pairs, so a bone has no roll of its own. Before phase 3 can drive the joint nodes, each limb
  needs a roll reference, taken from the torso frame or from a third point per limb. Havok gives full transforms.
- **Shapes:** Havok has boxes, cylinders and convex hulls ready for shields and vehicles. Ours would need box-capsule tests written in
  phases 1 and 2.

## Recommendation

**B, our own solver, at 2 iterations per substep.**
- It is 2.5–4x cheaper than Havok at every size tested, and it keeps overlaps around 1 cm.
- It needs no 2 MB download.
- It is deterministic by construction in Chrome.
- It is the only candidate with a path to phones. Havok's physics alone is over a desktop frame at 200 bodies and about 4x over the phone
  budget.

Before phase 1 builds `physics/world.ts` on it:
1. ~~Sleeping for settled bodies.~~ Done (above).
2. ~~A real-device phone run of the bench.~~ Done twice: it failed at 200 active bodies. With sleeping, settled lines fit (13 ms) and a
   settled heap doesn't (29 ms).
3. Timing the full desktop frame once physics is hooked into the game.
4. For phase 4 on phones: no work for sleeping bodies, running physics in a Web Worker, and profiling in Safari.
