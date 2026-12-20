import { Color3, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, tail, sides } from "../shop";

// The hay baler: a big slow farmhand turned like a milk churn, in enamel dungarees and a frayed straw hat, who hugs a
// round bale of hay as wide as he is and simply walks into people with it. The bale is wrapped round its middle in
// team-coloured net wrap; its ends show the rolled hay spiral and straws stick out everywhere.

function baler(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const hay: Stain = { mat: ctx.mat("wood", new Color3(1, 0.78, 0.3), { roughness: 0.75, emissive: new Color3(0.1, 0.07, 0.02) }), grain: 0.5 };
  const straw: Stain = { mat: ctx.mat("wood", new Color3(1, 0.9, 0.5), { roughness: 0.6, emissive: new Color3(0.12, 0.1, 0.04) }), grain: 0 };
  const chaff: Stain = { mat: ctx.mat("wood", new Color3(0.62, 0.38, 0.1), { roughness: 0.7 }), grain: 0 };

  // a milk-churn body: broad belly, sloping shoulders, a collar for the head to sit in
  const churn = new Profile([[-0.14 * u, 0.2 * u], [-0.1 * u, 0.235 * u], [0.02 * u, 0.25 * u], [top * 0.55, 0.245 * u], [top * 0.85, 0.21 * u], [top + 0.02 * u, 0.14 * u], [m.torso - 0.02 * u, 0.1 * u]]);
  w.put(b.torso, w.maple, turn(churn, 24, 3));
  // dungarees: enamel to the chest, a square bib front and back
  const bib = (a: number) => {
    const c = Math.abs(Math.cos(a));
    return (c > 0.55 ? top * 0.72 : top * 0.3) + 0.012 * u * Math.sin(a * 7);
  };
  w.put(b.torso, w.team, coat(churn, k(-0.14 * u), bib, 0.012 * u, 36, 6));
  // brass buttons on the bib corners and a walnut patch on the belly
  for (const x of [-1, 1]) w.ball(b.torso, w.brass, 0.026 * u, x * 0.11 * u, top * 0.66, churn.r(top * 0.66) * Math.cos(0.45) + 0.02 * u, 8);
  w.put(b.torso, w.walnut, blob(churn, 0.08 * u, 0.06 * u, 0.045 * u, 0.04 * u, 0.02 * u, 0.25 * u, 0.12, 3));
  for (const x of [-1, 1]) w.put(b.torso, w.leather, tube([
    new Vector3(x * 0.11 * u, top * 0.68, churn.r(top * 0.68) * 0.9 + 0.012 * u), new Vector3(x * 0.12 * u, top + 0.02 * u, 0.09 * u),
    new Vector3(x * 0.12 * u, top + 0.03 * u, -0.06 * u), new Vector3(x * 0.11 * u, top * 0.68, -churn.r(top * 0.68) * 0.9 - 0.012 * u),
  ], k(0.02 * u), 6, 14));
  // churn hoops at the shoulder
  w.put(b.torso, w.brass, coat(churn, k(top * 0.86), k(top * 0.9), 0.012 * u, 24, 1));
  w.put(b.hip, w.team, turn(new Profile([[-0.16, 0], [-0.12, 0.17], [-0.02, 0.22], [0.04, 0.2]], u), 18, 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.07 * u, 0.06 * u, w.maple, w.walnut, 0.08 * u);
    const fa = w.limb(s.el, m.foreArm, 0.066 * u, 0.058 * u, w.maple, w.walnut, 0.066 * u);
    // a rolled-up sleeve and a leather work glove
    w.put(s.sh, w.ivory, coat(new Profile([[-0.06, 0.08], [0.0, 0.085]], u), k(-0.06 * u), k(0), 0.01 * u, 14, 1), at(0, -m.upperArm * 0.25, 0));
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.98), k(-m.foreArm * 0.7), 0.012 * u, 14, 2));
    w.fist(s.ha, 0.08 * u, s.sx, w.leather);
    w.limb(s.hp, m.thigh, 0.1 * u, 0.085 * u, w.team, w.walnut, 0.1 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.08 * u, 0.07 * u, w.team, w.walnut, 0.082 * u);
    // trouser cuffs turned up over the boots
    w.put(s.kn, w.ivory, coat(sh, k(-m.shin * 0.82), k(-m.shin * 0.72), 0.014 * u, 14, 1));
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.11 * u, w.walnut, w.ink);
  }

  // head: a big round farmer's face, eyes shut contentedly, a straw in his grin
  const hu = u * 1.12;
  const head = new Profile([[-0.04, 0.06], [0.0, 0.12], [0.07, 0.17], [0.15, 0.178], [0.24, 0.15], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.175 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.154 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.028, 0.15], [x * 0.06, 0.162], [x * 0.092, 0.15]]), leaf(0.02 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.19], [x * 0.065, 0.196], [x * 0.1, 0.186]]), leaf(0.026 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.1 * hu, 0.032 * hu, 0.024 * hu, e * 0.7, rx));
    // sideburns
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.15, 0.2], [x * 0.155, 0.14], [x * 0.14, 0.09]]), tail(0.05 * hu), e * 1.4, rx, 8));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.115 * hu, 0.026 * hu, 0.024 * hu, e * 1.6, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.07, 0.075], [-0.03, 0.055], [0.03, 0.055], [0.07, 0.075]]), leaf(0.018 * hu), e, rx, 10));
  // the straw he is chewing
  const mz = head.r(0.062 * hu);
  w.put(b.neck, straw, tube(line3(new Vector3(0.04 * hu, 0.062 * hu, mz - 0.01 * hu), new Vector3(0.2 * hu, 0.03 * hu, mz + 0.12 * hu)), k(0.008 * hu), 5));
  // a wide straw hat, brim frayed, an enamel band
  const hat = new Profile([[0.0, 0.31], [0.01, 0.33], [0.03, 0.32], [0.045, 0.17], [0.13, 0.15], [0.16, 0.12], [0.17, 0]], hu);
  const hatM = at(0, 0.22 * hu, -0.01 * hu, -0.14, 0, 0.05);
  w.put(b.neck, straw, turn(hat, 24, 2), hatM);
  w.put(b.neck, w.team, coat(hat, k(0.05 * hu), k(0.085 * hu), 0.008 * hu, 26, 2), hatM);
  for (let j = 0; j < 4; j++) w.put(b.neck, chaff, coat(hat, k((0.1 + j * 0.016) * hu), k((0.105 + j * 0.016) * hu), 0.004 * hu, 26, 1), hatM);
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2 + 0.3, r0 = 0.32 * hu, r1 = (0.36 + 0.03 * (j % 3)) * hu;
    w.put(b.neck, straw, tube(line3(new Vector3(Math.sin(a) * r0, 0.012 * hu, Math.cos(a) * r0), new Vector3(Math.sin(a + 0.08) * r1, (0.0 - 0.01 * (j % 2)) * hu, Math.cos(a + 0.08) * r1)), k(0.007 * hu), 4), hatM);
  }

  // the round bale, hugged against the belly, its axis side to side
  const R = 0.33 * u, L = 0.66 * u, by = 0.12 * u, bz = churn.r(0.12 * u) + R * 0.92;
  const bale = new Profile([[-L / 2, R * 0.86], [-L / 2 + 0.02 * u, R * 0.97], [-L / 2 + 0.06 * u, R], [L / 2 - 0.06 * u, R], [L / 2 - 0.02 * u, R * 0.97], [L / 2, R * 0.86]]);
  const BM = at(0, by, bz, 0, 0, Math.PI / 2);
  w.put(b.torso, hay, turn(bale, 24, 2), BM);
  // net wrap round the middle, in team enamel, edges ragged
  w.put(b.torso, w.team, coat(bale, (a) => (-0.14 + 0.014 * Math.sin(a * 9) + 0.01 * Math.sin(a * 23)) * u, (a) => (0.14 + 0.014 * Math.sin(a * 7 + 1) + 0.01 * Math.sin(a * 19)) * u, 0.012 * u, 28, 4), BM);
  // straw streaks laid along the bare hay either side of the wrap
  for (let j = 0; j < 12; j++) {
    const x = (j * 0.83) % 1, sgn = j % 2 ? 1 : -1, a = j * 1.1 * 2.39;
    const y0 = sgn * (0.15 + 0.02 * x) * u, y1 = sgn * (0.3 - 0.02 * ((j * 0.37) % 1)) * u;
    w.put(b.torso, chaff, stroke(bale, [[a * R, y0], [a * R + 0.01 * u, (y0 + y1) / 2], [a * R - 0.005 * u, y1]], leaf(0.014 * u), 0.006 * u, R, 4), BM);
  }
  // the rolled spiral on both ends
  for (const sx of [-1, 1]) {
    const pts: Vector3[] = [];
    for (let j = 0; j <= 60; j++) { const t = j / 60, a = t * Math.PI * 2 * 3.2, r = R * (0.08 + 0.8 * t); pts.push(new Vector3(sx * (L / 2 + 0.004 * u), by + Math.sin(a) * r, bz + Math.cos(a) * r)); }
    w.put(b.torso, chaff, tube(pts, k(0.018 * u), 5));
  }
  // straws sticking out of the bale every which way
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < 12; j++) {
    const a = rnd() * Math.PI * 2, x = (rnd() < 0.5 ? -1 : 1) * (0.2 + rnd() * 0.1) * u;
    const p0 = new Vector3(x, by + Math.sin(a) * R * 0.98, bz + Math.cos(a) * R * 0.98);
    const out = new Vector3(Math.sign(x) * (0.02 + rnd() * 0.06), Math.sin(a + (rnd() - 0.5)), Math.cos(a + (rnd() - 0.5))).normalize().scale((0.12 + rnd() * 0.1) * u);
    w.put(b.torso, j % 3 ? hay : straw, tube(line3(p0.subtract(out.scale(0.3)), p0.add(out)), (t) => (0.022 - 0.018 * t) * u, 5));
  }
  for (let j = 0; j < 8; j++) {
    const a = rnd() * Math.PI * 2, r = R * (0.3 + rnd() * 0.6), sx = j % 2 ? 1 : -1;
    const p0 = new Vector3(sx * L / 2, by + Math.sin(a) * r, bz + Math.cos(a) * r);
    const out = new Vector3(sx, (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2).normalize().scale((0.1 + rnd() * 0.08) * u);
    w.put(b.torso, straw, tube(line3(p0.subtract(out.scale(0.3)), p0.add(out)), (t) => (0.02 - 0.016 * t) * u, 5));
  }
  w.finish();
}

const line3 = (a: Vector3, c: Vector3): Vector3[] => [a, c];

const design: UnitDesign = { proportions: { bulk: 1.2, legLength: 0.9, headSize: 1.05 }, build: baler };
export default design;
