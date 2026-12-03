# Improvement loop v12: one iteration (unit redesign, Turned wood)

You are the worker. Give every unit an original "Turned wood" design, one faction (batch) at a time. Designers build units clean-room
(`loop/redesign/DESIGNER.md`); blind judges and scripts decide what is kept (`loop/redesign/CRITIC.md`, four layers); you never judge a design
and never draw one. Designs live behind `?art=wood`: one file per unit, `web/src/units/redesign/wood/units/<unit id>.ts`. The ten pilot units
(December 2026) live in `styles/wood.ts` and `wood/good.ts` and are done. Earlier loops are archived: maps and stages v11 in `loop/archive/v11/`
(tag `loop-v11-final`), units v4 and v1 before it. Never read them.

## Items and criteria
A unit `<faction>.<unit>` of STATE's Scoreboard has four criteria, all judged by script or by blind judges scored by script:
- **a checks**: `design-checks.mjs` gives the unit no `fails` (budget, team colour front and back, no detached piece).
- **b role**: at least 2 of 3 judges pick its role on the faction's role sheets.
- **c cut-out**: at least 2 of 3 judges match its cut-out on the faction's cut-out sheets.
- **d better**: its latest version beat the one before it (the game's own look for a first version) on at least 2 of 3 pair sheets.
A unit is `D` when a, b and c pass and its kept version won d. Its item file is `loop/items/<unit id>.md` (cap 2000 bytes): `Verdicts:`
(a b c d with the iteration), `Forbidden:` (its old look, one line), `Last attempt:` (a reverted try's saved file, if any), `Attempts` (iter | idea | a b c d | kept or reverted), `Notes` (max 3 lines).

## 0. Preflight
- `git branch --show-current` prints `main`; `git status --porcelain` is empty; no file named `STOP` in the repo root; `node loop/scripts/budget.mjs` passes.
- On any failure: end the turn with one line saying why, no commit, and stop the loop that drives you (a turn without a commit ends it).
- Tooling: write files with Write and Edit (heredocs and `node -e` eat backslashes); commit messages via a file and `git commit -F`; never
  `git commit -a`. One command per Bash call. The design scripts start their own game server: never start one.
- Context: read each file once. Source: Grep the identifier, then one ranged read under 150 lines; never read `main.ts`, `unitFactory.ts` or
  `unitVisuals.ts` in full, and never read a design file (`styles/`, `wood/`): designers own them. A problem in how the game draws a
  design (`redesign/kit.ts`, `unitFactory.ts`: an old shadow, a game-drawn prop in the old look) is yours: fix it as its own commit,
  `loop(N.0): kit - <what>`, before the designers start.
- R = `output/redesign/iter-N`. Long scripts (shots of a whole batch, checks) run in the background and are waited for (20 min limit).

## 1. Load memory
- Read `loop/STATE.md` and `loop/LESSONS.md`. The batch is STATE's `Batch:`. Read `loop/items/<id>.md` for its units not `D` or `p`.
- N = Iteration in STATE + 1. If no batch is left: write the reason into `STOP` and end the turn.

## 2. Batch start (when the batch has `q` units)
For each `q` unit write its role and its old look, from the game's data only: its line in `web/src/data/rosterManifest.ts` (cost,
archetype, `weaponHint`, `hatHint`, `shieldHint`, `specialHint`, `projectileHint`, abilities; Grep the unit's slug), and if that is not
enough the entries a Grep of the slug finds in `combatProfiles.ts` and `web/src/units/unitVisuals.ts`:
- Role: one line in `loop/redesign/roles.json` saying what it does in a fight, in plain words (cost tier, range, weapon kind, special move);
  never what it looks like or a name from another game. Roles of one batch must differ from each other. Rewrite the file's `decoys` for the
  batch: at least four roles that match no unit of it (the sheets draw two of them).
- Forbidden: its old look's distinctive pieces, one line in its new item file. Name specific shapes the data shows (the hint's weapon,
  hat, shield, prop), never a piece you only guess at, and never the thing the role line needs: a king whose role has a huge two-handed
  sword gets "a plain cross-hilted straight greatsword" forbidden, not swords.
Status `q` becomes `o`. `D` units of the batch (the pilot's) need a role in `roles.json` too, for the sheets; they get no item file. Commit alone: `loop(N.0): <batch> roles and forbidden looks`.

## 3. Pick
- Up to 4 units of the batch, open (`o`) ones with no attempt first, then the ones with fewest attempts. A unit with 4 attempts and no `D`
  is parked (`p`, its Notes saying what kept failing) instead. Split them over designers A and B, two each (one designer if 2 or fewer).
  Vehicles and four-legged units go to one designer alone, one unit, with "measure the rig first" in the brief.
- Render the before shots: `node loop/scripts/design-shots.mjs wood R/before <picked ids> --all` (a unit with no design yet renders as the
  game's own look: judges may see that, designers never).
- Write each designer's brief `R/brief-<A|B>.md`: per unit its id, its role line from `roles.json` verbatim, its cost, its Forbidden line,
  and for a unit already attempted its last verdicts in plain words plus its Notes, and the path of its last attempt's file (its item
  file's `Last attempt:`) as a starting point the designer may read, keep or throw away. Before a note goes in, check it against the Forbidden
  line and DESIGNER.md's forbidden list: a note that would bring an old piece back is dropped. Name two or three `D` units of the same
  faction or cost the designer may add to its renders. Record `BASE=$(git rev-parse HEAD)` and the picks in STATE's Focus.

## 4. Design
- Spawn the designers in one message, each a fresh `Agent` (general-purpose, default model). Prompt: "You are a character designer for a comic
  battle game. Read `loop/redesign/DESIGNER.md` and your brief `R/brief-<X>.md` first and follow them exactly, including the clean-room rules.
  N is <N>; you are designer <X>. Run each shell command as its own tool call. Reply with the report DESIGNER.md asks for." Nothing else.
- When both are back: `git status --porcelain`. Anything other than their unit files is removed (`git checkout -- <file>` for a tracked
  file, delete an untracked one) and noted in LESSONS if it was a pattern. Type-check (`node web/node_modules/typescript/bin/tsc --noEmit -p web/tsconfig.json`).
  A unit file that breaks the type-check, or a designer that did not finish a unit, loses that unit this iteration (file reverted, Attempts `unfinished`).
- Commit each unit file alone: `loop(N.k): <unit id>: <the idea in a few words>`. Save the designers' reports to `R/report-<X>.md`.

## 5. Evidence
- Shots of the whole batch: `node loop/scripts/design-shots.mjs wood R/shots <every unit of the batch> --all`.
- Checks of the whole batch (the cut-out sheets need every unit's): `node loop/scripts/design-checks.mjs --style wood --units <every unit of the batch> --out R/checks`.
- Sheets: `node loop/scripts/design-sheets.mjs roles --shots R/shots --units <every unit of the batch> --out R/roles --seed N`; the same with
  `cutouts --checks R/checks --shots R/shots --out R/cutouts`, and `pairs --a R/shots --b R/before --units <picked> --out R/pairs --seed N`.

## 6. Judges (one message)
Ten fresh `Agent`s (general-purpose, default model), each with its CRITIC.md prompt and nothing else: three role judges (judge k gets
`R/roles/roles-k.png` and the text of `roles-k.md`), three cut-out judges (`cutouts-k.png`, `figures-k.png`), three pair judges
(`pairs-k.png`) and the craft judge (shots folder `R/shots`, checks folder `R/checks`). Each prompt ends: "Also write that JSON, exactly as
you reply it, to `R/replies/<roles|cut|pairs>-k.json` (craft: `R/replies/craft.json`) with the Write tool." Never tell a judge what changed
or what you expect.

## 7. Verdicts
- Score: `node loop/scripts/design-score.mjs R/roles-key.json R/replies/roles-1.json R/replies/roles-2.json R/replies/roles-3.json`, the same
  for `cutouts-key.json` with `cut-k` and `pairs-key.json` with `pairs-k`. A reply file missing or not JSON: copy that judge's reply into it.
- Only picked units are scored. `D` units are filler; a `D` unit that fails b or c here goes into its Notes, not its status.
- Per picked unit: **a** from `checks.json`, **b** and **c** from the scores, **d** from the pairs score.
  - d decided 2-1 either way: three more pair judges on fresh sheets first (`pairs --units <those units> --out R/pairs2 --seed N+100`,
    replies `R/replies/pairs2-k.json`); the unit won d if it won at least 4 of the 6.
  - d lost: copy its file to `R/attempts/<unit id>.ts` and write that path as `Last attempt:` in its item file (designers cannot read git
    history), then `git revert --no-edit <its sha>`, Attempts `reverted` with that attempt's a b c d. Its Verdicts and Scoreboard marks
    stay what they were before the attempt.
  - d won: kept. If a, b and c pass too, the unit is `D` (`Verdicts` with N); else it stays `o`, its failing criteria named in Verdicts.
  - a failed on a kept unit: it stays `o`; the failing gate goes into Notes as the first thing to fix.
- Craft notes for picked units (`R/replies/craft.json`): its `broken` and `change` go into Notes after the Forbidden check (step 3's rule).
- Consecutive empty: 0 if any unit was kept, else +1. At 3, write the reason into `STOP`.

## 8. Batch checkpoint
When the batch has no `o` or `q` unit left: write into `STOP` "Faction <batch> is done (<D> done, <p> parked): play
http://richardyuen.com/MOVBattle/?art=wood and delete STOP to go on, or write what to change into loop/STATE.md Notes." Advance `Batch:` to
the next name in STATE's batch list. The user's sign-off is the "better than TABS" test; their Notes come first in the next iteration.

## 9. Write memory and commit
- Rewrite each picked unit's item file (cap 2000 bytes; Attempts older than 6 compact to one line).
- Append to `loop/LESSONS.md` (one line under its heading) anything learned that is not about one unit; near its cap, merge duplicates.
- Rewrite `loop/STATE.md` fully: Iteration N, Batch, Consecutive empty, the Scoreboard (every unit's marks and status), Focus (picks,
  shas, kept or reverted), Last scores (the score lines of picked units, verbatim), Notes (max 5 lines).
- `node loop/scripts/budget.mjs` must pass. Commit the docs: `loop(N): <batch> <kept>/<picked> kept, <done> done`. `git push` (bare);
  a failure goes into STATE Notes. End the turn with a two-line summary. Do not ask questions.
