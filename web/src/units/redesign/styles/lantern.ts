import { Color3, Matrix, Mesh, MeshBuilder, Vector3, VertexData, type Material, type TransformNode } from "@babylonjs/core";
import type { ArtStyle, DesignContext } from "../kit";

// Lantern folk: hollow wrought-iron lamps. The head is a lit lantern, the face is cut out of a dark plate in front of the light,
// and the light (always the team colour) leaks through vents, gaps and panes so it shows from every side.

type P2 = readonly [number, number];
/** A feature seen from the front, as columns: x, lower edge, upper edge */
type Col = readonly [number, number, number];
type Pt = { p: Vector3; n: Vector3 };
type TurnOpts = { seg?: number; sx?: number; sz?: number; n?: number };
type SheetOpts = { face?: number; sx?: number; sz?: number };

const TAU = Math.PI * 2;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const around = (n: number, from: number, to: number) => Array.from({ length: n }, (_, i) => lerp(from, to, n > 1 ? i / (n - 1) : 0));

/** Welds everything that shares a joint and a material into one mesh */
class Forge {
  /** Drawn size of everything on the neck */
  headScale = 1;
  /** Extra turn for whatever is put while it is set */
  tilt: Matrix | null = null;
  /** Share of the asked-for facets that is drawn */
  detail = 0.75;
  private bins = new Map<string, { joint: TransformNode; mat: Material; parts: Mesh[] }>();
  readonly iron: Material;
  readonly bronze: Material;
  readonly brass: Material;
  readonly tin: Material;
  readonly steel: Material;
  /** Lamp-lit inside of a shade */
  readonly lining: Material;
  readonly leather: Material;
  readonly enamel: Material;
  readonly wax: Material;
  /** Lit pane */
  readonly glass: Material;
  /** Hottest light: flames and the cut-outs of the face */
  readonly hot: Material;
  /** Dyed team cloth */
  readonly dye: Material;

  constructor(readonly ctx: DesignContext) {
    const t = ctx.teamColor;
    const lo = Math.min(t.r, t.g, t.b) * 0.8;
    const top = Math.max(t.r, t.g, t.b) - lo;
    const pure = new Color3((t.r - lo) / top, (t.g - lo) / top, (t.b - lo) / top);
    this.iron = ctx.mat("metal", new Color3(0.085, 0.076, 0.076), { roughness: 0.42, metallic: 0.2 });
    this.bronze = ctx.mat("metal", new Color3(0.34, 0.15, 0.045), { roughness: 0.36, metallic: 0.25 });
    this.brass = ctx.mat("metal", new Color3(0.62, 0.36, 0.07), { roughness: 0.3, metallic: 0.25 });
    this.tin = ctx.mat("metal", new Color3(0.36, 0.37, 0.39), { roughness: 0.36, metallic: 0.2 });
    this.steel = ctx.mat("metal", new Color3(0.8, 0.8, 0.82), { roughness: 0.3, metallic: 0.15 });
    this.lining = ctx.mat("bone", new Color3(0.8, 0.55, 0.28), { roughness: 0.6, emissive: new Color3(0.42, 0.24, 0.09) });
    this.leather = ctx.mat("cloth", new Color3(0.13, 0.05, 0.02), { roughness: 0.75 });
    this.enamel = ctx.mat("bone", new Color3(0.92, 0.63, 0.34), { roughness: 0.4 });
    this.wax = ctx.mat("bone", new Color3(0.75, 0.66, 0.5), { roughness: 0.5 });
    this.glass = ctx.mat("bone", pure.scale(0.5), { roughness: 0.25, emissive: pure.scale(0.34) });
    this.hot = ctx.mat("unlit", Color3.Black(), { emissive: new Color3(Math.min(1, pure.r + 0.06), Math.min(1, pure.g + 0.22), Math.min(1, pure.b + 0.08)).scale(0.9) });
    this.dye = ctx.mat("cloth", pure.scale(0.4), { roughness: 0.85 });
  }

  put(mesh: Mesh, joint: TransformNode, mat: Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): void {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    if (this.tilt) { mesh.bakeCurrentTransformIntoVertices(); mesh.bakeTransformIntoVertices(this.tilt); }
    const key = `${joint.uniqueId}:${mat.uniqueId}`;
    const bin = this.bins.get(key) ?? { joint, mat, parts: [] };
    bin.parts.push(mesh);
    this.bins.set(key, bin);
  }

  finish(): void {
    for (const { joint, mat, parts } of this.bins.values()) {
      if (joint === this.ctx.body.neck) for (const p of parts) { p.position.scaleInPlace(this.headScale); p.scaling.setAll(this.headScale); }
      const one = Mesh.MergeMeshes(parts, true, true);
      if (one) this.ctx.add(one, joint, mat);
    }
  }

