import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The painter: a dauber who has spilled his own pot. A stout little peg in an ivory smock with team paint running
// down it from the shoulders in long drips; a folded newspaper hat; a paint pot slopping over in one fist and in the
// other an artist's mop brush as long as he is, its fat tip dripping. Tongue out, one eye screwed shut: all effort,
// no harm. The cheapest thing on the field.

function painter(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // the smock: a stout ivory bell from the knees to the neck
  const smock = new Profile([[-0.17, 0.165], [-0.14, 0.19], [-0.03, 0.185], [0.1, 0.165], [0.24, 0.145], [0.33, 0.125], [0.39, 0.09], [0.43, 0.06]], u);
  w.put(b.torso, w.ivory, turn(smock, 24, 3));
  // paint poured over the shoulders, running down in long drips, front and back
  const drips = (a: number) => (0.14 + 0.04 * Math.max(0, Math.cos(a)) - 0.2 * Math.pow(Math.max(0, Math.sin(a * 4 + 0.8)), 10) - 0.13 * Math.pow(Math.max(0, Math.sin(a * 7 + 2.2)), 12) + 0.012 * Math.sin(a * 11)) * u;
  w.put(b.torso, w.team, coat(smock, drips, k(0.43 * u), 0.011 * u, 72, 6));
  // a round drop at the foot of each long run
  for (let j = 0; j < 4; j++) {
    const a = (Math.PI / 2 - 0.8 + j * Math.PI * 2) / 4, y = drips(a) + 0.005 * u, r = smock.r(y) + 0.012 * u;
    w.ball(b.torso, w.team, 0.026 * u, Math.sin(a) * r, y, Math.cos(a) * r, 8);
  }
  // a leather pocket on the belly, three spare brushes poking out of it
  const py = -0.02 * u, pz = smock.r(py) + 0.012 * u;
  w.put(b.torso, w.leather, plate([[-0.08, -0.06], [0.08, -0.06], [0.085, 0.05], [-0.085, 0.05]].map(([x, y]): Pt => [x * u, y * u]), 0.02 * u, 0.007 * u), at(0.03 * u, py, pz, 0.12));
  for (const [x, t, h] of [[-0.03, -0.25, 0.17], [0.02, 0.05, 0.2], [0.07, 0.3, 0.15]]) {
    const base = new Vector3(x * u + 0.03 * u, py, pz - 0.005 * u), tip = base.add(new Vector3(Math.sin(t) * h * u, h * u, 0.02 * u));
    w.put(b.torso, w.maple, tube([base, tip], k(0.011 * u), 6));
    w.put(b.torso, x < 0 ? w.ink : w.team, tube([tip, tip.add(new Vector3(Math.sin(t) * 0.05 * u, 0.05 * u, 0.006 * u))], (q) => (0.018 - 0.014 * q) * u, 6));
  }
  w.put(b.torso, w.walnut, turn(new Profile([[m.torso - 0.1 * u, 0.06 * u], [m.torso - 0.02 * u, 0.075 * u], [m.torso + 0.03 * u, 0.06 * u]]), 14, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.07, 0.12], [0.02, 0.14], [0.05, 0.12]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.7, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.056 * u, 0.048 * u, w.maple, w.walnut, 0.066 * u);
    // baggy ivory sleeves, paint run down them too
    const sleeve = new Profile([[-0.15, 0.07], [-0.12, 0.09], [-0.04, 0.095], [0.03, 0.075], [0.07, 0]], u);
    const sM = at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.2);
    w.put(s.sh, w.ivory, turn(sleeve, 16, 2), sM);
    w.put(s.sh, w.team, coat(sleeve, (a) => (-0.03 - 0.08 * Math.pow(Math.max(0, Math.sin(a * 3 + s.sx)), 8)) * u, k(0.07 * u), 0.008 * u, 30, 4), sM);
    w.limb(s.el, m.foreArm, 0.05 * u, 0.043 * u, w.maple, w.walnut, 0.052 * u);
    w.fist(s.ha, 0.066 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.07 * u, 0.06 * u, w.oak, w.walnut, 0.074 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.06 * u, 0.052 * u, w.maple, w.walnut, 0.062 * u);
    // ivory trouser ends, a splash on one
    w.put(s.kn, w.ivory, coat(sh, k(-m.shin * 0.62), k(-m.shin * 0.05), 0.012 * u, 14, 3));
    w.put(s.kn, w.team, blob(sh, (s.sx > 0 ? 0.03 : -0.05) * u, -m.shin * 0.35, 0.03 * u, 0.026 * u, 0.018 * u, 0.06 * u, 0.35, 3 + s.sx));
    w.clog(s.kn, 0.085 * u, 0.15 * u, 0.09 * u, w.walnut, w.oak);
  }

  // head: a big round bead, tongue out, one eye screwed shut, a smear of paint across the cheek
  const hu = u * 1.22;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.168], [0.15, 0.182], [0.24, 0.158], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  const ls = lr[0].sx;
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.1 ? 0.3 : 0.07 + 0.025 * Math.sin(a * 7)) * hu, k(0.3 * hu), 0.012 * hu, 36, 4));
  // walnut tufts sticking out over the ears
  for (const x of [-1, 1]) w.put(b.neck, w.walnut, turn(new Profile([[0, 0.045], [0.04, 0.04], [0.08, 0.016], [0.1, 0]], hu), 8, 2), at(x * 0.16 * hu, 0.17 * hu, -0.03 * hu, 0, 0, -x * 1.85));
  // the open eye, wide and round-browed; the other screwed shut
  w.part(b.neck, "eyes", new Vector3(0, 0.1527 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.038, 0.15], [-ls * 0.064, 0.158], [-ls * 0.09, 0.15]]), leaf(0.02 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.03, 0.188], [-ls * 0.064, 0.206], [-ls * 0.1, 0.194]]), leaf(0.014 * hu), e, rx, 8));
  w.part(b.neck, "eyes", new Vector3(0, 0.1553 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[ls * 0.095, 0.162], [ls * 0.064, 0.148], [ls * 0.035, 0.156]]), leaf(0.016 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[ls * 0.03, 0.17], [ls * 0.064, 0.178], [ls * 0.1, 0.168]]), leaf(0.016 * hu), e, rx, 8));
  w.put(b.neck, w.rouge, blob(head, 0, 0.11 * hu, 0.03 * hu, 0.026 * hu, e * 2, rx));
  // tongue poked out of the corner of the mouth
  w.put(b.neck, w.ink, stroke(head, F([[-0.04, 0.066], [0.0, 0.06], [0.045, 0.07]]), leaf(0.016 * hu), e, rx, 8));
  w.put(b.neck, w.rouge, blob(head, ls * 0.032 * hu, 0.05 * hu, 0.016 * hu, 0.022 * hu, e * 1.6, rx));
  // the paint smear on the cheek
  w.put(b.neck, w.team, stroke(head, F([[ls * 0.06, 0.1], [ls * 0.1, 0.11], [ls * 0.15, 0.09]]), tail(0.045 * hu), e * 1.3, rx, 10));

  // the newspaper hat: two folded sheets leaning together, side to side, a band round the bottom
  const sheet: Pt[] = [[-0.2, 0], [-0.1, 0], [0, 0], [0.1, 0], [0.2, 0], [0.2, 0.055], [0.14, 0.065], [0.02, 0.25], [-0.02, 0.25], [-0.14, 0.065], [-0.2, 0.055]].map(([x, y]): Pt => [x * hu, y * hu]);
  const hatM = (z: number, tilt: number) => at(0, 0, z * hu, tilt).multiply(Matrix.Scaling(1.2, 1.2, 1.2)).multiply(at(0, 0.25 * hu, -0.01 * hu));
  for (const z of [-1, 1]) {
    w.put(b.neck, w.ivory, plate(sheet, 0.014 * hu, 0.005 * hu), hatM(z * 0.05, -z * 0.22));
    // newsprint: rows of ink dashes
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - r; c++) {
      const x0 = (-0.15 + r * 0.05 + c * 0.1) * hu, y0 = (0.04 + r * 0.045) * hu;
      w.put(b.neck, w.ink, plate([[x0, y0], [x0 + 0.075 * hu, y0], [x0 + 0.075 * hu, y0 + 0.014 * hu], [x0, y0 + 0.014 * hu]], 0.008 * hu, 0.002 * hu), at(0, 0, z * 0.008 * hu).multiply(hatM(z * 0.05, -z * 0.22)));
    }
  }
  w.put(b.neck, w.ivory, coat(head, k(0.2 * hu), k(0.275 * hu), 0.022 * hu, 24, 2));
  // a thumbprint of paint on the band
  w.put(b.neck, w.team, plate(Array.from({ length: 10 }, (_, j): Pt => { const a = (j / 10) * Math.PI * 2, r = (0.035 + 0.01 * Math.sin(a * 3)) * hu; return [Math.cos(a) * r, Math.sin(a) * r * 0.8]; }), 0.012 * hu, 0.004 * hu), at(0.07 * hu, 0.24 * hu, head.r(0.24 * hu) + 0.024 * hu, 0, 0.45, 0));

  // right hand: the mop brush, as long as he is, held like a club, its fat belly dipped in paint
  const bM = held(0, 0).multiply(Matrix.RotationX(-0.55)).multiply(Matrix.RotationY(0.45));
  const handle = new Profile([[-0.16, 0], [-0.15, 0.03], [-0.1, 0.036], [0.2, 0.032], [0.6, 0.028], [0.74, 0.034]], u);
  w.put(b.rightHand, w.oak, turn(handle, 10, 2), bM);
  w.put(b.rightHand, w.ivory, coat(handle, k(-0.15 * u), k(-0.11 * u), 0.006 * u, 10, 1), bM);
  const ferrule = new Profile([[0.72, 0.036], [0.74, 0.044], [0.86, 0.062], [0.88, 0.058]], u);
  w.put(b.rightHand, w.brass, turn(ferrule, 14, 1), bM);
  const bristle = new Profile([[0.86, 0.06], [0.93, 0.11], [1.03, 0.13], [1.13, 0.11], [1.23, 0.06], [1.3, 0]], u);
  w.put(b.rightHand, w.ivory, turn(bristle, 16, 3), bM);
  w.put(b.rightHand, w.team, coat(bristle, (a) => (1.12 - 0.07 * Math.pow(Math.max(0, Math.sin(a * 3 + 1)), 6)) * u, k(1.3 * u), 0.008 * u, 30, 4), bM);
  // a fat drop about to fall off the tip
  w.put(b.rightHand, w.team, ballGeo(0.035 * u, 8), at(0, 1.31 * u, 0.0).multiply(bM));

  // left hand: the paint pot, slopping over, hung by its wire handle
  const pot = new Profile([[-0.33, 0.085], [-0.32, 0.095], [-0.14, 0.11], [-0.13, 0.115]], u);
  const lh = lr[0].ha;
  w.put(lh, w.pewter, turn(pot, 18, 1));
  w.put(lh, w.team, turn(new Profile([[-0.15, 0], [-0.142, 0.104]], u), 18, 1));
  w.put(lh, w.team, coat(pot, (a) => (-0.17 - 0.09 * Math.pow(Math.max(0, Math.sin(a * 2 + 0.5)), 6) - 0.05 * Math.pow(Math.max(0, Math.sin(a * 5)), 8)) * u, k(-0.128 * u), 0.008 * u, 36, 4));
  w.put(lh, w.walnut, coat(pot, k(-0.31 * u), k(-0.29 * u), 0.008 * u, 18, 1));
  w.put(lh, w.walnut, turn(new Profile([[-0.336, 0], [-0.334, 0.09]], u), 18, 1));
  w.put(lh, w.brass, tube(Array.from({ length: 11 }, (_, j) => { const a = Math.PI * (j / 10); return new Vector3(-Math.cos(a) * 0.115 * u, -0.15 * u + Math.sin(a) * 0.15 * u, 0); }), k(0.009 * u), 6));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.92, bulk: 1.1, legLength: 0.9 }, build: painter };
export default design;
