// The haunted plateaus as the campaign's map would have them: its violet country at night, two boards of dusky turf on heaps of violet timber with a chasm of
// cotton fog between them and a bridge of boards across. Giant pumpkins grin on the field, bare trees and star-topped ones stand round its rim, a lit tower
// watches over the graves, and behind it all a crooked house leans on its hill under the moon.
// Layout (kept): the colliders and the void of the chasm come from map/tabs/spooky_1.ts, the same list the Turned wood set dresses (wood/maps/spooky_1.ts).
// Only the ground's height is this look's own (relief/land/spooky_1.ts).
import type { MapDesign } from "../../kit";
import { GROUND, floorBeingLaid } from "../../../../render/floor";
import { DEG, at, box, hash, housePaints, rgb, room, type Geo, type RoomLook } from "../../wood/set";
import { FACE_ON, bareTree, bats, brokenColumn, candles, crookedHouse, fog, grave, headstone, lanternPost, pools, pumpkin, railings, starTree, tomb, type Pool } from "../haunt";
import { tone } from "../joinery";
import { noise } from "../lay";
import { archedLight, coping, courses, roundTower } from "../masonry";
import { BRIDGE, GRID, LEVEL, deckAt, inland, land, lip } from "../land/spooky_1";
import { boardRock, ship } from "../scenery";
import { boardBridge, heap } from "../storeys";
import { GRAIN, NIGHT, SPAN, cut, finishSet, footing, landGrain, rolledEdge, seaAndTable, seaRose } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** A night in the workshop: an indigo room, a low moon behind the set and to its right, long shades toward whoever looks on */
const LOOK: RoomLook = {
  wallTop: rgb(0.02, 0.03, 0.1), wallLow: rgb(0.06, 0.09, 0.24), lamp: rgb(0.74, 0.8, 1.15), lampPower: 1.05, fill: rgb(0.54, 0.58, 1.1), fillGround: rgb(0.14, 0.13, 0.3), fillPower: 0.55,
  haze: 2.4, flowers: 0, sun: { up: 28, turn: -35 },
};
const ASH = { stain: stain(0.5, 0.42, 0.64), cut: cut(-0.3, 1.2, [0, 0], 70) }, PATH = { stain: stain(0.7, 0.6, 0.7), cut: cut(0.2, 1.2, [0, 0], 80) };
/** The boards of the heap under each half, from the sea up */
const bed = (k: number) => tone([stain(0.4, 0.33, 0.52), stain(0.5, 0.42, 0.62), stain(0.44, 0.35, 0.5), stain(0.54, 0.46, 0.68)][k % 4], k, 0.16);

