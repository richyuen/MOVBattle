import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, grid, facing, spline } from "../shop";

// The champion: the tournament's grand prize come to life and riding out to win itself again. The knight is a
// brass loving cup, a deep trophy bowl on a knopped stem with two great looping handles, a team enamel band round
// its belly, and the cup's own domed team lid for a great helm, a visor slit cut in it and a brass finial knob on
// top. He couches a long team lance banded in ivory behind a broad brass vamplate, and holds up a huge gold medal on
// its ribbon for a shield. His charger is a heavy walnut destrier in a full team caparison to the knees, a scalloped
// ivory hem, and first-prize rosettes on its chest and both flanks; a brass chanfron with a short ram's spike on its
// face, an ivory mane and feathered fetlocks like a dray horse, brass shoes.
//
// The rig is two actors. The mount: `horseFrame` (hung from its own hidden humanoid, 1.01 over the ground), four leg
// swings `hgait_fore_l/r` (x +-0.16, y -0.16, z 0.44) and `hgait_hind_l/r` (z -0.29), hooves 0.8 under them. The
// rider: the humanoid rig, its hip about 0.34 over the frame; his legs are built on the hip so they stay astride.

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
  // the caparison: one bell of team cloth over the whole body, down past the knees, a scalloped ivory hem
  const SZ = 2.25, SX = 0.98;
  const cap = new Profile([[-0.6, 0.4], [-0.45, 0.41], [-0.1, 0.405], [0.12, 0.38], [0.26, 0.29], [0.33, 0.12], [0.35, 0]]);
  const CM = at(0, 0, -0.02, 0, 0, 0, SX, 1, SZ);
  w.put(H, w.team, turn(cap, 32, 3), CM);
  const sc = (a: number) => 0.045 * Math.abs(Math.sin(a * 11));
  w.put(H, w.ivory, coat(cap, k(-0.602), (a) => -0.52 + sc(a), 0.012, 64, 2), CM);
  w.put(H, w.ivory, coat(cap, (a) => -0.4 + sc(a) * 0.4, (a) => -0.37 + sc(a) * 0.4, 0.012, 48, 1), CM);
  // rosettes: one big one on the chest, one on each flank, one on the rump
  const capAt = (a: number, y: number, off: number) => Vector3.TransformCoordinates(V(Math.sin(a) * (cap.r(y) + off), y, Math.cos(a) * (cap.r(y) + off)), CM);
  const chest = capAt(0, -0.05, 0.03);
  rosette(w, H, at(chest.x, chest.y, chest.z), 0.17, w.ivory, w.brass, w.ivory);
  for (const sx of [-1, 1]) {
    const p = capAt(sx * Math.PI / 2, -0.08, 0.02);
    rosette(w, H, at(0, 0, 0, 0, sx * Math.PI / 2).multiply(Matrix.Translation(p.x, p.y, p.z)), 0.14, w.ivory, w.brass, w.ivory);
  }
  const rump = capAt(Math.PI, -0.02, 0.03);
  rosette(w, H, at(0, 0, 0, 0, Math.PI).multiply(Matrix.Translation(rump.x, rump.y, rump.z)), 0.13, w.ivory, w.brass, w.ivory);
  // a brass-studded peytral strap across the chest above the rosette
  const pey = Array.from({ length: 17 }, (_, j) => { const a = -1.3 + (j / 16) * 2.6; return capAt(a, 0.17, 0.02); });
  w.put(H, w.brass, tube(pey, k(0.03), 6));

  // the saddle: a walnut seat with a tall cantle and a tall pommel, so the knight sits deep in it
  w.put(H, w.walnut, turn(new Profile([[0, 0.2], [0.04, 0.22], [0.08, 0.19], [0.1, 0]]), 16, 2), at(0, 0.3, -0.02, 0, 0, 0, 1.2, 1, 1.5));
  w.put(H, w.walnut, plate([[-0.21, 0], [0.21, 0], [0.23, 0.14], [0.13, 0.26], [-0.13, 0.26], [-0.23, 0.14]], 0.07, 0.025, (x) => -x * x * 1.2), at(0, 0.34, -0.3, -0.2));
  w.put(H, w.walnut, plate([[-0.16, 0], [0.16, 0], [0.15, 0.1], [0.07, 0.18], [-0.07, 0.18], [-0.15, 0.1]], 0.06, 0.022, (x) => x * x * 1.2), at(0, 0.34, 0.26, 0.2));
  w.ball(H, w.brass, 0.045, 0, 0.53, 0.3, 8);
  // stirrup leathers and brass irons where the boots hang
  for (const sx of [-1, 1]) {
    w.put(H, w.leather, tube([V(sx * 0.3, 0.3, 0.02), V(sx * 0.43, 0.05, 0.04), V(sx * 0.45, -0.17, 0.05)], k(0.02), 4, 6));
    w.put(H, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return V(sx * 0.45, -0.23 + Math.cos(a) * 0.06, 0.05 + Math.sin(a) * 0.07); }), k(0.016), 5));
  }

  // ---- the neck, arched and heavy, and the head ----
  const nP = curve([[0, 0.12, 0.66], [0, 0.4, 0.86], [0, 0.64, 1.0], [0, 0.76, 1.08]], 14);
  w.put(H, w.walnut, tube(nP, (t) => 0.25 - 0.09 * t, 14));
  // the crinet: the caparison runs up the neck as a team sleeve, ivory-edged
  w.put(H, w.team, tube(nP.slice(0, 10), (t) => 0.262 - 0.06 * t, 16));
  w.put(H, w.ivory, tube([nP[8], nP[9], nP[10]], k(0.225), 16));
  const poll = V(0, 0.86, 1.08), muz = V(0, 0.46, 1.5);
  const HM = Matrix.Scaling(0.95, 1.18, 1.18).multiply(along(poll, muz));
  const head = new Profile([[-0.06, 0], [-0.02, 0.12], [0.08, 0.15], [0.22, 0.135], [0.38, 0.1], [0.5, 0.11], [0.57, 0.085], [0.6, 0]]);
  w.put(H, w.walnut, turn(head, 20, 3), HM);
  // the chanfron: a brass face plate down the front of the head, a short ram's spike on the brow
  w.put(H, w.brass, patch(head, -0.85, 0.85, k(0.02), k(0.5), 0.012, 14, 6), HM);
  w.put(H, w.team, patch(head, -0.85, 0.85, k(0.2), k(0.26), 0.02, 14, 1), HM);
  const brow = Vector3.TransformCoordinates(V(0, 0.12, head.r(0.12) + 0.01), HM), spikeDir = Vector3.TransformNormal(V(0, 0.4, 1), HM).normalize();
  w.put(H, w.brass, turn(new Profile([[0, 0.07], [0.03, 0.07], [0.08, 0.05], [0.2, 0]]), 12, 2), along(brow, brow.add(spikeDir)));
  // eyes: narrowed ink slits at the plate's edges, flared nostrils
  for (const x of [-1, 1]) {
    w.put(H, w.ink, stroke(head, [[x * 0.15, 0.1], [x * 0.19, 0.085], [x * 0.22, 0.11]], leaf(0.03), 0.016, 0.15, 8), HM);
    w.put(H, w.ink, blob(head, x * 0.06, 0.55, 0.025, 0.018, 0.006, 0.1), HM);
  }
  // ears, an ivory forelock and an ivory mane down the crest
  for (const x of [-1, 1]) w.put(H, w.walnut, turn(new Profile([[0, 0.045], [0.06, 0.05], [0.14, 0.025], [0.18, 0]]), 8, 2), at(x * 0.1, 0.94, 1.04, 0.2, 0, -x * 0.3));
  for (let j = 0; j < 6; j++) {
    const t = j / 5, p = Vector3.Lerp(V(0, 0.96, 0.98), V(0, 0.6, 0.76), t);
    w.put(H, w.ivory, tube([p.add(V(0, -0.04, 0.03)), p.add(V((j % 2 ? 0.05 : -0.05), 0.07, -0.12)), p.add(V((j % 2 ? 0.1 : -0.1), 0.02, -0.24))], (q) => 0.06 * (1 - q * 0.8), 6, 5));
  }

  // ---- the tail: walnut, tied up in a team ribbon bow ----
  w.put(H, w.walnut, tube(curve([[0, 0.24, -0.62], [0, 0.32, -0.9], [0, 0.3, -1.1], [0, 0.08, -1.26], [0, -0.22, -1.3]], 18), (t) => 0.1 + 0.04 * Math.sin(t * Math.PI) - 0.06 * t, 10));
  w.put(H, w.team, turn(new Profile([[0, 0.12], [0.03, 0.13], [0.08, 0.12]]), 12, 1), along(V(0, 0.32, -0.92), V(0, 0.32, -1.02)));

  // ---- legs: heavy walnut columns, ivory feathering over brass shoes ----
  for (const [nm, front] of [["hgait_fore_l", true], ["hgait_fore_r", true], ["hgait_hind_l", false], ["hgait_hind_r", false]] as const) {
    const L = find(root, nm);
    if (!L) continue;
    const path = front
      ? [[0, 0.02, 0], [0, -0.3, 0.03], [0, -0.5, 0.03], [0, -0.68, 0.02], [0, -0.78, 0.04]]
      : [[0, 0.02, 0], [0, -0.25, -0.1], [0, -0.45, -0.19], [0, -0.66, -0.15], [0, -0.78, -0.14]];
    const P = curve(path, 12);
    w.put(L, w.walnut, tube(P, (t) => (t < 0.4 ? 0.13 - 0.1 * t : 0.09), 10));
    const kn = V(path[2][0], path[2][1], path[2][2]);
    w.ball(L, w.walnut, 0.1, kn.x, kn.y, kn.z, 10);
    const hf = V(path[4][0], path[4][1], path[4][2]);
    w.put(L, w.ivory, turn(new Profile([[0, 0.09], [0.04, 0.13], [0.1, 0.12], [0.14, 0.06]]), 14, 2), at(hf.x, hf.y - 0.1, hf.z));
    w.put(L, w.brass, turn(new Profile([[0, 0.11], [0.02, 0.12], [0.04, 0.11], [0.05, 0]]), 14, 1), at(hf.x, hf.y - 0.13, hf.z + 0.02));
  }
}

