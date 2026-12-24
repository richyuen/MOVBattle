// In-game sound effects, synthesized with the Web Audio API (no audio files, as every mesh is procedural).
//
// Rules this module keeps:
// - It never calls Math.random: the battle may be running on a seeded Math.random (physics rule 3, scenario checks), and a draw here would
//   shift it. Its variation comes from its own seeded generator.
// - It never changes the battle. Battle sounds are only taken while `live` is set, which the real render loop sets around its own tick;
//   advanceTime, scenario checks and gallery captures call tick directly and stay silent.
// - Nothing plays until the page has had a user gesture (browsers keep an AudioContext suspended before one).

import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { ProjectileShape } from "../combat/projectileSystem";
import type { RuntimeUnit } from "../units/runtimeUnit";
import { seededRandom } from "../physics/random";

type Category = "place" | "remove" | "refuse" | "countdown" | "horn" | "hit" | "launch" | "explosion" | "heavy" | "death" | "ability" | "result";

interface Point { x: number; y: number; z: number }

interface LogEntry { t: number; x: number; y: number; z: number }
interface HitEntry extends LogEntry { attackerUnit: string }
interface AbilityEntry extends LogEntry { kind: string }

/** What the battle exposes for polling; read once per rendered frame. */
export interface BattleSource {
  readonly units: readonly RuntimeUnit[];
  readonly hitLog: readonly HitEntry[];
  readonly abilityLog: readonly AbilityEntry[];
}

const MAX_VOICES = 16;
/** More new log entries than this in one frame means a backlog (hidden tab, a scenario check just ran): skip it rather than play a burst. */
const BACKLOG = 24;
const MIN_GAP: Record<Category, number> = {
  place: 0.05, remove: 0.05, refuse: 0.25, countdown: 0, horn: 0, hit: 0.03, launch: 0.03, explosion: 0.06, heavy: 0.08, death: 0, ability: 0.06, result: 0,
};
/** Most voices one category may start in a single frame. */
const PER_FRAME: Partial<Record<Category, number>> = { hit: 3, launch: 3, death: 3, ability: 2, explosion: 2, heavy: 1 };
const STORAGE_KEY = "movbattle.muted", VOLUME_KEY = "movbattle.volume";
/** The master's gain with the volume all the way up */
const LOUDEST = 0.7;

const GUN_SHAPES = new Set<ProjectileShape>(["gatling_bullet"]);
const BIG_SHAPES = new Set<ProjectileShape>(["cannonball", "davinci_ball", "shell", "bomb", "barrel", "pumpkin", "stone", "rocket_arrow", "firework"]);
const MAGIC_SHAPES = new Set<ProjectileShape>(["time_bolt", "time_cube", "radiant_glaive", "arbiter_light", "aegis_orb", "fireball", "spirit_fire", "wizard_spell", "necro_skull", "mushroom_spell"]);
const THROWN_SHAPES = new Set<ProjectileShape>(["sword", "shuriken", "leaves", "crow", "harpoon", "spear"]);

export class SoundEffects {
  /** Set by the render loop around its own tick: only then do battle callbacks make sound. */
  live = false;
  readonly stats: { ctxState: string; muted: boolean; played: Partial<Record<Category, number>>; dropped: number } = {
    ctxState: "none", muted: false, played: {}, dropped: 0,
  };

  private _ctx: AudioContext | null = null;
  private _master: GainNode | null = null;
  private _noise: AudioBuffer | null = null;
  private _voices = 0;
  private _lastAt = new Map<Category, number>();
  private _frameCount = new Map<Category, number>();
  private _rand = seededRandom(0x50d5);
  private _muted = false;
  /** 0 to 1, as the slider stands; heard as its square, so that halfway sounds about half as loud */
  private _volume = 1;
  private _lastHit: HitEntry | null = null;
  private _lastAbility: AbilityEntry | null = null;
  private _seenDead = new WeakSet<RuntimeUnit>();
  /** The attacker's mass by unit id, so a heavy man's blow sounds heavier. */
  massOf: (id: string) => number = () => 1;

