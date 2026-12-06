// Simulation, Turned wood: "the model-maker's test mat". Before a toy army is painted it is test-fought on the cutting mat: a big pale-mint
// self-healing mat ruled in a metre grid lies on the workbench, a strip of masking tape pulled off its roll splits it down the middle, and round
// the mat's edge stand the model-maker's things: a steel rule, a craft knife, a hex pencil, pots of paint, a jar of brushes and a tray of
// unpainted peg figures waiting their turn.
// Layout (kept): campaign.simulation's bare plane, no colliders, no hazards (its centre void is dropped by map/tabs/simulation.ts), the two
// half zones x -75..-5 and 5..75 by z -40..40, the dividing line along x = 0.
// The simulation family (bridge, hill, corridor, defend_the_castle, high_ground, low_ground) can reuse the mat kit below: `testMat` for any
// rectangle of grid floor, `tapeLine` for the divide, `matPrint` for the ruler ticks, and the edge props.
import type { Scene, ShadowGenerator } from "@babylonjs/core";
import { DynamicTexture, Texture } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import {
  DEG, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, merge, paintBackdrop, plyWall, rgb, room, turn,
  workbench, Profile, type Geo, type HousePaints, type Paint, type Pt,
} from "../set";

/** the mat: x -MX..MX, z -MZ..MZ, its top at y 0 */
const MX = 96, MZ = 62;
const MAT_T = 0.35;
const BENCH_Y = -MAT_T;
/** the printed frame line, inset from the mat's edge; the ruler ticks run in the band outside it */
const FRAME = 3;
/** where the placement zones end, plus a little: no print or prop inside */
const ZONE_X = 78, ZONE_Z = 42;

