import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, spline } from "../shop";

// The balloon archer: a little aeronaut hung under his own toy hot-air balloon. A turned onion of an envelope in enamel
// and ivory gores, a brass crown on top, a lit burner in its mouth; its ropes come down to a walnut hoop that rings his
// head and on to the shoulder straps of his harness, so he dangles with his boots pointing at the ground. Leather flying
// cap, brass goggles pushed up, sandbags of ballast at his belt, and a deep-curved bow with an arrow on the string.

function balloonist(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx), ls = lr[0].sx;

  // a short round body in a leather flying jerkin, an enamel sash, ivory trousers below
  const jer = new Profile([[-0.12, 0.12], [-0.09, 0.135], [0.02, 0.14], [0.16, 0.135], [0.28, 0.12], [0.36, 0.1], [0.41, 0.06], [0.45, 0.05]], u);
  w.put(b.torso, w.maple, turn(jer, 22, 3));
  w.put(b.torso, w.leather, coat(jer, (a) => (-0.1 + 0.01 * Math.sin(a * 4)) * u, k(0.37 * u), 0.01 * u, 26, 8));
  // a fleece collar
  w.put(b.torso, w.ivory, coat(jer, k(0.33 * u), k(0.4 * u), 0.026 * u, 22, 2));
  // brass buttons
  for (const y of [0.25, 0.16, 0.07]) w.ball(b.torso, w.brass, 0.016 * u, 0, y * u, jer.r(y * u) + 0.012 * u, 8);
  // the harness: a broad team belt and straps up over both shoulders
  w.put(b.torso, w.team, coat(jer, k(-0.05 * u), k(0.03 * u), 0.022 * u, 24, 2));
  w.put(b.torso, w.brass, plate([[-0.035, -0.032], [0.035, -0.032], [0.035, 0.032], [-0.035, 0.032]].map(([x, y]): Pt => [x * u, y * u]), 0.016 * u, 0.005 * u), at(0, -0.01 * u, jer.r(0) + 0.03 * u));
  const rxJ = 0.135 * u;
  for (const back of [0, Math.PI * rxJ]) for (const sx of [-1, 1]) {
    w.put(b.torso, w.team, stroke(jer, [[back + sx * 0.07 * u, 0.0], [back + sx * 0.08 * u, 0.2 * u], [back + sx * 0.09 * u, 0.38 * u]], k(0.04 * u), 0.02 * u, rxJ, 10));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.1], [0.02, 0.12], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [-m.shoulderX * 0.7, 0.044 * u], [0, 0.042 * u], [m.shoulderX * 0.7, 0.044 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // ballast: three little sandbags hung off the belt
  const sack = new Profile([[-0.075, 0], [-0.065, 0.04], [-0.02, 0.048], [0.01, 0.035], [0.02, 0.012], [0.035, 0.016], [0.04, 0]], u);
  for (const a of [ls * 1.3, -ls * 1.35, Math.PI + 0.2]) {
    const r = jer.r(-0.04 * u) + 0.05 * u, x = Math.sin(a) * r, z = Math.cos(a) * r;
    w.put(b.torso, w.ivory, turn(sack, 12, 2), at(x, -0.09 * u, z, 0, 0, 0));
    w.put(b.torso, w.leather, tube([new Vector3(x * 0.86, -0.02 * u, z * 0.86), new Vector3(x, -0.055 * u, z)], k(0.008 * u), 4));
    w.put(b.torso, w.ink, coat(sack, k(-0.04 * u), k(-0.025 * u), 0.004 * u, 12, 1), at(x, -0.09 * u, z));
  }

  // a quiver slung on his back, leaning over the shoulder, fletched arrows standing in it
  const qr = 0.07 * u, qh = 0.34 * u;
  const pot = new Profile([[0, qr * 0.9], [0.012 * u, qr], [qh - 0.02 * u, qr * 1.05], [qh, qr * 1.1]]);
  const qM = at(0, 0, 0, 0, 0, ls * 0.35).multiply(Matrix.Translation(0, 0.02 * u, -jer.r(0.15 * u) - 0.06 * u));
  w.put(b.torso, w.team, turn(pot, 16, 1), qM);
  for (const y of [0.0, qh - 0.03 * u]) w.put(b.torso, w.brass, coat(pot, k(y), k(y + 0.03 * u), 0.008 * u, 16, 1), qM);
  for (const [qx, qz, h] of [[0.025, 0.02, 0.2], [-0.03, 0.015, 0.25], [0.0, -0.03, 0.18]]) {
    const x = qx * u, z = qz * u, y1 = qh + h * u;
    w.put(b.torso, w.oak, tube([new Vector3(x, qh - 0.06 * u, z), new Vector3(x, y1, z)], k(0.009 * u), 5), qM);
    for (let f = 0; f < 3; f++) w.put(b.torso, w.ivory, plate(([[0, 0], [0.04, 0.02], [0.05, 0.11], [0.012, 0.12], [0, 0.11]] as Pt[]).map(([px, py]): Pt => [px * u, py * u]), 0.006 * u, 0.002 * u), at(x, y1 - 0.12 * u, z, 0, (f / 3) * Math.PI * 2 + qx * 20, 0).multiply(qM));
  }

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    const sl = new Profile([[-m.upperArm * 0.9, 0.048 * u], [-m.upperArm * 0.8, 0.056 * u], [-0.02 * u, 0.058 * u], [0.04 * u, 0.036 * u]]);
    w.put(s.sh, w.leather, turn(sl, 14, 2));
    const fa = w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.042 * u);
    // fur-cuffed leather gauntlets
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.5), 0.012 * u, 14, 3));
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.55), k(-m.foreArm * 0.42), 0.022 * u, 14, 1));
    w.fist(s.ha, 0.052 * u, s.sx, w.leather);
    w.limb(s.hp, m.thigh, 0.052 * u, 0.044 * u, w.ivory, w.walnut, 0.058 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.044 * u, 0.038 * u, w.ivory, w.walnut, 0.048 * u);
    // tall flying boots, toes pointing down as he dangles
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.92), k(-m.shin * 0.45), 0.012 * u, 14, 3));
    w.put(s.kn, w.ivory, coat(sh, k(-m.shin * 0.48), k(-m.shin * 0.4), 0.022 * u, 14, 1));
    w.put(s.kn, w.walnut, turn(new Profile([[-0.15, 0], [-0.1, 0.04], [-0.03, 0.055], [0.02, 0.05]], u), 12, 2), at(0, -m.shin + 0.08 * u, 0.02 * u, 0.35));
  }

  // head: a round bead in a leather flying cap, goggles pushed up, one eye shut to aim
  const hu = u * 1.15;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.15], [0.15, 0.162], [0.24, 0.14], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.leather, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.2 + 0.015 * Math.cos(a) : 0.05) * hu, k(0.31 * hu), 0.012 * hu, 36, 5));
  // ear flaps and a chin strap
  for (const sx of [-1, 1]) {
    w.put(b.neck, w.leather, plate(([[0, 0.06], [0.05, 0.05], [0.05, -0.05], [0.0, -0.075], [-0.05, -0.05], [-0.05, 0.05]] as Pt[]).map(([x, y]): Pt => [x * hu, y * hu]), 0.022 * hu, 0.008 * hu), at(sx * 0.158 * hu, 0.12 * hu, -0.01 * hu, 0, sx * Math.PI / 2));
    w.put(b.neck, w.ivory, plate(([[0, 0.05], [0.04, 0.04], [0.04, -0.04], [0.0, -0.06], [-0.04, -0.04], [-0.04, 0.04]] as Pt[]).map(([x, y]): Pt => [x * hu, y * hu]), 0.03 * hu, 0.008 * hu), at(sx * 0.162 * hu, 0.12 * hu, -0.01 * hu, 0, sx * Math.PI / 2));
  }
  // the goggles on the brow: brass rims, smoky lenses, a strap round the cap
  const gy = 0.235 * hu;
  w.put(b.neck, w.brass, coat(head, k(gy - 0.016 * hu), k(gy + 0.016 * hu), 0.016 * hu, 24, 1));
  for (const sx of [-1, 1]) {
    const gx = sx * 0.055 * hu, gz = Math.sqrt(Math.max(0, head.r(gy) ** 2 - gx * gx)) + 0.02 * hu;
    const rim = new Profile([[-0.022, 0.04], [-0.012, 0.05], [0.012, 0.05], [0.022, 0.04]], hu);
    const gM = at(gx, gy + 0.008 * hu, gz, Math.PI / 2 - 0.35, sx * 0.3);
    w.put(b.neck, w.brass, turn(rim, 14, 1), gM);
    w.put(b.neck, w.ink, turn(new Profile([[-0.002, 0.04], [0.016, 0.036], [0.024, 0]], hu), 14, 1), gM);
  }
  const rx = 0.162 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  w.part(b.neck, "eyes", new Vector3(0, 0.155 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[ls * 0.03, 0.155], [ls * 0.06, 0.158], [ls * 0.09, 0.152]]), leaf(0.016 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[ls * 0.025, 0.188], [ls * 0.06, 0.2], [ls * 0.1, 0.195]]), leaf(0.014 * hu), e, rx, 8));
  w.part(b.neck, "eyes", new Vector3(0, 0.1577 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.03, 0.163], [-ls * 0.06, 0.15], [-ls * 0.09, 0.16]]), leaf(0.016 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.025, 0.175], [-ls * 0.06, 0.185], [-ls * 0.1, 0.175]]), leaf(0.012 * hu), e, rx, 8));
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.04, 0.08], [0.0, 0.062], [0.04, 0.08]]), leaf(0.014 * hu), e, rx, 8));
  w.ball(b.neck, w.rouge, 0.022 * hu, 0, 0.12 * hu, head.r(0.12 * hu) + 0.006 * hu, 8);

  // ---- the balloon, carried on the torso: a hoop round his head, ropes, the envelope above ----
  const T = b.torso;
  const hoopY = m.torso + 0.3 * u, hoopR = 0.25 * u;
  w.put(T, w.walnut, tube(Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return new Vector3(Math.sin(a) * hoopR, hoopY, Math.cos(a) * hoopR); }), k(0.016 * u), 6));
  // ropes from the hoop down to the harness straps
  for (const a of [0.7, -0.7, Math.PI - 0.7, Math.PI + 0.7]) {
    const sx = Math.sign(Math.sin(a)), sz = Math.sign(Math.cos(a));
    w.put(T, w.ivory, tube([new Vector3(Math.sin(a) * hoopR, hoopY, Math.cos(a) * hoopR), new Vector3(sx * 0.09 * u, top + 0.02 * u, sz * 0.09 * u)], k(0.008 * u), 4));
  }
  // the envelope
  const yb = m.torso + 0.5 * u, H = 0.95 * u;
  const env = new Profile([[0, 0.11], [0.06, 0.13], [0.22, 0.27], [0.45, 0.4], [0.62, 0.42], [0.8, 0.34], [0.92, 0.17], [0.95, 0]], H, u);
  w.put(T, w.team, turn(env, 32, 3), at(0, yb, 0));
  // ivory gores, every other panel
  const rxE = 0.4 * u;
  for (let j = 0; j < 6; j++) {
    const x = ((j + 0.5) / 6) * Math.PI * 2 * rxE;
    w.put(T, w.ivory, stroke(env, Array.from({ length: 6 }, (_, q): Pt => [x, (0.08 + q * 0.16) * H * (q === 5 ? 0.96 : 1)]), k(((Math.PI * 2) / 12) * rxE), 0.008 * u, rxE, 28), at(0, yb, 0));
  }
  // brass bands round the waist and the mouth, a brass crown and finial on top
  w.put(T, w.brass, coat(env, k(0.58 * H), k(0.62 * H), 0.014 * u, 32, 1), at(0, yb, 0));
  w.put(T, w.walnut, coat(env, k(0), k(0.06 * H), 0.012 * u, 20, 1), at(0, yb, 0));
  w.put(T, w.brass, turn(new Profile([[0, 0.07], [0.03, 0.08], [0.06, 0.05], [0.1, 0.02], [0.16, 0]], u), 14, 2), at(0, yb + 0.92 * H, 0));
  w.ball(T, w.brass, 0.03 * u, 0, yb + 0.92 * H + 0.17 * u, 0, 8);
  // ropes from the envelope mouth to the hoop
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + 0.25, r0 = 0.11 * u;
    w.put(T, w.ivory, tube([new Vector3(Math.sin(a) * r0, yb + 0.01 * u, Math.cos(a) * r0), new Vector3(Math.sin(a) * hoopR, hoopY, Math.cos(a) * hoopR)], k(0.007 * u), 4));
  }
  // the burner hanging in the mouth: a brass pot on the ropes with a flame licking up
  const by = yb - 0.06 * u;
  w.put(T, w.brass, turn(new Profile([[-0.05, 0], [-0.04, 0.05], [0.0, 0.06], [0.02, 0.055]], u), 14, 2), at(0, by, 0));
  for (let j = 0; j < 3; j++) { const a = (j / 3) * Math.PI * 2; w.put(T, w.brass, tube([new Vector3(Math.sin(a) * 0.05 * u, by + 0.01 * u, Math.cos(a) * 0.05 * u), new Vector3(Math.sin(a) * 0.11 * u, yb + 0.01 * u, Math.cos(a) * 0.11 * u)], k(0.006 * u), 4)); }
  w.put(T, w.flame, turn(new Profile([[0, 0.045], [0.04, 0.05], [0.1, 0.03], [0.16, 0]], u), 10, 2), at(0, by + 0.01 * u, 0));

  // the bow in the off hand: deep enamel curve, ivory tips, an ivory string, an arrow nocked
  const bh = lr[0].ha;
  const L = 0.52 * u, D = 0.26 * u;
  const limbPts: number[][] = [];
  for (let j = 0; j <= 12; j++) { const t = -1 + j / 6; limbPts.push([0, t * L, -D * t * t + 0.03 * u]); }
  const bowPath = spline(limbPts, 40).map((p) => new Vector3(p[0], p[1], p[2]));
  w.put(bh, w.walnut, tube(bowPath, (t) => (0.015 + 0.015 * Math.cos((t - 0.5) * Math.PI)) * u, 8));
  w.put(bh, w.team, tube([new Vector3(0, -0.12 * u, 0.025 * u), new Vector3(0, 0.12 * u, 0.025 * u)], k(0.034 * u), 10));
  const tipZ = -D + 0.03 * u;
  for (const sy of [-1, 1]) w.put(bh, w.ivory, turn(new Profile([[-0.03, 0.017], [0.0, 0.022], [0.035, 0.014], [0.06, 0]], u), 8, 1), at(0, sy * L, tipZ, sy > 0 ? 0 : Math.PI));
  w.put(bh, w.ivory, tube([new Vector3(0, -L, tipZ), new Vector3(0, L, tipZ)], k(0.009 * u), 5));
  const ax = 0.03 * u, az0 = tipZ, az1 = 0.26 * u;
  w.put(bh, w.oak, tube([new Vector3(ax, 0, az0), new Vector3(ax, 0, az1)], k(0.01 * u), 5));
  w.put(bh, w.pewter, turn(new Profile([[0, 0.022], [0.06, 0]], u), 6, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(ax, 0, az1)));
  for (let f = 0; f < 3; f++) w.put(bh, w.team, plate(([[0, 0], [0.03, 0.02], [0.035, 0.08], [0.008, 0.09], [0, 0.08]] as Pt[]).map(([px, py]): Pt => [px * u, py * u]), 0.006 * u, 0.002 * u), Matrix.RotationZ((f / 3) * Math.PI * 2).multiply(Matrix.RotationX(Math.PI / 2)).multiply(Matrix.Translation(ax, 0, az0 + 0.01 * u)));

  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.9 }, build: balloonist };
export default design;
