// Where the battle's camera stands. It was one fixed place, low and side-on to the middle between the armies (cameraController.ts swoopToBattle):
// right on an open field, but on a third of the maps behind a house, inside a wall or under the hill the armies fought on, and on the long maps an
// empty lawn for six seconds until they met in it. The side-on view is still the first choice and is kept wherever it shows the fight. What is new:
//   the eye         a little over the men's heads, tilted so that those it shows are in the middle of the frame. From their knees, looking up, two thirds
//                   of the picture were sky and the workshop's wall, and an army was its front rank
//   the scout       rates a place by how many of the men it would show, with the scenery and any great body before the lens in the way (sightlines.ts)
//   the charge      armies far apart are not waited for on an empty lawn: the lens runs behind the men of one of them, the enemy coming on ahead,
//                   and swings round to the side as the lines meet
//   the way there   down from above and then level, not at a slant through the houses (cameraController.ts advanceTransition)
//   a blocked view  goes round, or up until it looks over what is in the way, and comes down again once the lower view is clear
//   the ground      it stands on the drawn ground, a hill's height included
// It moves the page's camera and nothing else. The player's own move of the camera ends it, as before.
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { groundHeightAt } from "../map/terrain";
import { EYE_ROOM, type Sightlines } from "./sightlines";
import type { CameraViewState } from "./cameraController";

/** A part of something that lies there: `r` round its middle, from `y` up `h` */
export interface Lump { x: number; z: number; r: number; y: number; h: number }
/** What lies there as it is, in lumps, none of which reaches farther than `round` from the middle of all of it */
export interface Heap { round: number; lumps: readonly Lump[] }
/** A living body as the camera sees it: where its feet are (on the drawn ground), its height and its girth. One that lies dead has a `heap` once it has been looked at */
export interface Body { x: number; y: number; z: number; h: number; r: number; team: number; heap?: Heap }

