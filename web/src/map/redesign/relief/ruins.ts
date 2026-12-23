// What the years have left of what was built of blocks, on a carved map: walls of which here five courses stand and there two, round towers broken off and
// hollow, arches of wedges that hold themselves up with nothing round them, blocks lying where they fell, ivy over the lot. And the bridge of stone, which is
// an arch of wedges under a road. Of the same stained wood as the masonry that still stands whole (relief/masonry.ts), in the same frames: y up, z toward
// whoever stands before it, `u` to that one's right. Drawn only.
import type { Color3, Matrix } from "@babylonjs/core";
import { Vector3 } from "@babylonjs/core";
import { facing, grid } from "../../../units/redesign/wood/shop";
import type { HeightField } from "../../terrain";
import { DEG, at, ballGeo, box, hash, merge, type Geo, type Paint, type Pt } from "../wood/set";
import { by, standing, tone } from "./joinery";
import { stone } from "./masonry";
import { BURNT } from "./scenery";
import { eased } from "./storeys";
import { ReliefShop, between, stain } from "./veneer";

type Rock = (seed: number) => Color3;
const ROUND = Math.PI * 2, IVY = [stain(0.2, 0.42, 0.2), stain(0.3, 0.54, 0.24), stain(0.4, 0.63, 0.3)];

/** A block whose face is any shape without a hollow in it, `d` m deep about z = 0 */
export function solid(face: Pt[], d: number): Geo {
  const g: Geo = { p: [], i: [] }, n = face.length, mx = face.reduce((s, p) => s + p[0], 0) / n, my = face.reduce((s, p) => s + p[1], 0) / n;
  const add = (pts: number[][], look: [number, number, number]): void => { const q = g.p.length / 3, f = facing({ p: pts.flat(), i: pts.flatMap((_, k) => (k > 1 ? [0, k - 1, k] : [])) }, () => look); g.p.push(...f.p); g.i.push(...f.i.map((j) => j + q)); };
  for (const s of [-1, 1]) add(face.map(([x, y]) => [x, y, (s * d) / 2]), [0, 0, s]);
  face.forEach(([x, y], k) => { const [u, v] = face[(k + 1) % n]; add([[x, y, -d / 2], [u, v, -d / 2], [u, v, d / 2], [x, y, d / 2]], [(x + u) / 2 - mx, (y + v) / 2 - my, 0]); });
  return g;
}

/** A block of a round wall `r` m across the half, seen from inside as well: about the frame's z over `wide` radians, `tall` m high, `deep` m into the wall */
function curved(r: number, wide: number, tall: number, deep: number): Geo {
  const p = (k: number, y: number, q: number) => new Vector3(Math.sin((k / 2 - 0.5) * wide) * q, y, Math.cos((k / 2 - 0.5) * wide) * q), row = (y: number, q: number) => [0, 1, 2].map((k) => p(k, y, q)), c = Math.cos(wide / 2), s = Math.sin(wide / 2);
  const side = (k: 0 | 2): Geo => facing(grid([[p(k, 0, r), p(k, 0, r - deep)], [p(k, tall, r), p(k, tall, r - deep)]], false), () => [k ? c : -c, 0, -s]);
  return merge(facing(grid([row(0, r), row(tall, r)], false), (x, _y, z) => [x, 0, z]), facing(grid([row(0, r - deep), row(tall, r - deep)], false), (x, _y, z) => [-x, 0, -z]), facing(grid([row(tall, r), row(tall, r - deep)], false), () => [0, 1, 0]), side(0), side(2));
}

/** An opening in a wall that is not whole: its middle and its width along it, its sill, where its round head springs, and how thick the ring of wedges is that is laid in that (`archRing`) */
export interface Gap { u: number; w: number; sill: number; spring: number; ring?: number }
/** How far either side of its middle a gap is open at a height, m: over its spring the blocks end within the ring, so that no corner of one looks out under it */
const openAt = (g: Gap, v: number): number => { const r = g.w / 2 + (v < g.spring ? 0 : (g.ring ?? 0) / 2); return v < g.sill || v > g.spring + r ? 0 : v < g.spring ? r : Math.sqrt(r * r - (v - g.spring) ** 2); };

