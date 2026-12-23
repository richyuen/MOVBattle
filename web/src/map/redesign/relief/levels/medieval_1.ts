// What Medieval 1's levels stand by the gorge besides. Where it is, campaign/stagePresentation.ts says; no one is stopped by it.
import type { LevelDesign } from "../../kit";
import { at } from "../../wood/set";
import { stones } from "../masonry";
import { archRing, ivy, remains, rubble } from "../ruins";
import { levelShop } from "../table";
import { stain } from "../veneer";

/** The stone the bailey is of (relief/maps/medieval_1.ts) */
const RUIN = stones(stain(0.68, 0.63, 0.55), stain(0.92, 0.86, 0.75));

/** You Won't Make Us Walk the Plank: three Knights before an old gate that leans over them. One pier still carries its half of the arch, a little past the crown; the other has lost its own */
const plank: LevelDesign = ({ scene, base }) => {
  const { shop, wood, satin } = levelShop(scene, "m1lv"), X = 19.4, Z = 6.2, spring = 3.05, r = 1.3, ring = 0.72;
  const foot = Math.min(...[-2.6, 0, 2.6].flatMap((x) => [-0.8, 0.8].map((z) => base(X + x, Z + z)))), m = at(X, foot - 0.3, Z, 0.35, 1, 1, 1, -0.2);
  // (as one sees it from before its far face, the whole pier is on the right)
  const high = (u: number): number => (u > 1.7 ? 6.3 : u > 0.9 ? 6.7 : u > 0 ? 6 : u > -0.55 ? 5.35 : u > -1.3 ? 1 : u > -2 ? 3.7 : 2.9);
  remains(shop, wood, m, 5.2, 1.3, high, 1342, { rock: RUIN, gaps: [{ u: 0, w: r * 2 + 0.04, sill: -1, spring: spring + 0.3, ring }] });
  archRing(shop, wood, at(0, spring + 0.3, 0).multiply(m), r, ring, 1.5, 1343, { rock: RUIN, to: 118 });
  ivy(shop, satin, m, 1.9, 1.5, 5.4, 0.7, 1344, (u, v) => u > 1.35 && v < high(u) - 0.1);
  ivy(shop, satin, at(0, 0, 0, Math.PI).multiply(m), 1.9, 1.3, 2.9, 0.7, 1345, (u, v) => u > 1.35 && v < high(-u) - 0.1);
  // what it has lost lies under the gap and before it, away from the men
  rubble(shop, wood, X + 2.7, Z + 1.7, 1.5, 9, 1346, base, RUIN);
  rubble(shop, wood, X - 3.4, Z - 0.6, 0.6, 3, 1347, base, RUIN, 0.85);
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "pirate.you_won_t_make_us_walk_the_plank": plank };
export default levels;
