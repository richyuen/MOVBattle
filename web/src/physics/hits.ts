// Phase 2 of docs/physics-plan.md: hits land on body parts. A missile's flight and a melee weapon's swing are swept against the part shapes
// (physics/shapes.ts) of the bodies in their way, posed as this step left them (physics/pose.ts).
//
// What the geometry decides is the part, not whether a blow lands. Missiles still fly to their mark and blows still fall on the swing's timer;
// a sweep that touches no part of an upright mark takes the part nearest to it. The one real miss is the one the plan names: a mark lying
// down (downed) that the missile or the weapon passes over. A body without shapes (a hidden crewman) is struck as before.
//
// Switched on by ?physics=hits (and by ragdoll and full, which build on it); scenarios that need it switch it on for themselves (`enabled`).
import { Matrix, Quaternion, Vector3, type TransformNode } from "@babylonjs/core";
import type { RuntimeUnit } from "../units/runtimeUnit";
import { resolvePath, type PartShape, type PartTag } from "./shapes";
import { PoseReader } from "./pose";
import { shieldBlock } from "../data/combatProfiles";
import { getUnitVisual } from "../units/unitVisuals";
import { swings, STRIKE_WITH } from "./swings";

/** A part shape where it is now */
interface Placed {
  part: PartTag;
  kind: "capsule" | "box";
  /** capsule: its ends and radius */
  a: Vector3;
  b: Vector3;
  r: number;
  /** box: centre, three unit axes and half extents along them */
  c: Vector3;
  axes: [Vector3, Vector3, Vector3];
  h: [number, number, number];
}

/** A unit's shapes resolved to its own nodes, with room to place them */
interface Body {
  unit: RuntimeUnit;
  root: TransformNode;
  shapes: readonly PartShape[];
  frames: (TransformNode | null)[];
  srcs: (TransformNode | null)[];
  /** Box shapes' matrix in their frame */
  locals: (Matrix | null)[];
  placed: Placed[];
  /** The step each shape was last placed in */
  stamps: number[];
  /** Its weapon shapes, and its arm shapes (what it strikes with when it holds no weapon) */
  weapon: number[];
  arms: number[];
  /** Where the striking part was at the start of each of the last three steps, newest first */
  swing: Vector3[][];
  /** Where the man's root was at the same moments */
  roots: Vector3[];
}

export interface PartContact {
  unit: RuntimeUnit;
  part: PartTag;
  /** How far along the sweep it touched, 0..1 */
  t: number;
}

/** How fast a striker's weapon moved over the last step (m/s): in the world, relative to his root, and his root's own travel */
export interface StrikeMotion { speed: number; rel: number; root: number; /** the faster of the swept window's two steps, relative to the root */ peak: number }

/** A swing followed from its start (physics/swings.ts): what its weapon has met of the man so far */
export interface SwingTrack {
  attacker: RuntimeUnit;
  target: RuntimeUnit;
  startAt: number;
  landAt: number;
  /** the first step the weapon swept through a part of him */
  touchAt: number | null;
  part: PartTag | null;
  /** the first touch inside the stroke (from STROKE_EARLY before the land moment): what the blow lands on under swings on */
  strokeAt: number | null;
  strokePart: PartTag | null;
  gap: number;
  gapAt: number;
  clock: "landed" | "dropped" | "open";
  state: string;
}

/** The stroke: a touch from this long before the clock's land moment is the blow arriving; one earlier is the windup or the carry brushing him */
export const STROKE_EARLY = 0.12;
/** A followed swing is kept this long past its land moment, to see a weapon that arrives late */
const TRACK_AFTER = 0.25;
/** A followed weapon reaches this far past its own shape: every step of it is swept, so only the fit's own slack */
const TRACK_SLACK = 0.03;

/** What a melee blow met */
export type MeleeTouch = { part: PartTag; touched: boolean } | "miss";

/** Missiles are swept as balls this wide */
export const MISSILE_RADIUS = 0.06;
/** Beyond its mark a missile's last sweep runs on this far, through the body it is aimed into */
export const MISSILE_RUN_ON = 0.8;
/** A weapon reaches this far past its own shape: the swing's sweep only samples two steps of it */
const SWING_SLACK = 0.12;

const scale = new Vector3();
const rot = new Quaternion();
const pos = new Vector3();
const frame = new Matrix();
const boxWorld = new Matrix();
const ONE = Vector3.One();
const growV = new Vector3();

