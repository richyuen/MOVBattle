// The painted panel round the back of a set (set.ts `backdrop`), as a scene painter lays one in: a sky lit from where the lamp stands, heaped
// clouds with light on their shoulders and shade under them, then the land in bands, each farther one paler and bluer than the one before it, with
// fields, hedges and trees on it that shrink with the distance and mist lying in the dips between. It is the farthest thing in the picture and is
// painted to stay there: nothing on it is as dark or as strong as what stands on the table.
//
// A map gives the recipe (BackdropPainting) and may paint more on top, on a sheet 2048 by 512 whatever the canvas's own size.

import type { Scene } from "@babylonjs/core/scene";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { hash } from "./hash";

export interface BackdropPainting {
  /** sky from the top of the panel to the horizon */
  skyTop: string;
  skyLow: string;
  /** the hill bands, far to near (empty for none) */
  hills: string[];
  cloud: string;
  /** how many clouds across the panel */
  clouds: number;
  /** a flat sea in place of the nearest hills, its colour */
  sea?: string;
  /** small extras: "trees" on the land, "castle", "moon", "stars" */
  extras?: string[];
}

/** What a painted backdrop says of itself: its sky at the top of its middle */
export interface PaintedSky { skyTop: readonly [number, number, number] }

/** The sheet a map paints on, and how many pixels of the canvas each of its units gets */
const SHEET = { w: 2048, h: 512, px: 2 };

type RGB = readonly [number, number, number];
const read = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1): string => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
const luma = (c: RGB): number => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
/** The colour with its strength cut to s of what it was */
const mute = (c: RGB, s: number): RGB => { const l = luma(c) * 255; return mix([l, l, l], c, s); };

const sheet = (w: number, h: number): CanvasRenderingContext2D => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  return canvas.getContext("2d")!;
};

/** One ball of cloud, or one round tree top, lit from the upper right: drawn once and stamped many times over */
function ball(size: number, lit: RGB, body: RGB, shade: RGB, soft: number): CanvasImageSource {
  const c = sheet(size, size), r = size / 2;
  const g = c.createRadialGradient(r * 1.34, r * 0.6, r * 0.05, r * 1.02, r * 0.96, r * 1.02);
  g.addColorStop(0, css(lit));
  g.addColorStop(0.42, css(mix(lit, body, 0.55)));
  g.addColorStop(0.72, css(mix(body, shade, 0.45)));
  g.addColorStop(1, css(shade));
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  // its edge fades out over the last `soft` of the radius
  c.globalCompositeOperation = "destination-in";
  const m = c.createRadialGradient(r, r, 0, r, r, r);
  m.addColorStop(0, "#000");
  m.addColorStop(1 - soft, "#000");
  m.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = m;
  c.fillRect(0, 0, size, size);
  return c.canvas;
}

/** A heap of cloud `wide` across on a sheet of its own: balls piled highest near its middle, the far ones first, its foot thinned into the air */
function cloud(wide: number, seed: number, puff: CanvasImageSource): HTMLCanvasElement {
  const tall = wide * (0.36 + hash(seed, 71) * 0.18), px = SHEET.px, pad = wide * 0.1, over = wide * 0.16;
  const c = sheet((wide + pad * 2) * px, (over + tall + pad) * px);
  c.scale(px, px);
  const lean = 0.35 + hash(seed, 72) * 0.3, floor = over + tall;
  // how high the heap stands at u across it: a tall head off to one side and a shoulder on the other
  const head = (u: number) => Math.max(0, 1 - ((u - lean) / 0.42) ** 2) * 0.95 + Math.max(0, 1 - ((u - (1.08 - lean)) / 0.34) ** 2) * 0.55 + 0.12;
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const n = 7 + r * 3;
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5 + (hash(seed * 13 + k, 73 + r) - 0.5) * 0.9) / n, top = Math.min(1, head(u)) * (1 - r / rows);
      const size = wide * (0.09 + 0.12 * Math.sqrt(Math.max(0, 1 - Math.abs(u - 0.5) * 1.8))) * (0.75 + hash(seed * 7 + k, 91 + r) * 0.6) * (1.15 - r * 0.09);
      const x = pad + u * wide, y = floor - top * tall * 0.86 - size * 0.22;
      c.drawImage(puff, x - size / 2, y - size / 2, size, size);
    }
  }
  // the foot: flat, and gone into the haze
  c.globalCompositeOperation = "destination-out";
  const f = c.createLinearGradient(0, floor - tall * 0.34, 0, floor + pad * 0.2);
  f.addColorStop(0, "rgba(0,0,0,0)");
  f.addColorStop(0.75, "rgba(0,0,0,0.72)");
  f.addColorStop(1, "rgba(0,0,0,1)");
  c.fillStyle = f;
  c.fillRect(0, floor - tall * 0.34, wide + pad * 2, tall);
  return c.canvas;
}

