import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, DEG, Profile, turn, coat, tube, plate, stroke, blob, at, held, grid, facing, thin, Workshop, k, leaf, tail, sides } from "../shop";

// The captain: the man at the helm, who brought the helm with him. A tall, grand commander in a long team-enamel
// greatcoat with brass buttons, gold-fringed epaulettes and an admiral's peaked cap, with the ship's great wheel strapped
// to his back so its spokes and handles fan out round his head and shoulders like a sunburst. A curled moustache and a
// brass monocle. In his right hand a broad curved sabre whose back edge is carved into rolling waves, with a brass shell
// guard; in his left a long brass sea-service pistol, held out and cocked.

/** The game's own prop node under a hand (scale undone, so its frame is in metres), with the hand's origin in that frame */

/** The workshop's turned limb, cut with fewer facets */
function limb(w: Workshop, joint: TransformNode, len: number, r0: number, r1: number, s: Stain, ball: Stain, ballR = r0): Profile {
  w.ball(joint, ball, ballR, 0, 0, 0, 8);
  const cap = new Profile([[-ballR * 1.12, 0], [-ballR * 0.98, ballR * 0.3], [ballR * 0.98, ballR * 0.3], [ballR * 1.12, 0]]);
  w.put(joint, w.brass, turn(cap, 6, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
  const f = new Profile([
    [-len + r1 * 0.45, r1 * 0.62], [-len + r1 * 0.8, r1 * 0.95], [-len + r1 * 1.25, r1 * 0.98], [-len + r1 * 1.45, r1 * 0.74],
    [-len * 0.45, (r0 + r1) * 0.5], [-len * 0.28, r0 * 0.98], [-ballR * 0.72, r0 * 0.72], [-ballR * 0.5, r0 * 0.6],
  ]);
  w.put(joint, s, turn(f, 9, 1));
  w.put(joint, w.walnut, coat(f, k(-len * 0.35), k(-len * 0.31), 0.005 * w.u, 10, 1));
  return f;
}

function nodeFrame(ctx: DesignContext, name: string, hand: TransformNode, fallback: Matrix) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === name && n.parent === hand);
  if (!node) return { node: hand, G: fallback, hand: Vector3.TransformCoordinates(Vector3.Zero(), Matrix.Invert(fallback)) };
  const g = 1 / node.scaling.y;
  const inv = Matrix.Invert(Matrix.Compose(node.scaling, node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation), node.position));
  return { node, G: Matrix.Scaling(g, g, g), hand: Vector3.TransformCoordinates(Vector3.Zero(), inv).scale(node.scaling.y) };
}

/** A wall turned round only part of the way, open across the front */
function wall(f: Profile, open: number, inset: number, seg = 14): Geo {
  const a0 = open, a1 = Math.PI * 2 - open;
  const ys = thin(f.rows(3).map((y): Pt => [y, f.r(y)]));
  const rows = ys.map(([y, r]) => Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg, q = Math.max(0, r - inset); return new Vector3(Math.sin(a) * q, y, Math.cos(a) * q); }));
  return facing(grid(rows, false), (x, _y, z) => (inset > 0 ? [-x, 0, -z] : [x, 0, z]));
}

