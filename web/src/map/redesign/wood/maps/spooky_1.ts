// Spooky 1, Turned wood: "the midnight chess box". A folding chess box has been opened on the workbench at night and its two halves pulled apart:
// each half is a thick plywood board whose top is a dark felt chessboard, and the gap between them is a chasm filled with glowing cotton-wool
// fog that spills out of both ends onto the bench. A little 8 x 8 travel chessboard lies across the gap as the bridge, its rails a row of
// pawns. Giant turned chess pieces in ebony and ivory stand among bare black dowel trees round the rims; the old watchtower is a haunted ebony
// rook with lit windows, the broken pillar a tall ivory king whose cross has snapped off. On the right half the captured pieces lie buried:
// pale ledger slabs inlaid in the board, little chess-piece headstones with magenta grave lights behind them, and a line of captured pawns
// walls off the left half's old descent. A painted night backdrop with a moon; candles burn round the rims; a chess clock waits on the bench.
// Layout (kept): the plateau outline SHORE, the void boxes of the chasm, the bridge at z -3..5, the graveyard plot and every collider come from
// map/tabs/spooky_1.ts and the layout. The boards' felt reaches out under every placement zone up to the void's edge.
import { Vector3, type Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, archBlock, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, sheet, turn,
  workbench, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------

/** [z, inside |x|, outside |x|]: each plateau runs from the chasm (inside) to its far cliff (outside) */
const SHORE = [
  [-43, 12, 24], [-35, 9, 38], [-23, 7, 48], [-10, 5, 52], [-3, 4, 53],
  [5, 4, 53], [18, 6, 49], [31, 8, 40], [40, 13, 25],
] as const;
/** The chasm's void boxes [front z, back z, half x] (none under the bridge, z -3..5) */
const VOID = [[-45, -34, 9], [-34, -23, 7], [-23, -10, 5.5], [-10, -3, 4.5], [5, 18, 4.5], [18, 31, 6.8], [31, 42, 9.5]] as const;
const PLOT = { x0: 13, x1: 31, z0: 13, z1: 29 };
const TOWER = { x: 33, z: 33.5 };
const PILLAR = { x: 47, z: 7 };

// ---- the set's own numbers ------------------------------------------------------------------------------------------

const BENCH_Y = -19;
const SQUARE = 6;
/** The board's inner edge [z, |x|]: SHORE's, but taken right to the void's edge where a placement zone reaches over it */
const INNER: Pt[] = [
  [-43, 12], [-35, 9.1], [-34, 9.1], [-33.4, 7.05], [-23, 7.05], [-22.4, 5.6], [-10, 5.6], [-9.4, 4.6],
  [17.4, 4.6], [18, 6.9], [30.4, 6.9], [31, 9.6], [40, 13],
];
/** The outer edge [z, |x|]: SHORE's, pushed out under the zones' outer corners (x 41 at z +-31) */
const OUTER: Pt[] = [[-43, 24], [-35, 38], [-31, 42.8], [-23, 48], [-10, 52], [-3, 53], [5, 53], [18, 49], [31, 42.6], [40, 25]];

/** A night in the workshop: a deep indigo room, a cool moon key, a violet fill */
const MOON_NIGHT: RoomLook = {
  wallTop: rgb(0.02, 0.03, 0.1),
  wallLow: rgb(0.06, 0.09, 0.24),
  lamp: rgb(0.7, 0.78, 1.15),
  lampPower: 0.98,
  fill: rgb(0.52, 0.58, 1.15),
  fillGround: rgb(0.12, 0.12, 0.3),
  fillPower: 0.45,
  haze: 2.4,
  flowers: 0,
  // a low moon off to one side: long shadows across the board
  sun: { up: 26, turn: -35 },
};

// ---- shapes of my own -----------------------------------------------------------------------------------------------

function lerpEdge(edge: Pt[], z: number): number {
  if (z <= edge[0][0]) return edge[0][1];
  for (let i = 1; i < edge.length; i++) {
    const [za, xa] = edge[i - 1], [zb, xb] = edge[i];
    if (z <= zb) return xa + ((xb - xa) * (z - za)) / Math.max(1e-6, zb - za);
  }
  return edge[edge.length - 1][1];
}

/** One board's outline (x, z), going up the inner edge and back down the outer */
function boardOutline(side: number, inner: Pt[]): Pt[] {
  return [...inner.map(([z, x]) => [side * x, z] as Pt), ...[...OUTER].reverse().map(([z, x]) => [side * x, z] as Pt)];
}

function inPoly(poly: Pt[], x: number, z: number): boolean {
  let inn = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    if ((bz > z) !== (az > z) && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) inn = !inn;
  }
  return inn;
}

