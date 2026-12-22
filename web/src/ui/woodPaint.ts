// The interface's timber (ui/skin.css): pale maple for the boards, walnut for the dark ones, birch for tiles and labels, a planked bench top for the
// full screens. Each repeats without a seam. They are painted by loop/scripts/ui-woods.mjs and kept as pictures (web/public/ui/): painted as the page
// loads, they held the graphics card up for half a second. The timber itself is shared with the campaign's relief (ui/campaignMap.ts).

/** Noise that wraps at `per` cells, and the timber made of it */
export const TIMBER_GLSL = `
  float cell(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float wrapNoise(vec2 p, vec2 per, float seed) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    vec2 a = mod(i, per) + seed * 17.0, b = mod(i + 1.0, per) + seed * 17.0;
    return mix(mix(cell(a), cell(vec2(b.x, a.y)), f.x), mix(cell(vec2(a.x, b.y)), cell(b), f.x), f.y);
  }
  // sawn timber, its grain along x: x the light caught by the figure, y how late in the year's ring, z fibre and pores
  vec3 timber(vec2 uv, vec2 per, float rings, float wild, float seed) {
    float bend = wrapNoise(uv * vec2(2.0, 1.0) * per, vec2(2.0, 1.0) * per, seed) + 0.42 * wrapNoise(uv * vec2(3.0, 3.0) * per, vec2(3.0, 3.0) * per, seed + 1.0) + 0.1 * wrapNoise(uv * vec2(9.0, 9.0) * per, vec2(9.0, 9.0) * per, seed + 2.0) + 0.02 * wrapNoise(uv * vec2(31.0, 40.0) * per, vec2(31.0, 40.0) * per, seed + 7.0);
    float r = uv.y * rings * per.y + bend * wild, f = fract(r);
    // a wet year and a dry one: no two rings as dark, and each with fainter ones inside it
    float year = 0.25 + 0.75 * cell(vec2(mod(floor(r), rings * per.y), seed + 40.0)), thin = fract(r * 3.0);
    float late = smoothstep(0.1, 0.93, f) * (1.0 - smoothstep(0.93, 1.0, f)) * year + 0.22 * smoothstep(0.3, 0.9, thin) * (1.0 - smoothstep(0.9, 1.0, thin));
    float fibre = 0.6 * wrapNoise(uv * vec2(9.0, 150.0) * per, vec2(9.0, 150.0) * per, seed + 3.0) + 0.4 * wrapNoise(uv * vec2(23.0, 290.0) * per, vec2(23.0, 290.0) * per, seed + 4.0);
    float pore = smoothstep(0.76, 0.93, wrapNoise(uv * vec2(30.0, 170.0) * per, vec2(30.0, 170.0) * per, seed + 5.0)) * (0.35 + 0.65 * late);
    float figure = wrapNoise(uv * vec2(8.0, 2.0) * per, vec2(8.0, 2.0) * per, seed + 6.0);
    return vec3(figure, late, (fibre - 0.5) * 0.8 - pore * 0.55);
  }`;

export const QUAD_GLSL = "#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }";

/** A program the graphics card is building beside the page's work. `ready` asks how it stands without waiting for it (a card that cannot say is taken
 *  at its word); `take` waits for it, if it must, and throws where the card will not have it */
export interface Build { ready(): boolean; take(): WebGLProgram }

export function build(gl: WebGL2RenderingContext, fragment: string, vertex = QUAD_GLSL): Build {
  const aside = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null, p = gl.createProgram()!;
  const parts = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([kind, text]) => {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(p, s);
    return s;
  });
  gl.linkProgram(p);
  return {
    ready: () => !aside || !!gl.getProgramParameter(p, aside.COMPLETION_STATUS_KHR),
    take: () => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`interface shader: ${parts.map((s) => gl.getShaderInfoLog(s)).join(" ")} ${gl.getProgramInfoLog(p)}`);
      for (const s of parts) gl.deleteShader(s);
      return p;
    },
  };
}

