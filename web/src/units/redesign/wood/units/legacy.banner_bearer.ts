import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, ballGeo, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, roundRect, archDoor, sides } from "../shop";

// The banner bearer: a castle rook come to life. His body is the chess tower, battlements round his neck and a little
// arched door on his belly; he stands square on two broad brass-shod feet and plants a tall pole whose single long
// banner carries the same tower in ivory. Where he stands, the wall stands: the banner says "hold here".

function bannerBearer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the rook: a flared plinth, a straight tower, a corbelled top opening into battlements
  const T = top + 0.02 * u;
  const rook = new Profile([[-0.2 * u, 0.2 * u], [-0.18 * u, 0.225 * u], [-0.15 * u, 0.225 * u], [-0.12 * u, 0.19 * u], [-0.06 * u, 0.165 * u], [0.12 * u, 0.155 * u], [T - 0.1 * u, 0.158 * u], [T - 0.04 * u, 0.2 * u], [T, 0.215 * u], [T + 0.01 * u, 0.15 * u], [T + 0.015 * u, 0.08 * u]]);
  w.put(b.torso, w.oak, turn(rook, 22, 3));
  // the tower dipped in enamel between the plinth and the corbel, wandering edges
  w.put(b.torso, w.team, coat(rook, (a) => (-0.105 + 0.012 * Math.sin(a * 3 + 1)) * u, (a) => T - (0.115 - 0.012 * Math.sin(a * 4) - 0.006 * Math.sin(a * 9)) * u, 0.011 * u, 22, 6));
  w.put(b.torso, w.brass, coat(rook, k(-0.19 * u), k(-0.155 * u), 0.012 * u, 26, 2));
  w.put(b.torso, w.ivory, coat(rook, k(T - 0.03 * u), k(T - 0.005 * u), 0.008 * u, 26, 1));
  // masonry courses painted on in walnut, front and back
  for (const y of [0.02, 0.14]) w.put(b.torso, w.walnut, coat(rook, k((y - 0.004) * u), k((y + 0.004) * u), 0.014 * u, 22, 1));
  // the battlements: six merlons round the top
  const merlon = roundRect(0.09 * u, 0.11 * u, 0.012 * u, 2);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + Math.PI / 6, r = 0.185 * u;
    w.put(b.torso, w.oak, plate(merlon, 0.06 * u, 0.012 * u), at(Math.sin(a) * r, T + 0.045 * u, Math.cos(a) * r, 0, a));
    w.put(b.torso, w.ivory, plate(roundRect(0.075 * u, 0.035 * u, 0.008 * u, 2), 0.064 * u, 0.008 * u), at(Math.sin(a) * r, T + 0.08 * u, Math.cos(a) * r, 0, a));
  }
  // the little door on his belly, with a brass ring knocker, and an arrow slit on the back
  const dz = rook.r(0.03 * u);
  w.put(b.torso, w.walnut, plate(archDoor(0.11 * u, 0.15 * u, 0.04 * u), 0.03 * u, 0.008 * u, (x) => -(x * x * 2.6) / u), at(0, 0.035 * u, dz + 0.002 * u));
  w.put(b.torso, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return new Vector3(Math.sin(a) * 0.018 * u, 0.04 * u + Math.cos(a) * 0.018 * u, dz + 0.02 * u); }), k(0.005 * u), 5));
  w.put(b.torso, w.ink, plate(roundRect(0.025 * u, 0.12 * u, 0.012 * u, 2), 0.03 * u, 0.008 * u), at(0, 0.16 * u, -rook.r(0.16 * u) + 0.004 * u));
  w.put(b.torso, w.ink, plate(roundRect(0.07 * u, 0.022 * u, 0.01 * u, 2), 0.03 * u, 0.008 * u), at(0, 0.16 * u, -rook.r(0.16 * u) + 0.004 * u));
  w.put(b.hip, w.oak, turn(new Profile([[-0.14, 0], [-0.1, 0.12], [0.0, 0.15], [0.05, 0.12]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.06 * u);
    const fa = w.limb(s.el, m.foreArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.05 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.5), 0.012 * u, 14, 2));
    w.fist(s.ha, 0.06 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.068 * u, 0.056 * u, w.oak, w.walnut, 0.072 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.058 * u, 0.05 * u, w.maple, w.walnut, 0.06 * u);
    // greaves dipped in enamel, and broad flat feet shod in brass: he does not move
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.78), (a) => -m.shin * (0.32 + 0.03 * Math.sin(a * 3)), 0.01 * u, 14, 4));
    w.clog(s.kn, 0.1 * u, 0.17 * u, 0.08 * u, w.oak, w.brass);
  }

  // ---- head: square-jawed, set in the battlements; level slit eyes, a firm flat mouth, a walnut chin beard
  const hu = u * 1.1;
  const head = new Profile([[-0.03, 0.06], [0.0, 0.11], [0.06, 0.152], [0.17, 0.158], [0.26, 0.14], [0.32, 0.09], [0.345, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.155 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1523 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.028, 0.152], [x * 0.058, 0.155], [x * 0.088, 0.15]]), leaf(0.016 * hu), e, rx, 8)));
    // heavy level brows
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.018, 0.18], [x * 0.06, 0.186], [x * 0.1, 0.178]]), leaf(0.03 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.022 * hu, 0.018 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.04, 0.085], [0, 0.082], [0.04, 0.085]]), leaf(0.014 * hu), e, rx, 6));
  // the chin beard and close-cropped hair
  w.put(b.neck, w.walnut, coat(head, k(-0.035 * hu), (a) => (Math.cos(a) > 0.2 ? 0.065 - 0.02 * Math.cos(a) : 0.12) * hu, e, 30, 4));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.4 ? 0.24 : 0.16) * hu, k(0.345 * hu), e, 30, 4));
  // his helmet is the top of the tower: an enamel turret ring with ivory battlements
  const cap = new Profile([[0, 0.15], [0.015, 0.165], [0.05, 0.158], [0.1, 0.168], [0.11, 0.14], [0.112, 0.06], [0.115, 0]], hu);
  const capM = at(0, 0.27 * hu, -0.01 * hu, -0.1);
  w.put(b.neck, w.team, turn(cap, 24, 2), capM);
  w.put(b.neck, w.brass, coat(cap, k(0), k(0.02 * hu), 0.007 * hu, 24, 1), capM);
  const cren = roundRect(0.07 * hu, 0.075 * hu, 0.01 * hu, 2);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + Math.PI / 6, r = 0.142 * hu;
    w.put(b.neck, w.ivory, plate(cren, 0.045 * hu, 0.01 * hu), at(Math.sin(a) * r, 0.135 * hu, Math.cos(a) * r, 0, a).multiply(capM));
  }

  // ---- the standard: a tall pole with a brass spike at the foot, an acorn finial, one long banner on a short bar
  // his pose holds the fist up by the shoulder, forearm raised, so the hand's +Y points down: the pole is built up +Y and flipped
  const rh = lr[1];
  const L = 2.3 * u, r = 0.028 * u;
  const lean = Matrix.RotationX(0.06).multiply(Matrix.RotationZ(-rh.sx * 0.3));
  const P0 = Matrix.Translation(0, -L * 0.26, 0).multiply(lean).multiply(Matrix.RotationX(Math.PI));
  const pole = new Profile([[0, 0], [0.08 * u, r * 0.9], [0.1 * u, r * 1.1], [L * 0.5, r * 1.05], [L, r * 0.85]]);
  w.put(b.rightHand, w.oak, turn(pole, 10, 2), P0);
  w.put(b.rightHand, w.brass, coat(pole, k(0), k(0.12 * u), r * 0.2, 10, 2), P0);
  w.put(b.rightHand, w.team, coat(pole, k(L * 0.42), k(L * 0.46), r * 0.15, 10, 1), P0);
  // the acorn finial
  w.put(b.rightHand, w.brass, turn(new Profile([[0, r * 0.9], [0.03 * u, 0.045 * u], [0.06 * u, 0.06 * u], [0.1 * u, 0.04 * u], [0.13 * u, 0]]), 12, 2), at(0, L - 0.01 * u, 0).multiply(P0));
  // the cross bar: one banner, hanging outward from the pole
  const bw = 0.48 * u, bh = 0.78 * u, yb = L - 0.12 * u;
  w.put(b.rightHand, w.walnut, tube(line(new Vector3(-rh.sx * 0.03 * u, yb, 0), new Vector3(rh.sx * (bw + 0.06 * u), yb, 0)), k(0.018 * u), 8), P0);
  // knobs on the bar ends, set out past the tips so they sit on the bar rather than swallow it
  for (const x of [-0.05 * u, bw + 0.08 * u]) w.put(b.rightHand, w.brass, ballGeo(0.026 * u, 8), at(rh.sx * x, yb, 0).multiply(P0));
  // a long banner, swallow-tailed, with a gentle ripple
  const bx = rh.sx * (bw / 2 + 0.02 * u);
  const flag: Pt[] = [[-bw / 2, 0], [bw / 2, 0], [bw / 2, -bh], [0, -bh + 0.14 * u], [-bw / 2, -bh]];
  // the ripple grows down the cloth from a flat top edge, so it stays on the bar
  const wave = (x: number, y: number) => 0.03 * u * Math.min(1, -y / (0.3 * u)) * Math.sin((x / u) * 9 + (y / u) * 3);
  const FM = at(bx, yb - 0.01 * u, 0).multiply(P0);
  w.put(b.rightHand, w.team, plate(flag, 0.02 * u, 0.006 * u, wave), FM);
  // ivory hem and the tower device, both sides
  // (each a thin inlay half sunk into the cloth on each face, so it is fixed to it)
  const hem: Pt[] = [[-bw / 2 + 0.01 * u, -0.012 * u], [bw / 2 - 0.01 * u, -0.012 * u], [bw / 2 - 0.01 * u, -0.06 * u], [-bw / 2 + 0.01 * u, -0.06 * u]];
  for (const z of [-1, 1]) w.put(b.rightHand, w.ivory, plate(hem, 0.012 * u, 0.004 * u, wave), at(0, 0, z * 0.009 * u).multiply(FM));
  const tower: Pt[] = [[-0.09, -0.46], [0.09, -0.46], [0.07, -0.42], [0.06, -0.24], [0.1, -0.2], [0.1, -0.13], [0.06, -0.13], [0.06, -0.16], [0.02, -0.16], [0.02, -0.13], [-0.02, -0.13], [-0.02, -0.16], [-0.06, -0.16], [-0.06, -0.13], [-0.1, -0.13], [-0.1, -0.2], [-0.06, -0.24], [-0.07, -0.42]].map(([x, y]): Pt => [x * u * 1.45, (y + 0.03) * u * 1.45]);
  for (const z of [-1, 1]) w.put(b.rightHand, w.ivory, plate(tower, 0.012 * u, 0.004 * u, wave), at(0, 0, z * 0.009 * u).multiply(FM));

  w.finish();
}

const line = (a: Vector3, c: Vector3): Vector3[] => [a, c];

const design: UnitDesign = { proportions: { bulk: 1.05, legLength: 0.95 }, build: bannerBearer };
export default design;
