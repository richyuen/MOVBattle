import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, spline } from "../shop";

// The archer: a lanky clothes-peg doll, all neck and shins, with a pencil-pot of arrows on her back, an arrow stuck
// through her top-knot, and a recurve bow whose tips roll up into fiddle scrolls. One eye shut, sighting.

function archer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const ls = sides(ctx)[0].sx;

  // a thin peg torso: enamel jerkin, a leather belt, the peg's split showing below
  const peg = new Profile([[-0.12, 0.1], [-0.08, 0.12], [0.02, 0.118], [0.16, 0.11], [0.28, 0.115], [0.36, 0.1], [0.41, 0.06], [0.45, 0.05]], u);
  w.put(b.torso, w.maple, turn(peg, 20, 3));
  w.put(b.torso, w.team, coat(peg, (a) => (-0.1 + 0.014 * Math.sin(a * 3)) * u, (a) => (0.36 + 0.01 * Math.sin(a * 5 + 1)) * u, 0.011 * u, 24, 8));
  w.put(b.torso, w.leather, coat(peg, k(-0.02 * u), k(0.025 * u), 0.02 * u, 22, 2));
  w.put(b.torso, w.brass, plate([[-0.03, -0.028], [0.03, -0.028], [0.03, 0.028], [-0.03, 0.028]].map(([x, y]): Pt => [x * u, y * u]), 0.014 * u, 0.004 * u), at(0, 0.002 * u, peg.r(0) + 0.024 * u));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.095], [0.02, 0.112], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.034 * u], [-m.shoulderX * 0.7, 0.042 * u], [0, 0.04 * u], [m.shoulderX * 0.7, 0.042 * u], [m.shoulderX, 0.034 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the pencil-pot quiver on the back, leaning over the bow-arm's far shoulder, full of fletched arrows
  const qr = 0.085 * u, qh = 0.46 * u;
  const pot = new Profile([[0, qr * 0.92], [0.012 * u, qr], [qh - 0.02 * u, qr * 1.04], [qh, qr * 1.1]]);
  const qM = at(0, 0, 0, 0, 0, ls * 0.32).multiply(Matrix.Translation(-ls * 0.0 * u, 0.02 * u, -0.17 * u));
  w.put(b.torso, w.team, turn(pot, 18, 1), qM);
  for (const y of [0.0, qh * 0.5, qh - 0.03 * u]) w.put(b.torso, w.brass, coat(pot, k(y), k(y + 0.03 * u), 0.008 * u, 18, 1), qM);
  for (const [ax, az, h] of [[0.03, 0.025, 0.3], [-0.035, 0.02, 0.36], [0.0, -0.035, 0.27], [0.04, -0.03, 0.4], [-0.035, -0.03, 0.32]]) {
    const x = ax * u, z = az * u, y0 = qh - 0.08 * u, y1 = qh + h * u;
    w.put(b.torso, w.oak, tube([new Vector3(x, y0, z), new Vector3(x, y1, z)], k(0.009 * u), 5), qM);
    // fletching: three ivory vanes and a team nock
    for (let f = 0; f < 3; f++) {
      const ang = (f / 3) * Math.PI * 2 + ax * 20;
      w.put(b.torso, w.ivory, plate([[0, 0], [0.06, 0.03], [0.07, 0.15], [0.02, 0.16], [0, 0.15]].map(([px, py]): Pt => [px * u, py * u]), 0.006 * u, 0.002 * u), at(x, y1 - 0.17 * u, z, 0, ang, 0).multiply(qM));
    }
    w.put(b.torso, w.team, turn(new Profile([[0, 0.014], [0.02, 0.016], [0.03, 0]], u), 8, 1), at(x, y1, z).multiply(qM));
  }
  // the strap from the quiver across the chest
  w.put(b.torso, w.leather, tube([
    new Vector3(ls * 0.1 * u, top + 0.02 * u, -0.07 * u), new Vector3(ls * 0.06 * u, top + 0.02 * u, 0.08 * u),
    new Vector3(-ls * 0.03 * u, 0.2 * u, peg.r(0.2 * u) + 0.012 * u), new Vector3(-ls * 0.1 * u, 0.05 * u, peg.r(0.05 * u) + 0.01 * u),
    new Vector3(-ls * 0.13 * u, 0.0, 0.0), new Vector3(-ls * 0.06 * u, 0.02 * u, -0.13 * u),
  ], k(0.014 * u), 6, 24));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // a little enamel shoulder disc on each side
    w.put(s.sh, w.team, turn(new Profile([[-0.07, 0.07], [-0.03, 0.085], [0.02, 0.075], [0.05, 0.04], [0.06, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.04 * u);
    // the bow arm wears a long leather bracer
    if (s.sx !== ls) w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.3), 0.012 * u, 14, 3));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.056 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.046 * u);
    // tall laced boots
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.85), (a) => -m.shin * (0.42 + 0.03 * Math.cos(a)), 0.01 * u, 14, 3));
    w.clog(s.kn, 0.06 * u, 0.13 * u, 0.07 * u, w.walnut, w.ink);
  }

  // head: a long egg, one eye squeezed shut to sight, hair pulled up into a top-knot with an arrow through it
  const hu = u * 1.12;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.095], [0.08, 0.15], [0.18, 0.158], [0.27, 0.13], [0.34, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.35 ? 0.235 + 0.04 * Math.cos(a) : 0.07 + 0.02 * Math.sin(a * 3)) * hu, k(0.34 * hu), 0.01 * hu, 36, 5));
  const knot = new Profile([[0, 0.05], [0.03, 0.075], [0.08, 0.08], [0.13, 0.05], [0.15, 0]], hu);
  const kM = at(0, 0.3 * hu, -0.04 * hu, -0.35);
  w.put(b.neck, w.walnut, turn(knot, 14, 2), kM);
  w.put(b.neck, w.team, coat(knot, k(0.0), k(0.03 * hu), 0.008 * hu, 14, 1), kM);
  // the arrow skewered through the knot, side to side
  const kc = Vector3.TransformCoordinates(new Vector3(0, 0.08 * hu, 0), kM);
  const a0 = kc.add(new Vector3(-0.2 * hu, -0.02 * hu, 0)), a1 = kc.add(new Vector3(0.2 * hu, 0.02 * hu, 0));
  w.put(b.neck, w.oak, tube([a0, a1], k(0.01 * hu), 5));
  w.put(b.neck, w.pewter, turn(new Profile([[0, 0.022], [0.05, 0]], hu), 4, 1), at(a1.x, a1.y, a1.z, 0, 0, -Math.PI / 2 + 0.1));
  for (let f = 0; f < 3; f++) w.put(b.neck, w.ivory, plate([[0, 0], [0.02, 0.012], [0.07, 0.03], [0.075, 0.0]].map(([px, py]): Pt => [px * hu, py * hu]), 0.005 * hu, 0.002 * hu), at(a0.x + 0.005 * hu, a0.y, a0.z, (f / 3) * Math.PI * 2, 0, 0));

  const rx = 0.158 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // aiming eye: a narrow slit under a lifted brow; the other screwed shut
  w.part(b.neck, "eyes", new Vector3(0, 0.1603 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[ls * 0.03, 0.16], [ls * 0.06, 0.163], [ls * 0.09, 0.158]]), leaf(0.016 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[ls * 0.025, 0.195], [ls * 0.06, 0.21], [ls * 0.1, 0.205]]), leaf(0.014 * hu), e, rx, 8));
  w.part(b.neck, "eyes", new Vector3(0, 0.1633 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.03, 0.17], [-ls * 0.06, 0.155], [-ls * 0.09, 0.165]]), leaf(0.016 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.025, 0.18], [-ls * 0.06, 0.19], [-ls * 0.1, 0.18]]), leaf(0.012 * hu), e, rx, 8));
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.024 * hu, 0.018 * hu, e * 0.7, rx));
  // tongue poked out of the corner of the mouth in concentration
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.07], [0.0, 0.066], [0.035, 0.072]]), leaf(0.012 * hu), e, rx, 8));
  w.put(b.neck, w.rouge, blob(head, ls * 0.03 * hu, 0.058 * hu, 0.012 * hu, 0.014 * hu, e * 1.6, rx));

  // the bow in the right fist: a recurve, limbs swept back, tips curled forward into fiddle scrolls
  // (the shot holds the right fist out, its +Z up and +Y back at the archer: the bow is built up +Y with its string toward -Z and stood up there)
  const bh = sides(ctx)[1].ha;
  w.held(bh, Matrix.RotationX(Math.PI / 2), () => {
  const L = 0.5 * u;
  const limbPts: number[][] = [];
  for (let j = 0; j <= 12; j++) {
    const t = -1 + j / 6, at1 = Math.abs(t);
    limbPts.push([0, t * L, -0.17 * u * at1 * at1 + 0.03 * u]);
  }
  const bowPath = spline(limbPts, 40).map((p) => new Vector3(p[0], p[1], p[2]));
  w.put(bh, w.team, tube(bowPath, (t) => (0.016 + 0.014 * Math.cos((t - 0.5) * Math.PI)) * u, 8));
  // grip, wrapped
  w.put(bh, w.leather, tube([new Vector3(0, -0.07 * u, 0.03 * u), new Vector3(0, 0.07 * u, 0.03 * u)], k(0.032 * u), 10));
  // scrolls at both tips
  for (const sy of [-1, 1]) {
    const tip = new Vector3(0, sy * L, -0.14 * u);
    const sc: Vector3[] = [];
    for (let q = 0; q <= 14; q++) {
      const a = (q / 14) * Math.PI * 1.7, r = 0.06 * u * (1 - q / 22);
      sc.push(new Vector3(0, tip.y + sy * Math.sin(a) * r, tip.z + 0.06 * u - Math.cos(a) * r));
    }
    w.put(bh, w.maple, tube(sc, (t) => (0.016 - 0.006 * t) * u, 6));
    w.ball(bh, w.brass, 0.016 * u, 0, sc[sc.length - 1].y, sc[sc.length - 1].z, 8);
  }
  // the string, drawn taut between the tips behind the grip
  w.put(bh, w.ivory, tube([new Vector3(0, -L, -0.14 * u), new Vector3(0, L, -0.14 * u)], k(0.005 * u), 4));

  });
  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.12, bulk: 0.85 }, build: archer };
export default design;