/** Whether `o`, which lies there, is in the way of a look `long` metres along (dx, dy, dz), of length 1, from the eye. The end of the way is let be: whoever is looked at stands there */
export function heapHides(o: { x: number; z: number; heap?: Heap }, ex: number, ey: number, ez: number, dx: number, dy: number, dz: number, long: number): boolean {
  const flat = dx * dx + dz * dz || 1e-6, round = o.heap?.round ?? 0, by = clamp(((o.x - ex) * dx + (o.z - ez) * dz) / flat, 0, long);
  if (!o.heap || Math.hypot(ex + dx * by - o.x, ez + dz * by - o.z) > round) return false;
  return o.heap.lumps.some((l) => {
    const t = ((l.x - ex) * dx + (l.z - ez) * dz) / flat, y = ey + dy * t;
    return t > 0 && t < long - 0.4 && y > l.y && y < l.y + l.h && Math.hypot(ex + dx * t - l.x, ez + dz * t - l.z) < l.r;
  });
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const ease = (a: number, b: number, v: number): number => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const turnTo = (from: number, to: number): number => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

export class Scout {
  /** The great beasts and machines that lie dead: no one looks for them, but they hide who stands behind */
  fallen: () => readonly Body[] = () => [];
  constructor(readonly sight: Sightlines, private readonly _camera: ArcRotateCamera) {}

  get aspect(): number { return this._camera.getEngine().getAspectRatio(this._camera); }

  /**
   * How well the lens would do at a place, 0 to 1: the share of `seen` in its frame with nothing between, less for a frame whose near half is filled
   * by something else. 0 where it cannot stand: off the set, in the ground, or up against something. Of `bodies`, those close before the lens and
   * the great ones hide what is behind them.
   */
  rate(view: CameraViewState, seen: readonly Body[], bodies: readonly Body[] = [], fov = this._camera.fov): number {
    const { sight } = this, sinB = Math.sin(view.beta), cosB = Math.cos(view.beta), ca = Math.cos(view.alpha), sa = Math.sin(view.alpha);
    const ex = view.target.x + view.radius * ca * sinB, ey = view.target.y + view.radius * cosB, ez = view.target.z + view.radius * sa * sinB;
    if (!seen.length || Math.abs(ex) > EYE_ROOM.x || Math.abs(ez) > EYE_ROOM.z || ey < groundHeightAt(ex, ez) + 0.35 || sight.dense(ex, ey, ez) > 0.35) return 0;
    const up = Math.tan(fov / 2), across = up * this.aspect;
    const fx = -ca * sinB, fy = -cosB, fz = -sa * sinB, rx = -sa, rz = ca, ux = -ca * cosB, uy = sinB, uz = -sa * cosB;
    const fallen = this.fallen(), heaps = fallen.filter((b) => b.heap);
    const near = [...bodies, ...fallen].filter((b) => { const d = Math.hypot(b.x - ex, b.z - ez); return !b.heap && (d < 2.4 || (d < Math.max(7, b.r + 5) && (b.r > 0.7 || b.h > 2.6))); });
    /** What the bodies before the lens leave of the sight along a line `long` metres in the direction given */
    const past = (dx: number, dy: number, dz: number, long: number): number => {
      const flat = dx * dx + dz * dz || 1e-6;
      for (const b of near) {
        const t = ((b.x - ex) * dx + (b.z - ez) * dz) / flat;
        if (t < 0 || t > long - b.r - 0.3 || Math.hypot(ex + dx * t - b.x, ez + dz * t - b.z) > b.r) continue;
        const y = ey + dy * t;
        if (y > b.y - 0.2 && y < b.y + b.h) return 0.1;
      }
      return heaps.some((b) => heapHides(b, ex, ey, ez, dx, dy, dz, long)) ? 0.1 : 1;
    };
    let shown = 0;
    for (const b of seen) for (const k of [0.45, 0.9]) {
      const dx = b.x - ex, dy = b.y + b.h * k - ey, dz = b.z - ez, deep = dx * fx + dy * fy + dz * fz;
      if (deep < 1 || Math.abs(dx * rx + dz * rz) > deep * across * 0.94 || Math.abs(dx * ux + dy * uy + dz * uz) > deep * up * 0.92) continue;
      const l = Math.hypot(dx, dy, dz);
      shown += 0.5 * sight.clear(ex, ey, ez, b.x, b.y + b.h * k, b.z, 0.5 + b.r) * past(dx / l, dy / l, dz / l, l);
    }
    if (shown === 0) return 0;
    // a giant's belly is no picture
    if (near.some((b) => b.h > 3 && Math.hypot(b.x - ex, b.z - ez) - b.r < b.h * 0.8 && (b.x - ex) * fx + (b.z - ez) * fz > 0)) shown *= 0.5;
    // the frame itself: fifteen looks across it, most weight on its middle, as far as the fight or down to the ground
    const floor = groundHeightAt(view.target.x, view.target.z) + 0.3;
    let open = 0, all = 0;
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
      const a = i * 0.42 * across, c = j * 0.62 * up, l = Math.hypot(1, a, c), w = 3 - Math.abs(i);
      const dx = (fx + rx * a + ux * c) / l, dy = (fy + uy * c) / l, dz = (fz + rz * a + uz * c) / l;
      const go = dy < -0.01 ? Math.min(view.radius * 0.8, Math.max(0, (floor - ey) / dy)) : view.radius * 0.8;
      all += w;
      open += w * sight.clear(ex, ey, ez, ex + dx * go, ey + dy * go, ez + dz * go) * past(dx, dy, dz, go);
    }
    // a post at its edge is a frame for it, a rock over a third of it is not
    return (shown / seen.length) * (0.25 + 0.75 * (open / all) ** 1.8);
  }

  /** A shot of a place (a replay's moment): as it was planned if that shows it, else the nearest turn, or a higher one, that does */
  shot(plan: CameraViewState, seen: readonly Body[], bodies: readonly Body[], fov = this._camera.fov): CameraViewState {
    let best = plan, most = -1;
    for (const [i, turn] of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.3, -2.3, Math.PI].entries()) for (const [j, up] of [0, 0.22, 0.44, 0.7].entries()) {
      const view = { ...plan, alpha: plan.alpha + turn, beta: Math.max(0.35, plan.beta - up) };
      const worth = this.rate(view, seen, bodies, fov) * (1 - 0.025 * i) * (1 - 0.09 * j);
      if (worth > 0.8) return view;
      if (worth > most) { most = worth; best = view; }
    }
    return best;
  }

  /** Whether the lens can glide from one view to another without going through anything or losing sight of what it looks at */
  way(from: CameraViewState, to: CameraViewState): boolean {
    for (let u = 0.1; u < 0.95; u += 0.1) {
      const alpha = mix(from.alpha, to.alpha, u), beta = mix(from.beta, to.beta, u), radius = mix(from.radius, to.radius, u);
      const x = mix(from.target.x, to.target.x, u), y = mix(from.target.y, to.target.y, u), z = mix(from.target.z, to.target.z, u);
      const ex = x + radius * Math.cos(alpha) * Math.sin(beta), ey = y + radius * Math.cos(beta), ez = z + radius * Math.sin(alpha) * Math.sin(beta);
      if (this.sight.dense(ex, ey, ez) > 0.5 || this.sight.clear(ex, ey, ez, x, y, z, radius * 0.4) < 0.2) return false;
    }
    return true;
  }

  /** How far from `target` a camera behind a man can stand that way without going into the scenery or the ground */
  room(target: { x: number; y: number; z: number }, alpha: number, beta: number, radius: number): number {
    const dx = Math.cos(alpha) * Math.sin(beta), dy = Math.cos(beta), dz = Math.sin(alpha) * Math.sin(beta);
    let far = radius;
    for (let d = 1.4; d <= radius; d += 0.35) {
      const x = target.x + dx * d, y = target.y + dy * d, z = target.z + dz * d;
      if (y < groundHeightAt(x, z) + 0.3 || this.sight.clear(target.x + dx, target.y + dy, target.z + dz, x, y, z) < 0.35) { far = Math.max(1.4, d - 0.6); break; }
    }
    return far;
  }
}