  /** Raw surface: rows of points with normals; each pair of rows is joined into quads that face their normal */
  surface(rows: Pt[][]): Mesh {
    const pos: number[] = [], nor: number[] = [], idx: number[] = [], uv: number[] = [], base: number[] = [];
    for (const row of rows) {
      base.push(pos.length / 3);
      for (const v of row) { pos.push(v.p.x, v.p.y, v.p.z); nor.push(v.n.x, v.n.y, v.n.z); uv.push(0, 0); }
    }
    const tri = (a: number, b: number, c: number) => {
      const A = Vector3.FromArray(pos, a * 3), B = Vector3.FromArray(pos, b * 3), C = Vector3.FromArray(pos, c * 3);
      const face = Vector3.Cross(A.subtract(B), C.subtract(B));
      if (face.lengthSquared() < 1e-16) return;
      const n = Vector3.FromArray(nor, a * 3).add(Vector3.FromArray(nor, b * 3)).add(Vector3.FromArray(nor, c * 3));
      if (Vector3.Dot(face, n) >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i + 1 < rows.length; i += 2) {
      for (let j = 0; j + 1 < rows[i].length; j++) {
        const a = base[i] + j, b = base[i + 1] + j;
        tri(a, a + 1, b); tri(a + 1, b + 1, b);
      }
    }
    const mesh = new Mesh("lf", this.ctx.scene), vd = new VertexData();
    vd.positions = pos; vd.normals = nor; vd.indices = idx; vd.uvs = uv;
    vd.applyToMesh(mesh);
    return mesh;
  }

  /** Turned shape: profile of [radius, y], bottom to top for an outer wall (top to bottom for an inner one). Edges over about 40 degrees stay crisp. */
  turn(profile: readonly P2[], o: TurnOpts = {}): Mesh {
    const { sx = 1, sz = 1, n = 2 } = o, seg = Math.max(8, Math.round((o.seg ?? 20) * this.detail));
    const pts = profile.filter((p, i) => i === 0 || Math.hypot(p[0] - profile[i - 1][0], p[1] - profile[i - 1][1]) > 1e-6);
    const segN: P2[] = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const dr = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dr, dy);
      segN.push([dy / l, -dr / l]);
    }
    const blend = (a: P2, b: P2 | undefined): P2 => {
      if (!b || a[0] * b[0] + a[1] * b[1] < 0.7) return a;
      const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
      return [x / l, y / l];
    };
    const ring = (p: P2, nn: P2): Pt[] => Array.from({ length: seg + 1 }, (_, j) => {
      const a = (TAU * j) / seg, sn = Math.sin(a), cs = Math.cos(a);
      const k = Math.pow(Math.abs(sn) ** n + Math.abs(cs) ** n, -1 / n);
      const hx = (Math.sign(sn) * Math.abs(sn * k) ** (n - 1)) / sx, hz = (Math.sign(cs) * Math.abs(cs * k) ** (n - 1)) / sz, hl = Math.hypot(hx, hz) || 1;
      return { p: new Vector3(p[0] * k * sn * sx, p[1], p[0] * k * cs * sz), n: new Vector3((hx / hl) * nn[0], nn[1], (hz / hl) * nn[0]).normalize() };
    });
    const rows: Pt[][] = [];
    for (let i = 0; i + 1 < pts.length; i++) rows.push(ring(pts[i], blend(segN[i], segN[i - 1])), ring(pts[i + 1], blend(segN[i], segN[i + 1])));
    return this.surface(rows);
  }

  /** A hoop with a softened square section */
  hoop(r: number, y: number, h: number, t: number, o: TurnOpts = {}): Mesh {
    return this.turn([[r - t * 0.6, y - h / 2], [r + t, y - h * 0.32], [r + t, y + h * 0.32], [r - t * 0.6, y + h / 2]], o);
  }

  bent(x: number, y: number, at: (y: number) => number, off: number, R: number, o: SheetOpts = {}): Pt {
    const { face = 0, sx = 1, sz = 1 } = o, a = face + x / R, r = at(y) + off, e = 0.004, slope = (at(y + e) - at(y - e)) / (2 * e);
    return { p: new Vector3(Math.sin(a) * r * sx, y, Math.cos(a) * r * sz), n: new Vector3(Math.sin(a) / sx, -slope, Math.cos(a) / sz).normalize() };
  }

  /** Sheet bent round a turned wall: `at` gives its radius at a height, `R` turns front-view x into an angle, `face` is the angle it faces */
  sheet(cols: readonly Col[], at: (y: number) => number, off: number, R: number, o: SheetOpts = {}, rows = 5): Mesh {
    const line = (k: number) => cols.map(([x, lo, hi]) => this.bent(x, lo + ((hi - lo) * k) / rows, at, off, R, o));
    const grid: Pt[][] = [];
    for (let k = 0; k < rows; k++) grid.push(line(k), line(k + 1));
    return this.surface(grid);
  }

  /** The bead that edges a sheet */
  bead(cols: readonly Col[], at: (y: number) => number, off: number, R: number, t: number, o: SheetOpts = {}): Mesh {
    const loop: Vector3[] = [];
    const push = (x: number, y: number) => {
      const p = this.bent(x, y, at, off, R, o).p;
      if (!loop.length || Vector3.Distance(loop[loop.length - 1], p) > t * 0.8) loop.push(p);
    };
    for (const c of cols) push(c[0], c[1]);
    for (const c of [...cols].reverse()) push(c[0], c[2]);
    loop.push(loop[0].clone(), loop[1].clone());
    return this.rod(loop, t, 3);
  }

  rod(path: Vector3[], r: number | number[], tess = 8): Mesh {
    return MeshBuilder.CreateTube("lf", { path, tessellation: tess, cap: Mesh.CAP_ALL, ...(typeof r === "number" ? { radius: r } : { radiusFunction: (i: number) => r[i] }) }, this.ctx.scene);
  }

  ball(r: number, sx = 1, sy = 1, sz = 1, steps = 4): Mesh {
    return this.turn(around(steps + 1, -Math.PI / 2, Math.PI / 2).map((a) => [Math.cos(a) * r, Math.sin(a) * r * sy] as const), { seg: steps * 2.8, sx, sz });
  }

  ring(r: number, t: number, sides = 6, seg = 20): Mesh {
    return this.turn(around(sides + 1, -Math.PI, Math.PI).map((a) => [r + t * Math.cos(a), t * Math.sin(a)] as const), { seg });
  }

  /** Flat sheet in the XZ plane facing -Y (the front of something held up in a fist); columns are x, z low, z high */
  flat(cols: readonly Col[], y: number): Mesh {
    const n = new Vector3(0, -1, 0);
    return this.surface([1, 2].map((e) => cols.map((c) => ({ p: new Vector3(c[0], y, c[e]), n }))));
  }

  /** Rivets round a hoop */
  rivets(joint: TransformNode, mat: Material, n: number, r: number, y: number, size: number, sz = 1): void {
    for (let i = 0; i < n; i++) this.put(this.ball(size, 1, 1, 1, 4), joint, mat, Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r * sz);
  }

  /** Flat-faced loft through rings with the same number of points */
  loft(rings: Vector3[][]): Mesh {
    const rows: Pt[][] = [], n = rings[0].length;
    for (let i = 0; i + 1 < rings.length; i++) {
      const mid = rings[i].concat(rings[i + 1]).reduce((a, b) => a.add(b), Vector3.Zero()).scale(1 / (2 * n));
      for (let j = 0; j < n; j++) {
        const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % n];
        let nn = Vector3.Cross(b.subtract(a), c.subtract(a));
        if (nn.lengthSquared() < 1e-14) nn = Vector3.Cross(d.subtract(b), c.subtract(b));
        if (nn.lengthSquared() < 1e-14) continue;
        nn.normalize();
        if (Vector3.Dot(nn, a.add(b).add(c).add(d).scale(0.25).subtract(mid)) < 0) nn.scaleInPlace(-1);
        rows.push([{ p: a, n: nn }, { p: b, n: nn }], [{ p: c, n: nn }, { p: d, n: nn }]);
      }
    }
    return this.surface(rows);
  }
}

// ---------------------------------------------------------------- shared house parts

/** Radius of a profile at a height (outer wall only) */
function wall(profile: readonly P2[]): (y: number) => number {
  return (y) => {
    for (let i = 0; i + 1 < profile.length; i++) {
      const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
      if (y >= y0 && y <= y1 && y1 > y0) return lerp(r0, r1, (y - y0) / (y1 - y0));
    }
    return y < profile[0][1] ? profile[0][0] : profile[profile.length - 1][0];
  };
}

