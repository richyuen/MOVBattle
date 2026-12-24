// The title, in the game's own world: the name in letters scroll-sawn out of thick maple and enamelled in the two sides' colours, dropped one after
// another onto the lawn, the lens down in the grass before them; then a cannon shot scatters them, and the camera cranes up to the table through the
// smoke. It is staged from whichever side is lit and has nothing standing in the way. Any click or key hurries it along. Drawn only, and only for a
// player: a capture script or anything that loads a map ends it at once (main.ts dismissTitleIntro).

import type { Scene } from "@babylonjs/core/scene";
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateSphereVertexData } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import type { Material } from "@babylonjs/core/Materials/material";
import { groundHeightAt, markStatic } from "../map/terrain";
import { rgb, SetShop } from "../map/redesign/wood/set";
import { seededRandom, withOwnRandom } from "../physics/random";
import { WOOD_AT, cutsWood, woodAt } from "./wood";
import { OPENING } from "../ui/openingView";

// ---- the letters: each a shape 1 high standing on 0, given by how far a point lies outside its outline -------------------------------------------

type Shape = (x: number, y: number) => number;
const bar = (ax: number, ay: number, bx: number, by: number, w = 0.27): Shape => {
  const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, mx = (ax + bx) / 2, my = (ay + by) / 2;
  return (x, y) => {
    const u = Math.abs(dx * (x - mx) + dy * (y - my)) - l / 2, v = Math.abs(-dy * (x - mx) + dx * (y - my)) - w / 2;
    return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0);
  };
};
const pad = (cx: number, cy: number, hx: number, hy: number, r: number): Shape => (x, y) => {
  const u = Math.abs(x - cx) - hx + r, v = Math.abs(y - cy) - hy + r;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
};
const all = (...f: Shape[]): Shape => (x, y) => { let d = Infinity; for (const g of f) d = Math.min(d, g(x, y)); return d; };
const less = (f: Shape, ...holes: Shape[]): Shape => (x, y) => { let d = f(x, y); for (const g of holes) d = Math.max(d, -g(x, y)); return d; };
const above = (h: number, f: Shape): Shape => (x, y) => Math.max(f(x, y), h - y);
const sawn = (f: Shape): Shape => (x, y) => Math.max(f(x, y), y - 1, -y);
const STEM = bar(0.135, 0, 0.135, 1);

const LETTERS: Record<string, { w: number; shape: Shape }> = {
  M: { w: 1.1, shape: sawn(all(bar(0.14, -0.1, 0.14, 1.1), bar(0.96, -0.1, 0.96, 1.1), above(0.2, all(bar(0.11, 1.05, 0.6, 0.1, 0.27), bar(0.99, 1.05, 0.5, 0.1, 0.27))))) },
  O: { w: 0.96, shape: less(pad(0.48, 0.5, 0.48, 0.5, 0.45), pad(0.48, 0.5, 0.2, 0.235, 0.19)) },
  V: { w: 1.0, shape: sawn(all(bar(0.13, 1.1, 0.5, -0.04), bar(0.87, 1.1, 0.5, -0.04))) },
  B: { w: 0.78, shape: less(all(STEM, pad(0.36, 0.73, 0.36, 0.27, 0.22), pad(0.39, 0.29, 0.39, 0.29, 0.25)), pad(0.38, 0.735, 0.1, 0.07, 0.05), pad(0.4, 0.29, 0.12, 0.085, 0.06)) },
  A: { w: 1.02, shape: sawn(all(bar(0.51, 1.12, 0.12, -0.1), bar(0.51, 1.12, 0.9, -0.1), bar(0.27, 0.26, 0.75, 0.26, 0.19))) },
  T: { w: 0.82, shape: all(bar(0, 0.865, 0.82, 0.865), bar(0.41, 0, 0.41, 0.9)) },
  L: { w: 0.66, shape: all(STEM, bar(0, 0.135, 0.66, 0.135)) },
  E: { w: 0.68, shape: all(STEM, bar(0, 0.865, 0.68, 0.865), bar(0, 0.5, 0.6, 0.5, 0.22), bar(0, 0.135, 0.68, 0.135)) },
};

/** How thick the board is, how much its edges are rounded over, and how fine the saw follows the line, for a letter 1 high */
const THICK = 0.34, ROUND = 0.04, CELL = 0.022;

interface Cut { p: number[]; n: number[]; i: number[] }

