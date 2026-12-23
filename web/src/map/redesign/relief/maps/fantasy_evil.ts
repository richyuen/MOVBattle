// The burnt land as the campaign's map would have it: its dark country, black boards with fire showing in the cracks between them. A plateau of slabs broken
// off all round over a sea of embers, and let down into it four courts, the great one in the middle, where the armies meet: their floors are swept and pale,
// a trench of coals runs along the foot of every wall, and chained posts keep men from the edge. Behind the great court sits the idol, horned, hands on its
// knees, a furnace in its chest, chained by the wrists; a horned keep stands off to its right.
// Layout and heights (kept): map/tabs/fantasy_evil.ts, `fantasyEvilHeight`: routes at 6 m, courts at 0, seven flights of sixteen treads, the shrine's dais
// and the altar. This look passes no ground of its own: its boards are cut to that one.
import { Vector3, type Color3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { GROUND, floorBeingLaid } from "../../../../render/floor";
import { tube } from "../../../../units/redesign/wood/shop";
import { Profile, at, box, hash, housePaints, rgb, room, turn, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { ASH, BONE, CHAR, IRON, brazier, burntStone, cage, chain, coals, emberRock, fire, flames, hornGeo, hornedTower, idol, skull, stakes, stump, thorns, type Fire } from "../embers";
import { bareTree, pools, type Pool } from "../haunt";
import { by, tone } from "../joinery";
import { Lay, noise } from "../lay";
import { battlements, courses } from "../masonry";
import { BURNT } from "../scenery";
import { cloud, orb, shaft } from "../shafts";
import { eased, heap, prism } from "../storeys";
import { cut, finishSet, landGrain, rolledEdge, seaAndTable } from "../table";
import { ReliefShop, Sheet, between, stain, under } from "../veneer";

/** A workshop with its lamp turned low and a fire somewhere under the bench */
const LOOK: RoomLook = {
  wallTop: rgb(0.1, 0.05, 0.06), wallLow: rgb(0.44, 0.19, 0.11), lamp: rgb(1, 0.85, 0.7), lampPower: 1.5, fill: rgb(0.92, 0.8, 0.8), fillGround: rgb(0.66, 0.32, 0.16), fillPower: 0.66,
  haze: 2.2, flowers: 0, sun: { up: 46, turn: 152 },
};
/** How high things lie, m: the routes (the builder's own), the embers' uppermost board */
const TOP = 6, SEA = -5.6;
/** The courts, and the flights down into them: across `c0`..`c1`, their foot at `f` and their head at `t`, along z or x (map/tabs/fantasy_evil.ts) */
const COURTS = [{ x0: -18, x1: 18, z0: -14, z1: 22 }, { x0: -26, x1: 26, z0: -36, z1: -22 }, { x0: -42, x1: -26, z0: 22, z1: 36 }, { x0: 26, x1: 42, z0: 22, z1: 36 }];
type Flight = { ax: "z" | "x"; c0: number; c1: number; f: number; t: number };
const FLIGHTS: Flight[] = [
  { ax: "z", c0: -16, c1: -9, f: -4, t: -14 }, { ax: "z", c0: 9, c1: 16, f: -4, t: -14 }, { ax: "x", c0: -2, c1: 4, f: -10, t: -18 }, { ax: "x", c0: -2, c1: 4, f: 10, t: 18 },
  { ax: "z", c0: -4, c1: 4, f: -32, t: -22 }, { ax: "z", c0: -37, c1: -31, f: 32, t: 22 }, { ax: "z", c0: 31, c1: 37, f: 32, t: 22 },
];
/** How far across the printed sheet reaches, m: no farther than it must, so its lines are fine */
const SHEET = 140;
const STEPS = 16, SHRINE = { x: 0, z: 1, r: 7.4, up: 0.8 }, ALTAR = { x: 0, z: 12, r: 3.2, up: 1 };

const SLAB = { stain: stain(0.8, 0.69, 0.64), cut: cut(0.3, 1.5, [10, -40], 90) }, FLOOR = { stain: stain(0.8, 0.69, 0.6), cut: cut(0.05, 1.2, [0, 60], 80) };
/** The boards of the plateau's sides, and the embers it stands in: hot under it, black by the table's rim */
const SIDES = [stain(0.25, 0.18, 0.18), stain(0.36, 0.27, 0.25), stain(0.29, 0.21, 0.2), stain(0.42, 0.32, 0.29)], side = (k: number): Color3 => tone(SIDES[k % 4], k, 0.16);
const EMBERS = [stain(0.98, 0.45, 0.13), stain(0.74, 0.25, 0.1), stain(0.47, 0.17, 0.12), stain(0.32, 0.14, 0.13), stain(0.23, 0.12, 0.13), stain(0.17, 0.1, 0.11)];
/** How brightly the foot of a wall takes the light of the coals before it: red, green, blue */
const GLOW: [number, number, number] = [3.4, 1.6, 0.8];

/** The plateau: a slab broken to this many corners round a rounded oblong, and how far each stands in or out of it */
const CORNERS = 46, coast: Pt[] = Array.from({ length: CORNERS }, (_, k): Pt => {
  const a = ((k + 0.7 * (hash(k, 1531) - 0.5)) / CORNERS) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c / 67) ** 3.2 + Math.abs(s / 50.5) ** 3.2) ** (-1 / 3.2) * (0.975 + 0.07 * hash(k, 1532));
  return [c * r, s * r];
});
/** How far in from the plateau's edge a place lies, m */
function inland(x: number, z: number): number {
  let d = 1e9, inside = false;
  for (let k = 0, j = CORNERS - 1; k < CORNERS; j = k++) {
    const [ax, az] = coast[j], [bx, bz] = coast[k], u = bx - ax, v = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v)));
    d = Math.min(d, Math.hypot(x - ax - u * t, z - az - v * t));
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  // (a point of it runs out under the keep)
  return Math.max(inside ? d : -d, 9.4 - Math.hypot(x - 57, z - 34));
}
/** How far inside a court a place lies, m; less than nothing on the routes */
const sunk = (x: number, z: number): number => COURTS.reduce((d, c) => Math.max(d, Math.min(x - c.x0, c.x1 - x, z - c.z0, c.z1 - z)), -99);
const armies = (x: number, z: number): boolean => Math.abs(x) > 26 && Math.abs(x) < 57 && Math.abs(z) < 19.5;

