// Corridor, Turned wood: "the bookshelf gap". On the model-maker's desk the test rig is built from the reading pile: two square art books
// lie on stacks of hardbacks as the armies' pads, and between them a row of tall books stands on end, spines out, held by brass bookends.
// One book has been pulled from the middle of the row; the short paperback left in its place is the only way through, its page-tops level
// with the pads. The pile stands on the family's pale-mint cutting mat, far below, with a strip of masking tape, a pencil, a steel rule,
// a mug of tea, an open book left face-down and pots of paint round it.
// Layout (kept, map/tabs/corridor.ts): pads x 8..38 and -38..-8 by |z| <= 15, tops at 0; the wall |x| <= 8, |z| <= 26, top 7 m, its two
// halves box colliders at z 2..26 and -26..-2; the slot |x| <= 8, |z| <= 2 at pad level; everything else void.
import type { Scene, ShadowGenerator } from "@babylonjs/core";
import { DynamicTexture, Texture, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  workbench, Profile, type Geo, type HousePaints, type Paint, type Pt,
} from "../set";

// ---- the old builder's numbers -------------------------------------------------------------------------------------
const WALL_H = 7;
const PAD = { x0: 8, x1: 38, z0: -15, z1: 15 };
const WALL = { half: 8, len: 26, slot: 2 };

/** the desk far below: the drop off every pad edge */
const BENCH_Y = -16;
const MAT_T = 0.35;
/** the cutting mat's top on the desk, where the book stacks stand */
const MY = BENCH_Y + MAT_T;
/** the mat: x -MX..MX, z -MZ..MZ */
const MX = 96, MZ = 62;
const FRAME = 3;

// ---- textures ------------------------------------------------------------------------------------------------------

/** The mat's print (as simulation's): a 10 m tile ruled every metre, the 10 m lines heavier */
function gridTexture(scene: Scene, name: string): DynamicTexture {
  const S = 1024;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  const step = S / 10;
  ctx.fillStyle = "rgb(222,232,228)";
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) ctx.fillRect(Math.round((a + 0.5) * step) - 1, Math.round((b + 0.5) * step) - 1, 3, 3);
  for (let k = 0; k < 10; k++) {
    const major = k === 0, mid = k === 5;
    ctx.fillStyle = major ? "rgb(120,150,140)" : mid ? "rgb(165,190,180)" : "rgb(190,210,202)";
    const w = major ? 8 : mid ? 4 : 3;
    const p = Math.round(k * step) - Math.floor(w / 2);
    ctx.fillRect(p, 0, w, S);
    ctx.fillRect(0, p, S, w);
  }
  ctx.fillStyle = "rgb(120,150,140)";
  ctx.fillRect(S - 4, 0, 4, S);
  ctx.fillRect(0, S - 4, S, 4);
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 16;
  return tex;
}

/** Book cloth: a fine linen weave, light and calm (multiplies the cover paint) */
function linenTexture(scene: Scene, name: string): DynamicTexture {
  const S = 256;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#f4f4f4";
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < S; k += 2) {
    const a = 0.04 + hash(k, 401) * 0.05, b = 0.04 + hash(k, 402) * 0.05;
    ctx.fillStyle = `rgba(120,120,120,${a})`;
    ctx.fillRect(0, k, S, 1);
    ctx.fillStyle = `rgba(255,255,255,${b * 2})`;
    ctx.fillRect(k, 0, 1, S);
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 16;
  return tex;
}

/** Page edges: fine lines, along u (`rows`) or across it, a few heavier signature breaks */
function pagesTexture(scene: Scene, name: string, rows: boolean): DynamicTexture {
  const S = 256;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < S; k += 4) {
    const heavy = k % 64 === 0;
    ctx.fillStyle = heavy ? "rgba(150,130,100,0.55)" : `rgba(170,150,120,${0.18 + hash(k, 411) * 0.14})`;
    if (rows) ctx.fillRect(0, k, S, heavy ? 2 : 1);
    else ctx.fillRect(k, 0, heavy ? 2 : 1, S);
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 16;
  return tex;
}

// ---- mat helpers (as simulation's) -------------------------------------------------------------------------------