/** A view of the fight as its few numbers: the side it is seen from, how far off, how high the eye is over the ground there, the place, and that ground's height */
interface Stand { alpha: number; radius: number; lift: number; x: number; z: number; ground: number }

/** What the battle tells the camera each step (main.ts computeBattleFocus) */
export interface Fight { x: number; z: number; tall?: number; landing?: { x: number; z: number }; launched?: number }

/** Heights over the ground to look from, m, lowest first: that one shows the ranks behind the first over its hats */
const LIFTS = [2.3, 3.3, 4.5, 6.2, 8.6, 11.8, 16];
/** The distance a view needs for each metre it stands over the men: at 1.55 it looks down at forty degrees */
const STEEP = 1.55;
/** The tilt that puts those it shows in the middle of the frame: from how far round the place they count, m, a giant from farther; how far into the air it goes
 *  after a man flung up, m (after him all the way it was left looking at the sky when he was down again); how far under the middle they stand, radians; what is
 *  over a man's head for his weapon and hat, of his height; how much of a crowd's nearest feet and highest heads may be left out; and between which tilts it stays */
const AIM = { round: 9, giants: 15, leap: 1.2, under: 0.03, over: 0.18, near: 0.12, high: 0.1, least: -0.75, most: 0.16 };
/** Men who have still to find each other, late in a battle: from how far off and how high both are seen */
const WIDE = { radius: 30, lift: 8 };
/** On a screen taller than it is wide the fight is seen from higher up still, in depth */
const TALL = { aspect: 0.85, lift: 4.6 };
/** The charge: from how far apart it is joined, m; between which gaps the lens leaves the runners for the clash; how high it is over them; how far round from straight behind, best first */
const CHARGE = { from: 15, near: 6, far: 14, lift: 2.3, turns: [0.38, -0.38, 0.62, -0.62, 0.15, -0.15, 0.95, -0.95] };
/** How much of the half frame the lens gives to men thrown clear, for one or two and for `from` or more at once: it went after every man to where he came
 *  down, and one tossed thirty metres off by a mammoth took it from the fight to an empty lawn for three seconds */
const THROWN = { one: 0.3, many: 0.6, from: 3 };
const LOOK_EVERY = 0.3;
/** What a crane can do: how fast the lens goes up or down, m/s, and round, radians a second and m/s; the seconds it takes to a new tilt, and up a step in the ground under it */
const CRANE = { climb: 7, turn: 0.95, swing: 11, tilt: 0.8, step: 0.3 };
/** Bearings from which the painted backdrop stands behind the fight; from the others the workshop does */
const painted = (alpha: number): boolean => Math.sin(alpha) < -0.12;

/** A number drawn to its goal as by a well-damped spring, about `time` seconds, no faster than `top` a second */
class Drawn {
  v = 0;
  private _speed = 0;
  set(v: number): void { this.v = v; this._speed = 0; }
  to(goal: number, time: number, dt: number, top = Infinity): number {
    const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), off = clamp(this.v - goal, -top * time, top * time), aim = this.v - off;
    const t = (this._speed + w * off) * dt;
    this._speed = (this._speed - w * t) * e;
    return this.v = aim + (off + t) * e;
  }
}

type Place = { x: number; z: number };
const middle = (list: readonly Body[]): Place => ({ x: list.reduce((sum, b) => sum + b.x, 0) / list.length, z: list.reduce((sum, b) => sum + b.z, 0) / list.length });
const nearest = (list: readonly Body[], to: Place): Body[] => list.slice().sort((a, b) => Math.hypot(a.x - to.x, a.z - to.z) - Math.hypot(b.x - to.x, b.z - to.z));
/** Up to `n` of a list, spread evenly through it */
const some = (list: readonly Body[], n: number): Body[] => (list.length <= n ? list.slice() : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));
/** Where the front half of an army is: those nearest the enemy */
const front = (own: readonly Body[], foe: readonly Body[]): Place => middle(foe.length ? nearest(own, middle(foe)).slice(0, Math.ceil(own.length / 2)) : own);

