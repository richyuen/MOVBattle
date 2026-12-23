// What Dynasty's levels stand in the garden besides. Where it is and how high the ground is with it, campaign/stagePresentation.ts says; no one is stopped by it.
import type { LevelDesign } from "../../kit";
import { DEG, at, hash, rgb } from "../../wood/set";
import { tone } from "../joinery";
import { courses, stones } from "../masonry";
import { LACQUER, stoneLantern, torii } from "../pavilion";
import { sawnBoard, sawnRound } from "../scenery";
import { eased } from "../storeys";
import { levelShop } from "../table";
import { stain } from "../veneer";

const STONE = stones(stain(0.68, 0.66, 0.61), stain(0.88, 0.85, 0.77)), FLAG = stain(0.84, 0.8, 0.72);

/** Samurai: the men come down two winding paths from a stair, the monk stands at its head, a gate behind him */
const samurai: LevelDesign = ({ scene, height, base }) => {
  const { shop, wood } = levelShop(scene, "dylv"), lit = shop.paint("lit", rgb(1, 0.8, 0.42), { rough: 0.3, glow: 0.9 }), Z = -24, FOOT = 41, TREAD = 0.7, HEAD = FOOT + 4 * TREAD, END = 46.1;
  // the stair, each tread two blocks, and the terrace it climbs to, paved
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const x = FOOT + (k + 0.5) * TREAD, y = height(x, Z), low = Math.min(base(x, Z), base(x, Z + s)) - 0.5, joint = k % 2 ? 0.26 : -0.26;
    shop.put(wood, eased(TREAD + 0.05, y - low, 1.4 - s * joint - 0.03, 0.04), at(x, low, Z + (s * 1.4 + joint) / 2), { tint: STONE(k * 5 + s) });
  }
  const top = height(END - 1, Z), foot = Math.min(...[-3, 0, 3].flatMap((d) => [base(HEAD, Z + d), base(END, Z + d)])) - 0.4, mid = (HEAD + END) / 2;
  courses(shop, wood, at(mid, foot, Z, 90 * DEG), 6.4, top - 0.14 - foot, END - HEAD, 1801, undefined, STONE);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) shop.put(wood, eased((END - HEAD) / 2 + 0.06, 0.16, 1.64, 0.04), at(mid + (s * (END - HEAD)) / 4, top - 0.16, Z + (k - 1.5) * 1.66), { tint: tone(FLAG, k * 2 + s + 40, 0.16) });
  torii(shop, wood, at(mid + 0.25, top, Z, -90 * DEG), 2.3, 4.7, LACQUER);
  for (const s of [-1, 1]) stoneLantern(shop, wood, lit, at(HEAD + 0.45, top, Z + s * 2.85, -90 * DEG), 1.6, stain(0.84, 0.81, 0.74), s + 5);
  // two paths from its foot over the hill, two stones across
  let n = 0;
  for (const side of [1, -1]) {
    const way: Array<[number, number]> = [[FOOT, Z], [39.6, Z + side * 1.4], [38.6, Z + side * 2.7], [36.4, Z + side * 2.9], [33.6, Z + side * 2.4], [31.2, Z + side * 3.1], [29.5, Z + side * 2.7]];
    for (let s = 1; s < way.length; s++) {
      const [ax, az] = way[s - 1], [bx, bz] = way[s], long = Math.hypot(bx - ax, bz - az), many = Math.max(1, Math.round(long / 1.08));
      for (let j = 0; j < many; j++) for (const across of [-0.56, 0.56]) {
        n++;
        const t = (j + 0.5) / many, x = ax + (bx - ax) * t + ((bz - az) / long) * across + (hash(n, 83) - 0.5) * 0.16, z = az + (bz - az) * t - ((bx - ax) / long) * across + (hash(n, 84) - 0.5) * 0.16;
        // (laid with the slope)
        const lean = Math.atan2(base(x, z + 0.5) - base(x, z - 0.5), 1), roll = Math.atan2(base(x + 0.5, z) - base(x - 0.5, z), 1);
        sawnBoard(shop, wood, sawnRound(0, 0, 0.46 + 0.1 * hash(n, 85), 0.2, n + 1810, 9), 0, 0.26, tone(FLAG, n, 0.22), 0.05, undefined, at(x, base(x, z) + 0.08, z, 0, 1, 1, 1, -lean, roll));
      }
    }
  }
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "dynasty.samurai": samurai };
export default levels;
