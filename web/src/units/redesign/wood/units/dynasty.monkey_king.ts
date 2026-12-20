import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, tail, sides, ballGeo } from "../shop";

// The champion acrobat: a slim tumbler toy at the head of his own troupe. Cloud-puff shoes for springing off, a scalloped
// gold collar with cloud epaulettes, and a gilded staff longer than two of him with enamel caps. On each shoulder stands a
// little peg-doll copy of himself, arms flung up, the first of the troupe ready to hop down and join the fight.

function champion(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const rh = b.rightHand;

  // the body: a slim spindle in an enamel jacket, a brass sash
  const chest = new Profile([[-0.1, 0.1], [0.0, 0.11], [0.12, 0.115], [0.26, 0.135], [0.35, 0.12], [0.42, 0.07], [0.46, 0.05]], u);
  w.put(b.torso, w.maple, turn(chest, 22, 3));
  w.put(b.torso, w.team, coat(chest, k(-0.08 * u), (a) => (0.36 + 0.012 * Math.sin(a * 5)) * u, 0.011 * u, 26, 7));
  w.put(b.torso, w.brass, coat(chest, (a) => (-0.02 + 0.008 * Math.sin(a * 2)) * u, (a) => (0.03 + 0.008 * Math.sin(a * 2)) * u, 0.02 * u, 24, 1));
  // the jacket's crossed front: an ivory lapel line
  const rxC = 0.12 * u;
  for (const x of [-1, 1]) w.put(b.torso, w.ivory, stroke(chest, [[x * 0.07 * u, 0.36 * u], [x * 0.03 * u, 0.2 * u], [x * -0.01 * u, 0.05 * u]], k(0.022 * u), 0.018 * u, rxC, 10));
  // a gold sun medallion on the chest
  w.put(b.torso, w.brass, turn(new Profile([[0, 0.075], [0.012, 0.08], [0.024, 0.06], [0.03, 0]], u), 16, 1), at(0, 0.2 * u, chest.r(0.2 * u) + 0.005 * u, Math.PI / 2));
  w.ball(b.torso, w.rouge, 0.028 * u, 0, 0.2 * u, chest.r(0.2 * u) + 0.03 * u, 8);
  // the gold cloud collar: a wide turned ruff with scalloped puffs round its rim
  const collar = new Profile([[top - 0.1 * u, 0.13 * u], [top - 0.06 * u, 0.2 * u], [top - 0.02 * u, 0.215 * u], [top + 0.02 * u, 0.17 * u], [top + 0.05 * u, 0.08 * u]]);
  w.put(b.torso, w.brass, turn(collar, 24, 2));
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2 + Math.PI / 8, r = 0.205 * u;
    w.ball(b.torso, w.brass, 0.045 * u, Math.sin(a) * r, top - 0.055 * u, Math.cos(a) * r, 6);
  }

  // a short flared tunic skirt over the hips, enamel with a brass hem
  const skirt = new Profile([[-0.2, 0.17], [-0.18, 0.18], [-0.1, 0.155], [0.0, 0.125], [0.06, 0.105]], u);
  w.put(b.hip, w.team, turn(skirt, 24, 2));
  w.put(b.hip, w.brass, coat(skirt, k(-0.2 * u), (a) => (-0.17 + 0.01 * Math.sin(a * 6)) * u, 0.01 * u, 26, 1));

  // his copies: two little peg dolls of himself standing on his shoulders, the first of the troupe
  const mini = (joint: TransformNode, M: Matrix, lean: number) => {
    const body = new Profile([[0, 0.1], [0.03, 0.11], [0.14, 0.085], [0.24, 0.07], [0.28, 0.05]], u);
    w.put(joint, w.team, turn(body, 10, 2), M);
    w.put(joint, w.brass, coat(body, k(0.0), k(0.03 * u), 0.008 * u, 10, 1), M);
    w.put(joint, w.brass, turn(new Profile([[0.22, 0.06], [0.24, 0.1], [0.27, 0.095], [0.29, 0.05]], u), 10, 1), M);
    const hd = new Profile([[0.27, 0.04], [0.3, 0.075], [0.36, 0.085], [0.42, 0.07], [0.46, 0]], u);
    const H = at(0, 0, 0, 0, 0, lean).multiply(M);
    w.put(joint, w.maple, turn(hd, 12, 2), H);
    w.put(joint, w.walnut, coat(hd, (a) => (Math.cos(a) > 0.3 ? 0.385 : 0.32) * u, k(0.46 * u), 0.004 * u, 14, 2), H);
    const hr = 0.085 * u;
    for (const x of [-1, 1]) w.put(joint, w.ink, stroke(hd, [[x * 0.012 * u, 0.36 * u], [x * 0.032 * u, 0.368 * u]], k(0.01 * u), 0.003 * u, hr, 4), H);
    w.put(joint, w.ink, stroke(hd, [[-0.022 * u, 0.33 * u], [0, 0.322 * u], [0.022 * u, 0.33 * u]], k(0.009 * u), 0.003 * u, hr, 6), H);
    w.put(joint, w.walnut, ballGeo(0.035 * u, 8), at(0, 0.47 * u, 0).multiply(H));
    w.put(joint, w.team, ballGeo(0.018 * u, 6), at(0, 0.51 * u, 0).multiply(H));
    // little arms flung up for balance
    for (const x of [-1, 1]) w.put(joint, w.maple, tube([new Vector3(x * 0.07 * u, 0.2 * u, 0), new Vector3(x * 0.14 * u, 0.26 * u, 0.01 * u), new Vector3(x * 0.18 * u, 0.36 * u, 0.02 * u)], (t) => (0.018 - 0.004 * t) * u, 6, 6), M);
  };

  for (const s of lr) {
    // a gold cloud epaulette on each shoulder: a cluster of puffs the copy stands on
    for (const [x, y, z, r] of [[0.2, 0.0, 0.0, 0.07], [0.28, -0.015, 0.04, 0.06], [0.28, -0.015, -0.04, 0.06], [0.35, -0.045, 0.0, 0.05]]) {
      w.ball(b.torso, w.brass, r * u, s.sx * x * u, top + y * u, z * u, 8);
    }
    mini(b.torso, at(s.sx * 0.3 * u, top + 0.02 * u, 0, 0, s.sx * 0.35, -s.sx * 0.22, 1.05), -s.sx * 0.15);
  }

  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.7, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.1], [0.02, 0.11], [0.05, 0.09]], u), 16, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.052 * u);
    const fa = w.limb(s.el, m.foreArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.042 * u);
    // gold bracers
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.55), 0.01 * u, 14, 2));
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.74), k(-m.foreArm * 0.66), 0.016 * u, 14, 1));
    w.fist(s.ha, 0.056 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.055 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.045 * u);
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.78), k(-m.shin * 0.45), 0.01 * u, 12, 2));
    w.put(s.kn, w.brass, coat(sh, k(-m.shin * 0.84), k(-m.shin * 0.78), 0.014 * u, 12, 1));
    // cloud shoes: an ivory clog with puffs round it for springing off
    w.clog(s.kn, 0.07 * u, 0.15 * u, 0.07 * u, w.ivory, w.brass);
    const y0 = -m.shin + 0.04 * u;
    for (const [x, z, r] of [[0, 0.17, 0.05], [0.055, 0.07, 0.045], [-0.055, 0.07, 0.045], [0, -0.03, 0.05]]) w.ball(s.kn, w.ivory, r * u, x * u, y0, z * u, 6);
  }

  // head: a round bead, a cheeky grin, eyes narrowed and tilted up, brows flying
  const hu = u * 1.18;
  w.put(b.neck, w.walnut, turn(new Profile([[-0.08, 0.05], [-0.02, 0.06], [0.03, 0.05]], u), 12, 2));
  const head = new Profile([[-0.03, 0.04], [0.0, 0.09], [0.07, 0.15], [0.15, 0.16], [0.24, 0.14], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.16 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // a walnut cap of hair, swept up off the brow
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.22 + 0.03 * Math.sin(a * 9) : 0.02 + 0.02 * Math.sin(a * 7)) * hu, k(0.31 * hu), e, 28, 4));
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1533 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.14], [x * 0.06, 0.15], [x * 0.095, 0.17]]), leaf(0.018 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.185], [x * 0.06, 0.19], [x * 0.11, 0.215]]), tail(0.03 * hu), e, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.06, 0.085], [-0.03, 0.062], [0.0, 0.056], [0.03, 0.062], [0.06, 0.085]]), leaf(0.022 * hu), e, rx, 12));
  // the topknot: a tall turned bun pinned through with a brass hairstick, a team bead on top
  const knot = new Profile([[0.28, 0.07], [0.32, 0.085], [0.38, 0.07], [0.4, 0.05], [0.44, 0.06], [0.48, 0.045], [0.5, 0]], hu);
  w.put(b.neck, w.walnut, turn(knot, 14, 2));
  w.put(b.neck, w.ivory, coat(knot, k(0.385 * hu), k(0.41 * hu), 0.006 * hu, 14, 1));
  w.put(b.neck, w.ivory, tube(line2(new Vector3(-0.17 * hu, 0.35 * hu, 0), new Vector3(0.17 * hu, 0.35 * hu, 0)), k(0.012 * hu), 6));
  for (const x of [-1, 1]) w.ball(b.neck, w.team, 0.025 * hu, x * 0.18 * hu, 0.35 * hu, 0, 8);
  w.ball(b.neck, w.team, 0.04 * hu, 0, 0.52 * hu, 0, 10);

  // the staff: a long gilded pole, enamel caps at both ends, walnut rings and a walnut grip
  const S = held(0, 0);
  const L0 = -1.05, L1 = 1.35;
  const staff = new Profile([[L0 - 0.025, 0], [L0, 0.05], [L0 + 0.2, 0.052], [L0 + 0.22, 0.038], [L1 - 0.22, 0.038], [L1 - 0.2, 0.052], [L1, 0.05], [L1 + 0.025, 0]], u);
  w.put(rh, w.brass, turn(staff, 10, 2), S);
  for (const [lo, hi] of [[L0 - 0.03, L0 + 0.1], [L1 - 0.1, L1 + 0.03]]) w.put(rh, w.team, coat(staff, k(lo * u), k(hi * u), 0.008 * u, 10, 2), S);
  for (const [lo, hi] of [[L0 + 0.22, L0 + 0.26], [L1 - 0.26, L1 - 0.22], [-0.14, 0.14]]) w.put(rh, w.walnut, coat(staff, k(lo * u), k(hi * u), 0.008 * u, 10, 2), S);
  w.finish();
}

const line2 = (a: Vector3, b: Vector3): Vector3[] => [a, b];
const held = (y: number, z: number): Matrix => Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(0, y, z));

const design: UnitDesign = { proportions: { scale: 1.22, bulk: 0.85, legLength: 1.1 }, build: champion };
export default design;
