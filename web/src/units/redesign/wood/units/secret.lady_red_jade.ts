import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The shuttlecock duelist: a tall, slim swordswoman who wears a shuttlecock for a hat, cork down on her crown and its
// skirt of enamel feathers flaring up, because she goes where a shuttlecock goes: high over the net and straight down
// on someone. Long maple legs whose shins are wound brass springs to bound off, pointed enamel slippers, a fitted
// enamel jacket with an ivory high collar and brass frog buttons, closed proud eyes. A long needle-thin sword raised
// in her right hand with a tassel swinging off the pommel.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function duelist(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the jacket: a slim fitted spindle in enamel, flared into a short peplum at the hip ----
  const coatP = new Profile([[-0.04, 0.105], [0.04, 0.09], [0.14, 0.1], [top / u - 0.03, 0.115], [top / u + 0.02, 0.09], [m.torso / u - 0.02, 0.055]], u);
  w.put(b.torso, w.team, turn(coatP, 22, 3));
  // high ivory collar
  w.put(b.torso, w.ivory, coat(coatP, k(top + 0.0 * u), k(m.torso - 0.01 * u), 0.01 * u, 20, 2));
  // the diagonal front edge with three brass frog buttons
  const rxC = 0.11 * u;
  w.put(b.torso, w.ivory, stroke(coatP, [[0.0, top - 0.0 * u], [0.04 * u, top - 0.08 * u], [0.06 * u, 0.16 * u], [0.05 * u, 0.0]], k(0.02 * u), 0.009 * u, rxC, 12));
  for (const y of [0.06, 0.15, 0.24]) { const yy = y * u, r = coatP.r(yy) + 0.012 * u, a = 0.055 * u / rxC; w.ball(b.torso, w.brass, 0.017 * u, Math.sin(a) * r, yy, Math.cos(a) * r, 8); }
  // the belt
  w.put(b.torso, w.ink, coat(coatP, k(-0.01 * u), k(0.03 * u), 0.012 * u, 20, 1));
  w.put(b.torso, w.brass, plate([[-0.03 * u, -0.025 * u], [0.03 * u, -0.025 * u], [0.03 * u, 0.025 * u], [-0.03 * u, 0.025 * u]], 0.02 * u, 0.006 * u), at(0, 0.01 * u, coatP.r(0.01 * u) + 0.016 * u));
  const pep = new Profile([[-0.16, 0.17], [-0.15, 0.175], [-0.08, 0.14], [0.0, 0.11], [0.04, 0.1]], u);
  w.put(b.hip, w.team, turn(pep, 22, 2));
  w.put(b.hip, w.ivory, coat(pep, (a) => (-0.16 + 0.012 * Math.sin(a * 5)) * u, (a) => (-0.135 + 0.012 * Math.sin(a * 5)) * u, 0.008 * u, 30, 1));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [0, 0.04 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- arms: slim, enamel cuffs ----
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.1, 0.06], [-0.06, 0.065], [0.0, 0.065], [0.04, 0.045], [0.06, 0]], u), 14, 2), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    const cuff = new Profile([[-m.foreArm * 0.88, 0.065 * u], [-m.foreArm * 0.84, 0.07 * u], [-m.foreArm * 0.55, 0.045 * u], [-m.foreArm * 0.35, 0.036 * u]]);
    w.put(s.el, w.team, turn(cuff, 14, 2));
    w.put(s.el, w.ivory, coat(cuff, k(-m.foreArm * 0.88), k(-m.foreArm * 0.83), 0.005 * u, 14, 1));
    void fa;
    w.fist(s.ha, 0.048 * u, s.sx, w.maple);
  }

  // ---- legs: long maple thighs, then brass springs for shins ----
  for (const s of lr) {
    const th = w.limb(s.hp, m.thigh, 0.056 * u, 0.044 * u, w.maple, w.walnut, 0.06 * u);
    w.put(s.hp, w.team, coat(th, k(-m.thigh * 0.95), k(-m.thigh * 0.2), 0.007 * u, 12, 3));
    w.peg(s.kn, w.walnut, 0.05 * u);
    // a turned collar under the knee, the spring, an ankle cup
    const y1 = -0.06 * u, y0 = -m.shin + 0.1 * u;
    w.put(s.kn, w.walnut, turn(new Profile([[y1 - 0.02 * u, 0.055 * u], [y1, 0.06 * u], [y1 + 0.03 * u, 0.04 * u]]), 12, 1));
    const turns = 5, R = 0.058 * u, n = 120;
    const coil = Array.from({ length: n + 1 }, (_, j) => { const t = j / n, a = t * turns * Math.PI * 2; return V(Math.sin(a) * R, y1 - 0.02 * u + (y0 - y1 + 0.04 * u) * t, Math.cos(a) * R); });
    w.put(s.kn, w.brass, tube(coil, k(0.013 * u), 6));
    w.put(s.kn, w.walnut, turn(new Profile([[y0 - 0.03 * u, 0.04 * u], [y0, 0.06 * u], [y0 + 0.02 * u, 0.055 * u]]), 12, 1));
    // a slim core inside the coil so it reads joined
    w.put(s.kn, w.walnut, tube([V(0, y1, 0), V(0, y0, 0)], k(0.008 * u), 6));
    // pointed enamel slippers, toes turned up
    const yf = -m.shin + 0.035 * u;
    w.put(s.kn, w.walnut, tube([V(0, y0 - 0.02 * u, 0), V(0, yf + 0.02 * u, 0.01 * u)], k(0.02 * u), 6));
    const shoe = new Profile([[-0.06, 0], [-0.05, 0.04], [0.0, 0.048], [0.08, 0.036], [0.15, 0.016], [0.19, 0]], u);
    w.put(s.kn, w.team, turn(shoe, 14, 2), at(0, yf, 0.0, Math.PI / 2 - 0.1, 0, 0, 1, 1, 0.7));
    w.put(s.kn, w.ivory, ballGeo(0.018 * u, 6), at(0, yf + 0.035 * u, 0.2 * u));
  }

  // ---- head: a long slim egg, eyes closed and proud, rouged mouth, a tall walnut bun with two hairpins ----
  const hu = u * 1.0;
  const head = new Profile([[-0.04, 0.03], [0.0, 0.08], [0.08, 0.128], [0.18, 0.14], [0.27, 0.125], [0.34, 0.05], [0.35, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.138 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // sleek hair, a centre parting swept back
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.22 + 0.06 * Math.cos(a) - 0.04 * Math.abs(Math.sin(a * 0.5)) : 0.06) * hu, k(0.35 * hu), e, 32, 5));
  for (const x of [-1, 1]) {
    // closed lashed eyes, flicked up at the corners; fine arched brows
    w.part(b.neck, "eyes", new Vector3(0, 0.1522 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.022, 0.15], [x * 0.055, 0.142], [x * 0.09, 0.152], [x * 0.1, 0.165]]), leaf(0.013 * hu), e, rx, 10)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.185], [x * 0.06, 0.195], [x * 0.095, 0.188]]), leaf(0.008 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.09 * hu, 0.105 * hu, 0.02 * hu, 0.014 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.068 * hu, 0.022 * hu, 0.01 * hu, e * 1.3, rx));
  // the hat: a shuttlecock, cork down on her crown, its skirt of feathers flaring up
  const H = at(0, 0.29 * hu, -0.02 * hu, -0.12);
  const cork = new Profile([[0, 0.0], [0.01, 0.07], [0.04, 0.11], [0.09, 0.12], [0.11, 0.1]], hu);
  w.put(b.neck, w.ivory, turn(cork, 18, 3), H);
  w.put(b.neck, w.brass, coat(cork, k(0.08 * hu), k(0.11 * hu), 0.006 * hu, 18, 1), H);
  const nf = 12, fl = 0.34 * hu;
  const feather: Pt[] = [[-0.022, 0], [0.022, 0], [0.05, 0.12], [0.058, 0.25], [0.045, 0.32], [0.0, 0.345], [-0.045, 0.32], [-0.058, 0.25], [-0.05, 0.12]].map(([x, y]): Pt => [x * hu, y * hu]);
  const splay = 0.38;
  for (let j = 0; j < nf; j++) {
    const a = (j / nf) * Math.PI * 2;
    const M = at(0, 0, 0.1 * hu, splay).multiply(Matrix.RotationY(a)).multiply(Matrix.Translation(0, 0.1 * hu, 0)).multiply(H);
    w.put(b.neck, w.team, plate(feather, 0.012 * hu, 0.004 * hu, (x) => -(x * x) * 6 / hu), M);
    // the quill down the middle
    w.put(b.neck, w.ivory, plate([[-0.006 * hu, 0], [0.006 * hu, 0], [0.004 * hu, 0.3 * hu], [-0.004 * hu, 0.3 * hu]], 0.018 * hu, 0.003 * hu), M);
  }
  // two rings of thread binding the quills
  for (const t of [0.09, 0.19]) {
    const rr = 0.1 * hu + Math.sin(splay) * t * hu;
    const ring = Array.from({ length: 25 }, (_, q) => { const a = (q / 24) * Math.PI * 2; return V(Math.sin(a) * rr, 0.1 * hu + Math.cos(splay) * t * hu, Math.cos(a) * rr); });
    w.put(b.neck, w.brass, tube(ring, k(0.008 * hu), 5), H);
  }
  void fl;

  // ---- right hand: the long needle sword, a tassel off the pommel ----
  const RH = lr[1].ha;
  const P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  const S = held(0, 0, Math.PI / 2).multiply(Matrix.RotationX(-0.55)).multiply(Matrix.RotationY(lr[1].sx * 0.75));
  w.put(RH, w.pewter, plate(P([[-0.022, 0.09], [0.022, 0.09], [0.02, 0.6], [0.014, 0.95], [0.0, 1.08], [-0.014, 0.95], [-0.02, 0.6]]), 0.016 * u, 0.006 * u), S);
  w.put(RH, w.brass, turn(new Profile([[-0.07, 0], [-0.06, 0.03], [0, 0.034], [0.06, 0.03], [0.07, 0]], u), 12, 2), at(0, 0.085 * u, 0, 0, 0, Math.PI / 2).multiply(S));
  w.put(RH, w.walnut, turn(new Profile([[-0.11, 0], [-0.1, 0.026], [0.08, 0.022]], u), 10, 2), S);
  const pom = Vector3.TransformCoordinates(V(0, -0.11 * u, 0), S);
  w.put(RH, w.team, tube([pom, pom.add(V(0, -0.06 * u, -0.02 * u)), pom.add(V(0.01 * u, -0.12 * u, -0.06 * u))], (t) => (0.012 + 0.03 * t * t) * u, 8, 8));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.5, bulk: 0.75, legLength: 1.28, torsoLength: 0.95, headSize: 0.95, armLength: 1.05 }, build: duelist };
export default design;
