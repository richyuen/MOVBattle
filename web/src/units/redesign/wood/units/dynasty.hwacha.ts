import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, ballGeo } from "../shop";

// The rocket vase: a fat lidless ginger jar, tipped forward on a two-wheeled barrow, crammed like a bouquet with fourteen
// paper rockets on sticks, heads fanned out at the enemy, every fuse twisted into one braid that hangs off the back.
// Behind it the gunner: a stout little doll in big padded earmuffs, eyes screwed shut, reaching the lit match out at
// arm's length.
//
// The machine is a vehicle rig: the humanoid joints sit at one point, so the cart is built on `hwacha_root` and the jar
// with its rockets on `rackPivot` (tilted back 0.22, rockets fly along its +Z). The game's rocket sockets
// (`hwacha_muzzle_<row>_<col>`, `hwacha_impact_socket`) are moved onto the rocket heads.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

/** A flame tongue seen face on */
const tongue = (w0: number, h: number, lean: number): Pt[] => {
  const out: Pt[] = [];
  for (let j = 0; j <= 10; j++) { const t = j / 10, a = Math.PI * (1 - t); out.push([Math.cos(a) * w0, -Math.sin(a) * w0 * 0.8]); }
  out.push([w0 * 0.8, h * 0.3], [w0 * 0.35 + lean * 0.5, h * 0.7], [lean, h], [-w0 * 0.3 + lean * 0.4, h * 0.6], [-w0 * 0.8, h * 0.25]);
  return out;
};

function fire(w: Workshop, joint: TransformNode, M: Matrix, r: number): void {
  w.put(joint, w.flame, ballGeo(r, 10), M);
  for (const [ry, lean, hh] of [[0, 0.3, 2.6], [Math.PI / 2, -0.4, 2.0]] as const) {
    w.put(joint, w.flame, plate(tongue(r * 0.85, r * hh, r * lean), r * 0.35, r * 0.12), at(0, r * 0.2, 0, 0, ry).multiply(M));
  }
}

function circle(cx: number, cy: number, cz: number, r: number, n = 28): Vector3[] {
  return Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2; return new Vector3(cx, cy + Math.cos(a) * r, cz + Math.sin(a) * r); });
}

