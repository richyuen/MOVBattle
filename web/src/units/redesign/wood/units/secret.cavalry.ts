import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, grid, facing, spline, heldAt } from "../shop";

// The champion: the tournament's grand prize come to life and riding out to win itself again. The knight is a brass
// loving cup, a deep trophy bowl on a knopped stem with two great looping handles for arms' ears and a broad team
// enamel band round its belly, and the cup's own domed team lid for a great helm, a visor slit cut in it and a brass
// finial knob on top. He couches a long team lance banded in ivory behind a brass vamplate, and carries a huge gold
// medal on its ribbon for a shield, its face in team enamel. His charger is a bay destrier, honest red-brown oak with
// walnut points, every limb in plain sight: a short team saddle cloth hemmed with brass bells, a team breast collar
// with a first-prize rosette on the chest and on each flank and the rump, team bandages on all four legs, a team
// chanfron with a brass ram's spike, a walnut mane and a walnut tail tied up in a team bow.
//
// The rig is two actors. The mount: `horseFrame` (1.01 over the ground), four leg swings `hgait_fore_l/r`
// (x +-0.16, y -0.16, z 0.44) and `hgait_hind_l/r` (z -0.29), hooves 0.8 under them. The rider: the humanoid rig, his
// hip about 0.34 over the frame; his legs are built on the hip so they stay astride. The lance is built on the game's
// own `lance` node (scaled 1.6, couched by the game when it charges), so it points where the game's lance points.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);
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

