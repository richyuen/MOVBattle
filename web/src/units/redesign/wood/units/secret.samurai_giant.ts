import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The ring-stack giant: a baby's stacking-ring tower grown into a warrior. His whole body is fat enamel rings threaded
// on one walnut dowel, the widest ring at his shoulders and the base disc at his hips, so he is tall because somebody
// kept on stacking. He holds two-handed a broad sword taller than himself, its guard one of his own rings, and brings
// it down like a falling tree; when he slams, the stack bounces.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** One fat stacking ring, centred at y0: a bulging doughnut seen from the side */
const ringP = (y0: number, h: number, R: number): Profile =>
  new Profile([[y0 - h, R * 0.6], [y0 - h * 0.8, R * 0.86], [y0 - h * 0.35, R], [y0 + h * 0.35, R], [y0 + h * 0.8, R * 0.86], [y0 + h, R * 0.6]]);

/** The great sword, built up +Y: guard ring at y 0, blade above, a long two-hand grip below */
function sword(w: Workshop, j: TransformNode, M: Matrix): void {
  const u = w.u, P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  const L = 1.6, W = 0.1;
  // a broad straight blade, widening a touch to a clipped point
  w.put(j, w.pewter, plate(P([[-W * 0.9, 0.02], [W * 0.9, 0.02], [W, L * 0.55], [W * 1.08, L * 0.86], [W * 0.5, L * 0.97], [0, L], [-W * 1.08, L * 0.9], [-W, L * 0.55]]), 0.03 * u, 0.012 * u), M);
  // a team enamel fuller down both faces
  for (const z of [1, -1]) w.put(j, w.team, plate(P([[-W * 0.36, 0.06], [W * 0.36, 0.06], [W * 0.4, L * 0.78], [0, L * 0.84], [-W * 0.4, L * 0.78]]), 0.01 * u, 0.004 * u), at(0, 0, z * 0.014 * u).multiply(M));
  // the guard: one of his own stacking rings, threaded on the blade
  w.put(j, w.team, turn(ringP(0, 0.045, 0.14), 18, 2), at(0, 0, 0, 0, 0, 0, u).multiply(M));
  w.put(j, w.brass, turn(new Profile([[0.04, 0.05], [0.07, 0.09], [0.09, 0.07]], u), 12, 1), M);
  // a long grip wound in leather, a walnut ball for a pommel
  const grip = new Profile([[-0.5, 0.0], [-0.49, 0.04], [-0.46, 0.045], [-0.44, 0.04], [-0.06, 0.04], [-0.04, 0.05]], u);
  w.put(j, w.leather, turn(grip, 10, 2), M);
  for (let q = 0; q < 5; q++) w.put(j, w.brass, coat(grip, k((-0.4 + q * 0.08) * u), k((-0.39 + q * 0.08) * u), 0.006 * u, 10, 1), M);
  w.put(j, w.walnut, ballGeo(0.075 * u, 12), at(0, -0.53 * u, 0).multiply(M));
}

