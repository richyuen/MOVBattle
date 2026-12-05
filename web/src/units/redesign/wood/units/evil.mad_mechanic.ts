import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, roundRect, sides } from "../shop";

// The mad mechanic: a tin-toy tinker who wound himself up and never stopped. His body is a round tin toy, riveted
// and dipped in enamel, with a giant brass wind-up key in his side; his hair stands straight out in wild ink
// spikes, a jeweller's loupe is screwed into one eye and he grins with every tooth. A leather apron of spanners hangs
// off his belly. In his fists he carries his own invention: round black bombs, each with its own little wind-up key
// and a fizzing fuse.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function bombFrame(ctx: DesignContext, hand: TransformNode) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "bomb" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.Translation(0, -0.04 * ctx.m.s, 0.13 * ctx.m.s) };
  const g = 1 / node.scaling.y;
  return { node, G: Matrix.Scaling(g, g, g) };
}

function windBomb(w: Workshop, spark: Stain, node: TransformNode, M: Matrix, r: number, lit: boolean, fine: boolean): void {
  const sg = fine ? 14 : 10;
  const ball = new Profile([[-r, 0], [-r * 0.7, r * 0.72], [0, r], [r * 0.7, r * 0.72], [r, 0]]);
  w.put(node, w.ink, turn(ball, sg, fine ? 3 : 2), M);
  w.put(node, w.team, coat(ball, (a) => (-0.2 + 0.05 * Math.sin(a * 3)) * r, (a) => (0.2 + 0.05 * Math.sin(a * 3 + 1)) * r, 0.04 * r, sg + 2, 2), M);
  // the neck cap and the fuse
  w.put(node, w.brass, turn(new Profile([[r * 0.85, r * 0.45], [r * 1.0, r * 0.42], [r * 1.12, r * 0.36], [r * 1.16, 0]]), sg, 1), M);
  w.put(node, w.ivory, tube([V(0, r * 1.1, 0), V(r * 0.2, r * 1.5, r * 0.05), V(-r * 0.05, r * 1.85, -r * 0.05)], k(r * 0.13), 4, fine ? 6 : 0), M);
  if (lit) w.put(node, spark, ballGeo(r * 0.3, 8), at(-r * 0.05, r * 1.95, -r * 0.05, 0, 0, 0, 1, 1.5, 1).multiply(M));
  // a little wind-up key on its side
  w.put(node, w.brass, tube([V(r * 0.95, 0, 0), V(r * 1.35, 0, 0)], k(r * 0.1), 5), M);
  w.put(node, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return V(r * 1.42, Math.sin(a) * r * 0.25 + r * 0.24 * Math.sign(Math.sin(a)), Math.cos(a) * r * 0.14); }), k(r * 0.08), 5), M);
}

