import { Color3, Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, type Geo, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, ballGeo } from "../shop";

// The battering barrow: a great turned salad bowl of a barrow, dipped in team enamel and heaped with a prize pumpkin and
// apples, a carved ram's head with curled ivory horns bolted on its nose over a big spoked cartwheel. Behind it, bent
// double and running flat out, a burly farmhand in an enamel smock and a flat cap, scarf streaming, yelling, shoving
// the whole lot at the enemy line. The ram's head says what it is for.
//
// The machine is a vehicle rig: the humanoid joints sit at one point, so everything is built on `wheelbarrow_rig`
// (scaled about 2.2). Sizes below are in metres from the unit's feet and scaled back into the rig.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Lays something built up +Y from `a` toward `b` */
function along(a: Vector3, b: Vector3, roll = 0): Matrix {
  const d = b.subtract(a).normalize(), up = Vector3.Up();
  const ax = Vector3.Cross(up, d), s = ax.length();
  const q = s < 1e-6 ? (d.y > 0 ? Quaternion.Identity() : Quaternion.RotationAxis(Vector3.Right(), Math.PI)) : Quaternion.RotationAxis(ax.scale(1 / s), Math.atan2(s, Vector3.Dot(up, d)));
  return Matrix.RotationY(roll).multiply(Matrix.Compose(Vector3.One(), q, a));
}

