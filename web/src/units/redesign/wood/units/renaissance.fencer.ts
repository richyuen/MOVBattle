import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The fencer: the tailor's dandy. His body is a fat tomato pincushion bristling with pins, a tape measure for a sash;
// he duels with one blade off a giant pair of tailor's shears, its finger ring for a guard round his fist, and parries
// with a great enamel coat button, four holes and a cross of thread, worn on his off fist. Long thin legs in striped
// hose, a waxed moustache and one eyebrow cocked: quick, vain, fragile.

// how the shear blade sits in the fist: tipped up and out of the forward line so it shows its flat from the front
const BLADE_UP = 0.25, BLADE_OUT = 0.55, BUTTON_TILT = 0.5;

function fencer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // the pincushion: a squat tomato, enamel all round, its lobes pinched in by inked seams
  const cush = new Profile([[-0.1, 0.06], [-0.07, 0.14], [0.02, 0.2], [0.14, 0.215], [0.26, 0.19], [0.33, 0.13], [0.37, 0.07], [0.39, 0.04]], u);
  w.put(b.torso, w.team, turn(cush, 26, 3));
  const rxC = 0.2 * u;
  for (let j = 0; j < 8; j++) {
    const x = ((j + 0.5) / 8) * Math.PI * 2 * rxC;
    w.put(b.torso, w.walnut, stroke(cush, [[x, -0.07 * u], [x + 0.01 * u, 0.12 * u], [x, 0.36 * u]], leaf(0.016 * u), 0.006 * u, rxC, 8));
  }
  // the calyx: a walnut star of leaves round the neck
  const calyx: Pt[] = Array.from({ length: 12 }, (_, j): Pt => { const a = (j / 12) * Math.PI * 2, r = (j % 2 ? 0.06 : 0.15) * u; return [Math.cos(a) * r, Math.sin(a) * r]; });
  w.put(b.torso, w.walnut, plate(calyx, 0.02 * u, 0.007 * u, (x, y) => -(x * x + y * y) * 1.6 / u), at(0, top + 0.02 * u, 0, Math.PI / 2));
  // pins stuck in round the belly, leaning out and a little down so none climbs past the shoulders
  const heads = [w.ivory, w.brass, w.rouge];
  const pins: [number, number, number][] = [[0.45, 0.2, 0.1], [-0.6, 0.24, 0.0], [1.2, 0.14, 0.15], [-1.35, 0.18, 0.1], [2.3, 0.2, 0.05], [-2.4, 0.1, 0.15], [3.05, 0.22, 0.0], [-0.95, 0.04, 0.1], [1.8, 0.03, 0.05], [-1.9, 0.26, -0.05]];
  pins.forEach(([a, y0, lean], j) => {
    const y = y0 * u, r = cush.r(y);
    const dir = new Vector3(Math.sin(a), lean, Math.cos(a)).normalize();
    const root = new Vector3(Math.sin(a) * r * 0.8, y, Math.cos(a) * r * 0.8), tip = root.add(dir.scale(0.12 * u));
    w.put(b.torso, w.pewter, tube([root, tip], k(0.008 * u), 5));
    w.put(b.torso, heads[j % 3], ballGeo(0.026 * u, 8), at(tip.x, tip.y, tip.z));
  });
  // the tape measure sash round the waist, its brass-tipped end hanging down the front
  w.put(b.torso, w.ivory, coat(cush, (a) => (-0.055 + 0.02 * Math.sin(a + 0.6)) * u, (a) => (-0.005 + 0.02 * Math.sin(a + 0.6)) * u, 0.01 * u, 30, 2));
  for (let j = 0; j < 16; j++) {
    const a = (j / 16) * Math.PI * 2, y = (-0.03 + 0.02 * Math.sin(a + 0.6)) * u;
    w.put(b.torso, w.ink, stroke(cush, [[a * rxC, y], [a * rxC, y + 0.025 * u]], k(0.006 * u), 0.013 * u, rxC, 2));
  }
  const ty = -0.03 * u, tz = cush.r(ty) + 0.012 * u;
  const tapeM = at(0.05 * u, ty, tz, -0.15, 0, 0.12);
  w.put(b.torso, w.ivory, plate([[-0.025, 0], [0.025, 0], [0.03, -0.22], [-0.02, -0.22]].map(([x, y]): Pt => [x * u, y * u]), 0.008 * u, 0.003 * u), tapeM);
  w.put(b.torso, w.brass, plate(square(0.06 * u, 0.035 * u), 0.014 * u, 0.004 * u), at(0.005 * u, -0.22 * u, 0.004 * u).multiply(tapeM));
  w.put(b.hip, w.ink, turn(new Profile([[-0.1, 0], [-0.06, 0.09], [0.02, 0.11], [0.05, 0.09]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.7, 0.04 * u], [0, 0.04 * u], [m.shoulderX * 0.7, 0.04 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a cotton reel stuck on his back, team thread wound round it: the tailor's mark from behind
  const reel = new Profile([[-0.13, 0.1], [-0.105, 0.1], [-0.1, 0.07], [0.1, 0.07], [0.105, 0.1], [0.13, 0.1]], u);
  const reelM = at(0, 0.17 * u, -cush.r(0.17 * u) - 0.05 * u);
  w.put(b.torso, w.walnut, turn(reel, 16, 1), reelM);
  w.put(b.torso, w.ivory, coat(reel, k(-0.095 * u), k(0.095 * u), 0.014 * u, 16, 2), reelM);
  for (let j = 0; j < 5; j++) w.put(b.torso, w.team, coat(reel, k((-0.085 + j * 0.04) * u), k((-0.07 + j * 0.04) * u), 0.02 * u, 16, 1), reelM);

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.05 * u);
    const fa = w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.038 * u);
    w.put(s.el, w.ink, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.55), 0.008 * u, 12, 2));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    // long thin legs in ink hose striped with team enamel
    const th = w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.056 * u);
    w.put(s.hp, w.ink, coat(th, k(-m.thigh * 0.95), k(-m.thigh * 0.15), 0.007 * u, 12, 3));
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.04 * u, 0.032 * u, w.maple, w.walnut, 0.044 * u);
    for (let j = 0; j < 3; j++) w.put(s.kn, w.team, coat(sh, k(-m.shin * (0.78 - j * 0.22)), k(-m.shin * (0.68 - j * 0.22)), 0.008 * u, 12, 1));
    // pointed slippers with a brass buckle
    const y0 = -m.shin + 0.03 * u;
    w.put(s.kn, w.ink, turn(new Profile([[-0.06, 0], [-0.045, 0.04], [0.0, 0.045], [0.08, 0.035], [0.15, 0.015], [0.19, 0]], u), 12, 2), at(0, y0, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.65));
    w.ball(s.kn, w.brass, 0.022 * u, 0, y0 + 0.03 * u, 0.06 * u, 8);
  }

  // head: a long egg, hair slicked to a quiff, a waxed moustache curled up at the ends, one brow cocked high
  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.04], [0.0, 0.08], [0.08, 0.14], [0.18, 0.152], [0.28, 0.13], [0.36, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.152 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  const ls = lr[0].sx;
  w.put(b.neck, w.ink, coat(head, (a) => (Math.cos(a) > 0.25 ? 0.25 + 0.05 * Math.cos(a) : 0.12 + 0.03 * Math.sin(a * 4)) * hu, k(0.36 * hu), e, 36, 5));
  // the quiff: a turned curl standing over the brow
  w.put(b.neck, w.ink, tube([new Vector3(0, 0.3 * hu, 0.08 * hu), new Vector3(0.01 * hu, 0.355 * hu, 0.13 * hu), new Vector3(0.0, 0.35 * hu, 0.185 * hu), new Vector3(-0.015 * hu, 0.31 * hu, 0.19 * hu), new Vector3(-0.01 * hu, 0.29 * hu, 0.16 * hu)], (t) => (0.04 - 0.028 * t) * hu, 10, 12));
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.18], [x * 0.06, 0.176], [x * 0.09, 0.184]]), leaf(0.014 * hu), e, rx, 8));
    const hi = x === ls ? 0.05 : 0;
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.21 + hi * 0.4], [x * 0.06, 0.225 + hi], [x * 0.1, 0.215 + hi * 0.6]]), leaf(0.012 * hu), e, rx, 8));
    // moustache: a sweep out from under the nose and up into a tight curl
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.006, 0.11], [x * 0.05, 0.102], [x * 0.09, 0.115], [x * 0.105, 0.14], [x * 0.088, 0.15]]), tail(0.03 * hu), e * 1.3, rx, 16));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.135 * hu, 0.018 * hu, 0.022 * hu, e * 1.8, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.025, 0.075], [0.0, 0.07], [0.03, 0.08]]), leaf(0.01 * hu), e, rx, 6));
  // a pointed little beard
  w.put(b.neck, w.ink, stroke(head, F([[0, 0.05], [0, 0.02], [0, -0.01]]), tail(0.03 * hu), e * 1.3, rx, 8));
  // a team ruff-ring at the throat
  w.put(b.torso, w.team, turn(new Profile([[m.torso - 0.05 * u, 0.06 * u], [m.torso - 0.03 * u, 0.085 * u], [m.torso, 0.08 * u], [m.torso + 0.015 * u, 0.055 * u]]), 18, 1));

  // ---- right hand: one blade off a giant pair of tailor's shears ----
  const RH = lr[1].ha, sx = lr[1].sx;
  // the finger ring: a fat team-enamel loop round the fist, the fingers through it, for a knuckle guard
  const ringPts = Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return new Vector3(0, Math.sin(a) * 0.075 * u - 0.005 * u, Math.cos(a) * 0.085 * u + 0.005 * u); });
  w.put(RH, w.team, tube(ringPts, k(0.02 * u), 8));
  // the blade frame: blade runs up its own +Y, flat face to its +Z; laid along the hand's +Z, then tipped up and out
  const BM = Matrix.RotationX(Math.PI / 2 + BLADE_UP).multiply(Matrix.RotationY(sx * BLADE_OUT)).multiply(Matrix.Translation(0, 0, 0.07 * u));
  const P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  // the shank from the ring to the pivot, brass pivot screw on it
  w.put(RH, w.pewter, plate(P([[-0.03, -0.04], [0.03, -0.04], [0.035, 0.1], [-0.03, 0.1]]), 0.03 * u, 0.01 * u), BM);
  w.put(RH, w.brass, ballGeo(0.032 * u, 8), at(0, 0.07 * u, 0.018 * u).multiply(BM));
  w.put(RH, w.brass, ballGeo(0.032 * u, 8), at(0, 0.07 * u, -0.018 * u).multiply(BM));
  // the blade: straight back, a long belly sweeping in to a needle point; broad enough to show from any side
  const blade = P([[-0.035, 0.08], [0.045, 0.08], [0.05, 0.3], [0.042, 0.6], [0.028, 0.85], [0.012, 1.0], [0.0, 1.06], [-0.014, 0.98], [-0.024, 0.7], [-0.032, 0.35]]);
  const SB = Matrix.Scaling(1.25, 1.12, 1).multiply(BM);
  w.put(RH, w.pewter, plate(blade, 0.024 * u, 0.009 * u), SB);
  // an ink bevel along the cutting edge and a team maker's mark at the heel
  w.put(RH, w.ink, plate(P([[0.034, 0.14], [0.044, 0.3], [0.037, 0.6], [0.024, 0.85], [0.016, 0.85], [0.027, 0.6], [0.033, 0.3], [0.025, 0.14]]), 0.028 * u, 0.006 * u), SB);
  w.put(RH, w.team, plate(P(Array.from({ length: 10 }, (_, j) => { const a = (j / 10) * Math.PI * 2, r = j % 2 ? 0.012 : 0.026; return [0.004 + Math.cos(a) * r, 0.19 + Math.sin(a) * r]; })), 0.03 * u, 0.006 * u), SB);

  // ---- left hand: the coat-button buckler, gripped in the fist, its face to the front ----
  const LH = lr[0].ha;
  const btnR = 0.17 * u;
  const circle = (r: number, n = 24): Pt[] => Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const bz = 0.07 * u;
  const TM = Matrix.RotationX(BUTTON_TILT);
  // dished face, a fat raised rim and four big holes with a cross of ivory thread through them
  w.put(LH, w.team, plate(circle(btnR, 28), 0.04 * u, 0.016 * u, (x, y) => -(x * x + y * y) * 0.9 / u), at(0, 0, bz).multiply(TM));
  w.put(LH, w.team, tube(Array.from({ length: 29 }, (_, j) => { const a = (j / 28) * Math.PI * 2; return new Vector3(Math.cos(a) * btnR * 0.95, Math.sin(a) * btnR * 0.95, bz + 0.012 * u); }), k(0.022 * u), 8), TM);
  const hole = 0.05 * u;
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) w.put(LH, w.ink, plate(circle(0.024 * u, 12), 0.048 * u, 0.008 * u), at(x * hole, y * hole, bz + 0.004 * u).multiply(TM));
  for (const [x0, y0, x1, y1] of [[-1, -1, 1, 1], [1, -1, -1, 1]]) {
    w.put(LH, w.ivory, tube([new Vector3(x0 * hole, y0 * hole, bz + 0.02 * u), new Vector3(0, 0, bz + 0.032 * u), new Vector3(x1 * hole, y1 * hole, bz + 0.02 * u)], k(0.012 * u), 6, 6), TM);
  }
  // the shank loop on the back the fist holds
  w.put(LH, w.walnut, tube([new Vector3(0, -0.04 * u, bz - 0.015 * u), new Vector3(0, -0.03 * u, 0.0), new Vector3(0, 0.03 * u, 0.0), new Vector3(0, 0.04 * u, bz - 0.015 * u)], k(0.018 * u), 6, 6), TM);
  w.finish();
}

function square(w: number, h: number): Pt[] {
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
}

const design: UnitDesign = { proportions: { legLength: 1.12, bulk: 0.8 }, build: fencer };
export default design;