// ---- what is printed on the slabs -----------------------------------------------------------------------------------------------------

interface Crack { from: Pt; to: Pt; wide: number }
/** The slabs: the ground broken to pieces about `STEP` m across, each nearest to a place of its own. And the cracks between them where there is fire */
function slabs(): { cells: Array<{ loop: Pt[]; q: number }>; cracks: Crack[] } {
  const STEP = 10.4, seat = (i: number, j: number): Pt => [(i + 0.5 + 0.92 * (hash(i * 71 + j, 1541) - 0.5)) * STEP, (j + 0.5 + 0.92 * (hash(i * 71 + j, 1542) - 0.5)) * STEP], cells: Array<{ loop: Pt[]; q: number }> = [], cracks: Crack[] = [], done = new Set<string>();
  for (let j = -6; j < 6; j++) for (let i = -8; i < 8; i++) {
    const [x, z] = seat(i, j);
    let loop: Pt[] = [[x - 15, z - 15], [x + 15, z - 15], [x + 15, z + 15], [x - 15, z + 15]];
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
      if (!a && !b) continue;
      const [u, v] = seat(i + a, j + b), mx = (x + u) / 2, mz = (z + v) / 2, far = (p: Pt) => (p[0] - mx) * (u - x) + (p[1] - mz) * (v - z), next: Pt[] = [];
      loop.forEach((p, k) => { const q = loop[(k + 1) % loop.length], e = far(p), g = far(q); if (e <= 0) next.push(p); if (e < 0 !== g < 0) { const t = e / (e - g); next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
      loop = next;
    }
    cells.push({ loop, q: hash(i * 71 + j, 1543) });
    loop.forEach((p, k) => {
      const q = loop[(k + 1) % loop.length], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, name = `${Math.round(mx * 4)},${Math.round(mz * 4)}`, land = inland(mx, mz), pit = -sunk(mx, mz);
      if (done.has(name) || land < 0.5 || pit < 1.2 || Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.7) return;
      done.add(name);
      // (they run where the slab is thin, toward its edges; not where the armies are set down)
      const heat = noise(mx * 0.055, mz * 0.055, 1544) + 0.34 * Math.max(0, 1 - land / 12) - (armies(mx, mz) ? 0.24 : 0);
      if (heat > 0.56) cracks.push({ from: p, to: q, wide: Math.min(0.42, 0.16 + (heat - 0.56) * 0.9) });
    });
  }
  return { cells, cracks };
}

/** What a sheet is drawn with: an outline, and grain over what is traced */
function pen({ ctx }: Sheet, tile: HTMLCanvasElement) {
  const trace = (l: Pt[], shut = true): void => { l.forEach((p, k) => ctx[k ? "lineTo" : "moveTo"](...p)); if (shut) ctx.closePath(); };
  const grained = (paths: () => void, run: number, wide: number, high: number, much: number, from: Pt): void => {
    const print = ctx.createPattern(tile, "repeat")!;
    print.setTransform(new DOMMatrix().translateSelf(...from).rotateSelf((run * 180) / Math.PI).scaleSelf(wide / tile.width, high / tile.height));
    ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = much; ctx.fillStyle = print; ctx.beginPath(); paths(); ctx.fill(); ctx.restore();
  };
  return { ctx, trace, grained };
}

function engrave(sheet: Sheet, tile: HTMLCanvasElement, cells: Array<{ loop: Pt[]; q: number }>, cracks: Crack[], edges: Pt[][]): void {
  const { ctx, trace, grained } = pen(sheet, tile);
  ctx.lineJoin = ctx.lineCap = "round";
  // ---- the slabs, three ways of the grain, charred along their edges
  for (const g of [0, 1, 2]) {
    const mine = cells.filter(({ q }) => Math.floor(q * 3) === g);
    ctx.save(); ctx.globalCompositeOperation = "multiply";
    for (const { loop, q } of mine) { const t = Math.round(196 + 59 * ((q * 17) % 1)); ctx.fillStyle = `rgb(${t},${t - 5},${t - 10})`; ctx.beginPath(); trace(loop); ctx.fill(); }
    ctx.restore();
    grained(() => mine.forEach(({ loop }) => trace(loop)), 0.35 + g * 1.05, 62, 30, 0.3, [g * 13, g * 7]);
  }
  for (const [w, a] of [[2.8, 0.08], [1.5, 0.1], [0.7, 0.16]] as const) { ctx.lineWidth = w; ctx.strokeStyle = `rgba(34,17,14,${a})`; ctx.beginPath(); cells.forEach(({ loop }) => trace(loop)); ctx.stroke(); }
  ctx.lineWidth = 0.2; ctx.strokeStyle = "rgba(20,10,9,0.84)"; ctx.beginPath(); cells.forEach(({ loop }) => trace(loop)); ctx.stroke();
  // hairs of a crack, each in from the middle of an edge and forked
  ctx.lineWidth = 0.09; ctx.strokeStyle = "rgba(24,12,10,0.7)"; ctx.beginPath();
  cells.forEach(({ loop, q }, c) => loop.forEach((p, k) => {
    const s = c * 9 + k, e = loop[(k + 1) % loop.length], mid = loop.reduce((a, b): Pt => [a[0] + b[0] / loop.length, a[1] + b[1] / loop.length], [0, 0] as Pt), t = 0.3 + 0.4 * hash(s, 1551), a: Pt = [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t];
    if (hash(s, 1552) > 0.5 + 0.3 * q) return;
    const go = (f: number, u: number): Pt => [a[0] + (mid[0] - a[0]) * f + (e[0] - p[0]) * u, a[1] + (mid[1] - a[1]) * f + (e[1] - p[1]) * u], b = go(0.3, 0.12 * (hash(s, 1553) - 0.5)), d = go(0.62, 0.3 * (hash(s, 1554) - 0.5)), g = go(0.5, 0.34 * (hash(s, 1555) - 0.5));
    ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...d); ctx.moveTo(...b); ctx.lineTo(...g);
  }));
  ctx.stroke();
  // round each fire a glow on the wood, and the black it has eaten
  for (const [w, c] of [[2.4, "rgba(255,120,40,0.16)"], [1.2, "rgba(255,130,50,0.2)"], [0.62, "rgba(16,7,6,0.95)"]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); for (const { from, to } of cracks) { ctx.moveTo(...from); ctx.lineTo(...to); } ctx.stroke(); }
  // ---- a border of black boards round each court, a row of marks burnt into it
  for (const c of COURTS) {
    const ring = (o: number): Pt[] => [[c.x0 - o, c.z0 - o], [c.x1 + o, c.z0 - o], [c.x1 + o, c.z1 + o], [c.x0 - o, c.z1 + o]];
    ctx.save(); ctx.beginPath(); trace(ring(1.9)); trace(ring(0)); ctx.clip("evenodd");
    ctx.fillStyle = "rgb(150,132,124)"; ctx.fillRect(c.x0 - 2, c.z0 - 2, c.x1 - c.x0 + 4, c.z1 - c.z0 + 4);
    ctx.restore();
    ctx.lineWidth = 0.16; ctx.strokeStyle = "rgba(20,10,9,0.9)"; ctx.beginPath(); trace(ring(1.9)); trace(ring(0.35)); ctx.stroke();
    // the marks: a stroke, a hook, a dot, no two the same
    ctx.lineWidth = 0.12; ctx.strokeStyle = "rgba(60,22,12,0.85)"; ctx.beginPath();
    for (const [ax, az, bx, bz, nx, nz] of [[c.x0, c.z0, c.x1, c.z0, 0, -1], [c.x0, c.z1, c.x1, c.z1, 0, 1], [c.x0, c.z0, c.x0, c.z1, -1, 0], [c.x1, c.z0, c.x1, c.z1, 1, 0]]) {
      const long = Math.hypot(bx - ax, bz - az), u = (bx - ax) / long, v = (bz - az) / long;
      for (let t = 1; t < long - 0.6; t += 1.5) {
        const s = Math.round((ax + az) * 7 + t * 3), P = (a: number, b: number): Pt => [ax + u * (t + a) + nx * (1.12 + b), az + v * (t + a) + nz * (1.12 + b)];
        ctx.moveTo(...P(-0.3 * hash(s, 1), -0.44)); ctx.lineTo(...P(0.3 * hash(s, 2), 0.44));
        ctx.moveTo(...P(0.3 * hash(s, 2), 0.44)); ctx.lineTo(...P(0.44 * (hash(s, 3) - 0.2), 0.1 - 0.3 * hash(s, 4)));
        if (hash(s, 5) < 0.6) { ctx.moveTo(...P(-0.34, 0.14)); ctx.lineTo(...P(0.3, 0.24 * (hash(s, 6) - 0.7))); }
      }
    }
    ctx.stroke();
    // ---- the court's floor: long boards, pale, their ends met at random
    const x0 = c.x0, z0 = c.z0, w = c.x1 - x0, d = c.z1 - z0, n = Math.round(d / 1.5), b = d / n, whole = (): void => { ctx.rect(x0, z0, w, d); };
    ctx.fillStyle = "rgb(226,221,214)"; ctx.beginPath(); whole(); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = "multiply";
    for (let k = 0; k < n; k++) for (let x = x0 - 5 * hash(k + w, 1545); x < c.x1; x += 7) { const t = Math.round(208 + 47 * hash(k * 40 + Math.round(x), 1546)); ctx.fillStyle = `rgb(${t},${t - 3},${t - 7})`; ctx.fillRect(Math.max(x0, x), z0 + k * b, Math.min(7, c.x1 - x), b); }
    ctx.restore();
    grained(whole, 0, 48, 16, 0.4, [x0, z0 + 3]);
    ctx.lineWidth = 0.09; ctx.strokeStyle = "rgba(70,44,34,0.6)"; ctx.beginPath();
    for (let k = 0; k < n; k++) { ctx.moveTo(x0, z0 + k * b); ctx.lineTo(c.x1, z0 + k * b); for (let x = x0 - 5 * hash(k + w, 1545); x < c.x1; x += 7) if (x > x0) { ctx.moveTo(x, z0 + k * b); ctx.lineTo(x, z0 + (k + 1) * b); } }
    ctx.stroke();
    for (const [q, a] of [[5, 0.1], [2.8, 0.16], [1.4, 0.24]] as const) { ctx.lineWidth = q; ctx.strokeStyle = `rgba(60,28,18,${a})`; ctx.strokeRect(x0, z0, w, d); }
  }
  // ---- a wheel of flames burnt into the front court's floor on either side of its flight
  ctx.strokeStyle = "rgba(92,44,26,0.62)"; ctx.fillStyle = "rgba(92,44,26,0.42)"; ctx.lineWidth = 0.2;
  for (const x of [-15, 15]) {
    const z = -29; ctx.beginPath(); for (const r of [1.5, 5.1]) { ctx.moveTo(x + r, z); ctx.arc(x, z, r, 0, Math.PI * 2); } ctx.stroke();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, P = (o: number, r: number): Pt => [x + Math.cos(a + o) * r, z + Math.sin(a + o) * r]; ctx.beginPath(); ctx.moveTo(...P(-0.26, 1.9)); ctx.quadraticCurveTo(...P(-0.2, 3.6), ...P(0.3, 4.7)); ctx.quadraticCurveTo(...P(0.06, 3), ...P(0.26, 1.9)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  for (const { x, z, r } of [SHRINE, ALTAR]) { ctx.fillStyle = "rgb(168,144,132)"; ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2); ctx.fill(); }
  sheet.burn(edges, 0.4);
}

/** How far the great court's mark reaches from the middle of the shrine, m */
const MARK = 9.3;
/**
 * The great court's own mark, on a sheet of its own (on the plateau's, at seven centimetres a pixel, it had the teeth of a saw from close by): a band of
 * signs about the shrine, and on the dais a star of seven points in fire
 */
function mark(sheet: Sheet, tile: HTMLCanvasElement): void {
  const { ctx, trace, grained } = pen(sheet, tile), { x, z, r: dais } = SHRINE, round = (r: number): void => { ctx.moveTo(x + r, z); ctx.arc(x, z, r, 0, Math.PI * 2); }, ringed = (r: number, w: number, c: string): void => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); round(r); ctx.stroke(); };
  ctx.fillStyle = "rgb(152,120,104)"; ctx.beginPath(); round(MARK + 0.2); ctx.fill();
  grained(() => round(MARK + 0.2), 0, 48, 16, 0.4, [4, 3]);
  ringed(MARK - 0.1, 0.2, "rgba(44,18,12,0.95)"); ringed(dais + 0.22, 0.14, "rgba(44,18,12,0.95)");
  ctx.lineWidth = 0.13; ctx.strokeStyle = "rgba(40,14,8,0.92)"; ctx.beginPath();
  for (let k = 0; k < 34; k++) { const a = (k / 34) * Math.PI * 2, P = (o: number, r: number): Pt => [x + Math.cos(a + o / 8.4) * r, z + Math.sin(a + o / 8.4) * r]; ctx.moveTo(...P(-0.25, 8)); ctx.lineTo(...P(0.3 * hash(k, 1), 8.85)); ctx.lineTo(...P(0.4, 8.3 + 0.3 * hash(k, 2))); if (k % 3) { ctx.moveTo(...P(-0.4, 8.6)); ctx.lineTo(...P(0.1, 8.2)); } }
  ctx.stroke();
  ctx.fillStyle = "rgb(168,144,132)"; ctx.beginPath(); round(dais); ctx.fill();
  grained(() => round(dais), 0.7, 34, 12, 0.45, [2, 5]);
  const star = Array.from({ length: 7 }, (_, k): Pt => { const a = ((k * 3) / 7) * Math.PI * 2 + Math.PI / 2; return [x + Math.cos(a) * 5.4, z + Math.sin(a) * 5.4]; });
  // (the wood charred, a glow about the fire in it, and the fire)
  for (const [w, c] of [[1.1, "rgba(70,24,12,0.2)"], [0.56, "rgba(26,10,8,0.9)"], [0.3, "rgb(214,96,34)"], [0.17, "rgb(255,184,96)"]] as const) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); trace(star); round(5.4); round(1.5); ctx.stroke(); }
}

