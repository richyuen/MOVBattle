# Redesign critic (no reference images)

How a redesigned unit is judged. Nothing here uses `reference/`, the wiki, or any image of another game: every test runs on our own renders.
It is the critic of loop v12 (`loop/ITERATE.md` steps 5-7 run it) and was calibrated on the pilot's ten units (December 2026). Designers
never read this file; their brief is `loop/redesign/DESIGNER.md`.

A unit is judged in four layers. The first two are pass gates, the third decides whether a change is kept, the fourth is advice.

| Layer | Who decides | Tool | Pass |
|---|---|---|---|
| 1. Automatic checks | script | `design-checks.mjs` | every gate below |
| 2. Blind tests with right answers | 3 judges, scored by script | `design-sheets.mjs roles`, `cutouts`; `design-score.mjs` | at least 2 of 3 right |
| 3. Better than the last version | 3 judges, scored by script | `design-sheets.mjs pairs`; `design-score.mjs` | wins at least 2 of 3 |
| 4. Craft checklist | 1 judge | prompt below | advice only |

"Better than TABS" is not a test. The user decides it, per faction, from screenshots or play.

## Running it
The scripts start their own game server when none runs (`loop/scripts/lib/designServer.mjs`). Styles load with `?art=<file in web/src/units/redesign/styles/>`; wood is the default and `none` is the old look.

```
node loop/scripts/design-shots.mjs  <style> output/redesign/<run>/shots  <ids>          # front_/back_ per unit, line-ups, battle
node loop/scripts/design-checks.mjs --style <style> --units <ids> --out output/redesign/<run>/checks
node loop/scripts/design-sheets.mjs roles   --shots output/redesign/<run>/shots --units <ids> --out output/redesign/<run>/roles
node loop/scripts/design-sheets.mjs cutouts --shots output/redesign/<run>/shots --checks output/redesign/<run>/checks --units <ids> --out output/redesign/<run>/cutouts
node loop/scripts/design-sheets.mjs pairs   --a output/redesign/<run>/shots --b output/redesign/<previous run>/shots --units <ids> --out output/redesign/<run>/pairs
node loop/scripts/design-score.mjs output/redesign/<run>/roles-key.json <reply1.json> <reply2.json> <reply3.json>
```
Every sheet mode writes one sheet per judge (`roles-1..3`, `cutouts-1..3` with `figures-1..3`, `pairs-1..3`), each shuffled on its own: judge k
gets sheet k, and the replies are scored in that order. One shared sheet made the pilot's three role judges answer identically, so "2 of 3" was one vote.
Save each judge's JSON reply as a file and score it; never score by eye. Keys sit beside the sheet folders: never give a judge a path to a key.
Keep each round's `shots` folder: it is the next round's `--b`.

## Layer 1: automatic checks (`design-checks.mjs`)
| Gate | Rule | Why |
|---|---|---|
| budget | at most 12,000 triangles and 60 meshes (a unit over 2.6 m tall: 36,000 and 120) | frame rate with big armies |
| team | at least 15% of the figure's pixels are team colour, front and back | a floor, not a target: of the three round-2 units a judge called a "beige blob" in battle (Squire 12%, Gauntlet 19%, Glaive 23%) it catches only the Squire; the finished set sits at 17-68% |
| detached | no connected piece of the unit's own geometry that touches nothing else, idle or mid-fight | floating parts. Meshes are split into connected pieces first (a style may merge a joint's parts into one mesh); effects the game adds during a fight are left out. It caught the round-2 Gauntlet's floating ball but not a ring around a hat or shields hovering just beside the arms (their boxes touch): the craft judge still looks for those. A unit whose figures the game moves apart on purpose (the longship's carriers and oarsmen) is checked one figure at a time |
| silhouette | warning only: two units whose 15 m cut-outs overlap 70% or more at similar height | in the pilot it ranked the right pair closest but never fired; the cut-out test below is the real check |

Team colour is measured by drawing the unit red and then blue with the same seed and pose, and counting the pixels that change. `poseMismatch` in
`checks.json` says how well the two drawings line up (under 2% is fine). Above that, the team number is not trustworthy: say so.

## Layer 2: blind tests with right answers
Three fresh judges per test (a general-purpose agent each, default model, no other context; the loop adds one line asking each to write its JSON to a file). Each judge reads only the sheet images named in its prompt.

**Role guess** (`roles-k.png`, `roles-k.md`): numbered front views with no names, and a lettered list of plain-words roles from
`loop/redesign/roles.json` plus two decoys. A unit passes when at least 2 of 3 judges pick its role. Add a unit's role to `roles.json` before
judging it: what it does in a fight, in plain words, never what it looks like or what another game calls it.
Prompt: "You are playtesting a comic battle game. Read only this image with the Read tool, nothing else: `<roles-k.png>`. It shows N numbered units.
Without any names, guess each unit's role from how it looks. Roles (some are decoys that match no unit; a letter may be used more than once if
you think so): `<the text of roles-k.md>`. Reply ONLY with JSON: {"1": {"role": "X", "sure": "high/medium/low", "cue": "what told you, few words"}, ...}"

