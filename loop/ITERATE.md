# Improvement loop v13: one iteration (map redesign, toy dioramas)

You are the worker. Give every map an original Turned wood diorama, one batch at a time, keeping its layout exactly.
- Designers build maps clean-room (`loop/maps/DESIGNER.md`).
- Scripts and blind judges decide what is kept (`loop/maps/CRITIC.md`, four layers). You never judge a design and never draw one.
- Designs live behind `?mapart=wood`, one file per map: `web/src/map/redesign/wood/maps/<map key>.ts`.
- The three pilot maps (medieval_1, pirate, spooky_2; December 2026) are done.
- Earlier loops are archived: the unit redesign v12 in `loop/archive/v12/` (tag `loop-v12-final`), maps and stages v11 in `loop/archive/v11/`.
  Never read them.

## Items and criteria
A map key of STATE's Scoreboard has four criteria, all judged by script or by blind judges scored by script:
- **a checks**: `map-shots.mjs --compare output/maps/baseline` passes it (same layout and battle as the old look, drawn, within budget, no
  page errors).
- **b setting**: at least 2 of 3 judges pick its setting on the batch's setting sheets.
- **c match**: at least 2 of 3 judges match its overview to its ground shot on the batch's match sheets.
- **d better**: its latest version beat the one before it (the old look for a first version) on at least 2 of 3 pair sheets.

A map is `D` when a, b and c pass and its kept version won d.

Its item file is `loop/items/<map key>.md` (cap 1500 bytes), with these parts:
- `Verdicts:` a b c d, with the iteration
- `Last attempt:` a reverted try's saved file, if any
- `Attempts`: iter | idea | a b c d | kept or reverted
- `Notes`: max 3 lines

## 0. Preflight
- `git branch --show-current` prints `main`; `git status --porcelain` is empty; no file named `STOP` in the repo root; `node loop/scripts/budget.mjs` passes.
- On any failure: end the turn with one line saying why, no commit, and stop the loop that drives you (a turn without a commit ends it).
- Tooling:
  - Write files with Write and Edit (heredocs and `node -e` eat backslashes).
  - Commit messages via a file and `git commit -F`; never `git commit -a`.
  - One command per Bash call.
  - `map-shots.mjs` builds its own snapshot and server: never start one.
- Context:
  - Read each file once. Never read a design file (`web/src/map/redesign/wood/maps/`): designers own them.
  - A problem in how the game draws a design is yours (`map/redesign/kit.ts`, the kit `wood/set.ts`, the scripts). Fix it as its own commit,
    `loop(N.0): kit - <what>`, before the designers start.
  - Also yours: a helper two designers asked for, promoted into `set.ts` as its own `loop(N.0)` commit. A promoted helper must not change
    how a finished map draws: re-run its shots and compare.
- R = `output/maps/iter-N`.
- If `output/maps/baseline` has no `<key>_layout.json` for a map of the batch, run the baseline line of CRITIC.md for the missing keys first.
- Long scripts run in the background and are waited for (30 min limit).

## 1. Load memory
- Read `loop/STATE.md`, `loop/LESSONS.md`, and `loop/items/<key>.md` for the batch's maps not `D` or `p`.
- The batch is STATE's `Batch:`. N = Iteration in STATE + 1.
- If no batch is left: write the reason into `STOP` and end the turn.

## 2. Pick
- Up to 3 maps of the batch: open (`o`) or queued (`q`) ones with no attempt first, then the ones with fewest attempts.
- A map with 4 attempts and no `D` is parked instead (`p`, its Notes saying what kept failing).
- `q` becomes `o` (create its item file).
- One designer per map, letters A, B, C.
- Before shots: `node loop/scripts/map-shots.mjs --mapart wood --maps <picked> --out R/before`.
  - A map with no design yet draws the old look here; judges may see it, designers never.
  - Its `checks.json` is not needed.
- Write each designer's brief `R/brief-<X>.md`:
  - the map key and its old builder's path
  - its setting line from `loop/maps/settings.json` verbatim
  - the out folder `R/design-<X>`
  - for a map already attempted: its last verdicts in plain words, its Notes, and its `Last attempt:` path as a starting point
  - Drop any note that asks for the old look (its low-poly style, its colours).
  - Name the finished maps' files the designer may borrow from.
- Record `BASE=$(git rev-parse HEAD)` and the picks in STATE's Focus.

## 3. Design
- Spawn the designers in one message, each a fresh `Agent` (general-purpose, default model). The prompt is only this: "You are a set designer
  for a comic battle game. Read `loop/maps/DESIGNER.md` and your brief `R/brief-<X>.md` first and follow them exactly, including the
  clean-room rules. N is <N>; you are designer <X>. Run each shell command as its own tool call. Reply with the report DESIGNER.md asks for."
