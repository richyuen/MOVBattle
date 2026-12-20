import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, roundRect, sides } from "../shop";

// The little bellhop: a tiny, skinny hotel page in an enamel pillbox cap and a short brass-buttoned jacket, who carries
// a folding paper fan twice his size. Its pleats, enamel and ivory turn about, fan out from a brass rivet in his fist
// over his head; every swing of the arm is a gust that shoves the enemy back. He is all fan and no fight.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// how the fan sits in the fist: leaning out over his shoulder, opened to a third of a circle, a little turned to face out
const LEAN = 1.1, SPREAD = 1.55, UP = 0.25, OUT = 0.4, ROLL = 0, PLEATS = 12;

function bellhop(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- a thin peg body in a short enamel bellboy jacket, two rows of brass buttons ----
  const jac = new Profile([[-0.1, 0.1], [-0.07, 0.112], [0.05, 0.115], [0.18, 0.112], [0.28, 0.105], [0.35, 0.08], [0.4, 0.05], [0.43, 0.04]], u);
  w.put(b.torso, w.maple, turn(jac, 18, 3));
  w.put(b.torso, w.team, coat(jac, (a) => (-0.09 + 0.006 * Math.sin(a * 3)) * u, k(0.36 * u), 0.01 * u, 24, 8));
  // ivory piping at hem and collar
  w.put(b.torso, w.ivory, coat(jac, k(-0.095 * u), k(-0.07 * u), 0.016 * u, 22, 1));
  w.put(b.torso, w.ivory, coat(jac, k(0.34 * u), k(0.39 * u), 0.018 * u, 20, 2));
  for (const x of [-1, 1]) for (const y of [0.02, 0.12, 0.22]) {
    const a = x * 0.32, r = jac.r(y * u) + 0.012 * u;
    w.ball(b.torso, w.brass, 0.016 * u, Math.sin(a) * r, y * u, Math.cos(a) * r, 6);
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.09], [0.02, 0.105], [0.05, 0.09]], u), 14, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.7, 0.036 * u], [0, 0.036 * u], [m.shoulderX * 0.7, 0.036 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.044 * u);
    // little enamel shoulder caps with an ivory fringe edge
    const cap = new Profile([[-0.08, 0.06], [-0.04, 0.072], [0.02, 0.065], [0.05, 0.03], [0.06, 0]], u);
    w.put(s.sh, w.team, turn(cap, 14, 2), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.25));
    w.put(s.sh, w.ivory, coat(cap, k(-0.08 * u), k(-0.065 * u), 0.006 * u, 14, 1), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.032 * u, 0.027 * u, w.maple, w.walnut, 0.036 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.74), 0.008 * u, 12, 1));
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.044 * u, 0.036 * u, w.walnut, w.walnut, 0.05 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    const y0 = -m.shin + 0.03 * u;
    w.put(s.kn, w.ink, turn(new Profile([[-0.05, 0], [-0.04, 0.04], [0.0, 0.045], [0.07, 0.036], [0.12, 0.02], [0.14, 0]], u), 12, 2), at(0, y0, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.7));
  }

  // ---- head: a round bead with a pleased little smile, eyes closed, under a pillbox cap with a chin strap ----
  const hu = u * 1.15;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.15], [0.15, 0.16], [0.24, 0.14], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.16 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.146 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.058, 0.138], [x * 0.088, 0.15]]), leaf(0.018 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.19], [x * 0.06, 0.2], [x * 0.09, 0.192]]), leaf(0.012 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
    // ears that stick out
    w.put(b.neck, w.maple, ballGeo(0.04 * hu, 8), at(x * 0.16 * hu, 0.14 * hu, -0.01 * hu, 0, 0, 0, 0.5, 1, 0.8));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.08], [0.0, 0.066], [0.035, 0.08]]), leaf(0.014 * hu), e, rx, 8));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.22 + 0.03 * Math.cos(a * 5) : 0.14) * hu, k(0.3 * hu), e, 30, 4));
  const pill = new Profile([[0, 0.12], [0.012, 0.128], [0.1, 0.125], [0.112, 0.118], [0.118, 0]], hu);
  const pillM = at(0.03 * hu, 0.24 * hu, 0.0, -0.08, 0, -0.22);
  w.put(b.neck, w.team, turn(pill, 20, 2), pillM);
  w.put(b.neck, w.ivory, coat(pill, k(0.02 * hu), k(0.04 * hu), 0.006 * hu, 20, 1), pillM);
  w.ball(b.neck, w.brass, 0.022 * hu, 0, 0.125 * hu, 0, 8);
  w.put(b.neck, w.ink, tube([V(-0.15 * hu, 0.17 * hu, 0.0), V(-0.1 * hu, 0.04 * hu, 0.08 * hu), V(0, 0.0, 0.12 * hu), V(0.1 * hu, 0.04 * hu, 0.08 * hu), V(0.15 * hu, 0.17 * hu, 0.0)], k(0.008 * hu), 5, 14));

  // ---- the fan: a folding paper fan twice his size, pleats fanned out from a brass rivet in the right fist ----
  const RH = lr[1].ha, sx = lr[1].sx;
  const R = 1.3 * u;
  const fanM = Matrix.RotationZ(-sx * LEAN).multiply(Matrix.RotationX(Math.PI / 2 + UP)).multiply(Matrix.RotationY(sx * OUT)).multiply(Matrix.RotationZ(ROLL));
  const da = SPREAD / PLEATS;
  for (let j = 0; j < PLEATS; j++) {
    const h = da / 2;
    // one pleat: a long wedge with a scalloped outer end
    const P = (a: number, rr: number): Pt => [-Math.sin(a) * rr, Math.cos(a) * rr];
    const ri = R * 0.4;
    const pts: Pt[] = [P(-h, ri), P(-h, R * 0.7)];
    for (let q = 0; q <= 4; q++) pts.push(P(-h + (2 * h * q) / 4, R * (0.955 + 0.045 * Math.sin((q / 4) * Math.PI))));
    pts.push(P(h, R * 0.7), P(h, ri));
    const twist = (j % 2 ? 1 : -1) * 0.22;
    const pm = Matrix.RotationY(twist).multiply(Matrix.RotationZ(-SPREAD / 2 + (j + 0.5) * da)).multiply(fanM);
    w.put(RH, j % 2 ? w.ivory : w.team, plate(pts, 0.012 * u, 0.004 * u), pm);
    // a painted band across each pleat, near the edge
    w.put(RH, j % 2 ? w.team : w.ivory, plate([[-Math.sin(h) * R * 0.86, R * 0.86], [Math.sin(h) * R * 0.86, R * 0.86], [Math.sin(h) * R * 0.8, R * 0.8], [-Math.sin(h) * R * 0.8, R * 0.8]].map(([x, y]): Pt => [x * 0.98, y]), 0.016 * u, 0.003 * u), pm);
  }
  // the ribs: walnut sticks from the rivet to the paper, the two guard sticks heavier and running to the tip
  for (let j = 0; j <= PLEATS; j++) {
    const a = -SPREAD / 2 + j * da, guard = j === 0 || j === PLEATS;
    const len = guard ? R * 1.0 : R * 0.42;
    const d = V(-Math.sin(a), Math.cos(a), 0);
    w.put(RH, w.walnut, tube([d.scale(-0.04 * u), d.scale(len)], (t) => (guard ? 0.016 - t * 0.006 : 0.01) * u, 5), Matrix.Translation(0, 0, guard ? 0.012 * u : -0.006 * u).multiply(fanM));
  }
  // the rivet through the fist and a brass tassel cord hanging from it
  w.put(RH, w.brass, tube([V(0, 0, -0.06 * u), V(0, 0, 0.04 * u)], k(0.024 * u), 10), fanM);
  w.put(RH, w.brass, ballGeo(0.03 * u, 8), Matrix.Translation(0, 0, 0.045 * u).multiply(fanM));
  const tas = [V(0, -0.02 * u, 0.0), V(0.01 * u, -0.08 * u, 0.0), V(0.0, -0.15 * u, 0.0)];
  w.put(RH, w.team, tube(tas, k(0.008 * u), 5, 6), Matrix.Translation(0, 0, 0.045 * u).multiply(fanM));
  w.put(RH, w.team, turn(new Profile([[-0.07, 0.025], [-0.05, 0.03], [0, 0.012], [0.01, 0]], u), 10, 1), Matrix.Translation(0, -0.15 * u, 0.045 * u).multiply(fanM));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.86, bulk: 0.78, headSize: 1.1 }, build: bellhop };
export default design;
