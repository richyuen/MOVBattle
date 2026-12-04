import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, tail, sides, roundRect } from "../shop";

// The swordcaster: a gaunt haunted showman with a fairground swing-ride on top of his stovepipe hat. Its canopy
// spins, and on the chains of the ride, where the little chairs should be, five swords are flung out whirling round
// his head. He waves them at the enemy with a conductor's baton. Thin as a matchstick, dressed for the opera.

function swordcaster(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const ghost: Stain = { mat: ctx.mat("wood", new Color3(0.5, 1, 0.62), { roughness: 0.3, emissive: new Color3(0.35, 0.95, 0.5) }), grain: 0 };

  // a narrow spindle body: ivory shirt front, a team waistcoat over it, walnut coat round the back
  const body = new Profile([[-0.07, 0.085], [0.0, 0.1], [0.12, 0.1], [0.26, 0.115], [0.34, 0.11], [0.4, 0.07], [0.45, 0.045]], u);
  w.put(b.torso, w.walnut, turn(body, 20, 3));
  w.put(b.torso, w.team, coat(body, k(-0.05 * u), (a) => (0.33 - 0.12 * Math.max(0, Math.cos(a)) ** 6) * u, 0.008 * u, 28, 6));
  // the shirt front showing in a V, and a bow tie
  const rxB = 0.1 * u;
  w.put(b.torso, w.ivory, stroke(body, [[0, 0.36 * u], [0, 0.29 * u], [0, 0.22 * u]], (t) => (0.075 - 0.06 * t) * u, 0.014 * u, rxB, 8));
  for (const x of [-1, 1]) w.put(b.torso, w.ink, plate([[0, 0.012], [0.05, 0.03], [0.055, -0.03], [0, -0.012]].map(([px, py]): Pt => [x * px * u, py * u]), 0.02 * u, 0.006 * u), at(0, 0.355 * u, body.r(0.355 * u) + 0.02 * u, -0.1));
  for (const y of [0.04, 0.11, 0.18]) w.ball(b.torso, w.brass, 0.014 * u, 0, y * u, body.r(y * u) + 0.006 * u, 8);
  // a pocket watch chain across the belly
  w.put(b.torso, w.brass, tube([new Vector3(-0.07 * u, 0.1 * u, body.r(0.1 * u) * 0.75 + 0.01 * u), new Vector3(0, 0.06 * u, body.r(0.06 * u) + 0.012 * u), new Vector3(0.07 * u, 0.1 * u, body.r(0.1 * u) * 0.75 + 0.01 * u)], k(0.005 * u), 5, 10));
  const yoke = new Profile([[-m.shoulderX, 0.032 * u], [0, 0.045 * u], [m.shoulderX, 0.032 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a high stiff collar
  w.put(b.torso, w.ivory, turn(new Profile([[0, 0.06], [0.05, 0.07], [0.07, 0.075]], u), 16, 1), at(0, m.torso - 0.05 * u, -0.01 * u));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.09, 0], [-0.05, 0.085], [0.02, 0.1], [0.05, 0.085]], u), 14, 2));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.036 * u, 0.03 * u, w.walnut, w.ink, 0.045 * u);
    // narrow shoulder pads in enamel
    w.put(s.sh, w.team, turn(new Profile([[-0.06, 0.05], [-0.03, 0.058], [0.02, 0.05], [0.045, 0]], u), 12, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.35));
    const fa = w.limb(s.el, m.foreArm, 0.032 * u, 0.028 * u, w.walnut, w.ink, 0.036 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.8), 0.012 * u, 12, 1));
    w.fist(s.ha, 0.042 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.042 * u, 0.034 * u, w.walnut, w.ink, 0.048 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.034 * u, 0.03 * u, w.walnut, w.ink, 0.038 * u);
    // pointed buckled shoes with ivory spats
    w.clog(s.kn, 0.055 * u, 0.17 * u, 0.06 * u, w.ink, w.walnut);
    w.put(s.kn, w.ivory, turn(new Profile([[-m.shin + 0.04 * u, 0.045 * u], [-m.shin + 0.08 * u, 0.042 * u], [-m.shin + 0.12 * u, 0.036 * u]]), 12, 1));
  }

  // head: a long pale egg with a pointed chin, sunken eyes and a waxed moustache
  const hu = u * 1.3, N = b.neck;
  const head = new Profile([[-0.04, 0], [-0.025, 0.05], [0.04, 0.105], [0.15, 0.122], [0.25, 0.115], [0.31, 0.08], [0.33, 0]], hu);
  w.put(N, w.ivory, turn(head, 22, 3));
  const rx = 0.12 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.walnut, blob(head, x * 0.045 * hu, 0.16 * hu, 0.035 * hu, 0.024 * hu, e * 0.7, rx, 0.2, 3));
    w.put(N, w.ink, stroke(head, F([[x * 0.018, 0.17], [x * 0.048, 0.162], [x * 0.08, 0.172]]), leaf(0.014 * hu), e * 1.4, rx, 8));
    // brows arched high and sly
    w.put(N, w.ink, stroke(head, F([[x * 0.015, 0.19], [x * 0.05, 0.215], [x * 0.09, 0.205]]), tail(0.02 * hu), e * 1.4, rx, 8));
    w.put(N, w.ink, stroke(head, F([[x * 0.004, 0.105], [x * 0.04, 0.1], [x * 0.075, 0.11], [x * 0.09, 0.135], [x * 0.075, 0.145]]), tail(0.03 * hu), e * 1.6, rx, 14));
    w.put(N, w.rouge, blob(head, x * 0.085 * hu, 0.09 * hu, 0.018 * hu, 0.014 * hu, e * 0.7, rx));
  }
  w.put(N, w.ink, stroke(head, F([[-0.03, 0.065], [0, 0.058], [0.035, 0.07]]), leaf(0.01 * hu), e, rx, 6));
  w.put(N, w.maple, turn(new Profile([[0, 0.016], [0.03, 0.013], [0.06, 0]], hu), 8, 2), at(0, 0.135 * hu, head.r(0.135 * hu) - 0.008 * hu, Math.PI / 2 - 0.3));

  // the stovepipe hat, a touch too tall
  const hat = new Profile([[0, 0.15], [0.01, 0.165], [0.022, 0.15], [0.03, 0.12], [0.08, 0.118], [0.22, 0.13], [0.3, 0.13], [0.31, 0.12], [0.315, 0]], hu);
  const HM = at(0, 0.305 * hu, -0.015 * hu, -0.1);
  w.put(N, w.team, turn(hat, 24, 2), HM);
  w.put(N, w.ink, coat(hat, k(0.035 * hu), k(0.08 * hu), 0.006 * hu, 24, 1), HM);
  w.put(N, w.brass, plate(roundRect(0.06 * hu, 0.05 * hu, 0.01 * hu, 2), 0.016 * hu, 0.005 * hu), at(0, 0.058 * hu, hat.r(0.058 * hu) + 0.008 * hu).multiply(HM));
  // the swing-ride on top: a brass spindle, a striped canopy, a pennant
  const spin = new Profile([[0.3, 0.04], [0.33, 0.05], [0.36, 0.025], [0.46, 0.022], [0.48, 0.035], [0.5, 0.02]], hu);
  w.put(N, w.brass, turn(spin, 12, 2), HM);
  const cH = 0.47 * hu;
  const canopy = new Profile([[0, 0.24], [0.012, 0.255], [0.03, 0.25], [0.07, 0.19], [0.12, 0.1], [0.15, 0.04], [0.17, 0]], hu);
  const CM = at(0, cH, 0).multiply(HM);
  w.put(N, w.team, turn(canopy, 24, 2), CM);
  // ivory stripes running up the canopy, a scalloped valance round its rim
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2, rr = 0.2 * hu;
    w.put(N, w.ivory, stroke(canopy, [[a * rr, 0.03 * hu], [a * rr, 0.09 * hu], [a * rr, 0.15 * hu]], (t) => (0.07 - 0.06 * t) * hu, 0.006 * hu, rr, 6), CM);
  }
  const val: Vector3[] = [];
  for (let q = 0; q <= 48; q++) { const a = (q / 48) * Math.PI * 2; val.push(new Vector3(Math.sin(a) * 0.255 * hu, -0.02 * hu - 0.02 * hu * Math.abs(Math.sin(a * 6)), Math.cos(a) * 0.255 * hu)); }
  w.put(N, w.ivory, tube(val, k(0.016 * hu), 6), CM);
  w.put(N, w.brass, turn(new Profile([[0.16, 0.03], [0.2, 0.035], [0.23, 0.02]], hu), 10, 2), CM);
  // a cold ghost-light on the finial, the faction's haunted glow
  w.put(N, ghost, ballGeo14(hu * 1.3), at(0, 0.255 * hu, 0).multiply(CM));
  w.put(N, w.team, plate([[0, 0], [0.12, -0.03], [0.0, -0.065]].map(([x, y]): Pt => [x * hu, y * hu]), 0.008 * hu, 0.003 * hu), at(0.01 * hu, 0.26 * hu, 0, 0, 0.6, 0).multiply(CM));

  // five swords flung out on the ride's chains, whirling; the gap in front is where the next one just flew off
  const n = 5, tilt = 1.05, rim = 0.24 * hu, chain = 0.18 * hu;
  const blade: Pt[] = [[0.026, -0.11], [0.03, -0.3], [0.026, -0.44], [0.0, -0.52], [-0.026, -0.44], [-0.03, -0.3], [-0.026, -0.11]].map(([x, y]): Pt => [x * hu * 1.4, y * hu * 1.4]);
  const grip = new Profile([[-0.11, 0.016], [-0.1, 0.022], [-0.03, 0.02], [-0.02, 0.026], [0, 0.0]], hu * 1.4);
  const guard = new Profile([[-0.08, 0], [-0.07, 0.02], [0.07, 0.02], [0.08, 0]], hu * 1.4);
  for (let j = 0; j < n; j++) {
    const a = (62 + (j * 236) / (n - 1)) * (Math.PI / 180);
    const r0 = new Vector3(Math.sin(a) * rim, -0.025 * hu, Math.cos(a) * rim);
    const dir = new Vector3(Math.sin(a) * Math.sin(tilt), -Math.cos(tilt), Math.cos(a) * Math.sin(tilt));
    const p = r0.add(dir.scale(chain));
    w.put(N, w.brass, tube([r0, p], k(0.006 * hu), 4), CM);
    // turn the sword's -Y onto the chain's line, whatever the handedness
    const down = new Vector3(0, -1, 0), ax = Vector3.Cross(down, dir).normalize(), ang = Math.acos(Vector3.Dot(down, dir));
    let rot = Matrix.RotationAxis(ax, ang);
    if (Vector3.Dot(Vector3.TransformNormal(down, rot), dir) < 0.99) rot = Matrix.RotationAxis(ax, -ang);
    const SM = rot.multiply(Matrix.Translation(p.x, p.y, p.z)).multiply(CM);
    w.put(N, w.brass, ballGeo14(hu), at(0, -0.005 * hu, 0).multiply(SM));
    w.put(N, w.team, turn(grip, 10, 2), SM);
    w.put(N, w.brass, turn(guard, 8, 2), at(0, -0.11 * hu * 1.4, 0, 0, 0, Math.PI / 2).multiply(SM));
    w.put(N, w.pewter, plate(blade, 0.022 * hu, 0.009 * hu), SM);
  }

  // right hand: the conductor's baton, ivory with a brass tip
  const baton = new Profile([[-0.08, 0], [-0.07, 0.022], [-0.02, 0.024], [0.0, 0.016], [0.3, 0.008], [0.32, 0]], u);
  w.put(b.rightHand, w.ivory, turn(baton, 10, 2), held(0, 0).multiply(Matrix.RotationX(0.7)));
  w.put(b.rightHand, w.brass, coat(baton, k(-0.04 * u), k(-0.015 * u), 0.004 * u, 10, 1), held(0, 0).multiply(Matrix.RotationX(0.7)));
  w.put(b.rightHand, ghost, ballGeo14(u * 0.8), at(0, 0.31 * u, 0).multiply(held(0, 0)).multiply(Matrix.RotationX(0.7)));
  w.finish();
}

function ballGeo14(hu: number) {
  return turn(new Profile([[-0.03, 0], [0, 0.03], [0.03, 0]], hu), 10, 3);
}

const design: UnitDesign = { proportions: { scale: 0.95, bulk: 0.75 }, build: swordcaster };
export default design;
