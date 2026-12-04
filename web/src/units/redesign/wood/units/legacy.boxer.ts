import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides, ballGeo, roundRect } from "../shop";

// The boxer: a bulldog prize-fighter. A barrel-chested bulldog stood up on short bandy legs, in a team-enamel singlet
// with a brass champion's belt, a studded collar round his thick neck, an underbite with two fangs sticking up and a
// scowl under a brindle eye patch. No gloves: two great carved bare fists, every knuckle cut in, team wristbands.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A clenched bare fist hanging from the wrist: a palm block, four fingers rolled down the front to a row of knuckles, a thumb across */
function bareFist(w: Workshop, hand: TransformNode, r: number, sx: number, s: Stain, dark: Stain): void {
  w.put(hand, s, ballGeo(r, 14), at(0, -r * 0.85, -r * 0.05, 0, 0, 0, 1.05, 1.2, 0.95));
  for (let j = 0; j < 4; j++) {
    const x = (-0.5 + j / 3) * r * 0.95, rr = r * (j === 0 || j === 3 ? 0.26 : 0.29);
    const path = [V(x, -r * 0.25, r * 0.72), V(x, -r * 1.2, r * 0.82), V(x, -r * 1.78, r * 0.45), V(x, -r * 1.85, 0)];
    w.put(hand, s, tube(path, k(rr), 6, 8));
    w.ball(hand, dark, rr * 0.55, x, -r * 1.55, r * 0.98, 6);
  }
  // the thumb, folded across the fingers
  w.put(hand, s, tube([V(-sx * r * 0.9, -r * 0.5, r * 0.3), V(-sx * r * 0.65, -r * 0.75, r * 0.95), V(sx * r * 0.05, -r * 0.85, r * 1.08)], k(r * 0.27), 6, 8));
}

