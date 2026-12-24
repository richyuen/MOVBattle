// The band's instruments, carved in code note by note: each function returns one struck, plucked or blown note as samples at `sr`.
// Struck wood and metal are sums of damped modes set going by a short push (a soft mallet's is long and leaves the high modes out, as a real one's does);
// strings are delay loops on a wooden body; reeds are harmonics, each with an envelope of its own. All of it is plain arithmetic and runs in the music's
// worker (musicWorker.ts), so that no frame of the game waits for it.

import { seededRandom } from "../../physics/random";

export type Rand = () => number;

export const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** The push of a mallet or a finger: a raised cosine `len` seconds long, its area 1 */
function push(sr: number, len: number): Float32Array {
  const n = Math.max(2, Math.round(len * sr)), p = new Float32Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) sum += p[i] = 1 - Math.cos((2 * Math.PI * (i + 0.5)) / n);
  for (let i = 0; i < n; i++) p[i] /= sum;
  return p;
}

/** Adds one mode to `out`: rings at f, dies away by 60 dB in t60 s, set going by `p` */
function mode(out: Float32Array, sr: number, f: number, amp: number, t60: number, p: Float32Array, at = 0): void {
  if (f > sr * 0.45 || amp === 0) return;
  const w = (2 * Math.PI * f) / sr, r = Math.pow(10, -3 / (t60 * sr)), b1 = 2 * r * Math.cos(w), b2 = -r * r, g = amp * Math.sin(w);
  let y1 = 0, y2 = 0;
  const end = Math.min(out.length, at + Math.ceil(t60 * sr * 1.4));
  for (let i = at; i < end; i++) {
    const x = i - at < p.length ? p[i - at] * g : 0, y = x + b1 * y1 + b2 * y2;
    y2 = y1; y1 = y;
    out[i] += y;
  }
}

/** Two-pole filters (RBJ) */
export type Biquad = { b0: number; b1: number; b2: number; a1: number; a2: number };
export function biquad(kind: "low" | "high" | "band" | "peak" | "shelf", sr: number, f: number, q: number, db = 0): Biquad {
  const w = (2 * Math.PI * Math.min(f, sr * 0.46)) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, db / 40);
  let b0: number, b1: number, b2: number, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (kind === "low") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
  else if (kind === "high") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
  else if (kind === "band") { b0 = al; b1 = 0; b2 = -al; }
  else if (kind === "peak") { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  else {
    // (a high shelf, its slope as steep as it goes without a bump)
    const s = Math.sin(w) * Math.SQRT2 * Math.sqrt(A);
    b0 = A * (A + 1 + (A - 1) * c + s); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - s);
    a0 = A + 1 - (A - 1) * c + s; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - s;
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}
export function run(x: Float32Array, f: Biquad): Float32Array {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = f.b0 * v + f.b1 * x1 + f.b2 * x2 - f.a1 * y1 - f.a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y;
    x[i] = y;
  }
  return x;
}

function noise(n: number, rand: Rand): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = rand() * 2 - 1;
  return out;
}

/** Adds filtered noise that swells over `rise` and dies by 60 dB in t60 */
function hiss(out: Float32Array, sr: number, rand: Rand, amp: number, rise: number, t60: number, filters: Biquad[], at = 0): void {
  const n = Math.min(out.length - at, Math.ceil((rise + t60) * sr));
  if (n <= 0) return;
  const x = noise(n, rand);
  for (const f of filters) run(x, f);
  const k = -6.9078 / (t60 * sr), up = Math.max(1, rise * sr);
  for (let i = 0; i < n; i++) out[at + i] += x[i] * amp * (i < up ? 0.5 - 0.5 * Math.cos((Math.PI * i) / up) : Math.exp(k * (i - up)));
}

/** The last stretch of a note fades to nothing, so cutting it there is not heard */
function settle(out: Float32Array, sr: number, over = 0.03): Float32Array {
  const n = Math.min(out.length, Math.round(over * sr));
  for (let i = 0; i < n; i++) out[out.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / n);
  return out;
}

