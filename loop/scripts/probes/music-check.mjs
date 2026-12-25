// The game's music (web/src/audio/music.ts), measured, since a script cannot listen.
//   node loop/scripts/probes/music-check.mjs <part>... [--out folder] [--seed n]      URL=... a running build, else the dev server
// Parts, apart so that they can be run side by side (each is about a minute):
//   calm    no browser: twenty minutes of the Workbench as it would be played, mixed and measured: every bar full, its notes in their chords, peak,
//           loudness, clicks, how much of it is rest, how soon a tune comes round again
//   battle  the same of ten battles of the Clockwork, from their first bar to a battle's longest two minutes
//   setup   in the game, recorded: silent until the first click, then the field, the page of maps, a level, M, the Settings, a hidden tab
//   fight   a battle from the countdown to the result, paused on its way, then its replay
//   stops   a battle called off in its countdown, begun again, stopped, begun again at once; and one whose worker is seconds late with its first frame
// In the game three things are recorded apart: the music, the effects and what goes to the speakers. Of the music it is asked that nothing clips or clicks,
// that no two decks sound at once, that each phrase begins on the very sample where the last one ends, and that it is silent just when it should be.
// --out keeps the recordings (.wav) and what lay on the clock.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const args = process.argv.slice(2), opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const outDir = opt("--out"), seed = Number(opt("--seed") ?? 1), parts = args.length ? args : ["calm", "battle", "setup", "fight", "stops"];
if (outDir) fs.mkdirSync(outDir, { recursive: true });
let failed = 0;
const must = (ok, what, more = "") => { if (!ok) failed++; console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${more ? `   ${more}` : ""}`); };
const say = (what) => console.log(`       ${what}`);
const db = (v) => 20 * Math.log10(Math.max(1e-9, v)), one = (v) => v.toFixed(1);

// ─── Measures ───

function filtered(x, [b0, b1, b2, a1, a2]) {
  const y = new Float64Array(x.length);
  for (let i = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; i < x.length; i++) { const v = x[i], w = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = w; y[i] = w; }
  return y;
}
/** Loudness, LUFS (ITU BS.1770: K-weighted, in blocks of 0.4 s, the quiet ones left out) */
function loudness(sides, sr) {
  const K = Math.tan(Math.PI * 1681.974450955533 / sr), Q = 0.7071752369554196, high = 10 ** (3.999843853973347 / 20), band = high ** 0.4996667741545416, a0 = 1 + K / Q + K * K;
  const k = Math.tan(Math.PI * 38.13547087602444 / sr), q = 0.5003270373238773, d = 1 + k / q + k * k, n = Math.round(0.4 * sr), hop = Math.round(0.1 * sr), blocks = [];
  const heard = sides.map((x) => filtered(filtered(x, [(high + band * K / Q + K * K) / a0, 2 * (K * K - high) / a0, (high - band * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]), [1, -2, 1, 2 * (k * k - 1) / d, (1 - k / q + k * k) / d]));
  for (let at = 0; at + n <= sides[0].length; at += hop) { let sum = 0; for (const y of heard) for (let i = at; i < at + n; i++) sum += y[i] * y[i]; blocks.push(sum / n); }
  const L = (e) => -0.691 + 10 * Math.log10(Math.max(1e-12, e)), mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length), some = blocks.filter((b) => L(b) > -70), gate = L(mean(some)) - 10;
  return some.length ? L(mean(some.filter((b) => L(b) > gate))) : -Infinity;
}
const peak = (sides) => sides.reduce((most, x) => { for (const v of x) most = Math.max(most, Math.abs(v)); return most; }, 0);
/** Steps from one sample to the next that no wave of this music takes: out of line with all of theirs for 4 ms around */
function clicks(x, sr, least = 0.002, times = 14) {
  const n = x.length, w = Math.round(0.004 * sr), bend = new Float32Array(n), sum = new Float64Array(n + 1), found = [];
  for (let i = 2; i < n; i++) bend[i] = Math.abs(x[i] - 2 * x[i - 1] + x[i - 2]);
  for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + bend[i];
  for (let i = w; i < n - w; i++) {
    if (bend[i] < least) continue;
    const around = (sum[i - 2] - sum[i - w] + sum[i + w] - sum[i + 3]) / (2 * w - 5);
    if (bend[i] > around * times && !(found.length && i - found[found.length - 1].i < w)) found.push({ i, t: i / sr, step: bend[i], times: bend[i] / Math.max(1e-9, around) });
  }
  return found;
}
/** Stretches longer than `least` seconds in which nothing is louder than `floor`, from the first sound to the last */
function silences(sides, sr, least, floor = 0.00015) {
  const hop = Math.round(0.02 * sr), out = [];
  let since = -1;
  for (let at = 0; at + hop <= sides[0].length; at += hop) {
    let most = 0;
    for (const x of sides) for (let i = at; i < at + hop; i++) most = Math.max(most, Math.abs(x[i]));
    if (most < floor) { if (since < 0) since = at; } else { if (since >= 0 && (at - since) / sr >= least) out.push([since / sr, at / sr]); since = -1; }
  }
  if (since >= 0 && (sides[0].length - since) / sr >= least) out.push([since / sr, sides[0].length / sr]);
  return out;
}
function writeWav(file, sides, sr, gain = 1) {
  const n = sides[0].length, b = Buffer.alloc(44 + n * 4);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(sides[c][i] * gain * 32767))), 44 + (i * 2 + c) * 2);
  fs.writeFileSync(file, b);
}

// ─── Without a browser ───

/** One of the game's TypeScript files, as node can run it */
async function load(file) {
  const { build } = createRequire(path.join(root, "web/package.json"))("esbuild");
  const { outputFiles } = await build({ entryPoints: [path.join(root, file)], bundle: true, write: false, format: "esm", platform: "node", logLevel: "error" });
  return import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
}
const RATE = 48000;

/** The tunes as they are written: how many bars of how many steps, and each note one of its chord's or next door to one before or after it */
function readThrough(what, bars, count, steps) {
  const line = [];
  must(bars.length === count && bars.every((b) => b.steps.length === steps), `${what}: ${count} bars of ${steps} steps`);
  for (const b of bars) { const on = b.chords ?? [b.chord]; b.steps.forEach((s, k) => s.notes.forEach((n) => line.push([n, on[Math.floor((k * on.length) / steps)]]))); }
  return line.filter(([n, c], i) => !c.tones.includes(n % 12) && ![line[i - 1], line[i + 1]].some((y) => y && Math.abs(y[0] - n) <= 2)).length;
}

/** Lays phrases end to end on one tape, as the player does */
class Tape {
  constructor(seconds) { this.sides = [0, 1].map(() => new Float32Array(Math.ceil(seconds * RATE))); this.end = 0; }
  put([left, right], at) {
    const from = Math.round(at * RATE);
    [left, right].forEach((x, c) => { const side = this.sides[c]; for (let i = Math.max(0, -from); i < x.length && from + i < side.length; i++) side[from + i] += x[i]; });
    this.end = Math.max(this.end, Math.min(this.sides[0].length, from + left.length));
  }
  get cut() { return this.sides.map((x) => x.subarray(0, this.end)); }
}

async function calm() {
  const { seededRandom } = await load("web/src/physics/random.ts"), { Mixdown } = await load("web/src/audio/band/mixdown.ts"), W = await load("web/src/audio/band/workbench.ts");
  let lone = 0;
  for (const t of W.TUNES) for (const p of ["a", "A", "b"]) lone += readThrough(`${t.name} ${p}`, W.barsOf(t, p), 8, 8);
  must(lone === 0, "no note stands apart from its chord", `${lone}`);
  const band = new W.Workbench(seededRandom(seed * 7919 + 11), seed), mix = new Mixdown(RATE, W.WORKBENCH, W.WORKBENCH_ROOM), whole = 1200, tape = new Tape(whole + 20), pieces = [];
  let at = 1, rest = 0, busy = 0, most = 0;
  while (at < whole) {
    const p = band.next(), t0 = performance.now(), sound = mix.render(p.notes, p.lead, p.rest ? Infinity : p.seconds), took = performance.now() - t0, name = p.says.split(" ")[0];
    busy += took; most = Math.max(most, took);
    if (pieces[pieces.length - 1]?.name !== name || rest && pieces[pieces.length - 1].closed) pieces.push({ name, at });
    pieces[pieces.length - 1].closed = p.rest > 0;
    tape.put(sound, at - p.lead);
    at += p.seconds + p.rest;
    rest += p.rest;
  }
  judge("the Workbench", tape, 0.004);
  const tunes = pieces.map((p) => p.name.replace(/[+-]\d+$/, "")), again = tunes.flatMap((t, i) => { const j = tunes.indexOf(t, i + 1); return j < 0 ? [] : [(pieces[j].at - pieces[i].at) / 60]; });
  say(`${pieces.length} pieces, ${one(at / 60 / pieces.length)} minutes each with the rest after it: ${pieces.map((p) => p.name).join(", ")}`);
  must(!again.length || Math.min(...again) > 6, "no tune comes round again within six minutes", again.length ? `the soonest after ${one(Math.min(...again))} (and in another key)` : "none did at all");
  must(rest / at > 0.08 && rest / at < 0.25, `it rests ${(100 * rest / at).toFixed(0)}% of the time`);
  say(`made at ${(busy / at / 10).toFixed(1)}% of one core, ${most.toFixed(0)} ms at most for a phrase`);
  if (outDir) writeWav(path.join(outDir, "calm.wav"), tape.cut, RATE, 2.5);
}

async function battle() {
  const { seededRandom } = await load("web/src/physics/random.ts"), { Mixdown } = await load("web/src/audio/band/mixdown.ts"), C = await load("web/src/audio/band/clockwork.ts");
  let lone = 0;
  for (const o of C.OPENINGS) lone += readThrough(`opening ${o.name}`, C.barsOf(o), 8, 6);
  for (const o of C.STRAINS) lone += readThrough(`strain ${o.name}`, C.barsOf(o), 16, 6);
  must(lone <= 1, "no note stands apart from its chord (but one leap in the carousel)", `${lone}`);
  const band = new C.Clockwork(seededRandom(seed * 6007 + 5), seed), mix = new Mixdown(RATE, C.CLOCKWORK, C.CLOCKWORK_ROOM), tape = new Tape(1300), openings = [], grown = [];
  let at = 1, busy = 0, most = 0, played = 0;
  for (let b = 0; b < 10; b++) {
    // a skirmish of half a minute, a battle of one, and one that goes to the clock's end, over and over
    const long = [30, 60, 120][b % 3], from = at;
    band.begin();
    while (at - from < long) {
      const p = band.next(Math.min(1, (at - from) / Math.min(65, long))), t0 = performance.now(), sound = mix.render(p.notes, p.lead, p.seconds), took = performance.now() - t0;
      busy += took; most = Math.max(most, took);
      if (at === from) openings.push(p.says.split(" ")[0]);
      if (b === 1) grown.push([p.says, loudness(sound.map((x) => x.subarray(0, Math.round((p.lead + p.seconds) * RATE))), RATE)]);
      tape.put(sound, at - p.lead);
      at += p.seconds;
    }
    played += at - from;
    at += 6;
  }
  judge("the Clockwork", tape, 0.004);
  say(`a battle of a minute: ${grown.map(([s, l]) => `${s} ${one(l)}`).join(" | ")}`);
  must(grown[grown.length - 1][1] > grown[0][1] + 3, "it grows louder as the battle goes on", `from ${one(grown[0][1])} to ${one(grown[grown.length - 1][1])} LUFS`);
  must(new Set(openings.map((o) => o.replace(/[+-]\d+$/, ""))).size >= 7 && openings.every((o, i) => !i || o !== openings[i - 1]), "battles do not begin alike", openings.join(", "));
  say(`made at ${(busy / played / 10).toFixed(1)}% of one core, ${most.toFixed(0)} ms at most for a phrase`);
  if (outDir) writeWav(path.join(outDir, "battle.wav"), tape.cut, RATE, 2.5);
}

function judge(who, tape, least) {
  const sides = tape.cut, top = db(peak(sides)), found = sides.map((x) => clicks(x, RATE, least));
  must(top < -6, `${who} has room over it`, `peak ${one(top)} dBFS, ${one(loudness(sides, RATE))} LUFS`);
  must(found.every((f) => !f.length), "no clicks", found.flat().slice(0, 6).map((c) => `${c.t.toFixed(3)} s, ${c.step.toFixed(4)}, ${c.times.toFixed(0)} times its neighbours'`).join("; "));
}