/** What a view is to show: whom, about which place, from which heights, and how far off at each bearing */
interface Subject { at: Place; ground: number; seen: Body[]; others: Body[]; lifts: number[]; off: (alpha: number) => number }
/** A bearing and a height for it, how well it does, and what that is worth with the low and near places preferred */
interface Found { worth: number; q: number; alpha: number; lift: number; far: number }

export class BattleView {
  active = false;
  /** What the camera was last told, so a move of the player's is known from ours */
  told: CameraViewState | null = null;
  /** What the opening settled on, for the checks */
  opened: { charge: number | null; found: Found } | null = null;
  private readonly _now = { alpha: new Drawn(), radius: new Drawn(), lift: new Drawn(), x: new Drawn(), z: new Drawn(), ground: new Drawn(), tilt: new Drawn(), step: new Drawn() };
  private _goal: Stand = { alpha: 0, radius: 10, lift: LIFTS[0], x: 0, z: 0, ground: 0 };
  /** Whom it is showing, as they stood at the last look: what the tilt goes by */
  private _seen: Body[] = [];
  /** The side the fight is seen from; a charge has its own until the lines meet */
  private _side = 0;
  /** Armies that hold their ground and shoot: seen from behind the nearer line, from this far off, and not followed until they close */
  private _held = 0;
  private _heldAt: Place = { x: 0, z: 0 };
  /** The most men in the air at once since the lens began to lean to where they come down */
  private _thrown = 0;
  /** Whose charge the lens runs with, from what bearing, and how much of the view is the charge's still, 1 to 0 */
  private _charge: { team: number; alpha: number; in: number } | null = null;
  /** The height it has gone up to, to see over something (null: down where it belongs), and how much farther off it stands for it */
  private _over: { lift: number | null; far: number } = { lift: null, far: 1 };
  private _wait = 0;
  private _calm = 0;
  private _blind = 0;
  /** The thick of the fight, or in a lull after it the place where the next two will meet; null before the first blows */
  private _fight: Place | null = null;
  private _fought = false;

  constructor(private readonly _scout: Scout, private readonly _bodies: () => Body[], private readonly _fov: () => number) {}

  get charging(): boolean { return this._charge !== null; }

  stop(): void { this.active = false; this.told = null; }

  /** The battle opens: `plan` is the view as it always was, and the first one tried. Returns where to swoop to. */
  begin(plan: CameraViewState, held: boolean): CameraViewState {
    const g = this._goal, n = this._now;
    this.active = true;
    this._held = held ? plan.radius : 0;
    this._blind = this._calm = this._thrown = 0;
    this._wait = LOOK_EVERY;
    this._fight = this._charge = null;
    this._fought = false;
    this._over = { lift: null, far: 1 };
    this._side = g.alpha = plan.alpha;
    g.radius = plan.radius; g.lift = this._lowest;
    g.x = plan.target.x; g.z = plan.target.z;
    this._heldAt = { x: g.x, z: g.z };
    this._open();
    this._look(g, true);
    if (this._charge) { const at = this._place(g); g.x = at.x; g.z = at.z; }
    g.ground = groundHeightAt(g.x, g.z);
    n.alpha.set(g.alpha); n.radius.set(g.radius); n.x.set(g.x); n.z.set(g.z); n.ground.set(g.ground);
    n.lift.set(g.lift);
    const s = this._stand(), view = this._compose(s, this._aim(s));
    n.tilt.set(view.beta); n.step.set(this._raised(view, s));
    return this._told(view);
  }

