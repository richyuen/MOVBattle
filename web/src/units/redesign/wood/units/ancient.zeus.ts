import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, stroke, blob, at, plate, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The storm rider: a tall, thin sky god who has no legs to speak of, only his own thundercloud. He rides it like a
// weather-house figure on its stand: a heap of ivory puffs with an enamel storm belly, a long enamel gown rising out
// of it, a crown of brass lightning rods, and held high a lightning-rod sceptre with a glowing ball in a cage. The
// strikes he calls are the game's.

function zeus(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx;
  const lr = sides(ctx);
  const top = m.shoulderY;

  // ---- the cloud, hung from the hip; the legs are not drawn
  const H = b.hip;
  const puffs: [number, number, number, number][] = [];
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2;
    puffs.push([Math.sin(a) * 0.46, -0.55 + 0.06 * Math.sin(a * 3), Math.cos(a) * 0.46, 0.27 + 0.04 * Math.sin(a * 2 + 1)]);
  }
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + 0.4;
    puffs.push([Math.sin(a) * 0.3, -0.32, Math.cos(a) * 0.3, 0.22]);
  }
  for (const [x, y, z, r] of puffs) w.ball(H, w.ivory, r, x, y, z, 12);
  // the storm belly underneath, enamel
  const belly = new Profile([[-0.95, 0], [-0.9, 0.3], [-0.8, 0.5], [-0.66, 0.56], [-0.55, 0.5]], 1);
  w.put(H, w.team, turn(belly, 24, 3));
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2 + 0.2;
    w.ball(H, w.team, 0.17, Math.sin(a) * 0.48, -0.78, Math.cos(a) * 0.48, 10);
  }
  // brass zigzags let into the storm belly, the only bolts he wears
  const bel = 0.55;
  for (let j = 0; j < 5; j++) {
    const x0 = ((j / 5) * Math.PI * 2) * bel;
    w.put(H, w.brass, stroke(belly, [[x0, -0.6], [x0 + 0.07, -0.68], [x0 - 0.03, -0.71], [x0 + 0.05, -0.82]], k(0.03), 0.02, bel, 8));
  }

  // ---- the gown: a long enamel sheath out of the cloud, an ivory placket, brass clasps
  const gown = new Profile([[-0.45, 0.3], [-0.3, 0.25], [-0.05, 0.19], [0.2, 0.19], [top - 0.1, 0.22], [top, 0.2], [top + 0.06, 0.13]], 1);
  w.put(b.torso, w.team, turn(gown, 26, 3));
  w.put(H, w.team, turn(new Profile([[-0.5, 0.34], [-0.25, 0.25], [0.02, 0.2]], 1), 24, 2));
  const rxG = 0.2;
  w.put(b.torso, w.ivory, stroke(gown, [[0, -0.4], [0, 0.1], [0, top - 0.02]], (t) => 0.11 - 0.05 * t, 0.01, rxG, 6));
  for (const y of [0.05, 0.2, 0.35]) w.ball(b.torso, w.brass, 0.03, 0, y, gown.r(y) + 0.02, 8);
  // a tall standing collar like a cloud bank behind the head
  for (let j = 0; j < 7; j++) {
    const a = Math.PI * (0.55 + (j / 6) * 0.9);
    w.ball(b.torso, w.ivory, 0.1, Math.sin(a) * 0.26, top + 0.12 + 0.05 * Math.sin((j / 6) * Math.PI), Math.cos(a) * 0.26, 10);
  }
  w.put(b.torso, w.walnut, turn(new Profile([[top - 0.04, 0.2], [top + 0.02, 0.24], [top + 0.05, 0.12]], 1), 20, 2));
  // the shoulder bar
  const yoke = new Profile([[-m.shoulderX, 0.07], [-m.shoulderX * 0.6, 0.08], [0, 0.08], [m.shoulderX * 0.6, 0.08], [m.shoulderX, 0.07]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // his eagle, perched on the left end of the shoulder bar: a brass bird with an ivory head, wings half raised
  {
    const ex = lr[0].sx * (m.shoulderX - 0.03), ey = top + 0.02;
    const E = Matrix.Scaling(1.4, 1.4, 1.4).multiply(at(ex, ey, -0.02, 0, lr[0].sx * 0.5, 0));
    const bodyP = new Profile([[0, 0.04], [0.05, 0.09], [0.14, 0.1], [0.24, 0.07], [0.28, 0]], 1);
    w.put(b.torso, w.brass, turn(bodyP, 14, 2), at(0, -0.03, -0.02, 0.3).multiply(E));
    w.put(b.torso, w.ivory, ballGeo(0.075, 12), at(0, 0.27, 0.08).multiply(E));
    w.put(b.torso, w.brass, turn(new Profile([[0, 0.035], [0.05, 0.025], [0.09, 0]], 1), 8, 2), at(0, 0.26, 0.135, 1.9).multiply(E));
    for (const x of [-1, 1]) w.put(b.torso, w.ink, ballGeo(0.014, 6), at(x * 0.05, 0.29, 0.125).multiply(E));
    const wing: Pt[] = [[0, 0], [0.12, 0.05], [0.26, 0.16], [0.34, 0.3], [0.26, 0.26], [0.22, 0.18], [0.14, 0.14], [0.06, 0.08]];
    for (const x of [-1, 1]) w.put(b.torso, w.brass, plate(wing.map(([px, py]): Pt => [x * px, py]), 0.025, 0.008), at(x * 0.06, 0.08, -0.04, 0, x * 0.5, 0).multiply(E));
    w.put(b.torso, w.brass, plate([[-0.06, 0], [0.06, 0], [0.09, -0.16], [-0.09, -0.16]], 0.02, 0.006), at(0, 0.02, -0.08, 0.6).multiply(E));
  }

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.065, 0.055, w.maple, w.walnut, 0.08);
    // wide enamel sleeves
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.95, 0.13], [-m.upperArm * 0.8, 0.12], [-0.2, 0.09], [0, 0.09], [0.06, 0]], 1), 16, 2));
    w.put(s.sh, w.ivory, coat(new Profile([[-m.upperArm * 0.95, 0.13], [-m.upperArm * 0.8, 0.12]], 1), k(-m.upperArm * 0.95), k(-m.upperArm * 0.86), 0.01, 16, 1));
    const fa = w.limb(s.el, m.foreArm, 0.055, 0.048, w.maple, w.walnut, 0.06);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.62), 0.01, 12, 1));
    w.fist(s.ha, 0.07, s.sx, w.maple);
  }

  // ---- head: long and lean, stern, under a crown of lightning rods
  const N = b.neck;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.1], [0.08, 0.15], [0.2, 0.16], [0.3, 0.14], [0.36, 0.1]], 1);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.16, e = 0.008;
  const F = (pts: Pt[]): Pt[] => pts;
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(head, F([[x * 0.02, 0.2], [x * 0.065, 0.215], [x * 0.11, 0.24]]), tail(0.03), e, rx, 10));
    w.put(N, w.ink, stroke(head, F([[x * 0.028, 0.17], [x * 0.06, 0.162], [x * 0.095, 0.172]]), leaf(0.016), e, rx, 8));
    w.put(N, w.rouge, blob(head, x * 0.1, 0.11, 0.025, 0.018, e * 0.7, rx));
  }
  w.put(N, w.ink, stroke(head, F([[-0.04, 0.075], [0, 0.07], [0.04, 0.075]]), leaf(0.014), e, rx, 6));
  // swept-back walnut hair, cropped
  w.put(N, w.walnut, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.27 : 0.05 + 0.03 * Math.sin(a * 6)), k(0.36), e, 28, 4));
  // the crown: a brass band set with tall lightning rods, each with a little ball, the middle one tallest
  const band = new Profile([[0.27, 0.15], [0.29, 0.17], [0.37, 0.165], [0.39, 0.15]], 1);
  w.put(N, w.brass, turn(band, 22, 2));
  w.put(N, w.team, coat(band, k(0.31), k(0.35), 0.008, 22, 1));
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.42, h = 0.46 - Math.abs(j) * 0.09, r0 = 0.165;
    const base = new Vector3(Math.sin(a) * r0, 0.36, Math.cos(a) * r0);
    const tip = new Vector3(Math.sin(a) * (r0 + 0.04), 0.36 + h, Math.cos(a) * (r0 + 0.04));
    w.put(N, w.brass, tube([base, tip], (t) => 0.018 * (1 - t * 0.6), 6));
    w.ball(N, w.flame, 0.03, tip.x, tip.y, tip.z, 8);
  }
  for (let j = 0; j < 4; j++) {
    const a = Math.PI * (0.7 + j * 0.2), r0 = 0.165;
    w.put(N, w.brass, tube([new Vector3(Math.sin(a) * r0, 0.36, Math.cos(a) * r0), new Vector3(Math.sin(a) * (r0 + 0.03), 0.5, Math.cos(a) * (r0 + 0.03))], (t) => 0.016 * (1 - t * 0.6), 6));
  }

  // ---- the sceptre: a long brass lightning rod, a copper-coloured coil wound round it, a glowing ball in a cage at the top
  const RH = b.rightHand, S = Matrix.RotationX(-Math.PI / 2);
  const L = 1.3;
  const rod = new Profile([[-0.35, 0], [-0.32, 0.04], [-0.2, 0.035], [L - 0.2, 0.03], [L - 0.15, 0.05], [L - 0.12, 0.03]], 1);
  w.put(RH, w.walnut, turn(rod, 10, 2), S);
  w.put(RH, w.brass, coat(rod, k(0.15), k(L - 0.12), 0.006, 10, 2), S);
  const coil = Array.from({ length: 60 }, (_, q) => { const t = q / 59, a = t * Math.PI * 2 * 7, y = 0.3 + t * (L - 0.6); return new Vector3(Math.sin(a) * 0.05, y, Math.cos(a) * 0.05); });
  w.put(RH, w.team, tube(coil, k(0.014), 5), S);
  const top0 = L - 0.1;
  w.put(RH, w.flame, ballGeo(0.15, 14), at(0, top0 + 0.12, 0).multiply(S));
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * Math.PI * 2;
    w.put(RH, w.brass, tube([new Vector3(0, top0, 0), new Vector3(Math.sin(a) * 0.17, top0 + 0.1, Math.cos(a) * 0.17), new Vector3(Math.sin(a) * 0.09, top0 + 0.3, Math.cos(a) * 0.09), new Vector3(0, top0 + 0.4, 0)], k(0.014), 5, 8), S);
  }
  w.put(RH, w.brass, tube([new Vector3(0, top0 + 0.38, 0), new Vector3(0, top0 + 0.62, 0)], (t) => 0.02 * (1 - t * 0.8), 6), S);
  w.finish();
}

const design: UnitDesign = { build: zeus };
export default design;
