// The picture's finish: what happens to a frame between the scene being lit and the bloom and grade (main.ts "Bloom post-processing").
// Everything here is drawn only and runs on the graphics card, off the depth and normals the prepass already writes, so nothing is drawn twice:
//   shade    ambient occlusion with one bounce of coloured light (a red coat reddens the turf beside it), in the light before the grade
//   mirror   screen-space reflections, on the surfaces that ask for them (render/water.ts and wood.ts write 1 - 0.95 x the share as the normal's alpha)
//   lens     a depth of field about the fight: the field stays sharp, the room behind and the table's near edge go soft
// Each has its switch in render/polish.ts. The scene is drawn with four samples a pixel into the prepass's own target; asking only the first
// post-process for them, as the game did, left every edge a staircase (the prepass hands that pass its own single-sample target).

import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import type { Scene } from "@babylonjs/core/scene";
import { Constants } from "@babylonjs/core/Engines/constants";
import { Effect } from "@babylonjs/core/Materials/effect";
import { PostProcess } from "@babylonjs/core/PostProcesses/postProcess";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";

const DEPTH = Constants.PREPASS_DEPTH_TEXTURE_TYPE, NORMAL = Constants.PREPASS_NORMAL_TEXTURE_TYPE;

const COMMON = `
precision highp float;
varying vec2 vUV;
uniform sampler2D depthSampler;
uniform vec4 eye;    // tan of half the lens across and up, the pixel's size across and up
const float FAR = 2000.0;
float depthAt(vec2 uv) { float z = textureLod(depthSampler, uv, 0.0).r; return z > 0.0 ? z : FAR; }
vec3 seenAt(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * eye.xy * z, z); }
`;

// Ground-truth style occlusion: how much of the sky over a point its surroundings hide, found by walking out along a few screen lines for the
// highest thing on either side. What stands there lends its colour as it hides the sky.
Effect.ShadersStore["finishShadeFragmentShader"] = `${COMMON}
uniform sampler2D textureSampler;
uniform sampler2D normalSampler;
uniform vec4 reach;  // reach in metres, most of the frame's height it may span, steps a side, how far off it fades out
const float PI = 3.14159265;
const int SLICES = 2;
void main(void) {
  float z = textureLod(depthSampler, vUV, 0.0).r;
  if (z <= 0.0 || z > reach.w) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec3 P = seenAt(vUV, z) * 0.998;
  vec3 N = textureLod(normalSampler, vUV, 0.0).xyz;
  float nl = length(N);
  if (nl < 0.3) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  N /= nl;
  vec3 V = normalize(-P);
  // a four by four pattern of turns and starts, smoothed away by the pass after
  ivec2 px = ivec2(gl_FragCoord.xy);
  float turn = float((((px.x + px.y) & 3) << 2) + (px.x & 3)) / 16.0, start = float((px.y - px.x) & 3) * 0.25 + 0.125;
  float span = min(reach.x / (z * eye.y * 2.0), reach.y); // the reach as a share of the frame's height
  float aspect = eye.x / eye.y;
  int steps = int(reach.z);
  float seen = 0.0;
  vec3 bounce = vec3(0.0);
  for (int s = 0; s < SLICES; s++) {
    float phi = (float(s) + turn) * PI / float(SLICES);
    vec2 w = vec2(cos(phi), sin(phi));
    vec3 D = vec3(w, 0.0);
    vec3 O = D - dot(D, V) * V;
    vec3 A = cross(D, V);
    vec3 NP = N - A * (dot(N, A) / max(dot(A, A), 1e-5));
    float np = max(length(NP), 1e-4);
    float cn = clamp(dot(NP, V) / np, 0.0, 1.0);
    float n = sign(dot(O, NP)) * acos(cn);
    vec2 h;
    for (int side = 0; side < 2; side++) {
      float dir = side == 0 ? -1.0 : 1.0;
      float low = cos(n + dir * PI * 0.5), high = low;
      for (int i = 0; i < steps; i++) {
        float t = (float(i) + start) / float(steps);
        t = t * t + 0.004;
        vec2 uv = vUV + dir * w * vec2(1.0 / aspect, 1.0) * t * span;
        if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
        float zs = depthAt(uv);
        vec3 d = seenAt(uv, zs) - P;
        float len = length(d);
        float near = clamp(1.0 - len / reach.x, 0.0, 1.0);
        float c = mix(low, dot(d / len, V), near);
        if (c > high) {
          // what has just risen over the horizon sends its own light in from there
          bounce += textureLod(textureSampler, uv, 0.0).rgb * (c - high) * max(0.0, dot(N, d / len)) * near;
          high = c;
        }
      }
      h[side] = n + clamp(dir * acos(clamp(high, -1.0, 1.0)) - n, -PI * 0.5, PI * 0.5);
    }
    seen += np * (cn + 2.0 * h.x * sin(n) - cos(2.0 * h.x - n) + cn + 2.0 * h.y * sin(n) - cos(2.0 * h.y - n)) * 0.25;
  }
  seen = clamp(seen / float(SLICES), 0.0, 1.0);
  bounce /= float(SLICES);
  float fade = smoothstep(reach.w * 0.6, reach.w, z);
  gl_FragColor = vec4(min(bounce, vec3(4.0)) * (1.0 - fade), mix(seen, 1.0, fade));
}`;

