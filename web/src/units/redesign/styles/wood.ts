import { Color3, Matrix, Mesh, Vector3, VertexData, type Material, type TransformNode } from "@babylonjs/core";
import type { ArtStyle, DesignContext } from "../kit";

// "Turned wood": a carved battle set. Everything is lathe work on pegs and balls, with enamel dipped over bare timber
// and faces laid on as thin inlays that follow the surface they sit on.

type Pt = [number, number];
interface Geo { p: number[]; i: number[]; c?: number[] }

const DEG = Math.PI / 180;

// ---- geometry ---------------------------------------------------------------------------------------------------

/** A turned outline: [height, radius] bottom to top. Interpolates radius squared, so a 0 at either end closes round. */
class Profile {
  private readonly ys: number[];
  private readonly q: number[];
  private readonly d: number[];
  constructor(pts: Pt[], k = 1, kr = k) {
    this.ys = pts.map((p) => p[0] * k);
    this.q = pts.map((p) => (p[1] * kr) ** 2);
    const n = this.ys.length;
    const slope = Array.from({ length: n - 1 }, (_, j) => (this.q[j + 1] - this.q[j]) / (this.ys[j + 1] - this.ys[j]));
    this.d = Array.from({ length: n }, (_, j) => {
      if (j === 0) return slope[0];
      if (j === n - 1) return slope[n - 2];
      const a = slope[j - 1], b = slope[j];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
  }
  get lo(): number { return this.ys[0]; }
  get hi(): number { return this.ys[this.ys.length - 1]; }
  r(y: number): number {
    const n = this.ys.length;
    if (y <= this.ys[0]) return Math.sqrt(this.q[0]);
    if (y >= this.ys[n - 1]) return Math.sqrt(this.q[n - 1]);
    let j = 0;
    while (y > this.ys[j + 1]) j++;
    const h = this.ys[j + 1] - this.ys[j], t = (y - this.ys[j]) / h, t2 = t * t, t3 = t2 * t;
    const v = (2 * t3 - 3 * t2 + 1) * this.q[j] + (t3 - 2 * t2 + t) * h * this.d[j] + (3 * t2 - 2 * t3) * this.q[j + 1] + (t3 - t2) * h * this.d[j + 1];
    return Math.sqrt(Math.max(0, v));
  }
  /** Heights to sample: a few per control interval, crowded where the outline closes on the axis */
  rows(n: number): number[] {
    const out = [this.ys[0]];
    for (let j = 0; j < this.ys.length - 1; j++) {
      const a = this.ys[j], b = this.ys[j + 1];
      for (let s = 1; s <= n; s++) {
        let t = s / n;
        if (j === 0 && this.q[0] === 0) t = 1 - Math.cos((t * Math.PI) / 2);
        else if (j === this.ys.length - 2 && this.q[j + 1] === 0) t = Math.sin((t * Math.PI) / 2);
        out.push(a + (b - a) * t);
      }
    }
    return out;
  }
}

function grid(rows: Vector3[][], wrap: boolean): Geo {
  const p: number[] = [], i: number[] = [];
  const w = rows[0].length;
  for (const row of rows) for (const v of row) p.push(v.x, v.y, v.z);
  for (let a = 0; a < rows.length - 1; a++) {
    for (let b = 0; b < (wrap ? w : w - 1); b++) {
      const c = (b + 1) % w, e = a * w, f = e + w;
      i.push(e + b, f + b, e + c, e + c, f + b, f + c);
    }
  }
  return { p, i };
}

/** Flips the triangles when the surface looks away from `ref` */
function facing(g: Geo, ref: (x: number, y: number, z: number) => [number, number, number]): Geo {
  const n: number[] = [];
  VertexData.ComputeNormals(g.p, g.i, n);
  let sum = 0;
  for (let q = 0; q < g.p.length; q += 3) {
    const r = ref(g.p[q], g.p[q + 1], g.p[q + 2]);
    sum += n[q] * r[0] + n[q + 1] * r[1] + n[q + 2] * r[2];
  }
  if (sum < 0) for (let q = 0; q < g.i.length; q += 3) { const t = g.i[q]; g.i[q] = g.i[q + 1]; g.i[q + 1] = t; }
  return g;
}

/** Long streaks down the grain with a little drift, so a turned part reads as timber without a texture */
function grained(g: Geo, amount: number): Geo {
  g.c = [];
  for (let q = 0; q < g.p.length; q += 3) {
    const a = Math.atan2(g.p[q], g.p[q + 2]), y = g.p[q + 1] * 14;
    const v = Math.sin(a * 5 + Math.sin(y) * 0.7) * 0.5 + Math.sin(a * 9 + y * 0.6 + 1.7) * 0.3 + Math.sin(y * 1.9 + a) * 0.2;
    const f = 1 - amount * (0.5 + 0.5 * v);
    g.c.push(f, f * (1 - amount * 0.12), f * (1 - amount * 0.25), 1);
  }
  return g;
}

const ring = (r: number, y: number, seg: number): Vector3[] =>
  Array.from({ length: seg }, (_, j) => { const a = (j / seg) * Math.PI * 2; return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r); });

/** Drops the rows a straight run already covers */
function thin(p: Pt[]): Pt[] {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0, idx = -1;
  for (let j = 1; j < p.length - 1; j++) {
    const d = Math.abs((b[0] - a[0]) * (p[j][1] - a[1]) - (b[1] - a[1]) * (p[j][0] - a[0])) / l;
    if (d > far) { far = d; idx = j; }
  }
  if (far < 0.0048) return [a, b];
  return [...thin(p.slice(0, idx + 1)), ...thin(p.slice(idx)).slice(1)];
}

function turn(f: Profile, seg = 18, n = 3): Geo {
  const rows = thin(f.rows(n).map((y): Pt => [y, f.r(y)])).map(([y, r]) => ring(r, y, seg));
  // the caps get their own ring of vertices so the rim stays crisp
  if (f.r(f.lo) > 0) rows.unshift(ring(0, f.lo, seg), ring(f.r(f.lo), f.lo, seg));
  if (f.r(f.hi) > 0) rows.push(ring(f.r(f.hi), f.hi, seg), ring(0, f.hi, seg));
  return facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
}

/** A skin of paint, leather or brass over a turned part, between two edges that may wander round it */
function coat(f: Profile, lo: (a: number) => number, hi: (a: number) => number, off: number, seg = 24, n = 8): Geo {
  const rows: Vector3[][] = [];
  for (let s = -1; s <= n + 1; s++) {
    const t = Math.min(1, Math.max(0, s / n)), o = s < 0 || s > n ? -off * 0.5 : off;
    rows.push(Array.from({ length: seg }, (_, j) => {
      const a = (j / seg) * Math.PI * 2, y = lo(a) + (hi(a) - lo(a)) * t, r = f.r(y) + o;
      return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    }));
  }
  return facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
}

function ballGeo(r: number, seg = 12): Geo {
  return turn(new Profile([[-r, 0], [0, r], [r, 0]]), seg, 4);
}

function tube(path: Vector3[], radius: (t: number) => number, seg = 8, steps = 0): Geo {
  const pts = steps ? spline(path.map((v) => [v.x, v.y, v.z]), steps).map((v) => new Vector3(v[0], v[1], v[2])) : path;
  const rows: Vector3[][] = [];
  let nrm = Math.abs(pts[1].subtract(pts[0]).normalize().y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
  pts.forEach((c, j) => {
    const t = pts[Math.min(j + 1, pts.length - 1)].subtract(pts[Math.max(j - 1, 0)]).normalize();
    nrm = nrm.subtract(t.scale(Vector3.Dot(nrm, t))).normalize();
    const bi = Vector3.Cross(t, nrm), r = radius(j / (pts.length - 1));
    const row = (q: number) => Array.from({ length: seg }, (_, s) => { const a = (s / seg) * Math.PI * 2; return c.add(nrm.scale(Math.cos(a) * q)).add(bi.scale(Math.sin(a) * q)); });
    if (j === 0) rows.push(row(0));
    rows.push(row(r));
    if (j === pts.length - 1) rows.push(row(0));
  });
  return facing(grid(rows, true), (x, y, z) => {
    let best = pts[0], d = Infinity;
    for (const c of pts) { const e = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (e < d) { d = e; best = c; } }
    return [x - best.x, y - best.y, z - best.z];
  });
}

const line = (a: Vector3, b: Vector3): Vector3[] => [a, b];

/** A slab cut to an outline (seen from the front, +Z), with rounded edges and an optional bow */
function plate(outline: Pt[], thick: number, edge: number, bow: (x: number, y: number) => number = () => 0): Geo {
  const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length, cy = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  const loop = (f0: number, inset: number, z: number): Vector3[] => outline.map(([x, y]) => {
    const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1, f = Math.max(0, f0 * (1 - inset / l));
    const px = cx + dx * f, py = cy + dy * f;
    return new Vector3(px, py, z + bow(px, py));
  });
  const h = thick / 2;
  const rows = [
    loop(0, 0, h), loop(0.9, edge, h), loop(1, edge, h), loop(1, 0, h - edge),
    loop(1, 0, -h + edge), loop(1, edge, -h), loop(0.9, edge, -h), loop(0, 0, -h),
  ];
  return facing(grid(rows, true), (x, y, z) => [0, 0, z - bow(x, y)]);
}

function spline(pts: number[][], steps: number): number[][] {
  const out: number[][] = [], n = pts.length - 1;
  for (let s = 0; s <= steps; s++) {
    const u = (s / steps) * n, j = Math.min(n - 1, Math.floor(u)), t = u - j;
    const a = pts[Math.max(0, j - 1)], b = pts[j], c = pts[j + 1], d = pts[Math.min(n, j + 2)];
    out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
  }
  return out;
}

const onSurface = (f: Profile, x: number, y: number, off: number, rx: number): Vector3 => {
  const a = x / rx, r = f.r(y) + off;
  return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
};

/** An inlaid brush stroke on a turned surface; x runs round the part (0 = front), y up it */
function stroke(f: Profile, pts: Pt[], width: (t: number) => number, off: number, rx: number, steps = 14): Geo {
  const mid = spline(pts, steps);
  const rows = mid.map((c, j) => {
    const a = mid[Math.max(0, j - 1)], b = mid[Math.min(steps, j + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = width(j / steps) / 2;
    return [-1, -0.33, 0.33, 1].map((s) => onSurface(f, c[0] - (dy / l) * w * s, c[1] + (dx / l) * w * s, off, rx));
  });
  return facing(grid(rows, false), (x, _y, z) => [x, 0, z]);
}

function blob(f: Profile, x: number, y: number, w: number, h: number, off: number, rx: number, jag = 0, seed = 1): Geo {
  const seg = 16;
  const rows = [0, 0.5, 1].map((s) => Array.from({ length: seg }, (_, j) => {
    const a = (j / seg) * Math.PI * 2, e = s * (1 + jag * Math.sin(a * 3 + seed) + jag * 0.6 * Math.sin(a * 7 + seed * 2.3));
    return onSurface(f, x + Math.cos(a) * w * e, y + Math.sin(a) * h * e, off, rx);
  }));
  return facing(grid(rows, true), (px, _y, z) => [px, 0, z]);
}

const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): Matrix =>
  Matrix.Scaling(sx, sy, sz).multiply(Matrix.RotationZ(rz)).multiply(Matrix.RotationX(rx)).multiply(Matrix.RotationY(ry)).multiply(Matrix.Translation(x, y, z));
/** Lays something built up +Y along the hand's +Z, rolled about its own length */
const held = (y: number, z: number, roll = 0): Matrix => Matrix.RotationY(roll).multiply(Matrix.RotationX(Math.PI / 2)).multiply(Matrix.Translation(0, y, z));

// ---- workshop ---------------------------------------------------------------------------------------------------

interface Stain { mat: Material; grain: number }
interface Bucket { joint: TransformNode; mat: Material; p: number[]; n: number[]; i: number[]; c: number[] }

/** Collects parts by joint and material and hands each group over as one mesh */
class Workshop {
  readonly u: number;
  readonly maple: Stain;
  readonly oak: Stain;
  readonly walnut: Stain;
  readonly ivory: Stain;
  readonly ink: Stain;
  readonly brass: Stain;
  readonly leather: Stain;
  readonly pewter: Stain;
  readonly rouge: Stain;
  readonly team: Stain;
  private readonly buckets = new Map<string, Bucket>();

  constructor(readonly ctx: DesignContext) {
    this.u = ctx.m.s;
    const c = (r: number, g: number, b: number) => new Color3(r, g, b);
    this.maple = { mat: ctx.mat("wood", c(1, 0.58, 0.2), { roughness: 0.42, emissive: c(0.09, 0.048, 0.012) }), grain: 0.4 };
    this.oak = { mat: ctx.mat("wood", c(0.55, 0.2, 0.04), { roughness: 0.42, emissive: c(0.03, 0.01, 0) }), grain: 0.55 };
    this.walnut = { mat: ctx.mat("wood", c(0.15, 0.045, 0.014), { roughness: 0.38 }), grain: 0.35 };
    this.ivory = { mat: ctx.mat("wood", c(0.98, 0.76, 0.42), { roughness: 0.28, emissive: c(0.05, 0.035, 0.015) }), grain: 0 };
    this.ink = { mat: ctx.mat("wood", c(0.018, 0.016, 0.018), { roughness: 0.25 }), grain: 0 };
    this.brass = { mat: ctx.mat("metal", c(0.9, 0.52, 0.08), { metallic: 0.4, roughness: 0.28, emissive: c(0.06, 0.03, 0) }), grain: 0 };
    this.leather = { mat: ctx.mat("cloth", c(0.2, 0.075, 0.025), { roughness: 0.8 }), grain: 0 };
    this.pewter = { mat: ctx.mat("metal", c(0.9, 0.78, 0.55), { metallic: 0.1, roughness: 0.25, emissive: c(0.05, 0.04, 0.025) }), grain: 0 };
    this.rouge = { mat: ctx.mat("wood", c(1, 0.24, 0.1), { roughness: 0.4, emissive: c(0.05, 0.01, 0) }), grain: 0 };
    // enamel: the team hue pushed deep, because the lights wash it out
    const t = ctx.teamColor, top = Math.max(t.r, t.g, t.b, 0.01);
    const deep = (v: number) => 0.62 * Math.pow(v / top, 2.6);
    const enamel = c(deep(t.r), deep(t.g), deep(t.b));
    this.team = { mat: ctx.mat("wood", enamel, { roughness: 0.14, emissive: enamel.scale(0.22) }), grain: 0 };
  }

  put(joint: TransformNode, s: Stain, g: Geo, m?: Matrix): void {
    if (s.grain) grained(g, s.grain);
    const key = `${joint.uniqueId}:${s.mat.uniqueId}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, (b = { joint, mat: s.mat, p: [], n: [], i: [], c: [] }));
    const base = b.p.length / 3, p: number[] = [], n: number[] = [];
    const v = new Vector3();
    for (let q = 0; q < g.p.length; q += 3) {
      if (m) { Vector3.TransformCoordinatesFromFloatsToRef(g.p[q], g.p[q + 1], g.p[q + 2], m, v); p.push(v.x, v.y, v.z); }
      else p.push(g.p[q], g.p[q + 1], g.p[q + 2]);
    }
    const tri: number[] = [];
    for (let q = 0; q < g.i.length; q += 3) {
      const [x, y, z] = [g.i[q] * 3, g.i[q + 1] * 3, g.i[q + 2] * 3];
      const same = (s: number, t: number) => Math.abs(p[s] - p[t]) + Math.abs(p[s + 1] - p[t + 1]) + Math.abs(p[s + 2] - p[t + 2]) < 1e-6;
      if (!same(x, y) && !same(y, z) && !same(x, z)) tri.push(g.i[q], g.i[q + 1], g.i[q + 2]);
    }
    VertexData.ComputeNormals(p, tri, n);
    for (const q of p) b.p.push(q);
    for (const q of n) b.n.push(q);
    for (const q of tri) b.i.push(q + base);
    for (let q = 0; q < p.length / 3; q++) if (g.c) b.c.push(g.c[q * 4], g.c[q * 4 + 1], g.c[q * 4 + 2], 1); else b.c.push(1, 1, 1, 1);
  }

  ball(joint: TransformNode, s: Stain, r: number, x = 0, y = 0, z = 0, seg = 12): void {
    this.put(joint, s, ballGeo(r, seg), at(x, y, z));
  }

  /** A joint ball with its brass pin running side to side */
  peg(joint: TransformNode, s: Stain, r: number): void {
    this.ball(joint, s, r, 0, 0, 0, 12);
    const cap = new Profile([[-r * 1.12, 0], [-r * 0.98, r * 0.3], [r * 0.98, r * 0.3], [r * 1.12, 0]]);
    this.put(joint, this.brass, turn(cap, 8, 1), at(0, 0, 0, 0, 0, Math.PI / 2));
  }

  /** A turned limb hanging from a joint: ball, neck, swell, bead, taper */
  limb(joint: TransformNode, len: number, r0: number, r1: number, s: Stain, ball: Stain, ballR = r0): Profile {
    this.peg(joint, ball, ballR);
    const f = new Profile([
      [-len + r1 * 0.45, r1 * 0.62], [-len + r1 * 0.8, r1 * 0.95], [-len + r1 * 1.25, r1 * 0.98], [-len + r1 * 1.45, r1 * 0.74],
      [-len * 0.45, (r0 + r1) * 0.5], [-len * 0.28, r0 * 0.98], [-ballR * 0.72, r0 * 0.72], [-ballR * 0.5, r0 * 0.6],
    ]);
    this.put(joint, s, turn(f, 12, 2));
    this.put(joint, this.walnut, coat(f, k(-len * 0.35), k(-len * 0.31), 0.005 * this.u, 12, 1));
    return f;
  }

  fist(hand: TransformNode, r: number, side: number, s: Stain): void {
    this.put(hand, s, turn(new Profile([[-1.0, 0], [-0.55, 0.86], [0, 1], [0.6, 0.84], [0.95, 0.5], [1.15, 0.52], [1.3, 0.62], [1.5, 0.6]], r), 10, 2));
    this.ball(hand, s, r * 0.42, -side * r * 0.62, r * 0.1, r * 0.72, 8);
  }

  clog(knee: TransformNode, w: number, len: number, h: number, s: Stain, sole: Stain): void {
    const y = -this.ctx.m.shin;
    this.put(knee, s, turn(new Profile([[0.12, 1], [0.35, 0.98], [0.75, 0.7], [1, 0]]), 12, 2), at(0, y, len * 0.22, 0, 0, 0, w, h, len));
    this.put(knee, sole, turn(new Profile([[0, 0.98], [0.06, 1.06], [0.2, 1.06], [0.24, 1]]), 14, 1), at(0, y, len * 0.22, 0, 0, 0, w, h, len));
  }

  finish(): void {
    let tris = 0;
    for (const b of this.buckets.values()) {
      const mesh = new Mesh("wood", this.ctx.scene);
      const d = new VertexData();
      d.positions = b.p; d.normals = b.n; d.indices = b.i; d.colors = b.c;
      d.applyToMesh(mesh);
      this.ctx.add(mesh, b.joint, b.mat);
      tris += b.i.length / 3;
    }
  }
}

const k = (v: number) => () => v;
/** Fat in the middle, thin at both ends */
const leaf = (w: number) => (t: number) => w * (0.12 + 0.88 * Math.sin(t * Math.PI));
/** Fat at the start, thin at the end */
const tail = (w: number) => (t: number) => w * (1 - t * 0.9) * (0.5 + 0.5 * Math.min(1, t * 8));

const roundRect = (w: number, h: number, r: number, seg = 5): Pt[] => {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]] as const) {
    for (let j = 0; j <= seg; j++) { const a = (a0 + (j / seg) * 90) * DEG; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  }
  return out;
};
/** A door with a shallow arched head */
const archDoor = (w: number, h: number, rise: number): Pt[] => {
  const out: Pt[] = [[w / 2, 0], [w / 2, -h / 4], [w / 2, -h / 2], [w / 4, -h / 2], [0, -h / 2], [-w / 4, -h / 2], [-w / 2, -h / 2], [-w / 2, -h / 4], [-w / 2, 0]];
  for (let j = 0; j <= 12; j++) { const t = -1 + j / 6; out.push([(t * w) / 2, h / 2 - rise * t * t]); }
  return out;
};

function sides(ctx: DesignContext) {
  const b = ctx.body;
  return [
    { sh: b.leftShoulder, el: b.leftElbow, ha: b.leftHand, hp: b.leftHip, kn: b.leftKnee, sx: Math.sign(b.leftShoulder.position.x) || -1 },
    { sh: b.rightShoulder, el: b.rightElbow, ha: b.rightHand, hp: b.rightHip, kn: b.rightKnee, sx: Math.sign(b.rightShoulder.position.x) || 1 },
  ];
}

// ---- the heavy: dressed in the furniture ------------------------------------------------------------------------

function heavy(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;

  // a cask for a body, brass-hooped, the middle staves enamelled
  const top = m.shoulderY * 0.98;
  const cask = new Profile([[-0.17 * u, 0.2 * u], [-0.14 * u, 0.235 * u], [0, 0.285 * u], [top * 0.45, 0.31 * u], [top * 0.85, 0.265 * u], [top + 0.03 * u, 0.235 * u], [top + 0.06 * u, 0.2 * u]]);
  w.put(b.torso, w.oak, turn(cask, 26, 3));
  w.put(b.torso, w.team, coat(cask, (a) => 0.03 * u + Math.sin(a * 2) * 0.006 * u, (a) => top * 0.74 + Math.sin(a * 3 + 1) * 0.006 * u, 0.012 * u, 24, 5));
  for (const y of [-0.085 * u, 0.02 * u, top * 0.76, top * 0.97]) w.put(b.torso, w.brass, coat(cask, k(y - 0.02 * u), k(y + 0.02 * u), 0.022 * u, 22, 1));
  // paint knocked off the belly
  w.put(b.torso, w.maple, blob(cask, 0.15 * u, 0.1 * u, 0.05 * u, 0.028 * u, 0.018 * u, 0.31 * u, 0.22, 2));
  w.put(b.torso, w.maple, blob(cask, -0.2 * u, 0.26 * u, 0.026 * u, 0.04 * u, 0.018 * u, 0.31 * u, 0.25, 5));
  w.put(b.torso, w.maple, blob(cask, -0.82 * u, 0.2 * u, 0.06 * u, 0.04 * u, 0.018 * u, 0.31 * u, 0.2, 3));
  // the bung
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.04], [0.03, 0.045], [0.05, 0.03], [0.055, 0]], u), 12, 2), at(0, 0.2 * u, cask.r(0.2 * u) + 0.005 * u, Math.PI / 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.16, 0], [-0.1, 0.14], [0, 0.19], [0.06, 0.18]], u), 18, 2));
  // shoulder yoke: a stair rail through the cask
  const yoke = new Profile([[-m.shoulderX, 0.055 * u], [-m.shoulderX * 0.8, 0.07 * u], [-m.shoulderX * 0.55, 0.05 * u], [0, 0.06 * u], [m.shoulderX * 0.55, 0.05 * u], [m.shoulderX * 0.8, 0.07 * u], [m.shoulderX, 0.055 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 14, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));
  // collar bowl the head sits down into
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.12], [0.03, 0.19], [0.06, 0.2], [0.08, 0.175]], u), 22, 2), at(0, m.torso - 0.06 * u, 0));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.082 * u, 0.066 * u, w.maple, w.walnut, 0.09 * u);
    // a stair-knob cap on each shoulder
    const cap = new Profile([[-0.02, 0.135], [0.0, 0.145], [0.06, 0.125], [0.1, 0.07], [0.115, 0.03], [0.13, 0.034], [0.15, 0.03], [0.162, 0]], u);
    w.put(s.sh, w.walnut, turn(cap, 18, 2), at(s.sx * 0.015 * u, 0.0, 0, 0, 0, -s.sx * 0.35));
    const fa = w.limb(s.el, m.foreArm, 0.07 * u, 0.062 * u, w.maple, w.walnut, 0.07 * u);
    w.put(s.el, w.leather, coat(fa, k(-m.foreArm * 0.72), k(-m.foreArm * 0.35), 0.012 * u, 14, 3));
    w.fist(s.ha, 0.082 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.105 * u, 0.082 * u, w.oak, w.walnut, 0.11 * u);
    w.limb(s.kn, m.shin - 0.05 * u, 0.085 * u, 0.072 * u, w.maple, w.walnut, 0.088 * u);
    w.clog(s.kn, 0.1 * u, 0.15 * u, 0.1 * u, w.leather, w.walnut);
  }

  const hu = u * 1.1;
  // head: a stubby egg under a pot-lid hat, all eyebrow and moustache
  const head = new Profile([[-0.06, 0], [-0.02, 0.12], [0.06, 0.168], [0.15, 0.17], [0.24, 0.14], [0.3, 0.1]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.17 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.016, 0.168], [x * 0.06, 0.196], [x * 0.11, 0.178]]), leaf(0.042 * hu), e, rx));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.03, 0.136], [x * 0.056, 0.142], [x * 0.084, 0.132]]), leaf(0.02 * hu), e, rx, 8));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.004, 0.066], [x * 0.06, 0.072], [x * 0.12, 0.04], [x * 0.17, 0.075], [x * 0.165, 0.115]]), tail(0.075 * hu), e * 1.3, rx, 18));
    w.put(b.neck, w.rouge, blob(head, x * 0.115 * hu, 0.105 * hu, 0.03 * hu, 0.022 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, blob(head, 0, 0.108 * hu, 0.03 * hu, 0.026 * hu, e * 1.6, rx));
  const hat = new Profile([[0.0, 0.21], [0.012, 0.245], [0.03, 0.24], [0.045, 0.19], [0.06, 0.172], [0.13, 0.15], [0.175, 0.09], [0.19, 0.035], [0.2, 0.026], [0.215, 0.05], [0.25, 0.062], [0.285, 0.045], [0.3, 0]], hu);
  const hatM = at(0, 0.205 * hu, -0.03 * hu, -0.16);
  w.put(b.neck, w.walnut, turn(hat, 26, 2), hatM);
  w.put(b.neck, w.team, coat(hat, k(0.065 * hu), k(0.125 * hu), 0.01 * hu, 26, 3), hatM);
  w.put(b.neck, w.brass, coat(hat, k(0.222 * hu), k(0.292 * hu), 0.004 * hu, 14, 5), hatM);

  // right hand: the cooper's mallet
  const haft = new Profile([[-0.2, 0], [-0.185, 0.04], [-0.15, 0.045], [-0.12, 0.03], [0.1, 0.032], [0.2, 0.04], [0.45, 0.03], [0.6, 0.036], [0.86, 0.036], [0.885, 0.02]], u);
  w.put(b.rightHand, w.maple, turn(haft, 12, 2), held(0, 0));
  w.put(b.rightHand, w.leather, coat(haft, k(-0.1 * u), k(0.12 * u), 0.008 * u, 10, 3), held(0, 0));
  const drum = new Profile([[-0.25, 0.115], [-0.235, 0.13], [-0.14, 0.142], [0, 0.15], [0.14, 0.142], [0.235, 0.13], [0.25, 0.115]], u);
  const drumM = at(0, 0.7 * u, 0, Math.PI / 2).multiply(held(0, 0));
  w.put(b.rightHand, w.oak, turn(drum, 18, 2), drumM);
  for (const y of [-0.17, 0.17]) w.put(b.rightHand, w.brass, coat(drum, k((y - 0.022) * u), k((y + 0.022) * u), 0.012 * u, 18, 1), drumM);
  w.put(b.rightHand, w.team, coat(drum, k(-0.1 * u), k(0.1 * u), 0.008 * u, 18, 3), drumM);

  // left arm: a cupboard door
  const M = (x: number, y: number, z: number) => at(x * u, y * u, z * u).multiply(Matrix.RotationX(Math.PI / 2 + 0.2)).multiply(Matrix.Translation(0, -m.foreArm - 0.09 * u, 0));
  const door = b.leftElbow;
  w.put(door, w.oak, plate(archDoor(0.56 * u, 0.8 * u, 0.12 * u), 0.06 * u, 0.02 * u), M(0, 0, 0.02));
  w.put(door, w.team, plate(archDoor(0.43 * u, 0.64 * u, 0.09 * u), 0.05 * u, 0.03 * u), M(0, 0, 0.045));
  w.put(door, w.brass, plate(roundRect(0.07 * u, 0.15 * u, 0.03 * u, 2), 0.02 * u, 0.006 * u), M(0.12, -0.01, 0.075));
  w.put(door, w.brass, turn(new Profile([[0, 0.022], [0.03, 0.02], [0.05, 0.05], [0.075, 0.05], [0.095, 0]], u), 14, 2), at(0, 0, 0, Math.PI / 2).multiply(M(0.12, 0.02, 0.08)));
  for (const y of [-0.22, 0.2]) {
    w.put(door, w.brass, plate(roundRect(0.16 * u, 0.06 * u, 0.02 * u, 2), 0.02 * u, 0.006 * u), M(-0.215, y, 0.06));
    w.put(door, w.brass, tube(line(new Vector3(0, -0.06 * u, 0), new Vector3(0, 0.06 * u, 0)), k(0.022 * u), 10), M(-0.285, y, 0.03));
  }
  w.finish();
}

// ---- the junior: egg-cup helmet, borrowed sword ------------------------------------------------------------------

function junior(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const top = m.shoulderY;

  // a skittle, dipped: team enamel above, bare wood below a wandering line
  const pin = new Profile([[-0.13, 0.09], [-0.1, 0.14], [0, 0.172], [0.09, 0.168], [0.22, 0.125], [0.3, 0.125], [0.35, 0.11], [0.385, 0.07], [0.4, 0.066], [0.43, 0.064]], u);
  w.put(b.torso, w.maple, turn(pin, 24, 3));
  w.put(b.torso, w.team, coat(pin, (a) => (-0.015 + 0.022 * Math.sin(a * 3 + 0.4) + 0.012 * Math.sin(a * 7)) * u, k(0.372 * u), 0.013 * u, 24, 11));
  w.put(b.torso, w.leather, coat(pin, (a) => (0.055 + 0.012 * Math.sin(a)) * u, (a) => (0.095 + 0.012 * Math.sin(a)) * u, 0.018 * u, 24, 2));
  w.put(b.torso, w.brass, plate(roundRect(0.075 * u, 0.065 * u, 0.018 * u, 2), 0.02 * u, 0.006 * u), at(0.0, 0.075 * u, pin.r(0.075 * u) + 0.018 * u));
  w.put(b.torso, w.maple, blob(pin, 0.06 * u, 0.2 * u, 0.026 * u, 0.018 * u, 0.015 * u, 0.15 * u, 0.22, 2));
  w.put(b.hip, w.walnut, turn(new Profile([[-0.11, 0], [-0.06, 0.1], [0.02, 0.12], [0.05, 0.1]], u), 16, 2));
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [-m.shoulderX * 0.7, 0.05 * u], [0, 0.05 * u], [m.shoulderX * 0.7, 0.05 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, top, 0, 0, 0, Math.PI / 2));
  // a thread reel for a pack
  const reel = new Profile([[-0.15, 0.085], [-0.14, 0.095], [-0.12, 0.09], [-0.105, 0.05], [0.105, 0.05], [0.12, 0.09], [0.14, 0.095], [0.15, 0.085]], u);
  const reelM = at(0, 0.23 * u, -0.215 * u, 0, 0, Math.PI / 2);
  w.put(b.torso, w.oak, turn(reel, 16, 1), reelM);
  w.put(b.torso, w.team, turn(new Profile(Array.from({ length: 13 }, (_, j): Pt => [-0.102 + j * 0.017, 0.074 + (j % 2) * 0.008]), u), 16, 1), reelM);
  for (const x of [-0.085, 0.085]) w.put(b.torso, w.leather, tube([new Vector3(x * u, 0.23 * u, -0.17 * u), new Vector3(x * 1.2 * u, 0.36 * u, -0.09 * u), new Vector3(x * 1.15 * u, 0.375 * u, 0.01 * u), new Vector3(x * 1.1 * u, 0.28 * u, 0.115 * u), new Vector3(x * 1.3 * u, 0.1 * u, 0.15 * u)], k(0.016 * u), 6, 12));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.052 * u, 0.044 * u, w.maple, w.walnut, 0.064 * u);
    w.limb(s.el, m.foreArm, 0.048 * u, 0.042 * u, w.maple, w.walnut, 0.05 * u);
    w.fist(s.ha, 0.062 * u, s.sx, w.maple);
    w.limb(s.hp, m.thigh, 0.066 * u, 0.052 * u, w.oak, w.walnut, 0.072 * u);
    w.limb(s.kn, m.shin - 0.04 * u, 0.056 * u, 0.048 * u, w.maple, w.walnut, 0.058 * u);
    w.clog(s.kn, 0.07 * u, 0.115 * u, 0.085 * u, w.leather, w.walnut);
  }

  const hu = u * 1.2;
  // head: a big round bead, freckled, with the tongue out
  const head = new Profile([[-0.03, 0.05], [0.0, 0.1], [0.07, 0.168], [0.15, 0.185], [0.24, 0.16], [0.34, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.185 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.066, 0.17], [x * 0.07, 0.14], [x * 0.066, 0.112]]), leaf(0.032 * hu), e, rx, 8));
    for (const [fx, fy] of [[0.085, 0.075], [0.11, 0.1], [0.132, 0.08]]) w.put(b.neck, w.walnut, blob(head, x * fx * hu, (fy + 0.01) * hu, 0.008 * hu, 0.008 * hu, e * 1.2, rx));
  }
  w.put(b.neck, w.walnut, stroke(head, F([[0.035, 0.2], [0.07, 0.208], [0.112, 0.19]]), leaf(0.022 * hu), e, rx, 8));
  w.put(b.neck, w.ink, stroke(head, F([[-0.06, 0.062], [-0.01, 0.046], [0.055, 0.07]]), leaf(0.02 * hu), e, rx, 10));
  w.put(b.neck, w.rouge, blob(head, 0.022 * hu, 0.036 * hu, 0.018 * hu, 0.022 * hu, e * 1.5, rx));
  // an egg cup, upside down and a size too large
  const cup = new Profile([[0, 0.2], [0.015, 0.212], [0.05, 0.208], [0.11, 0.18], [0.16, 0.11], [0.18, 0.05], [0.21, 0.038], [0.24, 0.05], [0.262, 0.1], [0.275, 0.125], [0.29, 0.122]], hu);
  const cupM = at(-0.012 * hu, 0.205 * hu, -0.012 * hu, -0.16, 0, 0.2);
  w.put(b.neck, w.oak, turn(cup, 24, 2), cupM);
  w.put(b.neck, w.team, coat(cup, k(0.055 * hu), k(0.115 * hu), 0.009 * hu, 24, 4), cupM);
  w.put(b.neck, w.ivory, turn(new Profile([[0.278, 0.128], [0.29, 0.134], [0.302, 0.128]], hu), 20, 2), cupM);

  // right hand: a nursery sword, far too long, silvered with the tip rubbed bare
  const bladePts: Pt[] = [[0.065, 0.1], [0.07, 0.3], [0.072, 0.5], [0.066, 0.66], [0.045, 0.76], [0.0, 0.83], [-0.045, 0.76], [-0.066, 0.66], [-0.072, 0.5], [-0.07, 0.3], [-0.065, 0.1]];
  const P = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * u, y * u]);
  const roll = 25 * DEG;
  w.put(b.rightHand, w.pewter, plate(P(bladePts), 0.045 * u, 0.018 * u), held(0, 0, roll));
  w.put(b.rightHand, w.maple, plate(P([[0.062, 0.69], [0.047, 0.765], [0.0, 0.838], [-0.047, 0.765], [-0.06, 0.71], [-0.02, 0.69], [0.02, 0.715]]), 0.056 * u, 0.016 * u), held(0, 0, roll));
  const guard = new Profile([[-0.16, 0], [-0.135, 0.04], [-0.105, 0.028], [0, 0.034], [0.105, 0.028], [0.135, 0.04], [0.16, 0]], u);
  w.put(b.rightHand, w.oak, turn(guard, 12, 3), at(0, 0.1 * u, 0, 0, 0, Math.PI / 2).multiply(held(0, 0, roll)));
  w.put(b.rightHand, w.walnut, turn(new Profile([[-0.15, 0], [-0.125, 0.04], [-0.1, 0.025], [0.1, 0.026]], u), 12, 3), held(0, 0));
  w.finish();
}

// ---- the duelist: a stack of rings under a spinning top ------------------------------------------------------------

function duelist(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const lr = sides(ctx);
  // ring-stack torso
  const core = new Profile([[-0.06, 0.1], [0.05, 0.11], [0.3, 0.12], [0.4, 0.1], [0.46, 0.06]], u);
  w.put(b.torso, w.walnut, turn(core, 16, 2));
  const stack: Stain[] = [w.ink, w.team, w.team, w.ivory, w.team, w.ink];
  let y = -0.02;
  stack.forEach((s, j) => {
    const r = [0.16, 0.168, 0.188, 0.205, 0.208, 0.158][j], h = [0.075, 0.075, 0.075, 0.05, 0.08, 0.06][j];
    w.put(b.torso, s, turn(new Profile([[0, r * 0.72], [h * 0.15, r * 0.93], [h * 0.5, r], [h * 0.85, r * 0.93], [h, r * 0.72]], u), 22, 2), at(0, y * u, 0));
    y += h;
  });
  const yoke = new Profile([[-m.shoulderX, 0.045 * u], [-m.shoulderX * 0.6, 0.05 * u], [m.shoulderX * 0.6, 0.05 * u], [m.shoulderX, 0.045 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));
  w.put(b.torso, w.walnut, turn(new Profile([[0, 0.075], [0.08, 0.06], [0.14, 0.055]], u), 14, 2), at(0, m.torso - 0.09 * u, 0));
  w.put(b.hip, w.ink, turn(new Profile([[-0.1, 0], [-0.07, 0.1], [0, 0.145], [0.04, 0.14]], u), 18, 2));
  // sash
  w.put(b.hip, w.leather, coat(new Profile([[-0.02, 0.15], [0.05, 0.15]], u), k(-0.02 * u), k(0.04 * u), 0.012 * u, 20, 2));
  // the pull cord of the spinning top
  w.put(b.hip, w.ivory, tube([[-0.02, 0.02, -0.16], [-0.04, -0.08, -0.22], [0.03, -0.18, -0.2], [-0.03, -0.28, -0.23], [0, -0.34, -0.22]].map(([x, yy, z]) => new Vector3(x * u, yy * u, z * u)), k(0.013 * u), 6, 14));
  w.put(b.hip, w.brass, tube(Array.from({ length: 13 }, (_, j) => new Vector3(Math.sin((j * Math.PI) / 6) * 0.045 * u, (-0.385 + Math.cos((j * Math.PI) / 6) * 0.045) * u, -0.22 * u)), k(0.013 * u), 6));
  // scabbard on the off hip
  const sc = lr[0].sx;
  w.put(b.hip, w.ink, tube([new Vector3(sc * 0.17 * u, 0.05 * u, 0.16 * u), new Vector3(sc * 0.19 * u, 0, -0.1 * u), new Vector3(sc * 0.2 * u, -0.1 * u, -0.38 * u), new Vector3(sc * 0.2 * u, -0.18 * u, -0.58 * u)], (t) => (0.03 - t * 0.006) * u, 10, 12));

  for (const s of lr) {
    w.limb(s.sh, m.upperArm, 0.056 * u, 0.046 * u, w.maple, w.walnut, 0.062 * u);
    // hanging shoulder slats
    const slat = roundRect(0.17 * u, 0.06 * u, 0.02 * u, 2);
    [w.ink, w.team, w.team].forEach((st, j) => w.put(s.sh, st, plate(slat, 0.03 * u, 0.01 * u, (x) => (-x * x * 4.5) / u), at(s.sx * (0.062 + j * 0.016) * u, (0.045 - j * 0.066) * u, 0, 0, (s.sx * Math.PI) / 2)));
    const fa = w.limb(s.el, m.foreArm, 0.052 * u, 0.044 * u, w.maple, w.walnut, 0.052 * u);
    w.put(s.el, w.ink, coat(fa, k(-m.foreArm * 0.75), k(-m.foreArm * 0.28), 0.01 * u, 14, 3));
    w.fist(s.ha, 0.062 * u, s.sx, w.maple);
    // trouser leg as a turned bell
    w.peg(s.hp, w.walnut, 0.075 * u);
    const bell = new Profile([[-m.thigh - 0.07 * u, 0.1 * u], [-m.thigh - 0.055 * u, 0.135 * u], [-m.thigh - 0.02 * u, 0.135 * u], [-m.thigh * 0.5, 0.095 * u], [-0.03 * u, 0.078 * u], [0.02 * u, 0.05 * u]]);
    w.put(s.hp, w.maple, turn(bell, 16, 2));
    w.put(s.hp, w.ink, coat(bell, (a) => -m.thigh + (0.012 + 0.012 * Math.sin(a * 3) + 0.008 * Math.sin(a * 5 + 1)) * u, k(0), 0.008 * u, 24, 5));
    w.put(s.hp, w.walnut, coat(bell, k(-m.thigh - 0.06 * u), k(-m.thigh - 0.045 * u), 0.006 * u, 16, 1));
    w.limb(s.kn, m.shin - 0.07 * u, 0.056 * u, 0.044 * u, w.maple, w.walnut, 0.056 * u);
    // stilted sandals
    w.put(s.kn, w.oak, plate(roundRect(0.11 * u, 0.24 * u, 0.04 * u, 2), 0.03 * u, 0.01 * u), at(0, -m.shin + 0.075 * u, 0.04 * u, Math.PI / 2));
    for (const z of [-0.03, 0.1]) w.put(s.kn, w.oak, plate(roundRect(0.1 * u, 0.07 * u, 0.008 * u, 1), 0.03 * u, 0.006 * u), at(0, -m.shin + 0.035 * u, z * u));
    w.put(s.kn, w.ivory, turn(new Profile([[0, 0.8], [0.4, 0.85], [0.8, 0.6], [1, 0]]), 12, 2), at(0, -m.shin + 0.085 * u, 0.03 * u, 0, 0, 0, 0.055 * u, 0.06 * u, 0.1 * u));
  }

  const hu = u * 1.1;
  const head = new Profile([[-0.04, 0], [0, 0.07], [0.08, 0.128], [0.18, 0.15], [0.27, 0.135], [0.34, 0.08]], hu);
  w.put(b.neck, w.maple, turn(head, 22, 3));
  const rx = 0.145 * hu, e = 0.007 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, yy]) => [x * hu, yy * hu]);
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.018, 0.168], [x * 0.06, 0.19], [x * 0.108, 0.222]]), leaf(0.03 * hu), e, rx, 10));
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.028, 0.134], [x * 0.062, 0.14], [x * 0.1, 0.152]]), leaf(0.02 * hu), e, rx, 10));
  }
  w.put(b.neck, w.ink, stroke(head, F([[-0.028, 0.06], [0, 0.064], [0.028, 0.06]]), leaf(0.014 * hu), e, rx, 6));
  w.put(b.neck, w.ink, coat(head, (a) => (0.2 + 0.09 * Math.max(0, Math.cos(a)) - 0.1 * Math.max(0, -Math.cos(a))) * hu, k(0.335 * hu), e, 24, 5));
  // pony tail: a turned spindle
  w.put(b.neck, w.ink, turn(new Profile([[-0.42, 0], [-0.3, 0.036], [-0.14, 0.05], [-0.05, 0.03], [-0.03, 0.04], [0, 0.03], [0.03, 0]], hu), 12, 3), at(0, 0.18 * hu, -0.15 * hu, 0.22));
  // spinning top for a hat
  const top = new Profile([[0, 0.3], [0.006, 0.325], [0.024, 0.325], [0.06, 0.27], [0.1, 0.205], [0.14, 0.14], [0.18, 0.08], [0.2, 0.046], [0.225, 0.034], [0.27, 0.03], [0.285, 0.036], [0.3, 0]], hu);
  const topM = at(0, 0.265 * hu, -0.05 * hu, -0.3);
  w.put(b.neck, w.oak, turn(top, 26, 2), topM);
  w.put(b.neck, w.team, coat(top, k(0.026 * hu), k(0.1 * hu), 0.01 * hu, 26, 3), topM);
  w.put(b.neck, w.ivory, coat(top, k(0.12 * hu), k(0.14 * hu), 0.008 * hu, 22, 2), topM);
  w.put(b.neck, w.ivory, turn(new Profile([[-0.004, 0.27], [0.01, 0.29]], hu), 24, 1), topM);
  w.put(b.neck, w.brass, coat(top, k(0.225 * hu), k(0.295 * hu), 0.004 * hu, 12, 4), topM);

  // right hand: one long curved slat
  const cut = (t: number): number => 0.09 * t * t;
  const pts: Pt[] = [];
  for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push([(0.026 + cut(t)) * u, (0.14 + 0.92 * t) * u]); }
  for (let j = 8; j >= 0; j--) { const t = j / 8; pts.push([(-0.026 + cut(t) + (j === 8 ? 0.02 : 0)) * u, (0.14 + 0.9 * t) * u]); }
  w.put(b.rightHand, w.pewter, plate(pts, 0.024 * u, 0.008 * u), held(0, 0, 90 * DEG));
  w.put(b.rightHand, w.brass, turn(new Profile([[0.115, 0.06], [0.122, 0.072], [0.135, 0.072], [0.142, 0.06]], u), 16, 1), held(0, 0));
  const grip = new Profile([[-0.2, 0.02], [-0.19, 0.03], [0.115, 0.026]], u);
  w.put(b.rightHand, w.ink, turn(grip, 10, 2), held(0, 0));
  for (let j = 0; j < 4; j++) w.put(b.rightHand, w.ivory, coat(grip, (a) => (-0.16 + j * 0.055 + 0.012 * Math.sin(a)) * u, (a) => (-0.145 + j * 0.055 + 0.012 * Math.sin(a)) * u, 0.004 * u, 10, 1), held(0, 0));
  w.finish();
}

// ---- the guardian: a nesting doll with a fan of shields --------------------------------------------------------------

function guardian(ctx: DesignContext): void {
  const w = new Workshop(ctx), { body: b, m } = ctx, u = w.u;
  const drop = m.hipY - 0.12 * u;
  // bell skirt over the legs
  const skirt = new Profile([[-drop, 0.28 * u], [-drop + 0.02 * u, 0.335 * u], [-drop + 0.09 * u, 0.35 * u], [-drop * 0.55, 0.31 * u], [-drop * 0.25, 0.235 * u], [0, 0.17 * u], [0.06 * u, 0.14 * u]]);
  w.put(b.hip, w.ivory, turn(skirt, 28, 3));
  w.put(b.hip, w.team, coat(skirt, k(-drop + 0.05 * u), (a) => -drop + (0.22 + 0.03 * Math.cos(a * 8)) * u, 0.01 * u, 40, 2));
  w.put(b.hip, w.brass, coat(skirt, k(-drop + 0.012 * u), k(-drop + 0.05 * u), 0.016 * u, 28, 2));
  const body = new Profile([[-0.06, 0.13], [0.0, 0.17], [0.1, 0.175], [0.25, 0.165], [0.36, 0.175], [0.43, 0.12], [0.47, 0.07], [0.52, 0.06]], u);
  w.put(b.torso, w.oak, turn(body, 22, 3));
  w.put(b.torso, w.ivory, coat(body, (a) => (0.335 - 0.035 * Math.cos(a) + 0.012 * Math.cos(a * 8)) * u, k(0.45 * u), 0.009 * u, 32, 4));
  for (const y of [0.16, 0.235]) w.ball(b.torso, w.brass, 0.022 * u, 0, y * u, body.r(y * u), 8);
  w.put(b.torso, w.leather, coat(body, k(-0.01 * u), k(0.04 * u), 0.012 * u, 22, 2));
  // the pocket and the little one in it
  const pz = 0.235 * u, py = -0.15 * u, big = Matrix.Scaling(1.45, 1.45, 1.45);
  w.put(b.hip, w.oak, turn(new Profile([[-0.14, 0], [-0.1, 0.07], [0, 0.105], [0.02, 0.108], [0.03, 0.095]], u), 16, 2), big.multiply(at(0, py, pz)));
  const doll = new Profile([[-0.06, 0.05], [0.02, 0.07], [0.06, 0.055], [0.075, 0.05], [0.12, 0.066], [0.17, 0.05], [0.195, 0]], u);
  w.put(b.hip, w.maple, turn(doll, 16, 2), big.multiply(at(0, py, pz)));
  w.put(b.hip, w.team, coat(doll, (a) => (0.125 - 0.06 * Math.max(0, -Math.cos(a))) * u, k(0.192 * u), 0.006 * u, 18, 4), big.multiply(at(0, py, pz)));
  for (const x of [-1, 1]) w.put(b.hip, w.ink, stroke(doll, [[x * 0.016 * u, 0.1 * u], [x * 0.027 * u, 0.106 * u], [x * 0.038 * u, 0.1 * u]], leaf(0.01 * u), 0.005 * u, 0.066 * u, 6), big.multiply(at(0, py, pz)));

  for (const s of sides(ctx)) {
    w.limb(s.sh, m.upperArm, 0.05 * u, 0.042 * u, w.maple, w.walnut, 0.06 * u);
    const fa = w.limb(s.el, m.foreArm, 0.045 * u, 0.04 * u, w.maple, w.walnut, 0.048 * u);
    w.put(s.el, w.ivory, coat(fa, k(-m.foreArm * 0.85), k(-m.foreArm * 0.4), 0.014 * u, 14, 3));
    w.fist(s.ha, 0.056 * u, s.sx, w.maple);
    // the skirt hides everything above the shin
    w.limb(s.kn, m.shin - 0.04 * u, 0.052 * u, 0.045 * u, w.maple, w.walnut, 0.052 * u);
    w.clog(s.kn, 0.075 * u, 0.12 * u, 0.09 * u, w.oak, w.walnut);
  }
  const yoke = new Profile([[-m.shoulderX, 0.04 * u], [0, 0.06 * u], [m.shoulderX, 0.04 * u]]);
  w.put(b.torso, w.walnut, turn(yoke, 12, 2), at(0, m.shoulderY, 0, 0, 0, Math.PI / 2));

  const hu = u * 1.12;
  const head = new Profile([[-0.03, 0.05], [0.02, 0.11], [0.1, 0.165], [0.18, 0.172], [0.28, 0.14], [0.37, 0]], hu);
  w.put(b.neck, w.maple, turn(head, 24, 3));
  const rx = 0.172 * hu, e = 0.008 * hu;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hu, y * hu]);
  // hair with a centre parting, then the scarf
  w.put(b.neck, w.walnut, coat(head, (a) => (Math.cos(a) > 0.2 ? 0.16 + 0.11 * Math.pow(Math.cos(a), 3) : -0.02) * hu, k(0.35 * hu), e * 0.8, 36, 5));
  w.put(b.neck, w.team, coat(head, (a) => (Math.cos(a) > 0.45 ? 0.2 + 0.1 * Math.cos(a) : -0.025) * hu, k(0.365 * hu), e * 2.6, 36, 6));
  for (const x of [-1, 1]) {
    w.put(b.neck, w.ink, stroke(head, F([[x * 0.026, 0.14], [x * 0.056, 0.122], [x * 0.092, 0.142]]), leaf(0.018 * hu), e, rx, 10));
    w.put(b.neck, w.rouge, blob(head, x * 0.092 * hu, 0.092 * hu, 0.03 * hu, 0.026 * hu, e * 0.7, rx));
  }
  w.put(b.neck, w.rouge, stroke(head, F([[-0.03, 0.064], [0, 0.054], [0.03, 0.064]]), leaf(0.018 * hu), e, rx, 8));
  w.ball(b.neck, w.brass, 0.03 * hu, 0, 0.385 * hu, 0, 10);

  // the back half of the next doll up, standing open behind her
  const shell = new Profile([[-0.16, 0.26], [-0.1, 0.33], [0.08, 0.41], [0.28, 0.42], [0.42, 0.37], [0.5, 0.345], [0.6, 0.36], [0.74, 0.37], [0.89, 0.31], [1.02, 0]], u);
  const a0 = 92 * DEG, a1 = 268 * DEG, seg = 18, sz = -0.02 * u;
  const ys = thin(shell.rows(3).map((y): Pt => [y, shell.r(y)]));
  const wall = (inset: number) => ys.map(([y, r]) => Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg, q = Math.max(0, r - inset); return new Vector3(Math.sin(a) * q, y, Math.cos(a) * q + sz); }));
  w.put(b.torso, w.team, facing(grid(wall(0), false), (x, _y, z) => [x, 0, z - sz]));
  w.put(b.torso, w.ivory, facing(grid(wall(0.022 * u), false), (x, _y, z) => [-x, 0, sz - z]));
  const rim = [...ys.map(([y, r]) => new Vector3(Math.sin(a0) * (r - 0.011 * u), y, sz)), ...[...ys].reverse().slice(1).map(([y, r]) => new Vector3(-Math.sin(a0) * (r - 0.011 * u), y, sz))];
  w.put(b.torso, w.oak, tube(rim, k(0.022 * u), 8));
  w.put(b.torso, w.oak, tube(Array.from({ length: seg + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / seg; return new Vector3(Math.sin(a) * 0.25 * u, -0.16 * u, Math.cos(a) * 0.25 * u + sz); }), k(0.022 * u), 8));
  w.ball(b.torso, w.brass, 0.04 * u, 0, 1.04 * u, sz, 10);
  w.put(b.torso, w.walnut, tube(line(new Vector3(0, 0.2 * u, sz - 0.4 * u), new Vector3(0, 0.2 * u, 0)), k(0.03 * u), 8));
  // a big painted shield on its back
  const back: Pt[] = [[0, -0.2], [0.12, -0.1], [0.17, 0.04], [0.17, 0.2], [0, 0.22], [-0.17, 0.2], [-0.17, 0.04], [-0.12, -0.1]];
  const crest = (f: number, off: number) => facing(grid([0, 0.35, 0.7, 1].map((q) => back.flatMap((p, j): Vector3[] => { const n = back[(j + 1) % 8]; return [0, 0.5].map((t) => onSurface(shell, (Math.PI * 0.4 + (p[0] + (n[0] - p[0]) * t) * q * f) * u, (0.2 + (p[1] + (n[1] - p[1]) * t) * q * f) * u, off, 0.4 * u)); }), ), true), (x, _y, z) => [x, 0, z]);
  w.put(b.torso, w.ivory, crest(1, 0.012 * u), at(0, 0, sz));
  w.put(b.torso, w.team, crest(0.74, 0.02 * u), at(0, 0, sz));
  w.ball(b.torso, w.brass, 0.045 * u, 0, 0.2 * u, sz - 0.42 * u, 10);
  // her two shutters, hung like shields on the shell's edge
  const shield: Pt[] = [[0, -0.27], [0.08, -0.22], [0.145, -0.1], [0.165, 0.04], [0.165, 0.2], [0.08, 0.225], [0, 0.235], [-0.08, 0.225], [-0.165, 0.2], [-0.165, 0.04], [-0.145, -0.1], [-0.08, -0.22]].map(([x, y]): Pt => [x * u, y * u]);
  for (const sx of [-1, 1]) {
    const M = Matrix.Translation(sx * 0.17 * u, 0, 0).multiply(Matrix.RotationY(sx * 0.35)).multiply(Matrix.Translation(sx * 0.41 * u, 0.24 * u, sz));
    w.put(b.torso, w.ivory, plate(shield, 0.05 * u, 0.018 * u), M);
    for (const z of [1, -1]) w.put(b.torso, w.team, plate(shield.map(([x, y]): Pt => [x * 0.78, y * 0.8]), 0.02 * u, 0.008 * u), at(0, 0, z * 0.024 * u).multiply(M));
    w.put(b.torso, w.brass, turn(new Profile([[-0.06, 0], [-0.03, 0.05], [0.03, 0.05], [0.06, 0]], u), 12, 2), at(0, 0.01 * u, 0, Math.PI / 2).multiply(M));
    for (const y of [0.13, 0.3]) w.put(b.torso, w.brass, tube(line(new Vector3(sx * 0.415 * u, (y - 0.035) * u, sz), new Vector3(sx * 0.415 * u, (y + 0.035) * u, sz)), k(0.034 * u), 10));
  }
  w.finish();
}

const style: ArtStyle = {
  name: "Turned wood",
  units: {
    "medieval.knight": { build: heavy },
    "medieval.squire": { build: junior },
    "dynasty.samurai": { build: duelist },
    "good.celestial_aegis": { proportions: { legLength: 0.9 }, build: guardian },
  },
};
export default style;
