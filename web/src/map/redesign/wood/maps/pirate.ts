// Pirate, Turned wood: "the washtub cove". The beach is a felt sandbar cut to the old hourglass, standing in a big coopered washtub of bath-water
// resin with soap bubbles and a turned wooden duck afloat; two varnished toy galleons with dowel masts, furled cream sails and gangplanks are
// moored along it, and the far end's mountain is a sandcastle of upturned toy pails with a spade stuck in it.
// Layout (kept): the hourglass, the galleons' decks, forecastles, stern castles and gangplanks at exactly deckHeight()'s heights, the mountain's
// and palms' colliders all come from map/tabs/pirate.ts; the constants below are copied from it.
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing, grained, grid, ring } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, board, box, cap, cutout, hash, housePaints, merge, paintBackdrop, resin,
  rgb, ripples, room, turn, workbench, type Geo, type Paint, type Pt,
} from "../set";

// ---- the old builder's numbers -----------------------------------------------------------------------------------
const SHIP_S = 1.5, SHIP_CZ = -4.5;
const SHIPS = [{ x: -29, beach: 1 }, { x: 29, beach: -1 }];
const PLANK_RUN = 8.7;
const LONG = 30, BEAM = 12, HULL = 8, SINK = 2.4, STERN_RISE = 5.6;
const TOP = HULL - SINK;
const HULL_U0 = -13, HULL_U1 = 15, HULL_PW = 2 / 2.6, BULWARK = 0.9;
const PLANKS = [[-9, -0.18], [0, 0.04], [9, 0.16]] as const;
const hullHalfBeam = (u: number) =>
  u <= 3 ? (BEAM / 2) * (1 - 0.1 * ((3 - u) / 16) ** 2) : (BEAM / 2) * Math.sqrt(Math.max(0.003, 1 - ((u - 3) / 12) ** 2));
const hullDepth = (u: number) => {
  let d = HULL;
  if (u > 3) d *= 0.5 + 0.5 * Math.sqrt(Math.max(0, 1 - ((u - 3) / 12) ** 2));
  if (u < -11) d *= 1 - (0.45 * (-11 - u)) / 2;
  return d;
};
function hullV(u: number, y: number): number {
  const f = Math.min(1, Math.max(0, (TOP - y) / hullDepth(u)));
  const s = f ** (1 / HULL_PW), c = Math.sqrt(Math.max(0, 1 - s * s));
  return hullHalfBeam(u) * c ** HULL_PW;
}
/** deckHeight's stern sweep, in ship-local units */
const sternY = (u: number) => TOP + STERN_RISE * Math.min(1, Math.max(0, (-5.5 - u) / 8)) ** 1.4;
// the hourglass: [z, half width in x]
const STATIONS = [[-56, 3], [-51, 16], [-44, 25], [-34, 27], [-27, 20], [-22, 18.5], [14, 18.5], [22, 21], [30, 22], [38, 16], [44, 8], [48, 2]];
const MOUNT = { x: 4, z: 47, r: 10.5 };

const TUB = { r: 76, rim: 2.2, floor: -7 };
const WATER_Y = -0.35;

// ---- ship-local geometry --------------------------------------------------------------------------------------------

type Ship = (typeof SHIPS)[number];

/** Applies a matrix to a geo's positions (a new geo) */
function xf(g: Geo, m: Matrix): Geo {
  const p: number[] = [];
  const v = new Vector3();
  for (let q = 0; q < g.p.length; q += 3) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v); p.push(v.x, v.y, v.z); }
  return { p, i: g.i.slice(), c: g.c?.slice() };
}

/** Ship-local (x = u along the keel to the bow, y up, z = v across toward the beach) to the world, as the old builder's toWorld; the +x ship's
 *  frame is a mirror, so its triangles are turned back over */
function toShip(g: Geo, ship: Ship): Geo {
  const p: number[] = [];
  for (let q = 0; q < g.p.length; q += 3) {
    const u = g.p[q], y = g.p[q + 1], v = g.p[q + 2];
    p.push(ship.x + ship.beach * SHIP_S * v, SHIP_S * y, SHIP_CZ + SHIP_S * u);
  }
  const i = g.i.slice();
  if (ship.beach === 1) for (let q = 0; q < i.length; q += 3) { const t = i[q]; i[q] = i[q + 1]; i[q + 1] = t; }
  return { p, i, c: g.c?.slice() };
}

