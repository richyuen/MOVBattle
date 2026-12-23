// What the two Viking maps are furnished with (relief/maps/viking.ts, viking_sandbox.ts): firs and rocks under snow, ice in blocks, shards, crystals and columns,
// round shields, dragons sawn from board, stones cut with runes, a longship, a hall, tents. A thing that stands many times over (a fir, a shield) is made once and set down again and again.
// The snow farm (relief/maps/farmer_snow.ts) has the snow on its things from here too (`ragged`, `icing`, `ridge`, `snowRoof`); its firs and its lanterns are its own.
import { Matrix, Vector3, type Color3 } from "@babylonjs/core";
import { facing, grid, tube } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, cap, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BROWN, CREAM, HONEY, by, door, pane, pitched, planks, standing, strata, strut, tone } from "./joinery";
import { along, areaOf, noise, outward } from "./lay";
import { BARK, BURNT, sawnRound } from "./scenery";
import { ReliefShop, between, stain } from "./veneer";

export const WHITE = stain(0.97, 0.98, 1), SHADE = stain(0.84, 0.9, 0.97), GREY = stain(0.5, 0.52, 0.57), PALE = stain(0.7, 0.71, 0.74);
/** Ice from the thick of it to its thin edge */
export const DEEP = stain(0.42, 0.7, 0.82), MIDDLE = stain(0.6, 0.83, 0.91), THIN = stain(0.82, 0.95, 0.98);
/** What a Northman paints with: neither army's colour */
export const OCHRE = stain(0.93, 0.68, 0.3), TEAL = stain(0.24, 0.5, 0.47), PLUM = stain(0.52, 0.3, 0.44);
const PINE = stain(0.13, 0.4, 0.3), PINE_PALE = stain(0.24, 0.53, 0.4), PLAIN = stain(1, 1, 1);

/** Several pieces as one, each with its colour in its corners */
export function gather(parts: Array<[g: Geo, m: Matrix, tint: Color3]>): Geo {
  const all: Geo = { p: [], i: [], c: [] }, v = new Vector3();
  for (const [g, m, t] of parts) {
    const n = all.p.length / 3;
    for (let q = 0, k = 0; q < g.p.length; q += 3, k += 4) {
      Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v);
      all.p.push(v.x, v.y, v.z);
      all.c!.push((g.c?.[k] ?? 1) * t.r, (g.c?.[k + 1] ?? 1) * t.g, (g.c?.[k + 2] ?? 1) * t.b, 1);
    }
    for (const q of g.i) all.i.push(q + n);
  }
  return all;
}

// ---- snow on things ------------------------------------------------------------------------------------------------------------

/** How far down snow has slid at a bearing round a thing, between -1 and 1 */
export const ragged = (seed: number) => (a: number): number => Math.sin(a * 3 + hash(seed, 71) * 6) * 0.5 + Math.sin(a * 5 + hash(seed, 72) * 6) * 0.35 + Math.sin(a * 8 + hash(seed, 73) * 6) * 0.15;

/** Snow over a turned thing from a wandering edge `lo` up to `hi`, or over its crown where `hi` is not given, `off` thick */
export function icing(f: Profile, lo: (a: number) => number, off: number, seg: number, n: number, hi?: number): Geo {
  const rows: Vector3[][] = [], end = hi ?? f.hi, at1 = (a: number, y: number, r: number) => new Vector3(Math.sin(a) * r, y, Math.cos(a) * r), turned = (of: (a: number) => Vector3) => rows.push(Array.from({ length: seg }, (_, k) => of((k / seg) * Math.PI * 2)));
  turned((a) => at1(a, lo(a) - off * 0.3, f.r(lo(a)) - off * 0.5));
  // (rows crowd toward a crown, which closes round)
  for (let s = 0; s < n; s++) { const t = hi === undefined ? Math.sin(((s / n) * Math.PI) / 2) : s / n; turned((a) => { const y = lo(a) + (end - lo(a)) * t; return at1(a, y + off * t, f.r(y) + off); }); }
  if (hi === undefined) turned(() => new Vector3(0, end + off, 0)); else turned((a) => at1(a, end, f.r(end) - off * 0.5));
  return facing(grid(rows, true), (x, _y, z) => [x, 0.4, z]);
}

/** Firs 1 m high to plant from: of three tiers with the snow lying on each, their skirts low or carried on a bare stem */
const NURSERY: Geo[] = [];
function raised(kind: number, bare: boolean): Geo {
  const n = kind * 2 + (bare ? 1 : 0);
  if (NURSERY[n]) return NURSERY[n];
  const r = bare ? 0.21 : 0.29, stem = bare ? 0.36 : 0.13, tall = 1 - stem, seg = 13, green = between(PINE, PINE_PALE, kind / 5), parts: Array<[Geo, Matrix, Color3]> = [[turn(new Profile([[-0.05, r * 0.17], [stem + 0.12, r * 0.14]]), 7, 1), at(0, 0, 0), BARK]];
  ([[0, 1, 0.48], [0.31, 0.77, 0.41], [0.6, 0.53, 0.4]] as const).forEach(([from, wide, long], k) => {
    const w = r * wide, t = tall * long, f = new Profile([[0, w * 0.35], [t * 0.04, w * 0.98], [t * 0.11, w * 0.95], [t * 0.55, w * 0.46], [t, 0]]), slid = ragged(n * 9 + k * 7), up = at(0, stem + tall * from, 0);
    parts.push([turn(f, seg, 1), up, green], [icing(f, (a) => t * (0.36 + 0.1 * slid(a)), 0.0155, seg, k < 2 ? 2 : 3, k < 2 ? t * 0.76 : undefined), up, WHITE]);
  });
  return (NURSERY[n] = gather(parts));
}
/** A fir under snow, `h` m high; `bare` where men walk, who must be seen under its skirts */
export function fir(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, seed: number, bare = false): void {
  shop.put(satin, raised(Math.floor(hash(seed, 3) * 5), bare), at(x, y, z, hash(seed, 1) * 6, h, h, h, (hash(seed, 2) - 0.5) * 0.06), { tint: tone(PLAIN, seed, 0.1) });
}

