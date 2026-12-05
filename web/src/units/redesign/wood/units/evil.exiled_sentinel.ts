import { Color3, Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, DEG, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, roundRect, sides } from "../shop";

// The exiled sentinel: a stocky night-watchman banished to guard his own grave. He carries his headstone in front of
// him like a wall: a tall arch-topped slab, taller than he is, dipped in team enamel with an ivory skull and a crack
// across it. Over its shoulder peeps an iron kettle-hat pulled low, two violet slits glowing under the brim, and from
// beside it sticks a broad, chipped iron sword. A broken shackle still hangs off his shield wrist.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A headstone outline: straight sides, a round arch on top, little shoulders where the arch begins */
function headstone(w: number, h: number): Pt[] {
  const r = w / 2, yb = -h / 2, ya = h / 2 - r;
  const out: Pt[] = [[w / 2, yb], [w / 2, ya - 0.06 * h], [w / 2 + 0.035 * w, ya - 0.03 * h], [w / 2 + 0.035 * w, ya], [w / 2, ya + 0.01 * h]];
  for (let j = 1; j < 16; j++) { const a = (j / 16) * Math.PI; out.push([Math.cos(a) * r, ya + Math.sin(a) * r]); }
  out.push([-w / 2, ya + 0.01 * h], [-w / 2 - 0.035 * w, ya], [-w / 2 - 0.035 * w, ya - 0.03 * h], [-w / 2, ya - 0.06 * h], [-w / 2, yb]);
  return out;
}