function machine(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const R = find(root, "hwacha_root") ?? root;
  const P = find(root, "rackPivot") ?? R;

  // ---- wheels: big spoked cart wheels, walnut tyres, an enamel ring inside the rim, brass hubs
  const AY = 0.45, AZ = -0.02, WX = 0.7;
  for (const sx of [-1, 1]) {
    const x = sx * WX;
    // (a part of its own, turned as the barrow rolls: render/unitLife.ts)
    w.part(R, "wheel", new Vector3(x, AY, AZ), {}, () => {
    w.put(R, w.walnut, tube(circle(x, AY, AZ, 0.41), k(0.045), 8));
    w.put(R, w.team, tube(circle(x, AY, AZ, 0.35), k(0.03), 6));
    const spoke = new Profile([[0.06, 0.026], [0.12, 0.032], [0.2, 0.024], [0.27, 0.028], [0.37, 0.02]]);
    for (let j = 0; j < 8; j++) w.put(R, w.maple, turn(spoke, 8, 1), at(x, AY, AZ, (j / 8) * Math.PI * 2 + 0.2));
    const hub = new Profile([[-0.1, 0.05], [-0.07, 0.085], [0.07, 0.085], [0.1, 0.05]]);
    w.put(R, w.oak, turn(hub, 14, 2), at(x, AY, AZ, 0, 0, Math.PI / 2));
    w.put(R, w.brass, coat(hub, k(sx > 0 ? 0.06 : -0.1), k(sx > 0 ? 0.1 : -0.06), 0.008, 14, 1), at(x, AY, AZ, 0, 0, Math.PI / 2));
    });
  }
  // the axle
  w.put(R, w.walnut, turn(new Profile([[-0.78, 0.04], [0.78, 0.04]]), 10, 1), at(0, AY, AZ, 0, 0, Math.PI / 2));

  // ---- the barrow: a turned stand on the axle with a lotus cup on top that holds the jar high, two long handles back to the gunner, a rest leg under each
  const cup = new Profile([[-0.04, 0.09], [0.0, 0.12], [0.06, 0.08], [0.16, 0.06], [0.25, 0.1], [0.31, 0.065], [0.38, 0.08], [0.43, 0.16], [0.5, 0.25], [0.54, 0.29], [0.56, 0.3]]);
  w.put(R, w.walnut, turn(cup, 20, 2), at(0, AY, 0.06));
  w.put(R, w.brass, coat(cup, k(0.5), k(0.53), 0.008, 20, 1), at(0, AY, 0.06));
  w.put(R, w.team, coat(cup, k(0.2), k(0.29), 0.008, 20, 1), at(0, AY, 0.06));
  for (const sx of [-1, 1]) {
    const a = new Vector3(sx * 0.3, AY - 0.02, 0.25), b0 = new Vector3(sx * 0.34, AY, -0.3), c = new Vector3(sx * 0.38, 0.62, -0.95);
    w.put(R, w.oak, tube([a, b0, c], k(0.032), 8, 10));
    // turned grips at the ends
    w.put(R, w.maple, turn(new Profile([[0, 0.04], [0.04, 0.045], [0.12, 0.04], [0.16, 0.048], [0.2, 0]]), 10, 2), at(c.x, c.y, c.z, -Math.PI / 2 - 0.35));
    // rest leg
    w.put(R, w.walnut, turn(new Profile([[0, 0.045], [0.03, 0.05], [0.12, 0.03], [0.4, 0.035], [0.56, 0.028]]), 10, 2), at(sx * 0.365, 0, -0.7));
    // cross bar between the handles
  }
  w.put(R, w.walnut, turn(new Profile([[-0.36, 0.025], [0.36, 0.025]]), 8, 1), at(0, 0.5, -0.62, 0, 0, Math.PI / 2));
  // a team pennant on a little mast off the left handle
  const fx = 0.37, fy = 0.56, fz = -0.78;
  w.put(R, w.walnut, tube([new Vector3(fx, fy, fz), new Vector3(fx, fy + 1.35, fz)], k(0.016), 6));
  w.put(R, w.team, plate([[0, 0], [0.4, -0.05], [0.28, -0.12], [0.42, -0.2], [0, -0.24]], 0.02, 0.006, (x) => 0.05 * Math.sin(x * 9)), at(fx, fy + 1.34, fz, 0, Math.PI / 2 + 0.2));
  w.ball(R, w.brass, 0.028, fx, fy + 1.37, fz);

  // ---- the jar on the rack pivot, tipped forward so its mouth faces the enemy
  const JM = at(0, 0.5, -0.08, 0.82, 0, 0, 1.55);
  const jar = new Profile([[0, 0.17], [0.02, 0.2], [0.06, 0.2], [0.13, 0.31], [0.25, 0.4], [0.37, 0.41], [0.48, 0.36], [0.58, 0.26], [0.63, 0.2], [0.68, 0.2], [0.71, 0.24], [0.75, 0.24], [0.77, 0.2]]);
  w.put(P, w.maple, turn(jar, 28, 2), JM);
  w.put(P, w.team, coat(jar, (a) => 0.09 + 0.02 * Math.sin(a * 4 + 1), (a) => 0.63 + 0.008 * Math.sin(a * 6), 0.01, 32, 7), JM);
  // an ivory cloud band round the shoulder, brass at the neck, walnut foot
  w.put(P, w.ivory, coat(jar, (a) => 0.5 + 0.018 * Math.sin(a * 8), (a) => 0.55 + 0.018 * Math.sin(a * 8 + 1.5), 0.016, 32, 2), JM);
  w.put(P, w.brass, coat(jar, k(0.62), k(0.67), 0.008, 28, 1), JM);
  w.put(P, w.walnut, coat(jar, k(0.0), k(0.05), 0.008, 28, 1), JM);
  // chips knocked off the enamel
  w.put(P, w.maple, blob(jar, 0.35, 0.3, 0.06, 0.035, 0.016, 0.4, 0.3, 2), JM);
  w.put(P, w.maple, blob(jar, -0.9, 0.2, 0.05, 0.03, 0.016, 0.4, 0.3, 5), JM);
  // a burst painted on the belly front: eight ivory rays round an ink heart, so nobody mistakes what is in the jar
  for (let j = 0; j < 8; j++) {
    const t = (j / 8) * Math.PI * 2, r0 = 0.035, r1 = j % 2 ? 0.1 : 0.14;
    w.put(P, w.ivory, stroke(jar, [[Math.cos(t) * r0, 0.3 + Math.sin(t) * r0], [Math.cos(t) * r1, 0.3 + Math.sin(t) * r1]], (q) => 0.034 * (1 - q * 0.85), 0.024, 0.4, 4), JM);
  }
  w.put(P, w.ink, blob(jar, 0, 0.3, 0.03, 0.03, 0.026, 0.4), JM);
  // ring handles on the shoulders
  for (const sx of [-1, 1]) {
    w.put(P, w.brass, tube(circle(0, 0, 0, 0.06, 18).map((v) => new Vector3(sx * 0.37 + v.z * 0.0, 0.5 + v.y, v.z)), k(0.012), 6), Matrix.RotationY(0).multiply(JM));
  }
  // the wadding in the mouth
  w.put(P, w.ink, turn(new Profile([[0.66, 0.2], [0.7, 0.2], [0.71, 0]]), 20, 1), JM);
  w.put(P, w.walnut, coat(jar, k(0.68), k(0.775), 0.006, 28, 2), JM);

  // ---- fourteen rockets in a bouquet: sticks in the jar, paper bodies and ivory noses fanned out
  const dirs: [number, number, number][] = [[0, 0, 0.95]];
  for (let j = 0; j < 5; j++) dirs.push([0.3, (j / 5) * Math.PI * 2 + 0.3, 0.88]);
  for (let j = 0; j < 8; j++) dirs.push([0.6, (j / 8) * Math.PI * 2, 0.74]);
  const tips: Vector3[] = [];
  for (const [pol, az, L] of dirs) {
    const M = at(0, 0.7, 0, pol, az).multiply(JM);
    w.put(P, w.oak, turn(new Profile([[-0.15, 0.014], [L - 0.2, 0.014]]), 6, 1), M);
    const body = new Profile([[L - 0.24, 0.04], [L - 0.23, 0.046], [L, 0.046]]);
    w.put(P, w.team, turn(body, 10, 1), M);
    w.put(P, w.ivory, coat(body, k(L - 0.13), k(L - 0.1), 0.004, 10, 1), M);
    w.put(P, w.ivory, turn(new Profile([[L, 0.048], [L + 0.03, 0.042], [L + 0.11, 0]]), 10, 2), M);
    w.put(P, w.brass, coat(body, k(L - 0.24), k(L - 0.22), 0.006, 10, 1), M);
    // a short black fuse out of the base
    w.put(P, w.ink, tube([new Vector3(0.02, L - 0.22, 0), new Vector3(0.035, L - 0.27, 0.01), new Vector3(0.03, L - 0.32, -0.01)], k(0.006), 4), M);
    tips.push(Vector3.TransformCoordinates(new Vector3(0, L + 0.11, 0), M));
  }
  // every fuse twisted into one braid, hanging out of the back of the mouth and down over the jar
  const braid: Vector3[] = [new Vector3(0, 0.74, -0.12), new Vector3(0, 0.74, -0.28), new Vector3(0, 0.6, -0.46), new Vector3(0, 0.4, -0.44), new Vector3(0.05, 0.25, -0.36)];
  w.put(P, w.ink, tube(braid, k(0.014), 6, 16), JM);
  const end = Vector3.TransformCoordinates(braid[braid.length - 1], JM);
  fire(w, P, at(end.x, end.y - 0.02, end.z, 0.22), 0.035);

  // move the game's rocket sockets onto the rocket heads
  const muzzles = (P.getChildren(undefined, true) as TransformNode[]).filter((n) => n.name.startsWith("hwacha_muzzle_"));
  muzzles.sort((a, b) => b.position.y - a.position.y || a.position.x - b.position.x);
  const byHeight = tips.slice().sort((a, b) => b.y - a.y || a.x - b.x);
  muzzles.forEach((n, j) => { const t = byHeight[j % byHeight.length]; n.position.set(t.x, t.y, t.z); });
  const impact = find(root, "hwacha_impact_socket");
  if (impact && impact.parent === P) impact.position.copyFrom(tips[0]);

  w.finish();
}

