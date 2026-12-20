import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The bomb thrower: the ship's powder boy, a skinny deck hand who wears a brass candlestick on his head and lights his
// fuses off his own hat. A striped team jersey, a bandolier of little grenades across it, a tub of spares strapped to
// his back, soot on his cheeks and a gap-toothed grin. His grenades are turned like pomegranates: a walnut ball with
// an enamel band and a brass crown at the neck, a rope fuse out of the crown. The one in his right hand is lit; the
// left keeps a spare. Each is built on the game's own `bomb` node in that hand (scaled 1.6, the fuse up its +Y).

function bombFrame(ctx: DesignContext, hand: TransformNode) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "bomb" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.Translation(0, -0.064, 0.02) };
  const g = 1 / node.scaling.y;
  return { node, G: Matrix.Scaling(g, g, g) };
}

function bomb(w: Workshop, node: TransformNode, M: Matrix, r: number, lit: boolean, fuse = 1, fine = false): void {
  const sg = fine ? 14 : 9, np = fine ? 6 : 4;
  const ball = new Profile([[-r, 0], [-r * 0.7, r * 0.72], [0, r], [r * 0.7, r * 0.72], [r, 0]]);
  w.put(node, w.walnut, turn(ball, sg, fine ? 3 : 2), M);
  // the enamel band round the middle
  w.put(node, w.team, coat(ball, (a) => (-0.22 + 0.06 * Math.sin(a * 3)) * r, (a) => (0.22 + 0.06 * Math.sin(a * 3 + 1)) * r, 0.04 * r, sg + 2, fine ? 2 : 1), M);
  // the brass crown at the neck, with its points
  const crown = new Profile([[r * 0.78, r * 0.5], [r * 0.95, r * 0.42], [r * 1.12, r * 0.4], [r * 1.18, r * 0.46]]);
  w.put(node, w.brass, turn(crown, sg, 1), M);
  for (let j = 0; j < np; j++) {
    const a = (j / np) * Math.PI * 2;
    w.put(node, w.brass, tube([new Vector3(Math.sin(a) * r * 0.43, r * 1.12, Math.cos(a) * r * 0.43), new Vector3(Math.sin(a) * r * 0.5, r * 1.36, Math.cos(a) * r * 0.5)], (t) => r * 0.09 * (1 - t * 0.7), 4), M);
  }
  // the rope fuse
  const f0 = new Vector3(0, r * 1.0, 0), f1 = new Vector3(r * 0.15, r * (1.0 + 0.7 * fuse), r * 0.1), f2 = new Vector3(-r * 0.05, r * (1.0 + 1.1 * fuse), -r * 0.1);
  w.put(node, w.ivory, tube([f0, f1, f2], k(r * 0.15), fine ? 5 : 4, fine ? 6 : 0), M);
  if (lit) {
    // a spitting flame and sparks
    w.put(node, w.flame, turn(new Profile([[-r * 0.1, 0], [r * 0.08, r * 0.32], [r * 0.35, r * 0.24], [r * 0.8, 0]]), 8, 2), at(f2.x, f2.y, f2.z).multiply(M));
    for (const [dx, dy, dz] of [[0.28, 0.3, 0.05], [-0.25, 0.22, 0.12], [0.05, 0.42, -0.2]]) {
      w.put(node, w.flame, tube([f2, new Vector3(f2.x + dx * r, f2.y + dy * r, f2.z + dz * r)], (t) => r * 0.05 * (1 - t * 0.5), 4), M);
      w.put(node, w.flame, ballGeo(r * 0.07, 6), at(f2.x + dx * r, f2.y + dy * r, f2.z + dz * r).multiply(M));
    }
  }
}

