// Hill, Turned wood: "the hot-wire cut". On the model-maker's mint cutting mat stands a block of lemon foam just cut into a hill: a long
// ramp sliced up from the low flat to a crest, a shorter slope down to a lower shelf behind it. The cut faces are pencilled with contour
// lines a metre of height apart, the near side carries the pencilled height marks, a steel rule stands against the crest to measure it, and
// the wedge sliced off the ramp lies on the mat behind with foam crumbs round it, the hot-wire bow and a sanding block beside.
// Layout (kept): map/tabs/hill.ts, one sheet x -60..76 by z -28..28, flat at 0 to x -24, a straight ramp to 10 at x 22, a crest to 28,
// down to 4 at x 40 and flat to the end; everything off the sheet is void; team 0 places on x -60..-1, team 1 on x 1..76; no colliders.
// Every top height comes from ctx.height; the block stands on a plywood base on the mat, so the void reads as a drop to the bench.
import type { Scene, ShadowGenerator } from "@babylonjs/core";
import { DynamicTexture, Texture } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing } from "../../../../units/redesign/wood/shop";
import {
  DEG, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, cutout, earclip, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  workbench, Profile, type Geo, type HousePaints, type Paint, type Pt,
} from "../set";

/** the sheet (walkable) */
const SX0 = -60, SX1 = 76, SZ = 28;
/** the ridge's breaks along x (from map/tabs/hill.ts) */
const BREAKS = [SX0, -24, 22, 28, 40, SX1];
/** the mat's top, the bench under it, the plywood base board's top (the foam's foot) */
const MAT_T = 0.35;
const MAT_Y = -10;
const BENCH_Y = MAT_Y - MAT_T;
const BASE_Y = MAT_Y + 0.9;
/** the mat: x MX0..MX1, z -MZ..MZ */
const MX0 = -108, MX1 = 116, MZ = 64;

/** The mat's print: a 10 m tile ruled every metre, the 10 m lines a little heavier (multiplies the mat paint) */
function gridTexture(scene: Scene, name: string): DynamicTexture {
  const S = 1024;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  const step = S / 10;
  for (let k = 0; k < 10; k++) {
    const major = k === 0, mid = k === 5;
    ctx.fillStyle = major ? "rgb(130,160,150)" : mid ? "rgb(170,195,185)" : "rgb(195,214,206)";
    const w = major ? 8 : mid ? 4 : 3;
    const p = Math.round(k * step) - Math.floor(w / 2);
    ctx.fillRect(p, 0, w, S);
    ctx.fillRect(0, p, S, w);
  }
  ctx.fillStyle = "rgb(130,160,150)";
  ctx.fillRect(S - 4, 0, 4, S);
  ctx.fillRect(0, S - 4, S, 4);
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 16;
  return tex;
}

/** Foam: packed round beads, each a pale disc with a faint grey rim; `strength` scales the rims (the cut top is calmer than the sides) */
function foamTexture(scene: Scene, name: string, strength: number): DynamicTexture {
  const S = 512;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#f6f6f6";
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 900; k++) {
    const x = hash(k, 61) * S, y = hash(k, 62) * S, r = 6 + hash(k, 63) * 10;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.35 * strength})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(150,150,150,${(0.16 + hash(k, 64) * 0.12) * strength})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

/** A flat printed stroke from (ax, az) to (bx, bz), `w` wide, at y */
function stroke(shop: SetShop, paint: Paint, ax: number, az: number, bx: number, bz: number, w: number, y: number): void {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  if (len < 1e-3) return;
  shop.put(paint, box(len, 0.012, w), at((ax + bx) / 2, y, (az + bz) / 2, Math.atan2(-dz, dx)));
}

/** A stroke drawn on an upright face at z (x across, y up), `w` wide, standing a hair proud of it toward `out` (-1: toward -z) */
function strokeV(shop: SetShop, paint: Paint, ax: number, ay: number, bx: number, by: number, w: number, z: number, out: number): void {
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 1e-3) return;
  const g = box(len, w, 0.04);
  for (let q = 1; q < g.p.length; q += 3) g.p[q] -= w / 2;
  shop.put(paint, g, at((ax + bx) / 2, (ay + by) / 2, z + out * 0.03, 0, 1, 1, 1, 0, Math.atan2(by - ay, bx - ax)));
}