  /** Each step of the battle: where the camera should be now */
  step(focus: Fight, dt: number): CameraViewState {
    const g = this._goal, n = this._now;
    this._wait -= dt;
    this._calm += dt;
    if (this._wait <= 0) { this._wait = LOOK_EVERY; this._look(focus, false); }
    // after the fight, and toward men thrown clear of it, with a pace of slack
    this._thrown = focus.landing ? Math.max(this._thrown, focus.launched ?? 0) : 0;
    const base = this._held ? this._heldAt : this._place(focus), at = focus.landing ? this._lean(base, focus.landing) : base;
    const dx = at.x - g.x, dz = at.z - g.z, off = Math.hypot(dx, dz), over = Math.max(0, off - 0.6) / (off || 1);
    g.x += dx * over; g.z += dz * over;
    g.ground = groundHeightAt(g.x, g.z);
    const top = focus.landing ? 7 : this._charge ? 12 : 4.5;
    n.x.to(g.x, 0.55, dt, top); n.z.to(g.z, 0.55, dt, top); n.ground.to(g.ground, 0.6, dt);
    n.alpha.to(g.alpha, 1.1, dt, Math.min(CRANE.turn, CRANE.swing / n.radius.v));
    n.radius.to(g.radius, g.radius > n.radius.v ? 0.6 : 0.9, dt);
    n.lift.to(g.lift, g.lift > n.lift.v ? 0.75 : 1.1, dt, CRANE.climb);
    // it tilts, and goes up a step in the ground under it, as a crane would: neither at once
    const s = this._stand(), view = this._compose(s, this._aim(s)), step = this._raised(view, s);
    view.beta = n.tilt.to(view.beta, CRANE.tilt, dt);
    view.target.y = s.ground + s.lift + Math.max(n.step.to(step, CRANE.step, dt), step - 0.25) - view.radius * Math.cos(view.beta);
    return this._told(view);
  }

  /** From the fight toward where men thrown clear of it come down, as far as leaves the fight in the frame */
  private _lean(from: Place, to: Place): Place {
    const half = this._now.radius.v * Math.tan(this._fov() / 2) * Math.min(1.8, this._scout.aspect), most = half * (this._thrown >= THROWN.from ? THROWN.many : THROWN.one);
    const k = Math.min(1, most / (Math.hypot(to.x - from.x, to.z - from.z) || 1));
    return { x: mix(from.x, to.x, k), z: mix(from.z, to.z, k) };
  }

  /** How far a view stands over its own height, for the ground under the lens */
  private _raised(view: CameraViewState, s: Stand): number { return view.target.y + view.radius * Math.cos(view.beta) - s.ground - s.lift; }

  private _told(v: CameraViewState): CameraViewState { return this.told = v; }

  private _stand(): Stand {
    const n = this._now;
    return { alpha: n.alpha.v, radius: n.radius.v, lift: n.lift.v, x: n.x.v, z: n.z.v, ground: n.ground.v };
  }

  /** The tilt for a stand, in radians over the level: those it shows about the middle of the frame, a giant whole */
  private _aim(s: Stand): number {
    const ca = Math.cos(s.alpha), sa = Math.sin(s.alpha), ey = s.ground + s.lift, wide = Math.tan(this._fov() / 2) * this._scout.aspect;
    const feet: number[] = [], heads: number[] = [];
    let giant = -Infinity;
    for (const b of this._seen) {
      const dx = b.x - s.x, dz = b.z - s.z, deep = s.radius - dx * ca - dz * sa;
      if (deep < 2 || Math.abs(dz * ca - dx * sa) - b.r > deep * wide) continue;
      const head = Math.atan((b.y + b.h * (b.h > 3 ? 1 : 1 + AIM.over) - ey) / deep);
      feet.push(Math.atan((b.y - ey) / deep)); heads.push(head);
      if (b.h > 3) giant = Math.max(giant, head);
    }
    if (!feet.length) return -Math.asin(clamp((s.lift - 1.1) / s.radius, -0.9, 0.95));
    feet.sort((a, b) => a - b); heads.sort((a, b) => b - a);
    const low = feet[Math.floor(feet.length * AIM.near)], high = Math.max(giant, heads[Math.floor(heads.length * AIM.high)]);
    return clamp((low + high) / 2 + AIM.under, AIM.least, AIM.most);
  }

  /** The camera of a stand: tilted as given, or else at men's chests in the middle of it */
  private _compose(s: Stand, tilt?: number): CameraViewState {
    let lift = s.lift, pitch = 0;
    for (let i = 0; i < 2; i++) {
      pitch = tilt ?? -Math.asin(clamp((lift - 1.1) / s.radius, -0.9, 0.95));
      // never in the ground it stands on, which may be higher than the ground it looks at
      const level = s.radius * Math.cos(pitch), own = groundHeightAt(s.x + Math.cos(s.alpha) * level, s.z + Math.sin(s.alpha) * level) + 0.6 - s.ground;
      if (own <= lift) break;
      lift = own;
    }
    return { alpha: s.alpha, beta: Math.PI / 2 + pitch, radius: s.radius, target: { x: s.x, y: s.ground + lift + s.radius * Math.sin(pitch), z: s.z } };
  }

