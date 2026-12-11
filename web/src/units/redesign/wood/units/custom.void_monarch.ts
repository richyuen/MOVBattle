import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, grid, facing, turn, coat, tube, plate, at, ballGeo, Workshop, k, sides } from "../shop";

// The void sovereign (Custom, our own pre-loop Void Monarch, the summoner of Shadow Walkers): a faceless sorcerer-emperor.
// A deep ink cowl lined in team enamel with nothing inside it but two violet eyes, and over it a floating crown of seven
// ink shards tipped with brass. Three stacked capelets on his shoulders, a great cape lined in enamel sweeping to the
// floor behind, a floor-length gown banded in enamel at the hem with brass chains on its belt. In his right fist a tall
// walnut staff with a brass crescent cradling a void orb; his left hand is held open, a violet flame standing on the palm,
// the shadow he calls his walkers out of.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The game's own staff node in the right hand (scaled up; the pole runs up its +Y) */
function staffFrame(ctx: DesignContext, hand: TransformNode): { node: TransformNode; G: Matrix } {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === "staff" && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.Translation(0, 0.26 * ctx.m.s, 0) };
  const g = 1 / (node.scaling.y || 1);
  return { node, G: Matrix.Scaling(g, g, g) };
}

/** A turned wall round only part of the way (open across the front by `open` rad each side), its bottom edge wandering */
function mantle(f: Profile, open: number, lo: (a: number) => number, hi: number, inset: number, seg = 24, n = 5): Geo {
  const rows: Vector3[][] = [];
  for (let q = 0; q <= n; q++) rows.push(Array.from({ length: seg + 1 }, (_, j) => {
    const a = open + ((Math.PI * 2 - 2 * open) * j) / seg, y = lo(a) + (hi - lo(a)) * (q / n), r = f.r(y) - inset;
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  }));
  return facing(grid(rows, false), (x, _y, z) => (inset > 0 ? [-x, 0, -z] : [x, 0, z]));
}

const circle = (r: number, n = 24): Pt[] => Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });

