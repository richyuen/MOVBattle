import { Color3, Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides } from "../shop";

// The harpooner: the walking capstan. A big tough deckhand whose whole body is a ship's capstan, the drum dipped in team
// enamel, brass-hooped and wound round and round with hemp line, the bar sockets round its crown. He shoulders a
// stubby launcher with a line reel slung under it, and loaded in its mouth is a spear tipped with a little brass
// anchor, its flukes barbed and swept back. The line runs in a slack loop from the anchor's ring to the reel: what
// it bites, he winds in.
// Built on the game's own `harpoonGun` node in the right hand (scaled 1.6, the barrel up its +Y at z -0.316, the mouth
// at y 0.423, the off-hand grip at y 0.129), so the spear sits where the game fires from.


/** The workshop's turned limb, cut with fewer facets */
function limb(w: Workshop, joint: TransformNode, len: number, r0: number, r1: number, s: Stain, ball: Stain, ballR = r0): Profile {
  w.ball(joint, ball, ballR, 0, 0, 0, 9);
  const cap = new Profile([[-ballR * 1.12, 0], [-ballR * 0.98, ballR * 0.3], [ballR * 0.98, ballR * 0.3], [ballR * 1.12, 0]]);
  w.put(joint, w.brass, turn(cap, 6, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
  const f = new Profile([
    [-len + r1 * 0.45, r1 * 0.62], [-len + r1 * 0.8, r1 * 0.95], [-len + r1 * 1.25, r1 * 0.98], [-len + r1 * 1.45, r1 * 0.74],
    [-len * 0.45, (r0 + r1) * 0.5], [-len * 0.28, r0 * 0.98], [-ballR * 0.72, r0 * 0.72], [-ballR * 0.5, r0 * 0.6],
  ]);
  w.put(joint, s, turn(f, 10, 1));
  w.put(joint, w.walnut, coat(f, k(-len * 0.35), k(-len * 0.31), 0.005 * w.u, 10, 1));
  return f;
}

function gunFrame(ctx: DesignContext, hand: TransformNode) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "harpoonGun" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.RotationX(1.24).multiply(Matrix.Translation(0, 0.18, 0.29)), hand: new Vector3(0, -0.2, 0.2), s: 1.6 };
  const g = 1 / node.scaling.y;
  const inv = Matrix.Invert(Matrix.Compose(node.scaling, node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation), node.position));
  return { node, G: Matrix.Scaling(g, g, g), hand: Vector3.TransformCoordinates(Vector3.Zero(), inv).scale(node.scaling.y), s: node.scaling.y };
}

