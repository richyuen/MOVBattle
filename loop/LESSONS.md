# Lessons (loop v13): facts about the map redesign pipeline that outlive one map

Read at step 1; merge near cap. The unit loop's lessons are archived in loop/archive/v12/LESSONS.md (never read in v13).

## Judging (carried over from v12; the full list is in loop/maps/CRITIC.md)
- One sheet per judge, shuffled on its own: judges on a shared sheet answered alike, so 2 of 3 was one vote.
- Pairs score only maps whose code changed: unchanged filler pairs come out as coin flips.
- Three judges is a small panel: a map that flips on a 2-1 is judged again with three fresh judges before acting on it.
- Judges sometimes reply JSON with a brace missing: fix the bracket only, never a pick.

## Renders and scripts (from the pilot, December 2026)
- Babylon names every new geometry with a random GUID (32 Math.random calls each): extra scenery shifted the battle's random numbers and
  changed its hit log. kit.ts swaps in its own generator while a design builds; designs use set.ts `hash` anyway.
- The battle check needs armies that meet: map-shots spawns them 3 m in from the inner edge of each team's zone nearest the middle and fights 15 s (at 6 s from the first zone, 10 of 29 maps landed no blow).
- map-shots renders from its own build snapshot and port: on the shared dev server, any source edit reloaded the page mid-run and killed it.
- A room or backdrop material lit by a PBR emissive paints over its vertex colours: the room wall uses an unlit StandardMaterial like the
  game's sky dome.
- turn() caps both ends of a profile: a hoop or band made with it lays a disc across whatever it rings (the pilot's tub hid its water).
  Use an open band (grid of two rings).

## Designers
- Ask for one comic toy idea per map that keeps the setting readable (castle play-set, washtub cove, pumpkin bench); the backdrop and
  workbench make "diorama" read at a glance.
- The user wants maps glossy and vivid, and liked the old Spooky 2 palette better than a muted plum one: night maps stay deep indigo with
  glowing accents. A saturated mid-blue ground fights the blue army: keep a night ground dark navy.
- Rails, kerbs and fences inside the walkable area are drawn through by units: keep them just outside it or knee-high.
- Three designers rendering at once made each map-shots run take ~10 min (674): designers iterate only 2-3 times. Keep the field's
  middle calm in value (no busy rake lines or dark decals) so both armies read: the craft judge flagged both on the tribal maps.
- The pink vertical line at a field's centre is the game's placement border guide (kit.ts keeps guides on purpose; the old look shows it
  too): not a bug. Placement zones often reach past an island's rim: a board, apron or skirt under the whole zone reads better (675).
- A big map seen whole from far up goes hazy: pair judges dropped a pastel version for the old one's crisp, contrasty terraces (676).
- Designers reading finished maps reuse their ideas (680's spooky_1 took medieval_2's chessmen): briefs list the toy ideas already taken.
- Designers drift a little off the clean-room read list (679 opened styles/wood.ts and hazards.ts): harmless glue so far; watch reports.
- Night floors in team colours cost legibility: legacy's navy skirt and spooky_1's navy checks hid the blue army; legacy went 2-1 before 3/3 (680).
- Old builders leave colliders far outside the playing area (fantasy_good: 8 at z +-96-101): designers skip those, or props land on the bench; coplanar floors z-fight (681).
- A tall wall beside the fight hides it from map-shots' battle and ground cameras (682 corridor's 7 m books): judges only saw the slot from above.
- Sampling ctx.height exactly on a sheet edge hits old builders' strict lane tests (z > a && z < b) and drew a 40 m fin (683 defend_the_castle): clamp samples a hair inside.
