# Physics phase 2: hits land on body parts (2026-12-07)

Plan: [physics-plan.md](physics-plan.md), phase 2. Shapes: [physics-phase1.md](physics-phase1.md).

- **Code:**
  - `web/src/physics/hits.ts` sweeps missiles and swings against the part shapes and says what they struck.
  - `physics/pose.ts` reads where a body's joints are without Babylon's cached matrices.
  - `data/combatProfiles.ts` gains `SHIELD_BLOCK`, the share each kind of shield stops.
- **Hooks in existing files:**
  - `simulationSystem.ts`: places every body's parts once a step, after the units have been posed; asks what a blow met before it lands.
  - `projectileSystem.ts`: sweeps a direct-hit missile against the parts on its way.
  - `main.ts`: builds the hit tester and hands it to both; `setPartHits`, `partHitTally`, `physicsCheck` and `physicsPrefit` on `window.game`.
  - `unitFactory.ts`: the fit rig keeps the art design's proportions (option B).
  - `testing/scenarios.ts`: three new scenarios, a `physics: "hits"` switch, a `sprawl-root-unit` action and an `ability-logged` check.
- **Try it:** `?physics=hits`. Add `debug`'s overlay by opening `?physics=debug` in another tab; the two modes don't combine.
- **Default unchanged:** `?physics=off` is still the default, and does nothing new.

## A mode of its own: `hits`

The plan gives phase 2 no flag. It is `?physics=hits`, and `ragdoll` and `full` include it (`physics/mode.ts` `partHitsOn`). Putting it under
`debug` would have broken phase 1's check that a battle under `debug` is the battle under `off`.

## The rig takes the design's proportions (option B)

The fit rig (`baseRigOnly`) now gets the active art design's proportions and leaves off only the design's meshes. The fit is cached per unit
type and those proportions. Under `?art=none` nothing changes: the shape report is identical to phase 1's.

## Where the bodies are: physics' own pose

A part's place is its joint's world matrix. Babylon's cached matrices are from the last render, and forcing them mid-battle shifted a seeded
battle in phase 1. So `physics/pose.ts` composes each node's world matrix from its own position, rotation and scaling, up its parents, into
matrices physics owns. Outside a battle it matches Babylon's to 0 m on every unit (`physicsCheck`).

Each step, after every unit has moved and been posed and before blows land, `beginStep`:
- drops the last step's poses;
- notes where each unit's striking part is: its weapon shapes, or its arms when it shows no weapon.

A part is placed the first time it is asked for in a step and stays there for the step. A shape counts only while the game shows its mesh.
An art design hiding the old meshes by layer doesn't count, since the shapes stand for the figure it draws.

## What the geometry decides

The geometry picks the part. It doesn't decide whether a blow lands: missiles still fly to their mark, and blows still fall on the swing's
timer. The one real miss is the plan's: a mark lying down (downed), which the missile or the weapon passes over.

