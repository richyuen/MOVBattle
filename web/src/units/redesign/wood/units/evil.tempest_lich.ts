import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, grid, facing, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The whirlwind lich: a dead storm-caller with no legs left, only a little turned tornado he rides on, a wobbling stack
// of team-enamel rings narrowing to a point that never touches the ground. Above it a bare ivory ribcage with a captured
// bolt crackling inside, a grinning skull under a pewter crown whose points are zigzag bolts, and in his bony fist his
// own storm on a stick: a puffed enamel thundercloud on a tall pole, a fat glowing bolt jumping out from under it.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The game's own staff node in the right hand (scaled up; the pole runs up its +Y) */
function staffFrame(ctx: DesignContext, hand: TransformNode): { node: TransformNode; G: Matrix } {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "staff" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.Translation(0, 0.26 * ctx.m.s, 0) };
  const g = 1 / (node.scaling.y || 1);
  return { node, G: Matrix.Scaling(g, g, g) };
}

/** A zigzag bolt seen face on, from the origin down -Y, `n` kinks, fat at the top */
function bolt(len: number, wd: number, n = 3): Pt[] {
  const l: Pt[] = [], r: Pt[] = [];
  for (let j = 0; j <= n; j++) {
    const t = j / n, y = -len * t, x = (j % 2 ? 1 : -1) * wd * 0.9 * (j === 0 ? 0 : 1), hw = wd * (1 - t * 0.75);
    l.push([x - hw, y + (j % 2 ? -hw * 0.6 : hw * 0.6)]);
    r.push([x + hw, y + (j % 2 ? hw * 0.6 : -hw * 0.6)]);
  }
  return [...l, [((n % 2 ? 1 : -1) * wd * 0.9), -len - wd * 1.6], ...r.reverse()];
}

/** A turned wall round only part of the way (open across the front), its bottom edge wandering */
function mantle(f: Profile, open: number, lo: (a: number) => number, hi: number, inset: number, seg = 24, n = 5): Geo {
  const rows: Vector3[][] = [];
  for (let q = 0; q <= n; q++) rows.push(Array.from({ length: seg + 1 }, (_, j) => {
    const a = open + ((Math.PI * 2 - 2 * open) * j) / seg, y = lo(a) + (hi - lo(a)) * (q / n), r = f.r(y) - inset;
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  }));
  return facing(grid(rows, false), (x, _y, z) => (inset > 0 ? [-x, 0, -z] : [x, 0, z]));
}