  constructor(private readonly _scene: Scene) {
    try {
      this._muted = localStorage.getItem(STORAGE_KEY) === "1";
      const kept = parseFloat(localStorage.getItem(VOLUME_KEY) ?? "");
      if (kept >= 0 && kept <= 1) this._volume = kept;
    } catch { /* storage blocked */ }
    this.stats.muted = this._muted;
    const unlock = (): void => this._unlock();
    window.addEventListener("pointerdown", unlock, { capture: true });
    window.addEventListener("keydown", unlock, { capture: true });
  }

  get muted(): boolean { return this._muted; }
  get volume(): number { return this._volume; }
  /** Where the music plays (music.ts): the effects' own context, there from the first gesture on, past their volume and their silences */
  get output(): { ctx: AudioContext; into: AudioNode } | null { return this._ctx && this._compressor ? { ctx: this._ctx, into: this._compressor } : null; }
  private get _gain(): number { return this._muted ? 0 : LOUDEST * this._volume * this._volume; }

  setVolume(volume: number): void {
    this._volume = Math.min(1, Math.max(0, volume));
    try { localStorage.setItem(VOLUME_KEY, String(this._volume)); } catch { /* storage blocked */ }
    if (this._master && this._ctx) this._master.gain.setTargetAtTime(this._gain, this._ctx.currentTime, 0.02);
  }

  setMuted(muted: boolean): void {
    this._muted = muted;
    this.stats.muted = muted;
    try { localStorage.setItem(STORAGE_KEY, muted ? "1" : "0"); } catch { /* storage blocked */ }
    if (this._master && this._ctx) this._master.gain.setTargetAtTime(this._gain, this._ctx.currentTime, 0.02);
  }

  // ─── Placement ───

  place(position: Point, mass: number): void {
    if (!this._begin("place")) return;
    const ctx = this._ctx!;
    const t = ctx.currentTime;
    const out = this._spatial(position, 0.9);
    // A wooden toy set down: a short pitched knock and a click of noise
    const heavy = Math.min(1, Math.max(0, (mass - 0.5) / 3.3));
    const f = (900 - heavy * 520) * (0.94 + this._rand() * 0.12);
    this._tone(out, "sine", f, f * 0.55, t, 0.004, 0.11, 0.55);
    this._tone(out, "triangle", f * 2.01, f * 1.4, t, 0.002, 0.05, 0.18);
    this._noiseBurst(out, t, 0.03, 0.25, "bandpass", 2400, 1.2);
    if (heavy > 0.4) this._tone(out, "sine", 120, 60, t, 0.005, 0.18, 0.5 * heavy);
  }

  remove(position: Point): void {
    if (!this._begin("remove")) return;
    const ctx = this._ctx!;
    const t = ctx.currentTime;
    const out = this._spatial(position, 0.8);
    this._tone(out, "sine", 380, 950, t, 0.004, 0.09, 0.4);
    this._noiseBurst(out, t, 0.04, 0.12, "highpass", 3000, 0.7);
  }

  refuse(): void {
    if (!this._begin("refuse")) return;
    const t = this._at();
    const out = this._bus(0.35);
    this._tone(out, "square", 150, 130, t, 0.005, 0.09, 0.25, 900);
    this._tone(out, "square", 150, 120, t + 0.11, 0.005, 0.1, 0.25, 900);
  }

  // ─── Battle lifecycle ───

  /** The countdown: a short drum roll building to the horn. */
  countdown(seconds: number): void {
    if (!this._begin("countdown")) return;
    const t = this._at();
    const out = this._bus(0.8);
    const beats = Math.max(3, Math.round(seconds * 6));
    for (let i = 0; i < beats; i++) {
      const at = t + (i / beats) * seconds * 0.92;
      const swell = 0.25 + 0.6 * (i / beats);
      this._tone(out, "sine", 140, 70, at, 0.003, 0.12, swell * 0.7);
      this._noiseBurst(out, at, 0.06, swell * 0.35, "bandpass", 900, 0.8);
    }
  }

