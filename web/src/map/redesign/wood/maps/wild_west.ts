// Wild West, Turned wood: "the shooting-gallery town". The desert town is a wooden fairground shooting gallery: every shopfront is a
// painted pop-up flat with a bullseye on its false front and plain struts propping it from behind, the red mesas are stacked plywood
// contour boards with a target popped up on top, the rock arches are cut-out boards with a bullseye at the crown, the hoodoos are turned
// rock stacks, the cacti are turned saguaros on round feet, the chapel's rose window is a target. A rail of tin ducks runs along the
// near lip of the board, a cork rifle lies on the counter in front, and a striped booth valance hung with bulbs crowns the painted desert.
// Layout (kept): every shopfront, the chapel, the mesas, the arch piers, the hoodoos and the rim cacti are drawn on the colliders the old
// builder (map/tabs/wild_west.ts) leaves in the layout; they are read at run time. The island is the old round floor (r 55), pushed out
// under every placement zone and every box collider.
import { Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, resin,
  rgb, room, sheet, turn, workbench, type Geo, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

const BENCH_Y = -10;
const FLOOR_R = 55.5;
// late afternoon: a warm, low sun from the side
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1.0, 0.86, 0.7), lampPower: 1.75, fillPower: 0.45, haze: 9, sun: { up: 28, turn: 40 } };

interface Paints extends HousePaints {
  ground: Paint; rut: Paint; scrub: Paint; ink: Paint; white: Paint; target: Paint; rust: Paint; rustTop: Paint; rustBand: Paint;
  cactus: Paint; cactusDark: Paint; bulb: Paint; pane: Paint; flats: Paint[]; duck: Paint; stripe: Paint;
}

function galleryPaints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const toy = (name: string, c: [number, number, number]) => shop.paint(name, rgb(...c), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.08 });
  return {
    ...h,
    // the desert floor: a pale bleached felt, cool enough that neither army's enamel sinks into it
    ground: shop.paint("desertFelt", rgb(0.98, 0.87, 0.6), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.1 }),
    rut: shop.paint("rutFelt", rgb(0.86, 0.68, 0.44), { rough: 1, texture: h.felt, tile: 3, glow: 0.08 }),
    scrub: shop.paint("scrubFelt", rgb(0.6, 0.76, 0.38), { rough: 1, texture: h.felt, tile: 3.5, glow: 0.07 }),
    ink: shop.paint("ink", rgb(0.1, 0.07, 0.05), { rough: 0.3, glow: 0 }),
    white: shop.paint("chapelWhite", rgb(0.97, 0.95, 0.9), { rough: 0.35, texture: h.grain, tile: 3, glow: 0.1 }),
    target: shop.paint("targetOrange", rgb(1, 0.52, 0.12), { rough: 0.3, glow: 0.1 }),
    rust: shop.paint("mesaRust", rgb(0.82, 0.38, 0.2), { rough: 0.5, texture: h.grain, tile: 6, glow: 0.06 }),
    rustTop: shop.paint("mesaTop", rgb(0.9, 0.55, 0.3), { rough: 0.6, texture: h.grain, tile: 6, glow: 0.07 }),
    rustBand: shop.paint("mesaBand", rgb(0.96, 0.78, 0.52), { rough: 0.4, glow: 0.08 }),
    cactus: shop.paint("saguaro", rgb(0.3, 0.68, 0.36), { rough: 0.25, grain: 0.25, glow: 0.08 }),
    cactusDark: shop.paint("saguaroRib", rgb(0.18, 0.46, 0.26), { rough: 0.25, glow: 0.06 }),
    bulb: shop.paint("bulb", rgb(1, 0.92, 0.6), { rough: 0.15, glow: 0.7 }),
    pane: shop.paint("pane", rgb(0.2, 0.3, 0.3), { rough: 0.15, glow: 0.04 }),
    flats: [
      toy("flatMint", [0.5, 0.82, 0.66]),
      toy("flatMustard", [0.96, 0.74, 0.26]),
      toy("flatTeal", [0.26, 0.64, 0.6]),
      toy("flatPeach", [0.98, 0.66, 0.46]),
      toy("flatLilac", [0.7, 0.56, 0.78]),
    ],
    duck: shop.paint("tinDuck", rgb(1, 0.82, 0.2), { rough: 0.2, metal: 0.25, glow: 0.08 }),
    stripe: shop.paint("valanceStripe", rgb(1, 0.46, 0.1), { rough: 0.5, glow: 0.1 }),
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

function ellipse(cx: number, cz: number, rx: number, rz: number, n: number, wob = 0, seed = 0): Pt[] {
  return Array.from({ length: n }, (_, j): Pt => {
    const a = (j / n) * Math.PI * 2, e = 1 + wob * Math.sin(a * 3 + seed) + wob * 0.6 * Math.sin(a * 5 + seed * 2);
    return [cx + Math.cos(a) * rx * e, cz + Math.sin(a) * rz * e];
  });
}

