// The Workbench: what plays while the player sets his men down and on the campaign's map. Marimba, kalimba, plucked strings and a clarinet, with a temple-block
// clock, sandpaper and a small hammer for drums. The tunes are written out below; who plays them, over what, in which key and in what order is drawn afresh
// each time, so that a tune that comes round again is not the same piece. Four bars at a time (musicWorker.ts), and some seconds of nothing after each piece.

import * as I from "./instruments";
import type { Player } from "./mixdown";
import { Bag, bars, chords, nearest, pick, Score, voicing, type Chord, type Phrase, type Step } from "./score";

const struck = (make: (sr: number, midi: number, vel: number, rand: I.Rand) => Float32Array): Player["make"] => (sr, midi, vel, rand) => make(sr, midi, vel, rand);

export const WORKBENCH: Record<string, Player> = {
  marimba: { make: struck(I.marimba), level: 2, pan: -0.12, spread: 0.25, wet: -15, stops: "near" },
  kalimba: { make: struck(I.kalimba), level: -1, pan: 0.35, wet: -12, stops: "near" },
  pizz: { make: struck(I.pizz), level: -1.5, pan: 0.3, spread: 0.1, wet: -14 },
  bass: { make: struck(I.bass), level: 3, pan: 0, wet: -24, stops: "any" },
  clarinet: { make: I.clarinet, level: -7, pan: -0.3, wet: -12, held: true },
  clock: { make: (sr, m, v, r) => I.block(sr, I.hz(m + 14), v, r, 0.7), level: -4.5, pan: -0.35, spread: 1, wet: -13, two: true },
  sand: { make: (sr, m, v, r) => I.sand(sr, v, r, m > 60), level: -4, pan: 0.4, wet: -20, two: true },
  tap: { make: (sr, _m, v, r) => I.tap(sr, v, r), level: -5, pan: 0.2, wet: -13, two: true },
};
export const WORKBENCH_ROOM = 0.8;

/** A tune: eight bars that end open, the last two of them again as they close (`end`), and eight bars of something else (`b`). Eight steps to the bar. `home` is
 *  where it opens and ends, `keys` how far up or down it may be played, in semitones */
export interface Tune { name: string; bpm: number; swing: number; keys: number[]; home: string; a: [chords: string, tune: string]; end: [string, string]; b: [string, string] }

