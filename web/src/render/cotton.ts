// Dust, smoke and fire as a model maker makes them: balls of teased cotton wool, dyed for smoke, lit from inside by a lamp for fire; and, off a
// wooden man struck hard, curled shavings and splinters that lie on the felt till the battle is over. They were see-through discs and dark lumps,
// a particle system or a dozen meshes a blow, and any fight stood in a brown fog.
//
// Everything here is solid, takes the lamp and the shade like the rest of the set, and is drawn only: four meshes for the lot, an instance a piece.
// The battle's effects (combat/visualEffects.ts) ask for a burst by its kind, its place and two numbers; the worker sends the same numbers to the
// page. Where each piece is follows from its age alone, by the world clock, so a paused battle holds its smoke in the air and a capture that steps
// a second at a time finds it where it should be. The scatter comes from a generator seeded by the burst's place and time, never the battle's.

import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateIcoSphereVertexData } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { CreatePolyhedronVertexData } from "@babylonjs/core/Meshes/Builders/polyhedronBuilder";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import type { Color3 } from "@babylonjs/core/Maths/math.color";
import { groundHeightAt, groundPassedAt, markStatic } from "../map/terrain";
import { withOwnRandom, seededRandom } from "../physics/random";
import { surface } from "./surfaces";

/**
 * What the battle's effects can ask for, with what their two numbers mean: hit (how hard), flecks (how hard), chips (how many), kick (size),
 * trample (radius), smoke (size), blast (scale, and 1 for a stone, which has no fire in it), spin (reach), launch (which way, x and z), poof, flame (size), scorch (radius of the ground burnt),
 * wake (size and seconds of a puff behind a ball), muzzle (which way a gun fired, x and z, as long as its smoke is big), splash (reach and seconds).
 * Three are asked for every step while they last: jet (how wide at its end, and a JET; its colour is the way to its end), burn (how tall a man alight
 * is, and how wide), whirl (how wide, and how far it has drawn in: 0 to 1, or WHIRL_END for the burst it ends in). cloud is a storm's (how wide, seconds);
 * fume a breath of the smoke that stands over a wreck (size)
 */
export const BURST = {
  hit: 0, flecks: 1, chips: 2, kick: 3, trample: 4, smoke: 5, blast: 6, spin: 7, launch: 8, poof: 9, flame: 10, scorch: 11, wake: 12, muzzle: 13, splash: 14, jet: 15, burn: 16, whirl: 17, cloud: 18, fume: 19,
} as const;
/** What a jet is made of */
export const JET = { fire: 0, blue: 1, frost: 2, ghost: 3 } as const;
export const WHIRL_END = 2;
/** The wool a jet is dyed, how hot it leaves the mouth, the sparks in it and the light it throws */
const JETS: { wool: [number, number, number]; heat: number; spark: [number, number, number]; light: [number, number, number] | null }[] = [
  { wool: [0.36, 0.28, 0.23], heat: 1, spark: [4.4, 2, 0.5], light: [1.05, 0.48, 0.14] },
  { wool: [0.34, 0.42, 0.6], heat: 1, spark: [1.2, 2.6, 4.2], light: [0.22, 0.6, 1.15] },
  { wool: [0.84, 0.94, 1.02], heat: 0, spark: [1.7, 2.3, 2.9], light: null },
  { wool: [0.5, 0.62, 0.92], heat: 0.62, spark: [1, 1.9, 3.8], light: [0.18, 0.42, 1] },
];
const STEP = 1 / 60;

/** One burst as numbers: kind, world time, place (3), the two numbers, colour (3). The worker's cue is these end to end. */
export const BURST_SIZE = 10;

const WOOL: [number, number, number] = [0.9, 0.84, 0.72];
const MAPLE: [number, number, number] = [0.95, 0.74, 0.45], OAK: [number, number, number] = [0.7, 0.43, 0.2], WALNUT: [number, number, number] = [0.36, 0.2, 0.1];
/** What flies off a wooden man, and off a boulder that breaks where it lands */
const WOODS = [MAPLE, OAK, WALNUT], STONES: [number, number, number][] = [[0.6, 0.58, 0.54], [0.45, 0.43, 0.4], [0.3, 0.22, 0.15]];
const GRAVITY = 14;
const CAP = { puffs: 700, curls: 200, splinters: 320, flecks: 560 };

interface Puff {
  t0: number; life: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; drag: number; rise: number;
  size: number; r: number; g: number; b: number; heat: number; cool: number; turn: Float32Array;
  /** the share of its life in which it comes to its size */
  grow: number;
  ring: Ring | null;
  /** how much it is drawn out along its way while it is fast: a tongue of flame, not a ball */
  long: number;
}
interface Chip {
  t0: number; x: number; y: number; z: number; vx: number; vy: number; vz: number;
  /** when it first lands, and when it has done hopping; where it hops from and lies */
  t1: number; t2: number; x1: number; y1: number; z1: number; hop: number; x2: number; y2: number; z2: number;
  sx: number; sy: number; sz: number; r: number; g: number; b: number; q: number[]; ax: number; ay: number; az: number; spin: number; yaw: number;
  /** how long it lies; Infinity for the battle */
  stay: number; rest: Float32Array | null;
}
/** Carried round (x, z) as it goes: how far out, where it starts, how fast it goes round and the share of the way in it is drawn */
interface Ring { r: number; a: number; spin: number; pull: number }
interface Fleck { t0: number; life: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; long: number; r: number; g: number; b: number; fall: number; ring: Ring | null }

/** A ball of wool: a sphere puffed out in rounded tufts, about 0.5 m at its widest from the middle */
function woolBall(rand: () => number): VertexData {
  const ico = CreateIcoSphereVertexData({ radius: 1, subdivisions: 9, flat: false });
  // the builder leaves seams for its texture coordinates: welded, so the tufts shade smoothly across them
  const src = ico.positions as number[], idx = ico.indices as number[], seen = new Map<string, number>(), at: number[] = [], pos: number[] = [];
  for (let i = 0; i < src.length; i += 3) {
    const key = `${src[i].toFixed(4)},${src[i + 1].toFixed(4)},${src[i + 2].toFixed(4)}`;
    let n = seen.get(key);
    if (n === undefined) { n = pos.length / 3; seen.set(key, n); pos.push(src[i], src[i + 1], src[i + 2]); }
    at.push(n);
  }
  const tufts: number[][] = [];
  const N = 30;
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996 + (rand() - 0.5) * 0.7;
    tufts.push([Math.cos(a) * r, y + (rand() - 0.5) * 0.12, Math.sin(a) * r, 0.7 + rand() * 0.5]);
  }
  for (let i = 0; i < pos.length; i += 3) {
    let best = 0;
    for (const t of tufts) {
      const d = Math.hypot(pos[i] - t[0], pos[i + 1] - t[1], pos[i + 2] - t[2]) / (0.56 * t[3] + 0.08);
      best = Math.max(best, t[3] * Math.sqrt(Math.max(0, 1 - d * d)));
    }
    const k = 0.26 + 0.2 * best;
    pos[i] *= k; pos[i + 1] *= k; pos[i + 2] *= k;
  }
  const out = new VertexData(), indices = Array.from(idx, (v) => at[v]), normals: number[] = [];
  VertexData.ComputeNormals(pos, indices, normals);
  out.positions = pos; out.indices = indices; out.normals = normals;
  return out;
}