  /** "Fight!": a brass horn and a big drum hit. */
  fight(): void {
    if (!this._begin("horn")) return;
    const t = this._at();
    const out = this._bus(0.75);
    for (const [f, g] of [[110, 0.4], [164.8, 0.3], [220, 0.22]] as const) {
      this._brass(out, f, t, 0.9, g);
    }
    this._tone(out, "sine", 90, 40, t, 0.003, 0.45, 0.9);
    this._noiseBurst(out, t, 0.25, 0.4, "lowpass", 600, 0.7);
  }

  result(kind: "victory" | "defeat" | "draw"): void {
    if (!this._begin("result")) return;
    const t = this._at() + 0.05;
    // The stings play in a hall: a dry bus plus a long send into the reverb
    const out = this._hallBus(0.7, kind === "victory" ? 0.55 : 0.7);
    const notes: Array<[number, number, number]> =
      kind === "victory" ? [[261.6, 0, 0.16], [329.6, 0.16, 0.16], [392, 0.32, 0.16], [523.3, 0.48, 0.9], [659.3, 0.48, 0.9], [392, 0.48, 0.9]]
      : kind === "defeat" ? [[392, 0, 0.3], [349.2, 0.3, 0.3], [311.1, 0.6, 0.3], [261.6, 0.9, 1.2], [155.6, 0.9, 1.2]]
      : [[329.6, 0, 0.3], [293.7, 0.3, 0.8], [196, 0.3, 0.8]];
    for (const [f, at, len] of notes) {
      this._brass(out, f, t + at, len, kind === "defeat" ? 0.22 : 0.26);
      this._tone(out, "triangle", f * 2, f * 2, t + at, 0.01, len, 0.08);
    }
    // The bass line under it, [frequency, start, length]: a sine for the weight and a filtered saw so small speakers still carry it
    const bass: Array<[number, number, number]> =
      kind === "victory" ? [[65.4, 0, 0.45], [65.4, 0.48, 1.3], [98, 0.48, 1.3]]
      : kind === "defeat" ? [[98, 0, 0.3], [87.3, 0.3, 0.3], [77.8, 0.6, 0.3], [65.4, 0.9, 1.8], [32.7, 0.9, 1.8]]
      : [[82.4, 0, 0.3], [73.4, 0.3, 1.1], [49, 0.3, 1.1]];
    for (const [f, at, len] of bass) {
      this._tone(out, "sine", f, f, t + at, 0.02, len, 0.75);
      this._tone(out, "sawtooth", f, f, t + at, 0.02, len * 0.9, 0.22, 320);
    }
    // Timpani: low booms on the downbeats
    const booms = kind === "victory" ? [[0, 0.6], [0.48, 1]] : kind === "defeat" ? [[0, 0.5], [0.9, 1]] : [[0, 0.5], [0.3, 0.7]];
    for (const [at, g] of booms) {
      this._tone(out, "sine", 95, 42, t + at, 0.004, 0.7, 0.9 * g);
      this._noiseBurst(out, t + at, 0.3, 0.3 * g, "lowpass", 400, 0.7, 120);
    }
    if (kind === "victory") this._noiseBurst(out, t + 0.48, 0.6, 0.25, "highpass", 5000, 0.5);
  }


  /** Stopping or resetting a battle cuts every tail still ringing. */
  silence(): void {
    if (!this._ctx || !this._master) return;
    const old = this._master;
    const t = this._ctx.currentTime;
    old.gain.setTargetAtTime(0, t, 0.03);
    setTimeout(() => old.disconnect(), 300);
    this._master = this._ctx.createGain();
    this._master.gain.value = this._gain;
    this._master.connect(this._compressor!);
    this._voices = 0;
  }

  /** A new battle begins: forget what the last one logged and who died in it. */
  resetBattle(source: BattleSource): void {
    this._lastHit = source.hitLog[source.hitLog.length - 1] ?? null;
    this._lastAbility = source.abilityLog[source.abilityLog.length - 1] ?? null;
    this._seenDead = new WeakSet();
    for (const unit of source.units) if (unit.isDead) this._seenDead.add(unit);
  }

