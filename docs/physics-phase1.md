# Physics phase 1: shapes from the models, and a debug view (2026-12-07)

Plan: [physics-plan.md](physics-plan.md), phase 1.

- **Code:**
  - `web/src/physics/shapes.ts` fits the shapes.
  - `physics/unitShapes.ts` builds the throwaway rig and keeps one fit per unit type.
  - `physics/debugView.ts` is the overlay.
  - `physics/random.ts` keeps physics off the battle's `Math.random`.
  - `physics/mode.ts` reads `?physics=`.
- **Hooks in existing files:**
  - `main.ts` records how each unit was spawned and draws the overlay under `?physics=debug`.
  - `unitFactory.ts` gains a `baseRigOnly` spawn option.
  - `runtimeUnit.ts` gains `RuntimeUnit.withoutTakingIds`.
- **Try it:** open `?art=none&physics=debug`. Every unit's shapes are drawn in wireframe and ride its joints as it moves. The colours are:

  | part | colour |
  |---|---|
  | head | yellow |
  | torso | orange |
  | arm | cyan |
  | leg | blue |
  | shield | green |
  | weapon | red |
  | a machine's body | magenta |
  | wheel | white |

- **Gallery:** `node loop/scripts/physics-shapes.mjs output/physics-shapes` renders every unit front and side with its shapes, and writes:
  - `sheet-<k>.png`: numbered contact sheets for a judge, with `sheet-key.json` naming the units;
  - `report.json`: the numbers below.
- **Default unchanged:** `?physics=off` stays the default and does nothing new.

## How a unit's shapes are fitted

Every builder makes the same kind of tree: plain transform nodes with meshes hung on them. The nodes are:
- a humanoid's 16 joints;
- a catapult's arm pivot;
- a mammoth's hips and knees.

So one fitter serves every unit, humanoid or machine:

1. **Frames.** Each solid mesh rides a frame, and its vertices are taken into that frame. A frame is a joint, with its scale removed so a
   shape under the scaled `headTop` keeps its form. The frames are:
   - **A humanoid's 16 skeleton joints.** Anything hung on a smaller pivot folds into the joint above it. Zeus's beard was 40 pivots of its
     own, about 80 shapes.
   - **Anything big enough to matter when it moves on its own, 0.3 m across or more:**
     - a pivot outside the skeleton, such as wings or a perched crow;
     - a prop on a joint, such as the safe the Bank Robbers carry, which the runtime lifts off the hip;
     - a prop held in a hand, which the runtime turns as the unit swings.
   - **On a machine,** every node.
2. **Clustering.** Under a frame, meshes are clustered:
   - A small mesh mostly inside a bigger one joins it, as long as the box grows by no more than a quarter of what it holds.
   - Two meshes join when the box around both is at most 1.35 times what they fill: the sum of their own boxes, each counted at least 6 cm
     thick.

   A sword's blade and grip join; its crossguard, or an axe's head, stays a shape of its own. Both rules measure against what the cluster
   holds, not its box. Against the box, the Da Vinci tank's ring of cannons chained on one barrel at a time and made a single box 7.5 m wide.
3. **Tightening and splitting.**
   - Each cluster is boxed in the tighter of two frames: its own, or its principal axes.
   - Then it's split in two along one of its axes, keeping triangles whole, when the two shapes take at most 60% of the one shape's volume.
   - That repeats up to three times, and never below 15 cm.
   - This fixed the first judge's loose fits: the scythe's curved blade in one big cube, the chariot horse in one fat capsule, an anchor, a
     tree.
