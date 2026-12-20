import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, held, onSurface, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The clubber: a squat, top-heavy little bruiser hauling a giant skittle for a club. The skittle is dipped in team
// enamel and hammered full of brass studs; the brute himself is a stump of a figure with war paint slapped on his
// chest, a sprouting topknot and a gap-toothed grin. No armour, nothing fancy: the cheapest thing that hits hard.

function clubber(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // a top-heavy chest turned like a tree stump flaring up into big shoulders
  const ch = new Profile([[-0.12 * u, 0.13 * u], [-0.08 * u, 0.15 * u], [0.04 * u, 0.16 * u], [0.16 * u, 0.205 * u], [top - 0.06 * u, 0.235 * u], [top, 0.205 * u], [top + 0.04 * u, 0.12 * u], [top + 0.07 * u, 0.06 * u]]);
  w.put(b.torso, w.maple, turn(ch, 26, 3));
  // war paint: enamel slapped on from the shoulders down, dripping in ragged tongues
  w.put(b.torso, w.team, coat(ch, (a) => (0.02 + 0.05 * Math.abs(Math.sin(a * 3.5)) + 0.015 * Math.sin(a * 11)) * u, (a) => top + (0.035 + 0.01 * Math.sin(a * 4)) * u, 0.012 * u, 40, 8));
  // an ivory zig-zag slashed across the paint, front and back
  const rxC = 0.2 * u;
  for (const c of [0, Math.PI * rxC]) {
    const zz: Pt[] = Array.from({ length: 7 }, (_, q): Pt => [c + (-0.18 + q * 0.06) * u, (0.2 + (q % 2 ? 0.05 : 0)) * u]);
    w.put(b.torso, w.ivory, stroke(ch, zz, (t) => 0.035 * u * (0.6 + 0.4 * Math.sin(t * Math.PI)), 0.022 * u, rxC, 24));
  }
  // a rope belt with a knot
  w.put(b.torso, w.leather, coat(ch, (a) => (-0.06 + 0.008 * Math.sin(a * 2)) * u, (a) => (-0.025 + 0.008 * Math.sin(a * 2)) * u, 0.014 * u, 24, 2));
  w.ball(b.torso, w.leather, 0.035 * u, 0.08 * u, -0.045 * u, ch.r(-0.045 * u) + 0.01 * u, 8);
  // shorts: a short turned cup round the hips
  w.put(b.hip, w.walnut, turn(new Profile([[-0.16, 0.15], [-0.13, 0.175], [-0.04, 0.17], [0.04, 0.14], [0.07, 0.1]], u), 20, 2));
  // a necklace of big ivory fangs
  const n = 9;
  for (let j = 0; j < n; j++) {
    const a = ((j - (n - 1) / 2) / n) * Math.PI * 1.1, yy = top + 0.02 * u - 0.06 * u * Math.cos(a), rr = ch.r(yy) + 0.02 * u;
    const p = new Vector3(Math.sin(a) * rr, yy, Math.cos(a) * rr);
    w.put(b.torso, w.ivory, turn(new Profile([[-0.08, 0], [-0.05, 0.016], [-0.01, 0.024], [0.01, 0.018]], u), 8, 2), at(p.x, p.y, p.z, -0.25, a));
  }
  w.put(b.torso, w.leather, tube(Array.from({ length: 13 }, (_, j) => { const a = ((j - 6) / 12) * Math.PI * 1.25, yy = top + 0.03 * u - 0.06 * u * Math.cos(a), rr = ch.r(yy) + 0.012 * u; return new Vector3(Math.sin(a) * rr, yy, Math.cos(a) * rr); }), k(0.008 * u), 5));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.075 * u], [0, 0.07 * u], [m.shoulderX * 0.7, 0.075 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.075 * u, 0.06 * u, w.maple, w.walnut, 0.085 * u);
    // a painted band round each big upper arm
    w.put(s.sh, w.team, turn(new Profile([[-0.1, 0.075], [-0.085, 0.082], [-0.05, 0.08], [-0.035, 0.07]], u), 14, 1));
    const fa = w.limb(s.el, m.foreArm, 0.068 * u, 0.058 * u, w.maple, w.walnut, 0.068 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.5), 0.012 * u, 14, 3));
    w.fist(s.ha, 0.08 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.08 * u, 0.066 * u, w.oak, w.walnut, 0.085 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.064 * u, 0.056 * u, w.maple, w.walnut, 0.066 * u);
    // shin bindings
    for (let j = 0; j < 3; j++) w.put(s.kn, w.leather, coat(sh, (a) => -m.shin * (0.75 - j * 0.12) + 0.01 * u * Math.sin(a), (a) => -m.shin * (0.7 - j * 0.12) + 0.01 * u * Math.sin(a), 0.008 * u, 12, 1));
    // big bare feet
    w.clog(s.kn, 0.09 * u, 0.15 * u, 0.08 * u, w.maple, w.walnut);
  }

  // head: a small, heavy-jawed bead, low brow, angry slits, a gap-toothed grin, a topknot sprouting up
  const hu = u * 1.05;
  const head = new Profile([[-0.03, 0.06], [0.0, 0.12], [0.06, 0.175], [0.13, 0.17], [0.2, 0.15], [0.26, 0.11], [0.29, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // a heavy brow slanting down to the nose, slit eyes under it
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.16], [x * 0.06, 0.175], [x * 0.11, 0.19]]), leaf(0.034 * hu), e, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1423 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.14], [x * 0.06, 0.145], [x * 0.088, 0.142]]), leaf(0.016 * hu), e, rx, 8)));
    // war stripes on the cheeks
    for (const dy of [0, 0.03]) w.put(b.neck, w.team, stroke(head, F([[x * 0.085, 0.11 - dy], [x * 0.13, 0.108 - dy]]), leaf(0.018 * hu), e * 1.2, rx, 6));
  }
  // a wide grin with one tooth missing
  w.put(b.neck, w.ink, blob(head, 0, 0.06 * hu, 0.07 * hu, 0.026 * hu, e, rx));
  for (const x of [-0.04, -0.013, 0.04]) w.put(b.neck, w.ivory, blob(head, x * hu, 0.07 * hu, 0.011 * hu, 0.011 * hu, e * 1.6, rx));
  w.put(b.neck, w.rouge, blob(head, 0, 0.11 * hu, 0.022 * hu, 0.02 * hu, e * 1.4, rx));
  // topknot: a walnut tuft bound with a brass ring, flopping forward
  const knot = new Profile([[0, 0.05], [0.04, 0.065], [0.1, 0.06], [0.18, 0.04], [0.24, 0]], hu);
  const kM = at(0, 0.27 * hu, -0.02 * hu, 0.35);
  w.put(b.neck, w.walnut, turn(knot, 12, 2), kM);
  w.put(b.neck, w.brass, coat(knot, k(0.035 * hu), k(0.065 * hu), 0.01 * hu, 12, 1), kM);
  w.put(b.neck, w.walnut, coat(head, (a) => (0.2 + 0.03 * Math.abs(Math.sin(a * 5)) + (Math.cos(a) > 0.6 ? 0.03 : -0.05)) * hu, k(0.29 * hu), e, 30, 4));

  // the club: a giant skittle, enamel-dipped, studded with brass, a grip wound in leather
  const sk = new Profile([[-0.14, 0], [-0.13, 0.035], [-0.1, 0.04], [0.05, 0.035], [0.18, 0.04], [0.28, 0.065], [0.42, 0.11], [0.56, 0.135], [0.66, 0.12], [0.72, 0.08], [0.745, 0]], u);
  const out = Matrix.Scaling(1.25, 1.25, 1.25).multiply(held(0, 0)).multiply(Matrix.RotationX(0.6)).multiply(Matrix.RotationY(0.4));
  w.put(b.rightHand, w.maple, turn(sk, 16, 3), out);
  w.put(b.rightHand, w.leather, coat(sk, k(-0.1 * u), k(0.1 * u), 0.008 * u, 12, 3), out);
  w.put(b.rightHand, w.team, coat(sk, (a) => (0.26 + 0.02 * Math.sin(a * 3)) * u, k(0.745 * u), 0.008 * u, 24, 8), out);
  for (const y of [0.38, 0.455]) w.put(b.rightHand, w.ivory, coat(sk, k(y * u), k((y + 0.03) * u), 0.012 * u, 24, 1), out);
  const rxS = 0.13 * u;
  for (let r = 0; r < 2; r++) for (let j = 0; j < 7; j++) {
    const yy = (0.54 + r * 0.09) * u, a = ((j + r * 0.5) / 7) * Math.PI * 2;
    const p = onSurface(sk, a * rxS, yy, 0.012 * u, rxS);
    w.put(b.rightHand, w.brass, ballGeo(0.026 * u, 6), at(p.x, p.y, p.z).multiply(out));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.15, legLength: 0.88 }, build: clubber };
export default design;
