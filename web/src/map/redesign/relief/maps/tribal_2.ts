// Tribal 2 as the campaign's map would have it: a high valley in October, its larches gone to gold among the dark firs. A mountain closes it on the right, sawn in
// level beds of every shade its rock has, turf on its lower steps and snow on its upper, and the tribe lives in it: a mammoth's skull hangs over the mouth of
// their cave, so that one goes in between its tusks, and their fire burns inside. The ridge of the same rock runs on round the valley's back and left, green on
// top. A trail leads over the meadow to their altar; at the mountain's near end sits the stone dog that watches the valley.
// Layout (kept): the colliders come from map/tabs/tribal_2.ts, the same list the Turned wood set dresses (wood/maps/tribal_2.ts): the mountain's foot follows its
// boxes, the ridge its cliffs (3.2 m). Only the ground's height is this look's own (relief/land/tribal_2.ts).
import type { MapDesign } from "../../kit";
import { floorBeingLaid } from "../../../../render/floor";
import { WORKSHOP_DAY, at, hash, housePaints, rgb, room, type Geo, type Pt, type RoomLook } from "../../wood/set";
import { by } from "../joinery";
import { Lay, ease, melt, noise, outside } from "../lay";
import { CAVE, FOOT, GRID, LEVEL, MOUNT, bearing, land, mount, oval, rimAt } from "../land/tribal_2";
import { BURNT, ballTree, boardRock, firTree, sawnBoard, sawnRound } from "../scenery";
import { GRAIN, SPAN, cut, finishSet, fleet, footing, landGrain, levelBoards, rolledEdge, seaAndTable, seaRose } from "../table";
import { BONE, CLAY, OCHRE, SHALES, TEAL, bedded, bone, boulder, campFire, canoe, carcass, dolmen, hideRack, jar, ladder, logPile, mammothGate, skull, stump, tent, torch, totem, watcher } from "../tribes";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** The lamp of a clear autumn morning, from the left, where the valley opens: it lies on the mountain's face, and the larches' shades lie long over the meadow */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.89, 0.7), lampPower: 1.42, fill: rgb(0.82, 0.92, 1.14), fillPower: 0.68, sun: { up: 34, turn: 136 }, flowers: 0.6 };
const SAND = { stain: stain(0.89, 0.8, 0.6), cut: cut(-0.35, 1.15, [0, 0], 70) }, BARE = { stain: stain(0.78, 0.61, 0.42), cut: cut(0.25, 1.2, [0, 0], 80) };

const LARCH = stain(0.96, 0.69, 0.2), LARCH_PALE = stain(0.98, 0.83, 0.36), COPPER = stain(0.78, 0.4, 0.19), PINE = stain(0.17, 0.41, 0.32), PINE_PALE = stain(0.3, 0.53, 0.38);
const ROCK = { dark: stain(0.5, 0.49, 0.55), pale: stain(0.78, 0.73, 0.69), beds: SHALES }, SNOW = stain(0.97, 0.98, 1);
/** Where crowns begin over ground men walk on, m: over their heads, so that no one is lost in the wood (relief/maps/tribal_hills.ts) */
const CROWN = 2.05;

/** The ground the mountain takes up on the field, from x to x and from z to z: the old map's thirteen boxes as so few blocks, and on past them where no one stands */
const BLOCKS = [[31.7, 95, -20.6, 34.6], [34.2, 95, 18, 58], [32.9, 37.1, -25.6, -12], [35.3, 37.1, -30.6, -20]];
/**
 * How high the mountain's beds lie, m; how far in from its foot on the field each begins; and how high its slope must stand elsewhere for each to be there. They
 * go by threes, and by twos toward the top: a cliff of a few boards, and over every cliff a broad step.
 */
