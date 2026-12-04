import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, type Stain, Profile, grid, facing, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, sides } from "../shop";

// The cactus: a potted saguaro who has climbed out of the window box to fight. A great fluted trunk of green-stained
// timber, ribbed like a column of organ pipes and bristling with pale needles, stands in a team-enamel flowerpot that he
// wears as breeches; two stubby saguaro branches rise behind his shoulders like a brawler's raised guard. His fists are
// two fat enamel boxing gloves studded with brass thorns, and his face is a scowl carved into the dome of the trunk.

/** A fluted turning: the radius dips between `ribs` ridges, so the part reads as a ribbed cactus stem */
function fluted(f: Profile, ribs: number, depth: number, seg = 40, n = 3): Geo {
  const ys = f.rows(n);
  const rows = ys.map((y) => Array.from({ length: seg }, (_, j) => {
    const a = (j / seg) * Math.PI * 2, r = f.r(y) * (1 - depth * (0.5 - 0.5 * Math.cos(ribs * a)));
    return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
  }));
  if (f.r(f.lo) > 0) rows.unshift(rows[0].map((v) => new Vector3(0, v.y, 0)));
  if (f.r(f.hi) > 0) rows.push(rows[rows.length - 1].map((v) => new Vector3(0, v.y, 0)));
  return facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
}

/** A tuft of needles on a ridge: an ivory areole bead with three needles fanning out from it */
function areole(w: Workshop, joint: TransformNode, spine: Stain, pos: Vector3, out: Vector3, len: number, u: number): void {
  const o = out.normalize();
  const ay = Math.atan2(o.x, o.z), ax = Math.PI / 2 - Math.asin(Math.max(-1, Math.min(1, o.y)));

  const needle = turn(new Profile([[0, 0.01 * u], [len, 0]]), 4, 1);
  for (const [dx, dy] of [[0, 0.32], [-0.45, -0.18], [0.45, -0.18]] as const) {
    w.put(joint, spine, { p: [...needle.p], i: [...needle.i] }, Matrix.RotationZ(dx).multiply(Matrix.RotationX(-dy)).multiply(at(pos.x, pos.y, pos.z, ax, ay)));
  }
}