  // ─── Battle events (callbacks fire inside tick; they sound only while `live`) ───

  launch(shape: ProjectileShape | "pistol", origin: Point): void {
    if (!this.live || !this._begin("launch")) return;
    const t = this._at();
    if (shape === "pistol") return this._gunshot(this._spatial(origin, 0.6), t);
    if (GUN_SHAPES.has(shape)) return this._gunshot(this._spatial(origin, 0.55), t);
    if (BIG_SHAPES.has(shape)) {
      const out = this._spatial(origin, 0.9);
      if (shape === "cannonball" || shape === "shell" || shape === "davinci_ball") return this._gunshot(out, t, 0.35);
      // Catapults and throwers: a creak and a heavy whoosh
      this._tone(out, "sawtooth", 90, 55, t, 0.01, 0.15, 0.25, 500);
      this._noiseBurst(out, t + 0.03, 0.35, 0.45, "bandpass", 500, 1.5, 1400);
      return;
    }
    if (MAGIC_SHAPES.has(shape)) return this._magic(this._spatial(origin, 0.5), t, 1);
    if (THROWN_SHAPES.has(shape)) {
      this._noiseBurst(this._spatial(origin, 0.6), t, 0.18, 0.5, "bandpass", 1500, 2, 3500);
      return;
    }
    // Bows, crossbows and blowdarts: a plucked string and a swish
    const out = this._spatial(origin, 0.6);
    const f = (shape === "bolt" ? 180 : shape === "blowdart" ? 600 : 260) * (0.92 + this._rand() * 0.16);
    this._tone(out, "triangle", f, f * 0.7, t, 0.002, 0.12, 0.45);
    this._noiseBurst(out, t, 0.1, 0.25, "highpass", 2500, 0.8);
  }

  /** An exploding missile (projectile shake). */
  explosion(intensity: number, at?: Point): void {
    if (!this.live || !this._begin("explosion")) return;
    const t = this._at();
    const out = at ? this._spatial(at, 1) : this._bus(0.9);
    const big = Math.min(2, intensity / 0.12);
    this._noiseBurst(out, t, 0.5 + 0.3 * big, 0.9, "lowpass", 1800, 0.7, 120);
    this._tone(out, "sine", 110, 32, t, 0.004, 0.6, 0.9);
    this._noiseBurst(out, t, 0.06, 0.4, "highpass", 2000, 0.7);
  }

  /** A heavy impact the camera shakes for (topple, downed, death blow). */
  heavyImpact(intensity: number): void {
    if (!this.live || !this._begin("heavy")) return;
    const t = this._at();
    const out = this._bus(0.4 + intensity * 3);
    this._tone(out, "sine", 85, 40, t, 0.003, 0.25, 0.8);
    this._noiseBurst(out, t, 0.12, 0.35, "lowpass", 500, 0.7);
  }

  // ─── Polled once per rendered frame ───

  /** Called once per rendered frame, before its tick: the per-frame caps start over. */
  beginFrame(): void {
    this._frameCount.clear();
  }

  pollBattle(source: BattleSource): void {
    if (!this._ready()) {
      this.resetCursorsOnly(source);
      return;
    }
    const hits = this._newEntries(source.hitLog, this._lastHit);
    this._lastHit = source.hitLog[source.hitLog.length - 1] ?? null;
    if (hits.length <= BACKLOG) for (const hit of hits) this._hit(hit);
    else this.stats.dropped += hits.length;

    const abilities = this._newEntries(source.abilityLog, this._lastAbility);
    this._lastAbility = source.abilityLog[source.abilityLog.length - 1] ?? null;
    if (abilities.length <= BACKLOG) for (const a of abilities) this._ability(a);
    else this.stats.dropped += abilities.length;

    let deaths = 0;
    for (const unit of source.units) {
      if (!unit.isDead || this._seenDead.has(unit)) continue;
      this._seenDead.add(unit);
      if (unit.linkedParent || !unit.countsTowardVictory) continue;
      if (++deaths <= BACKLOG) this._death(unit);
    }
  }

