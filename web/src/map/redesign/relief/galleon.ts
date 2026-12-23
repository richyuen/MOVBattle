// A galleon built of boards, moored with her gangplanks out (relief/maps/pirate.ts): strakes that bend up toward either end, two gilded mouldings with the
// guns between them, a stern of lit windows, a deck that sweeps up to it, a forecastle, three masts with their sails furled, a beak with a figurehead.
// She lies along z, her bow away from who looks. `u` is how far along her keel from her middle toward the bow, `v` how far across toward her gangplanks, m.
// Men stand on her: her decks lie at the map's own height to the hair, her rails on its colliders, and everything of her below the masts may be clicked.
import { Vector3, type Color3, type Matrix } from "@babylonjs/core";
import type { HeightField } from "../../terrain";
import { facing, tube } from "../../../units/redesign/wood/shop";
import { DEG, Profile, at, ballGeo, box, cap, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { BROWN, CREAM, HONEY, by, lettering, pane, standing, tone } from "./joinery";
import { pennant } from "./masonry";
import { BURNT } from "./scenery";
import { eased } from "./storeys";
import { ReliefShop, between, stain } from "./veneer";

/** Where she lies: her middle; which way her gangplanks run (1: toward +x); what her upper works are painted, her name, and how high a man stands on her */
export interface Berth { x: number; z: number; side: 1 | -1; trim: Color3; name: string; height: HeightField }
export interface ShipPaints { wood: Paint; gilt: Paint; lit: Paint; cloth: Paint }

/** Her decks and rails as the battle has them (map/tabs/pirate.ts, half as large again): how far she runs aft and forward, where the rail stands, the forecastle, how high the waist lies */
const STERN = -23.25, BOW = 22.5, RAIL = { in: 8.55, out: 9.75 }, FORE = { u0: 4.5, u1: 12, v: 8.025 }, DECK = 8.4, SWEEP = -8.25;
/** Her gangplanks: where the rail opens for one, which way it leans from square; how wide, how long, how high its head */
const PLANKS: Pt[] = [[-13.5, -0.18], [0, 0.04], [13.5, 0.16]], PLANK = { half: 2.4, long: 13.05, high: 9.225 }, GAP = 2.7;
/** Half her beam by height, how far forward her stem stands and where her side begins to round to it: bluff at the water, thrust out over it above */
const FULL = new Profile([[-1.2, 8.7], [0, 9.4], [1.9, 9.95], [3.6, 10.35], [5.2, 10.35], [7.2, 10], [9, RAIL.out], [24, RAIL.out]]);
const STEM = new Profile([[-1.2, 22.3], [0, 22.8], [1.9, 23.7], [3.6, 25.3], [5.6, 28], [7.6, 30.8], [9.6, 33], [24, 33]]), SHOULDER = new Profile([[-1.2, 15.5], [1.9, 17.5], [5, 20.4], [7.6, 22.4], [24, 22.4]]);
/** The places along her that are drawn: every opening and every step of her decks has one at either side; then round the bow, degrees */
const ALONG = [STERN, -21.75, -20.3, -19, -17.6, -16.21, -16.19, -14.8, -13.5, -12.1, -10.81, -10.79, -9.4, -8, -5.4, -2.71, -2.69, 0, 2.69, 2.71, 3.7, 5.3, 8, 10.79, 10.81, 11.2, 12.8, 14.5, 16.19, 16.21, 19, 21.75, 22.4], ROUND = [15, 30, 45, 58, 70, 80, 90];
const RUN = 0.72, STATIONS = [...ALONG.map((u) => (RUN * (u - STERN)) / (22.4 - STERN)), ...ROUND.map((a) => RUN + ((1 - RUN) * a) / 90)];

const HULL = stain(0.63, 0.38, 0.2), TAR = stain(0.36, 0.22, 0.13), BAND = stain(0.93, 0.74, 0.44), BOARD = stain(0.94, 0.8, 0.58), IRON = stain(0.24, 0.23, 0.25), SAIL = stain(0.98, 0.93, 0.8), ROPE = stain(0.5, 0.38, 0.24);
/** Her strakes: the lowest's foot, how wide one is; and where the two gilded mouldings run, at her middle */
const LOW = -1.1, COURSE = 0.78, GILT = [4, 7];

/** How much higher a line along her lies there than at her middle */
const sheer = (u: number, y: number): number => 0.0016 * u * u * Math.min(1, Math.max(0, y / 6));
/** A place on her side: `t` from the stern (0) to the stem (1), `y` up, `out` proud of it */
function skin(t: number, y: number, out = 0): Pt {
  const full = FULL.r(y) + out, stem = STEM.r(y) + out, from = SHOULDER.r(y);
  if (t <= RUN) return [STERN + ((from - STERN) * t) / RUN, full];
  const a = ((t - RUN) / (1 - RUN)) * 90 * DEG;
  return [from + (stem - from) * Math.sin(a), full * Math.max(0, Math.cos(a)) ** (0.8 + 0.45 * Math.min(1, Math.max(0, y / 7)))];
}

/** A board whose top has these corners, in turn, `t` m thick */
export function slat(c: Vector3[], t: number): Geo {
  const g: Geo = { p: [], i: [] }, low = c.map((q) => new Vector3(q.x, q.y - t, q.z)), mid = [...c, ...low].reduce((a, b) => a.add(b)).scale(1 / (c.length * 2));
  const face = (q: Vector3[]): void => {
    const k = g.p.length / 3, turned = Vector3.Dot(Vector3.Cross(q[1].subtract(q[0]), q[2].subtract(q[0])), q[0].subtract(mid)) > 0;
    for (const v of q) g.p.push(v.x, v.y, v.z);
    for (let j = 1; j + 1 < q.length; j++) g.i.push(k, ...(turned ? [k + j + 1, k + j] : [k + j, k + j + 1]));
  };
  face(c); face(low);
  c.forEach((q, k) => { const e = (k + 1) % c.length; face([q, c[e], low[e], low[k]]); });
  return g;
}

export function galleon(shop: ReliefShop, { wood, gilt, lit, cloth }: ShipPaints, o: Berth): void {
  const { x, z, side: b, trim, height } = o, P = (u: number, y: number, v: number): Vector3 => new Vector3(x + b * v, y, z + u);
  const known = new Map<number, number>(), deck = (u: number): number => { const k = Math.round(Math.min(21.8, Math.max(-21.55, u)) * 100), h = known.get(k) ?? height(x, z + k / 100); known.set(k, h); return h; }, rail = (u: number): number => (deck(u - 0.8) + deck(u + 0.8)) / 2 + 1.3;
  const open = (s: number, u: number): boolean => s > 0 && PLANKS.some(([c]) => Math.abs(u - c) < GAP);
  const rod = (p: Vector3, q: Vector3, r0: number, r1: number, seg: number, tint: Color3, paint = wood): void => shop.put(paint, tube([p, q], (t) => r0 + (r1 - r0) * t, seg), undefined, { tint });
  /** A frame on her side `s`, toward one who looks at it from over the water (to his right is her bow on one side, her stern on the other) */
  const onSide = (s: number, u: number, y: number, out = 0): Matrix => at(x + b * s * (FULL.r(y) + out), y, z + u, b * s * 90 * DEG);

  // ---- her sides: strakes, each of a few planks of its own shade, sawn off at her rail and notched for the gangplanks
  // (of her upper works two whole strakes are cream, the rest in her own colour)
  const painted = (y: number, seed: number, pale: boolean): Color3 => tone(y < 0.8 ? TAR : y > 1.9 && y < 2.8 ? between(TAR, HULL, 0.4) : y < GILT[0] - 0.4 ? HULL : y < GILT[1] - 0.4 ? BAND : y < 8.2 ? HULL : pale ? CREAM : trim, seed, 0.2);
  // (a strake's section: how far up it, how far proud, its shade: a dark seam, a face, an edge that catches the light)
  const section = (y0: number, proud: number): Array<[number, number, number]> => [[y0, proud, 0.8], [y0 + COURSE - 0.13, proud, 1], [y0 + COURSE - 0.03, proud - 0.05, 1.14], [y0 + COURSE, proud - 0.11, 0.45]];
  const N = STATIONS.length - 1;
  for (const s of [-1, 1]) {
    const lid = (u: number): number => (u > 23.3 ? 8.2 + 0.02 * (u - 23.3) ** 1.9 : open(s, u) ? DECK : rail(u));
    // (a dark skin behind them: the seams between strakes are open, and neither the eye nor a click may go through)
    const back: Geo = { p: [], i: [] }, high = 12;
    STATIONS.forEach((t, h) => {
      const top = lid(skin(t, 8)[0]) - 0.05;
      for (let r = 0; r <= high; r++) { const y = LOW + ((top - LOW) * r) / high, [u, v] = skin(t, y, -0.15); back.p.push(x + b * s * v, y, z + u); if (h && r) { const n = h * (high + 1) + r; back.i.push(n, n - 1, n - high - 1, n - 1, n - high - 2, n - high - 1); } }
    });
    shop.put(wood, facing(back, (_x, _y, pz) => [b * s, 0, pz - z > 24 ? 1 : 0]), undefined, { tint: BURNT, pick: true });
    for (let k = 0; LOW + k * COURSE < 18.5; k++) {
      const y0 = LOW + k * COURSE, proud = (y0 > 1.9 && y0 < 2.8 ? 0.16 : 0) + 0.05 * hash(k, 21), rows = section(y0, proud), ends = [0, 5 + ((k * 5) % 7), 14 + ((k * 3) % 6), 23 + ((k * 4) % 7), N];
      for (let j = 0; j + 1 < ends.length; j++) {
        const g: Geo = { p: [], i: [], c: [] };
        for (let q = ends[j]; q < ends[j + 1]; q++) {
          const c = [q, q + 1].map((h) => { const u = skin(STATIONS[h], y0)[0], top = lid(u), up = sheer(u, y0); return { h, top, up }; });
          if (c.every(({ top, up }) => y0 + up > top - 0.02)) continue;
          for (let r = 0; r < 3; r++) {
            const n = g.p.length / 3;
            for (const [w, e] of [[r, 0], [r + 1, 0], [r + 1, 1], [r, 1]] as const) { const { h, top, up } = c[e], y = Math.min(top, rows[w][0] + up), [u, v] = skin(STATIONS[h], y, rows[w][1]); g.p.push(x + b * s * v, y, z + u); g.c!.push(rows[w][2], rows[w][2], rows[w][2], 1); }
            g.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
          }
        }
        if (g.i.length) shop.put(wood, facing(g, (_x, _y, pz) => [b * s, 0, pz - z > 24 ? 1 : 0]), undefined, { tint: painted(y0, k * 7 + j + (s > 0 ? 50 : 0), k === 13 || k === 18), pick: true });
      }
    }
    for (const y0 of GILT) {
      const g: Geo = { p: [], i: [] }, rows: Pt[] = [[-0.17, 0], [-0.1, 0.17], [0.1, 0.17], [0.17, 0]];
      STATIONS.forEach((t, k) => { const up = y0 + sheer(skin(t, y0)[0], y0); for (const [dy, out] of rows) { const [u, v] = skin(t, up + dy, out); g.p.push(x + b * s * v, up + dy, z + u); } if (k) for (let r = 0; r < 3; r++) { const n = (k - 1) * 4 + r; g.i.push(n, n + 1, n + 5, n, n + 5, n + 4); } });
      shop.put(gilt, facing(g, (_x, _y, pz) => [b * s, 0, pz - z > 24 ? 1 : 0]));
    }
    // the rail: its inner face, a cap along it, and a post either side of every opening
    ALONG.forEach((u, k) => {
      const e = ALONG[k + 1];
      if (e === undefined || open(s, (u + e) / 2)) return;
      shop.put(wood, slat([P(u, rail(u) + 0.14, s * (RAIL.in - 0.12)), P(e, rail(e) + 0.14, s * (RAIL.in - 0.12)), P(e, rail(e) + 0.14, s * (RAIL.out + 0.22)), P(u, rail(u) + 0.14, s * (RAIL.out + 0.22))], 0.2), undefined, { tint: BROWN, pick: true });
      if (u < -21.8 || e > 21.8) return;
      const foot = (q: number): number => (q < SWEEP ? deck(q) : DECK) - 0.06, a = P(u, foot(u), s * RAIL.in), c = P(e, foot(e), s * RAIL.in), d = P(e, rail(e), s * RAIL.in), f = P(u, rail(u), s * RAIL.in);
      shop.put(wood, facing({ p: [a, c, d, f].flatMap((q) => [q.x, q.y, q.z]), i: [0, 1, 2, 0, 2, 3] }, () => [-b * s, 0, 0]), undefined, { tint: tone(between(HONEY, HULL, 0.4), k, 0.16), pick: true });
    });
  }
  for (const [c] of PLANKS) for (const e of [-1, 1]) {
    const u = c + e * (GAP + 0.18), top = rail(u) + 0.45;
    shop.put(wood, eased(1.34, top - 8.2, 0.42, 0.06), at(x + b * 9.15, 8.2, z + u), { tint: BROWN, pick: true });
    shop.put(gilt, ballGeo(0.36, 12), at(x + b * 9.15, top + 0.22, z + u));
  }

  // ---- her decks: the waist and the foredeck of planks laid along her, the forecastle a house across her, the sweep to the stern of planks laid across
  const plank = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, tint: Color3): void => shop.put(wood, slat([P(u0, y0, v0), P(u1, y1, v0), P(u1, y1, v1), P(u0, y0, v1)], 0.14), undefined, { tint, pick: true });
  const wide = 17.7 / 21, lengths = (u0: number, u1: number, v: number, w: number, y: number, seed: number): void => {
    for (let u = u0, k = 0; u < u1 - 0.1; k++) { let e = u + 5.2 + 2.6 * hash(seed + k, 31) - (k ? 0 : 3 * hash(seed, 32)); if (u1 - e < 2) e = u1; plank(u + 0.02, e - 0.02, v - w / 2 + 0.025, v + w / 2 - 0.025, y, y, tone(BOARD, seed + k * 3, 0.22)); u = e; }
  };
  shop.put(wood, slat([P(SWEEP - 0.2, DECK - 0.1, -8.9), P(22.2, DECK - 0.1, -8.9), P(22.2, DECK - 0.1, 8.9), P(SWEEP - 0.2, DECK - 0.1, 8.9)], 0.1), undefined, { tint: BURNT, pick: true });
  for (let k = 0; k < 21; k++) { const v = -8.85 + (k + 0.5) * wide; for (const [u0, u1] of k % 20 ? [[SWEEP, FORE.u0], [FORE.u1, 22]] : [[SWEEP, 22]]) lengths(u0, u1, v, wide, DECK, k * 13 + u1); }
  for (let k = 0; k < 19; k++) lengths(FORE.u0, FORE.u1, -FORE.v + (k + 0.5) * ((FORE.v * 2) / 19), (FORE.v * 2) / 19, 10.5, 400 + k * 13);
  const mid = (FORE.u0 + FORE.u1) / 2, house = at(x, DECK, z + mid, Math.PI), high = 10.5 - DECK;
  shop.put(wood, box(FORE.v * 2 - 0.1, high - 0.08, FORE.u1 - FORE.u0 - 0.1), at(x, DECK, z + mid), { tint: BURNT, pick: true });
  for (let k = 0; k < 3; k++) shop.put(wood, eased(FORE.v * 2, high / 3 - 0.07, FORE.u1 - FORE.u0, 0.05), at(x, DECK + (k * (high - 0.12)) / 3, z + mid), { tint: tone(k === 1 ? CREAM : trim, k + 60, 0.12), pick: true });
  const front = (FORE.u1 - FORE.u0) / 2;
  for (const v of [-4.6, 4.6]) { shop.put(wood, box(1.7, 1.86, 0.1), by(house, v, 0, front), { tint: BROWN }); for (let k = 0; k < 3; k++) shop.put(wood, box(0.45, 1.72, 0.16), by(house, v + (k - 1) * 0.48, 0, front + 0.02), { tint: tone(HONEY, k + 5, 0.3) }); }
  for (const v of [-1.7, 0, 1.7]) pane(shop, wood, lit, house, v, 0.72, front, 0.85, 0.8, BROWN, true);
  shop.put(gilt, box(FORE.v * 2 + 0.1, 0.2, 0.16), by(house, 0, high - 0.2, front + 0.02));
  const lift = 23, step = (-21.95 - SWEEP) / lift;
  for (let k = 0; k < lift; k++) { const u0 = SWEEP + k * step, u1 = u0 + step; plank(u0 - 0.02, u1 + 0.02, -8.85, 8.85, height(x, z + Math.max(-21.55, u0)), height(x, z + Math.max(-21.55, u1)), tone(BOARD, k + 90, 0.22)); }
  // (the step up from the after gangplank's head to the sweep beside it, a ladder on it)
  for (let k = 0; k < 6; k++) { const u0 = PLANKS[0][0] - GAP + (k * GAP) / 3, u1 = u0 + GAP / 3; shop.put(wood, facing({ p: [P(u0, 8.3, 8.86), P(u1, 8.3, 8.86), P(u1, deck(u1), 8.86), P(u0, deck(u0), 8.86)].flatMap((q) => [q.x, q.y, q.z]), i: [0, 1, 2, 0, 2, 3] }, () => [b, 0, 0]), undefined, { tint: tone(BAND, k + 7, 0.25), pick: true }); }

  // ---- the gangplanks: four boards side by side with cleats across, on piles set close: men are drawn on the boards wherever they walk, so nothing opens under them
  for (const [c, fan] of PLANKS) {
    const Q = (d: number, a: number, up = 0): Vector3 => P(c + d * Math.sin(fan) + a * Math.cos(fan), PLANK.high * (1 - Math.max(0, d) / PLANK.long) + up, 9 + d * Math.cos(fan) - a * Math.sin(fan)), w = PLANK.half / 2;
    for (let k = 0; k < 4; k++) { const a = (k - 2) * w, cut = 5 + 3 * hash(k + c, 41); for (const [d0, d1] of [[-0.14, cut], [cut, PLANK.long]]) shop.put(wood, slat([Q(d0, a + 0.02), Q(d1 - 0.02, a + 0.02), Q(d1 - 0.02, a + w - 0.02), Q(d0, a + w - 0.02)], 0.2), undefined, { tint: tone(HONEY, k * 3 + d0 + c, 0.24), pick: true }); }
    shop.put(wood, slat([Q(-0.14, -PLANK.half, -0.12), Q(PLANK.long, -PLANK.half, -0.12), Q(PLANK.long, PLANK.half, -0.12), Q(-0.14, PLANK.half, -0.12)], 0.3), undefined, { tint: BROWN, pick: true });
    for (let d = 1.1; d < PLANK.long - 0.6; d += 1.15) shop.put(wood, slat([Q(d, -2.2, 0.07), Q(d + 0.2, -2.2, 0.07), Q(d + 0.2, 2.2, 0.07), Q(d, 2.2, 0.07)], 0.09), undefined, { tint: BROWN, pick: true });
    const piles = 21;
    for (const e of [-1, 1]) {
      const wall = [0.5, PLANK.long - 0.4].map((d) => Q(d, e * 2.18, -0.36));
      shop.put(wood, facing({ p: [wall[0].x, -0.3, wall[0].z, wall[1].x, -0.3, wall[1].z, wall[1].x, wall[1].y, wall[1].z, wall[0].x, wall[0].y, wall[0].z], i: [0, 1, 2, 0, 2, 3] }, () => { const n = Q(0, e, 0).subtract(Q(0, 0, 0)); return [n.x, 0, n.z]; }), undefined, { tint: BURNT, pick: true });
      for (let k = 0; k < piles; k++) { const d = 0.75 + (k * (PLANK.long - 1.5)) / (piles - 1), p = Q(d, e * 2.2, -0.3); if (p.y > 0.25) shop.put(wood, turn(new Profile([[-0.3, 0.29], [p.y, 0.25]]), 7, 1), at(p.x, 0, p.z, k), { tint: tone(k % 5 === 2 ? BROWN : HULL, k + e * 30 + c, 0.34), pick: true }); }
      for (const d of [3.4, 7.2]) rod(Q(d - 2.6, e * 2.5, -1.5), new Vector3(Q(d + 1.6, e * 2.5).x, 0.5, Q(d + 1.6, e * 2.5).z), 0.12, 0.12, 6, HONEY);
    }
  }

  // ---- the guns: a port in a gilded frame, its lid up, the muzzle run out
  for (const s of [-1, 1]) for (const u of [-19.2, -14.8, -10.4, -6, -1.6, 2.8, 7.2, 11.6, 16]) {
    const m = onSide(s, u, 5.5 + sheer(u, 5.5));
    shop.put(gilt, box(1.5, 1.5, 0.12), by(m, 0, -0.75, 0));
    shop.put(wood, box(1.16, 1.16, 0.18), by(m, 0, -0.58, 0), { tint: stain(0.1, 0.07, 0.06) });
    shop.put(wood, eased(1.3, 1.2, 0.12, 0.03), by(m, 0, 0.72, 0.08, 0, 62 * DEG), { tint: trim });
    shop.put(wood, tube([new Vector3(0, -0.05, -0.2), new Vector3(0, -0.02, 1.15)], (t) => 0.34 - 0.08 * t, 12), m, { tint: IRON });
    shop.put(wood, tube([new Vector3(0, -0.02, 1), new Vector3(0, -0.02, 1.22)], () => 0.34, 12), m, { tint: IRON });
    shop.put(wood, tube([new Vector3(0, -0.02, 1.1), new Vector3(0, -0.02, 1.235)], () => 0.18, 8), m, { tint: stain(0.05, 0.05, 0.05) });
  }

  // ---- her stern, which she turns to us: courses, two rows of lit windows, a gallery, her name, a gilded crest and three lanterns
  const T = at(x, 0, z + STERN, Math.PI), rise = sheer(STERN, 9), lee: Geo = { p: [], i: [] };
  for (let r = 0; r <= 10; r++) { const y = LOW + r * 1.85; for (const e of [-1, 1]) lee.p.push(e * (FULL.r(y) - 0.02), y, -0.12); if (r) lee.i.push(r * 2 - 2, r * 2, r * 2 - 1, r * 2 - 1, r * 2, r * 2 + 1); }
  shop.put(wood, facing(lee, () => [0, 0, 1]), T, { tint: BURNT, pick: true });
  for (let k = 0; LOW + k * COURSE < 17.4; k++) {
    const y0 = LOW + k * COURSE, g: Geo = { p: [], i: [], c: [] };
    section(y0, 0.02 + 0.04 * hash(k, 22)).forEach(([y, out, t], r) => { for (const e of [-1, 1]) { g.p.push(e * FULL.r(y), y, out); g.c!.push(t, t, t, 1); } if (r) g.i.push(r * 2 - 2, r * 2, r * 2 - 1, r * 2 - 1, r * 2, r * 2 + 1); });
    shop.put(wood, facing(g, () => [0, 0, 1]), T, { tint: painted(y0 - rise * 0.7, k * 7 + 90, k === 15 || k === 19), pick: true });
  }
  shop.put(wood, box(RAIL.out * 2 - 0.1, 2.6, 1.36), at(x, 16.2, z + STERN + 0.74), { tint: between(HONEY, HULL, 0.4), pick: true });
  shop.put(wood, eased(RAIL.out * 2 + 0.5, 0.24, 1.8, 0.06), at(x, 18.7, z + STERN + 0.7), { tint: BROWN, pick: true });
  for (const y of [GILT[0] + sheer(STERN, GILT[0]), GILT[1] + rise, 11, 14.1]) shop.put(gilt, eased(FULL.r(y) * 2 + 0.3, 0.32, 0.4, 0.08), by(T, 0, y - 0.16, 0.05));
  for (let k = 0; k < 6; k++) pane(shop, wood, lit, T, (k - 2.5) * 2.9, 8.75, 0.08, 1.5, 1.7, BROWN, true);
  for (let k = 0; k < 5; k++) pane(shop, wood, lit, T, (k - 2) * 3.1, 11.7, 0.08, 1.5, 1.7, BROWN, true);
  shop.put(wood, eased(FULL.r(8) * 2 + 0.7, 0.26, 1.5, 0.07), by(T, 0, GILT[1] + rise, 0.7), { tint: BROWN });
  for (let k = 0; k <= 16; k++) shop.put(wood, turn(new Profile([[0, 0.12], [0.2, 0.17], [0.42, 0.08], [0.6, 0.12], [0.72, 0.1]]), 8, 1), by(T, (k - 8) * 1.24, GILT[1] + rise + 0.24, 1.3), { tint: CREAM });
  shop.put(gilt, eased(FULL.r(8) * 2 + 0.7, 0.18, 0.3, 0.05), by(T, 0, GILT[1] + rise + 0.95, 1.3));
  for (const v of [-4.4, 4.4]) { shop.put(gilt, box(1.5, 1.5, 0.14), by(T, v, 5.3, 0.05)); shop.put(wood, box(1.16, 1.16, 0.2), by(T, v, 5.47, 0.05), { tint: stain(0.1, 0.07, 0.06) }); }
  shop.put(wood, box(0.5, 7.6, 1.1), by(T, 0, -0.9, 0.5), { tint: TAR });
  for (const y of [1.2, 3.4, 5.6]) shop.put(gilt, box(0.6, 0.22, 1.16), by(T, 0, y, 0.5));
  shop.put(wood, eased(8.6, 1.5, 0.2, 0.06), by(T, 0, 14.75, 0.08), { tint: between(BURNT, trim, 0.45) });
  lettering(shop, gilt, by(T, 0, 15.5, 0.24), o.name, 0.95, stain(1, 0.96, 0.85));
  const crest: Pt[] = [[-9.9, 17], [9.9, 17], [10, 18.3], ...Array.from({ length: 17 }, (_, k): Pt => { const a = 1 - k / 8; return [a * 9.2, 18.5 + 1.15 * (Math.cos(a * Math.PI) * 0.5 + 0.5) + 0.16 * Math.abs(Math.sin(a * 9))]; }), [-10, 18.3]];
  standing(shop, wood, crest, 0.3, trim, by(T, 0, 0, 0.25), { side: BROWN, lip: CREAM, back: true, scorch: 0.16, pick: true });
  const sun = Array.from({ length: 28 }, (_, k): Pt => { const a = (k / 28) * Math.PI * 2, r = k % 2 ? 0.66 : 1.05; return [Math.cos(a) * r, Math.sin(a) * r]; });
  standing(shop, gilt, sun, 0.14, CREAM, by(T, 0, 18.1, 0.36), { side: CREAM, lip: CREAM });
  for (const v of [-7.4, 0, 7.4]) {
    const m = by(T, v, v ? 18.8 : 19.7, -0.4);
    shop.put(gilt, turn(new Profile([[0, 0.3], [0.12, 0.3], [0.2, 0.1], [0.5, 0.1], [0.62, 0.46], [0.74, 0.5]]), 10, 1), m);
    shop.put(lit, turn(new Profile([[0.74, 0.42], [1.3, 0.5], [1.75, 0.4]]), 8, 1), m);
    shop.put(gilt, turn(new Profile([[1.72, 0.54], [1.84, 0.52], [2.2, 0.2], [2.3, 0.12], [2.5, 0.14], [2.62, 0]]), 10, 1), m);
  }
  // a bay of windows at either quarter, stepping out from her side and in again
  for (const s of [-1, 1]) {
    const m = onSide(s, -20.4, 9.2), way = b * s;
    for (const [y, h, w, d, tint, paint] of [[-1.5, 0.5, 2, 0.7, HULL, wood], [-1, 0.5, 2.9, 1.2, HULL, wood], [-0.5, 0.3, 4, 1.7, CREAM, gilt], [-0.2, 2.5, 3.5, 1.4, trim, wood], [2.3, 0.3, 4, 1.7, CREAM, gilt], [2.6, 0.5, 3.1, 1.3, BROWN, wood], [3.1, 0.5, 2, 0.8, BROWN, wood]] as const) shop.put(paint, eased(w, h, d * 2, 0.08), by(m, 0, y, 0), { tint, pick: paint === wood });
    for (const u of [-0.85, 0.85]) pane(shop, wood, lit, m, u, 0.35, 1.36, 1, 1.4, BROWN, true);
    // (the pane that looks aft, as the windows of her stern do)
    pane(shop, wood, lit, at(x + way * (RAIL.out + 0.7), 9.2, z - 20.4 - 1.72, Math.PI), 0, 0.35, 0, 0.8, 1.4, BROWN, true);
  }

  // ---- her beak: a grating before the bulkhead, the bowsprit over it, a figurehead at the stem, an anchor at either bow
  shop.put(wood, box(RAIL.out * 2 - 0.1, 3, 1.4), at(x, 6.9, z + BOW), { tint: between(HONEY, HULL, 0.5), pick: true });
  shop.put(wood, eased(RAIL.out * 2 + 0.4, 0.22, 1.8, 0.06), at(x, 9.84, z + BOW), { tint: BROWN, pick: true });
  const beak = STATIONS.filter((t) => t >= RUN - 1e-6).map((t) => skin(t, 7.7, -0.1));
  shop.put(wood, cap([...beak.map(([u, v]): Pt => [x + v, z + u]), ...beak.slice(0, -1).reverse().map(([u, v]): Pt => [x - v, z + u])], 7.7), undefined, { tint: BOARD, pick: true });
  for (let k = 0; k < 3; k++) shop.put(wood, eased(RAIL.out * 2 - 0.2, 0.68, 0.16, 0.04), at(x, 7.74 + k * 0.7, z + BOW + 0.72), { tint: tone(k === 1 ? CREAM : trim, k + 80, 0.14), pick: true });
  shop.put(gilt, box(RAIL.out * 2 + 0.1, 0.16, 0.24), at(x, 9.7, z + BOW + 0.74));
  for (const v of [-5, 5]) { shop.put(wood, box(1.7, 1.8, 0.12), at(x + v, 7.74, z + BOW + 0.82), { tint: BROWN }); for (let k = 0; k < 3; k++) shop.put(wood, box(0.45, 1.66, 0.16), at(x + v + (k - 1) * 0.48, 7.74, z + BOW + 0.84), { tint: tone(HONEY, k + 15, 0.3) }); }
  for (let k = 0; k < 8; k++) { const u = 23.9 + k * 1.05, v = 9.2 * Math.max(0.05, 1 - ((u - 22.4) / 10) ** 2) ** 0.62; shop.put(wood, box(v * 2 - 0.5, 0.1, 0.22), at(x, 7.68, z + u), { tint: BROWN }); }
  rod(P(20.6, 9.6, 0), P(41.5, 18, 0), 0.46, 0.2, 10, HONEY);
  const horse: Pt[] = [[-1.5, -1.6], [0.2, -1.7], [0.8, -0.5], [0.9, 0.7], [1.4, 1], [2.5, 0.6], [2.95, 1], [2.75, 1.7], [1.8, 2.3], [1.35, 3.1], [0.95, 2.5], [0.2, 2.35], [0.35, 1.9], [-0.45, 1.6], [-0.3, 1.1], [-1, 0.6], [-0.85, 0], [-1.5, -0.5]];
  standing(shop, gilt, horse, 0.7, CREAM, at(x + 0.35, 9.3, z + 32.6, 90 * DEG), { side: CREAM, lip: CREAM, back: true, scorch: 0.12 });
  for (const s of [-1, 1]) {
    const A = (u: number, y: number): Vector3 => P(19.4 + u, y, s * 10.75);
    rod(A(0, 8.2), A(0, 4.2), 0.15, 0.19, 8, IRON); rod(A(0, 4.3), A(1.35, 5.3), 0.19, 0.12, 8, IRON); rod(A(0, 4.3), A(-1.35, 5.3), 0.19, 0.12, 8, IRON); rod(A(-1, 7.6), A(1, 7.6), 0.13, 0.13, 6, BROWN);
  }

  // ---- her masts, slim, their yards braced round a little and the sails furled on them, shrouds down to the rail
  const roll = (u: number, y: number, long: number, fat: number, brace: number, seed: number, slope = 0): void => {
    const c = Math.cos(brace), k = Math.sin(brace), place = (q: number, up: number, on: number): Vector3 => P(u + q * k + on, y + up + q * slope, q * c), n = 18;
    shop.put(wood, tube([place(-long / 2, 0, 0), place(-long / 4, 0, 0), place(long / 4, 0, 0), place(long / 2, 0, 0)], (t) => 0.2 - 0.11 * Math.abs(2 * t - 1), 8), undefined, { tint: BROWN });
    shop.put(cloth, tube(Array.from({ length: n + 1 }, (_, j) => place((j / n - 0.5) * long * 0.9, -0.34 - 0.1 * Math.abs(Math.sin((j / n) * Math.PI * 5)), 0.1)), (t) => fat * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.3) * (0.78 + 0.22 * Math.abs(Math.sin(t * Math.PI * 5)) + 0.08 * hash(seed + Math.round(t * n), 51)), 9), undefined, { tint: SAIL });
    for (let j = 1; j < 5; j++) { const q = (j / 5 - 0.5) * long * 0.9; shop.put(wood, tube([place(q - 0.09, -0.3, 0.05), place(q + 0.09, -0.3, 0.05)], () => fat * 0.92, 9), undefined, { tint: ROPE }); }
  };
  const mast = (u: number, tall: number, shrouds: number[], yards: Array<[up: number, long: number]>, fly: Color3 | null): void => {
    const foot = deck(u), top = foot + tall, hang = foot + tall * 0.7;
    rod(P(u, foot - 0.1, 0), P(u, top, 0), 0.44, 0.2, 10, HONEY);
    for (const t of [0.02, 0.3, 0.52]) rod(P(u, foot + tall * t, 0), P(u, foot + tall * t + 0.3, 0), 0.5, 0.5, 10, BROWN);
    shop.put(wood, turn(new Profile([[-0.5, 0.4], [-0.1, 1.05], [0.1, 1.2], [0.75, 1.3], [0.76, 1.12], [0.1, 0.95]]), 14, 1), at(x, hang, z + u), { tint: HULL });
    for (const [up, long] of yards) roll(u + 0.55, foot + up, long, 0.62, 0.13 * b, u + up);
    for (const s of [-1, 1]) {
      const feet = shrouds.map((q) => P(q, rail(q) + 0.1, s * (RAIL.out + 0.1))), head = P(u, hang - 0.2, 0);
      feet.forEach((f) => rod(f, head, 0.055, 0.045, 4, ROPE));
      for (let j = 1; j < 9; j++) { const t = j / 10.5; rod(Vector3.Lerp(feet[0], head, t), Vector3.Lerp(feet[feet.length - 1], head, t), 0.03, 0.03, 3, ROPE); }
    }
    if (fly) pennant(shop, wood, at(x, top - 0.2, z + u, 90 * DEG), 2.6, 3.6, fly); else shop.put(gilt, ballGeo(0.34, 10), at(x, top + 0.2, z + u));
  };
  mast(9.9, 15.5, [5.4, 6.8, 8.2, 9.6], [[7.4, 13], [12.4, 8.6]], trim);
  mast(-1.35, 19, [-3.4, -5, -6.6, -8.2], [[8.8, 14.6], [15.2, 9.8]], stain(0.98, 0.8, 0.36));
  mast(-12.15, 12.5, [-16.8, -18, -19.2], [], null);
  // the mizzen's one long yard, slung aslant
  const slung = (t: number): Vector3 => P(-18.4 + 11.6 * t, 18.2 + 6.4 * (1 - t), 0.5);
  rod(slung(0), slung(1), 0.13, 0.16, 8, BROWN);
  shop.put(cloth, tube(Array.from({ length: 15 }, (_, j) => slung(0.04 + (j / 14) * 0.92).add(new Vector3(0, -0.34, 0))), (t) => 0.4 * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.3) * (0.8 + 0.2 * Math.abs(Math.sin(t * Math.PI * 5))), 9), undefined, { tint: SAIL });
  // stays from mast to mast and out to the bowsprit
  for (const [p, q] of [[P(-1.35, 25.6, 0), P(9.9, 14.5, 0)], [P(9.9, 24.6, 0), P(40.6, 17.6, 0)], [P(9.9, 20.6, 0), P(33, 14.6, 0)], [P(-12.15, 21.6, 0), P(-1.35, 14.8, 0)]] as const) rod(p, q, 0.05, 0.05, 4, ROPE);
}
