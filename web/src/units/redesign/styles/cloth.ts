import { Color3, Matrix, Mesh, TransformNode, Vector3, VertexData } from "@babylonjs/core";
import type { ArtStyle, DesignContext } from "../kit";

// Stitched cloth: hand-sewn dolls in quilt, felt and haberdashery.
// Every part is appended to one vertex-coloured mesh per joint and finish, so a unit stays around 30 meshes.

type Shape = (u: number, v: number) => Vector3;
type Tint = Color3 | ((u: number, v: number) => Color3);
type Finish = "cloth" | "metal" | "gloss";
interface Place { joint: TransformNode; finish?: Finish; xf?: Matrix }

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const C = (r: number, g: number, b: number) => new Color3(r, g, b);
const TAU = Math.PI * 2;

const LINEN = C(0.86, 0.55, 0.28);
const CREAM = C(1, 0.77, 0.45);
const THREAD = C(0.035, 0.022, 0.02);
const INK = C(0.02, 0.015, 0.02);
const STEEL = C(0.75, 0.74, 0.72);
const BRASS = C(0.8, 0.46, 0.07);
const WOOD = C(0.3, 0.14, 0.05);
const CHARCOAL = C(0.055, 0.045, 0.06);
const BROWN = C(0.14, 0.065, 0.03);
const OCHRE = C(0.5, 0.25, 0.03);
const ROSE = C(0.5, 0.16, 0.12);

const shade = (c: Color3, f: number) => C(c.r * f, c.g * f, c.b * f);
const rot = (rx: number, ry: number, rz: number) => Matrix.RotationX(rx).multiply(Matrix.RotationY(ry)).multiply(Matrix.RotationZ(rz));
const move = (x: number, y: number, z: number) => Matrix.Translation(x, y, z);

/** Frame whose +Y is `y` and whose +Z leans to `z`. */
function frame(pos: Vector3, y: Vector3, z = V(0, 1, 0)): Matrix {
  const up = y.normalizeToNew();
  let side = Vector3.Cross(up, z);
  if (side.length() < 1e-3) side = V(1, 0, 0);
  side.normalize();
  const fwd = Vector3.Cross(side, up);
  return Matrix.FromValues(side.x, side.y, side.z, 0, up.x, up.y, up.z, 0, fwd.x, fwd.y, fwd.z, 0, pos.x, pos.y, pos.z, 1);
}

// Shapes: u runs round (0 front, 0.25 the unit's right), v runs along.

function curve(pts: number[][], t: number): number[] {
  const n = pts.length - 1;
  const x = Math.max(0, Math.min(n, t * n));
  const i = Math.min(n - 1, Math.floor(x));
  const f = x - i;
  const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
}

/** Turned shape through [radius, y] points. */
function turn(pts: number[][], sx = 1, sz = 1, puff?: (u: number, v: number) => number): Shape {
  return (u, v) => {
    const [r0, y] = curve(pts, v);
    const r = Math.max(0, r0) + (puff ? puff(u, v) * Math.min(1, Math.max(0, r0) * 20) : 0);
    return V(Math.sin(u * TAU) * r * sx, y, Math.cos(u * TAU) * r * sz);
  };
}

function orb(rx: number, ry: number, rz: number, c = V(0, 0, 0)): Shape {
  return (u, v) => {
    const t = v * Math.PI;
    return V(c.x + Math.sin(u * TAU) * Math.sin(t) * rx, c.y - Math.cos(t) * ry, c.z + Math.cos(u * TAU) * Math.sin(t) * rz);
  };
}

/** Diamond quilting height, 0 in the seams and 1 in the cushions. */
function quilt(n: number, m: number): (u: number, v: number) => number {
  return (u, v) => Math.sqrt(Math.abs(Math.sin(Math.PI * (n * u + m * v)) * Math.sin(Math.PI * (n * u - m * v))));
}

const quilted = (c: Color3, q: (u: number, v: number) => number): Tint => (u, v) => shade(c, 0.2 + 0.9 * q(u, v));

/** Outward for shapes whose v runs upward. */
function normalAt(f: Shape, u: number, v: number): Vector3 {
  const e = 0.004;
  return Vector3.Cross(f(u + e, v).subtract(f(u - e, v)), f(u, Math.min(1, v + e)).subtract(f(u, Math.max(0, v - e)))).normalize();
}

class Sewing {
  private buckets = new Map<string, { joint: TransformNode; finish: Finish; pos: number[]; idx: number[]; nrm: number[]; col: number[] }>();
  readonly k: number;
  readonly team: Color3;
  constructor(readonly ctx: DesignContext) {
    this.k = ctx.m.s;
    const c = ctx.teamColor;
    // team dye pulled away from grey: pale cloth is everywhere else
    const low = Math.min(c.r, c.g, c.b) * 0.8;
    this.team = C((c.r - low) * 0.9, (c.g - low) * 0.9, (c.b - low) * 0.9);
  }

