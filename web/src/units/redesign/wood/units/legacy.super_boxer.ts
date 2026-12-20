import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The rocket puncher: a long, lean racing champion with a firework rocket strapped to his back, its flame roaring under
// him, a team scarf streaming out behind, winged heels, and two great team boxing gloves on coiled brass springs, so
// every punch shoots out and snaps back. Racer's leather cap, goggles up, gritted grin. All speed, all fist.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function superBoxer(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY, sw = m.shoulderX;
  const jet: Stain = { mat: ctx.mat("wood", new Color3(1, 0.85, 0.45), { roughness: 0.2, emissive: new Color3(1, 0.75, 0.3) }), grain: 0 };

  // ---- a lean wedge of a body: wide shoulders, a wasp waist, in a team racing suit with an ivory stripe and a number
  const chest = new Profile([[-0.08 * u, 0.12 * u], [0, 0.13 * u], [top * 0.4, sw * 0.62], [top * 0.85, sw * 0.82], [top + 0.02 * u, sw * 0.7], [m.torso - 0.03 * u, 0.12 * u], [m.torso + 0.01 * u, 0.08 * u]]);
  w.put(b.torso, w.maple, turn(chest, 22, 3));
  w.put(b.torso, w.team, coat(chest, k(-0.07 * u), (a) => top + (0.04 - 0.04 * Math.abs(Math.cos(a)) ** 4) * u, 0.01 * u, 24, 6));
  const rxC = sw * 0.75;
  w.put(b.torso, w.ivory, stroke(chest, [[0, -0.05 * u], [0, top * 0.5], [0, top - 0.02 * u]], k(0.05 * u), 0.018 * u, rxC, 10));
  // the roundel with his number on it
  const ny = top * 0.55, nz = chest.r(ny) + 0.02 * u;
  const disc: Pt[] = Array.from({ length: 18 }, (_, j): Pt => { const a = (j / 18) * Math.PI * 2; return [Math.cos(a) * 0.085 * u, Math.sin(a) * 0.085 * u]; });
  w.put(b.torso, w.ivory, plate(disc, 0.025 * u, 0.008 * u), at(0, ny, nz, -0.2));
  w.put(b.torso, w.ink, plate([[0.012, -0.055], [0.012, 0.055], [-0.005, 0.055], [-0.03, 0.03], [-0.03, 0.018], [-0.012, 0.03], [-0.012, -0.055]].map(([x, y]): Pt => [x * u, y * u]), 0.02 * u, 0.005 * u), at(0, ny, nz + 0.01 * u, -0.2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.13, 0], [-0.09, 0.14], [0, 0.15], [0.04, 0.12]], u), 18, 2));
  const yoke = new Profile([[-sw, 0.06 * u], [-sw * 0.6, 0.07 * u], [0, 0.06 * u], [sw * 0.6, 0.07 * u], [sw, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  // ---- the rocket on his back
  const rz = -chest.r(top * 0.5) - 0.13 * u, ry = -0.16 * u;
  const RM = at(0, ry, rz, 0, 0, 0, 1.15, 1.5, 1.15);
  const rocket = new Profile([[0, 0.09], [0.05, 0.12], [0.55, 0.125], [0.7, 0.11], [0.82, 0.06], [0.88, 0]], u);
  w.put(b.torso, w.team, turn(rocket, 20, 3), RM);
  w.put(b.torso, w.ivory, coat(rocket, k(0.56 * u), (a) => (0.66 + 0.02 * Math.sin(a * 3)) * u, 0.008 * u, 20, 3), RM);
  for (const y of [0.06, 0.3, 0.52]) w.put(b.torso, w.brass, coat(rocket, k((y - 0.02) * u), k((y + 0.02) * u), 0.012 * u, 20, 1), RM);
  // the nozzle and the flame roaring out of it
  w.put(b.torso, w.pewter, turn(new Profile([[-0.12, 0.11], [-0.09, 0.1], [-0.03, 0.07], [0.01, 0.08]], u), 16, 2), RM);
  w.put(b.torso, w.flame, turn(new Profile([[-0.5, 0], [-0.38, 0.05], [-0.22, 0.1], [-0.12, 0.095], [-0.1, 0.06]], u), 12, 3), RM);
  w.put(b.torso, jet, turn(new Profile([[-0.3, 0], [-0.22, 0.045], [-0.13, 0.06], [-0.11, 0.03]], u), 10, 2), at(0, 0, 0.0).multiply(RM));
  // four fins
  const fin: Pt[] = [[0, 0.26], [0.1, 0.1], [0.13, -0.08], [0.09, -0.1], [0, 0.02]].map(([x, y]): Pt => [x * 1.6 * u, y * 1.4 * u]);
  for (let j = 0; j < 4; j++) {
    const a = Math.PI / 4 + (j * Math.PI) / 2;
    w.put(b.torso, j % 2 ? w.ivory : w.team, plate(fin.map(([x, y]): Pt => [x + 0.1 * u, y]), 0.025 * u, 0.008 * u), at(0, 0.06 * u, 0, 0, a - Math.PI / 2).multiply(RM));
  }
  // straps: two leather bands round the chest, a bracket off his back
  for (const y of [top * 0.35, top * 0.8]) {
    w.put(b.torso, w.leather, coat(chest, k(y - 0.025 * u), k(y + 0.025 * u), 0.02 * u, 24, 1));
    w.put(b.torso, w.leather, tube([V(0, y, -chest.r(y) + 0.02 * u), V(0, y, rz)], k(0.035 * u), 8));
  }

  // ---- the scarf, tied at the throat and streaming out behind
  const ny0 = m.torso - 0.02 * u;
  const knot: Vector3[] = Array.from({ length: 19 }, (_, j) => { const a = (j / 18) * Math.PI * 2; return V(Math.sin(a) * 0.12 * u, ny0, Math.cos(a) * 0.12 * u); });
  w.put(b.torso, w.team, tube(knot, k(0.045 * u), 8));
  const sc: Vector3[] = [];
  for (let j = 0; j <= 8; j++) { const t = j / 8; sc.push(V((0.1 + t * 0.62) * u, ny0 + (0.0 - t * 0.04) * u + Math.sin(t * 9) * 0.06 * u, -0.08 * u - t * 0.55 * u)); }
  // (a part of its own, lifted by his speed and sprung: render/unitLife.ts)
  w.part(b.torso, "sway", sc[0], { droop: 0.25 }, () => {
    w.put(b.torso, w.team, tube(sc, (t) => (0.065 - t * 0.015) * u, 8, 18));
    w.put(b.torso, w.ivory, tube([sc[8], sc[8].add(V(0.02 * u, -0.02 * u, -0.06 * u))], k(0.045 * u), 8));
  });

  // ---- limbs: long and lean; spring forearms; gloves
  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.065 * u, 0.055 * u, w.maple, w.walnut, 0.075 * u);
    w.put(s.sh, w.team, turn(new Profile([[-0.12, 0.085], [-0.08, 0.095], [0.0, 0.095], [0.05, 0.065], [0.075, 0]], u), 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.25));
    // the forearm is a coiled brass spring round a walnut rod
    w.peg(s.el, w.walnut, 0.06 * u);
    const L = m.foreArm;
    w.put(s.el, w.walnut, tube([V(0, -0.02 * u, 0), V(0, -L + 0.02 * u, 0)], k(0.025 * u), 8));
    const coil: Vector3[] = [];
    const turns = 4.5;
    for (let j = 0; j <= 44; j++) { const t = j / 44, a = t * turns * Math.PI * 2; coil.push(V(Math.sin(a) * 0.055 * u, -0.05 * u - t * (L - 0.1 * u), Math.cos(a) * 0.055 * u)); }
    w.put(s.el, w.brass, tube(coil, k(0.014 * u), 6));
    // the glove: a fat team mitt, an ivory cuff, a thumb, a brass lace
    const mitt = new Profile([[-0.12, 0], [-0.09, 0.09], [0, 0.12], [0.08, 0.105], [0.11, 0.08]], u * 1.55);
    const gM = at(0, -0.17 * u, 0.02 * u);
    w.put(s.ha, w.team, turn(mitt, 16, 2), gM);
    const cuff = new Profile([[0, 0.1], [0.02, 0.125], [0.1, 0.125], [0.12, 0.1]], u);
    w.put(s.ha, w.ivory, turn(cuff, 16, 1), at(0, -0.05 * u, 0));
    w.put(s.ha, w.team, ballGeo(0.07 * u, 10), at(-s.sx * 0.15 * u, -0.17 * u, 0.06 * u, 0, 0, 0, 0.8, 1.2, 0.9));
    w.put(s.ha, w.brass, tube([V(0, -0.03 * u, 0.13 * u), V(0, -0.12 * u, 0.18 * u)], k(0.014 * u), 6));
    // legs: long and lean, ink-striped socks, winged racing heels
    w.limb(s.hp, m.thigh, 0.075 * u, 0.062 * u, w.oak, w.walnut, 0.085 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.062 * u, 0.052 * u, w.maple, w.walnut, 0.066 * u);
    w.put(s.kn, w.ivory, coat(sh, k(-m.shin * 0.85), k(-m.shin * 0.55), 0.01 * u, 14, 2));
    w.put(s.kn, w.ink, coat(sh, k(-m.shin * 0.66), k(-m.shin * 0.6), 0.014 * u, 14, 1));
    w.clog(s.kn, 0.08 * u, 0.17 * u, 0.08 * u, w.ivory, w.ink);
    const wing: Pt[] = [[0, 0], [0.04, 0.05], [0.11, 0.07], [0.09, 0.04], [0.13, 0.035], [0.1, 0.01], [0.12, -0.01], [0.06, -0.02]].map(([x, y]): Pt => [x * u, y * u]);
    w.put(s.kn, w.brass, plate(wing, 0.015 * u, 0.005 * u), at(s.sx * 0.065 * u, -m.shin + 0.08 * u, -0.02 * u, 0, s.sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0.3).multiply(Matrix.Scaling(1, 1, 1)));
  }

  // ---- head: a long jaw, a racer's leather cap, goggles pushed up, a gritted grin
  const hu = u * 1.0;
  const head = new Profile([[-0.05, 0.04], [-0.02, 0.1], [0.05, 0.14], [0.15, 0.15], [0.25, 0.13], [0.31, 0.07], [0.32, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.15 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.165], [x * 0.055, 0.17], [x * 0.095, 0.18]]), tail(0.03 * hu), e * 1.4, rx, 8));
    w.part(b.neck, "eyes", new Vector3(0, 0.1513 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.148], [x * 0.058, 0.15], [x * 0.088, 0.156]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.1 * hu, 0.1 * hu, 0.024 * hu, 0.018 * hu, e * 0.7, rx));
  }
  // the grin: an ink slot with an ivory row of teeth in it
  w.put(b.neck, w.ink, stroke(head, F([[-0.07, 0.07], [-0.03, 0.055], [0.03, 0.055], [0.07, 0.07]]), leaf(0.035 * hu), e, rx, 12));
  w.put(b.neck, w.ivory, stroke(head, F([[-0.055, 0.066], [-0.02, 0.058], [0.02, 0.058], [0.055, 0.066]]), leaf(0.014 * hu), e * 1.5, rx, 12));
  // the cap
  w.put(b.neck, w.leather, coat(head, (a) => (Math.cos(a) > 0.3 ? 0.21 + 0.03 * Math.cos(a) : 0.06) * hu, k(0.322 * hu), e * 1.6, 24, 4));
  for (const x of [-1, 1]) w.put(b.neck, w.leather, plate(F([[0.04, 0.06], [0.05, -0.04], [0.02, -0.09], [-0.03, -0.08], [-0.04, 0.06]]), 0.025 * hu, 0.01 * hu), at(x * 0.145 * hu, 0.12 * hu, -0.01 * hu, 0, x * Math.PI / 2));
  // goggles up on the brow: brass rims, amber glass
  const gy = 0.25 * hu;
  for (const x of [-1, 1]) {
    const gx = x * 0.055 * hu, a = gx / rx, r = head.r(gy) + 0.02 * hu;
    const p = V(Math.sin(a) * r, gy, Math.cos(a) * r);
    const gm = at(p.x, p.y, p.z, Math.PI / 2 - 0.5, a);
    w.put(b.neck, w.brass, turn(new Profile([[0, 0.05], [0.01, 0.055], [0.03, 0.05], [0.035, 0.04]], hu), 14, 1), gm);
    w.put(b.neck, w.flame, turn(new Profile([[0.03, 0.042], [0.04, 0.03], [0.042, 0]], hu), 14, 1), gm);
  }
  w.put(b.neck, w.leather, coat(head, k(gy - 0.015 * hu), k(gy + 0.015 * hu), e * 2.2, 24, 1));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.4, bulk: 0.95, legLength: 1.15, armLength: 1.1 }, build: superBoxer };
export default design;
