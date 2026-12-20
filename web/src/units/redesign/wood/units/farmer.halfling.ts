import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides } from "../shop";

// The halfling: a roly-poly tumbler. A round-bottomed egg of a body with a brass weight in its belly, so however hard
// he is knocked he bobs straight back up, scowling, a sticking plaster on his cheek. He fights with a copper skillet
// as big as his chest, an egg still frying in it. The smallest, plainest thing on the field.

/** A frame whose +Y runs along `d` and whose +Z looks along (roughly) `n`, placed at `o` */
function frame(d: Vector3, n: Vector3, o: Vector3): Matrix {
  const Y = d.normalizeToNew();
  const Z = n.subtract(Y.scale(Vector3.Dot(n, Y))).normalize();
  const X = Vector3.Cross(Y, Z).normalize();
  return Matrix.FromValues(X.x, X.y, X.z, 0, Y.x, Y.y, Y.z, 0, Z.x, Z.y, Z.z, 0, o.x, o.y, o.z, 1);
}

function halfling(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const yolk = { mat: ctx.mat("wood", new Color3(1, 0.62, 0.05), { roughness: 0.2, emissive: new Color3(0.2, 0.1, 0) }), grain: 0 };
  const top = m.shoulderY;

  // the tumbler: a fat egg, round at the bottom, weighted with a brass band, dipped in enamel to the chest
  const egg = new Profile([[-0.42, 0], [-0.37, 0.2], [-0.25, 0.3], [-0.1, 0.315], [0.05, 0.285], [0.2, 0.22], [0.32, 0.15], [0.42, 0.09], [0.47, 0.06]], u);
  w.put(b.torso, w.oak, turn(egg, 26, 3));
  w.put(b.torso, w.team, coat(egg, k(-0.28 * u), (a) => (0.24 + 0.02 * Math.sin(a * 3 + 0.5) + 0.01 * Math.sin(a * 8)) * u, 0.012 * u, 28, 8));
  w.put(b.torso, w.brass, coat(egg, k(-0.33 * u), k(-0.28 * u), 0.018 * u, 26, 1));
  // two braces over the shoulders, a big ivory patch sewn on the belly
  for (const x of [-1, 1]) {
    w.put(b.torso, w.walnut, stroke(egg, [[x * 0.1 * u, 0.2 * u], [x * 0.095 * u, 0.33 * u], [x * 0.08 * u, 0.44 * u]], k(0.04 * u), 0.016 * u, 0.25 * u, 8));
    w.put(b.torso, w.walnut, stroke(egg, [[Math.PI * 0.25 * u - x * 0.1 * u, 0.2 * u], [Math.PI * 0.25 * u - x * 0.095 * u, 0.33 * u], [Math.PI * 0.25 * u - x * 0.08 * u, 0.44 * u]], k(0.04 * u), 0.016 * u, 0.25 * u, 8));
    w.ball(b.torso, w.brass, 0.022 * u, x * 0.1 * u, 0.2 * u, egg.r(0.2 * u) + 0.016 * u, 8);
  }
  const patch: Pt[] = [[-0.075, -0.06], [0.07, -0.07], [0.08, 0.06], [-0.07, 0.07]].map(([x, y]): Pt => [x * u, y * u]);
  const pM = at(0.06 * u, 0.04 * u, egg.r(0.04 * u) + 0.01 * u, -0.05, 0.22, 0.12);
  w.put(b.torso, w.ivory, plate(patch, 0.02 * u, 0.008 * u, (x, y) => -(x * x + y * y) * 2 / u), pM);
  for (const [x0, y0, x1, y1] of [[-0.07, -0.05, -0.07, 0.05], [0.07, -0.06, 0.07, 0.05]]) w.put(b.torso, w.ink, tube(line3(x0 * u, y0 * u, x1 * u, y1 * u, 0.012 * u), k(0.006 * u), 5), pM);
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.7, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  const lr = sides(ctx);
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.07 * u, 0.06 * u, w.maple, w.walnut, 0.08 * u);
    // rolled-up sleeves
    w.put(s.sh, w.ivory, turn(new Profile([[-0.13, 0.085], [-0.1, 0.1], [-0.02, 0.1], [0.04, 0.07], [0.07, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    w.limb(s.el, m.foreArm, 0.068 * u, 0.06 * u, w.maple, w.walnut, 0.07 * u);
    w.fist(s.ha, 0.085 * u, s.sx, w.maple);
    // the egg hides the thighs; stubby shins in thick socks and round clogs
    w.limb(s.hp, m.thigh, 0.08 * u, 0.07 * u, w.walnut, w.walnut, 0.08 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.075 * u, 0.068 * u, w.maple, w.walnut, 0.08 * u);
    w.put(s.kn, w.ivory, coat(sh, (a) => -m.shin * (0.8 + 0.02 * Math.sin(a * 3)), (a) => -m.shin * (0.45 + 0.03 * Math.sin(a * 4)), 0.012 * u, 14, 3));
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.12 * u, w.walnut, w.oak);
  }

  // head: a big round bead, all scowl, under an acorn-cup cap
  const hu = u * 1.35;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.06, 0.165], [0.14, 0.185], [0.22, 0.165], [0.3, 0.09], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  const pc = sides(ctx)[0].sx;
  for (const x of [-1, 1]) {
    // a thick brow knitted down to the nose, slit eyes under it
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.148], [x * 0.06, 0.168], [x * 0.115, 0.178]]), leaf(0.04 * hu), e, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1313 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.032, 0.13], [x * 0.06, 0.134], [x * 0.088, 0.13]]), leaf(0.018 * hu), e, rx, 8)));
    if (x !== pc) w.put(b.neck, w.rouge, blob(head, x * 0.115 * hu, 0.09 * hu, 0.03 * hu, 0.022 * hu, e * 0.7, rx));
  }
  // a stubborn downturned mouth and a round nose
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.045], [-0.02, 0.06], [0.02, 0.06], [0.05, 0.045]]), leaf(0.02 * hu), e, rx, 10));
  w.put(b.neck, w.rouge, blob(head, 0, 0.098 * hu, 0.024 * hu, 0.022 * hu, e * 1.8, rx));
  // the sticking plaster, crossed, on one cheek
  w.put(b.neck, w.ivory, stroke(head, F([[pc * 0.045, 0.06], [pc * 0.12, 0.12]]), k(0.036 * hu), e * 1.6, rx, 6));
  w.put(b.neck, w.ivory, stroke(head, F([[pc * 0.045, 0.12], [pc * 0.12, 0.06]]), k(0.036 * hu), e * 2.1, rx, 6));
  w.put(b.neck, w.rouge, blob(head, pc * 0.082 * hu, 0.09 * hu, 0.012 * hu, 0.012 * hu, e * 2.8, rx));
  // the acorn cup, worn low, with its stalk
  const cap = new Profile([[0.0, 0.2], [0.02, 0.215], [0.06, 0.205], [0.1, 0.17], [0.13, 0.11], [0.14, 0.06], [0.145, 0]], hu);
  const capM = at(0, 0.19 * hu, -0.02 * hu, -0.18, 0, 0.1);
  w.put(b.neck, w.oak, turn(cap, 24, 2), capM);
  for (const y of [0.025, 0.06, 0.095]) w.put(b.neck, w.walnut, coat(cap, k(y * hu), k((y + 0.014) * hu), 0.005 * hu, 24, 1), capM);
  w.put(b.neck, w.walnut, tube([new Vector3(0, 0.14 * hu, 0), new Vector3(0.01 * hu, 0.2 * hu, 0), new Vector3(0.04 * hu, 0.23 * hu, 0)], (t) => (0.022 - t * 0.008) * hu, 6, 6), capM);

  // the skillet: a copper pan with an enamel wall, a walnut handle, an egg frying in it
  const sx = lr[1].sx;
  const L = 0.46 * u, R = 0.26 * u * 1.2;
  const grip = frame(new Vector3(sx * 0.5, 1, 0.25), new Vector3(0, 0.5, 1), new Vector3(0, 0, 0));
  const handle = new Profile([[-0.1, 0], [-0.09, 0.03], [-0.06, 0.035], [0.1, 0.03], [0.36, 0.026], [0.4, 0.032], [0.46, 0.03]], u);
  w.put(b.rightHand, w.walnut, turn(handle, 10, 2), grip);
  w.put(b.rightHand, w.brass, coat(handle, k(0.38 * u), k(0.46 * u), 0.008 * u, 10, 1), grip);
  w.put(b.rightHand, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return new Vector3(Math.sin(a) * 0.035 * u, -0.13 * u + Math.cos(a) * 0.035 * u, 0); }), k(0.008 * u), 5), grip);
  // the pan itself: axis along the frame's +Z, the cooking side facing out
  const pan = new Profile([[-0.03, 0.2], [-0.02, 0.225], [0.0, 0.24], [0.04, 0.255], [0.055, 0.26], [0.06, 0.25]], u);
  const panM = Matrix.Scaling(1.2, 1.2, 1.2).multiply(at(0, 0, 0, Math.PI / 2)).multiply(Matrix.Translation(0, L + R * 0.95, 0)).multiply(grip);
  w.put(b.rightHand, w.brass, turn(pan, 28, 2), panM);
  w.put(b.rightHand, w.team, coat(pan, k(-0.022 * u), k(0.035 * u), 0.008 * u, 28, 3), panM);
  w.put(b.rightHand, w.brass, turn(new Profile([[0.05, 0.225], [0.064, 0.225]], u), 28, 1), panM);
  w.put(b.rightHand, w.walnut, coat(pan, k(0.054 * u), k(0.06 * u), 0.002 * u, 28, 1), panM);
  // the egg: a wobbly white and a fat yolk
  const white: Pt[] = Array.from({ length: 14 }, (_, j): Pt => { const a = (j / 14) * Math.PI * 2, r = (0.15 + 0.025 * Math.sin(a * 3 + 1) + 0.015 * Math.sin(a * 5)) * u; return [Math.cos(a) * r + 0.02 * u, Math.sin(a) * r]; });
  w.put(b.rightHand, w.ivory, plate(white, 0.024 * u, 0.01 * u), Matrix.RotationX(-Math.PI / 2).multiply(at(0, 0.07 * u, 0)).multiply(panM));
  w.put(b.rightHand, yolk, turn(new Profile([[0, 0.065], [0.03, 0.06], [0.055, 0.03], [0.065, 0]], u), 14, 2), at(0.01 * u, 0.075 * u, 0.01 * u).multiply(panM));

  w.finish();
}

function line3(x0: number, y0: number, x1: number, y1: number, z: number): Vector3[] {
  return [new Vector3(x0, y0, z), new Vector3(x1, y1, z)];
}

const design: UnitDesign = { build: halfling };
export default design;
