import { Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { Profile, turn, coat, tube, at, held, Workshop, k } from "../shop";
import { footman, forearmShield } from "../footman";

// The jouster on foot (kit audit S8: "able to walk and fight if the horse is killed"): the carousel rider off his fallen horse. A brass
// cuirass over a scalloped team tabard, the onion-domed helm, the barley-sugar lance couched in his right hand with its brass trumpet guard,
// and a team heater shield with an ivory chevron on his left arm.

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const { b, u, top, lr, hu, N } = footman(ctx, w, { coat: w.team, trousers: w.walnut, boots: w.leather, face: "stern", hem: 0.2 });
  const T = top / u;
  // the cuirass: a brass shell over the chest, rivets round its edge
  const cu = new Profile([[0.0, 0.12], [0.1, 0.128], [T - 0.08, 0.13], [T - 0.02, 0.1]], u);
  w.put(b.torso, w.brass, coat(cu, k(0.0), k((T - 0.03) * u), 0.02 * u, 24, 4));
  for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2; w.ball(b.torso, w.ink, 0.008 * u, Math.sin(a) * 0.145 * u, 0.01 * u, Math.cos(a) * 0.145 * u, 5); }
  // the helm: a brass bowl with an onion dome and a team plume ball, a visor slit
  const helm = new Profile([[0.08, 0.185], [0.2, 0.2], [0.3, 0.18], [0.38, 0.12], [0.44, 0.05], [0.5, 0.02], [0.54, 0]], hu);
  w.put(N, w.brass, turn(helm, 24, 3));
  w.put(N, w.ink, coat(helm, k(0.14 * hu), k(0.17 * hu), 0.004 * hu, 24, 1));
  w.ball(N, w.team, 0.05 * hu, 0, 0.56 * hu, 0, 10);
  // the lance, couched forward: enamel and ivory twisted, a brass trumpet guard at the grip
  const H = held(0, 0);
  const lance = new Profile([[-0.25, 0.03], [0.0, 0.035], [0.15, 0.06], [1.5, 0.018], [1.58, 0]], u);
  w.put(lr[1].ha, w.ivory, turn(lance, 12, 2), H);
  for (let j = 0; j < 9; j++) w.put(lr[1].ha, w.team, coat(lance, k((0.2 + j * 0.14) * u), k((0.26 + j * 0.14) * u), 0.004 * u, 12, 1), H);
  w.put(lr[1].ha, w.brass, turn(new Profile([[0.02, 0.04], [0.06, 0.07], [0.12, 0.13], [0.13, 0.12]], u), 18, 2), H);
  // the heater shield on the left forearm
  forearmShield(w, lr[0].el, lr[0].sx, 0.2 * u, w.team, w.brass, 0.12 * u);
  const sx = lr[0].sx;
  w.put(lr[0].el, w.ivory, tube([new Vector3(sx * 0.1 * u, -0.02 * u, -0.12 * u), new Vector3(sx * 0.1 * u, -0.14 * u, 0), new Vector3(sx * 0.1 * u, -0.02 * u, 0.12 * u)], k(0.025 * u), 6), at(0, 0, 0));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.1, bulk: 1.05 }, build };
export default design;
