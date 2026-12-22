// The fingers on the battlefield. The mouse is Babylon's (cameraController.ts, whose buttons it answers to leave every finger alone); a finger is ours:
//   over the field (placement)   it holds the ground: the spot under it stays under it, dragged any way. Two hold it together, so a pinch zooms about
//                                them and a twist turns the field with them
//   in the battle                it turns the lens where it stands, the scene going with the finger. A pinch brings what is between two fingers nearer
//                                or sends it off, the lens rising over the field the farther it goes, and coming down again as it came up; a twist goes
//                                round it. Moving is the stick's and the arrows' (index.html #touchStick), so a thumb on them is no part of a pinch
// A touch that stays put is a tap, and a man set down (main.ts). It moves the page's camera and nothing else, picks nothing in the scene (a ray is worked
// out from the camera's own numbers and marched over the drawn ground), and draws no random numbers, so the battle does not know of it.
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { groundHeightAt } from "../map/terrain";
import type { Body } from "./battleView";
import { EYE_ROOM } from "./sightlines";

/** What the fingers ask of the camera's owner */
export interface TouchHost {
  /** The battle's view, where a finger turns the lens; otherwise the field from above, where it holds the ground */
  inBattle(): boolean;
  /** Something else is moving the camera, and is to finish first: a swoop, the replay, a unit held by hand */
  busy(): boolean;
  /** The player takes the battle's camera: nothing else moves it from here on */
  take(): void;
  /** Holds the aim point to the island; true if it had left it */
  clamp(): boolean;
  /** The living, on the drawn ground */
  bodies(): readonly Body[];
}

interface Point { x: number; y: number; z: number }
/** A finger: where it is, and where it came down. `up`: it has left the screen, and the next frame is still to hear how far it went first */
interface Finger { x: number; y: number; x0: number; y0: number; up?: true }
/** What two fingers hold, and how near the lens may come to it */
interface Grip extends Point { near: number }
/** The fingers down at a frame, as one: how many (two at most), which, their middle, how far apart and at what angle */
interface Hold { n: number; key: string; x: number; y: number; gap: number; angle: number }

/** Pixels either way before a touch is a drag. The engine's own measure of a tap (InputManager.DragMovementThreshold), so one touch never does both */
const SLOP = 10;
/** A pinch is never quite straight: how far two fingers turn before the view turns with them, radians, or each along its arc, pixels */
const TWIST = { turn: 0.12, arc: 8 };
/** Fingers all but touching say little of either, and may cross: how close, pixels, and the most one frame may make of them, times and radians */
const CLOSE = { gap: 44, times: 1.8, turn: 0.4 };
/** A finger that leaves the screen moving: how long the view runs on after it, seconds, and its speed at most and at least, pixels a second */
const GLIDE = { time: 0.16, most: 2600, least: 60 };
/** The least a swipe across the screen's whole width turns the lens, radians: held upright a phone shows eighteen degrees, and a turn right round took twenty swipes */
const SWEEP = 0.7;
/** How far the lens tips, from straight up: nearly down at its own feet, and up at the sky as far as there is a sky painted */
const TIP = { down: 0.16, up: Math.PI / 2 + 0.42 };
/** How far off a pinch may send what it holds, m */
const FAR = 95;
/** The least the lens stands over the ground, and the most, m; and what its near plane cuts off, which the ground may not reach (the lens looking down) */
const EYE = { low: 0.42, high: 72, near: 1.05 };
/** The stick's pace beside a fight, m/s (faster from farther off), and the arrows'; the seconds they take to set off and stop */
const WALK = { pace: 8.5, climb: 4.5, ease: 0.09 };

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number): number => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** How high over what it looks at a lens this far off belongs, as an angle: in the grass beside the men, looking down on the field from across it */
const over = (off: number): number => 1 - Math.exp(-Math.max(0, off - 10) / 34);

