import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The void monarch: the eclipse king. A towering, gaunt king in a floor-length gown, enamel dipped up from the hem,
// who wears the dead sun behind his head: a great ink-black disc ringed in brass with flame rays all round it, the
// spikes of his tall brass crown standing up against it. Spiked enamel pauldrons, a void orb in his left fist, and in
// his right a huge broad greatsword with a ringed guard, held out and up, clear of his face.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A straight broad blade seen face on, from the guard (y = 0) up to a long point */
function broadsword(len: number, w0: number): Pt[] {
  const right: Pt[] = [[w0, 0], [w0 * 0.98, len * 0.3], [w0 * 0.92, len * 0.6], [w0 * 0.82, len * 0.8], [w0 * 0.5, len * 0.92]];
  return [...right, [0, len], ...[...right].reverse().map(([x, y]): Pt => [-x, y])];
}

const circle = (r: number, n = 24, ry = r): Pt[] => Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * ry]; });

function monarch(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const T = b.torso, H = b.hip, N = b.neck;
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };

  // ---- the gown: floor length, ink above, enamel dipped up from the hem in a wandering line, a brass hem
  const drop = m.hipY - 0.03 * u;
  const gown = new Profile([[-drop, 0.33 * u], [-drop + 0.03 * u, 0.355 * u], [-drop + 0.08 * u, 0.345 * u], [-drop * 0.6, 0.27 * u], [-drop * 0.3, 0.205 * u], [0, 0.17 * u], [0.06 * u, 0.15 * u]]);
  w.put(H, w.ink, turn(gown, 28, 3));
  w.put(H, w.team, coat(gown, k(-drop + 0.04 * u), (a) => -drop * (0.32 + 0.035 * Math.sin(a * 3 + 0.5) + 0.02 * Math.sin(a * 7)), 0.01 * u, 36, 6));
  w.put(H, w.brass, coat(gown, k(-drop), k(-drop + 0.045 * u), 0.016 * u, 28, 2));
  // a brass rayed sun-sign on the gown's front and back, ink at its heart
  const ray = (r0: number, r1: number, n: number): Pt[] => Array.from({ length: n * 2 }, (_, j): Pt => { const a = (j / (n * 2)) * Math.PI * 2, rr = j % 2 ? r0 : r1; return [Math.cos(a) * rr, Math.sin(a) * rr]; });
  for (const sg of [1, -1]) {
    const yy = -drop * 0.55, zz = sg * (gown.r(yy) + 0.012 * u);
    const M = at(0, yy, zz, sg * 0.22, sg > 0 ? 0 : Math.PI, 0);
    w.put(H, w.brass, plate(ray(0.06 * u, 0.11 * u, 10), 0.02 * u, 0.007 * u), M);
    w.put(H, w.ink, plate(circle(0.05 * u, 16), 0.02 * u, 0.007 * u), at(0, 0, 0.008 * u).multiply(M));
  }

  // ---- chest: a broad ink barrel, enamel tabard front and back, a brass belt with a glowing boss
  const ch = new Profile([[-0.06 * u, 0.17 * u], [0.06 * u, 0.19 * u], [0.2 * u, 0.215 * u], [top - 0.04 * u, 0.23 * u], [top + 0.02 * u, 0.19 * u], [top + 0.06 * u, 0.1 * u], [top + 0.09 * u, 0.06 * u]]);
  w.put(T, w.ink, turn(ch, 22, 3));
  w.put(T, w.team, coat(ch, k(0.0), (a) => top - (0.03 + 0.06 * Math.abs(Math.sin(a))) * u, 0.01 * u, 28, 5));
  w.put(T, w.brass, coat(ch, k(-0.05 * u), k(0.01 * u), 0.016 * u, 22, 1));
  w.put(T, w.brass, turn(new Profile([[0, 0.055], [0.015, 0.06], [0.03, 0.04], [0.036, 0]], u), 14, 2), at(0, -0.02 * u, ch.r(-0.02 * u) + 0.012 * u, Math.PI / 2));
  w.ball(T, glow, 0.024 * u, 0, -0.02 * u, ch.r(-0.02 * u) + 0.05 * u, 8);
  const yoke = new Profile([[-m.shoulderX, 0.07 * u], [-m.shoulderX * 0.7, 0.085 * u], [0, 0.08 * u], [m.shoulderX * 0.7, 0.085 * u], [m.shoulderX, 0.07 * u]]);
  w.put(T, w.ink, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a high walnut collar the head rises out of
  w.put(T, w.walnut, turn(new Profile([[0, 0.1], [0.04, 0.13], [0.1, 0.15], [0.12, 0.14]], u), 20, 2), at(0, m.torso - 0.08 * u, -0.01 * u));

  // ---- the dead sun behind his head: an ink disc, a brass ring, flame rays, enamel on its back
  const sy = m.torso + m.headH * 0.55, sz = -0.2 * u, R = 0.36 * u;
  const flames: Pt[] = [];
  const nr = 14;
  for (let j = 0; j < nr * 4; j++) {
    const a = (j / (nr * 4)) * Math.PI * 2, ph = j % 4;
    const rr = ph === 0 ? R * 1.5 : ph === 2 ? R * 1.22 : R * 1.02;
    flames.push([Math.cos(a + (ph === 0 ? 0.04 : 0)) * rr, Math.sin(a) * rr]);
  }
  const sunM = at(0, sy, sz);
  w.put(T, w.brass, plate(flames, 0.03 * u, 0.01 * u), sunM);
  w.put(T, w.ink, plate(circle(R * 0.96, 32), 0.05 * u, 0.016 * u), at(0, 0, 0.012 * u).multiply(sunM));
  w.put(T, w.team, plate(circle(R * 0.9, 32), 0.03 * u, 0.01 * u), at(0, 0, -0.022 * u).multiply(sunM));
  w.put(T, w.brass, tube(Array.from({ length: 33 }, (_, j) => { const a = (j / 32) * Math.PI * 2; return V(Math.cos(a) * R * 0.98, sy + Math.sin(a) * R * 0.98, sz + 0.018 * u); }), k(0.018 * u), 6));
  // the post that holds it, from his back
  w.put(T, w.walnut, tube([V(0, top - 0.05 * u, -ch.r(top - 0.05 * u) + 0.02 * u), V(0, top + 0.05 * u, sz - 0.01 * u), V(0, sy - R * 0.6, sz - 0.02 * u)], k(0.035 * u), 8, 8));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.07 * u, 0.06 * u, w.ink, w.walnut, 0.08 * u);
    // a great enamel pauldron with a brass rim and three brass spikes
    const dome = new Profile([[-0.08, 0.19], [-0.06, 0.205], [0.0, 0.195], [0.07, 0.15], [0.12, 0.08], [0.14, 0]], u);
    const dM = at(s.sx * 0.03 * u, 0.01 * u, 0, 0, 0, -s.sx * 0.4);
    w.put(s.sh, w.team, turn(dome, 18, 2), dM);
    w.put(s.sh, w.brass, coat(dome, k(-0.08 * u), k(-0.05 * u), 0.008 * u, 20, 1), dM);
    for (const a of [-0.75, 0, 0.75]) {
      const spike = new Profile([[0, 0.045], [0.03, 0.045], [0.2, 0]], u);
      w.put(s.sh, w.brass, turn(spike, 8, 1), at(0, 0, 0, 0, 0, -a * 1.1).multiply(Matrix.Translation(Math.sin(a) * 0.1 * u, 0.05 * u + Math.cos(a) * 0.07 * u, 0)).multiply(dM));
    }
    const fa = w.limb(s.el, m.foreArm, 0.06 * u, 0.052 * u, w.maple, w.walnut, 0.062 * u);
    // a flared ink gauntlet cuff
    const cuff = new Profile([[-m.foreArm * 0.9, 0.11 * u], [-m.foreArm * 0.85, 0.12 * u], [-m.foreArm * 0.6, 0.08 * u], [-m.foreArm * 0.35, 0.065 * u]]);
    w.put(s.el, w.ink, turn(cuff, 16, 2));
    w.put(s.el, w.brass, coat(cuff, k(-m.foreArm * 0.9), k(-m.foreArm * 0.84), 0.006 * u, 16, 1));
    void fa;
    w.fist(s.ha, 0.07 * u, s.sx, w.maple);
    w.limb(s.kn, m.shin - 0.05 * u, 0.065 * u, 0.055 * u, w.ink, w.walnut, 0.068 * u);
    w.clog(s.kn, 0.1 * u, 0.17 * u, 0.1 * u, w.ink, w.walnut);
  }

  // ---- head: a long gaunt face, violet slits under heavy brows, a forked ink beard, a tall spiked crown
  const hu = u * 1.0;
  const head = new Profile([[-0.06, 0.03], [-0.02, 0.1], [0.07, 0.14], [0.17, 0.145], [0.26, 0.125], [0.31, 0.08]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.145 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(head, F([[x * 0.012, 0.165], [x * 0.055, 0.185], [x * 0.11, 0.2]]), tail(0.036 * hu), e * 1.3, rx, 10));
    w.put(N, glow, stroke(head, F([[x * 0.024, 0.15], [x * 0.055, 0.156], [x * 0.088, 0.164]]), leaf(0.018 * hu), e * 1.2, rx, 8));
    w.put(N, w.walnut, stroke(head, F([[x * 0.055, 0.12], [x * 0.07, 0.085], [x * 0.06, 0.05]]), leaf(0.012 * hu), e * 0.8, rx, 6));
    // moustache drooping into the forked beard
    w.put(N, w.ink, stroke(head, F([[x * 0.005, 0.085], [x * 0.05, 0.08], [x * 0.085, 0.04], [x * 0.09, 0.0]]), tail(0.04 * hu), e * 1.5, rx, 12));
    w.put(N, w.ink, turn(new Profile([[-0.2, 0], [-0.15, 0.025], [-0.05, 0.04], [0.02, 0.03], [0.04, 0]], hu), 10, 2), at(x * 0.03 * hu, 0.0, 0.11 * hu, 0.3, 0, -x * 0.25));
  }
  // the crown: a brass band with tall points and a ball on each, a band of enamel, a violet gem at the front
  const band = new Profile([[0, 0.15], [0.01, 0.16], [0.08, 0.165], [0.09, 0.155]], hu);
  const cM = at(0, 0.24 * hu, -0.005 * hu, -0.08);
  w.put(N, w.brass, turn(band, 22, 2), cM);
  w.put(N, w.team, coat(band, k(0.025 * hu), k(0.065 * hu), 0.006 * hu, 22, 1), cM);
  const pt: Pt[] = [[-0.035, 0], [0.035, 0], [0.012, 0.15], [0, 0.17], [-0.012, 0.15]].map(([x, y]): Pt => [x * hu, y * hu]);
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2, rr = 0.158 * hu;
    const P = at(Math.sin(a) * rr, 0.08 * hu, Math.cos(a) * rr, -0.12, a, 0).multiply(cM);
    w.put(N, w.brass, plate(pt, 0.02 * hu, 0.007 * hu), P);
    w.put(N, w.brass, ballGeo(0.02 * hu, 8), at(0, 0.17 * hu, 0).multiply(P));
  }
  w.ball(N, glow, 0.03 * hu, 0, 0.285 * hu, 0.168 * hu, 8);

  // ---- left fist: the void orb, an ink ball in a brass cage with a little crescent on top
  const oc = V(0, -0.02 * u, 0.17 * u);
  w.ball(b.leftHand, glow, 0.13 * u, oc.x, oc.y, oc.z, 14);
  for (const rz of [0, Math.PI / 2]) w.put(b.leftHand, w.brass, tube(Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; const p = rz === 0 ? V(Math.cos(a) * 0.134 * u, Math.sin(a) * 0.134 * u, 0) : V(0, Math.sin(a) * 0.134 * u, Math.cos(a) * 0.134 * u); return p.add(oc); }), k(0.016 * u), 5));
  w.ball(b.leftHand, w.brass, 0.035 * u, oc.x, oc.y + 0.16 * u, oc.z, 8);

  // ---- right fist: the greatsword, a broad pewter blade with an ink fuller, a brass ringed guard, an ink pommel
  const S = held(0, 0, Math.PI / 2).multiply(Matrix.RotationX(-0.5)).multiply(Matrix.RotationY(0.6));
  const L = 1.3 * u;
  const grip = new Profile([[-0.24, 0], [-0.235, 0.045], [-0.2, 0.06], [-0.17, 0.05], [-0.15, 0.034], [0.1, 0.036], [0.13, 0.04]], u);
  w.put(b.rightHand, w.walnut, turn(grip, 10, 2), S);
  w.put(b.rightHand, w.leather, coat(grip, k(-0.13 * u), k(0.09 * u), 0.006 * u, 10, 3), S);
  w.put(b.rightHand, w.ink, ballGeo(0.06 * u, 10), at(0, -0.25 * u, 0).multiply(S));
  w.put(b.rightHand, w.brass, coat(new Profile([[-0.06, 0.06], [0, 0.065], [0.06, 0.06]], u), k(-0.015 * u), k(0.015 * u), 0.004 * u, 14, 1), at(0, -0.25 * u, 0).multiply(S));
  // the guard: a long brass bar with ball ends and a ring round the blade's root
  const gy = 0.14 * u;
  w.put(b.rightHand, w.brass, turn(new Profile([[-0.24, 0], [-0.23, 0.035], [-0.2, 0.025], [0, 0.034], [0.2, 0.025], [0.23, 0.035], [0.24, 0]], u), 10, 2), at(0, gy, 0, 0, 0, Math.PI / 2).multiply(S));
  w.put(b.rightHand, w.brass, tube(Array.from({ length: 21 }, (_, j) => { const a = (j / 20) * Math.PI * 2; return V(Math.cos(a) * 0.1 * u, gy + 0.08 * u + Math.sin(a) * 0.1 * u, 0); }), k(0.016 * u), 6), S);
  w.put(b.rightHand, w.ink, plate(circle(0.08 * u, 20), 0.035 * u, 0.01 * u), at(0, gy + 0.08 * u, 0).multiply(S));
  const blade = broadsword(L, 0.12 * u).map(([x, y]): Pt => [x, y + gy]);
  w.put(b.rightHand, w.pewter, plate(blade, 0.055 * u, 0.018 * u), S);
  w.put(b.rightHand, w.ink, plate([[0.018, 0.2], [0.018, 0.9], [0, 0.96], [-0.018, 0.9], [-0.018, 0.2]].map(([x, y]): Pt => [x * u, y * u + gy]), 0.061 * u, 0.008 * u), S);
  void blob;
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.75, bulk: 1.15, legLength: 0.95, headSize: 0.95 }, build: monarch };
export default design;
