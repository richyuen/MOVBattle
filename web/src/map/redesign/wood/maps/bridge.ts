// Bridge, Turned wood: "the balsa bridge test". On the model-maker's desk two tall stacks of model-kit boxes stand on the cutting mat, an
// offcut of pale mat taped on each top for the armies, and between them a glued balsa test bridge spans the gap: a plank deck on two
// fish-belly trusses, PVA blobs at every joint, a brass test weight hanging from its middle on a string over the drop. Round the stacks'
// feet lie the maker's things: the steel rule, a glue bottle, paint pots, the bundle of balsa sticks the bridge was cut from, the knife.
// Layout (kept, map/tabs/bridge.ts): two blocks x 18..40 and -40..-18 by |z| <= 23, tops at y 0, each its team's placement zone; the deck
// |x| < 18 by |z| <= 2.5 at y 0; everything else in x -90..90, z -60..60 is void. No colliders, flat height.
import type { Scene, ShadowGenerator } from "@babylonjs/core";
import { DynamicTexture, Matrix, Texture } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import {
  DEG, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  workbench, Profile, type HousePaints, type Paint, type Pt,
} from "../set";

/** the blocks (team 1 at +x; team 0 mirrored) and the deck */
const BX0 = 18, BX1 = 40, BZ = 23;
const DECK_Z = 2.5;
/** the desk mat far below: its top, the bench under it */
const FLOOR = -26;
const MAT_T = 0.35;
const BENCH_Y = FLOOR - MAT_T;
/** the desk mat's extent */
const MX = 98, MZ = 64;
/** the offcut of mat on each stack's top, and the deck planks: both this thick */
const TOP_T = 0.35;

/** The desk mat's print: a 10 m tile ruled every metre, heavier every 10 (multiplies the mat paint) */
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
      ? (major ? "rgb(214,216,212)" : mid ? "rgb(226,228,224)" : "rgb(236,237,234)")
      : (major ? "rgb(120,150,140)" : mid ? "rgb(165,190,180)" : "rgb(190,210,202)");
    const w = major ? 8 : mid ? 4 : 3;
    const p = Math.round(k * step) - Math.floor(w / 2);
    ctx.fillRect(p, 0, w, S);
    ctx.fillRect(0, p, S, w);
  }
  ctx.fillStyle = faint ? "rgb(214,216,212)" : "rgb(120,150,140)";
  ctx.fillRect(S - 4, 0, 4, S);
  ctx.fillRect(0, S - 4, S, 4);
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 16;
  return tex;
}

/** A rounded rectangle outline (x, z) */
function roundRect(x0: number, x1: number, z0: number, z1: number, r: number, seg = 5): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cz, a0] of [[x1 - r, z0 + r, -90], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180]] as const) {
    for (let j = 0; j <= seg; j++) { const a = (a0 + (j / seg) * 90) * DEG; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  }
  return out;
}

/** A flat printed stroke from (ax, az) to (bx, bz), `w` wide, a hair over the surface at y */
function stroke(shop: SetShop, paint: Paint, ax: number, az: number, bx: number, bz: number, w: number, y = 0.012): void {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  if (len < 1e-3) return;
  shop.put(paint, box(len, 0.012, w), at((ax + bx) / 2, y, (az + bz) / 2, Math.atan2(-dz, dx)));
}

/** Seven-segment digits printed flat, read from the near side (-z); `h` tall, centred on (x, z) */
const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd",
};
function digits(shop: SetShop, paint: Paint, text: string, x: number, z: number, h: number, y = 0.012): void {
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

/** A square stick of section t from point a to point b (a balsa strut, a string) */
function stick(shop: SetShop, paint: Paint, a: [number, number, number], b: [number, number, number], t: number, tw = t): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const flat = Math.hypot(dx, dz), len = Math.hypot(flat, dy);
  if (len < 1e-3) return;
  const m = Matrix.Translation(0, -t / 2, 0).multiply(at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(-dz, dx), 1, 1, 1, 0, Math.atan2(dy, flat)));
  shop.put(paint, box(len, t, tw), m);
}