export class TouchCamera {
  /** The stick: how hard it is pushed right and forward, -1 to 1; and the arrows, 1 up and -1 down (main.ts) */
  readonly stick = { x: 0, y: 0 };
  lift = 0;
  private readonly _down = new Map<number, Finger>();
  private _was: Hold | null = null;
  /** The touch has moved, and is no tap */
  private _drag = false;
  private _grip: Grip | null = null;
  /** How far apart the fingers were as they took hold, how far they have turned since, and whether the view turns with them yet */
  private _gap = 0;
  private _twist = 0;
  private _turning = false;
  /** The finger's speed, pixels a second, and where it left the screen: what the view runs on by */
  private readonly _run = { x: 0, y: 0, atX: 0, atY: 0 };
  /** How much of the lens's height over the field a pinch gave it, as an angle, to take back as it comes in again */
  private _risen = 0;
  private readonly _pace = { x: 0, y: 0, up: 0 };
  /** The ground's height under the lens, as it goes over it */
  private _level: number | null = null;
  /** How far off what the lens looks at is, and how long till it is looked at again */
  private _far = 10;
  private _look = 0;
  private _box = { left: 0, top: 0, width: 1, height: 1 };

  constructor(private readonly _camera: ArcRotateCamera, canvas: HTMLCanvasElement, private readonly _host: TouchHost) {
    const measure = (): void => { const b = canvas.getBoundingClientRect(); this._box = { left: b.left, top: b.top, width: b.width || 1, height: b.height || 1 }; };
    measure();
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      if ([...this._down.values()].every((f) => f.up)) { this._down.clear(); this._drag = false; this._run.x = this._run.y = 0; measure(); }
      const x = e.clientX - this._box.left, y = e.clientY - this._box.top;
      this._down.set(e.pointerId, { x, y, x0: x, y0: y });
    });
    // (one whose touch the title or a cover took is not in the list, and its moves are nothing to us)
    const move = (e: PointerEvent): void => { const f = this._down.get(e.pointerId); if (f && !f.up) { f.x = e.clientX - this._box.left; f.y = e.clientY - this._box.top; } };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", move);
    // a finger that lifts is let go by the next frame, not here: on a phone that stumbles a whole swipe comes and goes between two of them
    for (const up of ["pointerup", "pointercancel", "lostpointercapture"] as const) canvas.addEventListener(up, (e) => { const f = this._down.get(e.pointerId); if (f) f.up = true; });
    window.addEventListener("blur", () => this._down.clear());
    window.addEventListener("resize", measure);
  }

  /** The camera has been put somewhere (a battle's opening, its result, the field again): what the fingers were about is over, and a thumb still down pushes nothing */
  rest(): void {
    this._still();
    this.stick.x = this.stick.y = this.lift = 0;
  }

  private _still(): void {
    this._risen = 0;
    this._run.x = this._run.y = this._pace.x = this._pace.y = this._pace.up = 0;
    this._grip = this._level = null;
  }

  /** A frame on: what the fingers, the stick and the arrows did since the last */
  step(dt: number): void {
    const host = this._host, battle = host.inBattle();
    if (host.busy()) { this._was = null; this._still(); }
    else { this._follow(dt, battle); if (battle) this._walk(dt); }
    for (const [id, f] of this._down) if (f.up) this._down.delete(id);
  }

  /** The fingers on the picture */
  private _follow(dt: number, battle: boolean): void {
    const now = this._fingers(battle), fresh = this._was?.key !== now?.key;
    let was = this._was;
    this._was = now;
    if (!now) { this._glide(dt, battle); return; }
    if (fresh || !was) {
      // a finger came or went: they take hold afresh, from where they are
      was = now;
      this._grip = null;
      this._gap = now.gap;
      this._twist = 0;
      this._turning = false;
      this._run.x = this._run.y = 0;
      if (now.n === 2) this._drag = true;
      if (this._drag) return;
    }
    const [f] = this._down.values();
    if (!this._drag) {
      // no tap any more: it takes hold where it left off being one, however far it has come since the last frame
      const dx = f.x - f.x0, dy = f.y - f.y0, k = SLOP / Math.max(Math.abs(dx), Math.abs(dy), 1e-6);
      if (k >= 1) return;
      this._drag = true;
      was = { ...now, x: f.x0 + dx * k, y: f.y0 + dy * k };
    }
    if (battle) this._turnLens(was, now); else this._dragField(was, now);
    this._run.atX = now.x; this._run.atY = now.y;
    // (one that has lifted moved for only some of this frame, and runs on at the speed it had; one that came since the last frame too had none)
    if (f.up) return;
    const k = 1 - Math.exp(-dt / 0.03), one = now.n === 1 && dt > 0;
    this._run.x += ((one ? (now.x - was.x) / dt : 0) - this._run.x) * k;
    this._run.y += ((one ? (now.y - was.y) / dt : 0) - this._run.y) * k;
  }

  /** Once the lens is the player's: what it looks at is kept in focus, and it in the room. `radius`, the distance in focus, is also what the haze and the shadows go by */
  focus(dt: number): void {
    const c = this._camera, e = this._eye(), held = this._was?.n === 2 ? this._grip : null;
    if (held) { const f = this._axes().f; this._far = (held.x - e.x) * f.x + (held.y - e.y) * f.y + (held.z - e.z) * f.z; }
    else if ((this._look -= dt) <= 0) {
      this._look = 0.12;
      const at = this._between(this._box.width / 2, this._box.height / 2, this._box.height * 0.14);
      this._far = Math.hypot(at.x - e.x, at.y - e.y, at.z - e.z);
    }
    c.radius += (clamp(this._far, 2, 70) - c.radius) * (1 - Math.exp(-dt / (held ? 0.1 : 0.3)));
    this._stand(e);
  }

  // ---- over the field ----

  private _dragField(was: Hold, now: Hold): void {
    const c = this._camera, held = this._grip ??= { ...this._ground(was.x, was.y), near: 0 };
    if (now.n === 2) {
      c.alpha += this._turned(was, now);
      c.radius = clamp(c.radius * this._times(was, now), c.lowerRadiusLimit ?? 1, c.upperRadiusLimit ?? 1e4);
    }
    const at = this._plane(now.x, now.y, held.y);
    c.target.x += held.x - at.x;
    c.target.z += held.z - at.z;
    // at the island's rim the ground slips under the finger, and is held where it is by then: the way back is not owed first
    if (this._host.clamp()) this._grip = { ...this._plane(now.x, now.y, held.y), near: 0 };
  }

  /** Lifted while moving, a finger leaves the view running on a little the way it went */
  private _glide(dt: number, battle: boolean): void {
    const v = this._run, speed = Math.hypot(v.x, v.y);
    if (!this._drag || speed < GLIDE.least) { v.x = v.y = 0; return; }
    const k = Math.min(1, GLIDE.most / speed) * dt, dx = v.x * k, dy = v.y * k, slow = Math.exp(-dt / GLIDE.time);
    v.x *= slow; v.y *= slow;
    if (battle) { this._turn(dx, dy); return; }
    const c = this._camera, from = this._ground(v.atX, v.atY), to = this._plane(v.atX + dx, v.atY + dy, from.y);
    c.target.x += from.x - to.x;
    c.target.z += from.z - to.z;
    if (this._host.clamp()) v.x = v.y = 0;
  }

  // ---- in the battle ----

  private _turnLens(was: Hold, now: Hold): void {
    this._host.take();
    this._turn(now.x - was.x, now.y - was.y);
    if (now.n < 2) return;
    const held = this._grip ??= this._between(now.x, now.y, Math.max(60, now.gap / 2));
    this._draw(held, this._times(was, now), this._turned(was, now));
  }

  /** The lens turned where it stands, so that the scene goes these pixels across the screen (farther, on a screen held upright) */
  private _turn(dx: number, dy: number): void {
    const c = this._camera, e = this._eye(), a = Math.max(this._pixel(), SWEEP / this._box.width);
    c.alpha += (dx * a) / Math.max(0.4, Math.sin(c.beta));
    c.beta = clamp(c.beta + dy * a, TIP.down, TIP.up);
    this._stand(e);
  }

  /** What is held brought so many times as far off, and the lens round it by an angle; it stays where it is in the frame */
  private _draw(held: Grip, times: number, round: number): void {
    const c = this._camera, e = this._eye(), dx = held.x - e.x, dy = held.y - e.y, dz = held.z - e.z, off = Math.hypot(dx, dy, dz) || 1;
    const a = this._axes(), qr = (dx * a.r.x + dy * a.r.y + dz * a.r.z) / off, qu = (dx * a.u.x + dy * a.u.y + dz * a.u.z) / off, qf = (dx * a.f.x + dy * a.f.y + dz * a.f.z) / off;
    const to = clamp(off * times, Math.min(off, held.near), Math.max(off, FAR));
    // going off it rises, as far as belongs to a lens that far away and no farther; coming in it gives back what it rose
    const more = over(to) - over(off), high = Math.asin(clamp(-dy / off, -1, 1));
    const rise = more > 0 ? clamp(over(to) - high, 0, more) : -Math.min(this._risen, -more);
    this._risen += rise;
    c.alpha += round;
    c.beta = clamp(c.beta - rise, TIP.down, TIP.up);
    const { r, u, f } = this._axes();
    this._stand({ x: held.x - (r.x * qr + u.x * qu + f.x * qf) * to, y: held.y - (r.y * qr + u.y * qu + f.y * qf) * to, z: held.z - (r.z * qr + u.z * qu + f.z * qf) * to }, held);
  }

  /** The stick and the arrows: along the ground the way the lens looks, and up and down, setting off and stopping softly */
  private _walk(dt: number): void {
    const v = this._pace, k = 1 - Math.exp(-dt / WALK.ease), still = this.stick.x === 0 && this.stick.y === 0 && this.lift === 0;
    v.x += (this.stick.x - v.x) * k; v.y += (this.stick.y - v.y) * k; v.up += (this.lift - v.up) * k;
    if (still && Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.up) < 0.004) { v.x = v.y = v.up = 0; this._level = null; return; }
    this._host.take();
    const c = this._camera, e = this._eye(), sa = Math.sin(c.alpha), ca = Math.cos(c.alpha);
    const clear = e.y - groundHeightAt(e.x, e.z), pace = WALK.pace * Math.sqrt(clamp(Math.max(c.radius, clear * 1.5), 9, 90) / 9) * dt;
    const level = this._level ??= groundHeightAt(e.x, e.z);
    e.x += (-sa * v.x - ca * v.y) * pace;
    e.z += (ca * v.x - sa * v.y) * pace;
    // low down it goes over the ground as that lies, a little ahead of itself; from high up it keeps its height
    const ahead = Math.hypot(v.x, v.y) > 0.05 ? 1.6 : 0, dx = -sa * v.x - ca * v.y, dz = ca * v.x - sa * v.y;
    this._level = level + (Math.max(groundHeightAt(e.x, e.z), groundHeightAt(e.x + dx * ahead, e.z + dz * ahead)) - level) * (1 - Math.exp(-dt / 0.14));
    e.y += (this._level - level) * (1 - smooth(4, 12, clear)) + v.up * Math.max(WALK.climb, clear * 0.8) * dt;
    this._stand(e);
  }

  // ---- the lens ----

  private _eye(): Point {
    const c = this._camera, level = Math.sin(c.beta) * c.radius;
    return { x: c.target.x + Math.cos(c.alpha) * level, y: c.target.y + Math.cos(c.beta) * c.radius, z: c.target.z + Math.sin(c.alpha) * level };
  }

  /** Forward, right and up of the lens */
  private _axes(): { f: Point; r: Point; u: Point } {
    const c = this._camera, sa = Math.sin(c.alpha), ca = Math.cos(c.alpha), sb = Math.sin(c.beta), cb = Math.cos(c.beta);
    return { f: { x: -ca * sb, y: -cb, z: -sa * sb }, r: { x: -sa, y: 0, z: ca }, u: { x: -ca * cb, y: sb, z: -sa * cb } };
  }

  /** The angle a pixel in the middle of the screen covers */
  private _pixel(): number { return (2 * Math.tan(this._camera.fov / 2)) / this._box.height; }

  /** The way the lens sees at a point of the screen */
  private _ray(x: number, y: number): Point {
    const { f, r, u } = this._axes(), px = this._pixel(), a = (x - this._box.width / 2) * px, b = (this._box.height / 2 - y) * px, l = Math.hypot(1, a, b);
    return { x: (f.x + r.x * a + u.x * b) / l, y: (f.y + u.y * b) / l, z: (f.z + r.z * a + u.z * b) / l };
  }

  /** The lens stood at a place, looking as it does: over the ground there, under the ceiling and inside the walls. Lifted off the ground, it tips to keep what is held where it was */
  private _stand(e: Point, held?: Point): void {
    const c = this._camera, x = clamp(e.x, -EYE_ROOM.x, EYE_ROOM.x), z = clamp(e.z, -EYE_ROOM.z, EYE_ROOM.z);
    const half = c.fov / 2, low = groundHeightAt(x, z) + Math.max(EYE.low, (EYE.near * Math.sin(clamp(Math.PI / 2 - c.beta + half, 0, Math.PI / 2))) / Math.cos(half));
    const y = clamp(e.y, low, Math.max(low, EYE.high));
    if (held && y > e.y) { const flat = Math.hypot(held.x - x, held.z - z) || 1; c.beta = clamp(c.beta - (Math.atan2(y - held.y, flat) - Math.atan2(e.y - held.y, flat)), TIP.down, TIP.up); }
    const level = Math.sin(c.beta) * c.radius;
    c.target.x = x - Math.cos(c.alpha) * level;
    c.target.y = y - Math.cos(c.beta) * c.radius;
    c.target.z = z - Math.sin(c.alpha) * level;
  }

  /** Where the drawn ground is under a point of the screen (toward the horizon, as far off as `_plane` goes) */
  private _ground(x: number, y: number): Point { return this._meet(this._eye(), this._ray(x, y)) ?? this._plane(x, y, this._camera.target.y); }

  /** The point at a height under a point of the screen; none is farther off than two and a half times what the camera looks at */
  private _plane(x: number, y: number, height: number): Point {
    const e = this._eye(), d = this._ray(x, y), most = this._camera.radius * 2.5, t = d.y < -1e-3 ? Math.min(most, Math.max(0, (height - e.y) / d.y)) : most;
    return { x: e.x + d.x * t, y: height, z: e.z + d.z * t };
  }

  /** Where a ray comes down on the drawn ground; null if it does not */
  private _meet(e: Point, d: Point): Point | null {
    const under = (t: number): boolean => e.y + d.y * t <= groundHeightAt(e.x + d.x * t, e.z + d.z * t);
    for (let t0 = 0, t = 0.5; t < 220; t0 = t, t += Math.max(0.5, t * 0.04)) {
      if (!under(t)) continue;
      for (let i = 0; i < 12; i++) { const m = (t0 + t) / 2; if (under(m)) t = m; else t0 = m; }
      return { x: e.x + d.x * t, y: e.y + d.y * t, z: e.z + d.z * t };
    }
    return null;
  }

  /**
   * What is at a point of the screen: the nearest man within so many pixels of it, else the one least off it if he is in the thick of the frame (a
   * pinch in a battle is at the fight), else the ground, else the air as far off as the lens was looking
   */
  private _between(x: number, y: number, reach: number): Grip {
    const e = this._eye(), d = this._ray(x, y), at = reach * this._pixel();
    let best: Body | null = null, nearest = Infinity, least = Math.max(at, this._box.height * 0.36 * this._pixel());
    for (const b of this._host.bodies()) {
      const dx = b.x - e.x, dy = b.y + b.h * 0.6 - e.y, dz = b.z - e.z, deep = dx * d.x + dy * d.y + dz * d.z;
      if (deep < 1.2 || deep > nearest) continue;
      const aside = (Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - deep * deep)) - Math.max(b.r, b.h * 0.4)) / deep;
      if (aside < at) { best = b; nearest = deep; } else if (nearest === Infinity && aside < least) { best = b; least = aside; }
    }
    if (best) return { x: best.x, y: best.y + best.h * 0.6, z: best.z, near: Math.max(best.r + 1.7, best.h * 0.9) };
    const ground = this._meet(e, d);
    if (ground && Math.abs(ground.x) < EYE_ROOM.x + 4 && Math.abs(ground.z) < EYE_ROOM.z + 4) return { ...ground, near: 1.7 };
    const off = clamp(this._camera.radius, 6, 30);
    return { x: e.x + d.x * off, y: e.y + d.y * off, z: e.z + d.z * off, near: 2 };
  }

  // ---- the fingers ----

  private _fingers(battle: boolean): Hold | null {
    // the first two down; a third is a slip of the hand
    const [a, b] = this._down.entries();
    if (!a) return null;
    const [i, p] = a, where = battle ? "b" : "f";
    if (!b) return { n: 1, key: `${where}${i}`, x: p.x, y: p.y, gap: 1, angle: 0 };
    const [j, q] = b;
    return { n: 2, key: `${where}${i},${j}`, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, gap: Math.max(24, Math.hypot(q.x - p.x, q.y - p.y)), angle: Math.atan2(q.y - p.y, q.x - p.x) };
  }

  /** How many times as far off two fingers have sent what they hold since the last frame */
  private _times(was: Hold, now: Hold): number { return clamp(was.gap / now.gap, 1 / CLOSE.times, CLOSE.times); }

  /** How far two fingers have turned since the last frame, once they have turned far enough to mean it: farther, in the middle of a pinch */
  private _turned(was: Hold, now: Hold): number {
    if (now.gap < CLOSE.gap) return 0;
    const d = clamp(wrap(now.angle - was.angle), -CLOSE.turn, CLOSE.turn);
    if (this._turning) return d;
    this._twist += d;
    const slack = Math.max(TWIST.turn, (TWIST.arc * 2) / now.gap) * (1 + Math.min(1, 1.5 * Math.abs(Math.log(now.gap / this._gap))));
    if (Math.abs(this._twist) < slack) return 0;
    this._turning = true;
    return this._twist - Math.sign(this._twist) * slack; // from where it began to count, so nothing jumps
  }
}

