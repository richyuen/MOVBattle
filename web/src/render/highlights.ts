// Highlights (render/polish.ts "highlights"): after a battle the worker fought, the player can watch its key moments again. Every worker battle
// is seeded (main.ts handToWorker: unit ids from 1, the clock from 0 and the worker's Math.random from the seed), so the same field with the same
// seed is the same battle; the replay fights it again, racing through the quiet stretches and slowing at each moment, while the director cuts
// the camera to a shot chosen for it. The moments are noted from what the page is sent the first time (the first clash, each fall weighed by
// the fallen's cost, each siege blast, the last fall). Drawn only: nothing of the battle is read but what the page already draws.

import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import type { Body, Scout } from "../ui/battleView";
import { groundHeightAt } from "../map/terrain";

export type MomentKind = "clash" | "fall" | "blast" | "last";
export interface Moment { t: number; x: number; z: number; score: number; kind: MomentKind }

/**
 * At most .most moments, .apart s apart; each watched from .lead s before to .tail s after at full speed, .slowFrom to .slowTo about it at
 * .slow of speed; the rest of the battle at .fast. A battle of fewer than .minFalls falls has nothing to show.
 */
export const HIGHLIGHTS = { most: 5, apart: 3.5, lead: 1.8, tail: 1.6, slowFrom: -0.3, slowTo: 0.7, slow: 0.35, fast: 4, minFalls: 1 };

export class HighlightRecorder {
  private _events: Moment[] = [];
  private _clashed = false;
  private _falls = 0;

  reset(): void { this._events = []; this._clashed = false; this._falls = 0; }

  clash(t: number, x: number, z: number): void {
    if (this._clashed) return;
    this._clashed = true;
    this._events.push({ t, x, z, score: 900, kind: "clash" });
  }

  fall(t: number, x: number, z: number, cost: number): void {
    this._falls++;
    // several falls close together in time and place are one moment, worth their sum
    const near = this._events.find((e) => e.kind === "fall" && Math.abs(e.t - t) < 1.2 && Math.hypot(e.x - x, e.z - z) < 6);
    if (near) { near.score += cost; return; }
    this._events.push({ t, x, z, score: cost, kind: "fall" });
  }

  blast(t: number, x: number, z: number, scale: number): void {
    const near = this._events.find((e) => e.kind === "blast" && Math.abs(e.t - t) < 1 && Math.hypot(e.x - x, e.z - z) < 8);
    if (near) { near.score += 400 * scale; return; }
    this._events.push({ t, x, z, score: 700 * scale, kind: "blast" });
  }

  /** The moments worth watching, in time order: the last fall always, the first clash if there was one, then the best of the rest */
  pick(): Moment[] {
    const H = HIGHLIGHTS;
    if (this._falls < H.minFalls) return [];
    const falls = this._events.filter((e) => e.kind === "fall");
    const lastFall = falls.reduce<Moment | null>((a, e) => (!a || e.t > a.t ? e : a), null);
    const chosen: Moment[] = [];
    const fits = (m: Moment) => chosen.every((c) => Math.abs(c.t - m.t) >= H.apart);
    if (lastFall) chosen.push({ ...lastFall, kind: "last" });
    const clash = this._events.find((e) => e.kind === "clash");
    if (clash && fits(clash)) chosen.push(clash);
    for (const e of [...this._events].sort((a, b) => b.score - a.score)) {
      if (chosen.length >= H.most) break;
      if (e === lastFall || e === clash || !fits(e)) continue;
      chosen.push(e);
    }
    return chosen.sort((a, b) => a.t - b.t);
  }
}

/** A camera shot: distance, pitch, and its turn about the moment (relative to looking across the field, from -z) */
interface Shot { radius: number; beta: number; alpha: number; orbit: number; y: number }
const SHOTS: Record<MomentKind, Shot[]> = {
  clash: [{ radius: 11, beta: 1.3, alpha: 0.35, orbit: 0.05, y: 0.9 }],
  fall: [{ radius: 7.5, beta: 1.4, alpha: -0.55, orbit: 0.1, y: 0.8 }, { radius: 9, beta: 1.2, alpha: 0.8, orbit: -0.08, y: 0.9 }, { radius: 6.5, beta: 1.45, alpha: 2.4, orbit: 0.12, y: 0.7 }],
  blast: [{ radius: 16, beta: 0.95, alpha: 0.2, orbit: 0.04, y: 0.6 }, { radius: 13, beta: 1.15, alpha: -0.9, orbit: 0.05, y: 0.8 }],
  last: [{ radius: 7, beta: 1.4, alpha: 0.6, orbit: 0.14, y: 0.8 }],
};

/** Between moments: the fight from over it, as near as leaves four in five of the men in the frame (from 34 m, as it was, they were specks on a lawn).
 *  A gap shorter than `short` s of the battle, under half a second to watch, stays on the shot it has */
const BETWEEN = { least: 14, most: 32, beta: 1.12, up: 0.6, share: 0.8, room: 3, short: 2 };

export class Director {
  private _moments: Moment[] = [];
  private _current = -1;
  private _shot: Shot | null = null;
  private _begins = false;
  active = false;
  /** Turns a planned shot to where its moment can be seen from, among the bodies on the field (ui/battleView.ts) */
  scout: Scout | null = null;
  bodies: () => Body[] = () => [];
  /** The camera is about to be cut to a moment: whatever else was moving it lets go */
  onCut: (() => void) | null = null;

  constructor(private readonly _camera: ArcRotateCamera) {}

  start(moments: Moment[]): void {
    this._moments = moments;
    this._current = -1;
    this._shot = null;
    this.active = this._begins = moments.length > 0;
  }

  stop(): void { this.active = false; this._current = -1; this._shot = null; }

