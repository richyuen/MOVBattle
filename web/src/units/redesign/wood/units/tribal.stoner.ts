import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, sides, ballGeo } from "../shop";

// The stoner: a little round pot-bellied kid with an upturned enamel pot jammed down over his ears for a helmet and a
// big enamel basket on his back heaped with smooth river pebbles. One pebble cocked up behind his ear to lob,
// cheeks puffed, eyes squeezed shut with the effort.

function stoner(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const ls = sides(ctx)[0].sx;
  const slate: Stain = { mat: ctx.mat("wood", new Color3(0.5, 0.45, 0.4), { roughness: 0.3, emissive: new Color3(0.045, 0.04, 0.035) }), grain: 0 };
  const sand: Stain = { mat: ctx.mat("wood", new Color3(0.6, 0.45, 0.3), { roughness: 0.3, emissive: new Color3(0.04, 0.03, 0.02) }), grain: 0 };
  const stones = [slate, sand, w.oak, slate, sand, w.oak];

  /** A smooth, slightly flattened river pebble */
  const pebble = (joint: typeof b.hip, x: number, y: number, z: number, r: number, j: number) =>
    w.put(joint, stones[j % stones.length], ballGeo(r, 10), at(x, y, z, j * 0.7, j * 1.3, j * 0.4, 1.15, 0.78, 1));

  // a round pot belly: the enamel smock over a fat turned body, a walnut sash with a pebble pouch
  const pot = new Profile([[-0.13, 0.1], [-0.09, 0.18], [0.0, 0.215], [0.1, 0.21], [0.19, 0.17], [0.27, 0.11], [0.33, 0.055], [0.36, 0.05]], u);
  w.put(b.torso, w.maple, turn(pot, 22, 3));
  w.put(b.torso, w.team, coat(pot, (a) => (-0.1 + 0.018 * Math.sin(a * 3 + 0.4)) * u, (a) => (0.27 + 0.012 * Math.sin(a * 5)) * u, 0.011 * u, 28, 9));
  // a bare maple belly-button patch where the smock rides up
  w.put(b.torso, w.walnut, coat(pot, (a) => (0.02 + 0.012 * Math.sin(a * 6)) * u, (a) => (0.045 + 0.012 * Math.sin(a * 6)) * u, 0.016 * u, 32, 1));
  // a leather pouch on the sash at his hip, stuffed with more pebbles
  const pouch = new Profile([[0, 0], [0.02, 0.06], [0.08, 0.075], [0.12, 0.065], [0.13, 0.07]], u);
  const pM = at(-ls * 0.12 * u, -0.1 * u, 0.19 * u, 0.15, 0, 0, 1, 1, 0.75);
  w.put(b.torso, w.leather, turn(pouch, 14, 2), pM);
  for (const [x, z, r, j] of [[0.02, 0.01, 0.045, 1], [-0.03, -0.01, 0.04, 0], [0.0, -0.03, 0.035, 4]]) {
    const p = Vector3.TransformCoordinates(new Vector3(x * u, 0.13 * u, z * u), pM);
    pebble(b.torso, p.x, p.y, p.z, r * u, j);
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.1], [0.02, 0.12], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [-m.shoulderX * 0.7, 0.044 * u], [0, 0.044 * u], [m.shoulderX * 0.7, 0.044 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the basket on his back: a wide enamel bowl with walnut weave bands, heaped above the rim with pebbles
  const br = 0.24 * u, bh = 0.32 * u;
  const bask = new Profile([[0, br * 0.55], [0.03 * u, br * 0.75], [bh * 0.5, br * 0.95], [bh, br], [bh + 0.02 * u, br * 1.04]]);
  const bM = at(0, 0, 0, -0.3, 0, 0).multiply(Matrix.Translation(0, 0.07 * u, -0.33 * u));
  w.put(b.torso, w.team, turn(bask, 20, 2), bM);
  for (const y of [0.08, 0.17, 0.26]) w.put(b.torso, w.walnut, coat(bask, (a) => y * u + 0.01 * u * Math.sin(a * 8), (a) => y * u + 0.025 * u + 0.01 * u * Math.sin(a * 8), 0.007 * u, 32, 1), bM);
  w.put(b.torso, w.walnut, turn(new Profile([[bh, br * 0.98], [bh + 0.012 * u, br * 1.08], [bh + 0.035 * u, br * 1.06], [bh + 0.04 * u, br * 0.96]]), 20, 1), bM);
  const heap: [number, number, number, number][] = [
    [0, 0, 0.09, 0.085], [0.09, 0.05, 0.06, 0.06], [-0.1, 0.04, 0.05, 0.065], [0.05, -0.1, 0.05, 0.06], [-0.07, -0.08, 0.06, 0.055],
    [0.0, 0.1, 0.07, 0.05], [0.12, -0.04, 0.04, 0.05], [-0.13, -0.02, 0.035, 0.05], [0.02, -0.02, 0.15, 0.06], [-0.05, 0.06, 0.13, 0.045], [0.03, 0.02, 0.25, 0.07], [-0.07, -0.03, 0.2, 0.06], [0.09, -0.01, 0.19, 0.055], [0.0, 0.07, 0.2, 0.055], [-0.02, -0.01, 0.33, 0.055],
  ];
  heap.forEach(([x, z, y, r], j) => {
    const p = Vector3.TransformCoordinates(new Vector3(x * u, bh + 0.02 * u + y * u, z * u), bM);
    pebble(b.torso, p.x, p.y, p.z, r * u, j);
  });
  // two shoulder straps
  for (const x of [-1, 1]) w.put(b.torso, w.leather, tube([
    new Vector3(x * 0.09 * u, top + 0.03 * u, -0.1 * u), new Vector3(x * 0.1 * u, top + 0.04 * u, 0.02 * u),
    new Vector3(x * 0.1 * u, 0.15 * u, pot.r(0.15 * u) + 0.014 * u), new Vector3(x * 0.13 * u, 0.0, pot.r(0.0) * 0.8),
    new Vector3(x * 0.14 * u, -0.02 * u, -0.1 * u),
  ], k(0.016 * u), 6, 20));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.055 * u);
    const fa = w.limb(s.el, m.foreArm, 0.044 * u, 0.038 * u, w.maple, w.walnut, 0.045 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.8), k(-m.foreArm * 0.62), 0.01 * u, 12, 1));
    w.fist(s.ha, 0.058 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.058 * u, 0.05 * u, w.maple, w.walnut, 0.062 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.052 * u);
    w.clog(s.kn, 0.07 * u, 0.14 * u, 0.08 * u, w.walnut, w.ink);
  }

  // the throwing pebble in his right fist, big and smooth, a band of team twine round it
  const rh = b.rightHand;
  // (his to throw: the pebble itself leaves the fist, Workshop.thrown)
  w.thrown(rh, Matrix.Translation(0, 0, 0.09 * u), () => {
    w.put(rh, sand, ballGeo(0.12 * u, 14), at(0, 0, 0, 0, 0, 0, 1.1, 0.85, 1));
    // pale speckles on the stone, so it reads as a river pebble and not a lump
    for (const [a, y] of [[0.4, 0.02], [-0.6, -0.03], [1.4, 0.04], [2.4, -0.01], [3.4, 0.03], [-1.6, 0.0]]) {
      const r = 0.13 * u;
      w.ball(rh, w.ivory, 0.013 * u, Math.sin(a) * r, y * u, Math.cos(a) * r * 0.9, 6);
    }
  });

  // head: a round bead, cheeks puffed, eyes squeezed shut, the enamel pot jammed down to his brows
  const hu = u * 1.25;
  const head = new Profile([[-0.03, 0.04], [0.0, 0.1], [0.07, 0.155], [0.15, 0.165], [0.23, 0.14], [0.3, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const potH = new Profile([[0.14, 0.205], [0.15, 0.225], [0.168, 0.22], [0.18, 0.192], [0.26, 0.188], [0.31, 0.165], [0.335, 0.12], [0.345, 0]], hu);
  w.put(b.neck, w.team, turn(potH, 22, 2), at(0, 0, 0, -0.12, 0, ls * 0.1));
  // a walnut rim band and the pot's two loop handles sticking out over his ears
  const hM = at(0, 0, 0, -0.12, 0, ls * 0.1);
  w.put(b.neck, w.walnut, coat(potH, k(0.14 * hu), k(0.17 * hu), 0.008 * hu, 22, 1), hM);
  for (const x of [-1, 1]) {
    const loop = [0, 0.25, 0.5, 0.75, 1].map((t) => new Vector3(x * (0.18 + 0.07 * Math.sin(t * Math.PI)) * hu, (0.2 + 0.07 * t) * hu, 0));
    w.put(b.neck, w.walnut, tube(loop, k(0.014 * hu), 6, 12), hM);
  }
  // ears poking out under the pot
  for (const x of [-1, 1]) w.put(b.neck, w.maple, ballGeo(0.04 * hu, 10), at(x * 0.16 * hu, 0.12 * hu, -0.01 * hu, 0, 0, 0, 0.5, 1, 0.8));

  const rx = 0.16 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // squeezed-shut eyes: two little chevrons
  for (const x of [-1, 1]) w.part(b.neck, "eyes", new Vector3(0, 0.1297 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.135], [x * 0.06, 0.122], [x * 0.09, 0.132]]), leaf(0.016 * hu), e, rx, 8)));
  // big round puffed rouge cheeks and a pursed o of a mouth
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.085 * hu, 0.036 * hu, 0.03 * hu, e * 0.7, rx));
  w.put(b.neck, w.ink, blob(head, 0, 0.06 * hu, 0.012 * hu, 0.014 * hu, e, rx));
  w.put(b.neck, w.rouge, blob(head, 0, 0.098 * hu, 0.012 * hu, 0.01 * hu, e * 1.4, rx));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.88, bulk: 1.2, legLength: 0.85, headSize: 1.15 }, build: stoner };
export default design;