// The four by four pattern averaged out, only among neighbours at the same depth
Effect.ShadersStore["finishSmoothFragmentShader"] = `${COMMON}
uniform sampler2D textureSampler;
uniform vec2 texel;
void main(void) {
  float z = depthAt(vUV);
  vec4 sum = vec4(0.0);
  float all = 0.0;
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
    vec2 uv = vUV + (vec2(float(x), float(y)) + 0.5) * texel;
    float w = 1.0 / (1.0 + 60.0 * abs(depthAt(uv) - z) / (0.2 + 0.05 * z)) + 1e-4;
    sum += textureLod(textureSampler, uv, 0.0) * w;
    all += w;
  }
  gl_FragColor = sum / all;
}`;

/** The mirror's share a surface asks for. It is written below one: a see-through thing drawn over the frame adds its own one to what is there, and must
 *  not come out a mirror */
const GLOSS = `
float glossOf(float a) { return a > 0.02 ? clamp((1.0 - a) / 0.95, 0.0, 1.0) : 0.0; }
`;

// What the frame can see mirrored in the glossy surfaces, times how much of it shows, and that share. The march starts from a dithered place, so its
// near misses come out as a pattern of dots; the pass after averages them into a soft edge
Effect.ShadersStore["finishMirrorFragmentShader"] = `${COMMON}${GLOSS}
uniform sampler2D sceneSampler;
uniform sampler2D normalSampler;
uniform vec4 mirror;   // strength, reach in metres, steps
uniform mat4 lens;     // the projection
void main(void) {
  gl_FragColor = vec4(0.0);
  float z = textureLod(depthSampler, vUV, 0.0).r;
  vec4 nn = textureLod(normalSampler, vUV, 0.0);
  float gloss = glossOf(nn.a) * mirror.x;
  if (z <= 0.0 || gloss <= 0.01) return;
  vec3 N = normalize(nn.xyz), P = seenAt(vUV, z), V = normalize(P);
  vec3 R = reflect(V, N);
  float facing = clamp(1.0 + dot(V, N), 0.0, 1.0);
  float fres = mix(0.05 + 0.3 * gloss * gloss, 1.0, pow(facing, 4.0));
  // out along the reflection in even strides of the frame, not of the ground, starting from a jittered first one
  float far = min(mirror.y, R.z < 0.0 ? (z - 0.5) / -R.z : mirror.y);
  vec3 E = P + R * far;
  vec4 q0 = lens * vec4(P, 1.0), q1 = lens * vec4(E, 1.0);
  float k0 = 1.0 / q0.w, k1 = 1.0 / q1.w;
  vec2 s0 = q0.xy * k0 * 0.5 + 0.5, s1 = q1.xy * k1 * 0.5 + 0.5;
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float steps = mirror.z, was = 0.0, hit = -1.0;
  for (float i = 0.0; i < steps; i += 1.0) {
    float t = (i + 0.3 + jitter) / steps;
    t *= t;
    vec2 uv = mix(s0, s1, t);
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
    float rz = 1.0 / mix(k0, k1, t), sz = depthAt(uv);
    if (rz > sz + 0.02 && rz - sz < 0.6 + 0.04 * z + (rz - 1.0 / mix(k0, k1, was)) * 1.5) {
      float lo = was, hi = t;
      for (int j = 0; j < 5; j++) { float m = (lo + hi) * 0.5; if (1.0 / mix(k0, k1, m) > depthAt(mix(s0, s1, m)) + 0.02) hi = m; else lo = m; }
      hit = hi;
      break;
    }
    was = t;
  }
  if (hit > 0.0) {
    vec2 uv = mix(s0, s1, hit);
    vec2 edge = smoothstep(vec2(0.0), vec2(0.08), uv) * (1.0 - smoothstep(vec2(0.92), vec2(1.0), uv));
    float off = distance(seenAt(uv, depthAt(uv)), P);
    // a rougher finish smears with the distance to what it mirrors
    vec2 smear = eye.zw * clamp(off * 0.9, 0.0, 6.0);
    vec3 back = textureLod(sceneSampler, uv, 0.0).rgb * 0.4
      + (textureLod(sceneSampler, uv + smear * vec2(0.9, 0.4), 0.0).rgb + textureLod(sceneSampler, uv + smear * vec2(-0.9, -0.4), 0.0).rgb
      + textureLod(sceneSampler, uv + smear * vec2(0.4, -0.9), 0.0).rgb + textureLod(sceneSampler, uv + smear * vec2(-0.4, 0.9), 0.0).rgb) * 0.15;
    float k = gloss * fres * edge.x * edge.y * (1.0 - smoothstep(0.7, 1.0, hit));
    gl_FragColor = vec4(min(back, vec3(6.0)) * k, k);
  }
}`;

