// Viking Sandbox, Turned wood: "the ice-cube fort". The icy arena is a round snow-felt board on the workbench, a glossy frozen rink poured in
// its middle, and the tall tiered wall round it is built of giant ice cubes from the freezer: clear glossy cubes with a cloudy core, stacked
// in three stepped terraces, the top one crenellated, snow drifted on the ledges. Round Viking shields in chalk colours hang along the top
// terrace. The great gate is two oak plank doors bound in brass, a big shield on each, between towers of stacked cubes crowned with carved
// dragon heads. Behind the board stands a giant coopered oak ice bucket heaped with cubes, a pair of brass ice tongs lifting one more out
// toward the wall, and cubes spilt on the bench beside it.
// Layout (kept): the ring of ice-wall colliders, the columns jutting from it and the gate's box all come from map/tabs/viking_sandbox.ts and
// the layout; every reachable collider carries an ice cube. The field is flat.
import { Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { facing, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, at, backdrop, ballGeo, box, cap, cutout, hash, housePaints, merge, paintBackdrop, plyWall, rgb, room, sheet, turn,
  workbench, type Geo, type Paint, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------
const ARENA_RADIUS = 51;
const TIER0_R = ARENA_RADIUS * 0.86;
const GATE_X = -47;

// ---- the set ---------------------------------------------------------------------------------------------------------
const BENCH_Y = -3.2;
const BOARD_R = 62;
/** The terraces: cube centre radius, cube size, courses */
const TIER2 = { r: 49.4, s: 5.8, courses: 2 };
const TIER3 = { r: 55.2, s: 5.8, courses: 3 };
/** Angles (deg) the gate's towers and doors take from the upper terraces */
const GATE_GAP = 21;

const WINTER: RoomLook = {
  wallTop: rgb(0.36, 0.62, 0.94),
  wallLow: rgb(0.82, 0.92, 1),
  lamp: rgb(1.0, 0.96, 0.9),
  lampPower: 1.3,
  fill: rgb(0.86, 0.94, 1.1),
  fillGround: rgb(0.46, 0.42, 0.4),
  fillPower: 0.5,
  haze: 8,
};

/** A rounded cube, -1..1 on every axis, its edges rounded by `r`: the ice cube's glossy shell */
function roundCube(r = 0.3): Geo {
  const S = [-1, -1 + r * 0.45, -1 + r, 1 - r, 1 - r * 0.45, 1];
  const faces: Geo[] = [];
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const p: number[] = [], i: number[] = [];
    for (const u of S) for (const v of S) {
      const c = [0, 0, 0];
      c[k] = s; c[(k + 1) % 3] = u; c[(k + 2) % 3] = v;
      const q = c.map((t) => Math.max(-(1 - r), Math.min(1 - r, t)));
      const d = c.map((t, j) => t - q[j]), l = Math.hypot(d[0], d[1], d[2]) || 1;
      p.push(q[0] + (d[0] / l) * r, q[1] + (d[1] / l) * r, q[2] + (d[2] / l) * r);
    }
    const n = S.length;
    for (let a = 0; a < n - 1; a++) for (let b = 0; b < n - 1; b++) {
      const e = a * n + b;
      i.push(e, e + n, e + 1, e + 1, e + n, e + n + 1);
    }
    faces.push(facing({ p, i }, (x, y, z) => [x, y, z]));
  }
  return merge(...faces);
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "vsbwood");
    const paints = housePaints(shop);
    const undo = room(shop, WINTER);

    const snow = shop.paint("snowFelt", rgb(0.95, 0.96, 0.99), { rough: 1, texture: paints.felt, tile: 3.5, glow: 0.12 });
    const rink = shop.paint("rinkIce", rgb(0.46, 0.76, 0.88), { rough: 0.05, metal: 0.1, glow: 0.12, wet: "ice" });
    const cotton = shop.paint("cottonSnow", rgb(0.97, 0.98, 1), { rough: 1, texture: paints.felt, tile: 1.5, glow: 0.12 });
    const iceShell = shop.paint("iceShell", rgb(0.62, 0.9, 1), { rough: 0.02, glow: 0.14, alpha: 0.45 });
    const iceCore = shop.paint("iceCore", rgb(0.6, 0.86, 0.96), { rough: 0.2, glow: 0.18 });
    const iceDeep = shop.paint("iceDeep", rgb(0.28, 0.66, 0.86), { rough: 0.2, glow: 0.16 });
    const doorOak = shop.paint("doorOak", rgb(0.56, 0.3, 0.12), { rough: 0.45, texture: paints.grain, tile: 5, glow: 0.04 });
    const doorDark = shop.paint("doorDark", rgb(0.36, 0.18, 0.07), { rough: 0.45, texture: paints.grain, tile: 5, glow: 0.03 });
    const teal = shop.paint("shieldTeal", rgb(0.1, 0.56, 0.54), { rough: 0.3, glow: 0.07 });
    const SHIELD_COLOURS: Array<[Paint, Paint]> = [
      [paints.ochre, paints.cream], [paints.cream, teal], [paints.sage, paints.cream], [paints.plum, paints.ochre], [teal, paints.ochre],
      [paints.cream, paints.plum],
    ];

    // ---- the room: painted snowy mountains behind, the bench below
    const painting = paintBackdrop(scene, "vsbwood_backdropTex", {
      skyTop: "#3f8fe0", skyLow: "#e2f2ff", cloud: "#ffffff", clouds: 6,
      hills: ["#f4f9ff", "#d6e8f6", "#b4d2ea"], extras: ["trees"],
    });
    backdrop(shop, paints, painting, { radius: 118, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 48 });
    workbench(shop, paints, BENCH_Y);

    // ---- the board: snow felt on a round plywood board standing on the bench, a walnut band round its top edge
    const circle = (r: number, n = 160, wob = 0, seed = 0): Pt[] => Array.from({ length: n }, (_, k): Pt => {
      const a = (k / n) * Math.PI * 2, e = r * (1 + wob * (Math.sin(a * 5 + seed) * 0.6 + Math.sin(a * 11 + seed * 2) * 0.4));
      return [Math.cos(a) * e, Math.sin(a) * e];
    });
    let flat = true;
    for (let x = -60; x <= 60 && flat; x += 3) for (let z = -60; z <= 60; z += 3) if (Math.abs(height(x, z)) > 0.01) { flat = false; break; }
    if (flat) shop.put(snow, cap(circle(BOARD_R), 0), undefined, { pick: true });
    else shop.put(snow, sheet(height, -BOARD_R, BOARD_R, -BOARD_R, BOARD_R, 1, (x, z) => Math.hypot(x, z) < BOARD_R), undefined, { pick: true });
    shop.put(paints.ply, plyWall(circle(BOARD_R), 0, BENCH_Y, { ply: 0.8 }));
    shop.put(paints.walnut, plyWall(circle(BOARD_R + 0.12), 0.1, -0.5, { ply: 99 }));

    // ---- the rink: a glossy frozen pour in the middle, its edge lobed; a soft cotton bank round it here and there
    shop.put(rink, cap(circle(31, 120, 0.05, 3), 0.025), undefined, { pick: true });
    const frost = shop.paint("frostLine", rgb(0.93, 0.97, 1), { rough: 0.4, glow: 0.2 });
    // a few skate tracks: long faint arcs, kept to the rink's rim
    for (let k = 0; k < 9; k++) {
      const a0 = (k / 9) * Math.PI * 2 + hash(k, 3), R = 22 + hash(k, 4) * 6, span = 0.5 + hash(k, 5) * 0.5;
      const inner: Pt[] = [], outer: Pt[] = [];
      for (let j = 0; j <= 12; j++) {
        const a = a0 + (j / 12) * span;
        inner.push([Math.cos(a) * R, Math.sin(a) * R]);
        outer.push([Math.cos(a) * (R + 0.16), Math.sin(a) * (R + 0.16)]);
      }
      shop.put(frost, cap([...inner, ...outer.reverse()], 0.03));
    }
    // the rink's painted marks under the gloss: a centre ring with a rune-knot dot, a line across from gate side to the far side, and
    // a figure-eight a skater cut on each half; pale and thin, so a fight on them still reads
    {
      const mark = shop.paint("rinkMark", rgb(0.38, 0.7, 0.8), { rough: 0.3, glow: 0.12 });
      const ring = (cx: number, cz: number, r: number, w: number, n = 64): Geo => {
        const inner: Pt[] = [], outer: Pt[] = [];
        for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2; inner.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); outer.push([cx + Math.cos(a) * (r + w), cz + Math.sin(a) * (r + w)]); }
        const g: Geo = { p: [], i: [] };
        for (let j = 0; j <= n; j++) g.p.push(inner[j][0], 0, inner[j][1], outer[j][0], 0, outer[j][1]);
        for (let j = 0; j < n; j++) { const b = j * 2; g.i.push(b, b + 1, b + 3, b, b + 3, b + 2); }
        return facing(g, () => [0, 1, 0]);
      };
      shop.put(mark, ring(0, 0, 7, 0.32), at(0, 0.032, 0));
      shop.put(mark, ring(0, 0, 1.1, 0.5, 24), at(0, 0.032, 0));
      for (const [x0, x1] of [[-30, -8.2], [8.2, 30]]) shop.put(mark, cap([[x0, -0.16], [x1, -0.16], [x1, 0.16], [x0, 0.16]], 0.032));
      // figure-eights: two touching rings of frost each side
      for (const s of [-1, 1]) for (const dz of [-4.2, 4.2]) shop.put(frost, ring(s * 18, dz, 4, 0.14, 48), at(0, 0.034, 0));
      // little frozen fish caught in the pour near its rim, all swimming the same way round
      const fish = shop.paint("frozenFish", rgb(0.34, 0.62, 0.74), { rough: 0.3, glow: 0.12 });
      const body: Pt[] = Array.from({ length: 14 }, (_, j): Pt => { const a = (j / 14) * Math.PI * 2; return [Math.cos(a) * 1.1, Math.sin(a) * 0.42]; });
      const tail: Pt[] = [[-0.95, 0], [-1.8, 0.5], [-1.6, 0], [-1.8, -0.5]];
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + 0.3, R = 25 + hash(k, 77) * 3;
        const m = at(Math.cos(a) * R, 0.033, Math.sin(a) * R, -a - Math.PI / 2 + (hash(k, 78) - 0.5) * 0.6, 1 + hash(k, 79) * 0.3);
        shop.put(fish, cap(body, 0), m);
        shop.put(fish, cap(tail, 0), m);
      }
    }

    // ---- ice cubes
    const shell = roundCube(0.32);
    /** An ice cube standing on y: w along its run, h tall, d deep, turned to yaw; snow on its top when asked */
    const cube = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, k: number, snowy = false) => {
      const deep = hash(k, 7) > 0.62;
      shop.put(deep ? iceDeep : iceCore, box(w * 0.8, h * 0.8, d * 0.8), at(x, y + h * 0.1, z, yaw));
      shop.put(iceShell, shell, at(x, y + h / 2, z, yaw, w / 2, h / 2, d / 2));
      if (snowy) shop.put(cotton, ballGeo(1, 12), at(x, y + h - 0.05, z, yaw + hash(k, 8), w * 0.4, 0.3 + hash(k, 9) * 0.25, d * 0.3));
    };
    const tangent = (a: number) => -a - Math.PI / 2;
    const offGate = (deg: number, gap: number) => Math.abs(((deg % 360) + 360) % 360 - 180) > gap;

    // tier 1: one cube on every collider of the wall's foot ring; jutting columns get a cube of their own
    let n = 0;
    for (const o of layout.obstacles) {
      if (o.type !== "cylinder") continue;
      const { x, z } = o.center, r = Math.hypot(x, z), a = Math.atan2(z, x);
      if (r - o.radius > 47) continue; // under the upper terraces or beyond: never reached
      n++;
      if (Math.abs(o.radius - 3.5) < 0.05 && Math.abs(r - TIER0_R) < 0.3) {
        const h = 5.2 + hash(n, 11) * 1.6;
        cube(x, height(x, z), z, 5.4, h, 5.2, tangent(a) + (hash(n, 12) - 0.5) * 0.22, n, hash(n, 13) > 0.7);
      } else {
        // a loose cube fallen off the wall (or a pair stacked), as big as its collider
        const s = Math.max(2.4, o.radius * 1.75), h = s * (0.85 + hash(n, 14) * 0.2);
        cube(x, height(x, z), z, s, h, s, hash(n, 15) * Math.PI, n, hash(n, 16) > 0.5);
        if (hash(n, 17) > 0.6) cube(x + 0.3, height(x, z) + h, z - 0.2, s * 0.62, s * 0.6, s * 0.62, hash(n, 18) * Math.PI, n + 500, true);
      }
    }

    // tiers 2 and 3: stacked courses, each course offset half a cube; the top course of the high terrace crenellated
    for (const [t, tier] of [[2, TIER2], [3, TIER3]] as const) {
      const count = Math.round((Math.PI * 2 * tier.r) / (tier.s * 0.94));
      for (let c = 0; c < tier.courses; c++) {
        for (let i = 0; i < count; i++) {
          const k = t * 10000 + c * 1000 + i;
          const deg = ((i + (c % 2) * 0.5) / count) * 360;
          if (!offGate(deg, t === 2 ? GATE_GAP : 15)) continue;
          const top = c === tier.courses - 1;
          if (t === 3 && top && i % 2 === 1) continue;
          const a = deg * DEG, r = tier.r + (hash(k, 21) - 0.5) * 0.6;
          const s = tier.s * (0.94 + hash(k, 22) * 0.1);
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          cube(x, c * tier.s, z, s, tier.s * (0.98 + hash(k, 23) * 0.04), s, tangent(a) + (hash(k, 24) - 0.5) * 0.16, k, top && hash(k, 25) > 0.6);
        }
      }
      // snow drifted along the terrace's ledge (the step in front of it)
      const ledgeY = t === 2 ? 0 : TIER2.s * TIER2.courses;
      const ledgeR = tier.r - tier.s / 2 - 0.2;
      for (let j = 0; j < 46; j++) {
        const deg = (j / 46) * 360 + hash(j, 31 + t) * 5;
        if (!offGate(deg, GATE_GAP + 2)) continue;
        const a = deg * DEG, len = 3 + hash(j, 33 + t) * 4;
        if (t === 2 && hash(j, 35) > 0.5) continue;
        shop.put(cotton, ballGeo(1, 12), at(Math.cos(a) * ledgeR, ledgeY + (t === 2 ? 5.6 : 0), Math.sin(a) * ledgeR, tangent(a), len, 0.5 + hash(j, 36) * 0.4, 1.4));
      }
    }

    // ---- shields: round chalk-painted shields hung along the high terrace's face, above the middle terrace
    const shieldDisc = turn(new Profile([[-0.16, 0.98], [-0.12, 1], [0.12, 1], [0.16, 0.98]]), 28, 1);
    const shield = (x: number, y: number, z: number, R: number, faceA: number, k: number) => {
      const [field, stripe] = SHIELD_COLOURS[k % SHIELD_COLOURS.length];
      const ry = Math.PI / 2 - faceA;
      shop.put(field, shieldDisc, at(x, y, z, ry, R, 1, R, Math.PI / 2));
      // a band across (or a cross) through the disc, so it shows on both faces
      shop.put(stripe, box(R * 1.9, 0.42, R * 0.36), at(0, -0.21, 0).multiply(at(x, y, z, ry, 1, 1, 1, Math.PI / 2)));
      if (k % 2) shop.put(stripe, box(R * 0.36, 0.42, R * 1.9), at(0, -0.21, 0).multiply(at(x, y, z, ry, 1, 1, 1, Math.PI / 2)));
      const rimPts: Vector3[] = [];
      for (let j = 0; j <= 28; j++) {
        const b = (j / 28) * Math.PI * 2;
        rimPts.push(new Vector3(Math.cos(b) * R, 0, Math.sin(b) * R));
      }
      shop.put(paints.brass, tube(rimPts, () => 0.16, 6), at(x, y, z, ry, 1, 1, 1, Math.PI / 2));
      shop.put(paints.brass, ballGeo(1, 12), at(x, y, z, ry, R * 0.26, 0.5, R * 0.26, Math.PI / 2));
    };
    const shieldR = TIER3.r - TIER3.s / 2 - 0.3;
    for (let j = 0; j < 30; j++) {
      const deg = (j / 30) * 360 + 6;
      if (!offGate(deg, GATE_GAP + 6)) continue;
      const a = deg * DEG;
      shield(Math.cos(a) * shieldR, TIER2.s * TIER2.courses + 3, Math.sin(a) * shieldR, 2.3, a, j);
    }

    // ---- the great gate: two oak plank doors bound in brass, a big shield on each, towers of stacked cubes with dragon heads
    {
      const X = GATE_X;
      for (const side of [-1, 1]) {
        const zc = side * 6;
        // the leaf: vertical planks in two tones, a little proud of each other
        for (let p = 0; p < 6; p++) {
          const pz = zc - 5.9 + 1 + p * 1.96;
          shop.put(p % 2 ? doorDark : doorOak, box(2.6 + (p % 2) * 0.2, 21, 1.94), at(X - 0.1 * (p % 2), 0, pz));
        }
        // brass straps with studs, and a ring handle
        for (const y of [3.2, 10.5, 17.8]) {
          shop.put(paints.brass, box(0.4, 1.1, 11.6), at(X + 1.45, y, zc));
          for (let s = 0; s < 6; s++) shop.put(paints.brass, ballGeo(0.26, 8), at(X + 1.7, y + 0.55, zc - 5 + s * 2));
        }
        const handle: Vector3[] = [];
        for (let j = 0; j <= 20; j++) { const b = (j / 20) * Math.PI * 2; handle.push(new Vector3(X + 1.9, 7 + Math.cos(b) * 1.1, zc - side * 4.4 + Math.sin(b) * 1.1)); }
        shop.put(paints.brass, tube(handle, () => 0.18, 6));
        // the big shield on the leaf's face
        shield(X + 2.0, 13.8, zc, 4.2, 0, side < 0 ? 0 : 3);
        // the tower: four courses of big cubes, an oak cap and a carved dragon head looking into the arena
        const tz = side * 15.5;
        for (let c = 0; c < 4; c++) cube(X - 0.5, c * 6.25, tz, 7, 6.3, 7, (hash(c, side + 40) - 0.5) * 0.12, 700 + c + side * 10, false);
        shop.put(doorDark, box(8, 1, 8), at(X - 0.5, 25, tz));
        shop.put(cotton, ballGeo(1, 12), at(X - 0.5, 26, tz, 0, 3.6, 0.5, 3.6));
        const head: Pt[] = [
          [0, 0], [2.4, 0], [2.0, 2.5], [2.6, 4.4], [3.6, 5.0], [5.2, 4.5], [7.4, 4.8], [5.6, 5.6], [7.8, 6.5], [7.0, 7.3], [4.8, 7.5],
          [4.3, 9.4], [3.5, 7.9], [2.6, 8.9], [2.1, 7.5], [1.1, 7.2], [0.2, 5.8], [0.6, 4.4], [0.1, 2.6],
        ];
        shop.put(paints.oak, cutout(head, 1.4), at(X - 2.6, 26, tz, 0, 1.25));
        shop.put(paints.brass, ballGeo(0.45, 8), at(X - 2.6 + 4.6 * 1.25, 26 + 6.6 * 1.25, tz + side * 0.9));
        shop.put(paints.brass, box(2.2, 0.35, 1.9), at(X - 2.6 + 1.5, 26 + 1.6, tz));
      }
      // the lintel: an oak beam over both leaves, brass studs, snow along its top
      shop.put(doorDark, box(4, 2.4, 25), at(X, 21, 0));
      for (let s = 0; s < 11; s++) shop.put(paints.brass, ballGeo(0.34, 8), at(X + 2.05, 22.2, -10 + s * 2));
      shop.put(cotton, ballGeo(1, 14), at(X, 23.4, 0, 0, 2.2, 0.55, 12.8));
    }

    // ---- the ice bucket: a giant coopered oak pail with brass hoops on the bench behind the wall, heaped with cubes, a pair of brass ice
    // tongs lifting one out toward the wall, cubes spilt on the bench beside it
    {
      const bx = 24, bz = 80, by = BENCH_Y, H = 28, R0 = 12, R1 = 15;
      const staves = 26;
      for (let s = 0; s < staves; s++) {
        const a0 = (s / staves) * Math.PI * 2, a1 = ((s + 0.96) / staves) * Math.PI * 2;
        const rows = [0, H].map((y) => {
          const r = y === 0 ? R0 : R1;
          return [a0, a1].map((b) => new Vector3(bx + Math.cos(b) * r, by + y, bz + Math.sin(b) * r));
        });
        const q = [rows[0][0], rows[0][1], rows[1][1], rows[1][0]];
        const g: Geo = { p: q.flatMap((v) => [v.x, v.y, v.z]), i: [0, 1, 2, 0, 2, 3] };
        shop.put(s % 2 ? paints.oak : doorOak, facing(g, (x, _y, z) => [x - bx, 0, z - bz]));
        const g2: Geo = { p: q.flatMap((v) => [bx + (v.x - bx) * 0.93, v.y, bz + (v.z - bz) * 0.93]), i: [0, 1, 2, 0, 2, 3] };
        shop.put(paints.maple, facing(g2, (x, _y, z) => [bx - x, 0, bz - z]));
      }
      shop.put(paints.maple, turn(new Profile([[0, R1 + 0.2], [0.5, R1 + 0.2], [0.5, R1 * 0.92]]), 32, 1), at(bx, by + H - 0.3, bz));
      for (const y of [2.5, H * 0.5, H - 3]) {
        const r = R0 + ((R1 - R0) * y) / H + 0.15;
        shop.put(paints.brass, turn(new Profile([[0, r], [1.6, r + 0.15]]), 32, 1), at(bx, by + y - 0.8, bz));
      }
      // cubes heaped above the brim
      for (let k = 0; k < 9; k++) {
        const b = (k / 8) * Math.PI * 2 + hash(k, 51), d = k === 0 ? 0 : 6 + hash(k, 52) * 3;
        cube(bx + Math.cos(b) * d, by + H - 3.6 + (k === 0 ? 2.4 : 0), bz + Math.sin(b) * d, 5.4, 5.2, 5.4, hash(k, 53) * 3, 8000 + k, k % 3 === 0);
      }
      // the tongs: a cube gripped just past the brim on the wall's side, the arms rising to a brass hinge over the pail
      const s0 = 5.4, cx = bx - 9, cz = bz - 13, cy = by + H + 1.5;
      cube(cx, cy, cz, s0, s0, s0, 0.5, 9001, true);
      const u = new Vector3(Math.cos(0.5), 0, -Math.sin(0.5));
      const hinge = new Vector3(bx - 3, by + H + 13, bz - 5);
      for (const side of [-1, 1]) {
        const jaw = new Vector3(cx + u.x * side * (s0 / 2 + 0.3), cy + s0 * 0.5, cz + u.z * side * (s0 / 2 + 0.3));
        const knee = new Vector3(cx + u.x * side * (s0 / 2 + 1.4) + 1, cy + s0 + 2.5, cz + u.z * side * (s0 / 2 + 1.4) + 2);
        const grip = new Vector3(hinge.x + 4 + u.x * side * 3.4, hinge.y + 6, hinge.z + 5 + u.z * side * 3.4);
        shop.put(paints.brass, tube([jaw, knee, hinge, grip], () => 0.45, 8, 6));
        shop.put(paints.brass, box(2.2, 2.6, 0.4), at(jaw.x, jaw.y - 1.3, jaw.z, -0.5 + Math.PI / 2));
        shop.put(paints.walnut, tube([grip, grip.add(new Vector3(0.8, 2.8, 1))], () => 0.65, 10));
      }
      shop.put(paints.brass, ballGeo(1, 12), at(hinge.x, hinge.y, hinge.z));
      // spilt on the bench to either side, one melting into a puddle
      const spill: Array<[number, number, number]> = [[-22, -4, 5], [-27, 6, 4.2], [21, -6, 4.6], [27, 4, 3.8]];
      spill.forEach(([dx, dz, s], k) => cube(bx + dx, by, bz + dz, s, s * 0.92, s, hash(k, 61) * 3, 8100 + k, k === 1));
      const puddle = shop.paint("puddle", rgb(0.7, 0.9, 1), { rough: 0.03, glow: 0.1, alpha: 0.6 });
      shop.put(puddle, cap(circle(4, 24, 0.12, 5).map(([x, z]): Pt => [bx + 21 + x * 1.5, bz - 6 + z]), by + 0.04));
    }

    shop.finish();
    return undo;
  },
};
export default design;
