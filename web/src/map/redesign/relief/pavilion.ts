// What the two walled gardens of the East are dressed with, Dynasty by day (relief/maps/dynasty.ts) and Spooky 2 by night (relief/maps/spooky_2.ts): roofs
// that sweep down and out to corners that turn up, towers built of them, gates over a path, lanterns of stone and of paper, fences with lanterns on them,
// pines trained into clouds, blossom, bamboo, pillars of rock. As the rest of what stands on a carved map, all of one stained wood and told its colour,
// each thing in a frame of its own (relief/joinery.ts). Drawn only.
import type { Color3, Matrix } from "@babylonjs/core";
import { DEG, Profile, at, ballGeo, box, cap, hash, turn, type Geo, type Paint, type Pt } from "../wood/set";
import { CREAM, PANE, by, ribbed, standing, strata, strut, tone } from "./joinery";
import { BARK, BURNT, ballTree, sawnBoard, sawnRound } from "./scenery";
import { ReliefShop, Sheet, between, sawn, stain } from "./veneer";

/** Lacquer, a brown one beside the red army's enamel; glazed tiles; gilding */
export const LACQUER = stain(0.74, 0.3, 0.2), JADE = stain(0.2, 0.5, 0.45), GILT = stain(0.9, 0.67, 0.28);

// ---- underfoot, printed on the land's sheet -------------------------------------------------------------------------------------------

const within = ({ ctx }: Sheet, loops: Pt[][], print: () => void): void => {
  ctx.save();
  ctx.beginPath();
  for (const l of loops) { l.forEach(([x, z], k) => ctx[k ? "lineTo" : "moveTo"](x, z)); ctx.closePath(); }
  ctx.clip();
  print();
  ctx.restore();
};

/** The joints of a path's flags: across its lines a metre or so apart, and one down the middle of every other pair */
export function flagged(sheet: Sheet, loops: Pt[][], lines: Pt[][], ink = "rgba(92,66,40,0.5)"): void {
  const { ctx } = sheet;
  within(sheet, loops, () => {
    ctx.strokeStyle = ink; ctx.lineWidth = 0.12;
    ctx.beginPath();
    for (const run of lines) {
      let gone = 0, next = 0, n = 0;
      for (let k = 1; k < run.length; k++) {
        const [a, b] = run[k - 1], [c, e] = run[k], l = Math.hypot(c - a, e - b), u = (c - a) / l, v = (e - b) / l;
        for (; next < gone + l; next += 0.95 + 0.5 * hash(n, 71), n++) { const t = next - gone, x = a + u * t, z = b + v * t, w = 0.7 * (hash(n, 72) - 0.5); ctx.moveTo(x - v * 2.4, z + u * 2.4); ctx.lineTo(x + v * 2.4, z - u * 2.4); if (n % 2) { ctx.moveTo(x - v * w, z + u * w); ctx.lineTo(x - v * w + u * 1.15, z + u * w + v * 1.15); } }
        gone += l;
      }
    }
    ctx.stroke();
  });
}

/** Gravel as it is raked: straight across each bed (its middle, and how far it reaches along x and z), and in rings about each rock (its middle, and half of it across) */
export function raked(sheet: Sheet, loops: Pt[][], beds: Array<readonly [number, number, number, number]>, rocks: Array<readonly [number, number, number]>, bare = "rgb(219,219,219)"): void {
  const { ctx } = sheet, rake = (path: () => void): void => { for (const [dx, colour] of [[0, "rgba(120,100,74,0.42)"], [0.13, "rgba(255,255,255,0.5)"]] as const) { ctx.save(); ctx.translate(dx * 0.7, -dx); ctx.strokeStyle = colour; ctx.lineWidth = 0.13; ctx.beginPath(); path(); ctx.stroke(); ctx.restore(); } };
  within(sheet, loops, () => {
    for (const [x, z, u, v] of beds) rake(() => { for (let k = -v - 3; k < v + 3; k += 0.46) { ctx.moveTo(x - u - 3, z + k); ctx.lineTo(x + u + 3, z + k); } });
    ctx.fillStyle = bare;
    for (const [x, z, r] of rocks) { ctx.beginPath(); ctx.arc(x, z, r + 1.75, 0, Math.PI * 2); ctx.fill(); }
    for (const [x, z, r] of rocks) rake(() => { for (let k = 0; k < 4; k++) { ctx.moveTo(x + r + 0.4 + k * 0.45, z); ctx.arc(x, z, r + 0.4 + k * 0.45, 0, Math.PI * 2); } });
  });
}

/** A band of flags round a square: how far out it begins and ends, m, how many flags to a side, and what each is stained */
export type Band = [from: number, to: number, many: number, stain: (k: number) => Color3];

