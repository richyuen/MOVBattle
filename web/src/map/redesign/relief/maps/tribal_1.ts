// Tribal 1 as the campaign's map would have it, in autumn: a hollow of dry grass ringed by birches in amber, rust and gold, with a ledge of grey rock along its
// back and its front and cliffs behind. In its middle the tribe has laid a dancing floor with the sun on it; a trail runs from there to their fire and their
// canoes on the right, and to three idols under the left cliffs. On the flat of rock at the back they have painted the hunt.
// Layout (kept): the colliders come from map/tabs/tribal_1.ts, the same list the Turned wood set dresses (wood/maps/tribal_1.ts): the ledge stands on its ridges'
// (2.8 m), the cliffs on its cliffs' (2.6 m). Only the ground's height is this look's own (relief/land/tribal_1.ts).
import type { MapDesign } from "../../kit";
import type { Obstacle } from "../../../obstacles";
import { floorBeingLaid } from "../../../../render/floor";
import { DEG, WORKSHOP_DAY, at, cap, hash, housePaints, rgb, room, type Geo, type Pt, type RoomLook } from "../../wood/set";
import { by, standing } from "../joinery";
import { Lay, ease, melt, noise } from "../lay";
import { CAMP, FLOOR, GRID, ISLAND, LEVEL, LINES, bearing, land, oval } from "../land/tribal_1";
import { BURNT, boardRock, firTree, sawnBoard, stoneRing } from "../scenery";
import { GRAIN, SPAN, circle, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { BONE, CLAY, EARTH, HIDE, OCHRE, TEAL, bedded, birch, campFire, canoe, dreamHoop, drum, hideRack, huntPicture, idol, jar, tent, torch, totem, watcher } from "../tribes";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** The lamp of a late October afternoon, low over one's left shoulder: long shades across the grass, and the painted rock in the light */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.87, 0.66), lampPower: 1.38, fill: rgb(0.86, 0.94, 1.12), fillPower: 0.66, sun: { up: 33, turn: 168 }, flowers: 0.3 };
const SAND = { stain: stain(0.92, 0.79, 0.53), cut: cut(-0.35, 1.15, [0, 0], 70) }, BARE = { stain: stain(0.85, 0.66, 0.42), cut: cut(0.25, 1.2, [0, 0], 80) };

const AMBER = stain(0.96, 0.68, 0.16), GOLD = stain(0.98, 0.82, 0.34), RUST = stain(0.86, 0.45, 0.17), COPPER = stain(0.74, 0.36, 0.17), OLIVE = stain(0.7, 0.7, 0.3), PINE = stain(0.2, 0.44, 0.31), PINE_PALE = stain(0.32, 0.54, 0.35);
const ROCK = { dark: stain(0.5, 0.49, 0.54), pale: stain(0.76, 0.74, 0.75) }, PLASTER = stain(0.9, 0.85, 0.76);
/** Where crowns begin over ground men walk on, m: over their heads, so that no one is lost in the wood (relief/maps/tribal_hills.ts) */
const CROWN = 2.05;
/** How high the beds of the ledge lie, and those of the cliffs, m */
const LEDGE = [0.6, 1.2, 1.8, 2.4, 3.05, 3.65], CLIFF = [1.3, 2.1, 3, 3.75, 4.7, 5.5, 6.4, 7.2, 8.2, 9, 9.9, 10.8, 11.7, 12.5];
/** The flat of rock with the picture on it: its middle, half its width, its foot and its head, m */
const FLAT = { z: 42.5, half: 8.4, foot: 1.6, head: 10.4 };
/** Where the old map's cliffs stand, by their bearing from the middle: from, to, and how high each run rises at its least and its most. The last is on the near side, and low */
const RUNS: Array<[number, number, number, number]> = [[53, 127, 6.5, 12], [139, 193, 4.4, 10], [-77, -24, 2.3, 3.7]];

/** What the leaves are doing in this corner of the wood: whole stands turn together */
const leaf = (x: number, z: number, seed: number) => {
  const a = noise(x * 0.07 + 5, z * 0.07, 1298) + (hash(seed, 47) - 0.5) * 0.34, c = hash(seed, 48);
  return a < 0.36 ? between(GOLD, OLIVE, c * 0.8) : a < 0.56 ? between(AMBER, GOLD, c) : a < 0.72 ? between(AMBER, RUST, c) : between(RUST, COPPER, c);
};

/** The floor the tribe dances on: boards let into the turf, a sun on them and a ring of teeth about it */
function dancingFloor(shop: ReliefShop, wood: ReturnType<ReliefShop["stained"]>, y: number): void {
  const wedge = (a: number, half: number, foot: number, tip: number): Pt[] => [[Math.cos(a - half) * foot, Math.sin(a - half) * foot], [Math.cos(a + half) * foot, Math.sin(a + half) * foot], [Math.cos(a) * tip, Math.sin(a) * tip]];
  const lay = (outline: Pt[], up: number, tint = CLAY): void => sawnBoard(shop, wood, outline, y + up, 0.12, tint, 0.06);
  lay(circle(FLOOR - 0.45, 80), 0.05, stain(0.93, 0.79, 0.54));
  for (let k = 0; k < 30; k++) lay(wedge((k / 30) * Math.PI * 2, 0.088, 7.75, 6.55), 0.08, stain(0.72, 0.43, 0.25));
  for (let k = 0; k < 16; k++) lay(wedge((k / 16) * Math.PI * 2, 0.15, 2.55, k % 2 ? 4.3 : 5.7), 0.08, k % 2 ? stain(0.93, 0.66, 0.3) : stain(0.84, 0.5, 0.27));
  lay(circle(2.15, 40), 0.08, stain(0.93, 0.66, 0.3));
  lay(circle(1.25, 28), 0.11, stain(0.84, 0.5, 0.27));
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "t1rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and carved things show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), fire = shop.paint("fire", rgb(1, 0.8, 0.5), { rough: 0.5, glow: 0.75 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the sand, and the bare earth let into the turf: veneers under one printed sheet
    const hills = (x: number, z: number) => lie.hills.read(x, z), bed = (x: number, z: number) => hills(x, z) - LEVEL.earth, shore = lie.shore.over(0), trodden = lie.earth.over(0);
    const sheet = new Sheet(scene, "t1rel_landSheet", SPAN.land, 2048), print = landGrain();
    sheet.grain([...shore, ...trodden.map((l) => l.slice().reverse())], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(trodden, print, BARE.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.burn(shore, 0.32);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    levelBoards(shop, ground, wood, shore, LEVEL.sand, LEVEL.sea - 0.4, SAND);
    shop.drape(ground, lie.earth.surface(0, bed), BARE.cut, under(BARE.stain, GRAIN.light));
    for (const l of trodden) shop.put(wood, sawn(l, bed, LEVEL.sand - 0.1), undefined, { tint: between(BURNT, BARE.stain, 0.4) });
    dancingFloor(shop, wood, -LEVEL.earth);

    // ---- the turf: a thick board with the Turned wood sets' own lawn on it, gone to straw, and rusty with leaves under the trees
    const lawn = shop.paint("lawn", rgb(0.94, 0.79, 0.38), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08, turf: 1 }), top: Geo = lie.turf.surface(0.3, hills);
    top.c = [];
    for (let q = 1; q < top.p.length; q += 3) {
      const x = top.p[q - 1], z = top.p[q + 1], t = Math.min(1, Math.max(0, top.p[q] / 3)), fallen = ease((17 - oval(x, z)) / 12) * ease((noise(x * 0.11, z * 0.11, 1299) - 0.3) / 0.34), green = ease((noise(x * 0.05, z * 0.05, 1271) - 0.42) / 0.3) * (1 - fallen), danced = Math.max(0, 1 - Math.abs(Math.hypot(x, z) - 10.6) / 3.4) * (0.5 + noise(x * 0.5, z * 0.5, 1234));
      top.c.push((0.86 + 0.26 * t) * (1 - 0.15 * green + 0.17 * fallen + 0.16 * danced), (0.91 + 0.16 * t) * (1 - 0.13 * fallen + 0.03 * danced), (1 - 0.1 * t) * (1 - 0.32 * fallen + 0.1 * danced), 1);
    }
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.sand - 0.1);

    // ---- the sea, the table, and hills in the same autumn behind
    seaAndTable(shop, house, wood, (x, z) => lie.shore.read(x, z), LEVEL.sea, {
      sky: [[1, 0.9, 0.7], [0.95, 0.93, 0.82], [0.76, 0.88, 0.89], [0.57, 0.78, 0.87], [0.43, 0.67, 0.82]], cloud: [1, 0.98, 0.93], clouds: 7,
      hills: [{ up: 7, rough: 7, colour: [0.6, 0.72, 0.8], steep: true }, { up: 5, rough: 5, colour: [0.72, 0.68, 0.62] }, { up: 3.6, rough: 5, colour: [0.82, 0.6, 0.36] }, { up: 2.2, rough: 6, colour: [0.86, 0.72, 0.38], trees: true }],
      sea: [{ up: 2.4, colour: [0.52, 0.79, 0.82] }, { up: 0.7, colour: [0.3, 0.65, 0.74] }, { up: -1.1, colour: [0.17, 0.49, 0.63] }],
    });
    seaRose(shop, -84, 8, 7.5, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[86, -8, 0.2, 8.5, 2.4, stain(0.99, 0.93, 0.8)], [-34, -76, 0.4, 8.5, 0.6, stain(0.96, 0.76, 0.42)]]);

    // ---- rock: the ledge along the back and the front of the field, and the cliffs behind, sawn in level beds round the old map's own
    const field = layout.obstacles.flatMap((o) => (o.type === "cylinder" && Math.abs(o.center.x) < 58 && Math.abs(o.center.z) < 52 ? [{ x: o.center.x, z: o.center.z, r: o.radius }] : []));
    const ridge = field.filter((o) => o.r > 2.7), crags = field.filter((o) => o.r > 2.5 && o.r < 2.7);
    /** How far inside the rocks of a list a place lies, m, those that touch run together */
    const inside = (list: typeof field, x: number, z: number): number => { let d = 9; for (const o of list) { const e = Math.hypot(o.x - x, o.z - z) - o.r; if (e < 6) d = melt(d, e, 1.1); } return -d; };
    const wander = (x: number, z: number, k: number, far: number) => (noise(x * 0.4 + 9.7 * k, z * 0.4 - 4.3 * k, 1211) - 0.5) * far, before = (x: number) => ease((FLAT.half + 3.5 - Math.abs(x)) / 3);
    const ledge = new Lay(58, 48, 1, (x, z) => inside(ridge, x, z)), high = new Lay(58, 48, 1, (x, z) => (z < 0 ? 1.95 + 1.5 * ease((noise(x * 0.13, z * 0.13, 1212) - 0.45) / 0.4) : 2.5 + (1.6 - 1.5 * before(x)) * ease((noise(x * 0.13, z * 0.13, 1212) - 0.35) / 0.4)));
    const ledges = LEDGE.map((up, k) => new Lay(58, 48, 1, (x, z, o) => (ledge.at[o] < -1 ? -1 : Math.min(ledge.at[o] - 0.12 - 0.17 * k + wander(x, z, k, 0.5), (high.at[o] - up) * 1.7))));
    bedded(shop, wood, LEDGE, ledges, -0.7, { ...ROCK, seed: 21 });
    // (the cliffs' own mass lies along the old island's edge, outside it, where no one is ever set down, and the old rocks are its buttresses)
    const mass = new Lay(64, 62, 1, (x, z) => {
      const deg = bearing(x, z), r = Math.hypot(x, z), rim = r + oval(x, z), run = RUNS.find(([a, b]) => deg > a - 6 && deg < b + 6);
      if (!run || r < 34) return -3;
      // (on the near side the old rocks stand by themselves)
      const half = run[0] === 53 ? 2.2 + 2.4 * ease((26 - Math.abs(x)) / 14) : 2.1, belt = z < 0 ? -9 : half - Math.abs(r - rim - half - 0.4), ends = Math.min(deg - run[0], run[1] - deg) * 0.8;
      return -melt(-inside(crags, x, z), -Math.min(belt, ends + 1.5), 1.2);
    });
    const peaks = new Lay(64, 62, 1, (x, z) => {
      const deg = bearing(x, z), run = RUNS.find(([a, b]) => deg > a - 6 && deg < b + 6);
      if (!run) return 0;
      const n = noise(x * 0.12 + 3, z * 0.12, 1213), end = ease((Math.min(deg - run[0], run[1] - deg) + 5) / 12), up = (run[2] + (run[3] - run[2]) * ease((n - 0.25) / 0.5)) * (0.45 + 0.55 * end);
      return run[0] === 53 ? Math.max(up, 11.4 * before(x)) : up;
    });
    const cliffs = CLIFF.map((up, k) => new Lay(64, 62, 1, (x, z, o) => {
      // (behind the picture the rock is sawn flat; its head leans out over it)
      if (z > 34 && z < 47 && Math.abs(x) < FLAT.half + 1.6) return Math.min(z - FLAT.z - (up > FLAT.head ? -0.9 : 0.5), FLAT.half + (up > FLAT.head ? 0.9 : 0.3) - Math.abs(x) + (z > 44 ? 9 : 0), (peaks.at[o] - up) * 1.4);
      return mass.at[o] < -1 ? -1 : Math.min(mass.at[o] - 0.1 - 0.1 * k - 0.32 * Math.floor(k / 3) + wander(x, z, k + 20, 0.9), (peaks.at[o] - up) * 1.4);
    }));
    bedded(shop, wood, CLIFF, cliffs, -1.8, { ...ROCK, seed: 57 });
    const edge = (y: number, s: number): Pt[] => Array.from({ length: 9 }, (_, k): Pt => [s * (FLAT.half - 0.35 * hash(k + s * 7, 91)), y + ((FLAT.head - FLAT.foot) * k) / 8]);
    const slab: Pt[] = [...edge(0, 1), ...edge(0, -1).reverse()], picture = at(0, FLAT.foot, FLAT.z, Math.PI);
    standing(shop, wood, slab, 0.6, PLASTER, picture, { side: between(BURNT, PLASTER, 0.6) });
    huntPicture(shop, wood, by(picture, 0, 0.75, 0));
    /** How high the rock stands at a place, and how far in from its edge that is; nothing where there is none */
    const onRock = (tops: number[], lays: Lay[], x: number, z: number, least: number): number | null => { for (let k = tops.length - 1; k >= 0; k--) if (lays[k].read(x, z) > least) return tops[k]; return null; };

    // ---- a thing on every collider that is not the rock's
    const { low: foot, floor } = footing(shop, wood, height), facingField = (x: number, z: number, r = 0.4) => at(x, foot(x, z, r), z, Math.atan2(-x, -z)), toward = (x: number, z: number, a: number, b: number) => at(x, foot(x, z, 0.4), z, Math.atan2(a - x, b - z));
    const [cx, cz] = CAMP;
    field.forEach((o, k) => {
      const { x, z, r } = o, near = (a: number, b: number) => Math.hypot(a - x, b - z) < 0.3, y = height(x, z), a = hash(k, 41), small = z < -16;
      if (r > 2.5) return;
      if (near(38, 12)) campFire(shop, wood, fire, at(x, foot(x, z, 2), z, Math.PI), r, k);
      else if (near(36.5, 8.5)) watcher(shop, wood, toward(x, z, 38, 12), 1.15, stain(0.66, 0.5, 0.36));
      else if (near(40.4, 15.2)) dreamHoop(shop, wood, facingField(x, z), 5.4);
      else if (near(42.15, 0.21)) totem(shop, wood, x, foot(x, z, 0.5), z, 0.52, [CLAY, BONE, TEAL, OCHRE]);
      else if (near(42.9, 8.35)) drum(shop, wood, at(x, foot(x, z, 0.4), z), 0.5, 1.1, CLAY);
      else if (near(41.3, 12.62)) drum(shop, wood, at(x, foot(x, z, 0.4), z), 0.46, 0.8, TEAL);
      else if (near(40.64, 11.37)) jar(shop, wood, at(x, foot(x, z, 0.4), z), 0.42, 0.95, stain(0.8, 0.48, 0.3), BONE);
      else if (near(39.11, 18.99)) jar(shop, wood, at(x, foot(x, z, 0.4), z), 0.44, 1.15, OCHRE, EARTH);
      else if (near(42.26, 16.77)) hideRack(shop, wood, at(42.1, foot(42.1, 17.1, 0.6), 17.1, Math.PI + 1.05), 1.5, 2.1, k);
      else if (near(41.94, 17.42)) return; // (the other post of that frame)
      else if (near(38.08, 19.93)) hideRack(shop, wood, facingField(x, z), 1.15, 1.9, k);
      else if (near(46.09, 11.46)) idol(shop, wood, toward(x, z, cx, cz), 0.44, 2.7, stain(0.62, 0.42, 0.27), TEAL, k);
      else if (near(-43.39, 0.65) || near(-43.88, -0.46) || near(-44.34, -1.27)) idol(shop, wood, at(x, foot(x, z, 0.4), z, Math.PI / 2 + (z > 0 ? 0.25 : z < -1 ? -0.2 : 0)), 0.45, z > 0 ? 2.5 : z < -1 ? 2.8 : 3.5, z > 0 ? stain(0.7, 0.5, 0.32) : z < -1 ? stain(0.6, 0.4, 0.27) : stain(0.78, 0.58, 0.38), z > 0 ? TEAL : z < -1 ? OCHRE : CLAY, k);
      else {
        const rock = onRock(LEDGE, ledges, x, z, 0.25) ?? onRock(CLIFF, cliffs, x, z, 0.25);
        if (rock !== null) {
          // (what the rock has taken in grows on top of it, here and there)
          if (rock < 9 && a < 0.42 && !(z > 30 && Math.abs(x) < FLAT.half + 3)) birch(shop, satin, x, rock, z, small ? 0.95 : 1.2 + 0.3 * a, 1.1 + a, leaf(x, z, k), k, 1.15);
          return;
        }
        if (z > 36 && Math.abs(x) < FLAT.half + 2) torch(shop, wood, fire, at(x, foot(x, z, 0.4), z, Math.PI), 2.5, k);
        else if (r > 0.8) boardRock(shop, wood, x, foot(x, z, 0.6), z, r + 0.1, 1.2, ROCK.dark, ROCK.pale, k);
        else if (r > 0.53) birch(shop, satin, x, y, z, x < 0 ? 2.1 : 1.7, CROWN + 0.2, x < 0 ? AMBER : GOLD, k, 1.05);
        else if (noise(x * 0.1, z * 0.1, 1214) < 0.33) { const h = small ? 3.6 + a : 5 + 2.2 * a; firTree(shop, satin, x, y, z, h, between(PINE, PINE_PALE, hash(k, 43)), k, CROWN - h * 0.13); }
        else birch(shop, satin, x, y, z, (small ? 0.95 : 1.25) + 0.5 * a, CROWN + 0.5 * hash(k, 42), leaf(x, z, k), k, hash(k, 44) > 0.7 ? 1.4 : 1.02);
      }
    });

    // ---- the tents behind the camp, the great drum, the canoes; and the wood on round the shore, where no one walks
    for (const [x, z, r, bands] of [[59.6, 11.4, 3.2, [CLAY, TEAL, OCHRE]], [66.8, 9.2, 2.7, [TEAL, OCHRE, CLAY]], [62.4, 3.4, 2.5, [OCHRE, CLAY, TEAL]]] as const) tent(shop, wood, x, floor(x, z, r, 80 + x), z, r, r * 2.75, bands);
    drum(shop, wood, at(57.4, foot(57.4, 5.6, 1.4), 5.6), 1.55, 1.5, EARTH);
    for (const [x, z, way, long, tint] of [[57.6, 27.8, 0.5, 6.4, stain(0.72, 0.5, 0.32)], [60.6, 25.2, 0.8, 5.8, stain(0.84, 0.64, 0.4)]] as const) canoe(shop, wood, at(x, foot(x, z, 1) + 0.02, z, way, 1, 1, 1, 0, 0.1), long, tint, CLAY);
    const kept: Array<[number, number, number]> = [[62, 8, 9], [59, 26.5, 5]];
    for (let j = -20; j <= 20; j++) for (let i = -21; i <= 21; i++) {
      const s = 5000 + j * 50 + i, x = i * 4.1 + (hash(s, 1) - 0.5) * 2.6, z = j * 4.1 + (hash(s, 2) - 0.5) * 2.6, mead = lie.mead.read(x, z);
      if (oval(x, z) > -1.2 || lie.shore.read(x, z) < 1.8 || Math.abs(mead) < 0.8 || lie.earth.read(x, z) > -1.2 || kept.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || onRock(CLIFF, cliffs, x, z, -1.1) !== null) continue;
      const y = height(x, z), small = z < -34 ? 0.62 : 1, a = hash(s, 41), c = hash(s, 43);
      if (mead < 0) { if (a < 0.4) boardRock(shop, wood, x, y, z, 0.7 + c, 0.5 + 0.9 * c, ROCK.dark, ROCK.pale, s); continue; } // (no tree on the beaches: a boulder here and there)
      if (noise(x * 0.1, z * 0.1, 1214) < 0.36) firTree(shop, satin, x, y, z, (4.8 + a * 2.8) * small, between(PINE, PINE_PALE, c), s);
      else birch(shop, satin, x, y, z, (1.4 + a * 0.8) * small, 0.9 + 0.7 * c, leaf(x, z, s), s, hash(s, 44) > 0.7 ? 1.4 : 1.02);
    }
    // a few trees on the cliffs' steps, wherever one is broad enough
    for (let k = 0, n = 0; k < 320 && n < 26; k++) {
      const [a, b] = RUNS[k % 3], deg = (a + (b - a) * hash(k, 51)) * DEG, r = 1 / Math.hypot(Math.cos(deg) / ISLAND.a, Math.sin(deg) / ISLAND.b) - 3 + 7 * hash(k, 52), x = Math.cos(deg) * r, z = Math.sin(deg) * r, y = onRock(CLIFF, cliffs, x, z, 0.8);
      if (y === null || y < 2 || (Math.abs(x) < FLAT.half + 1 && z < 45)) continue;
      n++;
      if (hash(k, 53) < 0.5) firTree(shop, satin, x, y, z, (3 + 1.4 * hash(k, 54)) * (z < 0 ? 0.75 : 1), between(PINE, PINE_PALE, hash(k, 55)), k);
      else birch(shop, satin, x, y, z, (1 + 0.4 * hash(k, 54)) * (z < 0 ? 0.8 : 1), 0.9, leaf(x, z, k), k, 1.2);
    }
    // the islands: an old ring of stones on one, trees on the rest
    stoneRing(shop, wood, -74, foot(-74, 52, 3.4), 52, 2.7, 2.2, 0.6, 73);
    for (const [k, [x, z, h]] of ([[71, 54.6, 5.2], [73.6, 52.6, 4], [72.8, 56.4, 3.4]] as const).entries()) firTree(shop, satin, x, foot(x, z, 0.5), z, h, between(PINE, PINE_PALE, k / 3), 7 + k);
    boardRock(shop, wood, 69.6, foot(69.6, 52, 1), 52, 1.5, 1.6, ROCK.dark, ROCK.pale, 74);

    // ---- leaves on the rock, the bare earth and the floor, where they show
    const rocks = [...ridge, ...crags.filter((o) => o.z < -15)];
    for (let k = 0; k < 520; k++) {
      const o = rocks[Math.floor(hash(k, 66) * rocks.length)], x = o.x + (hash(k, 67) - 0.5) * 6, z = o.z + (hash(k, 68) - 0.5) * 6, y = onRock(LEDGE, ledges, x, z, 0.35) ?? onRock(CLIFF, cliffs, x, z, 0.35), w = 0.2 + 0.14 * hash(k, 69), a = hash(k, 70) * 6;
      if (y !== null) shop.put(wood, cap([[w, 0], [w * 0.3, w * 0.5], [-w * 0.8, w * 0.15], [-w * 0.8, -w * 0.15], [w * 0.3, -w * 0.5]], 0), at(x, y + 0.03, z, a), { tint: leaf(x, z, k) });
    }
    for (let k = 0; k < 260; k++) {
      const run = LINES[k % 2], [px, pz] = k % 3 ? run[Math.floor(hash(k, 61) * run.length)] : [CAMP[0], CAMP[1]], x = px + (hash(k, 62) - 0.5) * (k % 3 ? 2.4 : 11), z = pz + (hash(k, 63) - 0.5) * (k % 3 ? 2.4 : 11), w = 0.2 + 0.12 * hash(k, 64), a = hash(k, 65) * 6;
      if (lie.earth.read(x, z) < 0.5 || field.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.1)) continue;
      shop.put(wood, cap([[w, 0], [w * 0.3, w * 0.5], [-w * 0.8, w * 0.15], [-w * 0.8, -w * 0.15], [w * 0.3, -w * 0.5]], 0), at(x, bed(x, z) + 0.03 + (Math.hypot(x, z) < FLOOR ? 0.1 : 0), z, a), { tint: leaf(x, z, k) });
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/tribal_1";
