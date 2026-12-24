// How the music is written down (workbench.ts, clockwork.ts): tunes as rows of note names, chords by their names, and what an accompaniment needs to know of a chord.

import type { Rand } from "./instruments";
import type { Note } from "./mixdown";

/** A stretch of music to be mixed: its notes, how long before its first beat they may begin, how long it is, and how long nothing is played after it */
export interface Phrase { notes: Note[]; lead: number; seconds: number; rest: number; says: string }

const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const sharp = (mark: string | undefined): number => (mark === "#" ? 1 : mark === "b" ? -1 : 0);

export function midiOf(name: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!m) throw new Error(`no note ${name}`);
  return NAMES[m[1]] + sharp(m[2]) + (Number(m[3]) + 1) * 12;
}

/** One step of a tune: the notes that begin there (none: it is silent, or the last ones are held on), and how much weight they have */
export interface Step { notes: number[]; held: boolean; lean: number }

/** A bar of a tune or of a part: a note a step, `-` holds it on, `.` is silence; notes joined by + sound together; `!` leans on a note and `,` takes it back.
 *  `x` is a drum's stroke, `x67` one at a height of its own */
export function bar(text: string): Step[] {
  return text.trim().split(/\s+/).map((s) => {
    if (s === "-" || s === ".") return { notes: [], held: s === "-", lean: 1 };
    return { notes: s.replace(/[!,]$/, "").split("+").map((n) => (n[0] === "x" ? Number(n.slice(1) || 60) : midiOf(n))), held: false, lean: s.endsWith("!") ? 1.22 : s.endsWith(",") ? 0.68 : 1 };
  });
}
/** Bars with | between them */
export const bars = (text: string): Step[][] => text.split("|").map(bar);

/** A chord: which of the twelve notes are in it, its root first, and the one the bass has (as heights above C) */
export interface Chord { name: string; tones: number[]; bass: number }

const KINDS: Record<string, number[]> = {
  "": [0, 4, 7], 6: [0, 4, 7, 9], M7: [0, 4, 7, 11], 7: [0, 4, 7, 10], sus: [0, 5, 7, 10],
  m: [0, 3, 7], m6: [0, 3, 7, 9], m7: [0, 3, 7, 10], h7: [0, 3, 6, 10], o7: [0, 3, 6, 9],
};
export function chord(name: string): Chord {
  const m = /^([A-G])(#|b)?([^/]*)(?:\/([A-G])(#|b)?)?$/.exec(name), kind = m && KINDS[m[3]];
  if (!m || !kind) throw new Error(`no chord ${name}`);
  const root = (NAMES[m[1]] + sharp(m[2]) + 12) % 12;
  return { name, tones: kind.map((k) => (root + k) % 12), bass: m[4] ? (NAMES[m[4]] + sharp(m[5]) + 12) % 12 : root };
}
/** Bars of chords, one or more to the bar */
export const chords = (text: string): Chord[][] => text.split("|").map((b) => b.trim().split(/\s+/).map(chord));

/** The note of this name (0 to 11) nearest to `by`, between the two bounds */
export function nearest(tone: number, by: number, low: number, high: number): number {
  let best = -1;
  for (let m = low; m <= high; m++) if ((m - tone) % 12 === 0 && (best < 0 || Math.abs(m - by) < Math.abs(best - by))) best = m;
  return best < 0 ? low + ((tone - low) % 12 + 12) % 12 : best;
}

/** Three notes of a chord as a player would lay them under his hand: close to where the last three lay, no two of them rubbing, and what makes the chord
 *  this chord among them (the bass has its root, so that is the one left out) */
export function voicing(c: Chord, last: readonly number[] | null, low: number, high: number): number[] {
  const middle = (low + high) / 2, near: number[] = [];
  for (let m = low; m <= high; m++) if (c.tones.includes(m % 12)) near.push(m);
  let best: number[] = near.slice(0, 3), least = Infinity;
  for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) for (let k = j + 1; k < near.length; k++) {
    const v = [near[i], near[j], near[k]];
    if (v[2] - v[0] > 12 || v[1] - v[0] < 2 || v[2] - v[1] < 2 || new Set(v.map((m) => m % 12)).size < 3) continue;
    const without = c.tones.filter((t) => !v.some((m) => m % 12 === t)), missed = without.reduce((s, t) => s + (t === c.tones[1] ? 9 : t === c.tones[3] ? 6 : t === c.tones[0] ? 0 : 2), 0);
    const moved = last ? v.reduce((s, m, n) => s + Math.abs(m - last[n]), 0) : 0, cost = missed + moved * 0.8 + Math.abs((v[0] + v[2]) / 2 - middle) * 0.6;
    if (cost < least) { least = cost; best = v; }
  }
  return best;
}