/** A square court of flags in bands about a well `pit` m across the half, level with the ground, their joints running in to its middle, and the well's kerb */
export function court(shop: ReliefShop, wood: Paint, bands: Band[], pit: number, kerb: (seed: number) => Color3): void {
  const half = bands[0][0], under = (x0: number, x1: number, z0: number, z1: number) => shop.put(wood, cap([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], -0.03), undefined, { tint: BURNT, pick: true });
  under(-half, half, -half, -pit); under(-half, half, pit, half); under(-half, -pit, -pit, pit); under(pit, half, -pit, pit);
  for (let s = 0; s < 4; s++) {
    const m = at(0, 0, 0, s * 90 * DEG);
    bands.forEach(([a, b, n, paint], j) => {
      for (let k = 0; k < n; k++) {
        const u = -1 + (2 * k) / n, v = -1 + (2 * (k + 1)) / n, g = 0.025;
        shop.put(wood, cap([[u * b + g, b + g], [v * b - g, b + g], [v * a - g, a - g], [u * a + g, a - g]], 0), m, { tint: paint(s * 20 + j * 7 + k), pick: true });
      }
    });
    const n = Math.round(pit * 1.34), long = ((pit + 0.44) * 2) / n;
    for (let k = 0; k < n; k++) shop.put(wood, box(long, 0.14, 0.44), at((k - (n - 1) / 2) * long, 0, pit + 0.2).multiply(m), { tint: kerb(s * 7 + k), pick: true });
  }
}

// ---- roofs ---------------------------------------------------------------------------------------------------------------------------

export interface SweptLook {
  /** Half of the roof across at its eaves and where it ends above, how high it rises between them, and how far its corners turn up, m */
  half: number; top: number; rise: number; lift?: number;
  /** Its tiles, the ridges down its corners, and its underside with the board along the eaves */
  colour: Color3; ridge: Color3; eaves?: Color3;
  rows?: number; seed: number;
}

/** A square roof of tiles laid in rows on four sides that sweep down and out to corners turned up; its eaves, halfway along a side, at the frame's foot */
export function sweptRoof(shop: ReliefShop, wood: Paint, m: Matrix, o: SweptLook): void {
  const { half, top, rise, colour, ridge, seed } = o, big = Math.min(1, 0.22 + half * 0.13), lap = 0.13 * big, lift = o.lift ?? rise * 0.42, eaves = o.eaves ?? between(BURNT, LACQUER, 0.7), rows = o.rows ?? Math.max(4, Math.round((half - top) / 0.52)), cols = Math.max(6, Math.round((half * 2) / 0.6));
  // (a place on the side that faces z: `u` along it from corner to corner, -1 to 1, `v` from the eaves up)
  const place = (u: number, v: number, over = 0): [number, number, number] => { const w = (half + (top - half) * v) * (1 + 0.06 * Math.abs(u) ** 5 * (1 - v)); return [u * w, rise * v ** 1.5 + lift * Math.abs(u) ** 3.2 * (1 - v) ** 2.2 + over, w]; };
  const tiles: Geo = { p: [], i: [], c: [] }, board: Geo = { p: [], i: [], c: [] };
  const face = (g: Geo, a: number[], b: number[], c: number[], d: number[], lo: number, hi: number): void => { const q = g.p.length / 3; g.p.push(...a, ...b, ...c, ...d); g.i.push(q, q + 2, q + 1, q, q + 3, q + 2); for (const t of [lo, lo, hi, hi]) g.c!.push(t, t, t, 1); };
  for (let j = 0; j < cols; j++) {
    const a = -1 + (2 * j) / cols, b = -1 + (2 * (j + 1)) / cols;
    for (let k = 0; k < rows; k++) {
      const t = (j % 2 ? 0.84 : 1.06) * (0.92 + 0.16 * hash(seed + j * 7 + k * 31, 3)), v = k / rows, w = (k + 1) / rows;
      face(tiles, place(a, v, lap), place(b, v, lap), place(b, w, 0.02), place(a, w, 0.02), t, t * 0.8);
      face(tiles, place(a, v, -0.03), place(b, v, -0.03), place(b, v, lap), place(a, v, lap), t * 0.45, t * 0.62);
    }
    // the board along the eaves, and the roof's underside, back to the wall
    const c = place(a, 0, -0.03), d = place(b, 0, -0.03), e = place(a, 0, -0.03 - 0.24 * big), f = place(b, 0, -0.03 - 0.24 * big), g = Math.max(top, half * 0.5), q = [a * g, -0.12, g], r = [b * g, -0.12, g];
    face(board, e, f, d, c, 1, 1);
    face(board, q, r, f, e, 0.5, 0.75);
  }
  for (let s = 0; s < 4; s++) {
    const n = at(0, 0, 0, s * 90 * DEG).multiply(m);
    shop.put(wood, tiles, n, { tint: colour });
    shop.put(wood, board, n, { tint: eaves });
    const run = Array.from({ length: 7 }, (_, k) => place(1, (k / 6) * 0.98, 0.04 + lap)), tip = place(1, 0, 0);
    for (let k = 1; k < run.length; k++) strut(shop, wood, n, [-run[k - 1][0], run[k - 1][1], run[k - 1][2]], [-run[k][0], run[k][1], run[k][2]], 0.26 * big, tone(ridge, seed + s * 7 + k, 0.12));
    strut(shop, wood, n, [-tip[0] + 0.05, tip[1] + 0.12 * big, tip[2] - 0.05], [-tip[0] - 0.3 * big, tip[1] + 0.6 * big, tip[2] + 0.3 * big], 0.2 * big, ridge);
  }
}

