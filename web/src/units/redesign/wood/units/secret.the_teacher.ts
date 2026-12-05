import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, grid, facing, thin, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, roundRect, sides } from "../shop";

// The old schoolmaster of the sword: a lean, stooped professor in an enamel academic gown and a great square
// mortarboard, spectacles on his nose and a long white moustache. He fences one-handed with a long bright practice
// foil, a deep enamel bell guard round his fist and a fat button on the tip, and turns blows aside with the thick
// textbook in his other hand: the lesson is always the same, parry and riposte.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A gown turned round only part of the way, open across the front; the opening may widen as it goes down */
function gown(f: Profile, open: (y: number) => number, inset: number, seg = 22): Geo {
  const ys = thin(f.rows(3).map((y): Pt => [y, f.r(y)]));
  const rows = ys.map(([y, r]) => {
    const a0 = open(y), a1 = Math.PI * 2 - a0;
    return Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg, q = Math.max(0, r - inset); return V(Math.sin(a) * q, y, Math.cos(a) * q); });
  });
  return facing(grid(rows, false), (x, _y, z) => (inset > 0 ? [-x, 0, -z] : [x, 0, z]));
}

// the foil in the fist: tipped up and out of the forward line so it shows from the front
const BLADE_UP = 0.25, BLADE_OUT = 0.5, BOOK_TILT = -1.1;

