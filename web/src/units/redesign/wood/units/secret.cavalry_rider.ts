import { Matrix, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, held, Workshop, k, leaf, spline } from "../shop";
import { footman } from "../footman";

// The champion on foot (SimulationSystem UNHORSE: thrown from the bay destrier, the horse bolting): the tournament's loving cup knocked out of the
// saddle and fighting on. A brass loving cup over his team surcoat, a broad team band round it with the brass "1" and laurel sprigs, the two great
// handles at his shoulders, the cup's domed team lid for a great helm with its visor slit and brass finial, team chausses and walnut boots. He
// still couches the long team lance banded in ivory behind its brass vamplate, and the gold medal shield is strapped to his left arm.

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const curve = (pts: number[][], steps: number) => spline(pts, steps).map((p) => V(p[0], p[1], p[2]));

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const { b, u, top, lr, hu, N } = footman(ctx, w, { coat: w.team, trousers: w.team, boots: w.walnut, face: "stern", hem: 0.16 });
  const T = top / u;

  // the loving cup: a brass bowl from the waist up, flaring to a rolled lip at the shoulders
  const cup = new Profile([[-0.04, 0.118], [0.02, 0.128], [0.12, 0.15], [T - 0.1, 0.168], [T - 0.03, 0.17], [T, 0.162], [T + 0.03, 0.172], [T + 0.05, 0.16]], u);
  w.put(b.torso, w.brass, turn(cup, 24, 3));
  const band = (a: number) => 0.008 * u * Math.sin(a * 5);
  w.put(b.torso, w.team, coat(cup, (a) => 0.08 * u + band(a), (a) => (T - 0.14) * u + band(a + 1), 0.008 * u, 28, 6));
  w.put(b.torso, w.ivory, coat(cup, (a) => (T - 0.04) * u + band(a), (a) => (T - 0.02) * u + band(a), 0.012 * u, 28, 1));
  // a brass "1" and laurel sprigs on the band's front
  const rx = 0.17 * u;
  w.put(b.torso, w.brass, stroke(cup, [[-0.016 * u, 0.26 * u], [0.012 * u, 0.29 * u], [0.012 * u, 0.12 * u]], k(0.028 * u), 0.014 * u, rx, 6));
  for (const x of [-1, 1]) w.put(b.torso, w.brass, stroke(cup, [[x * 0.035 * u, 0.11 * u], [x * 0.08 * u, 0.17 * u], [x * 0.09 * u, 0.26 * u]], leaf(0.024 * u), 0.014 * u, rx, 8));
  // the two great handles, looped out over the shoulders behind the arms
  for (const sx of [-1, 1]) {
    w.put(b.torso, w.brass, tube(curve([[sx * 0.16 * u, (T - 0.04) * u, -0.04 * u], [sx * 0.3 * u, (T + 0.02) * u, -0.07 * u], [sx * 0.32 * u, (T - 0.16) * u, -0.08 * u], [sx * 0.2 * u, (T - 0.24) * u, -0.05 * u], [sx * 0.14 * u, (T - 0.24) * u, -0.03 * u]], 16), (t) => (0.022 + 0.008 * Math.sin(t * Math.PI)) * u, 8));
  }

  // the helm: the cup's domed team lid over the head, a brass rim, a visor slit, breathing holes and a brass finial
  const lid = new Profile([[0.04, 0.185], [0.1, 0.2], [0.2, 0.2], [0.27, 0.175], [0.32, 0.11], [0.35, 0]], hu);
  w.put(N, w.team, turn(lid, 22, 3));
  w.put(N, w.brass, coat(lid, k(0.04 * hu), k(0.075 * hu), 0.01 * hu, 22, 1));
  w.put(N, w.brass, coat(lid, k(0.26 * hu), k(0.285 * hu), 0.008 * hu, 22, 1));
  const lx = 0.2 * hu;
  w.put(N, w.ink, stroke(lid, [[-0.13 * hu, 0.17 * hu], [-0.04 * hu, 0.16 * hu], [0.04 * hu, 0.16 * hu], [0.13 * hu, 0.17 * hu]], k(0.03 * hu), 0.008 * hu, lx, 12));
  w.put(N, w.brass, stroke(lid, [[0, 0.06 * hu], [0, 0.17 * hu]], k(0.03 * hu), 0.01 * hu, lx, 4));
  for (const x of [-1, 1]) for (const y of [0.09, 0.13]) w.put(N, w.ink, blob(lid, x * 0.06 * hu, y * hu, 0.01 * hu, 0.01 * hu, 0.006 * hu, lx));
  w.put(N, w.brass, turn(new Profile([[0.34, 0.06], [0.37, 0.07], [0.4, 0.035], [0.44, 0.055], [0.48, 0.06], [0.52, 0.03], [0.55, 0]], hu), 14, 2));

  // the lance, couched forward: team, banded in ivory, behind a brass vamplate, a pewter point
  const H = held(0, 0);
  const lance = new Profile([[-0.22, 0.03], [0.0, 0.036], [0.15, 0.045], [0.9, 0.032], [1.55, 0.02], [1.6, 0.018]], u);
  const RH = lr[1].ha;
  w.put(RH, w.team, turn(lance, 12, 2), H);
  for (const y of [0.4, 0.7, 1.0, 1.3]) w.put(RH, w.ivory, coat(lance, k(y * u), k((y + 0.09) * u), 0.004 * u, 12, 1), H);
  const vamp = new Profile([[0.06, 0.15], [0.08, 0.145], [0.14, 0.085], [0.22, 0.05], [0.26, 0.045]], u);
  w.put(RH, w.brass, turn(vamp, 22, 2), H);
  w.put(RH, w.pewter, turn(new Profile([[1.58, 0.024], [1.61, 0.036], [1.65, 0.03], [1.8, 0]], u), 10, 2), H);

  // the medal shield: a great gold medal with a team face and a brass "1", on the left forearm, team ribbon tails
  const LE = lr[0].el, ls = lr[0].sx;
  const along = 0.12 * u;
  const MM = at(ls * 0.07 * u, -along, 0, 0, 0, -ls * Math.PI / 2);
  const circ = (r: number, n: number): Pt[] => Array.from({ length: n }, (_, j): Pt => { const a = (j / n) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const R = 0.22 * u;
  w.put(LE, w.brass, plate(circ(R, 32), 0.03 * u, 0.012 * u, (x, y) => 0.035 * u * (1 - (x * x + y * y) / (R * R))), MM);
  w.put(LE, w.team, plate(circ(R * 0.72, 28), 0.018 * u, 0.006 * u, (x, y) => 0.02 * u * (1 - (x * x + y * y) / (R * R * 0.52))), Matrix.Translation(0, 0, 0.034 * u).multiply(MM));
  w.put(LE, w.brass, plate([[-0.018, 0.06], [0.02, 0.078], [0.02, -0.07], [-0.018, -0.07]].map(([x, y]): Pt => [x * u, y * u]), 0.018 * u, 0.005 * u), Matrix.Translation(0, 0, 0.056 * u).multiply(MM));
  for (const sx of [-1, 1]) w.put(LE, w.team, plate([[sx * 0.012, 0.19], [sx * 0.07, 0.19], [sx * 0.13, 0.33], [sx * 0.065, 0.33]].map(([x, y]): Pt => [x * u, y * u]), 0.012 * u, 0.004 * u), Matrix.Translation(0, 0, -0.006 * u).multiply(MM));

  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.2, bulk: 1.1 }, build };
export default design;