/**
 * What is left of a wall `w` wide and `d` deep, in courses: of each only the blocks that `high` says still stand at their place along it, so that it is broken off
 * in steps; those nothing lies on any more have shifted a little.
 */
export function remains(shop: ReliefShop, wood: Paint, m: Matrix, w: number, d: number, high: (u: number) => number, seed: number, o: { gaps?: Gap[]; rock?: Rock; course?: number } = {}): void {
  const rock = o.rock ?? stone, t = o.course ?? 0.68, gaps = o.gaps ?? [];
  let tall = 0;
  for (let k = 0; k <= 60; k++) tall = Math.max(tall, high((k / 60 - 0.5) * w));
  for (let k = 0; (k + 0.5) * t < tall; k++) {
    const v = (k + 0.5) * t, open = gaps.map((g): Pt => [g.u, openAt(g, v)]).filter(([, h]) => h > 0).sort((a, b) => a[0] - b[0]), runs: Pt[] = [];
    let from = -w / 2;
    for (const [u, h] of open) { runs.push([from, u - h]); from = u + h; }
    runs.push([from, w / 2]);
    for (const [a, b] of runs) {
      // (what shows between the blocks is dark, and ends where they do)
      let core = NaN;
      const shut = (to: number): void => { if (to - core > 0.3) shop.put(wood, box(to - core - 0.12, t, d - 0.22), by(m, (core + to) / 2, k * t - 0.1, 0), { tint: BURNT }); core = NaN; };
      for (let u = a, j = 0; b - u > 0.01; j++) {
        const s = seed * 131 + k * 17 + j * 3 + Math.round(a * 7);
        let l = (1.05 + 0.75 * hash(s, 28)) * (j === 0 && k % 2 ? 0.55 : 1);
        if (b - u - l < 0.5) l = b - u;
        const mid = u + l / 2, bare = high(mid) < v + t;
        if (high(mid) < v) shut(u);
        else {
          if (Number.isNaN(core)) core = u;
          shop.put(wood, eased(l - 0.04, t - 0.025, d + 0.13 * (hash(s, 29) - 0.5), 0.06), by(m, mid, k * t, 0, bare ? (hash(s, 30) - 0.5) * 0.14 : 0), { tint: rock(s) });
        }
        u += l;
      }
      shut(b);
    }
  }
}

/** What is left of a round tower `r` m across the half: hollow, as high as `high` says it still stands at each bearing (0 toward the frame's z, on toward its x) */
export function brokenTower(shop: ReliefShop, wood: Paint, m: Matrix, r: number, high: (a: number) => number, seed: number, o: { rock?: Rock; deep?: number; course?: number } = {}): void {
  const rock = o.rock ?? stone, t = o.course ?? 0.7, deep = o.deep ?? Math.min(0.75, r * 0.42), n = Math.max(8, Math.round(r * 4.6)), wide = ROUND / n, foot = curved(r + 0.14, wide - 0.05 / r, t - 0.04, deep + 0.14), block = curved(r, wide - 0.05 / r, t - 0.04, deep);
  // (the dark between them: behind a block, and behind the joint of two where both stand)
  const core = curved(r - 0.09, wide - 0.22 / r, t, deep - 0.18), joint = curved(r - 0.09, 0.26 / r, t, deep - 0.18);
  let tall = 0;
  for (let k = 0; k < 48; k++) tall = Math.max(tall, high((k / 48) * ROUND));
  for (let k = 0; (k + 0.5) * t < tall; k++) for (let j = 0; j < n; j++) {
    const a = (j + (k % 2) / 2) * wide, s = seed * 97 + k * 29 + j, f = at(0, k * t, 0, a + (high(a) < (k + 1.5) * t ? (hash(s, 30) - 0.5) * 0.08 : 0)).multiply(m);
    if (high(a) < (k + 0.5) * t) continue;
    shop.put(wood, k < 1 ? foot : block, f, { tint: rock(s) });
    shop.put(wood, core, at(0, k * t - 0.1, 0, a).multiply(m), { tint: BURNT });
    if (high(a + wide) >= (k + 0.5) * t) shop.put(wood, joint, at(0, k * t - 0.1, 0, a + wide / 2).multiply(m), { tint: BURNT });
  }
}

