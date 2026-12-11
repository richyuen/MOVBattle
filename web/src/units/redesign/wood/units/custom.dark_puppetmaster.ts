import { Color3, Matrix, Quaternion, TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The shadow puppeteer: a towering, gaunt puppet-master in an enamel robe and a bat-winged collar, ink-black horns
// swept back off his skull, eyes two cold violet slits over a thin wide grin. In each fist he works a marionette
// control, and on its strings dangles one of his little shadow imps: ink-black, horned, violet-eyed, limp-limbed,
// ready to be let loose on the field.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function puppeteer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };
  const T = b.torso, H = b.hip, N = b.neck;

  // ---- the body: a slim ink-black bust, brass buttons, an enamel mantle with bat-wing points over the shoulders
  const bust = new Profile([[-0.12 * u, 0.1 * u], [0, 0.095 * u], [0.14 * u, 0.12 * u], [top - 0.03 * u, 0.13 * u], [top + 0.03 * u, 0.09 * u], [top + 0.07 * u, 0.045 * u]]);
  w.put(T, w.ink, turn(bust, 18, 2));
  for (const y of [0.0, 0.07, 0.14, 0.21]) w.ball(T, w.brass, 0.014 * u, 0, y * u, bust.r(y * u) + 0.004 * u, 6);
  const mantle = new Profile([[top - 0.28 * u, 0.2 * u], [top - 0.2 * u, 0.205 * u], [top - 0.08 * u, 0.2 * u], [top + 0.01 * u, 0.15 * u], [top + 0.06 * u, 0.07 * u]]);
  const pts = (a: number) => top - 0.12 * u - 0.15 * u * Math.pow(Math.abs(Math.sin(a * 3.5)), 3);
  w.put(T, w.team, coat(mantle, pts, k(top + 0.06 * u), 0.0, 42, 6));
  w.put(T, w.ink, coat(mantle, (a) => pts(a) + 0.005 * u, k(top + 0.055 * u), -0.012 * u, 42, 6));
  w.put(T, w.brass, coat(mantle, k(top + 0.035 * u), k(top + 0.055 * u), 0.008 * u, 18, 1));
  // the collar: a tall fan of bat-wing points standing up behind the head, enamel outside, ink inside
  const fan: Pt[] = [];
  const nP = 5;
  for (let j = 0; j <= nP * 2; j++) {
    const t = j / (nP * 2), x = (t - 0.5) * 0.46, peak = j % 2 === 0;
    const h = peak ? 0.3 - 0.11 * Math.abs(t - 0.5) * 2 : 0.18 - 0.06 * Math.abs(t - 0.5) * 2;
    fan.push([x * u, h * u]);
  }
  fan.push([0.17 * u, 0], [0.07 * u, -0.02 * u], [-0.07 * u, -0.02 * u], [-0.17 * u, 0]);
  const bow = (x: number) => (x * x * 2.2) / u;
  const CM = Matrix.Scaling(1.25, 1.3, 1.25).multiply(at(0, top + 0.03 * u, -0.1 * u, -0.25, 0, 0));
  w.put(T, w.team, plate(fan, 0.02 * u, 0.006 * u, bow), CM);
  w.put(T, w.ink, plate(fan.map(([x, y]): Pt => [x * 0.9, y * 0.9 + 0.01 * u]), 0.02 * u, 0.006 * u, bow), at(0, 0, 0.012 * u).multiply(CM));
  // the cape: down his back from the mantle to his calves, its hem torn into points
  const cape: Pt[] = [[-0.19, 0.0], [0.19, 0.0], [0.27, -0.6]];
  for (let j = 0; j <= 8; j++) { const t = j / 8; cape.push([(0.27 - 0.54 * t), (j % 2 ? -0.62 : -0.72) + 0.02 * Math.sin(t * 9)]); }
  cape.push([-0.27, -0.6]);
  const capeBow = (x: number) => -(x * x * 1.6) / u;
  w.put(T, w.team, plate(cape.map(([x, y]): Pt => [x * u, y * u]), 0.022 * u, 0.007 * u, capeBow), at(0, top - 0.06 * u, -0.13 * u, 0.12, 0, 0));
  // painted on the cape: the black shadow of one of his imps, arms up, eyes lit
  const imp: Pt[] = [[0, 0.11], [-0.03, 0.115], [-0.075, 0.19], [-0.06, 0.1], [-0.065, 0.065], [-0.16, 0.12], [-0.14, 0.05], [-0.075, 0.015], [-0.055, -0.05], [-0.08, -0.16], [-0.035, -0.16], [0, -0.085]];
  const impFull = [...imp, ...imp.slice(1, -1).reverse().map(([x, y]): Pt => [-x, y])].map(([x, y]): Pt => [x * 1.25 * u, y * 1.25 * u]);
  const CP = at(0, top - 0.06 * u, -0.13 * u, 0.12, 0, 0);
  w.put(T, w.ink, plate(impFull, 0.01 * u, 0.003 * u, (x) => (x * x * 1.6) / u), at(0, -0.3 * u, -0.045 * u, 0, Math.PI, 0).multiply(CP));
  for (const x of [-1, 1]) w.put(T, glow, ballGeo(0.016 * u, 8), at(x * 0.03 * u, -0.3 * u + 0.1 * u, -0.053 * u, 0, 0, -x * 0.4, 1.7, 0.6, 0.5).multiply(CP));
  // a violet witch-light set in a brass mount at his throat
  w.ball(T, w.brass, 0.045 * u, 0, top - 0.02 * u, mantle.r(top - 0.02 * u) - 0.01 * u, 10);
  w.ball(T, glow, 0.034 * u, 0, top - 0.02 * u, mantle.r(top - 0.02 * u) + 0.02 * u, 10);
  // a brass clasp on each shoulder holding the cape on
  for (const s of sides(ctx)) w.ball(T, w.brass, 0.03 * u, s.sx * 0.15 * u, top - 0.02 * u, 0.05 * u, 8);

  // ---- the robe: an enamel bell from the waist to the knees, an ink hem
  const robe = new Profile([[-m.thigh - 0.02 * u, 0.24 * u], [-m.thigh * 0.6, 0.2 * u], [-0.1 * u, 0.14 * u], [0.04 * u, 0.11 * u], [0.08 * u, 0.09 * u]]);
  w.put(H, w.ink, turn(robe, 20, 2));
  // its enamel hem rises in tongues of shadow-fire
  w.put(H, w.team, coat(robe, k(-m.thigh - 0.025 * u), (a) => -m.thigh * 0.8 + 0.2 * u * Math.pow(Math.abs(Math.cos(a * 3.5)), 6), 0.006 * u, 56, 6));
  w.put(H, w.brass, coat(robe, k(0.0), k(0.035 * u), 0.008 * u, 18, 1));
  w.ball(H, w.brass, 0.03 * u, 0, 0.018 * u, robe.r(0.018 * u) + 0.01 * u, 8);

  // ---- limbs: long thin ink arms on walnut balls, enamel cuffs; spindly legs in curled pointed shoes
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.042 * u, w.ink, w.walnut, 0.058 * u);
    const fa = w.limb(s.el, m.foreArm, 0.045 * u, 0.038 * u, w.ink, w.walnut, 0.05 * u);
    const cuff = new Profile([[-m.foreArm * 0.86, 0.062 * u], [-m.foreArm * 0.82, 0.066 * u], [-m.foreArm * 0.6, 0.05 * u], [-m.foreArm * 0.45, 0.042 * u]]);
    w.put(s.el, w.team, turn(cuff, 14, 2));
    w.put(s.el, w.brass, coat(cuff, k(-m.foreArm * 0.88), k(-m.foreArm * 0.83), 0.005 * u, 14, 1));
    void fa;
    w.fist(s.ha, 0.05 * u, s.sx, w.ivory);
    w.limb(s.hp, m.thigh, 0.06 * u, 0.05 * u, w.walnut, w.ink, 0.065 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.045 * u, 0.035 * u, w.ink, w.walnut, 0.05 * u);
    shoe(w, s.kn, m.shin, u);
    controls(w, plumb(ctx, s.ha), u, glow);
  }

  // ---- the head: a long pale gaunt face, violet slit eyes under sharp brows, a thin wide grin, horns swept back
  const head = new Profile([[-0.03, 0.04], [0.0, 0.07], [0.05, 0.095], [0.13, 0.11], [0.2, 0.112], [0.25, 0.095], [0.285, 0.05], [0.3, 0]], u);
  w.put(N, w.ivory, turn(head, 18, 3));
  const rx = 0.11 * u, e = 0.006 * u;
  const F = (p: Pt[]): Pt[] => p.map(([x, y]) => [x * u, y * u]);
  for (const x of [-1, 1]) {
    w.put(N, glow, stroke(head, F([[x * 0.018, 0.158], [x * 0.045, 0.152], [x * 0.075, 0.165]]), leaf(0.018 * u), e * 1.2, rx, 8));
    w.put(N, w.ink, stroke(head, F([[x * 0.01, 0.17], [x * 0.045, 0.178], [x * 0.085, 0.2]]), tail(0.022 * u), e * 1.6, rx, 10));
    // hollow cheeks
    w.put(N, w.walnut, stroke(head, F([[x * 0.06, 0.13], [x * 0.07, 0.1], [x * 0.065, 0.075]]), leaf(0.014 * u), e * 0.8, rx, 8));
  }
  // the grin: a thin ink crescent, cheek to cheek
  w.put(N, w.ink, stroke(head, F([[-0.075, 0.075], [-0.04, 0.058], [0, 0.054], [0.04, 0.058], [0.075, 0.075]]), leaf(0.016 * u), e * 1.2, rx, 14));
  w.put(N, w.rouge, blob(head, 0, 0.056 * u, 0.02 * u, 0.006 * u, e * 1.4, rx));
  // a long nose and a pointed ink goatee
  w.put(N, w.ivory, tube([V(0, 0.13 * u, head.r(0.13 * u) - 0.004 * u), V(0, 0.095 * u, head.r(0.095 * u) + 0.03 * u)], (t) => (0.016 - 0.006 * t) * u, 8));
  w.put(N, w.ink, tube([V(0, 0.03 * u, 0.065 * u), V(0, -0.02 * u, 0.08 * u), V(0, -0.08 * u, 0.1 * u)], (t) => (0.025 - 0.022 * t) * u, 8, 6));
  // an ink skullcap with a widow's peak, and two long horns swept up and back
  const capP = new Profile([[0.0, 0.118], [0.04, 0.12], [0.08, 0.1], [0.11, 0.06], [0.125, 0]], u);
  w.put(N, w.ink, turn(capP, 18, 2), at(0, 0.18 * u, -0.012 * u, -0.25));
  w.put(N, w.ink, stroke(head, F([[0, 0.205], [0, 0.23]]), (t) => (0.012 + 0.04 * t) * u, e * 1.2, rx, 4));
  for (const x of [-1, 1]) {
    const horn: Vector3[] = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      horn.push(V(x * (0.075 + 0.07 * t - 0.02 * t * t) * u, (0.25 + 0.3 * t - 0.05 * t * t) * u, (-0.0 - 0.18 * t * t) * u));
    }
    w.put(N, w.ink, tube(horn, (t) => (0.035 * (1 - t) + 0.004) * u, 8, 12));
    for (const t of [0.15, 0.32]) {
      const j = Math.round(t * 10);
      w.put(N, w.brass, tube([horn[j], horn[j + 1]], k(0.04 * (1 - t) * u), 10));
    }
  }

  w.finish();
}

