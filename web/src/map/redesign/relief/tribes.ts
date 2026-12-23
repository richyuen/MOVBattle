// What the tribes' maps share: tents and totems, drums, idols, canoes and camp fires, birches in their autumn, rock in level beds and the pictures a tribe has
// left on it, the bones of what it has hunted, and the stones it has set up. (The tent and the totem are Tribal Hills' own, relief/maps/tribal_hills.ts, their
// colours here to be chosen.) Drawn only.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import { facing, grid, tube } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, cap, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BROWN, HONEY, by, slab, standing, strata, strut, tone } from "./joinery";
import { outward, within, type Lay } from "./lay";
import { BARK, BURNT, cutBoard, sawnRound } from "./scenery";
import { eased } from "./storeys";
import { ReliefShop, between, sawn, stain } from "./veneer";

export const HIDE = stain(0.96, 0.88, 0.7), CLAY = stain(0.84, 0.45, 0.25), TEAL = stain(0.2, 0.58, 0.54), OCHRE = stain(0.94, 0.7, 0.26), BONE = stain(0.97, 0.92, 0.8), SOOT = stain(0.24, 0.17, 0.13), EARTH = stain(0.62, 0.3, 0.16), POLE = stain(0.66, 0.45, 0.28);
const BIRCH = stain(0.95, 0.9, 0.8);

// ---- the camp ----------------------------------------------------------------------------------------------------------------------

/** A tent of hides on crossed poles, bands painted round it, its door toward the middle of the field unless told which way (`yaw`) */
export function tent(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, r: number, h: number, bands: readonly [Color3, Color3, Color3] = [CLAY, TEAL, OCHRE], yaw = Math.atan2(-x, -z)): void {
  const wide = (t: number) => r * (1 - 0.97 * t), dx = Math.sin(yaw), dz = Math.cos(yaw);
  shop.put(wood, turn(new Profile([[0, r], [h * 0.03, wide(0.03)], [h, r * 0.03]]), 22, 1), at(x, y, z, yaw), { tint: HIDE });
  for (const [a, b, tint] of [[0.1, 0.19, bands[0]], [0.33, 0.39, bands[1]], [0.52, 0.57, bands[2]]] as const) shop.put(wood, turn(new Profile([[h * a, wide(a) + 0.05], [h * b, wide(b) + 0.05]]), 22, 1), at(x, y, z, yaw), { tint });
  for (let k = 0; k < 4; k++) {
    const a = yaw + 0.5 + (k / 4) * Math.PI * 2;
    shop.put(wood, tube([new Vector3(x + Math.sin(a) * r * 0.22, y + h * 0.76, z + Math.cos(a) * r * 0.22), new Vector3(x - Math.sin(a) * r * 0.2, y + h * 1.17, z - Math.cos(a) * r * 0.2)], () => 0.07, 6), undefined, { tint: BARK });
  }
  shop.put(wood, cutBoard([[-r * 0.3, 0], [r * 0.3, 0], [0, h * 0.36]], 0.08), at(x + dx * r * 0.93, y + 0.02, z + dz * r * 0.93, yaw, 1, 1, 1, -Math.atan2(r, h)), { tint: BURNT });
}

/** A totem pole of turned drums, `r` m across the half, a bird with its wings out on top */
export function totem(shop: ReliefShop, wood: Paint, x: number, foot: number, z: number, r: number, drums: readonly Color3[] = [TEAL, OCHRE, CLAY, BONE], tall = 1): void {
  const yaw = Math.atan2(-x, -z), dx = Math.sin(yaw), dz = Math.cos(yaw), wing = Math.min(1, r / 0.5);
  let y = foot;
  drums.forEach((tint, k) => {
    const h = [1.3, 1.1, 1.2, 1][k % 4] * tall;
    shop.put(wood, turn(new Profile([[k ? 0 : -0.3, r * 0.86], [h * 0.12, r], [h * 0.86, r], [h, r * 0.86]]), 18, 1), at(x, y, z, yaw), { tint });
    for (const side of [-1, 1]) shop.put(wood, ballGeo(r * 0.17, 8), at(x + dx * r * 0.93 + dz * side * r * 0.38, y + h * 0.6, z + dz * r * 0.93 - dx * side * r * 0.38), { tint: BURNT });
    y += h;
  });
  for (const side of [-1, 1]) shop.put(wood, cutBoard([[0, 0], [1.7, 0.5], [2.3, 1.35], [1.5, 1.02], [0.9, 1.12], [0, 0.62]].map(([a, b]): Pt => [a * side * wing, b * wing]), 0.16), at(x + dz * side * r * 0.8, y - 0.95, z - dx * side * r * 0.8, yaw), { tint: CLAY });
  shop.put(wood, turn(new Profile([[0, r * 0.95], [0.25, r * 0.8], [0.62, 0]]), 16, 1), at(x, y, z), { tint: TEAL });
  shop.put(wood, turn(new Profile([[0, r * 0.26], [r * 1.1, 0]]), 10, 1), at(x + dx * r * 0.8, y - 0.4, z + dz * r * 0.8, yaw, 1, 1, 1, 100 * DEG), { tint: OCHRE });
}

/** A feather cut from a thin board, standing at the frame's foot, `h` m long */
export function feather(shop: ReliefShop, wood: Paint, m: Matrix, h: number, colour: Color3): void {
  standing(shop, wood, [[0.03, 0], [0.13, 0.34], [0.11, 0.8], [0, 1], [-0.11, 0.8], [-0.13, 0.34], [-0.03, 0]].map(([u, v]): Pt => [u * h, v * h]), 0.05, colour, m, { scorch: 0.03, back: true });
}

