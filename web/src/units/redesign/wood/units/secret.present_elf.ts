import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, roundRect, sides } from "../shop";
import { withOwnRandom } from "../../../../physics/random";

// The gift-bringer's helper: a little round fellow whose body is a glossy enamel tree bauble with a brass cap for a
// collar, a giant ribbon bow tied on his head for a hat, pointed ears, candy-striped stockings and curl-toed slippers
// with bells. On his back he carries a tower of wrapped parcels; in one hand an opened present, a tiny toy soldier
// already climbing out of it, in the other the lid he just pulled off. He never fights: he hands out reinforcements.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// how the open gift and its lid sit on the fists (tune by render)
const GIFT = { y: -0.02, z: -0.1, rx: 0, ry: -Math.PI / 2 };
const LID = { y: 0.0, z: -0.085, rx: 0, ry: 0 };

/** A wrapped parcel centred on M: paper, a ribbon cross that runs round it, and optionally a bow on top */
function parcel(w: Workshop, j: TransformNode, M: Matrix, W: number, H: number, D: number, paper: Stain, ribbon: Stain, u: number, bow: boolean): void {
  w.put(j, paper, plate(roundRect(W, H, 0.012 * u, 2), D, 0.008 * u), M);
  const bw = Math.min(W, H) * 0.2;
  w.put(j, ribbon, plate(roundRect(bw, H + 0.008 * u, 0.003 * u, 1), D + 0.008 * u, 0.003 * u), M);
  w.put(j, ribbon, plate(roundRect(W + 0.008 * u, bw, 0.003 * u, 1), D + 0.008 * u, 0.003 * u), M);
  if (bow) bowOn(w, j, Matrix.Translation(0, H / 2 + 0.004 * u, 0).multiply(M), Math.min(W, D) * 0.55, ribbon);
}

/** A ribbon bow standing on top of a point: two loops, two tails and a knot */
function bowOn(w: Workshop, j: TransformNode, M: Matrix, s: number, ribbon: Stain): void {
  const loop: Pt[] = [[0, 0.1], [0.3, 0.45], [0.7, 0.6], [0.9, 0.4], [0.85, 0.05], [0.5, -0.05], [0, -0.1]];
  for (const x of [-1, 1]) {
    w.put(j, ribbon, plate(loop.map(([lx, ly]): Pt => [x * lx * s, ly * s]), 0.22 * s, 0.07 * s), at(0, 0.18 * s, 0, 0, 0, -x * 0.35).multiply(M));
  }
  w.put(j, ribbon, ballGeo(0.2 * s, 8), at(0, 0.15 * s, 0, 0, 0, 0, 1, 0.8, 1).multiply(M));
}

/** A big box centred on M: paper, and a ribbon up each of its four sides, bw wide */
function giftBox(w: Workshop, j: TransformNode, M: Matrix, W: number, H: number, D: number, bw: number, paper: Stain, ribbon: Stain, u: number): void {
  const r = Math.min(0.02 * u, H * 0.2), e = 0.016 * u;
  w.put(j, paper, plate(roundRect(W, H, r, 2), D, r * 0.6), M);
  w.put(j, ribbon, plate(roundRect(bw, H + e, 0.004 * u, 1), D + e, 0.004 * u), M);
  w.put(j, ribbon, plate(roundRect(W + e, H + e, r, 2), bw, 0.004 * u), M);
}

/**
 * The present he throws. The game lets fly a copy of its own present, the one that stood before his chest in the old look, and pops the lid off it where
 * it lands: this one is built on that, to its size, and is never drawn before his chest (his hands are full), only in flight and on the ground until it
 * opens. Its pieces are more than the battle knows of, so they are made on random numbers of their own.
 */
