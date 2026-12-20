import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, sides } from "../shop";

// The big bell: a hulking brute who IS a church bell. A great turned bell for a body, dipped in team enamel, brass at
// the lip, short oak legs stamping out of its mouth and two huge maple arms out of its shoulders. His little scowling
// head sits up where the crown should be, a brass hanging loop on his cap. He has pulled out his own clapper: a huge
// brass ball on a whittled wooden chain, and he whirls it round and round, ringing it off everybody's head.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Lays something built up +Y from a to b */
function along(a: Vector3, b: Vector3): Matrix {
  const d = b.subtract(a).normalize();
  const ax = Vector3.Cross(Vector3.Up(), d);
  const rot = ax.length() < 1e-6 ? (d.y > 0 ? Matrix.Identity() : Matrix.RotationX(Math.PI)) : Matrix.RotationAxis(ax.normalize(), Math.acos(Math.max(-1, Math.min(1, d.y))));
  return rot.multiply(Matrix.Translation(a.x, a.y, a.z));
}

/** One carved chain link: an oval loop in the XY plane, long along Y, centred on the origin */
function link(len: number, wid: number, wire: number): Geo {
  const pts = Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return V(Math.cos(a) * wid, Math.sin(a) * len, 0); });
  return tube(pts, k(wire), 6);
}

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY;

  // ---- the bell: rim low over the thighs, a narrow waist, round shoulders, a flat crown under the head
  const rim = -0.22 * u;
  const bell = new Profile([
    [rim, 0.43 * u], [rim + 0.025 * u, 0.455 * u], [rim + 0.06 * u, 0.44 * u], [rim + 0.12 * u, 0.37 * u], [rim + 0.2 * u, 0.305 * u],
    [0.0, 0.27 * u], [top * 0.6, 0.255 * u], [top * 0.92, 0.25 * u], [top + 0.05 * u, 0.215 * u], [m.torso - 0.02 * u, 0.13 * u], [m.torso + 0.005 * u, 0],
  ]);
  w.put(b.torso, w.oak, turn(bell, 26, 3));
  // the dark inside of the mouth, seen between the legs
  w.put(b.torso, w.walnut, turn(new Profile([[rim + 0.05 * u, 0.39 * u], [rim + 0.07 * u, 0.34 * u], [rim + 0.09 * u, 0]]), 24, 1));
  // the enamel dip: the whole bell from the lip up to the shoulders in one piece, a wavy chipped edge under the crown
  const dip = (a: number) => top * 0.8 + (0.025 * Math.sin(a * 3 + 1) + 0.012 * Math.sin(a * 7)) * u;
  w.put(b.torso, w.team, coat(bell, k(rim + 0.06 * u), dip, 0.014 * u, 30, 8));
  w.put(b.torso, w.oak, blob(bell, 0.13 * u, 0.1 * u, 0.04 * u, 0.026 * u, 0.02 * u, 0.27 * u, 0.25, 3));
  w.put(b.torso, w.oak, blob(bell, -0.55 * u, -0.06 * u, 0.03 * u, 0.04 * u, 0.02 * u, 0.27 * u, 0.25, 6));
  w.put(b.torso, w.oak, blob(bell, 0.95 * u, 0.2 * u, 0.035 * u, 0.025 * u, 0.02 * u, 0.27 * u, 0.25, 9));
  // the crack: a walnut zigzag split up the front from the lip, and a shorter one at the back
  w.put(b.torso, w.walnut, stroke(bell, [[-0.03 * u, rim + 0.03 * u], [0.02 * u, rim + 0.1 * u], [-0.03 * u, rim + 0.17 * u], [0.025 * u, rim + 0.24 * u], [-0.01 * u, rim + 0.3 * u]], (t) => (0.042 - 0.026 * t) * u, 0.026 * u, 0.4 * u, 16));
  w.put(b.torso, w.walnut, stroke(bell, [[Math.PI * 0.4 * u + 0.03 * u, rim + 0.03 * u], [Math.PI * 0.4 * u - 0.02 * u, rim + 0.1 * u], [Math.PI * 0.4 * u + 0.02 * u, rim + 0.17 * u]], (t) => (0.036 - 0.022 * t) * u, 0.026 * u, 0.4 * u, 10));
  // brass: a heavy lip and a bead round the shoulder
  w.put(b.torso, w.brass, coat(bell, k(rim - 0.002 * u), k(rim + 0.06 * u), 0.018 * u, 30, 2));
  w.put(b.torso, w.brass, coat(bell, k(top + 0.0 * u), k(top + 0.03 * u), 0.012 * u, 24, 1));
  // the yoke the arms hang from, hidden inside the shoulders
  w.put(b.torso, w.walnut, turn(new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.6, 0.07 * u], [m.shoulderX * 0.6, 0.07 * u], [m.shoulderX, 0.06 * u]]), 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.1, 0.16], [0, 0.2], [0.06, 0.18]], u), 16, 2));

  for (const s of lr) {
    // great bulging arms, the forearms thicker than the upper arms, leather cuffs
    w.limb(s.sh, m.upperArm, 0.09 * u, 0.075 * u, w.maple, w.walnut, 0.1 * u);
    w.put(s.sh, w.oak, turn(new Profile([[-0.12, 0.1], [-0.07, 0.125], [0.0, 0.125], [0.06, 0.09], [0.09, 0]], u), 16, 2), at(s.sx * 0.02 * u, 0, 0, 0, 0, -s.sx * 0.3));
    const fa = w.limb(s.el, m.foreArm, 0.095 * u, 0.08 * u, w.maple, w.walnut, 0.085 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.55), 0.014 * u, 14, 3));
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.6), k(-m.foreArm * 0.55), 0.02 * u, 14, 1));
    w.fist(s.ha, 0.1 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.1 * u, 0.085 * u, w.oak, w.walnut, 0.11 * u);
    w.limb(s.kn, m.shin - 0.06 * u, 0.09 * u, 0.075 * u, w.maple, w.walnut, 0.095 * u);
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.1 * u, w.walnut, w.ink);
  }

  // ---- the head: a small bullet of a head on the crown, a scowl and a gap-toothed snarl, under an enamel cap
  const hu = u * 0.95;
  const head = new Profile([[-0.05, 0.08], [-0.02, 0.13], [0.06, 0.16], [0.15, 0.158], [0.22, 0.14], [0.28, 0.08]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.16 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // one heavy brow bar each side, slanting down to the nose, and slit eyes under it
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.172], [x * 0.06, 0.188], [x * 0.11, 0.2]]), leaf(0.04 * hu), e * 1.4, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1513 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.06, 0.154], [x * 0.09, 0.15]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.11 * hu, 0.026 * hu, 0.018 * hu, e * 0.7, rx));
  }
  // a squashed boxer's nose and a snarl with two teeth showing
  w.put(b.neck, w.rouge, blob(head, 0, 0.122 * hu, 0.03 * hu, 0.022 * hu, e * 1.6, rx));
  w.put(b.neck, w.ink, blob(head, 0, 0.072 * hu, 0.07 * hu, 0.026 * hu, e, rx, 0.08, 2));
  for (const x of [-0.028, 0.03]) w.put(b.neck, w.ivory, blob(head, x * hu, 0.08 * hu, 0.014 * hu, 0.012 * hu, e * 1.7, rx));
  // the cap: a small enamel bell crown, a brass loop on top for hanging him from the belfry
  const cap = new Profile([[0.17, 0.165], [0.18, 0.172], [0.21, 0.16], [0.26, 0.135], [0.3, 0.09], [0.315, 0.04], [0.32, 0]], hu);
  const capM = at(0, 0, -0.01 * hu, -0.1);
  w.put(b.neck, w.team, turn(cap, 22, 2), capM);
  w.put(b.neck, w.brass, coat(cap, k(0.165 * hu), k(0.185 * hu), 0.008 * hu, 22, 1), capM);
  const loop = Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI; return V(Math.cos(a) * 0.07 * hu, 0.3 * hu + Math.sin(a) * 0.09 * hu, 0); });
  w.put(b.neck, w.brass, tube(loop, k(0.022 * hu), 8), capM);

  // ---- the clapper: a whittled walnut chain out of the right fist, the big brass ball on its end
  const rh = lr[1].ha;
  const L = 0.34 * u, R = 0.24 * u;
  // out of the bottom of the fist, then sagging out to his right so at rest the ball sits on the ground beside him
  const c0 = V(0, -0.03 * u, 0), c1 = V(0, -0.13 * u, 0), cd = V(0.45, -0.86, -0.42).normalize(), c2 = c0.add(cd.scale(L));
  const path = (t: number) => c0.scale((1 - t) * (1 - t)).add(c1.scale(2 * t * (1 - t))).add(c2.scale(t * t));
  const ll = 0.065 * u, lw = 0.046 * u, wire = 0.022 * u, n = 4;
  for (let j = 0; j < n; j++) {
    const t0 = j / n, t1 = (j + 1) / n, a = path(t0), c = path(t1);
    const mid = Vector3.Lerp(a, c, 0.5), d = c.subtract(a).normalize();
    const M = Matrix.RotationY(j % 2 ? Math.PI / 2 : 0).multiply(along(mid, mid.add(d)));
    w.put(rh, w.walnut, link(ll, lw, wire), M);
  }
  const end = path(1), dir = end.subtract(path(0.9)).normalize();
  // the clapper's eye and stem, then the ball
  const BM = along(end.subtract(dir.scale(0.02 * u)), end.add(dir));
  w.put(rh, w.brass, turn(new Profile([[0, 0.03], [0.02, 0.04], [0.06, 0.05], [0.09, 0.07]], u), 12, 2), BM);
  const bc = end.add(dir.scale(R + 0.05 * u));
  const BB = along(bc, bc.add(dir));
  const ball = new Profile([[-R, 0], [-R * 0.7, R * 0.72], [0, R], [R * 0.7, R * 0.72], [R * 0.95, R * 0.32], [R, 0]]);
  w.put(rh, w.brass, turn(ball, 20, 4), BB);
  // a team enamel band round its belly
  w.put(rh, w.team, coat(ball, k(-0.075 * u), k(0.075 * u), 0.008 * u, 24, 2), BB);
  // and two enamel hoops crossing over its poles, so it reads round from any side
  for (const ry of [0, Math.PI / 2]) {
    const hoop = Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return V(Math.sin(a) * (R + 0.004 * u), Math.cos(a) * (R + 0.004 * u), 0); });
    w.put(rh, w.team, tube(hoop, k(0.03 * u), 6), Matrix.RotationY(ry + Math.PI / 4).multiply(BB));
  }
  // the first link sits inside the fist: a brass ferrule round the knuckles
  w.put(rh, w.brass, tube([V(0, 0.02 * u, 0), V(0, -0.05 * u, 0)], k(0.03 * u), 8));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.4, bulk: 1.35, headSize: 0.85, legLength: 0.95 }, build };
export default design;