function roundRect(x0: number, x1: number, z0: number, z1: number, r: number, seg = 5): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cz, a0] of [[x1 - r, z0 + r, -90], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180]] as const) {
    for (let j = 0; j <= seg; j++) { const a = (a0 + (j / seg) * 90) * DEG; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  }
  return out;
}

/** A flat printed stroke from (ax, az) to (bx, bz), `w` wide, its foot at y */
function stroke(shop: SetShop, paint: Paint, ax: number, az: number, bx: number, bz: number, w: number, y: number): void {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  if (len < 1e-3) return;
  shop.put(paint, box(len, 0.012, w), at((ax + bx) / 2, y, (az + bz) / 2, Math.atan2(-dz, dx)));
}

const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd",
};
function digits(shop: SetShop, paint: Paint, text: string, x: number, z: number, h: number, y: number): void {
  const w = h * 0.5, gap = h * 0.28, t = h * 0.12;
  const total = text.length * w + (text.length - 1) * gap;
  [...text].forEach((ch, k) => {
    const x0 = x - total / 2 + k * (w + gap), x1 = x0 + w, zt = z + h / 2, zm = z, zb = z - h / 2;
    const seg: Record<string, [number, number, number, number]> = {
      a: [x0, zt, x1, zt], b: [x1, zt, x1, zm], c: [x1, zm, x1, zb], d: [x0, zb, x1, zb], e: [x0, zm, x0, zb], f: [x0, zt, x0, zm], g: [x0, zm, x1, zm],
    };
    for (const s of SEGS[ch] ?? "") { const [ax, az, bx, bz] = seg[s]; stroke(shop, paint, ax, az, bx, bz, t, y); }
  });
}

/** The mat: a pale-mint grid top on a thin three-layer slab, its top at y (not ground: nobody stands down here) */
function testMat(shop: SetShop, top: Paint, edge: Paint, core: Paint, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const outline = roundRect(x0, x1, z0, z1, 1.4);
  shop.put(top, cap(outline, y));
  const wall = (paint: Paint, a: number, b: number) => { const g = plyWall(outline, a, b, { ply: 99 }); delete g.c; shop.put(paint, g); };
  wall(edge, y, y - MAT_T * 0.36);
  wall(core, y - MAT_T * 0.36, y - MAT_T * 0.64);
  wall(edge, y - MAT_T * 0.64, y - MAT_T);
}

/** The mat's frame line, ruler ticks and numbers along its edges */
function matPrint(shop: SetShop, ink: Paint, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const yy = y + 0.012;
  const fx0 = x0 + FRAME, fx1 = x1 - FRAME, fz0 = z0 + FRAME, fz1 = z1 - FRAME;
  stroke(shop, ink, fx0, fz0, fx1, fz0, 0.22, yy); stroke(shop, ink, fx0, fz1, fx1, fz1, 0.22, yy);
  stroke(shop, ink, fx0, fz0, fx0, fz1, 0.22, yy); stroke(shop, ink, fx1, fz0, fx1, fz1, 0.22, yy);
  const tick = (k: number) => (k % 10 === 0 ? FRAME - 0.5 : k % 5 === 0 ? 1.4 : 0.7);
  for (let x = Math.ceil(fx0); x <= fx1; x++) {
    const l = tick(x - Math.ceil(fx0)), w = l > 1.5 ? 0.16 : 0.1;
    stroke(shop, ink, x, fz0, x, fz0 - l, w, yy); stroke(shop, ink, x, fz1, x, fz1 + l, w, yy);
  }
  for (let z = Math.ceil(fz0); z <= fz1; z++) {
    const l = tick(z - Math.ceil(fz0)), w = l > 1.5 ? 0.16 : 0.1;
    stroke(shop, ink, fx0, z, fx0 - l, z, w, yy); stroke(shop, ink, fx1, z, fx1 + l, z, w, yy);
  }
  for (let x = Math.ceil(fx0) + 10, n = 1; x < fx1 - 2; x += 10, n++) {
    digits(shop, ink, String(n), x, fz0 + 2.6, 2.2, yy);
    digits(shop, ink, String(n), x, fz1 - 2.6, 2.2, yy);
  }
}