export class PartHits {
  enabled = false;
  /** How hits have landed, for measuring: "missile|melee head touched", "melee torso nearest", "missile passed over", "melee miss" ... */
  readonly tally = new Map<string, number>();
  private readonly _pose = new PoseReader();
  private readonly _bodies = new WeakMap<RuntimeUnit, Body | null>();
  private _stamp = 0;
  /** The last step's length (s), for the swing's speed */
  private _dt = 1 / 60;
  private _now = 0;
  private _tracks: SwingTrack[] = [];

  /** `fitOf` gives a unit's shapes (physics/unitShapes.ts unitFit), or none for a body that has no fit */
  constructor(private readonly _fitOf: (unit: RuntimeUnit) => readonly PartShape[] | null) {}

  /**
   * Call once each simulation step, after the units have moved and been posed, before blows land and missiles fly. The poses read last step
   * are dropped (a part is placed the first time it is asked for in a step, and stays there for the step), and each striker's weapon is noted
   * where it is now, for the swing's sweep.
   */
  beginStep(units: readonly RuntimeUnit[], dt = 1 / 60, now = 0): void {
    this._dt = dt > 0 ? dt : 1 / 60;
    this._now = now;
    this._pose.invalidate();
    this._stamp++;
    for (const u of units) {
      if (u.isDead) continue;
      const body = this._body(u);
      if (!body) continue;
      const pts: Vector3[] = [];
      for (const p of this._strikers(body)) pts.push(...samples(p));
      body.swing.unshift(pts);
      if (body.swing.length > 3) body.swing.length = 3;
      body.roots.unshift(u.position.clone());
      if (body.roots.length > 3) body.roots.length = 3;
    }
    if (this._tracks.length > 0) this._followSwings();
  }

  /** Follow the swing `attacker` has just started at `target`, which the clock lands at `landAt`; null when either has no shapes */
  trackSwing(attacker: RuntimeUnit, target: RuntimeUnit, now: number, landAt: number): SwingTrack | null {
    if (!this._body(attacker) || !this._body(target)) return null;
    const track: SwingTrack = { attacker, target, startAt: now, landAt, touchAt: null, part: null, strokeAt: null, strokePart: null, gap: Infinity, gapAt: now, clock: "open", state: "" };
    this._tracks.push(track);
    return track;
  }

  /**
   * What `attacker`'s weapon met over the last step (swings body): the first enemy part any of its sample points swept through, where, and how
   * the weapon was moving there. Null for nothing, or with no swing noted.
   */
  weaponContact(attacker: RuntimeUnit, units: readonly RuntimeUnit[], met?: { skipped: boolean }): { unit: RuntimeUnit; part: PartTag; speed: number; dir: Vector3; at: Vector3 } | null {
    const ab = this._body(attacker);
    if (!ab) return null;
    const [now, then] = ab.swing;
    if (!now || !then || now.length === 0 || now.length !== then.length) return null;
    let reach = 0;
    for (const p of this._strikers(ab)) reach = Math.max(reach, p.r);
    let best: PartContact | null = null, bi = 0;
    for (let i = 0; i < now.length; i++) {
      // an enemy's weapon in the way is not the man: the stroke goes on to what is behind it, and one that meets only weapons has clashed
      const c = this.sweep(then[i], now[i], reach + TRACK_SLACK, units, attacker.team, "weapon", met);
      if (c && (!best || c.t < best.t)) { best = c; bi = i; }
    }
    if (!best) return null;
    const dir = now[bi].subtract(then[bi]);
    let speed = dir.length() / this._dt;
    if (speed > 1e-6) dir.scaleInPlace(1 / (speed * this._dt));
    // The slower of this step's travel and the last: a prop snapping from one pose to the next reads tens of m/s for one step, a stroke
    // keeps its speed for two
    const old = ab.swing[2];
    if (old && old.length === then.length) speed = Math.min(speed, Vector3.Distance(then[bi], old[bi]) / this._dt);
    return { unit: best.unit, part: best.part, speed, dir, at: Vector3.Lerp(then[bi], now[bi], best.t) };
  }

