// The campaign's map, a carved relief: an island of stacked plywood, each campaign's country a veneer stained its own colour and set with little
// turned trees, houses, peaks and pumpkins, in a sea of blue resin over deeper and deeper boards, a brass compass let into it. The page's nodes and
// the cord between them (main.ts populateCampaignList) lie over it. It is drawn on a canvas of its own: the land is laid when the screen's size changes
// (how high, what colour: the ground a strip at a time, then the things standing on it), and lit each frame the map is open, the lamp leaning toward
// the pointer. Nothing of the game's is read or touched.
// The page never waits for it. Its programs are built beside the page's work, and each writes one picture only: on Windows a program that writes two is
// built again in full at its first use, on the thread every canvas is drawn by (as one program it held the whole page up for ten seconds).

import type { CampaignId } from "../campaign/campaignTypes";
import { TIMBER_GLSL, build, type Build } from "./woodPaint";

/** What stands on a country */
const LAND = { meadow: 0, farm: 1, peaks: 2, dynasty: 3, town: 4, beach: 5, spooky: 6, blocks: 7, desert: 8, legacy: 9, good: 10, evil: 11 } as const;

export interface CampaignSpot {
  /** Its place, in hundredths of the map's part of the screen */
  at: [number, number];
  /** The unit whose portrait stands for it */
  face: string;
  /** How far its land reaches, in map heights, its stain and what stands on it */
  wide: number; stain: [number, number, number]; land: number;
}

export const CAMPAIGN_SPOTS: Record<CampaignId, CampaignSpot> = {
  introduction: { at: [10.5, 66], face: "tribal.clubber", wide: 0.125, stain: [0.62, 0.77, 0.32], land: LAND.meadow },
  adventure: { at: [23, 80.5], face: "medieval.knight", wide: 0.12, stain: [0.86, 0.79, 0.36], land: LAND.farm },
  challenge: { at: [34.5, 64], face: "ancient.minotaur", wide: 0.13, stain: [0.7, 0.62, 0.52], land: LAND.peaks },
  dynasty: { at: [22.5, 45], face: "dynasty.samurai", wide: 0.125, stain: [0.44, 0.72, 0.52], land: LAND.dynasty },
  renaissance: { at: [14.5, 23.5], face: "renaissance.musketeer", wide: 0.11, stain: [0.9, 0.67, 0.47], land: LAND.town },
  pirate: { at: [32, 17.5], face: "pirate.captain", wide: 0.085, stain: [0.97, 0.88, 0.63], land: LAND.beach },
  spooky: { at: [47, 28], face: "spooky.pumpkin_catapult", wide: 0.12, stain: [0.5, 0.42, 0.64], land: LAND.spooky },
  simulation: { at: [45.5, 48.5], face: "medieval.squire", wide: 0.095, stain: [0.93, 0.92, 0.89], land: LAND.blocks },
  wild_west: { at: [54, 70], face: "wild_west.gunslinger", wide: 0.13, stain: [0.95, 0.63, 0.35], land: LAND.desert },
  legacy: { at: [68, 83], face: "legacy.wizard", wide: 0.11, stain: [0.52, 0.68, 0.72], land: LAND.legacy },
  fantasy_good: { at: [80, 62.5], face: "good.righteous_paladin", wide: 0.125, stain: [0.97, 0.9, 0.7], land: LAND.good },
  fantasy_evil: { at: [73, 33], face: "evil.death_bringer", wide: 0.135, stain: [0.37, 0.27, 0.28], land: LAND.evil },
};

