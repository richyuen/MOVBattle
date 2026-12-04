import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides, ballGeo } from "../shop";

// The deadeye: the buzzard. A scrawny desert vulture in a team-enamel duster whose layers are his own feathers, cut
// into ragged scallops and long flight-feather points at the hem, a bare wrinkled neck craned forward out of an ivory
// ruff so his eye sits right behind the sight: he waits, and he does not miss. A hooked ivory beak, one eye screwed
// shut, a tall dented hat with a wide curled brim, thin bird legs on splayed talons with brass spurs. He holds a buffalo
// gun longer than he is tall, always shouldered and aimed: a pale steel octagon barrel, a long brass telescope sight
// with team bands, an oak stock with a team inlay, gripped in both fists.
// The gun, the arms and the head are all built on the torso, laid along the line the game aims its own rifle when he
// fires, so the gun stays at his shoulder and in both fists in every pose, and the eye stays on the sight.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A frame at o whose +Y is `up` and +Z is toward `fwd` */
function frame(o: Vector3, up: Vector3, fwd: Vector3): Matrix {
  const y = Vector3.Normalize(up), x = Vector3.Normalize(Vector3.Cross(y, fwd)), z = Vector3.Cross(x, y);
  return Matrix.FromValues(x.x, x.y, x.z, 0, y.x, y.y, y.z, 0, z.x, z.y, z.z, 0, o.x, o.y, o.z, 1);
}

/** Scallops round a turned part: `n` points hanging `d` below `y` */
const scallop = (y: number, d: number, n: number, ph = 0) => (a: number) => y - d * Math.pow(Math.abs(Math.cos((n * a) / 2 + ph)), 0.7);

/** A turned limb from a to b on one joint, like Workshop.limb: a walnut ball with a brass pin, swell, bead, taper */
function seg(w: Workshop, j: Parameters<Workshop["put"]>[0], s: Stain, a: Vector3, b: Vector3, r0: number, r1: number, ballR: number) {
  const d = a.subtract(b), len = d.length();
  const M = frame(a, d, Math.abs(d.normalizeToNew().z) > 0.9 ? V(0, 1, 0) : V(0, 0, 1));
  w.put(j, w.walnut, ballGeo(ballR, 10), M);
  w.put(j, w.brass, turn(new Profile([[-ballR * 1.12, 0], [-ballR * 0.98, ballR * 0.3], [ballR * 0.98, ballR * 0.3], [ballR * 1.12, 0]]), 8, 1), at(0, 0, 0, 0, 0, Math.PI / 2).multiply(M));
  const f = new Profile([
    [-len + r1 * 0.45, r1 * 0.62], [-len + r1 * 0.8, r1 * 0.95], [-len + r1 * 1.25, r1 * 0.98], [-len + r1 * 1.45, r1 * 0.74],
    [-len * 0.45, (r0 + r1) * 0.5], [-len * 0.28, r0 * 0.98], [-ballR * 0.72, r0 * 0.72], [-ballR * 0.5, r0 * 0.6],
  ]);
  w.put(j, s, turn(f, 10, 2), M);
  w.put(j, w.walnut, coat(f, k(-len * 0.35), k(-len * 0.31), 0.005 * w.u, 12, 1), M);
  return { f, M, len };
}

/** Elbow for a two-bone arm from shoulder s to hand h, bending toward `pole`; stretches when out of reach */
function elbow(s: Vector3, h: Vector3, a: number, b: number, pole: Vector3): Vector3 {
  const d = h.subtract(s), L = d.length(), n = d.scale(1 / L);
  const g = Math.max(1, L / ((a + b) * 0.97));
  a *= g; b *= g;
  const along = (a * a - b * b + L * L) / (2 * L), hgt = Math.sqrt(Math.max(0, a * a - along * along));
  const p = pole.subtract(n.scale(Vector3.Dot(pole, n))).normalize();
  return s.add(n.scale(along)).add(p.scale(hgt));
}

