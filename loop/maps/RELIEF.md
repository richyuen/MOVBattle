# Making a map in the relief look

The relief look (`web/src/map/redesign/styles/relief.ts`) is the game's own: a battlefield laid out on a round table as one country of the campaign's level map, seen from close by. Everything is wood, sawn, turned and stained: thick boards lying one on another, a rounded rim and a sawn side wherever two of them meet; low hills that are truly there; a sea of blue boards; a panel of hills and clouds behind. Grass is the Turned wood sets' lawn with its blades and flowers.

What the user has said of it, which every map answers to:

- They like the **old grass** (the lawn cloth with blades), the **new props**, and the **table top**.
- They dislike **fake elevation**: a contour, step or shade that pretends to a height that is not there. A place either stands higher, and men stand higher on it, or it looks level.
- They like **rolling ground**, where the layout can bear it.
- Where two materials meet (sand and grass, turf and road, rock and turf) they are **two pieces of wood**, with a real edge between them, as at the coast.

## What must stay as it is

A look never changes a battle. The map's own builder (`web/src/map/tabs/<key>.ts`, or its base) still runs and supplies every zone, collider, hazard and height; its meshes are hidden and yours are drawn over the same layout. So:

1. **Everything men can be set down on, or walk to, is drawn ground** at the height they are drawn at, and can be clicked (`pick: true` on the boards' tops, their rims and their sides: a low click that slips through a gap puts the man metres behind where it was made).
2. **A thing stands on every collider**, about as wide as it, and nothing that stops a man stands where there is none. Rows of small colliders were a fence, a hedge or a wall: draw them as one thing. A small collider inside a great one needs nothing of its own.
3. **Water that drowns is drawn as water, a void as a drop**, and their shores are exactly where the battle has them; ground that is dry in the battle is never drawn as water (shallows men wade through are the exception, and say so in the file's head note).
4. **Tree crowns on the field start over the men's heads** (`CROWN`, 2.05 m) or they hide who stands in the wood and drive the battle's camera up. Tall things stand at the back and the sides: the camera looks from -z to +z, so nothing tall stands on the near side of the field.
5. **The armies are the loudest thing on the table.** Their enamel is a strong red and blue: keep the ground's colours muted, and big things in red or blue off the field.
6. No new shaders. Every surface is one of the kit's paints with the options the finished maps use. The check counts the programs a map adds: four or fewer.

## The two files of a map

`relief/maps/<key>.ts` is the set (a `MapDesign`), found by its name. `relief/land/<key>.ts` is the lie of its land: arithmetic alone, no Babylon, because the battle's worker reads it too.

**A flat map** gets rolling ground: the set file ends with `export { ground } from "../land/<key>"`, and that field then stands in for the map's own height, for the men and the worker's battle. It must be level at every building, hazard, crossing and shore of drowning water, and swell between them, two or three metres at most; never steeper than about one in six. `Object.assign(field, { rolls: true })` when it has no ledge or wall in it.

**A map with heights of its own** (a hill, a terrace, a castle: its builder returns `height`) exports **no** `ground`. The boards are cut to `height`, which `build` is given. Its ledges are where two boards meet.

**What a level adds.** Some levels stand pieces of their own on their map: a cave, a hill, a stair, a house (`web/src/campaign/stagePresentation.ts` says which, where, and how high the ground is with them; `grep` it for the levels fought on your map). Their old meshes are painted for a light that is gone and look black. `relief/levels/<key>.ts` draws them the relief's way: its default export is a `Record<string, LevelDesign>` by the level's id, each given `scene`, `height` (the ground with the level's own hill or stair on it), `base` (the map's without) and `units` (its men where they start). It cuts them from `levelShop(scene, prefix)` and ends with `shop.finish()`. Everything men stand on there is at `height`, nothing stops anyone, and the grass and the tracks take it in by themselves. One that must put something of the map's away (High Ground's gate stands shut, and one level has an engine in the gateway) cuts that thing from a paint of its own in the set, hides the mesh by its name, and returns what shows it again (`levels/high_ground.ts`). `levels/dynasty.ts` (a stair, a gate, two paths over a hill), `levels/spooky_1.ts` (broken walls) and `levels/spooky_2.ts` (a broad stair) are the ones to read. Where a level only seats men on something of the map's (a wall's crown, a terrace), what you draw there must be at that height.

Learn from the finished ones before you start:

| Map | What it shows |
|---|---|
| `medieval_2` | turf on sand, roads let into the turf as boards of their own, a stone plinth, a bay that drowns, a castle |
| `farmer_snow` | two boards with a river between them and a bridge, snow |
| `wild_west` | dunes on a board of orange timber, mesas, a town |
| `tribal_hills` | the simplest: turf, sand, rock and wood round an open field |
| `spooky_1` | night: moon, lamps that light the lawn under them, fog in a chasm that is the map's void |
| `high_ground` | heights of its own: a ramp, walls men stand on, a sheet cut to the void's edge, toy blocks |
| `dynasty` | water let down into rolling turf, bridges and slabs over it, a hill in each quarter with a stair up to it |
| `spooky_2` | mist as thin boards in long bands, one layer on another, which the ground's height follows so that men step on them and their discs stay in sight |

## The kit (`web/src/map/redesign/relief/`)

