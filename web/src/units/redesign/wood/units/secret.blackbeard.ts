import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, DEG, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, roundRect, sides, ballGeo } from "../shop";

// The captain who wears his ship: a towering sea-dog whose chest is a man-o'-war's hull, prow forward, a bowsprit
// jutting off his breastbone, a row of brass guns run out of its ports, the stern galley with its lit lantern on his
// back. A crow's nest sits on his head for a hat, and from its mast flies his own enamel flag with an ivory skull and
// crossed bones. One-eyed under a patch, grinning round a brass tooth, he fights with two murderous things: a bronze
// ship's gun swung by the muzzle like a club, and a cleaver of a cutlass with a brass shell guard.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Pinches a turned part into a ship's bow at the front */
const bowOf = (x: number, y: number, z: number): [number, number, number] => {
  const a = Math.atan2(x, z), f = Math.max(0, Math.cos(a));
  return [x * (1 - 0.35 * f * f), y, z * (1 + 0.55 * f ** 4) - 0.04 * z * (1 - f)];
};
function warp(g: Geo, fn: (x: number, y: number, z: number) => [number, number, number]): Geo {
  for (let q = 0; q < g.p.length; q += 3) { const [x, y, z] = fn(g.p[q], g.p[q + 1], g.p[q + 2]); g.p[q] = x; g.p[q + 1] = y; g.p[q + 2] = z; }
  return g;
}

