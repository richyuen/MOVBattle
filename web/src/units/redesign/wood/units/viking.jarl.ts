import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Geo, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, grid, facing, thin, Workshop, k, leaf, tail, sides } from "../shop";

// The jarl: a warlord who wears his longship for a crown. A huge barrel-chested chief with a turned longship set
// crosswise on his head, its keel dipped in team enamel, a row of round shields along each side, prow and stern
// curling up over his ears and a little striped sail on its mast; a brass chain of office on his chest, a short broad
// fan of a beard, and a great double-bitted axe on a long haft.

/** Part of a turned spindle laid along +Z, swept between two angles (0 = straight down); depth squashes it */
function hullSkin(f: Profile, a0: (z: number) => number, a1: (z: number) => number, off: number, depth: number, seg = 18): Geo {
  const zs = thin(f.rows(4).map((z): Pt => [z, f.r(z)]));
  const rows: Vector3[][] = zs.map(([z, r]) => Array.from({ length: seg + 1 }, (_, j) => {
    const lo = a0(z), hi = a1(z), a = lo + ((hi - lo) * j) / seg, q = r + off;
    return new Vector3(Math.sin(a) * q, -Math.cos(a) * q * depth, z);
  }));
  return facing(grid(rows, false), (x, y) => [x, y, 0]);
}

