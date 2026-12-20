import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, held, onSurface, Workshop, k, leaf, sides } from "../shop";

// The protector: a timid little fellow who has turned himself into a tortoise. A giant calabash bowl held face-out in
// front of him, a second one strapped on his back for a shell, both dipped in team enamel and painted with ivory
// zig-zags. Only his worried eyes peek over the rim; all he fights with is a wooden ladle.

function protector(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // a plump little peg of a body
  const body = new Profile([[-0.12, 0.14], [-0.08, 0.165], [0.04, 0.175], [0.18, 0.16], [0.3, 0.13], [0.37, 0.1], [0.42, 0.06]], u);
  w.put(b.torso, w.oak, turn(body, 22, 3));
  w.put(b.torso, w.ivory, coat(body, (a) => (0.2 + 0.01 * Math.sin(a * 6)) * u, k(0.3 * u), 0.008 * u, 24, 3));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.13, 0.12], [-0.1, 0.15], [-0.02, 0.15], [0.05, 0.12]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.038 * u], [-m.shoulderX * 0.7, 0.048 * u], [0, 0.048 * u], [m.shoulderX * 0.7, 0.048 * u], [m.shoulderX, 0.038 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the back shell: a big calabash dome strapped on, enamel with an ivory zig-zag ring and a brass knob
  const R = 0.34 * u, d = 0.2 * u;
  const dome = new Profile([[0, R * 0.92], [0.02 * u, R], [d * 0.45, R * 0.86], [d * 0.8, R * 0.55], [d, 0]]);
  const backM = at(0, 0.13 * u, -0.13 * u, -Math.PI / 2 - 0.12);
  w.put(b.torso, w.team, turn(dome, 28, 3), backM);
  w.put(b.torso, w.maple, coat(dome, k(-0.0), k(0.022 * u), 0.006 * u, 28, 1), backM);
  zigzag(w, b.torso, dome, 0.09 * u, 0.035 * u, R, backM);
  w.put(b.torso, w.brass, turn(new Profile([[-0.01, 0.04], [0.02, 0.045], [0.04, 0.03], [0.05, 0]], u), 12, 2), at(0, d - 0.01 * u, 0).multiply(backM));
  // straps over the shoulders
  for (const sx of [-1, 1]) w.put(b.torso, w.leather, tube([
    new Vector3(sx * 0.1 * u, 0.0, -0.16 * u), new Vector3(sx * 0.11 * u, top - 0.04 * u, -0.12 * u), new Vector3(sx * 0.1 * u, top + 0.03 * u, -0.01 * u),
    new Vector3(sx * 0.1 * u, top - 0.06 * u, 0.12 * u), new Vector3(sx * 0.06 * u, 0.06 * u, 0.17 * u),
  ], k(0.015 * u), 6, 16));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.056 * u);
    const fa = w.limb(s.el, m.foreArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.046 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.75), k(-m.foreArm * 0.55), 0.01 * u, 12, 2));
    w.fist(s.ha, 0.056 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.06 * u, 0.05 * u, w.oak, w.walnut, 0.066 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.052 * u, 0.045 * u, w.maple, w.walnut, 0.054 * u);
    w.clog(s.kn, 0.075 * u, 0.13 * u, 0.08 * u, w.oak, w.walnut);
  }

  // head: a round bead with a worried look, a little bowl-cut cap of hair
  const hu = u * 1.15;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.165], [0.15, 0.178], [0.24, 0.152], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.2 : 0.09) * hu, k(0.32 * hu), 0.012 * hu, 32, 4));
  const rx = 0.178 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // brows tipped up in the middle: worried
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.185], [x * 0.06, 0.18], [x * 0.1, 0.165]]), leaf(0.02 * hu), e, rx, 8));
    // little round-bottomed eyes looking up and out
    w.part(b.neck, "eyes", new Vector3(0, 0.146 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.035, 0.15], [x * 0.058, 0.138], [x * 0.08, 0.15]]), leaf(0.018 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  // a small wobbly mouth
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.07], [-0.01, 0.078], [0.01, 0.07], [0.03, 0.078]]), leaf(0.012 * hu), e, rx, 10));
  // a feather sticking up at the back, so he can be found
  w.put(b.neck, w.ivory, tube([new Vector3(0.03 * hu, 0.28 * hu, -0.1 * hu), new Vector3(0.06 * hu, 0.4 * hu, -0.16 * hu), new Vector3(0.1 * hu, 0.5 * hu, -0.24 * hu)], (t) => 0.03 * hu * Math.sin(0.2 + t * 2.6), 6, 10));

  // the front shield: a huge calabash bowl, convex side out
  const SR = 0.4 * u, sd = 0.2 * u;
  const bowl = new Profile([[-sd, 0], [-sd * 0.8, SR * 0.55], [-sd * 0.45, SR * 0.86], [-0.02 * u, SR], [0, SR * 0.92]]);
  const lx = sides(ctx)[0].sx;
  const M = Matrix.RotationX(-Math.PI / 2 + 0.12).multiply(Matrix.Translation(-lx * 0.13 * u, -m.foreArm * 0.45, 0.1 * u));
  w.put(b.leftElbow, w.team, turn(bowl, 30, 3), M);
  w.put(b.leftElbow, w.maple, coat(bowl, k(-0.022 * u), k(0), 0.006 * u, 30, 1), M);
  zigzag(w, b.leftElbow, bowl, -0.1 * u, 0.04 * u, SR, M, true);
  w.put(b.leftElbow, w.brass, turn(new Profile([[-0.06, 0], [-0.05, 0.05], [-0.02, 0.06], [0.0, 0.05]], u), 14, 2), at(0, -sd + 0.0, 0).multiply(M));

  // right hand: a little wooden ladle
  const ladle = new Profile([[-0.1, 0], [-0.09, 0.02], [0.3, 0.016], [0.33, 0.02]], u);
  const lM = held(0, 0).multiply(Matrix.RotationX(0.5));
  w.put(b.rightHand, w.maple, turn(ladle, 8, 2), lM);
  w.put(b.rightHand, w.oak, turn(new Profile([[0, 0.02], [0.03, 0.06], [0.06, 0.068], [0.07, 0.06]], u), 12, 2), at(0, 0.33 * u, 0.02 * u, Math.PI / 2).multiply(lM));
  w.finish();
}

/** an ivory zig-zag band painted round a bowl */
function zigzag(w: Workshop, j: import("@babylonjs/core").TransformNode, f: Profile, y: number, amp: number, R: number, M: Matrix, flip = false): void {
  const n = 12, pts: Pt[] = [];
  const rx = R;
  for (let q = 0; q <= n * 2; q++) pts.push([(q / (n * 2)) * Math.PI * 2 * rx, y + (q % 2 ? amp : -amp) * (flip ? -1 : 1) * 0.5]);
  w.put(j, w.ivory, stroke(f, pts, k(0.03 * w.u), 0.012 * w.u, rx, 96), M);
}

void onSurface;

const design: UnitDesign = { proportions: { scale: 0.95, legLength: 0.92 }, build: protector };
export default design;
