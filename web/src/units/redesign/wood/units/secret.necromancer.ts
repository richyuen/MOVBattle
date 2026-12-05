import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, tail, sides, ballGeo, spline, roundRect } from "../shop";

// The grave-porter: a big, stooped undertaker in a long enamel frock coat with a skeleton's ribs inlaid in bone down
// its front. He carries an upright coffin on his back like a pedlar's pack; its lid is pushed ajar and a bony arm
// reaches out of it, waving. In his right fist a heavy grave-digger's spade with a skull on the grip (he digs them up,
// and he hits hard with it); in his left a lantern of green ghost-light swinging on a chain.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const curve = (pts: Vector3[], steps: number) => spline(pts.map((p) => [p.x, p.y, p.z]), steps).map((p) => V(p[0], p[1], p[2]));

const SPADE = { rx: Math.PI - 0.2, ry: 0 };

function porter(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const ghost: Stain = { mat: ctx.mat("wood", new Color3(0.5, 1, 0.55), { roughness: 0.1, emissive: new Color3(0.35, 0.85, 0.35) }), grain: 0 };
  const bone = w.ivory;

  // ---- the frock coat: a deep chest in enamel, ribs and breastbone inlaid in bone ----
  const T = top / u;
  const cd = new Profile([[-0.12, 0.15], [-0.04, 0.15], [0.08, 0.17], [T - 0.08, 0.2], [T - 0.01, 0.17], [T + 0.04, 0.08]], u);
  w.put(b.torso, w.team, turn(cd, 24, 3));
  const rx = 0.18 * u, e = 0.006 * u;
  // breastbone
  w.put(b.torso, bone, stroke(cd, [[0, (T - 0.04) * u], [0, (T - 0.16) * u], [0, (T - 0.26) * u]], (t) => (0.034 - 0.012 * t) * u, e, rx, 6));
  // four pairs of ribs curving round and down from it
  for (let j = 0; j < 4; j++) {
    const y = (T - 0.07 - j * 0.065) * u, sp = (0.13 - j * 0.008) * u;
    for (const x of [-1, 1]) w.put(b.torso, bone, stroke(cd, [[x * 0.02 * u, y], [x * sp * 0.5, y + 0.01 * u], [x * sp, y - 0.02 * u], [x * sp * 1.3, y - 0.06 * u]], leaf(0.026 * u), e, rx, 8));
  }
  // a walnut belt with a brass buckle, a stand-up collar
  w.put(b.torso, w.walnut, coat(cd, k(-0.07 * u), k(-0.03 * u), 0.012 * u, 24, 1));
  w.put(b.torso, w.brass, plate(roundRect(0.07 * u, 0.05 * u, 0.01 * u, 2), 0.02 * u, 0.006 * u), at(0, -0.05 * u, cd.r(-0.05 * u) + 0.016 * u));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.6, 0.075 * u], [0, 0.08 * u], [m.shoulderX * 0.6, 0.075 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.team, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  const col = new Profile([[T - 0.02, 0.1], [T + 0.06, 0.11], [T + 0.12, 0.13]], u);
  w.put(b.torso, w.walnut, coat(col, k((T - 0.02) * u), (a) => (T + 0.12 - 0.08 * Math.max(0, Math.cos(a))) * u, 0, 22, 3));
  // long coat skirts to the knee
  const sk = new Profile([[-0.5, 0.22], [-0.3, 0.2], [-0.1, 0.17], [0.03, 0.155]], u);
  w.put(b.hip, w.team, turn(sk, 22, 2));
  // a ragged walnut hem
  w.put(b.hip, w.walnut, coat(sk, k(-0.5 * u), (a) => (-0.46 + 0.03 * Math.abs(Math.sin(a * 5))) * u, 0.008 * u, 30, 2));

  // ---- the coffin on his back: a walnut box, enamel lid pushed ajar, a bony arm reaching out ----
  const ch = 0.95 * u, cw = 0.22 * u;
  const cof: Pt[] = [[-cw * 0.6, 0], [cw * 0.6, 0], [cw, ch * 0.72], [cw * 0.75, ch], [-cw * 0.75, ch], [-cw, ch * 0.72]];
  const CM = at(0, -0.22 * u, -0.25 * u, -0.1);
  w.put(b.torso, w.walnut, plate(cof, 0.14 * u, 0.02 * u), CM);
  // the lid, slid down and skewed so the top gapes
  const LM = at(0.04 * u, -0.1 * u, -0.08 * u, 0, 0, -0.08).multiply(CM);
  w.put(b.torso, w.team, plate(cof.map(([x, y]): Pt => [x * 0.98, y * 0.86]), 0.03 * u, 0.01 * u), at(0, 0, -0.07 * u).multiply(LM));
  // crossed bones nailed on the lid, brass corner studs
  for (const x of [-1, 1]) {
    const BM = at(0, 0.48 * u, -0.095 * u, 0, 0, x * 0.7).multiply(LM);
    w.put(b.torso, bone, tube([V(0, -0.15 * u, 0), V(0, 0.15 * u, 0)], k(0.016 * u), 6), BM);
    for (const y of [-1, 1]) for (const s of [-1, 1]) w.put(b.torso, bone, ballGeo(0.024 * u, 6), at(s * 0.018 * u, y * 0.16 * u, 0).multiply(BM));
  }
  for (const [x, y] of [[-0.55, 0.06], [0.55, 0.06], [-0.7, 0.8], [0.7, 0.8]]) w.put(b.torso, w.brass, ballGeo(0.016 * u, 6), at(x * cw, y * ch, -0.09 * u).multiply(LM));
  // brass shoulder straps
  for (const x of [-1, 1]) w.put(b.torso, w.leather, tube([V(x * 0.08 * u, T * u + 0.03 * u, -0.17 * u), V(x * 0.1 * u, T * u + 0.06 * u, 0.0), V(x * 0.09 * u, (T - 0.05) * u, 0.16 * u)], k(0.018 * u), 5, 6));
  // the arm: up out of the gap at the top, the elbow cocked, the bony hand spread wide
  const a0 = V(0.07 * u, ch * 0.86, 0), a1 = V(0.2 * u, ch * 1.12, -0.02 * u), a2 = V(0.16 * u, ch * 1.38, 0.02 * u);
  w.put(b.torso, bone, tube([a0, a1], k(0.027 * u), 6), CM);
  w.put(b.torso, bone, tube([a1, a2], k(0.023 * u), 6), CM);
  w.put(b.torso, bone, ballGeo(0.042 * u, 8), Matrix.Translation(a1.x, a1.y, a1.z).multiply(CM));
  w.put(b.torso, bone, ballGeo(0.052 * u, 8), at(a2.x, a2.y + 0.02 * u, a2.z, 0, 0, 0, 1, 0.8, 0.6).multiply(CM));
  for (let j = 0; j < 5; j++) {
    const ang = (-0.9 + j * 0.45), len = (j === 0 ? 0.09 : 0.13) * u;
    const p0 = V(a2.x + Math.sin(ang) * 0.02 * u, a2.y + 0.03 * u, a2.z), p1 = p0.add(V(Math.sin(ang) * len, Math.cos(ang) * len, 0));
    w.put(b.torso, bone, tube([p0, p0.add(p1.subtract(p0).scale(0.55)), p1.add(V(0, 0, 0.015 * u))], (t) => (0.016 - 0.005 * t) * u, 4, 3), CM);
  }
  // a little skull peering out of the gap beside the arm
  const sk0 = V(-0.07 * u, ch * 0.94, -0.03 * u);
  const skull = new Profile([[-0.06, 0.035], [-0.03, 0.05], [0.0, 0.065], [0.04, 0.07], [0.08, 0.055], [0.11, 0]], u);
  const SKM = at(sk0.x, sk0.y, sk0.z, 0, Math.PI).multiply(CM);
  w.put(b.torso, bone, turn(skull, 12, 2), SKM);
  for (const x of [-1, 1]) w.put(b.torso, w.ink, blob(skull, x * 0.025 * u, 0.02 * u, 0.017 * u, 0.017 * u, 0.003 * u, 0.065 * u), SKM);

  // ---- limbs: heavy maple, walnut joints, enamel sleeves with ivory bone-stripe cuffs, big walnut boots ----
  for (const s of lr) {
    const ua = w.limb(s.sh, m.upperArm, 0.06 * u, 0.05 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.sh, w.team, coat(ua, k(-m.upperArm * 0.95), k(-0.02 * u), 0.014 * u, 14, 3));
    const fa = w.limb(s.el, m.foreArm, 0.052 * u, 0.046 * u, w.maple, w.walnut, 0.058 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.7), k(-0.03 * u), 0.012 * u, 14, 3));
    w.put(s.el, bone, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.7), 0.018 * u, 14, 1));
    w.fist(s.ha, 0.068 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.07 * u, 0.06 * u, w.walnut, w.walnut, 0.08 * u);
    const bt = w.limb(s.kn, m.shin - 0.05 * u, 0.064 * u, 0.058 * u, w.walnut, w.walnut, 0.066 * u);
    w.put(s.kn, w.brass, coat(bt, k(-0.1 * u), k(-0.075 * u), 0.01 * u, 12, 1));
    w.clog(s.kn, 0.085 * u, 0.17 * u, 0.09 * u, w.walnut, w.walnut);
  }

  // ---- the spade, right fist: long walnut shaft, an ivory skull for a grip, a broad pewter blade ----
  const RH = lr[1].ha;
  const S = held(0, 0, 0).multiply(Matrix.RotationX(SPADE.rx)).multiply(Matrix.RotationY(SPADE.ry));
  const shaft = new Profile([[-0.28, 0.03], [0.0, 0.03], [0.6, 0.028], [0.7, 0.036], [0.74, 0.03]], u);
  w.put(RH, w.walnut, turn(shaft, 10, 2), S);
  const sg = new Profile([[-0.42, 0.0], [-0.39, 0.05], [-0.34, 0.075], [-0.29, 0.07], [-0.26, 0.05], [-0.25, 0.03]], u);
  w.put(RH, bone, turn(sg, 12, 2), S);
  for (const x of [-1, 1]) w.put(RH, w.ink, blob(sg, x * 0.03 * u, -0.34 * u, 0.018 * u, 0.018 * u, 0.003 * u, 0.075 * u), at(0, 0, 0).multiply(S));
  const blade: Pt[] = [[-0.12, 0], [0.12, 0], [0.13, 0.18], [0.1, 0.27], [0, 0.31], [-0.1, 0.27], [-0.13, 0.18]].map(([x, y]) => [x * u, y * u]);
  w.put(RH, w.pewter, plate(blade, 0.025 * u, 0.008 * u), at(0, 0.72 * u, 0).multiply(S));
  w.put(RH, w.brass, coat(shaft, k(0.66 * u), k(0.74 * u), 0.012 * u, 10, 1), S);

  // ---- the lantern, left fist: a short chain down to a brass cage round a green ghost-flame ----
  const LH = lr[0].ha;
  const ly = -0.24 * u;
  w.put(LH, w.brass, tube([V(0, -0.04 * u, 0.02 * u), V(0, ly + 0.11 * u, 0.02 * u)], k(0.01 * u), 5));
  w.put(LH, w.brass, tube(curve([V(-0.04 * u, ly + 0.09 * u, 0.02 * u), V(0, ly + 0.13 * u, 0.02 * u), V(0.04 * u, ly + 0.09 * u, 0.02 * u)], 6), k(0.009 * u), 5));
  const lan = new Profile([[-0.09, 0.0], [-0.085, 0.05], [-0.07, 0.06], [0.0, 0.07], [0.06, 0.055], [0.08, 0.04], [0.1, 0.0]], u);
  w.put(LH, ghost, turn(lan, 12, 2), at(0, ly, 0.02 * u));
  w.put(LH, w.brass, coat(lan, k(-0.09 * u), k(-0.06 * u), 0.008 * u, 12, 1), at(0, ly, 0.02 * u));
  w.put(LH, w.brass, coat(lan, k(0.05 * u), k(0.09 * u), 0.008 * u, 12, 1), at(0, ly, 0.02 * u));
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * Math.PI * 2 + Math.PI / 4;
    w.put(LH, w.brass, tube([V(Math.sin(a) * 0.07 * u, ly - 0.07 * u, Math.cos(a) * 0.07 * u + 0.02 * u), V(Math.sin(a) * 0.075 * u, ly + 0.06 * u, Math.cos(a) * 0.075 * u + 0.02 * u)], k(0.007 * u), 4));
  }

  // ---- head: a long gaunt skull-like face, deep walnut sockets with slit eyes, a lank-free bald dome ----
  const hu = u * 1.05;
  const head = new Profile([[-0.06, 0.05], [-0.02, 0.09], [0.04, 0.11], [0.14, 0.135], [0.24, 0.13], [0.3, 0.08], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const hx = 0.135 * hu, he = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.walnut, blob(head, x * 0.05 * hu, 0.14 * hu, 0.04 * hu, 0.03 * hu, he * 0.6, hx, 0.15, x + 2));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.14], [x * 0.05, 0.135], [x * 0.075, 0.142]]), leaf(0.012 * hu), he * 1.3, hx, 6));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.015, 0.165], [x * 0.05, 0.185], [x * 0.09, 0.19]]), tail(0.016 * hu), he, hx, 6));
    // hollow cheeks
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.08, 0.1], [x * 0.065, 0.05]]), leaf(0.014 * hu), he * 0.6, hx, 4));
  }
  // a thin hooked nose, a grim mouth, a pointed beard of ink
  w.put(b.neck, w.maple, turn(new Profile([[0, 0.024], [0.04, 0.016], [0.07, 0]], hu), 8, 2), at(0, 0.115 * hu, 0.125 * hu, 1.9));
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.07], [0, 0.065], [0.035, 0.07]]), leaf(0.01 * hu), he, hx, 5));
  w.put(b.neck, w.ink, tube([V(0, 0.04 * hu, 0.095 * hu), V(0, -0.03 * hu, 0.12 * hu), V(0, -0.09 * hu, 0.13 * hu)], (t) => (0.035 - 0.03 * t) * hu, 6, 4));
  // a deep enamel cowl over the crown and down the back, its edge framing the face
  const cowl = new Profile([[-0.12, 0.12], [-0.04, 0.12], [0.06, 0.135], [0.16, 0.16], [0.26, 0.15], [0.34, 0.09], [0.38, 0]], hu);
  const open = (a: number) => Math.max(0, Math.cos(a) - 0.25) / 0.75;
  w.put(b.neck, w.team, coat(cowl, (a) => (-0.12 + 0.33 * Math.pow(open(a), 0.6)) * hu, k(0.38 * hu), 0, 32, 6));
  w.put(b.neck, w.walnut, coat(cowl, (a) => (-0.12 + 0.33 * Math.pow(open(a), 0.6) - 0.004) * hu, (a) => (-0.12 + 0.33 * Math.pow(open(a), 0.6) + 0.025) * hu, 0.008 * hu, 32, 1));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.08, bulk: 1.2, headSize: 1.0, armLength: 1.1 }, build: porter };
export default design;
