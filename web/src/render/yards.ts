// Yards (render/polish.ts "yards"): where each side may set its men down, drawn on the ground while the field is being laid out. A line in the side's own colour runs
// round all of it and down the middle, and when a man was refused, or the first hints ask for it (`ask`), the ground inside is washed with that colour for a moment,
// all but where the unit in hand has no room. It is the placement rule itself, worked out on a plan (map/placementValidator.ts: the zones, less the hazards, with the
// trees and houses for holes, and the water wider for a wide unit), and no more than the set's own ground (map/fieldEdge.ts), so it fits every map: the old build's strips and centre line
// (GUIDES, map/redesign/kit.ts), cut for a bare island, ran past the rim on fourteen of them, and with this on none of them is shown. Drawn only, from the render loop.

import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Effect } from "@babylonjs/core/Materials/effect";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Vector2, Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector";
import { TEAM_COLORS } from "../data/factionColors";
import { farFrom, type FieldEdge, type FieldLayout } from "../map/fieldEdge";
import { HAZARD_ROOM } from "../map/placementValidator";
import { groundHeightAt, markStatic } from "../map/terrain";
import { seededRandom, withOwnRandom } from "../physics/random";
import { floorNow } from "./floor";

/**
 * The line is .wide m broad, .line strong when nothing is asked and whole when it is; the wash .wash strong. The plan is worked out in cells .cell m on a side, no nearer
 * the shore than .shore m, and laid .lift m over the ground. They come in .come s and a wash goes again in .go s.
 */
export const YARDS = { wide: 0.3, line: 0.5, wash: 0.3, cell: 0.5, shore: 0.25, lift: 0.06, come: 0.5, go: 0.9 };
/** The most the plan can hold of a distance, m either way of what it is counted from */
const DEEP = 4, ROOM = 2;
/** Ground that rises more than this along a cell of the sheet is a ledge: nothing is drawn down its face */
const STEEP = 0.9;

Effect.ShadersStore["yardsVertexShader"] = `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec2 vAt;
void main(void) { vAt = position.xz; gl_Position = worldViewProjection * vec4(position, 1.0); }`;
Effect.ShadersStore["yardsFragmentShader"] = `
precision highp float;
varying vec2 vAt;
uniform sampler2D plan;
uniform vec4 place;
uniform vec4 look;
uniform vec2 body;
uniform vec3 red;
uniform vec3 blue;
void main(void) {
  vec4 p = texture2D(plan, (vAt - place.xy) * place.zw);
  float left = step(vAt.x, 0.0);
  float d = min(p.r * ${(DEEP * 2).toFixed(1)} - ${DEEP.toFixed(1)}, abs(vAt.x)), room = min(p.g * ${(DEEP * 2).toFixed(1)} - ${ROOM.toFixed(1)} - body.x, p.b * ${(DEEP * 2).toFixed(1)} - ${ROOM.toFixed(1)} - body.x * ${HAZARD_ROOM.toFixed(2)});
  float soft = clamp(fwidth(p.r * ${(DEEP * 2).toFixed(1)}), 0.03, 0.4);
  float line = smoothstep(-soft, soft, d) * (1.0 - smoothstep(body.y - soft, body.y + soft, d));
  float band = abs(fract((vAt.x + vAt.y) * 0.36) - 0.5) * 2.0;
  float wash = smoothstep(-soft, soft, d) * smoothstep(-0.06, 0.06, room) * (0.62 + 0.38 * smoothstep(0.42, 0.58, band));
  vec2 own = mix(look.zw, look.xy, left);
  float strength = max(own.x * line, own.y * wash);
  gl_FragColor = vec4(mix(blue, red, left), strength);
}`;

