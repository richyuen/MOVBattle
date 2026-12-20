import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides, roundRect } from "../shop";

// The sun-crane architect: a stout old master builder in a long enamel frock coat who carries a little builder's
// crane strapped to his back. Its enamel jib reaches out over his beret, and from its pulley the sun itself hangs
// on a rope: a blazing rayed ball with a sleepy painted face, swung out ahead of him to be lowered onto whoever he
// points his brass dividers at. A rolled plan is tucked in his other fist.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Lays something built up +Y from a towards d */
function along(a: Vector3, d: Vector3): Matrix {
  const n = d.normalize();
  const ax = Vector3.Cross(Vector3.Up(), n);
  const rot = ax.length() < 1e-6 ? (n.y > 0 ? Matrix.Identity() : Matrix.RotationX(Math.PI)) : Matrix.RotationAxis(ax.normalize(), Math.acos(Math.max(-1, Math.min(1, n.y))));
  return rot.multiply(Matrix.Translation(a.x, a.y, a.z));
}

function architect(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const sun: Stain = { mat: ctx.mat("wood", new Color3(1, 0.76, 0.2), { roughness: 0.25, emissive: new Color3(0.8, 0.45, 0.06) }), grain: 0 };

  // ---- the frock coat: long enamel skirts to the shin, ivory hem, an ivory stole with brass suns ----
  const drop = m.hipY - 0.3 * u;
  const sk = new Profile([[-drop, 0.27 * u], [-drop + 0.02 * u, 0.28 * u], [-drop * 0.55, 0.24 * u], [-drop * 0.2, 0.2 * u], [0.02 * u, 0.18 * u], [0.07 * u, 0.16 * u]]);
  w.put(b.hip, w.team, turn(sk, 24, 3));
  w.put(b.hip, w.brass, coat(sk, k(-drop + 0.003 * u), k(-drop + 0.05 * u), 0.008 * u, 24, 1));
  const chest = new Profile([[-0.06, 0.17], [0.0, 0.19], [0.12, 0.21], [0.25, 0.215], [top / u - 0.03, 0.19], [top / u + 0.03, 0.12], [top / u + 0.07, 0.07]], u);
  w.put(b.torso, w.team, turn(chest, 22, 3));
  w.put(b.torso, w.leather, coat(chest, k(-0.03 * u), k(0.02 * u), 0.012 * u, 22, 1));
  // the stole: two ivory bands down the front from the collar to the knees, a brass sun at each end
  const rxC = 0.2 * u;
  for (const x of [-1, 1]) {
    w.put(b.torso, w.ivory, stroke(chest, [[x * 0.035 * u, (top / u + 0.05) * u], [x * 0.06 * u, 0.25 * u], [x * 0.06 * u, -0.05 * u]], k(0.05 * u), 0.012 * u, rxC, 10));
    w.put(b.hip, w.ivory, stroke(sk, [[x * 0.06 * u, 0.03 * u], [x * 0.065 * u, -drop * 0.5], [x * 0.07 * u, -drop * 0.78]], k(0.05 * u), 0.008 * u, 0.22 * u, 10));
    const sy = -drop * 0.72, sz = sk.r(sy) + 0.02 * u;
    const rays: Pt[] = Array.from({ length: 16 }, (_, j): Pt => { const a = (j / 16) * Math.PI * 2, rr = (j % 2 ? 0.03 : 0.05) * u; return [Math.cos(a) * rr, Math.sin(a) * rr]; });
    w.put(b.hip, w.brass, plate(rays, 0.014 * u, 0.005 * u), at(x * 0.07 * u, sy, sz, -0.25, x * 0.35));
  }
  for (const y of [0.04, 0.12, 0.2]) w.ball(b.torso, w.brass, 0.02 * u, 0, y * u, chest.r(y * u) + 0.004 * u, 8);
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.08, 0.15], [0.0, 0.18], [0.04, 0.17]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.05 * u], [0, 0.06 * u], [m.shoulderX, 0.05 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the crane on his back: a pack frame, a winch, a mast, an enamel jib out over his head ----
  const bz = -chest.r(0.22 * u) - 0.05 * u;
  w.put(b.torso, w.oak, plate(roundRect(0.3 * u, 0.34 * u, 0.04 * u, 2), 0.1 * u, 0.025 * u), at(0, 0.22 * u, bz));
  for (const x of [-1, 1]) w.put(b.torso, w.leather, tube([V(x * 0.1 * u, 0.36 * u, bz + 0.03 * u), V(x * 0.12 * u, top + 0.04 * u, -0.04 * u), V(x * 0.12 * u, top - 0.02 * u, 0.12 * u), V(x * 0.13 * u, 0.2 * u, chest.r(0.2 * u) + 0.005 * u), V(x * 0.15 * u, 0.06 * u, chest.r(0.06 * u))], k(0.016 * u), 6, 14));
  const mz = bz - 0.08 * u, MT = 1.5, mastTop = MT * u, S = lr[0].sx;
  const mast = new Profile([[0.02, 0.05], [0.06, 0.06], [0.1, 0.045], [MT - 0.2, 0.036], [MT - 0.1, 0.042], [MT, 0.042]], u);
  w.put(b.torso, w.walnut, turn(mast, 10, 2), at(0, 0, mz));
  w.put(b.torso, w.walnut, tube([V(0, 0.08 * u, bz), V(0, 0.08 * u, mz)], k(0.03 * u), 8));
  w.put(b.torso, w.walnut, tube([V(0, 0.36 * u, bz), V(0, 0.36 * u, mz)], k(0.03 * u), 8));
  for (const y of [0.5, 0.95, MT - 0.12]) w.put(b.torso, w.brass, coat(mast, k((y - 0.025) * u), k((y + 0.025) * u), 0.008 * u, 10, 1), at(0, 0, mz));
  // the winch drum low on the mast, rope wound on it, a brass crank to the side
  const drumM = at(0, 0.14 * u, mz - 0.07 * u, 0, 0, Math.PI / 2);
  const drum = new Profile([[-0.11, 0.07], [-0.1, 0.075], [-0.085, 0.05], [0.085, 0.05], [0.1, 0.075], [0.11, 0.07]], u);
  w.put(b.torso, w.oak, turn(drum, 14, 1), drumM);
  w.put(b.torso, w.ivory, coat(drum, k(-0.08 * u), k(0.08 * u), 0.012 * u, 14, 2), drumM);
  w.put(b.torso, w.brass, tube([V(0.11 * u, 0.14 * u, mz - 0.07 * u), V(0.16 * u, 0.14 * u, mz - 0.07 * u), V(0.16 * u, 0.04 * u, mz - 0.07 * u), V(0.21 * u, 0.04 * u, mz - 0.07 * u)], k(0.014 * u), 6));
  w.put(b.torso, w.walnut, tube([V(0, 0.14 * u, mz), V(0, 0.14 * u, mz - 0.07 * u)], k(0.02 * u), 6));
  // the jib: an enamel beam from the mast head out past his face, braced from the mast
  const j0 = V(0, mastTop - 0.03 * u, mz), j1 = V(S * 0.56 * u, mastTop + 0.1 * u, 0.55 * u);
  const jd = j1.subtract(j0), jl = jd.length();
  const jib = new Profile([[-0.04, 0.06], [0, 0.072], [0.06, 0.066], [jl / u - 0.08, 0.048], [jl / u - 0.02, 0.045], [jl / u, 0.035]], u);
  w.put(b.torso, w.team, turn(jib, 12, 2), along(j0, jd));
  w.put(b.torso, w.brass, coat(jib, k(-0.04 * u), k(0.03 * u), 0.008 * u, 12, 1), along(j0, jd));
  w.ball(b.torso, w.brass, 0.05 * u, j0.x, j0.y, j0.z, 10);
  const brA = V(0, mastTop - 0.4 * u, mz), brB = j0.add(jd.scale(0.45));
  w.put(b.torso, w.walnut, tube([brA, brB], k(0.022 * u), 6));
  // the pulley at the jib's end and the rope down to the sun
  const pc = j1.add(V(0, -0.05 * u, 0));
  const axle = Vector3.Cross(V(jd.x, 0, jd.z), Vector3.Up()).normalize();
  w.put(b.torso, w.brass, turn(new Profile([[-0.025, 0.06], [-0.02, 0.07], [-0.01, 0.045], [0.01, 0.045], [0.02, 0.07], [0.025, 0.06]], u), 14, 1), along(pc, axle));
  w.put(b.torso, w.walnut, tube([pc.add(axle.scale(-0.035 * u)), pc.add(axle.scale(0.035 * u))], k(0.014 * u), 6));
  const SR = 0.16 * u, sc = V(pc.x, 1.24 * u, pc.z);
  w.put(b.torso, w.ivory, tube([pc, V(sc.x, sc.y + SR * 0.9, sc.z)], k(0.01 * u), 5));
  w.put(b.torso, w.ivory, tube([pc.add(V(0, 0.045 * u, 0)), j0.add(jd.scale(0.5)).add(V(0, 0.06 * u, 0)), j0.add(V(0, 0.06 * u, 0.04 * u)), V(0, 0.2 * u, mz - 0.07 * u)], k(0.008 * u), 4));
  // a brass hook and shackle round the sun
  w.put(b.torso, w.brass, tube(Array.from({ length: 13 }, (_, q) => { const a = (q / 12) * Math.PI * 2; return V(sc.x + Math.sin(a) * (SR + 0.012 * u), sc.y + Math.cos(a) * (SR + 0.012 * u), sc.z); }), k(0.012 * u), 6));

  // ---- the sun: a blazing ball with stubby rays all round and a sleepy, contented face ----
  const ball = new Profile([[-SR, 0], [-SR * 0.6, SR * 0.8], [0, SR], [SR * 0.6, SR * 0.8], [SR, 0]]);
  w.put(b.torso, sun, turn(ball, 20, 4), at(sc.x, sc.y, sc.z));
  const n = 18;
  for (let q = 0; q < n; q++) {
    const yy = 1 - (2 * (q + 0.5)) / n, rr = Math.sqrt(1 - yy * yy), a = q * 2.39996;
    const d = V(Math.sin(a) * rr, yy, Math.cos(a) * rr);
    if (d.z > 0.75) continue;
    const L = (q % 2 ? 0.1 : 0.14) * u;
    w.put(b.torso, sun, turn(new Profile([[0, 0.045 * u], [L * 0.4, 0.03 * u], [L, 0]]), 6, 1), along(sc.add(d.scale(SR * 0.85)), d));
  }
  // a ring of flat rays round the face so it reads as a sun from the front
  for (let q = 0; q < 12; q++) {
    const a = (q / 12) * Math.PI * 2 + 0.26, L = (q % 2 ? 0.11 : 0.16) * u;
    const ray: Pt[] = [[-0.04 * u, 0], [0.04 * u, 0], [0, L]];
    w.put(b.torso, sun, plate(ray, 0.03 * u, 0.01 * u), Matrix.Translation(0, SR * 0.85, -0.02 * u).multiply(Matrix.RotationZ(a)).multiply(Matrix.Translation(sc.x, sc.y, sc.z)));
  }
  const fM = at(sc.x, sc.y, sc.z);
  const sF = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * SR, y * SR]);
  for (const x of [-1, 1]) {
    w.put(b.torso, w.ink, stroke(ball, sF([[x * 0.15, 0.22], [x * 0.35, 0.14], [x * 0.55, 0.22]]), leaf(0.07 * SR), 0.006 * u, SR, 8), fM);
    w.put(b.torso, w.rouge, blob(ball, x * 0.55 * SR, -0.12 * SR, 0.14 * SR, 0.1 * SR, 0.006 * u, SR), fM);
  }
  w.put(b.torso, w.ink, stroke(ball, sF([[-0.32, -0.28], [0, -0.45], [0.32, -0.28]]), leaf(0.08 * SR), 0.006 * u, SR, 10), fM);

  // ---- arms and legs ----
  for (const s of lr) {
    const ua = w.limb(s.sh, m.upperArm, 0.06 * u, 0.05 * u, w.maple, w.walnut, 0.068 * u);
    w.put(s.sh, w.team, coat(ua, k(-m.upperArm * 0.9), k(-0.02 * u), 0.012 * u, 14, 3));
    const fa = w.limb(s.el, m.foreArm, 0.052 * u, 0.046 * u, w.maple, w.walnut, 0.056 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.55), k(-0.03 * u), 0.012 * u, 14, 3));
    const cuff = new Profile([[-m.foreArm * 0.75, 0.085 * u], [-m.foreArm * 0.7, 0.09 * u], [-m.foreArm * 0.55, 0.075 * u]]);
    w.put(s.el, w.ivory, turn(cuff, 14, 1));
    w.fist(s.ha, 0.06 * u, s.sx, w.maple);
    w.limb(s.kn, m.shin - 0.05 * u, 0.056 * u, 0.05 * u, w.maple, w.walnut, 0.06 * u);
    w.clog(s.kn, 0.085 * u, 0.15 * u, 0.09 * u, w.walnut, w.ink);
  }

  // ---- head: a round jolly bead, squinting through brass spectacles, ivory mutton-chops, an enamel beret ----
  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.1], [0.08, 0.158], [0.17, 0.165], [0.26, 0.14], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.162 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // eyes squeezed into happy arcs against the glare
    w.part(b.neck, "eyes", new Vector3(0, 0.154 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.058, 0.162], [x * 0.088, 0.15]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.oak, stroke(head, F([[x * 0.02, 0.19], [x * 0.065, 0.205], [x * 0.115, 0.19]]), tail(0.04 * hu), e * 2.2, rx, 10));
    const ring: Vector3[] = [];
    for (let j = 0; j <= 14; j++) { const a = (j / 14) * Math.PI * 2; ring.push(V(x * 0.058 * hu + Math.cos(a) * 0.036 * hu, 0.156 * hu + Math.sin(a) * 0.032 * hu, 0)); }
    w.put(b.neck, w.brass, tube(ring.map((p) => { const q = head.r(p.y) + 0.014 * hu, a = p.x / rx; return V(Math.sin(a) * q, p.y, Math.cos(a) * q); }), k(0.006 * hu), 5));
    // mutton-chop whiskers and a moustache
    w.put(b.neck, w.oak, blob(head, x * 0.125 * hu, 0.09 * hu, 0.045 * hu, 0.07 * hu, e * 2.5, rx, 0.15, 3));
    w.put(b.neck, w.oak, stroke(head, F([[x * 0.005, 0.085], [x * 0.05, 0.09], [x * 0.1, 0.075]]), tail(0.04 * hu), e * 2.4, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.09 * hu, 0.115 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  w.ball(b.neck, w.rouge, 0.03 * hu, 0, 0.115 * hu, head.r(0.115 * hu) + 0.01 * hu, 8);
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.05], [0, 0.04], [0.03, 0.05]]), leaf(0.012 * hu), e, rx, 6));
  // ivory hair round the back under the beret
  w.put(b.neck, w.oak, coat(head, (a) => (Math.cos(a) > 0.5 ? 0.24 : 0.1 + 0.04 * Math.sin(a * 7)) * hu, k(0.3 * hu), e * 2.2, 28, 4));
  const beret = new Profile([[0, 0.15], [0.015, 0.2], [0.04, 0.215], [0.07, 0.19], [0.09, 0.12], [0.1, 0]], hu);
  const bM = at(0.02 * hu, 0.27 * hu, -0.01 * hu, -0.12, 0, -0.2);
  w.put(b.neck, w.team, turn(beret, 22, 2), bM);
  w.put(b.neck, w.walnut, coat(beret, k(0), k(0.018 * hu), 0.006 * hu, 22, 1), bM);
  w.put(b.neck, w.brass, turn(new Profile([[0.09, 0.02], [0.11, 0.022], [0.13, 0]], hu), 8, 1), bM);

  // ---- left fist: big brass dividers, legs apart, pointing out at the target ----
  const LH = lr[0].ha, RH = lr[1].ha;
  const D = held(0, 0);
  w.put(LH, w.brass, turn(new Profile([[-0.12, 0], [-0.1, 0.025], [0.06, 0.022], [0.08, 0.03]], u), 8, 2), D);
  w.put(LH, w.brass, ballGeo(0.045 * u, 10), at(0, 0.1 * u, 0).multiply(D));
  for (const x of [-1, 1]) w.put(LH, w.brass, tube([V(x * 0.01 * u, 0.12 * u, 0), V(x * 0.09 * u, 0.42 * u, 0), V(x * 0.11 * u, 0.5 * u, 0)], (t) => (0.018 - 0.014 * t) * u, 6), D);
  w.put(LH, w.walnut, tube([V(-0.06 * u, 0.3 * u, 0), V(0.06 * u, 0.3 * u, 0)], k(0.008 * u), 4), D);
  // ---- right fist: a rolled plan, tied with an enamel ribbon ----
  const roll = new Profile([[-0.22, 0.05], [-0.215, 0.055], [0.215, 0.055], [0.22, 0.05]], u);
  const rM = at(0, 0, 0, 0, 0, Math.PI / 2).multiply(Matrix.Translation(0, -0.01 * u, 0.02 * u));
  w.put(RH, w.ivory, turn(roll, 12, 1), rM);
  for (const y of [-0.14, 0.14]) w.put(RH, w.team, coat(roll, k((y - 0.025) * u), k((y + 0.025) * u), 0.006 * u, 12, 1), rM);
  w.put(RH, w.ink, coat(roll, k(0.2 * u), k(0.21 * u), 0.004 * u, 12, 1), rM);
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.15 }, build: architect };
export default design;
