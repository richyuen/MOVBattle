import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The valkyrie: a whirligig girl. A slim spindle hung under a great two-bladed enamel rotor that spins on a brass mast
// out of her hair bun, like a pull-string flying toy. A bell skirt, an aviator's scarf streaming behind, legs dangling
// with pointed toes, and a short leaf-bladed sword in each fist for the swoop.

function valkyrie(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a slim spindle body, nipped at the waist
  const ch = new Profile([[-0.08 * u, 0.085 * u], [0, 0.08 * u], [0.1 * u, 0.09 * u], [top * 0.65, 0.12 * u], [top - 0.02 * u, 0.12 * u], [top + 0.04 * u, 0.08 * u], [top + 0.08 * u, 0.04 * u]]);
  w.put(b.torso, w.maple, turn(ch, 20, 3));
  // an enamel bodice dipped from the waist up over the chest, edge wavering
  w.put(b.torso, w.team, coat(ch, k(-0.06 * u), (a) => top - (0.04 + 0.012 * Math.sin(a * 4)) * u, 0.008 * u, 28, 6));
  // a brass belt
  w.put(b.torso, w.brass, coat(ch, k(-0.04 * u), k(0.0), 0.014 * u, 20, 1));
  // shoulder bar
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the bell skirt: enamel with an ivory hem, flaring out
  const skirt = new Profile([[-0.26 * u, 0.2 * u], [-0.23 * u, 0.215 * u], [-0.14 * u, 0.17 * u], [-0.04 * u, 0.12 * u], [0.04 * u, 0.09 * u]]);
  w.put(b.hip, w.team, turn(skirt, 24, 3));
  w.put(b.hip, w.ivory, coat(skirt, k(-0.26 * u), (a) => (-0.225 + 0.012 * Math.sin(a * 6)) * u, 0.008 * u, 30, 2));

  // the scarf: a band round the neck and a long tail flying out behind
  const sy = top + 0.04 * u;
  w.put(b.torso, w.team, coat(ch, k(sy - 0.035 * u), k(sy + 0.03 * u), 0.03 * u, 20, 2));
  const scarf = [new Vector3(0.03 * u, sy, -0.1 * u), new Vector3(0.08 * u, sy - 0.02 * u, -0.26 * u), new Vector3(0.02 * u, sy - 0.08 * u, -0.42 * u), new Vector3(0.1 * u, sy - 0.1 * u, -0.6 * u), new Vector3(0.05 * u, sy - 0.18 * u, -0.76 * u)];
  // (a part of its own, lifted by her speed and sprung: render/unitLife.ts)
  w.part(b.torso, "sway", scarf[0], { droop: 0.3 }, () => {
  w.put(b.torso, w.team, tube(scarf, (t) => (0.05 - 0.02 * t) * u, 8, 16));
  w.put(b.torso, w.ivory, tube(scarf.slice(3).map((v) => v.add(new Vector3(0, 0, -0.03 * u))), (t) => (0.034 - 0.01 * t) * u, 8, 6));
  });

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.045 * u, 0.038 * u, w.maple, w.walnut, 0.056 * u);
    // enamel puff sleeve
    w.put(s.sh, w.team, turn(new Profile([[-0.13, 0.065], [-0.1, 0.08], [-0.02, 0.08], [0.04, 0.06], [0.07, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.2));
    const fa = w.limb(s.el, m.foreArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.046 * u);
    // brass bracers
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.62), 0.012 * u, 12, 2));
    w.fist(s.ha, 0.055 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.055 * u, 0.045 * u, w.maple, w.walnut, 0.06 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.046 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // striped enamel stockings
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.62), k(-m.shin * 0.42), 0.008 * u, 12, 2));
    // a pointed toe, held down like a dancer's
    w.put(s.kn, w.walnut, turn(new Profile([[-0.13, 0], [-0.08, 0.03], [-0.02, 0.045], [0.02, 0.04]], u), 12, 2), at(0, -m.shin + 0.06 * u, 0.01 * u, 0.25));
  }

  // head: a neat bead, determined slant eyes, a walnut bob with a tall bun the mast comes out of
  const hu = u * 1.08;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.09], [0.07, 0.14], [0.16, 0.152], [0.24, 0.13], [0.3, 0.07], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.15 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.022, 0.15], [x * 0.06, 0.142], [x * 0.098, 0.155]]), leaf(0.024 * hu), e, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.026, 0.18], [x * 0.065, 0.192], [x * 0.1, 0.188]]), leaf(0.014 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.095 * hu, 0.1 * hu, 0.024 * hu, 0.018 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, stroke(head, F([[-0.025, 0.07], [0, 0.064], [0.025, 0.07]]), leaf(0.014 * hu), e, rx, 6));
  // the bob: walnut over the crown and back, a fringe across the brow
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.35 ? 0.215 + 0.012 * Math.sin(a * 9) : 0.08 + 0.02 * Math.sin(a * 7)) * hu, k(0.32 * hu), e, 36, 5));
  const bun = new Profile([[0, 0.05], [0.03, 0.075], [0.08, 0.08], [0.12, 0.055], [0.14, 0.03]], hu);
  w.put(b.neck, w.walnut, turn(bun, 16, 2), at(0, 0.28 * hu, 0));
  w.put(b.neck, w.team, coat(bun, k(0.0), k(0.03 * hu), 0.008 * hu, 16, 1), at(0, 0.28 * hu, 0));

  // the rotor: a brass mast and hub, four long enamel blades pitched like a propeller, tipped in ivory
  const R = b.neck;
  const tilt = at(0, 0, 0, 0.14);
  const mastTop = 0.62 * hu;
  w.put(R, w.brass, tube([new Vector3(0, 0.38 * hu, 0), new Vector3(0, mastTop, 0)], k(0.022 * hu), 8), tilt);
  w.put(R, w.walnut, turn(new Profile([[-0.05, 0], [-0.04, 0.06], [0.0, 0.075], [0.04, 0.06], [0.05, 0]], hu), 14, 2), at(0, mastTop, 0).multiply(tilt));
  w.put(R, w.brass, ballGeo(0.035 * hu, 10), at(0, mastTop + 0.06 * hu, 0).multiply(tilt));
  const blade: Pt[] = [[0.05, -0.04], [0.2, -0.08], [0.45, -0.12], [0.62, -0.115], [0.68, -0.07], [0.7, 0], [0.68, 0.07], [0.62, 0.115], [0.45, 0.1], [0.2, 0.06], [0.05, 0.035]].map(([x, y]): Pt => [x * hu * 1.3, y * hu]);
  const tipPts: Pt[] = [[0.56, -0.118], [0.62, -0.115], [0.68, -0.07], [0.7, 0], [0.68, 0.07], [0.62, 0.115], [0.56, 0.112]].map(([x, y]): Pt => [x * hu * 1.3, y * hu]);
  for (const ry of [0.4, 0.4 + Math.PI / 2, 0.4 + Math.PI, 0.4 + Math.PI * 1.5]) {
    const BM = at(0, mastTop, 0, -Math.PI / 2 + 0.5, ry).multiply(tilt);
    w.put(R, w.team, plate(blade, 0.024 * hu, 0.008 * hu), BM);
    w.put(R, w.ivory, plate(tipPts, 0.03 * hu, 0.008 * hu), BM);
  }

  // two short leaf-bladed swords
  const leafBlade: Pt[] = [[0.03, 0.08], [0.04, 0.2], [0.058, 0.36], [0.055, 0.46], [0.03, 0.54], [0, 0.6], [-0.03, 0.54], [-0.055, 0.46], [-0.058, 0.36], [-0.04, 0.2], [-0.03, 0.08]].map(([x, y]): Pt => [x * 1.35 * u, y * 1.3 * u]);
  const sword = (joint: TransformNode, M: Matrix) => {
    w.put(joint, w.pewter, plate(leafBlade, 0.026 * u, 0.01 * u), held(0, 0, 0).multiply(M));
    const guard = new Profile([[-0.12, 0], [-0.1, 0.03], [0, 0.024], [0.1, 0.03], [0.12, 0]], u);
    w.put(joint, w.brass, turn(guard, 10, 2), at(0, 0.1 * u, 0, 0, 0, Math.PI / 2).multiply(held(0, 0, 0)).multiply(M));
    w.put(joint, w.walnut, turn(new Profile([[-0.11, 0], [-0.1, 0.024], [-0.08, 0.02], [0.1, 0.02]], u), 10, 2), held(0, 0).multiply(M));
    w.put(joint, w.brass, ballGeo(0.03 * u, 8), at(0, 0, -0.11 * u).multiply(M));
    w.put(joint, w.team, plate(leafBlade.map(([x, y]): Pt => [x * 0.35, y * 0.55 + 0.1 * u]), 0.034 * u, 0.006 * u), held(0, 0, 0).multiply(M));
  };
  for (const s of lr) {
    sword(s.ha, Matrix.RotationX(0.7).multiply(Matrix.RotationY(s.sx * 0.35)));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.85 }, build: valkyrie };
export default design;
