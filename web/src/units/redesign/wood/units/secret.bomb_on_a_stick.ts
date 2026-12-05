import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, sides, ballGeo } from "../shop";

// The ear-muffed sapper: a stout little brawler in a studded, padded jerkin who has already stuffed his ears. Two
// great ivory muffs clamp a pudding-basin helmet, his eyes are screwed shut and his teeth gritted, and he jabs ahead
// with a stubby oak pole carrying a fat glossy enamel bomb on its end, its curly fuse already fizzing.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function sapper(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a round-bellied egg of a body in a padded enamel jerkin, brass studs over it
  const belly = new Profile([[-0.15, 0.17], [-0.11, 0.2], [0.0, 0.225], [0.12, 0.225], [0.24, 0.2], [0.33, 0.16], [0.4, 0.1], [0.45, 0.07]], u);
  w.put(b.torso, w.oak, turn(belly, 24, 3));
  w.put(b.torso, w.team, coat(belly, (a) => (-0.13 + 0.012 * Math.sin(a * 3 + 1) + 0.008 * Math.sin(a * 7)) * u, k(0.37 * u), 0.014 * u, 28, 8));
  for (let row = 0; row < 3; row++) for (let j = 0; j < 9; j++) {
    const y = (0.0 + row * 0.11) * u, a = ((j + (row % 2) * 0.5) / 9) * Math.PI * 2;
    const rr = belly.r(y) + 0.016 * u;
    w.ball(b.torso, w.brass, 0.014 * u, Math.sin(a) * rr, y, Math.cos(a) * rr, 6);
  }
  // a thick leather belt with a brass buckle
  w.put(b.torso, w.leather, coat(belly, k(-0.075 * u), k(-0.03 * u), 0.024 * u, 24, 2));
  w.put(b.torso, w.brass, turn(new Profile([[-0.012, 0.04], [0.012, 0.04]], u), 4, 1), at(0, -0.052 * u, belly.r(-0.05 * u) + 0.03 * u, Math.PI / 2, Math.PI / 4));
  // ivory padded collar
  w.put(b.torso, w.ivory, coat(belly, k(0.35 * u), k(0.43 * u), 0.03 * u, 20, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.15], [0.02, 0.17], [0.05, 0.15]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.05 * u], [-m.shoulderX * 0.7, 0.06 * u], [0, 0.06 * u], [m.shoulderX * 0.7, 0.06 * u], [m.shoulderX, 0.05 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.058 * u, 0.05 * u, w.maple, w.walnut, 0.066 * u);
    // padded enamel shoulder pads
    w.put(s.sh, w.team, turn(new Profile([[-0.12, 0.075], [-0.09, 0.088], [0.0, 0.09], [0.05, 0.065], [0.075, 0]], u), 14, 2), at(s.sx * 0.012 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.054 * u, 0.046 * u, w.maple, w.walnut, 0.056 * u);
    // big leather gauntlets
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.95), k(-m.foreArm * 0.45), 0.016 * u, 14, 3));
    w.put(s.el, w.leather, turn(new Profile([[-m.foreArm * 0.5, 0.072 * u], [-m.foreArm * 0.45, 0.076 * u], [-m.foreArm * 0.4, 0.06 * u]]), 14, 1));
    w.fist(s.ha, 0.066 * u, s.sx, w.leather);
    w.limb(s.hp, m.thigh, 0.07 * u, 0.06 * u, w.oak, w.walnut, 0.075 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.06 * u, 0.052 * u, w.maple, w.walnut, 0.062 * u);
    w.clog(s.kn, 0.085 * u, 0.15 * u, 0.1 * u, w.walnut, w.ink);
  }

  // head: a stubby bead, eyes screwed shut, teeth gritted, braced for the bang
  const hu = u * 1.1;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.158], [0.15, 0.168], [0.24, 0.145], [0.3, 0.09]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.168 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // squeezed shut: a chevron each side
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.165], [x * 0.065, 0.15], [x * 0.105, 0.17]]), leaf(0.022 * hu), e, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.18], [x * 0.06, 0.2], [x * 0.1, 0.205]]), leaf(0.018 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.105 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  // gritted teeth: an ink grin with an ivory bar of teeth
  w.put(b.neck, w.ink, blob(head, 0, 0.075 * hu, 0.065 * hu, 0.026 * hu, e, rx));
  w.put(b.neck, w.ivory, blob(head, 0, 0.076 * hu, 0.055 * hu, 0.014 * hu, e * 1.6, rx));
  for (const x of [-0.03, 0, 0.03]) w.put(b.neck, w.ink, stroke(head, F([[x, 0.064], [x, 0.088]]), k(0.005 * hu), e * 2.2, rx, 3));
  // pudding-basin helmet in enamel with a brass rim
  const helm = new Profile([[0.15, 0.2], [0.16, 0.205], [0.2, 0.195], [0.27, 0.17], [0.33, 0.11], [0.355, 0.05], [0.36, 0]], hu);
  const helmM = at(0, 0, -0.01 * hu, -0.08);
  w.put(b.neck, w.team, turn(helm, 24, 3), helmM);
  w.put(b.neck, w.brass, coat(helm, k(0.15 * hu), k(0.17 * hu), 0.01 * hu, 24, 1), helmM);
  w.ball(b.neck, w.brass, 0.03 * hu, 0, 0.365 * hu, -0.035 * hu, 8);
  // the ear-muffs: a brass band over the helmet, two big ivory puffs clamped on the sides
  const band: Vector3[] = [];
  for (let j = 0; j <= 10; j++) { const a = -Math.PI / 2 + (j / 10) * Math.PI; band.push(V(Math.sin(a) * 0.215 * hu, 0.15 * hu + Math.cos(a) * 0.21 * hu, -0.02 * hu)); }
  w.put(b.neck, w.brass, tube(band, k(0.014 * hu), 6, 20));
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ivory, ballGeo(0.1 * hu, 12), at(x * 0.2 * hu, 0.14 * hu, -0.02 * hu, 0, 0, 0, 0.75, 1, 1));
    w.put(b.neck, w.team, turn(new Profile([[-0.03, 0.05], [0, 0.06], [0.03, 0.05]], hu), 12, 1), at(x * 0.25 * hu, 0.14 * hu, -0.02 * hu, 0, 0, Math.PI / 2));
  }

  // ---- the bomb on a stick, in the right fist ----
  const rh = lr[1].ha;
  const L = 0.82 * u;
  w.put(rh, w.oak, tube([V(0, 0, -0.18 * u), V(0, 0, L)], (t) => (0.03 - t * 0.006) * u, 8));
  w.put(rh, w.walnut, turn(new Profile([[0, 0.034], [0.02, 0.04], [0.04, 0]], u), 10, 1), Matrix.RotationX(-Math.PI / 2).multiply(Matrix.Translation(0, 0, -0.18 * u)));
  // brass wire binding where the bomb is lashed on
  for (const z of [L - 0.12 * u, L - 0.07 * u]) w.put(rh, w.brass, tube([V(0, 0, z - 0.012 * u), V(0, 0, z + 0.012 * u)], k(0.036 * u), 10));
  // the bomb: a fat glossy enamel ball riding the end of the pole, its brass neck and fuse pointing on ahead,
  // built up +Y and laid along the pole (+Z) so it reads the same in every pose
  const BR = 0.25 * u, bc = V(0, 0, L + BR * 0.8);
  const B = Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(bc.x, bc.y, bc.z));
  const P = (x: number, y: number, z: number) => Vector3.TransformCoordinates(V(x, y, z), B);
  const bomb = new Profile([[-BR, 0], [-BR * 0.7, BR * 0.72], [0, BR], [BR * 0.7, BR * 0.72], [BR * 0.92, BR * 0.38], [BR, 0]]);
  w.put(rh, w.team, turn(bomb, 24, 4), B);
  // a cartoon shine on its cheek
  w.put(rh, w.ivory, stroke(bomb, [[0.5 * BR, 0.15 * BR], [0.62 * BR, 0.4 * BR], [0.6 * BR, 0.6 * BR]], leaf(0.05 * u), 0.008 * u, BR, 8), B);
  w.put(rh, w.ivory, stroke(bomb, [[Math.PI * BR + 0.5 * BR, 0.15 * BR], [Math.PI * BR + 0.62 * BR, 0.4 * BR], [Math.PI * BR + 0.6 * BR, 0.6 * BR]], leaf(0.05 * u), 0.008 * u, BR, 8), B);
  // the brass neck and a bold curly fuse fizzing at the tip
  w.put(rh, w.brass, turn(new Profile([[-0.03, 0.07], [0.0, 0.075], [0.03, 0.07], [0.05, 0.05], [0.065, 0.045], [0.08, 0.05], [0.09, 0]], u), 14, 2), at(0, BR * 0.88, 0).multiply(B));
  const fuse: Vector3[] = [];
  for (let j = 0; j <= 10; j++) { const t = j / 10; fuse.push(P(Math.sin(t * Math.PI * 2.2) * 0.06 * u, BR + 0.07 * u + t * 0.2 * u, (Math.cos(t * Math.PI * 2.2) - 1) * 0.04 * u)); }
  w.put(rh, w.walnut, tube(fuse, (t) => (0.018 - t * 0.006) * u, 6, 24));
  const sp = fuse[fuse.length - 1], up = P(0, 1, 0).subtract(P(0, 0, 0)).normalize();
  const c = sp.add(up.scale(0.03 * u));
  w.put(rh, w.flame, ballGeo(0.05 * u, 10), Matrix.Translation(c.x, c.y, c.z));
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2;
    const d = P(Math.cos(a), 0.5 + 0.3 * Math.sin(a * 3), Math.sin(a)).subtract(P(0, 0, 0)).normalize();
    w.put(rh, w.flame, tube([c, c.add(d.scale(0.14 * u))], (t) => (0.018 - t * 0.015) * u, 4));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.15, headSize: 1.05 }, build: sapper };
export default design;