function captain(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the greatcoat: a deep chest, enamel all over, an ivory waistcoat down the front
  const ch = new Profile([[-0.1 * u, 0.2 * u], [0, 0.215 * u], [0.15 * u, 0.24 * u], [top - 0.12 * u, 0.25 * u], [top - 0.03 * u, 0.22 * u], [top + 0.04 * u, 0.15 * u], [top + 0.08 * u, 0.08 * u]]);
  w.put(b.torso, w.oak, turn(ch, 20, 2));
  w.put(b.torso, w.team, coat(ch, k(-0.08 * u), k(top + 0.05 * u), 0.01 * u, 20, 5));
  const rxC = 0.24 * u;
  w.put(b.torso, w.ivory, stroke(ch, [[0, top + 0.03 * u], [0, top * 0.5], [0, -0.02 * u]], (t) => (0.15 - 0.05 * t) * u, 0.02 * u, rxC, 8));
  // two rows of brass buttons down the lapels
  for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) {
    const y = (0.06 + j * 0.13) * u, a = sx * (0.1 * u + j * 0.006 * u) / rxC, r = ch.r(y) + 0.022 * u;
    w.ball(b.torso, w.brass, 0.024 * u, Math.sin(a) * r, y, Math.cos(a) * r, 6);
  }
  // a broad belt with a big brass buckle
  w.put(b.torso, w.leather, coat(ch, k(-0.07 * u), k(-0.02 * u), 0.024 * u, 24, 1));
  w.put(b.torso, w.brass, plate([[-0.07, -0.05], [0.07, -0.05], [0.07, 0.05], [-0.07, 0.05]].map(([x, y]): Pt => [x * u, y * u]), 0.03 * u, 0.012 * u), at(0, -0.045 * u, ch.r(-0.045 * u) + 0.03 * u));
  w.put(b.torso, w.leather, plate([[-0.035, -0.025], [0.035, -0.025], [0.035, 0.025], [-0.035, 0.025]].map(([x, y]): Pt => [x * u, y * u]), 0.04 * u, 0.006 * u), at(0, -0.045 * u, ch.r(-0.045 * u) + 0.032 * u));
  // the long coat skirts, open at the front, lined in ivory, a brass hem
  const drop = m.hipY * 0.62;
  const skirt = new Profile([[-drop, 0.34 * u], [-drop * 0.6, 0.3 * u], [-drop * 0.25, 0.25 * u], [0.0, 0.22 * u], [0.05 * u, 0.21 * u]]);
  w.put(b.hip, w.team, wall(skirt, 32 * DEG, 0));
  w.put(b.hip, w.ivory, wall(skirt, 32 * DEG, 0.018 * u));
  w.put(b.hip, w.brass, wall(new Profile([[-drop - 0.005 * u, 0.345 * u], [-drop + 0.03 * u, 0.335 * u]]), 32 * DEG, -0.006 * u));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.15, 0], [-0.1, 0.16], [0.0, 0.2], [0.05, 0.19]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.07 * u], [-m.shoulderX * 0.7, 0.085 * u], [0, 0.075 * u], [m.shoulderX * 0.7, 0.085 * u], [m.shoulderX, 0.07 * u]]);
  w.put(b.torso, w.team, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the ship's wheel strapped on his back, standing up behind his head
  const wy = m.torso + 0.02 * u, wz = -0.3 * u, R = 0.44 * u;
  const W = (x: number, y: number) => new Vector3(x, wy + y, wz);
  const rim: Vector3[] = Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return W(Math.cos(a) * R, Math.sin(a) * R); });
  w.put(b.torso, w.team, tube(rim, k(0.04 * u), 6));
  for (const rr of [R - 0.045 * u, R + 0.045 * u]) w.put(b.torso, w.brass, tube(Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return W(Math.cos(a) * rr, Math.sin(a) * rr); }), k(0.012 * u), 4));
  const knob = new Profile([[0, 0.03], [0.03, 0.042], [0.08, 0.032], [0.12, 0.045], [0.155, 0.04], [0.17, 0]], u);
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2 + Math.PI / 8, c = Math.cos(a), s = Math.sin(a);
    w.put(b.torso, w.walnut, tube([W(c * 0.1 * u, s * 0.1 * u), W(c * R, s * R)], k(0.022 * u), 6));
    w.put(b.torso, w.maple, turn(knob, 6, 1), at(c * (R + 0.02 * u), wy + s * (R + 0.02 * u), wz, 0, 0, a - Math.PI / 2));
  }
  // the hub, and the axle that pegs it to his back
  w.put(b.torso, w.brass, turn(new Profile([[-0.05, 0.08], [-0.03, 0.12], [0.03, 0.12], [0.05, 0.06], [0.07, 0]], u), 16, 2), at(0, wy, wz, -Math.PI / 2));
  w.put(b.torso, w.walnut, tube([new Vector3(0, wy - 0.06 * u, wz + 0.02 * u), new Vector3(0, top - 0.02 * u, -ch.r(top - 0.02 * u) + 0.03 * u)], k(0.04 * u), 8));

  for (const s of lr) {
    limb(w, s.sh, m.upperArm, 0.07 * u, 0.06 * u, w.maple, w.walnut, 0.08 * u);
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.98, 0.072 * u], [-m.upperArm * 0.5, 0.08 * u], [-0.01 * u, 0.088 * u], [0.05 * u, 0.06 * u]]), 12, 1));
    // the epaulette: a brass dish with a fringe of brass beads
    const ep = new Profile([[-0.02, 0.13], [0.0, 0.14], [0.03, 0.12], [0.05, 0.06], [0.06, 0]], u);
    const epM = at(s.sx * 0.03 * u, 0.04 * u, 0, 0, 0, -s.sx * 0.3);
    w.put(s.sh, w.brass, turn(ep, 12, 2), epM);
    for (let j = 0; j < 5; j++) {
      const a = (j / 5 - 0.5) * Math.PI * 1.1 + (s.sx > 0 ? Math.PI / 2 : -Math.PI / 2);
      const p = Vector3.TransformCoordinates(new Vector3(Math.sin(a) * 0.135 * u, -0.05 * u, Math.cos(a) * 0.135 * u), epM);
      w.ball(s.sh, w.brass, 0.028 * u, p.x, p.y + 0.02 * u, p.z, 6);
    }
    const fa = limb(w, s.el, m.foreArm, 0.064 * u, 0.056 * u, w.maple, w.walnut, 0.068 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.55), k(-0.01 * u), 0.012 * u, 12, 2));
    // turned-back ivory cuffs with brass bands
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.55), 0.026 * u, 14, 2));
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.6), k(-m.foreArm * 0.56), 0.03 * u, 14, 1));
    w.fist(s.ha, 0.075 * u, s.sx, w.ivory);
    // white breeches, tall black boots with brass-turned tops
    limb(w, s.hp, m.thigh, 0.085 * u, 0.072 * u, w.ivory, w.walnut, 0.09 * u);
    const sh = limb(w, s.kn, m.shin - 0.05 * u, 0.074 * u, 0.066 * u, w.maple, w.walnut, 0.076 * u);
    w.put(s.kn, w.ink, coat(sh, k(-m.shin * 0.95), k(-0.02 * u), 0.02 * u, 12, 2));
    w.put(s.kn, w.ink, turn(new Profile([[-0.07 * u, 0.09 * u], [-0.02 * u, 0.1 * u], [0.03 * u, 0.1 * u], [0.04 * u, 0.09 * u]]), 14, 1));
    w.put(s.kn, w.brass, turn(new Profile([[-0.07 * u, 0.098 * u], [-0.05 * u, 0.103 * u]]), 14, 1));
    w.clog(s.kn, 0.1 * u, 0.17 * u, 0.09 * u, w.ink, w.walnut);
  }

  // ---- head: a long proud face, a curled moustache and a brass monocle
  const hu = u * 1.08;
  const head = new Profile([[-0.06, 0], [-0.04, 0.1], [0.03, 0.15], [0.14, 0.155], [0.24, 0.14], [0.3, 0.09], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 2));
  w.put(b.neck, w.ivory, turn(new Profile([[-0.07, 0.11], [-0.02, 0.15], [0.03, 0.13]], u), 16, 1));
  const rx = 0.15 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // a lofty brow, a narrowed eye
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.19], [x * 0.065, 0.205], [x * 0.11, 0.2]]), leaf(0.028 * hu), e, rx, 8));
    w.part(b.neck, "eyes", new Vector3(0, 0.1603 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.035, 0.16], [x * 0.062, 0.163], [x * 0.09, 0.158]]), leaf(0.016 * hu), e, rx, 8)));
    // the moustache: two fat ink sweeps curling up at the tips
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.0, 0.098], [x * 0.05, 0.088], [x * 0.1, 0.096], [x * 0.13, 0.125], [x * 0.115, 0.145]]), tail(0.045 * hu), e * 1.4, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.105 * hu, 0.12 * hu, 0.022 * hu, 0.018 * hu, e * 0.7, rx));
  }
  // a pointed goatee and the nose
  w.put(b.neck, w.ink, stroke(head, F([[0, 0.062], [0, 0.03], [0.0, -0.01]]), (t) => (0.04 - 0.032 * t) * hu, e * 1.6, rx, 8));
  w.ball(b.neck, w.maple, 0.03 * hu, 0, 0.125 * hu, head.r(0.125 * hu) + 0.008 * hu, 8);
  // the monocle: a brass ring round one eye, a brass chain to the collar
  const sxM = lr[1].sx, mo = new Vector3(Math.sin((sxM * 0.062 * hu) / rx) * (head.r(0.162 * hu) + 0.012 * hu), 0.162 * hu, Math.cos((sxM * 0.062 * hu) / rx) * (head.r(0.162 * hu) + 0.012 * hu));
  const ringPts = Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return new Vector3(Math.cos(a) * 0.042 * hu, Math.sin(a) * 0.042 * hu, 0); });
  w.put(b.neck, w.brass, tube(ringPts, k(0.009 * hu), 5), at(mo.x, mo.y, mo.z, 0, sxM * 0.4));
  w.put(b.neck, w.brass, tube([mo.add(new Vector3(sxM * 0.03 * hu, -0.03 * hu, 0)), mo.add(new Vector3(sxM * 0.06 * hu, -0.1 * hu, -0.01 * hu)), new Vector3(sxM * 0.1 * hu, -0.05 * hu, 0.08 * hu)], k(0.005 * hu), 4, 8));
  // the admiral's cap: a wide enamel crown, brass band, walnut peak, a brass star badge
  const capP = new Profile([[0, 0.16], [0.03, 0.17], [0.06, 0.2], [0.09, 0.225], [0.11, 0.215], [0.12, 0]], hu);
  const capM = at(0, 0.24 * hu, -0.01 * hu, -0.08);
  w.put(b.neck, w.team, turn(capP, 18, 2), capM);
  w.put(b.neck, w.brass, coat(capP, k(0.0), k(0.035 * hu), 0.006 * hu, 18, 1), capM);
  w.put(b.neck, w.ivory, coat(capP, k(0.082 * hu), k(0.098 * hu), 0.006 * hu, 18, 1), capM);
  const peak: Pt[] = Array.from({ length: 13 }, (_, j): Pt => { const a = Math.PI * (j / 12); return [Math.cos(a) * 0.15 * hu, Math.sin(a) * 0.09 * hu]; });
  w.put(b.neck, w.ink, plate(peak, 0.014 * hu, 0.005 * hu), at(0, 0.005 * hu, 0.1 * hu, Math.PI / 2 + 0.25).multiply(capM));
  const star: Pt[] = Array.from({ length: 10 }, (_, j): Pt => { const a = (j / 10) * Math.PI * 2 + Math.PI / 2, r = (j % 2 ? 0.022 : 0.05) * hu; return [Math.cos(a) * r, Math.sin(a) * r]; });
  w.put(b.neck, w.brass, plate(star, 0.016 * hu, 0.005 * hu), at(0, 0.075 * hu, capP.r(0.075 * hu) + 0.012 * hu, -0.1).multiply(capM));

  // ---- right hand: the wave sabre, on the game's own `blade` node (blade up its +Y, curving to +X, guard at -0.6 m), slid
  // along it until the middle of its grip is where the fist holds the node
  const sw = nodeFrame(ctx, "blade", b.rightHand, Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(0, 0, 0.62)));
  const SG = Matrix.Translation(0, sw.hand.y + 0.715, 0).multiply(sw.G);
  const sab: Pt[] = [];
  const cx = (t: number) => 0.11 * t * t, wd = (t: number) => 0.085 * (1 - 0.35 * t);
  for (let j = 0; j <= 12; j++) { const t = j / 12; sab.push([cx(t) + wd(t) / 2, -0.58 + 0.96 * t]); }
  sab.push([cx(1) + 0.035, 0.44]);
  // the back edge: rolling waves from the tip back to the guard
  for (let j = 18; j >= 0; j--) { const t = j / 18; sab.push([cx(t) - wd(t) / 2 - 0.03 * Math.abs(Math.sin(t * Math.PI * 4.5)) * (0.5 + 0.5 * t), -0.58 + 0.96 * t]); }
  w.put(sw.node, w.pewter, plate(sab, 0.024, 0.008), SG);
  // a team-enamel blood groove inlaid near the back
  const grooveP: Pt[] = [];
  for (let j = 0; j <= 8; j++) { const t = 0.05 + j * 0.07; grooveP.push([cx(t) - wd(t) * 0.12, -0.58 + 0.96 * t]); }
  for (let j = 8; j >= 0; j--) { const t = 0.05 + j * 0.07; grooveP.push([cx(t) - wd(t) * 0.38, -0.58 + 0.96 * t]); }
  w.put(sw.node, w.team, plate(grooveP, 0.03, 0.006), SG);
  // the scallop-shell guard, flat across the blade, ribbed
  const shell: Pt[] = Array.from({ length: 14 }, (_, j): Pt => { const a = (j / 14) * Math.PI * 2; const r = 0.1 + 0.012 * Math.cos(a * 9); return [Math.cos(a) * r, Math.sin(a) * r * 0.75]; });
  w.put(sw.node, w.brass, plate(shell, 0.024, 0.009), at(0.012, -0.6, 0, Math.PI / 2).multiply(SG));
  w.put(sw.node, w.brass, turn(new Profile([[-0.04, 0], [-0.02, 0.045], [0.02, 0.04], [0.035, 0]]), 10, 1), at(0, -0.6, 0).multiply(SG));
  // the grip through the fist, a brass pommel and a knuckle bow
  const grip = new Profile([[-0.82, 0.03], [-0.8, 0.034], [-0.64, 0.03], [-0.61, 0.034]]);
  w.put(sw.node, w.ink, turn(grip, 10, 2), SG);
  for (let j = 0; j < 3; j++) w.put(sw.node, w.brass, coat(grip, k(-0.79 + j * 0.045), k(-0.78 + j * 0.045), 0.004, 10, 1), SG);
  w.put(sw.node, w.brass, turn(new Profile([[-0.89, 0], [-0.87, 0.04], [-0.84, 0.045], [-0.82, 0.03]]), 10, 2), SG);
  w.put(sw.node, w.brass, tube([new Vector3(0.1, -0.6, 0), new Vector3(0.11, -0.7, 0), new Vector3(0.07, -0.81, 0), new Vector3(0.0, -0.84, 0)], k(0.012), 5, 10), SG);

  // ---- left hand: the long sea-service pistol, on the game's own `flintlock` node (barrel up its +Y at z -0.117 m,
  // the mouth at 0.51 m), swung outward so it shows its side from the front
  const lh = lr[0];
  const pf = nodeFrame(ctx, "flintlock", lh.ha, Matrix.RotationX(1.16).multiply(Matrix.Translation(0.05, 0.16, 0.32)));
  const h = pf.hand;
  const PG = Matrix.Translation(-h.x, -h.y, -h.z).multiply(Matrix.RotationZ(-lh.sx * 0.55)).multiply(Matrix.Translation(h.x, h.y, h.z)).multiply(pf.G);
  const bz = -0.117, my = 0.51;
  const brl = new Profile([[0.0, 0.032], [0.06, 0.028], [my - 0.1, 0.024], [my - 0.05, 0.03], [my - 0.015, 0.044], [my, 0.042]]);
  w.put(pf.node, w.brass, turn(brl, 8, 1), Matrix.Translation(0, 0, bz).multiply(PG));
  w.put(pf.node, w.ink, turn(new Profile([[my - 0.04, 0], [my - 0.02, 0.026], [my + 0.002, 0.03], [my + 0.003, 0]]), 8, 1), Matrix.Translation(0, 0, bz).multiply(PG));
  w.put(pf.node, w.team, coat(brl, k(0.2), k(0.26), 0.008, 10, 1), Matrix.Translation(0, 0, bz).multiply(PG));
  // the walnut stock under the barrel, running back into the grip that curls down through the fist
  w.put(pf.node, w.walnut, tube([new Vector3(0, my - 0.12, bz + 0.03), new Vector3(0, 0.1, bz + 0.035), new Vector3(0, -0.02, bz + 0.02)], k(0.03), 8), PG);
  const end = h.add(new Vector3(0, -0.09, 0.05));
  w.put(pf.node, w.walnut, tube([new Vector3(0, -0.02, bz + 0.02), new Vector3(0, -0.05, (bz + h.z) / 2), h, end], (t) => 0.034 + 0.014 * t, 8, 10), PG);
  w.put(pf.node, w.brass, turn(new Profile([[-0.035, 0], [-0.01, 0.052], [0.02, 0.046], [0.035, 0]]), 10, 2), at(end.x, end.y - 0.02, end.z, 0.45).multiply(PG));
  // the lock plate and a big cocked hammer, the trigger guard
  for (const sx of [-1, 1]) w.put(pf.node, w.brass, plate([[-0.05, -0.022], [0.05, -0.022], [0.05, 0.022], [-0.05, 0.022]], 0.02, 0.006), at(sx * 0.03, 0.03, bz + 0.01, 0, sx * Math.PI / 2, Math.PI / 2).multiply(PG));
  w.put(pf.node, w.ink, tube([new Vector3(0, -0.0, bz - 0.03), new Vector3(0, -0.05, bz - 0.08), new Vector3(0, -0.02, bz - 0.12)], (t) => 0.016 - 0.005 * t, 5, 6), PG);
  w.put(pf.node, w.brass, tube([new Vector3(0, 0.05, bz + 0.06), new Vector3(0, 0.0, bz + 0.1), new Vector3(0, -0.06, bz + 0.07)], k(0.008), 4, 6), PG);

  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.15, headSize: 1.05 }, build: captain };
export default design;