const INK = stain(0.24, 0.18, 0.31), PLUM = stain(0.36, 0.24, 0.42);
const TOWER = [33, 33.5], PILLAR = [47, 7];
/** The graves on the field, let into the turf where the armies stand, and the rows of stones behind them where they do not */
const PLOT = { x0: 13, z0: 13, rows: 4, cols: 6 };

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "s1rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.5, 0.45), lit = shop.paint("lit", rgb(1, 0.68, 0.22), { rough: 0.3, glow: 1.15 }), ghost = shop.paint("ghost", rgb(1, 0.38, 0.86), { rough: 0.3, glow: 1.1 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }
    const hills = (x: number, z: number) => lie.hills.read(x, z), trod = (x: number, z: number) => hills(x, z) - LEVEL.road, { low: foot } = footing(shop, wood, height);

    // ---- the ash and the path: veneers under one printed sheet, on heaps of boards that drop to the sea and into the chasm
    const paths = lie.path.over(0), sheet = new Sheet(scene, "s1rel_landSheet", SPAN.land, 2048), print = landGrain();
    sheet.grain([...lie.ash, ...paths.map((l) => l.slice().reverse())], print, ASH.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(paths, print, PATH.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.burn(lie.ash, 0.34);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.75, shine: 0.4, pick: true });
    for (const l of lie.ash) { shop.veneer(ground, l, LEVEL.ash, ASH.cut, under(ASH.stain, GRAIN.light)); shop.edge(ground, l, LEVEL.ash + 0.008, 0.42, ASH.cut, under(ASH.stain, GRAIN.light)); }
    heap(shop, wood, lie.ash, LEVEL.ash, LEVEL.sea - 0.4, { colour: bed, bed: 0.62, proud: 0.12, seed: 7 });

    // ---- what is lit, and the light it throws on the ground
    const lamps: Pool[] = [], glow = (x: number, z: number, r: number, much = 1): void => { lamps.push({ x, z, r, colour: [2.4 * much, 1.15 * much, 0.25 * much] }); }, haunted = (x: number, z: number, r: number): void => { lamps.push({ x, z, r, colour: [1.5, 0.2, 1.1] }); };
    const lanterns = layout.obstacles.filter((o) => o.type === "cylinder" && Math.abs(o.radius - 0.6) < 0.01).map((o) => o.center);
    for (const { x, z } of lanterns) glow(x, z, 6.5);
    glow(TOWER[0] - 1.5, TOWER[1] - 5, 7, 0.8);
    glow(-30, 47.5, 7, 0.8);

    // ---- the graves: slabs let into the turf where the armies stand, headstones behind
    const graves: Array<[number, number, number]> = [];
    for (let r = 0; r < PLOT.rows; r++) for (let c = 0; c < PLOT.cols; c++) {
      const x = PLOT.x0 + 2.5 + c * 3, z = PLOT.z0 + 3 + r * 3.5, k = r * PLOT.cols + c;
      if (lie.path.read(x, z) > -1.4) continue;
      const lean = Math.atan2(height(x, z + 0.8) - height(x, z - 0.8), 1.6), roll = Math.atan2(height(x + 0.6, z) - height(x - 0.6, z), 1.2), m = at(x, height(x, z), z, (hash(k, 5) - 0.5) * 0.14, 1, 1, 1, -lean, roll);
      shop.put(wood, box(1.35, 0.3, 2.35), at(0, -0.24, 0).multiply(m), { tint: grave(k) });
      shop.put(wood, box(0.14, 0.02, 1.2), at(0, 0.055, -0.1).multiply(m), { tint: INK });
      shop.put(wood, box(0.74, 0.02, 0.14), at(0, 0.055, 0.22).multiply(m), { tint: INK });
      if (k % 5 === 2) haunted(x, z, 3.2);
      graves.push([x, z, 1.5]);
    }
    let n = 0;
    for (const [z, x0, x1] of [[32.8, 12.5, 28], [35.6, 13.5, 27]] as const) for (let x = x0; x <= x1; x += 2.35) {
      if (lie.shore.read(x, z) < 1 || lie.path.read(x, z) > -0.8 || layout.obstacles.some((o) => Math.hypot(o.center.x - x, o.center.z - z) < 1.3)) continue;
      headstone(shop, wood, at(x, height(x, z), z, FACE_ON + (hash(n, 9) - 0.5) * 0.3), 1.05 + 0.4 * hash(n, 8), 20 + n);
      if (n % 3 === 1) { haunted(x + 0.7, z - 0.7, 3.4); candles(shop, satin, ghost, x + 0.75, height(x + 0.75, z - 0.6), z - 0.6, 2, n); }
      graves.push([x, z, 1.4]);
      n++;
    }

    // ---- a thing on every collider
    const near = (x: number, z: number, [a, b]: readonly number[], d = 0.6) => Math.hypot(a - x, b - z) < d, rows: Array<Array<[number, number, number]>> = [], toward = (x: number, z: number) => Math.atan2(-x * 0.35, -44 - z);
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      if (Math.abs(z) > 60) return; // the far ridges stand off the set
      if (o.type === "box") {
        // the old wall, in lengths that have come down to different heights
        for (let j = 0; j < 4; j++) { const long = (o.halfZ * 2) / 4, w = z - o.halfZ + (j + 0.5) * long, m = at(x, foot(x, w, 2.4) - 0.1, w, 90 * DEG), tall = [1.7, 2.5, 1.7, 0.95][j], thick = o.halfX * 2 - 0.2; courses(shop, wood, m, long, tall, thick, 40 + j, undefined, grave); coping(shop, wood, m, long, tall, thick, 50 + j * 9, grave); }
        return;
      }
      const r = o.radius, y = foot(x, z, r * 0.8), side = Math.sign(x) || 1;
      // (the old map has small colliders inside great ones: what stands on the great one covers both)
      if (layout.obstacles.some((q) => q.type === "cylinder" && q.radius > r + 0.1 && Math.hypot(q.center.x - x, q.center.z - z) < q.radius)) return;
      if (lie.shore.read(x, z) < 0.2) { const u = side * (lip(z) + 0.75); if (Math.abs(x) + r > lip(z)) boardRock(shop, wood, u, foot(u, z, 0.5), z, 0.85, 0.9, bed(0), bed(3), k); return; }
      if (near(x, z, TOWER)) {
        const m = at(x, y - 0.2, z, Math.PI), top = roundTower(shop, wood, m, r - 0.1, 13.4, 60, { rock: grave, tint: PLUM, roof: 8 });
        for (const [a, v] of [[0, 9.6], [-1.1, 9.6], [1.1, 9.6], [-0.35, 5.4], [2.6, 9.6]]) archedLight(shop, wood, lit, at(0, 0, 0, a).multiply(m), 0, v, r - 0.12, 0.85, 1.9);
        bats(shop, wood, () => top - 3, [[x - 5.5, z - 1.5, 1.2, 2.6, 2.9], [x + 4, z - 3, 3.4, 2.2, 3.4], [x - 2.4, z + 2, 5.4, 1.9, 3.2]]);
      }
      else if (near(x, z, PILLAR)) brokenColumn(shop, wood, x, y, z, r, 8.4, 70);
      else if (Math.abs(r - 0.62) < 0.01) { const run = rows[rows.length - 1], last = run?.[run.length - 1], post: [number, number, number] = [x, foot(x, z), z]; if (last && Math.hypot(last[0] - x, last[2] - z) < 3) run.push(post); else rows.push([post]); }
      else if (Math.abs(r - 0.6) < 0.01) lanternPost(shop, wood, lit, at(x, y, z, FACE_ON + side * 0.3), 3.1);
      else if (Math.abs(r - 0.9) < 0.01) for (const [q, a, w] of [[0.62, 0.4, 0.52], [0.5, 2.7, 0.46], [0.56, 4.6, 0.38]]) { const px = x + Math.cos(a) * 0.52, pz = z + Math.sin(a) * 0.52; pumpkin(shop, satin, null, px, foot(px, pz, 0.3), pz, q, a, k * 7 + w * 100); }
      else if (r > 0.6 && r < 0.75) { pumpkin(shop, satin, lit, x, y, z, r + 0.16, toward(x, z), k); glow(x, z - 1.6, 4, 0.7); }
      else if (Math.abs(r - 1.5) < 0.01) tomb(shop, wood, at(x, y, z, 0.35), 2.7, 1.5, 80);
      else if (r > 1.2) {
        // giants on the field and in its corners, and here and there a rock of the same timber as the cliffs
        if (near(x, z, [28, 10]) || near(x, z, [-40, 30]) || near(x, z, [43, 34]) || near(x, z, [-35, -25]) || near(x, z, [45, -31]) || near(x, z, [-45, 5])) boardRock(shop, wood, x, y, z, r + 0.1, r * 1.15, bed(0), bed(3), k);
        else { pumpkin(shop, satin, lit, x, y, z, r + 0.08, toward(x, z), k); glow(x - Math.sin(-toward(x, z)) * r * 1.5, z - r * 1.7, r * 3.2, 0.9); }
      }
      else if (noise(x * 0.09, z * 0.09, 731) < 0.42) starTree(shop, wood, x, y, z, z < -24 ? 3.6 + hash(k, 3) : 4.8 + 2.2 * hash(k, 3), between(INK, PLUM, hash(k, 4)), k);
      else bareTree(shop, wood, x, y, z, z < -24 ? 4 + hash(k, 3) : 5.6 + 3 * hash(k, 3), 0.24 + 0.1 * hash(k, 5), between(INK, stain(0.32, 0.26, 0.36), hash(k, 4)), k);
    });
    for (const run of rows) railings(shop, wood, run);
    boardBridge(shop, wood, 0, BRIDGE.z, { half: BRIDGE.half, wide: BRIDGE.wide, deck: deckAt, foot: LEVEL.sea, clear: 2.5, board: stain(0.62, 0.5, 0.56), beam: stain(0.34, 0.26, 0.4), rail: 1, posts: 6, seed: 9, pick: true });

    // ---- the turf: thick boards with the Turned wood sets' own lawn on them, dark but where a lamp stands
    const lawn = shop.paint("lawn", rgb(0.27, 0.36, 0.34), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08, turf: 1 }), top: Geo = lie.turf.surface(0.3, hills);
    top.c = [];
    for (let q = 0; q < top.p.length; q += 3) { const t = Math.min(1, Math.max(0, top.p[q + 1] / 3.2)), c = pools(lamps, top.p[q], top.p[q + 2]); top.c.push((0.88 + 0.24 * t) * c[0], (0.9 + 0.2 * t) * c[1], (0.96 + 0.1 * t) * c[2], 1); }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.ash - 0.1, stain(0.46, 0.36, 0.5));
    const way: Geo = lie.path.surface(0, trod);
    way.c = [];
    for (let q = 0; q < way.p.length; q += 3) { const c = pools(lamps, way.p[q], way.p[q + 2]); way.c.push(1 + (c[0] - 1) * 0.6, 1 + (c[1] - 1) * 0.6, 1 + (c[2] - 1) * 0.6, 1); }
    shop.drape(ground, way, PATH.cut, under(PATH.stain, GRAIN.light));
    for (const l of paths) shop.put(wood, sawn(l, trod, LEVEL.ash - 0.1), undefined, { tint: bed(2) });

    // ---- fog in the chasm, and rolling out of it at either end over the sea
    const cotton = shop.paint("cotton", rgb(0.35, 0.32, 0.62), { rough: 1, texture: house.felt, tile: 2, glow: 0.2 }), heaps: Array<[number, number, number, number]> = [];
    cotton.floor.kind = GROUND.none;
    for (let k = 0; k < 150; k++) {
      const z = -58 + hash(k, 51) * 112, half = Math.min(17, lip(z)), r = 1.5 + 1.3 * hash(k, 54), x = (hash(k, 52) - 0.5) * 2 * Math.max(0.5, half - r * 0.75), out = Math.max(0, Math.abs(z + 1) - 42) / 14;
      if (hash(k, 55) < out) continue;
      heaps.push([x, LEVEL.sea + 0.3 + r * 0.3 + 0.6 * hash(k, 53) - 1.5 * out, z, r * (1 - 0.35 * out)]);
    }
    fog(shop, cotton, heaps, 5);

    // ---- the sea by night and what sails there, the table, dark hills under the moon behind
    seaAndTable(shop, house, wood, inland, LEVEL.sea, {
      sky: [[0.4, 0.36, 0.66], [0.28, 0.27, 0.57], [0.19, 0.2, 0.47], [0.13, 0.14, 0.37], [0.08, 0.1, 0.28]], cloud: [0.42, 0.42, 0.68], clouds: 5, stars: 110, moon: { at: 0.63, up: 27, r: 6 },
      hills: [{ up: 6.4, rough: 9, colour: [0.26, 0.25, 0.5], steep: true }, { up: 5, rough: 5.5, colour: [0.2, 0.18, 0.4] }, { up: 2.4, rough: 5.4, colour: [0.14, 0.12, 0.28], trees: "firs", leaf: [0.09, 0.08, 0.2] }],
      sea: [{ up: 2.2, colour: [0.3, 0.38, 0.64] }, { up: 0.6, colour: [0.2, 0.28, 0.54] }, { up: -1.1, colour: [0.13, 0.18, 0.42] }],
    }, NIGHT);
    seaRose(shop, 84, 24, 8, LEVEL.sea);
    for (const [x, z, long, way] of [[-84, 34, 9, 0.5], [72, -56, 8, 2.7]] as const) ship(shop, wood, satin, x, LEVEL.sea - 0.2, z, long, way, stain(0.55, 0.5, 0.66));

    // ---- and on round the shore, where no one walks
    crookedHouse(shop, wood, lit, at(-30, foot(-30, 52, 3), 52, FACE_ON - 0.25), 90);
    bareTree(shop, wood, 31, foot(31, 56, 1), 56, 13, 0.75, between(INK, PLUM, 0.5), 95);
    bats(shop, wood, (x, z) => foot(x, z), [[-18, 47, 9, 2.4, 3], [-37, 45, 12, 2, 3.5], [20, 50, 10, 2.3, 2.8], [41, 50, 13, 2.6, 3.4]].filter(([x, z]) => lie.shore.read(x, z) > 0.5) as Array<[number, number, number, number, number]>);
    const kept: Array<[number, number, number]> = [[-30, 52, 6.5], [31, 56, 4], [-30, 46, 3], [33, 33.5, 5], ...graves];
    for (let j = -20; j <= 20; j++) for (let i = -21; i <= 21; i++) {
      const s = 7000 + j * 50 + i, x = i * 4.1 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.1 + (hash(s, 2) - 0.5) * 2.6;
      // (off the field and clear of what is built, the path and every board's edge)
      if (Math.hypot(x / 55, z / 43) < 1 || noise(x * 0.075, z * 0.075, 739) < 0.36 || lie.shore.read(x, z) < 1.6 || Math.abs(lie.mead.read(x, z)) < 0.9 || lie.path.read(x, z) > -1.4 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      const y = foot(x, z, 0.4), small = z < -30 ? 0.62 : 1, a = hash(s, 41);
      if (noise(x * 0.09, z * 0.09, 731) < 0.5) starTree(shop, wood, x, y, z, (4.6 + a * 2.6) * small, between(INK, PLUM, hash(s, 43)), s);
      else if (a > 0.86) pumpkin(shop, satin, null, x, y, z, 0.8 + a * 0.4, a * 6, s);
      else bareTree(shop, wood, x, y, z, (5.4 + a * 3) * small, 0.26, between(INK, stain(0.32, 0.26, 0.36), hash(s, 43)), s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/spooky_1";
