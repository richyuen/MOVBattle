import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, held, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The dynamite thrower: the kid who has already blown himself up once today. A skinny little peg in a team-enamel vest
// burnt to a ragged hem, soot all over, his eyebrows gone and his hair blasted into a frizzled starburst that is still
// smoking. He holds one fat stick of dynamite up with its fuse spitting sparks, and keeps two more stuck in his belt.
// Plain wood, no armour: the cheapest thing on the field, and the most likely to go off.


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
  const lr = sides(ctx);

  // ---- a skinny peg of a body; the vest dipped over it is burnt off in a ragged hem
  const bod = new Profile([[-0.12 * u, 0.11 * u], [-0.06 * u, 0.125 * u], [0.1 * u, 0.12 * u], [0.24 * u, 0.115 * u], [top - 0.03 * u, 0.115 * u], [top + 0.03 * u, 0.08 * u], [top + 0.07 * u, 0.04 * u]]);
  w.put(b.torso, w.maple, turn(bod, 20, 3));
  const hem = (a: number) => (-0.13 + 0.06 * Math.abs(Math.sin(a * 3.5)) + 0.025 * Math.abs(Math.sin(a * 9 + 1))) * u;
  w.put(b.torso, w.team, coat(bod, hem, (a) => top + (0.04 + 0.006 * Math.sin(a * 5)) * u, 0.012 * u, 40, 8));
  // the vest hangs open down the front over the bare shirt
  w.put(b.torso, w.ivory, stroke(bod, [[0, 0.02 * u], [0.005 * u, 0.16 * u], [0, top - 0.02 * u]], (t) => (0.05 + 0.03 * t) * u, 0.02 * u, 0.12 * u, 10));
  // soot and scorch marks
  for (const [x, y, s] of [[0.06, 0.08, 4], [-0.1, 0.25, 7], [0.3, 0.02, 2], [0.42, 0.2, 9], [-0.32, 0.12, 3]]) w.put(b.torso, w.walnut, blob(bod, x * u, y * u, 0.035 * u, 0.028 * u, 0.02 * u, 0.12 * u, 0.35, s));
  // a rope belt with two spare sticks pushed through it, one each side
  w.put(b.torso, w.leather, coat(bod, k(-0.085 * u), k(-0.055 * u), 0.022 * u, 22, 1));
  for (const s of lr) {
    const a = s.sx * 0.75, R = bod.r(-0.07 * u) + 0.045 * u;
    stick(w, b.torso, at(Math.sin(a) * R, -0.04 * u, Math.cos(a) * R, -0.15, 0, -s.sx * 0.25), 0.036 * u, 0.25 * u, false, false);
  }
  // a little open crate on his back on two rope straps, three spare sticks fanned out of it
  const crate = new Profile([[0, 0.11], [0.01, 0.12], [0.17, 0.12], [0.18, 0.11]], u);
  const CM = at(0, 0.08 * u, -bod.r(0.2 * u) - 0.085 * u, -0.12, Math.PI / 4);
  w.put(b.torso, w.oak, turn(crate, 4, 1), CM);
  w.put(b.torso, w.team, coat(crate, k(0.05 * u), k(0.12 * u), 0.008 * u, 4, 1), CM);
  for (const [x, rz] of [[-0.05, 0.35], [0, 0.05], [0.05, -0.3]]) {
    stick(w, b.torso, at(x * u, 0.22 * u, -bod.r(0.2 * u) - 0.09 * u, -0.25, 0, rz), 0.034 * u, 0.24 * u, false, false);
  }
  for (const s of lr) {
    const x = s.sx * 0.06 * u;
    w.put(b.torso, w.leather, tube([new Vector3(x, 0.12 * u, -bod.r(0.12 * u) - 0.02 * u), new Vector3(x * 1.2, top + 0.05 * u, -0.05 * u), new Vector3(x * 1.3, top + 0.05 * u, 0.04 * u), new Vector3(x * 1.2, top - 0.08 * u, bod.r(top - 0.08 * u) + 0.012 * u)], k(0.013 * u), 5, 10));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.115], [0.02, 0.125], [0.05, 0.11]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [-m.shoulderX * 0.6, 0.046 * u], [0, 0.042 * u], [m.shoulderX * 0.6, 0.046 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // vest armholes, frayed
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.55, 0.05 * u], [-m.upperArm * 0.3, 0.055 * u], [-0.01 * u, 0.06 * u], [0.04 * u, 0.03 * u]]), 12, 2));
    w.limb(s.el, m.foreArm, 0.037 * u, 0.032 * u, w.maple, w.walnut, 0.04 * u);
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    // patched walnut trousers rolled up, bare maple ankles, big floppy leather boots
    w.limb(s.hp, m.thigh, 0.058 * u, 0.048 * u, w.walnut, w.walnut, 0.062 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.042 * u, 0.038 * u, w.maple, w.walnut, 0.048 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.3), k(-0.02 * u), 0.01 * u, 12, 2));
    w.clog(s.kn, 0.07 * u, 0.15 * u, 0.075 * u, w.leather, w.walnut);
  }
  // the lit stick, held up in the right hand on the game's dynamite node
  stick(w, lr[1].ha, Matrix.Translation(0, 0.1 * u, 0).multiply(at(0, 0, 0.05 * u, 0.7, 0, -lr[1].sx * 0.5)), 0.052 * u, 0.46 * u, true, true);

  // ---- head: a round bead, sooty, no eyebrows, a stunned little O of a mouth, hair blasted into a smoking starburst
  const hu = u * 1.18, N = b.neck;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.16], [0.15, 0.172], [0.23, 0.15], [0.3, 0.06], [0.31, 0]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.172 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // blinking dazed slits, slanting down at the outside
    w.put(N, w.ink, stroke(head, F([[x * 0.028, 0.158], [x * 0.058, 0.152], [x * 0.09, 0.14]]), leaf(0.016 * hu), e, rx, 8));
    // where the eyebrows used to be: two little singed stubs
    w.put(N, w.walnut, stroke(head, F([[x * 0.04, 0.195], [x * 0.08, 0.2]]), leaf(0.018 * hu), e, rx, 6));
    // soot over the cheeks
    w.put(N, w.walnut, blob(head, x * 0.1 * hu, 0.11 * hu, 0.04 * hu, 0.03 * hu, e * 0.8, rx, 0.3, x > 0 ? 3 : 6));
  }
  w.put(N, w.walnut, blob(head, -0.03 * hu, 0.2 * hu, 0.04 * hu, 0.02 * hu, e * 0.8, rx, 0.3, 4));
  w.put(N, w.ink, blob(head, 0.01 * hu, 0.07 * hu, 0.018 * hu, 0.022 * hu, e, rx));
  w.ball(N, w.rouge, 0.026 * hu, 0, 0.115 * hu, head.r(0.115 * hu) + 0.006 * hu, 8);
  // the blasted hair: a walnut cap with burnt spikes standing out all round, tips charred black
  w.put(N, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.225 : 0.08 + 0.03 * Math.sin(a * 7)) * hu, k(0.31 * hu), e, 30, 4));
  const spikes = 15;
  for (let j = 0; j < spikes; j++) {
    const az = (j / spikes) * Math.PI * 2 + 0.3, el = 0.25 + 0.95 * ((j * 7) % 5) / 5;
    const dir = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * 0.8 - 0.25);
    dir.normalize();
    const c = new Vector3(0, 0.19 * hu, -0.02 * hu), r0 = 0.12 * hu, len = (0.15 + 0.06 * ((j * 3) % 4) / 3) * hu;
    const p0 = c.add(dir.scale(r0)), p1 = c.add(dir.scale(r0 + len * 0.7)), p2 = c.add(dir.scale(r0 + len)).add(new Vector3(0, 0.01 * hu, 0));
    w.put(N, w.walnut, tube([p0, p1], (t) => (0.034 - 0.014 * t) * hu, 5));
    w.put(N, w.ink, tube([p1, p2], (t) => (0.02 - 0.015 * t) * hu, 5));
    // a few tips still glowing like embers
    if (j % 4 === 1) w.put(N, w.flame, ballGeo(0.016 * hu, 6), at(p2.x, p2.y, p2.z));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.88, bulk: 0.8, headSize: 1.1 }, build: dynamiteThrower };
export default design;
