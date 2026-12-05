import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides, spline } from "../shop";

// The hornet: a wasp-waisted little sniper in a striped enamel jacket, a striped sting of a bustle behind him and two
// glassy wings on his back. At his cheek rides his crossbow, whose magazine is a turned straw-skep hive bristling with
// brass-headed bolts: the swarm, ready to go out six at a time.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** how far the bow sits out to the shooting side of the old mount (which crossed the face) */
const OX = 0.12;
/** the whole crossbow, scaled up so it reads at 15 m */
const BIG = 1.2;

function hornet(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const R = lr[1];

  // ---- thorax: a round chest over a pinched waist, banded team / ink
  const ch = new Profile([[-0.11 * u, 0.06 * u], [-0.06 * u, 0.075 * u], [0.02 * u, 0.06 * u], [0.1 * u, 0.12 * u], [top * 0.72, 0.16 * u], [top - 0.02 * u, 0.14 * u], [top + 0.04 * u, 0.09 * u], [top + 0.08 * u, 0.045 * u]]);
  w.put(b.torso, w.ink, turn(ch, 22, 3));
  w.put(b.torso, w.team, coat(ch, (a) => (0.07 + 0.008 * Math.sin(a * 5)) * u, (a) => top - 0.0 * u + 0.008 * u * Math.sin(a * 3 + 1), 0.01 * u, 26, 7));
  // an ink band round the chest, the hornet's stripe
  w.put(b.torso, w.ink, coat(ch, (a) => (0.2 + 0.006 * Math.sin(a * 4)) * u, (a) => (0.25 + 0.006 * Math.sin(a * 4 + 2)) * u, 0.016 * u, 26, 2));
  // brass buttons down the front
  for (const y of [0.13, 0.3]) w.ball(b.torso, w.brass, 0.02 * u, 0, y * u, ch.r(y * u) + 0.012 * u, 8);
  const yoke = new Profile([[-m.shoulderX, 0.035 * u], [-m.shoulderX * 0.6, 0.045 * u], [0, 0.04 * u], [m.shoulderX * 0.6, 0.045 * u], [m.shoulderX, 0.035 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.09, 0], [-0.05, 0.085], [0.02, 0.095], [0.05, 0.075]], u), 14, 2));

  // ---- the sting: a striped egg of an abdomen jutting out behind the hips, ending in a brass point
  const abd = new Profile([[0, 0.05], [0.04, 0.11], [0.13, 0.15], [0.24, 0.13], [0.33, 0.07], [0.37, 0.03], [0.4, 0]], u);
  const aM = at(0, -0.02 * u, -0.06 * u, -Math.PI / 2 - 0.55);
  w.put(b.hip, w.team, turn(abd, 18, 3), aM);
  for (const y of [0.1, 0.2, 0.29]) w.put(b.hip, w.ink, coat(abd, k((y - 0.025) * u), k((y + 0.025) * u), 0.007 * u, 18, 2), aM);
  w.put(b.hip, w.brass, turn(new Profile([[0.37, 0.03], [0.44, 0.012], [0.5, 0]], u), 8, 1), aM);

  // ---- wings: two long glassy leaves on the back, veined in walnut
  const wing: Pt[] = Array.from({ length: 16 }, (_, j): Pt => { const a = (j / 16) * Math.PI * 2; return [Math.cos(a) * 0.075 * u, (Math.sin(a) * 0.5 + 0.5) * 0.36 * u + Math.cos(a) * 0.02 * u]; });
  for (const sx of [-1, 1]) {
    const wM = at(sx * 0.04 * u, top - 0.05 * u, -ch.r(top - 0.05 * u) - 0.01 * u, -0.5, sx * 0.25, -sx * 0.75);
    w.put(b.torso, w.ivory, plate(wing, 0.012 * u, 0.005 * u), wM);
    w.put(b.torso, w.walnut, tube([V(0, 0.01 * u, -0.006 * u), V(0.01 * u, 0.18 * u, -0.006 * u), V(0, 0.33 * u, -0.006 * u)], k(0.006 * u), 4, 8), wM);
    w.put(b.torso, w.walnut, tube([V(0, 0.01 * u, 0.006 * u), V(0.01 * u, 0.18 * u, 0.006 * u), V(0, 0.33 * u, 0.006 * u)], k(0.006 * u), 4, 8), wM);
  }

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // ink-and-team striped puff on each shoulder
    w.put(s.sh, w.ink, turn(new Profile([[-0.07, 0.065], [-0.03, 0.078], [0.02, 0.07], [0.05, 0.04], [0.06, 0]], u), 14, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.042 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.5), 0.01 * u, 12, 2));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.055 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.045 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.85), (a) => -m.shin * (0.55 + 0.03 * Math.cos(a)), 0.01 * u, 12, 2));
    w.clog(s.kn, 0.055 * u, 0.13 * u, 0.06 * u, w.walnut, w.ink);
  }

  // ---- head: a narrow egg under an ink skull-cap with two curling antennae
  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.09], [0.08, 0.14], [0.17, 0.145], [0.25, 0.12], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.ink, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.215 + 0.03 * Math.cos(a) : 0.12) * hu, k(0.31 * hu), 0.008 * hu, 32, 5));
  w.put(b.neck, w.team, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.205 + 0.03 * Math.cos(a) : 0.11) * hu, (a) => (Math.cos(a) > 0.3 ? 0.225 + 0.03 * Math.cos(a) : 0.13) * hu, 0.012 * hu, 32, 1));
  for (const sx of [-1, 1]) {
    const pts = [V(sx * 0.04 * hu, 0.27 * hu, 0.03 * hu), V(sx * 0.08 * hu, 0.38 * hu, 0.06 * hu), V(sx * 0.15 * hu, 0.45 * hu, 0.1 * hu), V(sx * 0.2 * hu, 0.44 * hu, 0.15 * hu)];
    w.put(b.neck, w.ink, tube(pts, (t) => (0.014 - 0.005 * t) * hu, 6, 10));
    w.ball(b.neck, w.team, 0.032 * hu, sx * 0.2 * hu, 0.44 * hu, 0.15 * hu, 10);
  }
  const rx = 0.145 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  const sx = R.sx;
  // sighting: the eye by the bow a narrow slit under a lifted brow, the other screwed shut
  w.put(b.neck, w.ink, stroke(head, F([[sx * 0.025, 0.15], [sx * 0.055, 0.155], [sx * 0.085, 0.15]]), leaf(0.016 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[sx * 0.02, 0.18], [sx * 0.055, 0.195], [sx * 0.09, 0.19]]), leaf(0.012 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[-sx * 0.025, 0.16], [-sx * 0.055, 0.148], [-sx * 0.085, 0.158]]), leaf(0.016 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[-sx * 0.02, 0.172], [-sx * 0.055, 0.18], [-sx * 0.09, 0.168]]), leaf(0.012 * hu), e, rx, 8));
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.09 * hu, 0.095 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  // a thin pointed moustache and a tight mouth
  for (const x of [-1, 1]) w.put(b.neck, w.ink, stroke(head, F([[x * 0.005, 0.088], [x * 0.05, 0.085], [x * 0.09, 0.105]]), (t) => 0.014 * hu * (1 - t * 0.85), e * 1.2, rx, 8));
  w.put(b.neck, w.rouge, stroke(head, F([[-0.02, 0.06], [0, 0.056], [0.02, 0.06]]), leaf(0.012 * hu), e, rx, 6));

  // ---- the crossbow, at the cheek. Built on the game's bow node (aim along its -Z, up its +Y) so it aims where the bolts fly
  const hand = R.ha;
  const node: TransformNode = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "bow" && n.parent === hand) ?? hand;
  const onNode = node !== hand;
  const g = onNode ? 1 / node.scaling.y : 1;
  const ox = OX * u;
  // crossbow frame: x to the side, y up, z the aim
  const CB = onNode
    ? Matrix.Scaling(BIG, BIG, BIG).multiply(Matrix.Translation(ox, 0, 0)).multiply(Matrix.RotationY(Math.PI)).multiply(Matrix.Scaling(g, g, g))
    : Matrix.Translation(ox, 0.13 * u, 0).multiply(Matrix.RotationX(Math.PI / 2));
    // the stock: a turned spindle, butt to the shoulder, nose out past the bow
  const stock = new Profile([[-0.34, 0.0], [-0.335, 0.05], [-0.3, 0.065], [-0.22, 0.048], [-0.1, 0.04], [0.2, 0.04], [0.38, 0.046], [0.43, 0.034], [0.45, 0]], u);
  const sM = Matrix.RotationX(Math.PI / 2).multiply(CB);
  w.put(node, w.oak, turn(stock, 12, 2), sM);
  w.put(node, w.team, coat(stock, k(-0.32 * u), k(-0.2 * u), 0.008 * u, 12, 2), sM);
  for (const y of [-0.12, 0.34]) w.put(node, w.brass, coat(stock, k(y * u), k((y + 0.025) * u), 0.008 * u, 12, 1), sM);
  // a turned pistol grip under the stock, where the fist closes on it, and a brass trigger loop
  const gripP = new Profile([[0, 0.03], [0.02, 0.036], [0.1, 0.034], [0.14, 0.042], [0.16, 0]], u);
  w.put(node, w.walnut, turn(gripP, 10, 2), Matrix.RotationX(Math.PI - 0.35).multiply(Matrix.Translation(0, -0.02 * u, -0.08 * u)).multiply(CB));
  // the prod: a recurved enamel bow across the nose
  const span = 0.32 * u, bz = 0.36 * u;
  const prod: Vector3[] = spline(Array.from({ length: 9 }, (_, j) => { const t = -1 + j / 4; return [t * span, 0.005 * u, bz - 0.1 * u * t * t + 0.03 * u * t * t * t * t]; }), 30).map((p) => V(p[0], p[1], p[2]));
  w.put(node, w.team, tube(prod, (t) => (0.042 - 0.02 * Math.abs(t - 0.5) * 2) * u, 8), CB);
  const tipL = V(-span, 0.005 * u, bz - 0.07 * u), tipR = V(span, 0.005 * u, bz - 0.07 * u), latch = V(0, 0.03 * u, 0.02 * u);
  w.put(node, w.ivory, tube([tipL, latch, tipR], k(0.006 * u), 4), CB);
  for (const v of [tipL, tipR]) w.put(node, w.brass, ballGeo(0.022 * u, 8), Matrix.Translation(v.x, v.y, v.z).multiply(CB));
  // the skep: a coiled straw hive sitting on the stock, brass rings, an enamel crown
  const skep = new Profile([[0, 0.09], [0.02, 0.1], [0.045, 0.098], [0.07, 0.102], [0.095, 0.096], [0.12, 0.088], [0.14, 0.075], [0.16, 0.055], [0.175, 0.03], [0.185, 0]], u);
  const kM = Matrix.Translation(0, 0.025 * u, -0.06 * u).multiply(CB);
  w.put(node, w.oak, turn(skep, 16, 2), kM);
  for (const y of [0.025, 0.07]) w.put(node, w.brass, coat(skep, k(y * u), k((y + 0.014) * u), 0.006 * u, 16, 1), kM);
  w.put(node, w.team, coat(skep, k(0.1 * u), k(0.16 * u), 0.007 * u, 16, 2), kM);
  // bolts bristling out of the hive top: oak shafts, brass heads
  const head3 = new Profile([[-0.025, 0.03], [0.0, 0.038], [0.07, 0]], u);
  const bolts: [number, number][] = [[0, 0], [0.05, 0.3], [0.05, 1.55], [0.05, 2.8], [0.05, 4.05], [0.05, 5.3]];
  for (const [r, a] of bolts) {
    const x = Math.sin(a) * r * u, z = Math.cos(a) * r * u;
    const p0 = V(x, 0.1 * u, z), p1 = V(x * 2.2 + 0.0 * u, 0.36 * u, z * 2.2 + 0.03 * u);
    w.put(node, w.ivory, tube([p0, p1], k(0.016 * u), 5), kM);
    const d = p1.subtract(p0).normalize();
    w.put(node, w.brass, turn(head3, 6, 1), Matrix.RotationX(Math.acos(d.y)).multiply(Matrix.RotationY(Math.atan2(d.x, d.z))).multiply(Matrix.Translation(p1.x, p1.y, p1.z)).multiply(kM));
  }
  // one bolt laid in the groove, its head out past the nose
  w.put(node, w.ivory, tube([V(0, 0.06 * u, -0.05 * u), V(0, 0.06 * u, 0.47 * u)], k(0.014 * u), 5), CB);
  w.put(node, w.brass, turn(head3, 6, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(0, 0.06 * u, 0.47 * u)).multiply(CB));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.0, bulk: 0.8, legLength: 1.08 }, build: hornet };
export default design;
