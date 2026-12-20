import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, roundRect, sides } from "../shop";

// The bard: a little toy drummer, all drum. A tin-toy marching drum hung on his belly a size too big for him, two
// knobbly sticks, eyes shut and mouth wide open in song. Plain wood, small, no armour: the cheapest thing on the field.

function bard(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // a plain smock, turned like a peg, dipped in enamel to just under the arms
  const smock = new Profile([[-0.12, 0.11], [-0.09, 0.135], [0.0, 0.15], [0.12, 0.145], [0.24, 0.12], [0.32, 0.11], [0.37, 0.085], [0.41, 0.06]], u);
  w.put(b.torso, w.oak, turn(smock, 22, 3));
  w.put(b.torso, w.team, coat(smock, (a) => (-0.11 + 0.012 * Math.sin(a * 3 + 1)) * u, (a) => (0.25 + 0.015 * Math.sin(a * 4) + 0.01 * Math.sin(a * 9)) * u, 0.011 * u, 26, 7));
  w.put(b.torso, w.maple, blob(smock, -0.2 * u, 0.12 * u, 0.025 * u, 0.02 * u, 0.016 * u, 0.15 * u, 0.25, 3));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.1], [0.02, 0.12], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [-m.shoulderX * 0.7, 0.045 * u], [0, 0.045 * u], [m.shoulderX * 0.7, 0.045 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the drum: hung low on the belly, heads up and down, laced with zig-zag cords
  const dy = 0.02 * u, dz = 0.22 * u, dr = 0.2 * u, dh = 0.18 * u;
  const shell = new Profile([[-dh / 2, dr * 0.96], [-dh / 2 + 0.012 * u, dr], [dh / 2 - 0.012 * u, dr], [dh / 2, dr * 0.96]]);
  const dM = at(0, dy, dz, 0.18);
  w.put(b.torso, w.team, turn(shell, 26, 1), dM);
  // walnut hoops and ivory heads
  for (const sy of [-1, 1]) {
    w.put(b.torso, w.walnut, tube(Array.from({ length: 27 }, (_, j) => { const a = (j / 26) * Math.PI * 2; return new Vector3(Math.sin(a) * (dr + 0.006 * u), sy * (dh / 2 - 0.004 * u), Math.cos(a) * (dr + 0.006 * u)); }), k(0.016 * u), 6), dM);
    w.put(b.torso, w.ivory, turn(new Profile([[-0.004 * u, dr * 0.99], [0.004 * u, dr * 0.99]]), 26, 1), at(0, sy * (dh / 2 + 0.002 * u), 0).multiply(dM));
  }
  // the cords
  const cords: Vector3[] = [];
  const n = 14;
  for (let j = 0; j <= n; j++) {
    const a = (j / n) * Math.PI * 2, y = (j % 2 ? -1 : 1) * (dh / 2 - 0.02 * u), r = dr + 0.008 * u;
    cords.push(new Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  w.put(b.torso, w.ivory, tube(cords, k(0.008 * u), 5), dM);
  // the strap over the shoulder, crossing the back
  const ls = sides(ctx)[0].sx;
  w.put(b.torso, w.leather, tube([
    new Vector3(-ls * 0.12 * u, dy + 0.05 * u, dz - 0.04 * u), new Vector3(-ls * 0.1 * u, 0.2 * u, 0.14 * u), new Vector3(ls * 0.05 * u, top - 0.02 * u, 0.1 * u),
    new Vector3(ls * 0.08 * u, top + 0.025 * u, 0), new Vector3(ls * 0.05 * u, top - 0.04 * u, -0.1 * u), new Vector3(-ls * 0.06 * u, 0.15 * u, -0.14 * u),
    new Vector3(-ls * 0.14 * u, 0.0, -0.11 * u), new Vector3(-ls * 0.16 * u, dy, 0.05 * u),
  ], k(0.016 * u), 6, 30));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.052 * u);
    // puffed sleeves
    w.put(s.sh, w.team, turn(new Profile([[-0.12, 0.06], [-0.07, 0.085], [0.0, 0.08], [0.04, 0.05], [0.06, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    w.limb(s.el, m.foreArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.042 * u);
    w.fist(s.ha, 0.054 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.054 * u, 0.044 * u, w.oak, w.walnut, 0.06 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.048 * u);
    // rolled-down stockings
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.86), (a) => -m.shin * (0.5 + 0.03 * Math.sin(a * 3)), 0.006 * u, 12, 3));
    w.clog(s.kn, 0.066 * u, 0.13 * u, 0.075 * u, w.oak, w.walnut);
    // a drumstick in each fist: a turned maple stick with a ball tip
    const stick = new Profile([[-0.07, 0], [-0.06, 0.02], [0.1, 0.018], [0.36, 0.013], [0.38, 0.03], [0.41, 0.038], [0.45, 0.03], [0.465, 0]], u);
    const sM = held(0, 0).multiply(Matrix.RotationX(0.35));
    w.put(s.ha, w.maple, turn(stick, 10, 2), sM);
    w.put(s.ha, w.team, coat(stick, k(0.37 * u), k(0.465 * u), 0.006 * u, 10, 2), sM);
  }

  // head: a big bead with a walnut mop, eyes shut, mouth open in song
  const hu = u * 1.22;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.165], [0.15, 0.18], [0.24, 0.155], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.215 + 0.025 * Math.abs(Math.sin(a * 6)) : 0.05 + 0.02 * Math.sin(a * 5)) * hu, k(0.33 * hu), 0.012 * hu, 40, 5));
  // a cowlick: a little turned flame of hair
  w.put(b.neck, w.walnut, turn(new Profile([[0, 0.04], [0.04, 0.035], [0.09, 0.015], [0.11, 0]], hu), 10, 2), at(0.02 * hu, 0.31 * hu, 0.02 * hu, 0.2, 0, -0.5));
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // shut eyes, curved up: lost in the tune
    w.part(b.neck, "eyes", new Vector3(0, 0.1507 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.145], [x * 0.06, 0.162], [x * 0.09, 0.145]]), leaf(0.018 * hu), e, rx, 10)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.19], [x * 0.065, 0.2], [x * 0.1, 0.192]]), leaf(0.014 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.1 * hu, 0.028 * hu, 0.022 * hu, e * 0.7, rx));
  }
  // the open singing mouth
  w.put(b.neck, w.ink, blob(head, 0, 0.065 * hu, 0.03 * hu, 0.036 * hu, e, rx));
  w.put(b.neck, w.rouge, blob(head, 0, 0.055 * hu, 0.018 * hu, 0.014 * hu, e * 1.5, rx));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.9 }, build: bard };
export default design;
