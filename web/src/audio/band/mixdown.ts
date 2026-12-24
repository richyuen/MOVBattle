// A phrase of notes mixed down to finished stereo samples, room and all, so that the page has one sound to start every few seconds instead of
// thirty notes a second. Runs in the music's worker (musicWorker.ts).

import { seededRandom } from "../../physics/random";
import { biquad, room, run, type Rand } from "./instruments";

export interface Player {
  make: (sr: number, midi: number, vel: number, rand: Rand, seconds: number) => Float32Array;
  /** Loudness against the others, dB; every note is first brought to one loudness */
  level: number;
  /** Where he sits, -1 left to 1 right, and how far his low notes lie to one side and his high ones to the other */
  pan: number;
  spread?: number;
  /** The room's share, dB under the note itself */
  wet: number;
  /** Held notes are carved at the length they are played */
  held?: boolean;
  /** What stops a note of his that still rings: any he plays after it (one string), or only one next door to it (a thumb, a comb's teeth) */
  stops?: "any" | "near";
  /** Two of each stroke, for drums, where the same one twice running is heard to be the same */
  two?: boolean;
}

/** `t` in seconds from the phrase's first beat (before it for a pick-up), `vel` 0 to 1, `len` how long a held note is held */
export interface Note { t: number; who: string; midi: number; vel: number; len: number }

/** What a note's loudest 80 ms come to before its player's level */
const LEVEL = 0.1;
/** How long a note takes to die once it is stopped, s */
const STOPPED = 0.06;
/** How many samples of carved notes are kept for the next time they are played (4 bytes each) */
const KEPT = 6e6;

/** K-weighting (ITU BS.1770): about how loud a sound seems, its two filters worked out for any rate */
export function kWeighted(x: Float32Array, sr: number): Float32Array {
  const y = Float32Array.from(x);
  const K = Math.tan((Math.PI * 1681.974450955533) / sr), Q = 0.7071752369554196, high = Math.pow(10, 3.999843853973347 / 20), band = Math.pow(high, 0.4996667741545416), a0 = 1 + K / Q + K * K;
  run(y, { b0: (high + (band * K) / Q + K * K) / a0, b1: (2 * (K * K - high)) / a0, b2: (high - (band * K) / Q + K * K) / a0, a1: (2 * (K * K - 1)) / a0, a2: (1 - K / Q + K * K) / a0 });
  const k = Math.tan((Math.PI * 38.13547087602444) / sr), q = 0.5003270373238773, d = 1 + k / q + k * k;
  run(y, { b0: 1, b1: -2, b2: 1, a1: (2 * (k * k - 1)) / d, a2: (1 - k / q + k * k) / d });
  return y;
}

/** The loudest 80 ms of a note, as heard */
function strength(x: Float32Array, sr: number): number {
  const y = kWeighted(x, sr), n = Math.round(0.08 * sr);
  let sum = 0, most = 0;
  for (let i = 0; i < y.length; i++) {
    sum += y[i] * y[i];
    if (i >= n) sum -= y[i - n] * y[i - n];
    most = Math.max(most, sum / n);
  }
  return Math.sqrt(most);
}

/** A note without the end of it that no one hears (54 dB under its loudest) */
function trimmed(x: Float32Array, sr: number): Float32Array {
  let most = 0, end = x.length - 1;
  for (const v of x) most = Math.max(most, Math.abs(v));
  while (end > 0 && Math.abs(x[end]) < most * 0.002) end--;
  const y = x.slice(0, end + 1), fade = Math.min(end, Math.round(0.015 * sr));
  for (let i = 0; i < fade; i++) y[end - i] *= i / fade;
  return y;
}

/** A Fourier transform of `n` (a power of two) numbers with a real and an imaginary part, in place */
class Fourier {
  private readonly _cos: Float64Array;
  private readonly _sin: Float64Array;
  private readonly _turned: Uint32Array;
  constructor(readonly n: number) {
    this._cos = new Float64Array(n / 2);
    this._sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { this._cos[i] = Math.cos((2 * Math.PI * i) / n); this._sin[i] = -Math.sin((2 * Math.PI * i) / n); }
    this._turned = new Uint32Array(n);
    for (let i = 1, bits = Math.log2(n); i < n; i++) this._turned[i] = (this._turned[i >> 1] >> 1) | ((i & 1) << (bits - 1));
  }

