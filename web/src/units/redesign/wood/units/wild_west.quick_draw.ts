import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, at, Workshop, k, leaf, tail, sides } from "../shop";

// The quick draw: the man who is a six-shooter. His body is a great revolver cylinder turned in team enamel, six walnut
// flutes down its sides and six brass cartridge heads ringing the top like epaulettes, a gold star pinned on the front.
// He stands tall on long legs in fringed leather chaps and spurred boots, under the tallest hat in the West: an ivory
// ten-gallon with a pinched crown and a brim curled up at the sides, a brass band of stars. A walnut handlebar moustache
// sweeps out past his cheeks. In his right fist he raises one grand revolver that matches him: an ivory grip, a brass
// frame, a fat team-enamel fluted cylinder and a long octagonal barrel. It is built on the game's own `flintlock` node
// in that hand (scaled 1.6, the barrel up its +Y), so its mouth sits on `musketMuzzle`, where the game draws each flash.

function gunFrame(ctx: DesignContext, hand: TransformNode) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "flintlock" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.RotationX(1.16).multiply(Matrix.Translation(0.04, 0.13, 0.26)), hand: new Vector3(-0.04, -0.29, 0.016), muzzle: new Vector3(0, 0.506, -0.083) };
  const g = 1 / node.scaling.y;
  const inv = Matrix.Invert(Matrix.Compose(node.scaling, node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation), node.position));
  const mz = node.getChildTransformNodes(true).find((n) => n.name === "musketMuzzle");
  const muzzle = (mz ? mz.position.clone() : new Vector3(0, 0.316, -0.052)).scale(node.scaling.y);
  return { node, G: Matrix.Scaling(g, g, g), hand: Vector3.TransformCoordinates(Vector3.Zero(), inv).scale(node.scaling.y), muzzle };
}

/** A gold five-pointed star, flat, facing +Z */
const star = (r: number): Pt[] => Array.from({ length: 10 }, (_, j): Pt => { const a = Math.PI / 2 + (j / 10) * Math.PI * 2, q = j % 2 ? r * 0.45 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });

