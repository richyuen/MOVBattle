import type { DesignContext, UnitDesign } from "../../kit";
import { Profile, turn, coat, plate, at, held, Workshop, k, roundRect } from "../shop";
import { footman, forearmShield } from "../footman";

// The engine driver on foot (kit audit S8: the chariot's driver fights on when it breaks): the horse express's driver jumped down from the
// tender. A striped team-and-ivory engineer's cap with brass goggles on its brow, a walnut work coat, a great moustache out to his ears, his
// coal shovel swung in his right hand and one of the tender's enamel buffers strapped to his left arm for a shield.

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const { u, lr, hu, N } = footman(ctx, w, { coat: w.walnut, trousers: w.walnut, boots: w.leather, face: "grin", moustache: true, hem: 0.18 });
  // the engineer's cap: a soft striped crown and a short peak, goggles on the brow
  const crown = new Profile([[0.2, 0.185], [0.24, 0.2], [0.3, 0.19], [0.35, 0.12], [0.37, 0]], hu);
  w.put(N, w.ivory, turn(crown, 22, 3));
  for (let j = 0; j < 4; j++) w.put(N, w.team, coat(crown, k((0.21 + j * 0.04) * hu), k((0.23 + j * 0.04) * hu), 0.003 * hu, 22, 1));
  w.put(N, w.walnut, turn(new Profile([[0, 0.11], [0.012, 0.11]], hu), 16, 1), at(0, 0.21 * hu, 0.13 * hu, 0.2));
  for (const x of [-1, 1]) w.put(N, w.brass, turn(new Profile([[0, 0.045], [0.02, 0.05], [0.04, 0.04], [0.045, 0]], hu), 12, 1), at(x * 0.06 * hu, 0.24 * hu, 0.17 * hu, Math.PI / 2 - 0.3));
  // the coal shovel: an oak shaft with a D grip, a pewter blade
  const H = held(0, 0);
  w.put(lr[1].ha, w.oak, turn(new Profile([[-0.2, 0.018], [0.7, 0.018]], u), 10, 2), H);
  w.put(lr[1].ha, w.walnut, turn(new Profile([[-0.26, 0.03], [-0.2, 0.03]], u), 10, 1), H);
  w.put(lr[1].ha, w.pewter, plate(roundRect(0.2 * u, 0.24 * u, 0.04 * u, 4), 0.014 * u, 0.005 * u), at(0, 0.82 * u, 0).multiply(H));
  // the enamel buffer strapped to his arm
  forearmShield(w, lr[0].el, lr[0].sx, 0.16 * u, w.team, w.brass, 0.12 * u);
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 1.0, bulk: 1.0 }, build };
export default design;