/** A carved post with a face on it and feathers standing round its crown: `r` m across the half, `h` m high to the crown */
export function idol(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, body: Color3, band: Color3, seed: number): void {
  shop.put(wood, turn(new Profile([[-0.3, r * 1.05], [h * 0.07, r * 1.05], [h * 0.09, r * 0.88], [h * 0.44, r * 0.84], [h * 0.47, r], [h * 0.93, r], [h, r * 0.82]]), 16, 1), m, { tint: body });
  for (const [t, tint] of [[0.17, band], [0.25, BONE], [0.33, band]] as const) shop.put(wood, turn(new Profile([[h * t, r * 0.92], [h * t + 0.13, r * 0.92]]), 16, 1), m, { tint });
  const face = (u: number, v: number, w: number, tall: number, deep: number, tint: Color3): void => shop.put(wood, eased(w, tall, deep, 0.04), by(m, u, h * v, r * 0.9), { tint });
  face(0, 0.8, r * 1.7, h * 0.055, r * 0.75, SOOT);
  face(0, 0.63, r * 0.36, h * 0.18, r * 0.8, band);
  face(0, 0.52, r * 1.15, h * 0.07, r * 0.5, BONE);
  for (const s of [-1, 1]) { shop.put(wood, ballGeo(r * 0.24, 8), by(m, s * r * 0.5, h * 0.74, r * 0.84), { tint: BONE }); shop.put(wood, ballGeo(r * 0.12, 6), by(m, s * r * 0.5, h * 0.74, r * 1.03), { tint: SOOT }); }
  for (let k = 0; k < 5; k++) feather(shop, wood, by(m, (k - 2) * r * 0.36, h * 0.95, (k % 2) * 0.06 - 0.03, 0, 0, (k - 2) * 0.3), h * (0.44 - 0.05 * Math.abs(k - 2)), k % 2 ? band : tone(BONE, seed + k));
}

/** A tom-tom standing on the ground: a painted shell `r` m across the half and `h` high, hides over both its ends laced to each other all round */
export function drum(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, shell: Color3): void {
  const lap = h * 0.17, n = r > 1 ? 14 : 9;
  shop.put(wood, turn(new Profile([[0, r * 0.93], [h * 0.5, r], [h, r * 0.93]]), n * 2, 2), m, { tint: shell });
  shop.put(wood, turn(new Profile([[h - lap, r * 0.99], [h - 0.05, r * 0.97], [h + 0.03, r * 0.9]]), n * 2, 1), m, { tint: HIDE });
  shop.put(wood, turn(new Profile([[-0.05, r * 0.95], [lap, r * 0.99]]), n * 2, 1), m, { tint: HIDE });
  const rim = (k: number, v: number): [number, number, number] => { const a = (k / n) * Math.PI * 2; return [Math.cos(a) * r * 1.02, v, Math.sin(a) * r * 1.02]; };
  for (let k = 0; k < n; k++) { strut(shop, wood, m, rim(k, lap * 0.7), rim(k + 0.5, h - lap * 0.7), 0.025 + r * 0.025, BONE); strut(shop, wood, m, rim(k + 0.5, h - lap * 0.7), rim(k + 1, lap * 0.7), 0.025 + r * 0.025, BONE); }
}

/** Flames `tall` m high from the frame's foot, cut from boards that cross, one pair within another */
export function flames(shop: ReliefShop, fire: Paint, m: Matrix, tall: number): void {
  const flame: Pt[] = [[-0.3, 0.1], [-0.42, 0.28], [-0.34, 0.56], [-0.22, 0.4], [-0.13, 0.7], [0.02, 1], [0.13, 0.62], [0.21, 0.76], [0.27, 0.44], [0.38, 0.6], [0.42, 0.26], [0.3, 0.1]];
  for (const [k, [s, tint]] of ([[1, stain(1, 0.42, 0.08)], [0.66, stain(1, 0.72, 0.16)]] as const).entries()) for (const way of [0.35, 0.35 + Math.PI / 2]) {
    const thick = tall * (0.05 + k * 0.045);
    standing(shop, fire, flame.map(([u, v]): Pt => [u * tall * 0.72 * s, v * tall * s]), thick, tint, at(0, 0, thick / 2).multiply(at(0, 0, 0, way + k * 0.4)).multiply(m), { scorch: tall * 0.02, side: tint, lip: tint, back: true });
  }
}

/** A fire in an iron-hard bowl of wood on a post `h` m high */
export function torch(shop: ReliefShop, wood: Paint, fire: Paint, m: Matrix, h: number, seed: number): void {
  strut(shop, wood, m, [0, -0.3, 0], [0, h - 0.4, 0], 0.26, tone(POLE, seed, 0.3), 8);
  for (const t of [0.3, 0.55]) shop.put(wood, turn(new Profile([[h * t, 0.17], [h * t + 0.14, 0.17]]), 10, 1), m, { tint: t < 0.4 ? CLAY : BONE });
  shop.put(wood, turn(new Profile([[h - 0.5, 0.14], [h - 0.3, 0.34], [h, 0.48]]), 12, 1), m, { tint: SOOT });
  flames(shop, fire, by(m, 0, h - 0.05, 0), 1.25);
}

/** A fire in a ring of stones `r` m across the half: crossed logs, and flames cut from boards, one within another. `fire` is a paint that shines of itself */
export function campFire(shop: ReliefShop, wood: Paint, fire: Paint, m: Matrix, r: number, seed: number, tall = 2.5): void {
  const n = Math.round(r * 5.2);
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, s = 0.42 + 0.14 * hash(seed + k, 1); shop.put(wood, eased(s * 1.5, 0.6 + 0.2 * hash(seed + k, 2), s * 1.25, 0.12), at(Math.cos(a) * r * 0.86, -0.15, Math.sin(a) * r * 0.86, -a + hash(seed + k, 3) * 0.5).multiply(m), { tint: tone(stain(0.6, 0.57, 0.56), seed + k, 0.4) }); }
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.4, q = r * 0.62; strut(shop, wood, m, [Math.cos(a) * q, 0.02, Math.sin(a) * q], [-Math.cos(a) * 0.2, 0.75, -Math.sin(a) * 0.2], 0.27, tone(BARK, seed + k, 0.4), 7); }
  flames(shop, fire, m, tall);
}

