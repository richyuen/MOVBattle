import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, roundRect, sides } from "../shop";

// The stamp-office giant: a towering, hulking clerk who stamps the battlefield flat. Each fist grips an office rubber
// stamp the size of a cart: a turned walnut knob handle and a broad oak block with a thick team-enamel rubber face.
// Up go both arms, down come the stamps: everyone underneath is filed. He wears a team waistcoat over his shirt
// sleeves, sleeve garters, a bow tie and a clerk's eyeshade, and carries a tower of team-bound ledgers strapped to his back.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** An office rubber stamp, built handle up from its knob at y 0: knob, neck, flared foot, block, rubber face */
function stamp(w: Workshop, j: TransformNode, s: number, m: Matrix, wide: number, deep: number, label: boolean): void {
  const u = w.u * s;
  const L = 0.33;
  const handle = new Profile([[-L, 0.11], [-L + 0.02, 0.125], [-L + 0.05, 0.1], [-L + 0.09, 0.06], [-0.2, 0.05], [-0.12, 0.058], [-0.06, 0.095], [0.01, 0.112], [0.07, 0.09], [0.1, 0.04], [0.11, 0]], u);
  w.put(j, w.walnut, turn(handle, 16, 2), m);
  w.put(j, w.brass, coat(handle, k((-L + 0.1) * u), k((-L + 0.14) * u), 0.006 * u, 14, 1), m);
  w.put(j, w.team, coat(handle, k(-0.25 * u), k(-0.16 * u), 0.006 * u, 14, 2), m);
  const flat = (y: number) => at(0, y, 0, Math.PI / 2).multiply(m);
  // the block: thickness runs down from the foot of the handle
  w.put(j, w.oak, plate(roundRect(wide * u, deep * u, 0.035 * u, 3), 0.13 * u, 0.025 * u), flat((-L - 0.065) * u));
  w.put(j, w.team, plate(roundRect((wide - 0.03) * u, (deep - 0.03) * u, 0.03 * u, 3), 0.12 * u, 0.02 * u), flat((-L - 0.18) * u));
  if (label) {
    for (const z of [1, -1]) w.put(j, w.ivory, plate(roundRect(wide * 0.62 * u, 0.075 * u, 0.012 * u, 2), 0.02 * u, 0.006 * u), at(0, (-L - 0.065) * u, z * (deep / 2 + 0.006) * u, 0, z > 0 ? 0 : Math.PI).multiply(m));
  }
}

