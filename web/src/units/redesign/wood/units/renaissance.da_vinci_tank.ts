import { TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, DEG } from "../shop";

// The great timepiece: an inventor's hunter-case pocket watch the size of a cottage, rolled to war on four walnut
// clock gears. Its case is banded in glossy team enamel between brass rims, the ivory dial on top with its inked hours
// and blued hands, the crown and its big brass bow ring stood up at the front like a figurehead, and the hinged lid
// flung open behind it like a great round shield, a star engraved inside. Round its belly turns a walnut bezel set
// with twelve fat brass bombards, one at every hour, and the whole ring whirls when it fires. In the middle of the
// dial, where the hands meet, the little watchmaker peers out of his hatch with a loupe screwed into one eye.
//
// A vehicle rig: the humanoid joints sit at one point, so the watch is built on a still node of ours under
// `davinci_chassis` and the gun ring on one under `davinci_spin` (which spins round and round in battle), both in
// metres. The game's sixteen muzzle nodes and its smoke and impact sockets are moved onto the bombards' mouths.
// The linked crew rig would stand on the dial, so it draws nothing: the watchmaker is part of the machine.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const circle = (r: number, y: number, n = 48): Vector3[] => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2; return V(Math.sin(a) * r, y, Math.cos(a) * r); });

// sizes in metres
const LIFT = 0.3; // the watch rides this high on its gears
const GY = 0.72 + LIFT; // the gun ring's height
const GR = 2.0; // where the bombards sit on the bezel
const GUNS = 12;
const BL = 1.35; // bombards stretched long
const MOUTH = 0.86 * BL; // a bombard's length out from the bezel

function gear(teeth: number, r0: number, r1: number): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < teeth; j++) {
    const a = (j / teeth) * Math.PI * 2, d = (Math.PI * 2) / teeth;
    for (const [f, r] of [[0, r0], [0.18, r1], [0.5, r1], [0.68, r0]] as const) out.push([Math.cos(a + f * d) * r, Math.sin(a + f * d) * r]);
  }
  return out;
}

function star(points: number, r0: number, r1: number): Pt[] {
  return Array.from({ length: points * 2 }, (_, j) => { const a = (j / (points * 2)) * Math.PI * 2 + Math.PI / 2, r = j % 2 ? r1 : r0; return [Math.cos(a) * r, Math.sin(a) * r] as Pt; });
}