/** Seven-segment digits; `seg` draws one stroke in the face's own (u, v) coordinates */
const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd",
};
function digitsWith(draw: (au: number, av: number, bu: number, bv: number, t: number) => void, text: string, u: number, v: number, h: number): void {
  const w = h * 0.5, gap = h * 0.28, t = h * 0.12;
  const total = text.length * w + (text.length - 1) * gap;
  [...text].forEach((ch, k) => {
    const x0 = u - total / 2 + k * (w + gap), x1 = x0 + w, vt = v + h / 2, vm = v, vb = v - h / 2;
    const seg: Record<string, [number, number, number, number]> = {
      a: [x0, vt, x1, vt], b: [x1, vt, x1, vm], c: [x1, vm, x1, vb], d: [x0, vb, x1, vb], e: [x0, vm, x0, vb], f: [x0, vt, x0, vm], g: [x0, vm, x1, vm],
    };
    for (const s of SEGS[ch] ?? "") { const [a, b, c, d] = seg[s]; draw(a, b, c, d, t); }
  });
}

/** The mat: a square-cornered mint grid top (not ground here: the armies stand on the foam) on a three-layer slab */
function testMat(shop: SetShop, top: Paint, edge: Paint, core: Paint, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const outline: Pt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  shop.put(top, cap(outline, y));
  const wall = (paint: Paint, a: number, b: number) => { const g = plyWall(outline, a, b, { ply: 99 }); delete g.c; shop.put(paint, g); };
  wall(edge, y, y - MAT_T * 0.36);
  wall(core, y - MAT_T * 0.36, y - MAT_T * 0.64);
  wall(edge, y - MAT_T * 0.64, y - MAT_T);
}

/** The mat's frame line and metre ticks round its margin, the numbers every 10 m, all kept off the foam block's footprint */
function matPrint(shop: SetShop, ink: Paint, y: number): void {
  const F = 3, fx0 = MX0 + F, fx1 = MX1 - F, fz0 = -MZ + F, fz1 = MZ - F, py = y + 0.012;
  stroke(shop, ink, fx0, fz0, fx1, fz0, 0.22, py); stroke(shop, ink, fx0, fz1, fx1, fz1, 0.22, py);
  stroke(shop, ink, fx0, fz0, fx0, fz1, 0.22, py); stroke(shop, ink, fx1, fz0, fx1, fz1, 0.22, py);
  const tick = (k: number) => (k % 10 === 0 ? F - 0.5 : k % 5 === 0 ? 1.4 : 0.7);
  for (let x = Math.ceil(fx0); x <= fx1; x++) {
    const l = tick(x - Math.ceil(fx0)), w = l > 1.5 ? 0.16 : 0.1;
    stroke(shop, ink, x, fz0, x, fz0 - l, w, py); stroke(shop, ink, x, fz1, x, fz1 + l, w, py);
  }
  for (let z = Math.ceil(fz0); z <= fz1; z++) {
    const l = tick(z - Math.ceil(fz0)), w = l > 1.5 ? 0.16 : 0.1;
    stroke(shop, ink, fx0, z, fx0 - l, z, w, py); stroke(shop, ink, fx1, z, fx1 + l, z, w, py);
  }
  for (let x = Math.ceil(fx0) + 10, n = 1; x < fx1 - 2; x += 10, n++) {
    const flat = (au: number, av: number, bu: number, bv: number, t: number) => stroke(shop, ink, au, av, bu, bv, t, py);
    digitsWith(flat, String(n), x, fz0 + 2.6, 2.2);
    digitsWith(flat, String(n), x, fz1 - 2.6, 2.2);
  }
}

/** An upright face at z over a profile drawn in (x, y), facing `out` along z */
function uprightFace(profile: Pt[], z: number, out: number): Geo {
  const p = profile.flatMap(([x, y]) => [x, y, z]);
  return facing({ p, i: earclip(profile) }, () => [0, 0, out]);
}

