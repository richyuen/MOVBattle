# MOVBattle

TABS (Totally Accurate Battle Simulator) clone as a web app using BabylonJS.

## Tech Stack
- **Engine**: BabylonJS 7.x (3D rendering with custom simulation/impulse logic, not a full rigidbody physics engine)
- **Language**: TypeScript
- **Build**: Vite 5.x
- **UI**: Plain HTML/CSS overlay on canvas

## Project Structure
```
web/                         # Web app root
  src/
    main.ts                  # Entry point, game loop, placement/UI wiring
    campaign/                # Campaign definitions, progression helpers, session state
    core/                    # Game state, budget, battle config
    data/                    # Unit definitions, combat profiles, faction colors
    map/                     # Map builder, hazards, obstacles, placement validation
    ui/                      # Camera controller (mobile + desktop)
    units/                   # Unit system (see below)
    combat/                  # Simulation, projectiles, visual effects
    testing/                 # Deterministic scenarios + gallery validation metadata
  index.html                 # Single-page app with UI overlay
  tsconfig.json
  vite.config.ts
```

## Unit System Architecture
- **unitDefinitions.ts** — stats: HP, damage, speed, range, cost per unit
- **unitVisuals.ts** — visual config: proportions, weapon, hat, shield, special, accent color
- **bodyBuilder.ts** — builds humanoid articulated bodies (joint hierarchy with 16 joints)
- **vehicleBuilder.ts** — builds non-humanoid units (mammoth, catapult, ballista, hwacha, cannon, da vinci tank, wheelbarrow)
- **propBuilder.ts** — builds weapon/hat/shield/special meshes, attaches to body joints
- **unitFactory.ts** — orchestrates spawning: picks body type, blends colors, attaches props
- **proceduralAnimation.ts** — humanoid + quadruped walk/idle/attack animations
- **runtimeUnit.ts** — runtime state: movement, health, knockback, linked actors, obstacle collision
- **simulationSystem.ts** — AI decisions, attacks, status effects, hazards, summons, deterministic battle stepping

