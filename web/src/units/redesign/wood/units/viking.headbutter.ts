import { TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, ballGeo, turn, coat, tube, stroke, blob, at, Workshop, k, leaf, sides } from "../shop";

// The headbutter: a short stump of a lad whose head is a ram's - a huge hard bead with two great curled horns and a
// an iron striking-plate riveted to his forehead. No weapon: bare bandaged fists, gritted teeth, a lump on his
// crown. A team-enamel striped jersey and a sweatband; the cheapest thing on the field, and he runs at you head first.

function headbutter(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // a short barrel-chested stump in a team jersey with an ivory hoop
  const ch = new Profile([[-0.12 * u, 0.13 * u], [-0.07 * u, 0.155 * u], [0.06 * u, 0.175 * u], [0.18 * u, 0.19 * u], [top - 0.04 * u, 0.18 * u], [top + 0.02 * u, 0.13 * u], [top + 0.06 * u, 0.07 * u]]);
  w.put(b.torso, w.maple, turn(ch, 24, 3));
  w.put(b.torso, w.team, coat(ch, (a) => (-0.09 + 0.012 * Math.sin(a * 3)) * u, (a) => top + (0.03 + 0.008 * Math.sin(a * 5 + 1)) * u, 0.012 * u, 28, 8));
  w.put(b.torso, w.ivory, coat(ch, (a) => (0.12 + 0.008 * Math.sin(a * 2)) * u, (a) => (0.17 + 0.008 * Math.sin(a * 2)) * u, 0.02 * u, 28, 2));
  // paint knocked off the belly
  w.put(b.torso, w.maple, blob(ch, -0.07 * u, 0.04 * u, 0.035 * u, 0.022 * u, 0.022 * u, 0.18 * u, 0.25, 3));
  // a rope belt
  w.put(b.torso, w.leather, coat(ch, (a) => (-0.07 + 0.006 * Math.sin(a * 2)) * u, (a) => (-0.035 + 0.006 * Math.sin(a * 2)) * u, 0.02 * u, 24, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.15, 0.13], [-0.12, 0.16], [-0.03, 0.16], [0.04, 0.13], [0.07, 0.09]], u), 20, 2));
  const yoke = new Profile([[-m.shoulderX, 0.055 * u], [-m.shoulderX * 0.7, 0.068 * u], [0, 0.065 * u], [m.shoulderX * 0.7, 0.068 * u], [m.shoulderX, 0.055 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.068 * u, 0.056 * u, w.maple, w.walnut, 0.078 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.1, 0.07], [-0.08, 0.078], [-0.05, 0.075], [-0.035, 0.066]], u), 14, 1));
    w.limb(s.el, m.foreArm, 0.062 * u, 0.054 * u, w.maple, w.walnut, 0.062 * u);
    // bare fists, the knuckles wrapped in ivory bandage
    w.fist(s.ha, 0.074 * u, s.sx, w.maple);
    w.put(s.ha, w.ivory, coat(new Profile([[-0.06, 0.075], [0.0, 0.08], [0.06, 0.068]], u), k(-0.04 * u), k(0.035 * u), 0.004 * u, 12, 2));
    w.limb(s.hp, m.thigh, 0.072 * u, 0.06 * u, w.oak, w.walnut, 0.078 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.06 * u, 0.052 * u, w.maple, w.walnut, 0.062 * u);
    // leg wraps criss-crossed up the shin
    for (let j = 0; j < 3; j++) w.put(s.kn, w.leather, coat(sh, (a) => -m.shin * (0.78 - j * 0.13) + 0.018 * u * Math.sin(a), (a) => -m.shin * (0.73 - j * 0.13) + 0.018 * u * Math.sin(a), 0.008 * u, 12, 1));
    w.clog(s.kn, 0.085 * u, 0.15 * u, 0.08 * u, w.leather, w.walnut);
  }

  // the head: a great hard bead, twice the size it should be
  const hu = u * 1.45;
  // he carries his head low and pushed forward, ready to butt
  const hd = new TransformNode("butt", ctx.scene);
  hd.parent = b.neck;
  hd.rotation.x = 0.32;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.06, 0.165], [0.15, 0.19], [0.24, 0.175], [0.31, 0.125], [0.345, 0]], hu);
  w.put(hd, w.maple, turn(head, 26, 3));
  const rx = 0.19 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // a team sweatband round the brow, then the striking-plate
  w.put(hd, w.team, coat(head, (a) => (0.2 + 0.01 * Math.cos(a)) * hu, (a) => (0.235 + 0.01 * Math.cos(a)) * hu, 0.012 * hu, 28, 2));
  // the sweatband's knot at the back, its two tails flying out behind him
  const kz = -head.r(0.22 * hu) - 0.01 * hu;
  w.put(hd, w.team, ballGeo(0.035 * hu, 8), at(0, 0.22 * hu, kz));
  // (a part of its own, lifted by his speed and sprung: render/unitLife.ts)
  for (const sx of [-1, 1]) w.part(hd, "sway", new Vector3(0, 0.22 * hu, kz), { droop: 0.35, side: sx }, () => w.put(hd, w.team, tube([new Vector3(0, 0.22 * hu, kz), new Vector3(sx * 0.05 * hu, 0.2 * hu, kz - 0.08 * hu), new Vector3(sx * 0.07 * hu, 0.15 * hu, kz - 0.16 * hu)], (t) => (0.03 - 0.01 * t) * hu, 6, 8)));
  // the striking-plate: a pewter dome on a walnut rim, four rivets
  const bossY = 0.3 * hu, bossZ = head.r(bossY) - 0.015 * hu;
  const bossM = at(0, bossY, bossZ, Math.PI / 2 - 0.45, 0, 0, 0.55);
  w.put(hd, w.walnut, turn(new Profile([[0, 0.105], [0.02, 0.112], [0.035, 0.1], [0.04, 0]], hu), 18, 1), bossM);
  w.put(hd, w.pewter, turn(new Profile([[0.03, 0.09], [0.05, 0.088], [0.075, 0.07], [0.095, 0.035], [0.102, 0]], hu), 18, 2), bossM);
  for (let j = 0; j < 4; j++) { const a = (j / 4) * Math.PI * 2 + Math.PI / 4; w.put(hd, w.walnut, ballGeo(0.02 * hu, 6), at(Math.cos(a) * 0.1 * hu, 0.035 * hu, Math.sin(a) * 0.1 * hu).multiply(bossM)); }
  // a rouge lump on the crown where it all lands
  w.ball(hd, w.rouge, 0.045 * hu, 0.03 * hu, 0.33 * hu, -0.02 * hu, 10);
  // face: a heavy brow, slit eyes squeezed down, gritted teeth
  for (const x of [-1, 1]) {
    w.put(hd, w.ink, stroke(head, F([[x * 0.015, 0.165], [x * 0.06, 0.18], [x * 0.115, 0.192]]), leaf(0.04 * hu), e, rx, 10));
    w.part(hd, "eyes", new Vector3(0, 0.1477 * hu, 0), {}, () => w.put(hd, w.ink, stroke(head, F([[x * 0.03, 0.145], [x * 0.06, 0.15], [x * 0.09, 0.148]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(hd, w.rouge, blob(head, x * 0.115 * hu, 0.105 * hu, 0.03 * hu, 0.022 * hu, e * 0.7, rx));
  }
  w.put(hd, w.ink, blob(head, 0, 0.06 * hu, 0.075 * hu, 0.03 * hu, e, rx));
  w.put(hd, w.ivory, blob(head, 0, 0.062 * hu, 0.062 * hu, 0.014 * hu, e * 1.6, rx));
  for (const x of [-0.03, 0, 0.03]) w.put(hd, w.ink, stroke(head, F([[x, 0.05], [x, 0.074]]), leaf(0.006 * hu), e * 2.2, rx, 4));
  w.put(hd, w.rouge, blob(head, 0, 0.118 * hu, 0.026 * hu, 0.024 * hu, e * 1.4, rx));
  // a walnut stubble jaw
  w.put(hd, w.walnut, coat(head, k(-0.02 * hu), (a) => (0.035 + 0.02 * Math.max(0, Math.cos(a))) * hu, e * 0.8, 28, 2));

  // the ram's horns: thick ivory spirals curling back and round from the temples, ribbed in walnut
  for (const sx of [-1, 1]) {
    const pts: Vector3[] = [];
    const n = 28;
    for (let j = 0; j <= n; j++) {
      const t = j / n, th = t * 1.65 * Math.PI, R = (0.15 - 0.07 * t) * hu;
      pts.push(new Vector3(sx * (0.13 + 0.24 * Math.min(1, t * 1.4)) * hu, 0.17 * hu + R * Math.cos(th), (-0.03 + 0.04 * t) * hu - R * Math.sin(th)));
    }
    const r = (t: number) => (0.078 - 0.055 * t) * hu;
    w.put(hd, w.ivory, tube(pts, r, 10));
    for (let j = 3; j < n - 1; j += 3) {
      const t = j / n, c = pts[j], d = pts[j + 1].subtract(pts[j - 1]).normalize();
      const ringPts: Vector3[] = [];
      const ax = Vector3.Cross(d, new Vector3(1, 0, 0)).normalize(), bx = Vector3.Cross(d, ax);
      for (let q = 0; q <= 12; q++) { const a = (q / 12) * Math.PI * 2; ringPts.push(c.add(ax.scale(Math.cos(a) * r(t) * 1.02)).add(bx.scale(Math.sin(a) * r(t) * 1.02))); }
      w.put(hd, w.oak, tube(ringPts, k(0.008 * hu), 4));
    }
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.95, bulk: 1.1, legLength: 0.85 }, build: headbutter };
export default design;