// ---- the courts -----------------------------------------------------------------------------------------------------------------------

/** The coals along the foot of a court's walls, and the black ones among them */
function trench(shop: ReliefShop, wood: Paint, f: Fire, c: (typeof COURTS)[number], seed: number): void {
  const w = 0.62, y = -0.1, g: Geo = { p: [], i: [] }, a: Pt[] = [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]], b: Pt[] = [[c.x0 + w, c.z0 + w], [c.x1 - w, c.z0 + w], [c.x1 - w, c.z1 - w], [c.x0 + w, c.z1 - w]];
  for (let k = 0; k < 4; k++) { const e = (k + 1) % 4, q = g.p.length / 3; for (const p of [a[k], a[e], b[e], b[k]]) g.p.push(p[0], y, p[1]); g.i.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  shop.put(f.ember, g, undefined, { pick: true });
  for (let k = 0; k < 4; k++) {
    const e = (k + 1) % 4, u = a[e][0] - a[k][0], v = a[e][1] - a[k][1], long = Math.hypot(u, v);
    for (let t = 0.3; t < long; t += 0.42) { const s = seed + k * 200 + Math.round(t * 5), q = 0.1 + 0.4 * hash(s, 1), r = 0.2 + 0.2 * hash(s, 2), x = a[k][0] + (u * t - v * q) / long, z = a[k][1] + (v * t + u * q) / long; shop.put(wood, box(r * 1.3, r * 0.8, r), at(x, y - 0.06, z, hash(s, 3) * 6, 1, 1, 1, 0.3 * hash(s, 4), 0.3 * hash(s, 5)), { tint: tone(CHAR, s, 0.4) }); }
  }
}

