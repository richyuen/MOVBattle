// The carved relief (relief/veneer.ts), the game's own look: battlefields in the manner of the campaign's map. One file per map in relief/maps/<map key>.ts,
// picked up by name: its set, and the ground it stands on where that is not the layout's own (relief/land/<map key>.ts). A map without one keeps its Turned
// wood set. What some levels stand on a map besides (a cave, a hill, a stair of their own) is in relief/levels/<map key>.ts, by the level's id.
import type { HeightField } from "../../terrain";
import type { LevelDesign, MapDesign, MapStyle } from "../kit";
import wood from "./wood";

const files = import.meta.glob<{ default: MapDesign; ground?: HeightField }>("../relief/maps/*.ts", { eager: true });
const levels = import.meta.glob<{ default: Record<string, LevelDesign> }>("../relief/levels/*.ts", { eager: true });
const style: MapStyle = { name: "relief", maps: { ...wood.maps }, levels: Object.assign({}, ...Object.values(levels).map((of) => of.default)), grounds: {} };
for (const [path, set] of Object.entries(files)) {
  const key = path.replace(/^.*\/(.*)\.ts$/, "$1");
  style.maps[key] = set.default;
  if (set.ground) style.grounds![key] = set.ground;
}
export default style;
