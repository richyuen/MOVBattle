# Physical bodies: ragdolls and model-based collision

Goal: battles that move like TABS. Bodies collide part against part, using shapes taken from the models. Falls, blasts and deaths are real ragdolls. In the end, crowd pushing, toppling and weapon damage come out of that physics instead of timers and circles.

Decided (2026-12-07): all four phases, including phase 4, which changes battle outcomes.

## Where we start

- **The battle runs on a flat plane where every unit is a circle.** Crowd separation, projectile hits (`collisionRadius + 0.3`, `combat/projectileSystem.ts`) and melee reach all check against `definition.collisionRadius`. Limbs, shields and weapons never touch anything.
- **Falling over is a timer.** `RuntimeUnit` builds up balance pressure until it passes a threshold, then runs clocks for toppled, downed and recovering. The animator plays a limp pose on top (`setLimp`).
  - About 110 places in `simulationSystem.ts`, `projectileSystem.ts` and `runtimeUnit.ts` read or set these states: `isToppled`, `isDowned`, `holdUpright`, `wallBraced`, `applyBlastLaunch`, `staggerFromBlow`, `hangAt`.
- **The death "ragdoll" is canned.** Each joint gets a random spin that decays toward a preset rest pose (`ProceduralAnimator._initDeathRagdoll`). It draws from the battle's `Math.random`. Nothing collides.
- **Bodies are built from joint nodes, not a Babylon skeleton.**
  - Humanoids have 16 joint TransformNodes (`ArticulatedBody`, `bodyBuilder.ts`), with props attached to the hands and the head.
  - Vehicles come from `vehicleBuilder.ts`. Quadrupeds and the raptor have their own builders.
- **Timing and scale.**
  - The live loop runs on variable frame time. `advanceTime` steps at a fixed 1/60 s.
  - There can be up to 100 units per side, about 3,200 joints.
  - Terrain height is visual only and is added at draw time.
- **What the 62 regression scenarios check** (`testing/scenarios.ts`): states and metrics, not exact positions. Examples are `physics-state`, `topple-direction`, `position-shift-at-least`, `crowd-metric-at-least` and `chain-topple-count-at-least`.

## Ground rules (all phases)

1. **Switched by a URL flag.** `?physics=off|debug|hits|ragdoll|full` follows the pattern of `?art` and `?mapart`. `hits` (added in phase 2) turns on part hits only; `ragdoll` and `full` include it. `ragdoll` (phase 3, [physics-phase3.md](physics-phase3.md)) adds ragdolls that only draw.
   - The default stayed `off` until phase 4 passed its gate; it is `full` since 2026-12-09.
   - The loops' saved battles and captures don't change before then.
