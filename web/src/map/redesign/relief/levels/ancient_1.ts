// What Ancient 1's levels stand on the map besides. Where it is and how big, campaign/stagePresentation.ts says; no one is stopped by it.
import type { LevelDesign } from "../../kit";
import { at, type Pt } from "../../wood/set";
import { DOME, FOOT, LIME, house, potted, tiles } from "../cyclades";
import { GILT, MARBLE, MARBLES, column, roundShield } from "../hellas";
import { RIGHT, by, standing, strut } from "../joinery";
import { sawnBoard } from "../scenery";
import { eased, steps } from "../storeys";
import { levelShop } from "../table";
import { stain } from "../veneer";

/** Where the god lives: the middle of his house, how wide it is along the street, how deep, how high its terrace is, m. Its door is where he stands, a little right of the middle */
const HOME = { x: 39.5, z: -3, w: 10, d: 6, h: 3.8, door: 0.6 };
/** The thunderbolt over his door, right and up of its middle */
const BOLT: Pt[] = [[-0.12, 1], [0.42, 1], [0.12, 0.34], [0.46, 0.34], [-0.34, -0.96], [-0.04, 0], [-0.42, 0]];

/** Zeus and Other Folks: a house of the town's behind the army, its blue door toward the player, a stair up along its front */
const zeus: LevelDesign = ({ scene, base }) => {
  const { shop, wood, satin } = levelShop(scene, "a1lv"), { x, z, w, d, h, door } = HOME, front = x - d / 2, side = z - w / 2, m0 = base(front - 0.5, z - door);
  // a board of stone laid level into the slope, under the house and under its stair
  const round: Pt[] = [[front - 0.35, z + w / 2 + 0.4], [front - 0.35, side + 3.1], [front - 2.2, side + 3.1], [front - 2.2, side - 0.4], [x + d / 2 + 0.4, side - 0.4], [x + d / 2 + 0.4, z + w / 2 + 0.4]], top = m0 + 0.08;
  let low = top;
  for (const [a, b] of round) low = Math.min(low, base(a, b));
  sawnBoard(shop, wood, round.reverse(), top, top - low + 0.4, FOOT(5), 0.07, FOOT(8).scale(0.86));
  const m = at(x, top, z, -RIGHT);
  house(shop, wood, satin, m, { w, d, h: h + m0 - top, seed: 44, door, windows: [3], breaks: [[0, 4.25, 1.5]], room: { u: -1.2, out: -0.6, w: 4.6, d: 4.4, h: 2.2, under: "dome" }, bower: { u: 2.9, out: -1.3, w: 3, d: 2.6 }, pots: 3, leaf: stain(0.27, 0.49, 0.61) });
  steps(shop, satin, at(front - 1, top, side + 2.9, 0), 1.9, 0, h + m0 - top, 2.7, LIME(4), 1386, { rise: 0.32 });
  const sign = by(m, door, 2.84, d / 2);
  roundShield(shop, wood, sign, 0.52, DOME, GILT, null);
  standing(shop, wood, BOLT.map(([u, v]): Pt => [u * 0.38, v * 0.38]), 0.1, GILT, by(sign, 0, 0, 0.19), { scorch: 0.02 });
  shop.finish();
};

/** Where the wheelbarrow stands over the back street: the terrace's middle, its length and depth, its top, m */
const PERCH = { x: 1.2, z: 10, w: 8, d: 3.6, top: 7.4 };

/** Final Destination: Wheelbarrow: a tiled terrace over the arch, propped on it and on two columns that stand on the roofs either side of the street */
const perch: LevelDesign = ({ scene }) => {
  const { shop, wood, satin } = levelShop(scene, "a1lv"), { x, z, w, d, top } = PERCH, m = at(x, 0, z, Math.PI), far = 3.3;
  shop.put(satin, eased(w, 0.44, d, 0.09), at(0, top - 0.46, 0).multiply(m), { tint: LIME(3) });
  shop.put(wood, eased(w + 0.2, 0.17, d + 0.2, 0.05), at(0, top - 0.4, 0).multiply(m), { tint: MARBLES(4) });
  shop.put(wood, tiles(w - 0.5, d - 0.5, 0.88, 7), at(0, top, 0).multiply(m), { tint: stain(0.86, 0.7, 0.53), pick: true });
  // on the arch's own top, and its brackets either way along the street
  shop.put(wood, eased(1.7, 0.5, d - 0.3, 0.05), by(m, -x, 6.5, 0), { tint: MARBLES(9) });
  for (const e of [-1.3, 1.3]) { for (const s of [-1, 1]) strut(shop, wood, m, [s * 0.7 - x, 5.1, e], [s * (s < 0 ? 2.5 : 2.6) - x, top - 0.4, e], 0.3, MARBLES(12 + s)); }
  // a beam across the street with a column under either end of it
  shop.put(wood, eased(0.62, 0.42, d + 1.7, 0.05), by(m, far, top - 0.86, 0), { tint: MARBLES(20) });
  for (const e of [-1, 1]) column(shop, wood, by(m, far, 2.6, e * (d / 2 + 0.5)), top - 0.86 - 2.6, 0.25, MARBLE);
  for (const e of [-1, 1]) potted(shop, wood, satin, by(m, w / 2 - 0.5, top, e * (d / 2 - 0.5)), 1, 30 + e);
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "dynasty.zeus_and_other_folks": zeus, "adventure.final_destination_wheelbarrow": perch };
export default levels;
