// The Clockwork: what plays through a battle. A spring is wound, a music box begins over a ticking clock and a small organ, and as the battle goes on it runs
// away with them as a carousel: a xylophone and a squeezebox, a drum, a bassoon, bells, faster and fuller with every four bars that the fight has grown hotter.
// Three beats to the bar, in D minor as written; the key, the opening and the order of the tunes are drawn afresh for each battle, and no battle is long
// enough to hear one of them twice.

import * as I from "./instruments";
import type { Player } from "./mixdown";
import { Bag, bar, bars, chords, nearest, Score, voicing, type Chord, type Phrase, type Step } from "./score";

const struck = (make: (sr: number, midi: number, vel: number, rand: I.Rand) => Float32Array): Player["make"] => (sr, midi, vel, rand) => make(sr, midi, vel, rand);

export const CLOCKWORK: Record<string, Player> = {
  box: { make: struck(I.musicBox), level: 0, pan: -0.1, spread: 0.2, wet: -11, stops: "near" },
  xylo: { make: struck(I.xylophone), level: -4, pan: 0.2, spread: 0.2, wet: -14 },
  glocken: { make: struck(I.glocken), level: -9, pan: -0.25, wet: -12, stops: "near" },
  bass: { make: struck(I.bass), level: 0, pan: 0, wet: -22, stops: "any" },
  bassoon: { make: I.bassoon, level: -7, pan: 0.1, wet: -18, held: true },
  organ: { make: I.harmonium, level: -11, pan: 0.15, spread: 0.6, wet: -10, held: true },
  squeeze: { make: (sr, m, v, r, len) => I.accordion(sr, m, v, r, len), level: -4.5, pan: -0.22, spread: 0.2, wet: -15, held: true },
  clock: { make: (sr, m, v, r) => I.block(sr, I.hz(m + 18), v, r, 0.15), level: -8.5, pan: 0.3, spread: 0.6, wet: -14, two: true },
  wind: { make: (sr, m, _v, r) => (m > 60 ? I.ratchet(sr, 16, 0.55, r) : I.ratchet(sr, 9, 0.62, r)), level: -11, pan: 0.3, wet: -14 },
  snare: { make: (sr, _m, v, r) => I.snare(sr, v, r, 0.5), level: -3.5, pan: -0.15, wet: -16, two: true },
  drum: { make: (sr, _m, v, r) => I.skin(sr, 78, v, r, 0.26, 0.25), level: -1, pan: 0, wet: -20, two: true },
};
export const CLOCKWORK_ROOM = 1.0;

export interface Strain { name: string; chords: string; tune: string }

/** Eight bars each for the music box, six steps to the bar. Each ends hanging, for the carousel to come in on */
export const OPENINGS: readonly Strain[] = [
  { name: "wound", chords: "Dm | Am/C | Bb | F/A | Gm | Dm/F | Eh7 | A7", tune: "A5 - - - F5 - | E5 - - - C5, - | D5 - - - F5 - | A5 - - - - - | Bb5! - - - G5 - | A5 - - - F5, - | G5 - F5 - E5 - | C#5 - - - - -" },
  { name: "stair", chords: "Dm | A7/C# | F/C | G7/B | Bb | F/A | Eh7/G | A7", tune: "A5 - - - D6 - | C#6 - - - A5, - | C6 - - - A5 - | B5 - - - G5, - | Bb5! - - - D6 - | C6 - - - F5, - | G5 - Bb5 - D6 - | C#6 - - - - -" },
  { name: "round", chords: "Dm | Dm | Gm | Gm | C7 | F | Eh7 | A7", tune: "D5 - - - A5 - | F5 - - - E5, - | D5 - - - G5 - | Bb5 - - - - - | C6! - - - Bb5 - | A5 - - - F5, - | G5 - Bb5 - D6 - | C#6 - - - - -" },
  { name: "pedal", chords: "Dm | Gm/D | A7/C# | Dm | Bb | F | Gm | A7", tune: "D5 - F5 - A5 - | D6 - - - Bb5, - | G5 - - - E5 - | F5 - - - - - | D5 - F5 - Bb5! - | A5 - - - C6 - | Bb5 - - - G5, - | A5 - - - - -" },
  { name: "sigh", chords: "Dm | Gm/D | C | F | Bb | Gm | Eh7 | A7", tune: "A5 - - - F5 - | G5 - - - Bb5, - | G5 - - - E5 - | F5 - - - - - | D5! - - - F5 - | Bb5 - - - G5, - | G5 - Bb5 - D5 - | C#5 - - - - -" },
  { name: "lilt", chords: "Dm | Gm/Bb | A7/C# | Dm | Bb | F/A | Eh7 | A7", tune: "A5 - - F5 - - | G5 - - Bb5 - - | A5 - - E5, - - | F5 - - - - - | D5 - F5 Bb5! - F5, | A5 - C6 F5 - - | G5 - Bb5 E5 - - | C#5 - - - - -" },
  { name: "echo", chords: "Dm | Dm/C | Gm/Bb | A7 | Dm | Bb | Gm | A7", tune: "D6 - A5 - F5, - | D6 - A5 - F5, - | D6 - Bb5 - G5, - | C#6 - A5 - - - | F5! - A5 - D6 - | F5 - Bb5 - D6, - | G5 - Bb5 - D6 - | C#6 - - - - -" },
  { name: "hinge", chords: "Dm | A7 | A7 | Dm | Gm | Dm/F | Eh7 | A7", tune: "F5 - E5 - D5 - | C#5 - - - A5, - | G5 - F#5, - G5 - | F5 - - - A5, - | Bb5! - A5, - G5 - | A5 - G5, - F5 - | E5 - - - G5 - | A5 - - - - -" },
];

