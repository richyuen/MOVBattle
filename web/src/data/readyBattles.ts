// Battles laid out for whoever has none of his own yet: they stand on the page of battles under the ones the player keeps (ui/keptBattles.ts), and the first hints offer
// the first of them (ui/firstSteps.ts). Each is a fair fight, as far as the balance goes: `node loop/scripts/ready-battles.mjs` looks that everyone in them can stand
// where he is put and fights each some dozen times. Run it after changing a unit's strength or a map's ground.

import type { Battle } from "../core/battleCode";

/** A rank of one side: who, how many, how far from the middle of the field, how far apart, and how far up or down the field its middle is, m */
type Rank = [unit: string, count: number, back: number, gap: number, along?: number];

const lay = (map: string, name: string, red: Rank[], blue: Rank[]): Battle => ({
  map, name,
  men: [red, blue].flatMap((ranks, team) => ranks.flatMap(([id, count, back, gap, along = 0]) =>
    Array.from({ length: count }, (_, i) => ({ id, team, x: team === 0 ? -back : back, z: along + (i - (count - 1) / 2) * gap, yaw: NaN })))),
});

export const READY_BATTLES: Battle[] = [
  lay("sandbox.tribal", "Clubbers and a mammoth",
    [["tribal.clubber", 9, 9, 2], ["tribal.clubber", 9, 11.5, 2], ["tribal.spear_thrower", 6, 15, 2.6]],
    [["tribal.mammoth", 1, 12, 1]]),
  lay("map.pirate", "Boarding party",
    [["pirate.flintlock", 9, 9, 2.1], ["pirate.blunderbuss", 4, 6.5, 3.6], ["pirate.bomb_thrower", 1, 12, 1, 5], ["pirate.captain", 1, 12, 1]],
    [["viking.headbutter", 11, 7, 1.8], ["viking.brawler", 10, 9.5, 1.9], ["viking.ice_archer", 6, 12, 2.6]]),
  lay("map.medieval_2", "The king's guard and the shogun's",
    [["medieval.squire", 12, 9, 1.8], ["medieval.archer", 8, 13, 2.4], ["medieval.knight", 4, 7, 4], ["medieval.king", 1, 11, 1]],
    [["dynasty.samurai", 12, 9, 1.8], ["dynasty.firework_archer", 6, 14, 3], ["dynasty.ninja", 2, 7, 9], ["dynasty.monkey_king", 1, 11, 1]]),
  lay("map.wild_west", "Cowboys and raptors",
    [["wild_west.gunslinger", 2, 32, 4, -18], ["wild_west.gunslinger", 2, 32, 4, 18], ["wild_west.miner", 4, 28, 2.4, -18], ["wild_west.miner", 3, 28, 3, 18], ["wild_west.dynamite_thrower", 4, 35, 2.4, -18], ["wild_west.dynamite_thrower", 4, 35, 2.4, 18]],
    [["secret.raptor", 7, 28, 1.9, -18], ["secret.raptor", 7, 28, 1.7, 18.5]]),
  lay("map.farmer_1", "The harvest and the dead",
    [["farmer.farmer", 12, 8, 1.9], ["farmer.hay_baler", 5, 11, 3], ["farmer.harvester", 2, 6, 8], ["farmer.scarecrow", 3, 14, 6]],
    [["spooky.skeleton_warrior", 11, 8, 2], ["spooky.skeleton_warrior", 11, 10.5, 2], ["spooky.skeleton_archer", 7, 14, 3], ["spooky.vampire", 4, 6, 5]]),
  lay("map.hill", "Dragons on the hill",
    [["dynasty.dragon", 3, 8, 6], ["dynasty.hwacha", 1, 14, 1]],
    [["ancient.hoplite", 11, 8, 2.2], ["ancient.sarissa", 10, 11, 2.3], ["ancient.ballista", 2, 15, 9]]),
  lay("map.ancient_sandbox", "Zeus is angry",
    [["ancient.zeus", 1, 32, 1], ["ancient.hoplite", 7, 28.5, 2.2]],
    [["viking.berserker", 5, 28.5, 3], ["viking.jarl", 1, 32, 1]]),
  lay("map.renaissance", "Jousters and halberds",
    [["renaissance.jouster", 4, 23, 5, 12], ["renaissance.fencer", 5, 27, 3, 12]],
    [["renaissance.halberd", 8, 22, 2.4, 12], ["renaissance.musketeer", 3, 27, 5, 12]]),
];