/** Paints a backdrop: see the head of this file */
export function paintBackdrop(scene: Scene, name: string, look: BackdropPainting): DynamicTexture {
  const { w, h, px } = SHEET;
  const tex = new DynamicTexture(name, { width: w * px, height: h * px }, scene, true);
  const ctx = tex.getContext() as CanvasRenderingContext2D;
  ctx.setTransform(px, 0, 0, px, 0, 0);
  const top = read(look.skyTop), low = read(look.skyLow), night = luma(low) < 0.35, moon = look.extras?.includes("moon") ?? false;
  // where the light comes from: the lamp stands behind the panel's right half (the moon where the night sets have it)
  const sunX = w * (moon ? 0.62 : 0.715), sunY = h * (moon ? 0.22 : 0.3);
  const glow: RGB = night ? mix(low, [170, 190, 255], 0.22) : mix(low, [255, 236, 200], 0.62);
  /** the air between: what the far land fades into */
  const air: RGB = night ? mix(low, top, 0.25) : mix(mix(low, [255, 240, 214], 0.28), top, 0.14);

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, css(mix(top, [20, 40, 110], night ? 0 : 0.1)));
  sky.addColorStop(0.4, css(mix(top, low, 0.4)));
  sky.addColorStop(0.78, css(low));
  sky.addColorStop(1, css(glow));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // the light in it
  const halo = (r: number, a: number, c: RGB) => {
    const g = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, r);
    g.addColorStop(0, css(c, a));
    g.addColorStop(0.35, css(c, a * 0.45));
    g.addColorStop(1, css(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(sunX - r, sunY - r, r * 2, r * 2);
  };
  const glows: Array<[number, number, RGB]> = night ? (moon ? [[330, 0.32, [120, 140, 230]], [120, 0.4, [220, 220, 255]]] : []) : [[620, 0.5, [255, 238, 205]], [230, 0.45, [255, 250, 232]]];
  for (const g of glows) halo(...g);
  // the colour that leaves at the top of the panel's middle, for the moulding there (set.ts `backdrop`): to read it off the canvas is to wait for the card to have painted it
  tex.metadata = { skyTop: glows.reduce((c, [r, a, tone]) => {
    const t = Math.min(1, Math.hypot(w / 2 - sunX, sunY) / r);
    return mix(c, tone, t < 0.35 ? a * (1 - (0.55 * t) / 0.35) : (a * 0.45 * (1 - t)) / 0.65);
  }, mix(top, [20, 40, 110], night ? 0 : 0.1)) } satisfies PaintedSky;
  // long soft strokes of the brush across it, most of them low
  for (let k = 0; k < 420; k++) {
    const x = hash(k, 301) * w, y = h * 0.78 * Math.sqrt(hash(k, 302)), len = 60 + hash(k, 303) * 240, thick = 2 + hash(k, 305) * 9;
    ctx.strokeStyle = css(hash(k, 306) > 0.45 ? mix(glow, [255, 255, 255], night ? 0 : 0.5) : mix(top, low, 0.3), 0.025 + hash(k, 304) * 0.045);
    ctx.lineWidth = thick;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.quadraticCurveTo(x, y - thick * 0.6, x + len / 2, y + (hash(k, 307) - 0.5) * 8); ctx.stroke();
  }
  if (look.extras?.includes("stars")) {
    for (let k = 0; k < 240; k++) {
      const x = hash(k, 311) * w, y = hash(k, 312) ** 1.4 * h * 0.62, r = 0.5 + hash(k, 313) ** 3 * 2.4, a = 0.35 + hash(k, 314) * 0.65;
      const c: RGB = hash(k, 315) > 0.7 ? [255, 226, 180] : [226, 234, 255];
      if (r > 1.6) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
        g.addColorStop(0, css(c, 0.45)); g.addColorStop(1, css(c, 0));
        ctx.fillStyle = g; ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
      }
      ctx.fillStyle = css(c, a);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (moon) {
    const m = sheet(100 * px, 100 * px);
    m.scale(px, px);
    const g = m.createRadialGradient(40, 60, 4, 50, 50, 48);
    g.addColorStop(0, "rgb(255,250,226)"); g.addColorStop(1, "rgb(250,222,150)");
    m.fillStyle = g;
    m.beginPath(); m.arc(50, 50, 46, 0, Math.PI * 2); m.fill();
    m.globalCompositeOperation = "destination-out";
    m.beginPath(); m.arc(70, 40, 40, 0, Math.PI * 2); m.fill();
    ctx.drawImage(m.canvas, sunX - 50, sunY - 50, 100, 100);
  }

  // clouds: a row of small ones far off along the horizon, then the great ones over them
  if (look.clouds > 0) {
    const c = read(look.cloud);
    const lit: RGB = night ? mix(c, [150, 165, 240], 0.45) : mix(c, [255, 250, 236], 0.5), body = night ? c : mix(c, low, 0.12);
    const shade: RGB = night ? mix(c, top, 0.55) : mix(mix(top, [150, 150, 205], 0.45), [255, 255, 255], 0.42);
    const puff = ball(160, lit, body, shade, 0.12), far = ball(96, mix(lit, air, 0.45), mix(body, air, 0.5), mix(shade, air, 0.45), 0.2);
    const n = look.clouds;
    const lay = (count: number, seed: number, wide: [number, number], y: [number, number], b: CanvasImageSource, a: number) => {
      for (let k = 0; k < count; k++) {
        const size = wide[0] + hash(k, seed) * (wide[1] - wide[0]);
        const img = cloud(size, seed + k * 3, b), iw = img.width / px, ih = img.height / px;
        const cx = ((k + 0.5) / count) * w + (hash(k, seed + 1) - 0.5) * (w / count) * 0.7, base = h * (y[0] + hash(k, seed + 2) * (y[1] - y[0]));
        if (moon && Math.abs(cx - sunX) < size * 0.6 + 60) continue; // the moon rides clear
        ctx.globalAlpha = a;
        ctx.drawImage(img, cx - iw / 2, base - ih * 0.92, iw, ih);
      }
      ctx.globalAlpha = 1;
    };
    lay(n + 5, 321, [90, 190], [0.56, 0.62], far, 0.8);
    lay(n, 341, [220, 380], [0.38, 0.52], puff, 1);
  }

  // the haze along the horizon, that everything after stands in front of
  const mist = (y0: number, y1: number, c: RGB, a: number) => {
    const g = ctx.createLinearGradient(0, h * y0, 0, h * y1);
    g.addColorStop(0, css(c, 0)); g.addColorStop(1, css(c, a));
    ctx.fillStyle = g; ctx.fillRect(0, h * y0, w, h * (1 - y0));
  };
  mist(0.4, 0.66, night ? air : glow, night ? 0.4 : 0.62);

  // the land
  const bands = look.hills.length, pale = bands > 0 && luma(read(look.hills[bands - 1])) > 0.62, trees = look.extras?.includes("trees") ?? false;
  if (bands > 0 && !night) peaks(ctx, { at: 0.64, foot: 0.72, tall: 0.17, count: 17, seed: 0, shade: mix(air, mix(top, [90, 110, 170], 0.5), 0.3), lit: mix(air, [255, 255, 255], 0.35) });
  look.hills.forEach((hex, b) => {
    const near = bands > 1 ? b / (bands - 1) : 0.6; // 0 the farthest band, 1 the nearest
    const base = h * (0.615 + (b / Math.max(1, bands)) * 0.235), amp = h * (0.07 - b * 0.01), ph = b * 1.7 + bands;
    const ridge = (x: number) => base - amp * (0.55 * Math.sin((x / w) * Math.PI * (3 + b) + ph) + 0.3 * Math.sin((x / w) * Math.PI * (7 + b * 2) + ph * 2.1) + 0.15 * Math.sin((x / w) * Math.PI * (17 + b * 5) + ph * 3.7));
    const c = mix(mute(read(hex), night ? 1 : 0.8), air, night ? 0.3 * (1 - near) : 0.6 - 0.32 * near);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) ctx.lineTo(x, ridge(x));
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.clip();
    // light along its shoulder, its foot going down into the mist of the next dip
    const g = ctx.createLinearGradient(0, base - amp * 1.1, 0, Math.min(h, base + h * 0.2));
    g.addColorStop(0, css(mix(c, night ? [150, 165, 235] : [255, 248, 214], night ? 0.12 : 0.3)));
    g.addColorStop(0.35, css(c));
    g.addColorStop(1, css(mix(c, air, b === bands - 1 ? 0.12 : 0.5)));
    ctx.fillStyle = g;
    ctx.fillRect(0, base - amp * 1.2, w, h);
    if (!night) fields(ctx, ridge, h, w, b, near, c, pale);
    ctx.restore();
    if (trees) wood(ctx, ridge, w, b, near, c, air, pale, night);
    if (b === Math.max(0, bands - 2) && look.extras?.includes("castle")) castle(ctx, w * 0.3, ridge(w * 0.3) + 8, mix(night ? [40, 46, 92] : [196, 178, 160], air, 0.3), night);
  });

  if (look.sea) sea(ctx, w, h, mute(read(look.sea), 0.86), air, sunX);
  tex.update();
  tex.wrapU = Texture.CLAMP_ADDRESSMODE;
  tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  return tex;
}

