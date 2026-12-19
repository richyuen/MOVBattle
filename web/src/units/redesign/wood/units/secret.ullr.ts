import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, DEG, Profile, grid, facing, thin, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, sides } from "../shop";

// The bandolier hunter: a frost hunter dressed for the long cold, loaded like a walking armoury. Two leather
// bandoliers cross over his enamel parka, front and back, and each carries hatchets with blades of blue frost crystal,
// slung head-up and ready to pull. Rime crusts his hem, cuffs and boot-tops, icicles hang off the hem, and he squints
// through walnut slit snow-goggles with frost on his brows. He walks on great walnut snowshoes and throws in threes:
// one hatchet in his right fist, two fanned in his left.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const line2 = (a: Vector3, c: Vector3): Vector3[] => [a, c];

/** A wall turned round only part of the way, open across the front; points lean back as they rise */
function cowl(f: Profile, open: number, inset: number, lean: (y: number) => number, seg = 18): Geo {
  const a0 = open, a1 = Math.PI * 2 - open;
  const ys = thin(f.rows(3).map((y): Pt => [y, f.r(y)]));
  const rows = ys.map(([y, r]) => Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg, q = Math.max(0, r - inset); return new Vector3(Math.sin(a) * q, y, Math.cos(a) * q - lean(y)); }));
  return facing(grid(rows, false), (x, y, z) => (inset > 0 ? [-x, 0, -(z + lean(y))] : [x, 0, z + lean(y)]));
}

/** A lumpy ring of rime round a turned part, at height y */
const rime = (r0: number, y: number, h: number) =>
  turn(new Profile(Array.from({ length: 5 }, (_, j): Pt => [y + (j / 4 - 0.5) * h, r0 + Math.sin((j / 4) * Math.PI) * h * 0.5])), 7, 2);