## Key Patterns
- Vehicle units use `vehicleBuilder.ts`, everything else uses `bodyBuilder.ts`
- All meshes are procedural (MeshBuilder), no imported models
- Sandbox placement uses side-based team zones; campaign/runtime helpers can also author locked scenario units directly
- State machine: Placement -> Countdown -> Simulation -> Result
- `playAgain()` resets battle keeping placed units; `resetBattle()` full wipe
- Deterministic validation is centered on `web/src/testing/scenarios.ts`, `window.game.runScenarioCheck(...)`, and gallery helpers in `main.ts`
- Campaign mode has the 12 TABS campaigns, each a curated set of 4-6 of its real TABS levels (70 stages) in `web/src/campaign/stages/<campaign>.ts` (map, budget, player units, the enemy army as `[unitId, x, z]`), built from the wiki by `loop/scripts/fetch-stage-cards.mjs` + `scaffold-stages.mjs`. Stages are fought on the 29 TABS maps `map.<id>` (`web/src/map/tabsMaps.ts`); a map's own builder lives in `web/src/map/tabs/<id>.ts`, and one without is built on its older `campaign.*`/sandbox base map. Keep the `campaign.*` maps: the regression scenarios use `campaign.adventure`
- Living crowd physics already includes collision separation/push metrics and now uses topple/recovery states as part of battle-feel work
- The improvement loop **v13 (map redesign: every map becomes an original Turned wood toy diorama, one batch at a time, its layout kept exactly)** lives in `loop/`; its procedure is `loop/ITERATE.md`. Clean-room set designers follow `loop/maps/DESIGNER.md`; blind judges and scripts follow `loop/maps/CRITIC.md` (no reference images: same layout and battle as the old look, setting guess, overview-to-ground match, better than the last version). Earlier phases are archived: the unit redesign (v12, all 139 done) under `loop/archive/v12/` (tag `loop-v12-final`; its unit designer and critic docs stay in `loop/redesign/`), TABS-fidelity maps and stages (v11, all 99 done) under `loop/archive/v11/` (tag `loop-v11-final`), units (v4) under `loop/archive/v4/` (tag `loop-units-final`), v1 under `loop/archive/v1/` (tag `loop-v1-final`)
- Map art styles (`web/src/map/redesign/kit.ts`): the Turned wood dioramas are the default (December 2026); `?mapart=none` draws the old look. The sandbox's own Tribal Hills (`sandbox.tribal`) uses the design key `tribal_hills` (`map-shots.mjs --maps tribal_hills`). The map's own builder still runs and supplies every zone, collider, hazard and height; its meshes are hidden and the design draws over the same layout, with Math.random swapped out while it builds. One file per map in `web/src/map/redesign/wood/maps/<map key>.ts`; the shared set kit (felt, plywood, resin, turned trees, toy blocks, workbench, painted backdrop, the glossy house finish) is `wood/set.ts`. `loop/scripts/map-shots.mjs` renders shots from its own build snapshot and proves a style keeps the layout and battle (`--compare`); `map-sheets.mjs` makes the judges' sheets
- The Turned wood unit designs are the default look (`web/src/units/redesign/kit.ts`); `?art=none` draws the old look, `?art=<style>` picks another file in `styles/`. One file per unit in `web/src/units/redesign/wood/units/<unit id>.ts`; the shared lathe workshop is `wood/shop.ts`; the pilot's ten units are in `styles/wood.ts` and `wood/good.ts`. The `design-*` scripts in `loop/scripts/` start their own game server
- Terrain height is visual only (`web/src/map/terrain.ts`): a map returns `height` in its MapBuildResult and shapes its ground with `terrainMesh()`; units, missiles and effects are lifted onto it at draw time and put back after, so the simulation stays flat and deterministic (`map/tabs/hill.ts` is the example); the one exception is the fallen under `?physics=full`, whose ragdolls lie on the drawn ground and move them
- Per-unit cloth, hair and ornaments go in `web/src/units/<faction>Dress.ts`, not the builder monoliths
- The sandbox map picker's thumbnails in `web/public/maps/thumbs/` are rendered by `loop/scripts/map-thumbs.mjs`; re-run it after changing a map's look
- The **Custom** faction (`custom.*` in `rosterManifest.ts`) holds our own versions of units that differ from TABS on purpose (the Void Sovereign, our pre-loop Void Monarch, with his Shadow Walker summons; the Dark Puppetmaster, the pre-loop Dark Peasant's summon-and-pull in the puppeteer wood design, with his Shadow Puppets). The loop never audits it (`loop/scripts/lib/roster.mjs` skips it, and it is not in STATE's batch list). Its units use their own preset names (`custom_dark_puppetmaster`) and id-keyed visual entries, so a loop change to the TABS originals does not reach them; loop work must not remove or rename those copies
- `rosterManifest.ts` knobs `healthMultiplier`, `damageMultiplier`, `cooldownMultiplier` are the stats script's; `simulation.abilityLog` (beside `hitLog`) records teleports, leaps, heals, summons, volleys, throws and statuses for the capture
- Physics (`docs/physics-plan.md`, phase notes in `docs/physics-phase*.md`) lives in `web/src/physics/` behind `?physics=off|debug|hits|ragdoll|full` (full is the default since 2026-12-09, on the user's sign-off; off is the old battle, unchanged; a loop or capture script that must keep the old battle passes `physics=off`). Phase 1 fits collision shapes to each unit type's base rig (`shapes.ts`, `unitShapes.ts`); `?physics=debug` draws them in wireframe, `loop/scripts/physics-shapes.mjs` renders the roster with them. Phase 2 (`?physics=hits`, `physics/hits.ts`) lands missiles and blows on body parts: shields block by `SHIELD_BLOCK` (`combatProfiles.ts`), a downed man can be passed over; it reads poses with `physics/pose.ts`, never Babylon's world matrices mid-battle. Scenarios with `physics: "hits"` switch it on for themselves. Phase 3 (`?physics=ragdoll`, `physics/world.ts`, `physics/ragdolls.ts`) makes the fallen ragdolls that only draw: their pose is written onto the joints before each frame and put back after, so a ragdoll battle is the hits battle (one unexplained exception under load is in `docs/physics-phase3.md`). Physics never draws from the battle's `Math.random`: build any mesh inside `withOwnRandom` (`physics/random.ts`), since Babylon names every new geometry with it. Phase 4 (`docs/physics-phase4.md`) so far: under `?physics=full` the living stand in the ragdolls' world as kinematic bodies (`world.ts` `addKinematic`), so the dead fall against them, and the crowd resolver takes who touches from their part capsules (`physics/crowd.ts`; widths from each type's fit to the drawn figure, `unitFit(..., drawn)`) instead of circles, and topples come from a balance offset scaled by the stance's footing that way (`physics/balance.ts`, phase 4b), and a melee blow is scaled by how fast the two men close along it, more on the head by the hat (`HEAD_MULTIPLIER`), a blunt one pushing harder (`physics/impact.ts`, phase 4c; not the weapon's own speed, which the scripted land moment makes noise), and the fallen are free: a man toppled or down is moved across the ground as far as his ragdoll's pelvis moves, what the battle does to his root carrying the body along (`Ragdolls.freeFallen`, `RuntimeUnit.moveWithBody`, phase 4d; his clocks stand him up, his body holding him down up to a second longer while it moves), so a full battle is its own battle, and a shield wall is braced men linked to their neighbours, a crowd push on one shared among them so a heavy press can fold it (`SimulationSystem._linkShieldWalls`, `RuntimeUnit.wallLinks`; the slot snap stays scripted; off `full` the brace is the old immunity). The port list (`docs/physics-port.md`) is closed. Phase 4e: each `runScenarioCheck` runs on its own random seeded by the scenario's name, so a check is one battle every time; its sweeps are in `loop/scripts/physics-4e/`, and `full` became the default on the user's sign-off before the finer balance run and the speed check, which follow
- Soft living (the default under `?physics=full` since 2026-12-13; `?soft=0` turns it off): standing men are drawn from sprung bodies that follow the animated pose and react to blows (`physics/ragdolls.ts` `driveSoft`). It only draws: the pose is written onto the joints before a frame and put back after, so the battle is the same battle (`loop/scripts/physics-soft/soft-probe.mjs` proves it). Physical swings deciding hits (stage 3) are not built
- The battle steps in fixed steps of 1/60 s whatever the frame rate (`main.ts` `BATTLE_STEP`, at most three a frame; `?step=frame` is the old one-step-a-frame). `loop/scripts/physics-soft/step-rates.mjs` and `render-leak.mjs` prove a battle is the same at any frame rate and with any number of frames drawn between steps
- Physical swings (stage 3 of the soft living work; off by default, `?swings=body` for four prototype types, `?swings=all` for every man; `physics/swings.ts`, `physics/weapons.ts`, `SimulationSystem._stepBodyStrokes`): a weapon is a weight on the soft fist pulled toward its animated line by a sprung muscle, aimed at the man as the blow comes, and the blow lands when and where it meets a body part, scaled by its speed against the type's usual (`BODY_REF`, regenerated by `loop/scripts/physics-soft/body-roster.mjs`); a stroke that meets no one is a miss. Beasts, machines and `KEEP_CLOCK` types stay on the clock. A man on the ground is struck within a stoop's reach (`BODY_STOOP`). With it on the soft bodies are part of the battle (`?soft=0` is another battle) and `main.ts` advances the scene's render id every step, because the animation aims from Babylon world matrices that are otherwise only refreshed per drawn frame
- Falling from the body (stage 4; with the swings switch, `?falls=0` turns it off; `BODY_FALL`, `SimulationSystem._stepBodyBalance`): a blow no longer topples or throws a soft man by rule; his soft body's chest against his feet's reach decides whether he steps or falls, and his ragdoll starts as his soft body stood and moved (`Ragdolls.bodyFalls`). Blows and missiles (anything through `applyDamage`): crowd press, shield walls, blasts and scripted sprawls keep their rules. `loop/scripts/physics-soft/body-falls.mjs` compares the fall rates
- Drawing speed (December 2026): a unit is forty-odd pieces, and drawing each on its own was most of a frame. `web/src/units/drawBatch.ts` joins a unit's pieces by material into one mesh whose bones are given each piece's world matrix every frame (`?batch=0` draws them apart); `units/shadowProxy.ts` does the same with all of a unit's shadow casters for the shadow maps (`?shadowproxy=0`). The pieces stay in the scene and keep everything the battle reads or sets on them; a joined piece sits on layer `0x10000000`, which no camera draws, so `layerMask === 0` still means hidden by a design. A piece whose state stops matching its batch (a fade, a swapped material, another rendering group) draws itself until it matches again, so new code may treat unit meshes as before. Unit meshes no camera draws are left out of the scene's per-frame walk (`walkOnlyDrawn`): read their bounds only after `computeWorldMatrix(true)`, as the code already does. `units/materialDirty.ts` keeps a material change from walking every mesh in the scene. Checks: `loop/scripts/perf/batch-roster.mjs` (every unit drawn both ways, compared), `batch-diff.mjs` (one battle frame both ways), `loop/scripts/physics-soft/soft-live.mjs` (frames a second in a real window)

## Default action: one loop iteration
When the first message of an empty conversation is just `continue` (or `go`, `next`, or blank), it means: run one improvement-loop iteration. Read `loop/ITERATE.md` and follow it exactly; the current batch is the `Batch:` field of `loop/STATE.md`. Mid-conversation, `continue` keeps its ordinary meaning.

## Commands
- **Dev server**: `cd web && npm run dev` (runs on localhost:5173)
- **Type check**: `cd web && npx tsc --noEmit`
- **Build**: `cd web && npm run build`

## Conventions
- Working directory is `web/` — git paths are relative to repo root, but build commands run from `web/`
- Don't chain bash commands with `&&` or `;` — use separate tool calls
- No need to `cd` before git commands — already in repo root
- Prefer deterministic scenario/state verification before ad hoc browser clicking when validating combat/runtime changes
