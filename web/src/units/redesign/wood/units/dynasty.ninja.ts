import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, ballGeo, spline } from "../shop";

// The ninja: a cat burglar on tiptoe. A slim walnut spindle dipped in enamel and sprinkled with little stars, cat's
// ears and whiskers, a long ringed tail curling up behind, a bandolier of throwing stars across her chest and a fan of
// them in each hand. A bell on her collar, and a sly sideways look.

/** A flat n-pointed star, seen face on */
function star(R: number, r: number, n = 4): Pt[] {
  return Array.from({ length: n * 2 }, (_, j): Pt => { const a = (j / (n * 2)) * Math.PI * 2 + Math.PI / 2, q = j % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
}

function ninja(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const steel: Stain = { mat: ctx.mat("metal", new Color3(0.86, 0.9, 0.96), { metallic: 0.35, roughness: 0.18, emissive: new Color3(0.12, 0.13, 0.15) }), grain: 0 };

  /** A throwing star: steel points, a brass hub */
  const shuriken = (joint: TransformNode, M: Matrix, R: number) => {
    w.put(joint, steel, plate(star(R, R * 0.3, 4), 0.024 * u, 0.007 * u), M);
    w.put(joint, w.ink, plate(star(R * 0.5, R * 0.2, 4).map(([x, y]): Pt => [x * 0.9 - y * 0.4, x * 0.4 + y * 0.9]), 0.03 * u, 0.006 * u), M);
    w.put(joint, w.brass, ballGeo(R * 0.24, 8), at(0, 0, 0, 0, 0, 0, 1, 1, 0.55).multiply(M));
  };

  // a slim spindle of a body: walnut, enamel dipped over it, little ivory stars in the enamel
  const body = new Profile([[-0.12, 0.085], [-0.08, 0.11], [0.04, 0.1], [0.16, 0.1], [0.27, 0.12], [0.35, 0.105], [0.41, 0.06], [0.45, 0.05]], u);
  w.put(b.torso, w.walnut, turn(body, 20, 3));
  w.put(b.torso, w.team, coat(body, (a) => (-0.1 + 0.02 * Math.sin(a * 3 + 0.5) + 0.01 * Math.sin(a * 7)) * u, (a) => (0.37 + 0.012 * Math.sin(a * 4)) * u, 0.011 * u, 26, 9));
  const rxB = 0.11 * u;
  for (const [x, y, s] of [[0.06, 0.25, 1], [-0.05, 0.1, 0.7], [0.03, 0.02, 0.6], [Math.PI * 0.11 + 0.02, 0.22, 1], [Math.PI * 0.11 - 0.06, 0.06, 0.8], [Math.PI * 0.11 + 0.08, 0.0, 0.6], [-0.2, 0.3, 0.6], [0.21, 0.16, 0.6]]) {
    const yy = y * u, a = (x * u) / rxB, r = body.r(yy) + 0.024 * u;
    w.put(b.torso, w.ivory, plate(star(0.03 * u * s, 0.012 * u * s, 5), 0.012 * u, 0.004 * u), at(Math.sin(a) * r, yy, Math.cos(a) * r, 0, a, 0));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.09], [0.02, 0.1], [0.05, 0.085]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.032 * u], [-m.shoulderX * 0.7, 0.04 * u], [0, 0.04 * u], [m.shoulderX * 0.7, 0.04 * u], [m.shoulderX, 0.032 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the bandolier: a leather strap from the right shoulder to the left hip, a row of stars pinned along it
  const ls = sides(ctx)[0].sx;
  const strap = [
    new Vector3(-ls * 0.09 * u, top + 0.03 * u, -0.06 * u), new Vector3(-ls * 0.07 * u, top + 0.015 * u, 0.07 * u),
    new Vector3(0, 0.19 * u, body.r(0.19 * u) + 0.012 * u), new Vector3(ls * 0.075 * u, 0.04 * u, body.r(0.04 * u) + 0.008 * u),
    new Vector3(ls * 0.11 * u, -0.06 * u, 0.0), new Vector3(ls * 0.02 * u, 0.0, -0.11 * u), new Vector3(-ls * 0.07 * u, 0.2 * u, -0.12 * u),
    new Vector3(-ls * 0.09 * u, top + 0.03 * u, -0.06 * u),
  ];
  w.put(b.torso, w.leather, tube(strap, k(0.016 * u), 6, 28));
  for (const t of [0.22, 0.42, 0.62, 0.82]) {
    const y = top + 0.02 * u - t * (top + 0.04 * u), x = -ls * 0.08 * u + t * ls * 0.17 * u, z = body.r(Math.max(y, -0.02 * u)) + 0.03 * u;
    shuriken(b.torso, at(x, y, z, 0, 0, t * 2), 0.06 * u);
  }

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.048 * u);
    // a little enamel cap on each shoulder
    w.put(s.sh, w.team, turn(new Profile([[-0.06, 0.07], [-0.02, 0.08], [0.03, 0.07], [0.055, 0.035], [0.065, 0]], u), 14, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.034 * u, 0.028 * u, w.maple, w.walnut, 0.036 * u);
    w.put(s.el, w.walnut, coat(fa, k(-m.foreArm * 0.88), k(-m.foreArm * 0.6), 0.008 * u, 12, 2));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.046 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.038 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    // tiptoe slippers: long ink points curling up at the toe, a team pompom on the curl
    const y0 = -m.shin + 0.035 * u;
    w.put(s.kn, w.ink, turn(new Profile([[-0.06, 0], [-0.04, 0.045], [0.0, 0.05], [0.06, 0.042], [0.12, 0.024], [0.16, 0.012]], u), 12, 2), at(0, y0, 0.02 * u, Math.PI / 2, 0, 0, 1, 1, 0.7));
    const curl = [new Vector3(0, y0, 0.17 * u), new Vector3(0, y0 + 0.02 * u, 0.22 * u), new Vector3(0, y0 + 0.07 * u, 0.235 * u), new Vector3(0, y0 + 0.095 * u, 0.205 * u)];
    w.put(s.kn, w.ink, tube(curl, (t) => (0.014 - 0.006 * t) * u, 6, 8));
    w.ball(s.kn, w.team, 0.024 * u, 0, y0 + 0.1 * u, 0.2 * u, 8);
  }

  // head: a round bead with cat's ears, a sly sideways look and whiskers
  const hu = u * 1.18;
  const head = new Profile([[-0.03, 0.04], [0.0, 0.09], [0.07, 0.145], [0.15, 0.158], [0.24, 0.135], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.158 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // a walnut cap of fur over the crown, coming to a widow's peak
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.2 + 0.07 * Math.cos(a) - 0.04 * Math.max(0, Math.cos(a) - 0.9) * 10 : 0.2 + 0.03 * Math.sin(a * 6)) * hu, k(0.31 * hu), e, 36, 5));
  // ears: turned walnut cones, enamel inside
  for (const x of [-1, 1]) {
    const earM = at(x * 0.1 * hu, 0.25 * hu, -0.01 * hu, 0, 0, -x * 0.35);
    const ear = new Profile([[0, 0.065], [0.05, 0.055], [0.11, 0.025], [0.15, 0]], hu);
    w.put(b.neck, w.walnut, turn(ear, 10, 2), Matrix.Scaling(1, 1, 0.55).multiply(earM));
    w.put(b.neck, w.team, plate([[-0.042, 0.0], [0.042, 0.0], [0.0, 0.11]].map(([px, py]): Pt => [px * hu, py * hu]), 0.012 * hu, 0.004 * hu), at(0, 0.008 * hu, 0.03 * hu).multiply(earM));
  }
  // eyes slid to one side, half shut, tilted up at the outer ends
  for (const x of [-1, 1]) w.put(b.neck, w.ink, stroke(head, F([[x * 0.03 + ls * 0.015, 0.146], [x * 0.062 + ls * 0.015, 0.15], [x * 0.092 + ls * 0.015, 0.162]]), leaf(0.016 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[ls * 0.03, 0.18], [ls * 0.06, 0.196], [ls * 0.095, 0.19]]), leaf(0.012 * hu), e, rx, 8));
  // a rouge nose, a little w of a mouth, three whiskers a side
  w.put(b.neck, w.rouge, blob(head, 0, 0.1 * hu, 0.016 * hu, 0.012 * hu, e * 1.5, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.078], [-0.015, 0.068], [0, 0.08], [0.015, 0.068], [0.03, 0.078]]), leaf(0.009 * hu), e, rx, 10));
  for (const x of [-1, 1]) for (const [y0, y1] of [[0.1, 0.11], [0.09, 0.085], [0.08, 0.06]]) w.put(b.neck, w.ink, stroke(head, F([[x * 0.04, y0], [x * 0.09, (y0 + y1) / 2 + 0.004], [x * 0.14, y1]]), leaf(0.007 * hu), e, rx, 8));

  // a team collar with a brass bell on it (a cat burglar's private joke)
  w.put(b.torso, w.team, turn(new Profile([[m.torso - 0.035 * u, 0.06 * u], [m.torso - 0.02 * u, 0.075 * u], [m.torso + 0.005 * u, 0.072 * u], [m.torso + 0.02 * u, 0.055 * u]]), 16, 1));
  w.put(b.torso, w.brass, turn(new Profile([[-0.03, 0], [-0.025, 0.02], [0.0, 0.026], [0.02, 0.018], [0.03, 0]], u), 10, 2), at(0, m.torso - 0.04 * u, 0.08 * u));

  // the tail: a long walnut S that rises behind her higher than her ears, ringed in enamel
  const L = -ls;
  const tailPts = [new Vector3(0, -0.04 * u, -0.09 * u), new Vector3(L * 0.03 * u, -0.14 * u, -0.22 * u), new Vector3(L * 0.14 * u, -0.04 * u, -0.32 * u), new Vector3(L * 0.24 * u, 0.2 * u, -0.3 * u), new Vector3(L * 0.27 * u, 0.48 * u, -0.24 * u), new Vector3(L * 0.2 * u, 0.7 * u, -0.22 * u), new Vector3(L * 0.1 * u, 0.74 * u, -0.26 * u), new Vector3(L * 0.08 * u, 0.66 * u, -0.28 * u)];
  const tr = (t: number) => (0.036 - 0.014 * t) * u;
  w.put(b.hip, w.walnut, tube(tailPts, tr, 10, 30));
  const tc = spline(tailPts.map((v) => [v.x, v.y, v.z]), 30).map((p) => new Vector3(p[0], p[1], p[2]));
  for (const t of [0.3, 0.42, 0.54, 0.66, 0.78, 0.9]) { const c = tc[Math.round(t * 30)]; w.put(b.hip, w.team, ballGeo(tr(t) * 1.4, 10), at(c.x, c.y, c.z)); }
  { const c = tc[30]; w.put(b.hip, w.ivory, ballGeo(tr(1) * 1.6, 10), at(c.x, c.y, c.z)); }

  // a star cocked in each hand, ready to fling
  for (const [j, a] of [[0, -0.45], [1, 0.45]] as const) shuriken(b.rightHand, at(Math.sin(a) * 0.05 * u, 0.01 * u, 0.055 * u + j * 0.008 * u, 0.5, 0, a), 0.13 * u);
  const lh = sides(ctx)[0].ha;
  for (const [j, a] of [[0, -0.5], [1, 0], [2, 0.5]] as const) shuriken(lh, at(Math.sin(a) * 0.045 * u, 0.01 * u, 0.05 * u + j * 0.008 * u, 0.5, 0, a * 0.8), 0.11 * u);
  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.1, bulk: 0.8 }, build: ninja };
export default design;
