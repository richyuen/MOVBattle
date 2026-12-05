import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, tail, sides, spline } from "../shop";

// The fire-ring tamer: a barrel-chested circus tamer in a team-enamel swallow-tail coat, ivory jodhpurs and
// tall walnut riding boots, a tall enamel top hat with a flame plume in its band, and a huge waxed handlebar moustache.
// His left fist holds up a burning hoop, a walnut ring wreathed all round in flame; his right fist holds a braided
// leather whip cracked up beside his head in a great S, its last stretch alight and ending in a flame. Whoever he
// cracks it at catches fire.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const curve = (pts: Vector3[], steps: number) => spline(pts.map((p) => [p.x, p.y, p.z]), steps).map((p) => V(p[0], p[1], p[2]));

/** A flame tongue standing up +Y from its foot, `h` tall */
const tongue = (r: number, h: number) => new Profile([[0, r * 0.55], [h * 0.18, r], [h * 0.45, r * 0.8], [h * 0.75, r * 0.38], [h, 0]]);

/** Lays something built up +Y from a towards b */
function along(a: Vector3, d: Vector3): Matrix {
  const n = d.normalize();
  const ax = Vector3.Cross(Vector3.Up(), n);
  const rot = ax.length() < 1e-6 ? (n.y > 0 ? Matrix.Identity() : Matrix.RotationX(Math.PI)) : Matrix.RotationAxis(ax.normalize(), Math.acos(Math.max(-1, Math.min(1, n.y))));
  return rot.multiply(Matrix.Translation(a.x, a.y, a.z));
}