export class Yards {
  private _mesh!: Mesh;
  private _mat!: ShaderMaterial;
  private _plan: RawTexture | null = null;
  private _building: Generator<void, void> | null = null;
  private _done = false;
  private _shown = 0;
  /** of each side: how far its wash has come, and how many seconds more it is asked for */
  private readonly _washed = [0, 0];
  private readonly _askedFor = [0, 0];
  /** How strong a wash the ground bears: whole by day, on the dark grounds of a night less, where it glared */
  private _bears = 1;
  /** the strength of red's line and wash, and of blue's */
  private readonly _look = new Vector4();
  private readonly _body = new Vector2();
  /** How long the last map's plan took, ms */
  lastBuild = 0;
  private _known: { x0: number; z0: number; nx: number; nz: number; bytes: Uint8Array } | null = null;

  constructor(private readonly _scene: Scene, private readonly _layout: () => FieldLayout, private readonly _edge: FieldEdge) {
    withOwnRandom(() => {
      const mat = (this._mat = new ShaderMaterial("yards", _scene, "yards", { attributes: ["position"], uniforms: ["worldViewProjection", "place", "look", "body", "red", "blue"], samplers: ["plan"], needAlphaBlending: true }));
      mat.disableDepthWrite = true;
      mat.zOffset = -1;
      mat.setColor3("red", TEAM_COLORS[0].toLinearSpace());
      mat.setColor3("blue", TEAM_COLORS[1].toLinearSpace());
      const mesh = (this._mesh = new Mesh("yards", _scene));
      mesh.material = mat;
      mesh.isPickable = false;
      mesh.alwaysSelectAsActiveMesh = true;
      mesh.alphaIndex = 0; // under the men's discs and the slab of the one in hand
      mesh.setEnabled(false);
      _scene.getGlowLayerByName("glow")?.addExcludedMesh(mesh);
      markStatic([mesh]);
    }, seededRandom(0x7a2d5));
  }

  /** Another map, or a level's own set on it */
  forget(): void {
    this._done = false;
    this._building = this._known = null;
    this._rest();
  }

  private _rest(): void {
    this._shown = 0;
    this._washed.fill(0);
    this._askedFor.fill(0);
    if (this._mesh.isEnabled()) this._mesh.setEnabled(false);
  }

  /** The ground a side's men may stand on, or with no side named both sides', is washed in its colour for so many seconds; `alone`: and no other's */
  ask(seconds: number, team?: number, alone = false): void {
    for (const t of [0, 1]) {
      if (team === undefined || team === t) this._askedFor[t] = Math.max(this._askedFor[t], seconds);
      else if (alone) this._askedFor[t] = 0;
    }
  }

  /** What is on the ground now, for the checks: the strength of red's line and wash, and of blue's */
  get bears(): number { return this._bears; }
  get strength(): [number, number, number, number] { return this._mesh.isEnabled() ? [this._look.x, this._look.y, this._look.z, this._look.w] : [0, 0, 0, 0]; }

  /** What the plan has of a place, for the checks: how far in from the line it lies, and how far from what stands on the field and from its hazards, m; null off the plan or before it is known */
  at(x: number, z: number): { far: number; room: number; dry: number } | null {
    const k = this._known, i = k ? Math.floor((x - k.x0) / YARDS.cell) : -1, j = k ? Math.floor((z - k.z0) / YARDS.cell) : -1;
    if (!k || i < 0 || j < 0 || i >= k.nx || j >= k.nz) return null;
    const o = (j * k.nx + i) * 4, m = (DEEP * 2) / 255;
    return { far: k.bytes[o] * m - DEEP, room: k.bytes[o + 1] * m - ROOM, dry: k.bytes[o + 2] * m - ROOM };
  }

  /** Once a drawn frame: whether the field is being laid out, whose ground is to be shown, and how wide the unit in hand stands */
  sync(dt: number, on: boolean, sides: { red: boolean; blue: boolean }, radius: number): void {
    const Y = YARDS;
    if (!on) { this._rest(); return; }
    if (!this._done && !this._work(4)) return;
    if (!this._plan) return; // (a map with nowhere to stand)
    const ease = (k: number): number => k * k * (3 - 2 * k);
    this._shown = Math.min(1, this._shown + dt / Y.come);
    const own = [sides.red, sides.blue].flatMap((shown, t) => {
      this._washed[t] = this._askedFor[t] > 0 ? Math.min(1, this._washed[t] + dt / 0.16) : Math.max(0, this._washed[t] - dt / Y.go);
      this._askedFor[t] = Math.max(0, this._askedFor[t] - dt);
      const wash = shown ? ease(this._washed[t]) : 0;
      return [shown ? ease(this._shown) * (Y.line + (1 - Y.line) * wash) : 0, Y.wash * this._bears * wash];
    });
    this._look.set(own[0], own[1], own[2], own[3]);
    this._body.set(radius, Y.wide);
    this._mat.setVector4("look", this._look);
    this._mat.setVector2("body", this._body);
    if (!this._mesh.isEnabled()) this._mesh.setEnabled(true);
  }

