# Balance: outstanding work

Open items after the December 2026 rebalance (as of 2026-12-13). Everything else from that work is committed. The balance scripts are in `loop/scripts/balance/`: `score.mjs`, `fit.mjs`, `apply.mjs`, `breakeven.mjs`, `summon-share.mjs`, `scenarios.mjs` and `stage-difficulty.mjs`.

Margins below come from spend-matched fights against the eight reference units (`score.mjs`). Ordinary units are fitted to 0 and heroes, bosses and giants to +0.2. "Solo" means an army of only that unit; "front line" means both sides also field 7 hoplites (`--escort ancient.hoplite:7`).

## Campaign

1. **Stage winnability: done (2026-12-17).** On the user's rule (2026-12-16), every stage gives at least 10% over what the best army found needs to barely win, and budgets only go up. `stage-budget.mjs` fights every allowed type alone, the four best paired and the best placed from the back, at the budget less 10% and then up a ladder of budgets, and takes a step as won when the best army's mean over repeat seeds is above 0 (3 seeds; 6 for the stages that failed the recheck). Fantasy Good and Evil now allow their faction plus every secret unit, and all 12 of their stages win as they are. 59 of 70 stages, `pirate.x_marks_the_spot` among them, needed no change. 11 were raised (each with a `// was` comment in its stage file): `dynasty.viking_army` 6000→6600, `introduction.basic_formation` 2100→2350, `introduction.ice_archers_only_almost` 3500→4050, `pirate.you_won_t_make_us_walk_the_plank` 3100→3450, `pirate.a_small_tribe` 2900→6800, `renaissance.renaissance_vs_farmer_1` 500→750, `renaissance.renaissance_vs_dynasty_3` 3650→6700, `spooky.breakout` 4500→5750, `spooky.plunder` 8000→8800, `wild_west.laughing_knights` 2800→3700, `wild_west.spooky_army` 7200→10900. Results in `output/balance/budget30/` and `budget31/`.
1b. **Refit after the kit audit: done (2026-12-19).** 28 units refitted and 26 stages searched again; 7 budgets raised. Details in `docs/kit-audit.md` (Refit).
1c. **Recheck after melee was mended on raised ground: done (2026-12-20).** All 70 stages checked again; 10 budgets raised, three from the mend and six from drift since the refit, `spooky.breakout` both. Details in `docs/kit-audit.md` (Melee on raised ground).
1d. **The second level is easier for a beginner (2026-12-24).** The first campaign's second level went from 1,800 to 2,700: with the plain armies a newcomer would set down, none of seven won at 1,800 and three of seven at 2,700. The other levels keep their budgets.
2. **`pirate.x_marks_the_spot` budget:** settled by item 1; 25 Bards win at 1545 (its 1700 less 10%), so it keeps 1700.

## Units

3. **Kit work for 9 units: done (2026-12-17, 04829e22).** Bomb on a Stick, Mad Mechanic, Ullr, Chu Ko Nu, Barrel Roller, Swordcaster, Ice Mage, Hwacha and Halfling had their kits fixed and were fitted to 0; a 3-seed rescore puts all nine within ±0.04.
3b. **Cavalry refitted (2026-12-23).** He can be knocked off his horse at last, as the rule of 2026-12-18 meant, and no longer topples and is back in the saddle at once; health and damage x0.7 keep him worth 1800. The five stages whose enemies ride were fought again with their best armies at the budget less 10%, and no budget moves: four are won clearly, and `dynasty.viking_army`, which has no Cavalry, is as close as it was (over 8 seeds 30 Monks come out the same before and after, -0.02; the 15 Monks and 27 Samurai its budget was set by, +0.02). Details in `docs/kit-audit.md` (Unhorsing).
4. **Supports, auras and summoners: priced (2026-12-16, 8bf74912)** by `support-score.mjs` and `support-price.mjs`, added to an army; the Cheerleader heals six times slower. Units: Cheerleader, Healer, Banner Bearer, Flag Bearer, Present Elf, Clams, Scarecrow.
5. **Dark Puppetmaster.** Slower summoning in exchange for a sturdier body was offered. Not decided.
6. **Loose ends:**
   - The Super Peasant dropped from +0.21 to +0.06 solo after giant poise; the cause is unexplained.
   - The Skeleton Giant scores −0.15 behind a front line (+0.21 solo).
   - The Quick Draw, Dynamite Thrower and Bomb Cannon are weak solo but fine behind a front line (accepted).
   - Seen while making the ready-made battles (2026-12-24), nothing changed: one Wheelbarrow (1,000) with a few farmers beat 22 Skeleton Warriors, 7 archers and a Reaper (5,520 together) every time; one Reaper wiped out a farm army without a Wheelbarrow; a lone Zeus always lost to a Jarl.

## Tests and tooling

7. **8 scenarios failing before the rebalance:** `health_bar_partial_damage_clubber`, `crowd_topple_mammoth_pressure`, `battlefeel_impact_projectile_direct_arrow`, `battlefeel_impact_projectile_splash_legacy_tank_shell`, `composite_mounts`, `boss_monkey_king_clones`, `boss_pirate_queen_duel`, `physics_mammoth_shove_line`.
8. **3 scenarios fail only on production builds** and pass on the dev server: `crowd_topple_clubber_vs_protector`, `battlefeel_shield_wall_vs_light_swarm`, `physics_crowd_separation`. They miss by small amounts, so a production build behaves slightly differently somewhere.
9. **The dev server can serve stale unit stats.** After `apply.mjs` rewrote `rosterManifest.ts`, a long-running dev server kept serving the old file. `loop/scripts/physics-4e/campaign-flip.mjs` always runs against `localhost:5173`, so it silently tested old numbers. Until the cause is found, check the served file before a campaign run, for example `curl -s http://localhost:5173/MOVBattle/src/data/rosterManifest.ts | grep <a changed value>`, and restart the server if it's stale. Note also that campaign-flip is a placement smoke test, not a difficulty check: it fields the three cheapest allowed units capped at 1200 spend. Use `stage-difficulty.mjs` for difficulty.