/** Rounds off a coarse profile (Catmull-Rom) */
function soft(p: readonly P2[], steps = 2): P2[] {
  const out: P2[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([Math.max(0, f(0)), f(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

const sc = (p: readonly P2[], k: number): P2[] => p.map(([r, y]) => [r * k, y * k] as const);
const bow = (k: number) => Math.sin(k * Math.PI);
/** Columns from x0 to x1; everything multiplied by s */
const cols = (s: number, n: number, x0: number, x1: number, lo: (k: number) => number, hi: (k: number) => number): Col[] =>
  Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n) * s, lo(i / n) * s, hi(i / n) * s] as const);
const mirror = (c: readonly Col[]): Col[] => c.map(([x, l, h]) => [-x, l, h] as const);
const flame = (s: number, x: number, w: number, base: number, h: number): Col[] => cols(s, 8, x - w, x + w, (k) => base - h * 0.12 * bow(k), (k) => base + h * Math.pow(bow(k), 1.7));
const v3 = (s: number, pts: readonly (readonly [number, number, number])[]) => pts.map(([x, y, z]) => new Vector3(x * s, y * s, z * s));

/** A turned lamp-post limb hanging from its joint, with a ball fitting on top and a hoop in the middle */
function limb(f: Forge, joint: TransformNode, len: number, r0: number, r1: number, body: Material, fit: Material, ballR = r0 * 1.15): void {
  f.put(f.turn(soft([[r1 * 0.8, -len], [r1, -len * 0.86], [r0 * 0.92, -len * 0.55], [r0, -len * 0.3], [r0 * 0.7, 0]], 1), { seg: 12 }), joint, body);
  f.put(f.ball(ballR), joint, fit);
  f.put(f.hoop(lerp(r0, r1, 0.5), -len * 0.5, r0 * 0.5, r0 * 0.14, { seg: 12 }), joint, fit);
}

/** Candlestick foot: a turned stem in a drip pan that is long at the toe */
function foot(f: Forge, knee: TransformNode, shin: number, w: number, body: Material, rim: Material, long = 1.45): void {
  const y = -shin, z = w * (long - 1) * 0.75;
  f.put(f.turn([[0, y], [w, y], [w, y + w * 0.16], [w * 0.9, y + w * 0.26], [w * 0.62, y + w * 0.5], [w * 0.4, y + w * 0.95], [0, y + w]], { seg: 16, sz: long }), knee, body, 0, 0, z);
  f.put(f.hoop(w, y + w * 0.14, w * 0.2, w * 0.07, { seg: 16, sz: long }), knee, rim, 0, 0, z);
}

/** Leather mitt closed round a handle that runs along Z */
function fist(f: Forge, hand: TransformNode, k: number, skin: Material): void {
  f.put(f.ball(k, 0.92, 1, 1.05), hand, skin, 0, k * 0.1, 0);
  for (const z of [-0.6, 0, 0.6]) f.put(f.ring(k * 0.72, k * 0.33, 6, 12), hand, skin, 0, -k * 0.12, z * k, Math.PI / 2);
}

function openHand(f: Forge, hand: TransformNode, k: number, skin: Material, side: number): void {
  f.put(f.ball(k, 0.9, 1.05, 0.5), hand, skin, 0, -k * 0.2, 0);
  const finger = (x0: number, y0: number, x1: number, y1: number, z: number) =>
    f.put(f.rod(v3(k, [[x0, y0, 0], [lerp(x0, x1, 0.6), lerp(y0, y1, 0.6), z * 0.3], [x1, y1, z]]), [0.27 * k, 0.27 * k, 0.17 * k], 8), hand, skin);
  finger(-0.5, -0.8, -0.72, -1.75, 0.3); finger(0, -0.9, 0, -2, 0.3); finger(0.5, -0.8, 0.72, -1.75, 0.3);
  finger(-side * 0.6, 0, -side * 1.3, -0.7, 0.4);
}

/** Cut-out in a plate: lit shape with a bead round it */
function cut(f: Forge, joint: TransformNode, c: readonly Col[], at: (y: number) => number, off: number, R: number, t: number, o: SheetOpts = {}, lit = f.hot, edge = f.iron): void {
  f.put(f.sheet(c, at, off, R, o, 3), joint, lit);
  if (t > 0) f.put(f.bead(c, at, off + t * 0.2, R, t, o), joint, edge);
}

/** Iron guard bars that follow a wall */
function cage(f: Forge, joint: TransformNode, at: (y: number) => number, y0: number, y1: number, angles: number[], t: number, mat: Material, off = 0): void {
  for (const a of angles) f.put(f.rod(around(5, y0, y1).map((y) => new Vector3(Math.sin(a) * (at(y) + off), y, Math.cos(a) * (at(y) + off))), t, 4), joint, mat);
}

// ---------------------------------------------------------------- knight: the pot-bellied stove that fights with its own door and a candle snuffer

function knight(ctx: DesignContext): void {
  const f = new Forge(ctx), { body: b, m } = ctx, S = m.s, sz = 0.92;
  f.detail = 0.62;
  const { iron, bronze, brass } = f;

  const belly = soft(sc([[0.2, -0.04], [0.29, 0.04], [0.335, 0.15], [0.325, 0.27], [0.27, 0.38], [0.17, 0.46], [0.1, 0.48]], S)), bw = wall(belly), R = 0.33 * S;
  f.put(f.turn(belly, { seg: 24, sz }), b.torso, iron);
  f.put(f.hoop(0.285 * S, 0.035 * S, 0.055 * S, 0.022 * S, { seg: 24, sz }), b.torso, bronze);
  f.put(f.hoop(0.265 * S, 0.385 * S, 0.05 * S, 0.02 * S, { seg: 24, sz }), b.torso, bronze);
  f.rivets(b.torso, brass, 14, 0.308 * S, 0.035 * S, 0.016 * S, sz);
  // The open fire door
  const mouth = cols(S, 12, -0.17, 0.17, () => 0.1, (k) => 0.255 + 0.075 * bow(k));
  f.put(f.sheet(mouth, bw, 0.004 * S, R, { sz }), b.torso, f.glass);
  for (const [x, w, h] of [[-0.095, 0.06, 0.13], [0.1, 0.055, 0.1], [0, 0.075, 0.185]]) f.put(f.sheet(flame(S, x, w, 0.115, h), bw, 0.01 * S, R, { sz }), b.torso, f.hot);
  f.put(f.bead(mouth, bw, 0.006 * S, R, 0.02 * S, { sz }), b.torso, bronze);
  for (const x of [-0.06, 0.06]) f.put(f.rod(around(6, 0.1, 0.32).map((y) => f.bent(x * S, y * S, bw, 0.02 * S, R, { sz }).p), 0.011 * S, 6), b.torso, iron);
  // Vents in the back
  const grate = cols(S, 12, -0.2, 0.2, (k) => 0.13 - 0.03 * bow(k), (k) => 0.26 + 0.07 * bow(k));
  cut(f, b.torso, grate, bw, 0.006 * S, R, 0.018 * S, { face: Math.PI, sz }, f.glass, bronze);
  for (const x of [-0.1, 0, 0.1]) f.put(f.rod(around(5, 0.1, 0.32).map((y) => f.bent(x * S, y * S, bw, 0.018 * S, R, { sz, face: Math.PI }).p), 0.014 * S, 6), b.torso, iron);
  // Stove pipe
  const px = -0.2 * S, pz = -0.27 * S;
  f.put(f.rod(v3(S, [[-0.16, 0.34, -0.18], [-0.19, 0.4, -0.25], [-0.2, 0.48, -0.27], [-0.2, 0.78, -0.27]]), 0.062 * S, 12), b.torso, iron);
  f.put(f.hoop(0.062 * S, 0.56 * S, 0.04 * S, 0.014 * S, { seg: 12 }), b.torso, bronze, px, 0, pz);
  f.put(f.hoop(0.06 * S, 0.77 * S, 0.05 * S, 0.02 * S, { seg: 12 }), b.torso, bronze, px, 0, pz);
  f.put(f.turn(sc([[0, 0.85], [0.12, 0.83], [0.12, 0.845], [0, 0.92]], S), { seg: 14 }), b.torso, iron, px, 0, pz);
  for (const a of [0.5, 2.6, 4.7]) f.put(f.rod(v3(S, [[Math.sin(a) * 0.055, 0.78, Math.cos(a) * 0.055], [Math.sin(a) * 0.055, 0.85, Math.cos(a) * 0.055]]), 0.012 * S, 5), b.torso, iron, px, 0, pz);

  // Hips
  f.put(f.turn(sc([[0, -0.15], [0.16, -0.13], [0.26, -0.04], [0.27, 0.03], [0.22, 0.1]], S), { seg: 24, sz }), b.hip, iron);
  f.put(f.turn(sc([[0.23, -0.1], [0.34, -0.14], [0.35, -0.125], [0.27, 0.03], [0.26, 0.03]], S), { seg: 24, sz }), b.hip, f.leather);
  f.put(f.hoop(0.345 * S, -0.133 * S, 0.03 * S, 0.012 * S, { seg: 24, sz }), b.hip, bronze);

  // Head: squat ship's lantern with a bell roof
  const glob = soft(sc([[0.165, 0.02], [0.205, 0.07], [0.22, 0.15], [0.205, 0.235], [0.17, 0.28]], S)), hw = wall(glob), HR = 0.22 * S;
  f.put(f.turn(sc([[0, -0.06], [0.14, -0.06], [0.2, -0.02], [0.215, 0.01], [0.215, 0.035], [0.16, 0.045]], S), { seg: 24 }), b.neck, bronze);
  f.put(f.turn(glob, { seg: 24 }), b.neck, f.glass);
  f.put(f.turn(soft(sc([[0.19, 0.262], [0.265, 0.25], [0.275, 0.262], [0.235, 0.315], [0.16, 0.37], [0.1, 0.395], [0.085, 0.43], [0.11, 0.44], [0.11, 0.455], [0, 0.49]], S), 2), { seg: 24 }), b.neck, iron);
  f.put(f.hoop(0.268 * S, 0.259 * S, 0.03 * S, 0.012 * S, { seg: 24 }), b.neck, bronze);
  f.put(f.ring(0.062 * S, 0.014 * S), b.neck, brass, 0, 0.535 * S, 0, Math.PI / 2);
  f.put(f.hoop(0.105 * S, 0.408 * S, 0.05 * S, 0.012 * S), b.neck, f.glass);
  cage(f, b.neck, () => 0.115 * S, 0.385 * S, 0.435 * S, around(8, 0, TAU * 0.875), 0.011 * S, iron);
  cage(f, b.neck, hw, 0.03 * S, 0.27 * S, around(6, 1.25, TAU - 1.25), 0.016 * S, iron, 0.012 * S);
  f.put(f.hoop(0.22 * S, 0.15 * S, 0.03 * S, 0.016 * S, { seg: 24 }), b.neck, iron);
  const plate = cols(S, 16, -0.235, 0.235, () => 0.025, () => 0.272);
  f.put(f.sheet(plate, hw, 0.024 * S, HR), b.neck, iron);
  f.put(f.bead(plate, hw, 0.02 * S, HR, 0.012 * S), b.neck, bronze);
  const off = 0.032 * S, eye = cols(S, 8, 0.035, 0.17, (k) => lerp(0.142, 0.172, k), (k) => lerp(0.168, 0.225, k) - 0.03 * k ** 6);
  for (const e of [eye, mirror(eye)]) cut(f, b.neck, e, hw, off, HR, 0.008 * S);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.056, d = Math.abs(i) * 0.006;
    cut(f, b.neck, cols(S, 3, x - 0.021, x + 0.021, () => 0.06 - d * 0.4, () => 0.112 - d), hw, off, HR, 0.006 * S);
  }

  for (const [sh, el, side] of [[b.leftShoulder, b.leftElbow, -1], [b.rightShoulder, b.rightElbow, 1]] as const) {
    limb(f, sh, m.upperArm, 0.085 * S, 0.075 * S, iron, bronze, 0.1 * S);
    limb(f, el, m.foreArm, 0.08 * S, 0.07 * S, iron, bronze, 0.09 * S);
    f.put(f.turn(soft(sc([[0.17, -0.1], [0.2, -0.11], [0.195, -0.07], [0.165, 0.03], [0.09, 0.105], [0, 0.125]], S), 2), { seg: 20 }), sh, iron, 0, 0.02 * S, 0, 0, 0, -side * 0.25);
    f.put(f.hoop(0.192 * S, -0.098 * S, 0.035 * S, 0.014 * S), sh, bronze, 0, 0.02 * S, 0, 0, 0, -side * 0.25);
    f.tilt = Matrix.RotationZ(-side * 0.25);
    f.put(f.turn(sc([[0.196, -0.07], [0.194, -0.045], [0.185, -0.005], [0.172, 0.03], [0.155, 0.05]], S)), sh, f.glass, 0, 0.02 * S, 0);
    cage(f, sh, (y) => (0.2 - 0.0025 * Math.max(0, y / S + 0.06) * 100) * S, -0.06 * S, 0.06 * S, around(9, 0, TAU * (8 / 9)), 0.011 * S, iron);
    f.put(f.hoop(0.158 * S, 0.068 * S, 0.024 * S, 0.012 * S), sh, bronze);
    f.tilt = null;
    f.put(f.turn(sc([[0.075, -0.1], [0.115, -0.09], [0.12, -0.07], [0.085, 0.08], [0.06, 0.08]], S), { seg: 14 }), el, f.leather, 0, -m.foreArm + 0.12 * S, 0);
  }
  fist(f, b.rightHand, 0.085 * S, f.leather);
  fist(f, b.leftHand, 0.085 * S, f.leather);
  for (const [hp, kn] of [[b.leftHip, b.leftKnee], [b.rightHip, b.rightKnee]] as const) {
    limb(f, hp, m.thigh, 0.11 * S, 0.095 * S, iron, bronze, 0.115 * S);
    limb(f, kn, m.shin, 0.095 * S, 0.085 * S, iron, bronze, 0.11 * S);
    foot(f, kn, m.shin, 0.15 * S, iron, bronze, 1.35);
  }

  // Candle snuffer: a bell on a bar, mouth towards the blow
  const H = b.rightHand, z1 = 0.72 * S, bz = z1 + 0.1 * S;
  f.put(f.rod(v3(1, [[0, 0, -0.2 * S], [0, 0, z1 + 0.02 * S]]), 0.026 * S, 10), H, iron);
  f.put(f.ball(0.05 * S), H, brass, 0, 0, -0.21 * S);
  f.put(f.turn(soft(sc([[0, 0.14], [0.06, 0.09], [0.12, -0.06], [0.17, -0.2], [0.2, -0.21], [0.205, -0.19], [0.16, -0.06], [0.11, 0.1], [0.06, 0.17], [0, 0.185]], S), 1), { seg: 24 }), H, bronze, 0, 0, bz);
  f.put(f.hoop(0.197 * S, -0.195 * S, 0.04 * S, 0.016 * S, { seg: 24 }), H, iron, 0, 0, bz);
  f.put(f.hoop(0.115 * S, 0.085 * S, 0.035 * S, 0.014 * S), H, iron, 0, 0, bz);
  f.put(f.ball(0.04 * S), H, brass, 0, 0.215 * S, bz);

  // Stove door
  const D = b.leftHand, dy = -0.11 * S;
  const door = (p: readonly P2[], mat: Material) => f.put(f.turn(p.map(([r, y]) => [r, y * S] as const), { seg: 52, sx: 0.37 * S, sz: 0.45 * S, n: 4 }), D, mat, 0, dy, 0, 0, 0, Math.PI);
  door([[0, -0.03], [0.96, -0.03], [1, -0.01], [1, 0.03], [0.94, 0.05], [0.74, 0.055], [0.7, 0.02]], iron);
  door([[0.9, -0.035], [1.03, -0.035], [1.05, -0.01], [1.05, 0.025], [1.0, 0.045], [0.94, 0.045]], bronze);
  door([[0.72, 0.024], [0, 0.036]], f.glass);
  for (const [x, w, h] of [[-0.12, 0.1, 0.26], [0.13, 0.09, 0.3], [0, 0.11, 0.42]]) f.put(f.flat(flame(S, x, w, -0.29, h), dy - 0.042 * S), D, f.hot);
  for (const x of [-0.18, -0.06, 0.06, 0.18]) f.put(f.rod(v3(S, [[x, dy / S - 0.055, -0.33], [x, dy / S - 0.055, 0.33]]), 0.017 * S, 6), D, iron);
  for (const z of [-0.24, 0.24]) {
    f.put(f.rod(v3(S, [[0.4, dy / S - 0.01, z - 0.08], [0.4, dy / S - 0.01, z + 0.08]]), 0.034 * S, 10), D, brass);
    f.put(f.ball(0.07 * S, 1.1, 0.25, 0.5), D, brass, 0.33 * S, dy - 0.055 * S, z * S);
  }
  f.put(f.rod(v3(S, [[-0.3, dy / S - 0.05, 0.02], [-0.34, dy / S - 0.1, 0.02], [-0.38, dy / S - 0.11, 0.02], [-0.42, dy / S - 0.11, 0.02]]), 0.02 * S, 8), D, brass);
  f.put(f.ball(0.042 * S), D, brass, -0.43 * S, dy - 0.11 * S, 0.02 * S);
  f.finish();
}

// ---------------------------------------------------------------- squire: the worried hand lamp with half a pair of wick scissors

function squire(ctx: DesignContext): void {
  const f = new Forge(ctx), { body: b, m } = ctx, S = m.s, sz = 0.85;
  const { iron, bronze, brass, tin, leather } = f;

  const can = soft(sc([[0.13, -0.04], [0.15, 0.02], [0.14, 0.14], [0.155, 0.26], [0.15, 0.33], [0.08, 0.385], [0.05, 0.4]], S)), cw = wall(can);
  f.put(f.turn(can, { seg: 20, sz }), b.torso, tin);
  f.put(f.hoop(0.155 * S, 0.02 * S, 0.05 * S, 0.014 * S, { sz }), b.torso, leather);
  f.put(f.hoop(0.155 * S, 0.315 * S, 0.026 * S, 0.01 * S, { sz }), b.torso, iron);
  cut(f, b.torso, cols(S, 10, -0.07, 0.07, (k) => 0.16 - 0.07 * bow(k), (k) => 0.16 + 0.1 * bow(k)), cw, 0.006 * S, 0.15 * S, 0.014 * S, { sz }, f.glass);
  f.put(f.sheet(flame(S, 0, 0.042, 0.12, 0.11), cw, 0.011 * S, 0.15 * S, { sz }), b.torso, f.hot);

  // Candles on the back
  f.put(f.turn(sc([[0, 0.0], [0.1, 0.0], [0.11, 0.18], [0.1, 0.18], [0.09, 0.12], [0, 0.12]], S), { seg: 14, sx: 1.15, sz: 0.65 }), b.torso, leather, 0, 0.06 * S, -0.18 * S);
  f.put(f.hoop(0.11 * S, 0.22 * S, 0.03 * S, 0.01 * S, { seg: 14, sx: 1.15, sz: 0.65 }), b.torso, brass, 0, 0, -0.18 * S);
  for (const [x, y, t] of [[-0.075, 0.36, 0.14], [0, 0.41, 0], [0.075, 0.33, -0.14]]) {
    f.put(f.turn(sc([[0, 0.14], [0.034, 0.14], [0.034, y - 0.01], [0.026, y], [0, y - 0.005]], S), { seg: 10 }), b.torso, f.wax, x * 0.7 * S, 0, -0.18 * S, 0, 0, t);
    f.put(f.ball(0.032 * S, 1, 2, 1, 5), b.torso, f.hot, (x * 0.7 - Math.sin(t) * (y + 0.055)) * S, (y + 0.055) * Math.cos(t) * S, -0.18 * S);
  }

  // Hips and a dyed cloth front and back
  f.put(f.turn(sc([[0, -0.1], [0.09, -0.09], [0.145, -0.02], [0.15, 0.03], [0.12, 0.06]], S), { seg: 18, sz }), b.hip, leather);
  for (const face of [0, Math.PI]) f.put(f.sheet(cols(S, 6, -0.1, 0.1, (k) => -0.2 - 0.02 * bow(k), () => 0.03), (y) => 0.15 * S - y * 0.25, 0.004, 0.15 * S, { sz, face }), b.hip, f.dye);

  // Head: round hand lamp, lid ajar
  f.headScale = 1.2;
  const glob = soft(sc([[0.115, 0.03], [0.175, 0.08], [0.2, 0.165], [0.18, 0.255], [0.125, 0.31]], S)), hw = wall(glob), HR = 0.2 * S;
  f.put(f.turn(sc([[0, -0.05], [0.07, -0.05], [0.085, -0.01], [0.135, 0.0], [0.145, 0.02], [0.14, 0.045], [0.1, 0.05]], S)), b.neck, tin);
  f.put(f.turn(glob, { seg: 26 }), b.neck, f.glass);
  f.put(f.hoop(0.126 * S, 0.31 * S, 0.035 * S, 0.016 * S), b.neck, iron);
  f.put(f.turn(sc([[0.12, 0.32], [0.1, 0.33], [0, 0.35]], S), { seg: 16 }), b.neck, f.hot);
  f.put(f.turn(soft(sc([[0, 0], [0.12, -0.012], [0.165, -0.02], [0.17, -0.005], [0.11, 0.05], [0.06, 0.1], [0.07, 0.115], [0, 0.145]], S), 2)), b.neck, tin, 0, 0.365 * S, -0.03 * S, -0.32, 0, 0.08);
  f.put(f.ball(0.026 * S), b.neck, brass, 0, 0.335 * S, -0.16 * S);
  cage(f, b.neck, hw, 0.035 * S, 0.31 * S, around(5, 1.45, TAU - 1.45), 0.011 * S, iron, 0.01 * S);
  // Wire handle
  const bail = around(15, -1, 1).map((k) => new Vector3(Math.sin((k * Math.PI) / 2) * 0.225, 0.17 + Math.cos((k * Math.PI) / 2) * 0.42, -0.02 - Math.cos((k * Math.PI) / 2) * 0.12).scale(S));
  f.put(f.rod(bail, 0.013 * S, 6), b.neck, iron);
  f.put(f.rod(bail.slice(5, 10), 0.026 * S, 8), b.neck, leather);
  for (const x of [-1, 1]) f.put(f.ball(0.032 * S), b.neck, brass, x * 0.213 * S, 0.17 * S, -0.02 * S);
  // Face
  const plate = cols(S, 14, -0.2, 0.2, (k) => 0.04 + 0.03 * (2 * k - 1) ** 4, (k) => 0.3 - 0.03 * (2 * k - 1) ** 4);
  f.put(f.sheet(plate, hw, 0.012 * S, HR), b.neck, iron);
  f.put(f.bead(plate, hw, 0.01 * S, HR, 0.009 * S), b.neck, tin);
  const off = 0.02 * S;
  const eye = cols(S, 10, 0.03, 0.13, (k) => 0.155 - 0.02 * bow(k), (k) => lerp(0.235, 0.175, k) + 0.012 * bow(k));
  const brow = cols(S, 6, 0.025, 0.14, (k) => lerp(0.262, 0.205, k), (k) => lerp(0.28, 0.216, k));
  for (const e of [eye, mirror(eye)]) cut(f, b.neck, e, hw, off, HR, 0.006 * S);
  for (const e of [brow, mirror(brow)]) cut(f, b.neck, e, hw, off, HR, 0);
  cut(f, b.neck, cols(S, 16, -0.07, 0.07, (k) => 0.083 + 0.012 * bow(4 * k) - 0.008 * bow(k), (k) => 0.101 + 0.012 * bow(4 * k) + 0.008 * bow(k)), hw, off, HR, 0);

  for (const [sh, el] of [[b.leftShoulder, b.leftElbow], [b.rightShoulder, b.rightElbow]] as const) {
    limb(f, sh, m.upperArm, 0.05 * S, 0.045 * S, bronze, iron, 0.068 * S);
    limb(f, el, m.foreArm, 0.047 * S, 0.042 * S, bronze, iron, 0.055 * S);
    f.put(f.turn(sc([[0.06, -0.08], [0.085, -0.07], [0.085, -0.055], [0.055, 0.07], [0.04, 0.07]], S), { seg: 12 }), el, leather, 0, -m.foreArm + 0.1 * S, 0);
  }
  fist(f, b.rightHand, 0.066 * S, leather);
  fist(f, b.leftHand, 0.066 * S, leather);
  for (const [hp, kn] of [[b.leftHip, b.leftKnee], [b.rightHip, b.rightKnee]] as const) {
    limb(f, hp, m.thigh, 0.062 * S, 0.055 * S, bronze, iron, 0.07 * S);
    limb(f, kn, m.shin, 0.054 * S, 0.046 * S, bronze, iron, 0.064 * S);
    foot(f, kn, m.shin, 0.1 * S, tin, iron, 1.5);
  }

  // Half a pair of scissors, held well off the face
  f.tilt = Matrix.RotationYawPitchRoll(0.6, 0.72, 0);
  const H = b.rightHand, blade = (z: number, h: number, up: number, t: number) => v3(S, [[0, up, z], [t, up - h * 0.35, z], [0, up - h, z], [-t, up - h * 0.35, z]]);
  f.put(f.loft([blade(0.06, 0.07, 0.035, 0.016), blade(0.17, 0.13, 0.07, 0.024), blade(0.28, 0.16, 0.08, 0.024), blade(0.62, 0.115, 0.06, 0.02), blade(0.88, 0.004, 0.04, 0.003)]), H, f.steel);
  f.put(f.rod(v3(S, [[0, 0, 0.12], [0, 0, -0.09]]), 0.02 * S, 8), H, iron);
  f.put(f.ring(0.075 * S, 0.021 * S), H, iron, 0, 0, -0.165 * S, 0, 0, Math.PI / 2);
  f.put(f.rod(v3(S, [[-0.03, 0, 0.23], [0.03, 0, 0.23]]), 0.03 * S, 10), H, brass);
  f.finish();
}

// ---------------------------------------------------------------- samurai: the folding paper lantern with headlamp shoulders that throw shots back

function samurai(ctx: DesignContext): void {
  const f = new Forge(ctx), { body: b, m } = ctx, S = m.s, sz = 0.84;
  const { iron, bronze, brass, tin } = f;

  // Hollow body of hoops, light in the gaps
  const core = soft(sc([[0.1, -0.04], [0.115, 0.06], [0.15, 0.25], [0.165, 0.36], [0.1, 0.44], [0.06, 0.46]], S)), w = (y: number) => wall(core)(y * S);
  f.put(f.turn(core, { seg: 20, sz }), b.torso, f.glass);
  for (const y of [0.0, 0.1, 0.2, 0.3, 0.395]) f.put(f.turn([[w(y - 0.035), (y - 0.035) * S], [w(y - 0.035) + 0.022 * S, (y - 0.033) * S], [w(y) + 0.03 * S, y * S], [w(y + 0.035) + 0.016 * S, (y + 0.033) * S], [w(y + 0.035), (y + 0.035) * S]], { sz }), b.torso, iron);
  f.put(f.turn(sc([[0.12, 0.4], [0.1, 0.45], [0.05, 0.48]], S), { seg: 16, sz }), b.torso, iron);
  // Sash and a skirt of two folding shades
  f.put(f.hoop(0.14 * S, 0.03 * S, 0.1 * S, 0.02 * S, { sz: 0.9 }), b.hip, f.dye);
  f.put(f.ball(0.06 * S, 1, 0.9, 0.7), b.hip, f.dye, 0, 0.03 * S, -0.15 * S);
  for (const [x, t] of [[-0.05, -0.2], [0.05, 0.16]]) f.put(f.loft([0, 0.12, 0.26, 0.34].map((d, i) => {
    const ww = [0.03, 0.05, 0.065, 0.06][i], z = -0.16 - d * 0.5;
    return v3(S, [[x - ww + t * d, -d, z], [x + ww + t * d, -d - (i === 3 ? 0.03 : 0), z], [x + ww + t * d, -d, z - 0.014], [x - ww + t * d, -d, z - 0.014]]);
  })), b.hip, f.dye);
  for (const [y0, r0, y1, r1] of [[0.0, 0.14, -0.1, 0.205], [-0.08, 0.18, -0.2, 0.26]]) {
    f.put(f.turn(sc([[r1 - 0.015, y1], [r1, y1], [r1 + 0.004, y1 + 0.015], [r0, y0], [r0 - 0.01, y0 - 0.02], [r1 - 0.015, y1]], S), { seg: 22, sz: 0.95 }), b.hip, iron);
    f.put(f.hoop(r1 * S, (y1 + 0.005) * S, 0.02 * S, 0.01 * S, { seg: 22, sz: 0.95 }), b.hip, brass);
  }
  f.put(f.turn(sc([[0, -0.11], [0.1, -0.1], [0.13, 0], [0.13, 0.06], [0.1, 0.08]], S), { seg: 16 }), b.hip, iron);

  // Head: tall ribbed paper lantern
  f.headScale = 1.12;
  const paper: P2[] = [], N = 7, y0 = 0.03, y1 = 0.41;
  const swell = (k: number) => 0.052 * Math.sin(Math.PI * (0.08 + 0.84 * k));
  for (let i = 0; i <= N * 4; i++) { const k = i / (N * 4); paper.push([(0.105 + swell(k) + 0.012 * Math.abs(Math.sin(k * N * Math.PI))) * S, lerp(y0, y1, k) * S]); }
  const pw = wall(paper), even = (y: number) => (0.117 + swell((y / S - y0) / (y1 - y0))) * S, HR = 0.16 * S;
  f.put(f.turn(paper, { seg: 24 }), b.neck, f.glass);
  for (let i = 1; i < N; i++) { const y = lerp(y0, y1, i / N) * S; f.put(f.ring(pw(y) + 0.002 * S, 0.006 * S), b.neck, iron, 0, y, 0); }
  f.put(f.turn(sc([[0, -0.05], [0.07, -0.05], [0.09, -0.02], [0.135, -0.005], [0.14, 0.03], [0.12, 0.045]], S)), b.neck, iron);
  f.put(f.hoop(0.14 * S, 0.02 * S, 0.02 * S, 0.008 * S), b.neck, brass);
  f.put(f.turn(sc([[0.12, 0.395], [0.145, 0.4], [0.15, 0.425], [0.135, 0.44], [0.07, 0.45], [0.06, 0.47], [0, 0.475]], S)), b.neck, iron);
  f.put(f.hoop(0.147 * S, 0.415 * S, 0.018 * S, 0.008 * S), b.neck, brass);
  // Hanging cord and tassel
  f.put(f.rod(soft([[0, 0.47], [0.03, 0.54], [0.1, 0.56], [0.165, 0.5], [0.2, 0.38], [0.205, 0.3]], 3).map(([z, y]) => new Vector3(0, y * S, -z * S)), 0.013 * S, 6), b.neck, f.dye);
  f.put(f.ball(0.032 * S), b.neck, brass, 0, 0.29 * S, -0.205 * S);
  f.put(f.turn(sc([[0, 0.08], [0.045, 0.08], [0.04, 0.2], [0.02, 0.28], [0, 0.285]], S), { seg: 10 }), b.neck, f.dye, 0, 0, -0.205 * S);
  // Face plate
  const plate = cols(S, 14, -0.165, 0.165, (k) => 0.06 + 0.09 * (2 * k - 1) ** 2, () => 0.335);
  f.put(f.sheet(plate, even, 0.014 * S, HR), b.neck, iron);
  f.put(f.bead(plate, even, 0.012 * S, HR, 0.008 * S), b.neck, brass);
  const off = 0.022 * S;
  const eye = cols(S, 8, 0.026, 0.14, (k) => 0.228 - 0.008 * bow(k), (k) => 0.258 + 0.004 * k);
  const tash = cols(S, 8, 0.0, 0.085, (k) => 0.15 - 0.012 * bow(k) + 0.012 * k ** 3, (k) => 0.166 - 0.012 * bow(k) + 0.004 * k ** 3);
  for (const e of [eye, mirror(eye)]) cut(f, b.neck, e, even, off, HR, 0.006 * S);
  for (const e of [tash, mirror(tash)]) cut(f, b.neck, e, even, off, HR, 0);

  for (const [sh, el, side] of [[b.leftShoulder, b.leftElbow, -1], [b.rightShoulder, b.rightElbow, 1]] as const) {
    limb(f, sh, m.upperArm, 0.056 * S, 0.048 * S, iron, bronze, 0.07 * S);
    limb(f, el, m.foreArm, 0.052 * S, 0.042 * S, iron, bronze, 0.058 * S);
    // Headlamp reflector, dish outwards
    const dish = (p: readonly P2[], mat: Material) => f.put(f.turn(sc(p, S), { seg: 24 }), sh, mat, side * 0.05 * S, 0, 0, 0, 0, -side * 1.25);
    dish([[0, 0.0], [0.07, 0.01], [0.13, 0.05], [0.165, 0.11], [0.175, 0.11], [0.175, 0.125], [0.155, 0.125]], iron);
    dish([[0.16, 0.12], [0.12, 0.068], [0.06, 0.035], [0, 0.03]], brass);
    f.put(f.ball(0.05 * S), sh, f.hot, side * (0.05 + 0.065 * Math.sin(1.25)) * S, 0.065 * Math.cos(1.25) * S, 0);
    f.put(f.turn(sc([[0.05, -0.1], [0.075, -0.09], [0.062, 0.08], [0.045, 0.08]], S), { seg: 12 }), el, f.leather, 0, -m.foreArm + 0.1 * S, 0);
    f.put(f.hoop(0.066 * S, -m.foreArm + 0.17 * S, 0.02 * S, 0.008 * S, { seg: 12 }), el, brass);
  }
  fist(f, b.rightHand, 0.062 * S, f.leather);
  fist(f, b.leftHand, 0.062 * S, f.leather);
  for (const [hp, kn] of [[b.leftHip, b.leftKnee], [b.rightHip, b.rightKnee]] as const) {
    limb(f, hp, m.thigh, 0.075 * S, 0.06 * S, iron, bronze, 0.078 * S);
    limb(f, kn, m.shin, 0.062 * S, 0.048 * S, iron, bronze, 0.07 * S);
    foot(f, kn, m.shin, 0.095 * S, iron, brass, 1.5);
  }

  // Long blade with a lit edge
  f.tilt = Matrix.RotationYawPitchRoll(0.1, 0.16, 0);
  const H = b.rightHand, ks = [0, 0.2, 0.4, 0.6, 0.8, 0.92];
  const sect = (k: number, h: number, t: number, drop = 0) => { const z = lerp(0.1, 1.15, k), u = 0.07 * k * k - drop; return v3(S, [[0, u + 0.02, z], [t, u, z], [0, u - h, z], [-t, u, z]]); };
  f.put(f.loft([...ks.map((k) => sect(k, 0.045, 0.014)), sect(1, 0.002, 0.002)]), H, f.steel);
  f.put(f.loft([...ks.map((k) => sect(k, 0.024, 0.011, 0.03)), sect(1, 0.002, 0.002)]), H, f.hot);
  f.put(f.turn(sc([[0, -0.012], [0.07, -0.012], [0.078, 0], [0.07, 0.012], [0, 0.012]], S), { seg: 18 }), H, brass, 0, 0, 0.095 * S, Math.PI / 2);
  f.put(f.rod(v3(S, [[0, 0, 0.1], [0, 0, -0.26]]), 0.023 * S, 8), H, f.dye);
  f.put(f.ball(0.034 * S), H, brass, 0, 0, -0.26 * S);
  f.finish();
}

// ---------------------------------------------------------------- aegis: the street lamp that holds its shade over everyone

function aegis(ctx: DesignContext): void {
  const f = new Forge(ctx), { body: b, m } = ctx, S = m.s, sz = 0.8;
  const { iron, bronze, brass, enamel } = f;

  const bod = soft(sc([[0.1, -0.04], [0.085, 0.06], [0.11, 0.2], [0.145, 0.32], [0.12, 0.4], [0.06, 0.44], [0.045, 0.47]], S)), w = wall(bod);
  f.put(f.turn(bod, { sz }), b.torso, enamel);
  f.put(f.hoop(0.088 * S, 0.06 * S, 0.06 * S, 0.016 * S, { sz }), b.torso, bronze);
  f.put(f.hoop(0.118 * S, 0.4 * S, 0.03 * S, 0.016 * S, { sz }), b.torso, iron);
  cut(f, b.torso, cols(S, 12, -0.062, 0.062, (k) => 0.23 - 0.055 * bow(k), (k) => 0.23 + 0.11 * bow(k) ** 1.8), w, 0.006 * S, 0.13 * S, 0.012 * S, { sz }, f.glass);
  f.put(f.sheet(flame(S, 0, 0.035, 0.2, 0.1), w, 0.011 * S, 0.13 * S, { sz }), b.torso, f.hot);

  // Bell skirt: enamel shade with a lit band
  const bell = soft(sc([[0.335, -0.58], [0.325, -0.5], [0.285, -0.36], [0.235, -0.22], [0.17, -0.08], [0.1, 0.06]], S)), kw = wall(bell);
  const part = (a: number, c: number): P2[] => around(9, a * S, c * S).map((y) => [kw(y), y] as const);
  f.put(f.turn(part(-0.22, 0.06), { seg: 24 }), b.hip, enamel);
  f.put(f.turn(part(-0.55, -0.22), { seg: 24 }), b.hip, f.glass);
  f.put(f.turn(sc([[0.1, -0.02], [0.23, -0.3], [0.32, -0.57]], S), { seg: 24 }), b.hip, iron);
  cage(f, b.hip, kw, -0.56 * S, -0.2 * S, around(12, 0, TAU * (11 / 12)), 0.011 * S, iron, 0.003 * S);
  f.put(f.hoop(0.233 * S, -0.22 * S, 0.03 * S, 0.014 * S, { seg: 24 }), b.hip, iron);
  f.put(f.hoop(0.33 * S, -0.555 * S, 0.05 * S, 0.018 * S, { seg: 24 }), b.hip, bronze);

  // Head: oil-lamp chimney
  f.headScale = 1.18;
  const glob = soft(sc([[0.1, 0.04], [0.155, 0.1], [0.168, 0.17], [0.14, 0.26], [0.09, 0.34], [0.07, 0.42], [0.08, 0.47]], S)), hw = wall(glob), HR = 0.165 * S;
  f.put(f.turn(sc([[0, -0.05], [0.055, -0.05], [0.07, -0.02], [0.13, 0.0], [0.14, 0.03], [0.12, 0.05], [0.09, 0.06]], S)), b.neck, bronze);
  f.put(f.turn(glob, { seg: 24 }), b.neck, f.glass);
  f.put(f.hoop(0.08 * S, 0.465 * S, 0.03 * S, 0.012 * S, { seg: 18 }), b.neck, iron);
  f.put(f.hoop(0.088 * S, 0.34 * S, 0.022 * S, 0.01 * S, { seg: 18 }), b.neck, iron);
  f.put(f.turn(sc([[0.07, 0.46], [0, 0.46]], S), { seg: 12 }), b.neck, f.hot);
  cage(f, b.neck, hw, 0.05 * S, 0.34 * S, around(5, 1.5, TAU - 1.5), 0.01 * S, iron, 0.006 * S);
  const plate = cols(S, 14, -0.165, 0.165, (k) => 0.05 + 0.07 * (2 * k - 1) ** 2, (k) => 0.275 - 0.05 * (2 * k - 1) ** 4 - 0.02 * Math.max(0, 1 - Math.abs(2 * k - 1) * 4));
  f.put(f.sheet(plate, hw, 0.012 * S, HR), b.neck, iron);
  f.put(f.bead(plate, hw, 0.01 * S, HR, 0.008 * S), b.neck, brass);
  const off = 0.02 * S;
  const lid = cols(S, 12, 0.03, 0.12, (k) => 0.192 - 0.045 * bow(k), (k) => 0.21 - 0.037 * bow(k));
  for (const e of [lid, mirror(lid)]) cut(f, b.neck, e, hw, off, HR, 0);
  cut(f, b.neck, cols(S, 10, -0.04, 0.04, (k) => 0.102 - 0.016 * bow(k), (k) => 0.114 - 0.008 * bow(k)), hw, off, HR, 0);
  for (const x of [-0.098, 0.098]) cut(f, b.neck, cols(S, 6, x - 0.022, x + 0.022, (k) => 0.127 - 0.017 * bow(k), (k) => 0.127 + 0.017 * bow(k)), hw, off, HR, 0, {}, f.glass);

  // The shade, hung from a gooseneck
  const goose = around(16, 0, 1).map((k) => {
    if (k < 0.5) return new Vector3(0, lerp(0.2, 1.1, k / 0.5), -0.13 - 0.16 * Math.sin(k * Math.PI));
    const a = (k - 0.5) * TAU;
    return new Vector3(0, 1.1 + 0.14 * Math.sin(a), -0.145 - 0.145 * Math.cos(a));
  }).map((p) => p.scale(S));
  f.put(f.rod(goose, 0.024 * S, 8), b.torso, iron);
  f.put(f.ball(0.05 * S), b.torso, bronze, 0, 0.21 * S, -0.13 * S);
  f.put(f.ball(0.035 * S), b.torso, bronze, 0, 1.1 * S, -0.29 * S);
  const dome = soft(sc([[0.5, 0.86], [0.455, 0.94], [0.36, 1.01], [0.22, 1.06], [0.09, 1.085]], S)), dw = wall(dome);
  f.put(f.turn(dome, { seg: 30 }), b.torso, f.glass);
  f.put(f.turn(sc([[0.08, 1.06], [0.22, 1.04], [0.35, 0.99], [0.445, 0.92], [0.495, 0.85]], S), { seg: 30 }), b.torso, f.lining);
  f.put(f.turn(sc([[0.12, 1.07], [0.1, 1.1], [0.05, 1.12], [0.04, 1.16], [0, 1.16]], S), { seg: 18 }), b.torso, bronze);
  f.put(f.hoop(0.5 * S, 0.86 * S, 0.045 * S, 0.016 * S, { seg: 30 }), b.torso, iron);
  f.put(f.hoop(0.37 * S, 1.005 * S, 0.025 * S, 0.012 * S, { seg: 30 }), b.torso, iron);
  cage(f, b.torso, dw, 0.865 * S, 1.08 * S, around(10, 0, TAU * 0.9), 0.015 * S, iron, 0.004 * S);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; f.put(f.ball(0.026 * S, 1, 1.9, 1, 4), b.torso, i % 2 ? brass : f.hot, Math.sin(a) * 0.5 * S, 0.8 * S, Math.cos(a) * 0.5 * S); }

  for (const [sh, el, hand, side] of [[b.leftShoulder, b.leftElbow, b.leftHand, -1], [b.rightShoulder, b.rightElbow, b.rightHand, 1]] as const) {
    limb(f, sh, m.upperArm, 0.045 * S, 0.04 * S, enamel, bronze, 0.06 * S);
    f.put(f.turn(soft(sc([[0.09, -0.06], [0.105, -0.065], [0.1, -0.03], [0.07, 0.04], [0, 0.065]], S), 2), { seg: 16 }), sh, bronze, 0, 0.01 * S, 0, 0, 0, -side * 0.25);
    limb(f, el, m.foreArm, 0.04 * S, 0.034 * S, iron, bronze, 0.05 * S);
    f.put(f.turn(sc([[0.04, -0.04], [0.1, -0.13], [0.115, -0.13], [0.115, -0.115], [0.06, 0.03], [0.04, 0.05]], S), { seg: 16 }), el, enamel, 0, -m.foreArm * 0.45, 0);
    f.put(f.hoop(0.11 * S, -0.122 * S, 0.028 * S, 0.01 * S, { seg: 16 }), el, f.dye, 0, -m.foreArm * 0.45, 0);
    openHand(f, hand, 0.058 * S, bronze, side);
  }
  for (const [hp, kn] of [[b.leftHip, b.leftKnee], [b.rightHip, b.rightKnee]] as const) {
    limb(f, hp, m.thigh, 0.055 * S, 0.048 * S, iron, bronze);
    limb(f, kn, m.shin, 0.05 * S, 0.042 * S, iron, bronze);
    foot(f, kn, m.shin, 0.095 * S, iron, bronze, 1.4);
  }
  f.finish();
}

const style: ArtStyle = {
  name: "Lantern folk",
  units: {
    "medieval.knight": { build: knight },
    "medieval.squire": { build: squire },
    "dynasty.samurai": { build: samurai },
    "good.celestial_aegis": { build: aegis },
  },
};
export default style;