export const TUNES: readonly Tune[] = [
  {
    name: "bench", bpm: 96, swing: 0.6, keys: [0, -2, 3], home: "C6 | G7",
    a: ["C6 | C#o7 Dm7 | G7 | C6 | F F#o7 | C/G A7 | Dm7 G7 | C6 G7",
      "E5 . C5 A4 G4 - . G4, | E5 . C#5 Bb4 A4 - . . | F5 . D5 B4 A4 - . . | G4, A4 C5 D5 E5! - . C5, | A5! . F5 D5 C5 - . . | G5 . E5 C5 C#5 - E5, - | F5 . D5 C5 B4 - D5, - | C5 - . E5, D5 - B4, ."],
    end: ["Dm7 G7 | C6", "F5 . D5 C5 B4 - D5, - | C5! - - - . . . ."],
    b: ["F6 | Fm6 | C/E | Ebo7 | Dm7 | G7 | Em7 A7 | Dm7 G7",
      "A5 - . F5 D5 - C5, - | Ab5 - . F5 D5 - C5, - | G5 - . E5 C5 - . . | F#5 - . Eb5 C5 - A4, - | F5 - . D5 A4 - C5, - | B4 - D5, . F5! - . . | E5 . D5 B4 C#5 - . A4, | D5 . F5 A5 G5! - F5, -"],
  },
  {
    name: "glue", bpm: 84, swing: 0.6, keys: [0, 2, -3], home: "F6 | C7",
    a: ["F6 | D7 | Gm7 | C7 | Am7 D7 | Gm7 C7 | F6 Dm7 | Gm7 C7",
      "C5 - - A4, C5 - D5 - | C5 - - - F#4, - A4 - | Bb4 - - G4, Bb4 - D5 - | Bb4 - - - E4, - G4 - | C5 . E5 - D5 . C5, - | Bb4 . D5 - C5 . Bb4, - | A4 - C5 - F5! - D5, - | Bb4 - D5, - G4 - E4, -"],
    end: ["Gm7 C7 | F6", "D5 - Bb4, - E5 - C5, - | F5! - - - C5, - . ."],
    b: ["Bb6 | Bbm6 | F/A | D7 | G7 | G7 | Gm7 | C7",
      "D5 - F5 - G5 - F5, - | Db5 - F5 - G5 - F5, - | C5 - - - A4, - C5 - | F#5 - - - D5, - C5 - | B4 - D5 - F5 - D5, - | G5 - - F5, D5 - B4 - | Bb4 - D5 - F5 - D5, - | E5 - - D5, C5 - Bb4, -"],
  },
  {
    name: "shavings", bpm: 104, swing: 0.58, keys: [0, -2, 3], home: "G | D7",
    a: ["G | G/B C | G/D D7 | G | G | E7 Am | D7 | G D7",
      "D5 B4, G4 B4, D5 - E5 D5, | D5 B4, G4 B4, E5 - C5 . | D5 B4, G4 A4, F#4 - A4 C5, | B4 - . D5, G5! - . . | D5 B4, G4 B4, D5 - E5 D5, | E5 D5, B4 G#4, A4 - C5 E5, | F#5 E5, D5 C5, A4 - F#4 A4, | G4 - . B4, A4 - F#4, ."],
    end: ["Am7 D7 | G", "C5 E5, D5 C5, F#4 - A4 F#4, | G4! - - - . . . ."],
    b: ["Em | B7 | C | G | Am7 | D7 | G/B Bbo7 | Am7 D7",
      "E5 . B4, . G5 - E5 . | D#5 . B4, . F#5 - D#5 . | E5 . C5, . G5 - E5 . | D5 . B4, . G5 - D5 . | C5 D5, E5 C5, A4 - . C5, | A4 B4, C5 A4, F#4 - . A4, | B4 - D5 - Db5 - E5, - | C5 - E5 - D5 - C5, -"],
  },
  {
    name: "drawer", bpm: 88, swing: 0.56, keys: [0, -2, 3], home: "Am | E7",
    a: ["Am | Am/G | Dm6/F | E7 | Am | D7/F# | Bh7 E7 | Am E7",
      "E5 - - C5, A4 - B4, C5 | E5 - - - C5, - . . | D5 - - B4, A4 - B4, D5 | B4 - - - G#4, - . . | A4 - C5 - E5 - A5 - | F#5 - - - D5, - C5 - | B4 - D5, F5 E5 - D5, B4 | A4 - - . B4, - G#4, -"],
    end: ["Bh7 E7 | Am", "B4 - D5, F5 E5 - G#4, - | A4! - - - . . . ."],
    b: ["C | G/B | Am | Em/G | F | C/E | Dm7 | E7",
      "G5 - - E5, C5 - D5, E5 | D5 - - - B4, - . . | C5 - - E5, A5 - G5, E5 | B4 - - - G4, - . . | A4 - C5 - F5 - E5, C5 | G4 - C5 - E5 - D5, C5 | F5 - - D5, C5 - A4, - | B4 - - D5, G#4 - B4, -"],
  },
  {
    name: "varnish", bpm: 80, swing: 0.5, keys: [0, 2, -3], home: "C6 | FM7",
    a: ["FM7 | G/F | Em7 | Am7 | Dm7 | Gsus G7 | Am7 | Dm7 G7",
      "A4 C5, E5 - C5 - . . | B4 D5, G5 - D5 - . . | G4 B4, D5 - E5 - B4, - | C5 - - - . . E5, - | D5 F5, A5 - F5 - D5, - | C5 - D5, - F5 - D5, B4 | E5 - - C5, A4 - C5 - | D5 - F5, - B4 - D5, -"],
    end: ["C | C6", "C5! - - - G4, - . . | . . . . . . . ."],
    b: ["Am7 | Em7 | FM7 | C/E | Dm7 | Em7 | F6 | G7",
      "E5 - C5 - A4 - C5, - | D5 - B4 - G4 - B4, - | C5 - A4 - E5 - C5, - | G4 - C5 - E5 - G5, - | F5 - - - D5, - A4 - | G5 - - - E5, - B4 - | A5! - - G5, F5 - D5, - | D5 - F5 - B4 - D5, -"],
  },
  {
    name: "nails", bpm: 108, swing: 0.6, keys: [0, 2, -3], home: "Bb6 | F7",
    a: ["Bb6 | G7 | C7 | F7 | Bb6 Bb7/D | Eb6 Eo7 | Bb/F G7 | C7 F7",
      ". F4, Bb4 D5 F5 . D5 . | . F4, B4 D5 F5 . D5 . | . E4, Bb4 C5 E5 . C5 . | . Eb4, A4 C5 Eb5 - C5, . | D5 . Bb4 . D5 - Ab4, . | G4 . Bb4 . Db5 - G4, . | F5 . D5 Bb4, B4 . D5 F5, | E5 . C5 Bb4, A4 - . ."],
    end: ["Cm7 F7 | Bb6", "Eb5 . C5 G4, A4 . C5 Eb5, | D5! . Bb4 . Bb4, . . ."],
    b: ["Eb | Ebm6 | Bb/D | G7 | Cm7 | F7 | Bb6 G7 | Cm7 F7",
      "G5 - Eb5 . Bb4 . G4, . | Gb5 - Eb5 . C5 . Bb4, . | F5 - D5 . Bb4 . F4, . | F5 - D5 . B4 . G4, . | Eb5 . G5 . Eb5 . C5, . | C5 . Eb5 . A4 . C5, . | D5 . F5 . D5 . B4, . | C5 . Eb5 . C5 . A4, ."],
  },
  {
    name: "tea", bpm: 92, swing: 0.6, keys: [0, 3, -2], home: "C6 | G7",
    a: ["Dm7 | G7 | C6 | A7 | Dm7 | G7 | C6 | C6 A7",
      ". . A4, C5 F5 - D5 . | . . . . . . . . | . . G4, A4 E5 - C5 . | . . . . . . . . | . . A4, C5 F5 - A5 . | G5 - F5, D5 B4 - . . | . . E5 D5, C5 - A4 - | G4 - - - . . . ."],
    end: ["Dm7 G7 | C6", ". . F5 D5, B4 - D5 - | C5! - - - . . . ."],
    b: ["F6 | Em7 | Dm7 | C6 | F6 | F#o7 | C/G | G7",
      "C5 - D5 - F5 - A5, - | G5 - - E5, B4 - D5, - | F5 - - D5, A4 - C5, - | E5 - - C5, G4 - . . | A4 - C5 - F5 - D5, - | C5 - Eb5 - A5 - F#5, - | G5 - E5, C5 G4 - C5, - | D5 - - B4, G4 - . ."],
  },
  {
    name: "screw", bpm: 100, swing: 0.6, keys: [0, -2, 3], home: "Em | B7",
    a: ["Em | B7/D# | Em7/D | A7/C# | C6 | B7 | Em | B7",
      "E5 . G4, . B4 - E4, . | D#5 . F#4, . B4 - . . | D5 . G4, . B4 - . . | C#5 . G4, . E5 - . . | C5 . E5 G5, E5 - C5 . | B4 . D#5 F#5, A5 - F#5 . | G5 . E5 B4, G4 - B4, - | F#4 - A4, - D#5 - . ."],
    end: ["Am B7 | Em", "C5 . E5 C5, D#5 - F#5, - | E5! - - - B4, . E4, ."],
    b: ["Am | Em | Am | Em | C | G/B | Am F#h7 | B7",
      "C5 - E5 - A5 - E5, . | B4 - E5 - G5 - E5, . | C5 - E5 - A5 - C6, . | B5 - G5 - E5 - . . | G5 - E5 - C5 - E5, . | G5 - D5 - B4 - D5, . | C5 - A4 - E5 - C5, - | D#5 - F#5 - A4 - B4, -"],
  },
  {
    name: "pencil", bpm: 90, swing: 0.55, keys: [0, 3, -2], home: "D | A7",
    a: ["D | Bm7 | G6 | A7 | D | Bm7 | Em7 A7 | D A7",
      "F#4 - A4 - D5 - E5, F#5 | D5 - - B4, A4 - . . | B4 - D5 - E5 - D5, B4 | A4 - - - C#5, - . . | F#4 - A4 - D5 - E5, F#5 | A5! - - F#5, D5 - B4, - | G4 - B4, E5 C#5 - A4, - | D5 - - . E5, - C#5, -"],
    end: ["Em7 A7 | D", "G4 - B4, E5 C#5 - E5, - | D5! - - - A4, - . ."],
    b: ["G | D/F# | Em7 | A7 | F#m7 | Bm7 | G6 Gm6 | D/A A7",
      "B4 - D5 - G5 - D5, - | A4 - D5 - F#5 - D5, - | G4 - B4 - E5 - D5, B4 | C#5 - - - A4, - . . | C#5 - E5 - A5 - E5, - | B4 - D5 - F#5 - D5, - | E5 - D5, - Bb4 - D5, - | F#5 - D5, - C#5 - E5, -"],
  },
  {
    name: "kettle", bpm: 98, swing: 0.62, keys: [0, -3, 2], home: "F6 | C7",
    a: ["F7 | Bb7 | F7 | D7 | Gm7 | C7 | F6 D7 | Gm7 C7",
      "A4 C5, D5 C5, F5 - Eb5 C5, | D5 - . Bb4, Ab4 - . . | A4 C5, D5 C5, F5 - A5 . | F#5 - D5 C5, A4 - . . | Bb4 . D5 F5, G5 - F5 D5, | E5 . G5 . Bb4 - C5, - | A4 . C5 D5, F#5 - D5, . | F5 . D5 Bb4, E5 - C5, ."],
    end: ["Gm7 C7 | F6", "D5 . Bb4 G4, E5 - C5, . | F5! . C5 A4, F4 - . ."],
    b: ["Bb6 | Bo7 | F/C | D7 | G7 | G7 | C7 | C7",
      "D5 - F5 . G5 - F5, . | D5 - F5 . Ab5 - F5, . | C5 - F5 . A5 - F5, . | C5 - F#5 . A5 - F#5, . | B4 D5, F5 D5, G5 - . . | F5 D5, B4 D5, G4 - . . | Bb4 C5, E5 C5, G5 - E5 . | C5 - Bb4, - G4 - E4, -"],
  },
];

