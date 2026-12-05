import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, turn, coat, tube, stroke, blob, plate, at, Workshop, k, leaf, tail } from "../shop";

// The raptor: the nursery's jointed pull-along dinosaur, slipped its string and gone feral. Its body and tail are a
// chain of fat turned barrel segments strung nose to tail on brass pins, each one dipped in enamel over dark walnut,
// with pale maple collars between them so it wiggles as it runs; the tail tapers segment by segment to a point. Up front, a
// big pale blocky head is thrown wide open on its hinge: a dark gape, a few great ivory fangs. It runs head down and
// tail out on fat drumstick thighs and backward-bent shanks with clawed toes: a toy that charges.
//
// Rig (beast preset): body on `hip` (rolls only); head on `raptorSkullPivot` (hip + (0, 0.54, 0.53)); jaw on
// `raptorJawPivot` (opened 0.68 rad about X by the rig); legs on the humanoid hips (0.48 to the knee) and knees
// (0.51 to the ground). Everything is in world units on its joint.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

/** A matrix laying a turned part's +Y from `a` toward `b`, with its angle 0 (local +Z) turned to face up */
function along(a: Vector3, b: Vector3): Matrix {
  const ya = b.subtract(a).normalize();
  const up = new Vector3(0, 1, 0);
  const za = up.subtract(ya.scale(Vector3.Dot(up, ya))).normalize();
  const xa = Vector3.Cross(ya, za).normalize();
  return Matrix.FromValues(xa.x, xa.y, xa.z, 0, ya.x, ya.y, ya.z, 0, za.x, za.y, za.z, 0, a.x, a.y, a.z, 1);
}

/** The workshop with every part on a joint scaled about that joint: the head a size bigger than the rig drew it */
class Shop extends Workshop {
  readonly big = new Map<TransformNode, number>();
  put(joint: TransformNode, s: Stain, g: Geo, mx?: Matrix): void {
    const f = this.big.get(joint) ?? 1;
    super.put(joint, s, g, f === 1 ? mx : (mx ?? Matrix.Identity()).multiply(Matrix.Scaling(f, f, f)));
  }
}