function watch(w: Workshop, R: TransformNode): void {
  // ---- the case: a fat turned body, team enamel band between brass rims
  const caseP = new Profile([[0.42, 0], [0.45, 1.22], [0.55, 1.64], [0.72, 1.92], [0.95, 2.02], [1.22, 2.0], [1.42, 1.91], [1.5, 1.82]]);
  w.put(R, w.maple, turn(caseP, 48, 3));
  w.put(R, w.team, coat(caseP, (a) => 0.88 + 0.03 * Math.sin(a * 5 + 1) + 0.015 * Math.sin(a * 13), (a) => 1.36 + 0.015 * Math.sin(a * 7), 0.012, 64, 6));
  w.put(R, w.brass, coat(caseP, k(1.37), k(1.47), 0.02, 48, 2));
  w.put(R, w.brass, coat(caseP, k(0.8), k(0.86), 0.02, 48, 1));
  // enamel knocked off here and there
  for (const [a, y, s] of [[2.2, 1.05, 3], [-0.9, 1.2, 5], [3.6, 1.0, 7], [0.5, 1.25, 2]] as const) w.put(R, w.maple, blob(caseP, a, y, 0.13, 0.06, 0.016, 1, 0.3, s));

  // ---- the dial: ivory, the hours inked on, blued hands
  const dial = new Profile([[1.44, 1.8], [1.52, 1.8], [1.56, 1.71], [1.62, 1.0], [1.64, 0]]);
  w.put(R, w.ivory, turn(dial, 48, 3));
  w.put(R, w.brass, tube(circle(1.79, 1.53), k(0.075), 8));
  w.put(R, w.ink, tube(circle(1.64, 1.574, 48), k(0.02), 5));
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2, big = j % 3 === 0, r0 = big ? 1.2 : 1.33;
    w.put(R, w.ink, tube([V(Math.sin(a) * r0, 1.6, Math.cos(a) * r0), V(Math.sin(a) * 1.58, 1.585, Math.cos(a) * 1.58)], k(big ? 0.07 : 0.04), 6));
  }
  // hands: a spade hour hand pointing ahead (it aims), a long minute hand
  const hourH: Pt[] = [[0.06, 0], [0.05, 0.7], [0.2, 0.86], [0.12, 1.05], [0, 1.2], [-0.12, 1.05], [-0.2, 0.86], [-0.05, 0.7], [-0.06, 0]];
  w.put(R, w.ink, plate(hourH, 0.04, 0.012), at(0, 1.66, 0, Math.PI / 2, 0, 0, 0.84));
  const minH: Pt[] = [[0.045, 0], [0.03, 1.4], [0.08, 1.48], [0, 1.72], [-0.08, 1.48], [-0.03, 1.4], [-0.045, 0]];
  w.put(R, w.ink, plate(minH, 0.035, 0.01), at(0, 1.69, 0, Math.PI / 2, -125 * DEG, 0, 0.84));

  // ---- the watchmaker's hatch where the hands meet, and the watchmaker in it
  // a fluted brass turret rising from the hands' pivot, its walnut hatch rim
  const hatch = new Profile([[1.6, 0.5], [1.66, 0.54], [1.74, 0.48], [2.0, 0.42], [2.2, 0.44], [2.26, 0.5], [2.3, 0.46]]);
  w.put(R, w.brass, turn(hatch, 24, 2));
  w.put(R, w.walnut, turn(new Profile([[2.18, 0.47], [2.3, 0.47]]), 22, 1));
  // the watchmaker, drawn at 1.4x his size so he reads from across the field
  const HS = 1.35, HB = 2.12;
  const head = new Profile([[-0.05, 0.12], [0.0, 0.2], [0.1, 0.29], [0.24, 0.31], [0.38, 0.27], [0.48, 0.15], [0.52, 0]], HS);
  const hM = at(0, HB, 0.02);
  w.put(R, w.maple, turn(head, 22, 3), hM);
  const hr = 0.3 * HS, e = 0.01;
  const ey = 0.27 * HS;
  // one eye squinted shut, the other behind a brass loupe
  w.put(R, w.ink, stroke(head, [[0.04 * HS, ey], [0.1 * HS, ey - 0.012], [0.16 * HS, ey]], leaf(0.034), e, hr, 6), hM);
  const lz = 0.02 + head.r(ey), lx = -0.12 * HS;
  w.put(R, w.brass, turn(new Profile([[0, 0.1], [0.04, 0.11], [0.17, 0.09], [0.2, 0.1]]), 14, 1), at(lx, HB + ey, lz - 0.05, Math.PI / 2));
  w.put(R, w.ink, turn(new Profile([[0.0, 0.08], [0.012, 0.08]]), 14, 1), at(lx, HB + ey, lz + 0.145, Math.PI / 2));
  w.put(R, w.rouge, blob(head, 0.2 * HS, 0.2 * HS, 0.06, 0.045, e * 0.7, hr), hM);
  w.put(R, w.rouge, blob(head, -0.21 * HS, 0.2 * HS, 0.06, 0.045, e * 0.7, hr), hM);
  w.put(R, w.ink, stroke(head, [[-0.09, 0.2], [0, 0.18], [0.09, 0.2]], leaf(0.026), e, hr, 8), hM);
  // a walnut beard and a floppy team beret
  w.put(R, w.walnut, turn(new Profile([[-0.12, 0], [-0.06, 0.12], [0.02, 0.16], [0.08, 0.1], [0.1, 0]], HS), 14, 2), at(0, HB + 0.12, 0.27, 0.9));
  const beret = new Profile([[0, 0.3], [0.04, 0.36], [0.08, 0.34], [0.11, 0.2], [0.13, 0]], HS);
  w.put(R, w.team, turn(beret, 22, 2), at(0.05, HB + 0.38 * HS, -0.03, -0.18, 0, 0.22));
  w.ball(R, w.brass, 0.055, 0.12, HB + 0.58 * HS, -0.06, 8);

  // ---- the crown and the bow ring stood up at the front
  const stem = new Profile([[0, 0.16], [0.3, 0.15], [0.34, 0.2], [0.42, 0.2]]);
  w.put(R, w.brass, turn(stem, 16, 1), at(0, 1.42, 1.85, Math.PI / 2));
  const crown = new Profile([[0, 0.24], [0.04, 0.34], [0.32, 0.34], [0.36, 0.26], [0.4, 0]]);
  w.put(R, w.brass, turn(crown, 24, 2), at(0, 1.42, 2.27, Math.PI / 2));
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2;
    w.put(R, w.walnut, tube([V(Math.sin(a) * 0.345, 1.42 + Math.cos(a) * 0.345, 2.33), V(Math.sin(a) * 0.345, 1.42 + Math.cos(a) * 0.345, 2.57)], k(0.03), 5));
  }
  const bow: Vector3[] = Array.from({ length: 41 }, (_, j) => { const a = (j / 40) * Math.PI * 2; return V(Math.sin(a) * 0.6, 1.88 + Math.cos(a) * 0.46, 2.43); });
  w.put(R, w.brass, tube(bow, k(0.085), 10));
  for (const sx of [-1, 1]) w.ball(R, w.brass, 0.12, sx * 0.58, 1.75, 2.43, 10);

  // ---- the lid flung open behind like a great round shield
  const tilt = 18 * DEG, LR = 1.65;
  const hinge = V(0, 1.5, -1.87);
  const up = V(0, Math.cos(tilt), -Math.sin(tilt));
  const c = hinge.add(up.scale(LR + 0.04));
  const LM = at(c.x, c.y, c.z, -(Math.PI / 2 + tilt));
  const lens = new Profile([[0, LR], [0.07, LR], [0.15, LR * 0.9], [0.24, LR * 0.62], [0.3, 0]]);
  w.put(R, w.maple, turn(lens, 48, 3), LM);
  w.put(R, w.team, coat(lens, (a) => 0.06 + 0.012 * Math.sin(a * 5 + 2), k(0.285), 0.012, 56, 7), LM);
  for (const y of [0.13, 0.2]) w.put(R, w.brass, coat(lens, k(y), k(y + 0.012), 0.022, 48, 1), LM);
  w.put(R, w.brass, turn(new Profile([[0.26, 0.3], [0.32, 0.3], [0.38, 0.16], [0.4, 0]]), 16, 2), LM);
  // inside: a team enamel face with an ivory star and ring engraved on it
  w.put(R, w.team, turn(new Profile([[-0.03, LR - 0.12], [-0.005, LR - 0.12]]), 48, 1), LM);
  const inner = (y: number) => at(0, y, 0, Math.PI / 2).multiply(LM);
  w.put(R, w.ivory, plate(star(8, 1.15, 0.41), 0.03, 0.01), inner(-0.04));
  w.put(R, w.brass, tube(circle(1.38, -0.035, 56), k(0.05), 6), LM);
  w.put(R, w.brass, turn(new Profile([[-0.12, 0.2], [-0.03, 0.22], [0, 0.0]]), 16, 1), LM);
  // the hinge: brass knuckles on a walnut pin
  w.put(R, w.walnut, turn(new Profile([[-0.75, 0.07], [0.75, 0.07]]), 10, 1), at(hinge.x, hinge.y, hinge.z, 0, 0, Math.PI / 2));
  for (const x of [-0.6, 0, 0.6]) w.put(R, w.brass, turn(new Profile([[-0.16, 0.1], [-0.12, 0.13], [0.12, 0.13], [0.16, 0.1]]), 12, 1), at(x, hinge.y, hinge.z, 0, 0, Math.PI / 2));
  // the hinge arm joining lid to case
  w.put(R, w.brass, tube([V(0, 1.4, -1.8), hinge, hinge.add(up.scale(0.3))], k(0.1), 8));

  // ---- four walnut clock gears to roll on, axles under the belly
  for (const z of [-1.0, 1.0]) {
    w.put(R, w.walnut, turn(new Profile([[-1.6, 0.09], [1.6, 0.09]]), 10, 1), at(0, 0.6 - LIFT, z, 0, 0, Math.PI / 2));
    for (const sx of [-1, 1]) {
      const gx = sx * 1.45, gy = 0.6 - LIFT;
      w.put(R, w.oak, plate(gear(14, 0.5, 0.58), 0.2, 0.03), at(gx, gy, z, 0, Math.PI / 2));
      w.put(R, w.brass, turn(new Profile([[-0.14, 0.13], [-0.1, 0.18], [0.1, 0.18], [0.14, 0.13]]), 12, 1), at(gx, gy, z, 0, 0, Math.PI / 2));
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * Math.PI * 2 + Math.PI / 4;
        w.put(R, w.walnut, tube([V(gx, gy + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32), V(gx, gy, z)], k(0.04), 5));
        w.put(R, w.ink, turn(new Profile([[-0.11, 0.1], [0.11, 0.1]]), 10, 1), at(gx, gy + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3, 0, 0, Math.PI / 2));
      }
    }
  }
}