function giant(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY, T = m.torso;

  // ---- the stack: five fat rings on a walnut dowel, widest at the shoulders ----
  w.put(b.torso, w.walnut, turn(new Profile([[-0.05, 0.08], [T / u + 0.05, 0.075]], u), 12, 1));
  const bk = 1.12;
  const rings: [number, Stain][] = [[0.19, w.team], [0.225, w.ivory], [0.26, w.team], [0.295, w.ivory], [0.33, w.team]];
  const rh = (top / u + 0.07) / rings.length;
  rings.forEach(([R, s], q) => {
    const y0 = (q + 0.5) * rh * u;
    const f = ringP(y0, rh * 0.5 * u, R * u * bk);
    // stacked by hand: each ring sits a little askew on the one below
    const tilt = q === rings.length - 1 ? 0 : (q % 2 ? 1 : -1) * 0.07;
    w.put(b.torso, s, turn(f, 28, 2), Matrix.Translation(0, -y0, 0).multiply(at(0, y0, 0, tilt * 0.6, 0, tilt)));
  });
  // a smaller collar ring under the head
  w.put(b.torso, w.maple, turn(ringP(T - 0.06 * u, 0.045 * u, 0.15 * u), 20, 2));

  // ---- the base disc at his hips ----
  const base = new Profile([[-0.17, 0.0], [-0.16, 0.18], [-0.12, 0.27], [-0.05, 0.29], [0.0, 0.31], [0.02, 0.24]], u);
  w.put(b.hip, w.oak, turn(base, 28, 2));
  w.put(b.hip, w.brass, coat(base, k(-0.09 * u), k(-0.065 * u), 0.008 * u, 28, 1));

  // ---- limbs: thick turned arms with ring bracers, sturdy legs, big clogs ----
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.12 * u, 0.1 * u, w.maple, w.walnut, 0.15 * u);
    // two rings stacked on the upper arm
    w.put(s.sh, w.team, turn(ringP(-0.1 * u, 0.055 * u, 0.18 * u), 20, 2));
    w.put(s.sh, w.ivory, turn(ringP(-0.21 * u, 0.05 * u, 0.155 * u), 20, 2));
    w.limb(s.el, m.foreArm, 0.1 * u, 0.095 * u, w.maple, w.walnut, 0.115 * u);
    // bracer rings getting bigger to the wrist
    w.put(s.el, w.ivory, turn(ringP(-m.foreArm * 0.52, 0.04 * u, 0.13 * u), 18, 2));
    w.put(s.el, w.team, turn(ringP(-m.foreArm * 0.78, 0.055 * u, 0.155 * u), 18, 2));
    w.fist(s.ha, 0.12 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.16 * u, 0.135 * u, w.walnut, w.walnut, 0.17 * u);
    w.limb(s.kn, m.shin - 0.06 * u, 0.13 * u, 0.115 * u, w.maple, w.walnut, 0.14 * u);
    w.clog(s.kn, 0.17 * u, 0.36 * u, 0.15 * u, w.walnut, w.oak);
  }

  // ---- the head: the stack's top ball, a team band tied round it ----
  const hu = u * 0.92;
  const head = new Profile([[-0.02, 0.07], [0.02, 0.13], [0.1, 0.165], [0.18, 0.16], [0.26, 0.12], [0.31, 0.04], [0.315, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.16 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  w.put(b.neck, w.team, coat(head, k(0.2 * hu), k(0.25 * hu), e * 1.6, 26, 2));
  // the knot and two tails behind
  w.ball(b.neck, w.team, 0.035 * hu, 0, 0.225 * hu, -0.17 * hu, 8);
  for (const x of [-1, 1]) w.put(b.neck, w.team, tube([V(0, 0.225 * hu, -0.18 * hu), V(x * 0.06 * hu, 0.16 * hu, -0.23 * hu), V(x * 0.1 * hu, 0.07 * hu, -0.24 * hu)], (t) => (0.03 - 0.012 * t) * hu, 6, 6));
  for (const x of [-1, 1]) {
    // fierce slanting brows over slit eyes
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.015, 0.165], [x * 0.06, 0.18], [x * 0.11, 0.2]]), tail(0.04 * hu), e * 1.4, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1527 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.148], [x * 0.065, 0.152], [x * 0.098, 0.158]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.105 * hu, 0.025 * hu, 0.018 * hu, e * 0.7, rx));
    w.ball(b.neck, w.maple, 0.04 * hu, x * 0.16 * hu, 0.14 * hu, -0.01 * hu, 10);
  }
  // a gritted grimace and a short walnut beard
  w.put(b.neck, w.ink, stroke(head, F([[-0.055, 0.075], [-0.02, 0.065], [0.02, 0.065], [0.055, 0.075]]), leaf(0.02 * hu), e, rx, 8));
  w.put(b.neck, w.walnut, stroke(head, F([[-0.08, 0.06], [-0.04, 0.02], [0, 0.0], [0.04, 0.02], [0.08, 0.06]]), leaf(0.05 * hu), e * 1.5, rx, 12));
  w.put(b.neck, w.rouge, blob(head, 0, 0.115 * hu, 0.022 * hu, 0.026 * hu, e * 2, rx));

  // ---- the great sword, in both fists ----
  const RH = lr[1].ha;
  sword(w, RH, Matrix.Translation(0, 0.06 * u, 0).multiply(held(0, 0, ROLL)));
  w.finish();
}

const ROLL = 0;

const design: UnitDesign = { build: giant };
export default design;
