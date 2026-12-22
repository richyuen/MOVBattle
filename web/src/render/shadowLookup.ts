// The sun's shadow is cut into four maps along the eye's view (main.ts), and Babylon's shaders find a pixel's place on the one it falls in by an index
// worked out as they run: vPositionFromLight0[index0]. Direct3D's compiler will not have a value handed over from the vertices picked that way
// (X4576), and what Chrome does then is try twice more, the last time with nothing optimised. So every lit surface was built three times over on
// Windows, and ran as the plainest of the three. The same place is picked here from the four by name, which the compiler takes at once.
import { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
import "@babylonjs/core/Shaders/ShadersInclude/lightFragment";

/** How many maps the shadow is cut into: the lookup is written out for exactly these */
export const CASCADES = 4;

const store = ShaderStore.IncludesShadersStore, asked = store["lightFragment"];
for (const what of ["vPositionFromLight{X}", "vDepthMetric{X}"]) {
  store["lightFragment"] = store["lightFragment"].split(`${what}[index{X}]`).join(`(index{X}==0?${what}[0]:index{X}==1?${what}[1]:index{X}==2?${what}[2]:${what}[3])`);
}
if (store["lightFragment"] === asked) console.warn("shadowLookup: Babylon's shadow lookup is not as it was; surfaces will be built three times over on Windows");
