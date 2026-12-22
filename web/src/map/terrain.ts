// Visual terrain height (2026-11-15, "option A"): the battle simulation stays on flat ground (units, missiles and effects live at y = height above
// the ground), and only the drawing follows a map's height field. Just before each frame is drawn, every dynamic root node (units, corpses,
// missiles, effects, particle emitters, the placement ghost) is lifted by the ground height under it; right after, it is put back and its
// world matrices recomputed, so the simulation never reads a lifted position. Map geometry and the scene's fixed nodes (sky, lights, the map's
// own meshes) are static and never lifted: a map builder shapes its ground with terrainMesh() and seats its props with groundHeightAt().
// With no height field (every map before the maps phase) nothing runs, so those maps draw exactly as before.
// Limits, on purpose: no high-ground advantage, no slope slowdown, no falls off ledges; units stand upright on slopes; a cliff a unit could walk
// into must be a wall or obstacle in the MapBuildResult, or he is drawn sliding up its face.
import { Camera, Light, Mesh, Node, ParticleSystem, Quaternion, Scene, TransformNode, Vector3, VertexData, type AbstractMesh, type Material } from "@babylonjs/core";

export interface HeightField {
  (x: number, z: number): number;
  /** It rolls all over, with no ledge or wall in it, so what lies on it may be drawn lying with the slope (across a ledge, a disc would stand on edge) */
  rolls?: boolean;
}

let active: HeightField | null = null;
const staticNodes = new WeakSet<Node>();

/** The ground height under (x, z) on the active map; 0 on a flat map. */
export function groundHeightAt(x: number, z: number): number {
  return active ? active(x, z) : 0;
}

/**
 * A drawn-only rise for one root node (the transformed Chronomancer's hover), added to the ground height in the same lift: the simulation keeps him
 * on the ground (where he may still walk and fight), only the picture floats. 0 or a disposed node drops it.
 */
const drawLifts = new Map<TransformNode, number>();
export function setDrawLift(node: TransformNode, dy: number): void {
  if (dy === 0 || node.isDisposed()) drawLifts.delete(node);
  else drawLifts.set(node, dy);
}

/** What the battle lays flat round a man, by its root's name (combat/visualEffects.ts): on ground that rolls, drawn lying with the slope, or its uphill half was in it */
const LIES = new Set(["solarMaelstrom", "windRing", "kneelAura", "iceBurst", "reaperBurst"]);
const UP = Vector3.Up();

/** The turn that lays a level circle on the slope at (x, z); null where the ground is level */
function slopeTurn(field: HeightField, x: number, z: number): Quaternion | null {
  const gx = (field(x + 1.5, z) - field(x - 1.5, z)) / 3, gz = (field(x, z + 1.5) - field(x, z - 1.5)) / 3;
  return Math.abs(gx) + Math.abs(gz) < 1e-3 ? null : Quaternion.FromUnitVectorsToRef(UP, new Vector3(-gx, 1, -gz).normalize(), new Quaternion());
}

/** Whether the ground rolls (`HeightField.rolls`), and what lies on it is to lie with the slope */
export function groundRolls(): boolean {
  return active?.rolls === true;
}

/** Called by the map loader: the new map's height field, or null for a flat map. */
export function setActiveHeightField(field: HeightField | null): void {
  active = field;
}

/** Nodes that are never lifted: the map's own meshes (trackMapBuild marks them) and whatever stood in the scene before any unit existed. */
export function markStatic(nodes: Iterable<Node>): void {
  for (const n of nodes) staticNodes.add(n);
}

/** Whether a node is part of the set, or of what the page lays on it, and stands where it was built */
export function isStatic(node: Node): boolean {
  return staticNodes.has(node);
}

/** Drawn, but nothing a man could stand behind: the room and the sky, the grass, the guides, and what the page lays on the set */
const NO_SCENERY = /_room$|_backdrop$|^skyDome|^standingGrass|^border$|zone_|^dustMotes|^cotton|^battleMarks|^teamBase|^title|^life/i;

/** Whether a mesh is a solid piece of the set, on show */
export function isScenery(mesh: AbstractMesh): boolean {
  return mesh.isEnabled() && mesh.isVisible && isStatic(mesh) && !NO_SCENERY.test(mesh.name) && !(mesh.material && mesh.material.alpha < 0.5);
}

