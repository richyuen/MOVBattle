import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, type Geo, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, ballGeo, grid, facing, sides } from "../shop";

// The bellows dragon: a smith's great forge bellows stood on its edge on a cartwheel, its two enamelled boards the
// barrow's sides and its handles the barrow's handles, so every shove squeezes the pleated leather and blows a roaring
// plume out of the carved dragon's head on its brass nozzle. Behind it, bent into the push, a bald, bearded smith with
// his brass goggles up on his brow and his gauntlets on the grips.
//
// The game spawns three figures under this id: the big walking driver (it carries the old afro), the cart figure
// (it carries `dragonBarrow`, which never moves) and a small helper standing between them. Only the driver's legs and
// pelvis live on his own animated joints; his upper body is carved onto the cart so his fists never leave the grips
// (his own arms and torso swing wildly when he attacks). The helper is left bare.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Lays something built up +Y from `a` toward `b` */
function along(a: Vector3, b: Vector3, roll = 0): Matrix {
  const d = b.subtract(a).normalize(), up = Vector3.Up();
  const ax = Vector3.Cross(up, d), s = ax.length();
  const q = s < 1e-6 ? (d.y > 0 ? Quaternion.Identity() : Quaternion.RotationAxis(Vector3.Right(), Math.PI)) : Quaternion.RotationAxis(ax.scale(1 / s), Math.atan2(s, Vector3.Dot(up, d)));
  return Matrix.RotationY(roll).multiply(Matrix.Compose(Vector3.One(), q, a));
}

const DRIVER_HIP = 1.18;

function legs(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  // a lighter turned limb than the workshop's (ball, swell, taper), to keep the whole rig inside the budget
  const limb = (joint: TransformNode, len: number, r0: number, r1: number, s: Stain, ballR: number): Profile => {
    w.ball(joint, w.walnut, ballR, 0, 0, 0, 8);
    const f = new Profile([[-len + r1 * 0.45, r1 * 0.7], [-len + r1, r1 * 0.95], [-len * 0.45, (r0 + r1) * 0.5], [-len * 0.2, r0 * 0.98], [-ballR * 0.6, r0 * 0.66]]);
    w.put(joint, s, turn(f, 10, 2));
    return f;
  };
  // the pelvis: leather breeches seat and a brass-buckled belt, riding the hip joint
  const seat = new Profile([[-0.15, 0.07], [-0.11, 0.12], [-0.03, 0.14], [0.06, 0.14], [0.12, 0.12]], u);
  w.put(b.hip, w.team, turn(seat, 14, 2));
  for (const s of sides(ctx)) {
    const th = limb(s.hp, m.thigh, 0.095 * u, 0.075 * u, w.oak, 0.1 * u);
    w.put(s.hp, w.team, coat(th, k(-m.thigh * 0.3), k(-m.thigh * 0.12), 0.01 * u, 12, 1));
    limb(s.kn, m.shin - 0.05 * u, 0.072 * u, 0.06 * u, w.maple, 0.075 * u);
    w.clog(s.kn, 0.095 * u, 0.17 * u, 0.1 * u, w.walnut, w.ink);
    // a tall boot cuff
    const cuff = new Profile([[-m.shin + 0.04 * u, 0.075 * u], [-m.shin * 0.55, 0.08 * u], [-m.shin * 0.5, 0.09 * u]]);
    w.put(s.kn, w.walnut, turn(cuff, 12, 1));
  }
  w.finish();
}

