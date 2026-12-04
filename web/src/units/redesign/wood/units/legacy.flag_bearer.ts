import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The flag bearer: the hare from the race, signed up as a herald. Long ears laid back flat with speed, buck teeth, a
// team running tunic with an ivory lightning bolt, a white cottontail and little brass wings on his heels. His flag is
// a long swallow-tailed pennant that streams back off the pole as if he were sprinting, ivory arrows on it all
// pointing forward, and a pinwheel spins on the top of the pole. Nobody near him is allowed to dawdle.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The game's own staff node in the right hand (scaled up; the pole runs up its +Y) */
function staffFrame(ctx: DesignContext, hand: TransformNode): { node: TransformNode; G: Matrix } {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "staff" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.Translation(0, 0.27 * ctx.m.s, 0) };
  const g = 1 / (node.scaling.y || 1);
  return { node, G: Matrix.Scaling(g, g, g) };
}

function flagBearer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- a slim body in a team running tunic, an ivory lightning bolt down the front
  const bod = new Profile([[-0.12 * u, 0.1 * u], [-0.06 * u, 0.12 * u], [0.06 * u, 0.115 * u], [0.22 * u, 0.12 * u], [top - 0.03 * u, 0.125 * u], [top + 0.03 * u, 0.085 * u], [top + 0.07 * u, 0.04 * u]]);
  w.put(b.torso, w.maple, turn(bod, 20, 3));
  w.put(b.torso, w.team, coat(bod, (a) => (-0.115 + 0.02 * Math.abs(Math.sin(a * 4))) * u, k(top + 0.05 * u), 0.012 * u, 30, 8));
  const bolt: Pt[] = [[0.03, 0.13], [-0.045, 0.0], [0.0, 0.0], [-0.03, -0.13], [0.05, 0.03], [0.005, 0.03], [0.04, 0.13]].map(([x, y]): Pt => [x * u, y * u]);
  for (const s of [1, -1]) {
    const y = 0.18 * u;
    w.put(b.torso, w.ivory, plate(bolt, 0.02 * u, 0.006 * u, (x) => -(x * x * 3.5) / u), at(0, y, s * (bod.r(y) + 0.016 * u), 0, s < 0 ? Math.PI : 0));
  }
  // a brass-buckled belt
  w.put(b.torso, w.leather, coat(bod, k(-0.07 * u), k(-0.04 * u), 0.024 * u, 22, 1));
  w.put(b.torso, w.brass, plate([[-0.025, -0.02], [0.025, -0.02], [0.025, 0.02], [-0.025, 0.02]].map(([x, y]): Pt => [x * u, y * u]), 0.012 * u, 0.004 * u), at(0, -0.055 * u, bod.r(-0.055 * u) + 0.034 * u));
  w.put(b.hip, w.maple, turn(new Profile([[-0.11, 0], [-0.07, 0.1], [0.02, 0.115], [0.05, 0.1]], u), 16, 2));
  // the cottontail
  w.ball(b.hip, w.ivory, 0.06 * u, 0, -0.04 * u, -0.12 * u, 10);
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.045 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.45, 0.048 * u], [-0.02 * u, 0.058 * u], [0.045 * u, 0.03 * u]]), 12, 1));
    w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    w.fist(s.ha, 0.048 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.055 * u, 0.044 * u, w.maple, w.walnut, 0.06 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.044 * u, 0.036 * u, w.maple, w.walnut, 0.048 * u);
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.82), (a) => -m.shin * (0.62 + 0.04 * Math.sin(a * 3)), 0.008 * u, 12, 2));
    // long hare's feet
    w.clog(s.kn, 0.06 * u, 0.22 * u, 0.06 * u, w.maple, w.walnut);
    // little brass wings at the heels, swept back
    const wing: Pt[] = [[0, 0], [0.02, 0.03], [-0.04, 0.09], [-0.1, 0.11], [-0.08, 0.075], [-0.12, 0.07], [-0.09, 0.04], [-0.12, 0.025], [-0.05, 0.0]].map(([x, y]): Pt => [x * 1.7 * u, y * 1.7 * u]);
    for (const x of [-1, 1]) {
      w.put(s.kn, w.brass, plate(wing, 0.01 * u, 0.003 * u), at(x * 0.05 * u, -m.shin + 0.06 * u, -0.01 * u, 0, -x * 0.25 - Math.PI / 2, 0).multiply(Matrix.Scaling(1, 1, 1)));
    }
  }

  // ---- head: a long hare's bean with buck teeth, a pink nose, whiskers, eager slanted slits, ears laid back
  const hu = u * 1.1, N = b.neck;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.09], [0.06, 0.135], [0.15, 0.14], [0.23, 0.12], [0.29, 0.065], [0.31, 0]], hu);
  const H = at(0, 0, 0.01 * hu, 0.12);
  w.put(N, w.maple, turn(head, 22, 3), H);
  const rx = 0.14 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // eyes slanted up towards the temples, keen
    w.put(N, w.ink, stroke(head, F([[x * 0.03, 0.155], [x * 0.06, 0.16], [x * 0.095, 0.175]]), leaf(0.018 * hu), e, rx, 8), H);
    w.put(N, w.ink, stroke(head, F([[x * 0.025, 0.185], [x * 0.06, 0.195], [x * 0.1, 0.215]]), leaf(0.016 * hu), e, rx, 8), H);
    w.put(N, w.rouge, blob(head, x * 0.09 * hu, 0.1 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx), H);
    // whiskers
    for (const dy of [-0.01, 0.012]) {
      const p0 = V(x * 0.035 * hu, (0.1 + dy) * hu, head.r(0.1 * hu) - 0.01 * hu);
      w.put(N, w.ink, tube([p0, V(x * 0.16 * hu, (0.1 + dy * 3) * hu, p0.z - 0.03 * hu)].map((v) => Vector3.TransformCoordinates(v, H)), (t) => (0.004 - 0.002 * t) * hu, 4));
    }
  }
  w.put(N, w.rouge, ballGeo(0.025 * hu, 8), at(0, 0.115 * hu, head.r(0.115 * hu) + 0.005 * hu).multiply(H));
  // buck teeth under a little split lip
  w.put(N, w.ink, stroke(head, F([[-0.035, 0.085], [-0.015, 0.075], [0, 0.088], [0.015, 0.075], [0.035, 0.085]]), leaf(0.01 * hu), e, rx, 10), H);
  for (const x of [-1, 1]) w.put(N, w.ivory, plate(F([[-0.012, 0], [0.012, 0], [0.012, -0.035], [-0.012, -0.035]]), 0.012 * hu, 0.004 * hu), at(x * 0.0135 * hu, 0.075 * hu, head.r(0.06 * hu) + 0.002 * hu, -0.1).multiply(H));
  // the ears: long, laid back with speed, walnut tips and rouge insides
  const ear: Pt[] = ([[-0.035, 0], [0.035, 0], [0.05, 0.08], [0.048, 0.2], [0.03, 0.3], [0, 0.34], [-0.03, 0.3], [-0.048, 0.2], [-0.05, 0.08]] as Pt[]).map(([px, py]): Pt => [px, py * 1.2]);
  for (const x of [-1, 1]) {
    const eM = at(x * 0.055 * hu, 0.25 * hu, -0.03 * hu, -0.85 + x * 0.1, x * 0.28, -x * 0.2).multiply(H);
    const bow = (px: number) => -(px * px * 8) / hu;
    w.put(N, w.maple, plate(F(ear), 0.028 * hu, 0.01 * hu, bow), eM);
    w.put(N, w.rouge, plate(F(ear.map(([px, py]) => [px * 0.55, py * 0.78 + 0.03])), 0.01 * hu, 0.003 * hu, bow), at(0, 0, 0.011 * hu).multiply(eM));
    w.put(N, w.walnut, plate(F([[-0.035, 0.31], [0.035, 0.31], [0.03, 0.36], [0, 0.415], [-0.03, 0.36]]), 0.034 * hu, 0.01 * hu, bow), eM);
  }

  // ---- the flag: pole up the staff, a pinwheel on top, a long pennant streaming back off the outer side
  const rh = lr[1];
  const { node: sn, G } = staffFrame(ctx, b.rightHand);
  const r = 0.024 * u, y0 = -0.62 * u, y1 = 1.36 * u;
  const pole = new Profile([[y0, 0], [y0 + 0.02 * u, r * 0.8], [y0 + 0.12 * u, r], [y1, r * 0.85]]);
  w.put(sn, w.oak, turn(pole, 10, 2), G);
  w.put(sn, w.brass, coat(pole, k(y0), k(y0 + 0.14 * u), r * 0.25, 10, 2), G);
  // a team-enamel spiral binding up the grip
  w.put(sn, w.team, tube(Array.from({ length: 25 }, (_, j) => { const t = j / 24, a = t * Math.PI * 8; return V(Math.sin(a) * r * 1.05, -0.45 * u + t * 0.3 * u, Math.cos(a) * r * 1.05); }), k(0.008 * u), 5), G);
  w.put(sn, w.brass, turn(new Profile([[0, r], [0.03 * u, r * 1.4], [0.05 * u, r]]), 10, 1), at(0, y1 - 0.02 * u, 0).multiply(G));
  // the pinwheel, facing the front
  const hz = 0.05 * u, hy = y1 + 0.08 * u;
  w.put(sn, w.brass, tube([V(0, y1 + 0.02 * u, 0), V(0, hy, 0), V(0, hy, hz)], k(0.01 * u), 6, 0), G);
  w.put(sn, w.brass, ballGeo(0.026 * u, 10), at(0, hy, hz + 0.02 * u).multiply(G));
  const vane: Pt[] = [[0, 0], [0.24, 0.0], [0.2, 0.08], [0.1, 0.15], [0.0, 0.21]].map(([x, y]): Pt => [x * u, y * u]);
  for (let j = 0; j < 4; j++) {
    const st = j % 2 ? w.ivory : w.team;
    w.put(sn, st, plate(vane, 0.012 * u, 0.004 * u, (x, y) => (x + y) * 0.15), at(0.01 * u, 0.01 * u, 0, 0, 0, (j * Math.PI) / 2).multiply(at(0, hy, hz)).multiply(G));
  }
  // the pennant
  const L = 1.05 * u, Hh = 0.5 * u, sx = rh.sx;
  const pen: Pt[] = [[0, 0], [L * 0.5, -Hh * 0.12], [L, -Hh * 0.25], [L * 0.86, -Hh * 0.5], [L, -Hh * 0.75], [L * 0.5, -Hh * 0.88], [0, -Hh]];
  const wave = (x: number) => 0.045 * u * Math.min(1, Math.abs(x) / (0.25 * u)) * Math.sin((Math.abs(x) / u) * 8.5);
  const PM = at(sx * r * 0.6, y1 - 0.06 * u, 0, 0, sx * 0.6).multiply(G);
  const mir = (p: Pt[]): Pt[] => p.map(([x, y]) => [x * sx, y]);
  w.put(sn, w.team, plate(mir(pen), 0.02 * u, 0.006 * u, (x) => wave(x)), PM);
  // ivory arrows (chevrons) on both faces, pointing at the pole: the way he is going
  const chev: Pt[] = [[0, 0], [0.07, 0.075], [0.11, 0.075], [0.04, 0], [0.11, -0.075], [0.07, -0.075]].map(([x, y]): Pt => [x * 1.3 * u, y * 1.3 * u]);
  for (const cx of [0.14, 0.38, 0.62]) {
    const cy = -Hh * 0.5;
    for (const z of [-1, 1]) w.put(sn, w.ivory, plate(mir(chev), 0.012 * u, 0.004 * u, (x) => wave(x + sx * cx * u)), at(sx * cx * u, cy, z * 0.009 * u).multiply(PM));
  }
  // an ivory hem along the pole edge
  for (const z of [-1, 1]) w.put(sn, w.ivory, plate(mir([[0.01 * u, -0.01 * u], [0.05 * u, -0.012 * u], [0.05 * u, -Hh + 0.012 * u], [0.01 * u, -Hh + 0.01 * u]]), 0.012 * u, 0.004 * u, (x) => wave(x)), at(0, 0, z * 0.009 * u).multiply(PM));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.95, bulk: 0.8, legLength: 1.08, headSize: 1.05 }, build: flagBearer };
export default design;
