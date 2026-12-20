import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, spline } from "../shop";

// The frostbitten archer: a slim sentry so cold she has wound a team scarf up over her nose and screwed her eyes shut,
// and her top-knot has frozen into a cluster of ice crystals. Icicles hang from her jacket hem, a frost snowflake
// is pinned on her chest and a bigger one on her back. Her curved bow has a frost string and a glowing ice-crystal arrow.

function frostbitten(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx), ls = lr[0].sx;
  const frost: Stain = { mat: ctx.mat("wood", new Color3(0.3, 0.8, 1), { roughness: 0.1, emissive: new Color3(0.08, 0.42, 0.72) }), grain: 0 };
  const snow: Stain = { mat: ctx.mat("wood", new Color3(0.93, 0.97, 1), { roughness: 0.35, emissive: new Color3(0.3, 0.34, 0.4) }), grain: 0 };

  // a short team-enamel jacket turned like a bottle, flaring at the hip, icicles frozen under its hem
  const coatP = new Profile([[-0.25, 0.165], [-0.22, 0.175], [-0.12, 0.15], [-0.04, 0.125], [0.06, 0.12], [0.22, 0.125], [0.33, 0.115], [0.4, 0.07], [0.44, 0.05]], u);
  w.put(b.torso, w.maple, turn(coatP, 22, 3));
  w.put(b.torso, w.team, coat(coatP, (a) => (-0.235 + 0.01 * Math.sin(a * 5)) * u, (a) => (0.38 + 0.01 * Math.sin(a * 4)) * u, 0.011 * u, 26, 10));
  // a leather belt
  w.put(b.torso, w.leather, coat(coatP, k(-0.04 * u), k(-0.005 * u), 0.02 * u, 22, 2));
  // a big frost snowflake brooch on the chest
  const flake = (y: number, z: number, R: number) => {
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2 + Math.PI / 2, d = new Vector3(Math.cos(a), Math.sin(a), 0);
      const P = (r: number, off = 0) => new Vector3(d.x * r - d.y * off, y + d.y * r + d.x * off, z);
      w.put(b.torso, frost, tube([P(0), P(R)], (t) => (0.11 - 0.05 * t) * R, 6));
      for (const s of [-1, 1]) w.put(b.torso, frost, tube([P(R * 0.48), P(R * 0.76, s * R * 0.26)], k(0.055 * R), 5));
    }
    w.ball(b.torso, w.brass, 0.14 * R, 0, y, z, 8);
  };
  flake(0.2 * u, coatP.r(0.2 * u) + 0.02 * u, 0.12 * u);
  // icicles hanging off the jacket hem
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2 + 0.2, y0 = -0.23 * u, r = coatP.r(y0) + 0.005 * u, l = (0.07 + 0.05 * ((j * 7) % 3) / 2) * u;
    w.put(b.torso, frost, turn(new Profile([[-l, 0], [-l * 0.5, 0.012 * u], [0, 0.02 * u]]), 6, 1), at(Math.sin(a) * r, y0, Math.cos(a) * r));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.095], [0.02, 0.11], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [-m.shoulderX * 0.7, 0.044 * u], [0, 0.042 * u], [m.shoulderX * 0.7, 0.044 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the snowflake pinned to her back: six frost-blue arms with side twigs, a brass boss
  flake(0.17 * u, -coatP.r(0.2 * u) - 0.03 * u, 0.24 * u);

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    // puffed team sleeves
    const sl = new Profile([[-m.upperArm * 0.95, 0.045 * u], [-m.upperArm * 0.85, 0.06 * u], [-m.upperArm * 0.4, 0.065 * u], [-0.02 * u, 0.06 * u], [0.03 * u, 0.04 * u]]);
    w.put(s.sh, w.team, turn(sl, 14, 2), at(s.sx * 0.005 * u, 0, 0));
    w.put(s.sh, frost, coat(sl, k(-m.upperArm * 0.95), k(-m.upperArm * 0.86), 0.008 * u, 14, 1), at(s.sx * 0.005 * u, 0, 0));
    w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.04 * u);
    // fat team mittens
    w.put(s.ha, w.team, turn(new Profile([[-0.07, 0], [-0.05, 0.055], [0.0, 0.065], [0.05, 0.055], [0.08, 0.04], [0.1, 0.05], [0.12, 0.05]], u), 12, 2));
    w.put(s.ha, frost, turn(new Profile([[0.085, 0.045], [0.095, 0.058], [0.125, 0.058], [0.135, 0.045]], u), 12, 1));
    w.ball(s.ha, w.team, 0.028 * u, -s.sx * 0.045 * u, 0.0, 0.035 * u, 8);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.056 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.046 * u);
    // tall felted boots with snow on the cuff
    const boot = w.walnut;
    w.put(s.kn, boot, coat(sh, k(-m.shin * 0.88), k(-m.shin * 0.42), 0.014 * u, 14, 3));
    w.put(s.kn, frost, coat(sh, (a) => -m.shin * 0.46 + 0.008 * u * Math.sin(a * 3), (a) => -m.shin * 0.38 + 0.008 * u * Math.sin(a * 5), 0.026 * u, 14, 2));
    w.clog(s.kn, 0.065 * u, 0.13 * u, 0.075 * u, boot, w.ink);
  }

  // head: a long egg; the scarf is wound up over her nose, so only brows and squeezed eyes show
  const hu = u * 1.12;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.095], [0.08, 0.15], [0.18, 0.158], [0.27, 0.13], [0.34, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  // hair: walnut, with snow lying on top of it
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.35 ? 0.24 + 0.03 * Math.cos(a) : 0.08 + 0.02 * Math.sin(a * 3)) * hu, k(0.34 * hu), 0.01 * hu, 36, 5));
  const rx = 0.158 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // squeezed-shut eyes against the cold, under thin brows
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.175], [x * 0.06, 0.168], [x * 0.09, 0.176]]), leaf(0.016 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.018, 0.2], [x * 0.06, 0.212], [x * 0.105, 0.2]]), leaf(0.02 * hu), e, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.15 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  // the scarf: wound thick round the neck and up over the nose, a frosted rim, a tail blowing off behind
  const scarf = new Profile([[-0.06, 0.12], [-0.04, 0.155], [0.02, 0.17], [0.08, 0.172], [0.12, 0.17], [0.15, 0.162]], hu);
  w.put(b.neck, w.team, turn(scarf, 22, 2));
  for (const y of [-0.01, 0.06]) w.put(b.neck, w.ink, coat(scarf, k(y * hu), k((y + 0.008) * hu), 0.004 * hu, 22, 1));
  w.put(b.neck, frost, coat(scarf, k(0.135 * hu), k(0.15 * hu), 0.006 * hu, 22, 1));
  // the scarf tail, out behind and to one side
  // (a part of its own, lifted by her speed and sprung: render/unitLife.ts)
  w.part(b.neck, "sway", new Vector3(ls * 0.06 * hu, 0.06 * hu, -0.15 * hu), { droop: 0.25 }, () => w.put(b.neck, w.team, tube([new Vector3(ls * 0.06 * hu, 0.06 * hu, -0.15 * hu), new Vector3(ls * 0.1 * hu, 0.0, -0.25 * hu), new Vector3(ls * 0.13 * hu, -0.08 * hu, -0.33 * hu), new Vector3(ls * 0.16 * hu, -0.13 * hu, -0.38 * hu)], (t) => (0.04 - t * 0.012) * hu, 8, 12)));
  // her top-knot has frozen solid: a walnut bun with a fat cluster of ice crystals grown out of it
  const knot = new Profile([[0, 0.06], [0.03, 0.08], [0.07, 0.075], [0.1, 0.04], [0.11, 0]], hu);
  const kM = at(0, 0.3 * hu, -0.05 * hu, -0.4);
  w.put(b.neck, w.walnut, turn(knot, 14, 2), kM);
  w.put(b.neck, w.brass, coat(knot, k(0.0), k(0.025 * hu), 0.008 * hu, 14, 1), kM);
  for (const [h, r, rx2, rz2] of [[0.26, 0.05, -0.15, 0], [0.17, 0.038, 0.25, 0.5], [0.15, 0.035, 0.1, -0.6], [0.11, 0.03, -0.5, 0.3]]) {
    const crystal = new Profile([[-0.04 * hu, r * 0.8 * hu], [0, r * hu], [h * 0.7 * hu, r * hu], [h * hu, 0]]);
    w.put(b.neck, frost, turn(crystal, 6, 1), at(0, 0.07 * hu, 0, rx2, 0, rz2, 1.35).multiply(kM));
  }

  // the bow in the right fist: a deep, clean curve of team-enamelled maple, walnut tips, an ivory string, a frost arrow on it
  // (the shot holds the right fist out, its +Z up and +Y back at the archer: the bow is built up +Y with its string toward -Z and stood up there)
  const bh = lr[1].ha;
  w.held(bh, Matrix.RotationX(Math.PI / 2), () => {
  const L = 0.52 * u;
  const limbPts: number[][] = [];
  for (let j = 0; j <= 12; j++) { const t = -1 + j / 6; limbPts.push([0, t * L, -0.24 * u * t * t + 0.03 * u]); }
  const bowPath = spline(limbPts, 40).map((p) => new Vector3(p[0], p[1], p[2]));
  w.put(bh, w.team, tube(bowPath, (t) => (0.012 + 0.016 * Math.cos((t - 0.5) * Math.PI)) * u, 8));
  w.put(bh, frost, tube([new Vector3(0, -0.075 * u, 0.03 * u), new Vector3(0, 0.075 * u, 0.03 * u)], k(0.034 * u), 10));
  const tipZ = -0.24 * u + 0.03 * u;
  for (const sy of [-1, 1]) w.put(bh, w.walnut, turn(new Profile([[-0.03, 0.016], [0.0, 0.022], [0.03, 0.012], [0.05, 0]], u), 8, 1), at(0, sy * L, tipZ, sy > 0 ? 0 : Math.PI));
  // the string
  w.put(bh, frost, tube([new Vector3(0, -L, tipZ), new Vector3(0, L, tipZ)], k(0.008 * u), 4));
  // the arrow resting on the bow: a long shaft from the string forward to a glowing frost crystal
  const ax = 0.03 * u, az0 = tipZ, az1 = 0.3 * u;
  w.put(bh, w.oak, tube([new Vector3(ax, 0, az0), new Vector3(ax, 0, az1)], k(0.009 * u), 5));
  const crystal = new Profile([[0, 0.015], [0.03, 0.045], [0.09, 0.04], [0.15, 0]], u);
  w.put(bh, frost, turn(crystal, 6, 1), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(ax, 0, az1 - 0.01 * u)));
  for (let f = 0; f < 3; f++) w.put(bh, snow, plate([[0, 0], [0.035, 0.02], [0.04, 0.09], [0.01, 0.1], [0, 0.09]].map(([px, py]): Pt => [px * u, py * u]), 0.005 * u, 0.002 * u), Matrix.RotationZ((f / 3) * Math.PI * 2).multiply(Matrix.RotationX(Math.PI / 2)).multiply(Matrix.Translation(ax, 0, az0 + 0.01 * u)));
  });
  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.08, bulk: 0.85 }, build: frostbitten };
export default design;