/** Saws a letter out: its two painted faces with the paint run a little over the edge, and its bare sides */
function saw(shape: Shape, width: number): { face: Cut; side: Cut } {
  const face: Cut = { p: [], n: [], i: [] }, side: Cut = { p: [], n: [], i: [] };
  const nx = Math.ceil((width + 0.08) / CELL), ny = Math.ceil(1.08 / CELL), at = (i: number, j: number): [number, number] => [-0.04 + i * CELL, -0.04 + j * CELL];
  // the flat of the face ends where the rounding begins, so the outline is followed that far in
  const v = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [x, y] = at(i, j); v[j * (nx + 1) + i] = shape(x, y) + ROUND; }
  const tri = (c: Cut, a: number, b: number, d: number): void => {
    const P = c.p, ax = P[a * 3] - P[b * 3], ay = P[a * 3 + 1] - P[b * 3 + 1], az = P[a * 3 + 2] - P[b * 3 + 2], dx = P[d * 3] - P[b * 3], dy = P[d * 3 + 1] - P[b * 3 + 1], dz = P[d * 3 + 2] - P[b * 3 + 2];
    const s = (ay * dz - az * dy) * c.n[a * 3] + (az * dx - ax * dz) * c.n[a * 3 + 1] + (ax * dy - ay * dx) * c.n[a * 3 + 2];
    if (s >= 0) c.i.push(a, b, d); else c.i.push(a, d, b);
  };
  const add = (c: Cut, x: number, y: number, z: number, n: [number, number, number]): number => { c.p.push(x, y, z); c.n.push(...n); return c.p.length / 3 - 1; };
  const h = THICK / 2, steps = 6;
  const outward = (x: number, y: number): [number, number] => {
    const e = 0.004, gx = shape(x + e, y) - shape(x - e, y), gy = shape(x, y + e) - shape(x, y - e), l = Math.hypot(gx, gy) || 1;
    return [gx / l, gy / l];
  };
  // the section round the edge, front to back: how far out, how far back, and which way it looks; painted as far as `inked`
  const ring: Array<{ out: number; z: number; o: number; f: number }> = [];
  for (let k = 0; k <= steps; k++) { const a = (k / steps) * (Math.PI / 2); ring.push({ out: ROUND * Math.sin(a), z: -h + ROUND - ROUND * Math.cos(a), o: Math.sin(a), f: -Math.cos(a) }); }
  for (let k = steps; k >= 0; k--) { const r = ring[k]; ring.push({ out: r.out, z: -r.z, o: r.o, f: -r.f }); }
  const inked = 3;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c: Array<[number, number, number]> = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [...at(a, b), v[b * (nx + 1) + a]]);
    if (c.every((q) => q[2] >= 0)) continue;
    const poly: Array<[number, number]> = [];
    let edge: [number, number] | null = null;
    const edges: Array<[[number, number], [number, number]]> = [];
    for (let k = 0; k < 4; k++) {
      const a = c[k], b = c[(k + 1) % 4];
      if (a[2] < 0) poly.push([a[0], a[1]]);
      if (a[2] < 0 !== b[2] < 0) {
        const t = a[2] / (a[2] - b[2]), q: [number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        poly.push(q);
        if (a[2] < 0) edge = q; else if (edge) { edges.push([edge, q]); edge = null; } else edge = q;
      }
    }
    // the walk may begin outside the letter: then the way in was seen before the way out
    if (edge && edges.length === 0) { const q = poly.filter((s) => s !== edge && !c.some((k) => k[0] === s[0] && k[1] === s[1])); if (q.length) edges.push([edge, q[0]]); }
    for (const z of [-h, h]) {
      const first = face.p.length / 3, n: [number, number, number] = [0, 0, Math.sign(z)];
      for (const [x, y] of poly) add(face, x, y, z, n);
      for (let k = 1; k + 1 < poly.length; k++) tri(face, first, first + k, first + k + 1);
    }
    for (const [a, b] of edges) {
      const na = outward(...a), nb = outward(...b);
      for (let k = 0; k + 1 < ring.length; k++) {
        const r = ring[k], s = ring[k + 1], paint = k < inked || k >= ring.length - 1 - inked, on = paint ? face : side;
        const v0 = add(on, a[0] + na[0] * r.out, a[1] + na[1] * r.out, r.z, [na[0] * r.o, na[1] * r.o, r.f]), v1 = add(on, b[0] + nb[0] * r.out, b[1] + nb[1] * r.out, r.z, [nb[0] * r.o, nb[1] * r.o, r.f]);
        const v2 = add(on, a[0] + na[0] * s.out, a[1] + na[1] * s.out, s.z, [na[0] * s.o, na[1] * s.o, s.f]), v3 = add(on, b[0] + nb[0] * s.out, b[1] + nb[1] * s.out, s.z, [nb[0] * s.o, nb[1] * s.o, s.f]);
        tri(on, v0, v1, v2); tri(on, v1, v3, v2);
      }
    }
  }
  return { face, side };
}

