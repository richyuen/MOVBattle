import { Color3, Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, type Geo, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides, grid, facing, onSurface, spline, ballGeo, heldAt } from "../shop";

// The jouster: a carousel charger. A gilded fairground horse torn loose from the roundabout, its brass barley-twist pole
// still run up through its withers, galloping off with a toy tournament rider: a fat rocking-horse barrel in cream
// paint with maple dapples, a carved enamel mane in curls, a high arched neck and an open-mouthed head flung up, a
// carved enamel tail streaming out behind, brass jewels on the breast collar. The rider sits high in a walnut saddle
// on a scalloped enamel blanket, in a brass cuirass and an onion-domed crown of a helm, couching a barley-sugar lance:
// enamel and ivory twisted round and round, a brass trumpet-bell guard and two brass tilting rings already speared.
//
// The rig: `horseFrame` hangs 0.55 under the rider's hip (the horse in world units, ground 1.26 under the frame); the
// four legs swing on `hgait_fore_l/r` (x 0.2, y -0.2, z 0.56) and `hgait_hind_l/r` (z -0.37), each about 1.0 long.
// The rider is the humanoid rig on top; his legs are built on the pelvis so they stay astride.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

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

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx), b = ctx.body, root = b.root, u = w.u, m = ctx.m;
  const H = find(root, "horseFrame") ?? b.hip;
  const legs = [
    { n: find(root, "hgait_fore_l"), sx: -1, front: true },
    { n: find(root, "hgait_fore_r"), sx: 1, front: true },
    { n: find(root, "hgait_hind_l"), sx: -1, front: false },
    { n: find(root, "hgait_hind_r"), sx: 1, front: false },
  ];
  const cream: Stain = { mat: ctx.mat("wood", new Color3(1, 0.8, 0.55), { roughness: 0.3, emissive: new Color3(0.13, 0.1, 0.06) }), grain: 0.1 };

  // ---- the horse: a fat turned barrel along the spine ----
  const BY = -0.03;
  const hide = new Profile([[-0.92, 0], [-0.86, 0.24], [-0.7, 0.37], [-0.35, 0.42], [0.1, 0.41], [0.5, 0.41], [0.76, 0.36], [0.92, 0.22], [0.97, 0]]);
  const BM = at(0, BY, 0, Math.PI / 2, 0, 0, 0.92, 1, 1);
  w.put(H, cream, turn(hide, 28, 3), BM);
  // soft dapples in the paint
  const dapple: Stain = { mat: ctx.mat("wood", new Color3(0.86, 0.6, 0.4), { roughness: 0.35, emissive: new Color3(0.08, 0.05, 0.03) }), grain: 0 };
  for (const [x, y, sx, sy, sd] of [[0.6, -0.4, 0.06, 0.05, 2], [-0.7, -0.5, 0.05, 0.06, 5], [0.85, 0.3, 0.05, 0.04, 3], [-0.9, 0.2, 0.06, 0.05, 1], [0.3, -0.6, 0.04, 0.05, 4], [-0.3, -0.62, 0.05, 0.04, 6]] as const) {
    w.put(H, dapple, blob(hide, x, y, sx * 0.8, sy * 0.8, 0.006, 0.34, 0.25, sd), BM);
  }
  // the saddle blanket: an enamel cloth over the back, a scalloped brass-edged hem (body local: a = PI is the top)
  const scal = (a: number) => 0.035 * Math.abs(Math.sin(a * 9));
  w.put(H, w.team, patch(hide, Math.PI - 1.75, Math.PI + 1.75, (a) => -0.36 - scal(a), (a) => 0.3 + scal(a), 0.012, 36, 6), BM);
  w.put(H, w.brass, patch(hide, Math.PI - 1.85, Math.PI - 1.62, k(-0.38), k(0.32), 0.016, 4, 3), BM);
  w.put(H, w.brass, patch(hide, Math.PI + 1.62, Math.PI + 1.85, k(-0.38), k(0.32), 0.016, 4, 3), BM);
  // brass rosettes on the blanket's corners
  for (const sx of [-1, 1]) for (const y of [-0.24, 0.22]) {
    const a = Math.PI - sx * 1.45, r = hide.r(y) + 0.03;
    const p = Vector3.TransformCoordinates(new Vector3(Math.sin(a) * r, y, Math.cos(a) * r), BM);
    w.ball(H, w.brass, 0.05, p.x, p.y, p.z, 8);
  }
  // the girth
  const girth: Vector3[] = [];
  for (let j = 0; j <= 24; j++) { const a = (j / 24) * Math.PI * 2, r = hide.r(0.05) + 0.02; girth.push(new Vector3(Math.cos(a) * r * 0.92, BY + Math.sin(a) * r, 0.05)); }
  w.put(H, w.leather, tube(girth, k(0.03), 6));

  // the saddle: a walnut seat, a high cantle and a knobbed pommel
  const seat = new Profile([[0, 0.2], [0.04, 0.22], [0.08, 0.18], [0.1, 0]]);
  w.put(H, w.walnut, turn(seat, 18, 2), at(0, 0.37, 0, 0, 0, 0, 1.1, 1, 1.5));
  w.put(H, w.walnut, plate([[-0.2, 0], [0.2, 0], [0.22, 0.12], [0.12, 0.22], [-0.12, 0.22], [-0.22, 0.12]], 0.07, 0.025, (x) => -x * x * 1.2), at(0, 0.41, -0.3, -0.25));
  w.put(H, w.brass, turn(new Profile([[0, 0.05], [0.08, 0.04], [0.14, 0.06], [0.18, 0]]), 12, 2), at(0, 0.41, 0.28));
  // stirrup leathers and brass stirrups
  for (const sx of [-1, 1]) {
    w.put(H, w.leather, tube([new Vector3(sx * 0.36, 0.3, 0.02), new Vector3(sx * 0.47, 0.05, 0.03), new Vector3(sx * 0.5, -0.14, 0.04)], k(0.018), 4, 6));
    w.put(H, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return new Vector3(sx * 0.5, -0.2 + Math.cos(a) * 0.06, 0.04 + Math.sin(a) * 0.07); }), k(0.016), 5));
  }

  // the breast collar: an enamel band round the chest hung with brass jewels
  const collar: Vector3[] = Array.from({ length: 15 }, (_, j) => { const a = -1.6 + (j / 14) * 3.2; return new Vector3(Math.sin(a) * 0.4, BY + 0.08 - Math.cos(a) * 0.14, 0.8 + Math.cos(a) * 0.12); });
  w.put(H, w.team, tube(collar, k(0.055), 8, 20));
  for (let j = 0; j < 5; j++) { const a = -1.1 + (j / 4) * 2.2; w.ball(H, w.brass, j === 2 ? 0.07 : 0.045, Math.sin(a) * 0.44, BY + 0.08 - Math.cos(a) * 0.14 - 0.03, 0.8 + Math.cos(a) * 0.12 + 0.06, 8); }
  // crupper strap round the rump, brass studs on it
  const crup: Vector3[] = Array.from({ length: 15 }, (_, j) => { const a = -1.7 + (j / 14) * 3.4; return new Vector3(Math.sin(a) * 0.38, BY + 0.08 - Math.cos(a) * 0.1, -0.74 - Math.cos(a) * 0.1); });
  w.put(H, w.team, tube(crup, k(0.045), 8, 20));

  // ---- the neck, arched high, and the head flung up ----
  const neckPath = [[0, 0.12, 0.7], [0, 0.42, 0.94], [0, 0.7, 1.08], [0, 0.88, 1.2]];
  const nP = spline(neckPath, 16).map((p) => new Vector3(p[0], p[1], p[2]));
  w.put(H, cream, tube(nP, (t) => 0.26 - 0.1 * t, 14));
  const poll = new Vector3(0, 0.98, 1.24), muz = new Vector3(0, 0.5, 1.74);
  const HM = Matrix.Scaling(0.94, 1.2, 1.2).multiply(along(poll, muz));
  const head = new Profile([[-0.06, 0], [-0.02, 0.12], [0.08, 0.16], [0.22, 0.14], [0.38, 0.1], [0.5, 0.11], [0.57, 0.085], [0.6, 0]]);
  w.put(H, cream, turn(head, 20, 3), HM);
  // face: a closed, fierce eye each side, flared ink nostrils, an open ink mouth
  for (const x of [-1, 1]) {
    const ea = x * 1.25;
    w.put(H, w.ink, stroke(head, [[ea * 0.15 - x * 0.05, 0.1], [ea * 0.15, 0.08], [ea * 0.15 + x * 0.01, 0.13]], leaf(0.03), 0.006, 0.15, 8), HM);
    w.put(H, w.ink, blob(head, x * 0.06, 0.53, 0.025, 0.018, 0.006, 0.1), HM);
    w.put(H, w.rouge, blob(head, x * 0.2, 0.3, 0.04, 0.03, 0.005, 0.14), HM);
  }
  w.put(H, w.ink, blob(head, Math.PI * 0.11, 0.52, 0.06, 0.025, 0.006, 0.11, 0.1, 3), HM);
  // the bridle: a brass brow band with a jewel, an enamel nose band and cheek straps
  w.put(H, w.team, coat(head, k(0.36), k(0.42), 0.01, 20, 1), HM);
  w.put(H, w.brass, coat(head, k(0.05), k(0.09), 0.012, 20, 1), HM);
  const jewel = Vector3.TransformCoordinates(new Vector3(0, 0.07, head.r(0.07) + 0.02), HM);
  w.ball(H, w.team, 0.05, jewel.x, jewel.y, jewel.z, 10);
  // ears pricked forward
  for (const x of [-1, 1]) w.put(H, cream, turn(new Profile([[0, 0.045], [0.06, 0.05], [0.14, 0.025], [0.18, 0]]), 8, 2), at(x * 0.1, 1.06, 1.2, 0.35, 0, -x * 0.3));
  // the carved mane: a crest of enamel curls down the neck and a forelock between the ears
  for (let j = 0; j < 9; j++) {
    const t = j / 8, p = Vector3.Lerp(new Vector3(0, 1.05, 1.14), new Vector3(0, 0.36, 0.62), t);
    const r = 0.12 - 0.02 * t;
    w.ball(H, w.team, r, 0, p.y + 0.02, p.z - 0.07, 10);
    w.ball(H, w.team, r * 0.8, (j % 2 ? 1 : -1) * 0.1, p.y - 0.06, p.z - 0.06, 8);
  }
  w.put(H, w.team, tube([new Vector3(0, 1.08, 1.24), new Vector3(0, 1.06, 1.36), new Vector3(0.03, 0.98, 1.42)], (t) => 0.06 - 0.03 * t, 8, 8));

  // ---- the carved tail, streaming back ----
  const tP = [[0, 0.22, -0.86], [0, 0.36, -1.1], [0.04, 0.26, -1.32], [0.08, 0.04, -1.44]];
  w.put(H, w.team, tube(spline(tP, 16).map((p) => new Vector3(p[0], p[1], p[2])), (t) => 0.08 + 0.06 * Math.sin(t * Math.PI) - 0.05 * t, 12));
  for (const [dx, dy] of [[-0.06, 0.06], [0.08, -0.04]]) w.put(H, w.team, tube(spline([[0, 0.3, -1.02], [dx, 0.3 + dy, -1.22], [dx * 1.6, 0.12 + dy, -1.38]], 10).map((p) => new Vector3(p[0], p[1], p[2])), (t) => 0.05 - 0.035 * t, 8));
  w.ball(H, w.brass, 0.08, 0, 0.22, -0.88, 10);

  // ---- the carousel pole: brass, barley-twisted, run up through the withers ----
  const PZ = 0.42, py0 = -0.5, py1 = 2.05;
  const pole = new Profile([[py0, 0.045], [py1, 0.04]]);
  w.put(H, w.brass, turn(pole, 10, 1), at(0, 0, PZ));
  const turns = 9, rxp = 0.045;
  w.put(H, w.team, stroke(pole, Array.from({ length: 40 }, (_, q): Pt => [(q / 39) * turns * Math.PI * 2 * rxp, py0 + 0.15 + (q / 39) * (py1 - py0 - 0.3)]), k(0.03), 0.008, rxp, 160), at(0, 0, PZ));
  w.put(H, w.brass, turn(new Profile([[0, 0.08], [0.04, 0.09], [0.1, 0.06], [0.14, 0]]), 14, 2), at(0, py0 - 0.12, PZ));
  w.put(H, w.brass, turn(new Profile([[0, 0.05], [0.03, 0.08], [0.08, 0.085], [0.14, 0.05], [0.2, 0.02], [0.26, 0]]), 14, 2), at(0, py1 + 0.02, PZ));
  // the roundabout's canopy, a little scalloped enamel tent on top of the pole, ivory-striped
  const cy = py1 - 0.2;
  const tent = new Profile([[0, 0.36], [0.02, 0.38], [0.05, 0.36], [0.16, 0.2], [0.23, 0.07], [0.25, 0]]);
  w.put(H, w.team, turn(tent, 24, 3), at(0, cy, PZ));
  for (let j = 0; j < 8; j++) w.put(H, w.ivory, stroke(tent, [[(j / 8) * Math.PI * 2 * 0.3, 0.04], [(j / 8) * Math.PI * 2 * 0.3, 0.2]], leaf(0.09), 0.008, 0.3, 6), at(0, cy, PZ));
  for (let j = 0; j < 16; j++) { const a = (j / 16) * Math.PI * 2; w.ball(H, j % 2 ? w.brass : w.ivory, 0.04, Math.sin(a) * 0.37, cy - 0.015, PZ + Math.cos(a) * 0.37, 6); }

  // ---- legs: turned columns, brass bands, enamel hooves ----
  for (const g of legs) {
    if (!g.n) continue;
    const L = g.n;
    w.ball(L, cream, 0.18, 0, 0.04, 0, 10);
    const path = g.front
      ? [[0, 0.02, 0], [0, -0.3, 0.02], [0, -0.48, 0.03], [0, -0.75, 0.02], [0, -0.9, 0.04]]
      : [[0, 0.02, 0], [0, -0.28, -0.1], [0, -0.48, -0.2], [0, -0.72, -0.18], [0, -0.9, -0.14]];
    const pts = spline(path, 14).map((p) => new Vector3(p[0], p[1], p[2]));
    w.put(L, cream, tube(pts, (t) => (t < 0.35 ? 0.16 - 0.14 * t : 0.09 - 0.012 * t), 10));
    const knee = new Vector3(path[2][0], path[2][1], path[2][2]);
    w.ball(L, cream, 0.1, knee.x, knee.y, knee.z, 10);
    const hoofP = new Vector3(path[4][0], path[4][1], path[4][2]);
    w.put(L, w.brass, turn(new Profile([[0, 0.07], [0.02, 0.085], [0.05, 0.085], [0.07, 0.07]]), 12, 1), at(hoofP.x, hoofP.y + 0.02, hoofP.z));
    w.put(L, w.team, turn(new Profile([[0, 0.11], [0.03, 0.115], [0.09, 0.09], [0.12, 0.07]]), 14, 2), at(hoofP.x, hoofP.y - 0.12, hoofP.z + 0.02));
    w.put(L, w.walnut, turn(new Profile([[0, 0.11], [0.015, 0.0]]), 14, 1), at(hoofP.x, hoofP.y - 0.135, hoofP.z + 0.02));
  }

  // ---- the rider ----
  const lr = sides(ctx);
  // seat and legs astride, all on the pelvis so they never swing through the horse
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.15], [0.02, 0.19], [0.06, 0.17]]), 16, 2));
  for (const s of lr) {
    const hp = new Vector3(s.sx * 0.18, -0.03, 0.02), kn = new Vector3(s.sx * 0.5, -0.3, 0.2), ft = new Vector3(s.sx * 0.52, -0.72, 0.06);
    w.ball(b.hip, w.walnut, 0.1, hp.x, hp.y, hp.z, 10);
    w.put(b.hip, w.team, tube([hp, Vector3.Lerp(hp, kn, 0.5).add(new Vector3(s.sx * 0.04, 0.02, 0)), kn], (t) => 0.1 - 0.02 * t, 10, 8));
    w.ball(b.hip, w.walnut, 0.08, kn.x, kn.y, kn.z, 10);
    w.put(b.hip, w.maple, tube([kn, ft], (t) => 0.07 - 0.015 * t, 10));
    // a tall walnut boot with a brass spur, toe in the stirrup
    w.put(b.hip, w.walnut, tube([Vector3.Lerp(kn, ft, 0.45), ft], (t) => 0.085 - 0.01 * t, 10));
    w.put(b.hip, w.walnut, turn(new Profile([[0, 0.07], [0.05, 0.075], [0.16, 0.05], [0.2, 0]]), 10, 2), at(ft.x, ft.y - 0.02, ft.z - 0.04, Math.PI / 2));
    w.put(b.hip, w.brass, tube([ft.add(new Vector3(0, 0, -0.06)), ft.add(new Vector3(0, -0.02, -0.16))], k(0.015), 5));
    w.ball(b.hip, w.brass, 0.03, ft.x, ft.y - 0.02, ft.z - 0.17, 6);
  }

  // torso: an enamel doublet under a brass cuirass
  const tun = new Profile([[-0.08, 0.17], [0.0, 0.18], [0.14, 0.19], [0.3, 0.21], [0.42, 0.19], [0.5, 0.12], [0.56, 0.08]], u);
  w.put(b.torso, w.team, turn(tun, 20, 3));
  const cuir = new Profile([[0.04, 0.19], [0.14, 0.205], [0.28, 0.225], [0.38, 0.205], [0.44, 0.15]], u);
  w.put(b.torso, w.brass, patch(cuir, -1.3, 1.3, k(0.05 * u), (a) => (0.42 - 0.04 * Math.abs(a)) * u, 0.012 * u, 18, 4));
  w.put(b.torso, w.ivory, stroke(cuir, [[0, 0.08 * u], [0, 0.38 * u]], k(0.03 * u), 0.03 * u, 0.22 * u, 6));
  w.put(b.torso, w.leather, coat(tun, k(-0.02 * u), k(0.03 * u), 0.015 * u, 20, 1));
  const yoke = new Profile([[-m.shoulderX, 0.045 * u], [0, 0.06 * u], [m.shoulderX, 0.045 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));
  // a short enamel cape off the back
  // (a part of its own, hung from the shoulders: the charge billows it out behind, render/unitLife.ts)
  w.part(b.torso, "sway", new Vector3(0, m.shoulderY, -0.16 * u), { droop: 0, give: 0.07, limit: 0.7 }, () => w.put(b.torso, w.team, patch(new Profile([[m.shoulderY - 0.42 * u, 0.26 * u], [m.shoulderY - 0.1 * u, 0.23 * u], [m.shoulderY + 0.03 * u, 0.15 * u]]), Math.PI - 1.3, Math.PI + 1.3, (a) => m.shoulderY - (0.4 + 0.03 * Math.sin(a * 7)) * u, k(m.shoulderY + 0.02 * u), 0.0, 22, 4)));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.055 * u, 0.047 * u, w.maple, w.walnut, 0.062 * u);
    // brass pauldron with an enamel boss
    w.put(s.sh, w.brass, turn(new Profile([[-0.05, 0.1], [-0.02, 0.11], [0.04, 0.095], [0.08, 0.05], [0.09, 0]], u), 16, 2), at(s.sx * 0.02 * u, 0, 0, 0, 0, -s.sx * 0.35));
    w.ball(s.sh, w.team, 0.035 * u, s.sx * 0.06 * u, 0.06 * u, 0, 8);
    const fa = w.limb(s.el, m.foreArm, 0.05 * u, 0.044 * u, w.maple, w.walnut, 0.052 * u);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.75), k(-m.foreArm * 0.3), 0.012 * u, 14, 3));
    w.fist(s.ha, 0.058 * u, s.sx, w.leather);
  }

  // head: a fierce moustache under an onion-domed crown of a helm
  const hu = u * 1.05;
  const hd = new Profile([[-0.04, 0.05], [0.0, 0.1], [0.07, 0.15], [0.16, 0.16], [0.25, 0.14], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(hd, 20, 3));
  const rx = 0.16 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(hd, F([[x * 0.025, 0.145], [x * 0.06, 0.135], [x * 0.095, 0.15]]), leaf(0.018 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(hd, F([[x * 0.015, 0.17], [x * 0.06, 0.162], [x * 0.11, 0.185]]), leaf(0.026 * hu), e, rx, 8));
    w.put(b.neck, w.walnut, stroke(hd, F([[x * 0.005, 0.085], [x * 0.06, 0.08], [x * 0.12, 0.1], [x * 0.15, 0.135]]), tail(0.045 * hu), e * 2.4, rx, 12));
    w.put(b.neck, w.rouge, blob(hd, x * 0.1 * hu, 0.11 * hu, 0.022 * hu, 0.018 * hu, e * 0.7, rx));
  }
  w.ball(b.neck, w.rouge, 0.026 * hu, 0, 0.115 * hu, hd.r(0.115 * hu) + 0.006 * hu, 8);
  // the helm: an enamel onion dome on a brass crown band, ivory scallops, a brass spire with a little pennant vane
  const dome = new Profile([[0, 0.175], [0.04, 0.19], [0.12, 0.21], [0.2, 0.17], [0.27, 0.09], [0.32, 0.03], [0.34, 0]], hu);
  const dM = at(0, 0.21 * hu, -0.01 * hu, -0.08);
  w.put(b.neck, w.team, turn(dome, 22, 3), dM);
  w.put(b.neck, w.brass, coat(dome, k(0.0), k(0.045 * hu), 0.01 * hu, 22, 1), dM);
  for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; w.ball(b.neck, w.ivory, 0.03 * hu, Math.sin(a) * 0.2 * hu, 0.04 * hu, Math.cos(a) * 0.2 * hu, 6); }
  w.put(b.neck, w.brass, turn(new Profile([[0.33, 0.025], [0.36, 0.04], [0.4, 0.02], [0.52, 0.012], [0.54, 0]], hu), 10, 2), dM);
  w.put(b.neck, w.team, plate([[0, 0], [0.14, -0.02], [0.1, -0.05], [0.14, -0.08], [0, -0.07]].map(([x, y]): Pt => [x * hu, y * hu]), 0.01 * hu, 0.003 * hu), at(0, 0.52 * hu, 0, 0, Math.PI / 2).multiply(dM));
  // cheek guards hanging from the band
  for (const x of [-1, 1]) w.put(b.neck, w.brass, plate([[-0.04, 0], [0.04, 0], [0.035, -0.12], [0, -0.15], [-0.035, -0.12]].map(([px, py]): Pt => [px * hu, py * hu]), 0.012 * hu, 0.004 * hu), at(x * 0.16 * hu, 0.2 * hu, 0.0, 0, x * Math.PI / 2, 0));

  // ---- the lance: barley-sugar twist, couched in the right fist along the game's lance line ----
  // (on the game's own lance node in the fist, which the animator couches level and turns onto the man: the shaft keeps its rest line here and
  // follows the couch, instead of standing wherever the arm points)
  const hand = b.rightHand;
  const node = hand.getChildren().find((n): n is TransformNode => n.name === "lance");
  const RH: TransformNode = node ?? hand;
  // (the node's shaft runs up its own +Y, as this one does: its scaling is taken back out and the grip put back on the fist, which is the node's
  // origin no more than the hand's middle is the old lance's)
  let LM = at(0, 0, 0, 0.94);
  if (node) {
    const rest = Matrix.Compose(node.scaling, Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z), node.position);
    const grip = Vector3.TransformCoordinates(Vector3.Zero(), Matrix.Invert(rest));
    LM = Matrix.Scaling(1 / (node.scaling.x || 1), 1 / (node.scaling.y || 1), 1 / (node.scaling.z || 1)).multiply(Matrix.Translation(grip.x, grip.y, grip.z));
    heldAt(node, grip);
  }
  const back = 0.55, len = 2.7;
  const shaft = new Profile([[-back, 0.0], [-back + 0.02, 0.05], [-0.1, 0.065], [0.3, 0.075], [len * 0.55, 0.05], [len - 0.15, 0.03], [len - 0.12, 0.03]]);
  w.put(RH, w.ivory, turn(shaft, 12, 2), LM);
  const rxl = 0.06;
  for (const ph of [0, Math.PI]) {
    w.put(RH, w.team, stroke(shaft, Array.from({ length: 36 }, (_, q): Pt => { const t = q / 35; return [(ph + t * 11 * Math.PI) * rxl, 0.35 + t * (len - 0.55)]; }), k(0.07), 0.006, rxl, 180), LM);
  }
  // the guard: a brass trumpet bell flaring back over the fist
  const bell = new Profile([[0.06, 0.2], [0.09, 0.19], [0.16, 0.12], [0.26, 0.08], [0.34, 0.075]]);
  w.put(RH, w.brass, turn(bell, 20, 2), LM);
  w.put(RH, w.team, coat(bell, k(0.15), k(0.22), 0.006, 20, 1), LM);
  // two tilting rings already speared
  for (const [y, ox] of [[1.1, 0.05], [1.3, -0.045]]) w.put(RH, w.brass, tube(Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return new Vector3(ox + Math.cos(a) * 0.11, y + Math.cos(a) * 0.03, Math.sin(a) * 0.11); }), k(0.022), 6), LM);
  // the point
  w.put(RH, w.brass, turn(new Profile([[len - 0.14, 0.035], [len - 0.1, 0.06], [len - 0.05, 0.05], [len + 0.25, 0]]), 10, 2), LM);
  w.put(RH, w.leather, coat(shaft, k(-0.12), k(0.06), 0.012, 12, 2), LM);

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.1 }, build };
export default design;