- `lay.ts`: `noise`, `rough` (seeded; take seeds no other land uses), `ease`, `melt` (the lesser of two distances, blended), `outside` (how far outside a rounded box), `along`, `flowing` (a road through its places), `offLines`, `within`; `Lay`, anything known over the table on a grid: `.read(x, z)`, `.mend(least)`, `.over(level)` its outlines, `.surface(level, high)` the ground inside them.
- `table.ts`: `levelBoards` (a level board, laid, edged and sawn), `rolledEdge` (the rim and sides of one that rolls), `dugEdge` (the same round a hole let into one: `Lay.over` gives no holes, so take the outlines of what is *not* turf and keep those that lie `within` a piece of it), `levelShop`, `seaAndTable` (the sea stepping down, the table, the panel), `seaRose`, `fleet`, `finishSet`, `footing` (`low`: where a thing's foot stands on a slope; `floor`: a level disc for what needs one), `cut`, `landGrain`, `GRAIN`, `SPAN`, `SIDE`, `RAIL`, `BLUE` and `NIGHT` (the sea by day, by night).
- `veneer.ts`: `stain(r, g, b)` (a colour as the eye sees it), `between`, `ReliefShop` (`stained`, `sheeted`, `veneer`, `drape`, `edge`), `Sheet` (the print over the veneers: `grain`, `burn`, and `ctx` to draw on in metres: ruts, flags, planks, tiles), `under`.
- `storeys.ts`: boards in storeys and blocks. `boardTop` and `heap` (a stack of boards from the sea up, its sides sheer; `hole: true` for the walls of a pit), `oblong`, `gridded`, `eased` (a block, corners off), `BLOCKS`, `blockWall`, `prism`, `boardBridge` (over ground that can be clicked give it `dark`, a board closing the arch, or a click that looks in under it puts the man on top), `steps`.
- `joinery.ts`: of planks. `planks`, `pitched` roofs, `pane`, `door`, `lettering`, `cask`, `strata` (rock in beds), `slab`, `trestle`, `well`, `strut`, `standing` (an outline cut from a board and stood up), `by`, `tone`.
- `masonry.ts`: of blocks. `courses`, `coping`, `battlements`, `roundTower`, `cone`, `arched`, `archedLight`, `slit`, `pennant`, `banner`; `stones(dark, pale)` for rock of another colour.
- `scenery.ts`: `ballTree`, `firTree`, `boardRock`, `peak`, `stoneRing`, `sawnRound`, `sawnBoard`, `ship`, `compass`, and `PanelLook`, the painting behind (hills with trees of any colour, `moon`, `stars`).
- `haunt.ts`: the Spooky maps' pumpkins, bare trees, graves, railings, lanterns, briars, fog, and `pools`, soft light under a lamp put into a lawn's vertex colours at no cost.
- `pavilion.ts`: the Eastern gardens' swept roofs, pagodas, gates, lanterns, lantern fences, cloud pines, blossom, bamboo, pillars of rock, lotus, carp, cascades, a pleasure boat, a paved `court`, and the joints and the raking printed on paths and gravel (`flagged`, `raked`).
- `wood/set.ts` under them all: `shop.paint`, `shop.put(paint, geo, matrix, { tint, pick })`, `Profile` and `turn` (the lathe), `ballGeo`, `box`, `cap`, `cutout`, `at(x, y, z, ry, s, sy, sz, rx, rz)`, `hash`, `room(shop, LOOK)`.

Frames: a thing is built in its own frame, y up, z toward the viewer, `u` to the viewer's right, which is **-x**. `at(x, y, z, 180 * DEG)` faces it to the camera's side.

A family of maps keeps the props it shares in one file beside these (as `haunt.ts` does).

## How to go about one

1. Read its builder's head notes and its Turned wood file (`wood/maps/<key>.ts`), which already knows what every collider, hazard and height is. Look at a picture of it.
2. Decide its country: the level map has one for each campaign (`ui/campaignMap.ts`, its colours at the top). A map of that campaign is that country seen from close by, in the light its Turned wood `LOOK` had (day stays day, night stays night).
3. Land first: coast, boards, hills. Then colliders, one kind at a time. Then what grows and stands off the field, where most of a map's charm is.
4. `node loop/scripts/relief-check.mjs --maps <key>`: it must say `pass`, and read its notes. It also makes `<key>_sheet.jpg`, the old look first, and `<key>_levels.jpg`, each level fought there as a player finds it. **Look at both**, as large as you can, and again from close to whatever you built.
5. Better it at least twice. What to look for:
   - From above, does it read at once as that place? Is the way each army goes clear?
   - Is there one thing on it you would show somebody (a castle, a bridge, a great tree, a ship)?
   - Is anything floating, sunk, cut off by a rim, leaning into a road, standing in the sea without a foot?
   - Is any stretch bare and dull? Swells, flowers, a path, a hedge, not more colour.
   - Do the armies stand out from the ground in the low picture? Is the panel behind them quiet?
   - Is it as good as `medieval_2` and `spooky_1`?

Code: dense and plain like the rest of the kit, a head note that says what the map is and what is special in it, comments that say why. Sizes, places and colours in named tables at the top. A set is 150 to 300 lines; put up in 0.7 s or less, 80 meshes and 600,000 triangles at the most (the finished ones take 13 to 19 and 70,000 to 260,000).