/** Sixteen bars each for the carousel */
export const STRAINS: readonly Strain[] = [
  {
    name: "carousel", chords: "Dm | Dm/A | Gm | A7 | Dm | Bb | A7/G | Dm | D7 | Gm | C7 | F | Bb | Eh7 | A7 | Dm",
    tune: "A5! G#5 A5 F5 D5 F5 | A5! G#5 A5 D6 A5 F5 | Bb5! A5 Bb5 G5 D5 G5 | A5! G5 E5 C#5 E5 G5 | F5! E5 F5 A5 F5 D5 | D5! C#5 D5 F5 Bb5 F5 | G5! Bb5 G5 E5 C#5 E5 | D5! A4 D5 F5 - . | F#5! A5 C6 D6 C6 A5 | Bb5! D6 Bb5 G5 - . | E5! G5 Bb5 C6 Bb5 G5 | A5! C6 A5 F5 - . | D5! F5 Bb5 D6 Bb5 F5 | E5! G5 Bb5 D6 Bb5 G5 | C#6! A5 G5 E5 C#5 E5 | D5! . A5 . D6! .",
  },
  {
    name: "cogs", chords: "Dm | A7/C# | F/C | G/B | Gm/Bb | Dm/A | G#o7 | A7 | Dm | A7/C# | F/C | G/B | Gm/Bb | Dm/A | A7 | Dm",
    tune: "D6! A5 F5 A5 D6 A5 | C#6! A5 E5 A5 C#6 A5 | C6! A5 F5 A5 C6 A5 | B5! G5 D5 G5 B5 G5 | Bb5! G5 D5 G5 Bb5 D6 | A5! F5 D5 F5 A5 D6 | G#5! F5 D5 F5 B5 F5 | A5! C#5 E5 G5 - . | F5! A5 D6 A5 F5 D5 | E5! A5 C#6 A5 E5 C#5 | F5! A5 C6 A5 F5 C5 | G5! B5 D6 B5 G5 D5 | Bb5! A5 G5 Bb5 D6 Bb5 | A5! G#5 A5 F5 D5 F5 | E5! G5 C#6 A5 G5 E5 | D5! . D6 . D6! .",
  },
  {
    name: "ribbons", chords: "F | F/A | Bb | Bo7 | F/C | D7 | Gm7 | C7 | F | F/A | Bb | Bo7 | F/C | C7 | F | A7",
    tune: "C5! F5 A5 C6 A5 F5 | C5! F5 A5 C6 D6 C6 | D6! Bb5 F5 Bb5 D6 Bb5 | D6! B5 F5 B5 D6 B5 | C6! A5 F5 A5 C6 A5 | F#5! A5 C6 D6 C6 A5 | Bb5! G5 D5 G5 Bb5 G5 | E5! G5 Bb5 C6 - . | A5! G#5 A5 C6 A5 F5 | A5! G#5 A5 C6 D6 C6 | Bb5! A5 Bb5 D6 Bb5 F5 | B5! A#5 B5 D6 B5 Ab5 | C6! B5 C6 A5 F5 A5 | G5! E5 G5 Bb5 C6 E5 | F5! A5 C6 A5 F5 . | A5! . G5 . E5! .",
  },
  {
    name: "gallop", chords: "Dm | Dm | Gm | Gm | A7 | A7 | Dm | A7 | Dm | D7 | Gm | Gm6 | Dm/A | A7 | Dm | Dm",
    tune: "D5! D5 A5 A5 F5 F5 | D5! D5 A5 A5 F5 D5 | Bb5! Bb5 G5 G5 D5 D5 | G5! G5 Bb5 Bb5 D6 Bb5 | C#6! C#6 A5 A5 G5 G5 | E5! E5 G5 G5 A5 G5 | F5! F5 A5 A5 D6 A5 | A5! G5 E5 C#5 - . | D6! A5 D6 A5 F5 A5 | D6! A5 D6 C6 A5 F#5 | G5! Bb5 D6 Bb5 G5 Bb5 | E5! G5 Bb5 G5 E5 G5 | F5! A5 D6 A5 F5 A5 | E5! G5 C#6 A5 G5 E5 | D5! F5 A5 F5 D5 F5 | D5! . A5 . D5! .",
  },
  {
    name: "limp", chords: "Dm | Bb | Gm | A7 | Dm | Bb | A7 | Dm | Bb | F | Gm | Dm | Bb | F/A | Gm | A7",
    tune: "A5! . F5 A5! . F5 | D6! . Bb5 F5! . D5 | G5! . Bb5 G5! . D5 | E5! . G5 C#6! . A5 | D6! . A5 F5! . A5 | D5! . F5 Bb5! . F5 | E5! G5 A5 C#6 A5 G5 | F5! . D5 D5! - . | D5! F5 Bb5 F5 D5 F5 | C5! F5 A5 F5 C5 F5 | D5! G5 Bb5 G5 D5 G5 | D5! F5 A5 F5 D5 F5 | Bb5! . D6 Bb5 F5 . | A5! . C6 A5 F5 . | G5! . Bb5 G5 D5 . | C#5! E5 G5 A5 - .",
  },
  {
    name: "chase", chords: "Dm | A7 | Dm | A7 | Gm | Dm | A7 | Dm | F | C7 | F | A7 | Bb | Gm | A7 | Dm",
    tune: "D5! E5 F5 G5 A5 F5 | E5! F5 G5 A5 G5 E5 | F5! G5 A5 Bb5 A5 F5 | E5! C#5 E5 G5 A5 G5 | G5! A5 Bb5 C6 D6 Bb5 | A5! F5 D5 F5 A5 D6 | C#6! D6 C#6 A5 G5 E5 | F5! . D5 . A4 . | A5! C6 A5 F5 A5 F5 | G5! Bb5 G5 E5 G5 E5 | F5! A5 C6 A5 C6 A5 | G5! E5 C#5 E5 A5 G5 | F5! Bb5 D6 Bb5 F5 D5 | G5! Bb5 D6 Bb5 G5 D5 | C#5! E5 G5 A5 C#6 A5 | D6! . A5 . D5! .",
  },
  {
    name: "hiccup", chords: "Dm | Dm | A7 | A7 | A7 | A7 | Dm | Dm | Gm | Dm | A7 | Dm | Gm | Dm | A7 | Dm",
    tune: "A5! . . A5 F5 . | D5! . . D5 F5 . | G5! . . G5 E5 . | C#5! . . C#5 E5 . | G5! . . G5 E5 . | C#5! E5 G5 A5 G5 E5 | F5! . . F5 D5 . | A4! D5 F5 A5 - . | Bb5! . D6 Bb5 G5 . | A5! . D6 A5 F5 . | G5! . A5 G5 E5 . | F5! . A5 F5 D5 . | Bb5! . D6 Bb5 G5 . | A5! . F5 D5 F5 . | E5! G5 C#6 A5 G5 E5 | D5! . F5 . D5! .",
  },
  {
    name: "organ-grinder", chords: "Dm | Dm | Gm | Gm | C7 | C7 | F | A7 | Dm | Dm | Gm | Gm | Bb | A7 | Dm | Dm",
    tune: "A5! - - - G#5 A5 | D6! - - A5 F5 - | Bb5! - - - A5 Bb5 | D6! - - Bb5 G5 - | C6! - - - B5 C6 | E6! - - C6 Bb5 - | A5! - - - C6 - | A5! - G5 - E5 - | A5! - - - G#5 A5 | D6! - - A5 F5 - | Bb5! - - - A5 Bb5 | D6! - - Bb5 G5 - | F5! - Bb5 - D6 - | C#6! - - A5 G5 E5 | D5! F5 A5 D6 A5 F5 | D5! . D6 . D5 .",
  },
  {
    name: "spinning", chords: "Bb | F/A | Gm | Dm/F | Eh7 | A7 | Dm | D7 | Gm | Gm | F | F | Eh7 | A7 | Dm | Dm",
    tune: "F5! D5 F5 Bb5 F5 D5 | F5! C5 F5 A5 F5 C5 | G5! D5 G5 Bb5 G5 D5 | A5! F5 A5 D6 A5 F5 | Bb5! G5 E5 G5 Bb5 D6 | C#6! A5 E5 A5 G5 E5 | F5! A5 D6 A5 F5 A5 | F#5! A5 C6 A5 - . | Bb5! A5 G5 A5 Bb5 D6 | Bb5! A5 G5 D5 G5 Bb5 | A5! G5 F5 G5 A5 C6 | A5! G5 F5 C5 F5 A5 | G5! E5 G5 Bb5 G5 E5 | C#5! E5 A5 G5 E5 C#5 | D5! F5 A5 D6 A5 F5 | D5! . D6 . D5! .",
  },
];

