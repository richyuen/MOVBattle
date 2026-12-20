import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, tail, sides } from "../shop";

// The woken giant: a colossal sleepyhead dragged out of bed by the noise of the battle, still in his enamel nightshirt
// and nightcap, slippers on his feet. To him the armies are flies buzzing round his pillow: he swats them with a fly
// swatter the size of a barn door in one fist and slaps them flat with his huge open other hand.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The fly swatter, built up +Y from the grip at y 0: a long walnut handle, a brass ferrule, a great latticed paddle */
function swatter(w: Workshop, j: TransformNode, M: Matrix): void {
  const u = w.u, P = (pts: number[][]): Pt[] => pts.map(([x, y]): Pt => [x * u, y * u]);
  const H = 0.8, PW = 0.76, PH = 0.8;
  // handle: a knob below the fist, a long thin turned shaft above it
  const handle = new Profile([[-0.16, 0], [-0.15, 0.04], [-0.12, 0.05], [-0.09, 0.035], [0.0, 0.03], [H * 0.6, 0.024], [H - 0.02, 0.03], [H + 0.03, 0.026]], u);
  w.put(j, w.walnut, turn(handle, 12, 2), M);
  w.put(j, w.brass, coat(handle, k((H - 0.07) * u), k((H + 0.02) * u), 0.008 * u, 12, 1), M);
  w.put(j, w.team, coat(handle, k(-0.08 * u), k(-0.06 * u), 0.006 * u, 12, 1), M);
  // the paddle: a thin team enamel sheet, a fine mesh of holes inked across both faces
  const y0 = H + PH / 2 - 0.01;
  const sheet: Pt[] = [[-PW * 0.42, -PH / 2], [PW * 0.42, -PH / 2], [PW / 2, -PH * 0.3], [PW / 2, PH * 0.42], [PW * 0.44, PH / 2], [-PW * 0.44, PH / 2], [-PW / 2, PH * 0.42], [-PW / 2, -PH * 0.3]];
  w.put(j, w.team, plate(sheet.map(([x, y]): Pt => [x * u, y * u]), 0.022 * u, 0.008 * u), at(0, y0 * u, 0).multiply(M));
  // a neck from the ferrule into the sheet
  w.put(j, w.team, plate(P([[-0.05, H - 0.01], [0.05, H - 0.01], [0.12, y0 - PH / 2 + 0.01], [-0.12, y0 - PH / 2 + 0.01]]), 0.026 * u, 0.008 * u), M);
  const bar = (x: number, y: number, bw: number, bh: number, z: number) => w.put(j, w.walnut, plate(P([[-bw / 2, -bh / 2], [bw / 2, -bh / 2], [bw / 2, bh / 2], [-bw / 2, bh / 2]]), 0.006 * u, 0.002 * u), at(x * u, y * u, z * 0.012 * u).multiply(M));
  for (const z of [1, -1]) {
    for (let q = -4; q <= 4; q++) bar(q * 0.07, y0 + 0.02, 0.012, PH - 0.16, z);
    for (let q = -4; q <= 4; q++) bar(0, y0 + 0.02 + q * 0.07, PW - 0.16, 0.012, z);
  }
  // and on the front, the last "fly" he got: a little toy soldier squashed flat, spread-eagled on a dark splat
  const cx = 0.12, cy = y0 + 0.12;
  w.put(j, w.walnut, plate(P(Array.from({ length: 16 }, (_, q) => { const a = (q / 16) * Math.PI * 2, r = q % 2 ? 0.09 : 0.14; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; })), 0.008 * u, 0.003 * u), at(0, 0, 0.014 * u).multiply(M));
  const man: Pt[] = [[-0.02, 0.04], [-0.09, 0.08], [-0.1, 0.06], [-0.03, 0.0], [-0.03, -0.04], [-0.08, -0.11], [-0.06, -0.12], [0, -0.06], [0.06, -0.12], [0.08, -0.11], [0.03, -0.04], [0.03, 0.0], [0.1, 0.06], [0.09, 0.08], [0.02, 0.04]];
  w.put(j, w.maple, plate(P(man.map(([x, y]) => [cx + x, cy + y])), 0.008 * u, 0.002 * u), at(0, 0, 0.019 * u).multiply(M));
  w.put(j, w.maple, plate(P(Array.from({ length: 10 }, (_, q) => { const a = (q / 10) * Math.PI * 2; return [cx + Math.cos(a) * 0.032, cy + 0.075 + Math.sin(a) * 0.032]; })), 0.008 * u, 0.002 * u), at(0, 0, 0.019 * u).multiply(M));
  // the hang loop on the knob
  w.put(j, w.leather, tube(P([[0, -0.16, 0], [0.04, -0.21, 0], [0, -0.25, 0], [-0.04, -0.21, 0], [0, -0.16, 0]]).map(([x, y]) => V(x, y, 0)), k(0.008 * u), 5, 10), M);
}

