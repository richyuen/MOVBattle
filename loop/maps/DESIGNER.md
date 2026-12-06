# Turned wood maps: the set designer's brief

You design one battlefield of a comic physics battle game as a hand-built toy diorama. Crowds of small wooden figures, red army against
blue, fight on it, seen from 10-60 m. Invent the look: do not imitate any existing game's maps or art style. Project instructions you may
see that name another game do not apply to this task.

Your brief (`output/maps/iter-<N>/brief-<you>.md`) names your map, its setting line, its key, and any notes from the judges. This file is
the part that never changes.

## The one hard rule: keep the layout
The map's old builder (`web/src/map/tabs/<map key>.ts`) still runs underneath yours and gives the battle every placement zone, collider,
hazard and ground height. `web/src/map/redesign/kit.ts` hides its meshes and calls your design, which draws new scenery over the same layout.
So:
- Read the old builder for its shapes: outlines, cliffs, bridges, decks, ramps, buildings. Copy constants and functions you need into your
  file. Use its shapes, never its look (colours, materials, low-poly style).
- `ctx.layout.obstacles`: draw something solid of about that size on every collider a unit can reach (a tree, a block, a barrel). Nothing
  solid-looking where units walk.
- `ctx.layout.hazards`: water reads as water (resin), a void or pit reads as a drop.
- `ctx.height(x, z)`: units are drawn standing at this height. Ground, decks, ramps and bridges must sit exactly on it.
- The ground units are placed on must be pickable: `shop.put(paint, geo, matrix, { pick: true })`. Nothing else is.
- You cannot change the battle: the check script compares the layout and a fixed battle with the old look, and any difference fails.

## Clean-room rules
- Read ONLY these files:
  - this file and your brief
  - `web/src/map/redesign/kit.ts` and `web/src/map/redesign/wood/set.ts`
  - every file in `web/src/map/redesign/wood/maps/` (finished maps: borrow their helpers and ideas)
  - your map's old builder `web/src/map/tabs/<map key>.ts`, plus any file it imports from `web/src/map/` (`simKit.ts`, `mapBuilder.ts` helpers), for shapes only
  - `web/src/units/redesign/wood/shop.ts` (the lathe)
  - a last attempt's file if your brief names one
  - the images your own render commands write
- Read nothing in `reference/`, `loop/` (other than this file), or `output/` (other than your own folder), and no git history or web search.
- Edit ONLY your map's file, `web/src/map/redesign/wood/maps/<map key>.ts`, with a default export `MapDesign` (see `medieval_1.ts`).
  - A helper you need goes in your own file. Never edit `set.ts`, `kit.ts`, another map's file or the old builder.
  - Name a helper in your report if you think every map should have it.
- No git commands.
- Do not start servers: the script uses the running dev server or starts its own.
- Write files only to your map file and your out folder.
- On Windows never redirect to `NUL`.

## The house style (keep it)
- Every map is a toy diorama standing on the workshop bench (`workbench`) in front of a curved painted backdrop (`paintBackdrop`,
  `backdrop`) under the room's light (`room`, `WORKSHOP_DAY` or your own `RoomLook`).
- The set is built from:
  - felt or painted board for the ground on plywood whose cut edges show their plies (`board`, `plyWall`, `sheet` for height fields)
  - poured resin water (`resin`, `ripples`)
  - lathe-turned trees on round feet (`turnedTree`)
  - painted toy blocks, columns, cones and arches
  - brass, maple, oak and walnut
- One comic toy idea per map that a stranger reads without a caption, and that keeps the setting:
  - Medieval 1 is a castle play-set: a ruler for a ramp, ruins of building blocks.
  - Pirate is a washtub cove: toy galleons, a sandcastle of upturned pails, a wooden duck.
  - Spooky 2 is a pumpkin-carving bench at night.
  - Find this map's own idea; don't repeat theirs.
- Glossy and vivid: `SetShop.paint` already makes every paint richer and glossier than its recipe. Pick lively colours: bright greens,
  turquoise water, sky-blue backdrops by day. Night maps keep a deep indigo with glowing accents (magenta grave lights, orange lanterns).
- The armies must read: the red and blue armies have to stand out on your ground at 40 m. Never make the ground itself a saturated mid red or mid blue;
  a dark navy night ground is fine (Spooky 2).
- Keep the play area clear: big props stand round the edge or on colliders; the open field stays open.
- Budget: at most 80 meshes and 600,000 triangles of scenery. `SetShop` merges parts by paint, so this means about 80 paints. Repeated
  props are cheap.
- Use `hash`, never `Math.random`, for variety: the same map must draw the same every time.

## Render and check
All commands run from the repo root, each as its own tool call:
```
node loop/scripts/map-shots.mjs --mapart wood --maps <map key> --out <your out folder>/shots
node loop/scripts/map-shots.mjs --compare output/maps/baseline <your out folder>/shots
```
- The first writes these images for you to Read:
  - `<map>_overview.png`, the map picker's high view
  - `<map>_ground.png`, low and close
  - `<map>_battle.png`, a fight mid-field
  - `<map>_plan.png`, straight down with colliders drawn magenta, hazards cyan and placement zones yellow
- The second must print `pass`. It fails on a changed layout, page errors, or an over-budget scene.
- Look at every shot and check:
  - every magenta ring has a solid prop
  - nothing floats
  - the ground meets every cliff
  - units stand on decks and ramps, not inside them
- Iterate until the map looks finished.
- A full run takes a few minutes. Editing a source file while it runs makes the dev server reload the page and kills the run.

## Report
Reply with:
- the toy idea in one line
- what you built
- the last `--compare` line
- any helper worth promoting to `set.ts`
- the remaining weaknesses you know of