/** The staff on a tower's top: rings one over another, a ball, a point */
export function finial(shop: ReliefShop, wood: Paint, m: Matrix, h: number, colour: Color3): void {
  const f: Pt[] = [[0, h * 0.13], [h * 0.06, h * 0.13], [h * 0.09, h * 0.05]];
  for (let k = 0; k < 4; k++) f.push([h * (0.15 + k * 0.12), h * 0.04], [h * (0.19 + k * 0.12), h * (0.12 - k * 0.018)], [h * (0.22 + k * 0.12), h * (0.12 - k * 0.018)], [h * (0.25 + k * 0.12), h * 0.035]);
  shop.put(wood, turn(new Profile([...f, [h * 0.68, h * 0.03], [h * 0.76, h * 0.075], [h * 0.84, h * 0.03], [h, 0]]), 12, 1), m, { tint: colour });
}

/** A window of lattice: `w` by `h`, its middle at `u`, its sill at `v` */
export function lattice(shop: ReliefShop, wood: Paint, m: Matrix, u: number, v: number, out: number, w: number, h: number, bars: Color3, glass?: Paint): void {
  shop.put(wood, box(w + 0.2, h + 0.2, 0.1), by(m, u, v - 0.1, out), { tint: bars });
  shop.put(glass ?? wood, box(w, h, 0.12), by(m, u, v, out + 0.01), { tint: glass ? CREAM : PANE });
  const n = Math.max(2, Math.round(w / 0.42)), k = Math.max(2, Math.round(h / 0.5));
  for (let j = 1; j < n; j++) shop.put(wood, box(0.06, h, 0.16), by(m, u - w / 2 + (j * w) / n, v, out + 0.02), { tint: bars });
  for (let j = 1; j < k; j++) shop.put(wood, box(w, 0.06, 0.16), by(m, u, v + (j * h) / k, out + 0.02), { tint: bars });
}

// ---- towers and gates ------------------------------------------------------------------------------------------------------------------

/** A storey of a pagoda: half of its walls across, how tall they are, half of its roof across at the eaves, and how high that rises */
export interface Storey { half: number; tall: number; eave: number; rise: number }
export interface PagodaLook { wall: Color3; post: Color3; roof: Color3; ridge: Color3; seed: number; glass?: Paint; lean?: number }

