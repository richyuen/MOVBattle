import { Color3, Matrix, Vector3, type TransformNode } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, held, ballGeo, Workshop, k, leaf, tail, sides } from "../shop";

// The pharaoh, here the cobra king: a dried-up, rattle-thin mummy-king wound in crossing bandages of ivory and team
// enamel, wearing a great rearing cobra for a crown. Its hood fans out wide behind his head, painted with staring eye
// spots, and its head arches over his brow, fangs out. His chin carries a long braided king's beard. He fights with a bronze
// sickle-sword and the royal flail (kit audit, 2026-12-18; his kneel is drawn by the battle).

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

const oval = (w: number, h: number, n = 20, pinch = 0): Pt[] =>
  Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * w * (1 - pinch * Math.max(0, -Math.sin(a))), Math.sin(a) * h]; });

function pharaoh(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;
  const lr = sides(ctx);
  const dread: Stain = { mat: ctx.mat("wood", new Color3(0.75, 0.4, 1), { roughness: 0.3, emissive: new Color3(0.55, 0.2, 0.9) }), grain: 0 };

  /** Bandages wound slantwise round a turned part, alternating ivory and team, crossing each other */
  const wind = (j: TransformNode, f: Profile, y0: number, y1: number, n: number, off: number, teamEvery = 2) => {
    for (let q = 0; q < n; q++) {
      const yc = y0 + ((q + 0.5) / n) * (y1 - y0), hw = ((y1 - y0) / n) * 0.42, tilt = (q % 2 ? 1 : -1) * hw * 0.9;
      const st = q % teamEvery === 0 ? w.team : w.ivory;
      w.put(j, st, coat(f, (a) => yc - hw + tilt * Math.sin(a), (a) => yc + hw + tilt * Math.sin(a), off * (1 + (q % 2) * 0.4), 14, 1));
    }
  };

  // ---- a thin, slightly hunched body, wound in bandages
  const bod = new Profile([[-0.1 * u, 0.085 * u], [-0.04 * u, 0.09 * u], [0.08 * u, 0.085 * u], [0.2 * u, 0.1 * u], [top - 0.02 * u, 0.1 * u], [top + 0.04 * u, 0.06 * u], [top + 0.07 * u, 0.035 * u]]);
  w.put(b.torso, w.ivory, turn(bod, 18, 3));
  wind(b.torso, bod, -0.09 * u, top + 0.01 * u, 6, 0.01 * u);
  // a loose bandage end trailing off the hip
  w.put(b.torso, w.ivory, tube([V(0.07 * u, -0.06 * u, -0.05 * u), V(0.1 * u, -0.14 * u, -0.08 * u), V(0.09 * u, -0.24 * u, -0.12 * u), V(0.12 * u, -0.32 * u, -0.13 * u)], (t) => (0.02 - 0.01 * t) * u, 5, 10));
  // the cobra's body coming down from the crown and winding down his back to the waist
  w.put(b.torso, w.team, tube([V(0, top + 0.08 * u, -0.1 * u), V(0.04 * u, top - 0.05 * u, -0.13 * u), V(-0.05 * u, 0.2 * u, -0.135 * u), V(0.05 * u, 0.08 * u, -0.13 * u), V(-0.02 * u, -0.04 * u, -0.12 * u), V(-0.09 * u, -0.08 * u, -0.06 * u)], (t) => (0.042 - 0.03 * t) * u, 8, 20));
  // a brass scarab clasp on the chest
  w.put(b.torso, w.brass, plate(oval(0.04 * u, 0.05 * u, 14), 0.025 * u, 0.01 * u, (x) => -(x * x) / (0.2 * u)), at(0, 0.24 * u, bod.r(0.24 * u) + 0.02 * u));
  w.put(b.torso, dread, ballGeo(0.018 * u, 8), at(0, 0.245 * u, bod.r(0.24 * u) + 0.035 * u));
  const hipF = new Profile([[-0.1 * u, 0.0], [-0.07 * u, 0.085 * u], [0.02 * u, 0.095 * u], [0.05 * u, 0.08 * u]]);
  w.put(b.hip, w.ivory, turn(hipF, 16, 2));
  wind(b.hip, hipF, -0.08 * u, 0.04 * u, 2, 0.008 * u);
  const yoke = new Profile([[-m.shoulderX, 0.028 * u], [0, 0.04 * u], [m.shoulderX, 0.028 * u]]);
  w.put(b.torso, w.ivory, turn(yoke, 10, 2), at(0, top, 0, 0, 0, Math.PI / 2));

  for (const s of lr) {
    const ua = w.limb(s.sh, m.upperArm, 0.03 * u, 0.026 * u, w.ivory, w.walnut, 0.038 * u);
    wind(s.sh, ua, -m.upperArm * 0.85, -m.upperArm * 0.25, 2, 0.006 * u, 2);
    const fa = w.limb(s.el, m.foreArm, 0.027 * u, 0.023 * u, w.ivory, w.walnut, 0.032 * u);
    wind(s.el, fa, -m.foreArm * 0.85, -m.foreArm * 0.2, 3, 0.005 * u, 3);
    // long bony walnut fingers
    w.fist(s.ha, 0.04 * u, s.sx, w.walnut);
    const th = w.limb(s.hp, m.thigh, 0.038 * u, 0.03 * u, w.ivory, w.walnut, 0.044 * u);
    wind(s.hp, th, -m.thigh * 0.85, -m.thigh * 0.15, 3, 0.006 * u, 2);
    const sh = w.limb(s.kn, m.shin - 0.035 * u, 0.03 * u, 0.026 * u, w.ivory, w.walnut, 0.034 * u);
    wind(s.kn, sh, -m.shin * 0.85, -m.shin * 0.2, 3, 0.005 * u, 3);
    w.clog(s.kn, 0.045 * u, 0.16 * u, 0.045 * u, w.ivory, w.walnut);
  }

  // ---- head: a long gaunt face, deep walnut sockets with ink slits, a brass circlet, a long braided king's beard
  const hu = u * 1.05, N = b.neck;
  const head = new Profile([[-0.03, 0.04], [-0.01, 0.07], [0.05, 0.11], [0.15, 0.125], [0.24, 0.11], [0.3, 0.06], [0.32, 0]], hu);
  w.put(N, w.ivory, turn(head, 22, 3));
  const rx = 0.12 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(N, w.walnut, blob(head, x * 0.045 * hu, 0.155 * hu, 0.04 * hu, 0.03 * hu, e * 0.7, rx, 0.15, 2));
    w.put(N, dread, stroke(head, F([[x * 0.02, 0.152], [x * 0.05, 0.158], [x * 0.08, 0.17]]), leaf(0.013 * hu), e * 1.4, rx, 8));
    // brows cut down hard in a scowl
    w.put(N, w.ink, stroke(head, F([[x * 0.012, 0.18], [x * 0.05, 0.195], [x * 0.095, 0.215]]), tail(0.022 * hu), e * 1.5, rx, 8));
    // sunken cheek lines
    w.put(N, w.walnut, stroke(head, F([[x * 0.07, 0.12], [x * 0.065, 0.085], [x * 0.05, 0.06]]), leaf(0.012 * hu), e, rx, 6));
  }
  // a thin downturned mouth
  w.put(N, w.ink, stroke(head, F([[-0.035, 0.05], [0, 0.058], [0.035, 0.05]]), leaf(0.011 * hu), e, rx, 6));
  // a brass circlet round the brow
  w.put(N, w.brass, coat(head, k(0.22 * hu), k(0.26 * hu), 0.01 * hu, 22, 1));
  // the braided beard: a long walnut plait from the chin, brass-tipped, curling forward at the end
  const beard = [V(0, 0.0, 0.06 * hu), V(0, -0.06 * hu, 0.08 * hu), V(0, -0.14 * hu, 0.085 * hu), V(0, -0.21 * hu, 0.11 * hu)];
  w.put(N, w.walnut, tube(beard, (t) => (0.034 - 0.012 * t) * hu, 8, 12));
  for (const t of [0.3, 0.55, 0.8]) {
    const p = beard[1].scale(1 - t).add(beard[3].scale(t));
    w.put(N, w.ink, tube([p.add(V(-0.03 * hu, 0.008 * hu, 0)), p.add(V(0.03 * hu, -0.008 * hu, 0))], k(0.006 * hu), 4));
  }
  w.put(N, w.brass, ballGeo(0.026 * hu, 8), at(0, -0.225 * hu, 0.115 * hu));

  // ---- the crown: a cobra rearing up behind his head, hood spread wide, its head arched over his brow
  const hood: Pt[] = [];
  for (let j = 0; j <= 16; j++) {
    const t = j / 16, a = Math.PI * t;
    // narrow at the neck, flaring to its widest high up, rounded over the top
    const yy = -Math.cos(a), wd = Math.sin(a) * (0.3 + 0.7 * Math.pow((1 - Math.cos(a)) / 2, 0.75));
    hood.push([wd * 0.36 * hu, yy * 0.34 * hu]);
  }
  const outline: Pt[] = [...hood, ...hood.slice(1, -1).reverse().map(([x, y]): Pt => [-x, y])];
  const bowH = (x: number) => -(x * x) / (0.45 * hu);
  const HM = at(0, 0.3 * hu, -0.13 * hu, -0.18);
  w.put(N, w.team, plate(outline, 0.035 * hu, 0.012 * hu, bowH), HM);
  // a brass rim, ivory chevrons running down the front like a cobra's throat scales, ivory belly bands on the back
  w.put(N, w.brass, tube([...outline, outline[0]].map(([x, y]) => V(x, y, bowH(x) + 0.012 * hu)), k(0.014 * hu), 5), HM);
  // an ivory inner border and a row of brass scales down the middle, front and back
  for (const z of [1, -1]) {
    w.put(N, w.ivory, tube([...outline, outline[0]].map(([x, y]) => V(x * 0.78, y * 0.8 + 0.02 * hu, bowH(x * 0.78) + z * 0.021 * hu)), k(0.012 * hu), 5), HM);
    for (const [y, r] of [[0.15, 0.045], [0.04, 0.04], [-0.06, 0.034], [-0.15, 0.026]] as const) {
      w.put(N, z > 0 ? w.brass : w.ivory, plate([[0, r * hu], [r * 0.8 * hu, 0], [0, -r * hu], [-r * 0.8 * hu, 0]], 0.012 * hu, 0.004 * hu), at(0, y * hu, z * 0.022 * hu).multiply(HM));
    }
  }
  // the cobra's neck rising off the top of the hood and arching forward over his brow
  const neck = [V(0, 0.22 * hu, -0.02 * hu), V(0, 0.36 * hu, 0.03 * hu), V(0, 0.42 * hu, 0.16 * hu), V(0, 0.39 * hu, 0.29 * hu)].map((p) => Vector3.TransformCoordinates(p, HM));
  w.put(N, w.team, tube(neck, (t) => (0.07 - 0.012 * t) * hu, 12, 12));
  w.put(N, w.brass, ballGeo(0.075 * hu, 12), at(0, 0, 0).multiply(Matrix.Translation(neck[0].x, neck[0].y, neck[0].z)));
  // the cobra's head, with ink slit eyes, ivory fangs and a forked rouge tongue
  const tip = neck[3], hd = tip.subtract(neck[2]).normalize();
  const CH = at(0, 0, 0, Math.atan2(-hd.y, hd.z) + Math.PI / 2, 0, 0, 1.8).multiply(Matrix.Translation(tip.x, tip.y, tip.z));
  const ch = new Profile([[-0.03, 0.045], [0.0, 0.055], [0.06, 0.05], [0.1, 0.03], [0.115, 0]], hu);
  w.put(N, w.team, turn(ch, 14, 2), CH);
  for (const x of [-1, 1]) {
    w.put(N, w.ink, plate([[-0.012, -0.022], [0.012, -0.016], [0.012, 0.022], [-0.012, 0.016]].map(([px, py]): Pt => [px * hu, py * hu]), 0.01 * hu, 0.003 * hu), at(x * 0.05 * hu, 0.045 * hu, 0.018 * hu, 0, x * Math.PI / 2, 0).multiply(CH));
    w.put(N, w.ivory, tube([V(x * 0.022 * hu, 0.085 * hu, 0.025 * hu), V(x * 0.022 * hu, 0.08 * hu, 0.075 * hu)], (t) => (0.009 - 0.007 * t) * hu, 5), CH);
  }
  w.put(N, w.rouge, tube([V(0, 0.11 * hu, -0.01 * hu), V(0, 0.16 * hu, -0.02 * hu)], k(0.006 * hu), 4), CH);
  for (const x of [-1, 1]) w.put(N, w.rouge, tube([V(0, 0.155 * hu, -0.02 * hu), V(x * 0.015 * hu, 0.185 * hu, -0.03 * hu)], k(0.005 * hu), 4), CH);

  // ---- the kit audit (user 2026-12-18) makes him TABS's melee Pharaoh: a bronze sickle-sword in his right hand, the royal flail in his left
  // the sickle (a khopesh): a walnut grip bound in team, a brass shank running up into a hooked blade, its edge on the outside of the hook
  const R = held(0, 0, -Math.PI / 2);
  const grip = new Profile([[-0.09, 0.022], [-0.08, 0.028], [0.1, 0.024], [0.12, 0.03]], u);
  w.put(b.rightHand, w.walnut, turn(grip, 10, 2), R);
  w.put(b.rightHand, w.team, coat(grip, k(-0.05 * u), k(0.06 * u), 0.004 * u, 10, 3), R);
  w.put(b.rightHand, w.brass, turn(new Profile([[-0.12, 0], [-0.11, 0.032], [-0.09, 0.03]], u), 10, 1), R);
  const blade: Pt[] = ([[-0.026, 0.12], [-0.032, 0.34], [-0.014, 0.47], [0.04, 0.56], [0.12, 0.585], [0.2, 0.545], [0.235, 0.46], [0.215, 0.43],
    [0.175, 0.475], [0.125, 0.505], [0.07, 0.49], [0.035, 0.435], [0.024, 0.34], [0.022, 0.12]] as Pt[]).map(([x, y]): Pt => [x * u, y * u]);
  w.put(b.rightHand, w.brass, plate(blade, 0.014 * u, 0.005 * u), R);
  w.put(b.rightHand, w.ivory, tube([V(-0.03 * u, 0.36 * u, 0), V(-0.012 * u, 0.475 * u, 0), V(0.045 * u, 0.57 * u, 0), V(0.125 * u, 0.595 * u, 0), V(0.205 * u, 0.553 * u, 0)], k(0.004 * u), 4, 12), R);
  // the flail: a short walnut handle ringed in brass and team, three strands of team and brass beads swinging from its head
  const FL = held(0, 0);
  const handle = new Profile([[-0.08, 0.02], [-0.07, 0.024], [0.26, 0.02], [0.28, 0.03], [0.31, 0.02]], u);
  w.put(b.leftHand, w.walnut, turn(handle, 10, 2), FL);
  for (const y of [0.04, 0.14, 0.22]) w.put(b.leftHand, w.team, coat(handle, k(y * u), k((y + 0.035) * u), 0.005 * u, 10, 1), FL);
  w.put(b.leftHand, w.brass, coat(handle, k(0.27 * u), k(0.31 * u), 0.006 * u, 10, 1), FL);
  for (const x of [-1, 0, 1]) {
    const pts = [V(0, 0.3 * u, 0), V(x * 0.035 * u, 0.33 * u, -0.05 * u), V(x * 0.05 * u, 0.3 * u, -0.13 * u), V(x * 0.055 * u, 0.24 * u, -0.2 * u)];
    w.put(b.leftHand, w.ink, tube(pts, k(0.004 * u), 4, 10), FL);
    for (let q = 1; q <= 5; q++) {
      const t = q / 5, a = pts[Math.min(3, Math.floor(t * 3))], c = pts[Math.min(3, Math.floor(t * 3) + 1)], f = t * 3 - Math.floor(t * 3);
      const bead = Vector3.TransformCoordinates(Vector3.Lerp(a, c, Math.min(1, f)), FL);
      w.ball(b.leftHand, q % 2 ? w.team : w.brass, 0.018 * u, bead.x, bead.y, bead.z, 8);
    }
  }

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.95, bulk: 0.72, legLength: 1.05, headSize: 1.0 }, build: pharaoh };
export default design;
