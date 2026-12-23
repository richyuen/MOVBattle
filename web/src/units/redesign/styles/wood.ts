import { Color3, Matrix, Mesh, Vector3, VertexData, type Material, type TransformNode } from "@babylonjs/core";
import type { ArtStyle, DesignContext } from "../kit";
import { type Pt, type Geo, DEG, Profile, grid, facing, grained, ring, thin, turn, coat, ballGeo, tube, line, plate, spline, onSurface, stroke, blob, at, held, type Stain, type Bucket, Workshop, k, leaf, tail, roundRect, archDoor, sides } from "../wood/shop";
import goodUnits from "../wood/good";
import type { UnitDesign } from "../kit";

// One file per unit from loop v12 on: web/src/units/redesign/wood/units/<faction>.<unit>.ts, default export a UnitDesign. A unit can then be
// reverted alone, and designers working side by side never share a file.
const unitFiles = import.meta.glob<{ default: UnitDesign }>("../wood/units/*.ts", { eager: true });
const fileUnits: Record<string, UnitDesign> = Object.fromEntries(Object.entries(unitFiles).map(([p, m]) => [p.split("/").pop()!.replace(/\.ts$/, ""), m.default]));

// ---- the heavy: dressed in the furniture ------------------------------------------------------------------------

function heavy(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;

  // a cask for a body, brass-hooped, the middle staves enamelled
  const top = m.shoulderY * 0.98;
  const cask = new Profile([[-0.17 * u, 0.2 * u], [-0.14 * u, 0.235 * u], [0, 0.285 * u], [top * 0.45, 0.31 * u], [top * 0.85, 0.265 * u], [top + 0.03 * u, 0.235 * u], [top + 0.06 * u, 0.2 * u]]);
  w.put(b.torso, w.oak, turn(cask, 26, 3));
  w.put(b.torso, w.team, coat(cask, (a) => 0.03 * u + Math.sin(a * 2) * 0.006 * u, (a) => top * 0.74 + Math.sin(a * 3 + 1) * 0.006 * u, 0.012 * u, 24, 5));
  for (const y of [-0.085 * u, 0.02 * u, top * 0.76, top * 0.97]) w.put(b.torso, w.brass, coat(cask, k(y - 0.02 * u), k(y + 0.02 * u), 0.022 * u, 22, 1));
  // paint knocked off the belly
  w.put(b.torso, w.maple, blob(cask, 0.15 * u, 0.1 * u, 0.05 * u, 0.028 * u, 0.018 * u, 0.31 * u, 0.22, 2));
  w.put(b.torso, w.maple, blob(cask, -0.2 * u, 0.26 * u, 0.026 * u, 0.04 * u, 0.018 * u, 0.31 * u, 0.25, 5));
  // the bung
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.04], [0.03, 0.045], [0.05, 0.03], [0.055, 0]], u), 12, 2), at(0, 0.2 * u, cask.r(0.2 * u) + 0.005 * u, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.16, 0], [-0.1, 0.14], [0, 0.19], [0.06, 0.18]], u), 18, 2));
  // shoulder yoke: a stair rail through the cask
  const yoke = new Profile([[-m.shoulderX, 0.055 * u], [-m.shoulderX * 0.8, 0.07 * u], [-m.shoulderX * 0.55, 0.05 * u], [0, 0.06 * u], [m.shoulderX * 0.55, 0.05 * u], [m.shoulderX * 0.8, 0.07 * u], [m.shoulderX, 0.055 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));
  // collar bowl the head sits down into
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.12], [0.03, 0.19], [0.06, 0.2], [0.08, 0.175]], u), 22, 2), at(0, m.torso - 0.06 * u, 0));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.082 * u, 0.066 * u, w.maple, w.walnut, 0.09 * u);
    // a stair-knob cap on each shoulder
    const cap = new Profile([[-0.02, 0.135], [0.0, 0.145], [0.06, 0.125], [0.1, 0.07], [0.115, 0.03], [0.13, 0.034], [0.15, 0.03], [0.162, 0]], u);
    w.put(s.sh, w.walnut, turn(cap, 18, 2), at(s.sx * 0.015 * u, 0.0, 0, 0, 0, -s.sx * 0.35));
    const fa = w.limb(s.el, m.foreArm, 0.07 * u, 0.062 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.72), k(-m.foreArm * 0.35), 0.012 * u, 14, 3));
    w.fist(s.ha, 0.082 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.105 * u, 0.082 * u, w.oak, w.walnut, 0.11 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.085 * u, 0.072 * u, w.maple, w.walnut, 0.088 * u);
    w.clog(s.kn, 0.1 * u, 0.15 * u, 0.1 * u, w.leather, w.walnut);
  }

  const hu = u * 1.1;
  // head: a stubby egg under a pot-lid hat, all eyebrow and moustache
  const head = new Profile([[-0.06, 0], [-0.02, 0.12], [0.06, 0.168], [0.15, 0.17], [0.24, 0.14], [0.3, 0.1]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.016, 0.168], [x * 0.06, 0.196], [x * 0.11, 0.178]]), leaf(0.042 * hu), e, rx));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.136], [x * 0.056, 0.142], [x * 0.084, 0.132]]), leaf(0.02 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.004, 0.066], [x * 0.06, 0.072], [x * 0.12, 0.04], [x * 0.17, 0.075], [x * 0.165, 0.115]]), tail(0.075 * hu), e * 1.3, rx, 18));
    w.put(b.neck, w.rouge, blob(head, x * 0.115 * hu, 0.105 * hu, 0.03 * hu, 0.022 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.108 * hu, 0.03 * hu, 0.026 * hu, e * 1.6, rx));
  const hat = new Profile([[0.0, 0.21], [0.012, 0.245], [0.03, 0.24], [0.045, 0.19], [0.06, 0.172], [0.13, 0.15], [0.175, 0.09], [0.19, 0.035], [0.2, 0.026], [0.215, 0.05], [0.25, 0.062], [0.285, 0.045], [0.3, 0]], hu);
  const hatM = at(0, 0.205 * hu, -0.03 * hu, -0.16);
  w.put(b.neck, w.walnut, turn(hat, 26, 2), hatM);
  w.put(b.neck, w.team, coat(hat, k(0.065 * hu), k(0.125 * hu), 0.01 * hu, 26, 3), hatM);
  w.put(b.neck, w.brass, coat(hat, k(0.222 * hu), k(0.292 * hu), 0.004 * hu, 14, 5), hatM);

  // right hand: the cooper's mallet
  const haft = new Profile([[-0.2, 0], [-0.185, 0.04], [-0.15, 0.045], [-0.12, 0.03], [0.1, 0.032], [0.2, 0.04], [0.45, 0.03], [0.6, 0.036], [0.76, 0.036], [0.785, 0.02]], u);
  const out = held(0, 0).multiply(Matrix.RotationX(0.75)).multiply(Matrix.RotationY(-0.35));
  w.put(b.rightHand, w.maple, turn(haft, 12, 2), out);
  w.put(b.rightHand, w.leather, coat(haft, k(-0.1 * u), k(0.12 * u), 0.008 * u, 10, 3), out);
  const drum = new Profile([[-0.25, 0.115], [-0.235, 0.13], [-0.14, 0.142], [0, 0.15], [0.14, 0.142], [0.235, 0.13], [0.25, 0.115]], u);
  const drumM = at(0, 0.62 * u, 0, Math.PI / 2).multiply(Matrix.Scaling(0.95, 0.95, 0.95)).multiply(out);
  w.put(b.rightHand, w.oak, turn(drum, 18, 2), drumM);
  for (const y of [-0.17, 0.17]) w.put(b.rightHand, w.brass, coat(drum, k((y - 0.022) * u), k((y + 0.022) * u), 0.012 * u, 18, 1), drumM);
  w.put(b.rightHand, w.team, coat(drum, k(-0.1 * u), k(0.1 * u), 0.008 * u, 18, 3), drumM);

  // left arm: a cupboard door
  const M = (x: number, y: number, z: number) => at(x * u, y * u, z * u).multiply(Matrix.RotationX(Math.PI / 2 + 0.2)).multiply(Matrix.Translation(0, -m.foreArm - 0.09 * u, 0));
  const door = b.leftElbow;
  w.put(door, w.oak, plate(archDoor(0.56 * u, 0.8 * u, 0.12 * u), 0.06 * u, 0.02 * u), M(0, 0, 0.02));
  w.put(door, w.team, plate(archDoor(0.43 * u, 0.64 * u, 0.09 * u), 0.05 * u, 0.03 * u), M(0, 0, 0.045));
  w.put(door, w.brass, plate(roundRect(0.07 * u, 0.15 * u, 0.03 * u, 2), 0.02 * u, 0.006 * u), M(0.12, -0.01, 0.075));
  w.put(door, w.brass, turn(new Profile([[0, 0.022], [0.03, 0.02], [0.05, 0.05], [0.075, 0.05], [0.095, 0]], u), 14, 2), at(0, 0, 0, Math.PI / 2).multiply(M(0.12, 0.02, 0.08)));
  for (const y of [-0.22, 0.2]) {
    w.put(door, w.brass, plate(roundRect(0.16 * u, 0.06 * u, 0.02 * u, 2), 0.02 * u, 0.006 * u), M(-0.215, y, 0.06));
    w.put(door, w.brass, tube(line(new Vector3(0, -0.06 * u, 0), new Vector3(0, 0.06 * u, 0)), k(0.022 * u), 10), M(-0.285, y, 0.03));
  }
  w.finish();
}

