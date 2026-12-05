import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, sides, grid, facing, spline } from "../shop";

// The cock-horse lancer: "ride a cock-horse" taken at its word. A little turned jockey in hooped team silks and a peaked
// team cap crouches on a huge wooden fighting cockerel at full gallop, a long spear with a brass leaf blade and a team
// pennon raised to strike. The cockerel is honey maple burnt with feather scallops: a glossy team hackle cape down
// its neck, team wings, a saddle cloth, a tall fan of sickle tail feathers in team enamel and walnut, a tall team comb
// and wattles, its beak thrown open in a crow, thick drumsticks and scaly legs armed with big brass fighting spurs.
//
// The rig is two actors at one spot. The mount: `raptorMountFrame` (the body, 1.23 over the ground), `raptorMountHead`
// at (0, 0.35, 0.66) on it with `raptorMountJawUpper`/`JawLower` at (0, 0, 0.07) on the head (both pitched open by the rig),
// and two `raptorMountLeg` swing pivots at (+-0.22, -0.22, -0.06), the ground 1.0 under them. The rider: the humanoid
// rig, its hip 0.2 over the frame; the torso and arms lean and flail, so the rider's legs sit fixed on the hip.

const find = (root: TransformNode, name: string): TransformNode[] =>
  (root.getDescendants(false) as TransformNode[]).filter((n) => n.name === name);

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const curve = (pts: number[][], steps: number) => spline(pts, steps).map((p) => V(p[0], p[1], p[2]));

/** Lays something built up +Y from a to b */
function along(a: Vector3, b: Vector3): Matrix {
  const d = b.subtract(a).normalize();
  const ax = Vector3.Cross(Vector3.Up(), d);
  const rot = ax.length() < 1e-6 ? (d.y > 0 ? Matrix.Identity() : Matrix.RotationX(Math.PI)) : Matrix.RotationAxis(ax.normalize(), Math.acos(Math.max(-1, Math.min(1, d.y))));
  return rot.multiply(Matrix.Translation(a.x, a.y, a.z));
}

/** A skin over part of a turned surface: angles a0..a1 round it, lo..hi along it */
function patch(f: Profile, a0: number, a1: number, lo: (a: number) => number, hi: (a: number) => number, off: number, seg = 20, n = 5): Geo {
  const rows: Vector3[][] = [];
  for (let s = 0; s <= n; s++) {
    const t = s / n;
    rows.push(Array.from({ length: seg + 1 }, (_, j) => {
      const a = a0 + ((a1 - a0) * j) / seg, y = lo(a) + (hi(a) - lo(a)) * t, r = f.r(y) + off;
      return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    }));
  }
  return facing(grid(rows, false), (x, _y, z) => [x, 0, z]);
}

/** The workshop with an extra placement per joint: the cockerel's head drawn bigger and higher than the rig's */
class Shop extends Workshop {
  readonly fix = new Map<TransformNode, Matrix>();
  put(joint: TransformNode, s: Stain, g: Geo, mx?: Matrix): void {
    const f = this.fix.get(joint);
    super.put(joint, s, g, f ? (mx ?? Matrix.Identity()).multiply(f) : mx);
  }
}

const cone = (r: number, h: number) => new Profile([[0, r], [h * 0.45, r * 0.75], [h, 0]]);

// ---- the cockerel ------------------------------------------------------------------------------------------------

