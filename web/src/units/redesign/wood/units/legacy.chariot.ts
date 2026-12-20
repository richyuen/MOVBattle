import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, grid, facing, spline, ballGeo, roundRect } from "../shop";

// The chariot: the horse express. A toy railway engine that is a horse: the charger's barrel is the boiler, dipped in
// team enamel and hooped in brass, a flared enamel smokestack puffing on its withers, a brass steam dome behind it, a
// brass headlamp glowing on its brow, and a slatted enamel cowcatcher on its chest to fling whatever is on the line. It
// leaps with its forelegs tucked and its hinds kicked out, head down, ears pinned. Behind it rolls the tender: a squared
// enamel coal box heaped with coal on two fat solid driving wheels with brass hubs, railway buffers on its tail, and in
// it the engine driver in a striped cap and goggles, a moustache out to his ears, both fists full of reins.
//
// The rig is a vehicle: `chariot_rig` (rig units are metres, z forward, the horse at z 0.2..2.9, the car round z -1.2)
// carries the old horse and car as separate parts (`chariotHorseLeg` x8 upper/lower, `chariotHorseHoof` x4, the head,
// neck, tail, `chariotSpoke` x12 round the two hubs at x +-0.58, y 0.46, z -1.2), and the driver is a small humanoid
// (`vehicle_operator_*`) under `chariotDriverStand` (scaled 2.3). Measured in the shots and the battle, none of those
// parts moves (only the hidden humanoid-named joints idle); the pieces are still drawn in rig coordinates and hung on
// the part each replaces, so a later gallop or wheel spin on those parts would carry them.