function tamer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  // deep orange outer flames, a yellow heart
  const fire: Stain = { mat: ctx.mat("wood", new Color3(1, 0.36, 0.04), { roughness: 0.3, emissive: new Color3(0.85, 0.24, 0.02) }), grain: 0 };
  const core = w.flame;

  // ---- the tailcoat: a barrel chest in enamel, an ivory shirt front ----
  const T = top / u;
  const cd = new Profile([[-0.13, 0.16], [-0.05, 0.168], [0.06, 0.172], [0.18, 0.2], [T - 0.07, 0.212], [T - 0.01, 0.18], [T + 0.04, 0.1]], u);
  w.put(b.torso, w.team, turn(cd, 24, 3));
  const rx = 0.2 * u;
  w.put(b.torso, w.ivory, blob(cd, 0, (T - 0.08) * u, 0.055 * u, 0.1 * u, 0.008 * u, rx));
  // a walnut bow tie at the throat
  for (const x of [-1, 1]) w.put(b.torso, w.walnut, blob(cd, x * 0.035 * u, (T - 0.01) * u, 0.035 * u, 0.022 * u, 0.02 * u, rx, 0.1, 2));
  // broad walnut belt with a brass buckle
  w.put(b.torso, w.walnut, coat(cd, k(-0.06 * u), k(-0.015 * u), 0.012 * u, 24, 1));
  w.put(b.torso, w.brass, plate([[-0.045 * u, -0.03 * u], [0.045 * u, -0.03 * u], [0.045 * u, 0.03 * u], [-0.045 * u, 0.03 * u]], 0.02 * u, 0.007 * u), at(0, -0.038 * u, cd.r(-0.038 * u) + 0.016 * u));
  // the swallow tails, hanging behind to the backs of the knees
  const tails: Pt[] = [[0.0, 0.0], [0.09, 0.0], [0.11, -0.2], [0.12, -0.42], [0.06, -0.36], [0.02, -0.44], [0.0, -0.3]];
  for (const x of [-1, 1]) {
    const pts = tails.map(([px, py]): Pt => [x * px * u, py * u]);
    w.put(b.torso, w.team, plate(x > 0 ? pts : pts.reverse(), 0.024 * u, 0.008 * u), at(x * 0.012 * u, -0.04 * u, -cd.r(-0.04 * u) - 0.01 * u, -0.12));
  }
  w.put(b.torso, w.brass, coat(cd, k((T - 0.005) * u), k((T + 0.02) * u), 0.006 * u, 20, 1));
  const yoke = new Profile([[-m.shoulderX, 0.05 * u], [-m.shoulderX * 0.6, 0.065 * u], [0, 0.07 * u], [m.shoulderX * 0.6, 0.065 * u], [m.shoulderX, 0.05 * u]]);
  w.put(b.torso, w.team, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.15, 0], [-0.1, 0.13], [0, 0.17], [0.04, 0.16]], u), 18, 2));

  for (const s of lr) {
    const ua = w.limb(s.sh, m.upperArm, 0.07 * u, 0.06 * u, w.maple, w.walnut, 0.08 * u);
    w.put(s.sh, w.team, coat(ua, k(-m.upperArm * 0.88), k(-0.02 * u), 0.012 * u, 14, 4));
    const fa = w.limb(s.el, m.foreArm, 0.062 * u, 0.055 * u, w.maple, w.walnut, 0.066 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.62), k(-0.03 * u), 0.012 * u, 14, 3));
    // a turned-back brass cuff
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.74), k(-m.foreArm * 0.62), 0.02 * u, 14, 1));
    w.fist(s.ha, 0.075 * u, s.sx, w.maple);
    // ivory jodhpurs, puffed at the thigh
    w.peg(s.hp, w.walnut, 0.09 * u);
    const jod = new Profile([[-m.thigh - 0.02 * u, 0.065 * u], [-m.thigh * 0.8, 0.09 * u], [-m.thigh * 0.45, 0.125 * u], [-m.thigh * 0.15, 0.11 * u], [0.0, 0.085 * u], [0.04 * u, 0.05 * u]]);
    w.put(s.hp, w.ivory, turn(jod, 14, 2));
    // tall walnut riding boots with a brass rim
    const bt = w.limb(s.kn, m.shin - 0.05 * u, 0.075 * u, 0.07 * u, w.walnut, w.walnut, 0.075 * u);
    w.put(s.kn, w.brass, coat(bt, k(-0.1 * u), k(-0.07 * u), 0.012 * u, 14, 1));
    w.clog(s.kn, 0.09 * u, 0.16 * u, 0.09 * u, w.walnut, w.walnut);
  }

  // ---- head: a stern egg, slashed brows, a huge waxed handlebar moustache ----
  const hu = u * 1.08;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.1], [0.06, 0.15], [0.15, 0.158], [0.24, 0.135], [0.29, 0.1]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const hx = 0.158 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // brows slashed down to the nose, a slit eye under each
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.018, 0.168], [x * 0.06, 0.182], [x * 0.105, 0.2]]), leaf(0.034 * hu), e, hx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.146], [x * 0.058, 0.15], [x * 0.086, 0.148]]), leaf(0.016 * hu), e, hx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.115 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, hx));
    // the moustache: thick bars sweeping out past the cheeks and curling up into rings
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.004, 0.1], [x * 0.06, 0.092], [x * 0.13, 0.075], [x * 0.2, 0.1], [x * 0.21, 0.14], [x * 0.18, 0.15], [x * 0.17, 0.125]]), (t) => (0.05 - 0.035 * t) * hu, e * 1.8, hx, 20));
    // sideburns
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.17, 0.2], [x * 0.18, 0.15], [x * 0.17, 0.11]]), leaf(0.04 * hu), e, hx, 6));
  }
  w.ball(b.neck, w.rouge, 0.024 * hu, 0, 0.12 * hu, 0.155 * hu, 8);
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.05], [0, 0.044], [0.03, 0.05]]), leaf(0.014 * hu), e, hx, 6));
  // the top hat, cocked back a little
  const hat = new Profile([[0.0, 0.25], [0.012, 0.262], [0.03, 0.255], [0.04, 0.17], [0.1, 0.155], [0.25, 0.16], [0.33, 0.172], [0.345, 0.17], [0.35, 0]], hu);
  const hatM = at(0, 0.2 * hu, -0.01 * hu, -0.12, 0, 0.06);
  w.put(b.neck, w.team, turn(hat, 24, 2), hatM);
  w.put(b.neck, w.brass, coat(hat, k(0.05 * hu), k(0.1 * hu), 0.006 * hu, 24, 2), hatM);
  w.put(b.neck, w.walnut, coat(hat, k(0.0), k(0.03 * hu), 0.004 * hu, 24, 2), hatM);
  // a flame plume pinned in the band by a brass clasp
  const px = 0.15 * hu;
  const clasp = Matrix.Translation(px, 0.08 * hu, 0.02 * hu).multiply(hatM);
  w.put(b.neck, w.brass, turn(new Profile([[-0.03, 0], [-0.015, 0.03], [0.015, 0.03], [0.03, 0]], hu), 10, 1), Matrix.RotationZ(-Math.PI / 2).multiply(clasp));
  for (const [rz, h, s] of [[-0.25, 0.42, fire], [-0.55, 0.3, fire], [0.05, 0.3, fire], [-0.3, 0.24, core]] as const) {
    w.put(b.neck, s, turn(tongue(0.045 * hu, h * hu), 6, 1), Matrix.RotationZ(rz).multiply(Matrix.Translation(0.01 * hu, 0, 0)).multiply(clasp));
  }

  // ---- right fist: the whip. A walnut handle with a brass knob, a leather lash cracked up beside his head in a
  // great S, the last half alight and ending in a flame ----
  const RH = lr[1].ha, rs = lr[1].sx;
  const handle = new Profile([[-0.1, 0], [-0.09, 0.04], [-0.06, 0.042], [-0.04, 0.03], [0.2, 0.032], [0.26, 0.038], [0.29, 0.02]], u);
  w.put(RH, w.walnut, turn(handle, 10, 2), held(0, 0));
  w.put(RH, w.brass, coat(handle, k(0.2 * u), k(0.255 * u), 0.008 * u, 10, 1), held(0, 0));
  w.ball(RH, w.brass, 0.04 * u, 0, 0, -0.1 * u, 8);
  // His whip arm hangs at his side, so in the fist +Y is up, +Z forward and X out to the side.
  // H(x, fwd, up) puts a point in the fist's frame; the lash leaves the grip forward, then rises.
  const H = (x: number, f: number, z: number) => V(x * u, z * u, (f + 0.27) * u);
  const lash = curve([
    H(0, 0, 0), H(0, 0.08, 0.05), H(rs * 0.1, 0.12, 0.24), H(rs * 0.36, 0.08, 0.52), H(rs * 0.48, 0.02, 0.84),
    H(rs * 0.38, -0.02, 1.14), H(rs * 0.14, 0.0, 1.3), H(-rs * 0.03, 0.05, 1.22), H(-rs * 0.04, 0.09, 1.06), H(rs * 0.05, 0.1, 1.0),
  ], 48);
  const cut = 20;
  w.put(RH, w.leather, tube(lash.slice(0, cut + 1), (t) => (0.044 - 0.014 * t) * u, 7));
  const hot = lash.slice(cut);
  w.put(RH, fire, tube(hot, (t) => (0.032 - 0.014 * t) * u, 7));
  // flame tongues licking up off the burning stretch, and a big flame at the cracker
  const upH = V(0, 1, 0);
  for (let j = 1; j < hot.length - 2; j += 2) {
    const p = hot[j], d = hot[j + 1].subtract(hot[j - 1]).normalize();
    const out = upH.subtract(d.scale(Vector3.Dot(upH, d))).normalize().add(V(0, 0, 0.3)).normalize();
    w.put(RH, j % 4 === 1 ? fire : core, turn(tongue(0.04 * u, (0.15 + 0.07 * (j % 3)) * u), 6, 1), along(p, out));
  }
  const tip = hot[hot.length - 1], tipD = tip.subtract(hot[hot.length - 3]).normalize();
  const tipUp = tipD.add(upH.scale(1.4)).normalize();
  w.put(RH, fire, turn(tongue(0.08 * u, 0.32 * u), 10, 2), along(tip.subtract(tipD.scale(0.03 * u)), tipUp));
  w.put(RH, core, turn(tongue(0.045 * u, 0.2 * u), 6, 1), along(tip, tipUp));

  // ---- left fist: the burning hoop, a walnut ring with brass bands, wreathed in flame. The fist grips it low on its
  // inner side; it stands up out of the fist in the fist's X-Z plane, so it faces the enemy in his stance ----
  const LH = lr[0].ha, ls = lr[0].sx;
  const R = 0.25 * u, ca = Math.atan2(0.3, 0.95);
  const c = V(ls * Math.cos(ca) * (R + 0.01 * u), 0.0, Math.sin(ca) * (R + 0.01 * u));
  const ringPt = (a: number, r = R) => V(c.x + ls * Math.cos(a) * r, 0, c.z + Math.sin(a) * r);
  const ring = Array.from({ length: 37 }, (_, j) => ringPt((j / 36) * Math.PI * 2));
  w.put(LH, w.walnut, tube(ring, k(0.028 * u), 8));
  for (const a of [0.9, 2.4, 3.6, 5.4]) w.put(LH, w.brass, tube([ringPt(a - 0.06), ringPt(a), ringPt(a + 0.06)], k(0.034 * u), 8));
  const fistA = ca + Math.PI;
  for (let j = 0; j < 16; j++) {
    const a = (j / 16) * Math.PI * 2 + 0.1;
    // skip the stretch the fist holds
    const toFist = Math.abs(Math.atan2(Math.sin(a - fistA), Math.cos(a - fistA)));
    if (toFist < 0.55) continue;
    const rad = V(ls * Math.cos(a), 0, Math.sin(a));
    const p = ringPt(a, R + 0.012 * u), dir = rad.add(V(0, 0, 0.9)).normalize();
    const big = j % 2 === 0;
    w.put(LH, fire, turn(tongue(0.045 * u, (big ? 0.24 : 0.15) * u), 6, 1), along(p, dir));
    if (big) w.put(LH, core, turn(tongue(0.026 * u, 0.13 * u), 6, 1), along(p, dir));
    // a smaller flame licking in toward the middle
    else w.put(LH, core, turn(tongue(0.03 * u, 0.11 * u), 6, 1), along(ringPt(a, R - 0.012 * u), rad.scale(-1).add(V(0, 0, 0.9)).normalize()));
  }

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.22, bulk: 1.12 }, build: tamer };
export default design;
