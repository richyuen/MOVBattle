import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The bellower: a short, broad drill sergeant puffed up like a pouter pigeon. His chest swells out over his belt in a
// straining enamel waistcoat, buttons fit to pop; his great round head is thrown back and nearly all mouth, a huge
// wide-open bell of a mouth with teeth and tongue, eyes screwed shut, brows shot up, moustache blown flat out to both
// sides by the blast. No weapon at all: he just takes a breath and bawls the enemy off their feet.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function bellower(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the puffed chest: a turned egg pushed forward, the enamel waistcoat over it ----
  const chest = new Profile([[-0.14, 0.17], [-0.08, 0.2], [0.05, 0.225], [0.18, 0.25], [0.28, 0.25], [0.36, 0.215], [0.42, 0.14], [0.46, 0.08]], u);
  const chestM = Matrix.Scaling(1.05, 1, 1.12).multiply(Matrix.Translation(0, 0, 0.03 * u));
  w.put(b.torso, w.ivory, turn(chest, 24, 3), chestM);
  // waistcoat: enamel all round, with a V opening at the throat showing the shirt
  w.put(b.torso, w.team, coat(chest, k(-0.12 * u), (a) => (Math.cos(a) > 0.82 ? 0.28 - 0.5 * (Math.cos(a) - 0.82) : 0.37) * u, 0.01 * u, 36, 8), chestM);
  for (const y of [-0.06, 0.04, 0.14]) for (const x of [-1, 1]) {
    const a = x * 0.18, r = chest.r(y * u) + 0.012 * u;
    w.ball(b.torso, w.brass, 0.024 * u, Math.sin(a) * r * 1.05, y * u, Math.cos(a) * r * 1.12 + 0.03 * u, 8);
  }
  // a broad leather belt with a brass buckle, under the swell
  w.put(b.torso, w.leather, coat(chest, k(-0.14 * u), k(-0.09 * u), 0.016 * u, 24, 1), chestM);
  w.put(b.torso, w.brass, plate([[-0.05, -0.035], [0.05, -0.035], [0.05, 0.035], [-0.05, 0.035]].map(([x, y]): Pt => [x * u, y * u]), 0.02 * u, 0.006 * u), at(0, -0.115 * u, chest.r(-0.115 * u) * 1.12 + 0.05 * u));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.14, 0], [-0.09, 0.16], [0.02, 0.19], [0.06, 0.17]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.06 * u], [-m.shoulderX * 0.7, 0.07 * u], [0, 0.07 * u], [m.shoulderX * 0.7, 0.07 * u], [m.shoulderX, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a thick neck stump for the head to rock back on
  w.put(b.torso, w.maple, turn(new Profile([[top - 0.04 * u, 0.12 * u], [m.torso, 0.1 * u], [m.torso + 0.04 * u, 0.09 * u]]), 16, 1));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.07 * u, 0.06 * u, w.maple, w.walnut, 0.085 * u);
    // enamel puffed shoulder caps with brass edging
    const cap = new Profile([[-0.12, 0.1], [-0.06, 0.12], [0.02, 0.11], [0.07, 0.06], [0.09, 0]], u);
    w.put(s.sh, w.team, turn(cap, 16, 2), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.3));
    w.put(s.sh, w.brass, coat(cap, k(-0.12 * u), k(-0.1 * u), 0.008 * u, 16, 1), at(s.sx * 0.01 * u, 0, 0, 0, 0, -s.sx * 0.3));
    const fa = w.limb(s.el, m.foreArm, 0.062 * u, 0.056 * u, w.maple, w.walnut, 0.066 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.6), k(-m.foreArm * 0.2), 0.012 * u, 14, 2));
    w.fist(s.ha, 0.074 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.085 * u, 0.072 * u, w.walnut, w.walnut, 0.09 * u);
    w.limb(s.kn, m.shin - 0.06 * u, 0.07 * u, 0.062 * u, w.maple, w.walnut, 0.074 * u);
    w.clog(s.kn, 0.095 * u, 0.16 * u, 0.12 * u, w.ink, w.walnut);
  }

  // ---- head: big, round, thrown back, almost all mouth ----
  const hu = u * 1.25;
  const back = -0.22;
  const HJ = b.torso, H = at(0, m.torso + 0.02 * u, 0, back);
  const head = new Profile([[-0.04, 0.05], [0.0, 0.12], [0.08, 0.175], [0.16, 0.185], [0.25, 0.165], [0.33, 0.1], [0.35, 0]], hu);
  w.put(HJ, w.maple, turn(head, 26, 3), H);
  const rx = 0.185 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // the mouth: a short flared bell set into the face, rouge lips round a dark throat, teeth on top, a tongue below
  const my = 0.1 * hu, mz = head.r(my) - 0.03 * hu;
  const MS = Matrix.Scaling(1.12, 1.2, 1);
  const MM = MS.multiply(Matrix.RotationX(Math.PI / 2)).multiply(Matrix.Translation(0, my, mz)).multiply(H);
  // the throat: an ink cup sunk into the face, so the opening reads dark from any angle
  w.put(HJ, w.ink, turn(new Profile([[-0.02, 0.05], [0.02, 0.08], [0.06, 0.088]], hu), 20, 2), MM);
  // fat rouge lips: a ring round the opening, standing proud of the face
  const lipRing = Array.from({ length: 21 }, (_, q) => { const a = (q / 20) * Math.PI * 2; return V(Math.cos(a) * 0.092 * hu, Math.sin(a) * 0.092 * hu, 0); });
  w.put(HJ, w.rouge, tube(lipRing, k(0.026 * hu), 8), MS.multiply(Matrix.Translation(0, my, mz + 0.062 * hu)).multiply(H));
  // upper teeth: an ivory crescent; tongue: a rouge lump at the bottom of the throat
  const teeth: Pt[] = [];
  for (let q = 0; q <= 8; q++) { const a = Math.PI * (0.18 + 0.64 * (q / 8)); teeth.push([Math.cos(a) * 0.082 * hu, Math.sin(a) * 0.082 * hu]); }
  for (let q = 8; q >= 0; q--) { const a = Math.PI * (0.22 + 0.56 * (q / 8)); teeth.push([Math.cos(a) * 0.058 * hu, Math.sin(a) * 0.06 * hu]); }
  w.put(HJ, w.ivory, plate(teeth, 0.014 * hu, 0.004 * hu), MS.multiply(Matrix.Translation(0, my, mz + 0.064 * hu)).multiply(H));
  w.put(HJ, w.rouge, ballGeo(0.05 * hu, 10), Matrix.Scaling(1.3, 0.5, 0.6).multiply(Matrix.Translation(0, my - 0.05 * hu, mz + 0.06 * hu)).multiply(H));
  // eyes screwed shut: two chevrons; brows shot right up; cheeks blown red
  for (const x of [-1, 1]) {
    w.put(HJ, w.ink, stroke(head, F([[x * 0.115, 0.285], [x * 0.05, 0.262], [x * 0.115, 0.24]]), leaf(0.022 * hu), e, rx, 10), H);
    w.put(HJ, w.ink, stroke(head, F([[x * 0.035, 0.3], [x * 0.075, 0.33], [x * 0.125, 0.318]]), tail(0.03 * hu), e, rx, 10), H);
    w.put(HJ, w.rouge, blob(head, x * 0.15 * hu, 0.19 * hu, 0.032 * hu, 0.026 * hu, e * 0.8, rx), H);
    // the moustache, blown flat out sideways
    w.put(HJ, w.walnut, stroke(head, F([[x * 0.015, 0.205], [x * 0.08, 0.212], [x * 0.16, 0.235], [x * 0.24, 0.26]]), tail(0.04 * hu), e * 1.6, rx, 14), H);
    // big ears
    w.put(HJ, w.maple, ballGeo(0.055 * hu, 8), at(x * 0.185 * hu, 0.17 * hu, -0.02 * hu, 0, 0, 0, 0.45, 1, 0.8).multiply(H));
    // the hair: walnut tufts over the ears, bald on top
    w.put(HJ, w.walnut, blob(head, x * 0.27 * hu, 0.26 * hu, 0.06 * hu, 0.05 * hu, e * 2, rx, 0.3, 4), H);
  }
  // a walnut fringe round the back of the bald head, ear to ear
  w.put(HJ, w.walnut, coat(head, (a) => (Math.cos(a) < 0.1 ? 0.13 + 0.025 * Math.sin(a * 9) : 0.26) * hu, (a) => (Math.cos(a) < 0.1 ? 0.27 : 0.265) * hu, e * 1.8, 36, 4), H);
  // a nose like a knob
  w.put(HJ, w.maple, ballGeo(0.035 * hu, 10), at(0, 0.235 * hu, head.r(0.235 * hu) + 0.008 * hu).multiply(H));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.02, bulk: 1.3, legLength: 0.78, headSize: 1.3, armLength: 0.92 }, build: bellower };
export default design;