function giant(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY, T = m.torso;

  // ---- the body: a huge barrel of a chest in a shirt, the waistcoat dipped over it
  const chest = new Profile([[-0.13, 0.22], [-0.1, 0.25], [0.0, 0.25], [0.12, 0.27], [0.24, 0.3], [0.33, 0.3], [0.4, 0.25], [0.44, 0.17], [0.47, 0.12]], u);
  w.put(b.torso, w.ivory, turn(chest, 26, 3));
  const vee = (a: number) => Math.pow(Math.max(0, Math.cos(a)), 4);
  w.put(b.torso, w.team, coat(chest, (a) => (-0.115 + 0.006 * Math.sin(a * 5)) * u, (a) => top + (0.04 - 0.22 * vee(a)) * u, 0.012 * u, 36, 7));
  // waistcoat points at the front hem
  for (const x of [-1, 1]) w.put(b.torso, w.team, plate([[0, 0], [x * 0.13, 0], [x * 0.03, -0.09]].map(([px, py]): Pt => [px * u, py * u]), 0.03 * u, 0.01 * u), at(x * 0.02 * u, -0.105 * u, chest.r(-0.11 * u) + 0.0 * u, -0.2));
  for (let j = 0; j < 4; j++) { const y = (-0.05 + j * 0.08) * u; w.ball(b.torso, w.brass, 0.03 * u, 0, y, chest.r(y) + 0.012 * u, 8); }
  // the watch chain swagged across the belly to a pocket
  w.put(b.torso, w.brass, tube([V(0, 0.03 * u, chest.r(0.03 * u) + 0.015 * u), V(0.1 * u, -0.01 * u, chest.r(0) * 0.96 + 0.015 * u), V(0.19 * u, 0.02 * u, chest.r(0.02 * u) * 0.78 + 0.015 * u)], k(0.009 * u), 5, 10));
  w.put(b.torso, w.ivory, plate(roundRect(0.1 * u, 0.025 * u, 0.008 * u, 1), 0.015 * u, 0.005 * u), at(0.19 * u, 0.035 * u, chest.r(0.035 * u) * 0.78 + 0.02 * u, 0, 0.6));
  // the shirt collar and a bow tie
  w.put(b.torso, w.ivory, turn(new Profile([[0, 0.15], [0.03, 0.16], [0.08, 0.15], [0.1, 0.13]], u), 20, 2), at(0, T - 0.09 * u, 0));
  const bowZ = 0.16 * u, bowY = T - 0.04 * u;
  const lobe: Pt[] = [[0, 0], [0.09, 0.055], [0.11, 0.0], [0.09, -0.055]].map(([x, y]): Pt => [x * u, y * u]);
  for (const sx of [-1, 1]) w.put(b.torso, w.ink, plate(lobe, 0.035 * u, 0.012 * u), at(0, bowY, bowZ, -0.2, sx > 0 ? 0 : Math.PI, 0));
  w.ball(b.torso, w.ink, 0.032 * u, 0, bowY, bowZ + 0.01 * u, 8);
  // the yoke that carries the arms
  w.put(b.torso, w.walnut, turn(new Profile([[-m.shoulderX, 0.09 * u], [-m.shoulderX * 0.6, 0.1 * u], [0, 0.11 * u], [m.shoulderX * 0.6, 0.1 * u], [m.shoulderX, 0.09 * u]]), 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // trousers seat
  const seat = new Profile([[-0.17, 0.0], [-0.14, 0.17], [-0.06, 0.24], [0.04, 0.25], [0.08, 0.23]], u);
  w.put(b.hip, w.walnut, turn(seat, 22, 2));

  // ---- on his back: a tower of ledgers strapped on, an inkwell riding on top
  const bz = -(chest.r(0.2 * u) + 0.13 * u);
  const books: [number, number, number][] = [[0.5, 0.34, 0.05], [0.44, 0.31, -0.08], [0.48, 0.33, 0.1], [0.4, 0.3, -0.04], [0.43, 0.3, 0.07]];
  let by = -0.08 * u;
  for (const [bw, bd, rot] of books) {
    const th = 0.1 * u, M = (y: number) => at(0, y, bz, Math.PI / 2, rot);
    w.put(b.torso, w.ivory, plate(roundRect((bw - 0.03) * u, (bd - 0.03) * u, 0.01 * u, 1), th - 0.03 * u, 0.008 * u), M(by + th / 2));
    for (const y of [by + 0.012 * u, by + th - 0.012 * u]) w.put(b.torso, w.team, plate(roundRect(bw * u, bd * u, 0.02 * u, 2), 0.026 * u, 0.008 * u), M(y));
    by += th;
  }
  // straps round the stack and over the shoulders
  for (const x of [-0.12, 0.12]) {
    w.put(b.torso, w.leather, tube([V(x * u, -0.1 * u, bz + 0.17 * u), V(x * u, -0.1 * u, bz - 0.19 * u), V(x * u, by + 0.01 * u, bz - 0.17 * u), V(x * u, by + 0.01 * u, bz + 0.15 * u), V(x * 1.4 * u, top + 0.08 * u, -0.05 * u), V(x * 1.5 * u, top + 0.02 * u, 0.2 * u), V(x * 1.4 * u, top - 0.2 * u, chest.r(top - 0.2 * u) + 0.01 * u)], k(0.025 * u), 6));
    w.ball(b.torso, w.brass, 0.035 * u, x * 1.4 * u, top - 0.2 * u, chest.r(top - 0.2 * u) + 0.02 * u, 8);
  }
  // brass corners on the top ledger
  for (const x of [-1, 1]) for (const z of [-1, 1]) w.ball(b.torso, w.brass, 0.03 * u, x * 0.19 * u, by, bz + z * 0.13 * u, 8);

  // ---- the limbs: gorilla arms in rolled shirt sleeves, legs in trousers, great boots
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.13 * u, 0.11 * u, w.maple, w.walnut, 0.15 * u);
    const sleeve = new Profile([[-m.upperArm * 0.98, 0.13 * u], [-m.upperArm * 0.9, 0.155 * u], [-m.upperArm * 0.5, 0.165 * u], [-m.upperArm * 0.15, 0.17 * u], [0.02 * u, 0.15 * u], [0.1 * u, 0.06 * u]]);
    w.put(s.sh, w.ivory, turn(sleeve, 18, 2));
    // a sleeve garter: team band, brass buckle
    w.put(s.sh, w.team, coat(sleeve, k(-m.upperArm * 0.52), k(-m.upperArm * 0.36), 0.014 * u, 18, 2));
    w.ball(s.sh, w.brass, 0.035 * u, s.sx * 0.0, -m.upperArm * 0.44, sleeve.r(-m.upperArm * 0.44) + 0.02 * u, 8);
    // rolled cuff at the elbow
    w.put(s.sh, w.ivory, turn(new Profile([[-m.upperArm - 0.09 * u, 0.14 * u], [-m.upperArm - 0.05 * u, 0.175 * u], [-m.upperArm + 0.01 * u, 0.175 * u], [-m.upperArm + 0.04 * u, 0.14 * u]]), 18, 2));
    const fa = w.limb(s.el, m.foreArm, 0.11 * u, 0.125 * u, w.maple, w.walnut, 0.12 * u);
    // hair on the great forearms, inked in
    for (const x of [-0.06, 0, 0.06]) w.put(s.el, w.walnut, stroke(fa, [[x * u, -m.foreArm * 0.3], [x * u + 0.01 * u, -m.foreArm * 0.45], [x * u - 0.01 * u, -m.foreArm * 0.6]], leaf(0.02 * u), 0.006 * u, 0.12 * u, 6));
    w.fist(s.ha, 0.13 * u, s.sx, w.maple);
    stamp(w, s.ha, 1, Matrix.Identity(), 0.56, 0.4, true);

    const th = new Profile([[-m.thigh - 0.04 * u, 0.15 * u], [-m.thigh * 0.6, 0.18 * u], [-m.thigh * 0.2, 0.2 * u], [0, 0.19 * u], [0.06 * u, 0.12 * u]]);
    w.peg(s.hp, w.walnut, 0.17 * u);
    w.put(s.hp, w.walnut, turn(th, 18, 2));
    w.peg(s.kn, w.walnut, 0.15 * u);
    const shin = new Profile([[-m.shin + 0.12 * u, 0.15 * u], [-m.shin + 0.2 * u, 0.135 * u], [-m.shin * 0.55, 0.14 * u], [-0.08 * u, 0.15 * u], [0.04 * u, 0.12 * u]]);
    w.put(s.kn, w.walnut, turn(shin, 18, 2));
    // pin stripes down the trousers
    for (const a of [-0.5, 0, 0.5, 2.6, 3.7]) w.put(s.kn, w.ivory, stroke(shin, [[a * 0.14 * u, -m.shin + 0.14 * u], [a * 0.14 * u, -m.shin * 0.55], [a * 0.14 * u, -0.06 * u]], k(0.012 * u), 0.006 * u, 0.14 * u, 4));
    for (const a of [-0.5, 0, 0.5, 2.6, 3.7]) w.put(s.hp, w.ivory, stroke(th, [[a * 0.18 * u, -m.thigh * 0.95], [a * 0.18 * u, -m.thigh * 0.5], [a * 0.18 * u, -0.02 * u]], k(0.012 * u), 0.006 * u, 0.18 * u, 4));
    w.clog(s.kn, 0.17 * u, 0.3 * u, 0.15 * u, w.ink, w.oak);
  }

  // ---- the head: a slab-jawed clerk, small for the body, under a team eyeshade
  const hu = u * 0.95;
  const head = new Profile([[-0.05, 0.08], [-0.01, 0.15], [0.07, 0.18], [0.16, 0.18], [0.24, 0.165], [0.3, 0.11], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  w.put(b.neck, w.walnut, turn(new Profile([[-0.12, 0.13], [-0.06, 0.15], [0.0, 0.14]], hu), 16, 2));
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // heavy brows, pressed down: a man with a lot of forms to get through
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.172], [x * 0.06, 0.188], [x * 0.115, 0.192]]), tail(0.04 * hu), e, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1523 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.06, 0.155], [x * 0.092, 0.152]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.095 * hu, 0.03 * hu, 0.022 * hu, e * 0.7, rx));
    // ears
    w.ball(b.neck, w.maple, 0.045 * hu, x * 0.175 * hu, 0.14 * hu, -0.01 * hu, 10);
  }
  // a thin flat mouth and a fat nose
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.062], [0, 0.058], [0.05, 0.062]]), leaf(0.016 * hu), e, rx, 8));
  w.put(b.neck, w.rouge, blob(head, 0, 0.11 * hu, 0.03 * hu, 0.028 * hu, e * 2, rx));
  // the eyeshade: a team band round the dome and a peak pulled down over the eyes
  w.put(b.neck, w.team, coat(head, k(0.205 * hu), k(0.255 * hu), e * 1.5, 26, 2));
  const peak: Pt[] = Array.from({ length: 13 }, (_, j): Pt => { const a = Math.PI * (j / 12); return [Math.cos(a) * 0.23 * hu, Math.sin(a) * 0.24 * hu]; });
  w.put(b.neck, w.team, plate(peak, 0.025 * hu, 0.01 * hu), at(0, 0.215 * hu, 0.1 * hu, Math.PI / 2 + 0.3));
  // a pencil behind his ear
  w.put(b.neck, w.brass, tube(line2(V(0.15 * hu, 0.22 * hu, -0.08 * hu), V(0.2 * hu, 0.15 * hu, 0.12 * hu)), k(0.018 * hu), 6));
  w.finish();
}

const line2 = (a: Vector3, c: Vector3): Vector3[] => [a, c];

const design: UnitDesign = { build: giant };
export default design;
