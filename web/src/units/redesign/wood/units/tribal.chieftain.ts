import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, tail, sides } from "../shop";

// The chieftain: a broad barrel of a man wearing his whole tribe's totem pole as a hat - two carved enamel faces
// stacked up on his head under a spread thunder-wing - with a huge walnut beard, a team mantle over his shoulders and a
// fat brass crescent axe in each fist. The biggest, loudest thing in the tribe.

/** A broad crescent axe blade seen face on: the haft runs up +Y at x = 0, the blade sweeps out +X to a curved edge */
const crescent = (s: number): Pt[] => {
  const out: Pt[] = [[0.0, -0.06], [0.08, -0.07], [0.16, -0.14], [0.2, -0.17]];
  for (let j = 0; j <= 10; j++) { const a = -0.95 + (j / 10) * 1.9; out.push([0.12 + Math.cos(a) * 0.17, Math.sin(a) * 0.2]); }
  out.push([0.2, 0.17], [0.16, 0.14], [0.08, 0.07], [0.0, 0.06]);
  return out.map(([x, y]): Pt => [x * s, y * s]);
};

function chieftain(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a barrel chest
  const ch = new Profile([[-0.12 * u, 0.16 * u], [-0.06 * u, 0.19 * u], [0.06 * u, 0.215 * u], [0.18 * u, 0.225 * u], [top - 0.05 * u, 0.215 * u], [top + 0.02 * u, 0.17 * u], [top + 0.07 * u, 0.08 * u]]);
  w.put(b.torso, w.maple, turn(ch, 26, 3));
  // a painted sun on the chest
  const rxC = 0.22 * u;
  w.put(b.torso, w.ivory, blob(ch, 0, 0.12 * u, 0.06 * u, 0.06 * u, 0.012 * u, rxC));
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2;
    w.put(b.torso, w.ivory, stroke(ch, [[Math.cos(a) * 0.08 * u, 0.12 * u + Math.sin(a) * 0.08 * u], [Math.cos(a) * 0.12 * u, 0.12 * u + Math.sin(a) * 0.12 * u]], tail(0.03 * u), 0.012 * u, rxC, 4));
  }
  // the mantle: an enamel cape over the shoulders, ragged hem, ivory border, brass studs
  const mant = new Profile([[0.0, m.shoulderX + 0.06 * u], [0.06 * u, m.shoulderX + 0.065 * u], [top - 0.03 * u, m.shoulderX + 0.055 * u], [top + 0.04 * u, m.shoulderX * 0.8], [top + 0.09 * u, 0.12 * u]]);
  const hem = (a: number) => 0.1 * u + (top - 0.16 * u) * ((1 + Math.cos(a)) / 2) ** 2 + 0.035 * u * Math.abs(Math.sin(a * 6));
  w.put(b.torso, w.team, coat(mant, hem, k(top + 0.09 * u), 0.0, 48, 8));
  w.put(b.torso, w.ivory, coat(mant, (a) => hem(a) + 0.03 * u, (a) => hem(a) + 0.055 * u, 0.008 * u, 48, 2));
  // a heavy brass torque at the throat
  w.put(b.torso, w.brass, tube(Array.from({ length: 21 }, (_, j) => { const a = (j / 20) * Math.PI * 2; return new Vector3(Math.sin(a) * 0.13 * u, top + 0.08 * u - 0.03 * u * Math.max(0, Math.cos(a)), Math.cos(a) * 0.13 * u); }), k(0.025 * u), 8));
  // belt with a big brass sun buckle, enamel kilt of tabs
  w.put(b.torso, w.leather, coat(ch, k(-0.1 * u), k(-0.04 * u), 0.016 * u, 24, 2));
  w.put(b.torso, w.brass, turn(new Profile([[0, 0.065], [0.015, 0.07], [0.03, 0.05], [0.035, 0]], u), 16, 1), at(0, -0.07 * u, ch.r(-0.07 * u) + 0.012 * u, Math.PI / 2));
  const skirt = new Profile([[-0.24, 0.2], [-0.14, 0.19], [-0.04, 0.18], [0.0, 0.17]], u);
  w.put(b.hip, w.team, coat(skirt, (a) => (-0.24 + 0.07 * Math.abs(Math.sin(a * 5))) * u, k(0.0), 0.005 * u, 40, 3));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.08, 0.15], [0.02, 0.17], [0.05, 0.16]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.075 * u], [0, 0.07 * u], [m.shoulderX * 0.7, 0.075 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.08 * u, 0.066 * u, w.maple, w.walnut, 0.09 * u);
    // a brass band high on each upper arm
    w.put(s.sh, w.brass, turn(new Profile([[-0.11, 0.08], [-0.095, 0.086], [-0.065, 0.085], [-0.05, 0.078]], u), 14, 1));
    const fa = w.limb(s.el, m.foreArm, 0.072 * u, 0.062 * u, w.maple, w.walnut, 0.072 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.45), 0.012 * u, 14, 3));
    w.fist(s.ha, 0.082 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.09 * u, 0.075 * u, w.oak, w.walnut, 0.095 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.072 * u, 0.062 * u, w.maple, w.walnut, 0.075 * u);
    for (let j = 0; j < 2; j++) w.put(s.kn, w.brass, coat(sh, k(-m.shin * (0.72 - j * 0.1)), k(-m.shin * (0.69 - j * 0.1)), 0.008 * u, 12, 1));
    w.clog(s.kn, 0.1 * u, 0.16 * u, 0.09 * u, w.maple, w.walnut);
  }

  // head: a wide heavy bead, scowling, under a brass coronet, a great spade beard
  const hu = u * 1.05;
  const head = new Profile([[-0.04, 0.06], [0.0, 0.13], [0.06, 0.18], [0.14, 0.18], [0.22, 0.16], [0.27, 0.12], [0.3, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.165], [x * 0.06, 0.18], [x * 0.12, 0.2]]), leaf(0.04 * hu), e, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.147 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.145], [x * 0.06, 0.15], [x * 0.09, 0.146]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.team, stroke(head, F([[x * 0.06, 0.12], [x * 0.14, 0.12]]), leaf(0.02 * hu), e * 1.2, rx, 6));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.004, 0.085], [x * 0.06, 0.09], [x * 0.12, 0.06], [x * 0.15, 0.02]]), tail(0.06 * hu), e * 1.3, rx, 14));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.11 * hu, 0.03 * hu, 0.026 * hu, e * 1.6, rx));
  const beard = new Profile([[-0.26, 0], [-0.22, 0.045], [-0.12, 0.085], [-0.02, 0.105], [0.03, 0.09], [0.06, 0]], hu);
  const beardM = at(0, 0.03 * hu, 0.12 * hu, -0.35, 0, 0, 1.1, 1, 0.7);
  w.put(b.neck, w.walnut, turn(beard, 16, 2), beardM);
  w.put(b.neck, w.brass, coat(beard, k(-0.18 * hu), k(-0.15 * hu), 0.01 * hu, 14, 1), beardM);
  w.put(b.neck, w.brass, coat(head, k(0.22 * hu), k(0.255 * hu), 0.012 * hu, 24, 2));

  // the totem: two carved drums stacked on his crown, each with a painted face, under a spread thunder-wing
  const drum = (r: number, h: number) => new Profile([[0, r * 0.9], [h * 0.08, r], [h * 0.92, r], [h, r * 0.9]]);
  const d1 = drum(0.175 * hu, 0.17 * hu), d1M = at(0, 0.27 * hu, -0.01 * hu);
  const d2 = drum(0.15 * hu, 0.15 * hu), d2M = at(0, 0.44 * hu, -0.01 * hu);
  w.put(b.neck, w.team, turn(d1, 22, 1), d1M);
  w.put(b.neck, w.oak, turn(d2, 20, 1), d2M);
  w.put(b.neck, w.walnut, turn(new Profile([[0, 0.19], [0.015, 0.2], [0.03, 0.185]], hu), 20, 1), at(0, 0.425 * hu, -0.01 * hu));
  const face = (f: Profile, r: number, M: Matrix, eye: typeof w.ivory, back: boolean) => {
    for (const c of back ? [0, Math.PI * r] : [0]) {
      for (const x of [-1, 1]) {
        w.put(b.neck, eye, stroke(f, [[c + x * 0.025 * hu, 0.11 * hu], [c + x * 0.06 * hu, 0.12 * hu], [c + x * 0.095 * hu, 0.105 * hu]], leaf(0.03 * hu), 0.01 * hu, r, 8), M);
      }
      w.put(b.neck, eye, stroke(f, [[c - 0.06 * hu, 0.045 * hu], [c, 0.03 * hu], [c + 0.06 * hu, 0.045 * hu]], leaf(0.03 * hu), 0.01 * hu, r, 10), M);
    }
  };
  face(d1, 0.175 * hu, d1M, w.ivory, true);
  face(d2, 0.15 * hu, d2M, w.ink, true);
  // a beak-less wing: a broad fan of enamel feathers spread across the top, ivory tips
  const wy = 0.6 * hu;
  for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) {
    const a = sx * (0.22 + j * 0.34), L = (0.46 - j * 0.05) * hu;
    const fM = at(0, 0, 0, 0, 0, -a).multiply(Matrix.Translation(sx * 0.03 * hu, wy, -0.01 * hu));
    const fp: Pt[] = [[0, 0], [0.05 * hu, 0.06 * hu], [0.065 * hu, L * 0.7], [0.04 * hu, L], [-0.04 * hu, L], [-0.065 * hu, L * 0.7], [-0.05 * hu, 0.06 * hu]];
    w.put(b.neck, w.team, plate(fp, 0.03 * hu, 0.01 * hu), fM);
    w.put(b.neck, w.ivory, plate([[0.066 * hu, L * 0.68], [0.042 * hu, L * 1.01], [-0.042 * hu, L * 1.01], [-0.066 * hu, L * 0.68]], 0.036 * hu, 0.008 * hu), fM);
  }
  w.put(b.neck, w.team, plate([[0, 0.22 * hu], [0.05 * hu, 0.08 * hu], [0.04 * hu, 0], [-0.04 * hu, 0], [-0.05 * hu, 0.08 * hu]], 0.03 * hu, 0.01 * hu), at(0, wy, -0.01 * hu));
  w.ball(b.neck, w.brass, 0.05 * hu, 0, wy, 0.0, 12);

  // two brass crescent axes, one in each fist
  const axe = (joint: TransformNode, M: Matrix) => {
    const haft = new Profile([[-0.16, 0], [-0.15, 0.04], [-0.12, 0.045], [-0.1, 0.034], [0.3, 0.036], [0.62, 0.04], [0.7, 0.04], [0.72, 0.025]], u);
    w.put(joint, w.oak, turn(haft, 10, 2), M);
    w.put(joint, w.leather, coat(haft, k(-0.09 * u), k(0.1 * u), 0.008 * u, 10, 3), M);
    w.put(joint, w.brass, coat(haft, k(0.3 * u), k(0.33 * u), 0.008 * u, 10, 1), M);
    // the socket: a walnut collar the blade is driven through
    const sock = new Profile([[0.48, 0.05], [0.5, 0.062], [0.66, 0.062], [0.68, 0.05]], u);
    w.put(joint, w.walnut, turn(sock, 12, 1), M);
    const bM = at(0.04 * u, 0.57 * u, 0).multiply(M);
    w.put(joint, w.brass, plate(crescent(1.9 * u), 0.04 * u, 0.014 * u), bM);
    for (const z of [1, -1]) w.put(joint, w.team, plate(crescent(1.9 * u).map(([x, y]): Pt => [x * 0.62 + 0.0 * u, y * 0.6]), 0.012 * u, 0.004 * u), at(0.0, 0, z * 0.02 * u).multiply(bM));
    // a brass spike on the back of the head
    w.put(joint, w.brass, turn(new Profile([[0, 0.035], [0.05, 0.028], [0.11, 0]], u), 8, 1), at(-0.05 * u, 0.57 * u, 0, 0, 0, Math.PI / 2).multiply(M));
  };
  for (const s of lr) axe(s.ha, Matrix.RotationY(s.sx * Math.PI / 2).multiply(held(0, 0)).multiply(Matrix.RotationX(0.5)).multiply(Matrix.RotationY(s.sx * 0.45)));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.28, bulk: 1.3, legLength: 0.85 }, build: chieftain };
export default design;