4. **Shapes.**
   - A cluster at least 1.8 times longer than it is wide becomes a capsule. Its radius reaches the farthest vertex from its axis, and each
     end goes just far enough for the cap to cover the rest. A capsule sized to its box missed the box's corners: a helmet's flat bevor
     was all corners.
   - Anything else becomes an oriented box.
   - A prop named as a shield (shield, buckler, pavise), held or worn, is tagged shield. It's fitted like any other cluster, split where
     it needs: a curved scutum, or the Protector's slab with a mossy rock on top.
   - An unnamed held prop is a shield, one box, when it is flat and broad and its biggest piece alone is a board covering most of it. A
     pickaxe or an axe is flat and broad too, but it's a haft and a head.
   - Every other held prop is a weapon.
   - **Name rules read a node's own name.** Body names carry the unit's id, as in `0_legacy.flag_bearer_tdbi_torsoM`, so that prefix is
     dropped first. Props are often named after their unit too, so a cloth word at the start of a name counts only when the rest names the
     cloth itself: `bannerCloth`, `flagEdge`, `ribbonA`. That keeps `flagHelmet` and `bannerPole` solid. Matching anywhere in the name had
     taken the Flag Bearer's whole body for a flag and tagged the whole Shield Bearer as a shield.

**What gets no shape:**
- effects:
  - see-through ones (auras, glows), under 0.9 alpha. The Swordcaster's ghostly body is drawn at 0.94 and is solid.
  - opaque ones named as sparks, smoke, embers or auras. A fuse's spark rays flicker around the stick.
- ground decals;
- hidden meshes;
- hanging cloth: capes, cloaks, banners, flags, ribbons and tassels. In TABS cloth doesn't collide, and a knight's cape flares 1.7 m wide
  around his legs.

Cloth worn close (skirts, robes) keeps its shape.

**Each shape records:**
- the node it rides, as child indices from the unit's root;
- its part: head, torso, arm, leg, shield, weapon, body or wheel;
- the mesh it was fitted to. The shape is live only while that mesh is shown, so a thrown stick of dynamite leaves no shape behind. A piece
  split off a cluster names the biggest mesh it actually holds.
- its node's scale at the fit. Shapes leave a node's scale out, so a squashed node doesn't distort them. But when the runtime rescales a node
  later, the shape grows or shrinks evenly by the same amount: the Dynamite Thrower's held bundle is scaled after spawn.

### Same shapes for every art style (rule 4 as it stood in phase 1; see the decision below)

The fit is never taken from the body that's drawn. For each unit type it is taken once from a throwaway copy:
- The copy is built by the factory with the unit's own spawn options and no `?art` design.
- It then gets the same steps `main.ts` takes after spawning: decorative stand-ins suppressed, a linked crewman's base body hidden.
- Units of one type share the fit.

**Under `?art=none` the copy and the drawn body are the same rig.**

**Under the default Turned wood art they are not.** 102 of the 129 wood designs set their own body proportions, so the drawn joints sit
somewhat away from the base rig the shapes were fitted to. The overlay shows this as shapes a little off the wood figure. The battle is
unaffected: the simulation still uses its circles, and both art styles fight with the same shapes.

Phases 2 and 3 have to choose which rig a hit or a ragdoll follows. The options were:
- **Option A: physics keeps its own pose of the base rig,** and the wood figure is drawn on it.
- **Option B: the base rig is built to the design's proportions.** Then the battle differs between art styles, which the old rule 4
  ruled out.

**Decision (user, 2026-12-07): option B.**
- Rule 4 of the plan is rewritten to match.
- Phase 2 starts by building the base rig, and its fit, to the active design's proportions:
  - `baseRigOnly` keeps the design's body proportions and drops only its meshes;
  - the fit's cache key adds the art style.
- With `?physics=off` the battle stays as it is.

## Results: the whole roster

`node loop/scripts/physics-shapes.mjs output/physics-shapes`, all 141 unit types: 154 bodies, 13 of them linked actors (riders, crew,
clones).

- **Coverage on the fitted rig:** 100% of every body's solid vertices are inside its shapes. Coverage counts only meshes the rules
  above call solid, so it can't see a solid part those rules wrongly leave out. The gallery's `unshaped.txt` lists every shown mesh
  without a shape and why, for review. The last judge read it and found nothing solid left out.