  /**
   * The weapon in his fist as the animation holds it now: the fist, and the weapon's point farthest from it. Null with no weapon shape
   * (he strikes with his arms) or no right hand.
   */
  weaponLine(unit: RuntimeUnit): { hand: Vector3; tip: Vector3 } | null {
    const body = this._body(unit);
    const fist = unit.body.rightHand as TransformNode | undefined;
    if (!body || !fist) return null;
    const hand = this._pose.world(fist).getTranslation();
    let tip: Vector3 | null = null, far = 0;
    const off = unit.body.leftHand as TransformNode | undefined;
    for (const i of body.weapon) {
      // (what the other fist holds is not this weapon's far end)
      if (body.frames[i] === off || !this._placeOne(body, i)) continue;
      for (const q of samples(body.placed[i])) {
        const d = Vector3.DistanceSquared(q, hand);
        if (d > far) { far = d; tip = q; }
      }
    }
    return tip ? { hand, tip } : null;
  }

  /** This step's striking points for `unit`, in place of the animated weapon's (physics/weapons.ts): three, as samples gives */
  overrideSwing(unit: RuntimeUnit, pts: Vector3[]): void {
    const body = this._body(unit);
    if (!body || body.swing.length === 0) return;
    body.swing[0] = pts;
    // what was noted before the weapon had a body is another set of points: the stroke starts from here
    for (let i = 1; i < body.swing.length; i++) if (body.swing[i].length !== pts.length) body.swing[i] = pts;
  }

  /** How far `attacker`'s striking points are from `target`'s body now, his weapon aside as weaponContact leaves it (m, 0 touching); Infinity when either has no shapes */
  weaponGap(attacker: RuntimeUnit, target: RuntimeUnit): number {
    const ab = this._body(attacker), tb = this._body(target);
    const now = ab?.swing[0];
    if (!ab || !tb || !now || now.length === 0) return Infinity;
    let reach = 0;
    for (const p of this._strikers(ab)) reach = Math.max(reach, p.r);
    return this._gap(now, reach, this._place(target, tb).filter((p) => p.part !== "weapon"));
  }

  /** How the far end of `attacker`'s weapon moved over the last step: where it is, its speed (m/s) and its way; null with no swing noted */
  weaponMotion(attacker: RuntimeUnit): { at: Vector3; speed: number; dir: Vector3 } | null {
    const ab = this._body(attacker);
    const now = ab?.swing[0], then = ab?.swing[1];
    if (!now || !then || now.length === 0 || now.length !== then.length) return null;
    const i = now.length - 1;
    const dir = now[i].subtract(then[i]);
    const speed = dir.length() / this._dt;
    if (speed > 1e-6) dir.scaleInPlace(1 / (speed * this._dt));
    return { at: now[i].clone(), speed, dir };
  }

  /** Drop every followed swing (a new battle) */
  clearSwings(): void {
    this._tracks = [];
  }

  /** Each followed swing: the weapon swept over this last step against the man, as both stand now */
  private _followSwings(): void {
    const keep: SwingTrack[] = [];
    for (const tr of this._tracks) {
      const over = this._now > tr.landAt + (swings.mode === "shadow" ? TRACK_AFTER : 0) || tr.clock !== "open" && swings.mode !== "shadow" || tr.attacker.isDead || tr.target.isDead;
      const ab = over ? null : this._body(tr.attacker), tb = over ? null : this._body(tr.target);
      if (!ab || !tb) {
        if (swings.mode === "shadow") swings.record(tr.attacker.definition.id, {
          touch: tr.touchAt === null ? null : tr.touchAt - tr.landAt, part: tr.part ?? "none", gap: Number.isFinite(tr.gap) ? tr.gap : -1, gapAt: tr.gapAt - tr.landAt,
          lead: tr.landAt - tr.startAt, clock: tr.clock, state: tr.state, target: tr.target.definition.id,
        });
        continue;
      }
      keep.push(tr);
      const [now, then] = ab.swing;
      if (!now || now.length === 0) continue;
      let reach = 0;
      for (const p of this._strikers(ab)) reach = Math.max(reach, p.r);
      const parts = this._place(tr.target, tb);
      const inStroke = tr.strokeAt === null && this._now >= tr.landAt - STROKE_EARLY;
      if (tr.touchAt === null || inStroke) {
        let best: { part: PartTag; t: number } | null = null;
        for (let i = 0; i < now.length; i++) {
          const from = then && then.length === now.length ? then[i] : now[i];
          for (const p of parts) {
            const t = sweepPart(from, now[i], reach + TRACK_SLACK, p);
            if (t !== null && (!best || t < best.t)) best = { part: p.part, t };
          }
        }
        if (best && tr.touchAt === null) { tr.touchAt = this._now; tr.part = best.part; }
        if (best && inStroke) { tr.strokeAt = this._now; tr.strokePart = best.part; }
      }
      if (swings.mode === "shadow") {
        const gap = this._gap(now, reach, parts);
        if (gap < tr.gap) { tr.gap = gap; tr.gapAt = this._now; }
      }
    }
    this._tracks = keep;
  }