/** Who has the tune, and what is under it */
interface Scene {
  lead: "marimba" | "kalimba" | "clarinet" | "pizz" | "talk" | "octaves" | "none";
  under: "strings" | "sparse" | "lilt" | "broken" | "none";
  bass: "two" | "long" | "none";
  second?: boolean;
  clock?: boolean;
  sand?: boolean;
  tap?: boolean;
}
const SCENES: Record<string, Scene> = {
  alone: { lead: "marimba", under: "none", bass: "none", clock: true },
  thumb: { lead: "kalimba", under: "none", bass: "long", clock: true },
  bench: { lead: "marimba", under: "strings", bass: "two", clock: true, tap: true },
  busy: { lead: "marimba", under: "strings", bass: "two", clock: true, sand: true, second: true },
  song: { lead: "clarinet", under: "broken", bass: "long", sand: true },
  box: { lead: "kalimba", under: "sparse", bass: "two", sand: true, second: true },
  talk: { lead: "talk", under: "lilt", bass: "two", clock: true, tap: true },
  plucked: { lead: "pizz", under: "broken", bass: "two", clock: true, tap: true },
  twins: { lead: "octaves", under: "strings", bass: "two", clock: true, sand: true },
};
/** The scenes a piece goes through, a letter for each eight bars: `a` ends open, `A` closes, `b` is the other eight; a dash is four bars without the tune */
const FORMS: [string, string[]][] = [
  ["aAbA", ["alone", "bench", "song", "busy"]], ["aAbA", ["thumb", "bench", "talk", "twins"]], ["aAbA", ["bench", "busy", "box", "talk"]], ["abA", ["thumb", "song", "bench"]],
  ["abA", ["box", "plucked", "busy"]], ["aA-bA", ["plucked", "talk", "song", "twins"]], ["aA-bA", ["bench", "box", "alone", "busy"]], ["abA", ["song", "talk", "box"]],
  ["aAbA", ["song", "plucked", "thumb", "bench"]], ["aA-bA", ["talk", "busy", "box", "bench"]], ["abA", ["alone", "box", "twins"]], ["aAbA", ["plucked", "bench", "alone", "box"]],
];

