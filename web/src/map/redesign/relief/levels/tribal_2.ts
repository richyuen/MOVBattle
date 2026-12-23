// What a level of Tribal 2's stands on the map besides: the cave the tribe waits in for A Warm Welcome, built out from the mountain's foot, before the skull, so
// that all of them have room in it. How great it is and where, campaign/stagePresentation.ts says (`welcomeCave`); no one is stopped by any of it.
import type { LevelContext, LevelDesign } from "../../kit";
import { at, rgb, type Geo, type Pt } from "../../wood/set";
import { by, standing, strut } from "../joinery";
import { Lay, ease, noise, outside } from "../lay";
import { levelShop } from "../table";
import { CLAY, HAND, HIDE, POLE, SHALES, bedded, bone, skull, torch } from "../tribes";
import { stain } from "../veneer";

/** Its middle, and half of its inside across the way in, which is from -x */
const HALL = { x: 27, z: 6, half: 5.3 };
/** How high its beds lie, m: the mountain's own, so that they run on from the cliff */
const BEDS = [1.45, 2.9, 4.3, 5.7, 7.1];
/** What lights it: the fire in the mountain behind, and two torches on its far wall; x, y, z from its middle, and how far the light reaches */
const LIGHTS: Array<[number, number, number, number]> = [[5, 1.4, 0, 8.5], [-0.9, 3.5, 5, 4.8], [2.4, 3.5, 5, 4.8]];

/**
 * Two walls of the mountain's rock, and an arch from one to the other over the way in; its roof has long since fallen, so that whoever looks from above sees who
 * is waiting, and it is low on the side one looks in over.
 */
const welcome = ({ scene, height }: LevelContext): void => {
  const { shop, wood } = levelShop(scene, "t2lv"), fire = shop.paint("fire", rgb(1, 0.8, 0.5), { rough: 0.5, glow: 0.75 }), { x: cx, z: cz, half } = HALL, m = at(cx, 0, cz);
  /** How far inside the hollow a place lies, m; and how high the rock about it stands */
  const hollow = (x: number, z: number) => half - Math.abs(z) + (noise(x * 0.5, z * 0.5, 1272) - 0.5) * 0.8;
  const tall = (x: number, z: number) => { const pier = ease((-2.9 - x) / 1.3); return (z > 0 ? 5.6 + 1.7 * pier : 2.25 + 1.2 * ease((x - 2.6) / 2) + 5 * pier) + 1.2 * (noise(x * 0.4 + 4, z * 0.4, 1273) - 0.5); };
  const beds = BEDS.map((up, k) => new Lay(9, 11, 0.5, (x, z) => {
    const wander = (noise(x * 0.45 + 7 * k, z * 0.45, 1274) - 0.5) * 0.6, body = -outside(x - 0.4, z, 6.1 - 0.1 * k, 8.8 - 0.14 * k, 2.4) + wander;
    const arch = k > 2 ? 1.35 - 0.2 * (k - 3) - Math.abs(x + 4.4 + 0.35 * Math.sin(z * 0.55 + 2 * k)) + wander * 0.5 : -9;
    return Math.min(body, Math.max(arch, Math.min(0.1 * k - hollow(x, z) + wander * 0.6, (tall(x, z) - up) * 1.5)));
  }));
  /** How much light a place has: dark within, but for what the fire and the torches show */
  const lit = (x: number, y: number, z: number): [number, number, number] => {
    const deep = ease((hollow(x, z) + 0.6) / 0.6) * ease((x + 6) / 4.5), k = 1 - 0.6 * deep;
    let glow = 0;
    for (const [a, b, c, far] of LIGHTS) glow = Math.max(glow, Math.max(0, 1 - Math.hypot(x - a, y - b, z - c) / far) ** 1.4);
    return [k + 1.1 * glow * deep, k + 0.5 * glow * deep, k + 0.1 * glow * deep];
  };
  bedded(shop, wood, BEDS, beds, -0.7, { dark: SHALES[0], pale: SHALES[1], beds: SHALES, seed: 40, m, light: lit, under: (k) => k === 3 });

  // the floor of it: trodden earth, bright toward the fire
  const floor: Geo = new Lay(9, 11, 0.5, (x, z) => Math.min(hollow(x, z) + 0.4, x + 5 - 0.03 * z * z, 4.9 - x)).surface(0, (x, z) => height(cx + x, cz + z) + 0.05);
  floor.c = [];
  for (let q = 0; q < floor.p.length; q += 3) { const [r, g, b] = lit(floor.p[q], 0.4, floor.p[q + 2]); floor.c.push(r, g, b, 1); }
  shop.put(wood, floor, m, { tint: stain(0.8, 0.62, 0.42), pick: true });

  // the torches on the far wall, and a greater one on the rock either side of the way in
  for (const [x, , z] of LIGHTS.slice(1)) torch(shop, wood, fire, at(cx + x, 2.3, cz + z, Math.PI), 1, x);
  for (const z of [-7, 7.2]) torch(shop, wood, fire, at(cx - 4.5, BEDS[4] - 0.05, cz + z, -Math.PI / 2), 1.3, z);
  // the tribe's greeting, painted on a hide by the way in; the heads of beasts along the low wall; and bones on the floor
  const sign = at(20.95, 1.7, 13, -Math.PI / 2 - 0.12);
  strut(shop, wood, sign, [-1.35, 3, 0], [1.35, 3, 0], 0.13, POLE, 7);
  standing(shop, wood, [[-0.8, 0.1], [-1.1, 0.7], [-0.82, 1.3], [-1, 2.1], [-0.5, 2.96], [0, 2.8], [0.5, 2.96], [1, 2.1], [0.82, 1.3], [1.1, 0.7], [0.8, 0.1], [0, 0.4]], 0.06, HIDE, by(sign, 0, 0, 0.1), { scorch: 0.05, back: true });
  standing(shop, wood, HAND.map(([u, v]): Pt => [u * 1.45, 0.72 + v * 1.45]), 0.05, CLAY, by(sign, 0, 0, 0.16), { scorch: 0.03 });
  for (const [k, x] of [24.6, 26.7, 28.8].entries()) skull(shop, wood, at(x, BEDS[0] - 0.02, -1.35, Math.PI - 0.2 + 0.2 * k), 1.05, k + 60);
  for (const [x, z, long, way] of [[22.3, 1.9, 0.9, 0.7], [26.4, 3.6, 0.8, 2.4], [26.9, 7.4, 1, 1.3]] as const) bone(shop, wood, at(x, height(x, z) + 0.05, z, way), long, x * 7);
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "challenge.a_warm_welcome": welcome };
export default levels;