  count(key: string): void {
    this.tally.set(key, (this.tally.get(key) ?? 0) + 1);
  }

  /** Whether the unit has part shapes to be struck on */
  hasParts(unit: RuntimeUnit): boolean {
    return !!this._body(unit);
  }

  /** The first part of an enemy of `team` the ball from `from` to `to` touches; null for none (or for units that have no shapes) */
  sweep(from: Vector3, to: Vector3, radius: number, units: readonly RuntimeUnit[], team: number, skip?: PartTag, met?: { skipped: boolean }): PartContact | null {
    let best: PartContact | null = null;
    const dx = to.x - from.x, dz = to.z - from.z;
    const len2 = dx * dx + dz * dz;
    for (const u of units) {
      if (u.isDead || u.team === team) continue;
      // Broad phase: the unit's footprint, grown by its height (a body lying down reaches that far from its root), off the path on the ground
      const reach = u.body.metrics.overallHeight + u.definition.collisionRadius + radius;
      const ox = u.position.x - from.x, oz = u.position.z - from.z;
      const s = len2 > 1e-9 ? Math.max(0, Math.min(1, (ox * dx + oz * dz) / len2)) : 0;
      const ex = ox - s * dx, ez = oz - s * dz;
      if (ex * ex + ez * ez > reach * reach) continue;
      const body = this._body(u);
      if (!body) continue;
      for (const p of this._place(u, body)) {
        const t = sweepPart(from, to, radius, p);
        if (t !== null && p.part === skip) { if (met) met.skipped = true; continue; }
        if (t !== null && (!best || t < best.t)) best = { unit: u, part: p.part, t };
      }
    }
    return best;
  }

  /** The unit's part nearest `at` (null if it has no shapes) */
  nearestPart(unit: RuntimeUnit, at: Vector3): PartTag | null {
    const body = this._body(unit);
    if (!body) return null;
    let best: PartTag | null = null;
    let bestD = Infinity;
    for (const p of this._place(unit, body)) {
      const d = distanceTo(at, p);
      if (d < bestD) {
        bestD = d;
        best = p.part;
      }
    }
    return best;
  }

  /**
   * Whether the man is lying down, so that a missile or swing that touched nothing of him passed over him. Downed only: a toppling man is still
   * near upright for the first half second of it, and a swing's sweep falls short of an upright man as often as of a toppling one (the misses
   * against toppling men measured the sweep, not the man).
   */
  isLow(unit: RuntimeUnit): boolean {
    return unit.isDowned;
  }

  /**
   * What `attacker`'s blow meets on `target`: the part the weapon swept through first, else (the man upright) the part nearest to it, else "miss"
   * (the man is down and the swing passed over him). Null when either has no shapes: struck as before.
   */
  meleeTouch(attacker: RuntimeUnit, target: RuntimeUnit, stroke: PartTag | null = null): MeleeTouch | null {
    // Swings on: the followed stroke already met him on this part
    if (stroke) { this.count(`melee ${stroke} stroke`); return { part: stroke, touched: true }; }
    const ab = this._body(attacker);
    const tb = this._body(target);
    if (!ab || !tb) return null;
    const now: Vector3[] = [];
    let reach = 0;
    for (const p of this._strikers(ab)) {
      now.push(...samples(p));
      reach = Math.max(reach, p.r);
    }
    if (now.length === 0) return null;
    const parts = this._place(target, tb);
    // From where the weapon was two steps before this one (or as far back as is noted) to where it is now, each sample point a ball the
    // weapon's thickness
    const then = ab.swing[ab.swing.length - 1] ?? now;
    let best: { part: PartTag; t: number } | null = null;
    for (let i = 0; i < now.length; i++) {
      const from = then.length === now.length ? then[i] : now[i];
      for (const p of parts) {
        const t = sweepPart(from, now[i], reach + SWING_SLACK, p);
        if (t !== null && (!best || t < best.t)) best = { part: p.part, t };
      }
    }
    if (best) {
      this.count(`melee ${best.part} touched`);
      return { part: best.part, touched: true };
    }
    if (this.isLow(target)) {
      this.count(`melee miss ${target.physicsState} ${gapBand(this._gap(now, reach, parts))}`);
      return "miss";
    }
    // Nearest to the weapon's farthest-reaching point (the one nearest the man)
    let tip = now[0];
    for (const q of now) if (Vector3.DistanceSquared(q, target.position) < Vector3.DistanceSquared(tip, target.position)) tip = q;
    const part = this.nearestPart(target, tip);
    if (part) this.count(`melee ${part} nearest ${gapBand(this._gap(now, reach, parts))}`);
    return part ? { part, touched: false } : null;
  }