function sentinel(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const iron: Stain = { mat: ctx.mat("metal", new Color3(0.3, 0.3, 0.34), { metallic: 0.5, roughness: 0.35, emissive: new Color3(0.03, 0.03, 0.04) }), grain: 0 };
  const glow: Stain = { mat: ctx.mat("wood", new Color3(0.85, 0.55, 1), { roughness: 0.3, emissive: new Color3(0.62, 0.25, 0.95) }), grain: 0 };
  const T = b.torso, N = b.neck;

  // ---- a squat ink-black barrel of a body under an enamel tabard, a broad belt
  const bod = new Profile([[-0.12 * u, 0.15 * u], [-0.07 * u, 0.175 * u], [0.06 * u, 0.185 * u], [0.2 * u, 0.175 * u], [top - 0.03 * u, 0.15 * u], [top + 0.03 * u, 0.1 * u], [top + 0.07 * u, 0.05 * u]]);
  w.put(T, w.ink, turn(bod, 22, 3));
  w.put(T, w.team, coat(bod, (a) => (-0.1 + 0.012 * Math.sin(a * 5)) * u, (a) => (top - 0.02 * u + 0.01 * u * Math.sin(a * 3)), 0.01 * u, 26, 6));
  w.put(T, w.leather, coat(bod, k(-0.02 * u), k(0.03 * u), 0.022 * u, 22, 1));
  w.put(T, w.brass, plate(roundRect(0.08 * u, 0.07 * u, 0.02 * u, 2), 0.02 * u, 0.006 * u), at(0, 0.005 * u, bod.r(0.005 * u) + 0.03 * u));
  w.put(b.hip, w.ink, turn(new Profile([[-0.13, 0.08], [-0.1, 0.15], [-0.02, 0.17], [0.05, 0.14]], u), 18, 2));
  const yoke = new Profile([[-m.shoulderX, 0.05 * u], [-m.shoulderX * 0.7, 0.06 * u], [0, 0.06 * u], [m.shoulderX * 0.7, 0.06 * u], [m.shoulderX, 0.05 * u]]);
  w.put(T, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.064 * u, 0.054 * u, w.maple, w.walnut, 0.078 * u);
    // a round iron pauldron like an upturned bowl
    w.put(s.sh, iron, turn(new Profile([[-0.07, 0.11], [-0.03, 0.12], [0.03, 0.1], [0.07, 0.05], [0.085, 0]], u), 16, 2), at(s.sx * 0.015 * u, 0, 0, 0, 0, -s.sx * 0.3));
    const fa = w.limb(s.el, m.foreArm, 0.058 * u, 0.05 * u, w.maple, w.walnut, 0.06 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.78), k(-m.foreArm * 0.4), 0.012 * u, 14, 3));
    w.fist(s.ha, 0.07 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.08 * u, 0.066 * u, w.ink, w.walnut, 0.085 * u);
    const sh = w.limb(s.kn, m.shin - 0.05 * u, 0.068 * u, 0.058 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.8), k(-m.shin * 0.5), 0.01 * u, 14, 3));
    w.clog(s.kn, 0.09 * u, 0.16 * u, 0.09 * u, w.ink, w.walnut);
  }

  // ---- head: a jowly bead, a scowl, under an iron kettle-hat pulled down to the eyes
  const hu = u * 1.12;
  const head = new Profile([[-0.05, 0], [-0.02, 0.13], [0.06, 0.17], [0.15, 0.17], [0.24, 0.14], [0.3, 0.08]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // a walnut shadow band where the brim falls, with two glowing slits in it
  w.put(N, w.walnut, coat(head, (a) => (Math.cos(a) > 0 ? 0.115 : 0.2) * hu, k(0.2 * hu), e * 0.6, 28, 2));
  for (const x of [-1, 1]) {
    w.put(N, glow, stroke(head, F([[x * 0.02, 0.15], [x * 0.06, 0.138], [x * 0.105, 0.15]]), leaf(0.03 * hu), e * 1.4, rx, 8));
    w.put(N, w.ink, stroke(head, F([[x * 0.11, 0.09], [x * 0.12, 0.05], [x * 0.09, 0.015]]), leaf(0.012 * hu), e, rx, 6));
  }
  // a grim downturned mouth and a scar
  w.put(N, w.ink, stroke(head, F([[-0.05, 0.045], [0, 0.062], [0.05, 0.045]]), leaf(0.016 * hu), e, rx, 8));
  w.put(N, w.rouge, stroke(head, F([[0.04, 0.13], [0.06, 0.09], [0.075, 0.06]]), leaf(0.01 * hu), e * 1.2, rx, 6));
  const hat = new Profile([[0, 0.24], [0.02, 0.255], [0.035, 0.25], [0.045, 0.2], [0.07, 0.185], [0.14, 0.17], [0.2, 0.12], [0.235, 0.05], [0.245, 0]], hu);
  const hatM = at(0, 0.185 * hu, -0.01 * hu, -0.05);
  w.put(N, iron, turn(hat, 26, 2), hatM);
  w.put(N, w.team, coat(hat, k(0.075 * hu), k(0.125 * hu), 0.008 * hu, 26, 2), hatM);
  w.put(N, w.brass, coat(hat, k(0.205 * hu), k(0.235 * hu), 0.006 * hu, 14, 1), hatM);

  // ---- the headstone shield on the left forearm, face to the front
  const lx = lr[0].sx;
  const W = 0.6 * u, H = 1.12 * u, TH = 0.1 * u;
  // the arm swings about too much to carry a slab this size, so the stone stands on the body and the fist grips its back
  const M = (z: number) => at(0, 0, z).multiply(Matrix.RotationX(-0.05)).multiply(Matrix.RotationY(lx * 0.14)).multiply(Matrix.Translation(lx * 0.1 * u, 0.0, 0.36 * u));
  const D = b.torso;
  const stone = headstone(W, H);
  w.put(D, w.walnut, plate(stone, TH, 0.03 * u), M(0));
  for (const z of [1, -1]) w.put(D, w.team, plate(headstone(W - 0.06 * u, H - 0.06 * u), 0.02 * u, 0.008 * u), M(z * (TH / 2 + 0.002 * u)));
  // an ivory skull carved on the face
  const fz = TH / 2 + 0.014 * u, sy = H * 0.16;
  const circ = (r: number, n = 14, sx = 1, sy2 = 1): Pt[] => Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * r * sx, Math.sin(a) * r * sy2]; });
  w.put(D, w.ivory, plate(circ(0.13 * u), 0.02 * u, 0.008 * u), at(0, sy + 0.02 * u, fz).multiply(M(0)));
  w.put(D, w.ivory, plate(roundRect(0.14 * u, 0.09 * u, 0.03 * u, 2), 0.02 * u, 0.008 * u), at(0, sy - 0.1 * u, fz).multiply(M(0)));
  for (const x of [-1, 1]) w.put(D, w.ink, plate(circ(0.04 * u, 10, 1, 0.85), 0.02 * u, 0.006 * u), at(x * 0.05 * u, sy + 0.0, fz + 0.006 * u).multiply(M(0)));
  w.put(D, w.ink, plate([[0, 0.025], [0.018, -0.015], [-0.018, -0.015]].map(([x, y]): Pt => [x * u, y * u]), 0.02 * u, 0.004 * u), at(0, sy - 0.06 * u, fz + 0.006 * u).multiply(M(0)));
  for (const x of [-0.035, 0, 0.035]) w.put(D, w.ink, plate(roundRect(0.012 * u, 0.05 * u, 0.005 * u, 1), 0.02 * u, 0.003 * u), at(x * u, sy - 0.11 * u, fz + 0.006 * u).multiply(M(0)));
  // ivory bars below the skull, like the lines of an epitaph, and a crack across the stone
  for (const [y, wd] of [[-0.12, 0.34], [-0.22, 0.26], [-0.32, 0.3]]) w.put(D, w.ivory, plate(roundRect(wd * u, 0.035 * u, 0.015 * u, 2), 0.02 * u, 0.006 * u), at(0, y * u, fz).multiply(M(0)));
  const crack: Pt[] = [[-0.3, 0.42], [-0.18, 0.36], [-0.21, 0.3], [-0.08, 0.24], [-0.1, 0.22], [-0.2, 0.28], [-0.17, 0.34], [-0.3, 0.4]].map(([x, y]): Pt => [x * u, y * u]);
  w.put(D, w.ink, plate(crack, 0.02 * u, 0.004 * u), at(0, 0, fz + 0.002 * u).multiply(M(0)));
  // the back: a leather grip strap and two iron bands
  w.put(D, w.leather, plate(roundRect(0.1 * u, 0.42 * u, 0.03 * u, 2), 0.03 * u, 0.01 * u), M(-TH / 2 - 0.02 * u));
  // the broken shackle round the wrist, two links of chain dangling
  const fa = m.foreArm * 0.8;
  w.put(b.leftElbow, iron, turn(new Profile([[-0.03, 0.07], [-0.02, 0.078], [0.02, 0.078], [0.03, 0.07]], u), 14, 1), at(0, -fa, 0));
  const link = (cx: number, cy: number, cz: number, ry: number) => w.put(b.leftElbow, iron, tube(Array.from({ length: 11 }, (_, j) => { const a = (j / 10) * Math.PI * 2; return V(0, Math.sin(a) * 0.04 * u, Math.cos(a) * 0.022 * u); }), k(0.009 * u), 5), at(cx, cy, cz, 0, ry));
  link(lx * 0.08 * u, -fa - 0.04 * u, 0, 0);
  link(lx * 0.08 * u, -fa - 0.105 * u, 0, Math.PI / 2);

  // ---- right hand: a broad iron sword, chipped along the edge
  const blade: Pt[] = [[0.075, 0.12], [0.08, 0.45], [0.06, 0.49], [0.08, 0.53], [0.078, 0.82], [0.05, 0.93], [0.0, 1.0], [-0.035, 0.93], [-0.05, 0.9], [-0.078, 0.82], [-0.082, 0.6], [-0.064, 0.57], [-0.082, 0.53], [-0.075, 0.12]].map(([x, y]): Pt => [x * u, y * u]);
  const roll = 0;
  const swing = Matrix.RotationX(0.6).multiply(Matrix.RotationY(-0.4));
  w.put(b.rightHand, w.pewter, plate(blade, 0.04 * u, 0.016 * u), held(0, 0, roll).multiply(swing));
  w.put(b.rightHand, w.ink, plate(roundRect(0.026 * u, 0.62 * u, 0.012 * u, 1), 0.046 * u, 0.008 * u), Matrix.Translation(0, 0.5 * u, 0).multiply(held(0, 0, roll)).multiply(swing));
  const guard = new Profile([[-0.17, 0], [-0.15, 0.045], [-0.11, 0.032], [0, 0.038], [0.11, 0.032], [0.15, 0.045], [0.17, 0]], u);
  w.put(b.rightHand, w.walnut, turn(guard, 12, 2), at(0, 0.11 * u, 0, 0, 0, Math.PI / 2).multiply(held(0, 0, roll)).multiply(swing));
  w.put(b.rightHand, w.leather, turn(new Profile([[-0.12, 0], [-0.1, 0.03], [0.1, 0.03], [0.11, 0.0]], u), 10, 2), held(0, 0).multiply(swing));
  w.put(b.rightHand, w.brass, ballGeo(0.045 * u, 10), held(0, -0.13 * u).multiply(swing));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.0, bulk: 1.15, legLength: 0.88 }, build: sentinel };
export default design;