function jarl(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);

  // ---- the chest: a great barrel of a body under a team-enamel jerkin
  const ch = new Profile([[-0.1, 0.15], [0, 0.18], [0.15, 0.225], [0.28, 0.24], [0.36, 0.22], [0.41, 0.16], [0.45, 0.07]], u);
  w.put(b.torso, w.oak, turn(ch, 24, 3));
  w.put(b.torso, w.team, coat(ch, k(0.03 * u), (a) => (0.34 + 0.012 * Math.sin(a * 5)) * u, 0.01 * u, 32, 7));
  // a broad leather belt and a square brass buckle
  w.put(b.torso, w.leather, coat(ch, k(-0.06 * u), k(0.035 * u), 0.016 * u, 24, 2));
  w.put(b.torso, w.brass, plate([[-0.06, -0.05], [0.06, -0.05], [0.06, 0.05], [-0.06, 0.05]].map(([x, y]): Pt => [x * u, y * u]), 0.03 * u, 0.012 * u), at(0, -0.012 * u, ch.r(-0.012 * u) + 0.022 * u));
  w.put(b.torso, w.leather, plate([[-0.03, -0.025], [0.03, -0.025], [0.03, 0.025], [-0.03, 0.025]].map(([x, y]): Pt => [x * u, y * u]), 0.04 * u, 0.006 * u), at(0, -0.012 * u, ch.r(-0.012 * u) + 0.024 * u));
  // the chain of office: brass links swinging from shoulder to shoulder, a big brass medallion
  const n = 13;
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1), a = (t - 0.5) * 2.4, yy = (0.37 - 0.13 * Math.cos((t - 0.5) * Math.PI)) * u;
    const rr = ch.r(yy) + 0.022 * u;
    w.ball(b.torso, w.brass, 0.028 * u, Math.sin(a) * rr, yy, Math.cos(a) * rr, 8);
  }
  const my = 0.2 * u, mz = ch.r(my) + 0.03 * u;
  const medal: Pt[] = Array.from({ length: 16 }, (_, j): Pt => { const a = (j / 16) * Math.PI * 2; return [Math.cos(a) * 0.075 * u, Math.sin(a) * 0.075 * u]; });
  w.put(b.torso, w.brass, plate(medal, 0.03 * u, 0.01 * u), at(0, my, mz, -0.1));
  w.put(b.torso, w.ivory, plate(medal.map(([x, y]): Pt => [x * 0.5, y * 0.5]), 0.04 * u, 0.008 * u), at(0, my, mz, -0.1));
  // shoulder bar and collar
  const yoke = new Profile([[-m.shoulderX, 0.07 * u], [-m.shoulderX * 0.6, 0.09 * u], [0, 0.09 * u], [m.shoulderX * 0.6, 0.09 * u], [m.shoulderX, 0.07 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.13], [0.04, 0.15], [0.07, 0.1]], u), 18, 2), at(0, m.torso - 0.05 * u, 0));
  // a short walnut kilt, scalloped
  w.put(b.hip, w.walnut, coat(new Profile([[-0.24, 0.2], [-0.12, 0.18], [0, 0.16]], u), (a) => (-0.24 + 0.035 * Math.abs(Math.sin(a * 5))) * u, k(0.0), 0.0, 36, 3));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.13], [0.0, 0.165], [0.06, 0.15]], u), 18, 2));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.09 * u, 0.074 * u, w.maple, w.walnut, 0.095 * u);
    // pewter shoulder knob with a brass rim
    const cap = new Profile([[-0.03, 0.115], [0.0, 0.125], [0.05, 0.11], [0.09, 0.06], [0.105, 0]], u);
    w.put(s.sh, w.pewter, turn(cap, 18, 2), at(s.sx * 0.012 * u, 0, 0, 0, 0, -s.sx * 0.35));
    w.put(s.sh, w.brass, coat(cap, k(-0.03 * u), k(-0.005 * u), 0.01 * u, 18, 1), at(s.sx * 0.012 * u, 0, 0, 0, 0, -s.sx * 0.35));
    const fa = w.limb(s.el, m.foreArm, 0.08 * u, 0.07 * u, w.maple, w.walnut, 0.08 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.5), 0.012 * u, 14, 3));
    w.put(s.el, w.brass, coat(fa, k(-m.foreArm * 0.56), k(-m.foreArm * 0.5), 0.02 * u, 14, 1));
    w.fist(s.ha, 0.09 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.08 * u, 0.068 * u, w.oak, w.walnut, 0.085 * u);
    const sh = w.limb(s.kn, m.shin - 0.06 * u, 0.068 * u, 0.058 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.kn, w.team, coat(sh, k(-m.shin * 0.8), k(-m.shin * 0.45), 0.01 * u, 12, 3));
    w.put(s.kn, w.brass, coat(sh, k(-m.shin * 0.66), k(-m.shin * 0.6), 0.016 * u, 12, 1));
    w.clog(s.kn, 0.095 * u, 0.16 * u, 0.09 * u, w.walnut, w.leather);
  }

  // ---- head: a big square-jawed bead, fierce brows, a short fan of a beard
  const hu = u * 1.0, N = b.neck;
  const head = new Profile([[-0.03, 0.07], [0.0, 0.12], [0.07, 0.165], [0.16, 0.172], [0.24, 0.155], [0.3, 0.1], [0.32, 0]], hu);
  w.put(N, w.maple, turn(head, 22, 3));
  const rx = 0.165 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, stroke(head, F([[x * 0.018, 0.168], [x * 0.06, 0.182], [x * 0.11, 0.2]]), tail(0.04 * hu), e, rx, 10));
    w.part(N, "eyes", new Vector3(0, 0.1493 * hu, 0), {}, () => w.put(N, w.ink, stroke(head, F([[x * 0.032, 0.15], [x * 0.062, 0.146], [x * 0.092, 0.152]]), leaf(0.018 * hu), e, rx, 8)));
    w.put(N, w.rouge, blob(head, x * 0.1 * hu, 0.115 * hu, 0.026 * hu, 0.02 * hu, e * 0.7, rx));
    // a great walnut moustache sweeping out
    w.put(N, w.walnut, stroke(head, F([[x * 0.004, 0.105], [x * 0.06, 0.1], [x * 0.12, 0.11], [x * 0.155, 0.135]]), tail(0.05 * hu), e * 1.8, rx, 12));
  }
  w.put(N, w.rouge, blob(head, 0, 0.128 * hu, 0.026 * hu, 0.024 * hu, e * 1.8, rx));
  // the beard: a short broad fan of walnut
  const fan: Pt[] = [[-0.12, 0.02], [-0.135, -0.04], [-0.12, -0.09], [-0.08, -0.13], [-0.03, -0.15], [0.0, -0.145], [0.03, -0.15], [0.08, -0.13], [0.12, -0.09], [0.135, -0.04], [0.12, 0.02], [0.0, 0.03]].map(([x, y]): Pt => [x * hu, y * hu]);
  w.put(N, w.walnut, plate(fan, 0.06 * hu, 0.022 * hu), at(0, 0.09 * hu, 0.13 * hu, 0.35));
  // a pewter skull-cap with a brass brim the ship sits on
  const helm = new Profile([[0.2, 0.172], [0.22, 0.176], [0.27, 0.163], [0.31, 0.13], [0.34, 0.08], [0.35, 0]], hu);
  w.put(N, w.pewter, turn(helm, 24, 3));
  w.put(N, w.brass, coat(helm, k(0.2 * hu), k(0.232 * hu), 0.01 * hu, 24, 1));

  // ---- the longship crown, laid side to side across his head
  const L = 0.5 * u, depth = 0.85;
  const hull = new Profile([[-L, 0], [-L * 0.82, 0.07 * u], [-L * 0.45, 0.115 * u], [0, 0.125 * u], [L * 0.45, 0.115 * u], [L * 0.82, 0.07 * u], [L, 0]]);
  const gy = 0.3 * hu + 0.125 * u * depth;
  const SH = at(0, gy, 0, 0, Math.PI / 2);
  w.put(N, w.oak, hullSkin(hull, k(-Math.PI / 2), k(Math.PI / 2), 0, depth, 18), SH);
  // the keel dipped in enamel, the edge wavering
  const wav = (z: number) => 1.05 + 0.1 * Math.sin((z * 28) / u);
  w.put(N, w.team, hullSkin(hull, (z) => -wav(z), (z) => wav(z), 0.007 * u, depth, 16), SH);
  // the deck and a brass rail along each gunwale
  const zs = thin(hull.rows(4).map((z): Pt => [z, hull.r(z)]));
  const deck: Pt[] = [...zs.map(([z, r]): Pt => [r, z]), ...[...zs].reverse().map(([z, r]): Pt => [-r, z])];
  w.put(N, w.walnut, plate(deck, 0.024 * u, 0.008 * u), at(0, -0.01 * u, 0, Math.PI / 2).multiply(SH));
  for (const sx of [-1, 1]) w.put(N, w.brass, tube(zs.map(([z, r]) => new Vector3(sx * r, 0.004 * u, z)), k(0.014 * u), 6), SH);
  // round shields along both sides: enamel and ivory by turns, brass bosses
  const disc = (r: number): Pt[] => Array.from({ length: 18 }, (_, j): Pt => { const a = (j / 18) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
  for (const sx of [-1, 1]) {
    [-0.3, -0.1, 0.1, 0.3].forEach((zz, j) => {
      const z = zz * u, r = hull.r(z), DM = at(sx * (r + 0.012 * u), -0.012 * u, z, 0, (sx * Math.PI) / 2, 0).multiply(SH);
      w.put(N, j % 2 ? w.ivory : w.team, plate(disc(0.07 * u), 0.02 * u, 0.007 * u), DM);
      w.put(N, j % 2 ? w.team : w.ivory, plate(disc(0.034 * u), 0.026 * u, 0.005 * u), DM);
      w.put(N, w.brass, ballGeo(0.016 * u, 6), at(0, 0, 0.016 * u).multiply(DM));
    });
  }
  // prow and stern: oak necks rising out of the ends and rolling over into scrolls
  const curl = (dir: number, h: number, rr0: number) => {
    const pts: Vector3[] = [];
    for (let q = 0; q <= 16; q++) {
      const t = q / 16;
      if (t < 0.4) { const s = t / 0.4; pts.push(new Vector3(0, -0.04 * u + s * h, dir * (L - 0.03 * u + s * 0.07 * u))); }
      else { const s = (t - 0.4) / 0.6, a = s * Math.PI * 1.6, rr = rr0 * (1 - s * 0.6); pts.push(new Vector3(0, -0.04 * u + h + Math.sin(a) * rr, dir * (L + 0.04 * u - rr0 + Math.cos(a) * rr))); }
    }
    return pts;
  };
  for (const dir of [1, -1]) {
    const pts = curl(dir, 0.2 * u, 0.075 * u);
    w.put(N, w.oak, tube(pts, (t) => (0.04 - 0.02 * t) * u, 8), SH);
    const tip = Vector3.TransformCoordinates(pts[16], SH);
    w.ball(N, w.brass, 0.024 * u, tip.x, tip.y, tip.z, 8);
  }
  // the mast and a small square sail in stripes
  w.put(N, w.oak, tube([new Vector3(0, gy - 0.02 * u, 0), new Vector3(0, gy + 0.4 * u, 0)], (t) => (0.022 - 0.008 * t) * u, 8));
  w.ball(N, w.brass, 0.028 * u, 0, gy + 0.41 * u, 0, 8);
  w.put(N, w.walnut, tube([new Vector3(-0.2 * u, gy + 0.34 * u, 0.012 * u), new Vector3(0.2 * u, gy + 0.34 * u, 0.012 * u)], k(0.012 * u), 6));
  const sailBow = (x: number) => 0.05 * u * (1 - (x / (0.19 * u)) ** 2);
  for (let j = 0; j < 5; j++) {
    const x0 = (-0.18 + j * 0.072) * u, x1 = x0 + 0.072 * u;
    const strip: Pt[] = [[x0, 0], [x1, 0], [x1 + 0.006 * u, -0.25 * u], [x0 - 0.006 * u, -0.25 * u]].map(([x, y]): Pt => [x * (1 + (y < 0 ? 0.04 : 0)), y]);
    w.put(N, j % 2 ? w.ivory : w.team, plate(strip, 0.014 * u, 0.004 * u, (x, y) => sailBow(x) * Math.sin((-y / (0.25 * u)) * Math.PI) * 0.8), at(0, gy + 0.33 * u, 0.025 * u));
  }

  // ---- the great axe: a long maple haft, a double crescent of pewter, enamel cheeks, a brass finial
  const RH = b.rightHand;
  const AM = Matrix.RotationY(lr[1].sx > 0 ? 0 : Math.PI).multiply(held(0, 0)).multiply(Matrix.RotationX(-1.0)).multiply(Matrix.RotationZ(-lr[1].sx * 0.3));
  const haft = new Profile([[-0.4, 0], [-0.38, 0.04], [-0.35, 0.045], [-0.32, 0.032], [0.5, 0.034], [0.8, 0.034], [0.84, 0.042], [0.88, 0.034], [1.0, 0.036], [1.05, 0.045], [1.1, 0]], u);
  w.put(RH, w.maple, turn(haft, 12, 2), AM);
  w.put(RH, w.leather, coat(haft, k(-0.3 * u), k(0.12 * u), 0.008 * u, 12, 3), AM);
  w.put(RH, w.walnut, turn(new Profile([[0.82, 0.05], [0.84, 0.065], [1.02, 0.065], [1.04, 0.05]], u), 14, 1), AM);
  w.put(RH, w.brass, turn(new Profile([[1.08, 0.03], [1.1, 0.045], [1.16, 0.03], [1.2, 0]], u), 10, 1), AM);
  // the double crescent: each bit a fan narrowing to a neck at the haft
  const bit: Pt[] = [[0.02, -0.06]];
  for (let q = 0; q <= 10; q++) { const a = (-1 + q / 5) * 0.95; bit.push([0.06 + 0.3 * Math.cos(a), 0.3 * Math.sin(a) * 1.05]); }
  bit.push([0.02, 0.06]);
  const bitPts = bit.map(([x, y]): Pt => [x * u, y * u]);
  for (const sx of [1, -1]) {
    const BM = at(0, 0.93 * u, 0, 0, sx > 0 ? 0 : Math.PI, 0).multiply(AM);
    w.put(RH, w.pewter, plate(bitPts, 0.035 * u, 0.014 * u), BM);
    w.put(RH, w.team, plate(bitPts.map(([x, y]): Pt => [x * 0.6 + 0.015 * u, y * 0.6]), 0.045 * u, 0.006 * u), BM);
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.6, bulk: 1.5 }, build: jarl };
export default design;