// ---- the champion ----------------------------------------------------------------------------------------------

function rider(w: Workshop, ctx: DesignContext): void {
  const b = ctx.body, m = ctx.m, lr = sides(ctx);

  // the cup's foot, a flared brass disc sitting in the saddle, and the legs astride in walnut boots
  w.put(b.hip, w.brass, turn(new Profile([[-0.12, 0.17], [-0.1, 0.2], [-0.06, 0.17], [0.0, 0.11], [0.06, 0.08]]), 20, 2));
  for (const s of lr) {
    const hp = V(s.sx * 0.15, -0.06, 0.03), kn = V(s.sx * 0.42, -0.22, 0.2), ft = V(s.sx * 0.45, -0.56, 0.06);
    w.ball(b.hip, w.walnut, 0.095, hp.x, hp.y, hp.z, 10);
    w.put(b.hip, w.team, tube([hp, Vector3.Lerp(hp, kn, 0.5).add(V(s.sx * 0.03, 0.03, 0)), kn], (t) => 0.095 - 0.015 * t, 10, 6));
    w.ball(b.hip, w.brass, 0.085, kn.x, kn.y, kn.z, 10);
    w.put(b.hip, w.walnut, tube([kn, ft], (t) => 0.08 - 0.01 * t, 10));
    w.put(b.hip, w.walnut, turn(new Profile([[0, 0.065], [0.05, 0.07], [0.16, 0.045], [0.22, 0]]), 10, 2), at(ft.x, ft.y - 0.02, ft.z - 0.05, Math.PI / 2));
  }

  // the loving cup: a deep brass bowl on a knopped stem, a team band round it, a rolled lip
  const top = m.shoulderY + 0.04;
  const cup = new Profile([[-0.02, 0.09], [0.04, 0.12], [0.08, 0.08], [0.13, 0.13], [0.24, 0.23], [0.38, 0.28], [top - 0.06, 0.29], [top, 0.27], [top + 0.04, 0.3], [top + 0.07, 0.27]], 1, 1.1);
  w.put(b.torso, w.brass, turn(cup, 24, 3));
  const band = (a: number) => 0.012 * Math.sin(a * 5);
  w.put(b.torso, w.team, coat(cup, (a) => 0.2 + band(a), (a) => 0.42 + band(a + 1), 0.01, 28, 4));
  w.put(b.torso, w.ivory, coat(cup, (a) => 0.27 + band(a), (a) => 0.32 + band(a), 0.018, 28, 1));
  // the two great handles, ears looping out from under the lip to the bowl's belly
  for (const sx of [-1, 1]) {
    w.put(b.torso, w.brass, tube(curve([[sx * 0.26, top - 0.06, -0.02], [sx * 0.52, top, -0.04], [sx * 0.56, 0.3, -0.05], [sx * 0.36, 0.16, -0.03], [sx * 0.2, 0.15, -0.02]], 16), (t) => 0.034 + 0.012 * Math.sin(t * Math.PI), 8));
  }
  // the neck peg up into the lid
  w.put(b.torso, w.walnut, turn(new Profile([[top, 0.1], [m.torso + 0.03, 0.08]]), 12, 1));

  // arms: maple in brass vambraces, walnut gauntlets
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.06, 0.052, w.maple, w.walnut, 0.075);
    w.put(s.sh, w.brass, turn(new Profile([[-0.07, 0.11], [-0.03, 0.12], [0.03, 0.1], [0.07, 0.05], [0.08, 0]]), 16, 2), at(s.sx * 0.02, 0, 0, 0, 0, -s.sx * 0.35));
    const fa = w.limb(s.el, m.foreArm, 0.055, 0.05, w.maple, w.walnut, 0.06);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.3), 0.014, 14, 3));
    w.fist(s.ha, 0.065, s.sx, w.walnut);
  }

  // the helm: the cup's domed lid, team enamel, a brass rim, a visor slit and breathing holes, a brass finial
  const g = 1.18;
  const hd = new Profile([[-0.06, 0.15], [0.0, 0.2], [0.12, 0.21], [0.22, 0.205], [0.27, 0.17], [0.32, 0.1], [0.34, 0]], g);
  w.put(b.neck, w.team, turn(hd, 22, 3));
  w.put(b.neck, w.brass, coat(hd, k(-0.06 * g), k(-0.02 * g), 0.012, 22, 1));
  w.put(b.neck, w.brass, coat(hd, k(0.22 * g), k(0.25 * g), 0.01, 22, 1));
  const rx = 0.2 * g;
  w.put(b.neck, w.ink, stroke(hd, [[-0.15, 0.17], [-0.05, 0.16], [0.05, 0.16], [0.15, 0.17]], k(0.04), 0.008, rx, 12));
  w.put(b.neck, w.brass, stroke(hd, [[0, 0.02], [0, 0.15]], k(0.04), 0.012, rx, 4));
  for (const x of [-1, 1]) for (const y of [0.05, 0.1]) w.put(b.neck, w.ink, blob(hd, x * 0.07, y, 0.011, 0.011, 0.008, rx));
  // the finial: a turned brass knob on a collar
  w.put(b.neck, w.brass, turn(new Profile([[0.32, 0.07], [0.35, 0.08], [0.38, 0.04], [0.42, 0.065], [0.47, 0.07], [0.52, 0.04], [0.55, 0]], g), 14, 2));

  // the lance: couched in the right fist along the game's lance line, team banded with ivory, a broad brass vamplate
  const RH = b.rightHand, LM = at(0, 0, 0, 0.94);
  const back = 0.55, len = 2.6;
  const shaft = new Profile([[-back, 0], [-back + 0.03, 0.05], [-0.1, 0.06], [0.25, 0.085], [len * 0.5, 0.06], [len - 0.2, 0.035], [len - 0.17, 0.03]]);
  w.put(RH, w.team, turn(shaft, 12, 2), LM);
  for (const y of [0.55, 0.9, 1.25, 1.6, 1.95]) w.put(RH, w.ivory, coat(shaft, k(y), k(y + 0.14), 0.006, 12, 1), LM);
  w.put(RH, w.walnut, coat(shaft, k(-0.14), k(0.08), 0.01, 12, 2), LM);
  const vamp = new Profile([[0.12, 0.26], [0.15, 0.25], [0.24, 0.15], [0.36, 0.09], [0.44, 0.08]]);
  w.put(RH, w.brass, turn(vamp, 22, 2), LM);
  w.put(RH, w.team, coat(vamp, k(0.18), k(0.22), 0.006, 22, 1), LM);
  w.put(RH, w.pewter, turn(new Profile([[len - 0.2, 0.04], [len - 0.15, 0.065], [len - 0.08, 0.055], [len + 0.25, 0]]), 10, 2), LM);

  // the medal shield: a great gold medal on a team ribbon, strapped to the left forearm, face outward
  const LE = lr[0].el, ls = lr[0].sx;
  const MM = at(0, 0, 0, 0, ls * Math.PI / 2).multiply(Matrix.Translation(ls * 0.1, -m.foreArm * 0.55, 0.04));
  const disc: Pt[] = Array.from({ length: 32 }, (_, j): Pt => { const a = (j / 32) * Math.PI * 2; return [Math.cos(a) * 0.25, Math.sin(a) * 0.25]; });
  w.put(LE, w.brass, plate(disc, 0.05, 0.02, (x, y) => 0.06 * (1 - (x * x + y * y) / 0.0625)), MM);
  w.put(LE, w.team, plate(Array.from({ length: 24 }, (_, j): Pt => { const a = (j / 24) * Math.PI * 2; return [Math.cos(a) * 0.15, Math.sin(a) * 0.15]; }), 0.03, 0.01), Matrix.Translation(0, 0, 0.065).multiply(MM));
  w.put(LE, w.brass, plate([[-0.025, 0.08], [0.03, 0.1], [0.03, -0.09], [-0.025, -0.09]], 0.03, 0.008), Matrix.Translation(0, 0, 0.085).multiply(MM));
  // the ribbon: a team V up from the medal's top
  for (const sx of [-1, 1]) w.put(LE, w.team, plate([[sx * 0.02, 0.22], [sx * 0.11, 0.22], [sx * 0.2, 0.46], [sx * 0.1, 0.46]], 0.02, 0.006), Matrix.Translation(0, 0, -0.01).multiply(MM));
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
