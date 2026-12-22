// The carved relief (relief/veneer.ts), a trial: battlefields in the manner of the campaign's map. `?mapart=relief` shows it on the maps drawn so far;
// every other map keeps its Turned wood set.
import type { MapStyle } from "../kit";
import wood from "./wood";
import tribalHills from "../relief/tribal_hills";
import { tribalGround } from "../relief/tribal_land";
import farmerSnow from "../relief/farmer_snow";
import { snowGround } from "../relief/farmer_snow_land";
import medieval2 from "../relief/medieval_2";
import { castleGround } from "../relief/medieval_2_land";
import wildWest from "../relief/wild_west";
import { westGround } from "../relief/wild_west_land";

const style: MapStyle = {
  name: "relief",
  maps: { ...wood.maps, tribal_hills: tribalHills, wild_west: wildWest, farmer_snow: farmerSnow, medieval_2: medieval2 },
  grounds: { tribal_hills: tribalGround, wild_west: westGround, farmer_snow: snowGround, medieval_2: castleGround },
};
export default style;