Why downed and not toppled:
- A toppling man is still near upright for the first half second, with his top at 1.2–1.3 m.
- Counting toppled men, 44 of 151 blows in a big melee missed. 13 of the first 15 misses measured were on toppling men.
- At each miss, the weapon was as far from the man as it is on the blows that fall back to the nearest part of an upright man: from under
  0.25 m to over 1 m. So those misses measured the sweep (the swing animation doesn't reliably reach), not the man.

**Missiles** (`projectileSystem.ts` `_sweepParts`):
- Each step a direct-hit missile is swept as a 6 cm ball from where it was to where it is, against the parts of the enemies near its path.
  The broad phase is each unit's footprint grown by its height. There's no spatial hash yet; the old sphere check was a loop over every unit
  too.
- The first part it touches is struck, on whoever it belongs to. As before, nothing counts in the first 15% of the flight.
- Its last sweep runs on 0.8 m past its mark, into the body it was aimed at.
- Arriving without a touch:
  - an upright mark takes the part nearest the missile;
  - a man lying down isn't struck. The missile is logged `missile_passed_over` and lands as a missed shaft does.
- Splashes, line launches, bouncing glaives, rays, potions and the spear's suck keep their areas.

**Blows** (`simulationSystem.ts` `_landMeleeBlow`):
- Three points along each striking shape (the ends and middle of a capsule; a box's centre and the ends of its long axis) are swept from
  where they were two steps ago to where they are now. Each is a ball as thick as the weapon, plus 12 cm, against the target's parts.
- The first part touched is struck. With no touch, an upright man takes the part nearest the weapon point closest to him.
- A man lying down and untouched isn't struck: the striker logs `swing_miss`, and nothing else of the blow happens.
- A body without shapes (a hidden crewman) is struck as before.

**Shields** (`combatProfiles.ts` `SHIELD_BLOCK`):
- A hit on a shield part is cut by the shield's block, by its `ShieldType`. Tower shields and pavises stop 90%, a scutum 85%, an aspis, kite
  or slab 80%, a heater 75%, round, norse and plank shields 70%, a buckler 50% and a painter's palette 40%. A shield part on a unit whose
  visual names no shield stops 60%.
- The man is logged `shield_block` with `part: "shield"`.
- A missile his shield takes carries nothing on to him: no fire, balloons, love, curse or toadstools. Its push still lands.
- A blow on a shield still carries the striker's specials (a fling, a shove, a blast): only its damage is cut.

**Logs:** `hitLog` entries for melee blows gain `part`; `abilityLog` gains `shield_block`, `swing_miss` and `missile_passed_over`, with `part`
on the blocks. `window.game.partHitTally()` counts how every hit landed, e.g. `missile shield touched early`, or `melee torso nearest gap<0.5`
with the weapon's distance from the nearest part.

**Switching:** `resetBattle` puts part hits back to what `?physics` says. A scenario with `physics: "hits"` turns them on for its own battle
after that, so they never carry over into the next battle on an `off` page.

## Results

- **New scenarios** (`hits_arrow_stopped_by_shield`, `hits_arrow_over_downed_unit`, `hits_blow_on_raised_shield`) pass 20 runs of 20
  each, unseeded, under `?art=wood` and under `?art=none&physics=off` (each turns part hits on for itself).
  - The shield-blow scenario uses a berserker against a shield bearer. A knight against the shield bearer blocked in only 4 of 5 runs.
- **Scenarios under `off`:** 98/108. That is the old 95/105 with the same 10 failures, plus the 3 new.
- **Scenarios under `hits`:** 98/108, with the same 10 failures. Before misses were limited to downed men, the shield wall scenario failed under
  `hits`: the protector drifted 2.15 m against a limit of 2.0.
- **The battle doesn't move under `off` or `debug`.** In the 6-against-6 seeded battle:
  - `debug` still equals `off` under both art styles;
  - two `hits` runs are identical under both;
  - under `?art=none` the shape report is identical to phase 1's.
- **Fitting mid-battle moves nothing.** With hits on, the shapes are fitted the first time a unit is struck or strikes. A battle whose fits
  were all built before it started (`physicsPrefit`), or just after the start, matched the one that fits as it goes in 6 comparisons of 7.
  The one that differed ran right after a source edit and didn't repeat. Fitting before an `off` battle changes nothing.
- **Physics' own pose** matches Babylon's world matrix, every entry, to 0 on every shape's frame of every unit under both art styles. Pivot
  matrices (the jouster's lance, the executioner's axe) had to be added for that. Every shape resolves to the node it was fitted to on the
  live body.
- **How hits land** (40 against 40, mixed melee, archers and shields, 8 s of game time, wood):

  | | touched | nearest part | missed (man lying down) |
  |---|---|---|---|
  | missiles | 37 | 0 | 0 |
  | blows | 66 | 63 | 12 |

  - Missiles struck: weapon 8, torso 7, leg 7, shield 6, head 6, arm 3.
  - Blows struck: torso 30, weapon 29, head 28, arm 18, leg 18, shield 6.
  - Nearly half the blows touched nothing and took the nearest part. In 17 of those 63, the weapon was over 1 m from the man when the blow
    landed. The swing animations don't reliably reach the man the timer strikes, so the sweep can't be the judge of whether a blow lands.
- **Cost:** 8 s of that battle in one `advanceTime`, headless: 3.6–4.0 s with part hits off, 4.0–4.15 s with them on, about 7% more.
- **The shapes on the wood figures** (`physics-shapes.mjs --art wood`): the wood figure's vertices inside the shapes are 60% at the median,
  40% at the 10th percentile. Under `?art=none` they're 100%. Two things cause the drop:
  - **Likely: the wood pieces are fatter than the base meshes** (not measured piece by piece). A turned limb around a thinner base limb has no surface vertex inside its capsule,
    even though the capsule runs down its middle. A missile can graze a wood figure's surface without touching a shape. For an upright man
    the nearest-part rule still strikes him; for a man down it can pass over.
  - **Some designs hold different props.** The base rig's props are fitted, not the design's: the wood knight swings a mallet, and his shapes
    still hold the base sword.

## Known gaps

- **Hits on the target's weapon** count as hits, at full damage. Blades meeting blades are common (8 of 33 blows in a squire–clubber melee).
  Whether a blade on a blade should parry is for phase 4's impact damage.
- **Vehicles keep their base machine.** Option B reaches humanoids' proportions. A wood machine drawn at another scale from its base build
  (the tank, the cannon) keeps shapes the size of the old one.
- **Hits are a step behind at most.** Parts are placed once per step, so a body that moves again later in the same step is struck where it
  was.
- **Missiles sweep as balls.** A spear's or ballista bolt's length doesn't count.
- **No spatial hash.** The plan's spatial hash isn't needed at today's counts; see the timing above.
- **Downed men are harder to strike.** 12 of 141 blows in a big melee met a man lying down and missed: the plan's rule. TABS lets a blow
  land on a man on the ground. Whether a blow should follow him down is for phase 4.
- **Shapes thinner than the wood figure, and the design's props not fitted** (results above). Fitting shapes to the design's own meshes would
  close both. Rule 4 rules that out for now.
- **Runtime-built maces and whips** still have no shapes (phase 1's gap), so those units strike with their arms.
