import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, spline, ballGeo } from "../shop";

// The firework archer: a skinny little doll whose body is a paper rocket, twist-wrapped and brass-capped, with a lit
// firecracker for a hat, its fuse fizzing. A bucket of rocket-arrows on her back, a short horn bow in her fist with one
// arrow nocked, its head already burning. Soot on her cheek: she has done this before, and not always well.

/** A flame tongue seen face on: a fat bottom drawn up to a flicking point */
const tongue = (w0: number, h: number, lean: number): Pt[] => {
  const out: Pt[] = [];
  for (let j = 0; j <= 10; j++) { const t = j / 10, a = Math.PI * (1 - t); out.push([Math.cos(a) * w0, -Math.sin(a) * w0 * 0.8]); }
  out.push([w0 * 0.8, h * 0.3], [w0 * 0.35 + lean * 0.5, h * 0.7], [lean, h], [-w0 * 0.3 + lean * 0.4, h * 0.6], [-w0 * 0.8, h * 0.25]);
  return out;
};

function fireworkArcher(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx), ls = lr[0].sx;

  // a burning tuft: a flame ball with three tongues licking up from it
  const fire = (joint: typeof b.torso, M: Matrix, r: number) => {
    w.put(joint, w.flame, ballGeo(r, 10), M);
    for (const [ry, lean, hh] of [[0, 0.3, 2.6], [Math.PI / 2, -0.4, 2.0], [Math.PI / 4, 0.1, 1.6]] as const) {
      w.put(joint, w.flame, plate(tongue(r * 0.85, r * hh, r * lean), r * 0.35, r * 0.12), at(0, r * 0.2, 0, 0, ry).multiply(M));
    }
  };

  // the body: a paper rocket tube, enamel, wound round with an ivory paper twist, brass rings top and bottom
  const tubeP = new Profile([[-0.12, 0.105], [-0.1, 0.118], [0.0, 0.12], [0.3, 0.12], [0.37, 0.112], [0.41, 0.07], [0.45, 0.05]], u);
  w.put(b.torso, w.maple, turn(tubeP, 20, 3));
  w.put(b.torso, w.team, coat(tubeP, (a) => (-0.105 + 0.01 * Math.sin(a * 3)) * u, (a) => (0.36 + 0.01 * Math.sin(a * 4 + 1)) * u, 0.011 * u, 24, 8));
  const rxT = 0.12 * u;
  w.put(b.torso, w.ivory, stroke(tubeP, Array.from({ length: 9 }, (_, q): Pt => [(-Math.PI + (q / 8) * Math.PI * 3.6) * rxT, (-0.06 + (q / 8) * 0.38) * u]), k(0.03 * u), 0.02 * u, rxT, 40));
  for (const y of [-0.115, 0.34]) w.put(b.torso, w.brass, coat(tubeP, k(y * u), k((y + 0.03) * u), 0.02 * u, 20, 1));
  // a little match-cord sash, coiled at the hip
  w.put(b.torso, w.leather, coat(tubeP, k(0.0), k(0.03 * u), 0.024 * u, 20, 1));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.09], [0.02, 0.105], [0.05, 0.095]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.7, 0.038 * u], [0, 0.036 * u], [m.shoulderX * 0.7, 0.038 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // on her back: a bamboo bucket of rocket-arrows, heads up, each with its paper rocket and a black fuse
  const qr = 0.09 * u, qh = 0.36 * u;
  const bucket = new Profile([[0, qr], [qh, qr * 1.08]]);
  const qM = at(0, 0, 0, 0, 0, -ls * 0.28).multiply(Matrix.Translation(0, 0.02 * u, -0.19 * u));
  w.put(b.torso, w.oak, turn(bucket, 16, 1), qM);
  for (const y of [0.02, qh * 0.5, qh - 0.03 * u]) w.put(b.torso, w.walnut, coat(bucket, k(y), k(y + 0.022 * u), 0.008 * u, 16, 1), qM);
  w.put(b.torso, w.team, coat(bucket, k(0.08 * u), k(0.15 * u), 0.006 * u, 16, 1), qM);
  const rocket = new Profile([[0, 0.026], [0.012, 0.03], [0.1, 0.03], [0.11, 0.032], [0.13, 0.026], [0.17, 0]], u);
  for (const [ax, az, h] of [[0.035, 0.03, 0.2], [-0.04, 0.02, 0.26], [0.0, -0.04, 0.16], [0.045, -0.03, 0.3]]) {
    const x = ax * u, z = az * u, y0 = qh - 0.06 * u, y1 = qh + h * u;
    w.put(b.torso, w.oak, tube([new Vector3(x, y0, z), new Vector3(x, y1, z)], k(0.009 * u), 5), qM);
    w.put(b.torso, w.team, turn(rocket, 10, 1), at(x, y1 - 0.02 * u, z).multiply(qM));
    w.put(b.torso, w.ivory, coat(rocket, k(0.11 * u), k(0.17 * u), 0.003 * u, 10, 2), at(x, y1 - 0.02 * u, z).multiply(qM));
    w.put(b.torso, w.ink, tube([new Vector3(x, y1 - 0.015 * u, z + 0.03 * u), new Vector3(x + 0.02 * u, y1 - 0.06 * u, z + 0.05 * u)], k(0.005 * u), 4), qM);
  }
  // the strap across the chest
  w.put(b.torso, w.leather, tube([
    new Vector3(-ls * 0.1 * u, top + 0.02 * u, -0.07 * u), new Vector3(-ls * 0.06 * u, top + 0.02 * u, 0.07 * u),
    new Vector3(ls * 0.03 * u, 0.2 * u, tubeP.r(0.2 * u) + 0.02 * u), new Vector3(ls * 0.1 * u, 0.06 * u, tubeP.r(0.06 * u) + 0.018 * u),
    new Vector3(ls * 0.135 * u, 0.0, 0.0), new Vector3(ls * 0.06 * u, 0.02 * u, -0.13 * u),
  ], k(0.013 * u), 6, 24));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.046 * u);
    // little paper-cone shoulder caps
    w.put(s.sh, w.team, turn(new Profile([[-0.06, 0.06], [-0.02, 0.075], [0.03, 0.06], [0.06, 0]], u), 14, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.034 * u, 0.029 * u, w.maple, w.walnut, 0.036 * u);
    if (s.sx !== ls) w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.35), 0.01 * u, 12, 3));
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.044 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.042 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.85), k(-m.shin * 0.62), 0.008 * u, 12, 2));
    w.clog(s.kn, 0.055 * u, 0.12 * u, 0.065 * u, w.walnut, w.ink);
  }

  // head: a round bead, one brow singed short, a soot smudge on the cheek, mouth pursed to blow on the match
  const hu = u * 1.14;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.095], [0.07, 0.15], [0.15, 0.162], [0.23, 0.14], [0.3, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.ink, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.21 + 0.03 * Math.cos(a) : 0.06 + 0.02 * Math.sin(a * 3)) * hu, k(0.3 * hu), 0.009 * hu, 36, 5));
  const rx = 0.162 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // wide-awake slit eyes, brows up
    w.part(b.neck, "eyes", new Vector3(0, 0.148 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.146], [x * 0.058, 0.152], [x * 0.086, 0.146]]), leaf(0.016 * hu), e, rx, 8)));
    if (x === ls) w.put(b.neck, w.ink, stroke(head, F([[x * 0.028, 0.18], [x * 0.06, 0.196], [x * 0.095, 0.19]]), leaf(0.014 * hu), e, rx, 8));
    else w.put(b.neck, w.ink, stroke(head, F([[x * 0.04, 0.182], [x * 0.065, 0.188]]), leaf(0.012 * hu), e, rx, 4));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.022 * hu, 0.017 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, blob(head, -ls * 0.11 * hu, 0.075 * hu, 0.03 * hu, 0.022 * hu, e * 1.2, rx, 0.3, 4));
  w.put(b.neck, w.ink, blob(head, 0, 0.065 * hu, 0.013 * hu, 0.015 * hu, e * 1.3, rx));

  // the hat: a fat firecracker, enamel with ivory bands, a brass end, its fuse curling up out of the top and fizzing
  const cracker = new Profile([[0, 0.115], [0.012, 0.125], [0.2, 0.12], [0.215, 0.11], [0.22, 0]], hu);
  const cM = at(0, 0.24 * hu, -0.02 * hu, -0.1, 0, ls * 0.12);
  w.put(b.neck, w.team, turn(cracker, 20, 2), cM);
  for (const y of [0.04, 0.15]) w.put(b.neck, w.ivory, coat(cracker, k(y * hu), k((y + 0.025) * hu), 0.006 * hu, 20, 1), cM);
  w.put(b.neck, w.brass, coat(cracker, k(0.0), k(0.016 * hu), 0.008 * hu, 20, 1), cM);
  const fuse = spline([[0, 0.21, 0], [0.02, 0.28, 0.0], [-0.03, 0.33, -0.02], [0.01, 0.38, 0.0]], 12).map(([x, y, z]) => new Vector3(x * hu, y * hu, z * hu));
  w.put(b.neck, w.ink, tube(fuse, k(0.012 * hu), 6), cM);
  const tip = fuse[fuse.length - 1];
  fire(b.neck, at(tip.x, tip.y + 0.01 * hu, tip.z).multiply(cM), 0.046 * hu);

  // the bow in the right fist: short, deep-curled horn, enamel grip, a fire-arrow nocked across it
  const bh = lr[1].ha;
  const L = 0.42 * u;
  // the shot holds the right fist out, its +Z up and +Y back at the archer: the bow is built up +Y with its string toward -Z and stood up there
  const B = Matrix.RotationX(Math.PI / 2);
  const limbPts: number[][] = [];
  for (let j = 0; j <= 12; j++) { const t = -1 + j / 6, a = Math.abs(t); limbPts.push([0, t * L, -0.12 * u * a * a + 0.12 * u * a * a * a * a + 0.03 * u]); }
  const bowPath = spline(limbPts, 36).map((p) => new Vector3(p[0], p[1], p[2]));
  w.put(bh, w.ink, tube(bowPath, (t) => (0.018 + 0.016 * Math.cos((t - 0.5) * Math.PI)) * u, 8), B);
  for (const sy of [-1, 1]) w.put(bh, w.team, ballGeo(0.022 * u, 8), at(0, sy * L, 0.03 * u).multiply(B));
  w.put(bh, w.team, tube([new Vector3(0, -0.075 * u, 0.03 * u), new Vector3(0, 0.075 * u, 0.03 * u)], k(0.03 * u), 10), B);
  w.put(bh, w.ivory, tube([new Vector3(0, -L, 0.03 * u), new Vector3(0, 0, -0.12 * u), new Vector3(0, L, 0.03 * u)], k(0.004 * u), 4), B);
  // the arrow: shaft from the string out over the fist, a paper rocket lashed behind the head, the head on fire
  const az0 = -0.12 * u, az1 = 0.36 * u, ay = 0.0, ax = -ls * 0.035 * u;
  w.put(bh, w.oak, tube([new Vector3(ax, ay, az0), new Vector3(ax, ay, az1)], k(0.009 * u), 5), B);
  for (let f = 0; f < 3; f++) w.put(bh, w.ivory, plate([[0, 0], [0.018, 0.012], [0.02, 0.07], [0, 0.07]].map(([px, py]): Pt => [px * u, py * u]), 0.005 * u, 0.002 * u), Matrix.RotationX(Math.PI / 2).multiply(Matrix.RotationZ((f / 3) * Math.PI * 2)).multiply(Matrix.Translation(ax, ay, az0 + 0.005 * u)).multiply(B));
  const rk = new Profile([[0, 0.034], [0.012, 0.04], [0.13, 0.04], [0.14, 0.034]], u);
  const rkM = at(ax, ay, az1 - 0.17 * u, Math.PI / 2);
  w.put(bh, w.team, turn(rk, 10, 1), rkM.multiply(B));
  w.put(bh, w.ivory, coat(rk, k(0.05 * u), k(0.07 * u), 0.004 * u, 10, 1), rkM.multiply(B));
  fire(bh, at(ax, ay, az1 + 0.03 * u).multiply(B), 0.055 * u);

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.9, bulk: 0.8, legLength: 1.05 }, build: fireworkArcher };
export default design;
