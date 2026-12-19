import { Color3, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, tail, sides, ballGeo, plate, roundRect } from "../shop";

// The potion seller: a spindly travelling quack in an enamel tailcoat, a peddler's tray of fizzing bottles hung at
// his belly, and a tall stovepipe hat that boils over like a cauldron, green froth spilling down its sides. He lobs a
// long-necked, bubbling teardrop bottle over-arm.

function seller(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const glass: Stain = { mat: ctx.mat("wood", new Color3(0.8, 0.95, 0.9), { alpha: 0.45, roughness: 0.05, emissive: new Color3(0.12, 0.16, 0.15) }), grain: 0 };
  const green: Stain = { mat: ctx.mat("wood", new Color3(0.25, 0.95, 0.12), { roughness: 0.12, emissive: new Color3(0.1, 0.42, 0.04) }), grain: 0 };
  const lime: Stain = { mat: ctx.mat("wood", new Color3(0.55, 1, 0.2), { roughness: 0.12, emissive: new Color3(0.2, 0.45, 0.05) }), grain: 0 };
  const violet: Stain = { mat: ctx.mat("wood", new Color3(0.6, 0.2, 0.85), { roughness: 0.12, emissive: new Color3(0.2, 0.05, 0.3) }), grain: 0 };

  // a thin waistcoated body under the tailcoat
  const body = new Profile([[-0.1, 0.12], [-0.06, 0.14], [0.06, 0.13], [0.2, 0.135], [0.3, 0.13], [0.36, 0.09], [0.42, 0.05]], u);
  w.put(b.torso, w.ivory, turn(body, 20, 3));
  // the coat: enamel everywhere but a waistcoat-shaped gap down the front
  w.put(b.torso, w.team, coat(body, (a) => (Math.cos(a) > 0.55 ? 0.3 + 0.08 * (Math.cos(a) - 0.55) : -0.1) * u, k(0.4 * u), 0.012 * u, 36, 6));
  for (const y of [0.04, 0.12, 0.2]) w.ball(b.torso, w.brass, 0.016 * u, 0, y * u, body.r(y * u) + 0.004 * u, 8);
  // lapels
  for (const x of [-1, 1]) w.put(b.torso, w.walnut, stroke(body, [[x * 0.05 * u, 0.36 * u], [x * 0.07 * u, 0.28 * u], [x * 0.075 * u, 0.18 * u]], tail(0.04 * u), 0.016 * u, 0.13 * u, 8));
  // coat tails hanging behind
  const tailPts: Pt[] = [[-0.12, 0.05], [0.12, 0.05], [0.13, -0.2], [0.1, -0.42], [0.02, -0.36], [0, -0.3], [-0.02, -0.36], [-0.1, -0.42], [-0.13, -0.2]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(b.hip, w.team, plate(tailPts, 0.025 * u, 0.008 * u, (x) => (x * x * 2.5) / u), at(0, 0, -0.13 * u, -0.12));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.07, 0.11], [0.0, 0.135], [0.05, 0.12]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [0, 0.044 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.team, w.walnut, 0.05 * u);
    const fa = w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.042 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.45), k(-0.02 * u), 0.01 * u, 12, 2));
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.52), k(-m.foreArm * 0.45), 0.014 * u, 12, 1));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.045 * u, 0.038 * u, w.walnut, w.walnut, 0.05 * u);
    const sh = w.limb(s.kn, m.shin - 0.03 * u, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.04 * u);
    // striped stockings
    for (let j = 0; j < 4; j++) w.put(s.kn, w.ink, coat(sh, k(-m.shin * (0.3 + j * 0.15)), k(-m.shin * (0.3 + j * 0.15) + 0.03 * u), 0.006 * u, 12, 1));
    // pointed shoes
    const shoe = new Profile([[0, 0.04], [0.05, 0.05], [0.14, 0.035], [0.22, 0.012], [0.24, 0]], u);
    w.put(s.kn, w.walnut, turn(shoe, 10, 2), at(0, -m.shin + 0.035 * u, -0.04 * u, Math.PI / 2 - 0.1, 0, 0, 1, 1, 0.7));
  }

  // head: a long narrow egg, sly half-shut eyes, a long peg nose, a curled moustache
  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.09], [0.08, 0.128], [0.17, 0.135], [0.25, 0.12], [0.31, 0.06], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.13 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.022, 0.17], [x * 0.05, 0.168], [x * 0.08, 0.176]]), leaf(0.016 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.015, 0.2], [x * 0.05, 0.215], [x * 0.09, 0.205]]), tail(0.022 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.01, 0.1], [x * 0.05, 0.095], [x * 0.085, 0.11], [x * 0.09, 0.135], [x * 0.07, 0.135]]), tail(0.03 * hu), e * 1.3, rx, 14));
    w.put(b.neck, w.rouge, blob(head, x * 0.085 * hu, 0.12 * hu, 0.02 * hu, 0.016 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.065], [0, 0.055], [0.04, 0.07]]), leaf(0.012 * hu), e, rx, 8));
  w.put(b.neck, w.maple, turn(new Profile([[0, 0.024], [0.04, 0.022], [0.09, 0.012], [0.1, 0]], hu), 10, 2), at(0, 0.135 * hu, head.r(0.135 * hu) - 0.012 * hu, Math.PI / 2 - 0.25));
  // greasy black hair, combed back and curling up at the nape
  w.put(b.neck, w.ink, coat(head, (a) => (Math.cos(a) > 0.35 ? 0.24 : 0.1 + 0.06 * Math.max(0, Math.cos(a) + 0.2)) * hu, k(0.3 * hu), e * 1.2, 32, 4));

  // the stovepipe hat, boiling over: green froth bubbling out of the crown and running down
  const hat = new Profile([[0, 0.27], [0.012, 0.28], [0.03, 0.26], [0.04, 0.15], [0.15, 0.155], [0.32, 0.17], [0.36, 0.175]], hu);
  const H = at(0, 0.24 * hu, -0.01 * hu, -0.1, 0, 0.08);
  w.put(b.neck, w.team, turn(hat, 24, 2), H);
  w.put(b.neck, w.walnut, coat(hat, k(0.05 * hu), k(0.1 * hu), 0.008 * hu, 24, 2), H);
  // little vials tucked in the hat band
  for (const a of [-0.5, 0.0, 0.5]) {
    const r = hat.r(0.075 * hu) + 0.012 * hu, V = at(Math.sin(a) * r, 0.06 * hu, Math.cos(a) * r).multiply(H);
    w.put(b.neck, a === 0 ? lime : green, turn(new Profile([[0, 0.016], [0.02, 0.022], [0.07, 0.022], [0.09, 0.012], [0.11, 0.012]], hu), 8, 1), V);
    w.put(b.neck, w.brass, turn(new Profile([[0.105, 0.016], [0.125, 0.016], [0.13, 0]], hu), 8, 1), V);
  }
  // froth: a dome of glowing bubbles on the crown and drips down the side
  const crown = 0.36 * hu;
  for (const [x, y, z, r] of [[0, 0.03, 0, 0.11], [0.08, 0.02, 0.05, 0.07], [-0.08, 0.025, -0.04, 0.075], [0.05, 0.08, -0.06, 0.06], [-0.04, 0.1, 0.05, 0.055], [0.02, 0.15, 0.0, 0.045], [-0.02, 0.2, 0.02, 0.03], [0.0, 0.245, 0.0, 0.02]] as const) {
    const p = Vector3.TransformCoordinates(new Vector3(x * hu, crown + y * hu, z * hu), H);
    w.put(b.neck, green, ballGeo(r * hu, 10), at(p.x, p.y, p.z));
  }
  for (const a of [0.6, 2.4, 4.1]) {
    const r = hat.r(0.3 * hu) + 0.01 * hu;
    w.put(b.neck, green, tube([0.36, 0.32, 0.27, 0.24].map((y, j) => new Vector3(Math.sin(a + j * 0.05) * r, y * hu, Math.cos(a + j * 0.05) * r)), (t) => (0.03 - t * 0.012) * hu, 6, 8), H);
    const p = Vector3.TransformCoordinates(new Vector3(Math.sin(a + 0.15) * r, 0.235 * hu, Math.cos(a + 0.15) * r), H);
    w.put(b.neck, green, ballGeo(0.026 * hu, 8), at(p.x, p.y, p.z));
  }

  // the peddler's tray at his belly, hung from his neck, full of odd bottles
  const T = b.torso, ty = -0.04 * u, tz = 0.25 * u;
  const tray: Pt[] = roundRect(0.5 * u, 0.26 * u, 0.03 * u, 2);
  w.put(T, w.oak, plate(tray, 0.03 * u, 0.01 * u), at(0, ty, tz, Math.PI / 2));
  // the rim, enamelled outside so the tray reads in team colour
  const rim = (sx: number, sz: number, wd: number, dp: number) => w.put(T, w.team, plate(roundRect(wd, 0.07 * u, 0.012 * u, 1), 0.024 * u, 0.008 * u), at(sx, ty + 0.035 * u, sz, 0, wd > dp ? 0 : Math.PI / 2));
  rim(0, tz + 0.13 * u, 0.52 * u, 0);
  rim(0, tz - 0.13 * u, 0.52 * u, 0);
  rim(0.25 * u, tz, 0.26 * u, 1);
  rim(-0.25 * u, tz, 0.26 * u, 1);
  w.put(T, w.ivory, plate(roundRect(0.3 * u, 0.05 * u, 0.012 * u, 1), 0.012 * u, 0.004 * u), at(0, ty + 0.04 * u, tz + 0.138 * u));
  // neck strap
  for (const x of [-1, 1]) w.put(T, w.leather, tube([new Vector3(x * 0.24 * u, ty + 0.04 * u, tz - 0.11 * u), new Vector3(x * 0.15 * u, top * 0.6, 0.12 * u), new Vector3(x * 0.07 * u, top + 0.04 * u, 0.02 * u), new Vector3(0, top + 0.06 * u, -0.08 * u)], k(0.014 * u), 6, 14));
  // bottles of every shape but round
  const cone = new Profile([[0, 0.065], [0.01, 0.07], [0.09, 0.03], [0.13, 0.022], [0.16, 0.024]], u);
  const tall = new Profile([[0, 0.045], [0.08, 0.052], [0.1, 0.032], [0.15, 0.018], [0.16, 0.022]], u);
  const gourd = new Profile([[0, 0.03], [0.02, 0.05], [0.06, 0.05], [0.09, 0.03], [0.12, 0.04], [0.15, 0.03], [0.21, 0.014], [0.22, 0.018]], u);
  const bottles: [Profile, Stain, number, number][] = [[cone, green, -0.17, 0.04], [tall, violet, -0.07, -0.05], [gourd, lime, 0.04, 0.05], [cone, violet, 0.15, -0.04], [tall, green, 0.19, 0.06], [gourd, green, -0.03, 0.06]];
  for (const [f, liq, x, z] of bottles) {
    const B = at(x * u, ty + 0.015 * u, tz + z * u);
    w.put(T, liq, turn(f, 12, 2), B);
    const neck = f.hi;
    w.put(T, w.brass, turn(new Profile([[neck - 0.005 * u, f.r(neck) * 0.9], [neck + 0.02 * u, f.r(neck) * 1.1], [neck + 0.03 * u, 0]]), 8, 1), B);
  }
  // bubbles fizzing up out of two of them
  for (const [x, z, h] of [[-0.17, 0.04, 0.16], [0.04, 0.05, 0.22]] as const) {
    for (let j = 0; j < 3; j++) w.ball(T, j === 2 ? lime : green, (0.022 - j * 0.005) * u, (x + (j % 2 ? 0.015 : -0.01)) * u, ty + (h + 0.035 + j * 0.03) * u, (tz + z * u), 8);
  }

  // right hand: the potion he lobs, a tall cone-shouldered flask with a flared lip, foaming over, held by the neck
  const RH = b.rightHand;
  const D = at(0, 0.0, 0.1 * u, 0.35);
  const flask = new Profile([[-0.2, 0.07], [-0.19, 0.095], [-0.16, 0.1], [-0.12, 0.08], [-0.04, 0.035], [0.06, 0.026], [0.09, 0.03], [0.11, 0.042]], u);
  // (his to throw: the flask itself leaves the fist, Workshop.thrown)
  w.thrown(RH, D, () => {
    w.put(RH, glass, turn(flask, 14, 2));
    w.put(RH, green, turn(new Profile([[-0.19, 0.08], [-0.16, 0.088], [-0.12, 0.07], [-0.06, 0.04], [0.0, 0.022], [0.12, 0.024]], u), 12, 2));
    w.put(RH, w.brass, coat(flask, k(-0.2 * u), k(-0.175 * u), 0.008 * u, 14, 1));
    for (let j = 0; j < 3; j++) w.ball(RH, green, (0.034 - j * 0.007) * u, 0, (0.13 + j * 0.032) * u, 0, 8);
  });
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.85, legLength: 1.12, armLength: 1.05, headSize: 1.0 }, build: seller };
export default design;
