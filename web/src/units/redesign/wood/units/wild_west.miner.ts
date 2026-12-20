import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The miner: a man who is his own ore cart. His body is a square-turned mine tub on four little walnut wheels, dipped
// in team enamel and riveted with brass, heaped to the brim with gold nuggets, his head poking up out of the haul under
// a walnut hard hat with a lamp burning on the front. Short legs, big arms, a bristling grey beard, and the pick: an
// enormous double-ended one, a pewter spike on one side and a broad chisel blade on the other, a lump of gold still stuck
// on the point. Slow and sturdy; he swings it over his head.

function miner(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const Q = at(0, 0, 0, 0, Math.PI / 4);

  // ---- the ore tub: a four-sided turning, flared at the top, the sides dipped in enamel between an oak sole and rim
  const lo = -0.16 * u, hi = top + 0.02 * u;
  const tub = new Profile([[lo, 0.2 * u], [lo + 0.03 * u, 0.225 * u], [hi - 0.04 * u, 0.29 * u], [hi, 0.3 * u]]);
  w.put(b.torso, w.oak, turn(tub, 4, 2), Q);
  w.put(b.torso, w.team, coat(tub, (a) => lo + (0.05 + 0.008 * Math.sin(a * 6)) * u, (a) => hi - (0.07 + 0.008 * Math.sin(a * 5)) * u, 0.01 * u, 4, 6), Q);
  // the rim: a heavy walnut lip all round
  const rim = new Profile([[hi - 0.045 * u, 0.295 * u], [hi - 0.03 * u, 0.33 * u], [hi + 0.01 * u, 0.33 * u], [hi + 0.02 * u, 0.29 * u]]);
  w.put(b.torso, w.walnut, turn(rim, 4, 1), Q);
  // iron straps down the four corners and brass rivets on the faces
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * Math.PI * 2 + Math.PI / 4;
    const path = [lo + 0.02 * u, hi - 0.03 * u].map((y) => { const r = tub.r(y) * 1.0 + 0.012 * u; return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r); });
    w.put(b.torso, w.pewter, tube(path, k(0.018 * u), 5));
  }
  for (const face of [0, Math.PI]) for (const [x, y] of [[-0.15, 0.02], [0.15, 0.02], [-0.18, 0.28], [0.18, 0.28], [0, 0.02]]) {
    const yy = y * u, d = tub.r(yy) * Math.SQRT1_2 + 0.012 * u, xx = x * u * (tub.r(yy) / (0.27 * u));
    const p = new Vector3(Math.cos(face) * xx, yy, Math.cos(face) * d);
    w.put(b.torso, w.brass, ballGeo(0.018 * u, 6), at(p.x, p.y, p.z));
  }
  // the haul: a heap of ore inside the rim, nuggets of gold sticking up out of it round his neck
  w.put(b.torso, w.walnut, turn(new Profile([[hi - 0.05 * u, 0.28 * u], [hi + 0.03 * u, 0.27 * u], [hi + 0.07 * u, 0.19 * u], [hi + 0.09 * u, 0.1 * u]]), 4, 2), Q);
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2 + 0.4, r = (0.14 + 0.06 * ((j * 5) % 3) / 2) * u, s = (0.04 + 0.012 * ((j * 7) % 3)) * u;
    w.put(b.torso, w.brass, ballGeo(s, 7), at(Math.sin(a) * r, hi + 0.04 * u + 0.02 * u * ((j * 3) % 2), Math.cos(a) * r, j, j * 2, 0, 1, 0.75, 1.1));
  }
  // four walnut cart wheels at the bottom corners, brass hubs
  const wheel = new Profile([[-0.028, 0.06], [-0.022, 0.105], [0.022, 0.105], [0.028, 0.06], [0.045, 0.025], [0.05, 0]], u);
  for (const s of lr) for (const z of [-0.13, 0.13]) {
    const WM = at(s.sx * 0.2 * u, lo + 0.05 * u, z * u, 0, 0, Math.PI / 2);
    w.put(b.torso, w.walnut, turn(wheel, 14, 1), WM);
    w.put(b.torso, w.brass, ballGeo(0.035 * u, 8), at(s.sx * 0.24 * u, lo + 0.05 * u, z * u));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.1, 0.14], [0.0, 0.16], [0.04, 0.14]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.07 * u], [0, 0.065 * u], [m.shoulderX * 0.7, 0.07 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.07 * u, 0.058 * u, w.maple, w.walnut, 0.08 * u);
    // rolled ivory shirt sleeves
    w.put(s.sh, w.ivory, turn(new Profile([[-m.upperArm * 0.5, 0.076 * u], [-m.upperArm * 0.42, 0.085 * u], [-m.upperArm * 0.3, 0.08 * u], [0.02 * u, 0.088 * u], [0.06 * u, 0.04 * u]]), 14, 2));
    const fa = w.limb(s.el, m.foreArm, 0.066 * u, 0.056 * u, w.maple, w.walnut, 0.066 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.6), 0.012 * u, 14, 2));
    w.fist(s.ha, 0.075 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.085 * u, 0.07 * u, w.oak, w.walnut, 0.09 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.07 * u, 0.062 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.kn, w.oak, coat(sh, k(-m.shin * 0.75), k(-m.shin * 0.2), 0.012 * u, 14, 3));
    w.clog(s.kn, 0.1 * u, 0.17 * u, 0.1 * u, w.walnut, w.ink);
  }

  // ---- head: a broad bead under a walnut hard hat with a burning lamp, a bristling grey beard, squinting into the dark
  const hu = u * 1.08, N = b.neck;
  const head = new Profile([[-0.05, 0.06], [-0.01, 0.13], [0.07, 0.172], [0.15, 0.172], [0.22, 0.15], [0.27, 0.1]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.172 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // squinting slits under thick ivory brows
    w.part(N, "eyes", new Vector3(0, 0.151 * hu, 0), {}, () => w.put(N, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.06, 0.155], [x * 0.09, 0.148]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(N, w.ivory, stroke(head, F([[x * 0.02, 0.175], [x * 0.06, 0.19], [x * 0.11, 0.182]]), leaf(0.04 * hu), e * 1.6, rx, 10));
    w.put(N, w.rouge, blob(head, x * 0.1 * hu, 0.115 * hu, 0.03 * hu, 0.022 * hu, e * 0.7, rx));
  }
  w.put(N, w.rouge, turn(new Profile([[-0.03, 0], [-0.015, 0.03], [0.02, 0.026], [0.035, 0]], hu), 10, 2), at(0, 0.125 * hu, head.r(0.125 * hu) - 0.004 * hu, Math.PI / 2));
  // a bristling ivory beard round the jaw, a walnut-dusted mouth line inside it
  w.put(N, w.ivory, coat(head, k(-0.05 * hu), (a) => (Math.cos(a) > -0.2 ? 0.1 + 0.02 * Math.sin(a * 9) : 0.02) * hu, e * 2, 30, 4));
  for (let j = 0; j < 7; j++) {
    const a = ((j - 3) / 3) * 1.1, y = 0.0, r0 = head.r(y) + e;
    w.put(N, w.ivory, tube([new Vector3(Math.sin(a) * r0, (0.04 + 0.01 * (j % 2)) * hu, Math.cos(a) * r0), new Vector3(Math.sin(a) * (r0 + 0.04 * hu), (-0.06 - 0.02 * (j % 2)) * hu, Math.cos(a) * (r0 + 0.04 * hu))], (t) => (0.03 - 0.022 * t) * hu, 5));
  }
  w.put(N, w.ink, stroke(head, F([[-0.035, 0.085], [0.0, 0.08], [0.035, 0.085]]), leaf(0.016 * hu), e * 2.4, rx, 8));
  // the hard hat: a walnut dome with a ridge and a short brim, an enamel band, the brass lamp on the front
  const hat = new Profile([[0, 0.21], [0.015, 0.215], [0.025, 0.18], [0.06, 0.18], [0.12, 0.16], [0.17, 0.11], [0.19, 0.06], [0.2, 0]], hu);
  const HM = at(0, 0.21 * hu, -0.01 * hu, -0.08);
  w.put(N, w.walnut, turn(hat, 24, 2), HM);
  w.put(N, w.team, coat(hat, k(0.03 * hu), k(0.07 * hu), 0.008 * hu, 24, 2), HM);
  w.put(N, w.walnut, tube([new Vector3(0, 0.2 * hu, 0.13 * hu), new Vector3(0, 0.205 * hu, 0), new Vector3(0, 0.2 * hu, -0.13 * hu)], k(0.022 * hu), 6, 8), HM);
  const lamp = new Profile([[0, 0.03], [0.02, 0.045], [0.05, 0.05], [0.06, 0.042], [0.065, 0]], hu);
  const LM = at(0, 0.09 * hu, 0.17 * hu, Math.PI / 2 - 0.15).multiply(HM);
  w.put(N, w.brass, turn(lamp, 12, 2), LM);
  w.put(N, w.flame, turn(new Profile([[0.05, 0.035], [0.065, 0.038], [0.08, 0]], hu), 10, 1), LM);

  // ---- the pick: a long oak haft, leather grip, enamel collar, a huge pewter head with spike and chisel, gold on the point
  const L = 1.05 * u, r = 0.042 * u;
  const out = held(0, 0).multiply(Matrix.RotationX(0.5));
  const haft = new Profile([[-0.16, 0.9], [-0.15, 1.15], [0, 1.0], [L / u - 0.1, 1.15], [L / u, 1.2]].map(([y, rr]): Pt => [y * u, rr * r]));
  w.put(b.rightHand, w.oak, turn(haft, 10, 2), Matrix.Translation(0, -0.0 * u, 0).multiply(out));
  w.put(b.rightHand, w.leather, coat(haft, k(-0.12 * u), k(0.1 * u), 0.008 * u, 10, 3), out);
  w.put(b.rightHand, w.team, coat(haft, k(L - 0.2 * u), k(L - 0.04 * u), 0.012 * u, 12, 2), out);
  // the socket where the head sits
  const sock = new Profile([[-0.07, 0.05], [-0.05, 0.065], [0.05, 0.065], [0.07, 0.05]], u);
  const HdM = at(0, L, 0, 0, 0, Math.PI / 2).multiply(out);
  w.put(b.rightHand, w.brass, turn(sock, 12, 1), HdM);
  // the head lies across the haft: a curved spike forward, a flat chisel back
  const sp = 0.55 * u;
  const spike = [new Vector3(0, 0, 0), new Vector3(0, -0.03 * u, sp * 0.45), new Vector3(0, -0.09 * u, sp * 0.8), new Vector3(0, -0.15 * u, sp)];
  w.put(b.rightHand, w.pewter, tube(spike, (t) => (0.075 - 0.065 * t) * u, 8, 10), Matrix.Translation(0, L, 0).multiply(out));
  const chisel: Pt[] = [[-0.06, 0], [0.06, 0], [0.12, -0.4], [-0.12, -0.4]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(b.rightHand, w.pewter, plate(chisel, 0.04 * u, 0.012 * u), at(0, L, 0, Math.PI / 2 - 0.25, Math.PI / 2).multiply(Matrix.Translation(0, 0, 0)).multiply(out));
  // the nugget stuck on the point
  const tip = spike[3];
  w.put(b.rightHand, w.brass, ballGeo(0.065 * u, 7), at(tip.x, tip.y + L - 0.01 * u, tip.z - 0.02 * u, 0.5, 0.3, 0, 1.1, 0.85, 1).multiply(out));
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.15, legLength: 0.85, armLength: 1.05 }, build: miner };
export default design;
