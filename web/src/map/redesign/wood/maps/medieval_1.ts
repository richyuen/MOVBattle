// Medieval 1, Turned wood: "the castle play-set". Two thick plywood boards topped with spring felt stand in a tray of poured sea-green resin,
// a toy arch bridge spans the gap between them, a wooden ruler leans down the inlet as the landing ramp, and the right bank's ruins are a
// half-built castle of painted toy blocks and turned columns. Turned trees on round feet stand where the old oaks stood.
// Layout (kept): the cliff outline SHORE, the bridge at z -3..5, the inlet ramp, the ruins' and trees' colliders all come from map/tabs/medieval_1.ts.
import { Vector3 } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import {
  DEG, SetShop, WORKSHOP_DAY, archBlock, backdrop, paintBackdrop, at, block, board, box, cap, column, cone, cutout, hash, housePaints, resin, rgb, ripples, room,
  tray, turn, turnedTree, workbench, Profile, type Pt, type TreeKind,
} from "../set";

// [z, inside |x|, outside |x|] from the old builder: each plateau runs from the gap (inside) to its far cliff (outside)
const SHORE = [
  [-43, 12, 24], [-35, 9, 38], [-23, 7, 48], [-10, 5, 52], [-3, 4, 53],
  [5, 4, 53], [18, 6, 49], [31, 8, 40], [40, 13, 25],
] as const;
const SEA_Y = -17;
const BENCH_Y = -19;

function plateauOutline(side: number): Pt[] {
  const inner = SHORE.map(([z, inside]) => [side * inside, z] as Pt);
  const outer = [...SHORE].reverse().map(([z, , outside]) => [side * outside, z] as Pt);
  // round the two far corners a little with midpoints pulled in
  return [...inner, ...outer];
}

/** True when (x, z) is on a plateau's felt */
function onLand(x: number, z: number, pad = 0): boolean {
  for (let i = 1; i < SHORE.length; i++) {
    const [front, near, far] = SHORE[i - 1];
    const [back, nextNear, nextFar] = SHORE[i];
    if (z < front || z > back) continue;
    const t = (z - front) / (back - front);
    const ax = Math.abs(x);
    return ax > near + (nextNear - near) * t + pad && ax < far + (nextFar - far) * t - pad;
  }
  return false;
}

// The ruins in the old builder: wall rows [x, first z, count] (blocks 3 m apart) and pillars [x, z, courses]
const WALLS = [[12, -29, 5], [10.5, 14, 6], [24, 31, 4]] as const;
const PILLARS = [[12.6, 18, 8], [15.4, -27.7, 5], [31.8, 32, 4]] as const;