// The shade laid on the light, fire's light on what stands round it, and the mirror
Effect.ShadersStore["finishComposeFragmentShader"] = `${COMMON}${GLOSS}
uniform sampler2D textureSampler;  // the mirror, half size
uniform sampler2D shadeSampler;    // the smoothed shade, half size
uniform sampler2D sceneSampler;
uniform sampler2D normalSampler;
uniform vec4 shade;    // strength, the bounce's strength, half a shade pixel across and up
uniform vec3 mirrored; // whether there is one, and half a pixel of it across and up
uniform vec4 flashAt[8]; // a burst of fire's place, as the eye sees it, and its reach
uniform vec4 flashOf[8]; // its colour
uniform float flashes;
void main(void) {
  vec4 lit = textureLod(sceneSampler, vUV, 0.0);
  float z = textureLod(depthSampler, vUV, 0.0).r;
  vec3 col = lit.rgb;
  if (z > 0.0) {
    if (shade.x > 0.0) {
      // the four half-size neighbours, those at this pixel's depth first: a bright halo of far shade would ring every man otherwise
      vec4 sum = vec4(0.0);
      float all = 0.0;
      for (int i = 0; i < 4; i++) {
        vec2 uv = vUV + vec2(i == 0 || i == 2 ? -shade.z : shade.z, i < 2 ? -shade.w : shade.w);
        float w = 1.0 / (0.02 + abs(depthAt(uv) - z));
        sum += textureLod(shadeSampler, uv, 0.0) * w;
        all += w;
      }
      sum /= all;
      float ao = mix(1.0, sum.a, shade.x);
      // light bounced about inside a crevice takes the paint's colour, so a shaded red goes deep red and not black
      float top = max(col.r, max(col.g, col.b)) + 1e-4;
      vec3 paint = clamp(col / top, 0.0, 1.0) * 0.72;
      vec3 a = 2.0404 * paint - 0.3324, b = -4.7951 * paint + 0.6417, c = 2.7552 * paint + 0.6903;
      vec3 multi = max(vec3(ao), ((ao * a + b) * ao + c) * ao);
      col = col * multi + sum.rgb * paint * shade.y;
    }
    vec4 nn = textureLod(normalSampler, vUV, 0.0);
    if (flashes > 0.5) {
      // fire lights what stands round it, by its paint as near as the frame shows it
      vec3 N = normalize(nn.xyz + 1e-5), P = seenAt(vUV, z), paint = lit.rgb / (max(lit.r, max(lit.g, lit.b)) + 0.05);
      paint *= 0.35 + 0.65 * smoothstep(0.0, 0.5, max(lit.r, max(lit.g, lit.b)));
      for (int i = 0; i < 8; i++) {
        if (float(i) >= flashes) break;
        vec3 L = flashAt[i].xyz - P;
        float d = length(L) + 1e-3, k = clamp(1.0 - d / flashAt[i].w, 0.0, 1.0);
        col += paint * flashOf[i].rgb * k * k * (0.14 + 0.86 * clamp(dot(N, L / d), 0.0, 1.0));
      }
    }
    // the mirror, its dots averaged among the neighbours on the same surface
    float gloss = glossOf(nn.a);
    if (mirrored.x > 0.0 && gloss > 0.01) {
      vec4 sum = vec4(0.0);
      float all = 0.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 uv = vUV + vec2(float(x), float(y)) * 2.0 * mirrored.yz;
        vec4 n = textureLod(normalSampler, uv, 0.0);
        float w = max(0.0, dot(n.xyz, nn.xyz) - 0.8) * step(abs(glossOf(n.a) - gloss), 0.06) + 1e-4;
        sum += textureLod(textureSampler, uv, 0.0) * w;
        all += w;
      }
      sum /= all;
      col = col * (1.0 - sum.a) + sum.rgb;
    }
  }
  gl_FragColor = vec4(col, lit.a);
}`;

