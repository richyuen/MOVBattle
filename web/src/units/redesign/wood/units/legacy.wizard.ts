import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, stroke, plate, at, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The Wizard (the Custom Wizard of 2026-12-18, made the Legacy Wizard on the kit audit): a lathe-turned old wizard like a chess piece. A long team-enamel robe belled
// out like a skittle with brass bands and a rope belt, a tall pointed cap with a broad brim and a bent tip, a long
// forked grey beard under bushy grey brows. His right hand holds a plain pewter arming sword with a brass cross-guard;
// his left a knotted walnut staff with a pale-blue crystal held in brass claws at its head, lit from inside.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The game's own weapon node of that name in the hand, a matrix undoing its scale, and its parts by name; the hand itself when it has none */
function held(ctx: DesignContext, hand: TransformNode, name: string): { node: TransformNode; G: Matrix; sy: number; part: (n: string) => TransformNode | undefined } {
  const node = ctx.body.root.getChildTransformNodes(false).find((n) => n.name === name && n.parent === hand);
  if (!node) return { node: hand, G: Matrix.Translation(0, 0.27 * ctx.m.s, 0), sy: ctx.m.s, part: () => undefined };
  const sy = node.scaling.y || 1, g = 1 / sy;
  return { node, G: Matrix.Scaling(g, g, g), sy, part: (n) => node.getChildTransformNodes(true).find((c) => c.name === n) };
}