function mount(w: Shop, root: TransformNode, F: TransformNode): void {
  const HS = 1.35, HY = 0.09, HZ = 0.03;
  for (const n of find(root, "raptorMountHead")) w.fix.set(n, Matrix.Scaling(HS, HS, HS).multiply(Matrix.Translation(0, HY, HZ)));
  for (const n of [...find(root, "raptorMountJawUpper"), ...find(root, "raptorMountJawLower")]) {
    w.fix.set(n, Matrix.Scaling(HS, HS, HS).multiply(Matrix.Translation(0, HY, HZ + 0.07 * (HS - 1))));
  }
  // the body: a fat egg laid along the spine, breast high
  const body = new Profile([[-0.66, 0], [-0.6, 0.17], [-0.42, 0.3], [-0.1, 0.36], [0.22, 0.37], [0.42, 0.32], [0.54, 0.2], [0.6, 0]]);
  const BM = at(0, -0.1, 0.02, Math.PI / 2 - 0.15, 0, 0, 1, 1, 0.84);
  w.put(F, w.maple, turn(body, 18, 2), BM);
  // burnt feather scallops down the flanks (a = PI is the top, +PI/2 the right side)
  for (const sx of [-1, 1]) for (const [y, a] of [[0.3, 1.5], [0.02, 1.45], [-0.25, 1.5], [0.42, 1.0], [0.15, 0.95]] as const) {
    const ax = sx * a;
    w.put(F, w.walnut, stroke(body, [[ax - sx * 0.25, y + 0.06], [ax, y - 0.02], [ax + sx * 0.25, y + 0.06]], leaf(0.035), 0.006, 1, 5), BM);
  }
  // the saddle cloth: a team blanket over the back, an ivory edge
  w.put(F, w.team, patch(body, Math.PI - 1.25, Math.PI + 1.25, (a) => -0.24 - 0.02 * Math.sin(a * 7), (a) => 0.16 + 0.02 * Math.sin(a * 7), 0.012, 16, 4), BM);
  w.put(F, w.ivory, patch(body, Math.PI - 1.25, Math.PI + 1.25, k(-0.25), k(-0.21), 0.018, 16, 1), BM);
  w.put(F, w.ivory, patch(body, Math.PI - 1.25, Math.PI + 1.25, k(0.13), k(0.17), 0.018, 16, 1), BM);
  // the saddle: a little walnut seat with a high cantle and a brass-knobbed pommel
  w.put(F, w.walnut, turn(new Profile([[0, 0.17], [0.04, 0.19], [0.07, 0.15], [0.09, 0]]), 16, 2), at(0, 0.2, -0.02, 0, 0, 0, 1.1, 1, 1.25));
  w.put(F, w.walnut, plate([[-0.15, 0], [0.15, 0], [0.16, 0.08], [0.08, 0.15], [-0.08, 0.15], [-0.16, 0.08]], 0.05, 0.018, (x) => -x * x), at(0, 0.24, -0.24, -0.3));
  w.put(F, w.walnut, tube([V(0, 0.22, 0.17), V(0, 0.33, 0.21)], (t) => 0.045 - 0.01 * t, 8));
  w.ball(F, w.brass, 0.05, 0, 0.35, 0.215, 10);
  // the girth strap
  const girth = Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return V(Math.cos(a) * 0.37, -0.1 + Math.sin(a) * 0.31, 0.05); });
  w.put(F, w.leather, tube(girth, k(0.025), 6));

  // wings: team enamel teardrops folded on the flanks, burnt quill lines
  for (const sx of [-1, 1]) {
    const wing: Pt[] = [[0.2, 0.06], [0.08, 0.13], [-0.12, 0.12], [-0.34, 0.06], [-0.52, -0.04], [-0.36, -0.08], [-0.1, -0.1], [0.12, -0.06]];
    const WM = at(0, 0, 0, 0, sx * Math.PI / 2, 0).multiply(Matrix.RotationY(0)).multiply(Matrix.Translation(sx * 0.405, -0.06, 0.02));
    w.put(F, w.team, plate(wing.map(([z, y]): Pt => [-sx * z, y]), 0.05, 0.02, (x, y) => -0.25 * (x * x + y * y * 2)), WM);
    for (const q of [-0.04, 0.02]) w.put(F, w.walnut, tube([V(sx * 0.39, q - 0.06, 0.14), V(sx * 0.395, q - 0.08, -0.1), V(sx * 0.39, q - 0.12, -0.36)], k(0.012), 4, 6));
  }

  // the neck: a glossy team hackle cape thrust up and forward into the head
  const nP = curve([[0, 0.04, 0.32], [0, 0.2, 0.48], [0, 0.36, 0.62], [0, 0.48, 0.7]], 12);
  w.put(F, w.team, tube(nP, (t) => 0.23 - 0.09 * t, 12));
  // hackle points spilling over the breast and shoulders
  for (const [x, y, z] of [[0, 0.06, 0.48], [-0.13, 0.08, 0.42], [0.13, 0.08, 0.42], [-0.19, 0.13, 0.3], [0.19, 0.13, 0.3]] as const) {
    const a = V(x * 0.6, y + 0.1, z - 0.06), b = V(x, y - 0.06, z + 0.04);
    w.put(F, w.team, tube([a, Vector3.Lerp(a, b, 0.5), b], (t) => 0.07 * (1 - t * 0.85), 6));
  }
  w.put(F, w.walnut, coat(new Profile([[-0.02, 0.2], [0.02, 0.2]]), k(-0.015), k(0.015), 0.004, 14, 1), along(nP[1], nP[2]));

  // the tail: a tall fan of sickle feathers, team and walnut in turn, arching up and over
  const fan = [-2, -1, 0, 1, 2];
  for (const j of fan) {
    const x = j * 0.14, h = 1.15 - Math.abs(j) * 0.15;
    const P = curve([[x * 0.3, 0.02, -0.5], [x * 0.6, 0.4 * h, -0.66], [x * 0.85, 0.8 * h, -0.82], [x, 0.95 * h, -1.05], [x * 1.1, 0.78 * h, -1.25], [x * 1.15, 0.52 * h, -1.32]], 9);
    w.put(F, j % 2 === 0 ? w.team : w.walnut, tube(P, (t) => 0.04 + 0.07 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.9) * (1 - t * 0.6), 6));
  }
  // short maple coverts at the root of the fan
  for (const j of [-1, 0, 1]) {
    const x = j * 0.12;
    w.put(F, w.maple, tube(curve([[x * 0.3, 0.0, -0.46], [x * 0.7, 0.22, -0.68], [x, 0.3, -0.86]], 8), (t) => 0.08 * (1 - t * 0.8), 7));
  }

  // ---- the head: a maple knob, low team comb, slit eye, rouge earlobe, team wattles ----
  for (const Hd of find(root, "raptorMountHead")) {
    const head = new Profile([[-0.14, 0], [-0.1, 0.1], [0, 0.135], [0.09, 0.12], [0.16, 0.07], [0.19, 0]]);
    const HM = at(0, 0.04, 0.0, Math.PI / 2 - 0.25, 0, 0, 1, 1, 1);
    w.put(Hd, w.maple, turn(head, 16, 2), HM);
    for (const sx of [-1, 1]) {
      // a fierce slit eye under a heavy brow, a rouge earlobe below it (angle 0 is the throat, PI the crown)
      w.put(Hd, w.ink, stroke(head, [[sx * 1.75, -0.03], [sx * 1.9, 0.02], [sx * 2.0, 0.07]], leaf(0.032), 0.006, 1, 8), HM);
      w.put(Hd, w.ink, stroke(head, [[sx * 2.05, -0.05], [sx * 2.12, 0.02], [sx * 2.28, 0.09]], (t) => 0.03 * (1 - t * 0.6), 0.008, 1, 8), HM);
      w.put(Hd, w.rouge, blob(head, sx * 1.3, -0.06, 0.2, 0.035, 0.007, 1), HM);
    }
    // the comb: a tall team blade along the crown with five rounded points
    const comb: Pt[] = [[0.14, 0.06], [0.2, 0.17], [0.15, 0.2], [0.11, 0.15], [0.08, 0.26], [0.03, 0.27], [0.0, 0.19], [-0.03, 0.3], [-0.08, 0.3], [-0.1, 0.2], [-0.14, 0.27], [-0.19, 0.25], [-0.18, 0.15], [-0.22, 0.17], [-0.24, 0.12], [-0.16, 0.05]];
    w.put(Hd, w.team, plate(comb.map(([z, y]): Pt => [-z, y]), 0.06, 0.022), at(0, 0.02, 0.02, 0, Math.PI / 2, 0));
    // wattles hanging under the beak
    for (const sx of [-1, 1]) w.put(Hd, w.team, turn(new Profile([[-0.16, 0], [-0.11, 0.055], [-0.03, 0.045], [0.01, 0]]), 10, 2), at(sx * 0.035, -0.06, 0.12, 0.25));
  }
  // the beak, thrown open: a brass hook above, a short brass scoop and a rouge tongue below
  for (const J of find(root, "raptorMountJawUpper")) {
    w.put(J, w.brass, turn(new Profile([[-0.02, 0.06], [0.08, 0.05], [0.17, 0.026], [0.24, 0]]), 10, 2), at(0, 0.015, 0.0, Math.PI / 2 + 0.12, 0, 0, 1, 1, 0.7));
  }
  for (const J of find(root, "raptorMountJawLower")) {
    w.put(J, w.brass, turn(new Profile([[-0.02, 0.05], [0.08, 0.04], [0.17, 0]]), 10, 2), at(0, -0.015, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.55));
    w.put(J, w.rouge, turn(new Profile([[0, 0.022], [0.07, 0.02], [0.11, 0]]), 8, 1), at(0, 0.0, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.5));
  }

  // ---- legs: fat maple drumsticks, scaly ivory shanks, big brass fighting spurs ----
  for (const L of find(root, "raptorMountLeg")) {
    // a running stride built in: the left leg reaches forward with its foot lifted, the right one drives back off the ground
    const lead = L.position.x < 0;
    const kn = lead ? V(0, -0.32, 0.24) : V(0, -0.37, 0.0);
    const hk = lead ? V(0, -0.55, 0.2) : V(0, -0.6, -0.22);
    const ft = lead ? V(0, -0.8, 0.38) : V(0, -0.94, -0.12);
    const gy = ft.y - 0.06;
    const th = new Profile([[0, 0.07], [0.08, 0.1], [0.22, 0.15], [0.36, 0.16], [0.44, 0.1], [0.5, 0]]);
    w.put(L, w.maple, turn(th, 12, 2), along(kn, V(0, 0.12, -0.02)));
    w.put(L, w.walnut, stroke(th, [[-1.2, 0.3], [0, 0.25], [1.2, 0.3]], leaf(0.03), 0.006, 1, 8), along(kn, V(0, 0.12, -0.02)));
    w.ball(L, w.walnut, 0.075, kn.x, kn.y, kn.z, 8);
    w.put(L, w.maple, tube([kn, hk], (t) => 0.07 - 0.02 * t, 8));
    w.ball(L, w.walnut, 0.055, hk.x, hk.y, hk.z, 8);
    w.put(L, w.ivory, tube([hk, ft], (t) => 0.05 - 0.008 * t, 8));
    for (let q = 1; q < 5; q++) {
      const p = Vector3.Lerp(hk, ft, q / 5);
      w.put(L, w.walnut, turn(new Profile([[-0.008, 0.05], [0.008, 0.05]]), 8, 1), along(p, p.add(ft.subtract(hk))));
    }
    // the spur: a long brass cone off the back of the shank
    const sp = Vector3.Lerp(hk, ft, 0.68);
    w.put(L, w.brass, turn(cone(0.035, 0.17), 10, 1), along(sp, sp.add(V(0, -0.05, -0.16))));
    w.ball(L, w.brass, 0.04, sp.x, sp.y, sp.z, 8);
    // three toes forward and one back
    w.ball(L, w.ivory, 0.05, ft.x, ft.y, ft.z, 8);
    for (const a of [-0.45, 0, 0.45, Math.PI]) {
      const len = a === Math.PI ? 0.12 : 0.2;
      const tip = V(Math.sin(a) * len, gy + 0.025, ft.z + Math.cos(a) * len);
      w.put(L, w.ivory, tube([ft, Vector3.Lerp(ft, tip, 0.5).add(V(0, -0.01, 0)), tip], (t) => 0.035 - 0.012 * t, 6, 3));
      w.put(L, w.ink, turn(cone(0.022, 0.06), 6, 1), along(tip, tip.add(tip.subtract(ft).normalize().scale(0.06)).add(V(0, -0.02, 0))));
    }
  }
}

