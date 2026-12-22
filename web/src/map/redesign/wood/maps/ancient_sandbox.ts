// Ancient Sandbox, Turned wood: "the marble-run island". A big island of bright green felt on a thick board whose cut edge is deep terracotta
// plywood, standing in a round platter of turquoise resin sea with lower olive shelves stepping down to the water. The spiral rock mountain is a
// wooden marble run: a squat tower of turned terracotta drums with a maple track winding round it, glass marbles rolling down it into a brass
// catch-cup, a little white shrine on top. The white houses are sugar-cube dice with turquoise pips for windows, the terrace hills are stacked
// plywood contour layers with white block stairs and a toy temple, the ruins are turned cream columns, the cypresses are tall turned poplars.
// A cream mosaic border with turquoise tesserae runs round the island's lip; runaway marbles have rolled off onto the workbench in front.
// Layout (kept): the rim, the terrace hills, the tower, every house, column, gateway, cypress and boulder collider come from
// map/tabs/ancient_sandbox.ts (its numbers are copied below). The island's top reaches out under every placement zone.
import { Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { facing, grid, tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, WORKSHOP_DAY, at, backdrop, ballGeo, block, box, cap, column, cutout, hash, housePaints, paintBackdrop,
  plyWall, resin, rgb, ripples, room, sheet, turn, turnedTree, workbench, type Geo, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------
function seeded(i: number, seed: number): number {
  const raw = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}
const RIM = { a: 54, b: 48, round: 3 };
function rimAt(angle: number): [number, number] {
  const c = Math.cos(angle), s = Math.sin(angle);
  const r = (Math.abs(c / RIM.a) ** RIM.round + Math.abs(s / RIM.b) ** RIM.round) ** (-1 / RIM.round);
  return [c * r, s * r];
}
const rimR = (x: number, z: number) => Math.hypot(...rimAt(Math.atan2(z, x)));
const SHELVES: Array<{ deg: number; span: number; reach: number; top: number }> = [
  { deg: 200, span: 48, reach: 16, top: -3 }, { deg: 205, span: 30, reach: 24, top: -6.5 },
  { deg: 245, span: 40, reach: 13, top: -4.5 }, { deg: 290, span: 26, reach: 10, top: -2.5 },
  { deg: 325, span: 52, reach: 18, top: -5 }, { deg: 340, span: 28, reach: 25, top: -7 },
  { deg: 20, span: 44, reach: 14, top: -3.5 }, { deg: 150, span: 60, reach: 12, top: -4 },
  { deg: 110, span: 34, reach: 9, top: -2.5 }, { deg: 60, span: 30, reach: 11, top: -5.5 },
];
const HILLS: Array<[number, number, number, number]> = [[-24, 36, 12, 10], [23, 36, 13, 13]];
const TOWER = { x: 0, z: 41 };
const HAMLETS: Array<[number, number, number, number]> = [
  [-47, 4, -Math.PI / 2, 2], [47, -8, Math.PI / 2, 2], [41, 32, 0.9, 1], [-26, -42, Math.PI, 2], [22, -43, Math.PI, 1],
];
const COLUMNS: Array<[number, number, number]> = [[-36, 22, 5.2], [-32.5, 24.5, 3.1], [-39, 18.5, 4.1], [-40, -28, 4.6], [-36, -32, 2.6]];
const FALLEN: Array<[number, number, number]> = [[-31, 19, 0.5], [-14, -38, 0.1], [10, -40, -0.4]];
const GATE = { x: 31, z: -33 };
const LEANER = { x: 44, z: 21 };
const TRAILS = [
  [[-48, -8], [-42, 4], [-43, 15], [-36, 27], [-23, 31], [-8, 30]],
  [[46, -25], [40, -12], [43, 6], [37, 20], [27, 29], [12, 32], [-8, 30]],
];

const SEA_Y = -11;
const BENCH_Y = -13;
const PLATTER = 96;
/** The marble run's drawn height: short enough that the map picker's high view shows it whole */
const RUN_H = 23;

const LOOK: RoomLook = { ...WORKSHOP_DAY, lampPower: 1.45, fillPower: 0.42, haze: 9 };

/** The houses the old builder stood in its hamlets: centre, yaw, width, height, and whether it has an upper room */
function houses() {
  const out: Array<{ x: number; z: number; yaw: number; w: number; h: number; upper: boolean; k: number }> = [];
  HAMLETS.forEach(([hx, hz, yaw, count], k) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < count; i++) {
      const along = (i - (count - 1) / 2) * 7.5;
      out.push({
        x: hx + c * along, z: hz - s * along, yaw, w: 5 + seeded(k * 3 + i, 93) * 1.5, h: 3.6 + seeded(k * 3 + i, 94) * 1.4,
        upper: seeded(k * 3 + i, 95) > 0.4, k: k * 3 + i,
      });
    }
  });
  return out;
}

