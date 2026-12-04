import { Color3, Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, ballGeo } from "../shop";

// The blowdarter: a poison dart frog. A squat little tree frog stood up on two legs, his back dipped in glossy team
// enamel and splashed with venom-green spots, a bare maple belly, a wide flat head with two bulging eye-bumps and
// a throat sac puffed out like a ball. He puffs through a jointed reed pipe with a brass mouthpiece and a team-enamel
// flared muzzle, a green drip hanging off the end; a bandolier of green-tipped darts crosses his chest and a venom
// gourd hangs at his hip. Fragile: thin arms, all head and feet.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The game's own blowgun node in the right hand (scaled; the pipe runs up its +Y, mouth end at -0.297, muzzle at 0.327) */
function pipeFrame(ctx: DesignContext, hand: TransformNode): { node: TransformNode; G: Matrix; mouth: number; muzzle: number } {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "blowgun" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.RotationX(0.76).multiply(Matrix.Translation(0.048, 0.114, 0.171)), mouth: -0.475, muzzle: 0.523 };
  const g = 1 / node.scaling.y;
  return { node, G: Matrix.Scaling(g, g, g), mouth: -0.297 * node.scaling.y, muzzle: 0.327 * node.scaling.y };
}

function blowdarter(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const ls = sides(ctx)[0].sx;
  const venom: Stain = { mat: ctx.mat("wood", new Color3(0.62, 1, 0.05), { roughness: 0.2, emissive: new Color3(0.2, 0.36, 0.0) }), grain: 0 };

  // a squat pear of a body: team enamel back and sides, a bare maple belly, venom spots
  const bod = new Profile([[-0.14, 0.12], [-0.08, 0.16], [0.03, 0.165], [0.15, 0.14], [0.26, 0.11], [0.34, 0.08], [0.4, 0.05], [0.44, 0.04]], u);
  w.put(b.torso, w.maple, turn(bod, 22, 3));
  w.put(b.torso, w.team, coat(bod, (a) => (-0.12 + 0.015 * Math.sin(a * 4)) * u, (a) => (0.38 + 0.012 * Math.sin(a * 5)) * u, 0.011 * u, 28, 9));
  const rb = 0.16 * u;
  w.put(b.torso, w.ivory, blob(bod, 0, 0.1 * u, 0.12 * u, 0.2 * u, 0.02 * u, rb, 0.05, 2));
  // the poison pattern: venom-green spots, each ringed in ink
  for (const [x, y, r] of [[1.6, 0.25, 0.035], [2.5, 0.1, 0.045], [3.2, 0.28, 0.03], [3.9, 0.05, 0.04], [4.6, 0.22, 0.035], [2.9, -0.06, 0.03], [3.6, 0.17, 0.025], [1.2, 0.02, 0.03], [5.0, 0.0, 0.03]]) {
    w.put(b.torso, w.ink, blob(bod, x * rb, y * u, r * u * 1.45, r * u * 1.35, 0.016 * u, rb, 0.15, x));
    w.put(b.torso, venom, blob(bod, x * rb, y * u, r * u, r * u * 0.9, 0.021 * u, rb, 0.15, x));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.07, 0.12], [0.02, 0.14], [0.05, 0.12]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [-m.shoulderX * 0.7, 0.044 * u], [0, 0.044 * u], [m.shoulderX * 0.7, 0.044 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, w.team, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the dart bandolier: a leather strap over one shoulder, a row of darts stuck in it, ivory fluff and green tips
  const strap = [V(ls * 0.12 * u, top + 0.02 * u, -0.06 * u), V(ls * 0.1 * u, top + 0.0 * u, 0.08 * u), V(0, 0.2 * u, bod.r(0.2 * u) + 0.016 * u), V(-ls * 0.1 * u, 0.02 * u, bod.r(0.02 * u) + 0.012 * u), V(-ls * 0.16 * u, -0.06 * u, -0.02 * u)];
  w.put(b.torso, w.leather, tube(strap, k(0.016 * u), 6, 24));
  for (let j = 0; j < 5; j++) {
    const t = 0.18 + j * 0.13;
    const y = top - t * (top + 0.04 * u) * 1.05, x = ls * (0.12 - t * 0.25) * u;
    const p = V(x, y, bod.r(y) + 0.02 * u);
    w.put(b.torso, w.oak, tube([p.add(V(0, -0.05 * u, 0)), p.add(V(0, 0.07 * u, 0.01 * u))], k(0.006 * u), 4));
    w.put(b.torso, venom, ballGeo(0.012 * u, 6), at(p.x, p.y - 0.055 * u, p.z, 0, 0, 0, 1, 1.8, 1));
    w.put(b.torso, w.ivory, ballGeo(0.022 * u, 8), at(p.x, p.y + 0.08 * u, p.z + 0.01 * u, 0, 0, 0, 1, 1.4, 1));
  }
  // the venom gourd at his hip, a cork stopper, a drip running down
  const gourd = new Profile([[0, 0], [0.02, 0.05], [0.06, 0.06], [0.1, 0.03], [0.13, 0.03], [0.16, 0.04], [0.2, 0.0]], u);
  const gM = at(ls * 0.17 * u, -0.17 * u, 0.04 * u, 0, 0, -ls * 0.2);
  w.put(b.torso, venom, turn(gourd, 14, 2), gM);
  w.put(b.torso, w.oak, turn(new Profile([[0.19, 0.03], [0.23, 0.032], [0.24, 0]], u), 8, 1), gM);
  w.put(b.torso, w.ivory, stroke(gourd, [[-0.02 * u, 0.05 * u], [0.02 * u, 0.02 * u]], k(0.008 * u), 0.004 * u, 0.06 * u, 4), gM);
  w.put(b.torso, w.ivory, stroke(gourd, [[0.02 * u, 0.05 * u], [-0.02 * u, 0.02 * u]], k(0.008 * u), 0.004 * u, 0.06 * u, 4), gM);
  w.put(b.torso, w.leather, tube([V(ls * 0.15 * u, 0.02 * u, 0.08 * u), Vector3.TransformCoordinates(V(0, 0.2 * u, 0), gM)], k(0.007 * u), 4));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.034 * u, 0.028 * u, w.maple, w.walnut, 0.046 * u);
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.5, 0.04 * u], [-0.02 * u, 0.05 * u], [0.045 * u, 0.03 * u]]), 12, 1));
    w.put(s.sh, venom, blob(new Profile([[-0.3, 0.045], [0, 0.05]], u), s.sx * 0.0, -0.1 * u, 0.018 * u, 0.018 * u, 0.006 * u, 0.045 * u), at(0, 0, 0, 0, s.sx * 1.2, 0));
    w.limb(s.el, m.foreArm, 0.032 * u, 0.028 * u, w.maple, w.walnut, 0.036 * u);
    // frog hands: a fist with round sticky finger-pads
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    for (const [x, z] of [[-0.03, 0.07], [0.0, 0.08], [0.03, 0.07]]) w.ball(s.ha, w.maple, 0.017 * u, x * u, -0.06 * u, z * u * 0.5, 8);
    // fat frog thighs, thin shins, enamel on the thighs with a venom spot
    const th = w.limb(s.hp, m.thigh, 0.075 * u, 0.045 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.hp, w.team, coat(th, k(-m.thigh * 0.8), k(-0.05 * u), 0.008 * u, 14, 4));
    w.put(s.hp, venom, blob(th, s.sx * 0.0, -m.thigh * 0.4, 0.025 * u, 0.025 * u, 0.012 * u, 0.06 * u, 0.1, 1), at(0, 0, 0, 0, s.sx * 1.5, 0));
    w.limb(s.kn, m.shin - 0.03 * u, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // big webbed feet: a fan of three long toes with round pads, the web between in enamel
    const y = -m.shin + 0.012 * u;
    for (const a of [-0.45, 0, 0.45]) {
      const ang = a + s.sx * 0.12;
      const tip = V(Math.sin(ang) * 0.21 * u, y, Math.cos(ang) * 0.21 * u + 0.02 * u);
      w.put(s.kn, w.maple, tube([V(0, y + 0.02 * u, 0), tip], (t) => (0.026 - 0.008 * t) * u, 6));
      w.put(s.kn, w.maple, ballGeo(0.03 * u, 8), at(tip.x, tip.y, tip.z, 0, 0, 0, 1, 0.6, 1));
    }
    // the web between the toes: a flat enamel paddle
    w.put(s.kn, w.team, ballGeo(1, 16), at(s.sx * 0.012 * u, y - 0.004 * u, 0.1 * u, 0, s.sx * 0.12, 0, 0.13 * u, 0.018 * u, 0.12 * u));
  }

  // head: wide and flat, two bulging eye-bumps on top, a long grin, the throat sac puffed out under the chin
  const hu = u * 1.22;
  const head = new Profile([[-0.02, 0.08], [0.01, 0.14], [0.06, 0.162], [0.12, 0.155], [0.16, 0.12], [0.185, 0.06], [0.195, 0]], hu);
  const W = 1.42;
  const H = at(0, 0, 0, 0, 0, 0, W, 1, 1);
  w.put(b.neck, w.maple, turn(head, 24, 3), H);
  // enamel over the crown and back of the head, a wavy edge above the grin
  w.put(b.neck, w.team, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.13 + 0.012 * Math.sin(a * 9) : 0.04) * hu, k(0.21 * hu), 0.006 * hu, 32, 6), H);
  for (const [x, y, r] of [[2.3, 0.15, 0.02], [3.4, 0.1, 0.024], [4.2, 0.16, 0.018], [3.0, 0.19, 0.016], [1.8, 0.1, 0.016], [4.7, 0.09, 0.016]]) {
    w.put(b.neck, w.ink, blob(head, x * 0.15 * hu, y * hu, r * 1.45 * hu, r * 1.4 * hu, 0.009 * hu, 0.15 * hu, 0.1, x), H);
    w.put(b.neck, venom, blob(head, x * 0.15 * hu, y * hu, r * hu, r * hu, 0.013 * hu, 0.15 * hu, 0.1, x), H);
  }
  // eye-bumps: big enamel domes with a slit of a half-shut eye on the front of each
  const dh = hu * 1.3;
  const dome = new Profile([[-0.05, 0], [-0.03, 0.045], [0, 0.058], [0.03, 0.045], [0.055, 0]], dh);
  for (const x of [-1, 1]) {
    const dM = at(x * 0.075 * hu * W, 0.16 * hu, 0.045 * hu, 0, x * 0.3, 0);
    w.put(b.neck, w.maple, turn(dome, 14, 3), dM);
    w.put(b.neck, w.team, coat(dome, (a) => (Math.cos(a) > 0.3 ? 0.018 : -0.05) * dh, k(0.055 * dh), 0.004 * dh, 18, 3), dM);
    w.put(b.neck, w.ink, stroke(dome, [[-0.035 * dh, 0.004 * dh], [0, -0.004 * dh], [0.035 * dh, 0.004 * dh]], leaf(0.016 * dh), 0.004 * dh, 0.058 * dh, 8), dM);
    w.put(b.neck, w.ink, stroke(dome, [[-0.035 * dh, 0.024 * dh], [0, 0.03 * dh], [0.035 * dh, 0.026 * dh]], leaf(0.01 * dh), 0.005 * dh, 0.058 * dh, 8), dM);
  }
  // the grin: a long ink line nearly ear to ear, tucked up at the corners
  const rx = 0.155 * hu, e = 0.007 * hu;
  w.put(b.neck, w.ink, stroke(head, [[-0.2 * hu, 0.105 * hu], [-0.1 * hu, 0.085 * hu], [0, 0.08 * hu], [0.1 * hu, 0.085 * hu], [0.2 * hu, 0.105 * hu]], leaf(0.012 * hu), e, rx, 14), H);
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.18 * hu, 0.06 * hu, 0.03 * hu, 0.022 * hu, e * 0.7, rx), H);
  // two nostril dots
  for (const x of [-1, 1]) w.put(b.neck, w.ink, blob(head, x * 0.025 * hu, 0.135 * hu, 0.007 * hu, 0.006 * hu, e, rx), H);
  // the throat sac, puffed round
  w.put(b.neck, w.ivory, ballGeo(0.09 * hu, 14), at(0, 0.02 * hu, 0.075 * hu, 0, 0, 0, 1.15, 0.85, 1));
  w.put(b.neck, w.rouge, blob(new Profile([[-0.09, 0], [0, 0.09], [0.09, 0]], hu), 0, -0.01 * hu, 0.03 * hu, 0.02 * hu, 0.004 * hu, 0.09 * hu), at(0, 0.02 * hu, 0.075 * hu, 0, 0, 0, 1.15, 0.85, 1));

  // the pipe, on the game's own blowgun node so it stays at his lips: a jointed reed with walnut nodes, a brass
  // mouthpiece in his lips, a team-enamel flared muzzle with a green dart poking out and a drip hanging under it
  const P = pipeFrame(ctx, b.rightHand);
  const y0 = P.mouth - 0.04 * u, y1 = P.muzzle;
  w.put(P.node, w.maple, tube([V(0, y0, 0), V(0, y1 - 0.08 * u, 0)], k(0.02 * u), 10), P.G);
  for (let y = y0 + 0.2 * u; y < y1 - 0.12 * u; y += 0.19 * u) w.put(P.node, w.walnut, tube([V(0, y, 0), V(0, y + 0.025 * u, 0)], k(0.026 * u), 10), P.G);
  w.put(P.node, w.brass, turn(new Profile([[y0, 0.018 * u], [y0 + 0.02 * u, 0.03 * u], [y0 + 0.08 * u, 0.028 * u], [y0 + 0.11 * u, 0.022 * u]]), 12, 2), P.G);
  const bell = new Profile([[y1 - 0.1 * u, 0.022 * u], [y1 - 0.06 * u, 0.026 * u], [y1 - 0.02 * u, 0.04 * u], [y1, 0.058 * u], [y1 + 0.006 * u, 0.06 * u]]);
  w.put(P.node, w.team, turn(bell, 14, 3), P.G);
  w.put(P.node, w.ink, turn(new Profile([[y1 - 0.04 * u, 0.0], [y1 + 0.008 * u, 0.048 * u]]), 14, 1), P.G);
  w.put(P.node, venom, tube([V(0, y1 - 0.02 * u, 0), V(0, y1 + 0.06 * u, 0)], (t) => (0.012 - 0.01 * t) * u, 6), P.G);
  w.put(P.node, w.ivory, ballGeo(0.022 * u, 8), at(0, y1 - 0.01 * u, 0, 0, 0, 0, 1, 0.6, 1).multiply(P.G));
  // a venom band and a tied tuft of green feathers near the muzzle
  w.put(P.node, venom, tube([V(0, y1 - 0.2 * u, 0), V(0, y1 - 0.17 * u, 0)], k(0.026 * u), 10), P.G);

  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.1, legLength: 0.82, headSize: 1.1, armLength: 0.95 }, build: blowdarter };
export default design;
