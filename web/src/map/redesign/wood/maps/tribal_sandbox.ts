// Tribal Sandbox, Turned wood: "the desk zen garden". The big open plain is a squircle tray of pale raked sand framed in walnut, the sand combed
// into long straight rake lines that bend into rings round every stone. The rocks are glossy polished pebbles: the mushroom pillar is a
// teetering balanced-stone cairn under a broad flat cap stone, the outcrop a stack of slate plates, the heap a pile of river pebbles, the back
// cliffs a row of tall standing stones, and each stone sits on its own little island of emerald moss. Autumn maples (turned trees in orange,
// amber and gold) ring the garden and grow bonsai-like out of the horseshoe rock nooks. The wooden rake lies on the bench in front of the tray.
// Layout (kept): every collider, the island rim and the rock spots come from map/tabs/tribal_sandbox.ts (its plan is spread 1.45x in x and z).
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, box, cap, hash, housePaints, paintBackdrop, plyWall, rgb, room, turn,
  turnedTree, workbench, type Geo, type Paint, type Pt, type TreeKind,
} from "../set";

// ---- the old builder's numbers (its plan, before the 1.45 spread) -------------------------------------------------
const S = 1.45;
const PILLAR = { x: -40, z: 4, height: 9, cap: 8 };
const OUTCROP = { x: -34, z: 25, width: 12, height: 7 };
const HEAP = { x: -30, z: -24 };
const SLABS: Array<[number, number, number]> = [[-16, -12, 3.2], [-6, 22, 2.6], [16, 28, 3.4], [36, 8, 2.8], [30, -20, 2.4], [-22, 8, 2.2]];
const RIM = { a: 54, b: 48, round: 3 };
const MESAS = [215, 300, 335];
const NOOKS: Array<[number, number]> = [[25.8, 18.2], [34.1, -4.7], [20.9, -20.9], [4.2, 23.2]];

function rimPoint(deg: number): [number, number] {
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const r = (Math.abs(c / RIM.a) ** RIM.round + Math.abs(s / RIM.b) ** RIM.round) ** (-1 / RIM.round);
  return [c * r, s * r];
}

/** The rim radius (spread) in the direction of (x, z) */
function rimR(x: number, z: number): number {
  const [rx, rz] = rimPoint(Math.atan2(z, x) / DEG);
  return Math.hypot(rx, rz) * S;
}
const onBoard = (x: number, z: number, pad = 0) => Math.hypot(x, z) < rimR(x, z) - pad;

const BENCH_Y = -3.5;
const FRAME = { w: 3.2, top: 1.3 };

// ---- shapes of my own ----------------------------------------------------------------------------------------------

/** A polished pebble 1 across and 1 high, flat-ish underneath, round on top (scale it to the stone) */
const PEBBLE = new Profile([[0, 0], [0.05, 0.72], [0.22, 0.97], [0.5, 1], [0.78, 0.82], [0.94, 0.48], [1, 0]]);
/** A tall standing stone: fuller at the shoulder, rounded crown */
const STANDING = new Profile([[0, 0], [0.03, 0.8], [0.25, 1], [0.6, 0.94], [0.85, 0.7], [0.97, 0.34], [1, 0]]);
/** A flat plate stone: a thick disc with soft edges */
const PLATE = new Profile([[0, 0], [0.08, 0.9], [0.35, 1], [0.7, 0.96], [0.92, 0.7], [1, 0]]);
const pebbleGeo = turn(PEBBLE, 22, 3), standingGeo = turn(STANDING, 22, 3), plateGeo = turn(PLATE, 24, 2);

function stone(shop: SetShop, paint: Paint, g: Geo, x: number, y: number, z: number, rx: number, h: number, rz: number, ry = 0, tx = 0, tz = 0): void {
  shop.put(paint, g, at(x, y - h * 0.04, z, ry, rx, h, rz, tx, tz));
}