/** A rock of beds stepping in toward its head, `r` m across the half and `h` high, a cushion of snow on the topmost and a lick of it on a ledge or two; a lesser one beside it */
export function snowRock(shop: ReliefShop, wood: Paint, wool: Paint, x: number, y: number, z: number, r: number, h: number, seed: number, dark = GREY, pale = PALE): void {
  for (const [q, dx, dz, up] of [[0.94, -0.06, 0.04, 1], [0.42, 0.62, -0.5, 0.45]]) {
    const n = 24, R = r * q, H = h * up, round = sawnRound(0, 0, R, 0.3, seed + q * 10, n), m = at(x + dx * r, y, z + dz * r, hash(seed, 2) * 6, 1, 1, 1, 0.06), beds = Math.max(2, Math.round((H * 0.8) / 0.42));
    const plan = (t: number, k: number): Pt[] => { const w = along([[0, 1], [0.5, 0.9], [1, 0.6]], t) * (0.95 + 0.08 * hash(seed + k, 4)), a = (hash(seed + k, 6) - 0.5) * R * 0.16, b = (hash(seed + k, 7) - 0.5) * R * 0.16; return round.map(([c, d]): Pt => [c * w + a, d * w + b]); };
    strata(shop, wood, m, H * 0.8, (H * 0.8) / beds, seed, (t, k) => [plan(t, k)], (_t, k) => between(dark, pale, hash(seed + k, 3)));
    cushion(shop, wool, m, plan(1, beds - 1).map(([a, b]): Pt => [a * 0.97, b * 0.97]), H * 0.8, H * 0.24 + 0.1, seed);
  }
}

/** Snow fallen on a flat top: a cushion over an outline, `h` m thick at its middle, its edge rolled over and hanging a little here and there */
export function cushion(shop: ReliefShop, wool: Paint, m: Matrix, outline: Pt[], y: number, h: number, seed: number): void {
  const n = outline.length, [cx, cz] = outline.reduce(([a, b], [p, q]): Pt => [a + p / n, b + q / n], [0, 0] as Pt), g: Geo = { p: [], i: [] }, rows: Pt[] = [[0.99, -0.16], [1.02, 0.02], [1, h * 0.42], [0.9, h * 0.78], [0.6, h * 0.98], [0, h]];
  rows.forEach(([q, up], j) => outline.forEach(([x, z], k) => { g.p.push(cx + (x - cx) * q, y + up - (j < 2 ? 0.16 * hash(seed + k, 61) : 0), cz + (z - cz) * q); if (j + 1 < rows.length) { const b = j * n + k, c = j * n + ((k + 1) % n); g.i.push(b, b + n, c, c, b + n, c + n); } }));
  shop.put(wool, facing(g, (x, _y, z) => [x - cx, 2, z - cz]), m, { tint: WHITE });
}

/** Snow lying along the top of a spar, a rail or a wall, from one place to another */
export function ridge(shop: ReliefShop, satin: Paint, m: Matrix, a: [number, number, number], b: [number, number, number], wide: number): void {
  const n = 6, p = Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return new Vector3(-(a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); });
  shop.put(satin, tube(p, (t) => wide * (0.72 + 0.28 * Math.sin(t * Math.PI)), 8), m, { tint: WHITE });
}

/** Thick snow on the two slopes of a roof as `pitched` lays it, its lower edge hanging uneven over the eaves */
export function snowRoof(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, w: number, d: number, rise: number, over: number, seed: number): void {
  const slope = Math.atan2(rise, w / 2), long = (w / 2 + over) / Math.cos(slope), half = d / 2 + over + 0.06, n = 16;
  for (const s of [-1, 1]) {
    const foot = Array.from({ length: n + 1 }, (_, k): Pt => { const u = (k / n) * 2 - 1; return [u * half, -0.05 + 0.2 * noise(k * 0.7, s * 3.1, seed) - (k % 2 ? 0.1 : 0)]; });
    const lie = at(0, 0, 0, 0, 1, 1, 1, -(Math.PI / 2 - slope)).multiply(Matrix.Translation(0, -Math.tan(slope) * over + 0.42, w / 2 + over + 0.1)).multiply(at(0, 0, 0, s * 90 * DEG)).multiply(m);
    standing(shop, wood, [...foot, [half, long], [-half, long]], 0.36, WHITE, lie, { side: SHADE, lip: WHITE, scorch: 0.12 });
  }
  ridge(shop, satin, m, [0, rise + 0.4, -half], [0, rise + 0.4, half], 0.34);
}

/** A shard of ice standing in a frame, `w` wide, `h` high and `d` thick, broken off to a point */
export function shard(shop: ReliefShop, satin: Paint, m: Matrix, w: number, h: number, d: number, seed: number): void {
  const j = (k: number): number => hash(seed, k) - 0.5, tip = 0.4 * j(1), tint = between(MIDDLE, THIN, hash(seed, 9));
  standing(shop, satin, [[-w / 2, -0.5], [w / 2, -0.5], [w * (0.47 + 0.1 * j(2)), h * (0.55 + 0.3 * j(3))], [w * (0.2 + tip * 0.6), h * (0.86 + 0.12 * j(4))], [w * tip * 0.8, h], [-w * (0.24 - tip * 0.4), h * (0.8 + 0.16 * j(5))], [-w * (0.5 + 0.06 * j(6)), h * (0.48 + 0.3 * j(7))]], d, tint, by(m, 0, 0, d / 2), { side: between(DEEP, tint, 0.5), lip: WHITE, back: true, scorch: Math.min(0.13, w * 0.09) });
}

