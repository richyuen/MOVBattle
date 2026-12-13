# Balance: outstanding work

Open items after the December 2026 rebalance (as of 2026-12-13). Everything else from that work is committed. The balance scripts are in `loop/scripts/balance/`: `score.mjs`, `fit.mjs`, `apply.mjs`, `breakeven.mjs`, `summon-share.mjs`, `scenarios.mjs` and `stage-difficulty.mjs`.

Margins below come from spend-matched fights against the eight reference units (`score.mjs`). Ordinary units are fitted to 0 and heroes, bosses and giants to +0.2. "Solo" means an army of only that unit; "front line" means both sides also field 7 hoplites (`--escort ancient.hoplite:7`).

## Campaign

1. **Stage winnability is unproven for 33 of 70 stages.** Nothing ever checked that a player can win each stage in our simulation. `stage-difficulty.mjs` fights each stage with single-type armies bought with the stage's budget (the eight references, or the stage's allowed units). They win 37 stages, and none was lost to the rebalance (34 before, 37 after). Of the 33 unproven stages:
   - **10 are locked to one unit and lose badly (−0.58 to −1.00).** All of Fantasy Good allows only `secret.solar_architect` and all of Fantasy Evil only `secret.infernal_whip`. These are the likeliest to be truly unwinnable. The fix is a wider allowed unit list or a bigger budget.
   - **4 are close:** `pirate.you_won_t_make_us_walk_the_plank` (−0.08), `wild_west.spooky_army` (−0.10), `wild_west.lone_ranger_and_his_friends` (−0.26), `wild_west.shogun_s_samurai` (−0.29).
   - **19 are clearly lost with what was tried.** Most allow every unit, and only the eight references were tried.
   - **Proposed next step:** a winnability search on the 33 stages. It would try every allowed unit type, two-type mixes of the best ones (for example a front line plus a ranged back line), and a few formations.
2. **`pirate.x_marks_the_spot` budget.** Its enemy is 22 Flintlocks, and the weak-unit pass roughly doubled the Flintlock's health. Winning army types dropped from 6 of 8 to 2 of 8, though the stage is still winnable. Raising its budget from 1700 to about 2200 would restore it. Not decided.

## Units

3. **Kit work for 9 units** that health and damage changes alone can't make break even: Bomb on a Stick, Mad Mechanic, Ullr, Chu Ko Nu, Barrel Roller, Swordcaster, Ice Mage, Hwacha, Halfling.
4. **Supports, auras and summoners** need their own measure, because the scoring only counts fighting strength: Cheerleader, Healer, Banner Bearer, Flag Bearer, Present Elf, Clams, Scarecrow.
5. **Dark Puppetmaster.** Slower summoning in exchange for a sturdier body was offered. Not decided.
6. **Loose ends:**
   - The Super Peasant dropped from +0.21 to +0.06 solo after giant poise; the cause is unexplained.
   - The Skeleton Giant scores −0.15 behind a front line (+0.21 solo).
   - The Quick Draw, Dynamite Thrower and Bomb Cannon are weak solo but fine behind a front line (accepted).

## Tests and tooling

7. **8 scenarios failing before the rebalance:** `health_bar_partial_damage_clubber`, `crowd_topple_mammoth_pressure`, `battlefeel_impact_projectile_direct_arrow`, `battlefeel_impact_projectile_splash_legacy_tank_shell`, `composite_mounts`, `boss_monkey_king_clones`, `boss_pirate_queen_duel`, `physics_mammoth_shove_line`.
8. **3 scenarios fail only on production builds** and pass on the dev server: `crowd_topple_clubber_vs_protector`, `battlefeel_shield_wall_vs_light_swarm`, `physics_crowd_separation`. They miss by small amounts, so a production build behaves slightly differently somewhere.
9. **The dev server can serve stale unit stats.** After `apply.mjs` rewrote `rosterManifest.ts`, a long-running dev server kept serving the old file. `loop/scripts/physics-4e/campaign-flip.mjs` always runs against `localhost:5173`, so it silently tested old numbers. Until the cause is found, check the served file before a campaign run, for example `curl -s http://localhost:5173/MOVBattle/src/data/rosterManifest.ts | grep <a changed value>`, and restart the server if it's stale. Note also that campaign-flip is a placement smoke test, not a difficulty check: it fields the three cheapest allowed units capped at 1200 spend. Use `stage-difficulty.mjs` for difficulty.
