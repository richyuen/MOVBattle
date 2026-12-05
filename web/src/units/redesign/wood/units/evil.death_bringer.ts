import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The death bringer: a whirling dervish of the dark harvest. A lean ink-black dancer frozen mid-spin, his flared enamel
// skirt tilted and striped with whirl marks, a tall felt dervish cap on a narrow scowling head, and in each fist a
// great curved sickle as broad as his arm, pewter-edged and hooked like a new moon, swung out wide for the next turn.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A sickle blade seen face on: a short tang from the grip, then an arc about (R, h0) sweeping up +Y and hooking over towards +X.
 *  The cutting edge is the inside of the hook; the back swells outward. */
function sickleAt(R: number, h0: number, th: number): [number, number, number, number] {
  return [R * (1 - Math.cos(th)), h0 + R * Math.sin(th), -Math.cos(th), Math.sin(th)];
}
function sickle(R: number, sweep: number, W: number, h0: number): Pt[] {
  const n = 24, outer: Pt[] = [], inner: Pt[] = [];
  for (let j = 0; j <= n; j++) {
    const t = j / n, [cx, cy, ox, oy] = sickleAt(R, h0, t * sweep);
    const wd = W * (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5)) * Math.min(1, Math.max(0.03, (1 - t) / 0.3));
    outer.push([cx + ox * wd, cy + oy * wd]);
    inner.push([cx - ox * wd * 0.12, cy - oy * wd * 0.12]);
  }
  return [[-W * 0.4, 0], ...outer, ...inner.reverse(), [W * 0.1, 0]];
}