// ---- the junior: egg-cup helmet, borrowed sword ------------------------------------------------------------------

function junior(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // a skittle, dipped: team enamel above, bare wood below a wandering line
  const pin = new Profile([[-0.13, 0.09], [-0.1, 0.14], [0, 0.172], [0.09, 0.168], [0.22, 0.125], [0.3, 0.125], [0.35, 0.11], [0.385, 0.07], [0.4, 0.066], [0.43, 0.064]], u);
  w.put(b.torso, w.maple, turn(pin, 24, 3));
  w.put(b.torso, w.team, coat(pin, (a) => (-0.015 + 0.022 * Math.sin(a * 3 + 0.4) + 0.012 * Math.sin(a * 7)) * u, k(0.372 * u), 0.013 * u, 24, 11));
  w.put(b.torso, w.leather, coat(pin, (a) => (0.055 + 0.012 * Math.sin(a)) * u, (a) => (0.095 + 0.012 * Math.sin(a)) * u, 0.018 * u, 24, 2));
  w.put(b.torso, w.brass, plate(roundRect(0.075 * u, 0.065 * u, 0.018 * u, 2), 0.02 * u, 0.006 * u), at(0.0, 0.075 * u, pin.r(0.075 * u) + 0.018 * u));
  w.put(b.torso, w.maple, blob(pin, 0.06 * u, 0.2 * u, 0.026 * u, 0.018 * u, 0.015 * u, 0.15 * u, 0.22, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.11, 0], [-0.06, 0.1], [0.02, 0.12], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.7, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a thread reel for a pack
  const reel = new Profile([[-0.15, 0.085], [-0.14, 0.095], [-0.12, 0.09], [-0.105, 0.05], [0.105, 0.05], [0.12, 0.09], [0.14, 0.095], [0.15, 0.085]], u);
  const reelM = Matrix.Scaling(1.35, 1.35, 1.35).multiply(at(0, 0.22 * u, -0.25 * u, 0, 0, Math.PI / 2));
  w.put(b.torso, w.team, turn(reel, 16, 1), reelM);
  w.put(b.torso, w.ivory, turn(new Profile(Array.from({ length: 13 }, (_, j): Pt => [-0.102 + j * 0.017, 0.074 + (j % 2) * 0.008]), u), 16, 1), reelM);
  for (const x of [-0.085, 0.085]) w.put(b.torso, w.leather, tube([new Vector3(x * u, 0.23 * u, -0.17 * u), new Vector3(x * 1.2 * u, 0.36 * u, -0.09 * u), new Vector3(x * 1.15 * u, 0.375 * u, 0.01 * u), new Vector3(x * 1.1 * u, 0.28 * u, 0.115 * u), new Vector3(x * 1.3 * u, 0.1 * u, 0.15 * u)], k(0.016 * u), 6, 12));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.052 * u, 0.044 * u, w.maple, w.walnut, 0.064 * u);
    w.limb(s.el, m.foreArm, 0.048 * u, 0.042 * u, w.maple, w.walnut, 0.05 * u);
    w.fist(s.ha, 0.062 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.066 * u, 0.052 * u, w.oak, w.walnut, 0.072 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.056 * u, 0.048 * u, w.maple, w.walnut, 0.058 * u);
    w.clog(s.kn, 0.07 * u, 0.115 * u, 0.085 * u, w.leather, w.walnut);
  }

  const hu = u * 1.2;
  // head: a big round bead, freckled, with the tongue out
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.168], [0.15, 0.185], [0.24, 0.16], [0.34, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.185 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.066, 0.17], [x * 0.07, 0.14], [x * 0.066, 0.112]]), leaf(0.032 * hu), e, rx, 8));
    for (const [fx, fy] of [[0.085, 0.075], [0.11, 0.1], [0.132, 0.08]]) w.put(b.neck, w.walnut, blob(head, x * fx * hu, (fy + 0.01) * hu, 0.008 * hu, 0.008 * hu, e * 1.2, rx));
  }
  w.put(b.neck, w.walnut, stroke(head, F([[0.035, 0.2], [0.07, 0.208], [0.112, 0.19]]), leaf(0.022 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[-0.06, 0.062], [-0.01, 0.046], [0.055, 0.07]]), leaf(0.02 * hu), e, rx, 10));
  w.put(b.neck, w.rouge, blob(head, 0.022 * hu, 0.036 * hu, 0.018 * hu, 0.022 * hu, e * 1.5, rx));
  // an egg cup, upside down and a size too large
  const cup = new Profile([[0, 0.2], [0.015, 0.212], [0.05, 0.208], [0.11, 0.18], [0.15, 0.125], [0.17, 0.095], [0.185, 0.1], [0.2, 0.155], [0.215, 0.165], [0.232, 0.15], [0.24, 0]], hu);
  const cupM = Matrix.Scaling(0.88, 0.88, 0.88).multiply(at(-0.01 * hu, 0.215 * hu, -0.06 * hu, -0.5, 0, 0.16));
  w.put(b.neck, w.team, turn(cup, 24, 2), cupM);
  w.put(b.neck, w.ivory, coat(cup, k(0), k(0.025 * hu), 0.008 * hu, 24, 2), cupM);
  w.put(b.neck, w.ivory, coat(cup, k(0.2 * hu), k(0.218 * hu), 0.006 * hu, 22, 1), cupM);

  // right hand: a nursery sword, far too long, silvered with the tip rubbed bare
  const bladePts: Pt[] = [[0.065, 0.1], [0.07, 0.3], [0.072, 0.5], [0.066, 0.66], [0.045, 0.76], [0.0, 0.83], [-0.045, 0.76], [-0.066, 0.66], [-0.072, 0.5], [-0.07, 0.3], [-0.065, 0.1]];
  const P = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * u, y * u]);
  const roll = 25 * DEG;
  w.put(b.rightHand, w.pewter, plate(P(bladePts), 0.045 * u, 0.018 * u), held(0, 0, roll));
  w.put(b.rightHand, w.maple, plate(P([[0.062, 0.69], [0.047, 0.765], [0.0, 0.838], [-0.047, 0.765], [-0.06, 0.71], [-0.02, 0.69], [0.02, 0.715]]), 0.056 * u, 0.016 * u), held(0, 0, roll));
  const guard = new Profile([[-0.16, 0], [-0.135, 0.04], [-0.105, 0.028], [0, 0.034], [0.105, 0.028], [0.135, 0.04], [0.16, 0]], u);
  w.put(b.rightHand, w.oak, turn(guard, 12, 3), at(0, 0.1 * u, 0, 0, 0, Math.PI / 2).multiply(held(0, 0, roll)));
  w.put(b.rightHand, w.walnut, turn(new Profile([[-0.15, 0], [-0.125, 0.04], [-0.1, 0.025], [0.1, 0.026]], u), 12, 3), held(0, 0));
  w.finish();
}