interface Bar { chords: Chord[]; steps: Step[] }
const written = ([names, tune]: [string, string], up: number): Bar[] => {
  const steps = bars(tune);
  return chords(names).map((c, i) => ({
    chords: c.map((x) => ({ ...x, tones: x.tones.map((t) => (t + up + 12) % 12), bass: (x.bass + up + 12) % 12 })),
    steps: steps[i].map((s) => ({ ...s, notes: s.notes.map((n) => n + up) })),
  }));
};
/** A tune's bars, for the checks as much as for the player */
export function barsOf(tune: Tune, part: "a" | "A" | "b", up = 0): Bar[] {
  if (part === "b") return written(tune.b, up);
  const a = written(tune.a, up);
  return part === "a" ? a : [...a.slice(0, 6), ...written(tune.end, up)];
}

type Part = { kind: "open" | "close"; bars: Bar[]; way: number } | { kind: "tune"; bars: Bar[]; scene: Scene; last: boolean };

export class Workbench {
  private readonly _tunes: Bag<Tune>;
  private readonly _forms: Bag<(typeof FORMS)[number]>;
  private readonly _keys = new Map<Tune, number>();
  private _piece: { tune: Tune; beat: number; swing: number; says: string } | null = null;
  private _parts: Part[] = [];
  private _hand: number[] | null = null;
  private _foot = 43;
  private _second = 62;