/** The mat's print: a 10 m tile ruled every metre, the 10 m lines heavier, a fine half-metre dash between (multiplies the mat paint) */
function gridTexture(scene: Scene, name: string): DynamicTexture {
  const S = 1024;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  const step = S / 10;
  // half-metre dots: a faint dotted grid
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
  // the major line split across the tile's wrap so it sits centred on the 10 m line
  ctx.fillStyle = "rgb(120,150,140)";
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

/** Seven-segment digits printed flat on the mat, read from the near side (-z); `h` tall, centred on (x, z) */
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

/** The mat: a pale-mint grid top (pickable) on a thin three-layer slab, mint over a white core over mint, the edge's cut showing */
function testMat(shop: SetShop, top: Paint, edge: Paint, core: Paint, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const outline = roundRect(x0, x1, z0, z1, 1.4);
  shop.put(top, cap(outline, y), undefined, { pick: true });
  const wall = (paint: Paint, a: number, b: number) => { const g = plyWall(outline, a, b, { ply: 99 }); delete g.c; shop.put(paint, g); };
  wall(edge, y, y - MAT_T * 0.36);
  wall(core, y - MAT_T * 0.36, y - MAT_T * 0.64);
  wall(edge, y - MAT_T * 0.64, y - MAT_T);
}

/** The mat's printed furniture: the frame line, ruler ticks in the band outside it, numbers, angle lines and arcs in the four corners */
function matPrint(shop: SetShop, ink: Paint, x0: number, x1: number, z0: number, z1: number): void {
  const fx0 = x0 + FRAME, fx1 = x1 - FRAME, fz0 = z0 + FRAME, fz1 = z1 - FRAME;
  stroke(shop, ink, fx0, fz0, fx1, fz0, 0.22); stroke(shop, ink, fx0, fz1, fx1, fz1, 0.22);
  stroke(shop, ink, fx0, fz0, fx0, fz1, 0.22); stroke(shop, ink, fx1, fz0, fx1, fz1, 0.22);
  // ticks every metre from the frame outward: 0.6 m, 1.2 m at 5, the full band at 10
  const tick = (k: number) => (k % 10 === 0 ? FRAME - 0.5 : k % 5 === 0 ? 1.4 : 0.7);
  for (let x = Math.ceil(fx0), k = 0; x <= fx1; x++, k++) {
    const l = tick(x - Math.ceil(fx0)), w = l > 1.5 ? 0.16 : 0.1;
    stroke(shop, ink, x, fz0, x, fz0 - l, w); stroke(shop, ink, x, fz1, x, fz1 + l, w);
  }
  for (let z = Math.ceil(fz0); z <= fz1; z++) {
    const l = tick(z - Math.ceil(fz0)), w = l > 1.5 ? 0.16 : 0.1;
    stroke(shop, ink, fx0, z, fx0 - l, z, w); stroke(shop, ink, fx1, z, fx1 + l, z, w);
  }
  // numbers every 10 m just inside the frame, along the near and far edges
  for (let x = Math.ceil(fx0) + 10, n = 1; x < fx1 - 2; x += 10, n++) {
    digits(shop, ink, String(n), x, fz0 + 2.6, 2.2);
    digits(shop, ink, String(n), x, fz1 - 2.6, 2.2);
  }
  // corner angle lines (30, 45, 60 degrees) and protractor arcs, stopped short of the placement zones
  const clear = (x: number, z: number) => Math.abs(x) > ZONE_X || Math.abs(z) > ZONE_Z;
  for (const [cx, cz] of [[fx0, fz0], [fx1, fz0], [fx0, fz1], [fx1, fz1]] as const) {
    const sx = -Math.sign(cx), sz = -Math.sign(cz);
    for (const deg of [30, 45, 60]) {
      const dx = Math.cos(deg * DEG) * sx, dz = Math.sin(deg * DEG) * sz;
      let t = 0;
      while (t < 60 && clear(cx + dx * (t + 0.5), cz + dz * (t + 0.5))) t += 0.5;
      stroke(shop, ink, cx, cz, cx + dx * t, cz + dz * t, 0.12);
    }
    for (const r of [8, 13]) {
      let prev: [number, number] | null = null;
      for (let j = 0; j <= 18; j++) {
        const a = (j / 18) * 90 * DEG, px = cx + Math.cos(a) * r * sx, pz = cz + Math.sin(a) * r * sz;
        if (prev && clear(px, pz) && clear(prev[0], prev[1])) stroke(shop, ink, prev[0], prev[1], px, pz, 0.1);
        prev = [px, pz];
      }
    }
  }
}

/** Masking tape down the divide from z0 (torn end) to z1, `w` wide, a hair proud of the mat; pickable so units stand on it */
function tapeLine(shop: SetShop, tape: Paint, x: number, z0: number, z1: number, w: number): void {
  const torn: Pt[] = [];
  for (let j = 0; j <= 8; j++) torn.push([x + w / 2 - (j / 8) * w, z0 + (j % 2 ? 0.28 : 0) + hash(j, 7) * 0.12]);
  // the far corners, then the torn edge from -x back to +x
  const poly: Pt[] = [[x + w / 2, z1], [x - w / 2, z1], ...torn.slice().reverse()];
  shop.put(tape, cap(poly, 0.035), undefined, { pick: true });
  const g = plyWall(poly, 0.035, 0, { ply: 99 });
  delete g.c;
  shop.put(tape, g);
}

/** A roll of masking tape lying on its side, axis along x, its foot at (x, y, z) */
function tapeRoll(shop: SetShop, tape: Paint, card: Paint, dark: Paint, x: number, y: number, z: number, r: number, w: number): void {
  // turned up +y, then laid on its side: +y becomes -x, so the foot of the profile sits at x + w/2
  const put = (paint: Paint, f: Profile, off: number) => shop.put(paint, turn(f, 28, 1), at(x + w / 2 - off, y + r, z, 0, 1, 1, 1, 0, 90 * DEG));
  put(tape, new Profile([[0, r], [w, r]]), 0);
  // the cardboard core showing on both faces, its hole dark
  const core = r * 0.62;
  put(card, new Profile([[-0.04, core], [w + 0.04, core]]), 0);
  put(dark, new Profile([[-0.08, core * 0.8], [w + 0.08, core * 0.8]]), 0);
  // a few darker winding lines on the faces
  for (const k of [0.72, 0.82, 0.92]) put(card, new Profile([[-0.015, r * k + 0.05], [w + 0.015, r * k + 0.05]]), 0);
}

/** A screw-top paint pot: a white turned pot, a coloured lid, a drip of its paint down one side */
function paintPot(shop: SetShop, pot: Paint, lid: Paint, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  shop.put(pot, turn(new Profile([[0, r * 0.94], [h * 0.05, r], [h * 0.82, r], [h * 0.86, r * 0.9], [h * 0.9, r * 0.9]]), 22, 2), at(x, y, z, hash(seed, 1) * 6));
  shop.put(lid, turn(new Profile([[0, r * 1.04], [h * 0.26, r * 1.04], [h * 0.3, r * 0.98]]), 22, 1), at(x, y + h * 0.86, z));
  const a = hash(seed, 2) * Math.PI * 2;
  shop.put(lid, box(r * 0.3, h * 0.38, 0.12), at(x + Math.cos(a) * (r + 0.02), y + h * 0.5, z + Math.sin(a) * (r + 0.02), -a + Math.PI / 2));
  shop.put(lid, ballGeo(r * 0.16, 8), at(x + Math.cos(a) * (r + 0.02), y + h * 0.5, z + Math.sin(a) * (r + 0.02), 0, 1, 0.7, 0.4));
}

/** A brush: turned handle, brass ferrule, a tuft of bristle, standing from its foot along a tilt */
function brush(shop: SetShop, handle: Paint, brass: Paint, bristle: Paint, x: number, y: number, z: number, len: number, rx: number, rz: number, ry: number): void {
  const m = at(x, y, z, ry, 1, 1, 1, rx, rz);
  shop.put(handle, turn(new Profile([[0, 0.5], [len * 0.55, 0.62], [len * 0.8, 0.5]]), 12, 2), m);
  shop.put(brass, turn(new Profile([[len * 0.8, 0.5], [len * 0.9, 0.44]]), 12, 1), m);
  shop.put(bristle, turn(new Profile([[len * 0.9, 0.42], [len * 0.96, 0.46], [len, 0.08]]), 12, 2), m);
}

/** An unpainted peg figure blank: ball head on a turned body */
function pegBlank(shop: SetShop, wood: Paint, x: number, y: number, z: number, h: number, seed: number): void {
  const yaw = hash(seed, 3) * 6;
  shop.put(wood, turn(new Profile([[0, h * 0.2], [h * 0.08, h * 0.21], [h * 0.45, h * 0.15], [h * 0.62, h * 0.11], [h * 0.68, h * 0.08]]), 14, 2), at(x, y, z, yaw));
  shop.put(wood, ballGeo(h * 0.17, 12), at(x, y + h * 0.82, z));
}

const design: MapDesign = {
  build({ scene }) {
    const shop = new SetShop(scene, "simwood");
    const p: HousePaints = housePaints(shop);
    const undo = room(shop, { ...WORKSHOP_DAY, haze: 7 });

    // a clear spring sky over a flat horizon: the test floor runs on into it
    const painting = paintBackdrop(scene, "simwood_backdropTex", {
      skyTop: "#4ea8ec", skyLow: "#dff3ff", cloud: "#ffffff", clouds: 8, hills: ["#cfe9f6", "#bfe0ee"],
    });
    backdrop(shop, p, painting, { cz: -4, radius: 132, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 46 });
    workbench(shop, p, BENCH_Y);

    // ---- the cutting mat --------------------------------------------------------------------------------------------
    const grid = gridTexture(scene, "simwood_gridTex");
    const matTop = shop.paint("matTop", rgb(0.5, 0.84, 0.64), { rough: 0.75, texture: grid, tile: 10, glow: 0.1 });
    const matEdge = shop.paint("matEdge", rgb(0.18, 0.5, 0.36), { rough: 0.7, glow: 0.06 });
    const matCore = shop.paint("matCore", rgb(0.96, 0.95, 0.9), { rough: 0.7, glow: 0.06 });
    const ink = shop.paint("matInk", rgb(0.1, 0.34, 0.26), { rough: 0.7, glow: 0.04 });
    testMat(shop, matTop, matEdge, matCore, -MX, MX, -MZ, MZ, 0);
    matPrint(shop, ink, -MX, MX, -MZ, MZ);

    // ---- the tape down the middle -----------------------------------------------------------------------------------
    const tape = shop.paint("tape", rgb(0.97, 0.86, 0.52), { rough: 0.9, glow: 0.1 });
    const card = shop.paint("card", rgb(0.62, 0.44, 0.26), { rough: 0.9, glow: 0.04 });
    const hole = shop.paint("hole", rgb(0.18, 0.12, 0.08), { rough: 0.9, glow: 0 });
    const ROLL_R = 6.5, ROLL_W = 1.2;
    tapeLine(shop, tape, 0, -MZ + 1.5, 52, ROLL_W);
    tapeRoll(shop, tape, card, hole, 0, 0, 52, ROLL_R, ROLL_W);

    // ---- round the mat: the model-maker's things -------------------------------------------------------------------
    // the props' own maple: the house maple also caps the backdrop, whose shadow is put away below
    const maple = shop.paint("propMaple", rgb(1, 0.66, 0.32), { rough: 0.45, grain: 0.35, glow: 0.06 });
    const steel = shop.paint("steel", rgb(0.84, 0.86, 0.9), { rough: 0.3, metal: 0.5, glow: 0.04 });
    const blackInk = shop.paint("blackInk", rgb(0.08, 0.08, 0.09), { rough: 0.4, glow: 0 });
    // a long steel rule lying along the near edge, etched every metre
    const RZ = -MZ - 5;
    shop.put(steel, box(176, 0.22, 4.2), at(-2, BENCH_Y, RZ));
    for (let x = -88, k = 0; x <= 84; x++, k++) {
      const l = k % 10 === 0 ? 2.2 : k % 5 === 0 ? 1.5 : 0.9;
      shop.put(blackInk, box(0.12, 0.02, l), at(x, BENCH_Y + 0.22, RZ + 2.1 - l / 2));
    }
    for (let x = -88, n = 0; x <= 84; x += 10, n++) digits(shop, blackInk, String(n), x + 0.1, RZ - 0.6, 1.3, BENCH_Y + 0.222);

    // a craft knife lying on the bench by the near right corner
    const kx = 108, kz = -48, kyaw = 28 * DEG;
    const knife = (y: number, along: number) => at(0, y, along).multiply(at(kx, BENCH_Y + 1.1, kz, kyaw));
    shop.put(maple, turn(new Profile([[0, 1.0], [2, 1.1], [13, 1.05], [14, 0.8]]), 16, 2), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(knife(0, -10)));
    shop.put(p.brass, turn(new Profile([[0, 1.15], [2.6, 1.15], [3.4, 0.7]]), 16, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(knife(0, 4)));
    for (let j = 0; j < 7; j++) shop.put(p.walnut, turn(new Profile([[0, 1.12], [0.25, 1.12]]), 16, 1), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(knife(0, -8 + j * 1.6)));
    const blade: Pt[] = [[-0.55, 0], [0.55, 0], [0.55, 2.6], [-0.55, 5.2]];
    shop.put(steel, cutout(blade, 0.12), at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(knife(0, 7.4)));

    // a hex pencil on the left margin, sharpened
    const px = -106, pz = -36, pyaw = -14 * DEG;
    const pencil = (along: number) => at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(0, 0, along)).multiply(at(px, BENCH_Y + 1.32, pz, pyaw));
    shop.put(p.ochre, turn(new Profile([[0, 1.3], [30, 1.3]]), 6, 1), pencil(-18));
    shop.put(maple, turn(new Profile([[0, 1.15], [4.5, 0.32]]), 6, 1), pencil(12));
    shop.put(blackInk, turn(new Profile([[0, 0.34], [1.2, 0]]), 6, 1), pencil(16.5));
    shop.put(p.brass, turn(new Profile([[0, 1.36], [2.2, 1.36]]), 12, 1), pencil(-20.2));
    const eraser = shop.paint("eraser", rgb(0.95, 0.66, 0.7), { rough: 0.9, glow: 0.06 });
    shop.put(eraser, turn(new Profile([[0, 1.24], [2.2, 1.2], [2.6, 0.9]]), 12, 1), pencil(-22.8));

    // pots of paint at the back left, lids in the set's chalk colours (never the teams')
    const pot = shop.paint("pot", rgb(0.96, 0.96, 0.94), { rough: 0.3, glow: 0.06 });
    const lids = [p.ochre, p.sage, p.plum, p.leafLight, p.terracotta, shop.paint("lidTeal", rgb(0.2, 0.7, 0.66), { rough: 0.35, glow: 0.07 })];
    const POTS: [number, number, number, number][] = [[50, 74, 6, 8.5], [66, 72, 5, 7], [60, 86, 5.6, 8], [80, 80, 4.6, 6.4], [76, 94, 5, 7.2], [94, 72, 4.2, 6]];
    POTS.forEach(([x, z, r, h], k) => paintPot(shop, pot, lids[k % lids.length], x, BENCH_Y, z, r, h, k));

    // a jar of brushes at the back right: the tallest thing on the bench
    const jar = shop.paint("jarGlass", rgb(0.72, 0.9, 0.92), { rough: 0.08, glow: 0.1, alpha: 0.55 });
    const water = shop.paint("jarWater", rgb(0.36, 0.78, 0.8), { rough: 0.1, glow: 0.12, alpha: 0.7 });
    const JX = -62, JZ = 86, JR = 7, JH = 13;
    shop.put(jar, turn(new Profile([[0, JR * 0.96], [0.4, JR], [JH - 0.6, JR], [JH, JR * 0.92]]), 26, 2), at(JX, BENCH_Y, JZ));
    shop.put(water, turn(new Profile([[0.2, JR * 0.9], [JH * 0.6, JR * 0.92]]), 26, 1), at(JX, BENCH_Y, JZ));
    const bristle = shop.paint("bristle", rgb(0.3, 0.2, 0.12), { rough: 0.8, glow: 0.02 });
    const handles = [p.walnut, maple, p.sage, p.ochre, p.plum];
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2 + 0.3, lean = 8 + hash(j, 4) * 9;
      brush(shop, handles[j % handles.length], p.brass, bristle, JX + Math.cos(a) * 1.8, BENCH_Y + 0.4, JZ + Math.sin(a) * 1.8, 34 + hash(j, 5) * 12,
        Math.sin(a) * lean * DEG, -Math.cos(a) * lean * DEG, 0);
    }

    // a tray of unpainted peg figures on the right, waiting for their turn on the mat
    const TX = -107, TZ = 28, TW = 12, TD = 30;
    shop.put(maple, box(TW, 0.5, TD), at(TX, BENCH_Y, TZ));
    for (const [w, d, ox, oz] of [[TW, 0.6, 0, -TD / 2 + 0.3], [TW, 0.6, 0, TD / 2 - 0.3], [0.6, TD, -TW / 2 + 0.3, 0], [0.6, TD, TW / 2 - 0.3, 0]] as const) {
      shop.put(p.oak, box(w, 1.6, d), at(TX + ox, BENCH_Y, TZ + oz));
    }
    const blank = shop.paint("blankWood", rgb(0.96, 0.8, 0.58), { rough: 0.55, glow: 0.06, grain: 0.3 });
    for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) {
      const k = a * 8 + b;
      if (k === 13) continue;
      pegBlank(shop, blank, TX - 3.6 + a * 3.6, BENCH_Y + 0.5, TZ - 12.3 + b * 3.5, 2.8, k);
    }
    // one blank lies tipped over beside the tray
    const head = ballGeo(0.48, 12);
    for (let q = 1; q < head.p.length; q += 3) head.p[q] += 2.3;
    const fallen = merge(turn(new Profile([[0, 0.56], [0.22, 0.59], [1.26, 0.42], [1.74, 0.31], [1.9, 0.22]]), 14, 2), head);
    shop.put(blank, fallen, at(TX + 8.4, BENCH_Y + 0.58, TZ - 4, 70 * DEG, 1, 1, 1, 0, 90 * DEG));

    // the backdrop's tall plywood back would throw a long shadow over the mat's far half: it casts none
    const meshes = shop.finish();
    const shadows = scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    for (const m of meshes) if (m.material?.name === "simwood_plyEdge" || m.material?.name === "simwood_maple") shadows?.removeShadowCaster(m, false);
    return undo;
  },
};
export default design;