// ---- the duelist: a stack of rings under a spinning top ------------------------------------------------------------

function duelist(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  // ring-stack torso
  const core = new Profile([[-0.06, 0.1], [0.05, 0.11], [0.3, 0.12], [0.4, 0.1], [0.46, 0.06]], u);
  w.put(b.torso, w.walnut, turn(core, 16, 2));
  const stack: Stain[] = [w.ink, w.team, w.team, w.ivory, w.team, w.ink];
  let y = -0.02;
  stack.forEach((s, j) => {
    const r = [0.16, 0.168, 0.188, 0.205, 0.208, 0.158][j], h = [0.075, 0.075, 0.075, 0.05, 0.08, 0.06][j];
    w.put(b.torso, s, turn(new Profile([[0, r * 0.72], [h * 0.15, r * 0.93], [h * 0.5, r], [h * 0.85, r * 0.93], [h, r * 0.72]], u), 22, 2), at(0, y * u, 0));
    y += h;
  });
  const yoke = new Profile([[-m.shoulderX, 0.045 * u], [-m.shoulderX * 0.6, 0.05 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.045 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.075], [0.08, 0.06], [0.14, 0.055]], u), 14, 2), at(0, m.torso - 0.09 * u, 0));
  w.put(b.hip, w.ink, turn(new Profile([[-0.1, 0], [-0.07, 0.1], [0, 0.145], [0.04, 0.14]], u), 18, 2));
  // sash
  w.put(b.hip, w.leather, coat(new Profile([[-0.02, 0.15], [0.05, 0.15]], u), k(-0.02 * u), k(0.04 * u), 0.012 * u, 20, 2));
  // scabbard on the off hip
  const sc = lr[0].sx;
  w.put(b.hip, w.ink, tube([new Vector3(sc * 0.17 * u, 0.05 * u, 0.16 * u), new Vector3(sc * 0.19 * u, 0, -0.1 * u), new Vector3(sc * 0.2 * u, -0.1 * u, -0.38 * u), new Vector3(sc * 0.2 * u, -0.18 * u, -0.58 * u)], (t) => (0.03 - t * 0.006) * u, 10, 12));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.056 * u, 0.046 * u, w.maple, w.walnut, 0.062 * u);
    // hanging shoulder slats
    const slat = roundRect(0.17 * u, 0.06 * u, 0.02 * u, 2);
    [w.ink, w.team, w.team].forEach((st, j) => w.put(s.sh, st, plate(slat, 0.03 * u, 0.01 * u, (x) => (-x * x * 4.5) / u), at(s.sx * (0.062 + j * 0.016) * u, (0.045 - j * 0.066) * u, 0, 0, (s.sx * Math.PI) / 2)));
    const fa = w.limb(s.el, m.foreArm, 0.052 * u, 0.044 * u, w.maple, w.walnut, 0.052 * u);
    w.put(s.el, w.ink, coat(fa, k(-m.foreArm * 0.75), k(-m.foreArm * 0.28), 0.01 * u, 14, 3));
    w.fist(s.ha, 0.062 * u, s.sx, w.maple);
    // trouser leg as a turned bell
    w.peg(s.hp, w.walnut, 0.075 * u);
    const bell = new Profile([[-m.thigh - 0.07 * u, 0.1 * u], [-m.thigh - 0.055 * u, 0.135 * u], [-m.thigh - 0.02 * u, 0.135 * u], [-m.thigh * 0.5, 0.095 * u], [-0.03 * u, 0.078 * u], [0.02 * u, 0.05 * u]]);
    w.put(s.hp, w.maple, turn(bell, 16, 2));
    w.put(s.hp, w.ink, coat(bell, (a) => -m.thigh + (0.012 + 0.012 * Math.sin(a * 3) + 0.008 * Math.sin(a * 5 + 1)) * u, k(0), 0.008 * u, 24, 5));
    w.put(s.hp, w.walnut, coat(bell, k(-m.thigh - 0.06 * u), k(-m.thigh - 0.045 * u), 0.006 * u, 16, 1));
    w.limb(s.kn, m.shin - 0.07 * u, 0.056 * u, 0.044 * u, w.maple, w.walnut, 0.056 * u);
    // stilted sandals
    w.put(s.kn, w.oak, plate(roundRect(0.11 * u, 0.24 * u, 0.04 * u, 2), 0.03 * u, 0.01 * u), at(0, -m.shin + 0.075 * u, 0.04 * u, Math.PI / 2));
    for (const z of [-0.03, 0.1]) w.put(s.kn, w.oak, plate(roundRect(0.1 * u, 0.07 * u, 0.008 * u, 1), 0.03 * u, 0.006 * u), at(0, -m.shin + 0.035 * u, z * u));
    w.put(s.kn, w.ivory, turn(new Profile([[0, 0.8], [0.4, 0.85], [0.8, 0.6], [1, 0]]), 12, 2), at(0, -m.shin + 0.085 * u, 0.03 * u, 0, 0, 0, 0.055 * u, 0.06 * u, 0.1 * u));
  }

  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0], [0, 0.07], [0.08, 0.128], [0.18, 0.15], [0.27, 0.135], [0.34, 0.08]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.145 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, yy]) => [x * hu, yy * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.018, 0.168], [x * 0.06, 0.19], [x * 0.108, 0.222]]), leaf(0.03 * hu), e, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.028, 0.134], [x * 0.062, 0.14], [x * 0.1, 0.152]]), leaf(0.02 * hu), e, rx, 10));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.028, 0.06], [0, 0.064], [0.028, 0.06]]), leaf(0.014 * hu), e, rx, 6));
  w.put(b.neck, w.ink, coat(head, (a) => (0.2 + 0.09 * Math.max(0, Math.cos(a)) - 0.1 * Math.max(0, -Math.cos(a))) * hu, k(0.335 * hu), e, 24, 5));
  // pony tail: a turned spindle
  w.put(b.neck, w.ink, turn(new Profile([[-0.42, 0], [-0.3, 0.036], [-0.14, 0.05], [-0.05, 0.03], [-0.03, 0.04], [0, 0.03], [0.03, 0]], hu), 10, 2), at(0, 0.18 * hu, -0.15 * hu, 0.22));
  // a spinning top for a hat, balanced on its point and still whirling
  const top = new Profile([[0, 0], [0.03, 0.05], [0.09, 0.2], [0.125, 0.29], [0.14, 0.305], [0.16, 0.3], [0.19, 0.22], [0.235, 0.1], [0.255, 0.05], [0.262, 0.046], [0.27, 0.05], [0.345, 0.046], [0.36, 0.03], [0.372, 0]], hu);
  const topM = at(0, 0.3 * hu, -0.02 * hu, -0.12, 0, 0.1);
  w.put(b.neck, w.oak, turn(top, 24, 2), topM);
  // painted like a top: enamel belly, ivory rim, enamel shoulder, brass stem
  w.put(b.neck, w.team, coat(top, k(0.035 * hu), k(0.118 * hu), 0.008 * hu, 28, 4), topM);
  w.put(b.neck, w.ivory, coat(top, k(0.128 * hu), k(0.172 * hu), 0.008 * hu, 28, 2), topM);
  w.put(b.neck, w.team, coat(top, k(0.182 * hu), k(0.222 * hu), 0.008 * hu, 24, 2), topM);
  w.put(b.neck, w.brass, coat(top, k(0.262 * hu), k(0.372 * hu), 0.004 * hu, 12, 3), topM);
  // whirl marks painted on as two spirals round the belly
  for (const ph of [0, Math.PI]) {
    const rxw = 0.2 * hu;
    w.put(b.neck, w.ivory, stroke(top, Array.from({ length: 7 }, (_, q): Pt => [(ph + (q / 6) * 1.7 * Math.PI) * rxw, (0.045 + (q / 6) * 0.07) * hu]), k(0.024 * hu), 0.013 * hu, rxw, 26), topM);
  }

  // right hand: one long curved slat
  const cut = (t: number): number => 0.09 * t * t;
  const pts: Pt[] = [];
  for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push([(0.026 + cut(t)) * u, (0.14 + 0.92 * t) * u]); }
  for (let j = 8; j >= 0; j--) { const t = j / 8; pts.push([(-0.026 + cut(t) + (j === 8 ? 0.02 : 0)) * u, (0.14 + 0.9 * t) * u]); }
  const off = Matrix.RotationY(-0.42);
  w.put(b.rightHand, w.pewter, plate(pts, 0.024 * u, 0.008 * u), held(0, 0, 90 * DEG).multiply(off));
  w.put(b.rightHand, w.brass, turn(new Profile([[0.115, 0.06], [0.122, 0.072], [0.135, 0.072], [0.142, 0.06]], u), 16, 1), held(0, 0).multiply(off));
  const grip = new Profile([[-0.2, 0.02], [-0.19, 0.03], [0.115, 0.026]], u);
  w.put(b.rightHand, w.ink, turn(grip, 10, 2), held(0, 0).multiply(off));
  for (let j = 0; j < 4; j++) w.put(b.rightHand, w.ivory, coat(grip, (a) => (-0.16 + j * 0.055 + 0.012 * Math.sin(a)) * u, (a) => (-0.145 + j * 0.055 + 0.012 * Math.sin(a)) * u, 0.004 * u, 10, 1), held(0, 0).multiply(off));
  w.finish();
}

