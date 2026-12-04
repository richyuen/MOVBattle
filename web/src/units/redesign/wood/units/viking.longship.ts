import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { ArticulatedBody } from "../../../bodyBuilder";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, type Geo, Profile, turn, coat, tube, plate, stroke, blob, at, held, grid, facing, Workshop, k, leaf, tail } from "../shop";

// The gravy boat: the great glazed sauce boat off the jarl's feast table, launched to war. A long enamel-glazed bowl
// with a pouring spout for a prow and a crockery handle at the stern, a striped square sail on a peg mast, three
// little basin-helmeted peg dolls at the oars. Under it two circus strongmen in striped singlets and champion's
// belts hold the whole thing up over their heads, waxed moustaches bristling, ready to heave it at the enemy.
//
// A vehicle rig: the boat hangs on `longship_ship` (scaled 1.8, it is heaved and thrown), the strongmen on the
// carriers' own joints, each rower on his own body and oar (the game lifts them out of the boat when it lands).

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

interface Crewman { body: ArticulatedBody; oar?: TransformNode; landed?: boolean }

function limbSides(b: ArticulatedBody) {
  return [
    { sh: b.leftShoulder, el: b.leftElbow, ha: b.leftHand, hp: b.leftHip, kn: b.leftKnee, sx: Math.sign(b.leftShoulder.position.x) || -1 },
    { sh: b.rightShoulder, el: b.rightElbow, ha: b.rightHand, hp: b.rightHip, kn: b.rightKnee, sx: Math.sign(b.rightShoulder.position.x) || 1 },
  ];
}

/** A turned limb hanging from its joint, with an optional walnut ball at the joint */
function limb(w: Workshop, j: TransformNode, len: number, r0: number, r1: number, s: Stain, ball: Stain | null, br: number, bulge = 1): Profile {
  if (ball) w.ball(j, ball, br, 0, 0, 0, 10);
  const f = new Profile([
    [-len + r1 * 0.2, r1 * 0.75], [-len + r1 * 0.9, r1], [-len * 0.62, (r0 + r1) * 0.5], [-len * 0.38, r0 * bulge], [-len * 0.15, r0 * 0.95], [-br * 0.4, r0 * 0.75],
  ]);
  w.put(j, s, turn(f, 10, 2));
  return f;
}

// ---- the boat ------------------------------------------------------------------------------------------------------

const S = 1.8; // longship_ship's own scale; the boat is drawn in metres and shrunk back into it
const HL = 2.05, HW = 0.92, BOT = 0.34, RIM = 1.16, DECK = 0.54;
const rimY = (a: number) => RIM + 0.62 * Math.pow(Math.max(0, Math.sin(a)), 10);
const bellyX = (t: number) => 0.4 + 0.6 * Math.pow(Math.sin(Math.min(1, t * 1.25) * Math.PI / 2), 0.7);
const bellyZ = (t: number) => 0.74 + 0.26 * Math.pow(Math.sin(Math.min(1, t * 1.4) * Math.PI / 2), 0.8);
const sp = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);

/** A point on the bowl: a = round the plan (+Z the spout), t = up from the foot (0) to the rim (1), off = out from the glaze */
function hullPt(a: number, t: number, off = 0): Vector3 {
  const s = Math.sin(a), c = Math.cos(a);
  const front = Math.max(0, s), pinch = Math.pow(front, 6) * t * t;
  const x = (HW * bellyX(t) * (1 - 0.25 * front * front - 0.45 * pinch) + off) * sp(c, 0.8);
  const z = (HL * bellyZ(t) * (1 + 0.36 * Math.pow(t, 3) * Math.pow(front, 4)) + off) * s;
  return V(x, BOT + (rimY(a) - BOT) * t, z);
}