const TOPS = [1.45, 2.9, 4.3, 5.7, 7.1, 8.5, 10, 11.4, 12.9, 14.4, 15.9, 17.4, 19, 20.6, 22.2, 23.8, 25.4, 27];
const IN = [0, 0.2, 0.42, 2, 2.2, 2.4, 3.8, 4, 4.2, 5.2, 5.4, 5.6, 6.6, 6.9, 7.8, 8.1, 9, 9.3], UP = [0.2, 0.6, 1, 4.4, 4.8, 5.2, 8.6, 9, 9.4, 13, 13.4, 13.8, 17.4, 18.2, 20.8, 21.8, 24.4, 26.6];
/** Its heads: x, z, how high and how fast it falls away from there, m to the metre (but for the peak, toward the field it stands in cliffs instead) */
const HEADS: Array<[number, number, number, number]> = [[45, 21.5, 30, 1.55], [42, 8, 17, 1.1], [41.5, -5, 13.6, 1], [43, -15, 9.6, 0.9], [35, -22.5, 6, 0.9], [36.2, -28, 3.5, 0.7], [60, 27, 19, 1], [63, 4, 10.5, 0.7], [56, 42, 13, 0.9], [39, 40, 13, 1.1], [71, 14, 8, 0.6], [56, -13, 7, 0.6]];
/** The ridge's beds, by threes as well, and how high its brink must stand for each */
const RIDGE = [0.9, 1.8, 2.7, 3.6, 4.5, 5.4, 6.4, 7.4], RIDGE_UP = [0.2, 0.55, 0.9, 3, 3.35, 3.7, 5.7, 6.1];

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "t2rel"), house = housePaints(shop), undo = room(shop, LOOK), lie = land();
    /** boards and carved things show their grain; what is turned is rubbed smooth */
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.55, 0.4), fire = shop.paint("fire", rgb(1, 0.8, 0.5), { rough: 0.5, glow: 0.75 });
    const plan = floorBeingLaid();
    if (plan) { plan.grid = GRID.step; plan.shade = 1.8; }

    // ---- the sand, and the bare earth let into the turf: veneers under one printed sheet
    const hills = (x: number, z: number) => lie.hills.read(x, z), bed = (x: number, z: number) => hills(x, z) - LEVEL.earth, shore = lie.shore.over(0), trodden = lie.earth.over(0);
    const sheet = new Sheet(scene, "t2rel_landSheet", SPAN.land, 2048), print = landGrain();
    sheet.grain([...shore, ...trodden.map((l) => l.slice().reverse())], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much);
    sheet.grain(trodden, print, BARE.cut.run, GRAIN.long, GRAIN.across, GRAIN.much, [31, 17]);
    sheet.burn(shore, 0.32);
    const ground = shop.sheeted("ground", sheet.done(), SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true });
    levelBoards(shop, ground, wood, shore, LEVEL.sand, LEVEL.sea - 0.4, SAND);
    /** How much of the light of the cave's fire falls on a place before it */
    const warm = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x - FOOT + 1, (z - CAVE.z) * 0.9) / 9) ** 1.5, bare: Geo = lie.earth.surface(0, bed), shone = (w: number): [number, number, number] => [1 + 0.4 * w, 1 + 0.12 * w, 1 - 0.16 * w];
    bare.c = [];
    for (let q = 0; q < bare.p.length; q += 3) bare.c.push(...shone(warm(bare.p[q], bare.p[q + 2])), 1);
    shop.drape(ground, bare, BARE.cut, under(BARE.stain, GRAIN.light));
    for (const l of trodden) shop.put(wood, sawn(l, bed, LEVEL.sand - 0.1), undefined, { tint: between(BURNT, BARE.stain, 0.4) });

    // ---- the turf: a thick board with the Turned wood sets' own lawn on it, paler on its crests, gold where needles have fallen, warm in the light of the cave
    const lawn = shop.paint("lawn", rgb(0.6, 0.7, 0.33), { rough: 1, texture: house.felt, tile: 3.5, glow: 0.08, turf: 1 }), top: Geo = lie.turf.surface(0.3, hills);
    const dyed = (x: number, y: number, z: number): [number, number, number, number] => {
      const t = Math.min(1, Math.max(0, y / 3)), fallen = 0.8 * ease((15 - oval(x, z)) / 11) * ease((noise(x * 0.11, z * 0.11, 1246) - 0.34) / 0.34), glow = 0.55 * warm(x, z);
      return [(0.86 + 0.24 * t) * (1 + 0.36 * fallen + glow), (0.92 + 0.12 * t) * (1 - 0.02 * fallen + glow * 0.2), (1 - 0.14 * t) * (1 - 0.3 * fallen - glow * 0.4), 1];
    };
    top.c = [];
    for (let q = 0; q < top.p.length; q += 3) top.c.push(...dyed(top.p[q], top.p[q + 1], top.p[q + 2]));
    shop.put(lawn, top, undefined, { pick: true });
    rolledEdge(shop, wood, lie.turf.over(0), hills, LEVEL.sand - 0.1);

    // ---- the lake, the table, and the snows behind
    seaAndTable(shop, house, wood, (x, z) => lie.shore.read(x, z), LEVEL.sea, {
      sky: [[0.98, 0.93, 0.8], [0.87, 0.93, 0.92], [0.7, 0.86, 0.93], [0.5, 0.75, 0.9], [0.36, 0.62, 0.84]], cloud: [1, 0.99, 0.96], clouds: 5,
      hills: [{ up: 10, rough: 9, colour: [0.82, 0.88, 0.95], steep: true }, { up: 7.5, rough: 7, colour: [0.58, 0.66, 0.79], steep: true }, { up: 4.4, rough: 5, colour: [0.86, 0.7, 0.36] }, { up: 2.6, rough: 5, colour: [0.27, 0.45, 0.37], trees: true }],
      sea: [{ up: 2.4, colour: [0.5, 0.76, 0.85] }, { up: 0.7, colour: [0.28, 0.6, 0.76] }, { up: -1.1, colour: [0.16, 0.44, 0.64] }],
    });
    seaRose(shop, -82, 6, 7.5, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-40, -74, 0.4, 8.5, 0.5, stain(0.99, 0.93, 0.8)], [10, 72, -0.2, 7.5, 2.7, stain(0.96, 0.76, 0.42)]]);

    // ---- the mountain, drawn about its own middle: its foot follows the old map's boxes on the field, and an oval off it
    const { x: mx, z: mz } = MOUNT, rock = at(mx, 0, mz);
    const inside = new Lay(30, 45, 1, (px, pz) => {
      const x = px + mx, z = pz + mz;
      // (off the field its near end draws back in bays, instead of running straight on)
      const bay = ease((x - 51.5) / 5) * (2.5 + 9 * noise(x * 0.11, 2.6, 1246) + (x - 51.5) * 0.25);
      let d = 9;
      for (const [x0, x1, z0, z1] of BLOCKS) d = melt(d, outside(x - (x0 + x1) / 2, z - (z0 + z1) / 2 - (z0 < -20 && x1 > 90 ? bay : 0), (x1 - x0) / 2, (z1 - z0) / 2, 0.6), 0.6);
      return Math.min(-d, Math.max(mount(x, z), Math.min(50 - x, 30 - z)));
    });
    const crest = new Lay(30, 45, 1, (px, pz) => {
      const x = px + mx, z = pz + mz;
      let h = -9;
      for (const [a, b, up, fall] of HEADS) {
        const peak = up > 20, far = Math.hypot(x > a ? x - a : (a - x) * (peak ? 0.95 : 0.3), z - b);
        // (three buttresses run down from the peak, one of them toward whoever looks from the field's near side)
        h = -melt(-h, -(up - fall * far + (peak ? 4.2 * Math.cos(3 * Math.atan2(z - b, x - a) + 0.8) * Math.min(1, far / 7) : 0)), 2.5);
      }
      return h + 5 * (noise(x * 0.12, z * 0.12, 1247) - 0.5) + 1.8 * (noise(x * 0.33, z * 0.33, 1248) - 0.5);
    });
    /** How far inside the cave a place lies, m, its mouth `half` m across the half */
    const hollow = (x: number, z: number, half: number) => Math.min(half * (1 - 0.3 * ease((x - 34) / 5)) - Math.abs(z - CAVE.z) + (noise(x * 0.6, z * 0.6, 1249) - 0.5) * 0.4, FOOT + CAVE.deep - x);
    const beds = TOPS.map((_, k) => new Lay(30, 45, 1, (px, pz, o) => {
      const d = inside.at[o];
      if (d < -1.5) return -1;
      const x = px + mx, z = pz + mz, face = ease((46 - x) / 6), brow = ease((Math.abs(z - CAVE.z) - 3.6) / 3.4);
      // (the steps are broad here and narrow there, buttresses stand between gullies; over the cave the cliff goes straight up as far as the skull's brow)
      const step = IN[k] * (0.55 + 0.9 * noise(z * 0.09 + 5, k > 6 ? 7.3 : k > 2 ? 3.1 : 0.4, 1250)) * (k > 2 && k < 5 ? 0.2 + 0.8 * brow : 1), gully = (k > 2 ? 3 * (noise(x * 0.07, z * 0.085, 1251) - 0.4) : k ? 1.9 * ease((noise(z * 0.12, 2.2, 1251) - 0.5) / 0.2) : 0) * brow;
      const v = Math.min(d - step * face - gully + (noise(x * 0.4 + 9.7 * k, z * 0.4 - 4.3 * k, 1252) - 0.5) * (k ? 0.8 : 0.45), (crest.at[o] - UP[k]) * 0.95);
      return k > 2 ? v : Math.min(v, -hollow(x, z, k > 1 ? 1.75 : CAVE.half));
    }));
    const hearth: Pt = [FOOT + 4.1, CAVE.z + 0.2], inner = (x: number, z: number) => ease((hollow(x, z, CAVE.half) + 0.4) / 0.5) * ease((x - 31) / 1.4);
    bedded(shop, wood, TOPS, beds, -0.7, {
      ...ROCK, seed: 40, m: rock, under: (k) => k === 2 || k === 3,
      // (dark in the cave, but for what its fire shows)
      light: (px, y, pz) => { const x = px + mx, z = pz + mz, deep = y < 4.35 ? inner(x, z) : 0, glow = Math.max(0, 1 - Math.hypot(x - hearth[0], y - 1.2, z - hearth[1]) / 6) ** 1.3, k = 1 - 0.74 * deep; return [k + 1.5 * glow * deep, k + 0.66 * glow * deep, k + 0.16 * glow * deep]; },
    });
    /** How high the rock stands at a place, where that is `least` m in from its edge; nothing where there is none. Each is asked about its own middle. */
    const onRock = (tops: number[], lays: Lay[], x: number, z: number, least: number): number | null => { for (let k = tops.length - 1; k >= 0; k--) if (lays[k].read(x, z) > least) return tops[k]; return null; };
    const onMount = (x: number, z: number, least: number) => (Math.abs(x - mx) < 29 && Math.abs(z - mz) < 44 ? onRock(TOPS, beds, x - mx, z - mz, least) : null);
    /** Turf on the steps of the rock, wherever they are broad enough for it */
    const swards = (tops: number[], lays: Lay[], from: number, to: number, x0: number, z0: number): void => {
      for (let k = from; k <= to; k++) {
        const over = lays[k + 1], { hx, hz, step } = lays[k], s = new Lay(hx, hz, step, (_x, _z, o) => Math.min(lays[k].at[o] - 0.34, -(over ? over.at[o] : -9) - 0.12)).mend(3.5), g: Geo = s.surface(0, (x, z) => tops[k] + 0.05 + 0.2 * ease(s.read(x, z) / 1.2));
        if (!g.p.length) continue;
        g.c = [];
        for (let q = 0; q < g.p.length; q += 3) g.c.push(...dyed(g.p[q] + x0, 2, g.p[q + 2] + z0));
        shop.put(lawn, g, at(x0, 0, z0));
      }
    };
    swards(TOPS, beds, 0, 5, mx, mz);
    // the snow: a board of its own on every upper step, and scraps of it lower down
    for (let k = 8; k < TOPS.length; k++) bedded(shop, wood, [TOPS[k] + 0.25], [new Lay(30, 45, 1, (x, z, o) => beds[k].at[o] - 0.2 - (k > 8 ? 0.35 : 1.7) * noise(x * 0.33, z * 0.33, 1253))], TOPS[k] - 0.05, { dark: SNOW, pale: SNOW, seed: k, m: rock, scorch: 0.05, beds: [SNOW] });

    // ---- the cave: trodden earth in it, bright about the fire; the mammoth's skull over its mouth; ladders up to the ledges
    const cave: Geo = new Lay(8, 6, 0.5, (px, pz) => { const x = px + 34, z = pz + CAVE.z; return Math.min(hollow(x, z, CAVE.half + 0.5) + 0.3, x - 29.4 - 0.5 * noise(z, 1, 1254)); }).surface(0, (px, pz) => height(px + 34, pz + CAVE.z) + 0.03);
    cave.c = [];
    for (let q = 0; q < cave.p.length; q += 3) { const x = cave.p[q] + 34, z = cave.p[q + 2] + CAVE.z, glow = Math.max(0, 1 - Math.hypot(x - hearth[0], z - hearth[1]) / 8.5) ** 1.3, deep = ease((x - 30.6) / 2.6), far = [0.5 + 1.05 * glow, 0.45 + 0.44 * glow, 0.42 + 0.06 * glow]; cave.c.push(...shone(warm(x, z)).map((c, n) => c * (1 - deep) + far[n] * deep), 1); }
    shop.put(wood, cave, at(34, 0, CAVE.z), { tint: BARE.stain, pick: true });
    // (the skull turns a little toward whoever looks from the field's near side, and leans back)
    const sill = at(FOOT - 0.55, height(FOOT, CAVE.z) - 0.1, CAVE.z, -Math.PI / 2 - 0.24, 1, 1, 1, -0.09);
    campFire(shop, wood, fire, at(hearth[0], height(...hearth) + 0.02, hearth[1], 0.8), 0.95, 3, 2.1);
    mammothGate(shop, wood, sill, CAVE.half * 1.14);
    for (const z of [CAVE.z - 6, CAVE.z + 5.8]) torch(shop, wood, fire, at(FOOT + 1.05, onMount(FOOT + 1.05, z, 0) ?? 4.3, z, -Math.PI / 2), 1.7, z);

    // ---- the ridge round the valley's back and left, on the old map's cliffs; the boulders along the front; both of the mountain's rock
    const field = layout.obstacles.flatMap((o) => (o.type === "cylinder" && Math.abs(o.center.x) < 58 && Math.abs(o.center.z) < 52 ? [{ x: o.center.x, z: o.center.z, r: o.radius }] : [])), is = (o: { x: number; z: number }, ...spots: Pt[]) => spots.some(([a, b]) => Math.hypot(a - o.x, b - o.z) < 0.3);
    const wall = field.filter((o) => o.r > 3.1 || is(o, [-40, 30], [-45, 5])), stones = field.filter((o) => Math.abs(o.r - 2.8) < 0.01 && o.z < -30), shrine = field.filter((o) => is(o, [43, -29], [40, -30], [45, -31]));
    /** How far inside the rocks of a list a place lies, m, those that touch run together */
    const among = (list: typeof field, x: number, z: number): number => { let d = 9; for (const o of list) { const e = Math.hypot(o.x - x, o.z - z) - o.r; if (e < 6) d = melt(d, e, 1.1); } return -d; };
    const wander = (x: number, z: number, k: number, far: number) => (noise(x * 0.4 + 9.7 * k, z * 0.4 - 4.3 * k, 1255) - 0.5) * far;
    const mass = new Lay(66, 60, 1, (x, z) => {
      const deg = (bearing(x, z) + 360) % 360, r = Math.hypot(x, z);
      if (r < 36 || deg < 70 || deg > 222) return -3;
      const half = 2.6 + 1.4 * noise(x * 0.09, z * 0.09, 1256), belt = Math.min(half - Math.abs(r - rimAt(x, z) - half - 1.6), Math.min(deg - 82, 208 - deg) * 0.8 + 1.5);
      return -melt(-among(wall, x, z), -belt, 1.4);
    });
    const brink = new Lay(66, 60, 1, (x, z) => { const deg = (bearing(x, z) + 360) % 360, ends = ease((Math.min(deg - 80, 210 - deg) + 2) / 16); return 1.25 + 7.4 * ease((noise(x * 0.13 + 3, z * 0.13, 1257) - 0.34) / 0.36) * (0.5 + 0.5 * ease((z + 12) / 40)) * ends; });
    const ridge = RIDGE.map((_, k) => new Lay(66, 60, 1, (x, z, o) => (mass.at[o] < -1 ? -1 : Math.min(mass.at[o] - 0.1 - 0.12 * (k % 3) - 1.1 * Math.floor(k / 3) + wander(x, z, k, 1) + 1.6 * (noise(x * 0.17, z * 0.17, 1259) - 0.55), (brink.at[o] - RIDGE_UP[k]) * 1.5))));
    bedded(shop, wood, RIDGE, ridge, -1.8, { ...ROCK, seed: 40 });
    swards(RIDGE, ridge, 0, 7, 0, 0);
    const LOW = [0.65, 1.25], heaps = LOW.map((up, k) => new Lay(48, 52, 1, (x, z) => (z > -28 ? -1 : Math.min(among(stones, x, z) - 0.12 - 0.7 * k + wander(x, z, k + 11, 0.8), (1.15 + 0.6 * hash(Math.round(x / 9), 81) - up) * 2))));
    bedded(shop, wood, LOW, heaps, -0.7, { ...ROCK, seed: 41 });
    const STAND = [0.6, 1.15], plinth = STAND.map((_, k) => new Lay(8, 8, 0.5, (x, z) => among(shrine, x + 43, z - 30) - 0.1 - 0.55 * k + wander(x, z, k + 17, 0.4)));
    bedded(shop, wood, STAND, plinth, -0.7, { ...ROCK, seed: 45, m: at(43, 0, -30) });

    // ---- a thing on every collider that is not the rock's
    const { low: foot, floor } = footing(shop, wood, height), toward = (x: number, z: number, a: number, b: number) => at(x, foot(x, z, 0.4), z, Math.atan2(a - x, b - z));
    const growing = (x: number, y: number, z: number, h: number, seed: number, bare = 0): void => {
      const a = noise(x * 0.085 + 4, z * 0.085, 1258) + (hash(seed, 47) - 0.5) * 0.3 + (z < -24 ? 0.14 : 0), c = hash(seed, 43);
      if (a > 0.7) ballTree(shop, satin, x, y, z, h * 0.23, bare ? CROWN : h * 0.2, between(COPPER, LARCH, c * 0.7), seed);
      else firTree(shop, satin, x, y, z, h, a > 0.45 ? between(LARCH, LARCH_PALE, c) : between(PINE, PINE_PALE, c), seed, bare ? CROWN - h * 0.13 : 0);
    };
    watcher(shop, wood, at(42.7, STAND[1] + 0.02, -29.7, Math.atan2(-22, 12)), 2.1, stain(0.7, 0.66, 0.64));
    for (const [u, z] of [[40.2, -28.9], [44.9, -28.4]] as const) jar(shop, wood, at(u, STAND[0], z), 0.34, 0.8, u < 42 ? CLAY : TEAL, BONE);
    field.forEach((o, k) => {
      const { x, z, r } = o, y = height(x, z), a = hash(k, 41);
      if (wall.includes(o) || stones.includes(o) || shrine.includes(o) || (x > 30 && inside.read(x - mx, z - mz) > 0.5)) return;
      if (is(o, [28, 10])) carcass(shop, wood, at(x, foot(x, z, 1.5), z, Math.PI + 0.75), r, k);
      else if (is(o, [18, -12])) dolmen(shop, wood, at(x, foot(x, z, 1.8), z), r, 1.9, SHALES, 40);
      else if (is(o, [-38, 14])) { const m = toward(x, z, -28, 6); sawnBoard(shop, wood, sawnRound(x, z, 0.92, 0.12, 5, 16), foot(x, z) + 0.85, 1.1, ROCK.pale); skull(shop, wood, by(m, 0, 0.84, -0.1, 0, -0.12), 1.15, k); }
      else if (is(o, [-33, 9])) torch(shop, wood, fire, at(x, foot(x, z, 0.4), z, Math.PI), 2.4, k);
      else if (is(o, [24, -27], [26.6, -25.6])) logPile(shop, wood, at(x, foot(x, z, 0.8), z, 1.1), 1.75, 0.29, k);
      else if (is(o, [-9, -30], [9, 31])) stump(shop, wood, at(x, foot(x, z, 0.5), z), 0.52, 0.8, k);
      else if (r > 0.8) boulder(shop, wood, at(x, foot(x, z, r * 0.7), z, a * 6, 1, 1, 1, 0.06), r, r < 1 ? 1 : 0.8 + r * 0.6, SHALES, k);
      else {
        const up = onRock(RIDGE, ridge, x, z, 0.3), low = z < -24;
        if (up !== null) { if (a < 0.4) growing(x, up, z, 3.2 + 1.4 * a, k); return; }
        if (onRock(LOW, heaps, x, z, 0.2) !== null) return;
        growing(x, y, z, low ? 3.5 + a : 5 + 2.4 * a, k, 1);
      }
    });

    // ---- what lies on the bare earth before the cave, low enough to step over
    for (const [x, z, long, way] of [[26.2, 1.9, 1.1, 0.4], [24.4, 7.6, 0.9, 2.2], [29.3, 2.1, 0.8, 1.2], [23.2, 4.2, 0.7, 2.9], [-34.6, 13.4, 0.7, 0.8], [30, 9.3, 0.75, 0.2]] as const) bone(shop, wood, at(x, height(x, z), z, way), long, Math.round(x * 7));

    for (const [k, [x, z, w]] of ([[14.6, -4.4, 0.62], [15.5, -6.3, 0.5], [16.2, -8.2, 0.66], [-32.2, 13.6, 0.55], [-34.2, 9.4, 0.6], [-36.6, 9.7, 0.45]] as const).entries()) sawnBoard(shop, wood, sawnRound(x, z, w, 0.3, 90 + k, 11), height(x, z) + 0.12, 0.4, SHALES[(k * 3 + 1) % 8], 0.07);

    // ---- up on the rock: ladders and a lookout's fire; the wood on every step that has room for it
    const cliff = at(FOOT, 0, 0, -Math.PI / 2), out = (z: number, y: number): number => { let x = FOOT - 1; while (x < 50 && (onMount(x, z, 0) ?? 0) < y - 0.2) x += 0.1; return FOOT - x; };
    for (const [z, from, to] of [[13.6, 0, 2], [-3.4, 0, 2], [15.6, 2, 6]] as const) { const y = from ? TOPS[from] : height(FOOT - 0.4, z), head = out(z, TOPS[to]); ladder(shop, wood, cliff, [-z, y, Math.max(head + 0.16 * (TOPS[to] - y), from ? -9 : 0.3) - (from ? 0.2 : 0)], [-z, TOPS[to], head + 0.12], 0.62, z + 20); }
    for (let k = 0, n = 0; k < 900 && n < 74; k++) {
      const x = 32 + 46 * hash(k, 51), z = -24 + 76 * hash(k, 52), y = onMount(x, z, 0.75);
      if (y === null || y < 4 || y > 12.9 || onMount(x, z, -0.7) !== y || Math.hypot(x - FOOT, z - CAVE.z) < 6) continue;
      n++;
      growing(x, y, z, (3.4 + 2 * hash(k, 53)) * (y > 9 ? 0.72 : 1), k + 300);
    }
    for (let k = 0, n = 0; k < 900 && n < 60; k++) {
      const x = -62 + 74 * hash(k, 54), z = -26 + 82 * hash(k, 55), y = onRock(RIDGE, ridge, x, z, 0.8);
      if (y === null || y < 0.8 || onRock(RIDGE, ridge, x, z, -0.6) !== y) continue;
      n++;
      growing(x, y, z, 3.4 + 2.2 * hash(k, 56), k + 1300);
    }

    // ---- the hunters' tents by the mountain's near end, the landing at its far one, and the wood on round the shore, where no one walks
    for (const [x, z, r, bands] of [[61.4, -25, 2.8, [CLAY, TEAL, OCHRE]], [67.2, -21.6, 2.3, [TEAL, OCHRE, CLAY]]] as const) tent(shop, wood, x, floor(x, z, r, 80 + x), z, r, r * 2.75, bands, -2.2);
    hideRack(shop, wood, at(57.2, foot(57.2, -28.6, 0.6), -28.6, Math.PI + 0.5), 1.6, 2.2, 9);
    campFire(shop, wood, fire, at(62.6, foot(62.6, -30, 0.8), -30, 1), 0.8, 11, 1.6);
    canoe(shop, wood, at(23.6, foot(23.6, 54.6, 1) + 0.02, 54.6, 0.5, 1, 1, 1, 0, 0.1), 6, stain(0.74, 0.52, 0.33), CLAY);
    canoe(shop, wood, at(31.4, foot(31.4, 56.4, 1) + 0.02, 56.4, -0.35, 1, 1, 1, 0, -0.08), 5.4, stain(0.84, 0.64, 0.4), TEAL);
    totem(shop, wood, -79.5, foot(-79.5, 40.5, 0.6), 40.5, 0.62, [CLAY, BONE, TEAL, OCHRE]);
    const kept: Array<[number, number, number]> = [[63, -26, 9.5], [27, 54, 7], [-79.5, 40.5, 2]];
    for (let j = -20; j <= 20; j++) for (let i = -22; i <= 22; i++) {
      const s = 5000 + j * 50 + i, x = i * 3.9 + (hash(s, 1) - 0.5) * 2.5, z = j * 3.9 + (hash(s, 2) - 0.5) * 2.5, mead = lie.mead.read(x, z), a = hash(s, 41), c = hash(s, 45);
      if (oval(x, z) > -1 || lie.shore.read(x, z) < 1.6 || Math.abs(mead) < 0.8 || lie.earth.read(x, z) > -1.2 || kept.some(([p, q, r]) => Math.hypot(x - p, z - q) < r) || mass.read(x, z) > -1 || mount(x, z) > -1) continue;
      if (mead < 0) { if (a < 0.35) boardRock(shop, wood, x, height(x, z), z, 0.7 + c, 0.5 + 0.9 * c, ROCK.dark, ROCK.pale, s); continue; }
      growing(x, height(x, z), z, (4.6 + 2.8 * a) * (z < -34 ? 0.64 : 1), s);
    }

    finishSet(shop, house);
    return undo;
  },
};
export default design;
export { ground } from "../land/tribal_2";
