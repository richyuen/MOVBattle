import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides } from "../shop";

// The sky angler: a little lad in a striped jersey and bobble hat carried off by one enormous party balloon tied to
// his collar, legs dangling. He fishes downward from the air with a short rod, the line hanging to a big brass
// hook that catches enemies and reels them up.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function angler(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a plain peg body in a knitted jersey: enamel and ivory hoops
  const jer = new Profile([[-0.12, 0.11], [-0.09, 0.125], [0.03, 0.13], [0.17, 0.128], [0.28, 0.115], [0.36, 0.09], [0.41, 0.055], [0.45, 0.045]], u);
  w.put(b.torso, w.maple, turn(jer, 20, 3));
  w.put(b.torso, w.team, coat(jer, (a) => (-0.1 + 0.008 * Math.sin(a * 3)) * u, k(0.38 * u), 0.01 * u, 24, 8));
  for (const y of [-0.04, 0.08, 0.2]) w.put(b.torso, w.ivory, coat(jer, k(y * u), k((y + 0.05) * u), 0.016 * u, 24, 1));
  // rolled ivory collar with a brass ring at the back where the balloon string is tied
  w.put(b.torso, w.ivory, coat(jer, k(0.36 * u), k(0.42 * u), 0.024 * u, 20, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.1], [0.02, 0.115], [0.05, 0.1]], u), 14, 2));
  const yoke = new Profile([[-m.shoulderX, 0.034 * u], [-m.shoulderX * 0.7, 0.04 * u], [0, 0.04 * u], [m.shoulderX * 0.7, 0.04 * u], [m.shoulderX, 0.034 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.048 * u);
    const sl = new Profile([[-m.upperArm * 0.85, 0.046 * u], [-m.upperArm * 0.75, 0.052 * u], [-0.02 * u, 0.054 * u], [0.04 * u, 0.032 * u]]);
    w.put(s.sh, w.team, turn(sl, 12, 2));
    w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.042 * u, w.oak, w.walnut, 0.055 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.046 * u);
    // little boots, toes drooping as he dangles
    w.put(s.kn, w.walnut, turn(new Profile([[-0.13, 0], [-0.09, 0.05], [-0.02, 0.06], [0.03, 0.05]], u), 12, 2), at(0, -m.shin + 0.07 * u, 0.03 * u, 0.5));
  }

  // head: a round bead, round-mouthed with wonder, under a knitted bobble hat
  const hu = u * 1.15;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.15], [0.15, 0.162], [0.24, 0.14], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.162 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.15 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.04, 0.17], [x * 0.055, 0.15], [x * 0.06, 0.13]]), leaf(0.02 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.205], [x * 0.06, 0.218], [x * 0.095, 0.205]]), leaf(0.012 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.098 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, blob(head, 0, 0.068 * hu, 0.022 * hu, 0.026 * hu, e, rx));
  const hat = new Profile([[0.17, 0.165], [0.2, 0.172], [0.26, 0.165], [0.33, 0.13], [0.38, 0.07], [0.4, 0]], hu);
  const hatM = at(0, 0.02 * hu, -0.012 * hu, -0.12);
  w.put(b.neck, w.team, turn(hat, 22, 3), hatM);
  w.put(b.neck, w.ivory, coat(hat, k(0.17 * hu), k(0.215 * hu), 0.012 * hu, 22, 2), hatM);
  w.put(b.neck, w.ivory, coat(hat, k(0.3 * hu), k(0.33 * hu), 0.008 * hu, 20, 1), hatM);
  w.ball(b.neck, w.ivory, 0.055 * hu, 0, 0.44 * hu, -0.06 * hu, 10);

  // ---- the balloon: one huge rubbery party balloon on a single string from his collar ----
  const T = b.torso;
  const tie = V(0, m.torso + 0.0 * u, -0.13 * u);
  w.put(T, w.brass, turn(new Profile([[-0.02, 0.025], [0, 0.03], [0.02, 0.025]], u), 10, 1), at(tie.x, tie.y, tie.z, Math.PI / 2));
  const R = 0.46 * u, bz = -0.22 * u, by = m.torso + m.headH + 0.55 * u;
  const bal = new Profile([[0, 0.02], [0.03, 0.06], [0.12, 0.2], [0.3, 0.36], [0.5, 0.44], [0.68, 0.45], [0.84, 0.38], [0.95, 0.24], [1.0, 0.1], [1.02, 0]], R / 0.45);
  const balM = at(0, by, bz, -0.12);
  w.put(T, w.team, turn(bal, 32, 3), balM);
  // the knot and a cartoon shine
  w.put(T, w.team, turn(new Profile([[-0.06, 0], [-0.05, 0.03], [-0.02, 0.022], [0.0, 0.03], [0.02, 0.02]], u), 12, 2), balM);
  const rxB = R, hs = R / 0.45;
  w.put(T, w.ivory, stroke(bal, [[0.25 * rxB, 0.6 * hs], [0.38 * rxB, 0.72 * hs], [0.45 * rxB, 0.84 * hs]], leaf(0.07 * u), 0.012 * u, rxB, 10), balM);
  w.put(T, w.ivory, blob(bal, 0.62 * rxB, 0.56 * hs, 0.032 * u, 0.032 * u, 0.012 * u, rxB), balM);
  // the string: wavy, from the knot down to the collar ring
  const knot = Vector3.TransformCoordinates(V(0, -0.06 * u, 0), balM);
  const str: Vector3[] = [];
  for (let j = 0; j <= 6; j++) {
    const t = j / 6;
    str.push(V(Math.sin(t * Math.PI * 2.5) * 0.04 * u, knot.y + (tie.y - knot.y) * t, knot.z + (tie.z - knot.z) * t));
  }
  w.put(T, w.ivory, tube(str, k(0.008 * u), 5, 18));

  // ---- the boat-hook in his right hand: an oak pole, a brass reel of line, a big brass hook and spike on the end ----
  const rh = lr[1].ha;
  const zE = 0.78 * u;
  w.put(rh, w.oak, tube([V(0, 0, -0.2 * u), V(0, 0, zE)], (t) => (0.024 - t * 0.008) * u, 8));
  w.put(rh, w.leather, tube([V(0, 0, -0.08 * u), V(0, 0, 0.08 * u)], k(0.03 * u), 8));
  // the reel: a brass drum wound with ivory line, under the pole
  const reelM = at(0, -0.045 * u, 0.16 * u, 0, 0, Math.PI / 2);
  w.put(rh, w.brass, turn(new Profile([[-0.03, 0.04], [-0.024, 0.045], [-0.018, 0.03], [0.018, 0.03], [0.024, 0.045], [0.03, 0.04]], u), 14, 1), reelM);
  w.put(rh, w.ivory, turn(new Profile([[-0.018, 0.034], [0.018, 0.034]], u), 14, 1), reelM);
  w.put(rh, w.brass, tube([V(0, -0.015 * u, 0.16 * u), V(0, 0, 0.16 * u)], k(0.01 * u), 5));
  // line from the reel along the pole in brass eyes to the hook
  for (const z of [0.36, 0.56]) w.put(rh, w.brass, tube([V(0, 0, z * u), V(0, -0.035 * u, z * u)], k(0.007 * u), 4));
  w.put(rh, w.ivory, tube([V(0, -0.075 * u, 0.16 * u), V(0, -0.035 * u, 0.36 * u), V(0, -0.035 * u, 0.56 * u), V(0, -0.03 * u, zE)], k(0.005 * u), 4));
  // brass ferrule, a forward spike, and the hook curling down and back
  w.put(rh, w.brass, tube([V(0, 0, zE - 0.05 * u), V(0, 0, zE + 0.02 * u)], k(0.03 * u), 10));
  w.put(rh, w.brass, turn(new Profile([[0, 0.022], [0.12, 0]], u), 8, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(0, 0, zE + 0.02 * u)));
  const r = 0.14 * u, hz = zE + 0.02 * u;
  const J: Vector3[] = [V(0, 0, hz - 0.02 * u)];
  for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI * 1.3; J.push(V(0, -r + r * Math.cos(a), hz + r * Math.sin(a))); }
  w.put(rh, w.brass, tube(J, (t) => (0.022 - t * 0.01) * u, 8, 24));
  const end = J[J.length - 1], prev = J[J.length - 2], dir = end.subtract(prev).normalize();
  w.put(rh, w.brass, turn(new Profile([[0, 0.024], [0.06, 0]], u), 8, 1), at(end.x, end.y, end.z, Math.atan2(dir.z, dir.y)));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.9 }, build: angler };
export default design;