// ---- shapes of my own --------------------------------------------------------------------------------------------------

/** A strip along a run of point pairs, its faces turned toward `ref` */
function strip(rows: Vector3[][], ref: (x: number, y: number, z: number) => [number, number, number]): Geo {
  return facing(grid(rows, false), ref);
}

/** A flat band between two matching open lines (x, z) at height y, facing up: robust where an earclip of a thin outline is not */
function band(a: Pt[], b: Pt[], y: number): Geo {
  const rows = [a.map(([x, z]) => new Vector3(x, y, z)), b.map(([x, z]) => new Vector3(x, y, z))];
  return facing(grid(rows, false), () => [0, 1, 0]);
}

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

// ---- the design ------------------------------------------------------------------------------------------------------

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new SetShop(scene, "asbwood");
    const paints = housePaints(shop);
    const undo = room(shop, LOOK);

    const cliff = shop.paint("cliffPly", rgb(0.86, 0.36, 0.15), { rough: 0.6, texture: paints.grain, tile: 6, glow: 0.04 });
    // the lawn the armies fight on: the island's bright felt, matt so the lamp lays no pale glare over it
    const grassFelt = shop.paint("islandFelt", rgb(0.33, 0.6, 0.2), { rough: 1, texture: paints.felt, tile: 3.5, glow: 0.08 });
    const lawnLight = shop.paint("lawnLight", rgb(0.47, 0.69, 0.26), { rough: 1, texture: paints.felt, tile: 3.5, glow: 0.08 });
    for (const q of [grassFelt, lawnLight]) q.mat.roughness = 0.9;
    const shelfFelt = shop.paint("shelfFelt", rgb(0.36, 0.52, 0.12), { rough: 1, texture: paints.felt, tile: 3.5, glow: 0.05 });
    const pathFelt = shop.paint("pathFelt", rgb(0.96, 0.84, 0.56), { rough: 1, texture: paints.felt, tile: 3, glow: 0.08 });
    const white = shop.paint("sugarWhite", rgb(0.98, 0.97, 0.94), { rough: 0.3, glow: 0.1 });
    const teal = shop.paint("aegeanTeal", rgb(0.02, 0.56, 0.64), { rough: 0.25, glow: 0.08 });
    const drum = shop.paint("towerDrum", rgb(0.84, 0.38, 0.16), { rough: 0.3, grain: 0.3, glow: 0.05 });
    const glass = [
      shop.paint("marbleTeal", rgb(0.1, 0.86, 0.78), { rough: 0.04, glow: 0.25, alpha: 0.88 }),
      shop.paint("marbleAmber", rgb(1, 0.68, 0.08), { rough: 0.04, glow: 0.25, alpha: 0.88 }),
      shop.paint("marbleLime", rgb(0.6, 0.95, 0.2), { rough: 0.04, glow: 0.25, alpha: 0.88 }),
      shop.paint("marbleViolet", rgb(0.66, 0.4, 0.92), { rough: 0.04, glow: 0.25, alpha: 0.88 }),
    ];
    const marble = (x: number, y: number, z: number, r: number, k: number) => shop.put(glass[k % glass.length], ballGeo(r, 16), at(x, y + r, z, k));

    // ---- the room: a painted Aegean behind, the bench below, the platter of resin sea
    const painting = paintBackdrop(scene, "asbwood_backdropTex", {
      skyTop: "#1f7fdc", skyLow: "#bfe6ff", cloud: "#ffffff", clouds: 6,
      hills: ["#7cc6d2", "#4fb39a", "#2f9e8a"], extras: [],
    });
    backdrop(shop, paints, painting, { radius: 112, a0: -14 * DEG, a1: 194 * DEG, y0: BENCH_Y, y1: 42 });
    workbench(shop, paints, BENCH_Y);
    const circle = (r: number, n = 120): Pt[] => Array.from({ length: n }, (_, k): Pt => [Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r]);
    shop.put(paints.oak, plyWall(circle(PLATTER + 1.4), SEA_Y + 1.2, BENCH_Y, { ply: 99 }));
    shop.put(paints.oak, plyWall(circle(PLATTER), SEA_Y + 1.2, SEA_Y - 0.4, { ply: 99, inward: true }));
    const lip = circle(PLATTER + 0.7, 160).map(([x, z]) => new Vector3(x, SEA_Y + 1.2, z));
    shop.put(paints.maple, tube([...lip, lip[0], lip[1]], () => 0.8, 10));
    resin(shop, circle(PLATTER), SEA_Y, rgb(0.0, 0.52, 0.66), 1.6);
    const foam = shop.paint("foam", rgb(0.94, 0.99, 0.98), { rough: 0.5, glow: 0.2 });
    ripples(shop, foam, -90, 90, -90, 90, SEA_Y - 0.25, 170, 5);

    // ---- the island's outline: the old rim, pushed out wherever a placement zone reaches past it, so every zone stands on felt
    const zones = (layout.placementZones ?? layout.zones).map((zn) => [
      zn.center.x - zn.size.x / 2, zn.center.x + zn.size.x / 2, zn.center.z - zn.size.z / 2, zn.center.z + zn.size.z / 2,
    ] as const);
    const islandR = (a: number) => {
      const [x, z] = rimAt(a);
      let r = Math.hypot(x, z) + 0.6;
      for (const [x0, x1, z0, z1] of zones) {
        const t = rayExit(a, x0, x1, z0, z1);
        if (t > 0) r = Math.max(r, t + 1.8);
      }
      return r;
    };
    // smooth the pushed-out radius a little so the cliff turns its corners round, never inside the zones
    const STEP = 2;
    const raw = Array.from({ length: 360 / STEP }, (_, k) => islandR(k * STEP * DEG));
    const radii = raw.map((r, k) => {
      const n = raw.length;
      let m = r;
      for (let d = -3; d <= 3; d++) m = Math.max(m, raw[(k + d + n) % n] - Math.abs(d) * 0.9);
      return m;
    });
    const outlineAt = (extra: number, jag = 0, seed = 0): Pt[] => radii.map((r, k) => {
      const a = k * STEP * DEG, e = r + extra + (jag ? (k % 2 === 0 ? jag : 0) + hash(k, seed) * jag * 0.5 : 0);
      return [Math.cos(a) * e, Math.sin(a) * e];
    });
    const radiusAt = (x: number, z: number) => {
      const a = (Math.atan2(z, x) / DEG + 360) % 360, k = a / STEP, k0 = Math.floor(k) % radii.length, k1 = (k0 + 1) % radii.length, t = k - Math.floor(k);
      return radii[k0] * (1 - t) + radii[k1] * t;
    };

    // the foot ledge: one low olive step all round the island, so the sea never shows in a slot between the shelves above it
    const LEDGE_Y = -8.6;
    const ledgeOut = outlineAt(6.5, 0.9, 81), ledgeIn = outlineAt(-2);
    shop.put(shelfFelt, band([...ledgeIn, ledgeIn[0]], [...ledgeOut, ledgeOut[0]], LEDGE_Y));
    shop.put(cliff, plyWall(ledgeOut, LEDGE_Y, SEA_Y - 1, { ply: 1.3, seed: 5 }));
    // a pale turquoise shallows bed under the resin round the ledge's foot, and a ring of white foam on top
    const shallowOut = outlineAt(15, 1.5, 61), shallowIn = outlineAt(5.5);
    const shallows = shop.paint("shallows", rgb(0.36, 0.9, 0.86), { rough: 0.8, glow: 0.14 });
    shop.put(shallows, band([...shallowIn, shallowIn[0]], [...shallowOut, shallowOut[0]], SEA_Y - 0.5));
    const foamOut = outlineAt(8.6, 0.8, 71), foamIn = outlineAt(6.2);
    shop.put(foam, band([...foamIn, foamIn[0]], [...foamOut, foamOut[0]], SEA_Y + 0.05));

    // ---- the island: green felt on a thick board, its edge terracotta plies straight down into the sea
    const rim = outlineAt(0, 0.35, 11);
    let flat = true;
    for (let x = -60; x <= 60 && flat; x += 3) for (let z = -54; z <= 54; z += 3) if (Math.abs(height(x, z)) > 0.01) { flat = false; break; }
    if (flat) shop.put(grassFelt, cap(rim, 0), undefined, { pick: true });
    else shop.put(grassFelt, sheet(height, -64, 64, -58, 58, 1, (x, z) => Math.hypot(x, z) < radiusAt(x, z) + 0.3), undefined, { pick: true });
    shop.put(cliff, plyWall(rim, 0, SEA_Y - 1, { ply: 1.3 }));
    // a dark walnut lip along the top of the cliff: a crisp line round the island from high up
    shop.put(paints.walnut, plyWall(outlineAt(0.12, 0.35, 11), 0.08, -0.35, { ply: 99 }));

    // the mosaic border: a cream band just inside the lip with turquoise tesserae every few metres
    const bandOut = outlineAt(-1.2), bandIn = outlineAt(-3.2);
    shop.put(pathFelt, band([...bandIn, bandIn[0]], [...bandOut, bandOut[0]], 0.025));
    radii.forEach((r, k) => {
      if (k % 2) return;
      const a = k * STEP * DEG, d = r - 2.2;
      shop.put(teal, box(0.9, 0.06, 0.9), at(Math.cos(a) * d, 0.03, Math.sin(a) * d, -a + Math.PI / 4));
    });

    // the lower shelves: smaller boards stepping down to the water round the island
    SHELVES.forEach(({ deg, span, reach, top }, n) => {
      const steps = Math.max(8, Math.round(span / 4));
      const inner: Pt[] = [], outer: Pt[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, a = (deg - span / 2 + span * t) * DEG, [rx, rz] = rimAt(a), r = Math.hypot(rx, rz);
        const jag = i === 0 || i === steps ? 1 : 0.85 + seeded(n * 31 + i, 501) * 0.3;
        const out = r + 0.5 + reach * Math.sin(Math.PI * t) ** 0.6 * jag;
        inner.push([(rx / r) * (r - 3), (rz / r) * (r - 3)]);
        outer.push([(rx / r) * Math.max(out, r - 2.5), (rz / r) * Math.max(out, r - 2.5)]);
      }
      shop.put(shelfFelt, band(inner, outer, top));
      shop.put(cliff, plyWall([...outer, ...inner.slice().reverse()], top, SEA_Y - 1, { ply: 1.3, seed: n }));
    });

    // little islets out in the platter: a stacked plywood rock, a felt cap, a sugar-cube house or a poplar
    const islets: Array<[number, number, number, number]> = [[125, 84, 5, 3], [160, 86, 4, 2], [35, 86, 4.5, 4], [70, 88, 3, 2.5], [230, 86, 3.5, 3]];
    islets.forEach(([deg, r, wide, tall], k) => {
      const x = Math.cos(deg * DEG) * r, z = Math.sin(deg * DEG) * r;
      const o = ellipse(x, z, wide, wide * 0.85, 16, 0.08, k);
      shop.put(shelfFelt, cap(o, SEA_Y + tall));
      shop.put(cliff, plyWall(o, SEA_Y + tall, SEA_Y - 0.6, { ply: 1, seed: k }));
      if (k % 2 === 0) {
        block(shop, white, x, SEA_Y + tall, z, 2.4, 2.4, 2.4, deg);
        block(shop, white, x + 0.4, SEA_Y + tall + 2.4, z, 1.4, 1.4, 1.4, deg);
      }
      turnedTree(shop, paints, "poplar", x + wide * 0.5, SEA_Y + tall, z - wide * 0.3, 4 + hash(k, 3) * 2, paints.leafDark, 900 + k);
    });

    // ---- mown stripes across the middle: broad bands of a hair lighter felt, calm but not bare
    const mown = shop.paint("mownFelt", rgb(0.41, 0.66, 0.24), { rough: 1, texture: paints.felt, tile: 3.5, glow: 0.08 });
    mown.mat.roughness = 0.9;
    for (let zc = -33; zc <= 25; zc += 12) {
      const pts: Pt[] = [];
      const half = (z: number) => 54 * 0.8 * (1 - Math.abs(z / (48 * 0.8)) ** 3) ** (1 / 3);
      for (let j = 0; j <= 6; j++) { const z = zc - 3 + j; pts.push([half(z), z]); }
      for (let j = 6; j >= 0; j--) { const z = zc - 3 + j; pts.push([-half(z), z]); }
      shop.put(mown, cap(pts, 0.008), undefined, { pick: true });
    }
    // a mosaic rosette in the middle of the lawn, where the armies meet: two rings of worn limestone tesserae inlaid in the grass round a
    // stone button, two near tones so a fight over it still reads
    const [stoneA, stoneB] = [shop.paint("tesseraPale", rgb(0.8, 0.75, 0.62), { rough: 0.7, grain: 0.2, glow: 0.04 }), shop.paint("tesseraDun", rgb(0.68, 0.6, 0.46), { rough: 0.7, grain: 0.2, glow: 0.04 })];
    for (const [r, n, s] of [[6.5, 36, 0.8], [4.2, 24, 0.7]] as Array<[number, number, number]>) {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        shop.put(k % 2 ? stoneA : stoneB, box(s, 0.04, s), at(Math.cos(a) * r, 0.015, Math.sin(a) * r, -a + Math.PI / 4));
      }
    }
    shop.put(stoneA, cap(ellipse(0, 0, 1.5, 1.5, 20), 0.03), undefined, { pick: true });

    // ---- light-green felt appliqué fields round the edge of the lawn (flat, between the props), the centre left one even green
    const fields: Array<[number, number, number, number, number]> = [
      [-30, -36, 9, 4.5, 0.15], [0, -42, 8, 3.5, 0], [34, -22, 4.5, 8, 0.3], [-44, -16, 4, 7, -0.1], [-12, 40, 4, 3, 0], [44, 10, 3.6, 6, 0.1],
      [-40, 32, 5, 3.5, 0.5], [12, 44, 4, 2.6, 0],
    ];
    fields.forEach(([cx, cz, rx, rz, yaw], k) => {
      const o = ellipse(0, 0, rx, rz, 20, 0.07, k).map(([x, z]): Pt => [cx + x * Math.cos(yaw) - z * Math.sin(yaw), cz + x * Math.sin(yaw) + z * Math.cos(yaw)]);
      shop.put(lawnLight, cap(o, 0.015), undefined, { pick: true });
    });

    // ---- sandy paths at the back of the field, as the old trails ran
    for (const trail of TRAILS) {
      for (let i = 1; i < trail.length; i++) {
        const [x0, z0] = trail[i - 1], [x1, z1] = trail[i];
        const l = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / l) * 1.2, nz = ((x1 - x0) / l) * 1.2;
        shop.put(pathFelt, cap([[x0 + nx, z0 + nz], [x0 - nx, z0 - nz], [x1 - nx, z1 - nz], [x1 + nx, z1 + nz]], 0.03 + i * 0.002), undefined, { pick: true });
        shop.put(pathFelt, cap(ellipse(x1, z1, 1.2, 1.2, 12), 0.03 + i * 0.002), undefined, { pick: true });
      }
    }

    // ---- flower drifts: turned pins with white and amber heads along the edge of the lawn
    const pin = turn(new Profile([[0, 0.05], [0.45, 0.035], [0.55, 0.035]]), 5, 1);
    const head = turn(new Profile([[-0.15, 0], [0, 0.17], [0.15, 0]]), 8, 2);
    for (let c = 0; c < 34; c++) {
      const a = hash(c, 111) * Math.PI * 2, [rx, rz] = rimAt(a), rr = Math.hypot(rx, rz), f = (rr - 5 - hash(c, 112) * 5) / rr;
      const cx = rx * f, cz = rz * f;
      if (cz > 26 && Math.abs(cx) < 40) continue;
      for (let k = 0; k < 8; k++) {
        const x = cx + (hash(c * 7 + k, 113) - 0.5) * 3.4, z = cz + (hash(c * 7 + k, 114) - 0.5) * 2.4;
        shop.put(paints.walnut, pin, at(x, 0, z));
        shop.put((c + k) % 3 ? white : paints.ochre, head, at(x, 0.6, z));
      }
    }

    // ---- name the colliders
    const near = (o: Obstacle, x: number, z: number, d = 0.6) => Math.hypot(o.center.x - x, o.center.z - z) < d;
    const homes = houses();
    const leftovers: Obstacle[] = [];
    let drawn = 0;
    for (const o of layout.obstacles) {
      const { x, z } = o.center, y = height(x, z);
      if (Math.hypot(x, z) > radiusAt(x, z) + 1) continue; // off the island: nobody reaches it
      drawn++;
      if (o.type === "box") {
        if (near(o, LEANER.x, LEANER.z)) {
          // a toy post with its lintel block leaning down onto the felt
          block(shop, paints.cream, 45, y, 21, 1.3, 6, 1.3);
          shop.put(paints.cream, box(6.2, 1, 1.3), at(42.5, y + 2.6, 21.3, 0, 1, 1, 1, 0, -0.8));
        } else if (Math.abs(z - GATE.z) < 1 && Math.abs(Math.abs(x - GATE.x) - 2.6) < 0.6) {
          column(shop, paints.cream, x, y, z, 6, 0.62, Math.round(x));
          if (x > GATE.x) {
            // the lintel across both posts, with a turquoise band
            block(shop, paints.cream, GATE.x, y + 6, GATE.z, 7.6, 1, 1.5);
            shop.put(teal, box(7.7, 0.25, 1.55), at(GATE.x, y + 6.4, GATE.z));
          }
        } else {
          block(shop, paints.cream, x, y, z, o.halfX * 2, 1.6, o.halfZ * 2);
        }
        continue;
      }
      const r = o.radius;
      const hill = HILLS.find(([hx, hz]) => near(o, hx, hz));
      if (hill) { contourHill(o, hill); continue; }
      if (near(o, TOWER.x, TOWER.z)) { marbleRun(o); continue; }
      const home = homes.find((h) => near(o, h.x, h.z));
      if (home) { sugarHouse(home, y); continue; }
      const col = COLUMNS.find(([cx, cz]) => near(o, cx, cz));
      if (col) {
        // a broken turned column on its plinth, its top drum knocked to the felt beside it
        block(shop, paints.cream, x, y, z, 1.6, 0.5, 1.6);
        column(shop, paints.cream, x, y + 0.5, z, col[2], 0.5, Math.round(x * 7));
        const a = hash(x, 5) * Math.PI * 2;
        shop.put(paints.cream, turn(new Profile([[0, 0.48], [0.8, 0.48]]), 14, 1), at(x + Math.cos(a) * 1.1, y + 0.48, z + Math.sin(a) * 1.1, a, 1, 1, 1, 0, Math.PI / 2));
        continue;
      }
      const fall = FALLEN.find(([fx, fz]) => near(o, fx, fz));
      if (fall) {
        // a short fallen drum and a stump: kept inside the collider
        shop.put(paints.cream, turn(new Profile([[-1.1, 0.5], [1.1, 0.5]]), 14, 1), at(x, y + 0.5, z, fall[2], 1, 1, 1, 0, Math.PI / 2));
        block(shop, paints.cream, x + 0.2, y, z + 0.9, 1.2, 0.5, 0.9, fall[2] + 0.5);
        continue;
      }
      if (Math.abs(r - 0.55) < 0.02) {
        turnedTree(shop, paints, "poplar", x, y, z, 6 + hash(x, z) * 2.5, drawn % 3 === 0 ? paints.leafLight : paints.leafDark, Math.round(x * 13 + z));
        continue;
      }
      leftovers.push(o);
    }
    for (const [k, o] of leftovers.entries()) {
      const { x, z } = o.center, y = height(x, z), r = o.type === "cylinder" ? o.radius : 1;
      if (r <= 1.2) {
        turnedTree(shop, paints, "pear", x, y, z, 6 + hash(k, 21) * 2.5, paints.leafOlive, 300 + k);
      } else {
        // a heap of big glass marbles that ran off the track, in a turned maple saucer as big as its collider
        shop.put(paints.maple, turn(new Profile([[0, r * 0.85], [0.25, r * 0.95], [0.4, r * 0.9]]), 22, 1), at(x, y, z));
        const n = 4;
        for (let i = 0; i < n; i++) {
          const a = (i / (n - 1)) * Math.PI * 2 + hash(k, 32) * 3, d = i === n - 1 ? 0 : r * 0.42, s = r * (i === n - 1 ? 0.36 : 0.32);
          marble(x + Math.cos(a) * d, y + (i === n - 1 ? r * 0.38 : 0.3), z + Math.sin(a) * d, s, k + i);
        }
      }
    }

    // ---- the hills: stacked plywood contour layers, white block stairs between them, a toy temple on top
    function contourHill(o: Obstacle, [, , , top]: [number, number, number, number]): void {
      const R = (o as { radius: number }).radius, { x, z } = o.center;
      const tiers = 3, h = top / tiers;
      for (let t = 0; t < tiers; t++) {
        const f = 1 - t * 0.26, cz = z + t * 1.4;
        const outline = ellipse(x, cz, R * f, R * 0.92 * f, 40, 0.035, t + x);
        shop.put(t % 2 ? lawnLight : grassFelt, cap(outline, (t + 1) * h));
        shop.put(cliff, plyWall(outline, (t + 1) * h, t === 0 ? -0.2 : t * h, { ply: 1.1, seed: t * 3 }));
        shop.put(paints.walnut, plyWall(ellipse(x, cz, R * f + 0.1, R * 0.92 * f + 0.1, 40, 0.035, t + x), (t + 1) * h + 0.06, (t + 1) * h - 0.3, { ply: 99 }));
        if (t > 0) {
          // a flight of white blocks up the front, from this layer's foot to its top
          const z0 = z + (t - 1) * 1.4 - R * 0.92 * (f + 0.26) + 0.6, z1 = cz - R * 0.92 * f;
          for (let s = 0; s < 4; s++) {
            const sz = z0 + ((z1 - z0) * (s + 0.5)) / 4;
            block(shop, white, x - 1.5, t * h, sz, 3, (h * (s + 1)) / 4, (z1 - z0) / 4 + 0.05);
          }
        }
      }
      // the temple: a cream stylobate, six white columns, a teal pediment roof
      const ty = top, tz = z + 2.8 + 0.6;
      block(shop, paints.cream, x + 1, ty, tz, 5.2, 0.6, 4.4);
      for (const dx of [-1.8, 0, 1.8]) for (const dz of [-1.5, 1.5]) column(shop, white, x + 1 + dx, ty + 0.6, tz + dz, 2.6, 0.28, dx * 3 + dz);
      block(shop, white, x + 1, ty + 3.2, tz, 5.4, 0.45, 4.6);
      shop.put(teal, cutout([[-2.9, 0], [2.9, 0], [0, 1.4]], 4.6), at(x + 1, ty + 3.65, tz));
    }

    // ---- the marble run: turned terracotta drums with a maple track winding round them, marbles rolling down to a brass cup
    function marbleRun(o: Obstacle): void {
      const { x: X, z: Z } = o.center, H = RUN_H, y0 = height(X, Z);
      const R0 = 7.4, R1 = 4.2, coreR = (y: number) => R0 + (R1 - R0) * (y / H);
      // the tower: six drums, alternating terracotta and cream, each a little proud at its foot
      const sections = 6;
      for (let i = 0; i < sections; i++) {
        const a = (i / sections) * H, b = ((i + 1) / sections) * H;
        shop.put(i % 2 ? paints.cream : drum, turn(new Profile([[a, coreR(a) * 1.04], [a + 0.5, coreR(a) * 1.02], [b - 0.6, coreR(b) * 0.99], [b, coreR(b) * 0.96]]), 28, 2), at(X, y0, Z, i * 0.7));
        shop.put(paints.walnut, turn(new Profile([[b - 0.2, coreR(b) * 1.0], [b, coreR(b) * 1.05], [b + 0.2, coreR(b) * 1.0]]), 28, 2), at(X, y0, Z));
      }
      // the summit shrine: a cream disc, six white columns, a teal dome with a brass finial
      shop.put(paints.cream, turn(new Profile([[0, R1 * 1.2], [0.6, R1 * 1.25], [0.8, R1 * 1.1]]), 24, 2), at(X, y0 + H, Z));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        column(shop, white, X + Math.cos(a) * R1 * 0.8, y0 + H + 0.8, Z + Math.sin(a) * R1 * 0.8, 3, 0.32, i);
      }
      shop.put(white, turn(new Profile([[0, R1 * 1.05], [0.4, R1 * 1.05]]), 24, 1), at(X, y0 + H + 3.8, Z));
      shop.put(teal, turn(new Profile([[0, R1 * 0.95], [R1 * 0.5, R1 * 0.75], [R1 * 0.85, 0]]), 24, 3), at(X, y0 + H + 4.2, Z));
      shop.put(paints.brass, ballGeo(0.5, 10), at(X, y0 + H + 4.2 + R1 * 0.85, Z));

      // the track: a U channel round the tower, built as strips so every face looks the right way
      const turns = 2.25, N = 240, lo = 1.6, hi = H - 2.4;
      const angle = (f: number) => f * turns * Math.PI * 2 - Math.PI / 2;
      const yAt = (f: number) => y0 + lo + f * (hi - lo);
      const P = (f: number, dr: number, dy: number) => {
        const a = angle(f), y = yAt(f), r = coreR(y - y0) + dr;
        return new Vector3(X + Math.cos(a) * r, y + dy, Z + Math.sin(a) * r);
      };
      const W = 3, lip = 0.3;
      const faces: Array<[[number, number], [number, number], "up" | "down" | "out" | "in"]> = [
        [[0.1, 0.7], [0.1 + lip, 0.7], "up"], [[0.1 + lip, 0.7], [0.1 + lip, 0], "out"], [[0.1 + lip, 0], [W - lip, 0], "up"],
        [[W - lip, 0], [W - lip, 0.9], "in"], [[W - lip, 0.9], [W, 0.9], "up"], [[W, 0.9], [W, -0.5], "out"], [[W, -0.5], [0.1, -0.5], "down"],
      ];
      for (const [[r0, d0], [r1, d1], way] of faces) {
        const rows: Vector3[][] = [];
        for (let s = 0; s <= N; s++) rows.push([P(s / N, r0, d0), P(s / N, r1, d1)]);
        shop.put(way === "up" && r0 > 0.5 ? paints.maple : paints.oak, strip(rows, (x, _y, z) => {
          if (way === "up") return [0, 1, 0];
          if (way === "down") return [0, -1, 0];
          const k = way === "out" ? 1 : -1;
          return [(x - X) * k, 0, (z - Z) * k];
        }));
      }
      // brass rail pins along the outer lip, a brass bracket under the track every eighth of a turn
      for (let s = 0; s <= turns * 8; s++) {
        const f = s / (turns * 8);
        const top = P(f, W - lip / 2, 0.9);
        shop.put(paints.brass, ballGeo(0.26, 8), at(top.x, top.y, top.z));
        shop.put(paints.brass, tube([P(f, 0, -0.5), P(f, W - lip / 2, -0.55)], () => 0.15, 6));
      }
      // marbles on their way down
      [0.05, 0.15, 0.27, 0.37, 0.5, 0.62, 0.73, 0.85, 0.95].forEach((f, k) => {
        const c = P(f, (W + 0.1) / 2, 0);
        marble(c.x, c.y, c.z, 1.05, k);
      });
      // the catch-cup at the foot, where the track runs out, with the marbles that made it
      const end = P(-0.035, W / 2, 0);
      shop.put(paints.brass, turn(new Profile([[0, 1.0], [0.25, 1.5], [1.2, 2.0], [1.35, 2.05]]), 22, 2), at(end.x, y0, end.z));
      shop.put(paints.walnut, turn(new Profile([[1.1, 1.85], [1.12, 0]]), 22, 1), at(end.x, y0, end.z));
      for (let k = 0; k < 3; k++) marble(end.x + Math.cos(k * 2.1) * 0.75, y0 + 1.1, end.z + Math.sin(k * 2.1) * 0.75, 0.7, k + 2);
      // a turned walnut plinth under the whole tower
      shop.put(paints.walnut, turn(new Profile([[0, R0 * 1.14], [0.5, R0 * 1.16], [0.7, R0 * 1.06]]), 30, 1), at(X, y0, Z));
    }

    // ---- the houses: sugar-cube dice, turquoise pips for windows, a turquoise door facing the field
    function sugarHouse(hs: { x: number; z: number; yaw: number; w: number; h: number; upper: boolean; k: number }, y: number): void {
      const { x, z, yaw, w, h, upper } = hs, d = 5.4;
      const place = (lx: number, ly: number, lz: number, rx = 0, rz = 0) => at(lx, ly, lz, 0, 1, 1, 1, rx, rz).multiply(at(x, y, z, yaw));
      const e = 0.35;
      shop.put(white, box(w - e * 2, h, d - e * 2), place(0, 0, 0));
      shop.put(white, box(w, h - e * 2, d - e * 2), place(0, e, 0));
      shop.put(white, box(w - e * 2, h - e * 2, d), place(0, e, 0));
      const pip = turn(new Profile([[-0.07, 0.45], [0.07, 0.45]]), 14, 1);
      shop.put(teal, cutout([[-0.6, 0], [0.6, 0], [0.6, 1.5], [0, 2.1], [-0.6, 1.5]], 0.14), place(0, 0, -d / 2 - 0.02));
      for (const dx of [-1, 1]) shop.put(teal, pip, place(dx * w * 0.3, h * 0.62, -d / 2, Math.PI / 2));
      for (const side of [-1, 1]) for (const t of [-1, 0, 1]) shop.put(teal, pip, place((side * w) / 2, h / 2 + t * h * 0.24, t * d * 0.24 * side, 0, Math.PI / 2));
      for (const t of [-1, 1]) shop.put(teal, pip, place(t * w * 0.24, h / 2 + t * h * 0.22, d / 2, Math.PI / 2));
      // a turquoise top: the roof painted, as island houses' domes and doors are
      shop.put(teal, box(w - 0.5, 0.18, d - 0.5), place(0, h, 0));
      if (upper) {
        const u = 2.8, c = Math.cos(yaw), s = Math.sin(yaw);
        block(shop, white, x + c * 1, y + h, z - s * 1, u, u, u, yaw);
        shop.put(teal, turn(new Profile([[0, 1.2], [0.6, 0.95], [1.1, 0]]), 16, 3), at(x + c * 1, y + h + u, z - s * 1));
        shop.put(teal, pip, place(1, h + u / 2, -u / 2, Math.PI / 2));
      }
    }

    // ---- the runaways: big glass marbles that rolled off the set onto the bench in front
    marble(-30, BENCH_Y, -PLATTER - 9, 2.4, 1);
    marble(-23, BENCH_Y, -PLATTER - 14, 1.8, 0);
    marble(36, BENCH_Y, -PLATTER - 10, 2.1, 3);

    shop.finish();
    return undo;
  },
};
export default design;