/** A shaving off a plane: a ribbon rolled a turn and a half on itself, drawn out sideways as it curls, about 1 across */
function shaving(): VertexData {
  const pos: number[] = [], idx: number[] = [], n = 22;
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = u * Math.PI * 3.1, r = 0.5 - 0.3 * u, w = 0.2 * Math.sin(Math.min(1, u * 5, (1 - u) * 5) * Math.PI * 0.5) + 0.02, off = (u - 0.5) * 0.55;
    for (const s of [-1, 1]) pos.push(Math.cos(a) * r, Math.sin(a) * r, off + s * w);
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const out = new VertexData(), normals: number[] = [];
  VertexData.ComputeNormals(pos, idx, normals);
  out.positions = pos; out.indices = idx; out.normals = normals;
  return out;
}

/** A splinter: a sliver of wood, thick in the middle and torn to a point at both ends, 1 long, flat-faced */
function splinter(): VertexData {
  const ring = (x: number, w: number, h: number, t: number) => [[x, h, t], [x + 0.03, 0, t + w], [x - 0.02, -h, t], [x, 0, t - w]];
  const a = ring(-0.16, 0.085, 0.045, 0.01), b = ring(0.14, 0.075, 0.05, -0.012), tips = [[-0.52, 0.01, 0.03], [0.48, -0.005, -0.03]];
  const tris: number[][][] = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tris.push([tips[0], a[j], a[i]], [a[i], a[j], b[i]], [a[j], b[j], b[i]], [b[i], b[j], tips[1]]); }
  const pos: number[] = [], idx: number[] = [], normals: number[] = [];
  for (const t of tris) for (const p of t) { idx.push(pos.length / 3); pos.push(...p); }
  VertexData.ComputeNormals(pos, idx, normals);
  const out = new VertexData();
  out.positions = pos; out.indices = idx; out.normals = normals;
  return out;
}

const ease = (a: number, b: number, v: number): number => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** One mesh drawn many times over: its instances' places and colours, filled afresh each frame */
class Flock {
  readonly mesh: Mesh;
  readonly at: Float32Array;
  readonly tint: Float32Array;
  n = 0;
  private readonly _cap: number;
  constructor(scene: Scene, name: string, shape: VertexData, material: PBRMaterial, cap: number) {
    this._cap = cap;
    this.at = new Float32Array(cap * 16);
    this.tint = new Float32Array(cap * 4);
    const mesh = this.mesh = new Mesh(name, scene);
    shape.applyToMesh(mesh);
    mesh.material = material;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.thinInstanceSetBuffer("matrix", this.at, 16, false);
    mesh.thinInstanceSetBuffer("color", this.tint, 4, false);
    mesh.thinInstanceCount = 0;
    mesh.setEnabled(false);
  }
  get full(): boolean { return this.n >= this._cap; }
  show(): void {
    const m = this.mesh;
    if (this.n === 0) { if (m.isEnabled()) m.setEnabled(false); return; }
    if (!m.isEnabled()) m.setEnabled(true);
    m.thinInstanceBufferUpdated("matrix");
    m.thinInstanceBufferUpdated("color");
    m.thinInstanceCount = this.n;
  }
}

export class Cotton {
  private readonly _puffs: Puff[] = [];
  private readonly _curls: Chip[] = [];
  private readonly _splinters: Chip[] = [];
  private readonly _flecks: Fleck[] = [];
  private _flocks: { puffs: Flock; curls: Flock; splinters: Flock; flecks: Flock } | null = null;
  private _count = 0;
  private _last = 0;
  private _rand: () => number = Math.random;
  /** A burst of fire lights what stands round it (render/finish.ts): place, colour, reach in metres, seconds, and when */
  onFlash: ((x: number, y: number, z: number, r: number, g: number, b: number, reach: number, seconds: number, at: number) => void) | null = null;
  /** Fire has burnt or singed the ground, or a stone dented it (render/battleMarks.ts): place, radius in metres */
  onScorch: ((x: number, z: number, r: number, how: "burnt" | "singed" | "struck") => void) | null = null;
  private _lastBlast = { t: -Infinity, x: 0, z: 0 };

  constructor(private readonly _scene: Scene, private readonly _casters: (meshes: Mesh[]) => void = () => {}) {}

  /** Made at the first burst, not with the page: a field that is only looked at pays nothing */
  private _build(): NonNullable<Cotton["_flocks"]> {
    if (this._flocks) return this._flocks;
    const rand = seededRandom(0xc0770);
    return this._flocks = withOwnRandom(() => {
      const scene = this._scene;
      const plain = (name: string, rough: number): PBRMaterial => {
        const m = new PBRMaterial(name, scene);
        m.metallic = 0; m.roughness = rough;
        m.maxSimultaneousLights = 2;
        return m;
      };
      const wool = plain("cottonWool", 1);
      surface(wool, scene, "wool");
      const curl = plain("shaving", 0.55);
      curl.backFaceCulling = false; curl.twoSidedLighting = true;
      const wood = plain("splinter", 0.6);
      wood.backFaceCulling = false; wood.twoSidedLighting = true; // (a splinter has no open side: drawn as a shaving is, by the same shader)
      const lit = plain("fleck", 1);
      lit.unlit = true;
      const spark = CreatePolyhedronVertexData({ type: 1, sizeX: 0.09, sizeY: 0.09, sizeZ: 0.72 });
      const made = {
        puffs: new Flock(scene, "cottonPuffs", woolBall(rand), wool, CAP.puffs), curls: new Flock(scene, "cottonCurls", shaving(), curl, CAP.curls),
        splinters: new Flock(scene, "cottonSplinters", splinter(), wood, CAP.splinters), flecks: new Flock(scene, "cottonFlecks", spark, lit, CAP.flecks),
      };
      const meshes = Object.values(made).map((f) => f.mesh);
      const glow = scene.getGlowLayerByName("glow");
      for (const m of meshes) glow?.addExcludedMesh(m);
      made.flecks.mesh.receiveShadows = false;
      markStatic(meshes);
      this._casters([made.puffs.mesh, made.curls.mesh, made.splinters.mesh]);
      return made;
    }, rand);
  }

