import { Color3, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, turn, coat, tube, line, plate, spline, grid, facing, at, Workshop, k, leaf, tail, roundRect } from "../shop";

// The witch's pumpkin coach: a great carved jack-o'-lantern dipped in enamel and set on four cartwheels, its face grinning
// and lit from inside. Two candlesticks stand on its shoulders, candles guttering, and carry the axle of the throwing arm:
// a witch's broomstick, straw bristles forward for the weight, a little enamelled cauldron lashed to the handle end with a
// pumpkin in it, fuse lit. At the coach's flank a small witch in a tall hat winds the winch crank with both fists.
//
// A vehicle rig: the humanoid joints sit at one point and wobble, so nothing hangs on them. `catapult_rig` (the still
// chassis, scale 1.4) carries the coach and the witch; `catapult_arm_pivot` (swinging about X, about -0.35 at rest and +0.5
// when it lets go) carries the broom. Sizes are in the chassis' own units, ground at y 0, +Z the front.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

/** A ribbed gourd: the profile's radius pinched in `ribs` grooves round it */
function gourd(f: Profile, ribs: number, depth: number) {
  const rib = (a: number) => 1 - depth * (0.5 - 0.5 * Math.cos(ribs * a));
  const pt = (a: number, y: number, off: number) => { const r = (f.r(y) + off) * rib(a); return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r); };
  /** a skin between two edges that wander round it (the whole gourd when lo/hi are its ends) */
  const skin = (lo: (a: number) => number, hi: (a: number) => number, off: number, seg = 40, n = 12): Geo => {
    const rows: Vector3[][] = [];
    for (let s = -1; s <= n + 1; s++) {
      const t = Math.min(1, Math.max(0, s / n)), o = s < 0 || s > n ? -off * 0.5 : off;
      rows.push(Array.from({ length: seg }, (_, j) => { const a = (j / seg) * Math.PI * 2; return pt(a, lo(a) + (hi(a) - lo(a)) * t, o); }));
    }
    return facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
  };
  /** an inlaid stroke: x runs round the gourd (radians times rx), y up it */
  const stroke = (pts: Pt[], width: (t: number) => number, off: number, rx: number, steps = 14): Geo => {
    const mid = spline(pts, steps);
    const rows = mid.map((c, j) => {
      const a = mid[Math.max(0, j - 1)], b = mid[Math.min(steps, j + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = width(j / steps) / 2;
      return [-1, -0.33, 0.33, 1].map((s) => pt((c[0] - (dy / l) * w * s) / rx, c[1] + (dx / l) * w * s, off));
    });
    return facing(grid(rows, false), (x, _y, z) => [x, 0, z]);
  };
  /** an inlaid patch cut to an outline (in the same x/y) */
  const patch = (outline: Pt[], off: number, rx: number): Geo => {
    const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length, cy = outline.reduce((s, p) => s + p[1], 0) / outline.length;
    const rows = [0, 0.5, 1].map((f) => outline.map(([x, y]) => pt((cx + (x - cx) * f) / rx, cy + (y - cy) * f, off)));
    return facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
  };
  return { skin, stroke, patch, pt };
}

function build(ctx: DesignContext): void {
  if (ctx.crew) return;
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const R = find(root, "catapult_rig") ?? root;
  const A = find(root, "catapult_arm_pivot") ?? R;
  const AY = A === R ? 1.62 : A.position.y;
  const straw: Stain = { mat: ctx.mat("wood", new Color3(1, 0.78, 0.36), { roughness: 0.6, emissive: new Color3(0.08, 0.06, 0.02) }), grain: 0.5 };
  const orange: Stain = { mat: ctx.mat("wood", new Color3(1, 0.36, 0.04), { roughness: 0.3, emissive: new Color3(0.12, 0.04, 0) }), grain: 0.15 };

  // ---- the carriage: a walnut bed on two axles and four turned cartwheels
  const WY = 0.24, WR = 0.24;
  for (const z of [-0.42, 0.42]) {
    w.put(R, w.walnut, turn(new Profile([[-0.66, 0.04], [0.66, 0.04]]), 10, 1), at(0, WY, z, 0, 0, Math.PI / 2));
    for (const sx of [-1, 1]) {
      const x = sx * 0.6;
      const wheel = new Profile([[-0.05, WR - 0.04], [-0.04, WR], [0.04, WR], [0.05, WR - 0.04]]);
      w.put(R, w.walnut, turn(wheel, 24, 1), at(x, WY, z, 0, 0, Math.PI / 2));
      // an enamel ring on the face, a brass hub
      w.put(R, w.team, turn(new Profile([[-0.056, WR * 0.72], [-0.05, WR * 0.8], [0.05, WR * 0.8], [0.056, WR * 0.72]]), 24, 1), at(x, WY, z, 0, 0, Math.PI / 2));
      w.put(R, w.maple, turn(new Profile([[-0.062, WR * 0.5], [0.062, WR * 0.5]]), 18, 1), at(x, WY, z, 0, 0, Math.PI / 2));
      w.put(R, w.brass, turn(new Profile([[0, 0.07], [0.03, 0.07], [0.06, 0.04], [0.075, 0]]), 12, 2), at(x + sx * 0.05, WY, z, 0, 0, -sx * Math.PI / 2));
    }
  }
  w.put(R, w.walnut, plate(roundRect(0.9, 1.12, 0.12, 3), 0.07, 0.02), at(0, 0.3, 0, Math.PI / 2));

  // ---- the jack-o'-lantern: a ribbed pumpkin, enamel dipped over its belly, the lid cut round in a glowing zigzag
  const pk = new Profile([[0.3, 0], [0.31, 0.22], [0.38, 0.44], [0.52, 0.56], [0.72, 0.57], [0.88, 0.49], [1.0, 0.33], [1.05, 0.16], [1.06, 0]]);
  const g = gourd(pk, 10, 0.1);
  w.put(R, w.maple, g.skin(k(0.3), k(1.06), 0, 40, 14));
  const dipLo = (a: number) => 0.4 + 0.025 * Math.sin(a * 3 + 1) + 0.015 * Math.sin(a * 7);
  w.put(R, w.team, g.skin(dipLo, (a) => 0.93 + 0.012 * Math.sin(a * 5), 0.012, 44, 10));
  const zig = (a: number) => 0.955 + 0.022 * (Math.abs(((a * 8) / Math.PI) % 2 - 1) * 2 - 1);
  w.put(R, w.flame, g.skin((a) => zig(a) - 0.012, (a) => zig(a) + 0.012, 0.014, 80, 1));
  // chips knocked off the enamel
  w.put(R, w.maple, g.patch([[0.32, 0.6], [0.4, 0.62], [0.43, 0.56], [0.36, 0.52]], 0.02, 0.55));
  w.put(R, w.maple, g.patch([[-1.9, 0.8], [-1.82, 0.83], [-1.78, 0.76], [-1.86, 0.74]], 0.02, 0.55));
  // the stem, curled over at the back
  w.put(R, w.walnut, tube([new Vector3(0, 1.0, -0.05), new Vector3(0, 1.12, -0.06), new Vector3(0, 1.18, -0.14), new Vector3(0, 1.15, -0.22)], (t) => 0.06 - t * 0.03, 8, 10));

  // the carved face, glowing: two slanted eyes, a nose, a grin with ink teeth left in it
  const rx = 0.57, fo = 0.02;
  for (const s of [-1, 1]) {
    const eye: Pt[] = [[s * 0.07, 0.8], [s * 0.26, 0.86], [s * 0.2, 0.72]];
    w.put(R, w.ink, g.patch(eye.map(([x, y]): Pt => [x + s * 0.0, y]).map(([x, y]) => [x * 1.18 - s * 0.012, (y - 0.79) * 1.25 + 0.79]), fo, rx));
    w.put(R, w.flame, g.patch(eye, fo + 0.006, rx));
  }
  w.put(R, w.ink, g.patch([[0, 0.71], [0.055, 0.63], [-0.055, 0.63]].map(([x, y]): Pt => [x * 1.4, (y - 0.66) * 1.35 + 0.66]), fo, rx));
  w.put(R, w.flame, g.patch([[0, 0.71], [0.055, 0.63], [-0.055, 0.63]], fo + 0.006, rx));
  const grin: Pt[] = [[-0.33, 0.62], [-0.2, 0.52], [0, 0.48], [0.2, 0.52], [0.33, 0.62]];
  w.put(R, w.ink, g.stroke(grin, leaf(0.16), fo, rx, 18));
  w.put(R, w.flame, g.stroke(grin, leaf(0.12), fo + 0.006, rx, 18));
  for (const x of [-0.15, 0.13]) w.put(R, w.ink, g.patch([[x - 0.035, 0.565], [x + 0.035, 0.565], [x + 0.03, 0.51], [x - 0.03, 0.51]], fo + 0.012, rx));
  w.put(R, w.ink, g.patch([[-0.03, 0.43], [0.03, 0.43], [0.035, 0.49], [-0.035, 0.49]], fo + 0.012, rx));

  // ---- two candlesticks on its shoulders carry the arm's axle; candles on top, wax running down
  const stick = new Profile([[0.7, 0.12], [0.78, 0.135], [0.84, 0.09], [0.98, 0.065], [1.1, 0.09], [1.2, 0.11], [1.32, 0.075], [1.44, 0.06], [AY - 0.12, 0.07], [AY - 0.08, 0.095]]);
  for (const sx of [-1, 1]) {
    const x = sx * 0.42, P = at(x, 0, 0);
    w.put(R, w.walnut, turn(stick, 16, 3), P);
    w.put(R, w.brass, coat(stick, k(1.16), k(1.24), 0.008, 16, 1), P);
    w.put(R, w.team, coat(stick, k(1.0), k(1.14), 0.008, 16, 2), P);
    w.ball(R, w.walnut, 0.1, x, AY, 0, 14);
    // the drip pan and the candle
    w.put(R, w.brass, turn(new Profile([[AY + 0.07, 0.04], [AY + 0.1, 0.12], [AY + 0.13, 0.13], [AY + 0.14, 0.1]]), 18, 1), P);
    const candle = new Profile([[AY + 0.12, 0.055], [AY + 0.36, 0.05], [AY + 0.38, 0.035]]);
    w.put(R, w.ivory, turn(candle, 12, 1), P);
    for (const [a, l] of [[0.6, 0.14], [2.4, 0.2], [4.1, 0.1]]) {
      const r = 0.055, top = AY + 0.36;
      w.put(R, w.ivory, tube([new Vector3(x + Math.sin(a) * r, top, Math.cos(a) * r), new Vector3(x + Math.sin(a) * (r + 0.008), top - l * 0.5, Math.cos(a) * (r + 0.008)), new Vector3(x + Math.sin(a) * (r + 0.006), top - l, Math.cos(a) * (r + 0.006))], (t) => 0.016 + t * 0.008, 6, 6));
    }
    w.put(R, w.ink, turn(new Profile([[AY + 0.37, 0.008], [AY + 0.42, 0.008]]), 6, 1), P);
    w.put(R, w.flame, turn(new Profile([[AY + 0.4, 0], [AY + 0.43, 0.035], [AY + 0.47, 0.03], [AY + 0.54, 0]]), 12, 3), P);
  }
  // the axle with brass caps
  w.put(R, w.walnut, turn(new Profile([[-0.52, 0.04], [0.52, 0.04]]), 10, 1), at(0, AY, 0, 0, 0, Math.PI / 2));
  for (const x of [-0.53, 0.53]) w.put(R, w.brass, turn(new Profile([[-0.02, 0.06], [0.02, 0.06], [0.04, 0.03]]), 12, 1), at(x, AY, 0, 0, 0, -Math.sign(x) * Math.PI / 2));

  // ---- the arm: a witch's broomstick, raised 0.6 inside the pivot so the cauldron end sits up when cocked
  const S = at(0, 0, 0, 0.6);
  w.put(A, w.maple, turn(new Profile([[-0.14, 0.085], [-0.11, 0.1], [0.11, 0.1], [0.14, 0.085]]), 16, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
  const BL = 1.2;
  // the handle runs back from the hub (+Y of the profile laid along -Z), knobbly like a real stick
  const handle = new Profile([[-0.12, 0.05], [0.1, 0.052], [0.35, 0.044], [0.5, 0.052], [0.62, 0.045], [0.9, 0.04], [1.02, 0.048], [BL, 0.042], [BL + 0.06, 0.05], [BL + 0.1, 0]]);
  const back = at(0, 0, 0, -Math.PI / 2).multiply(S);
  w.put(A, w.oak, turn(handle, 10, 2), back);
  // the bristles forward: a flared bundle of straw tied with brass and an enamel ribbon
  const brush = new Profile([[0.08, 0.06], [0.16, 0.075], [0.24, 0.1], [0.34, 0.12], [0.44, 0.11], [0.5, 0]]);
  const fwd = at(0, 0, 0, Math.PI / 2).multiply(S);
  w.put(A, straw, turn(brush, 18, 3), fwd);
  // the twigs splay out past the bundle into a ragged fan
  for (let j = 0; j < 16; j++) {
    const a = (j / 16) * Math.PI * 2 + 0.2, ring = j % 2 ? 0.7 : 1, len = 0.62 + 0.07 * Math.sin(j * 2.3), rr = (0.17 + 0.05 * Math.sin(j * 1.7)) * ring;
    const pts = [[0.26, 0.09 * ring], [0.4, 0.12 * ring + 0.01], [len - 0.08, rr * 0.9], [len, rr]].map(([y, r]) => new Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
    w.put(A, j % 3 === 0 ? w.oak : straw, tube(pts, (t) => 0.024 - t * 0.016, 5, 6), fwd);
  }
  w.put(A, w.brass, coat(brush, k(0.14), k(0.19), 0.012, 18, 1), fwd);
  w.put(A, w.team, coat(brush, k(0.21), k(0.27), 0.018, 18, 1), fwd);
  w.put(A, w.team, tube([new Vector3(0, 0.24, 0.13), new Vector3(0.05, 0.18, 0.2), new Vector3(0.03, 0.08, 0.24)], (t) => 0.03 - t * 0.012, 6, 6), fwd);

  // the cauldron, lashed on top of the handle's end: enamel belly, brass rim, three walnut feet
  const pot = new Profile([[0, 0.09], [0.03, 0.17], [0.1, 0.23], [0.19, 0.22], [0.25, 0.17], [0.27, 0.2], [0.3, 0.2]]);
  const potM = at(0, 0.05, -BL + 0.02).multiply(S);
  w.put(A, w.team, turn(pot, 22, 3), potM);
  w.put(A, w.brass, coat(pot, k(0.255), k(0.3), 0.01, 22, 1), potM);
  w.put(A, w.walnut, coat(pot, k(0.0), k(0.04), 0.008, 22, 1), potM);
  w.put(A, w.ink, turn(new Profile([[0.27, 0.185], [0.28, 0]]), 20, 1), potM);
  w.put(A, w.leather, coat(new Profile([[-0.06, 0.06], [0.06, 0.06]]), k(-0.03), k(0.03), 0.004, 10, 1), at(0, 0, -BL + 0.02, Math.PI / 2).multiply(S));
  for (let j = 0; j < 3; j++) { const a = (j / 3) * Math.PI * 2 + 0.5; w.put(A, w.walnut, turn(new Profile([[-0.04, 0], [-0.02, 0.03], [0.02, 0.03]]), 8, 1), at(Math.sin(a) * 0.12, 0.01, Math.cos(a) * 0.12).multiply(potM)); }
  // and the pumpkin in it: ribbed, a short stem, a fuse lit
  const ball = new Profile([[0.2, 0], [0.22, 0.13], [0.31, 0.2], [0.42, 0.19], [0.49, 0.12], [0.51, 0]]);
  const bg = gourd(ball, 8, 0.12);
  w.put(A, orange, bg.skin(k(0.2), k(0.51), 0, 24, 8), potM);
  w.put(A, w.walnut, tube([new Vector3(0, 0.49, 0), new Vector3(0, 0.54, 0.01), new Vector3(0.02, 0.57, 0.03)], k(0.022), 6, 4), potM);
  w.put(A, w.ink, tube([new Vector3(0, 0.5, 0), new Vector3(0.06, 0.6, -0.02), new Vector3(0.05, 0.66, -0.06)], k(0.008), 5, 6), potM);
  w.put(A, w.flame, turn(new Profile([[0, 0.02], [0.03, 0.04], [0.07, 0]]), 8, 2), at(0.05, 0.64, -0.06).multiply(potM));

  // two spare pumpkins riding on the tail of the carriage, fuses waiting
  for (const [x, z, ry] of [[0.3, -0.46, 0.4], [-0.32, -0.44, 2.1]]) {
    const M = at(x, 0.335 - 0.1, z, 0, ry, 0, 0.5);
    w.put(R, orange, bg.skin(k(0.2), k(0.51), 0, 20, 6), M);
    w.put(R, w.walnut, tube([new Vector3(0, 0.49, 0), new Vector3(0, 0.56, 0.02)], k(0.026), 6), M);
    w.put(R, w.ink, tube([new Vector3(0, 0.5, 0), new Vector3(0.06, 0.6, -0.04), new Vector3(0.1, 0.62, -0.1)], k(0.012), 5, 6), M);
  }

  // ---- the witch at the winch: a drum on the coach's near flank (the one the front three-quarter view sees), a crank,
  // her two fists on the handle
  const SX = -1, DX = SX * 0.56, DY = 0.62, DZ = -0.18;
  w.put(R, w.oak, turn(new Profile([[-0.06, 0.075], [-0.05, 0.09], [0.05, 0.09], [0.06, 0.075]]), 16, 1), at(DX, DY, DZ, 0, 0, Math.PI / 2));
  w.put(R, w.leather, turn(new Profile([[-0.04, 0.095], [0.04, 0.095]]), 16, 1), at(DX, DY, DZ, 0, 0, Math.PI / 2));
  w.put(R, w.walnut, tube(line(new Vector3(SX * 0.45, DY, DZ), new Vector3(DX + SX * 0.1, DY, DZ)), k(0.025), 8));
  const crankEnd = new Vector3(DX + SX * 0.1, DY - 0.13, DZ + 0.05);
  w.put(R, w.brass, tube([new Vector3(DX + SX * 0.1, DY, DZ), crankEnd], k(0.02), 8));
  const grip0 = crankEnd, grip1 = crankEnd.add(new Vector3(SX * 0.18, 0, 0));
  w.put(R, w.maple, tube(line(grip0, grip1), k(0.026), 8));
  w.ball(R, w.brass, 0.03, grip1.x, grip1.y, grip1.z, 8);

  // she stands beside the coach facing in, the grip at her waist
  const WX = SX * 1.0, WZ = DZ + 0.05;
  const W = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => at(x, y, z, rx, ry, rz).multiply(at(WX, 0, WZ, 0, (-SX * Math.PI) / 2, 0, 1.25));
  const robe = new Profile([[0.02, 0.17], [0.05, 0.18], [0.2, 0.15], [0.36, 0.1], [0.44, 0.09], [0.48, 0.06]]);
  w.put(R, w.team, turn(robe, 22, 3), W(0, 0, 0));
  w.put(R, w.ink, coat(robe, (a) => 0.02 + 0.03 * Math.max(0, Math.sin(a * 6)), k(0.06), 0.008, 36, 2), W(0, 0, 0));
  w.put(R, w.leather, coat(robe, k(0.27), k(0.31), 0.01, 20, 1), W(0, 0, 0));
  w.put(R, w.brass, plate(roundRect(0.05, 0.045, 0.012, 1), 0.016, 0.005), W(0, 0.29, robe.r(0.29) + 0.012));
  // pointed shoes peeping out
  for (const sx of [-1, 1]) w.put(R, w.walnut, tube([new Vector3(sx * 0.06, 0.03, 0.08), new Vector3(sx * 0.07, 0.03, 0.2), new Vector3(sx * 0.07, 0.07, 0.25)], (t) => 0.04 - t * 0.032, 8, 8), W(0, 0, 0));
  // head
  const head = new Profile([[-0.01, 0.05], [0.02, 0.09], [0.07, 0.11], [0.12, 0.105], [0.17, 0.075], [0.2, 0]]);
  const hM = W(0, 0.47, 0);
  w.put(R, w.maple, turn(head, 20, 3), hM);
  // a long hooked nose
  w.put(R, w.maple, tube([new Vector3(0, 0.085, 0.1), new Vector3(0, 0.07, 0.17), new Vector3(0, 0.045, 0.2)], (t) => 0.026 - t * 0.02, 8, 8), hM);
  const hrx = 0.11, e = 0.006;
  const sk = (pts: Pt[], wd: (t: number) => number, st: Stain, n = 8) => {
    const geo = (() => { const mid = spline(pts, n); const rows = mid.map((c, j) => { const a = mid[Math.max(0, j - 1)], b = mid[Math.min(n, j + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ww = wd(j / n) / 2; return [-1, 1].map((s) => { const x = c[0] - (dy / l) * ww * s, y = c[1] + (dx / l) * ww * s, aa = x / hrx, r = head.r(y) + e; return new Vector3(Math.sin(aa) * r, y, Math.cos(aa) * r); }); }); return facing(grid(rows, false), (x, _y, z) => [x, 0, z]); })();
    w.put(R, st, geo, hM);
  };
  for (const s of [-1, 1]) {
    // eyes squeezed into happy wicked crescents
    sk([[s * 0.02, 0.105], [s * 0.04, 0.115], [s * 0.062, 0.105]], leaf(0.012), w.ink);
    sk([[s * 0.055, 0.07], [s * 0.075, 0.068]], k(0.02), w.rouge, 4);
  }
  sk([[-0.04, 0.045], [-0.01, 0.035], [0.03, 0.04], [0.05, 0.055]], leaf(0.012), w.ink);
  // straggly walnut hair down the back and sides
  w.put(R, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.13 : 0.0), k(0.17), 0.006, 28, 4), hM);
  for (const a of [1.6, 2.3, 3.14, 3.98, 4.7]) {
    const r = 0.1;
    w.put(R, w.walnut, tube([new Vector3(Math.sin(a) * r, 0.1, Math.cos(a) * r), new Vector3(Math.sin(a) * (r + 0.03), 0.02, Math.cos(a) * (r + 0.03)), new Vector3(Math.sin(a) * (r + 0.05), -0.08, Math.cos(a) * (r + 0.04))], tail(0.04), 6, 6), hM);
  }
  // the hat: a broad brim and a tall cone bent over at the tip, enamel band, brass buckle
  const brim = new Profile([[0.0, 0.2], [0.012, 0.21], [0.025, 0.19], [0.03, 0.1]]);
  const hatM = W(0, 0.47 + 0.135, -0.01, -0.12);
  w.put(R, w.ink, turn(brim, 24, 1), hatM);
  const cone = new Profile([[0.02, 0.11], [0.12, 0.085], [0.24, 0.055], [0.34, 0.03], [0.4, 0.012]]);
  w.put(R, w.ink, turn(cone, 16, 3), hatM);
  w.put(R, w.team, coat(cone, k(0.035), k(0.085), 0.008, 16, 2), hatM);
  w.put(R, w.brass, plate(roundRect(0.045, 0.045, 0.01, 1), 0.014, 0.004), at(0, 0.06, cone.r(0.06) + 0.014).multiply(hatM));
  w.put(R, w.ink, tube([new Vector3(0, 0.39, 0), new Vector3(0, 0.46, -0.04), new Vector3(0, 0.46, -0.12), new Vector3(0, 0.41, -0.15)], (t) => 0.014 - t * 0.008, 6, 8), hatM);
  // arms reaching to the crank
  for (const s of [-1, 1]) {
    const sh = Vector3.TransformCoordinates(new Vector3(s * 0.11, 0.43, 0), W(0, 0, 0));
    const fist = grip1.add(new Vector3(-SX * (0.03 + (s + 1) * 0.04), 0, 0));
    const elbow = Vector3.Lerp(sh, fist, 0.5).add(new Vector3(0, -0.06, (sh.z - WZ) * 0.5));
    w.put(R, w.team, tube([sh, elbow, fist], (t) => 0.045 - t * 0.02, 8, 8));
    w.ball(R, w.team, 0.05, sh.x, sh.y, sh.z, 10);
    w.ball(R, w.maple, 0.035, fist.x, fist.y, fist.z, 10);
  }
  // the game lets the pumpkin go from the cauldron, where the broom stands when it throws (pivot at +0.5)
  const go = 0.5 + 0.6, py = 0.4, pz = -BL + 0.02;
  find(root, "catapult_bucket_socket")?.position.set(0, AY + py * Math.cos(go) - pz * Math.sin(go), py * Math.sin(go) + pz * Math.cos(go));
  w.finish();
}

const design: UnitDesign = { build };
export default design;