/** An arch of wedges about a place in a frame, `r` m across the half inside, `thick` m through and `d` m deep: from one bearing to another, 0 to one's right and 180 over the top to the left */
export function archRing(shop: ReliefShop, wood: Paint, m: Matrix, r: number, thick: number, d: number, seed: number, o: { from?: number; to?: number; rock?: Rock } = {}): void {
  const a0 = (o.from ?? 0) * DEG, a1 = (o.to ?? 180) * DEG, n = Math.max(3, Math.round(((a1 - a0) * (r + thick / 2)) / 0.72)) | 1, half = (a1 - a0) / n / 2, rock = o.rock ?? stone;
  for (let k = 0; k < n; k++) {
    const a = a0 + (k * 2 + 1) * half, key = k === (n - 1) / 2 && !o.from && !o.to, b = half - 0.02 / r, q = r + thick + (key ? 0.16 : 0.08 * (hash(seed + k, 32) - 0.5));
    shop.put(wood, solid(([[r, a - b], [q, a - b], [q, a + b], [r, a + b]] as Pt[]).map(([s, e]): Pt => [-Math.cos(e) * s, Math.sin(e) * s]), d + (key ? 0.18 : 0.1 * (hash(seed + k, 33) - 0.5))), m, { tint: rock(seed + k * 5) });
  }
}

/** A leaf of the ivy: a low cushion of seven sides, `r` 1 */
const LEAF: Geo = (() => {
  const g: Geo = { p: [0, 0.62, 0], i: [], c: [1.18, 1.18, 1.18, 1] }, n = 7;
  for (const [r, y, c] of [[0.66, 0.46, 1.08], [1, 0, 0.62]]) for (let k = 0; k < n; k++) { const a = (k / n) * ROUND; g.p.push(Math.sin(a) * r, y, Math.cos(a) * r); g.c!.push(c, c, c, 1); }
  for (let k = 0; k < n; k++) { const e = (k + 1) % n; g.i.push(0, 1 + k, 1 + e, 1 + k, 1 + n + k, 1 + e, 1 + e, 1 + n + k, 1 + n + e); }
  return facing(g, (x, y, z) => [x, y + 0.3, z]);
})();
/** Ivy that has climbed a wall from its foot: about `u`, `w` m across there and `h` m up, thinning as it goes, `out` m before the frame; `on` says where there is wall to hold it */
export function ivy(shop: ReliefShop, paint: Paint, m: Matrix, u: number, w: number, h: number, out: number, seed: number, on: (u: number, v: number) => boolean = () => true): void {
  for (let k = 0, n = Math.round(w * h * 4.2); k < n; k++) {
    const t = hash(seed + k, 71) ** 1.3, v = h * t, a = u + (hash(seed + k, 72) * 2 - 1) * (w / 2) * (1 - 0.7 * t) + 0.3 * Math.sin(v * 1.9 + seed), r = 0.2 + 0.2 * hash(seed + k, 73);
    if (on(a, v)) shop.put(paint, LEAF, at(-a, v, out, (hash(seed + k, 74) - 0.5) * 0.7, r, r * 0.9, r, 90 * DEG).multiply(m), { tint: tone(IVY[k % 3], seed + k, 0.24) });
  }
}

/** Ivy wound round a column `r` m across the half, from its foot to `h` m up, thinner as it climbs */
export function twine(shop: ReliefShop, paint: Paint, m: Matrix, r: number, h: number, seed: number): void {
  for (let k = 0, n = Math.round(h * r * 30); k < n; k++) {
    const t = ((k + hash(seed + k, 71)) / n) ** 1.2, a = seed + h * t * 1.5 + (hash(seed + k, 72) - 0.5) * 2 * (1 - 0.6 * t), s = 0.14 + 0.13 * hash(seed + k, 73);
    shop.put(paint, LEAF, at(0, h * t, r + 0.02, (hash(seed + k, 74) - 0.5) * 0.5, s, s * 0.9, s, 90 * DEG).multiply(at(0, 0, 0, a)).multiply(m), { tint: tone(IVY[k % 3], seed + k, 0.24) });
  }
}