  /**
   * How fast `attacker`'s striking part moves now (m/s): its fastest sample point's travel over the last step. Read from the swing noted at
   * the start of this step and the one before, so it is the poses' own speed, not Babylon's. Null with no swing noted yet.
   */
  strikeSpeed(attacker: RuntimeUnit): StrikeMotion | null {
    const ab = this._body(attacker);
    if (!ab || ab.swing.length < 2 || ab.roots.length < 2) return null;
    const [now, then] = ab.swing;
    if (now.length === 0 || now.length !== then.length) return null;
    const rdx = ab.roots[0].x - ab.roots[1].x, rdy = ab.roots[0].y - ab.roots[1].y, rdz = ab.roots[0].z - ab.roots[1].z;
    let speed = 0, rel = 0;
    for (let i = 0; i < now.length; i++) {
      const dx = now[i].x - then[i].x, dy = now[i].y - then[i].y, dz = now[i].z - then[i].z;
      speed = Math.max(speed, Math.hypot(dx, dy, dz));
      rel = Math.max(rel, Math.hypot(dx - rdx, dy - rdy, dz - rdz));
    }
    let peak = rel;
    const old = ab.swing[2];
    if (old && ab.roots[2] && old.length === then.length) {
      const qx = ab.roots[1].x - ab.roots[2].x, qy = ab.roots[1].y - ab.roots[2].y, qz = ab.roots[1].z - ab.roots[2].z;
      for (let i = 0; i < then.length; i++) {
        peak = Math.max(peak, Math.hypot(then[i].x - old[i].x - qx, then[i].y - old[i].y - qy, then[i].z - old[i].z - qz));
      }
    }
    return { speed: speed / this._dt, rel: rel / this._dt, root: Math.hypot(rdx, rdy, rdz) / this._dt, peak: peak / this._dt };
  }