  constructor(private readonly _rand: I.Rand, visit = 0) {
    this._tunes = new Bag(TUNES, _rand, 5, TUNES[(visit * 3) % TUNES.length]);
    this._forms = new Bag(FORMS, _rand, 4);
  }

  /** The next four bars (two, as a piece opens or ends) */
  next(): Phrase {
    if (!this._parts.length) this._begin();
    const part = this._parts.shift()!, { beat, swing, says } = this._piece!, s = new Score(beat, this._rand);
    if (part.kind === "tune") this._play(s, part.bars, part.scene, swing, part.last);
    else if (part.kind === "open") this._open(s, part.bars, part.way);
    else this._close(s, part.bars, part.way);
    return { notes: s.notes, lead: 0.12, seconds: part.bars.length * 4 * beat, rest: this._parts.length ? 0 : 9 + 12 * this._rand(), says: `${says} ${part.kind === "tune" ? part.scene.lead : part.kind}` };
  }

  private _begin(): void {
    const r = this._rand, tune = this._tunes.draw(), [form, scenes] = this._forms.draw();
    // (its next key along, so that a tune comes back in another)
    const turn = (this._keys.get(tune) ?? Math.floor(r() * tune.keys.length)) + 1, up = tune.keys[turn % tune.keys.length], home = written([tune.home, ". . . . . . . . | . . . . . . . ."], up);
    this._keys.set(tune, turn);
    this._piece = { tune, beat: 60 / (tune.bpm * (0.96 + 0.08 * r())), swing: tune.swing, says: `${tune.name}${up ? (up > 0 ? "+" : "") + up : ""}` };
    this._hand = null;
    if (r() < 0.75) this._parts.push({ kind: "open", bars: home, way: Math.floor(r() * 3) });
    let n = 0;
    for (const letter of form) {
      if (letter === "-") { this._parts.push({ kind: "tune", bars: [...home, ...home], scene: { ...SCENES[scenes[n - 1]], lead: "none", second: false }, last: false }); continue; }
      const all = barsOf(tune, letter as "a" | "A" | "b", up), scene = SCENES[scenes[n++]];
      this._parts.push({ kind: "tune", bars: all.slice(0, 4), scene, last: false }, { kind: "tune", bars: all.slice(4), scene, last: true });
    }
    this._parts.push({ kind: "close", bars: [home[0], home[0]], way: Math.floor(r() * 3) });
  }