function harpooner(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const hemp: Stain = { mat: ctx.mat("cloth", new Color3(0.86, 0.66, 0.36), { roughness: 0.85, emissive: new Color3(0.05, 0.035, 0.015) }), grain: 0 };

  // ---- the capstan: a flared foot, a waisted drum wound with line, a broad crown with bar sockets
  const cap = new Profile([[-0.16 * u, 0.25 * u], [-0.13 * u, 0.275 * u], [-0.08 * u, 0.27 * u], [-0.04 * u, 0.22 * u], [0.04 * u, 0.2 * u], [0.2 * u, 0.2 * u], [top - 0.13 * u, 0.22 * u], [top - 0.08 * u, 0.29 * u], [top + 0.02 * u, 0.29 * u], [top + 0.05 * u, 0.22 * u], [top + 0.08 * u, 0.1 * u]]);
  w.put(b.torso, w.oak, turn(cap, 16, 2));
  w.put(b.torso, w.team, coat(cap, (a) => (-0.14 + 0.01 * Math.sin(a * 5)) * u, (a) => top + (0.01 + 0.008 * Math.sin(a * 4 + 1)) * u, 0.012 * u, 24, 7));
  for (const y of [-0.15 * u, -0.05 * u, top - 0.08 * u, top + 0.02 * u]) w.put(b.torso, w.brass, coat(cap, k(y - 0.016 * u), k(y + 0.016 * u), 0.02 * u, 18, 1));
  // the bar sockets round the crown: inked square holes
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + Math.PI / 6, y = top - 0.03 * u, r = cap.r(y) + 0.02 * u;
    w.put(b.torso, w.ink, plate([[-0.035, -0.03], [0.035, -0.03], [0.035, 0.03], [-0.035, 0.03]].map(([x, yy]): Pt => [x * u, yy * u]), 0.012 * u, 0.004 * u), at(Math.sin(a) * r, y, Math.cos(a) * r, 0, a));
  }
  // hemp line wound round the waist
  const turns = 4.5, coil: Vector3[] = [];
  for (let q = 0; q <= 80; q++) { const t = q / 80, a = t * turns * Math.PI * 2, y = 0.02 * u + t * (top - 0.19 * u); coil.push(new Vector3(Math.sin(a) * (cap.r(y) + 0.028 * u), y, Math.cos(a) * (cap.r(y) + 0.028 * u))); }
  w.put(b.torso, hemp, tube(coil, k(0.026 * u), 4));
  // the free end hanging down the front
  const e0 = coil[0];
  w.put(b.torso, hemp, tube([e0, e0.add(new Vector3(0.04 * u, -0.08 * u, 0.03 * u)), e0.add(new Vector3(0.03 * u, -0.17 * u, 0.05 * u))], (t) => (0.026 - 0.006 * t) * u, 6, 6));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.15, 0], [-0.1, 0.16], [0.0, 0.2], [0.05, 0.18]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.065 * u], [-m.shoulderX * 0.7, 0.08 * u], [0, 0.07 * u], [m.shoulderX * 0.7, 0.08 * u], [m.shoulderX, 0.065 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    limb(w, s.sh, m.upperArm, 0.078 * u, 0.068 * u, w.maple, w.walnut, 0.085 * u);
    // short enamel sleeves rolled at the cuff
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.6, 0.082 * u], [-m.upperArm * 0.3, 0.09 * u], [-0.01 * u, 0.096 * u], [0.06 * u, 0.06 * u]]), 14, 2));
    w.put(s.sh, w.ivory, turn(new Profile([[-m.upperArm * 0.66, 0.09 * u], [-m.upperArm * 0.62, 0.1 * u], [-m.upperArm * 0.55, 0.1 * u], [-m.upperArm * 0.52, 0.09 * u]]), 14, 1));
    const fa = limb(w, s.el, m.foreArm, 0.074 * u, 0.064 * u, w.maple, w.walnut, 0.076 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.82), k(-m.foreArm * 0.6), 0.012 * u, 14, 2));
    w.fist(s.ha, 0.08 * u, s.sx, w.maple);
    limb(w, s.hp, m.thigh, 0.09 * u, 0.078 * u, w.oak, w.walnut, 0.095 * u);
    const sh = limb(w, s.kn, m.shin - 0.05 * u, 0.078 * u, 0.07 * u, w.maple, w.walnut, 0.08 * u);
    // canvas trousers rolled to the shin, then bare wood and big boots
    w.put(s.kn, w.ivory, coat(sh, k(-m.shin * 0.35), k(-0.04 * u), 0.014 * u, 14, 2));
    w.put(s.kn, w.ivory, turn(new Profile([[-m.shin * 0.4, 0.09 * u], [-m.shin * 0.36, 0.1 * u], [-m.shin * 0.3, 0.095 * u]]), 14, 1));
    w.put(s.kn, w.leather, coat(sh, k(-m.shin * 0.95), k(-m.shin * 0.7), 0.018 * u, 14, 2));
    w.clog(s.kn, 0.105 * u, 0.17 * u, 0.1 * u, w.leather, w.walnut);
  }

  // ---- head: a square-jawed bruiser with a broken nose, stubble and a knitted watch cap
  const hu = u * 1.05;
  const head = new Profile([[-0.05, 0.0], [-0.03, 0.12], [0.03, 0.165], [0.13, 0.165], [0.22, 0.15], [0.27, 0.1], [0.29, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 2));
  w.put(b.neck, w.walnut, turn(new Profile([[-0.06, 0.1], [0.0, 0.13], [0.05, 0.12]], u), 14, 1));
  const rx = 0.165 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // stubble round the jaw
  w.put(b.neck, w.walnut, coat(head, k(-0.035 * hu), (a) => (0.03 + 0.045 * Math.max(0, Math.cos(a)) ** 0.6) * hu, 0.006 * hu, 16, 3));
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.175], [x * 0.065, 0.185], [x * 0.11, 0.17]]), leaf(0.034 * hu), e, rx, 8));
    w.part(b.neck, "eyes", new Vector3(0, 0.1453 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.035, 0.145], [x * 0.062, 0.148], [x * 0.09, 0.143]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.1 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  // a broken nose, a grim mouth and a scar
  w.ball(b.neck, w.maple, 0.036 * hu, 0.01 * hu, 0.115 * hu, head.r(0.115 * hu) + 0.008 * hu, 8);
  w.put(b.neck, w.ink, stroke(head, F([[-0.045, 0.062], [0, 0.057], [0.045, 0.064]]), leaf(0.014 * hu), e * 1.4, rx, 8));
  w.put(b.neck, w.rouge, stroke(head, F([[0.07, 0.2], [0.09, 0.15], [0.11, 0.11]]), leaf(0.012 * hu), e * 1.2, rx, 6));
  // the docker's watch cap: a knitted enamel dome worn high, a walnut rolled cuff
  const hat = new Profile([[0, 0.172], [0.06, 0.177], [0.12, 0.158], [0.165, 0.115], [0.19, 0.055], [0.196, 0]], hu);
  const hatM = at(0, 0.2 * hu, -0.01 * hu, -0.1, 0, 0.1);
  w.put(b.neck, w.team, turn(hat, 18, 2), hatM);
  for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; w.put(b.neck, w.ink, stroke(hat, [[a * 0.17 * hu, 0.06 * hu], [a * 0.17 * hu, 0.15 * hu]], k(0.006 * hu), 0.004 * hu, 0.17 * hu, 3), hatM); }
  w.put(b.neck, w.walnut, turn(new Profile([[-0.005, 0.17], [0.0, 0.188], [0.05, 0.19], [0.06, 0.176]], hu), 22, 1), hatM);

  // ---- the launcher, in the game's own frame
  const { node, G: G0, hand, s: gs } = gunFrame(ctx, b.rightHand);
  // tipped up about the fist so the anchor rides clear of the ground
  const G = Matrix.Translation(-hand.x, -hand.y, -hand.z).multiply(Matrix.RotationX(0.6)).multiply(Matrix.Translation(hand.x, hand.y, hand.z)).multiply(G0);
  const Z0 = -0.24 * gs, Y1 = 0.27 * gs, YO = 0.129 * gs;
  const P = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const AT = (x: number, y: number, z: number, rx2 = 0, ry = 0, rz = 0) => at(x, y, z, rx2, ry, rz).multiply(G);
  const bar = new Profile([[-0.3, 0.04], [-0.28, 0.07], [-0.22, 0.075], [-0.12, 0.065], [0.2, 0.06], [Y1 - 0.12, 0.065], [Y1 - 0.05, 0.085], [Y1, 0.09]]);
  w.put(node, w.oak, turn(bar, 12, 2), AT(0, 0, Z0));
  w.put(node, w.team, coat(bar, k(-0.08), k(Y1 - 0.14), 0.008, 12, 3), AT(0, 0, Z0));
  for (const y of [-0.25, -0.08, Y1 - 0.14, Y1 - 0.02]) w.put(node, w.brass, coat(bar, k(y - 0.018), k(y + 0.018), 0.012, 12, 1), AT(0, 0, Z0));
  w.put(node, w.ink, turn(new Profile([[Y1 - 0.1, 0], [Y1 - 0.05, 0.05], [Y1 - 0.01, 0.07], [Y1 + 0.004, 0.086], [Y1 + 0.005, 0]]), 16, 1), AT(0, 0, Z0));
  // the grip down into the fist, and the fore-grip for the other hand
  w.put(node, w.walnut, tube([P(0, -0.12, Z0 + 0.05), P(hand.x * 0.5, (hand.y - 0.12) / 2, (hand.z + Z0) / 2 + 0.03), hand, hand.add(P(0, -0.04, 0.05))], (t) => 0.035 + 0.01 * t, 6, 8), G);
  w.put(node, w.walnut, tube([P(0, YO, Z0 + 0.04), P(0, YO + 0.01, -0.02), P(0, YO + 0.03, 0.04)], (t) => 0.034 + 0.008 * t, 8, 6), G);
  // the reel slung under the barrel, wound with line, a brass crank
  const ry = 0.05, rz = Z0 + 0.15;
  const spool = new Profile([[-0.09, 0.1], [-0.08, 0.11], [-0.06, 0.1], [-0.05, 0.05], [0.05, 0.05], [0.06, 0.1], [0.08, 0.11], [0.09, 0.1]]);
  w.put(node, w.walnut, turn(spool, 16, 1), AT(0, ry, rz, 0, 0, Math.PI / 2));
  w.put(node, hemp, turn(new Profile([[-0.055, 0.06], [-0.05, 0.085], [0.05, 0.085], [0.055, 0.06]]), 16, 1), AT(0, ry, rz, 0, 0, Math.PI / 2));
  w.put(node, w.brass, tube([P(0, ry - 0.06, Z0 + 0.04), P(0, ry, rz), P(0, ry + 0.06, Z0 + 0.04)], k(0.014), 5, 6), G);
  w.put(node, w.brass, tube([P(0.07, ry, rz), P(0.13, ry, rz), P(0.13, ry - 0.08, rz + 0.04), P(0.17, ry - 0.08, rz + 0.04)], k(0.012), 5), G);
  
  // ---- the spear: a walnut shaft out of the mouth, a little brass anchor for a head
  const SY0 = Y1 - 0.12, SY1 = Y1 + 0.12;
  w.put(node, w.walnut, tube([P(0, SY0, Z0), P(0, SY1, Z0)], k(0.03), 8), G);
  w.put(node, w.brass, turn(new Profile([[0, 0.05], [0.02, 0.055], [0.04, 0.05]]), 14, 1), AT(0, Y1 + 0.04, Z0));
  const ring: Vector3[] = [];
  for (let j = 0; j <= 14; j++) { const a = (j / 14) * Math.PI * 2; ring.push(P(0, Y1 + 0.08 + Math.sin(a) * 0.045, Z0 + 0.03 + 0.045 + Math.cos(a) * 0.045)); }
  w.put(node, w.brass, tube(ring, k(0.012), 5), G);
  // the anchor: shank, crown, two barbed arms swept back, a stock bar across
  const HY = SY1 + 0.17;
  w.put(node, w.brass, turn(new Profile([[SY1 - 0.02, 0.035], [SY1 + 0.1, 0.03], [HY - 0.02, 0.04], [HY + 0.04, 0.03], [HY + 0.1, 0]]), 12, 2), AT(0, 0, Z0));
  w.put(node, w.ink, tube([P(-0.18, SY1 + 0.02, Z0), P(0, SY1 + 0.02, Z0), P(0.18, SY1 + 0.02, Z0)], (t) => 0.018 + 0.012 * Math.max(0, Math.abs(t - 0.5) * 2 - 0.8) * 5, 6, 12), G);
  for (const sx of [-1, 1]) {
    const arm = [P(0, HY, Z0), P(sx * 0.12, HY - 0.01, Z0), P(sx * 0.2, HY - 0.08, Z0), P(sx * 0.21, HY - 0.19, Z0)];
    w.put(node, w.brass, tube(arm, (t) => 0.032 - 0.008 * t, 8, 10), G);
    // the barbed fluke at each tip, pointing forward
    w.put(node, w.brass, plate([[0, -0.06], [0.065, 0.0], [0.045, 0.12], [0, 0.05], [-0.045, 0.12], [-0.065, 0.0]], 0.024, 0.008), AT(sx * 0.21, HY - 0.19, Z0, 0, 0, sx * 0.2));
  }
  // the line: from the anchor's ring in a slack loop down under the barrel and back to the reel
  w.put(node, hemp, tube([P(0, Y1 + 0.08, Z0 + 0.12), P(0.06, Y1 - 0.02, Z0 + 0.26), P(0.08, Y1 - 0.22, Z0 + 0.32), P(0.05, 0.18, Z0 + 0.26), P(0.0, ry + 0.02, rz + 0.08)], k(0.022), 6, 18), G);

  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.3, legLength: 0.9, headSize: 1.05 }, build: harpooner };
export default design;