// ─── In the game ───

const CHUNK = 12800;
/** Put into the page before anything of the game's: records what goes into the effects' compressor and out to the speakers, and notes every long sound begun or stopped.
 *  Beside them it records a counter, a sound whose samples are 1, 2, 3 and so on, from 1 again each second: where that breaks off, the browser itself let a block fall */
function recorder(CHUNK) {
  const tape = (window.__tape = { chunks: [], started: [], rate: 0 }), connect = AudioNode.prototype.connect, disconnect = AudioNode.prototype.disconnect, node = new WeakMap(), ids = new WeakMap();
  const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop;
  let next = 1;
  const idOf = (n) => { if (!ids.has(n)) ids.set(n, next++); return ids.get(n); };
  const processor = `registerProcessor("tap", class extends AudioWorkletProcessor {
    constructor() { super(); this.n = 0; }
    process(inputs) {
      if (!this.n) { this.buf = new Float32Array(7 * ${CHUNK}); this.from = currentFrame; }
      for (let k = 0; k < 3; k++) for (let c = 0; c < 2; c++) { const x = inputs[k][c] ?? inputs[k][0]; if (x) this.buf.set(x, (k * 2 + c) * ${CHUNK} + this.n); }
      if (inputs[3][0]) this.buf.set(inputs[3][0], 6 * ${CHUNK} + this.n);
      this.n += 128;
      if (this.n === ${CHUNK}) { this.port.postMessage({ from: this.from, data: this.buf }, [this.buf.buffer]); this.n = 0; }
      return true;
    }
  })`;
  const waiting = new WeakMap();
  const tap = (ctx) => {
    if (waiting.has(ctx)) return waiting.get(ctx);
    tape.ctx = ctx; tape.rate = ctx.sampleRate;
    const ready = ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([processor], { type: "text/javascript" }))).then(() => {
      const t = new AudioWorkletNode(ctx, "tap", { numberOfInputs: 4, numberOfOutputs: 1, channelCount: 2, channelCountMode: "explicit" });
      t.port.onmessage = (e) => tape.chunks.push(e.data);
      connect.call(t, ctx.destination);
      const count = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), counter = ctx.createBufferSource();
      count.getChannelData(0).forEach((_, i, x) => { x[i] = i + 1; });
      counter.buffer = count;
      counter.loop = true;
      connect.call(counter, t, 0, 3);
      start.call(counter);
      node.set(ctx, t);
      return t;
    });
    waiting.set(ctx, ready);
    return ready;
  };
  AudioNode.prototype.connect = function (to, ...rest) {
    const done = connect.call(this, to, ...rest), ctx = this.context;
    if (!(ctx instanceof AudioContext)) return done;
    // the music's own gain is told from the effects' by where its volume stands
    const music = this instanceof GainNode && Math.abs(this.gain.value - window.__musicGain) < 1e-4;
    if (to instanceof DynamicsCompressorNode) void tap(ctx).then((t) => connect.call(this, t, 0, music ? 0 : 1));
    else if (to === ctx.destination) void tap(ctx).then((t) => { connect.call(this, t, 0, 2); if (music) connect.call(this, t, 0, 0); });
    if (this instanceof AudioBufferSourceNode) this.__to = to;
    return done;
  };
  AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0, ...rest) {
    if (this.buffer?.duration > 1.5 && this.buffer.numberOfChannels === 2 && !this.loop) tape.started.push((this.__note = { deck: idOf(this.__to), when, offset, long: this.buffer.duration, now: this.context.currentTime, stop: Infinity }));
    return start.call(this, when, offset, ...rest);
  };
  AudioBufferSourceNode.prototype.stop = function (when = 0) { if (this.__note) this.__note.stop = Math.min(this.__note.stop, when || this.context.currentTime); return stop.call(this, when); };
  // the battle's worker is late when asked to be, as it is on a busy computer: until __late (by the page's clock) its frames wait, and then come in their order
  const Native = window.Worker, wait = [];
  window.__late = 0;
  window.Worker = class extends Native {
    constructor(url, how) { super(url, how); this.__battle = /battleWorker/.test(String(url)); }
    set onmessage(hear) {
      super.onmessage = !this.__battle ? hear : (e) => {
        if (!wait.length && (performance.now() >= window.__late || e.data?.type !== "frame")) { hear(e); return; }
        if (wait.push(e) === 1) setTimeout(() => { for (const held of wait.splice(0)) hear(held); }, window.__late - performance.now());
      };
    }
  };
}

