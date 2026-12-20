import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, roundRect, sides } from "../shop";

// The farmer: a gangly peg of a hand in enamel dungarees under a straw hat as wide as his shoulders, chewing a straw,
// standing his hayfork up beside him like a flag: four long pewter tines on a brass yoke, the shaft ringed in enamel,
// and an apple he has already speared. Plain wood, no armour: cheap, but he has reach.

function farmer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a peg torso: shirt of plain maple, dungarees dipped up to a square bib in front, low across the back
  const peg = new Profile([[-0.13, 0.13], [-0.09, 0.15], [0.04, 0.148], [0.18, 0.138], [0.3, 0.14], [0.37, 0.115], [0.42, 0.065], [0.46, 0.05]], u);
  w.put(b.torso, w.ivory, turn(peg, 22, 3));
  const bib = (a: number) => { const c = Math.cos(a); return (c > 0.62 ? 0.3 : c < -0.62 ? 0.24 : 0.13 + 0.02 * Math.sin(a * 5)) * u; };
  w.put(b.torso, w.team, coat(peg, k(-0.125 * u), bib, 0.012 * u, 40, 8));
  // braces over the shoulders, front to back, brass buttons where they meet the bib
  for (const x of [-1, 1]) {
    const rxP = 0.14 * u;
    w.put(b.torso, w.team, stroke(peg, [[x * 0.075 * u, 0.29 * u], [x * 0.085 * u, 0.36 * u], [x * 0.1 * u, 0.43 * u]], k(0.04 * u), 0.016 * u, rxP, 8));
    w.put(b.torso, w.team, stroke(peg, [[Math.PI * rxP - x * 0.075 * u, 0.1 * u], [Math.PI * rxP - x * 0.09 * u, 0.28 * u], [Math.PI * rxP - x * 0.1 * u, 0.43 * u]], k(0.04 * u), 0.016 * u, rxP, 10));
    w.ball(b.torso, w.brass, 0.022 * u, x * 0.075 * u, 0.285 * u, peg.r(0.285 * u) + 0.02 * u, 8);
  }
  // a bib pocket with a stub of pencil and a walnut stitch line
  const pkt: Pt[] = roundRect(0.13 * u, 0.09 * u, 0.02 * u, 2);
  const pM = at(0, 0.2 * u, peg.r(0.2 * u) + 0.016 * u, -0.08);
  w.put(b.torso, w.team, plate(pkt, 0.022 * u, 0.008 * u), pM);
  w.put(b.torso, w.ivory, plate(roundRect(0.13 * u, 0.018 * u, 0.008 * u, 1), 0.026 * u, 0.006 * u), at(0, 0.035 * u, 0).multiply(pM));
  w.put(b.torso, w.ivory, tube([new Vector3(0.035 * u, 0.02 * u, 0.0), new Vector3(0.045 * u, 0.1 * u, 0.0)], k(0.012 * u), 6), pM);
  // a patch on the seat of the pants
  w.put(b.torso, w.ivory, plate(roundRect(0.12 * u, 0.1 * u, 0.015 * u, 2), 0.02 * u, 0.008 * u), at(0.04 * u, -0.05 * u, -peg.r(-0.05 * u) - 0.02 * u, 0, Math.PI, 0.15));
  w.put(b.hip, w.team, turn(new Profile([[-0.12, 0.1], [-0.09, 0.14], [0.0, 0.15], [0.05, 0.13]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.038 * u], [-m.shoulderX * 0.7, 0.046 * u], [0, 0.044 * u], [m.shoulderX * 0.7, 0.046 * u], [m.shoulderX, 0.038 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.046 * u, 0.038 * u, w.maple, w.walnut, 0.054 * u);
    // shirt sleeves rolled to the elbow
    w.put(s.sh, w.ivory, turn(new Profile([[-0.24, 0.058], [-0.22, 0.066], [-0.1, 0.064], [0.0, 0.07], [0.04, 0.05], [0.06, 0]], u), 14, 2), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.15));
    w.limb(s.el, m.foreArm, 0.042 * u, 0.035 * u, w.maple, w.walnut, 0.046 * u);
    w.fist(s.ha, 0.056 * u, s.sx, w.maple);
    // trouser legs in the dungaree enamel, one with a patch on the knee
    const th = w.limb(s.hp, m.thigh, 0.062 * u, 0.052 * u, w.oak, w.walnut, 0.066 * u);
    w.put(s.hp, w.team, coat(th, (a) => -m.thigh - (0.01 + 0.01 * Math.sin(a * 3)) * u, k(-0.02 * u), 0.012 * u, 18, 6));
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.05 * u, 0.044 * u, w.maple, w.walnut, 0.054 * u);
    if (s === lr[0]) w.put(s.kn, w.ivory, plate(roundRect(0.07 * u, 0.07 * u, 0.012 * u, 2), 0.016 * u, 0.006 * u), at(0, -0.02 * u, 0.062 * u, 0, 0, 0.2));
    // tall rubber boots
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.95), (a) => -m.shin * (0.45 + 0.04 * Math.sin(a)), 0.014 * u, 14, 3));
    w.clog(s.kn, 0.08 * u, 0.15 * u, 0.09 * u, w.walnut, w.ink);
  }

  // head: a long egg, freckled, a gap-toothed grin, a straw stuck in the corner of his mouth
  const hu = u * 1.12;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.09], [0.08, 0.15], [0.17, 0.158], [0.26, 0.135], [0.32, 0.08], [0.34, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.155 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // happy dash eyes, eyebrows raised
    w.part(b.neck, "eyes", new Vector3(0, 0.1527 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.055, 0.158], [x * 0.08, 0.15]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.188], [x * 0.06, 0.198], [x * 0.09, 0.19]]), leaf(0.013 * hu), e, rx, 8));
    for (const [fx, fy] of [[0.07, 0.115], [0.095, 0.125], [0.11, 0.105]]) w.put(b.neck, w.walnut, blob(head, x * fx * hu, fy * hu, 0.007 * hu, 0.007 * hu, e * 1.2, rx));
    // sideburns
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.14, 0.2], [x * 0.145, 0.15], [x * 0.14, 0.11]]), leaf(0.03 * hu), e, rx, 8));
  }
  const ls = lr[0].sx;
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.075], [0.0, 0.058], [0.05, 0.075]]), leaf(0.026 * hu), e, rx, 10));
  w.put(b.neck, w.ivory, blob(head, -0.014 * hu, 0.07 * hu, 0.011 * hu, 0.01 * hu, e * 1.7, rx));
  w.put(b.neck, w.rouge, blob(head, 0, 0.105 * hu, 0.022 * hu, 0.02 * hu, e * 1.5, rx));
  // the straw
  const mz = head.r(0.07 * hu);
  w.put(b.neck, w.ivory, tube([new Vector3(-ls * 0.035 * hu, 0.068 * hu, mz * 0.85), new Vector3(-ls * 0.13 * hu, 0.05 * hu, mz + 0.12 * hu), new Vector3(-ls * 0.21 * hu, 0.07 * hu, mz + 0.18 * hu)], (t) => (0.011 - t * 0.005) * hu, 5, 6));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.5 ? 0.24 : 0.1 + 0.03 * Math.sin(a * 4)) * hu, k(0.34 * hu), e, 30, 4));
  // the straw hat: a wide flat brim, a round crown, an enamel band, a fringe of loose straws
  const hat = new Profile([[0, 0.36], [0.012, 0.37], [0.022, 0.345], [0.03, 0.17], [0.07, 0.165], [0.13, 0.15], [0.16, 0.12], [0.17, 0]], hu);
  const hatM = at(0, 0.27 * hu, -0.01 * hu, -0.1, 0, 0.06);
  w.put(b.neck, w.ivory, turn(hat, 30, 2), hatM);
  w.put(b.neck, w.team, coat(hat, k(0.035 * hu), k(0.075 * hu), 0.008 * hu, 26, 2), hatM);
  for (const y of [0.1, 0.135]) w.put(b.neck, w.oak, coat(hat, k(y * hu), k((y + 0.008) * hu), 0.004 * hu, 22, 1), hatM);
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2 + 0.2, r = 0.36 * hu, dr = (0.035 + 0.02 * ((j * 7) % 3)) * hu;
    w.put(b.neck, w.ivory, tube([new Vector3(Math.sin(a) * (r - 0.01 * hu), 0.008 * hu, Math.cos(a) * (r - 0.01 * hu)), new Vector3(Math.sin(a + 0.04) * (r + dr), -0.01 * hu, Math.cos(a + 0.04) * (r + dr))], (t) => (0.01 - t * 0.006) * hu, 4), hatM);
  }

  // the hayfork, stood up beside him
  const L = 1.55 * u, r = 0.03 * u;
  const lean = Matrix.RotationX(0.12).multiply(Matrix.RotationZ(lr[1].sx * 0.32));
  const F0 = Matrix.Translation(0, -L * 0.3, 0).multiply(lean);
  // the shaft: a D-grip at the butt, enamel rings, a brass ferrule
  const shaft = new Profile([[0, r * 0.9], [r * 0.5, r * 1.2], [L * 0.5, r * 1.05], [L - r * 2, r * 0.95], [L, r * 0.8]]);
  w.put(b.rightHand, w.oak, turn(shaft, 10, 2), F0);
  for (const [a, h] of [[0.06, 0.08], [0.24, 0.04], [0.55, 0.04], [0.68, 0.14]]) w.put(b.rightHand, w.team, coat(shaft, k(L * a), k(L * (a + h)), r * 0.15, 10, 1), F0);
  const dg = Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI; return new Vector3(Math.cos(a) * 0.075 * u, -Math.sin(a) * 0.1 * u + 0.01 * u, 0); });
  w.put(b.rightHand, w.oak, tube(dg, k(r * 0.75), 8), F0);
  w.put(b.rightHand, w.walnut, tube(line(new Vector3(-0.08 * u, -0.06 * u, 0), new Vector3(0.08 * u, -0.06 * u, 0)), k(r * 0.8), 8), F0);
  w.put(b.rightHand, w.brass, turn(new Profile([[0, r * 1.1], [0.02 * u, r * 1.35], [0.11 * u, r * 1.15], [0.15 * u, r * 0.7]]), 12, 2), at(0, L - 0.06 * u, 0).multiply(F0));
  // the brass yoke and four pewter tines, curving a little forward
  const y0 = L + 0.08 * u, tl = 0.56 * u;
  w.put(b.rightHand, w.brass, tube([new Vector3(-0.15 * u, y0 + 0.09 * u, 0), new Vector3(-0.1 * u, y0 + 0.015 * u, 0), new Vector3(0, y0 - 0.01 * u, 0), new Vector3(0.1 * u, y0 + 0.015 * u, 0), new Vector3(0.15 * u, y0 + 0.09 * u, 0)], k(0.028 * u), 8, 14), F0);
  for (const [x, y] of [[-0.15, 0.085], [-0.05, 0.0], [0.05, 0.0], [0.15, 0.085]]) {
    const b0 = new Vector3(x * u, y0 + y * u, 0);
    w.put(b.rightHand, w.pewter, tube([b0, b0.add(new Vector3(x * 0.05 * u, tl * 0.5, 0.01 * u)), b0.add(new Vector3(x * 0.08 * u, tl * 0.85 - y * u, 0.05 * u)), b0.add(new Vector3(x * 0.08 * u, tl - y * u, 0.1 * u))], (t) => (0.026 - t * 0.021) * u, 6, 10), F0);
  }
  // the speared apple, down by the yoke on an outer tine
  const ap = new Vector3(lr[1].sx * 0.152 * u, y0 + 0.2 * u, 0.005 * u);
  w.put(b.rightHand, w.rouge, turn(new Profile([[-0.05, 0], [-0.04, 0.04], [0.0, 0.058], [0.035, 0.05], [0.05, 0.02], [0.045, 0]], u), 14, 2), at(ap.x, ap.y, ap.z).multiply(F0));
  w.put(b.rightHand, w.walnut, tube([ap.add(new Vector3(0, 0.04 * u, 0)), ap.add(new Vector3(0.01 * u, 0.08 * u, 0))], k(0.007 * u), 4), F0);

  w.finish();
}

const line = (a: Vector3, c: Vector3): Vector3[] => [a, c];

const design: UnitDesign = { proportions: { legLength: 1.05, bulk: 0.9 }, build: farmer };
export default design;