function lich(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const T = b.torso, H = b.hip, N = b.neck;
  const spark: Stain = { mat: ctx.mat("wood", new Color3(0.55, 0.9, 1), { roughness: 0.3, emissive: new Color3(0.3, 0.8, 1) }), grain: 0 };
  const top = m.shoulderY;
  const slate: Stain = { mat: ctx.mat("wood", new Color3(0.2, 0.22, 0.28), { roughness: 0.5, emissive: new Color3(0.03, 0.035, 0.05) }), grain: 0 };

  // ---- the whirlwind: a wobbling stack of turned rings down to a point, gust curls peeling off it
  const drop = m.hipY - 0.04 * u;
  const n = 7;
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1);
    const y = -drop + 0.05 * u + t * (drop - 0.02 * u), r = (0.05 + 0.2 * t ** 1.3) * u, h = (0.07 + 0.05 * t) * u;
    const x = Math.sin(t * Math.PI * 1.6 + 0.4) * 0.05 * u * (1 - t * 0.6);
    const ringP = new Profile([[-h * 0.5, r * 0.55], [-h * 0.35, r * 0.92], [0, r], [h * 0.35, r * 0.92], [h * 0.6, r * 0.5]]);
    const M = at(x, y, 0, 0.06 * Math.sin(j * 1.7), 0, 0.08 * Math.cos(j * 2.1));
    w.put(H, w.team, turn(ringP, 22, 2), M);
    if (j % 2 === 1) w.put(H, w.ivory, coat(ringP, (a) => -h * 0.08 + 0.015 * u * Math.sin(a * 2 + j), (a) => h * 0.06 + 0.015 * u * Math.sin(a * 2 + j), 0.006 * u, 22, 1), M);
  }
  // a core peg down the middle so the rings hang together, with a brass point
  w.put(H, w.walnut, turn(new Profile([[-drop, 0], [-drop + 0.04 * u, 0.025 * u], [0, 0.04 * u], [0.04 * u, 0.04 * u]]), 10, 1));
  // gust curls: ivory spirals flung off the rim
  for (const [sx, yy, rot] of [[1, -0.18, 0.3], [-1, -0.38, 2.6], [1, -0.5, -0.4]] as const) {
    const t = 1 - (-yy * u) / drop, r = (0.05 + 0.2 * t ** 1.3) * u;
    const pts = Array.from({ length: 9 }, (_, q) => { const a = (q / 8) * Math.PI * 1.5, rr = r + 0.02 * u + q * 0.012 * u; return V(Math.cos(a + rot) * rr * sx, yy * u + q * 0.008 * u, Math.sin(a + rot) * rr); });
    w.put(H, w.ivory, tube(pts, (q) => (0.018 - q * 0.012) * u, 6, 14));
  }

  // ---- pelvis and ribcage: a walnut spine, ivory ribs, the bolt trapped inside
  w.put(H, w.ivory, turn(new Profile([[-0.03 * u, 0.12 * u], [0.02 * u, 0.16 * u], [0.07 * u, 0.15 * u], [0.09 * u, 0.06 * u]]), 18, 2));
  w.put(T, w.walnut, turn(new Profile([[-0.04 * u, 0.04 * u], [top + 0.08 * u, 0.035 * u]]), 10, 1));
  for (let j = 0; j < 4; j++) {
    const y = 0.1 * u + j * 0.075 * u, rr = (0.15 + 0.03 * Math.sin((j / 3) * Math.PI) - (j === 3 ? 0.03 : 0)) * u;
    const rib = Array.from({ length: 13 }, (_, q) => { const a = Math.PI * 0.08 + (q / 12) * Math.PI * 0.84; return [Math.cos(a), Math.sin(a)] as const; });
    for (const sx of [-1, 1]) {
      const pts = rib.map(([c, s]) => V(sx * s * rr, y - 0.03 * u * (1 - c) + 0.02 * u, -c * rr * 0.95));
      w.put(T, w.ivory, tube(pts, k(0.024 * u), 7));
    }
  }
  w.put(T, w.ivory, plate([[-0.035, 0.0], [0.035, 0.0], [0.03, 0.26], [-0.03, 0.26]].map(([x, y]): Pt => [x * u, y * u]), 0.03 * u, 0.01 * u), at(0, 0.1 * u, 0.15 * u, -0.08));
  w.put(T, spark, plate(bolt(0.24 * u, 0.04 * u, 3), 0.04 * u, 0.012 * u), at(0, top - 0.02 * u, 0));
  w.put(T, spark, plate(bolt(0.24 * u, 0.04 * u, 3), 0.04 * u, 0.012 * u), at(0, top - 0.02 * u, 0, 0, Math.PI / 2));
  // collarbones
  w.put(T, w.ivory, tube([V(-m.shoulderX, top, 0), V(-0.06 * u, top + 0.04 * u, 0.06 * u), V(0.06 * u, top + 0.04 * u, 0.06 * u), V(m.shoulderX, top, 0)], k(0.026 * u), 7, 10));

  // a tattered team mantle over the shoulders and down the back, open in front so the ribs show
  const cape = new Profile([[top - 0.3 * u, 0.24 * u], [top - 0.12 * u, 0.215 * u], [top, 0.2 * u], [top + 0.06 * u, 0.14 * u], [top + 0.1 * u, 0.07 * u]]);
  const hem = (a: number) => top - 0.3 * u + (0.05 * Math.abs(Math.sin(a * 3.5)) + 0.025 * Math.abs(Math.sin(a * 7 + 1))) * u + 0.08 * u * Math.max(0, Math.cos(a));
  w.put(T, w.team, mantle(cape, 55 * Math.PI / 180, hem, top + 0.08 * u, 0));
  w.put(T, w.walnut, mantle(cape, 55 * Math.PI / 180, hem, top + 0.08 * u, 0.012 * u));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.034 * u, 0.026 * u, w.ivory, w.walnut, 0.05 * u);
    w.limb(s.el, m.foreArm, 0.03 * u, 0.024 * u, w.ivory, w.walnut, 0.04 * u);
    w.fist(s.ha, 0.05 * u, s.sx, w.ivory);
  }

  // ---- head: a grinning ivory skull with spark-lit sockets, under a pewter crown of zigzag bolts
  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.04], [0.0, 0.085], [0.045, 0.1], [0.09, 0.135], [0.15, 0.168], [0.235, 0.165], [0.3, 0.115], [0.335, 0]], hu);
  w.put(N, w.ivory, turn(head, 22, 3));
  const rx = 0.15 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, blob(head, x * 0.06 * hu, 0.15 * hu, 0.048 * hu, 0.036 * hu, e, rx, 0.12, 2 + x));
    w.put(N, spark, stroke(head, F([[x * 0.035, 0.147], [x * 0.058, 0.152], [x * 0.08, 0.158]]), leaf(0.012 * hu), e * 1.8, rx, 6));
  }
  w.put(N, w.ink, blob(head, 0, 0.1 * hu, 0.016 * hu, 0.02 * hu, e, rx));
  w.put(N, w.ink, stroke(head, F([[-0.075, 0.06], [0, 0.048], [0.075, 0.06]]), leaf(0.032 * hu), e, rx, 12));
  for (const x of [-0.045, -0.015, 0.015, 0.045]) w.put(N, w.ivory, stroke(head, F([[x, 0.07], [x, 0.04]]), k(0.004 * hu), e * 1.6, rx, 3));
  // the crown: a pewter band, its points seven zigzag bolts
  const crown = new Profile([[0, 0.14], [0.01, 0.15], [0.045, 0.15], [0.055, 0.14]], hu);
  const CM = at(0, 0.255 * hu, -0.005 * hu, -0.1);
  w.put(N, w.ink, turn(crown, 22, 1), CM);
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2, ht = (j === 0 ? 0.2 : 0.14) * hu;
    const M = Matrix.RotationZ(Math.PI).multiply(Matrix.RotationX(-0.25)).multiply(Matrix.RotationY(a)).multiply(Matrix.Translation(Math.sin(a) * 0.145 * hu, 0.035 * hu, Math.cos(a) * 0.145 * hu)).multiply(CM);
    w.put(N, j === 0 ? spark : w.ink, plate(bolt(ht, 0.03 * hu, 2), 0.02 * hu, 0.007 * hu), M);
  }
  // a crack down the back of the skull
  w.put(N, w.ink, stroke(head, F([[Math.PI * 0.15 - 0.01, 0.25], [Math.PI * 0.15 + 0.02, 0.2], [Math.PI * 0.15 - 0.015, 0.16], [Math.PI * 0.15 + 0.01, 0.12]].map(([x, y]) => [x / 0.15 * 0.15, y])), leaf(0.012 * hu), e, rx, 8));

  // ---- right hand: the storm on a stick
  const { node: sn, G: G0 } = staffFrame(ctx, b.rightHand);
  // leant out of his face: the pole stands up beside him
  const G = Matrix.RotationZ(-0.45).multiply(G0);
  const lo = -0.45 * u, hi = 0.85 * u;
  const rod = new Profile([[lo, 0], [lo + 0.02 * u, 0.026 * u], [0, 0.028 * u], [hi, 0.034 * u], [hi + 0.02 * u, 0.03 * u]]);
  w.put(sn, w.walnut, turn(rod, 10, 2), G);
  w.put(sn, w.leather, coat(rod, k(-0.12 * u), k(0.12 * u), 0.008 * u, 10, 2), G);
  for (const y of [0.3, 0.55]) w.put(sn, w.brass, coat(rod, k(y * u), k((y + 0.03) * u), 0.01 * u, 10, 1), G);
  // the cloud: a cluster of enamel puffs with a flat pewter belly
  const cy = hi + 0.12 * u;
  const puffs: [number, number, number, number][] = [[0, 0.08, 0, 0.16], [0.15, 0.0, 0.04, 0.12], [-0.15, 0.01, -0.03, 0.12], [0.04, 0.0, 0.14, 0.11], [-0.03, 0.0, -0.14, 0.11], [0.12, 0.1, -0.08, 0.09], [-0.1, 0.11, 0.09, 0.09], [0.24, -0.03, -0.06, 0.08], [-0.22, -0.02, 0.08, 0.08]];
  for (const [x, y, z, r] of puffs) w.put(sn, slate, ballGeo(r * u, 12), at(x * u, cy + y * u, z * u, 0, 0, 0, 1, 0.85, 1).multiply(G));
  // the bolt it throws, jumping out of its belly
  for (const ry of [0, Math.PI / 2]) w.put(sn, spark, plate(bolt(0.42 * u, 0.055 * u, 3), 0.05 * u, 0.016 * u), at(0, 0, 0, 0, ry, 0).multiply(at(0.2 * u, cy - 0.06 * u, 0, 0, 0, 0.35)).multiply(G));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.05, bulk: 0.8, headSize: 1.05 }, build: lich };
export default design;