  /**
   * How fast the two men were coming together along the blow (m/s) over the last step: the striker's root travel toward the man plus the
   * man's toward him, from the roots noted at the start of this step and the one before. Negative when they were parting. Null when either
   * has no noted roots.
   */
  closingSpeed(attacker: RuntimeUnit, target: RuntimeUnit): number | null {
    const ab = this._body(attacker);
    const tb = this._body(target);
    if (!ab || !tb || ab.roots.length < 2 || tb.roots.length < 2) return null;
    let dx = tb.roots[0].x - ab.roots[0].x, dz = tb.roots[0].z - ab.roots[0].z;
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) return 0;
    dx /= len; dz /= len;
    const av = (ab.roots[0].x - ab.roots[1].x) * dx + (ab.roots[0].z - ab.roots[1].z) * dz;
    const tv = (tb.roots[0].x - tb.roots[1].x) * dx + (tb.roots[0].z - tb.roots[1].z) * dz;
    return (av - tv) / this._dt;
  }

  /** How far the weapon (its sample points, `reach` thick) was from the nearest part at its closest */
  private _gap(points: readonly Vector3[], reach: number, parts: readonly Placed[]): number {
    let best = Infinity;
    for (const q of points) for (const p of parts) best = Math.min(best, distanceTo(q, p) - reach);
    return Math.max(0, best);
  }

  private _body(unit: RuntimeUnit): Body | null {
    const known = this._bodies.get(unit);
    if (known !== undefined) return known;
    const shapes = this._fitOf(unit);
    let body: Body | null = null;
    if (shapes && shapes.length > 0) {
      const root = unit.body.root;
      const node = (path: readonly number[]): TransformNode | null => {
        const n = resolvePath(root, path);
        return n && "getWorldMatrix" in n ? (n as TransformNode) : null;
      };
      body = {
        unit,
        root,
        shapes,
        frames: shapes.map((s) => node(s.bone)),
        srcs: shapes.map((s) => node(s.src)),
        locals: shapes.map((s) => (s.kind === "box" ? Matrix.Compose(ONE, new Quaternion(...s.q), Vector3.FromArray(s.c)) : null)),
        placed: shapes.map((s) => ({
          part: s.part, kind: s.kind, a: new Vector3(), b: new Vector3(), r: 0,
          c: new Vector3(), axes: [new Vector3(), new Vector3(), new Vector3()], h: [0, 0, 0],
        })),
        stamps: shapes.map(() => -1),
        weapon: shapes.flatMap((s, i) => (s.part === "weapon" ? [i] : [])),
        arms: shapes.flatMap((s, i) => (s.part === (swings.mode === "body" ? STRIKE_WITH[unit.definition.id] ?? "arm" : "arm") ? [i] : [])),
        swing: [],
        roots: [],
      };
    }
    this._bodies.set(unit, body);
    return body;
  }

  /** The unit's live shapes, placed for this step */
  private _place(_unit: RuntimeUnit, body: Body): Placed[] {
    const out: Placed[] = [];
    for (let i = 0; i < body.shapes.length; i++) if (this._placeOne(body, i)) out.push(body.placed[i]);
    return out;
  }

  /** What the unit strikes with: its live weapon shapes, or its arms when it shows no weapon */
  private _strikers(body: Body): Placed[] {
    const weapon = body.weapon.filter((i) => this._placeOne(body, i)).map((i) => body.placed[i]);
    return weapon.length > 0 ? weapon : body.arms.filter((i) => this._placeOne(body, i)).map((i) => body.placed[i]);
  }

  /** Places shape i (once a step); false when it is not live */
  private _placeOne(body: Body, i: number): boolean {
    const out = body.placed[i];
    if (body.stamps[i] === this._stamp) return out.r >= 0;
    body.stamps[i] = this._stamp;
    const s = body.shapes[i];
    const joint = body.frames[i];
    // (swings body: a weapon thrown away, its mesh off the body and lying on the ground, is no longer his to strike with)
    if (!joint || !(body.unit.underCover || isLive(body.srcs[i])) || swings.mode === "body" && s.part === "weapon" && !body.srcs[i]!.isDescendantOf(body.root)) {
      out.r = -1;
      return false;
    }
    this._pose.world(joint).decompose(scale, rot, pos);
    const grow = (Math.cbrt(Math.abs(scale.x * scale.y * scale.z)) || 1) / s.k;
    growV.set(grow, grow, grow);
    Matrix.ComposeToRef(growV, rot, pos, frame);
    if (s.kind === "capsule") {
      Vector3.TransformCoordinatesFromFloatsToRef(s.a[0], s.a[1], s.a[2], frame, out.a);
      Vector3.TransformCoordinatesFromFloatsToRef(s.b[0], s.b[1], s.b[2], frame, out.b);
      out.r = s.r * grow;
    } else {
      body.locals[i]!.multiplyToRef(frame, boxWorld);
      boxWorld.getTranslationToRef(out.c);
      for (let k = 0; k < 3; k++) {
        Vector3.TransformNormalFromFloatsToRef(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0, boxWorld, out.axes[k]);
        const len = out.axes[k].length() || 1;
        out.axes[k].scaleInPlace(1 / len);
        out.h[k] = s.h[k] * len;
      }
      out.r = 0;
    }
    return true;
  }
}

/** Shown by the game (an ?art design's layer hiding does not count: the shapes stand for the figure it draws) */
function isLive(src: TransformNode | null): boolean {
  if (!src) return false;
  const m = src as TransformNode & { isVisible?: boolean; visibility?: number };
  return src.isEnabled() && m.isVisible !== false && (m.visibility ?? 1) > 0;
}

/** Points along a striking shape: both ends and the middle of a capsule; a box's centre and the two ends of its longest axis */
function samples(p: Placed): Vector3[] {
  if (p.kind === "capsule") return [p.a.clone(), Vector3.Center(p.a, p.b), p.b.clone()];
  let k = 0;
  if (p.h[1] > p.h[k]) k = 1;
  if (p.h[2] > p.h[k]) k = 2;
  const along = p.axes[k].scale(p.h[k]);
  return [p.c.subtract(along), p.c.clone(), p.c.add(along)];
}

