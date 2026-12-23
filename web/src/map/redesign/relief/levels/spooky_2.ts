// What Spooky 2's levels stand in the haunted garden besides. Where it is and how high the ground is with it, campaign/stagePresentation.ts says; no one is stopped by it.
import type { LevelDesign } from "../../kit";
import { DEG, at, box, rgb } from "../../wood/set";
import { FACE_ON, candles } from "../haunt";
import { tone } from "../joinery";
import { stoneLantern, torii } from "../pavilion";
import { sawnBoard } from "../scenery";
import { oblong } from "../storeys";
import { levelShop } from "../table";
import { stain } from "../veneer";

/** War: the vampires wait up a broad stair, a heap of boards each shorter than the one under it, a runner down its middle and candles along it, a gate at its head */
const war: LevelDesign = ({ scene, height, base }) => {
  const { shop, wood, satin } = levelShop(scene, "s2lv"), lit = shop.paint("lit", rgb(1, 0.68, 0.22), { rough: 0.3, glow: 1.15 }), FOOT = 22, END = 34, HALF = 4, crimson = stain(0.5, 0.15, 0.22), foot = Math.min(...[22.2, 26, 30, 33.8].flatMap((x) => [-HALF, 0, HALF].map((z) => base(x, z)))) - 0.5;
  for (let k = 0; k < 10; k++) {
    const x = FOOT + k, top = height(x + 0.5, 0), rise = top - (k ? height(x - 0.5, 0) : foot), deep = k === 9 ? END - x : 1;
    sawnBoard(shop, wood, oblong(x, END, -HALF, HALF, 0.1), top, rise, tone([stain(0.52, 0.46, 0.64), stain(0.6, 0.53, 0.7), stain(0.47, 0.4, 0.58)][k % 3], k + 3, 0.16), 0.08);
    shop.put(wood, box(deep + 0.02, 0.05, 2.5), at(x + deep / 2, top - 0.02, 0), { tint: tone(crimson, k, 0.12) });
    shop.put(wood, box(0.05, k ? rise : 0.4, 2.5), at(x - 0.02, top - (k ? rise : 0.4) + 0.02, 0), { tint: tone(crimson, k + 20, 0.12) });
    for (const s of [-1, 1]) if ((k + (s > 0 ? 1 : 0)) % 2 === 0) candles(shop, satin, lit, x + 0.5, top, s * (HALF - 0.45), 2 + (k % 3), k * 2 + s);
  }
  const head = height(END - 1, 0);
  torii(shop, wood, at(END - 0.55, head, 0, -90 * DEG), 2.9, 5.2, stain(0.55, 0.2, 0.28), stain(0.24, 0.18, 0.31), 0.6);
  for (const s of [-1, 1]) for (const x of [FOOT + 0.4, END - 0.6]) stoneLantern(shop, wood, lit, at(x, Math.min(base(x, s * 4.75), base(x + 0.4, s * 5)) - 0.05, s * 4.75, FACE_ON), 2.2, stain(0.58, 0.56, 0.72), x + s);
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "spooky.war": war };
export default levels;
