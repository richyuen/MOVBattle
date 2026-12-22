// The interface's own lettering: the title's block letters (render/title.ts) as a typeface. Every glyph is a few strokes of a square-shouldered pen,
// cut here and put together as a TrueType font while the page loads, so nothing is downloaded and the menus are lettered like the wood they are cut
// from. Capitals, figures and points only (a small letter is its capital); anything else falls to the next face in the list. Two weights: 500 for
// labels, 800 for headings and buttons.

export const FACE = "MOVBattle Block";

// ---- outlines: in units of a capital's height, y up; a solid runs clockwise, a hole the other way, and solids may lie over one another ----------

interface Point { x: number; y: number; on: boolean }
type Contour = Point[];
/** A corner of a stroke's centre line, and how far in its bend begins */
type Knee = [x: number, y: number, r?: number];

class Pen {
  readonly out: Contour[] = [];
  /** `v` how thick an upright is, `t` how thick a level stroke */
  constructor(readonly v: number, readonly t: number) {}

  poly(...pts: Array<[number, number]>): this { this.out.push(pts.map(([x, y]) => ({ x, y, on: true }))); return this; }
  box(x0: number, y0: number, x1: number, y1: number): this { return this.poly([x0, y0], [x0, y1], [x1, y1], [x1, y0]); }
  /** An upright from y0 to y1, its left side at x */
  stem(x: number, y0 = 0, y1 = 1): this { return this.box(x, y0, x + this.v, y1); }
  /** A level stroke from x0 to x1 about the height y */
  level(x0: number, x1: number, y: number): this { return this.box(x0, y - this.t / 2, x1, y + this.t / 2); }
  /** A leaning stroke cut level at both ends, its middle running from (x0, y0) to (x1, y1) */
  slant(x0: number, y0: number, x1: number, y1: number, heavy = 0.97): this {
    if (y1 < y0) [x0, y0, x1, y1] = [x1, y1, x0, y0];
    const w = (this.v * heavy * Math.hypot(x1 - x0, y1 - y0)) / Math.abs(y1 - y0) / 2;
    return this.poly([x0 - w, y0], [x1 - w, y1], [x1 + w, y1], [x0 + w, y0]);
  }

  /** A stroke along level and upright lines, its bends round; drawn with an even pen in a frame squeezed so that the uprights come out `v` thick */
  stroke(line: Knee[], closed = false): this {
    const k = this.v / this.t, h = this.t / 2, p = line.map(([x, y, r = 0]) => ({ x: x / k, y, r })), n = p.length;
    const left: Contour = [], right: Contour = [];
    const go = (a: { x: number; y: number }, b: { x: number; y: number }): [number, number] => { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.x - a.x) / l, (b.y - a.y) / l]; };
    const bend = (to: Contour, x: number, y: number, r: number, d0: [number, number], d1: [number, number]): void => {
      if (r < 1e-4) { to.push({ x, y, on: true }); return; }
      const q = r * (1 - Math.tan(Math.PI / 8));
      to.push({ x: x - d0[0] * r, y: y - d0[1] * r, on: true }, { x: x - d0[0] * q, y: y - d0[1] * q, on: false }, { x: x + d1[0] * q, y: y + d1[1] * q, on: false }, { x: x + d1[0] * r, y: y + d1[1] * r, on: true });
    };
    // two bends on one short side share it
    const far = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(b.x - a.x, b.y - a.y), asked = p.map((q) => q.r);
    p.forEach((q, i) => {
      for (const j of [i - 1, i + 1]) {
        if (!closed && (j < 0 || j >= n)) continue;
        const o = (j + n) % n, room = far(q, p[o]);
        if (asked[i] > 0) q.r = Math.min(q.r, asked[o] > 0 ? (room * asked[i]) / (asked[i] + asked[o]) : room);
      }
    });
    for (let i = 0; i < n; i++) {
      const at = p[i], before = closed || i > 0 ? p[(i + n - 1) % n] : null, after = closed || i < n - 1 ? p[(i + 1) % n] : null;
      const d0 = before ? go(before, at) : go(at, after!), d1 = after ? go(at, after) : d0;
      const turn = d0[0] * d1[1] - d0[1] * d1[0];
      if (Math.abs(turn) < 1e-6) {
        left.push({ x: at.x - d0[1] * h, y: at.y + d0[0] * h, on: true });
        right.push({ x: at.x + d0[1] * h, y: at.y - d0[0] * h, on: true });
        continue;
      }
      // the side the line turns to has the tighter bend
      const nx = -d0[1] - d1[1], ny = d0[0] + d1[0], outer = at.r > 0 ? at.r + h : 0, inner = Math.max(0, at.r - h);
      bend(left, at.x + nx * h, at.y + ny * h, turn > 0 ? inner : outer, d0, d1);
      bend(right, at.x - nx * h, at.y - ny * h, turn > 0 ? outer : inner, d0, d1);
    }
    for (const c of [left, right]) for (const q of c) q.x *= k;
    right.reverse();
    if (closed) this.out.push(left, right); else this.out.push([...left, ...right]);
    return this;
  }

  /** Everything drawn so far turned half round about the middle of a glyph `w` wide */
  halfTurn(w: number): this { for (const c of this.out) for (const q of c) { q.x = w - q.x; q.y = 1 - q.y; } return this; }
}