function cactus(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const sage: Stain = { mat: ctx.mat("wood", new Color3(0.34, 0.6, 0.2), { roughness: 0.4, emissive: new Color3(0.03, 0.06, 0.015) }), grain: 0.3 };
  const ribs = 10, rib = (a: number) => 1 - 0.14 * (0.5 - 0.5 * Math.cos(ribs * a));

  // the trunk: a broad fluted column from the pot up past the shoulders
  const tr = new Profile([[-0.12 * u, 0.25 * u], [0.0, 0.27 * u], [0.2 * u, 0.28 * u], [top, 0.27 * u], [m.torso + 0.02 * u, 0.24 * u]]);
  w.put(b.torso, sage, fluted(tr, ribs, 0.14, 40, 2));
  // needles on every ridge, three rows up the trunk, staggered
  for (let j = 0; j < ribs; j++) {
    const a = (j / ribs) * Math.PI * 2;
    for (let q = 0; q < 3; q++) {
      const y = (0.02 + q * 0.16 + (j % 2) * 0.08) * u;
      if (y > m.torso - 0.04 * u) continue;
      const r = tr.r(y) * rib(a) - 0.004 * u;
      areole(w, b.torso, w.ivory, new Vector3(Math.sin(a) * r, y, Math.cos(a) * r), new Vector3(Math.sin(a), 0.25, Math.cos(a)), 0.11 * u, u);
    }
  }
  // a team bandana knotted at the throat, the point hanging down his chest
  const bandY = m.torso - 0.02 * u;
  w.put(b.torso, w.team, turn(new Profile([[bandY - 0.05 * u, 0.24 * u], [bandY - 0.03 * u, 0.25 * u], [bandY + 0.02 * u, 0.24 * u], [bandY + 0.04 * u, 0.2 * u]]), 24, 2));
  w.put(b.torso, w.team, plate([[-0.15, 0], [0.15, 0], [0, -0.2]].map(([x, y]): Pt => [x * u, y * u]), 0.025 * u, 0.008 * u, (x) => -(x * x) / (0.5 * u)), at(0, bandY - 0.03 * u, tr.r(bandY - 0.04 * u) + 0.01 * u, -0.12));
  w.ball(b.torso, w.team, 0.045 * u, -0.1 * u, bandY - 0.03 * u, 0.22 * u, 8);

  // two stubby branches behind the shoulders, bending up: the saguaro's arms, held up like a guard
  for (const s of lr) {
    const sx = s.sx, hi = s.sx > 0 ? 0.0 : 0.08;
    const path = [new Vector3(sx * 0.02 * u, (0.1 + hi) * u, -0.04 * u), new Vector3(sx * 0.14 * u, (0.12 + hi) * u, -0.16 * u), new Vector3(sx * 0.32 * u, (0.15 + hi) * u, -0.24 * u), new Vector3(sx * 0.42 * u, (0.3 + hi) * u, -0.27 * u), new Vector3(sx * 0.43 * u, (0.6 + hi) * u, -0.27 * u), new Vector3(sx * 0.42 * u, (0.74 + hi) * u, -0.26 * u)];
    w.ball(b.torso, sage, 0.1 * u, sx * 0.15 * u, (0.11 + hi) * u, -0.17 * u, 10);
    w.put(b.torso, sage, tube(path, (t) => (0.085 - 0.01 * t) * u * (t > 0.92 ? Math.sqrt(Math.max(0, 1 - (t - 0.92) / 0.08)) * 0.9 + 0.1 : 1), 12, 18));
    // tufts on the axis points of the branch, set just under its skin
    const tufts: [Vector3, Vector3][] = [
      [path[2], new Vector3(0, -1, -0.5)], [path[3].add(path[4]).scale(0.5), new Vector3(sx, 0, -0.5)],
      [path[3].add(path[4]).scale(0.5), new Vector3(-sx, 0, -0.5)], [path[5].subtract(new Vector3(0, 0.07 * u, 0)), new Vector3(0, 1, -0.3)], [path[3], new Vector3(sx, -0.3, -0.6)],
    ];
    for (const [p, o] of tufts) { const out = o.normalize(); areole(w, b.torso, w.ivory, p.add(out.scale(0.06 * u)), out, 0.07 * u, u); }
  }

  // the flowerpot he wears for breeches: team enamel, an ivory rolled rim, oak showing at the base
  const pot = new Profile([[-0.36 * u, 0.2 * u], [-0.3 * u, 0.24 * u], [-0.06 * u, 0.3 * u], [0.0, 0.31 * u], [0.02 * u, 0.335 * u], [0.075 * u, 0.335 * u], [0.09 * u, 0.3 * u]]);
  w.put(b.hip, w.oak, turn(pot, 28, 2));
  w.put(b.hip, w.team, coat(pot, (a) => (-0.3 + 0.012 * Math.sin(a * 5 + 1) + 0.008 * Math.sin(a * 11)) * u, k(-0.005 * u), 0.008 * u, 36, 6));
  w.put(b.hip, w.ivory, coat(pot, k(0.005 * u), k(0.088 * u), 0.008 * u, 30, 3));
  // a chip knocked off the enamel, and a painted ivory star
  w.put(b.hip, w.oak, blob(pot, -0.14 * u, -0.2 * u, 0.04 * u, 0.025 * u, 0.014 * u, 0.28 * u, 0.25, 3));
  const star: Pt[] = Array.from({ length: 10 }, (_, j): Pt => { const a = (j / 10) * Math.PI * 2 + Math.PI / 2, r = (j % 2 ? 0.035 : 0.085) * u; return [Math.cos(a) * r, Math.sin(a) * r]; });
  w.put(b.hip, w.ivory, plate(star, 0.02 * u, 0.006 * u), at(0, -0.15 * u, pot.r(-0.15 * u) + 0.012 * u, -0.12));
  w.put(b.hip, w.ivory, plate(star, 0.02 * u, 0.006 * u), at(0, -0.15 * u, -pot.r(-0.15 * u) - 0.012 * u, 0.12, Math.PI));

  for (const s of lr) {
    // arms: short, thick fluted green limbs with a needle tuft on the elbow
    w.limb(s.sh, m.upperArm, 0.1 * u, 0.088 * u, sage, w.walnut, 0.11 * u);
    w.limb(s.el, m.foreArm, 0.088 * u, 0.08 * u, sage, w.walnut, 0.09 * u);
    areole(w, s.sh, w.ivory, new Vector3(s.sx * 0.08 * u, -m.upperArm * 0.5, 0.04 * u), new Vector3(s.sx, 0.2, 0.3), 0.06 * u, u);
    areole(w, s.sh, w.ivory, new Vector3(0, -m.upperArm * 0.55, -0.085 * u), new Vector3(0, 0.1, -1), 0.06 * u, u);
    areole(w, s.el, w.ivory, new Vector3(s.sx * 0.075 * u, -m.foreArm * 0.45, 0), new Vector3(s.sx, 0.2, -0.2), 0.055 * u, u);
    // the boxing glove: a fat enamel mitt with an ivory cuff and a row of brass thorns over the knuckles
    const mitt = new Profile([[-0.1, 0], [-0.075, 0.09], [0, 0.115], [0.065, 0.1], [0.09, 0.075], [0.11, 0.07], [0.15, 0.078]], u * 1.25);
    const GM = at(0, 0.02 * u, 0);
    w.put(s.ha, w.team, turn(mitt, 14, 2), GM);
    w.put(s.ha, w.ivory, coat(mitt, k(0.1 * u * 1.25), k(0.15 * u * 1.25), 0.01 * u, 14, 2), GM);
    // the thumb
    w.ball(s.ha, w.team, 0.055 * u, -s.sx * 0.1 * u, 0.04 * u, 0.06 * u, 10);
    for (let j = 0; j < 4; j++) {
      const a = -0.75 + j * 0.5, y = -0.06 * u;
      const r = mitt.r(y) - 0.01 * u;
      const pos = new Vector3(Math.sin(a) * r, y + 0.02 * u, Math.cos(a) * r);
      const o = new Vector3(Math.sin(a), -0.35, Math.cos(a)).normalize();
      w.put(s.ha, w.brass, turn(new Profile([[0, 0.022 * u], [0.012 * u, 0.02 * u], [0.06 * u, 0]]), 6, 1), at(pos.x, pos.y, pos.z, Math.PI / 2 - Math.asin(o.y), Math.atan2(o.x, o.z)));
    }
    // short thick legs in the pot, root-knob boots
    w.limb(s.hp, m.thigh, 0.1 * u, 0.088 * u, sage, w.walnut, 0.105 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.085 * u, 0.075 * u, sage, w.walnut, 0.09 * u);
    areole(w, s.kn, w.ivory, new Vector3(s.sx * 0.07 * u, -m.shin * 0.45, 0.02 * u), new Vector3(s.sx, 0.2, 0.4), 0.055 * u, u);
    w.clog(s.kn, 0.11 * u, 0.17 * u, 0.09 * u, w.oak, w.walnut);
  }
  const yoke = new Profile([[-m.shoulderX, 0.075 * u], [-m.shoulderX * 0.7, 0.09 * u], [0, 0.09 * u], [m.shoulderX * 0.7, 0.09 * u], [m.shoulderX, 0.075 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // the head: the domed crown of the trunk, fluted, with a scowl cut into its smooth front
  const hu = u;
  const head = new Profile([[-0.06, 0.225], [0.0, 0.235], [0.12, 0.235], [0.24, 0.2], [0.32, 0.12], [0.355, 0]], hu);
  w.put(b.neck, sage, fluted(head, ribs, 0.1, 40, 2));
  const rx = 0.225 * hu, e = 0.012 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // a smooth turned face panel set into the front, so the inlay sits flush
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.025, 0.155], [x * 0.07, 0.14], [x * 0.115, 0.15]]), leaf(0.026 * hu), e, rx, 8));
    // heavy angry brows slanting down to the middle
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.02, 0.18], [x * 0.07, 0.19], [x * 0.13, 0.21]]), tail(0.04 * hu), e * 1.2, rx, 8));
    w.put(b.neck, w.rouge, blob(head, x * 0.12 * hu, 0.1 * hu, 0.028 * hu, 0.02 * hu, e * 0.8, rx));
  }
  // a gritted grin
  w.put(b.neck, w.ink, stroke(head, F([[-0.08, 0.075], [0, 0.06], [0.08, 0.075]]), leaf(0.034 * hu), e, rx, 10));
  w.put(b.neck, w.ivory, stroke(head, F([[-0.06, 0.072], [0, 0.06], [0.06, 0.072]]), leaf(0.014 * hu), e * 1.3, rx, 10));
  // needles round the crown and down the back of the head
  for (let j = 0; j < ribs; j++) {
    const a = (j / ribs) * Math.PI * 2;
    if (Math.cos(a) > 0.6) continue;
    for (const y of [0.1, 0.24]) {
      const r = head.r(y * hu) * (1 - 0.1 * (0.5 - 0.5 * Math.cos(ribs * a))) - 0.004 * hu;
      areole(w, b.neck, w.ivory, new Vector3(Math.sin(a) * r, y * hu, Math.cos(a) * r), new Vector3(Math.sin(a), y > 0.2 ? 0.7 : 0.25, Math.cos(a)), 0.1 * u, u);
    }
  }
  areole(w, b.neck, w.ivory, new Vector3(0, 0.352 * hu, 0), new Vector3(0, 1, -0.2), 0.08 * u, u);
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.45, bulk: 1.2, legLength: 0.85, armLength: 0.95 }, build: cactus };
export default design;