  run(re: Float64Array, im: Float64Array): void {
    const { n, _cos: c, _sin: s, _turned: turned } = this;
    for (let i = 0; i < n; i++) {
      const j = turned[i];
      if (j <= i) continue;
      const a = re[i], b = im[i];
      re[i] = re[j]; im[i] = im[j]; re[j] = a; im[j] = b;
    }
    for (let half = 1; half < n; half *= 2) {
      const step = n / (2 * half);
      for (let from = 0; from < n; from += 2 * half) {
        for (let i = from, k = 0; i < from + half; i++, k += step) {
          const j = i + half, x = re[j] * c[k] - im[j] * s[k], y = re[j] * s[k] + im[j] * c[k];
          re[j] = re[i] - x; im[j] = im[i] - y;
          re[i] += x; im[i] += y;
        }
      }
    }
  }
}

/** The room the band plays in: what each side hears of it, block by block */
class Room {
  private readonly _fourier: Fourier;
  private readonly _left: [Float64Array, Float64Array];
  private readonly _right: [Float64Array, Float64Array];
  private readonly _block: number;
  readonly tail: number;

  constructor(sr: number, seconds: number) {
    const [l, r] = room(sr, seededRandom(0x9004), seconds);
    this.tail = l.length;
    const n = 2 ** Math.ceil(Math.log2(l.length * 2)), f = (this._fourier = new Fourier(n));
    this._block = n - l.length;
    const side = (x: Float32Array): [Float64Array, Float64Array] => {
      const re = new Float64Array(n), im = new Float64Array(n);
      re.set(x);
      f.run(re, im);
      return [re, im];
    };
    this._left = side(l);
    this._right = side(r);
  }

  /** Adds to `out` what the room makes of `sent` (both sides go through one transform, one as its real part and one as its imaginary) */
  add(sent: readonly [Float32Array, Float32Array], out: readonly [Float32Array, Float32Array]): void {
    const { n } = this._fourier, re = new Float64Array(n), im = new Float64Array(n), [lr, li] = this._left, [rr, ri] = this._right;
    for (let from = 0; from < sent[0].length; from += this._block) {
      const size = Math.min(this._block, sent[0].length - from);
      re.fill(0); im.fill(0);
      let any = false;
      for (let i = 0; i < size; i++) { re[i] = sent[0][from + i]; im[i] = sent[1][from + i]; any ||= re[i] !== 0 || im[i] !== 0; }
      if (!any) continue;
      this._fourier.run(re, im);
      for (let k = 0; k <= n / 2; k++) {
        const m = (n - k) % n;
        // the two sides apart again, each times its own side of the room, and together
        const ar = (re[k] + re[m]) / 2, ai = (im[k] - im[m]) / 2, br = (im[k] + im[m]) / 2, bi = (re[m] - re[k]) / 2;
        const xr = ar * lr[k] - ai * li[k], xi = ar * li[k] + ai * lr[k], yr = br * rr[k] - bi * ri[k], yi = br * ri[k] + bi * rr[k];
        re[k] = xr - yi; im[k] = xi + yr;
        re[m] = xr + yi; im[m] = yr - xi;
      }
      // (back again: the same transform with the two parts changed about)
      this._fourier.run(im, re);
      const most = Math.min(n, out[0].length - from);
      for (let i = 0; i < most; i++) { out[0][from + i] += re[i] / n; out[1][from + i] += im[i] / n; }
    }
  }
}

export class Mixdown {
  private readonly _room: Room;
  private readonly _rand = seededRandom(0x3a7);
  private readonly _notes = new Map<string, Float32Array>();
  private _kept = 0;
  /** How many notes were carved, for the checks */
  carved = 0;

  constructor(private readonly _sr: number, readonly players: Readonly<Record<string, Player>>, roomSeconds: number) {
    this._room = new Room(_sr, roomSeconds);
  }

