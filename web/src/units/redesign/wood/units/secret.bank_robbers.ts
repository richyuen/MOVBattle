import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, Profile, turn, coat, ballGeo, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, roundRect, sides, grained } from "../shop";

// The money-box mob: two jailbird skittles in hooped convict stripes and domino masks, sneaking off with the nursery
// money box. The lead is the tall thin one in a black bowler with a pencil moustache and a toy pistol in each fist; the
// flank is the short round one in a flat cap with a stubbly grin and one pistol. Between them, on four raised fists, rides
// a fat team-enamel money-box safe: turned maple corner posts, bun feet, a brass coin stuck in the slot on top, a brass
// dial, a spoked handle and a big brass dollar sign on the door.
//
// The rig is three actors at one spot: the lead (a `flintlock` node in each hand, hidden by the game), the flank (one) and
// a hidden carrier whose hip holds the `safe` node (door on `safeDoorPivot`). Idle, the four fists sit about 0.7 under the
// safe node and to one side of it; in a fight the safe is set down on its feet and the men fight on their own.
// To fit three figures in one mesh budget, every bare-wood part is drawn on one ivory-wood material tinted per vertex.

const find = (root: TransformNode, name: string): TransformNode[] =>
  (root.getDescendants(false) as TransformNode[]).filter((n) => n.name === name);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

type Tint = [number, number, number, number];
const MAPLE: Tint = [1, 0.76, 0.48, 0.4];
const WALNUT: Tint = [0.16, 0.062, 0.035, 0.3];
const INK: Tint = [0.025, 0.025, 0.04, 0];
const BRASS: Tint = [0.92, 0.66, 0.2, 0];
const ROUGE: Tint = [1, 0.32, 0.24, 0];
const IVORY: Tint = [1, 1, 1, 0];