- **Coverage as drawn,** after 0.6 s of idle animation: 99.5% or more for every body but these:
  - the Mace Spinner, 87.2% (see the gaps below);
  - the Scarecrow, 96.5%;
  - the Solar Architect, the Radiant Glaive and the Farmer, 99.0–99.4%.

  The misses are small pieces swaying on a pivot that folds into its joint: the scarecrow's rope, leg cuffs and ankle bands. The tighter
  fits below leave them less slack than one loose box did.
- **Bodies with nothing solid to show:** four linked crew hidden inside the Da Vinci Tank, the Tank (two) and the Wheelbarrow Dragon. They
  get no shapes.
- **No shape sits over nothing** on any unit.
- **Shapes per body:** median 38, 90th percentile 69, most 159 (the Dragon). The roster has 6,592 in all.
- **First judge's findings and fixes:** before the tightening and splitting, the roster had 5,139 shapes. A blind judge of the sheets
  found these problems:
  - loose fits: the scythe blade in a cube 2–3 times its size, the Da Vinci Tank in one 7.5 m box, the chariot horse in one fat capsule,
    and the harpooner's gun, an anchor, a tree and a monkey's staff;
  - a pickaxe and axes taken for shields;
  - the Gatling gun's wheels tagged as body;
  - the runtime-built maces and whips with no shapes.

  The clustering, tightening, splitting and shield rules above are the fixes. Splitting a cluster showed two more problems:
  - spark rays that had been hidden inside a box;
  - a held bundle the runtime rescales.

  Hence the effect names and the scale rule.

- **Second judge,** after those fixes, judged blind and fresh. It found:
  - the Swordcaster's legs bare, which led to the 0.9 alpha cut;
  - shields drawn as weapons or torso, which led to the shield names.