// ---- the jockey --------------------------------------------------------------------------------------------------

function rider(w: Workshop, ctx: DesignContext): void {
  const b = ctx.body, m = ctx.m;
  const lr = sides(ctx);

  // breeches and boots, astride and fixed on the pelvis: short stirrups, knees high
  w.put(b.hip, w.ivory, turn(new Profile([[-0.13, 0], [-0.09, 0.15], [0.02, 0.17], [0.08, 0.15]]), 16, 2));
  for (const s of lr) {
    const hp = V(s.sx * 0.11, -0.04, 0.02), kn = V(s.sx * 0.38, -0.06, 0.24), ft = V(s.sx * 0.43, -0.4, 0.06);
    w.ball(b.hip, w.ivory, 0.095, hp.x, hp.y, hp.z, 8);
    w.put(b.hip, w.ivory, tube([hp, Vector3.Lerp(hp, kn, 0.5).add(V(s.sx * 0.03, 0.03, 0)), kn], (t) => 0.095 - 0.02 * t, 8, 6));
    w.ball(b.hip, w.ivory, 0.075, kn.x, kn.y, kn.z, 8);
    // tall walnut boots with oak tops
    w.put(b.hip, w.oak, tube([kn.add(V(0, -0.03, -0.01)), Vector3.Lerp(kn, ft, 0.3)], k(0.08), 8));
    w.put(b.hip, w.walnut, tube([Vector3.Lerp(kn, ft, 0.28), ft], (t) => 0.072 - 0.01 * t, 8));
    w.put(b.hip, w.walnut, turn(new Profile([[0, 0.06], [0.05, 0.065], [0.15, 0.045], [0.2, 0]]), 10, 2), at(ft.x, ft.y - 0.03, ft.z - 0.04, Math.PI / 2));
    // the stirrup iron under the boot and its leather up into the saddle
    w.put(b.hip, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return V(ft.x + Math.cos(a) * 0.065, ft.y - 0.035 + Math.sin(a) * 0.06, ft.z + 0.02); }).map((p) => V(p.x, p.y, p.z)), k(0.014), 5));
    w.put(b.hip, w.leather, tube([V(ft.x, ft.y + 0.02, ft.z + 0.02), V(s.sx * 0.3, -0.12, 0.04), V(s.sx * 0.2, 0.02, 0.0)], k(0.018), 4, 6));
  }

  // the body: a turned peg in hooped team silks
  const top = m.torso;
  const tor = new Profile([[-0.1, 0.12], [0.0, 0.15], [0.14, 0.15], [0.3, 0.17], [0.42, 0.165], [0.5, 0.13], [top - 0.02, 0.07], [top + 0.04, 0.06]]);
  w.put(b.torso, w.team, turn(tor, 18, 3));
  for (const y of [0.1, 0.32]) w.put(b.torso, w.ivory, coat(tor, (a) => y + 0.01 * Math.sin(a * 3), (a) => y + 0.07 + 0.01 * Math.sin(a * 3), 0.006, 18, 1));
  // a brass belt buckle and a walnut belt at the waist
  w.put(b.torso, w.walnut, coat(tor, k(-0.03), k(0.02), 0.008, 18, 1));
  w.ball(b.torso, w.brass, 0.03, 0, -0.005, 0.155, 8);
  const yoke = new Profile([[-m.shoulderX, 0.05], [0, 0.07], [m.shoulderX, 0.05]]);
  w.put(b.torso, w.team, turn(yoke, 10, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));

  // arms in team silk sleeves, ivory gloves
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.055, 0.047, w.team, w.walnut, 0.065);
    const fa = w.limb(s.el, m.foreArm, 0.047, 0.042, w.team, w.walnut, 0.055);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.72), 0.012, 12, 2));
    w.fist(s.ha, 0.06, s.sx, w.ivory);
  }

  // the spear: a long walnut shaft levelled in the right fist, brass ferrules, a brass leaf blade, a team pennon
  const RH = b.rightHand, SP = (roll = 0) => held(0, 0, roll).multiply(Matrix.RotationX(0.44));
  const shaft = new Profile([[-0.5, 0.0], [-0.48, 0.03], [0.0, 0.032], [1.25, 0.026], [1.3, 0.02]]);
  w.put(RH, w.walnut, turn(shaft, 8, 1), SP());
  for (const y of [-0.46, -0.1, 0.1, 1.24]) w.put(RH, w.brass, turn(new Profile([[y - 0.02, 0.035], [y, 0.04], [y + 0.02, 0.035]]), 8, 1), SP());
  w.put(RH, w.brass, turn(new Profile([[1.26, 0.03], [1.33, 0.05], [1.45, 0.075], [1.58, 0.05], [1.72, 0]]), 10, 3), SP(Math.PI / 4));
  const pennon: Pt[] = [[0.0, 1.2], [0.0, 1.02], [-0.28, 0.98], [-0.18, 1.06], [-0.32, 1.13]];
  w.put(RH, w.team, plate(pennon.map(([x, y]): Pt => [x, y]), 0.014, 0.005, (x) => 0.04 * Math.sin(x * 14)), SP(Math.PI / 2));

  // a short walnut riding crop in the left fist with a team tassel
  const LH = b.leftHand;
  w.put(LH, w.walnut, tube([V(0, 0, -0.06), V(0, 0, 0.42)], (t) => 0.018 - 0.008 * t, 6));
  w.put(LH, w.team, turn(new Profile([[0, 0.012], [0.03, 0.04], [0.08, 0.03], [0.1, 0]]), 8, 1), held(0, 0.42));

  // ---- the head: a round maple knob, slit eyes narrowed for the charge, a peaked team cap ----
  const hu = m.s * 0.92;
  const hd = new Profile([[-0.04, 0.05], [0.0, 0.08], [0.05, 0.125], [0.13, 0.14], [0.21, 0.12], [0.27, 0]], hu);
  w.put(b.neck, w.maple, turn(hd, 16, 3));
  const rx = 0.14 * hu, e = 0.007 * hu;
  const Fp = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(hd, Fp([[x * 0.02, 0.135], [x * 0.055, 0.132], [x * 0.09, 0.14]]), leaf(0.016 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(hd, Fp([[x * 0.015, 0.155], [x * 0.055, 0.162], [x * 0.095, 0.175]]), (t) => 0.014 * hu * (1 - 0.6 * t), e * 1.2, rx, 8));
    w.put(b.neck, w.rouge, blob(hd, x * 0.085 * hu, 0.1 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(hd, Fp([[-0.055, 0.085], [-0.02, 0.075], [0.025, 0.075], [0.06, 0.09]]), leaf(0.014 * hu), e, rx, 10));
  // the cap: a team enamel crown over the top of the head, a long peak, an ivory button
  w.put(b.neck, w.team, coat(hd, (a) => 0.175 * hu + 0.012 * hu * Math.cos(a), k(0.272 * hu), e * 1.6, 16, 3));
  w.put(b.neck, w.team, plate(Array.from({ length: 13 }, (_, j): Pt => { const a = Math.PI + (j / 12) * Math.PI; return [Math.cos(a) * 0.12 * hu, -Math.sin(a) * 0.13 * hu]; }), 0.016 * hu, 0.006 * hu), at(0, 0.18 * hu, 0.11 * hu, Math.PI / 2 - 0.25));
  w.ball(b.neck, w.ivory, 0.022 * hu, 0, 0.272 * hu, 0, 8);
  w.put(b.neck, w.ivory, coat(hd, (a) => 0.17 * hu + 0.012 * hu * Math.cos(a), (a) => 0.185 * hu + 0.012 * hu * Math.cos(a), e * 2.2, 16, 1));
}

function build(ctx: DesignContext): void {
  const w = new Shop(ctx), b = ctx.body;
  const F = find(b.root, "raptorMountFrame")[0];
  if (F) mount(w, b.root, F);
  else rider(w, ctx);
  w.finish();
}

const design: UnitDesign = { build };
export default design;