// ---- the scene -----------------------------------------------------------------------------------------------------------------------------------

/** The lower word stands this high; the upper is as wide as it, so taller. Gaps are for a letter 1 high. */
const TALL = 2.5, GAP = 0.085;
/** Seconds: the first letter let go, each after the one before, how long it falls; when the shot is fired and when it strikes; how long the camera then takes home */
const DROP = 0.2, NEXT = 0.09, FALL = 0.42, SHOT = 2.35, STRIKE = 2.72, CRANE = 2.5;
const GRAVITY = 15;

export interface TitleCues {
  /** A puff of wool where a letter lands, or goes */
  puff(x: number, y: number, z: number, size: number): void;
  blast(x: number, y: number, z: number, size: number): void;
  /** The grass blown flat round it */
  gust(x: number, z: number, r: number): void;
  cast(meshes: Mesh[]): void;
  uncast(meshes: Mesh[]): void;
}

/** Where it is staged: which way the lamp lies along the ground, what stands on the field, and how high the grass (none: 0) */
export interface TitleStage { lamp: { x: number; z: number }; solids: Array<{ x: number; z: number; r: number }>; grass: number }
/** The camera's drift round the letters while they fall, radians from its bearing: from, to */
const DRIFT = [0.13, -0.07];
/**
 * The title is framed alike in every window, for the page opens on a still of its first frame (ui/opening.webp, taken this many times as wide as high by
 * loop/scripts/opening-still.mjs): a narrower window sees less at the sides, and the letters are cut smaller to go into it.
 */
export const STILL_ASPECT = 2.35;

/** Where the painted panel behind the set (set.ts `backdrop`) ends, on the ground */
function panelEnds(scene: Scene): Array<{ x: number; z: number }> {
  const p = scene.meshes.find((m) => m.name.endsWith("_backdrop") && m.isEnabled())?.getVerticesData("position");
  return p ? [{ x: p[0], z: p[2] }, { x: p[p.length - 3], z: p[p.length - 1] }] : [];
}

interface Letter {
  node: TransformNode; meshes: Mesh[]; x: number; y: number; w: number; tall: number; at: number; landed: boolean; gone: boolean;
  /** how the shot throws it: metres and radians a second, and when it goes */
  v: [number, number, number]; spin: [number, number, number]; ends: number;
}

const ease = (u: number): number => { const t = Math.min(1, Math.max(0, u)); return t * t * t * (t * (t * 6 - 15) + 10); };
const TAU = Math.PI * 2;

export class Title {
  private readonly _letters: Letter[] = [];
  private readonly _home: { alpha: number; beta: number; radius: number; x: number; y: number; z: number };
  private readonly _limits: { lowerB: number | null; upperB: number | null; lowerR: number | null; upperR: number | null };
  private readonly _wide: number;
  private readonly _high: number;
  /** The camera's bearing from the letters */
  private readonly _side: number;
  private readonly _ground: number;
  private readonly _grass: number;
  private readonly _root: TransformNode;
  private readonly _ball: Mesh;
  private readonly _mats: Array<{ dispose(): void }> = [];
  private _t = -1;
  private _pace = 1;
  private _struck = false;
  over = false;

