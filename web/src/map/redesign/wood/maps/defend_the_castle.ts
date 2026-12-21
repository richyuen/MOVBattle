// Defend the Castle, Turned wood: "the cardboard castle craft". On the model-maker's mint cutting mat a child's craft castle is being made:
// a big kraft cardboard box is the castle mound, a sheet of grass-green card pleated like a paper fan climbs to it (its flat folds the
// armies' platforms and ramps, its V folds the chasms between, their feet resting on the mat), and on the box top stand the castle's
// walls cut from grey card with marker-drawn bricks and notched battlements, toilet-roll towers with paper-cone roofs, and a big
// paper-towel keep. Every pleat is dressed as a paper collage: printed leaf paper, a scalloped lace edge, running stitches along its folds,
// torn-paper hills, flowers, butterflies; bunting hangs across the box and banners on the castle's front. Round it on the mat: scissors, a glue stick, a tape roll, a pencil, a spare tube and the card offcuts.
// Layout (kept, map/tabs/defend_the_castle.ts): one sheet x -60..64, |z| <= 30; flat at 0 to x -22, ramps up to 10 at x 14, the forecourt
// and castle floor at 10; V chasms to -40 between the platforms and ramps (box colliders); front walls x 36..39 with an 8 m gate, side
// walls |z| 27..30, the back terrace x 54..64, two 3 x 3 m poles at (29, +-12), all box colliders; everything off the sheet is void.
// Every ground height comes from ctx.height.
import type { Scene, ShadowGenerator } from "@babylonjs/core";
import { DynamicTexture, Matrix, Texture } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing } from "../../../../units/redesign/wood/shop";
import {
  DEG, SetShop, WORKSHOP_DAY, at, backdrop, board, box, cap, cone, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  workbench, earclip, Profile, type Geo, type HousePaints, type Paint, type Pt,
} from "../set";

// ---- the old builder's numbers -------------------------------------------------------------------------------------
const SX0 = -60, SX1 = 64, SZ = 30;
const FOOT = -22, TOP = 14;
const CASTLE = { x0: 36, wall: 3, gate: 4, terrace0: 54 };
const POLES: [number, number][] = [[29, -12], [29, 12]];
/** the card's thickness */
const CT = 0.45;
/** the mat (the V folds' feet rest on it), the bench under it */
const MAT_Y = -40.08;
const MAT_T = 0.35;
const BENCH_Y = MAT_Y - MAT_T;
const MX0 = -104, MX1 = 112, MZ = 66;

// ---- textures ------------------------------------------------------------------------------------------------------

/** The mat's print: a 10 m tile ruled every metre, heavier every 10 (multiplies the mat paint) */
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