/** A kit box: a body with a deeper lid over its top, a cream label and a bright flash on its faces. Foot at y, top at y + h. */
interface KitBox { w: number; d: number; h: number; x: number; z: number; yaw: number; lid: Paint; body: Paint; flash: Paint }
function kitBox(shop: SetShop, label: Paint, b: KitBox, y: number, seed: number): void {
  const lidH = Math.min(b.h * 0.42, 2.6), inset = 0.32;
  const m = (ox: number, oy: number, oz: number, ry = 0) => at(ox, oy, oz, ry).multiply(at(b.x, 0, b.z, b.yaw));
  shop.put(b.body, box(b.w - inset * 2, b.h - 0.06, b.d - inset * 2), m(0, y, 0));
  shop.put(b.lid, box(b.w, lidH, b.d), m(0, y + b.h - lidH, 0));
  // the lid's rim: a thin darker lip at its foot
  shop.put(b.flash, box(b.w + 0.08, 0.22, b.d + 0.08), m(0, y + b.h - lidH, 0));
  // labels on the four body faces, below the lid
  const bodyH = b.h - lidH;
  if (bodyH < 1.2) return;
  const lh = bodyH * 0.62, ly = y + (bodyH - lh) / 2;
  const hw = b.w / 2 - inset, hd = b.d / 2 - inset;
  // the long faces (+x, -x) and the short faces (+z, -z)
  for (const s of [-1, 1]) {
    const lw = (b.d - inset * 2) * (0.42 + hash(seed, 3) * 0.2);
    const oz = (hash(seed + s, 4) - 0.5) * (b.d - inset * 2 - lw) * 0.8;
    shop.put(label, box(0.1, lh, lw), m(s * (hw + 0.04), ly, oz));
    shop.put(b.flash, box(0.14, lh * 0.22, lw * 0.86), m(s * (hw + 0.05), ly + lh * 0.62, oz));
    const sw = (b.w - inset * 2) * 0.7;
    shop.put(label, box(sw, lh, 0.1), m(0, ly, s * (hd + 0.04)));
    shop.put(b.flash, box(sw * 0.86, lh * 0.22, 0.14), m(0, ly + lh * 0.62, s * (hd + 0.05)));
  }
}

/** A screw-top paint pot: a white turned pot, a coloured lid, a drip of its paint down one side */
function paintPot(shop: SetShop, pot: Paint, lid: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  shop.put(pot, turn(new Profile([[0, r * 0.94], [h * 0.05, r], [h * 0.82, r], [h * 0.86, r * 0.9], [h * 0.9, r * 0.9]]), 22, 2), at(x, y, z, hash(seed, 1) * 6));
  shop.put(lid, turn(new Profile([[0, r * 1.04], [h * 0.26, r * 1.04], [h * 0.3, r * 0.98]]), 22, 1), at(x, y + h * 0.86, z));
  const a = hash(seed, 2) * Math.PI * 2;
  shop.put(lid, box(r * 0.3, h * 0.38, 0.12), at(x + Math.cos(a) * (r + 0.02), y + h * 0.5, z + Math.sin(a) * (r + 0.02), -a + Math.PI / 2));
  shop.put(lid, ballGeo(r * 0.16, 8), at(x + Math.cos(a) * (r + 0.02), y + h * 0.5, z + Math.sin(a) * (r + 0.02), 0, 1, 0.7, 0.4));
}

/** A roll of masking tape lying flat on the mat, its foot at (x, y, z) */
function tapeRollFlat(shop: SetShop, tape: Paint, card: Paint, dark: Paint, x: number, y: number, z: number, r: number, w: number): void {
  shop.put(tape, turn(new Profile([[0, r], [w, r]]), 28, 1), at(x, y, z));
  shop.put(tape, cap(ringPts(r, 28), y + w), at(x, 0, z));
  // the cardboard core showing on the top face, its hole dark
  shop.put(card, cap(ringPts(r * 0.64, 28), y + w + 0.03), at(x, 0, z));
  shop.put(dark, cap(ringPts(r * 0.54, 28), y + w + 0.06), at(x, 0, z));
  for (const k of [0.74, 0.86]) shop.put(card, turn(new Profile([[w + 0.01, r * k], [w + 0.015, r * k + 0.06]]), 28, 1), at(x, y, z));
}