function teacher(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const steel: Stain = { mat: ctx.mat("metal", new Color3(0.9, 0.93, 0.98), { metallic: 0.3, roughness: 0.16, emissive: new Color3(0.2, 0.21, 0.24) }), grain: 0 };

  // ---- the body: an oak waistcoat under an open enamel gown ----
  const vest = new Profile([[-0.14, 0.1], [-0.08, 0.125], [0.05, 0.13], [0.2, 0.125], [0.3, 0.12], [0.38, 0.09], [0.43, 0.06]], u);
  w.put(b.torso, w.oak, turn(vest, 18, 3));
  // shirt front and the two white preaching bands at the throat
  w.put(b.torso, w.ivory, coat(vest, (a) => (Math.cos(a) > 0.75 ? 0.26 - 0.1 * (Math.cos(a) - 0.75) : 0.36) * u, k(0.42 * u), 0.008 * u, 30, 3));
  const bz = vest.r(0.33 * u) + 0.012 * u;
  for (const x of [-1, 1]) w.put(b.torso, w.ivory, plate([[0, 0], [0.026, 0], [0.032, -0.11], [0.0, -0.115]].map(([px, py]): Pt => [x * px * u, py * u]), 0.01 * u, 0.003 * u), at(x * 0.004 * u, 0.37 * u, bz, -0.2));
  for (const y of [0.04, 0.11, 0.18]) w.ball(b.torso, w.brass, 0.016 * u, 0, y * u, vest.r(y * u) + 0.004 * u, 6);
  // a watch chain across the waistcoat
  const chain: Vector3[] = [];
  for (let j = 0; j <= 8; j++) { const t = j / 8, a = -0.9 + t * 1.5, y = (0.08 - 0.05 * Math.sin(t * Math.PI)) * u; chain.push(V(Math.sin(a) * (vest.r(y) + 0.008 * u), y, Math.cos(a) * (vest.r(y) + 0.008 * u))); }
  w.put(b.torso, w.brass, tube(chain, k(0.007 * u), 5, 14));

  // the gown: enamel outside, walnut lining, ivory facings down the opening
  const gp = new Profile([[-0.3 * u, 0.24 * u], [-0.2 * u, 0.215 * u], [0.0, 0.18 * u], [0.18 * u, 0.165 * u], [top - 0.06 * u, m.shoulderX + 0.02 * u], [top + 0.03 * u, m.shoulderX * 0.75], [m.torso - 0.03 * u, 0.1 * u]]);
  const open = (y: number) => 0.32 + 0.5 * Math.max(0, Math.min(1, (top - y) / (top + 0.3 * u)));
  w.put(b.torso, w.team, gown(gp, open, 0));
  w.put(b.torso, w.walnut, gown(gp, open, 0.016 * u));
  const ys = thin(gp.rows(3).map((y): Pt => [y, gp.r(y)]));
  for (const sx of [-1, 1]) {
    const edge = ys.map(([y, r]) => { const a = open(y) + 0.06, q = r + 0.004 * u; return V(sx * Math.sin(a) * q, y, Math.cos(a) * q); });
    w.put(b.torso, w.ivory, tube(edge, k(0.022 * u), 6));
  }
  // the hem, picked out in ivory all round the back
  const hem: Vector3[] = [];
  for (let j = 0; j <= 20; j++) { const a0 = open(-0.3 * u), a = a0 + ((Math.PI * 2 - 2 * a0) * j) / 20, r = gp.r(-0.3 * u); hem.push(V(Math.sin(a) * r, -0.29 * u, Math.cos(a) * r)); }
  w.put(b.torso, w.ivory, tube(hem, k(0.016 * u), 6));
  // the hood of the gown folded on the back: an enamel bag with an ivory lining showing
  const hood = new Profile([[-0.24, 0], [-0.2, 0.08], [-0.08, 0.13], [0.02, 0.12], [0.06, 0.06]], u);
  const hoodM = at(0, top - 0.02 * u, -gp.r(top - 0.1 * u) - 0.03 * u, -0.25, 0, 0, 1.25, 1, 0.55);
  w.put(b.torso, w.team, turn(hood, 16, 2), hoodM);
  w.put(b.torso, w.ivory, coat(hood, k(-0.03 * u), k(0.06 * u), 0.01 * u, 16, 2), hoodM);

  w.put(b.hip, w.oak, turn(new Profile([[-0.11, 0], [-0.07, 0.1], [0.02, 0.12], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.035 * u], [-m.shoulderX * 0.7, 0.045 * u], [0, 0.045 * u], [m.shoulderX * 0.7, 0.045 * u], [m.shoulderX, 0.035 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // short enamel gown sleeves, ivory edged
    const slv = new Profile([[-0.2, 0.075], [-0.17, 0.085], [-0.06, 0.08], [0.02, 0.07], [0.06, 0]], u);
    w.put(s.sh, w.team, turn(slv, 14, 2), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.1));
    w.put(s.sh, w.ivory, coat(slv, k(-0.2 * u), k(-0.175 * u), 0.006 * u, 14, 1), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.1));
    const fa = w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.72), 0.008 * u, 12, 1));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    // oak knee breeches, ivory stockings, buckled walnut shoes
    const th = w.limb(s.hp, m.thigh, 0.05 * u, 0.042 * u, w.oak, w.walnut, 0.055 * u);
    w.put(s.hp, w.brass, coat(th, k(-m.thigh * 0.95), k(-m.thigh * 0.88), 0.008 * u, 12, 1));
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.045 * u);
    w.put(s.kn, w.ivory, coat(sh, k(-m.shin * 0.9), k(-m.shin * 0.1), 0.007 * u, 12, 3));
    const y0 = -m.shin + 0.03 * u;
    w.put(s.kn, w.oak, turn(new Profile([[-0.06, 0], [-0.045, 0.045], [0.0, 0.05], [0.08, 0.042], [0.14, 0.025], [0.17, 0]], u), 12, 2), at(0, y0, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.7));
    w.put(s.kn, w.brass, plate(roundRect(0.05 * u, 0.035 * u, 0.008 * u, 1), 0.014 * u, 0.004 * u), at(0, y0 + 0.03 * u, 0.065 * u, -0.6));
  }

  // ---- head: a long egg, spectacles, bushy white brows and a drooping white moustache ----
  const hu = u * 1.1;
  const head = new Profile([[-0.03, 0.04], [0.0, 0.08], [0.08, 0.14], [0.18, 0.152], [0.28, 0.13], [0.35, 0.05], [0.36, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.152 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // the spectacles: an ink ring round each eye, a bridge, an arm back to the ear
    const ring: Pt[] = Array.from({ length: 13 }, (_, j): Pt => { const a = (j / 12) * Math.PI * 2; return [x * 0.058 + Math.cos(a) * 0.036, 0.175 + Math.sin(a) * 0.032]; });
    w.put(b.neck, w.ink, stroke(head, F(ring), k(0.011 * hu), e * 1.4, rx, 24));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.094, 0.18], [x * 0.16, 0.185], [x * 0.24, 0.18]]), k(0.009 * hu), e * 1.4, rx, 6));
    // the eyes behind them: calm slits, a master who has seen every trick
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.04, 0.172], [x * 0.06, 0.168], [x * 0.078, 0.172]]), leaf(0.012 * hu), e, rx, 6));
    // bushy white brows sweeping up and out over the rims
    w.put(b.neck, w.ivory, stroke(head, F([[x * 0.02, 0.215], [x * 0.065, 0.232], [x * 0.115, 0.24]]), tail(0.03 * hu), e * 1.5, rx, 10));
    // the long white moustache, drooping well past the chin
    w.put(b.neck, w.ivory, stroke(head, F([[x * 0.004, 0.105], [x * 0.05, 0.1], [x * 0.085, 0.07], [x * 0.1, 0.02], [x * 0.098, -0.02]]), tail(0.036 * hu), e * 1.6, rx, 18));
    // white tufts over the ears
    w.put(b.neck, w.ivory, blob(head, x * 0.24 * hu, 0.21 * hu, 0.05 * hu, 0.045 * hu, e * 2, rx, 0.25, 3));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.125 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  // a white fringe round the back of the head under the cap
  w.put(b.neck, w.ivory, coat(head, (a) => (Math.cos(a) < -0.2 ? 0.13 + 0.02 * Math.sin(a * 9) : 0.225) * hu, k(0.235 * hu), e * 1.6, 36, 4));
  w.put(b.neck, w.rouge, blob(head, 0, 0.14 * hu, 0.016 * hu, 0.02 * hu, e * 1.8, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.018, 0.06], [0.0, 0.056], [0.02, 0.062]]), leaf(0.01 * hu), e, rx, 6));

  // the mortarboard: an enamel skullcap, a wide square board, a brass button and a tassel over the side
  const cap = new Profile([[0.22, 0.15], [0.24, 0.158], [0.3, 0.15], [0.35, 0.12], [0.385, 0.06], [0.39, 0]], hu);
  const capM = at(0, 0, -0.01 * hu, -0.1);
  w.put(b.neck, w.team, turn(cap, 22, 2), capM);
  w.put(b.neck, w.ivory, coat(cap, k(0.22 * hu), k(0.24 * hu), 0.006 * hu, 22, 1), capM);
  const boardM = at(0, 0.395 * hu, 0, Math.PI / 2, Math.PI / 4).multiply(capM);
  w.put(b.neck, w.team, plate(roundRect(0.48 * hu, 0.48 * hu, 0.02 * hu, 2), 0.03 * hu, 0.01 * hu), boardM);
  w.put(b.neck, w.ivory, plate(roundRect(0.5 * hu, 0.5 * hu, 0.02 * hu, 2), 0.012 * hu, 0.005 * hu), boardM);
  w.put(b.neck, w.brass, ballGeo(0.03 * hu, 8), at(0, 0.415 * hu, 0).multiply(capM));
  const tas = [V(0, 0.415 * hu, 0), V(0.12 * hu, 0.418 * hu, 0.03 * hu), V(0.26 * hu, 0.415 * hu, 0.06 * hu), V(0.3 * hu, 0.36 * hu, 0.07 * hu), V(0.305 * hu, 0.28 * hu, 0.07 * hu)];
  w.put(b.neck, w.brass, tube(tas, k(0.009 * hu), 5, 12), capM);
  w.put(b.neck, w.brass, turn(new Profile([[-0.07, 0.03], [-0.05, 0.035], [0, 0.016], [0.01, 0]], hu), 10, 1), at(0.305 * hu, 0.28 * hu, 0.07 * hu).multiply(capM));

  // ---- right hand: the long practice foil, bell guard and tip button ----
  const RH = lr[1].ha, sx = lr[1].sx;
  const BM = Matrix.RotationX(Math.PI / 2 + BLADE_UP).multiply(Matrix.RotationY(sx * BLADE_OUT));
  const A = (y: number) => Vector3.TransformCoordinates(V(0, y, 0), BM);
  // grip and pommel through the fist
  w.put(RH, w.walnut, tube([A(-0.1 * u), A(0.08 * u)], k(0.022 * u), 8));
  w.put(RH, w.brass, ballGeo(0.035 * u, 8), Matrix.Translation(A(-0.11 * u).x, A(-0.11 * u).y, A(-0.11 * u).z));
  // the bell: a deep enamel cup over the fist, brass rim
  const bell = new Profile([[0, 0.11], [0.03, 0.105], [0.06, 0.08], [0.08, 0.04], [0.085, 0]], u);
  const bellM = at(0, 0.03 * u, 0).multiply(BM);
  w.put(RH, w.team, turn(bell, 20, 2), bellM);
  w.put(RH, w.brass, coat(bell, k(0), k(0.012 * u), 0.008 * u, 20, 1), bellM);
  // the blade: long, straight and bright, a flat ribbon broad enough to catch the light at range, a fuller down it
  const P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  const blade = P([[-0.04, 0.1], [0.04, 0.1], [0.034, 0.5], [0.025, 0.95], [0.016, 1.28], [-0.016, 1.28], [-0.025, 0.95], [-0.034, 0.5]]);
  const flatM = Matrix.RotationY(0.6).multiply(BM);
  w.put(RH, steel, plate(blade, 0.02 * u, 0.007 * u), flatM);
  w.put(RH, w.ink, plate(P([[-0.006, 0.14], [0.006, 0.14], [0.004, 0.9], [-0.004, 0.9]]), 0.024 * u, 0.004 * u), flatM);
  // the practice button on the tip, in enamel
  const tip = A(1.3 * u);
  w.put(RH, w.team, ballGeo(0.04 * u, 10), Matrix.Translation(tip.x, tip.y, tip.z));

  // ---- left hand: the textbook he parries with, held up like a buckler ----
  const LH = lr[0].ha;
  const TM = Matrix.RotationX(BOOK_TILT).multiply(Matrix.Translation(0, 0, 0.0));
  const bw = 0.24 * u, bh = 0.3 * u, bt = 0.08 * u, bzz = 0.07 * u;
  w.put(LH, w.ivory, plate(roundRect(bw - 0.02 * u, bh - 0.02 * u, 0.01 * u, 1), bt, 0.006 * u), at(0.01 * u, 0, bzz).multiply(TM));
  for (const z of [-1, 1]) w.put(LH, w.team, plate(roundRect(bw, bh, 0.016 * u, 2), 0.016 * u, 0.006 * u), at(0, 0, bzz + z * bt * 0.55).multiply(TM));
  // a brass corner and a brass title plate on the cover
  w.put(LH, w.brass, plate(roundRect(0.1 * u, 0.05 * u, 0.01 * u, 1), 0.012 * u, 0.004 * u), at(0, 0.05 * u, bzz + bt * 0.55 + 0.01 * u).multiply(TM));
  w.put(LH, w.brass, plate(roundRect(0.1 * u, 0.05 * u, 0.01 * u, 1), 0.012 * u, 0.004 * u), at(0, 0.05 * u, bzz - bt * 0.55 - 0.01 * u).multiply(TM));
  // the spine, turned, the fist closed round it
  w.put(LH, w.walnut, tube([V(-bw / 2, -bh / 2 + 0.01 * u, bzz), V(-bw / 2, bh / 2 - 0.01 * u, bzz)], k(bt * 0.62), 10), TM);
  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.06, bulk: 0.82, armLength: 1.05 }, build: teacher };
export default design;