/** One range of mountains: where its feet go into the mist (.foot) and its peaks start from (.at), as shares of the sheet's height, and its two tones */
export interface Peaks { at: number; foot: number; tall: number; count: number; seed: number; shade: RGB; lit: RGB; snow?: { lit: RGB; shade: RGB }; mist?: RGB }

/** A range of mountains lit from the right: each peak a bright side and a dark one parted by a crooked crest, snow lying down to a ragged line */
export function peaks(ctx: CanvasRenderingContext2D, o: Peaks): void {
  const { w, h } = SHEET, foot = h * o.foot;
  for (let k = 0; k < o.count; k++) {
    const q = k + o.seed * 100, x = ((k + 0.5) / o.count) * w + (hash(q, 361) - 0.5) * (w / o.count) * 0.8;
    const tall = h * o.tall * (0.35 + 0.65 * hash(q, 362)) * (0.7 + 0.3 * Math.sin(k * 0.9 + o.seed)), y = h * o.at - tall, half = tall * (1.3 + hash(q, 363) * 0.9);
    const down = foot - y, n = 7;
    /** the crest, and the two flanks, from the top down: x at share t of the way */
    const crest = (t: number, j: number) => x + (hash(q * 9 + j, 364) - 0.6) * half * 0.34 * t;
    const left = (t: number, j: number) => x - half * t * (0.92 + 0.16 * hash(q * 5 + j, 365)), right = (t: number, j: number) => x + half * t * (0.92 + 0.16 * hash(q * 5 + j, 366));
    const side = (of: (t: number, j: number) => number, to: number, tone: string) => {
      ctx.fillStyle = tone;
      ctx.beginPath(); ctx.moveTo(x, y);
      const m = Math.max(2, Math.round(n * to));
      for (let j = 1; j <= m; j++) ctx.lineTo(of((j / m) * to, j), y + down * (j / m) * to);
      // back up the crest; where the snow ends, by a ragged line
      if (to < 1) for (let j = 1; j < 5; j++) { const u = j / 5, ex = of(to, m), cx = crest(to, m); ctx.lineTo(ex + (cx - ex) * u, y + down * (to + (j % 2 ? 0.07 : -0.05) + (hash(q * 3 + j, 367) - 0.5) * 0.05)); }
      for (let j = m; j >= 1; j--) ctx.lineTo(crest((j / m) * to, j), y + down * (j / m) * to);
      ctx.closePath(); ctx.fill();
    };
    side(left, 1, css(o.shade)); side(right, 1, css(mix(o.shade, o.lit, 0.62)));
    if (o.snow) { side(left, 0.4, css(o.snow.shade)); side(right, 0.46, css(o.snow.lit)); }
  }
  if (o.mist) {
    const g = ctx.createLinearGradient(0, h * (o.at - o.tall * 0.35), 0, foot);
    g.addColorStop(0, css(o.mist, 0)); g.addColorStop(1, css(o.mist, 0.85));
    ctx.fillStyle = g; ctx.fillRect(0, h * (o.at - o.tall * 0.35), w, foot - h * (o.at - o.tall * 0.35) + 1);
  }
}

