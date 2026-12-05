import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, roundRect, sides } from "../shop";

// The jack-in-the-box: a prankster who has sprung out of his own toy box and taken it with him. The enamel box rides
// round his hips, its lid flung open behind and its brass crank sticking out the side; out of it boings a coiled spring
// for a body, and on top a grinning, winking head under a propeller beanie. He bounces about out of reach and darts
// in with a broad little dagger in each fist.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// how the daggers sit in the fists: tipped up and out so the blade flats face the front
const DAG_UP = 0.35, DAG_OUT = 0.35;

function jack(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const steel: Stain = { mat: ctx.mat("metal", new Color3(0.9, 0.93, 0.98), { metallic: 0.3, roughness: 0.16, emissive: new Color3(0.2, 0.21, 0.24) }), grain: 0 };

  // ---- the box round the hips ----
  const bw = 0.44 * u, bh = 0.26 * u, bd = 0.36 * u, by = -0.02 * u;
  w.put(b.hip, w.team, plate(roundRect(bw, bh, 0.03 * u, 2), bd, 0.02 * u), at(0, by, 0));
  // ivory edge battens down each corner and round the rim
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) w.put(b.hip, w.ivory, tube([V(x * bw * 0.5, by - bh * 0.5, z * bd * 0.5), V(x * bw * 0.5, by + bh * 0.5, z * bd * 0.5)], k(0.018 * u), 6));
  const rim = [V(-bw / 2, 0, -bd / 2), V(bw / 2, 0, -bd / 2), V(bw / 2, 0, bd / 2), V(-bw / 2, 0, bd / 2), V(-bw / 2, 0, -bd / 2)];
  for (const y of [by + bh / 2, by - bh / 2]) w.put(b.hip, w.ivory, tube(rim.map((p) => V(p.x, y, p.z)), k(0.016 * u), 6));
  // painted on the faces: an ivory star front and back, a diamond on each side
  const star = (r0: number, r1: number): Pt[] => Array.from({ length: 10 }, (_, j): Pt => { const a = (j / 10) * Math.PI * 2 + Math.PI / 2, r = j % 2 ? r1 : r0; return [Math.cos(a) * r, Math.sin(a) * r]; });
  for (const z of [1, -1]) w.put(b.hip, w.ivory, plate(star(0.085 * u, 0.036 * u), 0.012 * u, 0.004 * u), at(0, by, z * (bd / 2 + 0.004 * u)));
  for (const x of [1, -1]) w.put(b.hip, w.ivory, plate([[0.06, 0], [0, 0.075], [-0.06, 0], [0, -0.075]].map(([px, py]): Pt => [px * u, py * u]), 0.012 * u, 0.004 * u), at(x * (bw / 2 + 0.004 * u), by, 0, 0, Math.PI / 2));
  // the lid, flung open behind on its hinge
  const lidM = at(0, by + bh / 2 + 0.13 * u, -bd / 2 - 0.05 * u, -0.35);
  w.put(b.hip, w.team, plate(roundRect(bw + 0.02 * u, 0.3 * u, 0.03 * u, 2), 0.03 * u, 0.01 * u), lidM);
  w.put(b.hip, w.ivory, plate(star(0.07 * u, 0.03 * u), 0.04 * u, 0.006 * u), lidM);
  w.put(b.hip, w.brass, tube([V(-bw / 2, by + bh / 2, -bd / 2 - 0.01 * u), V(bw / 2, by + bh / 2, -bd / 2 - 0.01 * u)], k(0.018 * u), 8));
  // the crank out of the right side: brass shaft, arm and an ivory knob
  const cx = lr[1].sx * (bw / 2);
  w.put(b.hip, w.brass, tube([V(cx, by, 0), V(cx + lr[1].sx * 0.08 * u, by, 0)], k(0.016 * u), 8));
  w.put(b.hip, w.brass, tube([V(cx + lr[1].sx * 0.08 * u, by, 0), V(cx + lr[1].sx * 0.08 * u, by - 0.1 * u, -0.02 * u)], k(0.014 * u), 6));
  w.put(b.hip, w.ivory, turn(new Profile([[0, 0.022], [0.03, 0.026], [0.07, 0.02], [0.075, 0]], u), 10, 2), at(cx + lr[1].sx * 0.08 * u, by - 0.1 * u, -0.02 * u, 0, 0, -lr[1].sx * Math.PI / 2));

  // ---- the spring body ----
  const z0 = by + bh / 2 - 0.12 * u; // spring bottom in torso space starts just inside the box
  w.put(b.torso, w.walnut, turn(new Profile([[-0.12, 0.04], [top / u - 0.02, 0.04], [top / u + 0.04, 0.06]], u), 10, 1));
  const coil: Vector3[] = [];
  const turns = 3.25, n = 60, y0 = -0.08 * u, y1 = top - 0.03 * u;
  for (let j = 0; j <= n; j++) {
    const t = j / n, a = t * turns * Math.PI * 2, r = (0.15 - 0.025 * Math.sin(t * Math.PI)) * u;
    coil.push(V(Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r));
  }
  w.put(b.torso, w.team, tube(coil, k(0.04 * u), 8));
  // spokes from the coil's ends to the dowel
  for (const p of [coil[0], coil[coil.length - 1]]) w.put(b.torso, w.team, tube([V(0, p.y, 0), p], k(0.026 * u), 6));
  void z0;
  // a turned ivory collar plate on top of the spring, a fat enamel bow tie with ivory polka dots
  w.put(b.torso, w.ivory, turn(new Profile([[top - 0.02 * u, 0.15 * u], [top + 0.01 * u, 0.17 * u], [top + 0.035 * u, 0.14 * u], [m.torso, 0.06 * u]]), 22, 2));
  const tz = 0.16 * u, ty = top + 0.04 * u;
  for (const x of [-1, 1]) {
    const lobe: Pt[] = [[0, -0.02], [0.1, -0.06], [0.12, 0], [0.1, 0.06], [0, 0.02]].map(([px, py]): Pt => [x * px * u, py * u]);
    w.put(b.torso, w.team, plate(lobe, 0.04 * u, 0.012 * u), at(0, ty, tz, 0.3));
    w.ball(b.torso, w.ivory, 0.016 * u, x * 0.075 * u, ty + 0.012 * u, tz + 0.025 * u, 6);
  }
  w.ball(b.torso, w.team, 0.03 * u, 0, ty, tz + 0.01 * u, 8);

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.052 * u);
    const fa = w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.042 * u);
    // ivory frilled cuffs
    w.put(s.el, w.ivory, turn(new Profile([[-m.foreArm * 0.92, 0.06 * u], [-m.foreArm * 0.86, 0.064 * u], [-m.foreArm * 0.78, 0.04 * u]]), 12, 1));
    void fa;
    w.fist(s.ha, 0.052 * u, s.sx, w.maple);
    // springy legs: maple with team rings, curly-toed slippers
    w.limb(s.hp, m.thigh, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.055 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.046 * u);
    for (let j = 0; j < 3; j++) w.put(s.kn, w.team, coat(sh, k(-m.shin * (0.82 - j * 0.24)), k(-m.shin * (0.74 - j * 0.24)), 0.008 * u, 12, 1));
    const y0f = -m.shin + 0.03 * u;
    w.put(s.kn, w.walnut, turn(new Profile([[-0.06, 0], [-0.045, 0.045], [0.0, 0.05], [0.08, 0.035], [0.15, 0.018], [0.18, 0]], u), 12, 2), at(0, y0f, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.7));
    w.put(s.kn, w.walnut, tube([V(0, y0f, 0.17 * u), V(0, y0f + 0.06 * u, 0.22 * u), V(0, y0f + 0.1 * u, 0.18 * u)], (t) => (0.016 - t * 0.008) * u, 6, 8));
    w.ball(s.kn, w.brass, 0.022 * u, 0, y0f + 0.1 * u, 0.175 * u, 8);
  }

  // ---- head: a big round bead with a wide sly grin, one eye winking ----
  const hu = u * 1.18;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.165], [0.15, 0.18], [0.24, 0.16], [0.3, 0.1], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  const ws = lr[0].sx;
  // the winking eye: a closed lash arc; the other a narrow slit under a high brow
  w.put(b.neck, w.ink, stroke(head, F([[ws * 0.03, 0.16], [ws * 0.065, 0.148], [ws * 0.1, 0.16]]), leaf(0.022 * hu), e, rx, 10));
  for (const t of [0.2, 0.5, 0.8]) w.put(b.neck, w.ink, stroke(head, F([[ws * (0.035 + t * 0.06), 0.152], [ws * (0.03 + t * 0.07), 0.135]]), k(0.007 * hu), e, rx, 3));
  w.put(b.neck, w.ink, stroke(head, F([[-ws * 0.035, 0.165], [-ws * 0.065, 0.17], [-ws * 0.095, 0.165]]), leaf(0.02 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[-ws * 0.025, 0.2], [-ws * 0.065, 0.225], [-ws * 0.105, 0.215]]), leaf(0.018 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[ws * 0.025, 0.19], [ws * 0.065, 0.185], [ws * 0.105, 0.19]]), leaf(0.016 * hu), e, rx, 8));
  // a wide lopsided grin up to one cheek, a tongue poking out
  w.put(b.neck, w.ink, stroke(head, F([[-0.1, 0.09], [-0.05, 0.06], [0.03, 0.06], [0.1, 0.08], [0.13, 0.11]]), leaf(0.022 * hu), e, rx, 16));
  w.put(b.neck, w.rouge, blob(head, 0.03 * hu, 0.052 * hu, 0.022 * hu, 0.018 * hu, e * 1.6, rx));
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.12 * hu, 0.115 * hu, 0.028 * hu, 0.022 * hu, e * 0.7, rx));
  // a round red nose
  w.put(b.neck, w.rouge, ballGeo(0.035 * hu, 10), at(0, 0.115 * hu, head.r(0.115 * hu) + 0.015 * hu));
  // ears
  for (const x of [-1, 1]) w.put(b.neck, w.maple, ballGeo(0.045 * hu, 8), at(x * 0.175 * hu, 0.15 * hu, -0.01 * hu, 0, 0, 0, 0.5, 1, 0.8));

  // the propeller beanie: enamel cap with ivory gores, a brim peg, a brass stem and a two-bladed maple propeller
  const cap = new Profile([[0.2, 0.17], [0.21, 0.175], [0.26, 0.16], [0.31, 0.12], [0.34, 0.06], [0.345, 0]], hu);
  const capM = at(0, 0, -0.01 * hu, -0.12);
  w.put(b.neck, w.team, turn(cap, 24, 2), capM);
  for (let j = 0; j < 4; j++) {
    const xa = ((j + 0.5) / 4) * Math.PI * 2 * 0.15 * hu;
    w.put(b.neck, w.ivory, stroke(cap, [[xa, 0.21 * hu], [xa, 0.28 * hu], [xa, 0.335 * hu]], tail(0.05 * hu), 0.006 * hu, 0.15 * hu, 6), capM);
  }
  w.put(b.neck, w.ivory, coat(cap, k(0.2 * hu), k(0.22 * hu), 0.006 * hu, 24, 1), capM);
  w.put(b.neck, w.brass, tube([V(0, 0.34 * hu, 0), V(0, 0.44 * hu, 0)], k(0.014 * hu), 6), capM);
  w.put(b.neck, w.brass, ballGeo(0.026 * hu, 8), at(0, 0.445 * hu, 0).multiply(capM));
  const blade: Pt[] = [[0.0, -0.035], [0.12, -0.07], [0.28, -0.065], [0.33, 0.0], [0.28, 0.055], [0.12, 0.055], [0.0, 0.035]].map(([x, y]): Pt => [x * hu, y * hu]);
  for (const sgn of [1, -1]) w.put(b.neck, w.ivory, plate(blade, 0.018 * hu, 0.006 * hu), at(0, 0.445 * hu, 0, Math.PI / 2 + sgn * 0.35, sgn > 0 ? 0.3 : 0.3 + Math.PI).multiply(capM));

  // ---- the daggers: one in each fist, a broad leaf of bright steel over an enamel grip ----
  const P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  const leafBlade = P([[-0.05, 0.08], [0.05, 0.08], [0.068, 0.2], [0.055, 0.34], [0.0, 0.52], [-0.055, 0.34], [-0.068, 0.2]]);
  for (const s of lr) {
    const DM = Matrix.RotationX(Math.PI / 2 + DAG_UP).multiply(Matrix.RotationY(s.sx * DAG_OUT));
    const A = (y: number) => Vector3.TransformCoordinates(V(0, y, 0), DM);
    w.put(s.ha, w.team, tube([A(-0.08 * u), A(0.07 * u)], k(0.024 * u), 8));
    const pm = A(-0.09 * u);
    w.put(s.ha, w.brass, ballGeo(0.032 * u, 8), Matrix.Translation(pm.x, pm.y, pm.z));
    // a brass crossguard with ball ends
    const g0 = Vector3.TransformCoordinates(V(-0.08 * u, 0.075 * u, 0), DM), g1 = Vector3.TransformCoordinates(V(0.08 * u, 0.075 * u, 0), DM);
    w.put(s.ha, w.brass, tube([g0, g1], k(0.018 * u), 8));
    for (const g of [g0, g1]) w.put(s.ha, w.brass, ballGeo(0.024 * u, 8), Matrix.Translation(g.x, g.y, g.z));
    w.put(s.ha, steel, plate(leafBlade, 0.02 * u, 0.008 * u), DM);
    w.put(s.ha, w.ink, plate(P([[-0.008, 0.1], [0.008, 0.1], [0.005, 0.42], [-0.005, 0.42]]), 0.024 * u, 0.004 * u), DM);
  }
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.82, headSize: 1.1, torsoLength: 1.15 }, build: jack };
export default design;