const design: MapDesign = {
  build({ scene, layout }) {
    const shop = new SetShop(scene, "m1wood");
    const paints = housePaints(shop);
    const undo = room(shop, WORKSHOP_DAY);

    // the painted backdrop round the back of the tray: a spring sky, rolling hills, a little castle far off
    const painting = paintBackdrop(scene, "m1wood_backdropTex", {
      skyTop: "#5aaee8", skyLow: "#d6efff", cloud: "#ffffff", clouds: 7,
      hills: ["#a6d872", "#74c24c", "#4fa83a"], extras: ["castle", "trees"],
    });
    backdrop(shop, paints, painting, { cz: -6, radius: 96, a0: -12 * DEG, a1: 192 * DEG, y0: BENCH_Y, y1: 34 });

    // the bench and the tray of resin sea
    workbench(shop, paints, BENCH_Y);
    tray(shop, paints, -64, 64, -56, 60, BENCH_Y, SEA_Y + 1.4);
    resin(shop, [[-64, -56], [64, -56], [64, 60], [-64, 60]], SEA_Y, rgb(0.12, 0.72, 0.7), 1.8);
    const foam = shop.paint("ripple", rgb(0.86, 0.94, 0.86), { rough: 0.5, glow: 0.2 });
    ripples(shop, foam, -60, 60, -52, 56, SEA_Y - 0.25, 140, 3);

    // the two boards: felt on top, plies down the cliffs into the resin
    for (const side of [-1, 1]) {
      const [top, edge] = board(plateauOutline(side), 0, SEA_Y - 1.5, 1.1);
      shop.put(paints.meadow, top, undefined, { pick: true });
      shop.put(paints.ply, edge);
    }

    // appliqué: darker felt patches cut in soft blobs, a hair above the lawn
    for (let k = 0; k < 26; k++) {
      const side = k % 2 ? 1 : -1;
      const z = -36 + hash(k, 61) * 70, x = side * (10 + hash(k, 62) * 40);
      const r = 2.2 + hash(k, 63) * 3.8;
      if (!onLand(x, z, r + 0.5)) continue;
      const blob: Pt[] = [];
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * Math.PI * 2, e = r * (1 + 0.18 * Math.sin(a * 3 + k) + 0.1 * Math.sin(a * 5 + k * 2));
        blob.push([x + Math.cos(a) * e, z + Math.sin(a) * e * 0.8]);
      }
      shop.put(paints.lime, cap(blob, 0.03), undefined, { pick: true });
    }

    // flowers: turned pins with an ochre or cream ball head, in little clusters on the flanks (never where the armies stand)
    const pin = new Profile([[0, 0.05], [0.4, 0.035], [0.55, 0.035]]);
    for (let k = 0; k < 40; k++) {
      const side = k % 2 ? 1 : -1;
      const x = side * (36 + hash(k, 71) * 14), z = -38 + hash(k, 72) * 74;
      if (!onLand(x, z, 1)) continue;
      for (let j = 0; j < 3; j++) {
        const fx = x + (hash(k, 73 + j) - 0.5) * 1.6, fz = z + (hash(k, 76 + j) - 0.5) * 1.6;
        shop.put(paints.walnut, turn(pin, 6, 1), at(fx, 0, fz));
        shop.put(j % 2 ? paints.ochre : paints.cream, turn(new Profile([[-0.14, 0], [0, 0.14], [0.14, 0]]), 8, 2), at(fx, 0.6, fz));
      }
    }

    // the bridge: a maple deck plank on a cream arch block, spindle rails along both edges
    // (a hair above the felt it rests on at either end, which flickered through it)
    shop.put(paints.maple, box(12.4, 0.5, 9.4), at(0, -0.455, 1), { pick: true });
    archBlock(shop, paints.cream, 0, SEA_Y - 0.5, -2.4, 9.6, 16.9, 1.6);
    archBlock(shop, paints.cream, 0, SEA_Y - 0.5, 4.4, 9.6, 16.9, 1.6);
    shop.put(paints.ochre, box(9.6, 0.6, 7.2), at(0, -1.1, 1));
    const spindle = new Profile([[0, 0.13], [0.12, 0.13], [0.18, 0.08], [0.45, 0.12], [0.62, 0.07], [0.88, 0.07], [0.95, 0.12], [1.02, 0.12]]);
    // knee-high and just outside the walkway (z -3..5, water past it), so a man at the deck's edge is not drawn standing in the rail
    for (const z of [-3.4, 5.4]) {
      for (let x = -5.5; x <= 5.51; x += 1.1) shop.put(paints.maple, turn(spindle, 10, 2), at(x, 0, z, 0, 1, 0.55, 1));
      shop.put(paints.walnut, box(11.8, 0.14, 0.26), at(0, 0.56, z));
    }

    // the landing ramp: a wooden ruler leaning down the inlet from the west lawn to a block landing by a toy door
    const start = new Vector3(-7.4, -0.05, -18), end = new Vector3(-1.9, -5.9, -4);
    const run = end.subtract(start);
    const len = run.length(), yaw = Math.atan2(run.x, run.z), pitch = Math.atan2(-run.y, Math.hypot(run.x, run.z));
    const mid = start.add(run.scale(0.5));
    // ruler space: x across, y up from its face, z along it; placed by turning, then moving to the ramp's middle
    const onRuler = (x: number, y: number, z: number) => at(x, y, z).multiply(at(0, 0, 0, yaw, 1, 1, 1, pitch)).multiply(at(mid.x, mid.y, mid.z));
    shop.put(paints.maple, box(3.3, 0.35, len), onRuler(0, -0.35, 0), { pick: true });
    const ink = shop.paint("ink", rgb(0.08, 0.06, 0.05), { rough: 0.3, glow: 0 });
    for (let j = 1, k = 0; j < len; j += 0.5, k++) {
      const tick = k % 4 === 3 ? 1.0 : k % 2 ? 0.6 : 0.35;
      shop.put(ink, box(tick, 0.02, 0.07), onRuler(-1.55 + tick / 2, 0, j - len / 2));
    }
    block(shop, paints.sage, -1.95, -6.4, -1.6, 4.2, 0.6, 4.4);
    const door: Pt[] = [[-1.05, 0], [1.05, 0], [1.05, 2.1]];
    for (let j = 1; j < 10; j++) { const a = (j / 10) * Math.PI; door.push([Math.cos(a) * 1.05, 2.1 + Math.sin(a) * 1.05]); }
    door.push([-1.05, 2.1]);
    shop.put(paints.oak, cutout(door, 0.22), at(-1.95, -5.8, -2.6));
    shop.put(paints.brass, turn(new Profile([[-0.12, 0], [0, 0.12], [0.12, 0]]), 8, 2), at(-1.3, -4.3, -2.75));

    // the ruins: a half-built toy castle. Wall rows of stacked blocks, chalk colours in turn, with a few blocks knocked off
    const chalk = [paints.cream, paints.ochre, paints.sage, paints.terracotta];
    let n = 0;
    for (const [x, startZ, count] of WALLS) {
      for (let i = 0; i < count; i++, n++) {
        const z = startZ + i * 3, courses = 1 + ((i * 7 + count) % 3);
        for (let c = 0; c < courses; c++) {
          const tilt = (hash(n, c + 80) - 0.5) * 0.14;
          block(shop, chalk[(n + c) % chalk.length], x + (c % 2) * 0.2, c * 1.25, z, 1.5, 1.25, 2.9, tilt);
        }
        if (i % 3 === 0) cone(shop, paints.terracotta, x, courses * 1.25, z, 1.5, 0.95);
      }
      // a fallen block lying by the wall's end
      block(shop, chalk[n % chalk.length], x + 2.2, 0, startZ + count * 3 + 0.4, 1.25, 1.25, 1.25, 0.6);
    }
    for (const [x, z, courses] of PILLARS) {
      const h = courses * 1.04;
      column(shop, paints.cream, x, 0, z, h, 0.85, courses);
      if (courses === 8) {
        block(shop, paints.terracotta, x + 0.4, h, z, 3.6, 0.6, 2.4, 0.1);
        cone(shop, paints.ochre, x + 0.4, h + 0.6, z, 1.6, 0.7);
      }
    }

    // trees: one turned tree on every tree collider the layout kept (the ruins' colliders are the walls and pillars above)
    const ruins = [...WALLS.flatMap(([x, s, c]) => Array.from({ length: c }, (_, i) => [x, s + i * 3])), ...PILLARS.map(([x, z]) => [x, z])];
    const kinds: TreeKind[] = ["lollipop", "pear", "pine", "lollipop", "poplar"];
    const leaves = [paints.leafLight, paints.leafDark, paints.leafOlive];
    let t = 0;
    for (const o of layout.obstacles) {
      if (o.type !== "cylinder") continue;
      const { x, z } = o.center;
      if (ruins.some(([rx, rz]) => Math.hypot(rx - x, rz - z) < 0.6)) continue;
      // colliders the old builder left off the boards stand over the sea, where no one can reach: nothing to draw there
      if (!onLand(x, z)) continue;
      const h = 6 + hash(t, 91) * 3.5;
      turnedTree(shop, paints, kinds[t % kinds.length], x, 0, z, h, leaves[t % leaves.length], t);
      t++;
    }
    // a few small trees on the far corners of the boards, drawn only, away from every path
    for (let k = 0; k < 18; k++) {
      const side = k % 2 ? 1 : -1;
      const x = side * (44 + hash(k, 95) * 8), z = -30 + hash(k, 96) * 56;
      if (!onLand(x, z, 2)) continue;
      turnedTree(shop, paints, kinds[(k + 2) % kinds.length], x, 0, z, 3.5 + hash(k, 97) * 2.5, leaves[(k + 1) % leaves.length], 200 + k);
    }

    shop.finish();
    return undo;
  },
};
export default design;