/** A tower of storeys, each under a swept roof of its own, walls of boards between lacquered posts, lattice all round, a door to the front and the back; how high it stands */
export function pagoda(shop: ReliefShop, wood: Paint, m: Matrix, storeys: Storey[], o: PagodaLook): number {
  const { wall, post, roof, ridge, seed } = o;
  let y = 0;
  storeys.forEach(({ half, tall, eave, rise }, k) => {
    const last = k === storeys.length - 1, n = at((o.lean ?? 0) * y * 0.6, y, 0, 0, 1, 1, 1, 0, -(o.lean ?? 0) * k).multiply(m), bays = half > 3.6 ? 3 : half > 2.2 ? 3 : 1;
    shop.put(wood, box(half * 2 - 0.36, tall + 0.4, half * 2 - 0.36), n, { tint: wall });
    // a walk round each upper storey, on the roof below
    if (k) shop.put(wood, box(half * 2 + 1.1, 0.16, half * 2 + 1.1), at(0, -0.1, 0).multiply(n), { tint: between(BURNT, post, 0.75) });
    for (let s = 0; s < 4; s++) {
      const f = at(0, 0, 0, s * 90 * DEG).multiply(n), wide = (half * 2) / bays;
      for (let j = 0; j < bays; j++) strut(shop, wood, f, [-half + j * wide, 0, half], [-half + j * wide, tall, half], k ? 0.3 : 0.4, tone(post, seed + s * 5 + j, 0.14), 8);
      for (const [v, t] of [[tall - 0.3, 0.3], [0, 0.2]] as const) shop.put(wood, box(half * 2, t, 0.24), by(f, 0, v, half - 0.02), { tint: post });
      // brackets under the eaves
      const many = Math.round(half * 2 / 0.95);
      for (let j = 0; j <= many; j++) shop.put(wood, box(0.26, 0.34, 0.62), by(f, -half + (j * half * 2) / many, tall - 0.02, half + 0.18), { tint: j % 2 ? between(BURNT, ridge, 0.75) : between(BURNT, roof, 0.8) });
      for (let j = 0; j < bays; j++) {
        const u = -half + (j + 0.5) * wide, door = !k && s % 2 === 0 && j === 1, w = wide - 0.85, h = tall - 1.15;
        if (door) { for (const e of [-1, 1]) { shop.put(wood, box(w / 2 + 0.1, tall - 0.75, 0.16), by(f, u + e * (w / 4 + 0.07), 0.2, half - 0.12), { tint: tone(post, seed + e, 0.2).scale(0.8) }); shop.put(wood, ballGeo(0.09, 8), by(f, u + e * 0.2, tall * 0.42, half), { tint: ridge }); } }
        else if (w > 0.4) lattice(shop, wood, f, u, 0.62, half - 0.14, w, h, between(BURNT, post, 0.8), o.glass);
        // the walk's own rail
        if (k) for (const [v, t] of [[0.62, 0.1], [0.3, 0.07]] as const) shop.put(wood, box(wide + 0.36, t, 0.09), by(f, u, v, half + 0.48), { tint: post });
      }
      if (k) for (let j = 0; j <= 4; j++) shop.put(wood, box(0.13, 0.74, 0.13), by(f, (j / 2 - 1) * (half + 0.48), 0, half + 0.48), { tint: post });
    }
    const next = storeys[k + 1];
    sweptRoof(shop, wood, at(0, tall + 0.22, 0).multiply(n), { half: eave, top: last ? 0.16 : next.half - 0.1, rise, lift: rise * (last ? 0.24 : 0.42), colour: roof, ridge, seed: seed + k * 11 });
    if (last) finial(shop, wood, at(0, tall + rise + 0.1, 0).multiply(n), 1.1 + rise * 0.5, ridge);
    y += tall + rise + 0.16;
  });
  return y;
}

/** A gate over a path: two posts `half` m either side of its middle, two beams across them, the upper one swept up at its ends under a dark cap */
export function torii(shop: ReliefShop, wood: Paint, m: Matrix, half: number, h: number, colour: Color3, cap = stain(0.24, 0.2, 0.2), t = 0.62): void {
  for (const s of [-1, 1]) {
    strut(shop, wood, m, [s * (half + 0.12), -0.3, 0], [s * (half - 0.08), h, 0], t, tone(colour, s + 3, 0.12), 12);
    shop.put(wood, turn(new Profile([[-0.3, t * 0.86], [0.5, t * 0.8], [0.6, t * 0.6]]), 12, 1), by(m, s * half, 0, 0), { tint: cap });
  }
  const wide = half + h * 0.24, bow = (u: number) => 0.5 * Math.abs(u / wide) ** 2.4, beam = (low: number, up: number, over: number): Pt[] => [...Array.from({ length: 13 }, (_, k): Pt => { const u = (k / 6 - 1) * (wide + over); return [u, h + low + bow(u)]; }), ...Array.from({ length: 13 }, (_, k): Pt => { const u = (1 - k / 6) * (wide + over); return [u, h + up + bow(u)]; })];
  standing(shop, wood, beam(-0.02, 0.5, 0), 0.62, colour, by(m, 0, 0, 0.31), { back: true, side: colour, scorch: 0.05 });
  standing(shop, wood, beam(0.46, 0.76, 0.22), 0.9, cap, by(m, 0, 0, 0.45), { back: true, side: cap, scorch: 0.05 });
  shop.put(wood, box(half * 2 + 1.5, 0.42, 0.36), by(m, 0, h - 1.28, 0), { tint: tone(colour, 9, 0.1) });
  shop.put(wood, box(0.74, 0.86, 0.2), by(m, 0, h - 0.88, 0.1), { tint: cap });
  shop.put(wood, box(0.5, 0.62, 0.24), by(m, 0, h - 0.76, 0.12), { tint: GILT });
}

// ---- lanterns ---------------------------------------------------------------------------------------------------------------------------

