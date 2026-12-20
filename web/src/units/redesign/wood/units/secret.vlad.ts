import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, sides } from "../shop";

// The capstan hauler: a hulking dockside brute whose whole chest is a ship's capstan, a rope-wound drum with a broad
// enamel drumhead and four capstan bars jutting from it like a great wooden collar. He fishes for men: a long
// boathook with a cruel hook hanging off its head snags a far-off enemy, and the drum on his belly winds them in.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function hauler(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY, T = m.torso;
  const hemp: Stain = { mat: ctx.mat("wood", new Color3(0.86, 0.6, 0.3), { roughness: 0.7, emissive: new Color3(0.06, 0.035, 0.01) }), grain: 0.3 };

  // ---- the capstan: a flared foot, a waisted rope drum, a broad drumhead at the shoulders
  const cap = new Profile([
    [-0.22 * u, 0.26 * u], [-0.2 * u, 0.3 * u], [-0.13 * u, 0.3 * u], [-0.09 * u, 0.25 * u], [0.06 * u, 0.215 * u],
    [top * 0.5, 0.215 * u], [top - 0.15 * u, 0.235 * u], [top - 0.11 * u, 0.33 * u], [top - 0.08 * u, 0.37 * u],
    [top + 0.03 * u, 0.37 * u], [top + 0.06 * u, 0.33 * u], [top + 0.09 * u, 0.2 * u], [T, 0.13 * u],
  ]);
  w.put(b.torso, w.oak, turn(cap, 26, 3));
  // enamel: the drum under the rope and the whole drumhead
  w.put(b.torso, w.team, coat(cap, (a) => (-0.07 + 0.012 * Math.sin(a * 3)) * u, (a) => top + (0.075 + 0.008 * Math.sin(a * 5 + 1)) * u, 0.012 * u, 26, 6));
  // brass hoops on the foot and round the drumhead rims
  for (const [y0, y1] of [[-0.2, -0.14], [top / u - 0.1, top / u - 0.07], [top / u + 0.015, top / u + 0.045]]) w.put(b.torso, w.brass, coat(cap, k(y0 * u), k(y1 * u), 0.02 * u, 28, 1));
  // the rope wound round the drum: a fat helix in hemp
  const ropeY0 = 0.03 * u, ropeY1 = top - 0.2 * u, turns = 4.5;
  const helix: Vector3[] = [];
  for (let j = 0; j <= 72; j++) {
    const t = j / 72, y = ropeY0 + (ropeY1 - ropeY0) * t, a = t * turns * Math.PI * 2, r = cap.r(y) + 0.035 * u;
    helix.push(V(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  w.put(b.torso, hemp, tube(helix, k(0.034 * u), 6));
  // four capstan bars driven through the drumhead, jutting out on the diagonals
  const barY = top - 0.02 * u;
  for (const a of [45, 135, 225, 315]) {
    const r = a * (Math.PI / 180);
    const bar = new Profile([[0.2, 0.06], [0.4, 0.058], [0.68, 0.05], [0.72, 0.062], [0.77, 0.062], [0.79, 0.0]], u);
    const M = at(0, 0, 0, Math.PI / 2, 0, 0).multiply(Matrix.RotationY(r)).multiply(Matrix.Translation(0, barY, 0));
    w.put(b.torso, w.oak, turn(bar, 10, 2), M);
    w.put(b.torso, w.team, coat(bar, k(0.36 * u), k(0.68 * u), 0.006 * u, 10, 2), M);
    w.put(b.torso, w.brass, coat(bar, k(0.7 * u), k(0.79 * u), 0.004 * u, 10, 2), M);
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.16, 0], [-0.1, 0.16], [0, 0.2], [0.06, 0.19]], u), 18, 2));
  // a neck post rising out of the drumhead
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.1], [0.04, 0.12], [0.1, 0.11]], u), 16, 2), at(0, T - 0.06 * u, 0));

  // ---- the limbs: ape arms, short thick legs
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.135 * u, 0.1 * u, w.maple, w.walnut, 0.14 * u);
    const fa = w.limb(s.el, m.foreArm, 0.085 * u, 0.125 * u, w.maple, w.walnut, 0.1 * u);
    // leather bracers studded in brass, an enamel cuff
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.35), 0.014 * u, 14, 3));
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.88), k(-m.foreArm * 0.78), 0.022 * u, 14, 1));
    w.fist(s.ha, 0.125 * u, s.sx, w.maple);
    const th = w.limb(s.hp, m.thigh, 0.12 * u, 0.1 * u, w.walnut, w.walnut, 0.12 * u);
    w.put(s.hp, w.team, coat(th, (a) => -m.thigh * 0.95 + 0.01 * u * Math.sin(a * 3), k(-0.08 * u), 0.01 * u, 16, 4));
    w.limb(s.kn, m.shin - 0.06 * u, 0.1 * u, 0.09 * u, w.maple, w.walnut, 0.1 * u);
    w.clog(s.kn, 0.13 * u, 0.18 * u, 0.12 * u, w.leather, w.walnut);
  }

  // ---- the head: small for the size of him, all jaw, a knitted docker's cap
  const hu = u * 1.0;
  const head = new Profile([[-0.04, 0.06], [0.0, 0.12], [0.07, 0.15], [0.15, 0.145], [0.22, 0.12], [0.27, 0.06], [0.28, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  // the jaw: a big turned block pushed out under the face
  const jaw = new Profile([[-0.08, 0.0], [-0.07, 0.07], [-0.03, 0.12], [0.03, 0.13], [0.07, 0.1], [0.08, 0]], hu);
  const jM = at(0, 0.05 * hu, 0.06 * hu, 0, 0, Math.PI / 2, 1, 1.25, 0.95);
  w.put(b.neck, w.maple, turn(jaw, 18, 3), jM);
  // two tusk teeth up out of the underbite
  for (const x of [-1, 1]) w.put(b.neck, w.ivory, turn(new Profile([[0, 0.02], [0.03, 0.018], [0.05, 0]], hu), 8, 2), at(x * 0.06 * hu, 0.09 * hu, 0.17 * hu, -0.2));
  const rx = 0.15 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // one heavy brow straight across, small mean slits under it
  w.put(b.neck, w.ink, stroke(head, F([[-0.11, 0.17], [-0.05, 0.155], [0, 0.16], [0.05, 0.155], [0.11, 0.17]]), leaf(0.04 * hu), e, rx, 14));
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1347 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.135], [x * 0.055, 0.132], [x * 0.08, 0.137]]), leaf(0.014 * hu), e, rx, 6)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  // a flattened peg nose, broken once
  w.put(b.neck, w.maple, turn(new Profile([[0, 0.032], [0.03, 0.03], [0.05, 0]], hu), 10, 2), at(0.005 * hu, 0.115 * hu, head.r(0.115 * hu) - 0.012 * hu, Math.PI / 2 - 0.2, 0, -0.15));
  // a docker's kerchief knotted tight over the skull, its tails flying at the back
  w.put(b.neck, w.team, coat(head, (a) => (0.1 + 0.075 * Math.max(0, Math.cos(a)) + 0.012 * Math.sin(a * 5)) * hu, k(0.28 * hu), e * 2, 30, 6));
  const ky = 0.16 * hu, kz = -head.r(0.16 * hu) - 0.02 * hu;
  w.ball(b.neck, w.team, 0.04 * hu, 0, ky, kz, 10);
  // (parts of their own, lifted by his speed and sprung: render/unitLife.ts)
  for (const x of [-1, 1]) w.part(b.neck, "sway", V(0, ky, kz), { droop: 0, give: 0.2, limit: 0.9, side: x }, () => w.put(b.neck, w.team, tube([V(0, ky, kz), V(x * 0.05 * hu, ky - 0.06 * hu, kz - 0.06 * hu), V(x * 0.08 * hu, ky - 0.16 * hu, kz - 0.08 * hu)], (t) => (0.03 - 0.012 * t) * hu, 6, 8)));
  // a brass ring in one ear
  w.put(b.neck, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return V(-0.15 * hu, (0.07 + 0.03 * Math.cos(a)) * hu, 0.03 * Math.sin(a) * hu); }), k(0.008 * hu), 5));

  // ---- the boathook: a long walnut pole, a short brass point and a great hook hanging off its head
  const RH = b.rightHand, sx = -lr[1].sx;
  // (leant well forward in the fist: held straight up it the hook stood behind his shoulder at the guard, its butt at the enemy)
  const D = new Vector3(sx * 0.08, 1, 1.3).normalize();
  const align = Matrix.RotationAxis(Vector3.Cross(Vector3.Up(), D).normalize(), Math.acos(D.y));
  const pM = align.multiply(Matrix.Translation(0, 0, 0.11 * u));
  const L = 2.55;
  w.put(RH, w.brass, turn(new Profile([[-0.62, 0], [-0.6, 0.03], [-0.56, 0.045], [-0.5, 0.04]], u), 10, 2), pM);
  w.put(RH, w.walnut, turn(new Profile([[-0.5, 0.036], [0.4, 0.038], [1.3, 0.036], [L - 0.2, 0.034]], u), 10, 1), pM);
  w.put(RH, w.leather, coat(new Profile([[-0.2, 0.038], [0.2, 0.038]], u), k(-0.18 * u), k(0.16 * u), 0.008 * u, 10, 3), pM);
  // brass ferrules and a band of team ribbon under the head
  for (const y of [0.55, 1.45]) w.put(RH, w.brass, turn(new Profile([[y - 0.03, 0.048], [y + 0.03, 0.048]], u), 10, 1), pM);
  w.put(RH, w.team, turn(new Profile([[L - 0.55, 0.05], [L - 0.52, 0.06], [L - 0.3, 0.06], [L - 0.27, 0.05]], u), 12, 1), pM);
  // the socket, then a leaf point
  w.put(RH, w.brass, turn(new Profile([[L - 0.22, 0.04], [L - 0.18, 0.062], [L - 0.04, 0.05], [L, 0.04]], u), 10, 2), pM);
  w.put(RH, w.brass, turn(new Profile([[L, 0.03], [L + 0.06, 0.06], [L + 0.14, 0.05], [L + 0.28, 0]], u), 4, 3), pM);
  // hemp lashed on under the head: the line that winds back to his drum
  w.put(RH, hemp, tube(Array.from({ length: 41 }, (_, j) => { const t = j / 40, a = t * 6 * Math.PI * 2; return V(Math.sin(a) * 0.05 * u, (L - 0.8 + 0.22 * t) * u, Math.cos(a) * 0.05 * u); }), k(0.018 * u), 5), pM);
  // the hook: out of the socket, sweeping down and curling back up to a barbed tip
  const hk = [V(0, L - 0.1, 0), V(sx * 0.2, L - 0.07, 0), V(sx * 0.42, L - 0.18, 0), V(sx * 0.5, L - 0.42, 0), V(sx * 0.44, L - 0.64, 0), V(sx * 0.32, L - 0.7, 0), V(sx * 0.25, L - 0.58, 0)].map((v) => v.scale(u));
  w.put(RH, w.pewter, tube(hk, (t) => (0.07 - 0.042 * t) * u, 8, 30), pM);
  const tip = hk[hk.length - 1];
  w.put(RH, w.pewter, tube([tip, V(tip.x - sx * 0.035 * u, tip.y + 0.13 * u, 0)], (t) => (0.034 * (1 - t) + 0.002) * u, 6), pM);

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.45, bulk: 1.45, headSize: 0.8, armLength: 1.2, legLength: 0.95 }, build: hauler };
export default design;
