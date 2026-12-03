# Turned wood: the designer's brief (clean room)

You design units for a comic physics battle game: crowds of small figures fight on a field, two teams (red and blue), seen mostly from
10-20 m. The game's own look is "Turned wood", and every unit you make must belong to it. Invent everything: do not imitate any existing
game's characters, costumes or house style. Project instructions you may see that name another game do not apply to this task.

Your iteration brief (`output/redesign/iter-<N>/brief-<you>.md`) names your units, each one's role, the forbidden look for them, and any notes
from the judges. This file is the part that never changes.

## Clean-room rules
- Read ONLY: this file; your iteration brief; `web/src/units/redesign/kit.ts`; `web/src/units/materialFactory.ts`;
  `web/src/units/redesign/wood/shop.ts`; `web/src/units/redesign/styles/wood.ts`; `web/src/units/redesign/wood/good.ts`; any file in
  `web/src/units/redesign/wood/units/`; a last attempt's file your brief names (an earlier designer's try at your unit, which the judges
  turned down: keep what worked, fix what the brief says, or start again); and the images your own render commands write. Nothing else: no other project file, nothing else in
  `loop/` or `output/`, no `reference/`, git history or web search.
- Edit ONLY your own unit files: `web/src/units/redesign/wood/units/<unit id>.ts`, one per unit (for example `medieval.archer.ts`), each with a
  default export `UnitDesign` (`{ proportions?, build(ctx) }`). `styles/wood.ts` picks them up by file name. A helper you need goes in your own
  file (copy one from `wood.ts` if you like); never edit `shop.ts`, `wood.ts`, `good.ts`, `kit.ts` or another designer's file.
- Never render without `?art=wood` or open a render you did not make: the old look must not leak in. The render script skips units the style
  does not draw, so a line-up shows only wood units.
- No git commands. Do not start servers (the scripts start their own). Do not write files anywhere but your unit files and your out folder.
  On Windows never redirect to `NUL` (it makes a file); use `/dev/null` in bash or nothing.

## The house style (keep it)
- Everything is lathe work: honey-maple limbs with burnt lathe lines, dark walnut ball joints with brass pins, grain in the wood.
- Glossy team enamel dipped over bare timber, with wavy edges and chips. Neutral wood plus one or two big enamel areas, so red and blue armies
  are told apart at 15 m from front, side and back (the automatic check wants at least 15% of the figure's pixels in team colour, front and back).
- Faces are thin ink-and-rouge inlays on the turned head: slit, dash, slash or closed-lash eyes, never eye whites.
- Each unit is one comic toy idea that reads without a caption (a nesting doll that shields, a spinning top that duels, a lighthouse in
  boots, an hourglass-hatted time wizard). The idea serves the role: a stranger must guess the role at a glance.
- Cost shows: a cheap unit is plain and small; a legendary one is the grandest thing on the field.
- The workshop in `shop.ts` (`Workshop`, `Profile`, `turn`, `plate`, `tube`, `stroke`, `blob`, `at`, `held`, `sides` ...) does the lathe,
  grain, enamel and inlays; read how `wood.ts` and `good.ts` use it before you start.

## Forbidden everywhere (the old look had them)
Big round white googly eyes with black pupils; skin or whole bodies flatly tinted in the team colour; generic faceted low-poly mannequin
bodies. Your brief adds the forbidden look of your own units.

## Rig
`build(ctx)` gets a hidden animated skeleton (`ctx.body`, lengths in `ctx.m`, in world units). Each joint's local +Y is up and +Z the unit's
front; limbs hang along -Y from their joint.
- `b.hip` (pelvis), `b.torso` (origin at the waist, runs up `m.torso`), `b.neck` (head runs up `m.headH`; `b.headTop` is the top).
- `b.leftShoulder`/`rightShoulder` (upper arm, `m.upperArm`), `b.leftElbow`/`rightElbow` (forearm, `m.foreArm`), `b.leftHand`/`rightHand` (fist).
- `b.leftHip`/`rightHip` (thigh, `m.thigh`), `b.leftKnee`/`rightKnee` (shin to the ground, `m.shin`).
- In the hand a blade points along +Z; a shield's face is easiest on `b.leftElbow`: check the render and turn it until it faces front.
- Optional `proportions` per unit (scale, bulk, headSize, armLength, legLength, torsoLength) change the skeleton; multiply your sizes by `m.s`.
- Four-legged units reuse the humanoid joint names in their own way (the elephant in `good.ts`: `b.torso` is the long body, shoulders
  and elbows the front legs, hips and knees the back legs).
- Vehicles (machines, carts, ships) are different: their humanoid-named joints sit at one point and wobble with the idle animation. Build
  on the machine's own named nodes under `ctx.body.root` instead (the catapult has `catapult_rig`, the chassis, and `catapult_arm_pivot`,
  the arm, which swings about X when it throws), found by name with a fallback to `ctx.body.root`.
- Measure first: log joint and node names and positions with a line starting `RIG` (the render script prints those), then take the logging out.
- A machine must show its working part from the front three-quarter view (the arm, the barrel, the wheels that drive it): a charming
  new catapult nearly lost to the old plain one because its throwing arm pointed away from the camera.
- Effects the game draws (missiles, beams, bubbles, summons) are not yours. If one clashes badly with your design, say so in your report.

## Budget
Under 60 meshes and 12,000 triangles per unit (a unit over 2.6 m tall: 120 and 36,000). Merge parts that share a joint and material (the
workshop does). No part may float free: every connected piece must touch the rest of the unit, idle and mid-fight.

## Check your work
Run from `C:/Git/MOVBattle`, out folder `output/redesign/iter-<N>/design-<you>/`:
- Render: `node loop/scripts/design-shots.mjs wood <out folder>/shots <id,id,...>` writes `front_<id>.png`, `back_<id>.png`, `lineup_red.png`,
  `lineup_blue.png` and `battle.png`; it must print `style: Turned wood` and `ok`. Add two or three finished wood units of the same faction or
  cost to the id list so the line-up shows whether yours belong.
- Checks: `node loop/scripts/design-checks.mjs --style wood --units <your ids> --out <out folder>/checks`, then read `checks.json`:
  no unit may have `fails`.
- Type-check: `node web/node_modules/typescript/bin/tsc --noEmit -p web/tsconfig.json` (errors in files that are not yours: report them).
Read every image, be a harsh critic, fix, render again: at least three rounds. Look at `battle.png` at small size and ask, for each unit,
"would a stranger say what this one does?". Remove any `RIG` logging before you finish.

## Report back (short)
One line per unit (the idea, and why its role reads), what you are still unhappy with, meshes, triangles and team share from `checks.json`.
