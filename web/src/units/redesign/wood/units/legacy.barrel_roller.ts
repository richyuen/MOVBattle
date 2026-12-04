import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The barrel roller: a lanky cellarman who rides to war on his own keg like a circus log-roller, arms out for balance.
// The keg under his clogs is a show piece: team enamel between brass hoops, an ivory zig-zag round its belly, a brass
// tap. Two spare kegs ride in a frame on his back and a little keg sits on his head for a hat: everything he owns is
// a barrel, and every one of them is going to be sent rolling. Tall and spindly on top of it all: one shove and he is off.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The game's own barrel node under his feet (it lies along its local Y and rolls); falls back to the root */
function kegFrame(ctx: DesignContext): { node: TransformNode; M: Matrix } {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "barrelBody");
  if (!node) return { node: ctx.body.root, M: at(0, 0.23, 0, 0, 0, Math.PI / 2) };
  const g = 1 / (node.scaling.y || 1);
  return { node, M: Matrix.Scaling(g, g, g) };
}

/** A keg lying along +Y, centred, half length h, belly radius r */
function keg(w: Workshop, node: TransformNode, M: Matrix, h: number, r: number, fine: boolean): Profile {
  const sg = fine ? 22 : 12;
  const f = new Profile([[-h, r * 0.8], [-h * 0.8, r * 0.88], [0, r], [h * 0.8, r * 0.88], [h, r * 0.8]]);
  w.put(node, w.oak, turn(f, sg, fine ? 3 : 2), M);
  // enamel between the hoops, with wavy dipped edges
  w.put(node, w.team, coat(f, (a) => (-h * 0.66 + h * 0.04 * Math.sin(a * 3)), (a) => (h * 0.66 + h * 0.04 * Math.sin(a * 4 + 1)), r * 0.03, sg + 2, fine ? 6 : 2), M);
  // brass hoops
  for (const y of fine ? [-0.84, -0.7, 0.7, 0.84] : [-0.78, 0.78]) w.put(node, w.brass, coat(f, k(h * (y - 0.05)), k(h * (y + 0.05)), r * 0.06, sg, 1), M);
  // walnut heads with an ivory ring
  for (const s of [-1, 1]) {
    w.put(node, w.walnut, turn(new Profile([[0, r * 0.78], [h * 0.03, r * 0.74], [h * 0.05, 0]]), sg, 1), at(0, s * h, 0, s < 0 ? Math.PI : 0).multiply(M));
    if (fine) w.put(node, w.ivory, turn(new Profile([[h * 0.04, r * 0.5], [h * 0.055, r * 0.5], [h * 0.06, r * 0.38], [h * 0.045, r * 0.38]]), sg, 1), at(0, s * h, 0, s < 0 ? Math.PI : 0).multiply(M));
  }
  return f;
}

