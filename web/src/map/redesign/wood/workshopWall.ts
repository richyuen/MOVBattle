// What stands behind and above the painted backdrop: the workshop itself, far out of focus. Shelves of paint pots and half-made toys, tools on their
// pegs, lamps on long cords, the tall window the mirrored room has (render/studio.ts) in the same place, all in the map's own wall colours and laid
// thinly over them, so the eye stays on the table. One small painting a map, wrapped round the room's sphere (set.ts room()).

import { DynamicTexture, Texture, type Color3, type Scene } from "@babylonjs/core";
import { hash } from "./hash";

const W = 1024, H = 512, PAST = 16;
/** How much of the wall's own colour lies over what stands before it, and the window's bearing from the lamp's (degrees; studio.ts WINDOW) */
const AIR = 0.36, WINDOW_TURN = 158;
const POTS = ["#c8372a", "#2f62b8", "#e0a52e", "#4d8a3c", "#e9dfc8", "#7a4aa0", "#d9702a", "#2f8f93", "#b98a56", "#f2ead6"];

export interface WallLook { wallTop: Color3; wallLow: Color3; /** toward the lamp, degrees round from +x to +z */ lampBearing: number; lamp: Color3; window: Color3 }

const css = (r: number, g: number, b: number, a = 1): string => `rgba(${[r, g, b].map((v) => Math.round(255 * Math.min(1, Math.max(0, v)))).join(",")},${a})`;

