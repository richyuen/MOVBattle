import { Color3, Matrix, Mesh, Vector3, VertexData, type Material, type TransformNode } from "@babylonjs/core";
import type { ArtStyle, DesignContext } from "../kit";
import { type Pt, type Geo, DEG, Profile, grid, facing, grained, ring, thin, turn, coat, ballGeo, tube, line, plate, spline, onSurface, stroke, blob, at, held, type Stain, type Bucket, Workshop, k, leaf, tail, roundRect, archDoor, sides } from "../wood/shop";
import goodUnits from "../wood/good";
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
  w.put(b.torso, w.maple, blob(cask, -0.82 * u, 0.2 * u, 0.06 * u, 0.04 * u, 0.018 * u, 0.31 * u, 0.2, 3));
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
  const haft = new Profile([[-0.2, 0], [-0.185, 0.04], [-0.15, 0.045], [-0.12, 0.03], [0.1, 0.032], [0.2, 0.04], [0.45, 0.03], [0.6, 0.036], [0.86, 0.036], [0.885, 0.02]], u);
  w.put(b.rightHand, w.maple, turn(haft, 12, 2), held(0, 0));
  w.put(b.rightHand, w.leather, coat(haft, k(-0.1 * u), k(0.12 * u), 0.008 * u, 10, 3), held(0, 0));
  const drum = new Profile([[-0.25, 0.115], [-0.235, 0.13], [-0.14, 0.142], [0, 0.15], [0.14, 0.142], [0.235, 0.13], [0.25, 0.115]], u);
  const drumM = at(0, 0.7 * u, 0, Math.PI / 2).multiply(held(0, 0));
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
  const reelM = at(0, 0.23 * u, -0.215 * u, 0, 0, Math.PI / 2);
  w.put(b.torso, w.oak, turn(reel, 16, 1), reelM);
  w.put(b.torso, w.team, turn(new Profile(Array.from({ length: 13 }, (_, j): Pt => [-0.102 + j * 0.017, 0.074 + (j % 2) * 0.008]), u), 16, 1), reelM);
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
  const cup = new Profile([[0, 0.2], [0.015, 0.212], [0.05, 0.208], [0.11, 0.18], [0.16, 0.11], [0.18, 0.05], [0.21, 0.038], [0.24, 0.05], [0.262, 0.1], [0.275, 0.125], [0.29, 0.122]], hu);
  const cupM = at(-0.012 * hu, 0.205 * hu, -0.012 * hu, -0.16, 0, 0.2);
  w.put(b.neck, w.oak, turn(cup, 24, 2), cupM);
  w.put(b.neck, w.team, coat(cup, k(0.055 * hu), k(0.115 * hu), 0.009 * hu, 24, 4), cupM);
  w.put(b.neck, w.ivory, turn(new Profile([[0.278, 0.128], [0.29, 0.134], [0.302, 0.128]], hu), 20, 2), cupM);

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
  // the pull cord of the spinning top
  w.put(b.hip, w.ivory, tube([[-0.02, 0.02, -0.16], [-0.04, -0.08, -0.22], [0.03, -0.18, -0.2], [-0.03, -0.28, -0.23], [0, -0.34, -0.22]].map(([x, yy, z]) => new Vector3(x * u, yy * u, z * u)), k(0.013 * u), 6, 14));
  w.put(b.hip, w.brass, tube(Array.from({ length: 13 }, (_, j) => new Vector3(Math.sin((j * Math.PI) / 6) * 0.045 * u, (-0.385 + Math.cos((j * Math.PI) / 6) * 0.045) * u, -0.22 * u)), k(0.013 * u), 6));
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
  w.put(b.neck, w.ink, turn(new Profile([[-0.42, 0], [-0.3, 0.036], [-0.14, 0.05], [-0.05, 0.03], [-0.03, 0.04], [0, 0.03], [0.03, 0]], hu), 12, 3), at(0, 0.18 * hu, -0.15 * hu, 0.22));
  // spinning top for a hat
  const top = new Profile([[0, 0.3], [0.006, 0.325], [0.024, 0.325], [0.06, 0.27], [0.1, 0.205], [0.14, 0.14], [0.18, 0.08], [0.2, 0.046], [0.225, 0.034], [0.27, 0.03], [0.285, 0.036], [0.3, 0]], hu);
  const topM = at(0, 0.265 * hu, -0.05 * hu, -0.3);
  w.put(b.neck, w.oak, turn(top, 26, 2), topM);
  w.put(b.neck, w.team, coat(top, k(0.026 * hu), k(0.1 * hu), 0.01 * hu, 26, 3), topM);
  w.put(b.neck, w.ivory, coat(top, k(0.12 * hu), k(0.14 * hu), 0.008 * hu, 22, 2), topM);
  w.put(b.neck, w.ivory, turn(new Profile([[-0.004, 0.27], [0.01, 0.29]], hu), 24, 1), topM);
  w.put(b.neck, w.brass, coat(top, k(0.225 * hu), k(0.295 * hu), 0.004 * hu, 12, 4), topM);

  // right hand: one long curved slat
  const cut = (t: number): number => 0.09 * t * t;
  const pts: Pt[] = [];
  for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push([(0.026 + cut(t)) * u, (0.14 + 0.92 * t) * u]); }
  for (let j = 8; j >= 0; j--) { const t = j / 8; pts.push([(-0.026 + cut(t) + (j === 8 ? 0.02 : 0)) * u, (0.14 + 0.9 * t) * u]); }
  w.put(b.rightHand, w.pewter, plate(pts, 0.024 * u, 0.008 * u), held(0, 0, 90 * DEG));
  w.put(b.rightHand, w.brass, turn(new Profile([[0.115, 0.06], [0.122, 0.072], [0.135, 0.072], [0.142, 0.06]], u), 16, 1), held(0, 0));
  const grip = new Profile([[-0.2, 0.02], [-0.19, 0.03], [0.115, 0.026]], u);
  w.put(b.rightHand, w.ink, turn(grip, 10, 2), held(0, 0));
  for (let j = 0; j < 4; j++) w.put(b.rightHand, w.ivory, coat(grip, (a) => (-0.16 + j * 0.055 + 0.012 * Math.sin(a)) * u, (a) => (-0.145 + j * 0.055 + 0.012 * Math.sin(a)) * u, 0.004 * u, 10, 1), held(0, 0));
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
  // a big painted shield on its back
  const back: Pt[] = [[0, -0.2], [0.12, -0.1], [0.17, 0.04], [0.17, 0.2], [0, 0.22], [-0.17, 0.2], [-0.17, 0.04], [-0.12, -0.1]];
  const crest = (f: number, off: number) => facing(grid([0, 0.35, 0.7, 1].map((q) => back.flatMap((p, j): Vector3[] => { const n = back[(j + 1) % 8]; return [0, 0.5].map((t) => onSurface(shell, (Math.PI * 0.4 + (p[0] + (n[0] - p[0]) * t) * q * f) * u, (0.2 + (p[1] + (n[1] - p[1]) * t) * q * f) * u, off, 0.4 * u)); }), ), true), (x, _y, z) => [x, 0, z]);
  w.put(b.torso, w.ivory, crest(1, 0.012 * u), at(0, 0, sz));
  w.put(b.torso, w.team, crest(0.74, 0.02 * u), at(0, 0, sz));
  w.ball(b.torso, w.brass, 0.045 * u, 0, 0.2 * u, sz - 0.42 * u, 10);
  // her two shutters, hung like shields on the shell's edge
  const shield: Pt[] = [[0, -0.27], [0.08, -0.22], [0.145, -0.1], [0.165, 0.04], [0.165, 0.2], [0.08, 0.225], [0, 0.235], [-0.08, 0.225], [-0.165, 0.2], [-0.165, 0.04], [-0.145, -0.1], [-0.08, -0.22]].map(([x, y]): Pt => [x * u, y * u]);
  for (const sx of [-1, 1]) {
    const M = Matrix.Translation(sx * 0.17 * u, 0, 0).multiply(Matrix.RotationY(sx * 0.35)).multiply(Matrix.Translation(sx * 0.41 * u, 0.24 * u, sz));
    w.put(b.torso, w.ivory, plate(shield, 0.05 * u, 0.018 * u), M);
    for (const z of [1, -1]) w.put(b.torso, w.team, plate(shield.map(([x, y]): Pt => [x * 0.78, y * 0.8]), 0.02 * u, 0.008 * u), at(0, 0, z * 0.024 * u).multiply(M));
    w.put(b.torso, w.brass, turn(new Profile([[-0.06, 0], [-0.03, 0.05], [0.03, 0.05], [0.06, 0]], u), 12, 2), at(0, 0.01 * u, 0, Math.PI / 2).multiply(M));
    for (const y of [0.13, 0.3]) w.put(b.torso, w.brass, tube(line(new Vector3(sx * 0.415 * u, (y - 0.035) * u, sz), new Vector3(sx * 0.415 * u, (y + 0.035) * u, sz)), k(0.034 * u), 10));
  }
  w.finish();
}

const style: ArtStyle = {
  name: "Turned wood",
  units: {
    ...goodUnits,
    "medieval.knight": { build: heavy },
    "medieval.squire": { build: junior },
    "dynasty.samurai": { build: duelist },
    "good.celestial_aegis": { proportions: { legLength: 0.9 }, build: guardian },
  },
};
export default style;
