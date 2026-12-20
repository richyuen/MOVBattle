import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides } from "../shop";

// The blunderbuss: the fishwife's bosun. A short, broad, barrel-bellied sailor in a team-enamel oilskin smock and a
// sou'wester with its long brim down his neck, a walnut beard like a doormat, a coil of rope on his shoulder and tall
// tarred sea boots. His gun is a carved grouper: a fat turned fish lying along his arm, its gaping ivory-lipped mouth
// the bell of the gun, brass gill bands, an inked eye, a spiny dorsal fin along the top and its tail fanned out into
// the stock against his shoulder. Everyone knows what comes out of a mouth that big.
// Built on the game's own `blunderbuss` node in the right hand (scaled 1.6, the barrel up its +Y, the underside +Z),
// so the mouth sits where the game fires from: `musketMuzzle`, 0.615 up that node.

function frame(ctx: DesignContext, hand: TransformNode) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "blunderbuss" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.RotationX(1.16).multiply(Matrix.Translation(0, 0.12, 0.25)), hand: new Vector3(0, -0.25, 0.05), muzzle: 0.98 };
  const g = 1 / node.scaling.y;
  const inv = Matrix.Invert(Matrix.Compose(node.scaling, node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation), node.position));
  return { node, G: Matrix.Scaling(g, g, g), hand: Vector3.TransformCoordinates(Vector3.Zero(), inv).scale(node.scaling.y), muzzle: 0.615 * node.scaling.y };
}