interface Bar { chord: Chord; steps: Step[] }
/** A strain's bars, for the checks as much as for the player */
export function barsOf(strain: Strain, up = 0): Bar[] {
  const steps = bars(strain.tune);
  return chords(strain.chords).map(([c], i) => ({
    chord: { ...c, tones: c.tones.map((t) => (t + up + 12) % 12), bass: (c.bass + up + 12) % 12 },
    steps: steps[i].map((s) => ({ ...s, notes: s.notes.map((n) => n + up) })),
  }));
}

/** Beats a minute as the box begins, and those a battle's heat drives it to; it gains at most so much with each four bars */
const SLOWEST = 134, WARM = 154, FASTEST = 182, GAINS = 10;
/** Keys a battle may be in, semitones from D minor: those the horn that opens it (A and E) lies in */
const KEYS = [0, -5, 2, -3];

const SNARE = {
  light: [bar(". . x, . x, ."), bar(". . x, . x, ."), bar(". . x, . x, ."), bar(". . x . x, .")],
  full: [bar(". . x . x x,"), bar(". . x . x x,"), bar(". . x . x x,"), bar(". . x . x x,")],
  roll: bar("x x x x x! ."),
};

export class Clockwork {
  private readonly _openings: Bag<Strain>;
  private readonly _strains: Bag<Strain>;
  private readonly _keys: Bag<number>;
  private _bars: Bar[] = [];
  private _name = "";
  private _opening = true;
  private _up = 0;
  private _raised = false;
  private _bpm = SLOWEST;
  private _level = 0;
  private _full = 0;
  private _foot = 45;
  private _bell = 90;
  private _hand: number[] | null = null;

