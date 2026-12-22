// Toy blocks (render/polish.ts "blocks"): a siege blast beside a wall, a house, a rock or a tree knocks a handful of painted blocks off it, in the
// colour of the piece it struck, that tumble out away from the blast and lie on the ground where they land, as a struck block toy would shed its
// bricks. The scenery itself stands and keeps its collider: this is drawn only. A blast is told to it from the page's battle (ImpactPresentation
// onBlast) or by the worker's cue; the blocks move by the world clock, their scatter comes from a generator seeded by the blast's place, never
// Math.random, and every mesh is made inside withOwnRandom. A new battle sweeps them away.

import type { Scene } from "@babylonjs/core/scene";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { Ray } from "@babylonjs/core/Culling/ray";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import "@babylonjs/core/Culling/ray";
import { groundHeightAt, isScenery } from "../map/terrain";
import { withOwnRandom, seededRandom } from "../physics/random";
import type { Obstacle } from "../map/obstacles";

/**
 * A blast of scale s reaches scenery within .reach + .perScale * s m of its centre; at most .most pieces of scenery a blast shed .blocks blocks each
 * (more with scale, up to .maxBlocks), each .size m on a side give or take half; thrown at .speed m/s; at most .cap lie on the field.
 */
export const BLOCK_DEBRIS = { reach: 2.2, perScale: 1.6, most: 2, blocks: 4, maxBlocks: 8, size: 0.32, speed: 4.5, gravity: 14, cap: 160 };

interface Block { mesh: Mesh; v: Vector3; spin: Vector3; size: number; landed: boolean }

export class BlockDebris {
  private _obstacles: readonly Obstacle[] = [];
  private readonly _blocks: Block[] = [];
  private readonly _lying: Mesh[] = [];
  private _clock = 0;
  private _count = 0;
  private readonly _queued: [number, number, number, number][] = [];

  constructor(private readonly _scene: Scene) {}

  set obstacles(list: readonly Obstacle[]) { this._obstacles = list; }

  /** A blast at (x, y, z) of the given scale: kept until the next drawn frame, so nothing is picked or built in the middle of a battle step */
  blast(x: number, y: number, z: number, scale = 1): void {
    if (this._queued.length < 64) this._queued.push([x, y, z, scale]);
  }

  /** The scenery within reach of a blast sheds its blocks */
  private _land(x: number, z: number, scale: number): void {
    const B = BLOCK_DEBRIS, reach = B.reach + B.perScale * scale;
    const near: { o: Obstacle; d: number; cx: number; cz: number }[] = [];
    for (const o of this._obstacles) {
      // the nearest point of the obstacle's footprint to the blast
      let cx: number, cz: number;
      if (o.type === "box") {
        cx = Math.max(o.center.x - o.halfX, Math.min(o.center.x + o.halfX, x));
        cz = Math.max(o.center.z - o.halfZ, Math.min(o.center.z + o.halfZ, z));
      } else {
        const dx = x - o.center.x, dz = z - o.center.z, l = Math.hypot(dx, dz) || 1;
        cx = o.center.x + (dx / l) * Math.min(l, o.radius); cz = o.center.z + (dz / l) * Math.min(l, o.radius);
      }
      const d = Math.hypot(cx - x, cz - z);
      if (d <= reach) near.push({ o, d, cx, cz });
    }
    near.sort((a, b) => a.d - b.d);
    for (const { o, d, cx, cz } of near.slice(0, B.most)) {
      const rand = seededRandom(Math.floor(Math.abs(x * 7919 + z * 104729 + this._count++ * 31337)) + 1);
      withOwnRandom(() => this._shed(o, x, z, cx, cz, 1 - d / reach, scale, rand), rand);
    }
  }

