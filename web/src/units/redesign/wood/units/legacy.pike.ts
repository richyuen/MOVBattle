import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, spline } from "../shop";

// The pikeman: a stick insect who joined the army. A twig of a body, all knobbly nodes, with a team tabard hung on it
// like a sandwich board, an acorn cup for a helmet, two long feelers, a spare pair of legs waving from his ribs and a
// segmented tail curling up behind. One snap and he is kindling, so he keeps the enemy a very long way off: a pike
// four times his height, its near half wound in team ribbon like a maypole.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function pike(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const T = m.torso, top = m.shoulderY;

  // the twig: a thin spindle with knobbly nodes up it
  const twig = new Profile([[-0.12 * u, 0.045 * u], [-0.08 * u, 0.06 * u], [-0.04 * u, 0.045 * u], [T * 0.25, 0.042 * u], [T * 0.35, 0.056 * u], [T * 0.45, 0.042 * u], [T * 0.7, 0.05 * u], [T * 0.82, 0.06 * u], [T * 0.92, 0.035 * u], [T + 0.02 * u, 0.026 * u]]);
  w.put(b.torso, w.oak, turn(twig, 14, 3));
  w.put(b.hip, w.oak, turn(new Profile([[-0.08, 0], [-0.05, 0.06], [0.02, 0.07], [0.05, 0.055]], u), 12, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.5, 0.036 * u], [0, 0.03 * u], [m.shoulderX * 0.5, 0.036 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.oak, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the tabard: two team boards hung front and back off shoulder straps, an ivory chevron and a brass button on each
  const tab: Pt[] = [[0.14, 0.16], [0.15, -0.02], [0.155, -0.22], [0.08, -0.28], [0, -0.3], [-0.08, -0.28], [-0.155, -0.22], [-0.15, -0.02], [-0.14, 0.16], [-0.05, 0.18], [0.05, 0.18]].map(([x, y]): Pt => [x * u, y * u]);
  const chev: Pt[] = [[0.12, 0.04], [0.12, -0.02], [0, -0.11], [-0.12, -0.02], [-0.12, 0.04], [0, -0.05]].map(([x, y]): Pt => [x * u, y * u]);
  const ty = top - 0.16 * u;
  for (const z of [1, -1]) {
    const M = at(0, ty, z * 0.05 * u, z * 0.04, z > 0 ? 0 : Math.PI, 0);
    w.put(b.torso, w.team, plate(tab, 0.024 * u, 0.008 * u, (x) => -(x * x) / (0.6 * u)), M);
    w.put(b.torso, w.ivory, plate(chev, 0.012 * u, 0.004 * u), at(0, -0.07 * u, 0.012 * u).multiply(M));
    w.ball(b.torso, w.brass, 0.024 * u, 0, ty + 0.09 * u, z * 0.064 * u, 8);
  }
  // shoulder straps over the twig joining the boards
  for (const x of [-1, 1]) w.put(b.torso, w.team, tube([V(x * 0.09 * u, ty + 0.16 * u, 0.05 * u), V(x * 0.09 * u, top + 0.035 * u, 0), V(x * 0.09 * u, ty + 0.16 * u, -0.05 * u)], k(0.022 * u), 8, 8));
  // a leather belt cinching the boards in to the twig
  w.put(b.torso, w.leather, coat(new Profile([[0.0, 0.07 * u], [0.1 * u, 0.07 * u]]), k(0.02 * u), k(0.05 * u), 0.004 * u, 18, 1));

  // the spare pair of legs, out of his ribs, knees up, feet waving
  for (const s of sides(ctx)) {
    const x = s.sx;
    const path = [V(x * 0.02 * u, T * 0.5, 0.0), V(x * 0.2 * u, T * 0.66, 0.03 * u), V(x * 0.32 * u, T * 0.8, 0.05 * u), V(x * 0.42 * u, T * 0.45, 0.1 * u), V(x * 0.47 * u, T * 0.1, 0.16 * u)];
    w.put(b.torso, w.maple, tube(path, (t) => (0.022 - 0.01 * t) * u, 6, 14));
    w.ball(b.torso, w.walnut, 0.03 * u, path[2].x, path[2].y, path[2].z, 8);
    w.ball(b.torso, w.walnut, 0.02 * u, path[4].x, path[4].y, path[4].z, 6);
    w.ball(b.torso, w.walnut, 0.022 * u, path[0].x + x * 0.03 * u, path[0].y, path[0].z, 8);
  }

  // the tail: segments curling up out from under the back board
  const tailPts = spline([[0, -0.08, -0.03], [0, -0.2, -0.18], [0, -0.18, -0.36], [0, -0.06, -0.48], [0, 0.08, -0.52], [0, 0.18, -0.46]], 60).map((p) => V(p[0] * u, p[1] * u, p[2] * u));
  let tl = 0, seg = 0;
  for (let j = 0; j < tailPts.length; j++) {
    if (j > 0) tl += Vector3.Distance(tailPts[j], tailPts[j - 1]);
    const t = j / (tailPts.length - 1), r = (0.058 - 0.03 * t) * u;
    if (j === 0 || tl >= r * 1.1) { w.ball(b.torso, seg % 3 === 2 ? w.ivory : w.team, r, tailPts[j].x, tailPts[j].y, tailPts[j].z, 12); tl = 0; seg++; }
  }
  const tEnd = tailPts[tailPts.length - 1];
  w.ball(b.torso, w.walnut, 0.022 * u, tEnd.x, tEnd.y + 0.025 * u, tEnd.z + 0.01 * u, 8);

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.032 * u, 0.026 * u, w.maple, w.walnut, 0.04 * u);
    const fa = w.limb(s.el, m.foreArm, 0.03 * u, 0.026 * u, w.maple, w.walnut, 0.034 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.82), k(-m.foreArm * 0.62), 0.008 * u, 12, 1));
    w.fist(s.ha, 0.042 * u, s.sx, w.maple);
    const th = w.limb(s.hp, m.thigh, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.044 * u);
    w.put(s.hp, w.walnut, coat(th, k(-m.thigh * 0.55), k(-m.thigh * 0.5), 0.012 * u, 10, 1));
    const sh = w.limb(s.kn, m.shin - 0.03 * u, 0.032 * u, 0.026 * u, w.maple, w.walnut, 0.036 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.5), k(-m.shin * 0.45), 0.012 * u, 10, 1));
    // pointed little feet
    w.clog(s.kn, 0.04 * u, 0.16 * u, 0.045 * u, w.walnut, w.ink);
  }

  // head: a small long egg, squinting down the length of his pike, worried
  const hu = u * 1.05;
  const head = new Profile([[-0.03, 0.03], [0.0, 0.06], [0.06, 0.098], [0.14, 0.1], [0.21, 0.08], [0.26, 0.0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const rx = 0.1 * hu, e = 0.006 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // one eye shut, one narrowed
    if (x < 0) w.put(b.neck, w.ink, stroke(head, F([[x * 0.015, 0.13], [x * 0.04, 0.124], [x * 0.065, 0.13]]), leaf(0.012 * hu), e, rx, 8));
    else w.put(b.neck, w.ink, stroke(head, F([[x * 0.015, 0.128], [x * 0.04, 0.136], [x * 0.065, 0.128]]), leaf(0.014 * hu), e, rx, 8));
    // brows pushed up in the middle: he would rather not be here
    w.part(b.neck, "eyes", new Vector3(0, 0.159 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.165], [x * 0.04, 0.162], [x * 0.07, 0.15]]), leaf(0.01 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.06 * hu, 0.09 * hu, 0.016 * hu, 0.012 * hu, e * 0.7, rx));
    // mandibles
    w.put(b.neck, w.walnut, tube([V(x * 0.03 * hu, 0.05 * hu, 0.08 * hu), V(x * 0.035 * hu, 0.02 * hu, 0.1 * hu), V(x * 0.012 * hu, 0.0, 0.105 * hu)], (t) => (0.012 - 0.008 * t) * hu, 5, 8));
    // the feelers: long and swept back over the helmet
    w.put(b.neck, w.walnut, tube([V(x * 0.03 * hu, 0.19 * hu, 0.06 * hu), V(x * 0.08 * hu, 0.34 * hu, 0.1 * hu), V(x * 0.16 * hu, 0.5 * hu, 0.02 * hu), V(x * 0.22 * hu, 0.56 * hu, -0.12 * hu), V(x * 0.25 * hu, 0.52 * hu, -0.22 * hu)], (t) => (0.009 - 0.004 * t) * hu, 5, 18));
    w.ball(b.neck, w.walnut, 0.016 * hu, x * 0.25 * hu, 0.52 * hu, -0.22 * hu, 6);
  }
  w.put(b.neck, w.ink, blob(head, 0, 0.07 * hu, 0.01 * hu, 0.012 * hu, e, rx));
  // the acorn cup helmet, a bit big for him, its stalk sticking up
  const cup = new Profile([[0, 0.11], [0.02, 0.128], [0.06, 0.124], [0.1, 0.1], [0.125, 0.06], [0.14, 0]], hu);
  const cM = at(0, 0.15 * hu, -0.005 * hu, -0.1);
  w.put(b.neck, w.team, turn(cup, 22, 3), cM);
  for (const y of [0.025, 0.06, 0.092]) w.put(b.neck, w.ivory, coat(cup, (a) => (y + 0.008 * Math.sin(a * 9)) * hu, (a) => (y + 0.014 + 0.008 * Math.sin(a * 9 + 1.6)) * hu, 0.005 * hu, 36, 1), cM);
  w.put(b.neck, w.walnut, tube([V(0, 0.12, 0), V(0.01, 0.19, -0.01), V(0.05, 0.24, -0.04)].map((v) => Vector3.TransformCoordinates(v.scale(hu), cM)), (t) => (0.024 - 0.01 * t) * hu, 6, 8));

  // the pike: laid along the line through both fists (the right fist's +X, dipped a little)
  const L = 3.9 * u, back = 0.55 * u;
  const D = new Vector3(0.95, -0.3, -0.06).normalize();
  const pM = Matrix.Translation(0, -back, 0).multiply(Matrix.RotationAxis(Vector3.Cross(Vector3.Up(), D).normalize(), Math.acos(D.y)));
  const RH = b.rightHand;
  const sr = 0.03 * u;
  // a brass butt cap, a walnut grip, then a maypole: ivory shaft wound with a team ribbon out past the front fist
  w.put(RH, w.brass, turn(new Profile([[-0.06, 0], [-0.04, 0.03], [0.0, 0.042], [0.05, 0.04], [0.07, 0.032]], u), 10, 2), pM);
  w.put(RH, w.walnut, turn(new Profile([[0.06, 0.034], [0.5, 0.036], [0.52, 0.032]], u), 10, 1), pM);
  const ribbonEnd = 1.75;
  w.put(RH, w.ivory, turn(new Profile([[0.5, sr / u], [ribbonEnd + 0.04, sr / u]], u), 12, 1), pM);
  const helix: Vector3[] = [];
  for (let j = 0; j <= 120; j++) { const y = 0.52 + ((ribbonEnd - 0.52) * j) / 120, a = (y - 0.52) * 2 * Math.PI / 0.16; helix.push(V(Math.cos(a) * (sr + 0.004 * u), y * u, Math.sin(a) * (sr + 0.004 * u))); }
  w.put(RH, w.team, tube(helix, k(0.016 * u), 6), pM);
  for (const y of [0.5, ribbonEnd]) w.put(RH, w.brass, turn(new Profile([[y - 0.025, 0.046], [y + 0.025, 0.046]], u), 10, 1), pM);
  // plain oak beyond, then the head
  w.put(RH, w.oak, turn(new Profile([[ribbonEnd, 0.03], [3.4, 0.026]], u), 10, 1), pM);
  w.put(RH, w.brass, turn(new Profile([[3.38, 0.03], [3.42, 0.04], [3.5, 0.036], [3.52, 0.024]], u), 10, 1), pM);
  w.put(RH, w.pewter, turn(new Profile([[3.5, 0.024], [3.56, 0.06], [3.68, 0.055], [L / u, 0]], u, u), 4, 2), pM);

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.1, bulk: 0.7, legLength: 1.1, headSize: 1.1 }, build: pike };
export default design;
