import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides } from "../shop";

// The gunslinger: a dolly-peg outlaw, the slimmest turned peg in the toy box, who would snap in two at the first knock.
// A wide team poncho with an ivory zig-zag hangs off his narrow shoulders, two bandoliers of brass shells cross over it,
// a bandana is pulled up over his nose under a broad flat-brimmed hat, and his legs end in tall boots with brass spurs.
// In each fist he levels a pepperbox: a fat bundle of six brass barrels round a team-enamel core, an ivory grip curling
// into his fist - two little hand-cranked volley guns, built for bursts. Each one is built on the game's own `flintlock`
// node in that hand (scaled 1.6, firing up its +Y), so the bundle's mouth sits on the `musketMuzzle` the game fires from.

function gunFrame(ctx: DesignContext, hand: TransformNode) {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "flintlock" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.RotationX(1.2).multiply(Matrix.Translation(0, 0.08, 0.14)), hand: new Vector3(0, -0.1, 0.0), muzzle: new Vector3(0, 0.468, -0.076) };
  const g = 1 / node.scaling.y;
  const inv = Matrix.Invert(Matrix.Compose(node.scaling, node.rotationQuaternion ?? Quaternion.FromEulerVector(node.rotation), node.position));
  const mz = node.getChildTransformNodes(true).find((n) => n.name === "musketMuzzle");
  const muzzle = (mz ? mz.position.clone() : new Vector3(0, 0.2927, -0.0477)).scale(node.scaling.y);
  return { node, G: Matrix.Scaling(g, g, g), hand: Vector3.TransformCoordinates(Vector3.Zero(), inv).scale(node.scaling.y), muzzle };
}

