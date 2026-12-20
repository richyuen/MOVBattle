import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides, roundRect, ballGeo } from "../shop";

// The halberdier: the cutler's sentry. A big barrel-chested guard in a slashed enamel doublet and a leather cutler's
// apron with knife handles in its pockets, a great spade beard and a kettle-pot hat, a knife roll strapped on his back.
// His polearm is a pocket knife grown to giant size on a long pole: the enamel scales of the handle riveted in brass,
// every blade folded out at the top in a fan - a broad cleaver of an axe, a fold-out spear blade, a brass corkscrew
// for a spike and a can-opener hook at the back for dragging men down.

const SPLAY = -0.35;

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY;

  // a barrel chest in a slashed enamel doublet
  const tun = new Profile([[-0.12, 0.19], [-0.08, 0.2], [0.05, 0.215], [0.2, 0.235], [0.33, 0.225], [0.42, 0.18], [0.48, 0.1], [0.52, 0.075]], u);
  w.put(b.torso, w.maple, turn(tun, 22, 3));
  w.put(b.torso, w.team, coat(tun, (a) => (-0.1 + 0.008 * Math.sin(a * 5)) * u, k(0.47 * u), 0.01 * u, 24, 7));
  // the slashes: ivory puffs showing through, front and back
  const rxT = 0.22 * u;
  for (let j = 0; j < 10; j++) {
    const x = ((j - 4.5) / 10) * Math.PI * 2 * rxT;
    if (Math.abs(x) < 0.04 * u) continue;
    w.put(b.torso, w.ivory, stroke(tun, [[x, 0.1 * u], [x, 0.36 * u]], leaf(0.05 * u), 0.016 * u, rxT, 6));
  }
  for (const y of [0.13, 0.22, 0.31, 0.4]) w.ball(b.torso, w.brass, 0.02 * u, 0, y * u, tun.r(y * u) + 0.012 * u, 6);
  // a broad leather belt with a big brass buckle
  w.put(b.torso, w.leather, coat(tun, k(-0.06 * u), k(0.01 * u), 0.02 * u, 24, 2));
  w.put(b.torso, w.brass, plate(roundRect(0.11 * u, 0.09 * u, 0.02 * u, 2), 0.025 * u, 0.008 * u), at(0, -0.025 * u, tun.r(-0.025 * u) + 0.03 * u));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.08, 0.15], [0.02, 0.18], [0.06, 0.16]], u), 16, 2));
  // the cutler's apron, hung from the belt, knife handles poking out of its pocket
  const apron: Pt[] = [[-0.17, 0.0], [0.17, 0.0], [0.19, -0.3], [0.15, -0.42], [0.0, -0.45], [-0.15, -0.42], [-0.19, -0.3]].map(([x, y]): Pt => [x * u, y * u]);
  const az = tun.r(-0.04 * u) + 0.03 * u;
  w.put(b.hip, w.leather, plate(apron, 0.025 * u, 0.01 * u, (x) => -(x * x) / (0.5 * u)), at(0, -0.03 * u, az, 0.12));
  w.put(b.hip, w.walnut, plate(roundRect(0.26 * u, 0.11 * u, 0.02 * u, 2), 0.02 * u, 0.008 * u, (x) => -(x * x) / (0.5 * u)), at(0, -0.24 * u, az + 0.035 * u, 0.12));
  for (const [x, c] of [[-0.08, 0], [-0.02, 1], [0.05, 0], [0.1, 1]] as const) {
    w.put(b.hip, c ? w.team : w.oak, turn(new Profile([[0, 0.018], [0.1, 0.022], [0.12, 0.0]], u), 8, 1), at(x * u, -0.24 * u, az + 0.05 * u, 0.12, 0, x * 1.2));
  }

  // the knife roll on his back: a leather drum, handles fanned out of its top
  const rz = -tun.r(0.25 * u) - 0.07 * u;
  const roll = new Profile([[-0.22, 0.075], [-0.2, 0.085], [0.2, 0.085], [0.22, 0.075]], u);
  w.put(b.torso, w.leather, turn(roll, 14, 2), at(0, 0.25 * u, rz, 0, 0, Math.PI / 2 - 0.35));
  w.put(b.torso, w.team, coat(roll, k(-0.06 * u), k(0.06 * u), 0.008 * u, 14, 1), at(0, 0.25 * u, rz, 0, 0, Math.PI / 2 - 0.35));
  for (const [x, c] of [[-0.12, 0], [-0.04, 1], [0.04, 0], [0.12, 1]] as const) {
    const base = new Vector3(x * u * Math.cos(0.35), 0.25 * u + x * u * Math.sin(0.35) + 0.06 * u, rz);
    w.put(b.torso, c ? w.oak : w.walnut, turn(new Profile([[0, 0.022], [0.16, 0.026], [0.19, 0.0]], u), 8, 1), at(base.x, base.y, base.z, 0, 0, -x * 1.5));
  }
  w.put(b.torso, w.leather, coat(tun, (a) => (0.36 + 0.06 * Math.sin(a)) * u, (a) => (0.41 + 0.06 * Math.sin(a)) * u, 0.016 * u, 22, 1));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.07 * u], [0, 0.065 * u], [m.shoulderX * 0.7, 0.07 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.068 * u, 0.058 * u, w.maple, w.walnut, 0.078 * u);
    // a slashed enamel sleeve on the upper arm
    const sl = new Profile([[-m.upperArm * 0.8, 0.07 * u], [-m.upperArm * 0.7, 0.085 * u], [-m.upperArm * 0.3, 0.09 * u], [-0.02 * u, 0.085 * u], [0.05 * u, 0.05 * u]]);
    w.put(s.sh, w.team, turn(sl, 14, 2));
    for (const a of [0.6, 1.8, 3.0, 4.2, 5.4]) w.put(s.sh, w.ivory, stroke(sl, [[a * 0.09 * u, -m.upperArm * 0.65], [a * 0.09 * u, -m.upperArm * 0.15]], leaf(0.035 * u), 0.012 * u, 0.09 * u, 4));
    const fa = w.limb(s.el, m.foreArm, 0.062 * u, 0.056 * u, w.maple, w.walnut, 0.064 * u);
    // big leather gauntlet cuffs
    const cuff = new Profile([[-m.foreArm * 0.9, 0.085 * u], [-m.foreArm * 0.86, 0.09 * u], [-m.foreArm * 0.55, 0.07 * u]]);
    w.put(s.el, w.leather, turn(cuff, 14, 2));
    void fa;
    w.fist(s.ha, 0.074 * u, s.sx, w.leather);
    // plain straight legs: oak thighs, enamel garters, great walnut boots
    w.limb(s.hp, m.thigh, 0.09 * u, 0.072 * u, w.oak, w.walnut, 0.095 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.075 * u, 0.065 * u, w.maple, w.walnut, 0.078 * u);
    w.put(s.kn, w.team, coat(sh, k(-0.12 * u), k(-0.06 * u), 0.012 * u, 14, 1));
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.95), (a) => -m.shin * (0.5 - 0.1 * Math.max(0, Math.cos(a))), 0.018 * u, 16, 3));
    w.clog(s.kn, 0.1 * u, 0.17 * u, 0.1 * u, w.walnut, w.ink);
  }

  // head: a broad jaw lost in a great spade beard, slit eyes under a kettle-pot hat
  const hu = u * 1.1;
  const head = new Profile([[-0.05, 0.05], [-0.01, 0.12], [0.06, 0.155], [0.16, 0.16], [0.25, 0.14], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.16 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.182], [x * 0.06, 0.168], [x * 0.11, 0.19]]), tail(0.04 * hu), e * 1.2, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1467 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.028, 0.148], [x * 0.058, 0.142], [x * 0.09, 0.15]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.115 * hu, 0.022 * hu, 0.018 * hu, e * 0.7, rx));
  }
  w.ball(b.neck, w.rouge, 0.032 * hu, 0, 0.12 * hu, head.r(0.12 * hu) + 0.006 * hu, 10);
  // the spade beard: a broad flattened spindle, a brass bead tying the point
  const beard = new Profile([[-0.36, 0], [-0.32, 0.07], [-0.22, 0.15], [-0.1, 0.17], [0.0, 0.16], [0.07, 0.13], [0.11, 0.06]], hu);
  const bM = at(0, 0.0, 0.1 * hu, -0.3, 0, 0, 1.15, 1, 0.55);
  w.put(b.neck, w.oak, turn(beard, 16, 3), bM);
  w.put(b.neck, w.brass, coat(beard, k(-0.3 * hu), k(-0.27 * hu), 0.008 * hu, 12, 1), bM);
  for (const x of [-1, 1]) w.put(b.neck, w.oak, stroke(head, F([[x * 0.004, 0.095], [x * 0.06, 0.092], [x * 0.12, 0.11], [x * 0.16, 0.15]]), tail(0.05 * hu), e * 2.6, rx, 12));
  // the kettle-pot hat: a squat enamel crown, broad walnut brim, brass band and a knob on top
  const hat = new Profile([[0, 0.16], [0.02, 0.17], [0.1, 0.175], [0.16, 0.15], [0.2, 0.08], [0.21, 0]], hu);
  const hM = at(0, 0.23 * hu, -0.01 * hu, -0.1);
  w.put(b.neck, w.team, turn(hat, 22, 2), hM);
  w.put(b.neck, w.brass, coat(hat, k(0.0), k(0.035 * hu), 0.01 * hu, 22, 1), hM);
  w.put(b.neck, w.walnut, turn(new Profile([[-0.01, 0.15], [0.0, 0.27], [0.015, 0.275], [0.025, 0.25], [0.03, 0.16]], hu), 26, 1), hM);
  w.ball(b.neck, w.brass, 0.035 * hu, 0, 0.215 * hu, 0, 8);
  w.put(b.neck, w.brass, turn(new Profile([[0.2, 0.03], [0.23, 0.035], [0.26, 0]], hu), 10, 1), hM);

  // ---- the polearm: a giant pocket knife on a pole, along the line the game holds its shaft ----
  const RH = b.rightHand;
  const pd = new Vector3(0, Math.cos(1.24), Math.sin(1.24));
  // splayed out from the body so the pole clears his head
  const PM = at(0, 0, 0, 1.24).multiply(Matrix.RotationAxis(Vector3.Cross(pd, new Vector3(1, 0, 0)).normalize(), SPLAY));
  const L0 = -0.6 * u, L1 = 1.0 * u;
  const pole = new Profile([[L0, 0.032 * u], [L0 + 0.04 * u, 0.04 * u], [0, 0.036 * u], [L1, 0.034 * u]]);
  w.put(RH, w.oak, turn(pole, 10, 1), PM);
  w.put(RH, w.brass, turn(new Profile([[L0 - 0.06 * u, 0], [L0 - 0.03 * u, 0.03 * u], [L0 + 0.02 * u, 0.045 * u], [L0 + 0.05 * u, 0.04 * u]]), 10, 1), PM);
  w.put(RH, w.leather, coat(pole, k(-0.12 * u), k(0.12 * u), 0.01 * u, 10, 3), PM);
  // the knife: everything from here is laid out round the blades' pivot, then scaled up and set on the pole's top
  const pv = L1 + 0.5 * u;
  const KS = 1.3;
  const KM = Matrix.Scaling(KS, KS, KS).multiply(Matrix.Translation(0, pv, 0)).multiply(PM);
  const P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  const K = (x: number, y: number, z: number, rz = 0) => at(x * u, y * u, z * u, 0, 0, rz).multiply(KM);
  // the handle: two enamel scales riveted on a walnut liner, a brass bolster each end (it runs from -0.42 to -0.02)
  w.put(RH, w.walnut, plate(roundRect(0.15 * u, 0.4 * u, 0.06 * u, 3), 0.065 * u, 0.02 * u), K(0, -0.22, 0));
  for (const z of [1, -1]) {
    w.put(RH, w.team, plate(roundRect(0.135 * u, 0.34 * u, 0.05 * u, 3), 0.02 * u, 0.008 * u), K(0, -0.22, z * 0.034));
    for (const y of [-0.34, -0.22, -0.1]) w.put(RH, w.brass, ballGeo(0.02 * u, 6), K(0, y, z * 0.045));
  }
  for (const y of [-0.42, -0.02]) w.put(RH, w.brass, plate(roundRect(0.16 * u, 0.045 * u, 0.02 * u, 2), 0.075 * u, 0.02 * u), K(0, y, 0));
  // where the pole goes into the handle: a brass ferrule
  w.put(RH, w.brass, turn(new Profile([[-0.08, 0.035], [-0.05, 0.05], [0.0, 0.05]], u), 10, 1), K(0, -0.44, 0));
  // the axe: a broad cleaver standing out to one side
  const axe = P([[0.02, 0.07], [0.16, 0.12], [0.32, 0.24], [0.44, 0.26], [0.5, 0.12], [0.52, -0.04], [0.47, -0.2], [0.38, -0.28], [0.28, -0.22], [0.14, -0.1], [0.02, -0.06]]);
  w.put(RH, w.pewter, plate(axe, 0.035 * u, 0.012 * u), K(0, 0, 0));
  // the nail nick and a team enamel maker's mark on the axe
  w.put(RH, w.ink, plate(P([[0.12, 0.02], [0.2, 0.04], [0.2, 0.0], [0.12, -0.01]]), 0.04 * u, 0.008 * u), K(0, 0, 0));
  w.put(RH, w.team, plate(P(Array.from({ length: 10 }, (_, j) => { const a = (j / 10) * Math.PI * 2, r = j % 2 ? 0.035 : 0.065; return [0.34 + Math.cos(a) * r, Math.sin(a) * r]; })), 0.042 * u, 0.008 * u), K(0, 0, 0));
  // a fold-out spear blade, leaning a little forward of straight up
  const spear = P([[-0.035, 0], [0.035, 0], [0.04, 0.22], [0.02, 0.36], [0.0, 0.42], [-0.03, 0.3], [-0.04, 0.15]]);
  w.put(RH, w.pewter, plate(spear, 0.025 * u, 0.009 * u), K(0, 0, 0, -0.4));
  // the corkscrew, straight up
  const helix = Array.from({ length: 41 }, (_, j) => { const t = j / 40, a = t * Math.PI * 9, r = 0.05 * u * (1 - 0.6 * t * t); return new Vector3(Math.cos(a) * r, 0.06 * u + t * 0.38 * u, Math.sin(a) * r); });
  w.put(RH, w.brass, tube(helix, (t) => (0.018 - 0.012 * t) * u, 6), KM);
  w.put(RH, w.brass, tube([new Vector3(0, 0, 0), new Vector3(0, 0.05 * u, 0), helix[0]], k(0.018 * u), 6), KM);
  // the can-opener hook at the back, beak curled down to drag with
  const hook = P([[0.0, 0.05], [-0.1, 0.1], [-0.22, 0.1], [-0.31, 0.03], [-0.33, -0.08], [-0.28, -0.16], [-0.24, -0.1], [-0.24, -0.03], [-0.18, 0.02], [-0.06, -0.03]]);
  w.put(RH, w.pewter, plate(hook, 0.03 * u, 0.01 * u), K(0, 0, 0, 0.15));
  // the pivot rivet
  for (const z of [1, -1]) w.put(RH, w.brass, ballGeo(0.04 * u, 8), K(0, 0, z * 0.03));
  w.put(RH, w.brass, tube([new Vector3(0, 0, -0.04 * u), new Vector3(0, 0, 0.04 * u)], k(0.03 * u), 8), KM);
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.45, bulk: 1.15, torsoLength: 1.05 }, build };
export default design;
