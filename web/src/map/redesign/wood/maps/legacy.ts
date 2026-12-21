// Legacy, Turned wood: "the village under the Christmas tree". The round glade is a candle-cream felt Christmas-tree skirt with a pine-green
// border, a scalloped snow-white trim and big embroidered snowflakes (pale, so both armies show on it by night), laid on a round board of cotton-snow felt. Round it stands a putz village by night: a ring
// of flocked bottle-brush pines on turned feet strung with glowing fairy lights, a little glitter church with lit amber windows and a snowy
// spire at the back, its graveyard of snow-capped headstones, a half-eaten gingerbread house where the ruin stood (bites out of its walls,
// icing piped along the edges, gumdrops and mint candy canes), felt tents with lanterns glowing in their doors at both ends, and a wooden toy
// train stopped on its track round the edge of the board. Wrapped presents and glass baubles lie on the bench; the painted night behind has
// snowy peaks, a dark pine valley, and the lowest boughs of the big tree itself hanging over the top with its lights and baubles.
// Layout (kept): the ring pines, the church's two boxes, the ruin's two walls and anything else the old builder (map/tabs/legacy.ts) leaves
// in the layout are read at run time and each gets a solid prop; the board is the old glade pushed out under every zone and collider.
import { Matrix, Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room, sheet, turn,
  workbench, type Geo, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

const BENCH_Y = -6;
const FLOOR_R = 70;
/** The skirt's radius (to the tips of its scallops) and the toy train's track */
const SKIRT_R = 49.5;
const TRACK_R = 61;

/** The house night, a touch brighter for the snow and the armies */
const NIGHT: RoomLook = {
  wallTop: rgb(0.02, 0.03, 0.1),
  wallLow: rgb(0.06, 0.09, 0.24),
  lamp: rgb(0.72, 0.8, 1.15),
  lampPower: 0.8,
  fill: rgb(0.55, 0.6, 1.15),
  fillGround: rgb(0.14, 0.13, 0.3),
  fillPower: 0.46,
  haze: 2.6,
};

interface Paints extends HousePaints {
  skirt: Paint; border: Paint; flake: Paint; trim: Paint; snow: Paint; flock: Paint; pine: Paint; pineDeep: Paint; lacquer: Paint; plumLacquer: Paint;
  amber: Paint; glowPool: Paint; bulbs: Paint[]; wall: Paint; stone: Paint; ginger: Paint; icing: Paint; mint: Paint; gum: Paint[];
  tents: Paint[]; slate: Paint; papers: Paint[]; ribbon: Paint; glass: Paint[]; cookie: Paint;
}

function villagePaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  return {
    ...h,
    skirt: shop.paint("skirtFelt", rgb(1, 0.88, 0.68), { rough: 0.9, texture: h.felt, tile: 3.5, glow: 0.2 }),
    border: shop.paint("borderFelt", rgb(0.07, 0.36, 0.22), { rough: 0.9, texture: h.felt, tile: 3, glow: 0.14 }),
    flake: shop.paint("flakeFelt", rgb(1, 0.95, 0.84), { rough: 0.9, texture: h.felt, tile: 3, glow: 0.24 }),
    trim: shop.paint("trimFelt", rgb(0.92, 0.93, 1), { rough: 0.8, texture: h.felt, tile: 2.5, glow: 0.18 }),
    snow: shop.paint("snowFelt", rgb(0.76, 0.79, 0.96), { rough: 0.9, texture: h.felt, tile: 3.5, glow: 0.22 }),
    flock: shop.paint("flock", rgb(0.9, 0.92, 1), { rough: 0.7, glow: 0.14 }),
    pine: shop.paint("pineLacquer", rgb(0.12, 0.42, 0.28), { rough: 0.25, glow: 0.14 }),
    pineDeep: shop.paint("pineDeep", rgb(0.07, 0.3, 0.22), { rough: 0.25, glow: 0.12 }),
    lacquer: shop.paint("blackLacquer", rgb(0.09, 0.08, 0.1), { rough: 0.18, glow: 0.05 }),
    plumLacquer: shop.paint("plumLacquer", rgb(0.52, 0.16, 0.44), { rough: 0.2, glow: 0.14 }),
    amber: shop.paint("amberGlow", rgb(1, 0.7, 0.26), { rough: 0.3, glow: 1.4 }),
    glowPool: shop.paint("amberPool", rgb(1, 0.62, 0.22), { rough: 0.8, glow: 0.9, alpha: 0.3 }),
    bulbs: [
      shop.paint("bulbAmber", rgb(1, 0.72, 0.2), { rough: 0.2, glow: 1.5 }),
      shop.paint("bulbMagenta", rgb(1, 0.3, 0.8), { rough: 0.2, glow: 1.4 }),
      shop.paint("bulbTeal", rgb(0.3, 1, 0.8), { rough: 0.2, glow: 1.3 }),
      shop.paint("bulbWhite", rgb(1, 0.95, 0.8), { rough: 0.2, glow: 1.5 }),
    ],
    wall: shop.paint("putzWall", rgb(0.97, 0.84, 0.68), { rough: 0.45, texture: h.grain, tile: 3, glow: 0.12 }),
    stone: shop.paint("headstone", rgb(0.6, 0.62, 0.78), { rough: 0.4, texture: h.grain, tile: 2, glow: 0.1 }),
    ginger: shop.paint("gingerbread", rgb(0.66, 0.36, 0.14), { rough: 0.55, texture: h.grain, tile: 2.5, glow: 0.08 }),
    icing: shop.paint("icing", rgb(1, 0.98, 0.94), { rough: 0.3, glow: 0.16 }),
    mint: shop.paint("mintCandy", rgb(0.3, 0.86, 0.62), { rough: 0.15, glow: 0.2 }),
    gum: [
      shop.paint("gumLemon", rgb(1, 0.86, 0.22), { rough: 0.15, glow: 0.2 }),
      shop.paint("gumLime", rgb(0.56, 0.9, 0.28), { rough: 0.15, glow: 0.2 }),
      shop.paint("gumGrape", rgb(0.62, 0.3, 0.8), { rough: 0.15, glow: 0.2 }),
    ],
    tents: [
      shop.paint("tentCream", rgb(0.94, 0.88, 0.7), { rough: 0.8, texture: h.felt, tile: 2, glow: 0.14 }),
      shop.paint("tentOchre", rgb(0.9, 0.66, 0.26), { rough: 0.8, texture: h.felt, tile: 2, glow: 0.12 }),
      shop.paint("tentSage", rgb(0.56, 0.72, 0.48), { rough: 0.8, texture: h.felt, tile: 2, glow: 0.12 }),
    ],
    slate: shop.paint("mountainFelt", rgb(0.2, 0.22, 0.4), { rough: 0.8, texture: h.felt, tile: 6, glow: 0.1 }),
    papers: [
      shop.paint("paperGreen", rgb(0.2, 0.56, 0.36), { rough: 0.35, glow: 0.1 }),
      shop.paint("paperGold", rgb(0.94, 0.74, 0.3), { rough: 0.3, metal: 0.3, glow: 0.1 }),
      shop.paint("paperPlum", rgb(0.5, 0.22, 0.5), { rough: 0.35, glow: 0.1 }),
    ],
    ribbon: shop.paint("ribbonCream", rgb(0.98, 0.94, 0.84), { rough: 0.25, glow: 0.18 }),
    glass: [
      shop.paint("baubleMagenta", rgb(0.85, 0.2, 0.62), { rough: 0.05, metal: 0.5, glow: 0.12 }),
      shop.paint("baubleTeal", rgb(0.14, 0.7, 0.62), { rough: 0.05, metal: 0.5, glow: 0.12 }),
    ],
    cookie: shop.paint("cookie", rgb(0.8, 0.5, 0.22), { rough: 0.5, glow: 0.1 }),
  };
}

