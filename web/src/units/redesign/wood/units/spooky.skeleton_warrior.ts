import { Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, tube, plate, stroke, at, held, Workshop, k, leaf, sides, roundRect, DEG } from "../shop";

// The skeleton warrior: the skeleton out of the closet. A rattly dowel skeleton still hanging on its wooden coat hanger,
// the hook curling up over its skull like a question mark, a team-enamel tabard hung on the hanger front and back, ribs
// showing at the sides, the jaw dropped loose on its pins. Knobby dog-bone limbs on big walnut balls - one knock and it
// is a heap of sticks. A stubby chipped short sword with a little crossbone guard.

/** A dog-bone limb: a walnut joint ball, then a thin shaft swelling to a knob at each end */
function bone(w: Workshop, joint: TransformNode, len: number, r: number, ballR: number, s: Stain = w.maple): Profile {
  w.peg(joint, w.walnut, ballR);
  const f = new Profile([
    [-len + r * 0.1, r * 0.8], [-len + r * 0.8, r * 1.5], [-len + r * 1.9, r * 1.25], [-len + r * 3.0, r * 0.62],
    [-len * 0.5, r * 0.52], [-ballR - r * 2.0, r * 0.62], [-ballR - r * 0.8, r * 1.35], [-ballR * 0.2, r * 1.05],
  ]);
  w.put(joint, s, turn(f, 10, 2));
  return f;
}