// ---- the guardian: a nesting doll with a fan of shields --------------------------------------------------------------

function guardian(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const drop = m.hipY - 0.12 * u;
  // bell skirt over the legs
  const skirt = new Profile([[-drop, 0.28 * u], [-drop + 0.02 * u, 0.335 * u], [-drop + 0.09 * u, 0.35 * u], [-drop * 0.55, 0.31 * u], [-drop * 0.25, 0.235 * u], [0, 0.17 * u], [0.06 * u, 0.14 * u]]);
  w.put(b.hip, w.ivory, turn(skirt, 28, 3));
  w.put(b.hip, w.team, coat(skirt, k(-drop + 0.05 * u), (a) => -drop + (0.22 + 0.03 * Math.cos(a * 8)) * u, 0.01 * u, 40, 2));
  w.put(b.hip, w.brass, coat(skirt, k(-drop + 0.012 * u), k(-drop + 0.05 * u), 0.016 * u, 28, 2));
  const body = new Profile([[-0.06, 0.13], [0.0, 0.17], [0.1, 0.175], [0.25, 0.165], [0.36, 0.175], [0.43, 0.12], [0.47, 0.07], [0.52, 0.06]], u);
  w.put(b.torso, w.oak, turn(body, 22, 3));
  w.put(b.torso, w.ivory, coat(body, (a) => (0.335 - 0.035 * Math.cos(a) + 0.012 * Math.cos(a * 8)) * u, k(0.45 * u), 0.009 * u, 32, 4));
  for (const y of [0.16, 0.235]) w.ball(b.torso, w.brass, 0.022 * u, 0, y * u, body.r(y * u), 8);
  w.put(b.torso, w.leather, coat(body, k(-0.01 * u), k(0.04 * u), 0.012 * u, 22, 2));
  // the pocket and the little one in it
  const pz = 0.235 * u, py = -0.15 * u, big = Matrix.Scaling(1.45, 1.45, 1.45);
  w.put(b.hip, w.oak, turn(new Profile([[-0.14, 0], [-0.1, 0.07], [0, 0.105], [0.02, 0.108], [0.03, 0.095]], u), 16, 2), big.multiply(at(0, py, pz)));
  const doll = new Profile([[-0.06, 0.05], [0.02, 0.07], [0.06, 0.055], [0.075, 0.05], [0.12, 0.066], [0.17, 0.05], [0.195, 0]], u);
  w.put(b.hip, w.maple, turn(doll, 16, 2), big.multiply(at(0, py, pz)));
  w.put(b.hip, w.team, coat(doll, (a) => (0.125 - 0.06 * Math.max(0, -Math.cos(a))) * u, k(0.192 * u), 0.006 * u, 18, 4), big.multiply(at(0, py, pz)));
  for (const x of [-1, 1]) w.put(b.hip, w.ink, stroke(doll, [[x * 0.016 * u, 0.1 * u], [x * 0.027 * u, 0.106 * u], [x * 0.038 * u, 0.1 * u]], leaf(0.01 * u), 0.005 * u, 0.066 * u, 6), big.multiply(at(0, py, pz)));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.06 * u);
    const fa = w.limb(s.el, m.foreArm, 0.045 * u, 0.04 * u, w.maple, w.walnut, 0.048 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.4), 0.014 * u, 14, 3));
    w.fist(s.ha, 0.056 * u, s.sx, w.maple);
    // the skirt hides everything above the shin
    w.limb(s.kn, m.shin - 0.04 * u, 0.052 * u, 0.045 * u, w.maple, w.walnut, 0.052 * u);
    w.clog(s.kn, 0.075 * u, 0.12 * u, 0.09 * u, w.oak, w.walnut);
  }
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [0, 0.06 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));

  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.05], [0.02, 0.11], [0.1, 0.165], [0.18, 0.172], [0.28, 0.14], [0.37, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.172 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // hair with a centre parting, then the scarf
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.16 + 0.11 * Math.pow(Math.cos(a), 3) : -0.02) * hu, k(0.35 * hu), e * 0.8, 36, 5));
  w.put(b.neck, w.team, coat(head, (a) => (Math.cos(a) > 0.45 ? 0.2 + 0.1 * Math.cos(a) : -0.025) * hu, k(0.365 * hu), e * 2.6, 36, 6));
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.026, 0.14], [x * 0.056, 0.122], [x * 0.092, 0.142]]), leaf(0.018 * hu), e, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.092 * hu, 0.092 * hu, 0.03 * hu, 0.026 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, stroke(head, F([[-0.03, 0.064], [0, 0.054], [0.03, 0.064]]), leaf(0.018 * hu), e, rx, 8));
  w.ball(b.neck, w.brass, 0.03 * hu, 0, 0.385 * hu, 0, 10);

  // the back half of the next doll up, standing open behind her
  const shell = new Profile([[-0.16, 0.26], [-0.1, 0.33], [0.08, 0.41], [0.28, 0.42], [0.42, 0.37], [0.5, 0.345], [0.6, 0.36], [0.74, 0.37], [0.89, 0.31], [1.02, 0]], u);
  const a0 = 92 * DEG, a1 = 268 * DEG, seg = 18, sz = -0.02 * u;
  const ys = thin(shell.rows(3).map((y): Pt => [y, shell.r(y)]));
  const wall = (inset: number) => ys.map(([y, r]) => Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg, q = Math.max(0, r - inset); return new Vector3(Math.sin(a) * q, y, Math.cos(a) * q + sz); }));
  w.put(b.torso, w.team, facing(grid(wall(0), false), (x, _y, z) => [x, 0, z - sz]));
  w.put(b.torso, w.ivory, facing(grid(wall(0.022 * u), false), (x, _y, z) => [-x, 0, sz - z]));
  const rim = [...ys.map(([y, r]) => new Vector3(Math.sin(a0) * (r - 0.011 * u), y, sz)), ...[...ys].reverse().slice(1).map(([y, r]) => new Vector3(-Math.sin(a0) * (r - 0.011 * u), y, sz))];
  w.put(b.torso, w.oak, tube(rim, k(0.022 * u), 8));
  w.put(b.torso, w.oak, tube(Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg; return new Vector3(Math.sin(a) * 0.25 * u, -0.16 * u, Math.cos(a) * 0.25 * u + sz); }), k(0.022 * u), 8));
  w.ball(b.torso, w.brass, 0.04 * u, 0, 1.04 * u, sz, 10);
  w.put(b.torso, w.walnut, tube(line(new Vector3(0, 0.2 * u, sz - 0.4 * u), new Vector3(0, 0.2 * u, 0)), k(0.03 * u), 8));
  // the shell's back is the bigger doll seen from behind: painted hair, a long plait, a bow
  const rxS = 0.4 * u, cx = Math.PI * rxS;
  const hair = Array.from({ length: 7 }, (_, q) => Array.from({ length: 17 }, (_, j) => {
    const t = j / 16 - 0.5, lo = 0.6 + 0.07 * Math.abs(Math.sin(t * Math.PI * 4)) + 0.25 * t * t * 4, yy = (lo + (0.995 - lo) * (q / 6) ** 0.8) * u;
    return onSurface(shell, cx + t * 1.9 * rxS, yy, 0.012 * u, rxS);
  }));
  w.put(b.torso, w.walnut, facing(grid(hair, false), (x, _y, z) => [x, 0, z]), at(0, 0, sz));
  w.put(b.torso, w.ivory, stroke(shell, [[cx, 0.98 * u], [cx, 0.86 * u], [cx, 0.72 * u]], k(0.016 * u), 0.02 * u, rxS, 6), at(0, 0, sz));
  for (let j = 0; j < 9; j++) {
    const yy = (0.64 - j * 0.075) * u, rr = 0.068 * u * (1 - j * 0.035);
    w.ball(b.torso, j % 3 === 2 ? w.brass : w.walnut, rr, (j % 2 ? 1 : -1) * 0.018 * u, yy, sz - shell.r(yy) - rr * 0.55, 8);
  }
  const bowY = -0.04 * u, bowZ = sz - shell.r(bowY) - 0.07 * u;
  const lobe: Pt[] = [[0, 0], [0.14, 0.1], [0.21, 0.06], [0.21, -0.06], [0.14, -0.1]].map(([x, y]): Pt => [x * u, y * u]);
  for (const sx of [-1, 1]) w.put(b.torso, w.team, plate(lobe, 0.04 * u, 0.014 * u), at(0, bowY, bowZ, 0, sx > 0 ? 0 : Math.PI, sx * 0.15));
  w.ball(b.torso, w.team, 0.045 * u, 0, bowY, bowZ, 10);
  for (const sx of [-1, 1]) w.put(b.torso, w.team, tube([new Vector3(0, bowY, bowZ), new Vector3(sx * 0.05 * u, bowY - 0.1 * u, bowZ - 0.01 * u), new Vector3(sx * 0.08 * u, bowY - 0.2 * u, bowZ + 0.01 * u)], (t) => (0.03 - t * 0.012) * u, 6, 8));
  // a shield in each hand
  const shield: Pt[] = [[0, -0.27], [0.08, -0.22], [0.145, -0.1], [0.165, 0.04], [0.165, 0.2], [0.08, 0.225], [0, 0.235], [-0.08, 0.225], [-0.165, 0.2], [-0.165, 0.04], [-0.145, -0.1], [-0.08, -0.22]].map(([x, y]): Pt => [x * u * 0.85, y * u * 0.85]);
  for (const s of sides(ctx)) {
    const M = Matrix.RotationX(Math.PI / 2 + 0.2).multiply(Matrix.Translation(s.sx * 0.03 * u, -m.foreArm - 0.06 * u, 0));
    w.put(s.el, w.ivory, plate(shield, 0.05 * u, 0.018 * u), M);
    for (const z of [1, -1]) w.put(s.el, w.team, plate(shield.map(([x, y]): Pt => [x * 0.78, y * 0.8]), 0.02 * u, 0.008 * u), at(0, 0, z * 0.024 * u).multiply(M));
    w.put(s.el, w.brass, turn(new Profile([[-0.06, 0], [-0.03, 0.05], [0.03, 0.05], [0.06, 0]], u), 12, 2), at(0, 0.01 * u, 0, Math.PI / 2).multiply(M));
  }
  w.finish();
}