/** Sutherland-Hodgman: the part of an outline inside an axis-aligned rectangle */
function clipRect(poly: Pt[], x0: number, x1: number, z0: number, z1: number): Pt[] {
  const planes: [(p: Pt) => number][] = [[(p) => p[0] - x0], [(p) => x1 - p[0]], [(p) => p[1] - z0], [(p) => z1 - p[1]]];
  let out = poly;
  for (const [f] of planes) {
    const inp = out;
    out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    if (out.length < 3) return [];
  }
  return out;
}

/** A soft pool of light on the ground: a see-through glowing disc with a brighter heart */
function glowDisc(shop: SetShop, paint: Paint, x: number, y: number, z: number, r: number): void {
  const disc = (rr: number): Pt[] => Array.from({ length: 18 }, (_, j) => [x + Math.cos((j / 18) * Math.PI * 2) * rr, z + Math.sin((j / 18) * Math.PI * 2) * rr] as Pt);
  shop.put(paint, cap(disc(r), y + 0.05));
  shop.put(paint, cap(disc(r * 0.5), y + 0.07));
}

interface Paints extends HousePaints {
  night: Paint; slate: Paint; ebony: Paint; ivory: Paint; bark: Paint; flame: Paint; wax: Paint; window: Paint; stone: Paint; ink: Paint;
  graveLight: Paint; glowPool: Paint; mist: Paint; cotton: Paint; chasmBed: Paint; candleGlow: Paint; deckDark: Paint; deckLight: Paint;
}

function nightPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    night: shop.paint("nightFelt", rgb(0.075, 0.08, 0.145), { rough: 0.7, texture: h.felt, tile: 3.5, glow: 0.1 }),
    slate: shop.paint("slateFelt", rgb(0.17, 0.175, 0.27), { rough: 0.7, texture: h.felt, tile: 3.5, glow: 0.1 }),
    ebony: shop.paint("ebony", rgb(0.08, 0.065, 0.08), { rough: 0.16, glow: 0.05, grain: 0.2 }),
    ivory: shop.paint("ivory", rgb(0.9, 0.85, 0.72), { rough: 0.25, glow: 0.12, grain: 0.15 }),
    bark: shop.paint("blackDowel", rgb(0.06, 0.05, 0.075), { rough: 0.3, glow: 0.04 }),
    flame: shop.paint("flame", rgb(1, 0.66, 0.2), { rough: 0.3, glow: 1.4 }),
    window: shop.paint("lampWindow", rgb(1, 0.72, 0.3), { rough: 0.3, glow: 1.2 }),
    wax: shop.paint("wax", rgb(0.95, 0.88, 0.7), { rough: 0.35, glow: 0.18 }),
    stone: shop.paint("ledgerStone", rgb(0.46, 0.48, 0.64), { rough: 0.4, texture: h.grain, tile: 2, glow: 0.1 }),
    ink: shop.paint("ink", rgb(0.05, 0.04, 0.06), { rough: 0.3, glow: 0 }),
    graveLight: shop.paint("graveLight", rgb(1, 0.35, 0.85), { rough: 0.3, glow: 1.3 }),
    glowPool: shop.paint("glowPool", rgb(0.95, 0.25, 0.75), { rough: 0.8, glow: 0.9, alpha: 0.3 }),
    candleGlow: shop.paint("candlePool", rgb(1, 0.6, 0.2), { rough: 0.8, glow: 0.8, alpha: 0.22 }),
    mist: shop.paint("mistSheet", rgb(0.5, 0.46, 0.95), { rough: 0.9, glow: 0.4, alpha: 0.12 }),
    cotton: shop.paint("cottonFog", rgb(0.55, 0.52, 0.92), { rough: 1, glow: 0.3, alpha: 0.26 }),
    chasmBed: shop.paint("chasmBed", rgb(0.1, 0.1, 0.24), { rough: 0.9, glow: 0.15 }),
    deckDark: shop.paint("travelBoardDark", rgb(0.2, 0.19, 0.24), { rough: 0.4, texture: h.grain, tile: 3, glow: 0.08 }),
    deckLight: shop.paint("travelBoardLight", rgb(0.36, 0.35, 0.42), { rough: 0.4, texture: h.grain, tile: 3, glow: 0.08 }),
  };
}