  constructor(private readonly _rand: I.Rand, visit = 0) {
    this._openings = new Bag(OPENINGS, _rand, 4, OPENINGS[(visit * 3) % OPENINGS.length]);
    this._strains = new Bag(STRAINS, _rand, 5, STRAINS[(visit * 4) % STRAINS.length]);
    this._keys = new Bag(KEYS, _rand, 1);
  }

  /** A new battle: wound up again from the start */
  begin(): void {
    const opening = this._openings.draw();
    this._up = this._keys.draw();
    this._bars = barsOf(opening, this._up);
    this._name = opening.name;
    this._opening = true;
    this._raised = false;
    this._bpm = SLOWEST;
    this._level = 0;
    this._full = 0;
    this._hand = null;
  }

  /** The next four bars, for a battle this hot (0 as it begins, 1 at its height) */
  next(heat: number): Phrase {
    const r = this._rand, first = this._opening && this._bars.length === 8;
    // a box that has hardly begun gives way at once if they are already dying
    let wind = first;
    if ((this._opening && !first && heat > 0.42) || !this._bars.length) {
      wind = this._opening;
      this._opening = false;
      const strain = this._strains.draw();
      // (at its height it goes up a tone, once, as a carousel does when it is given its head)
      if (!wind && heat > 0.8 && !this._raised && this._up <= 0) { this._raised = true; this._up += 2; }
      this._bars = barsOf(strain, this._up);
      this._name = strain.name;
    }
    const on = this._bars.splice(0, 4), wants = this._opening ? 0 : heat < 0.25 ? 1 : heat < 0.5 ? 2 : heat < 0.78 ? 3 : 4;
    this._level += Math.max(-1, Math.min(this._level === 0 ? 2 : 1, wants - this._level));
    this._bpm = Math.min(FASTEST, first ? SLOWEST : Math.max(this._bpm, Math.min(this._bpm + GAINS, 2 * Math.round((WARM + (FASTEST - WARM) * heat) / 2))));
    const beat = 60 / this._bpm, s = new Score(beat, r), over = !this._bars.length;
    // after sixteen bars of all it has (twenty-eight at the very height), the box alone again for four, and then all of it once more
    const breath = this._level >= 3 && ++this._full > (heat < 0.97 ? 4 : 7);
    if (breath) this._full = 0;
    if (this._opening) this._box(s, on, first);
    else if (breath) this._breath(s, on);
    else this._carousel(s, on, this._level, over);
    if (wind) s.notes.push({ who: "wind", midi: first ? 60 : 72, vel: 0.55, len: 1, t: first ? -0.72 : -1.1 * beat });
    return { notes: s.notes, lead: first ? 0.8 : wind ? 0.6 : 0.12, seconds: 12 * beat, rest: 0, says: `${this._name}${this._up ? (this._up > 0 ? "+" : "") + this._up : ""} ${this._bpm} ${this._opening ? "box" : breath ? "breath" : "level " + this._level}` };
  }

