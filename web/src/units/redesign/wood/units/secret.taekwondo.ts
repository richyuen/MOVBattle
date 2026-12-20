import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The high-kicker: nearly all legs. A little lathe-turned fighter on enormously long, whippy maple legs, each foot
// stuffed into a great padded enamel kick-pad with its toe turned up, enamel shin guards strapped above. His short body
// is buckled into a round padded chest target painted with an ivory bullseye, front and back: hit me if you can. Flat
// knife-hands up in guard, a team headband whose long tails stream out behind, a fierce slit-eyed scowl.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function kicker(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- a slim peg body ----
  const trunk = new Profile([[-0.08, 0.075], [-0.02, 0.085], [0.1, 0.09], [top * 0.8 / u, 0.1], [top / u, 0.075], [top / u + 0.05, 0.04]], u);
  w.put(b.torso, w.maple, turn(trunk, 16, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.09, 0], [-0.06, 0.08], [0.02, 0.095], [0.06, 0.085]], u), 14, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.7, 0.036 * u], [0, 0.036 * u], [m.shoulderX * 0.7, 0.036 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the chest target: a round padded guard, quilted, a bullseye front and back ----
  const g0 = 0.02, g1 = top / u - 0.01;
  const guard = new Profile([[g0, 0.1], [g0 + 0.02, 0.135], [(g0 + g1) * 0.5, 0.15], [g1 - 0.03, 0.135], [g1, 0.105]], u);
  const gM = at(0, 0, 0.0, 0, 0, 0, 1.12, 1, 0.86);
  w.put(b.torso, w.team, turn(guard, 22, 3), gM);
  // quilting and a walnut rim
  for (const y of [g0 + 0.005, g1 - 0.005]) w.put(b.torso, w.walnut, coat(guard, k((y - 0.008) * u), k((y + 0.008) * u), 0.006 * u, 22, 1), gM);
  const gy = (g0 + g1) * 0.5 * u, grx = 0.15 * u;
  for (const back of [0, 1]) {
    const R = back ? Matrix.RotationY(Math.PI).multiply(gM) : gM;
    w.put(b.torso, w.ivory, blob(guard, 0, gy, 0.1 * u, 0.1 * u, 0.008 * u, grx), R);
    w.put(b.torso, w.team, blob(guard, 0, gy, 0.068 * u, 0.068 * u, 0.012 * u, grx), R);
    w.put(b.torso, w.ivory, blob(guard, 0, gy, 0.034 * u, 0.034 * u, 0.016 * u, grx), R);
  }
  // shoulder straps over the yoke
  for (const s of lr) {
    w.put(b.torso, w.walnut, tube([V(s.sx * 0.07 * u, (g1 - 0.02) * u, 0.11 * u), V(s.sx * 0.08 * u, top + 0.04 * u, 0), V(s.sx * 0.07 * u, (g1 - 0.02) * u, -0.1 * u)], k(0.014 * u), 6, 8));
  }

  // ---- arms: slim, wrapped wrists, flat knife-hands ----
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.034 * u, 0.028 * u, w.maple, w.walnut, 0.042 * u);
    const fa = w.limb(s.el, m.foreArm, 0.03 * u, 0.026 * u, w.maple, w.walnut, 0.034 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.92), k(-m.foreArm * 0.66), 0.008 * u, 12, 2));
    // knife-hand: a flat palm, fingers held together, the thumb tucked
    const palm: Pt[] = [[-0.04, 0.03], [0.04, 0.03], [0.046, -0.04], [0.04, -0.13], [0.016, -0.155], [-0.016, -0.155], [-0.04, -0.13], [-0.046, -0.04]];
    w.put(s.ha, w.maple, plate(palm.map(([x, y]): Pt => [x * u, y * u]), 0.03 * u, 0.012 * u), at(0, 0, 0.0, 0, Math.PI / 2, 0));
    w.ball(s.ha, w.maple, 0.028 * u, 0, 0.0, 0, 8);
    w.put(s.ha, w.maple, ballGeo(0.016 * u, 6), at(-s.sx * 0.012 * u, -0.02 * u, 0.03 * u, 0, 0, 0, 1, 1.6, 1));
    // finger lines
    for (const y of [-0.08, -0.11]) w.put(s.ha, w.walnut, plate([[-0.042 * u, (y + 0.002) * u], [0.042 * u, (y + 0.002) * u], [0.042 * u, (y - 0.002) * u], [-0.042 * u, (y - 0.002) * u]], 0.034 * u, 0.001 * u), at(0, 0, 0, 0, Math.PI / 2, 0));
  }

  // ---- legs: enormously long, enamel shin guards, giant padded kick-pads on the feet ----
  for (const s of lr) {
    w.limb(s.hp, m.thigh, 0.05 * u, 0.036 * u, w.maple, w.walnut, 0.052 * u);
    const shin = w.limb(s.kn, m.shin - 0.05 * u, 0.04 * u, 0.03 * u, w.maple, w.walnut, 0.044 * u);
    // shin guard: a padded enamel shell down the front of the shin, two walnut straps
    const sg = new Profile([[-m.shin * 0.84 / u, 0.05], [-m.shin * 0.8 / u, 0.06], [-m.shin * 0.5 / u, 0.064], [-m.shin * 0.2 / u, 0.06], [-m.shin * 0.14 / u, 0.05]], u);
    w.put(s.kn, w.team, turn(sg, 16, 2), at(0, 0, 0.008 * u, 0, 0, 0, 1, 1, 1.05));
    for (const f of [0.28, 0.72]) w.put(s.kn, w.walnut, coat(sg, k(-m.shin * (0.14 + f * 0.7) - 0.01 * u), k(-m.shin * (0.14 + f * 0.7) + 0.01 * u), 0.006 * u, 16, 1), at(0, 0, 0.008 * u, 0, 0, 0, 1, 1, 1.05));
    void shin;
    // the kick-pad: a big padded foot, toe turned up, an ivory stripe over the instep
    const y0 = -m.shin;
    const pad = new Profile([[-0.08, 0], [-0.07, 0.05], [-0.02, 0.065], [0.06, 0.066], [0.13, 0.058], [0.18, 0.04], [0.2, 0]], u);
    const padM = at(0, y0 + 0.055 * u, 0.04 * u, Math.PI / 2 - 0.12, 0, 0, 1.3, 1.15, 0.95);
    w.put(s.kn, w.team, turn(pad, 18, 3), padM);
    w.put(s.kn, w.ivory, coat(pad, k(0.03 * u), k(0.06 * u), 0.006 * u, 18, 1), padM);
    w.put(s.kn, w.walnut, plate([[-0.065 * u, -0.105 * u], [0.065 * u, -0.105 * u], [0.075 * u, 0.0], [0.06 * u, 0.15 * u], [0.0, 0.2 * u], [-0.06 * u, 0.15 * u], [-0.075 * u, 0.0]], 0.02 * u, 0.008 * u), at(0, y0 + 0.01 * u, 0.06 * u, -Math.PI / 2, 0, 0));
  }

  // ---- head: a fierce little bead with a brush crop, a team headband with long tails streaming behind ----
  const hu = u * 1.05;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.14], [0.15, 0.15], [0.23, 0.135], [0.3, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.15 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // slit eyes under hard slanted brows
    w.part(b.neck, "eyes", new Vector3(0, 0.141 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.14], [x * 0.055, 0.137], [x * 0.085, 0.146]]), leaf(0.012 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.165], [x * 0.055, 0.172], [x * 0.095, 0.188]]), leaf(0.02 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.095 * hu, 0.105 * hu, 0.018 * hu, 0.012 * hu, e * 0.7, rx));
    w.put(b.neck, w.maple, ballGeo(0.034 * hu, 8), at(x * 0.148 * hu, 0.13 * hu, -0.01 * hu, 0, 0, 0, 0.5, 1, 0.8));
  }
  // a set, determined mouth
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.075], [0.0, 0.072], [0.035, 0.078]]), leaf(0.012 * hu), e, rx, 8));
  // brush crop
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.215 : 0.14) * hu, k(0.3 * hu), e * 1.5, 30, 4));
  // headband and its knot at the back, two long tails flying
  w.put(b.neck, w.team, coat(head, k(0.19 * hu), k(0.225 * hu), 0.014 * hu, 26, 2));
  const kn = V(0, 0.205 * hu, -0.15 * hu);
  w.put(b.neck, w.team, ballGeo(0.03 * hu, 8), at(kn.x, kn.y, kn.z));
  for (const x of [-1, 1]) {
    const tl = [kn, V(x * 0.05 * hu, 0.2 * hu, -0.26 * hu), V(x * 0.1 * hu, 0.16 * hu, -0.38 * hu), V(x * 0.15 * hu, 0.17 * hu, -0.5 * hu)];
    // (a part of its own, lifted by his speed and sprung: render/unitLife.ts)
    w.part(b.neck, "sway", kn, { droop: 0.3, side: x }, () => w.put(b.neck, w.team, tube(tl, (t) => (0.022 - 0.008 * t) * hu, 6, 10), Matrix.Scaling(1, 0.6, 1).multiply(Matrix.Translation(0, kn.y * 0.4, 0))));
  }

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.95, bulk: 0.78, legLength: 1.3, torsoLength: 0.82, armLength: 0.95, headSize: 1.0 }, build: kicker };
export default design;