/** Something that sits and watches: a dog carved from a few turned pieces, `s` times a man's own size */
export function watcher(shop: ReliefShop, wood: Paint, m: Matrix, s: number, coat: Color3): void {
  const k = at(0, 0, 0, 0, s).multiply(m), part = (u: number, v: number, out: number, a: number, b: number, c: number, tint: Color3, lean = 0): void => shop.put(wood, ballGeo(1, 12), at(-u, v, out, 0, a, b, c, lean).multiply(k), { tint });
  shop.put(wood, eased(1.5, 0.36, 1.6, 0.08), at(0, -0.14, 0).multiply(k), { tint: stain(0.6, 0.57, 0.56) });
  part(0, 0.62, -0.28, 0.5, 0.46, 0.58, coat);
  part(0, 1.05, 0.1, 0.4, 0.72, 0.4, coat, 0.22);
  part(0, 1.82, 0.26, 0.38, 0.36, 0.4, coat);
  part(0, 1.72, 0.62, 0.2, 0.17, 0.3, tone(coat, 2, 0.5));
  part(0, 1.77, 0.9, 0.08, 0.07, 0.07, SOOT);
  for (const u of [-1, 1]) {
    strut(shop, wood, k, [u * 0.24, 1, 0.3], [u * 0.24, 0.25, 0.5], 0.22, coat, 7);
    shop.put(wood, turn(new Profile([[0, 0.14], [0.42, 0.01]]), 6, 1), by(k, u * 0.24, 2.06, 0.16, 0, 0, u * 0.25), { tint: tone(coat, 5, 0.5) });
    part(u * 0.17, 1.9, 0.58, 0.055, 0.06, 0.05, SOOT);
  }
  shop.put(wood, turn(new Profile([[1.36, 0.42], [1.5, 0.4]]), 14, 1), k, { tint: CLAY });
}

/** A hoop on a tall post with a web strung in it, feathers hanging from it: `h` m to its top */
export function dreamHoop(shop: ReliefShop, wood: Paint, m: Matrix, h: number): void {
  const r = h * 0.19, v = h - r;
  strut(shop, wood, m, [0, -0.3, -0.12], [0, h + 0.3, -0.12], 0.2, POLE, 8);
  shop.put(wood, tube(Array.from({ length: 21 }, (_, k) => { const a = (k / 20) * Math.PI * 2; return new Vector3(Math.cos(a) * r, v + Math.sin(a) * r, 0.05); }), () => 0.08, 6), m, { tint: EARTH });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, b = a + 0.375 * Math.PI * 2; strut(shop, wood, m, [Math.cos(a) * r, v + Math.sin(a) * r, 0.05], [Math.cos(b) * r, v + Math.sin(b) * r, 0.05], 0.035, BONE); }
  shop.put(wood, ballGeo(0.11, 8), by(m, 0, v, 0.05), { tint: TEAL });
  for (const [u, long, tint] of [[-0.62, 0.8, BONE], [0, 1.05, CLAY], [0.62, 0.8, BONE]] as const) { const top = v - Math.sqrt(1 - u * u) * r; strut(shop, wood, m, [u * r, top, 0.05], [u * r, top - 0.3, 0.05], 0.03, BONE); feather(shop, wood, by(m, u * r, top - 0.25, 0.05, 0, 0, Math.PI), long, tint); }
}

/** A hide stretched to dry in a frame of poles, `w` m wide and `h` high */
export function hideRack(shop: ReliefShop, wood: Paint, m: Matrix, w: number, h: number, seed: number): void {
  for (const s of [-1, 1]) strut(shop, wood, m, [s * w * 0.5, -0.3, 0], [s * w * 0.47, h + 0.25, 0], 0.12, tone(POLE, seed + s, 0.3), 7);
  for (const v of [0.3, h]) strut(shop, wood, m, [-w * 0.6, v, 0.06], [w * 0.6, v, 0.06], 0.1, tone(POLE, seed + v, 0.3), 7);
  const lap = h - 0.62;
  standing(shop, wood, [[-0.34, 0.04], [-0.46, 0.26], [-0.32, 0.45], [-0.4, 0.78], [-0.18, 1], [0, 0.91], [0.18, 1], [0.4, 0.78], [0.32, 0.45], [0.46, 0.26], [0.34, 0.04], [0, 0.15]].map(([u, v]): Pt => [u * w * 0.94, 0.42 + v * lap]), 0.05, tone(HIDE, seed, 0.2), by(m, 0, 0, 0.05), { scorch: 0.03, back: true });
  standing(shop, wood, Array.from({ length: 8 }, (_, k): Pt => { const a = (k / 8) * Math.PI * 2; return [Math.cos(a) * w * 0.13, 0.42 + lap * 0.55 + Math.sin(a) * w * 0.13]; }), 0.03, CLAY, by(m, 0, 0, 0.09), { scorch: 0.02 });
}

/** A jar, `r` m across the half and `h` high, a painted band about its shoulder */
export function jar(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, colour: Color3, band: Color3): void {
  const f = new Profile([[-0.05, r * 0.5], [h * 0.12, r * 0.62], [h * 0.52, r], [h * 0.8, r * 0.7], [h * 0.9, r * 0.5], [h, r * 0.62]]);
  shop.put(wood, turn(f, 16, 2), m, { tint: colour });
  shop.put(wood, turn(new Profile([[h, r * 0.44], [h + 0.015, r * 0.44]]), 12, 1), m, { tint: SOOT });
  for (const [a, b] of [[0.46, 0.54], [0.6, 0.64]]) shop.put(wood, turn(new Profile([[h * a, f.r(h * a) + 0.025], [h * b, f.r(h * b) + 0.025]]), 16, 1), m, { tint: band });
}