  /** The moment being watched at world time t, if any */
  private _momentAt(t: number): number {
    const H = HIGHLIGHTS;
    return this._moments.findIndex((m) => t >= m.t - H.lead && t <= m.t + H.tail);
  }

  /** How fast the battle should run at world time t: slow about a moment, full speed in its window, fast between */
  rateAt(t: number): number {
    if (!this.active) return 1;
    const H = HIGHLIGHTS;
    const k = this._momentAt(t);
    if (k < 0) {
      // nothing left to see: let it run out at speed; just before a window, full speed so it is not overshot
      const next = this._moments.find((m) => m.t - H.lead > t);
      if (next && next.t - H.lead - t < 0.6) return 1;
      return H.fast;
    }
    const d = t - this._moments[k].t;
    return d >= H.slowFrom && d <= H.slowTo ? H.slow : 1;
  }

  /** Whether the replay is between moments (racing) */
  racing(t: number): boolean { return this.active && this._momentAt(t) < 0; }

  /** Once a drawn frame: the camera on the moment, or following the fight from afar between moments */
  update(t: number, dt: number, focus: { x: number; z: number }): void {
    if (!this.active) return;
    const cam = this._camera;
    const k = this._momentAt(t);
    if (k !== this._current) {
      this._current = k;
      if (k >= 0) {
        // a cut: straight to the moment's shot, a different one each time its kind comes round
        this.onCut?.();
        const m = this._moments[k];
        const list = SHOTS[m.kind];
        const seen = this._moments.slice(0, k).filter((o) => o.kind === m.kind).length;
        this._shot = list[seen % list.length];
        const s = this._shot;
        cam.upperBetaLimit = Math.max(cam.upperBetaLimit ?? s.beta, s.beta + 0.05);
        cam.lowerRadiusLimit = Math.min(cam.lowerRadiusLimit ?? s.radius, s.radius - 0.5);
        const all = this.bodies(), y = groundHeightAt(m.x, m.z), plan = { alpha: -Math.PI / 2 + s.alpha, beta: s.beta, radius: s.radius, target: { x: m.x, y: y + s.y, z: m.z } };
        // a giant beside it is in the picture whole: the lens looks between the two, from as far off as holds both (aimed at the man, it cut the Mammoth in half)
        const off = (b: Body): number => Math.hypot(b.x - m.x, b.z - m.z), giant = all.filter((b) => b.h > 3 && off(b) < 11).sort((a, b) => off(a) - off(b))[0];
        if (giant) {
          const d = off(giant), half = Math.tan(cam.fov / 2), aside = d > giant.r ? (d + giant.r - 1.5) / 2 : 0;
          if (aside) { plan.target.x += ((giant.x - m.x) / d) * aside; plan.target.z += ((giant.z - m.z) / d) * aside; }
          const on = (giant.x - plan.target.x) * Math.cos(plan.alpha) + (giant.z - plan.target.z) * Math.sin(plan.alpha), wide = aside ? (d + giant.r + 1.5) / 2 : d + giant.r;
          plan.radius = Math.min(19, Math.max(plan.radius, on + (giant.h * 1.25) / (1.8 * half), wide / (0.9 * half * cam.getEngine().getAspectRatio(cam))));
          plan.target.y = y + Math.max(plan.target.y - y, Math.min(2.4, giant.h * 0.42));
        }
        let view = plan;
        if (this.scout) {
          // it is of the place, and of whoever stands about it
          const seen: Body[] = [{ x: m.x, y, z: m.z, h: 1.8, r: 0.6, team: 0 }, ...all.filter((b) => Math.hypot(b.x - m.x, b.z - m.z) < 4).slice(0, 7)];
          view = this.scout.shot(plan, seen, all);
        }
        cam.lowerBetaLimit = Math.min(cam.lowerBetaLimit ?? view.beta, view.beta);
        cam.target.set(view.target.x, view.target.y, view.target.z);
        cam.alpha = view.alpha;
        cam.beta = view.beta;
        cam.radius = view.radius;
      } else if (!this._moments.some((m) => m.t > t && m.t - HIGHLIGHTS.lead - t < BETWEEN.short)) this._shot = null;
    }
    if (this._shot) { cam.alpha += this._shot.orbit * dt; return; }
    // between moments the lens draws back and goes after the fight; the replay opens there, on both armies
    const ease = this._begins ? 1 : Math.min(1, dt * 1.6), far = this._between(focus);
    if (this._begins) this.onCut?.();
    this._begins = false;
    cam.lowerRadiusLimit = Math.min(cam.lowerRadiusLimit ?? far, far);
    cam.target.x += (focus.x - cam.target.x) * ease;
    cam.target.z += (focus.z - cam.target.z) * ease;
    cam.target.y += (BETWEEN.up + groundHeightAt(cam.target.x, cam.target.z) - cam.target.y) * ease;
    cam.radius += (far - cam.radius) * ease;
    cam.beta += (BETWEEN.beta - cam.beta) * ease;
    cam.alpha += (-Math.PI / 2 - cam.alpha) * ease;
  }

  /** How far off the fight is seen from between its moments */
  private _between(focus: { x: number; z: number }): number {
    const B = BETWEEN, half = Math.tan(this._camera.fov / 2) * Math.min(1.7, this._camera.getEngine().getAspectRatio(this._camera));
    // (across the picture a metre of the field is a metre; into it, seen from this height, a good deal less)
    const off = this.bodies().map((b) => Math.max(Math.abs(b.x - focus.x), 0.6 * Math.abs(b.z - focus.z)) + b.r).sort((a, b) => a - b);
    return Math.min(B.most, Math.max(B.least, off.length ? B.room + off[Math.floor((off.length - 1) * B.share)] / half : 0));
  }
}