/** A lantern cut from stone, `h` m high: a foot, a stem, a box for the light, a hat turned up at its edge */
export function stoneLantern(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, h: number, colour: Color3, seed: number): void {
  const six = (f: Pt[], k: number) => shop.put(wood, turn(new Profile(f.map(([y, r]): Pt => [y * h, r * h])), 6, 1), m, { tint: tone(colour, seed + k, 0.16) });
  six([[-0.08, 0.25], [0.07, 0.25], [0.11, 0.2]], 1);
  six([[0.1, 0.1], [0.42, 0.085]], 2);
  six([[0.4, 0.09], [0.46, 0.19], [0.52, 0.2]], 3);
  shop.put(lit, turn(new Profile([[h * 0.52, h * 0.115], [h * 0.7, h * 0.115]]), 6, 1), m);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; shop.put(wood, box(h * 0.045, h * 0.2, h * 0.045), at(Math.cos(a) * h * 0.125, h * 0.51, Math.sin(a) * h * 0.125, -a).multiply(m), { tint: colour }); }
  six([[0.69, 0.2], [0.7, 0.29], [0.745, 0.28], [0.79, 0.14], [0.86, 0.06], [0.88, 0.045]], 4);
  shop.put(wood, ballGeo(h * 0.055, 10), at(0, h * 0.92, 0).multiply(m), { tint: colour });
}

/** A paper lantern hung from a place, `r` m across the half: ribbed, a dark hoop above and below, a tassel */
export function paperLantern(shop: ReliefShop, wood: Paint, lit: Paint, m: Matrix, r: number, colour: Color3): void {
  const f = Array.from({ length: 9 }, (_, k): Pt => { const a = (k / 8 - 0.5) * Math.PI * 0.86; return [-r * 1.15 + Math.sin(a) * r * 0.92, Math.cos(a) * r]; });
  shop.put(lit, ribbed(turn(new Profile(f), 18, 1), 18, 0.18), m, { tint: colour });
  for (const y of [-r * 0.28, -r * 2.02]) shop.put(wood, turn(new Profile([[y - r * 0.06, r * 0.42], [y + r * 0.1, r * 0.42]]), 10, 1), m, { tint: BURNT });
  shop.put(wood, box(0.04, r * 0.3, 0.04), at(0, -r * 0.2, 0).multiply(m), { tint: BURNT });
  shop.put(wood, turn(new Profile([[-r * 2.7, r * 0.12], [-r * 2.1, r * 0.05]]), 6, 1), m, { tint: colour });
}

/** Lacquered posts in a row, two rails from each to the next (none where they stand farther apart than `most` m), on every other one a little lantern under a hat of its own; where a post stands lower than its rails ask, in water, `down` is by how much */
export function lanternFence(shop: ReliefShop, wood: Paint, lit: Paint, posts: Array<[x: number, y: number, z: number, down?: number]>, colour: Color3, roof: Color3, seed: number, most = 1.6): void {
  posts.forEach(([x, y, z, down = 0], k) => {
    const m = at(x, y, z), high = k % 2 ? 1.12 : 1.3;
    shop.put(wood, box(0.3, high + 0.5 + down, 0.3), at(0, -0.5 - down, 0).multiply(m), { tint: tone(colour, seed + k, 0.16) });
    if (k % 2) shop.put(wood, turn(new Profile([[high, 0.2], [high + 0.08, 0.22], [high + 0.24, 0.05]]), 8, 1), m, { tint: roof });
    else {
      shop.put(wood, box(0.56, 0.08, 0.56), at(0, high, 0).multiply(m), { tint: colour });
      shop.put(lit, box(0.36, 0.38, 0.36), at(0, high + 0.08, 0).multiply(m));
      for (const a of [-1, 1]) for (const b of [-1, 1]) shop.put(wood, box(0.07, 0.4, 0.07), at(a * 0.19, high + 0.07, b * 0.19).multiply(m), { tint: colour });
      sweptRoof(shop, wood, at(0, high + 0.48, 0).multiply(m), { half: 0.5, top: 0.05, rise: 0.4, lift: 0.1, rows: 3, colour: roof, ridge: GILT, seed: seed + k });
    }
    const p = posts[k - 1];
    if (p && Math.hypot(p[0] - x, p[2] - z) < most) for (const up of [0.42, 0.92]) strut(shop, wood, at(0, 0, 0), [-p[0], p[1] + up, p[2]], [-x, y + up, z], 0.13, tone(colour, seed + k + 40, 0.16));
  });
}

// ---- what grows ------------------------------------------------------------------------------------------------------------------------