  /** Goes on with the plan for about so many milliseconds; true once it is laid */
  private _work(ms: number): boolean {
    if (!this._edge.known) return false; // (main.ts has it worked out first)
    const t0 = performance.now();
    if (!this._building) this.lastBuild = 0;
    const building = (this._building ??= this._build());
    for (;;) {
      const step = building.next(), spent = performance.now() - t0;
      if (!step.done && spent < ms) continue;
      this.lastBuild += spent;
      if (step.done) { this._building = null; this._done = true; }
      return this._done;
    }
  }

  private *_build(): Generator<void, void> {
    const { zones, hazards, obstacles } = this._layout(), { cell, shore } = YARDS;
    this._plan?.dispose();
    this._plan = null;
    const side = (team: number) => zones.filter((q) => q.team === team).map((q) => ({ x0: q.center.x - q.size.x / 2, x1: q.center.x + q.size.x / 2, z0: q.center.z - q.size.z / 2, z1: q.center.z + q.size.z / 2 }));
    const red = side(0), blue = side(1), all = [...red, ...blue];
    if (all.length === 0) return;
    // the plan's corner, a little out from the zones, and never past what is known of the field
    const down = (v: number, most: number): number => Math.floor(Math.max(v - 2, -most) / cell) * cell, up = (v: number, most: number): number => Math.ceil(Math.min(v + 2, most) / cell) * cell;
    const x0 = down(Math.min(...all.map((q) => q.x0)), 110), x1 = up(Math.max(...all.map((q) => q.x1)), 110), z0 = down(Math.min(...all.map((q) => q.z0)), 102), z1 = up(Math.max(...all.map((q) => q.z1)), 102);
    const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell), cells = nx * nz, on = new Uint8Array(cells), room = new Float32Array(cells), dry = new Float32Array(cells);
    /** How far a place lies out from the nearest of some boxes and discs, less than 0 in one */
    const off = (x: number, z: number, of: readonly { center: Vector3; radius?: number; halfX?: number; halfZ?: number }[]): number => {
      let least = DEEP * 2;
      for (const q of of) {
        const dx = Math.abs(x - q.center.x), dz = Math.abs(z - q.center.z);
        least = Math.min(least, q.radius !== undefined ? Math.hypot(dx, dz) - q.radius : Math.max(dx - q.halfX!, dz - q.halfZ!));
      }
      return least;
    };
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell, o = j * nx + i;
        room[o] = off(x, z, obstacles);
        dry[o] = off(x, z, hazards);
        on[o] = (x < 0 ? red : blue).some((q) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) && this._edge.at(x, z) >= shore && dry[o] > HAZARD_ROOM * 0.5 ? 1 : 0;
      }
      if (j % 6 === 5) yield;
    }
    // how far every cell lies in from the line, less than 0 past it; rubbed smooth, since a coast on a plan of squares is a stair
    const inside = farFrom(on, 0, nx, nz);
    yield;
    const outside = farFrom(on, 1, nx, nz);
    let far = new Float32Array(cells), next = new Float32Array(cells);
    for (let o = 0; o < cells; o++) far[o] = Math.max(-DEEP, Math.min(DEEP, ((on[o] ? inside[o] - 1.5 : 1.5 - outside[o]) * cell) / 3));
    yield;
    for (let pass = 0; pass < 3; pass++) {
      for (const [n, step, m, line] of [[nx, 1, nz, nx], [nz, nx, nx, 1]]) {
        for (let b = 0; b < m; b++) for (let a = 0; a < n; a++) {
          const o = b * line + a * step;
          next[o] = (far[o - (a > 0 ? step : 0)] + 2 * far[o] + far[o + (a < n - 1 ? step : 0)]) / 4;
        }
        [far, next] = [next, far];
      }
      yield;
    }
    const bytes = new Uint8Array(cells * 4), byte = (v: number): number => Math.max(0, Math.min(255, Math.round((v / (DEEP * 2)) * 255)));
    for (let o = 0; o < cells; o++) { bytes[o * 4] = byte(far[o] + DEEP); bytes[o * 4 + 1] = byte(room[o] + ROOM); bytes[o * 4 + 2] = byte(dry[o] + ROOM); bytes[o * 4 + 3] = 255; }
    yield;
    // how light the ground is, by the set's own plan of it
    const floor = floorNow();
    let light = 0, seen = 0;
    if (floor) for (let o = 0; o < cells; o += 37) {
      const c = on[o] ? floor.cell(x0 + ((o % nx) + 0.5) * cell, z0 + (Math.floor(o / nx) + 0.5) * cell) : -1;
      if (c < 0 || !floor.kind[c]) continue;
      const [r, g, b] = [0, 1, 2].map((k) => (floor.rgb[c * 3 + k] / 255) ** 2);
      light += 0.21 * r + 0.72 * g + 0.07 * b; seen++;
    }
    this._bears = seen ? Math.max(0.4, Math.min(1, (light / seen - 0.2) / 0.4)) : 1; // (0.6 and more by day, 0.35 on the night's grounds)
    yield;
    // the sheet, on the grid the set's own ground is laid on, wherever any of the plan's ground is near
    const grid = floor?.grid || 2, i0 = Math.floor(x0 / grid), i1 = Math.ceil(x1 / grid), j0 = Math.floor(z0 / grid), j1 = Math.ceil(z1 / grid), wide = i1 - i0 + 1, high = new Float32Array(wide * (j1 - j0 + 1));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) high[(j - j0) * wide + i - i0] = groundHeightAt(i * grid, j * grid);
      if (j % 8 === 7) yield;
    }
    const positions: number[] = [], indices: number[] = [], given = new Int32Array(high.length).fill(-1);
    const point = (o: number): number => {
      if (given[o] < 0) { given[o] = positions.length / 3; positions.push((i0 + (o % wide)) * grid, high[o] + YARDS.lift, (j0 + Math.floor(o / wide)) * grid); }
      return given[o];
    };
    const near = (x: number, z: number): boolean => { const i = Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / cell))), j = Math.max(0, Math.min(nz - 1, Math.floor((z - z0) / cell))); return far[j * nx + i] > -0.75 * grid; };
    for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < i1 - i0; i++) {
      const a = j * wide + i, h = [high[a], high[a + 1], high[a + wide], high[a + wide + 1]];
      if (Math.max(...h) - Math.min(...h) > STEEP * grid + 0.05 || !near((i0 + i + 0.5) * grid, (j0 + j + 0.5) * grid)) continue;
      const p = point(a), q = point(a + 1), r = point(a + wide), s = point(a + wide + 1);
      indices.push(p, q, r, q, s, r);
    }
    if (indices.length === 0) return;
    const data = new VertexData();
    data.positions = positions;
    data.indices = indices;
    withOwnRandom(() => {
      data.applyToMesh(this._mesh, true);
      this._plan = RawTexture.CreateRGBATexture(bytes, nx, nz, this._scene, false, false, Texture.BILINEAR_SAMPLINGMODE);
    }, seededRandom(0x7a2d6));
    this._plan!.wrapU = this._plan!.wrapV = Texture.CLAMP_ADDRESSMODE;
    this._mat.setTexture("plan", this._plan!);
    this._mat.setVector4("place", new Vector4(x0, z0, 1 / (nx * cell), 1 / (nz * cell)));
    this._known = { x0, z0, nx, nz, bytes };
  }
}