/** Blocks lying where they fell, within `r` m of a place: the nearer the middle, the more on top of others; `floor` is the ground */
export function rubble(shop: ReliefShop, wood: Paint, x: number, z: number, r: number, n: number, seed: number, floor: HeightField, rock: Rock = stone, size = 1): void {
  for (let k = 0; k < n; k++) {
    const s = seed * 53 + k, a = hash(s, 41) * ROUND, q = r * Math.sqrt(hash(s, 42)), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, l = (0.7 + 0.6 * hash(s, 43)) * size, t = (0.42 + 0.22 * hash(s, 44)) * size, up = Math.max(0, 1 - q / r) * 0.55 * size * (k % 3);
    shop.put(wood, eased(l, t, (0.5 + 0.3 * hash(s, 45)) * size, 0.07), at(px, floor(px, pz) + up - 0.1, pz, hash(s, 46) * 6, 1, 1, 1, (hash(s, 47) - 0.5) * 0.5, (hash(s, 48) - 0.5) * 0.5), { tint: rock(s) });
  }
}

// ---- a bridge of stone -------------------------------------------------------------------------------------------------------------

export interface StoneBridge {
  /** How far either side of its middle the road on it runs, along x and across, and how high that lies so far along, m */
  half: number; wide: number; deck: (u: number) => number;
  /** The water under it; how far either side of the middle its arch stands there, how thick that is, and how far along the walls on either side reach */
  foot: number; arch: number; thick: number; wall: number;
  /** How high those stand over the road */
  tall?: number; seed: number; rock?: Rock; sett?: Rock;
}

/**
 * A bridge of one arch along x with its middle at x, z: a road of setts between two low walls that stand just outside it, over an arch of wedges from bank to
 * bank. The road may be pointed at (men are set down on it), and has a floor under it that neither a click nor the eye falls through.
 */