const V = (p: number[]) => new Vector3(p[0], p[1], p[2]);
const curve = (pts: number[][], steps: number) => spline(pts, steps).map(V);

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
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const all = root.getDescendants(false) as TransformNode[];
  const named = (n: string) => all.filter((q) => q.name === n);
  const R = named("chariot_rig")[0] ?? root;
  root.computeWorldMatrix(true);
  for (const n of all) n.computeWorldMatrix(true);
  const rigW = R.getWorldMatrix().clone();
  /** rig coordinates -> the node's own */
  const L = (n: TransformNode) => (n === R ? Matrix.Identity() : rigW.multiply(Matrix.Invert(n.getWorldMatrix())));
  const P = (n: TransformNode | undefined, s: Stain, g: Geo, m: Matrix = Matrix.Identity()) => w.put(n ?? R, s, g, m.multiply(L(n ?? R)));
  const ball = (n: TransformNode | undefined, s: Stain, r: number, p: Vector3, seg = 8) => P(n, s, turn(new Profile([[-r, 0], [0, r], [r, 0]]), seg, 2), at(p.x, p.y, p.z));
  const rigPos = (n: TransformNode) => Vector3.TransformCoordinates(Vector3.Zero(), Matrix.Invert(L(n)));
  const smoke: Stain = { mat: ctx.mat("wood", new Color3(0.93, 0.9, 0.84), { roughness: 0.6, emissive: new Color3(0.12, 0.11, 0.1) }), grain: 0 };

  // ================= the horse: the engine =================
  const HY = 1.24, HZ = 1.06;
  // the barrel is the boiler: enamel from the chest back over the ribs, bare maple haunches, brass hoops
  const hide = new Profile([[-0.95, 0], [-0.88, 0.2], [-0.7, 0.31], [-0.3, 0.34], [0.2, 0.335], [0.55, 0.33], [0.8, 0.29], [0.95, 0.17], [1.02, 0]], 1, 1.1);
  const BM = at(0, HY, HZ, Math.PI / 2 + 0.06, 0, 0, 0.9, 1, 1);
  P(R, w.maple, turn(hide, 20, 2), BM);
  P(R, w.team, coat(hide, (a) => -0.5 + 0.03 * Math.sin(a * 6), k(0.9), 0.012, 24, 4), BM);
  for (const y of [-0.42, 0.05, 0.5]) P(R, w.brass, coat(hide, k(y - 0.035), k(y + 0.035), 0.022, 20, 1), BM);
  // the smokebox door on the chest: a walnut disc with a brass boss
  P(R, w.walnut, turn(new Profile([[0, 0.22], [0.03, 0.23], [0.06, 0.18], [0.08, 0]]), 14, 1), at(0, 0.92, 0).multiply(BM));
  // the smokestack on the withers, flared, puffing; the steam dome behind it
  const SZ = HZ + 0.52, SY = HY + 0.26;
  const stack = new Profile([[0, 0.12], [0.08, 0.1], [0.3, 0.1], [0.5, 0.15], [0.62, 0.2], [0.66, 0.2], [0.7, 0.17]]);
  P(R, w.team, turn(stack, 14, 2), at(0, SY, SZ, -0.08));
  P(R, w.brass, coat(stack, k(0.6), k(0.7), 0.012, 14, 1), at(0, SY, SZ, -0.08));
  P(R, w.brass, coat(stack, k(0.02), k(0.1), 0.012, 14, 1), at(0, SY, SZ, -0.08));
  const puff = Vector3.TransformCoordinates(new Vector3(0, 0.7, 0), at(0, SY, SZ, -0.08));
  for (const [dx, dy, dz, r] of [[0, 0.06, 0, 0.15], [0.04, 0.2, -0.12, 0.13], [-0.03, 0.27, -0.28, 0.1]]) ball(R, smoke, r, puff.add(new Vector3(dx, dy, dz)), 8);
  P(R, w.brass, turn(new Profile([[0, 0.17], [0.08, 0.16], [0.16, 0.1], [0.2, 0.04], [0.21, 0]]), 12, 2), at(0, HY + 0.3, HZ - 0.12));
  // the padded collar (walnut) with brass hames for the reins
  const collarC = new Vector3(0, HY + 0.06, HZ + 0.8);
  const collar = Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return new Vector3(Math.sin(a) * 0.35, collarC.y + Math.cos(a) * 0.37, collarC.z - Math.cos(a) * 0.06); });
  P(R, w.walnut, tube(collar, k(0.065), 7));
  const hames = [-1, 1].map((sx) => new Vector3(sx * 0.21, collarC.y + 0.37, collarC.z - 0.05));
  for (const h of hames) P(R, w.brass, turn(new Profile([[0, 0.035], [0.1, 0.03], [0.13, 0.05], [0.18, 0]]), 8, 2), at(h.x, h.y - 0.03, h.z, 0, 0, -Math.sign(h.x) * 0.3));

  // the cowcatcher: enamel slats raked forward into a prow, brass top and toe bars, braced to the collar
  const cTop = 1.06, cTopZ = HZ + 0.98, cBot = 0.28, half = 0.42;
  const toe = (x: number) => new Vector3(x, cBot, cTopZ + 0.42 + 0.36 * (1 - Math.abs(x) / half));
  const slats = [-1, -0.6, -0.25, 0.25, 0.6, 1].map((f) => f * half);
  for (const x of slats) P(R, w.team, tube([new Vector3(x * 0.92, cTop, cTopZ), toe(x)], k(0.04), 6));
  P(R, w.team, tube([new Vector3(0, cTop + 0.02, cTopZ), toe(0)], k(0.05), 6));
  P(R, w.brass, tube([new Vector3(-half * 0.95, cTop, cTopZ), new Vector3(half * 0.95, cTop, cTopZ)], k(0.04), 6));
  P(R, w.brass, tube([-1, -0.5, 0, 0.5, 1].map((f) => toe(f * half)), k(0.035), 6));
  P(R, w.brass, tube([-1, -0.5, 0, 0.5, 1].map((f) => Vector3.Lerp(new Vector3(f * half * 0.92, cTop, cTopZ), toe(f * half), 0.5)), k(0.028), 6));
  for (const sx of [-1, 1]) P(R, w.brass, tube([new Vector3(sx * half * 0.8, cTop, cTopZ), collar[sx > 0 ? 6 : 10]], k(0.03), 5));

  // the neck, thrust out low, a comb of enamel discs on edge for a mane
  const NK = named("chariotHorseNeck")[0];
  const neckPts = curve([[0, HY + 0.06, HZ + 0.7], [0, HY + 0.26, HZ + 1.05], [0, HY + 0.42, HZ + 1.33]], 8);
  P(NK, w.maple, tube(neckPts, (t) => 0.26 - 0.09 * t, 12));
  for (let j = 0; j < 5; j++) {
    const t = j / 4, p = Vector3.Lerp(new Vector3(0, HY + 0.62, HZ + 1.24), new Vector3(0, HY + 0.4, HZ + 0.82), t);
    const r = 0.13 - 0.03 * t;
    P(NK, w.team, turn(new Profile([[-0.035, r * 0.8], [0, r], [0.035, r * 0.8]]), 14, 1), at(p.x, p.y, p.z, 0, 0, Math.PI / 2));
  }
  // the head, down and driving
  const HD = named("chariotHorseHead")[0];
  const poll = new Vector3(0, HY + 0.52, HZ + 1.3), muzzle = new Vector3(0, HY + 0.02, HZ + 1.84);
  const HM = Matrix.Scaling(0.86, 1, 1).multiply(along(poll, muzzle));
  const head = new Profile([[-0.06, 0], [-0.02, 0.12], [0.1, 0.165], [0.3, 0.135], [0.5, 0.105], [0.6, 0.11], [0.67, 0.08], [0.7, 0]]);
  P(HD, w.maple, turn(head, 16, 2), HM);
  P(HD, w.ivory, coat(head, k(0.56), k(0.7), 0.006, 16, 2), HM);
  // face: a fierce slanted eye each side, flared ink nostrils, a gritted ink mouth line
  for (const x of [-1, 1]) {
    const ea = x * (Math.PI / 2 + 0.25), rx = 0.15;
    P(HD, w.ink, stroke(head, [[ea * rx - x * 0.05, 0.16], [ea * rx, 0.2], [ea * rx + x * 0.04, 0.26]], leaf(0.035), 0.007, rx, 6), HM);
    P(HD, w.ink, stroke(head, [[ea * rx - x * 0.07, 0.25], [ea * rx - x * 0.02, 0.23], [ea * rx + x * 0.05, 0.25]], leaf(0.02), 0.007, rx, 6), HM);
    P(HD, w.ink, blob(head, x * (Math.PI - 0.5) * 0.1, 0.64, 0.025, 0.018, 0.007, 0.1), HM);
  }
  P(HD, w.ink, stroke(head, [[-0.12, 0.6], [0, 0.585], [0.12, 0.6]], leaf(0.02), 0.007, 0.11, 6), HM);
  // an enamel bridle band and a brass headlamp strapped on the brow, lit
  P(HD, w.team, coat(head, k(0.07), k(0.15), 0.01, 16, 1), HM);
  const brow = Vector3.TransformCoordinates(new Vector3(0, 0.16, 0), HM).add(new Vector3(0, 0.15, 0.02));
  const LM = at(0, 0, 0, Math.PI / 2 - 0.25).multiply(Matrix.Translation(brow.x, brow.y, brow.z));
  P(HD, w.brass, turn(new Profile([[-0.12, 0.07], [-0.1, 0.1], [0.06, 0.11], [0.1, 0.13], [0.13, 0.125]]), 14, 1), LM);
  P(HD, w.flame, turn(new Profile([[0.11, 0.115], [0.135, 0.09], [0.145, 0]]), 14, 1), LM);
  P(HD, w.brass, turn(new Profile([[0, 0.03], [0.06, 0.025], [0.08, 0]]), 8, 1), at(0, 0.08, -0.06).multiply(LM));
  // ears pinned flat back
  for (const sx of [-1, 1]) P(HD, w.maple, turn(new Profile([[0, 0.045], [0.07, 0.05], [0.15, 0.025], [0.19, 0]]), 7, 1), along(new Vector3(sx * 0.1, poll.y + 0.04, poll.z - 0.02), new Vector3(sx * 0.22, poll.y + 0.1, poll.z - 0.24)));

  // the tail: a stiff turned spindle streaming straight out behind
  const TL = named("chariotHorseTail")[0];
  const tailPts = curve([[0, HY + 0.18, HZ - 0.92], [0, HY + 0.32, HZ - 1.15], [0, HY + 0.36, HZ - 1.42]], 8);
  P(TL, w.walnut, tube(tailPts, (t) => 0.06 + 0.06 * Math.sin(t * Math.PI), 9));

  // the legs, in a leap: the fores tucked up under the chest behind the cowcatcher, the hinds kicked out behind.
  // Each part is hung on the old part it replaces (upper leg, lower leg, hoof).
  const legs = named("chariotHorseLeg"), hooves = named("chariotHorseHoof");
  const pose: { T: number[]; K: number[]; H: number[]; hind: boolean }[] = [
    { T: [1.12, HZ + 0.62], K: [0.8, HZ + 0.86], H: [0.58, HZ + 0.56], hind: false },
    { T: [1.12, HZ + 0.56], K: [0.72, HZ + 0.76], H: [0.44, HZ + 0.5], hind: false },
    { T: [1.16, HZ - 0.68], K: [0.66, HZ - 0.98], H: [0.3, HZ - 1.36], hind: true },
    { T: [1.16, HZ - 0.6], K: [0.68, HZ - 0.62], H: [0.12, HZ - 0.86], hind: true },
  ];
  for (let i = 0; i < 4; i++) {
    const up = legs[i * 2], lo = legs[i * 2 + 1], hf = hooves[i];
    if (!up || !lo || !hf) continue;
    const sx = Math.sign(rigPos(up).x) || 1, g = pose[i], x = sx * 0.2;
    const T = new Vector3(x, g.T[0], g.T[1]), K = new Vector3(x, g.K[0], g.K[1]), Ho = new Vector3(x, g.H[0], g.H[1]);
    const top = T.add(new Vector3(-sx * 0.04, 0.16, 0));
    // a fat thigh or forearm and a knee ball, then the cannon down to a walnut hoof
    P(up, w.maple, tube([top, T, Vector3.Lerp(T, K, 0.6), K], (t) => (g.hind ? 0.21 : 0.17) * (1 - 0.55 * t), 10));
    ball(up, w.maple, 0.088, K);
    const ax = K.subtract(Ho).normalize(), hTop = Ho.add(ax.scale(0.13));
    P(lo, w.maple, tube([K, Vector3.Lerp(K, hTop, 0.6), hTop], (t) => 0.075 - 0.012 * t, 8));
    ball(lo, w.maple, 0.07, Vector3.Lerp(K, hTop, 0.85), 7);
    P(hf, w.walnut, turn(new Profile([[0, 0.1], [0.03, 0.105], [0.11, 0.075], [0.15, 0.06]]), 10, 1), along(Ho, Ho.add(ax)));
  }

  // ================= the tender =================
  const CZ = -1.22, zF = -0.68, zB = -1.76, hx = 0.5, y0 = 0.5, y1 = 1.22;
  const wallH = y1 - y0, wallY = (y0 + y1) / 2;
  // a squared coal box: enamel walls in walnut frames, a brass number plate, an ivory lining stripe
  P(R, w.team, plate(roundRect(hx * 2, wallH, 0.05, 1), 0.06, 0.02), at(0, wallY, zF));
  P(R, w.team, plate(roundRect(hx * 2, wallH, 0.05, 1), 0.06, 0.02), at(0, wallY, zB));
  for (const sx of [-1, 1]) {
    P(R, w.team, plate(roundRect(zF - zB, wallH, 0.05, 1), 0.06, 0.02), at(sx * hx, wallY, CZ, 0, Math.PI / 2, 0));
    P(R, w.ivory, plate(roundRect(zF - zB - 0.16, 0.05, 0.02, 1), 0.02, 0.008), at(sx * (hx + 0.035), y1 - 0.14, CZ, 0, Math.PI / 2, 0));
    P(R, w.brass, plate(roundRect(0.36, 0.2, 0.08, 2), 0.02, 0.008), at(sx * (hx + 0.035), wallY - 0.06, CZ, 0, Math.PI / 2, 0));
    P(R, w.walnut, plate(roundRect(0.2, 0.06, 0.02, 1), 0.02, 0.006), at(sx * (hx + 0.048), wallY - 0.06, CZ, 0, Math.PI / 2, 0));
  }
  P(R, w.walnut, plate(roundRect(hx * 2, zF - zB, 0.05, 1), 0.06, 0.02), at(0, y0 + 0.02, CZ, Math.PI / 2));
  const rimPts = [new Vector3(-hx, y1, zF), new Vector3(hx, y1, zF), new Vector3(hx, y1, zB), new Vector3(-hx, y1, zB), new Vector3(-hx, y1, zF)];
  for (let j = 0; j < 4; j++) P(R, w.walnut, tube([rimPts[j].add(rimPts[j].subtract(rimPts[j + 1]).normalize().scale(0.04)), rimPts[j + 1].add(rimPts[j + 1].subtract(rimPts[j]).normalize().scale(0.04))], k(0.045), 6));
  for (const [sx, sz] of [[-1, zF], [1, zF], [-1, zB], [1, zB]]) P(R, w.walnut, tube([new Vector3(sx * hx, y0, sz), new Vector3(sx * hx, y1, sz)], k(0.045), 6));
  // the coal, heaped at the back on a bed of it
  P(R, w.ink, plate(roundRect(hx * 2 - 0.02, 0.6, 0.04, 1), 0.05, 0.02), at(0, 1.08, zB + 0.3, Math.PI / 2));
  for (const [x, y, z, r] of [[-0.25, 1.18, -1.6, 0.16], [0.08, 1.24, -1.62, 0.18], [0.3, 1.16, -1.58, 0.14], [-0.08, 1.36, -1.6, 0.14], [0.2, 1.33, -1.52, 0.11], [-0.3, 1.26, -1.46, 0.1]]) {
    P(R, w.ink, turn(new Profile([[-r, 0], [-r * 0.3, r], [r * 0.5, r * 0.9], [r, 0]]), 6, 1), at(x, y, z, x * 3, y * 2, z));
  }
  // railway buffers on its tail
  for (const sx of [-1, 1]) {
    P(R, w.walnut, turn(new Profile([[0, 0.05], [0.12, 0.045]]), 8, 1), at(sx * 0.32, 0.62, zB - 0.02, -Math.PI / 2));
    P(R, w.brass, turn(new Profile([[0.1, 0.03], [0.12, 0.1], [0.15, 0.1], [0.16, 0.06]]), 12, 1), at(sx * 0.32, 0.62, zB - 0.02, -Math.PI / 2));
  }
  // the shafts from the tender to the collar, and the axle
  for (const sx of [-1, 1]) {
    const a = new Vector3(sx * 0.42, 0.9, zF + 0.02), b = new Vector3(sx * 0.42, 1.2, HZ + 0.74);
    P(R, w.walnut, tube([a, Vector3.Lerp(a, b, 0.5).add(new Vector3(0, 0.03, 0)), b], k(0.04), 7));
    ball(R, w.brass, 0.06, b, 7);
    P(R, w.brass, tube([b, collar[sx > 0 ? 3 : 13]], k(0.025), 5));
  }
  P(R, w.walnut, turn(new Profile([[-0.7, 0.05], [0.7, 0.05]]), 8, 1), at(0, 0.46, CZ, 0, 0, Math.PI / 2));

  // the driving wheels: fat solid wheels with an enamel ring, a brass hub and crank pin, each hung on its first spoke
  const spokes = named("chariotSpoke");
  for (const sx of [-1, 1]) {
    const sp = spokes.find((s) => Math.sign(s.position.x) === sx && Math.abs(s.rotation.x) < 0.01) ?? named("chariotWheel").find((s) => Math.sign(s.position.x) === sx);
    // (the game's own spoke, at the axle: turned as the engine rolls, render/unitLife.ts)
    if (sp) sp.metadata = { ...(sp.metadata ?? {}), life: "wheel" };
    const WM = at(sx * 0.68, 0.46, CZ, 0, 0, -sx * Math.PI / 2);
    const disk = new Profile([[-0.08, 0.14], [-0.075, 0.38], [-0.06, 0.45], [0, 0.47], [0.06, 0.45], [0.075, 0.38], [0.08, 0.14]]);
    P(sp, w.maple, turn(disk, 20, 1), WM);
    P(sp, w.maple, turn(new Profile([[0.09, 0.24], [0.105, 0.23]]), 16, 1), WM);
    P(sp, w.walnut, coat(disk, k(-0.055), k(0.055), 0.008, 20, 1), WM);
    P(sp, w.team, turn(new Profile([[0.07, 0.38], [0.095, 0.37]]), 20, 1), WM);
    P(sp, w.brass, turn(new Profile([[0.08, 0.13], [0.12, 0.13], [0.18, 0.08], [0.22, 0]]), 12, 1), WM);
    // the crank pin and a stub of coupling rod
    const pin = Vector3.TransformCoordinates(new Vector3(0.3, 0.1, 0), WM);
    ball(sp, w.brass, 0.06, pin, 8);
    P(sp, w.brass, tube([pin.add(new Vector3(sx * 0.04, 0, 0)), pin.add(new Vector3(sx * 0.04, -0.05, 0.36))], k(0.03), 6));
  }

  // ================= the engine driver =================
  // a small humanoid under the stand, whose units are 2.3 m: everything here is in his joints' own units
  const op = (suffix: string) => all.find((n) => n.name.startsWith("vehicle_operator_") && n.name.endsWith(suffix));
  const oTorso = op("_torso"), oNeck = op("_neck");
  const oLS = op("_lShoulder"), oLE = op("_lElbow"), oLH = op("_lHand"), oRS = op("_rShoulder"), oRE = op("_rElbow"), oRH = op("_rHand");
  if (oTorso && oNeck && oLS && oLE && oLH && oRS && oRE && oRH) {
    // an enamel shirt under ivory-striped leather dungarees, a rouge kerchief
    const coatP = new Profile([[-0.12, 0.085], [-0.04, 0.08], [0.06, 0.07], [0.15, 0.075], [0.19, 0.06], [0.215, 0.03]]);
    w.put(oTorso, w.team, turn(coatP, 16, 2));
    w.put(oTorso, w.leather, coat(coatP, (a) => -0.12, (a) => (Math.cos(a) > 0.55 ? 0.12 : 0.02), 0.004, 20, 2));
    for (const sx of [-1, 1]) w.put(oTorso, w.leather, stroke(coatP, [[sx * 0.035, 0.11], [sx * 0.06, 0.16], [sx * 0.07, 0.2]], k(0.014), 0.005, 0.075, 5));
    for (const y of [-0.06, -0.03, 0.0]) w.put(oTorso, w.ivory, coat(coatP, k(y), k(y + 0.008), 0.006, 16, 1));
    w.put(oTorso, w.rouge, turn(new Profile([[0.19, 0.06], [0.205, 0.062], [0.225, 0.035]]), 12, 1));
    // arms: enamel sleeves rolled to the elbow, maple forearms, leather gauntlets
    for (const [sh, el, ha] of [[oLS, oLE, oLH], [oRS, oRE, oRH]] as const) {
      const ua = Math.abs(el.position.y), fa = Math.abs(ha.position.y);
      w.put(sh, w.team, tube([new Vector3(0, 0.01, 0), new Vector3(0, -ua, 0)], (t) => 0.033 - 0.005 * t, 8));
      w.put(sh, w.team, ballGeo(0.035, 8));
      w.put(el, w.maple, tube([new Vector3(0, 0.01, 0), new Vector3(0, -fa * 0.85, 0)], (t) => 0.024 - 0.004 * t, 8));
      w.put(el, w.maple, ballGeo(0.027, 8));
      w.fist(ha, 0.026, Math.sign(sh.position.x) || 1, w.leather);
    }
    // head: a stiff turned peg with a waxed moustache out to his ears and a smudge of soot
    const head = new Profile([[-0.02, 0.03], [0.0, 0.05], [0.04, 0.07], [0.09, 0.072], [0.13, 0.06], [0.15, 0.04]]);
    w.put(oNeck, w.maple, turn(head, 16, 2));
    const rx = 0.07, e = 0.003;
    for (const x of [-1, 1]) {
      w.put(oNeck, w.ink, stroke(head, [[x * 0.012, 0.09], [x * 0.026, 0.086], [x * 0.04, 0.09]], leaf(0.009), e, rx, 5));
      w.put(oNeck, w.walnut, stroke(head, [[x * 0.002, 0.058], [x * 0.03, 0.062], [x * 0.06, 0.05], [x * 0.085, 0.072], [x * 0.08, 0.088]], tail(0.03), e * 1.6, rx, 10));
      w.put(oNeck, w.rouge, blob(head, x * 0.05, 0.072, 0.012, 0.01, e * 0.7, rx));
    }
    w.put(oNeck, w.rouge, blob(head, 0, 0.074, 0.012, 0.012, e * 1.8, rx));
    w.put(oNeck, w.walnut, blob(head, -0.045, 0.1, 0.014, 0.008, e, rx, 0.3, 3));
    // a striped engineer's cap with a peak, and brass goggles pushed up on it
    const cap = new Profile([[0, 0.078], [0.03, 0.084], [0.06, 0.082], [0.075, 0.06], [0.08, 0]]);
    const capM = at(0, 0.11, -0.005, -0.12);
    w.put(oNeck, w.ivory, turn(cap, 16, 2), capM);
    for (let j = 0; j < 6; j++) { const a0 = (j / 6) * Math.PI * 2; w.put(oNeck, w.team, stroke(cap, [[a0 * 0.08, 0.005], [a0 * 0.08, 0.055], [a0 * 0.08 + 0.006, 0.075]], k(0.022), 0.003, 0.08, 4), capM); }
    w.put(oNeck, w.walnut, plate([[-0.06, 0], [0.06, 0], [0.05, 0.035], [0, 0.045], [-0.05, 0.035]], 0.008, 0.003), at(0, 0.008, 0.07, Math.PI / 2 - 0.25).multiply(capM));
    for (const x of [-1, 1]) w.put(oNeck, w.brass, turn(new Profile([[0, 0.02], [0.012, 0.022], [0.016, 0.015]]), 10, 1), at(x * 0.026, 0.045, 0.072, Math.PI / 2 - 0.3).multiply(capM));
    // reins: one line from each fist out to its hame knob
    for (const [ha, h] of [[oLH, hames[0]], [oRH, hames[1]]] as const) {
      const lh = rigPos(ha);
      const mid = Vector3.Lerp(lh, h, 0.5).add(new Vector3(0, -0.12, 0));
      P(ha, w.leather, tube(curve([[lh.x, lh.y, lh.z], [lh.x * 0.8 + h.x * 0.2, lh.y + 0.04, lh.z + 0.3], [mid.x, mid.y, mid.z], [h.x, h.y + 0.08, h.z - 0.3], [h.x, h.y + 0.04, h.z]], 14), k(0.018), 4));
    }
  }
  w.finish();
}

const design: UnitDesign = { build };
export default design;