// ---- chess pieces (unit height, scaled by h) ------------------------------------------------------------------------

/** Lathe outlines [height, radius] for a piece one unit tall */
const OUTLINES: Record<"pawn" | "bishop" | "rook" | "queen" | "knight", Pt[]> = {
  pawn: [[0, 0.44], [0.07, 0.44], [0.1, 0.34], [0.15, 0.32], [0.18, 0.24], [0.55, 0.12], [0.58, 0.22], [0.62, 0.22], [0.64, 0.1], [0.68, 0.15],
    [0.82, 0.2], [0.95, 0.13], [1, 0]],
  bishop: [[0, 0.36], [0.06, 0.36], [0.09, 0.27], [0.13, 0.25], [0.17, 0.17], [0.58, 0.1], [0.61, 0.19], [0.64, 0.19], [0.66, 0.09], [0.7, 0.13],
    [0.82, 0.16], [0.93, 0.08], [0.95, 0.05]],
  rook: [[0, 0.4], [0.07, 0.4], [0.1, 0.31], [0.14, 0.29], [0.2, 0.23], [0.68, 0.2], [0.72, 0.27], [0.86, 0.28]],
  queen: [[0, 0.38], [0.06, 0.38], [0.09, 0.28], [0.13, 0.26], [0.17, 0.17], [0.62, 0.1], [0.65, 0.2], [0.68, 0.2], [0.7, 0.1], [0.78, 0.17],
    [0.88, 0.22], [0.9, 0.12]],
  knight: [[0, 0.4], [0.07, 0.4], [0.1, 0.3], [0.16, 0.27], [0.22, 0.27]],
};
/** The knight's head, seen from its side (x forward, y up), cut from a board */
const KNIGHT_HEAD: Pt[] = [[-0.3, 0], [0.28, 0], [0.3, 0.12], [0.18, 0.28], [0.44, 0.42], [0.52, 0.56], [0.46, 0.64], [0.26, 0.66], [0.2, 0.78],
  [0.1, 0.9], [0.02, 0.84], [-0.12, 0.82], [-0.28, 0.66], [-0.36, 0.4]];

type Piece = keyof typeof OUTLINES;

/** The foot's radius of a piece one unit wide */
const FOOT = 0.42;

/**
 * A turned chess piece one unit tall (foot radius about 0.4), built at the origin and placed by `m`, which scales it:
 * a standing piece is at(x, y, z, yaw, wide, tall, wide)
 */
function chessPiece(shop: SetShop, paint: Paint, kind: Piece, m: Matrix, seg = 16): void {
  const h = 1;
  shop.put(paint, turn(new Profile(OUTLINES[kind]), seg, 2), m);
  if (kind === "rook") {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      shop.put(paint, box(0.17 * h, 0.12 * h, 0.1 * h), at(Math.sin(a) * 0.22 * h, 0.86 * h, Math.cos(a) * 0.22 * h, a + Math.PI / 2).multiply(m));
    }
  } else if (kind === "knight") {
    shop.put(paint, cutout(KNIGHT_HEAD.map(([a, b]) => [a * h, b * h * 0.95] as Pt), 0.3 * h), at(0, 0.2 * h, 0).multiply(m));
  } else if (kind === "bishop") {
    shop.put(paint, ballGeo(0.05 * h, 8), at(0, 0.98 * h, 0).multiply(m));
  } else if (kind === "queen") {
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      shop.put(paint, ballGeo(0.04 * h, 6), at(Math.sin(a) * 0.2 * h, 0.92 * h, Math.cos(a) * 0.2 * h).multiply(m));
    }
    shop.put(paint, ballGeo(0.07 * h, 8), at(0, 0.95 * h, 0).multiply(m));
  }
}

