import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, roundRect, sides } from "../shop";

// The healer: a little medicine bottle on legs. Her body is the apothecary bottle, dipped in enamel, with a paper label
// marked with a cross front and back; her head is the stopper end, corked with a fat cork hat. She carries a pewter
// watering can to sprinkle the wounded back to life, and a roll of bandage. Small, plain, nothing in her hands that cuts.

function healer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // the bottle: a round-shouldered apothecary jar, narrowing to a neck under the head
  const bottle = new Profile([[-0.13, 0.13], [-0.1, 0.165], [0.0, 0.18], [0.16, 0.18], [0.26, 0.165], [0.32, 0.12], [0.36, 0.07], [0.42, 0.058], [0.45, 0.066], [0.47, 0.05]], u);
  w.put(b.torso, w.maple, turn(bottle, 24, 3));
  w.put(b.torso, w.team, coat(bottle, (a) => (-0.105 + 0.012 * Math.sin(a * 3 + 1)) * u, (a) => (0.33 + 0.01 * Math.sin(a * 5)) * u, 0.011 * u, 28, 8));
  // the lip of the bottle round her neck
  w.put(b.torso, w.ivory, coat(bottle, k(0.42 * u), k(0.465 * u), 0.008 * u, 18, 1));
  // the labels: ivory paper, a team cross on each
  const rxL = 0.17 * u;
  const crossPts = (s: number): Pt[] => [[-0.022, 0.07], [0.022, 0.07], [0.022, 0.022], [0.07, 0.022], [0.07, -0.022], [0.022, -0.022], [0.022, -0.07], [-0.022, -0.07], [-0.022, -0.022], [-0.07, -0.022], [-0.07, 0.022], [-0.022, 0.022]].map(([x, y]): Pt => [x * s * u, y * s * u]);
  for (const face of [0, Math.PI]) {
    const ly = 0.13 * u, lz = bottle.r(ly);
    const M = at(0, ly, lz + 0.016 * u).multiply(Matrix.RotationY(face));
    const bow = (x: number) => -(x * x) / (2 * lz);
    w.put(b.torso, w.ivory, plate(roundRect(0.22 * u, 0.2 * u, 0.03 * u, 3), 0.014 * u, 0.005 * u, bow), M);
    w.put(b.torso, w.team, plate(crossPts(1.15), 0.014 * u, 0.004 * u, bow), at(0, 0, 0.01 * u).multiply(M));
  }
  void rxL;
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.1], [0.02, 0.12], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.032 * u], [-m.shoulderX * 0.7, 0.04 * u], [0, 0.04 * u], [m.shoulderX * 0.7, 0.04 * u], [m.shoulderX, 0.032 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  const lr = sides(ctx);
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.048 * u);
    const fa = w.limb(s.el, m.foreArm, 0.037 * u, 0.032 * u, w.maple, w.walnut, 0.04 * u);
    // rolled-up ivory sleeves
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.3), k(-m.foreArm * 0.12), 0.012 * u, 12, 2));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.054 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.046 * u);
    w.put(s.kn, w.ivory, coat(sh, k(-m.shin * 0.85), (a) => -m.shin * (0.55 + 0.03 * Math.sin(a * 3)), 0.007 * u, 12, 3));
    w.clog(s.kn, 0.062 * u, 0.12 * u, 0.072 * u, w.oak, w.walnut);
  }

  // head: a round bead, eyes shut and kind, under a fat cork
  const hu = u * 1.15;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.16], [0.15, 0.172], [0.23, 0.15], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.2 + 0.02 * Math.cos(a) : 0.05 + 0.02 * Math.sin(a * 4)) * hu, k(0.31 * hu), 0.01 * hu, 36, 5));
  const rx = 0.172 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // closed eyes with lashes, curved down: gentle
    w.part(b.neck, "eyes", new Vector3(0, 0.144 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.148], [x * 0.06, 0.136], [x * 0.09, 0.148]]), leaf(0.016 * hu), e, rx, 10)));
    w.part(b.neck, "eyes", new Vector3(0, 0.152 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.093, 0.148], [x * 0.105, 0.156]]), leaf(0.008 * hu), e, rx, 4)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.098 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.07], [0.0, 0.058], [0.03, 0.07]]), leaf(0.012 * hu), e, rx, 8));
  // the cork: a fat tapered plug sat on her head, a ribbon tied round it
  const cork = new Profile([[0, 0.12], [0.02, 0.13], [0.16, 0.15], [0.175, 0.14], [0.18, 0]], hu);
  const cM = at(0, 0.27 * hu, -0.01 * hu, -0.08);
  w.put(b.neck, w.oak, turn(cork, 20, 2), cM);
  w.put(b.neck, w.team, coat(cork, k(0.05 * hu), k(0.085 * hu), 0.008 * hu, 20, 1), cM);
  for (const [x, y] of [[0.05, 0.1], [-0.07, 0.13], [0.02, 0.15]]) w.put(b.neck, w.walnut, blob(cork, x * hu, y * hu, 0.01 * hu, 0.008 * hu, 0.004 * hu, 0.14 * hu), cM);

  // right hand: the watering can, hung by its handle from the fist
  const rh = lr[1].ha, ox = lr[1].sx;
  const can = new Profile([[0, 0.0], [0.005, 0.1], [0.02, 0.11], [0.13, 0.105], [0.145, 0.09], [0.15, 0]], u);
  const cy = -0.3 * u;
  const canM = at(0, cy, 0);
  w.put(rh, w.pewter, turn(can, 20, 2), canM);
  w.put(rh, w.team, coat(can, k(0.035 * u), k(0.11 * u), 0.006 * u, 20, 2), canM);
  // the bail handle, arching up over the can into the fist
  w.put(rh, w.walnut, tube([new Vector3(0, cy + 0.14 * u, -0.1 * u), new Vector3(0, cy + 0.24 * u, -0.07 * u), new Vector3(0, 0.0, 0.0), new Vector3(0, cy + 0.24 * u, 0.07 * u), new Vector3(0, cy + 0.14 * u, 0.1 * u)], k(0.013 * u), 6, 14));
  // the spout, long and out to the side, with a big brass rose
  const sp0 = new Vector3(ox * 0.08 * u, cy + 0.03 * u, 0), sp1 = new Vector3(ox * 0.3 * u, cy + 0.16 * u, 0);
  w.put(rh, w.pewter, tube([sp0, new Vector3(ox * 0.2 * u, cy + 0.08 * u, 0), sp1], (t) => (0.024 - 0.01 * t) * u, 8, 8));
  w.put(rh, w.brass, turn(new Profile([[0, 0.016], [0.03, 0.045], [0.045, 0.052], [0.055, 0]], u), 14, 1), at(sp1.x, sp1.y, sp1.z, 0, 0, -ox * 1.1));

  // left hand: a roll of bandage, a tail of it hanging loose
  const lh = lr[0].ha;
  // left hand: the doctor's bag, a fat leather loaf with a brass clasp and an ivory cross on each side
  const by = -0.27 * u, bd = 0.62;
  const bag = new Profile([[-0.13, 0], [-0.125, 0.06], [-0.11, 0.095], [0.11, 0.095], [0.125, 0.06], [0.13, 0]], u);
  w.put(lh, w.leather, turn(bag, 18, 2), Matrix.RotationZ(Math.PI / 2).multiply(Matrix.Scaling(1, 1, bd)).multiply(Matrix.Translation(0, by, 0)));
  w.put(lh, w.brass, tube([new Vector3(-0.11 * u, by + 0.09 * u, 0), new Vector3(0.11 * u, by + 0.09 * u, 0)], k(0.014 * u), 6));
  w.put(lh, w.walnut, tube([new Vector3(-0.06 * u, by + 0.09 * u, 0), new Vector3(-0.045 * u, by + 0.2 * u, 0), new Vector3(0, 0.0, 0), new Vector3(0.045 * u, by + 0.2 * u, 0), new Vector3(0.06 * u, by + 0.09 * u, 0)], k(0.012 * u), 6, 14));
  for (const z of [1, -1]) w.put(lh, w.ivory, plate(crossPts(0.75), 0.012 * u, 0.004 * u), at(0, by - 0.01 * u, z * 0.095 * bd * u, 0, z > 0 ? 0 : Math.PI));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.88 }, build: healer };
export default design;