/** A dugout canoe lying along the frame's z, `long` m from tip to tip, both its ends turned up */
export function canoe(shop: ReliefShop, wood: Paint, m: Matrix, long: number, colour: Color3, band: Color3): void {
  const n = 12, deep = long * 0.085, keel = (t: number) => long * 0.1 * Math.abs(t) ** 3, wide = (t: number) => long * 0.105 * (1 - Math.abs(t) ** 2.8) + 0.02;
  const hull = (thin: number, lo = 0, hi = 8): Vector3[][] => Array.from({ length: n + 1 }, (_, k) => {
    const t = (k / n) * 2 - 1, w = Math.max(0.01, wide(t) - thin);
    return Array.from({ length: hi - lo + 1 }, (_, j) => { const a = ((j + lo) / 8) * Math.PI; return new Vector3(Math.cos(a) * w, keel(t) + deep * (1 - Math.sin(a) ** 0.8) + thin * Math.sin(a), t * (long / 2 - thin * 1.5)); });
  });
  const lip = (z: number) => keel((z / long) * 2) + deep;
  shop.put(wood, facing(grid(hull(0), false), (x, y, z) => [x, (y - lip(z)) * 2, 0]), m, { tint: colour });
  shop.put(wood, facing(grid(hull(0.07), false), (x, y, z) => [-x, (lip(z) - y) * 2, 0]), m, { tint: tone(colour, 1, 0).scale(0.62) });
  for (const s of [-1, 1]) shop.put(wood, tube(Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 - 1; return new Vector3(s * (wide(t) - 0.03), keel(t) + deep, t * long * 0.5); }), () => 0.06, 6), m, { tint: band });
  for (const t of [-0.42, 0, 0.42]) strut(shop, wood, m, [-wide(t), lip(t * long * 0.5) - 0.1, t * long * 0.5], [wide(t), lip(t * long * 0.5) - 0.1, t * long * 0.5], 0.13, HONEY);
  // (a paddle left lying across it)
  strut(shop, wood, m, [-0.3, deep + 0.1, -long * 0.16], [0.35, deep + 0.12, long * 0.13], 0.07, BROWN, 6);
}

// ---- what grows --------------------------------------------------------------------------------------------------------------------

/** A birch: a pale stem with dark rings on it, its crown `r` m across the half and `tall` times as high as wide, hung `stem` m over the ground */
export function birch(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, r: number, stem: number, colour: Color3, seed: number, tall = 1): void {
  const m = at(x, y, z, hash(seed, 1) * 6), q = 0.13 + r * 0.045, f = new Profile([[-0.25, q * 1.35], [stem + r * 0.35, q]]);
  shop.put(satin, turn(f, 8, 1), m, { tint: BIRCH });
  for (let k = 0; k < 3; k++) { const v = stem * (0.16 + 0.27 * k + 0.12 * hash(seed + k, 2)); shop.put(satin, turn(new Profile([[v, f.r(v) + 0.012], [v + 0.06 + 0.05 * hash(seed + k, 3), f.r(v) + 0.01]]), 8, 1), m, { tint: SOOT }); }
  shop.put(satin, ballGeo(1, 20), at(x, y + stem + r * tall * 0.93, z, hash(seed, 4) * 6, r, r * tall, r, (hash(seed, 5) - 0.5) * 0.3, (hash(seed, 6) - 0.5) * 0.3), { tint: colour });
}

// ---- rock ------------------------------------------------------------------------------------------------------------------------------

/** What a mountain of many beds is sawn from, one on another from its foot up, and over again */
export const SHALES: readonly Color3[] = [stain(0.47, 0.46, 0.53), stain(0.62, 0.59, 0.62), stain(0.8, 0.72, 0.62), stain(0.55, 0.53, 0.59), stain(0.72, 0.53, 0.42), stain(0.68, 0.64, 0.64), stain(0.51, 0.49, 0.56), stain(0.84, 0.77, 0.68)];

/** What rock is sawn from: no two beds of one shade; or each bed's own colour, from the lowest up and over again */
export interface Rock {
  dark: Color3; pale: Color3; seed: number; scorch?: number; beds?: readonly Color3[];
  /** Where it stands, if its lays are drawn about a middle of its own; how much light a place on it has (a fire's, a cave's dark); which beds are seen from below */
  m?: Matrix; light?: (x: number, y: number, z: number) => [number, number, number]; under?: (k: number) => boolean;
}

/**
 * Rock in level beds lying one on another, each a board sawn to outlines of its own. `tops` is how high each bed's top lies, from the lowest up, and `lays` how
 * far in from its edge a place on it lies, over 0 inside; the lowest goes down to `foot`.
 */
export function bedded(shop: ReliefShop, wood: Paint, tops: number[], lays: Lay[], foot: number, { dark, pale, seed, scorch = 0.1, beds, m, light, under }: Rock): void {
  const put = (g: Geo, tint: Color3): void => { if (light) { g.c = []; for (let q = 0; q < g.p.length; q += 3) g.c.push(...light(g.p[q], g.p[q + 1], g.p[q + 2]), 1); } shop.put(wood, g, m, { tint }); };
  tops.forEach((top, k) => {
    const c = beds ? beds[(seed + k) % beds.length] : between(dark, pale, hash(seed + k, 3)), side = between(BURNT, c, 0.7), low = k ? tops[k - 1] - 0.03 : foot;
    for (const l of lays[k].over(0, 1.6, 0.05)) {
      // (a tongue too thin for a burnt edge on either side has none)
      const out = outward(l), thin = l.map(([x, z], j) => !within(l, x - out[j][0] * scorch * 2, z - out[j][1] * scorch * 2)), inner = l.map(([x, z], j): Pt => (thin[j] ? [x, z] : [x - out[j][0] * scorch, z - out[j][1] * scorch])), lip: Geo = { p: [], i: [] };
      l.forEach((a, j) => { const n = (j + 1) % l.length, b = l[n], d = inner[j], e = inner[n], q = lip.p.length / 3; if (!thin[j] && !thin[n]) lip.p.push(a[0], top - scorch * 0.4, a[1], b[0], top - scorch * 0.4, b[1], e[0], top, e[1], d[0], top, d[1]), lip.i.push(q, q + 1, q + 2, q, q + 2, q + 3); });
      put(cap(inner, top), c);
      put(cap(l, top - scorch * 0.4), c);
      put(facing(lip, () => [0, 1, 0]), between(BURNT, side, 0.45));
      put(sawn(l, top - scorch * 0.4, low), side);
      if (under?.(k)) put(cap(l, low, true), side);
    }
  });
}