  private resetCursorsOnly(source: BattleSource): void {
    this._lastHit = source.hitLog[source.hitLog.length - 1] ?? null;
    this._lastAbility = source.abilityLog[source.abilityLog.length - 1] ?? null;
    for (const unit of source.units) if (unit.isDead) this._seenDead.add(unit);
  }

  /** The entries after `last`, found by reference (the logs are ring buffers shifted at 200, so an index would drift). */
  private _newEntries<T>(log: readonly T[], last: T | null): T[] {
    if (log.length === 0) return [];
    if (last === null) return log.slice();
    for (let i = log.length - 1; i >= 0; i--) {
      if (log[i] === last) return log.slice(i + 1);
    }
    return log.slice(); // `last` was shifted out: everything is new
  }

  private _hit(hit: HitEntry): void {
    if (!this._begin("hit")) return;
    const t = this._at();
    const mass = this.massOf(hit.attackerUnit);
    const weight = Math.min(1, Math.max(0, (mass - 0.5) / 3));
    const out = this._spatial(hit, 0.55 + weight * 0.4);
    const r = this._rand();
    // A body blow (thump) most of the time, a clank of steel on steel the rest
    this._tone(out, "sine", 160 - weight * 80, 55, t, 0.002, 0.12 + weight * 0.12, 0.7);
    this._noiseBurst(out, t, 0.05 + weight * 0.05, 0.45, "bandpass", 800 + r * 900, 1.1);
    if (r < 0.35) {
      const f = 1800 + this._rand() * 1400;
      this._tone(out, "square", f, f * 0.98, t, 0.001, 0.07, 0.06, 6000);
      this._tone(out, "sine", f * 1.47, f * 1.45, t, 0.001, 0.12, 0.1);
    }
  }

  private _death(unit: RuntimeUnit): void {
    if (!this._begin("death")) return;
    const t = this._at();
    const p = unit.position;
    const out = this._spatial(p, 0.5);
    const mass = unit.definition.mass ?? 1;
    const base = (230 - Math.min(150, mass * 35)) * (0.85 + this._rand() * 0.3);
    // A short falling "oof": a buzzy voice through a vowel-ish formant
    this._tone(out, "sawtooth", base, base * 0.55, t, 0.01, 0.26, 0.28, 900, 4);
    this._tone(out, "sine", 70, 40, t + 0.12, 0.003, 0.2, 0.45);
  }

  private _ability(a: AbilityEntry): void {
    const k = a.kind;
    if (k === "swing_miss" || k === "banjo_walk" || k === "backstep") return;
    if (!this._begin("ability")) return;
    const t = this._at();
    const out = this._spatial(a, 0.7);
    if (/stomp|slam|shockwave|crash|smash|trample|annihilate|blast|burst|barrage|ship/.test(k)) {
      this._tone(out, "sine", 100, 35, t, 0.003, 0.45, 0.9);
      this._noiseBurst(out, t, 0.35, 0.6, "lowpass", 1200, 0.7, 150);
    } else if (/lightning/.test(k)) {
      for (let i = 0; i < 5; i++) this._noiseBurst(out, t + i * 0.035 + this._rand() * 0.02, 0.05, 0.5, "highpass", 1800, 0.7);
      this._tone(out, "sine", 80, 40, t + 0.05, 0.003, 0.4, 0.6);
    } else if (/heal|present|recharge/.test(k)) {
      [523.3, 659.3, 784, 1046.5].forEach((f, i) => this._tone(out, "sine", f, f, t + i * 0.06, 0.01, 0.35, 0.18));
    } else if (/cast|summon|teleport|blink|curse|orb|transform|maelstrom|turncoat|time|spell|shield|deflect|fear|flight|float/.test(k)) {
      this._magic(out, t, 1.2);
    } else if (/scream|shout|roar|breath/.test(k)) {
      this._tone(out, "sawtooth", 140, 90, t, 0.03, 0.5, 0.25, 700, 6);
      this._noiseBurst(out, t, 0.45, 0.25, "bandpass", 700, 1);
    } else if (/leap|jump|dash|swoop|spin|charge|sweep|swipe|throw|toss|hurl|lasso|volley|lash/.test(k)) {
      this._noiseBurst(out, t, 0.25, 0.5, "bandpass", 1100, 1.5, 2800);
    } else {
      this._noiseBurst(out, t, 0.08, 0.35, "bandpass", 900, 1);
      this._tone(out, "sine", 150, 70, t, 0.003, 0.12, 0.5);
    }
  }