  /** Every burst in a worker's cue, whose clock stood at `sent`, on this page's clock */
  take(list: ArrayLike<number>, sent: number, now: number): void {
    for (let o = 0; o + BURST_SIZE <= list.length; o += BURST_SIZE) {
      this.burst(list[o], now - (sent - list[o + 1]), list[o + 2], list[o + 3], list[o + 4], list[o + 5], list[o + 6], list[o + 7], list[o + 8], list[o + 9]);
    }
  }

  burst(kind: number, t: number, x: number, y: number, z: number, a: number, b: number, r: number, g: number, bl: number): void {
    const rand = this._rand = seededRandom((Math.floor(Math.abs(x * 7919 + z * 104729 + t * 1299709)) + this._count++ * 31337 + kind) >>> 0);
    const h = y + groundPassedAt(x, y, z);
    const ring = (i: number, n: number, loose = 0.8) => (i / n) * Math.PI * 2 + (rand() - 0.5) * loose + x;
    switch (kind) {
      case BURST.hit: {
        const n = Math.round(1 + 2.6 * a), k = Math.sqrt(a), c = this._dye([r, g, bl], 0.45);
        for (let i = 0; i < n; i++) {
          const w = ring(i, n), s = (1.6 + rand() * 1.9) * k;
          this._puff(t, 0.32 + rand() * 0.26, x + Math.cos(w) * 0.1, h + 0.3 + rand() * 0.4, z + Math.sin(w) * 0.1, Math.cos(w) * s, 0.4 + rand() * 1.5, Math.sin(w) * s, 5, 0.25, (0.09 + rand() * rand() * 0.24) * (0.75 + 0.35 * a), c);
        }
        break;
      }
      case BURST.flecks: {
        const n = Math.round(3 + 5 * a);
        for (let i = 0; i < n; i++) {
          const w = ring(i, n), s = 3 + rand() * 4.5;
          this._fleck(t, 0.1 + rand() * 0.14, x, h + 0.5 + rand() * 0.3, z, Math.cos(w) * s, 1 + rand() * 4, Math.sin(w) * s, 0.14 + rand() * 0.14, [3.4, 2.5, 1.2], 9);
        }
        break;
      }
      case BURST.chips: this._shave(t, x, h + 0.9, z, a, 2.1, 2.6, 0.2, Infinity); break;
      case BURST.kick: {
        for (let i = 0; i < 5; i++) {
          const w = ring(i, 5), s = 1.7 * a;
          this._puff(t, 0.5 + rand() * 0.4, x + Math.cos(w) * 0.3 * a, h + 0.14 * a, z + Math.sin(w) * 0.3 * a, Math.cos(w) * s, 0.7, Math.sin(w) * s, 3.2, 0.35, (0.24 + rand() * 0.2) * Math.sqrt(a), this._dye(WOOL, 0.5));
        }
        break;
      }
      case BURST.trample: {
        const n = Math.round(13 + a * 2.5), c = this._dye(WOOL, 0.5);
        for (let i = 0; i < n; i++) {
          const w = ring(i, n, 0.5), s = a * (2.3 + rand() * 0.9), from = a * 0.22;
          this._puff(t + rand() * 0.05, 0.55 + rand() * 0.45, x + Math.cos(w) * from, h + 0.16, z + Math.sin(w) * from, Math.cos(w) * s, 0.5 + rand() * 0.5, Math.sin(w) * s, 3.4, 0.2, 0.13 + rand() * rand() * 0.42, c);
        }
        this._shave(t, x, h + 0.1, z, 8, a * 0.9, 4.4, 0.17, 1.6);
        break;
      }
      case BURST.smoke: {
        for (let i = 0; i < 9; i++) {
          const w = ring(i, 9), s = 0.6 + rand() * 1.3;
          this._puff(t + rand() * 0.08, 0.45 + rand() * 0.35, x + Math.cos(w) * 0.15, h + 0.1 + rand() * 0.5, z + Math.sin(w) * 0.15, Math.cos(w) * s, 0.8 + rand() * 1.6, Math.sin(w) * s, 3, 0.5, (0.2 + rand() * 0.22) * a, this._dye([r, g, bl], 1));
        }
        break;
      }
      case BURST.spin: {
        for (let i = 0; i < 5; i++) {
          const w = ring(i, 5), s = 2.4;
          this._puff(t + i * 0.02, 0.35 + rand() * 0.25, x + Math.cos(w) * a, h + 0.1 + rand() * 0.3, z + Math.sin(w) * a, -Math.sin(w) * s, 1 + rand(), Math.cos(w) * s, 3, 0.4, 0.14 + rand() * 0.14, this._dye(WOOL, 0.6));
        }
        break;
      }
      case BURST.launch: {
        for (let i = 0; i < 14; i++) {
          const u = ((i * 0.618034) % 1) - 0.5, v = ((i * 0.381966 + 0.2) % 1) - 0.5, s = 1.4 + rand() * 2;
          this._puff(t + (i / 14) * 0.4, 0.7 + rand() * 0.5, x + b * u * 1.2, h + v * 0.6, z - a * u * 1.2, a * s, 0.5 + rand() * 0.5, b * s, 2.4, 0.4, 0.24 + rand() * 0.26, [0.95, 0.93, 0.88]);
        }
        break;
      }
      case BURST.poof: {
        for (let i = 0; i < 16; i++) {
          const w = i * 2.39996, d = 0.55 * (0.35 + 0.65 * ((i * 0.618034) % 1)), v = 1.7 * (((i * 0.381966) % 1) * 0.85 + 0.1);
          this._puff(t + (i / 16) * 0.16, 0.55 + rand() * 0.3, x + Math.sin(w) * d * 0.5, h + v, z + Math.cos(w) * d * 0.5, Math.sin(w) * d * 2, 0.4, Math.cos(w) * d * 2, 3, 0.4, 0.32 + rand() * 0.24, this._dye([0.15, 0.06, 0.22], 1));
        }
        break;
      }
      case BURST.flame: {
        for (let i = 0; i < 10; i++) {
          const w = ring(i, 10), s = (0.5 + rand() * 1.3) * a;
          this._puff(t + rand() * 0.1, 0.34 + rand() * 0.3, x + Math.cos(w) * 0.12, h + 0.2 + rand() * 0.4, z + Math.sin(w) * 0.12, Math.cos(w) * s, 1 + rand() * 1.8, Math.sin(w) * s, 2.6, 0.7, (0.17 + rand() * 0.19) * a, [0.34, 0.27, 0.23], 1, 0.75);
        }
        this.onFlash?.(x, h + 0.6, z, 0.9, 0.42, 0.14, 3.2, 0.35, t);
        break;
      }
      case BURST.wake: {
        const s = () => (rand() - 0.5) * 0.7;
        this._puff(t, b * (0.45 + rand() * 0.45), x + s() * 0.25, h + s() * 0.25, z + s() * 0.25, s(), s(), s(), 2, 0.22, a * (0.45 + rand() * 0.45), this._dye([r, g, bl], 1));
        break;
      }
      case BURST.muzzle: {
        // thrown out of the barrel and stopping short in the air; behind the first of it, a tongue of fire
        const k = Math.hypot(a, b) || 1, dx = a / k, dz = b / k, n = Math.round(4 + 7 * Math.min(1.6, k));
        for (let i = 0; i < n; i++) {
          const u = i / n, v = (0.5 + 5.5 * (1 - u) * (0.55 + rand() * 0.45)) * k, side = (rand() - 0.5) * 1.5 * k;
          this._puff(t + u * 0.09, 0.7 + rand() * 0.8 + u * 0.5, x, h, z, dx * v - dz * side, 0.1 + rand() * 0.9 * k, dz * v + dx * side, 4, 0.3, (0.16 + rand() * 0.24 + u * 0.12) * k, this._dye([r, g, bl], 1));
        }
        for (let i = 0; i < 4; i++) {
          const v = (2 + i * 1.8) * k;
          this._puff(t, 0.12 + rand() * 0.08, x, h, z, dx * v, (rand() - 0.5) * k, dz * v, 5, 0, (0.24 - i * 0.03) * k, [0.7, 0.62, 0.55], 1, 1);
        }
        this.onFlash?.(x + dx * 0.4 * k, h, z + dz * 0.4 * k, 1.2, 0.72, 0.3, 1.6 + 1.8 * k, 0.13, t);
        break;
      }
      case BURST.splash: {
        for (let i = 0; i < 24; i++) {
          const w = ring(i, 24, 0.6), s = a * (1.5 + rand() * 1.7);
          this._puff(t + rand() * 0.04, b * (0.4 + rand() * 0.45), x + Math.cos(w) * 0.25, h, z + Math.sin(w) * 0.25, Math.cos(w) * s, 1.1 + rand() * 1.3, Math.sin(w) * s, 2.5, 0.05, 0.16 + rand() * rand() * 0.5, this._dye([r, g, bl], 0.85));
        }
        for (let i = 0; i < 16; i++) {
          const w = ring(i, 16), s = a * (0.8 + rand());
          this._fleck(t, 0.35 + rand() * 0.35, x, h + 0.2, z, Math.cos(w) * s, 2.5 + rand() * 3.5, Math.sin(w) * s, 0.16 + rand() * 0.1, [r * 1.6, g * 1.6, bl * 1.6], 11);
        }
        break;
      }
      case BURST.blast: if (b === 1) this._strike(t, x, h, z, a); else this._blast(t, x, h, z, a); break;
      // a siege shot asks for both: its blast has burnt the ground already
      case BURST.scorch: if (Math.abs(t - this._lastBlast.t) > 0.2 || Math.hypot(x - this._lastBlast.x, z - this._lastBlast.z) > 1.5) this.onScorch?.(x, z, a, "burnt"); break;
      case BURST.cloud: {
        // heaped wool the colour of slate, darkest underneath, turning slowly while it stands
        for (let i = 0; i < 34; i++) {
          const out = Math.sqrt((i + 0.5) / 34), low = rand();
          this._puff(t + rand() * 0.12, b * (0.93 + rand() * 0.12), x, h + (low - 0.45) * 0.7 * (1.25 - out), z, 0, 0, 0, 1, 0.05, (0.55 + rand() * 0.75) * (1.25 - 0.55 * out), this._dye([0.13 + 0.1 * low, 0.14 + 0.105 * low, 0.19 + 0.12 * low], 1), 0, 0.5, 0.1,
            { r: a * out, a: i * 2.39996, spin: 0.35, pull: 0 });
        }
        break;
      }
      case BURST.jet: this._jet(t, x, y, z, a, JETS[b] ?? JETS[0], r, g, bl); break;
      case BURST.burn: this._burn(t, x, h, z, a, b); break;
      case BURST.whirl: this._whirl(t, x, h, z, a, b); break;
      case BURST.fume:
        this._puff(t, (1.5 + rand() * 1.1) * (0.6 + 0.4 * a), x + (rand() - 0.5) * 0.7, h, z + (rand() - 0.5) * 0.7, (rand() - 0.2) * 0.9, 0.5, (rand() - 0.5) * 0.9, 0.7, 1.25 + rand() * 0.6, (0.75 + rand() * 0.6) * Math.sqrt(a), this._dye([r, g, bl], 1), 0, 0.5, 0.45);
        break;
    }
  }

