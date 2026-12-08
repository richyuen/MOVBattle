// ?physics=debug: each unit's collision shapes (physics/shapes.ts) drawn in wireframe over it, riding its joints as it animates.
// Colours by part: head yellow, torso orange, arm cyan, leg blue, shield green, weapon red, a machine's body magenta, wheel white.
import { Color3, Matrix, Mesh, MeshBuilder, Quaternion, Scene, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { withOwnRandom } from "./random";
import { isShapeLive, shapeFrame, shapeWorld, type PartShape, type PartTag } from "./shapes";

const PART_COLOURS: Record<PartTag, Color3> = {
  head: new Color3(1, 0.9, 0.1),
  torso: new Color3(1, 0.55, 0.1),
  arm: new Color3(0.1, 0.9, 1),
  leg: new Color3(0.2, 0.4, 1),
  shield: new Color3(0.2, 1, 0.3),
  weapon: new Color3(1, 0.15, 0.15),
  body: new Color3(1, 0.2, 1),
  wheel: new Color3(1, 1, 1),
};

interface Drawn {
  shape: PartShape;
  mesh: Mesh;
  joint: TransformNode;
  local: Matrix;
}

const Y = new Vector3(0, 1, 0);
/** The last rendering group, whose depth is cleared before it draws (main.ts keeps group 1's): the shapes show through the body and shield */
const OVERLAY_GROUP = 3;

export class ShapeOverlay {
  private readonly _entries = new Map<object, { root: TransformNode; drawn: Drawn[] }>();
  private readonly _materials = new Map<PartTag, StandardMaterial>();
  private readonly _world = new Matrix();
  private readonly _jointWorld = new Matrix();

  constructor(private readonly _scene: Scene) {
    _scene.setRenderingAutoClearDepthStencil(OVERLAY_GROUP, true, true, true);
  }

  has(key: object): boolean {
    return this._entries.has(key);
  }

  /** Draws `shapes` on the body under `root`, keyed by `key` (the unit) */
  set(key: object, root: TransformNode, shapes: readonly PartShape[]): void {
    // Babylon draws Math.random to name each new geometry: build under physics' own generator (physics/random.ts)
    withOwnRandom(() => this._build(key, root, shapes));
  }

  private _build(key: object, root: TransformNode, shapes: readonly PartShape[]): void {
    this.remove(key);
    const drawn: Drawn[] = [];
    for (const s of shapes) {
      const joint = shapeFrame(root, s);
      if (!joint) continue;
      let mesh: Mesh;
      let local: Matrix;
      if (s.kind === "capsule") {
        const a = Vector3.FromArray(s.a);
        const b = Vector3.FromArray(s.b);
        const len = Vector3.Distance(a, b);
        mesh = MeshBuilder.CreateCapsule("physShape", { height: len + 2 * s.r, radius: s.r, tessellation: 8, subdivisions: 1, capSubdivisions: 3 }, this._scene);
        const q = len > 1e-6 ? Quaternion.FromUnitVectorsToRef(Y, b.subtract(a).normalize(), new Quaternion()) : Quaternion.Identity();
        local = Matrix.Compose(Vector3.One(), q, a.add(b).scale(0.5));
      } else {
        mesh = MeshBuilder.CreateBox("physShape", { width: 2 * s.h[0], height: 2 * s.h[1], depth: 2 * s.h[2] }, this._scene);
        local = Matrix.Compose(Vector3.One(), new Quaternion(...s.q), Vector3.FromArray(s.c));
      }
      mesh.material = this._material(s.part);
      mesh.isPickable = false;
      mesh.renderingGroupId = OVERLAY_GROUP;
      mesh.rotationQuaternion = new Quaternion();
      drawn.push({ shape: s, mesh, joint, local });
    }
    this._entries.set(key, { root, drawn });
  }

  remove(key: object): void {
    const entry = this._entries.get(key);
    if (!entry) return;
    for (const d of entry.drawn) d.mesh.dispose();
    this._entries.delete(key);
  }

  clear(): void {
    for (const key of [...this._entries.keys()]) this.remove(key);
  }

  /** Moves every shape onto its joint as drawn now; drops the bodies that are gone */
  update(): void {
    for (const [key, entry] of this._entries) {
      if (entry.root.isDisposed()) {
        this.remove(key);
        continue;
      }
      const shown = entry.root.isEnabled();
      for (const d of entry.drawn) {
        const live = shown && isShapeLive(entry.root, d.shape);
        d.mesh.setEnabled(live);
        if (!live) continue;
        shapeWorld(d.joint, d.shape, this._jointWorld);
        d.local.multiplyToRef(this._jointWorld, this._world);
        this._world.decompose(d.mesh.scaling, d.mesh.rotationQuaternion!, d.mesh.position);
      }
    }
  }

  private _material(part: PartTag): StandardMaterial {
    let m = this._materials.get(part);
    if (!m) {
      m = new StandardMaterial(`physShape_${part}`, this._scene);
      m.wireframe = true;
      m.disableLighting = true;
      m.emissiveColor = PART_COLOURS[part];
      m.backFaceCulling = false;
      this._materials.set(part, m);
    }
    return m;
  }
}