// ---- shapes of my own --------------------------------------------------------------------------------------------------

/** How far a ray from the centre at `angle` runs before it leaves the rectangle (0 when it misses) */
function rayExit(angle: number, x0: number, x1: number, z0: number, z1: number): number {
  const dx = Math.cos(angle), dz = Math.sin(angle);
  let t0 = -Infinity, t1 = Infinity;
  for (const [d, lo, hi] of [[dx, x0, x1], [dz, z0, z1]] as const) {
    if (Math.abs(d) < 1e-9) { if (lo > 0 || hi < 0) return 0; continue; }
    const a = lo / d, b = hi / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 >= Math.max(t0, 0) ? t1 : 0;
}

function circle(cx: number, cz: number, r: number, n: number): Pt[] {
  return Array.from({ length: n }, (_, j): Pt => [cx + Math.cos((j / n) * Math.PI * 2) * r, cz + Math.sin((j / n) * Math.PI * 2) * r]);
}

/** A flocked bottle-brush pine on a turned foot: tiers of glossy green, each with snow on its upper slope. Low-poly enough to plant a wood. */
function xmasPine(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, seed: number, seg = 9, topper = false): void {
  const R = h * (0.3 + hash(seed, 1) * 0.06), yaw = hash(seed, 2) * Math.PI * 2;
  const footR = Math.max(0.35, R * 0.32);
  shop.put(p.maple, turn(new Profile([[0, footR], [footR * 0.35, footR * 1.02], [footR * 0.55, footR * 0.7]]), 12, 1), at(x, y, z, yaw));
  const trunkH = h * 0.12;
  shop.put(p.walnut, turn(new Profile([[0, R * 0.11], [trunkH + 0.2, R * 0.09]]), 6, 1), at(x, y + footR * 0.5, z, yaw));
  const leaf = hash(seed, 3) > 0.45 ? p.pine : p.pineDeep;
  const tiers = 4, base = y + footR * 0.5 + trunkH;
  for (let t = 0; t < tiers; t++) {
    const rb = R * (1 - t * 0.2), th = h * 0.3 * (1 - t * 0.06), y0 = base + t * h * 0.19;
    shop.put(leaf, turn(new Profile([[0, rb * 0.18], [th * 0.05, rb], [th, 0]]), seg, 1), at(x, y0, z, yaw + t * 0.6));
    // the flocking: a white cone over the tier's upper slope, standing a hair proud of it
    const ys = th * 0.42, rs = rb * (1 - 0.42) + 0.08;
    shop.put(p.flock, turn(new Profile([[ys - 0.04, rs * 0.86], [ys, rs], [th + 0.1, 0]]), seg, 1), at(x, y0, z, yaw + t * 0.6));
  }
  if (topper) {
    const top = base + (tiers - 1) * h * 0.19 + h * 0.3 * (1 - 3 * 0.06);
    shop.put(p.brass, turn(new Profile([[0, 0.1], [0.4, 0.08]]), 6, 1), at(x, top, z));
    shop.put(p.bulbs[0], ballGeo(Math.max(0.25, h * 0.035), 8), at(x, top + 0.45, z));
  }
}

/** The height at which a ring pine's lights hang */
const lightHeight = (h: number) => h * 0.42;

/** A soft pool of warm light on the ground */
function glowPool(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number): void {
  shop.put(p.glowPool, cap(circle(x, z, r, 20), y + 0.08));
  shop.put(p.glowPool, cap(circle(x, z, r * 0.5, 16), y + 0.1));
}

/** A snowflake appliqué: six arms with two branches each, flat on the felt */
function snowflake(shop: SetShop, paint: Paint, x: number, y: number, z: number, L: number, rot: number): void {
  const w = Math.max(0.35, L * 0.1);
  for (let k = 0; k < 6; k++) {
    const ry = rot + (k * Math.PI) / 3, arm = at(x, y, z, ry);
    shop.put(paint, box(w, 0.02, L), Matrix.Translation(0, 0, L / 2).multiply(arm), { pick: true });
    for (const s of [-1, 1]) {
      const bl = L * 0.32;
      shop.put(paint, box(w * 0.8, 0.02, bl), Matrix.Translation(0, 0, bl / 2).multiply(at(0, 0, 0, s * 0.8)).multiply(Matrix.Translation(0, 0, L * 0.55)).multiply(arm), { pick: true });
    }
  }
  shop.put(paint, cap(circle(0, 0, w * 1.4, 6), 0.02), at(x, y, z, rot), { pick: true });
}

/** A toy headstone with a snow cap */
function headstone(shop: SetShop, p: Paints, x: number, y: number, z: number, ry: number, seed: number): void {
  const w = 0.9 + hash(seed, 41) * 0.2, h = 1.0 + hash(seed, 42) * 0.5;
  const out: Pt[] = [[-w / 2, 0], [w / 2, 0], [w / 2, h - w / 2]];
  for (let j = 1; j < 8; j++) { const a = (j / 8) * Math.PI; out.push([Math.cos(a) * (w / 2), h - w / 2 + Math.sin(a) * (w / 2)]); }
  out.push([-w / 2, h - w / 2]);
  const tilt = (hash(seed, 43) - 0.5) * 0.18;
  shop.put(p.stone, cutout(out, 0.3), at(x, y, z, ry, 1, 1, 1, tilt));
  shop.put(p.flock, ballGeo(w * 0.5, 8), at(0, h - w / 2 + w * 0.36, 0).multiply(at(x, y, z, ry, 1, 0.4, 0.75, tilt)));
  shop.put(p.flock, ballGeo(0.7, 8), at(x, y, z + 0.1, ry, 1, 0.25, 0.8));
}

/** A felt ridge tent with a lantern glowing in its door; its door faces local -z */
function tent(shop: SetShop, p: Paints, x: number, y: number, z: number, ry: number, k: number): void {
  const base = at(x, y, z, ry);
  const L = (lx: number, ly: number, lz: number, r = 0) => at(lx, ly, lz, r).multiply(base);
  const felt = p.tents[k % p.tents.length], band = p.tents[(k + 1) % p.tents.length];
  shop.put(felt, cutout([[-1.7, 0], [1.7, 0], [0, 2.3]], 3.8), base);
  // a stripe of the next colour down each slope
  // a stripe of the next colour down each slope, lying on the canvas
  const slope = Math.atan2(2.3, 1.7);
  for (const s of [-1, 1]) shop.put(band, box(0.5, 0.06, 3.86), Matrix.Translation(0, 0, 0).multiply(at(0, 0, 0, 0, 1, 1, 1, 0, -s * (Math.PI / 2 - slope))).multiply(L(s * 0.82, 1.16, 0)));
  // the door: a glowing triangle, the flap folded back
  shop.put(p.amber, cutout([[-0.75, 0], [0.75, 0], [0, 1.5]], 0.08), L(0, 0, -1.92));
  shop.put(band, cutout([[0, 0], [0.9, 0], [0, 1.6]], 0.06), L(-0.8, 0, -1.98, 0.5));
  shop.put(p.walnut, turn(new Profile([[0, 0.07], [2.7, 0.06]]), 6, 1), L(0, 0, -2.0));
  shop.put(p.walnut, turn(new Profile([[0, 0.07], [2.7, 0.06]]), 6, 1), L(0, 0, 2.0));
  // snow along the ridge
  shop.put(p.flock, box(0.7, 0.18, 3.6), L(0, 2.12, 0));
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "lgwood");
    const p = villagePaints(shop);
    const undo = room(shop, NIGHT);

    const zones = (layout.placementZones ?? layout.zones).map((zn) => [
      zn.center.x - zn.size.x / 2, zn.center.x + zn.size.x / 2, zn.center.z - zn.size.z / 2, zn.center.z + zn.size.z / 2,
    ] as const);
    const inZone = (x: number, z: number, pad = 0) => zones.some(([x0, x1, z0, z1]) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad);
    const obstacles = layout.obstacles.slice();
    const nearCollider = (x: number, z: number, pad: number) => obstacles.some((o) => o.type === "box"
      ? Math.abs(x - o.center.x) < o.halfX + pad && Math.abs(z - o.center.z) < o.halfZ + pad
      : Math.hypot(x - o.center.x, z - o.center.z) < o.radius + pad);

    // ---- the painted night: stars, a moon, snowy peaks, a dark pine valley, and the big tree's lowest boughs over the top
    const painting = paintBackdrop(scene, "lgwood_backdropTex", {
      skyTop: "#070c26", skyLow: "#22306e", cloud: "#2c3a7c", clouds: 4, hills: [], extras: ["moon", "stars"],
    });
    {
      const ctx = painting.getContext() as CanvasRenderingContext2D;
      const W = 2048, H = 512;
      // the peaks: slate triangles with snow caps, far row then near row
      for (const [row, col, capCol] of [[0, "#2a3466", "#c9d2f2"], [1, "#1c244e", "#e6ecff"]] as const) {
        for (let k = 0; k < 9; k++) {
          const cx = (k + 0.5 + (row ? 0.5 : 0)) * (W / 9) + (hash(k + row * 20, 501) - 0.5) * 80;
          const top = H * (row ? 0.34 : 0.26) + hash(k + row * 20, 502) * 60, half = 150 + hash(k + row * 20, 503) * 90, foot = H * 0.8;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(cx - half, foot); ctx.lineTo(cx, top); ctx.lineTo(cx + half, foot); ctx.closePath(); ctx.fill();
          const t = 0.32, lx = cx - half * t, rx = cx + half * t, sy = top + (foot - top) * t;
          ctx.fillStyle = capCol;
          ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(rx, sy);
          for (let j = 1; j < 6; j++) { const u = rx - ((rx - lx) * j) / 6; ctx.lineTo(u, sy + (j % 2 ? 18 : 0)); }
          ctx.lineTo(lx, sy); ctx.closePath(); ctx.fill();
        }
      }
      // the valley wood: rows of dark pine silhouettes with white tips
      for (let row = 0; row < 3; row++) {
        const n = 70 + row * 20;
        for (let k = 0; k < n; k++) {
          const x = (k / n) * W + hash(k + row * 300, 511) * 30, foot = H * (0.82 + row * 0.07), s = 26 + row * 10 + hash(k + row * 300, 512) * 18;
          ctx.fillStyle = ["#0f2a2a", "#0b2224", "#081a1c"][row];
          ctx.beginPath(); ctx.moveTo(x - s * 0.42, foot); ctx.lineTo(x, foot - s * 1.9); ctx.lineTo(x + s * 0.42, foot); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(230,236,255,0.85)";
          ctx.beginPath(); ctx.moveTo(x - s * 0.14, foot - s * 1.3); ctx.lineTo(x, foot - s * 1.9); ctx.lineTo(x + s * 0.14, foot - s * 1.3); ctx.closePath(); ctx.fill();
        }
      }
      ctx.fillStyle = "#cfd7f5";
      ctx.fillRect(0, H * 0.96, W, H * 0.04);
      // the big tree's lowest boughs hanging over the top edge, hung with baubles and glowing lights
      for (let k = 0; k < 26; k++) {
        const cx = (k / 25) * W, droop = 46 + hash(k, 521) * 40, half = 70 + hash(k, 522) * 40;
        ctx.fillStyle = k % 2 ? "#0e3a2c" : "#124634";
        ctx.beginPath(); ctx.moveTo(cx - half, 0);
        for (let j = 0; j <= 12; j++) { const t = j / 12, x = cx - half + t * half * 2; ctx.lineTo(x, Math.sin(t * Math.PI) * droop + (j % 2 ? 8 : -2)); }
        ctx.lineTo(cx + half, 0); ctx.closePath(); ctx.fill();
        const bx = cx + (hash(k, 523) - 0.5) * half, by = droop + 20 + hash(k, 524) * 26;
        if (k % 2 === 0) {
          ctx.strokeStyle = "rgba(240,200,120,0.8)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(bx, by - 26); ctx.lineTo(bx, by - 10); ctx.stroke();
          ctx.fillStyle = ["#d9369e", "#e8b84a", "#2fb8a0"][(k / 2) % 3];
          ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.6)";
          ctx.beginPath(); ctx.arc(bx - 4, by - 4, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      for (let k = 0; k < 90; k++) {
        const x = hash(k, 531) * W, y = 20 + hash(k, 532) * 50, c = ["255,200,90", "255,110,210", "120,255,210", "255,245,210"][k % 4];
        const g = ctx.createRadialGradient(x, y, 0, x, y, 11);
        g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.fillRect(x - 11, y - 11, 22, 22);
      }
      painting.update();
    }
    backdrop(shop, p, painting, { radius: 104, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 46 });
    workbench(shop, p, BENCH_Y);

    // ---- the board: the old glade, pushed out under every zone and every collider
    const rects = [
      ...zones,
      ...obstacles.map((o) => {
        const hx = o.type === "box" ? o.halfX : o.radius, hz = o.type === "box" ? o.halfZ : o.radius;
        return [o.center.x - hx, o.center.x + hx, o.center.z - hz, o.center.z + hz] as const;
      }),
    ];
    const STEP = 2;
    const raw = Array.from({ length: 360 / STEP }, (_, k) => {
      const a = k * STEP * DEG;
      let r = FLOOR_R;
      for (const [x0, x1, z0, z1] of rects) { const t = rayExit(a, x0, x1, z0, z1); if (t > 0) r = Math.max(r, t + 2); }
      return r;
    });
    const radii = raw.map((r, k) => {
      const n = raw.length;
      let m = r;
      for (let d = -7; d <= 7; d++) m = Math.max(m, raw[(k + d + n) % n] - Math.abs(d) * 0.45);
      return m;
    });
    const outlineAt = (extra: number): Pt[] => radii.map((r, k) => { const a = k * STEP * DEG; return [Math.cos(a) * (r + extra), Math.sin(a) * (r + extra)]; });
    const radiusAt = (a: number) => {
      const d = ((a / DEG) % 360 + 360) % 360, k = d / STEP, k0 = Math.floor(k) % radii.length, k1 = (k0 + 1) % radii.length, t = k - Math.floor(k);
      return radii[k0] * (1 - t) + radii[k1] * t;
    };
    const onBoard = (x: number, z: number, pad = 0) => Math.hypot(x, z) < radiusAt(Math.atan2(z, x)) - pad;

    const rim = outlineAt(0);
    let flat = true;
    for (let x = -80; x <= 80 && flat; x += 3) for (let z = -80; z <= 80; z += 3) if (Math.abs(height(x, z)) > 0.01) { flat = false; break; }
    if (flat) shop.put(p.snow, cap(rim, 0), undefined, { pick: true });
    else shop.put(p.snow, sheet(height, -85, 85, -85, 85, 1, (x, z) => onBoard(x, z, -0.3)), undefined, { pick: true });
    shop.put(p.ply, plyWall(rim, 0, BENCH_Y, { ply: 0.9 }));
    shop.put(p.walnut, plyWall(outlineAt(0.1), 0.1, -0.3, { ply: 99 }));

    // ---- the tree skirt: cream felt, a green border, a scalloped white trim, a running stitch and big embroidered snowflakes
    if (flat) {
      // the cream field, and round it the green border the running stitch is sewn along
      const FIELD_R = SKIRT_R - 6.2;
      shop.put(p.skirt, cap(circle(0, 0, FIELD_R, 96), 0.03), undefined, { pick: true });
      const band: Geo = { p: [], i: [] };
      for (let k = 0; k <= 96; k++) {
        const a = (k / 96) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        band.p.push(c * FIELD_R, 0.03, s * FIELD_R, c * (SKIRT_R - 2.2), 0.03, s * (SKIRT_R - 2.2));
        if (k) { const e = (k - 1) * 2; band.i.push(e, e + 2, e + 1, e + 1, e + 2, e + 3); }
      }
      shop.put(p.border, facing(band, () => [0, 1, 0]), undefined, { pick: true });
      const N = 40;
      for (let k = 0; k < N; k++) {
        const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2, seg: Pt[] = [];
        for (let j = 0; j <= 6; j++) { const a = a0 + ((a1 - a0) * j) / 6; seg.push([Math.cos(a) * (SKIRT_R - 2.4), Math.sin(a) * (SKIRT_R - 2.4)]); }
        for (let j = 10; j >= 0; j--) {
          const t = j / 10, a = a0 + (a1 - a0) * t, r = SKIRT_R - 0.9 + Math.sin(t * Math.PI) * 0.9;
          seg.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        shop.put(p.trim, cap(seg, 0.05), undefined, { pick: true });
      }
      for (let k = 0; k < 150; k++) {
        const a = (k / 150) * Math.PI * 2, r = SKIRT_R - 4.2;
        shop.put(p.trim, box(0.16, 0.02, 0.9), at(Math.cos(a) * r, 0.03, Math.sin(a) * r, -a), { pick: true });
      }
      const flakes: Array<[number, number, number]> = [
        [0, 0, 6], [-22, -16, 4.5], [22, 14, 4.5], [-20, 18, 3.8], [20, -20, 4], [0, -34, 3.6], [-36, 2, 3.4], [36, -2, 3.4],
        [-8, 22, 3], [10, -12, 2.6], [-12, -4, 2.4], [30, 28, 3], [-30, -30, 3.2],
      ];
      flakes.forEach(([x, z, L], k) => {
        if (Math.hypot(x, z) + L > FIELD_R - 0.5) return;
        snowflake(shop, p.flake, x, 0.04, z, L, hash(k, 601) * Math.PI);
      });
    }

    // ---- sort the colliders
    const boxes = obstacles.filter((o): o is Obstacle & { type: "box" } => o.type === "box");
    const cyl = obstacles.filter((o): o is Obstacle & { type: "cylinder" } => o.type === "cylinder");
    const isAt = (o: Obstacle, x: number, z: number) => Math.hypot(o.center.x - x, o.center.z - z) < 0.8;
    const nave = boxes.find((o) => isAt(o, 1.5, 32));
    const transept = boxes.find((o) => isAt(o, 5, 32));
    const ruinA = boxes.find((o) => isAt(o, 38, 32));
    const ruinB = boxes.find((o) => isAt(o, 33, 28));
    const otherBoxes = boxes.filter((o) => o !== nave && o !== transept && o !== ruinA && o !== ruinB);
    const ringPines = cyl.filter((o) => Math.hypot(o.center.x, o.center.z) > 46 && o.radius < 2.5);
    const otherCyl = cyl.filter((o) => !ringPines.includes(o));

    // ---- the church: a putz glitter church, whole, lit from inside
    if (nave || transept) {
      const Z = 32;
      block(shop, p.wall, 3, 0, Z, 14, 6, 7);
      block(shop, p.wall, 5, 0, Z, 5, 6, 10);
      // snow roofs: prisms with an overhang, an icing-white eave board and icicles along the front
      shop.put(p.flock, cutout([[-4.2, 0], [4.2, 0], [0, 4.6]], 14.8), at(3, 5.95, Z, Math.PI / 2));
      shop.put(p.flock, cutout([[-3.2, 0], [3.2, 0], [0, 4.6]], 10.8), at(5, 5.95, Z));
      shop.put(p.plumLacquer, box(14.8, 0.3, 0.3), at(3, 5.8, Z - 4.1));
      shop.put(p.plumLacquer, box(14.8, 0.3, 0.3), at(3, 5.8, Z + 4.1));
      for (let x = -3.6; x <= 9.6; x += 0.7) {
        if (x > 2.2 && x < 7.8) continue;
        const len = 0.5 + hash(x * 10, 611) * 0.7;
        shop.put(p.flock, turn(new Profile([[0, 0], [len, 0.12]]), 6, 1), at(x, 5.8 - len, Z - 4.1));
      }
      // the gable end of the nave at the east, and the transept's front gable with a rose window
      shop.put(p.wall, cutout([[-3.5, 0], [3.5, 0], [0, 4.0]], 0.2), at(10.05, 6, Z, Math.PI / 2));
      shop.put(p.wall, cutout([[-2.5, 0], [2.5, 0], [0, 3.6]], 0.2), at(5, 6, Z - 5.05));
      shop.put(p.plumLacquer, cutout(circle(0, 0, 1.25, 20), 0.14), at(5, 4.3, Z - 5.05, 0, 1, 1, 1, Math.PI / 2).multiply(Matrix.Identity()));
      shop.put(p.amber, cutout(circle(0, 0, 1.0, 20), 0.2), at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2).multiply(at(5, 4.3, Z - 5.06)));
      // pointed amber windows down the nave's front and back, the door in the transept
      const arch = (w: number, h: number): Pt[] => {
        const out: Pt[] = [[-w / 2, 0], [w / 2, 0], [w / 2, h - w * 0.7]];
        for (let j = 1; j < 6; j++) { const t = j / 6; out.push([w / 2 - t * w, h - w * 0.7 + Math.sin(t * Math.PI) * w * 0.7 * (1 - Math.abs(t - 0.5) * 0.3)]); }
        out.push([-w / 2, h - w * 0.7]);
        return out;
      };
      for (const x of [-2, 0.4, 9.2]) for (const zf of [Z - 3.5, Z + 3.5]) {
        shop.put(p.plumLacquer, cutout(arch(1.5, 3.2), 0.12), at(x, 1.7, zf + (zf < Z ? -0.04 : 0.04)));
        shop.put(p.amber, cutout(arch(1.1, 2.8), 0.18), at(x, 1.9, zf + (zf < Z ? -0.06 : 0.06)));
      }
      for (const x of [3.3, 6.7]) shop.put(p.amber, cutout(arch(0.9, 2.2), 0.18), at(x, 1.6, Z - 5.06));
      shop.put(p.walnut, cutout(arch(1.8, 3.0), 0.2), at(5, 0, Z - 5.08));
      glowPool(shop, p, 5, 0, Z - 6.6, 2.6);
      // the tower: walls, belfry with a glowing bell, a cornice, a tall snowy spire with a brass star
      block(shop, p.wall, -6.5, 0, Z, 4.4, 14, 4.4);
      for (const [dx, dz, ry] of [[0, -2.22, 0], [0, 2.22, 0], [-2.22, 0, Math.PI / 2], [2.22, 0, Math.PI / 2]] as const) {
        shop.put(p.amber, cutout(arch(1.3, 2.6), 0.12), at(-6.5 + dx, 10.4, Z + dz, ry));
        shop.put(p.plumLacquer, cutout(arch(0.7, 1.6), 0.14), at(-6.5 + dx, 4.4, Z + dz, ry));
      }
      shop.put(p.brass, turn(new Profile([[-0.1, 1.05], [0.1, 1.05]]), 20, 1), at(-6.5, 7.6, Z - 2.25, 0, 1, 1, 1, Math.PI / 2));
      shop.put(p.ribbon, turn(new Profile([[-0.12, 0.9], [0.12, 0.9]]), 20, 1), at(-6.5, 7.6, Z - 2.27, 0, 1, 1, 1, Math.PI / 2));
      shop.put(p.walnut, box(0.12, 0.7, 0.06), at(-6.5, 7.6, Z - 2.42));
      shop.put(p.walnut, box(0.5, 0.12, 0.06), at(-6.3, 7.6, Z - 2.42));
      block(shop, p.plumLacquer, -6.5, 14, Z, 5, 0.6, 5);
      shop.put(p.flock, turn(new Profile([[0, 3.4], [3.1, 2.28], [6.2, 1.16], [9.4, 0]]), 4, 1), at(-6.5, 14.6, Z, Math.PI / 4));
      shop.put(p.brass, turn(new Profile([[0, 0.12], [1.2, 0.1]]), 6, 1), at(-6.5, 23.6, Z));
      const star: Pt[] = [];
      for (let j = 0; j < 10; j++) { const a = Math.PI / 2 + (j / 10) * Math.PI * 2, r = j % 2 ? 0.42 : 1.0; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
      shop.put(p.bulbs[0], cutout(star, 0.3), at(-6.5, 25.6, Z));
      // snow drifts along the church's feet
      for (let k = 0; k < 14; k++) {
        const x = -8 + k * 1.4, zz = Z + (k % 2 ? 3.7 : -3.75);
        if (x > 2 && x < 8 && zz < Z) continue;
        shop.put(p.flock, ballGeo(1, 10), at(x, 0, zz, 0, 1.1 + hash(k, 621) * 0.6, 0.45, 0.55));
      }
    }

    // ---- the graveyard: rows of snow-capped headstones either side of the church
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
      const x = side * (13 + col * 2.8), z = 24 + row * 4;
      if (inZone(x, z, 0.5) || nearCollider(x, z, 0.8)) continue;
      headstone(shop, p, x, height(x, z), z, (hash(row * 5 + col + side * 20, 631) - 0.5) * 0.3, row * 5 + col + (side > 0 ? 50 : 0));
    }
    // a little lantern at each graveyard's front corner
    for (const side of [-1, 1]) {
      const x = side * 12, z = 21.5;
      if (inZone(x, z, 0.5) || nearCollider(x, z, 0.8)) continue;
      shop.put(p.walnut, turn(new Profile([[0, 0.2], [2.2, 0.14], [2.3, 0.25]]), 8, 1), at(x, 0, z));
      shop.put(p.amber, ballGeo(0.3, 8), at(x, 2.6, z));
      shop.put(p.lacquer, turn(new Profile([[0, 0.34], [0.3, 0]]), 4, 1), at(x, 2.85, z, Math.PI / 4));
      glowPool(shop, p, x, 0, z, 2);
    }

    // ---- the gingerbread house: the ruin's two walls, bitten, piped with icing, studded with gumdrops
    const gingerWall = (o: Obstacle & { type: "box" }, seed: number) => {
      const alongX = o.halfX > o.halfZ, len = (alongX ? o.halfX : o.halfZ) * 2, thick = Math.min(1, (alongX ? o.halfZ : o.halfX) * 2);
      const ry = alongX ? 0 : Math.PI / 2;
      const top: Pt[] = [];
      const n = 24;
      const bites = [0.3 + hash(seed, 1) * 0.15, 0.7 + hash(seed, 2) * 0.15];
      for (let j = 0; j <= n; j++) {
        const t = j / n, u = len / 2 - t * len;
        let hgt = 5.2 + Math.sin(t * Math.PI) * 0.6 - (alongX ? 0 : t * 1.5);
        for (const b of bites) { const d = Math.abs(t - b) * len; if (d < 1.4) hgt -= Math.sqrt(1.4 * 1.4 - d * d) * 1.2; }
        top.push([u, Math.max(1.2, hgt)]);
      }
      const outline: Pt[] = [[-len / 2, 0], [len / 2, 0], ...top];
      const m = at(o.center.x, 0, o.center.z, ry);
      shop.put(p.ginger, cutout(outline, thick), m);
      // icing piped along the bitten top and down both ends
      for (let j = 0; j < top.length; j++) {
        const [u, hgt] = top[j];
        shop.put(p.icing, ballGeo(0.26, 6), Matrix.Translation(u, hgt, 0).multiply(m));
        if (j < top.length - 1) {
          const [u2, h2] = top[j + 1];
          shop.put(p.icing, ballGeo(0.22, 6), Matrix.Translation((u + u2) / 2, (hgt + h2) / 2, 0).multiply(m));
        }
      }
      // iced windows with an amber glow, and a scalloped icing line along the foot on both faces
      for (const s of [-1, 1]) {
        for (const u of [-len * 0.22, len * 0.22]) {
          shop.put(p.icing, box(1.5, 1.6, 0.12), Matrix.Translation(u, 1.6, s * (thick / 2 + 0.02)).multiply(m));
          shop.put(p.amber, box(1.1, 1.2, 0.12), Matrix.Translation(u, 1.8, s * (thick / 2 + 0.08)).multiply(m));
          shop.put(p.icing, box(0.14, 1.2, 0.1), Matrix.Translation(u, 1.8, s * (thick / 2 + 0.14)).multiply(m));
        }
        for (let u = -len / 2 + 0.4; u < len / 2; u += 0.8) shop.put(p.icing, ballGeo(0.2, 6), Matrix.Translation(u, 0.5 + Math.abs(Math.sin(u * 2)) * 0.2, s * (thick / 2 + 0.05)).multiply(m));
        for (let k = 0; k < 4; k++) {
          const u = -len / 2 + 0.8 + hash(seed * 7 + k + s * 3, 3) * (len - 1.6);
          shop.put(p.gum[k % 3], turn(new Profile([[0, 0.34], [0.3, 0.3], [0.55, 0]]), 10, 2), at(0, 0, 0, 0, 1, 1, 1, -s * Math.PI / 2).multiply(Matrix.Translation(u, 3.3 + hash(k, 4) * 0.8, s * thick / 2)).multiply(m));
        }
      }
    };
    if (ruinA) gingerWall(ruinA, 1);
    if (ruinB) gingerWall(ruinB, 2);
    if (ruinA || ruinB) {
      // the fallen roof panel with iced shingles, crumbs and gumdrops lying about, candy canes stuck in the snow
      const roofDrawn = !inZone(40, 37, 1) && !nearCollider(40, 37, 0.5);
      if (roofDrawn) {
        const rm = at(40, 0.4, 37.5, 0.25, 1, 1, 1, 0.22);
        shop.put(p.ginger, box(7, 0.45, 4.6), rm);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) shop.put(p.icing, ballGeo(0.22, 6), Matrix.Translation(-3.1 + c * 0.88, 0.5, -1.7 + r * 1.1).multiply(rm));
      }
      for (let k = 0; k < 14; k++) {
        const x = 32 + hash(k, 641) * 12, z = 24 + hash(k, 642) * 13;
        if (inZone(x, z, 0.5) || nearCollider(x, z, 0.4)) continue;
        if (k % 3 === 0) shop.put(p.gum[k % 3], turn(new Profile([[0, 0.4], [0.35, 0.35], [0.65, 0]]), 10, 2), at(x, 0, z));
        else block(shop, p.ginger, x, 0, z, 0.8 + hash(k, 643) * 0.5, 0.45, 0.6 + hash(k, 644) * 0.4, k);
      }
      for (const [x, z] of [[31, 26], [46, 32], [41, 36]] as const) {
        if (inZone(x, z, 0.6) || nearCollider(x, z, 0.3)) continue;
        const H = 4.2, r = 0.32;
        for (let s = 0; s < 8; s++) shop.put(s % 2 ? p.mint : p.icing, turn(new Profile([[0, r], [H / 8, r]]), 10, 1), at(x, (s * H) / 8, z));
        const hook: Vector3[] = [];
        for (let j = 0; j <= 10; j++) { const t = (j / 10) * Math.PI; hook.push(new Vector3(x + (1 - Math.cos(t)) * 0.7, H + Math.sin(t) * 0.8, z)); }
        shop.put(p.mint, tube(hook, () => r, 10));
      }
    }

    // ---- the ring pines: a flocked pine on every tree collider, short at the front so the field shows, tall at the back
    const sorted = ringPines.slice().sort((a, b) => Math.atan2(a.center.z, a.center.x) - Math.atan2(b.center.z, b.center.x));
    const ringH = new Map<Obstacle, number>();
    sorted.forEach((o, k) => {
      const { x, z } = o.center;
      const back = Math.max(0, Math.min(1, (z + 20) / 70));
      const h = 5 + back * 5 + hash(k, 651) * 2.5;
      ringH.set(o, h);
      xmasPine(shop, p, x, height(x, z), z, h, k, 10, k % 5 === 0);
    });
    // the fairy lights strung from pine to pine round the ring
    for (let k = 0; k < sorted.length; k++) {
      const a = sorted[k], b = sorted[(k + 1) % sorted.length];
      const d = Math.hypot(a.center.x - b.center.x, a.center.z - b.center.z);
      if (d > 16 || d < 1) continue;
      const ya = lightHeight(ringH.get(a)!), yb = lightHeight(ringH.get(b)!);
      const sag = 0.6 + d * 0.06;
      const path: Vector3[] = [];
      for (let j = 0; j <= 12; j++) {
        const t = j / 12;
        path.push(new Vector3(a.center.x + (b.center.x - a.center.x) * t, ya + (yb - ya) * t - Math.sin(t * Math.PI) * sag, a.center.z + (b.center.z - a.center.z) * t));
      }
      shop.put(p.lacquer, tube(path, () => 0.04, 4));
      const bulbs = Math.max(2, Math.floor(d / 1.3));
      for (let j = 1; j < bulbs; j++) {
        const t = j / bulbs;
        const x = a.center.x + (b.center.x - a.center.x) * t, z = a.center.z + (b.center.z - a.center.z) * t;
        const y = ya + (yb - ya) * t - Math.sin(t * Math.PI) * sag;
        shop.put(p.bulbs[(k + j) % 4], turn(new Profile([[0, 0], [0.1, 0.16], [0.34, 0.12], [0.45, 0]]), 6, 1), at(x, y - 0.42, z));
      }
    }

    // ---- the toy train's track round the board, between the pines
    const trackFree = (a: number) => {
      const x = Math.cos(a) * TRACK_R, z = Math.sin(a) * TRACK_R;
      return onBoard(x, z, 2) && !nearCollider(x, z, 1.2);
    };
    const NT = 150;
    let trackOk = true;
    for (let k = 0; k < NT; k++) if (!trackFree((k / NT) * Math.PI * 2)) { trackOk = false; break; }
    if (trackOk && flat) {
      for (let k = 0; k < NT; k++) {
        const a = ((k + 0.5) / NT) * Math.PI * 2, chord = 2 * Math.sin(Math.PI / NT) * TRACK_R + 0.04;
        const x = Math.cos(a) * TRACK_R, z = Math.sin(a) * TRACK_R, ry = -a - Math.PI / 2;
        shop.put(p.maple, box(chord, 0.12, 2.2), at(x, 0, z, ry), { pick: true });
        for (const off of [-0.55, 0.55]) {
          shop.put(p.walnut, box(chord, 0.02, 0.18), at(Math.cos(a) * (TRACK_R + off), 0.12, Math.sin(a) * (TRACK_R + off), ry), { pick: true });
        }
      }
      // the train, stopped at the back left
      const a0 = 128 * DEG;
      const onTrack = (a: number) => at(Math.cos(a) * TRACK_R, 0.12, Math.sin(a) * TRACK_R, -a - Math.PI / 2);
      const wheels = (base: Matrix, xs: number[]) => {
        for (const wx of xs) for (const s of [-1, 1]) {
          shop.put(p.lacquer, turn(new Profile([[-0.15, 0.55], [0.15, 0.55]]), 14, 1), at(wx, 0.55, s * 0.95, 0, 1, 1, 1, Math.PI / 2).multiply(base));
          shop.put(p.brass, ballGeo(0.18, 6), Matrix.Translation(wx, 0.55, s * 1.12).multiply(base));
        }
      };
      {
        const base = onTrack(a0);
        const L = (x: number, y: number, z: number) => Matrix.Translation(x, y, z).multiply(base);
        wheels(base, [-1.8, 0, 1.8, 3.4]);
        shop.put(p.lacquer, box(7.4, 0.5, 2.0), L(0.6, 0.6, 0));
        shop.put(p.plumLacquer, turn(new Profile([[0, 1.0], [4.4, 1.0]]), 16, 1), at(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2).multiply(L(-0.4, 2.1, 0)));
        for (const bx of [0.4, 2.2, 3.8]) shop.put(p.brass, turn(new Profile([[-0.1, 1.06], [0.1, 1.06]]), 16, 1), at(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2).multiply(L(bx, 2.1, 0)));
        shop.put(p.lacquer, turn(new Profile([[0, 0.3], [0.9, 0.34], [1.4, 0.6], [1.6, 0.6]]), 12, 1), L(3.1, 3.0, 0));
        shop.put(p.brass, ballGeo(0.5, 10), L(1.4, 3.0, 0));
        block(shop, p.plumLacquer, -2.4, 0.85, 0, 2.6, 2.9, 2.3);
        shop.put(p.maple, box(3.2, 0.3, 2.8), L(-2.4, 3.75, 0));
        for (const s of [-1, 1]) shop.put(p.amber, box(1.2, 1.0, 0.1), L(-2.4, 2.4, s * 1.18));
        shop.put(p.amber, ballGeo(0.42, 10), L(4.1, 2.1, 0));
        shop.put(p.brass, turn(new Profile([[-0.1, 0.5], [0.1, 0.5]]), 12, 1), at(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2).multiply(L(4.05, 2.1, 0)));
        shop.put(p.maple, cutout([[-1, 0], [1, 0], [0.4, 0.9], [-0.4, 0.9]], 0.9), at(0, 0, 0, Math.PI / 2).multiply(L(4.4, 0.2, 0)));
        shop.put(p.flock, ballGeo(0.8, 8), L(3.2, 4.9, 0).multiply(Matrix.Identity()));
        glowPool(shop, p, Math.cos(a0 + 0.1) * TRACK_R, 0, Math.sin(a0 + 0.1) * TRACK_R, 2.2);
      }
      // the wagons: one of presents, one carrying a little pine, one of logs
      for (let j = 1; j <= 3; j++) {
        const a = a0 - (j * 7.6) / TRACK_R;
        const base = onTrack(a);
        const L = (x: number, y: number, z: number) => Matrix.Translation(x, y, z).multiply(base);
        wheels(base, [-1.7, 1.7]);
        shop.put(p.tents[j % 3], box(5.6, 0.7, 2.2), L(0, 0.6, 0));
        shop.put(p.walnut, box(0.6, 0.2, 0.2), L(3.1, 0.8, 0));
        if (j === 1) {
          for (const [px, w, hh, k] of [[-1.5, 1.6, 1.3, 0], [0.4, 1.8, 1.7, 1], [1.9, 1.2, 1.0, 2]] as const) {
            shop.put(p.papers[k], box(w, hh, 1.6), L(px, 1.3, 0));
            shop.put(p.ribbon, box(w + 0.04, hh + 0.04, 0.24), L(px, 1.28, 0));
            shop.put(p.ribbon, box(0.24, hh + 0.04, 1.64), L(px, 1.28, 0));
          }
        } else if (j === 2) {
          const m = L(0, 1.3, 0);
          const v = Vector3.TransformCoordinates(Vector3.Zero(), m);
          xmasPine(shop, p, v.x, v.y, v.z, 4.2, 900, 8, true);
        } else {
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - r; c++) {
            shop.put(p.oak, turn(new Profile([[0, 0.34], [4.8, 0.34]]), 8, 1), at(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2).multiply(L(-2.4, 1.65 + r * 0.6, -0.68 + c * 0.68 + r * 0.34)));
          }
        }
      }
    }

    // ---- the tents: two camps of felt ridge tents with lanterns in their doors, at the left and right ends of the board's front,
    // past the zones' front edge and outside the track; each faces the glade
    const tentSpots: Pt[] = [];
    for (const side of [-1, 1]) {
      let i = 0;
      for (let deg = 222; deg <= 262 && i < 4; deg += 3.5) {
        const a = (side < 0 ? deg : 540 - deg) * DEG;
        for (const r of [65.2, 69]) {
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (inZone(x, z, 2.4) || nearCollider(x, z, 2.6) || !onBoard(x, z, 2.4)) continue;
          if (tentSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5.6)) continue;
          // the door looks back at the middle of the board
          const ry = Math.atan2(x, z);
          tent(shop, p, x, height(x, z), z, ry + (hash(i + side * 9, 671) - 0.5) * 0.3, i + (side > 0 ? 3 : 0));
          tentSpots.push([x, z]);
          if (i % 2 === 0) {
            const lx = x * 0.955 + Math.cos(a + Math.PI / 2) * 2.4, lz = z * 0.955 + Math.sin(a + Math.PI / 2) * 2.4;
            if (!inZone(lx, lz, 0.5) && !nearCollider(lx, lz, 0.6) && Math.abs(Math.hypot(lx, lz) - TRACK_R) > 1.4) {
              shop.put(p.walnut, turn(new Profile([[0, 0.16], [1.9, 0.12], [2.0, 0.22]]), 8, 1), at(lx, 0, lz));
              shop.put(p.amber, ballGeo(0.26, 8), at(lx, 2.25, lz));
              glowPool(shop, p, lx, 0, lz, 1.8);
              tentSpots.push([lx, lz]);
            }
          }
          i++;
        }
      }
    }

    // ---- the wood: flocked pines planted round the outside of the ring, low at the front, tall at the back; nowhere on a zone or a prop
    {
      const ringR = sorted.length ? Math.min(...sorted.map((o) => Math.hypot(o.center.x, o.center.z))) : 52;
      let cell = 0;
      for (let gx = -86; gx <= 86; gx += 4.6) for (let gz = -86; gz <= 86; gz += 4.6) {
        cell++;
        const x = gx + (hash(cell, 661) - 0.5) * 3, z = gz + (hash(cell, 662) - 0.5) * 3;
        const r = Math.hypot(x, z);
        if (r < ringR + 2.5 || !onBoard(x, z, 2)) continue;
        if (trackOk && Math.abs(r - TRACK_R) < 2.6) continue;
        if (inZone(x, z, 1.5) || nearCollider(x, z, 2.5)) continue;
        if (x > 28 && x < 51 && z > 19 && z < 42) continue;
        if (tentSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 4.2)) continue;
        if (hash(cell, 663) > 0.5) continue;
        const back = Math.max(0, Math.min(1, (z + 10) / 60));
        const h = 3 + back * 6.5 + hash(cell, 664) * 2;
        xmasPine(shop, p, x, height(x, z), z, h, 2000 + cell, 8);
      }
    }


    // ---- every other collider: a wrapped present on a box, a pine (or a snowman for a big one) on a cylinder
    otherBoxes.forEach((o, k) => {
      const y = height(o.center.x, o.center.z), w = o.halfX * 2, d = o.halfZ * 2, hh = 1.5 + Math.min(w, d) * 0.5;
      shop.put(p.papers[k % 3], box(w, hh, d), at(o.center.x, y, o.center.z));
      shop.put(p.ribbon, box(w + 0.06, hh + 0.04, Math.min(0.5, d * 0.2)), at(o.center.x, y, o.center.z));
      shop.put(p.ribbon, box(Math.min(0.5, w * 0.2), hh + 0.04, d + 0.06), at(o.center.x, y, o.center.z));
    });
    otherCyl.forEach((o, k) => {
      const { x, z } = o.center, y = height(x, z), r = o.radius;
      if (r <= 1.6) { xmasPine(shop, p, x, y, z, 4 + r * 3 + hash(k, 681) * 2, 3000 + k, 10); return; }
      // a big collider out in the wood: a giant flocked pine (its foot the collider's size)
      if (Math.hypot(x, z) > 56) { xmasPine(shop, p, x, y, z, Math.min(20, r * 3.6), 3100 + k, 10, true); return; }
      shop.put(p.flock, ballGeo(r, 14), at(x, y + r * 0.85, z, 0, 1, 0.9, 1));
      shop.put(p.flock, ballGeo(r * 0.72, 14), at(x, y + r * 2.25, z));
      shop.put(p.flock, ballGeo(r * 0.5, 12), at(x, y + r * 3.25, z));
      shop.put(p.lacquer, turn(new Profile([[0, r * 0.4], [r * 0.08, r * 0.6], [r * 0.12, r * 0.4], [r * 0.6, r * 0.38], [r * 0.64, 0]]), 14, 1), at(x, y + r * 3.62, z));
      shop.put(p.ochre, turn(new Profile([[0, r * 0.1], [r * 0.5, 0]]), 8, 1), at(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2).multiply(at(x, y + r * 3.25, z - r * 0.45)));
    });

    // ---- the cookie path from the field to the church door: gingerbread biscuits with an icing rim
    {
      const path: Pt[] = [[-3, 6], [-6, 12], [-3, 18], [5, 22], [5, 26]];
      let k = 0;
      for (let i = 1; i < path.length; i++) {
        const [ax, az] = path[i - 1], [bx, bz] = path[i], len = Math.hypot(bx - ax, bz - az);
        for (let s = 0; s < len; s += 1.9, k++) {
          const x = ax + ((bx - ax) * s) / len + (hash(k, 691) - 0.5) * 0.8, z = az + ((bz - az) * s) / len + (hash(k, 692) - 0.5) * 0.8;
          if (inZone(x, z, 0.3) || nearCollider(x, z, 0.8)) continue;
          const r = 0.65 + hash(k, 693) * 0.2, y = height(x, z);
          shop.put(p.cookie, turn(new Profile([[0, r], [0.1, r]]), 14, 1), at(x, y + 0.03, z), { pick: true });
          shop.put(p.icing, turn(new Profile([[-0.03, r * 0.82], [0.03, r * 0.82]]), 14, 1), at(x, y + 0.14, z));
        }
      }
    }

    // ---- under the tree: wrapped presents and glass baubles on the bench round the board
    for (const [x, z, w, hh, d, ry, k] of [[-86, -28, 14, 10, 12, 0.3, 0], [-80, -50, 8, 6, 8, -0.4, 2], [84, -18, 12, 12, 12, -0.25, 1], [90, 8, 9, 7, 10, 0.5, 2]] as const) {
      const y = BENCH_Y;
      shop.put(p.papers[k], box(w, hh, d), at(x, y, z, ry));
      shop.put(p.ribbon, box(w + 0.1, hh + 0.08, 1.4), at(x, y, z, ry));
      shop.put(p.ribbon, box(1.4, hh + 0.08, d + 0.1), at(x, y, z, ry));
      for (const s of [-1, 1]) shop.put(p.ribbon, ballGeo(1.4, 10), at(s * 1.2, hh + 0.6, 0).multiply(at(x, y, z, ry + s * 0.3, 1.2, 0.6, 0.7)));
    }
    for (const [x, z, r, k] of [[78, -46, 5, 0], [-74, 30, 4.2, 1], [72, 40, 3.6, 1], [-68, -66, 3.4, 0]] as const) {
      shop.put(p.glass[k], ballGeo(r, 20), at(x, BENCH_Y + r, z));
      shop.put(p.brass, turn(new Profile([[0, r * 0.26], [r * 0.3, r * 0.26], [r * 0.36, r * 0.12]]), 12, 1), at(0, r * 0.9, 0).multiply(at(x, BENCH_Y + r, z, 0, 1, 1, 1, 1.25)));
    }

    shop.finish();
    return undo;
  },
};
export default design;
