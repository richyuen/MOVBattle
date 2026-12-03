import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../kit";
import { type Pt, type Stain, DEG, Profile, turn, coat, ballGeo, tube, line, plate, stroke, blob, at, held, Workshop, k, leaf, tail, roundRect, sides, spline } from "./shop";

// Good faction units drawn in the Turned wood style (shared workshop in ./shop).

/** Beads strung along a smooth path, radius running from r0 to r1 */
function beads(w: Workshop, joint: TransformNode, s: Stain, path: number[][], r0: number, r1: number, gap = 1.7, seg = 10, m?: Matrix): void {
  const pts = spline(path, 80).map((p) => new Vector3(p[0], p[1], p[2]));
  let d = 0;
  const len: number[] = [0];
  for (let j = 1; j < pts.length; j++) len.push((d += Vector3.Distance(pts[j], pts[j - 1])));
  let at0 = 0;
  while (at0 <= d) {
    const t = at0 / d, r = r0 + (r1 - r0) * t;
    let j = 0;
    while (j < len.length - 1 && len[j + 1] < at0) j++;
    const c = pts[j];
    const g = ballGeo(r, seg);
    w.put(joint, s, g, m ? Matrix.Translation(c.x, c.y, c.z).multiply(m) : Matrix.Translation(c.x, c.y, c.z));
    at0 += r * gap;
  }
}

// ---- the judge: barrister's bead wig, peg nose, a pair of scales that will not settle --------------------------------