// ---- the friar: a cowled brother who prays with his fists ---------------------------------------------------------------

/** A wall turned round only part of the way, open across the front; points lean back as they rise */
function cowl(f: Profile, open: number, inset: number, lean: (y: number) => number, seg = 18): Geo {
  const a0 = open, a1 = Math.PI * 2 - open;
  const ys = thin(f.rows(3).map((y): Pt => [y, f.r(y)]));
  const rows = ys.map(([y, r]) => Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg, q = Math.max(0, r - inset); return new Vector3(Math.sin(a) * q, y, Math.cos(a) * q - lean(y)); }));
  return facing(grid(rows, false), (x, y, z) => (inset > 0 ? [-x, 0, -(z + lean(y))] : [x, 0, z + lean(y)]));
}

function friar(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  // a round habit, all enamel, with a rope girdle
  const robe = new Profile([[-0.2, 0.25], [-0.17, 0.27], [-0.05, 0.27], [0.1, 0.25], [top - 0.05 * u, m.shoulderX + 0.02 * u], [top + 0.04 * u, m.shoulderX * 0.7], [m.torso, 0.1 * u]]);
  w.put(b.torso, w.team, turn(robe, 26, 3));
  w.put(b.torso, w.ivory, coat(robe, k(-0.2 * u), k(-0.175 * u), 0.008 * u, 26, 1));
  w.put(b.torso, w.ivory, coat(robe, (a) => (0.02 + 0.015 * Math.cos(a)) * u, (a) => (0.055 + 0.015 * Math.cos(a)) * u, 0.016 * u, 24, 1));
  const kz = robe.r(0.05 * u) + 0.02 * u;
  w.ball(b.torso, w.ivory, 0.035 * u, -0.07 * u, 0.05 * u, kz, 8);
  for (const dx of [-0.08, -0.04]) w.put(b.torso, w.ivory, tube([new Vector3(-0.07 * u, 0.04 * u, kz), new Vector3((dx - 0.02) * u, -0.08 * u, kz + 0.03 * u), new Vector3(dx * u, -0.2 * u, kz + 0.06 * u)], (t) => (0.017 - t * 0.005) * u, 6, 8));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.1, 0], [-0.06, 0.12], [0.02, 0.14], [0.05, 0.12]], u), 16, 2));
  // big prayer beads hung round the neck, down to a brass sun on the chest
  const n = 15;
  for (let j = 0; j < n; j++) {
    const a = ((j + 0.5) / n) * Math.PI * 2, c = Math.cos(a), yy = top + 0.03 * u - 0.2 * u * Math.max(0, c) ** 1.5, rr = robe.r(yy) + 0.035 * u;
    w.ball(b.torso, w.walnut, 0.042 * u, Math.sin(a) * rr, yy, Math.cos(a) * rr, 8);
  }
  const sy = top - 0.24 * u, sz = robe.r(sy) + 0.045 * u;
  const sun: Pt[] = Array.from({ length: 24 }, (_, j): Pt => { const a = (j / 24) * Math.PI * 2, rr = (j % 2 ? 0.085 : 0.14) * u; return [Math.cos(a) * rr, Math.sin(a) * rr]; });
  w.put(b.torso, w.brass, plate(sun, 0.03 * u, 0.01 * u), at(0, sy, sz, -0.15));
  w.put(b.torso, w.ivory, plate(Array.from({ length: 16 }, (_, j): Pt => { const a = (j / 16) * Math.PI * 2; return [Math.cos(a) * 0.06 * u, Math.sin(a) * 0.06 * u]; }), 0.03 * u, 0.012 * u), at(0, sy, sz + 0.012 * u, -0.15));
  // a brass sun on the back as well
  const by = top - 0.12 * u, bz = -robe.r(by) - 0.02 * u;
  w.put(b.torso, w.brass, plate(sun.map(([x, y]): Pt => [x * 1.3, y * 1.3]), 0.03 * u, 0.01 * u), at(0, by, bz, 0.12));
  // the cowl, bunched on the back
  w.put(b.torso, w.team, ballGeo(0.14 * u, 12), at(0, m.torso - 0.02 * u, -0.12 * u, 0, 0, 0, 1.3, 0.75, 0.8));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.06 * u, 0.05 * u, w.maple, w.walnut, 0.068 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.16, 0.085], [-0.1, 0.1], [0.0, 0.1], [0.05, 0.07], [0.08, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.2));
    w.limb(s.el, m.foreArm, 0.052 * u, 0.044 * u, w.maple, w.walnut, 0.056 * u);
    w.limb(s.hp, m.thigh, 0.07 * u, 0.06 * u, w.oak, w.walnut, 0.075 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.06 * u, 0.052 * u, w.maple, w.walnut, 0.062 * u);
    w.clog(s.kn, 0.08 * u, 0.13 * u, 0.09 * u, w.leather, w.walnut);
    // the fists: two great padded gloves, brass knuckles, a brass sun on each back
    const mitt = new Profile([[-0.11, 0], [-0.08, 0.085], [0, 0.11], [0.07, 0.095], [0.1, 0.07], [0.13, 0.055], [0.16, 0.06]], u * 1.6);
    w.put(s.ha, w.leather, turn(mitt, 16, 2), at(0, 0.04 * u, 0));
    w.put(s.ha, w.brass, coat(mitt, k(-0.06 * u), k(0.0), 0.016 * u, 16, 2), at(0, 0.04 * u, 0));
    w.put(s.ha, w.team, turn(new Profile([[0.09, 0.1], [0.14, 0.155], [0.26, 0.18], [0.28, 0.15]], u), 16, 2), at(0, 0.04 * u, 0));
    w.put(s.ha, w.ivory, coat(new Profile([[0.09, 0.1], [0.14, 0.155], [0.26, 0.18], [0.28, 0.15]], u), k(0.235 * u), k(0.265 * u), 0.008 * u, 16, 1), at(0, 0.04 * u, 0));
    for (let j = 0; j < 4; j++) w.ball(s.ha, w.brass, 0.032 * u, (-0.09 + j * 0.06) * u, -0.05 * u, 0.16 * u, 8);
    w.put(s.ha, w.brass, plate(Array.from({ length: 16 }, (_, j): Pt => { const a = (j / 16) * Math.PI * 2, rr = (j % 2 ? 0.04 : 0.07) * u; return [Math.cos(a) * rr, Math.sin(a) * rr]; }), 0.02 * u, 0.006 * u), at(0, 0.02 * u, 0, 0, 0, Math.PI / 2).multiply(Matrix.Translation(-s.sx * 0.17 * u, 0.02 * u, 0)));
  }

  // head: a fierce shaven brother under an enamel cowl, shouting a hymn
  const hu = u * 1.2;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.165], [0.15, 0.18], [0.24, 0.155], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.16], [x * 0.06, 0.175], [x * 0.1, 0.2]]), leaf(0.03 * hu), e, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.135], [x * 0.058, 0.142], [x * 0.085, 0.138]]), leaf(0.016 * hu), e, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.095 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, blob(head, 0, 0.06 * hu, 0.05 * hu, 0.035 * hu, e, rx, 0.05, 2));
  w.put(b.neck, w.ivory, blob(head, 0, 0.075 * hu, 0.04 * hu, 0.01 * hu, e * 1.5, rx));
  const hood = new Profile([[-0.04, 0.17], [0.05, 0.215], [0.17, 0.225], [0.28, 0.2], [0.38, 0.13], [0.46, 0.05], [0.5, 0]], hu);
  const lean = (y: number) => Math.max(0, y - 0.25 * hu) * 0.9;
  w.put(b.neck, w.team, cowl(hood, 62 * DEG, 0, lean));
  w.put(b.neck, w.walnut, cowl(hood, 62 * DEG, 0.02 * hu, lean));
  const edge = thin(hood.rows(3).map((y): Pt => [y, hood.r(y)]));
  const rimPts = [...edge.map(([y, r]) => new Vector3(Math.sin(62 * DEG) * (r - 0.01 * hu), y, Math.cos(62 * DEG) * (r - 0.01 * hu) - lean(y))), ...[...edge].reverse().slice(1).map(([y, r]) => new Vector3(-Math.sin(62 * DEG) * (r - 0.01 * hu), y, Math.cos(62 * DEG) * (r - 0.01 * hu) - lean(y)))];
  w.put(b.neck, w.ivory, tube(rimPts, k(0.024 * hu), 8));
  w.finish();
}

