import { Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, spline } from "../shop";

// The mammoth: the tribe's great war drum, got up on four legs and charging. Its body is a huge laced barrel drum lying
// along its spine, a hide drumhead at the rump painted with an enamel sun; a smaller drum strapped high on the shoulders
// makes the hump. A high domed head under dripping war paint, angry slit eyes, a trunk of stacked enamel rings curled up
// to trumpet the charge, a necklace of giant fangs. It stomps on four drum-feet, brass-studded, and its tail is the
// knobbed beater that thumps the rump drum as it runs.
//
// This rig is the game's quadruped: its own nodes (m_torso, m_neck, m_fl_hip / m_fl_knee ...) in its own units, the
// hip 1.4 above the ground, legs at x 0.46, z 0.55, thigh 0.45, knee to ground 0.6.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx), b = ctx.body, root = b.root;
  const T = find(root, "m_torso") ?? b.torso;
  const N = find(root, "m_neck") ?? b.neck;
  const legs = [
    { hp: find(root, "m_fl_hip") ?? b.leftShoulder, kn: find(root, "m_fl_knee") ?? b.leftElbow, sx: -1, front: true },
    { hp: find(root, "m_fr_hip") ?? b.rightShoulder, kn: find(root, "m_fr_knee") ?? b.rightElbow, sx: 1, front: true },
    { hp: find(root, "m_bl_hip") ?? b.leftHip, kn: find(root, "m_bl_knee") ?? b.leftKnee, sx: -1, front: false },
    { hp: find(root, "m_br_hip") ?? b.rightHip, kn: find(root, "m_br_knee") ?? b.rightKnee, sx: 1, front: false },
  ];

  // ---- the drum: a fat barrel lying along the spine, bare oak, an enamel belt round the middle, laced end to end ----
  const BY = 0.12, L0 = -0.98, L1 = 0.86;
  const drum = new Profile([[L0, 0.56], [L0 + 0.04, 0.62], [-0.6, 0.7], [-0.05, 0.74], [0.45, 0.7], [L1 - 0.04, 0.62], [L1, 0.56]]);
  const DM = at(0, BY, 0, Math.PI / 2);
  w.put(T, w.oak, turn(drum, 32, 3), DM);
  // enamel slapped round the belly, dripping at both edges
  w.put(T, w.team, coat(drum, (a) => -0.62 + 0.06 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 11), (a) => 0.5 + 0.06 * Math.sin(a * 4) + 0.03 * Math.sin(a * 9 + 2), 0.012, 44, 8), DM);
  // walnut hoops at both ends, brass studs round them
  for (const [lo, hi] of [[L0 - 0.01, L0 + 0.1], [L1 - 0.1, L1 + 0.01]]) w.put(T, w.walnut, coat(drum, k(lo), k(hi), 0.03, 32, 1), DM);
  for (const y of [L0 + 0.05, L1 - 0.05]) for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2, r = drum.r(y) + 0.045;
    w.ball(T, w.brass, 0.035, Math.sin(a) * r, BY - Math.cos(a) * r, y, 6);
  }
  // the lacing: ivory cords zig-zagging from hoop to hoop all round
  const rxD = 0.72, nz = 9;
  for (let j = 0; j < nz * 2; j++) {
    const a0 = (j / (nz * 2)) * Math.PI * 2, a1 = ((j + 1) / (nz * 2)) * Math.PI * 2;
    const p: Pt[] = j % 2 ? [[a0 * rxD, L1 - 0.1], [a1 * rxD, L0 + 0.1]] : [[a0 * rxD, L0 + 0.1], [a1 * rxD, L1 - 0.1]];
    w.put(T, w.ivory, stroke(drum, p, k(0.05), 0.028, rxD, 6), DM);
  }
  // the hide drumhead at the rump: ivory, a big enamel sun painted on it
  w.put(T, w.ivory, turn(new Profile([[0, 0.6], [0.03, 0.58], [0.05, 0]]), 32, 1), at(0, BY, L0 + 0.01, -Math.PI / 2));
  const sun: Pt[] = Array.from({ length: 28 }, (_, j): Pt => { const a = (j / 28) * Math.PI * 2, r = j % 2 ? 0.3 : 0.5; return [Math.cos(a) * r, Math.sin(a) * r]; });
  w.put(T, w.team, plate(sun, 0.03, 0.01), at(0, BY, L0 - 0.05, 0, Math.PI));
  w.ball(T, w.brass, 0.08, 0, BY, L0 - 0.06, 10);

  // ---- the hump: a tall drum strapped on over the shoulders ----
  const hump = new Profile([[0, 0.36], [0.03, 0.4], [0.2, 0.42], [0.38, 0.4], [0.42, 0.36], [0.44, 0]]);
  const HM = at(0, 0.66, 0.26, 0.12);
  w.put(T, w.team, turn(hump, 26, 3), HM);
  w.put(T, w.ivory, turn(new Profile([[0.41, 0.37], [0.44, 0.0]]), 26, 1), HM);
  for (const [lo, hi] of [[0, 0.06], [0.36, 0.42]]) w.put(T, w.walnut, coat(hump, k(lo), k(hi), 0.02, 26, 1), HM);
  // an ivory zig-zag painted round it
  const rxH = 0.42;
  w.put(T, w.ivory, stroke(hump, Array.from({ length: 13 }, (_, q): Pt => [(q / 12) * Math.PI * 2 * rxH, q % 2 ? 0.28 : 0.13]), k(0.045), 0.015, rxH, 60), HM);
  // a rope girth holding it on
  for (const z of [0.12, 0.42]) {
    const g: Vector3[] = [];
    for (let j = 0; j <= 24; j++) { const a = (j / 24) * Math.PI * 2, r = drum.r(z) + 0.02; g.push(new Vector3(Math.cos(a) * r, BY + Math.sin(a) * r, z)); }
    w.put(T, w.leather, tube(g, k(0.035), 6));
  }

  // ---- the beater tail, hung over the rump to thump the drumhead ----
  w.put(T, w.walnut, tube([new Vector3(0, BY + 0.58, L0 + 0.12), new Vector3(0, BY + 0.74, L0 - 0.1), new Vector3(0.05, BY + 0.6, L0 - 0.3), new Vector3(0.12, BY + 0.34, L0 - 0.3)], (t) => 0.07 - 0.025 * t, 8, 16));
  const knob = new Profile([[-0.2, 0], [-0.15, 0.15], [0.0, 0.18], [0.13, 0.13], [0.17, 0]]);
  const knobM = at(0.13, BY + 0.2, L0 - 0.28, 0, 0, -0.2);
  w.put(T, w.leather, turn(knob, 16, 2), knobM);
  w.put(T, w.ivory, coat(knob, k(-0.05), k(0.03), 0.012, 16, 1), knobM);

  // ---- the head: a high turned dome, war paint dripping off the brow ----
  const hd = new Profile([[-0.5, 0], [-0.44, 0.26], [-0.25, 0.44], [0.05, 0.5], [0.35, 0.47], [0.6, 0.38], [0.8, 0.22], [0.93, 0.07], [0.96, 0]]);
  const hdM = at(0, -0.04, 0.2, 0.12, 0, 0, 1, 1, 0.9);
  w.put(N, w.maple, turn(hd, 30, 3), hdM);
  // war paint: an enamel cap over the high crown, a point running down the bridge of the nose to the trunk,
  // an ivory zig-zag band painted round it
  const aw = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  w.put(N, w.team, coat(hd, (a) => 0.3 + 0.015 * Math.sin(a * 7) - 0.26 * Math.max(0, 1 - aw(a) / 0.3) - 0.2 * Math.max(0, -Math.cos(a)), k(0.96), 0.014, 72, 10), hdM);
  w.put(N, w.ivory, stroke(hd, Array.from({ length: 29 }, (_, q): Pt => [(q / 28 - 0.5) * Math.PI * 2 * 0.5, q % 2 ? 0.5 : 0.41]), k(0.045), 0.03, 0.5, 112), hdM);
  // brass studs hammered down the point of the war cap, to lead the charge with
  for (const y of [0.12, 0.26, 0.6, 0.72]) {
    const p = Vector3.TransformCoordinates(new Vector3(0, y, hd.r(y) + 0.015), hdM);
    w.ball(N, w.brass, 0.045, p.x, p.y, p.z, 8);
  }
  const rx = 0.5, e = 0.012;
  for (const x of [-1, 1]) {
    // heavy brows crashing down toward the trunk, small slit eyes set wide under them
    w.put(N, w.ink, stroke(hd, [[x * 0.16, 0.16], [x * 0.26, 0.2], [x * 0.38, 0.27]], leaf(0.075), e * 2, rx, 10), hdM);
    w.put(N, w.ink, stroke(hd, [[x * 0.2, 0.1], [x * 0.27, 0.115], [x * 0.35, 0.13]], leaf(0.04), e * 2, rx, 8), hdM);
    // ivory war stripes on the cheeks
    for (const dy of [0, 0.09]) w.put(N, w.ivory, stroke(hd, [[x * 0.25, 0.02 - dy], [x * 0.38, 0.05 - dy]], leaf(0.05), e * 2.2, rx, 6), hdM);
    w.put(N, w.rouge, blob(hd, x * 0.42, -0.08, 0.07, 0.05, e, rx), hdM);
  }
  // small round ears, turned like drum lids, enamel inside
  for (const x of [-1, 1]) {
    const eM = at(x * 0.42, 0.18, 0.05, 0, 0, -x * (Math.PI / 2 - 0.35));
    const ear = new Profile([[0, 0.22], [0.04, 0.24], [0.08, 0.2], [0.1, 0]]);
    w.put(N, w.maple, turn(ear, 18, 2), eM);
    w.put(N, w.team, turn(new Profile([[0.07, 0.17], [0.11, 0]]), 18, 1), eM);
  }

  // ---- the trunk: stacked rings on a walnut core, curled up and forward to trumpet the charge ----
  const tp = [[0, -0.02, 0.5], [0, -0.32, 0.68], [0, -0.55, 0.86], [0, -0.6, 1.08], [0, -0.45, 1.28], [0, -0.18, 1.36], [0, 0.04, 1.3]];
  const path = spline(tp, 40).map((p) => new Vector3(p[0], p[1], p[2]));
  w.put(N, w.walnut, tube(path, (t) => 0.13 - 0.07 * t, 8));
  let s = 0;
  const lens = [0];
  for (let j = 1; j < path.length; j++) lens.push((s += Vector3.Distance(path[j], path[j - 1])));
  let d = 0.08, ringN = 0;
  while (d < s - 0.05) {
    let j = 0;
    while (j < lens.length - 2 && lens[j + 1] < d) j++;
    const c = path[j], dir = path[j + 1].subtract(path[Math.max(0, j - 1)]).normalize();
    const t = d / s, r = 0.2 - 0.1 * t, h = r * 0.55;
    const ringP = new Profile([[-h / 2, r * 0.75], [-h * 0.3, r * 0.97], [0, r], [h * 0.3, r * 0.97], [h / 2, r * 0.75]]);
    w.put(N, ringN % 2 ? w.oak : w.team, turn(ringP, 16, 2), at(c.x, c.y, c.z, Math.atan2(dir.z, dir.y)));
    d += h * 1.05;
    ringN++;
  }
  // a brass bell-mouth at the tip
  const end = path[path.length - 1], endDir = end.subtract(path[path.length - 3]).normalize();
  w.put(N, w.brass, turn(new Profile([[-0.04, 0.09], [0.04, 0.11], [0.1, 0.15], [0.12, 0.12]]), 16, 2), at(end.x, end.y, end.z, Math.atan2(endDir.z, endDir.y)));

  // ---- a necklace of giant fangs round the throat ----
  const nf = 9;
  const neckR = (a: number) => new Vector3(Math.sin(a) * 0.5, -0.24 - 0.12 * Math.cos(a), 0.12 + Math.cos(a) * 0.42);
  w.put(N, w.leather, tube(Array.from({ length: 15 }, (_, j) => neckR(((j - 7) / 7) * 1.5)), k(0.035), 6));
  for (let j = 0; j < nf; j++) {
    const a = ((j - (nf - 1) / 2) / ((nf - 1) / 2)) * 1.3, p = neckR(a);
    const L = 0.3 - 0.12 * Math.abs(a) / 1.3;
    w.put(N, w.ivory, turn(new Profile([[-L, 0], [-L * 0.6, 0.045], [-0.05, 0.07], [0, 0.06]]), 10, 2), at(p.x, p.y, p.z + 0.03, -0.35, a * 0.8));
  }

  // ---- legs: fat turned columns ending in great stamping drum-feet ----
  for (const g of legs) {
    w.limb(g.hp, 0.45, 0.25, 0.23, w.oak, w.walnut, 0.25);
    w.peg(g.kn, w.walnut, 0.23);
    const shin = new Profile([[-0.42, 0.22], [-0.3, 0.2], [-0.15, 0.21], [0, 0.2]]);
    w.put(g.kn, w.maple, turn(shin, 16, 2));
    // enamel war bands on the shins
    w.put(g.kn, w.team, coat(shin, (a) => -0.32 + 0.02 * Math.sin(a * 3), (a) => -0.1 + 0.02 * Math.sin(a * 4 + 1), 0.012, 20, 3));
    w.put(g.kn, w.ivory, coat(shin, k(-0.25), k(-0.2), 0.02, 18, 1));
    // the foot: a squat drum wider than the leg, brass rims and studs, its side dipped in enamel
    const foot = new Profile([[-0.6, 0.3], [-0.585, 0.34], [-0.5, 0.36], [-0.43, 0.34], [-0.4, 0.28], [-0.38, 0.2]]);
    w.put(g.kn, w.walnut, turn(foot, 24, 2));
    w.put(g.kn, w.team, coat(foot, k(-0.565), k(-0.45), 0.012, 24, 2));
    w.put(g.kn, w.brass, coat(foot, k(-0.6), k(-0.575), 0.012, 24, 1));
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * Math.PI * 2 + 0.3, r = foot.r(-0.51) + 0.02;
      w.ball(g.kn, w.brass, 0.028, Math.sin(a) * r, -0.51, Math.cos(a) * r, 6);
    }
  }
  w.finish();
}

const design: UnitDesign = { build };
export default design;
