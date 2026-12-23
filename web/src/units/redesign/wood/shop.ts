import { Color3, Matrix, Mesh, Quaternion, Vector3, VertexData, TransformNode, type Material } from "@babylonjs/core";
import { withOwnRandom } from "../../../physics/random";
import { WOOD_AT, cutsWood, woodAt } from "../../../render/wood";
import type { ArtStyle, DesignContext } from "../kit";

// "Turned wood": a carved battle set. Everything is lathe work on pegs and balls, with enamel dipped over bare timber
// and faces laid on as thin inlays that follow the surface they sit on.

export type Pt = [number, number];
export interface Geo { p: number[]; i: number[]; c?: number[] }

export const DEG = Math.PI / 180;

// ---- geometry ---------------------------------------------------------------------------------------------------

/** A turned outline: [height, radius] bottom to top. Interpolates radius squared, so a 0 at either end closes round. */
export class Profile {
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

export function grid(rows: Vector3[][], wrap: boolean): Geo {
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
export function facing(g: Geo, ref: (x: number, y: number, z: number) => [number, number, number]): Geo {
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
export function grained(g: Geo, amount: number): Geo {
  g.c = [];
  for (let q = 0; q < g.p.length; q += 3) {
    const a = Math.atan2(g.p[q], g.p[q + 2]), y = g.p[q + 1] * 14;
    const v = Math.sin(a * 5 + Math.sin(y) * 0.7) * 0.5 + Math.sin(a * 9 + y * 0.6 + 1.7) * 0.3 + Math.sin(y * 1.9 + a) * 0.2;
    const f = 1 - amount * (0.5 + 0.5 * v);
    g.c.push(f, f * (1 - amount * 0.12), f * (1 - amount * 0.25), 1);
  }
  return g;
}

export const ring = (r: number, y: number, seg: number): Vector3[] =>
  Array.from({ length: seg }, (_, j) => { const a = (j / seg) * Math.PI * 2; return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r); });

/** Drops the rows a straight run already covers */
export function thin(p: Pt[]): Pt[] {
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

export function turn(f: Profile, seg = 18, n = 3): Geo {
  const rows = thin(f.rows(n).map((y): Pt => [y, f.r(y)])).map(([y, r]) => ring(r, y, seg));
  // the caps get their own ring of vertices so the rim stays crisp
  if (f.r(f.lo) > 0) rows.unshift(ring(0, f.lo, seg), ring(f.r(f.lo), f.lo, seg));
  if (f.r(f.hi) > 0) rows.push(ring(f.r(f.hi), f.hi, seg), ring(0, f.hi, seg));
  return facing(grid(rows, true), (x, _y, z) => [x, 0, z]);
}

/** A skin of paint, leather or brass over a turned part, between two edges that may wander round it */
export function coat(f: Profile, lo: (a: number) => number, hi: (a: number) => number, off: number, seg = 24, n = 8): Geo {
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

export function ballGeo(r: number, seg = 12): Geo {
  return turn(new Profile([[-r, 0], [0, r], [r, 0]]), seg, 4);
}

export function tube(path: Vector3[], radius: (t: number) => number, seg = 8, steps = 0): Geo {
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

export const line = (a: Vector3, b: Vector3): Vector3[] => [a, b];

/** A slab cut to an outline (seen from the front, +Z), with rounded edges and an optional bow */
export function plate(outline: Pt[], thick: number, edge: number, bow: (x: number, y: number) => number = () => 0): Geo {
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

export function spline(pts: number[][], steps: number): number[][] {
  const out: number[][] = [], n = pts.length - 1;
  for (let s = 0; s <= steps; s++) {
    const u = (s / steps) * n, j = Math.min(n - 1, Math.floor(u)), t = u - j;
    const a = pts[Math.max(0, j - 1)], b = pts[j], c = pts[j + 1], d = pts[Math.min(n, j + 2)];
    out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
  }
  return out;
}

export const onSurface = (f: Profile, x: number, y: number, off: number, rx: number): Vector3 => {
  const a = x / rx, r = f.r(y) + off;
  return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
};

/** An inlaid brush stroke on a turned surface; x runs round the part (0 = front), y up it */
export function stroke(f: Profile, pts: Pt[], width: (t: number) => number, off: number, rx: number, steps = 14): Geo {
  const mid = spline(pts, steps);
  const rows = mid.map((c, j) => {
    const a = mid[Math.max(0, j - 1)], b = mid[Math.min(steps, j + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = width(j / steps) / 2;
    return [-1, -0.33, 0.33, 1].map((s) => onSurface(f, c[0] - (dy / l) * w * s, c[1] + (dx / l) * w * s, off, rx));
  });
  return facing(grid(rows, false), (x, _y, z) => [x, 0, z]);
}

export function blob(f: Profile, x: number, y: number, w: number, h: number, off: number, rx: number, jag = 0, seed = 1): Geo {
  const seg = 16;
  const rows = [0, 0.5, 1].map((s) => Array.from({ length: seg }, (_, j) => {
    const a = (j / seg) * Math.PI * 2, e = s * (1 + jag * Math.sin(a * 3 + seed) + jag * 0.6 * Math.sin(a * 7 + seed * 2.3));
    return onSurface(f, x + Math.cos(a) * w * e, y + Math.sin(a) * h * e, off, rx);
  }));
  return facing(grid(rows, true), (px, _y, z) => [px, 0, z]);
}

export const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): Matrix =>
  Matrix.Scaling(sx, sy, sz).multiply(Matrix.RotationZ(rz)).multiply(Matrix.RotationX(rx)).multiply(Matrix.RotationY(ry)).multiply(Matrix.Translation(x, y, z));
/** Lays something built up +Y along the hand's +Z, rolled about its own length */
export const held = (y: number, z: number, roll = 0): Matrix => Matrix.RotationY(roll).multiply(Matrix.RotationX(Math.PI / 2)).multiply(Matrix.Translation(0, y, z));

// ---- workshop ---------------------------------------------------------------------------------------------------

export interface Stain { mat: Material; grain: number }
/** `from`: the joint a moving part's pieces were on before the part moved out onto `joint` */
export interface Bucket { joint: TransformNode; from?: TransformNode; mat: Material; p: number[]; n: number[]; i: number[]; c: number[]; w: number[]; thrown?: Matrix }

/** Collects parts by joint and material and hands each group over as one mesh */
// (?parts=merged builds every unit that way, to compare a battle against)
let partsMerged = new URLSearchParams(globalThis.location?.search ?? "").get("parts") === "merged";
/** Units whose held things stay on the hand itself: with them split out the Present Elf fights another battle (parts-same.mjs), why not yet found */
const HOLDS_ON = /present_elf$/;
const noGear = new URLSearchParams(globalThis.location?.search ?? "").get("parts") === "nogear";
/**
 * Builds with every moving part (Workshop.part) left in its joint's pieces. The collision shapes are fitted to a copy built this way
 * (physics/unitShapes.ts), so moving a wheel or a scarf onto a part of its own changes what is drawn and not what is fought with.
 */
export function withPartsMerged<T>(build: () => T): T {
  const before = partsMerged;
  partsMerged = true;
  try { return build(); } finally { partsMerged = before; }
}

/**
 * A lance built on the old look's own node, which the animator couches: `grip` is where in that node's space the fist belongs. The node turns about the old lance's
 * grip, which lies off a design's fist, and a limp arm leaves it no turn at all, so each drawn frame sets this one in the fist (render/unitLife.ts), standing in a
 * limp hand as it was built to. The node itself stays where the battle has it: a missile may meet the lance (physics/hits.ts).
 */
export function heldAt(node: TransformNode, grip: Vector3): void {
  node.metadata = { ...(node.metadata ?? {}), grip: { at: grip, turn: Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z) } };
}

export class Workshop {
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
  /** a warm lamp glow, for flames and lit glass */
  readonly flame: Stain;
  private readonly buckets = new Map<string, Bucket>();
  /** Whether its parts carry where in their log they lie (render/wood.ts), and how many it has cut */
  private readonly _cuts: boolean;
  private _parts = 0;

  constructor(readonly ctx: DesignContext) {
    this.u = ctx.m.s;
    this._cuts = cutsWood(ctx.scene);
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
    this.flame = { mat: ctx.mat("wood", c(1, 0.62, 0.16), { roughness: 0.3, emissive: c(1, 0.5, 0.1) }), grain: 0 };
  }

  private _thrown: { hand: TransformNode; grip: Matrix } | null = null;
  /**
   * What he throws. The parts `build` puts on `hand` are kept as meshes of their own (tagged metadata.thrown), built up +Y in the thing's own
   * space and set in the hand by `grip`: at the let-go they are hidden and a copy of them flies as the missile, its +Y along the flight
   * (ProjectileSystem._buildHeldMissile), and they are back in the fist at the next windup. Without this the missile was a copy of the old
   * look's prop, which a design hides: nothing flew but the white streak, and the design's spear never left the hand.
   */
  thrown(hand: TransformNode, grip: Matrix, build: () => void): void {
    this._thrown = { hand, grip };
    try { build(); } finally { this._thrown = null; }
  }

  private _held: { hand: TransformNode; frame: Matrix } | null = null;
  /** What `build` puts on `hand` is built in the thing's own space and set in the hand by `frame` (a bow stood up in the fist that holds it out) */
  held(hand: TransformNode, frame: Matrix, build: () => void): void {
    const before = this._held;
    this._held = { hand, frame };
    try { build(); } finally { this._held = before; }
  }

  private _part: { joint: TransformNode; node: TransformNode; inv: Matrix } | null = null;
  /**
   * A part that moves on its own when the unit is drawn (render/unitLife.ts): a wheel that turns with the ground covered ({ radius } m),
   * cloth, a plume or a tail lifted by the unit's speed and sprung ("sway": hangs { droop } rad low at rest, rises { give } rad per m/s up
   * to { limit } rad; { side } -1/1 splays it as it swings; a cape hanging down the back has droop 0 and billows out), painted eyes
   * that blink, start wide at a blow and shut in death ("eyes": squashed and stretched up and down about the pivot's height), or a wing
   * ("wing", rooted at the pivot, on the { side } it is) that beats while the man flies.
   * What `build` puts on `joint` goes on a node of the part's own at `pivot` (the axle, the hem's top), in the same joint coordinates as
   * before, so a design moves a part out by wrapping the lines that draw it. A wheel turns about the joint's X.
   */
  part(joint: TransformNode, kind: "wheel" | "sway" | "eyes" | "wing", pivot: Vector3, data: { radius?: number; give?: number; limit?: number; side?: number; droop?: number }, build: () => void): TransformNode {
    // The copy the collision shapes are fitted to keeps the part in its joint's own pieces, as it was drawn before it moved
    if (partsMerged) { build(); return joint; }
    const node = new TransformNode(`life_${kind}`, this.ctx.scene);
    node.parent = joint;
    node.position.copyFrom(pivot);
    node.metadata = { life: kind, ...data };
    const before = this._part;
    this._part = { joint, node, inv: Matrix.Translation(-pivot.x, -pivot.y, -pivot.z) };
    try { build(); } finally { this._part = before; }
    return node;
  }

  private _inFist = false;
  private _fists = new Set<TransformNode>();
  private _gear = new Map<TransformNode, TransformNode>();
  /** The node that carries what `hand` holds (render/unitLife.ts lets it go when the man dies) */
  private gearOf(hand: TransformNode): TransformNode {
    let node = this._gear.get(hand);
    if (!node) {
      node = new TransformNode("life_gear", this.ctx.scene);
      node.parent = hand;
      node.metadata = { life: "gear" };
      this._gear.set(hand, node);
    }
    return node;
  }

  put(joint: TransformNode, s: Stain, g: Geo, m?: Matrix): void {
    if (this._held && this._held.hand === joint) m = m ? m.multiply(this._held.frame) : this._held.frame;
    const thrown = this._thrown && this._thrown.hand === joint ? this._thrown.grip : undefined;
    const from = joint;
    if (this._part && this._part.joint === joint) { m = m ? m.multiply(this._part.inv) : this._part.inv; joint = this._part.node; }
    // What a hand holds besides its own fist goes on a node of its own, which lets go of it when the man dies
    else if (!partsMerged && !noGear && !HOLDS_ON.test(this.ctx.unitId) && !this._inFist && !thrown && (joint === this.ctx.body.leftHand || joint === this.ctx.body.rightHand)) joint = this.gearOf(joint);
    // where the shader draws the rings, the streaks on the vertices only vary its tone
    if (s.grain) grained(g, this._cuts ? s.grain * 0.4 : s.grain);
    const key = `${joint.uniqueId}:${s.mat.uniqueId}${thrown ? ":thrown" : ""}`;
    let b = this.buckets.get(key);
    if (!b) this.buckets.set(key, (b = { joint, from: from === joint ? undefined : from, mat: s.mat, p: [], n: [], i: [], c: [], w: [], thrown }));
    if (this._cuts) woodAt(g.p, ++this._parts, 0.1, 0.016, 0.12, b.w);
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
    const was = this._inFist;
    this._inFist = true;
    this._fists.add(hand);
    try {
      this.put(hand, s, turn(new Profile([[-1.0, 0], [-0.55, 0.86], [0, 1], [0.6, 0.84], [0.95, 0.5], [1.15, 0.52], [1.3, 0.62], [1.5, 0.6]], r), 10, 2));
      this.ball(hand, s, r * 0.42, -side * r * 0.62, r * 0.1, r * 0.72, 8);
    } finally { this._inFist = was; }
  }

  clog(knee: TransformNode, w: number, len: number, h: number, s: Stain, sole: Stain): void {
    const y = -this.ctx.m.shin;
    this.put(knee, s, turn(new Profile([[0.12, 1], [0.35, 0.98], [0.75, 0.7], [1, 0]]), 12, 2), at(0, y, len * 0.22, 0, 0, 0, w, h, len));
    this.put(knee, sole, turn(new Profile([[0, 0.98], [0.06, 1.06], [0.2, 1.06], [0.24, 1]]), 14, 1), at(0, y, len * 0.22, 0, 0, 0, w, h, len));
  }

  finish(): void {
    let tris = 0;
    // A hand drawn without fist() has no fist to leave behind: what was put on it stays on it
    for (const [hand, node] of this._gear) {
      if (this._fists.has(hand)) continue;
      for (const b of this.buckets.values()) if (b.joint === node) { b.joint = hand; b.from = undefined; }
      node.dispose();
    }
    // The order a hand's pieces were first put on it, by material, as when its fist and what it holds were one piece: the animator
    // measures a drawn weapon over them in that order (proceduralAnimation _measureDrawnWeapon)
    const hands = new Set<TransformNode>([this.ctx.body.leftHand, this.ctx.body.rightHand]);
    const first = new Map<string, number>();
    let index = 0;
    for (const b of this.buckets.values()) {
      const slot = `${(b.from ?? b.joint).uniqueId}:${b.mat.uniqueId}${b.thrown ? ":thrown" : ""}`;
      if (!first.has(slot)) first.set(slot, index);
      index++;
    }
    const kept = new Set<string>();
    for (const b of this.buckets.values()) if (!b.from && !b.thrown) kept.add(`${b.joint.uniqueId}:${b.mat.uniqueId}`);
    for (const b of this.buckets.values()) {
      const make = () => {
        const made = new Mesh("wood", this.ctx.scene);
        const d = new VertexData();
        d.positions = b.p; d.normals = b.n; d.indices = b.i; d.colors = b.c;
        d.applyToMesh(made);
        if (b.w.length) made.setVerticesData(WOOD_AT, b.w, false, 3);
        return made;
      };
      // Babylon names each new geometry from Math.random. A moving part's mesh is an extra one where the joint it came off still has a
      // piece in that material: made on a generator of its own, so a unit takes as many of the battle's random numbers as it did before
      // the part moved out
      // (the first part off a joint with no piece left in that material stands for the one mesh there was)
      const was = b.from && !b.thrown ? `${b.from.uniqueId}:${b.mat.uniqueId}` : "";
      const mesh = was && kept.has(was) ? withOwnRandom(make) : make();
      if (was) kept.add(was);
      this.ctx.add(mesh, b.joint, b.mat);
      const hand = b.from ?? b.joint;
      if (hands.has(hand)) mesh.metadata = { ...(mesh.metadata ?? {}), handOrder: first.get(`${hand.uniqueId}:${b.mat.uniqueId}${b.thrown ? ":thrown" : ""}`)! * 2 + (b.from ? 1 : 0) };
      if (b.thrown) {
        const q = new Quaternion();
        b.thrown.decompose(mesh.scaling, q, mesh.position);
        mesh.rotationQuaternion = q;
        mesh.metadata = { ...(mesh.metadata ?? {}), thrown: true };
      }
      tris += b.i.length / 3;
    }
  }
}

export const k = (v: number) => () => v;
/** Fat in the middle, thin at both ends */
export const leaf = (w: number) => (t: number) => w * (0.12 + 0.88 * Math.sin(t * Math.PI));
/** Fat at the start, thin at the end */
export const tail = (w: number) => (t: number) => w * (1 - t * 0.9) * (0.5 + 0.5 * Math.min(1, t * 8));

export const roundRect = (w: number, h: number, r: number, seg = 5): Pt[] => {
  const out: Pt[] = [];
  for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]] as const) {
    for (let j = 0; j <= seg; j++) { const a = (a0 + (j / seg) * 90) * DEG; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  }
  return out;
};
/** A door with a shallow arched head */
export const archDoor = (w: number, h: number, rise: number): Pt[] => {
  const out: Pt[] = [[w / 2, 0], [w / 2, -h / 4], [w / 2, -h / 2], [w / 4, -h / 2], [0, -h / 2], [-w / 4, -h / 2], [-w / 2, -h / 2], [-w / 2, -h / 4], [-w / 2, 0]];
  for (let j = 0; j <= 12; j++) { const t = -1 + j / 6; out.push([(t * w) / 2, h / 2 - rise * t * t]); }
  return out;
};

export function sides(ctx: DesignContext) {
  const b = ctx.body;
  return [
    { sh: b.leftShoulder, el: b.leftElbow, ha: b.leftHand, hp: b.leftHip, kn: b.leftKnee, sx: Math.sign(b.leftShoulder.position.x) || -1 },
    { sh: b.rightShoulder, el: b.rightElbow, ha: b.rightHand, hp: b.rightHip, kn: b.rightKnee, sx: Math.sign(b.rightShoulder.position.x) || 1 },
  ];
}