function dervish(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const T = b.torso, H = b.hip, N = b.neck;
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };
  const steel: Stain = { mat: ctx.mat("metal", new Color3(0.22, 0.2, 0.26), { metallic: 0.5, roughness: 0.3, emissive: new Color3(0.03, 0.02, 0.05) }), grain: 0 };

  // ---- a lean ink spindle of a body, an enamel waistcoat, a brass sash ring
  const bod = new Profile([[-0.1 * u, 0.1 * u], [-0.04 * u, 0.11 * u], [0.08 * u, 0.12 * u], [0.2 * u, 0.15 * u], [top - 0.04 * u, 0.16 * u], [top + 0.02 * u, 0.12 * u], [top + 0.06 * u, 0.05 * u]]);
  w.put(T, w.ink, turn(bod, 20, 2));
  // the waistcoat: two enamel panels meeting in a V at the front
  w.put(T, w.team, coat(bod, (a) => (-0.06 + 0.02 * Math.sin(a * 3)) * u, (a) => top - (0.02 + 0.2 * Math.pow(Math.max(0, Math.cos(a)), 6)) * u, 0.01 * u, 32, 6));
  w.put(T, w.brass, coat(bod, k(-0.1 * u), k(-0.06 * u), 0.016 * u, 20, 1));
  const yoke = new Profile([[-m.shoulderX, 0.045 * u], [-m.shoulderX * 0.6, 0.055 * u], [0, 0.05 * u], [m.shoulderX * 0.6, 0.055 * u], [m.shoulderX, 0.045 * u]]);
  w.put(T, w.ink, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the skirt: a flared cone frozen mid-whirl, tilted, enamel with ivory whirl stripes and a brass hem
  const drop = m.thigh * 0.95;
  const sk = new Profile([[-drop, 0.4 * u], [-drop + 0.03 * u, 0.42 * u], [-drop + 0.07 * u, 0.4 * u], [-drop * 0.55, 0.27 * u], [-drop * 0.2, 0.16 * u], [0.02 * u, 0.115 * u], [0.06 * u, 0.1 * u]]);
  const skM = at(0, 0, 0, 0.06, 0, 0.1);
  w.put(H, w.ink, turn(sk, 24, 3), skM);
  // enamel dipped down over it, the lower edge cut into long teeth like a ring of blades
  w.put(H, w.team, coat(sk, (a) => -drop + (0.035 + 0.17 * Math.abs(((a * 12) / (Math.PI * 2)) % 1 - 0.5) * 2) * u, k(0.05 * u), 0.008 * u, 96, 3), skM);
  w.put(H, w.brass, coat(sk, k(-drop), k(-drop + 0.03 * u), 0.006 * u, 30, 1), skM);
  // whirl marks: six ivory spirals climbing round it
  const rxS = 0.3 * u;
  for (let q = 0; q < 6; q++) {
    const ph = (q / 6) * Math.PI * 2;
    w.put(H, w.ivory, stroke(sk, Array.from({ length: 6 }, (_, j): Pt => [(ph + (j / 5) * 1.6) * rxS, -drop + 0.2 * u + (j / 5) * (drop * 0.6)]), (t) => (0.045 - 0.028 * t) * u, 0.01 * u, rxS, 12), skM);
  }

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.042 * u, w.ink, w.walnut, 0.062 * u);
    // a little enamel shoulder cap
    w.put(s.sh, w.team, turn(new Profile([[-0.05, 0.08], [-0.02, 0.09], [0.03, 0.07], [0.06, 0.03], [0.07, 0]], u), 14, 2), at(s.sx * 0.012 * u, 0, 0, 0, 0, -s.sx * 0.3));
    const fa = w.limb(s.el, m.foreArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.05 * u);
    w.put(s.el, w.ink, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.45), 0.01 * u, 14, 3));
    w.fist(s.ha, 0.056 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.06 * u, 0.05 * u, w.ink, w.walnut, 0.066 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.052 * u);
    // pointed slippers, curled at the toe
    const y = -m.shin;
    w.put(s.kn, w.ink, turn(new Profile([[0, 0.9], [0.3, 1], [0.7, 0.6], [1, 0]]), 12, 2), at(0, y + 0.03 * u, 0.03 * u, Math.PI / 2, 0, 0, 0.06 * u, 0.2 * u, 0.05 * u));
    w.put(s.kn, w.ink, tube([V(0, y + 0.035 * u, 0.2 * u), V(0, y + 0.07 * u, 0.25 * u), V(0, y + 0.1 * u, 0.23 * u)], (t) => (0.02 - 0.012 * t) * u, 6, 6));
    w.ball(s.kn, w.brass, 0.016 * u, 0, y + 0.1 * u, 0.225 * u, 6);
  }

  // ---- head: a narrow egg, a long nose, slanting violet slits, a thin sneer, under a tall felt cap
  const hu = u * 1.05;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.09], [0.08, 0.13], [0.17, 0.135], [0.26, 0.115], [0.32, 0.05], [0.33, 0]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.135 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(head, F([[x * 0.012, 0.16], [x * 0.05, 0.178], [x * 0.1, 0.2]]), tail(0.03 * hu), e * 1.2, rx, 10));
    w.put(N, glow, stroke(head, F([[x * 0.022, 0.14], [x * 0.052, 0.148], [x * 0.085, 0.16]]), leaf(0.018 * hu), e * 1.2, rx, 8));
    w.put(N, w.walnut, stroke(head, F([[x * 0.06, 0.11], [x * 0.075, 0.08], [x * 0.065, 0.05]]), leaf(0.01 * hu), e * 0.8, rx, 6));
  }
  w.put(N, w.ink, stroke(head, F([[-0.045, 0.06], [0, 0.055], [0.04, 0.062], [0.055, 0.075]]), leaf(0.012 * hu), e, rx, 10));
  // ink hair cropped close at the back and sides, under the cap
  w.put(N, w.ink, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.24 : 0.1 + 0.04 * Math.cos(a)) * hu, k(0.3 * hu), e, 28, 4));
  // a long pointed nose
  w.put(N, w.maple, turn(new Profile([[0, 0.018], [0.03, 0.016], [0.07, 0]], hu), 8, 2), at(0, 0.11 * hu, head.r(0.11 * hu) - 0.01 * hu, Math.PI / 2 + 0.4));
  // a pointed ink goatee
  w.put(N, w.ink, turn(new Profile([[-0.09, 0], [-0.05, 0.022], [0, 0.03], [0.02, 0]], hu), 10, 2), at(0, 0.0, 0.08 * hu, 0.5));
  // the cap: a tall felt cylinder, slightly tapered, an enamel band and a brass crescent at the front
  const cap = new Profile([[0, 0.12], [0.02, 0.125], [0.3, 0.105], [0.33, 0.095], [0.345, 0.06], [0.35, 0]], hu);
  const capM = at(0, 0.27 * hu, -0.01 * hu, -0.12, 0, 0.06);
  w.put(N, w.walnut, turn(cap, 20, 2), capM);
  w.put(N, w.team, coat(cap, k(0.0), k(0.07 * hu), 0.008 * hu, 20, 2), capM);
  const moon: Pt[] = [];
  for (let j = 0; j <= 12; j++) { const a = -Math.PI / 2 + (j / 12) * Math.PI; moon.push([Math.cos(a) * 0.05 * hu, Math.sin(a) * 0.05 * hu]); }
  for (let j = 12; j >= 0; j--) { const a = -Math.PI / 2 + (j / 12) * Math.PI; moon.push([Math.cos(a) * 0.022 * hu, Math.sin(a) * 0.04 * hu]); }
  w.put(N, w.brass, plate(moon, 0.014 * hu, 0.005 * hu), at(0, 0.18 * hu, cap.r(0.18 * hu) + 0.006 * hu, 0, 0, Math.PI).multiply(capM));

  // ---- a sickle in each fist: a turned grip, a brass ferrule, a broad hooked steel blade with a pewter edge
  for (const s of sides(ctx)) {
    const roll = 0;
    const G = held(0, 0, 0);
    const grip = new Profile([[-0.13, 0], [-0.125, 0.032], [-0.1, 0.036], [-0.08, 0.026], [0.06, 0.03], [0.1, 0.034]], u);
    w.put(s.ha, w.walnut, turn(grip, 10, 2), G);
    w.put(s.ha, w.brass, coat(grip, k(0.06 * u), k(0.1 * u), 0.008 * u, 10, 1), G);
    w.put(s.ha, w.brass, ballGeo(0.04 * u, 8), at(0, -0.13 * u, 0).multiply(G));
    const blade = sickle(0.3 * u, 2.6, 0.085 * u, 0.12 * u).map(([x, y]): Pt => [s.sx * x, y]);
    const B = held(0, 0, roll);
    w.put(s.ha, w.pewter, plate(blade, 0.045 * u, 0.014 * u), B);
    // a dark steel spine along the back of the hook
    const spine: Vector3[] = [];
    for (let j = 0; j <= 18; j++) { const t = j / 18, [cx, cy, ox, oy] = sickleAt(0.3 * u, 0.12 * u, t * 2.6 * 0.86); const wd = 0.085 * u * (0.55 + 0.45 * Math.sin(Math.min(1, t * 0.86 * 1.6) * Math.PI * 0.5)) * Math.min(1, (1 - t * 0.86) / 0.3); spine.push(V(s.sx * (cx + ox * wd * 0.85), cy + oy * wd * 0.85, 0)); }
    w.put(s.ha, steel, tube(spine, (t) => (0.026 - 0.016 * t) * u, 6), B);
  }
  void blob;
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.32, bulk: 0.78, legLength: 1.1, headSize: 0.95 }, build: dervish };
export default design;
