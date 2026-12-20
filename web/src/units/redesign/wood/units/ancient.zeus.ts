import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, stroke, blob, at, plate, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The storm rider: a towering, barrel-chested sky god who has no legs to speak of, only his own thundercloud. He rides
// it like a weather-house figure on its stand: a heap of ivory puffs over a dark enamel storm belly let in with brass
// bolts. Out of it rises a broad man in a team-enamel muscle cuirass trimmed in gold, a short strip kilt, a cape down
// his back, great bare arms with brass bracers, a square storm-grey beard under a heavy brow, a crown of brass
// lightning rods, his brass eagle on his shoulder and, held high, a lightning-rod sceptre with a glowing ball in a cage.
// The strikes he calls are the game's.

function zeus(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx;
  const lr = sides(ctx);
  const top = m.shoulderY;
  // every size below was picked for a rig of scale 1.7
  const S = m.s / 1.7;
  const storm: Stain = { mat: ctx.mat("wood", new Color3(0.58, 0.6, 0.66), { roughness: 0.5, emissive: new Color3(0.05, 0.05, 0.06) }), grain: 0.22 };

  // ---- the cloud, hung from the hip; the legs are not drawn
  const H = b.hip;
  const puffs: [number, number, number, number][] = [];
  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * Math.PI * 2;
    puffs.push([Math.sin(a) * 0.52, -0.62 + 0.06 * Math.sin(a * 3), Math.cos(a) * 0.52, 0.29 + 0.04 * Math.sin(a * 2 + 1)]);
  }
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2 + 0.4;
    puffs.push([Math.sin(a) * 0.34, -0.36 + 0.04 * Math.sin(a * 2), Math.cos(a) * 0.34, 0.24]);
  }
  for (const [x, y, z, r] of puffs) w.ball(H, w.ivory, r * S, x * S, y * S, z * S, 12);
  // the storm belly underneath: one smooth dark enamel bowl, nothing that reads as feet
  const belly = new Profile([[-1.02, 0], [-0.98, 0.3], [-0.88, 0.52], [-0.74, 0.62], [-0.6, 0.56]], S);
  w.put(H, w.team, turn(belly, 26, 3));
  // brass zigzags let into the storm belly, the only bolts he wears
  const bel = 0.6 * S;
  for (let j = 0; j < 6; j++) {
    const x0 = ((j / 6) * Math.PI * 2) * bel;
    w.put(H, w.brass, stroke(belly, [[x0, -0.66 * S], [x0 + 0.08 * S, -0.75 * S], [x0 - 0.03 * S, -0.79 * S], [x0 + 0.06 * S, -0.92 * S]], k(0.035 * S), 0.02 * S, bel, 8));
  }

  // ---- the chest: a broad oval barrel in a team-enamel muscle cuirass, gold-trimmed
  const CW = 1.32, CD = 0.86;
  const CM = at(0, 0, 0, 0, 0, 0, CW, 1, CD);
  const chest = new Profile([[-0.16 * S, 0.19 * S], [-0.05 * S, 0.2 * S], [0.1 * S, 0.215 * S], [0.3 * S, 0.27 * S], [0.48 * S, 0.3 * S], [top - 0.02 * S, 0.27 * S], [top + 0.07 * S, 0.17 * S], [top + 0.11 * S, 0.09 * S]]);
  w.put(b.torso, w.maple, turn(chest, 24, 3), CM);
  w.put(b.torso, w.team, coat(chest, k(-0.12 * S), (a) => top + (0.0 - 0.06 * Math.max(0, Math.cos(a)) ** 2) * S, 0.012 * S, 32, 8), CM);
  // gold trim: the hem, the neckline and the arm openings
  w.put(b.torso, w.brass, coat(chest, k(-0.15 * S), k(-0.1 * S), 0.022 * S, 26, 1), CM);
  w.put(b.torso, w.brass, coat(chest, (a) => top + (-0.025 - 0.06 * Math.max(0, Math.cos(a)) ** 2) * S, (a) => top + (0.012 - 0.06 * Math.max(0, Math.cos(a)) ** 2) * S, 0.02 * S, 26, 1), CM);
  // the sculpted chest: two brass pectoral arcs and a line down the belly, laid on the enamel
  const rxC = 0.3 * S;
  for (const x of [-1, 1]) {
    w.put(b.torso, w.brass, stroke(chest, [[x * 0.02 * S, 0.42 * S], [x * 0.1 * S, 0.33 * S], [x * 0.2 * S, 0.335 * S], [x * 0.27 * S, 0.4 * S]], k(0.024 * S), 0.02 * S, rxC, 10), CM);
    w.put(b.torso, w.brass, stroke(chest, [[x * 0.07 * S, 0.22 * S], [x * 0.09 * S, 0.1 * S], [x * 0.07 * S, -0.02 * S]], k(0.018 * S), 0.02 * S, rxC, 6), CM);
  }
  w.put(b.torso, w.brass, stroke(chest, [[0, 0.36 * S], [0, 0.15 * S], [0, -0.06 * S]], k(0.02 * S), 0.02 * S, rxC, 6), CM);
  // a broad gold girdle
  w.put(b.torso, w.brass, coat(chest, k(-0.06 * S), k(0.03 * S), 0.03 * S, 26, 2), CM);
  w.put(b.torso, w.flame, ballGeo(0.05 * S, 10), at(0, -0.015 * S, chest.r(-0.015 * S) * CD + 0.045 * S));
  // the shoulder bar under the cuirass
  const yoke = new Profile([[-m.shoulderX, 0.1 * S], [-m.shoulderX * 0.6, 0.12 * S], [0, 0.12 * S], [m.shoulderX * 0.6, 0.12 * S], [m.shoulderX, 0.1 * S]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a short strip kilt: leather and enamel tongues with brass studs, hanging over the cloud
  const nK = 14;
  for (let j = 0; j < nK; j++) {
    const a = (j / nK) * Math.PI * 2, rr = 0.25 * S;
    const strip: Pt[] = [[-0.06, 0], [0.06, 0], [0.055, -0.24], [0.0, -0.27], [-0.055, -0.24]].map(([x, y]): Pt => [x * S, y * S]);
    const SM = at(Math.sin(a) * rr * 1.18, -0.08 * S, Math.cos(a) * rr * 0.95, 0.22, a, 0);
    w.put(H, j % 2 ? w.leather : w.team, plate(strip, 0.025 * S, 0.008 * S), SM);
    w.put(H, w.brass, ballGeo(0.02 * S, 6), at(0, -0.21 * S, 0.016 * S).multiply(SM));
  }
  w.put(H, w.walnut, turn(new Profile([[-0.14, 0], [-0.08, 0.24], [0.02, 0.27], [0.05, 0.24]], S), 18, 2), at(0, 0, 0, 0, 0, 0, 1.15, 1, 0.95));
  // a cape down his back: team enamel lined in ivory, a gold border, pinned at both shoulders
  const capeTop = top + 0.04 * S, capeLo = -0.62 * S, cz = -0.3 * S;
  const cape: Pt[] = [];
  const nC = 16;
  for (let q = 0; q <= nC; q++) { const t = q / nC; cape.push([(-0.34 + 0.68 * t) * S, capeTop]); }
  for (let q = 0; q <= nC; q++) { const t = q / nC; cape.push([(0.5 - t) * S, capeLo + 0.05 * S * Math.cos(t * Math.PI * 8)]); }
  // it hangs in deep pleats that open out toward the hem
  const drop = (y: number) => Math.min(1, Math.max(0, (capeTop - y) / (capeTop - capeLo)));
  const capeBow = (x: number, y: number) => 0.55 * (x * x) / S - drop(y) * 0.12 * S - 0.085 * S * (0.25 + 0.75 * drop(y)) * Math.cos((x / S) * Math.PI * 8);
  // (a part of its own, hung from the shoulders: his speed billows it out behind, render/unitLife.ts)
  w.part(b.torso, "sway", new Vector3(0, capeTop, cz), { droop: 0, give: 0.11, limit: 0.6 }, () => {
    w.put(b.torso, w.team, plate(cape, 0.03 * S, 0.01 * S, capeBow), at(0, 0, cz, 0, Math.PI, 0));
    w.put(b.torso, w.brass, tube(cape.slice(nC + 1).map(([x, y]) => new Vector3(-x, y + 0.012 * S, cz - capeBow(x, y + 0.012 * S) - 0.012 * S)), k(0.022 * S), 6));
  });
  // a gold meander painted along the top, a big brass clasp at each shoulder
  w.put(b.torso, w.brass, tube(cape.slice(0, nC + 1).map(([x]) => new Vector3(-x, capeTop - 0.06 * S, cz - capeBow(x, capeTop - 0.06 * S) - 0.018 * S)), k(0.016 * S), 6));
  for (const x of [-1, 1]) w.put(b.torso, w.brass, ballGeo(0.055 * S, 10), at(x * 0.3 * S, capeTop - 0.03 * S, cz - 0.06 * S));

  // his eagle, perched on the left pauldron: a brass bird with an ivory head, wings half raised
  {
    const ex = lr[0].sx * (m.shoulderX + 0.02 * S), ey = top + 0.12 * S;
    const E = Matrix.Scaling(1.5 * S, 1.5 * S, 1.5 * S).multiply(at(ex, ey, -0.02 * S, 0, lr[0].sx * 0.5, 0));
    const bodyP = new Profile([[0, 0.04], [0.05, 0.09], [0.14, 0.1], [0.24, 0.07], [0.28, 0]], 1);
    w.put(b.torso, w.brass, turn(bodyP, 14, 2), at(0, -0.03, -0.02, 0.3).multiply(E));
    w.put(b.torso, w.ivory, ballGeo(0.075, 12), at(0, 0.27, 0.08).multiply(E));
    w.put(b.torso, w.brass, turn(new Profile([[0, 0.035], [0.05, 0.025], [0.09, 0]], 1), 8, 2), at(0, 0.26, 0.135, 1.9).multiply(E));
    for (const x of [-1, 1]) w.put(b.torso, w.ink, ballGeo(0.014, 6), at(x * 0.05, 0.29, 0.125).multiply(E));
    const wing: Pt[] = [[0, 0], [0.12, 0.05], [0.26, 0.16], [0.34, 0.3], [0.26, 0.26], [0.22, 0.18], [0.14, 0.14], [0.06, 0.08]];
    for (const x of [-1, 1]) w.put(b.torso, w.brass, plate(wing.map(([px, py]): Pt => [x * px, py]), 0.025, 0.008), at(x * 0.06, 0.08, -0.04, 0, x * 0.5, 0).multiply(E));
    w.put(b.torso, w.brass, plate([[-0.06, 0], [0.06, 0], [0.09, -0.16], [-0.09, -0.16]], 0.02, 0.006), at(0, 0.02, -0.08, 0.6).multiply(E));
    // the perch: a walnut post down into the pauldron
    w.put(b.torso, w.walnut, tube([new Vector3(ex, ey - 0.14 * S, -0.02 * S), new Vector3(ex, ey + 0.02 * S, -0.03 * S)], k(0.03 * S), 8));
  }

  for (const s of lr) {
    // great bare arms
    w.limb(s.sh, m.upperArm, 0.115 * S, 0.095 * S, w.maple, w.walnut, 0.12 * S);
    // a team pauldron with a gold rim
    const cap = new Profile([[-0.06, 0.17], [-0.02, 0.185], [0.04, 0.17], [0.1, 0.12], [0.14, 0.06], [0.155, 0]], S);
    const PM = at(s.sx * 0.02 * S, 0.0, 0, 0, 0, -s.sx * 0.3);
    w.put(s.sh, w.team, turn(cap, 20, 2), PM);
    w.put(s.sh, w.brass, coat(cap, k(-0.06 * S), k(-0.025 * S), 0.012 * S, 20, 1), PM);
    // a gold armlet round the biceps
    w.put(s.sh, w.brass, turn(new Profile([[-m.upperArm * 0.62, 0.105 * S], [-m.upperArm * 0.6, 0.118 * S], [-m.upperArm * 0.52, 0.118 * S], [-m.upperArm * 0.5, 0.105 * S]]), 14, 1));
    const fa = w.limb(s.el, m.foreArm, 0.1 * S, 0.085 * S, w.maple, w.walnut, 0.1 * S);
    // leather bracers with gold bands
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.88), k(-m.foreArm * 0.45), 0.014 * S, 14, 3));
    for (const y of [0.85, 0.48]) w.put(s.el, w.brass, coat(fa, k(-m.foreArm * y - 0.02 * S), k(-m.foreArm * y + 0.02 * S), 0.024 * S, 14, 1));
    w.fist(s.ha, 0.115 * S, s.sx, w.maple);
  }

  // ---- head: a big square block of a head, heavy brow, storm-grey hair and a squared beard, under the rod crown
  const N = b.neck, hu = S;
  const head = new Profile([[-0.04, 0.1], [0.0, 0.15], [0.05, 0.172], [0.14, 0.18], [0.24, 0.172], [0.31, 0.15], [0.36, 0.1], [0.38, 0]], hu);
  const HM = at(0, 0, 0, 0, 0, 0, 1.06, 1, 1);
  w.put(N, w.maple, turn(head, 22, 3), HM);
  const rx = 0.175 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // a jutting brow ridge
  w.put(N, w.maple, tube(Array.from({ length: 9 }, (_, j) => { const a = (j / 8 - 0.5) * 1.6; return new Vector3(Math.sin(a) * 0.178 * hu * 1.06, 0.222 * hu, Math.cos(a) * 0.178 * hu); }), (t) => (0.022 + 0.008 * Math.sin(t * Math.PI)) * hu, 8));
  for (const x of [-1, 1]) {
    // heavy brows, low and slanting down to the nose: a frown
    w.put(N, w.ink, stroke(head, F([[x * 0.018, 0.212], [x * 0.065, 0.232], [x * 0.12, 0.245]]), (t) => (0.04 - 0.012 * t) * hu, e * 3.4, rx, 10), HM);
    // narrow slit eyes
    w.put(N, w.ink, stroke(head, F([[x * 0.032, 0.188], [x * 0.065, 0.184], [x * 0.098, 0.19]]), leaf(0.016 * hu), e, rx, 8), HM);
  }
  // a strong nose
  w.put(N, w.maple, turn(new Profile([[0, 0.034], [0.05, 0.03], [0.08, 0]], hu), 10, 2), at(0, 0.165 * hu, 0.178 * hu, 1.25));
  // hair: cropped storm grey, swept back
  w.put(N, storm, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.27 : 0.08 + 0.03 * Math.sin(a * 6)) * hu, k(0.38 * hu), e, 28, 4), HM);
  // the beard: grey sideburns down the jaw into a squared block, with a moustache across
  const side = (a: number) => Math.max(0, Math.abs(Math.sin(a)) - 0.62) / 0.38;
  w.put(N, storm, coat(head, k(-0.04 * hu), (a) => (Math.cos(a) > -0.35 ? 0.07 + 0.17 * side(a) : -0.02) * hu, e * 2.2, 30, 5), HM);
  const beard: Pt[] = [[-0.13, 0.03], [-0.135, -0.07], [-0.115, -0.12], [-0.06, -0.15], [0, -0.155], [0.06, -0.15], [0.115, -0.12], [0.135, -0.07], [0.13, 0.03], [0.06, 0.05], [0, 0.052], [-0.06, 0.05]].map(([x, y]): Pt => [x * hu, y * hu]);
  const BZ = 0.115 * hu, bb = (x: number) => -2.4 * x * x / hu;
  w.put(N, storm, plate(beard, 0.07 * hu, 0.025 * hu, bb), at(0, 0.03 * hu, BZ, 0.12));
  // combing lines down the beard
  for (const x of [-0.07, 0, 0.07]) w.put(N, w.walnut, tube([new Vector3(x * hu, 0.06 * hu, BZ + 0.035 * hu + bb(x * hu)), new Vector3(x * hu, -0.09 * hu, BZ + 0.02 * hu + bb(x * hu))], k(0.008 * hu), 4));
  for (const x of [-1, 1]) w.put(N, storm, stroke(head, F([[x * 0.004, 0.11], [x * 0.06, 0.104], [x * 0.11, 0.085], [x * 0.13, 0.055]]), tail(0.04 * hu), e * 2.5, rx, 10), HM);
  // the crown: a brass band set with tall lightning rods, each with a little glowing ball, the middle one tallest
  const band = new Profile([[0.28, 0.175], [0.3, 0.192], [0.38, 0.186], [0.4, 0.17]], hu);
  w.put(N, w.brass, turn(band, 22, 2), HM);
  w.put(N, w.team, coat(band, k(0.32 * hu), k(0.36 * hu), 0.008 * hu, 22, 1), HM);
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.42, h = (0.48 - Math.abs(j) * 0.09) * hu, r0 = 0.188 * hu;
    const base = new Vector3(Math.sin(a) * r0 * 1.06, 0.38 * hu, Math.cos(a) * r0);
    const tip = new Vector3(Math.sin(a) * (r0 + 0.05 * hu) * 1.06, 0.38 * hu + h, Math.cos(a) * (r0 + 0.05 * hu));
    w.put(N, w.brass, tube([base, tip], (t) => 0.02 * hu * (1 - t * 0.6), 6));
    w.ball(N, w.flame, 0.034 * hu, tip.x, tip.y, tip.z, 8);
  }
  for (let j = 0; j < 4; j++) {
    const a = Math.PI * (0.7 + j * 0.2), r0 = 0.188 * hu;
    w.put(N, w.brass, tube([new Vector3(Math.sin(a) * r0 * 1.06, 0.38 * hu, Math.cos(a) * r0), new Vector3(Math.sin(a) * (r0 + 0.03 * hu) * 1.06, 0.53 * hu, Math.cos(a) * (r0 + 0.03 * hu))], (t) => 0.018 * hu * (1 - t * 0.6), 6));
  }

  // ---- the thunder-rod: a double-ended brass lightning rod gripped in the middle, a team coil wound round each arm
  // of it and a glowing ball in a cage at both ends, so one always stands up whichever way he swings it
  const RH = b.rightHand;
  const L = 0.62 * S;
  w.put(RH, w.brass, turn(new Profile([[-0.1, 0.05], [-0.08, 0.07], [0.08, 0.07], [0.1, 0.05]], S), 14, 2), Matrix.RotationX(Math.PI / 2));
  for (const SC of [Matrix.RotationX(-Math.PI / 2), Matrix.RotationX(Math.PI / 2)]) {
    const rod = new Profile([[0, 0.045 * S], [0.1 * S, 0.042 * S], [L - 0.2 * S, 0.036 * S], [L - 0.15 * S, 0.06 * S], [L - 0.12 * S, 0.036 * S]]);
    w.put(RH, w.walnut, turn(rod, 10, 2), SC);
    w.put(RH, w.brass, coat(rod, k(0.1 * S), k(L - 0.12 * S), 0.007 * S, 10, 2), SC);
    const coil = Array.from({ length: 30 }, (_, q) => { const t = q / 29, a = t * Math.PI * 2 * 4, y = 0.14 * S + t * (L - 0.36 * S); return new Vector3(Math.sin(a) * 0.058 * S, y, Math.cos(a) * 0.058 * S); });
    w.put(RH, w.team, tube(coil, k(0.017 * S), 5), SC);
    const top0 = L - 0.1 * S;
    w.put(RH, w.flame, ballGeo(0.15 * S, 14), at(0, top0 + 0.12 * S, 0).multiply(SC));
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * Math.PI * 2;
      w.put(RH, w.brass, tube([new Vector3(0, top0, 0), new Vector3(Math.sin(a) * 0.17 * S, top0 + 0.1 * S, Math.cos(a) * 0.17 * S), new Vector3(Math.sin(a) * 0.09 * S, top0 + 0.3 * S, Math.cos(a) * 0.09 * S), new Vector3(0, top0 + 0.4 * S, 0)], k(0.016 * S), 5, 8), SC);
    }
    w.put(RH, w.brass, tube([new Vector3(0, top0 + 0.38 * S, 0), new Vector3(0, top0 + 0.56 * S, 0)], (t) => 0.024 * S * (1 - t * 0.8), 6), SC);
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 2.05, bulk: 1.3 }, build: zeus };
export default design;
