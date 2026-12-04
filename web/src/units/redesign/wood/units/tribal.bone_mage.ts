import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The bone mage, here a frail old seed-shaman: a spindly, stooped little elder hidden behind a tall painted spirit mask,
// a long ivory beard hanging below it and a cloak of big enamel leaves down his back. He leans on a staff taller than
// he is: a three-pronged fork cradling a glowing green seed, leaves hanging off it (the leaves he throws).

/** A pointed leaf seen face on, base at the origin, tip up +Y */
const leafPts = (wd: number, h: number): Pt[] => [
  [0, 0], [wd * 0.32, h * 0.1], [wd * 0.5, h * 0.3], [wd * 0.48, h * 0.52], [wd * 0.32, h * 0.76], [wd * 0.12, h * 0.93], [0, h],
  [-wd * 0.12, h * 0.93], [-wd * 0.32, h * 0.76], [-wd * 0.48, h * 0.52], [-wd * 0.5, h * 0.3], [-wd * 0.32, h * 0.1],
];

function boneMage(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const green: Stain = { mat: ctx.mat("wood", new Color3(0.3, 0.62, 0.1), { roughness: 0.2, emissive: new Color3(0.05, 0.1, 0.01) }), grain: 0 };
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.6, 1, 0.35), { roughness: 0.3, emissive: new Color3(0.35, 0.85, 0.15) }), grain: 0 };

  // a thin bottle-gourd body
  const g = new Profile([[-0.1, 0.08], [-0.05, 0.1], [0.06, 0.105], [0.15, 0.08], [0.24, 0.07], [0.33, 0.085], [0.4, 0.07], [0.45, 0.045]], u);
  w.put(b.torso, w.maple, turn(g, 18, 3));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0.08], [-0.09, 0.11], [-0.02, 0.11], [0.04, 0.09]], u), 16, 2));
  // a short enamel poncho hanging off the shoulders, its hem cut in points, an ivory zig-zag round it
  const pon = new Profile([[0.06 * u, m.shoulderX + 0.05 * u], [0.1 * u, m.shoulderX + 0.045 * u], [top - 0.04 * u, m.shoulderX + 0.02 * u], [top + 0.02 * u, m.shoulderX * 0.75], [top + 0.06 * u, 0.07 * u]]);
  w.put(b.torso, w.team, coat(pon, (a) => (0.06 + 0.05 * Math.abs(Math.sin(a * 4))) * u, k(top + 0.06 * u), 0.0, 40, 6));
  w.put(b.torso, w.ivory, coat(pon, (a) => (0.17 + 0.025 * Math.abs(Math.sin(a * 6))) * u, (a) => (0.2 + 0.025 * Math.abs(Math.sin(a * 6))) * u, 0.008 * u, 48, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [0, 0.04 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the cloak of leaves down his back, fanned, each with a walnut midrib
  for (let j = 0; j < 5; j++) {
    const t = (j - 2) / 2, L = (0.62 - Math.abs(t) * 0.12) * u;
    // hung tip-down from the shoulders, flaring out behind
    const M = at(t * 0.07 * u, top + 0.06 * u, -0.15 * u, 0.15, 0, Math.PI + t * 0.32);
    w.put(b.torso, w.team, plate(leafPts(0.2 * u, L), 0.022 * u, 0.008 * u, (x) => (x * x) / (0.5 * u)), M);
    w.put(b.torso, w.walnut, tube(line3(0, 0.04 * u, -0.014 * u, 0, L * 0.9, -0.014 * u), k(0.008 * u), 5), M);
  }

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.045 * u);
    const fa = w.limb(s.el, m.foreArm, 0.032 * u, 0.027 * u, w.maple, w.walnut, 0.036 * u);
    for (const y of [0.55, 0.68]) w.put(s.el, w.brass, coat(fa, k(-m.foreArm * y), k(-m.foreArm * y + 0.02 * u), 0.006 * u, 10, 1));
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    w.limb(s.kn, m.shin - 0.035 * u, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.046 * u);
    w.clog(s.kn, 0.05 * u, 0.12 * u, 0.055 * u, w.maple, w.walnut);
  }

  // head: a small bald bead mostly hidden behind the mask, with a long ivory beard hanging below
  const hu = u * 1.05;
  const head = new Profile([[-0.03, 0.04], [0.0, 0.09], [0.07, 0.14], [0.15, 0.15], [0.23, 0.13], [0.3, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const beard = new Profile([[-0.36, 0], [-0.3, 0.03], [-0.15, 0.07], [-0.02, 0.1], [0.04, 0.09], [0.08, 0]], hu);
  w.put(b.neck, w.ivory, turn(beard, 14, 2), at(0, 0.06 * hu, 0.11 * hu, -0.18));
  // the spirit mask: a tall ivory oval with an enamel rim, enamel zig-zags, slit ink eyes and a round open mouth
  const mw = 0.17 * hu, mh = 0.3 * hu;
  const oval: Pt[] = Array.from({ length: 20 }, (_, j): Pt => { const a = (j / 20) * Math.PI * 2; return [Math.cos(a) * mw * (1 - 0.18 * Math.max(0, -Math.sin(a))), Math.sin(a) * mh * (1 + 0.4 * Math.max(0, Math.sin(a)) ** 8)]; });
  const bowM = (x: number) => -(x * x) / (0.36 * hu);
  const mM = at(0, 0.17 * hu, 0.15 * hu, -0.05);
  w.put(b.neck, w.ivory, plate(oval, 0.03 * hu, 0.012 * hu, bowM), mM);
  w.put(b.neck, w.team, tube([...oval, oval[0]].map(([x, y]) => new Vector3(x * 0.97, y * 0.97, bowM(x) + 0.004 * hu)), k(0.024 * hu), 6), mM);
  const onMask = (x: number, y: number) => at(x, y, 0.02 * hu + bowM(x)).multiply(mM);
  // brow band and chin band
  for (const [y, h] of [[0.1, 0.035], [-0.165, 0.03]] as const) {
    const zz: Pt[] = [];
    for (let j = 0; j <= 8; j++) zz.push([(-0.13 + j * 0.0325) * hu, (y + (j % 2 ? h : 0)) * hu]);
    w.put(b.neck, w.team, tube(zz.map(([x, yy]) => new Vector3(x, yy, 0.018 * hu + bowM(x))), k(0.014 * hu), 5), mM);
  }
  for (const x of [-1, 1]) {
    // slit eyes slanting up, and an enamel teardrop under each
    w.put(b.neck, w.ink, plate(leafPts(0.028 * hu, 0.1 * hu), 0.01 * hu, 0.003 * hu), at(0, 0, 0, 0, 0, -x * Math.PI / 2 + x * 0.25).multiply(onMask(x * 0.015 * hu, 0.035 * hu)));
    w.put(b.neck, w.team, plate(leafPts(0.035 * hu, 0.07 * hu), 0.01 * hu, 0.003 * hu), onMask(x * 0.065 * hu, -0.055 * hu));
  }
  w.put(b.neck, w.ink, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return new Vector3(Math.cos(a) * 0.028 * hu, -0.095 * hu + Math.sin(a) * 0.034 * hu, 0.02 * hu); }), k(0.011 * hu), 6), mM);

  // the staff, held upright: a tall turned oak rod, brass-ringed, a leather grip and an enamel wrap, its head a three-pronged
  // fork cradling a glowing green seed, leaves hanging off it
  const S = Matrix.RotationX(0.08).multiply(Matrix.Translation(0, 0, 0.035 * u));
  const lo = -0.55 * u, hi = 1.3 * u;
  const rod = new Profile([[lo, 0], [lo + 0.02 * u, 0.022 * u], [0, 0.026 * u], [hi * 0.5, 0.024 * u], [hi - 0.04 * u, 0.03 * u], [hi, 0.042 * u], [hi + 0.03 * u, 0.04 * u]]);
  w.put(b.rightHand, w.oak, turn(rod, 10, 2), S);
  w.put(b.rightHand, w.leather, coat(rod, k(-0.09 * u), k(0.09 * u), 0.008 * u, 10, 3), S);
  w.put(b.rightHand, w.team, coat(rod, (a) => hi - 0.36 * u + 0.03 * u * Math.sin(a), k(hi - 0.06 * u), 0.012 * u, 12, 5), S);
  for (const y of [0.45, 0.75]) w.put(b.rightHand, w.brass, coat(rod, k(y * u), k((y + 0.025) * u), 0.008 * u, 10, 1), S);
  w.put(b.rightHand, w.brass, coat(rod, k(hi - 0.06 * u), k(hi + 0.01 * u), 0.01 * u, 12, 1), S);
  const oy = hi + 0.17 * u, orb = 0.085 * u;
  for (let j = 0; j < 3; j++) {
    const a = (j / 3) * Math.PI * 2 + 0.5, c = Math.cos(a), s = Math.sin(a);
    const P = (r: number, y: number) => new Vector3(c * r, y, s * r);
    w.put(b.rightHand, w.oak, tube([P(0, hi), P(0.05 * u, hi + 0.05 * u), P(0.1 * u, oy - 0.03 * u), P(0.1 * u, oy + 0.06 * u), P(0.05 * u, oy + 0.13 * u)], (t) => (0.026 - t * 0.012) * u, 6, 10), S);
    w.put(b.rightHand, w.brass, ballGeo(0.018 * u, 6), at(c * 0.05 * u, oy + 0.13 * u, s * 0.05 * u).multiply(S));
  }
  w.put(b.rightHand, glow, ballGeo(orb, 12), at(0, oy, 0).multiply(S));
  // leaves hanging off the fork on short cords
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * Math.PI * 2 + 0.2;
    w.put(b.rightHand, green, plate(leafPts(0.08 * u, 0.2 * u), 0.016 * u, 0.006 * u), at(0, 0, 0, 0.25, 0, Math.PI).multiply(Matrix.RotationY(a)).multiply(at(Math.cos(a) * 0.045 * u, hi + 0.02 * u, Math.sin(a) * 0.045 * u)).multiply(S));
  }
  w.finish();
}

const line3 = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => [new Vector3(ax, ay, az), new Vector3(bx, by, bz)];

const design: UnitDesign = { proportions: { scale: 0.95, bulk: 0.75, legLength: 1.02 }, build: boneMage };
export default design;
