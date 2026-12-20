import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, roundRect, sides } from "../shop";

// The chopping block: a towering woodsman whose body IS a sawn tree stump, bark and all, the sawn top showing its rings
// round his neck and a spare hatchet still bitten into it. Short bushy beard, bald dome, fists like mallets, and over
// his shoulder a felling axe with a head the size of a doorstop wedge: enamel cheeks, a bright steel bit.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function chopper(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the stump: wide, flaring into roots at the hip, sawn flat at the shoulders
  const st = new Profile([[-0.16 * u, 0.25 * u], [-0.13 * u, 0.235 * u], [-0.06 * u, 0.205 * u], [0.1 * u, 0.2 * u], [top * 0.7, 0.215 * u], [top - 0.04 * u, 0.225 * u], [top + 0.02 * u, 0.25 * u], [top + 0.05 * u, 0.255 * u], [top + 0.055 * u, 0]]);
  w.put(b.torso, w.oak, turn(st, 24, 3));
  // bark ridges running up the sides
  const rxS = 0.21 * u;
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2 + 0.2, x = a * rxS;
    w.put(b.torso, w.walnut, stroke(st, [[x, -0.14 * u], [x + 0.01 * u * Math.sin(j * 2.1), top * 0.4], [x - 0.008 * u, top + 0.03 * u]], leaf(0.026 * u), 0.008 * u, rxS, 8));
  }
  // the enamel: a broad dipped band round the trunk, wavy edges, with chips knocked off
  w.put(b.torso, w.team, coat(st, (a) => (-0.03 + 0.02 * Math.sin(a * 3 + 0.5) + 0.01 * Math.sin(a * 7)) * u, (a) => top - 0.13 * u + 0.015 * u * Math.sin(a * 4 + 1), 0.016 * u, 30, 8));
  w.put(b.torso, w.oak, blob(st, 0.12 * u, 0.2 * u, 0.04 * u, 0.025 * u, 0.02 * u, rxS, 0.25, 3));
  w.put(b.torso, w.oak, blob(st, -0.5 * u, 0.32 * u, 0.03 * u, 0.04 * u, 0.02 * u, rxS, 0.25, 7));
  // a broad leather belt with a brass buckle
  w.put(b.torso, w.leather, coat(st, k(-0.06 * u), k(-0.005 * u), 0.024 * u, 26, 1));
  w.put(b.torso, w.brass, plate(roundRect(0.1 * u, 0.08 * u, 0.02 * u, 2), 0.025 * u, 0.008 * u), at(0, -0.032 * u, st.r(-0.03 * u) + 0.03 * u));
  // the sawn top: an ivory face with walnut growth rings
  const face = new Profile([[0, 0.25], [0.01, 0.25], [0.012, 0]], u);
  const fM = at(0, top + 0.05 * u, 0);
  w.put(b.torso, w.ivory, turn(face, 24, 1), fM);
  for (const r of [0.07, 0.13, 0.18, 0.225]) w.put(b.torso, w.walnut, turn(new Profile([[0.011, r - 0.006], [0.013, r], [0.015, r - 0.006]], u), 24, 1), fM);
  // the spare hatchet bitten into the back of the stump top
  const hM = at(-0.07 * u, top + 0.04 * u, -0.12 * u, -0.5, 0.4, 0);
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.022], [0.3, 0.02], [0.32, 0.026], [0.34, 0]], u), 8, 1), hM);
  w.put(b.torso, w.pewter, plate([[0.0, -0.03], [0.13, -0.09], [0.15, 0.07], [0.0, 0.04]].map(([x, y]): Pt => [x * u, y * u]), 0.03 * u, 0.008 * u), at(0, 0.07 * u, 0, 0, Math.PI / 2, Math.PI / 2).multiply(hM));
  // roots: five gnarled oak lobes flaring out of the stump's foot over the hips
  for (let j = 0; j < 5; j++) {
    const a = ((j + 0.5) / 5) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    const r0 = st.r(-0.1 * u);
    w.put(b.torso, w.oak, tube([V(sn * r0 * 0.8, -0.04 * u, c * r0 * 0.8), V(sn * (r0 + 0.04 * u), -0.13 * u, c * (r0 + 0.04 * u)), V(sn * (r0 + 0.07 * u), -0.22 * u, c * (r0 + 0.07 * u))], (t) => (0.07 - 0.04 * t) * u, 8, 8));
  }
  // hip block
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0.05], [-0.1, 0.17], [0, 0.2], [0.06, 0.18]], u), 18, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.085 * u, 0.068 * u, w.maple, w.walnut, 0.095 * u);
    // a burl of a shoulder: a knotted oak cap
    w.put(s.sh, w.oak, turn(new Profile([[-0.08, 0.12], [-0.03, 0.135], [0.03, 0.12], [0.08, 0.07], [0.1, 0]], u), 16, 2), at(s.sx * 0.02 * u, 0, 0, 0, 0, -s.sx * 0.35));
    w.put(s.sh, w.team, coat(new Profile([[-0.08, 0.12], [-0.03, 0.135], [0.03, 0.12], [0.08, 0.07], [0.1, 0]], u), k(-0.06 * u), k(0.02 * u), 0.01 * u, 16, 2), at(s.sx * 0.02 * u, 0, 0, 0, 0, -s.sx * 0.35));
    const fa = w.limb(s.el, m.foreArm, 0.075 * u, 0.068 * u, w.maple, w.walnut, 0.078 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.35), 0.014 * u, 14, 3));
    w.fist(s.ha, 0.085 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.1 * u, 0.08 * u, w.oak, w.walnut, 0.105 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.082 * u, 0.07 * u, w.maple, w.walnut, 0.088 * u);
    // short walnut gaiters
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.88), (a) => -m.shin * (0.65 + 0.03 * Math.cos(a)), 0.012 * u, 14, 2));
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.1 * u, w.oak, w.walnut);
  }

  // ---- head: a bald dome, a heavy brow, a short bushy walnut beard
  const hu = u * 0.95;
  const head = new Profile([[-0.05, 0.05], [-0.01, 0.13], [0.07, 0.17], [0.16, 0.172], [0.24, 0.15], [0.3, 0.1], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // a short spade beard under the chin, sideburns up the cheeks, a walrus moustache
  w.put(b.neck, w.walnut, turn(new Profile([[-0.13, 0], [-0.1, 0.07], [-0.03, 0.105], [0.03, 0.1], [0.06, 0.07]], hu), 14, 2), at(0, 0.0, 0.085 * hu, 0.35, 0, 0, 1.15, 1, 0.8));
  for (const x of [-1, 1]) {
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.13, 0.15], [x * 0.14, 0.09], [x * 0.11, 0.03]]), leaf(0.05 * hu), e * 1.4, rx, 8));
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.0, 0.098], [x * 0.05, 0.095], [x * 0.085, 0.06], [x * 0.09, 0.03]]), (t) => (0.04 - 0.025 * t) * hu, e * 1.8, rx, 10));
  }
  for (const x of [-1, 1]) {
    // a bar of a brow and small slit eyes under it
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.015, 0.19], [x * 0.06, 0.2], [x * 0.11, 0.185]]), leaf(0.04 * hu), e * 1.5, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1587 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.158], [x * 0.06, 0.162], [x * 0.09, 0.156]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.125 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.13 * hu, 0.026 * hu, 0.024 * hu, e * 1.6, rx));

  // ---- the felling axe: a fat oak haft, a wedge head as big as his chest
  const hand = lr[1].ha;
  const grip = held(0, 0).multiply(Matrix.RotationX(0.5));
  const L = 1.05 * u;
  const haft = new Profile([[-0.22, 0], [-0.21, 0.05], [-0.18, 0.052], [-0.15, 0.04], [0.3, 0.042], [0.7, 0.048], [0.8, 0.05], [0.84, 0.03]], u);
  w.put(hand, w.oak, turn(haft, 12, 2), grip);
  w.put(hand, w.leather, coat(haft, k(-0.12 * u), k(0.14 * u), 0.008 * u, 12, 3), grip);
  w.put(hand, w.brass, coat(haft, k(-0.2 * u), k(-0.16 * u), 0.008 * u, 12, 1), grip);
  // the head, at the haft's end, its bit facing forward (+Z of the haft frame turned to the swing)
  const hy = L * 0.74;
  // wedge outline seen from the side: narrow at the eye, broad and straight-edged at the bit
  const wedge: Pt[] = [[-0.08, 0.09], [0.05, 0.11], [0.2, 0.17], [0.34, 0.23], [0.37, 0.2], [0.38, 0.0], [0.37, -0.2], [0.34, -0.23], [0.2, -0.17], [0.05, -0.11], [-0.08, -0.09], [-0.15, -0.085], [-0.15, 0.085]].map(([x, y]): Pt => [x * u, y * u]);
  // plate's face is +Z: lay it so the outline's x runs along the swing direction and its face looks sideways
  const headM = Matrix.RotationY(-Math.PI / 2).multiply(Matrix.Translation(0, hy, 0)).multiply(grip);
  w.put(hand, w.pewter, plate(wedge, 0.11 * u, 0.04 * u, (x) => 0), headM);
  const cheek: Pt[] = [[-0.04, 0.08], [0.05, 0.095], [0.2, 0.145], [0.29, 0.18], [0.29, -0.18], [0.2, -0.145], [0.05, -0.095], [-0.04, -0.08]].map(([x, y]): Pt => [x * u, y * u]);
  for (const z of [1, -1]) w.put(hand, w.team, plate(cheek, 0.02 * u, 0.008 * u), at(0, 0, z * 0.052 * u).multiply(headM));
  // brass rivets on the cheeks, an oak wedge showing at the eye top
  for (const z of [1, -1]) for (const [x, y] of [[0.02, 0.0], [0.15, 0.07], [0.15, -0.07]]) w.put(hand, w.brass, ballGeo(0.022 * u, 8), at(x * u, y * u, z * 0.064 * u).multiply(headM));
  w.put(hand, w.walnut, turn(new Profile([[0.84, 0.05], [0.88, 0.056], [0.9, 0]], u), 12, 1), grip);
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.4, bulk: 1.3, legLength: 1.12 }, build: chopper };
export default design;
