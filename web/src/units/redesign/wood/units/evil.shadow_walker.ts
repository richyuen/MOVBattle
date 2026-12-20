import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, DEG, Profile, grid, facing, thin, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The snuffer: a skinny ink-black sneak who wears a candle snuffer for a hood. Where he goes the lights go out: the
// enamel cone is pulled down over a face of shadow with two violet slits in it, its long walnut handle sweeps back off
// the cone like a tail, and a thread of smoke still curls from the tip. He creeps on tiptoe with a straight steel
// stiletto pointed ahead of him.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function snuffer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };
  const steel: Stain = { mat: ctx.mat("metal", new Color3(0.86, 0.9, 0.96), { metallic: 0.35, roughness: 0.18, emissive: new Color3(0.12, 0.13, 0.15) }), grain: 0 };

  // a thin ink spindle of a body; an enamel jerkin dipped over it, its hem cut in ragged points
  const body = new Profile([[-0.12, 0.08], [-0.08, 0.1], [0.04, 0.092], [0.16, 0.1], [0.26, 0.115], [0.34, 0.1], [0.4, 0.06], [0.44, 0.045]], u);
  w.put(b.torso, w.ink, turn(body, 18, 3));
  w.put(b.torso, w.team, coat(body, (a) => (-0.11 + 0.05 * Math.pow(Math.abs(Math.sin(a * 2.5)), 4)) * u, k(0.36 * u), 0.012 * u, 40, 8));
  // a leather belt slung low, a brass buckle
  w.put(b.torso, w.leather, coat(body, (a) => (-0.03 + 0.012 * Math.sin(a)) * u, (a) => (0.005 + 0.012 * Math.sin(a)) * u, 0.02 * u, 22, 2));
  w.put(b.torso, w.brass, plate(roundRectPts(0.05 * u, 0.045 * u), 0.016 * u, 0.005 * u), at(0, -0.01 * u, body.r(-0.01 * u) + 0.022 * u));
  w.put(b.hip, w.ink, turn(new Profile([[-0.1, 0], [-0.06, 0.085], [0.02, 0.095], [0.05, 0.08]], u), 14, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.7, 0.038 * u], [0, 0.04 * u], [m.shoulderX * 0.7, 0.038 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.ink, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.ink, w.walnut, 0.045 * u);
    const fa = w.limb(s.el, m.foreArm, 0.034 * u, 0.028 * u, w.ink, w.walnut, 0.036 * u);
    // enamel gauntlet cuffs, flared
    const cuff = new Profile([[-m.foreArm * 0.9, 0.05 * u], [-m.foreArm * 0.86, 0.056 * u], [-m.foreArm * 0.62, 0.04 * u], [-m.foreArm * 0.5, 0.032 * u]]);
    w.put(s.el, w.team, turn(cuff, 12, 2));
    void fa;
    w.fist(s.ha, 0.048 * u, s.sx, w.walnut);
    w.limb(s.hp, m.thigh, 0.046 * u, 0.036 * u, w.walnut, w.ink, 0.05 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.038 * u, 0.028 * u, w.ink, w.walnut, 0.04 * u);
    // soft tiptoe slippers: a long low point
    const y0 = -m.shin + 0.03 * u;
    w.put(s.kn, w.ink, turn(new Profile([[-0.06, 0], [-0.04, 0.045], [0.0, 0.05], [0.07, 0.04], [0.14, 0.018], [0.19, 0]], u), 12, 2), at(0, y0, 0.0, Math.PI / 2, 0, 0, 1, 0.8, 0.7));
    w.ball(s.kn, w.brass, 0.014 * u, 0, y0 + 0.012 * u, 0.13 * u, 6);
  }

  // head: an ink bead in shadow, two violet slits and a thin sly grin
  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.04], [0.0, 0.085], [0.07, 0.13], [0.15, 0.14], [0.22, 0.12], [0.28, 0]], hu);
  w.put(b.neck, w.ink, turn(head, 20, 3));
  const rx = 0.14 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, glow, stroke(head, F([[x * 0.02, 0.1], [x * 0.05, 0.106], [x * 0.085, 0.124]]), leaf(0.026 * hu), e, rx, 8));
  }
  w.put(b.neck, glow, stroke(head, F([[-0.045, 0.052], [-0.01, 0.04], [0.03, 0.044], [0.055, 0.06]]), leaf(0.01 * hu), e, rx, 10));

  // the snuffer: a tall enamel cone pulled right down over the head, open across the face, its point drooping forward
  const cone = new Profile([[-0.02, 0.2], [0.02, 0.205], [0.1, 0.19], [0.2, 0.15], [0.3, 0.1], [0.4, 0.055], [0.47, 0.025], [0.5, 0]], hu);
  const lean = (y: number) => -Math.pow(Math.max(0, y - 0.18 * hu) / hu, 1.6) * 0.9 * hu;
  const hood = at(0, 0.0, -0.015 * hu);
  w.put(b.neck, w.team, hoodWall(cone, 36 * DEG, 0, lean), hood);
  w.put(b.neck, w.ink, hoodWall(cone, 36 * DEG, 0.018 * hu, lean), hood);
  const edge = thin(cone.rows(3).map((y): Pt => [y, cone.r(y)]));
  const o = 36 * DEG;
  const rimPts = [...edge.map(([y, r]) => V(Math.sin(o) * (r - 0.009 * hu), y, Math.cos(o) * (r - 0.009 * hu) - lean(y))), ...[...edge].reverse().slice(1).map(([y, r]) => V(-Math.sin(o) * (r - 0.009 * hu), y, Math.cos(o) * (r - 0.009 * hu) - lean(y)))];
  w.put(b.neck, w.brass, tube(rimPts, k(0.014 * hu), 6), hood);
  const tipP = V(0, 0.5 * hu, -lean(0.5 * hu) - 0.015 * hu);
  w.ball(b.neck, w.brass, 0.03 * hu, tipP.x, tipP.y, tipP.z, 8);
  // its long handle, straight out of the back of the cone, ending in a brass finger ring
  const h0 = V(0, 0.16 * hu, -cone.r(0.16 * hu) + 0.01 * hu);
  const handle = [h0, h0.add(V(0, 0.0, -0.16 * hu)), h0.add(V(0, 0.01 * hu, -0.3 * hu))];
  w.put(b.neck, w.walnut, tube(handle, (t) => (0.024 - 0.008 * t) * hu, 8, 8));
  const ringC = handle[2].add(V(0, 0.0, -0.055 * hu));
  w.put(b.neck, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return ringC.add(V(0, Math.cos(a) * 0.055 * hu, Math.sin(a) * 0.055 * hu)); }), k(0.014 * hu), 6));
  // two short enamel scarf tails streaming back from the throat
  for (const x of [-1, 1]) {
    const s0 = V(x * 0.03 * u, top + 0.04 * u, -0.06 * u);
    // (a part of its own, lifted by his speed and sprung: render/unitLife.ts)
    w.part(b.torso, "sway", s0, { droop: 0.2, side: x }, () => w.put(b.torso, w.team, tube([s0, s0.add(V(x * 0.04 * u, -0.02 * u, -0.12 * u)), s0.add(V(x * 0.05 * u, -0.1 * u, -0.24 * u)), s0.add(V(x * 0.08 * u, -0.12 * u, -0.34 * u))], (t) => (0.035 - 0.02 * t) * u, 8, 12)));
  }
  w.put(b.torso, w.team, turn(new Profile([[m.torso - 0.05 * u, 0.06 * u], [m.torso - 0.02 * u, 0.075 * u], [m.torso + 0.02 * u, 0.07 * u], [m.torso + 0.04 * u, 0.05 * u]]), 16, 1));

  // right hand: a straight steel stiletto, point ahead
  const P = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * u, y * u]);
  const blade = P([[0.04, 0.08], [0.058, 0.15], [0.05, 0.25], [0.026, 0.34], [0.0, 0.4], [-0.026, 0.34], [-0.05, 0.25], [-0.058, 0.15], [-0.04, 0.08]]);
  const roll = 90 * Math.PI / 180;
  const dM = held(0, 0, roll).multiply(Matrix.RotationX(-0.15));
  w.put(b.rightHand, steel, plate(blade, 0.022 * u, 0.008 * u), dM);
  w.put(b.rightHand, w.ink, plate(P([[0.007, 0.1], [0.007, 0.32], [-0.007, 0.32], [-0.007, 0.1]]), 0.026 * u, 0.004 * u), dM);
  const guard = new Profile([[-0.11, 0], [-0.1, 0.022], [-0.06, 0.015], [0.06, 0.015], [0.1, 0.022], [0.11, 0]], u);
  w.put(b.rightHand, w.brass, turn(guard, 10, 2), at(0, 0.08 * u, 0, 0, 0, Math.PI / 2).multiply(held(0, 0, 0)).multiply(Matrix.RotationX(-0.15)));
  const grip = new Profile([[-0.1, 0], [-0.09, 0.024], [-0.07, 0.018], [0.07, 0.02], [0.08, 0.012]], u);
  w.put(b.rightHand, w.walnut, turn(grip, 10, 2), held(0, 0).multiply(Matrix.RotationX(-0.15)));
  w.put(b.rightHand, w.brass, ballGeo(0.028 * u, 8), at(0, 0, -0.1 * u).multiply(Matrix.RotationX(-0.15)));
  w.finish();
}

