import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The master with the sword rack: an old swordmaster who carries his whole school on his back, a tall walnut sword rack
// strapped on like a pack frame, three swords laid across its cradles so their hilts and points stick out past both
// shoulders, brass finials over his head. He stands in a long enamel coat with an ivory crossed collar, and fights with
// two blades held crossed in front of him in a guard: a long straight sword and a short broad sword-breaker with comb
// teeth to catch the blow, so every cut meets steel and is sent straight back. A sage's bald dome with a topknot,
// great ink brows and a long ivory moustache.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A straight sword laid along +Y: blade up from y=0, guard, grip and pommel below */
function sword(w: Workshop, j: TransformNode, M: Matrix, len: number, wide: number, pommel: Stain, gripS: Stain): void {
  const u = w.u, P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  w.put(j, w.pewter, plate(P([[-wide, 0], [wide, 0], [wide, len * 0.6], [wide * 0.8, len * 0.9], [0, len], [-wide * 0.8, len * 0.9], [-wide, len * 0.6]]), 0.022 * u, 0.008 * u), M);
  w.put(j, w.ink, plate(P([[-0.006, 0.05], [0.006, 0.05], [0.006, len * 0.85], [-0.006, len * 0.85]]), 0.026 * u, 0.003 * u), M);
  w.put(j, w.brass, turn(new Profile([[-0.14, 0], [-0.125, 0.032], [0, 0.026], [0.125, 0.032], [0.14, 0]], u), 10, 2), at(0, 0, 0, 0, 0, Math.PI / 2).multiply(M));
  w.put(j, gripS, turn(new Profile([[-0.24, 0], [-0.23, 0.032], [-0.2, 0.028], [-0.01, 0.03], [0.0, 0.02]], u), 10, 2), M);
  w.put(j, pommel, ballGeo(0.045 * u, 10), at(0, -0.24 * u, 0).multiply(M));
}