function gunner(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // a padded quilted jacket: a round barrel of a body, enamel, ivory quilting lines, a walnut belt
  const coatP = new Profile([[-0.14, 0.15], [-0.08, 0.2], [0.05, 0.22], [0.2, 0.2], [0.3, 0.15], [0.36, 0.09], [0.39, 0.05]], u);
  w.put(b.torso, w.maple, turn(coatP, 22, 3));
  w.put(b.torso, w.team, coat(coatP, (a) => (-0.125 + 0.01 * Math.sin(a * 3)) * u, (a) => (0.33 + 0.01 * Math.sin(a * 4 + 1)) * u, 0.012 * u, 26, 8));
  for (const y of [0.1, 0.22]) w.put(b.torso, w.ivory, coat(coatP, k(y * u), k((y + 0.015) * u), 0.016 * u, 22, 1));
  w.put(b.torso, w.leather, coat(coatP, k(-0.04 * u), k(0.0), 0.02 * u, 22, 1));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.12], [0.02, 0.14], [0.05, 0.12]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.7, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // on his back: a basket of spare rockets
  const bk = new Profile([[0, 0.09], [0.22, 0.1]], u);
  const bM = at(0, 0.0, -0.2 * u, -0.15);
  w.put(b.torso, w.oak, turn(bk, 14, 1), bM);
  w.put(b.torso, w.team, coat(bk, k(0.07 * u), k(0.15 * u), 0.008 * u, 14, 1), bM);
  for (const [x, z, h] of [[0.04, 0.03, 0.14], [-0.04, 0.02, 0.2], [0.0, -0.04, 0.1]]) {
    const y1 = (0.22 + h) * u;
    w.put(b.torso, w.oak, turn(new Profile([[0.15 * u, 0.008 * u], [y1, 0.008 * u]]), 5, 1), at(x * u, 0, z * u).multiply(bM));
    w.put(b.torso, w.team, turn(new Profile([[y1 - 0.08 * u, 0.026 * u], [y1, 0.026 * u], [y1 + 0.06 * u, 0]]), 10, 1), at(x * u, 0, z * u).multiply(bM));
  }

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.044 * u, w.maple, w.walnut, 0.06 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.08, 0.075], [-0.02, 0.09], [0.04, 0.07], [0.07, 0]], u), 14, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    w.limb(s.el, m.foreArm, 0.046 * u, 0.04 * u, w.maple, w.walnut, 0.05 * u);
    w.fist(s.ha, 0.06 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.06 * u, 0.05 * u, w.maple, w.walnut, 0.065 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.055 * u);
    w.put(s.kn, w.ivory, coat(sh, k(-m.shin * 0.8), k(-m.shin * 0.4), 0.012 * u, 12, 3));
    w.clog(s.kn, 0.075 * u, 0.15 * u, 0.08 * u, w.walnut, w.ink);
  }

  // head: a round bead, eyes screwed shut, teeth gritted, a little topknot
  const hu = u * 1.5;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.155], [0.15, 0.165], [0.23, 0.14], [0.3, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  // ink hair cap over the back and top
  w.put(b.neck, w.ink, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.235 : 0.08 + 0.02 * Math.sin(a * 3)) * hu, k(0.3 * hu), 0.008 * hu, 32, 5));
  w.ball(b.neck, w.ink, 0.05 * hu, 0, 0.31 * hu, -0.03 * hu, 10);
  const rx = 0.165 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // squeezed-shut eyes: > <
    w.part(b.neck, "eyes", new Vector3(0, 0.1533 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.17], [x * 0.065, 0.152], [x * 0.03, 0.138]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.105 * hu, 0.1 * hu, 0.022 * hu, 0.016 * hu, e * 0.7, rx));
  }
  // gritted teeth: an ivory bar with ink outline
  w.put(b.neck, w.ink, blob(head, 0, 0.082 * hu, 0.05 * hu, 0.022 * hu, e, rx));
  w.put(b.neck, w.ivory, blob(head, 0, 0.082 * hu, 0.04 * hu, 0.012 * hu, e * 1.6, rx));

  // big padded earmuffs on a brass band over the crown
  const band: Vector3[] = [];
  for (let j = 0; j <= 12; j++) { const a = Math.PI * (j / 12); band.push(new Vector3(-Math.cos(a) * 0.19 * hu, (0.15 + Math.sin(a) * 0.17) * hu, 0)); }
  w.put(b.neck, w.brass, tube(band, k(0.014 * hu), 6));
  const muff = new Profile([[0, 0.07], [0.02, 0.095], [0.06, 0.1], [0.09, 0.08], [0.1, 0]], hu);
  for (const sx of [-1, 1]) w.put(b.neck, w.team, turn(muff, 16, 2), at(sx * 0.15 * hu, 0.15 * hu, 0, 0, 0, -sx * Math.PI / 2));

  // the lit match on its stick, held out at arm's length
  const mh = lr[1].ha;
  const p0 = new Vector3(0, -0.02 * u, -0.06 * u), p1 = new Vector3(0, 0.22 * u, 0.42 * u);
  w.put(mh, w.walnut, tube([p0, p1], k(0.014 * u), 6));
  w.put(mh, w.ink, tube([p1, new Vector3(0, 0.25 * u, 0.47 * u), new Vector3(0, 0.24 * u, 0.5 * u)], k(0.01 * u), 5));
  fire(w, mh, at(0, 0.26 * u, 0.51 * u), 0.04 * u);

  w.finish();
}

function build(ctx: DesignContext): void {
  if (ctx.crew) gunner(ctx);
  else machine(ctx);
}

const design: UnitDesign = { build };
export default design;
