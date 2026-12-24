// When each step of the worker's battle is drawn (main.ts "The worker's battle"). The worker steps by its own clock and the page draws by the screen's.
// Drawn as they came, one frame had two new steps in it and the next had none (on a fast screen a third of them had none), and a man who ran ran in jerks;
// in slow motion every step was one. So the page stays a step or so behind the newest it has been sent, and each frame draws the battle as it stood at
// that very moment, between the two steps about it (UnitMirror.apply, SceneMirrorSink.between). What a step brings besides its places (a blow, a sound, a
// missile made or gone) comes when the drawn moment reaches it. A page too slow to draw every step draws the newest at once, and has fewer sent it.

/** Drawn between steps while a drawn frame takes less than the first, s, and no more once it takes over the second */
const QUICK = 0.024, SLOW = 0.028;
/** How many frames may be on their way at once to a page that draws between them */
const AHEAD = 3;
/** How far the page stays behind the worker's clock, in frames of its: one, so as to have the next at hand, and some for one that is late */
const BEHIND = 1.35;
/** In what time it gets back to that, s */
const EASE = 0.12;
/** From how many frames the worker's pace is taken, and how long none must have come for what was known of it to be worth nothing, s */
const KEPT = 16, BREAK = 0.25;
const STEP = 1 / 60;
/** The battle's clock comes from a sum of steps */
const NEAR = 1e-4;

/** What the worker sends in order: its frames, and behind the last of the battle its result */
export interface Sent { type: string; worldTime: number }

export class Playout<T extends Sent> {
  /** The moment of the battle that is drawn, s by its own clock; NaN until its first frame has come */
  at = NaN;
  private _queue: T[] = [];
  /** The last frames that came: which moment each was, when it came, and how fast the battle had been asked to run (0: something held it up) */
  private _came: { worldTime: number; at: number; rate: number }[] = [];
  private _rate = 1;
  /** How fast it last went by */
  private _pace = 1;
  private _frame = STEP;
  private _between: boolean;

  /** `even`: false draws every step as it comes (?even=0, for a check that holds the page against the worker step by step) */
  constructor(private _even: boolean) {
    this._between = _even;
  }

  /** The battle is over for the page, or another begins; returns what had come of it and was never drawn */
  clear(): T[] {
    this._came.length = 0;
    this.at = NaN;
    return this._queue.splice(0);
  }

  /** The newest moment that has come */
  get newest(): number {
    return this._came[this._came.length - 1]?.worldTime ?? 0;
  }

  /** How many frames the worker may have on their way */
  get ahead(): number {
    return this._between ? AHEAD : 1;
  }

  take(m: T): void {
    this._queue.push(m);
    if (m.type !== "frame") return;
    const at = performance.now() / 1000, last = this._came[this._came.length - 1];
    if (last && at - last.at > BREAK) { this._came.length = 0; this._came.push({ worldTime: m.worldTime, at, rate: 0 }); return; }
    this._came.push({ worldTime: m.worldTime, at, rate: this._rate });
    if (this._came.length > KEPT) this._came.shift();
  }

  /** `real` seconds have gone by, with the battle asked to run at `rate` (0: it is paused, and what is on its way still comes in). Returns how much of the
   * battle has gone by on the page */
  go(real: number, rate: number): number {
    this._rate = rate;
    this._frame += (Math.min(real, 0.1) - this._frame) * 0.06;
    this._between = this._even && this._frame < (this._between ? SLOW : QUICK);
    const came = this._came, n = came.length;
    if (n === 0) return real * rate;
    const first = came[0], last = came[n - 1], was = this.at;
    if (Number.isNaN(was)) { this.at = first.worldTime; return real * rate; }
    if (!this._between) this.at = Math.max(was, last.worldTime);
    else if (rate === 0) this.at = Math.min(last.worldTime, was + real * this._pace);
    else {
      // As fast as the frames have been coming, which is slower than was asked when the worker cannot keep up
      const known = n >= 5 && Math.abs(first.rate - rate) < 0.02;
      const pace = known ? (last.worldTime - first.worldTime) / Math.max(1e-3, last.at - first.at) : rate;
      const gap = known ? (last.worldTime - first.worldTime) / (n - 1) : STEP * Math.max(1, rate);
      const there = last.worldTime + Math.min(gap, (performance.now() / 1000 - last.at) * pace);
      const at = was + real * pace;
      this.at = Math.min(last.worldTime, Math.max(was, at + (there - BEHIND * gap - at) * (1 - Math.exp(-real / EASE))));
      this._pace = pace;
    }
    if (rate === 0) { came.splice(0, n - 1); came[0].rate = 0; }
    return this.at - was;
  }

  /** What the drawn moment has reached, one after another */
  next(): T | undefined {
    const m = this._queue[0];
    return m && (m.type !== "frame" || m.worldTime <= this.at + NEAR) ? this._queue.shift() : undefined;
  }

  /** The step after the drawn moment, if it is to be drawn on the way there */
  get coming(): T | undefined {
    const m = this._queue[0];
    return this._between && m?.type === "frame" ? m : undefined;
  }
}