/** Thin groove strips gathered into one geo, every quad wound the same way */
class Grooves {
  p: number[] = [];
  i: number[] = [];
  seg(ax: number, az: number, bx: number, bz: number, w: number, y: number): void {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * w, nz = (dx / l) * w;
    const q: Pt[] = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
    let a2 = 0;
    for (let j = 0; j < 4; j++) { const p = q[j], r = q[(j + 1) % 4]; a2 += p[0] * r[1] - r[0] * p[1]; }
    if (a2 < 0) q.reverse();
    const base = this.p.length / 3;
    for (const [x, z] of q) this.p.push(x, y, z);
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geo(): Geo {
    return upFacing({ p: this.p, i: this.i });
  }
}
function upFacing(g: Geo): Geo {
  // every quad runs anticlockwise in (x, z); cap() of an anticlockwise square shows which winding faces up
  const ref = cap([[0, 0], [1, 0], [1, 1], [0, 1]], 0);
  const [a, b, c] = ref.i;
  const cross = (ref.p[b * 3] - ref.p[a * 3]) * (ref.p[c * 3 + 2] - ref.p[a * 3 + 2]) - (ref.p[b * 3 + 2] - ref.p[a * 3 + 2]) * (ref.p[c * 3] - ref.p[a * 3]);
  if (cross > 0) return g;
  const i = g.i.slice();
  for (let q = 0; q < i.length; q += 3) { const t = i[q]; i[q] = i[q + 1]; i[q + 1] = t; }
  return { p: g.p, i };
}

/** An irregular blob outline round (x, z), radius r */
function blobOutline(x: number, z: number, r: number, seed: number, n = 22): Pt[] {
  const out: Pt[] = [];
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2, e = r * (1 + 0.1 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 2.3));
    out.push([x + Math.cos(a) * e, z + Math.sin(a) * e]);
  }
  return out;
}