interface Glyph { w: number; left: number; right: number; draw: (p: Pen) => void }
/** Room left at each side: beside an upright, beside a bend, beside a lean */
const I = 0.052, O = 0.036, A = 0.006;
const glyph = (w: number, left: number, right: number, draw: (p: Pen) => void): Glyph => ({ w, left, right, draw });

/** The letters, for a pen whose upright is `v` and level stroke `t` */
function letters(v: number, t: number): Record<string, Glyph> {
  const hv = v / 2, ht = t / 2, top = 1 - ht, bot = ht, R = 0.31, s = Math.min(0.2, (0.5 - ht) / 2);
  const dot = (p: Pen, x: number, y = 0): Pen => p.box(x, y, x + v * 1.02, y + t * 1.16);
  const six = (p: Pen, w: number): Pen => p.stroke([[hv, bot, s], [hv, 0.57, s], [w - hv, 0.57, s], [w - hv, bot, s]], true).stroke([[hv, 0.4], [hv, top, 0.26], [w - hv, top, 0.2], [w - hv, 0.755]]);
  const bracket = (p: Pen): Pen => p.stroke([[0.4, 1.06], [hv, 1.06], [hv, -0.06], [0.4, -0.06]]);
  const brace = (p: Pen): Pen => p.stroke([[0.42, 1.06], [hv, 1.06, 0.26], [hv, -0.06, 0.26], [0.42, -0.06]]);
  const quote = (p: Pen, x: number): Pen => p.poly([x + v * 0.18, 0.66], [x, 1], [x + v * 0.84, 1], [x + v * 0.66, 0.66]);
  return {
    A: glyph(0.98, A, A, (p) => p.slant(hv * 0.98, 0, 0.49 - 0.01, 1).slant(0.98 - hv * 0.98, 0, 0.49 + 0.01, 1).level(0.25, 0.73, 0.27)),
    B: glyph(0.8, I, O, (p) => p.stem(0).stroke([[hv, top], [0.75 - hv, top, s], [0.75 - hv, 0.525, s], [hv, 0.525]]).stroke([[hv, 0.525], [0.8 - hv, 0.525, s], [0.8 - hv, bot, s], [hv, bot]])),
    C: glyph(0.83, O, 0.02, (p) => p.stroke([[0.83 - hv, 0.66], [0.83 - hv, top, R], [hv, top, R], [hv, bot, R], [0.83 - hv, bot, R], [0.83 - hv, 0.34]])),
    D: glyph(0.86, I, O, (p) => p.stroke([[hv, bot], [hv, top], [0.86 - hv, top, R], [0.86 - hv, bot, R]], true)),
    E: glyph(0.69, I, 0.02, (p) => p.stem(0).level(hv, 0.69, top).level(hv, 0.62, 0.5).level(hv, 0.69, bot)),
    F: glyph(0.67, I, 0, (p) => p.stem(0).level(hv, 0.67, top).level(hv, 0.6, 0.46)),
    G: glyph(0.88, O, I, (p) => p.stroke([[0.88 - hv, 0.7], [0.88 - hv, top, R], [hv, top, R], [hv, bot, R], [0.88 - hv, bot, 0.2], [0.88 - hv, 0.47], [0.48, 0.47]])),
    H: glyph(0.88, I, I, (p) => p.stem(0).stem(0.88 - v).level(hv, 0.88 - hv, 0.51)),
    I: glyph(v, I, I, (p) => p.stem(0)),
    J: glyph(0.68, 0.015, I, (p) => p.stroke([[0.68 - hv, 1], [0.68 - hv, bot, 0.28], [hv, bot, 0.28], [hv, 0.36]])),
    K: glyph(0.88, I, A, (p) => p.stem(0).slant(v * 0.72, 0.3, 0.88 - v * 0.62, 1).slant(0.41, 0.6, 0.88 - v * 0.6, 0)),
    L: glyph(0.65, I, 0, (p) => p.stem(0).level(hv, 0.65, bot)),
    M: glyph(1.08, I, I, (p) => { const c = 0.54, f = 0.16 + v * 0.2; p.stem(0).stem(1.08 - v).slant(v * 0.56, 1, c - 0.015, f, 0.94).slant(1.08 - v * 0.56, 1, c + 0.015, f, 0.94); }),
    N: glyph(0.9, I, I, (p) => p.stem(0).stem(0.9 - v).slant(v * 0.54, 1, 0.9 - v * 0.54, 0, 0.9)),
    O: glyph(0.92, O, O, (p) => p.stroke([[hv, bot, R], [hv, top, R], [0.92 - hv, top, R], [0.92 - hv, bot, R]], true)),
    P: glyph(0.79, I, 0.01, (p) => p.stem(0).stroke([[hv, top], [0.79 - hv, top, 0.23], [0.79 - hv, 0.4, 0.23], [hv, 0.4]])),
    Q: glyph(0.92, O, O, (p) => p.stroke([[hv, bot, R], [hv, top, R], [0.92 - hv, top, R], [0.92 - hv, bot, R]], true).slant(0.56, 0.31, 0.92 - hv * 0.5, -0.08)),
    R: glyph(0.84, I, A, (p) => p.stem(0).stroke([[hv, top], [0.8 - hv, top, 0.22], [0.8 - hv, 0.42, 0.22], [hv, 0.42]]).slant(0.46, 0.42, 0.84 - hv * 1.05, 0)),
    S: glyph(0.79, 0.03, 0.03, (p) => p.stroke([[0.79 - hv, 0.715], [0.79 - hv, top, s], [hv, top, s], [hv, 0.5, s], [0.79 - hv, 0.5, s], [0.79 - hv, bot, s], [hv, bot, s], [hv, 0.285]])),
    T: glyph(0.8, 0.012, 0.012, (p) => p.stem(0.4 - hv).level(0, 0.8, top)),
    U: glyph(0.87, I, I, (p) => p.stroke([[hv, 1], [hv, bot, R], [0.87 - hv, bot, R], [0.87 - hv, 1]])),
    V: glyph(0.95, A, A, (p) => p.slant(hv * 1.02, 1, 0.475 - 0.012, 0).slant(0.95 - hv * 1.02, 1, 0.475 + 0.012, 0)),
    W: glyph(1.38, A, A, (p) => { const x = 0.4; p.slant(hv, 1, x, 0, 0.94).slant(0.69 - 0.02, 1, x + 0.02, 0, 0.94).slant(0.69 + 0.02, 1, 1.38 - x - 0.02, 0, 0.94).slant(1.38 - hv, 1, 1.38 - x, 0, 0.94); }),
    X: glyph(0.91, A, A, (p) => p.slant(hv * 1.12, 1, 0.91 - hv * 1.12, 0).slant(0.91 - hv * 1.12, 1, hv * 1.12, 0)),
    Y: glyph(0.9, A, A, (p) => p.slant(hv * 1.1, 1, 0.45, 0.36).slant(0.9 - hv * 1.1, 1, 0.45, 0.36).stem(0.45 - hv, 0, 0.5)),
    Z: glyph(0.78, 0.022, 0.022, (p) => p.level(0, 0.78, top).level(0, 0.78, bot).slant(0.78 - hv * 1.35, 1 - ht, hv * 1.35, ht, 1.02)),
    "0": glyph(0.8, O, O, (p) => p.stroke([[hv, bot, 0.28], [hv, top, 0.28], [0.8 - hv, top, 0.28], [0.8 - hv, bot, 0.28]], true)),
    "1": glyph(0.36 + v * 0.55, 0.02, I + 0.02, (p) => { const x = 0.36 - v * 0.45; p.stem(x).poly([0, 0.63], [0, 0.63 + t * 0.98], [x + 0.02, 1], [x + v * 0.6, 1], [x + v * 0.6, 0.86], [x + 0.02, 0.79]); }),
    "2": glyph(0.78, 0.03, 0.03, (p) => p.stroke([[hv, 0.7], [hv, top, s], [0.78 - hv, top, s], [0.78 - hv, 0.49, s], [hv, 0.49, s], [hv, bot], [0.78, bot]])),
    "3": glyph(0.78, 0.03, 0.03, (p) => p.stroke([[hv, 0.74], [hv, top, s], [0.77 - hv, top, s], [0.77 - hv, 0.52, s], [0.25, 0.52]]).stroke([[0.25, 0.52], [0.78 - hv, 0.52, s], [0.78 - hv, bot, s], [hv, bot, s], [hv, 0.26]])),
    "4": glyph(0.85, 0.02, 0.02, (p) => p.stem(0.7 - v).level(0.02, 0.85, 0.27).slant(0.7 - v * 0.95, 1, hv * 0.96, 0.27)),
    "5": glyph(0.78, 0.035, 0.03, (p) => p.stroke([[0.75, top], [hv, top], [hv, 0.57], [0.78 - hv, 0.57, s], [0.78 - hv, bot, s], [hv, bot, s], [hv, 0.265]])),
    "6": glyph(0.8, O, O, (p) => six(p, 0.8)),
    "7": glyph(0.76, 0.015, 0.015, (p) => p.level(0, 0.76, top).slant(0.76 - v * 0.56, 1 - ht, 0.3, 0)),
    "8": glyph(0.8, O, O, (p) => p.stroke([[0.02 + hv, 0.525, s], [0.02 + hv, top, s], [0.78 - hv, top, s], [0.78 - hv, 0.525, s]], true).stroke([[hv, bot, s], [hv, 0.525, s], [0.8 - hv, 0.525, s], [0.8 - hv, bot, s]], true)),
    "9": glyph(0.8, O, O, (p) => six(p, 0.8).halfTurn(0.8)),
    ".": glyph(v, 0.035, 0.035, (p) => dot(p, 0)),
    ",": glyph(v, 0.035, 0.035, (p) => dot(p, 0).poly([v * 0.12, -0.16], [v * 0.4, 0.02], [v * 1.02, 0.02], [v * 0.62, -0.16])),
    ":": glyph(v, 0.045, 0.045, (p) => dot(dot(p, 0), 0, 0.5)),
    ";": glyph(v, 0.045, 0.045, (p) => dot(dot(p, 0), 0, 0.5).poly([v * 0.12, -0.16], [v * 0.4, 0.02], [v * 1.02, 0.02], [v * 0.62, -0.16])),
    "!": glyph(v, 0.06, 0.06, (p) => dot(p, 0).poly([v * 0.14, 0.34], [-v * 0.02, 1], [v * 1.02, 1], [v * 0.86, 0.34])),
    "?": glyph(0.74, 0.02, 0.02, (p) => dot(p.stroke([[hv, 0.7], [hv, top, s], [0.74 - hv, top, s], [0.74 - hv, 0.53, s], [0.37, 0.53], [0.37, 0.33]]), 0.37 - hv)),
    "'": glyph(v * 0.84, 0.03, 0.03, (p) => quote(p, 0)),
    "\"": glyph(v * 1.98, 0.03, 0.03, (p) => quote(quote(p, 0), v * 1.14)),
    "-": glyph(0.42, 0.05, 0.05, (p) => p.level(0, 0.42, 0.44)),
    "\u2013": glyph(0.58, 0.05, 0.05, (p) => p.level(0, 0.58, 0.44)),
    "\u2014": glyph(0.86, 0.05, 0.05, (p) => p.level(0, 0.86, 0.44)),
    "+": glyph(0.66, 0.05, 0.05, (p) => p.level(0, 0.66, 0.47).box(0.33 - hv * 0.9, 0.47 - 0.31, 0.33 + hv * 0.9, 0.47 + 0.31)),
    "\u00d7": glyph(0.66, 0.04, 0.04, (p) => { for (const q of [Math.PI / 4, -Math.PI / 4]) { const c = Math.cos(q), d = Math.sin(q), a = 0.36, b = t * 0.56; p.poly(...([[-a, -b], [-a, b], [a, b], [a, -b]] as const).map(([x, y]): [number, number] => [0.33 + x * c - y * d, 0.48 + x * d + y * c])); } }),
    "/": glyph(0.62, 0, 0, (p) => p.slant(hv, -0.08, 0.62 - hv, 1.08, 0.86)),
    "(": glyph(0.42, 0.04, 0, (p) => brace(p)),
    ")": glyph(0.42, 0, 0.04, (p) => brace(p).halfTurn(0.42)),
    "[": glyph(0.4, 0.05, 0.01, (p) => bracket(p)),
    "]": glyph(0.4, 0.01, 0.05, (p) => bracket(p).halfTurn(0.4)),
    "%": glyph(1.06, 0.03, 0.03, (p) => { const q = new Pen(v * 0.72, t * 0.72), a = q.v / 2, b = q.t / 2; for (const [x, y] of [[0, 0.55], [0.6, 0]]) q.stroke([[x + a, y + b, 0.12], [x + a, y + 0.45 - b, 0.12], [x + 0.46 - a, y + 0.45 - b, 0.12], [x + 0.46 - a, y + b, 0.12]], true); p.out.push(...q.out); p.slant(0.36, 0, 0.7, 1, 0.66); }),
    "&": glyph(0.94, O, A, (p) => p.stroke([[0.66 - hv, 0.72], [0.66 - hv, top, s], [0.06 + hv, top, s], [0.06 + hv, 0.53, s], [0.4, 0.53]]).stroke([[0.4, 0.53], [hv, 0.53, s], [hv, bot, s], [0.76 - hv, bot, s], [0.76 - hv, 0.38], [0.94, 0.38]])),
    "\u00b7": glyph(v, 0.05, 0.05, (p) => dot(p, 0, 0.38)),
    "\u2713": glyph(0.86, 0.03, 0.03, (p) => p.poly([0, 0.42], [v * 0.72, 0.42 + v * 0.62], [0.32, 0.36], [0.86 - v * 0.7, 0.98], [0.86, 0.98 - v * 0.62], [0.32, 0.06])),
    "\u25be": glyph(0.6, 0.02, 0.02, (p) => p.poly([0, 0.7], [0.6, 0.7], [0.3, 0.26])),
    "\u25b8": glyph(0.5, 0.02, 0.02, (p) => p.poly([0.02, 0.14], [0.02, 0.78], [0.48, 0.46])),
  };
}