/** Masking tape along x = x from z0 (torn end) to z1, `w` wide, lying on y */
function tapeLine(shop: SetShop, tape: Paint, x: number, z0: number, z1: number, w: number, y: number): void {
  const torn: Pt[] = [];
  for (let j = 0; j <= 8; j++) torn.push([x + w / 2 - (j / 8) * w, z0 + (j % 2 ? 0.28 : 0) + hash(j, 7) * 0.12]);
  const poly: Pt[] = [[x + w / 2, z1], [x - w / 2, z1], ...torn.slice().reverse()];
  shop.put(tape, cap(poly, y + 0.035));
  const g = plyWall(poly, y + 0.035, y, { ply: 99 });
  delete g.c;
  shop.put(tape, g);
}

/** A roll of masking tape on its side, axis along x, its foot at (x, y, z) */
function tapeRoll(shop: SetShop, tape: Paint, card: Paint, dark: Paint, x: number, y: number, z: number, r: number, w: number): void {
  const put = (paint: Paint, f: Profile) => shop.put(paint, turn(f, 28, 1), at(x + w / 2, y + r, z, 0, 1, 1, 1, 0, 90 * DEG));
  put(tape, new Profile([[0, r], [w, r]]));
  const core = r * 0.62;
  put(card, new Profile([[-0.04, core], [w + 0.04, core]]));
  put(dark, new Profile([[-0.08, core * 0.8], [w + 0.08, core * 0.8]]));
  for (const k of [0.72, 0.82, 0.92]) put(card, new Profile([[-0.015, r * k + 0.05], [w + 0.015, r * k + 0.05]]));
}

/** A screw-top paint pot (as simulation's) */
function paintPot(shop: SetShop, pot: Paint, lid: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  shop.put(pot, turn(new Profile([[0, r * 0.94], [h * 0.05, r], [h * 0.82, r], [h * 0.86, r * 0.9], [h * 0.9, r * 0.9]]), 22, 2), at(x, y, z, hash(seed, 1) * 6));
  shop.put(lid, turn(new Profile([[0, r * 1.04], [h * 0.26, r * 1.04], [h * 0.3, r * 0.98]]), 22, 1), at(x, y + h * 0.86, z));
  const a = hash(seed, 2) * Math.PI * 2;
  shop.put(lid, box(r * 0.3, h * 0.38, 0.12), at(x + Math.cos(a) * (r + 0.02), y + h * 0.5, z + Math.sin(a) * (r + 0.02), -a + Math.PI / 2));
  shop.put(lid, ballGeo(r * 0.16, 8), at(x + Math.cos(a) * (r + 0.02), y + h * 0.5, z + Math.sin(a) * (r + 0.02), 0, 1, 0.7, 0.4));
}

// ---- books -------------------------------------------------------------------------------------------------------

interface BookPaints { pagesFlat: Paint; pagesUp: Paint; foil: Paint }

/**
 * A hardback lying flat: covers top and bottom, the page block inset under them on three sides, the spine on the side `sp` (+1: +z, -1: -z).
 * `w` along x, `d` along z, `t` thick, its foot at (cx, y0, cz) turned by `yaw`. `pick`: the top cover is ground.
 */
function flatBook(shop: SetShop, bp: BookPaints, cover: Paint, label: Paint, cx: number, y0: number, cz: number, w: number, d: number, t: number,
  yaw: number, sp: number, pick = false): void {
  const c = 0.35, inset = 0.5;
  const place = at(cx, y0, cz, yaw);
  const put = (paint: Paint, g: Geo, x: number, y: number, z: number, p = false) => shop.put(paint, g, at(x, y, z).multiply(place), { pick: p });
  put(cover, box(w, c, d), 0, 0, 0);
  put(cover, box(w, c, d), 0, t - c, 0, pick);
  put(cover, box(w, t - c * 2, c), 0, c, sp * (d / 2 - c / 2));
  put(bp.pagesFlat, box(w - inset * 2, t - c * 2, d - c - inset), 0, c, sp * (inset - c) / 2);
  // the spine's foil bands near both ends and a title label between
  for (const e of [-1, 1]) put(bp.foil, box(0.3, (t - c * 2) * 0.8, 0.06), e * (w / 2 - 1.6), c + (t - c * 2) * 0.1, sp * (d / 2 + 0.02));
  put(label, box(w * 0.36, (t - c * 2) * 0.5, 0.06), 0, c + (t - c * 2) * 0.25, sp * (d / 2 + 0.02));
}

