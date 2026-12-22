// The workshop the sets stand in, as light: a tall paned window over the player's left shoulder, the work lamp's warm pool on the bench, pale walls and
// a dark line of shelves. It lights every surface from the side it faces (its harmonics) and shows in every glossy one (its cube, blurred level by
// level for the rougher finishes). Worked out here from a few shapes, so there is nothing to download and it is the same on every machine.
//
// The lamp itself is the scene's directional light, the only one that throws shadows; this is everything else in the room.

import { Color3, Constants, RawCubeTexture, SphericalHarmonics, SphericalPolynomial, Texture, Vector3, type Scene } from "@babylonjs/core";
import { ToHalfFloat } from "@babylonjs/core/Misc/textureTools";

export interface StudioLook {
  /** toward the lamp */
  lamp: Vector3;
  lampColor: Color3;
  /** the light from the window, at the strength level ground should take from it */
  window: Color3;
  /** what the bench and the set throw back up */
  bounce: Color3;
  wallTop: Color3;
  wallLow: Color3;
}

/** How brightly each part of the room shines: the window as a glossy finish mirrors it, and as it lights things (a real one is far brighter than any wall; the lacquer needs that and the shade must not be flooded by it) */
const ROOM = { paneShine: 9, paneLight: 3.1, wall: 0.4, bounce: 0.85, halo: 1.3, shelf: 0.22 };
/** The window's bearing from the lamp's (degrees round), its half width, sill and head on a wall one unit off */
const WINDOW = { turn: 158, half: 0.62, sill: 0.16, head: 1.3, bar: 0.02 };

const smooth = (a: number, b: number, v: number): number => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const cell = (n: number): number => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

/** The light arriving from direction (x, y, z), written into `out` */
function roomLight(look: StudioLook, shine: boolean): (x: number, y: number, z: number, out: Float64Array) => void {
  const b = Math.atan2(look.lamp.z, look.lamp.x) + (WINDOW.turn * Math.PI) / 180;
  const nx = Math.cos(b), nz = Math.sin(b), rx = -nz, rz = nx;
  const l = look.lamp, w = look.window, wt = look.wallTop, wl = look.wallLow, g = look.bounce, k = look.lampColor;
  const pane = shine ? ROOM.paneShine : ROOM.paneLight;
  return (x, y, z, out) => {
    // walls and ceiling, a shade darker overhead
    const t = smooth(0, 0.9, y), wall = ROOM.wall * (1 - 0.25 * t);
    let r = (wl.r + (wt.r - wl.r) * t) * wall, gg = (wl.g + (wt.g - wl.g) * t) * wall, bb = (wl.b + (wt.b - wl.b) * t) * wall;
    // shelves along the foot of the walls, uneven, so a turned cap has a dark line running round it
    if (shine) {
      const bearing = (Math.atan2(z, x) / (Math.PI * 2) + 0.5) * 22, c = Math.floor(bearing), top = 0.06 + cell(c) * 0.2;
      const s = (1 - smooth(top - 0.015, top + 0.015, y)) * smooth(-0.12, -0.05, y) * (1 - ROOM.shelf);
      r *= 1 - s; gg *= 1 - s * 1.02; bb *= 1 - s * 1.08;
    }
    // the bench under the lamp
    const down = smooth(0.02, -0.3, y) * ROOM.bounce;
    if (down > 0) { const keep = 1 - smooth(0.02, -0.3, y); r = r * keep + g.r * down; gg = gg * keep + g.g * down; bb = bb * keep + g.b * down; }
    // the lamp's shade glowing round the bulb
    const dl = x * l.x + y * l.y + z * l.z;
    const halo = smooth(0.8, 0.99, dl) * ROOM.halo;
    r += k.r * halo; gg += k.g * halo; bb += k.b * halo;
    // the window: two by three panes, brighter toward the sky
    const facing = x * nx + z * nz;
    if (facing > 0.05) {
      const u = (x * rx + z * rz) / facing, v = y / facing;
      const e = shine ? 0.012 : 0.05;
      let p = smooth(WINDOW.half + e, WINDOW.half - e, Math.abs(u)) * smooth(WINDOW.sill - e, WINDOW.sill + e, v) * smooth(WINDOW.head + e, WINDOW.head - e, v);
      if (p > 0) {
        if (shine) {
          const third = (WINDOW.head - WINDOW.sill) / 3;
          p *= smooth(WINDOW.bar, WINDOW.bar + e, Math.abs(u)) * smooth(WINDOW.bar, WINDOW.bar + e, Math.abs(v - WINDOW.sill - third)) * smooth(WINDOW.bar, WINDOW.bar + e, Math.abs(v - WINDOW.sill - third * 2));
        }
        p *= pane * (0.75 + 0.35 * smooth(WINDOW.sill, WINDOW.head, v));
        r += w.r * p; gg += w.g * p; bb += w.b * p;
      }
    }
    out[0] = r; out[1] = gg; out[2] = bb;
  };
}