function quickDraw(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the cylinder body: a fat drum, chamfered top and bottom, on a walnut arbor at the hips ----
  const R = 0.23 * u, lo = -0.06 * u, hi = top + 0.02 * u;
  const drum = new Profile([[lo - 0.03 * u, R * 0.6], [lo, R * 0.92], [lo + 0.03 * u, R], [hi - 0.04 * u, R], [hi - 0.005 * u, R * 0.9], [hi, R * 0.5], [hi + 0.005 * u, 0.06 * u], [m.torso, 0.05 * u]]);
  w.put(b.torso, w.team, turn(drum, 24, 2));
  // six flutes down the sides, between the chambers (none at the front, where the star is pinned)
  for (let j = 0; j < 6; j++) {
    const a = ((j + 0.5) / 6) * Math.PI * 2;
    w.put(b.torso, w.walnut, stroke(drum, [[a * R, lo + 0.07 * u], [a * R, (lo + hi) / 2], [a * R, hi - 0.08 * u]], leaf(0.085 * u), 0.004 * u, R, 10));
  }
  // brass bands at the top and bottom edges
  w.put(b.torso, w.brass, coat(drum, k(lo + 0.005 * u), k(lo + 0.035 * u), 0.006 * u, 24, 1));
  w.put(b.torso, w.brass, coat(drum, k(hi - 0.065 * u), k(hi - 0.04 * u), 0.006 * u, 24, 1));
  // the six chambers on the top face: brass cartridge heads with an ink primer
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2, rr = R * 0.66;
    const M = at(Math.sin(a) * rr, hi - 0.012 * u, Math.cos(a) * rr);
    w.put(b.torso, w.brass, turn(new Profile([[-0.02, 0.046], [0.012, 0.048], [0.022, 0.044], [0.026, 0]], u), 14, 1), M);
    w.put(b.torso, w.ink, turn(new Profile([[0.02, 0.014], [0.03, 0]], u), 8, 1), M);
  }
  // the sheriff's star on the chest, and a leather gun belt with a big brass buckle
  w.put(b.torso, w.brass, plate(star(0.075 * u), 0.022 * u, 0.007 * u), at(0, top - 0.13 * u, R + 0.01 * u, -0.02));
  w.put(b.torso, w.leather, coat(drum, k(lo + 0.045 * u), k(lo + 0.095 * u), 0.012 * u, 24, 1));
  w.put(b.torso, w.brass, plate([[-0.045, -0.03], [0.045, -0.03], [0.045, 0.03], [-0.045, 0.03]].map(([x, y]): Pt => [x * u, y * u]), 0.016 * u, 0.006 * u), at(0, lo + 0.07 * u, R + 0.016 * u));
  for (let j = 0; j < 7; j++) {
    const a = Math.PI * 0.55 + (j / 6) * Math.PI * 0.9, r = R + 0.02 * u;
    w.put(b.torso, w.brass, turn(new Profile([[-0.022, 0.01], [0.01, 0.01], [0.022, 0]], u), 6, 1), at(Math.sin(a) * r, lo + 0.07 * u, Math.cos(a) * r));
  }
  // the arbor: a walnut spindle below the drum into the hips
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.09, 0.1], [0.0, 0.12], [0.03, 0.11]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.045 * u], [-m.shoulderX * 0.6, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.045 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.045 * u, 0.038 * u, w.maple, w.walnut, 0.055 * u);
    const fa = w.limb(s.el, m.foreArm, 0.04 * u, 0.035 * u, w.maple, w.walnut, 0.046 * u);
    // flared gauntlet cuffs: leather with a brass rim
    const cuff = new Profile([[-m.foreArm * 0.9, 0.04 * u], [-m.foreArm * 0.62, 0.058 * u], [-m.foreArm * 0.45, 0.066 * u], [-m.foreArm * 0.43, 0.05 * u]]);
    w.put(s.el, w.leather, turn(cuff, 14, 2));
    w.put(s.el, w.brass, coat(cuff, k(-m.foreArm * 0.49), k(-m.foreArm * 0.44), 0.004 * u, 14, 1));
    void fa;
    w.fist(s.ha, 0.052 * u, s.sx, w.maple);
    // long legs in leather chaps with a fringe down the outside and brass conchos
    const th = w.limb(s.hp, m.thigh, 0.062 * u, 0.05 * u, w.walnut, w.walnut, 0.065 * u);
    w.put(s.hp, w.leather, coat(th, k(-m.thigh * 0.95), k(-0.02 * u), 0.012 * u, 14, 4));
    const sh = w.limb(s.kn, m.shin - 0.03 * u, 0.05 * u, 0.044 * u, w.walnut, w.walnut, 0.056 * u);
    w.put(s.kn, w.leather, coat(sh, k(-m.shin * 0.55), k(-0.02 * u), 0.012 * u, 14, 3));
    for (const [joint, len] of [[s.hp, m.thigh], [s.kn, m.shin * 0.55]] as const) {
      for (let q = 0; q < 6; q++) {
        const y = -0.04 * u - (len - 0.08 * u) * (q / 5), x = s.sx * 0.07 * u;
        w.put(joint, w.leather, tube([new Vector3(x, y, 0), new Vector3(x + s.sx * 0.03 * u, y - 0.06 * u, 0)], (t) => (0.009 - 0.004 * t) * u, 4));
      }
      w.ball(joint, w.brass, 0.022 * u, s.sx * 0.06 * u, -0.06 * u, 0.02 * u, 8);
    }
    // tall boots with a stacked heel and a big brass spur
    const boot = new Profile([[-m.shin + 0.02 * u, 0.055 * u], [-m.shin * 0.6, 0.056 * u], [-m.shin * 0.45, 0.07 * u], [-m.shin * 0.43, 0.06 * u]]);
    w.put(s.kn, w.oak, turn(boot, 14, 2));
    w.clog(s.kn, 0.065 * u, 0.18 * u, 0.075 * u, w.oak, w.walnut);
    const sy = -m.shin + 0.05 * u, sz = -0.07 * u;
    w.put(s.kn, w.brass, tube([new Vector3(0, sy, -0.045 * u), new Vector3(0, sy, sz)], k(0.009 * u), 4));
    const rowel: Pt[] = Array.from({ length: 16 }, (_, j): Pt => { const a = (j / 16) * Math.PI * 2, r = (j % 2 ? 0.014 : 0.045) * u; return [Math.cos(a) * r, Math.sin(a) * r]; });
    w.put(s.kn, w.brass, plate(rowel, 0.009 * u, 0.003 * u), at(0, sy, sz - 0.03 * u, 0, Math.PI / 2));
  }

  // ---- the head: a square-jawed knob, steady slit eyes, a great handlebar moustache ----
  const hu = u * 1.05;
  const head = new Profile([[-0.04, 0.06], [0.0, 0.1], [0.05, 0.13], [0.15, 0.135], [0.23, 0.115], [0.28, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.135 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1407 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.022, 0.142], [x * 0.055, 0.138], [x * 0.088, 0.142]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.012, 0.166], [x * 0.055, 0.172], [x * 0.1, 0.164]]), tail(0.024 * hu), e, rx, 8));
    // the handlebar: thick under the nose, sweeping out past the cheeks and curling up
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.0, 0.098], [x * 0.05, 0.088], [x * 0.11, 0.09], [x * 0.15, 0.12]]), tail(0.05 * hu), e * 2.2, rx, 16));
    w.put(b.neck, w.rouge, stroke(head, F([[x * 0.085, 0.118], [x * 0.11, 0.118]]), leaf(0.02 * hu), e * 0.8, rx, 4));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.03, 0.06], [0, 0.056], [0.03, 0.062]]), leaf(0.01 * hu), e, rx, 6));
  w.ball(b.neck, w.maple, 0.026 * hu, 0, 0.115 * hu, head.r(0.115 * hu) + 0.006 * hu, 10);
  // the ten-gallon hat: ivory, a tall pinched crown, the brim curled up at the sides, a band of brass stars
  const hatM = at(0, 0.215 * hu, -0.015 * hu, -0.12);
  const crown = new Profile([[0.0, 0.15], [0.04, 0.15], [0.17, 0.132], [0.235, 0.108], [0.26, 0.06], [0.265, 0.0]], hu);
  const CM = Matrix.Scaling(1, 1, 0.88).multiply(hatM);
  w.put(b.neck, w.ivory, turn(crown, 22, 2), CM);
  // the pinch: two dents in the front and a crease down the top
  for (const x of [-1, 1]) w.put(b.neck, w.oak, stroke(crown, F([[x * 0.06, 0.12], [x * 0.05, 0.2], [x * 0.03, 0.24]]), leaf(0.035 * hu), 0.003 * hu, 0.14 * hu, 8), CM);
  w.put(b.neck, w.oak, tube([new Vector3(0, 0.25 * hu, -0.07 * hu), new Vector3(0, 0.262 * hu, 0), new Vector3(0, 0.25 * hu, 0.06 * hu)], k(0.014 * hu), 5, 6), CM);
  w.put(b.neck, w.team, coat(crown, k(0.012 * hu), k(0.06 * hu), 0.006 * hu, 22, 1), CM);
  for (let j = 0; j < 5; j++) {
    const a = (j - 2) * 0.55, r = crown.r(0.036 * hu) + 0.012 * hu;
    w.put(b.neck, w.brass, plate(star(0.02 * hu), 0.008 * hu, 0.003 * hu), at(Math.sin(a) * r, 0.036 * hu, Math.cos(a) * r * 0.88, 0, a).multiply(hatM));
  }
  const brim: Pt[] = Array.from({ length: 32 }, (_, j): Pt => { const a = (j / 32) * Math.PI * 2; return [Math.cos(a) * 0.4 * hu, Math.sin(a) * 0.32 * hu]; });
  w.put(b.neck, w.ivory, plate(brim, 0.026 * hu, 0.01 * hu, (x) => -((Math.max(0, Math.abs(x) - 0.14 * hu)) ** 2) / (0.65 * hu)), at(0, 0, 0, Math.PI / 2).multiply(hatM));
  w.put(b.neck, w.team, tube(brim.concat([brim[0]]).map(([x, y]) => new Vector3(x, y, -((Math.max(0, Math.abs(x) - 0.14 * hu)) ** 2) / (0.65 * hu))), k(0.012 * hu), 5), at(0, 0, 0, Math.PI / 2).multiply(hatM));

  // ---- the revolver on the game's flintlock node: in metres along +Y, its top toward -Z ----
  const { node, G, hand, muzzle } = gunFrame(ctx, b.rightHand);
  const my = muzzle.y, mz = muzzle.z;
  const BM = Matrix.Translation(0, 0, mz).multiply(G);
  const cyl = 0.04; // the cylinder's centre along the gun
  // the long octagonal barrel, a brass front sight and an ink bore
  const bar = new Profile([[cyl + 0.08, 0.044], [cyl + 0.11, 0.038], [my - 0.04, 0.034], [my - 0.02, 0.042], [my, 0.04]]);
  w.put(node, w.pewter, turn(bar, 8, 1), BM);
  w.put(node, w.brass, coat(bar, k(my - 0.035), k(my), 0.004, 10, 1), BM);
  w.put(node, w.ink, turn(new Profile([[my - 0.002, 0.016], [my + 0.001, 0.016], [my + 0.002, 0]]), 8, 1), BM);
  w.put(node, w.brass, plate([[-0.006, 0], [0.006, 0], [0.004, 0.03], [-0.004, 0.03]], 0.04, 0.004), at(0, my - 0.03, mz - 0.04, -Math.PI / 2).multiply(G));
  // the ejector rod under the barrel
  w.put(node, w.brass, tube([new Vector3(0, cyl + 0.08, mz + 0.055), new Vector3(0, cyl + 0.32, mz + 0.055)], k(0.013), 6), G);
  // the cylinder: fat team enamel with six walnut flutes and brass end rings
  const cy = new Profile([[cyl - 0.09, 0.08], [cyl - 0.078, 0.09], [cyl + 0.078, 0.09], [cyl + 0.09, 0.08]]);
  w.put(node, w.team, turn(cy, 14, 1), BM);
  for (let j = 0; j < 6; j++) {
    const a = ((j + 0.5) / 6) * Math.PI * 2;
    w.put(node, w.walnut, stroke(cy, [[a * 0.09, cyl - 0.06], [a * 0.09, cyl + 0.06]], leaf(0.04), 0.003, 0.09, 6), BM);
  }
  for (const y of [cyl - 0.09, cyl + 0.078]) w.put(node, w.brass, turn(new Profile([[y, 0.085], [y + 0.012, 0.085]]), 18, 1), BM);
  // the brass frame round it: a top strap and the standing breech, a cocked hammer
  w.put(node, w.brass, tube([new Vector3(0, cyl - 0.1, mz - 0.05), new Vector3(0, cyl + 0.13, mz - 0.095)], k(0.018), 6), G);
  w.put(node, w.brass, turn(new Profile([[cyl - 0.13, 0.05], [cyl - 0.08, 0.058], [cyl - 0.07, 0.05]]), 12, 1), BM);
  w.put(node, w.brass, tube([new Vector3(0, cyl - 0.11, mz - 0.04), new Vector3(0, cyl - 0.16, mz - 0.09), new Vector3(0, cyl - 0.14, mz - 0.12)], (t) => (0.014 - 0.004 * t), 5, 6), G);
  // the grip: ivory, from under the breech back through the fist, a brass butt cap
  const end = hand.add(new Vector3(0, -0.06, 0.03));
  const gx = hand.x * 0.8;
  w.put(node, w.ivory, tube([new Vector3(0, cyl - 0.1, mz + 0.03), new Vector3(gx * 0.5, (cyl - 0.1 + hand.y) / 2, (mz + 0.03 + hand.z) / 2), new Vector3(gx, hand.y, hand.z), new Vector3(gx, end.y, end.z)], (t) => 0.03 + 0.012 * t, 8, 10), G);
  w.put(node, w.brass, turn(new Profile([[-0.04, 0], [-0.01, 0.046], [0.02, 0.04], [0.035, 0]]), 10, 2), Matrix.Translation(gx, end.y - 0.03, end.z).multiply(G));
  // the trigger guard
  w.put(node, w.brass, tube([new Vector3(0, cyl - 0.06, mz + 0.05), new Vector3(0, cyl - 0.1, mz + 0.1), new Vector3(0, cyl - 0.16, mz + 0.06)], k(0.008), 4, 6), G);

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.14, legLength: 1.1, bulk: 1.05 }, build: quickDraw };
export default design;