/**
 * A book standing on end in the wall's row: covers at za and zb, the spine at x = s * 8 (the side it faces), the page block between the covers
 * a little below their tops, foil bands and a label on the spine. Stands from yb to yt.
 */
function uprightBook(shop: SetShop, bp: BookPaints, cover: Paint, label: Paint, za: number, zb: number, yb: number, yt: number, s: number): void {
  const c = 0.6, H = WALL.half, h = yt - yb, w = zb - za, zc = (za + zb) / 2;
  shop.put(cover, box(H * 2, h, c), at(0, yb, za + c / 2));
  shop.put(cover, box(H * 2, h, c), at(0, yb, zb - c / 2));
  shop.put(cover, box(c, h, w - c * 2), at(s * (H - c / 2), yb, zc));
  // the page block: fore-edge 0.45 in from the row's face, its top 0.35 under the covers'
  const px0 = -s * (H - 0.45), px1 = s * (H - c), pw = Math.abs(px1 - px0), pcx = (px0 + px1) / 2;
  const pt = yt - 0.35;
  shop.put(bp.pagesUp, box(pw, pt - yb - 0.3, w - c * 2), at(pcx, yb + 0.3, zc));
  shop.put(bp.pagesFlat, cap([[pcx - pw / 2, za + c], [pcx + pw / 2, za + c], [pcx + pw / 2, zb - c], [pcx - pw / 2, zb - c]], pt + 0.03));
  // the spine's dressing
  const fx = s * (H + 0.03);
  for (const y of [yt - 1.15, yt - 0.65, yb + 0.9]) shop.put(bp.foil, box(0.08, 0.22, w - c * 2 - 0.2), at(fx, y, zc));
  shop.put(label, box(0.08, 2.1, Math.max(0.6, w - c * 2 - 0.9)), at(fx, yt - 4.1, zc));
  shop.put(bp.foil, box(0.1, 0.12, Math.max(0.4, w - c * 2 - 1.5)), at(s * (H + 0.06), yt - 3.2, zc));
}

/** Cuts z0..z1 into book widths, the last one taking the rest */
function shelf(z0: number, z1: number, seed: number): [number, number][] {
  const out: [number, number][] = [];
  let z = z0, k = 0;
  while (z1 - z > 1e-3) {
    let w = 2.3 + hash(seed + k, 5) * 2.1;
    if (z1 - (z + w) < 1.9) w = z1 - z;
    out.push([z, z + w]);
    z += w; k++;
  }
  return out;
}