function band(t0: (a: number) => number, t1: (a: number) => number, off: number, seg = 40, n = 8, inward = false): Geo {
  const rows: Vector3[][] = [];
  for (let q = 0; q <= n; q++) rows.push(Array.from({ length: seg }, (_, j) => { const a = (j / seg) * Math.PI * 2; return hullPt(a, t0(a) + (t1(a) - t0(a)) * (q / n), off); }));
  return facing(grid(rows, true), (x, _y, z) => (inward ? [-x, 0, -z] : [x, 0, z]));
}

function boat(w: Workshop, ship: TransformNode): void {
  const inv = Matrix.Scaling(1 / S, 1 / S, 1 / S);
  const put = (s: Stain, g: Geo, m: Matrix = Matrix.Identity()) => w.put(ship, s, g, m.multiply(inv));

  // the bowl: bare maple under the glaze, the glaze dipped over the upper part with a wandering edge
  const outer = band(k(0), k(1), 0, 40, 10);
  put(w.maple, outer);
  put(w.maple, facing(grid([Array.from({ length: 40 }, () => V(0, BOT, 0)), Array.from({ length: 40 }, (_, j) => hullPt((j / 40) * Math.PI * 2, 0))], true), () => [0, -1, 0]));
  put(w.team, band((a) => 0.3 + 0.05 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 11), k(0.86), 0.014, 48, 8));
  put(w.ivory, band(k(0.86), k(1), 0.014, 40, 2));
  // glaze chipped off the flank
  // the inside: ivory glaze, a walnut deck
  const td = (DECK - BOT) / (RIM - BOT);
  put(w.ivory, band(k(td), k(1), -0.05, 40, 6, true));
  put(w.walnut, facing(grid([Array.from({ length: 40 }, () => V(0, DECK, 0)), Array.from({ length: 40 }, (_, j) => hullPt((j / 40) * Math.PI * 2, td, -0.05))], true), () => [0, 1, 0]));
  // a rolled ivory lip
  const lip = Array.from({ length: 49 }, (_, j) => hullPt((j / 48) * Math.PI * 2, 1, -0.022));
  put(w.ivory, tube(lip, k(0.04), 7));
  // the turned foot the strongmen grip
  const footAt = (y: number, g: number) => Array.from({ length: 41 }, (_, j) => { const a = (j / 40) * Math.PI * 2; return V(sp(Math.cos(a), 0.4) * (0.36 + g), y, 0.25 + sp(Math.sin(a), 0.4) * (1.2 + g)); });
  // a deep turned pedestal under the bowl: the strongmen grip its rim
  const wall = (g: number, out: boolean) => facing(grid([BOT - 0.2, BOT - 0.1, BOT + 0.02].map((y) => footAt(y, g).slice(0, 40)), true), (x, _y, z) => (out ? [x, 0, z - 0.25] : [-x, 0, 0.25 - z]));
  put(w.walnut, wall(0, true));
  put(w.walnut, wall(-0.03, false));
  put(w.walnut, tube(footAt(BOT + 0.01, 0.01), k(0.06), 8));
  put(w.brass, tube(footAt(BOT - 0.2, 0), k(0.045), 6));

  // brass oar ports down each flank, a walnut plug in each
  for (const sx of [-1, 1]) for (const a0 of [-0.75, 0.0, 0.7]) {
    const a = sx > 0 ? a0 : Math.PI - a0, p = hullPt(a, 0.68, 0.01), q = hullPt(a, 0.68, 0.06);
    const ring: Vector3[] = Array.from({ length: 13 }, (_, j) => { const r = (j / 12) * Math.PI * 2, n = q.subtract(p).normalize(), t = Vector3.Cross(n, Vector3.Up()).normalize(); return p.add(t.scale(Math.cos(r) * 0.09)).add(V(0, Math.sin(r) * 0.09, 0)); });
    put(w.brass, tube(ring, k(0.025), 6));
    put(w.ink, tube([p.add(q.subtract(p).scale(-0.2)), p.add(q.subtract(p).scale(0.3))], k(0.07), 10));
  }

  // the crockery handle at the stern: a fat D loop with a thumb rest
  const back = hullPt(-Math.PI / 2, 1, 0), low = hullPt(-Math.PI / 2, 0.38, 0);
  const handle = [back.add(V(0, -0.08, 0.12)), back.add(V(0, 0.12, -0.25)), back.add(V(0, 0.02, -0.72)), back.add(V(0, -0.36, -0.82)), low.add(V(0, 0.12, -0.42)), low.add(V(0, 0, 0.1))];
  put(w.team, tube(handle, k(0.11), 10, 22));
  w.put(ship, w.brass, turn(new Profile([[0, 0.12], [0.05, 0.13], [0.1, 0.06], [0.12, 0]]), 12, 2), at(0, back.y + 0.2, back.z - 0.32, -0.3).multiply(inv));


  // the peg mast, a striped square sail bellied by the wind, a brass knob on top
  const MZ = 0.6, SB = 2.0, ST = 3.35, SW = 1.25;
  put(w.walnut, turn(new Profile([[DECK, 0.07], [DECK + 0.1, 0.085], [DECK + 0.16, 0.06], [ST + 0.25, 0.045], [ST + 0.3, 0.03]]), 10, 2), at(0, 0, MZ));
  w.ball(ship, w.brass, 0.1 / S, 0, (ST + 0.38) / S, MZ / S, 10);
  put(w.walnut, tube(line2(V(-SW - 0.12, ST + 0.03, MZ + 0.06), V(SW + 0.12, ST + 0.03, MZ + 0.06)), k(0.05), 8));
  for (const sx of [-1, 1]) w.ball(ship, w.brass, 0.065 / S, (sx * (SW + 0.12)) / S, (ST + 0.03) / S, (MZ + 0.06) / S, 8);
  const belly2 = (x: number, y: number) => 0.32 * (1 - (x / SW) ** 2 * 0.7) * Math.sin(Math.max(0, Math.min(1, (ST - y) / (ST - SB))) * Math.PI * 0.85);
  // the sail in vertical cloths, team and ivory, each a thin bellied slab
  const SZ = MZ + 0.12, h = 0.022;
  const cloth = (x0: number, x1: number): Geo => {
    const nx = 3, ny = 6, sag = (x: number) => SB - 0.07 * Math.cos((x / SW) * Math.PI / 2);
    const P = (ix: number, iy: number, d: number) => { const x = x0 + ((x1 - x0) * ix) / nx, y = sag(x) + ((ST - sag(x)) * iy) / ny; return V(x, y, SZ + belly2(x, y) + d); };
    const side = (d: number) => facing(grid(Array.from({ length: ny + 1 }, (_, iy) => Array.from({ length: nx + 1 }, (_, ix) => P(ix, iy, d))), false), () => [0, 0, d]);
    const f = side(h), bk = side(-h), off = f.p.length / 3;
    const g: Geo = { p: [...f.p, ...bk.p], i: [...f.i, ...bk.i.map((q) => q + off)] };
    return g;
  };
  const cuts = [-SW, -0.78, -0.5, -0.14, 0.14, 0.5, 0.78, SW];
  for (let j = 0; j < cuts.length - 1; j++) put(j % 2 ? w.ivory : w.team, cloth(cuts[j], cuts[j + 1]));
  // a brass-bound hem along the foot of the sail
  put(w.walnut, tube(Array.from({ length: 13 }, (_, j) => { const x = -SW + (2 * SW * j) / 12, y = SB - 0.07 * Math.cos((x / SW) * Math.PI / 2); return V(x, y, SZ + belly2(x, y)); }), k(0.03), 6));
  // sheets: the sail's lower corners tied down to the rim
  for (const sx of [-1, 1]) {
    const c0 = V(sx * SW, SB + 0.02, MZ + 0.12 + belly2(sx * SW, SB)), r0 = hullPt(sx > 0 ? 0.25 : Math.PI - 0.25, 1, -0.02);
    put(w.leather, tube([c0, r0], k(0.02), 5));
  }
}