/** A pointed shoe with its toe curled up, ink with a brass bell on the tip */
function shoe(w: Workshop, kn: TransformNode, shin: number, u: number): void {
  const y = -shin;
  w.put(kn, w.ink, turn(new Profile([[0.0, 0.055], [0.04, 0.06], [0.1, 0.045]], u), 12, 2), at(0, y, 0));
  w.put(kn, w.ink, tube([V(0, y + 0.03 * u, 0.0), V(0, y + 0.025 * u, 0.1 * u), V(0, y + 0.04 * u, 0.17 * u), V(0, y + 0.09 * u, 0.19 * u)], (t) => (0.05 - 0.04 * t) * u, 10, 10));
  w.ball(kn, w.brass, 0.02 * u, 0, y + 0.1 * u, 0.185 * u, 8);
}

/** A frame on the fist that always hangs plumb and faces where the unit faces, so the control stays level and the imp
 *  dangles straight down whatever the arm is doing */
function plumb(ctx: DesignContext, hand: TransformNode): TransformNode {
  const n = new TransformNode("puppet_plumb", ctx.scene);
  n.parent = hand;
  n.rotationQuaternion = Quaternion.Identity();
  const root = ctx.body.root;
  const sc = new Vector3(), pos = new Vector3(), hq = new Quaternion(), rq = new Quaternion();
  const tgt = new Matrix(), inv = new Matrix(), loc = new Matrix();
  const obs = ctx.scene.onBeforeRenderObservable.add(() => {
    const hw = hand.computeWorldMatrix(true);
    hw.decompose(sc, hq, pos);
    root.computeWorldMatrix(true).decompose(undefined, rq);
    const yaw = rq.toEulerAngles().y;
    Matrix.ComposeToRef(sc, Quaternion.RotationYawPitchRoll(yaw, 0, 0), pos, tgt);
    hw.invertToRef(inv);
    tgt.multiplyToRef(inv, loc);
    loc.decompose(n.scaling, n.rotationQuaternion!, n.position);
  });
  n.onDisposeObservable.add(() => ctx.scene.onBeforeRenderObservable.remove(obs));
  return n;
}