// ─── Struck wood and metal ───

export function marimba(sr: number, midi: number, vel: number, rand: Rand): Float32Array {
  const f = hz(midi), T = clamp(1.7 * Math.pow(262 / f, 0.72), 0.32, 2.8), out = new Float32Array(Math.ceil(sr * T * 1.05));
  const p = push(sr, mix(0.0021, 0.001, vel) * Math.pow(262 / f, 0.62));
  // the bar over its tube: the note comes up a little after the knock, and the two are a hair apart
  mode(out, sr, f, 0.82, T, p);
  mode(out, sr, f * 1.0016, 0.22, T * 0.8, p);
  mode(out, sr, f * 3.95, 0.5, T * 0.24, p);
  mode(out, sr, f * 9.6, 0.4, T * 0.1, p);
  mode(out, sr, f * 2, 0.018, T * 0.5, p);
  const knock = push(sr, 0.0016);
  mode(out, sr, 196 + rand() * 12, 0.1, 0.06, knock);
  mode(out, sr, 415 + rand() * 25, 0.07, 0.04, knock);
  hiss(out, sr, rand, 0.07 + 0.12 * vel, 0.0009, 0.018, [biquad("low", sr, 2200 + 2600 * vel, 0.7)]);
  mode(out, sr, 1290 + rand() * 60, 0.09, 0.02, knock);
  return settle(out, sr);
}

export function xylophone(sr: number, midi: number, vel: number, rand: Rand): Float32Array {
  const f = hz(midi), T = clamp(0.52 * Math.pow(523 / f, 0.6), 0.16, 0.9), out = new Float32Array(Math.ceil(sr * T * 1.1));
  const p = push(sr, mix(0.0008, 0.00042, vel) * Math.pow(523 / f, 0.5));
  mode(out, sr, f, 0.9, T, p);
  mode(out, sr, f * 3.0, 0.36, T * 0.38, p);
  mode(out, sr, f * 6.1, 0.2, T * 0.16, p);
  mode(out, sr, f * 10.4, 0.08, T * 0.08, p);
  mode(out, sr, 520, 0.12, 0.03, p);
  hiss(out, sr, rand, 0.1 * vel, 0.0005, 0.012, [biquad("band", sr, 3200, 0.8)]);
  return settle(out, sr, 0.02);
}

export function kalimba(sr: number, midi: number, vel: number, rand: Rand): Float32Array {
  const f = hz(midi), T = clamp(1.75 * Math.pow(392 / f, 0.55), 0.6, 2.8), out = new Float32Array(Math.ceil(sr * T * 1.05));
  const p = push(sr, mix(0.0016, 0.0008, vel));
  mode(out, sr, f, 0.95, T, p);
  mode(out, sr, f * 2, 0.05, T * 0.4, p);
  mode(out, sr, f * 3.01, 0.03, T * 0.25, p);
  mode(out, sr, f * 5.42, 0.2, 0.16, p);
  mode(out, sr, f * 14.6, 0.05, 0.05, p);
  // the box it is nailed to
  const thumb = push(sr, 0.002);
  mode(out, sr, 232 + rand() * 10, 0.2, 0.075, thumb);
  mode(out, sr, 398 + rand() * 16, 0.1, 0.05, thumb);
  hiss(out, sr, rand, 0.04 * vel, 0.0008, 0.014, [biquad("band", sr, 2100, 0.9)]);
  return settle(out, sr);
}

