import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, plate, stroke, blob, at, Workshop, k, leaf, roundRect, sides } from "../shop";

// The shield bearer: a stubby little stand-in who carries one giant domino in front of him like a wall. The tile is
// taller than he is, dipped in team enamel with fat ivory pips and a bar across its middle, and thick as a door; only
// the top of his head and his clenched eyes peek over it. He has nothing else: he leans in and shoves.

function shieldBearer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // a squat skittle of a body in a plain ivory tunic with a rope belt
  const body = new Profile([[-0.12, 0.13], [-0.08, 0.16], [0.04, 0.17], [0.17, 0.165], [0.28, 0.14], [0.35, 0.1], [0.4, 0.06]], u);
  w.put(b.torso, w.oak, turn(body, 22, 3));
  w.put(b.torso, w.team, coat(body, (a) => (-0.11 + 0.01 * Math.sin(a * 5)) * u, (a) => (0.3 + 0.012 * Math.sin(a * 3)) * u, 0.008 * u, 24, 6));
  w.put(b.torso, w.leather, coat(body, k(0.0), k(0.03 * u), 0.016 * u, 22, 1));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0.1], [-0.09, 0.14], [-0.02, 0.15], [0.05, 0.12]], u), 18, 2));
  // short ivory skirt hem
  w.put(b.hip, w.ivory, coat(new Profile([[-0.2, 0.16], [-0.1, 0.155], [0, 0.15]], u), (a) => (-0.19 + 0.02 * Math.abs(Math.sin(a * 6))) * u, k(-0.02 * u), 0.006 * u, 36, 3));
  const yoke = new Profile([[-m.shoulderX, 0.038 * u], [-m.shoulderX * 0.7, 0.048 * u], [0, 0.048 * u], [m.shoulderX * 0.7, 0.048 * u], [m.shoulderX, 0.038 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.044 * u, w.maple, w.walnut, 0.06 * u);
    w.limb(s.el, m.foreArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.05 * u);
    w.fist(s.ha, 0.062 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.066 * u, 0.056 * u, w.oak, w.walnut, 0.07 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.056 * u, 0.048 * u, w.maple, w.walnut, 0.058 * u);
    // sandal thongs wound up the shin
    for (const y of [0.22, 0.4]) w.put(s.kn, w.leather, coat(sh, k(-m.shin * (1 - y)), k(-m.shin * (1 - y) + 0.022 * u), 0.008 * u, 12, 1));
    w.clog(s.kn, 0.075 * u, 0.13 * u, 0.06 * u, w.maple, w.leather);
  }

  // head: a round bead, eyes screwed shut, cheeks puffed with effort, a walnut fringe
  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.165], [0.15, 0.178], [0.24, 0.152], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.215 + 0.012 * Math.sin(a * 9) : 0.1) * hu, k(0.32 * hu), 0.012 * hu, 36, 4));
  const rx = 0.178 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // squeezed-shut eyes: two chevrons pointing in
    w.part(b.neck, "eyes", new Vector3(0, 0.156 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.16], [x * 0.065, 0.148], [x * 0.095, 0.16]]), leaf(0.018 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.188], [x * 0.06, 0.176], [x * 0.1, 0.182]]), leaf(0.016 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.105 * hu, 0.105 * hu, 0.032 * hu, 0.026 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.04, 0.072], [0, 0.066], [0.04, 0.072]]), leaf(0.014 * hu), e, rx, 8));

  // the domino: a body-tall tile on the left forearm, face to the front
  const lx = sides(ctx)[0].sx;
  const W = 0.58 * u, H = 1.04 * u, T = 0.11 * u;
  const M = (z: number) => at(0, 0, z).multiply(Matrix.RotationX(-0.08)).multiply(Matrix.RotationZ(lx * 0.32)).multiply(Matrix.Translation(-lx * 0.17 * u, -0.23 * u, 0.2 * u));
  const D = b.leftElbow;
  w.put(D, w.oak, plate(roundRect(W, H, 0.09 * u, 4), T, 0.03 * u), M(0));
  for (const z of [1, -1]) w.put(D, w.team, plate(roundRect(W - 0.05 * u, H - 0.05 * u, 0.07 * u, 4), 0.02 * u, 0.008 * u), M(z * (T / 2 + 0.002 * u)));
  // the bar across the middle and the pips: three on top, five below
  w.put(D, w.ivory, plate(roundRect(W - 0.14 * u, 0.04 * u, 0.02 * u, 2), 0.02 * u, 0.008 * u), M(T / 2 + 0.012 * u));
  const pip = new Profile([[0, 0.055], [0.012, 0.055], [0.026, 0.035], [0.03, 0]], u);
  const q = 0.16 * u;
  const pips: [number, number][] = [[-q, H * 0.25 + q], [0, H * 0.25], [q, H * 0.25 - q], [-q, -H * 0.25 + q], [q, -H * 0.25 + q], [0, -H * 0.25], [-q, -H * 0.25 - q], [q, -H * 0.25 - q]];
  for (const [x, y] of pips) w.put(D, w.ivory, turn(pip, 14, 1), at(x, y, T / 2 + 0.006 * u, Math.PI / 2).multiply(M(0)));
  // the back of the tile: a leather grip strap
  w.put(D, w.leather, plate(roundRect(0.08 * u, 0.36 * u, 0.03 * u, 2), 0.03 * u, 0.01 * u), M(-T / 2 - 0.02 * u));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.92, legLength: 0.9, bulk: 1.1 }, build: shieldBearer };
export default design;
