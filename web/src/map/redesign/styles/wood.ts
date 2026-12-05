// Turned wood maps: every map a toy diorama on the workbench (wood/set.ts). One file per map in wood/maps/<map key>.ts, picked up by name.
import type { MapDesign, MapStyle } from "../kit";

const files = import.meta.glob<{ default: MapDesign }>("../wood/maps/*.ts", { eager: true });
const maps: Record<string, MapDesign> = {};
for (const [path, mod] of Object.entries(files)) maps[path.replace(/^.*\/(.*)\.ts$/, "$1")] = mod.default;

const style: MapStyle = { name: "wood", maps };
export default style;
