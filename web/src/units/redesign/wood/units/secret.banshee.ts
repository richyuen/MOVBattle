import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides } from "../shop";

// The wind-chime wailer: a gaunt keening spirit with no legs at all. Her enamel shroud ends in rags above the grass,
// and from under it hang brass wind-chime tubes that tinkle as she drifts. Two ragged bat-rag wings on walnut ribs
// spread from her shoulder blades, her hair streams straight back as she swoops, her fingers end in long black
// talons and her mouth is a black O, mid-shriek.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Lays something built up +Y from a towards d */
function along(a: Vector3, d: Vector3): Matrix {
  const n = d.normalize();
  const ax = Vector3.Cross(Vector3.Up(), n);
  const rot = ax.length() < 1e-6 ? (n.y > 0 ? Matrix.Identity() : Matrix.RotationX(Math.PI)) : Matrix.RotationAxis(ax.normalize(), Math.acos(Math.max(-1, Math.min(1, n.y))));
  return rot.multiply(Matrix.Translation(a.x, a.y, a.z));
}

function banshee(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the shroud: an enamel bell from the waist that stops well short of the ground, leaning back as she swoops ----
  const drop = m.hipY - 0.34 * u;
  const lean = at(0, 0.02 * u, 0, 0.32);
  const sh = new Profile([[-drop, 0.25 * u], [-drop * 0.75, 0.24 * u], [-drop * 0.45, 0.2 * u], [-drop * 0.15, 0.16 * u], [0.03 * u, 0.13 * u], [0.09 * u, 0.11 * u]]);
  w.put(b.hip, w.team, turn(sh, 24, 3), lean);
  // a walnut sash with a brass chime-bell buckle
  w.put(b.hip, w.walnut, coat(sh, (a) => (-0.03 + 0.02 * Math.sin(a)) * u, (a) => (0.02 + 0.02 * Math.sin(a)) * u, 0.01 * u, 24, 1), lean);
  // rags: pointed tatters hanging off the hem, longer at the back where the wind takes them
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2, back = 0.5 - 0.5 * Math.cos(a), r = sh.r(-drop) - 0.004 * u;
    const L = (0.1 + 0.1 * back + 0.04 * ((j * 5) % 3)) * u, wd = 0.075 * u;
    const rag: Pt[] = [[-wd, 0.04 * u], [wd, 0.04 * u], [wd * 0.8, -L * 0.45], [wd * 0.25, -L], [-wd * 0.15, -L * 0.6], [-wd * 0.55, -L * 0.8], [-wd * 0.8, -L * 0.3]];
    w.put(b.hip, j % 2 ? w.team : w.walnut, plate(rag, 0.016 * u, 0.006 * u, (x) => -(x * x) / (2 * r)), at(Math.sin(a) * r, -drop, Math.cos(a) * r, 0.18, a).multiply(lean));
  }
  // the wind chimes: brass tubes on short cords from the underside, hanging plumb whatever the lean
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2 + 0.2, r = 0.13 * u;
    const p = Vector3.TransformCoordinates(V(Math.sin(a) * r, -drop - 0.005 * u, Math.cos(a) * r), lean);
    const cord = 0.05 * u, len = (0.1 + 0.035 * ((j * 3) % 4)) * u;
    w.put(b.hip, w.ink, tube([p.add(V(0, 0.02 * u, 0)), p.add(V(0, -cord, 0))], k(0.006 * u), 4));
    w.put(b.hip, w.brass, turn(new Profile([[-len, 0.017 * u], [-len + 0.006 * u, 0.02 * u], [-0.006 * u, 0.02 * u], [0, 0.017 * u]]), 8, 1), at(p.x, p.y - cord, p.z));
  }
  // the clapper in the middle: a brass bead on a cord
  const cp = Vector3.TransformCoordinates(V(0, -drop, 0), lean);
  w.put(b.hip, w.ink, tube([cp.add(V(0, 0.02 * u, 0)), cp.add(V(0, -0.1 * u, 0))], k(0.006 * u), 4));
  w.ball(b.hip, w.brass, 0.04 * u, cp.x, cp.y - 0.12 * u, cp.z, 10);

  // ---- the bodice: a narrow enamel waist, a walnut ribbed stomacher, a high ragged collar ----
  const bd = new Profile([[-0.06, 0.12], [0.0, 0.1], [0.12, 0.105], [0.26, 0.125], [0.36, 0.115], [0.42, 0.07], [0.46, 0.05]], u);
  w.put(b.torso, w.team, turn(bd, 20, 3));
  for (const y of [0.04, 0.11, 0.18, 0.25]) w.put(b.torso, w.walnut, stroke(bd, [[-0.06 * u, y * u], [0, y * u - 0.012 * u], [0.06 * u, y * u]], leaf(0.022 * u), 0.008 * u, 0.11 * u, 8));
  w.put(b.torso, w.brass, turn(new Profile([[0, 0.03], [0.02, 0.035], [0.05, 0.02], [0.06, 0]], u), 10, 1), at(0, 0.3 * u, bd.r(0.3 * u) + 0.002 * u, Math.PI / 2));
  const yoke = new Profile([[-m.shoulderX, 0.032 * u], [0, 0.04 * u], [m.shoulderX, 0.032 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a low ragged walnut ruff at the throat
  const ruff = new Profile([[top - 0.03 * u, 0.15 * u], [top + 0.01 * u, 0.13 * u], [top + 0.05 * u, 0.08 * u]]);
  w.put(b.torso, w.walnut, coat(ruff, (a) => top - (0.04 + 0.025 * Math.abs(Math.sin(a * 6))) * u, k(top + 0.05 * u), 0.006 * u, 36, 3));

  // ---- the wings: ragged enamel on walnut ribs, spread from the shoulder blades and swept back ----
  // a spread shroud: a rounded top edge on three ribs, the bottom torn into long hanging strips
  const tips: Pt[] = [[0.26, 0.33], [0.5, 0.37], [0.66, 0.14]];
  const wingPts: Pt[] = [[0, 0.06], [0.12, 0.24], [0.26, 0.34], [0.42, 0.39], [0.56, 0.34], [0.65, 0.22], [0.68, 0.06],
    [0.66, -0.4], [0.59, -0.12], [0.53, -0.48], [0.46, -0.14], [0.39, -0.52], [0.32, -0.16], [0.24, -0.44], [0.17, -0.14], [0.1, -0.32], [0.03, -0.1]];
  for (const s of lr) {
    const W = at(0, 0, 0, 0, s.sx * 0.45, s.sx * 0.08, 1.3).multiply(Matrix.Translation(s.sx * 0.05 * u, top - 0.04 * u, -0.13 * u));
    const out = wingPts.map(([x, y]): Pt => [s.sx * x * u, y * u]);
    w.put(b.torso, w.team, plate(out, 0.026 * u, 0.01 * u), W);
    for (const [x, y] of tips) w.put(b.torso, w.walnut, tube([V(0, 0, 0), V(s.sx * x * 0.5 * u, y * 0.55 * u + 0.04 * u, 0), V(s.sx * x * u, y * u, 0)], (t) => (0.022 - 0.014 * t) * u, 6, 6), W);
    const root = Vector3.TransformCoordinates(V(0, 0, 0), W);
    w.ball(b.torso, w.walnut, 0.045 * u, root.x, root.y, root.z, 10);
  }

  // ---- arms: thin bony limbs in tattered enamel sleeves, fists ending in black talons ----
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.046 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.08, 0.045], [-0.03, 0.058], [0.02, 0.055], [0.05, 0.035], [0.065, 0]], u), 12, 2), at(s.sx * 0.006 * u, 0, 0, 0, 0, -s.sx * 0.2));
    w.limb(s.el, m.foreArm, 0.032 * u, 0.026 * u, w.maple, w.walnut, 0.036 * u);
    // a ragged bell sleeve
    const sl = new Profile([[-m.foreArm * 0.72, 0.085 * u], [-m.foreArm * 0.6, 0.07 * u], [-m.foreArm * 0.3, 0.045 * u], [-0.02 * u, 0.04 * u]]);
    w.put(s.el, w.team, coat(sl, (a) => -m.foreArm * 0.72 + (0.03 + 0.03 * Math.sin(a * 5) + 0.015 * Math.sin(a * 11)) * u, k(-0.02 * u), 0.004 * u, 20, 3));
    const r = 0.046 * u;
    w.fist(s.ha, r, s.sx, w.maple);
    for (const x of [-0.6, 0, 0.6]) w.put(s.ha, w.ink, tube([V(x * r, -0.6 * r, 0.5 * r), V(x * r * 1.3, -2.0 * r, 1.4 * r), V(x * r * 1.5, -3.6 * r, 1.2 * r), V(x * r * 1.5, -4.4 * r, 0.3 * r)], (t) => (0.3 - 0.27 * t) * r, 6, 10));
  }

  // ---- head: a long gaunt bead, slit eyes under knotted brows, a black O of a scream; hair streaming back ----
  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.085], [0.08, 0.128], [0.19, 0.138], [0.29, 0.118], [0.37, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.135 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.walnut, blob(head, x * 0.055 * hu, 0.17 * hu, 0.04 * hu, 0.028 * hu, e * 0.7, rx, 0.15, 3));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.162], [x * 0.055, 0.17], [x * 0.09, 0.186]]), leaf(0.018 * hu), e * 1.5, rx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.186], [x * 0.05, 0.208], [x * 0.1, 0.24]]), tail(0.03 * hu), e * 1.5, rx, 10));
    // hollow cheeks
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.075, 0.13], [x * 0.085, 0.09], [x * 0.07, 0.05]]), leaf(0.014 * hu), e, rx, 6));
  }
  // the scream
  w.put(b.neck, w.ink, blob(head, 0, 0.075 * hu, 0.04 * hu, 0.06 * hu, e, rx, 0.06, 2));
  w.put(b.neck, w.rouge, blob(head, 0, 0.05 * hu, 0.022 * hu, 0.018 * hu, e * 1.8, rx));
  // hair: a walnut cap and long locks streaming back and up off the crown
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.4 ? 0.25 + 0.05 * Math.cos(a) : 0.08) * hu, k(0.372 * hu), e * 1.3, 30, 5));
  for (let j = 0; j < 9; j++) {
    const t = j / 8, a = Math.PI * (0.55 + t * 0.9), y = (0.16 + 0.08 * Math.sin(t * Math.PI)) * hu, rr = head.r(y) * 0.8;
    const p0 = V(Math.sin(a) * rr, y, Math.cos(a) * rr), sx = Math.sin(a);
    const lift = (-0.08 + 0.06 * Math.sin(t * Math.PI)) * hu, len = (0.6 + 0.15 * ((j * 7) % 3) / 2) * hu;
    const path = [p0, p0.add(V(sx * 0.06 * hu, 0.0, -0.12 * hu)), p0.add(V(sx * 0.14 * hu, lift, -len * 0.45)), p0.add(V(sx * 0.2 * hu, lift + 0.05 * hu * Math.sin(j * 2.1), -len * 0.75)), p0.add(V(sx * 0.26 * hu, lift + 0.02 * hu, -len))];
    w.put(b.neck, w.walnut, tube(path, (q) => (0.05 * (1 - q) + 0.006) * hu, 7, 12));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.85, armLength: 1.1, headSize: 1.05 }, build: banshee };
export default design;
