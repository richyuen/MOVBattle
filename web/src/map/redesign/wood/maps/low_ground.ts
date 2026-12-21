// Low Ground, Turned wood: "the lino cut". On the model-maker's mint cutting mat lies a printmaker's lino block: a long slab of pale buff lino
// glued on a plywood mount, its middle carved away with a gouge into a sunken floor between two straight-cut slopes, the uncut ends still
// wet with the sunflower ink the brayer just rolled over them. The gouge furrows run down the carved floor, curls of lino lie round the
// block's foot, the brayer rests on its inking plate with the ink rolled out, the gouges lie by the near right corner, and two proofs pulled
// from the block hang pegged on a drying line behind: two yellow ends and a blank middle, pencilled with their edition numbers.
// Layout (kept, map/tabs/low_ground.ts): one slab x -60..60 by |z| <= 22; floor at 0 for |x| <= 10, straight banks up to 7 at |x| 20, flat
// at 7 out to the ends; everything round the slab is void; team 0 places on x -60..-1, team 1 on x 1..60; no colliders.
// Every top height comes from ctx.height; the block stands on the mat far below, so the void reads as a drop to the desk.
import type { Scene, ShadowGenerator } from "@babylonjs/core";
import { DynamicTexture, Matrix, Texture, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, earclip, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  workbench, Profile, type Geo, type HousePaints, type Paint, type Pt,
} from "../set";

// ---- the old builder's numbers -------------------------------------------------------------------------------------
/** the slab (walkable) */
const SX = 60, SZ = 22;
/** the trough's breaks along x */
const BREAKS = [-SX, -20, -10, 10, 20, SX];

/** the lino's underside (the hessian backing), the mat's top, the bench under it */
const LINO_B = -4;
const HESSIAN = 0.6;
const MAT_Y = -11;
const MAT_T = 0.35;
const BENCH_Y = MAT_Y - MAT_T;
/** the mat: x -MX..MX, z -MZ..MZ */
const MX = 110, MZ = 64;
const FRAME = 3;

// ---- textures ------------------------------------------------------------------------------------------------------