  /** Whether a thing that comes round every so many seconds comes round in the step that ends at `t` */
  private _due(t: number, every: number): boolean { return Math.floor(t / every) !== Math.floor((t - STEP) / every); }

  /**
   * One step of a jet of flame, or of frost: wool thrown from a mouth to a man `wide` m round, small at the lips and billowing as it goes, burnt
   * out just past him; sparks in it, its light along it, and the ground singed where it comes down
   */
  private _jet(t: number, x: number, y: number, z: number, wide: number, of: (typeof JETS)[number], dx: number, dy: number, dz: number): void {
    const rand = this._rand, len = Math.hypot(dx, dy, dz), TAU = Math.PI * 2;
    if (len < 0.05) return;
    const h = y + groundHeightAt(x, z), up = dy + groundHeightAt(x + dx, z + dz) - groundHeightAt(x, z);
    // at the man `fly` seconds after the lips; square to its way, for its spread
    const fly = 0.15 + len * 0.045, drag = 2.4, v = drag / (1 - Math.exp(-drag * fly)), flat = Math.hypot(dx, dz) || 1, sx = -dz / flat, sz = dx / flat;
    const n = this._puffs.length > CAP.puffs * 0.6 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const w = rand() * TAU, out = wide * 0.85 * Math.sqrt(rand()), side = Math.cos(w) * out, lift = Math.sin(w) * out * 0.75, k = rand();
      this._puff(t - rand() * STEP, fly * (1.3 + rand() * 0.55) + 0.1, x + (rand() - 0.5) * 0.12, h + (rand() - 0.5) * 0.12, z + (rand() - 0.5) * 0.12,
        (dx + sx * side) * v, (up + lift) * v, (dz + sz * side) * v, drag, of.heat ? 0.8 : -0.15, wide * (0.34 + k * k * 0.5), of.heat ? of.wool : this._dye(of.wool, 1), of.heat, 0.8 + rand() * 0.18, 0.5, null, 0.085);
    }
    if (rand() < 0.45) {
      const w = rand() * TAU, out = wide * 0.9 * rand(), side = Math.cos(w) * out, k = v * (0.9 + rand() * 0.5);
      this._fleck(t, fly * (0.9 + rand() * 0.7), x, h, z, (dx + sx * side) * k * 0.72, (up + Math.sin(w) * out) * k * 0.72 + 1.2, (dz + sz * side) * k * 0.72, 0.12 + rand() * 0.12, of.spark, 6);
    }
    if (!of.light) return;
    // what is left of it, going up from where it ends
    if (rand() < 0.12) this._puff(t + fly, 0.8 + rand() * 0.6, x + dx * 1.05, h + up + 0.3, z + dz * 1.05, (rand() - 0.5) * 0.8, 1.2 + rand(), (rand() - 0.5) * 0.8, 1.4, 0.6, wide * (0.2 + rand() * 0.25), this._dye([0.45, 0.42, 0.4], 0.8), 0, 0.5, 0.3);
    if (this._due(t, 0.1)) this.onFlash?.(x + dx * 0.6, h + up * 0.6, z + dz * 0.6, of.light[0], of.light[1], of.light[2], 1.6 + wide * 1.9 + len * 0.2, 0.2, t);
    if (this._due(t, 0.22) && y + dy < 1.8) this.onScorch?.(x + dx * (0.85 + rand() * 0.3), z + dz * (0.85 + rand() * 0.3), wide * (0.35 + rand() * 0.3), "singed");
  }

  /** One step of a man alight: small flames off his shoulders and sides, sparks, and a breath of smoke over him now and then */
  private _burn(t: number, x: number, h: number, z: number, tall: number, wide: number): void {
    const rand = this._rand, k = Math.sqrt(tall / 1.8), full = this._puffs.length / CAP.puffs, TAU = Math.PI * 2;
    for (let i = 0; i < 2; i++) {
      if (rand() < full * 1.1 - 0.1) continue;
      const w = rand() * TAU, d = wide * (0.3 + rand() * 0.75), up = rand();
      this._puff(t - rand() * STEP, (0.24 + rand() * 0.26) * k, x + Math.cos(w) * d, h + tall * (0.22 + up * 0.62), z + Math.sin(w) * d, -Math.cos(w) * d * 0.9, (1 + rand() * 1.1) * k, -Math.sin(w) * d * 0.9, 1, 0.9, (0.11 + rand() * rand() * 0.24) * k, [0.36, 0.28, 0.23], 1, 0.85, 0.35, null, 0.45);
    }
    if (rand() < 0.1) this._fleck(t, 0.4 + rand() * 0.4, x + (rand() - 0.5) * wide, h + tall * (0.5 + rand() * 0.4), z + (rand() - 0.5) * wide, (rand() - 0.5) * 1.6, 1.6 + rand() * 1.8, (rand() - 0.5) * 1.6, 0.07 + rand() * 0.06, [4.4, 2, 0.5], 1.5);
    if (rand() < 0.05) this._puff(t, 0.7 + rand() * 0.5, x + (rand() - 0.5) * wide, h + tall * 1.05, z + (rand() - 0.5) * wide, (rand() - 0.5) * 0.4, 1 + rand() * 0.6, (rand() - 0.5) * 0.4, 1, 0.5, (0.14 + rand() * 0.14) * k, this._dye([0.42, 0.39, 0.37], 0.85), 0, 0.5, 0.35);
    // (a crowd alight does not ask for a lamp a man)
    if (this._due(t, 0.16) && t - this._lastGlow > 0.05) { this._lastGlow = t; this.onFlash?.(x, h + tall * 0.55, z, 0.62, 0.27, 0.08, 1.4 + tall * 0.7, 0.3, t); }
  }
  private _lastGlow = -Infinity;

  /** One step of a golden whirl `wide` m round: fire carried round and up and in; drawn in at its end, it bursts */
  private _whirl(t: number, x: number, h: number, z: number, wide: number, pull: number): void {
    const rand = this._rand, TAU = Math.PI * 2, k = Math.sqrt(Math.max(0.3, wide / 3.5)), wool: [number, number, number] = [0.58, 0.4, 0.2];
    if (pull === WHIRL_END) {
      for (let i = 0; i < 34; i++) {
        const w = i * 2.39996 + rand(), up = Math.pow(rand(), 0.7), out = Math.sqrt(1 - up * up * 0.8), v = (3.5 + rand() * 5) * k;
        this._puff(t + rand() * 0.04, 0.45 + rand() * 0.5, x + Math.cos(w) * 0.2, h + 0.9, z + Math.sin(w) * 0.2, Math.cos(w) * out * v, up * v, Math.sin(w) * out * v, 5, 0.6, (0.2 + rand() * rand() * 0.6) * k, wool, 1, 1.05, 0.14, null, 0.08);
      }
      for (let i = 0; i < 30; i++) {
        const w = rand() * TAU, v = 4 + rand() * 7;
        this._fleck(t, 0.4 + rand() * 0.5, x, h + 0.9, z, Math.cos(w) * v, 2 + rand() * 6, Math.sin(w) * v, 0.14 + rand() * 0.16, [4.6, 3, 0.8], 10);
      }
      this.onFlash?.(x, h + 1.2, z, 1.6, 1, 0.3, 4 + wide * 1.6, 0.5, t);
      return;
    }
    // tongues of flame low along its rim
    const n = this._puffs.length > CAP.puffs * 0.6 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const q = rand();
      this._puff(t - rand() * STEP, 0.35 + rand() * 0.35, x, h + 0.1, z, 0, (0.5 + rand() * 1.6) * k, 0, 0.7, 0.4, (0.07 + q * q * 0.2) * k, wool, 1, 2.6, 0.3,
        { r: wide * (0.9 + rand() * 0.14), a: rand() * TAU, spin: 5 + rand() * 1.6 + pull * 5, pull: 0.2 + rand() * 0.3 }, 0.16);
    }
    // and in it a storm of golden sparks, the faster round and the taller the nearer the middle
    for (let i = 0; i < 5; i++) {
      const out = 0.2 + 0.8 * Math.sqrt(rand());
      this._fleck(t - rand() * STEP, 0.4 + rand() * 0.45, x, h + 0.1 + rand() * 0.5, z, 0, (0.6 + rand() * 2.2) * (1.9 - out) * k, 0, 0.3 + rand() * 0.42, i % 3 ? [4.6, 2.7, 0.55] : [4.8, 4, 2],
        0, { r: wide * out, a: rand() * TAU, spin: 4.6 + 3.2 * (1 - out) + rand() * 1.6 + pull * 6, pull: 0.25 + rand() * 0.4 });
    }
    if (this._due(t, 0.14)) this.onFlash?.(x, h + 0.9, z, 1, 0.62, 0.17, 2 + wide * 1.7, 0.3, t);
  }

  /** A boulder come down: a crown of earth thrown up round it, dust rolling out along the ground and hanging over it, and chips of the stone */
  private _strike(t: number, x: number, h: number, z: number, scale: number): void {
    const rand = this._rand, s = Math.min(1.9, 0.55 + scale * 0.62), TAU = Math.PI * 2;
    this.onScorch?.(x, z, 1.25 * s, "struck");
    this._lastBlast = { t, x, z };
    // the crown: clods of earth flung up and outward that come down again, and pale dust with them
    for (let i = 0; i < 30; i++) {
      const w = (i / 30) * TAU + rand() * 0.4, up = (3.2 + rand() * 4.6) * s, out = (1.6 + rand() * 2.6) * s, earth = i % 3 === 0, c = 0.85 + rand() * 0.25;
      this._puff(t + rand() * 0.03, 0.5 + rand() * 0.5, x + Math.cos(w) * 0.35 * s, h + 0.1, z + Math.sin(w) * 0.35 * s, Math.cos(w) * out, up, Math.sin(w) * out, 3.6, earth ? -1.6 : 0.1, (0.1 + rand() * rand() * (earth ? 0.2 : 0.42)) * s, earth ? [0.34 * c, 0.24 * c, 0.15 * c] : this._dye([0.72, 0.6, 0.44], 0.7));
    }
    // the skirt, rolling out along the ground
    for (let i = 0; i < 28; i++) {
      const w = (i / 28) * TAU + (rand() - 0.5) * 0.3, v = (5.5 + rand() * 3.6) * s;
      this._puff(t + rand() * 0.05, 0.7 + rand() * 0.6, x + Math.cos(w) * 0.4 * s, h + 0.16, z + Math.sin(w) * 0.4 * s, Math.cos(w) * v, 0.6 + rand() * 0.8, Math.sin(w) * v, 4, 0.25, (0.16 + rand() * rand() * 0.46) * Math.sqrt(s), this._dye([0.78, 0.66, 0.5], 0.6));
    }
    // and what hangs in the air when the rest is down
    for (let i = 0; i < 14; i++) {
      const w = i * 2.39996 + rand(), u = i / 14;
      this._puff(t + 0.12 + u * 0.25, 1.1 + rand() * 0.9, x + Math.cos(w) * 0.6 * s, h + (0.3 + rand() * 0.8) * s, z + Math.sin(w) * 0.6 * s, Math.cos(w) * 0.6 * s, (0.7 + rand() * 0.9) * s, Math.sin(w) * 0.6 * s, 1.6, 0.3, (0.18 + rand() * 0.3) * s, this._dye([0.8, 0.7, 0.56], 0.5));
    }
    this._shave(t, x, h + 0.25, z, Math.round(14 + 6 * s), 3 * s, 5.4, 0.22, 14, STONES);
  }

  /** A siege shot landing, or a bomb: a heart of fire that goes to smoke from the outside in, a skirt of dust along the ground, and splinters */
  private _blast(t: number, x: number, h: number, z: number, scale: number): void {
    const rand = this._rand, s = Math.min(1.9, 0.55 + scale * 0.62), TAU = Math.PI * 2;
    this.onScorch?.(x, z, 1.5 * s, "burnt");
    this._lastBlast = { t, x, z };
    this.onFlash?.(x, h + 0.9 * s, z, 1.35, 0.56, 0.14, 4 + 4.5 * s, 0.42, t);
    // the fire: thrown up and out fast, stopping short, great balls and small
    for (let i = 0; i < 38; i++) {
      const up = Math.pow(rand(), 0.8), w = i * 2.39996 + rand(), out = Math.sqrt(1 - up * up * 0.8), v = (2.6 + rand() * 5.6) * s, k = rand();
      this._puff(t + rand() * 0.03, 0.5 + rand() * 0.75, x + Math.cos(w) * 0.2 * s, h + 0.3 * s, z + Math.sin(w) * 0.2 * s, Math.cos(w) * out * v, (0.5 + up * 1.2) * v * 0.8, Math.sin(w) * out * v, 5.6, 0.8 * s, (0.2 + k * k * 0.62) * s, [0.64 + k * 0.1, 0.59 + k * 0.09, 0.53 + k * 0.08], 1, 0.45 + rand() * 0.3);
    }
    // smoke following it up
    for (let i = 0; i < 20; i++) {
      const w = i * 2.39996 + rand(), v = (0.7 + rand() * 1.9) * s, c = 0.74 + rand() * 0.2, k = rand();
      this._puff(t + 0.1 + rand() * 0.28, 0.9 + rand() * 1.1, x + Math.cos(w) * 0.45 * s, h + (0.6 + rand() * 0.9) * s, z + Math.sin(w) * 0.45 * s, Math.cos(w) * v, (1.8 + rand() * 1.9) * s, Math.sin(w) * v, 2.2, 0.9, (0.16 + k * k * 0.46) * s, [c, c * 0.96, c * 0.9], 0.4, 0.2);
    }
    // and a column of it left standing, dark at its root, that thins as it climbs
    for (let i = 0; i < 16; i++) {
      const w = i * 2.39996 + rand(), u = i / 16, c = 0.5 + u * 0.32 + rand() * 0.08;
      this._puff(t + 0.22 + u * 0.5, 1.9 + rand() * 1.3, x + Math.cos(w) * 0.5 * s, h + (0.3 + rand() * 0.7) * s, z + Math.sin(w) * 0.5 * s, Math.cos(w) * 0.5 * s, (1.5 + rand() * 1.4) * s, Math.sin(w) * 0.5 * s, 1.1, 0.75, (0.18 + rand() * 0.34) * s, [c, c * 0.95, c * 0.89], 0.12, 0.15);
    }
    // the skirt of dust
    for (let i = 0; i < 26; i++) {
      const w = (i / 26) * TAU + (rand() - 0.5) * 0.3, v = (6.5 + rand() * 4) * s;
      this._puff(t + rand() * 0.04, 0.6 + rand() * 0.5, x + Math.cos(w) * 0.3 * s, h + 0.14, z + Math.sin(w) * 0.3 * s, Math.cos(w) * v, 0.5 + rand() * 0.7, Math.sin(w) * v, 4.4, 0.25, (0.12 + rand() * rand() * 0.4) * Math.sqrt(s), this._dye(WOOL, 0.5));
    }
    this._shave(t, x, h + 0.3, z, Math.round(12 + 6 * s), 3.2 * s, 6.2, 0.24, 14);
    for (let i = 0; i < 26; i++) {
      const w = rand() * TAU, v = (3 + rand() * 6.5) * s;
      this._fleck(t, 0.35 + rand() * 0.55, x, h + 0.5 * s, z, Math.cos(w) * v, 2.5 + rand() * 6, Math.sin(w) * v, 0.12 + rand() * 0.16, [4.2, 1.9, 0.5], 11);
    }
  }

  /** Wool of about this colour: `keep` of it, the rest undyed, a little lighter or darker from ball to ball */
  private _dye(c: readonly number[], keep: number): [number, number, number] {
    const k = 0.9 + this._rand() * 0.16;
    return [(c[0] * keep + WOOL[0] * (1 - keep)) * k, (c[1] * keep + WOOL[1] * (1 - keep)) * k, (c[2] * keep + WOOL[2] * (1 - keep)) * k];
  }

  private _puff(t0: number, life: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, drag: number, rise: number, size: number, c: readonly number[], heat = 0, cool = 0.5, grow = 0.14, ring: Ring | null = null, long = 0): void {
    if (this._puffs.length >= CAP.puffs) this._puffs.shift();
    const q = this._turn(), m = new Float32Array(9);
    rotate(q, m, 0);
    this._puffs.push({ t0, life, x, y, z, vx, vy, vz, drag, rise, size, r: c[0], g: c[1], b: c[2], heat, cool, turn: m, grow, ring, long });
  }

  private _fleck(t0: number, life: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, long: number, c: readonly number[], fall: number, ring: Ring | null = null): void {
    if (this._flecks.length >= CAP.flecks) this._flecks.shift();
    this._flecks.push({ t0, life, x, y, z, vx, vy, vz, long, r: c[0], g: c[1], b: c[2], fall, ring });
  }

  /** A turn any way round */
  private _turn(): number[] {
    const r = this._rand, a = r(), b = r() * Math.PI * 2, c = r() * Math.PI * 2, p = Math.sqrt(1 - a), q = Math.sqrt(a);
    return [p * Math.sin(b), p * Math.cos(b), q * Math.sin(c), q * Math.cos(c)];
  }

  /** `n` shavings and splinters (of stone, splinters alone) flung from a place, `out` m/s round about and `up` m/s, about `size` m, lying `stay` seconds where they land */
  private _shave(t0: number, x: number, y: number, z: number, n: number, out: number, up: number, size: number, stay: number, of = WOODS): void {
    const r = this._rand;
    for (let i = 0; i < n; i++) {
      const w = (i / n) * Math.PI * 2 + r() * 0.9 + x, s = out * (0.45 + r() * 0.8), vx = Math.cos(w) * s, vz = Math.sin(w) * s, vy = up * (0.6 + r() * 0.65);
      const curl = of === WOODS && i % 3 === 0, k = size * (0.75 + r() * 0.6), c = of[i % 7 === 6 ? 2 : i % 2], shade = 0.88 + r() * 0.2;
      const thick = curl ? k * 0.2 : k * (r() < 0.3 ? 0.05 : 0.09);
      // where it comes down: a hop follows, a quarter of the fall
      let floor = groundHeightAt(x, z), t1 = 0;
      for (let j = 0; j < 3; j++) {
        t1 = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * GRAVITY * (y - floor - thick)))) / GRAVITY;
        floor = groundHeightAt(x + vx * t1, z + vz * t1);
      }
      const x1 = x + vx * t1, z1 = z + vz * t1, hop = 0.24 * Math.abs(vy - GRAVITY * t1), dt = (2 * hop) / GRAVITY;
      const x2 = x1 + vx * 0.4 * dt, z2 = z1 + vz * 0.4 * dt;
      const list = curl ? this._curls : this._splinters;
      if (list.length >= (curl ? CAP.curls : CAP.splinters)) list.shift();
      const wide = curl ? 0.9 : r() < 0.3 ? 2.4 : 1.25, a = r() * 2 - 1, b = r() * Math.PI * 2, f = Math.sqrt(1 - a * a);
      list.push({
        t0, x, y, z, vx, vy, vz, t1, t2: t1 + dt, x1, y1: floor + thick, z1, hop, x2, y2: groundHeightAt(x2, z2) + thick, z2,
        sx: k * (curl ? 0.62 : 1.3), sy: k * (curl ? 0.62 : wide > 2 ? 0.7 : 1.1), sz: k * wide * (curl ? 0.62 : 1), r: c[0] * shade, g: c[1] * shade, b: c[2] * shade,
        q: this._turn(), ax: Math.cos(b) * f, ay: a, az: Math.sin(b) * f, spin: 8 + r() * 12, yaw: r() * Math.PI * 2, stay, rest: null,
      });
    }
  }

  /** How many of each are in the air or lying, for the checks */
  get counts(): { puffs: number; chips: number; flecks: number } { return { puffs: this._puffs.length, chips: this._curls.length + this._splinters.length, flecks: this._flecks.length }; }

  /** Once a drawn frame, by the world clock; with the field back in placement it is swept clean */
  sync(now: number, fighting: boolean): void {
    if (!fighting || now < this._last - 0.5) this.clear();
    this._last = now;
    if (this.warming) { this._warm(); return; }
    const live = this._puffs.length + this._flecks.length + this._curls.length + this._splinters.length;
    if (live === 0) { if (this._flocks) for (const f of Object.values(this._flocks)) { f.n = 0; f.show(); } return; }
    const { puffs, curls, splinters, flecks } = this._build();
    // wool
    let n = 0, keep = 0;
    for (const p of this._puffs) {
      const age = now - p.t0, u = age / p.life;
      if (u >= 1) continue;
      this._puffs[keep++] = p;
      if (age < 0) continue;
      const go = (1 - Math.exp(-p.drag * age)) / p.drag, pop = Math.min(1, u / p.grow), swell = 1 + 0.16 * Math.sin(pop * Math.PI) + 0.22 * u;
      const s = p.size * pop * (2 - pop) * swell * (1 - ease(0.42, 1, u)), o = n * 16, m = puffs.at, q = p.turn;
      if (s < 0.002) continue;
      m[o] = q[0] * s; m[o + 1] = q[1] * s; m[o + 2] = q[2] * s;
      m[o + 4] = q[3] * s; m[o + 5] = q[4] * s; m[o + 6] = q[5] * s;
      m[o + 8] = q[6] * s; m[o + 9] = q[7] * s; m[o + 10] = q[8] * s;
      m[o + 12] = p.x + p.vx * go; m[o + 13] = p.y + p.vy * go + p.rise * age; m[o + 14] = p.z + p.vz * go; m[o + 15] = 1;
      if (p.long || p.ring) {
        const slow = Math.exp(-p.drag * age);
        let dx = p.vx * slow, dy = p.vy * slow + p.rise, dz = p.vz * slow;
        if (p.ring) { const w = p.ring.a + p.ring.spin * age, d = p.ring.r * (1 - p.ring.pull * u); m[o + 12] += Math.cos(w) * d; m[o + 14] += Math.sin(w) * d; dx -= Math.sin(w) * d * p.ring.spin; dz += Math.cos(w) * d * p.ring.spin; }
        // drawn out along its way and as much the thinner for it
        const v = Math.hypot(dx, dy, dz) || 1, k = 1 + Math.min(1.7, v * p.long), thin = 1 / Math.sqrt(k), more = k * thin - thin;
        dx /= v; dy /= v; dz /= v;
        for (let i = o; i < o + 12; i += 4) {
          const on = (m[i] * dx + m[i + 1] * dy + m[i + 2] * dz) * more;
          m[i] = m[i] * thin + dx * on; m[i + 1] = m[i + 1] * thin + dy * on; m[i + 2] = m[i + 2] * thin + dz * on;
        }
      }
      const c = n * 4, k = puffs.tint;
      k[c] = p.r; k[c + 1] = p.g; k[c + 2] = p.b; k[c + 3] = p.heat ? p.heat * Math.pow(Math.max(0, 1 - u / p.cool), 1.4) : 0;
      if (++n >= CAP.puffs) break;
    }
    if (n < CAP.puffs) this._puffs.length = keep;
    puffs.n = n;
    puffs.show();
    // flecks: slivers of light, laid along the way they fly
    n = 0; keep = 0;
    for (const f of this._flecks) {
      const age = now - f.t0, u = age / f.life;
      if (u >= 1) continue;
      this._flecks[keep++] = f;
      if (age < 0) continue;
      let dx = f.vx, dy = f.vy - f.fall * age, dz = f.vz, cx = 0, cz = 0;
      if (f.ring) { const w = f.ring.a + f.ring.spin * age, d = f.ring.r * (1 - f.ring.pull * u); cx = Math.cos(w) * d; cz = Math.sin(w) * d; dx -= cz * f.ring.spin; dz += cx * f.ring.spin; }
      const v = Math.hypot(dx, dy, dz) || 1, fade = 1 - u * u;
      dx /= v; dy /= v; dz /= v;
      let rx = dz, rz = -dx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
      const w = 0.2 * fade, l = f.long * (0.5 + 0.5 * fade), o = n * 16, m = flecks.at;
      m[o] = rx * w; m[o + 1] = 0; m[o + 2] = rz * w;
      m[o + 4] = dy * rz * w; m[o + 5] = (dz * rx - dx * rz) * w; m[o + 6] = -dy * rx * w;
      m[o + 8] = dx * l; m[o + 9] = dy * l; m[o + 10] = dz * l;
      m[o + 12] = f.x + f.vx * age + cx; m[o + 13] = Math.max(groundHeightAt(f.x, f.z) + 0.02, f.y + f.vy * age - 0.5 * f.fall * age * age); m[o + 14] = f.z + f.vz * age + cz; m[o + 15] = 1;
      const c = n * 4, k = flecks.tint;
      k[c] = f.r * fade; k[c + 1] = f.g * fade; k[c + 2] = f.b * fade; k[c + 3] = 1;
      n++;
    }
    this._flecks.length = keep;
    flecks.n = n;
    flecks.show();
    this._lay(this._curls, curls, now);
    this._lay(this._splinters, splinters, now);
  }

  private _lay(list: Chip[], flock: Flock, now: number): void {
    let n = 0, keep = 0;
    const m = flock.at, k = flock.tint;
    for (const p of list) {
      const age = now - p.t0;
      if (age > p.t2 + p.stay) continue;
      list[keep++] = p;
      if (age < 0) continue;
      const o = n * 16, c = n * 4;
      // one that is not to lie for good shrinks away at the end of its stay
      const left = p.t2 + p.stay - age, s = left < 0.4 ? left / 0.4 : 1;
      if (p.rest && s === 1) m.set(p.rest, o);
      else {
        let x: number, y: number, z: number;
        const lie = [0, Math.sin(p.yaw / 2), 0, Math.cos(p.yaw / 2)];
        let q = lie;
        if (age < p.t1) {
          x = p.x + p.vx * age; y = p.y + p.vy * age - 0.5 * GRAVITY * age * age; z = p.z + p.vz * age;
          q = spun(p.q, p.ax, p.ay, p.az, p.spin * age);
        } else if (age < p.t2) {
          const h = age - p.t1, u = h / (p.t2 - p.t1);
          x = p.x1 + (p.x2 - p.x1) * u; z = p.z1 + (p.z2 - p.z1) * u; y = p.y1 + (p.y2 - p.y1) * u + p.hop * h - 0.5 * GRAVITY * h * h;
          q = between(spun(p.q, p.ax, p.ay, p.az, p.spin * p.t1), lie, u);
        } else { x = p.x2; y = p.y2; z = p.z2; }
        rotate(q, m, o, true);
        const sx = p.sx * s, sy = p.sy * s, sz = p.sz * s;
        m[o] *= sx; m[o + 1] *= sx; m[o + 2] *= sx; m[o + 3] = 0;
        m[o + 4] *= sy; m[o + 5] *= sy; m[o + 6] *= sy; m[o + 7] = 0;
        m[o + 8] *= sz; m[o + 9] *= sz; m[o + 10] *= sz; m[o + 11] = 0;
        m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
        if (age >= p.t2 && s === 1) p.rest = m.slice(o, o + 16);
      }
      k[c] = p.r; k[c + 1] = p.g; k[c + 2] = p.b; k[c + 3] = 1;
      n++;
    }
    list.length = keep;
    flock.n = n;
    flock.show();
  }

  clear(): void {
    this._puffs.length = 0; this._curls.length = 0; this._splinters.length = 0; this._flecks.length = 0;
  }

  /**
   * While on, one of each is drawn with no size at all, so their shaders are built while the page's cover is still down and not at the first blow.
   * (Asked for a mesh with no instances, the engine builds another shader, which reads colours no instance gives it.)
   */
  warming = false;
  private _warm(): void {
    for (const f of Object.values(this._build())) { f.at.fill(0, 0, 15); f.at[15] = 1; f.tint.fill(1, 0, 4); f.n = 1; f.show(); }
  }
}

