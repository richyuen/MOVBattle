// The game's music, made in code as its effects are (sfx.ts): nothing is downloaded but this. While the player sets his men down and on the campaign's map it is
// the Workbench, a little band of wood and strings that rests between its pieces (band/workbench.ts); through a battle and its replay the Clockwork, a music
// box that runs away as a carousel the hotter the fight grows (band/clockwork.ts). The result's own tune has the room to itself.
//
// Rules this module keeps:
// - It never calls Math.random and never touches the battle: it is told each frame what the game is about (sync), and asks how hot a battle is.
// - The page only starts and stops finished sound. A worker of the music's own (band/musicWorker.ts) writes and mixes a phrase of some seconds at a time, and
//   each is set on the audio clock well before it is due, so that no slow frame is heard, nor a page held up for a second while a map is built.
// - One deck plays at a time. What is called off fades, and the audio clock stops it before the next begins; what is held (a pause, a hidden tab) fades too,
//   and goes on from the very place it had come to.
// - Nothing is heard before the player's first click or key: it plays through the effects' own context, which is not there before that. Turned off it costs
//   nothing: its worker is let go.

export type Mood = "calm" | "battle";

/** What the page asks of the worker: the next phrase of this mood (the first of a new battle, if `fresh`), at this many samples a second */
export interface MusicAsk { id: number; mood: Mood; rate: number; visit: number; fresh: boolean; heat: number }
/** A phrase as it comes back: both sides, how long before its first beat they begin, how long it is and how long nothing is played after it */
export interface MusicTake { id: number; mood: Mood; left: Float32Array; right: Float32Array; lead: number; seconds: number; rest: number; says: string }

/** What the game is about: the field being laid out (or a page open over it), the countdown, a battle, its replay, its result */
export type MusicScene = "setup" | "countdown" | "battle" | "replay" | "result";
/** Who plays then, how long his first beat waits, and how soon whoever was playing before is gone, s. The countdown has its drums, a battle opens with a
 *  horn, and a result has a tune of its own */
const SCENES: Record<MusicScene, { mood: Mood | null; wait: number; gone: number }> = {
  setup: { mood: "calm", wait: 1.8, gone: 0.7 },
  countdown: { mood: null, wait: 0, gone: 1.1 },
  battle: { mood: "battle", wait: 1.5, gone: 0.4 },
  replay: { mood: "battle", wait: 1.3, gone: 0.5 },
  result: { mood: "calm", wait: 6.5, gone: 0.4 },
};

const ON_KEY = "movbattle.music", VOLUME_KEY = "movbattle.musicVolume", VISITS_KEY = "movbattle.musicVisits", EFFECTS_MUTED_KEY = "movbattle.muted";
/** Its gain with the volume all the way up, and where the volume stands until the player moves it: well under the effects, with room to go louder */
const LOUDEST = 1.1, AT_FIRST = 0.6;
/** Seconds to fade by: turned off, held, let go on, and a piece gone back to in its middle */
const OFF = 0.25, HELD = 0.25, ON = 0.35, BACK = 1.2;
/** How long the very first phrase waits, and one asked for by turning the music on */
const SOON = 0.25;
/** The first click has work enough of its own to do: the title goes, the battle's worker starts */
const SETTLE = 0.8;
/** How long before it is due the next phrase is asked for, s: the calm needs no haste, a battle's is written as late as is safe, so that it knows how hot it is */
const AHEAD: Record<Mood, number> = { calm: 8, battle: 3 };
/** Phrases are mixed at the sound card's own rate, up to this many samples a second */
const MOST_RATE = 48000;

/** A phrase as sound, and where it lies on the audio clock: `at` is when its samples begin */
interface Phrase { buffer: AudioBuffer; lead: number; seconds: number; rest: number; says: string; at: number; source: AudioBufferSourceNode | null }