export function musicBox(sr: number, midi: number, vel: number, rand: Rand): Float32Array {
  const f = hz(midi) * (1 + (rand() - 0.5) * 0.0028), T = clamp(2.4 * Math.pow(1047 / f, 0.55), 1.1, 3.6), lead = Math.round(0.016 * sr);
  const out = new Float32Array(lead + Math.ceil(sr * T));
  const p = push(sr, mix(0.00026, 0.00015, vel));
  // the pin meets the tooth, then lets it go
  hiss(out, sr, rand, 0.03, 0.004, 0.014, [biquad("band", sr, 4200, 1.2)]);
  mode(out, sr, f, 0.9, T, p, lead);
  mode(out, sr, f * 2.0, 0.06, T * 0.45, p, lead);
  mode(out, sr, f * 3.0, 0.02, T * 0.3, p, lead);
  mode(out, sr, f * 6.27, 0.34 * Math.min(1, Math.pow(880 / f, 0.5)), 0.34, p, lead);
  mode(out, sr, f * 17.5, 0.09, 0.07, p, lead);
  const box = push(sr, 0.0011);
  mode(out, sr, 610 + rand() * 20, 0.09, 0.05, box, lead);
  mode(out, sr, 1320 + rand() * 40, 0.05, 0.035, box, lead);
  return settle(out, sr, 0.06);
}

export function glocken(sr: number, midi: number, vel: number, _rand: Rand): Float32Array {
  const f = hz(midi), T = clamp(1.5 * Math.pow(1047 / f, 0.5), 0.7, 2.2), out = new Float32Array(Math.ceil(sr * T));
  const p = push(sr, mix(0.0009, 0.00045, vel));
  mode(out, sr, f, 0.9, T, p);
  mode(out, sr, f * 2.756, 0.3, T * 0.45, p);
  mode(out, sr, f * 5.404, 0.12, T * 0.2, p);
  mode(out, sr, f * 8.93, 0.05, T * 0.1, p);
  return settle(out, sr, 0.05);
}

export function block(sr: number, f: number, vel: number, rand: Rand, deep = 0): Float32Array {
  const T = mix(0.055, 0.1, deep), out = new Float32Array(Math.ceil(sr * T * 1.8)), p = push(sr, mix(0.0009, 0.0005, vel) * (1 + deep));
  mode(out, sr, f, 0.9, T, p);
  mode(out, sr, f * 1.51, 0.3, T * 0.7, p);
  mode(out, sr, f * 2.38, 0.24, T * 0.5, p);
  mode(out, sr, f * 3.65, 0.12, T * 0.35, p);
  hiss(out, sr, rand, 0.05 * vel, 0.0004, 0.008, [biquad("band", sr, f * 3.2, 0.8)]);
  return settle(out, sr, 0.01);
}

/** A small hammer on the bench: more thud than note */
export function tap(sr: number, vel: number, rand: Rand): Float32Array {
  const out = new Float32Array(Math.ceil(sr * 0.16)), p = push(sr, 0.0011);
  mode(out, sr, 205 + rand() * 14, 0.7, 0.075, p);
  mode(out, sr, 487 + rand() * 25, 0.4, 0.05, p);
  mode(out, sr, 1130 + rand() * 60, 0.22, 0.03, p);
  mode(out, sr, 2480 + rand() * 90, 0.1, 0.016, p);
  hiss(out, sr, rand, 0.12 * vel, 0.0005, 0.012, [biquad("band", sr, 2600, 0.7)]);
  return settle(out, sr, 0.01);
}

/** Sandpaper on a block, one stroke; `back` is the darker way */
export function sand(sr: number, vel: number, rand: Rand, back = false, len = 0.12): Float32Array {
  const n = Math.ceil(sr * (len + 0.09)), x = noise(n, rand), grain = noise(n, rand), c = back ? 3300 : 4700;
  run(x, biquad("band", sr, c, 0.9));
  run(x, biquad("high", sr, 1500, 0.7));
  run(x, biquad("low", sr, 8200, 0.7));
  run(grain, biquad("low", sr, 90, 0.7));
  let most = 1e-9;
  for (const g of grain) most = Math.max(most, Math.abs(g));
  const up = 0.045 * sr, down = 0.09 * sr, hold = n - up - down;
  for (let i = 0; i < n; i++) {
    const e = i < up ? Math.pow(Math.sin((Math.PI / 2) * (i / up)), 2) : i < up + hold ? 1 : Math.pow(Math.cos((Math.PI / 2) * ((i - up - hold) / down)), 2);
    x[i] *= e * vel * (0.72 + 0.5 * (grain[i] / most));
  }
  return x;
}

