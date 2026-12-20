import { Color3, Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides } from "../shop";

// The musketeer: a nutcracker sentry. A tall stiff guardsman turned like a skittle, enamel tunic under ivory crossbelts
// hung with little powder bottles, a towering enamel shako with a brass sun and an ivory pompom, a white beard round a
// great square jaw full of teeth, and the nutcracker's lever down his back. He shoulders a musket longer than he is:
// a blued gunmetal barrel with brass bands and a brass bell mouth, a walnut stock, a glowing match in the lock and the
// ramrod slung beneath. A little powder keg is strapped across the small of his back. The barrel runs on past the
// game's firing point so the gun is nearly as long as he is tall.
// The gun is built on the game's own `barrel` node (a child of the right hand, scaled 1.6, the barrel along its +Y) so
// the muzzle sits where the game fires from: `musketMuzzle`, 0.49 up that node.

function musketeer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a tall stiff tunic, turned like a skittle: enamel from the hem to the collar
  const tun = new Profile([[-0.14, 0.15], [-0.11, 0.165], [0.0, 0.15], [0.12, 0.14], [0.3, 0.15], [0.4, 0.14], [0.45, 0.1], [0.49, 0.07]], u);
  w.put(b.torso, w.maple, turn(tun, 18, 3));
  w.put(b.torso, w.team, coat(tun, (a) => (-0.125 + 0.01 * Math.sin(a * 5)) * u, k(0.455 * u), 0.011 * u, 20, 7));
  // ivory hem and a brass belt
  w.put(b.torso, w.ivory, coat(tun, k(-0.14 * u), k(-0.112 * u), 0.016 * u, 24, 1));
  w.put(b.torso, w.leather, coat(tun, k(-0.03 * u), k(0.015 * u), 0.022 * u, 24, 2));
  w.put(b.torso, w.brass, plate([[-0.035, -0.03], [0.035, -0.03], [0.035, 0.03], [-0.035, 0.03]].map(([x, y]): Pt => [x * u, y * u]), 0.016 * u, 0.005 * u), at(0, -0.008 * u, tun.r(0) + 0.03 * u));
  // crossbelts front and back: an ivory X
  const rxT = 0.145 * u;
  for (const back of [0, Math.PI * rxT]) {
    for (const sx of [-1, 1]) w.put(b.torso, w.ivory, stroke(tun, [[back + sx * 0.13 * u, 0.42 * u], [back + sx * 0.02 * u, 0.24 * u], [back - sx * 0.11 * u, 0.03 * u]], k(0.04 * u), 0.02 * u, rxT, 14));
  }
  // brass buttons down the front between the belts
  for (const y of [0.33, 0.13]) w.ball(b.torso, w.brass, 0.018 * u, 0, y * u, tun.r(y * u) + 0.016 * u, 8);
  // the bandolier: little turned powder bottles hung off the crossbelt
  for (let j = 0; j < 4; j++) {
    const t = 0.25 + j * 0.2, x = (0.13 - 0.24 * t) * u, y = (0.42 - 0.39 * t) * u, a = x / rxT, r = tun.r(y) + 0.045 * u;
    const bottle = new Profile([[-0.05, 0], [-0.045, 0.022], [-0.01, 0.024], [0.0, 0.012], [0.02, 0.012], [0.025, 0]], u);
    w.put(b.torso, j % 2 ? w.walnut : w.oak, turn(bottle, 10, 2), at(Math.sin(a) * r, y - 0.03 * u, Math.cos(a) * r));
    w.put(b.torso, w.brass, coat(bottle, k(0.0), k(0.02 * u), 0.004 * u, 8, 1), at(Math.sin(a) * r, y - 0.03 * u, Math.cos(a) * r));
  }
  // a powder horn on the hip
  const hs = lr[0].sx;
  w.put(b.torso, w.ivory, tube([new Vector3(hs * 0.17 * u, 0.02 * u, 0.06 * u), new Vector3(hs * 0.2 * u, -0.06 * u, 0.0), new Vector3(hs * 0.19 * u, -0.14 * u, -0.08 * u), new Vector3(hs * 0.15 * u, -0.17 * u, -0.13 * u)], (t) => (0.04 - 0.032 * t) * u, 8, 10));
  w.ball(b.torso, w.brass, 0.042 * u, hs * 0.17 * u, 0.02 * u, 0.06 * u, 10);
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.07, 0.12], [0.02, 0.14], [0.05, 0.12]], u), 16, 2));
  // squared shoulders: a walnut bar with brass-fringed epaulettes
  const yoke = new Profile([[-m.shoulderX, 0.045 * u], [-m.shoulderX * 0.7, 0.055 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.055 * u], [m.shoulderX, 0.045 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // a little powder keg strapped across the small of his back, the lever's end resting on it
  const keg = new Profile([[-0.11, 0.05], [-0.08, 0.066], [0, 0.074], [0.08, 0.066], [0.11, 0.05]], u);
  const kegM = at(0, -0.04 * u, -tun.r(-0.04 * u) - 0.05 * u, 0, 0, Math.PI / 2);
  w.put(b.torso, w.oak, turn(keg, 14, 2), kegM);
  w.put(b.torso, w.team, coat(keg, k(-0.035 * u), k(0.035 * u), 0.005 * u, 16, 1), kegM);
  for (const y of [-0.075, 0.075]) w.put(b.torso, w.brass, coat(keg, k((y - 0.012) * u), k((y + 0.012) * u), 0.007 * u, 16, 1), kegM);
  w.ball(b.torso, w.brass, 0.018 * u, 0.045 * u, -0.04 * u, -tun.r(-0.04 * u) - 0.05 * u - 0.068 * u, 8);

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.058 * u);
    // enamel sleeves with ivory cuffs, brass epaulette on top
    const sl = new Profile([[-m.upperArm * 0.98, 0.05 * u], [-m.upperArm * 0.9, 0.062 * u], [-m.upperArm * 0.4, 0.066 * u], [-0.02 * u, 0.064 * u], [0.04 * u, 0.04 * u]]);
    w.put(s.sh, w.team, turn(sl, 14, 2));
    w.put(s.sh, w.brass, turn(new Profile([[-0.03, 0.07], [0.0, 0.082], [0.035, 0.07], [0.06, 0.03], [0.065, 0]], u), 16, 2), at(s.sx * 0.015 * u, 0.0, 0, 0, 0, -s.sx * 0.3));
    for (let j = 0; j < 4; j++) {
      const a = (j / 3 - 0.5) * 2.4;
      w.put(s.sh, w.brass, tube([new Vector3(s.sx * 0.07 * u * Math.cos(a) * 0.5 + s.sx * 0.05 * u, -0.005 * u, Math.sin(a) * 0.065 * u), new Vector3(s.sx * 0.09 * u, -0.07 * u, Math.sin(a) * 0.07 * u)], k(0.008 * u), 4));
    }
    const fa = w.limb(s.el, m.foreArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.05 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.45), k(-0.02 * u), 0.012 * u, 14, 3));
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.62), k(-m.foreArm * 0.45), 0.02 * u, 14, 2));
    w.fist(s.ha, 0.058 * u, s.sx, w.ivory);
    // straight ivory trousers with a team stripe, tall black boots
    const th = w.limb(s.hp, m.thigh, 0.066 * u, 0.056 * u, w.ivory, w.walnut, 0.07 * u);
    w.put(s.hp, w.team, stroke(th, [[s.sx * 0.06 * u * 1.4, -0.02 * u], [s.sx * 0.06 * u * 1.4, -m.thigh * 0.9]], k(0.025 * u), 0.006 * u, 0.06 * u, 4));
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.056 * u, 0.05 * u, w.ivory, w.walnut, 0.058 * u);
    w.put(s.kn, w.ink, coat(sh, k(-m.shin * 0.9), (a) => -m.shin * (0.3 - 0.08 * Math.max(0, Math.cos(a))), 0.014 * u, 16, 3));
    w.clog(s.kn, 0.075 * u, 0.15 * u, 0.08 * u, w.ink, w.walnut);
  }

  // head: a tall block of a face, all jaw, under a towering shako
  const hu = u * 1.12;
  const head = new Profile([[-0.04, 0.06], [0.0, 0.12], [0.03, 0.14], [0.15, 0.145], [0.24, 0.135], [0.27, 0.1], [0.28, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const rx = 0.145 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // the white beard framing the jaw, round the sides and under the chin
  w.put(b.neck, w.ivory, coat(head, k(-0.035 * hu), (a) => (0.03 + 0.1 * Math.max(0, Math.cos(a - 0.0)) ** 0.6 * (Math.abs(Math.sin(a)) > 0.25 ? 1 : 0.55)) * hu, 0.016 * hu, 24, 3));
  // the mouth: a long ink slot, square teeth in it
  w.put(b.neck, w.ink, blob(head, 0, 0.068 * hu, 0.075 * hu, 0.026 * hu, 0.022 * hu, rx));
  for (let j = 0; j < 5; j++) w.put(b.neck, w.ivory, blob(head, (-0.052 + j * 0.026) * hu, 0.074 * hu, 0.01 * hu, 0.012 * hu, 0.03 * hu, rx));
  // a fierce moustache, a red nose, slit eyes under heavy brows, rouge cheeks
  for (const x of [-1, 1]) {
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.005, 0.11], [x * 0.05, 0.1], [x * 0.1, 0.112], [x * 0.125, 0.135]]), tail(0.04 * hu), e * 2.6, rx, 14));
    w.part(b.neck, "eyes", new Vector3(0, 0.165 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.165], [x * 0.06, 0.162], [x * 0.09, 0.168]]), leaf(0.018 * hu), e, rx, 8)));
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.022, 0.19], [x * 0.06, 0.196], [x * 0.105, 0.21]]), leaf(0.03 * hu), e * 1.2, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.135 * hu, 0.024 * hu, 0.02 * hu, e * 0.7, rx));
  }
  w.ball(b.neck, w.rouge, 0.03 * hu, 0, 0.135 * hu, head.r(0.135 * hu) + 0.008 * hu, 10);

  // the shako: a tall enamel drum, brass bands, a brass sun on the front, an ivory pompom, a walnut peak
  const shako = new Profile([[0, 0.15], [0.02, 0.156], [0.3, 0.172], [0.32, 0.17], [0.33, 0]], hu);
  const sM = at(0, 0.225 * hu, -0.005 * hu, -0.06);
  w.put(b.neck, w.team, turn(shako, 20, 2), sM);
  w.put(b.neck, w.brass, coat(shako, k(0.0), k(0.03 * hu), 0.008 * hu, 26, 1), sM);
  w.put(b.neck, w.brass, coat(shako, k(0.285 * hu), k(0.31 * hu), 0.008 * hu, 26, 1), sM);
  w.put(b.neck, w.walnut, coat(shako, k(0.31 * hu), k(0.33 * hu), 0.004 * hu, 26, 1), sM);
  const sun: Pt[] = Array.from({ length: 24 }, (_, j): Pt => { const a = (j / 24) * Math.PI * 2, r = (j % 2 ? 0.045 : 0.075) * hu; return [Math.cos(a) * r, Math.sin(a) * r]; });
  w.put(b.neck, w.brass, plate(sun, 0.02 * hu, 0.006 * hu), at(0, 0.14 * hu, shako.r(0.14 * hu) + 0.008 * hu, 0.06).multiply(sM));
  w.ball(b.neck, w.ivory, 0.07 * hu, 0, 0.385 * hu, 0.02 * hu, 12);
  w.put(b.neck, w.ivory, turn(new Profile([[0, 0.02], [0.03, 0.025], [0.06, 0]], hu), 8, 1), at(0, 0.325 * hu, 0.02 * hu).multiply(sM));
  const peak: Pt[] = Array.from({ length: 13 }, (_, j): Pt => { const a = (j / 12) * Math.PI; return [Math.cos(a) * 0.15 * hu, -Math.sin(a) * 0.1 * hu]; });
  w.put(b.neck, w.ink, plate(peak, 0.016 * hu, 0.005 * hu), at(0, 0.235 * hu, 0.13 * hu, Math.PI / 2 - 0.3));

  // the nutcracker's lever: a long walnut handle hinged at the back of the head, lying down the back
  w.put(b.neck, w.ivory, tube([new Vector3(0, 0.08 * hu, -0.13 * hu), new Vector3(0, 0.02 * hu, -0.2 * hu), new Vector3(0, -0.18 * hu, -0.22 * hu), new Vector3(0, -0.36 * hu, -0.21 * hu)], (t) => (0.03 + 0.012 * t) * hu, 8, 12));
  w.ball(b.neck, w.brass, 0.04 * hu, 0, 0.09 * hu, -0.13 * hu, 10);
  w.ball(b.neck, w.brass, 0.05 * hu, 0, -0.38 * hu, -0.21 * hu, 10);

  // the musket, on the game's barrel node (scaled 1.6; the barrel runs up its +Y, the muzzle 0.49 up)
  const gunNode: TransformNode = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "barrel" && n.parent === b.rightHand) ?? b.rightHand;
  const onBarrel = gunNode !== b.rightHand;
  const g = onBarrel ? 1 / gunNode.scaling.y : 1;
  const G = onBarrel ? Matrix.Scaling(g, g, g) : Matrix.RotationX(0.96).multiply(Matrix.Translation(0.04 * u, 0.55 * u, 0.25 * u));
  const muzzle = 0.49 / g;
  // the barrel runs on past the firing point: a long fowling-piece of a musket, nearly as long as he is tall
  const tip = muzzle + 0.36;
  // hand position in the barrel's frame, to set the grip under it
  const hand = onBarrel ? Vector3.TransformCoordinates(Vector3.Zero(), Matrix.Invert(Matrix.Compose(gunNode.scaling, gunNode.rotationQuaternion ?? Quaternion.FromEulerVector(gunNode.rotation), gunNode.position))).scale(1 / g) : new Vector3(0, -0.52, 0.3);
  const hz = Math.sign(hand.z) || 1;
  const B = (pts: [number, number][]) => new Profile(pts.map(([y, r]): Pt => [y, r]));
  // barrel: blued gunmetal (no candy stripes: those belong to the lances), brass bands, a brass bell mouth
  const iron = { mat: ctx.mat("metal", new Color3(0.13, 0.14, 0.17), { metallic: 0.55, roughness: 0.3 }), grain: 0 };
  const bar = B([[-0.5, 0.034], [-0.3, 0.036], [0.3, 0.031], [tip - 0.1, 0.028], [tip - 0.035, 0.042], [tip - 0.005, 0.06], [tip, 0.055]]);
  w.put(gunNode, iron, turn(bar, 12, 2), G);
  for (const y of [-0.3, 0.15, 0.6]) w.put(gunNode, w.brass, coat(bar, k(y), k(y + 0.035), 0.007, 12, 1), G);
  w.put(gunNode, w.brass, coat(bar, k(tip - 0.07), k(tip), 0.006, 14, 2), G);
  w.put(gunNode, w.ink, turn(B([[tip - 0.002, 0.04], [tip + 0.001, 0.04], [tip + 0.002, 0]]), 10, 1), G);
  // the stock: walnut under the barrel, dropping into a broad butt past the hand
  const zs = hz * 0.035;
  const stockPts: Pt[] = [[0.0, 0.6], [0.02, 0.6], [0.035, -0.3], [0.05, -0.45], [0.075, -0.6], [0.12, -0.82], [0.14, -0.9], [0.142, -0.93], [0.0, -0.93], [-0.014, -0.8], [-0.012, -0.55], [-0.012, -0.3], [-0.01, 0.6]];
  const stockM = Matrix.RotationY(-hz * Math.PI / 2);
  w.put(gunNode, w.oak, plate(stockPts, 0.055, 0.016), stockM.multiply(G));
  // a team enamel inlay on the butt, a brass butt plate
  w.put(gunNode, w.team, plate([[0.03, -0.64], [0.08, -0.66], [0.115, -0.84], [0.02, -0.84]], 0.062, 0.01), stockM.multiply(G));
  w.put(gunNode, w.brass, plate([[-0.01, -0.92], [0.14, -0.92], [0.145, -0.955], [-0.01, -0.955]], 0.06, 0.008), stockM.multiply(G));
  void zs;
  // the lock: a brass plate, the serpentine with a glowing match cord
  const lockM = at(0, 0, 0).multiply(stockM).multiply(G);
  w.put(gunNode, w.brass, plate([[0.0, -0.26], [0.05, -0.26], [0.05, -0.4], [0.0, -0.4]], 0.07, 0.008), lockM);
  w.put(gunNode, w.walnut, tube([new Vector3(0.04, -0.3, 0), new Vector3(0.0, -0.36, 0.0), new Vector3(-0.04, -0.32, 0)].map((v) => Vector3.TransformCoordinates(v, stockM)), k(0.009), 5, 6), G);
  w.put(gunNode, w.flame, turn(B([[-0.015, 0], [0, 0.012], [0.02, 0]]), 8, 1), at(0, 0, 0).multiply(Matrix.Translation(...Vector3.TransformCoordinates(new Vector3(-0.045, -0.31, 0), stockM).asArray() as [number, number, number])).multiply(G));
  // the ramrod beneath the barrel
  const rr = Vector3.TransformCoordinates(new Vector3(0.025, 0, 0), stockM);
  w.put(gunNode, w.walnut, tube([new Vector3(rr.x, -0.28, rr.z), new Vector3(rr.x, tip - 0.12, rr.z)], k(0.009), 5), G);
  w.put(gunNode, w.brass, tube([new Vector3(rr.x, tip - 0.135, rr.z), new Vector3(rr.x, tip - 0.105, rr.z)], k(0.013), 6), G);

  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.08, torsoLength: 1.05 }, build: musketeer };
export default design;
