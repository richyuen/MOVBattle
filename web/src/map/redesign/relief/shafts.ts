// What is cut down through a carved map's boards, where the map has a hole in it that can be looked into: a well through a deck, a floor sunk in a plateau. The
// kit's own edges and heaps of boards face outward (relief/veneer.ts, relief/storeys.ts); these are the same edges and beds seen from inside the hole. And
// the rail that keeps men out of one. Drawn only.
import type { Color3 } from "@babylonjs/core";
import { Profile, at, ballGeo, box, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { areaOf, outward } from "./lay";
import { BURNT } from "./scenery";
import { RAIL } from "./table";
import { ReliefShop, bead, between, stain } from "./veneer";

/** The same surface seen from its other side */
export const turned = (g: Geo): Geo => { for (let k = 0; k < g.i.length; k += 3) [g.i[k + 1], g.i[k + 2]] = [g.i[k + 2], g.i[k + 1]]; return g; };

export interface ShaftLook {
  /** What a board of its side is stained, counted from the foot; how thick one is, m, more or less; how far one may stand out into the hole */
  colour: (k: number) => Color3; bed?: number; proud?: number;
  /** How bright its foot is beside its top: 1 for no darker; or in red, green and blue, for the light of what burns down there */
  foot?: number | [number, number, number];
  /** The rounded rail round its mouth; null for none */
  rail?: Color3 | null;
  /** Seen from outside instead: not a hole's sides but those of a land that is cut off */
  out?: boolean;
  /** Fire that shows between its boards: its paint, and over which boards, counted from the foot */
  fire?: { paint: Paint; over: (k: number) => boolean };
  seed: number;
}

/** The sides of a hole cut down through a heap of boards from `top` to `foot`, and the rounded edge of the board it is cut in. They may be pointed at, as any board's side may */
export function shaft(shop: ReliefShop, wood: Paint, loop: Pt[], top: number, foot: number, look: ShaftLook): void {
  const out = outward(loop), ccw = areaOf(loop) > 0 !== !!look.out, way = look.out ? -1 : 1, n = loop.length, bed = look.bed ?? 0.9, proud = look.proud ?? 0.1, under = top - 0.08, all = under - foot, beds = Math.max(1, Math.round(all / bed));
  if (look.rail !== null && !look.out) shop.put(wood, turned(bead(loop, [[-0.62, 0.02, 1], [-0.4, 0.045, 0.94], [-0.16, 0.04, 0.7], [-0.04, -0.01, 0.42], [0, -0.09, 0.3]], () => top)), undefined, { tint: look.rail ?? RAIL, pick: true });
  const thick = Array.from({ length: beds }, (_, k) => 0.8 + 0.4 * hash(look.seed + k, 23)), sum = thick.reduce((a, b) => a + b, 0), off = (k: number) => (k >= beds ? 0 : proud * hash(look.seed + k, 24));
  const dim = look.foot ?? 1, deep = (y: number): [number, number, number] => { const t = (y - foot) / all; if (typeof dim === "number") return [dim + (1 - dim) * t, dim + (1 - dim) * t, dim + (1 - dim) * t]; const q = (1 - t) ** 2.4; return [1 + (dim[0] - 1) * q, 1 + (dim[1] - 1) * q, 1 + (dim[2] - 1) * q]; };
  // (a strip round the hole from one height and one place out to another, its shade at either edge)
  const strip = (y1: number, o1: number, t1: number, y0: number, o0: number, t0: number, tint?: Color3): void => {
    const g: Geo = { p: [], i: [], c: [] };
    for (let k = 0; k < n; k++) {
      const e = (k + 1) % n, q = g.p.length / 3;
      for (const [j, y, o, t] of [[k, y1, o1, t1], [e, y1, o1, t1], [e, y0, o0, t0], [k, y0, o0, t0]] as const) { const d = deep(y); g.p.push(loop[j][0] - out[j][0] * o * way, y, loop[j][1] - out[j][1] * o * way); g.c!.push(t * d[0], t * d[1], t * d[2], 1); }
      // (a face is seen from the side it runs anticlockwise from, and this is seen from within)
      if (ccw) g.i.push(q, q + 1, q + 2, q, q + 2, q + 3); else g.i.push(q, q + 2, q + 1, q, q + 3, q + 2);
    }
    if (tint) shop.put(wood, g, undefined, { tint, pick: true }); else shop.put(look.fire!.paint, { p: g.p, i: g.i }, undefined, { pick: true });
  };
  let y = foot;
  thick.forEach((q, k) => {
    const d = (q / sum) * all, up = y + d, tint = look.colour(k), o = off(k);
    if (look.fire?.over(k) && k < beds - 1) { strip(up - 0.1, o, 0.8, y, o, 0.86, tint); strip(up, o - 0.03, 1, up - 0.1, o - 0.03, 1); y = up; return; }
    strip(up - 0.1, o, 1, y, o, 0.86, tint);
    strip(up - 0.03, Math.max(0, o - 0.055), 1.12, up - 0.1, o, 1.02, tint);
    strip(up, Math.min(o, off(k + 1)) - 0.02, 0.5, up - 0.03, Math.max(0, o - 0.055), 0.8, between(BURNT, tint, 0.45));
    y = up;
  });
}

export interface RailLook { pale: Color3; rail: Color3; ball: Color3; high?: number; every?: number }
/** A balustrade along a closed line on level ground: a kerb, turned balusters, a rounded rail over them; posts with a ball on each at `posts`. A straight one is a line of two places there and back */
export function balustrade(shop: ReliefShop, wood: Paint, satin: Paint, line: Pt[], y: number, posts: Pt[], look: RailLook): void {
  const h = look.high ?? 1.02, every = look.every ?? 0.95, level = () => y;
  shop.put(wood, bead(line, [[0.29, -0.02, 0.7], [0.29, 0.13, 0.95], [0.23, 0.18, 1.06], [-0.23, 0.18, 1.06], [-0.29, 0.13, 0.95], [-0.29, -0.02, 0.7]], level), undefined, { tint: look.pale });
  shop.put(wood, bead(line, [[0.13, h - 0.17, 0.6], [0.2, h - 0.12, 0.9], [0.21, h - 0.05, 1], [0.12, h, 1.08], [-0.12, h, 1.08], [-0.21, h - 0.05, 1], [-0.2, h - 0.12, 0.9], [-0.13, h - 0.17, 0.6]], level), undefined, { tint: look.rail });
  const t = h - 0.34, spindle = turn(new Profile([[0, 0.1], [t * 0.1, 0.06], [t * 0.34, 0.125], [t * 0.72, 0.05], [t, 0.09]]), 7, 2);
  let left = every / 2;
  line.forEach((a, k) => {
    const b = line[(k + 1) % line.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left < l; left += every) {
      const x = a[0] + ((b[0] - a[0]) * left) / l, z = a[1] + ((b[1] - a[1]) * left) / l;
      if (posts.some(([p, q]) => Math.hypot(p - x, q - z) < 0.42)) continue;
      shop.put(satin, spindle, at(x, y + 0.17, z), { tint: look.pale });
    }
    left -= l;
  });
  for (const [x, z] of posts) {
    shop.put(wood, box(0.62, h + 0.06, 0.62), at(x, y, z), { tint: look.pale });
    shop.put(wood, box(0.76, 0.1, 0.76), at(x, y + h + 0.05, z), { tint: look.rail });
    shop.put(satin, ballGeo(0.27, 14), at(x, y + h + 0.38, z), { tint: look.ball });
  }
}

const orbs = new Map<number, Geo>();
/** A ball 1 m across the half, `seg` round and half as many up: a turned one (`ballGeo`) has nine rings whatever its size, and a large one's outline shows it. Laid by a matrix, never changed */
export function orb(seg: number): Geo {
  let g = orbs.get(seg);
  if (g) return g;
  g = { p: [], i: [] };
  const rows = Math.max(4, Math.round(seg / 2));
  for (let j = 0; j <= rows; j++) for (let k = 0; k < seg; k++) { const a = (j / rows) * Math.PI, b = (k / seg) * Math.PI * 2, r = Math.sin(a); g.p.push(Math.sin(b) * r, -Math.cos(a), Math.cos(b) * r); }
  for (let j = 0; j < rows; j++) for (let k = 0; k < seg; k++) { const e = (k + 1) % seg, q = j * seg, w = q + seg; g.i.push(q + k, w + k, q + e, q + e, w + k, w + e); }
  orbs.set(seg, g);
  return g;
}

/** A cloud of cotton wool: a long heap of rounds, larger in the middle, all on one flat foot. `r` m is its largest round; it lies along `way` and is some 3.4 of those long */
export function cloud(shop: ReliefShop, cotton: Paint, x: number, y: number, z: number, r: number, way: number, seed: number): void {
  const c = Math.cos(way), s = Math.sin(way), ball = orb(r > 1.7 ? 14 : 12);
  const one = (u: number, v: number, q: number, lift: number): void => {
    const g: Geo = { p: [], i: ball.i }, foot = q * 0.42 + lift;
    // (what would hang below its foot is pressed flat)
    for (let k = 0; k < ball.p.length; k += 3) { const h = ball.p[k + 1] * q * 0.9 + foot, a = u + ball.p[k] * q, b = v + ball.p[k + 2] * q * 0.94; g.p.push(x + a * c + b * s, y + (h < 0 ? h * 0.12 : h), z - a * s + b * c); }
    shop.put(cotton, g);
  };
  one(0, 0, r, 0);
  one((0.86 + 0.2 * hash(seed, 31)) * r, (hash(seed, 32) - 0.5) * 0.5 * r, r * (0.66 + 0.16 * hash(seed, 33)), 0);
  one(-(0.86 + 0.2 * hash(seed, 34)) * r, (hash(seed, 35) - 0.5) * 0.5 * r, r * (0.6 + 0.2 * hash(seed, 36)), 0);
  one((1.5 + 0.2 * hash(seed, 37)) * r, (hash(seed, 38) - 0.5) * 0.4 * r, r * (0.38 + 0.14 * hash(seed, 39)), 0);
  one(-(1.42 + 0.2 * hash(seed, 40)) * r, (hash(seed, 41) - 0.5) * 0.4 * r, r * (0.36 + 0.14 * hash(seed, 42)), 0);
  one((hash(seed, 43) - 0.5) * 0.9 * r, (hash(seed, 44) < 0.5 ? -0.62 : 0.62) * r, r * 0.6, 0);
  one((hash(seed, 45) < 0.5 ? -0.42 : 0.42) * r, 0.1 * r, r * 0.62, r * 0.5);
}

/** Stains more than one of these maps uses */
export const GILT = stain(0.95, 0.73, 0.27);