- **Third judge,** fresh and blind, after the name-rule fixes. It also checked every humanoid for a whole body (the first two had
  missed the Flag Bearer's) and read `unshaped.txt`. It found:
  - no humanoid without a body, and nothing on the unshaped list that should have a shape;
  - the Protector's slab shield in one tilted box twice its width. Fixed: named shields are now clustered and split like weapons.
  - the Super Boxer's chest looking bare. It isn't: the overlay's box sits on the chest (checked by position), but orange lines on
    the boxer's skin don't show at sheet size.

  The fixes after it were checked on those units and the roster re-rendered, but no fourth judge has looked.

  Still open, accepted for phase 1:
  - **The Solar Architect's head box** is about twice its sun crown. The crown is a ring of rays, as the Da Vinci tank's cannons were,
    but on the head joint along with the head.
  - **Part tags on mounts and floating props:**
    - Horses that a builder hangs under the rider's hip read as torso: the Jouster, the Lasso, Cavalry.
    - Floating swords and shards that ride no limb read as body: the Swordcaster, the Exiled Sentinel, the Dark Peasants.
    - The Celestial Aegis's glowing orbs are opaque, so they get shapes.

    - Some held or worn props read by the limb they hang from: the Monkey King's and the Monk's staffs as arm, the Ball n' Chain's
      ball as torso, the Witch's hat brim as weapon.
    - The Chieftain's stone axe heads and the Jester's long sleeves are fitted a little loosely.

    Coverage is right in each case. Phase 2's hit zones will want a mount tag and a look at these props.

## The battle doesn't move (rules 3 and 6)

The fit build and the overlay must not change a battle. Building a unit touches three things the battle depends on:
- **`Math.random`:** the body's name alone draws from it.
- **The runtime id counter:** the simulation picks sides by id parity.
- **The shadow list.**

So the build runs with physics' own seeded generator and puts the id counter back, and the copy never reaches the shadows.

**The test:** the same seeded battle, 12 v 12 mixed (knight, mace spinner, bank robbers, catapult, Zeus, scarecrow, among others), under
off and under debug. It runs for 12 s, with a frame drawn before the start and then every second as in play.

**First result: debug changed the battle.** Bisecting it found two causes:

1. **Babylon names every new `Geometry` with `Tools.RandomId()`, which calls `Math.random`.**
   - So the overlay's wireframe meshes alone took numbers from the battle's sequence. Mesh clones share geometry, which is why plain
     clones didn't show it.
   - Fix: the overlay now builds under physics' own generator too. **Any mesh that physics builds in later phases must do the same**
     (`withOwnRandom` in `physics/random.ts`).
2. **Reading a unit's joint world matrices mid-battle changes the battle, even with physics off.**
   - Some joints have no mesh of their own (sockets, dummy joints, empty hands), so drawing doesn't refresh them. The simulation reads
     them lazily.
   - Babylon decides whether a cached matrix is stale by draw count, not by whether the unit moved. So a read at a different moment
     changes what the simulation sees later.
   - This was there before phase 1.
   - Fixes for phase 1: the overlay reads only frames that carry meshes, during the draw, and forces nothing. The coverage report forces
     nothing either.
   - The report (`window.game.physicsReport`) still reads joints, so it is for use outside a battle.
   - **Phase 2 must handle this:** hit tests that read poses mid-battle must read them in the same way at a fixed point of every step, or
     compute poses themselves.

**After the fixes:** off and debug give byte-identical battle states under both `?art=none` and the default wood art. The regression
scenarios run through `advanceTime` without drawing, so the overlay never runs in them.

**Regression scenarios, `?physics=off`:** 95 of 105 pass, the same 95 as before phase 1 (checked with the phase 1 hooks stashed). The 10
that fail were failing already: `health_bar_partial_damage_clubber`, `crowd_topple_clubber_vs_protector`,
`battlefeel_impact_projectile_direct_arrow`, `battlefeel_impact_projectile_splash_legacy_tank_shell`, `composite_mounts`,
`boss_dark_peasant_pressure`, `boss_monkey_king_clones`, `boss_pirate_queen_duel`, `bosses_dark_vs_super`, `physics_mammoth_shove_line`.

## Known gaps and departures from the plan

- **Props the runtime builds after spawn get no shapes.** The Mace Spinner's two whirling maces are made on its first update, and the fit
  copy never updates. That leaves 12.8% of its drawn vertices uncovered. The Infernal Whip's two chain whips are the same: ropes laid in the
  world on its first frame, not under its body, so the report doesn't count them either. Phase 2 has to add both with those units' weapons.
- **Small pieces that sway on their own pivot ride the joint above it,** so animation carries them a little out of their shapes. The
  tightening made this worse where one loose box used to have slack:
  - the Scarecrow's rope went from 100% to 96.5% covered as drawn;
  - leg cuffs and ankle bands are at 99.0–99.4%.

  Giving swaying pivots under 0.3 m their own frame would fix it, at the cost of more frames (Zeus's beard alone is 40 pivots).
- **Boxes as well as capsules.** The plan lists capsules for bones, a box for shields and boxes for vehicles.
  - The fit also gives boxes to blocky clusters: torsos, heads, boots and blocky props. A capsule there would bulge well past the model.
  - The phase 0 solver does capsule against capsule only, so phase 3 needs box contacts too (box against capsule and box against box).
- **Wheels are boxes,** tagged `wheel`. There's no cylinder.
- **Shape counts are higher than one capsule per bone.**
  - Clothing, gear and props that move independently all get shapes of their own. Hit tests in phase 2 don't mind.
  - Contact cost in phase 3 does. Phase 3 should collide with a simpler set per frame (one capsule or box per frame, say) and keep the
    full set for hits.
- **Linked actors** (riders, crew) get their own shapes. The plan's constraint joining them to the parent belongs to phase 3.
- **`physics/world.ts`,** the solver behind an interface as the plan's phase 0 asked, isn't written yet. Phase 1 doesn't need it; it comes
  with phase 3.
