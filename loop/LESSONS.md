# Lessons (loop v12): facts about the redesign pipeline that outlive one unit

Read at step 1; merge near cap. Earlier loops' lessons (renderer, capture): loop/archive/v11/LESSONS.md (never read in v12).

## Judging (from the pilot, December 2026; the full list is in loop/redesign/CRITIC.md)
- One sheet per judge, shuffled on its own: judges on a shared sheet answered alike, so 2 of 3 was one vote.
- Pairs score only units whose code changed: unchanged filler pairs come out as coin flips.
- "Better" and "role reads" are different questions: a unit can win its pair 3-0 and fail the role guess (the pilot's yo-yo Glaive).
- Three judges is a small panel: a unit that flips on a 2-1 between iterations is judged again with three fresh judges before acting on it.

## Renders and scripts
- design-shots reseeds Math.random before every spawn: a unit's pose no longer depends on the units drawn before it (pilot round 5 had a
  Chronomancer that lost to itself because the Glaive before it drew a different number of randoms).
- design-shots skips units the style does not draw unless `--all`: designer renders never show the old look.
- A designer that redirects to `NUL` on Windows leaves a file named NUL in the repo root: step 4's status check removes it.

## Designers
- A note telling the designer to "make it read as X" works when X is the role line itself (the Glaive fix: role guess 1/3 to 3/3 in one round).
- Brief the designer with the role line from roles.json verbatim: pilot round 2 said "long-hafted blade" while the judges were asked "throws a spinning blade".
