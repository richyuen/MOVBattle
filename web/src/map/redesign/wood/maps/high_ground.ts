// High Ground, Turned wood: "the clipboard climb". On the model-maker's mint cutting mat a caramel leather desk blotter lies on a drawing
// board propped up on cotton reels; at its far end stands a tall sage parts cabinet, every sheer face a wall of little coloured drawers with
// brass pulls and card labels, and a clipboard of squared paper is leant against its front edge as the ramp up. On the cabinet's top two
// small drawer units stand either side of a gap with a third jammed across it as the lintel, and two rubber doorstop wedges climb up their
// backs. A steel tape measure has been run up the near face to check the height; a spirit level and spare reels lie on the mat.
// Layout (kept, map/tabs/high_ground.ts): one sheet x -60..48 by |z| <= 22: flat at 0 to x -24, a straight ramp to 12 at x 10, the
// platform at 12 to x 48; gate walls x 28..36, 5 < |z| < 20, tops at 19; wall ramps |z| 8..17 from 19 at x 36 down to 12 at x 48; the gate
// block x 27..37, |z| <= 5.5, 16.5..23.5 with its crown to 24 (units inside the gate opening are drawn on it). Everything off the sheet void.
import type { Scene, ShadowGenerator } from "@babylonjs/core";
import { DynamicTexture, Matrix, Texture } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import {
  DEG, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  workbench, Profile, type HousePaints, type Paint, type Pt,
} from "../set";

/** the sheet (walkable) */
const SX0 = -60, SX1 = 48, SZ = 22;
/** the ramp: foot, top, rise */
const RF = -24, RT = 10, RH = 12;
/** the gate walls, the wall ramps, the gate block (from map/tabs/high_ground.ts) */
const GX0 = 28, GX1 = 36, GATE = 5, SIDE = 20, WALL_H = 7;
const WR = { z0: 8, z1: 17, x0: 36, x1: 48 };
const BLOCK = { x0: 27, x1: 37, z: 5.5, under: 4.5, top: 11.5, crown: 0.5 };
/** the mat's top, the bench under it */
const MAT_T = 0.35;
const MAT_Y = -10;
const BENCH_Y = MAT_Y - MAT_T;
/** the mat: x MX0..MX1, z -MZ..MZ */
const MX0 = -106, MX1 = 98, MZ = 64;
/** the blotter (top at 0) and the drawing board under it */
const BLOT_T = 0.3;
const BOARD_Y = -BLOT_T, BOARD_B = -1.7;

/** The mat's print: a 10 m tile ruled every metre, the 10 m lines a little heavier (multiplies the mat paint) */
function gridTexture(scene: Scene, name: string, faint: boolean): DynamicTexture {
  const S = 1024;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  const step = S / 10;
  for (let k = 0; k < 10; k++) {
    const major = k === 0, mid = k === 5;
    ctx.fillStyle = faint
      ? (major ? "rgb(200,204,200)" : mid ? "rgb(214,218,214)" : "rgb(228,231,227)")
      : (major ? "rgb(130,160,150)" : mid ? "rgb(170,195,185)" : "rgb(195,214,206)");
    const w = major ? 8 : mid ? 4 : 3;
    const p = Math.round(k * step) - Math.floor(w / 2);
    ctx.fillRect(p, 0, w, S);
    ctx.fillRect(0, p, S, w);
  }
  ctx.fillStyle = faint ? "rgb(200,204,200)" : "rgb(130,160,150)";
  ctx.fillRect(S - 4, 0, 4, S);
  ctx.fillRect(0, S - 4, S, 4);
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 16;
  return tex;
}

/** A flat printed stroke from (ax, az) to (bx, bz), `w` wide, at y; `m` carries it onto a tilted surface */
function stroke(shop: SetShop, paint: Paint, ax: number, az: number, bx: number, bz: number, w: number, y: number, m?: Matrix): void {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  if (len < 1e-3) return;
  const local = at((ax + bx) / 2, y, (az + bz) / 2, Math.atan2(-dz, dx));
  shop.put(paint, box(len, 0.012, w), m ? local.multiply(m) : local);
}

