import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, DEG, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, sides, ballGeo, grid, facing, archDoor } from "../shop";

// The scarecrow: a tall, gaunt field guardian in a long tattered enamel greatcoat, straw bursting from collar, cuffs and
// hem, a carved turnip lantern for a head with ember slits for eyes, and on it a dovecote for a hat: a little crow
// tower with crows peering out of every hole and one on the roof. He walks the furrows with a crook-pole lantern.

function crow(w: Workshop, j: TransformNode, M: Matrix, s: number, spread = 0.3): void {
  const body = new Profile([[-0.13, 0], [-0.09, 0.045], [0.0, 0.065], [0.07, 0.055], [0.12, 0.03], [0.14, 0]], s);
  w.put(j, w.ink, turn(body, 10, 2), at(0, 0, 0, Math.PI / 2).multiply(M));
  w.put(j, w.ink, ballGeo(0.045 * s, 8), at(0, 0.05 * s, 0.13 * s).multiply(M));
  w.put(j, w.brass, turn(new Profile([[0, 0.016], [0.07, 0]], s), 6, 1), at(0, 0.045 * s, 0.165 * s, Math.PI / 2 - 0.15).multiply(M));
  w.put(j, w.ink, plate([[-0.04, 0], [0.04, 0], [0.07, -0.13], [0, -0.11], [-0.07, -0.13]].map(([x, y]): Pt => [x * s, y * s]), 0.012 * s, 0.004 * s), at(0, 0.01 * s, -0.12 * s, -Math.PI / 2 + 0.25).multiply(M));
  const wing: Pt[] = [[0, 0.03], [0.1, 0.04], [0.19, 0.0], [0.24, -0.05], [0.17, -0.04], [0.19, -0.08], [0.12, -0.06], [0.12, -0.1], [0.05, -0.05], [0, -0.04]].map(([x, y]): Pt => [x * s, y * s]);
  for (const x of [-1, 1]) w.put(j, w.ink, plate(wing.map(([px, py]): Pt => [x * px, py]), 0.012 * s, 0.004 * s), at(x * 0.03 * s, 0.03 * s, -0.01 * s, Math.PI / 2 - 0.3, 0, x * spread).multiply(M));
}

