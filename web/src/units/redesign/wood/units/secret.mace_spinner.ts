import { Matrix, Quaternion, TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides } from "../shop";

// The pepper-mill knight: a stocky brawler whose armour is a great turned pepper mill, enamelled and wound with a
// barber-pole spiral, brass hoops round it and a brass grinding nut on top of his helmet. Give him a twist and he
// grinds: he whirls round on the spot with a flanged mace in each fist, cracking everyone near him.

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY;

  // ---- the mill: a flared foot over the hips, a waist, a deep barrel chest, rounded shoulders
  const mill = new Profile([
    [-0.2 * u, 0.25 * u], [-0.18 * u, 0.27 * u], [-0.14 * u, 0.27 * u], [-0.11 * u, 0.235 * u], [0.02 * u, 0.205 * u],
    [top * 0.55, 0.25 * u], [top * 0.9, 0.27 * u], [top + 0.04 * u, 0.235 * u], [top + 0.09 * u, 0.16 * u], [m.torso, 0.1 * u],
  ]);
  w.put(b.torso, w.oak, turn(mill, 22, 3));
  w.put(b.torso, w.team, coat(mill, (a) => (-0.1 + 0.01 * Math.sin(a * 3)) * u, (a) => top + (0.05 + 0.012 * Math.sin(a * 4 + 1)) * u, 0.012 * u, 24, 6));
  // three ivory spirals wound round the barrel: a barber's pole that says it turns
  const rxm = 0.25 * u;
  for (let q = 0; q < 3; q++) {
    const ph = (q / 3) * Math.PI * 2;
    const pts = Array.from({ length: 17 }, (_, j): Pt => { const t = j / 16; return [(ph + t * Math.PI * 1.6) * rxm, (-0.06 + t * (top / u + 0.0)) * u]; });
    w.put(b.torso, w.ivory, stroke(mill, pts, k(0.05 * u), 0.02 * u, rxm, 22));
  }
  // brass hoops: the foot, the waist, the chest
  for (const [y0, y1] of [[-0.2, -0.14], [-0.02, 0.02], [top / u - 0.0, top / u + 0.035]]) w.put(b.torso, w.brass, coat(mill, k(y0 * u), k(y1 * u), 0.02 * u, 26, 1));
  // studs round the foot
  for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2, r = mill.r(-0.17 * u) + 0.02 * u; w.ball(b.torso, w.brass, 0.018 * u, Math.sin(a) * r, -0.17 * u, Math.cos(a) * r, 6); }
  w.put(b.torso, w.walnut, turn(new Profile([[-m.shoulderX, 0.07 * u], [0, 0.08 * u], [m.shoulderX, 0.07 * u]]), 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.1, 0.15], [0, 0.19], [0.06, 0.18]], u), 16, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.08 * u, 0.068 * u, w.maple, w.walnut, 0.09 * u);
    // a big brass dome on each shoulder, enamel rim
    const dome = new Profile([[-0.05, 0.16], [-0.03, 0.17], [0.03, 0.15], [0.08, 0.1], [0.11, 0.04], [0.115, 0]], u);
    const dM = at(s.sx * 0.03 * u, 0.0, 0, 0, 0, -s.sx * 0.4);
    w.put(s.sh, w.brass, turn(dome, 18, 2), dM);
    w.put(s.sh, w.team, coat(dome, k(-0.05 * u), k(-0.01 * u), 0.01 * u, 18, 1), dM);
    const fa = w.limb(s.el, m.foreArm, 0.078 * u, 0.068 * u, w.maple, w.walnut, 0.078 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.92), k(-m.foreArm * 0.45), 0.014 * u, 14, 3));
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.5), k(-m.foreArm * 0.44), 0.02 * u, 14, 1));
    w.fist(s.ha, 0.085 * u, s.sx, w.leather);
    w.limb(s.hp, m.thigh, 0.095 * u, 0.08 * u, w.oak, w.walnut, 0.1 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.085 * u, 0.07 * u, w.maple, w.walnut, 0.09 * u);
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.8), k(-m.shin * 0.45), 0.012 * u, 14, 3));
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.11 * u, w.walnut, w.ink);
  }

  // ---- the head: a broad bead with a scowl and a huge moustache, under the mill's top for a helmet
  const hu = u * 1.0;
  const head = new Profile([[-0.04, 0.07], [0.0, 0.12], [0.07, 0.165], [0.15, 0.17], [0.22, 0.15], [0.27, 0.1]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.015, 0.16], [x * 0.06, 0.178], [x * 0.11, 0.19]]), leaf(0.036 * hu), e * 1.3, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1427 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.142], [x * 0.06, 0.146], [x * 0.09, 0.14]]), leaf(0.016 * hu), e, rx, 8)));
    // the moustache: two great sweeping bars curling up at the ends
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.005, 0.098], [x * 0.06, 0.09], [x * 0.12, 0.07], [x * 0.17, 0.095], [x * 0.17, 0.125]]), (t) => (0.06 - 0.045 * t) * hu, e * 1.6, rx, 16));
    w.put(b.neck, w.rouge, blob(head, x * 0.115 * hu, 0.125 * hu, 0.026 * hu, 0.018 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.12 * hu, 0.03 * hu, 0.024 * hu, e * 1.7, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.035, 0.05], [0, 0.058], [0.035, 0.05]]), leaf(0.014 * hu), e, rx, 6));
  // the helmet: the mill's cap, a broad brim then a dome rising to a brass six-sided grinding nut and knob
  const cap = new Profile([[0.17, 0.2], [0.185, 0.215], [0.2, 0.21], [0.215, 0.18], [0.27, 0.16], [0.33, 0.12], [0.37, 0.07], [0.385, 0.04]], hu);
  w.put(b.neck, w.team, turn(cap, 24, 2));
  w.put(b.neck, w.brass, coat(cap, k(0.17 * hu), k(0.205 * hu), 0.01 * hu, 24, 1));
  w.put(b.neck, w.ivory, coat(cap, k(0.28 * hu), k(0.31 * hu), 0.008 * hu, 24, 1));
  w.put(b.neck, w.brass, turn(new Profile([[0.37, 0.07], [0.38, 0.075], [0.44, 0.075], [0.45, 0.06]], hu), 6, 1));
  w.put(b.neck, w.walnut, turn(new Profile([[0.44, 0.03], [0.47, 0.04], [0.52, 0.04], [0.56, 0]], hu), 12, 2));

  w.finish();

  // ---- the maces: a walnut haft, leather grip, brass collar, an enamel head ringed with six pewter flanges and a spike.
  // Each is built up +Y on its own mount in the fist. The game hangs a plain mace node in each fist a moment after
  // spawning and spins him by it: the mount then moves onto that node (so the wooden mace sits exactly where the game
  // swings its own) and the plain one is hidden.
  const wm = new Workshop(ctx);
  const mounts: TransformNode[] = [];
  for (const s of lr) {
    const mt = new TransformNode('mace_mount', ctx.scene);
    mt.parent = s.ha;
    mt.rotationQuaternion = Quaternion.FromRotationMatrix(Matrix.RotationX(Math.PI / 2 - 0.5));
    mounts.push(mt);
    const haft = new Profile([[-0.3, 0], [-0.29, 0.042], [-0.26, 0.032], [0.72, 0.036], [0.74, 0.044]], u);
    wm.put(mt, wm.walnut, turn(haft, 10, 2));
    wm.put(mt, wm.leather, coat(haft, k(-0.2 * u), k(0.06 * u), 0.008 * u, 10, 2));
    wm.put(mt, wm.brass, turn(new Profile([[0.7, 0.048], [0.72, 0.058], [0.78, 0.058], [0.8, 0.048]], u), 12, 1));
    const hd = new Profile([[0.77, 0.07], [0.82, 0.1], [0.9, 0.115], [0.99, 0.1], [1.03, 0.05], [1.04, 0]], u);
    wm.put(mt, wm.team, turn(hd, 12, 2));
    const fl: Pt[] = [[0.03, 0.77], [0.12, 0.8], [0.21, 0.9], [0.12, 1.0], [0.03, 1.03]].map(([x, y]): Pt => [x * u, y * u]);
    for (let q = 0; q < 6; q++) wm.put(mt, wm.brass, plate(fl, 0.03 * u, 0.01 * u), at(0, 0, 0, 0, (q / 6) * Math.PI * 2 + Math.PI / 2));
    wm.put(mt, wm.brass, turn(new Profile([[1.02, 0.032], [1.07, 0.026], [1.16, 0]], u), 8, 1));
  }
  wm.finish();

  const watch = ctx.scene.onBeforeRenderObservable.add(() => {
    let found = 0;
    lr.forEach((s, q) => {
      const n = s.ha.getChildTransformNodes(true).find((c) => c.name === 'spinnerMace');
      if (!n) return;
      found++;
      for (const c of n.getChildMeshes(false)) c.layerMask = 0;
      if (mounts[q].parent !== n) {
        mounts[q].parent = n;
        mounts[q].position.setAll(0);
        mounts[q].rotationQuaternion = Quaternion.Identity();
      }
    });
    if (found >= 2) ctx.scene.onBeforeRenderObservable.remove(watch);
  });
  b.root.onDisposeObservable.add(() => ctx.scene.onBeforeRenderObservable.remove(watch));
}

const design: UnitDesign = { proportions: { scale: 1.25, bulk: 1.3, legLength: 0.9 }, build };
export default design;