/** A flat-topped mesa standing on y1, lit from the right: rock in beds, each a little lighter or darker, its left side in shade, its foot in the haze */
export function mesa(ctx: CanvasRenderingContext2D, x: number, y0: number, y1: number, wide: number, rock: string, air: string, far: number, seed: number): void {
  const c = mix(read(rock), read(air), far), tall = y1 - y0;
  const edge = (t: number, s: number) => x + s * wide * (0.4 + 0.05 * hash(seed + Math.round(t * 9), s > 0 ? 381 : 382) + (t < 0.45 ? t * 0.1 : 0.045 + (t - 0.45) * 0.42));
  ctx.save();
  ctx.beginPath();
  for (let j = 0; j <= 14; j++) ctx.lineTo(edge(j / 14, 1), y0 + tall * (j / 14));
  for (let j = 14; j >= 0; j--) ctx.lineTo(edge(j / 14, -1), y0 + tall * (j / 14));
  ctx.closePath(); ctx.clip();
  const g = ctx.createLinearGradient(x - wide * 0.55, 0, x + wide * 0.55, 0);
  g.addColorStop(0, css(mix(c, [110, 62, 90], 0.42))); g.addColorStop(0.45, css(c)); g.addColorStop(1, css(mix(c, [255, 214, 150], 0.42)));
  ctx.fillStyle = g;
  ctx.fillRect(x - wide, y0, wide * 2, tall);
  // its beds, and gullies cut down through them
  for (let j = 0; j < 9; j++) {
    const y = y0 + tall * ((j + hash(seed + j, 383) * 0.7) / 9), t = 1.5 + hash(seed + j, 384) * tall * 0.05;
    ctx.fillStyle = j % 3 === 1 ? "rgba(255,226,176,0.3)" : "rgba(110,42,40,0.16)";
    ctx.beginPath(); ctx.moveTo(x - wide, y);
    for (let i = -8; i <= 8; i++) ctx.lineTo(x + (i / 8) * wide, y + Math.sin(i * 1.3 + seed + j) * 1.6);
    ctx.lineTo(x + wide, y + t); ctx.lineTo(x - wide, y + t); ctx.closePath(); ctx.fill();
  }
  for (let j = 0; j < 8; j++) {
    const gx = x + (hash(seed + j, 385) - 0.5) * wide * 0.85, gw = 2 + hash(seed + j, 386) * 5;
    ctx.fillStyle = "rgba(96,44,58,0.2)";
    ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx + gw, y0 + tall * 0.5); ctx.lineTo(gx + (gx - x) * 0.35 + gw * 1.6, y1); ctx.lineTo(gx + (gx - x) * 0.35 - gw, y1); ctx.closePath(); ctx.fill();
  }
  const m = ctx.createLinearGradient(0, y0 + tall * 0.4, 0, y1);
  m.addColorStop(0, css(read(air), 0)); m.addColorStop(1, css(read(air), 0.55));
  ctx.fillStyle = m; ctx.fillRect(x - wide, y0, wide * 2, tall);
  ctx.restore();
}