/** Once, after the scene's fixed nodes exist: marks them static and installs the draw-time lift. */
export function installTerrainLift(scene: Scene): void {
  markStatic(scene.rootNodes);
  // (what each held is kept and given back as it was: y + dy - dy is not y to the last bit, and a root a bit off rounds a joint's matrix
  // another way, which a weapon with weight carries into the battle)
  const lifted: Array<{ node: TransformNode; y: number; turned?: { own: Quaternion | null; angles: Vector3 } }> = [];
  const liftedEmitters: Array<{ emitter: Vector3; y: number }> = [];
  // After every other before-render observer (the game registers its own earlier): the simulation has finished its step by now
  scene.onBeforeRenderObservable.add(() => {
    for (const node of drawLifts.keys()) if (node.isDisposed()) drawLifts.delete(node);
    if (!active && drawLifts.size === 0) return;
    for (const node of scene.rootNodes) {
      if (staticNodes.has(node) || node instanceof Camera || node instanceof Light || !(node instanceof TransformNode)) continue;
      if (!node.isEnabled()) continue;
      const p = node.position;
      const dy = (active ? active(p.x, p.z) : 0) + (drawLifts.get(node) ?? 0);
      const lean = active?.rolls && LIES.has(node.name) ? slopeTurn(active, p.x, p.z) : null;
      if (dy === 0 && !lean) continue;
      const held: (typeof lifted)[number] = { node, y: p.y };
      lifted.push(held);
      p.y += dy;
      if (!lean) continue;
      const own = node.rotationQuaternion, angles = node.rotation.clone();
      held.turned = { own, angles };
      node.rotationQuaternion = lean.multiply(own ?? Quaternion.FromEulerVector(angles));
    }
    if (!active) return;
    for (const ps of scene.particleSystems) {
      if (!(ps instanceof ParticleSystem) || !(ps.emitter instanceof Vector3)) continue;
      const dy = active(ps.emitter.x, ps.emitter.z);
      if (dy === 0) continue;
      liftedEmitters.push({ emitter: ps.emitter, y: ps.emitter.y });
      ps.emitter.y += dy;
    }
  });
  const lazy = new URLSearchParams(globalThis.location?.search ?? "").get("restore") !== "eager";
  scene.onAfterRenderObservable.add(() => {
    if (lifted.length === 0 && liftedEmitters.length === 0) return;
    for (const { node, y, turned } of lifted) {
      if (node.isDisposed()) continue;
      node.position.y = y;
      if (turned) { node.rotationQuaternion = turned.own; node.rotation.copyFrom(turned.angles); }
      // The frame's world matrices hold the lift: recompute them now, so a hand or a blade read by the simulation before the next frame is flat
      if (lazy) continue;
      node.computeWorldMatrix(true);
      for (const child of node.getDescendants(false)) if (child instanceof TransformNode) child.computeWorldMatrix(true);
    }
    // ...or the lazy way (the default; ?restore=eager is the loop above): a new render id, and each matrix asked for is worked out afresh
    if (lazy && lifted.length > 0) scene.incrementRenderId();
    for (const { emitter, y } of liftedEmitters) emitter.y = y;
    lifted.length = 0;
    liftedEmitters.length = 0;
  });
}

/**
 * A ground sheet shaped by `height` over a width x depth rectangle centred on (cx, cz), `step` m between vertices, faceted (flat-shaded, one
 * normal per triangle, like every TABS ground). `skirt` drops its four edges straight down that far below the lowest edge point, so a raised
 * sheet reads as a solid block from the side. A map builder places it, gives it a material, and passes the same `height` in its MapBuildResult.
 */
