import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, tail, sides, ballGeo, spline } from "../shop";

// The looking-glass witch: a thin, sly hedge-witch in a long enamel skirt with a ragged hem and a tall crooked hat
// with a broad brim. In her right fist she holds up a big brass hand mirror whose glass shows her own face looking
// back (that is where her doubles step out from); in her left she trails a besom broom. She never fights much
// herself: she lifts the mirror and two copies of her come out of it.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const curve = (pts: Vector3[], steps: number) => spline(pts.map((p) => [p.x, p.y, p.z]), steps).map((p) => V(p[0], p[1], p[2]));

// how the props lie in the fists (tune by render)
const MIRROR = { rx: -0.55, ry: Math.PI / 2, rz: 0 };
const BROOM = { rx: 0.25, ry: 0 };

function witch(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const glass: Stain = { mat: ctx.mat("wood", new Color3(0.55, 0.78, 0.95), { roughness: 0.04, emissive: new Color3(0.25, 0.4, 0.55) }), grain: 0 };

  // ---- bodice: a narrow maple waist with walnut lacing, an enamel shawl round the shoulders ----
  const T = top / u;
  const cd = new Profile([[-0.08, 0.085], [0.0, 0.075], [0.1, 0.09], [T - 0.06, 0.1], [T - 0.01, 0.08], [T + 0.03, 0.045]], u);
  w.put(b.torso, w.maple, turn(cd, 18, 3));
  const rx = 0.1 * u;
  for (let j = 0; j < 4; j++) {
    const y = (0.0 + j * 0.05) * u;
    w.put(b.torso, w.walnut, stroke(cd, [[-0.025 * u, y], [0.025 * u, y + 0.035 * u]], k(0.008 * u), 0.004 * u, rx, 3));
    w.put(b.torso, w.walnut, stroke(cd, [[0.025 * u, y], [-0.025 * u, y + 0.035 * u]], k(0.008 * u), 0.004 * u, rx, 3));
  }
  // the shawl: a pointed enamel cape-let over the shoulders, ending in a point at the back and fringed in front
  w.put(b.torso, w.team, coat(cd, (a) => (T - 0.13 - 0.12 * (0.5 - 0.5 * Math.cos(a)) + 0.012 * Math.sin(a * 9)) * u, k((T + 0.01) * u), 0.012 * u, 28, 4));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.055 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.team, turn(yoke, 12, 2), at(0, top - 0.01 * u, 0, 0, 0, Math.PI / 2));

  // ---- the skirt: a long enamel bell with a ragged, zig-zag hem and a walnut sash ----
  const sk = new Profile([[-0.62, 0.27], [-0.5, 0.23], [-0.3, 0.17], [-0.1, 0.12], [0.03, 0.09], [0.07, 0.08]], u);
  w.put(b.hip, w.team, turn(sk, 24, 3));
  w.put(b.hip, w.team, coat(sk, (a) => (-0.68 + 0.05 * Math.abs(Math.sin(a * 4.5))) * u, k(-0.58 * u), 0.004 * u, 36, 2));
  w.put(b.hip, w.walnut, coat(sk, k(0.0), k(0.05 * u), 0.012 * u, 20, 1));
  // the sash knot and tails hanging at her right hip
  w.put(b.hip, w.walnut, tube([V(0.07 * u, 0.02 * u, 0.06 * u), V(0.1 * u, -0.1 * u, 0.1 * u), V(0.12 * u, -0.22 * u, 0.13 * u)], (t) => (0.022 - 0.01 * t) * u, 6, 5));
  // ivory moons and stars inlaid round the skirt
  const rs = 0.2 * u;
  for (let j = 0; j < 6; j++) {
    const x = (j / 6) * 2 * Math.PI * rs, y = (-0.42 + 0.08 * (j % 2)) * u;
    if (j % 2 === 0) w.put(b.hip, w.ivory, stroke(sk, [[x - 0.03 * u, y + 0.04 * u], [x - 0.045 * u, y], [x - 0.03 * u, y - 0.04 * u]], leaf(0.024 * u), 0.004 * u, rs, 6));
    else w.put(b.hip, w.ivory, blob(sk, x, y, 0.026 * u, 0.026 * u, 0.004 * u, rs, 0.45, j));
  }

  // ---- limbs: long thin maple, walnut joints; striped stockings and pointed walnut boots ----
  for (const s of lr) {
    const ua = w.limb(s.sh, m.upperArm, 0.034 * u, 0.028 * u, w.maple, w.walnut, 0.042 * u);
    // a bell sleeve in enamel on the upper arm, flaring at the elbow
    w.put(s.sh, w.team, coat(ua, k(-m.upperArm * 0.95), k(-0.02 * u), 0.014 * u, 14, 3));
    const fa = w.limb(s.el, m.foreArm, 0.028 * u, 0.025 * u, w.maple, w.walnut, 0.032 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.25), k(-0.02 * u), 0.01 * u, 12, 1));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    // a wrist peg running back up into the forearm, so the fist never parts from it
    w.put(s.ha, w.maple, tube([V(0, -0.01 * u, 0), V(0, 0.07 * u, 0)], k(0.022 * u), 6));
    w.limb(s.hp, m.thigh, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.046 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.032 * u, 0.026 * u, w.maple, w.walnut, 0.036 * u);
    for (const t of [0.3, 0.5, 0.7]) w.put(s.kn, w.ink, coat(sh, k(-m.shin * t), k(-m.shin * t + 0.03 * u), 0.004 * u, 12, 1));
    // pointed boots, the toe curling up
    const y0 = -m.shin + 0.04 * u;
    w.put(s.kn, w.walnut, turn(new Profile([[-0.05, 0], [-0.04, 0.04], [0.02, 0.042], [0.1, 0.026], [0.16, 0.012]], u), 12, 2), at(0, y0, 0, Math.PI / 2, 0, 0, 1, 1, 0.8));
    w.put(s.kn, w.walnut, tube([V(0, y0, 0.15 * u), V(0, y0 + 0.02 * u, 0.2 * u), V(0, y0 + 0.06 * u, 0.2 * u)], (t) => (0.012 - 0.008 * t) * u, 5, 4));
  }

  // ---- the hand mirror, raised in the right fist: brass oval frame, a pale glass showing her own face ----
  const RH = lr[1].ha;
  // the casting pose holds the forearm out level, so the fist's +Z is up: the handle stands along it, the glass faces front
  const MS = Matrix.RotationY(MIRROR.ry).multiply(at(0, 0, 0, MIRROR.rx, 0, MIRROR.rz)).multiply(held(0, 0, 0));
  const hdl = new Profile([[-0.08, 0.02], [-0.06, 0.03], [0.0, 0.022], [0.12, 0.024], [0.16, 0.034], [0.19, 0.02]], u);
  w.put(RH, w.walnut, turn(hdl, 10, 2), MS);
  w.put(RH, w.brass, coat(hdl, k(0.13 * u), k(0.17 * u), 0.008 * u, 10, 1), MS);
  const MZ = 1.4, mw = 0.15 * u, mh = 0.19 * u, my = 0.18 * u + mh * MZ;
  const oval: Pt[] = Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return [Math.cos(a) * mw, Math.sin(a) * mh]; });
  const PM = at(0, my, 0, 0, 0, 0, MZ).multiply(MS);
  w.put(RH, glass, plate(oval, 0.03 * u, 0.01 * u), PM);
  w.put(RH, w.walnut, plate(oval.map(([x, y]): Pt => [x * 1.02, y * 1.02]), 0.02 * u, 0.006 * u), at(0, 0, -0.012 * u).multiply(PM));
  const ring = oval.concat([oval[0]]).map(([x, y]) => V(x * 1.06, y * 1.06, 0));
  w.put(RH, w.brass, tube(ring, k(0.022 * u), 6), PM);
  // a scroll finial on top and a brass bead at each side
  w.put(RH, w.brass, ballGeo(0.035 * u, 8), at(0, mh * 1.06 + 0.035 * u, 0).multiply(PM));
  for (const x of [-1, 1]) w.put(RH, w.brass, ballGeo(0.022 * u, 6), at(x * mw * 1.06, 0, 0).multiply(PM));
  // her reflection: a little maple face with the same hat, inlaid on the glass (both faces of it)
  for (const zf of [1, -1]) {
    const FZ = at(0, 0, zf * 0.017 * u, 0, zf > 0 ? 0 : Math.PI, 0).multiply(PM);
    w.put(RH, w.maple, plate(Array.from({ length: 14 }, (_, j): Pt => { const a = (j / 14) * Math.PI * 2; return [Math.cos(a) * 0.065 * u, -0.03 * u + Math.sin(a) * 0.075 * u]; }), 0.006 * u, 0.002 * u), FZ);
    w.put(RH, w.team, plate([[-0.11 * u, 0.03 * u], [0.11 * u, 0.03 * u], [0.06 * u, 0.06 * u], [0.02 * u, 0.15 * u], [0.04 * u, 0.17 * u], [-0.03 * u, 0.13 * u], [-0.06 * u, 0.06 * u]], 0.008 * u, 0.002 * u), FZ);
    for (const x of [-1, 1]) w.put(RH, w.ink, tube([V(x * 0.042 * u, -0.01 * u, 0.005 * u), V(x * 0.015 * u, -0.005 * u, 0.005 * u)], k(0.007 * u), 4), FZ);
    w.put(RH, w.rouge, tube([V(-0.02 * u, -0.07 * u, 0.005 * u), V(0, -0.075 * u, 0.005 * u), V(0.025 * u, -0.065 * u, 0.005 * u)], k(0.007 * u), 4, 4), FZ);
  }

  // ---- the besom broom in the left fist, bristles down beside her ----
  const LH = lr[0].ha;
  const BS = held(0, 0, 0).multiply(Matrix.RotationX(BROOM.rx)).multiply(Matrix.RotationY(BROOM.ry));
  const st = new Profile([[-0.55, 0.018], [-0.3, 0.02], [0.0, 0.022], [0.3, 0.02], [0.6, 0.017]], u);
  w.put(LH, w.oak, turn(st, 8, 2), at(0, 0, 0, Math.PI).multiply(BS));
  // bristle bundle, tied with a brass band, at the low end (+Y of the staff here is up the stick past the thumb)
  const bri = new Profile([[0, 0.03], [0.04, 0.04], [0.14, 0.075], [0.24, 0.09], [0.27, 0.0]], u);
  const BM = at(0, -0.5 * u, 0, Math.PI).multiply(BS);
  w.put(LH, w.maple, turn(bri, 12, 3), at(0, 0, 0).multiply(BM));
  w.put(LH, w.brass, coat(bri, k(0.03 * u), k(0.06 * u), 0.008 * u, 12, 1), BM);
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2, r = 0.085 * u;
    w.put(LH, w.oak, tube([V(Math.sin(a) * r * 0.6, 0.12 * u, Math.cos(a) * r * 0.6), V(Math.sin(a) * r * 1.1, 0.3 * u, Math.cos(a) * r * 1.1)], (t) => (0.012 - 0.008 * t) * u, 4), BM);
  }

  // ---- head: a long sly face, closed lashes, a long nose, a smirk; black hair down her back; the crooked hat ----
  const hu = u * 1.08;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.08], [0.06, 0.12], [0.16, 0.13], [0.25, 0.12], [0.3, 0.06], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const hx = 0.13 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // heavy-lidded sideways glance: a curved lid line with lashes, and a high arched brow
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.15], [x * 0.05, 0.142], [x * 0.08, 0.15]]), leaf(0.016 * hu), e, hx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.07, 0.15], [x * 0.09, 0.16]]), leaf(0.007 * hu), e, hx, 3));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.015, 0.18], [x * 0.05, 0.2], [x * 0.085, 0.185]]), tail(0.012 * hu), e, hx, 6));
    w.put(b.neck, w.rouge, blob(head, x * 0.075 * hu, 0.105 * hu, 0.02 * hu, 0.014 * hu, e * 0.7, hx));
  }
  // a long pointed nose leaning down, a crooked smirk
  w.put(b.neck, w.maple, turn(new Profile([[0, 0.026], [0.05, 0.018], [0.1, 0]], hu), 8, 2), at(0, 0.13 * hu, 0.11 * hu, 1.75));
  w.put(b.neck, w.rouge, stroke(head, F([[-0.035, 0.07], [0.0, 0.06], [0.04, 0.075]]), leaf(0.012 * hu), e, hx, 6));
  // ink-black hair: a fringe across the brow and long locks down her back
  w.put(b.neck, w.ink, coat(head, (a) => (Math.cos(a) > 0.4 ? 0.22 + 0.01 * Math.sin(a * 11) : 0.04) * hu, k(0.31 * hu), e * 1.3, 32, 5));
  for (const x of [-0.7, -0.25, 0.25, 0.7]) {
    const sx0 = Math.sin(Math.PI + x) * 0.12 * hu, sz0 = Math.cos(Math.PI + x) * 0.12 * hu;
    w.put(b.neck, w.ink, tube(curve([V(sx0, 0.15 * hu, sz0), V(sx0 * 1.2, -0.05 * hu, sz0 * 1.3), V(sx0 * 1.1, -0.2 * hu, sz0 * 1.4)], 6), (t) => (0.035 - 0.02 * t) * hu, 6));
  }
  // the hat: a wide floppy brim and a tall cone that kinks backward at the top, a brass buckle band
  const hy = 0.24 * hu;
  const brim = new Profile([[0, 0.31], [0.012, 0.3], [0.02, 0.2], [0.03, 0.15], [0.035, 0.0]], hu);
  w.put(b.neck, w.team, turn(brim, 28, 2), at(0, hy, -0.01 * hu, -0.12));
  const cone: Vector3[] = curve([V(0, hy, -0.01 * hu), V(0, hy + 0.22 * hu, -0.04 * hu), V(0, hy + 0.42 * hu, -0.08 * hu), V(0, hy + 0.55 * hu, -0.2 * hu), V(0, hy + 0.52 * hu, -0.32 * hu)], 12);
  w.put(b.neck, w.team, tube(cone, (t) => (0.15 * (1 - t) ** 1.15 + 0.008) * hu, 14));
  w.put(b.neck, w.brass, ballGeo(0.028 * hu, 8), at(cone[cone.length - 1].x, cone[cone.length - 1].y, cone[cone.length - 1].z));
  w.put(b.neck, w.walnut, tube(curve([V(0, hy + 0.04 * hu, -0.01 * hu), V(0, hy + 0.08 * hu, -0.015 * hu)], 2), k(0.15 * hu), 18));
  w.put(b.neck, w.brass, plate([[-0.04, -0.035], [0.04, -0.035], [0.04, 0.035], [-0.04, 0.035]].map(([x, y]): Pt => [x * hu, y * hu]), 0.015 * hu, 0.006 * hu), at(0, hy + 0.06 * hu, 0.14 * hu, -0.05));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.94, bulk: 0.72, headSize: 1.22, legLength: 1.05 }, build: witch };
export default design;
