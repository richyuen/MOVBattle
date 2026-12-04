import { Color3, Vector3, type Matrix, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, sides, roundRect } from "../shop";

// The candlehead, here a haunted match: a spindly matchstick imp whose whole head is the match's dipped tip, enamel
// dripping down over the brow and charred black on the crown, where a ghost-green spirit flame burns. Its body is the
// matchbox it came out of, the drawer pushed up behind its shoulders bristling with spare matches (some already
// spent). One strike and it goes up; it flicks little lit matches like wands. Fragile as a match.

/** A turned tongue of fire, base at the origin, rising +Y, with two curled side licks */
function fire(w: Workshop, joint: TransformNode, outer: Stain, core: Stain, sz: number, M: Matrix): void {
  const f = new Profile([[0, 0.02], [0.03, 0.08], [0.1, 0.105], [0.2, 0.08], [0.31, 0.04], [0.44, 0]], sz);
  w.put(joint, outer, turn(f, 14, 3), M);
  const c = new Profile([[-0.02, 0.0], [0.02, 0.05], [0.08, 0.06], [0.16, 0.035], [0.22, 0]], sz);
  w.put(joint, core, turn(c, 10, 2), at(0, 0, 0.045 * sz).multiply(M));
  for (const sx of [-1, 1]) {
    const p = [[0.06, 0.06, 0], [0.13, 0.13, 0.01], [0.14, 0.23, -0.01], [0.09, 0.3, 0]].map(([x, y, z]) => new Vector3(sx * x * sz, y * sz, z * sz));
    w.put(joint, outer, tube(p, (t) => (0.04 * (1 - t * 0.85)) * sz, 6, 10), M);
  }
}

