// What Tribal 1's levels stand in the autumn wood besides: trees whose crowns the enemy starts on, a man (or a mammoth) to a tree, and the cave a tribe hides
// in. Where they are and how high the ground stands with them, campaign/stagePresentation.ts says (`PERCHES`, `tribeCave`); no one is stopped by any of it.
import { Vector3, type Color3 } from "@babylonjs/core";
import type { LevelContext, LevelDesign } from "../../kit";
import { GROUND } from "../../../../render/floor";
import { tube } from "../../../../units/redesign/wood/shop";
import { Profile, at, hash, rgb, turn, type Geo, type Paint, type Pt } from "../../wood/set";
import { HONEY, by, standing, strut, tone } from "../joinery";
import { Lay, ease, noise, outside } from "../lay";
import { boardRock, sawnBoard, sawnRound } from "../scenery";
import { levelShop } from "../table";
import { BONE, CLAY, OCHRE, SOOT, TEAL, bedded, campFire } from "../tribes";
import { ReliefShop, between, stain } from "../veneer";

const AUTUMN = [stain(0.96, 0.68, 0.16), stain(0.86, 0.45, 0.17), stain(0.98, 0.82, 0.34), stain(0.92, 0.56, 0.16), stain(0.74, 0.73, 0.31)], BIRCH = stain(0.95, 0.9, 0.8);
const ROCK = { dark: stain(0.5, 0.49, 0.54), pale: stain(0.76, 0.74, 0.75) };

/** A paint whose parts are no ground, though men stand on them: the grass grows on under the crowns */
const aloft = (paint: Paint): Paint => ({ ...paint, floor: { ...paint.floor, kind: GROUND.none } });

/**
 * A birch grown to be stood on: its crown spreads `r` m to either side and is cut level at `top`, where a deck of boards `deck` m across the half lies let into
 * it. The stem forks under the crown, as something must bear a mammoth.
 */
function perch(shop: ReliefShop, wood: Paint, satin: Paint, x: number, z: number, foot: number, top: number, r: number, deck: number, colour: Color3, seed: number): void {
  const m = at(x, 0, z, hash(seed, 1) * 6), deep = r * (r > 3 ? 0.98 : 1.2), q = 0.12 + r * 0.13, fork = top - deep - r * 0.35, stem = new Profile([[foot - 0.3, q * 1.7], [foot + 0.7, q * 1.12], [fork, q]]);
  shop.put(satin, turn(stem, 10, 2), m, { tint: BIRCH });
  for (let k = 0; k < 4; k++) { const v = foot + (fork - foot) * (0.2 + 0.2 * k + 0.08 * hash(seed + k, 2)); shop.put(satin, turn(new Profile([[v, stem.r(v) + 0.012], [v + 0.07 + 0.03 * r, stem.r(v) + 0.012]]), 10, 1), m, { tint: SOOT }); }
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; shop.put(satin, tube([new Vector3(0, fork - 0.1, 0), new Vector3(Math.cos(a) * r * 0.58, top - deep * 0.72, Math.sin(a) * r * 0.58)], () => q * 0.62, 7), m, { tint: BIRCH }); }
  shop.put(aloft(satin), turn(new Profile([[top - deep, r * 0.28], [top - deep * 0.76, r * 0.8], [top - deep * 0.42, r], [top - deep * 0.15, r * 0.88], [top - 0.05, deck * 1.12]]), 24, 3), m, { tint: colour });
  sawnBoard(shop, aloft(wood), sawnRound(x, z, deck * 1.04, 0.06, seed, 20), top, 0.2, tone(HONEY, seed, 0.2), 0.07);
}

