import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, turn, coat, tube, stroke, blob, plate, at, Workshop, k, leaf } from "../shop";

// The raptor: a darts-board dart that grew legs and teeth. Its body is a turned dart barrel carried low and level,
// ringed with knurling grooves and dipped in enamel; its tail is the dart's long shaft with four big enamel flights on
// the end; its head is a sprung clothes-peg snapper (two long wooden jaws, a brass coil at the hinge) thrown wide open
// and full of ivory pegs. It runs on thick backward-bent legs with three clawed toes and a raised sickle claw, head
// down and tail out straight: a thing that is thrown at you and does not stop.
//
// The rig is the game's beast: body on `hip` (it only rolls), head on `raptorSkullPivot` (hip + (0, 0.51, 0.5)), jaw on
// `raptorJawPivot` (opened 0.68 rad about X by the rig), legs on the humanoid hips (0.514 to the knee) and knees (0.528 to
// the ground).

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

/** A matrix taking +X to `xa`, +Y to `ya`, +Z to their cross, then moving to `o` */
function frame(xa: Vector3, ya: Vector3, o: Vector3): Matrix {
  const za = Vector3.Cross(xa, ya).normalize();
  return Matrix.FromValues(xa.x, xa.y, xa.z, 0, ya.x, ya.y, ya.z, 0, za.x, za.y, za.z, 0, o.x, o.y, o.z, 1);
}

/** The workshop, with every part scaled about its joint: the whole beast by the rig scale, the head a size bigger again */
class Shop extends Workshop {
  readonly big = new Map<TransformNode, number>();
  put(joint: TransformNode, s: Stain, g: Geo, mx?: Matrix): void {
    const f = this.u * (this.big.get(joint) ?? 1);
    super.put(joint, s, g, (mx ?? Matrix.Identity()).multiply(Matrix.Scaling(f, f, f)));
  }
}

const cone = (r: number, h: number) => new Profile([[0, r], [h * 0.45, r * 0.75], [h, 0]]);

