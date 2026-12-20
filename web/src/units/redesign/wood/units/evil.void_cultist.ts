import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, onSurface, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The idol-bearer: a hulking zealot of the Void who carries his god into battle and beats people with it. The god is
// the mace: a huge turned head on a long haft, ringed with pewter flanges, dipped in enamel, its own violet slit eyes
// glaring from the top. He is a wedge of ink-black muscle under great enamel shoulder domes, an enamel stole painted
// with the cult's eye hanging front and back, a shaven pale head with a violet third eye and a fanatic's grin.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** An almond eye: the cult's sign */
function almond(wd: number, ht: number): Pt[] {
  return Array.from({ length: 14 }, (_, j): Pt => { const a = (j / 20) * Math.PI * 2; return [Math.cos(a) * wd, Math.sin(a) * ht * Math.pow(Math.abs(Math.sin(a)), 0.3) * 1.0]; });
}

function zealot(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };
  const T = b.torso, H = b.hip, N = b.neck;

  // a wedge of a body: a narrow waist flaring into a huge chest, ink black
  const ch = new Profile([[-0.12 * u, 0.13 * u], [-0.06 * u, 0.14 * u], [0.06 * u, 0.16 * u], [0.2 * u, 0.215 * u], [top - 0.05 * u, 0.25 * u], [top + 0.01 * u, 0.21 * u], [top + 0.05 * u, 0.12 * u], [top + 0.08 * u, 0.06 * u]]);
  w.put(T, w.ink, turn(ch, 20, 2));
  // a broad brass belt with a round boss
  w.put(T, w.brass, coat(ch, k(-0.1 * u), k(-0.035 * u), 0.016 * u, 24, 2));
  w.put(T, w.walnut, turn(new Profile([[0, 0.06], [0.012, 0.064], [0.03, 0.045], [0.036, 0]], u), 14, 2), at(0, -0.068 * u, ch.r(-0.068 * u) + 0.012 * u, Math.PI / 2));
  w.ball(T, glow, 0.024 * u, 0, -0.068 * u, ch.r(-0.068 * u) + 0.05 * u, 8);
  // the stole: a broad enamel band over the shoulders hanging to the belt front and back, the cult's eye on each end
  const stoleOut: Pt[] = [[-0.1, 0.0], [0.1, 0.0], [0.12, -0.32], [0.0, -0.4], [-0.12, -0.32]].map(([x, y]): Pt => [x * u, y * u]);
  for (const sgn of [1, -1]) {
    const yy = top + 0.02 * u, zz = sgn * (ch.r(top - 0.12 * u) + 0.012 * u);
    const M = at(0, yy, zz, sgn * 0.1, sgn > 0 ? 0 : Math.PI, 0);
    w.put(T, w.team, plate(stoleOut, 0.026 * u, 0.009 * u, (x) => -(x * x * 3) / u), M);
    w.put(T, w.ivory, plate(almond(0.075 * u, 0.045 * u), 0.012 * u, 0.004 * u), at(0, -0.2 * u, 0.012 * u).multiply(M));
    w.put(T, w.ink, plate(almond(0.032 * u, 0.032 * u), 0.012 * u, 0.004 * u), at(0, -0.2 * u, 0.02 * u).multiply(M));
    w.put(T, glow, ballGeo(0.014 * u, 8), at(0, -0.2 * u, 0.026 * u, 0, 0, 0, 1, 1, 0.5).multiply(M));
    // a brass tassel tip
    w.put(T, w.brass, ballGeo(0.026 * u, 8), at(0, -0.4 * u, 0).multiply(M));
  }
  // the stole's band round the collar
  w.put(T, w.team, coat(ch, k(top - 0.02 * u), k(top + 0.06 * u), 0.012 * u, 20, 2));
  const yoke = new Profile([[-m.shoulderX, 0.07 * u], [-m.shoulderX * 0.7, 0.085 * u], [0, 0.08 * u], [m.shoulderX * 0.7, 0.085 * u], [m.shoulderX, 0.07 * u]]);
  w.put(T, w.ink, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // a short kilt of walnut with an enamel hem, cut into tabs
  const kilt = new Profile([[-0.24 * u, 0.2 * u], [-0.2 * u, 0.215 * u], [-0.08 * u, 0.19 * u], [0.02 * u, 0.155 * u], [0.06 * u, 0.13 * u]]);
  w.put(H, w.walnut, turn(kilt, 16, 2));
  w.put(H, w.team, coat(kilt, k(-0.245 * u), (a) => (-0.17 + 0.05 * Math.pow(Math.abs(Math.cos(a * 4)), 3)) * u, 0.008 * u, 32, 3));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.085 * u, 0.07 * u, w.oak, w.walnut, 0.095 * u);
    // great enamel shoulder domes, brass rimmed, a brass stud on top
    const dome = new Profile([[-0.07, 0.17], [-0.055, 0.185], [0.0, 0.18], [0.07, 0.14], [0.12, 0.07], [0.135, 0]], u);
    const dM = at(s.sx * 0.03 * u, 0.0, 0, 0, 0, -s.sx * 0.35);
    w.put(s.sh, w.team, turn(dome, 16, 2), dM);
    w.put(s.sh, w.brass, coat(dome, k(-0.07 * u), k(-0.045 * u), 0.008 * u, 20, 1), dM);
    w.put(s.sh, w.brass, ballGeo(0.03 * u, 8), at(0, 0.135 * u, 0).multiply(dM));
    const fa = w.limb(s.el, m.foreArm, 0.075 * u, 0.065 * u, w.oak, w.walnut, 0.075 * u);
    // ink bindings round the forearms
    for (let j = 0; j < 3; j++) w.put(s.el, w.ink, coat(fa, (a) => -m.foreArm * (0.78 - j * 0.13) + 0.012 * u * Math.sin(a), (a) => -m.foreArm * (0.72 - j * 0.13) + 0.012 * u * Math.sin(a), 0.01 * u, 14, 1));
    w.fist(s.ha, 0.085 * u, s.sx, w.oak);
    w.limb(s.hp, m.thigh, 0.1 * u, 0.08 * u, w.ink, w.walnut, 0.1 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.08 * u, 0.068 * u, w.oak, w.walnut, 0.082 * u);
    w.put(s.kn, w.ink, coat(sh, k(-m.shin + 0.06 * u), k(-m.shin * 0.55), 0.012 * u, 14, 3));
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.1 * u, w.ink, w.walnut);
  }

  // head: small on that body, a pale shaven dome, heavy brows, a fanatic's grin, a violet third eye
  const hu = u * 1.0;
  const head = new Profile([[-0.03, 0.06], [0.0, 0.11], [0.06, 0.16], [0.13, 0.165], [0.21, 0.14], [0.27, 0.09], [0.3, 0]], hu);
  w.put(N, w.ivory, turn(head, 20, 2));
  const rx = 0.165 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(head, F([[x * 0.015, 0.15], [x * 0.06, 0.168], [x * 0.11, 0.19]]), tail(0.036 * hu), e * 1.3, rx, 10));
    w.part(N, "eyes", new Vector3(0, 0.132 * hu, 0), {}, () => w.put(N, w.ink, stroke(head, F([[x * 0.03, 0.13], [x * 0.058, 0.136], [x * 0.088, 0.13]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(N, w.walnut, stroke(head, F([[x * 0.07, 0.115], [x * 0.085, 0.085], [x * 0.07, 0.06]]), leaf(0.012 * hu), e * 0.8, rx, 8));
  }
  // a wide fixed grin, teeth showing
  w.put(N, w.ink, stroke(head, F([[-0.08, 0.075], [-0.04, 0.05], [0, 0.045], [0.04, 0.05], [0.08, 0.075]]), leaf(0.034 * hu), e, rx, 14));
  w.put(N, w.ivory, stroke(head, F([[-0.06, 0.066], [-0.03, 0.054], [0, 0.051], [0.03, 0.054], [0.06, 0.066]]), leaf(0.012 * hu), e * 1.6, rx, 14));
  // the third eye: a violet almond inlaid on the brow, rays of ink round it
  w.put(N, glow, stroke(head, F([[-0.03, 0.215], [0, 0.225], [0.03, 0.215]]), leaf(0.03 * hu), e * 1.5, rx, 8));
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) w.put(N, w.ink, stroke(head, F([[Math.sin(a) * 0.045, 0.22 + Math.cos(a) * 0.03], [Math.sin(a) * 0.07, 0.22 + Math.cos(a) * 0.055]]), leaf(0.01 * hu), e, rx, 4));

  // the god-mace: a long haft, a great turned head, pewter flanges, an enamel band, glaring violet eyes, a brass crown knob
  const out = held(0, 0).multiply(Matrix.RotationX(0.55)).multiply(Matrix.RotationY(0.3));
  const haft = new Profile([[-0.22, 0], [-0.21, 0.04], [-0.18, 0.045], [-0.15, 0.032], [0.5, 0.036], [0.62, 0.042]], u);
  w.put(b.rightHand, w.walnut, turn(haft, 12, 2), out);
  w.put(b.rightHand, w.leather, coat(haft, k(-0.14 * u), k(0.12 * u), 0.008 * u, 10, 3), out);
  w.put(b.rightHand, w.brass, coat(haft, k(0.44 * u), k(0.5 * u), 0.012 * u, 12, 1), out);
  const hd = new Profile([[0.52, 0.06], [0.56, 0.12], [0.64, 0.17], [0.74, 0.185], [0.84, 0.16], [0.9, 0.11], [0.93, 0.05], [0.94, 0]], u);
  w.put(b.rightHand, w.oak, turn(hd, 18, 2), out);
  w.put(b.rightHand, w.team, coat(hd, k(0.58 * u), k(0.78 * u), 0.008 * u, 18, 3), out);
  w.put(b.rightHand, w.brass, coat(hd, k(0.78 * u), k(0.81 * u), 0.012 * u, 24, 1), out);
  // flanges: six thick pewter fins round the head
  const fin: Pt[] = [[0, 0.55], [0.14, 0.6], [0.26, 0.68], [0.28, 0.76], [0.22, 0.86], [0, 0.91]].map(([x, y]): Pt => [x * u, y * u]);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + Math.PI / 6;
    w.put(b.rightHand, w.pewter, plate(fin, 0.04 * u, 0.012 * u), Matrix.RotationY(Math.PI / 2 + a).multiply(out));
  }
  // its eyes, two violet slits between the fins on the face that looks at the enemy
  const rxH = 0.185 * u;
  for (let j = 0; j < 3; j++) for (const x of [-1, 1]) {
    const pA = onSurface(hd, (j * (Math.PI * 2) / 3) * rxH + x * 0.05 * u, 0.7 * u, 0.012 * u, rxH);
    const ang = j * (Math.PI * 2) / 3;
    w.put(b.rightHand, glow, ballGeo(0.03 * u, 8), at(0, 0, 0, 0, 0, x * 0.35, 1.5, 0.45, 0.5).multiply(Matrix.RotationY(ang)).multiply(Matrix.Translation(pA.x, pA.y, pA.z)).multiply(out));
  }
  w.put(b.rightHand, w.brass, turn(new Profile([[0, 0.04], [0.03, 0.045], [0.07, 0.02], [0.1, 0]], u), 10, 2), at(0, 0.92 * u, 0).multiply(out));
  // a brass pommel
  w.put(b.rightHand, w.brass, ballGeo(0.05 * u, 10), at(0, -0.22 * u, 0).multiply(out));
  void blob; void tube; void V;
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.25, bulk: 1.3, headSize: 0.85, legLength: 0.95 }, build: zealot };
export default design;