/** Pairs drawn together, in hundredths of a capital's height */
const PAIRS: Record<string, number> = {
  AV: -13, VA: -13, AT: -11, TA: -11, AY: -13, YA: -13, AW: -9, WA: -9, LT: -13, LV: -12, LY: -14, LW: -8, PA: -12, FA: -10, TO: -3, OT: -3, TJ: -8, RT: -3, RV: -4, RY: -4, KO: -4, YO: -5, OY: -5, "T.": -10, "V.": -10, "P.": -10, "Y.": -10, "L'": -8, "74": -6, "11": -2,
};

// ---- the font file ---------------------------------------------------------------------------------------------------------------------------------

const EM = 2000, CAP = 1400;

class Bytes {
  private readonly _b: number[] = [];
  get length(): number { return this._b.length; }
  u8(...v: number[]): this { for (const x of v) this._b.push(x & 255); return this; }
  u16(...v: number[]): this { for (const x of v) this._b.push((x >> 8) & 255, x & 255); return this; }
  u32(...v: number[]): this { for (const x of v) this._b.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); return this; }
  tag(s: string): this { for (const c of s) this._b.push(c.charCodeAt(0)); return this; }
  add(o: Bytes): this { for (const x of o._b) this._b.push(x); return this; }
  pad(): this { while (this._b.length % 4) this._b.push(0); return this; }
  sum(): number { let s = 0; for (let i = 0; i < this._b.length; i += 4) s = (s + (((this._b[i] << 24) | ((this._b[i + 1] ?? 0) << 16) | ((this._b[i + 2] ?? 0) << 8) | (this._b[i + 3] ?? 0)) >>> 0)) >>> 0; return s; }
  bytes(): Uint8Array { return Uint8Array.from(this._b); }
}