function bombThrower(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- a skinny body in a striped jersey
  const bod = new Profile([[-0.1 * u, 0.11 * u], [-0.05 * u, 0.13 * u], [0.08 * u, 0.13 * u], [0.22 * u, 0.125 * u], [top - 0.03 * u, 0.12 * u], [top + 0.03 * u, 0.08 * u], [top + 0.07 * u, 0.04 * u]]);
  w.put(b.torso, w.maple, turn(bod, 20, 3));
  w.put(b.torso, w.team, coat(bod, (a) => (-0.075 + 0.01 * Math.sin(a * 4)) * u, k(top + 0.045 * u), 0.012 * u, 26, 7));
  for (const y of [0.03, 0.12, 0.21, 0.3]) w.put(b.torso, w.ivory, coat(bod, (a) => (y + 0.006 * Math.sin(a * 3)) * u, (a) => (y + 0.032 + 0.006 * Math.sin(a * 3)) * u, 0.02 * u, 24, 1));
  // a leather belt with a brass buckle
  w.put(b.torso, w.leather, coat(bod, k(-0.07 * u), k(-0.035 * u), 0.024 * u, 22, 1));
  w.put(b.torso, w.brass, plate([[-0.03, -0.025], [0.03, -0.025], [0.03, 0.025], [-0.03, 0.025]].map(([x, y]): Pt => [x * u, y * u]), 0.014 * u, 0.005 * u), at(0, -0.052 * u, bod.r(-0.052 * u) + 0.034 * u));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.11, 0], [-0.07, 0.11], [0.02, 0.125], [0.05, 0.11]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.045 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the bandolier: from the left shoulder across to the right hip, grenades clipped to the front
  const yc = 0.15 * u, yd = 0.13 * u, sxL = lr[0].sx;
  const band = Array.from({ length: 25 }, (_, j) => {
    const a = (j / 24) * Math.PI * 2, y = yc + yd * Math.sin(a) * sxL, R = bod.r(y) + 0.024 * u;
    return new Vector3(Math.sin(a) * R, y, Math.cos(a) * R);
  });
  w.put(b.torso, w.leather, tube(band, k(0.022 * u), 6));
  for (const a of [-0.75, 0, 0.75]) {
    const y = yc + yd * Math.sin(a) * sxL, R = bod.r(y) + 0.07 * u;
    bomb(w, b.torso, at(Math.sin(a) * R, y - 0.01 * u, Math.cos(a) * R, 0.1), 0.045 * u, false, 0.6);
  }

  // ---- a tub of spare grenades strapped to his back
  const tub = new Profile([[0, 0.11], [0.02, 0.122], [0.21, 0.14], [0.225, 0.133]], u);
  const tz = -bod.r(0.15 * u) - 0.13 * u, TM = at(0, 0.0, tz, -0.3);
  w.put(b.torso, w.oak, turn(tub, 18, 2), TM);
  w.put(b.torso, w.walnut, coat(tub, k(0.07 * u), k(0.15 * u), 0.008 * u, 20, 2), TM);
  for (const y of [0.03, 0.185]) w.put(b.torso, w.brass, coat(tub, k((y - 0.012) * u), k((y + 0.012) * u), 0.012 * u, 18, 1), TM);
  for (const [x, z, ry] of [[-0.05, 0.03, 0.3], [0.055, 0.02, -0.4], [0.0, -0.05, 0.1]]) bomb(w, b.torso, at(x * 1.2 * u, 0.25 * u, z * 1.2 * u, ry * 0.4, ry, 0).multiply(TM), 0.072 * u, false, 0.9);
  // shoulder straps
  for (const s of lr) {
    const x = s.sx * 0.07 * u;
    w.put(b.torso, w.leather, tube([new Vector3(x, 0.2 * u, tz + 0.05 * u), new Vector3(x * 1.2, top + 0.06 * u, -0.06 * u), new Vector3(x * 1.3, top + 0.06 * u, 0.04 * u), new Vector3(x * 1.2, top - 0.08 * u, bod.r(top - 0.08 * u) + 0.012 * u)], k(0.016 * u), 6, 10));
  }

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.045 * u, 0.038 * u, w.maple, w.walnut, 0.055 * u);
    // short jersey sleeves, striped at the cuff
    const sl = new Profile([[-m.upperArm * 0.55, 0.055 * u], [-m.upperArm * 0.3, 0.058 * u], [-0.01 * u, 0.062 * u], [0.045 * u, 0.03 * u]]);
    w.put(s.sh, w.team, turn(sl, 14, 2));
    w.put(s.sh, w.ivory, coat(sl, k(-m.upperArm * 0.55), k(-m.upperArm * 0.45), 0.008 * u, 14, 1));
    w.limb(s.el, m.foreArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.045 * u);
    w.fist(s.ha, 0.052 * u, s.sx, w.maple);
    // walnut knee breeches, bare maple shins, leather clogs
    const th = w.limb(s.hp, m.thigh, 0.06 * u, 0.05 * u, w.walnut, w.walnut, 0.065 * u);
    w.put(s.hp, w.ivory, coat(th, k(-m.thigh * 0.95), k(-m.thigh * 0.86), 0.012 * u, 12, 1));
    w.limb(s.kn, m.shin - 0.04 * u, 0.045 * u, 0.04 * u, w.maple, w.walnut, 0.05 * u);
    w.clog(s.kn, 0.068 * u, 0.13 * u, 0.07 * u, w.leather, w.walnut);
    // the grenade in this hand: lit on the right, a spare on the left
    const { node, G } = bombFrame(ctx, s.ha);
    const lit = s === lr[1];
    bomb(w, node, G, 0.085 * u, lit, lit ? 1.4 : 0.6, true);
  }

  // ---- head: a round bead, sooty, grinning, under a candlestick hat
  const hu = u * 1.15, N = b.neck;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.162], [0.15, 0.175], [0.24, 0.15], [0.32, 0]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.175 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // squinting, cheerful eyes
    w.part(N, "eyes", new Vector3(0, 0.154 * hu, 0), {}, () => w.put(N, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.06, 0.162], [x * 0.092, 0.15]]), leaf(0.018 * hu), e, rx, 8)));
    // singed brows, curled up at the ends
    w.put(N, w.ink, stroke(head, F([[x * 0.025, 0.19], [x * 0.06, 0.2], [x * 0.095, 0.205], [x * 0.11, 0.222]]), tail(0.022 * hu), e, rx, 10));
    // soot smudges on the cheeks
    w.put(N, w.walnut, blob(head, x * 0.105 * hu, 0.1 * hu, 0.035 * hu, 0.025 * hu, e * 0.8, rx, 0.25, x > 0 ? 2 : 5));
  }
  w.put(N, w.walnut, blob(head, 0.02 * hu, 0.185 * hu, 0.03 * hu, 0.018 * hu, e * 0.8, rx, 0.3, 3));
  // a big grin with one tooth missing
  w.put(N, w.ink, stroke(head, F([[-0.07, 0.085], [-0.03, 0.06], [0.03, 0.06], [0.07, 0.085]]), leaf(0.035 * hu), e, rx, 10));
  for (const x of [-0.028, 0.026]) w.put(N, w.ivory, blob(head, x * hu, 0.074 * hu, 0.014 * hu, 0.01 * hu, e * 1.6, rx));
  w.ball(N, w.rouge, 0.03 * hu, 0, 0.125 * hu, head.r(0.125 * hu) + 0.008 * hu, 8);
  // scruffy walnut hair poking out under the hat
  w.put(N, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.235 + 0.02 * Math.sin(a * 9) : 0.1 + 0.035 * Math.sin(a * 7)) * hu, k(0.32 * hu), e, 30, 4));
  for (const [a, y] of [[1.3, 0.2], [-1.4, 0.21], [2.5, 0.16], [-2.4, 0.17]]) {
    const r0 = head.r(y * hu);
    w.put(N, w.walnut, tube([new Vector3(Math.sin(a) * r0, y * hu, Math.cos(a) * r0), new Vector3(Math.sin(a) * (r0 + 0.06 * hu), (y - 0.02) * hu, Math.cos(a) * (r0 + 0.06 * hu))], (t) => (0.022 - 0.016 * t) * hu, 5));
  }

  // ---- the candlestick hat: a brass dish with a finger ring, a fat ivory candle with drips, a lit flame
  const HM = at(0, 0.29 * hu, -0.01 * hu, -0.08, 0, 0.12);
  const dish = new Profile([[0, 0.09], [0.012, 0.18], [0.028, 0.225], [0.04, 0.23], [0.046, 0.215]], hu);
  w.put(N, w.brass, turn(dish, 24, 2), HM);
  w.put(N, w.team, coat(dish, k(0.008 * hu), k(0.026 * hu), 0.006 * hu, 24, 1), HM);
  w.put(N, w.brass, turn(new Profile([[0.03, 0.065], [0.1, 0.055], [0.11, 0.07], [0.12, 0.066]], hu), 14, 2), HM);
  const candle = new Profile([[0.08, 0.052], [0.27, 0.052], [0.285, 0.044], [0.29, 0.02]], hu);
  w.put(N, w.ivory, turn(candle, 14, 2), HM);
  // wax drips down the candle and over the socket
  for (const [a, l] of [[0.4, 0.09], [2.2, 0.13], [-1.3, 0.07], [3.6, 0.11]]) {
    const r0 = 0.056 * hu;
    w.put(N, w.ivory, tube([new Vector3(Math.sin(a) * r0, 0.285 * hu, Math.cos(a) * r0), new Vector3(Math.sin(a) * r0, (0.285 - l) * hu, Math.cos(a) * r0)], (t) => (0.012 + 0.008 * t) * hu, 5), HM);
  }
  w.put(N, w.ink, tube([new Vector3(0, 0.285 * hu, 0), new Vector3(0, 0.315 * hu, 0)], k(0.007 * hu), 4), HM);
  w.put(N, w.flame, turn(new Profile([[0.295, 0], [0.33, 0.05], [0.38, 0.042], [0.47, 0]], hu), 10, 2), HM);
  // the finger ring on the dish's side
  const ring: Vector3[] = [];
  for (let j = 0; j <= 16; j++) { const t = (j / 16) * Math.PI * 2; ring.push(new Vector3((0.26 + 0.045 * Math.cos(t)) * hu, (0.03 + 0.045 * Math.sin(t)) * hu, 0)); }
  w.put(N, w.brass, tube(ring, k(0.012 * hu), 5), HM);
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.92, bulk: 0.85, legLength: 0.95 }, build: bombThrower };
export default design;