// ---- bones, and stones the tribe has set up ---------------------------------------------------------------------------------------------

/** A long bone lying along the frame's u, `long` m from knob to knob */
export function bone(shop: ReliefShop, wood: Paint, m: Matrix, long: number, seed: number): void {
  const t = long * 0.09, tint = tone(BONE, seed, 0.16);
  strut(shop, wood, m, [-long * 0.42, t, 0], [long * 0.42, t, 0], t * 1.3, tint, 7);
  for (const s of [-1, 1]) for (const z of [-1, 1]) shop.put(wood, ballGeo(t * 0.95, 8), by(m, s * long * 0.45, t * 0.95, z * t * 0.62), { tint });
}

/** The skull of a horned beast, `w` m from horn to horn, its chin at the frame's foot */
export function skull(shop: ReliefShop, wood: Paint, m: Matrix, w: number, seed: number): void {
  const k = w / 1.6, tint = tone(BONE, seed, 0.1), lay = (l: Pt[], out: number, thick: number, c: Color3): void => standing(shop, wood, l.map(([u, v]): Pt => [u * k, v * k]), thick * k, c, by(m, 0, 0, out * k), { scorch: 0.03 * k, back: true });
  lay([[-0.13, 0], [0.13, 0], [0.2, 0.3], [0.36, 0.62], [0.4, 0.86], [0.2, 1.02], [-0.2, 1.02], [-0.4, 0.86], [-0.36, 0.62], [-0.2, 0.3]], 0.2, 0.36, tint);
  for (const s of [-1, 1]) {
    lay([[0.12, 0.68], [0.29, 0.62], [0.31, 0.78], [0.17, 0.82]].map(([u, v]): Pt => [u * s, v]), 0.23, 0.05, SOOT);
    shop.put(wood, tube([[0.34, 0.9, 0], [0.62, 0.9, 0.06], [0.8, 1.12, 0.12], [0.76, 1.42, 0.14]].map(([u, v, o]) => new Vector3(-u * s * k, v * k, o * k)), (t) => (0.1 - 0.075 * t) * k, 7, 3), m, { tint: tone(stain(0.62, 0.5, 0.38), seed + s, 0.3) });
  }
}

/** What is left of a great beast: its ribs standing in pairs under the ridge of its back, all in a ring `r` m across the half; its skull before them */
export function carcass(shop: ReliefShop, wood: Paint, m: Matrix, r: number, seed: number): void {
  const high = (t: number) => r * (0.92 - 0.3 * t * t), out = (t: number) => t * r * 0.72 - r * 0.14;
  shop.put(wood, tube(Array.from({ length: 9 }, (_, k) => { const t = (k / 8) * 2 - 1; return new Vector3(0, high(t) + 0.04, out(t * 1.08)); }), () => 0.13, 7), m, { tint: tone(BONE, seed) });
  for (let k = 0; k < 6; k++) {
    const t = (k / 5) * 2 - 1, w = r * (0.72 - 0.16 * t * t), h = high(t);
    shop.put(wood, ballGeo(0.2, 8), by(m, 0, h + 0.1, out(t)), { tint: tone(BONE, seed + k, 0.1) });
    for (const s of [-1, 1]) shop.put(wood, tube([[0, h, 0], [w * 0.6, h * 1.02, 0.04], [w, h * 0.58, 0.1], [w * 0.84, h * 0.2, 0.14], [w * 0.66, -0.12, 0.1]].map(([u, v, o]) => new Vector3(u * s, v, out(t) + o)), (q) => 0.12 - 0.05 * q, 7, 3), m, { tint: tone(BONE, seed + k * 2 + s, 0.2) });
  }
  skull(shop, wood, by(m, 0, -0.05, r * 0.86, 0.15, -0.3), r * 0.8, seed);
}

/**
 * A mammoth's skull hung over the mouth of a cave, so that whoever goes in goes in between its tusks: `w` m across the half is the mouth, the frame at its
 * sill. The tribe has painted its brow.
 */