export function stoneBridge(shop: ReliefShop, wood: Paint, x: number, z: number, o: StoneBridge): void {
  const m = at(x, 0, z), { half, wide, deck, foot, arch, thick } = o, rock = o.rock ?? stone, sett = o.sett ?? rock, tall = o.tall ?? 0.62, spring = foot - 0.1, rise = deck(0) - 0.3 - thick - spring;
  const lean = (u: number) => Math.atan2(deck(u + 0.05) - deck(u - 0.05), 0.1), on = (u: number, up: number, out: number): Matrix => at(0, up, out).multiply(at(u, deck(u), 0, 0, 1, 1, 1, 0, lean(u))).multiply(m);
  for (let k = 0, n = Math.round((half * 2) / 0.66), step = (half * 2) / n; k < n; k++) {
    const u = -half + (k + 0.5) * step, long = step / Math.cos(lean(u));
    shop.put(wood, box(long + 0.04, 0.12, wide * 2 + 0.2), on(u, -0.2, 0), { tint: BURNT, pick: true });
    for (let v = -wide - 0.1, j = 0; wide + 0.1 - v > 0.01; j++) {
      const s = o.seed * 71 + k * 19 + j;
      let l = (0.85 + 0.5 * hash(s, 28)) * (j === 0 && k % 2 ? 0.55 : 1);
      if (wide + 0.1 - v - l < 0.5) l = wide + 0.1 - v;
      shop.put(wood, eased(long - 0.04, 0.2, l - 0.04, 0.05), on(u, -0.19 - 0.02 * hash(s, 29), v + l / 2), { tint: sett(s), pick: true });
      v += l;
    }
  }
  // the arch: wedges square to its curve, a key at its crown
  const inner = (a: number): Pt => [Math.cos(a) * arch, spring + Math.sin(a) * rise], n = 17, outer = (a: number, q: number): Pt => { const [u, v] = inner(a), e = Math.hypot(rise * Math.cos(a), arch * Math.sin(a)); return [u + (rise * Math.cos(a) * q) / e, v + (arch * Math.sin(a) * q) / e]; };
  for (let k = 0; k < n; k++) {
    const a0 = ((k + 0.03) / n) * Math.PI, a1 = ((k + 0.97) / n) * Math.PI, key = k === (n - 1) / 2, q = thick + (key ? 0.14 : 0);
    shop.put(wood, solid([inner(a0), outer(a0, q), outer(a1, q), inner(a1)], wide * 2 + (key ? 0.98 : 0.8)), m, { tint: rock(o.seed + k * 5) });
  }
  // over it, from its back up to the road: courses on a dark filling
  const back = (v: number): number => { const t = (v - spring) / (rise + thick); return t >= 1 ? 0 : (arch + thick) * Math.sqrt(1 - t * t); };
  for (const s of [-1, 1]) {
    const face = at(0, 0, 0, s < 0 ? Math.PI : 0).multiply(m), out = wide + 0.27, top = (u: number) => deck(s < 0 ? u : -u);
    const line = Array.from({ length: 15 }, (_, k): Pt => { const u = (k / 7 - 1) * (arch + thick + 0.4); return [u, top(u) - 0.08]; }), under = Array.from({ length: 21 }, (_, k): Pt => outer((k / 20) * Math.PI, thick * 0.6));
    standing(shop, wood, [...line, ...under], 0.3, between(BURNT, stone(1), 0.25), by(face, 0, 0, out - 0.04), { scorch: 0.02 });
    for (let v = foot, k = 0; v < deck(0); v += 0.52, k++) for (const q of [-1, 1]) {
      for (let u = Math.max(0.02, back(v + 0.52) - 0.1), j = 0; arch + thick + 0.5 - u > 0.05; j++) {
        const e = o.seed * 31 + k * 13 + j * 3 + q, l = Math.min((0.9 + 0.6 * hash(e, 28)) * (j === 0 && k % 2 ? 0.6 : 1), arch + thick + 0.5 - u), mid = q * (u + l / 2), h = Math.min(0.48, top(mid) - 0.16 - v);
        if (h > 0.12) shop.put(wood, box(l - 0.05, h, 0.3), by(face, mid, v, out - 0.08 + 0.05 * hash(e, 29)), { tint: rock(e) });
        u += l;
      }
    }
    // the band the wall stands on, the wall and its coping, all lying along the road
    for (let k = 0, c = Math.round((o.wall * 2) / 1.15), l = (o.wall * 2) / c; k < c; k++) {
      const u = -o.wall + (k + 0.5) * l, w = l / Math.cos(lean(u)), e = o.seed * 17 + k * 3 + s;
      shop.put(wood, box(w - 0.03, 0.36, 0.62), on(u, -0.32, s * (wide + 0.31)), { tint: rock(e) });
      shop.put(wood, eased(w - 0.05, tall, 0.42, 0.05), on(u, 0.02, s * (wide + 0.31)), { tint: rock(e + 40) });
      shop.put(wood, eased(w - 0.04, 0.17, 0.6, 0.05), on(u, tall + 0.02, s * (wide + 0.31)), { tint: rock(e + 80) });
    }
    for (const q of [-1, 1]) {
      const u = q * (o.wall + 0.05), f = at(u, deck(u) - 0.5, s * (wide + 0.31)).multiply(m);
      shop.put(wood, eased(0.78, tall + 0.92, 0.78, 0.06), f, { tint: rock(o.seed + q + s * 3) });
      shop.put(wood, eased(0.94, 0.18, 0.94, 0.06), at(0, tall + 0.92, 0).multiply(f), { tint: rock(o.seed + 9 + q + s * 3) });
      shop.put(wood, ballGeo(0.3, 14), at(0, tall + 1.34, 0).multiply(f), { tint: rock(o.seed + 21) });
    }
  }
}
