import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, at, Workshop, k, leaf } from "../shop";
import { footman } from "../footman";

// The lasso on foot (SimulationSystem UNHORSE: knocked off his mustang, the horse bolting): the same grinning cowpoke, down in the dust in his team
// shirt and walnut trousers with an ivory-fringed team cuff on each boot, the huge ten-gallon oak hat with its team band, a straw stalk in his
// grin and a team neckerchief. A coil of team rope rides on his hip and the lasso hangs from his right fist, its loop ready to throw.

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const { b, m, u, lr, hu, N, head, rx } = footman(ctx, w, { coat: w.team, trousers: w.walnut, boots: w.leather, face: "grin", hem: 0.08 });
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  const e = 0.008 * hu;

  // the straw stalk out of the corner of the grin
  const sp = new Vector3(0.045 * hu, 0.08 * hu, head.r(0.08 * hu) - 0.004);
  w.put(N, w.ivory, tube([sp, sp.add(new Vector3(0.13 * hu, -0.03 * hu, 0.09 * hu))], k(0.008 * hu), 4));
  // a team neckerchief knotted at the throat
  w.put(N, w.team, coat(head, k(-0.03 * hu), k(0.035 * hu), e * 1.5, 22, 2));
  w.put(N, w.team, plate([[-0.07, 0], [0.07, 0], [0, -0.12]].map(([x, y]): Pt => [x * hu, y * hu]), 0.02 * hu, 0.006 * hu), at(0, -0.01 * hu, 0.15 * hu, -0.2));
  // big walnut eyebrows raised under the brim
  for (const x of [-1, 1]) w.put(N, w.walnut, stroke(head, F([[x * 0.03, 0.2], [x * 0.065, 0.21], [x * 0.1, 0.2]]), leaf(0.018 * hu), e, rx, 6));

  // the ten-gallon hat: a wide oak brim rolled up at the sides, a tall pinched crown with a team band and a brass concho
  const hatM = at(0, 0.25 * hu, -0.02 * hu, -0.2);
  const brimPts: Pt[] = Array.from({ length: 32 }, (_, j): Pt => { const a = (j / 32) * Math.PI * 2; return [Math.cos(a) * 0.4 * hu, Math.sin(a) * 0.34 * hu]; });
  w.put(N, w.oak, plate(brimPts, 0.026 * hu, 0.011 * hu, (x) => -(x * x * x * x) / (0.24 * hu * hu * hu)), at(0, 0, 0, Math.PI / 2).multiply(hatM));
  const crown = new Profile([[0.0, 0.19], [0.05, 0.188], [0.16, 0.168], [0.24, 0.137], [0.27, 0.0]], hu);
  const CM = Matrix.Scaling(0.92, 1, 1.05).multiply(hatM);
  w.put(N, w.oak, turn(crown, 22, 3), CM);
  w.put(N, w.walnut, tube([new Vector3(0, 0.27 * hu, -0.12 * hu), new Vector3(0, 0.245 * hu, 0), new Vector3(0, 0.26 * hu, 0.12 * hu)], k(0.018 * hu), 6, 6), CM);
  w.put(N, w.team, coat(crown, k(0.015 * hu), k(0.06 * hu), 0.006 * hu, 22, 1), CM);
  w.put(N, w.brass, plate(Array.from({ length: 12 }, (_, j): Pt => { const a = (j / 12) * Math.PI * 2; return [Math.cos(a) * 0.03 * hu, Math.sin(a) * 0.03 * hu]; }), 0.01 * hu, 0.004 * hu), at(0, 0.04 * hu, crown.r(0.04 * hu) + 0.008 * hu).multiply(CM));

  // ivory fringed team cuffs at the boot tops
  for (const s of lr) {
    const y = -(m.shin - 0.04 * u) * 0.25;
    w.put(s.kn, w.team, turn(new Profile([[y - 0.03 * u, 0.056 * u], [y + 0.03 * u, 0.06 * u]]), 14, 1));
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2, p = new Vector3(Math.sin(a) * 0.06 * u, y - 0.03 * u, Math.cos(a) * 0.06 * u);
      w.put(s.kn, w.ivory, tube([p, p.add(new Vector3(Math.sin(a) * 0.015 * u, -0.05 * u, Math.cos(a) * 0.015 * u))], (q) => 0.01 * u * (1 - 0.6 * q), 4));
    }
  }

  // a coil of team rope on the left hip
  const hipX = lr[0].sx * 0.16 * u;
  const coil = (r: number, dz: number) => Array.from({ length: 25 }, (_, j) => { const a = (j / 24) * Math.PI * 2; return new Vector3(hipX + Math.sin(a) * 0.004, Math.cos(a) * r, dz + Math.sin(a) * r); });
  for (const [r, dz] of [[0.1, 0.0], [0.09, 0.01], [0.11, -0.01]]) w.put(b.hip, w.team, tube(coil(r * u, dz * u), k(0.016 * u), 6));

  // the lasso from the right fist: the rope's end over the knuckles, down to the honda and an open loop hanging below
  const RH = lr[1].ha, rs = lr[1].sx;
  const honda = new Vector3(rs * 0.02 * u, -0.28 * u, 0.06 * u);
  w.put(RH, w.team, tube([new Vector3(0, 0.03 * u, 0), new Vector3(rs * 0.02 * u, -0.08 * u, 0.03 * u), honda], k(0.018 * u), 6, 8));
  const C = honda.add(new Vector3(0, -0.22 * u, 0.03 * u)), R = 0.2 * u;
  const loop = Array.from({ length: 33 }, (_, j) => { const a = (j / 32) * Math.PI * 2; return C.add(new Vector3(Math.sin(a) * R * 0.35, Math.cos(a) * R, Math.sin(a) * R * 0.15)); });
  w.put(RH, w.team, tube(loop, k(0.017 * u), 6));
  w.ball(RH, w.brass, 0.03 * u, honda.x, honda.y, honda.z, 8);

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.05 }, build };
export default design;