**Cut-out match** (`cutouts-k.png`, `figures-k.png`): numbered black cut-outs, each scaled to the same height, and the same units in colour, lettered,
in another order. A unit passes when at least 2 of 3 judges match it.
Prompt: "You are testing whether a game's units can be recognised by silhouette alone. Read only these two images with the Read tool, nothing else:
`<cutouts-k.png>` (N numbered black silhouettes, each scaled to the same height, possibly mirrored) and `<figures-k.png>` (the same N units in colour,
lettered, in a different order). Match each silhouette number to the letter of its unit. Each letter belongs to exactly one silhouette.
Reply ONLY with JSON: {"1": {"letter": "X", "sure": "high/medium/low"}, ...}"

Judge a whole faction or batch together (at least 6 units), so the decoys and the other units make the choice real.

## Layer 3: better than the last version
`pairs-1..3.png`: each unit's front view beside the version it must beat, sides and order shuffled per sheet, one sheet per judge. Both sides
are our own style, so no judge recognises a side. A change is kept only if the candidate wins at least 2 of 3; otherwise the last version stays.
The first version of a unit is compared with the game's current one (`--b` from a `none` run).
Prompt: "You are an independent art director judging character designs for a comic physics battle game (crowds of small figures fight on a field,
seen mostly from 10-20 m). Read only this one image with the Read tool and nothing else: `<pairs-k.png>`. It shows N numbered pairs. Each pair is
two versions of the same unit (same role). For each pair pick the better character design for this game, weighing: charm and personality, how
clearly the role reads at a glance, appeal of shapes and colours, and craft (clean, finished, no broken parts). Ignore the background. Give a
margin: 1 = slight, 2 = clear, 3 = decisive. Reply ONLY with JSON: {"picks": {"1": {"better": "LEFT or RIGHT", "margin": 1, "why": "few words"}, ...}, "overall": "one sentence"}"
Score it with the replies in sheet order (reply 1 judged `pairs-1.png`).

## Layer 4: craft checklist (advice)
One judge reads the run's `shots` folder (front, back, line-ups, battle) and `checks/silhouettes.png`, and per unit names: anything broken
(clipping, floating, unfinished), whether it fits the style of the rest, and its charm from 1 to 5 against the anchors in `loop/redesign/anchors/`
(the hourglass Chronomancer is a 5, the Arbiter a 4, the Squire a 3). Its notes go to the designer as suggestions, never as gates, and only after
the forbidden-list check below.
Prompt: "You are a strict technical art reviewer for a comic physics battle game (crowds of small figures, two teams red and blue, seen mostly from
10-20 m). Read with the Read tool every image in `<shots folder>` (front_<id>.png and back_<id>.png per unit, lineup_red.png, lineup_blue.png,
battle.png), `<checks folder>/silhouettes.png`, and the three anchors in `loop/redesign/anchors/` (charm 5, 4 and 3). Read nothing else. Roles:
`<one line per unit from roles.json>`. For each unit name: (a) anything broken: floating, detached, clipping or unfinished, with where; (b) whether
it fits the style of the others; (c) charm from 1 to 5 against the anchors; (d) the one change that would help it most. Then the three most
important fixes overall. Reply ONLY with JSON: {"units": {"<id>": {"broken": "none or description", "fits": "yes/no + why", "charm": 3,
"change": "..."}, ...}, "topFixes": ["...", "...", "..."]}"

## Not built yet
Odd-one-out (does a faction hang together), team-at-distance by a judge, and real clipping detection (parts passing through the body). The craft
judge covers them until they are.

## Rules learned in the pilot (December 2026)
- Three judges is a small panel: one vote decides a 2-1. When a unit flips between rounds on a 2-1, rerun that test with three more judges before acting on it.
- "Better" and "role reads" are different questions: the pilot's yo-yo Glaive won "better" 3-0 and failed the role guess (1/3 on separate sheets; her yo-yo read as a bomb or a hand mirror). Both gates must pass. Round 5 gave her a big toothed steel pinwheel with spares on her back: role 3/3, cut-outs 3/3, better than round 4 3-0.
- In a pairs sheet, only the changed units count. Unchanged units shown as filler come out as coin flips (round 5: four of five "failed"; the Chronomancer even lost to itself 1-2 with margin 3, because before the reseed fix its pose depended on the units drawn before it). Never act on a pairs result for a unit whose code did not change.
- Judges on one shared sheet answer alike: the first role run gave every unit 3/3 or 0/3, and failed the Squire 0/3; on separate sheets he passed 2/3. Always one sheet per judge.
- Calibration on the pilot: role guess passes 9/10 of the round-4 wood units (10/10, all 3/3, after the round-5 Glaive) against 5/10 of the game's current versions (shared-sheet run); cut-outs 10/10.
- Before a judge's note goes to a designer, check it against the designer brief's forbidden list. Notes such as "give the knight a closed helmet and a sword" or "bigger rider with raised lances" pull a design back toward the old look.
- Designers work clean-room: they never see `reference/`, the loop's cards, or renders made without `?art=`. Judges here never need them either.
- Judges grade the pre-loop and current builds the same way every time (the pilot's control pairs went 15/15): the panel is not voting at random, but that is all the control shows.
