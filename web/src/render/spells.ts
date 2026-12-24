// Spells as the set's maker would build them (render/polish.ts "spells"): a dome or a shell is blown glass, clear in the middle, its rim alight, the
// workshop's windows in it and slow folds of light going through it; a beam has a hot heart and no edge; a circle on the ground is light lying there
// in turning bands; ice has cloud and cracks inside it, and lies on the ground as rime. They were flat see-through paint, and a dome over a fight washed
// out half the picture.
//
// The battle makes its pieces as it always did (combat/visualEffects.ts and others: a named mesh, a flat colour, a see-through-ness it fades), here or
// in the worker, whose pieces come to the page under the same names. Before each drawn frame a new piece with a name in DRESS is given one of the four
// shaders below in place of its own paint; the paint is kept, and its colour and how far it has faded are read from it at every draw. Nothing is set
// on the paint, and nothing in the battle reads a piece's paint back. Each shader is one small program for all its pieces, built with the page, so a
// first cast does not stop the picture. They write the colour alone: what stands behind them keeps its own depth, for the shade and the lens.

import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { SubMesh } from "@babylonjs/core/Meshes/subMesh";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Geometry } from "@babylonjs/core/Meshes/geometry";
import { CreateSphereVertexData } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Effect } from "@babylonjs/core/Materials/effect";
import type { Material } from "@babylonjs/core/Materials/material";
import { Constants } from "@babylonjs/core/Engines/constants";
import type { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { withOwnRandom, seededRandom } from "../physics/random";
import { ambientClock } from "./ambient";
import { polishOn } from "./polish";
import { noiseBlock } from "./surfaces";

type Look = "glass" | "light" | "pool" | "ice";
interface Dress {
  look: Look;
  /** Which way its faces lie, for the shading: as built; as the ball or dome it stands for; as a rod along its own y; as a block, its edges lit; as a
   * ring lying flat, brightest down the middle of its band however low the eye is; as a hand's trail (VisualEffects.spawnWristRibbons), bright at the
   * hand and gone at its end; as a round bar along its own z, whatever it is built of; as a blade's sweep, bright at its outer edge and gone at its tips;
   * a pool as rime: frost grown out over the ground in feathers, lying `swell` over it, on the grass and not under it */
  as?: "built" | "ball" | "rod" | "block" | "flat" | "trail" | "bar" | "sweep" | "rime";
  /** Only for a piece hung on this: another has the same name */
  on?: string;
  /** Given a smooth ball or dome in place of its few flat faces */
  round?: "ball" | "dome";
  /** Swollen by this much of its own measure, for a soft edge to lie in */
  swell?: number;
  /** The see-through-ness its paint has at its strongest */
  full?: number;
  /** How bright; how much of it blooms */
  gain?: number;
  glow?: number;
  /** Glass: light where it meets the ground, and folds of light in it. Light: how hot its heart is, and how fast it runs along. Pool: turns a second */
  foot?: number;
  veil?: number;
  run?: number;
  /** Light: how narrow its heart is (8 unless told). Glass: how dark its middle is */
  keen?: number;
  dark?: number;
  /** A rod's or a bar's two ends, the share of its length over which each fades */
  ends?: [number, number];
}

const dome = (more: Partial<Dress>): Dress => ({ look: "glass", as: "ball", round: "dome", foot: 1, veil: 1, ...more });
const shell = (more: Partial<Dress>): Dress => ({ look: "glass", as: "ball", round: "ball", veil: 1, ...more });
const block = (more: Partial<Dress>): Dress => ({ look: "glass", as: "block", veil: 0.6, ...more });
const orb = (more: Partial<Dress>): Dress => ({ look: "light", as: "ball", round: "ball", veil: 1, ...more });
const beam = (more: Partial<Dress>): Dress => ({ look: "light", as: "rod", veil: 1, run: 2.5, ends: [0.02, 0.02], ...more });
const bar = (more: Partial<Dress>): Dress => ({ look: "light", as: "bar", veil: 1, run: 1, ends: [0.02, 0.02], ...more });
const hoop = (more: Partial<Dress>): Dress => ({ look: "light", as: "flat", veil: 0.7, run: 0.6, ...more });

const DRESS: Record<string, Dress> = {
  spellDomeShell: dome({ full: 0.5 }),
  implosionShell: dome({ full: 0.5, veil: 1.8 }),
  implosionCore: shell({ dark: 1, veil: 2.4, gain: 1.7, glow: 0.12 }),
  reaperBurstDome: dome({ full: 0.7, veil: 1.8 }),
  timeSuspendShell: shell({ full: 0.28, gain: 0.9 }),
  solarOrbShell: shell({ full: 0.45, veil: 1.6, gain: 1.5, glow: 0.12 }),
  punchBurstShell: shell({ full: 0.45, veil: 1.6, gain: 1.4, glow: 0.12 }),
  mushroomSpellAura: shell({ full: 0.32, veil: 1.6, gain: 1.3 }),
  necroSkullFlame: shell({ full: 0.4, veil: 2.2, gain: 1.4 }),

  solarOrb: orb({ swell: 0.12, gain: 1.6, glow: 0.5 }),
  punchBurstCore: orb({ swell: 0.14, gain: 1.5, glow: 0.5 }),
  fireworkBurstCore: orb({ swell: 0.2, gain: 1.4, glow: 0.4 }),
  flash: orb({ swell: 0.08, full: 0.24, gain: 1.7, glow: 0.4 }),
  iceBurstFlash: orb({ swell: 0.14, gain: 1.4, glow: 0.4 }),
  fireball: orb({ swell: 0.1, gain: 2, glow: 0.7 }),
  fireball_shell: orb({ swell: 0.16, veil: 0.2, gain: 1.1, glow: 0.3 }),
  wizardSpell: orb({ swell: 0.1, gain: 2, glow: 0.7 }),
  wizardSpell_shell: orb({ swell: 0.16, veil: 0.2, gain: 1.1, glow: 0.3 }),

  divineRayShaft: beam({ swell: 0.55, gain: 0.6, glow: 0.05, veil: 1.3, keen: 60, run: -3, ends: [0.01, 0.65] }),
  solarRayCore: beam({ swell: 0.1, gain: 2.2, glow: 0.6, run: 9 }),
  solarRayHalo: beam({ swell: 0.3, full: 0.45, veil: 0.2, gain: 1.2, glow: 0.2, run: 9 }),
  healBeamCore: beam({ swell: 0.06, gain: 1.8, glow: 0.4, run: 3 }),
  healBeamHalo: beam({ swell: 0.18, full: 0.35, veil: 0.2, gain: 1, glow: 0.1, run: 3 }),
  fireball_tail: beam({ swell: 0.12, full: 0.45, veil: 0.4, gain: 1.4, glow: 0.2, run: -4, ends: [0.7, 0.15] }),
  wizardSpell_tail: beam({ swell: 0.12, full: 0.45, veil: 0.4, gain: 1.4, glow: 0.2, run: -4, ends: [0.7, 0.15] }),
  mushroomSpellTail: beam({ swell: 0.1, full: 0.32, veil: 0.4, gain: 1.3, run: -4, ends: [0.7, 0.15] }),
  necroSkullTail: beam({ swell: 0.1, full: 0.4, veil: 0.6, gain: 1.4, run: -4, ends: [0.7, 0.15] }),
  arbiterMissileTail: beam({ swell: 0.1, veil: 0.8, gain: 1.6, glow: 0.3, run: -4, ends: [0.7, 0.15] }),
  kneelAuraRay: beam({ swell: 0.07, veil: 0.8, gain: 1.2, glow: 0.2, run: 1.5, ends: [0.05, 0.6] }),
  rifleTracer: bar({ swell: 0.03, gain: 1.7, glow: 0.35, veil: 1.3 }),
  gatlingTracer: bar({ swell: 0.02, gain: 1.7, glow: 0.35, veil: 1.3, ends: [0.7, 0.1] }),
  shoutStreak: bar({ on: "shoutWave", swell: 0.03, gain: 0.8, veil: 0.5, ends: [0.6, 0.2] }),
  fanGustStreak: bar({ swell: 0.03, gain: 0.8, veil: 0.5, ends: [0.45, 0.35] }),
  slashArcBlade: { look: "light", as: "sweep", veil: 1.2, keen: 5, gain: 1.5, glow: 0.25, run: 0.5 },
  superWristRibbon: { look: "light", as: "trail", swell: 0.05, veil: 1, gain: 1.7, glow: 0.3, run: 1.5 },
  punchBurstRay: beam({ swell: 0.05, veil: 1, gain: 1.6, glow: 0.3, run: 3, ends: [0.05, 0.5] }),

  divineRayFoot: hoop({ swell: 0.05, gain: 1.3, glow: 0.25 }),
  reaperBurstRing: hoop({ swell: 0.06, gain: 1.2, glow: 0.2 }),
  monarchDemonRing: hoop({ as: "built", swell: 0.03, gain: 1.2, glow: 0.25 }),
  whipBlastFront: hoop({ as: "built", swell: 0.05, gain: 1.4, glow: 0.3 }),
  shoutRing: hoop({ on: "shoutWave", as: "built", swell: 0.012, gain: 0.8, veil: 0.5, run: 1.5 }),
  fanGustSwirl: hoop({ as: "built", swell: 0.02, gain: 0.8, veil: 0.5, run: 1.5 }),
  windRingGround: hoop({ swell: 0.05, full: 0.45, gain: 0.8 }),
  kneelAuraRing: hoop({ swell: 0.05, gain: 1.2, glow: 0.2 }),
  solarMaelstromRing: hoop({ swell: 0.1, gain: 1.4, glow: 0.3 }),

  solarMaelstromDisc: { look: "pool", full: 0.3, gain: 1.15, run: 0.7 },
  kneelAuraDisc: { look: "pool", full: 0.28, gain: 1.1, run: 0.18 },

  iceMageFreezeBlock: { look: "ice", full: 0.53 },
  iceBurstSpike: { look: "ice" },
  iceBurstFrost: { look: "pool", as: "rime", full: 0.7, swell: 0.17 },

  timeCubeGlass: block({ gain: 1.2, glow: 0.15 }),
  paladinGiantHead: block({ full: 0.78, gain: 1.3, glow: 0.12 }),
  paladinGiantFace: block({ full: 0.9, gain: 1.6, glow: 0.2 }),
  paladinGiantHaft: beam({ full: 0.78, swell: 0.05, gain: 1.2, glow: 0.15, run: 1.5 }),
};

const FACES = { built: 0, ball: 1, rod: 2, block: 3, flat: 4, trail: 5, bar: 6, sweep: 7, rime: 8 } as const;

Effect.ShadersStore["spellVertexShader"] = `
precision highp float;
attribute vec3 position; attribute vec3 normal; attribute vec2 uv;
uniform mat4 world; uniform mat4 viewProjection;
uniform vec4 form; // how swollen, which way its faces lie, its lowest and highest y (a bar's z)
uniform vec4 ends;
varying vec3 vAt; varying vec3 vFace; varying vec3 vOwn; varying vec3 vAxis; varying vec2 vUV; varying float vFoot;
void main(void) {
  vec3 p = position, n = normal;
  int as = int(form.y + 0.5);
  if (as == 2) { float l = length(position.xz); n = l > 1e-5 ? vec3(position.x / l, 0.0, position.z / l) : vec3(1.0, 0.0, 0.0); p += n * form.x; }
  else if (as == 5) p.y += (1.0 - 2.0 * uv.y) * form.x;
  else if (as == 6) p.xy += sign(position.xy) * form.x;
  else if (as == 8) p.y += form.x;
  else if (as != 7) { if (as == 1) n = normalize(position + vec3(0.0, 1e-5, 0.0)); p += normalize(n) * form.x; }
  vec4 at = world * vec4(p, 1.0);
  vec3 long2 = vec3(dot(world[0].xyz, world[0].xyz), dot(world[1].xyz, world[1].xyz), dot(world[2].xyz, world[2].xyz));
  vAt = at.xyz; vOwn = position; vUV = uv;
  vFace = mat3(world) * (n / max(long2, vec3(1e-8)));
  // (a trail's own measure along itself is not kept as it moves: it has fourteen places from the hand to its end)
  vAxis = as == 7 ? vec3(uv, 0.0) : as == 5 ? vec3(float(gl_VertexID % 14) / 13.0, uv.y, 0.0) : as == 4 ? normal : world[1].xyz / sqrt(max(long2.y, 1e-8));
  // a bar is a round one inside whatever it is built of: its middle, its way and its thickness, to measure the eye's line against
  if (as == 6) { vFace = world[3].xyz; vAxis = normalize(world[2].xyz); vUV.x = length(world[0].xyz) * (ends.z + form.x); }
  vFoot = at.y - (world * vec4(0.0, form.z, 0.0, 1.0)).y;
  gl_Position = viewProjection * at;
}`;

const HEAD = `
precision highp float;
varying vec3 vAt; varying vec3 vFace; varying vec3 vOwn; varying vec3 vAxis; varying vec2 vUV; varying float vFoot;
uniform vec3 eye;
uniform vec4 tint;    // its colour, and how much of it there is
uniform vec4 knobs;   // the time, foot, veil, run
uniform vec4 form;
uniform vec4 ends;    // a rod's two ends, its radius, how narrow its heart is
uniform vec4 picture; // whether the picture is mapped here, and by how much
uniform highp sampler3D noise;
#ifdef ROOM
uniform samplerCube room;
#endif
// light laid over what is behind it: c is added, a is how much of what is behind it hides
vec4 lay(vec3 c, float a, float k) {
  if (picture.x > 0.5) c = pow(vec3(1.0) - exp(-c * picture.y), vec3(0.4545));
  return vec4(c, clamp(a, 0.0, 1.0)) * k;
}
`;

Effect.ShadersStore["spellGlassFragmentShader"] = `${HEAD}
void main(void) {
  float t = knobs.x;
  vec3 v = normalize(eye - vAt), n = normalize(vFace);
  float side = dot(n, v), within = step(side, 0.0), nv = abs(side);
  n *= sign(side + 1e-6);
  // blown, not ground: its face is never quite true
  vec3 wave = texture(noise, vAt * 0.21 + vec3(0.0, t * 0.02, 0.0)).xyz - 0.5;
  vec3 m = normalize(n + wave * (form.y > 2.5 ? 0.05 : 0.24));
  float rim = pow(1.0 - nv, 2.8), glance = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
  // folds of light going up through it
  float fold = texture(noise, vAt * vec3(0.15, 0.09, 0.15) + vec3(t * 0.03, -t * 0.13, 0.2)).a * 0.66 + texture(noise, vAt * vec3(0.4, 0.24, 0.4) + vec3(-t * 0.05, -t * 0.26, 0.6)).a * 0.34;
  float veil = pow(clamp(1.0 - abs(fold * 2.0 - 1.0) * 1.5, 0.0, 1.0), 3.0) * knobs.z;
  float foot = knobs.y * (exp(-max(vFoot, 0.0) * 2.6) * 0.45 + exp(-max(vFoot, 0.0) * 16.0) * 1.1);
  if (form.y > 2.5) { vec2 e = min(vUV, 1.0 - vUV); foot = 1.0 - smoothstep(0.015, 0.1, min(e.x, e.y)); rim = max(rim, 0.28); }
  vec3 c = tint.rgb * (rim * 1.35 + veil * (0.13 + 0.8 * rim) + foot * (0.55 + 0.7 * fold));
  float a = max(0.025 + 0.42 * rim + 0.2 * foot + 0.06 * veil, ends.x * smoothstep(0.1, 0.7, nv));
  #ifdef ROOM
  vec3 seen = textureLod(room, reflect(-v, m), 1.2).rgb;
  c += seen * mix(vec3(1.0), tint.rgb, 0.35) * (glance * 0.8 + 0.05) * (1.0 - 0.6 * within);
  #endif
  gl_FragColor = lay(c * (1.0 - 0.45 * within), a * (1.0 - 0.4 * within), tint.a);
}`;

Effect.ShadersStore["spellLightFragmentShader"] = `${HEAD}
void main(void) {
  int as = int(form.y + 0.5);
  float t = knobs.x, rod = as == 2 || as == 6 ? 1.0 : 0.0, b;
  vec3 v = normalize(eye - vAt), n = normalize(vFace), axis = normalize(vAxis);
  // how much of it the eye looks through here: most down its middle, none at its edge
  if (as == 2) { vec3 across = v - axis * dot(v, axis); b = abs(dot(n, across / max(length(across), 1e-4))); }
  else if (as == 4) b = abs(vAxis.y);
  else if (as == 5) b = sin(3.1416 * clamp(vAxis.y, 0.0, 1.0));
  else if (as == 6) { vec3 q = cross(v, axis); float l = length(q), d = l > 1e-3 ? abs(dot(vFace - eye, q)) / l / vUV.x : 0.0; b = sqrt(max(0.0, 1.0 - d * d)); }
  else if (as == 7) b = pow(clamp(vAxis.y, 0.0, 1.0), 1.6) * (1.0 - smoothstep(0.93, 1.0, vAxis.y) * 0.6);
  else b = abs(dot(n, v));
  b = clamp(b, 0.0, 1.0);
  float body = pow(b, 1.9), heart = pow(b, ends.w) * knobs.z;
  vec3 way = mix(vec3(0.0, 1.0, 0.0), axis, rod);
  float run = texture(noise, vAt * 0.55 - way * t * knobs.w * 0.55 + 0.3).a * 0.6 + texture(noise, vAt * 1.7 - way * t * knobs.w * 1.3).a * 0.4;
  float flow = 0.55 + 0.9 * smoothstep(0.3, 0.72, run);
  float along = ((as == 6 ? vOwn.z : vOwn.y) - form.z) / max(form.w - form.z, 1e-4);
  float end = mix(1.0, smoothstep(0.0, max(ends.x, 1e-3), along) * smoothstep(0.0, max(ends.y, 1e-3), 1.0 - along), rod);
  if (as == 5) end = pow(1.0 - clamp(vAxis.x, 0.0, 1.0), 1.6);
  if (as == 7) end = pow(max(0.0, sin(3.1416 * clamp(vAxis.x, 0.0, 1.0))), 0.6);
  float top = max(tint.r, max(tint.g, tint.b));
  vec3 c = tint.rgb * body * flow * 0.85 + mix(tint.rgb, vec3(top), 0.7) * heart * (1.1 + 0.5 * flow);
  gl_FragColor = lay(c, (body * 0.3 + heart * 0.45) * min(1.0, top), tint.a * end);
}`;

Effect.ShadersStore["spellPoolFragmentShader"] = `${HEAD}
// Feathers of frost, as on a window: ribs going out from the middle, each as long as it happens to be, barbs swept back along them, and a thin haze between
vec4 rime(void) {
  if (normalize(vFace).y < 0.5) return vec4(0.0);
  float R = max(ends.z, 1e-4), left = tint.a;
  vec2 p = vOwn.xz / R, seat = floor((vAt.xz - vOwn.xz) * 0.7);
  float d = length(p), r = d * R, count = floor(R * 3.0 + 4.0);
  float cloud = texture(noise, vAt * 0.4).a * 0.6 + texture(noise, vAt * 1.3 + 0.4).a * 0.4;
  float u = (atan(p.y, p.x) / 6.2832 + 0.5) * count + (texture(noise, vec3(vOwn.xz * 0.3, 0.3)).a - 0.5) * 0.95;
  float i = mod(floor(u), count), own = fract(sin(dot(vec3(i, seat), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float half1 = 3.1416 / count * r, off = abs(fract(u) - 0.5) * 2.0 * half1, reach = mix(0.66, 0.99, own) - (1.0 - left) * 0.5;
  float wide = min(half1, 0.62) * (1.0 - smoothstep(reach - 0.4, reach, d)) + 0.02;
  float soft = fwidth(off) + 0.012;
  float rib = (1.0 - smoothstep(0.012, 0.03 + soft, off)) * (1.0 - smoothstep(reach - 0.35, reach, d));
  float barb = smoothstep(0.35, 0.85, abs(fract((r - off * 1.15) * 5.5 + own * 7.0) * 2.0 - 1.0)) * smoothstep(0.42, 0.55, texture(noise, vAt * 2.1).a + 0.1);
  float feather = max(rib, mix(barb, 0.45, clamp(soft * 5.0, 0.0, 1.0)) * (1.0 - smoothstep(wide * 0.55, wide, off))) * (1.0 - smoothstep(reach - 0.05, reach, d));
  float haze = (0.35 + 0.65 * smoothstep(0.38, 0.62, cloud)) * (1.0 - smoothstep(reach - 0.45, reach, d + (0.5 - cloud) * 0.3));
  float glint = pow(texture(noise, vAt * 4.7 + vec3(0.0, knobs.x * 0.12, 0.0)).a, 9.0) * 14.0 * feather;
  float a = clamp(haze * 0.62 + feather * 0.6, 0.0, 0.95);
  vec3 lit = vec3(0.8);
  #ifdef ROOM
  lit = textureLod(room, vec3(0.0, 1.0, 0.0), 5.5).rgb * 1.25 + 0.16;
  #endif
  vec3 c = mix(tint.rgb * vec3(0.4, 0.66, 0.92), vec3(0.86, 0.95, 1.0), clamp(feather * 0.9 + haze * 0.3, 0.0, 1.0)) * lit;
  return lay(c * a + vec3(0.8, 0.95, 1.0) * min(glint, 1.0) * 0.5, a, min(1.0, left * 2.5));
}
void main(void) {
  if (form.y > 7.5) { gl_FragColor = rime(); return; }
  float t = knobs.x;
  vec2 p = vOwn.xy / max(ends.z, 1e-4);
  float d = length(p), w = t * knobs.w * 6.2832 + (1.0 - d) * 3.2, s = sin(w), k = cos(w);
  vec2 q = mat2(k, -s, s, k) * p * ends.z;
  float near = texture(noise, vec3(q * 0.17, t * 0.04)).a, fine = texture(noise, vec3(q * 0.42, 0.5 + t * 0.07)).a;
  float band = pow(clamp(1.0 - abs(near * 2.0 - 1.0) * 1.3, 0.0, 1.0), 2.0) * 0.75 + pow(clamp(1.0 - abs(fine * 2.0 - 1.0) * 1.4, 0.0, 1.0), 3.0) * 0.5;
  float edge = 1.0 - smoothstep(0.9, 1.0, d), rim = exp(-pow((d - 0.95) * 16.0, 2.0));
  vec3 c = tint.rgb * edge * (0.1 + band * (0.2 + 0.7 * d) + rim * 0.8);
  gl_FragColor = lay(c, edge * (0.08 + band * 0.22 + rim * 0.25), tint.a);
}`;

Effect.ShadersStore["spellIceFragmentShader"] = `${HEAD}
void main(void) {
  vec3 v = normalize(eye - vAt), n = normalize(cross(dFdx(vAt), dFdy(vAt)));
  n *= sign(dot(n, v) + 1e-6);
  float nv = clamp(dot(n, v), 0.0, 1.0), rim = pow(1.0 - clamp(abs(dot(normalize(vFace), v)), 0.0, 1.0), 2.0);
  // looked into: cloud and cracks at two depths, which slide against each other as the eye moves
  vec3 near = vAt - v * 0.1, deep = vAt - v * 0.34;
  float cloud = texture(noise, near * 0.75).a * 0.6 + texture(noise, deep * 0.5 + 0.37).a * 0.4;
  // (a few long ones, here and there, not a net of them)
  float crack = (pow(1.0 - abs(texture(noise, near * 0.3 + 0.71).a * 2.0 - 1.0), 44.0) + 0.55 * pow(1.0 - abs(texture(noise, deep * 0.4 + 0.13).a * 2.0 - 1.0), 50.0))
    * smoothstep(0.4, 0.66, texture(noise, vAt * 0.34 + 0.45).a);
  float frost = smoothstep(0.52, 0.74, texture(noise, vAt * 1.9).a) * (0.35 + 0.65 * exp(-max(vFoot, 0.0) * 2.2));
  float milk = clamp(smoothstep(0.4, 0.66, cloud) * 0.55 + frost * 0.6 + rim * 0.5, 0.0, 1.0);
  vec3 body = mix(tint.rgb * vec3(0.5, 0.72, 0.95), vec3(0.86, 0.96, 1.0), milk);
  vec3 c = body * (0.42 + 0.5 * rim);
  #ifdef ROOM
  c = body * (textureLod(room, n, 5.5).rgb * 0.9 + 0.12) + textureLod(room, reflect(-v, n), 0.6).rgb * (0.05 + 0.95 * pow(1.0 - nv, 4.0)) * 0.9;
  #endif
  float a = clamp(0.24 + 0.52 * milk + crack * 0.5, 0.0, 0.94);
  gl_FragColor = lay(c * a + vec3(0.8, 0.95, 1.0) * crack * 0.5, a, tint.a);
}`;

interface Paint { emissiveColor?: Color3; baseColor?: Color3; albedoColor?: Color3; diffuseColor?: Color3; disableLighting?: boolean; alpha: number; getClassName(): string }

/** A paint's colour in the light the picture is worked out in, at its brightest 1 */
function hueOf(m: Paint, out: { r: number; g: number; b: number }): void {
  const top = (c: Color3 | undefined): number => (c ? Math.max(c.r, c.g, c.b) : 0);
  const e = m.emissiveColor, d = m.baseColor ?? m.albedoColor ?? m.diffuseColor, c = m.disableLighting || top(d) < 0.02 ? (top(e) > 0.02 ? e : d) : d;
  const lin = m.getClassName() === "StandardMaterial" ? (v: number) => Math.pow(v, 2.2) : (v: number) => v;
  const r = lin(c?.r ?? 1), g = lin(c?.g ?? 1), b = lin(c?.b ?? 1), k = 1 / Math.max(r, g, b, 1e-4);
  out.r = r * k; out.g = g * k; out.b = b * k;
}

export class Spells {
  /** Whether this card can draw them (their noise is a solid, which WebGL 1 has no texture for) */
  static able(scene: Scene): boolean {
    const engine = scene.getEngine();
    return polishOn("spells") && engine.name !== "NULL" && (engine as unknown as { webGLVersion?: number }).webGLVersion !== 1;
  }

  private readonly _paint = new Map<AbstractMesh, { src: Paint; dress: Dress; low: number; high: number; wide: number }>();
  private readonly _looks = new Map<Look, ShaderMaterial>();
  private readonly _rounds = new Map<string, Geometry>();
  private _late: Mesh[] = [];
  private _seen = 0;
  private readonly _hue = { r: 1, g: 1, b: 1 };

  constructor(private readonly _scene: Scene) {}

  private _look(look: Look): ShaderMaterial {
    const had = this._looks.get(look);
    if (had) return had;
    const scene = this._scene, name = { glass: "spellGlass", light: "spellLight", pool: "spellPool", ice: "spellIce" }[look], room = !!scene.environmentTexture;
    const m = new ShaderMaterial(name, scene, { vertex: "spell", fragment: name }, {
      attributes: ["position", "normal", "uv"], uniforms: ["world", "viewProjection", "eye", "tint", "knobs", "form", "ends", "picture"],
      samplers: room ? ["noise", "room"] : ["noise"], defines: room ? ["#define ROOM"] : [], needAlphaBlending: true,
    });
    m.alphaMode = Constants.ALPHA_PREMULTIPLIED;
    m.disableDepthWrite = true;
    // glass and ice show their far side through the near one; light has no sides
    m.backFaceCulling = look === "light";
    m.separateCullingPass = look === "glass" || look === "ice";
    m.onBindObservable.add((mesh) => this._bind(m, mesh));
    this._looks.set(look, m);
    return m;
  }

  /** What one piece is, told to its look's shader as it is drawn */
  private _bind(m: ShaderMaterial, mesh: AbstractMesh): void {
    const e = m.getEffect(), scene = this._scene, worn = this._paint.get(mesh);
    if (!e) return;
    const eye = scene.activeCamera?.globalPosition, img = scene.imageProcessingConfiguration, dress = worn?.dress, gain = dress?.gain ?? 1;
    if (worn) hueOf(worn.src, this._hue);
    e.setFloat3("eye", eye?.x ?? 0, eye?.y ?? 0, eye?.z ?? 0);
    e.setFloat4("tint", this._hue.r * gain, this._hue.g * gain, this._hue.b * gain, worn ? this._strength(mesh) : 0);
    e.setFloat4("knobs", ambientClock() % 3600, dress?.foot ?? 0, dress?.veil ?? 0, dress?.run ?? 0);
    e.setFloat4("form", dress?.swell ?? 0, FACES[dress?.as ?? "built"], worn?.low ?? 0, worn?.high ?? 1);
    e.setFloat4("ends", dress?.dark ?? dress?.ends?.[0] ?? 0, dress?.ends?.[1] ?? 0, worn?.wide ?? 1, dress?.keen ?? 8);
    e.setFloat4("picture", img.isEnabled && !img.applyByPostProcess ? 1 : 0, img.exposure, 0, 0);
    e.setTexture("noise", noiseBlock(scene));
    if (scene.environmentTexture) e.setTexture("room", scene.environmentTexture);
  }

  /** How much of a piece there is now: 1 at its paint's strongest */
  private _strength(mesh: AbstractMesh): number {
    const w = this._paint.get(mesh);
    return w ? Math.min(1, Math.max(0, w.src.alpha / (w.dress.full ?? 1))) * mesh.visibility : 0;
  }

  /** The glow layer's question about a mesh: how much of this one blooms. False for a mesh that is not dressed here. */
  bloom(mesh: AbstractMesh, out: Color4): boolean {
    const w = this._paint.get(mesh);
    if (!w) return false;
    const k = (w.dress.glow ?? 0) * this._strength(mesh);
    hueOf(w.src, this._hue);
    out.set(this._hue.r * k, this._hue.g * k, this._hue.b * k, 1);
    return true;
  }

  private _round(kind: "ball" | "dome", radius: number): Geometry {
    const key = `${kind}${radius.toFixed(3)}`;
    let g = this._rounds.get(key);
    if (!g) {
      // held by a mesh of its own that is never drawn, or it would go with the first piece that wore it
      g = withOwnRandom(() => {
        const keep = new Mesh(`spellRound_${key}`, this._scene);
        CreateSphereVertexData({ diameter: radius * 2, segments: 28, slice: kind === "dome" ? 0.5 : 1 }).applyToMesh(keep);
        keep.setEnabled(false);
        return keep.geometry!;
      }, seededRandom(0x5be11));
      this._rounds.set(key, g);
    }
    return g;
  }

  private _wear(mesh: Mesh, dress: Dress): void {
    const box = mesh.getBoundingInfo().boundingBox, src = mesh.material as unknown as Paint;
    const bar = dress.as === "bar", wide = bar ? box.maximum.x : Math.max(box.maximum.x, box.maximum.z, dress.look === "pool" ? box.maximum.y : 0);
    this._paint.set(mesh, { src, dress, low: bar ? box.minimum.z : box.minimum.y, high: bar ? box.maximum.z : box.maximum.y, wide });
    mesh.onDisposeObservable.addOnce(() => { this._paint.delete(mesh); });
    if (dress.round) {
      this._round(dress.round, Math.max(box.maximum.x, box.maximum.y)).applyToMesh(mesh);
      // (a finer shape keeps the old one's range of triangles until it is given its own)
      mesh.releaseSubMeshes();
      new SubMesh(0, 0, mesh.getTotalVertices(), 0, mesh.getTotalIndices(), mesh);
    }
    // (a map's fog would have a second build of every look)
    mesh.applyFog = false;
    mesh.material = this._look(dress.look);
  }

  /** Once a drawn frame, before it: whatever the battle has made since the last that has a dress here is given it */
  sync(): void {
    const all = this._scene.meshes, late = this._late;
    this._late = [];
    for (const mesh of late) if (!mesh.isDisposed()) this._see(mesh);
    let newest = this._seen;
    // (a scene's meshes stand in the order they were made)
    for (let i = all.length - 1; i >= 0; i--) {
      const mesh = all[i];
      if (mesh.uniqueId <= this._seen) break;
      newest = Math.max(newest, mesh.uniqueId);
      if (mesh.name in DRESS && mesh instanceof Mesh) this._see(mesh);
    }
    this._seen = newest;
  }

  private _see(mesh: Mesh): void {
    const dress = DRESS[mesh.name];
    if (this._paint.has(mesh) || (dress.on && mesh.parent?.name !== dress.on)) return;
    if (!mesh.material || !mesh.geometry) { this._late.push(mesh); return; }
    this._wear(mesh, dress);
  }

  /** The four shaders built now, while the page's cover is down, and not at a battle's first cast */
  warm(): void {
    withOwnRandom(() => {
      const keep = new Mesh("spellWarm", this._scene);
      CreateSphereVertexData({ diameter: 1, segments: 4 }).applyToMesh(keep);
      keep.setEnabled(false);
      keep.applyFog = false;
      for (const look of ["glass", "light", "pool", "ice"] as const) this._look(look).forceCompilation(keep);
    }, seededRandom(0x5be12));
  }
}