// ---- the blade girl: a steel pinwheel she throws, spares on her back ---------------------------------------------------------------

/** The outline of a throwing blade: n hooked teeth swept round a solid middle, seen face on */
function pinwheel(R: number, n: number, per = 7): Pt[] {
  const out: Pt[] = [];
  // each tooth climbs slowly from the root to a hooked point, then drops straight back to the next root
  for (let j = 0; j < n; j++) for (let q = 0; q < per; q++) {
    const f = 0.8 * q / (per - 1), t = Math.pow(f / 0.8, 1.6);
    const rr = R * (0.5 + 0.5 * t), a = ((j + f) / n) * Math.PI * 2 + 0.35 * t;
    out.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return out;
}

function yoyoGirl(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  // an enamel bodice over a wide turned skirt, petticoat showing
  w.put(b.torso, w.team, turn(new Profile([[-0.08, 0.13], [0.0, 0.14], [0.15, 0.125], [0.3, 0.15], [0.4, 0.11], [0.46, 0.07]], u), 22, 3));
  w.put(b.torso, w.ivory, turn(new Profile([[0.33, 0.13], [0.36, 0.2], [0.38, 0.21], [0.4, 0.17], [0.42, 0.1]], u), 22, 1));
  for (const y of [0.08, 0.17, 0.26]) w.ball(b.torso, w.brass, 0.018 * u, 0, y * u, new Profile([[-0.08, 0.13], [0.0, 0.14], [0.15, 0.125], [0.3, 0.15]], u).r(y * u) + 0.01 * u, 6);
  const skirt = new Profile([[-0.42, 0.34], [-0.4, 0.37], [-0.36, 0.36], [-0.22, 0.27], [-0.1, 0.18], [0.0, 0.14], [0.04, 0.12]], u);
  w.put(b.hip, w.team, turn(skirt, 28, 3));
  w.put(b.hip, w.ivory, coat(skirt, k(-0.42 * u), (a) => (-0.37 + 0.02 * Math.cos(a * 9)) * u, 0.008 * u, 36, 2));
  w.put(b.hip, w.brass, coat(skirt, k(-0.32 * u), k(-0.3 * u), 0.012 * u, 28, 1));
  // a big bow on the back of the waist
  const lobe: Pt[] = [[0, 0], [0.16, 0.11], [0.24, 0.07], [0.24, -0.07], [0.16, -0.11]].map(([x, y]): Pt => [x * u, y * u]);
  const bz = -0.16 * u;
  for (const sx of [-1, 1]) w.put(b.torso, w.ivory, plate(lobe, 0.05 * u, 0.018 * u), at(0, 0.02 * u, bz, 0, sx > 0 ? 0 : Math.PI, sx * 0.2));
  w.ball(b.torso, w.ivory, 0.05 * u, 0, 0.02 * u, bz, 10);
  for (const sx of [-1, 1]) w.put(b.torso, w.ivory, tube([new Vector3(0, 0.02 * u, bz), new Vector3(sx * 0.06 * u, -0.12 * u, bz - 0.04 * u), new Vector3(sx * 0.1 * u, -0.28 * u, bz - 0.08 * u)], (t) => (0.035 - t * 0.012) * u, 6, 8));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.055 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.12, 0.075], [-0.05, 0.095], [0.02, 0.085], [0.06, 0.05], [0.08, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    w.limb(s.el, m.foreArm, 0.042 * u, 0.036 * u, w.maple, w.walnut, 0.045 * u);
    w.fist(s.ha, 0.056 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.056 * u, 0.046 * u, w.maple, w.walnut, 0.06 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.052 * u);
    for (let j = 0; j < 3; j++) w.put(s.kn, w.team, coat(sh, k(-m.shin * (0.85 - j * 0.12)), k(-m.shin * (0.8 - j * 0.12)), 0.006 * u, 12, 1));
    w.clog(s.kn, 0.065 * u, 0.12 * u, 0.075 * u, w.team, w.walnut);
  }

  // head: a big round bead with two buns and a wink
  const hu = u * 1.18;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.165], [0.15, 0.18], [0.24, 0.155], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.25 ? 0.2 + 0.06 * Math.cos(a) * Math.abs(Math.sin(a * 2)) : 0.06) * hu, k(0.33 * hu), 0.007 * hu, 36, 5));
  for (const sx of [-1, 1]) {
    w.ball(b.neck, w.walnut, 0.085 * hu, sx * 0.15 * hu, 0.3 * hu, -0.02 * hu, 12);
    w.put(b.neck, w.team, turn(new Profile([[0, 0.05], [0.02, 0.07], [0.04, 0.05]], hu), 14, 1), at(sx * 0.11 * hu, 0.27 * hu, -0.02 * hu, 0, 0, sx * 0.8));
  }
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  w.put(b.neck, w.ink, stroke(head, F([[-0.09, 0.14], [-0.06, 0.155], [-0.03, 0.14]]), leaf(0.02 * hu), e, rx, 10));
  w.put(b.neck, w.ink, stroke(head, F([[0.035, 0.145], [0.06, 0.14], [0.09, 0.145]]), leaf(0.018 * hu), e, rx, 10));
  for (const x of [-1, 1]) w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.095 * hu, 0.028 * hu, 0.022 * hu, e * 0.7, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.04, 0.07], [0.0, 0.05], [0.045, 0.072]]), leaf(0.016 * hu), e, rx, 10));

  // the throwing blade: a flat steel pinwheel of hooked teeth, all swept one way, bright honed edges round a darker
  // ground face and a small enamel hub
  const steel: Stain = { mat: ctx.mat("metal", new Color3(0.9, 0.94, 1), { metallic: 0.3, roughness: 0.16, emissive: new Color3(0.14, 0.15, 0.17) }), grain: 0 };
  const ground: Stain = { mat: ctx.mat("metal", new Color3(0.38, 0.43, 0.52), { metallic: 0.4, roughness: 0.3 }), grain: 0 };
  const R = 0.42 * u;
  const blade = (joint: TransformNode, M: Matrix, r = R, per = 7, seg = 18) => {
    w.put(joint, steel, plate(pinwheel(r, 5, per), 0.022 * r / R * u, 0.008 * u), M);
    w.put(joint, ground, plate(pinwheel(r * 0.74, 5, per).map(([x, y]): Pt => { const a = 0.06; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }), 0.034 * r / R * u, 0.008 * u), M);
    const hub = new Profile([[0.0, 0.3], [0.04, 0.32], [0.09, 0.26], [0.12, 0.12], [0.125, 0]], r);
    for (const sz of [1, -1]) w.put(joint, w.team, turn(hub, seg, 2), Matrix.RotationX(sz * Math.PI / 2).multiply(M));
    for (const sz of [1, -1]) w.put(joint, w.brass, ballGeo(0.09 * r, 6), at(0, 0, sz * 0.12 * r).multiply(M));
  };
  // right hand: one blade pinched between two teeth, tilted ready to throw
  const grip = at(0, -R * 0.45, 0.02 * u, 0.9);
  blade(b.rightHand, grip);
  // spares stacked on a peg high on her back, peeking over the off shoulder like ammunition
  const px = sides(ctx)[0].sx * 0.13 * u, py = top * 0.95;
  for (let j = 0; j < 3; j++) blade(b.torso, at(0, 0, 0, 0, 0, j * 0.4).multiply(Matrix.Translation(px, py, -0.2 * u - j * 0.04 * u)), R * 0.52, 4, 10);
  w.put(b.torso, w.walnut, tube(line(new Vector3(px, py, -0.1 * u), new Vector3(px, py, -0.32 * u)), k(0.022 * u), 8));
  w.finish();
  // hers to throw: while it is out the hand is empty, and what flies is this blade, face up (ProjectileSystem._flyAsHeld goes by the frame it is held in)
  const held = b.rightHand.getChildren().find((n) => n.metadata?.life === "gear");
  if (held) held.metadata.frame = grip;
}