/** A bare black dowel tree: a crooked tube trunk with three or four elbowed limbs, each forking into a claw twig */
function deadTree(shop: SetShop, paint: Paint, x: number, y: number, z: number, h: number, r: number, seed: number): void {
  const twist = hash(seed, 1) * Math.PI * 2;
  const trunk: Vector3[] = [];
  for (let s = 0; s <= 4; s++) {
    const t = s / 4, sway = Math.sin(t * 2.2 + seed) * 0.5 * t * h * 0.12;
    trunk.push(new Vector3(x + Math.cos(twist) * sway, y + t * h * 0.7, z + Math.sin(twist) * sway));
  }
  shop.put(paint, tube(trunk, (t) => r * (1.25 - t * 0.85) * (t < 0.08 ? 1.35 : 1), 7));
  const limbs = 3 + Math.floor(hash(seed, 2) * 2);
  for (let j = 0; j < limbs; j++) {
    const from = trunk[2 + Math.min(2, j)];
    const yaw = twist + j * 2.3 + hash(seed, 3 + j) * 0.6, len = h * (0.24 + hash(seed, 8 + j) * 0.14);
    const d1 = new Vector3(Math.cos(yaw), 0.8, Math.sin(yaw)).normalize();
    const d2 = new Vector3(Math.cos(yaw + 0.5), 1.4, Math.sin(yaw + 0.5)).normalize();
    const elbow = from.add(d1.scale(len * 0.55)), end = elbow.add(d2.scale(len * 0.45));
    shop.put(paint, tube([from, elbow, end], (t) => r * (0.55 - t * 0.4), 6));
    const twig = end.add(new Vector3(Math.cos(yaw - 0.9), 0.6, Math.sin(yaw - 0.9)).normalize().scale(len * 0.3));
    shop.put(paint, tube([elbow, twig], (t) => r * (0.3 - t * 0.22), 5));
  }
  // a turned ebony foot, as every set tree stands in
  shop.put(paint, turn(new Profile([[0, r * 2.2], [0.15, r * 2.3], [0.3, r * 1.6], [0.36, 0]]), 14, 1), at(x, y, z));
}

/** A candle in a brass dish, with a flame and a warm pool of light round it */
function candle(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, h: number): void {
  shop.put(p.brass, turn(new Profile([[0, r * 1.45], [0.08, r * 1.5], [0.16, r * 1.2]]), 14, 1), at(x, y, z));
  shop.put(p.wax, turn(new Profile([[0, r], [h, r * 0.97], [h + 0.05, r * 0.85]]), 12, 1), at(x, y + 0.12, z));
  shop.put(p.wax, ballGeo(r * 0.3, 6), at(x + r * 0.9, y + h * 0.75, z, 0, 1, 1.8, 1));
  shop.put(p.ink, box(0.04, 0.12, 0.04), at(x, y + h + 0.12, z));
  shop.put(p.flame, turn(new Profile([[0, 0], [0.06, r * 0.32], [0.2, r * 0.3], [0.45, 0]]), 8, 2), at(x, y + h + 0.18, z));
}

/** A little chess-piece headstone: a pale slab cut to a pawn, rook or cross silhouette, on a walnut plinth */
function headstone(shop: SetShop, p: Paints, x: number, y: number, z: number, seed: number): void {
  const kind = seed % 3, s = 1.05 + hash(seed, 41) * 0.25;
  let out: Pt[];
  if (kind === 0) {
    // a pawn
    out = [[-0.45, 0], [0.45, 0], [0.4, 0.15], [0.2, 0.25], [0.14, 0.7], [0.3, 0.78], [0.14, 0.86]];
    for (let j = 1; j < 9; j++) { const a = -Math.PI / 2 + 0.5 + (j / 9) * (Math.PI * 2 - 1); out.push([Math.cos(a) * 0.26, 1.08 + Math.sin(a) * 0.26]); }
    out.push([-0.14, 0.86], [-0.3, 0.78], [-0.14, 0.7], [-0.2, 0.25], [-0.4, 0.15]);
    out.reverse();
    out = out.map(([a, b]) => [-a, b] as Pt).reverse();
  } else if (kind === 1) {
    // a rook
    out = [[-0.45, 0], [0.45, 0], [0.38, 0.18], [0.3, 0.25], [0.3, 0.95], [0.42, 1.05], [0.42, 1.35], [0.26, 1.35], [0.26, 1.2], [0.08, 1.2], [0.08, 1.35],
      [-0.08, 1.35], [-0.08, 1.2], [-0.26, 1.2], [-0.26, 1.35], [-0.42, 1.35], [-0.42, 1.05], [-0.3, 0.95], [-0.3, 0.25], [-0.38, 0.18]];
  } else {
    // a cross
    out = [[-0.14, 0], [0.14, 0], [0.14, 0.9], [0.45, 0.9], [0.45, 1.15], [0.14, 1.15], [0.14, 1.45], [-0.14, 1.45], [-0.14, 1.15], [-0.45, 1.15],
      [-0.45, 0.9], [-0.14, 0.9]];
  }
  const tilt = (hash(seed, 43) - 0.5) * 0.18, ry = (hash(seed, 44) - 0.5) * 0.3;
  shop.put(p.stone, cutout(out.map(([a, b]) => [a * s, b * s] as Pt), 0.26), at(x, y + 0.16, z, ry, 1, 1, 1, tilt));
  shop.put(p.walnut, box(1.2 * s, 0.18, 0.6), at(x, y, z, ry));
}