/** One flight: sixteen boards for treads, each as high as the battle has it, between two cheeks with a bowl of coals at the foot of either */
function flight(shop: ReliefShop, wood: Paint, iron: Paint, f: Fire, o: Flight, seed: number): void {
  const w = o.c1 - o.c0, mid = (o.c0 + o.c1) / 2, run = o.t - o.f, way = Math.sign(run), deep = Math.abs(run) / STEPS, z = o.ax === "z", place = (across: number, along: number): Pt => (z ? [across, along] : [along, across]);
  for (let k = 0; k < STEPS; k++) {
    const up = (TOP / STEPS) * (k + 1), last = k === STEPS - 1, d = deep + (last ? 0.9 : 0.08), [x, y] = place(mid, o.f + way * ((k + 0.5) * deep + (last ? 0.45 : 0.04)));
    shop.put(wood, eased(z ? w : d, last ? 0.34 : TOP / STEPS + 0.12, z ? d : w, 0.05), at(x, up - (last ? 0.29 : TOP / STEPS + 0.12), y), { tint: tone(FLOOR.stain, seed + k, 0.22), pick: true });
  }
  const long = Math.abs(run);
  for (const c of [o.c0, o.c1]) {
    const [x, y] = place(c, (o.f + o.t) / 2), dx = z ? 0 : way, dz = z ? way : 0, m = at(x, 0, y, Math.atan2(dz, -dx)), [fx, fz] = place(c, o.f - way * 0.05), [hx, hz] = place(c, o.t + way * 0.3);
    prism(shop, wood, m, [[-long / 2, 0], [long / 2, 0], [long / 2, TOP + 0.62], [-long / 2, 0.98]], 0.52, tone(CHAR, seed + c, 0.1), { pick: true });
    shop.put(wood, eased(0.86, 1.5, 0.86), at(fx, 0, fz), { tint: tone(ASH, seed + c, 0.2) });
    shop.put(iron, turn(new Profile([[0, 0.24], [0.16, 0.42], [0.3, 0.5], [0.36, 0.52]]), 14, 3), at(fx, 1.5, fz), { tint: IRON });
    coals(shop, wood, f, at(fx, 1.84, fz), 0.45, seed + c);
    post(shop, wood, iron, hx, TOP, hz, 1.35);
  }
}
/** A post by a court's edge: a stake with an iron collar the chains hang from */
function post(shop: ReliefShop, wood: Paint, iron: Paint, x: number, y: number, z: number, h: number): void {
  const s = Math.round(x * 13 + z * 7), m = at(x, y, z, hash(s, 1) * 6, 1, 1, 1, (hash(s, 2) - 0.5) * 0.1, (hash(s, 3) - 0.5) * 0.1);
  shop.put(wood, turn(new Profile([[-0.12, 0.23], [h * 0.12, 0.2], [h * 0.7, 0.17], [h, 0]]), 8, 2), m, { tint: tone(CHAR, s, 0.3) });
  shop.put(iron, turn(new Profile([[-0.1, 0.24], [0.1, 0.24]]), 10, 1), at(0, h * 0.58, 0).multiply(m), { tint: IRON });
}
/** Posts and chains along a court's edges, but where the flights come up */
function chains(shop: ReliefShop, wood: Paint, iron: Paint, c: (typeof COURTS)[number], kept: (x: number, z: number) => boolean): void {
  const o = 0.24;
  for (const [ax, at0, lo, hi, out] of [["z", c.z0, c.x0, c.x1, -1], ["z", c.z1, c.x0, c.x1, 1], ["x", c.x0, c.z0, c.z1, -1], ["x", c.x1, c.z0, c.z1, 1]] as const) {
    const P = (u: number): Pt => (ax === "z" ? [u, at0 + o * out] : [at0 + o * out, u]), mouths = FLIGHTS.filter((g) => g.ax === ax && Math.abs(g.t - at0) < 0.01 && g.c0 >= lo && g.c1 <= hi).sort((a, b) => a.c0 - b.c0);
    let from = lo - o;
    for (const [a, b] of [...mouths.map((g) => [g.c0, g.c1]), [hi + o, hi + o]]) {
      const n = Math.max(1, Math.round((a - from) / 3.3)), step = (a - from) / n;
      for (let k = 0; k <= n; k++) {
        const [x, z] = P(from + k * step), [u, v] = P(from + (k + 1) * step);
        if (kept(x, z)) continue;
        post(shop, wood, iron, x, TOP, z, 1.2);
        if (k < n && !kept(u, v)) chain(shop, iron, new Vector3(x, TOP + 0.7, z), new Vector3(u, TOP + 0.7, v), 0.26, 0.42);
      }
      from = b;
    }
  }
}