/** A skin on a frame: it drops a little as it rings */
export function skin(sr: number, f: number, vel: number, rand: Rand, T = 0.32, snap = 0.5): Float32Array {
  const out = new Float32Array(Math.ceil(sr * T * 1.25));
  const parts: [number, number, number][] = [[1, 0.95, 1], [1.594, 0.34, 0.6], [2.136, 0.2, 0.45], [2.296, 0.14, 0.4], [2.653, 0.1, 0.35], [3.6, 0.05, 0.25]];
  for (const [ratio, amp, share] of parts) {
    const k = -6.9078 / (T * share * sr);
    let ph = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      ph += (2 * Math.PI * f * ratio * (1 + 0.16 * vel * Math.exp(-t / 0.028))) / sr;
      out[i] += Math.sin(ph) * amp * Math.exp(k * i) * (1 - Math.exp(-t / 0.0011));
    }
  }
  hiss(out, sr, rand, snap * vel * 0.5, 0.0008, 0.035, [biquad("band", sr, 1500, 0.6)]);
  return settle(out, sr, 0.02);
}

/** A tin or wooden toy drum with a wire under it */
export function snare(sr: number, vel: number, rand: Rand, brush = 0): Float32Array {
  const out = skin(sr, 212, vel, rand, 0.1, 0.35);
  for (let i = 0; i < out.length; i++) out[i] *= 0.55 * (1 - 0.6 * brush);
  const long = new Float32Array(Math.ceil(sr * 0.22));
  long.set(out.subarray(0, Math.min(out.length, long.length)));
  hiss(long, sr, rand, 0.5 * mix(0.55, 1, vel), 0.0012 + 0.018 * brush, 0.13 + 0.05 * brush, [biquad("high", sr, 1300, 0.7), biquad("peak", sr, 3300, 0.8, 5), biquad("low", sr, 7800, 0.7)]);
  return settle(long, sr, 0.02);
}

/** Winding a spring: a pawl over a wheel's teeth */
export function ratchet(sr: number, clicks: number, over: number, rand: Rand): Float32Array {
  const out = new Float32Array(Math.ceil(sr * (over + 0.15)));
  for (let c = 0; c < clicks; c++) {
    const k = c / clicks, at = Math.round((k * over + (rand() - 0.5) * 0.004) * sr), p = push(sr, 0.0004), a = 0.5 + 0.4 * rand();
    mode(out, sr, 1850 + rand() * 120, 0.4 * a, 0.022, p, Math.max(0, at));
    mode(out, sr, 3100 + rand() * 260, 0.35 * a, 0.014, p, Math.max(0, at));
    mode(out, sr, 760, 0.3 * a, 0.03, p, Math.max(0, at));
  }
  return settle(out, sr);
}

// ─── Strings ───

/** A string's wooden box: its lowest modes by name, then how thick the rest lie up to `top`; `dry` is how much is heard of the string itself */
interface Body { low: [f: number, amp: number][]; from: number; top: number; modes: number; dry: number; dull: number; seed: number }
const BODY: Record<"violin" | "bass", Body> = {
  violin: { low: [[278, 1], [464, 0.9], [552, 0.9]], from: 640, top: 4600, modes: 26, dry: 0.42, dull: 5200, seed: 11 },
  bass: { low: [[62, 0.5], [104, 1], [166, 0.8], [228, 0.7]], from: 300, top: 2200, modes: 16, dry: 0.62, dull: 2600, seed: 12 },
};