function master(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the long coat ----
  const chest = new Profile([[-0.08, 0.17], [0.0, 0.18], [0.12, 0.2], [top / u - 0.06, 0.21], [top / u + 0.02, 0.16], [m.torso / u - 0.02, 0.08]], u);
  w.put(b.torso, w.team, turn(chest, 24, 3));
  // crossed ivory collar down to the belt, an ink under-robe showing in the V
  const rxC = 0.2 * u;
  w.put(b.torso, w.ink, stroke(chest, [[0, top + 0.02 * u], [0, top - 0.12 * u], [0, 0.12 * u]], (t) => (0.1 * (1 - t) + 0.01) * u, 0.008 * u, rxC, 8));
  for (const x of [-1, 1]) w.put(b.torso, w.ivory, stroke(chest, [[x * 0.09 * u, m.torso - 0.02 * u], [x * 0.07 * u, top], [x * 0.02 * u, 0.2 * u], [-x * 0.035 * u, 0.06 * u]], k(0.04 * u), 0.012 * u, rxC, 12));
  // a broad brass-buckled belt
  w.put(b.torso, w.walnut, coat(chest, k(-0.04 * u), k(0.05 * u), 0.016 * u, 24, 1));
  w.put(b.torso, w.brass, plate([[-0.05 * u, -0.045 * u], [0.05 * u, -0.045 * u], [0.05 * u, 0.045 * u], [-0.05 * u, 0.045 * u]], 0.025 * u, 0.008 * u), at(0, 0.005 * u, chest.r(0.005 * u) + 0.02 * u));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.6, 0.07 * u], [0, 0.07 * u], [m.shoulderX * 0.6, 0.07 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // the coat's skirts, split front and back, to the knee
  const drop = m.thigh * 0.9;
  const skirt = new Profile([[-drop, 0.27 * u], [-drop + 0.03 * u, 0.28 * u], [-drop * 0.5, 0.23 * u], [-0.02 * u, 0.18 * u], [0.04 * u, 0.15 * u]]);
  w.put(b.hip, w.team, turn(skirt, 26, 3));
  w.put(b.hip, w.ivory, coat(skirt, k(-drop - 0.002 * u), k(-drop + 0.04 * u), 0.008 * u, 26, 1));
  // ink panels hanging down the front and back between the skirts
  for (const z of [1, -1]) w.put(b.hip, w.ink, stroke(skirt, [[z > 0 ? 0 : Math.PI * 0.25 * u, -0.04 * u], [z > 0 ? 0 : Math.PI * 0.25 * u, -drop * 0.5], [z > 0 ? 0 : Math.PI * 0.25 * u, -drop + 0.04 * u]], k(0.08 * u), 0.012 * u, z > 0 ? 0.25 * u : 0.25 * u, 8));
  // the coat's back panel: a brass crest of two crossed swords
  const cb = 0.2 * u, cz = -chest.r(cb) - 0.012 * u;
  for (const x of [-1, 1]) w.put(b.torso, w.brass, plate([[-0.012 * u, -0.1 * u], [0.012 * u, -0.1 * u], [0.012 * u, 0.1 * u], [0, 0.12 * u], [-0.012 * u, 0.1 * u]], 0.012 * u, 0.004 * u), at(0, cb, cz, 0, Math.PI, x * 0.6));

  // ---- the sword rack on his back ----
  const rz = -0.29 * u, postTop = m.torso + 0.35 * u;
  for (const x of [-0.13, 0.13]) {
    w.put(b.torso, w.walnut, turn(new Profile([[-0.05, 0.03], [0.0, 0.034], [postTop / u - 0.06, 0.03], [postTop / u - 0.04, 0.04], [postTop / u, 0.03]], u), 10, 2), at(x * u, 0, rz));
    w.put(b.torso, w.brass, ballGeo(0.05 * u, 10), at(x * u, postTop + 0.04 * u, rz));
  }
  // cross rails, and straps to his shoulders
  for (const y of [0.0, top + 0.2 * u]) w.put(b.torso, w.walnut, tube([V(-0.16 * u, y, rz), V(0.16 * u, y, rz)], k(0.026 * u), 8));
  for (const y of [0.08 * u, top - 0.06 * u]) w.put(b.torso, w.leather, tube([V(-0.13 * u, y, rz), V(-0.13 * u, y, -chest.r(y) + 0.01 * u)], k(0.02 * u), 6));
  for (const y of [0.08 * u, top - 0.06 * u]) w.put(b.torso, w.leather, tube([V(0.13 * u, y, rz), V(0.13 * u, y, -chest.r(y) + 0.01 * u)], k(0.02 * u), 6));
  // three swords lying across the cradles, hilts alternating
  const rack: [number, number][] = [[0.1, 1], [top / u + 0.05, -1], [m.torso / u + 0.22, 1]];
  rack.forEach(([y, dir], j) => {
    const M = Matrix.RotationZ(-dir * Math.PI / 2).multiply(Matrix.Translation(-dir * 0.4 * u, y * u, rz - 0.04 * u));
    sword(w, b.torso, M, 0.95, 0.04, j === 1 ? w.brass : w.team, j === 1 ? w.walnut : w.ink);
    // cradle pegs either side of each sword
    for (const x of [-0.13, 0.13]) w.put(b.torso, w.brass, tube([V(x * u, y * u - 0.03 * u, rz), V(x * u, y * u - 0.03 * u, rz - 0.08 * u)], k(0.016 * u), 6));
  });

  // ---- limbs ----
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.09, 0.14], [0.0, 0.18], [0.05, 0.17]], u), 18, 2));
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.062 * u, 0.052 * u, w.maple, w.walnut, 0.072 * u);
    // wide coat sleeve over the upper arm
    const sl = new Profile([[-m.upperArm * 0.95, 0.11 * u], [-m.upperArm * 0.9, 0.12 * u], [-m.upperArm * 0.4, 0.1 * u], [-0.02 * u, 0.085 * u], [0.06 * u, 0.04 * u]]);
    w.put(s.sh, w.team, turn(sl, 16, 2));
    w.put(s.sh, w.ivory, coat(sl, k(-m.upperArm * 0.95), k(-m.upperArm * 0.87), 0.008 * u, 16, 1));
    const fa = w.limb(s.el, m.foreArm, 0.054 * u, 0.046 * u, w.maple, w.walnut, 0.058 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.35), 0.012 * u, 14, 3));
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.8), 0.016 * u, 14, 1));
    w.fist(s.ha, 0.064 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.08 * u, 0.066 * u, w.ink, w.walnut, 0.086 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.062 * u, 0.05 * u, w.maple, w.walnut, 0.066 * u);
    // ink leggings wound with ivory
    w.put(s.kn, w.ink, coat(sh, k(-m.shin * 0.85), k(-m.shin * 0.2), 0.008 * u, 12, 3));
    for (let q = 0; q < 3; q++) w.put(s.kn, w.ivory, coat(sh, (a) => -m.shin * (0.75 - q * 0.17) + 0.02 * u * Math.sin(a), (a) => -m.shin * (0.72 - q * 0.17) + 0.02 * u * Math.sin(a), 0.012 * u, 12, 1));
    w.clog(s.kn, 0.09 * u, 0.16 * u, 0.09 * u, w.walnut, w.ink);
  }

  // ---- head: an old master's bald dome, brows like brushes, a long ivory moustache ----
  const hu = u * 1.05;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.1], [0.08, 0.15], [0.18, 0.158], [0.28, 0.135], [0.35, 0.05], [0.36, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.155 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  w.put(b.neck, w.walnut, coat(head, k(0.1 * hu), (a) => (Math.cos(a) > 0.2 ? 0.1 : 0.24) * hu, e, 30, 4));
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1573 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.022, 0.158], [x * 0.055, 0.152], [x * 0.09, 0.162]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.18], [x * 0.06, 0.2], [x * 0.115, 0.205]]), tail(0.045 * hu), e * 1.6, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.11 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
    w.put(b.neck, w.ivory, stroke(head, F([[x * 0.004, 0.105], [x * 0.05, 0.098], [x * 0.085, 0.06], [x * 0.095, 0.0], [x * 0.09, -0.05]]), tail(0.045 * hu), e * 1.8, rx, 16));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.025, 0.07], [0, 0.066], [0.025, 0.07]]), leaf(0.01 * hu), e, rx, 6));
  w.put(b.neck, w.ivory, turn(new Profile([[-0.1, 0], [-0.07, 0.025], [0, 0.03], [0.02, 0]], hu), 10, 2), at(0, 0.03 * hu, 0.12 * hu, 0.35));
  w.put(b.neck, w.walnut, turn(new Profile([[0, 0.04], [0.04, 0.045], [0.07, 0.03], [0.1, 0.035], [0.13, 0]], hu), 10, 2), at(0, 0.34 * hu, -0.03 * hu, -0.3));
  w.put(b.neck, w.brass, turn(new Profile([[0, 0.045], [0.02, 0.05], [0.04, 0.045]], hu), 12, 1), at(0, 0.355 * hu, -0.035 * hu, -0.3));

  // ---- the two blades, crossed in a guard: each tipped up and out to its own side, flat to the front ----
  const RH = lr[1].ha, rs = lr[1].sx;
  const SR = held(0, 0, Math.PI / 2).multiply(Matrix.RotationX(-UP)).multiply(Matrix.RotationY(rs * OUT));
  sword(w, RH, Matrix.Translation(0, 0.02 * u, 0).multiply(SR), 1.0, 0.038, w.team, w.walnut);
  const LH = lr[0].ha, ls = lr[0].sx;
  const G = held(0, 0, Math.PI / 2).multiply(Matrix.RotationX(-0.95)).multiply(Matrix.RotationY(ls * 1.1));
  const P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  const comb: number[][] = [[-0.05, 0.02], [0.05, 0.02]];
  for (let j = 0; j < 4; j++) { const y = 0.1 + j * 0.13; comb.push([0.05, y], [0.15, y + 0.03], [0.15, y + 0.08], [0.05, y + 0.07]); }
  comb.push([0.05, 0.64], [0.0, 0.74], [-0.055, 0.64], [-0.06, 0.34]);
  const flip = Matrix.RotationY(ls > 0 ? 0 : Math.PI);
  w.put(LH, w.pewter, plate(P(comb), 0.028 * u, 0.008 * u), flip.multiply(Matrix.Translation(0, 0.02 * u, 0)).multiply(G));
  w.put(LH, w.brass, turn(new Profile([[-0.12, 0], [-0.105, 0.035], [0, 0.03], [0.105, 0.035], [0.12, 0]], u), 10, 2), at(0, 0.02 * u, 0, 0, 0, Math.PI / 2).multiply(G));
  w.put(LH, w.walnut, turn(new Profile([[-0.2, 0], [-0.19, 0.032], [-0.16, 0.026], [0.02, 0.028]], u), 10, 2), G);
  w.put(LH, w.team, ballGeo(0.045 * u, 8), at(0, -0.2 * u, 0).multiply(G));
  w.finish();
}

// how the blades sit in the fists: tipped up off the forward line and out to each side, so they cross over his front
const UP = 0.25, OUT = 0.85;

const design: UnitDesign = { proportions: { scale: 1.6, bulk: 1.05, headSize: 0.95, legLength: 1.02 }, build: master };
export default design;
