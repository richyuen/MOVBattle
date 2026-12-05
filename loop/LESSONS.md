# Lessons (loop v12): facts about the redesign pipeline that outlive one unit

Read at step 1; merge near cap. Earlier loops' lessons (renderer, capture): loop/archive/v11/LESSONS.md (never read in v12).

## Judging (from the pilot, December 2026; the full list is in loop/redesign/CRITIC.md)
- One sheet per judge, shuffled on its own: judges on a shared sheet answered alike, so 2 of 3 was one vote.
- Pairs score only units whose code changed: unchanged filler pairs come out as coin flips.
- "Better" and "role reads" are different questions: a unit can win its pair 3-0 and fail the role guess (the pilot's yo-yo Glaive).
- Three judges is a small panel: a unit that flips on a 2-1 between iterations is judged again with three fresh judges before acting on it.

## Renders and scripts
- 662: design-checks now measures every linked actor of a unit (a mount and its rider, a safe and its carriers); before it saw only the spawned one (the raptor rider's cockerel was missing from budget, team and cut-out).
- design-shots reseeds Math.random before every spawn: a unit's pose no longer depends on the units drawn before it (pilot round 5 had a
  Chronomancer that lost to itself because the Glaive before it drew a different number of randoms).
- design-shots skips units the style does not draw unless `--all`: designer renders never show the old look.
- design-shots and design-checks take ids comma-separated (`a,b,c`): space-separated ids render the first only (630's before shots, redone from a BASE worktree since the designers were already writing).
- design-shots framed a unit by its whole box: an aura ring on the ground or a pike held level made the old flag bearer, banner bearer and pike specks, flattering the new versions' pairs (651); 652.0 skips ground decals and counts width up to twice the height.
- Designers share the worker's scratchpad: a 654 designer spliced an old design fragment (mid.ts) left there into a unit file. Keep no design code in the scratchpad; delete fragments when done.
- A long level body (a beast, a log) is seen end-on in the front shot the judges see first: the 658 raptor's brass snout boss over upright legs read as a man hugging a drum. A beast must read head-on and in 3/4 too; tell its designer.
- `design-sheets.mjs cutouts` needs `--shots` as well as `--checks` (the colour figures come from the shots); without it it crashes on path.join (629).
- Judges sometimes reply JSON with a brace missing: fix the bracket only, never a pick (629 pairs-3).
- A design can't redraw what the game draws in flight: the catapult's missile and its landing ball are kit work (629.0: smooth pale stone under `?art`).
- A designer that redirects to `NUL` on Windows leaves a file named NUL in the repo root: step 4's status check removes it.

## Designers
- Machines: pair judges lean to the old one when the new toy hides the working part (628: the spoon catapult passed role 3/3 but lost 1-2, "throwing arm hard to see"; three more judges gave it 3-0, so 4 of 6 kept it). Brief a machine to show its mechanism from the front three-quarter view.
- A single 1-2 on pairs is one vote: the 628 catapult flipped to 4 of 6 with three more judges (ITERATE step 7's 2-1 rule).
- Crewed vehicles: a linked crewman (linkedActorPresets) spawns under the vehicle's own id on a humanoid rig, so its design builds twice; ctx.crew (631.0 kit) says which. Brief the designer to draw both and to move the launch sockets (hwacha_muzzle_*) onto the new mouths.
- Vehicle rigs: the humanoid-named joints sit at one point and wobble with the idle animation; build on the vehicle's own named nodes under ctx.body.root (628 catapult: catapult_rig, catapult_arm_pivot).
- Measure each hand: the 629 king's fist had +Y down and +Z back up the forearm, so a prop laid along +Z hid behind the body; the designer stood the sword along -Y.
- Craft notes often ask for a forbidden piece (628: a hood for the archer, a bucket visor for the knight): the step 3 check is needed every time.
- A note telling the designer to "make it read as X" works when X is the role line itself (the Glaive fix: role guess 1/3 to 3/3 in one round).
- Brief the designer with the role line from roles.json verbatim: pilot round 2 said "long-hafted blade" while the judges were asked "throws a spinning blade".
- The detached check passes a prop that overlaps the forearm but misses the hand (637 minotaur gloves hung mid-forearm, bare fists past them): render the fists close.
- A reverted try whose idea judges liked can win on attempt 2 by keeping the idea and fixing only the named flaw (642 fencer: needle blade 3 of 6, broad shears blade raised side-on 3-0).
- A gun the game aims points its node back and down in idle, so a rifle built on it floats with empty hands (649 deadeye, 0-3); built on the torso along the firing line with both fists on it, attempt 2 won 3-0 (650).
- A unit the user reopens from a finished batch is judged on its own batch's sheets (644 zeus: one 14-unit shots/checks run, separate aroles/acutouts); roles.json decoys are batch-specific, so swap in non-clashing ones for those sheets and restore the file.
- A weapon the game animates on its own node (the cavalry lance: lowered at idle, level in a charge) belongs on that node, not the fist: 667 fixed it to the fist and it ran through the horse (0-3); 670 built it on the lance node and won 3-0.
- Setting any `proportions` in a unit file replaces the game's own size: a giant shrank to 1.4 m (672 samurai_giant set none), blackbeard had to restate scale 1.95. Tell designers of scaled units.
