import { Matrix, Quaternion, Vector3, type Mesh, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, sides } from "../shop";

// The spear thrower: a lanky cockatoo-crested hunter hefting one fat turned spear as long as he is tall - a broad
// brass leaf blade, a ringed enamel shaft, a tassel at the butt - with two more standing up in a tube on his back.
// Tongue out, one eye on the far target.

function spearThrower(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const ls = sides(ctx)[0].sx;

  /** A heavy spear built up +Y from the butt: tassel knob, ringed enamel shaft, brass collar, broad leaf blade */
  const spear = (joint: TransformNode, M: Matrix, L: number, r: number, rings = true) => {
    const shaft = new Profile([[0, r * 0.7], [r * 0.6, r * 1.3], [r * 2.2, r * 1.3], [r * 2.6, r * 0.9], [L * 0.5, r * 1.05], [L - r * 7, r * 0.95], [L - r * 6.5, r * 0.8]]);
    w.put(joint, w.maple, turn(shaft, 10, 2), M);
    if (rings) for (const [a, h] of [[0.12, 0.1], [0.3, 0.05], [0.42, 0.18], [0.66, 0.05]]) w.put(joint, w.team, coat(shaft, k(L * a), k(L * (a + h)), r * 0.12, 10, 1), M);
    // brass collar and the leaf blade, flat and broad, with a walnut midrib
    const y0 = L - r * 7;
    w.put(joint, w.brass, turn(new Profile([[0, r * 1.2], [r * 0.5, r * 1.6], [r * 1.6, r * 1.5], [r * 2.2, r * 1.1]]), 10, 1), at(0, y0, 0).multiply(M));
    const bl = r * 3.4, bh = r * 11;
    const blade: Pt[] = [[0, 0], [bl * 0.55, bh * 0.08], [bl, bh * 0.35], [bl * 0.8, bh * 0.62], [bl * 0.35, bh * 0.86], [0, bh], [-bl * 0.35, bh * 0.86], [-bl * 0.8, bh * 0.62], [-bl, bh * 0.35], [-bl * 0.55, bh * 0.08]];
    w.put(joint, w.brass, plate(blade, r * 0.9, r * 0.3), at(0, y0 + r * 1.6, 0).multiply(M));
    w.put(joint, w.walnut, tube([new Vector3(0, y0 + r * 1.5, 0), new Vector3(0, y0 + r * 1.6 + bh * 0.8, 0)], (t) => r * (0.6 - 0.4 * t), 6), M);
    // a fat enamel counterweight knob on the butt, so the throw lands heavy
    w.put(joint, w.team, turn(new Profile([[-r * 2.4, 0], [-r * 1.8, r * 1.5], [-r * 0.6, r * 1.9], [r * 0.6, r * 1.5], [r * 1.2, r * 1.0]]), 12, 2), M);
  };

  // a long peg torso dipped in enamel with a walnut zigzag band painted round the chest
  const peg = new Profile([[-0.12, 0.1], [-0.08, 0.115], [0.04, 0.105], [0.18, 0.11], [0.29, 0.12], [0.37, 0.1], [0.42, 0.06], [0.46, 0.05]], u);
  w.put(b.torso, w.maple, turn(peg, 20, 3));
  w.put(b.torso, w.team, coat(peg, (a) => (-0.11 + 0.012 * Math.sin(a * 4)) * u, (a) => (0.37 + 0.012 * Math.sin(a * 5 + 1)) * u, 0.011 * u, 26, 9));
  w.put(b.torso, w.ivory, coat(peg, (a) => (0.2 + 0.035 * Math.abs(Math.sin(a * 4))) * u, (a) => (0.235 + 0.035 * Math.abs(Math.sin(a * 4))) * u, 0.017 * u, 48, 2));
  // a short enamel kilt of pointed tabs (not a hide wrap), under a brass-studded belt
  const skirt = new Profile([[-0.2, 0.135], [-0.12, 0.125], [-0.04, 0.115], [0.0, 0.11]], u);
  w.put(b.hip, w.team, coat(skirt, (a) => (-0.2 + 0.06 * Math.abs(Math.sin(a * 5))) * u, k(0.0), 0.005 * u, 40, 3));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.095], [0.02, 0.11], [0.05, 0.1]], u), 16, 2));
  w.put(b.torso, w.leather, coat(peg, k(-0.03 * u), k(0.015 * u), 0.019 * u, 22, 2));
  for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2 + 0.3, r = peg.r(-0.008 * u) + 0.026 * u; w.ball(b.torso, w.brass, 0.014 * u, Math.sin(a) * r, -0.008 * u, Math.cos(a) * r, 8); }
  const yoke = new Profile([[-m.shoulderX, 0.034 * u], [-m.shoulderX * 0.7, 0.042 * u], [0, 0.04 * u], [m.shoulderX * 0.7, 0.042 * u], [m.shoulderX, 0.034 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the tube on his back with two spare spears standing up out of it
  const qr = 0.075 * u, qh = 0.4 * u;
  const pot = new Profile([[0, qr * 0.9], [0.015 * u, qr], [qh - 0.02 * u, qr], [qh, qr * 1.08]]);
  const qM = at(0, 0, 0, 0, 0, -ls * 0.6).multiply(Matrix.Translation(ls * 0.04 * u, -0.05 * u, -0.16 * u));
  w.put(b.torso, w.walnut, turn(pot, 16, 1), qM);
  for (const y of [0.03 * u, qh - 0.05 * u]) w.put(b.torso, w.team, coat(pot, k(y), k(y + 0.035 * u), 0.008 * u, 16, 1), qM);
  for (const [x, z, L] of [[0.025, 0.01, 1.05], [-0.028, -0.012, 0.95]]) spear(b.torso, at(x * u, 0.04 * u, z * u).multiply(qM), L * u, 0.024 * u, false);
  w.put(b.torso, w.leather, tube([
    new Vector3(-ls * 0.1 * u, top + 0.02 * u, -0.07 * u), new Vector3(-ls * 0.06 * u, top + 0.02 * u, 0.08 * u),
    new Vector3(ls * 0.03 * u, 0.2 * u, peg.r(0.2 * u) + 0.014 * u), new Vector3(ls * 0.1 * u, 0.06 * u, peg.r(0.06 * u) + 0.012 * u),
    new Vector3(ls * 0.13 * u, 0.0, 0.0), new Vector3(ls * 0.06 * u, 0.04 * u, -0.13 * u),
  ], k(0.014 * u), 6, 24));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // a big enamel shoulder cap
    w.put(s.sh, w.team, turn(new Profile([[-0.08, 0.075], [-0.03, 0.09], [0.02, 0.08], [0.05, 0.045], [0.06, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    const fa = w.limb(s.el, m.foreArm, 0.038 * u, 0.032 * u, w.maple, w.walnut, 0.04 * u);
    // brass arm rings
    for (const y of [0.55, 0.7]) w.put(s.el, w.brass, coat(fa, k(-m.foreArm * y), k(-m.foreArm * y + 0.025 * u), 0.008 * u, 12, 1));
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.056 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.042 * u, 0.034 * u, w.maple, w.walnut, 0.046 * u);
    // an enamel garter under each knee and bare wooden feet
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.3), k(-m.shin * 0.2), 0.012 * u, 12, 1));
    w.clog(s.kn, 0.055 * u, 0.13 * u, 0.06 * u, w.maple, w.walnut);
  }

  // head: a long egg with a fan crest of turned enamel quills, one eye shut sighting, tongue out
  const hu = u * 1.12;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.09], [0.08, 0.145], [0.18, 0.152], [0.27, 0.125], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.35 ? 0.245 + 0.03 * Math.cos(a) : 0.08 + 0.02 * Math.sin(a * 3)) * hu, k(0.33 * hu), 0.01 * hu, 36, 5));
  const quill = new Profile([[0, 0.018], [0.05, 0.03], [0.16, 0.034], [0.24, 0.02], [0.27, 0]], hu);
  for (let j = 0; j < 5; j++) {
    const t = (j - 2) / 2, qq = at(t * 0.035 * hu, 0.26 * hu, -0.03 * hu - Math.abs(t) * 0.02 * hu, -0.35 - Math.abs(t) * 0.25, 0, -t * 0.55, 1, 1 - Math.abs(t) * 0.18);
    w.put(b.neck, j === 2 ? w.ivory : w.team, turn(quill, 10, 2), qq);
  }
  w.ball(b.neck, w.brass, 0.035 * hu, 0, 0.3 * hu, -0.035 * hu, 10);

  const rx = 0.152 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  w.part(b.neck, "eyes", new Vector3(0, 0.1597 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[ls * 0.03, 0.16], [ls * 0.06, 0.163], [ls * 0.09, 0.156]]), leaf(0.016 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[ls * 0.025, 0.19], [ls * 0.06, 0.205], [ls * 0.1, 0.2]]), leaf(0.013 * hu), e, rx, 8));
  w.part(b.neck, "eyes", new Vector3(0, 0.1633 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.03, 0.17], [-ls * 0.06, 0.155], [-ls * 0.09, 0.165]]), leaf(0.016 * hu), e, rx, 8)));
  w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.025, 0.176], [-ls * 0.06, 0.19], [-ls * 0.1, 0.178]]), leaf(0.012 * hu), e, rx, 8));
  // three stripes of war paint on each cheek
  for (const x of [-1, 1]) for (const dy of [0, 0.024]) w.put(b.neck, w.team, stroke(head, F([[x * 0.06, 0.115 - dy], [x * 0.11, 0.11 - dy]]), leaf(0.014 * hu), e, rx, 6));
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.068], [0.0, 0.062], [0.035, 0.07]]), leaf(0.012 * hu), e, rx, 8));
  w.put(b.neck, w.rouge, blob(head, -ls * 0.03 * hu, 0.055 * hu, 0.012 * hu, 0.014 * hu, e * 1.6, rx));

  // the spear in the throwing hand, built on the game's own javelin (the "shaft" node in that hand), so the missile is a copy of the node with
  // everything on it. The game's javelin is strapped on blade up the forearm, away from the enemy, and turned about in the fist for the cock;
  // this one is the other way round for good (state "pointsOut": no turn in the fist, and the missile is laid blade-first): the blade runs
  // out past the fingers, at the enemy as he stands and up over his head as the arm goes up. It is held a quarter of the way up from the butt.
  const L = 1.7 * u, r = 0.038 * u;
  const shaft = b.rightHand.getChildren().find((n) => n.name === "shaft") as Mesh | undefined;
  if (shaft) {
    const g = 1 / (shaft.scaling.y || 1), G = Matrix.Scaling(g, g, g);
    const seat = Matrix.Compose(shaft.scaling, Quaternion.FromEulerAngles(shaft.rotation.x, shaft.rotation.y, shaft.rotation.z), shaft.position).invert();
    const fist = Vector3.TransformCoordinates(Vector3.Zero(), seat).y;
    shaft.state = "pointsOut";
    spear(shaft, G.multiply(Matrix.RotationX(Math.PI)).multiply(Matrix.Translation(0, fist + 0.26 * L * g, 0)), L, r);
    // the leather wrap where the fist holds it
    w.put(shaft, w.leather, coat(new Profile([[-0.06 * u, r * 1.25], [0.06 * u, r * 1.25]]), k(-0.06 * u), k(0.06 * u), 0.004 * u, 10, 1), G.multiply(Matrix.Translation(0, fist, 0)));
  } else {
    const lean = Matrix.RotationX(0.3).multiply(Matrix.RotationZ(-sides(ctx)[1].sx * 0.35)), grip = Matrix.Translation(0, -L * 0.24, 0).multiply(lean);
    w.thrown(b.rightHand, grip, () => spear(b.rightHand, Matrix.Identity(), L, r));
  }

  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.1, bulk: 0.85 }, build: spearThrower };
export default design;
