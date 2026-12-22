// Dynasty, Turned wood: "the mahjong-table garden". The square garden island is a green-baize mahjong table: every bank, terrace face,
// stair and bridge side is built of stacked mahjong tiles (ivory faces, jade backs), the courtyard is paved with face-up tiles showing their
// dots, bamboos and characters, the tall pagoda is a tower of tiles standing on end under glazed jade roofs, the cherry trees stand in
// celadon pots, the bridges have chopstick handrails, and the two canals pour off the table's front edge into teacups on the workbench.
// Layout (kept): every height comes from the layout's own height field (ctx.height), sampled on a grid whose lines fall on every step of
// the old builder map/tabs/dynasty.ts (its terraces, pools, spurs, stairs, bridges, pit and notch, numbers copied below); the water and
// the pit come from the layout's hazards, the props from its colliders (the pagoda box, the two gates' posts, the ten cherry feet).
import { DynamicTexture, Texture, Vector3, type Scene } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, box, cap, column, cutout, hash, housePaints, paintBackdrop, plyWall,
  rgb, room, turn, turnedTree, workbench, type Geo, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------
const NOTCH = { x: -36, z: -30 };
const PAGODA_BOX = { x0: -7.5, x1: 7.5, z0: 7, z1: 26.5 };
const SIDE_BRIDGES = [-12.5, 12.5];
const OUTLETS = [-34, 17];
const OUTLET = { z0: -30, z1: -47.6, bridgeZ: -39, half: 1.8 };
const SPURS = [[34, 1], [-17, 1], [-34, -1], [17, -1]] as const;
const TORII: Array<[number, number]> = [[-43, 28], [40, -33]];
const CHERRIES: Array<[number, number]> = [[-43, -26], [-24, -40], [13, -42], [40, -31], [49, -6], [45, 26], [27, 40], [-13, 43], [-40, 31], [-50, 4]];
/** Where the height field steps (absolute values; mirrored) */
const X_STEPS = [
  2.4, 3, 4.3, 7, 10, 10.1, 11.5, 12.5, 12.7, 14.8, 14.9, 15.2, 16, 18.8, 19.2, 19.6, 21.5, 23, 29.5, 31, 31.8, 32.2, 34, 35.8, 36, 36.2,
  36.6, 38.5, 40, 40.1, 40.5, 43.5, 43.9, 46,
];
const Z_STEPS = [
  0.55, 2.2, 2.4, 3, 4.3, 6.85, 7, 7.25, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 16.75, 17, 17.5, 17.6, 18, 18.2, 19.7, 27, 30, 36.4, 36.5,
  39, 41.5, 41.6, 47.6,
];
/** The perimeter loop's centre line: a rounded rectangle x +-46, z -39..37, corners r 7 */
const LOOP = { X: 46, Z0: -39, Z1: 37, R: 7, half: 2.5 };
function loopDist(x: number, z: number): number {
  const qx = Math.abs(x) - (LOOP.X - LOOP.R), qz = Math.abs(z - (LOOP.Z0 + LOOP.Z1) / 2) - ((LOOP.Z1 - LOOP.Z0) / 2 - LOOP.R);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - LOOP.R;
}
function loopLine(): Pt[] {
  const { X, Z0, Z1, R } = LOOP;
  const corners: Array<[number, number, number]> = [[X - R, Z1 - R, 0], [-X + R, Z1 - R, Math.PI / 2], [-X + R, Z0 + R, Math.PI], [X - R, Z0 + R, Math.PI * 1.5]];
  const pts: Pt[] = [];
  for (const [cx, cz, a0] of corners) for (let k = 0; k <= 8; k++) { const a = a0 + (k / 8) * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  const dense: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) dense.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return dense;
}

// ---- the set's own numbers -------------------------------------------------------------------------------------------
const BENCH_Y = -7;
const WATER_Y = 0.12;
/** Tile face atlas: 7 x 5 tiles over AT metres, so each face is 1.6 x 2.24 m */
const AT = 11.2, TW = AT / 7, TH = AT / 5;
const PAGODA = { x: 0, z: 19.2 };

const LOOK: RoomLook = { ...WORKSHOP_DAY, lampPower: 1.45, fillPower: 0.5, haze: 8 };