// ---- the build ------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "s1wood");
    const p = nightPaints(shop);
    const undo = room(shop, MOON_NIGHT);

    // the painted night behind: a deep indigo sky, a big moon, stars over dark rolling hills
    const painting = paintBackdrop(scene, "s1wood_backdropTex", {
      skyTop: "#070b24", skyLow: "#22306e", cloud: "#2b3a7e", clouds: 0,
      hills: ["#1b2558", "#121a44", "#0a1030"], extras: ["moon", "stars"],
    });
    backdrop(shop, p, painting, { cz: -6, radius: 96, a0: -12 * DEG, a1: 192 * DEG, y0: BENCH_Y, y1: 34 });
    workbench(shop, p, BENCH_Y);

    // the left half's old descent: a recess (x -15..-4.6, z -23..5) that is no void. When the layout lowers it, it gets its own floor
    const recessLow = [[-10, -20], [-10, -10], [-10, 0], [-13, -5]].some(([x, z]) => Math.abs(height(x, z)) > 0.05);
    const leftInner: Pt[] = recessLow
      ? [...INNER.filter(([z]) => z < -23), [-23, 15], [5, 15], [5, 4.6], ...INNER.filter(([z]) => z > 5)]
      : INNER;

    // the two halves of the chess box: plywood boards on the bench, a dark felt chessboard on top
    const outlines: Pt[][] = [];
    for (const side of [-1, 1]) {
      const outline = boardOutline(side, side < 0 ? leftInner : INNER);
      outlines.push(outline);
      shop.put(p.night, cap(outline, 0), undefined, { pick: true });
      shop.put(p.ply, plyWall(outline, 0, BENCH_Y, { ply: 1.1 }));
      // the light squares: the board's grid (6 m, a corner on the bridge's middle), each clipped to the board
      for (let i = -10; i <= 10; i++) for (let j = -9; j <= 8; j++) {
        if ((i + j) % 2 === 0) continue;
        const x0 = i * SQUARE, z0 = 1 + j * SQUARE;
        if (side * (x0 + SQUARE / 2) < 0) continue;
        const piece = clipRect(outline, x0, x0 + SQUARE, z0, z0 + SQUARE);
        if (piece.length >= 3) shop.put(p.slate, cap(piece, 0.02), undefined, { pick: true });
      }
      // a walnut inlay band round the board's outer rim
      const rim: Pt[] = [];
      for (const [z, x] of OUTER) rim.push([side * x, z]);
      for (let k = 0; k < rim.length - 1; k++) {
        const [ax, az] = rim[k], [bx, bz] = rim[k + 1], len = Math.hypot(bx - ax, bz - az);
        const nx = (bz - az) / len * side, nz = -(bx - ax) / len * side;
        const inset = 0.9, w = 0.45;
        const band: Pt[] = [
          [ax - nx * inset, az - nz * inset], [bx - nx * inset, bz - nz * inset],
          [bx - nx * (inset + w), bz - nz * (inset + w)], [ax - nx * (inset + w), az - nz * (inset + w)],
        ];
        shop.put(p.walnut, cap(band, 0.03));
      }
    }
    const onBoard = (x: number, z: number) => outlines.some((o) => inPoly(o, x, z));
    if (recessLow) {
      const inVoid = (x: number, z: number) => VOID.some(([a, b, hx]) => z > a && z < b && Math.abs(x) < hx);
      shop.put(p.night, sheet(height, -15, -4.4, -23, 5, 0.5, (x, z) => !inVoid(x, z)), undefined, { pick: true });
    }

    // the chasm: a dark bed on the bench, two thin veils of glowing mist and cotton-wool fog banked inside, spilling out of both ends
    const chasm: Pt[] = [...INNER.map(([z, x]) => [-x, z] as Pt), ...[...INNER].reverse().map(([z, x]) => [x, z] as Pt)];
    shop.put(p.chasmBed, cap(chasm, BENCH_Y + 0.05));
    for (const y of [-6.5, -12]) shop.put(p.mist, cap(chasm, y));
    for (let k = 0; k < 90; k++) {
      const z = -46 + hash(k, 51) * 88;
      const half = Math.max(1.5, lerpEdge(INNER, z) - 1.2);
      const x = (hash(k, 52) - 0.5) * 2 * half * 0.8, y = BENCH_Y + 2 + hash(k, 53) * 10, r = 1.6 + hash(k, 54) * 2.2;
      if (z > -4 && z < 6 && y > -3) continue;
      shop.put(p.cotton, ballGeo(r, 10), at(x, y, z, 0, 1, 0.6, 1.3));
    }
    for (const [zEnd, dir] of [[-44, -1], [41, 1]] as const) {
      for (let k = 0; k < 14; k++) {
        const s = k + (dir > 0 ? 100 : 0), r = 2 + hash(s, 61) * 2.5;
        shop.put(p.cotton, ballGeo(r, 10), at((hash(s, 62) - 0.5) * 16, BENCH_Y + r * 0.35, zEnd + dir * (1 + hash(s, 63) * 9), 0, 1.2, 0.45, 1));
      }
    }

    // the bridge: a little 8 x 8 travel chessboard laid over the gap on an ivory arch, a row of pawns down each edge
    shop.put(p.deckDark, box(11.2, 0.5, 8), at(0, -0.5, 1), { pick: true });
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      if ((i + j) % 2) continue;
      shop.put(p.deckLight, box(1.4, 0.02, 1), at(-5.6 + 0.7 + i * 1.4, 0, -3 + 0.5 + j), { pick: true });
    }
    shop.put(p.brass, box(11.4, 0.12, 0.2), at(0, -0.12, -3.1));
    shop.put(p.brass, box(11.4, 0.12, 0.2), at(0, -0.12, 5.1));
    archBlock(shop, p.walnut, 0, BENCH_Y, -2.4, 9.1, -0.5 - BENCH_Y, 1.4);
    archBlock(shop, p.walnut, 0, BENCH_Y, 4.4, 9.1, -0.5 - BENCH_Y, 1.4);
    shop.put(p.walnut, box(9.1, 0.6, 7.2), at(0, -1.1, 1));
    for (const z of [-3.4, 5.4]) {
      for (let x = -5.4; x <= 5.41; x += 1.2) chessPiece(shop, p.ebony, "pawn", at(x, -0.02, z, 0, 0.75), 10);
    }

    // a prop on every collider: the tower is a haunted rook, the pillar a broken king, the descent's wall a line of captured pawns,
    // the trees bare dowel trees with now and then a giant piece among them
    // Every piece's foot is sized to its collider (about 1.1 x its radius), so what stands on the felt is what blocks
    const pieces: Piece[] = ["bishop", "knight", "pawn", "queen", "rook"];
    let n = 0;
    const done: Obstacle[] = [];
    const reaches = (o: Obstacle) => {
      const { x, z } = o.center, r = o.type === "box" ? Math.max(o.halfX, o.halfZ) : o.radius;
      return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => onBoard(x + dx, z + dz));
    };
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      const inRecess = recessLow && x > -15.6 && x < -4 && z > -23 && z < 5;
      if (!inRecess && !reaches(o)) continue;
      const y = height(x, z);
      if (o.type === "box") {
        // the old descent's wall: a line of captured pawns and rooks shoulder to shoulder
        const along = o.halfZ > o.halfX, len = (along ? o.halfZ : o.halfX) * 2, half = along ? o.halfX : o.halfZ;
        const count = Math.max(1, Math.round(len / (half * 2.2)));
        const w = (half * 1.15) / FOOT;
        for (let q = 0; q < count; q++) {
          const t = -len / 2 + (q + 0.5) * (len / count);
          chessPiece(shop, q % 2 ? p.ivory : p.ebony, q % 4 === 1 ? "rook" : "pawn", at(x + (along ? 0 : t), y, z + (along ? t : 0), 0, w, 2.2 + hash(q, 5) * 0.3, w), 12);
        }
        continue;
      }
      if (done.some((q) => Math.hypot(q.center.x - x, q.center.z - z) < 0.3)) continue;
      done.push(o);
      const r = Math.max(...layout.obstacles.filter((q) => q.type === "cylinder" && Math.hypot(q.center.x - x, q.center.z - z) < 0.3).map((q) => (q.type === "cylinder" ? q.radius : 0)));
      if (Math.hypot(x - TOWER.x, z - TOWER.z) < 0.6) {
        // the haunted rook: 15 m of ebony on the tower's footprint, lit windows up its sides, a lantern glow in its crown
        const h = 15, w = r / 0.4;
        chessPiece(shop, p.ebony, "rook", at(x, y, z, 0.3, w, h, w), 24);
        const surf = new Profile(OUTLINES.rook);
        for (let q = 0; q < 11; q++) {
          const t = 0.24 + hash(q, 31) * 0.42, a = q * 2.1 + hash(q, 32) * 0.6, rr = surf.r(t) * w + 0.02;
          shop.put(p.window, box(0.55, 0.9, 0.12), at(x + Math.sin(a) * rr, y + t * h, z + Math.cos(a) * rr, a));
        }
        shop.put(p.window, turn(new Profile([[0, 0.25 * w], [0.05, 0.25 * w]]), 20, 1), at(x, y + h * 0.86, z));
        continue;
      }
      if (Math.hypot(x - PILLAR.x, z - PILLAR.z) < 0.6) {
        // the ivory king, 11 m on the pillar's footprint, its cross snapped off and lying at its foot
        const h = 11, w = r / 0.38;
        chessPiece(shop, p.ivory, "queen", at(x, y, z, 0, w, h, w));
        shop.put(p.ivory, box(0.5, 0.9, 0.5), at(x, y + h * 0.9, z, 0, 1, 1, 1, 0.1));
        shop.put(p.ivory, box(0.5, 2.2, 0.5), at(x - 2.4, y + 0.25, z + 1.6, 0.5, 1, 1, 1, Math.PI / 2));
        shop.put(p.ivory, box(1.6, 0.5, 0.5), at(x - 2.4 + 0.3, y + 0, z + 1.6 + 0.6, 0.5));
        continue;
      }
      n++;
      const paint = hash(n, 70) > 0.5 ? p.ivory : p.ebony;
      if (!onBoard(x, z)) {
        // a collider hanging over the chasm's lip: a pawn fallen along the edge, its body on the felt
        const sx = Math.sign(x) || 1, w = (r * 0.7) / FOOT, len = r * 2.2;
        chessPiece(shop, paint, "pawn", at(sx * (lerpEdge(INNER, z) + w * FOOT * 0.6), y + w * FOOT, z - len / 2, 0, w, len, w, Math.PI / 2), 12);
        continue;
      }
      if (Math.abs(r - 0.62) < 0.01) {
        // the old fence rows: lines of captured pawns
        const w = (r * 1.1) / FOOT;
        chessPiece(shop, paint, "pawn", at(x, y, z, 0, w, 1.9, w), 10);
      } else if (Math.abs(r - 0.6) < 0.01) {
        // the old candle posts: a church candle in a brass dish
        candle(shop, p, x, y, z, r * 0.8, 1.6);
        glowDisc(shop, p.candleGlow, x, y, z, 1.8);
      } else if (r >= 0.85) {
        // big colliders (old boulders, lanterns): a squat giant piece on the footprint
        const kind: Piece = r > 1.2 ? (n % 2 ? "pawn" : "rook") : pieces[n % pieces.length];
        const w = (r * 1.1) / FOOT, h = Math.min(7.5, 1.6 + r * 2.2);
        chessPiece(shop, paint, kind, at(x, y, z, hash(n, 73) * Math.PI * 2, w, h, w), 18);
      } else if (n % 4 === 0) {
        // now and then a slim piece among the trees
        const w = (r * 1.15) / FOOT;
        chessPiece(shop, paint, pieces[(n / 4) % pieces.length], at(x, y, z, hash(n, 73) * Math.PI * 2, w, 2.6 + hash(n, 71) * 1.4, w), 12);
      } else {
        deadTree(shop, p.bark, x, y, z, 5.5 + hash(n, 74) * 3, Math.max(0.24, r * 0.6), n);
      }
    }

    // the captured pieces' graveyard on the right half: pale ledger slabs inlaid flush in the board where the armies stand, and behind
    // the zone (z > 31) a row of chess-piece headstones with magenta grave lights and an ebony picket line
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const gx = PLOT.x0 + 2.5 + c * 3, gz = PLOT.z0 + 3 + r * 3.5;
      const slab: Pt[] = [[gx - 0.6, gz - 1.1], [gx + 0.6, gz - 1.1], [gx + 0.6, gz + 1.1], [gx - 0.6, gz + 1.1]];
      shop.put(p.stone, cap(slab, 0.045), undefined, { pick: true });
      shop.put(p.ink, box(0.12, 0.01, 1.1), at(gx, 0.045, gz - 0.1));
      shop.put(p.ink, box(0.7, 0.01, 0.12), at(gx, 0.045, gz + 0.2));
      if ((r * 6 + c) % 5 === 2) glowDisc(shop, p.glowPool, gx, 0, gz, 1.6);
    }
    let g = 0;
    for (const [rz, x0, x1] of [[32.6, 12.5, 29], [35.2, 13, 28]] as const) {
      for (let x = x0; x <= x1; x += 2.3) {
        if (Math.hypot(x - TOWER.x, rz - TOWER.z) < 4 || layout.obstacles.some((o) => Math.hypot(o.center.x - x, o.center.z - rz) < 1.5)) continue;
        if (!onBoard(x, rz)) continue;
        headstone(shop, p, x, height(x, rz), rz, g);
        if (g % 3 === 1) { glowDisc(shop, p.glowPool, x, 0, rz + 0.6, 1.8); shop.put(p.graveLight, ballGeo(0.2, 8), at(x + 0.6, 0.9, rz + 0.5)); }
        g++;
      }
    }
    for (let x = 12; x <= 30; x += 1.2) {
      if (!onBoard(x, 31.6) || Math.hypot(x - TOWER.x, 31.6 - TOWER.z) < 3.4) continue;
      shop.put(p.ebony, turn(new Profile([[0, 0.09], [1.1, 0.08], [1.15, 0.13], [1.4, 0]]), 6, 1), at(x, 0, 31.6));
    }
    shop.put(p.ebony, box(18, 0.08, 0.08), at(21, 0.85, 31.6));

    // candles round the rims, out of the zones
    const spots = [[-45, -12], [-47, 10], [-44, 22], [46, -14], [47, 16], [-22, -37], [-30, -36], [20, -37], [28, -36], [-22, 35], [-16, 37], [36, 26], [-38, -30]];
    for (const [i, [cx, cz]] of spots.entries()) {
      if (!onBoard(cx, cz) || layout.obstacles.some((o) => Math.hypot(o.center.x - cx, o.center.z - cz) < 2)) continue;
      const cy = height(cx, cz);
      for (let j = 0; j < 3; j++) {
        candle(shop, p, cx + (j - 1) * 0.7, cy, cz + (j % 2) * 0.5, 0.28, 0.6 + hash(i * 3 + j, 81) * 0.8);
      }
      glowDisc(shop, p.candleGlow, cx, cy, cz + 0.2, 2.4);
    }

    // on the bench: the chess clock waiting beside the box, and two captured pieces knocked over at the board's foot
    {
      const [cx, cz] = [-34, -54];
      shop.put(p.walnut, box(11, 6, 4.5), at(cx, BENCH_Y, cz));
      for (const s of [-1, 1]) {
        shop.put(p.ivory, turn(new Profile([[0, 1.9], [0.3, 1.9]]), 24, 1), at(cx + s * 2.7, BENCH_Y + 3.2, cz - 2.25, 0, 1, 1, 1, -Math.PI / 2));
        shop.put(p.ink, box(0.15, 1.5, 0.1), at(cx + s * 2.7, BENCH_Y + 3.2, cz - 2.6, 0, 1, 1, 1, 0, s * 0.6));
        shop.put(p.brass, turn(new Profile([[0, 0.6], [0.8, 0.55], [1, 0.4]]), 14, 1), at(cx + s * 2.7, BENCH_Y + 6, cz));
      }
      // lying on their sides: turned about z, lifted by their foot's radius
      chessPiece(shop, p.ebony, "bishop", at(0, 0, 0, 0, 6, 6, 6, 0, Math.PI / 2).multiply(at(26, BENCH_Y + 6 * 0.36, -51, 0.7)), 16);
      chessPiece(shop, p.ivory, "pawn", at(0, 0, 0, 0, 4.5, 4.5, 4.5, 0, -Math.PI / 2).multiply(at(16, BENCH_Y + 4.5 * 0.44, -50, 2.2)), 16);
    }

    shop.finish();
    return undo;
  },
};
export default design;