/** What runs round from each outline to the next below or outside it, topmost first, every side of it flat: a colour along its upper edge and one along its lower */
export function rounds(rows: Array<[loop: Pt[], y: number]>, tints: Array<[above: Color3, below: Color3]>): Geo {
  const g: Geo = { p: [], i: [], c: [] }, ccw = areaOf(rows[0][0]) > 0;
  tints.forEach(([a, b], j) => {
    const [up, y1] = rows[j], [low, y0] = rows[j + 1], n = up.length;
    for (let k = 0; k < n; k++) {
      const e = (k + 1) % n, q = g.p.length / 3;
      g.p.push(up[k][0], y1, up[k][1], up[e][0], y1, up[e][1], low[e][0], y0, low[e][1], low[k][0], y0, low[k][1]);
      for (const c of [a, a, b, b]) g.c!.push(c.r, c.g, c.b, 1);
      if (ccw) g.i.push(q, q + 2, q + 1, q, q + 3, q + 2); else g.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
  });
  return g;
}

/** The thick of a cliff of ice and its face, bluer than what men stand on */
const CLIFF = stain(0.33, 0.63, 0.84), FACE = stain(0.79, 0.93, 1);
/** A block of ice cut to an outline, from `foot` up to `top`: beds of it, each a little out of true on the one below, bluer the deeper it lies, now and then a thin one of old snow, frost along every upper edge. Its middle is left open: snow lies on it */
export function iceBlock(shop: ReliefShop, satin: Paint, outline: Pt[], foot: number, top: number, seed: number, bed = 1.6, m?: Matrix): void {
  const out = outward(outline), beds = Math.max(1, Math.round((top - foot) / bed)), thick = Array.from({ length: beds }, (_, k) => (k && hash(seed + k, 81) > 0.72 ? 0.36 : 0.85 + 0.45 * hash(seed + k, 82))), sum = thick.reduce((a, b) => a + b, 0), lip = 0.16;
  let y = foot;
  thick.forEach((q, k) => {
    const d = (q / sum) * (top - foot), old = q < 0.5, t = Math.max(0, Math.min(1, (y + d / 2) / 15)), c = old ? SHADE : tone(between(CLIFF, FACE, 0.08 + 0.34 * t + 0.3 * hash(seed, 80) + 0.28 * hash(seed + k, 84)), seed + k, 0.06), shift = 0.24 * (hash(seed + k, 85) - 0.5) - (old ? 0.16 : 0);
    const ring = outline.map(([x, z], j): Pt => { const o = shift + 0.3 * (hash(seed * 7 + k * 31 + j, 83) - 0.5); return [x + out[j][0] * o, z + out[j][1] * o]; }), inset = (by1: number): Pt[] => ring.map(([x, z], j): Pt => [x - out[j][0] * by1, z - out[j][1] * by1]);
    y += d;
    // (closed below as well, where it stands out over the next)
    shop.put(satin, rounds([[inset(1), y], [inset(lip), y], [ring, y - lip * 0.8], [ring, y - d - 0.05], [inset(0.8), y - d - 0.05]], [[c, c], [WHITE, WHITE], [c.scale(1.05), c.scale(0.8)], [c.scale(0.6), c.scale(0.4)]]), m);
  });
}

/** Icicles hanging along an edge from one place to another, the longest `long` m */
const ICICLE = turn(new Profile([[-1, 0], [-0.55, 0.4], [-0.12, 0.88], [0.1, 1]]), 6, 1);
export function icicles(shop: ReliefShop, satin: Paint, m: Matrix, a: [number, number, number], b: [number, number, number], n: number, long: number, seed: number): void {
  for (let k = 0; k < n; k++) { const t = (k + 0.5 + 0.7 * (hash(seed + k, 86) - 0.5)) / n, h = long * (0.25 + 0.75 * hash(seed + k, 87) ** 1.7), r = 0.07 + 0.075 * h; shop.put(satin, ICICLE, at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, k, r, h, r).multiply(m), { tint: between(MIDDLE, WHITE, 0.3 + 0.6 * hash(seed + k, 88)) }); }
}

/** A crystal of clear ice standing in a frame, six-sided, `r` m across the half and `h` high, no two of its faces of one depth, cut to a point a little aside */
export function crystal(shop: ReliefShop, satin: Paint, m: Matrix, r: number, h: number, seed: number): void {
  const g: Geo = { p: [], i: [], c: [] }, turned = Array.from({ length: 6 }, (_, k): Pt => { const a = (k / 6) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }), tip: Pt = [r * 0.5 * (hash(seed, 1) - 0.5), r * 0.5 * (hash(seed, 2) - 0.5)];
  turned.forEach(([x, z], k) => {
    const [a, b] = turned[(k + 1) % 6], up = h * (0.72 + 0.1 * hash(seed + k, 3)), next = h * (0.72 + 0.1 * hash(seed + ((k + 1) % 6), 3)), q = g.p.length / 3, c = between(CLIFF, stain(0.86, 0.99, 1), hash(seed + k, 4)), light = between(c, WHITE, 0.6);
    g.p.push(x * 0.94, up, z * 0.94, a * 0.94, next, b * 0.94, a, -0.6, b, x, -0.6, z, x * 0.94, up, z * 0.94, a * 0.94, next, b * 0.94, tip[0], h, tip[1]);
    for (const [s, n] of [[c.scale(1.12), 2], [c.scale(0.78), 2], [light, 3]] as const) for (let j = 0; j < n; j++) g.c!.push(s.r, s.g, s.b, 1);
    g.i.push(q, q + 2, q + 1, q, q + 3, q + 2, q + 4, q + 5, q + 6);
  });
  shop.put(satin, facing(g, (x, _y, z) => [x, 0.1, z]), m);
}