/** A pine trained into clouds: a bent trunk, flat pads of needles on its arms, the lowest `bare` m up, so that who stands under it is seen */
export function cloudPine(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, colour: Color3, seed: number, bare = 2.3): void {
  const m = at(x, y, z, hash(seed, 1) * 6), bend = (t: number): [number, number, number] => [Math.sin(t * 3.4 + seed) * h * 0.1 * t, t * h, Math.cos(t * 2.7 + seed) * h * 0.07 * t], pads = Math.max(3, Math.round(h * 0.8));
  for (let k = 0; k < 6; k++) strut(shop, satin, m, k ? bend(k / 6) : [0, -0.3, 0], bend((k + 1) / 6), h * 0.075 * (1.25 - k * 0.13), BARK, 8);
  const pad = (u: number, v: number, w: number, r: number, k: number) => shop.put(satin, turn(new Profile([[-r * 0.16, 0], [-r * 0.12, r * 0.72], [r * 0.06, r], [r * 0.28, r * 0.74], [r * 0.42, 0]]), 16, 2), at(-u, v, w, 0, 1).multiply(m), { tint: tone(colour, seed + k, 0.24) });
  for (let k = 0; k < pads; k++) {
    const t = Math.max(bare / h, 0.5) + ((1 - Math.max(bare / h, 0.5)) * k) / pads, a = k * 2.4 + seed, [u, v, w] = bend(t), r = h * (0.27 - 0.13 * (k / pads)), out = r * 0.95, up = Math.max(v, bare + r * 0.16);
    strut(shop, satin, m, [u, v - 0.1, w], [u + Math.cos(a) * out * 0.8, up, w + Math.sin(a) * out * 0.8], h * 0.035, BARK, 6);
    pad(u + Math.cos(a) * out, up, w + Math.sin(a) * out, r, k);
  }
  pad(...bend(1), h * 0.17, 9);
}

/** A tree in blossom: a trunk that forks, its crown of balls of two shades, clear of the ground by `bare` m */
export function blossom(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, h: number, colour: Color3, pale: Color3, seed: number, bare = 2.1): void {
  const m = at(x, y, z, hash(seed, 1) * 6), r = h * 0.24, mid = Math.max(bare + r, h * 0.62);
  strut(shop, satin, m, [0, -0.3, 0], [h * 0.05, mid * 0.62, 0], h * 0.07, BARK, 9);
  shop.put(satin, turn(new Profile([[-0.2, h * 0.075], [0.12, h * 0.055], [0.4, h * 0.036]]), 9, 1), m, { tint: BARK });
  const n = 6;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + hash(seed, k + 2), q = k === n - 1 ? 0 : r * 1.05, u = h * 0.05 + Math.cos(a) * q, w = Math.sin(a) * q, v = (k === n - 1 ? mid + r * 0.95 : mid + (hash(seed, k + 9) - 0.5) * r * 0.5), s = r * (0.86 + 0.3 * hash(seed, k + 15));
    strut(shop, satin, m, [h * 0.05, mid * 0.6, 0], [u, v, w], h * 0.032, BARK, 6);
    shop.put(satin, ballGeo(1, 18), by(m, u, Math.max(v, bare + s * 0.86), w), { tint: tone(between(colour, pale, hash(seed, k + 21)), seed + k, 0.1) });
  }
}

/** A clump of bamboo: `n` jointed canes leaning apart, leaves in blades at their heads */
export function bamboo(shop: ReliefShop, satin: Paint, x: number, y: number, z: number, n: number, h: number, colour: Color3, seed: number, spread = 0.9): void {
  for (let k = 0; k < n; k++) {
    const s = seed * 17 + k, a = hash(s, 1) * 6.28, q = Math.sqrt(hash(s, 2)) * spread, tall = h * (0.72 + 0.4 * hash(s, 3)), m = at(x + Math.cos(a) * q, y - 0.2, z + Math.sin(a) * q, a, 1, 1, 1, 0, (hash(s, 4) - 0.6) * 0.16), joints = Math.max(4, Math.round(tall / 0.9)), f: Pt[] = [];
    for (let j = 0; j < joints; j++) { const u = (j / joints) * tall, r = 0.1 * (1 - 0.6 * (j / joints)); f.push([u, r * 1.3], [u + 0.06, r], [u + tall / joints - 0.05, r * 0.94]); }
    shop.put(satin, turn(new Profile(f), 6, 1), m, { tint: tone(between(colour, stain(0.72, 0.74, 0.36), 0.55 * hash(s, 5)), s, 0.2) });
    for (let j = 0; j < 7; j++) shop.put(satin, box(1.15, 0.03, 0.2), at(0.52, 0, 0).multiply(at(0, tall * (0.6 + 0.4 * (j / 6)), 0, j * 2.3 + a, 1, 1, 1, 0, -0.35 - 0.3 * hash(s, j + 6))).multiply(m), { tint: tone(colour, s + j, 0.34) });
  }
}