/** The mat's print (as the family's): a 10 m tile ruled every metre, the 10 m lines heavier */
function gridTexture(scene: Scene, name: string): DynamicTexture {
  const S = 1024;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  const step = S / 10;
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

/** Gouge furrows: soft parallel grooves running along u (x on the block), each a pale ridge with a shaded valley, faint */
function gougeTexture(scene: Scene, name: string): DynamicTexture {
  const S = 512;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#f2f2f2";
  ctx.fillRect(0, 0, S, S);
  let y = 0, k = 0;
  while (y < S) {
    const w = 22 + Math.floor(hash(k, 501) * 26);
    const h = Math.min(w, S - y);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    const dark = 0.05 + hash(k, 502) * 0.05;
    g.addColorStop(0, `rgba(255,255,255,0.5)`);
    g.addColorStop(0.35, `rgba(255,255,255,0.1)`);
    g.addColorStop(0.75, `rgba(80,80,80,${dark})`);
    g.addColorStop(1, `rgba(60,60,60,${dark * 1.3})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y, S, h);
    y += h; k++;
  }
  // a few short nicks where the gouge dug in
  for (let j = 0; j < 40; j++) {
    const x = hash(j, 503) * S, yy = hash(j, 504) * S, l = 10 + hash(j, 505) * 30;
    ctx.fillStyle = "rgba(70,70,70,0.12)";
    ctx.fillRect(x, yy, l, 2);
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 16;
  return tex;
}

/** Rolled ink: broad brayer passes along u, a fine orange-peel stipple, all faint (multiplies the ink paint) */
function inkTexture(scene: Scene, name: string): DynamicTexture {
  const S = 512;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  // the passes: bands as wide as the roller, each a hair lighter or darker, a faint lap line where two overlap
  for (let b = 0; b < 4; b++) {
    const y0 = (b * S) / 4;
    ctx.fillStyle = `rgba(${hash(b, 511) > 0.5 ? "255,255,255" : "120,100,60"},${0.05 + hash(b, 512) * 0.06})`;
    ctx.fillRect(0, y0, S, S / 4);
    ctx.fillStyle = "rgba(120,90,30,0.05)";
    ctx.fillRect(0, y0, S, 3);
  }
  for (let j = 0; j < 2600; j++) {
    const x = hash(j, 513) * S, y = hash(j, 514) * S, r = 0.8 + hash(j, 515) * 1.6;
    ctx.fillStyle = hash(j, 516) > 0.5 ? "rgba(255,255,255,0.18)" : "rgba(140,100,30,0.12)";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 16;
  return tex;
}

/** Hessian: the jute weave on the lino's back */
function hessianTexture(scene: Scene, name: string): DynamicTexture {
  const S = 128;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#e8e8e8";
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < S; k += 8) {
    ctx.fillStyle = `rgba(90,90,90,${0.2 + hash(k, 521) * 0.15})`;
    ctx.fillRect(k, 0, 3, S);
    ctx.fillStyle = `rgba(255,255,255,${0.2 + hash(k, 522) * 0.2})`;
    ctx.fillRect(0, k + 2, S, 3);
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

// ---- mat helpers (as the family's) -----------------------------------------------------------------------------------

/** A flat printed stroke from (ax, az) to (bx, bz), `w` wide, its foot at y */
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

const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd",
};
/** Seven-segment digits; `draw` lays one stroke in the face's own (u, v) coordinates */
function digitsWith(draw: (au: number, av: number, bu: number, bv: number, t: number) => void, text: string, u: number, v: number, h: number): void {
  const w = h * 0.5, gap = h * 0.28, t = h * 0.12;
  const total = text.length * w + (text.length - 1) * gap;
  [...text].forEach((ch, k) => {
    const x0 = u - total / 2 + k * (w + gap), x1 = x0 + w, vt = v + h / 2, vm = v, vb = v - h / 2;
    const seg: Record<string, [number, number, number, number]> = {
      a: [x0, vt, x1, vt], b: [x1, vt, x1, vm], c: [x1, vm, x1, vb], d: [x0, vb, x1, vb], e: [x0, vm, x0, vb], f: [x0, vt, x0, vm], g: [x0, vm, x1, vm],
    };
    if (ch === "/") { draw(x1, vt, x0, vb, t); return; }
    for (const s of SEGS[ch] ?? "") { const [a, b, c, d] = seg[s]; draw(a, b, c, d, t); }
  });
}

/** The mat: a mint grid top on a thin three-layer slab, its top at y (not ground: nobody stands down here) */
function testMat(shop: SetShop, top: Paint, edge: Paint, core: Paint, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const outline: Pt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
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
  const flat = (au: number, av: number, bu: number, bv: number, t: number) => stroke(shop, ink, au, av, bu, bv, t, yy);
  for (let x = Math.ceil(fx0) + 10, n = 1; x < fx1 - 2; x += 10, n++) {
    digitsWith(flat, String(n), x, fz0 + 2.6, 2.2);
    digitsWith(flat, String(n), x, fz1 - 2.6, 2.2);
  }
}

/** An upright face at z over a profile drawn in (x, y), facing `out` along z */
function uprightFace(profile: Pt[], z: number, out: number): Geo {
  const p = profile.flatMap(([x, y]) => [x, y, z]);
  return facing({ p, i: earclip(profile) }, () => [0, 0, out]);
}

/** A square stick of section t from point a to point b (a string, a wire) */
function stick(shop: SetShop, paint: Paint, a: [number, number, number], b: [number, number, number], t: number, tw = t): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const flatLen = Math.hypot(dx, dz), len = Math.hypot(flatLen, dy);
  if (len < 1e-3) return;
  const m = Matrix.Translation(0, -t / 2, 0).multiply(at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(-dz, dx), 1, 1, 1, 0, Math.atan2(dy, flatLen)));
  shop.put(paint, box(len, t, tw), m);
}

/** A rounded rectangle outline (x, z) */
function roundRect(x0: number, x1: number, z0: number, z1: number, r: number, seg = 5): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cz, a0] of [[x1 - r, z0 + r, -90], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180]] as const) {
    for (let j = 0; j <= seg; j++) { const a = (a0 + (j / seg) * 90) * DEG; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  }
  return out;
}

/** A turned part laid along a direction: `prof` runs from `from` toward `to` (its length is the profile's own) */
function turnedAlong(shop: SetShop, paint: Paint, prof: Profile, from: Vector3, to: Vector3, seg = 16, n = 2): void {
  const d = to.subtract(from).normalize();
  // the lathe's axis is +y: tip it over to d
  const yaw = Math.atan2(d.x, d.z), pitch = Math.acos(Math.max(-1, Math.min(1, d.y)));
  const m = Matrix.RotationX(pitch).multiply(Matrix.RotationY(yaw)).multiply(Matrix.Translation(from.x, from.y, from.z));
  shop.put(paint, turn(prof, seg, n), m);
}

/** A curl of lino peeled by the gouge: a ribbon rolled through most of a turn, lying on y */
function curl(shop: SetShop, paint: Paint, x: number, y: number, z: number, r: number, seed: number): void {
  const turns = 1 + hash(seed, 531) * 0.7, yaw = hash(seed, 532) * Math.PI * 2, len = r * (1.2 + hash(seed, 533) * 1.6);
  const pts: Vector3[] = [];
  for (let j = 0; j <= 10; j++) {
    const t = j / 10, a = t * turns * Math.PI * 2, rr = r * (1 - t * 0.35);
    pts.push(new Vector3(t * len - len / 2, r + Math.sin(a) * rr - r * 0.05, -Math.cos(a) * rr));
  }
  const g = tube(pts, () => r * 0.26, 5);
  shop.put(paint, g, at(x, y, z, yaw, 1, 0.9, 1));
}

// ---- the design --------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, height }) {
    const shop = new SetShop(scene, "lowwood");
    const p: HousePaints = housePaints(shop);
    const undo = room(shop, { ...WORKSHOP_DAY, haze: 7 });
    const h = (x: number) => height(x, 0);

    const painting = paintBackdrop(scene, "lowwood_backdropTex", {
      skyTop: "#4aa6ee", skyLow: "#e0f4ff", cloud: "#ffffff", clouds: 8, hills: ["#d2eaf6", "#bfe2d4"],
    });
    backdrop(shop, p, painting, { cz: -4, radius: 134, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 40 });
    workbench(shop, p, BENCH_Y);

    // ---- the cutting mat on the desk, far below the block -------------------------------------------------------------
    const grid = gridTexture(scene, "lowwood_gridTex");
    const matTop = shop.paint("matTop", rgb(0.5, 0.84, 0.64), { rough: 0.75, texture: grid, tile: 10, glow: 0.1 });
    const matEdge = shop.paint("matEdge", rgb(0.18, 0.5, 0.36), { rough: 0.7, glow: 0.06 });
    const matCore = shop.paint("matCore", rgb(0.96, 0.95, 0.9), { rough: 0.7, glow: 0.06 });
    const ink = shop.paint("matInk", rgb(0.1, 0.34, 0.26), { rough: 0.7, glow: 0.04 });
    testMat(shop, matTop, matEdge, matCore, -MX, MX, -MZ, MZ, MAT_Y);
    matPrint(shop, ink, -MX, MX, -MZ, MZ, MAT_Y);

    // ---- the lino block: buff lino on hessian, glued to a plywood mount -------------------------------------------------
    const gouge = gougeTexture(scene, "lowwood_gougeTex");
    const rolled = inkTexture(scene, "lowwood_inkTex");
    const yellowInk = shop.paint("yellowInk", rgb(1, 0.76, 0.2), { rough: 0.16, texture: rolled, tile: 40, glow: 0.1 });
    const linoFloor = shop.paint("linoFloor", rgb(0.93, 0.83, 0.68), { rough: 0.8, texture: gouge, tile: 16, glow: 0.09 });
    const linoBank = shop.paint("linoBank", rgb(0.86, 0.72, 0.54), { rough: 0.8, texture: gouge, tile: 16, glow: 0.08 });
    // bare lino is matt and pale, so the fight on the sunken floor shows; the ink keeps its wet shine but not the lamp's whole glare
    for (const q of [linoFloor, linoBank]) q.mat.roughness = 0.9;
    yellowInk.mat.roughness = 0.55;
    const linoSide = shop.paint("linoSide", rgb(0.5, 0.34, 0.2), { rough: 0.7, glow: 0.07 });
    const hessian = shop.paint("hessian", rgb(0.72, 0.56, 0.34), { rough: 1, texture: hessianTexture(scene, "lowwood_hessianTex"), tile: 1.2, glow: 0.05 });
    const mount = shop.paint("mountPly", rgb(1, 1, 1), { rough: 0.7, texture: p.grain, tile: 6, glow: 0.05 });

    // the top: one flat panel per stretch between breaks so each crease stays crisp; the uncut ends inked, the carved middle bare
    for (let k = 0; k < BREAKS.length - 1; k++) {
      const a = BREAKS[k], b = BREAKS[k + 1];
      const nx = Math.max(1, Math.round((b - a) / 4)), nz = 11;
      const g: Geo = { p: [], i: [] };
      for (let r = 0; r <= nz; r++) for (let c = 0; c <= nx; c++) {
        const x = a + ((b - a) * c) / nx, z = -SZ + (2 * SZ * r) / nz;
        g.p.push(x, height(x, z), z);
      }
      for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
        const e = r * (nx + 1) + c, f = e + nx + 1;
        g.i.push(e, f, e + 1, e + 1, f, f + 1);
      }
      const ha = h(a), hb = h(b);
      const paint = Math.abs(hb - ha) > 0.01 ? linoBank : ha > 1 ? yellowInk : linoFloor;
      shop.put(paint, facing(g, () => [0, 1, 0]), undefined, { pick: true });
    }
    // the cut sides: the trough's profile on both long faces, plain ends, down to the hessian
    const profile: Pt[] = [[SX, LINO_B], [-SX, LINO_B], ...BREAKS.map((x): Pt => [x, h(x)])];
    shop.put(linoSide, uprightFace(profile, -SZ, -1));
    shop.put(linoSide, uprightFace(profile, SZ, 1));
    for (const s of [-1, 1]) {
      const x = s * SX, top = h(x);
      shop.put(linoSide, facing({ p: [x, LINO_B, -SZ, x, LINO_B, SZ, x, top, SZ, x, top, -SZ], i: [0, 1, 2, 0, 2, 3] }, () => [s, 0, 0]));
    }
    // a thin lip of ink where the brayer rolled over the uncut ends' cut edges
    for (const s of [-1, 1]) for (const zs of [-1, 1]) {
      shop.put(yellowInk, box(SX - 20, 0.22, 0.04), at(s * (SX + 20) / 2, h(SX) - 0.22, zs * (SZ + 0.02)));
    }
    for (const s of [-1, 1]) shop.put(yellowInk, box(0.04, 0.22, SZ * 2), at(s * (SX + 0.02), h(SX) - 0.22, 0));
    const outline: Pt[] = [[-SX, -SZ], [SX, -SZ], [SX, SZ], [-SX, SZ]];
    { const g = plyWall(outline, LINO_B, LINO_B - HESSIAN, { ply: 99 }); delete g.c; shop.put(hessian, g); }
    shop.put(mount, plyWall(outline, LINO_B - HESSIAN, MAT_Y, { ply: 1.3, seed: 3 }));

    // the near face: the printer's pencil register marks and the block's number
    const pencil = shop.paint("pencil", rgb(0.86, 0.84, 0.8), { rough: 0.5, glow: 0.12 });
    const NZ = -SZ;
    for (const x of [-20, -10, 10, 20]) strokeV(shop, pencil, x, h(x) - 0.4, x, LINO_B + 0.6, 0.16, NZ, -1);
    digitsWith((au, av, bu, bv, t) => strokeV(shop, pencil, au, av, bu, bv, t, NZ, -1), "7", -40, 3.2, 2.4);
    digitsWith((au, av, bu, bv, t) => strokeV(shop, pencil, au, av, bu, bv, t, NZ, -1), "7", 40, 3.2, 2.4);
    digitsWith((au, av, bu, bv, t) => strokeV(shop, pencil, au, av, bu, bv, t, NZ, -1), "0", 0, -2.2, 2.0);

    // ---- lino curls round the block's foot (on the mat, off the field) -------------------------------------------------
    const curlPaint = shop.paint("curl", rgb(0.9, 0.76, 0.58), { rough: 0.7, glow: 0.08 });
    for (let k = 0; k < 30; k++) {
      const side = k % 2 ? 1 : -1;
      // heaped thickest below the carved middle
      const u = (hash(k, 541) - 0.5) * 2, x = u * Math.abs(u) * 42;
      const z = side * (SZ + 0.9 + hash(k, 542) * 6);
      curl(shop, curlPaint, x, MAT_Y, z, 0.9 + hash(k, 543) * 0.6, k);
    }

    // ---- the inking plate and the brayer, back left ------------------------------------------------------------------
    const glass = shop.paint("glass", rgb(0.82, 0.92, 0.9), { rough: 0.05, glow: 0.08 });
    const rubber = shop.paint("rubber", rgb(0.16, 0.16, 0.18), { rough: 0.5, glow: 0.02 });
    const steel = shop.paint("steel", rgb(0.84, 0.86, 0.9), { rough: 0.3, metal: 0.5, glow: 0.04 });
    const walnut = p.walnut;
    const GX = -78, GZ = 38, GW = 30, GD = 20, GT = 0.7;
    const gy = MAT_Y + GT;
    shop.put(glass, box(GW, GT, GD), at(GX, MAT_Y, GZ, 4 * DEG));
    // the ink rolled out on the plate: a soft-cornered patch, the squeezed blob at its back
    const patch = roundRect(-10, 8, -6, 6, 2.6).map(([x, z]): Pt => [GX + x + (hash(Math.round(x * 3), 551) - 0.5) * 0.3, GZ + z]);
    shop.put(yellowInk, cap(patch, gy + 0.02));
    shop.put(yellowInk, ballGeo(1.4, 12), at(GX + 10, gy, GZ + 6, 0, 1, 0.45, 1.2));
    // the brayer: an inked roller on the plate, its steel yoke, the turned walnut handle reaching back
    const BX = GX - 1, BZ = GZ - 1, RR = 2.3, RL = 11;
    const ry = gy + 0.02 + RR;
    turnedAlong(shop, rubber, new Profile([[0, RR * 0.9], [0.3, RR], [RL - 0.3, RR], [RL, RR * 0.9]]), new Vector3(BX - RL / 2, ry, BZ), new Vector3(BX + RL / 2, ry, BZ), 24, 1);
    turnedAlong(shop, yellowInk, new Profile([[0, RR + 0.03], [RL - 1.2, RR + 0.03]]), new Vector3(BX - RL / 2 + 0.6, ry, BZ), new Vector3(BX + RL / 2, ry, BZ), 24, 1);
    const yokeY = ry + RR + 1.6;
    for (const s of [-1, 1]) {
      stick(shop, steel, [BX + s * (RL / 2 + 0.5), ry, BZ], [BX + s * (RL / 2 + 0.5), yokeY, BZ + 1.2], 0.36);
      stick(shop, steel, [BX + s * (RL / 2 + 0.5), yokeY, BZ + 1.2], [BX, yokeY + 0.4, BZ + 2.4], 0.36);
      shop.put(steel, turn(new Profile([[0, 0.55], [0.5, 0.55]]), 12, 1), at(BX + s * (RL / 2 + 0.25), ry, BZ, 0, 1, 1, 1, 0, 90 * DEG));
    }
    const hFrom = new Vector3(BX, yokeY + 0.4, BZ + 2.4), hTo = new Vector3(BX, gy + 1.4, BZ + 16);
    stick(shop, steel, [hFrom.x, hFrom.y, hFrom.z], [hFrom.x, hFrom.y - 0.5, hFrom.z + 2.2], 0.4);
    turnedAlong(shop, walnut, new Profile([[0, 0.8], [1.0, 1.0], [6, 1.25], [10.5, 1.15], [12, 0.8], [12.4, 0]]), hFrom.add(new Vector3(0, -0.5, 2.2)), hTo, 16, 2);
    turnedAlong(shop, p.brass, new Profile([[0, 0.95], [0.8, 0.95]]), hFrom.add(new Vector3(0, -0.5, 2.2)), hTo, 16, 1);
    // a tube of block-printing ink, squeezed from the bottom, its cap off
    const tubeMetal = shop.paint("tubeMetal", rgb(0.86, 0.88, 0.9), { rough: 0.25, metal: 0.55, glow: 0.05 });
    const label = shop.paint("label", rgb(0.98, 0.95, 0.86), { rough: 0.5, glow: 0.08 });
    const TX = -96, TZ = 22, TY = 14 * DEG;
    shop.put(tubeMetal, tube([new Vector3(-7, 1.2, 0), new Vector3(-2, 1.3, 0), new Vector3(3, 1.3, 0), new Vector3(6.4, 1.1, 0)], (t) => (t < 0.15 ? 0.6 + t * 4 : 1.2 - Math.max(0, t - 0.85) * 3), 16, 0), at(TX, MAT_Y, TZ, TY, 1, 0.7, 1));
    shop.put(tubeMetal, box(1.2, 0.3, 2.8), at(-7.4, MAT_Y + 0.7, 0).multiply(at(TX, 0, TZ, TY)));
    shop.put(label, box(6, 1.8, 1.9), at(0.4, MAT_Y + 0.12, 0).multiply(at(TX, 0, TZ, TY)));
    shop.put(yellowInk, box(3.2, 1.82, 1.92), at(0.4, MAT_Y + 0.11, 0).multiply(at(TX, 0, TZ, TY)));
    shop.put(yellowInk, turn(new Profile([[0, 0.7], [1.4, 0.7]]), 12, 1), at(6.2, MAT_Y + 0.85, 0, 0, 1, 1, 1, 0, -90 * DEG).multiply(at(TX, 0, TZ, TY)));
    const capPaint = shop.paint("cap", rgb(0.14, 0.14, 0.15), { rough: 0.4, glow: 0.02 });
    shop.put(capPaint, turn(new Profile([[0, 0.9], [2, 0.9], [2.2, 0.7]]), 12, 1), at(TX + 9, MAT_Y, TZ - 5));

    // ---- the gouges, by the near right corner ----------------------------------------------------------------------------
    const maple = shop.paint("propMaple", rgb(1, 0.66, 0.32), { rough: 0.45, grain: 0.35, glow: 0.06 });
    const GOUGES: [number, number, number, Paint][] = [[70, -36, -12, maple], [78, -42, 8, walnut], [64, -46, -28, maple]];
    for (const [x, z, yawDeg, handle] of GOUGES) {
      const yaw = yawDeg * DEG, c = Math.cos(yaw), s = Math.sin(yaw);
      const P = (u: number, y: number) => new Vector3(x + c * u, MAT_Y + y, z - s * u);
      // a mushroom handle lying on its side, the steel shaft running out of its ferrule to the V tip
      turnedAlong(shop, handle, new Profile([[0, 0], [0.4, 1.6], [1.6, 2.1], [3.2, 1.9], [4.4, 1.0], [7.5, 0.8], [8, 0.7]]), P(-8, 1.9), P(0, 1.9), 18, 2);
      turnedAlong(shop, p.brass, new Profile([[0, 0.72], [1.1, 0.66]]), P(-0.2, 1.9), P(2, 1.9), 14, 1);
      turnedAlong(shop, steel, new Profile([[0, 0.34], [6.8, 0.3], [7.4, 0.18]]), P(0.8, 1.9), P(9, 1.4), 10, 1);
    }

    // ---- the proofs, pegged on a drying line behind the block ----------------------------------------------------------------
    const paper = shop.paint("paper", rgb(0.98, 0.97, 0.93), { rough: 0.8, glow: 0.12 });
    const string = shop.paint("string", rgb(0.95, 0.93, 0.86), { rough: 0.9, glow: 0.1 });
    const LZ = 54, LY = MAT_Y + 31, PX = 84;
    for (const s of [-1, 1]) {
      const x = s * PX;
      shop.put(maple, turn(new Profile([[0, 2.6], [0.6, 2.6], [1.4, 1.2], [LY - MAT_Y - 1.2, 0.8], [LY - MAT_Y, 1.1], [LY - MAT_Y + 1.4, 0]]), 16, 2), at(x, MAT_Y, LZ));
    }
    const sag = (x: number) => LY - 1.6 * (1 - (x / PX) ** 2);
    for (let j = 0; j < 12; j++) {
      const xa = -PX + (j / 12) * PX * 2, xb = -PX + ((j + 1) / 12) * PX * 2;
      stick(shop, string, [xa, sag(xa), LZ], [xb, sag(xb), LZ], 0.14);
    }
    // each proof: a sheet with the block's print at 0.3 scale, two yellow ends and the blank carved middle, pencilled under the image
    const SW = 42, SH = 17.5, K = 0.3;
    const graphite = shop.paint("graphite", rgb(0.3, 0.3, 0.32), { rough: 0.5, glow: 0.03 });
    ([[-36, 3, "3/12"], [30, -2, "4/12"]] as const).forEach(([cx, tiltDeg, ed], n) => {
      const top = sag(cx) - 0.3, tilt = tiltDeg * DEG;
      const face = (m: Matrix) => m.multiply(at(0, 0, 0, 0, 1, 1, 1, 0, tilt)).multiply(at(cx, top, LZ));
      shop.put(paper, box(SW, SH, 0.06), face(at(0, -SH, 0)));
      // the print: the inked ends, and a ghost of the floor's edge where the block's cut faces kissed the paper
      const iy = -SH / 2 + 1.4;
      for (const e of [-1, 1]) {
        shop.put(yellowInk, box((SX - 20) * K, SZ * 2 * K, 0.04), face(at(e * (SX + 20) / 2 * K, iy - SZ * K, -0.05)));
      }
      for (const e of [-1, 1]) shop.put(graphite, box(0.08, SZ * 2 * K, 0.03), face(at(e * 10 * K, iy - SZ * K, -0.04)));
      // the edition number under the image's left corner, a scribble of a signature under its right
      const vy = iy - SZ * K - 1.5;
      digitsWith((au, av, bu, bv, t) => {
        const len = Math.hypot(bu - au, bv - av);
        if (len < 1e-3) return;
        shop.put(graphite, box(len, t, 0.03), face(at(0, -t / 2, 0).multiply(at((au + bu) / 2, (av + bv) / 2, -0.05, 0, 1, 1, 1, 0, Math.atan2(bv - av, bu - au)))));
      }, ed, -SX * K + 3, vy, 1.0);
      for (let j = 0; j < 6; j++) {
        const u0 = SX * K - 7 + j * 1.1, u1 = u0 + 1.1, v0 = vy + (j % 2 ? 0.4 : -0.4), v1 = vy + (j % 2 ? -0.4 : 0.4);
        const len = Math.hypot(u1 - u0, v1 - v0);
        shop.put(graphite, box(len, 0.12, 0.03), face(at(0, -0.06, 0).multiply(at((u0 + u1) / 2, (v0 + v1) / 2, -0.05, 0, 1, 1, 1, 0, Math.atan2(v1 - v0, u1 - u0)))));
      }
      // two clothes pegs
      for (const e of [-1, 1]) {
        const pu = e * (SW / 2 - 3);
        shop.put(maple, box(1.1, 4.2, 0.55), face(at(pu, -2.6, -0.32)));
        shop.put(maple, box(1.1, 4.2, 0.55), face(at(pu, -2.6, 0.34)));
        shop.put(steel, box(1.2, 0.5, 1.4), face(at(pu, -1.2, 0)));
      }
      void n;
    });

    // ---- a steel rule along the mat's near edge ---------------------------------------------------------------------
    const blackInk = shop.paint("blackInk", rgb(0.08, 0.08, 0.09), { rough: 0.4, glow: 0 });
    const RZ = -MZ - 5;
    shop.put(steel, box(196, 0.22, 4.2), at(0, BENCH_Y, RZ));
    for (let x = -96, k = 0; x <= 96; x++, k++) {
      const l = k % 10 === 0 ? 2.2 : k % 5 === 0 ? 1.5 : 0.9;
      shop.put(blackInk, box(0.12, 0.02, l), at(x, BENCH_Y + 0.22, RZ + 2.1 - l / 2));
    }

    // the backdrop's tall plywood back would throw a long shadow over the set: it casts none
    const meshes = shop.finish();
    const shadows = scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    for (const m of meshes) if (m.material?.name === "lowwood_plyEdge" || m.material?.name === "lowwood_maple") shadows?.removeShadowCaster(m, false);
    return undo;
  },
};
export default design;