/** A gain that goes in a straight line from wherever it is; not every browser says where that is, so it is worked out here */
class Fader {
  private _from: number;
  private _to: number;
  private _at = 0;
  private _over = 0;
  constructor(readonly node: GainNode, level: number) {
    this._from = this._to = level;
    node.gain.value = level;
  }
  to(level: number, at: number, over: number): void {
    const k = this._over ? Math.min(1, Math.max(0, (at - this._at) / this._over)) : 1, here = this._from + (this._to - this._from) * k, { gain } = this.node;
    this._from = here;
    this._to = level;
    this._at = at;
    this._over = over;
    gain.cancelScheduledValues(at);
    gain.setValueAtTime(here, at);
    gain.linearRampToValueAtTime(level, at + over);
  }
}

/** One mood's playing, from when it begins until it is called off: its phrases on the clock (`had` counts them), when the first of them begins, and when the
 *  first beat of the next is due */
interface Deck { id: number; mood: Mood; scene: MusicScene; fade: Fader; phrases: Phrase[]; had: number; from: number; next: number }

export class Music {
  /** For the checks: how many phrases and decks there have been, how often a phrase came too late for its beat, and what went wrong */
  readonly counts = { phrases: 0, decks: 0, late: 0, failed: "" };
  private _on = true;
  /** 0 to 1, as the slider stands; heard as its square, like the effects' */
  private _volume = AT_FIRST;
  private _scene: MusicScene | null = null;
  private _paused = false;
  private _worker: Worker | null = null;
  private _master: GainNode | null = null;
  private _deck: Deck | null = null;
  private _nextId = 1;
  private _visit = 0;
  /** When the first note may be made, on the audio clock */
  private _opens = -1;
  /** The next deck begins at once: it is the first, or it was asked for */
  private _soon = true;
  /** Since when the deck is held, or -1: its clock stands still there */
  private _heldAt = -1;
  /** Phrases that were made and not begun: the calm's go on after the battle, a battle's first is ready before it */
  private readonly _ready: Record<Mood, Phrase[]> = { calm: [], battle: [] };
  /** What the worker is making */
  private _making: Mood | null = null;

  /** `_output` is where it plays (SoundEffects.output), `_heat` how hot the battle is, 0 to 1 */
  constructor(private readonly _output: () => { ctx: AudioContext; into: AudioNode } | null, private readonly _heat: () => number) {
    try {
      const on = localStorage.getItem(ON_KEY), volume = parseFloat(localStorage.getItem(VOLUME_KEY) ?? "");
      // (whoever had turned the sound off before there was any music has it quiet still)
      this._on = on === null ? localStorage.getItem(EFFECTS_MUTED_KEY) !== "1" : on === "1";
      if (volume >= 0 && volume <= 1) this._volume = volume;
      this._visit = (parseInt(localStorage.getItem(VISITS_KEY) ?? "", 10) || 0) + 1;
      localStorage.setItem(VISITS_KEY, String(this._visit));
    } catch { /* storage blocked */ }
    // (no frame is drawn in a hidden tab, so none would tell it)
    document.addEventListener("visibilitychange", () => this._keep());
  }

  get on(): boolean { return this._on; }
  get volume(): number { return this._volume; }
  private get _gain(): number { return LOUDEST * this._volume * this._volume; }

  setOn(on: boolean): void {
    if (on === this._on) return;
    this._on = on;
    this._soon = true;
    try { localStorage.setItem(ON_KEY, on ? "1" : "0"); } catch { /* storage blocked */ }
    this._keep();
  }

  setVolume(volume: number): void {
    this._volume = Math.min(1, Math.max(0, volume));
    try { localStorage.setItem(VOLUME_KEY, String(this._volume)); } catch { /* storage blocked */ }
    const out = this._output();
    if (out) this._master?.gain.setTargetAtTime(this._gain, out.ctx.currentTime, 0.04);
  }

  /** The slider is let go: if the band was resting between two pieces it goes on now, so that it is heard how loud it is */
  soundOut(): void {
    const t = this._output()?.ctx.currentTime ?? 0, deck = this._deck;
    if (!deck || this._heldAt >= 0 || deck.phrases.some((p) => p.at <= t && t < p.at + p.lead + p.seconds)) return;
    this._callOff(deck, t, OFF);
    this._soon = true;
    this._keep();
  }

