import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, roundRect, sides } from "../shop";

// The peasant: a scrawny little nobody whose only coat is a grain sack with holes cut for his head and arms, tied shut
// at the neck with a bit of twine. Bald, jug-eared, a sticking plaster on his crown from the last fight, barefoot, and
// shouting. His weapons are his hands: two great open wooden palms, fingers spread, on arms too long for him.

/** A big open hand: a flat palm, four spread fingers and a thumb, hanging down from the wrist */
function slapper(w: Workshop, hand: TransformNode, side: number, u0: number): void {
  const u = u0 * 1.4;
  const palm = new Profile([[-0.06, 0], [-0.045, 0.05], [0.0, 0.062], [0.05, 0.05], [0.075, 0.03], [0.085, 0]], u);
  // built up +Y, flattened front to back, then turned to hang down from the wrist
  const P = Matrix.Scaling(1, 1, 0.42).multiply(at(0, -0.075 * u, 0.012 * u, Math.PI, 0, 0));
  w.put(hand, w.maple, turn(palm, 12, 2), P);
  w.ball(hand, w.maple, 0.036 * u, 0, -0.005 * u, 0, 8);
  // fingers fanning out below the palm
  for (const [x, a, l] of [[-0.042, -0.32, 0.085], [-0.014, -0.1, 0.1], [0.014, 0.1, 0.098], [0.04, 0.3, 0.08]] as const) {
    const b0 = new Vector3(x * u * side, -0.14 * u, 0.012 * u);
    const tip = b0.add(new Vector3(Math.sin(a) * l * u * side, -Math.cos(a) * l * u, 0.012 * u));
    w.put(hand, w.maple, tube([b0, b0.add(tip.subtract(b0).scale(0.55)), tip], (t) => (0.019 - t * 0.004) * u, 6));
    w.ball(hand, w.maple, 0.016 * u, tip.x, tip.y, tip.z, 6);
  }
  // the thumb sticks out to the inside
  const t0 = new Vector3(-side * 0.05 * u, -0.07 * u, 0.02 * u), t1 = new Vector3(-side * 0.1 * u, -0.1 * u, 0.04 * u);
  w.put(hand, w.maple, tube([t0, t1], k(0.019 * u), 6));
  w.ball(hand, w.maple, 0.018 * u, t1.x, t1.y, t1.z, 6);
}

