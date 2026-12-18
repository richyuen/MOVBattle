import { Color3, Matrix, Vector3, TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The thunder drummer: a big storm-smith whose whole chest is a war drum. Team enamel shell, ivory hoops, and the brass
// rope that laces it zigzags round the drum as a ring of lightning. A ram-horned iron cap, a fierce auburn beard in two
// brass-tied plaits, a long-hafted thunder hammer with a glowing bolt let into its head, and slung on his back a quiver
// of spare lightning bolts sticking up over his shoulder, ready to throw.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A lightning bolt seen face on, pointing down, about 1 tall */
const BOLT: Pt[] = [[0.0, 0.5], [0.24, 0.5], [0.08, 0.12], [0.24, 0.12], [-0.16, -0.5], [-0.02, -0.04], [-0.2, -0.04]];

function thor(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY, sw = m.shoulderX;
  const spark: Stain = { mat: ctx.mat("wood", new Color3(1, 0.78, 0.12), { roughness: 0.25, emissive: new Color3(0.28, 0.2, 0.02) }), grain: 0 };
  const auburn: Stain = { mat: ctx.mat("wood", new Color3(0.62, 0.17, 0.05), { roughness: 0.45, emissive: new Color3(0.06, 0.012, 0) }), grain: 0.3 };
  const bolt = (s: number): Pt[] => BOLT.map(([x, y]): Pt => [x * s, y * s]);

  // ---- the drum chest
  const d0 = -0.1 * u, d1 = top + 0.02 * u, R = 0.3 * u;
  const drum = new Profile([[d0, R * 0.9], [d0 + 0.02 * u, R], [(d0 + d1) / 2, R * 1.04], [d1 - 0.02 * u, R], [d1, R * 0.9]]);
  w.put(b.torso, w.team, turn(drum, 22, 2));
  // ivory hoops top and bottom, the drumhead showing at the top round the neck
  for (const [y0, y1] of [[d0 - 0.005 * u, d0 + 0.06 * u], [d1 - 0.06 * u, d1 + 0.005 * u]]) w.put(b.torso, w.ivory, coat(drum, k(y0), k(y1), 0.022 * u, 22, 1));
  w.put(b.torso, w.ivory, turn(new Profile([[d1 - 0.01 * u, R * 0.92], [d1 + 0.012 * u, R * 0.9], [d1 + 0.02 * u, 0]]), 22, 1));
  // the lacing: a brass rope zigzag, hoop to hoop, all the way round
  const n = 9, ya = d0 + 0.07 * u, yb = d1 - 0.07 * u;
  const lace: Vector3[] = [];
  for (let j = 0; j <= n * 2; j++) {
    const a = (j / (n * 2)) * Math.PI * 2, y = j % 2 ? yb : ya, r = drum.r(y) + 0.03 * u;
    lace.push(V(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  w.put(b.torso, w.brass, tube(lace, k(0.018 * u), 6));
  for (let j = 0; j < n * 2; j++) {
    const a = (j / (n * 2)) * Math.PI * 2, y = j % 2 ? yb : ya, r = drum.r(y) + 0.03 * u;
    if (j % 2 === 0) w.ball(b.torso, w.brass, 0.026 * u, Math.sin(a) * r, y, Math.cos(a) * r, 5);
  }
  // paint chips
  w.put(b.torso, w.maple, blob(drum, 0.14 * u, 0.06 * u, 0.04 * u, 0.026 * u, 0.012 * u, R, 0.25, 3));
  w.put(b.torso, w.maple, blob(drum, -0.5 * u, 0.3 * u, 0.026 * u, 0.034 * u, 0.012 * u, R, 0.25, 5));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.16, 0], [-0.11, 0.17], [0, 0.22], [0.04, 0.2]], u), 14, 2));
  const yoke = new Profile([[-sw, 0.07 * u], [-sw * 0.6, 0.08 * u], [0, 0.07 * u], [sw * 0.6, 0.08 * u], [sw, 0.07 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, top - 0.03 * u, 0, 0, 0, Math.PI / 2));

  // ---- the quiver of bolts slung on his back, across from his right hip to over his left shoulder
  const lsx = sides(ctx)[0].sx;
  const qTilt = -lsx * 0.42;
  const qz = -R - 0.1 * u;
  const QM = at(0, 0.15 * u, qz, 0.1, 0, qTilt);
  const quiver = new Profile([[-0.3, 0.07], [-0.27, 0.09], [0.25, 0.1], [0.3, 0.12], [0.33, 0.11]], u);
  w.put(b.torso, w.team, turn(quiver, 12, 2), QM);
  w.put(b.torso, w.brass, coat(quiver, k(0.27 * u), k(0.33 * u), 0.01 * u, 14, 1), QM);
  w.put(b.torso, w.brass, coat(quiver, k(-0.29 * u), k(-0.25 * u), 0.01 * u, 14, 1), QM);
  for (const [x, rz, s] of [[-0.04, 0.18, 0.62], [0.035, -0.12, 0.7], [0.0, 0.02, 0.8]] as const) {
    w.put(b.torso, spark, plate(bolt(s * u), 0.05 * u, 0.016 * u), at(x * u, 0.3 * u + s * 0.38 * u, 0, 0, 0, rz).multiply(QM));
  }
  // the sling: a leather strap over the shoulder and under the other arm
  const st: Vector3[] = [];
  for (let j = 0; j <= 20; j++) {
    const a = (j / 20) * Math.PI * 2, y = 0.22 * u + Math.sin(a + Math.PI / 2) * 0.0 + -lsx * Math.sin(a) * 0.17 * u;
    const r = drum.r(Math.min(d1, Math.max(d0, y))) + 0.045 * u;
    st.push(V(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  w.put(b.torso, w.leather, tube(st, k(0.02 * u), 5));
  w.put(b.torso, w.leather, tube(line2(V(0, 0.15 * u, -R), V(0, 0.15 * u, qz)), k(0.04 * u), 8));

  // ---- limbs: big bare maple arms, brass bracers, iron-shod shins
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.085 * u, 0.07 * u, w.maple, w.walnut, 0.1 * u);
    // a turned enamel shoulder boss with a brass stud
    const cap = new Profile([[-0.07, 0.13], [-0.04, 0.14], [0.02, 0.12], [0.07, 0.06], [0.085, 0]], u);
    w.put(s.sh, w.team, turn(cap, 16, 2), at(s.sx * 0.02 * u, 0, 0, 0, 0, -s.sx * 0.45));
    w.ball(s.sh, w.brass, 0.03 * u, s.sx * 0.06 * u, 0.07 * u, 0, 8);
    const fa = w.limb(s.el, m.foreArm, 0.075 * u, 0.068 * u, w.maple, w.walnut, 0.078 * u);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.45), 0.016 * u, 16, 3));
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.72), k(-m.foreArm * 0.62), 0.024 * u, 16, 1));
    w.fist(s.ha, 0.085 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.1 * u, 0.085 * u, w.oak, w.walnut, 0.11 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.085 * u, 0.075 * u, w.maple, w.walnut, 0.088 * u);
    w.put(s.kn, w.pewter, coat(sh, k(-m.shin * 0.82), k(-m.shin * 0.4), 0.012 * u, 14, 3));
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.1 * u, w.walnut, w.ink);
  }

  // ---- head: a wide scowl, a great auburn beard in two plaits, a ram-horned iron cap
  const hu = u * 1.1;
  const head = new Profile([[-0.05, 0.05], [-0.01, 0.12], [0.07, 0.17], [0.16, 0.175], [0.25, 0.15], [0.31, 0.08], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 2));
  const rx = 0.175 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, auburn, stroke(head, F([[x * 0.015, 0.19], [x * 0.06, 0.205], [x * 0.115, 0.225]]), tail(0.045 * hu), e * 1.8, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.032, 0.172], [x * 0.062, 0.175], [x * 0.094, 0.182]]), leaf(0.016 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.125 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.135 * hu, 0.026 * hu, 0.03 * hu, e * 1.8, rx));
  // the beard: a wide spade, parted into two plaits that hang down over the drum, brass-tied
  const beard = new Profile([[-0.2, 0], [-0.16, 0.09], [-0.08, 0.15], [0.02, 0.18], [0.1, 0.17], [0.15, 0.1]], hu);
  const beardM = at(0, 0.0, 0.11 * hu, -0.3, 0, 0, 1.3, 1, 0.6);
  w.put(b.neck, auburn, turn(beard, 16, 2), beardM);
  for (const x of [-1, 1]) {
    // moustache sweeping out over the beard
    w.put(b.neck, auburn, stroke(head, F([[x * 0.0, 0.1], [x * 0.06, 0.105], [x * 0.12, 0.075], [x * 0.15, 0.04]]), tail(0.055 * hu), e * 2.6, rx, 12));
    const p0 = V(x * 0.08 * hu, -0.1 * hu, 0.2 * hu), p1 = V(x * 0.1 * hu, -0.4 * hu, 0.3 * hu);
    for (let j = 0; j < 5; j++) {
      const t = j / 4, p = p0.scale(1 - t).add(p1.scale(t));
      w.put(b.neck, auburn, ballGeo((0.052 - j * 0.005) * hu, 7), at(p.x, p.y, p.z, 0, 0, 0, 1, 1.35, 1));
    }
    w.ball(b.neck, w.brass, 0.034 * hu, p1.x, p1.y - 0.045 * hu, p1.z, 8);
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.065], [0, 0.058], [0.03, 0.065]]), leaf(0.016 * hu), e * 3, rx, 6));
  // the cap: a pewter bowl, a brass rim and knob, two ivory ram's horns curled tight round the ears
  const capP = new Profile([[0, 0.205], [0.03, 0.2], [0.09, 0.17], [0.14, 0.11], [0.17, 0.04], [0.18, 0]], hu);
  const capM = at(0, 0.19 * hu, -0.01 * hu, -0.08);
  w.put(b.neck, w.pewter, turn(capP, 16, 2), capM);
  w.put(b.neck, w.brass, coat(capP, k(-0.005 * hu), k(0.03 * hu), 0.012 * hu, 16, 1), capM);
  w.put(b.neck, w.brass, turn(new Profile([[0.17, 0.03], [0.2, 0.045], [0.23, 0.03], [0.25, 0]], hu), 10, 2), capM);
  for (const x of [-1, 1]) {
    const horn: Vector3[] = [];
    for (let j = 0; j <= 12; j++) {
      const t = j / 12, a = t * Math.PI * 1.75, r = (0.14 - t * 0.08) * hu;
      horn.push(V(x * (0.15 + t * 0.07) * hu, 0.24 * hu + Math.cos(a) * r - 0.03 * hu, -0.02 * hu - Math.sin(a) * r));
    }
    horn.unshift(V(x * 0.12 * hu, 0.33 * hu, -0.02 * hu));
    w.put(b.neck, w.ivory, tube(horn, (t) => (0.06 - t * 0.04) * hu, 8, 12));
  }

  // ---- right hand: the thunder hammer, long-hafted, a turned head bound in brass with a glowing bolt let into each cheek
  // on its own node, so the battle can hide it while it is thrown (simulationSystem THOR_HAMMER)
  const hammer = new TransformNode("thorHammer", ctx.scene);
  hammer.parent = b.rightHand;
  const H = held(0, 0).multiply(Matrix.RotationX(0.5));
  const haft = new Profile([[-0.24, 0], [-0.22, 0.05], [-0.18, 0.055], [-0.15, 0.036], [0.6, 0.034], [0.72, 0.04]], u);
  w.put(hammer, w.oak, turn(haft, 12, 2), H);
  w.put(hammer, w.leather, coat(haft, k(-0.12 * u), k(0.14 * u), 0.008 * u, 12, 3), H);
  w.put(hammer, w.brass, turn(new Profile([[-0.26, 0], [-0.24, 0.06], [-0.21, 0.05]], u), 12, 1), H);
  const hd = new Profile([[-0.24, 0.1], [-0.23, 0.13], [-0.19, 0.135], [-0.16, 0.12], [0.16, 0.12], [0.19, 0.135], [0.23, 0.13], [0.24, 0.1]], u);
  const hdM = at(0, 0.72 * u + 0.1 * u, 0, 0, 0, Math.PI / 2).multiply(H);
  w.put(hammer, w.walnut, turn(hd, 14, 2), hdM);
  for (const y of [-0.17, 0.17]) w.put(hammer, w.brass, coat(hd, k((y - 0.035) * u), k((y + 0.035) * u), 0.012 * u, 14, 1), hdM);
  w.put(hammer, w.team, coat(hd, k(-0.12 * u), k(0.12 * u), 0.008 * u, 14, 2), hdM);
  for (const z of [1, -1]) w.put(hammer, spark, plate(bolt(0.22 * u), 0.03 * u, 0.01 * u), at(0, 0, z * 0.125 * u, 0, 0, Math.PI / 2).multiply(hdM));
  // and a spark crackling off the striking face
  w.put(hammer, spark, turn(new Profile([[0.24, 0.07], [0.26, 0.1], [0.3, 0.06], [0.33, 0]], u), 10, 2), hdM);
  w.finish();
}

const line2 = (a: Vector3, c: Vector3): Vector3[] => [a, c];

const design: UnitDesign = { proportions: { scale: 1.35, bulk: 1.3, headSize: 1.15 }, build: thor };
export default design;