function scarecrow(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const straw: Stain = { mat: ctx.mat("wood", new Color3(1, 0.68, 0.2), { roughness: 0.6, emissive: new Color3(0.12, 0.07, 0.01) }), grain: 0 };
  const turnip: Stain = { mat: ctx.mat("wood", new Color3(1, 0.86, 0.62), { roughness: 0.35, emissive: new Color3(0.08, 0.06, 0.04) }), grain: 0.12 };
  const plum: Stain = { mat: ctx.mat("wood", new Color3(0.42, 0.08, 0.36), { roughness: 0.3, emissive: new Color3(0.06, 0.0, 0.05) }), grain: 0 };

  // a narrow chest under the coat
  const chest = new Profile([[-0.12 * u, 0.12 * u], [0, 0.125 * u], [top * 0.6, 0.14 * u], [top, 0.13 * u], [top + 0.04 * u, 0.09 * u], [m.torso, 0.06 * u]]);
  w.put(b.torso, w.walnut, turn(chest, 20, 3));
  const openV = (a: number) => { const c = Math.cos(a); return c > 0.8 ? top * 0.35 + (1 - c) * 2 * top : top + 0.045 * u; };
  w.put(b.torso, w.team, coat(chest, k(-0.12 * u), openV, 0.012 * u, 36, 8));
  // brass buttons, one missing
  for (const y of [0.02, 0.1]) for (const x of [-1, 1]) w.ball(b.torso, w.brass, 0.016 * u, x * 0.05 * u, y * u, chest.r(y * u) + 0.01 * u, 8);
  const yoke = new Profile([[-m.shoulderX, 0.05 * u], [0, 0.06 * u], [m.shoulderX, 0.05 * u]]);
  w.put(b.torso, w.team, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a ragged shoulder cape, its points hanging over the coat
  const cape = new Profile([[top - 0.16 * u, 0.27 * u], [top - 0.12 * u, 0.275 * u], [top - 0.02 * u, 0.24 * u], [top + 0.06 * u, 0.15 * u], [top + 0.09 * u, 0.1 * u]]);
  w.put(b.torso, w.team, turn(cape, 22, 3));
  w.put(b.torso, w.walnut, coat(cape, k(top - 0.165 * u), k(top - 0.14 * u), 0.004 * u, 22, 1));
  for (let j = 0; j < 13; j++) {
    const a = (j / 13) * Math.PI * 2, r = cape.r(top - 0.15 * u) - 0.012 * u, l = (0.1 + 0.07 * ((j * 5) % 3) / 2) * u;
    if (Math.cos(a) > 0.85) continue;
    const tat: Pt[] = [[-0.065 * u, 0.03 * u], [0.065 * u, 0.03 * u], [0.035 * u, -l * 0.6], [0.0, -l], [-0.045 * u, -l * 0.65]];
    w.put(b.torso, w.team, plate(tat, 0.014 * u, 0.005 * u), at(Math.sin(a) * r, top - 0.15 * u, Math.cos(a) * r, -0.2, a));
  }
  // a tall standing collar, open at the front, straw bursting out of it
  const cy = m.torso - 0.06 * u;
  const wall = (inset: number) => [[0, 0.1], [0.03, 0.12], [0.065, 0.14], [0.1, 0.16], [0.13, 0.175]].map(([y, r]) => Array.from({ length: 15 }, (_, j) => { const a = (40 + (j * 280) / 14) * DEG, q = r * u - inset; return new Vector3(Math.sin(a) * q, cy + y * u, Math.cos(a) * q); }));
  w.put(b.torso, w.team, facing(grid(wall(0), false), (x, _y, z) => [x, 0, z]));
  w.put(b.torso, w.walnut, facing(grid(wall(0.014 * u), false), (x, _y, z) => [-x, 0, -z]));
  for (let j = 0; j < 12; j++) {
    const a = (50 + (j * 260) / 11) * DEG, r = 0.12 * u, l = (0.14 + 0.06 * ((j * 5) % 3)) * u;
    const p0 = new Vector3(Math.sin(a) * r, cy + 0.06 * u, Math.cos(a) * r);
    w.put(b.torso, straw, tube([p0, p0.add(new Vector3(Math.sin(a + 0.2) * l * 0.6, l, Math.cos(a + 0.2) * l * 0.6))], (t) => (0.022 - t * 0.012) * u, 5));
  }

  // the long greatcoat skirt, tattered into points round the hem, a patch front and back
  const drop = m.hipY * 0.62;
  const skirt = new Profile([[-drop, 0.27 * u], [-drop * 0.7, 0.23 * u], [-drop * 0.35, 0.18 * u], [0, 0.14 * u], [0.06 * u, 0.12 * u]]);
  w.put(b.hip, w.team, turn(skirt, 24, 3));
  w.put(b.hip, w.walnut, coat(skirt, k(-drop - 0.004 * u), k(-drop + 0.02 * u), 0.004 * u, 24, 1));
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2 + 0.1, r = skirt.r(-drop) - 0.01 * u, l = (0.12 + 0.08 * ((j * 7) % 3) / 2) * u;
    if (Math.cos(a) > 0.93) continue;
    const tat: Pt[] = [[-0.07 * u, 0.04 * u], [0.07 * u, 0.04 * u], [0.04 * u, -l * 0.6], [0.01 * u, -l], [-0.05 * u, -l * 0.7]];
    w.put(b.hip, w.team, plate(tat, 0.014 * u, 0.005 * u), at(Math.sin(a) * r, -drop, Math.cos(a) * r, -0.25, a));
  }
  w.put(b.hip, w.ivory, plate([[-0.06, -0.05], [0.06, -0.06], [0.065, 0.05], [-0.055, 0.06]].map(([x, y]): Pt => [x * u, y * u]), 0.014 * u, 0.005 * u), at(0.1 * u, -drop * 0.55, skirt.r(-drop * 0.55) * Math.cos(0.45) + 0.01 * u, -0.2, 0.45));
  w.put(b.hip, w.maple, plate([[-0.07, -0.05], [0.06, -0.06], [0.065, 0.06], [-0.06, 0.05]].map(([x, y]): Pt => [x * u, y * u]), 0.014 * u, 0.005 * u), at(-0.06 * u, -drop * 0.4, -skirt.r(-drop * 0.4) - 0.006 * u, 0.2, Math.PI + 0.2));
  // straw spilling out under the hem
  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * Math.PI * 2 + 0.3, r = skirt.r(-drop) - 0.04 * u;
    w.put(b.hip, straw, tube([new Vector3(Math.sin(a) * r, -drop + 0.05 * u, Math.cos(a) * r), new Vector3(Math.sin(a) * (r + 0.05 * u), -drop - 0.14 * u, Math.cos(a) * (r + 0.05 * u))], (t) => (0.022 - t * 0.012) * u, 5));
  }
  // a rope belt
  w.put(b.hip, straw, coat(skirt, k(0.0), k(0.04 * u), 0.014 * u, 20, 1));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.05 * u);
    // a baggy sleeve over the whole upper arm
    const sl = new Profile([[-m.upperArm - 0.02 * u, 0.075 * u], [-m.upperArm * 0.6, 0.07 * u], [-m.upperArm * 0.2, 0.075 * u], [0.02 * u, 0.07 * u], [0.06 * u, 0]]);
    w.put(s.sh, w.team, turn(sl, 14, 2));
    w.limb(s.el, m.foreArm, 0.036 * u, 0.03 * u, w.maple, w.walnut, 0.042 * u);
    // the cuff flares, ragged, straw pouring out
    const cuff = new Profile([[-m.foreArm * 0.75, 0.085 * u], [-m.foreArm * 0.55, 0.06 * u], [-m.foreArm * 0.1, 0.06 * u], [0.02 * u, 0.055 * u]]);
    w.put(s.el, w.team, turn(cuff, 14, 2));
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2, r = 0.05 * u, l = (0.13 + 0.05 * (j % 3)) * u;
      w.put(s.el, straw, tube([new Vector3(Math.sin(a) * r, -m.foreArm * 0.7, Math.cos(a) * r), new Vector3(Math.sin(a) * (r + 0.06 * u), -m.foreArm * 0.7 - l, Math.cos(a) * (r + 0.06 * u))], (t) => (0.02 - t * 0.011) * u, 5));
    }
    w.fist(s.ha, 0.045 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.05 * u, 0.042 * u, w.walnut, w.walnut, 0.056 * u);
    const sh = w.limb(s.kn, m.shin - 0.03 * u, 0.04 * u, 0.034 * u, w.maple, w.walnut, 0.044 * u);
    // ragged trouser ends with straw at the ankle
    w.put(s.kn, w.walnut, coat(sh, (a) => -m.shin * (0.62 + 0.05 * Math.sin(a * 3)), k(0), 0.016 * u, 14, 3));
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2 + 0.4, r = 0.04 * u;
      w.put(s.kn, straw, tube([new Vector3(Math.sin(a) * r, -m.shin * 0.58, Math.cos(a) * r), new Vector3(Math.sin(a) * (r + 0.04 * u), -m.shin * 0.58 - 0.12 * u, Math.cos(a) * (r + 0.04 * u))], (t) => (0.018 - t * 0.01) * u, 5));
    }
    w.clog(s.kn, 0.075 * u, 0.15 * u, 0.08 * u, w.walnut, w.ink);
  }
  // a crow on his left shoulder
  const sl0 = lr[0].sx;
  crow(w, b.torso, at(sl0 * 0.17 * u, top + 0.12 * u, -0.02 * u, 0, sl0 * 0.5), u * 1.35, 0.25);
  crow(w, b.torso, at(-sl0 * 0.17 * u, top + 0.11 * u, -0.05 * u, 0, -sl0 * 0.4 + Math.PI * 0.1), u * 1.2, 0.6);

  // head: a carved turnip lantern, ember slits for eyes, a jagged grin, a root for a chin
  const hu = u * 1.3;
  const head = new Profile([[-0.16, 0], [-0.12, 0.012], [-0.06, 0.05], [0.02, 0.14], [0.11, 0.185], [0.2, 0.17], [0.27, 0.12], [0.31, 0.06], [0.32, 0]], hu);
  w.put(b.neck, turnip, turn(head, 22, 3));
  w.put(b.neck, plum, coat(head, (a) => (0.215 + 0.018 * Math.sin(a * 4) + 0.01 * Math.sin(a * 9)) * hu, k(0.32 * hu), 0.006 * hu, 28, 4));
  const rx = 0.18 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.02, 0.19], [x * 0.07, 0.17], [x * 0.12, 0.17]]), leaf(0.05 * hu), e, rx, 10));
    w.put(b.neck, w.flame, stroke(head, F([[x * 0.025, 0.182], [x * 0.07, 0.165], [x * 0.11, 0.166]]), leaf(0.022 * hu), e * 1.5, rx, 10));
  }
  const grin: Pt[] = F([[-0.11, 0.1], [-0.08, 0.075], [-0.055, 0.095], [-0.03, 0.065], [0, 0.088], [0.03, 0.065], [0.055, 0.095], [0.08, 0.075], [0.11, 0.1]]);
  w.put(b.neck, w.ink, stroke(head, grin, (t) => (0.04 - 0.02 * Math.abs(t - 0.5)) * hu, e, rx, 30));
  w.put(b.neck, w.flame, stroke(head, grin, (t) => (0.018 - 0.008 * Math.abs(t - 0.5)) * hu, e * 1.5, rx, 30));

  // straw hair sticking out under the brim
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2 + 0.2;
    if (Math.cos(a) > 0.5) continue;
    const r = head.r(0.25 * hu) - 0.01 * hu, l = (0.14 + 0.05 * ((j * 7) % 3)) * hu;
    w.put(b.neck, straw, tube([new Vector3(Math.sin(a) * r, 0.27 * hu, Math.cos(a) * r), new Vector3(Math.sin(a) * (r + 0.07 * hu), 0.27 * hu - l, Math.cos(a) * (r + 0.07 * hu))], (t) => (0.02 - t * 0.012) * hu, 5));
  }
  // the dovecote hat: a ragged brim, a turned tower with crow holes, an enamel roof, a crow on the peak
  const H = at(0, 0.28 * hu, -0.02 * hu, -0.08, 0, 0.1);
  const brim: Pt[] = Array.from({ length: 22 }, (_, j): Pt => { const a = (j / 22) * Math.PI * 2, r = (0.29 + (j % 2 ? -0.03 : 0.01) + 0.02 * Math.sin(j * 2.3)) * hu; return [Math.cos(a) * r, Math.sin(a) * r]; });
  w.put(b.neck, w.walnut, plate(brim, 0.03 * hu, 0.01 * hu), at(0, 0, 0, Math.PI / 2).multiply(H));
  const tower = new Profile([[0, 0.2], [0.03, 0.2], [0.04, 0.17], [0.36, 0.16], [0.4, 0.17]], hu);
  w.put(b.neck, w.maple, turn(tower, 16, 2), H);
  w.put(b.neck, w.ivory, coat(tower, k(0.05 * hu), k(0.09 * hu), 0.008 * hu, 16, 1), H);
  // arched pop-holes at odd heights round the tower, each with a perch peg and a crow looking out
  for (const [a, y] of [[0, 0.25], [1.9, 0.165], [Math.PI + 0.35, 0.29]]) {
    const r = tower.r(y * hu);
    w.put(b.neck, w.ink, plate(archDoor(0.09 * hu, 0.13 * hu, 0.03 * hu), 0.02 * hu, 0.006 * hu), at(Math.sin(a) * (r - 0.004 * hu), y * hu, Math.cos(a) * (r - 0.004 * hu), 0, a).multiply(H));
    w.put(b.neck, w.walnut, tube([new Vector3(Math.sin(a) * (r - 0.02 * hu), (y - 0.085) * hu, Math.cos(a) * (r - 0.02 * hu)), new Vector3(Math.sin(a) * (r + 0.08 * hu), (y - 0.085) * hu, Math.cos(a) * (r + 0.08 * hu))], k(0.012 * hu), 6), H);
    const c = Vector3.TransformCoordinates(new Vector3(Math.sin(a) * (r + 0.02 * hu), (y - 0.02) * hu, Math.cos(a) * (r + 0.02 * hu)), H);
    w.put(b.neck, w.ink, ballGeo(0.045 * hu, 8), at(c.x, c.y, c.z));
    w.put(b.neck, w.brass, turn(new Profile([[0, 0.02], [0.08, 0]], hu), 6, 1), at(Math.sin(a) * (r + 0.05 * hu), (y - 0.02) * hu, Math.cos(a) * (r + 0.05 * hu), Math.PI / 2 + 0.2, a).multiply(H));
  }
  const roof = new Profile([[0.36, 0.25], [0.38, 0.27], [0.41, 0.24], [0.52, 0.12], [0.64, 0.03], [0.68, 0]], hu);
  w.put(b.neck, w.team, turn(roof, 18, 2), H);
  w.put(b.neck, w.ivory, coat(roof, (a) => (0.39 + 0.008 * Math.sin(a * 9)) * hu, k(0.41 * hu), 0.006 * hu, 24, 1), H);
  crow(w, b.neck, at(0, 0.71 * hu, 0.0, 0, 0.6).multiply(H), u * 1.5, 0.9);
  // two more roosting on the brim
  for (const a of [0.9, 3.6]) crow(w, b.neck, at(Math.sin(a) * 0.24 * hu, 0.06 * hu, Math.cos(a) * 0.25 * hu, 0, a + Math.PI / 2).multiply(H), u * 1.1, 0.2);

  // right hand: a field lantern hung from his fist by its bail, glowing
  const RH = b.rightHand;
  const L = at(0, -0.36 * u, 0.02 * u);
  w.put(RH, w.brass, tube([new Vector3(-0.05 * u, -0.1 * u, 0.02 * u), new Vector3(-0.04 * u, -0.03 * u, 0.02 * u), new Vector3(0, 0.0, 0.02 * u), new Vector3(0.04 * u, -0.03 * u, 0.02 * u), new Vector3(0.05 * u, -0.1 * u, 0.02 * u)], k(0.008 * u), 5, 10));
  w.put(RH, w.brass, tube([new Vector3(0, -0.1 * u, 0.02 * u), new Vector3(0, -0.14 * u, 0.02 * u)], k(0.012 * u), 6));
  // turned upside down: cap at the top, glass, base at the bottom
  w.put(RH, w.walnut, turn(new Profile([[0, 0.085], [0.02, 0.09], [0.03, 0.07]], u), 12, 1), L);
  w.put(RH, w.flame, turn(new Profile([[0.03, 0.06], [0.1, 0.08], [0.16, 0.07], [0.19, 0.05]], u), 12, 2), L);
  for (let j = 0; j < 4; j++) { const a = (j / 4) * Math.PI * 2 + Math.PI / 4; w.put(RH, w.walnut, tube([0.03, 0.11, 0.19].map((y) => new Vector3(Math.sin(a) * 0.085 * u, y * u, Math.cos(a) * 0.085 * u)), k(0.009 * u), 4), L); }
  w.put(RH, w.walnut, turn(new Profile([[0.18, 0.07], [0.2, 0.08], [0.24, 0.04], [0.27, 0.02]], u), 12, 2), L);
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.4, bulk: 0.75, legLength: 1.15, armLength: 1.12 }, build: scarecrow };
export default design;