  /** Once a frame, whether anything is drawn or not: what the game is about (null: nothing is to be heard), and whether its battle is paused */
  sync(scene: MusicScene | null, paused: boolean): void {
    this._scene = scene;
    this._paused = paused;
    this._keep();
  }

  /** For the checks (loop/scripts/probes/music-check.mjs): what is being heard, and what lies on the clock */
  report(): Record<string, unknown> {
    const deck = this._deck, at = this._output()?.ctx.currentTime ?? 0, clock = deck?.phrases.map(({ says, at, lead, seconds, rest }) => ({ says, at, lead, seconds, rest })) ?? [];
    return { on: this._on, volume: this._volume, scene: this._scene, mood: deck?.mood ?? null, held: this._heldAt >= 0, worker: Boolean(this._worker), at, clock, ...this.counts };
  }

  private _keep(): void {
    const out = this._output();
    if (!out || out.ctx.state !== "running") return;
    const { ctx } = out, t = ctx.currentTime, scene = this._scene, on = this._on && !this.counts.failed, plays = scene && on ? SCENES[scene] : null;
    if (this._opens < 0) this._opens = t + SETTLE;
    if (t < this._opens) return;
    if (!this._master) {
      this._master = ctx.createGain();
      this._master.gain.value = this._gain;
      this._master.connect(out.into);
    }
    // (one that has not been heard yet begins anew as the game goes on: a result keeps it waiting longer than the field does)
    const last = this._deck;
    if (last && (last.mood !== plays?.mood || (last.scene !== scene && t < last.from))) this._callOff(last, t, plays?.gone ?? OFF);
    if (!on) { this._letGo(); return; }
    if (!this._deck && scene && plays?.mood) this._begin(ctx, scene, plays.mood, t + (this._soon ? SOON : plays.wait));
    const deck = this._deck;
    if (!deck) {
      if (scene === "countdown" && !this._ready.battle.length) this._ask(ctx, "battle", null);
      return;
    }
    if ((this._paused || document.hidden) !== this._heldAt >= 0) { if (this._heldAt < 0) this._hold(deck, t); else this._goOn(ctx, deck, t); }
    if (this._heldAt >= 0) return;
    if (deck.phrases.length && deck.phrases[0].at + deck.phrases[0].buffer.duration < t) deck.phrases.shift();
    if (deck.next - t > AHEAD[deck.mood]) return;
    const made = this._ready[deck.mood].shift();
    if (made) this._put(ctx, deck, made);
    else this._ask(ctx, deck.mood, deck);
  }

  private _begin(ctx: AudioContext, scene: MusicScene, mood: Mood, next: number): void {
    // a battle's music opens softly by itself; the calm goes on in the middle of the piece it was in, and comes up out of nothing
    const back = mood === "calm" && this.counts.phrases > 0, fade = new Fader(ctx.createGain(), back ? 0 : 1);
    fade.node.connect(this._master!);
    if (back) fade.to(1, next, BACK);
    this._deck = { id: this._nextId++, mood, scene, fade, phrases: [], had: 0, from: Infinity, next };
    this._soon = false;
    this.counts.decks++;
  }

  /** Fades what is playing and stops it. Of the calm, what had not begun is kept for the next time */
  private _callOff(deck: Deck, t: number, over: number): void {
    const begun = this._heldAt < 0 ? t + over : this._heldAt;
    if (this._heldAt < 0) this._fadeOut(deck, t, over);
    if (deck.mood === "calm") this._ready.calm.push(...deck.phrases.filter((p) => p.at > begun));
    this._deck = null;
    this._heldAt = -1;
  }

  private _fadeOut(deck: Deck, t: number, over: number): void {
    const { node } = deck.fade;
    deck.fade.to(0, t, over);
    for (const p of deck.phrases) { p.source?.stop(t + over + 0.02); p.source = null; }
    setTimeout(() => node.disconnect(), (over + 0.3) * 1000);
  }