// ---- the paladin: a lighthouse in boots --------------------------------------------------------------------------------

function lighthouse(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  // a striped tower: enamel and ivory bands, a painted door on the back, a gallery round the neck
  const top = m.torso;
  const tower = new Profile([[-0.17, 0.25], [-0.15, 0.265], [0, 0.255], [top * 0.5, 0.23], [top * 0.85, 0.21], [top, 0.18], [top + 0.02 * u, 0.16]], u, 1);
  w.put(b.torso, w.oak, turn(tower, 20, 3));
  const band = (y0: number, y1: number) => coat(tower, k(y0), k(y1), 0.012 * u, 22, 3);
  w.put(b.torso, w.team, band(-0.13 * u, top * 0.22));
  w.put(b.torso, w.ivory, band(top * 0.22, top * 0.48));
  w.put(b.torso, w.team, band(top * 0.48, top * 0.82));
  w.put(b.torso, w.maple, blob(tower, 0.1 * u, top * 0.6, 0.03 * u, 0.025 * u, 0.02 * u, 0.24 * u, 0.25, 6));
  const rxT = 0.25 * u, cb = Math.PI * rxT;
  const door: Pt[] = [[-0.07, -0.08], [0.07, -0.08], [0.07, 0.08], [0.05, 0.13], [0, 0.15], [-0.05, 0.13], [-0.07, 0.08]];
  w.put(b.torso, w.ink, facing(grid([0, 0.5, 1].map((q) => door.map(([x, y]) => onSurface(tower, cb + x * q * u, (top * 0.3 + y * q * u), 0.02 * u, rxT))), true), (x, _y, z) => [x, 0, z]));
  w.ball(b.torso, w.brass, 0.018 * u, 0.04 * u, top * 0.3, -tower.r(top * 0.3) - 0.025 * u, 8);
  // a breastplate bowed round the tower, ivory-edged and riveted
  const by = top * 0.56, bz = tower.r(by);
  const breast: Pt[] = [[-0.17, 0.17], [0.17, 0.17], [0.2, 0.05], [0.17, -0.1], [0.1, -0.17], [0, -0.19], [-0.1, -0.17], [-0.17, -0.1], [-0.2, 0.05]].map(([x, y]): Pt => [x * u, y * u]);
  const bow = (x: number) => -(x * x) / (2 * 0.24 * u);
  w.put(b.torso, w.ivory, plate(breast, 0.03 * u, 0.012 * u, bow), at(0, by, bz + 0.004 * u));
  w.put(b.torso, w.team, plate(breast.map(([x, y]): Pt => [x * 0.86, y * 0.86]), 0.03 * u, 0.012 * u, bow), at(0, by, bz + 0.018 * u));
  for (const [x, y] of [[-0.13, 0.12], [0.13, 0.12], [-0.12, -0.08], [0.12, -0.08]]) w.ball(b.torso, w.brass, 0.018 * u, x * u, by + y * u, bz + 0.03 * u + bow(x * u), 6);
  w.put(b.hip, w.walnut, turn(new Profile([[-0.16, 0], [-0.1, 0.16], [0, 0.2], [0.06, 0.19]], u), 18, 2));
  // gallery: floor, balusters and rail
  const gy = top - 0.01 * u, gr = 0.25 * u;
  w.put(b.torso, w.walnut, turn(new Profile([[gy - 0.02 * u, 0.15 * u], [gy, gr + 0.02 * u], [gy + 0.02 * u, gr + 0.02 * u], [gy + 0.03 * u, 0.15 * u]]), 24, 1));
  for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; w.put(b.torso, w.walnut, turn(new Profile([[0, 0.012], [0.02, 0.018], [0.05, 0.01], [0.08, 0.012]], u), 6, 1), at(Math.sin(a) * gr, gy + 0.02 * u, Math.cos(a) * gr)); }
  w.put(b.torso, w.brass, tube(Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return new Vector3(Math.sin(a) * gr, gy + 0.11 * u, Math.cos(a) * gr); }), k(0.014 * u), 6));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.075 * u], [0, 0.06 * u], [m.shoulderX * 0.7, 0.075 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, m.shoulderY - 0.05 * u, 0, 0, 0, Math.PI / 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.08 * u, 0.066 * u, w.maple, w.walnut, 0.095 * u);
    // a turned finial cap on each shoulder
    w.put(s.sh, w.team, turn(new Profile([[-0.03, 0.13], [0.0, 0.14], [0.05, 0.12], [0.09, 0.06], [0.1, 0.03], [0.12, 0.035], [0.14, 0]], u), 18, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.3));
    const fa = w.limb(s.el, m.foreArm, 0.07 * u, 0.062 * u, w.maple, w.walnut, 0.072 * u);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.72), k(-m.foreArm * 0.62), 0.01 * u, 12, 1));
    w.fist(s.ha, 0.08 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.1 * u, 0.08 * u, w.oak, w.walnut, 0.105 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.088 * u, 0.076 * u, w.maple, w.walnut, 0.09 * u);
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.85), k(-m.shin * 0.45), 0.012 * u, 14, 3));
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.11 * u, w.oak, w.walnut);
  }

  // head: a stern face under the lamp room
  const hu = u * 1.08;
  const head = new Profile([[-0.05, 0], [-0.02, 0.11], [0.06, 0.15], [0.16, 0.155], [0.22, 0.145]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.155 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.012, 0.16], [x * 0.06, 0.15], [x * 0.105, 0.162]]), leaf(0.03 * hu), e, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.032, 0.125], [x * 0.06, 0.118], [x * 0.088, 0.125]]), leaf(0.014 * hu), e, rx, 8));
  }
  w.put(b.neck, w.ink, blob(head, 0, 0.035 * hu, 0.09 * hu, 0.05 * hu, e, rx, 0.08, 2));
  w.put(b.neck, w.rouge, stroke(head, F([[-0.03, 0.06], [0, 0.064], [0.03, 0.06]]), leaf(0.012 * hu), e * 1.6, rx, 6));
  // the lamp room: glass band, brass mullions, enamel dome, ball and vane
  const lamp = new Profile([[0.2, 0.15], [0.205, 0.17], [0.22, 0.17], [0.23, 0.155], [0.33, 0.155], [0.34, 0.175], [0.355, 0.18], [0.37, 0.165], [0.43, 0.13], [0.48, 0.07], [0.5, 0.04], [0.52, 0]], hu);
  w.put(b.neck, w.walnut, turn(lamp, 24, 2));
  w.put(b.neck, w.flame, coat(lamp, k(0.232 * hu), k(0.33 * hu), 0.002 * hu, 24, 2));
  for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2 + Math.PI / 6; w.put(b.neck, w.brass, tube(line(new Vector3(Math.sin(a) * 0.16 * hu, 0.23 * hu, Math.cos(a) * 0.16 * hu), new Vector3(Math.sin(a) * 0.16 * hu, 0.335 * hu, Math.cos(a) * 0.16 * hu)), k(0.008 * hu), 4)); }
  w.put(b.neck, w.team, coat(lamp, k(0.37 * hu), k(0.49 * hu), 0.008 * hu, 20, 2));
  w.ball(b.neck, w.brass, 0.04 * hu, 0, 0.55 * hu, 0, 10);
  w.put(b.neck, w.brass, plate([[0, 0], [0.12, 0.02], [0.14, 0.05], [0.12, 0.07], [0.0, 0.045]].map(([x, y]): Pt => [x * hu, y * hu]), 0.01 * hu, 0.003 * hu), at(0, 0.57 * hu, 0, 0, Math.PI / 2));

  // right hand: a capstan hammer, its spokes sticking out like a wheel
  const haft = new Profile([[-0.2, 0], [-0.18, 0.045], [-0.15, 0.05], [-0.12, 0.034], [0.75, 0.036], [0.85, 0.042], [0.93, 0.036], [0.95, 0]], u);
  w.put(b.rightHand, w.maple, turn(haft, 12, 2), held(0, 0).multiply(Matrix.RotationX(0.75)).multiply(Matrix.RotationY(-0.75)));
  w.put(b.rightHand, w.leather, coat(haft, k(-0.1 * u), k(0.12 * u), 0.008 * u, 10, 3), held(0, 0).multiply(Matrix.RotationX(0.75)).multiply(Matrix.RotationY(-0.75)));
  const drum = new Profile([[-0.22, 0.13], [-0.2, 0.15], [-0.12, 0.12], [-0.08, 0.13], [0.08, 0.13], [0.12, 0.12], [0.2, 0.15], [0.22, 0.13]], u);
  const swing = Matrix.RotationX(0.75).multiply(Matrix.RotationY(-0.3));
  const drumM = at(0, 0.86 * u, 0, Math.PI / 2).multiply(Matrix.Scaling(0.85, 0.85, 0.85)).multiply(held(0, 0)).multiply(swing);
  w.put(b.rightHand, w.oak, turn(drum, 14, 2), drumM);
  w.put(b.rightHand, w.team, coat(drum, k(-0.08 * u), k(0.08 * u), 0.008 * u, 14, 2), drumM);
  for (const y of [-0.21, 0.21]) w.put(b.rightHand, w.brass, turn(new Profile([[0, 0.12], [0.012, 0.13], [0.024, 0.11]], u), 18, 1), at(0, y * u - (y < 0 ? 0.024 * u : 0), 0).multiply(drumM));
  const spoke = new Profile([[0.12, 0.024], [0.22, 0.02], [0.24, 0.032], [0.27, 0.032], [0.29, 0]], u);
  for (let j = 0; j < 4; j++) w.put(b.rightHand, w.walnut, turn(spoke, 8, 1), at(0, 0, 0, 0, 0, Math.PI / 4 + (j * Math.PI) / 2).multiply(drumM));

  // left arm: a heater shield with a lamp for a boss, a little life-ring round it
  const lsx = sides(ctx)[0].sx;
  const M = (z: number) => at(0, 0, z * u).multiply(Matrix.RotationX(Math.PI / 2 + 0.2)).multiply(Matrix.RotationY(lsx * 0.25)).multiply(Matrix.Translation(lsx * 0.1 * u, -m.foreArm - 0.16 * u, 0.04 * u));
  const heater: Pt[] = [[0, -0.4], [0.14, -0.3], [0.25, -0.12], [0.29, 0.1], [0.29, 0.3], [0.15, 0.33], [0, 0.34], [-0.15, 0.33], [-0.29, 0.3], [-0.29, 0.1], [-0.25, -0.12], [-0.14, -0.3]].map(([x, y]): Pt => [x * u, y * u]);
  const hb = (x: number) => -(x * x) / (1.2 * u);
  w.put(b.leftElbow, w.ivory, plate(heater, 0.05 * u, 0.018 * u, hb), M(0));
  for (const z of [0.016, -0.016]) w.put(b.leftElbow, w.team, plate(heater.map(([x, y]): Pt => [x * 0.84, y * 0.86 - 0.01 * u]), 0.03 * u, 0.012 * u, hb), M(z));
  w.put(b.leftElbow, w.leather, plate(roundRect(0.36 * u, 0.05 * u, 0.02 * u, 1), 0.03 * u, 0.008 * u), M(-0.04));
  const ring = Array.from({ length: 17 }, (_, q) => { const a = (q / 16) * Math.PI * 2; return new Vector3(Math.cos(a) * 0.11 * u, 0.04 * u + Math.sin(a) * 0.11 * u, 0); });
  w.put(b.leftElbow, w.ivory, tube(ring, k(0.032 * u), 8), M(0.04));
  w.put(b.leftElbow, w.flame, ballGeo(0.07 * u, 12), at(0, 0.04 * u, 0.03 * u).multiply(M(0.03)));
  w.put(b.leftElbow, w.brass, turn(new Profile([[0, 0.09], [0.015, 0.08], [0.03, 0.03], [0.035, 0]], u), 12, 1), at(0, 0.04 * u, 0.0, Math.PI / 2).multiply(M(0.06)));
  w.finish();
}

const style: ArtStyle = {
  name: "Turned wood",
  units: {
    ...goodUnits,
    ...fileUnits,
    "medieval.knight": { build: heavy },
    "medieval.squire": { build: junior },
    "dynasty.samurai": { build: duelist },
    "good.celestial_aegis": { proportions: { legLength: 0.9 }, build: guardian },
    "good.devout_gauntlet": { proportions: { scale: 1.1, legLength: 0.72, bulk: 1.25 }, build: friar },
    "good.radiant_glaive": { proportions: { bulk: 1.15 }, build: yoyoGirl },
    "good.righteous_paladin": { build: lighthouse },
  },
};
export default style;