function build(ctx: DesignContext): void {
  const w = new Shop(ctx), b = ctx.body, m = ctx.m, u = w.u;
  const H = b.hip;
  const S = find(b.root, "raptorSkullPivot") ?? b.neck;
  const J = find(b.root, "raptorJawPivot") ?? S;
  w.big.set(S, 1.3);
  w.big.set(J, 1.3);

  // ---- the dart-barrel body, laid along the spine with the chest a touch high ----
  const BY = 0.1;
  const barrel = new Profile([[-0.5, 0.07], [-0.42, 0.14], [-0.2, 0.215], [0.05, 0.235], [0.25, 0.215], [0.42, 0.14], [0.5, 0.07]]);
  const BM = at(0, BY, 0, Math.PI / 2 - 0.12);
  w.put(H, w.maple, turn(barrel, 24, 3), BM);
  // enamel over the back and flanks, a wavy bare belly strip underneath (angle 0 is the belly)
  const bellyEdge = (a: number) => (Math.cos(a) > 0.82 ? 0.5 : -0.46 + 0.03 * Math.sin(a * 4 + 1));
  w.put(H, w.team, coat(barrel, bellyEdge, (a) => (Math.cos(a) > 0.82 ? 0.5 : 0.46 + 0.025 * Math.sin(a * 5)), 0.01, 32, 8), BM);
  // knurled grip grooves round the middle of the barrel: the dart's own rings, and a racing stripe of walnut lines
  for (const y of [-0.12, -0.04, 0.04, 0.12]) w.put(H, w.walnut, coat(barrel, k(y - 0.012), k(y + 0.012), 0.018, 24, 1), BM);
  // chips knocked out of the paint
  w.put(H, w.maple, blob(barrel, 0.2, 0.3, 0.04, 0.03, 0.016, 0.22, 0.25, 3), BM);
  w.put(H, w.maple, blob(barrel, -0.35, -0.3, 0.03, 0.035, 0.016, 0.22, 0.25, 5), BM);

  // ---- the tail: the dart's shaft out straight behind, a brass collar, and four big enamel flights ----
  const tailPts = [new Vector3(0, BY + 0.02, -0.4), new Vector3(0, BY + 0.06, -0.75), new Vector3(0, BY + 0.11, -1.05), new Vector3(0, BY + 0.15, -1.3)];
  w.put(H, w.maple, tube(tailPts, (t) => 0.12 - 0.08 * t, 12, 12));
  w.put(H, w.brass, tube([new Vector3(0, BY + 0.025, -0.52), new Vector3(0, BY + 0.035, -0.6)], k(0.115), 14));
  w.put(H, w.walnut, tube([new Vector3(0, BY + 0.13, -1.17), new Vector3(0, BY + 0.155, -1.34)], (t) => 0.05 - 0.02 * t, 10));
  const dir = tailPts[3].subtract(tailPts[2]).normalize();
  const flight: Pt[] = [[0, 0.02], [0.08, 0.06], [0.24, 0.27], [0.4, 0.3], [0.42, 0.26], [0.36, 0.02]];
  for (const phi of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const up = new Vector3(Math.sin(phi), Math.cos(phi), 0);
    const ra = up.subtract(dir.scale(Vector3.Dot(up, dir))).normalize();
    const o = Vector3.Lerp(tailPts[2], tailPts[3], 0.15);
    w.put(H, w.team, plate(flight, 0.022, 0.008), frame(dir, ra, o));
    // a walnut edge-line on each flight
    w.put(H, w.walnut, tube([o.add(dir.scale(0.24)).add(ra.scale(0.27)), o.add(dir.scale(0.4)).add(ra.scale(0.3))], k(0.016), 6));
  }

  // ---- little grabbing forearms tucked under the chest ----
  for (const sx of [-1, 1]) {
    const a0 = new Vector3(sx * 0.15, BY + 0.06, 0.3), a1 = new Vector3(sx * 0.19, BY - 0.06, 0.4), a2 = new Vector3(sx * 0.17, BY - 0.04, 0.5);
    w.ball(H, w.walnut, 0.05, a0.x, a0.y, a0.z, 10);
    w.put(H, w.maple, tube([a0, a1, a2], (t) => 0.04 - 0.012 * t, 8, 6));
    for (const dx of [-0.025, 0.025]) w.put(H, w.ivory, turn(cone(0.016, 0.07), 6, 1), at(a2.x + dx, a2.y, a2.z, Math.PI / 2 + 0.6));
  }

  // ---- the neck: an enamel post from the chest up into the head, a brass collar ----
  w.put(S, w.team, tube([new Vector3(0, -0.38, -0.24), new Vector3(0, -0.22, -0.14), new Vector3(0, -0.06, -0.04)], (t) => 0.13 - 0.03 * t, 12, 8));
  w.put(S, w.brass, tube([new Vector3(0, -0.27, -0.18), new Vector3(0, -0.22, -0.145)], k(0.13), 14));

  // ---- the head: the upper half of a clothes peg, long and flat, laid forward ----
  const top = new Profile([[-0.14, 0], [-0.11, 0.1], [-0.02, 0.135], [0.12, 0.125], [0.3, 0.09], [0.43, 0.06], [0.47, 0]]);
  const UM = at(0, 0.03, 0.02, Math.PI / 2, 0, 0, 1, 1, 0.72);
  w.put(S, w.oak, turn(top, 22, 3), UM);
  // enamel over the top of the head (angle PI is the top once laid), stopping before the nose
  w.put(S, w.team, coat(top, (a) => (Math.cos(a) < 0.15 ? -0.12 : 0.44), (a) => (Math.cos(a) < 0.15 ? 0.4 + 0.02 * Math.sin(a * 6) : 0.44), 0.01, 32, 6), UM);
  // eyes: angry slanted ink slits high on the sides, heavy walnut brows, a rouge cheek dab
  const rx = 0.12;
  for (const x of [-1, 1]) {
    const P = (d: number, y: number): Pt => [x * (Math.PI - d) * rx, y];
    w.put(S, w.ink, stroke(top, [P(1.0, 0.0), P(0.8, 0.06), P(0.58, 0.13)], leaf(0.05), 0.016, rx, 8), UM);
    w.put(S, w.walnut, stroke(top, [P(1.1, 0.06), P(0.8, 0.1), P(0.42, 0.13)], leaf(0.055), 0.026, rx, 8), UM);
    w.put(S, w.rouge, blob(top, x * (Math.PI / 2 + 0.15) * rx, 0.0, 0.035, 0.025, 0.008, rx), UM);
    // nostril dots near the tip
    w.put(S, w.ink, blob(top, x * (Math.PI - 0.45) * rx, 0.4, 0.012, 0.014, 0.008, rx), UM);
  }
  // the swept-back crest: three enamel blades streaming off the crown
  for (const [x, z, l] of [[0, -0.02, 0.26], [-0.06, -0.04, 0.2], [0.06, -0.04, 0.2]] as const) {
    w.put(S, w.team, tube([new Vector3(x, 0.1, z + 0.08), new Vector3(x * 1.3, 0.16, z - l * 0.4), new Vector3(x * 1.6, 0.17 + l * 0.15, z - l)], (t) => 0.035 * (1 - t * 0.85), 8, 8));
  }
  // the peg spring: a brass coil either side of the hinge, a walnut rivet through
  for (const x of [-1, 1]) {
    const coil = Array.from({ length: 25 }, (_, j) => {
      const th = (j / 24) * Math.PI * 2 * 3;
      return new Vector3(x * (0.1 + 0.017 * (j / 24) * 3), -0.03 + Math.cos(th) * 0.055, -0.05 + Math.sin(th) * 0.055);
    });
    w.put(S, w.brass, tube(coil, k(0.013), 6));
    w.put(S, w.walnut, tube([new Vector3(x * 0.08, -0.03, -0.05), new Vector3(x * 0.175, -0.03, -0.05)], k(0.025), 8));
  }
  // upper teeth: ivory pegs down both edges of the upper jaw
  for (const z of [0.06, 0.15, 0.24, 0.33]) for (const x of [-1, 1]) {
    const r = top.r(z) * 0.82;
    w.put(S, w.ivory, turn(cone(0.02, 0.06), 8, 1), at(x * r, -0.025, z + 0.02, Math.PI));
  }
  // a rouge palate between the teeth
  w.put(S, w.rouge, plate([[-0.08, -0.08], [0.08, -0.08], [0.05, 0.3], [-0.05, 0.3]], 0.012, 0.004), at(0, -0.02, 0.1, Math.PI / 2));

  // ---- the lower jaw: the peg's other half, thrown open on its pivot ----
  const jaw = new Profile([[-0.08, 0], [-0.05, 0.08], [0.1, 0.095], [0.28, 0.07], [0.4, 0.04], [0.43, 0]]);
  const JM = at(0, -0.035, 0.02, Math.PI / 2, 0, 0, 1, 1, 0.5).multiply(Matrix.RotationX(-0.28));
  w.put(J, w.maple, turn(jaw, 18, 2), JM);
  w.put(J, w.rouge, plate([[-0.06, -0.04], [0.06, -0.04], [0.035, 0.28], [-0.035, 0.28]], 0.01, 0.004), at(0, -0.012, 0.06, Math.PI / 2).multiply(Matrix.RotationX(-0.28)));
  for (const z of [0.1, 0.19, 0.28]) for (const x of [-1, 1]) {
    const p = Vector3.TransformCoordinates(new Vector3(x * jaw.r(z) * 0.75, 0.01, z), Matrix.RotationX(-0.28));
    w.put(J, w.ivory, turn(cone(0.018, 0.055), 8, 1), at(p.x, p.y, p.z, -0.28));
  }

  // ---- legs: fat drumstick thighs, a backward-bent shank, three clawed toes and a sickle claw ----
  for (const g of [{ hp: b.leftHip, kn: b.leftKnee, sx: -1 }, { hp: b.rightHip, kn: b.rightKnee, sx: 1 }]) {
    const T = m.thigh / u;
    const th = new Profile([[-T - 0.02, 0.07], [-T * 0.8, 0.12], [-T * 0.45, 0.165], [-0.12, 0.17], [0.02, 0.13], [0.1, 0]]);
    const TM = at(g.sx * 0.06, 0, 0.02);
    w.put(g.hp, w.maple, turn(th, 16, 3), TM);
    w.put(g.hp, w.walnut, coat(th, k(-T * 0.63), k(-T * 0.56), 0.016, 16, 1), TM);
    // knee ball, the shank raking back to a high ankle, then the long foot bone forward and down
    const K = g.kn, gy = -m.shin / u;
    w.peg(K, w.walnut, 0.08);
    const ank = new Vector3(0, -0.27, -0.15), ball = new Vector3(0, gy + 0.05, 0.04);
    w.put(K, w.maple, tube([new Vector3(0, 0, 0), new Vector3(0, -0.14, -0.08), ank], (t) => 0.072 - 0.015 * t, 10, 6));
    w.put(K, w.walnut, tube([new Vector3(0, -0.1, -0.055), new Vector3(0, -0.13, -0.073)], k(0.07), 10));
    w.ball(K, w.walnut, 0.06, ank.x, ank.y, ank.z, 10);
    w.put(K, w.oak, tube([ank, Vector3.Lerp(ank, ball, 0.5).add(new Vector3(0, 0, -0.01)), ball], (t) => 0.05 - 0.012 * t, 10, 6));
    w.ball(K, w.walnut, 0.05, ball.x, ball.y, ball.z, 10);
    // three toes splayed forward on the ground, each with an ivory claw
    for (const a of [-0.45, 0, 0.45]) {
      const tip = new Vector3(Math.sin(a) * 0.17, gy + 0.03, 0.04 + Math.cos(a) * 0.19);
      w.put(K, w.oak, tube([ball, Vector3.Lerp(ball, tip, 0.5).add(new Vector3(0, 0.015, 0)), tip], (t) => 0.036 - 0.01 * t, 8, 4));
      w.put(K, w.ivory, turn(cone(0.025, 0.08), 8, 1), at(tip.x, tip.y, tip.z, Math.PI / 2 + 0.35, a, 0));
    }
    // the raised sickle claw on the inner toe, and a heel spur
    const sk = Array.from({ length: 7 }, (_, j) => { const t = j / 6; return new Vector3(-g.sx * 0.05, gy + 0.08 + Math.sin(t * 2.2) * 0.1, 0.06 + t * 0.09 - t * t * 0.04); });
    w.put(K, w.ivory, tube(sk, (t) => 0.026 * (1 - t * 0.9), 8));
    w.put(K, w.ivory, turn(cone(0.02, 0.07), 6, 1), at(0, gy + 0.06, -0.02, -Math.PI / 2 - 0.3));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.2 }, build };
export default design;