/** A cord laid through the points, easing round each: an SVG path in the same hundredths */
export function cordThrough(points: Array<[number, number]>): string {
  const p = (i: number): [number, number] => points[Math.max(0, Math.min(points.length - 1, i))], n = (v: number): string => v.toFixed(2);
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b, c, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)], k = 0.17;
    d += `C${n(b[0] + (c[0] - a[0]) * k)} ${n(b[1] + (c[1] - a[1]) * k)} ${n(c[0] - (e[0] - b[0]) * k)} ${n(c[1] - (e[1] - b[1]) * k)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}

const SPOTS = 12;
/** The grids the things and the thickets stand on, in map heights */
const CELL = 0.0445, TUFT = 0.0195;

/** The lie of the land: how far inland a place is, whose it is, how high its boards stand */
const LIE = `#version 300 es
  precision highp float; precision highp int;
  uniform vec2 res; uniform float unit;
  uniform vec4 spot[${SPOTS}]; // place, how wide, what stands there
  ${TIMBER_GLSL}
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cell(i), cell(i + vec2(1.0, 0.0)), f.x), mix(cell(i + vec2(0.0, 1.0)), cell(i + vec2(1.0)), f.x), f.y); }
  float cloud(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.125 * noise(p * 4.1 + 3.7) + 0.0625 * noise(p * 8.3 + 9.2); }
  float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
  float road(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, w = b - a; return length(q - w * clamp(dot(q, w) / dot(w, w), 0.0, 1.0)); }

  // how far inland a place lies, below nothing at sea
  float inland(vec2 p) {
    vec2 q = p + (vec2(cloud(p * 4.3 + 2.0), cloud(p * 4.3 + 31.0)) - 0.47) * 0.17;
    float d = 9.0;
    for (int i = 0; i < ${SPOTS}; i++) {
      d = melt(d, length(q - spot[i].xy) - spot[i].z, 0.09);
      if (i > 0) d = melt(d, road(q, spot[i - 1].xy, spot[i].xy) - 0.042, 0.07);
    }
    d += (cloud(p * 12.0) - 0.47) * 0.05;
    // the pirates' coast is broken into islands
    float bay = length(p - spot[5].xy);
    d += 0.13 * smoothstep(0.06, 0.13, bay) * smoothstep(0.33, 0.15, bay) * smoothstep(0.44, 0.56, noise(p * 13.0 + 4.0));
    return -d;
  }
  // whose land it is, and how near the line between two of them
  int country(vec2 p, out float line) {
    vec2 w = p + (vec2(cloud(p * 8.0), cloud(p * 8.0 + 9.0)) - 0.47) * 0.1;
    float a = 9.0, b = 9.0; int k = 0;
    for (int i = 0; i < ${SPOTS}; i++) { float d = length(w - spot[i].xy) - spot[i].z * 0.7; if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }
    line = (b - a) * 0.5;
    return k;
  }

  const float PLY = 0.0088, STEP = 0.031;
  const bool ROLL = false; // each country a piece of its own with rolling ground (CampaignRelief.on), in place of boards in steps
  const float GAP = 0.0016, SAND = 0.0045;
  float aa;
  float boards(float e, out float rim) {
    float h = 0.0; rim = 0.0;
    for (int k = 0; k < 5; k++) { float s = e - STEP * float(k) * (1.0 + 0.16 * float(k)); h += PLY * smoothstep(-aa, aa, s); rim = max(rim, 1.0 - smoothstep(0.0, aa * 2.6, abs(s - aa))); }
    return h;
  }
  // (rolling:) how far within its own piece a place lies, from the sea or from the joint with the next country, whichever is nearer (the land reaches a
  // little further out than it does in steps, which closes the pools where three countries meet)...
  float within(float e, float line) { return min(e + 0.0095, line - GAP); }
  // ...and how high its ground stands there: the piece's edge rounded over, and a country's own hills behind it
  float rolled(vec2 p, int k, float in_) {
    float over = 1.0 - clamp(in_ / 0.0065, 0.0, 1.0), thick = 0.0105 + 0.0045 * cell(vec2(float(k), 5.7));
    float hills = 0.1 + 1.05 * smoothstep(0.02, 0.98, noise(p * 10.0 + float(k) * 3.1)) + 0.14 * noise(p * 21.0 + 11.0);
    return SAND + (thick - SAND) * sqrt(max(1.0 - over * over, 0.0)) + 0.034 * hills * smoothstep(0.004, 0.08, in_);
  }
  vec2 turned(vec2 q, float a) { float c = cos(a), s = sin(a); return vec2(q.x * c + q.y * s, q.y * c - q.x * s); }`;

/** What lies at a pixel, the highest of all that is laid there: its height and any light of its own, then its colour (the square root) and its shine */
const LAY = `
  out uvec2 laid;
  float H, S, G, small = 1.0, ground = 0.0; vec3 C; // a thing is laid at its own size, \`small\` of it, on \`ground\`
  void lay(float h, vec3 c, float s) { h = ground + (h - ground) * small; if (h > H) { H = h; C = c; S = s; } }
  void put() { uvec4 b = uvec4(vec4(sqrt(clamp(C, 0.0, 1.0)), clamp(S, 0.0, 1.0)) * 255.0 + 0.5); laid = uvec2(packHalf2x16(vec2(H, G)), b.r | b.g << 8 | b.b << 16 | b.a << 24); gl_FragDepth = 0.9 - 4.0 * H; }`;

/** A thing for each cell of a loose grid, clear of the cord and of the nodes; then woods and thickets between them, of the same things half as large
 *  (`tuft`): thick in places, none in others. A cell with nothing in it is drawn nowhere */
const PLANT = `${LIE}
  uniform int across, first; uniform bool tuft;
  flat out vec4 where, what; flat out int land;
  void main() {
    aa = 1.1 / unit;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); where = what = vec4(0.0); land = 0;
    int n = gl_InstanceID + first;
    vec2 id = vec2(float(n % across), float(n / across)) - 1.0;
    float k = tuft ? 208.0 : 0.0, a1 = cell(id + 3.7 + k), b1 = cell(id + (tuft ? 257.3 : 51.3)), c1 = cell(id + 97.1), d1 = cell(id + (tuft ? 303.1 : 143.9));
    if (!tuft && c1 > 0.74) return;
    vec2 at = (id + 0.5 + (vec2(a1, b1) - 0.5) * (tuft ? 0.66 : 0.62)) * (tuft ? TUFT : CELL);
    if (tuft && noise(at * 13.0 + 40.0) < 0.53) return;
    float inl = inland(at); if (inl < (tuft ? 0.013 : 0.021)) return;
    float way = 9.0, near = 9.0, edge, unused;
    for (int i = 0; i < ${SPOTS}; i++) { near = min(near, length((at - spot[i].xy - vec2(0.0, -0.014)) * vec2(0.86, 1.0))); if (i > 0) way = min(way, road(at, spot[i - 1].xy, spot[i].xy)); }
    if (way < (tuft ? 0.017 : 0.026) || near < (tuft ? 0.056 : 0.062)) return;
    int whose = country(at, edge); if (edge < (tuft ? 0.006 : 0.008)) return;
    land = int(spot[whose].w + 0.5);
    where = vec4(at, ROLL ? rolled(at, whose, within(inl, edge)) : boards(inl, unused), tuft ? 0.5 + 0.16 * b1 : 1.0);
    what = vec4(a1, d1, c1 / 0.74, b1 * 6.283);
    if (tuft) {
      float from[${SPOTS}] = float[${SPOTS}](0.0, 0.32, 0.68, 0.32, 0.74, 0.0, 0.46, 0.0, 0.46, 0.0, 0.42, 0.0), to[${SPOTS}] = float[${SPOTS}](1.0, 1.0, 1.0, 0.98, 1.0, 0.78, 0.78, 1.0, 1.0, 0.48, 1.0, 0.7);
      what.yz = vec2(mix(from[land], to[land], d1), 0.9);
    }
    vec2 corner = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0;
    gl_Position = vec4((at + corner * (tuft ? 0.0135 : 0.05)) * unit / res * 2.0 - 1.0, 0.0, 1.0);
  }`.replace("float aa;", `float aa; const float CELL = ${CELL}, TUFT = ${TUFT};`);

const THINGS = `#version 300 es
  precision highp float; precision highp int;
  uniform float unit; uniform bool tuft;
  flat in vec4 where, what; flat in int land;
  ${LAY}
  vec2 turned(vec2 q, float a) { float c = cos(a), s = sin(a); return vec2(q.x * c + q.y * s, q.y * c - q.x * s); }
  void ball(vec2 q, float R, float base, vec3 c) { float r = length(q) / R; if (r < 1.0) lay(base + R * 0.55 + R * sqrt(1.0 - r * r), c, 0.5); }
  void cone(vec2 q, float R, float base, float hi, vec3 c) {
    float r = length(q) / R; if (r >= 1.0) return;
    float t = (1.0 - r) * 3.0, f = fract(t);
    lay(base + hi * (floor(t) + 0.45 + 0.55 * f) / 3.0, c * (0.72 + 0.4 * f), 0.42);
  }
  void drum(vec2 q, float R, float base, float hi, vec3 c) { float r = length(q) / R; if (r < 1.0) lay(base + hi - R * 0.35 * smoothstep(0.72, 1.0, r), c * (0.9 + 0.1 * sin(r * 22.0)), 0.4); }
  void block(vec2 q, vec2 half_, float a, float base, float hi, vec3 c) { vec2 b = half_ - abs(turned(q, a)); float d = min(b.x, b.y); if (d > 0.0) lay(base + hi - 0.0012 * (1.0 - smoothstep(0.0, 0.0014, d)), c, 0.45); }
  void house(vec2 q, vec2 half_, float a, float base, float eaves, float ridge, vec3 c) { vec2 b = turned(q, a); if (abs(b.x) < half_.x && abs(b.y) < half_.y) { float up = 1.0 - abs(b.y) / half_.y; lay(base + eaves + ridge * up, c * (0.86 + 0.14 * step(0.5, fract(up * 4.0))) * mix(1.0, 0.72, step(up, 0.06)), 0.35); } }
  void peak(vec2 q, float R, float base, float hi, float turn, vec3 c, float snow) {
    float a = atan(q.y, q.x) + turn, w = 6.28318 / 7.0, off = mod(a + 0.35 * sin(a * 2.0 + turn), w) - w * 0.5;
    float r = length(q) * cos(off) / (R * (0.85 + 0.2 * sin(a * 3.0 + turn * 5.0))); if (r >= 1.0) return;
    float up = 1.0 - r; lay(base + hi * up, up > snow + 0.08 * sin(a * 9.0 + turn) ? vec3(0.97, 0.97, 0.95) : c, 0.25);
  }
  void star(vec2 q, float R, float points, float deep, float turn, float base, float hi, vec3 c) {
    float a = atan(q.y, q.x) + turn, r = length(q) / R, lobe = 1.0 - deep + deep * pow(0.5 + 0.5 * cos(a * points), 1.3);
    if (r < lobe) lay(base + hi * (1.0 - 0.55 * r), c * (0.75 + 0.35 * (1.0 - r)), 0.4);
  }

  void stand(vec2 q, int land, float base, float a, float b, float c, float turn) {
    vec3 green = mix(vec3(0.33, 0.6, 0.16), vec3(0.6, 0.78, 0.2), a), pine = mix(vec3(0.1, 0.36, 0.24), vec3(0.16, 0.46, 0.26), a);
    if (land == ${LAND.meadow}) { if (b < 0.62) ball(q, 0.0105 + 0.006 * a, base, green); else cone(q, 0.0145, base, 0.03, pine); }
    else if (land == ${LAND.farm}) {
      if (b < 0.3) { house(q, vec2(0.0135, 0.0095), turn, base, 0.008, 0.009, vec3(0.8, 0.22, 0.12)); }
      else if (b < 0.7) ball(q, 0.0105 + 0.005 * a, base, mix(vec3(0.95, 0.66, 0.12), green, step(0.5, c * 2.0))); else cone(q, 0.0135, base, 0.027, pine);
    }
    else if (land == ${LAND.peaks}) { if (b < 0.66) peak(q, 0.027 + 0.013 * a, base, 0.036 + 0.02 * a, turn, vec3(0.62, 0.57, 0.52), 0.56); else cone(q, 0.0125, base, 0.026, pine); }
    else if (land == ${LAND.dynasty}) {
      if (b < 0.3) { block(q, vec2(0.0165), turn, base, 0.008, vec3(0.78, 0.16, 0.1)); block(q, vec2(0.0118), turn, base, 0.0165, vec3(0.86, 0.22, 0.13)); block(q, vec2(0.0068), turn, base, 0.0245, vec3(0.93, 0.74, 0.3)); }
      else ball(q, 0.0115 + 0.005 * a, base, b < 0.72 ? mix(vec3(0.97, 0.6, 0.68), vec3(0.98, 0.78, 0.8), a) : vec3(0.25, 0.55, 0.3));
    }
    else if (land == ${LAND.town}) { if (b < 0.72) { house(q, vec2(0.0125 + 0.004 * a, 0.0088), turn, base, 0.007 + 0.006 * a, 0.008, mix(vec3(0.82, 0.3, 0.14), vec3(0.9, 0.45, 0.2), a)); if (b < 0.16) { block(q - turned(vec2(0.012, 0.0), -turn), vec2(0.0062), turn, base, 0.03, vec3(0.95, 0.88, 0.72)); } } else cone(q, 0.009, base, 0.03, pine); }
    else if (land == ${LAND.beach}) { if (b < 0.8) star(q, 0.0165 + 0.004 * a, 6.0, 0.62, turn, base, 0.024, mix(vec3(0.22, 0.6, 0.22), vec3(0.45, 0.72, 0.2), a)); else drum(q, 0.0085, base, 0.009, vec3(0.6, 0.36, 0.16)); }
    else if (land == ${LAND.spooky}) { if (b < 0.45) { ball(q, 0.0118, base, vec3(0.96, 0.48, 0.08) * (0.8 + 0.2 * cos(atan(q.y, q.x) * 8.0))); drum(q, 0.0024, base + 0.012, 0.012, vec3(0.2, 0.42, 0.14)); } else if (b < 0.8) star(q, 0.0185, 5.0, 0.86, turn, base, 0.026, vec3(0.2, 0.15, 0.25)); else block(q, vec2(0.0075, 0.0028), turn * 0.3, base, 0.016, vec3(0.7, 0.68, 0.74)); }
    else if (land == ${LAND.blocks}) { vec3 dye = b < 0.55 ? vec3(0.97, 0.96, 0.93) : b < 0.78 ? vec3(0.86, 0.17, 0.09) : vec3(0.12, 0.38, 0.85); block(q, vec2(0.0105), 0.0, base, 0.012 + 0.012 * a, dye); }
    else if (land == ${LAND.desert}) {
      if (b < 0.45) { float w = 1.0 + 0.16 * sin(atan(q.y, q.x) * 3.0 + turn); drum(q * w, 0.0235, base, 0.011, vec3(0.86, 0.42, 0.18)); drum(q * w, 0.0175, base, 0.021, vec3(0.93, 0.55, 0.26)); drum(q * w, 0.0112, base, 0.03, vec3(0.8, 0.36, 0.15)); }
      else { vec2 t = turned(q, turn); drum(q, 0.0056, base, 0.024, vec3(0.28, 0.55, 0.2)); block(t, vec2(0.0125, 0.0026), 0.0, base, 0.0135, vec3(0.3, 0.6, 0.22)); ball(t - vec2(0.0115, 0.0), 0.0034, base + 0.009, vec3(0.34, 0.64, 0.24)); ball(t + vec2(0.0115, 0.0), 0.0034, base + 0.009, vec3(0.34, 0.64, 0.24)); }
    }
    else if (land == ${LAND.legacy}) { if (b < 0.5) ball(q, 0.0115 + 0.005 * a, base, mix(vec3(0.2, 0.56, 0.58), vec3(0.4, 0.74, 0.7), a)); else if (b < 0.8) peak(q, 0.0165, base, 0.018, turn, vec3(0.66, 0.7, 0.75), 2.0); else cone(q, 0.0135, base, 0.028, vec3(0.14, 0.4, 0.44)); }
    else if (land == ${LAND.good}) {
      if (b < 0.4) { block(q, vec2(0.019, 0.0145), turn, base, 0.0035, vec3(0.98, 0.95, 0.88)); vec2 t = turned(q, turn); for (int i = 0; i < 4; i++) for (int j = 0; j < 2; j++) drum(t - vec2(float(i) * 0.0096 - 0.0144, float(j) * 0.0196 - 0.0098), 0.0024, base, 0.02, vec3(1.0, 0.98, 0.93)); house(q, vec2(0.0125, 0.0066), turn, base, 0.014, 0.008, vec3(0.93, 0.72, 0.28)); }
      else ball(q, 0.0108 + 0.005 * a, base, mix(vec3(0.95, 0.78, 0.3), vec3(0.98, 0.93, 0.8), step(0.5, a)));
    }
    else { if (b < 0.72) peak(q, 0.0175 + 0.01 * a, base, 0.036 + 0.018 * a, turn, vec3(0.2, 0.14, 0.16), 2.0); else star(q, 0.017, 5.0, 0.86, turn, base, 0.024, vec3(0.3, 0.08, 0.07)); }
  }

  void main() {
    vec2 q = gl_FragCoord.xy / unit - where.xy; float reach = tuft ? 0.0135 : 0.05;
    if (dot(q, q) > reach * reach) discard;
    H = -1.0; S = 0.3; G = 0.0; C = vec3(0.0); ground = where.z; small = where.w;
    stand(q / small, land, ground, what.x, what.y, what.z, what.w);
    if (H < 0.0) discard;
    put();
  }`;

const GROUND = `${LIE}
  uniform vec3 stain[${SPOTS}];
  uniform vec3 rose; // the compass: place and size
  uniform vec3 ship[3]; // place and heading
  ${LAY}
  void main() {
    vec2 p = gl_FragCoord.xy / unit;
    aa = 1.1 / unit;
    float e = inland(p), rim, line;
    int k = country(p, line);
    H = 0.0; S = 0.3; G = 0.0;
    float sea = 1.0 - smoothstep(-aa, aa, e);
    // the sea: resin over boards that step down, each lower one a deeper blue and in the shade of the one above
    float deep = -e, dark = -inland(p + vec2(-0.0032, 0.0045));
    vec3 blue = vec3(0.45, 0.8, 0.8);
    vec3 shelf[5] = vec3[5](vec3(0.27, 0.68, 0.74), vec3(0.17, 0.55, 0.68), vec3(0.11, 0.43, 0.6), vec3(0.075, 0.33, 0.51), vec3(0.055, 0.25, 0.42));
    for (int i = 0; i < 5; i++) {
      float s = 0.017 + 0.036 * float(i) + 0.007 * float(i * i);
      blue = mix(blue, shelf[i], smoothstep(-aa, aa, deep - s));
      blue *= 1.0 - 0.3 * smoothstep(0.0, aa, deep - s) * (1.0 - smoothstep(0.0, aa, dark - s));
    }
    vec3 g0 = timber((p * vec2(1.1, 1.5) + 3.0) / 60.0, vec2(60.0), 16.0, 4.0, 5.0);
    blue *= 1.0 - 0.14 * g0.y + 0.07 * g0.z;
    // the chart's lines
    vec2 grid = abs(fract(p / 0.166) - 0.5) * 0.166;
    blue = mix(blue, vec3(0.93, 0.8, 0.52), 0.2 * (1.0 - smoothstep(0.0, aa * 1.1, min(abs(0.083 - grid.x), abs(0.083 - grid.y)))));
    C = blue; S = 1.0;
    // the compass, brass let into the resin
    vec2 q = (p - rose.xy) / rose.z; float r = length(q), a = atan(q.x, q.y), px = aa / rose.z;
    if (r < 1.1) {
      float m = mod(a + 0.785398, 1.570796) - 0.785398, n = mod(a, 1.570796) - 0.785398, brass = 0.0, light = 0.8;
      float u = r * cos(n), v = r * sin(n), w = 0.13 * (1.0 - u / 0.62);
      if (u > 0.0) { float in_ = 1.0 - smoothstep(-px, px, abs(v) - w); if (in_ > 0.0) { brass = in_; light = v > 0.0 ? 1.0 : 0.42; } }
      u = r * cos(m); v = r * sin(m); w = 0.17 * (1.0 - u);
      if (u > 0.0) { float in_ = 1.0 - smoothstep(-px, px, abs(v) - w); if (in_ > 0.0) { brass = max(brass, in_); light = v > 0.0 ? 1.12 : 0.36; } }
      for (int i = 0; i < 2; i++) { float ring = 1.0 - smoothstep(0.0, px * 1.5, abs(r - (i == 0 ? 0.7 : 0.78)) - (i == 0 ? 0.006 : 0.014)); if (ring > brass) { brass = ring; light = 0.9; } }
      brass *= sea;
      C = mix(C, vec3(0.97, 0.79, 0.42) * light, brass); H += 0.0016 * brass; S = mix(S, 0.8, brass);
    }

    if (ROLL) {
      // one board of pale sand under them all, seen at the coast and down the joints
      float beach = e + 0.0135 + 0.014 * noise(p * 15.0 + 5.0), on = smoothstep(-aa, aa, beach);
      if (on > 0.0) {
        vec3 t = timber((turned(p, 0.5) * vec2(1.5, 1.7) + 5.0) / 60.0, vec2(60.0), 26.0, 6.5, 3.0);
        vec3 c = vec3(0.95, 0.83, 0.56) * (1.0 - 0.26 * t.y + 0.14 * t.z);
        c = mix(c, vec3(0.24, 0.12, 0.05), 0.62 * (1.0 - smoothstep(0.0, aa * 2.6, abs(beach - aa))));
        C = mix(C, c, on); S = mix(S, 0.34, on); H = max(H, SAND * on);
      }
      // and each country a piece of its own on it: the green ones turfed, within a rounded rim of brown wood, the rest stained timber
      float in_ = within(e, line), piece = smoothstep(-aa, aa, in_);
      if (piece > 0.0) {
        float w = spot[k].w, base = rolled(p, k, in_);
        bool lawn = w == ${LAND.meadow}.0 || w == ${LAND.farm}.0 || w == ${LAND.dynasty}.0;
        vec2 g = turned(p - spot[k].xy, float(k) * 2.4 + 0.4);
        vec3 t = timber((g * vec2(1.5, 1.7) + 9.0) / 60.0, vec2(60.0), 26.0, 6.5, float(k) + 9.0), c = stain[k] * (1.0 - 0.42 * t.y + 0.2 * t.z) * (0.93 + 0.14 * t.x);
        if (lawn) {
          float turf = smoothstep(0.0052, 0.0064, in_), blade = noise(p * vec2(760.0, 420.0)), tuft = noise(p * 130.0);
          vec3 green = mix(stain[k], vec3(0.3, 0.66, 0.1), 0.58) * (0.72 + 0.4 * blade + 0.16 * tuft + 0.12 * noise(p * 21.0));
          vec3 rail = vec3(0.6, 0.36, 0.18) * (1.0 - 0.4 * t.y + 0.2 * t.z);
          c = mix(rail, green, turf);
          base += (0.0011 * blade + 0.0007 * tuft) * turf - 0.0009 * smoothstep(0.004, 0.0056, in_) * (1.0 - smoothstep(0.0064, 0.009, in_));
        }
        c *= 0.9 + 4.0 * (base - 0.01);
        if (w == ${LAND.evil}.0) { float crack = abs(noise(p * 21.0) - 0.5) + 0.35 * abs(noise(p * 47.0) - 0.5), hot = (1.0 - smoothstep(0.0, 0.045, crack)) * smoothstep(0.02, 0.05, in_); c = mix(c, vec3(1.0, 0.36, 0.08), hot); G = hot; base -= 0.0022 * hot; }
        if (w == ${LAND.blocks}.0) { vec2 b = abs(fract((p - spot[k].xy) / 0.0262) - 0.5); c *= 1.0 - 0.13 * (1.0 - smoothstep(0.0, 0.05, 0.5 - max(b.x, b.y))); }
        c = mix(c, vec3(0.24, 0.12, 0.05), 0.75 * (1.0 - smoothstep(aa, aa * 3.0, in_)));
        C = mix(C, c, piece); S = mix(S, lawn ? 0.12 : 0.34, piece); H = max(H, mix(SAND, base, piece));
      }
    }
    else if (e > -aa) {
      float base = boards(e, rim);
      // each country's veneer runs its own way
      vec2 g = turned(p - spot[k].xy, float(k) * 2.4 + 0.4);
      vec3 t = timber((g * vec2(1.5, 1.7) + 9.0) / 60.0, vec2(60.0), 26.0, 6.5, float(k) + 9.0);
      vec3 c = stain[k] * (1.0 - 0.42 * t.y + 0.2 * t.z) * (0.93 + 0.14 * t.x) * (0.93 + 0.022 * base / PLY);
      float land = 1.0 - sea, saw = 1.0 - smoothstep(aa * 0.7, aa * 2.0, line);
      if (spot[k].w == ${LAND.evil}.0) { float crack = abs(noise(p * 21.0) - 0.5) + 0.35 * abs(noise(p * 47.0) - 0.5), hot = (1.0 - smoothstep(0.0, 0.045, crack)) * smoothstep(0.02, 0.05, e); c = mix(c, vec3(1.0, 0.36, 0.08), hot); G = hot; base -= 0.0022 * hot; }
      if (spot[k].w == ${LAND.blocks}.0) { vec2 b = abs(fract((p - spot[k].xy) / 0.0262) - 0.5); c *= 1.0 - 0.13 * (1.0 - smoothstep(0.0, 0.05, 0.5 - max(b.x, b.y))); }
      c = mix(c, vec3(0.2, 0.1, 0.045), saw * 0.8);
      c = mix(c, vec3(0.24, 0.12, 0.05), rim * 0.62);
      C = mix(C, c, land); S = mix(S, 0.34, land); H = max(H, base - 0.0014 * saw * land);
    }
    // ships
    for (int i = 0; i < 3; i++) {
      if (ship[i].z > 50.0) continue;
      vec2 s = turned(p - ship[i].xy, ship[i].z); float along = s.x / 0.027, beam = 0.0088 * (1.0 - along * along) * (along < 0.0 ? 1.12 : 1.0);
      if (abs(along) < 1.0 && abs(s.y) < beam) lay(0.008 - 0.003 * step(abs(s.y), beam * 0.62), mix(vec3(0.5, 0.26, 0.1), vec3(0.86, 0.62, 0.34), step(abs(s.y), beam * 0.62)), 0.4);
      for (int m = 0; m < 2; m++) { float mx = m == 0 ? 0.008 : -0.009, half_ = m == 0 ? 0.0165 : 0.0135, billow = 0.0045 * (1.0 - s.y * s.y / (half_ * half_)); if (abs(s.y) < half_ && s.x > mx - 0.0014 && s.x < mx + billow) lay(0.028 - 0.004 * float(m), i == 1 ? vec3(0.86, 0.2, 0.12) : vec3(0.99, 0.96, 0.88), 0.2); }
    }
    put();
  }`;


/** The heights alone, which the light reads between the pixels */
const HEIGHTS = "#version 300 es\nprecision highp float; precision highp usampler2D; uniform usampler2D laid; out float high; void main() { high = unpackHalf2x16(texelFetch(laid, ivec2(gl_FragCoord.xy), 0).r).x; }";

const LIGHT = `#version 300 es
  precision highp float; precision highp usampler2D;
  uniform usampler2D laid; uniform sampler2D heights;
  uniform vec2 res; uniform float unit, time; uniform vec3 lamp;
  out vec4 colour;
  float cell(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cell(i), cell(i + vec2(1.0, 0.0)), f.x), mix(cell(i + vec2(0.0, 1.0)), cell(i + vec2(1.0)), f.x), f.y); }
  float high(vec2 p) { return textureLod(heights, p * unit / res, 0.0).r; }
  float swell(vec2 p) { p += 0.012 * vec2(sin(p.y * 21.0 + time * 0.31), cos(p.x * 17.0 - time * 0.27)); return noise(p * 11.0 + vec2(time * 0.13, time * 0.08)) + 0.42 * noise(p * 23.0 - vec2(time * 0.17, -time * 0.12)) + 0.1 * noise(p * 52.0 + time * 0.2); }
  void main() {
    vec2 p = gl_FragCoord.xy / unit;
    uvec2 lies = texelFetch(laid, ivec2(gl_FragCoord.xy), 0).rg;
    vec4 paint = vec4(lies.y & 255u, (lies.y >> 8) & 255u, (lies.y >> 16) & 255u, lies.y >> 24) / 255.0, r = vec4(unpackHalf2x16(lies.x), 0.0, 0.0);
    r = vec4(r.x, paint.a, paint.a > 0.95 ? 1.0 : 0.0, r.y); // height, shine, 1 at sea, light of its own
    vec3 base = paint.rgb; base *= base; base *= base;
    float e = 1.0 / unit;
    vec3 n = normalize(vec3(high(p - vec2(e, 0.0)) - high(p + vec2(e, 0.0)), high(p - vec2(0.0, e)) - high(p + vec2(0.0, e)), 2.0 * e * 1.9));
    if (r.b > 0.5) { float s = swell(p), d = 0.004; n = normalize(vec3(-(swell(p + vec2(d, 0.0)) - s), -(swell(p + vec2(0.0, d)) - s), d * 62.0)); }
    vec3 at = vec3(p, r.r), to = lamp - at; float far = length(to); vec3 l = to / far;
    vec2 way = normalize(l.xy); float slope = l.z / max(length(l.xy), 0.05), lit = 1.0, jitter = cell(gl_FragCoord.xy);
    for (int i = 0; i < 28; i++) {
      float t = (float(i) + 0.3 + 0.7 * jitter) * 0.0023, over = high(p + way * t) - (at.z + 0.0005 + slope * t);
      lit = min(lit, 1.0 - clamp(over / (0.0008 + t * 0.09), 0.0, 1.0));
    }
    // hollows see less of the room
    float hollow = 0.0;
    for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996 + jitter * 1.2, d = 0.003 + 0.0026 * float(i); hollow += clamp((high(p + vec2(cos(a), sin(a)) * d) - at.z) / (d * 1.1), 0.0, 1.0); }
    hollow = 1.0 - 0.95 * hollow / 12.0;
    vec3 eye = normalize(vec3(res / unit * 0.5, 1.9) - at), h = normalize(l + eye);
    float wane = 1.0 / (0.52 + 0.62 * far * far);
    vec3 warm = vec3(1.0, 0.87, 0.67) * 3.0 * wane, room = vec3(0.44, 0.5, 0.62) * 0.62;
    float up = max(dot(n, l), 0.0), glint = max(dot(n, h), 0.0);
    float shine = r.b > 0.5 ? 0.36 * pow(glint, 420.0) + 0.05 * pow(glint, 46.0) : mix(0.02, 0.32, r.g) * pow(glint, mix(14.0, 90.0, r.g));
    vec3 c = base * (warm * up * lit + room * hollow * (0.7 + 0.3 * n.z)) + warm * shine * lit;
    c += vec3(1.0, 0.27, 0.05) * r.a * (1.5 + 0.5 * sin(time * 1.7 + p.x * 40.0 + p.y * 31.0));
    vec2 off = gl_FragCoord.xy / res - 0.5; c *= 1.0 - 0.75 * dot(off, off);
    c = c * (1.0 + c / 5.5) / (1.0 + c * 0.62);
    colour = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)) + (jitter - 0.5) / 255.0, 1.0);
  }`;

/** The land laid out for one size of the screen */
interface Land { key: string; w: number; h: number; unit: number; laid: WebGLTexture; heights: WebGLTexture }
export interface MapArea { left: number; top: number; width: number; height: number }

/** The ground is laid in this many strips and the things in rows of about as many cells as .cells, so that no one draw holds a slow card up */
const LAYING = { strips: 12, cells: 1500 };

export class CampaignRelief {
  /** Told once the map has first been drawn, or as soon as it proves more than the card will do */
  onReady: ((ok: boolean) => void) | null = null;
  private readonly _gl: WebGL2RenderingContext;
  private readonly _builds: Record<"ground" | "things" | "heights" | "light", Build>;
  private _programs: Record<"ground" | "things" | "heights" | "light", WebGLProgram> | null = null;
  private readonly _frame: WebGLFramebuffer;
  /** What is lit, and what is being laid to take its place */
  private _land: Land | null = null;
  private _next: { land: Land; depth: WebGLRenderbuffer; jobs: Array<() => void> } | null = null;
  /** Taken down a step when the frames come slowly (a small graphics card) */
  private _fine = 1.34;
  private _slow = 0;
  private _last = 0;
  private _open = false;
  private _failed = false;
  private _seen = false;
  private _x = 0.4;
  private _y = 0.4;
  private _lean: [number, number] = [0.4, 0.4];
  /** The part of the page the nodes stand in, and the page's size */
  private _area: MapArea = { left: 0, top: 0, width: 1, height: 1 };
  private _box = { width: 0, height: 0 };
  private readonly _onMove = (e: PointerEvent): void => { this._x = e.clientX / window.innerWidth; this._y = e.clientY / window.innerHeight; };

  private constructor(private readonly _canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, rolling: boolean) {
    this._gl = gl;
    const as = (text: string): string => (rolling ? text.replace("ROLL = false", "ROLL = true") : text);
    this._builds = { ground: build(gl, as(GROUND)), things: build(gl, THINGS, as(PLANT)), heights: build(gl, HEIGHTS), light: build(gl, LIGHT) };
    this._frame = gl.createFramebuffer()!;
    gl.bindVertexArray(gl.createVertexArray());
    _canvas.addEventListener("webglcontextlost", () => this._fail());
  }

  /** Sets the map being made, its countries boards in steps or, `rolling`, each a piece of its own with hills (the relief maps' look, map/redesign/relief).
   *  Null where the graphics card has no drawing to deep textures: the page keeps its flat map */
  static on(canvas: HTMLCanvasElement, rolling = false): CampaignRelief | null {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;
    return new CampaignRelief(canvas, gl, rolling);
  }

  /** Makes it out of sight, a little a frame while `may` says so, for a page and a part for the nodes of these sizes */
  prepare(area: MapArea, box: { width: number; height: number }, may: () => boolean): void {
    this._area = area;
    this._box = box;
    const go = (): void => {
      if (this._open || this._failed || this._seen) return;
      if (may() && this._work(1)) this._draw();
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }

  /** Opens it, its land laid out under the part of the page the nodes stand in */
  show(area: MapArea): void {
    this._area = area;
    if (this._open || this._failed) return;
    this._open = true;
    window.addEventListener("pointermove", this._onMove);
    this._last = 0;
    const draw = (now: number): void => {
      if (!this._open || this._failed) return;
      const took = this._last ? now - this._last : 0;
      this._last = now;
      const box = this._canvas.getBoundingClientRect();
      if (box.width > 1 && box.height > 1) this._box = box;
      const laying = !this._work(took > 30 ? 1 : 3);
      if (!laying) {
        this._slow = took > 30 ? this._slow + 1 : Math.max(0, this._slow - 0.5);
        if (this._slow > 12 && this._fine > 0.5) { this._fine *= 0.72; this._slow = 0; }
      }
      if (this._land) this._draw();
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  hide(): void { this._open = false; window.removeEventListener("pointermove", this._onMove); }

  private _fail(): void {
    if (this._failed) return;
    this._failed = true;
    this.hide();
    this.onReady?.(false);
  }

  /** Does up to `most` pieces of what is still to do before the land lies as the page now is; true when it does */
  private _work(most: number): boolean {
    try {
      if (!this._programs) {
        if (!Object.values(this._builds).every((b) => b.ready())) return false;
        const { ground, things, heights, light } = this._builds;
        this._programs = { ground: ground.take(), things: things.take(), heights: heights.take(), light: light.take() };
      }
      // drawn a little finer than the screen, which smooths the edges, but never more than a 1440-line picture's worth
      const box = this._box, scale = Math.min((window.devicePixelRatio || 1) * this._fine, Math.sqrt(3.9e6 / (box.width * box.height)));
      const w = Math.round(box.width * scale), h = Math.round(box.height * scale), a = this._area, key = [w, h, a.left, a.top, a.width, a.height].map(Math.round).join(" ");
      if (this._land?.key === key) { this._drop(); return true; }
      if (this._next?.land.key !== key) { this._drop(); this._begin(key, w, h, scale); }
      const { land, jobs } = this._next!;
      for (let k = 0; k < most && jobs.length; k++) jobs.shift()!();
      if (jobs.length) return false;
      const old = this._land, gl = this._gl;
      gl.deleteRenderbuffer(this._next!.depth);
      this._next = null;
      this._land = land;
      if (old) { gl.deleteTexture(old.laid); gl.deleteTexture(old.heights); }
      return true;
    } catch (e) { console.warn(e); this._fail(); return false; }
  }

  /** Lets go of a land half laid for a size the page no longer has */
  private _drop(): void {
    if (!this._next) return;
    const { land, depth } = this._next, gl = this._gl;
    gl.deleteTexture(land.laid);
    gl.deleteTexture(land.heights);
    gl.deleteRenderbuffer(depth);
    this._next = null;
  }

  private _texture(w: number, h: number, inside: number, format: number, type: number, filter: number): WebGLTexture {
    const gl = this._gl, t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, null);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, filter);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** The land for the page as it now is, cut into jobs */
  private _begin(key: string, w: number, h: number, scale: number): void {
    const gl = this._gl, a = this._area, unit = Math.min(a.height, a.width * 0.78) * scale, { ground, things, heights } = this._programs!, jobs: Array<() => void> = [];
    const land: Land = { key, w, h, unit, laid: this._texture(w, h, gl.RG32UI, gl.RG_INTEGER, gl.UNSIGNED_INT, gl.NEAREST), heights: this._texture(w, h, gl.R16F, gl.RED, gl.HALF_FLOAT, gl.LINEAR) };
    const depth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    this._next = { land, depth, jobs };
    const place = (x: number, y: number): [number, number] => [((a.left + (x / 100) * a.width) * scale) / unit, (h - (a.top + (y / 100) * a.height) * scale) / unit];
    const spots = Object.values(CAMPAIGN_SPOTS), upright = a.width < a.height * 0.9;
    const onto = (p: WebGLProgram, target: WebGLTexture, deep: boolean): ((name: string) => WebGLUniformLocation | null) => {
      const at = (name: string): WebGLUniformLocation | null => gl.getUniformLocation(p, name);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this._frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep ? depth : null);
      if (deep) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
      gl.viewport(0, 0, w, h);
      gl.useProgram(p);
      gl.uniform2f(at("res"), w, h);
      gl.uniform1f(at("unit"), unit);
      gl.uniform4fv(at("spot"), spots.flatMap((s) => [...place(...s.at), s.wide, s.land]));
      return at;
    };
    for (let k = 0, n = LAYING.strips; k < n; k++) jobs.push(() => {
      const at = onto(ground, land.laid, true);
      gl.uniform3fv(at("stain"), spots.flatMap((s) => s.stain));
      gl.uniform3f(at("rose"), ...place(...(upright ? [88, 97] : [94.5, 86]) as [number, number]), upright ? 0.075 : 0.088);
      gl.uniform3fv(at("ship"), upright ? [0, 0, 99, 0, 0, 99, 0, 0, 99] : [...place(58, 12), 0.35, ...place(42.5, 7.5), 2.7, ...place(8, 91), -0.3]);
      if (k === 0) gl.clearBufferfv(gl.DEPTH, 0, [1]);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, Math.floor((h * k) / n), w, Math.ceil(h / n) + 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
      gl.flush();
    });
    for (const [tuft, cell] of [[0, CELL], [1, TUFT]]) {
      const across = Math.ceil(w / unit / cell) + 2, all = across * (Math.ceil(h / unit / cell) + 2);
      for (let first = 0; first < all; first += LAYING.cells) jobs.push(() => {
        const at = onto(things, land.laid, true);
        gl.uniform1i(at("across"), across);
        gl.uniform1i(at("first"), first);
        gl.uniform1i(at("tuft"), tuft);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(LAYING.cells, all - first));
        gl.flush();
      });
    }
    jobs.push(() => {
      gl.activeTexture(gl.TEXTURE0);
      const at = onto(heights, land.heights, false);
      gl.bindTexture(gl.TEXTURE_2D, land.laid);
      gl.uniform1i(at("laid"), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.flush();
    });
  }

  private _draw(): void {
    const gl = this._gl, land = this._land!, { w, h, unit } = land, p = this._programs!.light, high = h / unit, wide = w / unit;
    if (this._canvas.width !== w || this._canvas.height !== h) { this._canvas.width = w; this._canvas.height = h; }
    for (const [k, to] of [[0, this._x], [1, this._y]] as const) this._lean[k] += (to - this._lean[k]) * 0.07;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, w, h);
    gl.useProgram(p);
    [land.laid, land.heights].forEach((t, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.uniform1i(gl.getUniformLocation(p, "laid"), 0);
    gl.uniform1i(gl.getUniformLocation(p, "heights"), 1);
    gl.uniform2f(gl.getUniformLocation(p, "res"), w, h);
    gl.uniform1f(gl.getUniformLocation(p, "unit"), unit);
    gl.uniform1f(gl.getUniformLocation(p, "time"), (performance.now() / 1000) % 3600);
    gl.uniform3f(gl.getUniformLocation(p, "lamp"), wide * (0.08 + 0.34 * this._lean[0]), high * (1.12 - 0.3 * this._lean[1]), 0.82);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!this._seen) { this._seen = true; this.onReady?.(true); }
  }
}