/** Water stopped as it fell over a lip `lip` m up and `out` m before the frame, `w` m either side of its middle, down to `foot`: columns behind, icicles before */
export function frozen(shop: ReliefShop, satin: Paint, m: Matrix, w: number, lip: number, out: number, foot: number, seed: number): void {
  for (const front of [0, 1]) {
    const n = Math.round(w * (front ? 1.8 : 2.4));
    for (let k = 0; k < n; k++) {
      const s = seed * 60 + front * 30 + k, r = (w / n) * (front ? 0.8 + 0.35 * hash(s, 5) : 1.2), u = ((k + 0.5 + 0.5 * (hash(s, 6) - 0.5)) / n - 0.5) * 2 * (w - 0.2), low = front ? lip - (lip - foot) * (0.34 + 0.52 * hash(s, 7)) : foot, d = -out - 0.12 - front * 0.55 - 0.3 * hash(s, 8), swell = 6 * hash(s, 9);
      const path = [new Vector3(u, lip + 0.02, -out + 0.7), new Vector3(u, lip + 0.12, -out - 0.1), new Vector3(u, lip - 0.7, d), new Vector3(u, (lip * 2 + low) / 3, d - 0.05), new Vector3(u, (lip + low * 2) / 3, d), new Vector3(u, low, d + 0.05)];
      shop.put(satin, tube(path, (t) => r * (0.94 + 0.12 * Math.sin(swell + t * 11)) * (front ? Math.max(0.03, 1 - Math.max(0, (t - 0.3) / 0.7) ** 1.5) : 1 + 0.5 * Math.max(0, t - 0.75)), 8, 13), m, { tint: tone(front ? between(MIDDLE, WHITE, 0.35 + 0.6 * hash(s, 10)) : between(DEEP, MIDDLE, 0.2 + 0.8 * hash(s, 10)), s, 0.08) });
    }
  }
}

// ---- what the Northmen make ----------------------------------------------------------------------------------------------------

/** A round shield, 1 m across the half, facing one: quarters, halves with a band across, or a ring, in two colours; a rim and a boss */
const SHIELDS: Geo[] = [];
export function shield(shop: ReliefShop, satin: Paint, gilt: Paint, m: Matrix, r: number, seed: number): void {
  const kind = seed % 6, inks: Color3[][] = [[OCHRE, CREAM], [TEAL, CREAM], [CREAM, PLUM], [TEAL, OCHRE], [PLUM, OCHRE], [CREAM, BROWN]], [a, b] = inks[kind], flat = at(0, 0, 0, 0, 1, 1, 1, 90 * DEG), seg = 24;
  SHIELDS[kind] ??= (() => {
    const face: Geo = { p: [], i: [], c: [] }, put = (q: number[][], c: Color3): void => { const n = face.p.length / 3; for (const [u, v] of q) { face.p.push(u, v, 0.07); face.c!.push(c.r, c.g, c.b, 1); } for (let k = 1; k + 1 < q.length; k++) face.i.push(n, n + k, n + k + 1); };
    for (let k = 0; k < seg; k++) {
      const p = [k, k + 1].map((e) => [Math.cos((e / seg) * Math.PI * 2), Math.sin((e / seg) * Math.PI * 2)]), of = kind % 3 === 0 ? Math.floor(k / (seg / 4)) % 2 : kind % 3 === 1 ? Math.floor((k + 3) / 6) % 2 : Math.floor(k / 3) % 2;
      put([p[0].map((q) => q * 0.52), p[0].map((q) => q * 0.96), p[1].map((q) => q * 0.96), p[1].map((q) => q * 0.52)], of ? a : b);
      put([[0, 0], p[0].map((q) => q * 0.52), p[1].map((q) => q * 0.52)], kind % 3 === 2 ? b : of ? a : b);
    }
    return gather([[facing(face, () => [0, 0, 1]), at(0, 0, 0), PLAIN], [turn(new Profile([[-0.05, 0], [-0.049, 0.97], [0.02, 1.02], [0.1, 1], [0.12, 0.93], [0.05, 0.9]]), seg, 1), flat, BROWN]]);
  })();
  shop.put(satin, SHIELDS[kind], at(0, 0, 0, 0, r).multiply(m));
  shop.put(gilt, turn(new Profile([[0.04, 0.3], [0.1, 0.27], [0.24, 0.16], [0.28, 0]]), 12, 1), at(0, 0, 0, 0, r, r, r, 90 * DEG).multiply(m));
}

/** A dragon's head sawn from board, looking to the right as one sees it, its neck at the frame's foot, 2 m from crest to snout at `s` = 1 */
const DRAGON: Pt[] = [[-0.42, -0.55], [0.3, -0.55], [0.42, -0.2], [0.72, -0.14], [1.12, -0.3], [1.3, -0.16], [1.1, 0], [0.7, 0.12], [0.62, 0.26], [0.86, 0.3], [1.02, 0.16], [1.14, 0.34], [1.34, 0.36], [1.5, 0.58], [1.3, 0.78], [1.06, 0.68], [0.72, 0.8], [0.5, 1.02], [0.24, 1], [0.1, 1.42], [-0.12, 1.02], [-0.42, 1.3], [-0.46, 0.84], [-0.84, 0.92], [-0.66, 0.46], [-1, 0.34], [-0.7, 0.04], [-0.92, -0.2]];
export function dragon(shop: ReliefShop, wood: Paint, gilt: Paint, m: Matrix, s: number, colour: Color3): void {
  const thick = 0.42 * s;
  standing(shop, wood, DRAGON.map(([u, v]): Pt => [u * s, v * s]), thick, colour, by(m, 0, 0, thick / 2), { side: between(BURNT, colour, 0.66), lip: tone(colour, 1, 0).scale(1.12), back: true, scorch: 0.07 * s });
  for (const e of [-1, 1]) { shop.put(gilt, ballGeo(0.12 * s, 9), by(m, 0.6 * s, 0.62 * s, e * thick * 0.5)); shop.put(wood, ballGeo(0.055 * s, 7), by(m, 0.66 * s, 0.63 * s, e * (thick * 0.5 + 0.09 * s)), { tint: BURNT }); }
}