/** A page of the game with its music, recorded from its first click on */
async function open(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 620 } }), took = { notes: [], chunks: [], rate: 0 };
  page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => must(false, `page error: ${e.message.slice(0, 200)}`));
  page.on("console", (m) => { if (/no music/.test(m.text())) must(false, m.text().slice(0, 200)); });
  await page.addInitScript(() => { window.__musicGain = 1.1 * 0.6 * 0.6; });
  await page.addInitScript(recorder, CHUNK);
  await page.goto(`${url}${url.includes("?") ? "&" : "?"}music=1`, { waitUntil: "load" });
  await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  await page.waitForTimeout(400);
  const stats = () => page.evaluate(() => window.game.musicStats), pull = async () => {
    const got = await page.evaluate(() => { const t = window.__tape; return { rate: t.rate, chunks: t.chunks.splice(0).map(({ from, data }) => { const b = new Uint8Array(data.buffer); let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return [from, btoa(s)]; }) }; });
    took.rate ||= got.rate;
    for (const [from, text] of got.chunks) { const b = Buffer.from(text, "base64"); took.chunks.push([from, new Float32Array(b.buffer, b.byteOffset, b.length / 4)]); }
  };
  /** What happened when, by the audio clock */
  const note = async (what) => { const { at } = await stats(); took.notes.push([at, what]); return at; };
  const listen = async (seconds) => { for (let left = seconds; left > 0; left -= 4) { await page.waitForTimeout(Math.min(4, left) * 1000); await pull(); } };
  const finish = async () => {
    await page.waitForTimeout(400);
    await pull();
    const clock = await page.evaluate(() => window.__tape.started.map((s) => ({ ...s, stop: Number.isFinite(s.stop) ? s.stop : null }))), last = await stats();
    await page.close();
    const from = took.chunks[0][0], size = took.chunks[took.chunks.length - 1][0] + CHUNK - from, tapes = [0, 1, 2].map(() => [new Float32Array(size), new Float32Array(size)]), count = new Float32Array(size);
    const lost = [];
    let want = from;
    for (const [at, data] of took.chunks) { if (at > want) lost.push([at / took.rate, at - want]); want = at + CHUNK; for (let k = 0; k < 3; k++) for (let c = 0; c < 2; c++) tapes[k][c].set(data.subarray((k * 2 + c) * CHUNK, (k * 2 + c + 1) * CHUNK), at - from); count.set(data.subarray(6 * CHUNK), at - from); }
    // where the browser let a block fall: the counter there does not go on by one
    const fell = [];
    for (let i = 128; i < size; i += 128) if (count[i - 1] && count[i] !== (count[i - 1] % took.rate) + 1) fell.push(i);
    return { music: tapes[0], effects: tapes[1], out: tapes[2], sr: took.rate, zero: from / took.rate, clock: clock.map((s) => ({ ...s, stop: s.stop ?? Infinity })), notes: took.notes, last, lost, fell };
  };
  return { page, stats, note, listen, pull, finish };
}