  // ─── Building blocks ───

  private _unlock(): void {
    if (!this._ctx) {
      const Ctor = window.AudioContext ?? (window as any).webkitAudioContext;
      if (!Ctor) return;
      this._ctx = new Ctor() as AudioContext;
      this._compressor = this._ctx.createDynamicsCompressor();
      this._compressor.threshold.value = -16;
      this._compressor.knee.value = 12;
      this._compressor.ratio.value = 6;
      this._compressor.attack.value = 0.004;
      this._compressor.release.value = 0.2;
      this._compressor.connect(this._ctx.destination);
      this._master = this._ctx.createGain();
      this._master.gain.value = this._gain;
      this._master.connect(this._compressor);
      this._noise = this._makeNoise(this._ctx);
      this._ctx.addEventListener("statechange", () => { this.stats.ctxState = this._ctx!.state; });
    }
    if (this._ctx.state === "suspended") void this._ctx.resume();
    this.stats.ctxState = this._ctx.state;
  }

  private _compressor: DynamicsCompressorNode | null = null;
  private _offset = 0;

  /** When the voice _begin just allowed should start. */
  private _at(): number {
    return this._ctx!.currentTime + this._offset;
  }

  private _ready(): boolean {
    return !!this._ctx && this._ctx.state === "running" && !this._muted;
  }

  /** Throttles one category and keeps the total voice count bounded; counts what plays. */
  private _begin(cat: Category): boolean {
    if (!this._ready()) return false;
    const now = this._ctx!.currentTime;
    const frameCap = PER_FRAME[cat];
    const inFrame = this._frameCount.get(cat) ?? 0;
    // The gap is between frames; within one frame the cap holds, and each extra voice starts a little later so they do not phase
    const tooSoon = inFrame === 0 && now - (this._lastAt.get(cat) ?? -1) < MIN_GAP[cat];
    if (this._voices >= MAX_VOICES || (frameCap !== undefined && inFrame >= frameCap) || tooSoon) {
      this.stats.dropped++;
      return false;
    }
    this._lastAt.set(cat, now);
    this._frameCount.set(cat, inFrame + 1);
    this._offset = inFrame * 0.03;
    this.stats.played[cat] = (this.stats.played[cat] ?? 0) + 1;
    return true;
  }

  private _makeNoise(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const rand = seededRandom(0xa0d10);
    for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
    return buffer;
  }

  private _bus(gain: number): AudioNode {
    const g = this._ctx!.createGain();
    g.gain.value = gain;
    g.connect(this._master!);
    return g;
  }