const line2 = (a: Vector3, b: Vector3) => [a, b];

// ---- the strongmen who carry it ------------------------------------------------------------------------------------

function strongman(w: Workshop, b: ArticulatedBody, flip: number): void {
  const neckY = b.neck.position.y, shY = b.leftShoulder.position.y, shX = Math.abs(b.leftShoulder.position.x);
  const ua = Math.abs(b.leftElbow.position.y), fa = Math.abs(b.leftHand.position.y), th = Math.abs(b.leftKnee.position.y);
  const shin = b.hip.position.y + b.leftHip.position.y - th;

  // barrel chest in a striped singlet, a brass champion's belt
  const chest = new Profile([[-0.07, 0.165], [0.0, 0.18], [0.14, 0.2], [shY - 0.06, 0.235], [shY + 0.02, 0.2], [neckY - 0.02, 0.12], [neckY + 0.02, 0.07]]);
  w.put(b.torso, w.maple, turn(chest, 22, 3));
  const scoop = (a: number) => shY - 0.075 - 0.07 * Math.pow(Math.abs(Math.cos(a)), 2);
  w.put(b.torso, w.team, coat(chest, k(-0.04), scoop, 0.01, 28, 7));
  for (const y of [0.1, 0.22]) w.put(b.torso, w.ivory, coat(chest, (a) => y + 0.006 * Math.sin(a * 3), (a) => y + 0.05 + 0.006 * Math.sin(a * 3), 0.016, 26, 2));
  w.put(b.torso, w.brass, coat(chest, k(-0.07), k(0.0), 0.022, 24, 2));
  w.put(b.torso, w.brass, plate([[-0.08, -0.06], [0.08, -0.06], [0.1, 0], [0.08, 0.06], [-0.08, 0.06], [-0.1, 0]], 0.03, 0.01), at(0, -0.035, chest.r(-0.035) + 0.03));
  // singlet straps over the shoulders
  for (const sx of [-1, 1]) {
    const pts = [V(sx * 0.09, scoop(0) - 0.01, chest.r(scoop(0)) - 0.0), V(sx * 0.13, shY + 0.04, 0.09), V(sx * 0.13, shY + 0.05, -0.06), V(sx * 0.09, scoop(Math.PI) - 0.01, -chest.r(scoop(Math.PI)))];
    w.put(b.torso, w.team, tube(pts, k(0.03), 6, 10));
  }
  w.put(b.torso, w.maple, turn(new Profile([[-shX, 0.06], [-shX * 0.6, 0.075], [shX * 0.6, 0.075], [shX, 0.06]]), 12, 2), at(0, shY, 0, 0, 0, Math.PI / 2));
  // team trunks
  w.put(b.hip, w.team, turn(new Profile([[-0.15, 0.0], [-0.14, 0.12], [-0.06, 0.175], [0.02, 0.18], [0.06, 0.16]]), 18, 2));

  for (const s of limbSides(b)) {
    // great bulging arms, raised to hold the boat
    limb(w, s.sh, ua, 0.08, 0.062, w.maple, w.walnut, 0.085, 1.25);
    limb(w, s.el, fa, 0.068, 0.058, w.maple, w.walnut, 0.068, 1.1);
    w.put(s.ha, w.maple, turn(new Profile([[-0.08, 0], [-0.045, 0.07], [0, 0.082], [0.05, 0.07], [0.08, 0.05], [0.1, 0]]), 10, 2), at(0, -0.04, 0));
    // striped tights
    limb(w, s.hp, th, 0.095, 0.075, w.team, w.walnut, 0.09);
    limb(w, s.kn, shin - 0.07, 0.072, 0.058, w.maple, w.walnut, 0.07);
    // laced walnut boots
    const boot = new Profile([[0, 1], [0.35, 0.98], [0.75, 0.7], [1, 0]]);
    w.put(s.kn, w.walnut, turn(boot, 12, 2), at(0, -shin + 0.06, 0.03, Math.PI / 2, 0, 0, 0.085, 0.2, 0.1).multiply(Matrix.Translation(0, 0, 0)));
    w.put(s.kn, w.walnut, turn(new Profile([[-shin + 0.02, 0.08], [-shin + 0.14, 0.078], [-shin + 0.18, 0.068]]), 10, 1));
  }

  // head: a shaved bead, waxed handlebar moustache, a kiss curl, gritted with effort
  const hh = 0.28;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.09], [0.07, 0.125], [0.15, 0.13], [0.22, 0.11], [hh, 0]]);
  w.put(b.neck, w.maple, turn(head, 20, 3));
  const rx = 0.125, e = 0.006;
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, [[x * 0.015, 0.17], [x * 0.05, 0.16], [x * 0.095, 0.172]], leaf(0.028), e, rx, 8));
    w.put(b.neck, w.ink, stroke(head, [[x * 0.025, 0.138], [x * 0.05, 0.132], [x * 0.075, 0.138]], leaf(0.014), e, rx, 6));
    w.put(b.neck, w.rouge, blob(head, x * 0.085, 0.1, 0.024, 0.018, e * 0.7, rx));
    // the handlebar: out along the lip, then curled up in a tight ring
    const m0 = new Vector3(x * 0.01, 0.085, head.r(0.085) + 0.012);
    const pts = [m0, m0.add(V(x * 0.05, 0.004, -0.01)), m0.add(V(x * 0.1, 0.02, -0.04)), m0.add(V(x * 0.135, 0.06, -0.05)), m0.add(V(x * 0.115, 0.085, -0.045)), m0.add(V(x * 0.095, 0.065, -0.04))];
    w.put(b.neck, w.walnut, tube(pts, (t) => 0.02 * (1 - t * 0.6), 6, 14));
    w.put(b.neck, w.maple, turn(new Profile([[0, 0.028], [0.02, 0.032], [0.035, 0]]), 8, 1), at(x * 0.125, 0.13, -0.005, 0, 0, -x * Math.PI / 2));
  }
  w.put(b.neck, w.ink, stroke(head, [[-0.035, 0.062], [0, 0.058], [0.035, 0.062]], leaf(0.014), e, rx, 6));
  w.put(b.neck, w.rouge, blob(head, 0, 0.11, 0.02, 0.02, e * 1.6, rx));
  // the kiss curl on the brow
  const cy = 0.215, cz = head.r(cy) + 0.004;
  w.put(b.neck, w.walnut, tube(Array.from({ length: 9 }, (_, j) => { const a = (j / 8) * Math.PI * 1.6, r = 0.03 * (1 - j / 12); return V(flip * Math.cos(a) * r * 0.9, cy + 0.02 + Math.sin(a) * r, cz + 0.004 - (Math.abs(Math.cos(a) * r) * 0.2)); }), (t) => 0.011 * (1 - t * 0.5), 5));
}