  surf(to: Place, nu: number, nv: number, f: Shape, tint: Tint): void {
    const finish = to.finish ?? "cloth";
    const key = `${to.joint.uniqueId}:${finish}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, (b = { joint: to.joint, finish, pos: [], idx: [], nrm: [], col: [] }));
    const pos: number[] = [], idx: number[] = [], nrm: number[] = [];
    const base = b.pos.length / 3;
    const mid = V(0, 0, 0);
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i < nu; i++) {
        const u = i / nu, v = j / nv;
        let p = f(u, v);
        if (to.xf) p = Vector3.TransformCoordinates(p, to.xf);
        pos.push(p.x, p.y, p.z);
        mid.addInPlace(p);
        const c = tint instanceof Color3 ? tint : tint(u, v);
        const grain = finish === "cloth" ? 0.95 + 0.1 * Math.abs((Math.sin(p.x * 91.7 + p.y * 57.3 + p.z * 73.1) * 43.7) % 1) : 1;
        b.col.push(c.r * grain, c.g * grain, c.b * grain, 1);
      }
    }
    mid.scaleInPlace(1 / (nu * (nv + 1)));
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * nu + i, c = j * nu + (i + 1) % nu;
        idx.push(a, a + nu, c, c, a + nu, c + nu);
      }
    }
    // turn the winding so the computed normals point out
    let vol = 0;
    const g = (n: number) => V(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2]);
    for (let t = 0; t < idx.length; t += 3) {
      const p1 = g(idx[t]), p2 = g(idx[t + 1]), p3 = g(idx[t + 2]);
      vol += Vector3.Dot(Vector3.Cross(p1.subtract(p2), p3.subtract(p2)), p2.subtract(mid));
    }
    if (vol < 0) for (let t = 0; t < idx.length; t += 3) { const x = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = x; }
    VertexData.ComputeNormals(pos, idx, nrm);
    for (const p of pos) b.pos.push(p);
    for (const n of nrm) b.nrm.push(n);
    for (const i of idx) b.idx.push(base + i);
  }

  tube(to: Place, path: Vector3[], r: number | ((t: number) => number), tint: Tint, sides = 6): void {
    const n = path.length - 1;
    const rr = typeof r === "number" ? () => r : r;
    const rings: { p: Vector3; a: Vector3; b: Vector3; r: number }[] = [];
    let a = V(0.31, 0.87, 0.39);
    for (let i = 0; i <= n; i++) {
      const tan = path[Math.min(n, i + 1)].subtract(path[Math.max(0, i - 1)]).normalize();
      a = a.subtract(tan.scale(Vector3.Dot(a, tan)));
      if (a.length() < 0.05) a = Vector3.Cross(tan, Math.abs(tan.x) < 0.8 ? V(1, 0, 0) : V(0, 0, 1));
      a.normalize();
      const ring = { p: path[i], a, b: Vector3.Cross(tan, a), r: rr(i / n) };
      if (i === 0) rings.push({ ...ring, r: 0 });
      rings.push(ring);
      if (i === n) rings.push({ ...ring, r: 0 });
    }
    const last = rings.length - 1;
    this.surf(to, sides, last, (u, v) => {
      const q = rings[Math.round(v * last)];
      return q.p.add(q.a.scale(Math.cos(u * TAU) * q.r)).add(q.b.scale(Math.sin(u * TAU) * q.r));
    }, tint);
  }

  ring(to: Place, R: number, r: number, tint: Tint, seg = 18, sx = 1, sz = 1, wob?: (u: number) => number): void {
    this.surf(to, seg, 4, (u, v) => {
      const q = r * (wob ? wob(u) : 1);
      const x = R + Math.cos(v * TAU) * q;
      return V(Math.sin(u * TAU) * x * sx, Math.sin(v * TAU) * q, Math.cos(u * TAU) * x * sz);
    }, tint);
  }

  /** Stuffed sheet: a mid surface with rounded edges, `thick` through the middle; `plump` swells it like a cushion. */
  sheet(to: Place, nu: number, nv: number, f: Shape, thick: number, tint: Tint, plump = false): void {
    const side = (u: number) => (u < 0.5 ? u * 2 : 2 - u * 2);
    const inside = (x: number) => Math.min(0.99, Math.max(0.01, x));
    this.surf(to, nu * 2, nv, (u, v) => {
      const s = side(u);
      const w = plump ? 2 : 4;
      const e = Math.pow(Math.max(0, (1 - Math.abs(2 * s - 1) ** w) * (1 - Math.abs(2 * v - 1) ** w)), plump ? 0.6 : 0.4);
      const n = normalAt(f, inside(s), inside(v));
      return f(s, v).add(n.scale((u < 0.5 ? 1 : -1) * e * thick * 0.5));
    }, tint instanceof Color3 ? tint : (u, v) => tint(side(u), v));
  }

  /** Thread lying on a shape along uv points; `tick` adds cross stitches of that half length. `both` puts it on the two faces of a sheet. */
  thread(to: Place, f: Shape, uv: number[][], r: number, color: Color3, o: { ticks?: number; tick?: number; cross?: boolean; line?: boolean; lift?: number; both?: boolean } = {}): void {
    for (const face of o.both ? [1, -1] : [1]) {
      const at = (t: number) => {
        const [u, v] = curve(uv, t);
        const n = normalAt(f, u, v).scale(face);
        return { p: f(u, v).add(n.scale(o.lift ?? r * 0.4)), n };
      };
      if (o.line !== false) {
        const seg = uv.length * 2;
        this.tube(to, Array.from({ length: seg + 1 }, (_, i) => at(i / seg).p), r, color, 4);
      }
      const n = o.ticks ?? 0;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, h = o.tick ?? r * 4;
        const here = at(t);
        const tan = at(Math.min(1, t + 0.01)).p.subtract(at(Math.max(0, t - 0.01)).p).normalize();
        const across = Vector3.Cross(tan, here.n).normalize();
        for (const s of o.cross ? [1, -1] : [0]) {
          const d = across.add(tan.scale(s * 0.8)).normalize().scale(h);
          this.tube(to, [here.p.subtract(d), here.p.add(d)], r * 1.1, color, 3);
        }
      }
    }
  }

  /** Rounded sausage hanging down -Y from the joint, gathered dark at both ends. */
  limb(joint: TransformNode, len: number, r0: number, rMid: number, r1: number, tint: Color3, seg = 12): Shape {
    // written foot to top so that v runs upward
    const pts = [[0, -len - r1 * 0.85], [r1 * 0.6, -len - r1 * 0.6], [r1 * 0.95, -len], [r1 * 1.05, -len * 0.85], [rMid * 0.98, -len * 0.55], [rMid, -len * 0.3], [r0, 0], [r0 * 0.75, r0 * 0.6], [0, r0 * 0.95]];
    const f = turn(pts);
    this.surf({ joint }, seg, 8, f, (_u, v) => shade(tint, 0.72 + 0.28 * Math.min(1, Math.min(v, 1 - v) * 4.5)));
    return f;
  }

  /** Sew-through button facing the frame's +Y. */
  button(joint: TransformNode, xf: Matrix, R: number, color: Color3, yarn: Color3, seg = 14): void {
    const pts = [[0, -0.12], [0.5, -0.12], [0.9, -0.12], [1, -0.04], [1.01, 0.06], [0.95, 0.15], [0.86, 0.17], [0.78, 0.12], [0.7, 0.06], [0.4, 0.04], [0, 0.04]].map(([r, y]) => [r * R, y * R]);
    this.surf({ joint, finish: "gloss", xf }, seg, pts.length - 1, turn(pts), (_u, v) => shade(color, v > 0.72 ? 0.8 : 1));
    const d = R * 0.25;
    const soft: Place = { joint, xf };
    if (seg > 14) for (const [x, z] of [[d, d], [d, -d], [-d, d], [-d, -d]]) this.surf(soft, 6, 3, orb(R * 0.15, R * 0.04, R * 0.15, V(x, R * 0.06, z)), INK);
    for (const s of [1, -1]) this.tube(soft, [V(-d, R * 0.05, -d * s), V(0, R * 0.16, 0), V(d, R * 0.05, d * s)], R * 0.085, yarn, 5);
  }

  /** Mitten fist round the hand joint; the grip runs along Z. */
  mitten(joint: TransformNode, side: number, r: number, tint: Color3): void {
    const f = orb(r * 0.92, r * 1.1, r * 1.02);
    this.surf({ joint }, 10, 7, f, tint);
    this.surf({ joint, xf: rot(0.5, 0, side * 0.5).multiply(move(-side * r * 0.75, r * 0.1, r * 0.55)) }, 8, 6, orb(r * 0.36, r * 0.62, r * 0.36), tint);
    for (const u of [0.17, 0.33]) this.thread({ joint }, f, [[u * side, 0.12], [u * side, 0.3], [u * side, 0.5]], r * 0.06, THREAD);
    this.ring({ joint, xf: move(0, r * 0.95, 0) }, r * 0.62, r * 0.17, THREAD, 8);
  }

  foot(joint: TransformNode, r: number, tint: Color3, sole: Color3): void {
    const y = -this.ctx.m.shin;
    const f: Shape = (u, v) => {
      const p = orb(r * 0.86, r * 0.95, r * 1.5)(u, v);
      const toe = p.z > 0 ? 1 + p.z / r * 0.16 : 1;
      return V(p.x * toe, Math.max(-r * 0.5, p.y) + r * 0.5 + y, p.z + r * 0.5);
    };
    this.surf({ joint }, 10, 8, f, (_u, v) => (v < 0.36 ? sole : tint));
    this.thread({ joint }, f, [[0.5, 0.62], [0.3, 0.46], [0.15, 0.45], [0, 0.45], [-0.15, 0.45], [-0.3, 0.46], [-0.5, 0.62]], r * 0.07, THREAD, { ticks: 5, tick: r * 0.16, line: false });
  }

  flush(): void {
    const { ctx } = this;
    const white = C(1, 1, 1);
    const mats = {
      cloth: ctx.mat("cloth", white, { roughness: 0.95, emissive: C(0.012, 0.008, 0.004) }),
      gloss: ctx.mat("bone", white, { roughness: 0.32 }),
      metal: ctx.mat("metal", white, { roughness: 0.35, metallic: 0.25 }),
    };
    for (const b of this.buckets.values()) {
      const mesh = new Mesh("stitched", ctx.scene);
      const data = new VertexData();
      data.positions = b.pos;
      data.indices = b.idx;
      data.normals = b.nrm;
      data.colors = b.col;
      data.applyToMesh(mesh);
      ctx.add(mesh, b.joint, mats[b.finish]);
    }
  }
}

// Shared doll parts.

function dollHead(s: Sewing, R: number, bare = true): { f: Shape; c: Vector3 } {
  const { neck } = s.ctx.body;
  const c = V(0, R * 0.86, 0);
  const o = orb(R * 1.04, R, R * 0.96);
  const f: Shape = (u, v) => {
    const p = o(u, v);
    const jaw = p.y < 0 ? 1 - 0.1 * (p.y / R) * (p.y / R) : 1;
    return V(p.x * jaw + c.x, p.y + c.y, p.z * jaw + c.z);
  };
  s.surf({ joint: neck }, 20, 12, f, LINEN);
  if (bare) s.thread({ joint: neck }, f, [[0.5, 0.15], [0.5, 0.4], [0.5, 0.65], [0.5, 0.95]], R * 0.03, THREAD, { ticks: 6, tick: R * 0.1 });
  return { f, c };
}

/** Shut lids with lashes hanging off the lower edge. */
function lids(s: Sewing, f: Shape, R: number, pts: number[][], r: number): void {
  const to = { joint: s.ctx.body.neck };
  for (const side of [1, -1]) {
    s.thread(to, f, pts.map(([u, v]) => [u * side, v]), r, INK);
    for (const t of [0.35, 0.65, 0.95]) {
      const [u, v] = curve(pts, t);
      const p = f(u * side, v), q = f((u + 0.012 + 0.012 * t) * side, v - 0.045);
      const n = normalAt(f, u * side, v).scale(r * 0.3);
      s.tube(to, [p.add(n), q.add(n)], R * 0.026, INK, 3);
    }
  }
}

function eyes(s: Sewing, f: Shape, R: number, u: number, v: number, r: number, r2: number, color: Color3): void {
  for (const side of [1, -1]) {
    const n = normalAt(f, u * side, v);
    s.button(s.ctx.body.neck, frame(f(u * side, v).add(n.scale((side > 0 ? r : r2) * 0.2)), n), side > 0 ? r : r2, color, CREAM, 10);
  }
}

function brow(s: Sewing, f: Shape, pts: number[][], r: number, color: Color3): void {
  const at = (t: number) => { const [u, v] = curve(pts, t); return f(u, v).add(normalAt(f, u, v).scale(r * 0.5)); };
  s.tube({ joint: s.ctx.body.neck }, Array.from({ length: 7 }, (_, i) => at(i / 6)), (t) => r * (0.65 + 0.35 * Math.sin(t * Math.PI)), color, 7);
}

function cheeks(s: Sewing, f: Shape, R: number, u: number, v: number, r: number): void {
  for (const side of [1, -1]) s.surf({ joint: s.ctx.body.neck, xf: frame(f(u * side, v), normalAt(f, u * side, v)) }, 12, 5, orb(r, R * 0.035, r), ROSE);
}

function nose(s: Sewing, c: Vector3, R: number, r: number, color: Color3): void {
  s.surf({ joint: s.ctx.body.neck }, 10, 7, orb(R * r, R * r * 0.9, R * r, V(0, c.y - R * 0.1, R * 0.97)), color);
}

function arms(s: Sewing, r: number, upper: Color3, fore: Color3, hand: number): void {
  const { body: b, m } = s.ctx;
  for (const [sh, el, ha, side] of [[b.leftShoulder, b.leftElbow, b.leftHand, -1], [b.rightShoulder, b.rightElbow, b.rightHand, 1]] as const) {
    s.limb(sh, m.upperArm, r * 1.1, r * 1.12, r * 0.85, upper);
    const f = s.limb(el, m.foreArm, r * 0.88, r * 1.1, r * 0.72, fore);
    s.thread({ joint: el }, f, [[0.25 * side, 0.2], [0.25 * side, 0.5], [0.25 * side, 0.8]], r * 0.12, THREAD, { ticks: 3, tick: r * 0.4, cross: true, line: false });
    s.mitten(ha, side, hand, LINEN);
  }
}

// The four units.

/** Old sergeant upholstered for war: quilted coat, pillows for pauldrons, a coat button for a shield, a pincushion on a stick. */
function knight(ctx: DesignContext): void {
  const s = new Sewing(ctx);
  const { body: b, m } = ctx;
  const k = s.k, T = m.torso, W = m.shoulderX * 0.84;
  const q = quilt(6, 4);

  const coat = turn([[0, -0.34 * T], [W * 0.7, -0.33 * T], [W * 0.98, -0.2 * T], [W * 1.06, 0.1 * T], [W * 1.04, 0.45 * T], [W * 0.95, 0.75 * T], [W * 0.68, 0.98 * T], [W * 0.2, 1.08 * T]], 1, 0.82, (u, v) => 0.042 * k * q(u, v));
  s.surf({ joint: b.torso }, 32, 16, coat, quilted(s.team, q));
  // brass zip
  const zip = [[0, 0.2], [0, 0.45], [0, 0.7], [0, 0.9]];
  s.thread({ joint: b.torso }, coat, zip, 0.03 * k, CHARCOAL, { lift: 0.0 });
  s.thread({ joint: b.torso, finish: "metal" }, coat, zip, 0.011 * k, BRASS, { line: false, ticks: 10, tick: 0.036 * k, lift: 0.03 * k });
  // tassets
  for (let i = 0; i < 6; i++) {
    const a0 = (i + 0.5) / 6;
    const flap: Shape = (u, v) => {
      const a = (a0 + (u - 0.5) * 0.175) * TAU;
      const r = W * (0.92 + 0.22 * v) + Math.sin(u * Math.PI) * 0.015 * k;
      return V(Math.sin(a) * r, -0.04 * T - 0.5 * T * v * (0.86 + 0.14 * Math.sin(u * Math.PI)), Math.cos(a) * r * 0.82);
    };
    const edge = (u: number, v: number) => Math.min(u, 1 - u, (1 - v) * 1.4);
    s.sheet({ joint: b.hip }, 4, 4, flap, 0.07 * k, (u, v) => (edge(u, v) < 0.13 ? CREAM : shade(s.team, 0.85)));
  }
  // bolster collar
  const roll = (u: number) => Math.abs(Math.sin(u * TAU * 5));
  s.ring({ joint: b.torso, xf: move(0, 1.02 * T, 0) }, 0.17 * k, 0.075 * k, (u) => shade(CREAM, 0.6 + 0.4 * roll(u)), 30, 1.15, 1, (u) => 0.8 + 0.25 * roll(u));

  // pillow pauldrons in striped ticking
  for (const side of [1, -1]) {
    const pw = 0.2 * k, ph = 0.19 * k;
    const pillow: Shape = (u, v) => {
      const x = u * 2 - 1, y = v * 2 - 1;
      return V(x * pw * (1 - 0.24 * (1 - y * y) * Math.abs(x)), 0, y * ph * (1 - 0.24 * (1 - x * x) * Math.abs(y)));
    };
    const xf = rot(0, 0, -side * 0.75).multiply(move(side * m.shoulderX * 1.12, m.shoulderY + 0.07 * k, -0.02 * k));
    s.sheet({ joint: b.torso, xf }, 12, 6, pillow, 0.3 * k, (u) => (Math.round(u * 12) % 3 === 0 ? C(0.1, 0.1, 0.13) : CREAM), true);
    s.button(b.torso, move(0, 0.145 * k, 0).multiply(xf), 0.05 * k, BROWN, CREAM, 10);
  }

  arms(s, 0.105 * k, LINEN, LINEN, 0.092 * k);
  // rolled legs
  for (const [hp, kn] of [[b.leftHip, b.leftKnee], [b.rightHip, b.rightKnee]] as const) {
    s.limb(hp, m.thigh, 0.13 * k, 0.14 * k, 0.115 * k, LINEN);
    for (let i = 0; i < 3; i++) s.surf({ joint: kn, xf: move(0, -m.shin * (0.12 + 0.235 * i), 0) }, 10, 5, orb(0.142 * k, 0.085 * k, 0.142 * k), (_u, v) => shade(CREAM, 0.6 + 0.4 * Math.sin(v * Math.PI)));
    for (let i = 0; i < 2; i++) s.ring({ joint: kn, xf: move(0, -m.shin * (0.24 + 0.235 * i), 0) }, 0.112 * k, 0.018 * k, THREAD, 10);
    s.foot(kn, 0.135 * k, BROWN, shade(BROWN, 0.5));
  }

  // an old face in a zip-up padded hood
  const R = 0.215 * k;
  const { f, c } = dollHead(s, R, false);
  eyes(s, f, R, 0.072, 0.6, R * 0.2, R * 0.17, CHARCOAL);
  for (const side of [1, -1]) brow(s, f, [[0.015 * side, 0.645], [0.07 * side, 0.7], [0.125 * side, 0.69]], R * 0.085, C(0.2, 0.18, 0.17));
  const wool = C(0.3, 0.27, 0.25);
  for (const side of [1, -1]) for (let i = 0; i < 3; i++) {
    const d = i / 2;
    s.tube({ joint: b.neck }, [V(0, c.y - R * (0.2 + 0.07 * d), R * 0.97), V(side * R * 0.3, c.y - R * (0.2 + 0.12 * d), R), V(side * R * (0.55 + 0.06 * d), c.y - R * (0.4 + 0.1 * d), R * 0.9), V(side * R * (0.66 - 0.12 * d), c.y - R * (0.68 + 0.14 * d), R * 0.82)], (t) => R * 0.12 * (1 - 0.5 * t), shade(wool, 1 - 0.12 * i), 5);
  }
  nose(s, c, R, 0.16, shade(ROSE, 0.9));
  const open = 0.31;
  const hq = quilt(5, 3);
  const hood: Shape = (u, v) => {
    const th = (open + (1 - open) * v) * Math.PI;
    const r = R * (1.12 + 0.1 * hq(u, v));
    return V(Math.sin(u * TAU) * Math.sin(th) * r * 1.05, c.y + Math.cos(u * TAU) * Math.sin(th) * r, Math.cos(th) * r);
  };
  s.surf({ joint: b.neck }, 25, 9, hood, quilted(C(0.5, 0.34, 0.17), hq));
  const rim = Array.from({ length: 17 }, (_, i) => hood(i / 16, 0));
  s.tube({ joint: b.neck }, rim, R * 0.085, CHARCOAL, 6);
  for (let i = 0; i < 16; i++) {
    const p = rim[i], dir = V(p.x, p.y - c.y, 0).normalize();
    s.tube({ joint: b.neck, finish: "metal" }, [p.subtract(dir.scale(R * 0.14)), p.add(V(0, 0, R * 0.09))], R * 0.048, BRASS, 3);
  }
  s.sheet({ joint: b.neck, finish: "metal", xf: move(0, c.y - R * 0.98, R * 0.78) }, 4, 5, (u, v) => V((u - 0.5) * R * 0.22 * (1 + v), -v * R * 0.34, v * R * 0.1), R * 0.1, BRASS);
  // stuffed comb
  for (let i = 0; i < 5; i++) {
    const big = R * (0.46 - 0.06 * Math.abs(i - 1.5));
    s.surf({ joint: b.neck, xf: rot(0.5 - i * 0.5, 0, 0).multiply(move(0, c.y, 0)) }, 8, 6, orb(R * 0.17, big, R * 0.36, V(0, R * 1.26, 0)), s.team);
  }

  // coat-button shield
  const shield = frame(V(0, -0.1 * k, 0.04 * k), V(0, -1, 0.3), V(0, 0, 1));
  const SR = 0.33 * k;
  s.button(b.leftHand, shield, SR, C(0.42, 0.2, 0.07), CREAM, 24);
  s.ring({ joint: b.leftHand, finish: "gloss", xf: shield }, SR * 0.98, SR * 0.13, s.team, 22);

  // pincushion mace
  const rh = b.rightHand;
  s.tube({ joint: rh }, [V(0, 0, -0.17 * k), V(0, 0, 0.1 * k), V(0, 0, 0.42 * k)], 0.026 * k, WOOD, 8);
  s.surf({ joint: rh, xf: move(0, 0, -0.18 * k) }, 10, 6, orb(0.05 * k, 0.05 * k, 0.04 * k), WOOD);
  const lobe = (u: number) => Math.pow(Math.abs(Math.cos(u * Math.PI * 6)), 6);
  const ball: Shape = (u, v) => {
    const t = v * Math.PI, r = Math.sin(t) * 0.17 * k * (1 - 0.1 * lobe(u));
    return V(Math.sin(u * TAU) * r, Math.cos(u * TAU) * r, 0.52 * k - Math.cos(t) * 0.145 * k * (1 - 0.18 * Math.pow(Math.abs(Math.cos(t)), 4)));
  };
  s.surf({ joint: rh }, 24, 8, ball, (u) => shade(OCHRE, 1 - 0.5 * lobe(u)));
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3);
    const p = ball((i % 3) / 3 + row * 0.17 + 0.08, [0.35, 0.62, 0.86][row]);
    const tip = p.add(p.subtract(V(0, 0, 0.52 * k)).normalize().scale(0.115 * k));
    s.tube({ joint: rh, finish: "metal" }, [p, tip], 0.009 * k, STEEL, 3);
    s.surf({ joint: rh, finish: "gloss", xf: move(tip.x, tip.y, tip.z) }, 7, 4, orb(0.032 * k, 0.032 * k, 0.032 * k), i % 2 ? CREAM : C(0.05, 0.22, 0.17));
  }
  s.flush();
}

/** Sock-doll recruit: mop of yarn, a thimble that will not stay straight, and a needle still threaded. */
function squire(ctx: DesignContext): void {
  const s = new Sewing(ctx);
  const { body: b, m } = ctx;
  const k = s.k, T = m.torso, W = m.shoulderX * 0.82;
  const boot = C(0.2, 0.23, 0.13);

  const trunk = turn([[0, -0.28 * T], [W * 0.8, -0.25 * T], [W * 1.12, -0.05 * T], [W * 1.1, 0.25 * T], [W * 0.92, 0.68 * T], [W * 0.62, 0.96 * T], [W * 0.22, 1.1 * T]], 1, 0.8);
  s.surf({ joint: b.torso }, 18, 12, trunk, boot);
  for (const u of [0.25, 0.75]) s.thread({ joint: b.torso }, trunk, [[u, 0.15], [u, 0.4], [u, 0.6]], 0.014 * k, THREAD, { ticks: 4, tick: 0.04 * k, cross: true, line: false });
  // flared tunic skirt with a scalloped hem
  const scallop = (u: number) => Math.abs(Math.cos(u * TAU * 5));
  s.surf({ joint: b.hip }, 40, 5, (u, v) => {
    const out = Math.min(1, v * 1.25), r = W * (1.0 + 0.5 * out) - (v > 0.8 ? 0.03 * k : 0);
    return V(Math.sin(u * TAU) * r, 0.1 * T - out * (0.62 + 0.09 * scallop(u)) * T + (v > 0.8 ? 0.03 * k : 0), Math.cos(u * TAU) * r * 0.84);
  }, (_u, v) => (v > 0.68 ? shade(s.team, 0.45) : s.team));
  // felt tabard, front and back
  for (const a of [0, 0.5]) {
    const bib: Shape = (u, v) => {
      const w = 0.36 - 0.06 * Math.sin(v * Math.PI);
      const p = trunk(a + (u - 0.5) * w, 0.93 - Math.min(v, 0.6) / 0.6 * 0.62);
      const fall = Math.max(0, v - 0.6) / 0.4;
      const out = 1.1 + 0.3 * fall;
      return V(p.x * out, p.y - fall * T * (0.3 - 0.2 * Math.abs(u - 0.5)), p.z * out);
    };
    const edge = (u: number, v: number) => Math.min(u, 1 - u, 1 - v);
    s.sheet({ joint: b.torso }, 7, 10, bib, 0.035 * k, (u, v) => (edge(u, v) < 0.07 ? shade(s.team, 0.55) : s.team));
    for (const e of [0.14, 0.86]) s.thread({ joint: b.torso }, bib, [[e, 0.08], [e, 0.5], [e, 0.95]], 0.011 * k, CREAM, { line: false, ticks: 6, tick: 0.022 * k, lift: 0.014 * k, both: true });
  }
  // belt of cord and a spool
  s.ring({ joint: b.torso, xf: move(0, 0.1 * T, 0) }, W * 1.24, 0.03 * k, WOOD, 20, 1, 0.82, (u) => 0.85 + 0.2 * Math.abs(Math.sin(u * TAU * 5)));
  const spool = rot(0, 0, 0.15).multiply(move(-W * 1.36, -0.1 * T, 0.03 * k));
  s.surf({ joint: b.torso, xf: spool }, 10, 12, turn([[0, -0.085], [0.055, -0.08], [0.055, -0.06], [0.04, -0.05], [0.05, -0.02], [0.05, 0.02], [0.04, 0.05], [0.055, 0.06], [0.055, 0.08], [0, 0.085]].map(([r, y]) => [r * k, y * k])), (_u, v) => (v > 0.28 && v < 0.72 ? OCHRE : WOOD));

  arms(s, 0.084 * k, boot, LINEN, 0.078 * k);
  for (const el of [b.leftElbow, b.rightElbow]) s.ring({ joint: el }, 0.068 * k, 0.032 * k, shade(boot, 0.7), 14);
  for (const [hp, kn, patch] of [[b.leftHip, b.leftKnee, true], [b.rightHip, b.rightKnee, false]] as const) {
    s.limb(hp, m.thigh, 0.1 * k, 0.104 * k, 0.088 * k, LINEN);
    const f = s.limb(kn, m.shin * 0.82, 0.09 * k, 0.096 * k, 0.078 * k, LINEN);
    s.ring({ joint: kn, xf: move(0, -m.shin * 0.5, 0) }, 0.075 * k, 0.034 * k, boot, 14);
    if (patch) {
      const p: Shape = (u, v) => { const g = f((u - 0.5) * 0.36, 0.55 + v * 0.28); return V(g.x * 1.12, g.y, g.z * 1.12); };
      s.sheet({ joint: kn }, 5, 5, p, 0.02 * k, OCHRE);
      for (const line of [[[0.1, 0.1], [0.1, 0.9]], [[0.9, 0.1], [0.9, 0.9]], [[0.1, 0.1], [0.9, 0.1]], [[0.1, 0.9], [0.9, 0.9]]]) s.thread({ joint: kn }, p, line, 0.008 * k, THREAD, { line: false, ticks: 3, tick: 0.02 * k, lift: 0.012 * k });
    }
    s.foot(kn, 0.108 * k, boot, BROWN);
  }

  const R = 0.2 * k;
  const { f, c } = dollHead(s, R);
  eyes(s, f, R, 0.08, 0.57, R * 0.17, R * 0.17, C(0.05, 0.03, 0.02));
  cheeks(s, f, R, 0.125, 0.43, R * 0.17);
  // worried brows and a wobbly mouth
  for (const side of [1, -1]) brow(s, f, [[0.04 * side, 0.715], [0.08 * side, 0.705], [0.125 * side, 0.655]], R * 0.055, shade(OCHRE, 0.5));
  s.thread({ joint: b.neck }, f, [[-0.075, 0.37], [-0.04, 0.395], [-0.005, 0.365], [0.035, 0.39], [0.075, 0.36]], R * 0.045, THREAD, { ticks: 3, tick: R * 0.06 });
  nose(s, c, R, 0.1, shade(LINEN, 0.8));
  // yarn mop
  const off = (u: number, v: number, o: number) => { const p = f(u, v); return V((p.x - c.x) * o, c.y + (p.y - c.y) * o, (p.z - c.z) * o); };
  for (let i = 0; i < 20; i++) {
    const u = 0.14 + (i + 0.5) / 20 * 0.72;
    const len = 0.1 + 0.16 * Math.abs(Math.sin(i * 2.4)), sway = 0.03 * Math.sin(i * 3.1);
    s.tube({ joint: b.neck }, [off(u, 0.97, 1.02), off(u, 0.78, 1.12), off(u + sway * 0.5, 0.6, 1.22), off(u + sway, 0.56 - len, 1.36 + 0.5 * len)], (t) => R * 0.15 * (1 - 0.35 * t), shade(OCHRE, 0.75 + 0.35 * Math.abs(Math.sin(i * 1.7))), 4);
  }
  for (let i = 0; i < 5; i++) {
    const u = -0.1 + i * 0.05;
    s.tube({ joint: b.neck }, [off(u, 0.97, 1.05), off(u * 1.1, 0.87, 1.08), off(u * 1.3 + 0.015, 0.755, 1.12)], R * 0.1, shade(OCHRE, 0.8 + 0.1 * (i % 3)), 6);
  }
  // thimble
  const th = turn([[0.64, -0.06], [0.7, 0], [0.66, 0.06], [0.58, 0.1], [0.54, 0.4], [0.5, 0.66], [0.4, 0.82], [0.2, 0.9], [0, 0.91]].map(([r, y]) => [r * R * 1.16, y * R * 1.15]));
  const thXf = rot(-0.1, 0, -0.42).multiply(move(R * 0.24, c.y + R * 0.8, -R * 0.02));
  s.surf({ joint: b.neck, finish: "metal", xf: thXf }, 20, 18, th, (u, v) => {
    const i = Math.round(u * 20), j = Math.round(v * 18);
    if (j < 7 || j > 16) return j < 5 ? BRASS : STEEL;
    return j % 2 && (i + (j >> 1)) % 2 ? shade(STEEL, 0.22) : STEEL;
  });

  // needle sword, thread still in the eye
  const rh = b.rightHand, L = 0.86 * k;
  s.tube({ joint: rh, finish: "metal" }, [V(0, 0, -0.12 * k), V(0, 0, 0.1 * k), V(0, 0, L * 0.7), V(0, 0, L)], (t) => (t > 0.99 ? 0.003 : t > 0.6 ? 0.023 : 0.028) * k, STEEL, 8);
  s.surf({ joint: rh, finish: "metal", xf: move(0, 0, -0.2 * k) }, 18, 6, (u, v) => {
    const g = 0.022 * k, x = 0.042 * k + Math.cos(v * TAU) * g;
    return V(Math.sin(u * TAU) * x, Math.sin(v * TAU) * g, Math.cos(u * TAU) * (x + 0.06 * k));
  }, STEEL);
  for (let i = 0; i < 5; i++) s.ring({ joint: rh, xf: rot(Math.PI / 2, 0, 0).multiply(move(0, 0, (0.09 + i * 0.026) * k)) }, 0.026 * k, 0.018 * k, i % 2 ? s.team : shade(s.team, 0.75), 10);
  for (const side of [1, -1]) {
    const tail = [[0, 0, -0.27], [side * 0.05, 0, -0.33], [side * 0.03, 0, -0.42], [side * 0.08, 0, -0.5]];
    s.tube({ joint: rh }, Array.from({ length: 8 }, (_, i) => { const [x, y, z] = curve(tail, i / 7); return V(x * k, y * k, z * k); }), 0.018 * k, s.team, 5);
  }
  s.surf({ joint: rh, xf: move(0, 0, -0.275 * k) }, 8, 6, orb(0.035 * k, 0.035 * k, 0.03 * k), s.team);
  s.flush();
}

/** Tailor duelist: half a pair of shears, knitting needles in the bun, a tape measure for a sash. */
function samurai(ctx: DesignContext): void {
  const s = new Sewing(ctx);
  const { body: b, m } = ctx;
  const k = s.k, T = m.torso, W = m.shoulderX * 0.86;
  const plum = C(0.12, 0.085, 0.1);

  const jacket = turn([[0, -0.26 * T], [W * 0.75, -0.25 * T], [W * 0.82, -0.02 * T], [W * 0.84, 0.2 * T], [W * 0.98, 0.6 * T], [W * 0.9, 0.84 * T], [W * 0.5, 1.02 * T], [W * 0.2, 1.1 * T]], 1, 0.74);
  s.surf({ joint: b.torso }, 22, 16, jacket, plum);
  // crossed lapels
  for (const side of [-1, 1]) {
    const lap: Shape = (u, v) => {
      const p = jacket(side * (0.14 - v * 0.19) + (u - 0.5) * 0.07, 0.9 - v * 0.5 + (u - 0.5) * 0.03 * side);
      const o = 1.06 + (side > 0 ? 0.04 : 0);
      return V(p.x * o, p.y, p.z * o);
    };
    s.sheet({ joint: b.torso }, 3, 8, lap, 0.03 * k, CREAM);
  }
  // stiff felt wings, with panels down to the waist
  for (const side of [1, -1]) {
    const wing: Shape = (u, v) => {
      const z = (u - 0.5) * 2 * (0.1 + 0.1 * v) * k;
      return V(side * (0.06 * k + v * (m.shoulderX + 0.2 * k)), m.shoulderY + 0.06 * k + 0.05 * k * v - 0.08 * k * v * v - Math.abs(u - 0.5) * 0.1 * k * (1 - v * 0.4), z);
    };
    s.sheet({ joint: b.torso }, 7, 6, wing, 0.075 * k, (u, v) => (Math.min(u, 1 - u, 1 - v) < 0.1 ? CREAM : s.team));
    for (const at of [0.1, 0.4]) {
      const strap: Shape = (u, v) => {
        const g = jacket(side * (at + (u - 0.5) * 0.1), 0.86 - v * 0.56);
        return V(g.x * 1.12, g.y, g.z * 1.14);
      };
      s.sheet({ joint: b.torso }, 4, 6, strap, 0.035 * k, (u) => (Math.min(u, 1 - u) < 0.14 ? CREAM : s.team));
    }
  }
  // tape-measure sash
  const tape = C(0.6, 0.4, 0.03);
  for (const [y, tilt] of [[-0.02, 0.1], [0.09, -0.08]]) {
    s.surf({ joint: b.torso, xf: rot(0, 0, tilt).multiply(move(0, y * T, 0)) }, 45, 3, (u, v) => {
      const r = W * 0.94 + Math.sin(v * Math.PI) * 0.02 * k;
      return V(Math.sin(u * TAU) * r, (v - 0.5) * 0.13 * k, Math.cos(u * TAU) * r * 0.78);
    }, (u, v) => (v > 0.55 && Math.round(u * 45) % 3 === 0 ? INK : tape));
  }
  for (const side of [1, -1]) {
    s.sheet({ joint: b.torso }, 2, 24, (u, v) => V(-W * 0.25 + side * (0.05 + 0.16 * v) * k + (u - 0.5) * 0.07 * k, 0.02 * T - v * 0.36 * k - Math.sin(v * 5) * 0.03 * k, -W * 0.8 - (0.1 * v + 0.05 * Math.sin(v * 6)) * k), 0.016 * k, (u, v) => (u > 0.5 && Math.round(v * 24) % 3 === 0 ? INK : tape));
  }
  s.surf({ joint: b.torso }, 10, 7, orb(0.05 * k, 0.045 * k, 0.04 * k, V(-W * 0.25, 0.02 * T, -W * 0.8)), tape);

  // wide sleeves
  arms(s, 0.074 * k, plum, LINEN, 0.074 * k);
  for (const el of [b.leftElbow, b.rightElbow]) {
    s.surf({ joint: el }, 14, 7, turn([[0.05 * k, 0.085 * k], [0.088 * k, 0.02 * k], [0.105 * k, -m.foreArm * 0.3], [0.13 * k, -m.foreArm * 0.62], [0.125 * k, -m.foreArm * 0.66], [0.06 * k, -m.foreArm * 0.6]]), (_u, v) => (v > 0.62 ? CREAM : plum));
  }
  // pleated trousers, one bell per leg
  const fold = (u: number) => Math.abs(Math.sin(u * Math.PI * 7));
  for (const [hp, kn] of [[b.leftHip, b.leftKnee], [b.rightHip, b.rightKnee]] as const) {
    const pleat = (u: number, v: number) => fold(u) * 0.018 * k * v;
    s.surf({ joint: hp }, 21, 6, turn([[0, 0.09 * k], [0.09 * k, 0.06 * k], [0.115 * k, -0.02 * k], [0.125 * k, -m.thigh * 0.5], [0.135 * k, -m.thigh * 0.9], [0.12 * k, -m.thigh - 0.04 * k], [0, -m.thigh - 0.09 * k]], 1, 1, pleat), (u) => shade(plum, 0.55 + 0.5 * fold(u)));
    s.surf({ joint: kn }, 21, 8, turn([[0, 0.1 * k], [0.11 * k, 0.07 * k], [0.135 * k, 0], [0.15 * k, -m.shin * 0.35], [0.185 * k, -m.shin * 0.68], [0.18 * k, -m.shin * 0.72], [0.06 * k, -m.shin * 0.64]], 1, 1, pleat), (u, v) => shade(v > 0.3 ? s.team : plum, 0.55 + 0.5 * fold(u)));
    // running stitch on the thigh panels
    for (const u of [0, 0.25, 0.5, 0.75]) for (let i = 0; i < 3; i++) {
      const y0 = -m.thigh * (0.1 + i * 0.3), a = u * TAU, g = (y: number) => V(Math.sin(a), 0, Math.cos(a)).scale((0.132 + 0.022 * (-y / m.thigh)) * k).add(V(0, y, 0));
      s.tube({ joint: hp }, [g(y0), g(y0 - m.thigh * 0.17)], 0.011 * k, CREAM, 4);
    }
    s.limb(kn, m.shin * 0.8, 0.06 * k, 0.06 * k, 0.055 * k, LINEN, 10);
    s.foot(kn, 0.088 * k, CREAM, CHARCOAL);
  }

  const R = 0.195 * k;
  const { f, c } = dollHead(s, R);
  for (const side of [1, -1]) {
    brow(s, f, [[0.025 * side, 0.625], [0.075 * side, 0.665], [0.14 * side, 0.725]], R * 0.06, INK);
  }
  lids(s, f, R, [[0.035, 0.54], [0.065, 0.515], [0.1, 0.53], [0.135, 0.575]], R * 0.06);
  s.thread({ joint: b.neck }, f, [[-0.05, 0.365], [0, 0.37], [0.055, 0.38]], R * 0.045, THREAD);
  s.thread({ joint: b.neck }, f, [[0.15, 0.6], [0.13, 0.47], [0.115, 0.38]], R * 0.03, shade(ROSE, 0.7), { ticks: 4, tick: R * 0.1 });
  nose(s, c, R, 0.1, shade(LINEN, 0.8));
  // yarn hair drawn up to the bun
  const black = C(0.03, 0.025, 0.03);
  const off = (u: number, v: number, o: number) => { const p = f(u, v); return V(p.x * o, c.y + (p.y - c.y) * o, p.z * o); };
  for (let i = 0; i < 25; i++) {
    const u = i < 19 ? 0.13 + i / 18 * 0.74 : -0.11 + (i - 19) * 0.044;
    const low = i >= 19 ? 0.79 : u > 0.28 && u < 0.72 ? 0.3 : 0.55;
    s.tube({ joint: b.neck }, [off(u, low, 1.04), off(u, low * 0.6 + 0.36, 1.05), off(u, 0.9, 1.05), V(0, c.y + R * 1.06, -R * 0.1)], R * 0.15, shade(black, 1 + 0.7 * (i % 2)), 5);
  }
  const bun = V(0, c.y + R * 1.3, -R * 0.12);
  s.surf({ joint: b.neck }, 12, 8, orb(R * 0.34, R * 0.34, R * 0.34, bun), black);
  for (let i = 0; i < 4; i++) s.ring({ joint: b.neck, xf: rot(0.3 * (i - 1.5), i * 1.3, 0.35 * (i - 1.5)).multiply(move(bun.x, bun.y, bun.z)) }, R * 0.25, R * 0.14, shade(black, 1 + 0.7 * (i % 2)), 14);
  for (const side of [1, -1]) {
    const d = V(side * R, R * 0.62, 0), e = bun.add(d);
    s.tube({ joint: b.neck }, [bun.subtract(d.scale(0.75)), e], R * 0.06, WOOD, 6);
    s.surf({ joint: b.neck, finish: "gloss", xf: move(e.x, e.y, e.z) }, 10, 8, orb(R * 0.16, R * 0.16, R * 0.16), s.team);
  }

  // half a pair of shears
  const rh = b.rightHand, L = 1.08 * k;
  const blade: Shape = (u, v) => {
    const w = 0.06 * k * Math.pow(1 - v, 0.55) + 0.002;
    return V(0, 0.045 * k * (1 - v * v * 0.6) - u * w * 1.7, 0.2 * k + v * (L - 0.2 * k));
  };
  s.sheet({ joint: rh, finish: "metal" }, 5, 12, blade, 0.03 * k, (u) => (u > 0.6 ? shade(STEEL, 1.3) : STEEL));
  s.tube({ joint: rh }, [V(0, 0, -0.14 * k), V(0, 0, 0), V(0, 0.01 * k, 0.14 * k), V(0, 0.015 * k, 0.24 * k)], (t) => (0.024 + 0.012 * t) * k, CHARCOAL, 8);
  s.surf({ joint: rh, finish: "metal", xf: move(0, 0.01 * k, 0.21 * k) }, 12, 6, orb(0.045 * k, 0.042 * k, 0.042 * k), BRASS);
  s.surf({ joint: rh, finish: "gloss", xf: move(0, 0.02 * k, -0.23 * k) }, 18, 7, (u, v) => {
    const g = 0.024 * k, x = 0.07 * k + Math.cos(v * TAU) * g;
    return V(Math.sin(v * TAU) * g, Math.sin(u * TAU) * x, Math.cos(u * TAU) * (x + 0.03 * k));
  }, s.team);
  s.flush();
}

/** Night nurse: a patchwork hoop at her back, quilt round her shoulders, oven mitts held out over her neighbours. */
function aegis(ctx: DesignContext): void {
  const s = new Sewing(ctx);
  const { body: b, m } = ctx;
  const k = s.k, T = m.torso, X = m.shoulderX, W = X;
  const sage = C(0.17, 0.22, 0.14);

  s.surf({ joint: b.torso }, 20, 14, turn([[0, -0.2 * T], [W * 0.95, -0.18 * T], [W * 0.95, 0.1 * T], [W * 0.98, 0.5 * T], [W * 0.95, 0.8 * T], [W * 0.6, 1.0 * T], [W * 0.22, 1.1 * T]], 1, 0.82), sage);
  // bell skirt, written hem to waist
  const drop = m.thigh + m.shin * 0.45;
  const wave = (u: number) => Math.cos(u * TAU * 8);
  const skirt = turn([[W * 1.4, -drop * 0.9], [W * 1.9, -drop], [W * 1.95, -drop * 0.97], [W * 1.65, -drop * 0.65], [W * 1.3, -drop * 0.3], [W * 1.05, 0], [W * 0.95, 0.1 * k], [0, 0.14 * k]], 1, 0.92, (u, v) => wave(u) * 0.018 * k * (1 - v));
  s.surf({ joint: b.hip }, 32, 12, skirt, (u, v) => shade(v < 0.3 ? s.team : sage, 0.72 + 0.14 * (1 + wave(u))));
  // apron with a padded heart
  const apron: Shape = (u, v) => {
    const p = skirt((u - 0.5) * (0.2 + 0.08 * (1 - v)), 0.34 + v * 0.4);
    return V(p.x * 1.04, p.y, p.z * 1.07 + 0.02 * k);
  };
  s.sheet({ joint: b.hip }, 6, 7, apron, 0.03 * k, (u, v) => (Math.min(u, 1 - u, v) < 0.07 ? shade(CREAM, 0.65) : CREAM));
  const badge = [[0, 0.86], [0.45, 0.82], [0.82, 0.8], [0.84, 0.3], [0.7, -0.3], [0.4, -0.75], [0, -1.05], [-0.4, -0.75], [-0.7, -0.3], [-0.84, 0.3], [-0.82, 0.8], [-0.45, 0.82], [0, 0.86]];
  const patch = (size: number, lift: number, rim: (u: number) => number[]): Shape => (u, v) => {
    const [x, y] = rim(u);
    const dome = Math.sqrt(Math.max(0, 1 - v ** 3));
    return apron(0.5 + x * v * size * 1.3, 0.56 + y * v * size).add(normalAt(apron, 0.5, 0.5).scale((lift + 0.035 * dome) * k));
  };
  const outline = (u: number) => curve(badge, u);
  const heart = (u: number) => {
    const a = u * TAU;
    return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15];
  };
  s.surf({ joint: b.hip }, 26, 4, patch(0.36, 0.006, outline), s.team);
  s.surf({ joint: b.hip }, 20, 4, patch(0.16, 0.034, heart), CREAM);
  for (const [hp, kn] of [[b.leftHip, b.leftKnee], [b.rightHip, b.rightKnee]] as const) {
    s.limb(hp, m.thigh, 0.07 * k, 0.075 * k, 0.07 * k, LINEN, 10);
    s.limb(kn, m.shin * 0.85, 0.072 * k, 0.075 * k, 0.062 * k, LINEN, 12);
    s.foot(kn, 0.1 * k, BROWN, shade(BROWN, 0.5));
  }
  // quilted shawl
  const sq = (u: number, v: number) => Math.sqrt(Math.abs(Math.sin(u * TAU * 5)) * Math.sin(Math.min(1, v * 1.05) * Math.PI));
  const shawl = turn([[X, 0.6 * T], [X * 1.5, 0.48 * T], [X * 1.62, 0.5 * T], [X * 1.5, 0.68 * T], [X * 1.2, 0.9 * T], [X * 0.75, 1.02 * T], [X * 0.4, 1.04 * T]], 1, 0.82, (u, v) => 0.022 * k * sq(u, v));
  s.surf({ joint: b.torso }, 40, 9, shawl, (u, v) => shade(v > 0.2 && v < 0.46 ? s.team : CREAM, 0.4 + 0.65 * sq(u, v)));
  s.button(b.torso, frame(V(0, 0.8 * T, X * 1.22), V(0, 0.35, 1)), 0.06 * k, WOOD, CREAM, 14);

  // arms and oven mitts
  const mq = quilt(3, 2);
  for (const [sh, el, ha, side] of [[b.leftShoulder, b.leftElbow, b.leftHand, -1], [b.rightShoulder, b.rightElbow, b.rightHand, 1]] as const) {
    s.limb(sh, m.upperArm, 0.09 * k, 0.085 * k, 0.07 * k, s.team);
    s.limb(el, m.foreArm, 0.072 * k, 0.075 * k, 0.06 * k, s.team);
    s.surf({ joint: ha }, 20, 11, turn([[0, -0.19 * k], [0.08 * k, -0.17 * k], [0.12 * k, -0.11 * k], [0.12 * k, -0.04 * k], [0.095 * k, 0.04 * k], [0.09 * k, 0.1 * k], [0.095 * k, 0.15 * k], [0.06 * k, 0.16 * k]], 1, 0.6, (u, v) => 0.012 * k * mq(u, v)), (u, v) => (v > 0.74 ? CREAM : shade(s.team, 0.55 + 0.5 * mq(u, v))));
    s.surf({ joint: ha, xf: rot(0, 0, side * -0.75).multiply(move(-side * 0.1 * k, 0, 0.02 * k)) }, 12, 8, orb(0.05 * k, 0.095 * k, 0.05 * k), s.team);
  }

  const R = 0.2 * k;
  const { f, c } = dollHead(s, R);
  for (const side of [1, -1]) {
    brow(s, f, [[0.04 * side, 0.66], [0.08 * side, 0.69], [0.125 * side, 0.665]], R * 0.04, BROWN);
  }
  cheeks(s, f, R, 0.12, 0.43, R * 0.2);
  lids(s, f, R, [[0.035, 0.56], [0.06, 0.515], [0.09, 0.51], [0.125, 0.555]], R * 0.055);
  s.thread({ joint: b.neck }, f, [[-0.07, 0.4], [-0.03, 0.355], [0.03, 0.355], [0.07, 0.4]], R * 0.05, shade(ROSE, 0.6));
  nose(s, c, R, 0.09, shade(LINEN, 0.8));
  // curls and mob cap
  for (let i = 0; i < 9; i++) {
    const p = f(-0.17 + i / 8 * 0.34, 0.79);
    s.surf({ joint: b.neck, xf: move(p.x, p.y, p.z) }, 10, 7, orb(R * 0.15, R * 0.14, R * 0.15), shade(BROWN, 1.6 + 0.4 * (i % 2)));
  }
  const cap = rot(-0.42, 0, 0).multiply(move(0, c.y, 0));
  s.surf({ joint: b.neck, xf: cap }, 18, 7, turn([[R * 1.06, R * 0.12], [R * 1.3, R * 0.3], [R * 1.36, R * 0.62], [R * 1.15, R], [R * 0.6, R * 1.25], [0, R * 1.3]], 1, 1, (u, v) => R * 0.05 * Math.cos(u * TAU * 9) * (1 - v)), CREAM);
  s.surf({ joint: b.neck, xf: cap }, 48, 4, (u, v) => {
    const w = Math.sin(v * Math.PI), r = R * (1.05 + 0.4 * w);
    return V(Math.sin(u * TAU) * r, R * (0.2 + 0.07 * Math.cos(u * TAU * 12) * w + (v - 0.5) * 0.1), Math.cos(u * TAU) * r);
  }, (u) => shade(CREAM, 0.8 + 0.2 * Math.cos(u * TAU * 12)));
  s.ring({ joint: b.neck, xf: move(0, R * 0.3, 0).multiply(cap) }, R * 1.14, R * 0.1, s.team, 24);

  // embroidery hoop at her back, pieced like a plate quilt
  const HR = 0.52 * k, hy = T * 1.12, hz = -0.3 * k;
  const hoop = rot(Math.PI / 2, 0, 0).multiply(move(0, hy, hz));
  const puff = (u: number, v: number) => Math.sqrt(Math.abs(Math.sin(u * Math.PI * 12)) * Math.sin(v * Math.PI));
  for (const face of [1, -1]) {
    // each face is a thin closed shell: out along the front, back along the mid plane
    s.surf({ joint: b.torso, xf: hoop }, 48, 5, (u, v) => {
      const r = HR * (v < 0.67 ? 0.3 + 0.7 * v * 1.5 : 1 - (v - 0.667) * 2.1);
      return V(Math.sin(u * TAU) * r, v > 0.67 ? 0 : face * (0.012 + 0.035 * puff(u, v * 1.5)) * k, Math.cos(u * TAU) * r);
    }, (u, v) => shade(Math.floor(u * 12 + 0.001) % 2 ? CREAM : s.team, v > 0.67 ? 1 : 0.2 + 0.85 * puff(u, v * 1.5)));
  }
  s.surf({ joint: b.torso, xf: hoop }, 16, 7, orb(HR * 0.36, 0.06 * k, HR * 0.36), CREAM);
  s.button(b.torso, frame(V(0, hy, hz - 0.055 * k), V(0, 0, -1)), HR * 0.22, WOOD, s.team, 16);
  s.ring({ joint: b.torso, xf: hoop }, HR, 0.036 * k, s.team, 30);
  s.surf({ joint: b.torso, finish: "metal", xf: move(0, hy + HR + 0.05 * k, hz) }, 10, 8, orb(0.035 * k, 0.07 * k, 0.035 * k), BRASS);
  s.flush();
}

const style: ArtStyle = {
  name: "Stitched cloth",
  units: {
    "medieval.knight": { proportions: { scale: 1.25, bulk: 1.3, legLength: 0.95, headSize: 1.1 }, build: knight },
    "medieval.squire": { proportions: { scale: 1.0, bulk: 1.0, headSize: 1.2, legLength: 0.9, torsoLength: 0.92 }, build: squire },
    "dynasty.samurai": { proportions: { scale: 1.08, bulk: 0.95, headSize: 1.1 }, build: samurai },
    "good.celestial_aegis": { proportions: { scale: 1.2, bulk: 0.95, headSize: 1.1, legLength: 1.1 }, build: aegis },
  },
};
export default style;