const cutOf = (sides, sr, zero, a, b) => sides.map((x) => x.subarray(Math.max(0, Math.round((a - zero) * sr)), Math.max(0, Math.round((b - zero) * sr))));

/** What is asked of every recording */
function judgeTake(name, take) {
  const { music, effects, out, sr, zero, clock, notes, last } = take;
  if (outDir) {
    writeWav(path.join(outDir, `${name}-out.wav`), out, sr); writeWav(path.join(outDir, `${name}-music.wav`), music, sr, 3);
    fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify({ zero, notes, clock, last }, null, 1));
  }
  // (what falls out as the recording begins, with the page busy at its first click, is before any music)
  const lost = take.lost.filter(([t]) => t > clock[0].when).reduce((sum, [, n]) => sum + n, 0), early = take.lost.filter(([t]) => t <= clock[0].when).reduce((sum, [, n]) => sum + n, 0), ms = (n) => `${(n / sr * 1000).toFixed(0)} ms`;
  must(lost < 0.05 * sr, "the recording is whole", `${one(music[0].length / sr)} s${lost ? `, but for ${ms(lost)} the browser let fall` : ""}${early ? ` (and ${ms(early)} before the first note)` : ""}`);
  must(!last.failed && last.late === 0, "no phrase came too late for its beat", `${last.phrases} phrases, ${last.decks} decks${last.failed ? `, ${last.failed}` : ""}`);
  must(db(peak(out)) < -0.3, "nothing clips", `the speakers' peak ${one(db(peak(out)))} dBFS; the music's ${one(db(peak(music)))}`);
  const found = music.map((x) => clicks(x, sr)).flat().filter((c) => !take.fell.some((i) => Math.abs(c.i - i) < 0.012 * sr));
  if (take.fell.length) say(`(the browser let a block of 3 ms fall ${take.fell.length} times: ${take.fell.slice(0, 8).map((i) => (i / sr + zero).toFixed(3)).join(", ")} s)`);
  must(!found.length, "no clicks in the music", found.slice(0, 6).map((c) => `${(c.t + zero).toFixed(3)} s, ${c.step.toFixed(4)}, ${c.times.toFixed(0)} times its neighbours'`).join("; "));
  // each gain is one deck, or one stretch of it between two pauses
  const decks = new Map();
  for (const s of clock) { if (!decks.has(s.deck)) decks.set(s.deck, []); decks.get(s.deck).push(s); }
  const spans = [...decks.values()].map((list) => ({ from: Math.min(...list.map((s) => Math.max(s.when, 0))), to: Math.max(...list.map((s) => Math.min(s.stop, s.when + s.long - s.offset))), list })).filter((s) => s.to > s.from).sort((a, b) => a.from - b.from);
  const over = spans.slice(1).map((s, i) => spans[i].to - s.from).filter((o) => o > 0.021);
  must(!over.length, "no two decks sound at once", over.length ? `${over.map((o) => o.toFixed(2)).join(", ")} s` : `${spans.length} stretches`);
  return { decks: spans };
}

