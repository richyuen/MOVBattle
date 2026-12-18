import type { DesignContext, UnitDesign } from "../../kit";
import { Profile, turn, coat, at, Workshop, k } from "../shop";
import { footman, peakedCap } from "../footman";

// The dragon's stoker (kit audit S8: the carriers "drop the dragon and begin punching and kicking once the Dragon itself is dead"): our Dragon
// is a walking stove, so the men who come out of it when it falls are its stokers. Soot-faced, in walnut bib overalls over a team shirt, a flat
// team cap, a red rag knotted at the neck, sleeves rolled to the elbow and brass rings on big bare fists.

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const { b, u, top, lr, hu, N } = footman(ctx, w, { coat: w.team, trousers: w.walnut, boots: w.leather, face: "sooty", hem: 0.04 });
  const T = top / u;
  // the overalls' bib and straps
  const bib = new Profile([[-0.11, 0.12], [0.1, 0.13], [T - 0.1, 0.13]], u);
  w.put(b.torso, w.walnut, coat(bib, k(-0.1 * u), k((T - 0.12) * u), 0.014 * u, 24, 3));
  for (const s of lr) w.ball(b.torso, w.brass, 0.016 * u, s.sx * 0.06 * u, (T - 0.14) * u, 0.13 * u, 6);
  // a rag knotted at the neck
  w.put(b.torso, w.rouge, turn(new Profile([[T - 0.02, 0.06], [T + 0.01, 0.075], [T + 0.04, 0.05]], u), 14, 2));
  peakedCap(w, N, hu, w.team, w.walnut);
  // rolled sleeves: bare maple forearms, brass knuckle rings
  for (const s of lr) {
    w.put(s.el, w.maple, turn(new Profile([[-0.24, 0.032], [-0.02, 0.036]], u), 12, 2));
    w.put(s.el, w.team, turn(new Profile([[-0.03, 0.04], [0.01, 0.045]], u), 12, 1));
    w.put(s.ha, w.brass, coat(new Profile([[-0.02, 0.055], [0.02, 0.055]], u), k(-0.015 * u), k(0.015 * u), 0.006 * u, 12, 1), at(0, 0, 0.02 * u, Math.PI / 2));
  }
  w.finish();
}

const design: UnitDesign = { proportions: { scale: 0.95, bulk: 1.05 }, build };
export default design;
