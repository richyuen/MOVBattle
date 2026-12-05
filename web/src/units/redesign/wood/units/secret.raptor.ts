import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, ballGeo } from "../shop";

// The raptor: a battering ram that grew legs. Its body is a turned oak ram-log carried level, brass-hooped, with carry
// pegs sticking out down its sides; the front of the log is carved into a toothy snout capped in a blunt brass striking
// boss, and it runs on two great drumstick legs with clawed feet, its tail the ram's tapered butt cocked up behind.
// Enamel is slapped round the middle of the log, over the snout and on the thighs and tail.
//
// This rig is the game's beast: the body hangs off the hip (level along +Z), the head off its own `raptorSkullPivot`
// (hip + (0, 0.51, 0.5)) with the jaw on `raptorJawPivot`; the legs are the humanoid hips and knees.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx), b = ctx.body, m = ctx.m;
  const H = b.hip;
  const S = find(b.root, "raptorSkullPivot") ?? b.neck;
  const J = find(b.root, "raptorJawPivot") ?? S;

  // ---- the ram-log body, level along the spine ----
  const BY = 0.14;
  const log = new Profile([[-0.72, 0.15], [-0.66, 0.18], [-0.4, 0.205], [0, 0.215], [0.35, 0.21], [0.55, 0.19], [0.63, 0.12], [0.67, 0]]);
  const LM = at(0, BY, 0, Math.PI / 2);
  w.put(H, w.oak, turn(log, 24, 3), LM);
  // enamel slapped round the middle, wavy at both edges
  w.put(H, w.team, coat(log, (a) => -0.52 + 0.04 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7), k(0.665), 0.01, 28, 6), LM);
  // brass hoops
  for (const y of [-0.6, -0.04, 0.52]) w.put(H, w.brass, coat(log, k(y - 0.035), k(y + 0.035), 0.02, 24, 1), LM);
  // chips knocked out of the paint
  w.put(H, w.oak, blob(log, 0.18, 0.1, 0.04, 0.03, 0.016, 0.25, 0.25, 3), LM);
  // carry pegs out both sides, three pairs, walnut with brass caps
  for (const z of [-0.3, 0.05, 0.32]) for (const x of [-1, 1]) {
    const r0 = log.r(z);
    w.put(H, w.walnut, tube([new Vector3(x * (r0 - 0.04), BY + 0.04, z), new Vector3(x * (r0 + 0.13), BY + 0.07, z)], k(0.028), 8));
    w.ball(H, w.brass, 0.04, x * (r0 + 0.14), BY + 0.07, z, 8);
  }

  // ---- the tail: the ram's butt end cocked up behind, ringed, an enamel knob on the end ----
  const tailPts = [new Vector3(0, BY + 0.02, -0.62), new Vector3(0, BY + 0.08, -0.92), new Vector3(0, BY + 0.2, -1.18), new Vector3(0, BY + 0.38, -1.4)];
  w.put(H, w.oak, tube(tailPts, (t) => 0.16 - 0.1 * t, 12, 16));
  for (const [t, p] of [[0.35, 1], [0.62, 2]] as const) { const c = Vector3.Lerp(tailPts[p - 1], tailPts[p], t * 3 - (p - 1)); w.ball(H, w.brass, (0.16 - 0.1 * (p / 3)) * 1.18, c.x, c.y, c.z, 10); }
  const knob = new Profile([[-0.04, 0.05], [0.02, 0.1], [0.1, 0.11], [0.16, 0.07], [0.19, 0]]);
  w.put(H, w.team, turn(knob, 16, 2), at(0, BY + 0.36, -1.38, -Math.PI / 2 + 0.7));

  // ---- the neck: a stout post from the chest up to the head (on the head's pivot, so it follows the head) ----
  w.put(S, w.team, tube([new Vector3(0, -0.36, -0.2), new Vector3(0, -0.2, -0.1), new Vector3(0, -0.08, 0.0)], (t) => 0.16 - 0.03 * t, 12, 8));
  w.put(S, w.brass, coat(new Profile([[0, 0.135], [0.05, 0.135]]), k(0), k(0.05), 0.012, 14, 1), at(0, -0.22, -0.11, -0.45));

  // ---- the head: a ram snout laid forward and dipped to charge, a blunt brass striking boss on the end ----
  const HM = Matrix.Scaling(1.25, 1.25, 1.25).multiply(at(0, -0.1, 0.08, 0.18));
  const h = (M: Matrix) => M.multiply(HM);
  const snout = new Profile([[-0.2, 0], [-0.17, 0.12], [-0.08, 0.17], [0.1, 0.165], [0.3, 0.15], [0.4, 0.15]]);
  const SM = h(at(0, 0, 0, Math.PI / 2, 0, 0, 1, 1, 0.92));
  w.put(S, w.oak, turn(snout, 22, 3), SM);
  // enamel cap over the top of the head (the top of the laid snout is angle PI), stopping short of the boss
  w.put(S, w.team, coat(snout, (a) => (Math.cos(a) < 0.3 ? -0.17 : 0.34), (a) => (Math.cos(a) < 0.3 ? 0.33 + 0.02 * Math.sin(a * 6) : 0.34), 0.01, 32, 6), SM);
  // a brass hoop and the striking boss: a brass mushroom on the nose, studded round its rim
  w.put(S, w.brass, coat(snout, k(0.3), k(0.36), 0.016, 22, 1), SM);
  const boss = new Profile([[0, 0.14], [0.03, 0.155], [0.065, 0.145], [0.09, 0.1], [0.11, 0]]);
  w.put(S, w.brass, turn(boss, 22, 3), h(at(0, 0, 0.38, Math.PI / 2)));
  for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2 + 0.5; w.put(S, w.walnut, ballGeo(0.022, 6), h(at(Math.cos(a) * 0.115, Math.sin(a) * 0.105, 0.445))); }
  // eyes: angry ink slits high on the head, heavy walnut brows crashing down over them
  const rx = 0.165, e = 0.01;
  for (const x of [-1, 1]) {
    const P = (d: number, y: number): Pt => [x * (Math.PI - d) * rx, y];
    w.put(S, w.ink, stroke(snout, [P(0.8, 0.15), P(0.55, 0.2), P(0.32, 0.235)], leaf(0.05), e * 1.6, rx, 8), SM);
    w.put(S, w.walnut, stroke(snout, [P(0.95, 0.08), P(0.55, 0.13), P(0.16, 0.2)], leaf(0.06), e * 3.2, rx, 8), SM);
    w.put(S, w.rouge, blob(snout, (x * Math.PI / 2) * rx, 0.14, 0.04, 0.03, e * 0.8, rx), SM);
  }
  // ram's horns curling back off the sides of the head: the battering ram's own badge
  for (const x of [-1, 1]) {
    const horn = Array.from({ length: 15 }, (_, j) => {
      const t = j / 14, th = t * Math.PI * 1.6, r = 0.17 - 0.1 * t;
      return new Vector3(x * (0.16 + 0.12 * t), 0.02 + r * Math.cos(th), -0.04 - r * Math.sin(th));
    });
    w.put(S, w.ivory, tube(horn.map((v) => Vector3.TransformCoordinates(v, HM)), (t) => (0.06 - 0.042 * t) * 1.25, 10, 30));
    for (const t of [0.2, 0.42]) {
      const j = Math.round(t * 14), c = Vector3.TransformCoordinates(horn[j], HM);
      w.ball(S, w.walnut, (0.06 - 0.042 * t) * 1.25 * 1.12, c.x, c.y, c.z, 10);
    }
  }
  // nostrils just behind the boss
  for (const x of [-1, 1]) w.put(S, w.ink, ballGeo(0.022, 6), h(at(x * 0.06, 0.1, 0.33)));
  // upper teeth: ivory pegs along the lower edge of the snout
  for (const z of [0.05, 0.14, 0.23]) for (const x of [-1, 1]) w.put(S, w.ivory, turn(new Profile([[0, 0.024], [0.03, 0.018], [0.065, 0]]), 8, 2), h(at(x * 0.12, -0.1, z, Math.PI)));

  // ---- the jaw, hanging open on its own pivot ----
  const jaw = new Profile([[-0.04, 0.1], [0.1, 0.11], [0.25, 0.09], [0.33, 0.06], [0.36, 0]]);
  const JM = at(0, -0.06, -0.02, Math.PI / 2 + 0.05, 0, 0, 1, 1, 0.55).multiply(Matrix.Scaling(1.25, 1.25, 1.25)).multiply(at(0, -0.08, 0.07, 0.18));
  w.put(J, w.maple, turn(jaw, 16, 2), JM);
  for (const z of [0.12, 0.22]) for (const x of [-1, 1]) {
    const p = Vector3.TransformCoordinates(new Vector3(x * 0.075, z, -0.05), JM);
    w.put(J, w.ivory, turn(new Profile([[0, 0.022], [0.03, 0.016], [0.055, 0]]), 8, 2), at(p.x, p.y, p.z, -0.35));
  }

  // ---- legs: great drumstick thighs, long shins, three-clawed feet ----
  for (const g of [{ hp: b.leftHip, kn: b.leftKnee, sx: -1 }, { hp: b.rightHip, kn: b.rightKnee, sx: 1 }]) {
    const th = new Profile([[-m.thigh + 0.03, 0.08], [-m.thigh * 0.78, 0.14], [-m.thigh * 0.5, 0.19], [-0.16, 0.18], [-0.02, 0.14], [0.06, 0.08]]);
    w.put(g.hp, w.maple, turn(th, 16, 3));
    w.put(g.hp, w.team, coat(th, (a) => -m.thigh * 0.6 + 0.03 * Math.sin(a * 3 + g.sx), k(0.02), 0.012, 20, 4));
    w.put(g.hp, w.walnut, coat(th, k(-m.thigh * 0.67), k(-m.thigh * 0.6), 0.016, 16, 1));
    w.limb(g.kn, m.shin - 0.06, 0.085, 0.065, w.maple, w.walnut, 0.095);
    // the foot: a long turned clog with three ivory claws and a hooked spur
    const fy = -m.shin;
    w.put(g.kn, w.walnut, turn(new Profile([[0, 1], [0.4, 0.95], [0.8, 0.6], [1, 0]]), 12, 2), at(0, fy + 0.02, 0.02, Math.PI / 2, 0, 0, 0.09, 0.26, 0.06));
    for (const a of [-0.4, 0, 0.4]) w.put(g.kn, w.ivory, turn(new Profile([[0, 0.03], [0.05, 0.024], [0.1, 0]]), 8, 2), at(Math.sin(a) * 0.1, fy + 0.03, 0.24 + Math.cos(a) * 0.03, Math.PI / 2 - 0.3, a, 0));
    w.put(g.kn, w.ivory, turn(new Profile([[0, 0.03], [0.06, 0.022], [0.12, 0]]), 8, 2), at(g.sx * 0.06, fy + 0.1, 0.08, -0.6, 0, 0));
  }
  w.finish();
}

const design: UnitDesign = { build };
export default design;