function thrownPresent(ctx: DesignContext): void {
  const held = ctx.body.torso.getChildTransformNodes(true).find((n) => n.name === "presentRoot"), old = held?.getChildMeshes(true) ?? [];
  const floor = old.find((m) => m.name === "presentBox"), lid = old.find((m) => m.name === "presentLid");
  if (!held || !floor || !lid) return;
  const w = new Workshop(ctx), u = w.u, size = (m: typeof lid) => m.getBoundingInfo().boundingBox.extendSize.scale(2);
  const F = size(floor), L = size(lid), foot = floor.position.y - F.y / 2, H = lid.position.y - L.y / 2 - foot, bw = F.x * 0.17;
  giftBox(w, held, at(0, foot + H / 2, 0), F.x, H, F.z, bw, w.team, w.ivory, u);
  // what is seen once the lid is off
  w.put(held, w.ink, plate(roundRect(F.x * 0.88, F.z * 0.88, 0.02 * u, 2), 0.012 * u, 0.004 * u), at(0, foot + H + 0.006 * u, 0, Math.PI / 2));
  giftBox(w, lid, Matrix.Identity(), L.x, L.y, L.z, bw, w.team, w.ivory, u);
  bowOn(w, lid, Matrix.Translation(0, L.y / 2, 0), F.x * 0.36, w.ivory);
  w.finish();
  for (const m of held.getChildMeshes(false)) if (m.name === "wood") { m.layerMask = 0; m.metadata = { ...(m.metadata ?? {}), thrownOnly: true }; }
}