  private _hold(deck: Deck, t: number): void {
    this._fadeOut(deck, t, HELD);
    this._heldAt = t;
  }

  /** From where it was held: everything on the clock moves on by as long as that was. (On a gain of its own, once the last one has died away) */
  private _goOn(ctx: AudioContext, deck: Deck, now: number): void {
    const t = Math.max(now, this._heldAt + HELD) + 0.03, later = t - this._heldAt;
    this._heldAt = -1;
    deck.fade = new Fader(ctx.createGain(), 0);
    deck.fade.node.connect(this._master!);
    deck.fade.to(1, t, ON);
    deck.from += later;
    deck.next += later;
    for (const p of deck.phrases) { p.at += later; this._start(ctx, deck, p, t); }
  }

  private _start(ctx: AudioContext, deck: Deck, p: Phrase, t: number): void {
    if (p.at + p.buffer.duration <= t) return;
    const source = (p.source = ctx.createBufferSource());
    source.buffer = p.buffer;
    source.connect(deck.fade.node);
    source.onended = () => source.disconnect();
    source.start(Math.max(p.at, t), Math.max(0, t - p.at));
  }

  /** Sets a phrase on the clock where the last one ends. Come too late for that, it begins at once, and everything after it is as much later */
  private _put(ctx: AudioContext, deck: Deck, p: Phrase): void {
    const now = (this._heldAt < 0 ? ctx.currentTime : this._heldAt) + 0.03;
    if (deck.next - p.lead < now) { if (deck.had) this.counts.late++; deck.next = now + p.lead; }
    p.at = deck.next - p.lead;
    if (!deck.had++) deck.from = p.at;
    deck.phrases.push(p);
    deck.next += p.seconds + p.rest;
    this.counts.phrases++;
    if (this._heldAt < 0) this._start(ctx, deck, p, now);
  }

  /** Has the worker make a phrase, for this deck or for a battle about to begin */
  private _ask(ctx: AudioContext, mood: Mood, deck: Deck | null): void {
    if (this._making) return;
    if (!this._worker) {
      let worker: Worker;
      try { worker = new Worker(new URL("./band/musicWorker.ts", import.meta.url), { type: "module" }); } catch (err) { this.counts.failed = String(err); return; }
      worker.onmessage = (e: MessageEvent<MusicTake>) => { if (worker === this._worker) this._take(e.data); };
      worker.onerror = (e) => { this.counts.failed = e.message || "its worker did not start"; console.warn("no music:", this.counts.failed); };
      this._worker = worker;
    }
    this._making = mood;
    const fresh = mood === "battle" && !deck?.had, ask: MusicAsk = { id: deck?.id ?? 0, mood, rate: Math.min(MOST_RATE, ctx.sampleRate), visit: this._visit, fresh, heat: mood === "battle" && !fresh ? this._heat() : 0 };
    this._worker.postMessage(ask);
  }

  private _take({ id, mood, left, right, lead, seconds, rest, says }: MusicTake): void {
    this._making = null;
    const out = this._output(), deck = this._deck;
    if (!out) return;
    const buffer = out.ctx.createBuffer(2, left.length, Math.min(MOST_RATE, out.ctx.sampleRate)), p: Phrase = { buffer, lead, seconds, rest, says, at: 0, source: null };
    buffer.copyToChannel(left as Float32Array<ArrayBuffer>, 0);
    buffer.copyToChannel(right as Float32Array<ArrayBuffer>, 1);
    // the middle of a battle that is over is no one's; the calm's next phrase and a battle's first are kept until they are wanted
    if (deck?.mood === mood && (mood === "calm" || id === deck.id || !id)) this._put(out.ctx, deck, p);
    else if (mood === "calm" || !id) this._ready[mood].push(p);
  }

  /** Turned off, or its worker failed: nothing is kept, and turned on again it does not begin as it did before */
  private _letGo(): void {
    if (!this._worker) return;
    this._worker.terminate();
    this._worker = null;
    this._making = null;
    this._ready.calm.length = this._ready.battle.length = 0;
    this._visit += 5;
  }
}