/** Card: a smooth paper face with faint fibres and a soft mottle (multiplies the card paint) */
function cardTexture(scene: Scene, name: string): DynamicTexture {
  const S = 512;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#f4f4f4";
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 40; k++) {
    const x = hash(k, 401) * S, y = hash(k, 402) * S, r = 30 + hash(k, 403) * 70, l = 215 + hash(k, 404) * 40;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, `rgba(${l},${l},${l},0.3)`);
      g.addColorStop(1, `rgba(${l},${l},${l},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  for (let k = 0; k < 1400; k++) {
    const x = hash(k, 411) * S, y = hash(k, 412) * S, a = hash(k, 413) * Math.PI, len = 3 + hash(k, 414) * 8;
    const l = hash(k, 415) > 0.5 ? 255 : 200;
    ctx.strokeStyle = `rgba(${l},${l},${l},0.18)`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

/** The flat folds' paper: broad mown stripes a hair apart in tone and tiny printed grass ticks, calm enough to fight on */
function lawnTexture(scene: Scene, name: string): DynamicTexture {
  const S = 512;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = "rgba(120,150,60,0.13)";
  ctx.fillRect(0, 0, S / 2, S);
  for (let k = 0; k < 150; k++) {
    const x = hash(k, 421) * S, y = hash(k, 422) * S, l = 5 + hash(k, 423) * 5;
    ctx.strokeStyle = hash(k, 424) > 0.5 ? "rgba(255,255,255,0.5)" : "rgba(90,120,40,0.2)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x - 4, y - l); ctx.moveTo(x, y); ctx.lineTo(x, y - l * 1.3); ctx.moveTo(x + 2, y); ctx.lineTo(x + 4, y - l); ctx.stroke();
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

/** The upright folds' paper: a printed pattern of paired leaves on stalks, tone on tone, every other column half a step down */
function leafPrint(scene: Scene, name: string): DynamicTexture {
  const S = 512;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle = "#c4c4c4";
  ctx.fillRect(0, 0, S, S);
  const leaf = (x: number, y: number, a: number, l: number, tone: string) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = tone;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.5, -l * 0.42, l, 0); ctx.quadraticCurveTo(l * 0.5, l * 0.42, 0, 0); ctx.fill();
    ctx.restore();
  };
  const C = 4, step = S / C;
  for (let c = 0; c < C; c++) {
    const x = (c + 0.5) * step, off = c % 2 ? step / 2 : 0;
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke();
    for (let r = -1; r <= C; r++) {
      const y = (r + 0.5) * step + off;
      for (const sgn of [-1, 1]) {
        leaf(x, y, sgn > 0 ? -0.6 : Math.PI + 0.6, step * 0.44, "rgba(255,255,255,0.8)");
        leaf(x, y + step / 2, sgn > 0 ? -0.6 : Math.PI + 0.6, step * 0.36, "rgba(120,120,120,0.5)");
      }
    }
  }
  tex.update(true);
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

// ---- small helpers -------------------------------------------------------------------------------------------------

/** A flat printed stroke from (ax, az) to (bx, bz), `w` wide, at y */
function stroke(shop: SetShop, paint: Paint, ax: number, az: number, bx: number, bz: number, w: number, y: number): void {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  if (len < 1e-3) return;
  shop.put(paint, box(len, 0.012, w), at((ax + bx) / 2, y, (az + bz) / 2, Math.atan2(-dz, dx)));
}

/** A square stick of section t from point a to point b */
function stick(shop: SetShop, paint: Paint, a: [number, number, number], b: [number, number, number], t: number, tw = t, pick = false): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const flat = Math.hypot(dx, dz), len = Math.hypot(flat, dy);
  if (len < 1e-3) return;
  const m = Matrix.Translation(0, -t / 2, 0).multiply(at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(-dz, dx), 1, 1, 1, 0, Math.atan2(dy, flat)));
  shop.put(paint, box(len, t, tw), m, { pick });
}

const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd",
};
/** Seven-segment digits printed flat on the mat, read from the near side */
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

/** A disc outline */
function ringPts(r: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return out;
}

/** A grid surface over the columns xs and rows zs, its heights from h; `down` faces it downward (the card's underside) */
function gridGeo(xs: number[], zs: number[], h: (x: number, z: number) => number, down = false, keep: (steep: boolean) => boolean = () => true): Geo {
  const p: number[] = [], i: number[] = [];
  for (const z of zs) for (const x of xs) p.push(x, h(x, z), z);
  const nx = xs.length;
  for (let a = 0; a < zs.length - 1; a++) for (let b = 0; b < nx - 1; b++) {
    const e = a * nx + b, f = e + nx;
    const steep = Math.abs(p[e * 3 + 1] - p[f * 3 + 1]) > 0.3 || Math.abs(p[(e + 1) * 3 + 1] - p[(f + 1) * 3 + 1]) > 0.3;
    if (!keep(steep)) continue;
    i.push(e, f, e + 1, e + 1, f, f + 1);
  }
  return facing({ p, i }, () => [0, down ? -1 : 1, 0]);
}

/** A vertical strip at x between two height runs over zs, facing `out` along x */
function strip(x: number, zs: number[], hi: (z: number) => number, lo: (z: number) => number, out: number): Geo {
  const p: number[] = [], i: number[] = [];
  for (let k = 0; k < zs.length - 1; k++) {
    const z0 = zs[k], z1 = zs[k + 1];
    const a0 = hi(z0), a1 = hi(z1), b0 = lo(z0), b1 = lo(z1);
    if (Math.abs(a0 - b0) < 1e-3 && Math.abs(a1 - b1) < 1e-3) continue;
    const base = p.length / 3;
    p.push(x, a0, z0, x, a1, z1, x, b1, z1, x, b0, z0);
    i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return facing({ p, i }, () => [out, 0, 0]);
}

/** A roll of masking tape lying flat on the mat */
function tapeRollFlat(shop: SetShop, tape: Paint, card: Paint, dark: Paint, x: number, y: number, z: number, r: number, w: number): void {
  shop.put(tape, turn(new Profile([[0, r], [w, r]]), 28, 1), at(x, y, z));
  shop.put(tape, cap(ringPts(r, 28), y + w), at(x, 0, z));
  shop.put(card, cap(ringPts(r * 0.64, 28), y + w + 0.03), at(x, 0, z));
  shop.put(dark, cap(ringPts(r * 0.54, 28), y + w + 0.06), at(x, 0, z));
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "castlewood");
    const p: HousePaints = housePaints(shop);
    const undo = room(shop, { ...WORKSHOP_DAY, haze: 7 });
    const H = height(20, 0);

    const painting = paintBackdrop(scene, "castlewood_backdropTex", {
      skyTop: "#4aa6ee", skyLow: "#def3ff", cloud: "#ffffff", clouds: 8, hills: ["#cbe7f6", "#b9e0d8"],
    });
    backdrop(shop, p, painting, { cx: 4, cz: -4, radius: 138, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 46 });
    workbench(shop, p, BENCH_Y);

    // ---- the cutting mat ---------------------------------------------------------------------------------------------
    const grid = gridTexture(scene, "castlewood_gridTex");
    const matTop = shop.paint("matTop", rgb(0.5, 0.84, 0.64), { rough: 0.75, texture: grid, tile: 10, glow: 0.1 });
    const matEdge = shop.paint("matEdge", rgb(0.18, 0.5, 0.36), { rough: 0.7, glow: 0.06 });
    const matCore = shop.paint("matCore", rgb(0.96, 0.95, 0.9), { rough: 0.7, glow: 0.06 });
    const ink = shop.paint("matInk", rgb(0.1, 0.34, 0.26), { rough: 0.7, glow: 0.04 });
    {
      const outline: Pt[] = [[MX0, -MZ], [MX1, -MZ], [MX1, MZ], [MX0, MZ]];
      shop.put(matTop, cap(outline, MAT_Y));
      const wall = (paint: Paint, a: number, b: number) => { const g = plyWall(outline, a, b, { ply: 99 }); delete g.c; shop.put(paint, g); };
      wall(matEdge, MAT_Y, MAT_Y - MAT_T * 0.36);
      wall(matCore, MAT_Y - MAT_T * 0.36, MAT_Y - MAT_T * 0.64);
      wall(matEdge, MAT_Y - MAT_T * 0.64, MAT_Y - MAT_T);
      const F = 3, fx0 = MX0 + F, fx1 = MX1 - F, fz0 = -MZ + F, fz1 = MZ - F, py = MAT_Y + 0.012;
      stroke(shop, ink, fx0, fz0, fx1, fz0, 0.22, py); stroke(shop, ink, fx0, fz1, fx1, fz1, 0.22, py);
      stroke(shop, ink, fx0, fz0, fx0, fz1, 0.22, py); stroke(shop, ink, fx1, fz0, fx1, fz1, 0.22, py);
      for (let x = Math.ceil(fx0) + 1, k = 1; x < fx1; x++, k++) {
        const l = k % 10 === 0 ? F - 0.5 : k % 5 === 0 ? 1.4 : 0.7, w = l > 1.5 ? 0.16 : 0.1;
        stroke(shop, ink, x, fz0, x, fz0 - l, w, py); stroke(shop, ink, x, fz1, x, fz1 + l, w, py);
      }
      for (let x = Math.ceil(fx0) + 10, n = 1; x < fx1 - 2; x += 10, n++) digits(shop, ink, String(n), x, fz0 + 2.6, 2.2, py);
    }

    // ---- the pleated green card: platforms, ramps and the V folds between ---------------------------------------------
    const cardTex = cardTexture(scene, "castlewood_cardTex");
    const card = shop.paint("greenCard", rgb(0.76, 0.86, 0.46), { rough: 0.8, texture: lawnTexture(scene, "castlewood_lawnTex"), tile: 9, glow: 0.08 });
    card.mat.roughness = 0.85;
    // the card's back is plain white paper, as one-side-coloured craft card is
    const cardUnder = shop.paint("greenCardUnder", rgb(0.92, 0.9, 0.8), { rough: 0.9, texture: cardTex, tile: 9, glow: 0.06 });
    const cardEdge = shop.paint("greenCardEdge", rgb(0.86, 0.9, 0.7), { rough: 0.8, glow: 0.06 });
    const crease = shop.paint("crease", rgb(0.42, 0.58, 0.2), { rough: 0.7, glow: 0.05 });
    const zs: number[] = [];
    for (let z = -SZ; z <= SZ + 1e-6; z += 0.5) zs.push(z);
    // z is held a hair inside the sheet: the layout's lane test is strict, so exactly on |z| 30 it gives the ridge, not the fold's foot
    const zIn = (z: number) => Math.min(SZ - 1e-3, Math.max(-SZ + 1e-3, z));
    const hA = (_x: number, z: number) => height(-41, zIn(z));
    const hB = (x: number, z: number) => height(Math.min(TOP - 1e-4, Math.max(FOOT + 1e-4, x)), zIn(z));
    const xsA = [SX0, -41, FOOT];
    const xsB: number[] = [];
    for (let x = FOOT; x <= TOP + 1e-6; x += 1) xsB.push(x);
    // the flat folds (platforms and ramps) light, the V folds' faces a deeper green, so every pleat reads from above
    const cardFold = shop.paint("greenCardFold", rgb(0.2, 0.54, 0.24), { rough: 0.8, texture: leafPrint(scene, "castlewood_leafTex"), tile: 10, glow: 0.08 });
    shop.put(card, gridGeo(xsA, zs, hA, false, (s) => !s), undefined, { pick: true });
    shop.put(card, gridGeo(xsB, zs, hB, false, (s) => !s), undefined, { pick: true });
    shop.put(cardFold, gridGeo(xsA, zs, hA, false, (s) => s));
    shop.put(cardFold, gridGeo(xsB, zs, hB, false, (s) => s));
    shop.put(cardUnder, gridGeo(xsA, zs, (x, z) => hA(x, z) - CT, true));
    shop.put(cardUnder, gridGeo(xsB, zs, (x, z) => hB(x, z) - CT, true));
    // the fold's change of step at x -22, both faces, and the card's cut end at the front
    shop.put(cardFold, strip(FOOT, zs, (z) => Math.max(hA(0, z), hB(FOOT, z)), (z) => Math.min(hA(0, z), hB(FOOT, z)), -1));
    shop.put(cardFold, strip(FOOT, zs, (z) => Math.max(hA(0, z), hB(FOOT, z)), (z) => Math.min(hA(0, z), hB(FOOT, z)), 1));
    shop.put(cardEdge, strip(SX0, zs, (z) => hA(0, z), (z) => hA(0, z) - CT, -1));
    // score lines along every ridge fold
    for (const zf of [-26, -15, -8, 8, 15, 26]) stroke(shop, crease, SX0 + 0.3, zf, FOOT, zf, 0.16, 0.014);
    for (const zf of [-26, -16, -5, 5, 16, 26]) stick(shop, crease, [FOOT, hB(FOOT, 0) + 0.014, zf], [TOP, H + 0.014, zf], 0.012, 0.16);
    for (const zf of [-26, -16, -5, 5, 16, 26]) stroke(shop, crease, FOOT - 0.08, zf - 0.08 * Math.sign(zf), FOOT + 0.08, zf, 0.16, 0.014);

    // cream running stitches a hand in from every fold's edge, as if the pleats were sewn to the box
    const thread = shop.paint("thread", rgb(0.98, 0.95, 0.82), { rough: 0.8, glow: 0.1 });
    for (const zf of [-26, -15, -8, 8, 15, 26]) {
      const z = zf + (zf === -26 || zf === -8 || zf === 15 ? 0.7 : -0.7);
      for (let x = SX0 + 0.9; x < FOOT - 1; x += 2.1) stroke(shop, thread, x, z, x + 1.2, z, 0.2, 0.016);
    }
    for (const zf of [-26, -16, -5, 5, 16, 26]) {
      const z = zf + (zf === -26 || zf === -5 || zf === 16 ? 0.7 : -0.7);
      for (let x = FOOT + 0.9; x < TOP - 1; x += 2.1) stick(shop, thread, [x, hB(x, 0) + 0.03, z], [x + 1.2, hB(x + 1.2, 0) + 0.03, z], 0.012, 0.2);
    }

    // the card laid flat over the box top: forecourt and castle floor
    const cTop: Pt[] = [[TOP, -SZ], [SX1, -SZ], [SX1, SZ], [TOP, SZ]];
    // a sheet of sand card glued over the box top: the castle's forecourt and courtyard
    const sandCard = shop.paint("sandCard", rgb(0.9, 0.78, 0.54), { rough: 0.8, texture: cardTex, tile: 9, glow: 0.07 });
    shop.put(sandCard, cap(cTop, H), undefined, { pick: true });
    { const g = plyWall(cTop, H, H - CT, { ply: 99 }); delete g.c; shop.put(cardEdge, g); }
    // the fold where the ramps meet the box's top edge
    stroke(shop, crease, TOP, -SZ + 0.2, TOP, SZ - 0.2, 0.14, H + 0.014);

    // ---- the kraft box: the castle mound -------------------------------------------------------------------------------
    const kraft = shop.paint("kraft", rgb(0.78, 0.56, 0.32), { rough: 0.85, texture: cardTex, tile: 14, glow: 0.06 });
    const packTape = shop.paint("packTape", rgb(0.86, 0.66, 0.38), { rough: 0.15, glow: 0.08 });
    const blackInk = shop.paint("blackInk", rgb(0.08, 0.08, 0.09), { rough: 0.4, glow: 0 });
    const BW = SX1 - TOP, BH = H - CT - MAT_Y;
    shop.put(kraft, box(BW, BH, SZ * 2), at((TOP + SX1) / 2, MAT_Y, 0));
    // packing tape down the middle of each face and round the bottom edge
    shop.put(packTape, box(5, BH - 0.2, 0.06), at((TOP + SX1) / 2, MAT_Y + 0.1, -SZ - 0.03));
    shop.put(packTape, box(5, BH - 0.2, 0.06), at((TOP + SX1) / 2, MAT_Y + 0.1, SZ + 0.03));
    shop.put(packTape, box(0.06, BH - 0.2, 5), at(SX1 + 0.03, MAT_Y + 0.1, 0));
    shop.put(packTape, box(BW + 0.12, 3.2, 0.06), at((TOP + SX1) / 2, MAT_Y, -SZ - 0.05));
    // "this way up": two arrows in black marker on the near face, a fragile wine-glass beside them
    const vz = -SZ - 0.06;
    const face = (x0: number, y0: number, x1: number, y1: number, w: number) => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      shop.put(blackInk, box(len, w, 0.04), Matrix.Translation(0, -w / 2, 0).multiply(at((x0 + x1) / 2, (y0 + y1) / 2, vz, 0, 1, 1, 1, 0, Math.atan2(y1 - y0, x1 - x0))));
    };
    for (const ax of [22, 30]) {
      const y0 = MAT_Y + 12, y1 = MAT_Y + 26;
      face(ax, y0, ax, y1, 1.1);
      face(ax - 3.4, y1 - 3.4, ax + 0.35, y1 + 0.35, 1.1);
      face(ax + 3.4, y1 - 3.4, ax - 0.35, y1 + 0.35, 1.1);
    }
    face(14 + 4, MAT_Y + 9, 34 + 2, MAT_Y + 9, 0.7);
    {
      const gx = 52, gy = MAT_Y + 14;
      face(gx - 3, gy + 12, gx + 3, gy + 12, 0.5);
      face(gx - 3, gy + 12, gx - 2.6, gy + 7.4, 0.5);
      face(gx + 3, gy + 12, gx + 2.6, gy + 7.4, 0.5);
      face(gx - 2.6, gy + 7.4, gx, gy + 5.6, 0.5);
      face(gx + 2.6, gy + 7.4, gx, gy + 5.6, 0.5);
      face(gx, gy + 5.6, gx, gy + 1, 0.5);
      face(gx - 2.4, gy + 0.6, gx + 2.4, gy + 0.6, 0.5);
    }

    // ---- the castle: grey card walls, marker bricks, notched battlements ---------------------------------------------
    const greyCard = shop.paint("greyCard", rgb(0.74, 0.74, 0.77), { rough: 0.8, texture: cardTex, tile: 7, glow: 0.07 });
    const marker = shop.paint("marker", rgb(0.24, 0.24, 0.3), { rough: 0.6, glow: 0.02 });
    const tubeKraft = shop.paint("tubeKraft", rgb(0.82, 0.62, 0.38), { rough: 0.8, texture: cardTex, tile: 5, glow: 0.07 });
    const tubeDark = shop.paint("tubeDark", rgb(0.22, 0.14, 0.08), { rough: 0.9, glow: 0 });
    const roofs: Paint[] = [
      shop.paint("roofTeal", rgb(0.1, 0.72, 0.7), { rough: 0.3, glow: 0.08 }),
      shop.paint("roofSun", rgb(1, 0.8, 0.12), { rough: 0.3, glow: 0.08 }),
      shop.paint("roofPink", rgb(0.98, 0.5, 0.74), { rough: 0.3, glow: 0.08 }),
      shop.paint("roofLilac", rgb(0.66, 0.5, 0.92), { rough: 0.3, glow: 0.08 }),
    ];
    const flagLime = shop.paint("flagLime", rgb(0.66, 0.9, 0.2), { rough: 0.4, glow: 0.1 });
    const skewer = shop.paint("skewer", rgb(0.96, 0.84, 0.6), { rough: 0.6, glow: 0.06 });
    type Rect = { x0: number; x1: number; z0: number; z1: number };

    /** Marker bricks on the face of a rect: `side` "x" (the -x face) or "z-" (the -z face) */
    const bricks = (r: Rect, side: "x" | "z-", y0: number, y1: number) => {
      const rowH = 1.6, brick = 3.2;
      const run0 = side === "x" ? r.z0 : r.x0, run1 = side === "x" ? r.z1 : r.x1;
      const put = (a: number, y: number, len: number, along: boolean) => {
        if (side === "x") shop.put(marker, along ? box(0.05, 0.13, len) : box(0.05, len, 0.13), at(r.x0 - 0.03, y, a));
        else shop.put(marker, along ? box(len, 0.13, 0.05) : box(0.13, len, 0.05), at(a, y, r.z0 - 0.03));
      };
      for (let y = y0, row = 0; y < y1 - 0.5; y += rowH, row++) {
        const yTop = Math.min(y + rowH, y1 - 0.3);
        if (y + rowH < y1 - 0.4) put((run0 + run1) / 2, y + rowH, run1 - run0 - 0.3, true);
        const off = row % 2 ? brick / 2 : 0;
        for (let a = run0 + off + brick * 0.75; a < run1 - 0.4; a += brick) put(a, y + 0.1, yTop - y - 0.2, false);
      }
    };
    /** A wall of grey card from the floor to `top` with notched battlements along its length */
    const wall = (r: Rect, top: number) => {
      const w = r.x1 - r.x0, d = r.z1 - r.z0;
      shop.put(greyCard, box(w, top - H, d), at((r.x0 + r.x1) / 2, H, (r.z0 + r.z1) / 2));
      const alongX = w > d, len = alongX ? w : d, n = Math.max(1, Math.floor(len / 3.2));
      const pitch = len / n;
      for (let k = 0; k < n; k++) {
        const c = (alongX ? r.x0 : r.z0) + (k + 0.5) * pitch;
        if (alongX) shop.put(greyCard, box(pitch * 0.55, 1.5, d), at(c, top, (r.z0 + r.z1) / 2));
        else shop.put(greyCard, box(w, 1.5, pitch * 0.55), at((r.x0 + r.x1) / 2, top, c));
      }
    };
    /** A cardboard tube tower: open dark mouth, or a paper cone roof with a flag on a skewer */
    const tower = (x: number, z: number, r: number, top: number, roof: Paint | null, seed: number, flag = true) => {
      shop.put(tubeKraft, turn(new Profile([[0, r], [top - H, r]]), 28, 1), at(x, H, z));
      // the tube's glued spiral seam
      for (let k = 0; k < 10; k++) {
        const y = H + 0.6 + k * ((top - H - 1.2) / 10), a = (k / 10) * Math.PI * 1.2 + hash(seed, 7) * 6;
        shop.put(tubeDark, box(0.12, (top - H - 1.2) / 10 * 1.02, 0.06), at(x + Math.cos(a) * (r + 0.02), y, z + Math.sin(a) * (r + 0.02), -a + Math.PI / 2, 1, 1, 1, 0, 0.5));
      }
      // arrow slits drawn toward the attackers and the near side
      for (const a of [Math.PI, Math.PI * 1.25, Math.PI * 1.5]) {
        const y = H + (top - H) * 0.62;
        shop.put(blackInk, box(0.06, 2.2, 0.5), at(x + Math.cos(a) * (r + 0.03), y, z + Math.sin(a) * (r + 0.03), -a));
      }
      if (roof) {
        cone(shop, roof, x, top, z, r * 2.4, r * 1.32);
        if (flag) {
          const fy = top + r * 2.4 - 0.3;
          shop.put(skewer, box(0.16, 3.4, 0.16), at(x, fy, z));
          shop.put(flagLime, cutout([[0, 0], [2.4, -0.7], [0, -1.4]], 0.08), at(x + 0.08, fy + 3.3, z, hash(seed, 3) * 0.6 - 0.3));
        }
      } else {
        shop.put(tubeDark, cap(ringPts(r * 0.9, 28), top + 0.02), at(x, 0, z));
      }
    };

    const castleRects: Rect[] = [];
    for (const s of [-1, 1]) {
      const zs2 = (a: number, b: number) => (s > 0 ? { z0: a, z1: b } : { z0: -b, z1: -a });
      const near = s < 0;
      const outer: Rect = { x0: CASTLE.x0, x1: CASTLE.x0 + CASTLE.wall, ...zs2(12, SZ) };
      const inner: Rect = { x0: CASTLE.x0, x1: CASTLE.x0 + CASTLE.wall, ...zs2(CASTLE.gate, 12) };
      wall(outer, 18); wall(inner, 15.5);
      bricks(outer, "x", H, 18); bricks(inner, "x", H, 15.5);
      const side = zs2(SZ - CASTLE.wall, SZ);
      const runs: [Rect, number][] = [
        [{ x0: CASTLE.x0 + CASTLE.wall, x1: 44, ...side }, near ? 15 : 18],
        [{ x0: 44, x1: 52, ...side }, near ? 13.5 : 15.5],
        [{ x0: 52, x1: SX1, ...side }, near ? 15 : 18],
      ];
      for (const [r, t] of runs) { wall(r, t); if (near) bricks(r, "z-", H, t); }
      castleRects.push(outer, inner, ...runs.map(([r]) => r));
      // towers: by the gate, at the front and back corners
      tower(CASTLE.x0 + 1.5, s * (CASTLE.gate + 1.5), 1.5, 21, roofs[s > 0 ? 1 : 2], 10 + s);
      tower(CASTLE.x0 + 1.5, s * (SZ - 1.5), 1.5, near ? 19 : 22, roofs[0], 20 + s);
      tower(SX1 - 1.5, s * (SZ - 1.5), 1.5, near ? 19 : 22, roofs[3], 30 + s);
    }
    // the lintel over the gate, a drawn arch on it
    shop.put(greyCard, box(CASTLE.wall, 1.8, CASTLE.gate * 2 + 1.2), at(CASTLE.x0 + 1.5, 15.2, 0));
    for (let k = 0; k <= 8; k++) {
      const z = -CASTLE.gate + (k / 8) * CASTLE.gate * 2;
      shop.put(marker, box(0.05, 0.6, 0.13), at(CASTLE.x0 - 0.03, 15.6, z));
    }
    // the back terrace: a grey card box with battlements and the paper-towel keep on it, two turrets
    const terrace: Rect = { x0: CASTLE.terrace0, x1: SX1, z0: -SZ + CASTLE.wall, z1: SZ - CASTLE.wall };
    shop.put(greyCard, box(terrace.x1 - terrace.x0, 14 - H, terrace.z1 - terrace.z0), at((terrace.x0 + terrace.x1) / 2, H, 0));
    for (let z = terrace.z0 + 1.6; z < terrace.z1 - 1; z += 3.2) shop.put(greyCard, box(1.6, 1.4, 1.7), at(terrace.x0 + 0.8, 14, z + 0.85));
    bricks(terrace, "x", H, 14);
    castleRects.push(terrace);
    tower(59, 0, 4, 31, null, 40);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      shop.put(tubeKraft, box(1.6, 1.6, 1.1), at(59 + Math.cos(a) * 3.55, 31, Math.sin(a) * 3.55, -a + Math.PI / 2));
    }
    shop.put(skewer, box(0.22, 7, 0.22), at(59, 31, 0));
    shop.put(roofs[1], cutout([[0, 0], [4.2, -1.1], [0, -2.2]], 0.1), at(59.1, 37.8, 0, 0.4));
    tower(59, -17, 2.4, 24, roofs[2], 41);
    tower(59, 17, 2.4, 25, roofs[0], 42);

    // the two archer poles on the forecourt: paper-towel tubes with flags
    for (const [x, z] of POLES) tower(x, z, 1.5, 21, null, 50 + z);
    for (const [x, z] of POLES) {
      shop.put(skewer, box(0.16, 4, 0.16), at(x - 0.9, 21, z));
      shop.put(roofs[z > 0 ? 3 : 0], cutout([[0, 0], [2.6, -0.7], [0, -1.4]], 0.08), at(x - 0.82, 24.9, z, 0.2));
    }

    // paper banners glued down the castle's front, a disc on each, and one long pair by the gate
    for (const [z, k, len] of [[-25, 1, 4.6], [-18, 3, 4.6], [-9, 0, 3.4], [9, 3, 3.4], [18, 2, 4.6], [25, 1, 4.6]] as const) {
      const y = Math.abs(z) < 12 ? 14.9 : 16.9, w = 1.3;
      shop.put(roofs[k], cutout([[-w, 0], [-w, -len], [0, -len + 1.1], [w, -len], [w, 0]], 0.1), at(CASTLE.x0 - 0.1, y, z, 90 * DEG));
      shop.put(skewer, box(0.2, 0.2, w * 2 + 0.8), at(CASTLE.x0 - 0.16, y - 0.1, z));
      shop.put(thread, cutout(ringPts(0.62, 16), 0.08), at(CASTLE.x0 - 0.17, y - len * 0.42, z, 90 * DEG));
    }
    // a string of paper bunting swagged across the box's near face
    {
      const span = BW / 4, hang = (x: number) => { const t = ((x - TOP) % span) / span; return H - 1.6 - Math.sin(t * Math.PI) * 2.6; };
      const n = 24;
      for (let k = 0; k < n; k++) {
        const xa = TOP + 0.01 + (k / n) * (BW - 0.02), xb = TOP + 0.01 + ((k + 1) / n) * (BW - 0.02) - 0.001, ya = hang(xa), yb = hang(xb);
        stick(shop, thread, [xa, ya, -SZ - 0.16], [xb, yb, -SZ - 0.16], 0.16);
        const c = (xa + xb) / 2, cy = (ya + yb) / 2;
        shop.put([...roofs, flagLime][(k * 2) % 5], cutout([[-0.85, 0], [0.85, 0], [0, -2.4]], 0.08), at(c, cy, -SZ - 0.2, 0, 1, 1, 1, 0, Math.atan2(yb - ya, xb - xa)));
      }
    }

    // any other collider the layout keeps on the sheet: a grey card block
    for (const o of layout.obstacles) {
      const { x, z } = o.center;
      if (x < TOP && o.type === "box") continue; // the chasms: drops, drawn by the folds
      if (Math.abs(x) > SX1 + 4 || Math.abs(z) > SZ + 4 || x < SX0) continue;
      if (POLES.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.5)) continue;
      if (castleRects.some((r) => x > r.x0 - 0.1 && x < r.x1 + 0.1 && z > r.z0 - 0.1 && z < r.z1 + 0.1)) continue;
      const hx = o.type === "box" ? o.halfX : o.radius, hz = o.type === "box" ? o.halfZ : o.radius;
      shop.put(greyCard, box(hx * 2, 3, hz * 2), at(x, height(x, z), z));
    }

    // ---- paper flowers glued down the near outer fold, the craft's finishing touch --------------------------------------
    {
      const flowerPts = (R: number): Pt[] => Array.from({ length: 40 }, (_, j) => {
        const a = (j / 40) * Math.PI * 2, r = R * (0.62 + 0.38 * Math.abs(Math.cos(a * 2.5)));
        return [Math.cos(a) * r, Math.sin(a) * r] as Pt;
      });
      const petals = [roofs[2], roofs[1], thread, roofs[3]];
      const petalAt = (k: number) => [roofs[1], roofs[2], roofs[3]][k % 3];
      const centre = shop.paint("flowerCentre", rgb(1, 0.62, 0.1), { rough: 0.4, glow: 0.1 });
      // every fold face that looks toward the near side (-z): [x from, x to, its top edge z, its foot z]
      const faces: [number, number, number, number][] = [
        [SX0, FOOT, -26, -30], [SX0, FOOT, -8, -11.5], [SX0, FOOT, 15, 11.5],
        [FOOT, TOP, -26, -30], [FOOT, TOP, -5, -10.5], [FOOT, TOP, 16, 10.5],
      ];
      const spots: [number, number, number, number][] = [];
      faces.forEach(([x0, x1, top, foot], f) => {
        const n = Math.round((x1 - x0) / 4);
        for (let j = 0; j < n; j++) spots.push([x0 + 1.5 + (j + hash(j + f * 40, 501) * 0.6) * ((x1 - x0 - 3) / n), top, foot, f * 40 + j]);
      });
      // the collage: shapes drawn in (x, depth under the ridge) and laid on a fold's slant, `off` proud of it
      const ridge = (x: number, top: number) => height(Math.min(TOP - 1e-3, x), top + 0.6);
      const onFold = (paint: Paint, [, , top, foot]: readonly number[], pts: Pt[], off: number) => {
        const q: number[] = [];
        for (const [x, d] of pts) { const r = ridge(x, top); q.push(x, r - d, top - (top - foot) * (d / (r + 40)) - off); }
        shop.put(paint, facing({ p: q, i: earclip(pts) }, () => [0, 0, -1]));
      };
      const hillLight = shop.paint("hillPaperLight", rgb(0.5, 0.74, 0.24), { rough: 0.8, texture: cardTex, tile: 9, glow: 0.08 });
      const hillDeep = shop.paint("hillPaperDeep", rgb(0.07, 0.42, 0.34), { rough: 0.8, texture: cardTex, tile: 9, glow: 0.08 });
      faces.forEach((fc, f) => {
        const [x0, x1] = fc, outer = fc[2] === -26;
        // the lace along the ridge: a strip of scallops with an eyelet in each
        const n = Math.round((x1 - x0) / 2.4), w = (x1 - x0) / n;
        for (let j = 0; j < n; j++) {
          const a = x0 + j * w, sc: Pt[] = [[a, 0.02], [a + w, 0.02], [a + w, 0.9]];
          for (let q = 1; q < 7; q++) { const t = q / 7; sc.push([a + w * (1 - t), 0.9 + Math.sin(t * Math.PI) * 1.15]); }
          sc.push([a, 0.9]);
          onFold(thread, fc, sc, 0.1);
          onFold(cardFold, fc, ringPts(0.34, 8).map(([x, d]): Pt => [a + w / 2 + x, 1.05 + d]), 0.13);
        }
        // torn-paper hills rolling along the fold, the lighter row behind
        for (const [paint, base, amp, len, ph, off] of [[hillLight, outer ? 15 : 11, 3, 19, outer ? 0 : 2, 0.1], [hillDeep, outer ? 21 : 16, 2.4, 13, outer ? 1 : 3, 0.18]] as const) {
          // in narrow columns, each cut into short steps down the slant, so the paper follows the fold's twist; level across the ramp's foot
          const m = Math.round((x1 - x0) / 1.5), rows = 5, q: number[] = [], idx: number[] = [];
          for (let j = 0; j <= m; j++) {
            const x = x0 + ((x1 - x0) * j) / m, r = ridge(x, fc[2]);
            const yTop = -base + amp * Math.sin((x / len) * Math.PI * 2 + ph) + (hash(Math.round(x * 10), 511) - 0.5) * 0.35;
            for (let a = 0; a <= rows; a++) {
              const y = yTop + ((-39 - yTop) * a) / rows;
              q.push(x, y, fc[2] - (fc[2] - fc[3]) * ((r - y) / (r + 40)) - off);
            }
            if (j) for (let a = 0; a < rows; a++) { const e = (j - 1) * (rows + 1) + a, g = e + rows + 1; idx.push(e, g, e + 1, e + 1, g, g + 1); }
          }
          shop.put(paint, facing({ p: q, i: idx }, () => [0, 0, -1]));
        }
        // paper butterflies between the flowers
        for (let j = 0; j < (outer ? 3 : 1); j++) {
          // half way between two flowers
          const here = spots.filter((sp) => sp[3] >= f * 40 && sp[3] < f * 40 + 40).map((sp) => sp[0]), at0 = outer ? 1 + j * 3 : 4;
          const bx = ((here[at0] ?? x0 + 4) + (here[at0 + 1] ?? x1 - 4)) / 2, d = 4.6 + hash(j + f * 9, 513) * 5, tilt = (hash(j + f, 514) - 0.5) * 0.9;
          const wing = petalAt(j + f);
          const r = ridge(bx, fc[2]), y = r - d, z = fc[2] - (fc[2] - fc[3]) * (d / (r + 40)) - 0.6;
          for (const sgn of [-1, 1]) {
            shop.put(wing, cutout(ringPts(1, 14).map(([u, v]): Pt => [sgn * (1.05 + u * 1.0), 0.6 + v * 0.8]), 0.07), at(bx, y, z, sgn * 0.25, 1, 1, 1, 0, tilt));
            shop.put(wing, cutout(ringPts(1, 12).map(([u, v]): Pt => [sgn * (0.8 + u * 0.7), -0.7 + v * 0.6]), 0.07), at(bx, y, z, sgn * 0.25, 1, 1, 1, 0, tilt));
            shop.put(thread, cutout(ringPts(0.36, 10).map(([u, v]): Pt => [sgn * 1.2 + u, 0.65 + v]), 0.1), at(bx, y, z - 0.03, sgn * 0.25, 1, 1, 1, 0, tilt));
          }
          shop.put(blackInk, box(0.26, 2.2, 0.16), Matrix.Translation(0, -1.1, -0.05).multiply(at(bx, y, z, 0, 1, 1, 1, 0, tilt)));
        }
      });
      for (const [x, top, foot, k] of spots) {
        const r = height(x, top + 0.6), R = 1.2 + hash(k, 502) * 0.9;
        const y = r - 3.5 - hash(k, 503) * 22;
        const z = top - (top - foot) * ((r - y) / (r + 40)) - 0.3;
        shop.put(petals[k % petals.length], cutout(flowerPts(R), 0.1), at(x, y, z, 0, 1, 1, 1, 0, hash(k, 504)));
        shop.put(centre, cutout(ringPts(R * 0.32, 14), 0.1), at(x, y, z - 0.08));
        // a stem of green card down to the next fold
        shop.put(flagLime, box(0.3, 4 + hash(k, 505) * 3, 0.08), at(x, y - 4 - hash(k, 505) * 3, z - 0.95));
        // a pair of leaves on it
        for (const sgn of [-1, 1]) shop.put(flagLime, cutout([[0, 0], [sgn * 0.8, 0.62], [sgn * 1.7, 0.7], [sgn * 0.9, 0.12]], 0.07), at(x, y - 3.2 - (sgn > 0 ? 0.5 : 0), z - 0.99));
      }
    }

    // ---- centre line: a strip of masking tape across the three ramps ------------------------------------------------
    const tape = shop.paint("tape", rgb(0.97, 0.88, 0.56), { rough: 0.9, glow: 0.1 });
    const slope = Math.atan((hB(0.5, 0) - hB(-0.5, 0)) / 1);
    for (const [z0, z1] of [[-26, -16], [-5, 5], [16, 26]]) {
      shop.put(tape, box(1.1, 0.035, z1 - z0 - 0.1), at(0, hB(0, 0) + 0.004, (z0 + z1) / 2, 0, 1, 1, 1, 0, slope), { pick: true });
    }

    // ---- on the mat round the model: the craft things -----------------------------------------------------------------
    const steel = shop.paint("steel", rgb(0.84, 0.86, 0.9), { rough: 0.3, metal: 0.5, glow: 0.04 });
    const orange = shop.paint("handleOrange", rgb(1, 0.52, 0.12), { rough: 0.3, glow: 0.1 });
    // scissors lying open at the front left, a strip of green card half cut beside them
    {
      const sx = -84, sz = -46, yaw = 24 * DEG;
      const place = (g: Geo, dx: number, dz: number, ry: number, y = MAT_Y) => shop.put(steel, g, at(dx, 0, dz, ry).multiply(at(sx, y, sz, yaw)));
      const blade: Pt[] = [[0, -0.9], [24, -0.15], [24.6, 0.25], [0, 0.9]];
      for (const [ry, y] of [[12 * DEG, MAT_Y], [-12 * DEG, MAT_Y + 0.4]] as const) {
        const [t, e] = board(blade, y + 0.4, y);
        delete e.c;
        place(merge2(t, e), 0, 0, ry, 0);
      }
      shop.put(p.brass, turn(new Profile([[0, 0.8], [1, 0.8]]), 16, 1), at(sx, MAT_Y + 0.2, sz));
      for (const s of [-1, 1]) {
        const cx = -5.5, cz = s * 3.4, R = 3, r = 1.9, n = 14;
        for (const half of [0, 1]) {
          const outline: Pt[] = [];
          for (let j = 0; j <= n; j++) { const a = (half + j / n) * Math.PI; outline.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
          for (let j = n; j >= 0; j--) { const a = (half + j / n) * Math.PI; outline.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
          const [t, e] = board(outline, MAT_Y + 0.9, MAT_Y);
          delete e.c;
          shop.put(orange, merge2(t, e), at(0, 0, 0, s * 12 * DEG).multiply(at(sx, 0, sz, yaw)));
        }
        const neck: Pt[] = [[-3, -0.6], [0, -0.5], [0, 0.5], [-3, 0.6]];
        const [t, e] = board(neck, MAT_Y + 0.7, MAT_Y);
        delete e.c;
        shop.put(orange, merge2(t, e), at(0, 0, s * 1.4, s * 12 * DEG).multiply(at(sx, 0, sz, yaw)));
      }
      // the half-cut strip of green card
      const [t, e] = board([[-80, -58], [-48, -56], [-48, -51], [-62, -52.2], [-61, -54], [-80, -53]], MAT_Y + 0.2, MAT_Y);
      delete e.c;
      shop.put(card, t); shop.put(cardEdge, e);
    }
    // offcuts: grey card notched where the battlements were cut, green card triangles
    {
      const notched: Pt[] = [[0, 0], [12, 0], [12, 3], [10.4, 3], [10.4, 1.6], [8.6, 1.6], [8.6, 3], [6.8, 3], [6.8, 1.6], [5, 1.6], [5, 3], [3.2, 3], [3.2, 1.6], [1.4, 1.6], [1.4, 3], [0, 3]];
      for (const [x, z, a] of [[-92, 20, 20], [-78, 34, -15]] as const) {
        const [t, e] = board(notched, MAT_Y + 0.2, MAT_Y);
        delete e.c;
        shop.put(greyCard, merge2(t, e), at(x, 0, z, a * DEG));
      }
      for (const [x, z, a] of [[-86, -24, 10], [-74, -34, 70], [-94, 4, -40]] as const) {
        const [t, e] = board([[0, 0], [7, 0], [3, 5]], MAT_Y + 0.2, MAT_Y);
        delete e.c;
        shop.put(card, t, at(x, 0, z, a * DEG)); shop.put(cardEdge, e, at(x, 0, z, a * DEG));
      }
    }
    // a glue stick standing at the back left, its cap off beside it
    {
      const gx = -84, gz = 44;
      const glueBody = shop.paint("glueBody", rgb(0.6, 0.36, 0.86), { rough: 0.3, glow: 0.08 });
      const white = shop.paint("glueWhite", rgb(0.97, 0.97, 0.95), { rough: 0.3, glow: 0.08 });
      shop.put(glueBody, turn(new Profile([[0, 2.3], [11, 2.3], [11.6, 2.0]]), 24, 2), at(gx, MAT_Y, gz));
      shop.put(white, turn(new Profile([[11.6, 1.9], [13.4, 1.9], [13.8, 1.6]]), 20, 1), at(gx, MAT_Y, gz));
      shop.put(flagLime, turn(new Profile([[3.5, 2.34], [7, 2.34]]), 24, 1), at(gx, MAT_Y, gz));
      shop.put(glueBody, turn(new Profile([[0, 2.45], [5.2, 2.45], [5.6, 2.1]]), 24, 1), at(gx + 8, MAT_Y + 2.45, gz - 3, 0, 1, 1, 1, 0, 90 * DEG));
    }
    // a spare toilet-roll tube lying on its side at the back, and a roll of tape at the back right
    {
      const tx = 26, tz = 50, r = 3.2, w = 9;
      shop.put(tubeKraft, turn(new Profile([[0, r], [w, r]]), 28, 1), at(tx + w / 2, MAT_Y + r, tz, 0, 1, 1, 1, 0, 90 * DEG));
      shop.put(tubeDark, turn(new Profile([[-0.05, r * 0.92], [w + 0.05, r * 0.92]]), 28, 1), at(tx + w / 2, MAT_Y + r, tz, 0, 1, 1, 1, 0, 90 * DEG));
      const tapeRoll = shop.paint("tapeRoll", rgb(0.97, 0.88, 0.56), { rough: 0.9, glow: 0.1 });
      const core = shop.paint("tapeCore", rgb(0.62, 0.44, 0.26), { rough: 0.9, glow: 0.04 });
      tapeRollFlat(shop, tapeRoll, core, tubeDark, 88, MAT_Y, 44, 7, 2.4);
    }
    // a hex pencil at the front right
    {
      const qx = 86, qz = -44, qyaw = 18 * DEG;
      const maple = shop.paint("propMaple", rgb(1, 0.66, 0.32), { rough: 0.45, grain: 0.35, glow: 0.06 });
      const pencil = (along: number) => at(0, 0, 0, 0, 1, 1, 1, 90 * DEG).multiply(at(0, 0, along)).multiply(at(qx, MAT_Y + 1.32, qz, qyaw));
      shop.put(p.ochre, turn(new Profile([[0, 1.3], [30, 1.3]]), 6, 1), pencil(-18));
      shop.put(maple, turn(new Profile([[0, 1.15], [4.5, 0.32]]), 6, 1), pencil(12));
      shop.put(blackInk, turn(new Profile([[0, 0.34], [1.2, 0]]), 6, 1), pencil(16.5));
      shop.put(p.brass, turn(new Profile([[0, 1.36], [2.2, 1.36]]), 12, 1), pencil(-20.2));
      shop.put(roofs[2], turn(new Profile([[0, 1.24], [2.2, 1.2], [2.6, 0.9]]), 12, 1), pencil(-22.8));
    }
    // a paper cone rolled ready for the next tower, lying on the mat
    cone(shop, roofs[3], 74, MAT_Y + 0.01, -30, 6, 2.8);

    const meshes = shop.finish();
    const shadows = scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined;
    for (const m of meshes) if (m.material?.name === "castlewood_plyEdge" || m.material?.name === "castlewood_maple") shadows?.removeShadowCaster(m, false);
    return undo;
  },
};

/** Joins two geos without vertex colours */
function merge2(a: Geo, b: Geo): Geo {
  const base = a.p.length / 3;
  return { p: [...a.p, ...b.p], i: [...a.i, ...b.i.map((q) => q + base)] };
}

export default design;
