import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides } from "../shop";

// The sarissa: a little temple column on legs. His body is a fluted enamel column shaft with an Ionic capital for
// shoulders (two walnut scrolls), a broad flat sun-hat on his head, and in both fists a telescoping pike far longer
// than three of him: a fat enamel butt, three slimmer drawn-out maple sections with brass ferrules, a turned point.

function sarissa(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // the column shaft: a slim drum with entasis, enamelled, with ivory flutes standing proud round it
  const shaft = new Profile([[-0.1, 0.1], [-0.05, 0.112], [0.12, 0.115], [0.26, 0.106], [0.34, 0.098]], u);
  w.put(b.torso, w.maple, turn(shaft, 20, 2));
  w.put(b.torso, w.team, coat(shaft, (a) => (-0.085 + 0.008 * Math.sin(a * 3)) * u, k(0.335 * u), 0.008 * u, 24, 6));
  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * Math.PI * 2 + Math.PI / 10;
    const pt = (y: number) => { const r = shaft.r(y * u) + 0.012 * u; return new Vector3(Math.sin(a) * r, y * u, Math.cos(a) * r); };
    w.put(b.torso, w.ivory, tube([pt(-0.06), pt(0.08), pt(0.2), pt(0.31)], k(0.008 * u), 4, 6));
  }
  // the base: two fat torus mouldings sitting on the hips
  w.put(b.hip, w.ivory, turn(new Profile([[-0.12, 0], [-0.1, 0.12], [-0.06, 0.14], [-0.03, 0.12], [-0.01, 0.128], [0.02, 0.118], [0.04, 0.1]], u), 18, 2));
  // the capital: an abacus slab under the head and a scroll each side for shoulders
  w.put(b.torso, w.ivory, turn(new Profile([[0.33, 0.1], [0.35, 0.13], [0.38, 0.135], [0.4, 0.1], [0.43, 0.06], [0.46, 0.05]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.ivory, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  for (const s of sides(ctx)) {
    // the volute: a walnut spiral rolled up on each end of the capital, face to the front and back
    for (const zz of [1, -1]) {
      const pts: Vector3[] = [];
      for (let q = 0; q <= 22; q++) {
        const a = (q / 22) * Math.PI * 3.2, r = 0.075 * u * (1 - q / 30);
        pts.push(new Vector3(s.sx * (m.shoulderX * 0.62 + Math.sin(a) * r * 0.9), top - 0.06 * u + Math.cos(a) * r, zz * 0.07 * u));
      }
      w.put(b.torso, w.walnut, tube(pts, (t) => (0.016 - 0.006 * t) * u, 6));
    }
  }

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.033 * u, w.maple, w.walnut, 0.05 * u);
    const fa = w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.7), 0.01 * u, 12, 1));
    w.fist(s.ha, 0.048 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.048 * u, 0.04 * u, w.maple, w.walnut, 0.052 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.044 * u);
    // sandal straps criss-crossing up the shin
    w.put(s.kn, w.leather, coat(sh, (a) => -m.shin * (0.85 - 0.12 * Math.abs(Math.sin(a))), (a) => -m.shin * (0.8 - 0.12 * Math.abs(Math.sin(a))), 0.008 * u, 16, 2));
    w.put(s.kn, w.leather, coat(sh, (a) => -m.shin * (0.6 - 0.12 * Math.abs(Math.cos(a))), (a) => -m.shin * (0.55 - 0.12 * Math.abs(Math.cos(a))), 0.008 * u, 16, 2));
    w.clog(s.kn, 0.055 * u, 0.13 * u, 0.05 * u, w.maple, w.leather);
  }

  // head: a round knob under a wide flat sun-hat, eyes narrowed down the length of his pike
  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.1], [0.08, 0.145], [0.17, 0.15], [0.25, 0.12], [0.3, 0.0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const rx = 0.15 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1487 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.06, 0.146], [x * 0.09, 0.15]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.178], [x * 0.06, 0.172], [x * 0.1, 0.18]]), leaf(0.012 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.07], [0.0, 0.074], [0.03, 0.07]]), leaf(0.01 * hu), e, rx, 6));
  // the hat: a broad shallow disc with a low crown, team enamel on top, a walnut chin-cord
  const hat = new Profile([[0, 0.25], [0.012, 0.27], [0.03, 0.26], [0.04, 0.13], [0.09, 0.11], [0.11, 0.0]], hu);
  const hM = at(0, 0.23 * hu, -0.01 * hu, -0.12);
  w.put(b.neck, w.maple, turn(hat, 24, 2), hM);
  w.put(b.neck, w.team, coat(hat, (a) => (0.018 + 0.004 * Math.sin(a * 6)) * hu, k(0.11 * hu), 0.004 * hu, 28, 5), hM);
  w.put(b.neck, w.leather, tube([new Vector3(-0.14 * hu, 0.24 * hu, 0), new Vector3(-0.13 * hu, 0.08 * hu, 0.04 * hu), new Vector3(0, -0.02 * hu, 0.1 * hu), new Vector3(0.13 * hu, 0.08 * hu, 0.04 * hu), new Vector3(0.14 * hu, 0.24 * hu, 0)], k(0.007 * hu), 4, 16));

  // the pike: built up +Y from the butt and laid along the line the fighting stance puts through both fists (the
  // right fist's +X, dipped a little), so it is level in the fight and sloped up at ease; most of it reaches forward
  const L = 3.6 * u, back = 0.75 * u;
  const D = new Vector3(0.95, -0.3, -0.06).normalize();
  const pM = Matrix.Translation(0, -back, 0).multiply(Matrix.RotationAxis(Vector3.Cross(Vector3.Up(), D).normalize(), Math.acos(D.y)));
  const RH = b.rightHand;
  // the fat enamel butt section with a brass spike end
  const s0 = new Profile([[0, 0.042], [0.04, 0.056], [0.95, 0.052], [1.0, 0.045]], u);
  w.put(RH, w.team, turn(s0, 12, 2), pM);
  w.put(RH, w.brass, turn(new Profile([[-0.14, 0], [-0.05, 0.036], [0.02, 0.058], [0.06, 0.058]], u), 10, 1), pM);
  // three drawn-out sections, each slimmer, the middle one enamelled, a brass ferrule where each slides out of the last
  const secs = [[1.0, 1.85, 0.038, 0.035], [1.85, 2.6, 0.033, 0.03], [2.6, 3.15, 0.027, 0.024]];
  secs.forEach(([y0, y1, r0, r1], j) => {
    w.put(RH, j === 1 ? w.team : w.maple, turn(new Profile([[y0, r0], [y1, r1]], u, u), 10, 1), pM);
    w.put(RH, w.brass, turn(new Profile([[y0 - 0.035, r0 + 0.016], [y0 + 0.05, r0 + 0.016], [y0 + 0.075, r0 + 0.005]], u), 10, 1), pM);
  });
  // the point: a turned finial sharpened to a spike - a walnut bead, a brass collar, a long pewter spire
  w.put(RH, w.walnut, turn(new Profile([[3.13, 0.026], [3.16, 0.05], [3.2, 0.05], [3.23, 0.028]], u), 12, 1), pM);
  w.put(RH, w.brass, turn(new Profile([[3.22, 0.03], [3.24, 0.044], [3.28, 0.044], [3.3, 0.03]], u), 12, 1), pM);
  w.put(RH, w.pewter, turn(new Profile([[3.29, 0.03], [3.33, 0.046], [3.38, 0.036], [3.42, 0.04], [3.5, 0.022], [L / u, 0.0]], u, u), 10, 2), pM);
  // a swallow-tailed team pennant tied on below the point, so the tip of the line shows its side
  const pen: Pt[] = [[0, 0], [0.34, -0.02], [0.24, -0.08], [0.36, -0.15], [0, -0.13]];
  w.put(RH, w.team, plate(pen.map(([x, y]): Pt => [x * u, y * u]), 0.012 * u, 0.004 * u, (x) => 0.03 * u * Math.sin((x / u) * 12)), at(0.03 * u, 3.12 * u, 0, 0, Math.PI / 2, Math.PI / 2).multiply(pM));
  // a leather grip wrap where the fist holds it
  w.put(RH, w.leather, tube([D.scale(-0.08 * u), D.scale(0.08 * u)], k(0.05 * u), 10));

  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.85 }, build: sarissa };
export default design;