/** A wall turned round only part of the way, open across the front; points shift forward or back as they rise */
function hoodWall(f: Profile, open: number, inset: number, lean: (y: number) => number, seg = 18): Geo {
  const a0 = open, a1 = Math.PI * 2 - open;
  const ys = thin(f.rows(3).map((y): Pt => [y, f.r(y)]));
  const rows = ys.map(([y, r]) => Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg, q = Math.max(0, r - inset); return new Vector3(Math.sin(a) * q, y, Math.cos(a) * q - lean(y)); }));
  return facing(grid(rows, false), (x, y, z) => (inset > 0 ? [-x, 0, -(z + lean(y))] : [x, 0, z + lean(y)]));
}

function roundRectPts(wd: number, ht: number): Pt[] {
  const r = Math.min(wd, ht) * 0.3, out: Pt[] = [];
  for (const [cx, cy, a0] of [[wd / 2 - r, ht / 2 - r, 0], [-wd / 2 + r, ht / 2 - r, 90], [-wd / 2 + r, -ht / 2 + r, 180], [wd / 2 - r, -ht / 2 + r, 270]] as const) {
    for (let j = 0; j <= 2; j++) { const a = ((a0 + (j / 2) * 90) * Math.PI) / 180; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  }
  return out;
}

void blob;
const design: UnitDesign = { proportions: { scale: 0.88, bulk: 0.78, legLength: 1.08, headSize: 1.05 }, build: snuffer };
export default design;