function sovereign(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const T = b.torso, H = b.hip, N = b.neck;
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };
  const voidS: Stain = { mat: ctx.mat("wood", new Color3(0.04, 0.02, 0.07), { roughness: 0.15, emissive: new Color3(0.1, 0.03, 0.18) }), grain: 0 };

  // ---- the gown: floor length, ink, three enamel bands at the hem, a brass hem
  const drop = m.hipY - 0.03 * u;
  const gown = new Profile([[-drop, 0.32 * u], [-drop + 0.03 * u, 0.34 * u], [-drop + 0.1 * u, 0.33 * u], [-drop * 0.6, 0.26 * u], [-drop * 0.3, 0.2 * u], [0, 0.165 * u], [0.06 * u, 0.15 * u]]);
  w.put(H, w.ink, turn(gown, 28, 3));
  for (const [y0, y1] of [[0.05, 0.13], [0.17, 0.2], [0.24, 0.26]]) w.put(H, w.team, coat(gown, k(-drop + y0 * u), k(-drop + y1 * u), 0.009 * u, 28, 1));
  w.put(H, w.brass, coat(gown, k(-drop), k(-drop + 0.035 * u), 0.014 * u, 28, 1));
  // a brass belt with three short chains hanging down the front, each ending in a violet drop
  w.put(H, w.brass, coat(gown, k(0.0), k(0.045 * u), 0.014 * u, 24, 1));
  for (const x of [-0.08, 0, 0.08]) {
    const z0 = gown.r(0) + 0.016 * u;
    const pts = Array.from({ length: 5 }, (_, j) => V(x * u, -j * 0.05 * u, z0 + Math.sin(j * 0.5) * 0.01 * u));
    for (const p of pts) w.put(H, w.brass, ballGeo(0.014 * u, 6), Matrix.Translation(p.x, p.y, p.z));
    w.ball(H, glow, 0.022 * u, x * u, -0.25 * u, z0 + 0.012 * u, 8);
  }

  // ---- chest: an ink barrel under an enamel tabard, a brass clasp chain across it
  const ch = new Profile([[-0.06 * u, 0.165 * u], [0.06 * u, 0.18 * u], [0.2 * u, 0.2 * u], [top - 0.04 * u, 0.215 * u], [top + 0.02 * u, 0.18 * u], [top + 0.06 * u, 0.1 * u], [top + 0.09 * u, 0.06 * u]]);
  w.put(T, w.ink, turn(ch, 22, 3));
  w.put(T, w.team, coat(ch, k(-0.02 * u), (a) => top - (0.04 + 0.08 * Math.abs(Math.sin(a))) * u, 0.01 * u, 28, 5));
  const yoke = new Profile([[-m.shoulderX, 0.07 * u], [-m.shoulderX * 0.7, 0.085 * u], [0, 0.08 * u], [m.shoulderX * 0.7, 0.085 * u], [m.shoulderX, 0.07 * u]]);
  w.put(T, w.ink, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the cape: lined in enamel, from the shoulders sweeping down behind him to the floor, its hem cut in points
  const capeTop = top + 0.06 * u, capeLo = -drop - m.hipY + 0.06 * u;
  const capeP = new Profile([[capeLo, 0.42 * u], [capeLo * 0.6, 0.36 * u], [capeLo * 0.2, 0.29 * u], [top - 0.1 * u, 0.25 * u], [top, 0.23 * u], [capeTop, 0.16 * u], [capeTop + 0.04 * u, 0.08 * u]]);
  const capeHem = (a: number) => capeLo + 0.07 * u * Math.abs(Math.sin(a * 4)) + 0.25 * u * Math.max(0, Math.cos(a));
  w.put(T, w.ink, mantle(capeP, 70 * Math.PI / 180, capeHem, capeTop, 0));
  w.put(T, w.team, mantle(capeP, 70 * Math.PI / 180, capeHem, capeTop, 0.014 * u));
  // the clasp chain across the chest between the cape's two front edges
  const cz = ch.r(top - 0.06 * u) + 0.02 * u;
  w.put(T, w.brass, tube([V(-0.2 * u, top - 0.02 * u, cz - 0.04 * u), V(-0.08 * u, top - 0.1 * u, cz + 0.01 * u), V(0.08 * u, top - 0.1 * u, cz + 0.01 * u), V(0.2 * u, top - 0.02 * u, cz - 0.04 * u)], k(0.012 * u), 6, 10));
  for (const x of [-1, 1]) w.put(T, w.brass, turn(new Profile([[0, 0.05], [0.015, 0.055], [0.03, 0.035], [0.035, 0]], u), 12, 2), at(x * 0.2 * u, top - 0.02 * u, cz - 0.04 * u, Math.PI / 2));
  w.ball(T, glow, 0.03 * u, 0, top - 0.11 * u, cz + 0.02 * u, 8);

  // ---- three capelets stacked on the shoulders, each shorter and narrower, ink, the middle one enamel
  for (let j = 0; j < 3; j++) {
    const y0 = top - (0.18 - j * 0.05) * u, r0 = (0.3 - j * 0.03) * u;
    const cp = new Profile([[y0, r0], [y0 + 0.08 * u, r0 * 0.92], [top + 0.06 * u - j * 0.01 * u, r0 * 0.6], [top + 0.1 * u, 0.08 * u]]);
    const hemJ = (a: number) => y0 + 0.025 * u * Math.abs(Math.sin(a * 5 + j));
    w.put(T, j === 1 ? w.team : w.ink, mantle(cp, 0.35, hemJ, top + 0.08 * u, -0.004 * u * j));
  }

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.065 * u, 0.055 * u, w.ink, w.walnut, 0.075 * u);
    // wide hanging sleeves, enamel inside
    const sl = new Profile([[-m.foreArm * 0.85, 0.13 * u], [-m.foreArm * 0.7, 0.12 * u], [-m.foreArm * 0.3, 0.075 * u], [0, 0.06 * u]]);
    w.limb(s.el, m.foreArm, 0.05 * u, 0.045 * u, w.ink, w.walnut, 0.06 * u);
    w.put(s.el, w.ink, turn(sl, 16, 2));
    w.put(s.el, w.team, coat(sl, k(-m.foreArm * 0.85), k(-m.foreArm * 0.78), 0.006 * u, 16, 1));
    w.limb(s.kn, m.shin - 0.05 * u, 0.06 * u, 0.05 * u, w.ink, w.walnut, 0.064 * u);
    w.clog(s.kn, 0.1 * u, 0.17 * u, 0.1 * u, w.ink, w.walnut);
  }
  // his hands: pale grey, the right a fist round the staff, the left open with a flame on it
  const ash: Stain = { mat: ctx.mat("wood", new Color3(0.62, 0.6, 0.66), { roughness: 0.5 }), grain: 0 };
  w.fist(b.rightHand, 0.065 * u, 1, ash);
  w.ball(b.leftHand, ash, 0.06 * u, 0, -0.03 * u, 0, 10);
  for (const [x, a] of [[-0.035, -0.25], [-0.012, -0.08], [0.012, 0.08], [0.035, 0.25]] as const) {
    const b0 = V(x * u, -0.06 * u, 0.01 * u), tip = b0.add(V(Math.sin(a) * 0.08 * u, -0.08 * u, 0.03 * u));
    w.put(b.leftHand, ash, tube([b0, tip], k(0.016 * u), 6));
  }
  const fl = V(0, -0.02 * u, 0.12 * u);
  w.put(b.leftHand, glow, turn(new Profile([[0, 0.05], [0.04, 0.06], [0.1, 0.04], [0.17, 0.012], [0.2, 0]], u), 10, 2), at(fl.x, fl.y, fl.z, Math.PI / 2));
  w.put(b.leftHand, voidS, ballGeo(0.03 * u, 8), at(fl.x, fl.y, fl.z + 0.03 * u));

  // ---- the cowl: a deep hood, ink outside and enamel inside, nothing in it but dark and two violet eyes
  const hu = u * 1.05;
  const hood = new Profile([[-0.05, 0.12], [0.02, 0.18], [0.12, 0.2], [0.22, 0.19], [0.3, 0.15], [0.37, 0.07], [0.4, 0]], hu);
  const open = 0.62; // the face opening, rad each side of the front
  w.put(N, w.ink, mantle(hood, open, (a) => -0.05 * hu + 0.02 * hu * Math.cos(a), 0.39 * hu, 0, 24, 6));
  w.put(N, w.team, mantle(hood, open, (a) => -0.05 * hu + 0.02 * hu * Math.cos(a), 0.39 * hu, 0.012 * hu, 24, 6));
  // a peak drawn forward over the opening, and the hood's brass edge
  w.put(N, w.ink, tube([V(-0.12 * hu, 0.3 * hu, 0.13 * hu), V(0, 0.37 * hu, 0.2 * hu), V(0.12 * hu, 0.3 * hu, 0.13 * hu)], k(0.03 * hu), 8, 10));
  w.put(N, w.brass, tube(Array.from({ length: 13 }, (_, j) => { const t = j / 12, a = -open + 2 * open * t; const y = 0.02 * hu + Math.sin(t * Math.PI) * 0.34 * hu, r = hood.r(y) + 0.004 * hu; return V(Math.sin(a + Math.PI) * -r * Math.sin(open) / Math.sin(open), y, Math.cos(a) * r * 0.98); }), k(0.012 * hu), 5, 12));
  // the dark inside: a void-black face set back in the hood, two glowing eyes
  w.put(N, voidS, ballGeo(0.15 * hu, 14), at(0, 0.17 * hu, 0.0, 0, 0, 0, 1, 1.15, 0.9));
  for (const x of [-1, 1]) w.put(N, glow, ballGeo(0.026 * hu, 8), at(x * 0.05 * hu, 0.19 * hu, 0.13 * hu, 0, 0, 0, 1.3, 0.6, 0.6));

  // ---- the floating crown: seven ink shards in a ring over the hood, tips brass, a little apart from it
  const crownY = 0.4 * hu, crownR = 0.17 * hu;
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2, tall = (j === 0 ? 0.3 : 0.21 + 0.03 * (j % 2)) * hu;
    const M = at(Math.sin(a) * crownR, crownY, Math.cos(a) * crownR, -0.15, a, 0);
    const shard: Pt[] = [[-0.035 * hu, 0], [0.035 * hu, 0], [0.012 * hu, tall * 0.75], [0, tall], [-0.012 * hu, tall * 0.75]];
    w.put(N, w.ink, plate(shard, 0.022 * hu, 0.006 * hu), M);
    w.put(N, w.brass, plate([[-0.012 * hu, tall * 0.75], [0.012 * hu, tall * 0.75], [0, tall]], 0.026 * hu, 0.004 * hu), M);
  }
  w.put(N, glow, plate(circle(0.025 * hu, 10), 0.02 * hu, 0.006 * hu), at(0, crownY + 0.08 * hu, crownR + 0.02 * hu));

  // ---- the staff: tall walnut, brass rings, a brass crescent at the top cradling a void orb with a violet heart
  const { node: sn, G: G0 } = staffFrame(ctx, b.rightHand);
  const G = Matrix.RotationZ(-0.18).multiply(G0);
  const lo = -0.6 * u, hi = 1.05 * u;
  const rod = new Profile([[lo, 0], [lo + 0.02 * u, 0.028 * u], [0, 0.03 * u], [hi, 0.036 * u], [hi + 0.02 * u, 0.03 * u]]);
  w.put(sn, w.walnut, turn(rod, 10, 2), G);
  for (const y of [-0.45, 0.4, 0.75, 0.95]) w.put(sn, w.brass, coat(rod, k(y * u), k((y + 0.035) * u), 0.01 * u, 10, 1), G);
  // the crescent: a brass arc opening upward
  const cy = hi + 0.17 * u, cr = 0.17 * u;
  const arc = Array.from({ length: 17 }, (_, j) => { const a = Math.PI * 1.05 + (Math.PI * 0.9 * j) / 16; return V(Math.cos(a) * cr, cy + Math.sin(a) * cr, 0); });
  w.put(sn, w.brass, tube(arc, (t) => (0.035 - 0.022 * Math.abs(t - 0.5) * 2) * u, 7, 16), G);
  w.put(sn, w.brass, tube([V(0, hi, 0), V(0, cy - cr, 0)], k(0.03 * u), 8), G);
  w.put(sn, voidS, ballGeo(0.12 * u, 14), at(0, cy, 0).multiply(G));
  w.put(sn, glow, ballGeo(0.055 * u, 10), at(0, cy, 0.06 * u).multiply(G));
  w.put(sn, glow, ballGeo(0.055 * u, 10), at(0, cy, -0.06 * u).multiply(G));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 2.0, bulk: 1.2, headSize: 1.1, armLength: 1.1, legLength: 0.95 }, build: sovereign };
export default design;