/** A roll of masking tape lying on its side, axis along x, its foot at (x, y, z) */
function tapeRoll(shop: SetShop, tape: Paint, card: Paint, dark: Paint, x: number, y: number, z: number, r: number, w: number): void {
  const put = (paint: Paint, f: Profile) => shop.put(paint, turn(f, 28, 1), at(x + w / 2, y + r, z, 0, 1, 1, 1, 0, 90 * DEG));
  put(tape, new Profile([[0, r], [w, r]]));
  const core = r * 0.62;
  put(card, new Profile([[-0.04, core], [w + 0.04, core]]));
  put(dark, new Profile([[-0.08, core * 0.8], [w + 0.08, core * 0.8]]));
  for (const k of [0.72, 0.82, 0.92]) put(card, new Profile([[-0.015, r * k + 0.05], [w + 0.015, r * k + 0.05]]));
}

/** A screw-top paint pot: a white turned pot, a coloured lid, a drip of its paint down one side */
function paintPot(shop: SetShop, pot: Paint, lid: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  shop.put(pot, turn(new Profile([[0, r * 0.94], [h * 0.05, r], [h * 0.82, r], [h * 0.86, r * 0.9], [h * 0.9, r * 0.9]]), 22, 2), at(x, y, z, hash(seed, 1) * 6));
  shop.put(lid, turn(new Profile([[0, r * 1.04], [h * 0.26, r * 1.04], [h * 0.3, r * 0.98]]), 22, 1), at(x, y + h * 0.86, z));
  const a = hash(seed, 2) * Math.PI * 2;
  shop.put(lid, box(r * 0.3, h * 0.38, 0.12), at(x + Math.cos(a) * (r + 0.02), y + h * 0.5, z + Math.sin(a) * (r + 0.02), -a + Math.PI / 2));
  shop.put(lid, ballGeo(r * 0.16, 8), at(x + Math.cos(a) * (r + 0.02), y + h * 0.5, z + Math.sin(a) * (r + 0.02), 0, 1, 0.7, 0.4));
}