/** Runes, each a staff and its twigs, strokes in a box 0.6 wide and 1 high */
export const RUNES: Array<Array<[number, number, number, number]>> = [
  [[0, 0, 0, 1], [0, 0.55, 0.5, 0.95], [0, 0.25, 0.5, 0.65]], [[0, 0, 0, 1], [0, 1, 0.5, 0.6], [0.5, 0.6, 0.5, 0]], [[0, 0, 0, 1], [0, 0.8, 0.45, 0.5], [0.45, 0.5, 0, 0.2]], [[0, 0, 0, 1], [0, 1, 0.45, 0.65], [0, 0.65, 0.45, 0.3]],
  [[0, 0, 0, 1], [0, 1, 0.45, 0.75], [0.45, 0.75, 0, 0.5], [0, 0.5, 0.5, 0]], [[0, 0, 0.55, 1], [0.55, 0, 0, 1]], [[0, 0, 0, 1], [0.5, 0, 0.5, 1], [0, 0.65, 0.5, 0.35]], [[0, 0, 0, 1], [0, 1, 0.42, 0.75], [0.42, 0.75, 0, 0.5], [0, 0.5, 0.42, 0.25], [0.42, 0.25, 0, 0]], [[0, 0, 0, 1], [0.55, 0, 0.55, 1], [0, 1, 0.55, 0.6], [0.55, 1, 0, 0.6]], [[0, 0, 0, 1], [0, 1, 0.45, 0.65]],
];
/** A line of runes `h` m high laid on a face from a place to the right, and further down it if `down`; each 0.8 of its height from the next */
export function runes(shop: ReliefShop, wood: Paint, m: Matrix, u: number, v: number, out: number, h: number, n: number, seed: number, tint: Color3, down = false): void {
  for (let k = 0; k < n; k++) for (const [a, b, c, d] of RUNES[Math.floor(hash(seed + k, 31) * RUNES.length)]) {
    const x = u + (down ? 0 : k * h * 0.8), y = v - (down ? k * h * 1.2 : 0);
    strut(shop, wood, m, [x + a * h, y + b * h, out], [x + c * h, y + d * h, out], h * 0.13, tint);
  }
}

/** A stone set up on end and cut with runes, `h` m high, a cap of snow on it */
export function runestone(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, h: number, seed: number): void {
  const w = h * 0.3, out = 0.3 * h * 0.4;
  standing(shop, wood, [[-w, -0.4], [w, -0.4], [w * 1.06, h * 0.45], [w * 0.86, h * 0.8], [w * 0.3, h], [-w * 0.42, h * 0.95], [-w * 0.92, h * 0.72], [-w * 1.04, h * 0.3]], out * 2, between(GREY, PALE, 0.5 + 0.4 * hash(seed, 1)), by(m, 0, 0, out), { back: true, scorch: 0.12, side: GREY });
  standing(shop, satin, [[-w * 0.98, h * 0.7], [-w * 0.5, h * 0.86], [w * 0.2, h * 0.9], [w * 0.94, h * 0.74], [w * 0.86, h * 0.88], [w * 0.36, h * 1.07], [-w * 0.46, h * 1.03], [-w * 0.96, h * 0.82]], out * 2 + 0.1, WHITE, by(m, 0, 0, out + 0.05), { back: true, scorch: 0.05, side: SHADE, lip: WHITE });
  const ink = stain(0.2, 0.22, 0.27), t = h * 0.13;
  runes(shop, wood, m, -w * 0.58, h * 0.58, out + 0.01, t, 4, seed, ink, true); runes(shop, wood, m, w * 0.12, h * 0.58, out + 0.01, t, 4, seed + 5, ink, true);
}

/** A lamp on a post, lit, snow on its cap */
export function lantern(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, x: number, y: number, z: number): void {
  const m = at(x, y, z);
  shop.put(wood, turn(new Profile([[-0.1, 0.42], [0.3, 0.36], [0.45, 0.17], [2.9, 0.12], [3, 0.3], [3.12, 0.3]]), 10, 1), m, { tint: BROWN });
  shop.put(lit, turn(new Profile([[3.12, 0.22], [3.45, 0.28], [3.8, 0.2]]), 10, 1), m);
  shop.put(wood, turn(new Profile([[3.8, 0.42], [3.95, 0.36], [4.25, 0]]), 10, 1), m, { tint: BROWN });
  shop.put(satin, turn(new Profile([[3.9, 0.4], [4.08, 0.33], [4.42, 0]]), 12, 2), m, { tint: WHITE });
}

