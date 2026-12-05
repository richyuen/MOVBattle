import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, roundRect, sides, ballGeo } from "../shop";

// The pack-walker: a lanky, nervous fellow in a team dust-coat who keeps a troop of scrappers the way other people keep
// dogs. Three knee-high helmeted brawlers strain ahead of him on leather leads clipped to his belt, clubs up, itching
// to be let off; a barred crate on his back holds the next litter (one glares out through the bars). He blows his
// brass whistle to send them in, and leans on a herding crook; he never fights himself.
//
// The rig: the game spawns two humanoid figures on one spot for him, a tall one (scale 1.2) and a small one (scale 1),
// each with its own animation. He is drawn on the tall one only; the small one is left bare.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** One little brawler, feet at the origin, facing +Z, built into the hip's buckets through M. Returns its collar point. */
function scrapper(w: Workshop, j: TransformNode, q: number, M: Matrix, pose: number): Vector3 {
  const T = (p: Vector3) => Vector3.TransformCoordinates(p, M);
  // legs mid-stride: maple pegs into walnut boots
  for (const [x, fz] of [[-1, pose > 0 ? 0.13 : -0.1], [1, pose > 0 ? -0.1 : 0.13]] as const) {
    const hipP = V(x * 0.05 * q, 0.26 * q, 0), foot = V(x * 0.06 * q, 0.04 * q, fz * q);
    w.put(j, w.maple, tube([hipP, foot], (t) => (0.035 - 0.008 * t) * q, 6), M);
    w.put(j, w.walnut, ballGeo(0.05 * q, 8), at(foot.x, 0.035 * q, foot.z + 0.02 * q, 0, 0, 0, 1, 0.7, 1.4).multiply(M));
  }
  // a skittle body dipped in team enamel, a brass belt
  const bod = new Profile([[0.22, 0.07], [0.26, 0.11], [0.36, 0.125], [0.46, 0.1], [0.52, 0.06]], q);
  w.put(j, w.maple, turn(bod, 10, 2), M);
  w.put(j, w.team, coat(bod, (a) => (0.27 + 0.012 * Math.sin(a * 3)) * q, k(0.505 * q), 0.008 * q, 10, 3), M);
  w.put(j, w.brass, coat(bod, k(0.275 * q), k(0.3 * q), 0.012 * q, 10, 1), M);
  // brass collar, leash ring at the back
  w.put(j, w.brass, coat(bod, k(0.48 * q), k(0.51 * q), 0.012 * q, 10, 1), M);
  // head: a round bead under a team pot helmet with a walnut crest
  const hd = new Profile([[0.5, 0.03], [0.53, 0.08], [0.6, 0.115], [0.67, 0.1], [0.73, 0]], q);
  w.put(j, w.maple, turn(hd, 10, 2), M);
  const rx = 0.115 * q, e = 0.005 * q;
  for (const x of [-1, 1]) {
    // brows slammed down, slit eyes, a scowl
    w.put(j, w.ink, stroke(hd, [[x * 0.012 * q, 0.625 * q], [x * 0.045 * q, 0.64 * q], [x * 0.085 * q, 0.66 * q]], tail(0.026 * q), e, rx, 4), M);
    w.put(j, w.ink, stroke(hd, [[x * 0.022 * q, 0.6 * q], [x * 0.048 * q, 0.604 * q], [x * 0.072 * q, 0.6 * q]], leaf(0.012 * q), e, rx, 4), M);
  }
  w.put(j, w.ink, stroke(hd, [[-0.04 * q, 0.548 * q], [0, 0.558 * q], [0.04 * q, 0.548 * q]], leaf(0.012 * q), e, rx, 4), M);
  const helm = new Profile([[0.62, 0.135], [0.635, 0.14], [0.66, 0.12], [0.71, 0.1], [0.75, 0.06], [0.77, 0]], q);
  w.put(j, w.team, turn(helm, 10, 2), at(0, 0, -0.015 * q, -0.12).multiply(M));
  w.put(j, w.brass, coat(helm, k(0.62 * q), k(0.64 * q), 0.006 * q, 10, 1), at(0, 0, -0.015 * q, -0.12).multiply(M));
  w.put(j, w.walnut, tube([V(0, 0.76 * q, 0.06 * q), V(0, 0.8 * q, -0.02 * q), V(0, 0.78 * q, -0.1 * q), V(0, 0.72 * q, -0.15 * q)], (t) => (0.03 - 0.012 * t) * q, 5, 5), M);
  // arms: one club raised over the helmet, the other fist punching ahead
  const sh = (x: number) => V(x * 0.11 * q, 0.47 * q, 0);
  const clubFist = V(0.17 * q * pose, 0.82 * q, 0.02 * q), jab = V(-0.09 * q * pose, 0.44 * q, 0.2 * q);
  w.put(j, w.maple, tube([sh(pose), V(0.16 * q * pose, 0.62 * q, 0.02 * q), clubFist], k(0.028 * q), 5, 3), M);
  w.put(j, w.maple, tube([sh(-pose), V(-0.13 * q * pose, 0.42 * q, 0.1 * q), jab], k(0.028 * q), 5, 3), M);
  w.put(j, w.maple, ballGeo(0.045 * q, 8), Matrix.Translation(clubFist.x, clubFist.y, clubFist.z).multiply(M));
  w.put(j, w.maple, ballGeo(0.045 * q, 8), Matrix.Translation(jab.x, jab.y, jab.z).multiply(M));
  // a stubby sword held high: walnut grip, brass guard, a broad pewter blade
  const SM = at(clubFist.x, clubFist.y, clubFist.z, -0.25, 0, -0.3 * pose).multiply(M);
  w.put(j, w.walnut, tube([V(0, -0.05 * q, 0), V(0, 0.05 * q, 0)], k(0.022 * q), 6), SM);
  w.put(j, w.brass, plate(roundRect(0.16 * q, 0.035 * q, 0.015 * q, 1), 0.04 * q, 0.01 * q), at(0, 0.06 * q, 0).multiply(SM));
  w.put(j, w.pewter, plate([[0.035, 0.07], [0.04, 0.2], [0.03, 0.27], [0, 0.32], [-0.03, 0.27], [-0.04, 0.2], [-0.035, 0.07]].map(([x, y]): Pt => [x * q, y * q]), 0.02 * q, 0.008 * q), SM);
  return T(V(0, 0.495 * q, -0.115 * q));
}