/** One string: a delay loop with a loss in it, plucked at `where` of its length */
function string(sr: number, f: number, seconds: number, t60: number, damp: number, where: number, soft: number, grit: number, rand: Rand): Float32Array {
  const out = new Float32Array(Math.ceil(sr * seconds));
  // the loss: a one-pole lowpass (its delay a/(1-a) at the bottom), and an allpass for what is left of a sample
  const period = sr / f, a = damp, w = (2 * Math.PI * f) / sr, lag = Math.atan2(a * Math.sin(w), 1 - a * Math.cos(w)) / w;
  let whole = Math.floor(period - lag - 0.3);
  let frac = period - lag - whole;
  if (frac > 1.3) { whole++; frac--; }
  const ap = (1 - frac) / (1 + frac), g = Math.pow(10, -3 / (f * t60));
  // plucked: what the bridge feels of a string let go from a corner, softened by the finger's width
  const line = new Float32Array(whole), n1 = Math.max(1, Math.round(whole * where));
  let mean = 0;
  for (let i = 0; i < whole; i++) mean += line[i] = (i < n1 ? 1 : -n1 / (whole - n1)) * (1 - grit) + (rand() * 2 - 1) * grit;
  mean /= whole;
  for (let i = 0; i < whole; i++) line[i] -= mean;
  let s = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < whole; i++) { s += (line[i] - s) * (1 - soft); if (pass) line[i] = s; }
  let at = 0, lp = 0, x1 = 0, y1 = 0;
  for (let i = 0; i < out.length; i++) {
    const v = line[at];
    out[i] = v;
    lp = v * (1 - a) + lp * a;
    const y = ap * lp + x1 - ap * y1;
    x1 = lp; y1 = y;
    line[at] = y * g;
    if (++at === whole) at = 0;
  }
  return out;
}

function boxed(x: Float32Array, sr: number, body: Body): Float32Array {
  const rand = seededRandom(body.seed), dry = Float32Array.from(x), modes: [number, number, number][] = body.low.map(([f, a]) => [f, a, 0.09]);
  for (let i = 0; i < body.modes; i++) {
    const k = (i + 0.2 + 0.6 * rand()) / body.modes, f = body.from * Math.pow(body.top / body.from, k);
    modes.push([f, (0.32 + 0.4 * rand()) * (rand() < 0.5 ? -1 : 1), 0.045 * Math.pow(600 / f, 0.45)]);
  }
  for (let i = 0; i < x.length; i++) x[i] *= body.dry;
  for (const [f, a, t60] of modes) {
    const w = (2 * Math.PI * f) / sr, r = Math.pow(10, -3 / (t60 * sr)), b1 = 2 * r * Math.cos(w), b2 = -r * r, g = a * (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * w) + r * r) * 1.6;
    let y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const y = g * dry[i] + b1 * y1 + b2 * y2; y2 = y1; y1 = y; x[i] += y; }
  }
  run(x, biquad("low", sr, body.dull, 0.7));
  run(x, biquad("high", sr, 45, 0.7));
  // (a string let go is quick, not instant)
  const up = Math.round(0.0008 * sr);
  for (let i = 0; i < up; i++) x[i] *= i / up;
  return x;
}

/** Several players plucking together, each a hair off the others */
export function pizz(sr: number, midi: number, vel: number, rand: Rand): Float32Array {
  const f = hz(midi), T = clamp(0.62 * Math.pow(330 / f, 0.45), 0.24, 0.95), out = new Float32Array(Math.ceil(sr * (T * 1.15 + 0.03)));
  for (let v = 0; v < 3; v++) {
    const cents = (v - 1) * 5 + (rand() - 0.5) * 4, late = v ? Math.round(Math.max(1, Math.round((0.002 + rand() * 0.007) * f)) * (sr / f)) : 0;
    const s = string(sr, f * Math.pow(2, cents / 1200), T * 1.1, T, mix(0.42, 0.3, vel), 0.16 + rand() * 0.05, mix(0.7, 0.5, vel), 0.14, rand);
    for (let i = 0; i < s.length && i + late < out.length; i++) out[i + late] += s[i] * 0.4;
  }
  return settle(boxed(out, sr, BODY.violin), sr);
}