function hunter(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY, T = m.torso;
  const frost: Stain = { mat: ctx.mat("wood", new Color3(0.32, 0.72, 1), { roughness: 0.1, emissive: new Color3(0.04, 0.2, 0.36) }), grain: 0 };

  // a throwing hatchet built up +Y: walnut haft, brass collar, a crescent bit of frost crystal off to +X
  const hatchet = (joint: TransformNode, M: Matrix, s = 1) => {
    const q = u * s;
    w.put(joint, w.walnut, turn(new Profile([[-0.1, 0], [-0.09, 0.026], [-0.06, 0.02], [0.3, 0.018], [0.4, 0.02], [0.42, 0]], q), 8, 1), M);
    w.put(joint, w.brass, turn(new Profile([[0.3, 0.026], [0.32, 0.03], [0.38, 0.03], [0.4, 0.024]], q), 8, 1), M);
    const bit: Pt[] = [[0.0, 0.39], [0.07, 0.41], [0.14, 0.46], [0.22, 0.5], [0.25, 0.4], [0.24, 0.3], [0.22, 0.2], [0.14, 0.24], [0.07, 0.29], [0.0, 0.31]].map(([x, y]): Pt => [x * q, y * q]);
    w.put(joint, frost, plate(bit, 0.04 * q, 0.014 * q), M);
    w.put(joint, frost, turn(new Profile([[0, 0.024], [0.05, 0.018], [0.09, 0]], q), 5, 1), at(-0.01 * q, 0.35 * q, 0, 0, 0, Math.PI / 2).multiply(M));
  };

  // ---- the parka: enamel, bulky, rimed at the hem and the throat
  const coatP = new Profile([[-0.06 * u, 0.17 * u], [0.05 * u, 0.18 * u], [top * 0.6, 0.19 * u], [top, 0.17 * u], [top + 0.05 * u, 0.12 * u], [T, 0.09 * u]]);
  w.put(b.torso, w.team, turn(coatP, 22, 3));
  const skirt = new Profile([[-0.3, 0.215], [-0.27, 0.22], [-0.1, 0.19], [0.0, 0.175], [0.05, 0.17]], u);
  w.put(b.hip, w.team, turn(skirt, 22, 2));
  w.put(b.hip, frost, rime(0.2 * u, -0.29 * u, 0.07 * u));
  // icicles round the hem
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2 + 0.2, l = (0.07 + 0.04 * ((j * 7) % 3)) * u;
    w.put(b.hip, frost, turn(new Profile([[-l, 0], [-l * 0.5, 0.012 * u], [0, 0.022 * u]]), 5, 2), at(Math.sin(a) * 0.215 * u, -0.31 * u, Math.cos(a) * 0.215 * u));
  }
  w.put(b.torso, frost, rime(0.1 * u, T - 0.03 * u, 0.07 * u));
  // a walnut belt and toggles down the front
  w.put(b.hip, w.leather, coat(skirt, k(-0.02 * u), k(0.03 * u), 0.012 * u, 22, 1));
  for (const y of [0.06, 0.16, 0.26]) w.put(b.torso, w.walnut, turn(new Profile([[-0.04, 0], [-0.03, 0.015], [0.03, 0.015], [0.04, 0]], u), 6, 1), at(0, y * u, coatP.r(y * u) + 0.01 * u, 0, 0, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.08, 0], [-0.04, 0.12], [0.03, 0.13]], u), 14, 1));

  // ---- two bandoliers crossed over the parka, front and back, each hung with spare hatchets
  const bc = top * 0.5, bd = top * 0.42, bw = 0.035 * u;
  for (const sg of [1, -1]) {
    w.put(b.torso, w.leather, coat(coatP, (a) => bc + sg * bd * Math.sin(a) - bw, (a) => bc + sg * bd * Math.sin(a) + bw, 0.016 * u, 28, 2));
    // the hatchets ride high on the chest and high on the back, blades turned in over the chest, one on each side of each face
    for (const a of [sg * 42, 180 - sg * 42]) {
      const ar = a * DEG, y = bc + sg * bd * Math.sin(ar), r = coatP.r(y) + 0.045 * u, sx = Math.sign(Math.sin(ar));
      const face = Math.cos(ar) > 0 ? 0 : Math.PI;
      hatchet(b.torso, at(0, -0.36 * u, 0, 0, (sx > 0) === (face === 0) ? face + Math.PI : face, 0.2).multiply(Matrix.Translation(Math.sin(ar) * r, y, Math.cos(ar) * r)), 0.85);
    }
  }
  for (const z of [1, -1]) w.put(b.torso, w.brass, plate([[-0.05, -0.05], [0.05, -0.05], [0.05, 0.05], [-0.05, 0.05]].map(([x, y]): Pt => [x * u, y * u]), 0.025 * u, 0.008 * u), at(0, bc, z * (coatP.r(bc) + 0.02 * u), 0, 0, Math.PI / 4));

  // ---- limbs
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.06 * u, 0.05 * u, w.maple, w.walnut, 0.075 * u);
    const sleeve = new Profile([[-m.upperArm * 1.02, 0.07 * u], [-m.upperArm * 0.6, 0.085 * u], [-0.02 * u, 0.1 * u], [0.04 * u, 0.08 * u], [0.08 * u, 0]]);
    w.put(s.sh, w.team, turn(sleeve, 14, 2), at(s.sx * 0.01 * u, 0, 0));
    const fa = w.limb(s.el, m.foreArm, 0.052 * u, 0.046 * u, w.maple, w.walnut, 0.058 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.6), k(0), 0.02 * u, 12, 3));
    w.put(s.el, frost, rime(0.062 * u, -m.foreArm * 0.66, 0.06 * u));
    w.fist(s.ha, 0.06 * u, s.sx, w.leather);
    w.limb(s.hp, m.thigh, 0.075 * u, 0.06 * u, w.walnut, w.walnut, 0.08 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.06 * u, 0.052 * u, w.maple, w.walnut, 0.065 * u);
    // tall mukluks rimed at the top
    const sh = m.shin;
    w.put(s.kn, w.leather, turn(new Profile([[-sh, 0.07 * u], [-sh * 0.6, 0.075 * u], [-sh * 0.45, 0.08 * u]]), 12, 1));
    w.put(s.kn, frost, rime(0.075 * u, -sh * 0.45, 0.06 * u));
    w.clog(s.kn, 0.075 * u, 0.13 * u, 0.08 * u, w.leather, w.walnut);
    // the snowshoe: a walnut teardrop frame, laced across
    const y0 = -sh + 0.012 * u;
    const loopPts = Array.from({ length: 21 }, (_, j) => { const a = (j / 20) * Math.PI * 2, f = 1 + 0.25 * Math.cos(a); return V(Math.sin(a) * 0.13 * u * f, y0, (0.03 + Math.cos(a) * 0.26) * u); });
    w.put(s.kn, w.walnut, tube(loopPts, k(0.016 * u), 5));
    for (const z of [-0.12, 0.0, 0.14]) w.put(s.kn, w.leather, tube(line2(V(-0.13 * u * (1 - Math.abs(z) * 2), y0, z * u), V(0.13 * u * (1 - Math.abs(z) * 2), y0, z * u)), k(0.008 * u), 4));
    w.put(s.kn, w.leather, tube(line2(V(0, y0, -0.22 * u), V(0, y0, 0.27 * u)), k(0.008 * u), 4));
  }

  // ---- the head: squinting through slit snow-goggles, frost on the brows, under a round enamel hood
  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.155], [0.15, 0.165], [0.24, 0.14], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.16 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // the goggles: a walnut band round the head, two ink slits, a brass rivet at each temple
  w.put(b.neck, w.walnut, coat(head, k(0.12 * hu), k(0.16 * hu), e * 1.6, 24, 2));
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.14], [x * 0.058, 0.137], [x * 0.09, 0.142]]), leaf(0.012 * hu), e * 2.8, rx, 8));
    w.ball(b.neck, w.brass, 0.018 * hu, x * head.r(0.14 * hu) * 0.92, 0.14 * hu, head.r(0.14 * hu) * 0.4, 6);
    w.put(b.neck, frost, stroke(head, F([[x * 0.02, 0.18], [x * 0.065, 0.192], [x * 0.11, 0.178]]), leaf(0.03 * hu), e * 1.4, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.09 * hu, 0.026 * hu, 0.018 * hu, e * 0.7, rx));
  }
  // a gritted, chattering mouth
  w.put(b.neck, w.ink, plate([[-0.045, 0.0], [0.045, 0.0], [0.04, -0.022], [-0.04, -0.022]].map(([x, y]): Pt => [x * hu, y * hu]), 0.01 * hu, 0.003 * hu), at(0, 0.07 * hu, head.r(0.06 * hu) + 0.002 * hu, -0.2));
  w.put(b.neck, w.ivory, plate(roundRect2(0.075 * hu, 0.01 * hu), 0.012 * hu, 0.003 * hu), at(0, 0.06 * hu, head.r(0.06 * hu) + 0.006 * hu, -0.2));
  const hood = new Profile([[-0.03, 0.15], [0.05, 0.19], [0.16, 0.205], [0.27, 0.18], [0.34, 0.12], [0.38, 0.05], [0.39, 0]], hu);
  const lean = (y: number) => Math.max(0, y - 0.25 * hu) * 0.4;
  w.put(b.neck, w.team, cowl(hood, 58 * DEG, 0, lean));
  w.put(b.neck, w.walnut, cowl(hood, 58 * DEG, 0.02 * hu, lean));
  const edge = thin(hood.rows(3).map((y): Pt => [y, hood.r(y)]));
  const rimPts = [...edge.map(([y, r]) => V(Math.sin(58 * DEG) * (r - 0.01 * hu), y, Math.cos(58 * DEG) * (r - 0.01 * hu) - lean(y))), ...[...edge].reverse().slice(1).map(([y, r]) => V(-Math.sin(58 * DEG) * (r - 0.01 * hu), y, Math.cos(58 * DEG) * (r - 0.01 * hu) - lean(y)))];
  w.put(b.neck, frost, tube(rimPts, k(0.022 * hu), 6));

  // ---- the volley: one hatchet in the right fist, two fanned in the left
  // (his to throw: the hatchet itself leaves the fist, Workshop.thrown)
  w.thrown(b.rightHand, held(0, 0, 90 * DEG).multiply(Matrix.RotationX(-0.3)), () => hatchet(b.rightHand, Matrix.Identity(), 1.2));
  for (const r of [-0.3, 0.3]) hatchet(b.leftHand, held(0, 0, 90 * DEG).multiply(Matrix.RotationX(-0.2)).multiply(Matrix.RotationY(r)), 1.1);
  w.finish();
}

const roundRect2 = (wd: number, h: number): Pt[] => [[-wd / 2, h / 2], [wd / 2, h / 2], [wd / 2, -h / 2], [-wd / 2, -h / 2]];

const design: UnitDesign = { proportions: { scale: 1.28, bulk: 0.95, headSize: 1.05 }, build: hunter };
export default design;
