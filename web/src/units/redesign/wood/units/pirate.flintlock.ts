import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides } from "../shop";

// The flintlock: the ship's bilge rat, a wind-up tin-and-timber toy. A skinny rat on his hind legs in a team-enamel
// frock coat with swallow tails and a cocked hat between his big round ears, a long ringed tail dragging behind and a
// brass wind-up key in his back - cheap, and he'll come apart at the first knock. One leg is a walnut peg. He holds out
// a little pocket pistol in each paw: hexagonal brass barrels with a team band, walnut grips curling down into a brass
// ball. Each pistol is built on the game's own `flintlock` node in that hand (scaled 1.6, the barrel up its +Y), so the
// muzzle sits where the game fires from: `musketMuzzle`, at (0, 0.174, -0.04) on that node.

function gunFrame(ctx: DesignContext, hand: TransformNode) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "flintlock" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.RotationX(1.2).multiply(Matrix.Translation(0, 0.08, 0.14)), hand: new Vector3(0, -0.1, 0.0), muzzle: new Vector3(0, 0.174, -0.04) };
  const g = 1 / node.scaling.y;
  const inv = Matrix.Invert(Matrix.Compose(node.scaling, node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation), node.position));
  // everything below is in metres in the node's frame (its 1.6 scale undone)
  return { node, G: Matrix.Scaling(g, g, g), hand: Vector3.TransformCoordinates(Vector3.Zero(), inv).scale(node.scaling.y), muzzle: new Vector3(0, 0.174, -0.04).scale(node.scaling.y) };
}