const COC = `
uniform vec4 lensAt;   // the distance in focus, sharp this far either side, the blur's strength, its most (pixels of the half-size frame)
float circle(float z) { float d = z - lensAt.x; return sign(d) * min(lensAt.w, max(0.0, abs(d) - lensAt.y) / z * lensAt.z); }
`;

// Half size, with how far each pixel is out of focus beside its colour
Effect.ShadersStore["finishFocusFragmentShader"] = `${COMMON}${COC}
uniform sampler2D textureSampler;
void main(void) {
  vec4 sum = vec4(0.0);
  float all = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 uv = vUV + vec2(i == 0 || i == 2 ? -0.5 : 0.5, i < 2 ? -0.5 : 0.5) * eye.zw;
    vec3 c = textureLod(textureSampler, uv, 0.0).rgb;
    // one fierce pixel does not become a flickering disc
    float w = 1.0 / (1.0 + max(c.r, max(c.g, c.b)));
    sum += vec4(c, circle(depthAt(uv))) * w;
    all += w;
  }
  gl_FragColor = sum / all;
}`;

// Every pixel gathers the discs that reach it. A sharp man's outline takes nothing from the blur behind him; something near and out of focus
// spreads over what is behind it.
Effect.ShadersStore["finishBokehFragmentShader"] = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec3 disc;   // texel across and up, the widest disc
void main(void) {
  vec4 here = textureLod(textureSampler, vUV, 0.0);
  if (disc.z < 0.25) { gl_FragColor = vec4(here.rgb, 0.0); return; }
  float mine = abs(here.a);
  vec3 sum = here.rgb;
  float all = 1.0, front = 0.0;
  const float TAPS = 40.0;
  for (float i = 0.0; i < TAPS; i += 1.0) {
    float r = sqrt((i + 0.6) / TAPS) * disc.z, a = i * 2.39996323;
    vec4 s = textureLod(textureSampler, vUV + vec2(cos(a), sin(a)) * r * disc.xy, 0.0);
    float size = s.a > here.a ? min(abs(s.a), mine) : abs(s.a);
    float w = smoothstep(r - 1.0, r + 0.5, size);
    sum += s.rgb * w;
    all += w;
    front += s.a < 0.0 ? w : 0.0;
  }
  gl_FragColor = vec4(sum / all, clamp(front / TAPS * 3.0, 0.0, 1.0));
}`;

Effect.ShadersStore["finishLensFragmentShader"] = `${COMMON}${COC}
uniform sampler2D textureSampler;  // the blur, half size
uniform sampler2D sharpSampler;
void main(void) {
  vec4 sharp = textureLod(sharpSampler, vUV, 0.0);
  if (lensAt.z <= 0.0) { gl_FragColor = sharp; return; }
  vec4 soft = textureLod(textureSampler, vUV, 0.0);
  float k = max(smoothstep(0.35, 1.3, abs(circle(depthAt(vUV)))), soft.a);
  gl_FragColor = vec4(mix(sharp.rgb, soft.rgb, k), sharp.a);
}`;

/** What the finish is set to; a map's room or a script may change them at any time */
export interface FinishLook {
  /** occlusion's strength, how far it looks (m), and the share of the light its neighbours lend */
  shade: number; reach: number; bounce: number;
  mirror: number;
  /** the lens: how strongly out-of-focus things blur, in pixels of an 1080-pixel frame at the far wall, and the most it may */
  blur: number; blurMost: number;
}

export const FINISH_LOOK: FinishLook = { shade: 1, reach: 2.2, bounce: 0.55, mirror: 1, blur: 9, blurMost: 11 };

export interface FinishOptions { shade: boolean; mirror: boolean; lens: boolean; samples: number }

/** The passes, attached to the camera in order. Make it before the pipeline that blooms and grades, so that works on what this leaves. */
export class Finish {
  readonly look: FinishLook = { ...FINISH_LOOK };
  /** Off for a capture shot, where the whole of the set is the subject (main.ts syncPolish) */
  lensOn = true;
  /** What the lens focuses on, metres from the eye, and how deep the sharp part is either side; null takes the camera's own target */
  focus: { at: number; depth: number } | null = null;
  /** The world clock (main.ts syncPolish), for the flashes */
  now = 0;
  private readonly flashes: { x: number; y: number; z: number; r: number; g: number; b: number; reach: number; seconds: number; at: number }[] = [];
  private readonly passes: PostProcess[] = [];
  private _on = true;

  /** Whether there is a finish at all: the engine must draw depth and normals beside the picture */
  get able(): boolean { return this.passes.length > 0; }

  /** For a card that cannot draw all of it (render/pace.ts): the samples a pixel its edges are smoothed by, and whether the passes run at all.
   *  Taken off, the depth and normals are not drawn either. */
  ease(samples: number, on: boolean): void {
    if (!this.able) return;
    const prepass = this.scene.prePassRenderer;
    if (prepass && prepass.samples !== samples) prepass.samples = samples;
    if (on === this._on) return;
    this._on = on;
    // (each goes back into the place it left, ahead of the bloom and the grade)
    if (on) this.passes.forEach((p, i) => this.camera.attachPostProcess(p, i));
    else for (const p of this.passes) this.camera.detachPostProcess(p);
  }

  /** Light thrown for a moment on what stands round a place (a blast, a burst of flame): laid on the finished frame, so no material pays for it */
  flash(x: number, y: number, z: number, r: number, g: number, b: number, reach: number, seconds: number, at: number): void {
    for (let i = this.flashes.length - 1; i >= 0; i--) if (this.now >= this.flashes[i].at + this.flashes[i].seconds) this.flashes.splice(i, 1);
    if (this.flashes.length >= 8) this.flashes.shift();
    this.flashes.push({ x, y, z, r, g, b, reach, seconds, at });
  }

  constructor(private readonly scene: Scene, private readonly camera: ArcRotateCamera, private readonly options: FinishOptions) {
    const engine = scene.getEngine();
    const half = Constants.TEXTURETYPE_HALF_FLOAT;
    const prepass = scene.enablePrePassRenderer();
    if (!prepass) return;
    prepass.samples = options.samples;
    const pass = (name: string, uniforms: string[], samplers: string[], ratio: number, onApply: (effect: Effect, pp: PostProcess) => void): PostProcess => {
      const pp = new PostProcess(name, name, uniforms, samplers, ratio, camera, Texture.BILINEAR_SAMPLINGMODE, engine, false, null, half);
      pp.autoClear = false;
      pp.onApplyObservable.add((effect) => onApply(effect, pp));
      this.passes.push(pp);
      return pp;
    };
    const target = (kind: number) => prepass.getRenderTarget().textures[prepass.getIndex(kind)];
    const eye = (effect: Effect) => {
      const up = Math.tan(camera.fov / 2), across = up * engine.getAspectRatio(camera, true);
      effect.setFloat4("eye", across, up, 1 / engine.getRenderWidth(), 1 / engine.getRenderHeight());
      effect.setTexture("depthSampler", target(DEPTH));
    };
    const shade = pass("finishShade", ["eye", "reach"], ["depthSampler", "normalSampler"], 1, (effect) => {
      eye(effect);
      effect.setTexture("normalSampler", target(NORMAL));
      effect.setFloat4("reach", this.look.reach, 0.16, 5, options.shade ? 260 : 0);
    });
    // asks the prepass for the depth and the normals
    (shade as unknown as { _prePassEffectConfiguration: object })._prePassEffectConfiguration = { name: "finish", enabled: false, needsImageProcessing: true, texturesRequired: [NORMAL, DEPTH] };
    pass("finishSmooth", ["eye", "texel"], ["depthSampler"], 0.5, (effect, pp) => {
      eye(effect);
      effect.setFloat2("texel", 1 / pp.width, 1 / pp.height);
    });
    const mirror = pass("finishMirror", ["eye", "mirror", "lens"], ["depthSampler", "sceneSampler", "normalSampler"], 0.5, (effect) => {
      eye(effect);
      effect.setTextureFromPostProcess("sceneSampler", shade);
      effect.setTexture("normalSampler", target(NORMAL));
      effect.setFloat4("mirror", options.mirror ? this.look.mirror : 0, 60, 36, 0);
      effect.setMatrix("lens", camera.getProjectionMatrix());
    });
    const at = new Vector3(), places = new Float32Array(32), colours = new Float32Array(32);
    pass("finishCompose", ["eye", "shade", "mirrored", "flashAt", "flashOf", "flashes"], ["depthSampler", "shadeSampler", "sceneSampler", "normalSampler"], 0.5, (effect, pp) => {
      eye(effect);
      effect.setTextureFromPostProcess("shadeSampler", mirror); // what that pass was handed
      effect.setTextureFromPostProcess("sceneSampler", shade);
      effect.setTexture("normalSampler", target(NORMAL));
      effect.setFloat4("shade", options.shade ? this.look.shade : 0, this.look.bounce, 0.5 / mirror.width, 0.5 / mirror.height);
      effect.setFloat3("mirrored", options.mirror ? this.look.mirror : 0, 0.5 / pp.width, 0.5 / pp.height);
      let n = 0;
      for (const f of this.flashes) {
        const u = (this.now - f.at) / f.seconds;
        if (u < 0 || u >= 1) continue;
        Vector3.TransformCoordinatesFromFloatsToRef(f.x, f.y, f.z, camera.getViewMatrix(), at);
        const k = (1 - u) * (1 - u);
        places.set([at.x, at.y, at.z, f.reach], n * 4);
        colours.set([f.r * k, f.g * k, f.b * k, 1], n * 4);
        if (++n === 8) break;
      }
      effect.setFloat("flashes", n);
      effect.setArray4("flashAt", places as unknown as number[]);
      effect.setArray4("flashOf", colours as unknown as number[]);
    });
    if (!options.lens) return;
    const lensAt = (effect: Effect) => {
      const { at, depth, blur, most } = this.lensNow();
      const px = engine.getRenderHeight() / 1080 / 2; // of the half-size frame
      effect.setFloat4("lensAt", at, depth, blur * px, most * px);
    };
    const sharp = pass("finishFocus", ["eye", "lensAt"], ["depthSampler"], 1, (effect) => { eye(effect); lensAt(effect); });
    pass("finishBokeh", ["disc"], [], 0.5, (effect, pp) => {
      const { blur, most } = this.lensNow();
      const px = engine.getRenderHeight() / 1080 / 2;
      effect.setFloat3("disc", 1 / pp.width, 1 / pp.height, Math.min(blur, most) * px);
    });
    pass("finishLens", ["eye", "lensAt"], ["depthSampler", "sharpSampler"], 0.5, (effect) => {
      eye(effect); lensAt(effect);
      effect.setTextureFromPostProcess("sharpSampler", sharp);
    });
  }

  /** Focused on what the camera looks at, deep enough to hold a whole fight, and blurring more as the eye draws back and the set turns into a model on a table */
  private lensNow(): { at: number; depth: number; blur: number; most: number } {
    const r = this.camera.radius;
    const at = this.focus?.at ?? r, depth = this.focus?.depth ?? 6 + r * 0.22;
    return { at, depth, blur: this.lensOn ? this.look.blur : 0, most: this.look.blurMost };
  }

  dispose(): void {
    for (const p of this.passes) p.dispose(this.camera);
  }
}
