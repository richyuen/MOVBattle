# Physics phase 3: men who fall are ragdolls (2026-12-07)

Plan: [physics-plan.md](physics-plan.md), phase 3. Solver: [physics-phase0.md](physics-phase0.md). Hits: [physics-phase2.md](physics-phase2.md).

- **Code:**
  - `web/src/physics/world.ts` is phase 0's position-based solver grown for a battle.
  - `physics/ragdolls.ts` hands units to it and draws them.
- **Hooks in existing files:**
  - `simulationSystem.ts`: steps the ragdolls after the units are posed (beside part hits).
  - `main.ts`:
    - builds the ragdolls and installs their drawing ahead of the terrain lift;
    - gives them the map's obstacles;
    - clears them on `resetBattle` and `playAgain`;
    - lets them settle on the result screen.
  - `runtimeUnit.ts`: `isHung` and `isLimp` getters (`isLimp` is the animator's own limp rule).
  - `map/obstacles.ts`: an optional `height` the battle ignores.
  - `mode.ts`: `ragdollsOn`.
- **Try it:** `?physics=ragdoll`, which includes `hits`.
- **Default unchanged:** `?physics=off` is still the default. Under `off` and `hits` no body is ever added and nothing is stepped or drawn.

## Physics only draws

The plan says the simulation's clocks still decide every state change in this phase. Ragdolls go one step further and never touch the
battle at all:
- The bodies step with the battle and read the animated pose through physics' own `PoseReader`.
- Just before a frame is drawn, each ragdoll's pose is written onto the unit's joints below the root.
- Just after the frame, the joints get back what the animation gave them: the same quaternion objects, refilled, since an animation may hold
  on to them.
- The world matrices of every living ragdoll are then recomputed from the animation.
  - Babylon hands back a cached world matrix until the next frame, so a hand or a blade the battle read before then would hold the ragdoll's
    pose. The first comparison failed before the recompute was added and passed after it. Its run conditions weren't controlled, though
    (see Results).
  - The terrain lift recomputes after the frame for the same reason.
  - Corpses aren't recomputed. Doing all 150 cost 176 ms a frame (headless), and the battle doesn't read a corpse's joints; the comparisons
    below hold with corpses left out.
- While drawn, each joint is pinned to its handover position and scale too, as are the hands and head top. An animation that moves a hand
  (a bow draw) or squashes the torso would otherwise shift the joints below it off the ragdoll's points.

So a battle under `ragdoll` is the battle under `hits`, and that is the check.

What that costs:
- Hits still land on the animated body, not the ragdoll. That waits for phase 4.
- The canned death spin and topple lean still run in the battle, with their `Math.random` draws, so the battle's random numbers don't move.
  They aren't seen: the hip is placed against the spinning root, so the root's turn cancels out. Physics itself draws no random numbers.

## Who becomes a ragdoll

A unit is handed over the step after it:
- dies;
- topples, goes down, or is blasted and still in the air (`isLimp`);
- or is hung on the Reaper's tendril.

Handing over a step late gives each point the speed the animation was moving it at: a topple's tip, or a death throw. The body is built
from the pose at handover:
- Its bones keep the lengths they had then.
- Radii and masses are the bench man's (`bench/rig.ts`), scaled by the unit's pelvis-to-neck length.

Humanoids only. Each of these keeps the old fall:
- **Machines** (`isVehicleUnit`) and **quadrupeds**.
- **Riders:** their hip doesn't hang straight from the root, so the rig check skips them.
- **The tank, the chariot and the barrel roller:** a list of root children over the roster showed them carrying their machine on the root,
  outside the hip, so the man would fall out of his hull.

Other things hang off the root and simply stay put: auras, the dark peasant's hands, a planted pavise. Of 154 unit types, 133 are handed over.

## What each body does

| State | Pull | Result |
|---|---|---|
| Dead | The pelvis, across the ground only, gently (`CORPSE_PULL`, about 0.7 s to close a gap); killed in flight, as a man down until his root first lands | Falls freely and ends where the battle has the corpse |
| Down, toppled, blasted, hung | The pelvis toward the animated pelvis (`PELVIS_PULL`) | Goes where the battle sends him, limbs loose |
| Getting up, or standing again | Every point toward its animated place, harder over 0.5 s (`RISE_PULL`) | Let go once he stands |

- **Why the dead are pulled at all.** Without the pull, the canned death slid a halfling's root on 4.8 m after his ragdoll had stopped.
  Anything that reads the corpse, such as a raise, would then pull a body back across the field.
- **Killed in flight.** A blast carries the battle's root on its arc, over fences and walls. A body let go at death had about 2 m/s of
  rise against the root's 6, so it fell short into a fence the battle had carried him over, and lay there for good. While his root is
  in the air (`AIRBORNE`, 5 cm) a dead man is tied by the pelvis as a man down is. The first landing ends it: the root bounces, and the
  tie coming back on a 2 m gap threw a body through the fence it had caught on.
- **No pull outruns a wall.** A pull moves a point at most 5 cm an iteration (`MAX_PULL_STEP` in `world.ts`, 24 m/s at 4 iterations),
  so the contacts and statics solved after it always win.
- **Sleeping and freezing.** A dead body that is asleep for 2 s is frozen: it never wakes, and stays a collider. A corpse left asleep more
  than 0.4 m from where the battle has it is woken and drawn over.
- **The cap.** Beyond 160 bodies, the oldest frozen corpses leave the world and are drawn as they lie.
- **Removal.** A unit removed from the battle (corpse cleanup, a reset) loses its body.

## The solver (`world.ts`) against phase 0's bench

What changed from phase 0:
- **Bodies come and go.** A new body takes the lowest free slot, so the solve order depends only on the order of adds.
- **Per-body size.** Each body has its own bone lengths, radii and masses.
- **Gravity is the battle's 22 m/s²**, so a tied body keeps up with its flight.
  - The sleep speeds are the bench's, scaled by 22 / 9.81. At the bench's own speeds, 84 of 150 heaped bodies were still awake after 4 s, against 3 with the scaled speeds.
- **Pull targets** per point, optionally across the ground only.
- **Static colliders.**
  - The ground is the map's height field, so a ragdoll lies on the drawn hill.
  - The map's obstacles are boxes and cylinders with a height. Capsules are tested at their ends and middle.
  - Resting on top of one gives ground friction.
- **The broadphase:**
  - It is rebuilt every substep.
  - Its cells size themselves to the biggest body.
  - Its slack is what each body moved in the last substep, so a 15 m/s blast doesn't pass through anyone.
- **New joint limit:** the head can't fold onto the chest. The bench's man could do that, and did when he fell face down.

## Obstacles have no height

The battle's obstacles are flat footprints. `BoxObstacle` and `CylinderObstacle` gain an optional `height` that only the ragdolls read.
- **Farmer 2 sets its own** (`map/tabs/farmer_2.ts`): the stone walls are 1.5 m, the top course as drawn in wood; the fence is 1.15 m, its top rail.
- **Every other map assumes:**
  - a box (a wall, a crate) is 1.1 m;
  - a cylinder (a tree, a pillar) is 3 m.

Setting real heights on the other maps is follow-up work.

**The battle's dead go through walls.** Neither the canned death slide nor a blast's flight checks obstacles. A ragdoll can't follow, so
the corpse can end on one side of a fence and its body on the other. A corpse thrown at a fence lies against it, pulled gently toward a
root a few metres beyond. Phase 4 decides where the dead lie.

## Results

- **The battle doesn't move,** with one unexplained case. Seeded 6-against-6, 12 s:
  - **Frames at fixed steps** (`renderFrames`, a new test hook, so no real time passes): `ragdoll == hits` in all 10 comparisons, quiet and
    under load, at 1 or 3 frames a second, on the flat map and on the hill (`map.hill`). On a flat map, `hits` at 1 and at 3 frames also match.
  - **With `renderWhenReady`** (which waits on shaders in real time between frames):
    - quiet: `ragdoll == hits` 7 times in 7;
    - under load (another battle running beside it): all 8 ragdoll runs differed;
    - the `hits` runs under load matched each other (6 runs);
    - the difference is always one corpse's position, by 1 cm.
    - **What was ruled out** (a later run, under load, renderWhenReady):
      - Not the drawing: with drawing switched off (ragdolls stepping, never drawn) the same corpse moved the same 1 cm. With every corpse
        recomputed after the frame as well, it moved too.
      - Not the run order or a test flag: plain ragdoll runs matched `hits` in that run (4 of 4 across two runs), and a dummy flag changed
        nothing.
      - Not the camera: moving it far away or close before each frame left a `hits` battle unchanged.
      - Not the number of frames: at fixed steps, 1 and 3 frames in a row give the same battle under both modes.
    - **What's left:** two outcomes, the second seen only in runs that step ragdolls, and only when the machine is busy. The step reads
      poses and no clock, so the likeliest cause is something in the game that depends on real time, which the step's extra CPU time tips.
      That something hasn't been found, and 12 `hits` runs under load never showed the second outcome.
    - **Rerun in phase 4 (2026-12-08):** it no longer shows (ragdoll matched hits 9 of 9 under load), with or without phase 4's fix for
      frames drawing the battle's random numbers; the cause stays unknown. See [physics-phase4.md](physics-phase4.md).
  - `debug == off` still holds.
- **Scenarios under `?physics=ragdoll` (wood):** 98/108, the same 10 failures as under `off` and `hits`.
- **Round trip:** every living humanoid handed over as he stands and drawn without a step lands his joints back where the animation had
  them, within 2 µm, under both looks. That covers 133 types.
- **Turned whole:** the same bodies turned 80° about a slanted axis and drawn: every joint is on its ragdoll point to 2 µm.
- **Drawn against the ragdoll in a battle** (`ragdollDrawError`):
  - the pelvis, neck and hips are within 2 mm;
  - the shoulders and head top are 3–4 cm off, and a hand up to 12 cm;
  - **Cause, found: the torso is drawn rigid, the ragdoll's isn't.**
    - The torso is drawn as one frame built from four points (pelvis, neck, the two shoulders). The solver lets those points shift 2–5 cm
      against each other.
    - The shoulders and hips are drawn at their handover offsets in that frame, and every limb hangs off them, so their gap carries down
      to the hands and feet.
    - A rigid-frame prediction, made in the test from the points alone, gives every point's measured gap to the millimetre, on 7 of 8
      bodies (`residual.mjs`).
  - **The eighth: squashed at death.** A squire was handed over mid-squash: his torso was scaled 1.05 × 0.90 × 1.05 by the hit reaction,
    and that scale is kept while he's drawn. The drawing assumes even scale, so his arms and head came out a further 4–5 cm off. Freezing
    a hit squash onto a corpse is itself a flaw. A fix would make the torso's drawn scale even at handover and correct each joint's starting
    turn to match; not done.
- **Draped over the fence in a battle** (farmer 2, `drape-laid.mjs`):
  - It's staged: five squires killed beside the fence have their ragdolls laid across its top by hand, at five offsets, then fall freely.
    The battle, the map's collider and the drawing are the real ones.
  - The one laid furthest over hangs by the waist over the top rail, head down on the far side, legs on the near side. The others slide
    off to the near side, where their corpses are.
  - Unstaged tries (blasts over the fence, men killed at it and thrown) never left a body on the top: it cleared the rail or lay against
    it.
  - `ragdoll == hits` holds on farmer 2 with the heights set, at fixed steps.
- **Draped over a wall** (a body dropped lying across a 1.1 m wall at four offsets, `world.ts` alone):
  - two hang by the waist, torso over the top and legs standing on the near side;
  - two hang by the legs;
  - no point centre ever enters the wall.
  - Without friction on the top, every one slid off.
- **A heap of 150** (the bench's heap spawns, `world.ts` alone):
  - 3.2 ms per substep while it falls and settles;
  - 0.68 ms per substep at rest, with 3 of 150 awake;
  - the same run twice gives the same hash.
- **150 corpses in a battle** (150 squires killed at once on the hill, a frame every step, wood, headless):
  - Solver: 6.5 ms a frame over the first 2 s (about 130 awake), 2.6 ms over the next 2 s (about 40 awake).
  - Drawing: 4.6 ms a frame. Restoring: 0.6 ms.
    - It was 6 ms and 176 ms before corpses were left out of the recompute and a frozen corpse's joint values were cached.
  - A whole frame is 400–450 ms here under either mode (software rendering), so the render's own cost of redrawn corpses can't be seen in
    this setup.
- **In a battle** (80 against 80, 20 s, wood, headless):
  - 22.1–22.5 s with ragdolls against 19.8–20.3 s without, about 11% more. About 1 s of that is the solver (roughly 0.8 ms per 1/60 s
    step); the rest is reading the animated pose and recomputing matrices.
  - About 80 bodies at the end, at most about 50 awake at once.
- **Seen** (scratch scripts `rag-shots.mjs`, `corpses.mjs`, `blast3.mjs`):
  - Melee corpses lie on the ground, limbs above it, and fall otherwise than the canned spin.
  - 150 squires thrown outward on the hill lie in heaps.
  - Three squires thrown along a row by one blast: the nearest flies into the next and lands across him, then all three sprawl. Under `hits`
    the canned bodies overlap in place.
  - A blasted bomb thrower lies flat while the canned body is still tipping.

## Not done yet

- **An unstaged drape.** The battle's dead go through walls (above), so a body rarely ends on one: the drape shot is staged.
- **On a phone.** This needs the user's phone.
  - Phase 0 put an iPhone at about 70–90 awake bodies.
  - Ordinary battles here peaked near 50 awake; 150 men killed at once start with all 150 awake for about a second.
  - No phone run yet, and drawing (4.6 ms a frame at 150, headless desktop) needs one too.
- **Living units aren't in the world.** Ragdolls pile on each other and the obstacles but pass through men standing. Phase 4 puts the living
  in.
- **Radii are the bench man's, scaled.** The wood figures are fatter than their fitted shapes (phase 2). Lying corpses didn't visibly sink in
  the shots, but it isn't measured.
- **No twist on limbs.** A limb turns by the shortest swing from its handover direction. A forearm's roll stays what it was at handover.
- **After the battle,** bodies being pulled keep their last targets and settle there.
- **The drawn body is a few centimetres off its ragdoll** in a battle: the torso is drawn rigid, and a squash at death is kept (Results).
  Stiffer torso links would shrink the first; the squash needs the fix described there.
- **The old death spin still runs, hidden.** The plan says it is removed under `ragdoll`. Its `Math.random` draws are kept so the battle's
  numbers stay in step with `hits`, and the hip placement cancels its turn out of the drawing.
