// Simulation, Turned wood: "the battle plan". Before a toy army is painted it is test-fought on paper: a big sheet of cream squared paper is
// taped by its corners to the model-maker's mint cutting mat, a strip of masking tape pulled off its roll splits it down the middle, and the plan
// of the fight is sketched on it in soft pencil: rows of crosses on one side, rows of rings on the other, sweeping arrows between, a tea-mug
// ring where the mug stood. Round it stand the model-maker's things: the mug, a steel rule, a craft knife, a hex pencil, pots of paint, a jar of
// brushes, dice, crumpled plans that did not work and a tray of unpainted peg figures waiting their turn.
// The sheet is pale, warm and nearly plain on purpose: both teams' enamel and their shadows are the strongest thing on it.
// Layout (kept): campaign.simulation's bare plane, no colliders, no hazards (its centre void is dropped by map/tabs/simulation.ts), the two
// half zones x -75..-5 and 5..75 by z -40..40, the dividing line along x = 0.
// The simulation family (bridge, hill, corridor, defend_the_castle, high_ground, low_ground) can reuse the mat kit below: `testMat` for any
// rectangle of grid floor, `tapeLine` for the divide, `matPrint` for the ruler ticks, and the edge props.
import type { Scene, ShadowGenerator } from "@babylonjs/core";
import { DynamicTexture, Texture, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, merge, paintBackdrop, plyWall, rgb, room, turn,
  workbench, Profile, type Geo, type HousePaints, type Paint, type Pt,
} from "../set";

/** the mat: x -MX..MX, z -MZ..MZ */
const MX = 96, MZ = 62;
const MAT_T = 0.35;
/** the mat lies a paper's thickness under the ground, the plan's sheet on it at 0 */
const MAT_Y = -0.1;
const BENCH_Y = MAT_Y - MAT_T;
/** the sheet of squared paper: past every placement zone */
const PX = 81, PZ = 46;
/** the printed frame line, inset from the mat's edge; the ruler ticks run in the band outside it */
const FRAME = 3;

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