  /** What the lens is after: the fight, or the middle between the armies while there is none; in a charge, the runners' front rank */
  private _place(focus: Place): Place {
    const base = this._fight ?? focus, c = this._charge;
    if (!c) return base;
    const all = this._bodies(), own = all.filter((b) => b.team === c.team);
    if (!own.length) return base;
    const run = front(own, all.filter((b) => b.team !== c.team));
    return { x: mix(base.x, run.x, c.in), z: mix(base.z, run.z, c.in) };
  }

  /** Who is fighting and where the thick of it is; returns how much ground the armies (in a lull, the next two to meet) still have between them */
  private _read(bodies: readonly Body[]): number {
    const g = this._goal, gaps: number[] = [], busy: Body[] = [];
    for (const a of bodies) {
      let d = Infinity;
      for (const b of bodies) if (b.team !== a.team) { const o = Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r; if (o < d) d = o; }
      if (d < Infinity) gaps.push(d);
      if (d < 1.8) busy.push(a);
    }
    if (busy.length > bodies.length * 0.3) this._held = 0;
    this._fight = gaps.length ? null : middle(bodies);
    if (busy.length >= 2) {
      // the thickest of the fight; the one watched last is kept unless another is plainly thicker
      const thick = (at: Place) => busy.reduce((sum, b) => sum + Math.max(0, 1 - Math.hypot(b.x - at.x, b.z - at.z) / 7), 0);
      let at: Place = g, most = thick(g) * 1.35;
      for (const b of busy) { const t = thick(b); if (t > most) { most = t; at = b; } }
      const round = busy.filter((b) => Math.hypot(b.x - at.x, b.z - at.z) < 7);
      if (round.length) this._fight = middle(round);
      this._fought = true;
    } else if (this._fought && gaps.length) {
      // the middle of what is left of two armies may be an empty field: between the two nearest each other it will go on (and near here, if it can)
      let least = Infinity, gap = 0, two: Body[] = [], mid: Place = g;
      for (const a of bodies) for (const b of bodies) if (a.team < b.team) {
        const d = Math.hypot(a.x - b.x, a.z - b.z), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, cost = d + 0.35 * Math.hypot(x - g.x, z - g.z);
        if (cost < least) { least = cost; gap = d - a.r - b.r; mid = { x, z }; two = [a, b]; }
      }
      // and with those far apart yet, as after a siege's first volleys, with whichever has more of his own about him (the one it is with already, for choice)
      const [one, other] = two.map((a) => bodies.filter((b) => b.team === a.team && Math.hypot(b.x - a.x, b.z - a.z) < 8)).map((own) => ({ at: middle(own), n: own.length }))
        .sort((a, b) => b.n * (Math.hypot(b.at.x - g.x, b.at.z - g.z) < 7 ? 1.4 : 1) - a.n * (Math.hypot(a.at.x - g.x, a.at.z - g.z) < 7 ? 1.4 : 1));
      const k = other ? ease(9, 18, gap) : 0;
      this._fight = { x: mix(mid.x, one.at.x, k), z: mix(mid.z, one.at.z, k) };
      return gap * (1 - 0.7 * k);
    }
    gaps.sort((a, b) => a - b);
    return gaps.length ? gaps[gaps.length >> 1] : 0;
  }

  /**
   * As near as leaves the first rank five metres off the lens (a straggler or two before it do not count: they are the foreground, but none nearer than
   * three), an engine as far, and a giant whole in the height of the frame. A phone held upright sees a narrow strip, and stands farther off.
   */
  private _reach(bodies: readonly Body[], at: Place, alpha: number): number {
    const ca = Math.cos(alpha), sa = Math.sin(alpha), aspect = this._scout.aspect, low = this._lowest, ranks: number[] = [], giants: { on: number; h: number }[] = [];
    let near = 0;
    for (const b of bodies) {
      const dx = b.x - at.x, dz = b.z - at.z, on = dx * ca + dz * sa, giant = b.h > 3;
      if (Math.abs(dz * ca - dx * sa) > (giant ? 9 : 5.5) || on > 13 || on < -9) continue;
      if (giant) { near = Math.max(near, on + (b.h * 1.35) / (1.72 * Math.tan(this._fov() / 2))); giants.push({ on, h: b.h }); }
      else if (b.r > 0.9) near = Math.max(near, on + 5.2 + b.r);
      else ranks.push(on + 5.2 + b.r);
    }
    ranks.sort((a, b) => b - a);
    if (ranks.length) near = Math.max(near, ranks[Math.floor(ranks.length / 9)], ranks[0] - 2.2);
    // and the first rank's feet with a giant's head behind it, both in the frame
    const rank = ranks.length ? ranks[Math.floor(ranks.length / 9)] - 5.2 : -Infinity;
    while (near < 20 && giants.some((o) => Math.atan(low / Math.max(1, near - rank)) + Math.atan((o.h * 1.1 - low) / Math.max(1, near - o.on)) > this._fov() * 0.9)) near += 0.7;
    return clamp(near, 7.5, 20) * (aspect < 1.3 ? Math.min(1.7, Math.sqrt(1.5 / aspect)) : 1);
  }

