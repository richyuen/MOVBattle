import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The number-one fan: a slight, bouncy girl in a chunky enamel varsity cardigan with a big ivory star on front and
// back, a long walnut ponytail tied up in a huge team bow, beaming with her eyes shut. On each hand she wears a giant
// carved foam finger, enamel with an ivory star, both thrust up: "we're number one!". She never fights; she points
// and the team around her fights harder.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// how the foam finger sits on the fist: built up +Y (the finger), face to +Z, then turned into the hand
const FR_X = Math.PI / 2, FR_Y = 0, FR_Z = 0, TILT = -0.35;

function star(r: number, ri: number, n = 5): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < n * 2; j++) { const a = (j / (n * 2)) * Math.PI * 2, q = j % 2 ? ri : r; out.push([Math.sin(a) * q, Math.cos(a) * q]); }
  return out;
}

function fan(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- a slim body in a chunky varsity cardigan, ivory ribbed hem and cuffs, brass buttons, big ivory star ----
  const cd = new Profile([[-0.1, 0.105], [-0.07, 0.115], [0.06, 0.112], [0.2, 0.118], [top / u - 0.04, 0.115], [top / u, 0.085], [top / u + 0.03, 0.05]], u);
  w.put(b.torso, w.maple, turn(cd, 18, 3));
  w.put(b.torso, w.team, coat(cd, (a) => (-0.085 + 0.005 * Math.sin(a * 4)) * u, k((top / u - 0.005) * u), 0.01 * u, 24, 8));
  w.put(b.torso, w.ivory, coat(cd, k(-0.1 * u), k(-0.07 * u), 0.016 * u, 22, 2));
  w.put(b.torso, w.ivory, coat(cd, k((top / u - 0.03) * u), k((top / u + 0.015) * u), 0.016 * u, 22, 2));
  const sy = 0.13 * u;
  for (const back of [0, 1]) {
    const r = cd.r(sy) + 0.014 * u;
    const M = at(0, sy, r, 0, back ? Math.PI : 0, 0);
    w.put(b.torso, w.ivory, plate(star(0.085 * u, 0.036 * u), 0.016 * u, 0.006 * u, (x) => -(x * x) / (2 * r)), M);
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.09, 0], [-0.06, 0.09], [0.02, 0.1], [0.05, 0.09]], u), 14, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.7, 0.036 * u], [0, 0.036 * u], [m.shoulderX * 0.7, 0.036 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    // puffed enamel sleeves of the cardigan over the upper arm
    const ua = w.limb(s.sh, m.upperArm, 0.04 * u, 0.032 * u, w.team, w.walnut, 0.046 * u);
    w.put(s.sh, w.ivory, coat(ua, k(-m.upperArm * 0.98), k(-m.upperArm * 0.86), 0.01 * u, 12, 1));
    w.limb(s.el, m.foreArm, 0.03 * u, 0.026 * u, w.maple, w.walnut, 0.034 * u);
    w.fist(s.ha, 0.042 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.044 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    // little ivory sneakers with team toe caps
    const y0 = -m.shin + 0.03 * u;
    const shoe = new Profile([[-0.05, 0], [-0.04, 0.045], [0.0, 0.05], [0.08, 0.042], [0.13, 0.025], [0.15, 0]], u);
    const sM = at(0, y0, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.72);
    w.put(s.kn, w.ivory, turn(shoe, 12, 2), sM);
    w.put(s.kn, w.team, coat(shoe, k(0.09 * u), k(0.15 * u), 0.004 * u, 12, 1), sM);
  }

  // ---- the foam fingers: a giant carved cut-out hand on each fist, index finger up, an ivory star on the palm ----
  const hand: Pt[] = [
    [-0.11, -0.06], [-0.12, 0.04], [-0.1, 0.1], [-0.05, 0.12], [-0.045, 0.2], [-0.045, 0.36], [-0.03, 0.4], [0.0, 0.41], [0.03, 0.4], [0.045, 0.36],
    [0.05, 0.13], [0.1, 0.12], [0.14, 0.08], [0.15, 0.03], [0.12, 0.0], [0.11, -0.06], [0.06, -0.1], [-0.06, -0.1],
  ];
  for (const s of lr) {
    const M = Matrix.Scaling(-s.sx, 1, 1).multiply(at(0, 0.0, 0.0, FR_X, FR_Y, FR_Z + TILT * s.sx));
    const HM = Matrix.Translation(0, 0.02 * u, 0).multiply(M);
    w.put(s.ha, w.team, plate(hand.map(([x, y]): Pt => [x * u, y * u]), 0.1 * u, 0.03 * u), HM);
    for (const zz of [1, -1]) {
      w.put(s.ha, w.ivory, plate(star(0.06 * u, 0.026 * u), 0.012 * u, 0.004 * u), Matrix.Translation(0.01 * u, 0.02 * u, zz * 0.052 * u).multiply(HM));
    }
    // a ribbed ivory cuff where it slips over the wrist
    w.put(s.ha, w.ivory, plate([[-0.08 * u, -0.08 * u], [0.08 * u, -0.08 * u], [0.075 * u, -0.12 * u], [-0.075 * u, -0.12 * u]], 0.08 * u, 0.02 * u), HM);
  }

  // ---- head: a beaming round bead, eyes shut in delight, a long ponytail and a huge bow ----
  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.148], [0.15, 0.158], [0.24, 0.14], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.158 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // happy closed eyes, arched up, with a lash flick
    w.part(b.neck, "eyes", new Vector3(0, 0.1467 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.14], [x * 0.055, 0.158], [x * 0.088, 0.142]]), leaf(0.016 * hu), e, rx, 8)));
    w.part(b.neck, "eyes", new Vector3(0, 0.147 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.088, 0.142], [x * 0.105, 0.152]]), leaf(0.008 * hu), e, rx, 4)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.105 * hu, 0.026 * hu, 0.018 * hu, e * 0.7, rx));
  }
  // a wide open smile
  w.put(b.neck, w.rouge, blob(head, 0, 0.075 * hu, 0.04 * hu, 0.022 * hu, e, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.09], [0.0, 0.064], [0.05, 0.09]]), leaf(0.012 * hu), e * 1.2, rx, 10));
  // hair: a smooth walnut cap with a swept fringe, ponytail high at the back
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.35 ? 0.2 + 0.025 * Math.sin(a * 6) : 0.1) * hu, k(0.31 * hu), e * 1.4, 32, 5));
  const pt0 = V(0, 0.25 * hu, -0.13 * hu);
  w.put(b.neck, w.walnut, tube([pt0, V(0, 0.27 * hu, -0.22 * hu), V(0, 0.18 * hu, -0.3 * hu), V(0, 0.04 * hu, -0.28 * hu), V(0, -0.06 * hu, -0.24 * hu)], (t) => (0.05 * Math.sin(0.4 + t * 2.4) + 0.012) * hu, 10, 14));
  // the bow: two big enamel loops and a knot, with tails
  const bw = V(0, 0.27 * hu, -0.15 * hu);
  w.put(b.neck, w.team, ballGeo(0.035 * hu, 10), at(bw.x, bw.y, bw.z));
  for (const x of [-1, 1]) {
    const loop: Pt[] = [[0, 0.02], [0.06, 0.06], [0.13, 0.07], [0.15, 0.03], [0.15, -0.03], [0.13, -0.07], [0.06, -0.06], [0, -0.02]];
    w.put(b.neck, w.team, plate(loop.map(([lx, ly]): Pt => [x * lx * hu, ly * hu]), 0.04 * hu, 0.015 * hu), at(bw.x, bw.y, bw.z - 0.01 * hu, 0.2, 0, x * 0.25));
    w.put(b.neck, w.team, plate([[0, 0], [x * 0.03 * hu, -0.13 * hu], [x * 0.07 * hu, -0.12 * hu], [x * 0.02 * hu, 0]], 0.02 * hu, 0.006 * hu), at(bw.x, bw.y, bw.z - 0.03 * hu, 0.4, 0, 0));
  }
  w.ball(b.neck, w.brass, 0.02 * hu, bw.x, bw.y, bw.z + 0.03 * hu, 8);

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.88, bulk: 0.78, headSize: 1.12 }, build: fan };
export default design;