/** A longship `long` m from post to post, her bow toward the frame's own z, standing in ice at the frame's foot: lapped strakes, shields along her rails, a dragon at her stem, her tail curled at her stern, a sail of cream and ochre boards bent by the wind */
export function longship(shop: ReliefShop, wood: Paint, satin: Paint, gilt: Paint, m: Matrix, long: number, beam: number): void {
  const half = long / 2, n = 28, strakes = 7, deck = 0.8, top = (t: number): number => 1.85 + 1.7 * Math.abs(t) ** 2.8, keel = (t: number): number => -0.7 + 1.7 * Math.abs(t) ** 6, wide = (t: number): number => (beam / 2) * Math.max(0, 1 - Math.abs(t) ** 2.6) ** 0.74;
  /** On her side: `t` from stern (-1) to stem (1), `s` from keel (0) to rail (1), `out` proud of it */
  const skin = (side: number, t: number, s: number, out: number): Vector3 => new Vector3(side * (wide(t) * Math.sin((0.16 + 0.84 * s) * 90 * DEG) ** 0.8 + out), keel(t) + (top(t) - keel(t)) * s ** 1.25, t * half);
  const ts = Array.from({ length: n + 1 }, (_, k) => { const u = (k / n) * 2 - 1; return Math.sign(u) * Math.abs(u) ** 0.86; }), sheet = (side: number, s0: number, o0: number, s1: number, o1: number, c0: number, c1: number, way: number): Geo => {
    const g: Geo = { p: [], i: [], c: [] };
    ts.forEach((t, k) => { for (const [s, o, c] of [[s0, o0, c0], [s1, o1, c1]]) { const v = skin(side, t, s, o); g.p.push(v.x, v.y, v.z); g.c!.push(c, c, c, 1); } if (k) g.i.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1); });
    return facing(g, () => [side * way, 0, 0]);
  };
  for (const side of [-1, 1]) {
    for (let j = 1; j < strakes; j++) {
      const s0 = j / strakes, s1 = (j + 1) / strakes, tint = j === strakes - 1 ? OCHRE : tone(j % 2 ? HONEY : between(HONEY, BROWN, 0.45), j + 20, 0.16);
      // (each lies over the head of the one below it, a dark line under its foot)
      shop.put(wood, sheet(side, s0, 0.11, s1, 0.04, 0.92, 1.06, 1), m, { tint });
      shop.put(wood, sheet(side, s0 - 0.012, 0.02, s0, 0.11, 0.3, 0.45, 1), m, { tint });
    }
    shop.put(wood, sheet(side, 0.3, -0.1, 1, -0.06, 0.7, 1, -1), m, { tint: BROWN });
    shop.put(wood, tube(ts.map((t) => skin(side, t, 1, 0)), () => 0.13, 6), m, { tint: CREAM });
    for (let k = 0; k < 9; k++) { const t = -0.64 + k * 0.16, p = skin(side, t, 0.86, 0.26); shield(shop, satin, gilt, at(p.x, p.y, p.z, side * 90 * DEG, 1, 1, 1, 0.12).multiply(m), 0.72, k + (side > 0 ? 2 : 0)); }
  }
  const floor = ts.filter((t) => Math.abs(t) < 0.9).map((t): Pt => [wide(t) * 0.9, t * half]);
  shop.put(wood, cap([...floor, ...floor.slice().reverse().map(([a, b]): Pt => [-a, b])], deck), m, { tint: tone(HONEY, 3) });
  for (let k = -4; k <= 4; k++) if (k) { const t = k * 0.17; shop.put(wood, box(wide(t) * 1.84, 0.16, 0.42), at(0, deck + 0.42, t * half).multiply(m), { tint: tone(BROWN, k + 30, 0.3) }); }
  cushion(shop, satin, m, sawnRound(0.3, half * 0.5, 1.5, 0.3, 5, 16).map(([a, b]): Pt => [a, half * 0.5 + (b - half * 0.5) * 1.5]), deck + 0.1, 0.55, 5);
  // her posts: the stem swells up to the dragon's neck, the stern's rolls over into a tail
  const post = (p: Pt[], r: (t: number) => number): void => shop.put(wood, tube(p.map(([z, y]) => new Vector3(0, y, z)), r, 9, 24), m, { tint: BROWN });
  post([[half * 0.86, -0.6], [half * 0.98, 1.1], [half * 1.05, 3], [half * 1.1, 4.7], [half * 1.08, 6]], (t) => 0.36 - 0.06 * t);
  post([[-half * 0.86, -0.6], [-half * 0.98, 1.1], [-half * 1.06, 2.9], [-half * 1.11, 4.5], [-half * 1.05, 5.9], [-half * 0.93, 6.2], [-half * 0.87, 5.5], [-half * 0.93, 5], [-half * 0.97, 5.4]], (t) => 0.36 - 0.2 * t);
  dragon(shop, wood, gilt, at(0, 6.5, half * 1.1, 90 * DEG).multiply(m), 1.25, OCHRE);
  // the mast, its yard braced round a little, the sail in nine boards under it, snow along the yard and ice along the foot
  const mast = 11.6, turnBy = 0.3, Y = at(0, 0, -0.4, turnBy).multiply(m), spar = 10.3, foot = 3.5, w = 8.8, belly = (u: number, v: number): number => 1.5 * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)) ** 0.8 * (1 - 0.45 * (2 * u) ** 2);
  shop.put(wood, tube([new Vector3(0, deck, -0.4), new Vector3(0, mast, -0.4)], (t) => 0.27 - 0.1 * t, 10), m, { tint: HONEY });
  shop.put(gilt, ballGeo(0.3, 10), at(0, mast + 0.2, -0.4).multiply(m));
  shop.put(wood, tube([new Vector3(-w / 2 - 0.5, spar, 0.3), new Vector3(0, spar, 0.3), new Vector3(w / 2 + 0.5, spar, 0.3)], (t) => 0.19 - 0.09 * Math.abs(2 * t - 1), 8), Y, { tint: BROWN });
  ridge(shop, satin, Y, [-w / 2, spar + 0.16, 0.3], [w / 2, spar + 0.16, 0.3], 0.2);
  for (let k = 0; k < 9; k++) {
    const u0 = k / 9 - 0.5 + 0.003, u1 = (k + 1) / 9 - 0.5 - 0.003, rows = 9;
    for (const face of [1, -1]) {
      const g: Geo = { p: [], i: [] };
      for (let j = 0; j <= rows; j++) { const v = j / rows; for (const u of [u0, u1]) g.p.push(u * w * (1 - 0.1 * v), spar - 0.15 - (spar - 0.15 - foot) * v + 0.5 * v * (2 * u) ** 2, 0.34 + belly(u, v) + face * 0.05); if (j) g.i.push(j * 2 - 2, j * 2 - 1, j * 2, j * 2 - 1, j * 2 + 1, j * 2); }
      shop.put(satin, facing(g, () => [0, 0, face]), Y, { tint: tone(k % 2 ? OCHRE : CREAM, k, 0.08) });
    }
    if (k % 2 === 0) shop.put(satin, turn(new Profile([[-0.5 - 0.5 * hash(k, 41), 0], [0.02, 0.09]]), 6, 1), at((k / 9 - 0.44) * w * 0.9, foot + 0.1, 0.42).multiply(Y), { tint: THIN });
  }
  const rope = (a: Vector3, b: Vector3): void => shop.put(wood, tube([a, b], () => 0.045, 4), m, { tint: stain(0.5, 0.38, 0.24) }), head = new Vector3(0, mast - 0.4, -0.4);
  rope(head, new Vector3(0, 5.2, half * 1.06)); rope(head, new Vector3(0, 5.4, -half * 1.02));
  for (const side of [-1, 1]) for (const t of [-0.2, -0.32]) rope(head, skin(side, t, 1, 0));
}