/** A quaternion as a rotation matrix's rows: nine numbers, or laid in a 4 x 4 */
function rotate(q: readonly number[], m: Float32Array, o: number, wide = false): void {
  const [x, y, z, w] = q, r = wide ? 4 : 3;
  m[o] = 1 - 2 * (y * y + z * z); m[o + 1] = 2 * (x * y + z * w); m[o + 2] = 2 * (x * z - y * w);
  m[o + r] = 2 * (x * y - z * w); m[o + r + 1] = 1 - 2 * (x * x + z * z); m[o + r + 2] = 2 * (y * z + x * w);
  m[o + 2 * r] = 2 * (x * z + y * w); m[o + 2 * r + 1] = 2 * (y * z - x * w); m[o + 2 * r + 2] = 1 - 2 * (x * x + y * y);
}
/** A turn `a` about an axis, after q */
function spun(q: readonly number[], ax: number, ay: number, az: number, a: number): number[] {
  const s = Math.sin(a / 2), w = Math.cos(a / 2), x = ax * s, y = ay * s, z = az * s;
  return [w * q[0] + x * q[3] + y * q[2] - z * q[1], w * q[1] - x * q[2] + y * q[3] + z * q[0], w * q[2] + x * q[1] - y * q[0] + z * q[3], w * q[3] - x * q[0] - y * q[1] - z * q[2]];
}
function between(a: readonly number[], b: readonly number[], u: number): number[] {
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, k = ease(0, 1, u);
  const q = [0, 1, 2, 3].map((i) => a[i] * (1 - k) + b[i] * s * k), l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return q.map((v) => v / l);
}
