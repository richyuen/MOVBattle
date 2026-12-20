import { Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, roundRect, sides } from "../shop";

// The barrel-organ gun: a fairground street organ on a little four-wheeled handcart, its rank of brass and pewter
// organ pipes laid down flat and aimed at the enemy, every pipe a mouth. A fan-folded book of punched music cards
// feeds through the case like a belt; a flywheel with painted whirls spins on the side. Beside it the organ grinder,
// a moustached doll in an enamel waistcoat and peaked cap, turns the crank.
//
// A vehicle rig: the humanoid joints sit at one point and wobble, so the organ is built on `gatling_root` (+Z front,
// ground at y 0). The game's muzzle, smoke and impact sockets are moved onto the middle pipe's mouth.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

/** pipe layout: [x, y, length]: a low rank of five, a high rank of four, the middle pipes longest */
const PIPES: [number, number, number][] = [];
for (const [y, xs] of [[0.52, [-0.375, -0.225, -0.075, 0.075, 0.225, 0.375]], [0.73, [-0.3, -0.15, 0, 0.15, 0.3]]] as const) {
  for (const x of xs) PIPES.push([x, y, 0.72 + 0.58 * (1 - Math.abs(x) / 0.42)]);
}
const PR = 0.074;

function machine(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const R = find(root, "gatling_root") ?? root;

  // ---- the handcart: a walnut bed on four small turned wheels
  const BY = 0.32, BZ = -0.16;
  w.put(R, w.walnut, plate(roundRect(1.14, 1.36, 0.08, 2), 0.08, 0.025), at(0, BY, BZ, Math.PI / 2));
  w.put(R, w.oak, plate(roundRect(1.18, 1.4, 0.06, 2), 0.03, 0.012), at(0, BY - 0.05, BZ, Math.PI / 2));
  const disc = new Profile([[-0.045, 0.13], [-0.035, 0.155], [0.035, 0.155], [0.045, 0.13]]);
  for (const sx of [-1, 1]) for (const z of [0.32, -0.62]) {
    const x = sx * 0.6;
    w.put(R, w.walnut, turn(disc, 12, 1), at(x, 0.155, z, 0, 0, Math.PI / 2));
    w.put(R, w.brass, turn(new Profile([[0, 0.045], [0.03, 0.04], [0.05, 0]]), 10, 1), at(x + sx * 0.045, 0.155, z, 0, 0, -sx * Math.PI / 2));
  }
  for (const z of [0.32, -0.62]) w.put(R, w.walnut, turn(new Profile([[-0.6, 0.03], [0.6, 0.03]]), 8, 1), at(0, 0.155, z, 0, 0, Math.PI / 2));

  // ---- the organ case: a low arched walnut chest, enamel panels on the sides and back
  const CW = 1.1, CD = 0.78, CY0 = BY + 0.04, CH = 0.54, CZ = -0.27;
  const box = roundRect(CW, CH, 0.06, 2);
  w.put(R, w.walnut, plate(box, CD, 0.03), at(0, CY0 + CH / 2, CZ));
  // a rounded lid
  const lid = new Profile([[-CD / 2 - 0.02, 0.0], [-CD / 2, 0.07], [CD / 2, 0.07], [CD / 2 + 0.02, 0.0]]);
  w.put(R, w.walnut, turn(lid, 16, 1), at(0, CY0 + CH - 0.01, CZ, Math.PI / 2, 0, 0, CW / 0.14, 1, 1));
  w.put(R, w.team, coat(lid, k(-CD / 2 + 0.05), k(CD / 2 - 0.05), 0.008, 16, 2), at(0, CY0 + CH - 0.01, CZ, Math.PI / 2, 0, 0, CW / 0.14, 1, 1));
  for (const sx of [-1, 1]) {
    w.put(R, w.team, plate(roundRect(CD - 0.12, CH - 0.14, 0.06, 1), 0.02, 0.008), at(sx * (CW / 2 + 0.005), CY0 + CH / 2, CZ, 0, Math.PI / 2));
    w.put(R, w.ivory, plate(roundRect(CD - 0.24, 0.035, 0.014, 1), 0.02, 0.006), at(sx * (CW / 2 + 0.016), CY0 + CH / 2 + 0.12, CZ, 0, Math.PI / 2));
    w.put(R, w.ivory, plate(roundRect(CD - 0.24, 0.035, 0.014, 1), 0.02, 0.006), at(sx * (CW / 2 + 0.016), CY0 + CH / 2 - 0.12, CZ, 0, Math.PI / 2));
  }
  w.put(R, w.team, plate(roundRect(CW - 0.12, CH - 0.14, 0.06, 1), 0.02, 0.008), at(0, CY0 + CH / 2, CZ - CD / 2 - 0.005));
  // the front: enamel behind the pipes in an ivory frame
  const z0 = CZ + CD / 2;
  w.put(R, w.ivory, plate(roundRect(CW + 0.04, CH + 0.04, 0.07, 2), 0.03, 0.012), at(0, CY0 + CH / 2, z0 + 0.005));
  w.put(R, w.team, plate(roundRect(CW - 0.08, CH - 0.08, 0.05, 2), 0.03, 0.01), at(0, CY0 + CH / 2, z0 + 0.014));

  // ---- organ-front towers on the two front corners: graded upright pipes with flue mouths, a brass ball on each
  for (const sx of [-1, 1]) {
    [[0.0, 0.85], [0.12, 0.58]].forEach(([dx, h], q) => {
      const x = sx * (CW / 2 - 0.06 - dx), y0 = CY0 + CH + 0.04, r = 0.04;
      const up = new Profile([[-0.04, 0.02], [0.0, 0.025], [0.06, r], [h, r], [h + 0.01, r + 0.008]]);
      w.put(R, q === 1 ? w.pewter : w.brass, turn(up, 8, 1), at(x, y0, z0 - 0.06));
      w.put(R, w.ink, stroke(up, [[0, 0.09], [0, 0.15]], k(0.035), 0.004, r), at(x, y0, z0 - 0.06));
      w.put(R, w.ink, turn(new Profile([[h + 0.005, r - 0.005], [h + 0.012, 0]]), 12, 1), at(x, y0, z0 - 0.06));
    });
    w.ball(R, w.brass, 0.045, sx * (CW / 2 + 0.02), CY0 + CH + 0.02, z0, 8);
  }

  // a fairground arch between the tallest pipes, over the grinder's head, with a shell crest at the top
  const ay = CY0 + CH + 0.04 + 0.86, ax = CW / 2 - 0.06, az = z0 - 0.06;
  const archPts = Array.from({ length: 11 }, (_, j) => { const t = j / 10, a = Math.PI * t; return new Vector3(-Math.cos(a) * ax, ay - 0.06 + Math.sin(a) * 0.38, az); });
  w.put(R, w.team, tube(archPts, k(0.032), 8, 12));
  for (let j = 1; j < 10; j += 3) w.ball(R, w.ivory, 0.04, archPts[j].x, archPts[j].y, archPts[j].z, 6);
  const shellPts: Pt[] = Array.from({ length: 13 }, (_, j): Pt => { const a = Math.PI * (j / 12); return [Math.cos(a) * 0.2 * (1 + 0.1 * (j % 2)), Math.sin(a) * 0.17 * (1 + 0.1 * (j % 2))]; });
  w.put(R, w.team, plate([[0.2, 0], ...shellPts, [-0.2, 0]], 0.05, 0.016), at(0, ay + 0.3, az));
  w.put(R, w.ivory, plate(roundRect(0.44, 0.05, 0.02, 1), 0.06, 0.016), at(0, ay + 0.3, az));
  w.ball(R, w.brass, 0.05, 0, ay + 0.5, az, 8);

  // ---- the firing pipes: a rank of flue pipes laid down flat, mouths at the enemy
  PIPES.forEach(([x, y, L], j) => {
    const r = PR;
    const pipe = new Profile([[-0.05, 0.035], [0.0, 0.04], [0.1, r], [L - 0.04, r], [L - 0.025, r + 0.014], [L, r + 0.014]]);
    const M = at(x, y, z0, Math.PI / 2);
    w.put(R, w.brass, turn(pipe, 8, 1), M);
    // an enamel band behind the lip and the dark bore
    w.put(R, w.team, coat(pipe, k(L - 0.16), k(L - 0.07), 0.006, 8, 1), M);
    w.put(R, w.ink, turn(new Profile([[L - 0.005, r - 0.006], [L + 0.006, 0]]), 10, 1), M);
    // the flue mouth: a dark slot on top of the pipe
    w.put(R, w.ink, stroke(pipe, [[Math.PI * r, 0.14], [Math.PI * r, 0.22]], k(0.07), 0.004, r, 3), M);
  });

  // ---- the music book: a fan-folded strip of punched cards, climbing out of a stack on the left into a slot in the
  // case, and hanging out of the right side in a folded run, like a belt through a gun
  const CH0 = 0.2, A = 0.55;
  const quad = (qw: number, qh: number): Pt[] => [[qw / 2, qh / 2], [-qw / 2, qh / 2], [-qw / 2, -qh / 2], [qw / 2, -qh / 2]];
  const card = quad(0.38, CH0);
  const fold = (x: number, y0: number, z: number, n: number, side: number, seed: number) => {
    for (let j = 0; j < n; j++) {
      const M = at(x, y0 + (j + 0.5) * CH0 * Math.cos(A), z, j % 2 ? A : -A, side * Math.PI / 2);
      w.put(R, w.ivory, plate(card, 0.02, 0.006), M);
      for (let q = 0; q < 2; q++) w.put(R, w.ink, plate(quad(0.05 + ((seed + j + q) % 3) * 0.03, 0.03), 0.012, 0.004), at(-0.08 + q * 0.16, ((((seed + j) * 7 + q) % 3) - 1) * 0.035, 0.012).multiply(M));
    }
  };
  const cz = -0.36, sx0 = -(CW / 2 + 0.11);
  // the stack on a tray off the left side, and the strip climbing from it
  w.put(R, w.oak, plate(roundRect(0.44, 0.46, 0.03, 2), 0.04, 0.012), at(sx0 + 0.02, BY + 0.06, cz, Math.PI / 2));
  for (let j = 0; j < 4; j++) w.put(R, w.ivory, plate(card, 0.022, 0.006), at(sx0 - 0.02, BY + 0.09 + j * 0.03, cz, Math.PI / 2 + (j % 2 ? 0.06 : -0.06), Math.PI / 2));
  fold(sx0, BY + 0.12, cz, 3, -1, 0);
  w.put(R, w.ink, plate(roundRect(0.42, 0.05, 0.02, 1), 0.03, 0.01), at(-CW / 2 - 0.01, CY0 + CH - 0.06, cz, 0, Math.PI / 2));
  // the strip out of the right side, folded down to the bed
  fold(CW / 2 + 0.045, BY + 0.04, cz, 3, 1, 3);
  w.put(R, w.ink, plate(roundRect(0.42, 0.05, 0.02, 1), 0.03, 0.01), at(CW / 2 + 0.01, CY0 + CH - 0.06, cz, 0, Math.PI / 2));

  // ---- the crank at the back for the grinder, and a flywheel with painted whirls on the right side
  const KZ = CZ - CD / 2, KY = CY0 + 0.32;
  w.put(R, w.brass, tube([new Vector3(0, KY, KZ), new Vector3(0, KY, KZ - 0.14), new Vector3(0.16, KY - 0.08, KZ - 0.14), new Vector3(0.16, KY - 0.08, KZ - 0.18)], k(0.024), 8));
  w.put(R, w.brass, turn(new Profile([[0, 0.07], [0.03, 0.06], [0.05, 0]]), 12, 1), at(0, KY, KZ, -Math.PI / 2));
  w.put(R, w.maple, turn(new Profile([[0, 0.035], [0.03, 0.045], [0.14, 0.04], [0.17, 0.048], [0.19, 0]]), 10, 2), at(0.16, KY - 0.08, KZ - 0.17, -Math.PI / 2));
  const FX = -(CW / 2 + 0.04), FY = CY0 + 0.3, FZ = CZ + 0.36;
  const fly = new Profile([[-0.03, 0.23], [-0.02, 0.25], [0.02, 0.25], [0.03, 0.23]]);
  w.put(R, w.walnut, turn(fly, 22, 1), at(FX, FY, FZ, 0, 0, Math.PI / 2));
  for (const ph of [0, Math.PI]) {
    const sp: Vector3[] = Array.from({ length: 9 }, (_, q) => { const a = ph + (q / 8) * 1.6 * Math.PI, rr = 0.04 + (q / 8) * 0.18; return new Vector3(FX - 0.035, FY + Math.sin(a) * rr, FZ + Math.cos(a) * rr); });
    w.put(R, w.team, tube(sp, (t) => 0.012 + 0.014 * t, 5, 10));
  }
  w.ball(R, w.brass, 0.045, FX - 0.04, FY, FZ, 8);
  // its own crank handle on the rim, so the whirl reads as hand-turned
  w.put(R, w.brass, tube([new Vector3(FX - 0.02, FY, FZ), new Vector3(FX - 0.06, FY + 0.2, FZ - 0.06)], k(0.02), 6));
  w.put(R, w.maple, turn(new Profile([[0, 0.032], [0.03, 0.04], [0.12, 0.036], [0.15, 0]]), 8, 1), at(FX - 0.06, FY + 0.2, FZ - 0.06, 0, 0, Math.PI / 2));
  w.finish();

  // ---- the game's sockets onto the middle pipe's mouth
  const mid = PIPES[8];
  const mouth = new Vector3(mid[0], mid[1], z0 + mid[2]);
  find(root, "gatling_muzzle_socket")?.position.set(mouth.x, mouth.y, mouth.z + 0.04);
  find(root, "gatling_smoke_socket")?.position.set(mouth.x, mouth.y, mouth.z);
  find(root, "gatling_impact_socket")?.position.set(mouth.x, mouth.y, mouth.z - 0.06);
}