function wizard(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const grey: Stain = { mat: ctx.mat("wood", new Color3(0.78, 0.78, 0.8), { roughness: 0.5, emissive: new Color3(0.07, 0.07, 0.075) }), grain: 0.15 };
  const crystal: Stain = { mat: ctx.mat("wood", new Color3(0.6, 0.88, 1), { roughness: 0.15, emissive: new Color3(0.35, 0.7, 1) }), grain: 0 };
  const T = b.torso, H = b.hip, N = b.neck;

  // ---- the robe: a team-enamel bell from the hip down past the knees, a fitted bodice up to the shoulders
  const skirt = new Profile([[-0.62 * u, 0.22 * u], [-0.5 * u, 0.2 * u], [-0.3 * u, 0.17 * u], [-0.1 * u, 0.15 * u], [0.04 * u, 0.15 * u], [0.1 * u, 0.12 * u]]);
  w.put(H, w.team, turn(skirt, 22, 3));
  // a brass hem band and a darker underskirt showing at the hem
  w.put(H, w.brass, coat(skirt, k(-0.6 * u), k(-0.56 * u), 0.006 * u, 22, 1));
  w.put(H, w.ink, turn(new Profile([[-0.66 * u, 0.0], [-0.65 * u, 0.2 * u], [-0.62 * u, 0.21 * u]]), 22, 1));
  const bodice = new Profile([[-0.06 * u, 0.15 * u], [0.06 * u, 0.16 * u], [top - 0.06 * u, 0.15 * u], [top + 0.02 * u, 0.11 * u], [top + 0.06 * u, 0.05 * u]]);
  w.put(T, w.team, turn(bodice, 20, 3));
  // the rope belt, knotted at the front with two hanging ends
  w.put(T, w.ivory, coat(bodice, k(-0.02 * u), k(0.02 * u), 0.01 * u, 20, 1));
  for (const x of [-0.025, 0.025]) w.put(T, w.ivory, tube([V(x * u, 0, 0.165 * u), V(x * 1.6 * u, -0.12 * u, 0.18 * u), V(x * 1.4 * u, -0.22 * u, 0.2 * u)], k(0.012 * u), 5, 6));
  w.ball(T, w.ivory, 0.024 * u, 0, 0, 0.168 * u, 8);
  // a brass clasp at the collar
  w.ball(T, w.brass, 0.028 * u, 0, top - 0.01 * u, 0.12 * u, 8);

  // ---- limbs: wide team sleeves with brass cuffs over maple hands; walnut shins under the robe on ink shoes
  for (const s of lr) {
    w.ball(s.sh, w.team, 0.075 * u, 0, 0, 0, 10);
    const ua = w.limb(s.sh, m.upperArm, 0.065 * u, 0.07 * u, w.team, w.team, 0.075 * u);
    w.put(s.sh, w.brass, coat(ua, k(-m.upperArm * 0.98), k(-m.upperArm * 0.9), 0.006 * u, 14, 1));
    const fa = w.limb(s.el, m.foreArm, 0.08 * u, 0.1 * u, w.team, w.team, 0.08 * u);
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.9), k(-m.foreArm * 0.82), 0.008 * u, 14, 1));
    w.fist(s.ha, 0.058 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.06 * u, 0.05 * u, w.walnut, w.walnut, 0.06 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.05 * u, 0.04 * u, w.walnut, w.walnut, 0.05 * u);
    w.clog(s.kn, 0.07 * u, 0.16 * u, 0.06 * u, w.ink, w.walnut);
  }

  // ---- head: an old man's round face, big nose, bushy grey brows, a long forked grey beard
  const hu = u;
  const head = new Profile([[-0.03, 0.06], [0.0, 0.11], [0.06, 0.145], [0.14, 0.152], [0.22, 0.135], [0.27, 0.09], [0.29, 0]], hu);
  w.put(N, w.maple, turn(head, 18, 3));
  const rx = 0.15 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // small kind eyes under heavy grey brows that sweep up and out
    w.part(N, "eyes", new Vector3(0, 0.1517 * hu, 0), {}, () => w.put(N, w.ink, stroke(head, F([[x * 0.03, 0.15], [x * 0.055, 0.155], [x * 0.08, 0.15]]), leaf(0.014 * hu), e, rx, 8)));
    w.put(N, grey, stroke(head, F([[x * 0.015, 0.172], [x * 0.06, 0.182], [x * 0.11, 0.19], [x * 0.15, 0.21]]), tail(0.045 * hu), e * 2.2, rx, 12));
    // grey hair over the ears below the brim
    w.put(N, grey, stroke(head, F([[x * 0.13, 0.22], [x * 0.15, 0.15], [x * 0.14, 0.08]]), leaf(0.06 * hu), e * 2.5, rx, 10));
  }
  // long grey hair round the back of the head, from under the brim to the nape
  w.put(N, grey, coat(head, k(-0.02 * hu), (a) => (Math.cos(a) < 0.1 ? 0.26 : -0.03) * hu, e * 3, 28, 4));
  // a big nose
  w.put(N, w.maple, ballGeo(0.034 * hu, 10), at(0, 0.115 * hu, head.r(0.115 * hu) + 0.012 * hu, 0, 0, 0, 1, 1.25, 1));
  // the moustache, drooping into the beard
  for (const x of [-1, 1]) w.put(N, grey, stroke(head, F([[x * 0.005, 0.088], [x * 0.05, 0.08], [x * 0.09, 0.055], [x * 0.1, 0.02]]), tail(0.045 * hu), e * 2.6, rx, 10));
  // the beard: from ear to ear round the jaw, down to the belt in two points
  const side = (a: number) => Math.max(0, Math.abs(Math.sin(a)) - 0.6) / 0.4;
  w.put(N, grey, coat(head, k(-0.03 * hu), (a) => (Math.cos(a) > -0.3 ? 0.06 + 0.12 * side(a) : -0.03) * hu, e * 2.4, 28, 5));
  const beard: Pt[] = [[-0.12, 0.06], [-0.13, -0.05], [-0.11, -0.16], [-0.08, -0.27], [-0.05, -0.36], [-0.02, -0.3], [0, -0.26], [0.02, -0.3], [0.05, -0.36], [0.08, -0.27], [0.11, -0.16], [0.13, -0.05], [0.12, 0.06], [0.05, 0.075], [0, 0.07], [-0.05, 0.075]].map(([x, y]): Pt => [x * hu, y * hu]);
  const BZ = 0.12 * hu, bb = (x: number) => -2.2 * x * x / hu;
  w.put(N, grey, plate(beard, 0.06 * hu, 0.022 * hu, bb), at(0, 0.03 * hu, BZ, 0.22));
  for (const x of [-0.06, 0, 0.06]) {
    const M = at(0, 0.03 * hu, BZ, 0.22);
    w.put(N, w.pewter, tube([V(x * hu, 0.02 * hu, 0.032 * hu + bb(x * hu)), V(x * 1.1 * hu, -0.2 * hu, 0.03 * hu + bb(x * hu))], k(0.006 * hu), 4), M);
  }

  // ---- the hat: a broad brim and a tall cone with a bent tip, team enamel with a brass band and brass stars
  const HM = at(0, 0.2 * hu, -0.01 * hu, -0.1);
  w.put(N, w.team, turn(new Profile([[-0.012, 0], [-0.004, 0.27], [0.004, 0.275], [0.014, 0.2], [0.02, 0.16]], hu), 24, 2), HM);
  const cone = new Profile([[0.0, 0.17], [0.06, 0.155], [0.2, 0.11], [0.34, 0.06], [0.42, 0.03], [0.46, 0]], hu);
  w.put(N, w.team, turn(cone, 20, 3), HM);
  w.put(N, w.brass, coat(cone, k(0.02 * hu), k(0.06 * hu), 0.006 * hu, 20, 1), HM);
  // the bent tip: a short cone tipped back and over
  w.put(N, w.team, tube([V(0, 0.44 * hu, 0), V(0, 0.52 * hu, -0.04 * hu), V(0, 0.56 * hu, -0.11 * hu), V(0, 0.55 * hu, -0.16 * hu)], (t) => (0.03 - 0.026 * t) * hu, 8, 8), HM);
  w.ball(N, w.brass, 0.022 * hu, 0, 0.55 * hu, -0.165 * hu, 8);
  for (const [a, y] of [[0.4, 0.15], [-0.7, 0.26], [1.9, 0.22], [2.8, 0.12]]) {
    const r = cone.r(y * hu) + 0.004 * hu;
    w.ball(N, w.brass, 0.018 * hu, Math.sin(a) * r, y * hu, Math.cos(a) * r, 6);
  }

  // ---- right hand: the arming sword, drawn on the game's own blade (its +Y runs up the blade) so it is where the swings think it is
  const sword = held(ctx, b.rightHand, "blade");
  const gy = (sword.part("guard")?.position.y ?? -0.19) * sword.sy, py = (sword.part("bladePoint")?.position.y ?? 0.23) * sword.sy + 0.05 * u;
  const pmy = (sword.part("pommel")?.position.y ?? -0.29) * sword.sy;
  const BL = py - gy, SN = sword.node, SG = sword.G;
  w.put(SN, w.pewter, plate([[-0.04, 0], [-0.038, 0.82], [0, 1], [0.038, 0.82], [0.04, 0]].map(([x, y]): Pt => [x * u, y * BL + gy]), 0.022 * u, 0.008 * u), SG);
  w.put(SN, w.walnut, plate([[-0.008, 0.04], [-0.008, 0.75], [0.008, 0.75], [0.008, 0.04]].map(([x, y]): Pt => [x * u, y * BL + gy]), 0.026 * u, 0.004 * u), SG);
  w.put(SN, w.brass, tube([V(-0.15 * u, gy, 0), V(0, gy - 0.01 * u, 0), V(0.15 * u, gy, 0)], k(0.022 * u), 8), SG);
  for (const x of [-1, 1]) { const p = Vector3.TransformCoordinates(V(x * 0.15 * u, gy, 0), SG); w.ball(SN, w.brass, 0.03 * u, p.x, p.y, p.z, 8); }
  w.put(SN, w.leather, turn(new Profile([[pmy + 0.03 * u, 0.026 * u], [pmy + 0.05 * u, 0.03 * u], [gy - 0.02 * u, 0.03 * u], [gy, 0.032 * u]]), 10, 2), SG);
  w.put(SN, w.brass, turn(new Profile([[pmy - 0.03 * u, 0], [pmy - 0.01 * u, 0.04 * u], [pmy + 0.02 * u, 0.05 * u], [pmy + 0.04 * u, 0.03 * u]]), 12, 2), SG);

  // ---- left hand: the staff, drawn on the game's own staff (+Y up the pole): a knotted walnut pole, the crystal in brass claws at its head
  const staff = held(ctx, b.leftHand, "staff");
  const PN = staff.node, P = staff.G;
  const cy = (staff.part("orb")?.position.y ?? 0.59) * staff.sy;
  const y0 = -0.62 * u, y1 = cy - 0.1 * u, r = 0.03 * u;
  const pole: Vector3[] = Array.from({ length: 13 }, (_, j) => { const t = j / 12; return V(Math.sin(t * 9) * 0.012 * u, y0 + (y1 - y0) * t, Math.cos(t * 7) * 0.01 * u); });
  w.put(PN, w.walnut, tube(pole, (t) => r * (0.85 + 0.25 * t + 0.25 * Math.max(0, Math.sin(t * 40))), 8, 26), P);
  w.put(PN, w.brass, turn(new Profile([[y0 - 0.02 * u, 0], [y0, r * 1.1], [y0 + 0.06 * u, r * 1.1], [y0 + 0.07 * u, r]]), 10, 1), P);
  // the brass cup and four claws round the crystal, a double point of pale blue lit from inside
  w.put(PN, w.brass, turn(new Profile([[y1 - 0.04 * u, r], [y1, 0.05 * u], [y1 + 0.03 * u, 0.06 * u], [y1 + 0.04 * u, 0.04 * u]]), 12, 2), P);
  for (let j = 0; j < 4; j++) {
    const a = (j / 4) * Math.PI * 2 + 0.4, c = Math.cos(a), sn = Math.sin(a);
    w.put(PN, w.brass, tube([V(c * 0.05 * u, y1 + 0.02 * u, sn * 0.05 * u), V(c * 0.085 * u, cy, sn * 0.085 * u), V(c * 0.05 * u, cy + 0.1 * u, sn * 0.05 * u)], (t) => (0.012 - 0.006 * t) * u, 5, 8), P);
  }
  w.put(PN, crystal, turn(new Profile([[cy - 0.09 * u, 0], [cy - 0.02 * u, 0.065 * u], [cy + 0.05 * u, 0.065 * u], [cy + 0.17 * u, 0]]), 6, 1), P);
  w.put(PN, w.flame, ballGeo(0.03 * u, 8), at(0, cy, 0).multiply(P));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.15, bulk: 1.0, headSize: 1.05 }, build: wizard };
export default design;
