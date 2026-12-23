// Optional per-unit health bars (a player setting, off by default: TABS draws none and the loop removed them, a41e5f06).
//
// RuntimeUnit still keeps healthBarMesh/healthBarBg up to date (fill ratio, hidden on death), so this only builds the two planes and
// shows or hides them. It works from the render loop, never from a spawn path:
// - the planes are built inside withOwnRandom, since Babylon names every new geometry with Math.random and a seeded battle must not move;
// - the setting hides them by layerMask, not isVisible, which RuntimeUnit owns (the scenario checks read isVisible).

import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { TEAM_COLORS } from "../data/factionColors";
import { groundHeightAt } from "../map/terrain";
import { withOwnRandom, seededRandom } from "../physics/random";
import type { RuntimeUnit } from "../units/runtimeUnit";

const STORAGE_KEY = "movbattle.healthBars";
const SHOWN_MASK = 0x0fffffff; // Babylon's default layerMask, which the cameras see
const BAR_HEIGHT = 0.07;
/** A bar this near the lens is left out of the frame, m: from a held unit's eyes the bar of the man beside him lay right across the picture */
const BY_LENS = 2;

export class HealthBars {
  private _enabled = false;
  private _built = new Set<RuntimeUnit>();
  private _bgMat: StandardMaterial | null = null;
  private _fillMats = new Map<number, StandardMaterial>();
  private readonly _random = seededRandom(0x4ba5);

  constructor(private readonly _scene: Scene) {
    try {
      this._enabled = localStorage.getItem(STORAGE_KEY) === "1";
    } catch { /* storage blocked */ }
  }

  get enabled(): boolean { return this._enabled; }

  setEnabled(enabled: boolean): void {
    this._enabled = enabled;
    try { localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0"); } catch { /* storage blocked */ }
    for (const unit of this._built) this._applyMask(unit);
  }

  toggle(): boolean {
    this.setEnabled(!this._enabled);
    return this._enabled;
  }

  /** Once per rendered frame: give every unit on the field that should have a bar one, and forget units that are gone. */
  sync(units: readonly RuntimeUnit[]): void {
    for (const unit of this._built) {
      if (!unit.healthBarMesh || unit.healthBarMesh.isDisposed()) this._built.delete(unit);
      else if (this._enabled) this._applyMask(unit);
    }
    if (!this._enabled) return;
    for (const unit of units) {
      if (unit.healthBarMesh || unit.isDead || !this._wantsBar(unit)) continue;
      withOwnRandom(() => this._build(unit), this._random);
    }
  }

  /** Bars for these units whether or not the setting shows them (hidden while it is off): a scenario that checks the bars reads them */
  buildFor(units: readonly RuntimeUnit[]): void {
    for (const unit of units) {
      if (unit.healthBarMesh || unit.isDead || !this._wantsBar(unit)) continue;
      withOwnRandom(() => this._build(unit), this._random);
    }
  }

  /** Riders, crews and hidden operators ride on a parent that carries the bar; summons stand on their own and get one. */
  private _wantsBar(unit: RuntimeUnit): boolean {
    if (unit.isAnchoredActor) return false;
    return !unit.linkedParent || unit.linkedRelation === "spawned-child";
  }

  private _build(unit: RuntimeUnit): void {
    const radius = unit.definition.collisionRadius;
    const width = Math.max(0.5, radius * 2.2);
    const y = (unit.body.metrics?.headTopY ?? 1.8) + Math.max(0.22, radius * 0.4);

    const bg = MeshBuilder.CreatePlane("hpbg", { width: width + 0.04, height: BAR_HEIGHT + 0.03 }, this._scene);
    bg.material = this._background();
    const fill = MeshBuilder.CreatePlane("hpfill", { width, height: BAR_HEIGHT }, this._scene);
    fill.material = this._fill(unit.team);
    // One object: the backing faces the camera and the fill rides on it, so the fill's offset (RuntimeUnit sets position.x as health drops) runs
    // along the bar; two planes each facing the camera on their own measured it along the unit's facing, and the fill slid off when he turned
    bg.parent = unit.body.root;
    bg.position.y = y;
    bg.billboardMode = Mesh.BILLBOARDMODE_ALL;
    fill.parent = bg;
    fill.position.z = -0.002;
    for (const [mesh, group] of [[bg, 1], [fill, 2]] as const) {
      mesh.isPickable = false;
      mesh.renderingGroupId = group;
    }
    unit.healthBarMesh = fill;
    unit.healthBarBg = bg;
    unit.healthBarWidth = width;
    // Show the right fill at once (a unit hurt before the setting went on)
    const ratio = Math.max(0, Math.min(1, unit.currentHealth / Math.max(1, unit.maxHealth)));
    fill.scaling.x = Math.max(0.01, ratio);
    fill.position.x = -(1 - ratio) * width * 0.5;
    fill.isVisible = ratio > 0;
    this._built.add(unit);
    this._applyMask(unit);
  }

  private _byLens(unit: RuntimeUnit): boolean {
    const eye = this._scene.activeCamera?.globalPosition, bar = unit.healthBarBg;
    if (!eye || !bar) return false;
    const { x, y, z } = unit.position;
    return Math.hypot(eye.x - x, eye.y - (groundHeightAt(x, z) + y + bar.position.y), eye.z - z) < BY_LENS;
  }

  private _applyMask(unit: RuntimeUnit): void {
    const mask = this._enabled && !this._byLens(unit) ? SHOWN_MASK : 0;
    if (unit.healthBarMesh) unit.healthBarMesh.layerMask = mask;
    if (unit.healthBarBg) unit.healthBarBg.layerMask = mask;
  }

  private _background(): StandardMaterial {
    if (!this._bgMat) {
      this._bgMat = this._unlit("hpbgMat", new Color3(0.08, 0.08, 0.08));
      this._bgMat.alpha = 0.75;
    }
    return this._bgMat;
  }

  private _fill(team: number): StandardMaterial {
    let mat = this._fillMats.get(team);
    if (!mat) {
      const color = TEAM_COLORS[team] ?? new Color3(0.6, 0.6, 0.6);
      mat = this._unlit(`hpfillMat${team}`, color);
      this._fillMats.set(team, mat);
    }
    return mat;
  }

  private _unlit(name: string, color: Color3): StandardMaterial {
    const mat = new StandardMaterial(name, this._scene);
    mat.disableLighting = true;
    mat.emissiveColor = color;
    mat.diffuseColor = Color3.Black();
    mat.specularColor = Color3.Black();
    mat.backFaceCulling = false;
    mat.disableDepthWrite = true;
    return mat;
  }
}