// ---- the design --------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene }) {
    const shop = new SetShop(scene, "corwood");
    const p: HousePaints = housePaints(shop);
    const undo = room(shop, { ...WORKSHOP_DAY, haze: 7 });

    const painting = paintBackdrop(scene, "corwood_backdropTex", {
      skyTop: "#4ea8ec", skyLow: "#dff3ff", cloud: "#ffffff", clouds: 8, hills: ["#cfe9f6", "#b9dcec"],
    });
    backdrop(shop, p, painting, { cz: -4, radius: 132, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 40 });
    workbench(shop, p, BENCH_Y);

    // ---- the cutting mat on the desk, far below the pads ------------------------------------------------------------
    const grid = gridTexture(scene, "corwood_gridTex");
    const matTop = shop.paint("matTop", rgb(0.5, 0.84, 0.64), { rough: 0.75, texture: grid, tile: 10, glow: 0.1 });
    const matEdge = shop.paint("matEdge", rgb(0.18, 0.5, 0.36), { rough: 0.7, glow: 0.06 });
    const matCore = shop.paint("matCore", rgb(0.96, 0.95, 0.9), { rough: 0.7, glow: 0.06 });
    const ink = shop.paint("matInk", rgb(0.1, 0.34, 0.26), { rough: 0.7, glow: 0.04 });
    testMat(shop, matTop, matEdge, matCore, -MX, MX, -MZ, MZ, MY);
    matPrint(shop, ink, -MX, MX, -MZ, MZ, MY);

    // ---- paints for the books -----------------------------------------------------------------------------------
    const linen = linenTexture(scene, "corwood_linenTex");
    const cloth = (name: string, c: [number, number, number], glow = 0.07) => shop.paint(name, rgb(...c), { rough: 0.7, texture: linen, tile: 3, glow });
    const bp: BookPaints = {
      pagesFlat: shop.paint("pagesFlat", rgb(0.95, 0.89, 0.74), { rough: 0.8, texture: pagesTexture(scene, "corwood_pagesH", true), tile: 2.4, glow: 0.08 }),
      pagesUp: shop.paint("pagesUp", rgb(0.95, 0.89, 0.74), { rough: 0.8, texture: pagesTexture(scene, "corwood_pagesV", false), tile: 2.4, glow: 0.08 }),
      foil: shop.paint("foil", rgb(0.95, 0.7, 0.24), { rough: 0.25, metal: 0.55, glow: 0.08 }),
    };
    // the pads' covers: pale and calm so both armies read on them
    const padRight = cloth("padButter", [1, 0.89, 0.68], 0.1);
    const padLeft = cloth("padIvory", [0.96, 0.93, 0.8], 0.1);
    for (const q of [padRight, padLeft]) q.mat.roughness = 0.85;
    // the shelf's cloths: lively, never the teams' red or blue
    const covers = [
      cloth("bottle", [0.14, 0.46, 0.3]), cloth("mustard", [0.9, 0.66, 0.16]), cloth("plumCloth", [0.46, 0.22, 0.42]),
      cloth("tan", [0.7, 0.44, 0.22]), cloth("olive", [0.52, 0.56, 0.16]), cloth("pumpkin", [0.96, 0.58, 0.14]),
      cloth("charcoal", [0.2, 0.21, 0.23], 0.04), cloth("mint", [0.5, 0.82, 0.62]), cloth("ivory", [0.94, 0.9, 0.78]),
    ];
    const labelCream = shop.paint("labelCream", rgb(0.97, 0.94, 0.84), { rough: 0.5, glow: 0.08 });
    const labelDark = shop.paint("labelDark", rgb(0.12, 0.1, 0.1), { rough: 0.4, glow: 0.02 });
    const labelFor = (k: number) => (k === 1 || k === 5 || k === 7 || k === 8 ? labelDark : labelCream);

    // ---- the pads: an art book on a stack of hardbacks each side ----------------------------------------------------
    const padCX = (PAD.x0 + PAD.x1) / 2, padW = PAD.x1 - PAD.x0, padD = PAD.z1 - PAD.z0;
    for (const side of [-1, 1]) {
      const cx = side * padCX;
      flatBook(shop, bp, side > 0 ? padRight : padLeft, labelDark, cx, -4, 0, padW, padD, 4, 0, -1, true);
      flatBook(shop, bp, covers[side > 0 ? 0 : 2], labelCream, cx, -9.2, side * 0.2, 28, 27.4, 5.2, side * 3.5 * DEG, side > 0 ? 1 : -1);
      flatBook(shop, bp, covers[side > 0 ? 3 : 4], labelCream, cx, MY, -side * 0.3, 27, 26.5, -9.2 - MY, -side * 2.5 * DEG, side > 0 ? -1 : 1);
      // a gold-foil frame tooled round the art book's cover, well inside the pad's edge
      const f0 = PAD.x0 + 1.6, f1 = PAD.x1 - 1.6, g0 = PAD.z0 + 1.6, g1 = PAD.z1 - 1.6;
      const X = (x: number) => side * x;
      stroke(shop, bp.foil, X(f0), g0, X(f1), g0, 0.2, 0);
      stroke(shop, bp.foil, X(f0), g1, X(f1), g1, 0.2, 0);
      stroke(shop, bp.foil, X(f0), g0, X(f0), g1, 0.2, 0);
      stroke(shop, bp.foil, X(f1), g0, X(f1), g1, 0.2, 0);
      // quarter binding: coloured cloth corners and a band inlaid outside the frame, so each book is its own without tinting the field
      const trim = covers[side > 0 ? 0 : 2], k = 4.6, lie = 0.014;
      for (const [x, z, sx, sz] of [[PAD.x1, PAD.z0, -1, 1], [PAD.x1, PAD.z1, -1, -1]] as const) {
        const tri: Pt[] = [[X(x), z], [X(x + sx * k), z], [X(x), z + sz * k]];
        shop.put(trim, cap(tri, lie));
        stroke(shop, bp.foil, X(x + sx * (k + 0.2)), z, X(x), z + sz * (k + 0.2), 0.16, lie);
      }
      for (const z of [PAD.z0 + 0.8, PAD.z1 - 0.8]) stroke(shop, trim, X(PAD.x0 + 0.4), z, X(PAD.x1 - k), z, 0.55, 0);
      stroke(shop, trim, X(PAD.x1 - 0.8), PAD.z0 + k, X(PAD.x1 - 0.8), PAD.z1 - k, 0.55, 0);
    }

    // ---- the wall: a row of books on end, spines out, one pulled from the middle ------------------------------------
    let n = 0;
    for (const s of [-1, 1]) {
      const z0 = s > 0 ? WALL.slot : -WALL.len, z1 = s > 0 ? WALL.len : -WALL.slot;
      for (const [za, zb] of shelf(z0, z1, s > 0 ? 10 : 30)) {
        const k = Math.floor(hash(n, 21) * covers.length);
        // the near half stays at the wall's height so the fight in the gap shows; the far half's tops wander a little higher
        const yt = WALL_H - 0.3 + hash(n, 22) * (s > 0 ? 0.9 : 0.45);
        const face = hash(n, 23) > 0.5 ? 1 : -1;
        uprightBook(shop, bp, covers[k], labelFor(k), za, zb, MY, yt, face);
        n++;
      }
    }
    // the short paperback left in the gap: its page-tops are the slot floor, level with the pads
    const paper = shop.paint("paperback", rgb(0.98, 0.5, 0.2), { rough: 0.4, glow: 0.08 });
    // its page edges sprayed lemon, so the gap shows from above as a bright strip between the dark book ends
    const spray = shop.paint("sprayEdge", rgb(1, 0.93, 0.7), { rough: 0.6, texture: pagesTexture(scene, "corwood_pagesS", true), tile: 2.4, glow: 0.12 });
    shop.put(spray, box(WALL.half * 2, -MY, WALL.slot * 2 - 0.5), at(0, MY, 0), { pick: true });
    for (const e of [-1, 1]) shop.put(paper, box(WALL.half * 2, -MY, 0.25), at(0, MY, e * (WALL.slot - 0.125)), { pick: true });

    // ribbon bookmarks hanging out of two books over the drop
    const ribbon = shop.paint("ribbon", rgb(0.86, 0.66, 0.2), { rough: 0.3, glow: 0.1 });
    for (const [z, s, len] of [[19.4, -1, 15], [-21.2, 1, 12]] as const) {
      shop.put(ribbon, box(1.8, 0.05, 0.7), at(s * (WALL.half - 0.9), WALL_H - 0.2, z));
      shop.put(ribbon, box(0.06, len, 0.7), at(s * (WALL.half + 0.04), WALL_H - 0.2 - len, z));
      const tail: Pt[] = [[-0.35, 0], [0.35, 0], [0.35, -0.9], [0, -0.45], [-0.35, -0.9]];
      shop.put(ribbon, cutout(tail, 0.06), at(s * (WALL.half + 0.04), WALL_H - 0.2 - len, z, 90 * DEG));
    }

    // the near end book's front cover: a cream title plate with a foil rule and emblem
    shop.put(labelCream, box(10, 6, 0.08), at(0, -2.6, -WALL.len - 0.04));
    for (const y of [-2.0, 2.8]) shop.put(bp.foil, box(8.6, 0.18, 0.1), at(0, y, -WALL.len - 0.09));
    shop.put(bp.foil, turn(new Profile([[0, 1.2], [0.12, 1.2]]), 20, 1), at(0, 0.4, -WALL.len - 0.1, 0, 1, 1, 1, -90 * DEG));
    shop.put(labelCream, box(10, 6, 0.08), at(0, -2.6, WALL.len + 0.04));

    // brass bookends holding the row at both ends
    const brass = shop.paint("bookendBrass", rgb(0.92, 0.66, 0.24), { rough: 0.22, metal: 0.6, glow: 0.07 });
    const endOutline: Pt[] = [[-6.5, 0], [6.5, 0], [6.5, 5]];
    for (let j = 1; j < 14; j++) { const a = (j / 14) * Math.PI; endOutline.push([Math.cos(a) * 6.5, 5 + Math.sin(a) * 6.5]); }
    endOutline.push([-6.5, 5]);
    for (const s of [-1, 1]) {
      const zf = s * (WALL.len + 0.45);
      shop.put(brass, cutout(endOutline, 0.8), at(0, MY, zf));
      shop.put(brass, box(13, 0.4, 7), at(0, MY, s * (WALL.len + 0.85 + 3.5)));
      // a turned knob on the plate's face
      shop.put(brass, ballGeo(1.3, 14), at(0, MY + 6.5, s * (WALL.len + 0.9), 0, 1, 1, 0.6));
    }

    // ---- round the stacks on the desk: the model-maker's things -------------------------------------------------------
    const maple = shop.paint("propMaple", rgb(1, 0.66, 0.32), { rough: 0.45, grain: 0.35, glow: 0.06 });
    const steel = shop.paint("steel", rgb(0.84, 0.86, 0.9), { rough: 0.3, metal: 0.5, glow: 0.04 });
    const blackInk = shop.paint("blackInk", rgb(0.08, 0.08, 0.09), { rough: 0.4, glow: 0 });

    // the masking-tape divide on the mat, pulled off its roll in front of the near bookend
    const tape = shop.paint("tape", rgb(0.97, 0.86, 0.52), { rough: 0.9, glow: 0.1 });
    const card = shop.paint("card", rgb(0.62, 0.44, 0.26), { rough: 0.9, glow: 0.04 });
    const hole = shop.paint("hole", rgb(0.18, 0.12, 0.08), { rough: 0.9, glow: 0 });
    tapeLine(shop, tape, 0, WALL.len + 9, 52, 1.2, MY);
    tapeRoll(shop, tape, card, hole, 0, MY, 52, 4.6, 1.2);

    // a steel rule along the mat's near edge
    const RZ = -MZ - 5;
    shop.put(steel, box(176, 0.22, 4.2), at(-2, BENCH_Y, RZ));
    for (let x = -88, k = 0; x <= 84; x++, k++) {
      const l = k % 10 === 0 ? 2.2 : k % 5 === 0 ? 1.5 : 0.9;
      shop.put(blackInk, box(0.12, 0.02, l), at(x, BENCH_Y + 0.22, RZ + 2.1 - l / 2));
    }
    for (let x = -88, m = 0; x <= 84; x += 10, m++) digits(shop, blackInk, String(m), x + 0.1, RZ - 0.6, 1.3, BENCH_Y + 0.222);

    // a hex pencil lying on the mat by the right stack
    const px = 70, pz = 4, pyaw = 74 * DEG;
    const pencil = (along: number) => at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(0, 0, along)).multiply(at(px, MY + 1.3, pz, pyaw));
    shop.put(p.ochre, turn(new Profile([[0, 1.3], [30, 1.3]]), 6, 1), pencil(-18));
    shop.put(maple, turn(new Profile([[0, 1.15], [4.5, 0.32]]), 6, 1), pencil(12));
    shop.put(blackInk, turn(new Profile([[0, 0.34], [1.2, 0]]), 6, 1), pencil(16.5));
    shop.put(p.brass, turn(new Profile([[0, 1.36], [2.2, 1.36]]), 12, 1), pencil(-20.2));
    const eraser = shop.paint("eraser", rgb(0.95, 0.66, 0.7), { rough: 0.9, glow: 0.06 });
    shop.put(eraser, turn(new Profile([[0, 1.24], [2.2, 1.2], [2.6, 0.9]]), 12, 1), pencil(-22.8));

    // the book that was pulled from the row, left open face-down on the mat at the left
    {
      const place = at(-64, MY, 16, -18 * DEG);
      const half = 11, len = 20, a = 28 * DEG, th = 1.6;
      const ridge = half * Math.sin(a) + th;
      const cov = covers[6];
      for (const e of [-1, 1]) {
        // each half leans down from the spine ridge to the mat, cover up, pages under
        const m = (yoff: number) => at(0, yoff, 0)
          .multiply(at(e * (half / 2) * Math.cos(a), ridge - (half / 2) * Math.sin(a), 0, 0, 1, 1, 1, 0, -e * a)).multiply(place);
        shop.put(cov, box(half, 0.3, len), m(0));
        shop.put(bp.pagesFlat, box(half - 0.4, th, len - 0.8), m(-th));
        shop.put(p.brass, box(0.3, 0.06, len - 3), at(e * (half / 2 - 1.2), 0.3, 0).multiply(at(e * (half / 2) * Math.cos(a), ridge - (half / 2) * Math.sin(a), 0, 0, 1, 1, 1, 0, -e * a)).multiply(place));
      }
      shop.put(cov, turn(new Profile([[-len / 2, 0.6], [len / 2, 0.6]]), 12, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(0, ridge, 0)).multiply(place));
    }

    // a mug of tea on the right, steam-free and steady
    const mug = shop.paint("mug", rgb(0.98, 0.97, 0.94), { rough: 0.2, glow: 0.08 });
    const tea = shop.paint("tea", rgb(0.5, 0.27, 0.1), { rough: 0.1, glow: 0.05 });
    const mx = 64, mz = 34, mr = 5, mh = 10;
    shop.put(mug, turn(new Profile([[0, mr * 0.92], [0.3, mr], [mh, mr * 1.02], [mh, mr * 0.9], [0.8, mr * 0.88]]), 26, 1), at(mx, MY, mz));
    shop.put(tea, cap(Array.from({ length: 24 }, (_, j): Pt => [mx + Math.cos((j / 24) * Math.PI * 2) * mr * 0.9, mz + Math.sin((j / 24) * Math.PI * 2) * mr * 0.9]), MY + mh - 1.4));
    shop.put(mug, tube([new Vector3(mx + mr * 0.9, MY + mh - 2.2, mz), new Vector3(mx + mr + 3, MY + mh - 2.8, mz), new Vector3(mx + mr + 3.2, MY + 4, mz), new Vector3(mx + mr * 0.9, MY + 2.6, mz)], () => 0.75, 10, 14));

    // pots of paint at the back right, lids in chalk colours
    const pot = shop.paint("pot", rgb(0.96, 0.96, 0.94), { rough: 0.3, glow: 0.06 });
    const lids = [p.ochre, p.sage, p.plum, p.leafLight, p.terracotta];
    const POTS: [number, number, number, number][] = [[52, 52, 5.5, 8], [66, 50, 4.6, 6.6], [60, 62, 5, 7.6], [78, 56, 4.2, 6]];
    POTS.forEach(([x, z, r, h], k) => paintPot(shop, pot, lids[k % lids.length], x, MY, z, r, h, k));

    // a small stack of three slim books lying by the left stack's far corner
    flatBook(shop, bp, covers[7], labelDark, -60, MY, 44, 18, 13, 1.6, 12 * DEG, -1);
    flatBook(shop, bp, covers[1], labelDark, -59, MY + 1.6, 43.5, 16, 12, 1.4, 3 * DEG, -1);
    flatBook(shop, bp, covers[5], labelDark, -60.5, MY + 3.0, 44.2, 15, 11, 1.2, 17 * DEG, -1);

    // the backdrop's tall plywood back would throw a long shadow over the set: it casts none
    const meshes = shop.finish();
    const shadows = scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    for (const m of meshes) if (m.material?.name === "corwood_plyEdge" || m.material?.name === "corwood_maple") shadows?.removeShadowCaster(m, false);
    return undo;
  },
};
export default design;