function build(weight: number, v: number, t: number): ArrayBuffer {
  const set = letters(v, t), names = Object.keys(set);
  // glyph 0 is the box a missing character shows, 1 the space
  const shapes: Array<{ contours: Contour[]; wide: number }> = [{ contours: new Pen(v, t).box(0.08, 0, 0.6, 1).out, wide: 0.68 }, { contours: [], wide: 0.31 }];
  const at = new Map<string, number>([[" ", 1], ["\u00a0", 1]]);
  for (const name of names) {
    const g = set[name], pen = new Pen(v, t);
    g.draw(pen);
    for (const c of pen.out) for (const q of c) q.x += g.left;
    at.set(name, shapes.length);
    if (name >= "A" && name <= "Z") at.set(name.toLowerCase(), shapes.length);
    if (name === "'") { at.set("\u2019", shapes.length); at.set("\u2018", shapes.length); }
    shapes.push({ contours: pen.out, wide: g.left + g.w + g.right });
  }
  const glyf = new Bytes(), loca = new Bytes(), hmtx = new Bytes();
  let xMin = 0, yMin = 0, xMax = 0, yMax = 0, maxPoints = 0, maxContours = 0, widest = 0;
  for (const s of shapes) {
    loca.u32(glyf.length);
    const contours = s.contours.map((c) => c.map((q) => ({ x: Math.round(q.x * CAP), y: Math.round(q.y * CAP), on: q.on })).filter((q, i, all) => { const b = all[(i + all.length - 1) % all.length]; return q.x !== b.x || q.y !== b.y; }));
    const pts = contours.flat(), wide = Math.round(s.wide * CAP);
    const x0 = Math.min(...pts.map((q) => q.x)), x1 = Math.max(...pts.map((q) => q.x)), y0 = Math.min(...pts.map((q) => q.y)), y1 = Math.max(...pts.map((q) => q.y));
    hmtx.u16(wide, pts.length ? x0 : 0);
    widest = Math.max(widest, wide);
    if (!pts.length) continue;
    xMin = Math.min(xMin, x0); xMax = Math.max(xMax, x1); yMin = Math.min(yMin, y0); yMax = Math.max(yMax, y1);
    maxPoints = Math.max(maxPoints, pts.length); maxContours = Math.max(maxContours, contours.length);
    glyf.u16(contours.length, x0, y0, x1, y1);
    let end = -1;
    for (const c of contours) glyf.u16((end += c.length));
    glyf.u16(0);
    // (the first flag says that the solids lie over one another)
    pts.forEach((q, i) => glyf.u8((q.on ? 1 : 0) | (i === 0 ? 64 : 0)));
    pts.forEach((q, i) => glyf.u16(q.x - (i ? pts[i - 1].x : 0)));
    pts.forEach((q, i) => glyf.u16(q.y - (i ? pts[i - 1].y : 0)));
    glyf.pad();
  }
  loca.u32(glyf.length);

  const chars = [...at].map(([c, g]) => ({ c: c.codePointAt(0)!, g })).sort((a, b) => a.c - b.c);
  const power = (n: number): number => Math.floor(Math.log2(n));
  // one segment a character: simple, and small enough
  const segs = chars.length + 1, cmap = new Bytes().u16(0, 1, 3, 1).u32(12).u16(4, 16 + segs * 8, 0, segs * 2, 2 ** (power(segs) + 1), power(segs), segs * 2 - 2 ** (power(segs) + 1));
  for (const q of chars) cmap.u16(q.c);
  cmap.u16(0xffff, 0);
  for (const q of chars) cmap.u16(q.c);
  cmap.u16(0xffff);
  for (const q of chars) cmap.u16(q.g - q.c);
  cmap.u16(1);
  for (let i = 0; i < segs; i++) cmap.u16(0);

  const ascent = Math.round(CAP * 1.32), descent = Math.round(CAP * 0.34);
  const head = new Bytes().u32(0x10000, 0x10000, 0, 0x5f0f3cf5).u16(0x000b, EM).u32(0, 0, 0, 0).u16(xMin, yMin, xMax, yMax, weight >= 700 ? 1 : 0, 8, 2, 1, 0);
  const hhea = new Bytes().u32(0x10000).u16(ascent, -descent, 0, widest, 0, 0, xMax, 1, 0, 0, 0, 0, 0, 0, 0, shapes.length);
  const maxp = new Bytes().u32(0x10000).u16(shapes.length, maxPoints, maxContours, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0);
  const os2 = new Bytes().u16(4, Math.round(CAP * 0.72), weight, 5, 0, 1300, 1200, 0, 300, 1300, 1200, 0, 700, 100, 500, 0).u8(0, 0, 0, 0, 0, 0, 0, 0, 0, 0).u32(1, 0, 0, 0).tag("MOVB").u16(weight >= 700 ? 0x20 : 0x40, 0x20, 0xffff, ascent, -descent, 0, ascent, descent).u32(1, 0).u16(CAP, CAP, 0, 32, 1);
  const label = [FACE, weight >= 700 ? "Bold" : "Regular", `${FACE} ${weight}`, `${FACE} ${weight}`, "1.0", `MOVBattleBlock-${weight}`], name = new Bytes().u16(0, label.length, 6 + label.length * 12), text = new Bytes();
  label.forEach((s, i) => { const from = text.length; for (const c of s) text.u16(c.charCodeAt(0)); name.u16(3, 1, 0x409, i + 1, text.length - from, from); });
  name.add(text);
  const post = new Bytes().u32(0x30000, 0).u16(-200, 100).u32(0, 0, 0, 0, 0);
  const pairs = Object.entries(PAIRS).map(([p, k]) => ({ a: at.get(p[0])!, b: at.get(p[1])!, k: Math.round((k / 100) * CAP) })).sort((a, b) => a.a - b.a || a.b - b.b), n = pairs.length;
  const kern = new Bytes().u16(0, 1, 0, 14 + n * 6, 1, n, 2 ** power(n) * 6, power(n), (n - 2 ** power(n)) * 6);
  for (const q of pairs) kern.u16(q.a, q.b, q.k);

  const tables: Array<[string, Bytes]> = [["OS/2", os2], ["cmap", cmap], ["glyf", glyf], ["head", head], ["hhea", hhea], ["hmtx", hmtx], ["kern", kern], ["loca", loca], ["maxp", maxp], ["name", name], ["post", post]];
  const count = tables.length, file = new Bytes().u32(0x10000).u16(count, 2 ** power(count) * 16, power(count), count * 16 - 2 ** power(count) * 16), body = new Bytes();
  for (const [tag, table] of tables) { file.tag(tag).u32(table.sum(), 12 + count * 16 + body.length, table.length); body.add(table).pad(); }
  return file.add(body).bytes().buffer as ArrayBuffer;
}

let made: Promise<boolean> | null = null;
/** Cuts the face and hands it to the page; false where the page has no fonts of its own (a worker) or will not take it */
export function loadTypeface(): Promise<boolean> {
  return (made ??= (async () => {
    if (typeof FontFace === "undefined" || typeof document === "undefined" || !document.fonts) return false;
    try {
      for (const [weight, v, t] of [[500, 0.185, 0.15], [800, 0.262, 0.212]]) {
        const face = new FontFace(FACE, build(weight, v, t), { weight: String(weight) });
        document.fonts.add(await face.load());
      }
      return true;
    } catch (e) { console.warn("typeface:", e); return false; }
  })());
}