  /** A bus panned and quietened by where the sound is relative to the camera. */
  private _spatial(p: Point, gain: number): AudioNode {
    const ctx = this._ctx!;
    const cam = this._scene.activeCamera;
    let pan = 0;
    let level = gain;
    if (cam) {
      const cp = cam.globalPosition;
      const dx = p.x - cp.x, dy = p.y - cp.y, dz = p.z - cp.z;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const right = cam.getDirection(Vector3.Right());
      pan = Math.max(-0.85, Math.min(0.85, (dx * right.x + dy * right.y + dz * right.z) / dist));
      level = gain / (1 + Math.max(0, dist - 8) / 22);
    }
    const g = ctx.createGain();
    g.gain.value = level;
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      g.connect(panner);
      panner.connect(this._master!);
    } else {
      g.connect(this._master!);
    }
    return g;
  }

  private _track(node: AudioScheduledSourceNode, stopAt: number, ...chain: AudioNode[]): void {
    this._voices++;
    node.onended = () => {
      this._voices = Math.max(0, this._voices - 1);
      node.disconnect();
      for (const n of chain) n.disconnect();
    };
    node.stop(stopAt);
  }

  /** One enveloped oscillator gliding from f0 to f1; an optional lowpass and vibrato depth (Hz). */
  private _tone(out: AudioNode, type: OscillatorType, f0: number, f1: number, at: number, attack: number, decay: number, gain: number, lowpass?: number, vibrato?: number): void {
    const ctx = this._ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + attack + decay);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    const chain: AudioNode[] = [env];
    let head: AudioNode = osc;
    if (lowpass) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = lowpass;
      head.connect(lp);
      head = lp;
      chain.push(lp);
    }
    if (vibrato) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 7;
      depth.gain.value = vibrato;
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(at);
      lfo.stop(at + attack + decay + 0.05);
      chain.push(lfo, depth);
    }
    head.connect(env);
    env.connect(out);
    osc.start(at);
    this._track(osc, at + attack + decay + 0.05, ...chain);
  }

  /** A burst of filtered noise; `sweepTo` glides the filter's frequency over the burst. */
  private _noiseBurst(out: AudioNode, at: number, length: number, gain: number, filter: BiquadFilterType, freq: number, q: number, sweepTo?: number): void {
    const ctx = this._ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this._noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, at);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, at + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.01, length * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(f);
    f.connect(env);
    env.connect(out);
    src.start(at, this._rand() * 0.9);
    this._track(src, at + length + 0.05, f, env);
  }

  /** A bus with a reverb send: `wet` of what goes in also rings on through the hall. */
  private _hallBus(gain: number, wet: number): AudioNode {
    const ctx = this._ctx!;
    if (!this._reverb) {
      // A generated stereo impulse: noise under a 2.6 s exponential decay, seeded like everything else here
      const len = Math.floor(ctx.sampleRate * 2.6);
      const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
      const rand = seededRandom(0x4e7b);
      for (let c = 0; c < 2; c++) {
        const data = impulse.getChannelData(c);
        for (let i = 0; i < len; i++) data[i] = (rand() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      this._reverb = ctx.createConvolver();
      this._reverb.buffer = impulse;
    }
    const dry = this._bus(gain);
    const send = ctx.createGain();
    send.gain.value = wet;
    dry.connect(send);
    send.connect(this._reverb);
    this._reverb.disconnect();
    this._reverb.connect(this._master!);
    return dry;
  }

  private _reverb: ConvolverNode | null = null;

  private _brass(out: AudioNode, f: number, at: number, length: number, gain: number): void {
    this._tone(out, "sawtooth", f * 0.985, f, at, 0.05, length, gain, 1400, 2.5);
    this._tone(out, "square", f, f, at, 0.04, length * 0.9, gain * 0.35, 900);
  }

  private _gunshot(out: AudioNode, at: number, boom = 0): void {
    this._noiseBurst(out, at, 0.12 + boom * 0.5, 0.8, "lowpass", 5000, 0.5, 300);
    this._noiseBurst(out, at, 0.025, 0.5, "highpass", 3000, 0.7);
    this._tone(out, "sine", 140 - boom * 60, 45, at, 0.002, 0.12 + boom * 0.5, 0.6 + boom * 0.3);
  }

  private _magic(out: AudioNode, at: number, length: number): void {
    const base = 600 + this._rand() * 300;
    this._tone(out, "sine", base, base * 2, at, 0.04, 0.35 * length, 0.2, undefined, 14);
    this._tone(out, "triangle", base * 1.5, base * 3, at + 0.03, 0.04, 0.3 * length, 0.1);
    this._noiseBurst(out, at, 0.3 * length, 0.12, "bandpass", 5000, 3, 8000);
  }
}