export function mammothGate(shop: ReliefShop, wood: Paint, m: Matrix, w: number): void {
  const k = w / 2.5, both = (l: Pt[]): Pt[] => [...l, ...l.slice(l[0][0] ? 0 : 1, l[l.length - 1][0] ? undefined : -1).reverse().map(([u, v]): Pt => [-u, v])];
  const lay = (l: Pt[], out: number, thick: number, tint: Color3, scorch = 0.08): void => standing(shop, wood, l.map(([u, v]): Pt => [u * k, v * k]), thick, tint, by(m, 0, 0, out), { scorch });
  const round = (u: number, v: number, a: number, b: number, n = 14, turned = 0): Pt[] => Array.from({ length: n }, (_, j): Pt => { const t = (j / n) * Math.PI * 2, p = Math.cos(t) * a, q = Math.sin(t) * b; return [u + p * Math.cos(turned) - q * Math.sin(turned), v + p * Math.sin(turned) + q * Math.cos(turned)]; });
  lay(both([[0, 9.3], [0.95, 9.2], [1.95, 8.7], [2.7, 7.8], [2.86, 6.9], [2.55, 6.2], [3.15, 5.8], [3.68, 5.1], [3.6, 4.3], [3.5, 3.5], [3.42, 2.75], [3, 2.45], [2.52, 2.62], [2.38, 3.5], [2.05, 4.25], [1.2, 4.62], [0, 4.5]]), 0.95, 1.5, BONE);
  // (its brow and its cheeks stand out a board's thickness more)
  lay(both([[0, 8.95], [0.85, 8.88], [1.75, 8.42], [2.38, 7.6], [2.42, 7.12], [1.6, 7.3], [0.78, 6.98], [0, 7.06]]), 1.25, 0.32, tone(BONE, 4, 0.1));
  for (const s of [-1, 1]) {
    lay(round(s * 1.62, 6.42, 0.72, 0.56, 14, s * 0.35), 1.02, 0.08, SOOT, 0.04);
    lay([[2.4, 5.72], [3.05, 5.52], [3.38, 5], [3.3, 4.5], [2.72, 4.62], [2.3, 5.1]].map(([u, v]): Pt => [u * s, v]), 1.18, 0.24, tone(BONE, 7 + s, 0.12));
    // the tusks: out of their sockets, over the heads of whoever goes in, and up again at the ends
    const tusk = [[2.95, 3.7, 0.5], [3.02, 3.05, 1.5], [3.5, 2.85, 3], [4.05, 3.35, 4.5], [3.95, 4.55, 5.6], [3.2, 5.9, 5.9]].map(([u, v, o]) => new Vector3(-u * s * k, v * k, o * k));
    shop.put(wood, tube(tusk, (t) => (0.46 - 0.4 * t ** 1.5) * k, 12, 4), m, { tint: stain(1, 0.94, 0.78) });
    for (const [j, c] of [[1, CLAY], [2, OCHRE]] as const) { const p = tusk[j], q = tusk[j + 1], d = q.subtract(p).normalize().scale(0.16); shop.put(wood, tube([p.subtract(d), p.add(d)], () => (j === 1 ? 0.5 : 0.44) * k, 12), m, { tint: c }); }
  }
  lay([[-0.62, 5.72], [-0.4, 6.05], [0, 5.86], [0.4, 6.05], [0.62, 5.72], [0.3, 5.12], [0, 5.3], [-0.3, 5.12]], 1.02, 0.08, SOOT, 0.04);
  // (a sun on its brow, and a row of dots over either eye)
  lay(round(0, 8.02, 0.42, 0.42, 16), 1.31, 0.07, CLAY, 0.03);
  for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2, d = 0.13; lay([[Math.cos(a - d) * 0.54, 8.02 + Math.sin(a - d) * 0.54], [Math.cos(a) * 0.82, 8.02 + Math.sin(a) * 0.82], [Math.cos(a + d) * 0.54, 8.02 + Math.sin(a + d) * 0.54]], 1.3, 0.06, CLAY, 0.02); }
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) lay(round(s * (1.08 + j * 0.32), 7.78 - j * 0.09 - (j === 3 ? 0.08 : 0), 0.11, 0.11, 9), 1.3, 0.06, j % 2 ? CLAY : OCHRE, 0.02);
}

/** The underside of what lies on others, for whoever looks up at it */
export function soffit(shop: ReliefShop, wood: Paint, m: Matrix, outline: Pt[], y: number, colour: Color3): void {
  shop.put(wood, cap(outline, y, true), m, { tint: between(BURNT, colour, 0.6) });
}

/** Three stones set on end and a great flat one laid over them, `r` m across the half and `h` m to its underside, in the beds of the rock they come from */
export function dolmen(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, beds: readonly Color3[], seed: number): void {
  const tint = (_t: number, k: number): Color3 => beds[(seed + k) % beds.length];
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; strata(shop, wood, at(Math.cos(a) * r * 0.6, 0, Math.sin(a) * r * 0.6, -a, 1, 1, 1, 0, 0.05).multiply(m), h, 0.5, seed + k * 7, (t) => [slab(0, 0, r * (0.23 - 0.03 * t), r * (0.38 - 0.08 * t), 0.14, seed + k, 16)], tint); }
  const table = at(0, h - 0.05, 0, 0.3, 1, 1, 1, 0.05, 0.04).multiply(m), flat = (t: number): Pt[] => sawnRound(0, 0, r * (1.03 - 0.2 * Math.abs(t - 0.4)), 0.22, seed + 5, 22);
  strata(shop, wood, table, r * 0.36, 0.28, seed + 31, (t) => [flat(t)], tint, 0);
  soffit(shop, wood, table, flat(0.15), 0.01, tint(0, 31));
}

/** A boulder that has lost its corners, `r` m across the half and `h` high, in the beds of the rock it comes from */
export function boulder(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, beds: readonly Color3[], seed: number): void {
  const belly = 0.34 + 0.2 * hash(seed, 21), lean = hash(seed, 24) * 6.3, body = sawnRound(0, 0, 1, 0.3, seed, 15);
  // (one body sawn through its beds, and it leans over to one side, so that they do not lie in rings)
  strata(shop, wood, m, h, 0.32, seed, (t, k) => {
    const off = r * 0.26 * Math.max(0, t - belly), q = r * (0.97 + 0.06 * hash(seed + k, 25)) * (t < belly ? 0.92 + 0.14 * (t / belly) : 1.06 * Math.sqrt(1 - 0.88 * ((t - belly) / (1 - belly)) ** 2.6));
    return [body.map(([x, z]): Pt => [Math.cos(lean) * off + x * q, Math.sin(lean) * off + z * q])];
  }, (_t, k) => beds[(seed + k) % beds.length]);
}

/**
 * A boulder whittled from one block: every cut of the knife a flat face with a burnt edge. It is `r` m across the half and stands `h` m over the frame's foot, with
 * some of it under that.
 */
