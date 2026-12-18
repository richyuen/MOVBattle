import type { DesignContext, UnitDesign } from "../../kit";
import { Profile, turn, coat, plate, at, held, Workshop, k, roundRect } from "../shop";
import { footman } from "../footman";

// The oarsman on foot (kit audit S8: the oarsmen "disembark and attack enemy units with their oars"): one of the gravy boat's basin-helmeted peg
// dolls, in a team-and-ivory striped jersey, swinging his oak oar two-handed.

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const { b, u, top, lr, hu, N } = footman(ctx, w, { coat: w.ivory, trousers: w.walnut, boots: w.leather, face: "grin", moustache: true, hem: 0.04 });
  const T = top / u;
  const jersey = new Profile([[-0.11, 0.118], [-0.04, 0.123], [0.12, 0.131], [T - 0.06, 0.135], [T, 0.1]], u);
  for (let j = 0; j < 6; j++) w.put(b.torso, w.team, coat(jersey, k((-0.09 + j * 0.08) * u), k((-0.055 + j * 0.08) * u), 0.004 * u, 22, 1));
  // the basin helmet: a pewter pudding basin with a rolled rim
  const basin = new Profile([[0.16, 0.2], [0.18, 0.205], [0.22, 0.2], [0.32, 0.16], [0.36, 0.08], [0.37, 0]], hu);
  w.put(N, w.pewter, turn(basin, 24, 3));
  w.put(N, w.pewter, coat(basin, k(0.16 * hu), k(0.185 * hu), 0.012 * hu, 24, 1));
  // the oar: an oak loom, a flat blade, a walnut grip
  const H = held(0, 0);
  w.put(lr[1].ha, w.oak, turn(new Profile([[-0.3, 0.02], [0.85, 0.022]], u), 10, 2), H);
  w.put(lr[1].ha, w.walnut, turn(new Profile([[-0.34, 0.024], [-0.2, 0.026]], u), 10, 1), H);
  w.put(lr[1].ha, w.oak, plate(roundRect(0.11 * u, 0.42 * u, 0.04 * u, 4), 0.02 * u, 0.006 * u), at(0, 1.02 * u, 0).multiply(H));
  w.put(lr[1].ha, w.team, plate(roundRect(0.115 * u, 0.06 * u, 0.02 * u, 3), 0.024 * u, 0.006 * u), at(0, 1.18 * u, 0).multiply(H));
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.92, bulk: 1.0 }, build };
export default design;