/** The plan's squared paper: faint warm rules every metre, a little firmer every five, over a soft paper mottle (multiplies the paper paint) */
function paperTexture(scene: Scene, name: string): DynamicTexture {
  const S = 1024;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 34; k++) {
    const x = hash(k, 401) * S, y = hash(k, 402) * S, r = 70 + hash(k, 403) * 130;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, "rgba(222,206,172,0.06)");
      g.addColorStop(1, "rgba(214,196,160,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  const step = S / 10;
  for (let k = 0; k < 10; k++) {
    const firm = k % 5 === 0;
    ctx.fillStyle = firm ? "rgba(178,150,108,0.55)" : "rgba(196,172,134,0.34)";
    const w = firm ? 4 : 2, p = Math.round(k * step);
    ctx.fillRect(p, 0, w, S);
    ctx.fillRect(0, p, S, w);
  }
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
function matPrint(shop: SetShop, ink: Paint, x0: number, x1: number, z0: number, z1: number, py: number): void {
  const fx0 = x0 + FRAME, fx1 = x1 - FRAME, fz0 = z0 + FRAME, fz1 = z1 - FRAME;
  stroke(shop, ink, fx0, fz0, fx1, fz0, 0.22, py); stroke(shop, ink, fx0, fz1, fx1, fz1, 0.22, py);
  stroke(shop, ink, fx0, fz0, fx0, fz1, 0.22, py); stroke(shop, ink, fx1, fz0, fx1, fz1, 0.22, py);
  // ticks every metre from the frame outward: 0.6 m, 1.2 m at 5, the full band at 10
  const tick = (k: number) => (k % 10 === 0 ? FRAME - 0.5 : k % 5 === 0 ? 1.4 : 0.7);
  for (let x = Math.ceil(fx0), k = 0; x <= fx1; x++, k++) {
    const l = tick(x - Math.ceil(fx0)), w = l > 1.5 ? 0.16 : 0.1;
    stroke(shop, ink, x, fz0, x, fz0 - l, w, py); stroke(shop, ink, x, fz1, x, fz1 + l, w, py);
  }
  for (let z = Math.ceil(fz0); z <= fz1; z++) {
    const l = tick(z - Math.ceil(fz0)), w = l > 1.5 ? 0.16 : 0.1;
    stroke(shop, ink, fx0, z, fx0 - l, z, w, py); stroke(shop, ink, fx1, z, fx1 + l, z, w, py);
  }
  // numbers every 10 m just inside the frame, along the near and far edges
  for (let x = Math.ceil(fx0) + 10, n = 1; x < fx1 - 2; x += 10, n++) {
    digits(shop, ink, String(n), x, fz0 + 2.6, 2.2, py);
    digits(shop, ink, String(n), x, fz1 - 2.6, 2.2, py);
  }
  // corner angle lines (30, 45, 60 degrees) and protractor arcs, stopped short of the paper
  const clear = (x: number, z: number) => Math.abs(x) > PX + 0.5 || Math.abs(z) > PZ + 0.5;
  for (const [cx, cz] of [[fx0, fz0], [fx1, fz0], [fx0, fz1], [fx1, fz1]] as const) {
    const sx = -Math.sign(cx), sz = -Math.sign(cz);
    for (const deg of [30, 45, 60]) {
      const dx = Math.cos(deg * DEG) * sx, dz = Math.sin(deg * DEG) * sz;
      let t = 0;
      while (t < 60 && clear(cx + dx * (t + 0.5), cz + dz * (t + 0.5))) t += 0.5;
      stroke(shop, ink, cx, cz, cx + dx * t, cz + dz * t, 0.12, py);
    }
    for (const r of [8, 13]) {
      let prev: [number, number] | null = null;
      for (let j = 0; j <= 18; j++) {
        const a = (j / 18) * 90 * DEG, px = cx + Math.cos(a) * r * sx, pz = cz + Math.sin(a) * r * sz;
        if (prev && clear(px, pz) && clear(prev[0], prev[1])) stroke(shop, ink, prev[0], prev[1], px, pz, 0.1, py);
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

/** A pencil line along points on the paper: one flat ribbon, `w` wide, swelling and thinning a little as a hand's does */
function sketch(shop: SetShop, paint: Paint, pts: Pt[], w: number, y: number, seed = 0): void {
  const p: number[] = [], i: number[] = [];
  pts.forEach(([x, z], k) => {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, hw = (w / 2) * (0.82 + hash(k, seed + 71) * 0.36);
    p.push(x - (dz / l) * hw, y, z + (dx / l) * hw, x + (dz / l) * hw, y, z - (dx / l) * hw);
    if (k) { const e = (k - 1) * 2; i.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); }
  });
  shop.put(paint, facing({ p, i }, () => [0, 1, 0]));
}

/** Points along an arc of an ellipse, with a hand's wobble */
function arcPts(cx: number, cz: number, rx: number, rz: number, a0: number, a1: number, n: number, wob = 0, seed = 0): Pt[] {
  return Array.from({ length: n + 1 }, (_, j): Pt => {
    const a = (a0 + ((a1 - a0) * j) / n) * DEG, q = 1 + (hash(j, seed + 81) - 0.5) * wob;
    return [cx + Math.cos(a) * rx * q, cz + Math.sin(a) * rz * q];
  });
}

/** A sweeping arrow from a to b, bowed sideways by `bow`, in long pencil dashes, its head two strokes */
function planArrow(shop: SetShop, paint: Paint, a: Pt, b: Pt, bow: number, w: number, y: number, seed: number): void {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
  const P = (t: number): Pt => [a[0] + dx * t + nx * bow * 4 * t * (1 - t), a[1] + dz * t + nz * bow * 4 * t * (1 - t)];
  const dashes = Math.max(3, Math.round(l / 5));
  for (let k = 0; k < dashes; k++) {
    const t0 = k / dashes, t1 = k === dashes - 1 ? 1 : (k + 0.68) / dashes;
    sketch(shop, paint, Array.from({ length: 5 }, (_, j) => P(t0 + ((t1 - t0) * j) / 4)), w, y, seed + k);
  }
  const [ex, ez] = P(1), [qx, qz] = P(0.94), ang = Math.atan2(ez - qz, ex - qx);
  for (const s of [-1, 1]) sketch(shop, paint, [[ex, ez], [ex - Math.cos(ang + s * 0.5) * 3.6, ez - Math.sin(ang + s * 0.5) * 3.6]], w * 1.1, y, seed);
}

/** A crumpled ball of paper: a faceted ball knocked about */
function crumpled(shop: SetShop, paint: Paint, x: number, y: number, z: number, r: number, seed: number): void {
  const N = 9, M = 6, p: number[] = [], i: number[] = [];
  const pt = (a: number, b: number): [number, number, number] => {
    const th = (b / M) * Math.PI, ph = ((a % N) / N) * Math.PI * 2;
    const q = r * (0.78 + hash((a % N) * 13 + b * 7 + seed * 31, 91) * 0.4) * (b === 0 || b === M ? 0.85 : 1);
    return [Math.sin(th) * Math.cos(ph) * q, Math.cos(th) * q, Math.sin(th) * Math.sin(ph) * q];
  };
  const tri = (...v: [number, number, number][]) => { const e = p.length / 3; for (const c of v) p.push(...c); i.push(e, e + 1, e + 2); };
  for (let a = 0; a < N; a++) for (let b = 0; b < M; b++) {
    const A = pt(a, b), B = pt(a + 1, b), C = pt(a + 1, b + 1), D = pt(a, b + 1);
    if (b > 0) tri(A, B, C);
    if (b < M - 1) tri(A, C, D);
  }
  shop.put(paint, facing({ p, i }, (px, py, pz) => [px, py, pz]), at(x, y + r * 0.82, z, hash(seed, 92) * 6));
}

/** A die with pips on its top and two near faces */
function die(shop: SetShop, body: Paint, pip: Paint, x: number, y: number, z: number, s: number, ry: number): void {
  block(shop, body, x, y, z, s, s, s, ry);
  const m = at(x, y, z, ry), r = s * 0.1, q = s * 0.26;
  const dot = (g: Geo, dx: number, dy: number, dz: number) => shop.put(pip, g, at(dx, dy, dz).multiply(m));
  for (const [u, v] of [[-q, -q], [q, q], [0, 0], [-q, q], [q, -q]]) dot(ballGeo(r, 8), u, s - r * 0.6, v);
  for (const [u, v] of [[-q, -q], [0, 0], [q, q]]) dot(ballGeo(r, 8), u, s / 2 + v, -s / 2 + r * 0.6);
  for (const [u, v] of [[-q, q], [q, -q]]) { dot(ballGeo(r, 8), s / 2 - r * 0.6, s / 2 + v, u); dot(ballGeo(r, 8), -s / 2 + r * 0.6, s / 2 + v, u); }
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
    testMat(shop, matTop, matEdge, matCore, -MX, MX, -MZ, MZ, MAT_Y);
    matPrint(shop, ink, -MX, MX, -MZ, MZ, MAT_Y + 0.012);

    // ---- the plan: a sheet of squared paper, its corners taped to the mat -------------------------------------------------
    const paper = shop.paint("planPaper", rgb(0.95, 0.88, 0.72), { rough: 1, texture: paperTexture(scene, "simwood_paperTex"), tile: 10, glow: 0.08 });
    // paper is matt: at the house gloss the lamp laid a pale glare over a quarter of the sheet
    paper.mat.roughness = 0.95;
    matTop.mat.roughness = 0.8;
    const paperEdge = shop.paint("paperEdge", rgb(0.97, 0.93, 0.82), { rough: 0.9, glow: 0.08 });
    const sheetPts: Pt[] = [[-PX, -PZ], [PX, -PZ], [PX, PZ], [-PX, PZ]];
    shop.put(paper, cap(sheetPts, 0), undefined, { pick: true });
    { const g = plyWall(sheetPts, 0, MAT_Y, { ply: 99 }); delete g.c; shop.put(paperEdge, g); }
    // washi tape over each corner, two colours, a paler stripe down the middle
    const washi = [shop.paint("washiLemon", rgb(1, 0.78, 0.16), { rough: 0.6, glow: 0.1 }), shop.paint("washiPink", rgb(0.96, 0.46, 0.62), { rough: 0.6, glow: 0.1 })];
    ([[-1, -1, 0], [1, -1, 1], [1, 1, 0], [-1, 1, 1]] as const).forEach(([sx, sz, k]) => {
      const m = at(sx * (PX - 3.4), 0.004, sz * (PZ - 3.4), sx * sz * 45 * DEG);
      shop.put(washi[k], box(16, 0.03, 4.4), m);
      for (let j = -4; j <= 4; j++) shop.put(paperEdge, box(0.6, 0.035, 4.4), at(j * 1.75, 0, 0).multiply(m));
    });

    // ---- the plan itself, in soft brown pencil: pale enough that a red or blue figure always beats it -----------------------
    const lead = shop.paint("softPencil", rgb(0.6, 0.47, 0.33), { rough: 1, glow: 0.06 });
    const tea = shop.paint("teaStain", rgb(0.74, 0.58, 0.36), { rough: 1, glow: 0.07 });
    for (const q of [lead, tea]) q.mat.roughness = 0.95;
    const LY = 0.014;
    // the ring in the middle where the armies are to meet
    sketch(shop, lead, arcPts(0, 0, 11, 11, 4, 176, 40, 0.012, 1), 0.3, LY, 1);
    sketch(shop, lead, arcPts(0, 0, 11, 11, 184, 356, 40, 0.012, 2), 0.3, LY, 2);
    // the ranks: crosses on the left, rings on the right, in blocks of four by three
    for (const [bx, bz] of [[-52, 26], [-60, 0], [-52, -26]] as const) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) {
      const x = bx + (a - 1) * 5, z = bz + (b - 1.5) * 4.4, r = 1.25, k = a * 4 + b + bz;
      const j = (hash(k, 95) - 0.5) * 0.5;
      sketch(shop, lead, [[x - r, z - r + j], [x + r, z + r]], 0.36, LY, k);
      sketch(shop, lead, [[x - r, z + r], [x + r + j, z - r]], 0.36, LY + 0.001, k + 5);
      sketch(shop, lead, arcPts(-x, z, 1.4, 1.4, 20, 372, 14, 0.08, k), 0.34, LY, k);
    }
    // the two flanks sweep round, the centres go straight in
    for (const s of [-1, 1]) {
      planArrow(shop, lead, [s * 50, 0], [s * 15, 0], 0, 0.5, LY, 10 + s);
      planArrow(shop, lead, [s * 43, 28], [s * 12, 11], s * 6, 0.5, LY, 20 + s);
      planArrow(shop, lead, [s * 43, -28], [s * 12, -11], -s * 6, 0.5, LY, 30 + s);
    }
    // where the mug stood: two rings of tea, not quite closed, and a few drops
    sketch(shop, tea, arcPts(27, 33, 5.2, 5.2, 30, 372, 44, 0.02, 3), 0.75, LY, 3);
    sketch(shop, tea, arcPts(-26, -36, 5.2, 5.2, -60, 200, 36, 0.02, 4), 0.6, LY, 4);
    for (const [x, z, r] of [[34, 36, 0.6], [35.5, 34, 0.35], [-19.5, -38, 0.45]]) shop.put(tea, cap(arcPts(x, z, r, r, 0, 330, 11), LY));

    // ---- the tape down the middle -----------------------------------------------------------------------------------
    const tape = shop.paint("tape", rgb(0.97, 0.86, 0.52), { rough: 0.9, glow: 0.1 });
    const card = shop.paint("card", rgb(0.62, 0.44, 0.26), { rough: 0.9, glow: 0.04 });
    const hole = shop.paint("hole", rgb(0.18, 0.12, 0.08), { rough: 0.9, glow: 0 });
    const ROLL_R = 6.5, ROLL_W = 1.2;
    tapeLine(shop, tape, 0, -PZ - 4, 52, ROLL_W);
    tapeRoll(shop, tape, card, hole, 0, MAT_Y, 52, ROLL_R, ROLL_W);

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

    // the mug of tea that left its ring, steam-free, at the back
    const mug = shop.paint("mug", rgb(0.98, 0.82, 0.3), { rough: 0.2, glow: 0.08 });
    const brew = shop.paint("brew", rgb(0.5, 0.27, 0.1), { rough: 0.1, glow: 0.05 });
    const UX = 27, UZ = 72, UR = 6, UH = 11;
    shop.put(mug, turn(new Profile([[0, UR * 0.92], [0.3, UR], [UH, UR * 1.02], [UH, UR * 0.9], [UH * 0.5, UR * 0.88]]), 26, 1), at(UX, BENCH_Y, UZ));
    shop.put(pot, turn(new Profile([[UH * 0.36, UR * 1.012], [UH * 0.52, UR * 1.016]]), 26, 1), at(UX, BENCH_Y, UZ));
    shop.put(brew, cap(arcPts(UX, UZ, UR * 0.9, UR * 0.9, 0, 345, 23), BENCH_Y + UH - 1.4));
    shop.put(mug, tube([new Vector3(UX - UR * 0.9, BENCH_Y + UH - 2.2, UZ), new Vector3(UX - UR - 3.2, BENCH_Y + UH - 2.8, UZ), new Vector3(UX - UR - 3.4, BENCH_Y + 4, UZ), new Vector3(UX - UR * 0.9, BENCH_Y + 2.6, UZ)], () => 0.8, 10, 14));

    // plans that did not work, crumpled and thrown behind the sheet
    const BALLS: [number, number, number][] = [[-30, 56, 3.2], [-24, 60, 2.4], [-38, 70, 3.6], [14, 57, 2.6], [-14, 72, 3], [88, 52, 2.8], [-89, 50, 3], [-90, -20, 2.4], [89, -6, 2.6]];
    BALLS.forEach(([x, z, r], k) => crumpled(shop, paperEdge, x, Math.abs(x) < MX && z < MZ ? MAT_Y : BENCH_Y, z, r, k));

    // the dice that decide a draw
    die(shop, washi[0], blackInk, 40, MAT_Y, 54, 4.6, 24 * DEG);
    die(shop, pot, blackInk, 47.5, MAT_Y, 55.5, 4.6, -14 * DEG);
    die(shop, lids[5], blackInk, -88, MAT_Y, 12, 4.2, 35 * DEG);

    // the backdrop's tall plywood back would throw a long shadow over the mat's far half: it casts none
    const meshes = shop.finish();
    const shadows = scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    for (const m of meshes) if (m.material?.name === "simwood_plyEdge" || m.material?.name === "simwood_maple") shadows?.removeShadowCaster(m, false);
    return undo;
  },
};
export default design;
