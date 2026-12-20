import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, sides, spline, line } from "../shop";

// The peacock huntress: a tall, long-legged lady archer got up as the proudest bird in the menagerie. Her tail is her
// quiver: a great wheel of arrows fanned out behind her from a brass-bound drum at her back, two tiers of them, every
// one fletched with an enamel peacock's eye. A crest of three brass quills nods on her head, her breast is scaled in
// enamel feathers, and her bow is gilded, its tips carved into peacock heads, three arrows nocked at once.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A peacock's-eye fletching seen face on: a long teardrop, pointed at the shaft */
const eyeFeather = (l: number, wd: number): Pt[] => Array.from({ length: 10 }, (_, j): Pt => {
  const a = (j / 10) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
  const y = (0.5 - 0.5 * c) * l, x = s * wd * Math.pow(Math.max(0, (1 - c) / 2), 0.35) * (0.55 + 0.45 * ((1 - c) / 2));
  return [x, y];
});

function artemis(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const T = b.torso;

  // ---- the breast: an enamel bodice scaled with ivory feather tips, a brass belt
  const bod = new Profile([[-0.08 * u, 0.13 * u], [0.0, 0.135 * u], [0.12 * u, 0.12 * u], [0.25 * u, 0.15 * u], [top - 0.03 * u, 0.13 * u], [top + 0.04 * u, 0.08 * u], [m.torso - 0.01 * u, 0.05 * u]]);
  w.put(T, w.team, turn(bod, 22, 3));
  const rxB = 0.14 * u;
  for (let r = 0; r < 3; r++) for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.055 * u + (r % 2) * 0.027 * u, y = (0.13 + r * 0.075) * u;
    w.put(T, w.ivory, stroke(bod, [[x - 0.022 * u, y + 0.01 * u], [x, y - 0.016 * u], [x + 0.022 * u, y + 0.01 * u]], leaf(0.014 * u), 0.008 * u, rxB, 6));
  }
  w.put(T, w.brass, coat(bod, k(-0.03 * u), k(0.02 * u), 0.012 * u, 22, 1));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [0, 0.045 * u], [m.shoulderX, 0.036 * u]]);
  w.put(T, w.walnut, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // short walnut breeches at the hip
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0.04], [-0.1, 0.12], [-0.02, 0.14], [0.04, 0.13]], u), 16, 2));

  // ---- the tail: a wheel of arrows fanned out from a brass-bound drum on her back
  const cy = 0.12 * u, cz = -0.24 * u;
  const drum = new Profile([[-0.07 * u, 0.1 * u], [-0.06 * u, 0.12 * u], [0.06 * u, 0.12 * u], [0.07 * u, 0.1 * u]]);
  w.put(T, w.walnut, turn(drum, 18, 1), at(0, cy, cz, Math.PI / 2));
  w.put(T, w.brass, coat(drum, k(0.035 * u), k(0.07 * u), 0.006 * u, 18, 1), at(0, cy, cz, Math.PI / 2));
  w.put(T, w.brass, coat(drum, k(-0.07 * u), k(-0.035 * u), 0.006 * u, 18, 1), at(0, cy, cz, Math.PI / 2));
  w.put(T, w.leather, tube(line(V(0, cy, cz + 0.05 * u), V(0, cy, -0.12 * u)), k(0.05 * u), 8));
  const fan = (n: number, L: number, a0: number, z: number, fl: number) => {
    for (let j = 0; j < n; j++) {
      const a = -a0 + (2 * a0 * j) / (n - 1), d = V(Math.sin(a), Math.cos(a), 0);
      const p0 = V(0, cy, z).add(d.scale(0.08 * u)), p1 = V(0, cy, z).add(d.scale(L));
      w.put(T, w.oak, tube(line(p0, p1), k(0.011 * u), 5));
      const FM = at(p1.x, p1.y, p1.z, 0, 0, -a);
      const base = Matrix.Translation(0, -fl * 0.55, 0);
      w.put(T, w.team, plate(eyeFeather(fl, 0.075 * u), 0.012 * u, 0.004 * u), base.multiply(FM));
      for (const sz of [1, -1]) {
        w.put(T, w.brass, plate(eyeFeather(fl * 0.42, 0.04 * u), 0.01 * u, 0.003 * u), Matrix.Translation(0, fl * 0.4, sz * 0.006 * u).multiply(base).multiply(FM));
        w.ball(T, w.team, 0.018 * u, p1.x + Math.sin(a) * fl * 0.12, p1.y + Math.cos(a) * fl * 0.12, z + sz * 0.012 * u, 6);
      }
    }
  };
  fan(13, 0.92 * u, 1.35, cz - 0.02 * u, 0.24 * u);
  fan(8, 0.66 * u, 1.1, cz + 0.02 * u, 0.18 * u);

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    // a feathered enamel cap on each shoulder
    w.put(s.sh, w.team, turn(new Profile([[-0.12, 0.06], [-0.07, 0.078], [0.0, 0.075], [0.04, 0.05], [0.06, 0]], u), 14, 2), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.042 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.5), 0.012 * u, 12, 2));
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.74), k(-m.foreArm * 0.68), 0.016 * u, 12, 1));
    w.fist(s.ha, 0.048 * u, s.sx, w.maple);
    // long legs: walnut breeches to mid-thigh, then bare maple, then tall enamel stockings
    const th = w.limb(s.hp, m.thigh, 0.052 * u, 0.04 * u, w.maple, w.walnut, 0.058 * u);
    w.put(s.hp, w.walnut, coat(th, k(-m.thigh * 0.5), k(-0.03 * u), 0.016 * u, 12, 2));
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.046 * u);
    w.put(s.kn, w.team, coat(sh, k(-m.shin + 0.06 * u), (a) => -0.06 * u + 0.02 * u * Math.cos(a), 0.012 * u, 14, 4));
    w.put(s.kn, w.brass, coat(sh, k(-m.shin * 0.82), k(-m.shin * 0.78), 0.016 * u, 12, 1));
    w.clog(s.kn, 0.055 * u, 0.13 * u, 0.06 * u, w.team, w.walnut);
  }

  // ---- the head: a proud long oval, chin up, sharp eyes, hair swept back under a crest of brass quills
  const hu = u * 1.0;
  const N = b.neck;
  const head = new Profile([[-0.04, 0.045], [0.0, 0.08], [0.07, 0.135], [0.17, 0.142], [0.26, 0.12], [0.32, 0.07], [0.34, 0]], hu);
  w.put(N, w.maple, turn(head, 20, 3));
  const rx = 0.14 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(N, "eyes", new Vector3(0, 0.1577 * hu, 0), {}, () => w.put(N, w.ink, stroke(head, F([[x * 0.022, 0.15], [x * 0.055, 0.155], [x * 0.09, 0.168]]), leaf(0.018 * hu), e, rx, 8)));
    w.put(N, w.ink, stroke(head, F([[x * 0.016, 0.182], [x * 0.06, 0.19], [x * 0.1, 0.2]]), tail(0.016 * hu), e, rx, 8));
    w.put(N, w.rouge, blob(head, x * 0.085 * hu, 0.1 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  w.put(N, w.rouge, stroke(head, F([[-0.024, 0.065], [0, 0.06], [0.024, 0.065]]), leaf(0.014 * hu), e, rx, 6));
  // hair: walnut, swept back hard into a long tail that sweeps down between the shoulder blades
  w.put(N, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.22 + 0.05 * Math.cos(a) : 0.04) * hu, k(0.34 * hu), e * 1.4, 28, 5));
  w.put(N, w.walnut, tube([V(0, 0.27, -0.12), V(0, 0.22, -0.2), V(0, 0.08, -0.22), V(0, -0.1, -0.2), V(0, -0.2, -0.16)].map((v) => v.scale(hu)), (t) => (0.05 - 0.03 * t) * hu, 8, 14));
  w.put(N, w.leather, turn(new Profile([[0, 0.05], [0.015, 0.055], [0.03, 0.05]], hu), 10, 1), at(0, 0.23 * hu, -0.2 * hu, 1.4));
  // the crest: three brass quills fanned up from the crown, each tipped with an enamel eye
  for (const a of [-0.35, 0, 0.35]) {
    const base = V(0, 0.32 * hu, -0.03 * hu), tip = base.add(V(Math.sin(a) * 0.22 * hu, Math.cos(a) * 0.22 * hu, -0.04 * hu));
    w.put(N, w.brass, tube(line(base, tip), k(0.008 * hu), 5));
    w.ball(N, w.team, 0.032 * hu, tip.x, tip.y, tip.z, 8);
    w.ball(N, w.brass, 0.014 * hu, tip.x, tip.y, tip.z + 0.026 * hu, 6);
  }

  // ---- the bow: gilded, deeply recurved, its tips carved into peacock heads; three arrows nocked at once. Built in the
  // frame of the game's own bow node (limbs up its Y, the shot along its -Z), the grip sat in the fist
  const node = b.root.getChildTransformNodes(false).find((nd) => nd.name === "bow" && (nd.parent === b.leftHand || nd.parent === b.rightHand));
  const bh = (node?.parent as TransformNode | undefined) ?? lr[1].ha;
  const q = node ? node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation) : Quaternion.FromEulerAngles(0.3, 0, 1.75);
  const BF = Matrix.Compose(Vector3.One(), q, V(0, 0.01 * u, 0.03 * u));
  const L = 0.62 * u;
  const limbPts: number[][] = [];
  for (let j = 0; j <= 12; j++) {
    const t = -1 + j / 6, a = Math.abs(t);
    limbPts.push([0, t * L, 0.3 * u * a * a - 0.2 * u * a ** 5 - 0.03 * u]);
  }
  const bowPath = spline(limbPts, 24).map((p) => V(p[0], p[1], p[2]));
  w.put(bh, w.brass, tube(bowPath, (t) => (0.016 + 0.018 * Math.cos((t - 0.5) * Math.PI)) * u, 8), BF);
  w.put(bh, w.team, tube([V(0, -0.09 * u, -0.03 * u), V(0, 0.09 * u, -0.03 * u)], k(0.042 * u), 10), BF);
  for (const sy of [-1, 1]) {
    const tip = bowPath[sy > 0 ? bowPath.length - 1 : 0];
    // a little peacock head on each tip, beak out, a crest bead
    w.put(bh, w.team, ballGeo(0.04 * u, 8), at(tip.x, tip.y, tip.z).multiply(BF));
    w.put(bh, w.brass, turn(new Profile([[0, 0.016], [0.03, 0.01], [0.05, 0]], u), 6, 1), at(tip.x, tip.y, tip.z + 0.03 * u, Math.PI / 2).multiply(BF));
    w.put(bh, w.brass, tube([tip, tip.add(V(0, sy * 0.06 * u, -0.02 * u))], k(0.006 * u), 4), BF);
    w.put(bh, w.ivory, ballGeo(0.014 * u, 6), at(tip.x, tip.y + sy * 0.06 * u, tip.z - 0.02 * u).multiply(BF));
  }
  // the string, drawn back by the three nocked arrows
  const tz = bowPath[0].z, nz = 0.2 * u;
  w.put(bh, w.ivory, tube([V(0, -L * 0.98, tz), V(0, 0, nz), V(0, L * 0.98, tz)], k(0.006 * u), 4), BF);
  for (const dy of [-0.06, 0, 0.06]) {
    const a0 = V(0, dy * 0.4 * u, nz), a1 = V(0, dy * 2.4 * u, -0.4 * u);
    w.put(bh, w.oak, tube([a0, a1], k(0.01 * u), 5), BF);
    const dir = a1.subtract(a0).normalize();
    w.put(bh, w.brass, turn(new Profile([[0, 0.028], [0.025, 0.026], [0.08, 0]], u), 6, 1), Matrix.RotationX(Math.atan2(dir.z, dir.y) * -1 + Math.PI).multiply(Matrix.Translation(a1.x, a1.y, a1.z)).multiply(BF));
    w.put(bh, w.team, plate(eyeFeather(0.1 * u, 0.035 * u), 0.008 * u, 0.003 * u), Matrix.RotationX(-Math.PI / 2).multiply(Matrix.RotationY(Math.PI / 2)).multiply(Matrix.Translation(0, dy * 0.4 * u, nz + 0.02 * u)).multiply(BF));
  }
  w.finish();
}

const design: UnitDesign = { build: artemis };
export default design;