// ---- the rowers ----------------------------------------------------------------------------------------------------

function rower(w: Workshop, b: ArticulatedBody, oar: TransformNode | undefined): void {
  const neckY = b.neck.position.y, shY = b.leftShoulder.position.y, shX = Math.abs(b.leftShoulder.position.x);
  const ua = Math.abs(b.leftElbow.position.y), fa = Math.abs(b.leftHand.position.y), th = Math.abs(b.leftKnee.position.y);
  const shin = b.hip.position.y + b.leftHip.position.y - th;
  // a peg-doll body: enamel smock, walnut belt
  const body = new Profile([[-0.05, 0.07], [0.0, 0.08], [0.09, 0.078], [shY, 0.07], [neckY - 0.01, 0.04], [neckY + 0.01, 0.025]]);
  w.put(b.torso, w.team, turn(body, 14, 2));
  w.put(b.torso, w.walnut, coat(body, k(-0.005), k(0.02), 0.006, 14, 1));
  w.put(b.torso, w.walnut, turn(new Profile([[-shX, 0.025], [shX, 0.025]]), 8, 1), at(0, shY, 0, 0, 0, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.06, 0.0], [-0.045, 0.06], [0.0, 0.075], [0.02, 0.07]]), 12, 2));
  for (const s of limbSides(b)) {
    limb(w, s.sh, ua, 0.034, 0.03, w.team, null, 0.034);
    w.ball(s.sh, w.team, 0.036, 0, 0, 0, 8);
    limb(w, s.el, fa, 0.028, 0.025, w.maple, null, 0.028);
    w.ball(s.el, w.maple, 0.029, 0, 0, 0, 8);
    w.put(s.ha, w.maple, turn(new Profile([[-0.035, 0], [-0.02, 0.03], [0, 0.036], [0.025, 0.03], [0.04, 0]]), 8, 2), at(0, -0.01, 0));
    limb(w, s.hp, th, 0.042, 0.034, w.walnut, null, 0.04);
    w.ball(s.hp, w.walnut, 0.04, 0, 0, 0, 8);
    limb(w, s.kn, shin - 0.03, 0.033, 0.028, w.walnut, w.walnut, 0.04);
    w.put(s.kn, w.walnut, turn(new Profile([[0, 1], [0.4, 0.95], [0.8, 0.6], [1, 0]]), 10, 2), at(0, -shin + 0.025, 0.015, Math.PI / 2, 0, 0, 0.04, 0.085, 0.05));
  }
  // a big round head under a brass pudding-basin helmet with a nose guard
  const head = new Profile([[-0.01, 0.03], [0.01, 0.06], [0.05, 0.088], [0.1, 0.09], [0.15, 0.072], [0.19, 0]]);
  w.put(b.neck, w.maple, turn(head, 16, 2));
  const rx = 0.09, e = 0.004;
  for (const x of [-1, 1]) w.put(b.neck, w.ink, stroke(head, [[x * 0.018, 0.098], [x * 0.032, 0.1], [x * 0.046, 0.097]], leaf(0.014), e, rx, 5));
  w.put(b.neck, w.ink, blob(head, 0, 0.055, 0.012, 0.014, e, rx));
  const basin = new Profile([[0, 0.104], [0.01, 0.106], [0.05, 0.096], [0.08, 0.07], [0.1, 0.03], [0.105, 0]]);
  const bm = at(0, 0.11, -0.005, -0.12);
  w.put(b.neck, w.brass, turn(basin, 16, 2), bm);
  w.put(b.neck, w.brass, plate([[-0.012, 0], [0.012, 0], [0.008, -0.06], [-0.008, -0.06]], 0.012, 0.004), at(0, 0.118, head.r(0.1) + 0.012));
  w.put(b.neck, w.brass, turn(new Profile([[0.0, 0.015], [0.02, 0.018], [0.035, 0]]), 8, 1), at(0, 0.21, -0.02));

  // the oar: a maple loom with an enamel blade
  if (oar) {
    w.put(oar, w.maple, turn(new Profile([[-0.16, 0], [-0.15, 0.024], [-0.05, 0.026], [0.0, 0.02], [1.32, 0.018], [1.36, 0.012]]), 8, 2), held(0, 0));
    const blade: Pt[] = [[0, 1.22], [0.05, 1.3], [0.07, 1.45], [0.065, 1.62], [0, 1.68], [-0.065, 1.62], [-0.07, 1.45], [-0.05, 1.3]];
    w.put(oar, w.team, plate(blade, 0.02, 0.006), held(0, 0, Math.PI / 2));
  }
}

function build(ctx: DesignContext): void {
  if (ctx.crew) return;
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const md = (root.metadata ?? {}) as { longshipRig?: { ship?: TransformNode; carriers?: ArticulatedBody[] }; longshipCrew?: Crewman[] };
  const ship = md.longshipRig?.ship ?? root;
  boat(w, ship);
  (md.longshipRig?.carriers ?? []).forEach((c, j) => strongman(w, c, j ? 1 : -1));
  for (const c of md.longshipCrew ?? []) rower(w, c.body, c.oar);
  w.finish();
}

const design: UnitDesign = { build };
export default design;
