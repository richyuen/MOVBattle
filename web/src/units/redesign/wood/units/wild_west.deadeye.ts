import { Color3, Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, at, Workshop, k, leaf, tail, sides } from "../shop";

// The deadeye: a man who is his own spyglass. His body is a brass-bound telescope pulled out to full length, three
// team-enamel draw tubes stacked and narrowing up to his little head, on two stilt-thin legs - the tallest, slimmest and
// most breakable figure in the faction. One eye is screwed shut, the other narrowed behind a brass monocle ring, under a
// tall narrow stovepipe hat. He levels a buffalo gun as long as he is tall: an octagonal pale steel barrel with brass
// bands, a long brass telescope sight riding its whole length, an oak stock with a team inlay. The gun is built on the
// game's own `barrel` node in his right hand (scaled 1.6, the barrel up its +Y, its top side toward -Z) so the muzzle
// sits on `musketMuzzle`, where the game fires from.

function gunFrame(ctx: DesignContext, hand: TransformNode) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "barrel" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.RotationX(0.96).multiply(Matrix.Translation(0.04, 0.48, 0.25)), hand: new Vector3(-0.04, -0.47, 0.25), muzzle: 0.565 };
  const g = 1 / node.scaling.y;
  const inv = Matrix.Invert(Matrix.Compose(node.scaling, node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation), node.position));
  const mz = node.getChildTransformNodes(true).find((n) => n.name === "musketMuzzle");
  return { node, G: Matrix.Scaling(g, g, g), hand: Vector3.TransformCoordinates(Vector3.Zero(), inv).scale(node.scaling.y), muzzle: (mz ? mz.position.y : 0.353) * node.scaling.y };
}