function gunRing(w: Workshop, Q: TransformNode): void {
  // the walnut bezel the bombards ride on
  w.put(Q, w.walnut, tube(circle(GR - 0.02, GY, 64), k(0.15), 10));
  w.put(Q, w.brass, tube(circle(GR + 0.02, GY + 0.14, 64), k(0.04), 6));
  w.put(Q, w.brass, tube(circle(GR + 0.02, GY - 0.14, 64), k(0.04), 6));
  const barrel = new Profile([[-0.06, 0.0], [0.0, 0.16], [0.08, 0.21], [0.18, 0.2], [0.24, 0.17], [0.52, 0.145], [0.62, 0.16], [0.74, 0.21], [0.82, 0.25], [0.86, 0.24]], BL, 1);
  for (let j = 0; j < GUNS; j++) {
    const a = (j / GUNS) * Math.PI * 2;
    const M = at(Math.sin(a) * GR, GY, Math.cos(a) * GR, Math.PI / 2, a);
    w.put(Q, w.brass, turn(barrel, 14, 2), M);
    w.put(Q, w.team, coat(barrel, k(0.3 * BL), k(0.42 * BL), 0.012, 14, 1), M);
    w.put(Q, w.team, coat(barrel, k(0.64 * BL), k(0.7 * BL), 0.012, 14, 1), M);
    w.put(Q, w.ink, turn(new Profile([[MOUTH - 0.01, 0.17], [MOUTH + 0.005, 0.17]]), 14, 1), M);
    // a walnut cheek block either side, pinned to the bezel
    for (const s of [-1, 1]) w.put(Q, w.walnut, plate([[-0.08, -0.12], [0.08, -0.12], [0.1, 0.1], [-0.1, 0.1]], 0.06, 0.02), at(s * 0.2, 0.12, 0, 0, Math.PI / 2).multiply(M));
  }
}