  constructor(scene: Scene, private readonly _camera: ArcRotateCamera, private readonly _cues: TitleCues, stage: TitleStage) {
    const c = _camera;
    this._home = { alpha: c.alpha, beta: c.beta, radius: c.radius, x: c.target.x, y: c.target.y, z: c.target.z };
    this._limits = { lowerB: c.lowerBetaLimit, upperB: c.upperBetaLimit, lowerR: c.lowerRadiusLimit, upperR: c.upperRadiusLimit };
    const wide = (word: string): number => [...word].reduce((s, l) => s + LETTERS[l].w, 0) + (word.length - 1) * GAP;
    const low = TALL, up = (TALL * wide("BATTLE")) / wide("MOV");
    this._wide = wide("BATTLE") * low;
    this._high = low + up;
    this._side = this._stage(stage, panelEnds(scene));
    const rand = seededRandom(0x717e);
    let ball: Mesh | null = null;
    this._root = new TransformNode("title", scene);
    // built facing -z, then turned to face the camera
    this._root.rotation.y = -this._side - Math.PI / 2;
    this._ground = groundHeightAt(0, 0);
    this._grass = stage.grass;
    withOwnRandom(() => {
      const shop = new SetShop(scene, "title");
      const enamel = [shop.paint("red", rgb(0.95, 0.13, 0.08), { rough: 0.2, glow: 0.05, wood: 0.22 }), shop.paint("blue", rgb(0.1, 0.33, 0.95), { rough: 0.2, glow: 0.05, wood: 0.22 })];
      const maple = shop.paint("maple", rgb(1, 0.78, 0.46), { rough: 0.4, glow: 0.05, wood: 1 }), iron = shop.paint("iron", rgb(0.1, 0.09, 0.09), { rough: 0.25, glow: 0, wood: 0 });
      this._mats.push(...enamel.map((p) => p.mat), maple.mat, iron.mat);
      const cuts = new Map<string, ReturnType<typeof saw>>();
      let n = 0;
      // the long word lands first, then the short one on top of it
      for (const [word, base, tall, paint] of [["BATTLE", 0, low, enamel[1]], ["MOV", low, up, enamel[0]]] as const) {
        let x = (-wide(word) / 2) * tall;
        for (const l of word) {
          const { w, shape } = LETTERS[l];
          let cut = cuts.get(l);
          if (!cut) cuts.set(l, (cut = saw(shape, w)));
          const node = new TransformNode(`title${n}`, scene), meshes: Mesh[] = [];
          node.parent = this._root;
          node.ignoreNonUniformScaling = true; // a squash as it lands would have another shader built there and then
          for (const [part, coat] of [[cut.face, paint], [cut.side, maple]] as const) {
            // about the letter's own middle, so it turns about that as it flies; both words of one board, so as thick as each other
            const p = part.p.map((q, k) => (k % 3 === 0 ? (q - w / 2) * tall : k % 3 === 1 ? (q - 0.5) * tall : q * low));
            meshes.push(this._mesh(scene, `title${n}`, p, part.n, part.i, coat.mat, n * 7 + 3, node));
          }
          const cx = x + (w / 2) * tall, cy = base + tall / 2;
          const out = Math.atan2(cy - low * 0.7, cx || 0.01), hard = 8 + rand() * 4;
          this._letters.push({
            node, meshes, x: cx, y: cy, w: w * tall, tall, at: DROP + n * NEXT, landed: false, gone: false,
            v: [Math.cos(out) * hard * 0.9, 6 + Math.max(0, Math.sin(out)) * hard * 0.55 + rand() * 2.5, 5 + rand() * 6],
            spin: [(rand() - 0.25) * 9, (rand() - 0.5) * 7, (rand() - 0.5) * 9], ends: 0.85 + rand() * 0.35,
          });
          x += (w + GAP) * tall;
          n++;
        }
      }
      const round = CreateSphereVertexData({ diameter: 1.5, segments: 20 });
      ball = this._mesh(scene, "titleShot", round.positions as number[], round.normals as number[], Array.from(round.indices!), iron.mat, 91, this._root);
    }, rand);
    this._ball = ball!;
    for (const l of this._letters) this._cues.cast(l.meshes);
    this._cues.cast([this._ball]);
    this._pose(0);
  }

  private _mesh(scene: Scene, name: string, p: number[], n: number[], i: number[], mat: Material, seed: number, parent: TransformNode): Mesh {
    const mesh = new Mesh(name, scene), d = new VertexData();
    d.positions = p; d.normals = n; d.indices = i;
    // (coloured white, as every part of a set is coloured, so it is drawn by the shader the set's wood already has)
    d.colors = new Array((p.length / 3) * 4).fill(1);
    d.applyToMesh(mesh);
    if (cutsWood(scene)) { const at: number[] = []; woodAt(p, seed, 0.06, 0.05, 0.2, at); mesh.setVerticesData(WOOD_AT, at, false, 3); }
    mesh.material = mat;
    mesh.parent = parent;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    mesh.alwaysSelectAsActiveMesh = true;
    markStatic([mesh]);
    return mesh;
  }