/** A prize rosette, face along +Z: a pleated ring, a centre boss with a "1" on it, two ribbon tails */
function rosette(w: Workshop, J: TransformNode, M: Matrix, r: number, petals: Stain, boss: Stain, tails: Stain): void {
  const pleat: Pt[] = Array.from({ length: 28 }, (_, j): Pt => { const a = (j / 28) * Math.PI * 2, q = j % 2 ? r * 0.82 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
  w.put(J, petals, plate(pleat, r * 0.12, r * 0.04), M);
  w.put(J, boss, turn(new Profile([[0, r * 0.55], [r * 0.08, r * 0.55], [r * 0.16, r * 0.4], [r * 0.2, 0]]), 16, 2), Matrix.RotationX(Math.PI / 2).multiply(M));
  w.put(J, w.ink, plate([[-r * 0.06, r * 0.26], [r * 0.06, r * 0.32], [r * 0.06, -r * 0.3], [-r * 0.06, -r * 0.3]], r * 0.04, r * 0.01), Matrix.Translation(0, 0, r * 0.2).multiply(M));
  for (const sx of [-1, 1]) {
    w.put(J, tails, plate([[sx * r * 0.05, -r * 0.5], [sx * r * 0.45, -r * 0.55], [sx * r * 0.62, -r * 1.75], [sx * r * 0.42, -r * 1.55], [sx * r * 0.25, -r * 1.8]], r * 0.07, r * 0.025), Matrix.Translation(0, 0, -r * 0.04).multiply(M));
  }
}

// ---- the destrier --------------------------------------------------------------------------------------------------

function mount(w: Workshop, root: TransformNode, H: TransformNode): void {
  // the barrel: profile y runs along the body (+Y -> +Z); round it, a = PI is the top, a = +-PI/2 the flanks
  const BY = -0.02, BZ = 0.05;
  const hide = new Profile([[-0.74, 0], [-0.68, 0.2], [-0.52, 0.31], [-0.2, 0.34], [0.25, 0.34], [0.55, 0.33], [0.74, 0.25], [0.84, 0]]);
  const BM = at(0, BY, BZ, Math.PI / 2);
  w.put(H, w.oak, turn(hide, 26, 3), BM);
  const onHide = (a: number, y: number, off: number) => Vector3.TransformCoordinates(V(Math.sin(a) * (hide.r(y) + off), y, Math.cos(a) * (hide.r(y) + off)), BM);

  // the saddle cloth: a short team cloth over the back, down to mid-flank, brass bells along its hem
  const CA = 1.42;
  w.put(H, w.team, patch(hide, Math.PI - CA, Math.PI + CA, k(-0.42), k(0.32), 0.012, 30, 6), BM);
  w.put(H, w.ivory, patch(hide, Math.PI - CA - 0.06, Math.PI - CA + 0.06, k(-0.44), k(0.34), 0.016, 3, 6), BM);
  w.put(H, w.ivory, patch(hide, Math.PI + CA - 0.06, Math.PI + CA + 0.06, k(-0.44), k(0.34), 0.016, 3, 6), BM);
  for (const sa of [-1, 1]) for (let j = 0; j < 7; j++) {
    const p = onHide(Math.PI + sa * (CA + 0.1), -0.38 + j * 0.115, 0.02);
    w.ball(H, w.brass, 0.035, p.x, p.y, p.z, 8);
  }
  // first-prize rosettes on both flanks of the cloth
  for (const sx of [-1, 1]) {
    const p = onHide(sx * Math.PI / 2 + (sx > 0 ? 0.55 : -0.55), -0.02, 0.03);
    rosette(w, H, at(0, 0, 0, 0, sx * Math.PI / 2 - sx * 0.35).multiply(Matrix.Translation(p.x, p.y, p.z)), 0.15, w.team, w.brass, w.ivory);
  }

  // the breast collar: a team band round the chest, brass studs, the big rosette in the middle
  const collar: Vector3[] = Array.from({ length: 15 }, (_, j) => { const a = -1.55 + (j / 14) * 3.1; return V(Math.sin(a) * 0.33, BY + 0.06 - Math.cos(a) * 0.12, 0.7 + Math.cos(a) * 0.14); });
  w.put(H, w.team, tube(collar, k(0.05), 8, 20));
  for (let j = 0; j < 6; j++) { const a = -1.3 + (j / 5) * 2.6; if (j === 2 || j === 3) continue; w.ball(H, w.brass, 0.035, Math.sin(a) * 0.37, BY + 0.06 - Math.cos(a) * 0.12, 0.7 + Math.cos(a) * 0.14 + 0.03, 8); }
  rosette(w, H, at(0, BY - 0.06, 0.9), 0.17, w.team, w.brass, w.ivory);
  // the crupper round the rump, with a rosette on top of the tail
  const crup: Vector3[] = Array.from({ length: 15 }, (_, j) => { const a = -1.6 + (j / 14) * 3.2; return V(Math.sin(a) * 0.33, BY + 0.06 - Math.cos(a) * 0.1, -0.58 - Math.cos(a) * 0.12); });
  w.put(H, w.team, tube(crup, k(0.045), 8, 20));
  rosette(w, H, at(0, 0, 0, -0.35, Math.PI).multiply(Matrix.Translation(0, 0.2, -0.72)), 0.14, w.team, w.brass, w.ivory);

  // the saddle: a walnut seat, a tall cantle, a brass-knobbed pommel; stirrups
  w.put(H, w.walnut, turn(new Profile([[0, 0.2], [0.04, 0.22], [0.08, 0.19], [0.1, 0]]), 16, 2), at(0, 0.28, -0.02, 0, 0, 0, 1.2, 1, 1.5));
  w.put(H, w.walnut, plate([[-0.21, 0], [0.21, 0], [0.23, 0.14], [0.13, 0.26], [-0.13, 0.26], [-0.23, 0.14]], 0.07, 0.025, (x) => -x * x * 1.2), at(0, 0.3, -0.3, -0.2));
  w.put(H, w.walnut, plate([[-0.15, 0], [0.15, 0], [0.14, 0.1], [0.07, 0.16], [-0.07, 0.16], [-0.14, 0.1]], 0.06, 0.022, (x) => x * x * 1.2), at(0, 0.3, 0.26, 0.2));
  w.ball(H, w.brass, 0.045, 0, 0.47, 0.3, 8);
  for (const sx of [-1, 1]) {
    w.put(H, w.leather, tube([V(sx * 0.3, 0.28, 0.02), V(sx * 0.42, 0.05, 0.05), V(sx * 0.44, -0.17, 0.07)], k(0.02), 4, 6));
    w.put(H, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return V(sx * 0.44, -0.23 + Math.cos(a) * 0.06, 0.07 + Math.sin(a) * 0.07); }), k(0.016), 5));
  }

  // ---- the neck, arched high and turned a little to the left (clear of the lance), and the head ----
  const yaw = 0.24;
  const Y = Matrix.RotationY(yaw);
  const R = (x: number, y: number, z: number) => Vector3.TransformCoordinates(V(x, y, z), Y);
  const nP = curve([[0, 0.02, 0.6], [0, 0.4, 0.8], [0, 0.74, 0.94], [0, 0.92, 1.0]], 14).map((p) => R(p.x, p.y, p.z));
  w.put(H, w.oak, tube(nP, (t) => 0.22 - 0.08 * t, 14));
  const poll = R(0, 1.08, 1.0), muz = R(0, 0.72, 1.4);
  const HM = Matrix.Scaling(0.95, 1.18, 1.18).multiply(along(poll, muz));
  const head = new Profile([[-0.06, 0], [-0.02, 0.12], [0.08, 0.15], [0.22, 0.135], [0.38, 0.1], [0.5, 0.11], [0.57, 0.085], [0.6, 0]]);
  w.put(H, w.oak, turn(head, 20, 3), HM);
  w.put(H, w.walnut, coat(head, k(0.46), k(0.6), 0.004, 20, 2), HM);
  // the chanfron: a team face plate edged in brass, a brass ram's spike on the brow
  w.put(H, w.team, patch(head, Math.PI - 0.8, Math.PI + 0.8, k(0.03), k(0.44), 0.012, 14, 6), HM);
  w.put(H, w.brass, patch(head, Math.PI - 0.86, Math.PI + 0.86, k(0.02), k(0.06), 0.02, 14, 1), HM);
  w.put(H, w.brass, coat(head, k(0.36), k(0.4), 0.018, 20, 1), HM);
  const brow = Vector3.TransformCoordinates(V(0, 0.12, -head.r(0.12) - 0.01), HM), spikeDir = Vector3.TransformNormal(V(0, 0.5, -1), HM).normalize();
  w.put(H, w.brass, turn(new Profile([[0, 0.06], [0.03, 0.06], [0.07, 0.045], [0.17, 0]]), 12, 2), along(brow, brow.add(spikeDir)));
  // narrowed ink eyes past the plate's edge, nostrils
  for (const x of [-1, 1]) {
    w.put(H, w.ink, stroke(head, [[x * 0.15, 0.1], [x * 0.19, 0.085], [x * 0.22, 0.11]], leaf(0.03), 0.016, 0.15, 8), HM);
    w.put(H, w.ink, blob(head, (Math.PI + x * 0.6) * 0.1, 0.55, 0.025, 0.018, 0.008, 0.1), HM);
  }
  // ears and a walnut mane down the crest
  for (const x of [-1, 1]) {
    const e = R(x * 0.09, 1.1, 1.0);
    w.put(H, w.oak, turn(new Profile([[0, 0.045], [0.06, 0.05], [0.14, 0.025], [0.2, 0]]), 8, 2), at(e.x, e.y, e.z, 0.2, yaw, -x * 0.3));
  }
  for (let j = 0; j < 7; j++) {
    const t = j / 6, c = Vector3.Lerp(V(0, 1.06, 0.95), V(0, 0.4, 0.68), t);
    const p = R(c.x, c.y, c.z);
    const side = j % 2 ? 0.05 : -0.05;
    w.put(H, w.walnut, tube([p.add(V(0, -0.05, 0.03)), p.add(R(side, 0.06, -0.12)), p.add(R(side * 2, 0.0, -0.22))], (q) => 0.065 * (1 - q * 0.8), 6, 5));
  }
  // reins from the bit to the pommel
  for (const x of [-1, 1]) {
    const bit = Vector3.TransformCoordinates(V(x * 0.1, 0.48, 0), HM);
    w.put(H, w.leather, tube([bit, V(x * 0.18, 0.62, 0.78), V(x * 0.06, 0.46, 0.32)], k(0.016), 5, 8));
  }

  // ---- the tail: walnut, tied up in a team bow ----
  // (a part of its own, lifted by the horse's speed and sprung: render/unitLife.ts)
  w.part(H, "sway", new Vector3(0, 0.18, -0.72), { droop: 0, give: 0.12, limit: 0.9 }, () => {
  w.put(H, w.walnut, tube(curve([[0, 0.18, -0.72], [0, 0.26, -0.9], [0, 0.18, -1.04], [0, -0.1, -1.12], [0, -0.4, -1.1]], 18), (t) => 0.09 + 0.05 * Math.sin(t * Math.PI) - 0.05 * t, 10));
  w.put(H, w.team, turn(new Profile([[0, 0.12], [0.03, 0.135], [0.08, 0.12]]), 12, 1), along(V(0, 0.25, -0.86), V(0, 0.27, -0.96)));
  for (const sx of [-1, 1]) w.put(H, w.team, plate([[0, 0], [sx * 0.16, 0.08], [sx * 0.18, -0.06]], 0.03, 0.01), at(0, 0.27, -0.9, 0, Math.PI));
  });

  // ---- legs: oak, team bandages below the knee, walnut hooves on brass shoes ----
  for (const [nm, front] of [["hgait_fore_l", true], ["hgait_fore_r", true], ["hgait_hind_l", false], ["hgait_hind_r", false]] as const) {
    const L = find(root, nm);
    if (!L) continue;
    const path = front
      ? [[0, 0.02, 0], [0, -0.3, 0.03], [0, -0.48, 0.03], [0, -0.68, 0.02], [0, -0.8, 0.04]]
      : [[0, 0.02, 0], [0, -0.25, -0.1], [0, -0.45, -0.17], [0, -0.66, -0.13], [0, -0.8, -0.12]];
    const P = curve(path, 12);
    w.put(L, w.oak, tube(P, (t) => (t < 0.4 ? 0.125 - 0.1 * t : 0.075), 10));
    const kn = V(path[2][0], path[2][1], path[2][2]);
    w.ball(L, w.oak, 0.088, kn.x, kn.y, kn.z, 10);
    w.put(L, w.team, tube(curve([path[2], path[3], path[4]], 6).map((p, j, a) => (j === a.length - 1 ? p.add(V(0, 0.02, 0)) : p)), k(0.092), 10));
    const hf = V(path[4][0], path[4][1], path[4][2]);
    w.put(L, w.walnut, turn(new Profile([[0, 0.105], [0.03, 0.105], [0.11, 0.088], [0.14, 0.08]]), 14, 2), at(hf.x, hf.y - 0.14, hf.z + 0.01));
    w.put(L, w.brass, turn(new Profile([[0, 0.112], [0.02, 0.115], [0.035, 0.105]]), 14, 1), at(hf.x, hf.y - 0.16, hf.z + 0.01));
  }
}