export function terrainMesh(
  scene: Scene,
  name: string,
  height: HeightField,
  opts: { width: number; depth: number; cx?: number; cz?: number; step?: number; skirt?: number; material?: Material },
): Mesh {
  const cx = opts.cx ?? 0, cz = opts.cz ?? 0, step = opts.step ?? 2;
  const nx = Math.max(1, Math.round(opts.width / step)), nz = Math.max(1, Math.round(opts.depth / step));
  const x0 = cx - opts.width / 2, z0 = cz - opts.depth / 2;
  const sx = opts.width / nx, sz = opts.depth / nz;
  const positions: number[] = [];
  const indices: number[] = [];
  const vert = (x: number, y: number, z: number) => { positions.push(x, y, z); return positions.length / 3 - 1; };
  const quad = (a: number, b: number, c: number, d: number) => { indices.push(a, b, c, a, c, d); };
  const grid: number[][] = [];
  for (let i = 0; i <= nx; i++) {
    grid.push([]);
    for (let j = 0; j <= nz; j++) {
      const x = x0 + i * sx, z = z0 + j * sz;
      grid[i].push(vert(x, height(x, z), z));
    }
  }
  // wound to face up (+y) in Babylon's left-handed frame
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) quad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
  if (opts.skirt !== undefined) {
    let low = Infinity;
    for (let k = 1; k < positions.length; k += 3) low = Math.min(low, positions[k]);
    const bottom = low - opts.skirt;
    const edge = (pts: number[]) => {
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        const a2 = vert(positions[a * 3], bottom, positions[a * 3 + 2]);
        const b2 = vert(positions[b * 3], bottom, positions[b * 3 + 2]);
        // both windings: a skirt is seen from outside the block whichever way its edge runs
        quad(a, a2, b2, b);
        quad(b, b2, a2, a);
      }
    };
    edge(grid.map((col) => col[0]));                                   // z0 side
    edge(grid.map((col) => col[nz]).reverse());                        // far z side
    edge([...grid[0]].reverse());                                      // x0 side
    edge(grid[nx]);                                                    // far x side
  }
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  const normals: number[] = [];
  VertexData.ComputeNormals(positions, indices, normals);
  data.normals = normals;
  const mesh = new Mesh(name, scene);
  data.applyToMesh(mesh);
  mesh.convertToFlatShadedMesh();
  if (opts.material) mesh.material = opts.material;
  mesh.receiveShadows = true;
  return mesh;
}

/**
 * Lays a flat mesh of the map's (a guide, a painted line) over ground that is not: what of it looks up, cut into pieces no longer than `most` m, each corner
 * lifted by the ground under it, and by `clear` m, so that no fold of the ground comes through.
 */
export function drape(mesh: Mesh, height: HeightField, most = 1.5, clear = 0.05): void {
  const p = Array.from(mesh.getVerticesData("position") ?? []), out: number[] = [], halves = new Map<string, number>(), m = mesh.computeWorldMatrix(true);
  const half = (a: number, b: number): number => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    let q = halves.get(key);
    if (q === undefined) { halves.set(key, (q = p.length / 3)); for (let k = 0; k < 3; k++) p.push((p[a * 3 + k] + p[b * 3 + k]) / 2); }
    return q;
  };
  const long = (a: number, b: number): number => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
  // by its longest side each time, so that two neighbours cut the side they share at the same place
  const lay = (a: number, b: number, c: number): void => {
    const u = long(a, b), v = long(b, c), w = long(c, a);
    if (Math.max(u, v, w) <= most) { out.push(a, b, c); return; }
    if (u >= v && u >= w) { const q = half(a, b); lay(a, q, c); lay(q, b, c); }
    else if (v >= w) { const q = half(b, c); lay(b, q, a); lay(q, c, a); }
    else { const q = half(c, a); lay(c, q, b); lay(q, a, b); }
  };
  const index = mesh.getIndices() ?? [];
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t], b = index[t + 1], c = index[t + 2];
    if ((p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2]) - (p[b * 3 + 2] - p[a * 3 + 2]) * (p[c * 3] - p[a * 3]) > 1e-4) lay(a, b, c);
  }
  const at = new Vector3();
  for (let q = 0; q < p.length; q += 3) { Vector3.TransformCoordinatesFromFloatsToRef(p[q], p[q + 1], p[q + 2], m, at); p[q + 1] += height(at.x, at.z) + clear; }
  for (const kind of mesh.getVerticesDataKinds()) mesh.removeVerticesData(kind);
  // a mesh Babylon shaded flat is drawn corner by corner, whatever its list of triangles says
  mesh.isUnIndexed = false;
  const data = new VertexData();
  data.positions = p; data.indices = out; data.normals = p.map((_, k) => (k % 3 === 1 ? 1 : 0));
  data.applyToMesh(mesh);
}

/** A plain ramp field: 0 before `from` along x, rising linearly to `top` at `to`, flat beyond; an aid for hill and ledge maps. */
export function rampAlongX(from: number, to: number, top: number): HeightField {
  return (x) => (x <= from ? 0 : x >= to ? top : ((x - from) / (to - from)) * top);
}
