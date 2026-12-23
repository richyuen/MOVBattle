import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, sides } from "../shop";

// The vampire, here a wind-up bat: a stocky clockwork bat-man with a brass winding key in his back and two great
// enamel bat wings spread on walnut finger-bones, ready to flap. Big pointed ears, a squashed leaf nose, a mean
// squint. No weapon: his hands are dark walnut paws with long ivory hooked talons, held out ready to grab.

/** A bat wing seen from the front, root at the origin, spreading out along +X */
function wingShape(): { outline: Pt[]; wrist: Pt; tips: Pt[]; root: Pt } {
  const root: Pt = [0, 0.02], wrist: Pt = [0.5, 0.46];
  const tips: Pt[] = [[0.86, 0.3], [0.66, -0.04], [0.38, -0.16], [0.06, -0.12]];
  const out: Pt[] = [[0, 0.1], [0.16, 0.25], [0.34, 0.38], [0.48, 0.5], [0.54, 0.6], [0.58, 0.5], [0.7, 0.42]];
  // scalloped trailing edge: an inward arc between each pair of finger tips
  let prev = tips[0];
  out.push(prev);
  for (const t of tips.slice(1)) {
    for (let q = 1; q <= 4; q++) {
      const f = q / 4, mx = prev[0] + (t[0] - prev[0]) * f, my = prev[1] + (t[1] - prev[1]) * f;
      const dx = t[0] - prev[0], dy = t[1] - prev[1], l = Math.hypot(dx, dy), bow = q < 4 ? Math.sin(f * Math.PI) * l * 0.2 : 0;
      // push towards the wrist side of the chord
      out.push([mx + (dy / l) * bow, my - (dx / l) * bow]);
    }
    prev = t;
  }
  return { outline: out, wrist, tips, root };
}

function claws(w: Workshop, ha: TransformNode, sx: number, u: number): void {
  // a dark paw with a big knuckle ridge
  w.put(ha, w.walnut, ballGeo(0.075 * u, 12), at(0, -0.01 * u, 0.01 * u, 0, 0, 0, 1.15, 1, 1.1));
  // four long hooked talons reaching forward and down, and a thumb talon
  for (let j = 0; j < 4; j++) {
    const x = (-0.05 + j * 0.033) * u;
    const p = [new Vector3(x, -0.02 * u, 0.05 * u), new Vector3(x * 1.15, -0.06 * u, 0.13 * u), new Vector3(x * 1.3, -0.14 * u, 0.18 * u), new Vector3(x * 1.35, -0.21 * u, 0.15 * u)];
    w.put(ha, w.ivory, tube(p, (t) => (0.022 - t * 0.019) * u, 6, 10));
  }
  const th = [new Vector3(-sx * 0.06 * u, -0.01 * u, 0.02 * u), new Vector3(-sx * 0.11 * u, -0.06 * u, 0.07 * u), new Vector3(-sx * 0.12 * u, -0.13 * u, 0.08 * u)];
  w.put(ha, w.ivory, tube(th, (t) => (0.02 - t * 0.017) * u, 6, 8));
}