function arbiter(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const drop = m.hipY - 0.05 * u;
  // a long gown turned like a pepper mill, enamel to the floor
  const robe = new Profile([[-drop, 0.21 * u], [-drop + 0.025 * u, 0.24 * u], [-drop + 0.09 * u, 0.235 * u], [-drop + 0.13 * u, 0.205 * u], [-drop * 0.55, 0.19 * u], [-drop * 0.25, 0.17 * u], [0, 0.15 * u], [0.06 * u, 0.13 * u]]);
  w.put(b.hip, w.team, turn(robe, 22, 3));
  w.put(b.hip, w.walnut, coat(robe, k(-drop + 0.004 * u), (a) => -drop + (0.1 + 0.012 * Math.sin(a * 3 + 1) + 0.006 * Math.sin(a * 8)) * u, 0.01 * u, 28, 2));
  // the gown's front opening: a walnut panel with brass buttons down it
  const panel: Pt[] = [[0, 0], [0, -drop * 0.5], [0, -drop + 0.1 * u]];
  w.put(b.hip, w.walnut, stroke(robe, panel, (t) => (0.07 + 0.05 * t) * u, 0.008 * u, robe.r(-drop * 0.5), 12));
  for (const t of [0.15, 0.35, 0.55, 0.75]) { const y = -t * (drop - 0.1 * u); w.ball(b.hip, w.brass, 0.018 * u, 0, y, robe.r(y) + 0.012 * u, 8); }
  w.put(b.hip, w.maple, blob(robe, 0.09 * u, -drop * 0.45, 0.03 * u, 0.02 * u, 0.012 * u, 0.19 * u, 0.25, 4));
  w.put(b.hip, w.maple, blob(robe, -0.5 * u, -drop * 0.7, 0.022 * u, 0.03 * u, 0.012 * u, 0.19 * u, 0.25, 2));

  const chest = new Profile([[-0.06, 0.13], [0, 0.15], [0.14, 0.145], [0.3, 0.16], [0.4, 0.145], [0.45, 0.08], [0.5, 0.055]], u);
  w.put(b.torso, w.team, turn(chest, 22, 3));
  // a row of brass buttons and the white bands at the throat
  for (const y of [0.06, 0.15, 0.24]) w.ball(b.torso, w.brass, 0.018 * u, 0, y * u, chest.r(y * u) + 0.004 * u, 8);
  for (const x of [-1, 1]) w.put(b.torso, w.ivory, plate(roundRect(0.045 * u, 0.12 * u, 0.012 * u, 2), 0.014 * u, 0.005 * u), at(x * 0.026 * u, 0.36 * u, chest.r(0.36 * u) + 0.01 * u, -0.25));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [0, 0.055 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));
  // a short shoulder cape with an ivory fur edge
  const cape = new Profile([[m.shoulderY - 0.16 * u, 0.22 * u], [m.shoulderY - 0.13 * u, 0.23 * u], [m.shoulderY - 0.04 * u, 0.2 * u], [m.shoulderY + 0.04 * u, 0.12 * u], [m.shoulderY + 0.07 * u, 0.075 * u]]);
  w.put(b.torso, w.walnut, turn(cape, 24, 3));
  w.put(b.torso, w.ivory, coat(cape, k(m.shoulderY - 0.165 * u), (a) => m.shoulderY + (-0.12 + 0.01 * Math.sin(a * 9)) * u, 0.012 * u, 36, 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.048 * u, 0.042 * u, w.maple, w.walnut, 0.058 * u);
    w.limb(s.el, m.foreArm, 0.044 * u, 0.04 * u, w.maple, w.walnut, 0.046 * u);
    // a judge's sleeve: a walnut bell round the forearm
    const sleeve = new Profile([[-m.foreArm * 0.78, 0.1 * u], [-m.foreArm * 0.74, 0.108 * u], [-m.foreArm * 0.5, 0.075 * u], [-m.foreArm * 0.15, 0.055 * u]]);
    w.put(s.el, w.walnut, turn(sleeve, 16, 2));
    w.put(s.el, w.ivory, coat(sleeve, k(-m.foreArm * 0.78), k(-m.foreArm * 0.72), 0.006 * u, 16, 1));
    w.fist(s.ha, 0.054 * u, s.sx, w.maple);
    w.limb(s.kn, m.shin - 0.04 * u, 0.05 * u, 0.044 * u, w.maple, w.walnut, 0.05 * u);
    w.clog(s.kn, 0.07 * u, 0.13 * u, 0.08 * u, w.walnut, w.ink);
  }

  const hu = u * 1.1;
  // a long stern egg of a head
  const head = new Profile([[-0.05, 0.04], [-0.01, 0.1], [0.08, 0.142], [0.19, 0.148], [0.29, 0.12], [0.36, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.148 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // brows dragged down to the nose, eyes narrowed under them
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.014, 0.19], [x * 0.055, 0.205], [x * 0.105, 0.226]]), tail(0.034 * hu), e, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.024, 0.168], [x * 0.055, 0.174], [x * 0.088, 0.172]]), leaf(0.016 * hu), e, rx, 8));
    // pince-nez rims
    const ring: Vector3[] = [];
    for (let j = 0; j <= 16; j++) { const a = (j / 16) * Math.PI * 2; ring.push(new Vector3(x * 0.056 * hu + Math.cos(a) * 0.036 * hu, 0.168 * hu + Math.sin(a) * 0.03 * hu, 0)); }
    w.put(b.neck, w.brass, tube(ring.map((p) => { const q = head.r(p.y) + 0.016 * hu, a = p.x / rx; return new Vector3(Math.sin(a) * q, p.y, Math.cos(a) * q); }), k(0.006 * hu), 6));
  }
  // the mouth turned down at both ends
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.06], [-0.035, 0.07], [0, 0.072], [0.035, 0.07], [0.05, 0.06]]), leaf(0.014 * hu), e, rx, 10));
  // a peg nose to look down
  w.put(b.neck, w.maple, turn(new Profile([[0, 0.022], [0.03, 0.02], [0.06, 0.012], [0.07, 0]], hu), 10, 2), at(0, 0.125 * hu, head.r(0.125 * hu) - 0.012 * hu, Math.PI / 2 - 0.35));
  // the wig: a cap, then rows of ivory curls round the back
  w.put(b.neck, w.ivory, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.235 + 0.06 * Math.cos(a) : 0.12) * hu, k(0.362 * hu), e * 1.6, 32, 5));
  for (const [y, r] of [[0.205, 0.04], [0.14, 0.043], [0.075, 0.045], [0.01, 0.046]] as const) {
    for (let j = 0; j <= 8; j++) {
      const a = (62 + (j * 236) / 8) * DEG, q = head.r(y * hu) + r * 0.55 * hu;
      w.ball(b.neck, w.ivory, r * hu, Math.sin(a) * q, y * hu, Math.cos(a) * q - 0.01 * hu, 8);
    }
  }
  // the queue at the back with a black bow
  w.put(b.neck, w.ivory, turn(new Profile([[-0.2, 0], [-0.17, 0.03], [-0.08, 0.04], [0, 0.03]], hu), 10, 2), at(0, 0.02 * hu, -0.15 * hu, 0.25));
  for (const x of [-1, 1]) w.put(b.neck, w.ink, plate(roundRect(0.07 * hu, 0.045 * hu, 0.018 * hu, 2), 0.02 * hu, 0.007 * hu), at(x * 0.035 * hu, -0.02 * hu, -0.18 * hu, 0, x * 0.4, x * 0.3));

  // on his back, on a post above his wig: the scales, tipped against the accused
  const T = b.torso, pz = -0.4 * u;
  const post = new Profile([[0.05, 0.03], [0.1, 0.038], [0.14, 0.028], [0.9, 0.022], [1.02, 0.026], [1.06, 0.04], [1.1, 0.026], [1.16, 0.03]], u);
  w.put(T, w.walnut, turn(post, 10, 2), at(0, 0, pz));
  // the lamp of truth on top: a lit globe in a brass cage, to call the light down by
  const lit: Stain = { mat: ctx.mat("wood", new Color3(1, 0.85, 0.45), { roughness: 0.2, emissive: new Color3(1, 0.78, 0.36) }), grain: 0 };
  w.put(T, w.brass, turn(new Profile([[1.14, 0.03], [1.17, 0.06], [1.2, 0.065], [1.22, 0.05]], u), 14, 2), at(0, 0, pz));
  w.put(T, lit, turn(new Profile([[1.2, 0.05], [1.25, 0.1], [1.32, 0.115], [1.39, 0.095], [1.44, 0.04], [1.45, 0]], u), 16, 3), at(0, 0, pz));
  for (let j = 0; j < 4; j++) { const a = (j / 4) * Math.PI * 2 + Math.PI / 4; w.put(T, w.brass, tube([1.21, 1.27, 1.33, 1.39, 1.44].map((y) => { const r = new Profile([[1.2, 0.06], [1.32, 0.125], [1.44, 0.05]], u).r(y * u) + 0.006 * u; return new Vector3(Math.sin(a) * r, y * u, pz + Math.cos(a) * r); }), k(0.009 * u), 5)); }
  w.put(T, w.brass, turn(new Profile([[1.43, 0.05], [1.46, 0.055], [1.5, 0.025], [1.55, 0.03], [1.58, 0]], u), 12, 2), at(0, 0, pz));
  // two walnut brackets hold the post off his back, clear of the wig
  for (const y of [0.1, 0.27]) w.put(T, w.walnut, tube(line(new Vector3(0, y * u, -chest.r(y * u) + 0.02 * u), new Vector3(0, y * u, pz)), k(0.022 * u), 8));
  // a leather saddle strapping the post on
  w.put(T, w.leather, coat(chest, (a) => (0.24 + 0.012 * Math.sin(a)) * u, (a) => (0.29 + 0.012 * Math.sin(a)) * u, 0.014 * u, 22, 1));
  w.put(T, w.brass, plate(roundRect(0.1 * u, 0.14 * u, 0.03 * u, 2), 0.04 * u, 0.012 * u), at(0, 0.27 * u, -chest.r(0.27 * u) - 0.01 * u));
  const tilt = -0.2, by = 1.12;
  const beam = (x: number) => new Vector3(x * Math.cos(tilt) * u, (by + x * Math.sin(tilt)) * u, pz);
  w.put(T, w.brass, tube([beam(-0.4), beam(-0.15), beam(0), beam(0.15), beam(0.4)], (t) => (0.014 + 0.01 * Math.sin(t * Math.PI)) * u, 8));
  for (const x of [-0.4, 0.4]) w.ball(T, w.brass, 0.026 * u, beam(x).x, beam(x).y, pz, 8);
  for (const x of [-0.38, 0.38]) {
    const top = beam(x), py = top.y - 0.3 * u;
    for (const a of [0.4, 2.5, 4.6]) w.put(T, w.brass, tube([top, new Vector3(top.x + Math.cos(a) * 0.1 * u, py + 0.02 * u, pz + Math.sin(a) * 0.1 * u)], k(0.006 * u), 4));
    const pan = new Profile([[0, 0], [0.02, 0.08], [0.05, 0.13], [0.07, 0.15], [0.078, 0.142]], u);
    w.put(T, w.team, turn(pan, 18, 2), at(top.x, py - 0.03 * u, pz));
    w.put(T, w.brass, coat(pan, k(0.055 * u), k(0.078 * u), 0.004 * u, 18, 1), at(top.x, py - 0.03 * u, pz));
    // the heavy pan holds a weight, the light one a feather
    if (x < 0) w.put(T, w.walnut, turn(new Profile([[0, 0.05], [0.05, 0.05], [0.065, 0.03], [0.08, 0.018], [0.095, 0.022], [0.11, 0]], u), 12, 1), at(top.x, py + 0.015 * u, pz));
    else w.put(T, w.ivory, plate([[0, -0.08], [0.03, -0.03], [0.035, 0.04], [0.012, 0.09], [0, 0.1], [-0.02, 0.06], [-0.03, -0.01], [-0.008, -0.08]].map(([px, py2]): Pt => [px * 1.8 * u, py2 * 1.8 * u]), 0.02 * u, 0.008 * u), at(top.x, py + 0.17 * u, pz, 0, 0.5, 0.35));
  }
  // right hand: the gavel, ready to bring down
  const G = held(0, 0, 0);
  w.put(b.rightHand, w.oak, turn(new Profile([[-0.1, 0], [-0.09, 0.024], [0.26, 0.02], [0.3, 0.022]], u), 8, 2), G);
  const gav = new Profile([[-0.11, 0.06], [-0.1, 0.07], [-0.04, 0.068], [-0.03, 0.055], [0.03, 0.055], [0.04, 0.068], [0.1, 0.07], [0.11, 0.06]], u);
  const gM = at(0, 0.32 * u, 0, 0, 0, Math.PI / 2).multiply(G);
  w.put(b.rightHand, w.walnut, turn(gav, 14, 2), gM);
  w.put(b.rightHand, w.brass, coat(gav, k(-0.025 * u), k(0.025 * u), 0.006 * u, 14, 1), gM);
  w.finish();
}

