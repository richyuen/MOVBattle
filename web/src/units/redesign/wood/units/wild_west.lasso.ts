import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, grid, facing, spline, ballGeo } from "../shop";

// The lasso rider: a cotton-reel cowboy. His whole body is a wooden thread spool, two fat oak flanges with a barrel
// between them wound round and round with team-coloured cord, so he can pay out a loop and reel whoever he catches back
// in. The same cord runs up out of his right fist to a wide loop spun over his huge oak ten-gallon hat. He sits a
// galloping pinto mustang: honey maple splashed with big team-enamel patches and a team kerchief, neck stretched out
// flat, ears pinned back, a walnut mane and tail streaming behind, its legs flung out fore and aft. A stalk of straw in
// his grin, team chaps with an ivory fringe; the left fist holds a bight of rein.
//
// The rig: `horseFrame` hangs 0.5 under the rider's hip (ground 1.15 under it); the four legs swing on the `hwedge`
// nodes (pivot at the frame's origin, the leg tops at x 0.18, y -0.57, z +-0.45 under them).

const find = (root: TransformNode, name: string): TransformNode[] =>
  (root.getDescendants(false) as TransformNode[]).filter((n) => n.name === name);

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

const V = (p: number[]) => new Vector3(p[0], p[1], p[2]);
const curve = (pts: number[][], steps: number) => spline(pts, steps).map(V);
const hoop = (c: Vector3, r: number, n: number, tilt = 0): Vector3[] =>
  Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2; return new Vector3(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * tilt, c.z + Math.sin(a) * r); });

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx), b = ctx.body, root = b.root, u = w.u, m = ctx.m;
  const H = find(root, "horseFrame")[0] ?? b.hip;

  // ---- the mustang: a turned barrel along the spine, low and long ----
  const hide = new Profile([[-0.9, 0], [-0.84, 0.22], [-0.66, 0.36], [-0.3, 0.4], [0.15, 0.39], [0.55, 0.38], [0.8, 0.32], [0.94, 0.18], [0.98, 0]]);
  const BM = at(0, 0, 0, Math.PI / 2, 0, 0, 0.9, 1, 1);
  w.put(H, w.maple, turn(hide, 26, 3), BM);
  // pinto patches: big enamel splashes over the flanks and rump (a = PI is the top, +PI/2 the right side)
  for (const [a, y, sw, sh, sd] of [
    [1.6, 0.42, 0.75, 0.36, 1], [-1.65, 0.45, 0.7, 0.36, 2], [1.85, -0.48, 0.75, 0.3, 3], [-1.95, -0.45, 0.7, 0.3, 4],
    [0.95, -0.05, 0.5, 0.26, 5], [-1.0, -0.12, 0.5, 0.26, 6], [Math.PI, -0.7, 0.8, 0.16, 7], [Math.PI, 0.7, 0.7, 0.14, 8],
  ] as const) {
    w.put(H, w.team, blob(hide, a, y, sw, sh, 0.008, 1, 0.22, sd), BM);
  }
  // the saddle blanket: a team cloth over the back under the saddle, two ivory stripes across it
  w.put(H, w.team, patch(hide, Math.PI - 1.3, Math.PI + 1.3, (a) => -0.3 - 0.02 * Math.sin(a * 8), (a) => 0.22 + 0.02 * Math.sin(a * 8), 0.014, 26, 5), BM);
  w.put(H, w.ivory, patch(hide, Math.PI - 1.3, Math.PI + 1.3, k(-0.24), k(-0.19), 0.02, 26, 1), BM);
  w.put(H, w.ivory, patch(hide, Math.PI - 1.3, Math.PI + 1.3, k(0.14), k(0.19), 0.02, 26, 1), BM);
  // the girth
  const girth = hoop(new Vector3(0, 0, 0.02), 0.385, 24).map((p) => new Vector3(p.x * 0.92, p.z, 0.02));
  w.put(H, w.leather, tube(girth, k(0.028), 6));

  // the saddle: a walnut seat, a high cantle and a tall saddle horn with the reins looped on it
  w.put(H, w.walnut, turn(new Profile([[0, 0.2], [0.04, 0.22], [0.08, 0.18], [0.1, 0]]), 16, 2), at(0, 0.33, -0.02, 0, 0, 0, 1.15, 1, 1.4));
  w.put(H, w.walnut, plate([[-0.19, 0], [0.19, 0], [0.2, 0.1], [0.1, 0.18], [-0.1, 0.18], [-0.2, 0.1]], 0.06, 0.02, (x) => -x * x * 1.2), at(0, 0.38, -0.3, -0.3));
  const horn = new Vector3(0, 0.58, 0.28);
  w.put(H, w.walnut, tube([new Vector3(0, 0.36, 0.22), new Vector3(0, 0.5, 0.26), horn], (t) => 0.05 - 0.015 * t, 8));
  w.ball(H, w.brass, 0.06, horn.x, horn.y + 0.02, horn.z, 10);
  // stirrups
  for (const sx of [-1, 1]) {
    w.put(H, w.leather, tube([new Vector3(sx * 0.33, 0.28, 0.0), new Vector3(sx * 0.44, 0.0, 0.03), new Vector3(sx * 0.47, -0.18, 0.06)], k(0.02), 4, 6));
    w.put(H, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return new Vector3(sx * 0.47, -0.24 + Math.cos(a) * 0.06, 0.06 + Math.sin(a) * 0.07); }), k(0.016), 5));
  }

  // ---- the neck stretched out flat and the head thrust forward ----
  const nP = curve([[0, 0.05, 0.7], [0, 0.3, 0.95], [0, 0.5, 1.15], [0, 0.62, 1.3]], 14);
  w.put(H, w.maple, tube(nP, (t) => 0.27 - 0.1 * t, 14));
  // the horse wears a kerchief too: a team band round the neck, its point hanging at the throat
  const kn0 = nP[6], kn1 = nP[9];
  w.put(H, w.team, tube([kn0, Vector3.Lerp(kn0, kn1, 0.5), kn1], k(0.245), 16));
  w.put(H, w.team, plate([[-0.2, 0], [0.2, 0], [0, -0.26]], 0.03, 0.01), at(0, kn0.y - 0.16, kn0.z + 0.16, -0.75));
  // a pinto splash on the chest
  for (const [a, y, sw, sh, sd] of [[0.55, 0.72, 0.45, 0.2, 9], [-0.6, 0.6, 0.4, 0.2, 10]] as const) w.put(H, w.team, blob(hide, a, y, sw, sh, 0.008, 1, 0.22, sd), BM);
  const poll = new Vector3(0, 0.72, 1.32), muz = new Vector3(0, 0.42, 1.82);
  const HM = Matrix.Scaling(0.9, 1.15, 1.15).multiply(along(poll, muz));
  const head = new Profile([[-0.06, 0], [-0.02, 0.12], [0.08, 0.15], [0.22, 0.13], [0.38, 0.1], [0.5, 0.11], [0.56, 0.085], [0.6, 0]]);
  w.put(H, w.maple, turn(head, 20, 3), HM);
  // an ivory blaze down the face
  w.put(H, w.ivory, stroke(head, [[Math.PI * 0.15, 0.04], [Math.PI * 0.15, 0.3], [Math.PI * 0.15, 0.52]], (t) => 0.05 + 0.04 * t, 0.006, 0.15, 8), HM);
  // fierce slit eyes, flared nostrils, an open mouth
  for (const x of [-1, 1]) {
    const ea = x * 1.2;
    w.put(H, w.ink, stroke(head, [[ea * 0.15 - x * 0.05, 0.1], [ea * 0.15, 0.085], [ea * 0.15 + x * 0.015, 0.12]], leaf(0.03), 0.006, 0.15, 8), HM);
    w.put(H, w.ink, blob(head, x * 0.06, 0.54, 0.025, 0.018, 0.006, 0.1), HM);
  }
  w.put(H, w.ink, blob(head, Math.PI * 0.11, 0.5, 0.07, 0.025, 0.006, 0.11, 0.1, 3), HM);
  // the bridle: a team nose band and brow band, brass bit rings
  w.put(H, w.team, coat(head, k(0.36), k(0.42), 0.01, 20, 1), HM);
  w.put(H, w.team, coat(head, k(0.04), k(0.08), 0.012, 20, 1), HM);
  const bits = [-1, 1].map((x) => Vector3.TransformCoordinates(new Vector3(x * 0.115, 0.44, 0.02), HM));
  for (const p of bits) w.ball(H, w.brass, 0.035, p.x, p.y, p.z, 8);
  // the reins: from the bit rings back along the neck to the saddle horn
  for (const p of bits) w.put(H, w.leather, tube([p, new Vector3(p.x * 1.6, 0.52, 1.15), new Vector3(p.x * 0.8, 0.68, 0.7), horn.add(new Vector3(0, -0.03, 0.03))], k(0.018), 4, 16));
  // ears pinned back
  for (const x of [-1, 1]) w.put(H, w.maple, turn(new Profile([[0, 0.045], [0.06, 0.05], [0.14, 0.025], [0.18, 0]]), 8, 2), at(x * 0.1, 0.8, 1.26, -1.1, 0, -x * 0.25));
  // the mane: walnut flames streaming back off the crest
  for (let j = 0; j < 7; j++) {
    const t = j / 6, p = Vector3.Lerp(new Vector3(0, 0.84, 1.24), new Vector3(0, 0.28, 0.66), t);
    const len = 0.32 - 0.1 * t;
    w.put(H, w.walnut, tube([p.add(new Vector3(0, -0.06, 0.04)), p.add(new Vector3((j % 2 ? 0.05 : -0.05), 0.08, -len * 0.5)), p.add(new Vector3((j % 2 ? 0.1 : -0.1), 0.06, -len))], (q) => 0.07 * (1 - q * 0.85), 7, 6));
  }

  // ---- the tail: a walnut plume streaming back in the wind ----
  w.ball(H, w.walnut, 0.1, 0, 0.2, -0.84, 10);
  // (a part of its own, lifted by the horse's speed and sprung: render/unitLife.ts)
  w.part(H, "sway", new Vector3(0, 0.2, -0.84), { droop: 0.5, give: 0.09 }, () => {
  w.put(H, w.walnut, tube(curve([[0, 0.2, -0.84], [0, 0.42, -1.02], [0, 0.5, -1.3], [0, 0.38, -1.58], [0, 0.16, -1.72]], 20), (t) => 0.08 + 0.05 * Math.sin(t * Math.PI) - 0.06 * t, 12));
  for (const dx of [-1, 1]) w.put(H, w.walnut, tube(curve([[0, 0.42, -1.04], [dx * 0.07, 0.52, -1.3], [dx * 0.09, 0.44, -1.55], [dx * 0.08, 0.26, -1.7]], 14), (t) => 0.07 - 0.055 * t, 8));
  });

  // ---- legs: flung out in a gallop, each on its own swinging wedge ----
  const wedges = find(H, "hwedge");
  for (const wd of wedges) {
    const kid = wd.getChildTransformNodes(true)[0];
    if (!kid) continue;
    const sx = Math.sign(kid.position.x) || 1, front = kid.name === "hforearm", z0 = front ? 0.5 : -0.48;
    const lead = sx < 0; // the left pair reaches, the right pair tucks
    const top = new Vector3(sx * 0.2, -0.12, z0);
    let path: number[][];
    if (front) path = lead
      ? [[0, -0.12, 0], [0, -0.42, 0.14], [0, -0.58, 0.32], [0, -0.74, 0.5], [0, -0.86, 0.62]]
      : [[0, -0.12, 0], [0, -0.4, 0.06], [0, -0.6, 0.12], [0, -0.7, -0.06], [0, -0.74, -0.24]];
    else path = lead
      ? [[0, -0.12, 0], [0, -0.42, -0.08], [0, -0.6, -0.18], [0, -0.8, -0.42], [0, -0.92, -0.6]]
      : [[0, -0.12, 0], [0, -0.42, 0.02], [0, -0.62, -0.1], [0, -0.86, 0.04], [0, -1.02, 0.12]];
    const P = path.map((p) => new Vector3(top.x, p[1], z0 + p[2]));
    w.ball(wd, w.maple, 0.2, top.x, -0.05, top.z, 10);
    w.put(wd, w.maple, tube(curve(P.map((v) => [v.x, v.y, v.z]), 14), (t) => (t < 0.35 ? 0.17 - 0.16 * t : 0.09 - 0.015 * t), 10));
    w.ball(wd, w.walnut, 0.085, P[2].x, P[2].y, P[2].z, 10);
    // team socks and a walnut hoof with a brass shoe, set square to the last bone
    const hf = P[4], dir = hf.subtract(P[3]).normalize();
    const HF = along(hf.subtract(dir.scale(0.12)), hf.add(dir.scale(0.06)));
    w.put(wd, w.team, turn(new Profile([[0, 0.075], [0.06, 0.09], [0.12, 0.085]]), 12, 1), HF);
    w.put(wd, w.walnut, turn(new Profile([[0.12, 0.09], [0.16, 0.11], [0.2, 0.1]]), 12, 1), HF);
    w.put(wd, w.brass, turn(new Profile([[0.2, 0.1], [0.22, 0.095], [0.23, 0]]), 12, 1), HF);
  }

  // ---- the rider: legs astride, all on the pelvis ----
  const lr = sides(ctx);
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.15], [0.02, 0.18], [0.06, 0.16]]), 16, 2));
  for (const s of lr) {
    const hp = new Vector3(s.sx * 0.16, -0.04, 0.02), kn = new Vector3(s.sx * 0.46, -0.26, 0.2), ft = new Vector3(s.sx * 0.47, -0.62, 0.06);
    w.ball(b.hip, w.walnut, 0.09, hp.x, hp.y, hp.z, 10);
    // team chaps with an ivory fringe down the outside
    w.put(b.hip, w.team, tube([hp, Vector3.Lerp(hp, kn, 0.5).add(new Vector3(s.sx * 0.04, 0.02, 0)), kn], (t) => 0.1 - 0.015 * t, 10, 8));
    w.put(b.hip, w.team, tube([kn, Vector3.Lerp(kn, ft, 0.55)], (t) => 0.085 - 0.01 * t, 10));
    for (let j = 0; j < 6; j++) {
      const t = j / 5, p = Vector3.Lerp(hp, kn, t).add(new Vector3(s.sx * 0.09, 0, 0));
      w.put(b.hip, w.ivory, tube([p, p.add(new Vector3(s.sx * 0.06, -0.06, 0))], (q) => 0.018 - 0.01 * q, 4));
    }
    w.ball(b.hip, w.walnut, 0.08, kn.x, kn.y, kn.z, 10);
    w.put(b.hip, w.walnut, tube([Vector3.Lerp(kn, ft, 0.5), ft], (t) => 0.075 - 0.008 * t, 10));
    w.put(b.hip, w.walnut, turn(new Profile([[0, 0.065], [0.05, 0.07], [0.16, 0.045], [0.22, 0]]), 10, 2), at(ft.x, ft.y - 0.02, ft.z - 0.04, Math.PI / 2));
    w.put(b.hip, w.brass, tube([ft.add(new Vector3(0, 0, -0.06)), ft.add(new Vector3(0, -0.02, -0.15))], k(0.014), 5));
    const rowel: Pt[] = Array.from({ length: 12 }, (_, j): Pt => { const a = (j / 12) * Math.PI * 2, r = j % 2 ? 0.014 : 0.045; return [Math.cos(a) * r, Math.sin(a) * r]; });
    w.put(b.hip, w.brass, plate(rowel, 0.01, 0.004), at(ft.x, ft.y - 0.02, ft.z - 0.17, 0, Math.PI / 2));
  }

  // ---- the spool body: two fat enamel flanges and a barrel wound with rope ----
  const top = m.shoulderY;
  const flange = new Profile([[0, 0.24], [0.02, 0.29], [0.08, 0.29], [0.1, 0.24]]);
  w.put(b.torso, w.oak, turn(flange, 24, 2), at(0, -0.08, 0));
  w.put(b.torso, w.oak, turn(flange, 24, 2), at(0, top - 0.06, 0));
  for (const y of [-0.08 + 0.045, top - 0.06 + 0.045]) w.put(b.torso, w.brass, turn(new Profile([[-0.014, 0.29], [0, 0.302], [0.014, 0.29]]), 24, 1), at(0, y + 0.005, 0));
  const barrel = new Profile([[0.0, 0.13], [top - 0.05, 0.13]]);
  w.put(b.torso, w.maple, turn(barrel, 16, 1));
  // the rope wound round and round
  const turns = 9, y0 = 0.035, y1 = top - 0.085;
  const helix = Array.from({ length: turns * 14 + 1 }, (_, j) => { const a = (j / 14) * Math.PI * 2, y = y0 + (y1 - y0) * (j / (turns * 14)); return new Vector3(Math.sin(a) * 0.162, y, Math.cos(a) * 0.162); });
  w.put(b.torso, w.team, tube(helix, k(0.026), 6));
  // the rope's loose end tucked down the front
  w.put(b.torso, w.team, tube([new Vector3(0.06, y1, 0.17), new Vector3(0.1, y1 - 0.1, 0.2), new Vector3(0.08, y0 + 0.06, 0.21)], k(0.022), 6, 8));
  // the axle peg up through the top flange into the head
  w.put(b.torso, w.walnut, turn(new Profile([[top, 0.07], [top + 0.04, 0.075], [m.torso + 0.02, 0.06]]), 12, 1));
  const yoke = new Profile([[-m.shoulderX, 0.04], [0, 0.05], [m.shoulderX, 0.04]]);
  w.put(b.torso, w.walnut, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- arms: maple, ivory cuffs, leather gloves ----
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.05, 0.043, w.maple, w.walnut, 0.06);
    const fa = w.limb(s.el, m.foreArm, 0.045, 0.04, w.maple, w.walnut, 0.05);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.82), k(-m.foreArm * 0.62), 0.014, 12, 2));
    w.fist(s.ha, 0.058, s.sx, w.leather);
  }

  // ---- the lasso: thread off his own reel, a cord up out of the right fist to a wide loop spun flat over his hat ----
  // built in hand space on the game's lasso node in that hand when there is one (in case the game hides it on a throw)
  const RH = b.rightHand, rs = lr[1].sx;
  const coil = find(root, "lassoCoil").find((n) => n.parent?.parent === RH);
  let LN: TransformNode = RH, LMx = Matrix.Identity();
  if (coil && coil.parent) {
    const wn = coil.parent as TransformNode;
    LN = coil;
    LMx = Matrix.Invert(Matrix.Compose(wn.scaling, wn.rotationQuaternion ?? Quaternion.FromEulerVector(wn.rotation), wn.position));
  }
  // in the riding pose the fist is held up with its +Y to the sky: the loop spins flat over the hat, about +Y
  const up = new Vector3(0, 1, 0), e1 = new Vector3(1, 0, 0), e2 = new Vector3(0, 0, 1);
  const C = new Vector3(-rs * 0.36, 1.14, 0.0), R = 0.56;
  const ring = (t: number, r: number) => { const a = t * Math.PI * 2; return C.add(e1.scale(Math.cos(a) * r)).add(e2.scale(Math.sin(a) * r)); };
  // the honda sits on the side of the loop nearest the fist
  let best = 0, bd = Infinity;
  for (let q = 0; q < 36; q++) { const d = ring(q / 36, R).length(); if (d < bd) { bd = d; best = q / 36; } }
  const honda = ring(best, R);
  w.put(LN, w.team, tube([new Vector3(0, -0.06, 0), new Vector3(0, 0.08, 0), honda.scale(0.55).add(new Vector3(rs * 0.04, 0, 0)), honda], k(0.026), 6, 10), LMx);
  const loop = Array.from({ length: 37 }, (_, j) => { const t = j / 36; return ring(best + t, R * (1 - 0.05 * t)).add(up.scale(0.05 * Math.sin(t * Math.PI * 2))); });
  w.put(LN, w.team, tube(loop, k(0.03), 6), LMx);
  w.put(LN, w.brass, ballGeo(0.05, 8), at(honda.x, honda.y, honda.z).multiply(LMx));
  // the left fist holds the reins: two leather tails out of it, sagging over to the saddle horn they are tied to
  // (in the riding pose the horn sits about (0.22, -0.1, 0.14) from the fist, toward its +X)
  const LH = b.leftHand, toHorn = new Vector3(-lr[0].sx * 0.22, -0.1, 0.14);
  for (const dz of [-0.025, 0.025]) {
    w.put(LH, w.leather, tube([new Vector3(lr[0].sx * 0.05, 0.0, dz), new Vector3(0, -0.01, dz), toHorn.scale(0.5).add(new Vector3(0, -0.08, dz)), toHorn.add(new Vector3(0, 0, dz * 0.5))], k(0.018), 4, 10));
  }

  // ---- the head: a peg knob, a big grin with a straw stalk, under a huge ten-gallon hat ----
  const hu = u * 0.85;
  const hd = new Profile([[-0.04, 0.05], [0.0, 0.09], [0.06, 0.13], [0.14, 0.14], [0.22, 0.12], [0.28, 0]], hu);
  w.put(b.neck, w.maple, turn(hd, 22, 3));
  const rx = 0.14 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(hd, F([[x * 0.02, 0.15], [x * 0.055, 0.158], [x * 0.09, 0.15]]), leaf(0.016 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(hd, x * 0.085 * hu, 0.11 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(hd, F([[-0.07, 0.1], [-0.03, 0.08], [0.03, 0.08], [0.07, 0.1]]), leaf(0.016 * hu), e, rx, 10));
  // the straw stalk
  const sp = new Vector3(0.04 * hu, 0.085 * hu, hd.r(0.085 * hu) - 0.005);
  w.put(b.neck, w.ivory, tube([sp, sp.add(new Vector3(0.12 * hu, -0.03 * hu, 0.08 * hu))], k(0.008 * hu), 4));
  // a team neckerchief knotted at the throat
  w.put(b.neck, w.team, coat(hd, k(-0.04 * hu), k(0.03 * hu), e * 1.5, 22, 2));
  w.put(b.neck, w.team, plate([[-0.07, 0], [0.07, 0], [0, -0.12]].map(([x, y]): Pt => [x * hu, y * hu]), 0.02 * hu, 0.006 * hu), at(0, -0.02 * hu, 0.13 * hu, -0.2));
  // the hat: a tall pinched oak crown and a wide brim rolled up at the sides
  const hatM = at(0, 0.22 * hu, -0.03 * hu, -0.32);
  const brimPts: Pt[] = Array.from({ length: 32 }, (_, j): Pt => { const a = (j / 32) * Math.PI * 2; return [Math.cos(a) * 0.42 * hu, Math.sin(a) * 0.36 * hu]; });
  w.put(b.neck, w.oak, plate(brimPts, 0.028 * hu, 0.012 * hu, (x) => -(x * x * x * x) / (0.25 * hu * hu * hu)), at(0, 0, 0, Math.PI / 2).multiply(hatM));
  const crown = new Profile([[0.0, 0.18], [0.05, 0.178], [0.16, 0.16], [0.24, 0.13], [0.27, 0.0]], hu);
  const CM = Matrix.Scaling(0.92, 1, 1.05).multiply(hatM);
  w.put(b.neck, w.oak, turn(crown, 22, 3), CM);
  w.put(b.neck, w.walnut, tube([new Vector3(0, 0.27 * hu, -0.12 * hu), new Vector3(0, 0.245 * hu, 0), new Vector3(0, 0.26 * hu, 0.12 * hu)], k(0.018 * hu), 6, 6), CM);
  w.put(b.neck, w.team, coat(crown, k(0.015 * hu), k(0.06 * hu), 0.006 * hu, 22, 1), CM);
  w.ball(b.neck, w.brass, 0.025 * hu, 0, 0.04 * hu, 0.185 * hu, 8);

  w.finish();
}

const design: UnitDesign = { build };
export default design;