function gunslinger(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // the peg: a slim turned body, narrow at the waist
  const peg = new Profile([[-0.1 * u, 0.09 * u], [-0.04 * u, 0.1 * u], [0.1 * u, 0.085 * u], [top - 0.04 * u, 0.1 * u], [top + 0.03 * u, 0.08 * u], [m.torso, 0.045 * u]]);
  w.put(b.torso, w.maple, turn(peg, 18, 3));
  // the poncho: a wide team cone from the throat, its hem dipping to a point front and back
  const pon = new Profile([[0.06 * u, 0.42 * u], [0.2 * u, 0.34 * u], [top - 0.02 * u, 0.25 * u], [top + 0.05 * u, 0.13 * u], [m.torso - 0.03 * u, 0.075 * u], [m.torso + 0.01 * u, 0.06 * u]]);
  const hem = (a: number) => (0.1 + 0.12 * (1 - Math.abs(Math.cos(a)))) * u + 0.01 * u * Math.sin(a * 9);
  w.put(b.torso, w.team, coat(pon, hem, k(m.torso), 0, 48, 8));
  // an ivory zig-zag band near the hem and a fringe of walnut tassels
  const zig = (a: number) => hem(a) + 0.05 * u + 0.02 * u * Math.abs(((a * 12) / Math.PI) % 2 - 1);
  w.put(b.torso, w.ivory, coat(pon, zig, (a) => zig(a) + 0.032 * u, 0.008 * u, 96, 1));
  for (let j = 0; j < 20; j++) {
    const a = ((j + 0.5) / 20) * Math.PI * 2, y = hem(a), r = pon.r(y) + 0.004 * u;
    w.put(b.torso, w.walnut, tube([new Vector3(Math.sin(a) * r, y + 0.02 * u, Math.cos(a) * r), new Vector3(Math.sin(a) * (r + 0.01 * u), y - 0.05 * u, Math.cos(a) * (r + 0.01 * u))], (t) => (0.012 - 0.006 * t) * u, 4));
  }
  // two bandoliers of brass shells crossing over the poncho, front and back
  const rxP = 0.25 * u;
  for (const sx of [-1, 1]) {
    for (const back of [false, true]) {
      const pts: Pt[] = [[sx * 0.2 * u, top + 0.0 * u], [sx * 0.02 * u, top - 0.13 * u], [-sx * 0.18 * u, top - 0.26 * u]];
      const P = back ? pts.map(([x, y]): Pt => [Math.PI * rxP + x, y]) : pts;
      w.put(b.torso, w.leather, stroke(pon, P, k(0.045 * u), 0.012 * u, rxP, 10));
      if (!back) for (let q = 0; q < 5; q++) {
        const t = (q + 0.5) / 5, x = sx * 0.2 * u + (-sx * 0.38 * u) * t, y = top - 0.26 * u * t, a = x / rxP, r = pon.r(y) + 0.025 * u;
        w.put(b.torso, w.brass, turn(new Profile([[-0.025, 0.011], [0.012, 0.011], [0.025, 0]], u), 6, 1), at(Math.sin(a) * r, y, Math.cos(a) * r));
      }
    }
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.07, 0.09], [0.02, 0.105], [0.05, 0.09]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.035 * u], [-m.shoulderX * 0.6, 0.042 * u], [0, 0.04 * u], [m.shoulderX * 0.6, 0.042 * u], [m.shoulderX, 0.035 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.048 * u);
    const fa = w.limb(s.el, m.foreArm, 0.036 * u, 0.032 * u, w.maple, w.walnut, 0.042 * u);
    // ivory shirt cuffs
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.6), 0.014 * u, 12, 2));
    w.fist(s.ha, 0.048 * u, s.sx, w.maple);
    // the peg's split legs: long, thin, walnut-stained trousers to the boot
    w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.oak, w.walnut, 0.055 * u);
    w.limb(s.kn, m.shin - 0.03 * u, 0.042 * u, 0.036 * u, w.oak, w.walnut, 0.046 * u);
    // tall boots: a turned leather shaft, a pointed toe, a brass spur star at the heel
    const boot = new Profile([[-m.shin + 0.02 * u, 0.05 * u], [-m.shin * 0.6, 0.05 * u], [-m.shin * 0.45, 0.062 * u]]);
    w.put(s.kn, w.leather, turn(boot, 12, 2));
    w.clog(s.kn, 0.06 * u, 0.17 * u, 0.07 * u, w.leather, w.walnut);
    const sy = -m.shin + 0.05 * u, sz = -0.065 * u;
    w.put(s.kn, w.brass, tube([new Vector3(0, sy, -0.04 * u), new Vector3(0, sy, sz)], k(0.008 * u), 4));
    const rowel: Pt[] = Array.from({ length: 12 }, (_, j): Pt => { const a = (j / 12) * Math.PI * 2, r = (j % 2 ? 0.012 : 0.035) * u; return [Math.cos(a) * r, Math.sin(a) * r]; });
    w.put(s.kn, w.brass, plate(rowel, 0.008 * u, 0.003 * u), at(0, sy, sz - 0.02 * u, 0, Math.PI / 2));

    // ---- the pepperbox in this fist ----
    const { node, G, hand, muzzle } = gunFrame(ctx, s.ha);
    const my = muzzle.y, mz = muzzle.z;
    const breech = hand.y + 0.1;
    const BM = Matrix.Translation(0, 0, mz).multiply(G);
    // the core: a team-enamel spindle the barrels are bound round, a brass crank cap at the breech
    w.put(node, w.team, turn(new Profile([[breech - 0.02, 0.045], [breech + 0.04, 0.05], [my - 0.06, 0.04], [my - 0.04, 0.03]]), 12, 1), BM);
    // six brass barrels round it, flared at the mouth
    const bar = new Profile([[breech + 0.02, 0.016], [my - 0.03, 0.014], [my - 0.012, 0.019], [my, 0.019]]);
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2 + 0.26, R = 0.04;
      w.put(node, w.brass, turn(bar, 8, 1), Matrix.Translation(Math.sin(a) * R, 0, Math.cos(a) * R + mz).multiply(G));
      w.put(node, w.ink, turn(new Profile([[my - 0.002, 0.012], [my + 0.002, 0.012], [my + 0.003, 0]]), 6, 1), Matrix.Translation(Math.sin(a) * R, 0, Math.cos(a) * R + mz).multiply(G));
    }
    // binding rings: ivory at the mouth, team in the middle, the drum of the breech
    const shell = new Profile([[breech - 0.03, 0.068], [breech, 0.072], [breech + 0.1, 0.072], [breech + 0.12, 0.064]]);
    w.put(node, w.pewter, turn(shell, 14, 1), BM);
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2 + 0.26;
      w.put(node, w.team, plate([[-0.016, 0], [0.016, 0], [0.016, 0.09], [-0.016, 0.09]], 0.012, 0.004), at(Math.sin(a) * 0.072, breech + 0.0, Math.cos(a) * 0.072 + mz, 0, a).multiply(G));
    }
    w.put(node, w.ivory, turn(new Profile([[my - 0.05, 0.062], [my - 0.04, 0.065], [my - 0.02, 0.065], [my - 0.012, 0.06]]), 14, 1), BM);
    w.put(node, w.team, turn(new Profile([[my * 0.6 - 0.02, 0.06], [my * 0.6, 0.063], [my * 0.6 + 0.02, 0.06]]), 14, 1), BM);
    // the crank cap and hammer at the breech
    w.put(node, w.brass, turn(new Profile([[breech - 0.08, 0], [breech - 0.07, 0.04], [breech - 0.03, 0.06], [breech - 0.02, 0.05]]), 12, 1), BM);
    // the grip: ivory, from under the breech down through the fist, a brass pommel at its foot
    const end = hand.add(new Vector3(0, -0.07, 0.02));
    const gx = hand.x * 0.8;
    w.put(node, w.ivory, tube([new Vector3(0, breech - 0.04, mz + 0.05), new Vector3(gx * 0.5, (breech + hand.y) / 2, (mz + 0.05 + hand.z) / 2), new Vector3(gx, hand.y, hand.z), new Vector3(gx, end.y, end.z)], (t) => 0.028 + 0.01 * t, 8, 10), G);
    w.put(node, w.brass, turn(new Profile([[-0.04, 0], [-0.01, 0.04], [0.02, 0.034], [0.035, 0]]), 10, 2), Matrix.Translation(gx, end.y - 0.03, end.z).multiply(G));
    w.put(node, w.brass, tube([new Vector3(0, breech - 0.01, mz + 0.075), new Vector3(0, breech - 0.05, mz + 0.11), new Vector3(0, breech - 0.1, mz + 0.08)], k(0.007), 4, 6), G);
  }

  // ---- the head: a round peg knob, the bandana up over his nose, squinting under a broad hat ----
  const hu = u * 1.05;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.085], [0.06, 0.125], [0.14, 0.135], [0.22, 0.115], [0.28, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.135 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // the bandana: team enamel from the chin to the bridge of the nose, a point hanging under the chin
  w.put(b.neck, w.team, coat(head, k(-0.035 * hu), (a) => (0.105 - 0.03 * (1 - Math.max(0, Math.cos(a)))) * hu, e * 1.4, 28, 5));
  w.put(b.neck, w.team, plate([[-0.08, 0], [0.08, 0], [0, -0.1]].map(([x, y]): Pt => [x * hu, y * hu]), 0.02 * hu, 0.006 * hu), at(0, 0.0, 0.1 * hu, -0.25));
  for (const x of [-1, 1]) {
    // a hard squint and a low brow
    w.part(b.neck, "eyes", new Vector3(0, 0.1353 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.138], [x * 0.055, 0.132], [x * 0.09, 0.136]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.015, 0.16], [x * 0.06, 0.168], [x * 0.1, 0.162]]), tail(0.022 * hu), e, rx, 8));
  }
  // the hat: a creased crown and a wide flat brim, turned up a little at the sides
  const hatM = at(0, 0.2 * hu, -0.02 * hu, -0.22);
  const brim: Pt[] = Array.from({ length: 28 }, (_, j): Pt => { const a = (j / 28) * Math.PI * 2; return [Math.cos(a) * 0.33 * hu, Math.sin(a) * 0.27 * hu]; });
  w.put(b.neck, w.oak, plate(brim, 0.025 * hu, 0.01 * hu, (x) => -(x * x) / (1.1 * hu)), at(0, 0, 0, Math.PI / 2).multiply(hatM));
  const crown = new Profile([[0.0, 0.15], [0.04, 0.152], [0.12, 0.14], [0.155, 0.11], [0.165, 0.0]], hu);
  w.put(b.neck, w.oak, turn(crown, 20, 2), Matrix.Scaling(1, 1, 0.85).multiply(hatM));
  // the crease down the top
  w.put(b.neck, w.walnut, tube([new Vector3(0, 0.16 * hu, -0.08 * hu), new Vector3(0, 0.15 * hu, 0), new Vector3(0, 0.155 * hu, 0.07 * hu)], k(0.012 * hu), 5, 6), Matrix.Scaling(1, 1, 0.85).multiply(hatM));
  // a team band with a brass concho
  w.put(b.neck, w.team, coat(crown, k(0.012 * hu), k(0.05 * hu), 0.006 * hu, 20, 1), Matrix.Scaling(1, 1, 0.85).multiply(hatM));
  w.put(b.neck, w.brass, turn(new Profile([[0, 0.026], [0.012, 0.024], [0.018, 0]], hu), 10, 1), at(0, 0.03 * hu, 0.14 * hu, Math.PI / 2).multiply(hatM));
  void blob;
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.8, legLength: 1.08 }, build: gunslinger };
export default design;