/** A roof of theirs with its gables toward either end of the frame, its eaves at the frame's foot: steep, under snow, a gable of boards at each end with a shield on it and two dragons crossed over it */
export function gabled(shop: ReliefShop, wood: Paint, satin: Paint, gilt: Paint, m: Matrix, w: number, d: number, rise: number, seed: number): void {
  const over = 0.7;
  pitched(shop, wood, m, w, d, rise, over, BROWN, seed, 6);
  snowRoof(shop, satin, satin, m, w, d, rise, over, seed);
  for (const f of [m, at(0, 0, 0, Math.PI).multiply(m)]) {
    standing(shop, wood, [[-w / 2, 0], [w / 2, 0], [0, rise]], 0.24, tone(HONEY, seed, 0.2), by(f, 0, 0, d / 2 + 0.05));
    for (const s of [-1, 1]) {
      const out = d / 2 + over + 0.16 + s * 0.09, eave: [number, number, number] = [s * (w / 2 + over + 0.2), -(over + 0.2) * ((rise / w) * 2) + 0.2, out], crest: [number, number, number] = [-s * 1.1, rise + 1.1 * ((rise / w) * 2) + 0.2, out];
      strut(shop, wood, f, eave, crest, 0.34, tone(OCHRE, s + 5, 0.1));
      dragon(shop, wood, gilt, by(f, crest[0] - s * 0.1, crest[1] + 0.35, out, s > 0 ? Math.PI : 0), 0.7, OCHRE);
    }
    shield(shop, satin, gilt, by(f, 0, rise * 0.38, d / 2 + 0.2), Math.min(0.8, w * 0.115), seed);
  }
}

/** A hall, its gables toward either end of the frame: walls of planks between posts, a steep roof under snow, dragons crossed over its gables, a door between lit windows, smoke; or a tower built the same way, `h` m to its eaves, a window high up in it */
export function hall(shop: ReliefShop, wood: Paint, satin: Paint, lit: Paint, gilt: Paint, wool: Paint, m: Matrix, w: number, d: number, seed: number, h = 2.5): void {
  const tower = h > 5, rise = w * 0.68;
  planks(shop, wood, m, w, h, d, HONEY, seed, tower ? 0.8 : 0.42);
  for (const s of [-1, 1]) for (let k = 0; k <= 6; k++) { const z = (k / 6 - 0.5) * (d - 0.4); shop.put(wood, box(0.4, h + 0.1, 0.4), at((s * w) / 2, 0, z).multiply(m), { tint: BROWN }); if (k % 6 && !tower) strut(shop, wood, m, [s * (w / 2 + 1), 0, z], [s * w * 0.5, h * 0.9, z], 0.24, tone(BROWN, k + 40, 0.3)); }
  gabled(shop, wood, satin, gilt, at(0, h, 0).multiply(m), w, d, rise, seed);
  if (tower) for (const u of [-0.8, 0.8]) pane(shop, wood, lit, m, u, h - 3, d / 2 + 0.05, 1.1, 1.7, CREAM, true);
  else { door(shop, wood, m, 0, 0, d / 2 + 0.05, 1.6, 2.3, TEAL, CREAM); for (const u of [-w * 0.33, w * 0.33]) pane(shop, wood, lit, m, u, 1.1, d / 2 + 0.05, 0.9, 1, CREAM, true); }
  if (!tower) for (const [k, q] of [0.42, 0.56, 0.74].entries()) shop.put(wool, ballGeo(q, 11), at(0.2 - k * 0.5, h + rise + 1 + k * 1, -d * 0.12 + k * 0.2).multiply(m));
}

/** A tent of striped cloth on boards, `w` wide, `d` deep and `h` high, its poles crossed over either end, open toward the frame's own z, snow along its ridge */
export function tent(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, w: number, d: number, h: number, colour: Color3, seed: number): void {
  const slant = Math.hypot(w / 2, h), lean = Math.atan2(h, w / 2), n = 7;
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) shop.put(satin, box(slant, 0.1, d / n - 0.02), at((s * w) / 4, h / 2, (k + 0.5 - n / 2) * (d / n), 0, 1, 1, 1, 0, -s * lean).multiply(m), { tint: tone(k % 2 ? colour : CREAM, seed + k, 0.1) });
  standing(shop, satin, [[-w * 0.46, 0], [w * 0.46, 0], [0, h * 0.94]], 0.1, BURNT, by(m, 0, 0, d / 2 - 0.5), { back: true });
  standing(shop, satin, [[-w * 0.47, 0], [w * 0.47, 0], [0, h * 0.95]], 0.1, tone(colour, seed), by(m, 0, 0, -d / 2 + 0.2, Math.PI));
  for (const s of [-1, 1]) standing(shop, satin, [[s * w * 0.47, 0], [s * w * 0.2, 0], [0, h * 0.95]], 0.08, tone(CREAM, seed + s + 4, 0.1), by(m, 0, 0, d / 2 - 0.06), { back: true, scorch: 0.04 });
  for (const z of [-d / 2 - 0.1, d / 2 + 0.1]) for (const s of [-1, 1]) strut(shop, wood, m, [s * w * 0.5, 0, z], [-s * w * 0.13, h * 1.26, z + s * 0.05], 0.13, tone(BROWN, seed + s, 0.2));
  ridge(shop, satin, m, [0, h + 0.05, -d / 2], [0, h + 0.05, d / 2], 0.2);
}