/** A rough polygon of n corners round (cx, cz), radius r, jittered */
function rock(cx: number, cz: number, r: number, n: number, seed: number): Pt[] {
  return Array.from({ length: n }, (_, j): Pt => {
    const a = (j / n) * Math.PI * 2 + hash(seed, 3) * 2, rr = r * (0.92 + hash(seed + j, 4) * 0.14);
    return [cx + Math.cos(a) * rr, cz + Math.sin(a) * rr];
  });
}

/** A target: flat rings, cream / orange / cream / ink, centred on the local origin with its face along local z (both ways) */
function bullseye(shop: SetShop, p: Paints, place: Matrix, r: number): void {
  const rings: Array<[Paint, number, number]> = [[p.white, 1, 0.1], [p.target, 0.76, 0.14], [p.white, 0.52, 0.18], [p.target, 0.28, 0.22]];
  for (const [paint, f, t] of rings) shop.put(paint, turn(new Profile([[-t, r * f], [t, r * f]]), 28, 1), at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2).multiply(place));
  // a brass rim
  shop.put(p.brass, turn(new Profile([[-0.08, r * 1.06], [0.08, r * 1.06]]), 28, 1), at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2).multiply(place));
}

/** A strut: a square oak stick from a to b (local points), placed by `base` */
function strut(shop: SetShop, paint: Paint, base: Matrix, a: [number, number, number], b: [number, number, number], t = 0.32): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  // +y tilted toward +z by rx, then turned about y toward x
  const rx = Math.atan2(Math.hypot(dx, dz), dy), ry = Math.atan2(dx, dz);
  shop.put(paint, box(t, len, t), at(a[0], a[1], a[2], ry, 1, 1, 1, rx).multiply(base));
}

/** A turned saguaro on a round maple foot, h tall, with one or two arms */
function saguaro(shop: SetShop, p: Paints, x: number, y: number, z: number, h: number, seed: number): void {
  const r = 0.42 + hash(seed, 61) * 0.12;
  shop.put(p.maple, turn(new Profile([[0, r * 2.1], [0.22, r * 2.15], [0.36, r * 1.6], [0.42, 0]]), 16, 1), at(x, y, z));
  const trunk = new Profile([[0, r], [h * 0.5, r * 1.02], [h - r * 0.9, r * 0.98], [h - r * 0.3, r * 0.7], [h, 0]]);
  shop.put(p.cactus, turn(trunk, 10, 2), at(x, y + 0.36, z, hash(seed, 62) * Math.PI));
  const arms = hash(seed, 63) < 0.45 ? 1 : 2;
  for (let k = 0; k < arms; k++) {
    const yaw = hash(seed, 64) * Math.PI * 2 + k * Math.PI, ax = Math.cos(yaw), az = Math.sin(yaw);
    const ay = y + 0.36 + h * (0.36 + hash(seed + k, 65) * 0.2), out = 0.95, up = h * (0.24 + hash(seed + k, 66) * 0.14), ar = r * 0.72;
    // the elbow: a short capsule lying out from the trunk, then the arm turning up
    shop.put(p.cactus, turn(new Profile([[-out / 2 - ar, 0], [-out / 2, ar], [out / 2, ar], [out / 2 + ar, 0]]), 10, 2),
      at(x + ax * out * 0.55, ay, z + az * out * 0.55, -yaw, 1, 1, 1, 0, Math.PI / 2));
    shop.put(p.cactus, turn(new Profile([[0, ar], [up - ar * 0.5, ar * 0.95], [up, 0]]), 10, 2), at(x + ax * (out + 0.1), ay, z + az * (out + 0.1)));
  }
  // a brass hinge pin at the foot: it pops up like every target in the booth
  shop.put(p.brass, box(r * 2.6, 0.22, 0.22), at(x, y + 0.36, z - r * 1.4));
}

/** A small barrel cactus for a little collider */
function barrel(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number): void {
  shop.put(p.maple, turn(new Profile([[0, r * 1.25], [0.2, r * 1.25], [0.3, 0]]), 14, 1), at(x, y, z));
  shop.put(p.cactus, turn(new Profile([[0, r * 0.8], [r * 0.6, r], [r * 1.2, r * 0.8], [r * 1.5, 0]]), 9, 2), at(x, y + 0.28, z));
  shop.put(p.target, ballGeo(r * 0.22, 8), at(x, y + 0.28 + r * 1.45, z));
}