  /** The music box over a small organ and the clock */
  private _box(s: Score, on: Bar[], first: boolean): void {
    const soft = first ? 0.88 : 0.9;
    on.forEach(({ chord: c, steps }, i) => {
      const at = i * 3, high = steps.find((x) => x.notes.length)?.notes[0] ?? 77;
      s.line("box", at, 0.5, steps, { vel: 0.5 * soft });
      // the comb's lower teeth, where the tune lets them be heard
      if (steps[2].held) s.note("box", at + 1, nearest(c.tones[(i + 1) % 3 === 0 ? 2 : 0], 69, 62, Math.min(74, high - 3)), 0.3 * soft);
      if (steps[4].held) s.note("box", at + 2, nearest(c.tones[1], 66, 62, Math.min(74, high - 3)), 0.24 * soft);
      this._bass(s, c, at, 0.46 * soft, 0);
      const hand = (this._hand = voicing(c, this._hand, 55, 69));
      hand.slice(0, 2).forEach((m) => s.note("organ", at, m, 0.42 * soft, 3));
      this._clock(s, at, i, 0.48 * soft, false);
      if (!first) { hand.forEach((m) => { s.note("squeeze", at + 1, m + 12, 0.28, 0.42); s.note("squeeze", at + 2, m + 12, 0.24, 0.42); }); s.note("drum", at, 60, 0.36); }
    });
  }

