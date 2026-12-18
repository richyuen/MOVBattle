import { type TransformNode } from "@babylonjs/core";
import type { DesignContext } from "../kit";
import { type Pt, type Stain, Profile, turn, coat, stroke, blob, at, Workshop, k, leaf, sides } from "./shop";

/**
 * A plain turned man on foot, for the riders who fight on when their mount falls (kit audit S8; rosterManifest riders): a peg body in a coat,
 * trousers and boots, a round head with an inked face. Each rider's own design adds his hat, dress and weapon on top. Returns what those need.
 */
export interface FootmanLook {
  coat: Stain;
  trousers: Stain;
  boots: Stain;
  /** the face: a grin, a stern set mouth, or soot-smudged */
  face: "grin" | "stern" | "sooty";
  moustache?: boolean;
  /** how far below the waist the coat runs, in u */
  hem?: number;
}

export function footman(ctx: DesignContext, w: Workshop, look: FootmanLook) {
  const { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const T = top / u;
  const lr = sides(ctx);
  const hem = look.hem ?? 0.12;

  // ---- the body: a maple peg under the coat, a belt at the waist
  const bod = new Profile([[-0.12, 0.105], [-0.04, 0.11], [0.12, 0.118], [T - 0.06, 0.122], [T, 0.09], [T + 0.04, 0.045]], u);
  w.put(b.torso, w.maple, turn(bod, 20, 3));
  w.put(b.torso, look.coat, coat(bod, k(-0.11 * u), k((T + 0.01) * u), 0.012 * u, 24, 6));
  w.put(b.torso, w.leather, coat(bod, k(-0.08 * u), k(-0.045 * u), 0.02 * u, 24, 1));
  w.ball(b.torso, w.brass, 0.022 * u, 0, -0.062 * u, bod.r(-0.062 * u) + 0.022 * u, 8);
  // the coat's skirt over the hips
  const sk = new Profile([[-hem - 0.02, 0.15], [-0.06, 0.135], [0.02, 0.115]], u);
  w.put(b.hip, look.coat, turn(sk, 20, 2));
  w.put(b.hip, look.trousers, turn(new Profile([[-0.12, 0], [-0.08, 0.11], [0.02, 0.12], [0.05, 0.11]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.036 * u], [-m.shoulderX * 0.6, 0.046 * u], [0, 0.042 * u], [m.shoulderX * 0.6, 0.046 * u], [m.shoulderX, 0.036 * u]]);
  w.put(b.torso, look.coat, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.042 * u, 0.036 * u, look.coat, w.walnut, 0.05 * u);
    w.limb(s.el, m.foreArm, 0.036 * u, 0.032 * u, look.coat, w.walnut, 0.04 * u);
    w.fist(s.ha, 0.05 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.058 * u, 0.048 * u, look.trousers, w.walnut, 0.062 * u);
    const sh = w.limb(s.kn, m.shin - 0.04 * u, 0.046 * u, 0.042 * u, look.boots, w.walnut, 0.05 * u);
    w.put(s.kn, w.walnut, coat(sh, k(-0.06 * u), k(-0.035 * u), 0.008 * u, 12, 1));
    w.clog(s.kn, 0.07 * u, 0.15 * u, 0.072 * u, look.boots, w.walnut);
  }

  // ---- the head: a maple bead with an inked face
  const hu = u * 1.12, N = b.neck;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.158], [0.15, 0.17], [0.23, 0.15], [0.3, 0.06], [0.31, 0]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(head, F([[x * 0.03, 0.152], [x * 0.06, 0.156], [x * 0.088, 0.15]]), leaf(0.02 * hu), e, rx, 8));
    w.put(N, w.walnut, stroke(head, F(look.face === "stern" ? [[x * 0.03, 0.19], [x * 0.06, 0.188], [x * 0.09, 0.198]] : [[x * 0.03, 0.188], [x * 0.06, 0.198], [x * 0.09, 0.192]]), leaf(0.016 * hu), e, rx, 6));
    w.put(N, w.rouge, blob(head, x * 0.1 * hu, 0.11 * hu, 0.028 * hu, 0.02 * hu, e * 0.7, rx));
    if (look.face === "sooty") w.put(N, w.walnut, blob(head, x * 0.07 * hu, 0.08 * hu + x * 0.02 * hu, 0.035 * hu, 0.025 * hu, e * 0.9, rx, 0.35, x > 0 ? 2 : 5));
  }
  const mouth: Pt[] = look.face === "stern" ? [[-0.035, 0.08], [0, 0.078], [0.035, 0.08]] : [[-0.04, 0.088], [0, 0.072], [0.04, 0.088]];
  w.put(N, look.face === "stern" ? w.ink : w.rouge, stroke(head, F(mouth), leaf(0.018 * hu), e * 1.2, rx, 8));
  w.ball(N, w.maple, 0.024 * hu, 0, 0.12 * hu, head.r(0.12 * hu) + 0.006 * hu, 8);
  if (look.moustache) {
    for (const x of [-1, 1]) w.put(N, w.walnut, stroke(head, F([[x * 0.005, 0.105], [x * 0.06, 0.1], [x * 0.13, 0.115]]), leaf(0.03 * hu), e * 1.6, rx, 8));
  }
  // short walnut hair round the back of the head
  w.put(N, w.walnut, coat(head, (a) => (Math.cos(a) > 0.4 ? 0.26 : 0.06 + 0.02 * Math.sin(a * 6)) * hu, k(0.31 * hu), e * 1.6, 24, 3));

  return { b, m, u, top, lr, hu, N, head, rx };
}

/** A round shield on the forearm, its face out to the side: a turned disc of `face`, rimmed in `rim`, a boss in the middle */
export function forearmShield(w: Workshop, el: TransformNode, sx: number, r: number, face: Stain, rim: Stain, along: number): void {
  const disc = new Profile([[-0.012, r * 0.96], [0, r], [0.02, r * 0.98], [0.03, r * 0.9], [0.034, 0]]);
  const M = at(sx * 0.055 * w.u, -along, 0, 0, 0, -sx * Math.PI / 2);
  w.put(el, face, turn(disc, 26, 2), M);
  w.put(el, rim, coat(disc, k(-0.014), k(0.012), 0.006 * w.u, 28, 1), M);
  w.ball(el, rim, r * 0.18, sx * (0.055 * w.u + 0.035), -along, 0, 10);
}

/** A peaked cap over the head's crown: a turned crown of `cap`, a flat peak out front */
export function peakedCap(w: Workshop, N: TransformNode, hu: number, cap: Stain, peak: Stain): void {
  const crown = new Profile([[0.2, 0.185], [0.24, 0.19], [0.3, 0.17], [0.34, 0.1], [0.35, 0]], hu);
  w.put(N, cap, turn(crown, 22, 3));
  w.put(N, peak, turn(new Profile([[0, 0.12], [0.012, 0.12]], hu), 18, 1), at(0, 0.21 * hu, 0.12 * hu, 0.25, 0, 0, 1, 1, 0.9));
  w.ball(N, peak, 0.025 * hu, 0, 0.35 * hu, 0, 8);
}