  /** How far off a view stands: the higher the farther, so it never looks straight down on the men's hats */
  private _off(s: Subject, alpha: number, lift: number, far: number): number {
    return Math.max(s.off(alpha) * far, (lift - 1.1) * STEEP);
  }

  private _rate(s: Subject, alpha: number, lift: number, far: number): number {
    return this._scout.rate(this._compose({ alpha, radius: this._off(s, alpha, lift, far), lift, x: s.at.x, z: s.at.z, ground: s.ground }), s.seen, s.others, this._fov());
  }

  private _worth(s: Subject, q: number, lift: number, far: number): number {
    return (q * (far > 1 ? 0.92 : 1)) / (1 + 0.055 * (lift - s.lifts[0]));
  }

  /** The best height at a bearing */
  private _best(s: Subject, alpha: number): Found {
    const top: Found = { worth: -1, q: 0, alpha, lift: s.lifts[0], far: 1 };
    for (const far of [1, 1.35]) for (const lift of s.lifts) {
      const q = this._rate(s, alpha, lift, far), worth = this._worth(s, q, lift, far);
      if (worth > top.worth) Object.assign(top, { worth, q, lift, far });
    }
    return top;
  }

  /** From a bearing if it will do, else round about it, the nearest turn first; from where the workshop stands behind, only if nothing else will */
  private _round(from: number, enough: number, at: (alpha: number) => Found): Found {
    let top = at(from);
    if (top.worth > enough) return top;
    for (let i = 1; i < 18; i++) {
      const turn = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * (Math.PI / 9), found = at(from + turn);
      found.worth *= (1 - 0.13 * Math.abs(turn)) * (painted(found.alpha) ? 1 : 0.6);
      if (found.worth > top.worth) top = found;
    }
    return top;
  }

  /** Another side, and the height that goes with it */
  private _take(found: Found, s: Subject): void {
    this._side = turnTo(this._side, found.alpha);
    this._rise(found, s);
  }

  /** How low the lens goes down among the men */
  private get _lowest(): number { return this._scout.aspect < TALL.aspect ? TALL.lift : LIFTS[0]; }

  /** The heights to try over a lowest one */
  private _lifts(floor: number): number[] { return [floor, ...LIFTS.filter((l) => l > floor + 0.5)]; }

  /** Where to open: with armies far apart, whose charge to run with; and the side the clash itself will be seen from */
  private _open(): void {
    const g = this._goal, bodies = this._bodies(), at = { x: g.x, z: g.z }, ground = groundHeightAt(at.x, at.z);
    this.opened = null;
    if (!bodies.length) return;
    const armies = [0, 1].map((t) => bodies.filter((b) => b.team === t));
    if (this._read(bodies) > CHARGE.from && !this._held && armies[0].length && armies[1].length) {
      let most = 0.25;
      for (const team of [0, 1]) {
        const run = front(armies[team], armies[1 - team]), foe = front(armies[1 - team], armies[team]), behind = Math.atan2(run.z - foe.z, run.x - foe.x);
        const s: Subject = { at: run, ground: groundHeightAt(run.x, run.z), seen: [...some(nearest(armies[team], run), 9), ...some(armies[1 - team], 5)], others: bodies, lifts: this._lifts(Math.max(this._lowest, CHARGE.lift)), off: (alpha) => this._reach(bodies, run, alpha) };
        for (const turn of CHARGE.turns) {
          const found = this._best(s, behind + turn), worth = found.worth * (1 - 0.12 * Math.abs(turn)) * (painted(found.alpha) ? 1 : 0.6) * (team ? 1 : 1.06);
          if (worth > most) { most = worth; this._charge = { team, alpha: found.alpha, in: 1 }; }
        }
      }
      // the clash from this end of the line or that, whichever is less of a swing
      const c = this._charge as { alpha: number } | null;
      if (c) this._side = turnTo(c.alpha, Math.cos(c.alpha) < Math.cos(this._side) - 0.5 ? Math.PI - this._side : this._side);
    }
    // it must do for the charge and for the clash: the men where they stand, and as many again where the lines will meet
    const ghosts: Body[] = [];
    for (let i = 0; i < 12 && !this._held; i++) {
      const a = i * 2.4, r = 0.8 + 0.28 * i, x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r, y = groundHeightAt(x, z);
      if (this._scout.sight.dense(x, y + 1.3, z) < 0.5) ghosts.push({ x, y, z, h: 1.8, r: 0.4, team: i % 2 });
    }
    const now = this._subject(bodies, at), clash: Subject | null = ghosts.length >= 5 ? { at, ground, seen: ghosts, others: [], lifts: [this._lowest, ...[LIFTS[2], LIFTS[4]].filter((l) => l > this._lowest)], off: () => 10 } : null;
    const found = this._round(this._side, 0.45, (alpha) => {
      if (!clash) return this._best(now, alpha);
      if (this._charge) return this._best(clash, alpha);
      const a = this._best(now, alpha), b = this._best(clash, alpha);
      return { ...a, worth: (a.worth + b.worth) / 2, q: (a.q + b.q) / 2 };
    });
    this.opened = { charge: (this._charge as { team: number } | null)?.team ?? null, found };
    if (found.worth > 0) this._take(found, now);
    if (this._charge) this._over = { lift: null, far: 1 };
  }