/** GL cube faces, +x -x +y -y +z -z, each texel's direction from its (s, t) in -1..1 */
const FACES: ((s: number, t: number) => [number, number, number])[] = [
  (s, t) => [1, -t, -s], (s, t) => [-1, -t, s], (s, t) => [s, 1, t], (s, t) => [s, -1, -t], (s, t) => [s, -t, 1], (s, t) => [-s, -t, -1],
];

/** The lobe a finish this rough gathers its shine from, as directions about +z with weights */
function lobe(alpha: number, count: number): Float64Array {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    let v = 0;
    for (let n = i, f = 0.5; n; n >>= 1, f *= 0.5) v += (n & 1) * f;
    const u = (i + 0.5) / count, phi = v * Math.PI * 2;
    const c = Math.sqrt((1 - u) / (1 + (alpha * alpha - 1) * u)), s = Math.sqrt(1 - c * c);
    // the half vector turned into the direction it mirrors
    const z = 2 * c * c - 1;
    if (z > 0) out.push(2 * c * s * Math.cos(phi), 2 * c * s * Math.sin(phi), z);
  }
  return Float64Array.from(out);
}

const SIZE = 128, SAMPLES = [1, 14, 40, 72, 140, 220, 260, 260];

/** The room as a cube to mirror and harmonics to light by. Dispose it with the map. */
export function studio(scene: Scene, look: StudioLook): RawCubeTexture {
  const light = roomLight(look, true), px = new Float64Array(3);
  const levels = Math.log2(SIZE);
  let cube: RawCubeTexture | null = null;
  for (let m = 0; m <= levels; m++) {
    const n = SIZE >> m;
    // the engine takes level 0.8 * log2(size * alpha) for a finish of roughness alpha (squared)
    const dirs = m === 0 ? null : lobe(Math.min(1, Math.pow(2, m / 0.8) / SIZE), SAMPLES[m]);
    const faces = FACES.map((dir) => {
      const data = new Uint16Array(n * n * 4);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const d = dir(((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1), len = Math.hypot(d[0], d[1], d[2]);
        const dx = d[0] / len, dy = d[1] / len, dz = d[2] / len;
        let r = 0, g = 0, b = 0;
        if (!dirs) { light(dx, dy, dz, px); r = px[0]; g = px[1]; b = px[2]; }
        else {
          // a frame about the direction
          const flat = Math.abs(dy) > 0.99, ax = flat ? 1 : 0, ay = flat ? 0 : 1;
          let tx = ay * dz, ty = -ax * dz, tz = ax * dy - ay * dx;
          const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
          const bx = dy * tz - dz * ty, by = dz * tx - dx * tz, bz = dx * ty - dy * tx;
          let all = 0;
          for (let q = 0; q < dirs.length; q += 3) {
            const a = dirs[q], c = dirs[q + 1], w = dirs[q + 2];
            light(tx * a + bx * c + dx * w, ty * a + by * c + dy * w, tz * a + bz * c + dz * w, px);
            r += px[0] * w; g += px[1] * w; b += px[2] * w; all += w;
          }
          r /= all; g /= all; b /= all;
        }
        const o = (y * n + x) * 4;
        data[o] = ToHalfFloat(r); data[o + 1] = ToHalfFloat(g); data[o + 2] = ToHalfFloat(b); data[o + 3] = 0x3c00;
      }
      return data;
    });
    if (!cube) cube = new RawCubeTexture(scene, faces, SIZE, Constants.TEXTUREFORMAT_RGBA, Constants.TEXTURETYPE_HALF_FLOAT, true, false, Texture.TRILINEAR_SAMPLINGMODE);
    else {
      // the engine writes a level at the texture's own size, so it is told the level's
      const tex = cube.getInternalTexture()!, engine = scene.getEngine() as unknown as { updateRawCubeTexture(t: unknown, d: ArrayBufferView[], f: number, y: number, i: boolean, c: null, l: number): void };
      tex.width = tex.height = n;
      engine.updateRawCubeTexture(tex, faces, Constants.TEXTUREFORMAT_RGBA, Constants.TEXTURETYPE_HALF_FLOAT, false, null, m);
      tex.width = tex.height = SIZE;
    }
  }
  cube!.name = "studioCube";
  cube!.gammaSpace = false;
  cube!.sphericalPolynomial = harmonics(look);
  return cube!;
}

/** The room's light by the direction a surface faces */
export function harmonics(look: StudioLook): SphericalPolynomial {
  const light = roomLight(look, false), px = new Float64Array(3), sh = new SphericalHarmonics(), N = 6000;
  const d = new Vector3(), c = new Color3();
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963229728653;
    d.set(Math.cos(a) * r, y, Math.sin(a) * r);
    light(d.x, d.y, d.z, px);
    c.set(px[0], px[1], px[2]);
    sh.addLight(d, c, (4 * Math.PI) / N);
  }
  sh.convertIncidentRadianceToIrradiance();
  sh.convertIrradianceToLambertianRadiance();
  return SphericalPolynomial.FromHarmonics(sh);
}
