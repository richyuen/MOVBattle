import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides, spline } from "../shop";

// The poisoner: a slight archer under a spotted toadstool cap, a squat amphora of glowing green venom hung at her hip
// with arrows standing in it to soak, green dripping down its belly. Her bow is a string of turned beads with a venom
// drop at each tip, and the arrow on the string ends in a fat green bulb. One eye shut, a sly smile.

function poisoner(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx), ls = lr[0].sx;
  const venom: Stain = { mat: ctx.mat("wood", new Color3(0.42, 1, 0.12), { roughness: 0.18, emissive: new Color3(0.16, 0.5, 0.04) }), grain: 0 };

  // a slim urn-shaped torso: a team tunic with a walnut sash
  const urn = new Profile([[-0.13, 0.11], [-0.08, 0.13], [0.04, 0.12], [0.18, 0.105], [0.3, 0.11], [0.37, 0.095], [0.42, 0.06], [0.46, 0.05]], u);
  w.put(b.torso, w.maple, turn(urn, 20, 3));
  w.put(b.torso, w.team, coat(urn, (a) => (-0.12 + 0.015 * Math.sin(a * 4)) * u, (a) => (0.37 + 0.012 * Math.sin(a * 3 + 1)) * u, 0.011 * u, 26, 8));
  // a venom-green hem stripe and a walnut sash tied at the waist
  w.put(b.torso, venom, coat(urn, (a) => (-0.1 + 0.015 * Math.sin(a * 4)) * u, (a) => (-0.085 + 0.015 * Math.sin(a * 4)) * u, 0.016 * u, 26, 1));
  w.put(b.torso, w.walnut, coat(urn, k(0.0), k(0.04 * u), 0.02 * u, 22, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.07, 0.1], [0.02, 0.115], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.034 * u], [-m.shoulderX * 0.7, 0.042 * u], [0, 0.04 * u], [m.shoulderX * 0.7, 0.042 * u], [m.shoulderX, 0.034 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the venom amphora, slung low on the draw-hand hip from the sash
  const rs = lr[0].sx;
  const amph = new Profile([[0, 0.0], [0.03, 0.06], [0.1, 0.11], [0.18, 0.115], [0.25, 0.08], [0.29, 0.04], [0.34, 0.035], [0.36, 0.05], [0.37, 0.045]], u);
  const aM = at(rs * 0.2 * u, -0.36 * u, 0.05 * u, 0, 0, -rs * 0.12, 1.35);
  w.put(b.torso, w.team, turn(amph, 18, 3), aM);
  w.put(b.torso, w.ivory, coat(amph, k(0.17 * u), k(0.2 * u), 0.004 * u, 18, 1), aM);
  // two handles to its shoulders
  for (const x of [-1, 1]) w.put(b.torso, w.walnut, tube([new Vector3(x * 0.04 * u, 0.33 * u, 0), new Vector3(x * 0.1 * u, 0.32 * u, 0), new Vector3(x * 0.1 * u, 0.24 * u, 0), new Vector3(x * 0.07 * u, 0.22 * u, 0)], k(0.011 * u), 5, 8), aM);
  // the venom brimming in its mouth, running down the belly in drips
  w.put(b.torso, venom, turn(new Profile([[0.3, 0.05], [0.35, 0.062], [0.39, 0.06], [0.42, 0.035], [0.43, 0]], u), 14, 1), aM);
  for (const [a, l] of [[0.2, 0.12], [-0.5, 0.18], [0.9, 0.09], [2.4, 0.15]]) {
    const pts: Pt[] = [[a * 0.115 * u, 0.36 * u], [a * 0.115 * u + 0.004 * u, (0.36 - l * 0.5) * u], [a * 0.115 * u, (0.36 - l) * u]];
    w.put(b.torso, venom, stroke(amph, pts, tail(0.05 * u), 0.01 * u, 0.115 * u, 8), aM);
    w.put(b.torso, venom, blob(amph, a * 0.115 * u, (0.36 - l) * u, 0.022 * u, 0.026 * u, 0.012 * u, 0.115 * u), aM);
  }
  // arrows standing in it to soak
  for (const [x, z, h, lean] of [[0.015, 0.01, 0.42, 0.12], [-0.018, -0.008, 0.5, -0.1], [0.002, -0.02, 0.36, 0.05]]) {
    const A = at(x * u, 0.2 * u, z * u, -0.08, 0, lean).multiply(aM);
    w.put(b.torso, w.oak, tube([new Vector3(0, 0, 0), new Vector3(0, h * u, 0)], k(0.008 * u), 5), A);
    for (let f = 0; f < 3; f++) w.put(b.torso, w.ivory, plate([[0, 0], [0.04, 0.02], [0.045, 0.1], [0.01, 0.11], [0, 0.1]].map(([px, py]): Pt => [px * u, py * u]), 0.005 * u, 0.002 * u), at(0, (h - 0.11) * u, 0, 0, (f / 3) * Math.PI * 2).multiply(A));
  }
  // the strap from the sash to its neck
  w.put(b.torso, w.leather, tube([new Vector3(rs * 0.1 * u, 0.02 * u, 0.08 * u), new Vector3(rs * 0.16 * u, -0.02 * u, 0.06 * u), Vector3.TransformCoordinates(new Vector3(0, 0.32 * u, 0.04 * u), aM)], k(0.01 * u), 5, 8));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.048 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.11, 0.07], [-0.08, 0.08], [0.0, 0.075], [0.04, 0.05], [0.06, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.2));
    const fa = w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.038 * u);
    if (s.sx !== ls) w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.35), 0.011 * u, 14, 3));
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.048 * u, 0.04 * u, w.maple, w.walnut, 0.054 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.044 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.85), k(-m.shin * 0.6), 0.009 * u, 14, 2));
    // pointed slippers
    w.clog(s.kn, 0.055 * u, 0.15 * u, 0.055 * u, w.team, w.walnut);
  }

  // head: a narrow egg under a big spotted toadstool cap
  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.09], [0.08, 0.14], [0.17, 0.145], [0.24, 0.12], [0.28, 0.0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  // walnut hair hanging straight to the jaw under the cap
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.45 ? 0.22 : 0.05 + 0.02 * Math.sin(a * 5)) * hu, k(0.28 * hu), 0.009 * hu, 36, 5));
  const cap = new Profile([[0, 0.24], [0.012, 0.27], [0.05, 0.25], [0.11, 0.18], [0.15, 0.09], [0.17, 0.0]], hu);
  const cM = at(0, 0.21 * hu, -0.01 * hu, -0.1, 0, ls * 0.12);
  w.put(b.neck, w.ivory, turn(new Profile([[-0.005, 0.0], [0.0, 0.24], [0.012, 0.25]], hu), 22, 1), cM);
  w.put(b.neck, w.team, turn(cap, 24, 3), cM);
  // ivory spots, big and few
  const spots: [number, number, number][] = [[0, 0.05, 0.03], [0.9, 0.06, 0.026], [1.9, 0.05, 0.032], [2.9, 0.06, 0.026], [4.0, 0.05, 0.03], [5.1, 0.06, 0.028], [0.45, 0.13, 0.022], [2.4, 0.12, 0.024], [4.5, 0.13, 0.022], [3.3, 0.155, 0.018]];
  for (const [a, y, r] of spots) w.put(b.neck, w.ivory, blob(cap, a * 0.15 * hu, y * hu, r * hu, r * hu, 0.005 * hu, 0.15 * hu, 0.15, a), cM);
  // gills under the brim
  w.put(b.neck, w.walnut, turn(new Profile([[-0.004, 0.06], [0.0, 0.235], [0.004, 0.0]], hu), 24, 1), at(0, 0.01 * hu, 0).multiply(cM));

  const rx = 0.145 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // one sly slit eye, the other shut in a curved lash, a crooked smile
  w.part(b.neck, "eyes", new Vector3(0, 0.1517 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[ls * 0.03, 0.15], [ls * 0.06, 0.155], [ls * 0.09, 0.15]]), leaf(0.016 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[ls * 0.025, 0.185], [ls * 0.06, 0.18], [ls * 0.1, 0.192]]), leaf(0.012 * hu), e, rx, 8));
  w.part(b.neck, "eyes", new Vector3(0, 0.1517 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.03, 0.155], [-ls * 0.06, 0.145], [-ls * 0.09, 0.155]]), leaf(0.014 * hu), e, rx, 8)));
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.095 * hu, 0.1 * hu, 0.02 * hu, 0.015 * hu, e * 0.7, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.075], [0.0, 0.068], [0.03, 0.072], [0.045, 0.085]]), leaf(0.011 * hu), e, rx, 10));
  // a venom-green beauty spot under the shut eye
  w.put(b.neck, venom, blob(head, -ls * 0.07 * hu, 0.125 * hu, 0.01 * hu, 0.01 * hu, e * 1.2, rx));

  // the bow, held out in the right fist (the stance puts that fist forward, its +Z up and +Y back at her): a string of turned maple beads on a walnut core, tipped each end with a venom drop
  const bh = lr[1].ha;
  // built with its length up +Y and the string toward -Z, then stood up the fist's +Z with the string toward its +Y
  const BM = Matrix.RotationX(Math.PI / 2);
  const L = 0.68 * u;
  const curve = (t: number) => new Vector3(0, t * L, -0.13 * u * t * t + 0.03 * u);
  const core: Vector3[] = [];
  for (let j = 0; j <= 12; j++) core.push(curve(-1 + j / 6));
  w.put(bh, w.walnut, tube(spline(core.map((v) => [v.x, v.y, v.z]), 30).map((p) => new Vector3(p[0], p[1], p[2])), k(0.016 * u), 6), BM);
  for (let j = 1; j <= 8; j++) {
    for (const sy of [-1, 1]) {
      const t = sy * (0.14 + j * 0.095), c = curve(t), d = curve(t + 0.01).subtract(curve(t - 0.01));
      const ang = Math.atan2(d.z, d.y), r = (0.038 - 0.0018 * j) * u;
      w.put(bh, j % 2 === 0 ? w.team : w.maple, turn(new Profile([[-r * 1.1, r * 0.5], [-r * 0.6, r * 0.95], [0, r], [r * 0.6, r * 0.95], [r * 1.1, r * 0.5]]), 8, 1), at(c.x, c.y, c.z, ang).multiply(BM));
    }
  }
  // the grip: a team-enamel spool
  w.put(bh, w.team, turn(new Profile([[-0.09, 0.03], [-0.07, 0.04], [0.07, 0.04], [0.09, 0.03]], u), 12, 1), at(0, 0, 0.03 * u).multiply(BM));
  // venom drops hanging off both tips
  const tipLo = curve(-1), tipHi = curve(1);
  for (const tip of [tipLo, tipHi]) {
    w.put(bh, venom, turn(new Profile([[-0.05, 0], [-0.035, 0.022], [-0.01, 0.026], [0.01, 0.012], [0.02, 0]], u), 10, 2), at(tip.x, tip.y - (tip === tipLo ? 0.0 : 0.0), tip.z).multiply(BM));
  }
  // the string
  w.put(bh, w.ivory, tube([tipLo, tipHi], k(0.005 * u), 4), BM);
  // the arrow on the string, its head a fat glowing venom bulb
  const az0 = tipLo.z, az1 = 0.36 * u;
  w.put(bh, w.oak, tube([new Vector3(0.025 * u, 0, az0), new Vector3(0.025 * u, 0, az1)], k(0.008 * u), 5), BM);
  w.put(bh, venom, turn(new Profile([[0, 0.012], [0.02, 0.035], [0.05, 0.038], [0.09, 0.02], [0.12, 0]], u), 12, 2), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(0.025 * u, 0, az1 - 0.01 * u)).multiply(BM));
  for (let f = 0; f < 3; f++) w.put(bh, w.ivory, plate([[0, 0], [0.035, 0.02], [0.04, 0.09], [0.01, 0.1], [0, 0.09]].map(([px, py]): Pt => [px * u, py * u]), 0.005 * u, 0.002 * u), Matrix.RotationZ((f / 3) * Math.PI * 2).multiply(Matrix.RotationX(Math.PI / 2)).multiply(Matrix.Translation(0.025 * u, 0, az0 + 0.01 * u)).multiply(BM));

  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.08, bulk: 0.82 }, build: poisoner };
export default design;
