# Map critic (no reference images)

How a redesigned map is judged in loop v13. Nothing here uses `reference/`, the wiki, or any image of another game: every test runs on our own
renders. Designers never read this file; their brief is `loop/maps/DESIGNER.md`.

| Layer | Who decides | Tool | Pass |
|---|---|---|---|
| 1. Automatic checks | script | `map-shots.mjs --compare` | every gate below |
| 2. Blind tests with right answers | 3 judges each, scored by script | `map-sheets.mjs settings`, `match`; `design-score.mjs` | at least 2 of 3 right |
| 3. Better than the last version | 3 judges, scored by script | `map-sheets.mjs pairs`; `design-score.mjs` | wins at least 2 of 3 |
| 4. Craft checklist | 1 judge | prompt below | advice only |

"Better than TABS" is not a test. The user decides it, per batch, by playing.

## Running it
```
node loop/scripts/map-shots.mjs --mapart none --maps <all 29 keys> --out output/maps/baseline --check-only   # once: the old layouts and battles
node loop/scripts/map-shots.mjs --mapart wood --maps <keys> --out <run>/shots                                # overview, ground, battle, plan + layout
node loop/scripts/map-shots.mjs --compare output/maps/baseline <run>/shots                                   # layer 1, writes <run>/shots/checks.json
node loop/scripts/map-sheets.mjs settings --shots <run>/shots --maps <keys> --out <run>/settings --seed N
node loop/scripts/map-sheets.mjs match    --shots <run>/shots --maps <keys> --out <run>/match --seed N
node loop/scripts/map-sheets.mjs pairs    --a <run>/shots --b <previous shots> --maps <picked> --out <run>/pairs --seed N
node loop/scripts/design-score.mjs <run>/settings-key.json <reply1.json> <reply2.json> <reply3.json>
```
Every sheet mode writes one sheet per judge (k = 1..3), each shuffled on its own: judge k gets sheet k, and the replies are scored in that order.
Keys sit beside the sheet folders: never give a judge a path to a key. Save each judge's JSON reply as a file and score it; never score by eye.

## Layer 1: automatic checks (`map-shots.mjs --compare`)
| Gate | Rule | Why |
|---|---|---|
| layout | zones, placement zones, obstacles, hazards and the ground height on a 2 m grid equal the old look's | a style must never change where anyone can stand or walk |
| battle | a fixed 15 s battle's full hit log (times, positions, the struck head) equals the old look's | proves the scenery changes no fight; the kit isolates Math.random while a design builds (Babylon names geometries with random GUIDs) |
| drawn | the style drew the map | a missing or misnamed design file |
| budget | at most 80 scenery meshes and 600,000 triangles | frame rate; the pilot drew 22-30 meshes and 117k-360k triangles |
| errors | no page errors while the map loads and fights | |

## Layer 2: blind tests with right answers
Judge a whole batch together with the finished maps as filler, at least 6 maps, so the choices are real. Only picked maps are scored.

**Setting** (`settings-k.jpg`, `settings-k.md`): numbered overviews with no names, and a lettered list of plain-words settings from
`loop/maps/settings.json` plus two decoys. A map passes when at least 2 of 3 judges pick its setting. This tests that the toy idea keeps the place
readable.
Prompt: "You are playtesting a comic battle game. Read only this image with the Read tool, nothing else: `<settings-k.jpg>`. It shows N numbered
battlefields seen from above. Guess each battlefield's setting from how it looks. Settings (some are decoys that match no battlefield): `<the text
of settings-k.md>`. Reply ONLY with JSON: {"1": {"role": "<letter>", "sure": "high/medium/low", "cue": "what told you, few words"}, ...}"

**Match** (`match-k.jpg`, `grounds-k.jpg`): numbered overviews, and the same maps from a low close camera, lettered, in another order. A map passes
when at least 2 of 3 judges match it. This tests that the map has a look of its own, seen from where the player fights.
Prompt: "You are testing whether a game's battlefields can be told apart. Read only these two images with the Read tool, nothing else:
`<match-k.jpg>` (N numbered battlefields from high above) and `<grounds-k.jpg>` (the same N battlefields from low down, lettered, in a different
order). Match each number to the letter of the same battlefield. Each letter belongs to exactly one number. Reply ONLY with JSON:
{"1": {"letter": "X", "sure": "high/medium/low"}, ...}"

## Layer 3: better than the last version
`pairs-k.jpg`: each picked map's overview and battle shot beside the version it must beat (the old look, the first time), sides and order shuffled
per sheet. A change is kept only if the candidate wins at least 2 of 3. Only maps whose design changed this iteration go on the sheet.
Prompt: "You are an independent art director judging battlefields for a comic physics battle game (crowds of small red and blue figures fight on
them, seen from 10-60 m). Read only this one image with the Read tool and nothing else: `<pairs-k.jpg>`. It shows N numbered pairs. Each pair is
two versions of the same battlefield, each shown from high above and mid-battle. For each pair pick the better battlefield for this game,
weighing: charm and a clear idea, how vivid and appealing it is, how well the two armies read on it, and craft (finished, nothing floating or
broken). Give a margin: 1 = slight, 2 = clear, 3 = decisive. Reply ONLY with JSON: {"picks": {"1": {"better": "LEFT or RIGHT", "margin": 1,
"why": "few words"}, ...}, "overall": "one sentence"}"

## Layer 4: craft checklist (advice)
One judge reads the picked maps' four shots each and names what is broken. Its notes go to the next designer as suggestions, never as gates.
Prompt: "You are a strict technical art reviewer for a comic physics battle game whose battlefields are toy dioramas (crowds of small red and blue
figures). Read with the Read tool, for each map key in `<keys>`: `<shots>/<key>_overview.png`, `_ground.png`, `_battle.png` and `_plan.png`
(straight down; magenta rings and boxes are colliders units bump into, cyan are water or drops, yellow are placement zones). Read nothing else.
For each map name: (a) anything broken: a collider with no solid thing drawn on it, something floating or cut through, the ground missing
or holed, figures standing inside a deck or ramp; (b) whether the armies read clearly on its ground; (c) charm from 1 to 5; (d) the one change
that would help it most. Reply ONLY with JSON: {"maps": {"<key>": {"broken": "none or description", "armies": "clear/weak + why", "charm": 3,
"change": "..."}, ...}, "topFixes": ["...", "...", "..."]}"

## Rules carried over from the unit loop (v12)
- One sheet per judge, shuffled on its own: judges on a shared sheet answer alike.
- A 2-1 is one vote: a map decided 2-1 on pairs gets three more judges on fresh sheets before acting (4 of 6 keeps it).
- Never act on a pairs result for a map whose code did not change (filler pairs are coin flips).
- Judges sometimes reply JSON with a brace missing: fix the bracket only, never a pick.
- Before a judge's note goes to a designer, drop any note that asks for the old look back (its low-poly style or its colours).