- When all are back:
  - `git status --porcelain`. Anything other than their map files is removed (`git checkout -- <file>` for a tracked file, delete an
    untracked one) and noted in LESSONS if it was a pattern.
  - Type-check: `node web/node_modules/typescript/bin/tsc --noEmit -p web/tsconfig.json`.
  - A map file that breaks the type-check, or a designer that did not finish, loses that map this iteration (file reverted, Attempts
    `unfinished`).
- Commit each map file alone: `loop(N.k): <key>: <the toy idea in a few words>`. Save the reports to `R/report-<X>.md`.

## 4. Evidence
- Shots of the batch's maps plus the finished maps as filler, at least 6 maps (the pilot's three first):
  `node loop/scripts/map-shots.mjs --mapart wood --maps <keys> --out R/shots`.
- Layer 1: `node loop/scripts/map-shots.mjs --compare output/maps/baseline R/shots` (writes `R/shots/checks.json`).
- Sheets, each with `--seed N`:
  - `map-sheets.mjs settings --shots R/shots --maps <same keys> --out R/settings`
  - `match` with the same keys and `--out R/match`
  - `pairs --a R/shots --b R/before --maps <picked> --out R/pairs`

## 5. Judges (one message)
- Ten fresh `Agent`s (general-purpose, default model), each with its CRITIC.md prompt and nothing else:
  - three setting judges: judge k gets `R/settings/settings-k.jpg` and the text of `settings-k.md`
  - three match judges: `match-k.jpg` and `grounds-k.jpg`
  - three pair judges: `pairs-k.jpg`
  - the craft judge: `R/shots` and the picked keys
- Each prompt ends: "Also write that JSON, exactly as you reply it, to `R/replies/<settings|match|pairs>-k.json` (craft:
  `R/replies/craft.json`) with the Write tool."
- Never tell a judge what changed or what you expect.

## 6. Verdicts
- Score each test with `node loop/scripts/design-score.mjs`, giving the replies in sheet order:
  - `R/settings-key.json` with `settings-1..3`
  - `R/match-key.json` with `match-1..3`
  - `R/pairs-key.json` with `pairs-1..3`
  - A reply file missing or not JSON: copy that judge's reply into it.
- Only picked maps are scored. A filler `D` map that fails b or c here goes into its Notes, not its status.
- Per picked map: **a** from `checks.json`, **b** and **c** from the scores, **d** from the pairs score.
  - **d decided 2-1 either way:** three more pair judges on fresh sheets first (`pairs --maps <those> --out R/pairs2 --seed N+100`,
    replies `R/replies/pairs2-k.json`). The map won d if it won at least 4 of the 6.
  - **d lost:**
    1. Copy its file to `R/attempts/<key>.ts` and write that path as `Last attempt:` in its item file.
    2. `git revert --no-edit <its sha>`.
    3. Attempts `reverted`, with that attempt's a b c d. Its Verdicts and Scoreboard marks stay as they were.
  - **a failed:** the map is reverted the same way, whatever d says. A changed layout or battle is never kept.
  - **d won and a passed:** kept. If b and c pass too, the map is `D` (`Verdicts` with N); else it stays `o`, its failing criteria named
    in Verdicts.
- Craft notes for picked maps (`R/replies/craft.json`): `broken` and `change` go into Notes, after dropping any note that asks for the old look.
- Consecutive empty: 0 if any map was kept, else +1. At 3, write the reason into `STOP`.

## 7. Batch checkpoint
- Runs when the batch has no `o` or `q` map left.
- Re-render the picker thumbnails of the batch's `D` maps: `node loop/scripts/map-thumbs.mjs --items map.<a>,map.<b>`.
  - It shoots the default look, so this is skipped while wood is not the default; note it in STATE instead.
- Advance `Batch:` to the next name in STATE's batch list.
- Per the user's standing instruction, the loop does not stop between batches.
- When the last batch is done, write into `STOP`: "Every map has a Turned wood diorama (<D> done, <p> parked). Play them with ?mapart=wood
  and decide whether to make them the default."

## 8. Write memory and commit
- Rewrite each picked map's item file (cap 1500 bytes; Attempts older than 6 compact to one line).
- Append to `loop/LESSONS.md` (one line under its heading) anything learned that is not about one map; near its cap, merge duplicates.
- Rewrite `loop/STATE.md` fully:
  - Iteration N, Batch, Consecutive empty
  - the Scoreboard (every map's marks and status)
  - Focus (picks, shas, kept or reverted)
  - Last scores (the score lines of picked maps, verbatim)
  - Notes (max 5 lines)
- `node loop/scripts/budget.mjs` must pass.
- Commit the docs: `loop(N): <batch> <kept>/<picked> kept, <done> done`.
- `git push` (bare); a failure goes into STATE Notes.
- End the turn with a two-line summary. Do not ask questions.