/** A six-faced solid from its four top corners (any order round) and a drop below each, faces turned outward */
function slab(top: Vector3[], drop: number): Geo {
  const bot = top.map((t) => t.add(new Vector3(0, -drop, 0)));
  const c = top.reduce((s, t) => s.add(t), Vector3.Zero()).scale(1 / 4).add(new Vector3(0, -drop / 2, 0));
  const quads = [top, [...bot].reverse(), ...[0, 1, 2, 3].map((k) => [top[k], top[(k + 1) % 4], bot[(k + 1) % 4], bot[k]])];
  const out: Geo = { p: [], i: [] };
  for (const q of quads) {
    const base = out.p.length / 3;
    for (const v of q) out.p.push(v.x, v.y, v.z);
    const mid = q.reduce((s, t) => s.add(t), Vector3.Zero()).scale(1 / 4).subtract(c);
    const quad = facing({ p: q.flatMap((v) => [v.x, v.y, v.z]), i: [0, 1, 2, 0, 2, 3] }, () => [mid.x, mid.y, mid.z]);
    out.i.push(...quad.i.map((k) => k + base));
  }
  return out;
}

function sternSheet(): Geo {
  // the castle's deck: a strip along u following deckHeight's sweep, across the hull's beam
  const rows: Vector3[][] = [];
  for (let k = 0; k <= 18; k++) {
    const u = -14.4 + (8.9 * k) / 18, w = 0.97 * hullHalfBeam(Math.max(u, HULL_U0));
    rows.push([new Vector3(u, sternY(u), -w), new Vector3(u, sternY(u), w)]);
  }
  return facing(grid(rows, false), () => [0, 1, 0]);
}