/** The marionette control in the fist and the shadow imp dangling from it on four strings */
function controls(w: Workshop, ha: TransformNode, u: number, glow: Stain): void {
  // the control: a team-enamelled bar through the fist (along +Z), a walnut crossbar at its front end, brass knobs
  const bar = new Profile([[-0.14, 0.012], [-0.13, 0.018], [0.13, 0.018], [0.14, 0.012]], u);
  const BM = at(0, -0.01 * u, 0, Math.PI / 2);
  w.put(ha, w.team, turn(bar, 10, 1), BM);
  const cz = 0.11 * u;
  w.put(ha, w.walnut, turn(new Profile([[-0.15, 0.012], [-0.14, 0.016], [0.14, 0.016], [0.15, 0.012]], u), 10, 1), at(0, -0.01 * u, cz, 0, 0, Math.PI / 2));
  const ends = [V(0, -0.01 * u, -0.14 * u), V(0, -0.01 * u, 0.14 * u), V(-0.15 * u, -0.01 * u, cz), V(0.15 * u, -0.01 * u, cz)];
  for (const p of ends) w.ball(ha, w.brass, 0.022 * u, p.x, p.y, p.z, 6);

  const q = 1.3 * u;
  // the imp: ink black, an egg body, a round horned head with violet slit eyes, limp arms and legs
  const cx = 0, czI = 0.02 * q;
  const hy = -0.27 * q;
  w.ball(ha, w.ink, 0.055 * q, cx, hy, czI, 12);
  const bodyP = new Profile([[-0.17, 0], [-0.15, 0.04], [-0.1, 0.055], [-0.05, 0.045], [-0.03, 0.025], [0, 0]], q);
  w.put(ha, w.ink, turn(bodyP, 12, 2), at(cx, hy - 0.02 * q, czI));
  for (const x of [-1, 1]) {
    // horns
    w.put(ha, w.ink, tube([V(x * 0.035 * q, hy + 0.03 * q, czI), V(x * 0.075 * q, hy + 0.06 * q, czI), V(x * 0.1 * q, hy + 0.11 * q, czI - 0.01 * q), V(x * 0.095 * q, hy + 0.15 * q, czI - 0.02 * q)], (t) => (0.02 * (1 - t) + 0.003) * q, 6, 8));
    // eyes: violet slits facing the same way he does
    w.put(ha, glow, ballGeo(0.014 * q, 8), at(x * 0.022 * q, hy + 0.008 * q, czI + 0.05 * q, 0, 0, x * 0.4, 1.6, 0.55, 0.6));
    // limp arms and legs
    const sh = V(x * 0.045 * q, hy - 0.08 * q, czI);
    const hand = V(x * 0.1 * q, hy - 0.16 * q, czI + 0.02 * q);
    w.put(ha, w.ink, tube([sh, V(x * 0.08 * q, hy - 0.11 * q, czI), hand], (t) => (0.016 - 0.006 * t) * q, 6, 6));
    w.ball(ha, w.ink, 0.018 * q, hand.x, hand.y, hand.z, 6);
    const hip = V(x * 0.025 * q, hy - 0.19 * q, czI), foot = V(x * 0.035 * q, hy - 0.3 * q, czI + 0.01 * q);
    w.put(ha, w.ink, tube([hip, V(x * 0.035 * q, hy - 0.25 * q, czI - 0.01 * q), foot], (t) => (0.018 - 0.006 * t) * q, 6, 6));
    w.put(ha, w.ink, tube([foot, V(x * 0.035 * q, hy - 0.305 * q, czI + 0.05 * q)], (t) => (0.016 - 0.01 * t) * q, 6));
    // strings to the hands from the crossbar's ends
    const end = ends[x > 0 ? 3 : 2];
    w.put(ha, w.pewter, tube([end, hand], k(0.006 * u), 4));
  }
  // a grin of violet light, and a long arrow-tipped tail curling out behind
  w.put(ha, glow, ballGeo(0.012 * q, 8), at(0, hy - 0.02 * q, czI + 0.052 * q, 0, 0, 0, 2.6, 0.5, 0.5));
  const tl = [V(0, hy - 0.17 * q, czI - 0.04 * q), V(0.03 * q, hy - 0.24 * q, czI - 0.1 * q), V(0.08 * q, hy - 0.2 * q, czI - 0.15 * q), V(0.1 * q, hy - 0.12 * q, czI - 0.14 * q)];
  w.put(ha, w.ink, tube(tl, (t) => (0.012 - 0.006 * t) * q, 6, 10));
  w.put(ha, w.ink, plate([[0, 0.04], [0.028, -0.01], [0, 0.0], [-0.028, -0.01]].map(([x, y]): Pt => [x * q, y * q]), 0.012 * q, 0.004 * q), at(tl[3].x, tl[3].y + 0.02 * q, tl[3].z, 0, Math.PI / 2, -0.3));
  // strings to the head from the bar's two ends
  w.put(ha, w.pewter, tube([ends[0], V(cx, hy + 0.03 * q, czI - 0.03 * q)], k(0.006 * u), 4));
  w.put(ha, w.pewter, tube([ends[1], V(cx, hy + 0.03 * q, czI + 0.03 * q)], k(0.006 * u), 4));
}

const design: UnitDesign = { proportions: { scale: 2.2, bulk: 0.85, legLength: 1.1, headSize: 1.12 }, build: puppeteer };
export default design;
