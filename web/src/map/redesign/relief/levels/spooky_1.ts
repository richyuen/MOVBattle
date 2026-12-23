// What Spooky 1's levels stand on the haunted plateaus besides. Where it is, campaign/stagePresentation.ts says; no one is stopped by it.
import type { LevelDesign } from "../../kit";
import { at, box, hash, rgb } from "../../wood/set";
import { FACE_ON, candles, grave } from "../haunt";
import { coping, courses } from "../masonry";
import { levelShop } from "../table";

/** Bone: the warriors come between two old walls, long since broken down */
const bone: LevelDesign = ({ scene, base }) => {
  const { shop, wood, satin } = levelShop(scene, "s1lv"), ghost = shop.paint("ghost", rgb(1, 0.38, 0.86), { rough: 0.3, glow: 1.1 });
  let n = 0;
  for (const z of [1.5, 24]) for (const [x, wide] of [[13, 6], [21.5, 5], [29, 6]]) {
    const many = wide > 5.5 ? 3 : 2, long = wide / many, fallen = Math.floor(hash(n + 3, 91) * many);
    for (let k = 0; k < many; k++, n++) {
      const u = x - wide / 2 + (k + 0.5) * long, foot = Math.min(base(u - long / 2, z), base(u, z), base(u + long / 2, z)) - 0.25, tall = 0.25 + (k === fallen ? 0.34 : 0.62 + 0.36 * hash(n, 92)), m = at(u, foot, z, FACE_ON);
      courses(shop, wood, m, long, tall, 0.72, 1830 + n, undefined, grave);
      if (k !== fallen) coping(shop, wood, m, long, tall, 0.72, 1850 + n * 3, grave);
      else for (const s of [-1, 1]) { const a = u + s * 0.4 + (hash(n, 93) - 0.5) * 0.5, b = z + s * (0.75 + 0.3 * hash(n, 94)); shop.put(wood, box(0.62, 0.34, 0.46), at(a, base(a, b) - 0.06, b, hash(n + s, 95) * 3, 1, 1, 1, 0.12, 0.1 * s), { tint: grave(1860 + n + s) }); }
      if (n % 5 === 1) candles(shop, satin, ghost, u, foot + tall + 0.17, z, 2, n);
    }
  }
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "spooky.bone": bone };
export default levels;
