import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, tail, sides, ballGeo } from "../shop";

// The bull boxer: a fairground punching-puppet bull. A great bull's head carved low and forward with long ivory horns
// and a brass ring through the nose, a barrel chest swelling up into a hump, both dipped in enamel and inlaid with an
// ivory labyrinth across the back, two enormous enamel boxing gloves and stout stump legs. Nothing in his hands: he
// fights with the gloves.

function bull(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.torso;

  // the chest: a barrel widening up into the hump, dipped in enamel from the ribs up
  const chest = new Profile([[-0.16, 0.25], [-0.06, 0.27], [0.1, 0.3], [0.26, 0.36], [0.4, 0.4], [0.5, 0.39], [0.58, 0.3], [0.64, 0.17]], 1);
  w.put(b.torso, w.oak, turn(chest, 28, 3));
  w.put(b.torso, w.team, coat(chest, (a) => 0.1 + 0.035 * Math.sin(a * 3 + 0.5) + 0.02 * Math.sin(a * 7), k(0.6), 0.012, 30, 8));
  // the hump on the back, the same enamel
  w.put(b.torso, w.team, ballGeo(0.3, 16), at(0, 0.46, -0.16, 0, 0, 0, 1.25, 0.8, 0.85));
  // paint knocked off the belly and the hump
  w.put(b.torso, w.oak, blob(chest, 0.16, 0.2, 0.05, 0.035, 0.022, 0.36, 0.25, 3));
  // the labyrinth inlaid across the back: rings of passages with the gates staggered
  const rxB = 0.4, cx = Math.PI * rxB, cy = 0.33;
  const maze = (r: number, gap: number) => {
    const seg: Pt[][] = [
      [[cx - r, cy + r], [cx + r, cy + r]], [[cx + r, cy + r], [cx + r, cy - r]], [[cx + r, cy - r], [cx - r, cy - r]], [[cx - r, cy - r], [cx - r, cy + r]],
    ];
    seg.forEach((s, j) => {
      if (j !== gap) { w.put(b.torso, w.ivory, stroke(chest, s, k(0.024), 0.03, rxB, 2)); return; }
      const [p, q] = s, mid = (t: number): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      w.put(b.torso, w.ivory, stroke(chest, [p, mid(0.35)], k(0.024), 0.03, rxB, 2));
      w.put(b.torso, w.ivory, stroke(chest, [mid(0.65), q], k(0.024), 0.03, rxB, 2));
    });
  };
  maze(0.2, 0); maze(0.135, 2); maze(0.07, 1);
  // the shoulder bar
  const yoke = new Profile([[-m.shoulderX, 0.1], [-m.shoulderX * 0.7, 0.12], [0, 0.12], [m.shoulderX * 0.7, 0.12], [m.shoulderX, 0.1]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.2], [0.06, 0.2], [0.12, 0.15]]), 18, 2), at(0, top - 0.06, 0));
  // brass studs down the front
  for (const y of [0.18, 0.3, 0.42]) w.ball(b.torso, w.brass, 0.03, 0, y, chest.r(y) + 0.01, 8);

  // short walnut breeches
  const br = new Profile([[-0.24, 0.27], [-0.16, 0.3], [-0.04, 0.29], [0.04, 0.26]], 1);
  w.put(b.hip, w.walnut, turn(br, 22, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.13, 0.11, w.oak, w.walnut, 0.15);
    w.limb(s.el, m.foreArm, 0.13, 0.1, w.maple, w.walnut, 0.12);
    // the gloves: huge enamel mitts with an ivory cuff, laced in walnut
    const mitt = new Profile([[-0.22, 0.05], [-0.18, 0.15], [-0.06, 0.19], [0.06, 0.2], [0.16, 0.17], [0.22, 0.1], [0.24, 0]], 1);
    const G = at(0, -0.12, 0.03, -0.25);
    w.put(s.ha, w.team, turn(mitt, 18, 3), G);
    w.ball(s.ha, w.team, 0.08, -s.sx * 0.15, -0.16, 0.08, 10);
    const cuff = new Profile([[0.12, 0.13], [0.15, 0.15], [0.26, 0.15], [0.29, 0.12]], 1);
    w.put(s.ha, w.ivory, turn(cuff, 18, 2), G);
    for (const y of [-0.06, -0.01]) w.put(s.ha, w.walnut, tube([new Vector3(-0.045, -y, 0.19), new Vector3(0.045, -y - 0.02, 0.19)].map((v) => Vector3.TransformCoordinates(v, G)), k(0.012), 5));
    // stout stump legs on round hoof-drums
    w.limb(s.hp, m.thigh, 0.16, 0.13, w.oak, w.walnut, 0.16);
    const sh = w.limb(s.kn, m.shin - 0.1, 0.13, 0.12, w.maple, w.walnut, 0.13);
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.6), k(-m.shin * 0.45), 0.012, 14, 1));
    const drum = new Profile([[0, 0.15], [0.02, 0.17], [0.1, 0.165], [0.13, 0.14], [0.14, 0.1]], 1);
    w.put(s.kn, w.walnut, turn(drum, 16, 2), at(0, -m.shin, 0.03));
    w.put(s.kn, w.brass, coat(drum, k(0.035), k(0.06), 0.008, 16, 1), at(0, -m.shin, 0.03));
  }

  // ---- the head, carved low and thrust forward
  const N = b.neck;
  w.put(N, w.walnut, turn(new Profile([[-0.06, 0.17], [0.05, 0.18], [0.14, 0.15]]), 14, 2));
  const skull = new Profile([[0.02, 0.1], [0.06, 0.18], [0.16, 0.23], [0.28, 0.22], [0.38, 0.16], [0.43, 0]], 1);
  const SK = at(0, -0.06, 0.1);
  w.put(N, w.maple, turn(skull, 24, 3), SK);
  // the muzzle: a turned snout pointing forward and down, ivory at the end
  const snout = new Profile([[0, 0.16], [0.1, 0.17], [0.22, 0.16], [0.3, 0.15], [0.35, 0.12], [0.37, 0]], 1);
  const MZ = at(0, 0.08, 0.14, Math.PI / 2 + 0.45, 0, 0, 1, 1, 0.85);
  w.put(N, w.maple, turn(snout, 20, 3), MZ);
  w.put(N, w.ivory, coat(snout, k(0.24), k(0.37), 0.006, 20, 3), MZ);
  const P = (x: number, y: number, z: number) => Vector3.TransformCoordinates(new Vector3(x, y, z), MZ);
  // nostrils flared, and the brass ring
  for (const x of [-1, 1]) { const c = P(x * 0.06, 0.345, -0.05); w.put(N, w.ink, ballGeo(0.03, 8), at(c.x, c.y, c.z, 0, 0, 0, 1, 1.4, 0.6)); }
  const rc = P(0, 0.33, 0.06);
  w.put(N, w.brass, tube(Array.from({ length: 17 }, (_, q) => { const a = (q / 16) * Math.PI * 2; return new Vector3(rc.x + Math.sin(a) * 0.075, rc.y - 0.07 + Math.cos(a) * 0.075, rc.z + 0.03); }), k(0.016), 6));
  // eyes: angry slashes under a heavy brow, a rouge flush
  const rx = 0.22, e = 0.008;
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(skull, [[x * 0.05, 0.255], [x * 0.1, 0.27], [x * 0.15, 0.29]], leaf(0.024), e, rx, 8), SK);
    w.put(N, w.ink, stroke(skull, [[x * 0.025, 0.28], [x * 0.09, 0.315], [x * 0.17, 0.35]], tail(0.05), e, rx, 10), SK);
    w.put(N, w.rouge, blob(skull, x * 0.14, 0.2, 0.03, 0.02, e * 0.7, rx), SK);
  }
  // ears flicked out sideways
  for (const x of [-1, 1]) w.put(N, w.maple, ballGeo(0.07, 10), at(x * 0.25, 0.2, 0.02, 0, 0, -x * 0.5, 1.4, 0.5, 0.75));
  // a walnut forelock of curls between the horns
  for (const [x, y, z, r] of [[0, 0.34, 0.16, 0.06], [-0.07, 0.32, 0.16, 0.05], [0.07, 0.32, 0.16, 0.05], [0, 0.3, 0.23, 0.05]]) w.ball(N, w.walnut, r, x, y, z, 8);
  // the horns: long ivory sweeps out and forward, walnut-ringed at the root, enamel tips
  for (const x of [-1, 1]) {
    const path = [new Vector3(x * 0.16, 0.26, 0.1), new Vector3(x * 0.34, 0.3, 0.06), new Vector3(x * 0.52, 0.38, 0.12), new Vector3(x * 0.6, 0.5, 0.28), new Vector3(x * 0.56, 0.56, 0.46)];
    w.put(N, w.ivory, tube(path, (t) => 0.085 * (1 - t * 0.84), 10, 14));
    w.put(N, w.walnut, tube([new Vector3(x * 0.2, 0.265, 0.095), new Vector3(x * 0.26, 0.28, 0.085)], k(0.092), 10));
    w.put(N, w.team, tube([new Vector3(x * 0.595, 0.52, 0.36), new Vector3(x * 0.56, 0.56, 0.46)], (t) => 0.028 * (1 - t * 0.7), 8));
  }
  w.finish();
}

const design: UnitDesign = { build: bull };
export default design;