/** A rope from one tree to another, feathers hanging along it */
function bunting(shop: ReliefShop, wood: Paint, a: Vector3, b: Vector3, seed: number): void {
  const n = Math.max(3, Math.round(Vector3.Distance(a, b) / 0.75)), way = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2, on = (t: number) => { const p = Vector3.Lerp(a, b, t); p.y -= 2.2 * t * (1 - t); return p; };
  shop.put(wood, tube(Array.from({ length: 9 }, (_, k) => on(k / 8)), () => 0.025, 4), undefined, { tint: BONE });
  for (let k = 1; k < n; k++) { const p = on(k / n), w = 0.13; standing(shop, wood, [[-w, 0], [0, -0.52], [w, 0]], 0.04, [CLAY, BONE, TEAL, BONE, OCHRE][(k + seed) % 5], at(p.x, p.y, p.z, way), { scorch: 0.025, back: true }); }
}

/** Every enemy on a tree of his own, as high as the level's ground stands under him */
const perched = (r: number, deck: number, strung: number): LevelDesign => ({ scene, height, base, units }) => {
  const { shop, wood, satin } = levelShop(scene, "t1lv"), seats = units.filter((u) => u.team === 1 && !u.linkedParent).map((u) => { const { x, z } = u.position; return { x, z, top: height(x, z) }; });
  seats.forEach((s, k) => {
    perch(shop, wood, satin, s.x, s.z, base(s.x, s.z), s.top, r, deck, AUTUMN[Math.floor(hash(k, 63) * AUTUMN.length)], k);
    // (strung to the next tree beyond the ones that touch it, and never to more than two)
    if (k % strung) return;
    const next = seats.filter((q) => q !== s).map((q) => ({ q, far: Math.hypot(q.x - s.x, q.z - s.z) })).filter(({ far }) => far > r * 2 + 0.6).sort((p, q) => p.far - q.far)[0];
    if (!next || next.far > r * 2 + 6) return;
    const { q, far } = next, ux = (q.x - s.x) / far, uz = (q.z - s.z) / far;
    bunting(shop, wood, new Vector3(s.x + ux * r * 0.9, s.top - r * 0.45, s.z + uz * r * 0.9), new Vector3(q.x - ux * r * 0.9, q.top - r * 0.45, q.z - uz * r * 0.9), k);
  });
  shop.finish();
};

// ---- the cave --------------------------------------------------------------------------------------------------------------------------

/** Its middle; the inside of it, open toward -x: from and to along x, half its width; its fire, m from the middle */
const CAVE = { x: 24, z: -20, from: -8, to: 4.4, half: 4.7 }, FIRE: Pt = [2.7, 0.2];
/** How high its beds lie, m */
const BEDS = [0.7, 1.4, 2.1, 2.85, 3.6, 4.3, 5.1, 5.8, 6.6, 7.4];

/**
 * Sneaky Tribe: a cave in the ledge, its roof half fallen in, so that whoever looks from above sees who is hiding there. An arch of rock stands over its mouth,
 * a slab still roofs the back of it, and the fire burns under that.
 */