// ---- the set -----------------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "ferel"), house = housePaints(shop), undo = room(shop, LOOK), f = fire(shop);
    const wood = shop.stained("stain", 0.34, 0.5), satin = shop.stained("satin", 0.14, 0.42, 0.6), iron = shop.stained("iron", 0.05, 0.36, 0.9);
    const smoke = shop.paint("cotton", rgb(0.27, 0.21, 0.19), { rough: 1, texture: house.felt, tile: 2, glow: 0.1 });
    smoke.floor.kind = GROUND.none;
    const plan = floorBeingLaid();
    if (plan) plan.grid = 1;

    // ---- the plateau: slabs under one printed sheet, their sides with fire between the boards
    const shore = new Lay(92, 76, 1, inland), pit = new Lay(92, 76, 1, sunk), deck = new Lay(92, 76, 1, (_x, _z, o) => Math.min(shore.at[o], -pit.at[o] - 0.2)), edges = shore.over(0), broken = slabs();
    const sheet = new Sheet(scene, "ferel_landSheet", SHEET, 2048), small = new Sheet(scene, "ferel_markSheet", (MARK + SHRINE.z) * 2, 1024), tile = landGrain();
    engrave(sheet, tile, broken.cells, broken.cracks, edges);
    mark(small, tile);
    const polish = { rings: 0.34, rough: 0.62, shine: 0.5, pick: true }, ground = shop.sheeted("ground", sheet.done(), SHEET, polish), marked = shop.sheeted("mark", small.done(), small.span, polish);
    shop.drape(ground, deck.surface(0, () => TOP), SLAB.cut, under(SLAB.stain));
    rolledEdge(shop, wood, edges, () => TOP, TOP - 0.3, SIDES[3]);
    for (const l of edges) shaft(shop, wood, l, TOP, SEA - 0.2, { colour: side, bed: 1.15, proud: 0.35, foot: GLOW, out: true, fire: { paint: f.ember, over: (k) => hash(k, 61) < 0.42 }, seed: 5 });
    // (the fire in the cracks, a thread of it laid in the black)
    const lines: Geo = { p: [], i: [] };
    for (const [k, { from, to, wide }] of broken.cracks.entries()) {
      const u = to[0] - from[0], v = to[1] - from[1], l = Math.hypot(u, v), n = Math.max(2, Math.ceil(l / 0.7));
      let run = false;
      for (let j = 0; j <= n; j++) {
        const t = j / n, x = from[0] + u * t, z = from[1] + v * t, open = sunk(x, z) < -2 && inland(x, z) > 0.4, h = wide * (0.28 + 0.5 * noise(x * 1.3, z * 1.3, 1561 + (k % 7))) * (j % n ? 1 : 0.55), q = lines.p.length / 3;
        if (open) { lines.p.push(x - (v / l) * h, TOP + 0.02, z + (u / l) * h, x + (v / l) * h, TOP + 0.02, z - (u / l) * h); if (run) lines.i.push(q - 2, q - 1, q, q - 1, q + 1, q); }
        run = open;
      }
    }
    shop.put(f.ember, lines, undefined, { pick: true });

    // ---- the courts: pale floors, a trench of coals round each, flights down into them, posts and chains along their edges
    const lamps: Pool[] = [{ x: 0, z: 19.6, r: 9, colour: [1.5, 0.62, 0.16] }, { x: ALTAR.x, z: ALTAR.z, r: 8, colour: [0.9, 0.4, 0.1] }, { x: -15, z: 15, r: 7, colour: [1, 0.44, 0.12] }, { x: -9, z: -30, r: 6, colour: [0.9, 0.4, 0.1] }];
    for (const g of FLIGHTS) for (const c of [g.c0, g.c1]) lamps.push({ x: g.ax === "z" ? c : g.f, z: g.ax === "z" ? g.f : c, r: 4.6, colour: [0.8, 0.34, 0.08] });
    const lit = (g: Geo): Geo => {
      g.c = [];
      for (let q = 0; q < g.p.length; q += 3) { const x = g.p[q], z = g.p[q + 2], e = Math.exp(-(sunk(x, z) - 0.5) / 1.5), l = pools(lamps, x, z); g.c.push(1 + 0.95 * e + 0.6 * l[0], 1 + 0.2 * e + 0.6 * l[1], 1 - 0.25 * e + 0.6 * l[2], 1); }
      return g;
    };
    shop.drape(ground, lit(pit.surface(0.5, () => 0)), FLOOR.cut, under(FLOOR.stain));
    // (the band of signs about the shrine, laid over the floor in rings)
    const band: Geo = { p: [], i: [] }, ways = 96, rings = [SHRINE.r - 0.2, SHRINE.r + 0.7, MARK];
    rings.forEach((r, j) => { for (let k = 0; k < ways; k++) { const a = (k / ways) * Math.PI * 2, n = j * ways + k, e = j * ways + ((k + 1) % ways); band.p.push(SHRINE.x + Math.cos(a) * r, 0.012, SHRINE.z + Math.sin(a) * r); if (j) band.i.push(n - ways, e - ways, n, e - ways, e, n); } });
    shop.drape(marked, lit(band), FLOOR.cut, under(FLOOR.stain));
    const big = layout.obstacles.filter((o): o is Extract<typeof o, { radius: number }> => "radius" in o && o.radius > 0.8), kept = (x: number, z: number) => big.some((o) => Math.hypot(o.center.x - x, o.center.z - z) < o.radius - 0.2);
    COURTS.forEach((c, k) => {
      shaft(shop, wood, [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]], TOP, -0.12, { colour: (j) => side(j + k), bed: 1, proud: 0.16, foot: GLOW, rail: SIDES[1], seed: 21 + k });
      trench(shop, wood, f, c, 31 + k * 1000);
      chains(shop, wood, iron, c, kept);
    });
    FLIGHTS.forEach((g, k) => flight(shop, wood, iron, f, g, 41 + k * 20));

    // ---- the shrine: a dais, a ring of tusks round it that leans in; and the altar behind
    for (const { x, z, r, up } of [SHRINE, ALTAR]) {
      const loop = Array.from({ length: 48 }, (_, k): Pt => [x + Math.cos((k / 48) * Math.PI * 2) * r, z + Math.sin((k / 48) * Math.PI * 2) * r]);
      shop.veneer(r === SHRINE.r ? marked : ground, loop, up, FLOOR.cut, under(SLAB.stain));
      shop.edge(ground, loop, up + 0.008, 0.3, FLOOR.cut, under(SLAB.stain));
      heap(shop, wood, [loop], up, -0.1, { colour: (k) => side(k + 1), bed: 0.45, seed: 9 });
    }

    // ---- the idol on the way behind the great court, its fires, and the keep
    const [left, right] = idol(shop, wood, satin, iron, f, at(0, TOP, 30, Math.PI, 0.86)), hold = (x: number, z: number, y: number, h: number): Vector3 => {
      shop.put(iron, turn(new Profile([[-0.1, 0.55], [0.18, 0.5], [0.24, 0.3], [h * 0.8, 0.26], [h * 0.82, 0.42], [h, 0.36]]), 14, 4), at(x, y, z), { tint: IRON });
      return new Vector3(x, y + h * 0.7, z);
    };
    chain(shop, iron, left.x < 0 ? left : right, hold(-8.4, 27.5, TOP, 1.5), 0.8, 0.72);
    chain(shop, iron, left.x < 0 ? right : left, hold(9, 31, TOP, 1.5), 0.8, 0.72);
    for (const [x, z] of [[-8, 42], [14, 41]]) {
      emberRock(shop, wood, f, x, TOP - 0.1, z, 4.1, 1.2, Math.round(x) + 90);
      brazier(shop, wood, iron, f, at(x, TOP + 0.9, z, x), 2.1, 1.9, 2.5, Math.round(x) + 50);
    }
    const wall = (x: number, z: number, way: number, w: number, h: number, seed: number): void => { const m = at(x, TOP, z, way); courses(shop, wood, m, w, h, 1.3, seed, undefined, burntStone); battlements(shop, wood, m, w, h, 1.3, seed, burntStone); };
    hornedTower(shop, wood, f, at(57, TOP, 35.6, Math.PI), 3, 6.2, 71, { horns: 6, roof: 3 });
    hornedTower(shop, wood, f, at(51.4, TOP, 31.4, Math.PI), 1.7, 4.2, 72);
    hornedTower(shop, wood, f, at(60.6, TOP, 29.6, Math.PI), 1.6, 3.6, 73);
    wall(56, 30.4, Math.PI + 0.19, 7, 2.9, 74);
    shop.put(f.hot, box(1.9, 2.1, 0.1), at(56.1, TOP, 29.68, Math.PI + 0.19));
    for (let k = -2; k <= 2; k++) shop.put(iron, box(0.14, 2.2, 0.14), by(at(56.1, TOP, 29.6, Math.PI + 0.19), k * 0.42, 0, 0), { tint: IRON });
    hornedTower(shop, wood, f, at(43.4, TOP, 34.4, Math.PI), 1.7, 3.8, 75, { roof: 2.6 });
    emberRock(shop, wood, f, -50, TOP - 0.1, 24, 4.2, 1.2, 76);
    hornedTower(shop, wood, f, at(-50.2, TOP + 0.6, 24.6, Math.PI), 2.3, 5, 77, { roof: 3 });
    emberRock(shop, wood, f, -45, TOP - 0.1, 31, 2.9, 3, 78);
    // tusks as tall as a tower, in pairs
    for (const [x, z, h] of [[-38, 38, 6], [-27, 41, 5]]) {
      emberRock(shop, wood, f, x, TOP - 0.1, z, 1.9, 1, Math.round(x) + 120);
      for (const e of [-1, 1]) shop.put(satin, hornGeo(h, 0.72, 0.34, 11, 8), at(0, 0, 0, 0, 1, 1, 1, 0, 0.2).multiply(at(-0.75, 0.4, 0)).multiply(at(x, TOP, z, e < 0 ? 0.3 : Math.PI + 0.3)), { tint: tone(BONE, x + e, 0.1) });
    }

    // ---- in the courts
    const slab = at(ALTAR.x, ALTAR.up, ALTAR.z, Math.PI);
    shop.put(wood, eased(4, 0.5, 2.3), slab, { tint: tone(CHAR, 3, 0) }); shop.put(wood, eased(3.4, 0.6, 1.8), at(0, 0.5, 0).multiply(slab), { tint: tone(ASH, 4, 0) });
    skull(shop, satin, wood, by(slab, 0, 1.1, 0.1), 0.62, 3, f.hot);
    for (const e of [-1, 1]) flames(shop, f, by(slab, e * 1.35, 1.08, 0), 0.24, 0.8, 5 + e);
    // (fire runs from a skull in the wall into a basin at its foot)
    const spout = at(0, 3.7, 21.7, Math.PI);
    shop.put(wood, eased(3, 2.5, 0.5), by(spout, 0, -0.5, 0.1), { tint: tone(CHAR, 6, 0.1) });
    skull(shop, satin, wood, by(spout, 0, 0.1, 0.2), 0.78, 8, f.hot);
    shop.put(f.hot, tube([new Vector3(0, 0.3, 0.9), new Vector3(0, 0.22, 1.3), new Vector3(0, -0.5, 1.55), new Vector3(0, -2.9, 1.66)], (t) => 0.24 + 0.06 * t, 9, 4), spout);
    shop.put(wood, turn(new Profile([[-0.1, 1.5], [0.5, 1.35], [0.62, 1.5], [0.86, 1.52]]), 24, 3), at(0, 0, 20), { tint: tone(CHAR, 9, 0.1) });
    shop.put(f.hot, turn(new Profile([[0.86, 1.28], [0.9, 1.26]]), 24, 1), at(0, 0, 20));
    // a cauldron on its own fire, and a cage with something in it
    flames(shop, f, at(-15, 0, 15), 1.3, 0.9, 12);
    shop.put(iron, turn(new Profile([[0.34, 0.5], [0.5, 1.1], [1.05, 1.62], [1.6, 1.5], [1.72, 1.38], [1.84, 1.56]]), 26, 6), at(-15, 0, 15), { tint: IRON });
    shop.put(f.hot, turn(new Profile([[1.84, 1.36], [1.87, 1.34]]), 24, 1), at(-15, 0, 15));
    for (let k = 0; k < 5; k++) shop.put(f.hot, orb(10), at(-15 + 0.8 * Math.cos(k * 2.3), 1.84, 15 + 0.7 * Math.sin(k * 2.3), 0, 0.16 + 0.14 * hash(k, 63)));
    cage(shop, wood, satin, iron, f, at(-40, 0, 30, Math.PI), 2, 3, 11);
    brazier(shop, wood, iron, f, at(-9, 0, -30), 0.55, 1.4, 0.9, 13);

    // ---- on the routes
    for (const [x, z, r, h, up] of [[-22, -16, 1.15, 1.6, 1.5], [-22, 16, 1.15, 1.6, 1.5], [18.75, -10, 0.72, 1.4, 1], [18.75, 10, 0.72, 1.4, 1], [38, -14, 0.8, 1.5, 1.1], [-38, 14, 0.8, 1.5, 1.1]]) brazier(shop, wood, iron, f, at(x, TOP, z, x), r, h, up, Math.round(x + z));
    for (const [x, z, r, h, foot] of [[-35, -25, 1.9, 1.7, TOP], [35, 25, 1.8, 2.8, 3], [19.7, -12.6, 1.7, 1.7, TOP], [5, -18, 1.25, 1, TOP], [24, -27, 0.95, 0.9, 0], [26.7, -25.6, 0.85, 0.9, TOP], [-25, 27.5, 0.95, 1.1, TOP], [-27.4, 26, 0.85, 1.1, 0],
      [-41, -32, 3.7, 1.8, TOP], [-44, -35, 2.2, 1.2, TOP], [40.2, -31, 3.8, 1.8, TOP], [45.4, -31, 2.7, 1.3, TOP], [-20, -43, 3.7, 1.2, TOP], [22, -43, 3.7, 1.2, TOP]]) emberRock(shop, wood, f, x, foot - 0.1, z, r, h, Math.round(x * 3 + z));
    skull(shop, satin, wood, at(-25, TOP - 0.1, -8, Math.PI - 0.5), 1.1, 15);
    skull(shop, satin, wood, at(28, TOP - 0.1, 10, Math.PI + 0.45), 1.55, 16);
    // (what is left of something larger than either: its ribs)
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const m = at(s * 45, TOP, s * -5, 0.5), h = 2.5 - 0.35 * Math.abs(k - 1), out = k - 1.5;
      for (const e of [0, 1]) shop.put(satin, hornGeo(h, 0.2, 0.5, 8), at(0, 0, 0, 0, 1, 1, 1, 0, 0.5).multiply(at(-0.95, -0.1, e ? -out : out)).multiply(at(0, 0, 0, e * Math.PI)).multiply(m), { tint: tone(BONE, k + e * 5, 0.14) });
      shop.put(satin, eased(0.5, 0.34, 0.66, 0.1), at(0, 0, out).multiply(m), { tint: tone(BONE, k, 0.14) });
    }
    for (const s of [-1, 1]) { shop.put(wood, turn(new Profile([[-0.1, 0.22], [1.5, 0.12]]), 8, 1), at(s * 33, TOP, s * -9), { tint: tone(CHAR, 4, 0.1) }); skull(shop, satin, wood, at(s * 33, TOP + 1.3, s * -9, Math.PI + s * 0.3), 0.42, 17 + s); }

    // ---- and the small ones: tusks round the shrine, rows of stakes, thorns and burnt trees about the rim
    layout.obstacles.forEach((o, k) => {
      if (!("radius" in o) || Math.abs(o.center.z) > 60) return;
      const { x, z } = o.center, y = height(x, z), r = o.radius, a = Math.atan2(z - SHRINE.z, x - SHRINE.x), off = Math.hypot(x - SHRINE.x, z - SHRINE.z);
      if (off > 5 && off < 7 && r < 1) {
        const great = r > 0.8, near = z < 1, h = (great ? 2.7 : 1.9) * (near ? 0.44 : 1);
        shop.put(wood, eased(great ? 1.25 : 0.95, 0.42, great ? 1.25 : 0.95, 0.12), at(x, y, z, -a), { tint: tone(CHAR, k, 0.3) });
        shop.put(satin, hornGeo(h, great ? 0.4 : 0.3, 0.42, 9), at(0, 0, 0, 0, 1, 1, 1, 0, 0.12).multiply(at(x, y + 0.36, z, Math.atan2(Math.sin(a), -Math.cos(a)))), { tint: great ? tone(BONE, k, 0.12) : tone(CHAR, k, 0.2) });
        return;
      }
      if (Math.abs(r - 0.62) < 0.01) return stakes(shop, wood, x, y, z, Math.abs(z) < 12 ? Math.atan2(-11.34, 1.96) : Math.atan2(-0.92, 9.16), 1.15, k);
      if (r > 0.56) return;
      const q = hash(k, 64), low = z < -24 || armies(x, z);
      if (!low && q < 0.24) bareTree(shop, wood, x, y, z, 3.6 + 2 * hash(k, 65), 0.2, tone(CHAR, k, 0.3), k);
      else if (q > 0.84) stump(shop, wood, f, x, y, z, 0.7 + 0.5 * hash(k, 66), k);
      else thorns(shop, wood, x, y, z, (low ? 1.3 : 1.7) + (low ? 0.7 : 1.5) * hash(k, 67), between(CHAR, stain(0.42, 0.16, 0.13), hash(k, 68) * 0.8), k);
    });

    // ---- pieces of it that have gone, and the smoke round its foot
    for (const [k, [x, z, r, h]] of ([[-84, 20, 6, 4.4], [-80, -30, 5, 3], [84, 6, 5.5, 4], [80, -38, 6.5, 3.4], [-62, 62, 7, 5], [40, 72, 6.5, 4.6], [76, 48, 5, 3.4], [-30, -70, 6, 2.6], [34, -72, 5, 2.4], [-6, 78, 5.5, 4]] as const).entries()) {
      emberRock(shop, wood, f, x, SEA - 0.6, z, r, h, 200 + k);
      for (let j = 0; j < 4; j++) thorns(shop, wood, x + (hash(k * 5 + j, 69) - 0.5) * r * 0.7, SEA + h - 0.75, z + (hash(k * 5 + j, 70) - 0.5) * r * 0.6, 1.4 + 1.6 * hash(k * 5 + j, 71), CHAR, k * 5 + j);
    }
    let puffs = 0, on = 0;
    for (const l of edges) l.forEach((a, k) => {
      const b = l[(k + 1) % l.length], u = b[0] - a[0], v = b[1] - a[1], long = Math.hypot(u, v);
      for (; on < long; on += 8 + 9 * hash(puffs, 72)) { const r = 1.8 + 1.7 * hash(puffs, 73), out = 2 + 4.5 * hash(puffs, 74); cloud(shop, smoke, a[0] + (u * on + v * out) / long, SEA - 0.05, a[1] + (v * on - u * out) / long, r, Math.atan2(-v, u), 700 + puffs++); }
      on -= long;
    });

    // ---- the embers it stands in, and a sky of rust and smoke
    seaAndTable(shop, house, wood, inland, SEA, {
      sky: [[0.97, 0.68, 0.42], [0.77, 0.47, 0.31], [0.57, 0.36, 0.26], [0.42, 0.29, 0.23], [0.31, 0.23, 0.2]], cloud: [0.45, 0.36, 0.31], clouds: 10,
      hills: [{ up: 13.5, rough: 9, colour: [0.44, 0.28, 0.25], steep: true }, { up: 10, rough: 7, colour: [0.33, 0.21, 0.2], steep: true }, { up: 6.8, rough: 4, colour: [0.24, 0.16, 0.16] }],
    }, EMBERS);
    finishSet(shop, house);
    return undo;
  },
};
export default design;
