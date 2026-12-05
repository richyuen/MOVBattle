import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, sides, grid, facing, ballGeo } from "../shop";

// The pea-pod gardener: a lanky, timid gardener in a team smock who grows his own army. Strapped to his shoulders, a
// great split pea pod arches over his head like a horseshoe, swelling round each pea, and in it sit three little peas
// in brass pot helmets, spears up, glaring out and ready to pop. He whistles to them through pursed lips and carries a
// watering can to bring on the next crop and a trowel; he never fights himself.
//
// The rig: the game spawns two humanoid figures on one spot for him, a tall one (scale 1.2, long legs) and a small one
// (scale 1), each with its own animation. He is drawn on the tall one only; the small one is left bare, so nothing of
// it can poke out of him or float.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** An open trough along an arc in the XY plane (centre c, radius R, angles a0..a1), its open side facing +Z */
function trough(c: Vector3, R: number, a0: number, a1: number, half: (t: number) => number, depth: number, inset: number, n = 28, seg = 9): Geo {
  const rows: Vector3[][] = [];
  for (let j = 0; j <= n; j++) {
    const t = j / n, a = a0 + (a1 - a0) * t, rd = V(Math.cos(a), Math.sin(a), 0), p = c.add(rd.scale(R));
    const r = Math.max(0, half(t) - inset);
    rows.push(Array.from({ length: seg + 1 }, (_, q) => {
      const f = -1.75 + (3.5 * q) / seg;
      return p.add(rd.scale(Math.sin(f) * r)).add(V(0, 0, -Math.cos(f) * r * depth));
    }));
  }
  return facing(grid(rows, false), (x, y, z) => {
    const dx = x - c.x, dy = y - c.y, l = Math.hypot(dx, dy) || 1;
    const px = c.x + (dx / l) * R, py = c.y + (dy / l) * R;
    const v: [number, number, number] = [x - px, y - py, z - c.z];
    return inset > 0 ? [-v[0], -v[1], -v[2]] : v;
  });
}