  /** The notes as heard, from `lead` seconds before the phrase's first beat until the last of them has died away. The phrase after it begins `until` seconds
   *  from that beat, and stops what one string still holds */
  render(notes: readonly Note[], lead: number, until = Infinity): [Float32Array, Float32Array] {
    const sr = this._sr, fall = Math.round(STOPPED * sr), parts = notes.map((n) => {
      const from = Math.max(0, Math.round((lead + n.t) * sr)), x = this._note(n), { stops } = this.players[n.who];
      let stop = stops === "any" ? until : Infinity;
      if (stops) for (const m of notes) if (m.who === n.who && m.t > n.t + 0.04 && m.t < stop && (stops === "any" || Math.abs(m.midi - n.midi) <= 1)) stop = m.t;
      return { n, from, x, plays: Math.min(x.length, stop === Infinity ? x.length : Math.max(0, Math.round((stop - n.t) * sr)) + fall) };
    });
    const size = parts.reduce((most, p) => Math.max(most, p.from + p.plays), 1) + this._room.tail;
    const out: [Float32Array, Float32Array] = [new Float32Array(size), new Float32Array(size)], sent: [Float32Array, Float32Array] = [new Float32Array(size - this._room.tail), new Float32Array(size - this._room.tail)];
    for (const { n, from, x, plays } of parts) {
      const p = this.players[n.who], seat = Math.max(-0.8, Math.min(0.8, p.pan + (p.spread ?? 0) * ((n.midi - 66) / 24))), turn = ((seat + 1) * Math.PI) / 4;
      const g = Math.pow(n.vel, 1.5) * Math.pow(10, p.level / 20), l = g * Math.cos(turn), r = g * Math.sin(turn), wet = Math.pow(10, p.wet / 20), wl = l * wet, wr = r * wet;
      const [ol, or] = out, [sl, sr_] = sent, whole = plays < x.length ? plays - fall : plays;
      for (let i = 0, j = from; i < plays; i++, j++) {
        const v = i < whole ? x[i] : (x[i] * (plays - i)) / fall;
        ol[j] += v * l; or[j] += v * r;
        sl[j] += v * wl; sr_[j] += v * wr;
      }
    }
    this._room.add(sent, out);
    // the lowest octave is only felt as weight on the speakers, and what is above 7 kHz tires the ear
    let end = 0;
    for (const side of out) {
      run(side, biquad("high", sr, 42, 1.084));
      run(side, biquad("shelf", sr, 7000, 1, -1.5));
      for (let i = side.length - 1; i > end; i--) if (Math.abs(side[i]) > 2e-5) end = i;
    }
    const fade = Math.min(end, Math.round(0.02 * sr));
    return out.map((side) => {
      const x = side.slice(0, end + 1);
      for (let i = 0; i < fade; i++) x[end - i] *= i / fade;
      return x;
    }) as [Float32Array, Float32Array];
  }

  /** One note, carved the first time it is asked for: struck softly, middling or hard, and held for a length that goes by steps of 8% */
  private _note({ who, midi, vel, len }: Note): Float32Array {
    const p = this.players[who];
    if (!p) throw new Error(`no player ${who}`);
    const hard = vel < 0.42 ? 0.32 : vel < 0.64 ? 0.54 : 0.8, long = p.held ? Math.pow(1.08, Math.round(Math.log(Math.max(0.05, len)) / Math.log(1.08))) : 0, take = p.two ? Math.floor(this._rand() * 2) : 0;
    const key = `${who}|${midi}|${hard}|${long.toFixed(3)}|${take}`, known = this._notes.get(key);
    if (known) {
      this._notes.delete(key); // (and to the end of the list again: whoever has not been played longest is let go first)
      this._notes.set(key, known);
      return known;
    }
    const x = trimmed(p.make(this._sr, midi, hard, seededRandom(midi * 131 + take * 977 + Math.round(hard * 10) * 31 + who.length * 7), long), this._sr), g = LEVEL / Math.max(1e-6, strength(x, this._sr));
    for (let i = 0; i < x.length; i++) x[i] *= g;
    this.carved++;
    this._notes.set(key, x);
    this._kept += x.length;
    for (const [old, y] of this._notes) {
      if (this._kept <= KEPT || old === key) break;
      this._notes.delete(old);
      this._kept -= y.length;
    }
    return x;
  }
}