function mechanic(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const T = b.torso, N = b.neck;
  const lens: Stain = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };

  // ---- a round tin-toy belly: enamel above a brass seam, an ivory belly in front, rows of rivets
  const tin = new Profile([[-0.14 * u, 0.0], [-0.12 * u, 0.12 * u], [-0.04 * u, 0.2 * u], [0.08 * u, 0.215 * u], [0.2 * u, 0.19 * u], [top - 0.02 * u, 0.13 * u], [top + 0.04 * u, 0.06 * u], [top + 0.06 * u, 0]]);
  w.put(T, w.team, turn(tin, 26, 3));
  w.put(T, w.ivory, coat(tin, k(-0.135 * u), (a) => (Math.cos(a) > -0.1 ? 0.135 + 0.01 * Math.sin(a * 4) : -0.13) * u, 0.006 * u, 26, 5));
  w.put(T, w.brass, coat(tin, k(0.135 * u), k(0.17 * u), 0.012 * u, 26, 1));
  for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2, y = 0.1 * u, r = tin.r(y) + 0.008 * u; w.ball(T, w.brass, 0.014 * u, Math.sin(a) * r, y, Math.cos(a) * r, 5); }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.07, 0.1], [0.0, 0.12], [0.04, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.035 * u], [0, 0.045 * u], [m.shoulderX, 0.035 * u]]);
  w.put(T, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the leather apron, bowed round the belly, a spanner and a screwdriver in its pocket
  const ay = 0.0, az = tin.r(0.04 * u) + 0.012 * u;
  const bowA = (x: number) => -(x * x) / (2 * 0.22 * u);
  const apron: Pt[] = [[-0.16, 0.14], [0.16, 0.14], [0.17, -0.05], [0.15, -0.2], [0, -0.23], [-0.15, -0.2], [-0.17, -0.05]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(T, w.leather, plate(apron, 0.025 * u, 0.01 * u, bowA), at(0, ay, az - 0.01 * u, -0.25));
  w.put(T, w.walnut, plate(roundRect(0.22 * u, 0.09 * u, 0.02 * u, 2), 0.02 * u, 0.008 * u, bowA), at(0, ay - 0.1 * u, az + 0.02 * u, -0.25));
  // spanner
  const sp = V(0.06 * u, ay - 0.06 * u, az + 0.05 * u);
  w.put(T, w.pewter, tube([sp.add(V(0, -0.04 * u, -0.01 * u)), sp.add(V(0.02 * u, 0.14 * u, 0.03 * u))], k(0.014 * u), 6));
  w.put(T, w.pewter, plate([[-0.035, 0], [-0.035, 0.05], [-0.012, 0.07], [-0.012, 0.035], [0.012, 0.035], [0.012, 0.07], [0.035, 0.05], [0.035, 0]].map(([x, y]): Pt => [x * u, y * u]), 0.016 * u, 0.005 * u), at(sp.x + 0.02 * u, sp.y + 0.14 * u, sp.z + 0.03 * u, -0.25));
  // screwdriver
  const sd = V(-0.07 * u, ay - 0.06 * u, az + 0.04 * u);
  w.put(T, w.team, tube([sd, sd.add(V(-0.01 * u, 0.09 * u, 0.02 * u))], k(0.02 * u), 6));
  w.put(T, w.pewter, tube([sd.add(V(-0.01 * u, 0.09 * u, 0.02 * u)), sd.add(V(-0.02 * u, 0.17 * u, 0.035 * u))], (t) => (0.008 - 0.004 * t) * u, 5));

  // ---- the wind-up key in his side, like any tin toy's: a stout brass shaft out of his flank and a great two-lobed
  // bow standing upright beside him, face to the front, enamel inside a brass rim
  const ks = lr[0].sx, ky = 0.07 * u, kr = tin.r(ky);
  const k0 = V(ks * (kr - 0.03 * u), ky, -0.07 * u), k1 = V(ks * (kr + 0.2 * u), ky, -0.07 * u);
  w.put(T, w.brass, tube([k0, k1], k(0.03 * u), 8));
  w.put(T, w.brass, turn(new Profile([[0, 0.06], [0.03, 0.066], [0.05, 0.045]], u), 12, 1), at(ks * (kr - 0.01 * u), ky, -0.07 * u, 0, 0, -ks * Math.PI / 2));
  const KB = at(k1.x + ks * 0.02 * u, ky, -0.07 * u, 0, -ks * 0.25);
  const lobe = (sy: number, f = 1): Pt[] => Array.from({ length: 18 }, (_, j): Pt => { const a = (j / 18) * Math.PI * 2; return [Math.cos(a) * 0.12 * u * f, sy * 0.2 * u + Math.sin(a) * 0.15 * u * f]; });
  for (const sy of [-1, 1]) {
    w.put(T, w.brass, plate(lobe(sy), 0.04 * u, 0.014 * u), KB);
    w.put(T, w.team, plate(lobe(sy, 0.64), 0.052 * u, 0.012 * u), KB);
  }
  w.put(T, w.brass, plate(roundRect(0.11 * u, 0.2 * u, 0.03 * u, 2), 0.05 * u, 0.014 * u), KB);

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.048 * u, 0.04 * u, w.maple, w.walnut, 0.06 * u);
    // rolled-up leather cuffs over the elbows
    w.put(s.sh, w.leather, turn(new Profile([[-m.upperArm + 0.0, 0.055 * u], [-m.upperArm + 0.04 * u, 0.06 * u], [-m.upperArm + 0.08 * u, 0.05 * u]]), 12, 1));
    const fa = w.limb(s.el, m.foreArm, 0.044 * u, 0.038 * u, w.maple, w.walnut, 0.048 * u);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.78), k(-m.foreArm * 0.7), 0.008 * u, 12, 1));
    w.fist(s.ha, 0.058 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.058 * u, 0.048 * u, w.walnut, w.walnut, 0.064 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.05 * u);
    // striped team socks
    for (let j = 0; j < 3; j++) w.put(s.kn, w.team, coat(sh, k(-m.shin * (0.88 - j * 0.13)), k(-m.shin * (0.82 - j * 0.13)), 0.006 * u, 12, 1));
    w.clog(s.kn, 0.075 * u, 0.15 * u, 0.08 * u, w.leather, w.walnut);
    // a bomb in each fist; the right one is lit
    const { node, G } = bombFrame(ctx, s.ha);
    windBomb(w, lens, node, G, 0.12 * u, s === lr[1], true);
  }

  // ---- head: a big round bead, a manic grin, the loupe screwed in, hair standing out in spikes
  const hu = u * 1.2;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.162], [0.15, 0.175], [0.24, 0.15], [0.32, 0]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.175 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // left eye wide open in a thin ring, the right under the loupe; brows shot up
  w.put(N, w.ink, stroke(head, F([[-0.035, 0.155], [-0.06, 0.168], [-0.09, 0.155]]), leaf(0.016 * hu), e, rx, 8));
  w.put(N, w.ink, stroke(head, F([[-0.03, 0.2], [-0.065, 0.225], [-0.1, 0.215]]), tail(0.022 * hu), e, rx, 8));
  w.put(N, w.ink, stroke(head, F([[0.03, 0.205], [0.065, 0.225], [0.1, 0.235]]), tail(0.022 * hu), e, rx, 8));
  for (const x of [-1, 1]) w.put(N, w.rouge, blob(head, x * 0.11 * hu, 0.095 * hu, 0.028 * hu, 0.02 * hu, e * 0.7, rx));
  // the grin, ear to ear, a row of ivory teeth
  w.put(N, w.ink, stroke(head, F([[-0.095, 0.095], [-0.05, 0.052], [0.05, 0.052], [0.095, 0.095]]), leaf(0.045 * hu), e, rx, 12));
  w.put(N, w.ivory, stroke(head, F([[-0.065, 0.075], [0, 0.066], [0.065, 0.075]]), leaf(0.018 * hu), e * 1.6, rx, 10));
  // the loupe: a brass tube out of the right eye on a leather strap
  const ex = 0.062 * hu, ey = 0.16 * hu, ez = head.r(ey);
  const la = ex / rx;
  const base = V(Math.sin(la) * ez, ey, Math.cos(la) * ez);
  w.put(N, w.brass, tube([base.scale(0.95), base.add(V(0.005 * hu, 0, 0.09 * hu))], (t) => (0.045 + 0.012 * t) * hu, 12));
  w.put(N, lens, turn(new Profile([[0, 0.05], [0.006, 0.048], [0.012, 0]], hu), 12, 1), at(base.x + 0.005 * hu, base.y, base.z + 0.09 * hu, Math.PI / 2));
  w.put(N, w.leather, coat(head, (a) => (0.15 + 0.03 * Math.cos(a)) * hu, (a) => (0.18 + 0.03 * Math.cos(a)) * hu, e * 1.2, 26, 1));
  // wild ink hair: a cap and spikes shooting outward
  w.put(N, w.ink, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.25 : Math.cos(a) > -0.3 ? 0.14 : 0.04) * hu, k(0.32 * hu), e, 28, 4));
  const spikes = 13;
  for (let j = 0; j < spikes; j++) {
    const a = (j / spikes) * Math.PI * 2 + 0.2, front = Math.cos(a) > 0.5;
    const y0 = (front ? 0.28 : 0.2 + 0.05 * Math.sin(j * 2.1)) * hu, r0 = head.r(y0) * 0.8;
    const len = (0.17 + 0.05 * Math.sin(j * 3.7)) * hu, up = front ? 0.9 : 0.35 + 0.2 * Math.sin(j * 1.3);
    const dir = V(Math.sin(a), up, Math.cos(a)).normalize();
    const p0 = V(Math.sin(a) * r0, y0, Math.cos(a) * r0);
    w.put(N, w.ink, tube([p0, p0.add(dir.scale(len * 0.55)).add(V(0, 0.02 * hu, 0)), p0.add(dir.scale(len))], (t) => (0.04 * (1 - t) + 0.004) * hu, 5));
  }
  // a crown spike or two straight up
  for (const [x, z] of [[0.02, 0.0], [-0.04, -0.05]]) w.put(N, w.ink, tube([V(x * hu, 0.3 * hu, z * hu), V(x * 1.5 * hu, 0.48 * hu, z * hu)], (t) => (0.035 * (1 - t) + 0.004) * hu, 5));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.95, bulk: 0.9, legLength: 0.9 }, build: mechanic };
export default design;
