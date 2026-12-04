import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, at, held, ballGeo, Workshop, k, sides, roundRect, archDoor } from "../shop";

// The reaper: the grandfather clock that has come for you. A towering longcase clock in team enamel walks on carved
// claw feet; its face is the clock dial, glaring with two glowing slits, both hands stood at midnight; horns of a
// broken swan-neck pediment curl over it. Through the glass door a pendulum swings with a little scythe for a bob,
// and in its long arms it carries the real one: a huge scythe whose blade is an ornate minute hand.

function reaper(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const T = b.torso, H = b.hip, N = b.neck;
  const box = (wd: number, h: number, d: number, r: number, edge: number) => plate(roundRect(wd, h, r, 3), d, edge);
  const top = m.shoulderY;
  // the cold green light of the thing inside the clock
  const ghost: Stain = { mat: ctx.mat("wood", new Color3(0.5, 1, 0.62), { roughness: 0.3, emissive: new Color3(0.35, 0.95, 0.5) }), grain: 0 };
  const gloom: Stain = { mat: ctx.mat("wood", new Color3(0.06, 0.2, 0.12), { roughness: 0.2, emissive: new Color3(0.05, 0.24, 0.12) }), grain: 0 };

  // ---- the trunk of the case: an enamel box with a walnut cornice and a glass door
  const tw = 0.46 * u, td = 0.3 * u, ty0 = -0.12 * u, ty1 = top + 0.06 * u;
  w.put(T, w.team, box(tw, ty1 - ty0, td, 0.03 * u, 0.012 * u), at(0, (ty0 + ty1) / 2, 0));
  // cornice and waist mouldings
  w.put(T, w.walnut, box(tw + 0.06 * u, 0.05 * u, td + 0.06 * u, 0.02 * u, 0.015 * u), at(0, ty1, 0));
  w.put(T, w.brass, box(tw + 0.02 * u, 0.02 * u, td + 0.02 * u, 0.008 * u, 0.006 * u), at(0, ty1 - 0.04 * u, 0));
  w.put(T, w.walnut, box(tw + 0.05 * u, 0.045 * u, td + 0.05 * u, 0.02 * u, 0.015 * u), at(0, ty0, 0));
  // the door: a maple frame, the dark glass, the pendulum behind it
  const fz = td / 2;
  const doorH = (ty1 - ty0) * 0.78, doorY = (ty0 + ty1) / 2 - 0.01 * u;
  w.put(T, w.maple, plate(archDoor(0.3 * u, doorH, 0.06 * u), 0.03 * u, 0.01 * u), at(0, doorY, fz + 0.005 * u));
  w.put(T, gloom, plate(archDoor(0.22 * u, doorH - 0.07 * u, 0.05 * u), 0.03 * u, 0.008 * u), at(0, doorY, fz + 0.012 * u));
  const pz = fz + 0.03 * u;
  const pTop = doorY + doorH / 2 - 0.04 * u, swing = 0.18;
  const pl = doorH * 0.62, bob = new Vector3(Math.sin(swing) * pl, pTop - Math.cos(swing) * pl, pz);
  w.put(T, w.brass, tube([new Vector3(0, pTop, pz), bob], k(0.008 * u), 6));
  w.ball(T, w.brass, 0.018 * u, 0, pTop, pz, 8);
  // the bob: a little scythe blade
  const mini: Pt[] = [[0, 0.02], [0.05, 0.03], [0.1, 0.01], [0.13, -0.03], [0.1, -0.005], [0.05, 0.0], [0, -0.02]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(T, w.pewter, plate(mini, 0.012 * u, 0.004 * u), at(bob.x, bob.y, pz, 0, 0, -swing));
  w.ball(T, w.brass, 0.022 * u, bob.x, bob.y, pz + 0.004 * u, 8);
  // a brass keyhole and hinges
  w.ball(T, w.brass, 0.014 * u, 0.12 * u, doorY, fz + 0.022 * u, 8);
  for (const y of [-0.3, 0.3]) w.put(T, w.brass, box(0.03 * u, 0.06 * u, 0.012 * u, 0.006 * u, 0.003 * u), at(-0.15 * u, doorY + y * doorH, fz + 0.02 * u));
  // turned columns at the front corners of the trunk
  const col = new Profile([[0, 0.022], [0.03, 0.03], [0.05, 0.02], [0.5, 0.018], [0.52, 0.026], [0.55, 0.02]], (ty1 - ty0 - 0.06 * u) / 0.55, u);
  for (const x of [-1, 1]) w.put(T, w.maple, turn(col, 10, 2), at(x * (tw / 2 - 0.005 * u), ty0 + 0.03 * u, fz - 0.005 * u));
  // the back: a big painted crescent moon and brass stars on the enamel, and the clockmaker's brass plate
  const moon: Pt[] = [];
  for (let q = 0; q <= 12; q++) { const a = (-0.62 + (1.24 * q) / 12) * Math.PI; moon.push([Math.sin(a) * 0.12 * u, Math.cos(a) * 0.12 * u]); }
  for (let q = 12; q >= 0; q--) { const a = (-0.5 + (1.0 * q) / 12) * Math.PI; moon.push([Math.sin(a) * 0.1 * u + 0.045 * u, Math.cos(a) * 0.1 * u]); }
  const bz = -td / 2 - 0.006 * u;
  w.put(T, w.ivory, plate(moon.map(([x, y]): Pt => [-x * 1.5, y * 1.5]), 0.016 * u, 0.005 * u), at(-0.03 * u, top - 0.16 * u, bz, 0, Math.PI, 0));
  for (const [x, y] of [[0.12, 0.0], [0.06, -0.2], [-0.13, -0.34], [0.1, -0.46], [-0.08, 0.06]]) w.ball(T, w.brass, 0.03 * u, x * u, top + y * u - 0.08 * u, bz, 8);
  w.put(T, w.brass, box(0.16 * u, 0.08 * u, 0.014 * u, 0.02 * u, 0.004 * u), at(0, ty0 + 0.14 * u, bz));

  // ---- the plinth, hung from the hip: a deep walnut base with a team panel
  const pw = tw + 0.06 * u, pd = td + 0.08 * u, py1 = 0.08 * u, py0 = -m.thigh - 0.02 * u;
  w.put(H, w.walnut, box(pw, py1 - py0, pd, 0.03 * u, 0.015 * u), at(0, (py0 + py1) / 2, 0));
  w.put(H, w.team, box(pw - 0.12 * u, (py1 - py0) * 0.6, 0.03 * u, 0.03 * u, 0.01 * u), at(0, (py0 + py1) / 2, pd / 2));
  w.put(H, w.team, box(pw - 0.12 * u, (py1 - py0) * 0.6, 0.03 * u, 0.03 * u, 0.01 * u), at(0, (py0 + py1) / 2, -pd / 2));
  w.put(H, w.brass, box(pw + 0.02 * u, 0.025 * u, pd + 0.02 * u, 0.01 * u, 0.006 * u), at(0, py0 + 0.02 * u, 0));
  // enamel knocked off the corners and the sides, bare timber showing
  const chip = (r: number, seed: number): Pt[] => Array.from({ length: 9 }, (_, q): Pt => { const a = (q / 9) * Math.PI * 2, f = 1 + 0.3 * Math.sin(a * 3 + seed) + 0.15 * Math.sin(a * 5 + seed * 2); return [Math.cos(a) * r * f * 1.3, Math.sin(a) * r * f]; });
  w.put(T, w.maple, plate(chip(0.035 * u, 1), 0.01 * u, 0.003 * u), at(-0.19 * u, ty0 + 0.12 * u, fz + 0.002 * u, 0, 0, 0.4));
  w.put(T, w.maple, plate(chip(0.03 * u, 4), 0.01 * u, 0.003 * u), at(tw / 2 + 0.002 * u, top - 0.2 * u, 0.04 * u, 0, Math.PI / 2, 0.3));
  w.put(T, w.maple, plate(chip(0.04 * u, 2), 0.01 * u, 0.003 * u), at(-tw / 2 - 0.002 * u, ty0 + 0.3 * u, -0.06 * u, 0, Math.PI / 2, -0.5));
  w.put(T, w.maple, plate(chip(0.035 * u, 6), 0.01 * u, 0.003 * u), at(0.14 * u, ty0 + 0.1 * u, -td / 2 - 0.002 * u, 0, 0, 0.8));
  w.put(H, w.maple, plate(chip(0.03 * u, 3), 0.01 * u, 0.003 * u), at(0.17 * u, (py0 + py1) / 2 + 0.06 * u, pd / 2 + 0.015 * u, 0, 0, 0.2));

  // ---- arms: long oak limbs, enamel bell cuffs
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.068 * u, 0.056 * u, w.oak, w.walnut, 0.075 * u);
    w.limb(s.el, m.foreArm, 0.062 * u, 0.052 * u, w.oak, w.walnut, 0.066 * u);
    const cuff = new Profile([[-m.foreArm * 0.85, 0.11 * u], [-m.foreArm * 0.8, 0.118 * u], [-m.foreArm * 0.55, 0.08 * u], [-m.foreArm * 0.3, 0.062 * u]]);
    w.put(s.el, w.team, turn(cuff, 16, 2));
    w.put(s.el, w.brass, coat(cuff, k(-m.foreArm * 0.85), k(-m.foreArm * 0.79), 0.005 * u, 16, 1));
    w.fist(s.ha, 0.075 * u, s.sx, w.maple);
    // the legs: stout cabriole legs on brass ball-and-claw feet
    leg(w, s.kn, m.shin, u);
  }

  // ---- the head: the clock's hood, its dial a face
  const R = 0.18 * u, dy = 0.2 * u, dz = 0.1 * u;
  w.put(N, w.team, box(0.46 * u, 0.44 * u, 0.26 * u, 0.04 * u, 0.012 * u), at(0, dy, -0.03 * u));
  w.put(N, w.walnut, box(0.5 * u, 0.045 * u, 0.3 * u, 0.015 * u, 0.012 * u), at(0, dy - 0.23 * u, -0.03 * u));
  w.put(N, w.walnut, box(0.52 * u, 0.05 * u, 0.31 * u, 0.015 * u, 0.012 * u), at(0, dy + 0.235 * u, -0.03 * u));
  for (const x of [-1, 1]) w.put(N, w.maple, turn(new Profile([[0, 0.024], [0.03, 0.032], [0.06, 0.02], [0.38, 0.018], [0.41, 0.03], [0.44, 0.024]], u), 10, 2), at(x * 0.235 * u, dy - 0.22 * u, 0.1 * u));
  // the dial: a brass bezel round an ivory face
  const DM = at(0, dy, dz, Math.PI / 2);
  const bezel = new Profile([[-0.01, R * 0.9], [0.0, R * 1.04], [0.02, R * 1.08], [0.035, R], [0.04, R * 0.93]], 1, 1);
  w.put(N, w.brass, turn(bezel, 28, 2), DM);
  w.put(N, w.ivory, turn(new Profile([[0, R * 0.94], [0.03, R * 0.94]]), 28, 1), DM);
  const fz2 = dz + 0.032 * u;
  const onFace = (x: number, y: number, z = 0) => at(x, dy + y, fz2 + z);
  // twelve hour marks, heavier at the quarters
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2, q = j % 3 === 0;
    w.put(N, w.ink, box((q ? 0.02 : 0.012) * u, (q ? 0.045 : 0.03) * u, 0.008 * u, 0.004 * u, 0.002 * u), onFace(Math.sin(a) * R * 0.78, Math.cos(a) * R * 0.78));
  }
  // eyes: two glowing slits slanting down to the middle; a long frown under them
  for (const x of [-1, 1]) {
    const slit: Pt[] = [[-0.035, 0.006], [0.0, 0.012], [0.035, 0.004], [0.032, -0.006], [0.0, -0.01], [-0.034, -0.004]].map(([px, py]): Pt => [px * u * 1.6, py * u * 1.8]);
    w.put(N, ghost, plate(slit, 0.012 * u, 0.004 * u), at(x * 0.07 * u, dy + 0.035 * u, fz2 + 0.004 * u, 0, 0, -x * 0.35));
  }
  // a thin mouth pulled down hard at one corner
  w.put(N, w.ink, tube([[-0.075, -0.1], [-0.035, -0.072], [0.01, -0.07], [0.05, -0.08], [0.075, -0.105]].map(([x, y]) => new Vector3(x * u, dy + y * u, fz2 + 0.002 * u)), k(0.008 * u), 6, 10));
  // both hands at midnight, a pierced spade on the longer one
  w.put(N, w.ink, box(0.016 * u, R * 0.85, 0.01 * u, 0.006 * u, 0.003 * u), onFace(0, R * 0.42, 0.008 * u));
  w.put(N, w.ink, plate([[0, 0.05], [0.025, 0.02], [0.012, -0.01], [0, 0], [-0.012, -0.01], [-0.025, 0.02]].map(([px, py]): Pt => [px * u, py * u]), 0.012 * u, 0.004 * u), onFace(0, R * 0.62, 0.01 * u));
  w.ball(N, w.brass, 0.018 * u, 0, dy, fz2 + 0.012 * u, 8);

  // the broken swan-neck pediment: two scrolls rising like horns, a flame finial between them
  const pY = dy + 0.255 * u, pZ = 0.05 * u, hk = 1.35;
  for (const x of [-1, 1]) {
    const neck = [[0.2, 0], [0.2, 0.1], [0.16, 0.2], [0.1, 0.27], [0.05, 0.26], [0.05, 0.2], [0.09, 0.19]].map(([px, py]) => new Vector3(x * px * u * hk * 0.9, pY + py * u * hk, pZ));
    w.put(N, w.walnut, tube(neck, (t) => (0.05 - 0.028 * t) * u, 8, 24));
    w.put(N, w.brass, ballGeo(0.035 * u, 10), at(x * 0.085 * u * hk * 0.9, pY + 0.19 * u * hk, pZ + 0.02 * u));
    w.put(N, w.walnut, tube([new Vector3(x * 0.2 * u * hk * 0.9, pY, pZ), new Vector3(x * 0.2 * u * hk * 0.9, pY, -0.14 * u)], k(0.05 * u), 8));
  }
  const fin = new Profile([[0, 0.04], [0.03, 0.05], [0.05, 0.035], [0.1, 0.024], [0.13, 0.035]], u);
  w.put(N, w.brass, turn(fin, 12, 2), at(0, pY - 0.01 * u, pZ - 0.04 * u));
  w.put(N, ghost, turn(new Profile([[0, 0.035], [0.05, 0.055], [0.12, 0.035], [0.22, 0]], u), 12, 2), at(0, pY + 0.12 * u, pZ - 0.04 * u));
  // finials at the back corners
  for (const x of [-1, 1]) w.ball(N, w.brass, 0.032 * u, x * 0.24 * u, pY + 0.015 * u, -0.15 * u, 8);

  // ---- the scythe: a long walnut snath with brass ferrules and a blade cut like a minute hand
  const RH = b.rightHand;
  const SM = held(0, 0, 0).multiply(Matrix.RotationX(-0.4));
  const L = 1.45 * u;
  const snath = new Profile([[-0.42 * u, 0], [-0.41 * u, 0.03 * u], [-0.38 * u, 0.034 * u], [-0.3 * u, 0.026 * u], [L - 0.05 * u, 0.028 * u], [L, 0.034 * u], [L + 0.03 * u, 0.02 * u]]);
  w.put(RH, w.walnut, turn(snath, 10, 2), SM);
  for (const y of [-0.08, 0.4, 0.9]) w.put(RH, w.brass, coat(snath, k((y - 0.02) * u), k((y + 0.02) * u), 0.008 * u, 10, 1), SM);
  // a turned side grip (the nib)
  w.put(RH, w.maple, turn(new Profile([[0, 0.022], [0.12, 0.026], [0.15, 0.034], [0.17, 0]], u), 10, 2), at(0, 0.6 * u, 0, 0, 0, -Math.PI / 2).multiply(SM));
  // the blade: a long sweeping crescent off the top of the snath
  const bl: Pt[] = [];
  const nb = 14;
  for (let q = 0; q <= nb; q++) { const t = q / nb; bl.push([t * 0.95, 0.04 - 0.28 * t * t + 0.06 * Math.sin(t * Math.PI)]); }
  for (let q = nb; q >= 0; q--) { const t = q / nb; bl.push([t * 0.95 - (q === nb ? 0.04 : 0), -0.1 + 0.07 * t - 0.26 * t * t + 0.06 * Math.sin(t * Math.PI) + (q === nb ? 0.14 : 0)]); }
  const BM = Matrix.Scaling(1.6, 1.6, 1.4).multiply(at(0, L - 0.02 * u, 0)).multiply(SM);
  w.put(RH, w.pewter, plate(bl.map(([x, y]): Pt => [x * u, y * u]), 0.025 * u, 0.01 * u), BM);
  // an enamel spine along the back of the blade, brass rivets in it
  const spine = Array.from({ length: 12 }, (_, q) => { const t = q / 11 * 0.85; return new Vector3(t * 0.95 * u, (0.04 - 0.28 * t * t + 0.06 * Math.sin(t * Math.PI) - 0.018) * u, 0); });
  w.put(RH, w.team, tube(spine, (t) => (0.03 - 0.018 * t) * u, 6), BM);
  for (const t of [0.12, 0.32, 0.52]) w.put(RH, w.brass, ballGeo(0.016 * u, 8), at(t * 0.95 * u, (0.04 - 0.28 * t * t + 0.06 * Math.sin(t * Math.PI) - 0.018) * u, 0.02 * u).multiply(BM));
  // the minute hand's pierced spade where blade meets snath
  const spade: Pt[] = [[0, 0.11], [0.06, 0.06], [0.08, 0.0], [0.05, -0.05], [0, -0.03], [-0.05, -0.05], [-0.08, 0.0], [-0.06, 0.06]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(RH, w.brass, plate(spade, 0.03 * u, 0.01 * u), at(0, L - 0.04 * u, 0).multiply(SM));
  w.put(RH, w.team, plate(spade.map(([x, y]): Pt => [x * 0.5, y * 0.5]), 0.04 * u, 0.01 * u), at(0, L - 0.035 * u, 0).multiply(SM));
  w.finish();
}

