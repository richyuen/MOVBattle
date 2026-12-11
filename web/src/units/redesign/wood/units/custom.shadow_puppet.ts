import { Color3, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, tube, plate, ballGeo, at, Workshop, k, sides } from "../shop";

// The shadow puppet: one of the Dark Puppetmaster's little imps (custom.dark_puppetmaster dangles one from each control), cut loose
// and running on its own. Ink-black and horned, an egg of a body on peg-jointed limbs, violet slit eyes and a violet grin, an
// arrow-tipped tail; brass screw-eyes on its crown and wrists where the strings were tied, a cut end of string still hanging from each.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function puppet(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const glow = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };
  const T = b.torso, H = b.hip, N = b.neck;

  // ---- the body: an ink egg, a team-enamelled band round its middle, brass pegs at the shoulders
  const egg = new Profile([[-0.16 * u, 0.0], [-0.13 * u, 0.1 * u], [-0.04 * u, 0.15 * u], [top * 0.55, 0.14 * u], [top, 0.1 * u], [top + 0.05 * u, 0.04 * u], [top + 0.07 * u, 0]]);
  w.put(T, w.ink, turn(egg, 18, 2));
  w.put(T, w.team, turn(new Profile([[0.0, 0.152 * u], [0.06 * u, 0.152 * u]]), 18, 1));
  for (const s of sides(ctx)) w.ball(T, w.brass, 0.03 * u, s.sx * (m.shoulderX - 0.01 * u), top, 0, 8);
  // the screw-eye between the shoulders where the back string was tied
  w.put(T, w.brass, tube([V(0, top - 0.02 * u, -0.13 * u), V(0, top + 0.02 * u, -0.17 * u)], k(0.008 * u), 6));
  w.put(T, w.brass, tube(ring(V(0, top + 0.045 * u, -0.175 * u), 0.022 * u), k(0.007 * u), 6, 16));

  // ---- limbs: thin ink sticks on walnut peg joints; little three-clawed hands; pointed feet
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.035 * u, 0.03 * u, w.ink, w.walnut, 0.042 * u);
    w.limb(s.el, m.foreArm, 0.03 * u, 0.026 * u, w.ink, w.walnut, 0.038 * u);
    w.fist(s.ha, 0.04 * u, s.sx, w.ink);
    for (const c of [-1, 0, 1]) w.put(s.ha, w.ivory, tube([V(c * 0.018 * u, -0.03 * u, 0.02 * u), V(c * 0.026 * u, -0.07 * u, 0.05 * u)], (t) => (0.009 - 0.007 * t) * u, 5));
    // the wrist's screw-eye and a cut end of its string
    w.put(s.ha, w.brass, tube(ring(V(0, 0.03 * u, -0.02 * u), 0.015 * u), k(0.005 * u), 5, 12));
    w.put(s.ha, w.pewter, tube([V(0, 0.045 * u, -0.02 * u), V(s.sx * 0.02 * u, 0.12 * u, -0.05 * u), V(s.sx * 0.05 * u, 0.16 * u, -0.04 * u)], k(0.004 * u), 4, 6));
    w.limb(s.hp, m.thigh, 0.04 * u, 0.034 * u, w.ink, w.walnut, 0.045 * u);
    w.limb(s.kn, m.shin - 0.03 * u, 0.034 * u, 0.026 * u, w.ink, w.walnut, 0.04 * u);
    const y = -m.shin;
    w.put(s.kn, w.ink, tube([V(0, y + 0.03 * u, -0.02 * u), V(0, y + 0.02 * u, 0.08 * u), V(0, y + 0.05 * u, 0.13 * u)], (t) => (0.04 - 0.034 * t) * u, 8, 8));
  }
  // the hip: an ink cup, and the arrow-tipped tail curling out behind
  w.put(H, w.ink, turn(new Profile([[-0.1 * u, 0.1 * u], [-0.04 * u, 0.13 * u], [0.04 * u, 0.12 * u]]), 14, 2));
  const tl = [V(0, -0.05 * u, -0.1 * u), V(0.04 * u, -0.14 * u, -0.2 * u), V(0.12 * u, -0.1 * u, -0.3 * u), V(0.16 * u, 0.02 * u, -0.3 * u)];
  w.put(H, w.ink, tube(tl, (t) => (0.026 - 0.014 * t) * u, 6, 12));
  w.put(H, w.ink, plate([[0, 0.07], [0.05, -0.02], [0, 0.0], [-0.05, -0.02]].map(([x, y]): Pt => [x * u, y * u]), 0.02 * u, 0.006 * u), at(tl[3].x, tl[3].y + 0.035 * u, tl[3].z, 0, Math.PI / 2, -0.3));

  // ---- the head: a big round ink head, swept horns, violet slit eyes and grin, a screw-eye on the crown with its cut string
  const hr = 0.17 * u, hy = 0.15 * u;
  w.ball(N, w.ink, hr, 0, hy, 0, 16);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, tube([V(x * 0.08 * u, hy + 0.1 * u, 0), V(x * 0.15 * u, hy + 0.16 * u, -0.02 * u), V(x * 0.19 * u, hy + 0.26 * u, -0.05 * u), V(x * 0.17 * u, hy + 0.33 * u, -0.08 * u)], (t) => (0.04 * (1 - t) + 0.005) * u, 8, 10));
    w.put(N, w.brass, tube([V(x * 0.1 * u, hy + 0.115 * u, -0.005 * u), V(x * 0.13 * u, hy + 0.14 * u, -0.012 * u)], k(0.038 * u), 8));
    w.put(N, glow, ballGeo(0.03 * u, 8), at(x * 0.065 * u, hy + 0.025 * u, hr * 0.93, 0, 0, x * 0.45, 1.6, 0.5, 0.5));
  }
  w.put(N, glow, ballGeo(0.025 * u, 8), at(0, hy - 0.07 * u, hr * 0.9, 0, 0, 0, 2.8, 0.45, 0.5));
  w.put(N, w.brass, tube(ring(V(0, hy + hr + 0.03 * u, 0), 0.02 * u), k(0.006 * u), 5, 14));
  w.put(N, w.pewter, tube([V(0, hy + hr + 0.05 * u, 0), V(0.02 * u, hy + hr + 0.13 * u, -0.02 * u), V(0.06 * u, hy + hr + 0.17 * u, -0.01 * u)], k(0.004 * u), 4, 6));

  w.finish();
}

/** A small upright loop (a screw-eye) round a centre, in the y-z plane */
function ring(c: Vector3, r: number): Vector3[] {
  const pts: Vector3[] = [];
  for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI * 2; pts.push(V(c.x, c.y + Math.sin(a) * r, c.z + Math.cos(a) * r)); }
  return pts;
}

const design: UnitDesign = { proportions: { scale: 0.72, bulk: 0.8, headSize: 1.35, legLength: 0.9 }, build: puppet };
export default design;