export function bass(sr: number, midi: number, vel: number, rand: Rand): Float32Array {
  const f = hz(midi), T = clamp(1.25 * Math.pow(98 / f, 0.4), 0.6, 1.8);
  const out = string(sr, f, T * 1.1, T, mix(0.72, 0.6, vel), 0.2, mix(0.82, 0.72, vel), 0.06, rand);
  // the finger leaving the string, and the belly's own weight under it
  hiss(out, sr, rand, 0.05 * vel, 0.002, 0.03, [biquad("band", sr, 700, 0.8)]);
  mode(out, sr, f, 0.6, T * 0.6, push(sr, 0.004));
  return settle(boxed(out, sr, BODY.bass), sr, 0.06);
}

// ─── Pipes and reeds ───

interface Voice { harm: (n: number, f: number, vel: number) => number; most: number; rise: number; fall: number; vibrato: number; rate: number; late: number; breath: number; chiff: number; scoop: number }

function blown(sr: number, f: number, seconds: number, vel: number, v: Voice, rand: Rand, detune = 0): Float32Array {
  const n = Math.ceil(sr * (seconds + v.fall)), out = new Float32Array(n), f0 = f * Math.pow(2, detune / 1200);
  const count = Math.min(v.most, Math.floor((sr * 0.42) / f0)), amp = new Float32Array(count + 1), slow = new Float32Array(count + 1);
  for (let h = 1; h <= count; h++) { amp[h] = v.harm(h, f0, vel); slow[h] = 1 / (v.rise * (1 + 0.11 * (h - 1)) * sr); }
  let ph = rand() * 0.2, wob = rand() * 6.28, drift = 0, driftTo = 0;
  const hold = seconds * sr, down = v.fall * sr;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    if (i % 1024 === 0) driftTo = (rand() - 0.5) * 3; // cents
    drift += (driftTo - drift) * 0.0004;
    const in_ = clamp((t - v.late) / 0.35, 0, 1);
    wob += (2 * Math.PI * v.rate) / sr;
    const cents = drift + v.vibrato * in_ * Math.sin(wob) + v.scoop * Math.exp(-t / 0.028);
    ph += (2 * Math.PI * f0 * Math.pow(2, cents / 1200)) / sr;
    const s1 = Math.sin(ph), c2 = 2 * Math.cos(ph);
    let a = 0, b = s1, sum = 0;
    for (let h = 1; h <= count; h++) {
      const e = Math.min(1, i * slow[h]);
      sum += b * amp[h] * e * e * (3 - 2 * e);
      const next = c2 * b - a; a = b; b = next;
    }
    const swell = 1 + 0.045 * in_ * Math.sin(wob + 0.6);
    out[i] = sum * swell * (i < hold ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, (i - hold) / down)));
  }
  if (v.breath || v.chiff) {
    const air = noise(n, rand);
    run(air, biquad("band", sr, f * 2.1, 0.7));
    run(air, biquad("low", sr, 7500, 0.7));
    for (let i = 0; i < n; i++) {
      const t = i / sr, up = Math.min(1, t / 0.02);
      out[i] += air[i] * (v.breath * up + v.chiff * up * Math.exp(-t / 0.026)) * (i < hold ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, (i - hold) / down)));
    }
  }
  return out;
}

export function clarinet(sr: number, midi: number, vel: number, rand: Rand, seconds: number): Float32Array {
  const roll = (n: number, f: number, v: number): number => 1 / (1 + Math.pow((n * f) / (700 + 1100 * v), 2.4));
  return blown(sr, hz(midi), seconds, vel, { harm: (n, f, v) => (n % 2 ? 1 / Math.pow(n, 0.75) : 0.09 / Math.pow(n, 0.35)) * roll(n, f, v), most: 22, rise: 0.045, fall: 0.07, vibrato: 3, rate: 4.6, late: 0.4, breath: 0.012, chiff: 0.02, scoop: -8 }, rand);
}