function deadeye(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the telescope body: three draw tubes, widest at the hips, each with a brass rim ----
  const y0 = -0.12 * u, y1 = 0.1 * u, y2 = 0.26 * u, y3 = top + 0.03 * u;
  const r0 = 0.135 * u, r1 = 0.11 * u, r2 = 0.088 * u;
  const body = new Profile([[y0, r0 * 0.9], [y0 + 0.02 * u, r0], [y1 - 0.004 * u, r0], [y1, r1], [y2 - 0.004 * u, r1], [y2, r2], [y3 - 0.03 * u, r2], [y3, r2 * 0.8], [m.torso, 0.045 * u]]);
  w.put(b.torso, w.team, turn(body, 20, 2));
  // brass rims at the mouth of each draw tube, and a brass end cap at the bottom
  for (const [y, r] of [[y1, r0], [y2, r1], [y0 + 0.01 * u, r0]] as const) {
    w.put(b.torso, w.brass, turn(new Profile([[y - 0.03 * u, r + 0.008 * u], [y, r + 0.016 * u], [y + 0.014 * u, r + 0.008 * u]]), 20, 1));
  }
  // a knurled walnut grip band on the middle tube, and chipped enamel showing bare maple
  w.put(b.torso, w.walnut, coat(body, k(y1 + 0.05 * u), k(y1 + 0.09 * u), 0.006 * u, 20, 1));
  w.put(b.torso, w.maple, stroke(body, [[0.06 * u, y2 + 0.04 * u], [0.075 * u, y2 + 0.07 * u]], leaf(0.03 * u), 0.004 * u, r2, 4));
  // a leather sling across him from shoulder to hip, a few brass cartridges in loops
  const rxB = r1;
  for (const back of [0, Math.PI * rxB]) {
    w.put(b.torso, w.leather, stroke(body, [[back - 0.1 * u, y3 - 0.02 * u], [back, (y2 + y1) / 2], [back + 0.1 * u, y0 + 0.04 * u]], k(0.035 * u), 0.016 * u, rxB, 12));
  }
  for (let q = 0; q < 4; q++) {
    const t = 0.25 + q * 0.17, x = -0.1 * u + 0.2 * u * t, y = y3 - 0.02 * u + (y0 + 0.06 * u - y3) * t, a = x / rxB, r = body.r(y) + 0.03 * u;
    w.put(b.torso, w.brass, turn(new Profile([[-0.022, 0.009], [0.01, 0.009], [0.022, 0]], u), 6, 1), at(Math.sin(a) * r, y, Math.cos(a) * r, 0, 0, 0.6));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.11, 0], [-0.08, 0.085], [0.0, 0.1], [0.03, 0.09]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.034 * u], [-m.shoulderX * 0.6, 0.04 * u], [0, 0.04 * u], [m.shoulderX * 0.6, 0.04 * u], [m.shoulderX, 0.034 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.044 * u);
    const fa = w.limb(s.el, m.foreArm, 0.032 * u, 0.028 * u, w.maple, w.walnut, 0.038 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.62), 0.012 * u, 12, 2));
    w.fist(s.ha, 0.044 * u, s.sx, w.maple);
    // stilt legs: long thin walnut trousers, team-enamel knee bands, tall brass-toed boots
    w.limb(s.hp, m.thigh, 0.04 * u, 0.032 * u, w.walnut, w.walnut, 0.045 * u);
    const sh = w.limb(s.kn, m.shin - 0.03 * u, 0.034 * u, 0.03 * u, w.walnut, w.walnut, 0.04 * u);
    w.put(s.kn, w.team, coat(sh, k(-0.06 * u), k(-0.02 * u), 0.008 * u, 12, 1));
    const boot = new Profile([[-m.shin + 0.02 * u, 0.042 * u], [-m.shin * 0.6, 0.044 * u], [-m.shin * 0.5, 0.052 * u]]);
    w.put(s.kn, w.ink, turn(boot, 12, 2));
    w.clog(s.kn, 0.05 * u, 0.17 * u, 0.06 * u, w.ink, w.brass);
  }

  // ---- the head: a small slim knob, one eye shut, one squinting through a brass monocle ----
  const hu = u * 0.98;
  const head = new Profile([[-0.04, 0.045], [0.0, 0.075], [0.06, 0.112], [0.15, 0.12], [0.23, 0.1], [0.27, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const rx = 0.12 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // the shut eye (his left): a curved lash line pressed down; the aiming eye (his right): a thin slit
  const shut = lr[0].sx, aim = lr[1].sx;
  w.put(b.neck, w.ink, stroke(head, F([[shut * 0.02, 0.13], [shut * 0.05, 0.122], [shut * 0.08, 0.13]]), leaf(0.014 * hu), e, rx, 8));
  w.put(b.neck, w.walnut, stroke(head, F([[shut * 0.015, 0.148], [shut * 0.05, 0.14], [shut * 0.09, 0.146]]), tail(0.02 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[aim * 0.025, 0.134], [aim * 0.05, 0.136], [aim * 0.075, 0.134]]), leaf(0.01 * hu), e, rx, 8));
  w.put(b.neck, w.walnut, stroke(head, F([[aim * 0.015, 0.162], [aim * 0.05, 0.168], [aim * 0.09, 0.162]]), tail(0.02 * hu), e, rx, 8));
  // the monocle: a brass ring round the aiming eye, a chain hanging to the collar
  const ma = (aim * 0.05 * hu) / rx, mr = head.r(0.135 * hu) + 0.006 * hu;
  const ring: Vector3[] = Array.from({ length: 17 }, (_, j) => { const t = (j / 16) * Math.PI * 2; return new Vector3(Math.cos(t) * 0.03 * hu, Math.sin(t) * 0.03 * hu, 0); });
  w.put(b.neck, w.brass, tube(ring, k(0.006 * hu), 5), at(Math.sin(ma) * mr, 0.135 * hu, Math.cos(ma) * mr, 0, ma));
  w.put(b.neck, w.brass, tube([new Vector3(Math.sin(ma) * mr + aim * 0.02 * hu, 0.11 * hu, Math.cos(ma) * mr), new Vector3(aim * 0.08 * hu, 0.02 * hu, 0.06 * hu), new Vector3(aim * 0.06 * hu, -0.03 * hu, 0.05 * hu)], k(0.004 * hu), 4, 6));
  // a long thin nose and a drooping walnut moustache
  w.put(b.neck, w.maple, tube([new Vector3(0, 0.13 * hu, head.r(0.13 * hu) - 0.01 * hu), new Vector3(0, 0.095 * hu, head.r(0.095 * hu) + 0.035 * hu)], (t) => (0.018 + 0.008 * t) * hu, 8));
  for (const x of [-1, 1]) w.put(b.neck, w.walnut, stroke(head, F([[x * 0.005, 0.075], [x * 0.04, 0.068], [x * 0.06, 0.035]]), tail(0.026 * hu), e * 1.5, rx, 10));
  // the stovepipe: tall and narrow, ink black, a team band, a brass buckle
  const hatM = at(0, 0.205 * hu, -0.01 * hu, -0.08);
  const pipe = new Profile([[0, 0.1], [0.01, 0.102], [0.26, 0.112], [0.27, 0.11], [0.275, 0]], hu);
  w.put(b.neck, w.ink, turn(pipe, 18, 2), hatM);
  w.put(b.neck, w.team, coat(pipe, k(0.02 * hu), k(0.09 * hu), 0.006 * hu, 18, 1), hatM);
  w.put(b.neck, w.brass, plate([[-0.025, -0.025], [0.025, -0.025], [0.025, 0.025], [-0.025, 0.025]].map(([x, y]): Pt => [x * hu, y * hu]), 0.01 * hu, 0.004 * hu), at(0, 0.055 * hu, pipe.r(0.055 * hu) + 0.008 * hu).multiply(hatM));
  const brim: Pt[] = Array.from({ length: 24 }, (_, j): Pt => { const a = (j / 24) * Math.PI * 2; return [Math.cos(a) * 0.165 * hu, Math.sin(a) * 0.15 * hu]; });
  w.put(b.neck, w.ink, plate(brim, 0.018 * hu, 0.007 * hu, (x) => -(x * x) / (0.8 * hu)), at(0, 0.005 * hu, 0, Math.PI / 2).multiply(hatM));
  // a long ivory quill tucked in the band, sweeping up and back, a walnut tip
  const qx = lr[0].sx * 0.1 * hu;
  const quill = [new Vector3(qx, 0.05 * hu, -0.03 * hu), new Vector3(qx * 1.15, 0.2 * hu, -0.1 * hu), new Vector3(qx * 1.2, 0.34 * hu, -0.22 * hu)];
  w.put(b.neck, w.ivory, tube(quill, (t) => (0.012 + 0.028 * Math.sin(Math.min(1, t * 1.15) * Math.PI)) * hu, 6, 10), hatM);
  w.put(b.neck, w.walnut, tube(quill.slice(1), (t) => (0.006 + 0.012 * (1 - t)) * hu, 5, 6), Matrix.Translation(0, 0.012 * hu, -0.004 * hu).multiply(hatM));

  // ---- the buffalo gun on the game's barrel node: in metres along +Y, the top of the gun toward -Z ----
  const { node, G, hand, muzzle } = gunFrame(ctx, b.rightHand);
  const steel = { mat: ctx.mat("metal", new Color3(0.62, 0.64, 0.68), { metallic: 0.5, roughness: 0.3, emissive: new Color3(0.03, 0.03, 0.035) }), grain: 0 };
  const B = (pts: Pt[]) => new Profile(pts);
  const breech = -0.3;
  // the octagonal barrel, flaring to a brass crown at the mouth
  const bar = B([[breech, 0.03], [breech + 0.1, 0.028], [muzzle - 0.08, 0.021], [muzzle - 0.04, 0.024], [muzzle - 0.01, 0.03], [muzzle, 0.028]]);
  w.put(node, steel, turn(bar, 8, 1), G);
  w.put(node, w.brass, coat(bar, k(muzzle - 0.05), k(muzzle), 0.004, 10, 1), G);
  w.put(node, w.ink, turn(B([[muzzle - 0.002, 0.016], [muzzle + 0.001, 0.016], [muzzle + 0.002, 0]]), 8, 1), G);
  for (const y of [breech + 0.08, 0.1]) w.put(node, w.brass, coat(bar, k(y), k(y + 0.03), 0.006, 10, 1), G);
  // the telescope sight: a long brass tube above the barrel, flared at both ends, team bands, ink lenses
  const sz = -0.085;
  const scope = B([[-0.42, 0.036], [-0.37, 0.038], [-0.33, 0.026], [0.2, 0.026], [0.27, 0.042], [0.31, 0.042]]);
  const SM = Matrix.Translation(0, 0, sz).multiply(G);
  w.put(node, w.brass, turn(scope, 12, 2), SM);
  for (const y of [-0.25, 0.12]) w.put(node, w.team, coat(scope, k(y), k(y + 0.04), 0.005, 12, 1), SM);
  w.put(node, w.ink, turn(B([[0.305, 0.028], [0.315, 0]]), 10, 1), SM);
  w.put(node, w.ink, turn(B([[-0.43, 0], [-0.418, 0.026]]), 10, 1), SM);
  for (const y of [-0.2, 0.1]) w.put(node, w.brass, tube([new Vector3(0, y, sz + 0.015), new Vector3(0, y, -0.02)], k(0.009), 5), G);
  // the stock: oak, from under the barrel down to the fist and back into a long butt
  const hz = Math.sign(hand.z) || 1;
  const hy = hand.y, hzz = Math.abs(hand.z);
  const stockPts: Pt[] = [
    [0.0, 0.18], [0.035, 0.18], [0.04, breech + 0.02], [hzz * 0.5, hy + 0.08], [hzz + 0.03, hy + 0.02], [hzz + 0.045, hy - 0.04], [hzz * 0.75, hy - 0.08],
    [hzz * 0.8, hy - 0.2], [hzz * 0.95, -0.82], [hzz * 0.95, -0.86], [0.04, -0.86], [0.0, -0.6], [-0.02, breech - 0.02], [-0.012, 0.18],
  ];
  const stockM = Matrix.RotationY(-hz * Math.PI / 2);
  w.put(node, w.oak, plate(stockPts, 0.05, 0.014), stockM.multiply(G));
  w.put(node, w.team, plate([[0.06, -0.58], [hzz * 0.72, -0.6], [hzz * 0.85, -0.78], [0.08, -0.8]], 0.058, 0.01), stockM.multiply(G));
  w.put(node, w.brass, plate([[0.035, -0.85], [hzz * 0.95, -0.85], [hzz * 0.95, -0.88], [0.035, -0.88]], 0.054, 0.006), stockM.multiply(G));
  // a brass trigger guard ahead of the fist
  const P = (y: number, z: number) => new Vector3(0, y, hz * z);
  w.put(node, w.brass, tube([P(hy + 0.12, 0.05), P(hy + 0.1, hzz * 0.55), P(hy + 0.04, hzz * 0.7)], k(0.007), 4, 6), G);

  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.75, legLength: 1.2, torsoLength: 1.08 }, build: deadeye };
export default design;