  /** The fight as it stands: who is to be seen, from how low and from how far off */
  private _subject(bodies: Body[], at: Place, apart = this._read(bodies)): Subject {
    const c = this._charge, wide = this._held || c ? 0 : clamp((apart - 5) / 30, 0, 1), by = nearest(bodies, at);
    const low = this._lowest, floor = c ? mix(low, Math.max(low, CHARGE.lift), c.in) : mix(low, WIDE.lift, wide);
    const seen = wide > 0.25 || this._held ? [0, 1].flatMap((t) => some(by.filter((b) => b.team === t), 8)) : by.slice(0, 14);
    return { at, ground: groundHeightAt(at.x, at.z), seen, others: bodies, lifts: this._lifts(floor), off: (alpha) => this._held || mix(this._reach(bodies, at, alpha), WIDE.radius, wide) };
  }

  /** Whether the fight can be seen from here, and if not, from where it can */
  private _look(focus: Place, opening = false): void {
    const g = this._goal, bodies = this._bodies();
    if (!bodies.length) return;
    const apart = this._read(bodies), c = this._charge;
    if (c && (c.in = Math.min(c.in, ease(CHARGE.near, CHARGE.far, apart))) === 0) this._charge = null; // the lines have met
    const s = this._subject(bodies, this._held ? { x: g.x, z: g.z } : this._place(focus), apart);
    this._seen = bodies.filter((b) => Math.hypot(b.x - s.at.x, b.z - s.at.z) < (b.h > 3 ? AIM.giants : AIM.round) + b.r).map((b) => ({ ...b, y: Math.min(b.y, groundHeightAt(b.x, b.z) + AIM.leap) }));
    const alpha = this._charge ? mix(this._side, turnTo(this._side, this._charge.alpha), this._charge.in) : this._side;
    const now = Math.max(s.lifts[0], this._over.lift ?? 0), stay = this._worth(s, this._rate(s, alpha, now, this._over.far), now, this._over.far), top = this._best(s, alpha);
    this._blind = !opening && Math.max(top.worth, stay) < 0.22 ? this._blind + 1 : Math.min(0, this._blind);
    if (this._blind >= 3) {
      // nothing of it to be seen from this side at any height: round to another, or, with none better, look again in a while
      const found = this._round(alpha, 1, (a) => this._best(s, a));
      this._blind = -4;
      if (found.worth > Math.max(0.2, top.worth * 1.5)) { this._charge = null; this._take(found, s); }
    } else if (top.lift > now + 0.1 || top.far > this._over.far) {
      // up, or back, as soon as something is in the way
      if (top.worth > stay * 1.15 + 0.04) this._rise(top, s);
    } else if ((top.lift < now - 0.1 || top.far < this._over.far) && (opening || this._calm > 1.2) && top.worth > stay * 0.97) this._rise(top, s); // and down again once the low view has been clear a while
    g.alpha = this._charge ? alpha : this._side;
    g.lift = Math.max(s.lifts[0], this._over.lift ?? 0);
    g.radius = this._off(s, g.alpha, g.lift, this._over.far);
    // on its way from one knot of men to another it keeps off those it passes as well
    const n = this._now;
    if (!opening && !this._held && n.lift.v < 2.6) g.radius = Math.max(g.radius, Math.min(16, this._reach(bodies, { x: n.x.v, z: n.z.v }, n.alpha.v)));
  }

  /** Another height at the same bearing */
  private _rise(found: Found, s: Subject): void {
    this._over = { lift: found.lift > s.lifts[0] + 0.1 ? found.lift : null, far: found.far };
    this._calm = 0;
  }
}