export interface Way { vel?: number; swing?: number; hold?: number; strum?: number; up?: number }

/** One phrase as it is written out: every part puts its notes here, a little loose in time and weight as hands are */
export class Score {
  readonly notes: Note[] = [];
  constructor(private readonly _beat: number, private readonly _rand: Rand, private readonly _loose = 0.006) {}

  /** `t` is the note's beat, `len` how many beats it is held */
  note(who: string, beat: number, midi: number, vel: number, len = 1, late = 0): void {
    this.notes.push({ who, midi, vel: Math.min(1, vel * (0.94 + 0.12 * this._rand())), len: len * this._beat, t: beat * this._beat + (this._rand() + this._rand() - 1) * this._loose + late });
  }

  /** A row of steps from `beat` on, each `step` beats long (the second of two half beats falls late, by the swing) */
  line(who: string, beat: number, step: number, steps: readonly Step[], { vel = 0.7, swing = 0.5, hold = 0.92, strum = 0.008, up = 0 }: Way = {}): void {
    const place = (i: number): number => beat + i * step + (Math.abs(step - 0.5) < 1e-6 && i % 2 === 1 ? swing - 0.5 : 0);
    steps.forEach((s, i) => {
      if (!s.notes.length) return;
      let end = i + 1;
      while (steps[end]?.held) end++;
      const late = (this._rand() + this._rand() - 1) * this._loose;
      s.notes.forEach((m, k) => {
        this.notes.push({ who, midi: m + up, vel: Math.min(1, vel * s.lean * (0.94 + 0.12 * this._rand())), len: (place(end) - place(i)) * this._beat * hold, t: place(i) * this._beat + late + k * strum * (0.8 + 0.4 * this._rand()) });
      });
    });
  }

  /** The same from the text of its bars */
  write(who: string, beat: number, step: number, text: string, way?: Way): void { this.line(who, beat, step, bars(text).flat(), way); }
}

/** Draws from a list in a shuffled order until it is through, then shuffles again; at least `apart` others lie between a thing and itself. What it draws
 *  first can be said (by the count of visits, so that no two of them open alike) */
export class Bag<T> {
  private _left: T[] = [];
  private readonly _lately: T[] = [];
  constructor(private readonly _all: readonly T[], private readonly _rand: Rand, private readonly _apart: number, private _first?: T) {}

  draw(): T {
    if (!this._left.length) this._left = [...this._all];
    const free = this._left.filter((x) => !this._lately.includes(x)), it = this._first ?? free[Math.floor(this._rand() * free.length)] ?? this._left[0];
    this._first = undefined;
    this._left.splice(this._left.indexOf(it), 1);
    this._lately.push(it);
    if (this._lately.length > this._apart) this._lately.shift();
    return it;
  }
}

/** One of these, by weight */
export function pick<T>(rand: Rand, ...of: [T, number][]): T {
  let at = rand() * of.reduce((s, [, w]) => s + w, 0);
  for (const [x, w] of of) if ((at -= w) < 0) return x;
  return of[of.length - 1][0];
}