/** Where along from→to (0..1) a ball of `radius` first touches the part, or null */
function sweepPart(from: Vector3, to: Vector3, radius: number, p: Placed): number | null {
  return p.kind === "capsule" ? sweepCapsule(from, to, radius + p.r, p.a, p.b) : sweepBox(from, to, radius, p);
}

const d1 = new Vector3();
const d2 = new Vector3();
const rr = new Vector3();

/** Segment from→to against the capsule a–b of radius R: the closest approach, backed off to where the ball first enters (near enough to order contacts) */
function sweepCapsule(from: Vector3, to: Vector3, R: number, a: Vector3, b: Vector3): number | null {
  to.subtractToRef(from, d1);
  b.subtractToRef(a, d2);
  from.subtractToRef(a, rr);
  const aa = Vector3.Dot(d1, d1), ee = Vector3.Dot(d2, d2), f = Vector3.Dot(d2, rr);
  let s: number, t: number;
  if (aa <= 1e-12 && ee <= 1e-12) {
    s = 0;
    t = 0;
  } else if (aa <= 1e-12) {
    s = 0;
    t = clamp01(f / ee);
  } else {
    const c = Vector3.Dot(d1, rr);
    if (ee <= 1e-12) {
      t = 0;
      s = clamp01(-c / aa);
    } else {
      const bb = Vector3.Dot(d1, d2);
      const denom = aa * ee - bb * bb;
      s = denom > 1e-12 ? clamp01((bb * f - c * ee) / denom) : 0;
      t = (bb * s + f) / ee;
      if (t < 0) {
        t = 0;
        s = clamp01(-c / aa);
      } else if (t > 1) {
        t = 1;
        s = clamp01((bb - c) / aa);
      }
    }
  }
  const px = from.x + d1.x * s - (a.x + d2.x * t);
  const py = from.y + d1.y * s - (a.y + d2.y * t);
  const pz = from.z + d1.z * s - (a.z + d2.z * t);
  const dist2 = px * px + py * py + pz * pz;
  if (dist2 > R * R) return null;
  if (aa <= 1e-12) return 0;
  return Math.max(0, s - Math.sqrt(R * R - dist2) / Math.sqrt(aa));
}

/** Segment from→to against the box grown by `radius`: the slab test in the box's own axes */
function sweepBox(from: Vector3, to: Vector3, radius: number, p: Placed): number | null {
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 3; k++) {
    const ax = p.axes[k];
    const o = (from.x - p.c.x) * ax.x + (from.y - p.c.y) * ax.y + (from.z - p.c.z) * ax.z;
    const d = (to.x - from.x) * ax.x + (to.y - from.y) * ax.y + (to.z - from.z) * ax.z;
    const h = p.h[k] + radius;
    if (Math.abs(d) < 1e-12) {
      if (o < -h || o > h) return null;
      continue;
    }
    let ta = (-h - o) / d, tb = (h - o) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}

/** Distance from a point to the part's surface (0 inside) */
function distanceTo(q: Vector3, p: Placed): number {
  if (p.kind === "capsule") {
    p.b.subtractToRef(p.a, d2);
    const ee = Vector3.Dot(d2, d2);
    const t = ee > 1e-12 ? clamp01(((q.x - p.a.x) * d2.x + (q.y - p.a.y) * d2.y + (q.z - p.a.z) * d2.z) / ee) : 0;
    const dx = q.x - (p.a.x + d2.x * t), dy = q.y - (p.a.y + d2.y * t), dz = q.z - (p.a.z + d2.z * t);
    return Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - p.r);
  }
  let sum = 0;
  for (let k = 0; k < 3; k++) {
    const ax = p.axes[k];
    const o = (q.x - p.c.x) * ax.x + (q.y - p.c.y) * ax.y + (q.z - p.c.z) * ax.z;
    const out = Math.abs(o) - p.h[k];
    if (out > 0) sum += out * out;
  }
  return Math.sqrt(sum);
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** The share of a blow on this unit's shield that the shield stops (combatProfiles SHIELD_BLOCK) */
export function shieldBlockOf(unit: RuntimeUnit): number {
  return shieldBlock(getUnitVisual(unit.definition.id).shield);
}

function gapBand(gap: number): string {
  return gap < 0.25 ? "gap<0.25" : gap < 0.5 ? "gap<0.5" : gap < 1 ? "gap<1" : "gap>=1";
}