  private _shed(o: Obstacle, bx: number, bz: number, cx: number, cz: number, strength: number, scale: number, rand: () => number): void {
    const B = BLOCK_DEBRIS;
    const ground = groundHeightAt(cx, cz);
    const tall = o.height ?? 2;
    // the painted piece of the set the blast struck: a ray from the blast at a third of the piece's height to the nearest point of its footprint
    const from = new Vector3(bx, ground + tall * 0.35, bz);
    const to = new Vector3(cx, ground + tall * 0.35, cz);
    const dir = to.subtract(from);
    let len = dir.length();
    if (len < 0.05) { dir.set(o.center.x - bx, 0, o.center.z - bz); len = dir.length() || 1; }
    dir.scaleInPlace(1 / len);
    const ray = new Ray(from.subtract(dir.scale(0.3)), dir, len + 2.5);
    // (the set alone: the blast's own fire and smoke stand in the way too, and blocks cut from those lost their paint as the effect ended)
    const pick = this._scene.pickWithRay(ray, (m: AbstractMesh) => isScenery(m) && (m.layerMask & 0x0fffffff) !== 0 && m.getTotalVertices() > 0 && !!m.material);
    const mesh = pick?.hit ? pick.pickedMesh : null;
    if (!mesh || !pick?.pickedPoint) return;
    const at = pick.pickedPoint;
    // its colour at the face struck, when it is painted by its vertices
    let color: [number, number, number, number] = [1, 1, 1, 1];
    const cols = mesh.getVerticesData(VertexBuffer.ColorKind);
    const idx = mesh.getIndices();
    if (cols && idx && pick.faceId >= 0) {
      const vi = idx[pick.faceId * 3];
      const stride = cols.length / mesh.getTotalVertices();
      color = [cols[vi * stride], cols[vi * stride + 1], cols[vi * stride + 2], 1];
    }
    const n = Math.min(B.maxBlocks, Math.round(B.blocks * (0.6 + strength) * Math.min(1.6, scale)));
    for (let i = 0; i < n; i++) {
      const s = B.size * (0.55 + rand() * 0.9);
      // a toy block: a cube, a brick or a plank
      const shape = i % 3;
      const box = MeshBuilder.CreateBox("toyBlock", { width: s * (shape === 1 ? 1.9 : shape === 2 ? 2.4 : 1), height: s * (shape === 2 ? 0.45 : 1), depth: s }, this._scene);
      const vc: number[] = [];
      const shade = 0.86 + rand() * 0.2;
      for (let k = 0; k < box.getTotalVertices(); k++) vc.push(color[0] * shade, color[1] * shade, color[2] * shade, 1);
      box.setVerticesData(VertexBuffer.ColorKind, vc);
      box.material = mesh.material;
      box.isPickable = false;
      box.receiveShadows = true;
      box.position.set(at.x - dir.x * 0.2 + (rand() - 0.5) * 0.6, at.y + (rand() - 0.3) * tall * 0.4, at.z - dir.z * 0.2 + (rand() - 0.5) * 0.6);
      box.rotation.set(rand() * 6.28, rand() * 6.28, rand() * 6.28);
      // thrown back toward the blast's side and up, scattered
      const a = Math.atan2(-dir.z, -dir.x) + (rand() - 0.5) * 1.8, sp = B.speed * (0.5 + rand() * 0.8) * (0.6 + strength * 0.6);
      this._blocks.push({ mesh: box, v: new Vector3(Math.cos(a) * sp, 2.5 + rand() * 3.5, Math.sin(a) * sp), spin: new Vector3((rand() - 0.5) * 14, (rand() - 0.5) * 8, (rand() - 0.5) * 14), size: s, landed: false });
    }
  }

  /** Once a drawn frame, with the world time; fighting false (the field back in placement) sweeps the blocks away */
  sync(seconds: number, fighting: boolean): void {
    if (!fighting) { this._queued.length = 0; this.clear(); this._clock = seconds; return; }
    for (const [x, , z, scale] of this._queued.splice(0)) this._land(x, z, scale);
    const dt = Math.min(0.1, Math.max(0, seconds - this._clock));
    this._clock = seconds;
    if (dt === 0) return;
    const g = BLOCK_DEBRIS.gravity;
    for (let i = this._blocks.length - 1; i >= 0; i--) {
      const b = this._blocks[i], m = b.mesh;
      b.v.y -= g * dt;
      m.position.addInPlace(b.v.scale(dt));
      m.rotation.addInPlace(b.spin.scale(dt));
      const floor = groundHeightAt(m.position.x, m.position.z) + b.size * 0.25;
      if (m.position.y <= floor && b.v.y < 0) {
        m.position.y = floor;
        if (Math.abs(b.v.y) > 3) { b.v.y *= -0.3; b.v.x *= 0.5; b.v.z *= 0.5; b.spin.scaleInPlace(0.5); continue; }
        // it settles on a face, keeping its yaw
        m.rotation.set(0, m.rotation.y, 0);
        m.position.y = groundHeightAt(m.position.x, m.position.z) + (m.getBoundingInfo().boundingBox.extendSize.y * m.scaling.y);
        m.computeWorldMatrix(true);
        m.freezeWorldMatrix();
        this._blocks.splice(i, 1);
        this._lying.push(m);
        while (this._lying.length > BLOCK_DEBRIS.cap) this._lying.shift()!.dispose();
      }
    }
  }

  clear(): void {
    for (const b of this._blocks) b.mesh.dispose();
    for (const m of this._lying) m.dispose();
    this._blocks.length = 0;
    this._lying.length = 0;
  }
}