/** A pillar of rock in beds, sheer and round-topped, moss on some of its ledges and little trees on its head: `r` m across the half at its foot, `h` high */
export function pillar(shop: ReliefShop, wood: Paint, satin: Paint, x: number, y: number, z: number, r: number, h: number, rock: [Color3, Color3], moss: Color3, seed: number, trees = 3): void {
  const m = at(x, y, z), wide = (t: number) => r * (t > 0.86 ? Math.sqrt(Math.max(0.05, 1 - ((t - 0.86) / 0.16) ** 2)) * 0.8 : 1 - 0.2 * t), green = (k: number) => hash(seed + k, 61) < 0.24;
  strata(shop, wood, m, h, 0.62, seed, (t, k) => { const w = sawnRound(0, 0, wide(t) * (0.92 + 0.16 * hash(seed + k, 62)), 0.22, seed + (k >> 2), 22), a = (hash(seed + k, 63) - 0.5) * r * 0.1; return [w.map(([p, q]): Pt => [p + a, q - a])]; }, (t, k) => (t > 0.9 || green(k) ? tone(moss, seed + k, 0.2) : tone(between(rock[0], rock[1], hash(seed + k, 64)), seed + k, 0.14)), 0.8, 0.06);
  for (let k = 0; k < trees; k++) { const a = k * 2.3 + seed, q = r * 0.34; ballTree(shop, satin, x + Math.cos(a) * q, y + h * 0.95, z + Math.sin(a) * q, r * (0.2 + 0.12 * hash(seed, k + 70)), r * 0.12, tone(moss, k + seed, 0.3), seed + k); }
}

// ---- on the water ----------------------------------------------------------------------------------------------------------------------

/** Pads of lotus lying on the water about a place, a flower here and there */
export function lotus(shop: ReliefShop, wood: Paint, satin: Paint, x: number, y: number, z: number, n: number, spread: number, bloom: Color3, seed: number): void {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + seed, q = spread * Math.sqrt((k + 0.4) / n), r = 0.34 + 0.32 * hash(seed + k, 3), u = x + Math.cos(a) * q, w = z + Math.sin(a) * q, round = sawnRound(u, w, r, 0.06, seed + k, 14);
    // (a pad has a slit cut in to its middle)
    round[Math.floor(hash(seed + k, 4) * 14)] = [u, w];
    sawnBoard(shop, wood, round, y + 0.05, 0.05, tone(stain(0.34, 0.6, 0.36), seed + k, 0.3), 0.03);
    if (k % 3 === 1) for (let j = 0; j < 7; j++) shop.put(satin, turn(new Profile([[0, 0.03], [0.14, 0.1], [0.36, 0]]), 5, 1), at(0, 0, 0, 0, 1, 1, 0.5, j ? 0.62 : 0).multiply(at(u + 0.08, y + 0.06, w, j * 60 * DEG)), { tint: tone(bloom, seed + j, 0.14) });
  }
}

/** A carp, cut from a board and let into the water, `long` m from nose to tail, its nose `way` round from x */
export function carp(shop: ReliefShop, wood: Paint, x: number, y: number, z: number, long: number, way: number, colour: Color3, patch: Color3): void {
  const c = Math.cos(way), s = Math.sin(way), cut = (l: Pt[]): Pt[] => l.map(([u, v]) => [x + (u * c - v * s) * long, z + (u * s + v * c) * long]);
  sawnBoard(shop, wood, cut([[0.5, 0], [0.4, 0.09], [0.16, 0.14], [0.02, 0.24], [-0.02, 0.12], [-0.24, 0.05], [-0.5, 0.17], [-0.42, 0.01], [-0.5, -0.15], [-0.24, -0.04], [-0.02, -0.12], [0.02, -0.24], [0.16, -0.14], [0.4, -0.09]].map(([u, v]): Pt => [u, v]).reverse()), y + 0.03, 0.03, colour, 0.02);
  shop.put(wood, turn(new Profile([[0, 0.09 * long], [0.01, 0.09 * long]]), 10, 1), at(x + c * long * 0.14, y + 0.035, z + s * long * 0.14), { tint: patch });
}

