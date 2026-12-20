import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides, spline } from "../shop";

// The cloud-hopper: a little aviator in a leather flying cap and brass goggles who rides about the sky sitting in his
// own puffed wooden cloud, legs tucked into it. He leans out over the edge with a big recurve bow, two arrows nocked
// at once, and a quiver strapped to his back.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function cupid(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const ls = lr[0].sx;

  // ---- the cloud: overlapping squashed puffs round his hips, every one dipped underneath in team enamel
  const H = b.hip;
  const puff = (x: number, y: number, z: number, r: number, dip: number, sq = 0.8) => {
    const f = new Profile([[-r, 0], [-r * 0.6, r * 0.8], [0, r], [r * 0.6, r * 0.8], [r, 0]]);
    const M = at(x, y, z, 0, 0, 0, 1, sq, 1);
    w.put(H, w.ivory, turn(f, 11, 2), M);
    w.put(H, w.team, coat(f, k(-r * 1.02), (a) => r * (dip + 0.06 * Math.sin(a * 2 + x * 40)), 0.006 * u, 10, 2), M);
  };
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2 + 0.3, r = (0.15 + 0.035 * Math.sin(j * 2.7)) * u;
    puff(Math.sin(a) * 0.31 * u * 1.1, -0.12 * u + 0.02 * Math.sin(j * 1.9) * u, Math.cos(a) * 0.29 * u, r * 1.08, 0.1);
  }
  for (let j = 0; j < 5; j++) {
    const a = (j / 5) * Math.PI * 2 + 0.75, r = (0.12 + 0.02 * Math.cos(j * 2.1)) * u;
    puff(Math.sin(a) * 0.2 * u, 0.02 * u, Math.cos(a) * 0.17 * u, r, -0.35);
  }
  // a flat enamel underside joining them, and a brass band where a toy's halves would meet
  const belly = new Profile([[-0.28, 0], [-0.26, 0.2], [-0.2, 0.33], [-0.12, 0.36], [-0.04, 0.3], [0.0, 0]], u);
  w.put(H, w.team, turn(belly, 20, 2), at(0, 0, 0, 0, 0, 0, 1.1, 1, 1));

  // ---- the body: a short peg in a team flying jacket with a fleece collar and a belt
  const jk = new Profile([[-0.08, 0.12], [-0.04, 0.13], [0.08, 0.135], [0.22, 0.13], [0.3, 0.11], [0.36, 0.08], [0.4, 0.05]], u);
  w.put(b.torso, w.maple, turn(jk, 18, 3));
  w.put(b.torso, w.team, coat(jk, k(-0.07 * u), (a) => (0.31 + 0.008 * Math.sin(a * 5)) * u, 0.012 * u, 20, 5));
  w.put(b.torso, w.ivory, coat(jk, k(0.29 * u), k(0.37 * u), 0.028 * u, 20, 2));
  w.put(b.torso, w.leather, coat(jk, k(0.0), k(0.04 * u), 0.02 * u, 20, 1));
  w.put(b.torso, w.brass, plate([[-0.03, -0.025], [0.03, -0.025], [0.03, 0.025], [-0.03, 0.025]].map(([x, y]): Pt => [x * u, y * u]), 0.014 * u, 0.004 * u), at(0, 0.02 * u, jk.r(0.02 * u) + 0.024 * u));
  // jacket zip
  w.put(b.torso, w.brass, stroke(jk, [[0, 0.05 * u], [0, 0.17 * u], [0, 0.28 * u]], k(0.012 * u), 0.016 * u, 0.13 * u, 6));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [0, 0.045 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the quiver on his back, leaning, with fletched arrows
  const qr = 0.07 * u, qh = 0.34 * u;
  const pot = new Profile([[0, qr * 0.9], [0.012 * u, qr], [qh - 0.02 * u, qr * 1.05], [qh, qr * 1.12]]);
  const qM = at(0, 0, 0, 0, 0, -ls * 0.4).multiply(Matrix.Translation(0, 0.03 * u, -0.17 * u));
  w.put(b.torso, w.leather, turn(pot, 16, 1), qM);
  for (const y of [0.02 * u, qh - 0.04 * u]) w.put(b.torso, w.brass, coat(pot, k(y), k(y + 0.025 * u), 0.008 * u, 16, 1), qM);
  for (const [ax, az, h] of [[0.025, 0.02, 0.2], [-0.03, 0.015, 0.25], [0.0, -0.03, 0.18], [0.03, -0.025, 0.27]]) {
    const x = ax * u, z = az * u, y1 = qh + h * u;
    w.put(b.torso, w.oak, tube([V(x, qh - 0.06 * u, z), V(x, y1, z)], k(0.008 * u), 5), qM);
    w.put(b.torso, w.ivory, plate([[0, 0], [0.045, 0.025], [0.05, 0.11], [0.0, 0.12]].map(([px, py]): Pt => [px * u, py * u]), 0.006 * u, 0.002 * u), at(x, y1 - 0.12 * u, z, 0, ax * 30, 0).multiply(qM));
  }
  w.put(b.torso, w.leather, tube([V(ls * 0.1 * u, top + 0.02 * u, -0.08 * u), V(ls * 0.04 * u, top, 0.1 * u), V(-ls * 0.06 * u, 0.15 * u, jk.r(0.15 * u) + 0.014 * u), V(-ls * 0.13 * u, 0.04 * u, 0.02 * u), V(-ls * 0.08 * u, 0.06 * u, -0.13 * u)], k(0.013 * u), 6, 20));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    // puffed jacket sleeve
    w.put(s.sh, w.team, turn(new Profile([[-0.16, 0.06], [-0.12, 0.072], [-0.02, 0.075], [0.04, 0.055], [0.065, 0]], u), 16, 2), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.2));
    const fa = w.limb(s.el, m.foreArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.042 * u);
    // leather gauntlet cuffs
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.92), k(-m.foreArm * 0.62), 0.014 * u, 14, 2));
    w.fist(s.ha, 0.052 * u, s.sx, w.leather);
    // legs folded up inside the cloud: short and stubby, with flying boots
    w.limb(s.hp, m.thigh, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.055 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.044 * u, 0.038 * u, w.walnut, w.walnut, 0.046 * u);
    w.clog(s.kn, 0.065 * u, 0.12 * u, 0.075 * u, w.leather, w.walnut);
  }

  // ---- the head: a round bead with a cheeky grin, a leather flying cap with ear-flaps and brass goggles up on the brow
  const hu = u * 1.18;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.16], [0.15, 0.172], [0.24, 0.15], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const rx = 0.172 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // eyes: one shut in a wink, the other a bright slit with a lifted brow
  w.part(b.neck, "eyes", new Vector3(0, 0.154 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[ls * 0.03, 0.15], [ls * 0.06, 0.162], [ls * 0.09, 0.15]]), leaf(0.02 * hu), e, rx, 8)));
  w.part(b.neck, "eyes", new Vector3(0, 0.1493 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.03, 0.152], [-ls * 0.06, 0.142], [-ls * 0.09, 0.154]]), leaf(0.02 * hu), e, rx, 8)));
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.03 * hu, 0.024 * hu, e * 0.7, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.078], [-0.01, 0.055], [0.04, 0.062], [0.06, 0.08]]), leaf(0.016 * hu), e, rx, 10));
  w.put(b.neck, w.rouge, blob(head, 0, 0.11 * hu, 0.02 * hu, 0.016 * hu, e * 1.5, rx));
  // the flying cap: leather over the crown, down past the ears into two flaps, a team stripe over the top
  const capLo = (a: number) => (Math.cos(a) > 0.3 ? 0.2 + 0.03 * Math.cos(a) : 0.02 + 0.06 * Math.abs(Math.cos(a))) * hu;
  w.put(b.neck, w.leather, coat(head, capLo, k(0.33 * hu), e * 1.6, 28, 5));
  w.put(b.neck, w.team, coat(head, (a) => (Math.abs(Math.sin(a)) < 0.25 ? 0.18 : 0.33) * hu, k(0.33 * hu), e * 2.6, 32, 3));
  w.ball(b.neck, w.brass, 0.025 * hu, 0, 0.335 * hu, 0, 8);
  // goggles: two brass rims with dark lenses, pushed up on the cap, and the strap round the back
  for (const x of [-1, 1]) {
    const a = (x * 0.06) / (0.165), y = 0.24 * hu, r = head.r(y) + 0.018 * hu;
    const c = V(Math.sin(a) * r, y, Math.cos(a) * r);
    const gM = at(c.x, c.y, c.z, -0.35, a, 0);
    w.put(b.neck, w.brass, turn(new Profile([[-0.02, 0.0], [-0.018, 0.045], [0.018, 0.048], [0.022, 0.03]], hu), 14, 1), Matrix.RotationX(Math.PI / 2).multiply(gM));
    w.put(b.neck, w.ink, turn(new Profile([[0.0, 0.034], [0.026, 0.03], [0.03, 0]], hu), 14, 1), Matrix.RotationX(Math.PI / 2).multiply(gM));
  }
  w.put(b.neck, w.walnut, coat(head, (a) => (0.23 + 0.03 * Math.cos(a)) * hu, (a) => (0.255 + 0.03 * Math.cos(a)) * hu, e * 2.2, 30, 1));

  // ---- the bow: a long recurve, enamel limbs, brass tips; two arrows nocked at once. Built in the frame of the game's
  // own bow node (limbs up its Y, the shot along its -Z) so it aims where the arrows fly, the grip sat in the fist
  const node = b.root.getChildTransformNodes(false).find((n) => n.name === 'bow' && (n.parent === b.leftHand || n.parent === b.rightHand));
  const bh = (node?.parent as TransformNode | undefined) ?? lr[1].ha;
  const q = node ? node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation) : Quaternion.FromEulerAngles(0.3, 0, 1.75);
  const BF = Matrix.Compose(Vector3.One(), q, V(0, 0.01 * u, 0.03 * u));
  const L = 0.72 * u;
  const limbPts: number[][] = [];
  for (let j = 0; j <= 12; j++) {
    const t = -1 + j / 6, a = Math.abs(t);
    limbPts.push([0, t * L, 0.26 * u * a * a - 0.16 * u * a ** 6 - 0.03 * u]);
  }
  const bowPath = spline(limbPts, 24).map((p) => V(p[0], p[1], p[2]));
  w.put(bh, w.team, tube(bowPath, (t) => (0.022 + 0.02 * Math.cos((t - 0.5) * Math.PI)) * u, 8), BF);
  w.put(bh, w.leather, tube([V(0, -0.07 * u, -0.03 * u), V(0, 0.07 * u, -0.03 * u)], k(0.042 * u), 10), BF);
  for (const sy of [-1, 1]) {
    const tip = bowPath[sy > 0 ? bowPath.length - 1 : 0];
    w.put(bh, w.brass, ballGeo(0.034 * u, 8), at(tip.x, tip.y, tip.z).multiply(BF));
    w.put(bh, w.brass, tube([bowPath[sy > 0 ? bowPath.length - 6 : 5], tip], k(0.021 * u), 8), BF);
  }
  // the string, drawn back into a V by the two nocked arrows
  const tz = bowPath[0].z, nz = 0.2 * u;
  w.put(bh, w.ivory, tube([V(0, -L * 0.98, tz), V(0, 0, nz), V(0, L * 0.98, tz)], k(0.006 * u), 4), BF);
  for (const dy of [-0.03, 0.03]) {
    const a0 = V(0, dy * u, nz), a1 = V(0, dy * 2.2 * u, -0.46 * u);
    w.put(bh, w.oak, tube([a0, a1], k(0.01 * u), 5), BF);
    // a heavy brass head and ivory fletching
    w.put(bh, w.brass, turn(new Profile([[0, 0.03], [0.025, 0.028], [0.085, 0]], u), 6, 1), at(a1.x, a1.y, a1.z, -Math.PI / 2).multiply(BF));
    for (const rz of [0, Math.PI / 2]) w.put(bh, w.ivory, plate([[-0.025, 0], [-0.032, 0.03], [-0.018, 0.09], [0.018, 0.09], [0.032, 0.03], [0.025, 0]].map(([px, py]): Pt => [px * u, py * u]), 0.005 * u, 0.002 * u), Matrix.RotationX(-Math.PI / 2).multiply(Matrix.RotationZ(rz)).multiply(Matrix.Translation(0, dy * 1.1 * u, nz - 0.01 * u)).multiply(BF));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.1, legLength: 0.75, headSize: 1.05 }, build: cupid };
export default design;