function vampire(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a barrel chest, oak, with a walnut ruff of fur at the throat
  const chest = new Profile([[-0.1 * u, 0.15 * u], [0, 0.18 * u], [top * 0.55, 0.235 * u], [top - 0.02 * u, 0.22 * u], [top + 0.05 * u, 0.14 * u], [top + 0.09 * u, 0.06 * u]]);
  w.put(b.torso, w.oak, turn(chest, 24, 3));
  w.put(b.torso, w.walnut, coat(chest, (a) => top - (0.07 + 0.03 * Math.abs(Math.sin(a * 5))) * u, k(top + 0.07 * u), 0.012 * u, 30, 4));
  // enamel wrestling trunks and a brass belt
  const trunks = new Profile([[-0.16, 0.12], [-0.13, 0.19], [-0.04, 0.215], [0.06, 0.2]], u);
  w.put(b.hip, w.team, turn(trunks, 22, 2));
  w.put(b.hip, w.brass, coat(trunks, k(0.0), k(0.05 * u), 0.012 * u, 22, 1));
  w.put(b.hip, w.brass, plate([[-0.05, -0.035], [0.05, -0.035], [0.05, 0.035], [-0.05, 0.035]].map(([x, y]): Pt => [x * u, y * u]), 0.02 * u, 0.006 * u), at(0, 0.025 * u, trunks.r(0.025 * u) + 0.012 * u));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.6, 0.07 * u], [0, 0.07 * u], [m.shoulderX * 0.6, 0.07 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.oak, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the wings, spread up and back from the shoulder blades
  const ws = wingShape();
  const S = 1.0 * u;
  const sc = (p: Pt): Pt => [p[0] * S, p[1] * S];
  for (const s of lr) {
    const mir = (p: Pt): Pt => [s.sx * p[0], p[1]];
    const root = new Vector3(s.sx * 0.1 * u, top - 0.1 * u, -0.16 * u);
    const M = at(root.x, root.y, root.z, 0.15, s.sx * 0.45, s.sx * 0.12);
    w.part(b.torso, "wing", root, { side: s.sx }, () => {
      w.put(b.torso, w.team, plate(ws.outline.map(mir).map(sc), 0.035 * u, 0.012 * u), M);
      // finger bones on both faces, and the arm bone along the leading edge
      const V = (p: Pt, z: number) => new Vector3(s.sx * p[0] * S, p[1] * S, z);
      for (const z of [0.024 * u, -0.024 * u]) {
        w.put(b.torso, w.walnut, tube([V(ws.root, z), V([0.25, 0.27], z), V(ws.wrist, z)], (t) => (0.028 - t * 0.008) * u, 6, 6), M);
        for (const t of ws.tips) w.put(b.torso, w.walnut, tube([V(ws.wrist, z), V(t, z)], (q) => (0.018 - q * 0.01) * u, 5), M);
      }
      // a brass knuckle and a hooked thumb claw at the wrist
      w.put(b.torso, w.brass, ballGeo(0.04 * u, 10), Matrix.Translation(s.sx * ws.wrist[0] * S, ws.wrist[1] * S, 0).multiply(M));
      w.put(b.torso, w.ivory, tube([V([0.5, 0.48], 0), V([0.47, 0.58], 0), V([0.41, 0.6], 0)], (q) => (0.022 - q * 0.018) * u, 6, 8), M);
    });
  }

  // the winding key in his back
  const kz = -chest.r(top * 0.5) + 0.02 * u, ky = top * 0.5;
  w.put(b.torso, w.brass, tube([new Vector3(0, ky, kz), new Vector3(0, ky, kz - 0.22 * u)], k(0.024 * u), 10));
  // the bow: two brass loops either side of a boss, facing out behind
  const kb = kz - 0.24 * u;
  for (const x of [-1, 1]) {
    const loop: Vector3[] = Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return new Vector3(x * (0.085 * u - Math.cos(a) * 0.065 * u), ky + Math.sin(a) * 0.06 * u, kb); });
    w.put(b.torso, w.brass, tube(loop, k(0.019 * u), 6));
  }
  w.put(b.torso, w.brass, ballGeo(0.035 * u, 10), at(0, ky, kb));
  w.put(b.torso, w.brass, turn(new Profile([[0, 0.05], [0.02, 0.05], [0.035, 0.03]], u), 12, 1), at(0, ky, kz - 0.01 * u, -Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.07 * u, 0.06 * u, w.maple, w.walnut, 0.08 * u);
    const fa = w.limb(s.el, m.foreArm, 0.062 * u, 0.055 * u, w.maple, w.walnut, 0.064 * u);
    // enamel cuffs, so the dark paws stand off the arm
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.62), k(-m.foreArm * 0.28), 0.014 * u, 16, 3));
    claws(w, s.ha, s.sx, u);
    w.limb(s.hp, m.thigh, 0.09 * u, 0.075 * u, w.oak, w.walnut, 0.095 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.075 * u, 0.065 * u, w.maple, w.walnut, 0.075 * u);
    w.clog(s.kn, 0.085 * u, 0.13 * u, 0.08 * u, w.walnut, w.ink);
    for (const dx of [-0.04, 0, 0.04]) w.put(s.kn, w.ivory, tube([new Vector3(dx * u, -m.shin + 0.03 * u, 0.12 * u), new Vector3(dx * 1.2 * u, -m.shin + 0.02 * u, 0.18 * u), new Vector3(dx * 1.3 * u, -m.shin + 0.005 * u, 0.2 * u)], (t) => (0.016 - t * 0.013) * u, 5, 6));
  }

  // head: a round bald bead under two tall bat ears
  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.06], [0.0, 0.11], [0.07, 0.165], [0.16, 0.175], [0.25, 0.15], [0.31, 0.1], [0.34, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  // broad cupped ears, walnut outside, enamel inside, leaning out
  const earPts: Pt[] = [[0, 0], [0.08, 0.03], [0.11, 0.1], [0.1, 0.18], [0.06, 0.25], [0.01, 0.31], [-0.03, 0.24], [-0.06, 0.15], [-0.07, 0.07], [-0.05, 0.02]];
  for (const s of lr) {
    const E = (sc: number): Pt[] => earPts.map(([x, y]): Pt => [s.sx * x * hu * sc, (y * sc + (1 - sc) * 0.1) * hu]);
    const M = at(s.sx * 0.11 * hu, 0.22 * hu, -0.01 * hu, -0.15, s.sx * 0.25, -s.sx * 0.55);
    w.put(b.neck, w.walnut, plate(E(1), 0.04 * hu, 0.014 * hu, (x) => -((x / hu) ** 2) * 2 * hu), M);
    w.put(b.neck, w.team, plate(E(0.72), 0.02 * hu, 0.006 * hu, (x) => -((x / hu) ** 2) * 2 * hu), at(0, 0, 0.018 * hu).multiply(M));
  }
  const rx = 0.175 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // a mean squint: slanted slits under brows that dive to the nose
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.158], [x * 0.065, 0.165], [x * 0.105, 0.18]]), leaf(0.022 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.178], [x * 0.06, 0.2], [x * 0.12, 0.222]]), leaf(0.034 * hu), e, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.11 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  // a squashed leaf nose and a wide scowling mouth
  w.put(b.neck, w.oak, turn(new Profile([[0, 0.035], [0.02, 0.04], [0.045, 0.025], [0.055, 0]], hu), 12, 2), at(0, 0.125 * hu, head.r(0.125 * hu) - 0.012 * hu, Math.PI / 2, 0, 0, 1.3, 1, 1));
  w.put(b.neck, w.oak, plate([[0, 0], [0.025, 0.03], [0.012, 0.07], [0, 0.085], [-0.012, 0.07], [-0.025, 0.03]].map(([x, y]): Pt => [x * hu, y * hu]), 0.016 * hu, 0.006 * hu), at(0, 0.14 * hu, head.r(0.16 * hu) + 0.0 * hu, -0.25));
  w.put(b.neck, w.ink, stroke(head, F([[-0.075, 0.06], [-0.03, 0.075], [0.03, 0.075], [0.075, 0.06]]), leaf(0.016 * hu), e, rx, 12));
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 1.2, armLength: 1.08, legLength: 0.9 }, build: vampire };
export default design;