class Shop extends Workshop {
  /** Bare wood, brass and ink all on the one ivory material, coloured per vertex */
  wood(j: TransformNode, t: Tint, g: Geo, m?: Matrix): void {
    if (t[3]) grained(g, t[3]);
    const n = g.p.length / 3, c: number[] = [];
    for (let q = 0; q < n; q++) {
      const f = g.c ? [g.c[q * 4], g.c[q * 4 + 1], g.c[q * 4 + 2]] : [1, 1, 1];
      c.push(f[0] * t[0], f[1] * t[1], f[2] * t[2], 1);
    }
    g.c = c;
    this.put(j, this.ivory, g, m);
  }
  /** A turned limb with its walnut ball and brass pin, all one mesh */
  arm(j: TransformNode, len: number, r0: number, r1: number, t: Tint, ballR = r0): Profile {
    this.wood(j, WALNUT, ballGeo(ballR, 6));
    const cap = new Profile([[-ballR * 1.12, 0], [-ballR * 0.98, ballR * 0.3], [ballR * 0.98, ballR * 0.3], [ballR * 1.12, 0]]);
    this.wood(j, BRASS, turn(cap, 5, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
    const f = new Profile([
      [-len + r1 * 0.45, r1 * 0.62], [-len + r1 * 0.8, r1 * 0.95], [-len + r1 * 1.25, r1 * 0.98], [-len + r1 * 1.45, r1 * 0.74],
      [-len * 0.45, (r0 + r1) * 0.5], [-len * 0.28, r0 * 0.98], [-ballR * 0.72, r0 * 0.72], [-ballR * 0.5, r0 * 0.6],
    ]);
    this.wood(j, t, turn(f, 9, 1));
    return f;
  }
  hand(h: TransformNode, r: number, side: number): void {
    this.wood(h, MAPLE, turn(new Profile([[-1.0, 0], [-0.55, 0.86], [0, 1], [0.6, 0.84], [0.95, 0.5], [1.15, 0.52], [1.3, 0.62], [1.5, 0.6]], r), 8, 1));
  }
}

/** A chunky toy pistol in the fist: a turned team barrel with brass rings, a walnut grip through the hand */
function pistol(w: Shop, h: TransformNode, s: number): void {
  const B = Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(0, 0.07 * s, -0.04 * s));
  const barrel = new Profile([[-0.03, 0.042], [0.0, 0.048], [0.05, 0.04], [0.2, 0.034], [0.3, 0.036], [0.32, 0.044], [0.345, 0.044], [0.35, 0.03]], s);
  w.put(h, w.team, turn(barrel, 8, 1), B);
  w.wood(h, BRASS, coat(barrel, k(0.3 * s), k(0.35 * s), 0.004 * s, 8, 1), B);
  // the breech and hammer
  w.wood(h, WALNUT, ballGeo(0.055 * s, 6), at(0, 0.07 * s, -0.05 * s, 0, 0, 0, 0.9, 1, 1.15));
  w.wood(h, BRASS, tube([V(0, 0.1 * s, -0.08 * s), V(0, 0.15 * s, -0.11 * s), V(0, 0.16 * s, -0.08 * s)], k(0.014 * s), 5, 6));
  // the grip, down through the fist and out under it with a brass cap
  w.wood(h, WALNUT, tube([V(0, 0.06 * s, -0.06 * s), V(0, -0.02 * s, -0.04 * s), V(0, -0.1 * s, -0.07 * s), V(0, -0.14 * s, -0.09 * s)], (t) => (0.03 + 0.008 * t) * s, 6, 5));
  w.wood(h, BRASS, ballGeo(0.032 * s, 6), at(0, -0.15 * s, -0.095 * s));
  // trigger guard
  w.wood(h, BRASS, tube(Array.from({ length: 6 }, (_, q) => { const a = (q / 5) * Math.PI; return V(0, (0.04 - Math.sin(a) * 0.05) * s, (0.035 - (0.5 - q / 5) * 0.09) * s); }), k(0.01 * s), 4));
}

// ---- a crook ------------------------------------------------------------------------------------------------------

function crook(w: Shop, ctx: DesignContext, lead: boolean): void {
  const b = ctx.body, m = ctx.m, u = m.s;
  const lr = sides(ctx);
  const R = lead ? 0.17 : 0.215; // the lead is a thin skittle, the flank a fat one
  const top = m.shoulderY;

  // the convict suit: a turned skittle, hooped team and ivory, from mid-thigh to the collar
  const low = new Profile([[-0.3 * u, R * 0.86], [-0.27 * u, R * 0.98], [-0.12 * u, R * 1.04], [0.02 * u, R * 1.0], [0.08 * u, R * 0.95]]);
  w.wood(b.hip, IVORY, turn(low, 16, 1));
  const up = new Profile([[-0.04 * u, R * 0.98], [0.1 * u, R * 1.02], [top * 0.62, R * (lead ? 0.98 : 1.05)], [top - 0.02 * u, R * 0.88], [top + 0.05 * u, R * 0.6], [m.torso - 0.02 * u, 0.06 * u]]);
  w.wood(b.torso, IVORY, turn(up, 16, 2));
  const band = lead ? 0.055 * u : 0.07 * u;
  const wob = (a: number, j: number) => 0.006 * u * Math.sin(a * 3 + j * 1.7);
  for (let j = 0; j < 3; j++) {
    const y0 = -0.29 * u + j * band * 2;
    if (y0 + band < 0.06 * u) w.put(b.hip, w.team, coat(low, (a) => y0 + wob(a, j), (a) => y0 + band + wob(a, j + 1), 0.008 * u, 16, 1));
  }
  for (let j = 0; j < 6; j++) {
    const y0 = -0.03 * u + j * band * 2;
    if (y0 + band < top + 0.03 * u) w.put(b.torso, w.team, coat(up, (a) => y0 + wob(a, j), (a) => y0 + band + wob(a, j + 1), 0.008 * u, 16, 1));
  }
  // a walnut collar and a prison number plate on the chest
  w.wood(b.torso, WALNUT, coat(up, k(top + 0.035 * u), k(top + 0.075 * u), 0.01 * u, 14, 1));
  const ny = top * 0.55, nz = up.r(ny) + 0.012 * u;
  w.wood(b.torso, IVORY, plate(roundRect(0.13 * u, 0.075 * u, 0.012 * u, 1), 0.02 * u, 0.006 * u, (x) => -x * x * 3), at(0, ny, nz, -0.05));
  for (const x of lead ? [-0.03, 0.0, 0.03] : [-0.015, 0.015]) w.wood(b.torso, INK, tube([V(x * u, ny - 0.022 * u, nz + 0.008 * u), V(x * u, ny + 0.022 * u, nz + 0.012 * u)], k(0.007 * u), 4));

  for (const s of lr) {
    w.arm(s.sh, m.upperArm, 0.052 * u, 0.044 * u, MAPLE, 0.062 * u);
    // a short striped sleeve cap
    const cap = new Profile([[-0.16, 0.075], [-0.12, 0.085], [0.0, 0.085], [0.05, 0.06], [0.075, 0]], u);
    w.wood(s.sh, IVORY, turn(cap, 10, 1));
    w.put(s.sh, w.team, coat(cap, k(-0.115 * u), k(-0.06 * u), 0.006 * u, 10, 1));
    w.put(s.sh, w.team, coat(cap, k(-0.02 * u), k(0.04 * u), 0.006 * u, 10, 1));
    w.arm(s.el, m.foreArm, 0.047 * u, 0.042 * u, MAPLE, 0.05 * u);
    w.hand(s.ha, 0.06 * u, s.sx);
    if (lead || s.sx > 0) pistol(w, s.ha, u);
    // short walnut trouser legs out of the suit, turned bun shoes
    w.arm(s.hp, m.thigh, 0.07 * u, 0.06 * u, WALNUT, 0.07 * u);
    const shin = w.arm(s.kn, m.shin - 0.07 * u, 0.06 * u, 0.05 * u, IVORY, 0.062 * u);
    for (let j = 0; j < 2; j++) w.put(s.kn, w.team, coat(shin, k((-0.12 - j * 0.14) * u), k((-0.06 - j * 0.14) * u), 0.006 * u, 9, 1));
    const shoe = new Profile([[0, 0.9], [0.25, 1], [0.7, 0.85], [1, 0]]);
    w.wood(s.kn, INK, turn(shoe, 9, 1), at(0, -m.shin, 0.04 * u, 0, 0, 0, 0.085 * u, 0.1 * u, 0.15 * u));
  }
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [0, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.wood(b.torso, WALNUT, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the head: a turned knob, an ink domino mask with narrow slits ----
  const hu = u * (lead ? 1.0 : 1.08);
  const head = lead
    ? new Profile([[-0.05, 0.05], [0.0, 0.09], [0.07, 0.122], [0.16, 0.13], [0.24, 0.115], [0.3, 0]], hu)
    : new Profile([[-0.04, 0.05], [0.0, 0.1], [0.06, 0.14], [0.13, 0.15], [0.2, 0.135], [0.27, 0]], hu);
  w.wood(b.neck, MAPLE, turn(head, 12, 2));
  const rx = (lead ? 0.13 : 0.15) * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  const ey = lead ? 0.15 : 0.14;
  // the mask band right round the head, a knot behind
  w.wood(b.neck, INK, coat(head, (a) => (ey - 0.03 - 0.012 * Math.max(0, Math.cos(a))) * hu, (a) => (ey + 0.028 + 0.006 * Math.cos(a)) * hu, e, 16, 1));
  for (const x of [-1, 1]) w.wood(b.neck, INK, tube([V(0, ey * hu, -0.13 * hu), V(x * 0.05 * hu, (ey - 0.04) * hu, -0.17 * hu), V(x * 0.07 * hu, (ey - 0.1) * hu, -0.16 * hu)], (t) => (0.018 - 0.008 * t) * hu, 4, 3));
  for (const x of [-1, 1]) {
    // narrow wooden slits through the mask, a shifty look to one side
    w.wood(b.neck, MAPLE, stroke(head, F([[x * 0.02, ey], [x * 0.045, ey + 0.006], [x * 0.075, ey + 0.002]]), leaf(0.016 * hu), e * 2, rx, 8));
    w.wood(b.neck, ROUGE, blob(head, x * 0.085 * hu, (ey - 0.06) * hu, 0.02 * hu, 0.014 * hu, e * 0.7, rx));
  }
  w.wood(b.neck, ROUGE, blob(head, 0, (ey - 0.045) * hu, 0.018 * hu, 0.02 * hu, e * 1.6, rx));
  if (lead) {
    // a pencil moustache and a sly smirk
    for (const x of [-1, 1]) w.wood(b.neck, INK, stroke(head, F([[x * 0.006, ey - 0.072], [x * 0.04, ey - 0.07], [x * 0.07, ey - 0.06]]), tail(0.012 * hu), e, rx, 6));
    w.wood(b.neck, INK, stroke(head, F([[-0.035, ey - 0.1], [0.0, ey - 0.104], [0.04, ey - 0.092]]), leaf(0.01 * hu), e, rx, 6));
    // the bowler: a black dome, a curled brim, a team band
    const bow = new Profile([[0.0, 0.15], [0.02, 0.162], [0.03, 0.15], [0.05, 0.135], [0.1, 0.13], [0.15, 0.11], [0.18, 0.07], [0.195, 0]], hu);
    const bM = at(0, 0.215 * hu, -0.015 * hu, -0.1);
    w.wood(b.neck, INK, turn(bow, 12, 1), bM);
    w.put(b.neck, w.team, coat(bow, k(0.035 * hu), k(0.07 * hu), 0.005 * hu, 16, 1), bM);
  } else {
    // a gap-toothed grin
    w.wood(b.neck, INK, stroke(head, F([[-0.05, 0.075], [0.0, 0.062], [0.05, 0.075]]), leaf(0.02 * hu), e, rx, 8));
    w.wood(b.neck, IVORY, blob(head, 0.012 * hu, 0.069 * hu, 0.01 * hu, 0.007 * hu, e * 1.6, rx));
    // the flat cap: a team puff pulled forward, a walnut peak, an ivory button
    const capM = at(0, 0.215 * hu, 0.015 * hu, -0.12, 0, 0, 1.12, 0.5, 1.15);
    w.put(b.neck, w.team, ballGeo(0.165 * hu, 10), capM);
    w.wood(b.neck, IVORY, ballGeo(0.022 * hu, 6), at(0, 0.3 * hu, 0.03 * hu));
    const peak: Pt[] = Array.from({ length: 11 }, (_, j): Pt => { const a = Math.PI + (j / 10) * Math.PI; return [Math.cos(a) * 0.15 * hu, -Math.sin(a) * 0.11 * hu]; });
    w.wood(b.neck, WALNUT, plate(peak, 0.02 * hu, 0.007 * hu), at(0, 0.205 * hu, 0.12 * hu, Math.PI / 2 - 0.2));
  }
}

// ---- the money box ------------------------------------------------------------------------------------------------

function moneyBox(w: Shop, safe: TransformNode, door: TransformNode | undefined): void {
  // centred over the four fists (they meet its underside about 0.7 under the node), feet at the old feet
  const X0 = -0.28, Z0 = -0.04, W = 1.1, D = 0.6, y0 = -0.63, y1 = 0.25, cy = (y0 + y1) / 2, H = y1 - y0;
  w.put(safe, w.team, plate(roundRect(W, H, 0.06, 2), D, 0.03), at(X0, cy, Z0));
  // turned maple corner posts with beads, finials and bun feet
  const post = new Profile([[y0 - 0.09, 0], [y0 - 0.07, 0.07], [y0 + 0.0, 0.065], [y0 + 0.04, 0.078], [cy, 0.058], [y1 - 0.04, 0.078], [y1 + 0.03, 0.065], [y1 + 0.09, 0]]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) w.wood(safe, MAPLE, turn(post, 7, 1), at(X0 + sx * (W / 2 - 0.02), 0, Z0 + sz * (D / 2 - 0.02)));
  // a maple lid with a coin slot and a big brass coin half posted
  w.wood(safe, MAPLE, plate(roundRect(W - 0.06, D - 0.06, 0.05, 1), 0.05, 0.02), at(X0, y1 + 0.01, Z0, Math.PI / 2));
  w.wood(safe, INK, plate(roundRect(0.34, 0.07, 0.03, 1), 0.02, 0.008), at(X0, y1 + 0.04, Z0, Math.PI / 2));
  const coinM = at(X0, y1 + 0.1, Z0, Math.PI / 2, 0.15);
  const coin = new Profile([[-0.018, 0.15], [-0.012, 0.16], [0.012, 0.16], [0.018, 0.15]]);
  w.wood(safe, BRASS, turn(coin, 16, 1), coinM);
  w.wood(safe, WALNUT, turn(new Profile([[-0.02, 0.1], [-0.019, 0.11], [0.019, 0.11], [0.02, 0.1]]), 12, 1), coinM);
  // brass straps and a label round the back
  for (const y of [y0 + 0.12, y1 - 0.12]) w.wood(safe, BRASS, tube([V(X0 - W / 2 + 0.06, y, Z0 - D / 2), V(X0 + W / 2 - 0.06, y, Z0 - D / 2)], k(0.025), 5));
  w.wood(safe, IVORY, plate(roundRect(0.36, 0.24, 0.05, 1), 0.02, 0.008), at(X0, cy + 0.08, Z0 - D / 2 - 0.01));

  // the door, hung on the game's hinge when it has one
  const J = door ?? safe;
  const px = door ? door.position.x : 0, py = door ? door.position.y : 0, pz = door ? door.position.z : 0;
  const L = (x: number, y: number, z: number) => at(x - px, y - py, z - pz);
  const fz = Z0 + D / 2;
  const dw = W - 0.2, dh = H - 0.16, dx = X0;
  w.wood(J, IVORY, plate(roundRect(dw, dh, 0.05, 1), 0.03, 0.01), L(dx, cy, fz + 0.01));
  w.put(J, w.team, plate(roundRect(dw - 0.08, dh - 0.08, 0.04, 2), 0.03, 0.01), L(dx, cy, fz + 0.02));
  // hinge barrels on the right edge
  for (const y of [cy - dh * 0.32, cy + dh * 0.32]) w.wood(J, WALNUT, tube([V(0, -0.07, 0), V(0, 0.07, 0)], k(0.03), 8), L(dx + dw / 2 + 0.01, y, fz + 0.02));
  // the dollar sign: a brass S with a bar through it
  const sx0 = dx - 0.14, sy0 = cy + 0.06;
  const S = [[0.08, 0.1], [0.0, 0.14], [-0.08, 0.1], [-0.06, 0.03], [0.06, -0.03], [0.08, -0.1], [0.0, -0.14], [-0.08, -0.1]].map(([x, y]) => V(sx0 + x, sy0 + y, fz + 0.045));
  w.wood(J, BRASS, tube(S, k(0.024), 6, 14), L(0, 0, 0));
  w.wood(J, BRASS, tube([V(sx0, sy0 - 0.2, fz + 0.045), V(sx0, sy0 + 0.2, fz + 0.045)], k(0.016), 6), L(0, 0, 0));
  // a small brass dial and a four-spoke wheel handle
  const dial = new Profile([[0, 0.07], [0.03, 0.075], [0.045, 0.05], [0.055, 0.02], [0.06, 0]]);
  const dy = cy + 0.13, hx = dx + 0.19, hy = cy - 0.12;
  w.wood(J, BRASS, turn(dial, 12, 1), at(0, 0, 0, Math.PI / 2).multiply(L(hx, dy, fz + 0.03)));
  w.wood(J, INK, ballGeo(0.014, 6), L(hx, dy + 0.05, fz + 0.075));
  w.wood(J, WALNUT, tube([V(hx, hy, fz + 0.03), V(hx, hy, fz + 0.1)], k(0.025), 8), L(0, 0, 0));
  for (let q = 0; q < 4; q++) {
    const a = (q * Math.PI) / 2;
    w.wood(J, BRASS, tube([V(hx, hy, fz + 0.09), V(hx + Math.cos(a) * 0.11, hy + Math.sin(a) * 0.11, fz + 0.09)], k(0.022), 6), L(0, 0, 0));
  }
}

function build(ctx: DesignContext): void {
  const w = new Shop(ctx), b = ctx.body;
  const safe = find(b.root, "safe")[0];
  if (safe) moneyBox(w, safe, find(b.root, "safeDoorPivot")[0]);
  else crook(w, ctx, find(b.root, "flintlock").length > 1);
  w.finish();
}

const design: UnitDesign = { build };
export default design;
