import { Color3, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, line, plate, stroke, blob, at, Workshop, k, leaf } from "../shop";

// ---- the siege: a giant kitchen spoon on a turned pedestal, a pot-weight on its short end, stones stacked ready ----------
//
// This unit is built by the game's vehicle builder: the named humanoid joints all sit at one point and pick up idle poses,
// so nothing is hung on them. The machine's own nodes carry the design instead: `catapult_rig` (the still chassis, scaled 1.4)
// and `catapult_arm_pivot` (the throwing arm, swinging about X from about -0.35 at rest to +0.5 when it lets go).
// Everything here is in the chassis' own units.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const R = find(root, "catapult_rig") ?? root;
  const A = find(root, "catapult_arm_pivot") ?? R;
  const AY = A === R ? 1.62 : A.position.y;
  const stone: Stain = { mat: ctx.mat("stone", new Color3(0.56, 0.54, 0.5), { roughness: 0.75 }), grain: 0.3 };

  // ---- the pedestal: a fat turned plinth like the foot of a chess piece, enamel round its belly, on four bun feet
  const plinth = new Profile([[0.08, 0.7], [0.1, 0.78], [0.15, 0.8], [0.19, 0.76], [0.22, 0.72], [0.34, 0.72], [0.37, 0.76], [0.41, 0.75], [0.44, 0.68], [0.46, 0.62]]);
  w.put(R, w.oak, turn(plinth, 32, 3));
  w.put(R, w.team, coat(plinth, (a) => 0.205 + 0.012 * Math.sin(a * 5 + 1), (a) => 0.355 + 0.01 * Math.sin(a * 7), 0.012, 40, 4));
  w.put(R, w.brass, coat(plinth, k(0.365), k(0.405), 0.01, 32, 1));
  w.put(R, w.walnut, coat(plinth, k(0.085), k(0.12), 0.008, 32, 1));
  // paint knocked off the band
  w.put(R, w.oak, blob(plinth, 0.3, 0.28, 0.06, 0.03, 0.02, 0.72, 0.25, 3));
  w.put(R, w.oak, blob(plinth, -2.6, 0.25, 0.05, 0.035, 0.02, 0.72, 0.25, 6));
  for (const [x, z] of [[0.48, 0.48], [-0.48, 0.48], [0.48, -0.48], [-0.48, -0.48]]) w.put(R, w.walnut, turn(new Profile([[0, 0.08], [0.03, 0.12], [0.07, 0.12], [0.1, 0.09]]), 14, 1), at(x, 0, z));

  // ---- two stair-baluster uprights holding the axle, enamel bulbs, brass collars
  const post = new Profile([[0.44, 0.12], [0.48, 0.13], [0.52, 0.09], [0.6, 0.075], [0.72, 0.09], [0.86, 0.13], [1.0, 0.135], [1.14, 0.1], [1.28, 0.065], [1.42, 0.07], [1.5, 0.085], [1.56, 0.075]]);
  for (const x of [-0.4, 0.4]) {
    const P = at(x, 0, 0);
    w.put(R, w.maple, turn(post, 16, 3), P);
    w.put(R, w.team, coat(post, (a) => 0.8 + 0.015 * Math.sin(a * 3), (a) => 1.12 + 0.015 * Math.sin(a * 4 + 2), 0.008, 20, 4), P);
    w.put(R, w.brass, coat(post, k(0.58), k(0.63), 0.008, 16, 1), P);
    // the bearing: a walnut ball the axle runs through, a turned finial on top
    w.ball(R, w.walnut, 0.11, x, AY, 0, 14);
    w.put(R, w.maple, turn(new Profile([[AY + 0.08, 0.05], [AY + 0.12, 0.06], [AY + 0.18, 0.04], [AY + 0.24, 0.05], [AY + 0.29, 0.03]]), 12, 2), P);
    w.ball(R, w.brass, 0.045, x, AY + 0.31, 0, 10);
  }
  // the axle with brass caps
  w.put(R, w.walnut, turn(new Profile([[-0.52, 0.04], [0.52, 0.04]]), 10, 1), at(0, AY, 0, 0, 0, Math.PI / 2));
  for (const x of [-0.53, 0.53]) w.put(R, w.brass, turn(new Profile([[-0.02, 0.06], [0.02, 0.06], [0.04, 0.03]]), 12, 1), at(x, AY, 0, 0, 0, -Math.sign(x) * Math.PI / 2));
  // a team pennant flying from the right-hand finial
  const fx = 0.4, fy = AY + 0.33;
  w.put(R, w.walnut, tube(line(new Vector3(fx, fy, 0), new Vector3(fx, fy + 0.55, 0)), k(0.018), 6));
  const flag: Pt[] = [[0, 0], [0.42, -0.07], [0.3, -0.14], [0.44, -0.24], [0, -0.26]];
  w.put(R, w.team, plate(flag, 0.02, 0.006, (x) => 0.05 * Math.sin(x * 9)), at(fx + 0.01, fy + 0.53, 0, 0, Math.PI / 2 + 0.25));
  w.ball(R, w.brass, 0.03, fx, fy + 0.57, 0);

  // ---- the arm: a great wooden spoon, bowl dipped in enamel, levered on the axle
  const hub = new Profile([[-0.15, 0.09], [-0.12, 0.11], [0.12, 0.11], [0.15, 0.09]]);
  w.put(A, w.maple, turn(hub, 16, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
  w.put(A, w.brass, coat(hub, k(-0.13), k(-0.1), 0.006, 16, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
  w.put(A, w.brass, coat(hub, k(0.1), k(0.13), 0.006, 16, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
  // the arm is raised 0.35 inside the pivot, so it lies level when cocked and stands well up when it lets go
  const S = at(0, 0, 0, 0.35);
  const BL = 1.25;
  const handle = new Profile([[0, 0.075], [0.15, 0.07], [0.6, 0.058], [1.0, 0.048], [BL - 0.1, 0.045], [BL, 0.06]]);
  const back = at(0, 0, 0, -Math.PI / 2).multiply(S);
  w.put(A, w.maple, turn(handle, 12, 2), back);
  w.put(A, w.walnut, coat(handle, k(0.38), k(0.42), 0.005, 12, 1), back);
  w.put(A, w.walnut, coat(handle, k(0.76), k(0.8), 0.005, 12, 1), back);
  // the bowl: a long oval cup, open to the sky, its belly dipped
  const bowl = new Profile([[-0.17, 0], [-0.15, 0.12], [-0.09, 0.21], [0.0, 0.255], [0.06, 0.27], [0.085, 0.262], [0.095, 0.24]]);
  const bowlM = at(0, 0.04, -BL - 0.22, 0, 0, 0, 1, 1, 1.35).multiply(S);
  w.put(A, w.maple, turn(bowl, 22, 3), bowlM);
  w.put(A, w.team, coat(bowl, k(-0.17), (a) => 0.0 + 0.012 * Math.sin(a * 5 + 0.5), 0.008, 26, 4), bowlM);
  w.put(A, w.walnut, turn(new Profile([[0.06, 0.24], [0.09, 0.245], [0.1, 0]]), 20, 1), bowlM);
  // a stone sat in the bowl, ready to go
  w.put(A, stone, turn(new Profile([[-0.17, 0], [-0.1, 0.16], [0, 0.2], [0.12, 0.17], [0.2, 0]]), 14, 3), at(0, 0.15, -BL - 0.22, 0.3, 0.6, 0.2).multiply(S));

  // the short end: a fat kitchen weight hung on, enamelled, brass-banded
  const CW = 0.5;
  w.put(A, w.maple, turn(new Profile([[0, 0.075], [CW, 0.07], [CW + 0.08, 0.085], [CW + 0.12, 0.06]]), 12, 2), at(0, 0, 0, Math.PI / 2).multiply(S));
  const weight = new Profile([[-0.66, 0.0], [-0.65, 0.16], [-0.6, 0.28], [-0.5, 0.33], [-0.34, 0.33], [-0.22, 0.27], [-0.14, 0.17], [-0.09, 0.1], [-0.05, 0.08], [0.06, 0.08]]);
  const wM = at(0, 0, CW).multiply(S);
  w.put(A, w.team, turn(weight, 28, 3), wM);
  w.put(A, w.brass, coat(weight, k(-0.6), k(-0.53), 0.01, 28, 1), wM);
  w.put(A, w.brass, coat(weight, k(-0.27), k(-0.22), 0.01, 28, 1), wM);
  w.put(A, w.walnut, coat(weight, k(-0.12), k(0.06), 0.008, 16, 2), wM);
  w.put(A, w.maple, blob(weight, 0.12, -0.42, 0.05, 0.035, 0.012, 0.33, 0.25, 2), wM);

  // ---- the stones: a pyramid stacked on the front of the pedestal, ready to load
  const sx = -0.46, sz = 0.3, sr = 0.1, top = 0.46;
  // a triangle of three rows, then three, then one on top
  const tri = (n: number, y: number) => {
    for (let r = 0; r < n; r++) for (let c = 0; c <= r; c++) {
      const x = (c - r / 2) * 2 * sr, z = (r - (n - 1) * 2 / 3) * Math.sqrt(3) * sr;
      w.ball(R, stone, sr, sx + x, y, sz - z, 10);
    }
  };
  tri(3, top + sr);
  tri(2, top + sr + 1.63 * sr);
  tri(1, top + sr + 3.26 * sr);

  // ---- the crew: a stout peg-doll farmhand in a felt cap, hugging the next stone
  const cx = 0.46, cz = 0.26, C = 1.1;
  const T = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => at(cx + x * C, top + y * C, cz + z * C, rx, ry, rz);
  const smock = new Profile([[0, 0.15], [0.03, 0.165], [0.12, 0.15], [0.3, 0.12], [0.4, 0.1], [0.44, 0.06]], C);
  w.put(R, w.maple, turn(smock, 20, 3), T(0, 0, 0));
  w.put(R, w.team, coat(smock, k(0.02 * C), (a) => (0.3 + 0.015 * Math.sin(a * 4)) * C, 0.008, 24, 4), T(0, 0, 0));
  w.put(R, w.leather, coat(smock, k(0.17 * C), k(0.21 * C), 0.012, 20, 1), T(0, 0, 0));
  w.put(R, w.walnut, turn(new Profile([[0, 0.15], [0.03, 0.165], [0.05, 0.15]], C), 20, 1), T(0, -0.02, 0));
  const head = new Profile([[-0.01, 0.05], [0.02, 0.09], [0.07, 0.11], [0.12, 0.105], [0.17, 0.07], [0.2, 0]], C);
  const hM = T(0, 0.44, 0);
  w.put(R, w.maple, turn(head, 18, 3), hM);
  const rx = 0.11 * C, e = 0.006;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * C, y * C]);
  for (const x of [-1, 1]) {
    // eyes screwed shut with the effort
    w.put(R, w.ink, stroke(head, F([[x * 0.018, 0.1], [x * 0.04, 0.09], [x * 0.062, 0.096]]), leaf(0.012 * C), e, rx, 8), hM);
    w.put(R, w.rouge, blob(head, x * 0.07 * C, 0.06 * C, 0.018 * C, 0.014 * C, e * 0.7, rx), hM);
  }
  w.put(R, w.ink, stroke(head, F([[-0.03, 0.045], [0, 0.04], [0.03, 0.045]]), leaf(0.012 * C), e, rx, 6), hM);
  // a floppy felt cap pulled down to the brows, its tip flopped over to the back
  w.put(R, w.leather, coat(head, (a) => (0.11 + 0.012 * Math.cos(a)) * C, k(0.2 * C), 0.01 * C, 24, 4), hM);
  w.put(R, w.leather, tube([new Vector3(0, 0.18 * C, 0), new Vector3(0, 0.25 * C, -0.04 * C), new Vector3(0, 0.24 * C, -0.12 * C), new Vector3(0, 0.18 * C, -0.16 * C)], (t) => (0.07 - 0.05 * t) * C, 10, 10), hM);
  w.ball(R, w.team, 0.035 * C, cx, top + (0.44 + 0.18) * C, cz - 0.16 * C, 10);
  // arms round the stone held to his chest
  const hold = new Vector3(cx, top + 0.3 * C, cz + 0.2 * C);
  for (const s of [-1, 1]) {
    const sh = new Vector3(cx + s * 0.11 * C, top + 0.38 * C, cz);
    w.ball(R, w.walnut, 0.04 * C, sh.x, sh.y, sh.z, 10);
    w.put(R, w.maple, tube([sh, new Vector3(cx + s * 0.16 * C, top + 0.28 * C, cz + 0.08 * C), new Vector3(cx + s * 0.1 * C, top + 0.26 * C, cz + 0.2 * C)], k(0.032 * C), 8, 8));
    w.ball(R, w.maple, 0.042 * C, cx + s * 0.1 * C, top + 0.26 * C, cz + 0.2 * C, 10);
  }
  w.ball(R, stone, 0.12, hold.x, hold.y, hold.z, 10);
  w.finish();
}

const design: UnitDesign = { build };
export default design;