interface Board { name: string; wide: number; high: number; light: [number, number, number]; dark: [number, number, number]; rings: number; wild: number; depth: number; planks: number }
/** Sizes in the page's pixels, painted half as fine again; colours as the eye sees them */
const BOARDS: Board[] = [
  { name: "maple", wide: 640, high: 240, light: [0.945, 0.775, 0.52], dark: [0.74, 0.49, 0.26], rings: 15, wild: 3.4, depth: 0.6, planks: 0 },
  { name: "walnut", wide: 640, high: 240, light: [0.42, 0.262, 0.155], dark: [0.2, 0.108, 0.055], rings: 17, wild: 4.2, depth: 0.95, planks: 0 },
  { name: "birch", wide: 384, high: 192, light: [0.985, 0.905, 0.755], dark: [0.885, 0.73, 0.525], rings: 13, wild: 2.8, depth: 0.55, planks: 0 },
  { name: "bench", wide: 1200, high: 600, light: [0.37, 0.228, 0.135], dark: [0.165, 0.088, 0.045], rings: 11, wild: 3, depth: 0.95, planks: 4 },
];
const FINE = 1.5;

const BOARD_GLSL = `#version 300 es
  precision highp float;
  uniform vec2 size; uniform vec3 pale, deep; uniform vec4 look; uniform float planks;
  out vec4 colour;
  ${TIMBER_GLSL}
  void main() {
    vec2 uv = gl_FragCoord.xy / size;
    float seed = look.w, seam = 0.0, shade = 1.0;
    if (planks > 0.5) {
      // boards laid side by side, each cut from its own tree and its ends set over the middle of the next
      float row = floor(uv.y * planks), y = fract(uv.y * planks), x = uv.x + mod(row, 2.0) * 0.5 + row * 0.13;
      float end = abs(fract(x) - 0.5) * size.x, side = min(y, 1.0 - y) * size.y / planks;
      float gap = min(side, 0.5 * size.x - end);
      seam = 1.0 - smoothstep(0.8, 2.6, gap);
      shade = 0.84 + 0.3 * cell(vec2(row * 7.0 + 3.0, 11.0)) + 0.06 * smoothstep(7.0, 2.0, gap) * step(0.5, y);
      seed += row * 3.0;
      uv = vec2(fract(x), y);
    }
    vec3 t = timber(uv, vec2(1.0), look.x, look.y, seed);
    vec3 c = mix(pale, deep, clamp(look.z * (t.y * 0.72 + 0.1) - t.z * 0.42, 0.0, 1.0));
    c *= (0.955 + 0.09 * t.x) * shade;
    colour = vec4(mix(c, deep * 0.22, seam * 0.9), 1.0);
  }`;

/** Paints the boards, each as a JPEG's data URL; loop/scripts/ui-woods.mjs saves them to web/public/ui/, where the stylesheet finds them */
export function paintWoods(): Array<{ name: string; image: string }> {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { antialias: false, depth: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error("no WebGL2");
  const p = build(gl, BOARD_GLSL).take(), at = (n: string) => gl.getUniformLocation(p, n);
  gl.useProgram(p);
  gl.bindVertexArray(gl.createVertexArray());
  return BOARDS.map((b, n) => {
    const w = (canvas.width = Math.round(b.wide * FINE)), h = (canvas.height = Math.round(b.high * FINE));
    gl.viewport(0, 0, w, h);
    gl.uniform2f(at("size"), w, h);
    gl.uniform3fv(at("pale"), b.light);
    gl.uniform3fv(at("deep"), b.dark);
    gl.uniform4f(at("look"), b.rings, b.wild, b.depth, n + 1);
    gl.uniform1f(at("planks"), b.planks);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return { name: b.name, image: canvas.toDataURL("image/jpeg", 0.88) };
  });
}