/** A bowl of fire on three legs, `h` m to its rim */
export function brazier(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, h: number): void {
  const iron = stain(0.26, 0.26, 0.3);
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5; strut(shop, wood, m, [Math.cos(a) * h * 0.34, -0.1, Math.sin(a) * h * 0.34], [Math.cos(a) * h * 0.12, h * 0.86, Math.sin(a) * h * 0.12], h * 0.07, iron, 6); }
  shop.put(wood, turn(new Profile([[h * 0.7, h * 0.08], [h * 0.78, h * 0.24], [h * 0.95, h * 0.36], [h, h * 0.38], [h * 1.01, h * 0.3], [h * 0.9, 0]]), 14, 1), m, { tint: iron });
  for (const [x, z, r, t] of [[0, 0, 0.23, 0.95], [0.12, 0.06, 0.15, 0.62], [-0.12, -0.05, 0.15, 0.7]]) shop.put(lit, turn(new Profile([[0, r * h * 0.7], [t * h * 0.22, r * h], [t * h * 0.6, r * h * 0.5], [t * h, 0]]), 8, 1), at(x * h, h * 0.92, z * h, x * 9, 1, 1, 1, 0, x * 0.5).multiply(m));
}

/** Poles leant together with a rail between them and cod hung on it to dry */
export function fishRack(shop: ReliefShop, wood: Paint, satin: Paint, m: Matrix, seed: number): void {
  for (const u of [-1.7, 1.7]) for (const s of [-1, 1]) strut(shop, wood, m, [u, -0.1, s * 0.8], [u, 2.5, -s * 0.12], 0.14, BROWN, 6);
  strut(shop, wood, m, [-2.1, 2.3, 0], [2.1, 2.3, 0], 0.13, HONEY, 6);
  for (let k = 0; k < 6; k++) standing(shop, satin, [[0, 0], [0.16, -0.3], [0.15, -0.75], [0.04, -1], [0.2, -1.22], [-0.2, -1.22], [-0.04, -1], [-0.15, -0.75], [-0.16, -0.3]], 0.07, tone(SHADE, seed + k, 0.3), by(m, -1.4 + k * 0.56, 2.24, 0.03, 0.4 * (hash(seed + k, 5) - 0.5)), { back: true, scorch: 0.03 });
}

/** A seal lying with its head up toward the frame's own z, `s` m long or so */
export function seal(shop: ReliefShop, satin: Paint, m: Matrix, s: number): void {
  const coat = stain(0.46, 0.48, 0.54), M = at(0, 0, 0, 0, s).multiply(m);
  shop.put(satin, tube([new Vector3(0, 0.1, -0.56), new Vector3(0, 0.13, -0.3), new Vector3(0, 0.18, 0.05), new Vector3(0, 0.27, 0.27), new Vector3(0, 0.42, 0.36)], (t) => 0.05 + 0.13 * Math.sin(Math.PI * (0.12 + 0.76 * t)) ** 1.2, 10, 14), M, { tint: coat });
  shop.put(satin, ballGeo(0.115, 12), at(0, 0.47, 0.41).multiply(M), { tint: coat });
  shop.put(satin, ballGeo(0.06, 9), at(0, 0.45, 0.5).multiply(M), { tint: tone(coat, 1).scale(1.35) });
  for (const e of [-1, 1]) {
    shop.put(satin, ballGeo(0.02, 6), at(e * 0.055, 0.51, 0.5).multiply(M), { tint: BURNT });
    shop.put(satin, ballGeo(1, 8), at(e * 0.2, 0.05, 0.14, e * 0.5, 0.14, 0.025, 0.07).multiply(M), { tint: coat });
    shop.put(satin, ballGeo(1, 8), at(e * 0.07, 0.07, -0.64, e * -0.4, 0.05, 0.02, 0.12).multiply(M), { tint: coat });
  }
}

/** A narwhal come up for air, its horn toward the frame's own z */
export function narwhal(shop: ReliefShop, satin: Paint, m: Matrix): void {
  const back = stain(0.42, 0.52, 0.6);
  shop.put(satin, tube([new Vector3(0, -1.2, -4.6), new Vector3(0, -0.4, -3), new Vector3(0, 0, 0), new Vector3(0, 0.3, 2), new Vector3(0, 0.45, 3)], (t) => 0.25 + 1.05 * Math.sin(Math.PI * (0.1 + 0.68 * t)), 14, 18), m, { tint: back });
  shop.put(satin, tube([new Vector3(0, 0.75, 3.7), new Vector3(0, 1.75, 7.2)], (t) => 0.13 - 0.115 * t, 8), m, { tint: CREAM });
  for (let k = 0; k < 9; k++) { const t = k / 10; shop.put(satin, tube([new Vector3(-0.09, 0.72 + t, 3.75 + 3.5 * t), new Vector3(0.09, 0.84 + t, 3.8 + 3.5 * t)], () => 0.05 * (1 - t) + 0.03, 5), m, { tint: BROWN }); }
  for (const e of [-1, 1]) shop.put(satin, ballGeo(0.1, 7), at(e * 0.75, 0.62, 3.1).multiply(m), { tint: BURNT });
  standing(shop, satin, [[-1.5, 0.5], [-0.5, 0.1], [0, -0.3], [0.5, 0.1], [1.5, 0.5], [0.9, 1.1], [0, 0.7], [-0.9, 1.1]], 0.24, back, at(0, 0.1, -5.4, 0, 1, 1, 1, -0.5).multiply(m), { back: true, scorch: 0.05 });
}