// ---- the design ----------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "pirwood");
    const paints = housePaints(shop);
    const undo = room(shop, WORKSHOP_DAY);
    const twoSided = (p: Paint) => { p.mat.backFaceCulling = false; return p; };
    const hullPaint = twoSided(shop.paint("hull", rgb(0.52, 0.27, 0.11), { rough: 0.25, grain: 0.45, glow: 0.05 }));
    const deckPaint = shop.paint("deck", rgb(0.92, 0.7, 0.44), { rough: 0.5, texture: paints.grain, tile: 1.6, glow: 0.06 });
    const castle = twoSided(shop.paint("castle", rgb(0.93, 0.86, 0.7), { rough: 0.35, texture: paints.grain, tile: 3, glow: 0.07 }));
    const stripe = twoSided(shop.paint("stripe", rgb(0.86, 0.62, 0.22), { rough: 0.3, glow: 0.07 }));
    const sail = shop.paint("sail", rgb(0.96, 0.92, 0.8), { rough: 0.85, texture: paints.felt, tile: 2, glow: 0.12 });
    const ink = shop.paint("ink", rgb(0.1, 0.07, 0.05), { rough: 0.3, glow: 0 });
    const water = rgb(0.1, 0.74, 0.74);
    const goldSand = shop.paint("goldSand", rgb(0.9, 0.66, 0.34), { rough: 1, texture: paints.felt, tile: 3.5, glow: 0.08 });

    // ---- the room: painted seaside backdrop, the bench, the washtub of bath water
    const painting = paintBackdrop(scene, "pirwood_backdropTex", {
      skyTop: "#4faae8", skyLow: "#dcf3ff", cloud: "#ffffff", clouds: 6,
      hills: ["#9fd66c", "#66bf4c"], sea: "#22bfc0", extras: [],
    });
    backdrop(shop, paints, painting, { cz: 0, radius: 96, a0: -12 * DEG, a1: 192 * DEG, y0: TUB.floor, y1: 40 });
    workbench(shop, paints, TUB.floor);
    // staves: a ring of oak boards in two tones, bound by two brass hoops
    const staves = 72;
    for (let k = 0; k < staves; k++) {
      const a = (k / staves) * Math.PI * 2, w = (2 * Math.PI * TUB.r) / staves;
      const tone = 0.85 + hash(k, 401) * 0.25;
      shop.put(paints.oak, box(w * 1.02, TUB.rim - TUB.floor, 1.4), at(Math.cos(a) * (TUB.r + 0.7), TUB.floor, Math.sin(a) * (TUB.r + 0.7), Math.PI / 2 - a), { tint: rgb(tone, tone, tone) });
    }
    for (const y of [TUB.floor + 2.2, TUB.rim - 2.4]) {
      // an open band (a turned profile would be capped with a disc right across the tub)
      shop.put(paints.brass, facing(grid([ring(TUB.r + 1.45, y, 120), ring(TUB.r + 1.45, y + 0.9, 120)], true), (x, _y, z) => [x, 0, z]));
    }
    const rimTop: Pt[] = [];
    for (let k = 0; k < 96; k++) { const a = (k / 96) * Math.PI * 2; rimTop.push([Math.cos(a) * TUB.r, Math.sin(a) * TUB.r]); }
    resin(shop, rimTop, WATER_Y, water, -WATER_Y - TUB.floor - 0.2);
    const foam = shop.paint("ripple", rgb(0.9, 0.96, 0.92), { rough: 0.5, glow: 0.2 });
    ripples(shop, foam, -70, 70, -70, 70, WATER_Y - 0.2, 160, 11);
    // soap bubbles: glossy pale balls floating half sunk, out by the tub's wall
    const bubble = shop.paint("bubble", rgb(0.95, 0.97, 0.95), { rough: 0.04, glow: 0.25, alpha: 0.55 });
    for (let k = 0; k < 40; k++) {
      const a = hash(k, 411) * Math.PI * 2, r = 52 + hash(k, 412) * 21, s = 0.6 + hash(k, 413) * 1.6;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 42 && z > -30 && z < 22) continue; // not by the ships
      shop.put(bubble, ballGeo(s, 12), at(x, WATER_Y + s * 0.3, z));
    }

    // ---- the sandbar: sand felt on a plywood board cut to the hourglass
    const outline: Pt[] = [];
    for (const [s, w] of STATIONS) outline.push([w, s]);
    for (const [s, w] of [...STATIONS].reverse()) outline.push([-w, s]);
    const [sandTop, sandEdge] = board(outline, 0, TUB.floor, 0.8);
    shop.put(goldSand, sandTop, undefined, { pick: true });
    shop.put(paints.ply, sandEdge);
    // starfish and shells along the shore, drawn only, never on the fighting lane
    const star: Pt[] = [];
    for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2, r = j % 2 ? 0.35 : 1; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const halfAt = (z: number) => {
      for (let i = 0; i < STATIONS.length - 1; i++) {
        const [sa, wa] = STATIONS[i], [sb, wb] = STATIONS[i + 1];
        if (z >= sa && z <= sb) return wa + ((wb - wa) * (z - sa)) / (sb - sa);
      }
      return 0;
    };
    for (let k = 0; k < 14; k++) {
      const z = -50 + hash(k, 421) * 92, side = k % 2 ? 1 : -1, x = side * (halfAt(z) - 1.2 - hash(k, 422) * 1.2);
      if (z > -28 && z < 20) continue; // the ships' shore
      shop.put(k % 3 ? paints.terracotta : paints.ochre, cutout(star, 0.18), at(x, 0.1, z, hash(k, 423) * 6, 0.8, 0.8, 0.8, Math.PI / 2));
    }

    // ---- the galleons
    for (const ship of SHIPS) {
      const put = (p: Paint, g: Geo, pick = false) => {
        if (p.grain) grained(g, p.grain);
        shop.put(p, toShip(g, ship), undefined, { pick });
      };
      // hull: inner bulwark, rail, round the U and back up the other side, station by station
      const stations = Array.from({ length: 29 }, (_, k) => HULL_U0 + ((HULL_U1 - HULL_U0) * k) / 28);
      const section = (u: number): Vector3[] => {
        const b = hullHalfBeam(u), d = hullDepth(u), pts: Vector3[] = [new Vector3(u, TOP - 0.05, -(b - 0.3)), new Vector3(u, TOP + BULWARK, -(b - 0.3)), new Vector3(u, TOP + BULWARK, -b)];
        for (let j = 0; j <= 14; j++) {
          const phi = Math.PI - (Math.PI * j) / 14, c = Math.cos(phi), s = Math.sin(phi);
          pts.push(new Vector3(u, TOP - d * Math.abs(s) ** HULL_PW, b * Math.sign(c) * Math.abs(c) ** HULL_PW));
        }
        pts.push(new Vector3(u, TOP + BULWARK, b), new Vector3(u, TOP + BULWARK, b - 0.3), new Vector3(u, TOP - 0.05, b - 0.3));
        return pts;
      };
      put(hullPaint, facing(grid(stations.map(section), false), (_u, y, v) => [0, y - (TOP - 3), v]));
      // the transom: the aft section closed flat
      const aft = section(HULL_U0).slice(2, -2).map((v): Pt => [v.z, v.y]);
      put(hullPaint, xf(cap(aft, 0), Matrix.FromValues(0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, HULL_U0, 0, 0, 1)));
      // painted bands: an ochre stripe along the wale, a cream one along the sheer
      for (const [y, h, p] of [[TOP - 1.9, 0.55, stripe], [TOP + 0.45, 0.4, castle]] as const) {
        for (const side of [-1, 1]) {
          const live = stations.filter((u) => TOP - y < hullDepth(u) * 0.9);
          const rows = live.map((u) => [new Vector3(u, y - h / 2, side * (hullV(u, y - h / 2) + 0.04)), new Vector3(u, y + h / 2, side * (y + h / 2 > TOP ? hullHalfBeam(u) + 0.04 : hullV(u, y + h / 2) + 0.04))]);
          put(p, facing(grid(rows, false), () => [0, 0, side]));
        }
      }
      // brass portholes along the stripe
      for (let u = -9; u <= 9; u += 3) for (const side of [-1, 1]) {
        const y = TOP - 1.9, v = side * (hullV(u, y) + 0.08);
        put(paints.brass, xf(turn(new Profile([[0, 0.34], [0.12, 0.34], [0.14, 0.22]]), 12, 1), Matrix.RotationX((side * Math.PI) / 2).multiply(Matrix.Translation(u, y, v))));
      }
      // the main deck at deckHeight's level, the forecastle block and the stern castle's sweep, all standable
      const deckRows = stations.filter((u) => u >= -5.6).map((u) => [new Vector3(u, TOP, -0.97 * (hullHalfBeam(u) - 0.3)), new Vector3(u, TOP, 0.97 * (hullHalfBeam(u) - 0.3))]);
      put(deckPaint, facing(grid(deckRows, false), () => [0, 1, 0]), true);
      const fw = hullHalfBeam(8) - 0.1;
      put(castle, slab([new Vector3(3, TOP + 1.4, -fw), new Vector3(8, TOP + 1.4, -fw), new Vector3(8, TOP + 1.4, fw), new Vector3(3, TOP + 1.4, fw)], 1.45));
      put(deckPaint, slab([new Vector3(3, TOP + 1.42, -fw), new Vector3(8, TOP + 1.42, -fw), new Vector3(8, TOP + 1.42, fw), new Vector3(3, TOP + 1.42, fw)], 0.02), true);
      put(deckPaint, sternSheet(), true);
      // the castle's walls under its sweep: down to the deck inside the hull, and as a hanging gallery past the transom
      for (const side of [-1, 1]) {
        const rows: Vector3[][] = [];
        for (let k = 0; k <= 18; k++) {
          const u = -14.4 + (8.9 * k) / 18, w = side * 0.97 * hullHalfBeam(Math.max(u, HULL_U0));
          rows.push([new Vector3(u, u < HULL_U0 + 0.3 ? TOP - 3 : TOP, w), new Vector3(u, sternY(u), w)]);
        }
        put(castle, facing(grid(rows, false), () => [0, 0, side]));
        // an ochre trim along the castle's top edge
        const trim = rows.map(([, top]) => [new Vector3(top.x, top.y - 0.45, top.z + side * 0.04), new Vector3(top.x, top.y + 0.08, top.z + side * 0.04)]);
        put(stripe, facing(grid(trim, false), () => [0, 0, side]));
        // gallery windows: dark panes along the castle's upper side
        for (let u = -13.4; u <= -9; u += 1.5) {
          const w = side * (0.97 * hullHalfBeam(Math.max(u, HULL_U0)) + 0.05), y = sternY(u) - 1.6;
          put(ink, xf(box(0.8, 1, 0.06), Matrix.Translation(u, y, w)));
        }
      }
      const bw = 0.97 * hullHalfBeam(HULL_U0);
      put(castle, slab([new Vector3(-14.4, sternY(-14.4), -bw), new Vector3(-14.35, sternY(-14.4), -bw), new Vector3(-14.35, sternY(-14.4), bw), new Vector3(-14.4, sternY(-14.4), bw)], sternY(-14.4) - TOP + 3));
      for (let k = -2; k <= 2; k++) put(ink, xf(box(0.06, 1.3, 1), Matrix.Translation(-14.45, TOP + 1.4, k * 2)));
      put(stripe, xf(box(0.4, 0.3, bw * 2 + 0.3), Matrix.Translation(-14.3, sternY(-14.4), 0)));
      // masts: turned dowels with brass finials, a cup crow's nest, yards with furled sail rolls and walnut gaskets, a pennant at the top
      for (const [u, tall] of [[LONG * 0.22, 19], [-LONG * 0.03, 23], [-LONG * 0.27, 17]] as const) {
        const base = u < -5.5 ? sternY(u) : TOP;
        put(paints.maple, xf(turn(new Profile([[0, 0.38], [0.5, 0.32], [tall * 0.5, 0.26], [tall, 0.16]]), 12, 2), Matrix.Translation(u, base, 0)));
        put(paints.brass, xf(ballGeo(0.42, 12), Matrix.Translation(u, base + tall + 0.3, 0)));
        put(paints.walnut, xf(turn(new Profile([[0, 0.6], [0.3, 1.9], [1.3, 2.1], [1.45, 1.9]]), 16, 2), Matrix.Translation(u, base + tall * 0.86, 0)));
        for (const [f, span] of [[0.42, 13], [0.64, 10.5]] as const) {
          const y = base + tall * f;
          put(paints.maple, xf(turn(new Profile([[-span / 2, 0.16], [span / 2, 0.16]]), 8, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(u, y, 0))));
          put(sail, xf(turn(new Profile([[-span * 0.45, 0.25], [-span * 0.42, 0.62], [span * 0.42, 0.62], [span * 0.45, 0.25]]), 12, 2), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(u, y - 0.62, 0))));
          for (let g = 0; g < 4; g++) put(paints.walnut, xf(turn(new Profile([[-0.1, 0.66], [0.1, 0.66]]), 12, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(u, y - 0.62, (g - 1.5) * span * 0.24))));
        }
        const flag: Pt[] = [[0, 0], [3.2, 0.45], [0, 0.9]];
        put(paints.sage, xf(cutout(flag, 0.08), Matrix.RotationY(-Math.PI / 2).multiply(Matrix.Translation(u, base + tall - 1.4, 0))));
      }
      // the bowsprit
      put(paints.maple, xf(turn(new Profile([[0, 0.28], [9, 0.12]]), 8, 1), Matrix.RotationZ(-62 * DEG).multiply(Matrix.Translation(LONG * 0.5 - 1, TOP + 1.2, 0))));
      // toy cannons along the beach rail: turned walnut barrels with brass bands on maple blocks
      for (let c = 0; c < 6; c++) {
        const u = -LONG * 0.28 + c * 3.8, v = BEAM * 0.36, y = u < -5.5 ? sternY(u) : TOP;
        if (u > 2.5 && u < 8.5) continue;
        put(paints.maple, xf(box(1, 0.5, 1.1), Matrix.Translation(u, y, v - 0.2)));
        put(paints.walnut, xf(turn(new Profile([[-0.9, 0.3], [0.7, 0.22], [0.9, 0.26]]), 10, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(u, y + 0.75, v))));
      }
      // gangplanks: each a maple board from the rail down to the sand along deckHeight's slope, with walnut cleats
      for (const [pu, fan] of PLANKS) {
        const along = new Vector3(Math.sin(fan), 0, Math.cos(fan)), across = new Vector3(Math.cos(fan), 0, -Math.sin(fan));
        const foot = new Vector3(pu, 0, BEAM / 2);
        const pt = (d: number, a: number, lift = 0) => foot.add(along.scale(d)).add(across.scale(a)).add(new Vector3(0, (TOP + 0.55) * (1 - d / PLANK_RUN) + lift, 0));
        put(deckPaint, slab([pt(0, -1.6), pt(0, 1.6), pt(PLANK_RUN, 1.6), pt(PLANK_RUN, -1.6)], 0.25), true);
        for (let d = 1; d < PLANK_RUN - 0.5; d += 1.1) put(paints.walnut, slab([pt(d, -1.5, 0.08), pt(d, 1.5, 0.08), pt(d + 0.22, 1.5, 0.08), pt(d + 0.22, -1.5, 0.08)], 0.08));
      }
    }

    // ---- the sandcastle mountain: three upturned pails, crenellated, a spade stuck in its side and a flag on top
    const pailSand = shop.paint("pailSand", rgb(0.88, 0.72, 0.46), { rough: 0.9, texture: paints.felt, tile: 3, glow: 0.08 });
    const tiers = [[MOUNT.r, 7.5, 0], [7, 6, 7.5], [4.2, 5, 13.5]] as const;
    for (const [r, h, y] of tiers) {
      // a pail turned out upside down: wide at the foot, ridged where the rim was, narrowing to the top
      shop.put(pailSand, turn(new Profile([[0, r], [h * 0.12, r * 0.97], [h * 0.16, r * 0.92], [h * 0.9, r * 0.78], [h, r * 0.76]]), 28, 2), at(MOUNT.x, y, MOUNT.z));
      shop.put(pailSand, cap(Array.from({ length: 28 }, (_, k): Pt => { const a = (k / 28) * Math.PI * 2; return [MOUNT.x + Math.cos(a) * r * 0.76, MOUNT.z + Math.sin(a) * r * 0.76]; }), y + h));
      const n = Math.round(r * 1.6);
      for (let k = 0; k < n; k += 2) {
        const a = (k / n) * Math.PI * 2;
        block(shop, pailSand, MOUNT.x + Math.cos(a) * r * 0.7, y + h, MOUNT.z + Math.sin(a) * r * 0.7, 1.4, 1.1, 1.4, -a);
      }
    }
    // the spade: a maple handle with a turned grip, an ochre blade sunk in the castle's beach face
    const spade = Matrix.RotationX(-28 * DEG).multiply(Matrix.RotationY(20 * DEG)).multiply(Matrix.Translation(MOUNT.x + 6, 2, MOUNT.z - 7.5));
    shop.put(paints.maple, xf(turn(new Profile([[0, 0.35], [11, 0.3], [11.2, 0.55], [12.6, 0.6], [13, 0]]), 10, 2), spade));
    shop.put(paints.ochre, xf(cutout([[-2, 0], [2, 0], [2.2, -3.5], [0, -5.5], [-2.2, -3.5]], 0.3), spade));
    shop.put(paints.maple, xf(turn(new Profile([[0, 0.16], [6, 0.12]]), 8, 1), Matrix.Translation(MOUNT.x, 18.5, MOUNT.z)));
    shop.put(paints.sage, xf(cutout([[0, 0], [3.4, 0.8], [0, 1.6]], 0.1), Matrix.Translation(MOUNT.x, 22.8, MOUNT.z)));

    // ---- palms on every palm collider left on the shore: a leaning stack of turned beads and a crown of drooping cut leaves
    const leaf: Pt[] = [];
    for (let j = 0; j <= 8; j++) { const t = j / 8; leaf.push([t * 4, Math.sin(t * Math.PI) * 0.7 + 0.05]); }
    for (let j = 8; j >= 0; j--) { const t = j / 8; leaf.push([t * 4, -Math.sin(t * Math.PI) * 0.7 - 0.05]); }
    const leafGeo = cutout(leaf, 0.12);
    const palm = (x: number, z: number, h: number, seed: number) => {
      const lean = 8 * DEG + hash(seed, 431) * 12 * DEG, yaw = hash(seed, 432) * Math.PI * 2;
      const dir = new Vector3(Math.cos(yaw) * Math.sin(lean), Math.cos(lean), Math.sin(yaw) * Math.sin(lean));
      const tilt = Matrix.RotationZ(-lean).multiply(Matrix.RotationY(-yaw));
      shop.put(paints.maple, turn(new Profile([[0, h * 0.05], [h * 0.02, h * 0.06], [h * 0.04, 0]]), 14, 1), at(x, 0, z));
      const beads = 7;
      for (let b = 0; b < beads; b++) {
        const y0 = (b / beads) * h, seg = h / beads, r = h * 0.035 * (1 - b * 0.06);
        const bead = turn(new Profile([[0, r * 0.8], [seg * 0.25, r * 1.1], [seg * 0.85, r], [seg, r * 0.75]]), 10, 2);
        shop.put(b % 2 ? paints.oak : paints.maple, xf(bead, Matrix.Translation(0, y0, 0).multiply(tilt).multiply(Matrix.Translation(x, 0, z))));
      }
      const crown = new Vector3(x, 0, z).add(dir.scale(h));
      shop.put(paints.walnut, ballGeo(h * 0.06, 10), at(crown.x, crown.y, crown.z));
      for (let l = 0; l < 7; l++) {
        const a = yaw + (l / 7) * Math.PI * 2, droop = 18 * DEG + hash(seed * 7 + l, 433) * 22 * DEG, s = h / 7;
        const m = Matrix.Scaling(s, s, s).multiply(Matrix.RotationX(Math.PI / 2)).multiply(Matrix.RotationZ(-droop)).multiply(Matrix.RotationY(-a)).multiply(Matrix.Translation(crown.x, crown.y, crown.z));
        shop.put(l % 2 ? paints.leafDark : paints.leafLight, xf(leafGeo, m));
      }
    };
    // every other collider gets a solid toy of its size, stood at the drawn ground under it (sand, deck or water)
    const pebble = shop.paint("pebble", rgb(0.78, 0.72, 0.62), { rough: 0.3, glow: 0.06 });
    let n = 0;
    for (const o of layout.obstacles) {
      if (o.type !== "cylinder") continue;
      const { x, z } = o.center, r = o.radius, y = height(x, z);
      if (Math.hypot(x - MOUNT.x, z - MOUNT.z) < 1) continue;
      if (Math.hypot(x, z) > TUB.r - 2) continue; // out past the tub's wall: off the set
      n++;
      if (r < 0.55) palm(x, z, 7 + hash(n, 441) * 4, n);
      else if (r < 0.7) {
        // a mooring post: a turned maple bollard with a walnut cap
        shop.put(paints.maple, turn(new Profile([[0, r], [1.4, r * 0.85], [1.6, r * 1.1], [1.9, r * 1.1], [2.1, 0]]), 12, 2), at(x, Math.min(y, 0) - 0.6, z));
      } else if (r < 1) {
        shop.put(paints.oak, turn(new Profile([[0, r * 0.85], [r * 1.1, r], [r * 2.2, r * 0.85]]), 14, 2), at(x, y, z));
        shop.put(paints.walnut, turn(new Profile([[r * 0.4, r * 1.01], [r * 0.55, r * 1.01]]), 14, 1), at(x, y, z));
        shop.put(paints.walnut, turn(new Profile([[r * 1.65, r * 1.01], [r * 1.8, r * 1.01]]), 14, 1), at(x, y, z));
      } else {
        // a smooth sea pebble, sanded and waxed, half sunk where it lies
        shop.put(pebble, ballGeo(1, 16), at(x, Math.min(y, 0) + r * 0.05, z, hash(n, 451) * 6, r, r * 0.55, r * 0.9));
      }
    }
    // crates and a barrel washed up by the near shore, drawn only (the old builder's spots)
    for (const [x, z, s, kind] of [[-31, -29, 1.1, 0], [-29.4, -29.8, 0.8, 1], [24, -28, 1, 0], [33, 29, 1.2, 0], [31.5, 30.2, 0.8, 1], [-24, 28.5, 0.9, 0]] as const) {
      if (kind === 0) block(shop, paints.cream, x, 0, z, s, s, s, x * 0.37);
      else shop.put(paints.oak, turn(new Profile([[0, s * 0.4], [s * 0.6, s * 0.48], [s * 1.2, s * 0.4]]), 12, 2), at(x, 0, z));
    }

    // ---- the duck: a turned wooden bath duck afloat off the near tip
    const duck = { x: -34, z: -58 };
    shop.put(paints.ochre, turn(new Profile([[0, 0], [1.2, 4.2], [3, 4.6], [4.4, 3.6], [5.2, 0]]), 24, 3), at(duck.x, WATER_Y - 0.8, duck.z, 0, 1, 1, 1.35));
    shop.put(paints.ochre, ballGeo(2.6, 18), at(duck.x, WATER_Y + 6.4, duck.z - 3.4));
    shop.put(paints.terracotta, turn(new Profile([[0, 0.9], [2.2, 0]]), 12, 2), at(duck.x, WATER_Y + 6.1, duck.z - 5.7, 0, 1, 1, 1, -Math.PI / 2));
    for (const side of [-1, 1]) shop.put(ink, ballGeo(0.32, 8), at(duck.x + side * 1.4, WATER_Y + 7.2, duck.z - 5.2));

    shop.finish();
    void merge;
    return undo;
  },
};
export default design;
