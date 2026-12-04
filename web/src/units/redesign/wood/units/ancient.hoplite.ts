import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, roundRect, sides } from "../shop";

// The hoplite: a soldier turned as a temple column. His body is a fluted enamel column shaft on a walnut base, his
// shoulders the scrolled capital, a squared slab across them; he stands to attention with sculpted curls, a round
// turned shield wound with the same ivory scroll and a long spindle spear jabbing forward.

function hoplite(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // the column shaft: a slight swell, dipped in enamel, fluted with ivory lines
  const shaft = new Profile([[-0.1 * u, 0.13 * u], [0, 0.135 * u], [0.12 * u, 0.14 * u], [top - 0.1 * u, 0.125 * u], [top - 0.04 * u, 0.12 * u]]);
  w.put(b.torso, w.maple, turn(shaft, 24, 3));
  w.put(b.torso, w.team, coat(shaft, k(-0.08 * u), k(top - 0.06 * u), 0.008 * u, 28, 6));
  const rx = 0.14 * u;
  for (let j = 0; j < 12; j++) {
    const x = (j / 12) * Math.PI * 2 * rx;
    w.put(b.torso, w.ivory, stroke(shaft, [[x, -0.06 * u], [x, top * 0.5], [x, top - 0.08 * u]], k(0.014 * u), 0.012 * u, rx, 6));
  }
  // base: two walnut rings at the waist
  w.put(b.torso, w.walnut, turn(new Profile([[-0.14, 0.16], [-0.12, 0.175], [-0.1, 0.17], [-0.085, 0.15], [-0.07, 0.155], [-0.055, 0.14]], u), 24, 2));
  // capital: an ivory cushion, a squared slab, a scroll at each shoulder
  w.put(b.torso, w.ivory, turn(new Profile([[0, 0.12], [0.03, 0.16], [0.06, 0.17], [0.08, 0.15]], u), 22, 2), at(0, top - 0.09 * u, 0));
  // the abacus: a squared ivory slab laid across the shoulders
  w.put(b.torso, w.ivory, plate(roundRect(m.shoulderX * 2 + 0.12 * u, 0.24 * u, 0.025 * u, 2), 0.055 * u, 0.015 * u), at(0, top + 0.035 * u, 0, Math.PI / 2));
  w.put(b.torso, w.team, plate(roundRect(m.shoulderX * 2 + 0.1 * u, 0.22 * u, 0.02 * u, 2), 0.02 * u, 0.008 * u), at(0, top + 0.07 * u, 0, Math.PI / 2));
  for (const s of lr) {
    // a big scroll at each end of the capital, facing front and back, its spiral inlaid in ink
    const VR = 0.1 * u, vx = s.sx * (m.shoulderX + 0.02 * u), vy = top - 0.05 * u;
    const vol = new Profile([[-0.085 * u, 0], [-0.08 * u, VR * 0.9], [-0.06 * u, VR], [0.06 * u, VR], [0.08 * u, VR * 0.9], [0.085 * u, 0]]);
    w.put(b.torso, w.ivory, turn(vol, 22, 2), at(vx, vy, 0, Math.PI / 2));
    for (const z of [1, -1]) {
      w.put(b.torso, w.ink, tube(Array.from({ length: 26 }, (_, q) => { const a = q * 0.5 * s.sx, r = VR * 0.88 * (1 - q / 28); return new Vector3(vx + Math.cos(a) * r * s.sx, vy + Math.sin(a) * r, z * 0.087 * u); }), k(0.011 * u), 5));
    }
  }
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.07], [0.05, 0.06], [0.1, 0.05]], u), 14, 2), at(0, m.torso - 0.08 * u, 0));
  // a short pleated kilt
  const kilt = new Profile([[-0.2, 0.16], [-0.1, 0.15], [0.0, 0.14]], u);
  w.put(b.hip, w.ivory, coat(kilt, (a) => (-0.2 + 0.015 * Math.abs(Math.sin(a * 8))) * u, k(0.0), 0.006 * u, 48, 3));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.1], [0.02, 0.12], [0.05, 0.1]], u), 16, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.058 * u);
    const fa = w.limb(s.el, m.foreArm, 0.045 * u, 0.038 * u, w.maple, w.walnut, 0.048 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.5), 0.01 * u, 12, 2));
    w.fist(s.ha, 0.058 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.06 * u, 0.05 * u, w.maple, w.walnut, 0.064 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.054 * u);
    // greaves: enamel shin guards
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.82), k(-m.shin * 0.22), 0.01 * u, 14, 4));
    w.clog(s.kn, 0.065 * u, 0.13 * u, 0.055 * u, w.maple, w.leather);
  }

  // head: a stern statue's head with a cap of sculpted walnut curls
  const hu = u * 1.08;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.09], [0.08, 0.15], [0.17, 0.158], [0.26, 0.135], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  for (let ring = 0; ring < 3; ring++) {
    const y = (0.21 + ring * 0.045) * hu, n = 14 - ring * 4;
    for (let j = 0; j < n; j++) {
      const a = ((j + ring * 0.5) / n) * Math.PI * 2;
      if (ring === 0 && Math.cos(a) > 0.55) continue;
      const r = head.r(y);
      w.ball(b.neck, w.walnut, 0.034 * hu, Math.sin(a) * r, y, Math.cos(a) * r, 6);
    }
  }
  w.ball(b.neck, w.walnut, 0.05 * hu, 0, 0.32 * hu, 0, 10);
  // an ivory fillet round the brow
  w.put(b.neck, w.ivory, coat(head, k(0.19 * hu), k(0.212 * hu), 0.012 * hu, 22, 1));
  const hrx = 0.158 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.17], [x * 0.06, 0.168], [x * 0.1, 0.176]]), leaf(0.02 * hu), e, hrx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.142], [x * 0.085, 0.142]]), leaf(0.014 * hu), e, hrx, 6));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.095 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, hrx));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.065], [0, 0.062], [0.035, 0.065]]), leaf(0.012 * hu), e, hrx, 6));

  // the round shield on the left forearm: a turned dish, enamel field, ivory scroll, maple rim
  const R = 0.25 * u;
  const dish = new Profile([[-0.03 * u, 0], [-0.025 * u, R * 0.5], [0, R * 0.9], [0.02 * u, R], [0.045 * u, R * 0.96], [0.05 * u, R * 0.8], [0.065 * u, R * 0.35], [0.075 * u, 0]]);
  const lx = lr[0].sx;
  const SM = at(0, 0, 0, Math.PI - 0.15).multiply(Matrix.Translation(-lx * 0.03 * u, -m.foreArm - 0.07 * u, 0.02 * u));
  w.put(b.leftElbow, w.maple, turn(dish, 24, 3), SM);
  w.put(b.leftElbow, w.team, coat(dish, k(0.048 * u), k(0.075 * u), 0.004 * u, 24, 4), SM);
  w.put(b.leftElbow, w.team, coat(dish, k(-0.002 * u), k(0.03 * u), 0.004 * u, 24, 2), SM);
  // the same scroll as his capital, one big ivory spiral wound out across the field
  const spiral = Array.from({ length: 48 }, (_, q) => {
    const t = q / 47, a = t * Math.PI * 5.2, r = R * (0.08 + 0.74 * t);
    const h = 0.075 * u - 0.03 * u * (r / R) * (r / R);
    return new Vector3(Math.sin(a) * r, h + 0.006 * u, Math.cos(a) * r);
  });
  w.put(b.leftElbow, w.ivory, tube(spiral, (t) => (0.022 - 0.008 * t) * u, 6), SM);
  w.put(b.leftElbow, w.ivory, ballGeo(0.03 * u, 10), at(0, 0.08 * u, 0).multiply(SM));

  // the spear: a turned spindle with bead-and-reel rings, a long brass blade and a brass butt spike
  const L = 2.0 * u, r = 0.03 * u, BL = 0.42 * u;
  const sp = new Profile([[-0.16 * u, 0], [-0.1 * u, r * 0.9], [0, r * 1.2], [L * 0.5, r], [L - BL, r * 0.9], [L - BL + 0.02 * u, r * 0.6]]);
  const grip = Matrix.Translation(0, -L * 0.35, 0).multiply(held(0, 0)).multiply(Matrix.RotationY(0.65)).multiply(Matrix.RotationX(-0.55));
  w.put(b.rightHand, w.walnut, turn(sp, 10, 2), grip);
  for (const t of [0.12, 0.2, 0.62, 0.7]) w.put(b.rightHand, w.ivory, turn(new Profile([[-0.022, r / u * 0.9], [-0.012, r / u * 1.6], [0.012, r / u * 1.6], [0.022, r / u * 0.9]], u), 10, 1), at(0, L * t, 0).multiply(grip));
  w.put(b.rightHand, w.brass, turn(new Profile([[-0.16, 0], [-0.08, 0.022], [-0.02, 0.034], [0.0, 0.03]], u), 10, 2), grip);
  // an enamel bulb under the blade, then a broad brass blade with a walnut rib
  w.put(b.rightHand, w.team, turn(new Profile([[-0.12, 0.026], [-0.09, 0.05], [-0.04, 0.062], [0, 0.045], [0.012, 0.03]], u), 12, 2), at(0, L - BL, 0).multiply(grip));
  const bl: Pt[] = [[0, 0], [0.06, 0.07], [0.068, 0.15], [0.04, 0.28], [0, 0.4], [-0.04, 0.28], [-0.068, 0.15], [-0.06, 0.07]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(b.rightHand, w.brass, plate(bl, 0.026 * u, 0.011 * u), at(0, L - BL + 0.01 * u, 0).multiply(grip));
  w.put(b.rightHand, w.walnut, tube([new Vector3(0, L - BL + 0.02 * u, 0), new Vector3(0, L - 0.08 * u, 0)], (t) => (0.02 - 0.012 * t) * u, 6), grip);
  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.02 }, build: hoplite };
export default design;
