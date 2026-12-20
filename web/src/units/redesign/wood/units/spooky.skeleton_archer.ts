import { Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, at, Workshop, k, leaf, sides, spline } from "../shop";

// The skeleton archer: a lanky stick skeleton whose ribcage is an empty birdcage - enamel dome over the shoulders,
// enamel tray at the waist, brass bars between - and it keeps its arrows stuck through its own ribs, poking out
// fore and aft. A tall enamel candle-snuffer for a hat. The bow is a dead black branch, knotted and twiggy,
// strung with a gut cord. Thin as a rake and far too brittle for the front line.

function bone(w: Workshop, joint: TransformNode, len: number, r: number, ballR: number, s: Stain = w.maple): Profile {
  w.peg(joint, w.walnut, ballR);
  const f = new Profile([
    [-len + r * 0.1, r * 0.8], [-len + r * 0.8, r * 1.5], [-len + r * 1.9, r * 1.25], [-len + r * 3.0, r * 0.62],
    [-len * 0.5, r * 0.52], [-ballR - r * 2.0, r * 0.62], [-ballR - r * 0.8, r * 1.35], [-ballR * 0.2, r * 1.05],
  ]);
  w.put(joint, s, turn(f, 10, 2));
  return f;
}

function archer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const ls = sides(ctx)[0].sx;

  // the cage: an enamel tray at the waist, an enamel dome at the shoulders, brass bars between, a walnut spine down the middle
  const cr = 0.15 * u, y0 = -0.03 * u, y1 = top - 0.08 * u;
  const tray = new Profile([[-0.04, 0.1], [-0.025, 0.15], [0.0, 0.165], [0.03, 0.16], [0.04, 0.14]], u);
  w.put(b.torso, w.team, turn(tray, 22, 2), at(0, y0, 0));
  w.put(b.torso, w.brass, coat(tray, k(-0.003 * u), k(0.012 * u), 0.008 * u, 22, 1), at(0, y0, 0));
  const dome = new Profile([[0, 0.165], [0.02, 0.17], [0.07, 0.15], [0.13, 0.1], [0.16, 0.05], [0.175, 0]], u);
  w.put(b.torso, w.team, turn(dome, 22, 3), at(0, y1, 0));
  w.put(b.torso, w.brass, coat(dome, k(0.0), k(0.018 * u), 0.008 * u, 22, 1), at(0, y1, 0));
  const nb = 10;
  for (let j = 0; j < nb; j++) {
    const a = ((j + 0.5) / nb) * Math.PI * 2;
    w.put(b.torso, w.brass, tube([new Vector3(Math.sin(a) * cr, y0 + 0.035 * u, Math.cos(a) * cr), new Vector3(Math.sin(a) * cr, y1 + 0.01 * u, Math.cos(a) * cr)], k(0.008 * u), 5));
  }
  // a middle hoop
  w.put(b.torso, w.brass, coat(new Profile([[0, cr], [1, cr]]), k((y0 + y1) * 0.5 - 0.008 * u), k((y0 + y1) * 0.5 + 0.008 * u), 0.006 * u, 22, 1));
  w.put(b.torso, w.walnut, tube([new Vector3(0, y0, -0.04 * u), new Vector3(0, y1 + 0.05 * u, -0.04 * u)], k(0.03 * u), 8));
  // the ring on top of the dome the neck rises through
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.06], [0.03, 0.05], [0.06, 0.04]], u), 12, 1), at(0, y1 + 0.16 * u, 0));
  const yoke = new Profile([[-m.shoulderX, 0.03 * u], [-m.shoulderX * 0.6, 0.036 * u], [0, 0.04 * u], [m.shoulderX * 0.6, 0.036 * u], [m.shoulderX, 0.03 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, -0.01 * u, 0, 0, Math.PI / 2));
  // the pelvis under the tray
  w.put(b.hip, w.maple, turn(new Profile([[-0.1, 0.03], [-0.07, 0.085], [-0.02, 0.11], [0.03, 0.1], [0.05, 0.06]], u), 14, 2));

  // arrows stuck through the cage, sloping, heads out of the front, fletching out of the back
  const arrows: [number, number, number, number][] = [[-0.06, 0.12, 0.5, 0.18], [0.05, 0.2, 0.62, -0.1], [0.0, 0.08, 0.4, -0.25], [0.08, 0.28, 0.55, 0.3]];
  for (const [x, y, slope, yaw] of arrows) {
    const d = new Vector3(Math.sin(yaw), slope, Math.cos(yaw)).normalize();
    const c = new Vector3(x * u, y * u, 0);
    const p0 = c.subtract(d.scale(0.4 * u)), p1 = c.add(d.scale(0.3 * u));
    w.put(b.torso, w.oak, tube([p0, p1], k(0.011 * u), 5));
    // a broad pewter head out of the front
    const hd = p1.add(d.scale(0.07 * u));
    w.put(b.torso, w.pewter, tube([p1.subtract(d.scale(0.01 * u)), hd], (t) => (0.03 - 0.029 * t) * u, 4));
    // fletching out of the back: three ivory vanes
    const yawM = Math.atan2(d.x, d.z), pitch = -Math.asin(d.y);
    for (let f = 0; f < 3; f++) {
      const vane: Pt[] = [[0, 0], [0.045, 0.03], [0.05, 0.13], [0.012, 0.14], [0, 0.13]].map(([px, py]): Pt => [px * u, py * u]);
      w.put(b.torso, w.ivory, plate(vane, 0.006 * u, 0.002 * u), at(0, 0, 0, 0, (f / 3) * Math.PI * 2, 0).multiply(at(0, 0, 0, Math.PI / 2 + pitch, yawM, 0)).multiply(at(p0.x, p0.y, p0.z)));
    }
    w.ball(b.torso, w.team, 0.016 * u, p0.x, p0.y, p0.z, 6);
  }

  for (const s of sides(ctx)) {
    bone(w, s.sh, m.upperArm, 0.022 * u, 0.04 * u);
    bone(w, s.el, m.foreArm, 0.021 * u, 0.034 * u);
    w.fist(s.ha, 0.044 * u, s.sx, w.maple);
    bone(w, s.hp, m.thigh, 0.026 * u, 0.046 * u);
    bone(w, s.kn, m.shin - 0.05 * u, 0.025 * u, 0.04 * u);
    w.clog(s.kn, 0.055 * u, 0.14 * u, 0.055 * u, w.walnut, w.ink);
  }

  // the skull: a long narrow egg, one socket squinting along the arrow
  const hu = u * 1.12;
  const head = new Profile([[0.0, 0.05], [0.04, 0.09], [0.1, 0.128], [0.2, 0.15], [0.29, 0.13], [0.34, 0.08]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const jaw = new Profile([[-0.03, 0.05], [-0.005, 0.07], [0.03, 0.08], [0.05, 0.06]], hu);
  w.put(b.neck, w.maple, turn(jaw, 14, 2), at(0, 0.0, 0.02 * hu, 0.12));
  const rx = 0.15 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // aiming socket: a narrow slit; the other a heavy dark hollow
  w.put(b.neck, w.ink, stroke(head, F([[ls * 0.025, 0.2], [ls * 0.06, 0.205], [ls * 0.1, 0.2]]), leaf(0.014 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[ls * 0.02, 0.23], [ls * 0.06, 0.245], [ls * 0.1, 0.24]]), leaf(0.014 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[-ls * 0.025, 0.21], [-ls * 0.06, 0.195], [-ls * 0.1, 0.205]]), leaf(0.048 * hu), e, rx, 10));
  w.put(b.neck, w.ink, stroke(head, F([[-0.016, 0.13], [0, 0.158], [0.016, 0.13]]), leaf(0.014 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[-0.07, 0.085], [0, 0.078], [0.07, 0.085]]), k(0.009 * hu), e, rx, 12));
  for (let j = -2; j <= 2; j++) w.put(b.neck, w.ink, stroke(head, F([[j * 0.024, 0.098], [j * 0.024, 0.07]]), k(0.007 * hu), e * 1.1, rx, 4));

  // the candle-snuffer hat: a tall enamel cone with a brass ring on the top and a walnut brim
  const cone = new Profile([[0, 0.17], [0.03, 0.165], [0.12, 0.12], [0.3, 0.06], [0.42, 0.026], [0.46, 0.0]], hu);
  const hatM = at(0, 0.25 * hu, -0.02 * hu, -0.18, 0, 0.12);
  w.put(b.neck, w.team, turn(cone, 22, 3), hatM);
  w.put(b.neck, w.walnut, turn(new Profile([[-0.012, 0.15], [0, 0.2], [0.014, 0.21], [0.024, 0.19], [0.03, 0.16]], hu), 22, 1), hatM);
  w.put(b.neck, w.brass, coat(cone, k(0.06 * hu), k(0.085 * hu), 0.006 * hu, 22, 1), hatM);
  const ring: Vector3[] = [];
  for (let q = 0; q <= 16; q++) { const a = (q / 16) * Math.PI * 2; ring.push(new Vector3(Math.sin(a) * 0.05 * hu, 0.49 * hu + Math.cos(a) * 0.05 * hu - 0.0, 0)); }
  w.put(b.neck, w.brass, tube(ring, k(0.011 * hu), 6), hatM);

  // the bow in the right fist: a dead black branch, knotted, with twig stubs, strung with a gut cord
  // (the shot holds the right fist out, its +Z up and +Y back at the archer: the bow is built up +Y with its string toward -Z and stood up there)
  const bh = sides(ctx)[1].ha;
  w.held(bh, Matrix.RotationX(Math.PI / 2), () => {
  const L = 0.66 * u;
  const pts: number[][] = [];
  for (let j = 0; j <= 10; j++) {
    const t = -1 + j / 5, at1 = Math.abs(t);
    pts.push([0.025 * u * Math.sin(j * 2.1), t * L, -0.15 * u * at1 * at1 + 0.03 * u + 0.012 * u * Math.sin(j * 1.7)]);
  }
  const path = spline(pts, 40).map((p) => new Vector3(p[0], p[1], p[2]));
  w.put(bh, w.walnut, tube(path, (t) => (0.02 + 0.018 * Math.cos((t - 0.5) * Math.PI)) * u, 7));
  // knots and twig stubs
  for (const [t, dx, dz] of [[0.2, 1, 0.5], [0.33, -1, 0.8], [0.7, 1, 0.6], [0.85, -0.6, 1]]) {
    const c = path[Math.round(t * (path.length - 1))];
    w.ball(bh, w.walnut, 0.026 * u, c.x, c.y, c.z, 7);
    w.put(bh, w.walnut, tube([c, c.add(new Vector3(dx * 0.05 * u, (t < 0.5 ? -1 : 1) * 0.06 * u, dz * 0.05 * u)), c.add(new Vector3(dx * 0.07 * u, (t < 0.5 ? -1 : 1) * 0.13 * u, dz * 0.04 * u))], (q) => (0.012 - 0.009 * q) * u, 5, 6));
  }
  // grip wrapped in leather
  w.put(bh, w.leather, tube([new Vector3(0, -0.07 * u, 0.03 * u), new Vector3(0, 0.07 * u, 0.03 * u)], k(0.032 * u), 10));
  // the string, behind the grip, between the tips
  const lo = path[0], hi = path[path.length - 1];
  w.put(bh, w.ivory, tube([lo, new Vector3(0, 0, -0.14 * u), hi], k(0.005 * u), 4));
  });
  w.finish();
}

const design: UnitDesign = { proportions: { legLength: 1.12, bulk: 0.78, torsoLength: 1.05 }, build: archer };
export default design;