/** A shopfront flat on a box collider: body, a painted false front with a bullseye, porch, struts behind the false front */
function shopfront(shop: SetShop, p: Paints, o: Obstacle & { type: "box" }, k: number): void {
  const { x: cx, z: cz } = o.center;
  const f = cz < 0 ? 1 : -1;
  const base = at(cx, 0, cz, f > 0 ? 0 : Math.PI);
  const L = (lx: number, ly: number, lz: number, ry = 0, rx = 0) => at(lx, ly, lz, ry, 1, 1, 1, rx).multiply(base);
  const W = o.halfX * 2, HZ = o.halfZ;
  const PD = 2.4, front = HZ - PD, back = -HZ;
  const paint = p.flats[k % p.flats.length];
  const trim = p.flats[(k + 2) % p.flats.length];
  const h = 8.6 + hash(k, 2) * 1.4, rise = 3.8 + hash(k, 4) * 1.2, T = h + rise;
  // the body
  shop.put(paint, box(W - 0.3, h, front - back), L(0, 0, (front + back) / 2));
  shop.put(p.walnut, box(W - 0.1, 0.35, front - back), L(0, h, (front + back) / 2));
  for (let j = 1; j < 5; j++) shop.put(trim, box(W - 0.1, 0.12, 0.5), L(0, h + 0.32, back + (j * (front - back)) / 5));
  for (let y = 1.2; y < h - 0.4; y += 1.4) shop.put(trim, box(W - 0.2, 0.1, 0.06), L(0, y, back - 0.02));
  // the false front: a cut board taller than the body, its top stepped, arched or gabled
  const hw = W / 2 - 0.05;
  let top: Pt[];
  const v = k % 3;
  if (v === 0) top = [[hw, T], [hw * 0.45, T], [hw * 0.45, T + 1.3], [-hw * 0.45, T + 1.3], [-hw * 0.45, T], [-hw, T]];
  else if (v === 1) {
    top = [[hw, T], [hw * 0.55, T]];
    for (let j = 1; j < 12; j++) { const a = (j / 12) * Math.PI; top.push([Math.cos(a) * hw * 0.55, T + Math.sin(a) * hw * 0.42]); }
    top.push([-hw * 0.55, T], [-hw, T]);
  } else top = [[hw, T], [0, T + hw * 0.32], [-hw, T]];
  const outline: Pt[] = [[-hw, 0], [hw, 0], ...top];
  shop.put(paint, cutout(outline, 0.5), L(0, 0, front + 0.25));
  // a trim cap along the false front's shoulders and edges
  shop.put(trim, box(0.36, T, 0.62), L(hw - 0.12, 0, front + 0.25));
  shop.put(trim, box(0.36, T, 0.62), L(-hw + 0.12, 0, front + 0.25));
  shop.put(trim, box(W - 0.1, 0.3, 0.7), L(0, h - 0.15, front + 0.3));
  // the sign board with painted letters, and the bullseye above it
  const sw = Math.min(6, W - 2.2);
  shop.put(p.white, box(sw, 1.3, 0.16), L(0, h - 1.9, front + 0.56));
  for (let j = 0; j < 5; j++) {
    const lw = 0.5 + hash(k * 7 + j, 5) * 0.4;
    shop.put(p.ink, box(lw, 0.6, 0.06), L(-sw / 2 + 0.6 + (j + 0.5) * ((sw - 1.2) / 5), h - 1.6, front + 0.66));
  }
  const br = Math.min(rise * 0.42, W * 0.2);
  bullseye(shop, p, L(0, h + rise * 0.5, front + 0.5), br);
  // windows: two up, two down either side of the door
  for (const [wy, us] of [[4.3, [-W * 0.3, W * 0.3]], [0.9, [-W * 0.32, W * 0.32]]] as const) {
    for (const u of us) {
      shop.put(p.white, box(1.7, 2.2, 0.14), L(u, wy, front + 0.56));
      shop.put(p.pane, box(1.3, 1.8, 0.1), L(u, wy + 0.2, front + 0.66));
      shop.put(p.white, box(0.12, 1.8, 0.06), L(u, wy + 0.2, front + 0.72));
    }
  }
  shop.put(p.walnut, box(1.7, 2.9, 0.14), L(0, 0.25, front + 0.6));
  shop.put(p.brass, ballGeo(0.14, 8), L(0.5, 1.5, front + 0.72));
  // the porch: a maple deck, turned posts, an oak roof; a cream rail on every other one
  shop.put(p.maple, box(W - 0.2, 0.25, PD), L(0, 0, front + PD / 2));
  const post = turn(new Profile([[0, 0.24], [0.3, 0.2], [2.9, 0.16], [3.1, 0.22], [3.2, 0.22]]), 10, 1);
  for (let j = 0; j < 4; j++) shop.put(p.oak, post, L(-W / 2 + 0.5 + (j * (W - 1)) / 3, 0.25, HZ - 0.3));
  shop.put(p.oak, box(W, 0.25, PD + 0.3), L(0, 3.45, front + PD / 2 + 0.1));
  if (k % 2 === 0) {
    shop.put(p.white, box(W - 0.4, 0.14, 0.14), L(0, 4.5, HZ - 0.25));
    for (let j = 0; j <= 10; j++) shop.put(p.white, box(0.1, 0.8, 0.1), L(-W / 2 + 0.3 + (j * (W - 0.6)) / 10, 3.7, HZ - 0.25));
  }
  // the struts propping the false front from behind, above the roof: a stage flat seen from the back
  for (const u of [-W * 0.3, W * 0.3]) {
    strut(shop, p.oak, base, [u, h + 0.35, front - rise * 0.75], [u, T - 0.4, front - 0.05]);
    shop.put(p.brass, box(0.5, 0.5, 0.12), L(u, T - 0.7, front - 0.06));
  }
  shop.put(p.oak, box(W - 1, 0.3, 0.3), L(0, h + 0.35, front - rise * 0.75 - 0.1));
  // the back wall: a plain plywood door and two boarded windows
  shop.put(p.oak, box(1.6, 2.6, 0.1), L(0, 0, back - 0.02));
  for (const u of [-W * 0.28, W * 0.28]) shop.put(p.walnut, box(1.4, 1.6, 0.1), L(u, h - 3.2, back - 0.02));
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "wwwood");
    const p = galleryPaints(shop);
    const undo = room(shop, LOOK);

    // ---- the painted desert behind: a hot blue sky, far rust mesas, a bullseye sun
    const painting = paintBackdrop(scene, "wwwood_backdropTex", {
      skyTop: "#2f9be6", skyLow: "#ffe7b8", cloud: "#ffffff", clouds: 5, hills: ["#f0b27a", "#e39a62"],
    });
    {
      const ctx = painting.getContext() as CanvasRenderingContext2D;
      const W = 2048, H = 512;
      // flat-topped mesas, far then near
      const mesas: Array<[number, number, number, number, string]> = [
        [120, 330, 260, 110, "#c8673e"], [520, 300, 200, 140, "#b85a36"], [930, 340, 320, 90, "#cc6d42"], [1380, 290, 240, 150, "#b45434"],
        [1760, 320, 220, 120, "#c4623c"],
      ];
      for (const [x, y, w, hh, col] of mesas) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.62, H * 0.86); ctx.lineTo(x - w * 0.5, y + hh * 0.35); ctx.lineTo(x - w * 0.42, y); ctx.lineTo(x + w * 0.4, y);
        ctx.lineTo(x + w * 0.48, y + hh * 0.3); ctx.lineTo(x + w * 0.6, H * 0.86); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,220,170,0.35)";
        ctx.fillRect(x - w * 0.44, y + hh * 0.22, w * 0.86, 6);
        ctx.fillRect(x - w * 0.47, y + hh * 0.5, w * 0.92, 5);
      }
      // the sun: a painted target
      const sx = W * 0.7, sy = H * 0.24;
      for (const [r, col] of [[62, "#fff3cc"], [47, "#ffa940"], [32, "#fff3cc"], [17, "#ff8a1f"]] as const) {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
      // a near band of pale dunes
      ctx.fillStyle = "#f2c98e";
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, H * 0.86 - Math.sin(x / 180) * 10 - Math.sin(x / 67 + 1) * 4);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      painting.update();
    }
    const BD = { radius: 118, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 46 };
    backdrop(shop, p, painting, BD);
    workbench(shop, p, BENCH_Y);

    // ---- the booth: a scalloped striped valance along the backdrop's top edge, bulbs along it, turned posts at its ends
    {
      const n = 56, R = BD.radius - 0.8;
      for (let j = 0; j < n; j++) {
        const a0 = BD.a0 + ((BD.a1 - BD.a0) * j) / n, a1 = BD.a0 + ((BD.a1 - BD.a0) * (j + 1)) / n, am = (a0 + a1) / 2;
        const half = Math.sin((a1 - a0) / 2) * R + 0.05;
        // a striped panel with a scalloped lower edge
        const panel: Pt[] = [[half, 6], [-half, 6], [-half, 0]];
        for (let q = 1; q < 8; q++) { const t = q / 8; panel.push([-half + t * half * 2, -Math.sin(t * Math.PI) * 2.2]); }
        panel.push([half, 0]);
        const x = Math.cos(am) * R, z = Math.sin(am) * R;
        shop.put(j % 2 ? p.white : p.stripe, cutout(panel, 0.3), at(x, BD.y1 - 6, z, -am - Math.PI / 2));
        shop.put(p.bulb, ballGeo(0.6, 10), at(Math.cos(am) * (R - 0.6), BD.y1 - 8.4, Math.sin(am) * (R - 0.6)));
      }
      for (const a of [BD.a0, BD.a1]) {
        const x = Math.cos(a) * (BD.radius - 2), z = Math.sin(a) * (BD.radius - 2);
        shop.put(p.oak, turn(new Profile([[0, 2.2], [1.2, 2.2], [1.6, 1.4], [BD.y1 - BENCH_Y - 4, 1.2], [BD.y1 - BENCH_Y - 2, 1.8], [BD.y1 - BENCH_Y, 1.6]]), 16, 2), at(x, BENCH_Y, z));
        shop.put(p.brass, ballGeo(2, 14), at(x, BD.y1 + 1.8, z));
      }
    }

    // ---- the island's outline: the old round floor, pushed out under every zone and every box collider
    const rects = [
      ...(layout.placementZones ?? layout.zones).map((zn) => [
        zn.center.x - zn.size.x / 2, zn.center.x + zn.size.x / 2, zn.center.z - zn.size.z / 2, zn.center.z + zn.size.z / 2,
      ] as const),
      ...layout.obstacles.map((o) => {
        const hx = o.type === "box" ? o.halfX : o.radius, hz = o.type === "box" ? o.halfZ : o.radius;
        return [o.center.x - hx, o.center.x + hx, o.center.z - hz, o.center.z + hz] as const;
      }),
    ];
    const STEP = 2;
    const raw = Array.from({ length: 360 / STEP }, (_, k) => {
      const a = k * STEP * DEG;
      let r = FLOOR_R;
      for (const [x0, x1, z0, z1] of rects) { const t = rayExit(a, x0, x1, z0, z1); if (t > 0) r = Math.max(r, t + 1.5); }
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

    // ---- the board: pale desert felt on thick plywood standing on the bench
    const rim = outlineAt(0);
    let flat = true;
    for (let x = -66; x <= 66 && flat; x += 3) for (let z = -66; z <= 66; z += 3) if (Math.abs(height(x, z)) > 0.01) { flat = false; break; }
    if (flat) shop.put(p.ground, cap(rim, 0), undefined, { pick: true });
    else shop.put(p.ground, sheet(height, -70, 70, -70, 70, 1, (x, z) => onBoard(x, z, -0.3)), undefined, { pick: true });
    shop.put(p.ply, plyWall(rim, 0, BENCH_Y, { ply: 1.1 }));
    shop.put(p.walnut, plyWall(outlineAt(0.1), 0.08, -0.35, { ply: 99 }));

    // the street: wagon ruts and hoof-trodden patches along the middle, sage scrub felt round the edge
    for (const rz of [-2.6, -1.2, 1.2, 2.6]) {
      shop.put(p.rut, cap([[-44, rz - 0.22], [44, rz - 0.22], [44, rz + 0.22], [-44, rz + 0.22]], 0.015), undefined, { pick: true });
    }
    // the ground is matt, past the house gloss: under the strong desert lamp a glossy pale felt washed out to a glare round the armies
    p.ground.mat.roughness = p.rut.mat.roughness = 0.9;
    // hoofprints: a horse's trail down the street between the ruts and out round the town, little felt horseshoes in pairs
    {
      const shoe: Geo = { p: [], i: [] };
      const n = 8;
      for (let j = 0; j <= n; j++) {
        const a = -0.2 * Math.PI + (j / n) * 1.4 * Math.PI;
        shoe.p.push(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.38, Math.cos(a) * 0.52, 0, Math.sin(a) * 0.56);
      }
      for (let j = 0; j < n; j++) { const b = j * 2; shoe.i.push(b, b + 1, b + 3, b, b + 3, b + 2); }
      const up = facing(shoe, () => [0, 1, 0]);
      for (let k = 0; k < 46; k++) {
        const t = k / 45, x = -46 + t * 92, z = Math.sin(t * Math.PI * 3) * 4.2 - 0.4;
        const dx = 92 / 45, dz = Math.cos(t * Math.PI * 3) * 4.2 * Math.PI * 3 / 45, yaw = Math.atan2(dx, dz) + Math.PI / 2;
        const side = k % 2 ? 0.55 : -0.55, nx = (-dz / Math.hypot(dx, dz)) * side, nz = (dx / Math.hypot(dx, dz)) * side;
        if (!onBoard(x, z, 4)) continue;
        shop.put(p.rut, up, at(x + nx, 0.02, z + nz, yaw, 1.5));
      }
    }
    // the gallery's own mark painted in the middle of the street, where the armies meet: a big faint bullseye in rut-brown rings
    {
      const ringGeo = (r: number, w: number, n = 72): Geo => {
        const g: Geo = { p: [], i: [] };
        for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2; g.p.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(a) * (r + w), 0, Math.sin(a) * (r + w)); }
        for (let j = 0; j < n; j++) { const b = j * 2; g.i.push(b, b + 1, b + 3, b, b + 3, b + 2); }
        return facing(g, () => [0, 1, 0]);
      };
      for (const r of [3.2, 6.6, 10]) shop.put(p.rut, ringGeo(r, 0.55), at(0, 0.018, 0));
      shop.put(p.rut, ringGeo(0, 1.3, 24), at(0, 0.018, 0));
    }
    const scrub: Array<[number, number, number, number, number]> = [
      [-46, -10, 5, 7, 0.2], [47, 2, 4, 6, -0.1], [-20, 46, 6, 3, 0.1], [22, 44, 5, 3, -0.2], [-48, 30, 3, 4, 0.3], [12, -50, 6, 3, 0],
      [-14, -46, 5, 3, 0.3], [50, -12, 3, 4, 0],
    ];
    scrub.forEach(([cx, cz, rx, rz, yaw], k) => {
      const o = ellipse(0, 0, rx, rz, 20, 0.08, k).map(([x, z]): Pt => [cx + x * Math.cos(yaw) - z * Math.sin(yaw), cz + x * Math.sin(yaw) + z * Math.cos(yaw)]);
      shop.put(p.scrub, cap(o, 0.01), undefined, { pick: true });
    });

    // ---- any water or pit the layout has
    for (const hz of layout.hazards) {
      const o = "radius" in hz ? ellipse(hz.center.x, hz.center.z, hz.radius, hz.radius, 28) : ([
        [hz.center.x - hz.halfX, hz.center.z - hz.halfZ], [hz.center.x + hz.halfX, hz.center.z - hz.halfZ],
        [hz.center.x + hz.halfX, hz.center.z + hz.halfZ], [hz.center.x - hz.halfX, hz.center.z + hz.halfZ],
      ] as Pt[]);
      resin(shop, o, 0.06, rgb(0.1, 0.7, 0.72), 0.05);
    }

    // ---- sort the colliders
    const boxes = layout.obstacles.filter((o): o is Obstacle & { type: "box" } => o.type === "box");
    const cyl = layout.obstacles.filter((o): o is Obstacle & { type: "cylinder" } => o.type === "cylinder");
    const chapel = boxes.find((o) => Math.hypot(o.center.x - 39, o.center.z - 35) < 0.8);
    const fronts = boxes.filter((o) => o !== chapel && Math.abs(o.halfZ - 5.7) < 0.05);
    const others = boxes.filter((o) => o !== chapel && !fronts.includes(o));
    const mesas = cyl.filter((o) => Math.abs(o.radius - 4.5) < 0.02);
    const piers = cyl.filter((o) => Math.abs(o.radius - 2) < 0.02);
    const hoodoos = cyl.filter((o) => Math.abs(o.radius - 2.1) < 0.02);
    const plants = cyl.filter((o) => !mesas.includes(o) && !piers.includes(o) && !hoodoos.includes(o));

    // ---- the shopfront flats
    [...fronts].sort((a, b) => a.center.z - b.center.z || a.center.x - b.center.x).forEach((o, k) => shopfront(shop, p, o, k));

    // ---- the chapel: a white board church with a target for a rose window
    if (chapel) {
      const { x: cx, z: cz } = chapel.center;
      const W = chapel.halfX * 2 - 0.3, D = chapel.halfZ * 2 - 0.3, H = 7.5;
      block(shop, p.white, cx, 0, cz, W, H, D);
      const gable: Pt[] = [[-W / 2 - 0.5, 0], [W / 2 + 0.5, 0], [0, 4.2]];
      shop.put(p.oak, cutout(gable, D + 0.6), at(cx, H, cz));
      shop.put(p.white, cutout([[-W / 2, 0], [W / 2, 0], [0, 3.6]], 0.3), at(cx, H, cz - D / 2 - 0.1));
      // the tower and steeple at the front
      const tz = cz - D / 2 + 1.6;
      block(shop, p.white, cx, H, tz, 3, 5, 3);
      shop.put(p.brass, turn(new Profile([[0, 0.9], [0.8, 0.7], [1.4, 0]]), 14, 2), at(cx, H + 1.6, tz - 1.3, 0, 1, 1, 1, Math.PI));
      shop.put(p.walnut, turn(new Profile([[0, 2.4], [5.5, 0]]), 4, 1), at(cx, H + 5, tz, Math.PI / 4));
      block(shop, p.brass, cx, H + 10.3, tz, 0.3, 2, 0.3);
      block(shop, p.brass, cx, H + 11.4, tz, 1.3, 0.3, 0.3);
      bullseye(shop, p, at(cx, H - 2.2, cz - D / 2 - 0.12), 1.2);
      shop.put(p.walnut, box(2.2, 3.6, 0.2), at(cx, 0, cz - D / 2 - 0.05));
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) shop.put(p.pane, box(0.2, 2.6, 0.9), at(cx + s * (W / 2 + 0.05), 2.6, cz - D / 2 + 2.5 + j * 3));
    }

    // ---- the mesas: stacked plywood contour boards painted rust, a target popped up on top
    mesas.forEach((o, k) => {
      const { x, z } = o.center;
      let y = 0;
      const tiers: Array<[number, number]> = [[4.8, 3.2], [3.7, 2.8], [2.5, 2.4]];
      tiers.forEach(([r, h], t) => {
        const ox = x + (r - 4.8) * 0.3, oz = z + (r - 4.8) * 0.15;
        const o2 = rock(ox, oz, r, 7, k * 5 + t);
        shop.put(p.rustTop, cap(o2, y + h));
        shop.put(p.rust, plyWall(o2, y + h, y, { ply: 0.7, seed: k + t }));
        y += h;
      });
      const tx = x - 1.3 * 0.3 - 0.4, tz = z - 0.35;
      shop.put(p.brass, box(0.25, 1.6, 0.25), at(tx, y, tz));
      bullseye(shop, p, at(tx, y + 2.6, tz - 0.2), 1.5);
      saguaro(shop, p, x + 2.4, 3.2, z - 3.1, 3.2, 90 + k);
    });

    // ---- the rock arches: a cut board on each pair of piers, its crown lumpy, a bullseye in the crown
    const used = new Set<Obstacle>();
    for (const a of piers) {
      if (used.has(a)) continue;
      const b = piers.find((q) => q !== a && !used.has(q) && Math.hypot(q.center.x - a.center.x, q.center.z - a.center.z) < 8);
      if (!b) continue;
      used.add(a); used.add(b);
      const cx = (a.center.x + b.center.x) / 2, cz = (a.center.z + b.center.z) / 2;
      const dx = b.center.x - a.center.x, dz = b.center.z - a.center.z, half = Math.hypot(dx, dz) / 2;
      const ry = -Math.atan2(dz, dx);
      const H = cz > 0 ? 15 : 12, hole = half - 1.9, spring = H * 0.5, outer = half + 2.1;
      const out: Pt[] = [[-outer, 0], [-hole, 0], [-hole, spring]];
      for (let j = 1; j < 12; j++) { const t = Math.PI - (j / 12) * Math.PI; out.push([Math.cos(t) * hole, spring + Math.sin(t) * hole * 1.3]); }
      out.push([hole, spring], [hole, 0], [outer, 0]);
      // the lumpy outside: shoulders and a crown
      for (let j = 0; j <= 10; j++) {
        const t = j / 10, ux = outer - t * outer * 2;
        const lift = Math.sin(t * Math.PI) * 1.6 + (hash(j + cx, 7) - 0.5) * 0.9;
        out.push([ux * (1 - 0.08 * Math.sin(t * Math.PI)), H - 2 + lift + (j === 0 || j === 10 ? -1.4 : 0)]);
      }
      shop.put(p.rust, cutout(out, 4), at(cx, 0, cz, ry));
      // pale strata bands across the arch's faces
      for (const by of [H * 0.18, H * 0.4]) {
        for (const s of [-1, 1]) for (const side of [-1, 1]) {
          shop.put(p.rustBand, box(outer - hole + 0.05, 0.35, 0.08), Matrix.Translation(side * (outer + hole) / 2, by, s * 2.02).multiply(at(cx, 0, cz, ry)));
        }
      }
      bullseye(shop, p, Matrix.Translation(0, spring + hole * 1.3 + (H - 2 - spring - hole * 1.3) * 0.55, -2.05).multiply(at(cx, 0, cz, ry)), 1.1);
      bullseye(shop, p, Matrix.Translation(0, spring + hole * 1.3 + (H - 2 - spring - hole * 1.3) * 0.55, 2.05).multiply(at(cx, 0, cz, ry)), 1.1);
    }
    // a pier with no partner: a plain rock stack
    for (const o of piers) if (!used.has(o)) hoodoo(shop, p, o.center.x, o.center.z, o.radius, 8, 300 + o.center.x);

    // ---- the hoodoos: turned rock stacks with a boulder balanced on top
    hoodoos.forEach((o, k) => hoodoo(shop, p, o.center.x, o.center.z, o.radius, k === 0 ? 17 : 12 + k * 1.5, k));

    // ---- every other collider: saguaros and barrel cacti, crates for stray boxes
    plants.forEach((o, k) => {
      const y = height(o.center.x, o.center.z);
      if (o.radius > 1.4) hoodoo(shop, p, o.center.x, o.center.z, o.radius, 5 + hash(k, 71) * 3, 50 + k);
      else if (hash(k, 72) < 0.25) barrel(shop, p, o.center.x, y, o.center.z, Math.max(0.7, o.radius));
      else saguaro(shop, p, o.center.x, y, o.center.z, 4 + hash(k, 73) * 2.6, k);
    });
    others.forEach((o, k) => {
      const y = height(o.center.x, o.center.z);
      block(shop, k % 2 ? p.oak : p.maple, o.center.x, y, o.center.z, o.halfX * 2, 1.6 + hash(k, 81), o.halfZ * 2);
      shop.put(p.walnut, box(o.halfX * 2 + 0.05, 0.25, 0.3), at(o.center.x, y + 0.7, o.center.z - o.halfZ));
    });

    // ---- the tin-duck rail along the near lip of the board
    {
      const a0 = 236 * DEG, a1 = 304 * DEG, n = 26;
      const duck: Pt[] = [
        [-1.0, 0], [0.9, 0], [1.1, 0.45], [0.95, 0.85], [0.6, 1.05], [0.85, 1.25], [0.9, 1.45], [0.62, 1.88], [0.35, 1.82],
        [0.22, 1.55], [0.3, 1.2], [0, 1.0], [-0.7, 0.95], [-1.3, 1.35], [-1.25, 0.7],
      ];
      for (let j = 0; j < n; j++) {
        const a = a0 + ((a1 - a0) * (j + 0.5)) / n, r = radiusAt(a) + 1.3;
        const x = Math.cos(a) * r, z = Math.sin(a) * r, ry = -a - Math.PI / 2;
        const chord = (2 * Math.sin((a1 - a0) / n / 2) * r) + 0.1;
        // the ledge, bolted to the board's edge
        shop.put(p.maple, box(chord, 0.4, 2.6), at(x, -0.4, z, ry));
        shop.put(p.brass, box(chord, 0.16, 0.16), at(Math.cos(a) * (r + 1.2), 0.25, Math.sin(a) * (r + 1.2), ry));
        if (j % 2) continue;
        const down = hash(j, 91) < 0.3;
        const s = 1.25;
        const m = Matrix.Scaling(s, s, 1).multiply(at(x, 0, z, ry + (j % 4 ? 0 : Math.PI), 1, 1, 1, down ? -Math.PI / 2 + 0.05 : 0));
        shop.put(p.duck, cutout(duck, 0.35), m);
        shop.put(p.ink, ballGeo(0.12, 6), Matrix.Translation(0.55, 1.55, 0.2).multiply(m));
        shop.put(p.ink, ballGeo(0.12, 6), Matrix.Translation(0.55, 1.55, -0.2).multiply(m));
        shop.put(p.target, box(0.4, 0.18, 0.24), Matrix.Translation(1.02, 1.42, -0.12).multiply(m));
      }
    }

    // ---- the counter in front, with the cork rifle lying on it and spent corks
    {
      const cz = -78, top = -4.8;
      shop.put(p.walnut, box(64, top - BENCH_Y, 7), at(0, BENCH_Y, cz));
      shop.put(p.stripe, box(64.2, 1.2, 0.2), at(0, top - 2.4, cz - 3.55));
      shop.put(p.white, box(64.2, 1.2, 0.2), at(0, top - 3.6, cz - 3.55));
      shop.put(p.maple, box(65, 0.4, 7.6), at(0, top, cz));
      const rx = -8, ry = top + 0.4, yaw = 0.18;
      const rifle = at(rx, ry, cz, yaw);
      const stock: Pt[] = [[-7, 0], [-1.4, 0.35], [-0.2, 0.5], [-0.2, 1.3], [-1.6, 1.25], [-4.5, 1.55], [-7, 2.3]];
      shop.put(p.oak, cutout(stock, 0.9), Matrix.RotationX(Math.PI / 2).multiply(Matrix.Translation(0, 0.45, 0)).multiply(rifle));
      shop.put(p.brass, turn(new Profile([[0, 0.34], [8.5, 0.3], [8.6, 0.38], [8.8, 0.38]]), 12, 1), at(0, 0.4, 0, 0, 1, 1, 1, 0, -Math.PI / 2).multiply(Matrix.Translation(-0.2, 0, 0.8)).multiply(rifle));
      shop.put(p.walnut, box(0.3, 0.9, 0.3), Matrix.Translation(-1, 0.45, 1.3).multiply(rifle));
      for (let j = 0; j < 6; j++) {
        shop.put(p.rustBand, turn(new Profile([[0, 0.4], [0.9, 0.48]]), 10, 1),
          at(6 + j * 2.4 + hash(j, 95) * 1.2, top + 0.4 + 0.45, cz - 1.5 + hash(j, 96) * 3, hash(j, 97) * 3, 1, 1, 1, Math.PI / 2));
      }
    }

    // ---- a big contour-board mesa standing on the bench behind the set, off the board
    {
      let y = BENCH_Y;
      for (const [r, h, dx] of [[16, 6, 0], [13, 5, -1.5], [10.5, 5, -2], [7.5, 4, -1]] as const) {
        const o = rock(-34 + dx, 82, r, 9, 700 + r).map(([x, z]): Pt => [x, 82 + (z - 82) * 0.6]);
        shop.put(p.rustTop, cap(o, y + h));
        shop.put(p.rust, plyWall(o, y + h, y, { ply: 0.8, seed: Math.round(r) }));
        y += h;
      }
      let y2 = BENCH_Y;
      for (const [r, h] of [[11, 5], [8, 5], [5.5, 4]] as const) {
        const o = rock(46, 86, r, 8, 720 + r).map(([x, z]): Pt => [x, 86 + (z - 86) * 0.6]);
        shop.put(p.rustTop, cap(o, y2 + h));
        shop.put(p.rust, plyWall(o, y2 + h, y2, { ply: 0.8, seed: Math.round(r) + 3 }));
        y2 += h;
      }
    }

    shop.finish();
    return undo;
  },
};

/** A hoodoo: a faceted turned rock stack with pale bands, a boulder balanced on top */
function hoodoo(shop: SetShop, p: Paints, x: number, z: number, r: number, H: number, seed: number): void {
  const prof = new Profile([
    [0, r * 1.05], [H * 0.12, r], [H * 0.2, r * 0.78], [H * 0.32, r * 0.92], [H * 0.45, r * 0.66], [H * 0.58, r * 0.8], [H * 0.72, r * 0.52],
    [H * 0.85, r * 0.6], [H * 0.95, r * 0.46], [H, r * 0.4],
  ]);
  shop.put(p.rust, turn(prof, 7, 2), at(x, 0, z, hash(seed, 11) * Math.PI));
  for (const t of [0.32, 0.58, 0.85]) {
    const rr = prof.r(H * t) + 0.06;
    shop.put(p.rustBand, turn(new Profile([[-0.22, rr], [0.22, rr]]), 7, 1), at(x, H * t, z, hash(seed, 11) * Math.PI));
  }
  shop.put(p.rustTop, ballGeo(r * 0.85, 8), at(x + 0.2, H + r * 0.45, z, hash(seed, 12) * 3, 1, 0.6, 1));
}

export default design;