/** Water going over an edge at the frame's foot, `wide` m of it, and down `drop` m: strips of blue and white bent over it, foam where they end */
export function cascade(shop: ReliefShop, satin: Paint, wool: Paint, m: Matrix, wide: number, drop: number, blues: Color3[], seed: number): void {
  const n = Math.max(5, Math.round(wide / 0.36)), t = wide / n, white = stain(0.93, 0.98, 1);
  for (let k = 0; k < n; k++) {
    const u = -wide / 2 + (k + 0.5) * t, far = 0.55 + 0.3 * hash(seed + k, 5), long = drop * (0.94 + 0.1 * hash(seed + k, 6)), run: Pt[] = [[-1.2, 0.02], [-0.2, 0.02], [far * 0.45, -0.12], [far * 0.85, -0.55], [far, -1.2], [far + 0.12, -long]], g: Geo = { p: [], i: [], c: [] };
    run.forEach(([z, y], j) => { g.p.push(-t / 2, y, z, t / 2, y, z); const s = 1 + 0.12 * (j % 2); g.c!.push(s, s, s, 1, s, s, s, 1); if (j) { const q = j * 2; g.i.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
    shop.put(satin, g, by(m, u, 0, 0), { tint: hash(seed + k, 7) < 0.34 ? white : tone(blues[Math.floor(hash(seed + k, 8) * blues.length)], k, 0.16) });
  }
  for (let k = 0; k < n + 2; k++) { const r = 0.3 + 0.34 * hash(seed + k, 9); shop.put(wool, ballGeo(r, 10), by(m, (hash(seed + k, 10) - 0.5) * (wide + 1.2), -drop + r * 0.2, 0.9 + (hash(seed + k, 11) - 0.3) * 1.1), { tint: white }); }
}

/**
 * A pleasure boat lying on the water at the frame's foot, `long` m from stem to stern, its bow to the right of whoever stands before it: a dragon's head
 * and tail cut from board, a cabin amidships under a roof of its own.
 */
export function barge(shop: ReliefShop, wood: Paint, m: Matrix, long: number, hull: Color3, roof: Color3, seed: number): void {
  const half = long / 2, wide = long * 0.17, beam = (t: number) => wide * (1 - Math.abs(t) ** 2.8), n = 16;
  const round = (out: number): Pt[] => [...Array.from({ length: n + 1 }, (_, k): Pt => { const t = (k / n) * 2 - 1; return [-t * half * (0.9 + 0.1 * out), -beam(t) * out]; }), ...Array.from({ length: n - 1 }, (_, k): Pt => { const t = 1 - ((k + 1) / n) * 2; return [-t * half * (0.9 + 0.1 * out), beam(t) * out]; })];
  // three strakes, each standing out over the one below, and the deck inside the last
  for (const [k, [lo, hi, out]] of [[-0.3, 0.2, 0.82], [0.2, 0.45, 0.92], [0.45, 0.72, 1]].entries()) { shop.put(wood, sawn(round(out), hi, lo), m, { tint: tone(hull, seed + k, 0.24) }); shop.put(wood, cap(round(out), hi), m, { tint: k === 2 ? GILT : BURNT }); }
  sawnBoard(shop, wood, round(0.86), 0.76, 0.05, stain(0.86, 0.66, 0.4), 0.05, undefined, m);
  // (right, up: the neck bends up from the bow, the jaw open, a crest behind; the tail curls over the stern)
  const head: Pt[] = [[-0.5, 0.3], [0.1, 0.2], [0.55, 0.75], [0.62, 1.35], [0.95, 1.4], [1.35, 1.32], [1.3, 1.46], [1, 1.54], [1.42, 1.62], [1.3, 1.8], [0.9, 1.92], [0.62, 2.2], [0.56, 1.96], [0.2, 2.12], [0.26, 1.8], [-0.02, 1.76], [0.12, 1.5], [0, 1.1], [-0.3, 0.8]];
  standing(shop, wood, head.map(([u, v]): Pt => [half - 0.35 + u * 0.8, v * 0.86 + 0.2]), 0.24, JADE, by(m, 0, 0, 0.12), { back: true, scorch: 0.04, side: JADE });
  shop.put(wood, ballGeo(0.09, 8), by(m, half - 0.35 + 0.72, 1.72, 0.12), { tint: GILT }); shop.put(wood, ballGeo(0.09, 8), by(m, half - 0.35 + 0.72, 1.72, -0.12), { tint: GILT });
  const tail: Pt[] = [[0.5, 0.3], [-0.1, 0.25], [-0.5, 0.8], [-0.55, 1.5], [-0.3, 1.95], [0.05, 1.9], [-0.12, 1.65], [-0.2, 1.3], [-0.05, 0.9], [0.3, 0.7]];
  standing(shop, wood, tail.map(([u, v]): Pt => [-half + 0.35 + u * 0.8, v * 0.86 + 0.2]), 0.2, JADE, by(m, 0, 0, 0.1), { back: true, scorch: 0.04, side: JADE });
  const c = wide * 0.62, h = 1.55;
  for (const a of [-1, 0, 1]) for (const b of [-1, 1]) strut(shop, wood, m, [a * c * 1.5, 0.75, b * c], [a * c * 1.5, 0.75 + h, b * c], 0.12, LACQUER, 8);
  for (const b of [-1, 1]) for (const v of [1.05, 1.32]) shop.put(wood, box(c * 3, 0.07, 0.07), by(m, 0, v, b * c), { tint: LACQUER });
  for (const a of [-0.72, 0.72]) sweptRoof(shop, wood, by(m, a * c, 0.75 + h + 0.05, 0), { half: c * 1.34, top: 0.08, rise: 0.75, lift: 0.22, rows: 4, colour: roof, ridge: GILT, seed: seed + a });
}