export function whittled(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, colour: Color3, seed: number, cuts = 30): void {
  const up = h * 0.62, mid = h - up, wide = 3 * Math.max(r, h), g: Geo & { c: number[] } = { p: [], i: [], c: [] };
  // (its faces look evenly every way, as the seeds of a sunflower lie, and then each a little its own)
  const faces = Array.from({ length: cuts }, (_, k) => {
    const y = 1 - (2 * (k + 0.5)) / cuts + (hash(seed + k, 31) - 0.5) * 0.14, a = k * 2.4 + seed + (hash(seed + k, 32) - 0.5) * 0.8, q = Math.sqrt(Math.max(0, 1 - y * y)), n = new Vector3(Math.cos(a) * q, y, Math.sin(a) * q).normalize();
    return { n, far: Math.hypot(n.x * r, n.y * up, n.z * r) * (0.87 + 0.13 * hash(seed + k, 33)) };
  });
  faces.forEach(({ n, far }, k) => {
    const u = Vector3.Cross(n, Math.abs(n.y) < 0.9 ? Vector3.Up() : Vector3.Right()).normalize(), w = Vector3.Cross(n, u);
    let face = ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map(([a, b]) => n.scale(far).addInPlace(u.scale(a * wide)).addInPlace(w.scale(b * wide)));
    faces.forEach((o, j) => {
      if (j !== k) face = face.flatMap((a, i) => { const b = face[(i + 1) % face.length], p = Vector3.Dot(o.n, a) - o.far, q = Vector3.Dot(o.n, b) - o.far, l = p <= 0 ? [a] : []; if (p <= 0 !== q <= 0) l.push(Vector3.Lerp(a, b, p / (p - q))); return l; });
    });
    if (face.length < 3 || face.every((a) => a.y < -mid - 0.4)) return;
    const c = face.reduce((a, b) => a.add(b), Vector3.Zero()).scale(1 / face.length), e = g.p.length / 3, s = face.length, rim = 0.05 + r * 0.016, lit = 0.9 + 0.13 * hash(seed + k, 34) + 0.07 * n.y;
    for (const [inner, tint] of [[false, lit * 0.62], [true, lit]] as const) for (const a of face) { const p = inner ? Vector3.Lerp(a, c, Math.min(0.4, rim / (Vector3.Distance(a, c) || 1))) : a; g.p.push(p.x, p.y + mid, p.z); g.c.push(tint, tint, tint, 1); }
    for (let i = 0; i < s; i++) { const j = (i + 1) % s; g.i.push(e + i, e + j, e + s + i, e + s + i, e + j, e + s + j); if (i > 1) g.i.push(e + s, e + s + i - 1, e + s + i); }
  });
  shop.put(wood, facing(g, (x, y, z) => [x, y - mid, z]), m, { tint: colour });
}