export function workshopWall(name: string, scene: Scene, look: WallLook): Texture {
  const tex = new DynamicTexture(name, { width: W, height: H }, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  const up = (degrees: number): number => (H * (90 - degrees)) / 180, long = (degrees: number): number => (W * degrees) / 360, tall = (degrees: number): number => (H * degrees) / 180;
  // the wall, paler toward the foot
  const wall = (degrees: number): [number, number, number] => {
    const t = Math.min(1, Math.max(0, Math.sin((degrees * Math.PI) / 180) * 1.5)), a = look.wallLow, b = look.wallTop;
    return [a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t];
  };
  for (let y = 0; y < H; y++) { ctx.fillStyle = css(...wall(90 - (180 * (y + 0.5)) / H)); ctx.fillRect(0, y, W, 1); }

  // Each layer is painted sharp, a little past the picture's two ends so the blur meets itself there, and put out of focus as it is laid on: with every
  // pot and peg blurred by itself, a wall was over a thousand blurs
  const layer = document.createElement("canvas");
  layer.width = W + PAST * 2;
  layer.height = H;
  const c = layer.getContext("2d")!;
  const lay = (blur: number, alpha: number): void => {
    ctx.globalAlpha = alpha;
    ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(layer, -PAST, 0);
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    c.clearRect(0, 0, W + PAST * 2, H);
  };
  /** Draws round a bearing, in degrees to the right and up; whatever hangs over the picture's edge comes in at the other */
  const round = (bearing: number, draw: () => void): void => {
    const x = (((-bearing / 360) % 1) + 1) % 1;
    for (const k of [-1, 0, 1]) { c.save(); c.translate((x + k) * W + PAST, 0); draw(); c.restore(); }
  };
  const bar = (x: number, y: number, w: number, h: number, fill: string): void => { c.fillStyle = fill; c.fillRect(long(x), up(y + h), long(w), tall(h)); };
  const disc = (x: number, y: number, r: number, fill: string | CanvasGradient): void => { c.fillStyle = fill; c.beginPath(); c.ellipse(long(x), up(y), long(r), tall(r), 0, 0, Math.PI * 2); c.fill(); };
  const bright = (look.wallTop.r + look.wallTop.g + look.wallTop.b) / 3, wood = bright > 0.3 ? "#8a5c33" : "#4a321f", iron = bright > 0.3 ? "#4f5a66" : "#262c36", shade = (k: number): string => css(look.wallTop.r * k, look.wallTop.g * k, look.wallTop.b * k), back = shade(0.68), board = shade(0.84);

  // a stand of shelves from the floor up, its pots and toys on it
  const stand = (bearing: number, wide: number, rows: number[], seed: number): void => round(bearing, () => {
    const x0 = -wide / 2, top = rows[rows.length - 1] + 11;
    bar(x0, -4, wide, top + 4, back);
    for (const x of [x0 - 0.8, x0 + wide / 2 - 0.5, x0 + wide - 0.4]) bar(x, -4, 1.2, top + 4, wood);
    bar(x0 - 1.4, top, wide + 2.8, 1.5, wood);
    rows.forEach((y, row) => {
      bar(x0, y - 1.5, wide, 1.5, wood);
      for (let x = x0 + 1.4, k = 0; x < x0 + wide - 5; k++) {
        const q = seed + row * 31 + k, w = 3.2 + hash(q, 1) * 3.2, h = 4 + hash(q, 2) * 4.4, kind = hash(q, 3), dye = POTS[Math.floor(hash(q, 4) * POTS.length)];
        if (hash(q, 9) < 0.14) { x += w; continue; }
        if (kind < 0.46) { bar(x, y, w, h * 0.82, dye); bar(x - 0.2, y + h * 0.82, w + 0.4, 0.8, "#dfe2e4"); bar(x + w * 0.2, y + h * 0.25, w * 0.6, h * 0.3, "#f1e6cc"); }
        else if (kind < 0.62) { bar(x + w * 0.18, y, w * 0.64, h * 0.5, "#e4d4b0"); for (let i = 0; i < 4; i++) bar(x + w * (0.22 + i * 0.16), y + h * 0.5, 0.45, 2 + hash(q, 6 + i) * 2.4, i % 2 ? dye : wood); }
        else if (kind < 0.82) { disc(x + w / 2, y + w * 0.5, w * 0.5, dye); disc(x + w / 2, y + w * 1.24, w * 0.34, "#e4bc84"); disc(x + w / 2, y + w * 1.5, w * 0.36, dye); }
        else { bar(x, y, w, h * 0.6, "#e4bc84"); c.fillStyle = dye; c.beginPath(); c.moveTo(long(x - 0.6), up(y + h * 0.6)); c.lineTo(long(x + w / 2), up(y + h * 1.05)); c.lineTo(long(x + w + 0.6), up(y + h * 0.6)); c.fill(); }
        x += w + 0.7 + hash(q, 5) * 1.8;
      }
    });
  });
  // tools on a board of pegs over a bench with its vice, tins and offcuts
  const tools = (bearing: number, wide: number, foot: number, seed: number): void => round(bearing, () => {
    const x0 = -wide / 2, y = foot + 25;
    bar(x0, foot, wide, 27, board); bar(x0 - 0.7, foot - 0.8, wide + 1.4, 1.2, wood); bar(x0 - 0.7, foot + 26.6, wide + 1.4, 1.2, wood);
    for (let x = x0 + 2.4, k = 0; x < x0 + wide - 4; k++) {
      const kind = (seed + k) % 5;
      if (kind === 0) { bar(x + 1.6, y - 17, 1.5, 17, wood); bar(x - 0.6, y - 4.4, 6, 4.4, iron); x += 7.6; }
      else if (kind === 1 && x < x0 + wide - 17) { c.fillStyle = "#d3d9de"; c.beginPath(); c.moveTo(long(x), up(y - 5)); c.lineTo(long(x + 12), up(y - 1.6)); c.lineTo(long(x + 12), up(y - 9.6)); c.fill(); bar(x + 11.4, y - 11, 4, 10.4, wood); x += 17.4; }
      else if (kind === 2) { for (const i of [0, 1, 2]) { bar(x + i * 2.8, y - 6.4, 1.9, 6.4, POTS[(seed + k + i) % 7]); bar(x + i * 2.8 + 0.6, y - 17, 0.7, 10.6, "#d3d9de"); } x += 9.4; }
      else if (kind === 3) { bar(x, y - 16, 1.6, 16, iron); bar(x, y - 16, 8, 1.6, iron); bar(x, y - 1.6, 8, 1.6, iron); bar(x + 6.4, y - 14.4, 1, 9, wood); x += 10.6; }
      else { disc(x + 3, y - 4, 3, "#e8c23a"); disc(x + 3, y - 4, 1.5, iron); x += 8; }
    }
    if (foot > 12) { bar(x0 - 4, 5.5, wide + 8, 2.2, wood); bar(x0 - 2, -4, 3, 9.5, wood); bar(x0 + wide - 1, -4, 3, 9.5, wood); bar(x0 + 2, 7.7, 5, 3.4, iron); bar(x0 + wide * 0.55, 7.7, 3.4, 4.4, POTS[seed % 7]); bar(x0 + wide * 0.55 + 4.2, 7.7, 3, 3.4, POTS[(seed + 3) % 7]); }
  });
  // a plan of the next model, pinned up
  const plan = (bearing: number, y: number): void => round(bearing, () => {
    bar(-8, y, 16, 20, "#2d5fa0"); c.strokeStyle = "#dbe9f7"; c.lineWidth = 0.9;
    c.strokeRect(long(-6.4), up(y + 18), long(12.8), tall(16)); c.beginPath(); c.moveTo(long(-4), up(y + 5)); c.lineTo(long(-4), up(y + 11)); c.lineTo(0, up(y + 15.5)); c.lineTo(long(4), up(y + 11)); c.lineTo(long(4), up(y + 5)); c.closePath(); c.stroke();
  });
  const windowAt = look.lampBearing + WINDOW_TURN;
  const clear = (bearing: number, wide: number): boolean => Math.abs(((((bearing - windowAt) % 360) + 540) % 360) - 180) > 33 + wide / 2;
  const pieces: Array<[number, number, (bearing: number) => void]> = [
    [112, 36, (q) => stand(q, 36, [3, 14, 25, 36], 11)], [78, 26, (q) => tools(q, 26, 24, 5)], [148, 30, (q) => tools(q, 30, 21, 9)], [44, 34, (q) => stand(q, 34, [3, 14, 25, 36], 47)], [14, 20, (q) => plan(q, 20)],
    [184, 30, (q) => stand(q, 30, [3, 14, 25], 83)], [340, 36, (q) => tools(q, 36, 15, 16)], [304, 28, (q) => stand(q, 28, [3, 14, 25], 129)], [276, 18, (q) => plan(q, 14)], [242, 36, (q) => stand(q, 36, [3, 13, 23, 33], 163)], [212, 18, (q) => plan(q, 17)],
  ];
  for (const [bearing, wide, draw] of pieces) if (clear(bearing, wide)) draw(bearing);
  // the window: two panes by three, the day brighter toward its head, its sill and frame
  round(windowAt, () => {
    const w = look.window, m = Math.max(w.r, w.g, w.b, 0.01), lit = Math.min(1, 0.45 + bright * 0.75);
    const frame = bright > 0.3 ? "#eef1f2" : "#3a4152";
    bar(-32, 5.5, 64, 47.5, frame); bar(-34, 4.4, 68, 1.8, frame);
    for (const i of [0, 1]) for (const j of [0, 1, 2]) bar(-30 + i * 31, 8 + j * 14.7, 29, 13, css((w.r / m) * (lit + 0.04 * j), (w.g / m) * (lit + 0.04 * j), (w.b / m) * (lit + 0.04 * j)));
  });
  lay(2.6, 1 - AIR);

  // lamps on their cords, each a dark shade over a warm bulb, and the glints of glass and tin: discs, as a lens draws points of light it is not focused on
  const over = bright > 0.3 ? 0.8 : 0.95;
  const l = look.lamp, warm = (a: number): string => css(l.r, l.g * 0.93, l.b * 0.8, a);
  for (const [bearing, y] of [[84, 43], [126, 50], [44, 54], [172, 47], [222, 52], [292, 44], [350, 50]]) if (clear(bearing, 4)) round(bearing, () => {
    bar(-0.12, y + 3, 0.24, 90 - y, iron);
    const glow = c.createRadialGradient(0, up(y), 0, 0, up(y), tall(11));
    glow.addColorStop(0, warm(0.62)); glow.addColorStop(0.35, warm(0.2)); glow.addColorStop(1, warm(0));
    c.fillStyle = glow; c.fillRect(long(-14), up(y + 11), long(28), tall(22));
    c.fillStyle = bright > 0.3 ? "#2f5a4a" : "#1c2f33"; c.beginPath(); c.moveTo(long(-1.4), up(y + 5.6)); c.lineTo(long(1.4), up(y + 5.6)); c.lineTo(long(7), up(y)); c.lineTo(long(-7), up(y)); c.fill();
    disc(0, y - 0.4, 3, css(1, 0.95, 0.8));
  });
  // a string of bulbs looped along the wall over the backdrop
  lay(2.2, over);
  for (let k = 0; k <= 34; k++) {
    const bearing = 20 + k * 4.2, sag = Math.abs(((k / 34) * 4) % 1 - 0.5) * 2, y = 33 + 7 * sag * sag;
    if (!clear(bearing, 2)) continue;
    round(bearing, () => { const glow = c.createRadialGradient(0, up(y), 0, 0, up(y), tall(3.4)); glow.addColorStop(0, warm(0.55)); glow.addColorStop(1, warm(0)); c.fillStyle = glow; c.fillRect(long(-4), up(y + 4), long(8), tall(8)); disc(0, y, 0.95, css(1, 0.94, 0.76)); });
  }
  lay(1.1, over);
  for (let k = 0; k < 70; k++) {
    const bearing = hash(k, 21) * 360; if (!clear(bearing, 2)) continue;
    round(bearing, () => disc(0, 4 + hash(k, 22) * 42, 0.6 + hash(k, 23) * 1.1, css(1, 0.96, 0.86, 0.1 + hash(k, 24) * 0.26)));
  }
  lay(0.7, over);
  tex.update(false);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  return tex;
}