function barrelRoller(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the show keg under his feet
  const { node: kn, M: KM } = kegFrame(ctx);
  const KH = 0.27 * u, KR = 0.235 * u;
  const kf = keg(w, kn, KM, KH, KR, true);
  // an ivory zig-zag round the belly, circus style
  const tri = (a: number) => Math.abs(((a * 8) / Math.PI) % 2 - 1) * 2 - 1;
  w.put(kn, w.ivory, coat(kf, (a) => (-0.06 + 0.09 * tri(a)) * KH, (a) => (0.06 + 0.09 * tri(a)) * KH, KR * 0.045, 64, 1), KM);
  // the brass tap on the keg's belly and a bung on the far side
  const tapM = at(0, 0, 0, Math.PI / 2).multiply(Matrix.Translation(0, -0.33 * KH, 0)).multiply(KM);
  w.put(kn, w.brass, turn(new Profile([[KR * 0.9, 0.03 * u], [KR + 0.03 * u, 0.03 * u], [KR + 0.04 * u, 0.02 * u], [KR + 0.1 * u, 0.018 * u], [KR + 0.11 * u, 0]]), 10, 1), tapM);
  w.put(kn, w.brass, tube([V(0, KR + 0.08 * u, 0), V(0, KR + 0.08 * u, -0.05 * u)], k(0.012 * u), 6), tapM);
  w.put(kn, w.brass, turn(new Profile([[KR * 0.95, 0.028 * u], [KR + 0.02 * u, 0.028 * u], [KR + 0.025 * u, 0]]), 10, 1), at(0, 0, 0, -Math.PI / 2).multiply(Matrix.Translation(0, 0.33 * KH, 0)).multiply(KM));

  // ---- a long thin peg of a body: a team waistcoat over an ivory shirt, a leather apron hanging down the front
  const bod = new Profile([[-0.12 * u, 0.1 * u], [-0.06 * u, 0.11 * u], [0.08 * u, 0.1 * u], [0.24 * u, 0.112 * u], [top - 0.03 * u, 0.12 * u], [top + 0.03 * u, 0.085 * u], [top + 0.07 * u, 0.04 * u]]);
  w.put(b.torso, w.ivory, turn(bod, 20, 3));
  // the waistcoat: enamel all round but open in a V down the front
  w.put(b.torso, w.team, coat(bod, (a) => (-0.09 + 0.008 * Math.sin(a * 5)) * u, (a) => { const c = Math.cos(a); return c > 0.6 ? (0.06 + (1 - c) * 0.6) * u : top + 0.045 * u; }, 0.012 * u, 30, 8));
  // brass buttons down the waistcoat's edges
  for (const y of [0.03, 0.1]) for (const x of [-1, 1]) w.ball(b.torso, w.brass, 0.014 * u, x * 0.05 * u, y * u, bod.r(y * u) + 0.012 * u, 6);
  // rolled-up sleeves of the shirt and a walnut bow tie
  w.put(b.torso, w.walnut, ballGeo(0.025 * u, 8), at(0, top + 0.035 * u, 0.075 * u));
  for (const x of [-1, 1]) w.put(b.torso, w.walnut, turn(new Profile([[0, 0.012 * u], [0.04 * u, 0.026 * u], [0.05 * u, 0]]), 8, 1), at(x * 0.012 * u, top + 0.035 * u, 0.072 * u, 0, 0, -x * Math.PI / 2));
  // the leather apron with a brass tap-wrench in its pocket
  const apron: Pt[] = [[-0.08, 0.02], [0.08, 0.02], [0.095, -0.22], [0.06, -0.26], [-0.06, -0.26], [-0.095, -0.22]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(b.torso, w.leather, plate(apron, 0.016 * u, 0.006 * u, (x) => -(x * x * 4) / u), at(0, -0.02 * u, bod.r(-0.03 * u) + 0.01 * u, 0.05));
  w.put(b.torso, w.brass, tube([V(0.03 * u, -0.08 * u, 0.135 * u), V(0.05 * u, 0.0, 0.13 * u)], k(0.008 * u), 5));
  w.put(b.torso, w.brass, ballGeo(0.016 * u, 6), at(0.05 * u, 0.0, 0.13 * u));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.11, 0], [-0.07, 0.1], [0.02, 0.112], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.045 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- two spare kegs in a walnut frame on his back
  const bz = -bod.r(0.2 * u) - 0.09 * u;
  for (const y of [0.08, 0.25]) keg(w, b.torso, at(0, y * u, bz, 0, 0, Math.PI / 2), 0.11 * u, 0.08 * u, false);
  for (const x of [-1, 1]) {
    w.put(b.torso, w.walnut, tube([V(x * 0.125 * u, -0.04 * u, bz), V(x * 0.125 * u, 0.36 * u, bz)], k(0.014 * u), 6));
    // the straps over the shoulders
    w.put(b.torso, w.leather, tube([V(x * 0.08 * u, 0.33 * u, bz + 0.05 * u), V(x * 0.09 * u, top + 0.06 * u, -0.05 * u), V(x * 0.09 * u, top + 0.06 * u, 0.05 * u), V(x * 0.075 * u, top - 0.1 * u, bod.r(top - 0.1 * u) + 0.012 * u)], k(0.014 * u), 6, 10));
  }
  w.put(b.torso, w.walnut, tube([V(-0.13 * u, -0.04 * u, bz), V(0.13 * u, -0.04 * u, bz)], k(0.014 * u), 6));
  w.put(b.torso, w.walnut, tube([V(0, -0.04 * u, bz), V(0, -0.04 * u, bz + 0.07 * u)], k(0.014 * u), 6));

  for (const s of lr) {
    // long thin arms in rolled ivory sleeves, out for balance
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    const sl = new Profile([[-m.upperArm * 0.7, 0.05 * u], [-m.upperArm * 0.6, 0.056 * u], [-0.02 * u, 0.058 * u], [0.04 * u, 0.03 * u]]);
    w.put(s.sh, w.ivory, turn(sl, 14, 2));
    w.put(s.sh, w.team, coat(sl, k(-m.upperArm * 0.1), k(0.03 * u), 0.004 * u, 14, 1));
    w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    // stilt-thin legs in walnut breeches and striped stockings, clogs planted on the keg
    const th = w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.walnut, w.walnut, 0.058 * u);
    w.put(s.hp, w.brass, coat(th, k(-m.thigh * 0.9), k(-m.thigh * 0.84), 0.012 * u, 12, 1));
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.04 * u, 0.034 * u, w.ivory, w.walnut, 0.046 * u);
    for (const y of [0.25, 0.45, 0.65]) w.put(s.kn, w.team, coat(sh, k(-m.shin * (y + 0.06)), k(-m.shin * y), 0.006 * u, 12, 1));
    w.clog(s.kn, 0.06 * u, 0.15 * u, 0.065 * u, w.walnut, w.ink);
  }

  // ---- head: a long bean with a huge walnut handlebar moustache, cheerful slits, rosy cheeks, a keg for a hat
  const hu = u * 1.05, N = b.neck;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.09], [0.06, 0.13], [0.17, 0.138], [0.26, 0.12], [0.31, 0.06], [0.325, 0]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.135 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(head, F([[x * 0.025, 0.16], [x * 0.055, 0.172], [x * 0.085, 0.162]]), leaf(0.016 * hu), e, rx, 8));
    w.put(N, w.ink, stroke(head, F([[x * 0.02, 0.2], [x * 0.06, 0.212], [x * 0.095, 0.205]]), leaf(0.018 * hu), e, rx, 8));
    w.put(N, w.rouge, blob(head, x * 0.09 * hu, 0.115 * hu, 0.024 * hu, 0.018 * hu, e * 0.7, rx));
  }
  // a big round nose
  w.ball(N, w.rouge, 0.032 * hu, 0, 0.13 * hu, head.r(0.13 * hu) + 0.01 * hu, 8);
  // the handlebar moustache, curling up at the ends
  const mz = head.r(0.1 * hu) + 0.012 * hu;
  for (const x of [-1, 1]) {
    w.put(N, w.walnut, tube([V(0, 0.105 * hu, mz), V(x * 0.06 * hu, 0.095 * hu, mz - 0.012 * hu), V(x * 0.12 * hu, 0.105 * hu, mz - 0.06 * hu), V(x * 0.14 * hu, 0.14 * hu, mz - 0.075 * hu), V(x * 0.12 * hu, 0.16 * hu, mz - 0.07 * hu)], tail(0.035 * hu), 8, 12));
  }
  w.put(N, w.ink, stroke(head, F([[-0.03, 0.065], [0, 0.058], [0.03, 0.065]]), leaf(0.012 * hu), e, rx, 6));
  // short walnut hair round the back
  w.put(N, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.27 : 0.12 + 0.02 * Math.sin(a * 9)) * hu, k(0.3 * hu), e, 30, 4));
  // the keg hat, upright and tipped back a little, with a brass tap at the front
  const hatM = at(0, 0.32 * hu, -0.015 * hu, -0.15);
  keg(w, N, at(0, 0.08 * hu, 0).multiply(hatM), 0.085 * hu, 0.105 * hu, true);
  w.put(N, w.walnut, turn(new Profile([[0, 0.16 * hu], [0.012 * hu, 0.168 * hu], [0.024 * hu, 0.16 * hu], [0.026 * hu, 0]]), 20, 1), hatM);
  w.put(N, w.brass, turn(new Profile([[0, 0.012 * hu], [0.06 * hu, 0.01 * hu], [0.065 * hu, 0]]), 8, 1), at(0, 0.06 * hu, 0.1 * hu, Math.PI / 2).multiply(hatM));

  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.85, legLength: 1.05, torsoLength: 1.05 }, build: barrelRoller };
export default design;
