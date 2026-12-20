import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, roundRect, sides } from "../shop";

// The glider boy: a farmhand turned into a balsa toy glider. A great gull-bent enamel wing with ivory speed chevrons is pegged across his
// back, a tail boom runs out of the small of his back to a tailplane and a fin, and he hangs from it barefoot with his toes
// pointed at the ground. Team dungarees with brass buttons, sleeves rolled up, a hero's forelock, and two enormous bare maple fists.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function superPeasant(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY, sw = m.shoulderX;

  // ---- a deep heroic wedge of a chest, flattened front to back
  const D = Matrix.Scaling(1, 1, 0.78);
  const chest = new Profile([[-0.09 * u, 0.13 * u], [0, 0.145 * u], [top * 0.45, sw * 0.62], [top * 0.85, sw * 0.8], [top + 0.02 * u, sw * 0.66], [m.torso - 0.04 * u, 0.1 * u], [m.torso + 0.01 * u, 0.07 * u]]);
  w.put(b.torso, w.maple, turn(chest, 20, 2), D);
  // the dungarees' bib: dipped up the front to mid-chest, lower at the back
  w.put(b.torso, w.team, coat(chest, k(-0.08 * u), (a) => (top * 0.42 + top * 0.2 * Math.max(0, Math.cos(a)) + 0.012 * u * Math.sin(a * 5)), 0.01 * u, 26, 6), D);
  // braces over the shoulders, brass buttons on the bib
  for (const x of [-1, 1]) {
    const bx = x * sw * 0.42;
    const yf = top * 0.62, yb = top * 0.42;
    w.put(b.torso, w.team, tube([V(bx, yf, chest.r(yf) * 0.78 + 0.005 * u), V(bx * 1.05, top + 0.02 * u, chest.r(top) * 0.5), V(bx * 1.05, top + 0.035 * u, 0), V(bx * 1.05, top + 0.02 * u, -chest.r(top) * 0.5), V(bx, yb, -chest.r(yb) * 0.78 - 0.005 * u)], k(0.032 * u), 8, 12));
    w.put(b.torso, w.brass, ballGeo(0.03 * u, 10), at(bx, yf - 0.005 * u, chest.r(yf) * 0.78 + 0.02 * u, 0, 0, 0, 1, 1, 0.5));
  }
  w.put(b.hip, w.team, turn(new Profile([[-0.14, 0], [-0.1, 0.15], [0, 0.165], [0.05, 0.14]], u), 18, 2));
  const yoke = new Profile([[-sw, 0.06 * u], [-sw * 0.6, 0.075 * u], [0, 0.065 * u], [sw * 0.6, 0.075 * u], [sw, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the wing, pegged flat across his back: gull-bent up from the middle, enamel, ivory tips and chevrons.
  // It lies in the plane of his back, so it shows face on from front and back standing, and spreads flat when he flies.
  const wy = top * 0.5, wz = -chest.r(wy) * 0.78 - 0.07 * u;
  const half = 1.2 * u, dih = 0.34;
  const lead = (t: number) => (0.25 - 0.08 * t) * u - t * t * 0.07 * u;
  const trail = (t: number) => (-0.25 + 0.11 * t) * u - t * t * 0.05 * u;
  const ow: Pt[] = [];
  for (let j = 0; j <= 10; j++) { const t = j / 10; ow.push([t * half, lead(t)]); }
  const tc = (lead(1) + trail(1)) / 2, th = (lead(1) - trail(1)) / 2;
  for (let j = 1; j < 8; j++) { const a = (j / 8) * Math.PI; ow.push([half + Math.sin(a) * 0.08 * u, tc + Math.cos(a) * th]); }
  for (let j = 10; j >= 0; j--) { const t = j / 10; ow.push([t * half, trail(t)]); }
  for (const x of [-1, 1]) {
    const pts = ow.map(([px, py]): Pt => [px * x, py]);
    const W = Matrix.RotationZ(x * dih).multiply(Matrix.Translation(0, wy, wz));
    w.put(b.torso, w.team, plate(x > 0 ? pts : pts.slice().reverse(), 0.055 * u, 0.02 * u), W);
    // ivory tip
    const tip = pts.filter(([px]) => Math.abs(px) > half * 0.8);
    w.put(b.torso, w.ivory, plate(x > 0 ? tip : tip.slice().reverse(), 0.07 * u, 0.022 * u), W);
    // the bare balsa leading edge
    w.put(b.torso, w.maple, tube(Array.from({ length: 9 }, (_, j) => { const t = (j / 8) * 0.8; return V(x * t * half, lead(t) - 0.015 * u, 0); }), k(0.032 * u), 8), W);
    // two ivory speed chevrons on each wing, pointing out to the tip
    for (const c of [0.42, 0.6]) {
      const cx = x * half * c, cy = (lead(c) + trail(c)) / 2, h = 0.13 * u, d = 0.07 * u, t0 = 0.05 * u;
      const chev: Pt[] = [[cx - x * d, cy + h], [cx - x * d + x * t0, cy + h], [cx + x * d + x * t0, cy], [cx - x * d + x * t0, cy - h], [cx - x * d, cy - h], [cx + x * d, cy]];
      w.put(b.torso, w.ivory, plate(chev, 0.072 * u, 0.01 * u), W);
    }
  }
  // the peg block that holds the wing to his back
  w.put(b.torso, w.walnut, plate(roundRect(0.3 * u, 0.3 * u, 0.06 * u, 2), 0.14 * u, 0.03 * u), at(0, wy, wz + 0.05 * u));

  // ---- the tail: a boom out of the small of his back, sloping down and back, a tailplane and a fin at its end
  const be = 0.6, bl = 0.62 * u, ty = 0.04 * u, tz0 = -chest.r(ty) * 0.78 + 0.03 * u;
  const E = V(0, ty - Math.sin(be) * bl, tz0 - Math.cos(be) * bl);
  w.put(b.torso, w.walnut, tube([V(0, ty, tz0), E.add(V(0, -0.02 * u, -0.03 * u))], (t) => (0.05 - 0.02 * t) * u, 8));
  const tp: Pt[] = [[-0.36, 0.06], [-0.3, 0.1], [0, 0.12], [0.3, 0.1], [0.36, 0.06], [0.36, -0.06], [0.3, -0.1], [0, -0.1], [-0.3, -0.1], [-0.36, -0.06]].map(([x, y]): Pt => [x * 0.75 * u, y * 0.85 * u]);
  w.put(b.torso, w.team, plate(tp.slice().reverse(), 0.04 * u, 0.014 * u), Matrix.RotationX(Math.atan2(Math.cos(be), Math.sin(be))).multiply(Matrix.Translation(E.x, E.y, E.z)));
  const fin: Pt[] = [[0.12, 0], [0.12, 0.08], [-0.02, 0.34], [-0.12, 0.36], [-0.14, 0.28], [-0.14, 0]].map(([x, y]): Pt => [x * u, y * u]);
  const FM = Matrix.RotationY(Math.PI / 2).multiply(Matrix.RotationX(-be)).multiply(Matrix.Translation(E.x, E.y, E.z));
  w.put(b.torso, w.ivory, plate(fin.slice().reverse(), 0.035 * u, 0.012 * u), FM);
  w.put(b.torso, w.team, plate([[0.04, 0.2], [-0.02, 0.34], [-0.12, 0.36], [-0.14, 0.28], [-0.14, 0.2]].map(([x, y]): Pt => [x * u, y * u]).reverse(), 0.045 * u, 0.012 * u), FM);

  // ---- limbs: rolled sleeves over bare forearms, enormous fists; dungaree legs, bare shins, pointed bare feet
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.075 * u, 0.068 * u, w.maple, w.walnut, 0.082 * u);
    const slv = new Profile([[-0.13, 0.085], [-0.1, 0.098], [-0.02, 0.1], [0.04, 0.075], [0.07, 0]], u);
    w.put(s.sh, w.maple, turn(slv, 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    // the rolled sleeve band above the elbow
    w.put(s.sh, w.oak, turn(new Profile([[-0.03, 0.08], [-0.015, 0.095], [0.015, 0.095], [0.03, 0.08]], u), 14, 1), at(0, -m.upperArm * 0.72, 0));
    w.limb(s.el, m.foreArm, 0.074 * u, 0.082 * u, w.maple, w.walnut, 0.078 * u);
    // the fist: a great carved block of a hand, four curled fingers in front, the thumb laid across them
    const r = 0.15 * u;
    w.put(s.ha, w.maple, turn(new Profile([[-0.3, 0.55], [0, 0.62], [0.25, 0.5]], r), 12, 1));
    w.put(s.ha, w.maple, plate(roundRect(1.9 * r, 1.7 * r, 0.45 * r, 3), 1.3 * r, 0.4 * r), at(0, -1.0 * r, -0.05 * r));
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.47 * r, l = j === 0 || j === 3 ? 0.92 : 1;
      w.put(s.ha, w.maple, tube([V(x, -0.3 * r, 0.45 * r), V(x, -1.45 * r * l, 0.62 * r), V(x, -1.82 * r * l, 0.3 * r), V(x, -1.8 * r * l, -0.1 * r)], k(0.25 * r), 7, 6));
    }
    const ts = -s.sx;
    w.put(s.ha, w.maple, tube([V(ts * 1.0 * r, -0.35 * r, 0.25 * r), V(ts * 0.95 * r, -0.85 * r, 0.75 * r), V(ts * 0.2 * r, -1.05 * r, 0.92 * r), V(-ts * 0.15 * r, -1.0 * r, 0.9 * r)], (t) => (0.28 - 0.06 * t) * r, 7, 6));

    w.limb(s.hp, m.thigh, 0.09 * u, 0.072 * u, w.team, w.walnut, 0.095 * u);
    // a short shin, so the pointed foot under it stops short of the ground: he never quite touches down
    const fl = 0.3 * u, sl = m.shin - fl;
    const sh = w.limb(s.kn, sl, 0.066 * u, 0.056 * u, w.maple, w.walnut, 0.07 * u);
    // dungaree legs down to a rolled oak cuff above the ankle
    w.put(s.kn, w.team, coat(sh, k(-sl * 0.8), k(-0.06 * u), 0.016 * u, 14, 4));
    w.put(s.kn, w.oak, coat(sh, k(-sl * 0.88), k(-sl * 0.76), 0.03 * u, 14, 2));
    // a bare foot, a long tapering point aimed at the ground like a diver's
    const foot = new Profile([[-0.03, 0.04], [0.0, 0.062], [0.05, 0.075], [0.11, 0.06], [0.18, 0.035], [0.235, 0]], u);
    w.put(s.kn, w.maple, turn(foot, 12, 2), at(0, -sl + 0.02 * u, 0.0, 2.9, 0, 0, 1, 1, 0.8));
  }

  // ---- head: square-jawed farm boy, a forelock curling up off his brow, brows down, a set smile
  const hu = u;
  const head = new Profile([[-0.05, 0.05], [-0.02, 0.11], [0.04, 0.15], [0.13, 0.155], [0.22, 0.14], [0.28, 0.1], [0.31, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3), Matrix.Scaling(1, 1, 0.92));
  const rx = 0.15 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.018, 0.17], [x * 0.06, 0.185], [x * 0.105, 0.19]]), tail(0.032 * hu), e * 1.4, rx, 8));
    w.part(b.neck, "eyes", new Vector3(0, 0.15 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.058, 0.152], [x * 0.086, 0.148]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.024 * hu, 0.018 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.05, 0.072], [-0.015, 0.062], [0.03, 0.064], [0.065, 0.08]]), leaf(0.022 * hu), e, rx, 12));
  w.put(b.neck, w.ink, stroke(head, F([[0.0, 0.03], [0.0, 0.045]]), leaf(0.01 * hu), e, rx, 4));
  // hair: a walnut cap and the forelock
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.225 + 0.02 * Math.cos(a * 3) : 0.12) * hu, k(0.312 * hu), e * 2, 24, 4), Matrix.Scaling(1, 1, 0.92));
  w.put(b.neck, w.walnut, tube([V(-0.02 * hu, 0.27 * hu, 0.08 * hu), V(0.01 * hu, 0.33 * hu, 0.13 * hu), V(0.05 * hu, 0.34 * hu, 0.18 * hu), V(0.07 * hu, 0.3 * hu, 0.19 * hu)], (t) => (0.05 - 0.035 * t) * hu, 8, 10));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.6, bulk: 1.15, armLength: 1.1 }, build: superPeasant };
export default design;
