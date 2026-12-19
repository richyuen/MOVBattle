import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, tail, sides, ballGeo, line } from "../shop";

// The abacus master: a frail, bent old counting-house sage who wears a great wooden abacus strapped across his chest,
// and every bead on it is a steel throwing star. He tallies his enemies on it, slides off a row and flings the lot. Bald
// pate with a wisp of topknot, a drooping moustache, wide enamel sleeves, and a star pinched
// ready in each hand.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A throwing star seen face on, its points hooked a little one way */
function star(R: number, r: number, n = 4, hook = 0.22): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2 + Math.PI / 2;
    out.push([Math.cos(a) * R, Math.sin(a) * R]);
    out.push([Math.cos(a + hook) * R * 0.62, Math.sin(a + hook) * R * 0.62]);
    out.push([Math.cos(a + Math.PI / n) * r, Math.sin(a + Math.PI / n) * r]);
  }
  return out;
}

function sensei(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const steel: Stain = { mat: ctx.mat("metal", new Color3(0.88, 0.92, 0.98), { metallic: 0.35, roughness: 0.16, emissive: new Color3(0.14, 0.15, 0.17) }), grain: 0 };

  /** A throwing star: steel blade, an enamel hub with a brass rivet on each face */
  const shuriken = (joint: TransformNode, M: Matrix, R: number) => {
    w.put(joint, steel, plate(star(R, R * 0.3), 0.022 * u, 0.007 * u), M);
    const hub = new Profile([[0, R * 0.3], [R * 0.06, R * 0.28], [R * 0.1, R * 0.12], [R * 0.11, 0]]);
    for (const sz of [1, -1]) w.put(joint, w.team, turn(hub, 10, 1), Matrix.RotationX((sz * Math.PI) / 2).multiply(M));
  };

  // ---- the jacket: a short quilted enamel coat to the top of the thigh, flared, with an ivory hem and a sash
  const jk = new Profile([[-0.2 * u, 0.21 * u], [-0.18 * u, 0.215 * u], [-0.05 * u, 0.18 * u], [0.12 * u, 0.16 * u], [top - 0.07 * u, m.shoulderX + 0.01 * u], [top + 0.03 * u, m.shoulderX * 0.65], [m.torso - 0.02 * u, 0.08 * u]]);
  w.put(b.torso, w.team, turn(jk, 22, 3));
  w.put(b.torso, w.ivory, coat(jk, k(-0.2 * u), (a) => (-0.17 + 0.006 * Math.sin(a * 6)) * u, 0.01 * u, 26, 1));
  w.put(b.torso, w.leather, coat(jk, (a) => (0.0 + 0.012 * Math.sin(a)) * u, (a) => (0.05 + 0.012 * Math.sin(a)) * u, 0.016 * u, 22, 1));
  // quilting: ivory stitch lines down the back
  for (const x of [-0.09, 0, 0.09]) w.put(b.torso, w.ivory, stroke(jk, [[Math.PI * 0.17 * u + x * u, -0.15 * u], [Math.PI * 0.17 * u + x * u, 0.1 * u], [Math.PI * 0.17 * u + x * u, top - 0.08 * u]], k(0.012 * u), 0.01 * u, 0.17 * u, 6));
  // the old man's hump: the coat bunched over his bent back
  w.put(b.torso, w.team, ballGeo(0.16 * u, 12), at(0, top - 0.06 * u, -0.1 * u, 0, 0, 0, 1.25, 0.8, 0.9));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.12], [0.02, 0.14], [0.05, 0.12]], u), 14, 2));

  // ---- the abacus, strapped across his chest: team rails, walnut posts, brass rods, steel stars for beads
  const T = b.torso, fy = 0.22 * u, fz = 0.22 * u, fw = 0.31 * u, fh = 0.21 * u;
  const rail = new Profile([[-fw - 0.05 * u, 0], [-fw - 0.045 * u, 0.03 * u], [-fw - 0.02 * u, 0.04 * u], [-fw, 0.032 * u], [-fw * 0.5, 0.034 * u], [0, 0.03 * u], [fw * 0.5, 0.034 * u], [fw, 0.032 * u], [fw + 0.02 * u, 0.04 * u], [fw + 0.045 * u, 0.03 * u], [fw + 0.05 * u, 0]]);
  for (const y of [fy - fh, fy + fh]) w.put(T, w.team, turn(rail, 12, 2), at(0, y, fz, 0, 0, Math.PI / 2));
  for (const x of [-fw, fw]) w.put(T, w.walnut, tube(line(V(x, fy - fh, fz), V(x, fy + fh, fz)), k(0.024 * u), 8));
  // the middle beam that splits heaven beads from earth beads
  const rows = [fy - 0.095 * u, fy + 0.095 * u];
  for (const y of rows) w.put(T, w.brass, tube(line(V(-fw, y, fz), V(fw, y, fz)), k(0.009 * u), 6));
  // each row slid along differently, like a sum half done
  const beads = [[-0.205, -0.01, 0.205], [-0.205, 0.03]];
  const R = 0.095 * u;
  rows.forEach((y, j) => beads[j].forEach((x, q) => shuriken(T, at(x * u, y, fz + 0.012 * u, 0, 0, 0.35 * (q + j)), R)));
  // the seventh and biggest star, the master's own, spiked on a brass post up from one corner of the frame
  const sy = fy + fh + 0.15 * u, sx7 = lr[1].sx * fw;
  w.put(T, w.brass, tube(line(V(sx7, fy + fh, fz), V(sx7, sy, fz)), k(0.016 * u), 6));
  shuriken(T, at(sx7, sy, fz + 0.012 * u, 0, 0, 0.4), 0.14 * u);
  // straps over the shoulders to hold it on
  for (const s of lr) w.put(T, w.leather, tube([V(s.sx * fw * 0.6, fy + fh, fz), V(s.sx * 0.12 * u, top + 0.06 * u, 0.1 * u), V(s.sx * 0.12 * u, top + 0.07 * u, -0.08 * u), V(s.sx * 0.1 * u, top - 0.1 * u, -0.2 * u)], k(0.014 * u), 6, 12));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.05 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.17, 0.07], [-0.1, 0.085], [0.0, 0.085], [0.05, 0.06], [0.075, 0]], u), 14, 2), at(s.sx * 0.008 * u, 0, 0, 0, 0, -s.sx * 0.2));
    w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.042 * u);
    // the master's sleeve, a slim cone loose round a stick of a wrist
    const sl = new Profile([[-m.foreArm * 0.62, 0.068 * u], [-m.foreArm * 0.58, 0.072 * u], [-m.foreArm * 0.35, 0.058 * u], [-0.02 * u, 0.05 * u], [0.03 * u, 0.035 * u]]);
    w.put(s.el, w.team, turn(sl, 16, 2));
    w.put(s.el, w.ivory, coat(sl, k(-m.foreArm * 0.62), k(-m.foreArm * 0.56), 0.006 * u, 16, 1));
    w.fist(s.ha, 0.046 * u, s.sx, w.maple);
    // a star pinched between finger and thumb, held up ready
    // (his to throw: copies of the star fly from each fist in turn, Workshop.thrown)
    w.thrown(s.ha, at(0, 0.0, 0.1 * u, Math.PI / 2 - 0.3, 0, 0.3), () => shuriken(s.ha, Matrix.Identity(), 0.13 * u));
    // baggy walnut trousers over thin shanks, tied at the shin with enamel
    w.peg(s.hp, w.walnut, 0.06 * u);
    const bag = new Profile([[-m.thigh - 0.09 * u, 0.07 * u], [-m.thigh - 0.07 * u, 0.11 * u], [-m.thigh * 0.6, 0.12 * u], [-m.thigh * 0.2, 0.1 * u], [0.02 * u, 0.06 * u]]);
    w.put(s.hp, w.walnut, turn(bag, 14, 2));
    w.limb(s.kn, m.shin - 0.05 * u, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.045 * u);
    w.put(s.kn, w.team, turn(new Profile([[-0.12, 0.05], [-0.1, 0.06], [-0.03, 0.058], [-0.01, 0.048]], u), 12, 1));
    // straw-soled slippers
    w.clog(s.kn, 0.06 * u, 0.13 * u, 0.06 * u, w.ink, w.ivory);
  }
  const yoke = new Profile([[-m.shoulderX, 0.034 * u], [0, 0.04 * u], [m.shoulderX, 0.034 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the head: a bald, wrinkled old egg, bent forward, with squinting eyes, trailing brows and a drooping moustache
  const hu = u * 1.08;
  const N = b.neck;
  const HM = at(0, 0.0, 0.04 * hu, 0.1);
  const head = new Profile([[-0.03, 0.05], [0.0, 0.09], [0.07, 0.15], [0.16, 0.162], [0.25, 0.14], [0.31, 0.09], [0.335, 0]], hu);
  w.put(N, w.maple, turn(head, 20, 3), HM);
  const rx = 0.16 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // eyes: narrow slits slanting up, one squeezed shut
    w.put(N, w.ink, stroke(head, F(x < 0 ? [[x * 0.028, 0.14], [x * 0.06, 0.148], [x * 0.092, 0.162]] : [[x * 0.028, 0.15], [x * 0.06, 0.142], [x * 0.092, 0.152]]), leaf(0.016 * hu), e, rx, 8), HM);
    // great drooping brows that trail down past the cheeks
    w.put(N, w.ivory, stroke(head, F([[x * 0.012, 0.18], [x * 0.07, 0.19], [x * 0.12, 0.165], [x * 0.15, 0.1]]), tail(0.05 * hu), e * 2.2, rx, 12), HM);
    w.put(N, w.rouge, blob(head, x * 0.1 * hu, 0.095 * hu, 0.026 * hu, 0.018 * hu, e * 0.7, rx), HM);
    // wrinkles across the brow
    w.put(N, w.walnut, stroke(head, F([[x * 0.01, 0.225], [x * 0.05, 0.232], [x * 0.09, 0.222]]), leaf(0.008 * hu), e, rx, 6), HM);
  }
  w.put(N, w.walnut, stroke(head, F([[-0.07, 0.255], [0, 0.262], [0.07, 0.255]]), leaf(0.008 * hu), e, rx, 6), HM);
  // a peg nose
  w.put(N, w.maple, turn(new Profile([[0, 0.022], [0.025, 0.02], [0.045, 0.01], [0.052, 0]], hu), 8, 2), at(0, 0.12 * hu, head.r(0.12 * hu) - 0.01 * hu, Math.PI / 2 - 0.2).multiply(HM));
  // the moustache: two thick ivory cords from under the nose, drooping past the chin
  for (const x of [-1, 1]) {
    const path = [V(x * 0.01, 0.09, 0.158), V(x * 0.06, 0.082, 0.152), V(x * 0.11, 0.045, 0.128), V(x * 0.13, -0.03, 0.115), V(x * 0.125, -0.12, 0.12)].map((v) => v.scale(hu));
    w.put(N, w.ivory, tube(path, (t) => (0.03 - 0.016 * t) * hu, 6, 14), HM);
  }
  // a little pointed beard
  w.put(N, w.ivory, turn(new Profile([[-0.18, 0], [-0.12, 0.025], [-0.04, 0.045], [0.02, 0.04]], hu), 10, 2), at(0, 0.03 * hu, 0.12 * hu, 0.35).multiply(HM));
  // the topknot: a wisp of white tied with an enamel ribbon
  w.put(N, w.ivory, turn(new Profile([[0, 0.04], [0.03, 0.045], [0.06, 0.035], [0.1, 0.045], [0.14, 0.03], [0.16, 0]], hu), 10, 2), at(0, 0.32 * hu, -0.03 * hu, -0.4).multiply(HM));
  w.put(N, w.team, turn(new Profile([[0.02, 0.052], [0.04, 0.055], [0.06, 0.05]], hu), 10, 1), at(0, 0.32 * hu, -0.03 * hu, -0.4).multiply(HM));
  w.finish();
}

const design: UnitDesign = { build: sensei };
export default design;
