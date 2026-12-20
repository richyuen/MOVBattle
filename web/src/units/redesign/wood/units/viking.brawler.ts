import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The brawler: a mead-hall cooper's barrel on legs. His body is a stout ale cask, staves dipped in team enamel and
// bound with brass hoops; his round shield is the cask's own lid, planked and hooped, with its bung still in it; on
// his head a pewter tankard frothing over, and in his fist a short, blocky cooper's hatchet.

function brawler(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // the cask: a fat bulge from hip to shoulder
  const cask = new Profile([[-0.16 * u, 0.17 * u], [-0.1 * u, 0.2 * u], [0.04 * u, 0.235 * u], [top * 0.5, 0.25 * u], [top - 0.06 * u, 0.23 * u], [top + 0.02 * u, 0.2 * u], [top + 0.05 * u, 0.15 * u], [top + 0.07 * u, 0.06 * u]]);
  w.put(b.torso, w.maple, turn(cask, 22, 3));
  // enamel dipped over the staves between the end hoops, edges a little wavy
  w.put(b.torso, w.team, coat(cask, (a) => (-0.09 + 0.008 * Math.sin(a * 5)) * u, (a) => top - (0.02 + 0.008 * Math.sin(a * 4 + 1)) * u, 0.006 * u, 36, 8));
  // stave joints inked down the barrel
  const rxC = 0.24 * u;
  for (let j = 0; j < 10; j++) {
    const x = ((j + 0.5) / 10) * Math.PI * 2 * rxC;
    w.put(b.torso, w.ink, stroke(cask, [[x, -0.08 * u], [x, top * 0.5], [x, top - 0.03 * u]], k(0.009 * u), 0.009 * u, rxC, 3));
  }
  // brass hoops: one near each end, one round the belly
  for (const [y0, y1] of [[-0.14, -0.1], [0.12, 0.165], [top / u - 0.06, top / u - 0.02]]) {
    w.put(b.torso, w.brass, coat(cask, k(y0 * u), k(y1 * u), 0.013 * u, 28, 2));
  }
  // a little brass tap on the belly
  const tapY = 0.03 * u, tapZ = cask.r(tapY);
  w.put(b.torso, w.brass, tube([new Vector3(0, tapY, tapZ - 0.01 * u), new Vector3(0, tapY, tapZ + 0.05 * u), new Vector3(0, tapY - 0.04 * u, tapZ + 0.07 * u)], k(0.016 * u), 8, 6));
  w.ball(b.torso, w.walnut, 0.022 * u, 0, tapY + 0.018 * u, tapZ + 0.04 * u, 8);
  // shoulder yoke so the arms sit on the cask
  const yoke = new Profile([[-m.shoulderX, 0.065 * u], [-m.shoulderX * 0.7, 0.08 * u], [0, 0.075 * u], [m.shoulderX * 0.7, 0.08 * u], [m.shoulderX, 0.065 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // short walnut breeches
  w.put(b.hip, w.walnut, turn(new Profile([[-0.17, 0.15], [-0.13, 0.18], [-0.04, 0.18], [0.04, 0.15], [0.07, 0.1]], u), 20, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.08 * u, 0.064 * u, w.maple, w.walnut, 0.09 * u);
    const fa = w.limb(s.el, m.foreArm, 0.07 * u, 0.06 * u, w.maple, w.walnut, 0.072 * u);
    // leather bracers with a brass band
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.82), k(-m.foreArm * 0.45), 0.012 * u, 14, 3));
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.66), k(-m.foreArm * 0.6), 0.02 * u, 14, 1));
    w.fist(s.ha, 0.082 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.085 * u, 0.07 * u, w.oak, w.walnut, 0.09 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.068 * u, 0.06 * u, w.maple, w.walnut, 0.07 * u);
    // criss-cross leg wraps
    for (let j = 0; j < 3; j++) w.put(s.kn, w.leather, coat(sh, (a) => -m.shin * (0.78 - j * 0.13) + 0.012 * u * Math.sin(a), (a) => -m.shin * (0.73 - j * 0.13) + 0.012 * u * Math.sin(a), 0.008 * u, 12, 1));
    w.clog(s.kn, 0.1 * u, 0.16 * u, 0.085 * u, w.walnut, w.leather);
  }

  // head: a round, ruddy bead with a great drooping walnut moustache
  const hu = u * 1.05;
  const head = new Profile([[-0.03, 0.06], [0.0, 0.12], [0.06, 0.17], [0.14, 0.17], [0.2, 0.15], [0.25, 0.11], [0.27, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.17], [x * 0.06, 0.162], [x * 0.11, 0.17]]), leaf(0.03 * hu), e, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.145 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.035, 0.145], [x * 0.085, 0.145]]), leaf(0.016 * hu), e, rx, 6)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
    // the moustache: two thick walnut ropes curling down past the chin
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.005, 0.1], [x * 0.06, 0.095], [x * 0.1, 0.06], [x * 0.1, 0.0]]), tail(0.06 * hu), e * 1.8, rx, 14));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.12 * hu, 0.026 * hu, 0.024 * hu, e * 1.8, rx));

  // the tankard helm: a pewter mug jammed down on his crown, brass bands, a handle, foam spilling over
  const mug = new Profile([[0.17, 0.165], [0.19, 0.175], [0.36, 0.165], [0.38, 0.17]], hu);
  w.put(b.neck, w.pewter, turn(mug, 22, 1));
  w.put(b.neck, w.team, coat(mug, k(0.235 * hu), k(0.3 * hu), 0.006 * hu, 22, 2));
  for (const y of [0.2, 0.34]) w.put(b.neck, w.brass, coat(mug, k(y * hu), k((y + 0.02) * hu), 0.01 * hu, 22, 1));
  w.put(b.neck, w.pewter, tube([new Vector3(-0.17 * hu, 0.33 * hu, 0), new Vector3(-0.25 * hu, 0.33 * hu, 0), new Vector3(-0.27 * hu, 0.26 * hu, 0), new Vector3(-0.24 * hu, 0.2 * hu, 0), new Vector3(-0.17 * hu, 0.2 * hu, 0)], k(0.022 * hu), 8, 10));
  // the froth: a heap of ivory balls, one running down the side
  const froth: [number, number, number, number][] = [[0, 0.4, 0, 0.11], [0.08, 0.39, 0.05, 0.08], [-0.07, 0.39, 0.06, 0.08], [0.06, 0.39, -0.07, 0.08], [-0.07, 0.4, -0.06, 0.07], [0.03, 0.46, 0, 0.07], [0.15, 0.34, 0.08, 0.05], [0.16, 0.29, 0.09, 0.035]];
  for (const [x, y, z, r] of froth) w.ball(b.neck, w.ivory, r * hu, x * hu, y * hu, z * hu, 9);

  // the shield: the cask's own lid, five planks laid side by side (enamel and bare maple by turns), a brass hoop
  // round the rim, a walnut cleat nailed across and the bung still in it
  const R = 0.3 * u, FY = 0.05 * u;
  const lid = new Profile([[-0.03 * u, 0], [-0.025 * u, R * 0.5], [0, R * 0.92], [0.02 * u, R], [0.04 * u, R * 0.98], [FY, R * 0.92], [FY + 0.002 * u, 0]]);
  const lx = lr[0].sx;
  const SM = at(0, 0, 0, Math.PI - 0.15).multiply(Matrix.Translation(-lx * 0.03 * u, -m.foreArm - 0.07 * u, 0.02 * u));
  w.put(b.leftElbow, w.maple, turn(lid, 24, 2), SM);
  // the planks: strips clipped to the lid's circle, laid flat on its face
  const RP = R * 0.9, PW = (2 * RP) / 5;
  const strip = (x0: number, x1: number): Pt[] => {
    const out: Pt[] = [];
    for (let q = 0; q <= 4; q++) { const x = x1 - (q / 4) * (x1 - x0); out.push([x, Math.sqrt(Math.max(0, RP * RP - x * x))]); }
    for (let q = 0; q <= 4; q++) { const x = x0 + (q / 4) * (x1 - x0); out.push([x, -Math.sqrt(Math.max(0, RP * RP - x * x))]); }
    return out;
  };
  for (let j = 0; j < 5; j++) {
    const x0 = -RP + j * PW + 0.006 * u, x1 = -RP + (j + 1) * PW - 0.006 * u;
    w.put(b.leftElbow, j % 2 === 0 ? w.team : w.maple, plate(strip(x0, x1), 0.016 * u, 0.005 * u), at(0, FY + 0.008 * u, 0, Math.PI / 2).multiply(SM));
  }
  // the brass hoop round the rim
  w.put(b.leftElbow, w.brass, coat(lid, k(0.0), k(0.045 * u), 0.012 * u, 24, 2), SM);
  // a walnut cleat across the planks, two brass nails at each end
  w.put(b.leftElbow, w.walnut, plate([[-R * 0.72, -0.035 * u], [R * 0.72, -0.035 * u], [R * 0.72, 0.035 * u], [-R * 0.72, 0.035 * u]], 0.03 * u, 0.01 * u), at(0, FY + 0.025 * u, -0.1 * u, Math.PI / 2).multiply(SM));
  for (const x of [-0.17, 0.17]) w.put(b.leftElbow, w.brass, ballGeo(0.022 * u, 6), at(x * u, FY + 0.04 * u, -0.1 * u).multiply(SM));
  // the bung, off-centre on an enamel plank
  w.put(b.leftElbow, w.brass, turn(new Profile([[0, 0.045], [0.02, 0.045], [0.035, 0.035], [0.04, 0]], u), 12, 1), at(0, FY + 0.012 * u, 0.13 * u).multiply(SM));

  // the hatchet: a short stout oak haft, a squared brass wedge of a blade with an enamel cheek
  const haft = new Profile([[-0.14, 0], [-0.13, 0.04], [-0.11, 0.045], [-0.09, 0.034], [0.32, 0.04], [0.42, 0.045], [0.44, 0.03]], u);
  const AM = Matrix.RotationY(lr[1].sx > 0 ? 0 : Math.PI).multiply(held(0, 0)).multiply(Matrix.RotationX(-1.1));
  w.put(b.rightHand, w.oak, turn(haft, 10, 2), AM);
  w.put(b.rightHand, w.leather, coat(haft, k(-0.09 * u), k(0.08 * u), 0.008 * u, 10, 3), AM);
  w.put(b.rightHand, w.walnut, turn(new Profile([[0.3, 0.055], [0.32, 0.065], [0.44, 0.065], [0.46, 0.05]], u), 12, 1), AM);
  const blade: Pt[] = [[0.0, -0.05], [0.12, -0.07], [0.2, -0.1], [0.215, -0.04], [0.22, 0.04], [0.215, 0.1], [0.2, 0.12], [0.12, 0.075], [0.0, 0.055]].map(([x, y]): Pt => [x * 1.3 * u, y * 1.3 * u]);
  const bM = at(0.04 * u, 0.38 * u, 0).multiply(AM);
  w.put(b.rightHand, w.brass, plate(blade, 0.045 * u, 0.015 * u), bM);
  for (const z of [1, -1]) w.put(b.rightHand, w.team, plate(blade.map(([x, y]): Pt => [x * 0.55 + 0.01 * u, y * 0.55]), 0.012 * u, 0.004 * u), at(0, 0, z * 0.022 * u).multiply(bM));
  // a short brass hammer-poll on the back
  w.put(b.rightHand, w.brass, turn(new Profile([[0, 0.04], [0.06, 0.042], [0.08, 0.035], [0.085, 0]], u), 10, 1), at(-0.04 * u, 0.38 * u, 0, 0, 0, Math.PI / 2).multiply(AM));
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.25, legLength: 0.85 }, build: brawler };
export default design;