function boxer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const T = m.torso, top = m.shoulderY, sw = m.shoulderX;

  // a barrel chest swelling up from a narrow waist
  const chest = new Profile([[-0.1 * u, 0.15 * u], [-0.04 * u, 0.17 * u], [T * 0.3, sw * 0.68], [T * 0.62, sw * 0.86], [top, sw * 0.78], [T - 0.02 * u, 0.16 * u], [T + 0.02 * u, 0.1 * u]]);
  w.put(b.torso, w.maple, turn(chest, 20, 3));
  // the singlet: team enamel, scooped low at the neck front and back, an ivory edge
  const hiS = (a: number) => top + (0.01 - 0.05 * Math.abs(Math.cos(a)) ** 3) * u;
  w.put(b.torso, w.team, coat(chest, k(-0.06 * u), hiS, 0.01 * u, 32, 10));
  w.put(b.torso, w.ivory, coat(chest, (a) => hiS(a) - 0.025 * u, hiS, 0.014 * u, 32, 1));
  // the corner towel slung round the back of his neck, its ends hanging down his chest
  const tr = 0.215 * u, ty = T - 0.02 * u;
  for (const x of [-1, 1]) {
    const fz = chest.r(top - 0.2 * u) + 0.03 * u;
    const path = [V(x * 0.11 * u, top - 0.24 * u, fz), V(x * 0.13 * u, top - 0.08 * u, fz + 0.01 * u), V(x * tr * 0.85, ty, tr * 0.45), V(x * tr, ty + 0.01 * u, 0), V(x * tr * 0.7, ty + 0.01 * u, -tr * 0.72), V(0, ty, -tr)];
    w.put(b.torso, w.team, tube(path, k(0.05 * u), 8, 14));
    for (const y of [0.2, 0.235]) w.put(b.torso, w.ivory, tube([V(x * 0.11 * u, top - y * u, fz - 0.01 * u), V(x * 0.11 * u, top - y * u - 0.012 * u, fz + 0.005 * u)], k(0.054 * u), 10));
  }
  // the champion's belt: a brass band, a great oval plate on the front with a team star let in
  w.put(b.torso, w.brass, coat(chest, k(-0.05 * u), k(0.075 * u), 0.03 * u, 28, 2));
  const pz = chest.r(0.01 * u) + 0.03 * u;
  const oval: Pt[] = Array.from({ length: 20 }, (_, j): Pt => { const a = (j / 20) * Math.PI * 2; return [Math.cos(a) * 0.13 * u, Math.sin(a) * 0.085 * u]; });
  w.put(b.torso, w.brass, plate(oval, 0.035 * u, 0.012 * u, (x) => -(x * x) / (0.6 * u)), at(0, 0.01 * u, pz));
  const star: Pt[] = Array.from({ length: 10 }, (_, j): Pt => { const a = (j / 10) * Math.PI * 2 + Math.PI / 2, rr = (j % 2 ? 0.028 : 0.068) * u; return [Math.cos(a) * rr, Math.sin(a) * rr]; });
  w.put(b.torso, w.team, plate(star, 0.02 * u, 0.006 * u), at(0, 0.01 * u, pz + 0.018 * u));
  for (const x of [-1, 1]) w.ball(b.torso, w.ivory, 0.02 * u, x * 0.1 * u, 0.01 * u, pz + 0.005 * u, 8);
  // a little brass plate on the back too
  w.put(b.torso, w.brass, plate(roundRect(0.16 * u, 0.09 * u, 0.03 * u, 2), 0.03 * u, 0.01 * u), at(0, 0.01 * u, -chest.r(0.01 * u) - 0.025 * u));
  w.put(b.hip, w.team, turn(new Profile([[-0.16, 0], [-0.12, 0.17], [-0.05, 0.19], [0.0, 0.16], [0.02, 0.1]], u), 18, 2));
  const yoke = new Profile([[-sw, 0.07 * u], [-sw * 0.6, 0.08 * u], [0, 0.07 * u], [sw * 0.6, 0.08 * u], [sw, 0.07 * u]]);
  w.put(b.torso, w.maple, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the studded collar round his bull neck
  const cy = T - 0.01 * u, cr = 0.15 * u;
  const ring: Vector3[] = Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return V(Math.sin(a) * cr, cy, Math.cos(a) * cr); });
  w.put(b.torso, w.leather, tube(ring, k(0.04 * u), 8));
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2;
    w.put(b.torso, w.brass, turn(new Profile([[0, 0.022], [0.02, 0.018], [0.055, 0]], u), 8, 1), at(Math.sin(a) * (cr + 0.03 * u), cy, Math.cos(a) * (cr + 0.03 * u), Math.PI / 2, a));
  }

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.09 * u, 0.072 * u, w.maple, w.walnut, 0.1 * u);
    const fa = w.limb(s.el, m.foreArm, 0.078 * u, 0.07 * u, w.maple, w.walnut, 0.08 * u);
    // team wristbands with an ivory stripe
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.98), k(-m.foreArm * 0.66), 0.014 * u, 16, 3));
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.84), k(-m.foreArm * 0.78), 0.02 * u, 16, 1));
    bareFist(w, s.ha, 0.1 * u, s.sx, w.maple, w.walnut);
    // short bandy legs and big paws
    w.limb(s.hp, m.thigh, 0.1 * u, 0.085 * u, w.maple, w.walnut, 0.1 * u);
    // short team trunks
    const trunk = new Profile([[-m.thigh * 0.5, 0.135 * u], [-m.thigh * 0.45, 0.14 * u], [-0.02 * u, 0.135 * u], [0.06 * u, 0.1 * u]]);
    w.put(s.hp, w.team, turn(trunk, 16, 2));
    w.put(s.hp, w.ivory, coat(trunk, k(-m.thigh * 0.48), k(-m.thigh * 0.42), 0.006 * u, 16, 1));
    w.limb(s.kn, m.shin - 0.05 * u, 0.085 * u, 0.075 * u, w.maple, w.walnut, 0.085 * u);
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.1 * u, w.maple, w.walnut);
    for (const x of [-0.04, 0, 0.04]) w.put(s.kn, w.walnut, tube(line3(V(x * u, -m.shin + 0.05 * u, 0.16 * u), V(x * u, -m.shin + 0.012 * u, 0.2 * u)), k(0.007 * u), 4));
  }

  // head: a wide bulldog head, scowling, the jaw stuck out with two fangs over the lip
  const hu = u * 1.05;
  const head = new Profile([[-0.04, 0.06], [0.0, 0.13], [0.07, 0.185], [0.15, 0.195], [0.23, 0.17], [0.29, 0.1], [0.31, 0]], hu);
  const HM = Matrix.Scaling(1.18, 1, 1);
  w.put(b.neck, w.maple, turn(head, 20, 3), HM);
  const rx = 0.195 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // a brindle patch over his left eye
  w.put(b.neck, w.walnut, blob(head, 0.07 * hu, 0.2 * hu, 0.06 * hu, 0.05 * hu, e * 0.7, rx, 0.2, 4), HM);
  for (const x of [-1, 1]) {
    // brows dragged down to the middle, eyes narrowed
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.19], [x * 0.06, 0.205], [x * 0.11, 0.225]]), tail(0.032 * hu), e * 1.6, rx, 10), HM);
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.035, 0.178], [x * 0.065, 0.18], [x * 0.095, 0.188]]), leaf(0.014 * hu), e * 1.6, rx, 8), HM);
    // folded rose ears
    w.put(b.neck, w.walnut, plate([[0, 0.02], [0.06, 0.035], [0.11, 0.0], [0.125, -0.06], [0.08, -0.1], [0.02, -0.06]].map(([px, py]): Pt => [x * px * hu, py * hu]), 0.025 * hu, 0.01 * hu), at(x * 0.17 * hu, 0.26 * hu, -0.01 * hu, 0, x * 0.35, 0));
    // jowls
    w.ball(b.neck, w.maple, 0.075 * hu, x * 0.09 * hu, 0.07 * hu, 0.15 * hu, 10);
  }
  // the muzzle: short and flat, an ink nose on top
  w.put(b.neck, w.maple, ballGeo(0.09 * hu, 12), at(0, 0.115 * hu, 0.17 * hu, 0, 0, 0, 1.25, 0.75, 0.7));
  w.put(b.neck, w.ink, ballGeo(0.04 * hu, 10), at(0, 0.15 * hu, 0.225 * hu, 0, 0, 0, 1.3, 0.8, 0.8));
  // the underbite: lower jaw stuck out past the muzzle, two ivory fangs standing up out of it
  w.put(b.neck, w.maple, ballGeo(0.08 * hu, 12), at(0, 0.03 * hu, 0.19 * hu, 0, 0, 0, 1.35, 0.7, 0.8));
  w.put(b.neck, w.rouge, ballGeo(0.05 * hu, 8), at(0, 0.055 * hu, 0.235 * hu, 0, 0, 0, 1.5, 0.35, 0.5));
  for (const x of [-1, 1]) w.put(b.neck, w.ivory, turn(new Profile([[0, 0.018], [0.03, 0.016], [0.06, 0]], hu), 8, 1), at(x * 0.06 * hu, 0.05 * hu, 0.245 * hu));
  w.finish();
}

const line3 = (a: Vector3, c: Vector3): Vector3[] => [a, c];

const design: UnitDesign = { proportions: { scale: 1.1, bulk: 1.3, headSize: 1.0, legLength: 0.85 }, build: boxer };
export default design;
