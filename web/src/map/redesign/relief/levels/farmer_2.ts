// What the walled farm's levels raise on it besides: a hill of its own in the corn, 18 by 16 m and 6.5 m high, one place for each of the two. Where its top is
// and how high the ground stands with it, campaign/stagePresentation.ts says; no one is stopped by what stands on it.
import type { LevelContext, LevelDesign } from "../../kit";
import type { HeightField } from "../../../terrain";
import { DEG, Profile, at, ballGeo, feltTexture, hash, rgb, turn, type Pt } from "../../wood/set";
import { CLAY, FIELDSTONE, GOLD, STRAW, appleTree, lying, sheaf } from "../farmyard";
import { BROWN, HONEY, by, standing, strut, tone } from "../joinery";
import { Lay } from "../lay";
import { banner } from "../masonry";
import { ballTree } from "../scenery";
import { eased } from "../storeys";
import { levelShop, rolledEdge } from "../table";
import { stain } from "../veneer";

const GRASS = stain(0.46, 0.64, 0.28), LIME = stain(0.72, 0.8, 0.36), APPLE = stain(0.86, 0.34, 0.22);

/** The hill as a piece of turf of its own laid on the fields: a rail round its foot as round the map's, its grass the map's too, paler toward the top */
function hill({ scene, height, base }: LevelContext): ReturnType<typeof levelShop> {
  const shop = levelShop(scene, "f2lv"), rise: HeightField = (x, z) => height(x, z) - base(x, z);
  const lawn = shop.shop.paint("lawn", rgb(0.56, 0.7, 0.28), { rough: 1, texture: feltTexture(scene, "f2lv_feltTex"), tile: 3.5, glow: 0.08, turf: 1.5 });
  // (its edge is where it stands a board's thickness over what it lies on)
  const piece = new Lay(34, 32, 0.5, (x, z) => rise(x, z) - 0.16), top = piece.surface(0.22, height);
  top.c = [];
  for (let q = 1; q < top.p.length; q += 3) {
    // (its sides stand so steep that the low lamp shines straight on them: darker there, or they would outshine the field)
    const x = top.p[q - 1], z = top.p[q + 1], t = Math.min(1, Math.max(0, top.p[q] / 6.5)), steep = Math.min(1, Math.hypot(height(x + 0.5, z) - height(x - 0.5, z), height(x, z + 0.5) - height(x, z - 0.5))), k = 1 - 0.34 * steep;
    top.c.push((0.9 + 0.14 * t) * k, (0.95 + 0.06 * t) * k, k, 1);
  }
  shop.shop.put(lawn, top, undefined, { pick: true });
  rolledEdge(shop.shop, shop.wood, piece.over(0), height, (x, z) => base(x, z) - 0.25);
  return shop;
}

/** The Tiniest Attack: one Farmer alone on the top, an old apple tree beside him with a bench under it, and a path of flat stones worn up to it */
const tiniest: LevelDesign = (ctx) => {
  const { shop, wood, satin } = hill(ctx), { height } = ctx, [cx, cz] = [20, -9.9];
  appleTree(shop, satin, cx + 2.5, height(cx + 2.5, cz + 1.5) - 0.25, cz + 1.5, 1.75, 2.1, LIME, APPLE, 5);
  const seat: Pt = [cx + 1.7, cz + 0.4], m = at(seat[0], height(...seat), seat[1], Math.PI + 0.5);
  strut(shop, wood, m, [-0.75, 0.5, 0], [0.75, 0.5, 0], 0.13, HONEY, 6);
  strut(shop, wood, m, [-0.75, 0.5, -0.24], [0.75, 0.5, -0.24], 0.13, tone(HONEY, 4, 0.3), 6);
  for (const s of [-0.55, 0.55]) strut(shop, wood, m, [s, -0.4, -0.12], [s, 0.46, -0.12], 0.22, BROWN);
  // the stones, each lying with the slope
  const way: Pt[] = [[cx - 4.3, cz - 3.2], [cx - 3.7, cz - 2.2], [cx - 2.9, cz - 1.4], [cx - 2, cz - 0.8], [cx - 1, cz - 0.4]];
  way.forEach((p, k) => { const to = way[k + 1] ?? [cx, cz]; shop.put(wood, eased(0.6, 0.22, 0.86 + 0.2 * hash(k, 7), 0.06), at(0, -0.12, 0, (hash(k, 8) - 0.5) * 0.3).multiply(lying(p, to, height).lie(0)), { tint: FIELDSTONE(k + 30), pick: true }); });
  shop.finish();
};

/** Farmer Uprising (Evil): the farmers' standard planted on the top between the two ranks, a sheaf sewn on it, forks stuck in the turf at its foot */
const uprising: LevelDesign = (ctx) => {
  const { shop, wood, satin } = hill(ctx), { height } = ctx, x = 9, z = -17, y = height(x, z), m = at(x, y, z, Math.PI + 0.35);
  for (let k = 0; k < 6; k++) { const a = k * 60 * DEG; shop.put(wood, eased(0.5, 0.42, 0.4, 0.08), at(x + Math.cos(a) * 0.4, y - 0.16, z + Math.sin(a) * 0.4, -a), { tint: FIELDSTONE(k + 50) }); }
  strut(shop, wood, m, [0, -0.3, 0], [0, 5.6, 0], 0.17, BROWN, 8);
  shop.put(satin, ballGeo(0.2, 10), by(m, 0, 5.72, 0), { tint: GOLD });
  strut(shop, wood, m, [-1.05, 5.1, 0.06], [1.05, 5.1, 0.06], 0.12, HONEY, 6);
  banner(shop, wood, m, 0, 2.5, 0.14, 1.9, 2.6, stain(0.93, 0.87, 0.7), CLAY);
  sheaf(shop, wood, at(0, 0, 0, 0, 0.95, 0.95, 0.3).multiply(by(m, 0, 3.25, 0.26)), 3);
  for (const [u, w, lean] of [[-0.7, 0.5, 0.16], [0.75, 0.35, -0.2]] as const) {
    const f = by(m, u, 0, w, 0, 0, lean);
    strut(shop, wood, f, [0, 0.62, 0], [0, 2, 0], 0.08, HONEY, 6);
    for (const s of [-0.14, 0, 0.14]) strut(shop, wood, f, [s, -0.12, 0], [s, 0.56, 0], 0.045, stain(0.42, 0.4, 0.4), 5);
    strut(shop, wood, f, [-0.16, 0.58, 0], [0.16, 0.58, 0], 0.07, stain(0.42, 0.4, 0.4), 5);
  }
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "adventure.the_tiniest_attack": tiniest, "fantasy_evil.farmer_uprising_evil": uprising };
export default levels;