/** Seven-segment digits drawn flat, read from the near side (-z) */
const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd",
};
function digits(draw: (ax: number, az: number, bx: number, bz: number, t: number) => void, text: string, x: number, z: number, h: number): void {
  const w = h * 0.5, gap = h * 0.28, t = h * 0.12;
  const total = text.length * w + (text.length - 1) * gap;
  [...text].forEach((ch, k) => {
    const x0 = x - total / 2 + k * (w + gap), x1 = x0 + w, zt = z + h / 2, zm = z, zb = z - h / 2;
    const seg: Record<string, [number, number, number, number]> = {
      a: [x0, zt, x1, zt], b: [x1, zt, x1, zm], c: [x1, zm, x1, zb], d: [x0, zb, x1, zb], e: [x0, zm, x0, zb], f: [x0, zt, x0, zm], g: [x0, zm, x1, zm],
    };
    for (const s of SEGS[ch] ?? "") { const [a, b, c, d] = seg[s]; draw(a, b, c, d, t); }
  });
}

/** The mat: a square-cornered mint grid top on a three-layer slab */
function testMat(shop: SetShop, top: Paint, edge: Paint, core: Paint, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const outline: Pt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  shop.put(top, cap(outline, y));
  const wall = (paint: Paint, a: number, b: number) => { const g = plyWall(outline, a, b, { ply: 99 }); delete g.c; shop.put(paint, g); };
  wall(edge, y, y - MAT_T * 0.36);
  wall(core, y - MAT_T * 0.36, y - MAT_T * 0.64);
  wall(edge, y - MAT_T * 0.64, y - MAT_T);
}

/** The mat's frame line and metre ticks round its margin, the numbers every 10 m */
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
  const flat = (au: number, av: number, bu: number, bv: number, t: number) => stroke(shop, ink, au, av, bu, bv, t, py);
  for (let x = Math.ceil(fx0) + 10, n = 1; x < fx1 - 2; x += 10, n++) {
    digits(flat, String(n), x, fz0 + 2.6, 2.2);
    digits(flat, String(n), x, fz1 - 2.6, 2.2);
  }
}

/** A disc outline as a polygon, for flat caps */
function ringPts(r: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return out;
}

/** A plain-sided slab over an outline (x, z) from `bottom` to `top`: walls, a top (pickable when `pick`), an underside */
function slab(shop: SetShop, side: Paint, top: Paint, outline: Pt[], y0: number, y1: number, pick: boolean, under = false): void {
  const g = plyWall(outline, y1, y0, { ply: 99 });
  delete g.c;
  shop.put(side, g);
  shop.put(top, cap(outline, y1), undefined, { pick });
  if (under) shop.put(side, cap(outline, y0, true));
}

const rect = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/**
 * A wall of little drawers on one upright face of a cabinet: the face lies in the plane `axis` = `pos` and looks toward `out` (+1 / -1)
 * along that axis; the drawers fill u0..u1 (along the face) by y0..y1 in rows x cols. Each drawer is a coloured front a little proud,
 * a brass label frame holding a cream card, and a round brass pull.
 */
interface DrawerWall { axis: "x" | "z"; pos: number; out: number; u0: number; u1: number; y0: number; y1: number; rows: number; cols: number; seed: number }
interface DrawerPaints { fronts: Paint[]; card: Paint; brass: Paint; shade: Paint }
function drawers(shop: SetShop, dp: DrawerPaints, f: DrawerWall): void {
  const cw = (f.u1 - f.u0) / f.cols, ch = (f.y1 - f.y0) / f.rows, gap = Math.min(cw, ch) * 0.1;
  const place = (paint: Paint, u: number, y: number, n: number, w: number, h: number, d: number) => {
    const g = f.axis === "z" ? box(w, h, d) : box(d, h, w);
    shop.put(paint, g, f.axis === "z" ? at(u, y, f.pos + f.out * n) : at(f.pos + f.out * n, y, u));
  };
  // the dark recess behind the drawers, so the gaps between them read as shadow
  place(dp.shade, (f.u0 + f.u1) / 2, f.y0, 0.02, f.u1 - f.u0, f.y1 - f.y0, 0.04);
  const FD = 0.26;
  for (let r = 0; r < f.rows; r++) for (let c = 0; c < f.cols; c++) {
    const u = f.u0 + (c + 0.5) * cw, y = f.y0 + r * ch + gap / 2, w = cw - gap, h = ch - gap;
    const k = Math.floor(hash(f.seed + r * 17 + c * 5, 11) * dp.fronts.length);
    place(dp.fronts[k], u, y, FD / 2, w, h, FD);
    const lw = Math.min(w * 0.46, 2.2), lh = Math.min(h * 0.26, 0.6);
    place(dp.brass, u, y + h * 0.56, FD + 0.03, lw, lh, 0.06);
    place(dp.card, u, y + h * 0.56 + lh * 0.14, FD + 0.05, lw * 0.84, lh * 0.72, 0.06);
    const pr = Math.min(w, h) * 0.12;
    const m = f.axis === "z" ? at(u, y + h * 0.3, f.pos + f.out * (FD + pr * 0.25), 0, 1, 1, 0.55) : at(f.pos + f.out * (FD + pr * 0.25), y + h * 0.3, u, 0, 0.55, 1, 1);
    shop.put(dp.brass, ballGeo(pr, 8), m);
  }
}