function flintlock(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // a skinny body, a pot belly low down
  const bod = new Profile([[-0.1 * u, 0.1 * u], [-0.05 * u, 0.125 * u], [0.06 * u, 0.12 * u], [0.2 * u, 0.1 * u], [top - 0.04 * u, 0.1 * u], [top + 0.02 * u, 0.07 * u], [top + 0.06 * u, 0.04 * u]]);
  w.put(b.torso, w.maple, turn(bod, 18, 3));
  // the frock coat: enamel from the hips to the collar, open down the front over an ivory shirt
  w.put(b.torso, w.team, coat(bod, (a) => (-0.09 + 0.01 * Math.sin(a * 4)) * u, k(top + 0.03 * u), 0.012 * u, 26, 7));
  w.put(b.torso, w.ivory, stroke(bod, [[0, top + 0.02 * u], [0, 0.15 * u], [0, 0.0]], (t) => (0.07 - 0.04 * t) * u, 0.02 * u, 0.11 * u, 8));
  for (const y of [0.04, 0.12, 0.2]) w.ball(b.torso, w.brass, 0.016 * u, 0.0, y * u, bod.r(y * u) + 0.01 * u, 6);
  // a leather belt with a big brass buckle
  w.put(b.torso, w.leather, coat(bod, k(-0.04 * u), k(-0.005 * u), 0.02 * u, 22, 1));
  w.put(b.torso, w.brass, plate([[-0.035, -0.025], [0.035, -0.025], [0.035, 0.025], [-0.035, 0.025]].map(([x, y]): Pt => [x * u, y * u]), 0.014 * u, 0.005 * u), at(0, -0.022 * u, bod.r(-0.022 * u) + 0.03 * u));
  // the coat's swallow tails hanging behind, over the hips
  for (const sx of [-1, 1]) {
    w.put(b.torso, w.team, plate([[0, 0], [sx * 0.085, 0], [sx * 0.075, -0.26], [sx * 0.03, -0.2], [0, -0.24]].map(([x, y]): Pt => [x * u, y * u]), 0.02 * u, 0.006 * u, (x) => -Math.abs(x) * 0.8), at(sx * 0.005 * u, -0.04 * u, -0.12 * u, -0.12));
  }
  // the wind-up key in his back: a brass shaft and a wide double-loop bow
  const kz = -bod.r(0.16 * u) - 0.01 * u;
  w.put(b.torso, w.brass, tube([new Vector3(0, 0.16 * u, kz + 0.02 * u), new Vector3(0, 0.16 * u, kz - 0.07 * u)], k(0.016 * u), 8));
  // the bow: two brass loops either side of the shaft, standing upright
  for (const sx of [-1, 1]) {
    const loop: Vector3[] = [];
    for (let j = 0; j <= 20; j++) { const t = (j / 20) * Math.PI * 2; loop.push(new Vector3(sx * (0.085 - 0.07 * Math.cos(t)) * u, 0.16 * u + Math.sin(t) * 0.06 * u, kz - 0.085 * u)); }
    w.put(b.torso, w.brass, tube(loop, k(0.014 * u), 6));
  }
  w.ball(b.torso, w.brass, 0.028 * u, 0, 0.16 * u, kz - 0.085 * u, 10);
  // the tail: a long ringed ivory whip curling out behind along the ground
  const tp: Vector3[] = [];
  for (let j = 0; j <= 10; j++) { const t = j / 10; tp.push(new Vector3(Math.sin(t * 3) * 0.1 * u, (-0.08 - 0.5 * Math.sin(t * Math.PI * 0.55)) * u + Math.max(0, t - 0.6) * 0.3 * u, (-0.1 - 0.42 * t) * u)); }
  w.put(b.hip, w.ivory, tube(tp, (t) => (0.032 - 0.026 * t) * u, 8, 24));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.07, 0.1], [0.02, 0.115], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.045 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // enamel sleeves with big turned-back ivory cuffs
    w.put(s.sh, w.team, turn(new Profile([[-m.upperArm * 0.95, 0.042 * u], [-m.upperArm * 0.5, 0.05 * u], [-0.01 * u, 0.055 * u], [0.04 * u, 0.03 * u]]), 14, 2));
    const fa = w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.042 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.5), k(-0.01 * u), 0.012 * u, 14, 3));
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.72), k(-m.foreArm * 0.5), 0.022 * u, 14, 2));
    // little ivory paws
    w.fist(s.ha, 0.045 * u, s.sx, w.ivory);
    // skinny legs in walnut breeches
    w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.walnut, w.walnut, 0.058 * u);
    const peg = s.sx > 0;
    if (peg) {
      // the peg leg: a plain turned walnut post with a brass ferrule
      w.peg(s.kn, w.walnut, 0.048 * u);
      w.put(s.kn, w.oak, turn(new Profile([[-m.shin, 0.02], [-m.shin + 0.04 * u, 0.024], [-m.shin * 0.55, 0.03], [-m.shin * 0.2, 0.045], [-0.03 * u, 0.05]].map(([y, r]): Pt => [y, r * u])), 12, 2));
      w.put(s.kn, w.brass, turn(new Profile([[-m.shin, 0.026 * u], [-m.shin + 0.035 * u, 0.028 * u]]), 10, 1));
    } else {
      w.limb(s.kn, m.shin - 0.03 * u, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.045 * u);
      w.clog(s.kn, 0.06 * u, 0.15 * u, 0.06 * u, w.ivory, w.walnut);
    }

    // ---- the pistol in this paw: a chunky toy pocket pistol ----
    const { node, G, hand, muzzle } = gunFrame(ctx, s.ha);
    const P = (y: number, z: number) => new Vector3(0, y, z);
    const mz = muzzle.z, my = muzzle.y, breech = Math.min(my - 0.2, hand.y + 0.07);
    // a fat hexagonal brass barrel swelling to a beaded mouth, a team band round it
    const bar = new Profile([[breech, 0.034], [breech + 0.04, 0.03], [my - 0.06, 0.026], [my - 0.035, 0.03], [my - 0.02, 0.04], [my, 0.038]]);
    const BM = Matrix.Translation(0, 0, mz).multiply(G);
    w.put(node, w.brass, turn(bar, 6, 1), BM);
    w.put(node, w.ink, turn(new Profile([[my - 0.004, 0.022], [my + 0.003, 0.022], [my + 0.004, 0]]), 8, 1), BM);
    w.put(node, w.team, coat(bar, k(breech + 0.05), k(breech + 0.1), 0.008, 10, 1), BM);
    // the lock: a walnut block and a curled brass hammer cocked back
    w.put(node, w.walnut, turn(new Profile([[breech - 0.05, 0], [breech - 0.04, 0.042], [breech + 0.025, 0.042], [breech + 0.035, 0]]), 8, 1), BM);
    w.put(node, w.brass, tube([P(breech - 0.01, mz - 0.04), P(breech - 0.045, mz - 0.075), P(breech - 0.02, mz - 0.1)], k(0.012), 5, 6), G);
    // the grip: walnut from the breech down through the paw, curling into a fat brass pommel
    const h = hand, end = h.add(new Vector3(0, -0.07, 0.03));
    const gx = h.x * 0.8;
    w.put(node, w.walnut, tube([P(breech - 0.03, mz), new Vector3(gx * 0.5, (breech + h.y) / 2, (mz + h.z) / 2), new Vector3(gx, h.y, h.z), new Vector3(gx, end.y, end.z)], (t) => 0.03 + 0.01 * t, 8, 10), G);
    w.put(node, w.brass, turn(new Profile([[-0.04, 0], [-0.01, 0.042], [0.02, 0.036], [0.035, 0]]), 10, 2), Matrix.Translation(gx, end.y - 0.03, end.z).multiply(G));
    // trigger guard
    w.put(node, w.brass, tube([P(breech - 0.005, mz + 0.02), P(breech - 0.045, mz + 0.05), P(breech - 0.085, mz + 0.02)], k(0.007), 4, 6), G);
  }

  // ---- the head: a long turned rat's snout pointing forward ----
  const hu = u * 1.05;
  const hd = new Profile([[-0.08, 0], [-0.07, 0.075], [-0.02, 0.115], [0.04, 0.105], [0.12, 0.07], [0.2, 0.038], [0.24, 0.024], [0.25, 0]], hu);
  const tilt = 0.12, C = new Vector3(0, 0.11 * hu, -0.01 * hu), D = new Vector3(0, Math.sin(tilt), Math.cos(tilt)), Up = new Vector3(0, Math.cos(tilt), -Math.sin(tilt));
  // a point on the snout: d along it, at angle th round it from the top (th > 0 toward +X), lifted off the surface by off
  const S = (d: number, th: number, off = 0) => { const r = hd.r(d * hu) + off * hu; return C.add(D.scale(d * hu)).add(Up.scale(Math.cos(th) * r)).add(new Vector3(Math.sin(th) * r, 0, 0)); };
  w.put(b.neck, w.maple, turn(hd, 18, 3), at(C.x, C.y, C.z, Math.PI / 2 - tilt));
  w.put(b.neck, w.walnut, turn(new Profile([[-0.03, 0.05], [0.04, 0.06], [0.08, 0.04]], u), 12, 1));
  // the nose: a rouge bead on the tip
  w.ball(b.neck, w.rouge, 0.03 * hu, ...S(0.245, 0, -0.01).asArray() as [number, number, number], 10);
  for (const sx of [-1, 1]) {
    // eyes: sly ink slits with a lash flick, on the upper flank of the snout
    const e0 = S(0.0, sx * 0.85, 0.004), e1 = S(0.05, sx * 0.8, 0.004), e2 = S(0.075, sx * 0.62, 0.004);
    w.put(b.neck, w.ink, tube([e0, e1, e2], (t) => (0.006 + 0.006 * Math.sin(t * Math.PI)) * hu, 5, 8));
    w.put(b.neck, w.ink, tube([S(-0.01, sx * 0.62, 0.004), S(0.06, sx * 0.45, 0.004)], k(0.006 * hu), 4));
    w.put(b.neck, w.rouge, tube([S(0.06, sx * 1.6, 0.003), S(0.1, sx * 1.6, 0.003)], k(0.014 * hu), 6));
    // whiskers fanning out from either side of the snout tip
    const sn = S(0.2, sx * 1.4, -0.005);
    for (const dy of [-0.03, 0.0, 0.03]) w.put(b.neck, w.ink, tube([sn, sn.add(new Vector3(sx * 0.15 * hu, dy * hu * 1.5, -0.04 * hu))], (t) => 0.006 * hu * (1 - t * 0.6), 4));
    // ears: big round discs, maple rims with rouge insides, standing out either side of the hat
    const earM = at(sx * 0.16 * hu, 0.2 * hu, -0.03 * hu, -0.1, sx * 0.25, -sx * 0.55);
    const disc: Pt[] = Array.from({ length: 20 }, (_, j): Pt => { const a = (j / 20) * Math.PI * 2; return [Math.cos(a) * 0.1 * hu, Math.sin(a) * 0.105 * hu]; });
    w.put(b.neck, w.maple, plate(disc, 0.022 * hu, 0.008 * hu), earM);
    w.put(b.neck, w.rouge, plate(disc.map(([x, y]): Pt => [x * 0.68, y * 0.68]), 0.03 * hu, 0.005 * hu), at(0, -0.008 * hu, 0.0).multiply(earM));
  }
  // buck teeth: two ivory pegs set into the underside of the snout
  const tb = S(0.2, Math.PI, -0.012);
  for (const sx of [-1, 1]) w.put(b.neck, w.ivory, plate([[-0.011, 0.012], [0.011, 0.012], [0.011, -0.03], [-0.011, -0.03]].map(([x, y]): Pt => [(x + sx * 0.012) * hu, y * hu]), 0.012 * hu, 0.003 * hu), at(tb.x, tb.y, tb.z, 0.1));

  // ---- the cocked hat: a team crown, the brim folded up into three walls, the points out front and to the sides ----
  const hatY = 0.215 * hu, hatZ = -0.03 * hu;
  const hatM = at(0, hatY, hatZ, -0.06);
  w.put(b.neck, w.team, turn(new Profile([[0, 0.1], [0.06, 0.1], [0.095, 0.08], [0.11, 0]], hu), 16, 2), hatM);
  const R = 0.215 * hu, H = 0.1 * hu;
  for (let j = 0; j < 3; j++) {
    const a = Math.PI / 3 + (j * 2 * Math.PI) / 3, L = 2 * R * Math.sin(Math.PI / 3), dm = R * 0.5;
    const wall: Pt[] = [];
    for (let q = 0; q <= 10; q++) { const t = q / 10 - 0.5; wall.push([t * L, H * (0.62 + 0.38 * (2 * t) ** 2)]); }
    wall.push([L / 2, 0], [-L / 2, 0]);
    const WM = at(Math.sin(a) * dm, 0, Math.cos(a) * dm, 0.15, a, 0).multiply(hatM);
    w.put(b.neck, w.team, plate(wall, 0.02 * hu, 0.007 * hu, (x) => -0.6 * (x * x) / L), WM);
    // ivory lace along the top edge
    w.put(b.neck, w.ivory, tube(wall.slice(0, 11).map(([x, y]) => new Vector3(x, y, -0.6 * (x * x) / L + 0.004 * hu)), k(0.009 * hu), 4), WM);
  }
  // the floor of the hat joining the walls
  w.put(b.neck, w.walnut, turn(new Profile([[0, R], [0.012 * hu, R]]), 3, 1), at(0, 0, 0, 0, 0).multiply(hatM));
  // brass bead on each point
  for (let j = 0; j < 3; j++) { const a = (j * 2 * Math.PI) / 3; w.ball(b.neck, w.brass, 0.018 * hu, ...Vector3.TransformCoordinates(new Vector3(Math.sin(a) * R * 0.98, H * 1.02, Math.cos(a) * R * 0.98), hatM).asArray() as [number, number, number], 8); }

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.88, bulk: 0.8, legLength: 0.9 }, build: flintlock };
export default design;