function cart(ctx: DesignContext, R: TransformNode): void {
  const w = new Workshop(ctx);
  const put = (s: Stain, g: Geo, mx: Matrix = Matrix.Identity()) => w.put(R, s, g, mx);
  const ball = (s: Stain, r: number, p: Vector3, seg = 6, sx = 1, sy = 1, sz = 1) => put(s, ballGeo(r, seg), at(p.x, p.y, p.z, 0, 0, 0, sx, sy, sz));
  const rod = (s: Stain, a: Vector3, b: Vector3, r0: number, r1 = r0, seg = 10) => {
    const L = Vector3.Distance(a, b);
    const f = new Profile([[0, r0], [L * 0.5, (r0 + r1) * 0.53], [L, r1]]);
    put(s, turn(f, seg, 2), along(a, b));
    return f;
  };

  // ---- the bellows: a pear-shaped pair of boards stood on edge, pleated leather between --------------------------
  const BX = 0.27, CY = 0.98, RZ = 1.02, RR = 0.32, NZ = 1.86, NR = 0.1;
  // the outline in (z, y): a round rear, straight flanks tapering to the nozzle end
  const pear: Pt[] = [];
  for (let j = 0; j <= 10; j++) { const a = Math.PI * 0.5 + (j / 10) * Math.PI; pear.push([RZ + Math.cos(a) * RR, CY + Math.sin(a) * RR]); }
  const flank = (t: number, s: number): Pt => [RZ + (NZ - RZ) * t, CY + s * (RR + (NR - RR) * t) * (1 - 0.12 * Math.sin(t * Math.PI))];
  for (let j = 1; j <= 4; j++) pear.push(flank(j / 4, -1));
  for (let j = 3; j >= 1; j--) pear.push(flank(j / 4, 1));
  const ccz = (RZ + NZ) / 2 - 0.12;
  // board: plate's X runs along +Z, its thickness across X
  for (const s of [-1, 1]) {
    const PM = Matrix.RotationY(-Math.PI / 2).multiply(Matrix.Translation(s * BX, 0, 0));
    put(w.oak, plate(pear.map(([z, y]): Pt => [z, y]), 0.06, 0.02), PM);
    // the enamel panel dipped on the outside, with a wavy edge
    const inner = pear.map(([z, y], j): Pt => { const dz = z - ccz, dy = y - CY, l = Math.hypot(dz, dy) || 1, ins = 0.05 + 0.008 * Math.sin(j * 1.7); return [z - (dz / l) * ins, y - (dy / l) * ins]; });
    put(w.team, plate(inner, 0.02, 0.008), Matrix.RotationY(-Math.PI / 2).multiply(Matrix.Translation(s * (BX + 0.03), 0, 0)));
    // brass studs round the rim
    for (let j = 0; j < pear.length; j += 3) { const [z, y] = pear[j], dz = z - ccz, dy = y - CY, l = Math.hypot(dz, dy) || 1; ball(w.brass, 0.022, V(s * (BX + 0.035), y - (dy / l) * 0.025, z - (dz / l) * 0.025), 5); }
    // a big brass sunburst boss on each board
    put(w.brass, turn(new Profile([[0, 0.11], [0.02, 0.1], [0.04, 0.05], [0.05, 0]]), 14, 1), at(s * (BX + 0.035), CY, RZ + 0.05, 0, 0, -s * Math.PI / 2));
  }
  // the pleats: leather zig-zagging between the boards round the outline
  {
    const n = pear.length, folds = 4, rows: Vector3[][] = [];
    for (let a = 0; a <= folds * 2; a++) {
      const x = -BX + 0.02 + ((2 * BX - 0.04) * a) / (folds * 2), out = a % 2 ? 0.05 : -0.01;
      rows.push(Array.from({ length: n }, (_, j) => {
        const [z, y] = pear[j], dz = z - ccz, dy = y - CY, l = Math.hypot(dz, dy) || 1, sh = 1 - 0.25 * Math.max(0, (z - RZ) / (NZ - RZ));
        return V(x * sh + 0, y + (dy / l) * (out - 0.025), z + (dz / l) * (out - 0.025));
      }));
    }
    put(w.leather, facing(grid(rows.map((r) => r), true), (x, y, z) => [0, y - CY, z - ccz]));
  }
  // ---- the nozzle and the dragon's head ---------------------------------------------------------------------------
  const noz = new Profile([[0, 0.12], [0.04, 0.125], [0.06, 0.1], [0.16, 0.075], [0.2, 0.085], [0.22, 0.07]]);
  put(w.brass, turn(noz, 14, 2), along(V(0, CY, NZ - 0.08), V(0, CY + 0.16, NZ + 0.24)));
  const HS = 1.3;
  const HB = V(0, CY + 0.15, NZ + 0.14);
  // upper head: skull and snout, lifted a little as it roars
  const skull = new Profile([[0, 0.17], [0.06, 0.21], [0.16, 0.2], [0.26, 0.14], [0.36, 0.115], [0.44, 0.1], [0.47, 0.06], [0.48, 0]]);
  const UM = Matrix.Scaling(1.1 * HS, HS, 0.9 * HS).multiply(at(0, 0, 0, Math.PI / 2 - 0.22)).multiply(Matrix.Translation(HB.x, HB.y + 0.04, HB.z));
  put(w.maple, turn(skull, 12, 2), UM);
  put(w.team, coat(skull, (a) => 0.04 + 0.03 * Math.abs(Math.sin(a * 3)), (a) => 0.34 + 0.05 * Math.cos(a), 0.008, 14, 2), UM);
  put(w.walnut, coat(skull, k(0.0), k(0.035), 0.006, 18, 1), UM);
  // lower jaw dropped open
  const jaw = new Profile([[0, 0.13], [0.1, 0.14], [0.25, 0.11], [0.38, 0.08], [0.42, 0]]);
  const LM = Matrix.Scaling(1.05 * HS, HS, 0.55 * HS).multiply(at(0, 0, 0, Math.PI / 2 + 0.42)).multiply(Matrix.Translation(HB.x, HB.y - 0.05, HB.z + 0.02));
  put(w.maple, turn(jaw, 10, 2), LM);
  put(w.team, coat(jaw, k(0.0), k(0.3), 0.006, 16, 2), LM);
  // teeth: ivory pegs along both jaws
  const tip = (M: Matrix, y: number, a: number, r: number) => Vector3.TransformCoordinates(V(Math.sin(a) * r, y, Math.cos(a) * r), M);
  for (const s of [-1, 1]) for (const y of [0.24, 0.34, 0.42]) {
    const p = tip(UM, y, s * 0.9, skull.r(y) * 0.95), q = tip(LM, y - 0.04, Math.PI + s * 0.9, jaw.r(y - 0.04) * 0.9);
    put(w.ivory, turn(new Profile([[0, 0.022], [0.06, 0]]), 6, 1), along(p, p.add(V(0, -0.06, 0.01))));
    put(w.ivory, turn(new Profile([[0, 0.02], [0.05, 0]]), 6, 1), along(q, q.add(V(0, 0.05, 0.01))));
  }
  // the throat: a dark mouth with the fire coming out of it
  const MZ = HB.z + 0.3 * HS, MY = HB.y + 0.0;
  ball(w.ink, 0.13, V(0, MY, MZ - 0.16), 8, 1, 0.8, 1);
  const plume = new Profile([[0, 0.05], [0.08, 0.1], [0.22, 0.17], [0.38, 0.2], [0.52, 0.17], [0.62, 0.1], [0.68, 0]]);
  put(w.flame, turn(plume, 12, 2), along(V(0, MY, MZ - 0.12), V(0, MY + 0.05, MZ + 0.5)));
  // licks of fire curling off the plume
  for (const [x, y, z, ex, ey] of [[0.12, 0.08, 0.25, 0.25, 0.22], [-0.13, 0.06, 0.3, -0.24, 0.18], [0.0, 0.16, 0.3, 0.02, 0.36], [0.08, -0.1, 0.3, 0.18, -0.12]] as const) {
    const a = V(x * 0.6, MY + y * 0.6, MZ + z * 0.6), c = V(x, MY + y, MZ + z), e = V(ex, MY + ey, MZ + z + 0.28);
    put(w.flame, tube([a, c, e], (t) => 0.07 * (1 - t * 0.85), 7, 8));
  }
  // nostrils glowing, eyes slit under heavy brows
  for (const s of [-1, 1]) {
    ball(w.flame, 0.025, tip(UM, 0.45, Math.PI + s * 0.35, skull.r(0.45)), 6);
    const rx = 0.2;
    put(w.ink, stroke(skull, [[(Math.PI + s * 0.95) * rx, 0.1], [(Math.PI + s * 0.8) * rx, 0.13], [(Math.PI + s * 0.62) * rx, 0.15]], leaf(0.03), 0.01, rx, 8), UM);
    put(w.walnut, stroke(skull, [[(Math.PI + s * 1.05) * rx, 0.07], [(Math.PI + s * 0.8) * rx, 0.11], [(Math.PI + s * 0.5) * rx, 0.16]], tail(0.04), 0.016, rx, 8), UM);
    put(w.rouge, blob(skull, (Math.PI + s * 1.25) * rx, 0.18, 0.025, 0.02, 0.009, rx), UM);
    // swept-back horns
    const h0 = tip(UM, 0.07, Math.PI + s * 0.6, skull.r(0.07) * 0.9);
    put(w.ivory, tube([h0, h0.add(V(s * 0.1, 0.18, -0.1)), h0.add(V(s * 0.16, 0.34, -0.28)), h0.add(V(s * 0.13, 0.4, -0.44))], (t) => 0.065 * (1 - t * 0.8), 8, 10));
  }
  // the frill: a big fan of enamel spines behind the head, the first thing seen head-on
  // two fans like great ears, half turned to the side so they show head-on and from the flank
  for (const s of [-1, 1]) {
    const out: Pt[] = [[0, -0.05]];
    const sp = 6, a0 = -0.2 * Math.PI, a1 = 0.62 * Math.PI;
    for (let j = 0; j <= sp * 2; j++) {
      const a = a0 + (j / (sp * 2)) * (a1 - a0), r = j % 2 ? 0.52 : 0.28;
      out.push([s * Math.cos(a) * r, Math.sin(a) * r]);
    }
    if (s < 0) out.reverse();
    const FM = at(s * 0.1, HB.y + 0.02, HB.z - 0.02, -0.1, s * 0.75);
    put(w.team, plate(out, 0.04, 0.012), FM);
    for (let j = 1; j < sp * 2; j += 2) {
      const a = a0 + (j / (sp * 2)) * (a1 - a0);
      put(w.walnut, tube([V(s * Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.022), V(s * Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.022)], (t) => 0.016 * (1 - t * 0.6), 5), FM);
    }
  }
  // a crest of enamel spines down the bellows' back, so the whole cart is the dragon from the side
  for (let j = 0; j < 6; j++) {
    const t = 0.08 + j * 0.16, z = RZ - RR * 0.55 + (NZ - RZ + RR * 0.55) * t;
    const top = z < RZ ? CY + Math.sqrt(Math.max(0, RR * RR - (z - RZ) ** 2)) : flank((z - RZ) / (NZ - RZ), 1)[1];
    const h = 0.26 - 0.13 * t;
    put(w.team, plate([[-0.09, 0], [0.08, 0], [-0.07, h], [-0.12, h * 0.55]], 0.035, 0.01), Matrix.RotationY(-Math.PI / 2).multiply(Matrix.Translation(0, top + 0.02, z)));
  }

  // ---- the wheel, its forks, the rest legs and the handles --------------------------------------------------------
  const WZ = 1.48, WY = 0.34, WR = 0.34;
  const circle = (r: number, n = 26) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2; return V(0, WY + Math.cos(a) * r, WZ + Math.sin(a) * r); });
  // (a part of its own, turned as the barrow rolls: render/unitLife.ts)
  w.part(R, "wheel", new Vector3(0, WY, WZ), {}, () => {
  put(w.walnut, tube(circle(WR - 0.04, 24), k(0.05), 7));
  put(w.team, tube(circle(WR - 0.1, 20), k(0.025), 6));
  const spoke = new Profile([[0.06, 0.026], [0.14, 0.032], [WR - 0.06, 0.022]]);
  for (let j = 0; j < 6; j++) put(w.maple, turn(spoke, 6, 1), at(0, WY, WZ, (j / 6) * Math.PI * 2 + 0.3));
  const hub = new Profile([[-0.15, 0.04], [-0.1, 0.07], [0, 0.085], [0.1, 0.07], [0.15, 0.04]]);
  put(w.oak, turn(hub, 10, 2), at(0, WY, WZ, 0, 0, Math.PI / 2));
  });
  for (const s of [-1, 1]) {
    rod(w.walnut, V(s * BX, CY - 0.18, WZ - 0.06), V(s * 0.14, WY, WZ), 0.035, 0.03);
    ball(w.brass, 0.035, V(s * 0.15, WY, WZ), 6);
    // the rest leg, a turned peg foot
    rod(w.walnut, V(s * BX, CY - 0.25, RZ - 0.1), V(s * (BX + 0.04), 0.08, RZ - 0.18), 0.035, 0.028);
    ball(w.walnut, 0.045, V(s * (BX + 0.04), 0.06, RZ - 0.18), 6);
  }

  // ---- the smith, bent into the push (his upper body rides the cart; his legs walk on his own joints) ------------
  const S = 1.42;
  const pelvis = V(0, DRIVER_HIP, 0), lean = 0.58;
  const spineUp = V(0, Math.cos(lean), Math.sin(lean));
  const TL = 0.62;
  const neckP = pelvis.add(spineUp.scale(TL));
  const jerk = new Profile([[-0.08, 0.2], [0.0, 0.23], [0.16, 0.26], [0.34, 0.28], [0.48, 0.27], [TL - 0.06, 0.2], [TL + 0.02, 0.12], [TL + 0.06, 0.06]]);
  const TM = Matrix.Scaling(1, 1, 0.92).multiply(along(pelvis, neckP));
  put(w.maple, turn(jerk, 14, 2), TM);
  put(w.team, coat(jerk, (a) => -0.04 + 0.015 * Math.sin(a * 5), (a) => TL - 0.03 + 0.012 * Math.sin(a * 3), 0.01, 16, 3), TM);
  // a wide leather belt with a brass buckle at the seam with the walking legs
  put(w.leather, coat(jerk, k(-0.07), k(0.03), 0.02, 18, 1), TM);
  put(w.brass, plate([[-0.06, -0.045], [0.06, -0.045], [0.06, 0.045], [-0.06, 0.045]], 0.03, 0.01), at(0, -0.02, jerk.r(-0.02) * 0.92 + 0.03).multiply(TM));
  // ivory laces up the jerkin front
  put(w.ivory, stroke(jerk, [[0, 0.08], [0, 0.3], [0, 0.48]], k(0.025), 0.012, 0.27, 6), TM);

  const shoulder = (s: number) => neckP.add(V(s * 0.27, -0.08, -0.04));
  const grip = (s: number) => V(s * 0.34, 1.0, 0.56);
  for (const s of [-1, 1]) {
    const sh = shoulder(s), g = grip(s), el = V(s * 0.44, 1.3, 0.3);
    ball(w.walnut, 0.095, sh, 7);
    // enamel pauldron
    put(w.team, turn(new Profile([[-0.08, 0.12], [0.0, 0.13], [0.07, 0.1], [0.11, 0]]), 12, 1), along(sh.add(V(0, -0.04, 0)), sh.add(V(s * 0.06, 0.12, 0.0))));
    const ua = rod(w.maple, sh, el, 0.08, 0.068);
    put(w.ivory, coat(ua, k(-0.02), k(Vector3.Distance(sh, el) * 0.55), 0.014, 10, 2), along(sh, el));
    ball(w.walnut, 0.072, el, 8);
    const fe = g.add(V(0, 0.06, -0.08));
    rod(w.maple, el, fe, 0.066, 0.06);
    // a big leather gauntlet with a flared cuff, the fist closed round the grip
    put(w.leather, turn(new Profile([[0, 0.065], [0.08, 0.07], [0.14, 0.1], [0.16, 0.105], [0.17, 0.09]]), 12, 1), along(g, fe.add(fe.subtract(g).scale(0.3))));
    ball(w.leather, 0.088, g, 7, 1.1, 1, 1.15);
  }
  // the handles: turned grips running back off each board's rear, the fists closed round them
  for (const s of [-1, 1]) {
    const a = V(s * BX, CY + 0.05, RZ - RR + 0.06), g = grip(s);
    rod(w.oak, a, g.add(V(0, 0.0, -0.06)), 0.04, 0.035);
    put(w.maple, turn(new Profile([[0, 0.04], [0.04, 0.048], [0.18, 0.044], [0.23, 0.05], [0.25, 0]]), 10, 2), along(g.add(V(0, 0.02, 0.14)), g.add(V(0, -0.02, -0.14))));
  }

  // head: a bald dome pushed forward, a great spade beard, goggles up on the brow
  const hu = S * 0.92;
  const head = new Profile([[-0.04, 0.05], [0.0, 0.1], [0.07, 0.15], [0.15, 0.165], [0.23, 0.15], [0.29, 0.1], [0.32, 0]], hu);
  const nk = neckP.add(V(0, 0.04, 0.04));
  const HdM = at(0, 0, 0, 0.25).multiply(Matrix.Translation(nk.x, nk.y, nk.z));
  ball(w.walnut, 0.1, neckP.add(V(0, -0.0, 0.0)), 8);
  put(w.maple, turn(head, 14, 2), HdM);
  const rx = 0.16 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    // brows knotted, eyes screwed up against the heat
    put(w.ink, stroke(head, F([[x * 0.02, 0.185], [x * 0.06, 0.2], [x * 0.11, 0.215]]), leaf(0.034 * hu), e, rx, 10), HdM);
    put(w.ink, stroke(head, F([[x * 0.03, 0.165], [x * 0.06, 0.158], [x * 0.09, 0.166]]), leaf(0.018 * hu), e, rx, 8), HdM);
    put(w.rouge, blob(head, x * 0.12 * hu, 0.125 * hu, 0.028 * hu, 0.02 * hu, e * 0.7, rx), HdM);
    put(w.maple, turn(new Profile([[0, 0.035], [0.02, 0.04], [0.04, 0]], hu), 10, 1), at(x * 0.16 * hu, 0.14 * hu, -0.01 * hu, 0, 0, -x * Math.PI / 2).multiply(HdM));
  }
  put(w.rouge, blob(head, 0, 0.14 * hu, 0.026 * hu, 0.026 * hu, e * 1.8, rx), HdM);
  // the beard: a big walnut spade from ear to ear, jutting forward, braided at the tip
  const beard = new Profile([[-0.2, 0], [-0.15, 0.05], [-0.06, 0.11], [0.02, 0.135], [0.07, 0.12], [0.09, 0]], hu);
  const BdM = at(0, 0.02 * hu, 0.075 * hu, 0.35, 0, 0, 1.15, 1, 0.75).multiply(HdM);
  put(w.oak, turn(beard, 14, 2), BdM);
  put(w.brass, coat(beard, k(-0.15 * hu), k(-0.12 * hu), 0.006 * hu, 12, 1), BdM);
  // a yelling mouth over the beard, a walnut moustache swept out
  put(w.ink, blob(head, 0, 0.085 * hu, 0.04 * hu, 0.022 * hu, e * 2, rx, 0.05, 3), HdM);
  for (const x of [-1, 1]) put(w.oak, stroke(head, F([[x * 0.005, 0.112], [x * 0.06, 0.112], [x * 0.11, 0.09], [x * 0.15, 0.11]]), tail(0.05 * hu), e * 1.6, rx, 12), HdM);
  // goggles on the brow: a leather strap round the dome, two brass rims with smoked lenses
  put(w.leather, coat(head, k(0.235 * hu), k(0.26 * hu), e * 1.2, 20, 1), HdM);
  for (const x of [-1, 1]) {
    const gp = Vector3.TransformCoordinates(V(x * 0.055 * hu, 0.255 * hu, head.r(0.255 * hu) * 0.92), HdM);
    const dir = Vector3.TransformNormal(V(x * 0.25, 0.55, 1), HdM).normalize();
    put(w.brass, turn(new Profile([[0, 0.042], [0.03, 0.046], [0.05, 0.04]]), 12, 1), along(gp, gp.add(dir)));
    put(w.ink, turn(new Profile([[0.045, 0.034], [0.055, 0]]), 12, 1), along(gp, gp.add(dir)));
  }

  // the game's own fire socket goes in the dragon's mouth
  const mouth = (R.getDescendants(false) as TransformNode[]).find((n) => n.name === "barrowDragonMouth");
  if (mouth && mouth.parent === R) mouth.position.set(0, MY, MZ);
  w.finish();
}

function build(ctx: DesignContext): void {
  const all = ctx.body.root.getDescendants(false) as TransformNode[];
  const barrow = all.find((n) => n.name === "dragonBarrow");
  if (barrow) return cart(ctx, barrow);
  if (all.some((n) => n.name === "barrowAfro")) return legs(ctx);
  // the little helper the game stands between the driver and the cart stays bare
}

const design: UnitDesign = { build };
export default design;