function blunderbuss(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a broad barrel of a body
  const bod = new Profile([[-0.13 * u, 0.17 * u], [-0.08 * u, 0.21 * u], [0.06 * u, 0.235 * u], [0.2 * u, 0.225 * u], [top - 0.05 * u, 0.2 * u], [top + 0.02 * u, 0.15 * u], [top + 0.06 * u, 0.08 * u]]);
  w.put(b.torso, w.maple, turn(bod, 22, 3));
  // the oilskin smock: glossy enamel from the hem to the collar, its hem wavy
  w.put(b.torso, w.team, coat(bod, (a) => (-0.115 + 0.014 * Math.sin(a * 5)) * u, k(top + 0.045 * u), 0.012 * u, 28, 8));
  // a front pocket stitched in ivory
  w.put(b.torso, w.ivory, stroke(bod, [[-0.07 * u, 0.04 * u], [0, 0.03 * u], [0.07 * u, 0.04 * u]], k(0.016 * u), 0.02 * u, 0.22 * u, 8));
  // a rope belt and a walnut toggle
  w.put(b.torso, w.oak, coat(bod, (a) => (-0.06 + 0.005 * Math.sin(a * 3)) * u, (a) => (-0.025 + 0.005 * Math.sin(a * 3)) * u, 0.022 * u, 26, 2));
  for (let j = 0; j < 9; j++) { const a = (j / 9) * Math.PI * 2; w.put(b.torso, w.walnut, stroke(bod, [[a * 0.24 * u - 0.01 * u, -0.06 * u], [a * 0.24 * u + 0.012 * u, -0.025 * u]], k(0.006 * u), 0.026 * u, 0.24 * u, 3)); }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.13, 0], [-0.1, 0.15], [0.0, 0.18], [0.05, 0.16]], u), 18, 2));
  const sL = lr[0].sx;
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.075 * u], [0, 0.07 * u], [m.shoulderX * 0.7, 0.075 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.team, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a slung rope coil on the back
  const coilM = at(0, 0.18 * u, -bod.r(0.18 * u) - 0.04 * u, 0, 0, 0);
  for (let j = 0; j < 3; j++) {
    const ring: Vector3[] = [];
    for (let q = 0; q <= 20; q++) { const a = (q / 20) * Math.PI * 2; ring.push(new Vector3(Math.cos(a) * (0.12 - j * 0.012) * u, Math.sin(a) * (0.12 - j * 0.012) * u, -j * 0.018 * u)); }
    w.put(b.torso, w.oak, tube(ring, k(0.018 * u), 6), coilM);
  }
  w.put(b.torso, w.oak, tube([new Vector3(sL * 0.06 * u, top + 0.04 * u, -0.1 * u), new Vector3(sL * 0.08 * u, 0.3 * u, -bod.r(0.3 * u) - 0.04 * u), new Vector3(sL * 0.03 * u, 0.29 * u, -bod.r(0.29 * u) - 0.04 * u)], k(0.014 * u), 6, 6));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.065 * u, 0.058 * u, w.maple, w.walnut, 0.075 * u);
    // oilskin sleeves, wide at the shoulder
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.95, 0.065 * u], [-m.upperArm * 0.5, 0.078 * u], [-0.01 * u, 0.085 * u], [0.05 * u, 0.05 * u]]), 14, 2));
    const fa = w.limb(s.el, m.foreArm, 0.06 * u, 0.054 * u, w.maple, w.walnut, 0.064 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.35), k(-0.02 * u), 0.014 * u, 14, 2));
    w.fist(s.ha, 0.07 * u, s.sx, w.maple);
    // short thick legs in walnut slops, tall tarred sea boots
    w.limb(s.hp, m.thigh, 0.075 * u, 0.065 * u, w.walnut, w.walnut, 0.08 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.066 * u, 0.06 * u, w.maple, w.walnut, 0.068 * u);
    w.put(s.kn, w.ink, coat(sh, k(-m.shin * 0.95), k(-0.03 * u), 0.02 * u, 16, 3));
    w.put(s.kn, w.ink, turn(new Profile([[-0.06 * u, 0.075 * u], [-0.0, 0.085 * u], [0.02 * u, 0.08 * u]]), 14, 1));
    w.clog(s.kn, 0.09 * u, 0.17 * u, 0.085 * u, w.ink, w.walnut);
  }

  // ---- head: round and ruddy, a walnut doormat of a beard ----
  const hu = u * 1.05;
  const head = new Profile([[-0.03, 0.06], [0.0, 0.11], [0.06, 0.14], [0.15, 0.145], [0.23, 0.12], [0.27, 0.06], [0.28, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const rx = 0.14 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  w.put(b.neck, w.walnut, coat(head, k(-0.04 * hu), (a) => (0.03 + 0.1 * Math.max(0, Math.cos(a)) ** 0.7) * hu, 0.022 * hu, 24, 4));
  w.put(b.neck, w.walnut, blob(head, 0, 0.09 * hu, 0.11 * hu, 0.06 * hu, 0.03 * hu, rx, 0.2, 2));
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1627 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.165], [x * 0.06, 0.158], [x * 0.09, 0.165]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.025, 0.19], [x * 0.06, 0.185], [x * 0.1, 0.19]]), leaf(0.03 * hu), e * 1.2, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.095 * hu, 0.135 * hu, 0.028 * hu, 0.022 * hu, e * 0.7, rx));
  }
  w.ball(b.neck, w.rouge, 0.034 * hu, 0, 0.14 * hu, head.r(0.14 * hu) + 0.01 * hu, 10);
  // a clay pipe clamped in the beard
  const pz = head.r(0.1 * hu) + 0.04 * hu;
  w.put(b.neck, w.ivory, tube([new Vector3(0.03 * hu, 0.1 * hu, pz - 0.02 * hu), new Vector3(0.1 * hu, 0.08 * hu, pz + 0.04 * hu)], k(0.01 * hu), 5));
  w.put(b.neck, w.ivory, turn(new Profile([[0, 0.02], [0.04, 0.026], [0.045, 0]], hu), 8, 1), at(0.11 * hu, 0.07 * hu, pz + 0.045 * hu));

  // ---- the sou'wester: an enamel dome, its brim short in front and long down the back ----
  const swM = at(0, 0.2 * hu, -0.01 * hu, -0.1);
  w.put(b.neck, w.team, turn(new Profile([[0, 0.155], [0.04, 0.155], [0.08, 0.135], [0.11, 0.08], [0.125, 0]], hu), 20, 3), swM);
  const br: Pt[] = [];
  for (let j = 0; j < 28; j++) { const a = (j / 28) * Math.PI * 2, back = Math.max(0, -Math.cos(a)); br.push([Math.sin(a) * (0.22 + 0.05 * back) * hu, Math.cos(a) * (0.2 + 0.15 * back) * hu]); }
  w.put(b.neck, w.team, plate(br, 0.018 * hu, 0.006 * hu, (x, y) => 0.5 * Math.max(0, -y) + (1.1 * x * x) / hu - 0.25 * Math.max(0, y)), at(0, 0.03 * hu, 0, Math.PI / 2).multiply(swM));
  w.put(b.neck, w.ivory, turn(new Profile([[0.02, 0.157], [0.045, 0.157]], hu), 20, 1), swM);

  // ---- the gun: a carved grouper ----
  const { node, G, hand, muzzle } = frame(ctx, b.rightHand);
  const mY = muzzle;
  const fish = new Profile([[-0.08, 0.0], [-0.06, 0.035], [0.05, 0.06], [0.3, 0.09], [0.55, 0.1], [mY - 0.2, 0.095], [mY - 0.1, 0.105], [mY - 0.03, 0.14], [mY, 0.16]]);
  w.put(node, w.oak, turn(fish, 18, 3), G);
  // the back of the fish dipped in enamel, the belly left as timber
  w.put(node, w.team, coat(fish, (a) => 0.02 + 0.06 * Math.max(0, Math.cos(a + Math.PI)), (a) => mY - 0.18 - 0.2 * Math.max(0, Math.cos(a)), 0.008, 22, 7), G);
  // gills: brass bands behind the mouth
  for (const y of [mY - 0.34, mY - 0.3]) w.put(node, w.brass, coat(fish, k(y), k(y + 0.018), 0.01, 18, 1), G);
  // the lips: a fat ivory ring round the mouth, the inside inked black
  const lip: Vector3[] = [];
  for (let j = 0; j <= 24; j++) { const a = (j / 24) * Math.PI * 2; lip.push(new Vector3(Math.sin(a) * 0.16 * (1 + 0.1 * Math.cos(a)), mY + 0.01, Math.cos(a) * 0.15)); }
  w.put(node, w.ivory, tube(lip, k(0.03), 8), G);
  w.put(node, w.ink, turn(new Profile([[mY - 0.06, 0.0], [mY - 0.02, 0.1], [mY + 0.002, 0.15], [mY + 0.004, 0]]), 16, 1), G);
  // eyes: brass rings with an inked slit, either side of the head
  for (const sx of [-1, 1]) {
    const ey = mY - 0.19, er = fish.r(ey);
    w.put(node, w.brass, turn(new Profile([[0, 0.05], [0.014, 0.05], [0.018, 0]]), 14, 1), at(sx * er * 0.92, ey, -0.04, 0, 0, -sx * Math.PI / 2).multiply(G));
    w.put(node, w.ink, plate([[-0.036, 0], [0, 0.012], [0.036, 0], [0, -0.012]], 0.01, 0.003), at(sx * (er * 0.92 + 0.02), ey, -0.04, 0, sx * Math.PI / 2, 0.4).multiply(G));
  }
  // the spiny dorsal fin along the top (-Z)
  const fin: Pt[] = [[0.1, 0]];
  for (let j = 0; j <= 8; j++) fin.push([0.1 + j * 0.06, -(j % 2 ? 0.09 : 0.15) * (1 - j / 14)]);
  fin.push([0.6, 0]);
  w.put(node, w.oak, plate(fin, 0.02, 0.006), Matrix.RotationZ(Math.PI / 2).multiply(Matrix.RotationY(Math.PI / 2)).multiply(Matrix.Translation(0, 0, -fish.r(0.35) + 0.015)).multiply(G));
  // the tail fanned into the stock, back against the shoulder
  const tl: Pt[] = [[0.05, 0], [0.2, -0.36], [0.06, -0.28], [-0.02, -0.4], [-0.1, -0.24], [-0.06, -0.02]];
  w.put(node, w.team, plate(tl, 0.04, 0.012), Matrix.RotationY(Math.PI / 2).multiply(Matrix.Translation(0, -0.02, 0.0)).multiply(G));
  // the grip: walnut from the belly down into the fist
  w.put(node, w.walnut, tube([new Vector3(0, 0.05, 0.04), new Vector3(hand.x * 0.5, (hand.y + 0.05) / 2, (hand.z + 0.04) / 2 + 0.02), hand.add(new Vector3(0, 0, 0)), hand.add(new Vector3(0, -0.03, 0.04))], (t) => 0.028 + 0.006 * t, 8, 10), G);
  w.put(node, w.brass, tube([new Vector3(0, 0.12, 0.08), new Vector3(0, 0.06, 0.13), new Vector3(0, 0.0, 0.1)], k(0.007), 4, 6), G);

  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.25, legLength: 0.85, headSize: 1.05 }, build: blunderbuss };
export default design;