// ---- the legend: an old clockwork toy with an hourglass for a hat, wound up at the back ------------------------------

function chronomancer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const drop = m.hipY - 0.05 * u;
  const robe = new Profile([[-drop, 0.31 * u], [-drop + 0.03 * u, 0.35 * u], [-drop + 0.1 * u, 0.352 * u], [-drop * 0.62, 0.29 * u], [-drop * 0.3, 0.22 * u], [0, 0.175 * u], [0.07 * u, 0.15 * u]]);
  w.put(b.hip, w.team, turn(robe, 26, 3));
  // a hem of sand, drifted up in dunes, on a brass foot ring
  w.put(b.hip, w.ivory, coat(robe, k(-drop + 0.04 * u), (a) => -drop + (0.18 + 0.035 * Math.sin(a * 5) + 0.015 * Math.sin(a * 11 + 1)) * u, 0.01 * u, 30, 3));
  w.put(b.hip, w.brass, coat(robe, k(-drop + 0.004 * u), k(-drop + 0.045 * u), 0.016 * u, 30, 2));
  w.put(b.hip, w.maple, blob(robe, -0.15 * u, -drop * 0.4, 0.035 * u, 0.025 * u, 0.012 * u, 0.25 * u, 0.25, 4));

  const chest = new Profile([[-0.06, 0.16], [0, 0.18], [0.15, 0.2], [0.3, 0.21], [0.4, 0.19], [0.46, 0.1], [0.5, 0.06]], u);
  w.put(b.torso, w.team, turn(chest, 20, 3));
  w.put(b.torso, w.brass, coat(chest, k(-0.03 * u), k(0.02 * u), 0.012 * u, 24, 1));
  // the mantle: a turned walnut bowl over the shoulders, brass-rimmed
  const mantle = new Profile([[m.shoulderY - 0.17 * u, 0.29 * u], [m.shoulderY - 0.15 * u, 0.305 * u], [m.shoulderY - 0.11 * u, 0.3 * u], [m.shoulderY - 0.02 * u, 0.24 * u], [m.shoulderY + 0.06 * u, 0.15 * u], [m.shoulderY + 0.09 * u, 0.1 * u]]);
  w.put(b.torso, w.walnut, turn(mantle, 20, 3));
  w.put(b.torso, w.brass, coat(mantle, k(m.shoulderY - 0.17 * u), k(m.shoulderY - 0.14 * u), 0.008 * u, 28, 1));
  // the winding key in his back
  const kz = -chest.r(0.28 * u);
  w.put(b.torso, w.brass, tube(line(new Vector3(0, 0.26 * u, kz + 0.04 * u), new Vector3(0, 0.26 * u, kz - 0.34 * u)), k(0.028 * u), 10));
  w.put(b.torso, w.brass, turn(new Profile([[0, 0.05], [0.03, 0.045], [0.045, 0]], u), 12, 1), at(0, 0.26 * u, kz - 0.005 * u, -Math.PI / 2));
  // its bow: two solid brass wings standing upright, enamel let into both faces
  const kc = kz - 0.36 * u, ky = 0.26 * u;
  const wing = (f: number): Pt[] => Array.from({ length: 24 }, (_, q): Pt => { const a = (q / 24) * Math.PI * 2, r = (0.07 + 0.2 * Math.abs(Math.sin(a)) ** 0.7) * f; return [Math.cos(a) * r * 0.62 * u, Math.sin(a) * r * u]; });
  const kM = at(0, ky, kc, 0, Math.PI / 2, 0);
  w.put(b.torso, w.brass, plate(wing(1), 0.06 * u, 0.022 * u), kM);
  for (const z of [1, -1]) w.put(b.torso, w.team, plate(wing(0.68), 0.02 * u, 0.008 * u), at(0, 0, z * 0.026 * u).multiply(kM));
  w.ball(b.torso, w.brass, 0.055 * u, 0, ky, kc, 12);
  // sand pouring down the front of the gown, out of a buckle shaped like his hat
  w.put(b.torso, w.brass, coat(chest, k(0.03 * u), k(0.075 * u), 0.014 * u, 24, 1));
  const buckle: Pt[] = [[0.05, 0.06], [0.012, 0.0], [0.05, -0.06], [-0.05, -0.06], [-0.012, 0.0], [-0.05, 0.06]];
  w.put(b.torso, w.brass, plate(buckle.map(([x, y]): Pt => [x * u, y * u]), 0.03 * u, 0.008 * u), at(0, 0.052 * u, chest.r(0.052 * u) + 0.025 * u));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.056 * u, 0.048 * u, w.maple, w.walnut, 0.066 * u);
    w.limb(s.el, m.foreArm, 0.05 * u, 0.044 * u, w.maple, w.walnut, 0.052 * u);
    const cuff = new Profile([[-m.foreArm * 0.85, 0.12 * u], [-m.foreArm * 0.8, 0.13 * u], [-m.foreArm * 0.55, 0.085 * u], [-m.foreArm * 0.2, 0.06 * u]]);
    w.put(s.el, w.team, turn(cuff, 16, 2));
    w.put(s.el, w.brass, coat(cuff, k(-m.foreArm * 0.85), k(-m.foreArm * 0.78), 0.006 * u, 16, 1));
    w.fist(s.ha, 0.062 * u, s.sx, w.maple);
    w.limb(s.kn, m.shin - 0.04 * u, 0.055 * u, 0.048 * u, w.maple, w.walnut, 0.056 * u);
    w.clog(s.kn, 0.08 * u, 0.15 * u, 0.09 * u, w.oak, w.walnut);
  }

  const hu = u * 1.08;
  const head = new Profile([[-0.04, 0.04], [0.0, 0.1], [0.08, 0.155], [0.18, 0.162], [0.27, 0.135], [0.34, 0.05], [0.35, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.16 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // eyes shut, a long way into the past
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.16], [x * 0.055, 0.145], [x * 0.09, 0.158]]), leaf(0.018 * hu), e, rx, 10));
    for (const t of [0.3, 0.6, 0.9]) w.put(b.neck, w.ink, stroke(head, F([[x * (0.03 + t * 0.055), 0.152 - Math.sin(t * Math.PI) * 0.01], [x * (0.03 + t * 0.06), 0.132 - Math.sin(t * Math.PI) * 0.01]]), leaf(0.007 * hu), e, rx, 4));
    // eyebrows: turned tufts that stick out past the head
    w.put(b.neck, w.ivory, stroke(head, F([[x * 0.02, 0.19], [x * 0.07, 0.205], [x * 0.12, 0.185], [x * 0.15, 0.14]]), tail(0.05 * hu), e * 2.4, rx, 12));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.105 * hu, 0.028 * hu, 0.022 * hu, e * 0.7, rx));
    // moustache sweeping into the beard
    w.put(b.neck, w.ivory, stroke(head, F([[x * 0.0, 0.095], [x * 0.05, 0.1], [x * 0.1, 0.07], [x * 0.12, 0.03]]), tail(0.05 * hu), e * 2, rx, 14));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.115 * hu, 0.026 * hu, 0.024 * hu, e * 1.6, rx));
  // the beard: a long fluted spindle
  // the beard: a stack of turned puffs, tied off with a brass bead
  const beard = new Profile([[-0.47, 0], [-0.44, 0.06], [-0.4, 0.085], [-0.34, 0.11], [-0.26, 0.14], [-0.2, 0.13], [-0.12, 0.17], [-0.03, 0.18], [0.06, 0.16], [0.11, 0.08]], hu);
  const beardM = at(0, -0.02 * hu, 0.13 * hu, -0.42, 0, 0, 1, 1, 0.5);
  w.put(b.neck, w.ivory, turn(beard, 16, 3), beardM);
  // the tip parts in two and curls up
  for (const x of [-1, 1]) w.put(b.neck, w.ivory, tube([[0, -0.36], [0.04, -0.45], [0.08, -0.5], [0.12, -0.49], [0.13, -0.44], [0.1, -0.42]].map(([px, py]) => new Vector3(x * px * hu, py * hu, 0)), (t) => (0.045 - 0.028 * t) * hu, 6, 12), beardM);
  w.put(b.neck, w.brass, coat(beard, k(-0.44 * hu), k(-0.41 * hu), 0.008 * hu, 14, 1), beardM);

  // hat: an hourglass, mid-pour
  const H = at(0, 0.3 * hu, -0.01 * hu, -0.1, 0, 0, 1.4);
  const disc = new Profile([[0, 0.17], [0.012, 0.2], [0.04, 0.205], [0.055, 0.19], [0.065, 0.16]], hu);
  w.put(b.neck, w.team, turn(disc, 26, 2), H);
  w.put(b.neck, w.team, turn(disc, 26, 2), at(0, 0.52 * hu, 0, Math.PI).multiply(at(0, 0.065 * hu, 0)).multiply(H));
  const glassM = { mat: ctx.mat("wood", new Color3(0.75, 0.9, 1), { alpha: 0.5, roughness: 0.05, emissive: new Color3(0.15, 0.2, 0.25) }), grain: 0 };
  const glass = new Profile([[0.06, 0.12], [0.1, 0.15], [0.17, 0.14], [0.25, 0.07], [0.29, 0.02], [0.33, 0.07], [0.41, 0.14], [0.48, 0.15], [0.52, 0.12]], hu);
  const sand = new Profile([[0.065, 0.125], [0.1, 0.143], [0.14, 0.14], [0.17, 0.12], [0.2, 0.06], [0.21, 0]], hu);
  w.put(b.neck, w.brass, turn(sand, 18, 2), H);
  const sandTop = new Profile([[0.34, 0], [0.36, 0.08], [0.4, 0.13], [0.44, 0.135]], hu);
  w.put(b.neck, w.brass, turn(sandTop, 18, 2), H);
  w.put(b.neck, w.brass, tube(line(new Vector3(0, 0.2 * hu, 0), new Vector3(0, 0.35 * hu, 0)), k(0.007 * hu), 5), H);
  w.put(b.neck, glassM, turn(glass, 16, 2), H);
  for (const a of [0.5, 2.6, 4.7]) w.put(b.neck, w.walnut, turn(new Profile([[0.06, 0.018], [0.1, 0.022], [0.15, 0.016], [0.29, 0.02], [0.32, 0.028], [0.35, 0.02], [0.47, 0.016], [0.52, 0.022]], hu), 8, 2), at(Math.sin(a) * 0.175 * hu, 0, Math.cos(a) * 0.175 * hu).multiply(H));
  w.ball(b.neck, w.brass, 0.035 * hu, 0, 0, 0, 10);
  w.put(b.neck, w.brass, turn(new Profile([[0.585, 0.03], [0.61, 0.035], [0.64, 0]], hu), 12, 2), H);

  // right hand: a long staff with a pendulum swinging from its crook
  const S = held(0, 0, 0);
  const staff = new Profile([[-0.85, 0], [-0.82, 0.026], [-0.78, 0.03], [-0.74, 0.024], [-0.3, 0.026], [-0.12, 0.034], [-0.08, 0.045], [-0.05, 0.03], [0.1, 0.03], [0.5, 0.026], [0.9, 0.028], [1.3, 0.028], [1.4, 0.04], [1.43, 0.028], [1.52, 0.03]], u);
  w.put(b.rightHand, w.oak, turn(staff, 10, 2), S);
  w.put(b.rightHand, w.brass, coat(staff, k(1.36 * u), k(1.46 * u), 0.008 * u, 10, 2), S);
  const crook = [[0, 1.5, 0], [0, 1.62, 0.02], [0, 1.7, 0.1], [0, 1.68, 0.2], [0, 1.6, 0.24]].map(([x, y, z]) => Vector3.TransformCoordinates(new Vector3(x * u, y * u, z * u), S));
  w.put(b.rightHand, w.oak, tube(crook, (t) => (0.03 - t * 0.008) * u, 8, 14));
  const hook = Vector3.TransformCoordinates(new Vector3(0, 1.6 * u, 0.24 * u), S);
  const bobC = Vector3.TransformCoordinates(new Vector3(0, 1.17 * u, 0.24 * u), S);
  w.put(b.rightHand, w.brass, tube(line(hook, bobC), k(0.01 * u), 6));
  const bob = new Profile([[-0.04, 0.08], [-0.03, 0.15], [0, 0.165], [0.03, 0.15], [0.04, 0.08]], u);
  w.put(b.rightHand, w.brass, turn(bob, 14, 2), at(0, 1.15 * u, 0.24 * u, 0, 0, Math.PI / 2).multiply(S));
  w.put(b.rightHand, w.team, coat(bob, k(-0.034 * u), k(0.034 * u), 0.004 * u, 16, 2), at(0, 1.15 * u, 0.24 * u, 0, 0, Math.PI / 2).multiply(S));
  w.finish();
}