function gardener(ctx: DesignContext): void {
  const { body: b, m } = ctx;
  // the small second figure: leave it bare
  if (m.s < 1.1) return;
  const w = new Workshop(ctx), u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY, T = top / u;

  // ---- a thin peg body in a team smock with an ivory bib apron ----
  const cd = new Profile([[-0.1, 0.11], [0.0, 0.105], [0.12, 0.112], [T - 0.05, 0.122], [T, 0.095], [T + 0.04, 0.055]], u);
  w.put(b.torso, w.maple, turn(cd, 18, 3));
  w.put(b.torso, w.team, coat(cd, k(-0.1 * u), (a) => (T - 0.03 + 0.012 * Math.sin(a * 3)) * u, 0.01 * u, 22, 6));
  const rx = 0.12 * u;
  w.put(b.torso, w.ivory, blob(cd, 0, 0.13 * u, 0.065 * u, 0.13 * u, 0.02 * u, rx));
  w.put(b.torso, w.walnut, blob(cd, 0, 0.08 * u, 0.04 * u, 0.03 * u, 0.026 * u, rx));
  const sk = new Profile([[-0.3, 0.17], [-0.26, 0.175], [-0.12, 0.145], [0.0, 0.122], [0.04, 0.1]], u);
  w.put(b.hip, w.team, turn(sk, 20, 2));
  w.put(b.hip, w.ivory, coat(sk, (a) => (-0.3 + 0.01 * Math.sin(a * 5)) * u, k(-0.265 * u), 0.008 * u, 22, 2));
  const yoke = new Profile([[-m.shoulderX, 0.035 * u], [-m.shoulderX * 0.6, 0.04 * u], [0, 0.045 * u], [m.shoulderX * 0.6, 0.04 * u], [m.shoulderX, 0.035 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.048 * u);
    w.limb(s.el, m.foreArm, 0.036 * u, 0.032 * u, w.maple, w.walnut, 0.04 * u);
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.055 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.044 * u, 0.038 * u, w.maple, w.walnut, 0.046 * u);
    w.clog(s.kn, 0.07 * u, 0.13 * u, 0.08 * u, w.walnut, w.walnut);
  }

  // ---- head: long and mild, eyes shut, cheeks round, lips pursed to whistle ----
  const hu = u * 0.95;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.09], [0.07, 0.13], [0.17, 0.142], [0.27, 0.128], [0.34, 0.08], [0.37, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const hx = 0.142 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.17], [x * 0.055, 0.158], [x * 0.088, 0.17]]), leaf(0.014 * hu), e, hx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.215], [x * 0.06, 0.226], [x * 0.095, 0.22]]), leaf(0.012 * hu), e, hx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.085 * hu, 0.12 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, hx));
  }
  w.ball(b.neck, w.maple, 0.026 * hu, 0, 0.14 * hu, 0.14 * hu, 8);
  w.put(b.neck, w.rouge, turn(new Profile([[0, 0.02], [0.012, 0.024], [0.024, 0.018], [0.03, 0.008]], hu), 10, 1), at(0, 0.085 * hu, head.r(0.085 * hu) - 0.004 * hu, Math.PI / 2));
  w.put(b.neck, w.ink, turn(new Profile([[0.026, 0.008], [0.032, 0.006], [0.034, 0]], hu), 8, 1), at(0, 0.085 * hu, head.r(0.085 * hu) - 0.004 * hu, Math.PI / 2));
  // a walnut fringe and a pea tendril curling up from the crown
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.4 ? 0.25 + 0.02 * Math.sin(a * 11) : 0.14) * hu, k(0.37 * hu), e, 30, 5));
  const tend = Array.from({ length: 16 }, (_, j) => { const t = j / 15, a = t * Math.PI * 2.6; return V(0.02 * hu + Math.sin(a) * 0.045 * hu * (1 - t * 0.5), (0.35 + t * 0.11) * hu, -0.01 * hu + Math.cos(a) * 0.045 * hu * (1 - t * 0.5) - 0.045 * hu); });
  w.put(b.neck, w.walnut, tube(tend, (t) => (0.012 - 0.006 * t) * hu, 6));

  // ---- the pod: a split pea pod arching over his head, three helmeted peas in it ----
  const c = V(0, m.torso + 0.1 * u, -0.17 * u), R = 0.34 * u;
  const a0 = -0.5, a1 = Math.PI + 0.5;
  const tp = [0.14, 0.5, 0.86].map((f) => (Math.PI * f - a0) / (a1 - a0));
  // a beaded outline: the pod swells over each pea and pinches between them
  const half = (t: number) => u * Math.pow(Math.sin(Math.PI * t), 0.7) * (0.12 + tp.reduce((s, q) => s + 0.06 * Math.exp(-(((t - q) / 0.085) ** 2)), 0));
  w.put(b.torso, w.team, trough(c, R, a0, a1, half, 0.85, 0));
  w.put(b.torso, w.team, trough(c, R, a0, a1, half, 0.85, 0.014 * u));
  // a burnt seam down the back of the pod
  const seam = Array.from({ length: 25 }, (_, j) => { const a = a0 + 0.1 + ((a1 - a0 - 0.2) * j) / 24; return c.add(V(Math.cos(a) * R, Math.sin(a) * R, -half(0.1 + (0.8 * j) / 24) * 0.85 - 0.004 * u)); });
  w.put(b.torso, w.walnut, tube(seam, k(0.012 * u), 5));
  // the stalk end curls off at his right shoulder
  const pe = c.add(V(Math.cos(a0) * R, Math.sin(a0) * R, 0));
  w.put(b.torso, w.walnut, tube([pe, pe.add(V(0.04 * u, -0.06 * u, -0.01 * u)), pe.add(V(0.1 * u, -0.06 * u, -0.02 * u)), pe.add(V(0.11 * u, 0.0, -0.02 * u))], (t) => (0.02 - 0.01 * t) * u, 6, 10));
  // and a curly tendril off the far tip
  const pt = c.add(V(Math.cos(a1) * R, Math.sin(a1) * R, 0));
  w.put(b.torso, w.walnut, tube(Array.from({ length: 18 }, (_, j) => { const t = j / 17, a = t * Math.PI * 3, r = 0.07 * u * (1 - 0.6 * t); return pt.add(V(-t * 0.05 * u - Math.sin(a) * r, Math.cos(a) * r - 0.07 * u, 0.0)); }), (t) => (0.014 - 0.008 * t) * u, 6));
  // shoulder straps from the pod's tips down to the yoke
  for (const s of lr) {
    const a = s.sx > 0 ? a0 + 0.12 : a1 - 0.12;
    const p = c.add(V(Math.cos(a) * R, Math.sin(a) * R, -0.03 * u));
    w.put(b.torso, w.leather, tube([p, V(s.sx * m.shoulderX * 0.9, top + 0.04 * u, -0.04 * u)], k(0.016 * u), 6));
  }
  // the three peas, each a little soldier in a brass pot helmet with a spear
  const pr = 0.13 * u;
  const pea = new Profile([[-pr, 0], [0, pr], [pr, 0]]);
  for (const [j, a] of [[0, Math.PI * 0.86], [1, Math.PI * 0.5], [2, Math.PI * 0.14]] as const) {
    // sat up on the pod's outer lip, so the helmets break its outline from every side
    const p = c.add(V(Math.cos(a) * (R + 0.06 * u), Math.sin(a) * (R + 0.06 * u), 0.03 * u));
    const M = Matrix.RotationY(j === 0 ? 0.25 : j === 2 ? -0.25 : 0).multiply(Matrix.Translation(p.x, p.y, p.z));
    w.put(b.torso, w.maple, turn(pea, 16, 4), M);
    // the pod swells round each pea at the back
    w.put(b.torso, w.team, ballGeo(pr * 1.02, 14), Matrix.Translation(0, -0.01 * u, -0.1 * u).multiply(M));
    // helmet: a dome with a brim, a knob on top
    w.put(b.torso, w.brass, coat(pea, k(0.3 * pr), k(pr), 0.01 * u, 16, 3), M);
    w.put(b.torso, w.brass, coat(pea, k(0.2 * pr), k(0.34 * pr), 0.028 * u, 16, 1), M);
    // a fierce little face: brows down, slit eyes, a grim mouth
    const prx = pr;
    for (const x of [-1, 1]) {
      w.put(b.torso, w.ink, stroke(pea, [[x * 0.08 * pr, 0.2 * pr], [x * 0.3 * pr, 0.08 * pr], [x * 0.5 * pr, 0.0]].map(([px, py]): Pt => [px, py - 0.02 * pr]), leaf(0.1 * pr), 0.004 * u, prx, 6), M);
      w.put(b.torso, w.ink, stroke(pea, [[x * 0.14 * pr, -0.12 * pr], [x * 0.3 * pr, -0.1 * pr], [x * 0.44 * pr, -0.14 * pr]], leaf(0.09 * pr), 0.004 * u, prx, 6), M);
    }
    w.put(b.torso, w.ink, stroke(pea, [[-0.18 * pr, -0.46 * pr], [0, -0.42 * pr], [0.18 * pr, -0.46 * pr]], leaf(0.08 * pr), 0.004 * u, prx, 6), M);
    // spear: walnut shaft out of the pod beside him, brass leaf point
    const sx = j === 0 ? 1 : j === 2 ? -1 : 1;
    const s0 = V(sx * 0.9 * pr, -0.6 * pr, 0.0), s1 = V(sx * 1.05 * pr, 1.6 * pr, 0.03 * u);
    w.put(b.torso, w.walnut, tube([s0, s1], k(0.012 * u), 5), M);
    w.put(b.torso, w.brass, turn(new Profile([[0, 0.022], [0.04, 0.03], [0.1, 0]], u), 6, 1), at(s1.x, s1.y, s1.z, -0.0, 0, -sx * 0.05).multiply(M));
    // a little fist on the shaft
    w.put(b.torso, w.maple, turn(new Profile([[-0.03, 0], [0, 0.03], [0.03, 0]], u), 8, 2), Matrix.Translation(sx * 0.95 * pr, 0.15 * pr, 0.01 * u).multiply(M));
  }

  // ---- right fist: a watering can hanging by its handle ----
  const RH = lr[1].ha, cs = u * 1.35;
  const can = new Profile([[-0.2, 0], [-0.198, 0.1], [-0.18, 0.11], [-0.08, 0.105], [-0.07, 0.07], [-0.06, 0.03], [-0.055, 0]], cs);
  w.put(RH, w.pewter, turn(can, 16, 2));
  w.put(RH, w.team, coat(can, k(-0.17 * cs), k(-0.115 * cs), 0.006 * cs, 16, 2));
  w.put(RH, w.pewter, tube(Array.from({ length: 11 }, (_, j) => { const a = Math.PI * (j / 10); return V(0, -0.06 * cs + Math.sin(a) * 0.06 * cs, Math.cos(a) * 0.08 * cs); }), k(0.014 * cs), 6));
  const sp0 = V(0, -0.17 * cs, 0.09 * cs), sp1 = V(0, -0.02 * cs, 0.3 * cs);
  w.put(RH, w.pewter, tube([sp0, sp0.add(V(0, 0.06 * cs, 0.08 * cs)), sp1], (t) => (0.022 - 0.008 * t) * cs, 6, 8));
  w.put(RH, w.brass, turn(new Profile([[0, 0.016], [0.02, 0.04], [0.035, 0.045], [0.04, 0]], cs), 12, 1), at(sp1.x, sp1.y, sp1.z, Math.PI / 2 - 0.6));

  // ---- left fist: a trowel ----
  const LH = lr[0].ha;
  w.put(LH, w.walnut, turn(new Profile([[-0.08, 0], [-0.07, 0.03], [0.07, 0.03], [0.08, 0.018]], u), 10, 2), held(0, 0));
  w.put(LH, w.brass, tube([V(0, 0, 0.07 * u), V(0, 0, 0.12 * u)], k(0.012 * u), 6));
  w.put(LH, w.pewter, plate([[0.0, 0.11], [0.05, 0.14], [0.055, 0.2], [0.03, 0.26], [0.0, 0.29], [-0.03, 0.26], [-0.055, 0.2], [-0.05, 0.14]].map(([x, y]): Pt => [x * u, y * u]), 0.014 * u, 0.005 * u, (x) => (x * x * 10) / u), held(0, 0, Math.PI / 2));

  w.finish();
}

const design: UnitDesign = { build: gardener };
export default design;