function warrior(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // the spine: a stack of beads from the pelvis to the neck
  const n = 7;
  for (let j = 0; j < n; j++) {
    const y = -0.06 * u + ((top + 0.06 * u) * j) / (n - 1);
    w.put(b.torso, j % 2 ? w.walnut : w.maple, turn(new Profile([[-0.03, 0.03], [-0.015, 0.05], [0.015, 0.05], [0.03, 0.03]], u), 10, 1), at(0, y, -0.02 * u));
  }
  // ribs: hoops round the spine, open at the front
  for (let j = 0; j < 4; j++) {
    const y = top - 0.06 * u - j * 0.07 * u, rr = (0.15 - j * 0.012) * u;
    const pts: Vector3[] = [];
    for (let q = 0; q <= 14; q++) {
      const a = (-160 + (320 * q) / 14) * DEG;
      pts.push(new Vector3(Math.sin(a) * rr * 1.05, y - 0.03 * u * Math.cos(a), -0.02 * u - Math.cos(a) * rr * 0.75));
    }
    w.put(b.torso, w.maple, tube(pts, k(0.02 * u), 6));
  }
  // the pelvis: a turned bowl
  w.put(b.hip, w.maple, turn(new Profile([[-0.1, 0.03], [-0.07, 0.09], [-0.02, 0.12], [0.03, 0.11], [0.05, 0.07]], u), 14, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[0.04, 0.06], [0.06, 0.05], [0.1, 0.03]], u), 10, 1));

  // the coat hanger: an arched oak bar across the shoulders and the brass hook curling over the head
  const hw = m.shoulderX * 1.25;
  const bar: Vector3[] = [];
  for (let q = 0; q <= 10; q++) { const t = -1 + q / 5; bar.push(new Vector3(t * hw, top + 0.05 * u - 0.07 * u * t * t, -0.01 * u)); }
  w.put(b.torso, w.oak, tube(bar, (t) => (0.03 - 0.008 * Math.abs(t - 0.5) * 2) * u, 8));
  for (const sx of [-1, 1]) w.ball(b.torso, w.oak, 0.03 * u, sx * hw, top - 0.02 * u, -0.01 * u, 8);
  const hookPts: Vector3[] = [
    new Vector3(0, top + 0.05 * u, -0.03 * u), new Vector3(0, top + 0.16 * u, -0.19 * u), new Vector3(0, m.torso + 0.22 * u, -0.28 * u),
    new Vector3(0, m.torso + 0.5 * u, -0.24 * u), new Vector3(0, m.torso + 0.66 * u, -0.08 * u), new Vector3(0, m.torso + 0.62 * u, 0.1 * u),
    new Vector3(0, m.torso + 0.5 * u, 0.12 * u),
  ];
  w.put(b.torso, w.brass, tube(hookPts, k(0.024 * u), 8, 30));
  w.ball(b.torso, w.brass, 0.032 * u, 0, m.torso + 0.5 * u, 0.12 * u, 8);
  w.ball(b.torso, w.brass, 0.034 * u, 0, top + 0.06 * u, -0.02 * u, 8);

  // the tabard, hung over the hanger: one enamel panel in front, one behind, a stitched patch and pinked hem
  const tab = (wd: number, h: number): Pt[] => {
    const out: Pt[] = [[wd / 2, 0], [wd * 0.36, 0.02 * u], [wd * 0.2, 0.0], [0, 0.03 * u], [-wd * 0.2, 0.0], [-wd * 0.36, 0.02 * u], [-wd / 2, 0]];
    out.push([-wd / 2 - 0.01 * u, -h * 0.5]);
    const teeth = 7;
    for (let j = 0; j <= teeth * 2; j++) { const x = -wd / 2 + (wd * j) / (teeth * 2); out.push([x, -h - (j % 2 ? 0.035 * u : 0)]); }
    out.push([wd / 2 + 0.01 * u, -h * 0.5]);
    return out.reverse();
  };
  const tw = 0.26 * u, th = 0.5 * u, ty = top + 0.04 * u;
  w.put(b.torso, w.team, plate(tab(tw, th), 0.024 * u, 0.008 * u, (x) => (-x * x * 1.6) / u), at(0, ty, 0.12 * u, 0.06));
  w.put(b.torso, w.team, plate(tab(tw * 1.05, th * 1.02), 0.024 * u, 0.008 * u, (x) => (x * x * 1.6) / u), at(0, ty, -0.15 * u, -0.06));
  // the shoulders of the tabard, over the hanger bar
  for (const sx of [-1, 1]) w.put(b.torso, w.team, tube([new Vector3(sx * 0.1 * u, ty, 0.12 * u), new Vector3(sx * 0.11 * u, top + 0.07 * u, -0.01 * u), new Vector3(sx * 0.1 * u, ty, -0.15 * u)], k(0.045 * u), 8, 10));
  // a darned patch and a big brass button
  w.put(b.torso, w.maple, plate(roundRect(0.1 * u, 0.09 * u, 0.015 * u, 2), 0.012 * u, 0.004 * u), at(0.07 * u, ty - 0.33 * u, 0.115 * u + 0.016 * u, 0.06, 0.1, 0.15));
  for (let j = 0; j < 4; j++) w.put(b.torso, w.ink, plate(roundRect(0.008 * u, 0.03 * u, 0.003 * u, 1), 0.008 * u, 0.002 * u), at((0.03 + j * 0.027) * u, ty - 0.29 * u - 0.004 * u * j, 0.13 * u + 0.016 * u, 0.06, 0.1, 0.15));
  w.ball(b.torso, w.brass, 0.022 * u, -0.06 * u, ty - 0.12 * u, 0.142 * u, 8);
  // a second patch on the back, crooked
  w.put(b.torso, w.maple, plate(roundRect(0.09 * u, 0.11 * u, 0.015 * u, 2), 0.012 * u, 0.004 * u), at(-0.05 * u, ty - 0.2 * u, -0.15 * u - 0.012 * u, -0.06, 0, -0.25));
  for (let j = 0; j < 4; j++) w.put(b.torso, w.ink, plate(roundRect(0.03 * u, 0.008 * u, 0.003 * u, 1), 0.008 * u, 0.002 * u), at(-0.05 * u - 0.01 * u * j, ty - 0.16 * u - 0.028 * u * j, -0.15 * u - 0.02 * u, -0.06, 0, -0.25));
  // a rope belt cinching the tabard at the waist
  const belt: Vector3[] = [];
  for (let q = 0; q <= 20; q++) { const a = (q / 20) * Math.PI * 2; belt.push(new Vector3(Math.sin(a) * 0.17 * u, -0.02 * u, Math.cos(a) * 0.15 * u - 0.015 * u)); }
  w.put(b.torso, w.leather, tube(belt, k(0.018 * u), 6));

  for (const s of sides(ctx)) {
    bone(w, s.sh, m.upperArm, 0.026 * u, 0.042 * u);
    bone(w, s.el, m.foreArm, 0.024 * u, 0.036 * u);
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    bone(w, s.hp, m.thigh, 0.03 * u, 0.05 * u);
    bone(w, s.kn, m.shin - 0.05 * u, 0.028 * u, 0.042 * u);
    w.clog(s.kn, 0.06 * u, 0.13 * u, 0.06 * u, w.walnut, w.ink);
  }

  // the skull: a turned cranium over a narrow chin, and a loose jaw hanging open on brass pins
  const hu = u * 1.18;
  const head = new Profile([[0.02, 0.06], [0.05, 0.1], [0.1, 0.14], [0.19, 0.165], [0.28, 0.14], [0.35, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const jaw = new Profile([[-0.02, 0.06], [0.0, 0.085], [0.035, 0.092], [0.055, 0.08]], hu);
  const jawM = at(0, 0.005 * hu, 0.03 * hu, 0.28);
  w.put(b.neck, w.maple, turn(jaw, 16, 2), jawM);
  for (const sx of [-1, 1]) w.ball(b.neck, w.brass, 0.02 * hu, sx * 0.085 * hu, 0.065 * hu, 0.0, 8);
  const rx = 0.165 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // sunken sockets: two heavy slanted slashes, a dot of rouge glowing under each
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.205], [x * 0.065, 0.19], [x * 0.105, 0.198]]), leaf(0.05 * hu), e, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.235], [x * 0.07, 0.228], [x * 0.115, 0.24]]), leaf(0.016 * hu), e, rx, 8));
  }
  // the nose hole
  w.put(b.neck, w.ink, stroke(head, F([[-0.018, 0.13], [0, 0.16], [0.018, 0.13]]), leaf(0.016 * hu), e, rx, 8));
  // a grin of teeth across the upper jaw
  w.put(b.neck, w.ink, stroke(head, F([[-0.08, 0.088], [0, 0.078], [0.08, 0.088]]), k(0.01 * hu), e, rx, 12));
  for (let j = -3; j <= 3; j++) w.put(b.neck, w.ink, stroke(head, F([[j * 0.022, 0.1], [j * 0.022, 0.072]]), k(0.007 * hu), e * 1.1, rx, 4));
  // a crack running up the crown
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.26], [-0.03, 0.29], [-0.05, 0.31], [-0.02, 0.335]]), leaf(0.01 * hu), e, rx, 10));

  // right hand: a stubby short sword, chipped, with a crossbone for a guard
  const roll = 20 * DEG;
  const blade: Pt[] = [[0.045, 0.08], [0.048, 0.2], [0.04, 0.24], [0.05, 0.27], [0.05, 0.36], [0.03, 0.42], [0.0, 0.47], [-0.03, 0.42], [-0.05, 0.36], [-0.048, 0.3], [-0.04, 0.27], [-0.05, 0.22], [-0.045, 0.08]];
  w.put(b.rightHand, w.pewter, plate(blade.map(([x, y]): Pt => [x * u * 1.2, y * u * 1.2]), 0.035 * u, 0.014 * u), held(0, 0, roll));
  w.put(b.rightHand, w.ink, plate([[0.006, 0.1], [0.006, 0.36], [-0.006, 0.36], [-0.006, 0.1]].map(([x, y]): Pt => [x * u * 1.2, y * u * 1.2]), 0.038 * u, 0.002 * u), held(0, 0, roll));
  const guard = new Profile([[-0.13, 0], [-0.125, 0.03], [-0.1, 0.035], [-0.08, 0.016], [0.08, 0.016], [0.1, 0.035], [0.125, 0.03], [0.13, 0]], u);
  w.put(b.rightHand, w.maple, turn(guard, 10, 2), at(0, 0.08 * u, 0, 0, 0, Math.PI / 2).multiply(held(0, 0, roll)));
  w.put(b.rightHand, w.walnut, turn(new Profile([[-0.12, 0], [-0.105, 0.03], [-0.09, 0.022], [0.08, 0.024]], u), 10, 2), held(0, 0));
  w.ball(b.rightHand, w.brass, 0.03 * u, 0, 0, -0.12 * u, 8);
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.8, scale: 0.95 }, build: warrior };
export default design;