/** A cheap turned limb for parts the organ mostly hides: a walnut ball and a plain taper */
function rod(w: Workshop, joint: TransformNode, len: number, r0: number, r1: number, s: Stain): void {
  w.ball(joint, w.walnut, r0 * 1.15, 0, 0, 0, 8);
  w.put(joint, s, turn(new Profile([[-len + 0.01, r1 * 0.8], [-len * 0.85, r1], [-len * 0.4, (r0 + r1) / 2], [-r0 * 0.6, r0 * 0.85]]), 8, 1));
}

function grinder(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const top = m.shoulderY;

  // a round shirt-front under a short enamel waistcoat with brass buttons, a walnut belt
  const chest = new Profile([[-0.1, 0.14], [-0.04, 0.17], [0.08, 0.185], [0.22, 0.17], [0.32, 0.12], [0.38, 0.07], [0.42, 0.05]], u);
  w.put(b.torso, w.ivory, turn(chest, 14, 2));
  w.put(b.torso, w.team, coat(chest, (a) => (-0.09 + 0.01 * Math.sin(a * 3)) * u, (a) => (0.32 - 0.12 * Math.max(0, Math.cos(a)) ** 4) * u, 0.012 * u, 20, 4));
  for (const y of [0.05, 0.12, 0.19]) w.ball(b.torso, w.brass, 0.016 * u, 0, y * u, chest.r(y * u) + 0.012 * u, 8);
  w.put(b.torso, w.leather, coat(chest, k(-0.06 * u), k(-0.025 * u), 0.018 * u, 22, 1));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.12], [0.02, 0.14], [0.05, 0.12]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.7, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a knotted neckerchief in enamel
  w.put(b.torso, w.team, turn(new Profile([[0, 0.1], [0.03, 0.11], [0.06, 0.08]], u), 16, 2), at(0, m.torso - 0.06 * u, 0));

  for (const s of lr) {
    rod(w, s.sh, m.upperArm, 0.05 * u, 0.044 * u, w.ivory);
    rod(w, s.el, m.foreArm, 0.046 * u, 0.04 * u, w.maple);
    w.fist(s.ha, 0.06 * u, s.sx, w.maple);
    rod(w, s.hp, m.thigh, 0.062 * u, 0.052 * u, w.walnut);
    rod(w, s.kn, m.shin - 0.05 * u, 0.052 * u, 0.044 * u, w.walnut);
    w.clog(s.kn, 0.075 * u, 0.15 * u, 0.08 * u, w.leather, w.ink);
  }

  // head: a round bead, eyes shut in the music, a great walnut moustache
  const hu = u * 1.45;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.155], [0.15, 0.165], [0.23, 0.14], [0.3, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 16, 2));
  const rx = 0.165 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.part(b.neck, "eyes", new Vector3(0, 0.146 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.06, 0.138], [x * 0.09, 0.15]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.185], [x * 0.065, 0.195], [x * 0.1, 0.185]]), leaf(0.014 * hu), e, rx, 8));
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.0, 0.1], [x * 0.06, 0.102], [x * 0.12, 0.075], [x * 0.15, 0.1]]), tail(0.05 * hu), e * 1.6, rx, 14));
    w.put(b.neck, w.rouge, blob(head, x * 0.105 * hu, 0.125 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.122 * hu, 0.02 * hu, 0.02 * hu, e * 1.6, rx));
  w.put(b.neck, w.ink, stroke(head, F([[-0.025, 0.055], [0, 0.045], [0.025, 0.055]]), leaf(0.014 * hu), e, rx, 6));
  // a peaked cap in enamel with a walnut peak
  const cap = new Profile([[0, 0.17], [0.03, 0.185], [0.07, 0.18], [0.1, 0.13], [0.11, 0]], hu);
  const capM = at(0, 0.22 * hu, -0.01 * hu, -0.12);
  w.put(b.neck, w.team, turn(cap, 16, 2), capM);
  w.put(b.neck, w.ivory, coat(cap, k(0.005 * hu), k(0.03 * hu), 0.005 * hu, 16, 1), capM);
  w.put(b.neck, w.walnut, plate(Array.from({ length: 11 }, (_, j): Pt => { const a = Math.PI * (j / 10); return [Math.cos(a) * 0.15 * hu, Math.sin(a) * 0.12 * hu]; }), 0.02 * hu, 0.007 * hu), at(0, 0.235 * hu, 0.1 * hu, Math.PI / 2 - 0.15));
  w.finish();
}

function build(ctx: DesignContext): void {
  if (ctx.crew) grinder(ctx);
  else machine(ctx);
}

const design: UnitDesign = { build };
export default design;