/** A short stout cabriole leg off the knee: a turned walnut ball, a swelling knee, a slim ankle, a brass ball in a claw */
function leg(w: Workshop, kn: TransformNode, shin: number, u: number): void {
  w.peg(kn, w.walnut, 0.075 * u);
  const f = new Profile([[-shin + 0.09 * u, 0.04 * u], [-shin + 0.13 * u, 0.034 * u], [-shin * 0.55, 0.05 * u], [-shin * 0.25, 0.075 * u], [-0.04 * u, 0.07 * u]]);
  w.put(kn, w.oak, turn(f, 14, 2));
  w.put(kn, w.brass, ballGeo(0.07 * u, 12), at(0, -shin + 0.07 * u, 0.02 * u));
  for (const a of [-0.9, 0, 0.9, Math.PI]) {
    const c = (r: number, y: number) => new Vector3(Math.sin(a) * r, -shin + y * u, Math.cos(a) * r + 0.02 * u);
    w.put(kn, w.walnut, tube([c(0.035 * u, 0.15), c(0.075 * u, 0.11), c(0.08 * u, 0.06), c(0.06 * u, 0.01)], (t) => (0.022 - 0.01 * t) * u, 6, 8));
  }
}

const design: UnitDesign = { proportions: { scale: 2.4, bulk: 1.15, legLength: 0.55, torsoLength: 1.45 }, build: reaper };
export default design;
