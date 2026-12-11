import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The dark peasant: the house peasant (legacy.peasant) gone over to the dark. The same grain sack for a coat, dyed ink-black, its lower
// half dipped in team enamel and the miller's stamp burnt out into a violet eye; a rope belt; a shaggy black mop over a long pale face
// with hollow violet eyes and a hard straight mouth; bare ink feet. His own open hands are wreathed in violet (the auras and the two
// great black magic hands that circle him are built for every art style by combat/darkPeasant.ts buildDarkMagicHands).

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** His open hand: a flat ink palm, four spread fingers and a thumb, hanging from the wrist, held open as he casts */
function palm(w: Workshop, hand: TransformNode, side: number, u0: number): void {
  const u = u0 * 1.3;
  const p = new Profile([[-0.06, 0], [-0.045, 0.05], [0.0, 0.062], [0.05, 0.05], [0.075, 0.03], [0.085, 0]], u);
  w.put(hand, w.ink, turn(p, 12, 2), Matrix.Scaling(1, 1, 0.42).multiply(at(0, -0.075 * u, 0.012 * u, Math.PI, 0, 0)));
  w.ball(hand, w.ink, 0.036 * u, 0, -0.005 * u, 0, 8);
  for (const [x, a, l] of [[-0.042, -0.38, 0.085], [-0.014, -0.13, 0.1], [0.014, 0.13, 0.098], [0.04, 0.36, 0.08]] as const) {
    const b0 = V(x * u * side, -0.14 * u, 0.012 * u);
    const tip = b0.add(V(Math.sin(a) * l * u * side, -Math.cos(a) * l * u, 0.03 * u));
    w.put(hand, w.ink, tube([b0, b0.add(tip.subtract(b0).scale(0.55)), tip], (t) => (0.019 - t * 0.006) * u, 6));
  }
  const t0 = V(-side * 0.05 * u, -0.07 * u, 0.02 * u), t1 = V(-side * 0.1 * u, -0.1 * u, 0.04 * u);
  w.put(hand, w.ink, tube([t0, t1], k(0.019 * u), 6));
}

