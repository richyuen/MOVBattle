import { Color3, Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, ballGeo } from "../shop";

// The poacher: a sly little hedge-creeper in a team-enamel hood whose long point flops down his back, a crooked carved
// nose poking out under it, and a lumpy sack over his shoulder with a stolen rabbit peeking out, ears up, worried.
// He shoots little stubby arrows (a fistful tucked through his rope belt) off a crooked branch bow he cut from the
// hedge: knobbly, one tip still sprouting a leaf, the grip bound in team twine. Cheap: small, thin, patched.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The game's own bow node in that hand: we take its turn (so the bow aims where the game aims) but sit the grip in the fist */
function bowFrame(ctx: DesignContext, hand: TransformNode): Matrix {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "bow" && n.parent === hand);
  const q = node ? node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation) : Quaternion.FromEulerAngles(0.3, 0, 1.75);
  return Matrix.Compose(Vector3.One(), q, V(0, 0.01 * ctx.m.s, 0.03 * ctx.m.s));
}

function poacher(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const ls = sides(ctx)[0].sx;
  const burlap: Stain = { mat: ctx.mat("cloth", new Color3(0.62, 0.48, 0.3), { roughness: 0.9, emissive: new Color3(0.04, 0.03, 0.015) }), grain: 0 };
  const leafy: Stain = { mat: ctx.mat("wood", new Color3(0.3, 0.55, 0.12), { roughness: 0.4, emissive: new Color3(0.03, 0.06, 0.01) }), grain: 0 };

  // a thin peg body, a little paunch low down; an enamel smock, a rope belt with stubby arrows tucked through it
  const bod = new Profile([[-0.12, 0.1], [-0.07, 0.125], [0.03, 0.12], [0.16, 0.1], [0.28, 0.1], [0.35, 0.085], [0.4, 0.055], [0.44, 0.045]], u);
  w.put(b.torso, w.maple, turn(bod, 18, 3));
  w.put(b.torso, w.team, coat(bod, (a) => (-0.11 + 0.02 * Math.abs(Math.sin(a * 3))) * u, k(0.38 * u), 0.011 * u, 26, 8));
  // an oak patch sewn on the smock's belly
  w.put(b.torso, w.oak, blob(bod, 0.04 * u, 0.12 * u, 0.035 * u, 0.03 * u, 0.017 * u, 0.1 * u, 0.12, 3));
  w.put(b.torso, burlap, coat(bod, (a) => (-0.03 + 0.006 * Math.sin(a * 9)) * u, (a) => (0.0 + 0.006 * Math.sin(a * 9)) * u, 0.02 * u, 24, 1));
  for (const [x, rz, len] of [[0.09, -0.35, 0.3], [0.11, -0.2, 0.27], [0.13, -0.5, 0.25]]) {
    const p0 = V(-ls * x * u, -0.12 * u, 0.07 * u), dir = V(ls * Math.sin(rz), Math.cos(rz), 0.15).normalize();
    const p1 = p0.add(dir.scale(len * u));
    w.put(b.torso, w.oak, tube([p0, p1], k(0.008 * u), 5));
    // a pewter point peeping below the belt, team flights above it
    w.put(b.torso, w.pewter, tube([p0, p0.subtract(dir.scale(0.04 * u))], (t) => (0.014 - 0.012 * t) * u, 4));
    for (let f = 0; f < 2; f++) {
      const q = p1.subtract(dir.scale(0.07 * u));
      w.put(b.torso, w.team, tube([q, p1], (t) => 0.022 * u * Math.sin(Math.PI * (0.2 + 0.7 * t)), 3 + f));
    }
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.095], [0.02, 0.11], [0.05, 0.1]], u), 16, 2));
  // the capelet: an enamel collar with a jagged leaf-cut hem over his shoulders
  const cape = new Profile([[top - 0.2 * u, 0.12 * u], [top - 0.1 * u, 0.15 * u], [top - 0.02 * u, 0.17 * u], [top + 0.04 * u, 0.13 * u], [top + 0.08 * u, 0.06 * u]]);
  w.put(b.torso, w.team, coat(cape, (a) => top - (0.1 + 0.08 * Math.pow(Math.abs(Math.cos(a * 3.5)), 0.6)) * u, k(top + 0.08 * u), 0.0, 42, 4));

  // the sack over his back, lumpy, with a rope neck and the stolen rabbit poking out
  const sackM = at(0, 0, 0, -0.25, 0, -ls * 0.35).multiply(Matrix.Translation(-ls * 0.05 * u, 0.02 * u, -0.2 * u));
  const sack = new Profile([[0, 0], [0.04, 0.12], [0.13, 0.17], [0.24, 0.16], [0.31, 0.1], [0.34, 0.06], [0.36, 0.07]], u);
  w.put(b.torso, burlap, turn(sack, 18, 3), sackM);
  // a team patch stitched on the back of the sack
  w.put(b.torso, w.team, blob(sack, 0.02 * u, 0.15 * u, 0.07 * u, 0.06 * u, 0.006 * u, 0.15 * u, 0.15, 2), Matrix.RotationY(Math.PI).multiply(sackM));
  for (const [y, ry] of [[0.08, 0.6], [0.2, -0.9]]) w.put(b.torso, w.walnut, stroke(sack, [[-0.05 * u, y * u], [0, (y + 0.02) * u], [0.05 * u, y * u]], k(0.008 * u), 0.004 * u, 0.15 * u, 6), Matrix.RotationY(ry).multiply(sackM));
  w.put(b.torso, w.leather, coat(sack, k(0.3 * u), k(0.33 * u), 0.012 * u, 14, 1), sackM);
  // the rabbit: a round ivory head, two tall ears with rouge insides, tiny worried eyes
  const rab = new Profile([[0, 0.05], [0.04, 0.075], [0.09, 0.07], [0.13, 0]], u);
  const rM = at(0, 0.32 * u, 0.02 * u, 0.25).multiply(sackM);
  w.put(b.torso, w.ivory, turn(rab, 14, 2), rM);
  for (const x of [-1, 1]) {
    const ear: Pt[] = [[0, 0], [0.03, 0.04], [0.035, 0.14], [0.018, 0.2], [0, 0.21], [-0.018, 0.2], [-0.035, 0.14], [-0.03, 0.04]];
    const eM = at(x * 0.035 * u, 0.1 * u, -0.005 * u, -0.1, 0, -x * 0.25).multiply(rM);
    w.put(b.torso, w.ivory, plate(ear.map(([px, py]): Pt => [px * u, py * u]), 0.018 * u, 0.006 * u), eM);
    w.put(b.torso, w.rouge, plate(ear.map(([px, py]): Pt => [px * 0.55 * u, (py * 0.8 + 0.03) * u]), 0.006 * u, 0.002 * u), at(0, 0, 0.008 * u).multiply(eM));
    w.put(b.torso, w.ink, stroke(rab, [[x * 0.018 * u, 0.065 * u], [x * 0.03 * u, 0.072 * u]], k(0.008 * u), 0.003 * u, 0.075 * u, 4), rM);
  }
  w.put(b.torso, w.rouge, blob(rab, 0, 0.045 * u, 0.01 * u, 0.008 * u, 0.004 * u, 0.075 * u), rM);
  // the sack's rope over his far shoulder, down across his chest to the other hip
  w.put(b.torso, w.leather, tube([
    V(-ls * 0.06 * u, 0.33 * u, -0.17 * u), V(ls * 0.08 * u, top + 0.03 * u, -0.06 * u), V(ls * 0.1 * u, top + 0.02 * u, 0.07 * u),
    V(ls * 0.02 * u, 0.2 * u, bod.r(0.2 * u) + 0.014 * u), V(-ls * 0.08 * u, 0.04 * u, bod.r(0.04 * u) + 0.012 * u), V(-ls * 0.12 * u, 0.0, -0.02 * u),
  ], k(0.012 * u), 6, 24));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.046 * u);
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.55, 0.04 * u], [-0.02 * u, 0.05 * u], [0.04 * u, 0.03 * u]]), 12, 1));
    w.limb(s.el, m.foreArm, 0.034 * u, 0.03 * u, w.maple, w.walnut, 0.038 * u);
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.046 * u, 0.038 * u, w.maple, w.walnut, 0.05 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.044 * u);
    // floppy leg wraps, crossed with twine
    w.put(s.kn, burlap, coat(sh, k(-m.shin * 0.85), k(-m.shin * 0.45), 0.008 * u, 12, 3));
    w.put(s.kn, w.walnut, coat(sh, (a) => -m.shin * (0.7 + 0.08 * Math.sin(a)), (a) => -m.shin * (0.68 + 0.08 * Math.sin(a)), 0.012 * u, 12, 1));
    w.clog(s.kn, 0.055 * u, 0.14 * u, 0.06 * u, w.walnut, w.ink);
  }

  // head: a narrow egg, the hood pulled down to his brows, a long crooked nose, a sly squint and a crooked grin
  const hu = u * 1.1;
  const head = new Profile([[-0.03, 0.04], [0.0, 0.09], [0.07, 0.135], [0.16, 0.14], [0.24, 0.11], [0.29, 0]], hu);
  const H = at(0, 0, 0.01 * hu, 0.18);
  w.put(b.neck, w.maple, turn(head, 22, 3), H);
  const hood = new Profile([[-0.05, 0.11], [0.0, 0.125], [0.08, 0.165], [0.17, 0.168], [0.25, 0.135], [0.3, 0.07], [0.32, 0]], hu);
  const open = (a: number) => Math.cos(a) > 0.3;
  w.put(b.neck, w.team, coat(hood, (a) => (open(a) ? 0.175 + 0.03 * Math.cos(a) : -0.04) * hu, k(0.32 * hu), 0.0, 32, 8), H);
  // the hood's point, flopping down his back to a walnut bobble
  const tip = [V(0, 0.28, -0.04), V(0, 0.36, -0.14), V(0, 0.3, -0.26), V(0.02, 0.16, -0.31), V(0.03, 0.05, -0.29)].map((v) => Vector3.TransformCoordinates(v.scale(hu), H));
  w.put(b.neck, w.team, tube(tip, (t) => (0.085 * (1 - t) + 0.014) * hu, 10, 20));
  w.ball(b.neck, w.walnut, 0.035 * hu, tip[4].x, tip[4].y, tip[4].z, 10);
  w.put(b.neck, w.leather, coat(hood, (a) => (open(a) ? 0.172 + 0.03 * Math.cos(a) : 0.3) * hu, (a) => (open(a) ? 0.195 + 0.03 * Math.cos(a) : 0.3) * hu, 0.012 * hu, 32, 1), H);

  const rx = 0.14 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // the nose: a long crooked carrot of a nose, drooping, with a walnut wart
  const nose = new Profile([[0, 0.032], [0.05, 0.03], [0.1, 0.018], [0.13, 0]], hu);
  const nM = at(0, 0, 0, Math.PI / 2 + 0.4, 0, 0.15).multiply(Matrix.Translation(0, 0.11 * hu, 0.12 * hu)).multiply(H);
  w.put(b.neck, w.maple, turn(nose, 10, 2), nM);
  w.put(b.neck, w.walnut, ballGeo(0.012 * hu, 6), at(0.022 * hu, 0.06 * hu, 0.0).multiply(nM));
  // sly slit eyes under low brows
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.142], [x * 0.06, 0.138], [x * 0.09, 0.148]]), leaf(0.014 * hu), e, rx, 8), H);
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.155], [x * 0.06, 0.165], [x * 0.1, 0.172]]), leaf(0.014 * hu), e, rx, 8), H);
    w.put(b.neck, w.rouge, blob(head, x * 0.085 * hu, 0.09 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx), H);
  }
  // a crooked grin up one side
  w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.05, 0.055], [0, 0.05], [ls * 0.05, 0.065], [ls * 0.065, 0.08]]), leaf(0.012 * hu), e, rx, 10), H);

  // the crooked branch bow, held out in the right fist
  const bh = b.rightHand;
  const BM = bowFrame(ctx, bh);
  const L = 0.42 * u;
  const bz = (t: number) => -0.1 * u * (1 - t * t) + 0.018 * u * Math.sin(t * 5);
  const bx = (t: number) => 0.012 * u * Math.sin(t * 7);
  const pts: Vector3[] = [];
  for (let j = 0; j <= 14; j++) { const t = -1 + j / 7; pts.push(V(bx(t), t * L, bz(t))); }
  w.put(bh, w.oak, tube(pts, (t) => (0.02 + 0.012 * Math.cos((t - 0.5) * Math.PI)) * u, 8), BM);
  // knots on the branch
  for (const t of [-0.6, -0.25, 0.4, 0.75]) w.put(bh, w.walnut, ballGeo(0.018 * u, 8), at(bx(t) + 0.012 * u, t * L, bz(t) - 0.01 * u).multiply(BM));
  // team twine bound round the grip and both tips
  for (const [t0, t1, r] of [[-0.16, 0.16, 0.036], [-1, -0.84, 0.026], [0.84, 1, 0.026]]) {
    const seg: Vector3[] = [];
    for (let j = 0; j <= 4; j++) { const t = t0 + ((t1 - t0) * j) / 4; seg.push(V(bx(t), t * L, bz(t))); }
    w.put(bh, w.team, tube(seg, k(r * u), 10), BM);
  }
  // a twig with a leaf sprouting off the top tip
  const tw = [V(bx(0.85), L * 0.85, bz(0.85)), V(-0.05 * u, L * 1.02, -0.06 * u), V(-0.07 * u, L * 1.12, -0.05 * u)];
  w.put(bh, w.oak, tube(tw, k(0.008 * u), 5), BM);
  w.put(bh, leafy, plate([[0, 0], [0.04, 0.03], [0.05, 0.08], [0.02, 0.12], [0, 0.13], [-0.02, 0.12], [-0.05, 0.08], [-0.04, 0.03]].map(([px, py]): Pt => [px * 0.7 * u, py * 0.7 * u]), 0.006 * u, 0.002 * u), at(tw[2].x, tw[2].y - 0.01 * u, tw[2].z, 0, Math.PI / 2, 0.5).multiply(BM));
  // the string
  w.put(bh, w.ivory, tube([V(bx(-1), -L, bz(-1)), V(bx(1), L, bz(1))], k(0.005 * u), 4), BM);

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.9, bulk: 0.85, headSize: 1.08 }, build: poacher };
export default design;