function buzzard(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  const T = b.torso;

  // ---- the duster of feathers: a walnut body under three scalloped team layers, long flight feathers at the hem ----
  const body = new Profile([[-0.27, 0.135], [-0.2, 0.16], [-0.05, 0.152], [0.12, 0.155], [0.3, 0.195], [0.38, 0.17], [0.43, 0.11], [0.46, 0.05]], u);
  w.put(T, w.walnut, turn(body, 20, 3));
  w.put(T, w.team, coat(body, scallop(-0.25 * u, 0.13 * u, 12), k(0.06 * u), 0.012 * u, 36, 2));
  w.put(T, w.team, coat(body, scallop(0.0, 0.085 * u, 10, 0.3), k(0.27 * u), 0.024 * u, 30, 2));
  w.put(T, w.team, coat(body, scallop(0.21 * u, 0.07 * u, 8), k(0.44 * u), 0.036 * u, 24, 2));
  // a dark rim under each upper layer, so the scallops read as feathers
  w.put(T, w.walnut, coat(body, scallop(-0.016 * u, 0.085 * u, 10, 0.3), k(0.06 * u), 0.019 * u, 30, 2));
  w.put(T, w.walnut, coat(body, scallop(0.194 * u, 0.07 * u, 8), k(0.27 * u), 0.031 * u, 24, 2));
  // a fan of walnut tail feathers sticking out behind, under the hem
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.045 * u, wd = 0.038 * u;
    const root = V(x, -0.16 * u, -0.08 * u), tipP = V(x * 2.6, -0.4 * u, -0.38 * u);
    const L = Vector3.Distance(root, tipP), M = frame(root, root.subtract(tipP), V(0, -1, -0.3));
    const leafPts: Pt[] = [];
    for (let q = 0; q <= 5; q++) { const t = q / 5; leafPts.push([wd * Math.sin(Math.PI * (0.15 + 0.85 * t)), -L * t]); }
    for (let q = 4; q >= 1; q--) { const t = q / 5; leafPts.push([-wd * Math.sin(Math.PI * (0.15 + 0.85 * t)), -L * t]); }
    w.put(T, j % 2 ? w.ink : w.walnut, plate(leafPts, 0.014 * u, 0.005 * u, (xx) => -(xx * xx) / (0.4 * u)), M);
  }
  // walnut quills down the middle of the long hem feathers
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2, r = 0.15 * u;
    w.put(T, w.walnut, tube([V(Math.sin(a) * r, -0.16 * u, Math.cos(a) * r), V(Math.sin(a) * (r + 0.004 * u), -0.34 * u, Math.cos(a) * (r + 0.004 * u))], (t) => (0.01 - 0.006 * t) * u, 4));
  }
  // a low ivory ruff round the base of the neck
  const ruff = new Profile([[0.39, 0.08], [0.41, 0.115], [0.45, 0.1], [0.47, 0.06]], u);
  w.put(T, w.ivory, turn(ruff, 18, 2));
  w.put(T, w.ivory, coat(ruff, scallop(0.405 * u, 0.035 * u, 9), k(0.44 * u), 0.01 * u, 36, 2));
  // a leather bandolier with brass cartridges over the feathers
  const rx = 0.17 * u;
  for (const back of [0, Math.PI * rx]) w.put(T, w.leather, stroke(body, [[back - 0.13 * u, 0.36 * u], [back, 0.15 * u], [back + 0.12 * u, -0.06 * u]], k(0.04 * u), 0.05 * u, rx, 12));
  for (let q = 0; q < 5; q++) {
    const t = 0.15 + q * 0.16, x = (-0.13 + 0.25 * t) * u, y = (0.36 - 0.42 * t) * u, a = x / rx, r = body.r(y) + 0.062 * u;
    w.put(T, w.brass, turn(new Profile([[-0.022, 0.008], [0.012, 0.008], [0.024, 0]], u), 6, 1), at(Math.sin(a) * r, y, Math.cos(a) * r, 0, 0, -0.5));
  }
  w.put(b.hip, w.walnut, turn(new Profile([[-0.11, 0], [-0.08, 0.085], [0.0, 0.1], [0.03, 0.09]], u), 16, 2));

  // ---- legs: feathered thighs, thin ivory bird shins, splayed talons with brass spurs ----
  for (const s of lr) {
    const th = w.limb(s.hp, m.thigh, 0.06 * u, 0.04 * u, w.walnut, w.walnut, 0.055 * u);
    w.put(s.hp, w.team, coat(th, scallop(-m.thigh * 0.55, 0.06 * u, 7), k(0.0), 0.01 * u, 21, 2));
    const sh = w.limb(s.kn, m.shin - 0.03 * u, 0.028 * u, 0.024 * u, w.ivory, w.walnut, 0.036 * u);
    for (const y of [0.35, 0.5, 0.65, 0.8]) w.put(s.kn, w.ink, coat(sh, k(-m.shin * y), k(-m.shin * y + 0.008 * u), 0.003 * u, 10, 1));
    const g = -m.shin + 0.02 * u;
    for (const a of [-0.55, 0, 0.55, Math.PI]) {
      const L = (a === Math.PI ? 0.07 : 0.13) * u, dx = Math.sin(a) * L, dz = Math.cos(a) * L;
      w.put(s.kn, w.ivory, tube([V(0, g + 0.015 * u, 0), V(dx * 0.6, g + 0.012 * u, dz * 0.6), V(dx, g, dz)], (t) => (0.024 - 0.008 * t) * u, 5, 3));
      w.put(s.kn, w.walnut, tube([V(dx * 0.95, g + 0.004 * u, dz * 0.95), V(dx * 1.22, g - 0.01 * u, dz * 1.22)], (t) => (0.013 - 0.011 * t) * u, 5));
    }
    w.ball(s.kn, w.ivory, 0.032 * u, 0, g + 0.02 * u, 0, 8);
    w.put(s.kn, w.brass, tube([V(0, g + 0.06 * u, -0.025 * u), V(0, g + 0.06 * u, -0.085 * u)], k(0.008 * u), 5));
    const rowel: Pt[] = Array.from({ length: 12 }, (_, j): Pt => { const a = (j / 12) * Math.PI * 2, r = (j % 2 ? 0.013 : 0.034) * u; return [Math.cos(a) * r, Math.sin(a) * r]; });
    w.put(s.kn, w.brass, plate(rowel, 0.008 * u, 0.002 * u), at(0, g + 0.06 * u, -0.1 * u, 0, Math.PI / 2));
  }

  // ---- the gun's frame on the torso: butt in the right shoulder, aimed a little up, the top of the gun toward -Z ----
  const dir = Vector3.Normalize(V(-0.02, 0.32, 1));
  const under = Vector3.Normalize(Vector3.Cross(V(1, 0, 0), dir));
  const butt = V(0.11 * u, 0.29 * u, 0.06 * u);
  // gun coordinates: y along the barrel (the butt plate at -1.0), z toward the underside; scaled with the unit
  const GF = frame(butt.add(dir.scale(1.0 * u)), dir, under);
  const G = Matrix.Scaling(u, u, u).multiply(GF);
  const gp = (x: number, y: number, z: number) => Vector3.TransformCoordinates(V(x, y, z), G);

  // ---- the head, on the torso: craned forward so the aiming eye sits behind the sight ----
  const sz = -0.105, s0 = -0.6, s1 = 0.12;
  const hu = 1.25 * u;
  const eye = gp(0, s0 - 0.08, sz);
  const fwd = dir, up = Vector3.Normalize(Vector3.Cross(dir, V(1, 0, 0)));
  const aim = lr[1].sx, shut = lr[0].sx;
  const hc = eye.subtract(fwd.scale(0.075 * hu)).subtract(V(aim * 0.05 * hu, 0, 0)).subtract(up.scale(0.016 * hu));
  const H = frame(hc, up, fwd);
  const hp = (x: number, y: number, z: number) => Vector3.TransformCoordinates(V(x, y, z), H);
  // the bare wrinkled neck rising out of the ruff to the back of the head
  const neckPath = [V(0, 0.4 * u, 0.0), V(0.02 * u, 0.46 * u, 0.08 * u), hp(-0.02 * hu, -0.03 * hu, -0.05 * hu)];
  w.put(T, w.maple, tube(neckPath, (t) => (0.05 - 0.01 * t) * u, 10, 8));
  for (const t of [0.4, 0.62]) {
    const c = Vector3.Lerp(neckPath[0], neckPath[2], t).add(V(0, 0.02 * u, 0));
    w.put(T, w.rouge, tube([c.add(V(-0.045 * u, 0.0, 0)), c.add(V(0.045 * u, 0.006 * u, 0.0))], k(0.011 * u), 5));
  }
  const head = new Profile([[-0.075, 0], [-0.06, 0.05], [-0.02, 0.078], [0.03, 0.08], [0.07, 0.06], [0.092, 0]], hu);
  w.put(T, w.maple, turn(head, 16, 2), H);
  const hx = 0.08 * hu, e = 0.006 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // the shut eye: a pressed lash under a raised brow; the aiming eye: a narrow slit under a dropped brow
  w.put(T, w.ink, stroke(head, F([[shut * 0.015, 0.016], [shut * 0.045, 0.008], [shut * 0.072, 0.018]]), leaf(0.014 * hu), e, hx, 8), H);
  w.put(T, w.walnut, stroke(head, F([[shut * 0.01, 0.04], [shut * 0.045, 0.046], [shut * 0.08, 0.05]]), tail(0.022 * hu), e, hx, 8), H);
  w.put(T, w.ink, stroke(head, F([[aim * 0.02, 0.016], [aim * 0.045, 0.019], [aim * 0.07, 0.015]]), leaf(0.011 * hu), e, hx, 8), H);
  w.put(T, w.walnut, stroke(head, F([[aim * 0.006, 0.028], [aim * 0.045, 0.026], [aim * 0.085, 0.04]]), tail(0.026 * hu), e, hx, 8), H);
  w.put(T, w.rouge, blob(head, shut * 0.055 * hu, -0.022 * hu, 0.018 * hu, 0.014 * hu, e * 0.7, hx), H);
  // the hooked ivory beak, a walnut tip and an ink nostril
  const beak = [hp(0, 0.0, 0.055 * hu), hp(0, -0.006 * hu, 0.13 * hu), hp(0, -0.026 * hu, 0.175 * hu), hp(0, -0.065 * hu, 0.18 * hu)];
  w.put(T, w.ivory, tube(beak, (t) => (0.036 - 0.028 * t) * hu, 8, 10));
  w.put(T, w.walnut, tube(beak.slice(2), (t) => (0.016 - 0.01 * t) * hu, 6, 4));
  const nos = hp(shut * 0.016 * hu, 0.012 * hu, 0.105 * hu);
  w.ball(T, w.ink, 0.007 * hu, nos.x, nos.y, nos.z, 6);
  // the hat: a tall dented ink-black crown, a wide brim curled up at the sides, a leather band with a brass concho
  const hatM = Matrix.RotationX(-0.12).multiply(Matrix.Translation(0, 0.05 * hu, -0.012 * hu)).multiply(H);
  const crown = new Profile([[0, 0.085], [0.02, 0.087], [0.1, 0.078], [0.125, 0.07], [0.135, 0]], hu);
  const dent = (g: Geo) => { for (let q = 0; q < g.p.length; q += 3) { const y = g.p[q + 1], x = g.p[q]; if (y > 0.1 * hu) g.p[q + 1] -= (y - 0.1 * hu) * 0.9 * Math.exp(-((x / (0.05 * hu)) ** 2)); } return g; };
  w.put(T, w.ink, dent(turn(crown, 16, 3)), hatM);
  w.put(T, w.leather, coat(crown, k(0.006 * hu), k(0.03 * hu), 0.004 * hu, 20, 1), hatM);
  const brim: Pt[] = Array.from({ length: 32 }, (_, j): Pt => { const a = (j / 32) * Math.PI * 2; return [Math.cos(a) * 0.21 * hu, Math.sin(a) * 0.2 * hu]; });
  w.put(T, w.ink, plate(brim, 0.016 * hu, 0.006 * hu, (x) => -(x * x) / (0.45 * hu)), at(0, 0.004 * hu, 0, Math.PI / 2).multiply(hatM));
  const con = Vector3.TransformCoordinates(V(0, 0.018 * hu, crown.r(0.018 * hu) + 0.006 * hu), hatM);
  w.ball(T, w.brass, 0.014 * hu, con.x, con.y, con.z, 8);

  // ---- the buffalo gun ----
  const steel = { mat: ctx.mat("metal", new Color3(0.66, 0.68, 0.72), { metallic: 0.5, roughness: 0.28, emissive: new Color3(0.04, 0.04, 0.045) }), grain: 0 };
  const B = (pts: Pt[]) => new Profile(pts);
  const tip = 0.52;
  // the octagon barrel from the breech, a brass crown at the mouth, brass bands
  const bar = B([[-0.5, 0.032], [-0.38, 0.03], [tip - 0.08, 0.022], [tip - 0.04, 0.026], [tip - 0.01, 0.031], [tip, 0.029]]);
  w.put(T, steel, turn(bar, 8, 1), G);
  w.put(T, w.brass, coat(bar, k(tip - 0.05), k(tip), 0.004, 10, 1), G);
  w.put(T, w.ink, turn(B([[tip - 0.002, 0.016], [tip + 0.001, 0.016], [tip + 0.002, 0]]), 8, 1), G);
  for (const y of [-0.12, 0.2]) w.put(T, w.brass, coat(bar, k(y), k(y + 0.025), 0.006, 10, 1), G);
  // the receiver: a brass block at the breech, a walnut hammer, a brass lever loop under the grip
  w.put(T, w.brass, turn(B([[-0.64, 0.0], [-0.62, 0.042], [-0.48, 0.042], [-0.46, 0.03]]), 8, 1), G);
  w.put(T, w.walnut, tube([V(0, -0.6, -0.03), V(0, -0.62, -0.07), V(0, -0.655, -0.075)], k(0.011), 5, 4), G);
  w.put(T, w.brass, tube([V(0, -0.5, 0.04), V(0, -0.52, 0.11), V(0, -0.62, 0.13), V(0, -0.67, 0.07)], k(0.008), 5, 8), G);
  // the long brass telescope sight on two mounts: flared at both ends, team bands, ink lenses
  const scope = B([[s0 - 0.04, 0.032], [s0, 0.034], [s0 + 0.05, 0.022], [s1 - 0.06, 0.022], [s1, 0.04], [s1 + 0.04, 0.04]]);
  const SM = Matrix.Translation(0, 0, sz).multiply(G);
  w.put(T, w.brass, turn(scope, 12, 2), SM);
  for (const y of [s0 + 0.14, s1 - 0.14]) w.put(T, w.team, coat(scope, k(y), k(y + 0.06), 0.005, 12, 1), SM);
  w.put(T, w.ink, turn(B([[s1 + 0.035, 0.032], [s1 + 0.045, 0]]), 10, 1), SM);
  w.put(T, w.ink, turn(B([[s0 - 0.045, 0], [s0 - 0.035, 0.026]]), 10, 1), SM);
  for (const y of [-0.44, s1 - 0.1]) w.put(T, w.brass, tube([V(0, y, sz + 0.02), V(0, y, -0.02)], k(0.011), 5), G);
  // the oak fore-end under the barrel where the left fist holds it, a team-enamel band
  const fore = B([[-0.5, 0.04], [-0.4, 0.042], [-0.1, 0.035], [-0.04, 0.02]]);
  const FM = Matrix.Translation(0, 0, 0.032).multiply(G);
  w.put(T, w.oak, turn(fore, 10, 1), FM);
  w.put(T, w.team, coat(fore, k(-0.16), k(-0.1), 0.004, 10, 1), FM);
  // the stock: oak, from the receiver past the right fist into a long butt, a team inlay, a brass butt plate
  const XZ = Matrix.FromValues(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const stockPts: Pt[] = [[-0.035, -0.62], [0.035, -0.62], [0.07, -0.68], [0.08, -0.74], [0.12, -0.87], [0.15, -0.96], [0.155, -1.0], [-0.05, -1.0], [-0.055, -0.9], [-0.04, -0.74]];
  w.put(T, w.oak, plate(stockPts, 0.052, 0.014), XZ.multiply(G));
  w.put(T, w.team, plate([[0.0, -0.8], [0.09, -0.8], [0.12, -0.92], [-0.01, -0.92]], 0.06, 0.01), XZ.multiply(G));
  w.put(T, w.brass, plate([[-0.052, -0.99], [0.155, -0.99], [0.155, -1.015], [-0.052, -1.015]], 0.056, 0.006), XZ.multiply(G));

  // ---- the arms, on the torso: team feather sleeves, the right fist on the grip, the left under the fore-end ----
  const grips = [gp(0, -0.3, 0.085), gp(0, -0.7, 0.06)];
  lr.forEach((s, i) => {
    const sh = V(s.sx * m.shoulderX, m.shoulderY, 0);
    const hand = grips[i].add(V(-s.sx * 0.0, 0, 0));
    const el = elbow(sh, hand, m.upperArm, m.foreArm, V(s.sx * 0.8, -1, -0.2));
    const ua = seg(w, T, w.maple, sh, el, 0.044 * u, 0.038 * u, 0.052 * u);
    w.put(T, w.team, coat(ua.f, scallop(-ua.len * 0.8, 0.05 * u, 6), k(0.02 * u), 0.016 * u, 18, 2), ua.M);
    const fa = seg(w, T, w.maple, el, hand, 0.038 * u, 0.032 * u, 0.044 * u);
    w.put(T, w.team, coat(fa.f, scallop(-fa.len * 0.35, 0.04 * u, 6), k(-0.01 * u), 0.012 * u, 18, 2), fa.M);
    // the fist wrapped round the wood, the thumb over the top
    w.ball(T, w.maple, 0.05 * u, hand.x, hand.y, hand.z, 12);
    const th = hand.add(Vector3.TransformNormal(V(s.sx * 0.03, 0.02, -0.04), G));
    w.ball(T, w.maple, 0.022 * u, th.x, th.y, th.z, 8);
  });

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.14, legLength: 1.1 }, build: buzzard };
export default design;