  /** The bearing to film it from: the lamp over one shoulder, nothing in front, the painted panel's ends out of the frame, and not too far round from the table view */
  private _stage(stage: TitleStage, ends: Array<{ x: number; z: number }>): number {
    const lamp = Math.atan2(stage.lamp.z, stage.lamp.x), near = this._reach(), c = this._camera;
    const half = Math.atan(Math.tan(c.fov / 2) * Math.max(STILL_ASPECT, c.getEngine().getAspectRatio(c))) + 0.03;
    let best = OPENING.alpha, most = -Infinity; // (not the home view's: that one is another in an upright window, and the title is filmed from one place in all)
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * TAU, cos = Math.cos(a), sin = Math.sin(a), off = (q: number) => Math.abs(Math.atan2(Math.sin(q), Math.cos(q)));
      let score = -Math.abs(off(a - lamp) - 0.85) * 1.1 - off(a - OPENING.alpha) * 0.5;
      for (const o of stage.solids) {
        const ahead = o.x * cos + o.z * sin, aside = Math.abs(-o.x * sin + o.z * cos), wide = ((near - ahead) / near) * (this._wide / 2) + 1;
        // on the spot itself, between it and the lens, or crowding the lens
        if (ahead > -3 && ahead < near + 2) score -= Math.max(0, Math.min(1.5, (wide + o.r - aside) / 2)) * (ahead > near * 0.6 ? 1.5 : 3);
      }
      for (const e of ends) {
        let into = 0;
        for (const turn of DRIFT) { const w = a + turn, far = near * 1.12; into = Math.max(into, half - off(Math.atan2(e.z - far * Math.sin(w), e.x - far * Math.cos(w)) - w - Math.PI)); }
        score -= into * 4;
      }
      if (score > most) { most = score; best = a; }
    }
    // turned the short way home
    while (best - this._home.alpha > Math.PI) best -= TAU;
    while (best - this._home.alpha < -Math.PI) best += TAU;
    return best;
  }

  /** How far off the lens stands: the two words fill the frame's height */
  private _reach(): number { return this._high / (0.6 * 2 * Math.tan(this._camera.fov / 2)) + 1; }

  /** How much smaller the letters are for a window too narrow to take them */
  private _fit(): number {
    const c = this._camera, across = 2 * Math.tan(c.fov / 2) * c.getEngine().getAspectRatio(c) * (this._reach() - 1);
    return Math.min(1, (0.82 * across) / this._wide);
  }

  /** The cover is off: begin */
  start(): void { if (this._t < 0) this._t = this._pace > 1 ? STRIKE : 0; }

  /** The player will not wait: on to the table */
  hurry(): void { this._pace = 2.4; if (this._t >= 0 && this._t < SHOT) this._t = SHOT; }

  /** The next frame, `dt` seconds on; before the scene is drawn */
  update(dt: number): void {
    if (this.over) return;
    if (this._t >= 0) this._t += Math.min(dt, 0.05) * this._pace;
    this._pose(Math.max(0, this._t));
    if (this._t >= STRIKE + CRANE) this.dispose();
  }

  /** A place in the letters' own frame (across, up, away from the lens), in the world */
  private _world(x: number, y: number, z: number): [number, number, number] {
    const a = this._root.rotation.y, k = this._root.scaling.x, cos = Math.cos(a) * k, sin = Math.sin(a) * k;
    return [x * cos + z * sin, y * k, -x * sin + z * cos];
  }

  private _pose(t: number): void {
    const s = t - STRIKE, near = this._reach(), k = this._fit();
    this._root.scaling.setAll(k);
    this._root.position.y = this._ground + this._grass * (1 - k); // smaller letters stand up out of the grass as far as the big ones do
    if (s >= 0 && !this._struck) {
      this._struck = true;
      const at = this._world(0, 1.4, -0.6);
      this._cues.blast(at[0], 0, at[2], 1.9 * k);
      this._cues.gust(at[0], at[2], 15 * k);
    }
    for (const l of this._letters) {
      const fall = t - l.at, n = l.node;
      let shown = this._t < 0 || fall > -0.05, small = 1;
      if (s < 0) {
        // let go from above, it lands, hops once and rocks to rest
        let y = 0, rock = 0, squash = 0;
        if (fall < FALL) { const u = Math.max(0, fall) / FALL; y = (13 / k) * (1 - u * u); rock = (1 - u) * 0.35; }
        else {
          const q = fall - FALL;
          if (!l.landed) {
            l.landed = true;
            const at = this._world(l.x, l.y - l.tall / 2, -0.4);
            this._cues.puff(at[0], at[1], at[2], (at[1] > 0.1 ? 0.7 : 1.3) * k);
            if (at[1] < 0.1) this._cues.gust(at[0], at[2], 3 * k);
          }
          y = q < 0.22 ? 0.3 * 4 * (q / 0.22) * (1 - q / 0.22) : 0;
          rock = Math.sin(q * 17) * 0.045 * Math.exp(-q * 5);
          squash = Math.cos(q * 26) * 0.07 * Math.exp(-q * 9);
        }
        n.position.set(l.x, l.y - (squash * l.tall) / 2 + y, 0);
        n.rotation.set(rock * 0.3, 0, rock);
        n.scaling.set(1 + squash * 0.6, 1 - squash, 1);
      } else {
        const u = Math.max(0, s - l.ends);
        n.position.set(l.x + l.v[0] * s, Math.max(l.tall * 0.3, l.y + l.v[1] * s - 0.5 * GRAVITY * s * s), l.v[2] * s);
        n.rotation.set(l.spin[0] * s, l.spin[1] * s, l.spin[2] * s);
        small = Math.max(0, 1 - u / 0.2);
        if (u > 0.04 && !l.gone) { l.gone = true; const at = this._world(n.position.x, n.position.y, n.position.z); this._cues.puff(at[0], at[1], at[2], 2.4 * k); }
        n.scaling.setAll(Math.max(0.001, small));
        shown = small > 0;
      }
      for (const m of l.meshes) if (m.isEnabled() !== shown) m.setEnabled(shown);
    }
    // the shot: over the lens's shoulder and in under the short word
    const flight = (t - SHOT) / (STRIKE - SHOT), ball = this._ball, flying = this._t < 0 || (flight > 0 && flight < 1);
    if (ball.isEnabled() !== flying) ball.setEnabled(flying);
    const f = Math.min(1, Math.max(0, flight));
    ball.position.set((6 / k) * (1 - f), (3.6 / k) * (1 - f) + 1.5 + Math.sin(f * Math.PI) * 1.4, ((-near * 1.05) / k) * (1 - f) - 0.6);
    const c = this._camera, u = ease(s / CRANE), mix = (a: number, b: number): number => a + (b - a) * u, drift = Math.min(1, t / STRIKE);
    c.lowerBetaLimit = 0.05; c.upperBetaLimit = 1.8; c.lowerRadiusLimit = 1; c.upperRadiusLimit = 400;
    c.inertialAlphaOffset = c.inertialBetaOffset = c.inertialRadiusOffset = c.inertialPanningX = c.inertialPanningY = 0;
    // it shakes as the shot goes off
    const jolt = s > 0 ? 0.35 * Math.exp(-s * 5) : 0, ground = this._ground, rise = this._high * 0.52;
    c.alpha = mix(this._side + DRIFT[0] + (DRIFT[1] - DRIFT[0]) * drift, this._home.alpha);
    // the eye a little over the grass, looking up at them
    c.beta = mix(Math.acos(Math.max(-0.2, (1.0 - rise) / near)), this._home.beta);
    c.radius = Math.exp(mix(Math.log(near * (1.12 - 0.12 * ease(drift))), Math.log(this._home.radius)));
    c.target.set(mix(0, this._home.x) + Math.sin(s * 71) * jolt * 0.5, mix(ground + rise, this._home.y) + Math.sin(s * 57) * jolt, mix(0, this._home.z));
  }

  dispose(): void {
    if (this.over) return;
    this.over = true;
    for (const l of this._letters) { this._cues.uncast(l.meshes); for (const m of l.meshes) m.dispose(); l.node.dispose(); }
    this._cues.uncast([this._ball]);
    this._ball.dispose();
    this._root.dispose();
    for (const m of this._mats) m.dispose();
    const c = this._camera, h = this._home, l = this._limits;
    c.alpha = h.alpha; c.beta = h.beta; c.radius = h.radius; c.target.set(h.x, h.y, h.z);
    c.lowerBetaLimit = l.lowerB; c.upperBetaLimit = l.upperB; c.lowerRadiusLimit = l.lowerR; c.upperRadiusLimit = l.upperR;
  }
}