function darkPeasant(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const glow = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };

  // ---- the sack: ink-black, the lower half dipped in team enamel, a ragged hem
  const sack = new Profile([[-0.22 * u, 0.13 * u], [-0.18 * u, 0.17 * u], [-0.08 * u, 0.185 * u], [0.06 * u, 0.175 * u], [0.2 * u, 0.15 * u], [top - 0.02 * u, 0.13 * u], [top + 0.05 * u, 0.085 * u], [top + 0.08 * u, 0.06 * u]]);
  w.put(b.torso, w.ink, turn(sack, 26, 3));
  w.put(b.torso, w.team, coat(sack, k(-0.22 * u), (a) => (-0.02 + 0.03 * Math.sin(a * 3 + 0.5) + 0.015 * Math.sin(a * 7)) * u, 0.011 * u, 30, 9));
  for (let j = 0; j < 11; j++) {
    const a = (j / 11) * Math.PI * 2 + 0.3, r = sack.r(-0.21 * u) + 0.004 * u, d = (0.05 + 0.03 * ((j * 5) % 3)) * u;
    const tab: Pt[] = [[-0.028 * u, 0], [0.028 * u, 0], [0.01 * u, -d], [-0.012 * u, -d * 0.7]];
    w.put(b.torso, w.team, plate(tab, 0.012 * u, 0.004 * u), at(Math.sin(a) * r, -0.205 * u, Math.cos(a) * r, -0.12, a));
  }
  // the stamp burnt out into a violet eye, front and back
  for (const back of [false, true]) {
    const rxS = 0.17 * u, cx = back ? Math.PI * rxS : 0, cy = 0.1 * u, R = 0.07 * u;
    const lid = (s: number): Pt[] => Array.from({ length: 9 }, (_, j): Pt => { const t = j / 8; return [cx + (t - 0.5) * 2 * R, cy + s * Math.sin(t * Math.PI) * R * 0.55]; });
    w.put(b.torso, glow, stroke(sack, lid(1), k(0.012 * u), 0.015 * u, rxS, 16));
    w.put(b.torso, glow, stroke(sack, lid(-1), k(0.012 * u), 0.015 * u, rxS, 16));
    w.put(b.torso, glow, blob(sack, cx, cy, 0.024 * u, 0.026 * u, 0.016 * u, rxS));
  }
  // a rope belt, knotted, its ends hanging
  w.put(b.torso, w.walnut, coat(sack, k(-0.06 * u), k(-0.035 * u), 0.012 * u, 22, 1));
  const kz = sack.r(-0.05 * u) + 0.012 * u;
  w.ball(b.torso, w.walnut, 0.022 * u, 0.03 * u, -0.05 * u, kz, 6);
  for (const dx of [0.0, 0.04]) w.put(b.torso, w.walnut, tube([V(0.03 * u, -0.05 * u, kz), V((0.03 + dx) * u, -0.13 * u, kz + 0.02 * u), V((0.035 + dx * 1.3) * u, -0.2 * u, kz + 0.01 * u)], k(0.008 * u), 4, 6));
  // the gathered neck, its corners up off his shoulders like ears
  w.put(b.torso, w.ink, turn(new Profile([[0, 0.06], [0.02, 0.075], [0.04, 0.1], [0.05, 0.095]], u), 14, 2), at(0, top + 0.05 * u, 0));
  for (const s of [-1, 1]) {
    const c0 = V(s * 0.1 * u, top, 0);
    w.put(b.torso, w.ink, tube([c0, c0.add(V(s * 0.05 * u, 0.07 * u, 0)), c0.add(V(s * 0.08 * u, 0.13 * u, -0.02 * u))], (t) => (0.045 - t * 0.04) * u, 8, 8));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.1], [0.0, 0.12], [0.05, 0.1]], u), 14, 2));
  const yoke = new Profile([[-m.shoulderX, 0.032 * u], [-m.shoulderX * 0.6, 0.04 * u], [0, 0.04 * u], [m.shoulderX * 0.6, 0.04 * u], [m.shoulderX, 0.032 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- limbs: long ink arms and legs on walnut joints, open ink hands, bare ink feet
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.ink, w.walnut, 0.046 * u);
    w.put(s.sh, w.ink, turn(new Profile([[-0.06, 0.05], [-0.04, 0.062], [0.0, 0.06], [0.03, 0.04], [0.045, 0]], u), 12, 2), at(s.sx * 0.006 * u, 0, 0, 0, 0, -s.sx * 0.2));
    w.limb(s.el, m.foreArm, 0.033 * u, 0.028 * u, w.ink, w.walnut, 0.038 * u);
    palm(w, s.ha, s.sx, u);
    w.limb(s.hp, m.thigh, 0.045 * u, 0.036 * u, w.ink, w.walnut, 0.05 * u);
    w.limb(s.kn, m.shin - 0.03 * u, 0.04 * u, 0.032 * u, w.ink, w.walnut, 0.044 * u);
    w.clog(s.kn, 0.06 * u, 0.13 * u, 0.055 * u, w.ink, w.walnut);
  }

  // ---- head: a long pale face, hollow violet eyes, a hard straight mouth, a shaggy black mop
  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.085], [0.08, 0.13], [0.17, 0.14], [0.27, 0.13], [0.33, 0.08], [0.36, 0]], hu);
  w.put(b.neck, w.ivory, turn(head, 22, 3));
  const rx = 0.14 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // sunken sockets with a violet light in each, heavy brows pulled down
    w.put(b.neck, w.ink, blob(head, x * 0.055 * hu, 0.175 * hu, 0.038 * hu, 0.028 * hu, e, rx));
    w.put(b.neck, glow, blob(head, x * 0.055 * hu, 0.175 * hu, 0.016 * hu, 0.012 * hu, e * 1.8, rx));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.205], [x * 0.055, 0.215], [x * 0.095, 0.225]]), leaf(0.022 * hu), e * 1.4, rx, 8));
    // hollow cheeks
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.075, 0.14], [x * 0.085, 0.11], [x * 0.075, 0.08]]), leaf(0.014 * hu), e * 0.8, rx, 8));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.045, 0.085], [0, 0.082], [0.045, 0.085]]), k(0.01 * hu), e * 1.2, rx, 8));
  w.ball(b.neck, w.ivory, 0.018 * hu, 0, 0.13 * hu, head.r(0.13 * hu), 8);
  // the mop: tufts of black hair standing every way off the crown, a ragged fringe over the brow
  const mop = new Profile([[0.0, 0.135], [0.05, 0.14], [0.1, 0.12], [0.14, 0.075], [0.155, 0]], hu);
  w.put(b.neck, w.ink, turn(mop, 18, 2), at(0, 0.235 * hu, -0.01 * hu, -0.12));
  for (let j = 0; j < 13; j++) {
    const a = j * 2.4, r = 0.09 + 0.04 * ((j * 7) % 3) / 2, y = 0.3 + 0.03 * ((j * 5) % 3);
    const h0 = V(Math.sin(a) * r * hu, y * hu, Math.cos(a) * r * hu - 0.015 * hu);
    const out = V(Math.sin(a) * 0.07, 0.05 + 0.02 * (j % 2), Math.cos(a) * 0.07).scale(hu);
    w.put(b.neck, w.ink, tube([h0, h0.add(out.scale(0.6)), h0.add(out)], (t) => (0.03 - t * 0.026) * hu, 6, 6));
  }
  for (const x of [-0.07, -0.025, 0.02, 0.065]) {
    const f0 = V(x * hu, 0.27 * hu, head.r(0.27 * hu) - 0.004 * hu);
    w.put(b.neck, w.ink, tube([f0, f0.add(V(0.01 * hu, -0.03 * hu, 0.015 * hu)), f0.add(V(0.015 * hu, -0.055 * hu, 0.01 * hu))], (t) => (0.022 - t * 0.018) * hu, 5, 6));
  }

  w.finish();
}

void ballGeo;
const design: UnitDesign = { proportions: { scale: 1.2, bulk: 0.85, armLength: 1.12, headSize: 1.05, legLength: 1.08 }, build: darkPeasant };
export default design;
