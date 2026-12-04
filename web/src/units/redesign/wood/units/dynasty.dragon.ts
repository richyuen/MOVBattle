import { Matrix, TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, archDoor, ballGeo } from "../shop";

// The dragon: a pot-bellied stove that got up and walked. A turned oak belly with a brass firebox door glowing in
// it, a long snout with the jaws hanging open on the fire inside, turned finials down the back, enamel bat wings,
// a ringed tail dragging behind and great clawed feet. Smoke-blackened nostrils.

function dragon(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const T = b.torso, N = b.neck;

  // ---- the stove belly ----
  const top = m.torso + 0.02 * u;
  const belly = new Profile([[-0.3 * u, 0.2 * u], [-0.26 * u, 0.27 * u], [-0.14 * u, 0.33 * u], [0.04 * u, 0.345 * u], [0.2 * u, 0.31 * u], [0.32 * u, 0.24 * u], [top - 0.04 * u, 0.17 * u], [top, 0.13 * u]]);
  w.put(T, w.oak, turn(belly, 28, 3));
  // enamel over the shoulders and chest, its lower edge dripping
  w.put(T, w.team, coat(belly, (a) => (0.24 + 0.035 * Math.sin(a * 5 + 1) + 0.02 * Math.sin(a * 11) - 0.2 * Math.max(0, -Math.cos(a))) * u, k(top - 0.01 * u), 0.014 * u, 36, 8));
  // brass hoops round the belly
  for (const y of [-0.25, 0.17]) w.put(T, w.brass, coat(belly, k((y - 0.022) * u), k((y + 0.022) * u), 0.02 * u, 28, 1));
  w.put(T, w.maple, blob(belly, 0.4 * u, 0.3 * u, 0.05 * u, 0.03 * u, 0.02 * u, 0.3 * u, 0.25, 3));
  // the firebox door on the belly: brass frame, glowing coals, grate bars
  const dy = -0.04 * u, dz = belly.r(dy);
  const bow = (x: number) => -(x * x) / (2 * 0.34 * u);
  w.put(T, w.brass, plate(archDoor(0.4 * u, 0.3 * u, 0.07 * u), 0.04 * u, 0.012 * u, bow), at(0, dy, dz + 0.006 * u));
  w.put(T, w.flame, plate(archDoor(0.31 * u, 0.22 * u, 0.055 * u), 0.04 * u, 0.012 * u, bow), at(0, dy, dz + 0.016 * u));
  for (const x of [-0.1, -0.034, 0.034, 0.1]) w.put(T, w.ink, tube([new Vector3(x * u, dy - 0.11 * u, dz + 0.04 * u + bow(x * u)), new Vector3(x * u, dy + 0.11 * u, dz + 0.04 * u + bow(x * u))], k(0.011 * u), 6));
  w.ball(T, w.brass, 0.03 * u, 0.18 * u, dy, dz + 0.03 * u + bow(0.15 * u), 8);
  w.put(b.hip, w.walnut, turn(new Profile([[-0.2, 0], [-0.13, 0.2], [0, 0.26], [0.1, 0.24]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.07 * u], [-m.shoulderX * 0.6, 0.09 * u], [0, 0.09 * u], [m.shoulderX * 0.6, 0.09 * u], [m.shoulderX, 0.07 * u]]);
  w.put(T, w.walnut, turn(yoke, 14, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));

  // turned walnut finials down the back, largest at the shoulders
  for (let j = 0; j < 5; j++) {
    const y = top - 0.06 * u - j * 0.15 * u, r = belly.r(y), s = 1 - j * 0.12;
    const fin = new Profile([[0, 0.05], [0.03, 0.06], [0.06, 0.035], [0.1, 0.05], [0.14, 0.03], [0.18, 0]], u * s);
    w.put(T, w.walnut, turn(fin, 10, 2), at(0, y, -r + 0.03 * u, -Math.PI / 2 - 0.35));
  }

  // bat wings: enamel webs on walnut ribs, swept back and up from the shoulder blades
  for (const s of sides(ctx)) {
    const x0 = s.sx * 0.12 * u, y0 = 0.42 * u, z0 = -0.24 * u;
    const web: Pt[] = [[0, 0], [0.1, 0.18], [0.3, 0.42], [0.56, 0.62], [0.62, 0.44], [0.54, 0.3], [0.5, 0.14], [0.38, 0.17], [0.3, 0.02], [0.16, 0.05], [0.1, -0.1]].map(([x, y]): Pt => [s.sx * x * u, y * u]);
    const W = Matrix.Scaling(1.3, 1.3, 1.3).multiply(at(x0, y0, z0, 0, s.sx * 0.65, 0));
    w.put(T, w.team, plate(web, 0.03 * u, 0.01 * u), W);
    for (const [ex, ey] of [[0.62, 0.44], [0.5, 0.14], [0.3, 0.02]]) w.put(T, w.walnut, tube([new Vector3(0, 0, 0), new Vector3(s.sx * ex * u, ey * u, 0)].map((v) => Vector3.TransformCoordinates(v, W)), (t) => (0.03 - 0.016 * t) * u, 6));
    w.put(T, w.walnut, tube([new Vector3(0, 0, 0), new Vector3(s.sx * 0.3 * u, 0.42 * u, 0), new Vector3(s.sx * 0.56 * u, 0.62 * u, 0)].map((v) => Vector3.TransformCoordinates(v, W)), (t) => (0.04 - 0.02 * t) * u, 6, 8));
    const tip = Vector3.TransformCoordinates(new Vector3(s.sx * 0.56 * u, 0.62 * u, 0), W);
    w.ball(T, w.brass, 0.035 * u, tip.x, tip.y, tip.z, 8);
    w.ball(T, w.walnut, 0.06 * u, x0, y0, z0 + 0.02 * u, 10);
  }

  // ---- the tail, dragging behind, ringed in brass, a turned spade at the end ----
  const tailPts = [new Vector3(0, -0.02 * u, -0.2 * u), new Vector3(0, -0.2 * u, -0.5 * u), new Vector3(0.04 * u, -0.42 * u, -0.82 * u), new Vector3(0.14 * u, -0.56 * u, -1.12 * u), new Vector3(0.3 * u, -0.6 * u, -1.34 * u)];
  w.put(b.hip, w.oak, tube(tailPts, (t) => (0.15 - 0.11 * t) * u, 12, 20));
  const tailEnd = tailPts[4], tailDir = tailEnd.subtract(tailPts[3]).normalize();
  const spadeM = Matrix.RotationX(Math.PI / 2).multiply(Matrix.RotationY(Math.atan2(tailDir.x, tailDir.z))).multiply(Matrix.Translation(tailEnd.x, tailEnd.y, tailEnd.z));
  const spade = new Profile([[-0.02, 0.04], [0.04, 0.1], [0.1, 0.13], [0.16, 0.1], [0.24, 0]], u);
  w.put(b.hip, w.team, turn(spade, 4, 2), Matrix.Scaling(1, 1, 0.45).multiply(spadeM));
  const ringPath = (t: number) => { const j = Math.min(3, Math.floor(t * 4)), f = t * 4 - j; return Vector3.Lerp(tailPts[j], tailPts[j + 1], f); };
  for (const t of [0.2, 0.45, 0.7]) { const c = ringPath(t); w.ball(b.hip, w.brass, (0.15 - 0.11 * t) * u * 1.12, c.x, c.y, c.z, 10); }

  // ---- limbs: stout turned legs, short clawed arms ----
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.12 * u, 0.1 * u, w.oak, w.walnut, 0.13 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.1, 0.15], [-0.04, 0.17], [0.04, 0.15], [0.09, 0.09], [0.11, 0]], u), 16, 2), at(s.sx * 0.015 * u, 0, 0, 0, 0, -s.sx * 0.3));
    const fa = w.limb(s.el, m.foreArm, 0.1 * u, 0.085 * u, w.maple, w.walnut, 0.1 * u);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.74), k(-m.foreArm * 0.66), 0.012 * u, 14, 1));
    w.fist(s.ha, 0.1 * u, s.sx, w.maple);
    for (const a of [-0.5, 0, 0.5]) w.put(s.ha, w.ivory, turn(new Profile([[0, 0.028], [0.04, 0.024], [0.09, 0]], u), 8, 2), at(Math.sin(a) * 0.07 * u, -0.1 * u, 0.08 * u + Math.cos(a) * 0.02 * u, Math.PI / 2 + 0.6, a * 0.6, 0));
    w.limb(s.hp, m.thigh, 0.16 * u, 0.13 * u, w.oak, w.walnut, 0.16 * u);
    const sh = w.limb(s.kn, m.shin - 0.07 * u, 0.12 * u, 0.1 * u, w.maple, w.walnut, 0.12 * u);
    w.put(s.kn, w.team, coat(sh, (a) => -m.shin * (0.5 + 0.04 * Math.sin(a * 3)), k(-m.shin * 0.3), 0.012 * u, 16, 2));
    // a great round foot with three ivory claws
    w.clog(s.kn, 0.17 * u, 0.24 * u, 0.13 * u, w.oak, w.walnut);
    for (const a of [-0.45, 0, 0.45]) w.put(s.kn, w.ivory, turn(new Profile([[0, 0.04], [0.05, 0.034], [0.1, 0]], u), 8, 2), at(Math.sin(a) * 0.15 * u, -m.shin + 0.04 * u, 0.06 * u + Math.cos(a) * 0.16 * u, Math.PI / 2 - 0.25, a, 0));
  }

  // ---- the head: raised and thrust forward on a stovepipe neck; a long turned snout, jaws open on the fire ----
  const hs = 1.3, lift = 0.2 * u, fwd = 0.16 * u;
  const HM = Matrix.Scaling(hs, hs, hs).multiply(Matrix.Translation(0, lift, fwd));
  const H = (M: Matrix) => M.multiply(HM);
  const pipe = new Profile([[-0.06 * u, 0.17 * u], [-0.03 * u, 0.19 * u], [0.05 * u, 0.17 * u], [0.12 * u, 0.15 * u], [0.42 * u, 0.15 * u]]);
  const pipeM = at(0, 0, 0, 0.27);
  w.put(N, w.oak, turn(pipe, 18, 2), pipeM);
  for (const y of [-0.035, 0.16, 0.3]) w.put(N, w.brass, coat(pipe, k(y * u), k((y + 0.035) * u), 0.01 * u, 18, 1), pipeM);
  const hy = 0.24 * u, hz = 0.0;
  const skull = new Profile([[-0.2, 0], [-0.14, 0.15], [0, 0.205], [0.12, 0.18], [0.2, 0]], u);
  const skullM = H(at(0, hy + 0.06 * u, hz - 0.04 * u, 0, 0, 0, 1, 1, 1.05));
  w.put(N, w.oak, turn(skull, 22, 3), skullM);
  // the snout: built up +Y and laid forward along +Z, dipping a little
  const snout = new Profile([[0, 0.15], [0.12, 0.155], [0.3, 0.13], [0.46, 0.11], [0.56, 0.1], [0.62, 0.06], [0.64, 0]], u);
  const snoutM = H(Matrix.Scaling(1, 1, 0.78).multiply(at(0, hy + 0.02 * u, hz, Math.PI / 2 - 0.04)));
  w.put(N, w.oak, turn(snout, 18, 3), snoutM);
  // enamel over the bridge of the nose (the top of the laid-down snout is its back, angle PI) and over the skull cap
  w.put(N, w.team, coat(snout, (a) => (Math.cos(a) < -0.35 ? 0.05 : 0.6) * u, (a) => (Math.cos(a) < -0.35 ? 0.5 : 0.6) * u, 0.01 * u, 24, 5), snoutM);
  w.put(N, w.team, coat(skull, (a) => (Math.cos(a) > -0.3 ? 0.2 : -0.12 + 0.03 * Math.sin(a * 5)) * u, k(0.2 * u), 0.012 * u, 26, 5), skullM);
  // the lower jaw hanging open
  const jaw = new Profile([[0, 0.12], [0.15, 0.12], [0.35, 0.1], [0.5, 0.075], [0.56, 0]], u);
  const jawM = H(Matrix.Scaling(1, 1, 0.55).multiply(at(0, hy - 0.07 * u, hz, Math.PI / 2 + 0.72)));
  w.put(N, w.oak, turn(jaw, 16, 2), jawM);
  // teeth: ivory pegs down the upper lip and up from the jaw
  for (const [x, z] of [[-0.085, 0.4], [0.085, 0.4], [-0.07, 0.52], [0.07, 0.52], [-0.1, 0.26], [0.1, 0.26]]) {
    const p = Vector3.TransformCoordinates(new Vector3(x * u, z * u, 0.08 * u), snoutM);
    w.put(N, w.ivory, turn(new Profile([[0, 0.026], [0.03, 0.02], [0.065, 0]], u * hs), 8, 2), at(p.x, p.y + 0.01 * u, p.z, Math.PI));
  }
  for (const [x, z] of [[-0.065, 0.36], [0.065, 0.36], [-0.08, 0.22], [0.08, 0.22]]) {
    const p = Vector3.TransformCoordinates(new Vector3(x * u, z * u, -0.1 * u), jawM);
    w.put(N, w.ivory, turn(new Profile([[0, 0.024], [0.03, 0.018], [0.055, 0]], u * hs), 8, 2), at(p.x, p.y, p.z, -0.3));
  }
  // the fire in the throat
  w.put(N, w.flame, ballGeo(0.11 * u, 12), H(at(0, hy - 0.08 * u, 0.28 * u, 0, 0, 0, 1, 0.75, 2.4)));
  // nostrils: two sooty slots at the very tip, still smoking
  for (const x of [-1, 1]) {
    const p = Vector3.TransformCoordinates(new Vector3(x * 0.045 * u, 0.6 * u, -0.035 * u), snoutM);
    w.put(N, w.ink, ballGeo(0.026 * u * hs, 8), at(p.x, p.y, p.z, 0, 0, 0, 1, 0.6, 1));
  }
  // eyes: brass bosses bulging out past the snout either side, each with a narrow angry ink slit and a walnut brow
  const er = 0.078 * u, eye = new Profile([[-er, 0], [0, er], [er, 0]]);
  for (const x of [-1, 1]) {
    const EM = at(x * 0.12 * u, 0.12 * u, 0.1 * u, -0.3, x * 0.6, 0).multiply(skullM);
    w.put(N, w.brass, turn(eye, 14, 4), EM);
    w.put(N, w.ink, stroke(eye, [[-x * 0.045 * u, 0.012 * u], [0, -0.004 * u], [x * 0.045 * u, 0.006 * u]], leaf(0.026 * u), 0.004 * u, er, 8), EM);
    w.put(N, w.walnut, tube([new Vector3(-x * 0.055 * u, 0.04 * u, 0.045 * u), new Vector3(0, 0.068 * u, 0.04 * u), new Vector3(x * 0.06 * u, 0.04 * u, 0.02 * u)].map((v) => Vector3.TransformCoordinates(v, EM)), (t) => (0.03 - 0.015 * t) * u, 6, 8));
    w.put(N, w.rouge, blob(skull, x * 0.17 * u, -0.03 * u, 0.04 * u, 0.025 * u, 0.006 * u, 0.205 * u), skullM);
  }
  // finials over the skull, continuing the row down the back
  for (let j = 0; j < 3; j++) {
    const s = 0.8 + j * 0.12, z = -0.02 * u - j * 0.12 * u, y = hy + 0.06 * u + skull.r(z + 0.04 * u) * 0.95;
    w.put(N, w.walnut, turn(new Profile([[0, 0.05], [0.03, 0.06], [0.06, 0.035], [0.1, 0.05], [0.14, 0.03], [0.18, 0]], u * s), 10, 2), H(at(0, y - 0.03 * u, z, -0.5 - j * 0.25)));
  }

  // the fire leaves from the front of the jaws
  const mouthAt = Vector3.TransformCoordinates(new Vector3(0, hy - 0.08 * u, 0.6 * u), HM);
  let mouth = b.root.getChildTransformNodes(false).find((n) => n.name === "dragonMouth");
  if (!mouth) mouth = new TransformNode("dragonMouth", ctx.scene);
  mouth.parent = N;
  mouth.position.copyFrom(mouthAt);
  mouth.rotation.set(0, 0, 0);
  mouth.rotationQuaternion = null;
  w.finish();
}

const design: UnitDesign = { build: dragon };
export default design;
