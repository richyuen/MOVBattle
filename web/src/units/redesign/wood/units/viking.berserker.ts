import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The berserker: a wind-up toy gone wild. A skinny spindle of a fellow with a huge brass key in his back, wound
// past the stop; a mane of curling enamel wood-shavings bursting off his head, a striped sash, bare wiry arms, and a
// little brass hatchet with a fluttering ribbon in each fist. All spring, no armour.

function berserker(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a lean spindle chest, narrow at the waist
  const ch = new Profile([[-0.1 * u, 0.1 * u], [-0.04 * u, 0.095 * u], [0.06 * u, 0.11 * u], [top * 0.6, 0.15 * u], [top - 0.03 * u, 0.15 * u], [top + 0.03 * u, 0.11 * u], [top + 0.07 * u, 0.05 * u]]);
  w.put(b.torso, w.maple, turn(ch, 22, 3));
  // war paint: two enamel claw-rakes across the chest and back
  const rxC = 0.14 * u;
  for (const c of [0, Math.PI * rxC]) for (let j = -1; j <= 1; j++) {
    w.put(b.torso, w.team, stroke(ch, [[c + (j * 0.07 - 0.07) * u, top - 0.02 * u], [c + j * 0.07 * u, top * 0.55], [c + (j * 0.07 + 0.05) * u, 0.04 * u]], leaf(0.05 * u), 0.008 * u, rxC, 10));
  }
  // a wide striped sash wound round the waist, its ends flying out behind
  w.put(b.torso, w.team, coat(ch, (a) => (-0.1 + 0.01 * Math.sin(a * 3)) * u, (a) => (0.06 + 0.01 * Math.sin(a * 3)) * u, 0.012 * u, 30, 3));
  for (const y of [-0.04, 0.02]) w.put(b.torso, w.ivory, coat(ch, (a) => (y + 0.01 * Math.sin(a * 3)) * u, (a) => (y + 0.018 + 0.01 * Math.sin(a * 3)) * u, 0.016 * u, 30, 1));
  w.put(b.torso, w.team, tube([new Vector3(0.04 * u, -0.02 * u, -0.1 * u), new Vector3(0.08 * u, -0.08 * u, -0.2 * u), new Vector3(0.05 * u, -0.16 * u, -0.27 * u), new Vector3(0.1 * u, -0.22 * u, -0.33 * u)], tail(0.05 * u), 8, 10));

  // the wind-up key: a brass shaft out of his back and a big figure-eight bow
  const kz = -ch.r(top * 0.55);
  w.put(b.torso, w.brass, tube([new Vector3(0, top * 0.55, kz + 0.01 * u), new Vector3(0, top * 0.55, kz - 0.14 * u)], k(0.025 * u), 8));
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.05], [0.02, 0.055], [0.04, 0.04]], u), 12, 1), at(0, top * 0.55, kz + 0.01 * u, -Math.PI / 2));
  const bow = (sx: number) => Array.from({ length: 17 }, (_, q) => { const a = (q / 16) * Math.PI * 2; return new Vector3(sx * (0.11 + Math.cos(a) * 0.09) * u, top * 0.55 + Math.sin(a) * 0.08 * u, kz - 0.17 * u); });
  for (const sx of [-1, 1]) w.put(b.torso, w.brass, tube(bow(sx), k(0.022 * u), 6));
  w.ball(b.torso, w.brass, 0.04 * u, 0, top * 0.55, kz - 0.17 * u, 10);

  // a short walnut kilt
  w.put(b.hip, w.walnut, coat(new Profile([[-0.2, 0.15], [-0.1, 0.13], [0, 0.115]], u), (a) => (-0.2 + 0.04 * Math.abs(Math.sin(a * 4))) * u, k(0.0), 0.0, 32, 3));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.09], [0.02, 0.11], [0.05, 0.09]], u), 16, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.058 * u);
    // an enamel armband on each upper arm
    w.put(s.sh, w.team, turn(new Profile([[-0.1, 0.048], [-0.085, 0.054], [-0.05, 0.052], [-0.035, 0.045]], u), 12, 1));
    w.limb(s.el, m.foreArm, 0.045 * u, 0.038 * u, w.maple, w.walnut, 0.048 * u);
    w.fist(s.ha, 0.058 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.058 * u, 0.048 * u, w.maple, w.walnut, 0.062 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.05 * u, 0.04 * u, w.maple, w.walnut, 0.052 * u);
    // striped enamel leggings
    for (let j = 0; j < 3; j++) w.put(s.kn, w.team, coat(sh, k(-m.shin * (0.82 - j * 0.2)), k(-m.shin * (0.72 - j * 0.2)), 0.008 * u, 12, 2));
    w.clog(s.kn, 0.06 * u, 0.13 * u, 0.055 * u, w.maple, w.walnut);
  }

  // head: a narrow bead, wild slanted eyes, a howling open mouth
  const hu = u * 1.05;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.1], [0.06, 0.14], [0.14, 0.145], [0.21, 0.13], [0.26, 0.09], [0.29, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const rx = 0.145 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.015, 0.15], [x * 0.06, 0.17], [x * 0.1, 0.19]]), leaf(0.026 * hu), e, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.145 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.135], [x * 0.065, 0.145], [x * 0.09, 0.155]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(b.neck, w.team, stroke(head, F([[x * 0.05, 0.12], [x * 0.07, 0.08], [x * 0.09, 0.04]]), leaf(0.02 * hu), e * 1.2, rx, 6));
  }
  w.put(b.neck, w.ink, blob(head, 0, 0.065 * hu, 0.035 * hu, 0.035 * hu, e, rx));
  w.put(b.neck, w.rouge, blob(head, 0, 0.062 * hu, 0.018 * hu, 0.016 * hu, e * 1.6, rx));

  // the mane: curled enamel shavings springing out all round and up
  const curl = (dir: Vector3, len: number, twist: number, seed: number) => {
    const d = dir.normalize(), side = Vector3.Cross(d, new Vector3(0, 1, 0.2)).normalize(), up = Vector3.Cross(side, d).normalize();
    const base = new Vector3(d.x * 0.12 * hu, 0.17 * hu + d.y * 0.1 * hu, d.z * 0.12 * hu);
    const pts = Array.from({ length: 12 }, (_, q) => {
      const t = q / 11, a = t * Math.PI * 2 * twist + seed, r = 0.035 * hu * t;
      return base.add(d.scale(t * len)).add(side.scale(Math.cos(a) * r)).add(up.scale(Math.sin(a) * r));
    });
    w.put(b.neck, w.team, tube(pts, (t) => (0.034 - 0.022 * t) * hu, 6));
  };
  let seed = 0;
  for (const [n, el] of [[9, 0.15], [7, 0.75], [4, 1.25]] as const) {
    for (let j = 0; j < n; j++) {
      const a = ((j + el) / n) * Math.PI * 2;
      if (el < 0.5 && Math.cos(a) > 0.7) continue;
      const dir = new Vector3(Math.sin(a) * Math.cos(el), Math.sin(el) + 0.1, Math.cos(a) * Math.cos(el) - 0.15);
      curl(dir, (0.2 + 0.04 * Math.sin(seed * 1.7)) * hu, 1.2, seed++);
    }
  }
  w.put(b.neck, w.team, coat(head, (a) => (0.17 + (Math.cos(a) > 0.5 ? 0.04 : -0.04)) * hu, k(0.29 * hu), e, 24, 4));
  // a scruffy little walnut chin-tuft
  w.put(b.neck, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.03], [0.0, 0.035], [0.02, 0]], hu), 10, 2), at(0, 0.03 * hu, 0.08 * hu, -0.4));

  // two little hatchets: walnut hafts, narrow brass beaks curving down, a ribbon tied to each butt
  const blade: Pt[] = [[0, 0.045], [0.08, 0.04], [0.15, 0.03], [0.2, 0.0], [0.21, -0.06], [0.19, -0.12], [0.15, -0.08], [0.09, -0.04], [0, -0.04]];
  const axe = (joint: TransformNode, M: Matrix) => {
    const haft = new Profile([[-0.12, 0], [-0.11, 0.034], [-0.09, 0.036], [-0.07, 0.028], [0.36, 0.032], [0.4, 0.03], [0.42, 0]], u);
    w.put(joint, w.walnut, turn(haft, 10, 2), M);
    w.put(joint, w.team, coat(haft, k(-0.08 * u), k(0.08 * u), 0.008 * u, 10, 3), M);
    const bM = at(0.02 * u, 0.34 * u, 0).multiply(M);
    w.put(joint, w.brass, plate(blade.map(([x, y]): Pt => [x * 1.45 * u, y * 1.45 * u]), 0.034 * u, 0.012 * u), bM);
    w.put(joint, w.team, plate(blade.map(([x, y]): Pt => [(x * 0.6 + 0.03) * 1.45 * u, (y * 0.55 - 0.01) * 1.45 * u]), 0.044 * u, 0.006 * u), bM);
    // a brass knob on the butt
    w.put(joint, w.brass, ballGeo(0.042 * u, 8), at(0, -0.12 * u, 0).multiply(M));
  };
  for (const s of lr) axe(s.ha, Matrix.RotationY(s.sx > 0 ? 0 : Math.PI).multiply(held(0, 0)).multiply(Matrix.RotationX(-1.0)).multiply(Matrix.RotationZ(-s.sx * 0.35)));
  w.finish();
}

const design: UnitDesign = { proportions: { bulk: 0.82, legLength: 1.05, armLength: 1.08 }, build: berserker };
export default design;
