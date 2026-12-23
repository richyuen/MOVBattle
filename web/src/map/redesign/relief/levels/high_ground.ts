// What High Ground's levels change about the map. Where their men are lifted to, campaign/stagePresentation.ts says.
import type { LevelDesign } from "../../kit";
import { DOORS } from "../maps/high_ground";

/** Catapult Castle: an engine stands in the gateway and two behind it, so the doors are off */
const castle: LevelDesign = ({ scene }) => {
  const doors = scene.meshes.filter((mesh) => mesh.name.includes(`_${DOORS}_`) && mesh.isEnabled());
  for (const mesh of doors) mesh.setEnabled(false);
  return () => { for (const mesh of doors) if (!mesh.isDisposed()) mesh.setEnabled(true); };
};

const levels: Record<string, LevelDesign> = { "simulation.catapult_castle": castle };
export default levels;