function peasant(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the grain sack: bulging at the bottom, gathered in at the neck; dipped in enamel, the top left bare burlap
  const sack = new Profile([[-0.2 * u, 0.12 * u], [-0.17 * u, 0.165 * u], [-0.08 * u, 0.185 * u], [0.06 * u, 0.175 * u], [0.2 * u, 0.15 * u], [top - 0.02 * u, 0.13 * u], [top + 0.05 * u, 0.085 * u], [top + 0.08 * u, 0.06 * u]]);
  w.put(b.torso, w.ivory, turn(sack, 26, 3));
  w.put(b.torso, w.team, coat(sack, k(-0.2 * u), (a) => (0.27 + 0.03 * Math.sin(a * 3 + 0.5) + 0.015 * Math.sin(a * 7)) * u, 0.011 * u, 30, 9));
  // a ragged hem: a few torn tabs hanging off the bottom
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2 + 0.3, r = sack.r(-0.19 * u) + 0.004 * u, d = (0.04 + 0.025 * ((j * 5) % 3)) * u;
    const tab: Pt[] = [[-0.03 * u, 0], [0.03 * u, 0], [0.012 * u, -d], [-0.01 * u, -d * 0.7]];
    w.put(b.torso, w.team, plate(tab, 0.012 * u, 0.004 * u), at(Math.sin(a) * r, -0.185 * u, Math.cos(a) * r, -0.12, a));
  }
  // the miller's stencil printed on the enamel, front and back: a ring with a wheat ear in it
  for (const back of [false, true]) {
    const rxS = 0.17 * u, cx = back ? Math.PI * rxS : 0, cy = 0.09 * u, R = 0.075 * u;
    w.put(b.torso, w.ivory, stroke(sack, Array.from({ length: 13 }, (_, j): Pt => { const a = (j / 12) * Math.PI * 2; return [cx + Math.sin(a) * R, cy + Math.cos(a) * R]; }), k(0.014 * u), 0.015 * u, rxS, 26));
    w.put(b.torso, w.ivory, stroke(sack, [[cx, cy - 0.055 * u], [cx, cy], [cx, cy + 0.055 * u]], k(0.012 * u), 0.015 * u, rxS, 6));
    for (const y of [-0.03, 0.0, 0.03]) for (const x of [-1, 1]) w.put(b.torso, w.ivory, stroke(sack, [[cx, cy + y * u], [cx + x * 0.02 * u, cy + (y + 0.016) * u], [cx + x * 0.03 * u, cy + (y + 0.03) * u]], leaf(0.014 * u), 0.015 * u, rxS, 5));
  }
  // a patch sewn over a hole on his hip
  const ph = 0.0 * u, pa = 1.25;
  w.put(b.torso, w.ivory, plate(roundRect(0.09 * u, 0.085 * u, 0.012 * u, 2), 0.02 * u, 0.007 * u), at(Math.sin(pa) * (sack.r(ph) + 0.008 * u), ph, Math.cos(pa) * (sack.r(ph) + 0.008 * u), 0, pa, 0.2));
  // the sack worn upside down: its two bottom corners stick up off his shoulders like ears
  for (const s of [-1, 1]) {
    const c0 = new Vector3(s * 0.1 * u, top + 0.0 * u, 0);
    w.put(b.torso, w.ivory, tube([c0, c0.add(new Vector3(s * 0.05 * u, 0.06 * u, 0)), c0.add(new Vector3(s * 0.085 * u, 0.1 * u, -0.01 * u))], (t) => (0.045 - t * 0.04) * u, 8, 8));
  }
  // twine tied round the neck, ends dangling
  w.put(b.torso, w.walnut, coat(sack, k(top + 0.035 * u), k(top + 0.05 * u), 0.008 * u, 20, 1));
  const kz = sack.r(top + 0.04 * u) + 0.01 * u;
  w.ball(b.torso, w.walnut, 0.017 * u, 0.02 * u, top + 0.04 * u, kz, 6);
  for (const dx of [0.0, 0.04]) w.put(b.torso, w.walnut, tube([new Vector3(0.02 * u, top + 0.04 * u, kz), new Vector3((0.02 + dx) * u, top - 0.03 * u, kz + 0.02 * u), new Vector3((0.025 + dx * 1.3) * u, top - 0.09 * u, kz + 0.01 * u)], k(0.006 * u), 4, 6));
  // the gathered mouth of the sack, frilled round his neck
  w.put(b.torso, w.ivory, turn(new Profile([[0, 0.06], [0.02, 0.075], [0.04, 0.1], [0.05, 0.095]], u), 14, 2), at(0, top + 0.05 * u, 0));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.1], [0.0, 0.12], [0.05, 0.1]], u), 14, 2));
  const yoke = new Profile([[-m.shoulderX, 0.032 * u], [-m.shoulderX * 0.6, 0.04 * u], [0, 0.04 * u], [m.shoulderX * 0.6, 0.04 * u], [m.shoulderX, 0.032 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    // spindly arms and legs, bare wood all the way
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.046 * u);
    // the arm hole of the sack, a ragged ivory rim
    w.put(s.sh, w.ivory, turn(new Profile([[-0.06, 0.05], [-0.04, 0.062], [0.0, 0.06], [0.03, 0.04], [0.045, 0]], u), 12, 2), at(s.sx * 0.006 * u, 0, 0, 0, 0, -s.sx * 0.2));
    w.limb(s.el, m.foreArm, 0.033 * u, 0.028 * u, w.maple, w.walnut, 0.038 * u);
    slapper(w, s.ha, s.sx, u);
    const th = w.limb(s.hp, m.thigh, 0.045 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    void th;
    w.limb(s.kn, m.shin - 0.03 * u, 0.04 * u, 0.032 * u, w.maple, w.walnut, 0.044 * u);
    // bare feet: a flat maple foot with a row of toes
    w.clog(s.kn, 0.06 * u, 0.13 * u, 0.055 * u, w.maple, w.oak);
    for (let j = 0; j < 4; j++) w.ball(s.kn, w.maple, (0.02 - j * 0.002) * u, (-0.036 + j * 0.024) * u * s.sx, -m.shin + 0.018 * u, 0.135 * u - Math.abs(j - 1.2) * 0.006 * u, 6);
  }

  // ---- head: a bald egg, jug ears, a plaster on the crown, brows up in a panic and mouth wide open
  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.09], [0.08, 0.15], [0.17, 0.16], [0.26, 0.14], [0.32, 0.09], [0.35, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.155 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // squeezed-shut slit eyes and brows thrown up into a tent
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.028, 0.168], [x * 0.06, 0.152], [x * 0.09, 0.162]]), leaf(0.024 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.198], [x * 0.05, 0.218], [x * 0.1, 0.196]]), leaf(0.026 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.105 * hu, 0.105 * hu, 0.024 * hu, 0.02 * hu, e * 0.7, rx));
    // jug ears
    const ey = 0.15 * hu;
    w.put(b.neck, w.maple, turn(new Profile([[0, 0.045], [0.02, 0.05], [0.035, 0.03], [0.04, 0]], hu), 10, 2), Matrix.Scaling(1, 1, 0.5).multiply(at(x * (head.r(ey) - 0.005 * hu), ey, -0.005 * hu, 0, 0, -x * Math.PI / 2)).multiply(Matrix.RotationY(x * 0.35)));
  }
  // the yelling mouth, a single tooth, a knob nose
  w.put(b.neck, w.ink, blob(head, 0, 0.07 * hu, 0.042 * hu, 0.04 * hu, e, rx, 0.08, 3));
  w.put(b.neck, w.rouge, blob(head, 0, 0.055 * hu, 0.024 * hu, 0.016 * hu, e * 1.5, rx));
  w.put(b.neck, w.ivory, blob(head, 0.012 * hu, 0.096 * hu, 0.012 * hu, 0.01 * hu, e * 1.6, rx));
  w.ball(b.neck, w.maple, 0.019 * hu, 0, 0.128 * hu, head.r(0.128 * hu), 8);
  // three last hairs, and a sticking plaster crossed on the crown
  for (const [x, a] of [[-0.03, -0.35], [0.0, 0.0], [0.03, 0.4]] as const) {
    const h0 = new Vector3(x * hu, 0.34 * hu, -0.02 * hu);
    w.put(b.neck, w.walnut, tube([h0, h0.add(new Vector3(Math.sin(a) * 0.05 * hu, 0.06 * hu, -0.01 * hu)), h0.add(new Vector3(Math.sin(a) * 0.1 * hu, 0.08 * hu, 0.02 * hu))], (t) => (0.008 - t * 0.004) * hu, 4, 6));
  }
  const pl = roundRect(0.14 * hu, 0.04 * hu, 0.01 * hu, 2);
  for (const r of [0.6, -0.6]) w.put(b.neck, w.ivory, plate(pl, 0.012 * hu, 0.004 * hu, (x) => -x * x * 3.2 / hu), at(0.05 * hu, 0.305 * hu, 0.06 * hu, -1.1, 0.35, r));

  w.finish();
}

const line = (a: Vector3, c: Vector3): Vector3[] => [a, c];

const design: UnitDesign = { proportions: { scale: 0.86, bulk: 0.8, armLength: 1.15, headSize: 1.08 }, build: peasant };
export default design;