/** The stick's middle, where a resting thumb is nothing, and how far out its knob goes, of its width */
const STICK = { idle: 0.12, reach: 0.34 };

/** The stick on the screen (index.html #touchStick): how far a thumb pushes its knob is how fast the camera goes that way, slowly at first */
export function bindStick(stick: HTMLElement, to: { x: number; y: number }): void {
  let thumb: number | null = null;
  const push = (x: number, y: number, vx: number, vy: number): void => {
    stick.style.setProperty("--x", `${x.toFixed(1)}px`);
    stick.style.setProperty("--y", `${y.toFixed(1)}px`);
    to.x = vx; to.y = vy;
  };
  const hold = (e: PointerEvent): void => {
    const box = stick.getBoundingClientRect();
    if (!box.width) { push(0, 0, 0, 0); return; } // put away under the thumb: the battle is over
    const reach = box.width * STICK.reach, x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
    const far = Math.hypot(x, y) || 1, out = Math.min(1, far / reach), hard = Math.max(0, (out - STICK.idle) / (1 - STICK.idle)) ** 1.5;
    push((x / far) * out * reach, (y / far) * out * reach, (x / far) * hard, (-y / far) * hard);
  };
  const letGo = (e: PointerEvent): void => {
    if (e.pointerId !== thumb) return;
    thumb = null;
    stick.classList.remove("is-active");
    push(0, 0, 0, 0);
  };
  stick.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (thumb !== null) return;
    thumb = e.pointerId;
    stick.setPointerCapture(thumb);
    stick.classList.add("is-active");
    hold(e);
  });
  stick.addEventListener("pointermove", (e) => { if (e.pointerId === thumb) hold(e); });
  for (const up of ["pointerup", "pointercancel", "lostpointercapture"] as const) stick.addEventListener(up, letGo);
  stick.addEventListener("contextmenu", (e) => e.preventDefault());
}