function captain(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY, T = m.torso, X = m.shoulderX;

  // ---- the hull: keel at the waist, broad gunwale at the shoulders, the bow pinched to a point in front
  const R = X * 0.98;
  const hull = new Profile([
    [-0.14 * u, 0.15 * u], [-0.05 * u, 0.19 * u], [top * 0.4, R * 0.78], [top * 0.8, R * 0.95], [top + 0.03 * u, R],
    [top + 0.06 * u, R * 0.98], [top + 0.08 * u, R * 0.6], [T, 0.13 * u],
  ]);
  const H = (g: Geo) => warp(g, bowOf);
  const hp = (a: number, y: number, off: number) => { const r = hull.r(y) + off; return V(...bowOf(Math.sin(a) * r, y, Math.cos(a) * r)); };
  w.put(b.torso, w.walnut, H(turn(hull, 28, 3)));
  // enamel topsides above a wandering waterline, an ivory wale and a walnut rail
  w.put(b.torso, w.team, H(coat(hull, (a) => (0.06 + 0.015 * Math.sin(a * 3)) * u, k(top * 0.8), 0.012 * u, 32, 6)));
  w.put(b.torso, w.ivory, H(coat(hull, k(top * 0.8), k(top * 0.9), 0.014 * u, 32, 1)));
  w.put(b.torso, w.brass, H(coat(hull, k(top + 0.0 * u), k(top + 0.05 * u), 0.02 * u, 32, 1)));
  // a row of guns run out through the wale: ink ports, brass muzzles
  const gy = top * 0.85;
  for (const a of [-130, -95, -60, -25, 25, 60, 95, 130]) {
    const ar = a * DEG, p = hp(ar, gy, 0.01 * u), M = at(0, 0, 0, Math.PI / 2, ar).multiply(Matrix.Translation(p.x, p.y, p.z));
    w.put(b.torso, w.ink, plate(roundRect(0.09 * u, 0.085 * u, 0.015 * u, 1), 0.03 * u, 0.008 * u), M);
    w.put(b.torso, w.brass, turn(new Profile([[0, 0.032], [0.07, 0.03], [0.09, 0.04], [0.11, 0.04], [0.115, 0]], u), 10, 1), at(0, 0, 0, Math.PI / 2, ar).multiply(Matrix.Translation(p.x, p.y, p.z)));
  }
  // the stem: a walnut cutwater climbing the bow to the bowsprit
  const stem = [0.0, 0.12, 0.25, 0.38].map((t) => { const y = -0.1 * u + (top + 0.04 * u + 0.1 * u) * t; const p = hp(0, Math.min(y, top + 0.05 * u), 0.012 * u); return p; });
  w.put(b.torso, w.oak, tube(stem.concat([hp(0, top + 0.05 * u, 0.02 * u)]), k(0.035 * u), 8, 12));
  const bs = hp(0, top + 0.02 * u, 0);
  const sprit = new Profile([[-0.1, 0.06], [0.2, 0.055], [0.62, 0.035], [0.66, 0.045], [0.7, 0]], u);
  const spritM = at(bs.x, bs.y, bs.z - 0.08 * u, Math.PI / 2 - 0.55);
  w.put(b.torso, w.oak, turn(sprit, 10, 2), spritM);
  w.put(b.torso, w.brass, coat(sprit, k(0.3 * u), k(0.34 * u), 0.006 * u, 10, 1), spritM);
  // the stern: a raised galley on his back with lit ivory windows and a lantern over it
  const sy = top * 0.6, sz = -hull.r(top * 0.6) * 0.96;
  const stern: Pt[] = [[-0.26, -0.18], [0.26, -0.18], [0.3, 0.12], [0.33, 0.36], [0.2, 0.42], [0, 0.44], [-0.2, 0.42], [-0.33, 0.36], [-0.3, 0.12]].map(([x, y]): Pt => [x * u, y * u]);
  const sM = at(0, sy, sz - 0.02 * u, -0.08);
  w.put(b.torso, w.oak, plate(stern, 0.08 * u, 0.02 * u), sM);
  w.put(b.torso, w.team, plate(stern.map(([x, y]): Pt => [x * 0.85, y * 0.85 + 0.01 * u]), 0.07 * u, 0.02 * u), at(0, 0, -0.02 * u).multiply(sM));
  for (const x of [-0.15, 0, 0.15]) {
    w.put(b.torso, w.flame, plate(roundRect(0.09 * u, 0.13 * u, 0.04 * u, 2), 0.04 * u, 0.01 * u), at(x * u, 0.17 * u, -0.05 * u).multiply(sM));
    w.put(b.torso, w.brass, plate(roundRect(0.12 * u, 0.16 * u, 0.05 * u, 2), 0.03 * u, 0.01 * u), at(x * u, 0.17 * u, -0.04 * u).multiply(sM));
  }
  w.put(b.torso, w.ivory, plate(roundRect(0.5 * u, 0.04 * u, 0.015 * u, 1), 0.03 * u, 0.008 * u), at(0, 0.02 * u, -0.055 * u).multiply(sM));
  const lan = new Profile([[0, 0.05], [0.03, 0.07], [0.05, 0.08], [0.15, 0.08], [0.17, 0.06], [0.22, 0.03], [0.26, 0]], u);
  const lM = at(0, 0.44 * u, -0.06 * u).multiply(sM);
  w.put(b.torso, w.brass, turn(lan, 12, 2), lM);
  w.put(b.torso, w.flame, coat(lan, k(0.055 * u), k(0.145 * u), 0.004 * u, 12, 2), lM);
  w.put(b.hip, w.walnut, turn(new Profile([[-0.18, 0], [-0.12, 0.17], [0, 0.21], [0.06, 0.2]], u), 18, 2));
  // a broad belt with a brass buckle
  const belt = new Profile([[-0.06, 0.2], [0.04, 0.215]], u);
  w.put(b.hip, w.leather, turn(belt, 22, 1));
  w.put(b.hip, w.brass, plate(roundRect(0.16 * u, 0.12 * u, 0.03 * u, 2), 0.03 * u, 0.01 * u), at(0, -0.01 * u, 0.215 * u));
  w.put(b.hip, w.leather, plate(roundRect(0.09 * u, 0.06 * u, 0.02 * u, 2), 0.04 * u, 0.01 * u), at(0, -0.01 * u, 0.215 * u));
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.12], [0.05, 0.13], [0.1, 0.11]], u), 16, 2), at(0, T - 0.07 * u, 0));

  // ---- limbs: shirtsleeves rolled over brawny arms, sailor's striped breeches, sea boots
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.11 * u, 0.09 * u, w.maple, w.walnut, 0.12 * u);
    const sleeve = new Profile([[-m.upperArm * 0.6, 0.11 * u], [-m.upperArm * 0.5, 0.15 * u], [-m.upperArm * 0.2, 0.16 * u], [0.02 * u, 0.13 * u], [0.1 * u, 0]]);
    w.put(s.sh, w.ivory, turn(sleeve, 16, 2), at(s.sx * 0.01 * u, 0, 0));
    w.put(s.sh, w.team, coat(sleeve, k(-m.upperArm * 0.58), k(-m.upperArm * 0.5), 0.008 * u, 16, 1), at(s.sx * 0.01 * u, 0, 0));
    const fa = w.limb(s.el, m.foreArm, 0.09 * u, 0.1 * u, w.maple, w.walnut, 0.095 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.45), 0.014 * u, 14, 3));
    for (const f of [0.78, 0.55]) w.put(s.el, w.brass, coat(fa, k(-m.foreArm * f), k(-m.foreArm * (f - 0.05)), 0.02 * u, 14, 1));
    w.fist(s.ha, 0.11 * u, s.sx, w.maple);
    const th = w.limb(s.hp, m.thigh, 0.13 * u, 0.1 * u, w.ivory, w.walnut, 0.13 * u);
    for (let j = 0; j < 4; j++) w.put(s.hp, w.team, coat(th, k(-m.thigh * (0.92 - j * 0.22)), k(-m.thigh * (0.8 - j * 0.22)), 0.008 * u, 14, 1));
    w.limb(s.kn, m.shin - 0.06 * u, 0.09 * u, 0.08 * u, w.maple, w.walnut, 0.1 * u);
    // a tall sea boot with a folded cuff
    const sh = m.shin;
    const boot = new Profile([[-sh, 0.12 * u], [-sh + 0.04 * u, 0.13 * u], [-sh * 0.6, 0.12 * u], [-sh * 0.42, 0.14 * u], [-sh * 0.3, 0.17 * u], [-sh * 0.22, 0.17 * u], [-sh * 0.2, 0.15 * u]]);
    w.put(s.kn, w.leather, turn(boot, 16, 2));
    w.put(s.kn, w.walnut, coat(boot, k(-sh * 0.36), k(-sh * 0.22), 0.008 * u, 16, 2));
    w.put(s.kn, w.leather, turn(new Profile([[0.12, 1], [0.35, 0.98], [0.75, 0.7], [1, 0]]), 12, 2), at(0, -sh, 0.07 * u, 0, 0, 0, 0.13 * u, 0.12 * u, 0.22 * u));
    w.put(s.kn, w.walnut, turn(new Profile([[0, 0.98], [0.06, 1.06], [0.2, 1.06], [0.24, 1]]), 14, 1), at(0, -sh, 0.07 * u, 0, 0, 0, 0.13 * u, 0.12 * u, 0.22 * u));
  }

  // ---- the head: one eye under a patch, a hooked nose, a wide grin with a brass tooth
  const hu = u;
  const head = new Profile([[-0.05, 0], [-0.02, 0.12], [0.06, 0.165], [0.16, 0.17], [0.25, 0.145], [0.3, 0.09], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // walnut hair round the back, down to the ears
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > -0.2 ? 0.21 + 0.06 * Math.cos(a) : 0.08) * hu, k(0.31 * hu), e, 30, 5));
  // the patch and its strap
  w.put(b.neck, w.ink, stroke(head, F([[-0.27, 0.215], [-0.1, 0.2], [0.06, 0.16], [0.2, 0.11], [0.27, 0.1]]), k(0.018 * hu), e * 1.3, rx, 18));
  w.put(b.neck, w.ink, blob(head, 0.065 * hu, 0.15 * hu, 0.048 * hu, 0.042 * hu, e * 1.8, rx, 0.05, 3));
  // the good eye: a narrow glare under a brow cocked high
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.15], [-0.065, 0.143], [-0.1, 0.152]]), leaf(0.018 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[-0.02, 0.18], [-0.07, 0.205], [-0.125, 0.19]]), leaf(0.038 * hu), e, rx, 10));
  w.put(b.neck, w.rouge, stroke(head, F([[-0.12, 0.125], [-0.1, 0.09], [-0.085, 0.06]]), leaf(0.014 * hu), e, rx, 8));
  w.put(b.neck, w.rouge, blob(head, 0.11 * hu, 0.095 * hu, 0.028 * hu, 0.02 * hu, e * 0.7, rx));
  // a hooked beak of a nose
  w.put(b.neck, w.maple, turn(new Profile([[0, 0.034], [0.035, 0.03], [0.06, 0.016], [0.07, 0]], hu), 10, 2), at(0, 0.118 * hu, head.r(0.118 * hu) - 0.012 * hu, Math.PI / 2 + 0.35));
  // the grin and the gold tooth
  w.put(b.neck, w.ink, stroke(head, F([[-0.085, 0.075], [-0.04, 0.052], [0.03, 0.05], [0.09, 0.08]]), leaf(0.03 * hu), e, rx, 14));
  w.put(b.neck, w.brass, blob(head, 0.018 * hu, 0.06 * hu, 0.012 * hu, 0.012 * hu, e * 2.2, rx));

  // ---- the crow's nest hat: a platform with a rail, the mast through it, his flag flying
  const ny = 0.27 * hu;
  w.put(b.neck, w.walnut, turn(new Profile([[ny - 0.02 * hu, 0.12 * hu], [ny, 0.21 * hu], [ny + 0.03 * hu, 0.21 * hu], [ny + 0.04 * hu, 0.17 * hu]]), 22, 1));
  w.put(b.neck, w.team, turn(new Profile([[ny + 0.03 * hu, 0.205 * hu], [ny + 0.05 * hu, 0.215 * hu], [ny + 0.09 * hu, 0.215 * hu], [ny + 0.1 * hu, 0.205 * hu]]), 22, 1));
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
    w.put(b.neck, w.walnut, turn(new Profile([[0, 0.014], [0.12, 0.012]], hu), 6, 1), at(Math.sin(a) * 0.195 * hu, ny + 0.03 * hu, Math.cos(a) * 0.195 * hu));
  }
  w.put(b.neck, w.walnut, tube(Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return V(Math.sin(a) * 0.2 * hu, ny + 0.16 * hu, Math.cos(a) * 0.2 * hu); }), k(0.016 * hu), 6));
  const mastTop = ny + 1.0 * u;
  w.put(b.neck, w.oak, turn(new Profile([[ny, 0.04 * u], [ny + 0.5 * u, 0.034 * u], [mastTop, 0.026 * u], [mastTop + 0.01 * u, 0.03 * u], [mastTop + 0.02 * u, 0]]), 10, 1));
  w.ball(b.neck, w.brass, 0.045 * u, 0, mastTop + 0.03 * u, 0, 10);
  // a yard across the mast under the flag
  w.put(b.neck, w.oak, turn(new Profile([[-0.3, 0], [-0.28, 0.022], [0.28, 0.022], [0.3, 0]], u), 8, 1), at(0, ny + 0.48 * u, 0, 0, 0, Math.PI / 2));
  // the flag: swallow-tailed, flying out to his left, a skull and crossbones on both faces
  const fx = lr[0].sx, fw = 0.62 * u, fh = 0.4 * u, fy = mastTop - 0.03 * u - fh / 2;
  const flag: Pt[] = [[0, fh / 2], [fw * 0.5, fh / 2 - 0.01 * u], [fw, fh / 2 + 0.02 * u], [fw * 0.78, 0], [fw, -fh / 2 - 0.02 * u], [fw * 0.5, -fh / 2 + 0.01 * u], [0, -fh / 2]];
  const wave = (x: number) => 0.012 * u * Math.sin((x / u) * 7);
  const fM = at(0, fy, 0, 0, fx > 0 ? 0 : Math.PI);
  w.put(b.neck, w.team, plate(flag, 0.03 * u, 0.008 * u, wave), fM);
  const cx = fw * 0.42;
  for (const side of [1, -1]) {
    const z0 = side * 0.02 * u + wave(cx);
    const S = (x: number, y: number, z: number, rz = 0) => at(0, 0, 0, 0, 0, rz).multiply(Matrix.Translation(cx + x * u, y * u, z0 + side * z * u)).multiply(fM);
    for (const r of [0.75, -0.75]) {
      w.put(b.neck, w.ivory, plate(roundRect(0.36 * u, 0.05 * u, 0.022 * u, 2), 0.016 * u, 0.006 * u), S(0, -0.03, 0.006, r));
      for (const e2 of [-1, 1]) w.put(b.neck, w.ivory, ballGeo(0.034 * u, 6), at(0, 0, 0, 0, 0, 0, 1, 1, 0.5).multiply(S(Math.cos(r) * e2 * 0.18, -0.03 + Math.sin(r) * e2 * 0.18, 0)));
    }
    w.put(b.neck, w.ivory, plate(Array.from({ length: 14 }, (_, j): Pt => { const a = (j / 14) * Math.PI * 2; return [Math.cos(a) * 0.095 * u, (Math.sin(a) * (Math.sin(a) < 0 ? 0.11 : 0.095)) * u]; }), 0.02 * u, 0.008 * u), S(0, 0.02, 0.008));
    for (const x of [-0.03, 0.03]) w.put(b.neck, w.ink, ballGeo(0.026 * u, 6), at(0, 0, 0, 0, 0, 0, 1, 1, 0.4).multiply(S(x * 1.3, 0.035, 0.02)));
    w.put(b.neck, w.ink, plate([[0, 0.012 * u], [0.012 * u, -0.01 * u], [-0.012 * u, -0.01 * u]], 0.01 * u, 0.003 * u), S(0, -0.005, 0.02));
  }

  // ---- right hand: a bronze ship's gun, gripped at the muzzle and swung breech-first like a club
  const gunM = held(0, 0).multiply(Matrix.RotationX(0.75)).multiply(Matrix.RotationY(-0.3));
  const gun = new Profile([[-0.14, 0.055], [-0.13, 0.085], [-0.1, 0.085], [-0.08, 0.06], [0.2, 0.075], [0.4, 0.095], [0.44, 0.11], [0.48, 0.1], [0.72, 0.13], [0.78, 0.145], [0.82, 0.13], [0.86, 0.085], [0.9, 0.04], [0.93, 0.05], [0.97, 0.045], [0.99, 0]], u);
  w.put(b.rightHand, w.brass, turn(gun, 16, 2), gunM);
  w.put(b.rightHand, w.team, coat(gun, k(0.5 * u), k(0.7 * u), 0.008 * u, 16, 2), gunM);
  w.put(b.rightHand, w.ink, coat(gun, k(0.2 * u), k(0.24 * u), 0.008 * u, 16, 1), gunM);
  // trunnions
  w.put(b.rightHand, w.brass, turn(new Profile([[-0.2, 0.035], [0.2, 0.035]], u), 8, 1), at(0, 0.52 * u, 0, 0, 0, Math.PI / 2).multiply(gunM));
  w.put(b.rightHand, w.ink, ballGeo(0.05 * u, 8), at(0, -0.14 * u, 0, 0, 0, 0, 1, 0.3, 1).multiply(gunM));

  // ---- left hand: a cleaver of a cutlass, broad and curved, a brass shell over the fist
  const lh = b.leftHand;
  const L = 1.05;
  const top2: Pt[] = [], bot: Pt[] = [];
  for (let j = 0; j <= 10; j++) {
    const t = j / 10, y = (0.12 + L * t) * u, sweep = 0.12 * t * t;
    const wdt = 0.07 + 0.08 * t * t;
    top2.push([(sweep + 0.03) * u, y]);
    bot.push([(sweep - wdt) * u, y - (j === 10 ? 0.0 : 0)]);
  }
  const blade: Pt[] = [...top2, [(0.12 - 0.16) * u, (0.12 + L + 0.06) * u], ...bot.reverse()];
  const cM = held(0, 0, -90 * DEG).multiply(Matrix.RotationX(0.25));
  w.put(lh, w.pewter, plate(blade, 0.035 * u, 0.012 * u), cM);
  w.put(lh, w.ivory, plate(top2.map(([x, y]): Pt => [x + 0.004 * u, y]).concat(top2.slice().reverse().map(([x, y]): Pt => [x - 0.035 * u, y])), 0.042 * u, 0.008 * u), cM);
  w.put(lh, w.brass, turn(new Profile([[0.0, 0.03], [0.03, 0.1], [0.07, 0.15], [0.11, 0.155], [0.13, 0.12]], u), 16, 2), held(0, -0.04 * u).multiply(Matrix.RotationX(0.25)));
  w.put(lh, w.walnut, turn(new Profile([[-0.2, 0], [-0.18, 0.05], [-0.15, 0.04], [0.12, 0.04]], u), 10, 2), held(0, 0).multiply(Matrix.RotationX(0.25)));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.95, bulk: 1.3, legLength: 1.0, headSize: 1.0 }, build: captain };
export default design;