2. **Fixed physics step.** Physics runs at a fixed sub-step (1/120 s) with a time accumulator, separate from frame time. `advanceTime` and the live loop then step it the same way.
3. **Its own random numbers.** Physics never draws from the battle's `Math.random`. It gets a seeded generator of its own, and the death ragdoll's random spin moves onto it.
4. **Collision shapes follow the rig the unit is drawn on** (changed 2026-12-07 after phase 1, option B in [physics-phase1.md](physics-phase1.md)).
   - Shapes are still fitted to the base rig (`ArticulatedBody` meshes plus props), never to the Turned wood art meshes.
   - But from phase 2 the base rig is built to the art design's proportions. Hits and ragdolls then land where the figure is drawn.
   - So `?art=wood` and `?art=none` may fight different battles once physics is on. With `?physics=off` (the default until 2026-12-09) nothing changes.
   - The fit stays cached per unit type and art style.
   - Exception (phase 4a, 2026-12-08, the user's choice): crowd contact takes its widths from a second fit to the drawn art meshes, since the wood figures are much rounder than their rig ([physics-phase4.md](physics-phase4.md)).
   - The original rule, the same battle under every art style, was given up for this.
5. **Flat ground in the physics.** The physics ground is the plane y = 0, the same as the simulation's. Terrain height is still added at draw time, as `terrain.ts` does today.
6. **New code in its own folder.** It goes in `web/src/physics/`. The existing files only get small hooks: hand a body to physics, take one back, read contacts.

## Phase 0: choose the engine (test)

Build the same test in both candidates: 200 humanoids made of capsules, dropped in a heap and then shoved through each other.

- **A. Havok** (`@babylonjs/havok`, WASM). Proven and fast, but a large download. Its determinism under our stepping has to be measured.
- **B. Our own solver.** Capsules joined by distance and angle-limit constraints, solved by repeated position corrections (XPBD), with a spatial hash to find nearby pairs. Small and deterministic by construction. It gives the wobbly, slightly springy feel TABS has. We own its bugs.

Also check whether Babylon's `Ragdoll` helper works with TransformNode bodies at all. It expects a skeleton.

**Passes if:**
- 200 humanoids hold 60 fps on desktop and at least 30 fps on a mid-range phone.
- A headless capture run is no more than 1.5× slower than today.
- Two runs of `runScenarioCheck` on the same scenario give identical positions.

The winner becomes `physics/world.ts` behind a small interface, so the later phases don't depend on which engine won.

## Phase 1: shapes from the models, plus a debug view

- **`physics/shapes.ts` fits shapes to each part:**
  - A capsule for each bone (upper arm, forearm, thigh, shin, torso, head), fitted to the bounding boxes of the base meshes under that joint.
  - Props:
    - shield: a box
    - blade or haft: a capsule from grip to tip
    - bow and pole: capsules
- **Non-humanoids use the same fitting:**
  - vehicles: boxes, plus a capsule or cylinder per wheel
  - quadrupeds and the raptor: capsules on their spine and legs
  - linked actors (riders, crew): their own body, joined to the parent by a constraint
- **The fit is cached per unit id and body proportions.** Units of the same type share one fit.
- **Debug view.** `?physics=debug` draws the shapes in wireframe over the units. A gallery helper renders every unit with its shapes.

**Passes if:** a gallery sheet of all units shows the shapes covering each body and its props, with no shape missing or floating loose. The judge works from the debug render.

## Phase 2: hits land on body parts

- **Projectiles** are swept against the part shapes, using a spatial hash first to skip far-away bodies. The hit records the part (`head`, `torso`, `arm`, `leg`, `shield`, `weapon`).
- **Melee** checks the weapon capsule's sweep between the previous animation frame and this one against the target's part shapes.
  - The swing's timing stays as it is: the blow happens at the same moment.
  - The physics only decides what it touched. It can be a shield block, a hit on whatever limb was in the way, or a miss over a crouching or fallen body.
- **Logs.** `hitLog` and `abilityLog` gain a `part` field.
- **Shields.** A part hit on a shield cuts the damage. How much comes from a new per-shield block value in `combatProfiles.ts`.

**Passes if:** new scenarios show
- an arrow stopped by a shield,
- an arrow passing over a toppled unit,
- a blow landing on a raised shield.

The existing scenarios still pass under `?physics=off`.

## Phase 3: real ragdolls for falls, blasts and deaths

- **Handing the body over.** On death, topple, blast launch or sprawl, the unit's joints go to physics. Each part is seeded with its current pose and its speed from the last two animation frames, plus the push that caused it.
- **What the ragdoll does.** Bodies fall, collide with the ground and each other, pile up, and drape over obstacles.
  - Obstacles get static shapes taken from the map builder's colliders.
- **Getting back up: active ragdoll.** While recovering, joint springs pull each joint toward the animated pose, getting stronger over the recovery time. That gives the TABS stagger as the unit gets up. When the clock ends, control goes back to animation.
- **Who's in charge.** In this phase the simulation's clocks still decide every state change. Physics only draws the body.
  - Because of that, the unit's root position stays the simulation's. Physics can only move the drawn body away from it.
- **Corpses.** A corpse settles and freezes, then stays as a static shape that others trip over. After `cleanupDelaySeconds` it is removed as today.
  - Cap the number of active ragdolls (for example 120). The oldest settled ones freeze first.
- **Old death spin.** It is removed under `?physics=ragdoll`, and stays under `off`.

**Passes if:**
- Every existing scenario passes with `?physics=ragdoll`.
- New captures show a pile of bodies, a body draped over a wall, and a blast throwing three units into each other.
- Phase 0's performance limits still hold mid-battle with 150 corpses.

## Phase 4: physics drives the battle (`?physics=full`)

In this phase physics takes charge of the body, and the simulation reads its state from the physics. Progress: [physics-phase4.md](physics-phase4.md).

### 4a. Crowd contact
- Unit-to-unit separation (`simulationSystem` local avoidance and crowd push) comes from contacts between part shapes. A unit's root follows its pelvis.
- Mass per part comes from the unit's size and `crowdResistance`.
- What moves a standing unit:
  - Its walk goes in as a target velocity at the feet and pelvis.
  - Contacts and blows go in as impulses.
- The crowd metrics (`crowd-metric-at-least`) are measured from contact impulses.

### 4b. Balance from the centre of mass
- **Topple.** A unit topples when its centre of mass moves outside the area its feet cover for longer than a short grace time.
  - The grace time and how hard the unit pushes back come from the existing `CrowdPhysicsProfile` numbers, so heavy units still resist more.
- **Direction.** The topple direction is the direction the centre of mass left the feet, not an accumulated vector.
- **Lying and getting up.** Downed and recovering become states of the active ragdoll. A unit is downed while its pelvis is low and still, and recovers when the springs have it standing again.
- **The timers stay as limits only:** a minimum time downed, and a maximum after which recovery is forced, so a unit can never be stuck.

### 4c. Impact damage
Done 2026-12-08 with one change: the factor comes from the closing speed of the two men along the blow, not the weapon part's speed, which the scripted land moment makes noise ([physics-phase4.md](physics-phase4.md)).
- Melee damage = base damage × a factor from the weapon part's speed at contact (clamped to 0.6–1.4).
- Blunt weapons add an impulse that grows with that speed.
- Hitting the head multiplies damage, by a value set per profile.
- The `damageMultiplier` and other stat knobs in `rosterManifest.ts` still apply on top.

### 4d. Port the scripted behaviours
List every place that reads or sets the topple and downed states (about 110 found today). For each one, decide one of:
- **keep**: it stays as a scripted override that freezes or holds the physics body, for example the glue hold or `hangAt`.
- **become physics**: blast sprawl, the headbutt dive, scythe fling and bo shove become impulses.
- **become a constraint**: the shield-wall brace becomes joint stiffness plus a link between neighbours in the wall.

Track the list in `docs/physics-port.md`, one row per place it's used, with its outcome. The list is taken ([physics-port.md](physics-port.md), 2026-12-08): 14 keep, 63 physics, 8 constraint, 45 read; the getters themselves wait on the free-body world. Closed 2026-12-09 ([physics-port.md](physics-port.md), where each outcome stands): the fallen are free bodies that move the man and can hold him down longer; the shield-wall brace is links between neighbours sharing a crowd push (no joint stiffness: the standing are kinematic, and the slot snap stays scripted); the launches and the headbutt dive were already impulses and stay as they are; the getters stay on the clocks, which the body moves.

### 4e. New expected results and balance
- The topple, crowd and impact scenarios get new expected values under `full`, and every change is written down along with its reason. Scenarios that check structure (linked actors, damage ownership, cleanup) must pass unchanged.
- **Campaign:** run `runCampaignSmokeCheck` on all 70 stages, both before (`off`) and after (`full`). Any stage whose winner flips gets a balance pass on that unit's knobs, not on the stage.
- **Sandbox balance:** run mirror and cost-matched matchups for each faction, and flag units whose win rate moves more than 15 points.

**Gate to make `full` the default:**
- All scenarios pass, with the new expected values written down.
- No campaign stage flips its winner without a written reason.
- The performance limits hold.
- The user signs off on a side-by-side capture of `off` and `full` battles.

After that the improvement loop's baselines are re-taken once, and the `ITERATE.md`/`AGENTS.md` notes are updated.

Where the gate stands (2026-12-09, [physics-phase4.md](physics-phase4.md) 4e): the scenario harness is seeded, and under `full` every failing scenario is one `off` fails too, so no new expected values were needed; no campaign stage flips its winner; the sandbox sweep's 15-point flag is too coarse at four fights a unit to act on, so the balance pass waits on a finer run; the side-by-side capture ([physics-4e-off-vs-full.png](physics-4e-off-vs-full.png)) was signed off by the user on 2026-12-09 for the default Turned wood art. Under `?art=none` the user saw a lot of clipping under `full`: the plain figures are fitted much thinner than the wood ones (a clubber's torso 0.16 m against 0.25 m), and their shields are left out of the crowd widths, while the wood designs' boards count as the arm that holds them; the user chose to widen only figures drawn without a design ([physics-phase4.md](physics-phase4.md), "The old look under full"), so the wood battle is unchanged. On 2026-12-09 the user made `full` the default ahead of the two checks still open, the finer balance run and the performance limits since the shield-wall links, which run after it. The speed check: `full` adds about a fifth to the battle step at 200 men, most of it reading the living poses; the 60 fps limit does not hold on this laptop under `off` either ([physics-phase4.md](physics-phase4.md), "Speed after the shield-wall links").

## Order and sizes

| Phase | Depends on | Size |
|---|---|---|
| 0 Engine test | none | small |
| 1 Shapes + debug view | 0 | medium |
| 2 Part hits | 1 | medium |
| 3 Ragdolls | 1 (2 helps) | large |
| 4a–4c Contact, balance, damage | 3 | large |
| 4d Port the scripted behaviours | 4a–4c | large, many small items |
| 4e New expected results + balance | 4d | medium |

Phases 2 and 3 can run in parallel after phase 1, because they touch different files (projectiles and hits, compared with animator handover).

## Risks

- **Performance on mobile and in headless captures.** Phase 0 measures this before anything else is built. Fallbacks are freezing settled corpses and a lower step rate for units far from the camera.
- **Determinism.** A fixed step, its own random numbers, and a stable order for pairs and constraints. Determinism is a pass check in every phase.
- **Phase 4 changes the feel of 139 redesigned units and 70 stages.** The `off` mode stays available until the gate passes, so the game is never left half converted.