function build(ctx: DesignContext): void {
  if (ctx.crew) return;
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const chassis = find(root, "davinci_chassis") ?? root;
  const spin = find(root, "davinci_spin") ?? chassis;
  const cs = chassis.scaling.x || 1, ss = spin.scaling.x || 1;
  const R = new TransformNode("timepiece_case", ctx.scene);
  R.parent = chassis;
  R.scaling.setAll(1 / cs);
  R.position.y = LIFT / cs;
  const Q = new TransformNode("timepiece_guns", ctx.scene);
  Q.parent = spin;
  Q.scaling.setAll(1 / ss);
  watch(w, R);
  gunRing(w, Q);
  w.finish();

  // the game's muzzles onto the bombards' mouths, the nearest gun to each
  for (let m = 0; m < 16; m++) {
    const n = find(root, `davinci_muzzle_${m}`);
    if (!n) continue;
    const a0 = Math.atan2(n.position.x, n.position.z);
    const j = Math.round((a0 / (Math.PI * 2)) * GUNS);
    const a = (j / GUNS) * Math.PI * 2, r = GR + MOUTH + 0.05;
    n.position.set((Math.sin(a) * r) / ss, GY / ss, (Math.cos(a) * r) / ss);
  }
  const front = (GR + MOUTH + 0.05) / cs;
  find(root, "davinci_smoke_socket")?.position.set(0, GY / cs, front);
  find(root, "davinci_impact_socket")?.position.set(0, GY / cs, front - 0.05 / cs);
}

const design: UnitDesign = { build };
export default design;