// ---- the island outline: the old square island (superellipse 54 x 48, power 8) with its front-left notch -------------
const RIM = { a: 54, b: 48, k: 8 };
function rimRadius(angle: number): number {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (Math.abs(c / RIM.a) ** RIM.k + Math.abs(s / RIM.b) ** RIM.k) ** (-1 / RIM.k);
}
const rimZ = (x: number) => -RIM.b * Math.max(0, 1 - Math.abs(x / RIM.a) ** RIM.k) ** (1 / RIM.k);
const rimX = (z: number) => -RIM.a * Math.max(0, 1 - Math.abs(z / RIM.b) ** RIM.k) ** (1 / RIM.k);
function islandOutline(): Pt[] {
  const out: Pt[] = [];
  let inserted = false;
  for (let k = 0; k < 360; k++) {
    const a = k * DEG, r = rimRadius(a), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (x < NOTCH.x && z < NOTCH.z) {
      if (!inserted) { out.push([rimX(NOTCH.z), NOTCH.z], [NOTCH.x, NOTCH.z], [NOTCH.x, rimZ(NOTCH.x)]); inserted = true; }
      continue;
    }
    out.push([x, z]);
  }
  return out;
}
function inside(poly: Pt[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const zi = poly[i][1], zj = poly[j][1];
    if ((zi > z) === (zj > z)) continue;
    const xi = poly[i][0], xj = poly[j][0];
    if (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// ---- textures ---------------------------------------------------------------------------------------------------------
const FONT = `"Microsoft YaHei","SimHei","Noto Sans CJK SC","PingFang SC",serif`;
const JADE = "#1c8a58", VERM = "#e2601c", TEAL = "#1f5a66", INK = "#1d1a16";

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

/** Face-up mahjong tiles: 7 x 5 faces, dots, bamboos, characters, winds and dragons, ivory on jade joints */
function faceAtlas(scene: Scene): DynamicTexture {
  const S = 1024, cols = 7, rows = 5, w = S / cols, h = S / rows;
  const tex = new DynamicTexture("dyn_faceAtlas", { width: S, height: S }, scene, true);
  const c = tex.getContext() as CanvasRenderingContext2D;
  c.fillStyle = "#0f4a33";
  c.fillRect(0, 0, S, S);
  const nums = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
  const dotSpots: Record<number, Array<[number, number]>> = {
    1: [[0.5, 0.5]], 2: [[0.5, 0.3], [0.5, 0.7]], 3: [[0.28, 0.25], [0.5, 0.5], [0.72, 0.75]], 4: [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]],
    5: [[0.3, 0.27], [0.7, 0.27], [0.5, 0.5], [0.3, 0.73], [0.7, 0.73]],
    6: [[0.32, 0.24], [0.68, 0.24], [0.32, 0.5], [0.68, 0.5], [0.32, 0.76], [0.68, 0.76]],
    8: [[0.32, 0.18], [0.68, 0.18], [0.32, 0.39], [0.68, 0.39], [0.32, 0.61], [0.68, 0.61], [0.32, 0.82], [0.68, 0.82]],
    9: [[0.25, 0.22], [0.5, 0.22], [0.75, 0.22], [0.25, 0.5], [0.5, 0.5], [0.75, 0.5], [0.25, 0.78], [0.5, 0.78], [0.75, 0.78]],
  };
  const faces = [
    "d1", "b3", "c5", "中", "d5", "b8", "東", "c2", "d9", "發", "b5", "d3", "c8", "北", "b1", "d6", "白", "c9", "b6", "d2", "南",
    "c3", "d8", "b4", "中", "d4", "c7", "西", "b9", "發", "d1", "c1", "b2", "d6", "白",
  ];
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const x = q * w, y = r * h, f = faces[r * cols + q];
    // the tile: a jade back peeking at the bottom edge, the ivory face with a soft shine
    c.fillStyle = "#2b9b66";
    roundRect(c, x + 5, y + 6, w - 10, h - 9, 16);
    c.fill();
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, "#fffaf0");
    g.addColorStop(1, "#eee2c4");
    c.fillStyle = g;
    roundRect(c, x + 5, y + 5, w - 10, h - 18, 16);
    c.fill();
    const cx = x + w / 2, cy = y + (h - 13) / 2 + 2, iw = w - 30, ih = h - 40;
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (f[0] === "d" && f.length === 2) {
      const n = Number(f[1]), spots = dotSpots[n] ?? dotSpots[5];
      const rad = n === 1 ? iw * 0.36 : n <= 4 ? iw * 0.17 : iw * 0.12;
      spots.forEach(([u, v], k) => {
        const px = cx - iw / 2 + u * iw, py = cy - ih / 2 + v * ih;
        c.fillStyle = n === 1 ? JADE : [JADE, VERM, TEAL][k % 3];
        c.beginPath(); c.arc(px, py, rad, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fffaf0";
        c.beginPath(); c.arc(px, py, rad * 0.55, 0, Math.PI * 2); c.fill();
        c.fillStyle = n === 1 ? VERM : [JADE, VERM, TEAL][(k + 1) % 3];
        c.beginPath(); c.arc(px, py, rad * 0.3, 0, Math.PI * 2); c.fill();
      });
    } else if (f[0] === "b" && f.length === 2) {
      const n = Number(f[1]);
      if (n === 1) {
        // the one of bamboo: a little bird, drawn as a round jade body and an orange beak
        c.fillStyle = JADE; c.beginPath(); c.ellipse(cx, cy + 6, iw * 0.3, ih * 0.22, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = VERM; c.beginPath(); c.arc(cx + iw * 0.18, cy - ih * 0.16, iw * 0.12, 0, Math.PI * 2); c.fill();
      } else {
        const perRow = n <= 4 ? 2 : 3, rowsN = Math.ceil(n / perRow);
        for (let k = 0; k < n; k++) {
          const rr = Math.floor(k / perRow), qq = k % perRow;
          const px = cx - iw / 2 + ((qq + 0.5) / perRow) * iw, py = cy - ih / 2 + ((rr + 0.5) / rowsN) * ih;
          const sh = (ih / rowsN) * 0.8, sw = iw * 0.1;
          c.fillStyle = k === 4 && n === 5 ? VERM : JADE;
          roundRect(c, px - sw / 2, py - sh / 2, sw, sh, sw / 2);
          c.fill();
          c.fillStyle = "#fffaf0";
          c.fillRect(px - sw / 2, py - 2, sw, 4);
        }
      }
    } else if (f[0] === "c" && f.length === 2) {
      c.fillStyle = INK;
      c.font = `bold ${Math.round(ih * 0.36)}px ${FONT}`;
      c.fillText(nums[Number(f[1]) - 1], cx, cy - ih * 0.22);
      c.fillStyle = VERM;
      c.font = `bold ${Math.round(ih * 0.4)}px ${FONT}`;
      c.fillText("萬", cx, cy + ih * 0.2);
    } else if (f === "白") {
      c.strokeStyle = TEAL; c.lineWidth = 7;
      roundRect(c, cx - iw * 0.34, cy - ih * 0.36, iw * 0.68, ih * 0.72, 8);
      c.stroke();
    } else {
      c.fillStyle = f === "中" ? VERM : f === "發" ? JADE : INK;
      c.font = `bold ${Math.round(ih * 0.6)}px ${FONT}`;
      c.fillText(f, cx, cy);
    }
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

/** Tiles lying face down in courses, seen from the side: each course an ivory face under a jade back, joints staggered */
function courseTexture(scene: Scene): DynamicTexture {
  const S = 256, courses = 6, per = 3, ch = S / courses, tw = S / per;
  const tex = new DynamicTexture("dyn_courseTex", { width: S, height: S }, scene, true);
  const c = tex.getContext() as CanvasRenderingContext2D;
  c.fillStyle = "#123d2b";
  c.fillRect(0, 0, S, S);
  for (let r = 0; r < courses; r++) for (let q = -1; q <= per; q++) {
    const x = q * tw + (r % 2) * tw * 0.5, y = r * ch;
    c.fillStyle = "#16a064";
    roundRect(c, x + 2, y + 2, tw - 4, ch * 0.52, 5);
    c.fill();
    c.fillStyle = "#f6eedb";
    roundRect(c, x + 2, y + ch * 0.5, tw - 4, ch * 0.46, 5);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.5)";
    c.fillRect(x + 8, y + ch * 0.46, tw - 16, 2);
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

/** Blank ivory tiles laid as flagstones (the white dragons), jade joints */
function paveTexture(scene: Scene): DynamicTexture {
  const S = 256, cols = 4, rows = 3, w = S / cols, h = S / rows;
  const tex = new DynamicTexture("dyn_paveTex", { width: S, height: S }, scene, true);
  const c = tex.getContext() as CanvasRenderingContext2D;
  c.fillStyle = "#2e7a52";
  c.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) for (let q = -1; q <= cols; q++) {
    const x = q * w + (r % 2) * w * 0.5, y = r * h;
    const l = 238 + Math.round((hash(r * 7 + q, 5) - 0.5) * 14);
    c.fillStyle = `rgb(${l},${l - 8},${l - 26})`;
    roundRect(c, x + 3, y + 3, w - 6, h - 6, 9);
    c.fill();
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

// ---- paints ------------------------------------------------------------------------------------------------------------
interface Paints extends HousePaints {
  baize: Paint; mid: Paint; high: Paint; faces: Paint; pave: Paint; deck: Paint; course: Paint; bed: Paint; water: Paint; fall: Paint;
  foam: Paint; roof: Paint; gold: Paint; lacquer: Paint; verm: Paint; lantern: Paint; bloom: Paint; bloomPale: Paint; celadon: Paint;
  porcelain: Paint; tea: Paint; ink: Paint; ivory: Paint; jadeBack: Paint;
}
function dynastyPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const scene = shop.scene;
  return {
    ...h,
    // the table's baize: a deep jade green, so red and blue both stand out on it; the raised terraces a step lighter each
    baize: shop.paint("baize", rgb(0.13, 0.5, 0.3), { rough: 1, texture: h.felt, tile: 3, glow: 0.07 }),
    mid: shop.paint("baizeMid", rgb(0.24, 0.6, 0.3), { rough: 1, texture: h.felt, tile: 3, glow: 0.07 }),
    high: shop.paint("baizeHigh", rgb(0.38, 0.68, 0.3), { rough: 1, texture: h.felt, tile: 3, glow: 0.07 }),
    faces: shop.paint("tileFaces", rgb(1, 1, 1), { rough: 0.3, texture: faceAtlas(scene), tile: AT, glow: 0.1 }),
    pave: shop.paint("tilePave", rgb(1, 1, 1), { rough: 0.35, texture: paveTexture(scene), tile: 4, glow: 0.1 }),
    deck: shop.paint("deckMaple", rgb(0.95, 0.66, 0.36), { rough: 0.45, texture: h.grain, tile: 3, glow: 0.07 }),
    course: shop.paint("tileCourses", rgb(1, 1, 1), { rough: 0.35, texture: courseTexture(scene), tile: 3, glow: 0.08 }),
    bed: shop.paint("canalBed", rgb(0.05, 0.4, 0.42), { rough: 0.9, glow: 0.05 }),
    water: shop.paint("canalResin", rgb(0.12, 0.78, 0.8), { rough: 0.06, glow: 0.12, alpha: 0.78, wet: "water" }),
    fall: shop.paint("waterfall", rgb(0.3, 0.8, 0.84), { rough: 0.08, glow: 0.35, alpha: 0.85, wet: "water" }),
    foam: shop.paint("foam", rgb(0.96, 1, 1), { rough: 0.3, glow: 0.3 }),
    roof: shop.paint("jadeGlaze", rgb(0.1, 0.55, 0.45), { rough: 0.12, glow: 0.07 }),
    gold: shop.paint("gold", rgb(1, 0.74, 0.2), { rough: 0.25, metal: 0.6, glow: 0.08 }),
    lacquer: shop.paint("blackLacquer", rgb(0.09, 0.07, 0.07), { rough: 0.12, glow: 0.02 }),
    verm: shop.paint("vermilion", rgb(0.95, 0.45, 0.14), { rough: 0.18, glow: 0.08 }),
    lantern: shop.paint("lanternPaper", rgb(1, 0.68, 0.3), { rough: 0.5, glow: 0.6 }),
    bloom: shop.paint("blossom", rgb(0.98, 0.64, 0.8), { rough: 0.22, glow: 0.12 }),
    bloomPale: shop.paint("blossomPale", rgb(1, 0.82, 0.9), { rough: 0.22, glow: 0.14 }),
    celadon: shop.paint("celadon", rgb(0.52, 0.78, 0.64), { rough: 0.15, glow: 0.08 }),
    porcelain: shop.paint("porcelain", rgb(0.97, 0.95, 0.9), { rough: 0.12, glow: 0.1 }),
    tea: shop.paint("tea", rgb(0.3, 0.4, 0.1), { rough: 0.05, glow: 0.08 }),
    ink: shop.paint("ink", rgb(0.03, 0.03, 0.03), { rough: 0.9, glow: 0 }),
    ivory: shop.paint("ivory", rgb(0.98, 0.94, 0.84), { rough: 0.3, glow: 0.1 }),
    jadeBack: shop.paint("jadeBack", rgb(0.16, 0.62, 0.4), { rough: 0.3, glow: 0.08 }),
  };
}

// ---- helpers ------------------------------------------------------------------------------------------------------------

/** An axis of grid lines: a uniform step plus a pair of lines 6 cm either side of every step in the height field */
function axisLines(lo: number, hi: number, step: number, steps: number[]): number[] {
  const v: number[] = [];
  for (let a = lo; a <= hi + 1e-9; a += step) v.push(a);
  for (const s of steps) for (const b of [s, -s]) for (const d of [-0.03, 0.03]) if (b + d > lo && b + d < hi) v.push(b + d);
  v.sort((a, b) => a - b);
  return v.filter((a, k) => k === 0 || a - v[k - 1] > 0.008);
}

/** A rectangle outline */
const rect = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** One mahjong tile as a prop: an ivory face block on a jade back, `w` x `h` x `d` (d is the thickness, along local z) */
function tile(shop: SetShop, p: Paints, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, lying = false): void {
  if (lying) {
    // face up: the jade back underneath, ivory on top
    shop.put(p.jadeBack, box(w, d * 0.4, h), at(x, y, z, ry));
    shop.put(p.ivory, box(w, d * 0.6, h), at(x, y + d * 0.4, z, ry));
    return;
  }
  shop.put(p.ivory, box(w, h, d * 0.6), at(x, y, z, ry).multiply(at(0, 0, 0)), {});
  const back = at(0, 0, d * 0.5, 0).multiply(at(x, y, z, ry));
  shop.put(p.jadeBack, box(w, h, d * 0.4), back);
}

/** A die: an ivory block with pips (the one in vermilion), sitting on y */
function die(shop: SetShop, p: Paints, x: number, y: number, z: number, s: number, ry: number): void {
  block(shop, p.ivory, x, y, z, s, s, s, ry);
  const pip = ballGeo(s * 0.09, 10);
  const faces: Array<[number[], Array<[number, number]>]> = [
    [[0, 1, 0], [[0, 0]]],
    [[0, 0, -1], [[-0.25, -0.25], [0.25, 0.25]]],
    [[1, 0, 0], [[-0.25, -0.25], [0, 0], [0.25, 0.25]]],
  ];
  const c = Math.cos(ry), sn = Math.sin(ry);
  for (const [[nx, ny, nz], spots] of faces) {
    for (const [u, v] of spots) {
      let lx: number, ly: number, lz: number;
      if (ny) { lx = u * s; ly = s * 0.97; lz = v * s; }
      else if (nz) { lx = u * s; ly = s * 0.5 + v * s; lz = -s * 0.47; }
      else { lx = s * 0.47; ly = s * 0.5 + v * s; lz = u * s; }
      void nx;
      const wx = x + lx * c + lz * sn, wz = z - lx * sn + lz * c;
      shop.put(ny ? p.verm : p.ink, pip, at(wx, y + ly, wz, 0, 1, ny ? 0.4 : 1, 1));
    }
  }
}

// ---- the design ------------------------------------------------------------------------------------------------------
const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "dynwood");
    const p = dynastyPaints(shop);
    const undo = room(shop, LOOK);

    // ---- the room: a painted spring valley, the bench
    const painting = paintBackdrop(scene, "dynwood_backdropTex", {
      skyTop: "#3d9be0", skyLow: "#d8f1ff", cloud: "#ffffff", clouds: 6,
      hills: ["#a9dcc0", "#6cc08e", "#3f9a6e"], extras: ["trees"],
    });
    backdrop(shop, p, painting, { radius: 122, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 48 });
    workbench(shop, p, BENCH_Y);

    // ---- the table top's outline and its edge
    const outline = islandOutline();
    shop.put(p.ply, plyWall(outline, 0, BENCH_Y, { ply: 1.1 }));
    // a black lacquer band round the top of the edge, open where the canals pour over
    {
      const runs: Pt[][] = [];
      let cur: Pt[] = [];
      const big = outline.map(([x, z]): Pt => {
        const l = Math.hypot(x, z);
        return [x * (l + 0.08) / l, z * (l + 0.08) / l];
      });
      for (const q of big) {
        const gap = q[1] < -44 && OUTLETS.some((o) => Math.abs(q[0] - o) < OUTLET.half + 0.6);
        if (gap) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(q);
      }
      if (cur.length > 1) runs.push(cur);
      for (const run of runs) shop.put(p.lacquer, plyWall(run, 0.02, -0.9, { closed: false, ply: 99 }));
    }

    // ---- water: every water hazard, plus the water under the bridges, the outlet channels run out to the edge
    type Rect = { x0: number; x1: number; z0: number; z1: number };
    const water: Rect[] = [];
    const holes: Array<{ shape: "box"; x: number; z: number; hx: number; hz: number } | { shape: "cylinder"; x: number; z: number; r: number }> = [];
    const inOutlet = (x: number, z: number) => z < OUTLET.z0 + 0.5 && OUTLETS.some((o) => Math.abs(x - o) < OUTLET.half + 0.1);
    const waterCyl: Array<{ x: number; z: number; r: number }> = [];
    for (const hz of layout.hazards) {
      if (hz.kind === "water") {
        if (hz.shape === "box") {
          if (inOutlet(hz.center.x, hz.center.z)) continue;
          water.push({ x0: hz.center.x - hz.halfX, x1: hz.center.x + hz.halfX, z0: hz.center.z - hz.halfZ, z1: hz.center.z + hz.halfZ });
        } else waterCyl.push({ x: hz.center.x, z: hz.center.z, r: hz.radius });
      } else if (hz.shape === "box") holes.push({ shape: "box", x: hz.center.x, z: hz.center.z, hx: hz.halfX, hz: hz.halfZ });
      else holes.push({ shape: "cylinder", x: hz.center.x, z: hz.center.z, r: hz.radius });
    }
    for (const bx of SIDE_BRIDGES) water.push({ x0: bx - 2.4, x1: bx + 2.4, z0: 7, z1: 17 });
    for (const s of [-1, 1]) water.push({ x0: Math.min(s * 7, s * 10), x1: Math.max(s * 7, s * 10), z0: -2.2, z1: 2.2 });
    for (const [xs, sz] of SPURS) water.push({ x0: xs - 2, x1: xs + 2, z0: sz > 0 ? 17 : -17.6, z1: sz > 0 ? 17.6 : -17 });
    for (const xs of OUTLETS) water.push({ x0: xs - OUTLET.half, x1: xs + OUTLET.half, z0: rimZ(xs) - 0.05, z1: OUTLET.z0 });
    const wet = (x: number, z: number) =>
      water.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) || waterCyl.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
    const holed = (x: number, z: number) =>
      holes.some((h) => (h.shape === "box" ? Math.abs(x - h.x) < h.hx && Math.abs(z - h.z) < h.hz : Math.hypot(x - h.x, z - h.z) < h.r));
    for (const r of water) {
      shop.put(p.bed, cap(rect(r.x0, r.x1, r.z0, r.z1), 0), undefined, { pick: true });
      shop.put(p.water, cap(rect(r.x0, r.x1, r.z0, r.z1), WATER_Y));
    }
    for (const c of waterCyl) {
      const o: Pt[] = Array.from({ length: 28 }, (_, j): Pt => [c.x + Math.cos((j / 28) * Math.PI * 2) * c.r, c.z + Math.sin((j / 28) * Math.PI * 2) * c.r]);
      shop.put(p.bed, cap(o, 0), undefined, { pick: true });
      shop.put(p.water, cap(o, WATER_Y));
    }

    // ---- footprints the ground paints by (bridges and ramps, terrace stairs, the courtyard, the loop path)
    const deckFoot = (x: number, z: number) => {
      const ax = Math.abs(x), az = Math.abs(z);
      if (SIDE_BRIDGES.some((bx) => Math.abs(x - bx) < 2.4) && z > 7 && z < 18.2) return true;
      if (ax < 2.4 && z < -4.3 && z > -19.7) return true;
      if (az < 2.4 && ax > 4.3 && ax < 12.7) return true;
      if (Math.abs(z - OUTLET.bridgeZ) < 2.5 && OUTLETS.some((o) => Math.abs(x - o) < 4.5)) return true;
      if (Math.abs(ax - 42) < 1.9 && az < 2.4) return true;
      return false;
    };
    const stairFoot = (x: number, z: number) => Math.abs(Math.abs(x) - 27) < 4 && Math.abs(z) > 7 && Math.abs(z) < 18;
    const notch = (x: number, z: number) => x < NOTCH.x && z < NOTCH.z;

    // ---- the ground: one sheet sampled from the layout's height on lines that fall on every step, painted by what each cell is
    const xs = axisLines(-55.2, 55.2, 0.6, X_STEPS);
    const zs = axisLines(-49.2, 49.2, 0.6, Z_STEPS);
    const H: number[] = new Array(xs.length * zs.length);
    for (let b = 0; b < zs.length; b++) for (let a = 0; a < xs.length; a++) H[b * xs.length + a] = height(xs[a], zs[b]);
    type Bucket = { p: number[]; i: number[] };
    const buckets = new Map<Paint, { pick: boolean; g: Bucket }>();
    const add = (paint: Paint, pick: boolean, x0: number, x1: number, z0: number, z1: number, h00: number, h10: number, h01: number, h11: number) => {
      let b = buckets.get(paint);
      if (!b) buckets.set(paint, (b = { pick, g: { p: [], i: [] } }));
      const g = b.g, e = g.p.length / 3;
      g.p.push(x0, h00, z0, x0, h01, z1, x1, h10, z0, x1, h11, z1);
      g.i.push(e, e + 1, e + 2, e + 2, e + 1, e + 3);
    };
    for (let b = 0; b < zs.length - 1; b++) for (let a = 0; a < xs.length - 1; a++) {
      const x0 = xs[a], x1 = xs[a + 1], z0 = zs[b], z1 = zs[b + 1], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (!inside(outline, cx, cz) || holed(cx, cz)) continue;
      const onLoop = Math.abs(loopDist(cx, cz)) < LOOP.half;
      if (notch(cx, cz) && !onLoop) continue;
      const h00 = H[b * xs.length + a], h10 = H[b * xs.length + a + 1], h01 = H[(b + 1) * xs.length + a], h11 = H[(b + 1) * xs.length + a + 1];
      const lo = Math.min(h00, h10, h01, h11), hi = Math.max(h00, h10, h01, h11), hc = height(cx, cz);
      if (hc < 0.05 && hi < 0.05 && wet(cx, cz)) continue;
      const tiny = x1 - x0 < 0.1 || z1 - z0 < 0.1;
      // where two terrace faces meet the cell is a hair wide both ways: the tiles' picture, squeezed into it, ran down the corner as a dotted line
      const up = [h00, h10, h01, h11].filter((h) => h > (lo + hi) / 2).length, corner = x1 - x0 < 0.1 && z1 - z0 < 0.1 && up !== 2;
      let paint: Paint, pick = true;
      if ((tiny && hi - lo > 0.1) || (!deckFoot(cx, cz) && hi - lo > 0.4)) { paint = corner ? p.jadeBack : p.course; pick = false; }
      else if (notch(cx, cz)) paint = p.deck;
      else if (deckFoot(cx, cz)) paint = p.deck;
      else if (stairFoot(cx, cz)) paint = p.pave;
      else if (Math.abs(cx) < 7 && Math.abs(cz) < 7 && hc < 0.1) paint = p.faces;
      else if (onLoop && hc < 0.4) paint = p.pave;
      else paint = hc >= 1.8 ? p.high : hc >= 0.5 ? p.mid : p.baize;
      add(paint, pick, x0, x1, z0, z1, h00, h10, h01, h11);
    }
    // the faces and paving used elsewhere (not ground) need their own buckets: the sheet's go in now
    for (const [paint, { pick, g }] of buckets) shop.put(paint, facing(g, () => [0, 1, 0]), undefined, { pick });
    // a felt band under the rim so no gap shows between the grid and the curved edge
    {
      const inner = outline.map(([x, z]): Pt => { const l = Math.hypot(x, z); return [x * (l - 2.5) / l, z * (l - 2.5) / l]; });
      const g: Geo = { p: [], i: [] };
      const n = outline.length;
      for (let k = 0; k < n; k++) {
        const [ax, az] = outline[k], [bx, bz] = inner[k];
        g.p.push(ax, -0.05, az, bx, -0.05, bz);
      }
      for (let k = 0; k < n; k++) {
        const e = k * 2, f = ((k + 1) % n) * 2;
        g.i.push(e, f, e + 1, e + 1, f, f + 1);
      }
      // keep the outlet mouths open
      shop.put(p.baize, facing(g, () => [0, 1, 0]), undefined, { pick: true });
    }

    // ---- the pit: a square hole cut through the table, plies showing all the way down
    for (const h of holes) {
      const o: Pt[] = h.shape === "box"
        ? rect(h.x - h.hx, h.x + h.hx, h.z - h.hz, h.z + h.hz)
        : Array.from({ length: 28 }, (_, j): Pt => [h.x + Math.cos((j / 28) * Math.PI * 2) * h.r, h.z + Math.sin((j / 28) * Math.PI * 2) * h.r]);
      shop.put(p.ply, plyWall(o, 0, BENCH_Y + 0.1, { ply: 1.1, inward: true }));
      shop.put(p.ink, cap(o, BENCH_Y + 0.1));
      // a brass inlay round the lip
      if (h.shape === "box") {
        const t = 0.3;
        for (const [w, d, x, z] of [[h.hx * 2 + t * 2, t, h.x, h.z - h.hz - t / 2], [h.hx * 2 + t * 2, t, h.x, h.z + h.hz + t / 2], [t, h.hz * 2, h.x - h.hx - t / 2, h.z], [t, h.hz * 2, h.x + h.hx + t / 2, h.z]] as const) {
          shop.put(p.gold, box(w, 0.03, d), at(x, height(x, z), z));
        }
      }
    }

    // ---- the bridges: chopstick handrails on lacquer posts, a painted arch on each tile-stacked side
    const rail = (pts: Vector3[]) => {
      // posts every ~1.6 m, the rail a long vermilion chopstick resting on them, a gold tip at its thin end
      const posts = Math.max(2, Math.round(pts.length / 3));
      for (let k = 0; k <= posts; k++) {
        const q = pts[Math.round((k / posts) * (pts.length - 1))];
        shop.put(p.lacquer, turn(new Profile([[0, 0.13], [0.08, 0.13], [0.12, 0.08], [0.85, 0.08], [0.9, 0.12], [1.0, 0.0]]), 8, 1), at(q.x, q.y, q.z));
      }
      const top = pts.map((q) => q.add(new Vector3(0, 0.95, 0)));
      shop.put(p.verm, tube(top, (t) => 0.11 - t * 0.05, 8), undefined);
      shop.put(p.gold, ballGeo(0.08, 8), at(top[top.length - 1].x, top[top.length - 1].y, top[top.length - 1].z));
    };
    const archInlay = (cx: number, cz: number, span: number, rise: number, alongX: boolean, side: number, y0: number) => {
      const o: Pt[] = [];
      for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI; o.push([Math.cos(a) * span / 2, y0 + Math.sin(a) * rise]); }
      const g = cutout(o, 0.04);
      // the cutout stands in x (across) and y; turn it to run along z for bridges that run along z
      const m = alongX ? at(cx, 0, cz + side * 0.04) : at(cx + side * 0.04, 0, cz, Math.PI / 2);
      shop.put(p.ink, g, m);
    };
    const bridgeAlongZ = (bx: number, za: number, zb: number, halfW: number, arch?: { cz: number; span: number; rise: number }) => {
      for (const s of [-1, 1]) {
        const pts: Vector3[] = [];
        for (let z = za; z <= zb + 1e-6; z += 0.5) pts.push(new Vector3(bx + s * (halfW - 0.2), height(bx + s * (halfW - 0.3), z), z));
        rail(pts);
        if (arch) archInlay(bx + s * (halfW + 0.01), arch.cz, arch.span, arch.rise, false, s, 0.1);
      }
    };
    const bridgeAlongX = (bz: number, xa: number, xb: number, halfW: number, arch?: { cx: number; span: number; rise: number }) => {
      for (const s of [-1, 1]) {
        const pts: Vector3[] = [];
        for (let x = xa; x <= xb + 1e-6; x += 0.5) pts.push(new Vector3(x, height(x, bz + s * (halfW - 0.3)), bz + s * (halfW - 0.2)));
        rail(pts);
        if (arch) archInlay(arch.cx, bz + s * (halfW + 0.01), arch.span, arch.rise, true, s, 0.1);
      }
    };
    for (const bx of SIDE_BRIDGES) bridgeAlongZ(bx, 7.3, 18.0, 2.4, { cz: 12.3, span: 6.5, rise: 1.6 });
    bridgeAlongZ(0, -17, -7, 2.4, { cz: -12, span: 7, rise: 0.55 });
    for (const s of [-1, 1]) bridgeAlongX(0, Math.min(s * 7, s * 10), Math.max(s * 7, s * 10), 2.4, { cx: s * 8.5, span: 2.6, rise: 0.5 });
    for (const xo of OUTLETS) bridgeAlongX(OUTLET.bridgeZ, xo - 4.2, xo + 4.2, 2.5, { cx: xo, span: 3.4, rise: 1.0 });

    // ---- the notch: the loop path crosses it on a slab of stacked tiles
    {
      const line = loopLine();
      for (let i = 0; i < line.length; i++) {
        const [px, pz] = line[i], [qx, qz] = line[(i + 1) % line.length];
        const mx = (px + qx) / 2, mz = (pz + qz) / 2;
        if (!notch(mx, mz)) continue;
        const yaw = Math.atan2(qx - px, qz - pz), l = Math.hypot(qx - px, qz - pz);
        const y = height(mx, mz);
        shop.put(p.course, box(LOOP.half * 2, 1.2, l + 0.05), at(mx, y - 1.21, mz, yaw));
      }
      // rails along both edges where the path is over the notch
      for (const s of [-1, 1]) {
        const pts: Vector3[] = [];
        for (let i = 0; i < line.length; i++) {
          const [px, pz] = line[i], [qx, qz] = line[(i + 1) % line.length];
          const l = Math.hypot(qx - px, qz - pz) || 1, nx = -(qz - pz) / l, nz = (qx - px) / l;
          const x = px + nx * s * (LOOP.half - 0.25), z = pz + nz * s * (LOOP.half - 0.25);
          if (!notch(px, pz)) { if (pts.length > 2) break; continue; }
          pts.push(new Vector3(x, height(x, z), z));
        }
        if (pts.length > 2) rail(pts);
      }
    }

    // ---- the outlets: the canals pour over the table's edge into teacups on the bench
    for (const xo of OUTLETS) {
      const z0 = rimZ(xo), cupR = 3.2, cupH = 3, cupZ = z0 - cupR - 0.9, rimY = BENCH_Y + cupH;
      // the pour: a curtain curving out from the lip down into the cup
      const g: Geo = { p: [], i: [] };
      const n = 10;
      for (let k = 0; k <= n; k++) {
        const t = k / n, y = WATER_Y - t * (WATER_Y - rimY + 0.6), z = z0 - 0.15 - Math.sin(t * Math.PI / 2) * 1.6 - t * 0.2;
        g.p.push(xo - 1.6, y, z, xo + 1.6, y, z);
      }
      for (let k = 0; k < n; k++) { const e = k * 2; g.i.push(e, e + 2, e + 1, e + 1, e + 2, e + 3); }
      const back: Geo = { p: g.p.slice(), i: [] };
      for (let q = 0; q < g.i.length; q += 3) back.i.push(g.i[q], g.i[q + 2], g.i[q + 1]);
      shop.put(p.fall, g);
      shop.put(p.fall, back);
      shop.put(p.foam, ballGeo(0.5, 8), at(xo - 0.8, WATER_Y, z0 - 0.1, 0, 1.4, 0.4, 1));
      shop.put(p.foam, ballGeo(0.5, 8), at(xo + 0.8, WATER_Y, z0 - 0.1, 0, 1.4, 0.4, 1));
      // the teacup: porcelain with a jade band and a gold rim, tea up to near the brim, a saucer under it
      shop.put(p.porcelain, turn(new Profile([[0, 0.1], [0.05, cupR + 1.4], [0.35, cupR + 1.5], [0.45, cupR * 0.7], [0.5, 0]]), 32, 2), at(xo, BENCH_Y, cupZ));
      const cup = new Profile([[0, cupR * 0.55], [0.2, cupR * 0.62], [cupH * 0.35, cupR * 0.86], [cupH * 0.8, cupR * 0.98], [cupH, cupR]]);
      shop.put(p.porcelain, turn(cup, 32, 3), at(xo, BENCH_Y + 0.45, cupZ));
      shop.put(p.jadeBack, turn(new Profile([[cupH * 0.55, cupR * 0.92], [cupH * 0.68, cupR * 0.95]]), 32, 1), at(xo, BENCH_Y + 0.46, cupZ, 0, 1.012, 1, 1.012));
      shop.put(p.gold, turn(new Profile([[cupH - 0.06, cupR + 0.02], [cupH + 0.04, cupR + 0.02]]), 32, 1), at(xo, BENCH_Y + 0.45, cupZ));
      shop.put(p.tea, cap(Array.from({ length: 32 }, (_, j): Pt => [xo + Math.cos((j / 32) * Math.PI * 2) * cupR * 0.95, cupZ + Math.sin((j / 32) * Math.PI * 2) * cupR * 0.95]), BENCH_Y + 0.45 + cupH * 0.86));
      shop.put(p.foam, ballGeo(0.9, 10), at(xo, BENCH_Y + 0.45 + cupH * 0.86, z0 - 1.9, 0, 1.6, 0.3, 1));
    }

    // ---- the pagoda: a plinth of stacked tiles, three storeys of tiles standing on end, glazed jade roofs, a gold finial
    {
      const { x: X, z: Z } = PAGODA;
      // the plinth over the old platform (z 11.5..26.5) and its stair down to the courtyard's north edge (z 7)
      const P = TH;
      shop.put(p.course, box(15, P, 15), at(0, 0, 19));
      shop.put(p.pave, box(15.2, 0.12, 15.2), at(0, P, 19));
      const steps = 6, run = 11.5 - 7.05;
      for (let s = 0; s < steps; s++) {
        const hh = (P * (s + 1)) / steps, z = 7.05 + run - (s + 0.5) * (run / steps);
        shop.put(p.course, box(6.4, hh, run / steps + 0.02), at(0, 0, z));
        shop.put(p.pave, box(6.5, 0.08, run / steps + 0.04), at(0, hh, z));
      }
      for (const side of [-1, 1]) shop.put(p.course, box(0.6, P + 0.4, run), at(side * 3.5, 0, 7.05 + run / 2));
      const storey = (half: number, y0: number, rows: number) => {
        const hgt = rows * TH;
        // tile walls: faces outward (the atlas), corner posts in black lacquer, a lacquer floor beam under them
        shop.put(p.faces, box(half * 2, hgt, half * 2), at(X, y0, Z));
        shop.put(p.lacquer, box(half * 2 + 0.5, 0.3, half * 2 + 0.5), at(X, y0 - 0.15, Z));
        for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) column(shop, p.lacquer, X + cx * half, y0, Z + cz * half, hgt, 0.3, cx * 3 + cz);
        // a door on the front: a lacquer panel with a gold ring
        shop.put(p.lacquer, box(Math.min(2.2, half * 0.7), Math.min(3.1, hgt * 0.7), 0.1), at(X, y0, Z - half - 0.05));
        shop.put(p.gold, ballGeo(0.16, 8), at(X + 0.5, y0 + Math.min(3.1, hgt * 0.7) * 0.5, Z - half - 0.12));
        return y0 + hgt;
      };
      const roof = (y0: number, eave: number, top: number, hgt: number, seed: number) => {
        const r = (w: number) => w * Math.SQRT2;
        const f = new Profile([[0, r(eave)], [hgt * 0.12, r(eave * 0.93)], [hgt * 0.42, r((eave + top) * 0.5)], [hgt * 0.8, r(top * 1.15)], [hgt, r(top)]]);
        shop.put(p.roof, turn(f, 4, 4), at(X, y0, Z, Math.PI / 4));
        shop.put(p.lacquer, box(eave * 2 - 0.4, 0.3, eave * 2 - 0.4), at(X, y0 - 0.3, Z));
        // the upturned corners, gold-tipped
        for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const c0 = new Vector3(X + cx * eave * 0.9, y0 + 0.05, Z + cz * eave * 0.9);
          const c1 = new Vector3(X + cx * eave * 1.06, y0 + 0.35, Z + cz * eave * 1.06);
          const c2 = new Vector3(X + cx * eave * 1.14, y0 + 1.25, Z + cz * eave * 1.14);
          shop.put(p.roof, tube([c0, c1, c2], (t) => 0.38 - t * 0.26, 8, 3));
          shop.put(p.gold, ballGeo(0.22, 8), at(c2.x, c2.y, c2.z));
        }
        // a gold ridge cap at the top
        shop.put(p.gold, box(top * 2 + 0.1, 0.18, top * 2 + 0.1), at(X, y0 + hgt - 0.05, Z));
        void seed;
      };
      let y = storey(4.8, P, 2);
      roof(y, 7.4, 3.35, TH, 1);
      // lanterns under the first eaves' corners
      for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const lx = X + cx * 6.3, lz = Z + cz * 6.3;
        shop.put(p.lacquer, box(0.06, 1.1, 0.06), at(lx, y - 1.4, lz));
        shop.put(p.lantern, turn(new Profile([[0, 0.12], [0.1, 0.45], [0.5, 0.62], [0.9, 0.45], [1.0, 0.12]]), 12, 2), at(lx, y - 2.4, lz));
        shop.put(p.lacquer, turn(new Profile([[0, 0.2], [0.1, 0.2]]), 10, 1), at(lx, y - 1.45, lz));
      }
      y = storey(3.2, y + TH, 2);
      roof(y, 5.3, 1.8, TH, 2);
      y = storey(1.6, y + TH, 1);
      roof(y, 3.3, 0.35, TH * 1.1, 3);
      const fy = y + TH * 1.1 - 0.1;
      shop.put(p.gold, turn(new Profile([[0, 0.3], [0.3, 0.42], [0.5, 0.18], [0.9, 0.5], [1.3, 0.18], [1.5, 0.38], [1.8, 0.14], [3.2, 0.06], [3.4, 0]]), 12, 2), at(X, fy, Z));
      shop.put(p.gold, ballGeo(0.34, 10), at(X, fy + 2.4, Z));
    }

    // ---- the gates: two lacquer gateways where the old torii stood, a vermilion top beam with upturned ends
    for (const [gx, gz] of TORII) {
      const y = height(gx, gz);
      for (const s of [-1, 1]) {
        shop.put(p.lacquer, turn(new Profile([[0, 0.48], [0.3, 0.48], [0.35, 0.36], [6.2, 0.34]]), 12, 1), at(gx + s * 2.7, y, gz));
        shop.put(p.gold, turn(new Profile([[0.3, 0.42], [0.5, 0.42]]), 12, 1), at(gx + s * 2.7, y, gz));
      }
      shop.put(p.lacquer, box(6.6, 0.4, 0.4), at(gx, y + 4.6, gz));
      shop.put(p.verm, box(7.4, 0.5, 0.8), at(gx, y + 6.0, gz));
      for (const s of [-1, 1]) shop.put(p.verm, box(1.4, 0.4, 0.82), at(gx + s * 4.1, y + 6.15, gz, 0, 1, 1, 1, 0, s * 0.3));
      shop.put(p.verm, box(8.2, 0.22, 0.95), at(gx, y + 6.5, gz));
      shop.put(p.gold, box(1, 1.3, 0.2), at(gx, y + 4.9, gz - 0.25));
    }

    // ---- the cherries: turned blossom trees in celadon pots on the ten old feet
    CHERRIES.forEach(([x, z], k) => {
      const y = height(x, z);
      shop.put(p.celadon, turn(new Profile([[0, 0.8], [0.15, 0.95], [0.9, 1.15], [1.05, 1.25], [1.2, 1.2], [1.25, 1.0]]), 18, 2), at(x, y, z));
      shop.put(p.walnut, cap(Array.from({ length: 14 }, (_, j): Pt => [x + Math.cos((j / 14) * Math.PI * 2) * 1.0, z + Math.sin((j / 14) * Math.PI * 2) * 1.0]), y + 1.15));
      const h = 9 + hash(k, 61) * 3;
      turnedTree(shop, p, k % 3 === 1 ? "lollipop" : "pear", x, y + 1.15, z, h, k % 2 ? p.bloom : p.bloomPale, k + 40);
    });

    // ---- every other collider: a stone lantern, a stack of tiles or a die
    const known = (o: Obstacle) => {
      const { x, z } = o.center;
      if (x > PAGODA_BOX.x0 - 0.5 && x < PAGODA_BOX.x1 + 0.5 && z > PAGODA_BOX.z0 - 0.5 && z < PAGODA_BOX.z1 + 0.5) return true;
      if (TORII.some(([gx, gz]) => Math.abs(Math.abs(x - gx) - 2.7) < 0.5 && Math.abs(z - gz) < 0.5)) return true;
      return CHERRIES.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 0.6);
    };
    let t = 0;
    for (const o of layout.obstacles) {
      if (known(o)) continue;
      const { x, z } = o.center, y = height(x, z);
      if (Math.hypot(x, z) > rimRadius(Math.atan2(z, x)) + 0.5) continue;
      t++;
      if (o.type === "box") {
        const w = o.halfX * 2, d = o.halfZ * 2, layers = 2 + Math.floor(hash(t, 71) * 2);
        for (let l = 0; l < layers; l++) tile(shop, p, x, y + l * 0.6, z, w, d, 0.6, 0, true);
        continue;
      }
      if (o.radius > 0.9) { die(shop, p, x, y, z, o.radius * 1.5, hash(t, 72) * 1.5); continue; }
      // a toy stone lantern: a turned celadon post, a glowing paper box, a jade cap
      const r = Math.max(0.35, o.radius);
      shop.put(p.celadon, turn(new Profile([[0, r * 1.2], [0.3, r * 1.2], [0.4, r * 0.6], [1.6, r * 0.5], [1.7, r * 1.0]]), 12, 1), at(x, y, z));
      shop.put(p.lantern, box(r * 1.5, 0.9, r * 1.5), at(x, y + 1.7, z, hash(t, 73)));
      shop.put(p.roof, turn(new Profile([[0, r * 1.9], [0.15, r * 1.7], [0.7, 0]]), 4, 2), at(x, y + 2.6, z, hash(t, 73) + Math.PI / 4));
    }

    // ---- on the bench: a teapot to the left, dice and a stack of tiles to the right, a pair of chopsticks laid in front
    {
      const tx = -72, tz = 14, R = 8;
      shop.put(p.porcelain, turn(new Profile([[0, R * 0.55], [0.3, R * 0.62], [R * 0.4, R * 0.98], [R * 0.75, R * 0.94], [R * 1.05, R * 0.5], [R * 1.1, R * 0.36]]), 32, 3), at(tx, BENCH_Y, tz));
      shop.put(p.jadeBack, turn(new Profile([[R * 0.42, R * 1.0], [R * 0.52, R * 1.0]]), 32, 1), at(tx, BENCH_Y, tz));
      shop.put(p.porcelain, turn(new Profile([[0, R * 0.4], [0.3, R * 0.42], [R * 0.18, R * 0.2], [R * 0.24, 0]]), 24, 2), at(tx, BENCH_Y + R * 1.08, tz));
      shop.put(p.gold, ballGeo(R * 0.08, 10), at(tx, BENCH_Y + R * 1.33, tz));
      // the spout toward the table, the handle away
      shop.put(p.porcelain, tube([new Vector3(tx + R * 0.7, BENCH_Y + R * 0.35, tz), new Vector3(tx + R * 1.15, BENCH_Y + R * 0.6, tz), new Vector3(tx + R * 1.45, BENCH_Y + R * 1.0, tz)], (q) => R * (0.2 - q * 0.11), 12, 3));
      shop.put(p.porcelain, tube([new Vector3(tx - R * 0.85, BENCH_Y + R * 0.85, tz), new Vector3(tx - R * 1.35, BENCH_Y + R * 0.7, tz), new Vector3(tx - R * 1.3, BENCH_Y + R * 0.3, tz), new Vector3(tx - R * 0.9, BENCH_Y + R * 0.2, tz)], () => R * 0.09, 10, 3));
      // two teacups by it
      for (const [cx, cz] of [[-66, -6], [-75, -3]]) {
        const r = 2.2;
        shop.put(p.porcelain, turn(new Profile([[0, r * 0.55], [0.2, r * 0.6], [r * 0.6, r * 0.9], [r * 1.0, r]]), 24, 2), at(cx, BENCH_Y, cz));
        shop.put(p.tea, cap(Array.from({ length: 24 }, (_, j): Pt => [cx + Math.cos((j / 24) * Math.PI * 2) * r * 0.93, cz + Math.sin((j / 24) * Math.PI * 2) * r * 0.93]), BENCH_Y + r * 0.85));
        shop.put(p.jadeBack, turn(new Profile([[r * 0.5, r * 0.86], [r * 0.62, r * 0.9]]), 24, 1), at(cx, BENCH_Y, cz, 0, 1.02, 1, 1.02));
      }
      die(shop, p, 66, BENCH_Y, -16, 5, 0.4);
      die(shop, p, 73, BENCH_Y, -6, 5, -0.5);
      // a wall of tiles: two courses of tiles lying face down, as dealt
      for (let l = 0; l < 2; l++) for (let k = 0; k < 8; k++) tile(shop, p, 67 + l * 0.05, BENCH_Y + l * 1.1, 8 + k * 2.35, 3.2, 2.3, 1.1, 0, true);
      // tiles stood up on end facing the table, one fallen over
      for (let k = 0; k < 4; k++) tile(shop, p, 75, BENCH_Y, 10 + k * 2.4, 2.3, 3.2, 1.1, -Math.PI / 2);
      tile(shop, p, 71, BENCH_Y, 25, 2.3, 3.2, 1.1, 0.4, true);
      // the chopsticks, laid together across the front of the bench
      for (const s of [-1, 1]) {
        const a = new Vector3(22 + s * 0.6, BENCH_Y + 0.45, -64), b = new Vector3(62 + s * 1.4, BENCH_Y + 0.45, -58);
        shop.put(p.verm, tube([a, b], (q) => 0.28 - q * 0.16, 10), undefined);
        shop.put(p.gold, tube([a, a.add(b.subtract(a).scale(0.12))], () => 0.31, 10), undefined);
      }
    }

    shop.finish();
    return undo;
  },
};

export default design;