export function bassoon(sr: number, midi: number, vel: number, rand: Rand, seconds: number): Float32Array {
  const bump = (x: number, c: number, w: number): number => Math.exp(-Math.pow(Math.log2(x / c) / w, 2));
  return blown(sr, hz(midi), seconds, vel, { harm: (n, f, v) => { const x = n * f; return (0.12 + 1.0 * bump(x, 470, 0.62) + 0.3 * bump(x, 1180, 0.4) * v) / (1 + Math.pow(x / 2100, 3)); }, most: 26, rise: 0.022, fall: 0.05, vibrato: 4, rate: 4.8, late: 0.3, breath: 0.01, chiff: 0.03, scoop: -14 }, rand);
}

/** A squeezebox: reeds a few cents apart, so the note beats slowly */
export function accordion(sr: number, midi: number, vel: number, rand: Rand, seconds: number, wide = 7): Float32Array {
  const roll = (x: number): number => 1 / (1 + Math.pow(x / 1500, 1.7)), v: Voice = { harm: (n, f) => (1 / Math.pow(n, 0.62)) * roll(n * f) * (n === 1 ? 0.8 : 1), most: 26, rise: 0.03, fall: 0.06, vibrato: 0, rate: 5, late: 9, breath: 0.004, chiff: 0.006, scoop: 0 };
  const a = blown(sr, hz(midi), seconds, vel, v, rand, -wide / 2), b = blown(sr, hz(midi), seconds, vel, v, rand, wide / 2);
  for (let i = 0; i < a.length; i++) a[i] = 0.5 * (a[i] + b[i]);
  return a;
}

/** A small foot-pumped organ, one soft reed a note, slow to speak */
export function harmonium(sr: number, midi: number, vel: number, rand: Rand, seconds: number): Float32Array {
  const roll = (x: number): number => 1 / (1 + Math.pow(x / 950, 2)), v: Voice = { harm: (n, f) => (1 / Math.pow(n, 0.85)) * roll(n * f), most: 18, rise: 0.28, fall: 0.45, vibrato: 0, rate: 4, late: 9, breath: 0.004, chiff: 0, scoop: 0 };
  const a = blown(sr, hz(midi), seconds, vel, v, rand, -1.5), b = blown(sr, hz(midi), seconds, vel, v, rand, 2);
  for (let i = 0; i < a.length; i++) a[i] = 0.5 * (a[i] + b[i]);
  return a;
}

/** The workshop itself: a small wooden room, dying away in `t60` s and duller as it does */
export function room(sr: number, rand: Rand, t60 = 0.85): [Float32Array, Float32Array] {
  const n = Math.ceil(sr * t60 * 1.15), sides: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  const early: [number, number, number][] = [[0.0071, 0.5, 0], [0.0113, 0.42, 1], [0.0167, 0.36, 1], [0.0219, 0.33, 0], [0.0283, 0.27, 0], [0.0341, 0.25, 1], [0.0417, 0.2, 0], [0.0493, 0.18, 1]];
  sides.forEach((out, side) => {
    let lp = 0;
    const pre = Math.round(0.012 * sr);
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr, cut = 1 - Math.exp((-2 * Math.PI * (1100 + 5200 * Math.exp(-t / 0.16))) / sr);
      lp += ((rand() * 2 - 1) - lp) * cut;
      out[i] = lp * Math.exp((-6.9078 * t) / t60) * Math.min(1, t / 0.02);
    }
    for (const [t, g, s] of early) out[Math.round(t * sr)] += (s === side ? g : g * 0.35) * 0.9;
    run(out, biquad("high", sr, 190, 0.7));
    settle(out, sr, 0.1);
  });
  let sum = 0;
  for (const s of sides) for (const v of s) sum += v * v;
  const g = 1 / Math.sqrt(sum / 2);
  for (const s of sides) for (let i = 0; i < n; i++) s[i] *= g;
  return sides;
}