/** A cotton reel standing on its end: maple flanges, a barrel wound with thread, its foot at y, `h` tall */
function reel(shop: SetShop, wood: Paint, thread: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  const fl = h * 0.1;
  shop.put(wood, turn(new Profile([[0, r * 0.96], [fl * 0.2, r], [fl * 0.8, r], [fl, r * 0.9], [fl * 1.05, r * 0.6], [h - fl * 1.05, r * 0.6], [h - fl, r * 0.9], [h - fl * 0.8, r], [h - fl * 0.2, r], [h, r * 0.96]]), 24, 2), at(x, y, z, hash(seed, 1) * 6));
  shop.put(thread, turn(new Profile([[fl * 1.05, r * 0.8], [fl * 1.3, r * 0.86], [h - fl * 1.3, r * 0.86], [h - fl * 1.05, r * 0.8]]), 24, 2), at(x, y, z));
  // a few wound ridges catching the light
  for (let k = 1; k < 6; k++) {
    const yy = fl * 1.3 + ((h - fl * 2.6) * k) / 6;
    shop.put(thread, turn(new Profile([[yy - 0.06, r * 0.86], [yy, r * 0.885], [yy + 0.06, r * 0.86]]), 24, 1), at(x, y, z));
  }
}

const design: MapDesign = {
  build({ scene, height }) {
    const shop = new SetShop(scene, "highgroundwood");
    const p: HousePaints = housePaints(shop);
    const undo = room(shop, { ...WORKSHOP_DAY, haze: 7 });
    // the layout's levels, read from it
    const LOW = height(-40, 0), PLAT = height(20, 0), WALL = height(32, 12), CROWN = height(32, 0);
    const rampY = (x: number) => height(x, 0);
    const wrY = (x: number) => height(x, 12.5);

    const painting = paintBackdrop(scene, "highgroundwood_backdropTex", {
      skyTop: "#3f9fea", skyLow: "#dcf2ff", cloud: "#ffffff", clouds: 8, hills: ["#cde8f6", "#bfe3d6"],
    });
    backdrop(shop, p, painting, { cx: -4, cz: -4, radius: 134, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 44 });
    workbench(shop, p, BENCH_Y);

    // ---- the cutting mat on the bench --------------------------------------------------------------------------------
    const grid = gridTexture(scene, "highgroundwood_gridTex", false);
    const matTop = shop.paint("matTop", rgb(0.5, 0.84, 0.64), { rough: 0.75, texture: grid, tile: 10, glow: 0.1 });
    const matEdge = shop.paint("matEdge", rgb(0.18, 0.5, 0.36), { rough: 0.7, glow: 0.06 });
    const matCore = shop.paint("matCore", rgb(0.96, 0.95, 0.9), { rough: 0.7, glow: 0.06 });
    const ink = shop.paint("matInk", rgb(0.1, 0.34, 0.26), { rough: 0.7, glow: 0.04 });
    testMat(shop, matTop, matEdge, matCore, MX0, MX1, -MZ, MZ, MAT_Y);
    matPrint(shop, ink, MAT_Y);

    // ---- the drawing board on its cotton reels -----------------------------------------------------------------------
    const sheetOutline = rect(SX0, SX1, -SZ, SZ);
    shop.put(p.ply, plyWall(sheetOutline, BOARD_Y, BOARD_B, { ply: 0.34 }));
    shop.put(p.ply, cap(sheetOutline, BOARD_B, true));
    const wood = shop.paint("reelWood", rgb(1, 0.72, 0.4), { rough: 0.45, grain: 0.3, glow: 0.06 });
    const threads = [
      shop.paint("threadSun", rgb(1, 0.78, 0.12), { rough: 0.8, glow: 0.1 }),
      shop.paint("threadLime", rgb(0.6, 0.86, 0.2), { rough: 0.8, glow: 0.1 }),
      shop.paint("threadTangerine", rgb(1, 0.52, 0.12), { rough: 0.8, glow: 0.1 }),
      shop.paint("threadLilac", rgb(0.7, 0.52, 0.92), { rough: 0.8, glow: 0.1 }),
      shop.paint("threadPink", rgb(1, 0.6, 0.78), { rough: 0.8, glow: 0.1 }),
    ];
    const REELS: [number, number][] = [[-52, -14], [-52, 14], [-24, -15], [-24, 15], [4, -14], [4, 14], [28, -14], [28, 14], [42, 0]];
    const reelH = BOARD_B - MAT_Y;
    REELS.forEach(([x, z], k) => reel(shop, wood, threads[k % threads.length], x, MAT_Y, z, 3.6, reelH, k));

    // ---- the leather desk blotter: the low ground ---------------------------------------------------------------------
    const leather = shop.paint("blotter", rgb(0.74, 0.5, 0.3), { rough: 0.6, texture: p.felt, tile: 6, glow: 0.07 });
    const leatherEdge = shop.paint("blotterEdge", rgb(0.42, 0.24, 0.12), { rough: 0.5, glow: 0.05 });
    const gilt = shop.paint("gilt", rgb(0.95, 0.74, 0.32), { rough: 0.3, metal: 0.3, glow: 0.08 });
    slab(shop, leatherEdge, leather, sheetOutline, BOARD_Y, LOW, true);
    // dark leather corner pockets at the two open corners, a gilt tooled line round the blotter's open end
    const cornerY = LOW + 0.02, CL = 9;
    for (const sz of [-1, 1]) {
      const tri: Pt[] = sz < 0 ? [[SX0, -SZ], [SX0 + CL, -SZ], [SX0, -SZ + CL]] : [[SX0, SZ], [SX0, SZ - CL], [SX0 + CL, SZ]];
      shop.put(leatherEdge, cap(tri, cornerY), undefined, { pick: true });
      stroke(shop, gilt, SX0 + CL - 0.4, sz * (SZ - 0.15), SX0 + 0.15, sz * (SZ - CL + 0.4), 0.2, cornerY + 0.004);
    }
    const GI = 2.2, gy = LOW + 0.014;
    stroke(shop, gilt, SX0 + GI, -SZ + GI, RF - 1, -SZ + GI, 0.16, gy);
    stroke(shop, gilt, SX0 + GI, SZ - GI, RF - 1, SZ - GI, 0.16, gy);
    stroke(shop, gilt, SX0 + GI, -SZ + GI, SX0 + GI, SZ - GI, 0.16, gy);

    // ---- the parts cabinet: the high platform -------------------------------------------------------------------------
    const carcass = shop.paint("carcass", rgb(0.44, 0.6, 0.5), { rough: 0.35, texture: p.grain, tile: 6, glow: 0.07 });
    const cabTop = shop.paint("cabinetTop", rgb(0.6, 0.72, 0.6), { rough: 0.4, texture: p.felt, tile: 6, glow: 0.08 });
    const shade = shop.paint("drawerShade", rgb(0.14, 0.18, 0.16), { rough: 0.8, glow: 0 });
    const dp: DrawerPaints = {
      fronts: [
        shop.paint("drawerSun", rgb(1, 0.8, 0.22), { rough: 0.3, glow: 0.08 }),
        shop.paint("drawerCream", rgb(0.97, 0.92, 0.78), { rough: 0.3, glow: 0.08 }),
        shop.paint("drawerTangerine", rgb(1, 0.6, 0.22), { rough: 0.3, glow: 0.08 }),
        shop.paint("drawerLime", rgb(0.66, 0.86, 0.3), { rough: 0.3, glow: 0.08 }),
        shop.paint("drawerLilac", rgb(0.74, 0.62, 0.92), { rough: 0.3, glow: 0.08 }),
      ],
      card: shop.paint("card", rgb(0.99, 0.97, 0.9), { rough: 0.7, glow: 0.1 }),
      brass: p.brass,
      shade,
    };
    // the body: its top (the platform, notched where the wedges stand on it) and its four sheer faces
    const platOutline: Pt[] = [
      [RT, -SZ], [SX1, -SZ], [SX1, -WR.z1], [WR.x0, -WR.z1], [WR.x0, -WR.z0], [SX1, -WR.z0],
      [SX1, WR.z0], [WR.x0, WR.z0], [WR.x0, WR.z1], [SX1, WR.z1], [SX1, SZ], [RT, SZ],
    ];
    const body = plyWall(rect(RT, SX1, -SZ, SZ), PLAT, LOW, { ply: 99 });
    delete body.c;
    shop.put(carcass, body);
    shop.put(cabTop, cap(platOutline, PLAT), undefined, { pick: true });
    // a moulded cornice under the top and a plinth at the foot, both a little proud
    const CO = 0.32;
    const band = (y0: number, y1: number, o: number) => { const g = plyWall(rect(RT - o, SX1 + o, -SZ - o, SZ + o), y1, y0, { ply: 99 }); delete g.c; shop.put(carcass, g); shop.put(carcass, cap(rect(RT - o, SX1 + o, -SZ - o, SZ + o), y0, true)); shop.put(carcass, cap(rect(RT - o, SX1 + o, -SZ - o, SZ + o), y1)); };
    band(PLAT - 0.9, PLAT - 0.35, CO);
    band(LOW, LOW + 0.8, CO * 0.6);
    const DY0 = LOW + 1.0, DY1 = PLAT - 1.05;
    drawers(shop, dp, { axis: "z", pos: -SZ, out: -1, u0: RT + 0.6, u1: SX1 - 0.6, y0: DY0, y1: DY1, rows: 5, cols: 9, seed: 1 });
    drawers(shop, dp, { axis: "z", pos: SZ, out: 1, u0: RT + 0.6, u1: SX1 - 0.6, y0: DY0, y1: DY1, rows: 5, cols: 9, seed: 2 });
    drawers(shop, dp, { axis: "x", pos: SX1, out: 1, u0: -SZ + 0.6, u1: SZ - 0.6, y0: DY0, y1: DY1, rows: 5, cols: 10, seed: 3 });
    drawers(shop, dp, { axis: "x", pos: RT, out: -1, u0: -SZ + 0.6, u1: SZ - 0.6, y0: DY0, y1: DY1, rows: 5, cols: 10, seed: 4 });

    // ---- the two small drawer units on top (the gate walls) and the third jammed across the gap (the gate block) -----------
    for (const s of [-1, 1]) {
      const z0 = s > 0 ? GATE : -SIDE, z1 = s > 0 ? SIDE : -GATE;
      slab(shop, carcass, cabTop, rect(GX0, GX1, z0, z1), PLAT, WALL, true);
      const y0 = PLAT + 0.5, y1 = WALL - 0.55;
      drawers(shop, dp, { axis: "x", pos: GX0, out: -1, u0: z0 + 0.4, u1: z1 - 0.4, y0, y1, rows: 3, cols: 4, seed: 10 + s });
      drawers(shop, dp, { axis: "z", pos: s * SIDE, out: s, u0: GX0 + 0.4, u1: GX1 - 0.4, y0, y1, rows: 3, cols: 2, seed: 20 + s });
      drawers(shop, dp, { axis: "z", pos: s * GATE, out: -s, u0: GX0 + 0.4, u1: GX1 - 0.4, y0, y1: PLAT + BLOCK.under - 0.2, rows: 2, cols: 2, seed: 30 + s });
    }
    const bb = PLAT + BLOCK.under, bt = PLAT + BLOCK.top;
    slab(shop, carcass, carcass, rect(BLOCK.x0, BLOCK.x1, -BLOCK.z, BLOCK.z), bb, bt, false, true);
    const C = 0.2;
    slab(shop, carcass, cabTop, rect(BLOCK.x0 - BLOCK.crown, BLOCK.x1 + BLOCK.crown, -BLOCK.z - C, BLOCK.z + C), bt, CROWN, true, true);
    for (const [pos, out, sd] of [[BLOCK.x0, -1, 40], [BLOCK.x1, 1, 41]] as const) {
      drawers(shop, dp, { axis: "x", pos, out, u0: -BLOCK.z + 0.35, u1: BLOCK.z - 0.35, y0: bb + 0.4, y1: bt - 0.4, rows: 3, cols: 3, seed: sd });
    }

    // ---- the two rubber doorstop wedges up the units' backs (the wall ramps) -----------------------------------------
    const rubber = shop.paint("doorstop", rgb(0.98, 0.56, 0.16), { rough: 0.7, glow: 0.08 });
    const rubberTop = shop.paint("doorstopTop", rgb(0.96, 0.66, 0.3), { rough: 0.8, glow: 0.08 });
    const wLen = WR.x1 - WR.x0, wRise = wrY(WR.x0) - PLAT, wa = Math.atan2(wRise, wLen), wL = Math.hypot(wLen, wRise);
    const wedgeM = (zc: number) => Matrix.Translation(0, -0.3, 0).multiply(at((WR.x0 + WR.x1) / 2, (wrY(WR.x0) + PLAT) / 2, zc, 0, 1, 1, 1, 0, -wa));
    for (const s of [-1, 1]) {
      const zc = s * (WR.z0 + WR.z1) / 2, zw = WR.z1 - WR.z0;
      // the body, its top a little under the tread
      const prof: Pt[] = [[WR.x0, PLAT], [WR.x1 - 0.6, PLAT], [WR.x0, wrY(WR.x0) - 0.2]];
      shop.put(rubber, cutout(prof, zw), at(0, 0, zc));
      // the ribbed tread: the walking surface itself, exactly on the layout's slope
      shop.put(rubberTop, box(wL, 0.3, zw), wedgeM(zc), { pick: true });
      for (let k = 1; k < 9; k++) {
        const u = -wL / 2 + (wL * k) / 9;
        shop.put(rubber, box(0.22, 0.02, zw - 1.2), Matrix.Translation(u, 0, 0).multiply(at((WR.x0 + WR.x1) / 2, (wrY(WR.x0) + PLAT) / 2 + 0.005, zc, 0, 1, 1, 1, 0, -wa)));
      }
    }

    // ---- the clipboard: the long ramp ---------------------------------------------------------------------------------
    const hardboard = shop.paint("clipboard", rgb(0.6, 0.4, 0.24), { rough: 0.45, texture: p.grain, tile: 10, glow: 0.06 });
    const paperTex = gridTexture(scene, "highgroundwood_paperTex", true);
    const paper = shop.paint("paper", rgb(0.93, 0.91, 0.82), { rough: 0.8, texture: paperTex, tile: 10, glow: 0.1 });
    const pencil = shop.paint("pencil", rgb(0.36, 0.34, 0.32), { rough: 0.5, glow: 0.02 });
    const steel = shop.paint("steel", rgb(0.84, 0.86, 0.9), { rough: 0.3, metal: 0.5, glow: 0.04 });
    const ra = Math.atan2(RH, RT - RF), rL = Math.hypot(RT - RF, RH);
    const rMid = Matrix.Translation(0, 0, 0).multiply(at((RF + RT) / 2, (rampY(RF) + rampY(RT)) / 2, 0, 0, 1, 1, 1, 0, ra));
    // local frame on the ramp: u along the slope from its middle, y off the surface, z across
    const onRamp = (u: number, y: number, z: number, w: number, h: number, d: number, paint: Paint, pick = false) =>
      shop.put(paint, box(w, h, d), at(u, y, z).multiply(rMid), { pick });
    onRamp(0, -0.6, 0, rL, 0.56, 2 * SZ, hardboard, true);
    // the sheet of squared paper clipped to it, its top exactly on the layout's slope
    const PU0 = -rL / 2 + 2.4, PU1 = rL / 2 - 2.2, PZ0 = -SZ + 2.2, PZ1 = SZ - 1.2;
    onRamp((PU0 + PU1) / 2, -0.04, (PZ0 + PZ1) / 2, PU1 - PU0, 0.04, PZ1 - PZ0, paper, true);
    // the clip on the far edge (the board turned on its side): a steel plate, its roll and lever, rivets
    const CU = 0;
    onRamp(CU, 0, SZ - 2.4, 10, 0.3, 4.4, steel);
    shop.put(steel, turn(new Profile([[-4.5, 0.55], [4.5, 0.55]]), 14, 1), at(0, 0, 0, 0, 1, 1, 1, 0, -90 * DEG).multiply(at(CU, 0.6, SZ - 0.6)).multiply(rMid));
    onRamp(CU, 0.3, SZ - 3.1, 6, 0.9, 0.4, steel);
    for (const du of [-4, 4]) shop.put(p.brass, ballGeo(0.34, 8), at(CU + du, 0.3, SZ - 3.6, 0, 1, 0.5, 1).multiply(rMid));
    // the maker's pencilled working on the paper, down by the near corner: the slope as a triangle, its rise and run
    const pm = rMid;
    const py = 0.006;
    const tu0 = PU0 + 2, tz0 = PZ0 + 2;
    stroke(shop, pencil, tu0, tz0, tu0 + 8.5, tz0, 0.18, py, pm);
    stroke(shop, pencil, tu0 + 8.5, tz0, tu0 + 8.5, tz0 + 3, 0.18, py, pm);
    stroke(shop, pencil, tu0, tz0, tu0 + 8.5, tz0 + 3, 0.18, py, pm);
    const onPaper = (au: number, az: number, bu: number, bz: number, t: number) => stroke(shop, pencil, au, az, bu, bz, t, py, pm);
    digits(onPaper, "12", tu0 + 10.6, tz0 + 1.5, 1.3);
    digits(onPaper, "34", tu0 + 4.2, tz0 - 1.0, 1.0);

    // ---- the steel tape measure run up the near face to check the height ---------------------------------------------
    const tapeCase = shop.paint("tapeCase", rgb(1, 0.82, 0.12), { rough: 0.3, glow: 0.09 });
    const blackInk = shop.paint("blackInk", rgb(0.08, 0.08, 0.09), { rough: 0.4, glow: 0 });
    const tapeYellow = shop.paint("tapeBlade", rgb(1, 0.9, 0.36), { rough: 0.3, metal: 0.2, glow: 0.08 });
    const TX = 40, TZ = -SZ - 0.6, TR = 3.4, TW = 2.6, tzc = TZ - TW / 2 - 0.3;
    const caseM = at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(TX, MAT_Y + TR, tzc));
    shop.put(tapeCase, turn(new Profile([[-TW / 2, TR * 0.92], [-TW / 2 + 0.3, TR], [TW / 2 - 0.3, TR], [TW / 2, TR * 0.92]]), 28, 2), caseM);
    shop.put(blackInk, turn(new Profile([[-TW / 2 + 0.5, TR + 0.04], [TW / 2 - 0.5, TR + 0.04]]), 28, 1), caseM);
    for (const zf of [tzc + TW / 2 + 0.02, tzc - TW / 2 - 0.02]) {
      const o = zf > tzc ? 0.04 : -0.04;
      const disc = (r: number, z: number, paint: Paint) => {
        const m = at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(TX, MAT_Y + TR, z));
        shop.put(paint, cap(ringPts(r, 28), 0), m);
        shop.put(paint, cap(ringPts(r, 28), 0, true), m);
      };
      disc(TR * 0.9, zf, tapeCase);
      disc(TR * 0.3, zf + o, steel);
    }
    // the blade: up from the case's mouth to the cabinet's top edge, hooked over it
    const BW = 1.4, bTop = PLAT + 0.08, bz = TZ + 0.06;
    shop.put(tapeYellow, box(BW, bTop - (MAT_Y + TR * 1.6), 0.06), at(TX, MAT_Y + TR * 1.6, bz));
    shop.put(steel, box(BW + 0.1, 0.1, 1.0), at(TX, PLAT, -SZ + 0.25));
    shop.put(steel, box(BW + 0.1, 0.5, 0.1), at(TX, PLAT - 0.4, bz - 0.05));
    for (let y = Math.ceil(MAT_Y + TR * 1.6), k = 0; y < bTop - 0.3; y += 1, k++) {
      const l = (y - MAT_Y) % 10 === 0 ? BW * 0.95 : (y - MAT_Y) % 5 === 0 ? BW * 0.65 : BW * 0.4;
      shop.put(blackInk, box(l, 0.1, 0.03), at(TX - BW / 2 + l / 2, y, bz - 0.04));
    }
    digits((ax, ay, bx, by, t) => {
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 1e-3) return;
      shop.put(blackInk, box(len, t, 0.03), at((ax + bx) / 2, (ay + by) / 2 - t / 2, bz - 0.05, 0, 1, 1, 1, 0, Math.atan2(by - ay, bx - ax)));
    }, "22", TX + 0.2, PLAT - 1.6, 0.7);

    // ---- on the mat: a spirit level, spare reels, a needle-threader of brass ------------------------------------------
    const alu = shop.paint("levelBody", rgb(0.6, 0.9, 0.3), { rough: 0.3, glow: 0.08 });
    const vial = shop.paint("vial", rgb(0.9, 1, 0.5), { rough: 0.05, glow: 0.3, alpha: 0.85 });
    const LX = -46, LZ = 44, LY = 10 * DEG, LL = 40;
    shop.put(alu, box(LL, 2.6, 2.2), at(LX, MAT_Y, LZ, LY));
    shop.put(blackInk, box(2, 2.8, 2.4), at(LX + Math.cos(LY) * (LL / 2 - 1), MAT_Y, LZ - Math.sin(LY) * (LL / 2 - 1), LY));
    shop.put(blackInk, box(2, 2.8, 2.4), at(LX - Math.cos(LY) * (LL / 2 - 1), MAT_Y, LZ + Math.sin(LY) * (LL / 2 - 1), LY));
    shop.put(vial, box(5, 0.8, 1.4), at(LX, MAT_Y + 2.6, LZ, LY));
    shop.put(blackInk, box(0.12, 0.82, 1.42), at(LX - Math.cos(LY) * 0.7, MAT_Y + 2.6, LZ + Math.sin(LY) * 0.7, LY));
    shop.put(blackInk, box(0.12, 0.82, 1.42), at(LX + Math.cos(LY) * 0.7, MAT_Y + 2.6, LZ - Math.sin(LY) * 0.7, LY));
    // spare reels: two standing at the back right, one lying on its side with its thread run out across the mat
    reel(shop, wood, threads[3], 70, MAT_Y, 42, 3.2, 7.2, 21);
    reel(shop, wood, threads[1], 80, MAT_Y, 50, 2.8, 6.4, 22);
    const lyingM = (x: number, z: number) => at(0, 0, 0, 0, 1, 1, 1, 0, -90 * DEG).multiply(at(x, MAT_Y + 3, z, 28 * DEG));
    {
      const r = 3, h = 6.6, fl = h * 0.1;
      shop.put(wood, turn(new Profile([[0, r * 0.96], [fl * 0.2, r], [fl * 0.8, r], [fl, r * 0.9], [fl * 1.05, r * 0.6], [h - fl * 1.05, r * 0.6], [h - fl, r * 0.9], [h - fl * 0.8, r], [h - fl * 0.2, r], [h, r * 0.96]]), 24, 2), lyingM(-80, -30));
      shop.put(threads[0], turn(new Profile([[fl * 1.05, r * 0.8], [fl * 1.3, r * 0.86], [h - fl * 1.3, r * 0.86], [h - fl * 1.05, r * 0.8]]), 24, 2), lyingM(-80, -30));
      let px = -80, pz = -30;
      for (let k = 1; k <= 14; k++) {
        const nx = -80 + k * 2.6, nz = -30 - 4 - Math.sin(k * 0.7) * 3.2 - k * 0.6;
        stroke(shop, threads[0], px, pz, nx, nz, 0.3, MAT_Y + 0.05);
        px = nx; pz = nz;
      }
    }
    // a little brass pin tin by the left end
    shop.put(p.brass, turn(new Profile([[0, 3.2], [1.6, 3.2], [1.7, 3.0]]), 24, 1), at(-84, MAT_Y, 22));
    shop.put(p.brass, cap(ringPts(3.0, 24), MAT_Y + 1.7), at(-84, 0, 22));

    const meshes = shop.finish();
    // the backdrop's tall plywood back would shadow the far half: it casts none
    const shadows = scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    for (const m of meshes) if (m.material?.name === "highgroundwood_plyEdge" || m.material?.name === "highgroundwood_maple") shadows?.removeShadowCaster(m, false);
    return undo;
  },
};
export default design;
