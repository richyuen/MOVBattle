// Battle marks (render/polish.ts "marks"): the field keeps the battle. Where men tramp the felt is pressed darker, wheels and hooves of the
// machines and beasts leave paired ruts, and where a man falls the felt is scuffed, so by the result the ground shows where the fighting was.
// Drawn only, from the render loop: one sheet over the field, lifted onto the drawn ground, painted on a canvas from the units' places. Nothing
// of the battle is read but where a unit stands and whether it lives, and nothing is set on it. Its jitter is hashed from the unit's id and the
// mark's count, never Math.random. A new battle (the field back in placement) wipes it.

import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { groundHeightAt, markStatic } from "../map/terrain";
import { withOwnRandom, seededRandom } from "../physics/random";
import { isVehicleUnit } from "../units/vehicleBuilder";
import type { RuntimeUnit } from "../units/runtimeUnit";
import { isPointInsideHazard, type HazardRegion } from "../map/hazards";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";

/**
 * The sheet covers .width by .depth m round the centre, .px canvas pixels a metre, its grid .cell m, .lift m over the ground.
 * A step mark is laid each .stride m a man covers, .tramp strong; a rut each .rut m; a fall's scuff .fall strong. The canvas is sent to the
 * screen at most every .every drawn frames, and only when something was painted.
 */
export const BATTLE_MARKS = { width: 160, depth: 120, px: 6, cell: 2, lift: 0.025, stride: 0.4, tramp: 0.14, rut: 0.25, rutAlpha: 0.2, fall: 0.5, every: 3, alpha: 0.85 };

const hash = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

interface Trail { x: number; z: number; n: number; dead: boolean }

export class BattleMarks {
  private _sheet: Mesh | null = null;
  private _tex: DynamicTexture | null = null;
  private _ctx: CanvasRenderingContext2D | null = null;
  private readonly _trails = new Map<RuntimeUnit, Trail>();
  private _dirty = false;
  private _frame = 0;
  private _blank = true;
  private _ground = "";
  private readonly _probe = new Vector3();
  /** Water, pits and the void take no marks: a man wading a river leaves no felt pressed on it */
  hazards: readonly HazardRegion[] = [];

  constructor(private readonly _scene: Scene) {
    withOwnRandom(() => this._build(), seededRandom(0x3a2c5));
  }

  private _build(): void {
    const M = BATTLE_MARKS;
    const tex = new DynamicTexture("battleMarks", { width: M.width * M.px, height: M.depth * M.px }, this._scene, true);
    tex.hasAlpha = true;
    tex.wrapU = tex.wrapV = 0; // clamp
    this._tex = tex;
    this._ctx = tex.getContext() as CanvasRenderingContext2D;
    const mat = new StandardMaterial("battleMarks", this._scene);
    mat.diffuseTexture = tex;
    mat.useAlphaFromDiffuseTexture = true;
    mat.specularColor = Color3.Black();
    mat.alpha = M.alpha;
    mat.disableDepthWrite = true;
    mat.zOffset = -1;
    mat.backFaceCulling = true;
    const sheet = new Mesh("battleMarks", this._scene);
    sheet.material = mat;
    sheet.isPickable = false;
    sheet.receiveShadows = true;
    sheet.alwaysSelectAsActiveMesh = true;
    sheet.setEnabled(false);
    this._scene.getGlowLayerByName("glow")?.addExcludedMesh(sheet);
    this._sheet = sheet;
    markStatic([sheet]);
  }

  /** The grid laid on the drawn ground as it stands; again whenever the ground under it changed (another map or stage) */
  private _lay(): void {
    const M = BATTLE_MARKS, nx = Math.round(M.width / M.cell), nz = Math.round(M.depth / M.cell);
    const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = -M.width / 2 + i * M.cell, z = -M.depth / 2 + j * M.cell;
      positions.push(x, groundHeightAt(x, z) + M.lift, z);
      uvs.push(i / nx, j / nz);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
    const data = new VertexData();
    data.positions = positions; data.uvs = uvs; data.indices = indices;
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    data.normals = normals;
    withOwnRandom(() => data.applyToMesh(this._sheet!, true), seededRandom(0x3a2c6));
  }