// ---- the champion ----------------------------------------------------------------------------------------------

function rider(w: Workshop, ctx: DesignContext): void {
  const b = ctx.body, m = ctx.m, lr = sides(ctx);

  // the cup's foot, a flared brass disc in the saddle; legs astride in team chausses and walnut boots
  w.put(b.hip, w.brass, turn(new Profile([[-0.12, 0.17], [-0.1, 0.2], [-0.06, 0.17], [0.0, 0.11], [0.06, 0.08]]), 20, 2));
  for (const s of lr) {
    const hp = V(s.sx * 0.15, -0.06, 0.03), kn = V(s.sx * 0.4, -0.2, 0.22), ft = V(s.sx * 0.43, -0.56, 0.08);
    w.ball(b.hip, w.walnut, 0.095, hp.x, hp.y, hp.z, 10);
    w.put(b.hip, w.team, tube([hp, Vector3.Lerp(hp, kn, 0.5).add(V(s.sx * 0.03, 0.03, 0)), kn], (t) => 0.095 - 0.015 * t, 10, 6));
    w.ball(b.hip, w.brass, 0.085, kn.x, kn.y, kn.z, 10);
    w.put(b.hip, w.walnut, tube([kn, ft], (t) => 0.08 - 0.01 * t, 10));
    w.put(b.hip, w.walnut, turn(new Profile([[0, 0.065], [0.05, 0.07], [0.16, 0.045], [0.22, 0]]), 10, 2), at(ft.x, ft.y - 0.02, ft.z - 0.05, Math.PI / 2));
    w.put(b.hip, w.brass, tube([ft.add(V(0, 0, -0.08)), ft.add(V(0, -0.02, -0.18))], k(0.014), 5));
    w.ball(b.hip, w.brass, 0.028, ft.x, ft.y - 0.02, ft.z - 0.19, 6);
  }

  // the loving cup: a deep brass bowl on a knopped stem, a broad team band, a rolled lip
  const top = m.shoulderY + 0.04;
  const cup = new Profile([[-0.02, 0.09], [0.04, 0.12], [0.08, 0.08], [0.13, 0.13], [0.24, 0.24], [0.38, 0.3], [top - 0.06, 0.31], [top, 0.29], [top + 0.04, 0.32], [top + 0.07, 0.29]], 1, 1.1);
  w.put(b.torso, w.brass, turn(cup, 24, 3));
  const band = (a: number) => 0.015 * Math.sin(a * 5);
  w.put(b.torso, w.team, coat(cup, (a) => 0.17 + band(a), (a) => top - 0.1 + band(a + 1), 0.01, 28, 6));
  w.put(b.torso, w.ivory, coat(cup, (a) => 0.3 + band(a), (a) => 0.34 + band(a), 0.018, 28, 1));
  // a brass "1" and laurel sprigs on the band's front
  w.put(b.torso, w.brass, stroke(cup, [[-0.03, 0.4], [0.02, 0.44], [0.02, 0.2]], k(0.05), 0.022, 0.33, 6));
  for (const x of [-1, 1]) w.put(b.torso, w.brass, stroke(cup, [[x * 0.06, 0.18], [x * 0.14, 0.26], [x * 0.16, 0.4]], leaf(0.04), 0.022, 0.33, 8));
  // the two great handles
  for (const sx of [-1, 1]) {
    w.put(b.torso, w.brass, tube(curve([[sx * 0.28, top - 0.06, -0.02], [sx * 0.56, top, -0.04], [sx * 0.6, 0.3, -0.05], [sx * 0.38, 0.16, -0.03], [sx * 0.2, 0.15, -0.02]], 16), (t) => 0.036 + 0.012 * Math.sin(t * Math.PI), 8));
  }
  w.put(b.torso, w.walnut, turn(new Profile([[top, 0.1], [m.torso + 0.03, 0.08]]), 12, 1));

  // arms: maple in brass vambraces, walnut gauntlets
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.06, 0.052, w.maple, w.walnut, 0.075);
    const fa = w.limb(s.el, m.foreArm, 0.055, 0.05, w.maple, w.walnut, 0.06);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.3), 0.014, 14, 3));
    w.fist(s.ha, 0.065, s.sx, w.walnut);
  }

  // the helm: the cup's domed team lid, a brass rim, a visor slit and breathing holes, a brass finial
  const g = 1.28;
  const hd = new Profile([[-0.06, 0.15], [0.0, 0.2], [0.12, 0.21], [0.22, 0.205], [0.27, 0.17], [0.32, 0.1], [0.34, 0]], g);
  w.put(b.neck, w.team, turn(hd, 22, 3));
  w.put(b.neck, w.brass, coat(hd, k(-0.06 * g), k(-0.02 * g), 0.012, 22, 1));
  w.put(b.neck, w.brass, coat(hd, k(0.22 * g), k(0.25 * g), 0.01, 22, 1));
  const rx = 0.2 * g;
  w.put(b.neck, w.ink, stroke(hd, [[-0.17, 0.17 * g], [-0.05, 0.16 * g], [0.05, 0.16 * g], [0.17, 0.17 * g]], k(0.045), 0.008, rx, 12));
  w.put(b.neck, w.brass, stroke(hd, [[0, 0.02], [0, 0.17 * g]], k(0.045), 0.012, rx, 4));
  for (const x of [-1, 1]) for (const y of [0.06, 0.12]) w.put(b.neck, w.ink, blob(hd, x * 0.08, y, 0.012, 0.012, 0.008, rx));
  w.put(b.neck, w.brass, turn(new Profile([[0.32, 0.07], [0.35, 0.08], [0.38, 0.04], [0.42, 0.065], [0.47, 0.07], [0.52, 0.04], [0.55, 0]], g), 14, 2));

  // the lance, built on the game's own lance node so it is couched wherever the game couches it
  const RH = b.rightHand, LN = find(b.root, "lance");
  let LJ: TransformNode = RH, LM = at(0, 0, 0, 0.94);
  if (LN) {
    LN.computeWorldMatrix(true); RH.computeWorldMatrix(true);
    const inv = LN.getWorldMatrix().clone().invert();
    const s = Vector3.TransformNormal(V(0, 1, 0), LN.getWorldMatrix()).length() / Vector3.TransformNormal(V(0, 1, 0), RH.getWorldMatrix()).length();
    const fist = Vector3.TransformCoordinates(RH.getAbsolutePosition(), inv);
    LJ = LN;
    LM = Matrix.RotationZ(-0.3).multiply(Matrix.RotationX(-0.1)).multiply(Matrix.Scaling(1 / s, 1 / s, 1 / s)).multiply(Matrix.Translation(0, fist.y, 0));
    heldAt(LN, V(0, fist.y, 0));
  }
  const back = 0.25, len = 2.25;
  const shaft = new Profile([[-back, 0], [-back + 0.03, 0.05], [-0.08, 0.06], [0.25, 0.08], [len * 0.5, 0.058], [len - 0.2, 0.035], [len - 0.17, 0.03]]);
  w.put(LJ, w.team, turn(shaft, 12, 2), LM);
  for (const y of [0.55, 0.9, 1.25, 1.6]) w.put(LJ, w.ivory, coat(shaft, k(y), k(y + 0.14), 0.006, 12, 1), LM);
  w.put(LJ, w.walnut, coat(shaft, k(-0.12), k(0.1), 0.01, 12, 2), LM);
  const vamp = new Profile([[0.12, 0.25], [0.15, 0.24], [0.24, 0.14], [0.36, 0.09], [0.44, 0.08]]);
  w.put(LJ, w.brass, turn(vamp, 22, 2), LM);
  w.put(LJ, w.team, coat(vamp, k(0.18), k(0.22), 0.006, 22, 1), LM);
  w.put(LJ, w.pewter, turn(new Profile([[len - 0.2, 0.04], [len - 0.15, 0.065], [len - 0.08, 0.055], [len + 0.25, 0]]), 10, 2), LM);

  // the medal shield: a great gold medal with a team face, on a team ribbon, strapped to the left forearm
  const LE = lr[0].el, ls = lr[0].sx;
  const MM = at(0, 0, 0, 0, ls * Math.PI * 0.32).multiply(Matrix.Translation(ls * 0.1, -m.foreArm * 0.55, 0.06));
  const circ = (r: number, n: number): Pt[] => Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
  w.put(LE, w.brass, plate(circ(0.34, 32), 0.05, 0.02, (x, y) => 0.06 * (1 - (x * x + y * y) / 0.116)), MM);
  w.put(LE, w.team, plate(circ(0.25, 28), 0.03, 0.01, (x, y) => 0.03 * (1 - (x * x + y * y) / 0.0625)), Matrix.Translation(0, 0, 0.055).multiply(MM));
  w.put(LE, w.brass, plate([[-0.03, 0.1], [0.035, 0.13], [0.035, -0.12], [-0.03, -0.12]], 0.03, 0.008), Matrix.Translation(0, 0, 0.09).multiply(MM));
  for (const sx of [-1, 1]) w.put(LE, w.brass, plate([[sx * 0.06, -0.15], [sx * 0.15, -0.07], [sx * 0.18, 0.06], [sx * 0.14, 0.0], [sx * 0.1, -0.08]], 0.02, 0.006), Matrix.Translation(0, 0, 0.085).multiply(MM));
  for (const sx of [-1, 1]) w.put(LE, w.team, plate([[sx * 0.02, 0.3], [sx * 0.12, 0.3], [sx * 0.22, 0.55], [sx * 0.11, 0.55]], 0.02, 0.006), Matrix.Translation(0, 0, -0.01).multiply(MM));
}

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const H = find(ctx.body.root, "horseFrame");
  if (H) mount(w, ctx.body.root, H);
  else rider(w, ctx);
  w.finish();
}

const design: UnitDesign = { build };
export default design;
