import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, held, Workshop, k, leaf, sides } from "../shop";

// The frost skater: a slim, upright figure gliding on brass-bladed skates, in a fitted enamel skating coat with a
// fluffy ivory frost-fur hem and a tall scalloped collar that stands up behind the head. Short cropped hair under a
// crown of icicles, a cold red nose, and big fluffy mittens. The mitten grips a long walnut wand topped with a great
// six-armed snowflake of glassy ice; each swing flings a shard that freezes whoever it hits.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// how the wand lies in the fist (tune by render)
const WAND = { rx: 0, ry: 0 };
const FLAKE = 0;

function frost(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const ice: Stain = { mat: ctx.mat("wood", new Color3(0.62, 0.9, 1), { roughness: 0.06, emissive: new Color3(0.22, 0.42, 0.55) }), grain: 0 };

  // ---- the skating coat: fitted enamel bodice, brass frogging, a short flared skirt with a frost-fur hem ----
  const cd = new Profile([[-0.08, 0.1], [0.0, 0.092], [0.08, 0.1], [0.2, 0.118], [top / u - 0.04, 0.112], [top / u, 0.08], [top / u + 0.03, 0.05]], u);
  w.put(b.torso, w.maple, turn(cd, 18, 3));
  w.put(b.torso, w.team, coat(cd, k(-0.08 * u), k((top / u - 0.005) * u), 0.01 * u, 24, 8));
  for (const y of [0.05, 0.12, 0.19, 0.26]) {
    const r = cd.r(y * u) + 0.012 * u;
    w.put(b.torso, w.brass, tube([V(-0.05 * u, y * u, r - 0.012 * u), V(0, y * u + 0.006 * u, r + 0.002 * u), V(0.05 * u, y * u, r - 0.012 * u)], k(0.007 * u), 5, 6));
  }
  const sk = new Profile([[-0.24, 0.2], [-0.2, 0.19], [-0.1, 0.15], [0.02, 0.105], [0.06, 0.095]], u);
  w.put(b.hip, w.team, turn(sk, 20, 3));
  // frost fur: a lumpy ivory roll round the hem, with icicles hanging off it
  w.put(b.hip, w.ivory, coat(sk, (a) => (-0.25 + 0.012 * Math.sin(a * 9)) * u, (a) => (-0.2 + 0.014 * Math.sin(a * 7 + 1)) * u, 0.02 * u, 36, 3));
  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * Math.PI * 2 + 0.31, r = 0.2 * u, len = (0.05 + 0.03 * ((j * 7) % 3)) * u;
    w.put(b.hip, ice, turn(new Profile([[-len, 0], [-len * 0.4, 0.012], [0, 0.018]], u), 6, 2), at(Math.sin(a) * r, -0.245 * u, Math.cos(a) * r));
  }

  // ---- the collar: a tall scalloped enamel fan standing up behind the head, rimmed with ice points ----
  const cr = 0.12 * u;
  const bowC = (x: number) => -(x * x) / (4 * cr);
  const col: Pt[] = [];
  const N = 7, half = 0.27 * u, hgt = 0.36 * u;
  col.push([half * 0.7, 0], [half, hgt * 0.45]);
  for (let j = 0; j <= N * 2; j++) {
    const t = j / (N * 2), x = half - t * 2 * half, peak = j % 2 === 0;
    col.push([x, hgt * (peak ? 1 - 0.25 * Math.abs(1 - 2 * t) ** 2 : 0.72 - 0.2 * Math.abs(1 - 2 * t) ** 2)]);
  }
  col.push([-half, hgt * 0.45], [-half * 0.7, 0]);
  const colM = at(0, top - 0.05 * u, -0.17 * u, 0.12, Math.PI, 0);
  w.put(b.torso, w.team, plate(col, 0.022 * u, 0.008 * u, (x) => bowC(x)), colM);
  w.put(b.torso, w.ivory, plate([[half * 0.72, 0], [half * 0.78, 0.05 * u], [-half * 0.78, 0.05 * u], [-half * 0.72, 0]], 0.03 * u, 0.008 * u, (x) => bowC(x)), colM);
  for (let j = 0; j <= N; j++) {
    const t = j / N, x = half - t * 2 * half, y = hgt * (1 - 0.25 * Math.abs(1 - 2 * t) ** 2);
    w.put(b.torso, ice, turn(new Profile([[0, 0.016], [0.03, 0.012], [0.06, 0]], u), 6, 1), at(x, y - 0.012 * u, bowC(x), 0, 0, -(x / half) * 0.3).multiply(colM));
  }
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.7, 0.036 * u], [0, 0.036 * u], [m.shoulderX * 0.7, 0.036 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.044 * u);
    const fa = w.limb(s.el, m.foreArm, 0.03 * u, 0.027 * u, w.maple, w.walnut, 0.034 * u);
    // fluffy ivory mittens with a frost-fur cuff and a thumb
    w.put(s.el, w.ivory, coat(fa, (a) => -m.foreArm * 0.98 + 0.01 * u * Math.sin(a * 6), k(-m.foreArm * 0.8), 0.018 * u, 16, 2));
    w.put(s.ha, w.ivory, turn(new Profile([[-1.1, 0], [-0.7, 0.9], [0, 1.08], [0.7, 1.0], [1.25, 0.75], [1.55, 0]], 0.05 * u), 12, 2));
    w.ball(s.ha, w.ivory, 0.024 * u, -s.sx * 0.04 * u, 0.01 * u, 0.03 * u, 8);
    w.limb(s.hp, m.thigh, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.048 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.04 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.92), k(-m.shin * 0.62), 0.006 * u, 12, 2));
    // skates: a walnut clog on a brass blade that curls up at the toe
    const y0 = -m.shin + 0.06 * u;
    const shoe = new Profile([[-0.05, 0], [-0.04, 0.045], [0.0, 0.05], [0.07, 0.04], [0.11, 0.022], [0.12, 0]], u);
    w.put(s.kn, w.walnut, turn(shoe, 12, 2), at(0, y0, 0.0, Math.PI / 2, 0, 0, 1, 1, 0.75));
    w.put(s.kn, w.brass, plate([[-0.06 * u, 0.0], [-0.07 * u, -0.03 * u], [0.12 * u, -0.03 * u], [0.16 * u, -0.01 * u], [0.17 * u, 0.02 * u], [0.14 * u, 0.0]], 0.012 * u, 0.004 * u), at(0, y0 - 0.025 * u, 0, 0, -Math.PI / 2, 0));
    for (const z of [-0.03, 0.08]) w.put(s.kn, w.brass, tube([V(0, y0 - 0.03 * u, z * u), V(0, y0, z * u)], k(0.008 * u), 5));
  }

  // ---- the wand: a long walnut rod with brass bands, topped by a great six-armed snowflake of ice ----
  const RH = lr[1].ha;
  const S = held(0, 0, 0).multiply(Matrix.RotationX(WAND.rx)).multiply(Matrix.RotationY(WAND.ry));
  const rod = new Profile([[-0.45, 0], [-0.43, 0.022], [-0.3, 0.02], [0.0, 0.024], [0.6, 0.022], [0.95, 0.026], [1.0, 0.03]], u);
  w.put(RH, w.walnut, turn(rod, 10, 2), S);
  for (const [lo, hi] of [[-0.12, -0.08], [0.1, 0.14], [0.92, 1.0]]) w.put(RH, w.brass, coat(rod, k(lo * u), k(hi * u), 0.007 * u, 10, 1), S);
  const fy = 1.28 * u, FR = 0.3 * u;
  // the flake faces the same way as the hand's front
  const FM = Matrix.RotationX(FLAKE).multiply(Matrix.Translation(0, fy, 0)).multiply(S);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2;
    const arm = Matrix.RotationZ(a).multiply(FM);
    w.put(RH, ice, plate([[-0.03 * u, 0], [-0.024 * u, FR * 0.82], [0, FR], [0.024 * u, FR * 0.82], [0.03 * u, 0]], 0.036 * u, 0.01 * u), arm);
    for (const [t, l] of [[0.42, 0.12], [0.7, 0.085]]) for (const sgn of [-1, 1]) {
      const p0 = V(0, FR * t, 0);
      w.put(RH, ice, tube([p0, p0.add(V(sgn * Math.sin(0.9) * l * u, Math.cos(0.9) * l * u, 0))], (q) => (0.02 - 0.012 * q) * u, 5), arm);
    }
  }
  w.put(RH, ice, turn(new Profile([[-0.05, 0], [-0.03, 0.06], [0.03, 0.06], [0.05, 0]], u), 6, 1), Matrix.RotationX(Math.PI / 2).multiply(FM));
  w.put(RH, w.brass, ballGeo(0.03 * u, 8), Matrix.Translation(0, 0, 0.03 * u).multiply(FM));
  // the flake sits on a brass cup at the rod's tip
  w.put(RH, w.brass, turn(new Profile([[0.97, 0.03], [1.01, 0.05], [1.04, 0.04]], u), 10, 1), S);
  w.put(RH, w.walnut, tube([V(0, 1.0 * u, 0), V(0, fy, 0)], k(0.02 * u), 6), S);

  // ---- head: a narrow bead, eyes shut against the cold, frosty brows, a red nose; cropped hair; an icicle crown ----
  const hu = u * 1.1;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.095], [0.07, 0.14], [0.16, 0.148], [0.25, 0.13], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.148 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.1507 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.155], [x * 0.055, 0.145], [x * 0.088, 0.152]]), leaf(0.014 * hu), e, rx, 8)));
    for (const t of [0.4, 0.8]) w.put(b.neck, w.ink, stroke(head, F([[x * (0.03 + t * 0.055), 0.147], [x * (0.032 + t * 0.06), 0.132]]), leaf(0.006 * hu), e, rx, 4));
    w.put(b.neck, w.ivory, stroke(head, F([[x * 0.025, 0.182], [x * 0.06, 0.194], [x * 0.1, 0.185]]), leaf(0.02 * hu), e * 1.6, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.095 * hu, 0.11 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  w.ball(b.neck, w.rouge, 0.024 * hu, 0, 0.12 * hu, 0.145 * hu, 8);
  // a small round "brrr" mouth
  w.put(b.neck, w.ink, blob(head, 0, 0.075 * hu, 0.014 * hu, 0.012 * hu, e, rx));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.35 ? 0.215 + 0.015 * Math.sin(a * 9) : 0.12) * hu, k(0.32 * hu), e * 1.2, 32, 5));
  // the crown: a brass band with a ring of icicles standing up, tallest at the front
  const cy = 0.255 * hu;
  w.put(b.neck, w.brass, coat(head, k(cy - 0.01 * hu), k(cy + 0.02 * hu), e * 2.6, 26, 1));
  for (let j = 0; j < 9; j++) {
    const a = (j / 9) * Math.PI * 2, r = head.r(cy) + 0.01 * hu, hh = (0.08 + 0.09 * (0.5 + 0.5 * Math.cos(a)) + 0.03 * (j % 2)) * hu;
    w.put(b.neck, ice, turn(new Profile([[0, 0.024], [hh * 0.4 / hu, 0.018], [hh / hu, 0]], hu), 6, 2), at(Math.sin(a) * r, cy + 0.01 * hu, Math.cos(a) * r, Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15));
  }

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.92, bulk: 0.78, headSize: 1.08, legLength: 1.06 }, build: frost };
export default design;