  // ─── The parts ───

  private _play(s: Score, on: Bar[], scene: Scene, swing: number, last: boolean): void {
    const r = this._rand;
    on.forEach((b, i) => { b = { ...b, steps: this._handled(b) }; this._lead(s, b, i * 4, scene, swing, i); });
    if (scene.lead !== "none") this._answer(s, on, scene, swing);
    this._under(s, on, scene, swing);
    if (scene.bass !== "none") this._bass(s, on, scene.bass);
    if (scene.second) this._secondVoice(s, on);
    const slow = r() < 0.4;
    for (let i = 0; i < on.length; i++) {
      if (scene.clock) s.write("clock", i * 4, 1, slow ? (i % 2 ? "x62, . x62, ." : "x67 . x67 .") : last && i === on.length - 1 ? "x67 x62, x67 ." : "x67 x62, x67 x62,", { vel: slow ? 0.44 : 0.5 });
      if (scene.sand) s.write("sand", i * 4, 1, i % 2 && r() < 0.3 ? ". x . x64," : ". x . x64", { vel: 0.42 });
      if (scene.tap && i % 2 === 1 && r() < 0.7) s.write("tap", i * 4 + 3, 0.5, r() < 0.6 ? "x, x" : ". x", { vel: 0.45, swing });
    }
  }

  /** A tune played again is not played the same: a light note left out here, a long one touched a second time there */
  private _handled({ steps, chords: on }: Bar): Step[] {
    const r = this._rand, out = steps.map((s) => (s.notes.length && s.lean < 1 && r() < 0.16 ? { ...s, notes: [], held: true } : { ...s }));
    for (let i = 2; i < out.length; i += 2) {
      if (!out[i].held || !out[i - 1].held || r() > 0.14) continue;
      const from = out[i - 2].notes[0];
      if (from === undefined) continue;
      const c = on[Math.floor((i * on.length) / out.length)], by = c.tones.map((t) => nearest(t, from + (r() < 0.5 ? 3 : -3), from - 5, from + 5)).filter((m) => Math.abs(m - from) > 1);
      out[i] = { notes: [by[Math.floor(r() * by.length)] ?? from], held: false, lean: 0.62 };
    }
    return out;
  }

  private _lead(s: Score, { steps }: Bar, at: number, scene: Scene, swing: number, n: number): void {
    const who = scene.lead === "talk" ? (n % 4 < 2 ? "marimba" : "kalimba") : scene.lead;
    if (who === "none") return;
    if (who === "clarinet") {
      // sung: held to the next note, an octave down, where the reed is warm
      const sung = steps.map((x, i) => (!x.notes.length && i && !x.held && (i % 2 || !steps.slice(i).every((y) => !y.notes.length)) ? { ...x, held: true } : x));
      s.line("clarinet", at, 0.5, sung, { vel: 0.64, swing, hold: 0.97, up: -12 });
    } else if (who === "octaves") {
      s.line("marimba", at, 0.5, steps, { vel: 0.55, swing });
      s.line("kalimba", at, 0.5, steps.map((x, i) => (i % 2 ? { ...x, notes: [], held: true } : x)), { vel: 0.36, swing, up: 12 });
    } else s.line(who, at, 0.5, steps, { vel: who === "marimba" ? 0.58 : who === "pizz" ? 0.66 : 0.6, swing });
  }

