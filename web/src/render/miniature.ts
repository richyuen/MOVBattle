// The miniature look (render/polish.ts "miniature"): a pulled-back view of the set is blurred a little toward the top and bottom of the frame,
// as a close-up lens on a table-top model is, so the diorama reads as small. A tilt-shift by screen height, not a depth of field: one pass over
// the finished picture with no depth render, which a field of several thousand pieces could not afford. The middle band, where the fight is,
// stays sharp, and so does a close view: the blur fades out as the camera comes in.

import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Effect } from "@babylonjs/core/Materials/effect";
import { PostProcess } from "@babylonjs/core/PostProcesses/postProcess";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";

/** Sharp within .band of the frame's height either side of the middle, blurred up to .blur pixels of an 800-pixel-high frame at the top and bottom edge; nothing nearer than .near m, all of it from .far m */
export const MINIATURE = { band: 0.2, reach: 0.34, blur: 3.2, near: 26, far: 70 };

let on = true;
/** Off for a capture shot (main.ts syncPolish) */
export function setMiniatureOn(value: boolean): void { on = value; }

Effect.ShadersStore["miniatureFragmentShader"] = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 texel;
uniform float amount;
uniform vec2 band;
void main(void) {
  vec4 here = texture2D(textureSampler, vUV);
  float w = smoothstep(band.x, band.x + band.y, abs(vUV.y - 0.5)) * amount;
  if (w < 0.3) { gl_FragColor = here; return; }
  vec3 sum = here.rgb;
  for (int i = 0; i < 12; i++) {
    float f = float(i);
    float r = sqrt((f + 0.5) / 12.0) * w;
    float a = f * 2.39996;
    sum += texture2D(textureSampler, vUV + vec2(cos(a), sin(a)) * r * texel).rgb;
  }
  gl_FragColor = vec4(sum / 13.0, here.a);
}`;

/** Adds the pass after everything else the camera draws through. Call once, after the other pipelines are attached. */
export function addMiniature(camera: ArcRotateCamera): PostProcess {
  const engine = camera.getEngine();
  const pass = new PostProcess("miniature", "miniature", ["texel", "amount", "band"], null, 1, camera, Texture.BILINEAR_SAMPLINGMODE, engine);
  pass.onApplyObservable.add((effect) => {
    const k = Math.min(1, Math.max(0, (camera.radius - MINIATURE.near) / (MINIATURE.far - MINIATURE.near)));
    // a share of the frame's height, whatever size it is drawn at: a scaled-up display or a small window shows the same picture
    effect.setFloat("amount", on ? MINIATURE.blur * k * k * (3 - 2 * k) * (pass.height / 800) : 0);
    effect.setFloat2("texel", 1 / pass.width, 1 / pass.height);
    effect.setFloat2("band", MINIATURE.band, MINIATURE.reach);
  });
  return pass;
}