// ---- the design ------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "tsbwood");
    const paints = housePaints(shop);
    const undo = room(shop, WORKSHOP_DAY);

    const sand = shop.paint("zenSand", rgb(0.95, 0.88, 0.7), { rough: 1, texture: paints.felt, tile: 2.5, glow: 0.1 });
    const groove = shop.paint("rakeGroove", rgb(0.78, 0.64, 0.44), { rough: 1, texture: paints.felt, tile: 2.5, glow: 0.06 });
    const moss = shop.paint("mossIsland", rgb(0.3, 0.62, 0.22), { rough: 0.9, texture: paints.felt, tile: 2, glow: 0.08 });
    const frame = shop.paint("frameWalnut", rgb(0.36, 0.17, 0.07), { rough: 0.3, texture: paints.grain, tile: 5, glow: 0.04 });
    const granite = shop.paint("granite", rgb(0.64, 0.6, 0.58), { rough: 0.22, glow: 0.06 });
    const slate = shop.paint("slate", rgb(0.3, 0.31, 0.35), { rough: 0.18, glow: 0.05 });
    const jade = shop.paint("jade", rgb(0.42, 0.64, 0.52), { rough: 0.18, glow: 0.07 });
    const sandstone = shop.paint("sandstone", rgb(0.88, 0.62, 0.4), { rough: 0.22, glow: 0.07 });
    const quartz = shop.paint("quartz", rgb(0.96, 0.94, 0.9), { rough: 0.15, glow: 0.08 });
    const rose = shop.paint("roseGranite", rgb(0.8, 0.6, 0.56), { rough: 0.2, glow: 0.07 });
    const stones = [granite, slate, rose, granite, sandstone, slate, jade, quartz];
    const orange = shop.paint("mapleOrange", rgb(1, 0.5, 0.14), { rough: 0.22, glow: 0.1 });
    const amber = shop.paint("mapleAmber", rgb(1, 0.68, 0.18), { rough: 0.22, glow: 0.1 });
    const gold = shop.paint("mapleGold", rgb(1, 0.86, 0.3), { rough: 0.22, glow: 0.1 });
    const leaves = [orange, amber, gold, orange, paints.leafLight, amber];

    // ---- the room: a painted autumn valley behind, the bench below
    const painting = paintBackdrop(scene, "tsbwood_backdropTex", {
      skyTop: "#4aa6e6", skyLow: "#dff2ff", cloud: "#ffffff", clouds: 6,
      hills: ["#c4e2a4", "#9fd07a", "#e9b866"], extras: ["trees"],
    });
    backdrop(shop, paints, painting, { radius: 104, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 40 });
    workbench(shop, paints, BENCH_Y);

    // ---- the tray: raked sand inside a walnut frame cut to the island's squircle rim
    const inner: Pt[] = [], outer: Pt[] = [];
    for (let k = 0; k < 180; k++) {
      const [rx, rz] = rimPoint(k * 2);
      const l = Math.hypot(rx, rz);
      inner.push([rx * S, rz * S]);
      outer.push([rx * S * (1 + FRAME.w / (l * S)), rz * S * (1 + FRAME.w / (l * S))]);
    }
    shop.put(sand, cap(inner, 0), undefined, { pick: true });
    shop.put(paints.ply, plyWall(outer, FRAME.top, BENCH_Y, { ply: 0.8 }));
    shop.put(frame, plyWall(inner, FRAME.top, 0, { ply: 99, inward: true }));
    const frameTop: Pt[] = [...outer, outer[0], inner[0], ...inner.slice().reverse()];
    shop.put(frame, cap(frameTop, FRAME.top));
    // brass corner caps where the frame's sides bend
    for (const deg of [42, 138, 222, 318]) {
      const [rx, rz] = rimPoint(deg), l = Math.hypot(rx, rz) * S, m = (l + FRAME.w / 2) / l;
      shop.put(paints.brass, turn(new Profile([[0, 0.9], [0.18, 0.95], [0.3, 0.6]]), 16, 1), at(rx * S * m, FRAME.top, rz * S * m));
    }

    // ---- name the colliders: which rock or tree each one is
    const near = (o: Obstacle, x: number, z: number, d = 0.6) => Math.hypot(o.center.x - x, o.center.z - z) < d;
    const mesaSpots = MESAS.map((deg) => {
      const [rx, rz] = rimPoint(deg), x = rx * 0.8, z = rz * 0.8, l = Math.hypot(x, z);
      return { x: x * S, z: z * S, bx: (x - (x / l) * 6) * S, bz: (z - (z / l) * 6) * S, out: Math.atan2(z, x) };
    });
    const nookSpots: Array<{ x: number; z: number; back: number; n: number; i: number }> = [];
    NOOKS.forEach(([cx, cz], n) => {
      const open = Math.atan2(-cz, -cx);
      for (let i = 0; i < 5; i++) {
        const a = open + Math.PI + ((i / 4) - 0.5) * (200 * DEG);
        nookSpots.push({ x: (cx + Math.cos(a) * 7) * S, z: (cz + Math.sin(a) * 7) * S, back: 1 - Math.abs(i - 2) / 2, n, i });
      }
    });
    const rocks: Obstacle[] = [];
    const trees: Obstacle[] = [];
    let k = 0;
    for (const o of layout.obstacles) {
      k++;
      const { x, z } = o.center, y = height(x, z);
      if (!onBoard(x, z, -1)) continue;
      if (o.type === "box") {
        // a dry row of flat plate stones over the box
        const long = o.halfX > o.halfZ, len = (long ? o.halfX : o.halfZ) * 2, n = Math.max(1, Math.round(len / 1.6));
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n - 0.5;
          const px = x + (long ? t * len : 0), pz = z + (long ? 0 : t * len), r = Math.min(o.halfX, o.halfZ) * 1.1 + 0.3;
          stone(shop, stones[(j + k) % stones.length], plateGeo, px, y, pz, Math.max(r, 0.8), 0.9 + hash(j, k) * 0.4, Math.max(r, 0.8) * 0.85, hash(j, k + 1) * 6);
        }
        rocks.push(o);
        continue;
      }
      const r = o.radius;
      if (near(o, PILLAR.x * S, PILLAR.z * S)) {
        // the balanced-stone cairn: pebbles of shrinking size teetering up to a broad flat cap stone, 13 m up
        let yy = y;
        const tiers: Array<[number, number, Paint]> = [[r * 1.15, 2.3, slate], [r * 0.95, 2.1, granite], [r * 0.78, 1.9, sandstone], [r * 0.62, 1.7, jade], [r * 0.5, 1.5, rose]];
        tiers.forEach(([rr, h, p], j) => {
          const off = (hash(j, 501) - 0.5) * 0.6;
          stone(shop, p, pebbleGeo, x + off, yy + h * 0.06, z + (hash(j, 502) - 0.5) * 0.6, rr, h, rr * 0.9, hash(j, 503) * 6, (hash(j, 504) - 0.5) * 0.08, (hash(j, 505) - 0.5) * 0.08);
          yy += h * 0.9;
        });
        stone(shop, quartz, plateGeo, x + 0.9, yy, z, PILLAR.cap * S * 0.55, 1.6, PILLAR.cap * S * 0.42, 0.5, 0.06, -0.07);
        stone(shop, slate, pebbleGeo, x + 1.6, yy + 1.45, z - 0.6, 1.2, 1, 1.0, 0.3);
        rocks.push(o);
        continue;
      }
      if (near(o, OUTCROP.x * S, OUTCROP.z * S)) {
        // a leaning stack of slate plates, flat on top
        let yy = y;
        for (let j = 0; j < 6; j++) {
          const rr = r * (1.05 - j * 0.07), h = 1.25;
          stone(shop, j % 2 ? slate : granite, plateGeo, x + (hash(j, 511) - 0.5) * 1.6, yy, z + (hash(j, 512) - 0.5) * 1.6, rr, h, rr * 0.82, hash(j, 513) * 6, (hash(j, 514) - 0.5) * 0.06);
          yy += h * 0.92;
        }
        rocks.push(o);
        continue;
      }
      if (near(o, HEAP.x * S, HEAP.z * S)) {
        // a pile of river pebbles two high
        for (let j = 0; j < 6; j++) {
          const a = (j / 5) * Math.PI * 2, rr = r * (0.36 + hash(j, 521) * 0.12), up = j === 5;
          const px = x + (up ? 0 : Math.cos(a) * r * 0.48), pz = z + (up ? 0 : Math.sin(a) * r * 0.45);
          stone(shop, stones[(j * 3 + 1) % stones.length], pebbleGeo, px, y + (up ? rr * 1.2 : 0), pz, rr, rr * 1.35, rr * 0.92, hash(j, 522) * 6);
        }
        rocks.push(o);
        continue;
      }
      const mesa = mesaSpots.find((m) => near(o, m.x, m.z) || near(o, m.bx, m.bz));
      if (mesa) {
        if (near(o, mesa.x, mesa.z)) {
          // a great standing stone with two leaning companions
          const face = -mesa.out + Math.PI / 2;
          stone(shop, slate, standingGeo, x, y, z, r * 0.62, 14, r * 0.42, face, 0.04, -0.05);
          stone(shop, granite, standingGeo, x + Math.cos(mesa.out + 1.4) * r * 0.62, y, z + Math.sin(mesa.out + 1.4) * r * 0.62, r * 0.42, 8.5, r * 0.32, face + 0.4, 0.12, 0.1);
          stone(shop, rose, standingGeo, x + Math.cos(mesa.out - 1.5) * r * 0.6, y, z + Math.sin(mesa.out - 1.5) * r * 0.6, r * 0.38, 6.5, r * 0.3, face - 0.5, -0.1, 0.14);
        } else {
          stone(shop, granite, pebbleGeo, x, y, z, r * 0.95, 3.6, r * 0.8, hash(k, 531) * 6);
          stone(shop, quartz, pebbleGeo, x + 0.8, y + 3.2, z, r * 0.45, 1.6, r * 0.4, hash(k, 532) * 6);
        }
        rocks.push(o);
        continue;
      }
      const nook = nookSpots.find((s) => near(o, s.x, s.z));
      if (nook) {
        // a horseshoe of upright pebbles; a bonsai maple grows out of the back ones
        const h = 3 + nook.back * 3.5 + hash(k, 541);
        stone(shop, stones[(nook.n * 5 + nook.i) % stones.length], pebbleGeo, x, y, z, r * 0.98, h, r * 0.82, hash(k, 542) * 6, (hash(k, 543) - 0.5) * 0.12);
        if (nook.back > 0.4) {
          const th = 5.5 + hash(k, 544) * 3;
          turnedTree(shop, paints, (["pear", "lollipop", "poplar"] as TreeKind[])[(nook.n + nook.i) % 3], x, y + h * 0.93, z, th, leaves[(nook.n * 2 + nook.i) % leaves.length], 600 + k);
        }
        rocks.push(o);
        continue;
      }
      const slab = SLABS.find(([sx, sz]) => near(o, sx * S, sz * S));
      if (slab) {
        stone(shop, stones[(k + 2) % stones.length], plateGeo, x, y, z, r * 1.02, slab[2] * 0.5, r * 0.8, hash(k, 551) * 6, (hash(k, 552) - 0.5) * 0.12);
        rocks.push(o);
        continue;
      }
      if (Math.abs(r - 3 * S) < 0.05) {
        // the back cliffs: a row of tall standing stones, one big and one smaller in front of it
        const face = -Math.atan2(z, x) + Math.PI / 2;
        // tall enough to stand over the maple ring behind them
        const h = 11 + hash(k, 561) * 5;
        stone(shop, k % 3 === 0 ? granite : k % 3 === 1 ? slate : rose, standingGeo, x, y, z, r * 0.78, h, r * 0.48, face + (hash(k, 562) - 0.5) * 0.4, (hash(k, 563) - 0.5) * 0.12, (hash(k, 564) - 0.5) * 0.12);
        const l = Math.hypot(x, z);
        stone(shop, k % 2 ? sandstone : granite, pebbleGeo, x - (x / l) * r * 0.5 + (-z / l) * r * 0.4, y, z - (z / l) * r * 0.5 + (x / l) * r * 0.4, r * 0.45, 2.4 + hash(k, 565) * 1.5, r * 0.38, hash(k, 566) * 6);
        rocks.push(o);
        continue;
      }
      if (r > 1.7) {
        // a loose boulder on the plain: a big polished pebble
        stone(shop, stones[(k * 5) % stones.length], pebbleGeo, x, y, z, r * 1.02, r * 1.25, r * 0.85, hash(k, 571) * 6, (hash(k, 572) - 0.5) * 0.1);
        rocks.push(o);
        continue;
      }
      trees.push(o);
    }

    // ---- trees: a turned autumn maple on every tree collider (a second collider on the same spot is one tree)
    const kinds: TreeKind[] = ["lollipop", "pear", "lollipop", "poplar", "pear"];
    const planted: Obstacle[] = [];
    trees.forEach((o, t) => {
      const { x, z } = o.center;
      if (planted.some((q) => near(q, x, z, 0.4))) return;
      planted.push(o);
      const h = 8 + hash(t, 581) * 4;
      turnedTree(shop, paints, kinds[t % kinds.length], x, height(x, z), z, h * Math.max(1, (o.type === "cylinder" ? o.radius : 0.9) / 0.9), leaves[t % leaves.length], 700 + t);
    });

    // ---- moss islands under every stone
    rocks.forEach((o, j) => {
      const r = o.type === "cylinder" ? o.radius : Math.max(o.halfX, o.halfZ);
      if (o.type === "box") return;
      const outline = blobOutline(o.center.x, o.center.z, r + 1.1, j);
      if (!outline.every(([x, z]) => onBoard(x, z, 0.4))) {
        for (const p of outline) {
          const l = Math.hypot(p[0], p[1]), lim = rimR(p[0], p[1]) - 0.4;
          if (l > lim) { p[0] *= lim / l; p[1] *= lim / l; }
        }
      }
      shop.put(moss, cap(outline, height(o.center.x, o.center.z) + 0.035));
    });

    // ---- the rake work: rings round the stones (iso-lines of the distance to the nearest stone) and straight lines across the rest
    const circles = [...rocks, ...planted].map((o) => o.type === "cylinder"
      ? { x: o.center.x, z: o.center.z, r: o.radius }
      : { x: o.center.x, z: o.center.z, r: Math.max(o.halfX, o.halfZ) });
    const dist = (x: number, z: number, skip = -1) => {
      let d = Infinity;
      for (let j = 0; j < circles.length; j++) {
        const c = circles[j], dx = x - c.x, dz = z - c.z, near = d + c.r;
        // (one that stands farther off than the nearest so far need not be measured)
        if (j !== skip && !(dx * dx + dz * dz > near * near * 1.000001 && near > 0)) d = Math.min(d, Math.hypot(dx, dz) - c.r);
      }
      return d;
    };
    const g = new Grooves();
    const W = 0.16, GY = 0.025;
    const LEVELS = [1.9, 3.5, 5.1];
    circles.forEach((c, j) => {
      for (const L of LEVELS) {
        const R = c.r + L, n = Math.max(28, Math.round((Math.PI * 2 * R) / 0.5));
        let prev: Pt | null = null;
        for (let s = 0; s <= n; s++) {
          const a = (s / n) * Math.PI * 2, px = c.x + Math.cos(a) * R, pz = c.z + Math.sin(a) * R;
          const ok = onBoard(px, pz, 0.8) && dist(px, pz, j) >= L - 0.02;
          if (ok && prev) g.seg(prev[0], prev[1], px, pz, W, GY);
          prev = ok ? [px, pz] : null;
        }
      }
    });
    const A = 80, B = 72, CLEAR = LEVELS[LEVELS.length - 1] + 1.6;
    for (let z = -B; z <= B; z += 1.6) {
      let run: number | null = null;
      for (let x = -A; x <= A + 0.01; x += 0.5) {
        const ok = onBoard(x, z, 0.8) && dist(x, z) > CLEAR;
        if (ok && run === null) run = x;
        if ((!ok || x > A) && run !== null) {
          const end = ok ? x : x - 0.5;
          if (end - run > 0.4) g.seg(run, z, end, z, W, GY);
          run = null;
        }
      }
    }
    if (g.i.length) shop.put(groove, g.geo());

    // ---- the rake: a big wooden garden rake lying on the bench in front of the tray, tines up
    const rz = -rimR(0, -1) - FRAME.w - 4.5;
    shop.put(paints.maple, turn(new Profile([[0, 0.45], [34, 0.4], [34.6, 0.55], [35.4, 0.5], [35.6, 0]]), 12, 2), at(-12, BENCH_Y + 0.5, rz, 0, 1, 1, 1, 0, -Math.PI / 2));
    shop.put(paints.walnut, box(1.6, 1.1, 12), at(-13.2, BENCH_Y, rz));
    for (let t = 0; t < 9; t++) {
      shop.put(paints.maple, turn(new Profile([[0, 0.28], [1.6, 0.2], [2.1, 0]]), 8, 2), at(-13.2, BENCH_Y + 1.1, rz - 5.2 + t * 1.3));
    }
    shop.put(paints.brass, turn(new Profile([[0, 0.55], [1.4, 0.55]]), 12, 1), at(-12.4, BENCH_Y + 0.5, rz, 0, 1, 1, 1, 0, -Math.PI / 2));
    // and a little cup of spare pebbles beside it
    shop.put(paints.oak, turn(new Profile([[0, 2.2], [0.3, 2.3], [2.2, 2.6], [2.4, 2.75]]), 24, 2), at(14, BENCH_Y, rz + 0.5));
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4, rr = j === 0 ? 0 : 1.2;
      shop.put(stones[j % stones.length], ballGeo(0.75, 12), at(14 + Math.cos(a) * rr, BENCH_Y + 2.3 + (j === 0 ? 0.5 : 0), rz + 0.5 + Math.sin(a) * rr, 0, 1, 0.6, 0.85));
    }

    shop.finish();
    return undo;
  },
};
export default design;