/** A ladder of poles from one place in a frame to another, `w` m wide */
export function ladder(shop: ReliefShop, wood: Paint, m: Matrix, a: [number, number, number], b: [number, number, number], w: number, seed: number): void {
  const n = Math.round((b[1] - a[1]) / 0.42), on = (t: number, u: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t + u, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (const s of [-1, 1]) strut(shop, wood, m, on(0, (s * w) / 2), on(1.09, s * w * 0.42), 0.13, tone(POLE, seed + s, 0.3), 7);
  for (let k = 1; k < n; k++) strut(shop, wood, m, on(k / n, -w * 0.56), on(k / n, w * 0.56), 0.08, tone(HONEY, seed + k, 0.3), 5);
}

/** What is left of a felled tree, its rings showing, `r` m across the half */
export function stump(shop: ReliefShop, wood: Paint, m: Matrix, r: number, h: number, seed: number): void {
  shop.put(wood, turn(new Profile([[-0.3, r * 1.3], [h * 0.2, r * 1.04], [h, r * 0.95]]), 14, 2), m, { tint: tone(BARK, seed, 0.3) });
  for (const [q, up, c] of [[0.86, 0.02, HONEY], [0.6, 0.035, tone(HONEY, 3, 0.1).scale(0.8)], [0.52, 0.05, HONEY], [0.2, 0.065, tone(HONEY, 3, 0.1).scale(0.8)]] as const) shop.put(wood, turn(new Profile([[h - 0.02, r * q], [h + up, r * q]]), 14, 1), m, { tint: c });
}

/** Logs piled to dry along the frame's z, `long` m of them, three rows high */
export function logPile(shop: ReliefShop, wood: Paint, m: Matrix, long: number, r: number, seed: number): void {
  for (let j = 0; j < 3; j++) for (let k = 0; k < 3 - j; k++) {
    const n = seed + j * 3 + k, u = (k - (2 - j) / 2) * r * 2.05, y = r * 0.92 + j * r * 1.74, l = long * (0.92 + 0.16 * hash(n, 1)), z = (hash(n, 2) - 0.5) * 0.2;
    strut(shop, wood, m, [u, y, z - l / 2], [u, y, z + l / 2], r * 2, tone(BROWN, n, 0.5), 10);
    for (const s of [-1, 1]) strut(shop, wood, m, [u, y, z + (s * l) / 2], [u, y, z + s * (l / 2 + 0.04)], r * 1.66, tone(HONEY, n, 0.2), 10);
  }
}

// ---- the pictures ------------------------------------------------------------------------------------------------------------------------

const MAMMOTH: Pt[] = [
  [-1.9, 0], [-1.98, 1.1], [-2.3, 1.55], [-2.62, 1.9], [-3.02, 1.5], [-3.3, 0.75], [-3.7, 0.3], [-4.25, 0.3], [-4.45, 0.62], [-4.2, 0.72], [-3.95, 0.62], [-3.72, 0.95], [-3.62, 1.8], [-3.6, 2.7], [-3.42, 3.5], [-2.95, 4.05], [-2.35, 4], [-1.9, 3.66],
  [-1.25, 4.15], [-0.3, 4.38], [0.8, 4.05], [1.8, 3.4], [2.4, 2.6], [2.75, 1.9], [3.05, 1.05], [2.86, 1.02], [2.52, 1.62], [2.42, 1.1], [2.36, 0], [1.5, 0], [1.42, 0.95], [1, 1.16], [0.62, 0.86], [0.2, 1.14], [-0.2, 0.86], [-0.62, 1.12], [-0.96, 0.95], [-1.05, 0],
];
const TUSK: Pt[] = [[-3.3, 2], [-3.75, 1.45], [-4.4, 1.3], [-5, 1.6], [-5.2, 2.1], [-5.02, 2.12], [-4.8, 1.8], [-4.35, 1.62], [-3.95, 1.75], [-3.6, 2.2]];
const DEER: Pt[] = [
  [-0.7, 0], [-0.62, 0.7], [-0.78, 1.15], [-1.1, 1.62], [-1.42, 1.6], [-1.44, 1.76], [-1.14, 1.92], [-1.3, 2.3], [-1.62, 2.44], [-1.56, 2.54], [-1.26, 2.46], [-1.22, 2.76], [-1.12, 2.76], [-1.1, 2.34], [-0.98, 1.98], [-0.8, 2.3], [-0.56, 2.52], [-0.5, 2.44], [-0.68, 2.2], [-0.86, 1.82],
  [-0.6, 1.36], [0.6, 1.34], [0.92, 1.46], [0.9, 1.2], [0.8, 0.7], [0.86, 0], [0.7, 0], [0.58, 0.62], [-0.44, 0.66], [-0.56, 0],
];

/** A hand held up in greeting, as a painter leaves his on a wall: a metre high */
export const HAND: Pt[] = [[-0.2, 0], [0.2, 0], [0.27, 0.3], [0.47, 0.5], [0.4, 0.6], [0.23, 0.5], [0.27, 0.9], [0.16, 0.93], [0.09, 0.57], [0.07, 1.02], [-0.05, 1.02], [-0.06, 0.57], [-0.15, 0.94], [-0.26, 0.9], [-0.2, 0.5], [-0.33, 0.77], [-0.43, 0.7], [-0.29, 0.34]];

/**
 * A hunt as the tribe painted it, each figure cut from a thin board and laid on a flat of rock: fifteen metres wide and eight high, its foot at the frame's. A
 * mammoth and her calf come from the right, spearmen from the left under the sun, and the painters have signed it with their hands.
 */
export function huntPicture(shop: ReliefShop, wood: Paint, m: Matrix): void {
  const put = (outline: Pt[], tint: Color3, u: number, v: number, s: number, out = 0, thick = 0.09, flip = 1): void => standing(shop, wood, outline.map(([a, b]): Pt => [u + a * s * flip, v + b * s]), thick, tint, by(m, 0, 0, out + thick), { scorch: 0.045 });
  const stroke = (a: Pt, b: Pt, w: number, tint: Color3, out = 0): void => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, p = (-dy / l) * w * 0.5, q = (dx / l) * w * 0.5; put([[a[0] - p, a[1] - q], [b[0] - p, b[1] - q], [b[0] + p, b[1] + q], [a[0] + p, a[1] + q]], tint, 0, 0, 1, out); };
  const round = (r: number, n = 14): Pt[] => Array.from({ length: n }, (_, k): Pt => [Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r]);
  const RED = stain(0.62, 0.26, 0.13), INK = stain(0.25, 0.16, 0.12);
  // (the ground they run on)
  for (let k = 0; k < 9; k++) stroke([-7.4 + k * 1.65, 0.62 + 0.16 * (k % 2)], [-5.85 + k * 1.65, 0.78 - 0.16 * (k % 2)], 0.12, EARTH);
  put(MAMMOTH, RED, 3.1, 0.95, 1.2);
  put(TUSK, BONE, 3.1, 0.95, 1.2, 0.09);
  put(round(0.13), BONE, 3.1 - 3.05 * 1.2, 0.95 + 3.05 * 1.2, 1, 0.09);
  put(MAMMOTH, tone(RED, 3, 0.5), 6.35, 0.92, 0.42, 0.1);
  for (const [u, v, s, up] of [[-6.5, 0.95, 1, 0.5], [-4.95, 0.92, 1.08, 0.24], [-3.35, 0.95, 0.94, 0.72]] as const) {
    const p = (a: number, b: number): Pt => [u + a * s, v + b * s], c = Math.cos(up) * 1.15, q = Math.sin(up) * 1.15;
    stroke(p(-0.42, 0), p(-0.02, 0.86), 0.15, INK); stroke(p(0.46, 0.04), p(0.02, 0.86), 0.15, INK);
    stroke(p(0, 0.76), p(0.1, 1.5), 0.24, INK); stroke(p(0.1, 1.4), p(-0.44, 1.12), 0.12, INK); stroke(p(0.1, 1.42), p(0.5, 1.56), 0.12, INK);
    put(round(0.18, 10), INK, ...p(0.15, 1.78), s);
    stroke(p(0.4 - c, 1.55 - q), p(0.4 + c, 1.55 + q), 0.07, EARTH, 0.09);
  }
  put(round(0.62, 18), OCHRE, -5.3, 6.1, 1);
  for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; stroke([-5.3 + Math.cos(a) * 0.82, 6.1 + Math.sin(a) * 0.82], [-5.3 + Math.cos(a) * 1.26, 6.1 + Math.sin(a) * 1.26], 0.16, OCHRE); }
  put(DEER, EARTH, -2.05, 4.35, 0.78, 0, 0.09, -1);
  put(DEER, tone(EARTH, 4, 0.5), -0.3, 4.75, 0.6, 0, 0.09, -1);
  for (const [k, [u, v, tint]] of ([[5.2, 6.75, BONE], [6.2, 6.4, OCHRE], [4.35, 7.15, RED]] as const).entries()) {
    put(round(0.24, 10), tint, u, v, 1);
    for (let j = 0; j < 5; j++) { const a = (j === 0 ? -0.1 : 0.42 + j * 0.34) + k * 0.1, l = j === 0 ? 0.46 : 0.6; stroke([u + Math.cos(a) * 0.16, v + Math.sin(a) * 0.16], [u + Math.cos(a) * l, v + Math.sin(a) * l], 0.11, tint); }
  }
}