/** A disc outline approximated as a polygon: for flat caps */
function ringPts(r: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return out;
}

const design: MapDesign = {
  build({ scene }) {
    const shop = new SetShop(scene, "bridgewood");
    const p: HousePaints = housePaints(shop);
    const undo = room(shop, { ...WORKSHOP_DAY, haze: 7 });

    const painting = paintBackdrop(scene, "bridgewood_backdropTex", {
      skyTop: "#3f9fea", skyLow: "#dcf2ff", cloud: "#ffffff", clouds: 9, hills: ["#cde8f6", "#b8dcec"],
    });
    backdrop(shop, p, painting, { cz: -4, radius: 136, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 34 });
    workbench(shop, p, BENCH_Y);

    // ---- the desk mat far below -------------------------------------------------------------------------------------
    const deskGrid = gridTexture(scene, "bridgewood_gridTex", false);
    const matTop = shop.paint("deskMat", rgb(0.5, 0.84, 0.64), { rough: 0.75, texture: deskGrid, tile: 10, glow: 0.1 });
    const matEdge = shop.paint("deskMatEdge", rgb(0.18, 0.5, 0.36), { rough: 0.7, glow: 0.06 });
    const matCore = shop.paint("matCore", rgb(0.96, 0.95, 0.9), { rough: 0.7, glow: 0.06 });
    const ink = shop.paint("matInk", rgb(0.1, 0.34, 0.26), { rough: 0.7, glow: 0.04 });
    const deskOutline = roundRect(-MX, MX, -MZ, MZ, 1.4);
    shop.put(matTop, cap(deskOutline, FLOOR));
    const layer = (paint: Paint, a: number, b: number) => { const g = plyWall(deskOutline, a, b, { ply: 99 }); delete g.c; shop.put(paint, g); };
    layer(matEdge, FLOOR, FLOOR - MAT_T * 0.36);
    layer(matCore, FLOOR - MAT_T * 0.36, FLOOR - MAT_T * 0.64);
    layer(matEdge, FLOOR - MAT_T * 0.64, FLOOR - MAT_T);
    // the frame line and numbers along the near and far edges
    const F = 3, fy = FLOOR + 0.012;
    stroke(shop, ink, -MX + F, -MZ + F, MX - F, -MZ + F, 0.22, fy); stroke(shop, ink, -MX + F, MZ - F, MX - F, MZ - F, 0.22, fy);
    stroke(shop, ink, -MX + F, -MZ + F, -MX + F, MZ - F, 0.22, fy); stroke(shop, ink, MX - F, -MZ + F, MX - F, MZ - F, 0.22, fy);
    for (let x = -MX + F + 1, k = 1; x <= MX - F; x++, k++) {
      const l = k % 10 === 0 ? F - 0.5 : k % 5 === 0 ? 1.4 : 0.7;
      stroke(shop, ink, x, -MZ + F, x, -MZ + F - l, l > 1.5 ? 0.16 : 0.1, fy);
      stroke(shop, ink, x, MZ - F, x, MZ - F + l, l > 1.5 ? 0.16 : 0.1, fy);
    }
    for (let x = -MX + F + 10, n = 1; x < MX - F - 2; x += 10, n++) digits(shop, ink, String(n), x, -MZ + F + 2.6, 2.2, fy);

    // ---- the two stacks of kit boxes --------------------------------------------------------------------------------
    const label = shop.paint("label", rgb(0.98, 0.95, 0.86), { rough: 0.5, glow: 0.08 });
    const col = (name: string, r: number, g: number, b: number) => shop.paint(name, rgb(r, g, b), { rough: 0.32, glow: 0.08 });
    const sun = col("boxSun", 1, 0.8, 0.18), mint = col("boxMint", 0.36, 0.82, 0.62), tang = col("boxTangerine", 1, 0.55, 0.16);
    const lilac = col("boxLilac", 0.72, 0.6, 0.9), lime = col("boxLime", 0.64, 0.86, 0.26), cream = col("boxCream", 0.96, 0.9, 0.74);
    const teal = col("boxTeal", 0.14, 0.62, 0.62), pink = col("boxPink", 0.98, 0.62, 0.72), kraft = col("boxKraft", 0.78, 0.58, 0.36);
    const charcoal = col("boxCharcoal", 0.2, 0.2, 0.22), olive = col("boxOlive", 0.5, 0.56, 0.24);
    // each stack from the floor up: [w (x), d (z), h, dx, dz, yaw deg, lid, body, flash]; the top box is the block itself
    type Row = [number, number, number, number, number, number, Paint, Paint, Paint];
    const STACKS: Row[][] = [
      [
        [25.5, 49, 5.4, 0.6, -0.4, 1.5, teal, cream, sun],
        [23, 44, 3.6, -0.3, 0.8, -2.2, sun, kraft, charcoal],
        [24.5, 47.5, 3.75, 0.4, -0.6, 1.2, lilac, cream, tang],
        [22.4, 45, 2.9, -0.5, 0.3, -1.4, lime, charcoal, sun],
        [23.6, 46.4, 2.8, 0.2, 0.2, 0.8, tang, kraft, teal],
      ],
      [
        [25, 48.5, 4.6, -0.5, 0.5, -1.2, tang, cream, teal],
        [24, 46.5, 4.2, 0.4, -0.7, 2.0, mint, charcoal, sun],
        [22.6, 44.6, 3.4, -0.3, 0.4, -1.6, pink, cream, lilac],
        [24.4, 47.6, 3.65, 0.3, -0.2, 1.0, sun, kraft, olive],
        [23.2, 45.8, 2.6, -0.2, 0.3, -0.7, lilac, cream, lime],
      ],
    ];
    const TOP_H = 7.2;
    const tops: Paint[][] = [[sun, cream, teal], [mint, cream, tang]];
    STACKS.forEach((rows, team) => {
      const sx = team === 0 ? -1 : 1, cx = sx * (BX0 + BX1) / 2;
      let y = FLOOR;
      rows.forEach(([w, d, h, dx, dz, yaw, lid, body, flash], k) => {
        kitBox(shop, label, { w, d, h, x: cx + dx, z: dz, yaw: yaw * DEG, lid, body, flash }, y, team * 10 + k);
        y += h;
      });
      // the top box: square under the block, its lid's top just under the mat offcut
      // the top box (the stacks are measured so it sits on the one below): square under the block, its lid just under the mat offcut
      const topFoot = -TOP_T - TOP_H;
      const [lid, body, flash] = tops[team];
      kitBox(shop, label, { w: BX1 - BX0 + 0.8, d: BZ * 2 + 0.8, h: TOP_H, x: cx, z: 0, yaw: 0, lid, body, flash }, topFoot, team * 10 + 9);
    });

    // ---- the mat offcuts on top: the armies' floor ------------------------------------------------------------------
    const topGrid = gridTexture(scene, "bridgewood_topGridTex", true);
    const offcut = shop.paint("offcut", rgb(0.72, 0.9, 0.79), { rough: 0.8, texture: topGrid, tile: 10, glow: 0.05 });
    const offcutEdge = shop.paint("offcutEdge", rgb(0.26, 0.6, 0.44), { rough: 0.7, glow: 0.06 });
    const tape = shop.paint("tape", rgb(0.97, 0.86, 0.52), { rough: 0.9, glow: 0.1 });
    for (const sx of [-1, 1]) {
      // the block, a notch cut at the bridge end where the deck's planks lie on the box lid
      const near = sx * BX0, far = sx * BX1, notch = sx * (BX0 + 3);
      const outline: Pt[] = sx > 0
        ? [[near, -BZ], [far, -BZ], [far, BZ], [near, BZ], [near, DECK_Z], [notch, DECK_Z], [notch, -DECK_Z], [near, -DECK_Z]]
        : [[far, -BZ], [near, -BZ], [near, -DECK_Z], [notch, -DECK_Z], [notch, DECK_Z], [near, DECK_Z], [near, BZ], [far, BZ]];
      shop.put(offcut, cap(outline, 0), undefined, { pick: true });
      const g = plyWall(outline, 0, -TOP_T, { ply: 99 });
      delete g.c;
      shop.put(offcutEdge, g);
      // strips of masking tape holding the offcut's outer corners down, folded over its edge
      for (const sz of [-1, 1]) {
        const tx = far - sx * 1.6, tz = sz * (BZ - 1.6);
        shop.put(tape, box(4.2, 0.03, 1.3), at(tx, 0, tz, sx * sz * 45 * DEG));
      }
    }

    // ---- the balsa test bridge --------------------------------------------------------------------------------------
    const balsa = shop.paint("balsa", rgb(0.96, 0.86, 0.64), { rough: 0.7, grain: 0.25, glow: 0.08 });
    const balsaDark = shop.paint("balsaDark", rgb(0.86, 0.7, 0.46), { rough: 0.7, grain: 0.25, glow: 0.06 });
    const glue = shop.paint("glue", rgb(0.98, 0.97, 0.9), { rough: 0.1, glow: 0.12 });
    // the deck: planks across the span, each a hair different, lying on the lids in the notches at either end
    const DL = BX0 + 3, PW = 1.2;
    const n = Math.round((DL * 2) / PW);
    for (let k = 0; k < n; k++) {
      const x = -DL + (k + 0.5) * ((DL * 2) / n), tone = 0.92 + hash(k, 61) * 0.12;
      shop.put(balsa, box((DL * 2) / n - 0.04, TOP_T, DECK_Z * 2), at(x, -TOP_T, 0), { pick: true, tint: rgb(tone, tone, tone * 0.97) });
    }
    // edge stringers along both sides of the deck, flush under its lip
    for (const sz of [-1, 1]) shop.put(balsaDark, box(DL * 2, 0.5, 0.4), at(0, -TOP_T - 0.5, sz * (DECK_Z - 0.2)));
    // the two fish-belly trusses under the deck
    const SPAN = BX0 - 0.1, GZ = 1.9, T = 0.42, panels = 8;
    const depth = (x: number) => 2.2 + 3.6 * (1 - (x / SPAN) ** 2);
    const topY = -TOP_T - 0.5 - T / 2;
    const px = (j: number) => -SPAN + (j / panels) * SPAN * 2;
    const joints: [number, number, number][] = [];
    for (const z of [-GZ, GZ]) {
      for (let j = 0; j < panels; j++) {
        const xa = px(j), xb = px(j + 1);
        stick(shop, balsaDark, [xa, topY, z], [xb, topY, z], T);
        stick(shop, balsaDark, [xa, topY - depth(xa), z], [xb, topY - depth(xb), z], T);
        // Pratt diagonals leaning toward the middle
        if (xa < 0) stick(shop, balsa, [xa, topY - depth(xa), z], [xb, topY, z], T * 0.8);
        else stick(shop, balsa, [xa, topY, z], [xb, topY - depth(xb), z], T * 0.8);
      }
      for (let j = 0; j <= panels; j++) {
        const x = px(j);
        stick(shop, balsa, [x, topY, z], [x, topY - depth(x), z], T * 0.8);
        joints.push([x, topY, z], [x, topY - depth(x), z]);
      }
    }
    // cross ties between the trusses along the bottom chord, and X bracing in plan
    for (let j = 0; j <= panels; j++) {
      const x = px(j), y = topY - depth(x);
      stick(shop, balsa, [x, y, -GZ], [x, y, GZ], T * 0.7);
      if (j < panels) {
        const x2 = px(j + 1), y2 = topY - depth(x2);
        stick(shop, balsa, [x, y, -GZ], [x2, y2, GZ], T * 0.5);
        stick(shop, balsa, [x, y, GZ], [x2, y2, -GZ], T * 0.5);
      }
    }
    // PVA glue blobs on every truss joint
    for (const [x, y, z] of joints) shop.put(glue, ballGeo(0.36, 8), at(x, y, z, 0, 1, 0.8, 1));
    // the test weight: a string from the middle tie, a brass hanger with three slotted discs
    const brass = p.brass;
    const string = shop.paint("string", rgb(0.95, 0.93, 0.86), { rough: 0.9, glow: 0.1 });
    const yTie = topY - depth(0);
    const yHook = yTie - 7.5;
    stick(shop, string, [0, yTie, 0], [0, yHook, 0], 0.08);
    shop.put(brass, turn(new Profile([[0, 0.18], [1.6, 0.18]]), 12, 1), at(0, yHook - 1.6, 0));
    shop.put(brass, turn(new Profile([[0, 0.5], [0.3, 0.5]]), 18, 1), at(0, yHook - 1.9, 0));
    for (let k = 0; k < 3; k++) {
      const r = 1.6 - k * 0.12;
      shop.put(brass, turn(new Profile([[0, r * 0.97], [0.04, r], [0.56, r], [0.6, r * 0.97]]), 28, 2), at(0, yHook - 1.6 + 0.62 * k - 0.62 * 2 - 0.6, 0, k * 0.7));
    }
    shop.put(brass, turn(new Profile([[0, 0.34], [0.5, 0.18]]), 12, 1), at(0, yHook - 1.6 + 0.04, 0));
    // a strip of masking tape across the middle of the deck (a hair proud, under the centre line)
    shop.put(tape, box(1.0, 0.02, DECK_Z * 2 + 0.3), at(0, 0, 0), { pick: true });
    shop.put(tape, box(1.0, 1.1, 0.03), at(0, -1.08, DECK_Z + 0.16));
    shop.put(tape, box(1.0, 1.1, 0.03), at(0, -1.08, -DECK_Z - 0.18));

    // ---- round the stacks: the model-maker's things on the desk mat --------------------------------------------------
    const steel = shop.paint("steel", rgb(0.84, 0.86, 0.9), { rough: 0.3, metal: 0.5, glow: 0.04 });
    const blackInk = shop.paint("blackInk", rgb(0.08, 0.08, 0.09), { rough: 0.4, glow: 0 });
    const maple = shop.paint("propMaple", rgb(1, 0.66, 0.32), { rough: 0.45, grain: 0.35, glow: 0.06 });
    // a steel rule along the near edge of the mat
    const RZ = -MZ + 9;
    shop.put(steel, box(150, 0.22, 4.2), at(-8, FLOOR, RZ, 1.2 * DEG));
    for (let x = -82, k = 0; x <= 66; x++, k++) {
      const l = k % 10 === 0 ? 2.2 : k % 5 === 0 ? 1.5 : 0.9;
      shop.put(blackInk, box(0.12, 0.02, l), at(x, FLOOR + 0.22, RZ + 2.1 - l / 2 - (x + 8) * Math.tan(1.2 * DEG), 1.2 * DEG));
    }

    // a bottle of wood glue, standing under the bridge's far side, its orange nozzle cap
    const bottle = shop.paint("glueBottle", rgb(0.97, 0.97, 0.95), { rough: 0.3, glow: 0.08 });
    const nozzle = shop.paint("nozzle", rgb(1, 0.56, 0.12), { rough: 0.3, glow: 0.1 });
    const GX = 4, GZB = 24;
    shop.put(bottle, turn(new Profile([[0, 3.2], [0.3, 3.4], [7.5, 3.4], [9.2, 2.2], [9.8, 1.2]]), 24, 2), at(GX, FLOOR, GZB));
    shop.put(nozzle, turn(new Profile([[0, 1.3], [1.2, 1.2], [1.5, 0.7], [4.2, 0.22]]), 16, 2), at(GX, FLOOR + 9.8, GZB));
    shop.put(label, turn(new Profile([[2.2, 3.44], [6.2, 3.44]]), 24, 1), at(GX, FLOOR, GZB));
    shop.put(lime, turn(new Profile([[3.6, 3.46], [4.8, 3.46]]), 24, 1), at(GX, FLOOR, GZB));
    // a puddle of glue at its foot
    shop.put(glue, cap(ringPts(1.6, 16), FLOOR + 0.03), at(GX + 4.2, 0, GZB - 2.4, 0, 1, 1, 1.4));

    // the bundle of balsa sticks the bridge was cut from, at the back, a few offcuts scattered
    for (let k = 0; k < 9; k++) {
      const a = (k % 3) - 1, b = Math.floor(k / 3);
      shop.put(balsa, box(44, 0.9, 0.9), at(-6 + hash(k, 71) * 3, FLOOR + b * 0.92, 44 + a * 0.94, (hash(k, 72) - 0.5) * 2 * DEG), { tint: rgb(0.92 + hash(k, 73) * 0.1, 0.92 + hash(k, 73) * 0.1, 0.92) });
    }
    shop.put(nozzle, box(1.2, 2.9, 3.0), at(-10, FLOOR - 0.05, 44));
    shop.put(nozzle, box(1.2, 2.9, 3.0), at(4, FLOOR - 0.05, 44));
    const OFFCUTS: [number, number, number, number][] = [[-4, -6, 6, 30], [6, 8, 4.5, -50], [-9, 12, 3, 80], [2, -14, 3.6, 10]];
    for (const [x, z, l, yaw] of OFFCUTS) shop.put(balsaDark, box(l, 0.42, 0.42), at(x, FLOOR, z, yaw * DEG));

    // pots of paint at the back right, lids in the set's chalk colours
    const pot = shop.paint("pot", rgb(0.96, 0.96, 0.94), { rough: 0.3, glow: 0.06 });
    const lids = [p.ochre, p.sage, p.plum, p.leafLight, p.terracotta, teal];
    const POTS: [number, number, number, number][] = [[58, 40, 5.4, 7.8], [72, 38, 4.4, 6.4], [66, 52, 5, 7.2], [82, 48, 4.2, 6], [50, 54, 4, 5.6]];
    POTS.forEach(([x, z, r, h], k) => paintPot(shop, pot, lids[k % lids.length], x, FLOOR, z, r, h, k));

    // a roll of masking tape lying flat at the back left
    const card = shop.paint("card", rgb(0.62, 0.44, 0.26), { rough: 0.9, glow: 0.04 });
    const hole = shop.paint("hole", rgb(0.3, 0.34, 0.3), { rough: 0.9, glow: 0 });
    tapeRollFlat(shop, tape, card, hole, -62, FLOOR, 46, 7, 2.4);

    // a craft knife lying on the mat at the front left
    const kx = -64, kz = -36, kyaw = -22 * DEG;
    const knife = (along: number) => at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(0, 0, along)).multiply(at(kx, FLOOR + 1.1, kz, kyaw));
    shop.put(maple, turn(new Profile([[0, 1.0], [2, 1.1], [13, 1.05], [14, 0.8]]), 16, 2), knife(-10));
    shop.put(brass, turn(new Profile([[0, 1.15], [2.6, 1.15], [3.4, 0.7]]), 16, 1), knife(4));
    for (let j = 0; j < 7; j++) shop.put(p.walnut, turn(new Profile([[0, 1.12], [0.25, 1.12]]), 16, 1), knife(-8 + j * 1.6));
    const blade: Pt[] = [[-0.55, 0], [0.55, 0], [0.55, 2.6], [-0.55, 5.2]];
    shop.put(steel, cutout(blade, 0.12), knife(7.4));

    // a hex pencil at the front right
    const qx = 66, qz = -34, qyaw = 18 * DEG;
    const pencil = (along: number) => at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(0, 0, along)).multiply(at(qx, FLOOR + 1.32, qz, qyaw));
    shop.put(p.ochre, turn(new Profile([[0, 1.3], [30, 1.3]]), 6, 1), pencil(-18));
    shop.put(maple, turn(new Profile([[0, 1.15], [4.5, 0.32]]), 6, 1), pencil(12));
    shop.put(blackInk, turn(new Profile([[0, 0.34], [1.2, 0]]), 6, 1), pencil(16.5));
    shop.put(brass, turn(new Profile([[0, 1.36], [2.2, 1.36]]), 12, 1), pencil(-20.2));
    const eraser = shop.paint("eraser", rgb(0.95, 0.66, 0.7), { rough: 0.9, glow: 0.06 });
    shop.put(eraser, turn(new Profile([[0, 1.24], [2.2, 1.2], [2.6, 0.9]]), 12, 1), pencil(-22.8));

    const meshes = shop.finish();
    // the backdrop's tall plywood back would throw a long shadow over the set: it casts none
    const shadows = scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    for (const m of meshes) if (m.material?.name === "bridgewood_plyEdge" || m.material?.name === "bridgewood_maple") shadows?.removeShadowCaster(m, false);
    return undo;
  },
};
export default design;