const cave = ({ scene, height, base }: LevelContext): void => {
  const { shop, wood } = levelShop(scene, "t1lv"), fire = shop.paint("fire", rgb(1, 0.8, 0.5), { rough: 0.5, glow: 0.75 }), { x: cx, z: cz, from, to, half } = CAVE, m = at(cx, 0, cz);
  /** How far inside the hollow a place lies, m; how high the rock about it stands: least on the side one looks in over, most at the back */
  const hollow = (x: number, z: number) => Math.min(half - Math.abs(z) + (noise(x * 0.5, z * 0.5, 1215) - 0.5) * 0.9, to - x + (noise(x * 0.5 + 9, z * 0.5, 1215) - 0.5) * 0.9);
  const tall = (x: number, z: number) => {
    const back = ease((x - 1.5) / 4), pier = ease((-4.6 - x) / 1.6);
    return (z > 0 ? 4.4 + 2.8 * back + 1.2 * pier : 1.55 + 4.9 * ease((x - 3) / 2.6) + 3.7 * pier) + 1.1 * (noise(x * 0.35 + 4, z * 0.35, 1216) - 0.5);
  };
  const beds = BEDS.map((up, k) => new Lay(11, 9, 0.5, (x, z) => {
    const wander = (noise(x * 0.45 + 7 * k, z * 0.45, 1217) - 0.5) * 0.55, body = -outside(x - 0.6, z, 8.6 - 0.12 * k, 7.6 - 0.12 * k, 2.6) + wander, room = -hollow(x, z) + 0.12 * k + wander * 0.6;
    // (the arch over the mouth and the slab over the back lie across the hollow)
    const arch = up > 3.6 && up < 5.6 ? 1.35 - Math.abs(x + 6.1 + 0.25 * Math.sin(z)) : -9, roof = up > 4.2 && up < 6.1 ? x - 0.4 - 0.5 * Math.sin(z * 0.8) : -9;
    return Math.min(body, Math.max(arch, roof, Math.min(room, (tall(x, z) - up) * 1.5)));
  }));
  // what the fire shows of it, and what it leaves dark
  const lit = (x: number, y: number, z: number): [number, number, number] => {
    const in1 = ease((hollow(x, z) + 0.5) / 0.5), deep = in1 * ease((x + 7) / 5), glow = Math.max(0, 1 - Math.hypot(x - FIRE[0], y - 1, z - FIRE[1]) / 6.4) ** 1.5, k = 1 - 0.72 * deep;
    return [k + 1.15 * glow * deep, k + 0.5 * glow * deep, k + 0.12 * glow * deep];
  };
  bedded(shop, wood, BEDS, beds, -0.7, { ...ROCK, seed: 83, m, light: lit, under: (k) => BEDS[k] > 3.6 && BEDS[k] < 6 });
  // the floor of it: trodden earth, bright about the fire
  const floor: Geo = new Lay(11, 9, 0.5, (x, z) => Math.min(hollow(x, z) + 0.4, x + 9.4 - 0.12 * z * z * 0.4)).surface(0, (x, z) => height(cx + x, cz + z) + 0.03);
  floor.c = [];
  for (let q = 0; q < floor.p.length; q += 3) { const [x, z] = [floor.p[q], floor.p[q + 2]], glow = Math.max(0, 1 - Math.hypot(x - FIRE[0], z - FIRE[1]) / 8.5) ** 1.4, k = 1 - 0.45 * ease((x + 8) / 5); floor.c.push(k + 0.85 * glow, k + 0.38 * glow, k + 0.05 * glow, 1); }
  shop.put(wood, floor, m, { tint: stain(0.8, 0.6, 0.38), pick: true });
  campFire(shop, wood, fire, at(cx + FIRE[0], base(cx + FIRE[0], cz + FIRE[1]), cz + FIRE[1], 0.3), 1.05, 7, 1.9);
  // a boulder either side of the mouth, flat stones before it, and spears stacked by the way in
  for (const [x, z, r] of [[14.9, -26.2, 1.6], [15.2, -13.4, 1.35]] as const) boardRock(shop, wood, x, base(x, z) - 0.1, z, r, r * 1.05, ROCK.dark, ROCK.pale, r * 40);
  for (const [k, [x, z, w]] of ([[12.6, -21.6, 1.5], [13.7, -17.9, 1.2], [10.6, -18.9, 0.95], [10.4, -22.4, 0.7]] as const).entries()) sawnBoard(shop, wood, sawnRound(x, z, w, 0.2, 90 + k, 12), base(x, z) + 0.12, 0.3, between(ROCK.dark, ROCK.pale, hash(k, 71)), 0.08);
  const rack = at(16.4, base(16.4, -14.9), -14.9, -Math.PI / 2);
  for (const [u, w] of [[-0.5, 0.3], [-0.1, 0.55], [0.35, 0.35], [0.1, 0.1]] as const) { strut(shop, wood, rack, [u, 0, w], [u * -0.3, 2.5, 0], 0.07, HONEY, 6); shop.put(wood, turn(new Profile([[0, 0.09], [0.4, 0]]), 5, 1), by(rack, u * -0.3, 2.45, 0), { tint: BONE }); }
  shop.finish();
};

const levels: Record<string, LevelDesign> = { "adventure.tree_tribe": perched(1.6, 0.92, 3), "adventure.tree_mammoths": perched(3.6, 2.35, 1), "adventure.sneaky_tribe": cave };
export default levels;
