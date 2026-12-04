import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, DEG, Profile, turn, coat, tube, plate, stroke, blob, at, grid, facing, Workshop, k, leaf, tail, sides, spline } from "../shop";

// The pirate queen: the queen who wears the kraken. A tall carved swordswoman whose crown is a team-enamel octopus
// squatting on her head, scowling, a stolen brass coronet round its rim, its six arms rearing up round her in a ring
// of curling, ivory-suckered tentacles: the tallest, most frightening thing on the deck. Under it a long carved face
// with cat-eye lashes, brows slashed down in a scowl, a smirk, a scar and brass hoops, walnut hair in a braid. A team
// corset laced in ink, a swallowtail coat skirt, tall heeled boots; two slim crescent swords with anchor hilts, one in
// each fist, and their two empty scabbards crossed on her back.

/** The sword's frame in the fist: its length up the frame's +Y, its flat facing the frame's +Z. Aimed from the hands' measured
 *  idle pose (fists held forward at chest height) so each blade rises up and out to its own side, a little forward, its
 *  flat turned to the front: clear of her face and chest. */
function swordFrame(side: number): Matrix {
  const d = new Vector3(side * 0.86, 0.5, -0.02).normalize();
  let n = new Vector3(-side * 0.49, -0.85, -0.18);
  n = n.subtract(d.scale(Vector3.Dot(n, d))).normalize();
  const x = Vector3.Cross(d, n);
  return Matrix.FromValues(x.x, x.y, x.z, 0, d.x, d.y, d.z, 0, n.x, n.y, n.z, 0, 0, 0, 0, 1);
}