function packWalker(ctx: DesignContext): void {
  const { body: b, m } = ctx;
  // the small second figure: leave it bare
  if (m.s < 1.1) return;
  const w = new Workshop(ctx), u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY, T = top / u;

  // ---- a thin peg body in a long team dust-coat ----
  const cd = new Profile([[-0.1, 0.12], [0.0, 0.115], [0.12, 0.12], [T - 0.05, 0.13], [T, 0.1], [T + 0.04, 0.055]], u);
  w.put(b.torso, w.maple, turn(cd, 18, 3));
  w.put(b.torso, w.team, coat(cd, k(-0.1 * u), (a) => (T - 0.02 + 0.012 * Math.sin(a * 3)) * u, 0.01 * u, 18, 4));
  // an ivory shirt-front and a walnut neckerchief
  const rx = 0.13 * u;
  w.put(b.torso, w.ivory, blob(cd, 0, 0.27 * u, 0.04 * u, 0.1 * u, 0.02 * u, rx));
  w.put(b.torso, w.walnut, blob(cd, 0, 0.33 * u, 0.06 * u, 0.04 * u, 0.026 * u, rx));
  for (const y of [0.1, 0.18]) w.ball(b.torso, w.brass, 0.018 * u, 0.06 * u, y * u, cd.r(y * u) + 0.012 * u, 8);
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.6, 0.045 * u], [0, 0.05 * u], [m.shoulderX * 0.6, 0.045 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.team, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // coat skirts to the knee, a leather belt with the brass lead ring at the front
  const sk = new Profile([[-0.44, 0.2], [-0.4, 0.205], [-0.2, 0.165], [0.0, 0.13], [0.04, 0.11]], u);
  w.put(b.hip, w.team, turn(sk, 16, 2));
  w.put(b.hip, w.walnut, coat(sk, (a) => (-0.44 + 0.01 * Math.sin(a * 5)) * u, k(-0.41 * u), 0.008 * u, 16, 2));
  w.put(b.hip, w.leather, coat(sk, k(-0.02 * u), k(0.03 * u), 0.012 * u, 20, 1));
  const ringC = V(0, 0.005 * u, 0.15 * u);
  w.put(b.hip, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return ringC.add(V(Math.cos(a) * 0.035 * u, Math.sin(a) * 0.035 * u, 0)); }), k(0.011 * u), 6));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.048 * u);
    w.limb(s.el, m.foreArm, 0.036 * u, 0.032 * u, w.maple, w.walnut, 0.04 * u);
    // team sleeves to the elbow
    w.put(s.sh, w.team, turn(new Profile([[-0.3, 0.056], [-0.28, 0.06], [-0.1, 0.058], [0, 0.06], [0.04, 0.05]], u), 14, 1));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.055 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.044 * u, 0.038 * u, w.maple, w.walnut, 0.046 * u);
    w.clog(s.kn, 0.07 * u, 0.13 * u, 0.08 * u, w.walnut, w.walnut);
  }

  // ---- head: long and anxious, brows up in the middle, a brass whistle in his lips, a team flat cap ----
  const hu = u * 0.95;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.09], [0.07, 0.13], [0.17, 0.14], [0.27, 0.126], [0.34, 0.08], [0.37, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 18, 3));
  const hx = 0.14 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.215], [x * 0.06, 0.205], [x * 0.098, 0.19]]), leaf(0.016 * hu), e, hx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.17], [x * 0.055, 0.176], [x * 0.082, 0.17]]), leaf(0.013 * hu), e, hx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.088 * hu, 0.12 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, hx));
  }
  w.ball(b.neck, w.maple, 0.026 * hu, 0, 0.14 * hu, 0.135 * hu, 8);
  // the whistle: a brass barrel out of pursed lips
  const mz = head.r(0.085 * hu);
  w.put(b.neck, w.rouge, turn(new Profile([[0, 0.022], [0.012, 0.026], [0.024, 0.02], [0.03, 0.008]], hu), 10, 1), at(0, 0.085 * hu, mz - 0.004 * hu, Math.PI / 2));
  w.put(b.neck, w.brass, turn(new Profile([[0, 0.012], [0.02, 0.014], [0.03, 0.03], [0.11, 0.032], [0.12, 0.028], [0.13, 0]], hu), 12, 2), at(0, 0.085 * hu, mz + 0.01 * hu, Math.PI / 2 - 0.25));
  // the cap: a team crown with a walnut peak, pulled low
  const cap = new Profile([[0.25, 0.145], [0.27, 0.152], [0.31, 0.145], [0.35, 0.115], [0.38, 0.05], [0.385, 0]], hu);
  const capM = at(0, 0, -0.01 * hu, -0.12);
  w.put(b.neck, w.team, turn(cap, 18, 2), capM);
  w.ball(b.neck, w.walnut, 0.02 * hu, 0, 0.385 * hu, -0.055 * hu, 8);
  w.put(b.neck, w.walnut, plate([[-0.12, 0], [-0.1, 0.06], [0, 0.1], [0.1, 0.06], [0.12, 0]].map(([x, y]): Pt => [x * hu, y * hu]), 0.018 * hu, 0.006 * hu), at(0, 0.262 * hu, 0.12 * hu, Math.PI / 2 - 0.25));

  // ---- the crate on his back: a barred hutch with the next litter in it ----
  const cz = -0.29 * u, cy = 0.26 * u;
  w.put(b.torso, w.oak, plate(roundRect(0.4 * u, 0.44 * u, 0.04 * u, 2), 0.28 * u, 0.02 * u), at(0, cy, cz));
  w.put(b.torso, w.team, plate(roundRect(0.42 * u, 0.12 * u, 0.02 * u, 2), 0.3 * u, 0.012 * u), at(0, cy + 0.17 * u, cz));
  w.put(b.torso, w.team, plate(roundRect(0.42 * u, 0.08 * u, 0.02 * u, 2), 0.3 * u, 0.012 * u), at(0, cy - 0.19 * u, cz));
  // the dark window at the back, a scowling face in it, brass bars over it
  const wz = cz - 0.14 * u;
  w.put(b.torso, w.walnut, plate(roundRect(0.3 * u, 0.22 * u, 0.03 * u, 2), 0.02 * u, 0.006 * u), at(0, cy, wz - 0.002 * u));
  const pz = wz - 0.02 * u;
  w.ball(b.torso, w.maple, 0.085 * u, 0, cy - 0.02 * u, pz + 0.05 * u, 12);
  w.put(b.torso, w.team, turn(new Profile([[0.0, 0.1], [0.03, 0.095], [0.06, 0.07], [0.09, 0]], u), 14, 2), at(0, cy + 0.01 * u, pz + 0.05 * u));
  for (const x of [-1, 1]) {
    const ex = x * 0.035 * u;
    w.put(b.torso, w.ink, tube([V(ex - 0.022 * u * x, cy + 0.0 * u, pz - 0.032 * u), V(ex + 0.022 * u * x, cy - 0.016 * u, pz - 0.028 * u)], k(0.009 * u), 5));
  }
  for (const x of [-0.09, -0.03, 0.03, 0.09]) w.put(b.torso, w.brass, tube([V(x * u, cy - 0.11 * u, wz - 0.06 * u), V(x * u, cy + 0.11 * u, wz - 0.06 * u)], k(0.012 * u), 6));
  w.put(b.torso, w.brass, tube([V(-0.15 * u, cy - 0.11 * u, wz - 0.03 * u), V(-0.15 * u, cy - 0.11 * u, wz - 0.06 * u), V(0.15 * u, cy - 0.11 * u, wz - 0.06 * u), V(0.15 * u, cy - 0.11 * u, wz - 0.03 * u)], k(0.014 * u), 6));
  w.put(b.torso, w.brass, tube([V(-0.15 * u, cy + 0.11 * u, wz - 0.03 * u), V(-0.15 * u, cy + 0.11 * u, wz - 0.06 * u), V(0.15 * u, cy + 0.11 * u, wz - 0.06 * u), V(0.15 * u, cy + 0.11 * u, wz - 0.03 * u)], k(0.014 * u), 6));
  // leather straps over the shoulders
  for (const s of lr) {
    const x = s.sx * m.shoulderX * 0.55;
    w.put(b.torso, w.leather, tube([V(x, cy - 0.1 * u, cz + 0.14 * u), V(x, top + 0.03 * u, -0.06 * u), V(x, top + 0.04 * u, 0.06 * u), V(x * 1.1, top - 0.12 * u, cd.r(top - 0.12 * u) + 0.01 * u)], k(0.018 * u), 6, 8));
  }

  // ---- the pack: three brawlers straining ahead on leads from his belt ----
  const g = -m.hipY;
  const q = u * 0.82;
  const pack: [number, number, number, number][] = [[-0.5, 0.6, 0.3, 1], [0.04, 0.86, 0.0, -1], [0.52, 0.56, -0.28, 1]];
  for (const [x, z, yaw, pose] of pack) {
    const M = at(x * u, g, z * u, 0.18, yaw);
    const collar = scrapper(w, b.hip, q, M, pose);
    // a taut lead with a little sag
    const mid = Vector3.Lerp(collar, ringC, 0.5).add(V(0, -0.05 * u, 0));
    w.put(b.hip, w.leather, tube([collar, mid, ringC], k(0.011 * u), 5, 6));
  }


  // ---- left fist: a little brass-handled pail of treats ----
  const LH = lr[0].ha;
  const pail = new Profile([[-0.2, 0.0], [-0.195, 0.05], [-0.12, 0.065], [-0.11, 0.06]], u);
  w.put(LH, w.oak, turn(pail, 12, 2));
  w.put(LH, w.brass, coat(pail, k(-0.125 * u), k(-0.11 * u), 0.008 * u, 12, 1));
  w.put(LH, w.brass, tube(Array.from({ length: 9 }, (_, j) => { const a = Math.PI * (j / 8); return V(Math.cos(a) * 0.065 * u, -0.115 * u + Math.sin(a) * 0.09 * u, 0); }), k(0.008 * u), 5));
  for (const [x, z] of [[0.02, 0.01], [-0.025, 0.015], [0.0, -0.025]]) w.ball(LH, w.ivory, 0.022 * u, x * u, -0.1 * u, z * u, 6);

  w.finish();
}

const design: UnitDesign = { build: packWalker };
export default design;
