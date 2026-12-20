import { Color3, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, roundRect, sides } from "../shop";

// The snow-globe colossus: the biggest giant on the field carries his whole winter inside him. His chest is a great
// glass snow globe on a turned plinth, a little snowy mountain range inside against a painted team-enamel sky, flakes
// hanging in the glass. His fists are frozen solid into huge cut blocks of ice, a wooden fist showing through each,
// bound at the wrist with enamel gauntlet cuffs: what he hits, he freezes, and when he slams the ground the globe
// shakes and it snows.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A cheap repeatable scatter */
const rnd = (q: number) => { const x = Math.sin(q * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function giant(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const c = (r: number, g: number, bl: number) => new Color3(r, g, bl);
  const glass: Stain = { mat: ctx.mat("wood", c(0.8, 0.95, 1), { alpha: 0.12, roughness: 0.35 }), grain: 0 };
  const ice: Stain = { mat: ctx.mat("wood", c(0.4, 0.78, 1), { alpha: 0.9, roughness: 0.08, emissive: c(0.03, 0.12, 0.2) }), grain: 0 };
  const snow: Stain = { mat: ctx.mat("wood", c(0.97, 0.98, 1), { roughness: 0.5, emissive: c(0.32, 0.34, 0.38) }), grain: 0 };
  const stone: Stain = { mat: ctx.mat("wood", c(0.34, 0.4, 0.5), { roughness: 0.6, emissive: c(0.03, 0.04, 0.06) }), grain: 0 };

  // ---- the globe: glass ball sitting in a turned plinth that is his belly ----
  const yc = 0.235 * u, R = 0.25 * u;
  const sph: Pt[] = Array.from({ length: 13 }, (_, j): Pt => { const a = -Math.PI / 2 + (j / 12) * Math.PI; return [yc + Math.sin(a) * R, Math.cos(a) * R]; });
  const globe = new Profile(sph);
  w.put(b.torso, glass, turn(globe, 32, 3));
  // the back half of the globe is painted over in team enamel, a winter sky seen through the glass from the front
  const lo = yc - R * 0.66;
  const sky = (a: number) => lo + R * 1.62 * Math.min(1, Math.max(0, -Math.cos(a) * 2.2 + 0.25 + 0.06 * Math.sin(a * 7)));
  w.put(b.torso, w.team, coat(globe, k(lo), sky, 0.007 * u, 40, 8));
  const insideSky = coat(globe, k(lo), sky, -0.006 * u, 40, 8);
  for (let q = 0; q < insideSky.i.length; q += 3) { const t = insideSky.i[q]; insideSky.i[q] = insideSky.i[q + 1]; insideSky.i[q + 1] = t; }
  w.put(b.torso, w.team, insideSky);
  // a snowy mountain range on the globe floor
  const peaks: [number, number, number, number][] = [[0.0, -0.05, 0.3, 0.14], [-0.11, 0.01, 0.2, 0.09], [0.105, 0.0, 0.22, 0.095]];
  for (const [x, z, h, r] of peaks) {
    const f = new Profile([[0, r], [h * 0.35, r * 0.7], [h * 0.75, r * 0.28], [h, 0]], u);
    const M = at(x * u, lo, z * u);
    w.put(b.torso, stone, turn(f, 10, 2), M);
    w.put(b.torso, snow, coat(f, (a) => (h * 0.5 + 0.06 * Math.sin(a * 5)) * u, k(h * u), 0.004 * u, 10, 3), M);
  }
  // the snow floor
  w.put(b.torso, snow, turn(new Profile([[-0.01, 0.18], [0.012, 0.185], [0.02, 0]], u), 24, 1), at(0, lo, 0));
  // flakes hanging in the glass
  for (let q = 0; q < 34; q++) {
    const a = rnd(q) * Math.PI * 2, rr = Math.sqrt(rnd(q + 40)) * R * 0.82, y = yc - R * 0.35 + rnd(q + 80) * R * 1.15;
    const lim = Math.sqrt(Math.max(0, R * R * 0.8 - (y - yc) ** 2));
    const r2 = Math.min(rr, lim);
    w.put(b.torso, snow, ballGeo(0.013 * u, 5), at(Math.sin(a) * r2, y, Math.cos(a) * r2));
  }
  // brass cap on top, where the head is socketed
  w.put(b.torso, w.brass, turn(new Profile([[-0.03, 0.1], [0.0, 0.11], [0.02, 0.095], [0.035, 0.07]], u), 20, 2), at(0, yc + R - 0.025 * u, 0));

  // the plinth: oak, walnut mouldings, a broad team band, brass beading
  const plinth = new Profile([[-0.2, 0.0], [-0.19, 0.21], [-0.16, 0.245], [-0.1, 0.255], [-0.03, 0.25], [0.02, 0.235], [0.05, 0.215], [0.065, 0.2]], u);
  w.put(b.torso, w.oak, turn(plinth, 30, 3));
  w.put(b.torso, w.team, coat(plinth, (a) => (-0.135 + 0.012 * Math.sin(a * 3 + 0.5)) * u, (a) => (0.015 + 0.01 * Math.sin(a * 4)) * u, 0.01 * u, 30, 6));
  for (const y of [-0.155, 0.04]) w.put(b.torso, w.brass, coat(plinth, k((y - 0.012) * u), k((y + 0.012) * u), 0.016 * u, 26, 1));
  // chips knocked off the enamel
  w.put(b.torso, w.oak, blob(plinth, 0.09 * u, 0.0, 0.035 * u, 0.02 * u, 0.016 * u, 0.24 * u, 0.25, 3));
  w.put(b.torso, w.oak, blob(plinth, -0.5 * u, -0.06 * u, 0.025 * u, 0.03 * u, 0.016 * u, 0.24 * u, 0.25, 6));
  // the plinth's foot on his hips
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0.0], [-0.1, 0.16], [-0.04, 0.215], [0.0, 0.22]], u), 26, 2));

  // ---- shoulders: walnut struts from the globe out to great enamel pauldrons ----
  for (const s of lr) {
    w.put(b.torso, w.walnut, tube([V(s.sx * 0.12 * u, m.shoulderY - 0.02 * u, -0.02 * u), V(s.sx * (m.shoulderX / u - 0.02) * u, m.shoulderY, 0)], k(0.04 * u), 10));
    const cap = new Profile([[-0.04, 0.15], [-0.02, 0.16], [0.03, 0.145], [0.08, 0.1], [0.11, 0.04], [0.115, 0]], u);
    w.put(s.sh, w.team, turn(cap, 22, 2), at(s.sx * 0.02 * u, 0.0, 0, 0, 0, -s.sx * 0.3));
    w.put(s.sh, w.brass, coat(cap, k(-0.035 * u), k(-0.015 * u), 0.006 * u, 22, 1), at(s.sx * 0.02 * u, 0.0, 0, 0, 0, -s.sx * 0.3));
    w.put(s.sh, w.brass, ballGeo(0.03 * u, 10), at(s.sx * 0.02 * u + s.sx * Math.sin(0.3) * 0.12 * u, Math.cos(0.3) * 0.12 * u, 0));

    // arms: thick turned maple, walnut balls
    w.limb(s.sh, m.upperArm, 0.085 * u, 0.07 * u, w.maple, w.walnut, 0.11 * u);
    w.limb(s.el, m.foreArm, 0.075 * u, 0.07 * u, w.maple, w.walnut, 0.085 * u);
    // gauntlet cuff: a flared enamel bell at the wrist, banded in brass
    const cuff = new Profile([[-m.foreArm / u + 0.0, 0.11], [-m.foreArm / u + 0.03, 0.12], [-m.foreArm / u + 0.08, 0.1], [-m.foreArm / u + 0.2, 0.085], [-m.foreArm / u + 0.24, 0.08]], u);
    w.put(s.el, w.team, turn(cuff, 20, 2));
    w.put(s.el, w.brass, coat(cuff, k(-m.foreArm + 0.025 * u), k(-m.foreArm + 0.045 * u), 0.006 * u, 20, 1));

    // the fist, frozen into a cut block of ice
    w.fist(s.ha, 0.075 * u, s.sx, w.maple);
    const blk = roundRect(0.23 * u, 0.25 * u, 0.025 * u, 1);
    w.put(s.ha, ice, plate(blk, 0.22 * u, 0.035 * u), at(0, -0.06 * u, 0.0, 0.08, 0.12 * s.sx, 0.06 * s.sx));
    // a lumpy collar of packed snow where the ice meets the cuff
    for (let q = 0; q < 8; q++) {
      const t = (q / 8) * Math.PI * 2 + 0.3;
      w.put(s.ha, snow, ballGeo((0.032 + 0.01 * rnd(q + 7)) * u, 7), at(Math.sin(t) * 0.1 * u, 0.07 * u + 0.012 * u * rnd(q), Math.cos(t) * 0.1 * u));
    }
    // a broken corner chunk frozen on
    w.put(s.ha, ice, plate(roundRect(0.11 * u, 0.12 * u, 0.02 * u, 1), 0.1 * u, 0.02 * u), at(s.sx * 0.1 * u, -0.17 * u, 0.06 * u, 0.5, 0.6, 0.4));

    // legs: thick pillars to big enamel snow boots
    w.limb(s.hp, m.thigh, 0.105 * u, 0.09 * u, w.walnut, w.walnut, 0.115 * u);
    const shin = w.limb(s.kn, m.shin - 0.06 * u, 0.09 * u, 0.085 * u, w.maple, w.walnut, 0.1 * u);
    w.put(s.kn, w.team, coat(shin, k(-m.shin + 0.08 * u), k(-m.shin * 0.45), 0.02 * u, 18, 4));
    w.put(s.kn, w.brass, coat(shin, k(-m.shin * 0.48), k(-m.shin * 0.45), 0.024 * u, 18, 1));
    w.clog(s.kn, 0.12 * u, 0.3 * u, 0.12 * u, w.walnut, w.oak);
  }

  // ---- the head: a small stern bald knob for so big a body, fierce brows, a frozen beard ----
  const hu = u * 0.8;
  const head = new Profile([[-0.03, 0.06], [0.0, 0.12], [0.08, 0.165], [0.17, 0.162], [0.25, 0.13], [0.3, 0.06], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.165 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // heavy frosted brows over slit eyes
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.165], [x * 0.06, 0.182], [x * 0.115, 0.19]]), tail(0.045 * hu), e * 1.4, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.147 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.145], [x * 0.065, 0.15], [x * 0.1, 0.146]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.105 * hu, 0.025 * hu, 0.018 * hu, e * 0.7, rx));
    w.ball(b.neck, w.maple, 0.04 * hu, x * 0.16 * hu, 0.14 * hu, -0.01 * hu, 10);
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.115 * hu, 0.025 * hu, 0.028 * hu, e * 2, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.072], [0, 0.064], [0.05, 0.072]]), leaf(0.018 * hu), e, rx, 8));
  // a great spade beard of walnut, frozen stiff, ice beads at its points
  const beardM = at(0, 0.04 * hu, head.r(0.04 * hu) - 0.01 * hu, -0.25);
  const beard: Pt[] = [[-0.15, 0.06], [-0.13, -0.03], [-0.09, -0.09], [-0.045, -0.12], [0, -0.155], [0.045, -0.12], [0.09, -0.09], [0.13, -0.03], [0.15, 0.06], [0.06, 0.03], [0, 0.04], [-0.06, 0.03]];
  w.put(b.neck, w.walnut, plate(F(beard), 0.05 * hu, 0.02 * hu, (x) => -(x * x * 3) / hu), beardM);
  for (const [x, y] of [[-0.09, -0.1], [0, -0.165], [0.09, -0.1]]) w.put(b.neck, ice, turn(new Profile([[0, 0.022], [0.02, 0.026], [0.07, 0]], hu), 8, 2), at(x * hu, y * hu, 0.0, Math.PI, 0, 0).multiply(beardM));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 5.6, bulk: 1.3, armLength: 0.5, headSize: 0.85 }, build: giant };
export default design;