const design: MapDesign = {
  build({ scene, height }) {
    const shop = new SetShop(scene, "hillwood");
    const p: HousePaints = housePaints(shop);
    const undo = room(shop, { ...WORKSHOP_DAY, haze: 7 });
    const h = (x: number) => height(x, 0);

    const painting = paintBackdrop(scene, "hillwood_backdropTex", {
      skyTop: "#4ea8ec", skyLow: "#dff3ff", cloud: "#ffffff", clouds: 7, hills: ["#cfe9f6", "#bde3d2"],
    });
    backdrop(shop, p, painting, { cx: 4, cz: -4, radius: 134, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 40 });
    workbench(shop, p, BENCH_Y);

    // ---- the cutting mat on the bench --------------------------------------------------------------------------------
    const grid = gridTexture(scene, "hillwood_gridTex");
    const matTop = shop.paint("matTop", rgb(0.5, 0.84, 0.64), { rough: 0.75, texture: grid, tile: 10, glow: 0.1 });
    const matEdge = shop.paint("matEdge", rgb(0.18, 0.5, 0.36), { rough: 0.7, glow: 0.06 });
    const matCore = shop.paint("matCore", rgb(0.96, 0.95, 0.9), { rough: 0.7, glow: 0.06 });
    const ink = shop.paint("matInk", rgb(0.1, 0.34, 0.26), { rough: 0.7, glow: 0.04 });
    testMat(shop, matTop, matEdge, matCore, MX0, MX1, -MZ, MZ, MAT_Y);
    matPrint(shop, ink, MAT_Y);

    // ---- the plywood base board the foam is glued to -----------------------------------------------------------------
    const RIM = 1.6;
    const baseOutline: Pt[] = [[SX0 - RIM, -SZ - RIM], [SX1 + RIM, -SZ - RIM], [SX1 + RIM, SZ + RIM], [SX0 - RIM, SZ + RIM]];
    const baseTop = shop.paint("baseTop", rgb(0.86, 0.6, 0.34), { rough: 0.5, texture: p.grain, tile: 8, glow: 0.05 });
    const baseEdge = shop.paint("baseEdge", rgb(1, 1, 1), { rough: 0.7, texture: p.grain, tile: 6, glow: 0.05 });
    shop.put(baseTop, cap(baseOutline, BASE_Y));
    shop.put(baseEdge, plyWall(baseOutline, BASE_Y, MAT_Y, { ply: 0.28 }));

    // ---- the foam hill -----------------------------------------------------------------------------------------------
    const foamSideTex = foamTexture(scene, "hillwood_foamSideTex", 1);
    const foamTopTex = foamTexture(scene, "hillwood_foamTopTex", 0.45);
    const foamTop = shop.paint("foamTop", rgb(1, 0.92, 0.7), { rough: 0.8, texture: foamTopTex, tile: 5, glow: 0.1 });
    // the slopes a shade warmer than the flats: the hot wire leaves its cut faces a touch glazed
    const foamCut = shop.paint("foamCut", rgb(1, 0.86, 0.6), { rough: 0.8, texture: foamTopTex, tile: 5, glow: 0.1 });
    // the skin the armies fight on is pale cream, its yolk-yellow body showing only at the cut sides, and matt: the lamp laid a pale glare on it
    for (const q of [foamTop, foamCut]) q.mat.roughness = 0.9;
    const foamSide = shop.paint("foamSide", rgb(1, 0.74, 0.2), { rough: 0.8, texture: foamSideTex, tile: 3.2, glow: 0.08 });
    // the top: one flat panel per stretch between breaks, so each crease stays crisp; every corner from the layout's height
    for (let k = 0; k < BREAKS.length - 1; k++) {
      const a = BREAKS[k], b = BREAKS[k + 1];
      const nx = Math.max(1, Math.round((b - a) / 4)), nz = 14;
      const g: Geo = { p: [], i: [] };
      for (let r = 0; r <= nz; r++) for (let c = 0; c <= nx; c++) {
        const x = a + ((b - a) * c) / nx, z = -SZ + (2 * SZ * r) / nz;
        g.p.push(x, height(x, z), z);
      }
      for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
        const e = r * (nx + 1) + c, f = e + nx + 1;
        g.i.push(e, f, e + 1, e + 1, f, f + 1);
      }
      const flat = Math.abs(h(b) - h(a)) < 0.01;
      shop.put(flat ? foamTop : foamCut, facing(g, () => [0, 1, 0]), undefined, { pick: true });
    }
    // the sides: the hill's profile on both long faces, plain ends, down to the base board
    const profile: Pt[] = [[SX1, BASE_Y], [SX0, BASE_Y], ...BREAKS.map((x): Pt => [x, h(x)])];
    shop.put(foamSide, uprightFace(profile, -SZ, -1));
    shop.put(foamSide, uprightFace(profile, SZ, 1));
    shop.put(foamSide, facing({ p: [SX0, BASE_Y, -SZ, SX0, BASE_Y, SZ, SX0, h(SX0), SZ, SX0, h(SX0), -SZ], i: [0, 1, 2, 0, 2, 3] }, () => [-1, 0, 0]));
    shop.put(foamSide, facing({ p: [SX1, BASE_Y, -SZ, SX1, BASE_Y, SZ, SX1, h(SX1), SZ, SX1, h(SX1), -SZ], i: [0, 1, 2, 0, 2, 3] }, () => [1, 0, 0]));

    // ---- pencil: contour lines across the cut faces, a metre of height apart, the 5 m ones heavier ---------------------
    const pencil = shop.paint("pencil", rgb(0.36, 0.33, 0.3), { rough: 0.5, glow: 0.02 });
    // the lines on the fighting ground are a warm brown, bold enough to sell the ruler but no match for the figures; only the sides keep the dark pencil
    const faint = shop.paint("faintPencil", rgb(0.48, 0.34, 0.22), { rough: 0.9, glow: 0.05 });
    const slopeAt = (x: number) => (h(x + 0.05) - h(x - 0.05)) / 0.1;
    const contour = (x: number, w: number) => {
      shop.put(faint, box(w, 0.03, 2 * SZ - 1.2), at(x, h(x) + 0.014, 0, 0, 1, 1, 1, 0, Math.atan(slopeAt(x))));
    };
    const contourXs: [number, number][] = [];
    for (let k = 1; k < 10; k++) contourXs.push([-24 + (k / 10) * 46, k]);
    for (let k = 9; k > 4; k--) contourXs.push([28 + ((10 - k) / 6) * 12, k]);
    for (const [x, k] of contourXs) contour(x, k % 5 === 0 ? 0.5 : 0.24);
    // the height pencilled on each flat, near its front edge
    const flatDigits = (text: string, x: number, size: number) => digitsWith((au, av, bu, bv, t) => stroke(shop, faint, au, av, bu, bv, t, h(x) + 0.014), text, x, -SZ + 2.4, size);
    flatDigits("10", 25, 2.2);
    flatDigits("4", 58, 2.2);
    flatDigits("0", -42, 2.2);

    // the near face: a tick down from each contour's end and its height under it, the crest's 10 ringed by a box
    const NZ = -SZ;
    for (const [x, k] of contourXs) {
      strokeV(shop, pencil, x, h(x), x, h(x) - 1.6, 0.2, NZ, -1);
      digitsWith((au, av, bu, bv, t) => strokeV(shop, pencil, au, av, bu, bv, t, NZ, -1), String(k), x, h(x) - 3, 1.5);
    }
    // a ruled datum line along the face at the base's level of the old block, and the crest's mark
    strokeV(shop, pencil, SX0 + 1, BASE_Y + 1.2, SX1 - 1, BASE_Y + 1.2, 0.14, NZ, -1);
    digitsWith((au, av, bu, bv, t) => strokeV(shop, pencil, au, av, bu, bv, t, NZ, -1), "10", 25, 6.6, 1.9);
    for (const [ax, ay, bx, by] of [[22.6, 5.2, 27.4, 5.2], [27.4, 5.2, 27.4, 8], [27.4, 8, 22.6, 8], [22.6, 8, 22.6, 5.2]] as const) strokeV(shop, pencil, ax, ay, bx, by, 0.18, NZ, -1);

    // a grass-green flock border along the top of both long faces, following the hill, so its outline reads as a hill from far off
    const turf = shop.paint("turf", rgb(0.36, 0.66, 0.2), { rough: 0.9, texture: p.felt, tile: 3, glow: 0.07 });
    const turfStrip: Pt[] = [...BREAKS.map((x): Pt => [x, h(x) - 0.9]), ...[...BREAKS].reverse().map((x): Pt => [x, h(x)])];
    for (const s of [-1, 1]) shop.put(turf, uprightFace(turfStrip, s * (SZ + 0.015), s));
    // paper pennants on pins stuck in the base board behind the hill, one at each flat and the halfway line, flying at its height
    const pennantA = shop.paint("pennantA", rgb(0.6, 0.32, 0.72), { rough: 0.8, glow: 0.08 });
    const pennantB = shop.paint("pennantB", rgb(0.2, 0.7, 0.6), { rough: 0.8, glow: 0.08 });
    [-56, -40, -24, -1, 22, 40, 56, 72].forEach((x, k) => {
      const top = h(x) + 5.5, z = SZ + 0.9;
      shop.put(p.walnut, box(0.26, top - BASE_Y, 0.26), at(x, BASE_Y, z));
      shop.put(p.brass, ballGeo(0.4, 10), at(x, top, z));
      shop.put(k % 2 ? pennantA : pennantB, cutout([[0, 0], [4.4, 1.2], [0, 2.4]], 0.12), at(x + 0.1, top - 2.8, z));
    });

    // ---- masking tape across the ramp at the divide (pickable: units stand on it) --------------------------------------
    const tape = shop.paint("tape", rgb(0.97, 0.86, 0.52), { rough: 0.9, glow: 0.1 });
    const card = shop.paint("card", rgb(0.62, 0.44, 0.26), { rough: 0.9, glow: 0.04 });
    const hole = shop.paint("hole", rgb(0.18, 0.12, 0.08), { rough: 0.9, glow: 0 });
    shop.put(tape, box(1.2, 0.035, 2 * SZ - 0.4), at(0, h(0) + 0.004, 0, 0, 1, 1, 1, 0, Math.atan(slopeAt(0))), { pick: true });
    tapeRoll(shop, tape, card, hole, -6, MAT_Y, -42, 3.2, 1.2);

    // ---- round the block: the model-maker's things ---------------------------------------------------------------------
    const maple = shop.paint("propMaple", rgb(1, 0.66, 0.32), { rough: 0.45, grain: 0.35, glow: 0.06 });
    const steel = shop.paint("steel", rgb(0.84, 0.86, 0.9), { rough: 0.3, metal: 0.5, glow: 0.04 });
    const blackInk = shop.paint("blackInk", rgb(0.08, 0.08, 0.09), { rough: 0.4, glow: 0 });

    // a steel rule stood on end against the near face at the crest, measuring it
    const RX = 20, RZ = -SZ - 0.16, RTOP = h(RX) + 3.2, RW = 2.4;
    shop.put(steel, box(RW, RTOP - MAT_Y, 0.22), at(RX, MAT_Y, RZ - 0.11));
    for (let y = MAT_Y + 1, k = 1; y < RTOP - 0.3; y++, k++) {
      const l = k % 10 === 0 ? 1.7 : k % 5 === 0 ? 1.2 : 0.7;
      shop.put(blackInk, box(l, 0.1, 0.03), at(RX - RW / 2 + l / 2, y - 0.05, RZ - 0.235));
    }
    for (const [y, n] of [[MAT_Y + 10, "10"], [MAT_Y + 20, "20"]] as const) {
      digitsWith((au, av, bu, bv, t) => strokeV(shop, blackInk, au, av, bu, bv, t, RZ - 0.22, -1), n, RX + 0.45, y, 0.8);
    }

    // the wedge the wire took off the ramp, a slice of it lying on the mat behind the block, crumbs round it
    const WX = -98, WZ = 46, WD = 16;
    const wedge: Pt[] = [[0, 0], [46, 0], [46, 10], [45.4, 10]];
    shop.put(foamSide, cutout(wedge, WD), at(WX, MAT_Y, WZ, -6 * DEG));
    const crumb = shop.paint("crumb", rgb(1, 0.9, 0.56), { rough: 0.7, glow: 0.1 });
    const crumbAt = (x: number, z: number, r: number) => shop.put(crumb, ballGeo(r, 7), at(x, MAT_Y + r * 0.7, z, 0, 1, 0.8, 1));
    for (let k = 0; k < 26; k++) crumbAt(WX + 8 + hash(k, 71) * 44, WZ - 10 - hash(k, 72) * 4, 0.25 + hash(k, 73) * 0.35);
    // crumbs along the foot of the block where the wire ran out
    for (let k = 0; k < 34; k++) {
      const side = k % 2 ? 1 : -1;
      crumbAt(-24 + hash(k, 74) * 64, side * (SZ + RIM + 0.8 + hash(k, 75) * 5), 0.22 + hash(k, 76) * 0.3);
    }

    // the hot-wire bow lying on the mat behind the right end: a maple frame, its wire, a walnut grip with a brass switch
    const BX = 82, BZ = 50, BW = 36, BA = 11;
    const dowel = (x: number, z: number, len: number, alongX: boolean, r: number, paint: Paint) => {
      const prof = new Profile([[0, r], [len, r]]);
      const m = alongX ? at(x - len / 2, MAT_Y + r, z, 0, 1, 1, 1, 0, -90 * DEG) : at(x, MAT_Y + r, z - len / 2, 0, 1, 1, 1, 90 * DEG, 0);
      shop.put(paint, turn(prof, 14, 1), m);
    };
    dowel(BX, BZ, BW, true, 0.8, maple);
    dowel(BX - BW / 2, BZ - BA / 2, BA, false, 0.7, maple);
    dowel(BX + BW / 2, BZ - BA / 2, BA, false, 0.7, maple);
    shop.put(steel, box(BW, 0.22, 0.22), at(BX, MAT_Y + 0.6, BZ - BA));
    for (const sx of [-1, 1]) shop.put(p.brass, turn(new Profile([[0, 0.9], [1.2, 0.9]]), 14, 1), at(BX + sx * BW / 2, MAT_Y, BZ - BA + 0.6));
    dowel(BX, BZ, 10, true, 1.15, p.walnut);
    shop.put(p.brass, box(1.6, 0.6, 1.2), at(BX + 2, MAT_Y + 2.1, BZ));

    // a cork sanding block with its paper, by the near right corner, a drift of dust beside it
    const cork = shop.paint("cork", rgb(0.72, 0.52, 0.32), { rough: 0.9, glow: 0.05 });
    const sandpaper = shop.paint("sandpaper", rgb(0.86, 0.74, 0.52), { rough: 1, texture: p.felt, tile: 1.5, glow: 0.05 });
    const SBX = 94, SBZ = -42, SBY = 22 * DEG;
    shop.put(sandpaper, box(9.4, 0.18, 5.2), at(SBX, MAT_Y, SBZ, SBY));
    shop.put(cork, box(8.6, 2.8, 4.4), at(SBX, MAT_Y + 0.18, SBZ, SBY));
    for (let k = 0; k < 14; k++) crumbAt(SBX - 10 + hash(k, 81) * 7, SBZ + 3 + hash(k, 82) * 5, 0.18 + hash(k, 83) * 0.2);

    // a hex pencil on the left margin, sharpened
    const PX = -86, PZ = -44, PY = -14 * DEG;
    const pencilAt = (along: number) => at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(0, 0, along)).multiply(at(PX, MAT_Y + 1.32, PZ, PY));
    shop.put(p.ochre, turn(new Profile([[0, 1.3], [30, 1.3]]), 6, 1), pencilAt(-18));
    shop.put(maple, turn(new Profile([[0, 1.15], [4.5, 0.32]]), 6, 1), pencilAt(12));
    shop.put(blackInk, turn(new Profile([[0, 0.34], [1.2, 0]]), 6, 1), pencilAt(16.5));
    shop.put(p.brass, turn(new Profile([[0, 1.36], [2.2, 1.36]]), 12, 1), pencilAt(-20.2));
    const eraser = shop.paint("eraser", rgb(0.95, 0.66, 0.7), { rough: 0.9, glow: 0.06 });
    shop.put(eraser, turn(new Profile([[0, 1.24], [2.2, 1.2], [2.6, 0.9]]), 12, 1), pencilAt(-22.8));

    // pots of paint at the back, for when the hill is flocked: grass green, earth and sky
    const pot = shop.paint("pot", rgb(0.96, 0.96, 0.94), { rough: 0.3, glow: 0.06 });
    const lidGreen = shop.paint("lidGreen", rgb(0.36, 0.74, 0.3), { rough: 0.35, glow: 0.07 });
    const lidTeal = shop.paint("lidTeal", rgb(0.2, 0.7, 0.66), { rough: 0.35, glow: 0.07 });
    const POTS: [number, number, number, number, Paint][] = [[8, 46, 5, 7.5, lidGreen], [21, 52, 4.4, 6.4, p.terracotta], [-6, 54, 4.6, 6.8, lidTeal], [34, 44, 3.8, 5.6, p.ochre]];
    POTS.forEach(([x, z, r, hh, lid], k) => paintPot(shop, pot, lid, x, MAT_Y, z, r, hh, k));

    // the backdrop's tall plywood back would shadow the far half: it casts none
    const meshes = shop.finish();
    const shadows = scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    for (const m of meshes) if (m.material?.name === "hillwood_plyEdge" || m.material?.name === "hillwood_maple") shadows?.removeShadowCaster(m, false);
    return undo;
  },
};
export default design;
