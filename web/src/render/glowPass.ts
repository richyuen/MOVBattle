import { Color4, VertexBuffer, type AbstractMesh, type GlowLayer, type Material, type Mesh, type Scene } from "@babylonjs/core";

// The glow is drawn into a small picture of its own: what glows in its own light, and all the rest in black, for no other reason than to hide what
// glows behind it. So every man and the whole set was drawn a second time each frame, and nearly always in black from edge to edge, since on most
// fields nothing glows at all: a sixth of the frame in a big battle. Here that picture is given what glows and what may stand before it as the lens
// sees it, and while nothing glows it is not drawn. What it adds to the frame is the same (?glow=all draws it as before, to compare).

/** How far round a glowing thing its light is carried, as a share of the way across the lens: what is see-through dims it there, not only before it */
const SPREAD = 0.12;
/** Frames a kind of mesh is drawn here for after its program is built, so that the first glow of a battle finds it built */
const WARM = 3;
/** A set's lamps and lit windows are one mesh as wide as the set: one wider than this (m) is taken lamp by lamp, in cells of so many metres */
const WIDE = 4, CELL = 3;

/** A cone from the eye round something that glows */
interface Lamp { x: number; y: number; z: number; far: number; sin: number; cos: number; everywhere: boolean }

/** Gives the glow's picture only what counts in it. Returned: a switch that has it draw everything, as it did. */
export function glowWhereItShows(scene: Scene, layer: GlowLayer): { all: boolean; drawn: number } {
  const state = { all: typeof location !== "undefined" && new URLSearchParams(location.search).get("glow") === "all", drawn: 0 };
  const list: AbstractMesh[] = [], taken: boolean[] = [], black: number[] = [], veils: number[] = [], lamps: Lamp[] = [], light = new Color4(), warm = new Map<number, number>();
  const cells = new WeakMap<object, Float32Array>(), pass = layer.mainTexture;
  let frame = -1, cold = false;

  /** What decides which program draws a mesh here: bones, copies, and the pictures its material is cut out by */
  const kindOf = (mesh: AbstractMesh, material: Material): number => {
    const m = material as Material & { emissiveTexture?: unknown; opacityTexture?: unknown };
    return (mesh.skeleton ? 1 : 0) | (mesh.hasThinInstances ? 2 : 0) | (mesh.isAnInstance ? 4 : 0) | (m.emissiveTexture ? 8 : 0) | (m.opacityTexture ? 16 : 0) | (material.needAlphaTesting() ? 32 : 0);
  };
  /** Not somewhere, but all about: a sky, what is never left out of the frame, a mesh whose copies its bounds may not know of */
  const everywhere = (mesh: AbstractMesh): boolean => mesh.alwaysSelectAsActiveMesh || mesh.infiniteDistance || mesh.hasThinInstances;

  /** Where the parts of a wide mesh are: a ball (x, y, z, r, in its own space) round the triangles of each cell of it */
  const partsOf = (mesh: AbstractMesh): Float32Array | null => {
    const key = (mesh as Mesh).geometry;
    if (!key || mesh.skeleton) return null;
    let balls = cells.get(key);
    if (!balls) {
      const p = mesh.getVerticesData(VertexBuffer.PositionKind), tris = mesh.getIndices();
      if (!p || !tris) return null;
      const boxes = new Map<string, number[]>();
      for (let t = 0; t < tris.length; t += 3) {
        const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
        const id = [0, 1, 2].map((k) => Math.floor((p[a + k] + p[b + k] + p[c + k]) / 3 / CELL)).join();
        let box = boxes.get(id);
        if (!box) boxes.set(id, (box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]));
        for (const v of [a, b, c]) for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], p[v + k]); box[k + 3] = Math.max(box[k + 3], p[v + k]); }
      }
      balls = new Float32Array(boxes.size * 4);
      let o = 0;
      for (const b of boxes.values()) { balls[o++] = (b[0] + b[3]) / 2; balls[o++] = (b[1] + b[4]) / 2; balls[o++] = (b[2] + b[5]) / 2; balls[o++] = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2; }
      cells.set(key, balls);
    }
    return balls;
  };

  const pick = (): void => {
    list.length = black.length = veils.length = lamps.length = 0;
    cold = false;
    const active = scene.getActiveMeshes(), camera = scene.activeCamera;
    if (!camera) return;
    const eye = camera.globalPosition, view = camera.getViewMatrix().m, ahead = { x: view[2], y: view[6], z: view[10] };
    // half the picture's diagonal, as an angle: what glows beyond it, lights nothing in it
    const corner = Math.atan(Math.tan(camera.fov / 2) * Math.hypot(1, scene.getEngine().getAspectRatio(camera)));
    const lamp = (x: number, y: number, z: number, r: number): void => {
      x -= eye.x; y -= eye.y; z -= eye.z;
      const away = Math.hypot(x, y, z);
      if (r >= away) { lamps.push({ x: 0, y: 0, z: 0, far: Infinity, sin: 1, cos: 0, everywhere: true }); return; }
      const sin = r / away;
      if (Math.acos(Math.max(-1, Math.min(1, (x * ahead.x + y * ahead.y + z * ahead.z) / away))) > corner + Math.asin(sin) + SPREAD * camera.fov) return;
      lamps.push({ x: x / away, y: y / away, z: z / away, far: away + r, sin, cos: Math.sqrt(1 - sin * sin), everywhere: false });
    };
    let any = false;
    for (let i = 0; i < active.length; i++) {
      const mesh = active.data[i];
      taken[i] = false;
      if (!layer.hasMesh(mesh) || !mesh.subMeshes) continue;
      let lit = false, fresh = false, solid = true;
      for (const sub of mesh.subMeshes) {
        const material = sub.getMaterial();
        if (!material) continue;
        layer.customEmissiveColorSelector(sub.getRenderingMesh(), sub, material, light);
        if (light.r > 0 || light.g > 0 || light.b > 0) lit = true;
        if (light.a !== 1) solid = false;
        const kind = kindOf(mesh, material), drawn = warm.get(kind) ?? 0;
        if (drawn >= WARM) continue;
        fresh = true;
        if (sub._getDrawWrapper(pass.renderPassId)?.effect?.isReady()) warm.set(kind, drawn + 1);
      }
      if (fresh) cold = taken[i] = true;
      if (!lit) { if (!fresh) (solid ? black : veils).push(i); continue; }
      any = taken[i] = true;
      const ball = mesh.getBoundingInfo().boundingSphere, r = ball.radiusWorld;
      if (everywhere(mesh)) { lamps.push({ x: 0, y: 0, z: 0, far: Infinity, sin: 1, cos: 0, everywhere: true }); continue; }
      const parts = r > WIDE ? partsOf(mesh) : null;
      if (!parts) { lamp(ball.centerWorld.x, ball.centerWorld.y, ball.centerWorld.z, r); continue; }
      const w = mesh.getWorldMatrix().m, stretch = ball.radius > 0 ? r / ball.radius : 1;
      for (let k = 0; k < parts.length; k += 4) {
        const x = parts[k], y = parts[k + 1], z = parts[k + 2];
        lamp(x * w[0] + y * w[4] + z * w[8] + w[12], x * w[1] + y * w[5] + z * w[9] + w[13], x * w[2] + y * w[6] + z * w[10] + w[14], parts[k + 3] * stretch);
      }
    }
    if (any && lamps.length > 0) {
      const all = lamps.some((l) => l.everywhere);
      for (const [meshes, more] of [[black, 0], [veils, SPREAD * camera.fov]] as const) {
        for (const i of meshes) {
          const mesh = active.data[i];
          if (all || everywhere(mesh)) { taken[i] = true; continue; }
          const ball = mesh.getBoundingInfo().boundingSphere, x = ball.centerWorld.x - eye.x, y = ball.centerWorld.y - eye.y, z = ball.centerWorld.z - eye.z, away = Math.hypot(x, y, z), r = ball.radiusWorld;
          if (r >= away) { taken[i] = true; continue; }
          const half = Math.min(Math.PI / 2, Math.asin(r / away) + more), sin = Math.sin(half), cos = Math.cos(half);
          for (const l of lamps) {
            // nearer than the far side of it, and within the two cones' reach of one another
            if ((x * l.x + y * l.y + z * l.z) / away < cos * l.cos - sin * l.sin || away - r > l.far) continue;
            taken[i] = true;
            break;
          }
        }
      }
    }
    // In the scene's own order: of two see-through things as far off as one another, the later is laid over the first
    for (let i = 0; i < active.length; i++) if (taken[i]) list.push(active.data[i]);
  };

  let glows = false;
  const should = layer.shouldRender.bind(layer);
  layer.shouldRender = () => {
    if (!should()) return false;
    if (state.all) return true;
    // the engine asks twice a frame: before the picture is drawn, and before it is laid over the frame
    if (frame !== scene.getFrameId()) { frame = scene.getFrameId(); pick(); glows = lamps.length > 0 || cold; state.drawn = glows ? list.length : 0; }
    return glows;
  };
  pass.getCustomRenderList = () => (state.all ? null : list);
  return state;
}
