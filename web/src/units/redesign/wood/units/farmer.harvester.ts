import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, DEG, Profile, ballGeo, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides } from "../shop";

// The harvester: a bull-necked reaper in an enamel smock and a knotted kerchief, a whole wheatsheaf strapped to his
// back, carrying a great scythe upright like a standard: a swan-necked snath with two turned grips and a long crescent
// blade with an enamelled spine and brass rivets, sticking out to the side, a few ears of wheat still caught on it.

function harvester(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const straw: Stain = { mat: ctx.mat("wood", new Color3(0.92, 0.52, 0.1), { roughness: 0.55, emissive: new Color3(0.06, 0.03, 0.0) }), grain: 0.3 };

  // a barrel chest, broad at the shoulders
  const chest = new Profile([[-0.14 * u, 0.19 * u], [-0.1 * u, 0.21 * u], [0.04 * u, 0.215 * u], [top * 0.6, 0.25 * u], [top * 0.9, 0.245 * u], [top + 0.04 * u, 0.17 * u], [m.torso - 0.02 * u, 0.1 * u]]);
  w.put(b.torso, w.maple, turn(chest, 18, 2));
  // the smock: enamel all over, a V open at the throat, a wavy hem
  const neckV = (a: number) => { const c = Math.cos(a); return c > 0.6 ? top - (c - 0.6) * 0.3 * u : top + 0.05 * u; };
  w.put(b.torso, w.team, coat(chest, (a) => (-0.13 + 0.012 * Math.sin(a * 5) + 0.008 * Math.sin(a * 11 + 1)) * u, neckV, 0.012 * u, 40, 8));
  // a broad leather belt with a brass buckle
  w.put(b.torso, w.leather, coat(chest, k(-0.02 * u), k(0.05 * u), 0.02 * u, 24, 2));
  w.put(b.torso, w.brass, plate([[-0.05, -0.04], [0.05, -0.04], [0.05, 0.04], [-0.05, 0.04]].map(([x, y]): Pt => [x * u, y * u]), 0.025 * u, 0.008 * u), at(0, 0.015 * u, chest.r(0.015 * u) + 0.03 * u));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.1, 0.17], [0.0, 0.2], [0.05, 0.18]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.075 * u], [0, 0.07 * u], [m.shoulderX * 0.7, 0.075 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the wheatsheaf on his back, slung aslant: a tied bundle, stalk ends below, a spray of ears over his left shoulder
  const sl = lr[0].sx;
  const zb = -chest.r(top * 0.5) - 0.1 * u;
  const sheaf = new Profile([[-0.12, 0.07], [-0.1, 0.1], [0.08, 0.095], [0.3, 0.08], [0.46, 0.1], [0.56, 0.11], [0.6, 0.08]], u);
  const SM = at(0, 0.02 * u, zb, -0.12, 0, -sl * 0.42);
  w.put(b.torso, straw, turn(sheaf, 14, 2), SM);
  w.put(b.torso, w.team, coat(sheaf, (a) => (0.25 + 0.01 * Math.sin(a * 3)) * u, k(0.36 * u), 0.014 * u, 16, 2), SM);
  w.put(b.torso, w.team, coat(sheaf, k(-0.02 * u), k(0.05 * u), 0.014 * u, 16, 1), SM);
  // ears: plump grains with whiskers, fanning out and nodding over
  const ear = new Profile([[0, 0.016], [0.04, 0.04], [0.12, 0.042], [0.18, 0.024], [0.2, 0]], u);
  for (let j = 0; j < 11; j++) {
    const a = (j / 11) * Math.PI * 2, tilt = 0.35 + 0.35 * (j % 2), r = 0.07 * u;
    const E = Matrix.RotationX(tilt).multiply(Matrix.RotationY(a)).multiply(Matrix.Translation(Math.sin(a) * r, 0.55 * u, Math.cos(a) * r)).multiply(SM);
    w.put(b.torso, straw, turn(ear, 7, 2), E);
    w.put(b.torso, straw, tube([new Vector3(0, 0.1 * u, 0), new Vector3(0, 0.26 * u, 0.03 * u)], (t) => (0.006 - t * 0.004) * u, 3), E);
  }
  // the strap from his right shoulder to his left hip, over the smock
  w.put(b.torso, w.leather, tube([new Vector3(-sl * 0.14 * u, top + 0.06 * u, -0.08 * u), new Vector3(-sl * 0.12 * u, top + 0.04 * u, 0.12 * u), new Vector3(0, top * 0.55, chest.r(top * 0.55) + 0.02 * u), new Vector3(sl * 0.18 * u, 0.08 * u, chest.r(0.08 * u) * 0.75 + 0.03 * u), new Vector3(sl * 0.2 * u, 0.06 * u, -0.12 * u), new Vector3(0, 0.08 * u, zb + 0.04 * u)], k(0.022 * u), 6, 18));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.078 * u, 0.066 * u, w.maple, w.walnut, 0.088 * u);
    // short sleeves of the smock
    w.put(s.sh, w.team, turn(new Profile([[-0.17, 0.095], [-0.15, 0.105], [-0.05, 0.11], [0.03, 0.1], [0.08, 0.06], [0.1, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.18));
    const fa = w.limb(s.el, m.foreArm, 0.07 * u, 0.062 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.55), 0.012 * u, 14, 2));
    w.fist(s.ha, 0.08 * u, s.sx, w.maple);
    const th = w.limb(s.hp, m.thigh, 0.1 * u, 0.08 * u, w.oak, w.walnut, 0.105 * u);
    w.put(s.hp, w.oak, coat(th, k(-m.thigh * 0.6), k(-m.thigh * 0.5), 0.01 * u, 14, 1));
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.08 * u, 0.07 * u, w.maple, w.walnut, 0.085 * u);
    // tall boots, cuffs turned down
    w.put(s.kn, w.leather, coat(sh, k(-m.shin * 0.95), (a) => -m.shin * (0.38 + 0.03 * Math.sin(a * 2)), 0.014 * u, 14, 3));
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.42), k(-m.shin * 0.3), 0.024 * u, 14, 1));
    w.clog(s.kn, 0.1 * u, 0.16 * u, 0.1 * u, w.leather, w.walnut);
  }

  // head: a square-jawed block, brows down, a short walnut beard, a kerchief knotted at the back
  const hu = u * 1.08;
  const head = new Profile([[-0.05, 0], [-0.03, 0.12], [0.04, 0.16], [0.15, 0.162], [0.24, 0.15], [0.3, 0.11], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 18, 3));
  const rx = 0.16 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.165], [x * 0.06, 0.18], [x * 0.11, 0.19]]), tail(0.04 * hu), e, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.15 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.058, 0.152], [x * 0.088, 0.148]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.11 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.115 * hu, 0.024 * hu, 0.024 * hu, e * 1.6, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.04, 0.075], [0, 0.07], [0.04, 0.075]]), leaf(0.014 * hu), e, rx, 8));
  // beard round the jaw
  w.put(b.neck, w.walnut, coat(head, k(-0.04 * hu), (a) => (Math.cos(a) > -0.3 ? 0.055 + 0.13 * Math.pow(1 - Math.abs(Math.cos(a)), 2) : 0.0) * hu, e * 1.8, 32, 4));
  // kerchief over the crown, knotted at the back with two tails
  w.put(b.neck, w.team, coat(head, (a) => (0.2 + 0.03 * Math.cos(a) - 0.06 * Math.max(0, -Math.cos(a))) * hu, k(0.33 * hu), e * 2, 30, 5));
  for (let j = 0; j < 7; j++) w.ball(b.neck, w.ivory, 0.012 * hu, Math.sin((j - 3) * 0.28) * (head.r(0.27 * hu) + 0.018 * hu), 0.265 * hu, Math.cos((j - 3) * 0.28) * (head.r(0.27 * hu) + 0.018 * hu), 6);
  const kz = -head.r(0.16 * hu) - 0.02 * hu;
  w.ball(b.neck, w.team, 0.04 * hu, 0, 0.16 * hu, kz, 10);
  for (const x of [-1, 1]) w.put(b.neck, w.team, plate([[0, 0.02], [0.03, -0.12], [0.07, -0.16], [0.06, -0.06], [0.02, 0.03]].map(([px, py]): Pt => [x * px * hu, py * hu]), 0.02 * hu, 0.007 * hu), at(0, 0.16 * hu, kz - 0.01 * hu, 0.15, 0, x * 0.2));

  // the scythe, stood upright in the right hand
  const RH = b.rightHand, rs = lr[1].sx;
  // leaned out clear of his forearm, like a standard
  const SN = Matrix.Translation(0, -0.12 * u, 0).multiply(Matrix.RotationX(0.14)).multiply(Matrix.RotationZ(-rs * 0.3));
  const snath = [[0, -0.55, 0.0], [0, -0.25, 0.07], [0, 0.2, 0.0], [0, 0.6, -0.15], [0, 1.0, -0.17], [0, 1.3, -0.04], [0, 1.47, 0.08], [0, 1.55, 0.07]].map(([x, y, z]) => new Vector3(x * u, y * u, z * u));
  w.put(RH, w.oak, tube(snath, (t) => (0.036 - 0.008 * t) * u, 8, 16), SN);
  w.put(RH, w.brass, ballGeo(0.042 * u, 10), at(0, -0.55 * u, 0).multiply(SN));
  // two turned grips (nibs) sticking forward and out, one enamelled
  const nib = new Profile([[0, 0.028], [0.03, 0.034], [0.12, 0.042], [0.2, 0.04], [0.23, 0.028], [0.24, 0]], u);
  for (const [y, z, st] of [[0.45, -0.07, w.team], [0.98, -0.17, w.team]] as const) {
    w.put(RH, st, turn(nib, 10, 2), at(0, y * u, z * u, Math.PI / 2 - 0.2, rs * 0.5).multiply(SN));
    w.put(RH, w.brass, coat(new Profile([[-0.035, 0.044], [0.035, 0.044]], u), k(-0.035 * u), k(0.035 * u), 0, 10, 1), at(0, y * u, z * u).multiply(SN));
  }
  // the blade: a long crescent, pewter, spine enamelled, heel in a brass collar
  const L = 1.15 * u;
  const cl = (t: number) => [t * L, -0.4 * u * Math.pow(t, 2.2)] as const;
  const wd = (t: number) => (0.19 * Math.pow(1 - t, 0.7) + 0.006) * u;
  const N = 14, spine: Pt[] = [], edge: Pt[] = [];
  for (let j = 0; j <= N; j++) { const t = j / N, [x, y] = cl(t); spine.push([x, y + 0.012 * u]); edge.push([x + 0.03 * u * t, y - wd(t)]); }
  const blade: Pt[] = [...spine, ...edge.reverse()];
  const BMs = at(0, 1.47 * u, 0.08 * u, 0, -rs * 25 * DEG).multiply(SN);
  const mir = (p: Pt[]): Pt[] => p.map(([x, y]): Pt => [x * rs, y]);
  w.put(RH, w.pewter, plate(mir(blade), 0.022 * u, 0.008 * u), BMs);
  // enamelled back of the blade
  const back: Pt[] = [];
  for (let j = 0; j <= N - 2; j++) { const t = j / N, [x, y] = cl(t); back.push([x, y + 0.02 * u]); }
  for (let j = N - 2; j >= 0; j--) { const t = j / N, [x, y] = cl(t); back.push([x, y - 0.045 * u * (1 - t)]); }
  w.put(RH, w.team, plate(mir(back), 0.034 * u, 0.01 * u), BMs);
  for (const t of [0.15, 0.35, 0.55]) { const [x, y] = cl(t); for (const z of [1]) w.put(RH, w.brass, ballGeo(0.014 * u, 6), at(x * rs, y - 0.012 * u, z * 0.018 * u).multiply(BMs)); }
  w.put(RH, w.brass, turn(new Profile([[-0.06, 0.05], [-0.05, 0.058], [0.05, 0.058], [0.06, 0.05]], u), 12, 1), at(0, 1.47 * u, 0.08 * u).multiply(SN));
  // a few ears of wheat caught on the heel
  for (const [a, l] of [[0.6, 0.18], [-0.2, 0.16]] as const) {
    const E = at(0, 0, 0, 0, 0, -rs * a).multiply(Matrix.Translation(0, 1.5 * u, 0.08 * u)).multiply(SN);
    w.put(RH, straw, tube([new Vector3(0, 0, 0), new Vector3(0, l * u, 0)], k(0.008 * u), 4), E);
    w.put(RH, straw, turn(ear, 8, 2), at(0, l * u, 0).multiply(E));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.12, bulk: 1.25, armLength: 1.05 }, build: harvester };
export default design;
