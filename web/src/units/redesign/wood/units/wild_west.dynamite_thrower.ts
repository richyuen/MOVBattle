import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, stroke, blob, at, ballGeo, Workshop, k, leaf, sides, spline } from "../shop";

// The dynamite thrower (user, 2026-12-18: a woman, narrow-waisted and wide-hipped, a long braid, a dress and boots): a frontier
// powder-girl turned like a skittle. A team-enamel bodice buttoned in brass down to a cinched walnut waist, a long full skirt belling
// out from wide hips to her boot tops with an ivory petticoat frill at the hem and a work apron over it, its pocket stuffed with spare
// sticks; puffed sleeves, tall laced leather boots. Her auburn hair is drawn back into one long braid down to her waist, tied with a team
// ribbon. A smudge of soot on one cheek and a grin: she holds one fat stick of dynamite up with its fuse spitting sparks.

/** One stick of dynamite: a paper tube with crimped brass ends, an ivory label band and a rope fuse; lit, it spits */
function stick(w: Workshop, node: TransformNode, M: Matrix, r: number, len: number, lit: boolean, fine: boolean): void {
  const sg = fine ? 12 : 8;
  const body = new Profile([[-len / 2, r * 0.7], [-len / 2 + r * 0.3, r], [len / 2 - r * 0.3, r], [len / 2, r * 0.7]]);
  w.put(node, w.rouge, turn(body, sg, 1), M);
  w.put(node, w.ivory, coat(body, k(-len * 0.16), k(len * 0.16), r * 0.06, sg + 2, 1), M);
  w.put(node, w.ink, coat(body, k(-len * 0.03), k(len * 0.03), r * 0.1, sg + 2, 1), M);
  for (const y of [-len / 2, len / 2]) w.put(node, w.brass, coat(body, k(y - r * 0.25 * Math.sign(y) - r * 0.2), k(y - r * 0.25 * Math.sign(y) + r * 0.2), r * 0.08, sg, 1), M);
  const top = len / 2;
  const f0 = new Vector3(0, top - r * 0.2, 0), f1 = new Vector3(r * 0.6, top + r * 1.3, r * 0.2), f2 = new Vector3(-r * 0.1, top + r * (lit ? 2.6 : 1.6), -r * 0.1);
  w.put(node, w.ivory, tube([f0, f1, f2], k(r * 0.2), fine ? 5 : 4, fine ? 6 : 0), M);
  if (lit) {
    // a fizzing star of sparks round a fat flame
    w.put(node, w.flame, turn(new Profile([[-r * 0.3, 0], [0, r * 0.6], [r * 0.6, r * 0.45], [r * 1.6, 0]]), 8, 2), at(f2.x, f2.y, f2.z).multiply(M));
    for (let j = 0; j < 7; j++) {
      const az = j * 2.4, el = -0.5 + (j % 3) * 0.6, d = r * (2.4 + 0.7 * (j % 2));
      const e = new Vector3(f2.x + Math.sin(az) * Math.cos(el) * d, f2.y + r * 0.4 + Math.sin(el) * d, f2.z + Math.cos(az) * Math.cos(el) * d);
      w.put(node, w.flame, tube([f2.add(new Vector3(0, r * 0.3, 0)), e], (t) => r * 0.14 * (1 - t * 0.6), 4), M);
      w.put(node, w.flame, ballGeo(r * 0.17, 6), at(e.x, e.y, e.z).multiply(M));
    }
  }
}