  /** Where the tune is silent for half a bar or more, someone else may put in a few notes of the chord */
  private _answer(s: Score, on: Bar[], scene: Scene, swing: number): void {
    const r = this._rand, who = scene.lead === "kalimba" ? "marimba" : "kalimba";
    on.forEach(({ steps, chords: c }, i) => {
      let quiet = steps.length;
      while (quiet > 0 && !steps[quiet - 1].notes.length && !steps[quiet - 1].held) quiet--;
      const room = steps.length - quiet;
      if (room < 4 || (room < 8 && r() < 0.45)) return;
      const on_ = c[c.length - 1], from = who === "kalimba" ? 72 : 67, up = [0, 1, 2, 3].map((k) => nearest(on_.tones[k % on_.tones.length], from + k * 3, from - 3, from + 14)).sort((a, b) => a - b), first = room >= 8 ? 2 : quiet + 1;
      const way = pick(r, [[0, 1, 2], 3], [[2, 1, 0], 2], [[0, 2, 1], 2], [[1, 3, 2], 1]);
      way.forEach((k, j) => { const step = first + j; if (step < 8) s.note(who, i * 4 + Math.floor(step / 2) + (step % 2 ? swing : 0), up[k], 0.42 - 0.04 * j); });
      if (room >= 8) s.note(who, i * 4 + 3, up[way[1]], 0.36);
    });
  }

  private _under(s: Score, on: Bar[], { under, lead }: Scene, swing: number): void {
    if (under === "none") return;
    const r = this._rand, broken = under === "broken", [low, high] = broken && lead === "clarinet" ? [67, 81] : [55, 69];
    const way = pick(r, [[-1, 0, -1, 1, -1, 2, -1, 1], 3], [[0, -1, 1, -1, 2, -1, 1, -1], 2], [[-1, 0, 1, 2, -1, 2, 1, -1], 2]), who = lead === "clarinet" ? pick(r, ["kalimba", 1], ["marimba", 1]) : "marimba";
    if (this._hand && Math.abs(this._hand[1] - (low + high) / 2) > 8) this._hand = null;
    on.forEach(({ chords: c }, i) => {
      const hands = c.map((x) => (this._hand = voicing(x, this._hand, low, high))), hand = (beat: number): number[] => hands[Math.min(c.length - 1, Math.floor((beat * c.length) / 4))];
      const strum = (beat: number, vel: number): void => hand(beat).forEach((m, k) => s.note("pizz", i * 4 + beat, m, vel, 1, k * 0.014));
      if (broken) way.forEach((k, step) => { const beat = Math.floor(step / 2) + (step % 2 ? swing : 0); if (k >= 0) s.note(who, i * 4 + beat, hand(beat)[k], 0.35 * (step % 4 ? 0.85 : 1)); });
      else {
        strum(1, 0.32);
        if (under === "lilt") strum(2 + swing, 0.29);
        else if (under === "strings" || c.length > 1) strum(3, 0.27);
      }
    });
  }

  private _bass(s: Score, on: Bar[], way: "two" | "long"): void {
    const r = this._rand, to = (tone: number): number => (this._foot = nearest(tone, this._foot, 38, 52));
    on.forEach(({ chords: c }, i) => {
      const next = on[i + 1]?.chords[0];
      to(c[0].bass);
      // (left alone it wanders off to one end; the middle of the string is where it sounds)
      if (this._foot > 50 && this._foot - 12 >= 40) this._foot -= 12; else if (this._foot < 40) this._foot += 12;
      s.note("bass", i * 4, this._foot, 0.52, 2);
      if (c.length > 1) s.note("bass", i * 4 + 2, to(c[1].bass), 0.48, 2);
      else if (way === "two") {
        const fifth = c[0].tones[2] === c[0].bass ? c[0].tones[0] : c[0].tones[2];
        s.note("bass", i * 4 + 2, nearest(fifth, this._foot - 4, 38, 52), 0.42, 2);
      }
      // now and then a step into the next bar's note, from just under it
      if (way === "two" && next && r() < 0.3) { const goal = nearest(next.bass, this._foot, 39, 52); if (Math.abs(goal - this._foot) > 1) s.note("bass", i * 4 + 3, goal - 1, 0.36); }
    });
  }