function helper(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const holly: Stain = { mat: ctx.mat("wood", new Color3(0.05, 0.3, 0.1), { roughness: 0.3, emissive: new Color3(0.01, 0.05, 0.02) }), grain: 0 };

  // ---- the body: a glossy enamel tree bauble with a frosted ivory zigzag band, capped in brass at the neck ----
  const R = top * 0.56, c = top * 0.46;
  const baub = new Profile([[c - R, 0], [c - R * 0.75, R * 0.66], [c - R * 0.3, R * 0.95], [c, R], [c + R * 0.4, R * 0.92], [c + R * 0.8, R * 0.6], [c + R * 0.97, R * 0.2], [c + R, 0]]);
  w.put(b.torso, w.team, turn(baub, 22, 3));
  w.put(b.torso, w.ivory, coat(baub, (a) => c - 0.03 * u + 0.035 * u * Math.abs(Math.sin(a * 4)), (a) => c + 0.0 * u + 0.035 * u * Math.abs(Math.sin(a * 4)), 0.008 * u, 40, 2));
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2 + 0.39, y = c + 0.13 * u, r = baub.r(y) + 0.004 * u;
    w.ball(b.torso, w.ivory, 0.016 * u, Math.sin(a) * r, y, Math.cos(a) * r, 6);
  }
  const cap = new Profile([[c + R * 0.9, 0.09 * u], [c + R * 0.92, 0.1 * u], [c + R + 0.05 * u, 0.085 * u], [c + R + 0.06 * u, 0.06 * u]]);
  w.put(b.torso, w.brass, turn(cap, 16, 2));
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2, y = c + R * 0.9 + 0.01 * u;
    w.ball(b.torso, w.brass, 0.014 * u, Math.sin(a) * 0.1 * u, y, Math.cos(a) * 0.1 * u, 5);
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.08, 0], [-0.05, 0.08], [0.03, 0.09], [0.06, 0.06]], u), 14, 2));

  // ---- the pack: shoulder straps and a tower of three wrapped parcels on his back ----
  const bz = -R - 0.02 * u;
  for (const x of [-1, 1]) {
    w.put(b.torso, w.leather, tube([V(x * 0.07 * u, c + R + 0.02 * u, 0.04 * u), V(x * 0.09 * u, c + R * 0.8, R * 0.62), V(x * 0.1 * u, c, R + 0.012 * u), V(x * 0.09 * u, c - R * 0.6, R * 0.8), V(x * 0.08 * u, c - R * 0.8, R * 0.3), V(x * 0.08 * u, c - R * 0.6, bz + 0.02 * u)], k(0.012 * u), 5, 16));
  }
  const p1 = at(0, c - 0.02 * u, bz - 0.11 * u);
  parcel(w, b.torso, p1, 0.36 * u, 0.24 * u, 0.22 * u, w.ivory, w.team, u, false);
  const p2 = at(0.02 * u, c + 0.21 * u, bz - 0.11 * u, 0, 0.25, 0.08);
  parcel(w, b.torso, p2, 0.26 * u, 0.2 * u, 0.2 * u, w.team, w.ivory, u, false);
  const p3 = at(-0.02 * u, c + 0.4 * u, bz - 0.1 * u, 0, -0.3, -0.1);
  parcel(w, b.torso, p3, 0.18 * u, 0.18 * u, 0.16 * u, w.ivory, w.team, u, true);

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.044 * u);
    w.limb(s.el, m.foreArm, 0.03 * u, 0.027 * u, w.maple, w.walnut, 0.034 * u);
    w.fist(s.ha, 0.044 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.048 * u);
    // candy-striped stockings over the shins
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.036 * u, 0.03 * u, w.ivory, w.walnut, 0.04 * u);
    for (let j = 0; j < 4; j++) {
      const y0 = -0.05 * u - j * (m.shin - 0.1 * u) / 4;
      w.put(s.kn, w.team, coat(sh, (a) => y0 - 0.03 * u + 0.012 * u * Math.sin(a), (a) => y0 - 0.012 * u + 0.012 * u * Math.sin(a), 0.005 * u, 12, 1));
    }
    // curl-toed walnut slippers with a brass bell on the curl
    const y0 = -m.shin + 0.03 * u;
    const shoe = new Profile([[-0.05, 0], [-0.04, 0.045], [0.0, 0.05], [0.07, 0.04], [0.12, 0.022], [0.14, 0.012]], u);
    w.put(s.kn, w.walnut, turn(shoe, 12, 2), at(0, y0, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.72));
    const tip = [V(0, y0 - 0.008 * u, 0.13 * u), V(0, y0 + 0.01 * u, 0.18 * u), V(0, y0 + 0.05 * u, 0.19 * u), V(0, y0 + 0.07 * u, 0.16 * u)];
    w.put(s.kn, w.walnut, tube(tip, (t) => (0.014 - 0.008 * t) * u, 6, 8));
    w.ball(s.kn, w.brass, 0.022 * u, 0, y0 + 0.075 * u, 0.15 * u, 8);
  }

  // ---- the opened gift in the left fist: a parcel with its lid gone and a toy soldier climbing out ----
  const L = lr[0], Rt = lr[1];
  const G = at(0, GIFT.y * u, GIFT.z * u, GIFT.rx, GIFT.ry, 0);
  const gs = 0.18 * u;
  parcel(w, L.ha, G, gs, gs, gs, w.team, w.ivory, u, false);
  w.put(L.ha, w.ink, plate(roundRect(gs * 0.86, gs * 0.86, 0.006 * u, 1), 0.006 * u, 0.002 * u), at(0, gs / 2 + 0.006 * u, 0, Math.PI / 2).multiply(G));
  // the soldier: a team shako with a brass badge, a maple face, a little ivory cross-belt
  const SS = 1.45;
  const sd = (x: number, y: number, z: number) => Matrix.Scaling(SS, SS, SS).multiply(at(x * SS, gs / 2 - 0.02 * u + y * SS, z * SS)).multiply(G);
  w.put(L.ha, w.team, turn(new Profile([[0, 0.034], [0.06, 0.036], [0.075, 0.03]], u), 10, 1), sd(0, 0, 0));
  w.put(L.ha, w.ivory, tube([V(-0.03 * u, 0.065 * u, 0.025 * u), V(0.03 * u, 0.01 * u, 0.03 * u)], k(0.007 * u), 4), sd(0, 0, 0));
  w.put(L.ha, w.maple, ballGeo(0.034 * u, 10), sd(0, 0.1 * u, 0));
  for (const x of [-1, 1]) w.put(L.ha, w.ink, tube([V(x * 0.01 * u, 0.105 * u, 0.033 * u), V(x * 0.019 * u, 0.105 * u, 0.03 * u)], k(0.004 * u), 4), sd(0, 0, 0));
  w.put(L.ha, w.team, turn(new Profile([[0.12, 0.03], [0.17, 0.034], [0.175, 0.0]], u), 10, 1), sd(0, 0, 0));
  w.put(L.ha, w.brass, ballGeo(0.012 * u, 6), sd(0, 0.15 * u, 0.033 * u));
  w.put(L.ha, w.walnut, plate(roundRect(0.05 * u, 0.012 * u, 0.004 * u, 1), 0.03 * u, 0.003 * u), sd(0, 0.123 * u, 0.025 * u));

  // ---- the lid in the right fist, bow still on ----
  const Ld = at(0, LID.y * u, LID.z * u, LID.rx, LID.ry, 0);
  parcel(w, Rt.ha, Ld, gs + 0.02 * u, 0.05 * u, gs + 0.02 * u, w.team, w.ivory, u, true);

  // ---- head: a big round bead, pointed ears, eyes creased shut with glee, a red button nose and a giant bow ----
  const hu = u * 1.2;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.15], [0.15, 0.16], [0.24, 0.14], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.16 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1467 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.028, 0.14], [x * 0.058, 0.158], [x * 0.09, 0.142]]), leaf(0.017 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.188], [x * 0.06, 0.2], [x * 0.09, 0.19]]), leaf(0.011 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.028 * hu, 0.02 * hu, e * 0.7, rx));
    // pointed ears that sweep up and out
    const ear = new Profile([[0, 0.045], [0.06, 0.035], [0.13, 0.012], [0.16, 0]], hu);
    w.put(b.neck, w.maple, turn(ear, 8, 2), at(x * 0.145 * hu, 0.15 * hu, -0.01 * hu, 0, 0, -x * 1.05, 1, 1, 0.45));
  }
  w.ball(b.neck, w.rouge, 0.03 * hu, 0, 0.12 * hu, 0.16 * hu, 10);
  w.put(b.neck, w.ink, stroke(head, F([[-0.055, 0.085], [-0.02, 0.064], [0.02, 0.064], [0.055, 0.085]]), leaf(0.013 * hu), e, rx, 10));
  // walnut hair with a curly fringe
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.21 + 0.022 * Math.abs(Math.sin(a * 7)) : 0.1) * hu, k(0.31 * hu), e * 1.4, 34, 5));
  // the hat: a giant ribbon bow tied on top of his head, its tails down to his shoulders
  const bh = at(0, 0.29 * hu, -0.01 * hu, -0.15, 0, 0);
  const big: Pt[] = [[0, 0.03], [0.07, 0.09], [0.16, 0.13], [0.21, 0.09], [0.22, 0.0], [0.19, -0.06], [0.1, -0.05], [0, -0.03]];
  for (const x of [-1, 1]) {
    w.put(b.neck, w.team, plate(big.map(([lx, ly]): Pt => [x * lx * hu, ly * hu]), 0.08 * hu, 0.03 * hu), at(0, 0.03 * hu, 0, 0, 0, -x * 0.28).multiply(bh));
    w.put(b.neck, w.team, tube([V(x * 0.02 * hu, 0.0, -0.04 * hu), V(x * 0.1 * hu, -0.08 * hu, -0.12 * hu), V(x * 0.14 * hu, -0.2 * hu, -0.14 * hu), V(x * 0.15 * hu, -0.3 * hu, -0.12 * hu)], (t) => (0.022 - 0.008 * t) * hu, 6, 10), bh);
  }
  w.put(b.neck, w.team, ballGeo(0.05 * hu, 10), at(0, 0.03 * hu, 0).multiply(bh));
  // a sprig of holly in the knot
  for (const x of [-1, 1]) w.put(b.neck, holly, plate(F([[0, 0.0], [0.03, 0.02], [0.07, 0.015], [0.09, 0.0], [0.07, -0.015], [0.03, -0.02]]).map(([lx, ly]): Pt => [x * lx, ly]), 0.008 * hu, 0.003 * hu), at(0, 0.04 * hu, 0.04 * hu, 0, 0, x * 0.4).multiply(bh));
  for (const [x, y] of [[-0.014, 0.0], [0.014, 0.004], [0, 0.022]]) w.put(b.neck, w.rouge, ballGeo(0.016 * hu, 6), at(x * hu, (0.05 + y) * hu, 0.06 * hu).multiply(bh));

  w.finish();
  withOwnRandom(() => thrownPresent(ctx));
}

const design: UnitDesign = { proportions: { scale: 0.8, bulk: 0.9, headSize: 1.2, legLength: 0.85 }, build: helper };
export default design;