/** The workshop's turned limb, cut with fewer facets */
function limb(w: Workshop, joint: TransformNode, len: number, r0: number, r1: number, s: Stain, ball: Stain, ballR = r0): Profile {
  w.ball(joint, ball, ballR, 0, 0, 0, 8);
  const cap = new Profile([[-ballR * 1.12, 0], [-ballR * 0.98, ballR * 0.3], [ballR * 0.98, ballR * 0.3], [ballR * 1.12, 0]]);
  w.put(joint, w.brass, turn(cap, 6, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
  const f = new Profile([
    [-len + r1 * 0.45, r1 * 0.62], [-len + r1 * 0.8, r1 * 0.95], [-len + r1 * 1.25, r1 * 0.98], [-len + r1 * 1.45, r1 * 0.74],
    [-len * 0.45, (r0 + r1) * 0.5], [-len * 0.28, r0 * 0.98], [-ballR * 0.72, r0 * 0.72], [-ballR * 0.5, r0 * 0.6],
  ]);
  w.put(joint, s, turn(f, 10, 1));
  w.put(joint, w.walnut, coat(f, k(-len * 0.35), k(-len * 0.31), 0.005 * w.u, 10, 1));
  return f;
}

/** A skirt turned round only part of the way, open across the front, its hem dropping lower towards the back */
function skirt(f: Profile, open: number, hem: (a: number) => number, top: number | ((a: number) => number), inset: number, seg = 18, n = 5): Geo {
  const tp = typeof top === "number" ? k(top) : top;
  const a0 = open, a1 = Math.PI * 2 - open;
  const rows: Vector3[][] = [];
  for (let s = 0; s <= n; s++) {
    rows.push(Array.from({ length: seg + 1 }, (_, j) => {
      const a = a0 + ((a1 - a0) * j) / seg, y = tp(a) + (hem(a) - tp(a)) * (s / n), r = Math.max(0, f.r(y) - inset);
      return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    }));
  }
  return facing(grid(rows, false), (x, _y, z) => (inset > 0 ? [-x, 0, -z] : [x, 0, z]));
}

/** A low bead, for the many small balls (suckers, braid) */
const bead = (r: number, seg = 6): Geo => turn(new Profile([[-r, 0], [0, r], [r, 0]]), seg, 2);

function queen(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the body: a tall slim spindle in an ivory blouse, a team corset over it laced in ink
  const ch = new Profile([[-0.09 * u, 0.13 * u], [0, 0.1 * u], [0.08 * u, 0.1 * u], [top - 0.07 * u, 0.15 * u], [top - 0.01 * u, 0.145 * u], [top + 0.05 * u, 0.09 * u], [top + 0.09 * u, 0.045 * u]]);
  w.put(b.torso, w.ivory, turn(ch, 20, 2));
  // the corset, its neckline dipping in front
  w.put(b.torso, w.team, coat(ch, k(-0.08 * u), (a) => top - (0.02 + 0.07 * Math.max(0, Math.cos(a)) ** 2) * u, 0.012 * u, 20, 5));
  const rxC = 0.11 * u;
  for (let j = 0; j < 4; j++) {
    const y0 = (0.0 + j * 0.045) * u, y1 = y0 + 0.045 * u;
    for (const x of [-1, 1]) w.put(b.torso, w.ink, stroke(ch, [[x * 0.022 * u, y0], [0, (y0 + y1) / 2], [-x * 0.022 * u, y1]], k(0.009 * u), 0.016 * u, rxC, 3));
  }
  // a broad leather belt and a big brass buckle
  w.put(b.torso, w.leather, coat(ch, k(-0.075 * u), k(-0.03 * u), 0.022 * u, 22, 1));
  w.put(b.torso, w.brass, plate([[-0.05, -0.035], [0.05, -0.035], [0.05, 0.035], [-0.05, 0.035]].map(([x, y]): Pt => [x * u, y * u]), 0.022 * u, 0.01 * u), at(0, -0.052 * u, ch.r(-0.052 * u) + 0.03 * u));
  const yoke = new Profile([[-m.shoulderX, 0.05 * u], [-m.shoulderX * 0.7, 0.06 * u], [0, 0.06 * u], [m.shoulderX * 0.7, 0.06 * u], [m.shoulderX, 0.05 * u]]);
  w.put(b.torso, w.team, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // an ivory ruff of a collar standing up behind her neck
  w.put(b.torso, w.ivory, skirt(new Profile([[top + 0.03 * u, 0.08 * u], [top + 0.15 * u, 0.14 * u]]), 70 * DEG, k(top + 0.15 * u), top + 0.03 * u, 0, 12, 2));
  w.put(b.torso, w.ivory, skirt(new Profile([[top + 0.03 * u, 0.08 * u], [top + 0.15 * u, 0.14 * u]]), 70 * DEG, k(top + 0.15 * u), top + 0.03 * u, 0.006 * u, 12, 2));

  // two empty scabbards crossed on her back, the brass chapes poking out at her hips
  for (const x of [-1, 1]) {
    const sc = [new Vector3(x * 0.2 * u, top + 0.14 * u, -0.13 * u), new Vector3(x * 0.05 * u, top * 0.55, -ch.r(top * 0.55) - 0.035 * u), new Vector3(-x * 0.12 * u, 0.02 * u, -0.13 * u), new Vector3(-x * 0.26 * u, -0.16 * u, -0.08 * u)];
    w.put(b.torso, w.leather, tube(sc, (t) => (0.032 - 0.01 * t) * u, 6, 10));
    w.put(b.torso, w.brass, tube([sc[0].add(new Vector3(x * 0.012 * u, 0.025 * u, 0)), sc[0].add(new Vector3(-x * 0.012 * u, -0.03 * u, 0))], k(0.036 * u), 6));
    w.put(b.torso, w.brass, tube([sc[3], sc[3].add(new Vector3(-x * 0.03 * u, -0.04 * u, 0.008 * u))], (t) => (0.026 - 0.016 * t) * u, 6));
  }

  // ---- the swallowtail skirt: open in front, dropping to her calves behind, team enamel lined in ivory, a brass hem
  const drop = m.hipY * 0.72;
  const sk = new Profile([[-drop, 0.32 * u], [-drop * 0.6, 0.26 * u], [-drop * 0.25, 0.18 * u], [0.0, 0.14 * u], [0.05 * u, 0.13 * u]]);
  const hem = (a: number) => -drop * (0.42 + 0.58 * ((1 - Math.cos(a)) / 2) ** 1.4);
  w.put(b.hip, w.team, skirt(sk, 38 * DEG, hem, 0.04 * u, 0));
  w.put(b.hip, w.ivory, skirt(sk, 38 * DEG, hem, 0.04 * u, 0.014 * u));
  w.put(b.hip, w.brass, skirt(sk, 38 * DEG, (a) => hem(a) - 0.004 * u, (a) => hem(a) + 0.035 * u, -0.008 * u, 18, 1));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.13, 0], [-0.09, 0.12], [0.0, 0.14], [0.05, 0.13]], u), 16, 2));

  for (const s of lr) {
    // puffed team sleeves, leather gauntlets with brass cuffs
    limb(w, s.sh, m.upperArm, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.062 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.2, 0.05], [-0.17, 0.085], [-0.08, 0.1], [0.0, 0.09], [0.05, 0.06], [0.07, 0]], u), 14, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.15));
    const fa = limb(w, s.el, m.foreArm, 0.044 * u, 0.04 * u, w.maple, w.walnut, 0.05 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.98), k(-m.foreArm * 0.45), 0.012 * u, 12, 2));
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.5), k(-m.foreArm * 0.42), 0.026 * u, 12, 1));
    w.fist(s.ha, 0.058 * u, s.sx, w.leather);
    // dark breeches, tall heeled boots with flared brass-rimmed tops
    limb(w, s.hp, m.thigh, 0.062 * u, 0.05 * u, w.ink, w.walnut, 0.066 * u);
    limb(w, s.kn, m.shin - 0.06 * u, 0.05 * u, 0.042 * u, w.ink, w.walnut, 0.054 * u);
    w.put(s.kn, w.ink, turn(new Profile([[-0.08 * u, 0.06 * u], [-0.02 * u, 0.075 * u], [0.03 * u, 0.085 * u]]), 12, 1));
    w.put(s.kn, w.brass, turn(new Profile([[0.022 * u, 0.087 * u], [0.04 * u, 0.09 * u]]), 12, 1));
    const y0 = -m.shin;
    w.put(s.kn, w.ink, turn(new Profile([[0.0, 0], [0.02, 0.05], [0.07, 0.055], [0.13, 0.04], [0.17, 0]], u), 10, 2), at(0, y0 + 0.04 * u, -0.03 * u, Math.PI / 2, 0, 0, 1, 1, 0.75));
    w.put(s.kn, w.walnut, turn(new Profile([[0, 0.03], [0.05, 0.025], [0.06, 0]], u), 8, 1), at(0, y0, -0.02 * u));
  }

  // ---- head: a long carved face, scowling
  const hu = u * 1.04;
  const head = new Profile([[-0.06, 0], [-0.04, 0.08], [0.02, 0.115], [0.1, 0.14], [0.2, 0.142], [0.27, 0.11], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 16, 2));
  const rx = 0.14 * hu, e = 0.0045 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // cat-eye lashes flicking up at the outer corner
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.148], [x * 0.06, 0.146], [x * 0.095, 0.158], [x * 0.115, 0.178]]), tail(0.026 * hu), e, rx, 10));
    // brows slashed down to the nose: a scowl
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.018, 0.168], [x * 0.06, 0.188], [x * 0.11, 0.205]]), (t) => (0.026 - 0.014 * t) * hu, e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.09 * hu, 0.1 * hu, 0.02 * hu, 0.015 * hu, e * 0.7, rx));
    // brass hoop earrings
    const ea = (x * 0.14 * hu) / rx * 0.95, er = head.r(0.1 * hu);
    const ring = Array.from({ length: 13 }, (_, j) => { const q = (j / 12) * Math.PI * 2; return new Vector3(Math.sin(ea) * er, 0.07 * hu + Math.cos(q) * 0.035 * hu - 0.01 * hu, Math.cos(ea) * er + Math.sin(q) * 0.035 * hu); });
    w.put(b.neck, w.brass, tube(ring, k(0.008 * hu), 5));
  }
  // a smirk, and a thin scar down one cheek
  w.put(b.neck, w.rouge, stroke(head, F([[-0.035, 0.074], [0.0, 0.068], [0.03, 0.074], [0.048, 0.088]]), leaf(0.02 * hu), e * 1.2, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[lr[0].sx * 0.075, 0.135], [lr[0].sx * 0.09, 0.1], [lr[0].sx * 0.1, 0.07]]), leaf(0.008 * hu), e * 1.4, rx, 6));
  w.ball(b.neck, w.maple, 0.024 * hu, 0, 0.12 * hu, head.r(0.12 * hu) + 0.006 * hu, 8);

  // dark walnut hair framing the face, and a thick braid down her back ending in a brass bead
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.45 ? 0.235 + 0.01 * Math.sin(a * 9) : 0.02 + 0.03 * Math.sin(a * 5)) * hu, k(0.31 * hu), e * 1.6, 24, 3));
  const H = (x: number, y: number, z: number) => new Vector3(x * hu, y * hu, z * hu);
  const braid = [H(0, 0.12, -0.11), H(0, -0.02, -0.17), H(0.02, -0.18, -0.2), H(0, -0.34, -0.2)];
  const bc = spline(braid.map((v) => [v.x, v.y, v.z]), 8);
  bc.forEach((p, j) => w.put(b.neck, w.walnut, bead((0.06 - 0.004 * j) * hu, 7), at(p[0], p[1], p[2])));
  w.ball(b.neck, w.brass, 0.04 * hu, bc[8][0], bc[8][1] - 0.05 * hu, bc[8][2], 8);

  // ---- her crown is a kraken: an enamel octopus squatting on her head, its arms rearing up round her in a ring
  const KM = at(0, 0.22 * hu, -0.02 * hu, -0.08);
  const mantle = new Profile([[0, 0.17], [0.04, 0.18], [0.12, 0.17], [0.22, 0.12], [0.28, 0.05], [0.3, 0]], hu);
  w.put(b.neck, w.team, turn(mantle, 16, 2), KM);
  // the kraken's own scowl, inked on its brow above hers, and ivory spots
  const rxK = 0.17 * hu;
  const KF = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(mantle, KF([[x * 0.02, 0.085], [x * 0.07, 0.1], [x * 0.12, 0.125]]), leaf(0.035 * hu), 0.005 * hu, rxK, 8), KM);
    w.put(b.neck, w.ink, stroke(mantle, KF([[x * 0.015, 0.125], [x * 0.07, 0.15], [x * 0.12, 0.17]]), (t) => (0.03 - 0.018 * t) * hu, 0.005 * hu, rxK, 8), KM);
  }
  for (const [x, y, r] of [[0.0, 0.24, 0.03], [-0.3, 0.2, 0.022], [0.32, 0.19, 0.025], [0.55, 0.12, 0.02], [-0.6, 0.1, 0.022], [1.2, 0.16, 0.03], [-1.15, 0.2, 0.026]] as const) {
    w.put(b.neck, w.ivory, blob(mantle, x * rxK, y * hu, r * hu, r * hu, 0.005 * hu, rxK), KM);
  }
  // six arms rising out of the rim, leaning out and curling over at the tips; the front kept clear for her face
  for (const a0 of [-0.75, 0.75, -1.75, 1.75, -2.7, 2.7]) {
    const d = new Vector3(Math.sin(a0), 0, Math.cos(a0));
    const tilt = 0.06 * Math.sign(a0);
    const P = (r: number, y: number) => d.scale(r * hu).add(new Vector3(Math.cos(a0) * tilt * hu, y * hu, -Math.sin(a0) * tilt * hu));
    const back = Math.abs(a0) > 2 ? 1.15 : Math.abs(a0) > 1 ? 1.05 : 0.9;
    const arm = [P(0.14, 0.03), P(0.24, 0.07), P(0.32, 0.2), P(0.36, 0.38 * back), P(0.4, 0.55 * back), P(0.48, 0.64 * back), P(0.55, 0.6 * back), P(0.55, 0.52 * back), P(0.5, 0.5 * back)];
    const ar = (t: number) => (0.06 - 0.048 * t) * hu;
    w.put(b.neck, w.team, tube(arm, ar, 6, 16), KM);
    // ivory suckers up the inside of each arm
    const ac = spline(arm.map((v) => [v.x, v.y, v.z]), 22);
    for (const t of [0.22, 0.4, 0.58, 0.74]) {
      const p = ac[Math.round(t * 22)];
      w.put(b.neck, w.ivory, bead(ar(t) * 0.62, 5), at(p[0] - d.x * ar(t) * 0.45, p[1], p[2] - d.z * ar(t) * 0.45).multiply(KM));
    }
  }
  // a brass coronet the kraken wears round its rim, the old queen's crown it ate
  w.put(b.neck, w.brass, coat(mantle, k(0.02 * hu), k(0.055 * hu), 0.01 * hu, 18, 1), KM);
  for (let j = 0; j < 5; j++) {
    const a = (j - 2) * 0.32, rr = mantle.r(0.05 * hu) + 0.01 * hu;
    w.put(b.neck, w.brass, turn(new Profile([[0, 0.026], [0.07, 0.01], [0.09, 0]], hu), 6, 1), at(Math.sin(a) * rr, 0.045 * hu, Math.cos(a) * rr, 0.25 * Math.cos(a), 0, -0.25 * Math.sin(a)).multiply(KM));
  }

  // ---- two crescent swords with anchor hilts, built on the fists themselves
  for (const s of lr) {
    const h = Vector3.Zero(), c = s.sx;
    const S = swordFrame(c);
    const L = 0.86 * u, b0 = h.y + 0.1 * u;
    const cx = (t: number) => -c * 0.2 * u * t * t, wd = (t: number) => 0.075 * u * (1 - 0.5 * t);
    const out: Pt[] = [], back: Pt[] = [];
    for (let j = 0; j <= 8; j++) { const t = j / 8; out.push([h.x + cx(t) + c * wd(t) / 2, b0 + L * t]); back.push([h.x + cx(t) - c * wd(t) / 2, b0 + L * t]); }
    const tip: Pt = [h.x + cx(1) - c * 0.05 * u, b0 + L + 0.05 * u];
    const blade: Pt[] = c > 0 ? [...out, tip, ...back.reverse()] : [...back, tip, ...out.reverse()].reverse();
    w.put(s.ha, w.pewter, plate(blade, 0.02 * u, 0.007 * u), at(0, 0, h.z).multiply(S));
    const fuller: Pt[] = [];
    for (let j = 1; j <= 5; j++) { const t = j * 0.13; fuller.push([h.x + cx(t) - c * wd(t) * 0.05, b0 + L * t]); }
    for (let j = 5; j >= 1; j--) { const t = j * 0.13; fuller.push([h.x + cx(t) - c * wd(t) * 0.35, b0 + L * t]); }
    w.put(s.ha, w.team, plate(fuller, 0.026 * u, 0.005 * u), at(0, 0, h.z).multiply(S));
    // the anchor: arms curving up either side of the blade with flukes, the grip its shank, a ring for a pommel
    const A = (x: number, y: number) => new Vector3(h.x + x * u, b0 + y * u, h.z);
    w.put(s.ha, w.brass, tube([A(-0.11, 0.06), A(-0.08, 0.0), A(0, -0.025), A(0.08, 0.0), A(0.11, 0.06)], k(0.014 * u), 6, 10), S);
    for (const x of [-1, 1]) w.put(s.ha, w.brass, plate([[0, 0], [x * 0.045, -0.02], [x * 0.01, 0.06]].map(([px, py]): Pt => [h.x + (x * 0.1 + px) * u, b0 + (0.04 + py) * u]), 0.02 * u, 0.006 * u), at(0, 0, h.z).multiply(S));
    w.put(s.ha, w.ink, turn(new Profile([[-0.2, 0.024], [-0.18, 0.028], [-0.03, 0.026], [0.0, 0.03]], u), 8, 1), at(h.x, b0, h.z).multiply(S));
    const pr = Array.from({ length: 13 }, (_, j) => { const q = (j / 12) * Math.PI * 2; return new Vector3(h.x + Math.sin(q) * 0.035 * u, b0 - 0.23 * u + Math.cos(q) * 0.035 * u, h.z); });
    w.put(s.ha, w.brass, tube(pr, k(0.011 * u), 5), S);
  }

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.3, legLength: 1.08, bulk: 0.9 }, build: queen };
export default design;
