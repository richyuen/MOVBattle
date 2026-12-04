import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The wizard, here a walking pot-belly stove: a stout enamelled stove for a body with its firebox door glowing in the
// belly, stubby iron legs on brass claw feet, a crooked stovepipe for a hat with flames licking out under its rain cap.
// He works the fire like a stoker: a long iron poker-staff with a brass brazier on top holding the fireball he is about
// to throw.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The game's own staff node in the right hand (scaled up; the pole runs up its +Y), and where its tip ornament sits */
function staffFrame(ctx: DesignContext, hand: TransformNode): { node: TransformNode; G: Matrix; tipY: number } {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "staff" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.Translation(0, 0.27 * ctx.m.s, 0), tipY: 1.0 * ctx.m.s };
  const g = 1 / (node.scaling.y || 1);
  const orb = node.getChildTransformNodes(true).find((n) => n.name === "orb");
  return { node, G: Matrix.Scaling(g, g, g), tipY: orb ? orb.position.y * (node.scaling.y || 1) : 1.0 * ctx.m.s };
}

/** A tongue of flame seen face on, base at the origin, tip up +Y, flicking to one side */
const tongue = (wd: number, h: number, lean: number): Pt[] => [
  [-wd * 0.5, 0], [-wd * 0.55, h * 0.25], [-wd * 0.38, h * 0.5], [-wd * 0.1 + lean * 0.5, h * 0.78], [lean, h],
  [wd * 0.12 + lean * 0.4, h * 0.7], [wd * 0.42, h * 0.45], [wd * 0.55, h * 0.2], [wd * 0.5, 0],
];

