import { Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, onSurface, Workshop, k, leaf, tail, sides } from "../shop";

// The monk: a roly-poly tumbler. His whole body is a weighted round-bottomed toy, brass ballast in the belly, that
// rocks back upright however hard it is knocked. He bounces about on two coil springs for shins, quick little bandaged
// fists up, grinning under a shaven crown. No armour at all: he simply will not stay down.

function monk(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // the tumbler's round bottom, slung from the pelvis: enamel above, a brass ballast band, a walnut weight underneath
  const bowl = new Profile([[-0.27, 0], [-0.25, 0.13], [-0.19, 0.23], [-0.09, 0.285], [0.0, 0.29], [0.06, 0.28]], u);
  w.put(b.hip, w.oak, turn(bowl, 28, 3));
  w.put(b.hip, w.team, coat(bowl, (a) => (-0.17 + 0.012 * Math.sin(a * 3)) * u, k(0.06 * u), 0.012 * u, 30, 6));
  w.put(b.hip, w.brass, coat(bowl, k(-0.205 * u), k(-0.17 * u), 0.016 * u, 28, 1));
  // rocking marks painted round the hips: a pair of ivory arcs each side
  const rxB = 0.29 * u;
  for (const sx of [-1, 1]) for (const d of [0, 0.06]) {
    const c = sx * (Math.PI / 2) * rxB;
    w.put(b.hip, w.ivory, stroke(bowl, [[c - 0.16 * u, (-0.1 - d) * u], [c, (-0.16 - d) * u], [c + 0.16 * u, (-0.1 - d) * u]], leaf(0.022 * u), 0.016 * u, rxB, 12));
  }

  // the chest: the top of the tumbler, enamel robe, an ivory belly disc and sash
  const chest = new Profile([[-0.04, 0.275], [0.06, 0.265], [0.18, 0.225], [0.3, 0.165], [0.38, 0.115], [0.44, 0.07], [0.47, 0.05]], u);
  w.put(b.torso, w.maple, turn(chest, 26, 3));
  w.put(b.torso, w.team, coat(chest, k(-0.04 * u), (a) => (0.39 + 0.01 * Math.sin(a * 5)) * u, 0.012 * u, 28, 7));
  w.put(b.torso, w.ivory, blob(chest, 0, 0.25 * u, 0.1 * u, 0.08 * u, 0.02 * u, 0.22 * u));
  w.put(b.torso, w.ivory, coat(chest, k(-0.03 * u), k(0.02 * u), 0.024 * u, 26, 1));
  // the sash knot and tails on the back
  w.ball(b.torso, w.ivory, 0.04 * u, 0, -0.005 * u, -chest.r(0) - 0.02 * u, 8);
  for (const sx of [-1, 1]) w.put(b.torso, w.ivory, tube([new Vector3(0, -0.005 * u, -chest.r(0) - 0.03 * u), new Vector3(sx * 0.06 * u, -0.12 * u, -0.31 * u), new Vector3(sx * 0.1 * u, -0.24 * u, -0.3 * u)], (t) => (0.026 - t * 0.008) * u, 6, 8));
  // a brushed circle on the back
  const rxC = 0.24 * u, cb = Math.PI * rxC;
  w.put(b.torso, w.ink, stroke(chest, Array.from({ length: 11 }, (_, q): Pt => { const a = (q / 10) * Math.PI * 1.8 + 0.6; return [cb + Math.cos(a) * 0.1 * u, 0.2 * u + Math.sin(a) * 0.09 * u]; }), (t) => (0.03 - t * 0.02) * u, 0.02 * u, rxC, 30));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.7, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.044 * u, w.maple, w.walnut, 0.058 * u);
    const fa = w.limb(s.el, m.foreArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.048 * u);
    // bandaged forearms, wound in a spiral
    for (let j = 0; j < 4; j++) w.put(s.el, w.ivory, coat(fa, (a) => -m.foreArm * (0.82 - j * 0.12) + 0.012 * u * Math.sin(a), (a) => -m.foreArm * (0.76 - j * 0.12) + 0.012 * u * Math.sin(a), 0.01 * u, 12, 1));
    w.fist(s.ha, 0.072 * u, s.sx, w.maple);
    w.put(s.ha, w.ivory, turn(new Profile([[0.02, 0.064], [0.06, 0.07], [0.1, 0.064]], u), 12, 1));
    // a short stub of thigh inside the tumbler
    w.limb(s.hp, m.thigh, 0.055 * u, 0.048 * u, w.oak, w.walnut, 0.06 * u);
    // shins: pewter coil springs round a walnut rod
    w.peg(s.kn, w.walnut, 0.05 * u);
    const y0 = -0.03 * u, y1 = -m.shin + 0.1 * u, turns = 3.5, n = 56, R = 0.058 * u;
    w.put(s.kn, w.walnut, tube([new Vector3(0, 0, 0), new Vector3(0, y1 - 0.02 * u, 0)], k(0.018 * u), 6));
    w.put(s.kn, w.pewter, tube(Array.from({ length: n + 1 }, (_, q) => { const t = q / n, a = t * turns * Math.PI * 2; return new Vector3(Math.sin(a) * R, y0 + (y1 - y0) * t, Math.cos(a) * R); }), k(0.017 * u), 6));
    w.put(s.kn, w.walnut, turn(new Profile([[0, 0.05], [0.02, 0.055], [0.035, 0.045]], u), 12, 1), at(0, y1 - 0.03 * u, 0));
    w.clog(s.kn, 0.07 * u, 0.13 * u, 0.075 * u, w.oak, w.walnut);
  }

  // head: a shaven round bead, a grin, eyes squeezed into happy arcs, six dots on the crown
  const hu = u * 1.24;
  w.put(b.neck, w.walnut, turn(new Profile([[-0.1, 0.065], [-0.03, 0.075], [0.03, 0.06]], u), 14, 2));
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.162], [0.15, 0.175], [0.24, 0.15], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.175 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1433 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.142], [x * 0.06, 0.146], [x * 0.09, 0.142]]), leaf(0.02 * hu), e, rx, 10)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.168], [x * 0.06, 0.18], [x * 0.105, 0.19]]), tail(0.03 * hu), e, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.105 * hu, 0.098 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  // a cocky lopsided grin
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.072], [-0.01, 0.058], [0.03, 0.062], [0.065, 0.088]]), leaf(0.02 * hu), e, rx, 12));
  for (const [x, y] of [[-0.035, 0.29], [0, 0.295], [0.035, 0.29], [-0.035, 0.26], [0, 0.265], [0.035, 0.26]]) { const p = onSurface(head, x * hu, y * hu, 0, rx); w.ball(b.neck, w.walnut, 0.013 * hu, p.x, p.y, p.z, 6); }

  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 0.95, bulk: 1.1 }, build: monk };
export default design;