function candlehead(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const ghost: Stain = { mat: ctx.mat("wood", new Color3(0.2, 0.95, 0.4), { roughness: 0.3, emissive: new Color3(0.08, 0.62, 0.24), alpha: 0.88 }), grain: 0 };
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.8, 1, 0.55), { roughness: 0.3, emissive: new Color3(0.6, 0.95, 0.4) }), grain: 0 };

  // the matchbox body: an enamel sleeve, walnut striking strips down both sides, a label on the front
  const W = Math.max(0.26 * u, m.shoulderX * 1.55), D = 0.19 * u, y0 = -0.09 * u, y1 = top + 0.01 * u, H = y1 - y0, yc = (y0 + y1) / 2;
  w.put(b.torso, w.team, plate(roundRect(W, H, 0.025 * u, 2), D, 0.015 * u), at(0, yc, 0));
  for (const sx of [-1, 1]) w.put(b.torso, w.walnut, plate(roundRect(D * 0.82, H * 0.86, 0.02 * u, 2), 0.02 * u, 0.006 * u), at(sx * W / 2, yc, 0, 0, Math.PI / 2));
  // the label: an ivory oval with the brand, a little green flame
  const oval = (rx: number, ry: number): Pt[] => Array.from({ length: 18 }, (_, j): Pt => { const a = (j / 18) * Math.PI * 2; return [Math.cos(a) * rx, Math.sin(a) * ry]; });
  const ly = yc + H * 0.08;
  w.put(b.torso, w.ivory, plate(oval(W * 0.34, H * 0.3), 0.02 * u, 0.006 * u), at(0, ly, D / 2 + 0.002 * u));
  const brand: Pt[] = [[0, -0.07], [0.04, -0.05], [0.05, -0.01], [0.03, 0.03], [0.035, 0.07], [0.0, 0.1], [-0.01, 0.05], [-0.04, 0.02], [-0.05, -0.02], [-0.04, -0.05]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(b.torso, ghost, plate(brand, 0.014 * u, 0.004 * u), at(0, ly - 0.005 * u, D / 2 + 0.012 * u));
  // the back carries a skull and crossed matches, so it reads from behind as well
  w.put(b.torso, w.ivory, plate(oval(W * 0.3, H * 0.22), 0.02 * u, 0.006 * u), at(0, ly, -D / 2 - 0.002 * u));
  w.put(b.torso, w.ink, plate(oval(0.022 * u, 0.026 * u), 0.012 * u, 0.004 * u), at(0.03 * u, ly + 0.01 * u, -D / 2 - 0.012 * u));
  w.put(b.torso, w.ink, plate(oval(0.022 * u, 0.026 * u), 0.012 * u, 0.004 * u), at(-0.03 * u, ly + 0.01 * u, -D / 2 - 0.012 * u));
  w.put(b.torso, w.ink, plate(oval(0.01 * u, 0.014 * u), 0.012 * u, 0.004 * u), at(0, ly - 0.03 * u, -D / 2 - 0.012 * u));

  // the drawer, pushed up out of the top, bristling with spare matches
  const dTop = y1 + 0.07 * u;
  w.put(b.torso, w.maple, plate(roundRect(W * 0.9, 0.12 * u, 0.012 * u, 1), D * 0.88, 0.01 * u), at(0, dTop - 0.06 * u, 0));
  const spares: [number, number, number, boolean][] = [[-0.13, -0.55, 0.42, true], [-0.07, -0.3, 0.48, false], [0.07, 0.3, 0.48, false], [0.13, 0.55, 0.4, true], [0.0, -0.05, 0.42, false]];
  spares.forEach(([x, lean, len, spent], j) => {
    const z = (j === 4 ? -0.06 : -0.035) * u;
    const p0 = new Vector3(x * u, dTop - 0.05 * u, z), d = new Vector3(Math.sin(lean), Math.cos(lean), -0.12).normalize();
    const p1 = p0.add(d.scale(len * u));
    w.put(b.torso, w.maple, tube([p0, p1], k(0.012 * u), 5));
    w.put(b.torso, spent ? w.ink : w.team, tube([p1.subtract(d.scale(0.012 * u)), p1.add(d.scale(0.05 * u))], (t) => (0.022 - Math.abs(t - 0.45) * 0.02) * u, 8));
  });
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.08], [0.02, 0.1], [0.05, 0.08]], u), 14, 2));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [0, 0.036 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 10, 2), at(0, top - 0.02 * u, 0, 0, 0, Math.PI / 2));

  // matchstick limbs, thin as kindling
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.03 * u, 0.026 * u, w.maple, w.walnut, 0.042 * u);
    w.limb(s.el, m.foreArm, 0.028 * u, 0.025 * u, w.maple, w.walnut, 0.034 * u);
    w.fist(s.ha, 0.045 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.034 * u, 0.03 * u, w.maple, w.walnut, 0.046 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.03 * u, 0.028 * u, w.maple, w.walnut, 0.04 * u);
    w.clog(s.kn, 0.055 * u, 0.12 * u, 0.06 * u, w.walnut, w.ink);
  }

  // the head: the match's tip, a big bead dipped in enamel that drips down to the brow; charred on top
  const hu = u * 1.15;
  w.put(b.neck, w.maple, turn(new Profile([[-0.1, 0.035], [0.15, 0.035]], hu), 10, 1));
  const lift = 0.07 * hu, L = at(0, lift, 0);
  const head = new Profile([[0.03, 0.03], [0.07, 0.1], [0.14, 0.165], [0.23, 0.175], [0.33, 0.14], [0.42, 0.08], [0.48, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3), L);
  const drip = (a: number) => (0.215 - 0.06 * Math.max(0, -Math.cos(a)) + 0.018 * Math.sin(a * 7 + 0.5) - 0.022 * Math.max(0, Math.sin(a * 5 + 1)) ** 4) * hu;
  w.put(b.neck, w.team, coat(head, drip, k(0.42 * hu), 0.009 * hu, 40, 8), L);
  w.put(b.neck, w.ink, coat(head, (a) => (0.405 + 0.015 * Math.sin(a * 6)) * hu, k(0.48 * hu), 0.014 * hu, 24, 3), L);
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // sly half-shut eyes under heavy lids, brows pulled up in the middle
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.172], [x * 0.065, 0.164], [x * 0.105, 0.172]]), leaf(0.026 * hu), e, rx, 8), L);
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.2], [x * 0.06, 0.196], [x * 0.11, 0.186]]), leaf(0.014 * hu), e, rx, 8), L);
    w.put(b.neck, w.rouge, blob(head, x * 0.115 * hu, 0.125 * hu, 0.024 * hu, 0.018 * hu, e * 0.7, rx), L);
  }
  // lips pursed to blow
  w.put(b.neck, w.ink, blob(head, 0.012 * hu, 0.095 * hu, 0.022 * hu, 0.02 * hu, e, rx), L);
  w.put(b.neck, w.rouge, blob(head, 0.012 * hu, 0.095 * hu, 0.011 * hu, 0.01 * hu, e * 1.4, rx), L);
  // the spirit flame on the crown
  fire(w, b.neck, ghost, glow, hu * 1.05, at(0, 0.45 * hu + lift, -0.01 * hu, -0.12));

  // right hand: a lit match held out like a wand
  const rh = sides(ctx)[1].ha;
  const stick = new Profile([[-0.06, 0.013], [0.3, 0.013]], u);
  w.put(rh, w.maple, turn(stick, 8, 1), held(0, 0));
  const tip = new Profile([[0.29, 0.012], [0.31, 0.026], [0.345, 0.028], [0.37, 0]], u);
  w.put(rh, w.team, turn(tip, 10, 2), held(0, 0));
  fire(w, rh, ghost, glow, u * 0.42, at(0, 0, 0, -0.7).multiply(held(0, 0.36 * u)));
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.78, legLength: 1.05 }, build: candlehead };
export default design;
