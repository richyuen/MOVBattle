# Physics port: the topple and downed states (phase 4d)

The list asked for by [physics-plan.md 4d](physics-plan.md#4d-port-the-scripted-behaviours), taken on 2026-12-08 from `web/src` with the regex
`isToppled|isDowned|holdUpright|wallBraced|applyBlastLaunch|staggerFromBlow|hangAt|_enterTopple|\.sprawl|isRecovering` (131 lines), plus the
definitions of those members in `runtimeUnit.ts`. What already runs under `?physics=full` is in [physics-phase4.md](physics-phase4.md) 4a-4c.

Outcomes:
- **keep**: stays a scripted override that freezes or holds the body (the glue hold, `hangAt`).
- **physics**: becomes an impulse into the balance offset / ragdoll (blast sprawl, headbutt dive, scythe fling, bo shove, every blow or blast launch).
- **constraint**: becomes joint stiffness plus links between neighbours (the shield-wall brace, `wallBraced`).
- **read**: only reads a state to decide AI, targeting or animation. Needs no port beyond reading whatever toppled / downed / recovering state
  the physics gives (the getters keep their names; their source changes).

"comment" in the Note marks a hit in a doc comment, not code; it takes the outcome of the code it describes.

## web/src/units/runtimeUnit.ts

| Line | Member | What it does (one short clause) | Outcome | Note |
|---|---|---|---|---|
| 245 | hangAt | `_hungUntil` field, the hang's clock | keep | comment |
| 417 | isDowned | `downedBlockActive`: downed and grounded | read | |
| 422 | isDowned | getter definition: between the topple and downed clocks, on the ground | physics | the clock becomes the ragdoll's "lying" (pelvis low and still); see open question 1 |
| 428 | isToppled | `battleFeelState` reports "toppled" | read | |
| 429 | isDowned | `battleFeelState` reports "downed" | read | |
| 430 | isRecovering | `battleFeelState` reports "recovering" | read | |
| 436 | isToppled | `balanceState` reports "toppled" | read | |
| 437 | isDowned | `balanceState` reports "downed" | read | |
| 438 | isRecovering | `balanceState` reports "recovering" | read | |
| 449 | isToppled | getter definition: before `_toppledUntil` | physics | the clock becomes the balance fall in progress; open question 1 |
| 450 | hangAt | `isHung` getter's doc | keep | comment |
| 453 | isToppled, isDowned | `isLimp`: drawn limp when fallen, blasted or hung | read | ragdolls.ts reads it to tie the doll |
| 454 | isRecovering | getter definition: between the downed and recovering clocks | physics | the clock becomes "standing again"; open question 1 |
| 459 | isDowned | `collisionBodyRadius` shrinks for a downed man | read | under `full` the crowd uses part capsules (4a) |
| 727 | isToppled, isDowned | `readyBlow` aims a press blow only at a standing man | read | |
| 749 | staggerFromBlow | definition: heavy blow throws him back off his feet (BLOW_THROW) | physics | an impulse into balance/ragdoll; its own clock `_blowStagger` is open question 3 |
| 751 | isToppled, isDowned | `staggerFromBlow` guard: no throw if fallen, dead, vehicle or anchored | physics | the anchored-actor and vehicle immunity stays scripted |
| 800 | wallBraced | field: held on his slot in a shield wall | constraint | |
| 839 | hangAt | definition: pins him at a point, no fall, limp | keep | Reaper tendril, lasso, balloon, glue |
| 856 | holdUpright | definition: clears every topple clock and the lean | keep | only the Ballooner glue calls it |
| 1027 | applyBlastLaunch | definition: blast throw with per-body spread, then topple | physics | anchored, steadfast and vehicle early returns stay scripted |
| 1063 | _enterTopple | blast launch starts the launched topple | physics | blast sprawl |
| 1408 | isToppled, isDowned | `animator.setLimp` each frame | read | |
| 1466 | isToppled, isDowned, isRecovering | lean and direction reset once he stands steady | read | |
| 1842 | isDowned | scripted fall pose for toppled or downed | physics | the ragdoll draws the fall |
| 1846 | isDowned | settle speed of the scripted fall pose | physics | as 1842 |
| 1847 | isDowned | lean angle of the scripted fall pose | physics | as 1842 |
| 1945 | wallBraced | crowd push does not topple a braced (or steadfast) man | constraint | steadfast (Void Monarch demon) stays a keep |
| 1948-1949 | _enterTopple | stance balance launches or topples him | physics | already under `full` (4b); the clocks it sets remain |
| 1953 | _enterTopple | accumulator launch topple | physics | the `off`/no-stance path; `full` uses 1948 |
| 1957 | _enterTopple | accumulator topple | physics | as 1953 |
| 1981 | wallBraced, isToppled, isDowned | shadow log counts only free men | read | |
| 2000 | isToppled, isDowned | `headbuttSprawl` guard | physics | headbutt dive |
| 2001 | _enterTopple | headbutter's forward sprawl after his ram | physics | headbutt dive; it then writes the clocks by hand (open question 3) |
| 2008 | _enterTopple | definition: sets the three clocks, the carry velocity, the roll | physics | the core: becomes the impulse and the ragdoll's fall |
| 2055 | isDowned | no attack interrupt while downed | read | |
| 2212 | isToppled, isDowned | Teacher parry only on his feet | read | |
| 2245 | isToppled, isDowned | ice slam counted only on his feet | read | |
| 2283 | isToppled, isDowned | jade sweep counted only on his feet | read | |
| 2328 | isToppled, isDowned | Teacher parry hand released when fallen | read | |
| 2796 | isToppled, isDowned | ice throw arm pose only on his feet | read | |
| 2843 | isToppled, isDowned | Vlad's log carry pose only on his feet | read | |
| 2878 | isToppled, isDowned | curse cast pose only on his feet | read | |
| 2891 | isToppled, isDowned | cheer pose only on his feet | read | |
| 3332 | isDowned | overhead present hold dropped when downed | read | |
| 3349 | isToppled, isDowned | mace spinner whirls only on his feet | read | |

## web/src/combat/simulationSystem.ts

| Line | Member | What it does (one short clause) | Outcome | Note |
|---|---|---|---|---|
| 114 | applyBlastLaunch | Blunderbuss recoil spec | physics | comment |
| 135 | holdUpright | Ballooner glue spec (GLUE_HOLD) | keep | comment; glue hold |
| 150 | applyBlastLaunch | Blunderbuss blast spec | physics | comment |
| 255 | applyBlastLaunch | musket ball throws its man (GUN_FLING) | physics | comment |
| 262 | applyBlastLaunch | harvester scythe sweep spec | physics | comment; scythe fling |
| 451 | applyBlastLaunch | mammoth trample spec | physics | comment |
| 655 | .sprawl | headbutt `.sprawlDelay` spec | physics | comment; headbutt dive |
| 774 | applyBlastLaunch | Sensei tempest spec | physics | comment |
| 858 | staggerFromBlow | dwelling blow throws after BLOW_DWELL | physics | comment |
| 1424 | hangAt | Ballooner lift pins the glued man under him | keep | glue hold |
| 1426 | holdUpright | Ballooner kept on his feet during the lift | keep | glue hold |
| 1427 | holdUpright | glued man kept on his feet during the lift | keep | glue hold |
| 1616 | applyBlastLaunch | Shouter's shout spec | physics | comment |
| 1636 | applyBlastLaunch | Shout blasts men along its line | physics | size `resist` scaling stays |
| 1833 | applyBlastLaunch | thrown safe's landing blasts men out | physics | |
| 1960 | hangAt | lasso drags the caught man behind the rider | keep | scripted haul |
| 2044 | isToppled, isDowned | Vlad impale only from a standing Vlad | read | |
| 2063 | applyBlastLaunch | Vlad impale line throws men | physics | vehicle guard stays |
| 2079 | isToppled, isDowned | Blackbeard barrage only from a standing man | read | |
| 2167 | applyBlastLaunch | jade tornado pulls men in and up | physics | vehicle guard stays |
| 2189 | applyBlastLaunch | Solar maelstrom blast out | physics | vehicle guard stays |
| 2213 | applyBlastLaunch | maelstrom pulls men inward | physics | vehicle guard stays |
| 2236 | applyBlastLaunch | Banshee scream blows men away | physics | vehicle guard stays |
| 2304 | hangAt | Reaper impale holds the man on the spear | keep | |
| 2862 | isToppled, isDowned | pirate kick only from a man on his feet | read | |
| 3360 | applyBlastLaunch | Death Bringer's charge cut shoves a man aside | physics | |
| 3416 | applyBlastLaunch | cavalry wave flings men out | physics | |
| 3440 | applyBlastLaunch | trample charge flings men aside | physics | mammoth and other chargers |
| 3638 | wallBraced | shield-wall design doc: braced men don't topple | constraint | comment |
| 3645 | wallBraced | every man unbraced at the step's start | constraint | |
| 3648 | isToppled, isDowned | a fallen or thrown man drops out of his wall | constraint | the link breaks when he falls |
| 3649 | wallBraced | a man on his slot is braced | constraint | shield-wall brace |
| 3671 | isToppled, isDowned | `_allyBetween` ignores fallen allies | read | |
| 3682 | wallBraced | front rank collected from braced men | constraint | rank keeping follows the wall link |
| 3684 | wallBraced | rear ranks kept deep only while braced | constraint | as 3682 |
| 3703 | isToppled, isDowned | standing non-wall allies queue behind the wall | read | |
| 3736 | isToppled, isDowned | `_carriesWallShield` only for a standing man | read | |
| 3830 | isToppled, isDowned | crowd avoidance steps round fallen bodies | read | |
| 4138 | applyBlastLaunch | dark grab kills and flings the man | physics | lethal; the corpse is a ragdoll |
| 4355 | applyBlastLaunch | Super Peasant slam launches victims | physics | `replaceVelocity` |
| 4463 | applyBlastLaunch | musket ball flings a surviving man | physics | |
| 4637 | isToppled, isDowned | Fencer/Jester dodge only on his feet | read | |
| 4668 | isToppled, isDowned | first lunge only on his feet | read | |
| 4779 | isToppled, isDowned | Samurai block only on his feet | read | |
| 4809 | isToppled, isDowned | Sensei tempest fires only on his feet | read | |
| 4823 | applyBlastLaunch | Sensei tempest blows men out | physics | size `resist` scaling stays |
| 4834 | isToppled, isDowned | Void Cultist implosion only on his feet | read | |
| 4870 | isToppled, isDowned | Necromancer gravestones only on his feet | read | |
| 4898 | applyBlastLaunch | gravestone wall pushes men away | physics | vehicle guard stays |
| 4909 | isToppled, isDowned | Exiled Sentinel catch only on his feet | read | |
| 4936 | isToppled, isDowned | Painter/Quick Draw/Death Bringer dodge only on his feet | read | |
| 4965 | isToppled, isDowned | Void Monarch dodge only on his feet | read | |
| 5132 | hangAt | Ballooner grab pins the glued man | keep | glue hold |
| 5133 | holdUpright | Ballooner kept on his feet at the grab | keep | glue hold |
| 5134 | holdUpright | glued man kept on his feet at the grab | keep | glue hold |
| 5154 | applyBlastLaunch | scythe sweep throws a man across the cut | physics | scythe fling |
| 5163 | applyBlastLaunch | bo staff shove | physics | bo shove |
| 5173 | staggerFromBlow | heavy blow struck at once throws him back | physics | push already scaled by 4c's blunt push under `full` |
| 5186 | applyBlastLaunch | Tree Giant flings his man | physics | `replaceVelocity` |
| 5267 | isToppled, isDowned | a pending blow is dropped if the striker fell | read | |
| 5281 | staggerFromBlow | dwelled blow's throw lands | physics | as 5173 |
| 5302 | isToppled, isDowned | a pending throw is dropped if the thrower fell | read | |
| 5607 | applyBlastLaunch | Blunderbuss shot flings its man | physics | |
| 5613 | applyBlastLaunch | Blunderbuss recoil throws the shooter | physics | |
| 6003 | isToppled, isDowned | a kick is cancelled if the kicker fell | read | |
| 6013 | applyBlastLaunch | kick boots the man off his feet | physics | |
| 6044 | applyBlastLaunch | Dragon pistol hurls the man | physics | |
| 6086 | .sprawl | `sprawlAt` reached: headbutter goes down | physics | headbutt dive |
| 6087 | .sprawl | `sprawlAt` cleared | physics | headbutt dive |
| 6106 | applyBlastLaunch | butt/ram blow flings men round its point | physics | |
| 6124 | .sprawl | headbutter's sprawl scheduled after the blow | physics | headbutt dive |
| 6181 | applyBlastLaunch | hurled longship flings men | physics | |
| 6247 | applyBlastLaunch | harpoon reel-in hauls the man toward the shooter | keep | aimed to land a set distance short of the shooter: an impulse would miss the mark (decided 2026-12-08) |

## web/src/combat/projectileSystem.ts

| Line | Member | What it does (one short clause) | Outcome | Note |
|---|---|---|---|---|
| 176 | staggerFromBlow | thrown spear spec (LAUNCH.throw) | physics | comment |
| 329 | applyBlastLaunch | Bone Mage spike loft spec | physics | comment |
| 1187 | applyBlastLaunch | Artemis line shot launches men on its line | physics | `replaceVelocity` |
| 1260 | staggerFromBlow | thrown spear throws the man it sticks in | physics | |
| 1355 | applyBlastLaunch | spike row lofts men | physics | |
| 1368 | applyBlastLaunch | spirit fire knocks men up | physics | |
| 1392 | applyBlastLaunch | explosion flings bodies out | physics | blast sprawl |

## Other files

| File | Line | Member | What it does (one short clause) | Outcome | Note |
|---|---|---|---|---|---|
| main.ts | 2265 | applyBlastLaunch | scenario action `sprawl-root-unit` | physics | follows whatever the launch becomes |
| physics/hits.ts | 166 | isDowned | `isLow`: a missile or swing passes over a downed man | read | could read the doll's pose instead |
| physics/ragdolls.ts | 193 | isRecovering | a recovering man's doll is told to "rise" | read | |
| testing/scenarios.ts | 67 | applyBlastLaunch | `sprawl-root-unit` action doc | physics | comment |

## Summary

| Outcome | Rows | Of them comments |
|---|---|---|
| keep | 14 | 3 |
| physics | 63 | 12 |
| constraint | 8 | 1 |
| read | 45 | 0 |
| **total** | **130** | **16** |

130 rows cover all 131 regex lines (runtimeUnit 1948-1949 share a row). The member definitions (`isDowned` 422, `isToppled` 449,
`isRecovering` 454, `staggerFromBlow` 749, `hangAt` 839, `holdUpright` 856, `applyBlastLaunch` 1027, `_enterTopple` 2008, `wallBraced` 800)
are among those lines.

## Where each outcome stands (2026-12-09)

The table above is the list as taken; line numbers are as of 2026-12-08. Notes for each step are in [physics-phase4.md](physics-phase4.md).

| Rows | Outcome | Status |
|---|---|---|
| constraint: the brace (runtimeUnit 800, 1945; sim 3645, 3648, 3649, 3682, 3684) | constraint | **Done under `full`.** Braced men are linked to their neighbours and share a crowd push (`_linkShieldWalls`, `wallLinks`); a fallen or thrown man's links break. Slot snap and rank keeping stay scripted (open question 5) |
| launches: every `applyBlastLaunch` and `staggerFromBlow` row, runtimeUnit 1063 | physics | **Closed, stay as they are.** A launch is already an impulse (a velocity and a lift); the stance changed nothing (below). The fall that follows is the free body's under `full` |
| headbutt dive: runtimeUnit 2000, 2001; sim 6086, 6087, 6124 | physics | **Closed, stay as they are.** Already an impulse; the topple clock already agrees with the body; the hand-written clocks are the dive's shortest times |
| the fall: runtimeUnit 2008 | physics | **Done under `full`** in part: the fall is the free ragdoll's and moves the man (4d slice 1). The clocks it sets remain, as limits the body can lengthen (slice 2) |
| the scripted fall pose: runtimeUnit 1842, 1846, 1847 | physics | **Done under `ragdoll` and `full`:** the ragdoll's pose is drawn over it. The scripted pose still runs beneath, where the battle's hits read it |
| stance and accumulator topples: runtimeUnit 1948-1957 | physics | **Done under `full`** (4b); 1953 and 1957 are the `off` path |
| the getters: runtimeUnit 422, 449, 454 | physics | **Stay on the clocks, moved by the body** (slice 2). Read straight from the body: measured, not built (an early rise broke `hits_arrow_over_downed_unit`) |
| read | read | **Nothing to port:** they read the getters, which keep their names |
| keep | keep | **Unchanged** |

The clock writes the regex missed (open question 3), as rows of their own:

| Where | Member | What it does | Outcome | Note |
|---|---|---|---|---|
| runtimeUnit `standFirm` | `_toppledUntil`, `_downedUntil`, `_recoveringUntil` | the Void Monarch's demon form ends a fall and floats upright | keep | Custom faction; steadfast stays scripted |
| runtimeUnit `headbuttSprawl` | the same three clocks | the dive's short down beat | physics: closed | as the headbutt dive above |
| runtimeUnit `staggerFromBlow` | `_blowStagger`, `isBlowThrown` | the heavy blow's off-his-feet stagger; his wall lets go of him meanwhile | keep | the throw is already an impulse; its clock is the stagger's hold, not a fall |

## Open questions

1. **The getters themselves** (`isToppled` 449, `isDowned` 422, `isRecovering` 454) are marked physics: their source changes from clocks to
   the balance fall and the ragdoll (lying, standing again). Every "read" row depends on that. 4b held this back until the free-body world is
   shown deterministic under load; until then they stay clocks and the read rows need nothing.
2. **holdUpright is only the glue.** The brief expected it for linked riders, the colossus and anchored actors. In the code only the
   Ballooner glue calls it (sim 1426/1427, 5133/5134). The rider/anchored immunity lives in other guards (`_isAnchoredActor` in
   `applyBlastLaunch` and `staggerFromBlow`, `linkedParent` filters in the callers), which are not in the regex.
3. **Clock writes the regex misses.** `standFirm` (runtimeUnit 806) and `headbuttSprawl` (2003-2005) write `_toppledUntil`, `_downedUntil`,
   `_recoveringUntil` directly; the blow throw (`staggerFromBlow`) has its own off-his-feet clock (`_blowStagger`, `isBlowThrown`), read by
   the shield wall (sim 3648) and `readyBlow` (727). `physicsState`, `isLimp`, `balanceState` and `battleFeelState` read the states
   indirectly. These need rows of their own once the getters change.
4. **Aimed launches.** The harpoon reel-in (sim 6247) picks its speed so the man lands a set distance short of the shooter, and the lasso
   (1960) drags him on a path. A free impulse won't land on the mark. Decided 2026-12-08: both keep (a scripted haul that holds the body).
5. **Wall rank keeping** (sim 3682/3684) reads `wallBraced` to decide who is in the front rank. If the brace becomes links between
   neighbours, it should read the links; whether the slot snap itself stays scripted is not settled. Settled 2026-12-09: the slot snap stays
   scripted (it holds the wall's formation and look), and rank keeping keeps reading `wallBraced`, which under `full` is the same men as
   those linked ([physics-phase4.md](physics-phase4.md), the shield wall as links).
6. **Shadow and accumulator rows** (runtimeUnit 1953, 1957, 1981) only matter off `full`. Marked by what they do; under `full` they may
   simply be dead paths.

## First port tried: blasts weighed by the stance (2026-12-08, not kept)

The "physics" rows for launches were tried first: under `full`, a blast on a living man became a push into his balance as big as a crowd
shove of the throw's momentum, and his stance (phase 4b) decided whether it threw him, toppled him or left him standing. Measured in
shadow (seeded, 24 blast units of eight kinds against 60 men, 15 s, `blast-shadow.mjs`):
- **By the horizontal push alone, almost no blast throws a man:** of 58 weighed, 1 would launch, 15 topple, 42 leave him standing. The
  throws are only 0.5–5 m/s sideways (0.2–2.1 in pressure, against launch thresholds the stance scales to 0.7–2.45).
- **But every blast lifts him 3.2–11 m/s,** enough to take his feet a good half metre off the ground. A man whose feet leave the ground has
  no stance to keep, so physics throws him, which is what the script already does.
- **The heavy blow's throw** (`staggerFromBlow`) is the same: its lift is never under `BLOW_THROW_LIFT_MIN`, 5 m/s.

So a blast launch and a blow throw already are impulses (a velocity and a lift), and the topple they force is the one physics gives. The
stance check changed nothing that should change, and was taken out. Those rows stay as they are. What is still scripted in them is
the clocks that follow (toppled, downed, recovering), which wait on open question 1: the getters read from the free-body world.