function dynamiteThrower(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const T = top / u;
  const lr = sides(ctx);

  // ---- the bodice: maple under team enamel, a narrow waist rising to a full bust and square shoulders, brass buttons down the front
  const bod = new Profile([[-0.11, 0.1], [-0.05, 0.072], [0.03, 0.068], [0.12, 0.092], [T - 0.1, 0.104], [T - 0.02, 0.084], [T + 0.03, 0.045]], u);
  w.put(b.torso, w.maple, turn(bod, 20, 3));
  w.put(b.torso, w.team, coat(bod, k(-0.1 * u), k((T - 0.03) * u), 0.01 * u, 24, 6));
  // an ivory collar and a cinched walnut waist sash
  w.put(b.torso, w.ivory, coat(bod, k((T - 0.07) * u), k((T + 0.005) * u), 0.016 * u, 24, 2));
  w.put(b.torso, w.walnut, coat(bod, k(-0.07 * u), k(-0.02 * u), 0.016 * u, 24, 1));
  for (let j = 0; j < 5; j++) w.ball(b.torso, w.brass, 0.012 * u, 0, (0.0 + j * 0.06) * u, bod.r((0.0 + j * 0.06) * u) + 0.013 * u, 6);
  // a leather bandolier over one shoulder with two sticks in its loops
  w.put(b.torso, w.leather, stroke(bod, [[-0.22 * u, (T - 0.02) * u], [0, 0.12 * u], [0.22 * u, -0.04 * u]], k(0.03 * u), 0.016 * u, 0.1 * u, 12));
  for (const [x, y] of [[-0.09, 0.16], [0.07, 0.06]]) {
    const a = (x * u) / (0.1 * u), R = bod.r(y * u) + 0.03 * u;
    stick(w, b.torso, at(Math.sin(a) * R, y * u, Math.cos(a) * R, 0, a, 0.8), 0.022 * u, 0.13 * u, false, false);
  }
  const yoke = new Profile([[-m.shoulderX, 0.032 * u], [-m.shoulderX * 0.6, 0.044 * u], [0, 0.04 * u], [m.shoulderX * 0.6, 0.044 * u], [m.shoulderX, 0.032 * u]]);
  w.put(b.torso, w.team, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the skirt: from the cinched waist out over wide hips, then a long full bell to her boot tops, an ivory frill at the hem
  const sk = new Profile([[-0.56, 0.26], [-0.44, 0.235], [-0.26, 0.2], [-0.1, 0.175], [-0.02, 0.16], [0.03, 0.12], [0.07, 0.078]], u);
  w.put(b.hip, w.team, turn(sk, 26, 4));
  w.put(b.hip, w.ivory, coat(sk, (a) => (-0.6 + 0.012 * Math.abs(Math.sin(a * 11))) * u, k(-0.53 * u), 0.004 * u, 44, 2));
  w.put(b.hip, w.walnut, coat(sk, k(-0.5 * u), k(-0.47 * u), 0.008 * u, 30, 1));
  // the work apron: an ivory panel down the front with a pocket full of sticks, its ties at the back
  const rs = 0.2 * u;
  w.put(b.hip, w.ivory, stroke(sk, [[0, 0.04 * u], [0, -0.2 * u], [0, -0.44 * u]], (t) => (0.2 + 0.08 * t) * u, 0.008 * u, rs, 10));
  w.put(b.hip, w.oak, stroke(sk, [[0, -0.15 * u], [0, -0.24 * u]], k(0.13 * u), 0.014 * u, rs, 4));
  for (const [x, rz] of [[-0.035, 0.25], [0.0, 0.0], [0.035, -0.25]]) {
    const y = -0.15 * u, R = sk.r(y) + 0.02 * u;
    stick(w, b.hip, at(x * u, y + 0.02 * u, R, 0.15, 0, rz), 0.02 * u, 0.12 * u, false, false);
  }
  for (const x of [-1, 1]) w.put(b.hip, w.ivory, tube([new Vector3(x * 0.04 * u, 0.02 * u, -0.08 * u), new Vector3(x * 0.07 * u, -0.08 * u, -0.17 * u), new Vector3(x * 0.05 * u, -0.2 * u, -0.2 * u)], (t) => (0.016 - 0.006 * t) * u, 5, 6));
  // a smudge of soot on the skirt where the last one went off early
  w.put(b.hip, w.walnut, blob(sk, 0.5 * rs, -0.36 * u, 0.04 * u, 0.03 * u, 0.006 * u, rs, 0.35, 5));

  for (const s of lr) {
    // puffed team sleeves at the shoulder, slim maple arms, ivory cuffs
    const ua = w.limb(s.sh, m.upperArm, 0.034 * u, 0.03 * u, w.maple, w.walnut, 0.042 * u);
    w.put(s.sh, w.team, coat(ua, k(-m.upperArm * 0.5), k(-0.0 * u), 0.03 * u, 14, 3));
    w.put(s.sh, w.team, coat(ua, k(-m.upperArm * 0.95), k(-m.upperArm * 0.5), 0.008 * u, 14, 2));
    const fa = w.limb(s.el, m.foreArm, 0.03 * u, 0.026 * u, w.maple, w.walnut, 0.034 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.2), k(-m.foreArm * 0.05), 0.01 * u, 12, 1));
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    // walnut stockings under the skirt; tall laced leather boots to the knee
    w.limb(s.hp, m.thigh, 0.056 * u, 0.044 * u, w.walnut, w.walnut, 0.058 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.044 * u, 0.04 * u, w.leather, w.walnut, 0.05 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-0.06 * u), k(-0.035 * u), 0.008 * u, 12, 1));
    for (let j = 0; j < 4; j++) w.ball(s.kn, w.brass, 0.008 * u, 0, -(0.08 + j * 0.06) * u, 0.046 * u, 5);
    w.clog(s.kn, 0.065 * u, 0.14 * u, 0.065 * u, w.leather, w.walnut);
  }
  // the lit stick, held up in the right hand on the game's dynamite node
  // (hers to throw: the stick itself leaves the fist, Workshop.thrown)
  w.thrown(lr[1].ha, Matrix.Translation(0, 0.1 * u, 0).multiply(at(0, 0, 0.05 * u, 0.7, 0, -lr[1].sx * 0.5)), () => stick(w, lr[1].ha, Matrix.Identity(), 0.052 * u, 0.46 * u, true, true));

  // ---- head: a maple bead with lashed ink eyes, rouge cheeks and a grin, a soot smudge, auburn hair drawn back into a long braid
  const hu = u * 1.14, N = b.neck;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.155], [0.15, 0.168], [0.23, 0.148], [0.3, 0.06], [0.31, 0]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.168 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(N, "eyes", new Vector3(0, 0.1533 * hu, 0), {}, () => w.put(N, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.06, 0.158], [x * 0.088, 0.152]]), leaf(0.02 * hu), e, rx, 8)));
    w.part(N, "eyes", new Vector3(0, 0.159 * hu, 0), {}, () => w.put(N, w.ink, stroke(head, F([[x * 0.085, 0.153], [x * 0.1, 0.165]]), leaf(0.008 * hu), e, rx, 4)));
    w.put(N, w.walnut, stroke(head, F([[x * 0.035, 0.19], [x * 0.065, 0.198], [x * 0.09, 0.192]]), leaf(0.012 * hu), e, rx, 6));
    w.put(N, w.rouge, blob(head, x * 0.1 * hu, 0.11 * hu, 0.03 * hu, 0.022 * hu, e * 0.7, rx));
  }
  w.put(N, w.rouge, stroke(head, F([[-0.04, 0.085], [0.0, 0.072], [0.04, 0.085]]), leaf(0.022 * hu), e * 1.2, rx, 8));
  w.put(N, w.walnut, blob(head, -0.11 * hu, 0.08 * hu, 0.03 * hu, 0.02 * hu, e * 0.9, rx, 0.35, 3));
  w.ball(N, w.maple, 0.022 * hu, 0, 0.12 * hu, head.r(0.12 * hu) + 0.006 * hu, 8);
  // the hair: parted in the middle, drawn back smooth over the ears into a knot at the nape
  const auburn: Stain = { mat: ctx.mat("wood", new Color3(0.42, 0.12, 0.03), { roughness: 0.36, emissive: new Color3(0.03, 0.008, 0) }), grain: 0.35 };
  w.put(N, auburn, coat(head, (a) => (Math.cos(a) > 0.5 ? 0.215 + 0.008 * Math.sin(a * 9) : 0.05 + 0.02 * Math.sin(a * 5)) * hu, k(0.31 * hu), e * 1.8, 28, 4));
  w.put(N, auburn, turn(new Profile([[0.21, 0.162], [0.25, 0.148], [0.29, 0.104], [0.317, 0.045], [0.326, 0]], hu), 18, 2));
  w.put(N, w.ink, stroke(head, F([[0, 0.31], [0, 0.22]]), k(0.006 * hu), e * 2.6, rx, 4));
  // the braid: two offset rows of beads twisting down her back to her waist, a team ribbon tied at its end and a tuft below
  const pts = [new Vector3(0, 0.14 * hu, -0.15 * hu), new Vector3(0, -0.04 * hu, -0.17 * hu), new Vector3(0.005 * hu, -0.25 * hu, -0.17 * hu), new Vector3(0.0, -0.48 * hu, -0.15 * hu), new Vector3(-0.005 * hu, -0.68 * hu, -0.13 * hu)];
  const bc = spline(pts.map((v) => [v.x, v.y, v.z]), 22);
  bc.forEach((q, j) => {
    if (j > 20) return;
    const r = (0.052 - 0.0015 * j) * hu, side = j % 2 ? 1 : -1;
    w.put(N, auburn, ballGeo(r, 8), at(q[0] + side * r * 0.4, q[1], q[2], 0, 0, side * 0.5, 1, 0.75, 1));
  });
  const end = bc[20];
  w.put(N, w.team, ballGeo(0.03 * hu, 8), at(end[0], end[1] - 0.02 * hu, end[2], 0, 0, 0, 1.6, 0.7, 1));
  for (const x of [-1, 1]) w.put(N, w.team, tube([new Vector3(end[0], end[1] - 0.02 * hu, end[2]), new Vector3(end[0] + x * 0.05 * hu, end[1] - 0.08 * hu, end[2] - 0.02 * hu)], k(0.01 * hu), 4));
  w.put(N, auburn, turn(new Profile([[0, 0.025], [0.04, 0.032], [0.08, 0.012], [0.09, 0]], hu), 10, 2), at(end[0], end[1] - 0.04 * hu, end[2], Math.PI));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.92, bulk: 0.8, headSize: 1.08 }, build: dynamiteThrower };
export default design;