/** 0 to 1, eased, clamped: lets a paint edge close smoothly round a part instead of jumping */
const soft = (v: number) => { const t = Math.min(1, Math.max(0, v)); return Math.sqrt(t * (2 - t)); };
const cone = (r: number, h: number) => new Profile([[0, r], [h * 0.45, r * 0.72], [h, 0]]);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function build(ctx: DesignContext): void {
  const w = new Shop(ctx), b = ctx.body, m = ctx.m;
  const H = b.hip;
  const S = find(b.root, "raptorSkullPivot") ?? b.neck;
  const J = find(b.root, "raptorJawPivot") ?? S;
  w.big.set(S, 1.4);
  w.big.set(J, 1.4);

  // ---- the segment chain: neck, chest, belly and five tail segments, walnut cores dipped in enamel ----
  const chain: { a: Vector3; b: Vector3; r: number; tip?: boolean }[] = [
    { a: V(0, 0.42, 0.33), b: V(0, 0.58, 0.5), r: 0.2 },
    { a: V(0, 0.22, 0.02), b: V(0, 0.44, 0.36), r: 0.36 },
    { a: V(0, 0.22, -0.38), b: V(0, 0.22, 0.02), r: 0.4 },
    { a: V(0, 0.23, -0.72), b: V(0, 0.22, -0.38), r: 0.33 },
    { a: V(0, 0.24, -1.0), b: V(0, 0.23, -0.72), r: 0.26 },
    { a: V(0, 0.255, -1.24), b: V(0, 0.24, -1.0), r: 0.2 },
    { a: V(0, 0.27, -1.44), b: V(0, 0.255, -1.24), r: 0.145 },
    { a: V(0, 0.29, -1.66), b: V(0, 0.27, -1.44), r: 0.1, tip: true },
  ];
  chain.forEach((c, j) => {
    const L = Vector3.Distance(c.a, c.b), r = c.r;
    const f = c.tip
      ? new Profile([[0, 0], [L * 0.25, r * 0.7], [L * 0.7, r], [L, r * 0.8]])
      : new Profile([[0, r * 0.62], [L * 0.16, r * 0.94], [L * 0.5, r], [L * 0.84, r * 0.94], [L, r * 0.62]]);
    const M = along(c.a, c.b);
    w.put(H, w.walnut, turn(f, 16, 2), M);
    // enamel over back and flanks, a wavy edge low on the sides; the walnut belly shows (angle 0 is the top)
    const wd = (a: number) => soft((Math.cos(a) + 0.62 + 0.08 * Math.sin(a * 5 + j)) / 0.35);
    w.put(H, w.team, coat(f, (a) => L * (0.5 - 0.46 * wd(a)), (a) => L * (0.5 + 0.46 * wd(a)), 0.006, 18, 4), M);
    // a chip knocked off the paint
    if (j % 2 === 0 && !c.tip) w.put(H, w.walnut, blob(f, 0.6 * r, L * 0.6, 0.03, 0.025, 0.012, r, 0.3, j));
    // the maple collar and brass pin heads where this segment meets the next one forward
    if (j > 0) {
      const R = Math.min(r, chain[j - 1].r) * 1.0;
      w.put(H, w.maple, turn(new Profile([[-0.045, R * 0.88], [-0.03, R], [0.03, R], [0.045, R * 0.88]]), 14, 1), along(c.b, c.b.add(c.b.subtract(c.a))));
      for (const sx of [-1, 1]) w.ball(H, w.brass, Math.max(0.025, R * 0.2), sx * R * 1.0, c.b.y, c.b.z, 8);
    }
  });

  // ---- little grabbing forearms tucked under the chest ----
  for (const sx of [-1, 1]) {
    const a0 = V(sx * 0.24, 0.26, 0.4), a1 = V(sx * 0.28, 0.1, 0.52), a2 = V(sx * 0.25, 0.12, 0.64);
    w.ball(H, w.maple, 0.055, a0.x, a0.y, a0.z, 10);
    w.put(H, w.maple, tube([a0, a1, a2], (t) => 0.045 - 0.012 * t, 8, 6));
    for (const dx of [-0.028, 0.028]) w.put(H, w.ivory, turn(cone(0.02, 0.08), 6, 1), at(a2.x + dx, a2.y, a2.z, Math.PI / 2 + 0.6));
  }

  // ---- the head: a big pale block laid forward, enamel over the crown, slit eyes under a scowl ----
  const HL = 0.62;
  const top = new Profile([[-0.16, 0], [-0.13, 0.16], [-0.02, 0.215], [0.14, 0.21], [0.32, 0.17], [0.46, 0.125], [HL - 0.07, 0.075], [HL, 0]]);
  const UM = at(0, 0.05, 0, Math.PI / 2, 0, 0, 1.1, 1, 0.88);
  w.put(S, w.maple, turn(top, 18, 3), UM);
  // enamel cap over the crown and snout bridge (angle PI is the top once laid)
  const cap = (a: number) => soft((-Math.cos(a) - 0.35) / 0.4);
  w.put(S, w.team, coat(top, (a) => HL - (HL + 0.14) * cap(a), k(HL), 0.01, 28, 5), UM);
  const rx = 0.2;
  for (const x of [-1, 1]) {
    const P = (d: number, y: number): Pt => [x * d * rx, y];
    // slit eyes slanting down to the snout, a heavy ink brow over each, a rouge cheek, nostrils
    w.put(S, w.ink, stroke(top, [P(1.98, 0.08), P(1.88, 0.17), P(1.74, 0.27)], leaf(0.05), 0.014, rx, 8), UM);
    w.put(S, w.ink, stroke(top, [P(2.3, 0.05), P(2.12, 0.17), P(1.92, 0.31)], tail(0.07), 0.018, rx, 8), UM);
    w.put(S, w.rouge, blob(top, x * 0.95 * rx, 0.1, 0.04, 0.03, 0.008, rx), UM);
    w.put(S, w.ink, blob(top, x * 1.9 * rx, 0.555, 0.02, 0.03, 0.016, rx), UM);
  }
  // the hinge pin through the cheeks
  w.put(S, w.brass, tube([V(-0.25, -0.03, 0.0), V(0.25, -0.03, 0.0)], k(0.035), 10));
  // the dark gape: an ink throat across the back of the mouth, the upper jaw's underside in walnut
  w.put(S, w.ink, plate([[-0.19, 0.0], [0.19, 0.0], [0.17, -0.3], [-0.17, -0.3]], 0.03, 0.01), at(0, -0.02, 0.03));
  const und = (a: number) => soft((Math.cos(a) - 0.35) / 0.35);
  w.put(S, w.walnut, coat(top, (a) => HL - (HL + 0.1) * und(a), k(HL), 0.006, 18, 4), UM);
  // a few great ivory fangs down the upper jaw, the biggest at the front
  for (const [z, s] of [[0.1, 0.8], [0.22, 0.95], [0.34, 1.2]] as const) for (const x of [-1, 1]) {
    const r = top.r(z) * 1.1 * 0.84;
    w.put(S, w.ivory, turn(cone(0.034 * s, 0.13 * s), 8, 1), at(x * r, -0.07, z, Math.PI));
  }
  w.put(S, w.ivory, turn(cone(0.03, 0.1), 10, 1), at(0, -0.07, 0.48, Math.PI));

  // ---- the lower jaw: a heavy walnut block on the hinge, a rouge tongue, fangs up ----
  const jaw = new Profile([[-0.1, 0], [-0.06, 0.13], [0.15, 0.15], [0.34, 0.12], [0.46, 0.08], [0.5, 0]]);
  const JM = at(0, -0.04, 0, Math.PI / 2, 0, 0, 1.05, 1, 0.5).multiply(Matrix.RotationX(0.18));
  w.put(J, w.walnut, turn(jaw, 20, 2), JM);
  w.put(J, w.rouge, plate([[-0.07, -0.02], [0.07, -0.02], [0.04, 0.3], [-0.04, 0.3]], 0.012, 0.004), at(0, 0.035, 0.06, Math.PI / 2).multiply(Matrix.RotationX(0.18)));
  for (const [z, s] of [[0.12, 0.85], [0.25, 1.0], [0.37, 1.1]] as const) for (const x of [-1, 1]) {
    const p = Vector3.TransformCoordinates(V(x * jaw.r(z) * 1.05 * 0.8, 0.0, z), Matrix.RotationX(0.18));
    w.put(J, w.ivory, turn(cone(0.03 * s, 0.11 * s), 8, 1), at(p.x, p.y, p.z, 0.18));
  }

  // ---- legs: fat drumstick thighs on brass axle hubs, a backward-bent shank, three clawed toes and a sickle claw ----
  for (const g of [{ hp: b.leftHip, kn: b.leftKnee, sx: -1 }, { hp: b.rightHip, kn: b.rightKnee, sx: 1 }]) {
    const T = m.thigh;
    const th = new Profile([[-T - 0.03, 0.09], [-T * 0.8, 0.15], [-T * 0.45, 0.21], [-0.12, 0.23], [0.02, 0.19], [0.14, 0]]);
    const TM = at(g.sx * 0.15, 0, 0.02);
    w.put(g.hp, w.maple, turn(th, 18, 3), TM);
    w.put(g.hp, w.team, coat(th, (a) => -T * 0.42 + 0.03 * Math.sin(a * 4), k(0.12), 0.01, 16, 3), TM);
    w.put(g.hp, w.walnut, coat(th, k(-T * 0.66), k(-T * 0.58), 0.014, 18, 1), TM);
    // the axle hub on the outside of the hip
    w.put(g.hp, w.brass, turn(new Profile([[0, 0.1], [0.03, 0.1], [0.05, 0.06], [0.06, 0]]), 16, 1), at(g.sx * 0.36, -0.05, 0.02, 0, 0, -g.sx * Math.PI / 2));
    const K = g.kn, gy = -m.shin;
    w.peg(K, w.walnut, 0.095);
    const ank = V(0, -0.28, -0.16), ball = V(0, gy + 0.055, 0.04);
    w.put(K, w.maple, tube([V(0, 0, 0), V(0, -0.15, -0.09), ank], (t) => 0.085 - 0.018 * t, 10, 6));
    w.put(K, w.walnut, tube([V(0, -0.1, -0.058), V(0, -0.135, -0.079)], k(0.082), 10));
    w.ball(K, w.walnut, 0.07, ank.x, ank.y, ank.z, 10);
    w.put(K, w.walnut, tube([ank, Vector3.Lerp(ank, ball, 0.5).add(V(0, 0, -0.01)), ball], (t) => 0.06 - 0.014 * t, 10, 6));
    w.ball(K, w.walnut, 0.06, ball.x, ball.y, ball.z, 10);
    for (const a of [-0.5, 0, 0.5]) {
      const tip = V(Math.sin(a) * 0.19, gy + 0.035, 0.04 + Math.cos(a) * 0.21);
      w.put(K, w.walnut, tube([ball, Vector3.Lerp(ball, tip, 0.5).add(V(0, 0.018, 0)), tip], (t) => 0.042 - 0.012 * t, 8, 4));
      w.put(K, w.ivory, turn(cone(0.03, 0.1), 8, 1), at(tip.x, tip.y, tip.z, Math.PI / 2 + 0.35, a, 0));
    }
    const sk = Array.from({ length: 7 }, (_, j) => { const t = j / 6; return V(-g.sx * 0.06, gy + 0.09 + Math.sin(t * 2.2) * 0.12, 0.06 + t * 0.1 - t * t * 0.05); });
    w.put(K, w.ivory, tube(sk, (t) => 0.032 * (1 - t * 0.9), 8));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.45 }, build };
export default design;
