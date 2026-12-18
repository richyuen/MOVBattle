import type { DesignContext, UnitDesign } from "../../kit";
import { Profile, turn, coat, plate, at, held, Workshop, k } from "../shop";
import { footman, forearmShield, peakedCap } from "../footman";

// The cock-horse jockey on foot (kit audit S8: "will dismount and fight on foot"): the little jockey in hooped team silks and a peaked team
// cap, his long spear with its brass leaf blade and team pennon in his right hand, a crude oak-plank round shield on his left arm.

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const { b, u, top, lr, hu, N } = footman(ctx, w, { coat: w.ivory, trousers: w.ivory, boots: w.leather, face: "grin", hem: 0.06 });
  const T = top / u;
  // the hoops of his silks
  const silk = new Profile([[-0.11, 0.118], [-0.04, 0.123], [0.12, 0.131], [T - 0.06, 0.135], [T, 0.1]], u);
  for (let j = 0; j < 5; j++) w.put(b.torso, w.team, coat(silk, k((-0.08 + j * 0.1) * u), k((-0.03 + j * 0.1) * u), 0.004 * u, 22, 1));
  peakedCap(w, N, hu, w.team, w.team);
  // the spear: oak shaft, brass leaf blade, a team pennon under it
  const H = held(0, 0);
  const shaft = new Profile([[-0.35, 0.018], [1.05, 0.016]], u);
  w.put(lr[1].ha, w.oak, turn(shaft, 10, 2), H);
  w.put(lr[1].ha, w.brass, turn(new Profile([[1.03, 0.02], [1.08, 0.045], [1.2, 0.03], [1.3, 0]], u), 10, 2), H);
  w.put(lr[1].ha, w.team, plate([[0, 0], [0, -0.12 * u], [-0.2 * u, -0.05 * u]], 0.008 * u, 0.003 * u), at(0, 0.98 * u, 0, 0, Math.PI / 2).multiply(H));
  // a crude round shield of oak planks on the left arm
  forearmShield(w, lr[0].el, lr[0].sx, 0.17 * u, w.oak, w.walnut, 0.12 * u);
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.92, bulk: 0.85 }, build };
export default design;