/** A huge open hand, fingers spread up +Y from the wrist at y 0, palm facing +Z */
function slapHand(w: Workshop, j: TransformNode, M: Matrix, side: number): void {
  const u = w.u;
  const palm: Pt[] = [[-0.12, 0.0], [0.12, 0.0], [0.15, 0.08], [0.15, 0.2], [0.13, 0.24], [-0.13, 0.24], [-0.15, 0.2], [-0.15, 0.08]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(j, w.maple, plate(palm, 0.09 * u, 0.04 * u, (x, y) => -((x / u) ** 2) * 0.8 * u - ((y / u - 0.12) ** 2) * 0.4 * u), M);
  // four fingers, splayed, and a thumb out to the side
  const fingers: [number, number, number][] = [[-0.105, 0.2, -0.22], [-0.035, 0.24, -0.07], [0.035, 0.23, 0.07], [0.105, 0.18, 0.22]];
  for (const [x, len, spread] of fingers) {
    const f = new Profile([[0, 0.04], [len * 0.45, 0.038], [len * 0.55, 0.042], [len * 0.62, 0.036], [len * 0.95, 0.034], [len, 0]], u);
    w.put(j, w.maple, turn(f, 10, 2), at(x * u, 0.21 * u, 0, -0.12, 0, spread).multiply(M));
    w.put(j, w.walnut, coat(f, k(len * 0.47 * u), k(len * 0.53 * u), 0.004 * u, 10, 1), at(x * u, 0.21 * u, 0, -0.12, 0, spread).multiply(M));
  }
  const th = new Profile([[0, 0.045], [0.08, 0.042], [0.15, 0.036], [0.17, 0]], u);
  w.put(j, w.maple, turn(th, 10, 2), at(-side * 0.13 * u, 0.06 * u, 0.02 * u, -0.3, 0, side * 1.0).multiply(M));
  // the wrist, back down into the cuff
  w.put(j, w.maple, turn(new Profile([[-0.12, 0.1], [-0.04, 0.11], [0.03, 0.12], [0.05, 0.0]], u), 12, 2), M);
}

function giant(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY, T = m.torso;

  // ---- the nightshirt: a great round belly dipped in enamel, an ivory collar and placket
  const chest = new Profile([[-0.08, 0.25], [0.0, 0.28], [0.1, 0.32], [0.19, 0.32], [0.29, 0.29], [0.37, 0.25], [0.42, 0.18], [0.46, 0.1]], u);
  w.put(b.torso, w.team, turn(chest, 28, 3));
  // big ivory polka dots
  const dots: Pt[] = [[0.12, 0.0], [-0.16, 0.1], [0.2, 0.22], [-0.05, 0.33], [0.62, 0.08], [-0.6, 0.0], [0.5, 0.33], [-0.5, 0.26], [1.05, 0.16], [-1.05, 0.2], [1.4, 0.02], [-1.4, 0.06], [1.3, 0.33], [-1.28, 0.35], [1.8, 0.2], [-1.8, 0.14], [2.25, 0.04], [-2.2, 0.3], [2.6, 0.26], [3.1, 0.1]];
  for (const [a, y] of dots) w.put(b.torso, w.ivory, blob(chest, a * 0.3 * u, y * u, 0.05 * u, 0.05 * u, 0.008 * u, 0.3 * u));
  w.put(b.torso, w.ivory, turn(new Profile([[0, 0.17], [0.03, 0.19], [0.07, 0.18], [0.09, 0.14]], u), 22, 2), at(0, T - 0.1 * u, 0));
  for (let q = 0; q < 3; q++) { const y = (0.2 + q * 0.07) * u; w.ball(b.torso, w.walnut, 0.025 * u, 0, y, chest.r(y) + 0.01 * u, 8); }
  // the yoke that carries the arms
  w.put(b.torso, w.team, turn(new Profile([[-m.shoulderX, 0.1 * u], [-m.shoulderX * 0.6, 0.12 * u], [0, 0.13 * u], [m.shoulderX * 0.6, 0.12 * u], [m.shoulderX, 0.1 * u]]), 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // the skirt of the nightshirt, belled out to the knees with an ivory frill at the hem
  const skirt = new Profile([[-0.44, 0.37], [-0.42, 0.375], [-0.3, 0.35], [-0.16, 0.31], [-0.04, 0.27], [0.04, 0.25], [0.08, 0.2]], u);
  w.put(b.hip, w.team, turn(skirt, 28, 2));
  const sdots: Pt[] = [[0.1, -0.32], [-0.7, -0.2], [0.75, -0.14], [-0.2, -0.08], [1.4, -0.3], [-1.4, -0.33], [2.1, -0.18], [-2.1, -0.12], [2.8, -0.32], [-2.7, -0.26], [3.14, -0.1], [-0.35, -0.36], [1.1, -0.36]];
  for (const [a, y] of sdots) w.put(b.hip, w.ivory, blob(skirt, a * 0.33 * u, y * u, 0.055 * u, 0.055 * u, 0.008 * u, 0.33 * u));
  // a patch sewn on the seat
  w.put(b.hip, w.oak, blob(skirt, Math.PI * 0.33 * u + 0.08 * u, -0.22 * u, 0.07 * u, 0.06 * u, 0.012 * u, 0.33 * u, 0.12, 2));

  // ---- the limbs: enamel sleeves, bare knobbly forearms and shins, slippers
  for (const s of lr) {
    w.peg(s.sh, w.walnut, 0.15 * u);
    const sleeve = new Profile([[-m.upperArm - 0.02 * u, 0.16 * u], [-m.upperArm * 0.85, 0.165 * u], [-m.upperArm * 0.5, 0.155 * u], [-m.upperArm * 0.15, 0.16 * u], [0.04 * u, 0.15 * u], [0.12 * u, 0.06 * u]]);
    w.put(s.sh, w.team, turn(sleeve, 18, 2));
    w.put(s.sh, w.ivory, coat(sleeve, (a) => -m.upperArm - 0.02 * u + 0.008 * u * Math.sin(a * 7), k(-m.upperArm + 0.04 * u), 0.012 * u, 18, 1));
    const fa = w.limb(s.el, m.foreArm, 0.12 * u, 0.13 * u, w.maple, w.walnut, 0.13 * u);
    for (const x of [-0.06, 0, 0.06]) w.put(s.el, w.walnut, stroke(fa, [[x * u, -m.foreArm * 0.3], [x * u + 0.01 * u, -m.foreArm * 0.45], [x * u - 0.01 * u, -m.foreArm * 0.6]], leaf(0.02 * u), 0.006 * u, 0.12 * u, 6));
    w.limb(s.hp, m.thigh, 0.17 * u, 0.13 * u, w.maple, w.walnut, 0.17 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.12 * u, 0.1 * u, w.maple, w.walnut, 0.14 * u);
    for (const x of [-0.05, 0.02, 0.07]) w.put(s.kn, w.walnut, stroke(sh, [[x * u, -m.shin * 0.3], [x * u + 0.01 * u, -m.shin * 0.45], [x * u - 0.01 * u, -m.shin * 0.6]], leaf(0.018 * u), 0.006 * u, 0.11 * u, 6));
    // slippers: a fat team enamel slipper with an ivory pompom
    w.clog(s.kn, 0.2 * u, 0.42 * u, 0.15 * u, w.team, w.ivory);
    w.ball(s.kn, w.ivory, 0.07 * u, 0, -m.shin + 0.13 * u, 0.3 * u, 10);
  }
  // the swatting hands
  const [L, R] = lr;
  w.fist(R.ha, 0.13 * u, R.sx, w.maple);
  swatter(w, R.ha, held(0, 0, 0));
  slapHand(w, L.ha, at(0, 0.03 * u, 0, 0, HAND_YAW, Math.PI, 1.5), L.sx);

  // ---- the head: a big bleary sleepyhead in a floppy nightcap
  const hu = u;
  const head = new Profile([[-0.05, 0.09], [-0.01, 0.16], [0.07, 0.19], [0.16, 0.19], [0.24, 0.17], [0.3, 0.11], [0.33, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.19 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // heavy-lidded closed eyes, droopy brows, bags underneath
    w.part(b.neck, "eyes", new Vector3(0, 0.1507 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.155], [x * 0.065, 0.145], [x * 0.1, 0.152]]), leaf(0.018 * hu), e, rx, 8)));
    for (const t of [0.2, 0.5, 0.8]) { const ex = x * (0.03 + 0.07 * t); w.put(b.neck, w.ink, stroke(head, F([[ex, 0.147 - Math.sin(t * Math.PI) * 0.007], [ex + x * 0.006, 0.132]]), k(0.006 * hu), e, rx, 3)); }
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.04, 0.128], [x * 0.07, 0.122], [x * 0.095, 0.128]]), leaf(0.01 * hu), e * 0.8, rx, 6));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.18], [x * 0.065, 0.188], [x * 0.115, 0.175]]), tail(0.032 * hu), e, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.12 * hu, 0.1 * hu, 0.035 * hu, 0.025 * hu, e * 0.7, rx));
    w.ball(b.neck, w.maple, 0.05 * hu, x * 0.185 * hu, 0.14 * hu, -0.01 * hu, 10);
  }
  // a cross mouth, a fat nose and stubble dots
  w.put(b.neck, w.ink, stroke(head, F([[-0.06, 0.06], [-0.02, 0.07], [0.02, 0.066], [0.06, 0.072]]), leaf(0.018 * hu), e, rx, 8));
  w.put(b.neck, w.rouge, blob(head, 0, 0.11 * hu, 0.034 * hu, 0.03 * hu, e * 2.2, rx));
  for (const [x, y] of [[-0.09, 0.05], [-0.05, 0.035], [0, 0.03], [0.05, 0.035], [0.09, 0.05], [-0.07, 0.02], [0.07, 0.02]]) w.put(b.neck, w.walnut, blob(head, x * hu, y * hu, 0.007 * hu, 0.007 * hu, e * 0.6, rx));
  // the nightcap: a team band round the brow, a long ivory cotton cone flopping over to one side, a team tassel at its tip
  w.put(b.neck, w.team, turn(new Profile([[0.2, 0.185], [0.215, 0.205], [0.245, 0.205], [0.26, 0.18]], hu), 24, 2));
  const capPath = [[0, 0.22, -0.01], [0, 0.36, -0.03], [-0.04, 0.5, -0.06], [-0.15, 0.58, -0.08], [-0.27, 0.53, -0.06], [-0.33, 0.4, -0.03]].map(([x, y, z]) => [x * hu, y * hu, z * hu]);
  w.put(b.neck, w.ivory, tube(capPath.map(([x, y, z]) => V(x, y, z)), (t) => (0.175 * (1 - t) ** 1.2 + 0.03) * hu, 16, 18));
  w.put(b.neck, w.team, turn(new Profile([[-0.12, 0.05], [-0.1, 0.06], [-0.04, 0.035], [0, 0.02], [0.02, 0]], hu), 10, 2), at(-0.33 * hu, 0.4 * hu, -0.03 * hu));
  w.finish();
}

const HAND_YAW = 0.8;

const design: UnitDesign = { build: giant };
export default design;