const browserFor = async () => createRequire(import.meta.url)("playwright").chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-gl=angle --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist").split(" ").concat("--mute-audio") });
const URL_ = process.env.URL ?? "http://localhost:5173/MOVBattle/";

/** How loud the music and the effects were between two moments, and the music's share on its own */
function weigh(take, a, b, what) {
  const { sr, zero } = take, m = loudness(cutOf(take.music, sr, zero, a, b), sr), e = loudness(cutOf(take.effects, sr, zero, a, b), sr), o = loudness(cutOf(take.out, sr, zero, a, b), sr);
  say(`${what}: music ${one(m)} LUFS, effects ${one(e)}, together at the speakers ${one(o)}`);
  return { m, e, o };
}
const quietBetween = (take, a, b) => db(peak(cutOf(take.music, take.sr, take.zero, a, b)));

async function setup(browser) {
  const g = await open(browser, URL_), { page } = g;
  must(await page.evaluate(() => !window.__tape.ctx && window.game.musicStats.mood === null), "silent until the first click");
  const click = Date.now();
  await page.mouse.click(400, 330);
  await page.waitForFunction(() => window.game.musicStats.clock.length, undefined, { polling: 50 });
  const first = (await g.stats()).clock[0], began = await page.evaluate(() => window.__tape.ctx.currentTime);
  must(first.at < 2.5, "the music begins soon after it", `${first.at.toFixed(2)} s on the audio clock (${((Date.now() - click) / 1000).toFixed(1)} s to be told of it, at ${began.toFixed(2)})`);
  for (const [x, y] of [[330, 300], [360, 380], [300, 340], [650, 320], [690, 360], [640, 400]]) { await page.mouse.click(x, y); await page.waitForTimeout(500); }
  await g.listen(12);
  // the page of maps, and a level: the page stands still while its map is built
  const map = await g.note("levels");
  await page.click("#btnCampaign");
  await g.listen(5);
  const hushed = async () => { await page.keyboard.press("m"); await page.waitForTimeout(300); return page.evaluate(() => window.game.sfxStats.muted && !window.game.musicStats.on); };
  must(await hushed() && !(await hushed()), "M is heard on the page of maps too");
  await g.listen(3);
  await page.evaluate(() => { window.game.closeCampaignPicker(); const c = window.game.listCampaigns()[1]; (window.game.loadCampaignScenario ?? window.game.startCampaignScenario)(c.id, c.scenarios[0].id); });
  await g.note("a level");
  await g.listen(6);
  // a hidden tab: nothing sounds, and it goes on from where it was
  const hid = await g.note("hidden");
  const hide = (hidden) => page.evaluate((hidden) => { Object.defineProperty(document, "hidden", { get: () => hidden, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, hidden);
  await hide(true);
  await g.listen(2.5);
  const seen = await g.note("shown");
  await hide(false);
  await g.listen(3);
  // M, twice
  const m1 = await g.note("M");
  await page.keyboard.press("m");
  await page.waitForTimeout(700);
  const off = await page.evaluate(() => [window.game.sfxStats.muted, window.game.musicStats.on, window.game.musicStats.worker]);
  must(off[0] && !off[1] && !off[2], "M silences everything, and the music's worker is let go", JSON.stringify(off));
  await page.waitForTimeout(800);
  const m2 = await g.note("M again");
  await page.keyboard.press("m");
  await g.listen(4);
  const on = await page.evaluate(() => [window.game.sfxStats.muted, window.game.musicStats.on]);
  must(!on[0] && on[1], "M again brings both back");
  // the Settings
  await page.click("#btnSettings");
  await page.click("input[name=music][value=off]");
  const s1 = await g.note("Music off");
  await page.waitForTimeout(1200);
  must(await page.evaluate(() => !window.game.musicStats.on && !window.game.sfxStats.muted && localStorage.getItem("movbattle.music") === "0"), "the Settings turn the music off by itself, and it is kept");
  const s2 = await g.note("volume");
  await page.locator("input[name=musicVolume]").fill("100");
  await g.listen(4);
  must(await page.evaluate(() => window.game.musicStats.on && window.game.musicStats.volume === 1 && localStorage.getItem("movbattle.musicVolume") === "1"), "moving its slider turns it on again, as loud as it says");
  const end = await g.note("end"), take = await g.finish();
  judgeTake("setup", take);
  for (const [what, a, b] of [["hidden", hid + 0.4, seen], ["M", m1 + 0.4, m2 + 0.2], ["turned off", s1 + 0.4, s2 + 0.2]]) { const q = quietBetween(take, a, b); must(q < -80, `silent while ${what}`, `${one(q)} dBFS`); }
  const held = take.clock.filter((s) => s.offset > 0.001); // (a phrase begun late can be a rounding into itself)
  must(held.length > 0 && held.every((s) => Math.abs(s.when - seen) < 0.4), "after it the music goes on inside the phrase it was in", held.map((s) => `${s.offset.toFixed(2)} s into it`).join(", "));
  weigh(take, first.at, map, "setting men down");
  const loud = weigh(take, s2 + 1.5, end, "with the slider all the way up");
  must(loud.m > -40, "the slider is heard");
}

/** Forty a side, by the harness: the clicks are not what is on trial here */
const lay = (page, side) => page.evaluate((side) => {
  const g = window.game, red = ["tribal.clubber", "medieval.knight", "viking.berserker", "medieval.archer", "ancient.hoplite", "tribal.protector", "medieval.squire", "pirate.cannon"], blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "medieval.archer", "tribal.clubber", "medieval.catapult"];
  g.resetBattle();
  for (let i = 0; i < side; i++) { const put = (id, team, x) => { try { g.spawnUnit(id, team, { x, z: -5 + (i % 8) * 1.4 }); } catch { g.spawnUnit("medieval.squire", team, { x, z: -5 + (i % 8) * 1.4 }); } }; put(red[i % 8], 0, -4 - Math.floor(i / 8) * 1.3); put(blue[i % 8], 1, 4 + Math.floor(i / 8) * 1.3); }
}, side);
const ready = (page) => page.waitForFunction(() => window.game.mirrorStats().ready, undefined, { polling: 200 });
const scene = (page, s, timeout = 90000) => page.waitForFunction((s) => window.game.musicStats.scene === s, s, { polling: 50, timeout });

async function fight(browser) {
  const g = await open(browser, URL_), { page } = g;
  await page.keyboard.press("Shift");
  await ready(page);
  await lay(page, 24);
  await g.listen(5);
  const start = await g.note("Tab");
  await page.keyboard.press("Tab");
  await scene(page, "battle");
  const horn = await g.note("the horn");
  await g.listen(9);
  const p1 = await g.note("Space");
  await page.keyboard.press("Space");
  await g.listen(2.5);
  const p2 = await g.note("Space again");
  await page.keyboard.press("Space");
  while ((await g.stats()).scene === "battle") await g.listen(1);
  const { at } = await g.stats(), over = at - 0.5;
  await g.note("the result");
  await g.listen(10);
  const seen = await page.evaluate(() => { const b = document.getElementById("btnResultHighlights"); return b.style.display !== "none"; });
  must(seen, "there are highlights to watch");
  let r1 = 0, r2 = 0;
  if (seen) {
    await page.click("#btnResultHighlights");
    await scene(page, "replay");
    r1 = await g.note("the replay");
    while ((await g.stats()).scene === "replay") await g.listen(1);
    r2 = await g.note("its end");
    await page.click("#btnResultPrimary");
    await g.note("Continue");
    await g.listen(4);
  }
  const take = await g.finish();
  judgeTake("fight", take);
  const { sr, zero, clock } = take, firstOf = (a) => clock.filter((s) => s.when > a).sort((x, y) => x.when - y.when)[0]?.when ?? Infinity;
  must(quietBetween(take, start + 1.35, horn + 0.3) < -70, "the countdown has its drums to itself, and the horn is heard before the box is wound", `the first of it ${(firstOf(horn - 0.2) - horn).toFixed(2)} s after the horn`);
  must(quietBetween(take, p1 + 0.45, p2) < -80, "silent while the battle is paused");
  const after = clock.filter((s) => Math.abs(s.when - p2) < 0.4 && s.offset > 0.001);
  must(after.length > 0, "and it goes on from there", after.map((s) => `${s.offset.toFixed(2)} s into its phrase`).join(", "));
  // the end: the result's tune alone, then the Workbench again
  const music = cutOf(take.music, sr, zero, over - 1, over + 9), gaps = silences(music, sr, 2);
  must(gaps.length > 0, "the result's tune has the room to itself", gaps.map(([a, b]) => `nothing of the music for ${one(b - a)} s`).join(", "));
  weigh(take, start - 4, start, "before the battle");
  const early = weigh(take, horn + 2, horn + 9, "the battle's first seconds"), late = weigh(take, over - 8, over - 0.5, "its last eight seconds");
  must(late.m > early.m + 1.5, "the music has grown", `${one(late.m - early.m)} dB`);
  for (const [what, w] of [["as it begins", early], ["at its height", late]]) must(w.e - w.m > 6, `the music lies well under the effects ${what}`, `${one(w.e - w.m)} dB`);
  weigh(take, over + 0.3, over + 3.5, "the result's tune");
  if (r2) weigh(take, r1 + 1, r2, "the replay");
}

async function stops(browser) {
  const g = await open(browser, URL_), { page } = g;
  await page.keyboard.press("Shift");
  await ready(page);
  await lay(page, 8);
  await g.listen(4);
  const spans = [];
  for (const [what, wait] of [["countdown", 700], ["battle", 6000], ["battle", 2600], ["battle", 9000]]) {
    const a = await g.note("Tab");
    await page.keyboard.press("Tab");
    await scene(page, what);
    await page.waitForTimeout(wait);
    await g.pull();
    const b = await g.note("Stop");
    await page.keyboard.press("Tab");
    await scene(page, "setup");
    spans.push([a, b]);
    // begun again at once, the third time
    await g.listen(spans.length === 2 ? 0.3 : 4.5);
  }
  // seconds go by before the first frame comes and that battle has a clock: the second phrase is asked for in them
  await page.keyboard.press("Tab");
  await scene(page, "countdown");
  await page.evaluate(() => { window.__late = performance.now() + 7500; }); // (1.5 of them are the countdown's; after 8 more the page would fight it itself)
  await scene(page, "battle");
  const slow = await g.note("a battle slow to begin");
  await page.waitForFunction(() => performance.now() > window.__late - 200, undefined, { polling: 50 });
  const begun = await page.evaluate((slow) => window.__tape.started.filter((s) => s.when > slow).length, slow);
  await g.listen(3);
  const came = await page.evaluate(() => window.game.mirrorStats().firstFrameMs / 1000);
  must(begun >= 2 && came > 5, "the music goes on while a battle's worker is late", `${begun} phrases on the clock before the first frame came, after ${one(came)} s`);
  await page.keyboard.press("Tab");
  const take = await g.finish(), { sr, zero } = take;
  judgeTake("stops", take);
  for (const [i, [, b]] of spans.entries()) if (i !== 1) {
    const back = silences(cutOf(take.music, sr, zero, b + 0.2, b + 4.4), sr, 0.4);
    must(quietBetween(take, b + 1, b + 1.5) < -70 && back.length === 1 && back[0][1] < 3, `stopped, the battle's music is gone and the Workbench comes back`, back.map(([, e]) => `after ${(e + 0.2).toFixed(1)} s`).join(", "));
  }
}

const ALL = { calm, battle, setup, fight, stops }, live = parts.some((p) => p === "setup" || p === "fight" || p === "stops"), browser = live ? await browserFor() : null;
for (const part of parts) {
  if (!ALL[part]) throw new Error(`no part ${part}`);
  console.log(part);
  try { await ALL[part](browser); } catch (e) { must(false, `${part} broke off`, String(e?.stack ?? e).slice(0, 400)); }
}
await browser?.close();
console.log(failed ? `${failed} FAILED` : "all well");
process.exit(failed ? 1 : 0);