// ---- the sacred elephant: a white pull-toy with a chess rook on its back -----------------------------------------------

function elephant(ctx: DesignContext): void {
  const w = new Workshop(ctx), b = ctx.body;
  // this rig is built in its own units: hip 1.4 above the ground, front legs at z +0.55, back at -0.55
  const T = b.torso, N = b.neck;
  // a warm buttery cream, so the hide never goes grey in shadow
  const cream: Stain = { mat: ctx.mat("wood", new Color3(1, 0.66, 0.34), { roughness: 0.32, emissive: new Color3(0.14, 0.085, 0.035) }), grain: 0.12 };
  const hide = new Profile([[-1.02, 0], [-0.95, 0.32], [-0.75, 0.54], [-0.4, 0.64], [0.1, 0.66], [0.55, 0.6], [0.85, 0.48], [0.98, 0.25], [1.0, 0]]);
  const bodyM = at(0, -0.02, -0.02, Math.PI / 2, 0, 0, 0.88, 1, 0.92);
  w.put(T, cream, turn(hide, 30, 3), bodyM);
  // chips knocked out of the paint
  for (const [x, y, sx, sy, sd] of [[0.5, 0.4, 0.04, 0.028, 2], [-0.6, -0.2, 0.03, 0.045, 5], [2.2, 0.55, 0.045, 0.03, 3]]) w.put(T, w.maple, blob(hide, x, y, sx, sy, 0.008, 0.6, 0.25, sd), bodyM);
  // a leather girth holding the rook on
  const girth: Vector3[] = [];
  for (let j = 0; j <= 24; j++) { const a = (j / 24) * Math.PI * 2, r = hide.r(-0.02) + 0.02; girth.push(new Vector3(Math.cos(a) * r * 0.88, -0.02 + Math.sin(a) * r * 0.92, -0.04)); }
  w.put(T, w.leather, tube(girth, k(0.05), 6));
  // the rook: a squat turned tower in enamel
  const RY = 0.44;
  const rook = new Profile([[0, 0.46], [0.04, 0.5], [0.08, 0.47], [0.1, 0.4], [0.18, 0.34], [0.28, 0.33], [0.33, 0.38], [0.36, 0.44], [0.42, 0.45]]);
  const rookM = at(0, RY, -0.08);
  w.put(T, w.team, turn(rook, 28, 3), rookM);
  w.put(T, w.brass, coat(rook, k(0.0), k(0.06), 0.012, 28, 1), rookM);
  w.put(T, w.ivory, coat(rook, k(0.17), k(0.21), 0.01, 28, 1), rookM);
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + Math.PI / 6;
    w.put(T, w.team, plate(roundRect(0.22, 0.16, 0.04, 2), 0.1, 0.03), at(Math.sin(a) * 0.4, RY + 0.48, Math.cos(a) * 0.4 - 0.08, 0, a, 0));
  }
  // a fishing reel on the rook's flank for hauling the speared back in
  const reelM = at(0.46, RY + 0.22, -0.1, 0, 0, -Math.PI / 2);
  w.put(T, w.walnut, turn(new Profile([[0, 0.14], [0.02, 0.15], [0.04, 0.14], [0.05, 0.08], [0.11, 0.08], [0.12, 0.14], [0.14, 0.15], [0.16, 0.14]]), 18, 1), reelM);
  w.put(T, w.ivory, turn(new Profile(Array.from({ length: 7 }, (_, j): Pt => [0.055 + j * 0.009, 0.1 + (j % 2) * 0.008])), 18, 1), reelM);
  w.put(T, w.brass, tube(line(new Vector3(0.62, RY + 0.22, -0.1), new Vector3(0.66, RY + 0.12, -0.1)), k(0.018), 6));
  w.ball(T, w.brass, 0.035, 0.68, RY + 0.08, -0.1, 8);

  // the rider, standing tall out of the tower; built at his own size, then set on top
  const R = 1.7, rz = -0.08;
  const RM = Matrix.Scaling(R, R, R).multiply(Matrix.Translation(0, RY + 0.36, rz));
  const P = (x: number, y: number, z: number) => Vector3.TransformCoordinates(new Vector3(x, y, z), RM);
  const rid = new Profile([[0, 0.1], [0.06, 0.115], [0.16, 0.12], [0.24, 0.1], [0.28, 0.05]]);
  w.put(T, w.maple, turn(rid, 16, 2), RM);
  w.put(T, w.team, coat(rid, k(0.0), (a) => 0.17 + 0.012 * Math.sin(a * 4), 0.008, 18, 3), RM);
  w.put(T, w.brass, coat(rid, k(0.05), k(0.075), 0.014, 16, 1), RM);
  const rh = new Profile([[0, 0.05], [0.04, 0.1], [0.1, 0.115], [0.17, 0.095], [0.23, 0]]);
  const rhM = at(0, 0.26, 0).multiply(RM);
  w.put(T, w.maple, turn(rh, 18, 3), rhM);
  const hrx = 0.115;
  for (const x of [-1, 1]) w.put(T, w.ink, stroke(rh, [[x * 0.02, 0.118], [x * 0.04, 0.112], [x * 0.06, 0.122]], leaf(0.014), 0.005, hrx, 6), rhM);
  w.put(T, w.ink, stroke(rh, [[-0.035, 0.06], [0, 0.048], [0.035, 0.06]], leaf(0.014), 0.005, hrx, 8), rhM);
  w.put(T, w.rouge, blob(rh, 0, 0.085, 0.014, 0.014, 0.009, hrx), rhM);
  for (const x of [-1, 1]) w.put(T, w.rouge, blob(rh, x * 0.07, 0.08, 0.016, 0.012, 0.004, hrx), rhM);
  // a turned bell for a helmet, with a finial
  const bell = new Profile([[0.0, 0.13], [0.02, 0.135], [0.04, 0.12], [0.1, 0.1], [0.16, 0.06], [0.18, 0.02], [0.2, 0]]);
  w.put(T, w.brass, turn(bell, 18, 2), at(0, 0.37, -0.01, -0.15).multiply(RM));
  w.ball(T, w.brass, 0.03 * R, P(0, 0.59, -0.04).x, P(0, 0.59, -0.04).y, P(0, 0.59, -0.04).z, 8);
  // arms: one winds the reel, one has the harpoon up
  w.put(T, w.maple, tube([new Vector3(0.11, 0.21, 0), new Vector3(0.22, 0.26, -0.02), new Vector3(0.27, 0.42, -0.02)], k(0.034), 8, 8), RM);
  w.put(T, w.maple, tube([new Vector3(-0.11, 0.21, 0), new Vector3(-0.2, 0.1, 0.08), new Vector3(-0.12, 0.06, 0.2)], k(0.034), 8, 8), RM);
  for (const v of [P(0.27, 0.42, -0.02), P(-0.12, 0.06, 0.2)]) w.ball(T, w.maple, 0.045 * R, v.x, v.y, v.z, 10);
  for (const x of [-1, 1]) w.ball(T, w.walnut, 0.05 * R, P(x * 0.11, 0.21, 0).x, P(x * 0.11, 0.21, 0).y, P(x * 0.11, 0.21, 0).z, 10);
  // the harpoon: shaft, brass barb, a team pennant, and a line back to the reel
  const hp0 = new Vector3(0.27, 0.42, -0.02);
  const dir = new Vector3(0, 0.55, 1).normalize();
  const hpA = hp0.subtract(dir.scale(0.4)), hpB = hp0.add(dir.scale(0.62));
  w.put(T, w.oak, tube(line(hpA, hpB), k(0.018), 8), RM);
  const barbM = Matrix.RotationX(Math.atan2(dir.z, dir.y)).multiply(Matrix.Translation(hpB.x, hpB.y, hpB.z)).multiply(RM);
  w.put(T, w.brass, turn(new Profile([[-0.03, 0.025], [0.0, 0.075], [0.04, 0.03], [0.17, 0]]), 4, 2), barbM);
  const pen = hpB.subtract(dir.scale(0.1));
  const flag: Pt[] = [[0, 0], [0, -0.11], [0.2, -0.07], [0.12, -0.04], [0.2, -0.0]];
  w.put(T, w.team, plate(flag, 0.012, 0.004), Matrix.RotationY(Math.PI / 2).multiply(Matrix.RotationX(-Math.atan2(dir.y, dir.z))).multiply(Matrix.Translation(pen.x + 0.02, pen.y, pen.z)).multiply(RM));
  w.put(T, w.ivory, tube([P(hpA.x, hpA.y, hpA.z), new Vector3(0.52, RY + 0.4, -0.35), new Vector3(0.56, RY + 0.25, -0.12)], k(0.01), 4, 10));
  // spare harpoons slung low along the left flank, points forward
  w.put(T, w.walnut, turn(new Profile([[0, 0.07], [0.3, 0.08], [0.32, 0.09]]), 12, 1), at(-0.66, 0.02, -0.5, Math.PI / 2));
  w.put(T, w.leather, tube(line(new Vector3(-0.6, 0.12, -0.35), new Vector3(-0.66, 0.02, -0.35)), k(0.03), 6));
  for (const [dx, dy] of [[0, 0.03], [-0.03, -0.02], [0.025, -0.025]]) {
    const a = new Vector3(-0.66 + dx, 0.02 + dy, -0.42), c = new Vector3(-0.66 + dx, 0.02 + dy, 0.12);
    w.put(T, w.oak, tube(line(a, c), k(0.016), 6));
    w.put(T, w.brass, turn(new Profile([[-0.02, 0.022], [0.0, 0.05], [0.03, 0.022], [0.11, 0]]), 4, 2), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(c.x, c.y, c.z)));
  }
  // tail: a cord and a tassel
  w.put(T, w.walnut, tube([new Vector3(0, 0.15, -0.95), new Vector3(0, 0.0, -1.05), new Vector3(0, -0.25, -1.04)], k(0.025), 6, 8));
  w.put(T, w.team, turn(new Profile([[-0.14, 0.03], [-0.1, 0.06], [-0.02, 0.05], [0, 0.03]]), 10, 2), at(0, -0.25, -1.04));
  // the tail is pegged into a turned, enamelled boss on the rump
  const rump = new Profile([[0, 0.24], [0.03, 0.26], [0.06, 0.25], [0.09, 0.2], [0.11, 0.1], [0.12, 0]]);
  const rumpM = at(0, 0.14, -1.0, -Math.PI / 2 - 0.15);
  w.put(T, w.brass, turn(rump, 24, 2), rumpM);
  w.put(T, w.team, coat(rump, k(0.06), k(0.12), 0.006, 24, 3), rumpM);

  // head
  const hd = new Profile([[-0.44, 0], [-0.38, 0.24], [-0.2, 0.4], [0.05, 0.44], [0.25, 0.4], [0.4, 0.25], [0.46, 0]]);
  const hdM = at(0, 0.02, 0.32, -0.3, 0, 0, 0.9, 1, 0.95);
  w.put(N, cream, turn(hd, 26, 3), hdM);
  const hrx2 = 0.44;
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(hd, [[x * 0.13, 0.27], [x * 0.2, 0.24], [x * 0.27, 0.26]], leaf(0.035), 0.008, hrx2, 10), hdM);
    for (const t of [0.25, 0.55, 0.85]) w.put(N, w.ink, stroke(hd, [[x * (0.14 + t * 0.12), 0.25 - Math.sin(t * Math.PI) * 0.015], [x * (0.14 + t * 0.13), 0.21 - Math.sin(t * Math.PI) * 0.015]], leaf(0.012), 0.008, hrx2, 4), hdM);
    w.put(N, w.rouge, blob(hd, x * 0.25, 0.14, 0.06, 0.04, 0.006, hrx2), hdM);
  }
  // a brass boss on the brow, enamelled
  const boss = new Profile([[0, 0.09], [0.03, 0.085], [0.05, 0.05], [0.06, 0]]);
  w.put(N, w.brass, turn(boss, 16, 2), at(0, 0.32, 0.62, 1.0));
  w.ball(N, w.team, 0.045, 0, 0.36, 0.67, 10);
  // ears: big painted paddles
  const earPts: Pt[] = [[0, 0.28], [0.14, 0.38], [0.34, 0.38], [0.5, 0.26], [0.58, 0.05], [0.56, -0.2], [0.46, -0.42], [0.3, -0.56], [0.16, -0.58], [0.08, -0.45], [0.04, -0.2], [0, 0.02]];
  for (const x of [-1, 1]) {
    const ear = earPts.map(([px, py]): Pt => [x * px, py]);
    const inner = earPts.map(([px, py]): Pt => [x * (0.3 + (px - 0.3) * 0.78), -0.08 + (py + 0.08) * 0.8]);
    const E = Matrix.RotationY(x * 0.75).multiply(Matrix.Translation(x * 0.3, 0.06, 0.12));
    w.put(N, cream, plate(ear, 0.07, 0.03), E);
    for (const z of [1, -1]) w.put(N, w.team, plate(inner, 0.03, 0.012), at(0, 0, z * 0.032).multiply(E));
  }
  // the trunk: beads on a cord, curled up at the tip
  const trunk = [[0, -0.12, 0.62], [0, -0.45, 0.78], [0, -0.8, 0.84], [0, -1.08, 0.88], [0, -1.24, 1.0], [0, -1.22, 1.16], [0, -1.1, 1.22]];
  w.put(N, w.walnut, tube(spline(trunk, 30).map((p) => new Vector3(p[0], p[1], p[2])), k(0.04), 6));
  beads(w, N, w.ivory, trunk, 0.15, 0.065, 1.55, 12);
  // tusks gilded
  for (const x of [-1, 1]) w.put(N, w.brass, tube([new Vector3(x * 0.17, -0.18, 0.55), new Vector3(x * 0.26, -0.42, 0.74), new Vector3(x * 0.3, -0.5, 0.95), new Vector3(x * 0.3, -0.42, 1.1)], (t) => (0.07 * (1 - t) + 0.008), 10, 12));
  // a collar with a temple bell under the chin
  const collar: Vector3[] = [];
  for (let j = 0; j <= 20; j++) { const a = (j / 20) * Math.PI * 2; collar.push(new Vector3(Math.cos(a) * 0.38, -0.05 + Math.sin(a) * 0.38, 0.08)); }
  w.put(N, w.leather, tube(collar, k(0.04), 6));
  const bl = new Profile([[0, 0.12], [0.02, 0.13], [0.05, 0.115], [0.12, 0.08], [0.18, 0.06], [0.2, 0.03], [0.22, 0]]);
  w.put(N, w.brass, turn(bl, 16, 2), at(0, -0.72, 0.2));
  w.ball(N, w.walnut, 0.04, 0, -0.73, 0.2, 8);

  // legs: turned columns with brass anklets and nail beads
  for (const s of sides(ctx)) {
    for (const [hp, kn] of [[s.sh, s.el], [s.hp, s.kn]] as const) {
      w.limb(hp, 0.45, 0.22, 0.2, cream, w.walnut, 0.22);
      const lo = new Profile([[-0.6, 0.26], [-0.57, 0.28], [-0.5, 0.27], [-0.44, 0.22], [-0.36, 0.19], [-0.2, 0.18], [-0.08, 0.19], [0.02, 0.17]]);
      w.peg(kn, w.walnut, 0.21);
      w.put(kn, cream, turn(lo, 18, 2));
      w.put(kn, w.brass, coat(lo, k(-0.47), k(-0.41), 0.014, 18, 1));
      w.put(kn, w.team, coat(lo, (a) => -0.34 + 0.015 * Math.sin(a * 3), k(-0.16), 0.01, 18, 3));
      w.put(kn, w.oak, coat(lo, k(-0.6), k(-0.55), 0.01, 18, 1));
      for (const a of [-0.55, 0, 0.55]) w.ball(kn, w.ivory, 0.06, Math.sin(a) * 0.27, -0.54, Math.cos(a) * 0.27, 8);
    }
  }
  w.finish();
}


const goodUnits: Record<string, UnitDesign> = {
  "good.divine_arbiter": { proportions: { scale: 1.08, legLength: 1.05 }, build: arbiter },
  "good.chronomancer": { proportions: { scale: 1.45, bulk: 1.1 }, build: chronomancer },
  "good.sacred_elephant": { build: elephant },
};
export default goodUnits;