  /** A clarinet under the tune, a long note or two to the bar, moving as little as the chords let it */
  private _secondVoice(s: Score, on: Bar[]): void {
    on.forEach(({ chords: c, steps }, i) => {
      const half = c.length > 1 || this._rand() < 0.35;
      for (let h = 0; h < (half ? 2 : 1); h++) {
        const now = c[Math.min(c.length - 1, h)], before = h ? steps.slice(2, 4) : (on[i - 1]?.steps.slice(6) ?? []), span = [...before, ...steps.slice(h * 4, half ? h * 4 + 4 : 8)].flatMap((x) => x.notes), wants = [now.tones[1], now.tones[3] ?? now.tones[2], now.tones[2]];
        const rubs = (m: number): boolean => span.some((n) => Math.abs(n - m) < 3 || Math.abs(n - m) === 13);
        const from = h === 1 && c.length === 1 ? wants.slice(1) : wants, best = from.map((t, k) => ({ m: nearest(t, this._second, 57, 69), k })).filter(({ m }) => !rubs(m)).sort((a, b) => Math.abs(a.m - this._second) + a.k * 1.5 - Math.abs(b.m - this._second) - b.k * 1.5)[0];
        if (!best) continue;
        this._second = best.m;
        s.line("clarinet", i * 4 + h * 2, half ? 2 : 4, [{ notes: [best.m], held: false, lean: 1 }], { vel: 0.44, hold: 0.98 });
      }
    });
  }

  private _open(s: Score, on: Bar[], way: number): void {
    if (way === 0) {
      s.write("clock", 0, 1, "x67, x62, x67 x62, | x67 x62, x67 x62", { vel: 0.46 });
      s.write("tap", 6, 0.5, ". x, x x", { vel: 0.4, swing: 0.6 });
    } else {
      if (way === 1) this._under(s, on, { lead: "none", under: "strings", bass: "none" }, 0.6);
      else voicing(on[0].chords[0], null, 67, 79).concat(nearest(on[0].chords[0].tones[0], 81, 77, 88)).forEach((m, k) => s.note("kalimba", k + (k === 3 ? 1 : 0), m, 0.4 - 0.03 * k));
      s.write("clock", 0, 1, "x67, x62, x67, x62, | x67 x62, x67 x62,", { vel: 0.42 });
      this._bass(s, on, "long");
    }
  }

  private _close(s: Score, on: Bar[], way: number): void {
    const home = on[0].chords[0], hand = voicing(home, this._hand, 60, 74), top = nearest(home.tones[0], 79, 72, 86);
    s.note("bass", 0, nearest(home.bass, 40, 36, 48), 0.5, 4);
    if (way === 0) {
      hand.concat(top).forEach((m, k) => s.note("marimba", 1, m, 0.42, 2, k * 0.045));
      s.write("tap", 4, 0.5, ". . x, x", { vel: 0.4, swing: 0.6 });
    } else if (way === 1) {
      hand.forEach((m, k) => s.note("pizz", 1, m, 0.32, 1, k * 0.02));
      [top - 12, nearest(home.tones[2], top - 5, 60, 84), top].forEach((m, k) => s.note("kalimba", 2 + k * 0.67, m, 0.42 - 0.04 * k));
    } else {
      hand.forEach((m, k) => s.note("kalimba", 0.5 + k * 0.5, m + 12, 0.4 - 0.05 * k));
      s.write("clock", 2, 1, "x67, x62, . x67, . . . x62,", { vel: 0.4 });
    }
  }
}