function build(ctx: DesignContext): void {
  if (ctx.crew) return;
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const R = find(root, "wheelbarrow_rig") ?? root;
  const S = R === root ? 1 : R.scaling.x || 1;
  const inv = Matrix.Scaling(1 / S, 1 / S, 1 / S);
  // X: an extra placement for the farmhand, who is built at his own size and scaled up about his feet
  let X = Matrix.Identity();
  const put = (s: Stain, g: Geo, m: Matrix = Matrix.Identity()) => w.put(R, s, g, m.multiply(X).multiply(inv));
  const ball = (s: Stain, r: number, p: Vector3, seg = 7, sx = 1, sy = 1, sz = 1) => put(s, ballGeo(r, seg), at(p.x, p.y, p.z, 0, 0, 0, sx, sy, sz));
  const rod = (s: Stain, a: Vector3, b: Vector3, r0: number, r1 = r0, seg = 10) => {
    const L = Vector3.Distance(a, b);
    const f = new Profile([[0, r0], [L * 0.5, (r0 + r1) * 0.53], [L, r1]]);
    put(s, turn(f, seg, 2), along(a, b));
    return f;
  };
  const pumpkin: Stain = { mat: ctx.mat("wood", new Color3(1, 0.42, 0.05), { roughness: 0.45, emissive: new Color3(0.1, 0.035, 0) }), grain: 0.25 };
  const straw: Stain = { mat: ctx.mat("wood", new Color3(1, 0.82, 0.4), { roughness: 0.7, emissive: new Color3(0.1, 0.08, 0.03) }), grain: 0.45 };
  const green: Stain = { mat: ctx.mat("wood", new Color3(0.42, 0.62, 0.1), { roughness: 0.3, emissive: new Color3(0.03, 0.05, 0) }), grain: 0 };

  // ---- the wheel: a big spoked cartwheel up front, walnut tyre, an enamel ring, brass hub
  const WZ = 1.18, WY = 0.46, WR = 0.44;
  const circle = (r: number, n = 30) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2; return V(0, WY + Math.cos(a) * r, WZ + Math.sin(a) * r); });
  // (a part of its own, turned as the barrow rolls: render/unitLife.ts)
  w.part(R, "wheel", new Vector3(0, WY / S, WZ / S), {}, () => {
  put(w.walnut, tube(circle(WR - 0.045, 24), k(0.06), 7));
  put(w.team, tube(circle(WR - 0.13, 22), k(0.032), 6));
  const spoke = new Profile([[0.08, 0.032], [0.15, 0.04], [0.24, 0.03], [0.32, 0.034], [WR - 0.06, 0.026]]);
  for (let j = 0; j < 6; j++) put(w.maple, turn(spoke, 7, 1), at(0, WY, WZ, (j / 6) * Math.PI * 2 + 0.2));
  const hub = new Profile([[-0.2, 0.05], [-0.15, 0.09], [-0.06, 0.11], [0.06, 0.11], [0.15, 0.09], [0.2, 0.05]]);
  put(w.oak, turn(hub, 10, 2), at(0, WY, WZ, 0, 0, Math.PI / 2));
  for (const y of [-0.13, 0.11]) put(w.brass, coat(hub, k(y), k(y + 0.03), 0.008, 10, 1), at(0, WY, WZ, 0, 0, Math.PI / 2));
  });

  // ---- the tub: a turned bowl stretched long, team enamel outside, ivory lip, brass studs
  const TZ = 0.12, TY = 0.52, TL = 1.32;
  const bowl = new Profile([[0, 0], [0.015, 0.26], [0.08, 0.4], [0.2, 0.5], [0.34, 0.555], [0.44, 0.57], [0.47, 0.56]]);
  const BM = at(0, TY, TZ, 0, 0, 0, 1, 1, TL);
  put(w.maple, turn(bowl, 22, 2), BM);
  put(w.team, coat(bowl, (a) => 0.05 + 0.015 * Math.sin(a * 5 + 1), (a) => 0.39 + 0.012 * Math.sin(a * 7), 0.008, 24, 4), BM);
  put(w.ivory, coat(bowl, k(0.41), k(0.47), 0.008, 24, 1), BM);
  put(w.walnut, coat(bowl, k(0.0), k(0.04), 0.006, 20, 1), BM);
  // chips knocked off the enamel
  put(w.maple, blob(bowl, 0.5, 0.25, 0.06, 0.04, 0.016, 0.5, 0.3, 2), BM);

  // ---- the heap: a prize pumpkin and a pile of apples, mounded over the lip
  const lip = TY + 0.47;
  const mound = new Profile([[0, 0.54], [0.1, 0.48], [0.2, 0.3], [0.25, 0]]);
  put(straw, turn(mound, 14, 2), at(0, lip - 0.01, TZ, 0, 0, 0, 1, 1, TL));
  const pk = new Profile([[-0.24, 0], [-0.22, 0.14], [-0.15, 0.3], [0, 0.36], [0.13, 0.3], [0.2, 0.16], [0.22, 0]]);
  const PM = at(0.04, lip + 0.33, TZ - 0.1, 0.1, 0, -0.12);
  put(pumpkin, turn(pk, 20, 2), PM);
  for (let j = 0; j < 8; j++) put(w.oak, stroke(pk, [[(j / 8) * Math.PI * 2 * 0.36, -0.2], [(j / 8) * Math.PI * 2 * 0.36, 0], [(j / 8) * Math.PI * 2 * 0.36, 0.19]], leaf(0.03), 0.006, 0.36, 6), PM);
  put(w.walnut, tube([V(0, 0.2, 0), V(0, 0.3, 0.02), V(0.04, 0.36, -0.03), V(0.1, 0.36, -0.06)], (t) => 0.045 - 0.02 * t, 8, 8), PM);
  const apples: [number, number, number][] = [
    [0.34, 0.1, 0.45], [-0.32, 0.1, 0.45], [0.4, 0.12, -0.05], [-0.36, 0.2, -0.22], [0.3, 0.2, -0.32], [0.2, 0.26, 0.3],
  ];
  const apple = new Profile([[-0.08, 0], [-0.075, 0.05], [-0.045, 0.085], [0.0, 0.1], [0.045, 0.092], [0.075, 0.06], [0.085, 0.02], [0.075, 0]]);
  apples.forEach(([x, y, z], j) => {
    put(green, turn(apple, 10, 1), at(x, lip + y + 0.06, TZ + z, 0.3 * Math.sin(j * 2.1), j, 0.3 * Math.cos(j * 1.7), 1.5));
    put(w.walnut, tube([V(0, 0.07, 0), V(0.01, 0.12, 0.01)], k(0.012), 4), at(x, lip + y + 0.06, TZ + z, 0.3 * Math.sin(j * 2.1), j, 0.3 * Math.cos(j * 1.7), 1.5));
  });

  // ---- the ram's head on the nose: a carved figurehead, curled ivory horns, an enamel bridle
  const HZ = TZ + 0.57 * TL - 0.12, HY = lip + 0.02, RS = 1.5;
  const skull = new Profile([[0, 0.17], [0.05, 0.2], [0.14, 0.205], [0.25, 0.17], [0.34, 0.13], [0.42, 0.1], [0.46, 0.05], [0.47, 0]]);
  const HM = at(0, 0, 0, Math.PI / 2 + 0.35, 0, 0, RS).multiply(Matrix.Translation(0, HY, HZ));
  put(w.maple, turn(skull, 16, 2), HM);
  put(w.team, coat(skull, (a) => 0.22 + 0.04 * Math.max(0, Math.cos(a)), k(0.33), 0.008, 22, 2), HM);
  put(w.walnut, coat(skull, k(0.0), k(0.05), 0.006, 22, 1), HM);
  // the woolly brow: walnut curls on the crown
  const rxS = 0.2;
  for (const [x, y] of [[0, 0.1], [-0.1, 0.13], [0.1, 0.13]]) put(w.ivory, blob(skull, Math.PI * rxS + x, y, 0.045, 0.04, 0.01, rxS, 0.2, x * 30 + y * 10), HM);
  // angry slit eyes and a frown, nostrils at the tip
  for (const s of [-1, 1]) {
    put(w.ink, stroke(skull, [[Math.PI * rxS + s * 0.17, 0.2], [Math.PI * rxS + s * 0.14, 0.24], [Math.PI * rxS + s * 0.1, 0.27]], leaf(0.028), 0.008, rxS, 8), HM);
    put(w.ink, stroke(skull, [[Math.PI * rxS + s * 0.19, 0.17], [Math.PI * rxS + s * 0.13, 0.2], [Math.PI * rxS + s * 0.07, 0.25]], leaf(0.022), 0.01, rxS, 8), HM);
    put(w.ink, stroke(skull, [[Math.PI * rxS + s * 0.05, 0.43], [Math.PI * rxS + s * 0.035, 0.445]], leaf(0.02), 0.006, rxS, 3), HM);
  }
  // the horns: a fat spiral each side, curling back, down and round to the cheek
  const hornBase = (s: number) => Vector3.TransformCoordinates(V(s * 0.13, 0.12, -0.12), HM);
  for (const s of [-1, 1]) {
    const b0 = hornBase(s);
    const pts: Vector3[] = [];
    for (let j = 0; j <= 14; j++) {
      const t = j / 14, a = t * Math.PI * 1.75, r = 0.17 * RS * (1 - 0.55 * t);
      pts.push(V(b0.x + s * (0.02 + 0.2 * t) * RS, b0.y + 0.02 + Math.sin(a) * r * 0.9 - 0.03 * t, b0.z - 0.05 + (1 - Math.cos(a)) * -r * 0.8 + 0.04 * t));
    }
    put(w.ivory, tube(pts, (t) => (0.075 - 0.05 * t) * RS, 9, 14));
    ball(w.brass, 0.03 * RS, pts[pts.length - 1], 6);
    for (const t of [0.35]) {
      const p = pts[Math.round(t * 14)];
      ball(w.team, (0.074 - 0.05 * t) * RS, p, 9, 1.05, 1.05, 1.05);
    }
  }
  // the bolt plate behind the head
  put(w.brass, turn(new Profile([[0, 0.2], [0.03, 0.21], [0.05, 0.16]]), 18, 1), at(0, HY + 0.03, HZ - 0.05, Math.PI / 2 + 0.35, 0, 0, RS));

  // ---- the frame: two long handles under the bowl, forks down to the wheel, rest legs
  const FS = 1.18;
  const FM = Matrix.Translation(0, 0, 1.75).multiply(Matrix.Scaling(FS, FS, FS)).multiply(Matrix.Translation(0, 0, -1.75));
  const G = (s: number) => V(s * 0.33, 0.98, -1.12);
  const Gf = (s: number) => Vector3.TransformCoordinates(G(s), Matrix.Invert(FM));
  for (const s of [-1, 1]) {
    const path = [V(s * 0.12, WY, WZ), V(s * 0.3, 0.62, 0.62), V(s * 0.38, 0.6, 0.0), V(s * 0.36, 0.74, -0.68), G(s)];
    put(w.oak, tube(path, k(0.04), 8, 14));
    put(w.maple, turn(new Profile([[0, 0.045], [0.04, 0.052], [0.18, 0.046], [0.24, 0.055], [0.27, 0]]), 10, 2), along(G(s).add(V(0, 0.03, 0.12)), G(s).add(V(0, -0.06, -0.14))));
    // a rest leg, kicked up off the ground as he runs
    rod(w.walnut, V(s * 0.37, 0.62, -0.2), V(s * 0.37, 0.16, -0.32), 0.04, 0.03);
    ball(w.walnut, 0.05, V(s * 0.37, 0.15, -0.32), 6);
  }
  put(w.walnut, turn(new Profile([[-0.38, 0.028], [0.38, 0.028]]), 8, 1), at(0, 0.66, -0.5, 0, 0, Math.PI / 2));

  // ---- the farmhand, bent double behind it and running flat out
  X = FM;
  const Pv = V(0, 0.88, -1.98), Sc = V(0, 1.2, -1.5);
  const TM = along(Pv, Sc);
  const TLn = Vector3.Distance(Pv, Sc);
  const smock = new Profile([[-0.14, 0.17], [-0.08, 0.24], [0.08, 0.27], [0.28, 0.26], [TLn - 0.08, 0.22], [TLn + 0.02, 0.15], [TLn + 0.08, 0.08]]);
  put(w.maple, turn(smock, 18, 2), TM);
  put(w.team, coat(smock, (a) => -0.13 + 0.02 * Math.sin(a * 5), (a) => TLn - 0.04 + 0.015 * Math.sin(a * 3), 0.01, 20, 5), TM);
  put(w.ivory, coat(smock, k(TLn - 0.2), k(TLn - 0.17), 0.016, 18, 1), TM);
  put(w.leather, coat(smock, k(0.02), k(0.08), 0.022, 18, 1), TM);
  put(w.brass, plate([[-0.05, -0.04], [0.05, -0.04], [0.05, 0.04], [-0.05, 0.04]], 0.03, 0.01), at(0, 0.05, smock.r(0.05) + 0.03).multiply(TM));
  ball(w.walnut, 0.19, Pv.add(V(0, -0.04, 0)), 10, 1.15, 0.8, 1);

  // legs: the right one striding under him, the left thrown out behind
  const hipR = V(0.14, 0.84, -1.96), hipL = V(-0.14, 0.84, -2.0);
  const legs: [Vector3, Vector3, Vector3, number][] = [
    [hipR, V(0.16, 0.5, -1.66), V(0.16, 0.13, -1.76), 0.15],
    [hipL, V(-0.15, 0.48, -2.26), V(-0.15, 0.2, -2.6), 0.9],
  ];
  for (const [h, kn, an, tip] of legs) {
    ball(w.walnut, 0.1, h, 8);
    const th = rod(w.oak, h, kn, 0.1, 0.075);
    put(w.team, coat(th, k(0.0), k(Vector3.Distance(h, kn) * 0.9), 0.008, 10, 2), along(h, kn));
    ball(w.walnut, 0.078, kn, 8);
    rod(w.maple, kn, an, 0.07, 0.055);
    // a tall walnut boot
    const sh = Vector3.Distance(kn, an);
    put(w.walnut, turn(new Profile([[sh * 0.45, 0.075], [sh * 0.5, 0.082], [sh, 0.07]]), 12, 1), along(an.add(an.subtract(kn).normalize().scale(sh * 0.1)), kn).multiply(Matrix.Identity()));
    const foot = new Profile([[0.0, 1], [0.35, 0.98], [0.75, 0.7], [1, 0]]);
    put(w.walnut, turn(foot, 12, 2), at(0, 0, 0, Math.PI / 2 + tip, 0, 0, 0.09, 0.26, 0.11).multiply(Matrix.Translation(an.x, an.y - 0.05, an.z - 0.06)));
  }

  // arms: straight out to the grips, shirt sleeves rolled, big fists round the handles
  for (const s of [-1, 1]) {
    const sh = Sc.add(V(s * 0.25, -0.03, 0)), g = Gf(s), el = V(s * 0.38, 1.04, -1.38);
    ball(w.walnut, 0.09, sh, 8);
    const ua = rod(w.maple, sh, el, 0.075, 0.065);
    put(w.ivory, coat(ua, k(-0.02), k(Vector3.Distance(sh, el) * 0.75), 0.016, 10, 2), along(sh, el));
    put(w.team, turn(new Profile([[-0.1, 0.105], [-0.02, 0.12], [0.06, 0.09], [0.1, 0]]), 12, 1), along(sh.add(V(0, -0.06, -0.02)), sh.add(V(s * 0.02, 0.1, 0.04))));
    ball(w.walnut, 0.068, el, 8);
    rod(w.maple, el, g.add(V(0, 0.04, -0.06)), 0.065, 0.055);
    ball(w.maple, 0.095, g.add(V(0, 0.01, 0)), 10, 1.15, 1, 1);
  }

  // head: a big round red-cheeked bead, head down, yelling, under a flat cap
  const hu = 1.3;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.1], [0.07, 0.15], [0.15, 0.162], [0.23, 0.145], [0.29, 0.1], [0.32, 0]], hu);
  const neck = Sc.add(V(0, 0.08, 0.05));
  const HdM = at(0, 0, 0, 0.18).multiply(Matrix.Translation(neck.x, neck.y, neck.z));
  ball(w.walnut, 0.1, neck.add(V(0, -0.02, -0.02)), 8);
  put(w.maple, turn(head, 18, 2), HdM);
  const rx = 0.16 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // brows crashing down to a V, eyes squeezed into slits
    put(w.ink, stroke(head, F([[x * 0.02, 0.19], [x * 0.06, 0.2], [x * 0.11, 0.222]]), leaf(0.034 * hu), e, rx, 10), HdM);
    put(w.ink, stroke(head, F([[x * 0.03, 0.168], [x * 0.06, 0.162], [x * 0.09, 0.17]]), leaf(0.018 * hu), e, rx, 8), HdM);
    put(w.rouge, blob(head, x * 0.115 * hu, 0.11 * hu, 0.03 * hu, 0.024 * hu, e * 0.7, rx), HdM);
    // a big walnut moustache blown back
    put(w.walnut, stroke(head, F([[x * 0.005, 0.098], [x * 0.06, 0.1], [x * 0.12, 0.08], [x * 0.17, 0.1]]), tail(0.06 * hu), e * 1.4, rx, 14), HdM);
    // ears
    put(w.maple, turn(new Profile([[0, 0.035], [0.02, 0.04], [0.04, 0]], hu), 10, 1), at(x * 0.155 * hu, 0.13 * hu, -0.01 * hu, 0, 0, -x * Math.PI / 2).multiply(HdM));
  }
  put(w.rouge, blob(head, 0, 0.125 * hu, 0.03 * hu, 0.028 * hu, e * 1.8, rx), HdM);
  // the yell: an open ink mouth, a row of ivory teeth along the top
  put(w.ink, blob(head, 0, 0.055 * hu, 0.055 * hu, 0.038 * hu, e, rx, 0.05, 3), HdM);
  put(w.ivory, blob(head, 0, 0.078 * hu, 0.042 * hu, 0.01 * hu, e * 1.6, rx), HdM);
  // the flat cap: a squashed crown and a stiff brim over the eyes, a brass button
  const cap = new Profile([[0, 0.17], [0.02, 0.18], [0.05, 0.175], [0.08, 0.14], [0.1, 0.07], [0.105, 0]], hu);
  const CM = at(0, 0.22 * hu, -0.01 * hu, -0.12, 0, 0, 1, 1, 1.08).multiply(HdM);
  put(w.oak, turn(cap, 16, 2), CM);
  put(w.team, coat(cap, k(0.0), k(0.025 * hu), 0.006 * hu, 22, 1), CM);
  put(w.oak, plate(Array.from({ length: 11 }, (_, j): Pt => { const a = (j / 10) * Math.PI; return [Math.cos(a) * 0.16 * hu, Math.sin(a) * 0.1 * hu]; }), 0.022 * hu, 0.008 * hu), at(0, 0.01 * hu, 0.13 * hu, Math.PI / 2 - 0.15).multiply(CM));
  ball(w.brass, 0.02 * hu, Vector3.TransformCoordinates(V(0, 0.105 * hu, 0), CM), 6);

  // a long scarf round his neck, its tail streaming out behind
  const nk: Vector3[] = Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return V(Math.sin(a) * 0.17, 0.02 * Math.cos(a), Math.cos(a) * 0.17); });
  const SM = at(0, 0, 0, 0.6).multiply(Matrix.Translation(Sc.x, Sc.y + 0.04, Sc.z - 0.02));
  put(w.team, tube(nk, k(0.05), 6), SM);
  const s0 = Vector3.TransformCoordinates(V(-0.1, 0.0, -0.14), SM);
  put(w.team, tube([s0, s0.add(V(-0.05, 0.08, -0.2)), s0.add(V(-0.02, 0.0, -0.45)), s0.add(V(-0.08, 0.12, -0.7)), s0.add(V(-0.04, 0.06, -0.92))], (t) => 0.05 - 0.01 * t, 8, 18), Matrix.Scaling(1, 1, 1));
  put(w.ivory, tube([s0.add(V(-0.04, 0.06, -0.92)), s0.add(V(-0.045, 0.07, -0.98))], k(0.042), 8));

  // the apple that gets thrown: built on the game's own apple node, so the missile is a copy of this wooden apple (a grey stone flew without
  // it). The node is in the hidden Apple Thrower's raised fist, a metre over the heap, where an apple would hang in the air: the held one is
  // never drawn (thrownOnly, set below), only its copy in flight.
  const fist = find(root, "crewApple");
  if (fist) {
    fist.computeWorldMatrix(true); root.computeWorldMatrix(true);
    const g = (root.absoluteScaling.y || 1) / (fist.absoluteScaling.y || 1);
    const G = Matrix.Scaling(g * 1.5, g * 1.5, g * 1.5);
    w.put(fist, green, turn(apple, 10, 1), Matrix.Translation(0, -0.03, 0).multiply(G));
    w.put(fist, w.walnut, tube([V(0, 0.04, 0), V(0.01, 0.09, 0.01)], k(0.012), 4), G);
  }

  // the game's impact point goes on the ram's nose
  const impact = find(root, "wheelbarrow_impact_socket");
  if (impact && impact.parent === R) { const n = Vector3.TransformCoordinates(V(0, 0.47, 0), HM); impact.position.set(n.x / S, n.y / S, n.z / S); }

  w.finish();
  if (fist) for (const held of fist.getChildMeshes(true)) if (held.name === "wood") { held.layerMask = 0; held.metadata = { ...(held.metadata ?? {}), thrownOnly: true }; }
}

const design: UnitDesign = { build };
export default design;