  private _carousel(s: Score, on: Bar[], level: number, over: boolean): void {
    const loud = [0, 0.82, 0.92, 0.97, 1][level], second = over || this._bars.length === 4;
    on.forEach(({ chord: c, steps }, i) => {
      const at = i * 3, end = over && i === 3, sung = steps.some((x) => x.held && x.notes.length === 0) && steps.filter((x) => x.notes.length).length < 5;
      s.line("xylo", at, 0.5, steps, { vel: 0.62 * loud });
      // the squeezebox takes the tune up too, an octave under it: always at the height, in the second half before that
      if (level === 4 || (level === 3 && second) || (level >= 2 && sung)) s.line("squeeze", at, 0.5, steps, { vel: 0.55 * loud, hold: 0.8, up: -12 });
      if (level === 1) {
        // (the box rings on, so it has the notes of the tune that no neighbour follows)
        const stays = (k: number): boolean => steps[k].notes.length > 0 && !steps.slice(k + 1, k + 4).some((x) => x.notes.some((n) => Math.abs(n - steps[k].notes[0]) === 1)), first = [0, 2].find(stays), then = i % 2 && stays(4) ? 4 : -1;
        s.line("box", at, 0.5, steps.map((x, k) => (k === first || k === then ? x : { ...x, notes: [], held: k > 0 })), { vel: 0.4 });
      }
      const hand = (this._hand = voicing(c, this._hand && this._hand[1] > 62 ? this._hand : null, 60, 75));
      for (const beat of end ? [2] : [1, 2]) hand.forEach((m, k) => s.note("squeeze", at + beat, m, (beat === 2 && !end ? 0.31 : 0.44) * loud, 0.42, k * 0.004));
      this._bass(s, c, at, 0.72 * loud, i);
      if (level >= 3) s.note("bassoon", at, this._foot, 0.6 * loud, 0.55);
      if (level >= 2) s.note("drum", at, 60, 0.58 * loud);
      if (end && level >= 2) s.note("drum", at + 2, 60, 0.7 * loud);
      if (level >= 2) s.line("snare", at, 0.5, i === 3 && second ? SNARE.roll : (level === 4 ? SNARE.full : SNARE.light)[i], { vel: (level === 2 ? 0.4 : 0.47) * loud });
      if (level === 4 && !end) {
        // (a bell rings on into the next bar: it has a note of the chord that lies next door to none of the tune's nor to the last bell, or it waits)
        const tune = steps.flatMap((x) => x.notes), lean = (tune[0] ?? 74) + 9, bells = c.tones.map((t) => nearest(t, lean, 84, 96)).filter((m) => Math.abs(m - this._bell) !== 1 && !tune.some((n) => Math.abs(m - n) % 12 === 1 || Math.abs(m - n) % 12 === 11));
        if (bells.length) {
          this._bell = bells.reduce((a, m) => (Math.abs(m - lean) < Math.abs(a - lean) ? m : a));
          s.note("glocken", at, this._bell, 0.45); s.note("glocken", at + 1.5, this._bell, 0.36);
        }
      }
      if (!end) this._clock(s, at, i, 0.44, true);
    });
  }

  /** Four bars where it seems to run down: the box has the tune's bones, over the bass and the clock */
  private _breath(s: Score, on: Bar[]): void {
    on.forEach(({ chord: c, steps }, i) => {
      const at = i * 3;
      s.line("box", at, 0.5, steps.map((x, k) => (k % 2 === 0 && (k < 4 || i % 2) ? x : { ...x, notes: [], held: true })), { vel: 0.44 });
      this._bass(s, c, at, 0.56, i);
      const hand = (this._hand = voicing(c, this._hand, 60, 75));
      for (const beat of [1, 2]) hand.forEach((m) => s.note("squeeze", at + beat, m, 0.27, 0.42));
      this._clock(s, at, i, 0.46, true);
      if (i === 3) s.line("snare", at, 0.5, SNARE.roll, { vel: 0.42 });
    });
  }

  private _bass(s: Score, c: Chord, at: number, vel: number, i: number): void {
    // (where a chord stands for two bars the second has its fifth)
    const same = i % 2 === 1 && c.bass === c.tones[0] && this._foot % 12 === c.bass;
    this._foot = nearest(same ? c.tones[2] : c.bass, Math.min(48, Math.max(42, this._foot)), 38, 52);
    s.note("bass", at, this._foot, vel, 1);
  }

  /** Tick and tock change about from bar to bar, since there are three to it */
  private _clock(s: Score, at: number, i: number, vel: number, quick: boolean): void {
    for (let k = 0; k < (quick ? 6 : 3); k++) s.note("clock", at + (quick ? k / 2 : k), (i * 3 + k) % 2 ? 66 : 72, vel * (k ? 0.68 : 1));
  }
}