  /** A fingerprint of the drawn ground under the sheet, so a new map or stage lays it again */
  private _groundKey(): string {
    let s = "";
    for (const [x, z] of [[0, 0], [-30, 10], [30, -10], [-55, -35], [55, 35], [12, 40], [-12, -40]]) s += groundHeightAt(x, z).toFixed(3) + ",";
    return s;
  }

  private _wipe(): void {
    this._trails.clear();
    if (this._blank) return;
    const ctx = this._ctx!;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    this._tex!.update(true);
    this._blank = true;
    this._dirty = false;
  }

  /** A soft round mark of colour rgb at (x, z), r m across, alpha a */
  private _dab(x: number, z: number, r: number, rgb: string, a: number): void {
    const M = BATTLE_MARKS, ctx = this._ctx!;
    // the texture's v runs with +z, the canvas's y downward from its top; Babylon's DynamicTexture is flipped (invertY), so row 0 is v = 1
    const px = (x + M.width / 2) * M.px, py = (M.depth / 2 - z) * M.px, pr = Math.max(1.5, r * M.px);
    const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.6, `rgba(${rgb},${a * 0.6})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    this._blank = false;
    this._dirty = true;
  }

  /**
   * Once a drawn frame. fighting: the battle is on or its result shown (marks are laid and kept); otherwise the field is wiped. shown: false for
   * a capture shot, which is of the set as built.
   */
  sync(units: readonly RuntimeUnit[], fighting: boolean, shown: boolean): void {
    const sheet = this._sheet!;
    if (!fighting) {
      this._wipe();
      if (sheet.isEnabled()) sheet.setEnabled(false);
      return;
    }
    const key = this._groundKey();
    if (key !== this._ground) { this._ground = key; this._lay(); }
    const M = BATTLE_MARKS;
    for (const unit of units) {
      if (unit.hasLeft || unit.isBolting || unit.linkedParent) continue;
      const p = unit.position;
      if (Math.abs(p.x) > M.width / 2 || Math.abs(p.z) > M.depth / 2) continue;
      this._probe.set(p.x, 0, p.z);
      if (this.hazards.some((h) => isPointInsideHazard(this._probe, h, 0.3))) { const t = this._trails.get(unit); if (t) { t.x = p.x; t.z = p.z; } continue; }
      let t = this._trails.get(unit);
      if (!t) { t = { x: p.x, z: p.z, n: 0, dead: unit.isDead }; this._trails.set(unit, t); continue; }
      if (t.dead) continue;
      const id = unit.runtimeId, r = unit.collisionBodyRadius;
      if (unit.isDead) {
        // the fall: a pale scuff where the felt was rubbed up, round a darker pressed heart
        t.dead = true;
        this._dab(p.x, p.z, r * 2.6, "214,196,160", M.fall * 0.5);
        this._dab(p.x + (hash(id, 7) - 0.5) * r, p.z + (hash(id, 8) - 0.5) * r, r * 1.5, "38,26,16", M.fall);
        continue;
      }
      const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz);
      const wheels = isVehicleUnit(unit.definition.id);
      const step = wheels ? M.rut : M.stride;
      if (d < step) continue;
      if (d > 6) { t.x = p.x; t.z = p.z; continue; } // a teleport or a leap leaves no line
      t.n++;
      if (wheels) {
        // a pair of ruts either side of the line it moves along, the width of its body apart
        const nx = -dz / d, nz = dx / d, w = r * 0.8;
        for (const s of [-1, 1]) {
          const ax = t.x + nx * w * s, az = t.z + nz * w * s;
          for (let k = 0; k <= 2; k++) this._dab(ax + (dx * k) / 2, az + (dz * k) / 2, Math.max(0.18, r * 0.16), "34,24,15", M.rutAlpha);
        }
      } else {
        const jx = (hash(id, t.n) - 0.5) * r * 0.8, jz = (hash(t.n, id) - 0.5) * r * 0.8;
        this._dab(p.x + jx, p.z + jz, Math.max(0.45, r * 1.1), "40,28,18", M.tramp);
      }
      t.x = p.x; t.z = p.z;
    }
    this._frame++;
    if (this._dirty && this._frame % M.every === 0) { this._tex!.update(true); this._dirty = false; }
    const on = shown && !this._blank;
    if (sheet.isEnabled() !== on) sheet.setEnabled(on);
  }
}