function wizard(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const ember: Stain = { mat: ctx.mat("wood", new Color3(1, 0.3, 0.06), { roughness: 0.3, emissive: new Color3(0.9, 0.22, 0.02) }), grain: 0 };

  // ---- the stove: an iron barrel, enamelled in the team colour, brass bands, the firebox door in its belly
  const stove = new Profile([[-0.15 * u, 0.13 * u], [-0.11 * u, 0.19 * u], [0.0, 0.225 * u], [0.13 * u, 0.225 * u], [0.24 * u, 0.2 * u], [top - 0.03 * u, 0.15 * u], [top + 0.02 * u, 0.12 * u], [top + 0.06 * u, 0.07 * u]]);
  w.put(b.torso, w.ink, turn(stove, 20, 3));
  w.put(b.torso, w.team, coat(stove, (a) => (-0.1 + 0.008 * Math.sin(a * 3)) * u, (a) => top - 0.035 * u + 0.008 * Math.sin(a * 4 + 1) * u, 0.01 * u, 24, 4));
  for (const y of [-0.115, top / u - 0.02]) w.put(b.torso, w.brass, coat(stove, k((y - 0.018) * u), k((y + 0.018) * u), 0.018 * u, 18, 1));
  // the stove top: a broad brass-rimmed iron plate the arms come out from under
  w.put(b.torso, w.ink, turn(new Profile([[-0.025, 0.2], [-0.01, 0.235], [0.01, 0.235], [0.025, 0.19]], u), 18, 1), at(0, top + 0.01 * u, 0));
  w.put(b.torso, w.brass, coat(new Profile([[-0.02, 0.236], [0.02, 0.236]], u), k(-0.012 * u), k(0.012 * u), 0.006 * u, 18, 1), at(0, top + 0.01 * u, 0));
  // the firebox door: a brass ring, glowing coals behind iron bars
  const fy = 0.07 * u, fr = stove.r(fy), dr = 0.105 * u;
  const surf = (x: number, y: number) => -(x * x) / (2 * fr) - (y * y) / (6 * fr);
  const disc = (r: number, n = 14): Pt[] => Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r * 0.92]; });
  const D = at(0, fy, fr + 0.004 * u);
  w.put(b.torso, ember, plate(disc(dr), 0.02 * u, 0.006 * u, surf), D);
  w.put(b.torso, w.flame, plate(disc(dr * 0.6), 0.02 * u, 0.006 * u, surf), at(0, -0.02 * u, 0.006 * u).multiply(D));
  w.put(b.torso, w.brass, tube([...disc(dr * 1.04, 24), disc(dr * 1.04, 24)[0]].map(([x, y]) => V(x, y, surf(x, y) + 0.01 * u)), k(0.02 * u), 6), D);
  for (const x of [-0.06, -0.02, 0.02, 0.06]) {
    const h = Math.sqrt(Math.max(0, dr * dr - (x * u) ** 2)) * 0.9;
    w.put(b.torso, w.ink, tube([V(x * u, -h, surf(x * u, 0) + 0.014 * u), V(x * u, h, surf(x * u, 0) + 0.014 * u)], k(0.011 * u), 5), D);
  }
  // a brass latch and two hinge knuckles
  w.ball(b.torso, w.brass, 0.022 * u, dr + 0.02 * u, fy, fr - 0.004 * u, 8);
  // up the back: a brass oven-door with rivets, so the back reads as a stove too
  for (const y of [0.0, 0.14]) for (const x of [-1, 1]) w.ball(b.torso, w.brass, 0.016 * u, x * 0.11 * u, y * u, -(stove.r(y * u) - 0.025 * u), 6);
  w.put(b.torso, w.brass, plate([[-0.08, -0.02], [0.08, -0.02], [0.08, 0.02], [-0.08, 0.02]].map(([x, y]): Pt => [x * u, y * u]), 0.02 * u, 0.006 * u, (x) => -(x * x) / (2 * fr)), at(0, 0.21 * u, -stove.r(0.21 * u) - 0.004 * u, 0, Math.PI));
  w.put(b.hip, w.ink, turn(new Profile([[-0.12, 0], [-0.09, 0.13], [0.0, 0.16], [0.05, 0.14]], u), 14, 2));

  // ---- limbs: iron upper arms, honey forearms; stubby iron legs on brass claw feet
  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.06 * u, 0.05 * u, w.walnut, w.ink, 0.07 * u);
    // an enamelled knob on each shoulder, like a stove's damper
    w.put(s.sh, w.team, turn(new Profile([[-0.02, 0.07], [0.02, 0.075], [0.055, 0.05], [0.07, 0]], u), 14, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.4));
    const fa = w.limb(s.el, m.foreArm, 0.055 * u, 0.05 * u, w.maple, w.ink, 0.058 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.42), (a) => -m.foreArm * (0.2 + 0.03 * Math.sin(a * 3)), 0.01 * u, 14, 2));
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.92), k(-m.foreArm * 0.7), 0.014 * u, 14, 2));
    w.fist(s.ha, 0.066 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.085 * u, 0.07 * u, w.ink, w.walnut, 0.09 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.07 * u, 0.06 * u, w.walnut, w.ink, 0.075 * u);
    w.put(s.kn, w.brass, coat(sh, k(-m.shin * 0.78), k(-m.shin * 0.72), 0.008 * u, 12, 1));
    w.clog(s.kn, 0.085 * u, 0.15 * u, 0.08 * u, w.ink, w.brass);
    // three brass claws over the toe
    for (const x of [-1, 0, 1]) w.ball(s.kn, w.brass, 0.028 * u, x * 0.045 * u, -m.shin + 0.025 * u, 0.16 * u, 8);
  }

  // ---- head: a round, soot-browed stoker's face, flushed with the heat
  const hu = u * 1.05, N = b.neck;
  const head = new Profile([[-0.04, 0.05], [-0.01, 0.11], [0.06, 0.15], [0.14, 0.155], [0.22, 0.135], [0.28, 0.08], [0.3, 0]], hu);
  w.put(N, w.maple, turn(head, 18, 3));
  const rx = 0.15 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // squinting against the glare, under heavy brows swept up like flames
    w.put(N, w.ink, stroke(head, F([[x * 0.025, 0.145], [x * 0.055, 0.138], [x * 0.09, 0.148]]), leaf(0.016 * hu), e, rx, 8));
    w.put(N, w.ink, stroke(head, F([[x * 0.012, 0.165], [x * 0.05, 0.172], [x * 0.09, 0.19], [x * 0.12, 0.225]]), tail(0.04 * hu), e * 1.4, rx, 12));
    w.put(N, w.rouge, blob(head, x * 0.1 * hu, 0.098 * hu, 0.032 * hu, 0.024 * hu, e * 0.7, rx));
    // soot smudge on one cheek
    if (x > 0) w.put(N, w.walnut, blob(head, 0.06 * hu, 0.06 * hu, 0.025 * hu, 0.014 * hu, e * 0.6, rx, 0.3, 4));
  }
  // a pug nose and a wide, puffed-cheek mouth (he's blowing on the coals)
  w.put(N, w.maple, ballGeo(0.03 * hu, 10), at(0, 0.11 * hu, head.r(0.11 * hu) + 0.008 * hu));
  w.put(N, w.ink, blob(head, 0, 0.06 * hu, 0.022 * hu, 0.018 * hu, e * 1.1, rx));

  // ---- the hat: a brass stove collar on his head and a crooked iron stovepipe with a rain cap, flames licking out under it
  const HM = at(0, 0.235 * hu, -0.01 * hu, -0.12);
  const collar = new Profile([[0, 0.16], [0.02, 0.17], [0.05, 0.15], [0.07, 0.1], [0.085, 0.07], [0.1, 0.065]], hu);
  w.put(N, w.brass, turn(collar, 16, 2), HM);
  w.put(N, w.team, coat(collar, k(0.012 * hu), k(0.05 * hu), 0.006 * hu, 16, 2), HM);
  const pr = 0.06 * hu;
  const pipe = [V(0, 0.08 * hu, 0), V(0, 0.22 * hu, 0), V(0, 0.29 * hu, -0.03 * hu), V(0, 0.33 * hu, -0.1 * hu), V(0, 0.38 * hu, -0.16 * hu), V(0, 0.47 * hu, -0.18 * hu), V(0, 0.55 * hu, -0.18 * hu)];
  w.put(N, w.ink, tube(pipe, k(pr), 10, 10), HM);
  // brass bands at the pipe joints
  for (const [p, q] of [[pipe[1], pipe[2]], [pipe[4], pipe[5]]]) {
    const d = q.subtract(p).normalize(), c = p.add(q).scale(0.5);
    w.put(N, w.brass, tube([c.subtract(d.scale(0.015 * hu)), c.add(d.scale(0.015 * hu))], k(pr * 1.18), 14), HM);
  }
  // the rain cap: a little brass coolie hat on three legs, flame tongues licking out under it
  const capY = 0.62 * hu, cz = -0.18 * hu;
  w.put(N, w.brass, turn(new Profile([[0, 0.11], [0.008, 0.115], [0.05, 0.05], [0.07, 0]], hu), 16, 2), at(0, capY, cz).multiply(HM));
  for (let j = 0; j < 3; j++) {
    const a = (j / 3) * Math.PI * 2;
    w.put(N, w.ink, tube([V(Math.sin(a) * pr * 0.95, 0.54 * hu, cz + Math.cos(a) * pr * 0.95), V(Math.sin(a) * 0.08 * hu, capY + 0.005 * hu, cz + Math.cos(a) * 0.08 * hu)], k(0.008 * hu), 4), HM);
  }
  for (let j = 0; j < 5; j++) {
    const a = (j / 5) * Math.PI * 2 + 0.3, h = (j % 2 ? 0.1 : 0.14) * hu;
    const M = at(Math.sin(a) * pr * 0.5, 0.53 * hu, cz + Math.cos(a) * pr * 0.5, 0, a + Math.PI / 2, 0).multiply(HM);
    w.put(N, j % 2 ? ember : w.flame, plate(tongue(0.07 * hu, h, (j % 2 ? -1 : 1) * 0.02 * hu), 0.02 * hu, 0.006 * hu), M);
  }

  // ---- right hand: the poker-staff, an iron rod with a hooked barb, a brass brazier on top cradling the fireball
  const { node: sn, G, tipY } = staffFrame(ctx, b.rightHand);
  const r = 0.028 * u, y0 = -0.62 * u, by = tipY, y1 = by - 0.1 * u;
  const rod = new Profile([[y0, 0], [y0 + 0.03 * u, r * 0.9], [y0 + 0.1 * u, r], [y1 - 0.1 * u, r * 0.9], [y1, r * 1.1]]);
  w.put(sn, w.ink, turn(rod, 10, 2), G);
  w.put(sn, w.brass, coat(rod, k(y0), k(y0 + 0.08 * u), r * 0.25, 10, 2), G);
  w.put(sn, w.leather, coat(rod, k(-0.42 * u), k(-0.2 * u), r * 0.3, 10, 3), G);
  w.put(sn, w.team, coat(rod, k(-0.2 * u), k(0.25 * u), r * 0.2, 10, 3), G);
  for (const y of [-0.2, 0.25, 0.5]) w.put(sn, w.brass, coat(rod, k((y - 0.015) * u), k((y + 0.015) * u), r * 0.35, 10, 1), G);
  // the poker's barb, curled back under the brazier
  w.put(sn, w.ink, tube([V(0, y1 - 0.14 * u, 0), V(0.05 * u, y1 - 0.08 * u, 0), V(0.1 * u, y1 - 0.1 * u, 0), V(0.11 * u, y1 - 0.17 * u, 0)], (t) => (0.022 - 0.012 * t) * u, 6, 8), G);
  // the brazier: a brass bowl with a rim and six curling ribs, the fireball in it, flames pouring over the top
  const BZ = Matrix.Translation(0, -by, 0).multiply(Matrix.Scaling(1.45, 1.45, 1.45)).multiply(Matrix.Translation(0, by + 0.04 * u, 0)).multiply(G);
  const bowl = new Profile([[-0.08, 0], [-0.07, 0.05], [-0.03, 0.1], [0.02, 0.13], [0.035, 0.14], [0.045, 0.125]], u);
  w.put(sn, w.brass, turn(bowl, 16, 2), at(0, by - 0.04 * u, 0).multiply(BZ));
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const P = (rr: number, y: number) => V(c * rr, by + y, s * rr);
    w.put(sn, w.brass, tube([P(0.125 * u, -0.005 * u), P(0.15 * u, 0.06 * u), P(0.13 * u, 0.13 * u), P(0.1 * u, 0.13 * u)], k(0.011 * u), 5, 8), BZ);
  }
  w.put(sn, ember, ballGeo(0.11 * u, 10), at(0, by + 0.04 * u, 0).multiply(BZ));
  w.put(sn, w.flame, ballGeo(0.085 * u, 8), at(0, by + 0.09 * u, 0).multiply(BZ));
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * Math.PI + 0.4, h = (j % 2 ? 0.2 : 0.27) * u;
    w.put(sn, j % 2 ? ember : w.flame, plate(tongue(0.13 * u, h, (j % 2 ? -1 : 1) * 0.03 * u), 0.03 * u, 0.01 * u), at(0, by + 0.08 * u, 0, 0, a, 0).multiply(BZ));
  }

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.12, bulk: 1.3, headSize: 1.0 }, build: wizard };
export default design;