/** Fields on a band: broad strips a shade off its colour lying along the slope, with hedges between them, foreshortened by how far off it is */
function fields(ctx: CanvasRenderingContext2D, ridge: (x: number) => number, h: number, w: number, b: number, near: number, c: RGB, pale: boolean): void {
  const n = 26 - b * 5;
  for (let k = 0; k < n; k++) {
    const x = hash(k + b * 50, 371) * w, down = (0.02 + 0.13 * hash(k + b * 50, 372)) * h * (0.6 + near * 0.6), y = ridge(x) + down;
    const long = 60 + hash(k + b * 50, 373) * 130 * (0.6 + near * 0.7), thick = (5 + 12 * hash(k + b * 50, 374)) * (0.5 + near * 0.9), tilt = (ridge(x + 30) - ridge(x - 30)) / 60;
    const t = hash(k + b * 50, 375);
    const tone: RGB = pale ? mix(c, t > 0.5 ? [255, 255, 255] : [150, 180, 220], 0.35) : t > 0.66 ? mix(c, [240, 214, 130], 0.4) : t > 0.33 ? mix(c, [255, 255, 235], 0.16) : mix(c, [50, 90, 70], 0.2);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.atan(tilt) * 0.8);
    ctx.fillStyle = css(tone, 0.5);
    ctx.beginPath(); ctx.ellipse(0, 0, long, thick, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

/** Trees on a band: clumps standing along its shoulder and a scatter down its slope, each lit on its right side */
function wood(ctx: CanvasRenderingContext2D, ridge: (x: number) => number, w: number, b: number, near: number, c: RGB, air: RGB, pale: boolean, night: boolean): void {
  const dark: RGB = night ? mix(c, [6, 10, 30], 0.55) : pale ? mix([70, 118, 128], air, 0.5 - 0.25 * near) : mix(mix(c, [44, 88, 66], 0.5), air, 0.18 * (1 - near));
  const lit: RGB = night ? mix(dark, [120, 135, 210], 0.22) : pale ? [250, 253, 255] : mix(dark, [250, 236, 160], 0.42);
  const top = ball(48, lit, mix(lit, dark, 0.62), dark, 0.06), trunk = css(mix(dark, [70, 46, 34], night ? 0 : 0.6));
  const one = (x: number, y: number, s: number, kind: number) => {
    if (pale || (night && kind > 0.4)) {
      // a fir: three tiers, snow on the lit side
      for (let j = 0; j < 3; j++) {
        const y1 = y - s * (0.25 + j * 0.62), half = s * (0.62 - j * 0.15);
        ctx.fillStyle = css(mix(dark, lit, 0.08 * j));
        ctx.beginPath(); ctx.moveTo(x - half, y1); ctx.lineTo(x, y1 - s * 1.02); ctx.lineTo(x + half, y1); ctx.closePath(); ctx.fill();
        if (pale) { ctx.fillStyle = css(lit, 0.75); ctx.beginPath(); ctx.moveTo(x + half * 0.1, y1 - s * 0.1); ctx.lineTo(x, y1 - s * 1.02); ctx.lineTo(x + half, y1); ctx.closePath(); ctx.fill(); }
      }
      return;
    }
    ctx.fillStyle = trunk;
    ctx.fillRect(x - s * 0.07, y - s * 0.7, s * 0.14, s * 0.75);
    if (kind > 0.72) ctx.drawImage(top, x - s * 0.42, y - s * 2.35, s * 0.84, s * 2); // a poplar
    else ctx.drawImage(top, x - s * 0.8, y - s * 1.95, s * 1.6, s * 1.55);
  };
  const size = 4.5 + near * 9, clumps = 15 - b * 2;
  for (let k = 0; k < clumps; k++) {
    const cx = hash(k + b * 40, 331) * w, n = 2 + Math.floor(hash(k + b * 40, 332) * 6);
    for (let j = 0; j < n; j++) {
      const x = cx + (j - n / 2) * size * (0.9 + hash(k * 11 + j, 333) * 0.9), y = ridge(x) + 2 + hash(k * 7 + j, 334) * size * 0.8;
      one(x, y, size * (0.7 + hash(k * 5 + j, 335) * 0.7), hash(k + b * 7, 336));
    }
  }
  for (let k = 0; k < 22; k++) {
    const x = hash(k + b * 60, 337) * w, d = hash(k + b * 60, 338);
    one(x, ridge(x) + 6 + d * 34 * (0.5 + near), size * (0.6 + d * 0.8), hash(k + b * 60, 339));
  }
}

function castle(ctx: CanvasRenderingContext2D, x: number, y: number, c: RGB, night: boolean): void {
  const lit = mix(c, night ? [150, 165, 240] : [255, 246, 220], night ? 0.18 : 0.45), dark = mix(c, [60, 60, 110], 0.3);
  const tower = (dx: number, wide: number, tall: number) => {
    const g = ctx.createLinearGradient(x + dx, 0, x + dx + wide, 0);
    g.addColorStop(0, css(dark)); g.addColorStop(1, css(lit));
    ctx.fillStyle = g;
    ctx.fillRect(x + dx, y - tall, wide, tall);
    ctx.fillStyle = css(night ? dark : mix([196, 92, 72], c, 0.45));
    ctx.beginPath(); ctx.moveTo(x + dx - 3, y - tall); ctx.lineTo(x + dx + wide / 2, y - tall - wide * 1.5); ctx.lineTo(x + dx + wide + 3, y - tall); ctx.closePath(); ctx.fill();
  };
  ctx.fillStyle = css(c);
  ctx.fillRect(x - 38, y - 42, 76, 42);
  for (let k = -38; k < 38; k += 12) ctx.fillRect(x + k, y - 48, 7, 7);
  tower(-48, 15, 66); tower(34, 15, 66); tower(-12, 22, 82);
  if (night) { ctx.fillStyle = "rgba(255,206,110,0.9)"; for (const [dx, dy] of [[-42, 50], [40, 52], [-2, 66], [3, 30], [-24, 26]]) ctx.fillRect(x + dx, y - dy, 3, 5); }
}

/** A flat sea to the horizon: pale at its far line, deeper toward the table, the light's path on it, a few sails */
function sea(ctx: CanvasRenderingContext2D, w: number, h: number, c: RGB, air: RGB, sunX: number): void {
  const top = h * 0.72;
  const g = ctx.createLinearGradient(0, top, 0, h);
  g.addColorStop(0, css(mix(c, air, 0.62)));
  g.addColorStop(0.3, css(mix(c, air, 0.25)));
  g.addColorStop(1, css(mix(c, [10, 70, 110], 0.28)));
  ctx.fillStyle = g;
  ctx.fillRect(0, top, w, h - top);
  for (let k = 0; k < 420; k++) {
    const d = hash(k, 342) ** 1.6, y = top + 2 + d * (h - top), spread = 60 + d * 420, onPath = k % 3 === 0;
    const x = onPath ? sunX + (hash(k, 341) - 0.5) * spread * 1.4 : hash(k, 341) * w, long = 5 + d * 34;
    ctx.strokeStyle = onPath ? css([255, 248, 222], 0.5) : css(mix(c, hash(k, 343) > 0.5 ? [255, 255, 255] : [10, 80, 120], 0.5), 0.28);
    ctx.lineWidth = 0.8 + d * 2.2;
    ctx.beginPath(); ctx.moveTo(x - long / 2, y); ctx.quadraticCurveTo(x, y - d * 3, x + long / 2, y); ctx.stroke();
  }
  for (let k = 0; k < 7; k++) {
    const x = ((k + 0.3 + hash(k, 351) * 0.5) / 7) * w, y = top + 5 + hash(k, 352) * 14, s = 7 + hash(k, 353) * 8;
    ctx.fillStyle = css(mix([255, 252, 240], air, 0.15));
    ctx.beginPath(); ctx.moveTo(x, y - s * 1.7); ctx.quadraticCurveTo(x + s * 0.9, y - s * 0.7, x + s * 0.8, y - 2); ctx.lineTo(x, y - 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 1.5, y - s * 1.35); ctx.lineTo(x - s * 0.55, y - 2); ctx.lineTo(x - 1.5, y - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = css(mix([120, 78, 52], air, 0.3));
    ctx.beginPath(); ctx.moveTo(x - s * 0.7, y - 1.5); ctx.lineTo(x + s * 0.95, y - 1.5); ctx.lineTo(x + s * 0.6, y + 2); ctx.lineTo(x - s * 0.45, y + 2); ctx.closePath(); ctx.fill();
  }
}
