// introduction campaign: curated TABS levels (loop v10 stages phase). Card per stage: loop/cards/stages/<id>.md.
// enemy: [unitId, x, z] for team 1 (the right half, facing -x). Map, budget and army counts are checked by loop/scripts/stages.mjs.
import type { TabsStageDef } from "./types";

export const STAGES: TabsStageDef[] = [
  {
    id: "introduction.clubs",
    title: "Clubs",
    tabsLevel: 1,
    mapId: "map.tribal_1",
    budget: 600,
    playerUnits: { units: ["tribal.clubber","tribal.protector","tribal.spear_thrower"] },
    // 598 (blocker b2; clubs.thumb.png: the six stand just in front of the tree trunks at the far rim, the treeline close behind)
    // 598 (blocker b1; clubs.png: a loose gathering, uneven gaps and depths; the left pair (+z, seen from the player) set back,
    // the right ones forward)
    enemy: [
      ["tribal.clubber", 37.4, -5.9],
      ["tribal.clubber", 38.3, -3.1],
      ["tribal.clubber", 38.9, -0.6],
      ["tribal.clubber", 38.6, 1.3],
      ["tribal.clubber", 40.2, 4.0],
      ["tribal.clubber", 40.8, 6.3],
    ],
  },
  {
    id: "introduction.army",
    title: "Army",
    tabsLevel: 4,
    mapId: "map.tribal_1",
    budget: 2700, // was 1800: the best army won with that, but no plain one did, and this is the second level anyone plays. 2700 was about what the enemy's 38 were worth, a Clubber at 70 (Dec 2026)
    playerUnits: { units: ["tribal.clubber","tribal.protector","tribal.spear_thrower","tribal.stoner","tribal.bone_mage"] },
    // 597 (blocker b1; army.png: a single front rank of 11 Protectors facing the player, the 27 Clubbers a compact block
    // 6 wide and 5 deep behind its middle, narrower than the wall)
    enemy: [
      ["tribal.protector", 20, -5.75],
      ["tribal.protector", 20, -4.6],
      ["tribal.protector", 20, -3.45],
      ["tribal.protector", 20, -2.3],
      ["tribal.protector", 20, -1.15],
      ["tribal.protector", 20, 0],
      ["tribal.protector", 20, 1.15],
      ["tribal.protector", 20, 2.3],
      ["tribal.protector", 20, 3.45],
      ["tribal.protector", 20, 4.6],
      ["tribal.protector", 20, 5.75],
      ["tribal.clubber", 22.2, -4.5],
      ["tribal.clubber", 22.2, -2.7],
      ["tribal.clubber", 22.2, -0.9],
      ["tribal.clubber", 22.2, 0.9],
      ["tribal.clubber", 22.2, 2.7],
      ["tribal.clubber", 22.2, 4.5],
      ["tribal.clubber", 24, -4.5],
      ["tribal.clubber", 24, -2.7],
      ["tribal.clubber", 24, -0.9],
      ["tribal.clubber", 24, 0.9],
      ["tribal.clubber", 24, 2.7],
      ["tribal.clubber", 24, 4.5],
      ["tribal.clubber", 25.8, -4.5],
      ["tribal.clubber", 25.8, -2.7],
      ["tribal.clubber", 25.8, -0.9],
      ["tribal.clubber", 25.8, 0.9],
      ["tribal.clubber", 25.8, 2.7],
      ["tribal.clubber", 25.8, 4.5],
      ["tribal.clubber", 27.6, -4.5],
      ["tribal.clubber", 27.6, -2.7],
      ["tribal.clubber", 27.6, -0.9],
      ["tribal.clubber", 27.6, 0.9],
      ["tribal.clubber", 27.6, 2.7],
      ["tribal.clubber", 27.6, 4.5],
      ["tribal.clubber", 29.4, -1.8],
      ["tribal.clubber", 29.4, 0],
      ["tribal.clubber", 29.4, 1.8],
    ],
  },
  {
    id: "introduction.hay_and_pitchforks",
    title: "Hay and Pitchforks",
    tabsLevel: 7,
    mapId: "map.farmer_2",
    budget: 2600,
    playerUnits: { factions: ["tribal"] },
    // 598 (blocker b3; hay_and_pitchforks.thumb.png: the army stands inside the wheat on the crest, wheat all round it; farmer_2's
    // wheat runs x 5..45, z -29..21, its middle at (25, -4))
    enemy: [
      // 598 (blocker b1; hay_and_pitchforks.png: a C of fourteen Balers, a shallow front arc of six facing the player and a wing
      // of four curling back on each flank, open at the rear)
      ["farmer.hay_baler", 18.6, -8.5],
      ["farmer.hay_baler", 18.2, -6.7],
      ["farmer.hay_baler", 18, -4.9],
      ["farmer.hay_baler", 18, -3.1],
      ["farmer.hay_baler", 18.2, -1.3],
      ["farmer.hay_baler", 18.6, 0.5],
      ["farmer.hay_baler", 19.6, -10.2],
      ["farmer.hay_baler", 21.4, -10.6],
      ["farmer.hay_baler", 23.2, -10.6],
      ["farmer.hay_baler", 25, -10.2],
      ["farmer.hay_baler", 19.6, 2.2],
      ["farmer.hay_baler", 21.4, 2.6],
      ["farmer.hay_baler", 23.2, 2.6],
      ["farmer.hay_baler", 25, 2.2],
      // 598 (blocker b2; hay_and_pitchforks.png: the eight Farmers a block in the C's hollow, just behind the front arc)
      ["farmer.farmer", 20.4, -6.7],
      ["farmer.farmer", 20.4, -4.9],
      ["farmer.farmer", 20.4, -3.1],
      ["farmer.farmer", 20.4, -1.3],
      ["farmer.farmer", 22.2, -6.7],
      ["farmer.farmer", 22.2, -4.9],
      ["farmer.farmer", 22.2, -3.1],
      ["farmer.farmer", 22.2, -1.3],
    ],
  },
  {
    id: "introduction.basic_formation",
    title: "Basic Formation",
    tabsLevel: 13,
    mapId: "map.ancient_1",
    budget: 2350, // was 2100: 10% over the best army found to win (stage-budget.mjs, Dec 2026)
    playerUnits: { factions: ["medieval"] },
    enemy: [
      // 598 (blocker b1; basic_formation.png: two groups of eight, one on each path, the building block between them;
      // ancient_1's streets run at z -10 and +10, opening on the team-1 plaza at x 25)
      // 598 (blocker b2; basic_formation.thumb.png: each group compact, a 2 x 2 of Shield Bearers in front, a 2 x 2 of Sarissas
      // right behind)
      // 599 b3: both streets beside the raised central block, not the east plaza.
      ["ancient.shield_bearer", 12, -10.9],
      ["ancient.shield_bearer", 12, -9.1],
      ["ancient.shield_bearer", 13.8, -10.9],
      ["ancient.shield_bearer", 13.8, -9.1],
      ["ancient.shield_bearer", 12, 9.1],
      ["ancient.shield_bearer", 12, 10.9],
      ["ancient.shield_bearer", 13.8, 9.1],
      ["ancient.shield_bearer", 13.8, 10.9],
      ["ancient.sarissa", 15.6, -10.9],
      ["ancient.sarissa", 15.6, -9.1],
      ["ancient.sarissa", 17.4, -10.9],
      ["ancient.sarissa", 17.4, -9.1],
      ["ancient.sarissa", 15.6, 9.1],
      ["ancient.sarissa", 15.6, 10.9],
      ["ancient.sarissa", 17.4, 9.1],
      ["ancient.sarissa", 17.4, 10.9],
    ],
  },
  {
    id: "introduction.ice_archers_only_almost",
    title: "Ice Archers Only, Almost",
    tabsLevel: 17,
    mapId: "map.viking",
    budget: 4050, // was 3500: 10% over the best army found to win (stage-budget.mjs, Dec 2026)
    playerUnits: { factions: ["ancient"] },
    enemy: [
      // 597 (blocker b2; ice_archers_only_almost.thumb.png: two trios of Brawlers apart, front-left and front-centre)
      // 598 [P]: the off-centre trio on +z, which the player's camera shows on the left
      ["viking.brawler", 19, 12.9],
      ["viking.brawler", 18.5, 14.1],
      ["viking.brawler", 19, 15.3],
      ["viking.brawler", 22, -1.2],
      ["viking.brawler", 21.5, 0],
      ["viking.brawler", 22, 1.2],
      // 597 (blocker b1; ice_archers_only_almost.png: three separate 2x2 groups of four, left, centre and right, wide gaps)
      // 598 (blocker b3; ice_archers_only_almost.png: the groups spread over most of the half's width at different depths, each a
      // loose slanting line of four ~2 m apart: the left one (+z) nearest, the centre one deepest, the right one between)
      // 599 b3: three depths 5-7 m apart, with the trios forward on open ice.
      ["viking.ice_archer", 33, -13],
      ["viking.ice_archer", 33.5, -15],
      ["viking.ice_archer", 34, -17],
      ["viking.ice_archer", 34.5, -19],
      ["viking.ice_archer", 39, -3],
      ["viking.ice_archer", 39.5, -1],
      ["viking.ice_archer", 40, 1],
      ["viking.ice_archer", 40.5, 3],
      ["viking.ice_archer", 28, 13],
      ["viking.ice_archer", 28.5, 15],
      ["viking.ice_archer", 29, 17],
      ["viking.ice_archer", 29.5, 19],
    ],
  },
  {
    id: "introduction.longships",
    title: "Longships",
    tabsLevel: 20,
    mapId: "map.viking",
    budget: 6000,
    playerUnits: { factions: ["ancient"] },
    enemy: [
      // 597 (blocker b1; longships.png: 11 Brawlers packed shoulder to shoulder in an arrowhead, its point at the player)
      ["viking.brawler", 27.2, 0],
      ["viking.brawler", 28.3, -1.1],
      ["viking.brawler", 28.3, 1.1],
      ["viking.brawler", 29.4, -2.2],
      ["viking.brawler", 29.4, 2.2],
      ["viking.brawler", 30.5, -3.3],
      ["viking.brawler", 30.5, 3.3],
      ["viking.brawler", 31.6, -4.4],
      ["viking.brawler", 31.6, 4.4],
      ["viking.brawler", 32.7, -5.5],
      ["viking.brawler", 32.7, 5.5],
      // 597 (blocker b2; longships.thumb.png: the three Longships side by side close behind the wedge's middle)
      ["viking.longship", 35.5, -4.5],
      ["viking.longship", 35.5, 0],
      ["viking.longship", 35.5, 4.5],
    ],
  },
];
