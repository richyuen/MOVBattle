import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, roundRect, sides } from "../shop";

// The king: he brought his throne to the battle. A big stout royal doll in a long gown and an ermine cape, his high-backed
// throne strapped to his back like a rucksack so its carved crest and knobbed posts stand up behind his head, a velvet
// cap with an orb on top, and a flamberge taller than a squire: a wavy flame blade with a crescent guard.

/** A flame-bladed sword seen face on: wavy edges narrowing to a long point; y runs from the guard up */
function flame(len: number, w0: number, waves: number, amp: number): Pt[] {
  const n = 48, right: Pt[] = [];
  for (let j = 0; j < n; j++) {
    const t = j / n;
    const taper = t < 0.84 ? 1 - 0.3 * t : (1 - 0.3 * 0.84) * (1 - (t - 0.84) / 0.16);
    const wave = t > 0.12 && t < 0.84 ? amp * Math.sin(((t - 0.12) / 0.72) * waves * Math.PI * 2) * Math.min(1, (0.84 - t) * 8, (t - 0.12) * 8) : 0;
    right.push([w0 * taper * (1 + wave), t * len]);
  }
  const left = [...right].reverse().map(([x, y]): Pt => [-x, y]);
  return [...right, [0, len], ...left];
}

function king(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // the gown: a wide bell from the waist to the knee, enamel, a brass hem
  const drop = m.thigh + 0.05 * u;
  const gown = new Profile([[-drop, 0.27 * u], [-drop + 0.02 * u, 0.3 * u], [-drop + 0.08 * u, 0.295 * u], [-drop * 0.55, 0.25 * u], [-drop * 0.2, 0.2 * u], [0, 0.18 * u], [0.06 * u, 0.16 * u]]);
  w.put(b.hip, w.team, turn(gown, 28, 3));
  w.put(b.hip, w.walnut, coat(gown, k(-drop + 0.004 * u), (a) => -drop + (0.07 + 0.008 * Math.sin(a * 7)) * u, 0.012 * u, 32, 2));
  w.put(b.hip, w.brass, coat(gown, k(-drop + 0.08 * u), k(-drop + 0.11 * u), 0.014 * u, 28, 1));
  w.put(b.hip, w.brass, coat(gown, k(-0.03 * u), k(0.02 * u), 0.016 * u, 28, 1));
  w.put(b.hip, w.maple, blob(gown, 0.12 * u, -drop * 0.5, 0.035 * u, 0.025 * u, 0.014 * u, 0.25 * u, 0.25, 3));

  // the chest: a barrel-round doublet, enamel, gold-buttoned
  const chest = new Profile([[-0.08, 0.17], [0.0, 0.2], [0.14, 0.22], [0.28, 0.22], [0.38, 0.19], [0.44, 0.1], [0.48, 0.06]], u);
  w.put(b.torso, w.oak, turn(chest, 24, 3));
  w.put(b.torso, w.team, coat(chest, k(-0.07 * u), (a) => (0.3 + 0.012 * Math.sin(a * 4)) * u, 0.01 * u, 26, 6));
  for (const y of [0.04, 0.13, 0.22]) w.ball(b.torso, w.brass, 0.022 * u, 0, y * u, chest.r(y * u) + 0.012 * u, 8);
  // ermine cape round the shoulders
  const mantle = new Profile([[top - 0.17 * u, 0.25 * u], [top - 0.15 * u, 0.265 * u], [top - 0.05 * u, 0.25 * u], [top + 0.04 * u, 0.17 * u], [top + 0.08 * u, 0.09 * u]]);
  w.put(b.torso, w.ivory, turn(mantle, 26, 3));
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2, y = top - (j % 2 ? 0.06 : 0.11) * u, rxm = mantle.r(y);
    w.put(b.torso, w.ink, blob(mantle, a * rxm, y, 0.012 * u, 0.026 * u, 0.012 * u, rxm));
  }
  w.ball(b.torso, w.brass, 0.045 * u, 0, top - 0.07 * u, mantle.r(top - 0.07 * u) + 0.02 * u, 10);

  // the throne on his back: a tall carved chair back, upholstered in enamel, with its seat and legs sticking out behind
  const tz = -chest.r(0.2 * u) - 0.06 * u;
  const TW = 0.66 * u, TH = 1.32 * u, ty0 = -0.22 * u;
  const crest: Pt[] = [];
  for (let j = 16; j >= 0; j--) { const t = j / 16, x = (t - 0.5) * TW; crest.push([x, TH + 0.14 * u * Math.cos((t - 0.5) * Math.PI) + 0.05 * u * Math.max(0, Math.cos((t - 0.5) * Math.PI * 6))]); }
  const backPts: Pt[] = [[TW / 2, 0], ...crest, [-TW / 2, 0]];
  const TM = at(0, ty0, tz);
  w.put(b.torso, w.walnut, plate(backPts, 0.07 * u, 0.02 * u), TM);
  // the upholstered panel, front and back faces
  const pad = roundRect(TW - 0.18 * u, TH - 0.3 * u, 0.08 * u, 4).map(([x, y]): Pt => [x, y + TH / 2 + 0.03 * u]);
  for (const z of [1, -1]) w.put(b.torso, w.team, plate(pad, 0.03 * u, 0.012 * u), at(0, 0, z * 0.035 * u).multiply(TM));
  // brass studs above and below the padding, on the outside face
  for (let j = 0; j < 9; j++) {
    const x = (j / 8 - 0.5) * (TW - 0.16 * u);
    w.ball(b.torso, w.brass, 0.02 * u, x, ty0 + 0.08 * u, tz - 0.05 * u, 6);
    w.ball(b.torso, w.brass, 0.02 * u, x, ty0 + TH - 0.08 * u, tz - 0.05 * u, 6);
  }
  // the turned side posts with enamel knob finials
  const postP = new Profile([[-0.42, 0.03], [-0.4, 0.045], [-0.3, 0.035], [0.0, 0.045], [0.15, 0.03], [0.3, 0.045], [0.5, 0.032], [0.75, 0.045], [1.0, 0.032], [1.2, 0.045], [1.36, 0.035], [1.4, 0.03]], u);
  for (const sx of [-1, 1]) {
    w.put(b.torso, w.oak, turn(postP, 12, 2), at(sx * TW / 2, ty0, tz));
    w.ball(b.torso, w.team, 0.075 * u, sx * TW / 2, ty0 + 1.46 * u, tz, 12);
    w.ball(b.torso, w.brass, 0.03 * u, sx * TW / 2, ty0 + 1.56 * u, tz, 8);
  }
  // the seat, sticking out behind, cushion on top, and the two front legs hanging off its far edge
  const SD = 0.42 * u, sy = ty0 + 0.02 * u;
  w.put(b.torso, w.walnut, plate(roundRect(TW + 0.04 * u, SD, 0.04 * u, 2), 0.06 * u, 0.02 * u), at(0, sy, tz - SD / 2, Math.PI / 2));
  w.put(b.torso, w.team, plate(roundRect(TW - 0.06 * u, SD - 0.1 * u, 0.06 * u, 3), 0.06 * u, 0.025 * u), at(0, sy + 0.05 * u, tz - SD / 2 - 0.01 * u, Math.PI / 2));
  for (const sx of [-1, 1]) w.put(b.torso, w.oak, turn(new Profile([[-0.3, 0.035], [-0.27, 0.045], [-0.2, 0.03], [-0.1, 0.042], [0.0, 0.03]], u), 10, 2), at(sx * (TW / 2 - 0.02 * u), sy, tz - SD + 0.04 * u));
  // the crest jewel
  w.ball(b.torso, w.brass, 0.055 * u, 0, ty0 + TH + 0.19 * u, tz + 0.02 * u, 10);
  // two leather straps bracket it to his back
  for (const y of [0.05, 0.3]) w.put(b.torso, w.leather, tube([new Vector3(0, y * u, -chest.r(y * u) + 0.03 * u), new Vector3(0, y * u, tz + 0.02 * u)], k(0.03 * u), 8));
  w.put(b.torso, w.leather, coat(chest, k(0.27 * u), k(0.32 * u), 0.014 * u, 24, 1));

  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.07 * u], [0, 0.06 * u], [m.shoulderX * 0.7, 0.07 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.16, 0], [-0.1, 0.15], [0, 0.19], [0.06, 0.18]], u), 18, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.075 * u, 0.064 * u, w.maple, w.walnut, 0.085 * u);
    // puffed enamel sleeve heads
    const puff = new Profile([[-0.17, 0.09], [-0.15, 0.11], [-0.06, 0.125], [0.02, 0.11], [0.06, 0.07], [0.08, 0]], u);
    w.put(s.sh, w.team, turn(puff, 18, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.2));
    w.put(s.sh, w.brass, coat(puff, k(-0.17 * u), k(-0.145 * u), 0.008 * u, 18, 1), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.2));
    const fa = w.limb(s.el, m.foreArm, 0.066 * u, 0.058 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.el, w.team, coat(fa, k(-m.foreArm * 0.82), k(-m.foreArm * 0.6), 0.012 * u, 14, 2));
    w.fist(s.ha, 0.074 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.09 * u, 0.075 * u, w.oak, w.walnut, 0.095 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.078 * u, 0.068 * u, w.maple, w.walnut, 0.082 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-m.shin * 0.85), k(-m.shin * 0.5), 0.012 * u, 14, 3));
    w.clog(s.kn, 0.1 * u, 0.18 * u, 0.1 * u, w.walnut, w.ink);
  }

  // head: a big round bead with a forked walnut beard and a grand upswept moustache
  const hu = u * 1.12;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.11], [0.08, 0.165], [0.17, 0.175], [0.26, 0.15], [0.34, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.175 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.19], [x * 0.065, 0.205], [x * 0.11, 0.19]]), tail(0.036 * hu), e, rx, 10));
    w.part(b.neck, "eyes", new Vector3(0, 0.1557 * hu, 0), {}, () => w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.155], [x * 0.062, 0.16], [x * 0.092, 0.152]]), leaf(0.016 * hu), e, rx, 8)));
    w.put(b.neck, w.rouge, blob(head, x * 0.11 * hu, 0.115 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
    w.put(b.neck, w.walnut, stroke(head, F([[x * 0.0, 0.098], [x * 0.06, 0.1], [x * 0.11, 0.09], [x * 0.15, 0.12], [x * 0.14, 0.145]]), tail(0.05 * hu), e * 2, rx, 14));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.125 * hu, 0.024 * hu, 0.022 * hu, e * 1.6, rx));
  const beard = new Profile([[-0.26, 0], [-0.22, 0.06], [-0.14, 0.11], [-0.04, 0.15], [0.04, 0.14], [0.09, 0.08]], hu);
  for (const x of [-1, 1]) w.put(b.neck, w.walnut, turn(beard, 14, 3), at(x * 0.05 * hu, 0.0, 0.11 * hu, -0.3, 0, -x * 0.18, 0.7, 1, 0.5));
  // the cap of state: a tall velvet dome in enamel on a plain brass circlet, an orb on top
  const band = new Profile([[0.21, 0.172], [0.22, 0.185], [0.26, 0.185], [0.27, 0.172]], hu);
  w.put(b.neck, w.brass, turn(band, 24, 1));
  const dome = new Profile([[0.25, 0.17], [0.3, 0.19], [0.38, 0.2], [0.46, 0.17], [0.52, 0.11], [0.55, 0.05], [0.56, 0]], hu);
  w.put(b.neck, w.team, turn(dome, 24, 3));
  w.ball(b.neck, w.brass, 0.065 * hu, 0, 0.6 * hu, 0, 12);
  w.put(b.neck, w.brass, coat(new Profile([[0.535, 0.0], [0.6, 0.067], [0.665, 0]], hu), k(0.59 * hu), k(0.61 * hu), 0.004 * hu, 14, 1));

  // right hand: the flamberge
  // in this rig the fist's +Y hangs down and +Z runs back up the forearm, so the blade is stood up along -Y,
  // leaning a little forward and out
  const S = Matrix.RotationX(Math.PI + 0.25).multiply(Matrix.RotationZ(lr[1].sx * 0.2));
  const BL = 1.85 * u, gy = 0.15 * u;
  w.put(b.rightHand, w.pewter, plate(flame(BL, 0.085 * u, 5, 0.38).map(([x, y]): Pt => [x, y + gy]), 0.04 * u, 0.016 * u), S);
  // a team fuller down the middle of both faces
  for (const z of [1, -1]) w.put(b.rightHand, w.team, plate([[0.02, 0.06], [0.02, 0.78], [0, 0.84], [-0.02, 0.78], [-0.02, 0.06]].map(([x, y]): Pt => [x * u, y * BL + gy]), 0.012 * u, 0.004 * u), at(0, 0, z * 0.016 * u).multiply(S));
  // the crescent guard, horns curling up the blade
  const horn: Vector3[] = [];
  for (let j = 0; j <= 14; j++) { const t = (j / 14) * 2 - 1; horn.push(new Vector3(t * 0.28 * u, gy + 0.16 * u * t * t * t * t - 0.01 * u, 0)); }
  w.put(b.rightHand, w.brass, tube(horn, (t) => (0.024 + 0.016 * Math.cos((t - 0.5) * Math.PI)) * u, 8), S);
  for (const end of [horn[0], horn[horn.length - 1]]) { const p = Vector3.TransformCoordinates(end, S); w.ball(b.rightHand, w.brass, 0.04 * u, p.x, p.y, p.z, 8); }
  // the long two-hand grip, leather with team wraps, and a big brass pommel
  const grip = new Profile([[-0.34, 0.032], [-0.3, 0.038], [0.1, 0.036], [0.15, 0.042]], u);
  w.put(b.rightHand, w.leather, turn(grip, 10, 2), S);
  for (let j = 0; j < 4; j++) w.put(b.rightHand, w.team, coat(grip, k((-0.26 + j * 0.09) * u), k((-0.23 + j * 0.09) * u), 0.006 * u, 10, 1), S);
  w.put(b.rightHand, w.brass, turn(new Profile([[-0.5, 0], [-0.48, 0.055], [-0.42, 0.075], [-0.36, 0.055], [-0.33, 0.038]], u), 14, 2), S);
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.35, bulk: 1.2 }, build: king };
export default design;
