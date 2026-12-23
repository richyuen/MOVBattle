// The Pirate map as the campaign's map would have it: a strand of cream sand in a turquoise lagoon, star-headed palms on it, a galleon moored along either
// side with her gangplanks down (relief/galleon.ts), and at the far end a rock the shape of a skull with water running out of its mouth.
// Layout (kept): the ground is the map's own (map/tabs/pirate.ts deckHeight): the sand and the water at 0, the decks at 8.4 to 16.8 m, the gangplanks between.
// Nothing drowns anyone here, so the lagoon between the ships and round their ends is a board just under a man's feet, drawn as the shallows he wades in.
import type { Matrix } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { GROUND, floorBeingLaid } from "../../../../render/floor";
import { facing } from "../../../../units/redesign/wood/shop";
import { DEG, Profile, WORKSHOP_DAY, at, ballGeo, box, cap, hash, housePaints, rgb, room, type Geo, type Paint, type Pt, type RoomLook } from "../../wood/set";
import { LEAF, bell, capstan, cargo, chest, hut, lamppost, palm, ropeFence, rowingBoat, serpent, shotPile, signpost, wreck } from "../castaway";
import { galleon } from "../galleon";
import { CREAM, cask, tone } from "../joinery";
import { Lay, along, ease, melt, noise, outside } from "../lay";
import { BURNT, boardRock, sawnBoard, sawnRound } from "../scenery";
import { eased } from "../storeys";
import { GRAIN, SPAN, cut, finishSet, fleet, landGrain, levelBoards, seaAndTable, seaRose, type Timber } from "../table";
import { ReliefShop, Sheet, between, sawn, stain, under } from "../veneer";

/** Late morning, the lamp high over our left shoulder: the ships' lit sterns are toward us and their shadows fall behind them */
const LOOK: RoomLook = { ...WORKSHOP_DAY, lamp: rgb(1, 0.95, 0.83), lampPower: 1.28, fill: rgb(0.88, 0.97, 1.1), fillPower: 0.64, sun: { up: 50, turn: 190 }, flowers: 0 };
/** The sand lies where the battle has the ground and the lagoon a hand under it, a board of foam between; then the open sea, and the green country behind the rock */
const LEVEL = { sand: 0, foam: -0.07, lagoon: -0.14, sea: -0.55, green: 0.8 };
const SAND: Timber = { stain: stain(0.97, 0.88, 0.66), cut: cut(0.12, 1.5, [0, 0], 70) }, SHOAL: Timber = { stain: stain(0.54, 0.86, 0.83), cut: cut(0.06, 1.8, [0, 0], 170) }, FOAM: Timber = { stain: stain(0.86, 0.97, 0.93), cut: SHOAL.cut }, GREEN: Timber = { stain: stain(0.5, 0.7, 0.3), cut: cut(0.9, 1.4, [4, 66], 50) };
/** The sea off a warm coast */
const WARM = [stain(0.38, 0.79, 0.8), stain(0.24, 0.69, 0.76), stain(0.15, 0.56, 0.7), stain(0.1, 0.44, 0.62), stain(0.07, 0.34, 0.53), stain(0.05, 0.26, 0.44)];
const SAGE = stain(0.4, 0.62, 0.46), PLUM = stain(0.55, 0.34, 0.5), BONE = stain(0.96, 0.89, 0.72), UMBER = stain(0.8, 0.66, 0.46), WET = stain(0.56, 0.5, 0.44), DRY = stain(0.78, 0.72, 0.62);

/** Half the strand's width along it, the rock it runs to, and the galleons' middles (map/tabs/pirate.ts) */
const STRAND: Pt[] = [[-56, 3], [-51, 16], [-44, 25], [-34, 27], [-27, 20], [-22, 18.5], [14, 18.5], [22, 21], [30, 22], [38, 16], [44, 8], [48, 2]], ROCK = { x: 4, z: 47, r: 10.5 }, SHIP = { x: 29, z: -4.5 };
const strand = (x: number, z: number): number => { const lean = (along(STRAND, z + 1) - along(STRAND, z - 1)) / 2; return Math.min((along(STRAND, z) - Math.abs(x)) / Math.hypot(1, lean), z + 57, 49 - z); };
/** The country behind the rock, where no one goes; the sand of both; the lagoon round it all, m inside its edge */
const country = (x: number, z: number): number => -melt(melt(Math.hypot(x - 4, z - 61) - 20, Math.hypot(x + 17, z - 69) - 10, 9), Math.hypot(x - 26, z - 66) - 9, 9);
const sandAt = (x: number, z: number): number => -melt(-strand(x, z), -country(x, z), 5) + 0.9 * (noise(x * 0.22, z * 0.22, 1401) - 0.5);
const lagoonAt = (x: number, z: number): number => -melt(outside(x, z + 3, 51, 59, 48), Math.hypot(x - 4, z - 64) - 28, 16) + 6 * (noise(x * 0.055, z * 0.055, 1404) - 0.5);
/** Islets of the same sand further out: x, z, how wide; what stands there */
const ISLETS: Array<[number, number, number, "hut" | "palms" | "wreck"]> = [[-66, 40, 9, "hut"], [64, 47, 10, "wreck"], [-74, -8, 6.5, "palms"], [72, 6, 7, "palms"], [-57, -66, 6, "palms"], [60, -62, 7, "palms"], [-34, 87, 7, "palms"], [38, 83, 6.5, "palms"]];
const isletAt = (x: number, z: number): number => ISLETS.reduce((d, [a, b, r]) => Math.max(d, r - Math.hypot(x - a, z - b)), -60) - 2.2 * (noise(x * 0.2, z * 0.2, 1407) - 0.5);

/** The rock the strand runs to: beds of pale boards that make a skull looking down it, whole blocks for teeth, water from its mouth into a pool, palms for hair */
function skull(shop: ReliefShop, wood: Paint, satin: Paint, soot: Paint, x: number, z: number, r: number): void {
  // (how far it reaches to either side, toward us and away, by height: a foot as wide as its collider, a jaw, cheeks, the dome of the head)
  const wide = new Profile([[0, r - 0.15], [1.2, r - 0.35], [2.3, 8.2], [3.4, 6.7], [6.4, 7], [8.6, 8.4], [11, 9.4], [14, 9.8], [17, 9.1], [20, 6.7], [21.7, 3.8], [22.4, 1.6]]);
  const near = new Profile([[0, r - 0.2], [1.2, r - 0.4], [2.3, 7.5], [3.4, 6.3], [6.4, 6.7], [8.6, 7.4], [11, 8.4], [14, 8.9], [17, 8.2], [20, 6], [21.7, 3.4], [22.4, 1.4]]), far = new Profile([[0, r - 0.2], [2.3, 9.4], [6, 8.7], [11, 9.3], [14, 9.7], [17, 9], [20, 6.7], [21.7, 3.8], [22.4, 1.6]]);
  const hollow = (d: number): number => 1 - ease((d - 0.74) / 0.3), n = 76, all = 22.4, beds = 40, m = at(x, 0, z);
  const round = (y: number, seed: number): Pt[] => Array.from({ length: n }, (_, j): Pt => {
    const a = (j / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    let q = 1 / Math.hypot(s / wide.r(y), c / (c > 0 ? near : far).r(y));
    if (c > 0.2) {
      const across = q * s, eye = Math.min(...[-1, 1].map((e) => Math.hypot((across - e * 3.75) / 2.7, (y - 12.3 + 0.16 * e * (across - e * 3.75)) / 2.35))), nose = y > 7.2 && y < 10.3 ? Math.abs(across) / (0.35 + (10.3 - y) * 0.42) : 9;
      q -= 3.6 * hollow(eye) + 2.3 * hollow(nose) + (y > 3.7 && y < 5.5 ? 2.8 * (1 - ease((Math.abs(across) - 4.2) / 0.9)) : 0);
      if (y > 1.2 && y < 2.45) q = Math.min(q, 6.4 + 4.4 * ease((Math.abs(across) - 3.1) / 1.1)); // (the basin under the mouth)
    }
    q += (y < 2.4 ? 0.7 : 0.3) * (noise(j * 0.35, y * 0.5 + seed, 1410, 26) - 0.6);
    return [s * q, -c * q];
  });
  const thick = Array.from({ length: beds }, (_, k) => 0.75 + 0.5 * hash(k, 61)), sum = thick.reduce((a, b) => a + b, 0);
  let y = 0;
  thick.forEach((t, k) => {
    const d = (t / sum) * all, mid = y + d / 2, c = mid > 20.2 ? LEAF[k % 3] : between(UMBER, BONE, mid < 2.3 ? 0.15 + 0.4 * hash(k, 62) : 0.5 + 0.5 * hash(k, 62));
    y += d;
    const bed = round(mid, k);
    sawnBoard(shop, wood, bed, y, d * 1.02 + (k ? 0 : 0.4), tone(c, k, 0.12), 0.07, between(BURNT, c, 0.68), m);
    if (mid > 3) shop.put(wood, cap(bed, y - d * 1.02, true), m, { tint: between(BURNT, c, 0.4) }); // (they overhang, and are seen from under)
  });
  // dark in the hollows of it
  for (const e of [-1, 1]) shop.put(soot, ballGeo(1, 18), at(x + e * 3.5, 12.3, z - 4.3, 0, 2.7, 2.5, 2));
  shop.put(soot, box(1.9, 2.6, 0.6), at(x, 7.2, z - 5.2));
  shop.put(soot, box(8.4, 1.8, 0.8), at(x, 3.7, z - 3.9));
  for (let k = -3; k <= 3; k++) {
    const a = k * 11.5 * DEG, tooth = (up: number): Matrix => { const q = 1 / Math.hypot(Math.sin(a) / wide.r(up), Math.cos(a) / near.r(up)) - 0.15; return at(x + Math.sin(a) * q, up, z - Math.cos(a) * q, -a); };
    shop.put(satin, eased(1.16, 1.75, 0.9, 0.2), tooth(5.05), { tint: tone(CREAM, k + 9, 0.08) });
    if (Math.abs(k) > 1) shop.put(satin, eased(1.1, 1.2, 0.9, 0.2), tooth(2.5), { tint: tone(CREAM, k + 29, 0.08) });
  }
  // the water: boards of blue bent over the lip of the mouth, a pool under it in a ring of stones
  const fall: Pt[] = [[-4.6, 4.25], [-6.2, 4.2], [-6.9, 3.9], [-7.4, 3], [-7.65, 2], [-7.75, 1.1]], white = stain(0.97, 1, 0.99);
  for (let k = 0; k < 7; k++) {
    const g: Geo = { p: [], i: [] }, u = (k - 3.5) * 0.44;
    fall.forEach(([d, h], j) => { const w = 1 + 0.07 * j; g.p.push(u * w, h, d, (u + 0.42) * w, h, d); if (j) { const q = (j - 1) * 2; g.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
    shop.put(satin, facing(g, () => [0, 0.6, -1]), m, { tint: between(WARM[0], white, 0.25 + 0.7 * hash(k, 63)) });
  }
  const pool = (hx: number, hz: number, seed: number): Pt[] => sawnRound(0, 0, 1, 0.12, seed).map(([a, b]): Pt => [x + a * hx, z - 8.25 + b * hz]);
  sawnBoard(shop, satin, pool(3.5, 1.8, 65), 1.36, 0.3, SHOAL.stain, 0.12, WARM[1]);
  sawnBoard(shop, satin, pool(2.1, 0.95, 66), 1.42, 0.16, white, 0.1, WARM[0]);
  for (let k = 0; k < 10; k++) { const s = k % 2 ? 1 : -1, a = (-6 + 17 * Math.floor(k / 2)) * DEG; boardRock(shop, wood, x + Math.cos(a) * 3.5 * s, 1, z - 8.15 - Math.sin(a) * 1.7, 0.4 + 0.16 * hash(k, 64), 0.72, UMBER, BONE, 70 + k); }
  for (let k = 0; k < 4; k++) shop.put(satin, facing({ p: [0, 1, 2, 3].flatMap((j) => { const [d, h] = [[-9.6, 1.4], [-10.15, 1.3], [-10.38, 0.8], [-10.46, 0]][j]; return [(k - 2) * 0.36 * (1 + j * 0.1), h, d, ((k - 2) * 0.36 + 0.34) * (1 + j * 0.1), h, d]; }), i: [0, 1, 2].flatMap((j) => [j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2]) }, () => [0, 0.5, -1]), m, { tint: between(WARM[0], white, 0.3 + 0.6 * hash(k, 67)) });
  for (const [a, b, h, way] of [[-2.6, 1.6, 6.4, 2.6], [2.2, 2.4, 7.4, 0.7], [0.2, 4, 5.4, 1.7]]) palm(shop, wood, x + a, 21.4, z + b, h, 71 + Math.round(h), way);
}

const design: MapDesign = {
  build({ scene, layout, height }) {
    const shop = new ReliefShop(scene, "pirel"), house = housePaints(shop), undo = room(shop, LOOK);
    const wood = shop.stained("stain", 0.5, 0.55), satin = shop.stained("satin", 0.14, 0.5, 0.45), lit = shop.paint("lit", rgb(1, 0.8, 0.36), { rough: 0.3, glow: 0.9 }), gilt = shop.paint("gilt", rgb(0.95, 0.68, 0.26), { rough: 0.42, metal: 0.45, glow: 0.07 }), soot = shop.paint("soot", rgb(0.11, 0.07, 0.05), { rough: 1 });
    const plan = floorBeingLaid();
    if (plan) plan.grid = 1;

    // ---- the strand in its lagoon: raked sand with a treasure map's trail on it, foam along the water's edge, ripples and rays under the ships
    const sand = new Lay(56, 86, 1, (x, z) => Math.max(sandAt(x, z), -8)), strands = sand.over(0), foam = new Lay(56, 86, 1, (x, z) => sand.read(x, z) + 0.75 + 1.5 * noise(x * 0.3, z * 0.3, 1402)).over(0);
    const lagoon = new Lay(84, 100, 2, lagoonAt).over(0, 40), isles = new Lay(100, 100, 1.5, isletAt).over(0), green = new Lay(56, 86, 1, (x, z) => (z > 52 ? country(x, z) - 4.2 - 2.4 * noise(x * 0.16, z * 0.16, 1403) : -4)).over(0);
    const sheet = new Sheet(scene, "pirel_landSheet", SPAN.land, 2048), { ctx } = sheet, print = landGrain();
    sheet.grain([...strands, ...isles], print, SAND.cut.run, GRAIN.long, GRAIN.across, GRAIN.much * 0.8);
    sheet.grain([...lagoon, ...strands.map((l) => l.slice().reverse())], print, SHOAL.cut.run, GRAIN.long, GRAIN.across, 0.5, [17, 40]);
    const line = (run: Pt[], wide: number, colour: string, dash: number[] = []): void => { ctx.setLineDash(dash); ctx.lineWidth = wide; ctx.strokeStyle = colour; ctx.beginPath(); run.forEach((p, k) => (k ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); ctx.setLineDash([]); };
    // (combed by the wind: broken lines that run across the strand)
    for (let k = 0; k < 40; k++) { const z = -54 + k * 2.55, w = along(STRAND, z) - 1.4; if (z > 44) break; line(Array.from({ length: 40 }, (_, j): Pt => { const x = -w + (j / 39) * w * 2; return [x, z + 0.55 * Math.sin(x * 0.42 + k * 1.7) + 1.1 * (noise(x * 0.12, k * 3.1, 1405) - 0.5)]; }), 0.15, "rgba(150,104,52,0.2)", [6 + 9 * hash(k, 11), 2.4 + 4 * hash(k, 12)]); }
    const X = { x: 0, z: 2 }, ink = "rgba(96,46,28,0.72)", trail: Pt[] = Array.from({ length: 70 }, (_, k): Pt => { const t = k / 69; return [Math.sin(t * 7.4) * 9 * (1 - t) ** 0.7 + X.x, -50 + (X.z - 3.4 + 50) * t]; });
    line(trail, 0.34, ink, [1.2, 1.15]);
    for (const s of [-1, 1]) for (const w of [0.95, 0.6]) line([[X.x - 2.3, X.z - 2.3 * s], [X.x + 0.1, X.z + 0.12 * s], [X.x + 2.3, X.z + 2.2 * s]], w, w > 0.9 ? "rgba(96,46,28,0.28)" : ink);
    // (light on the shallows, and the shade of what swims there)
    for (let k = 0; k < 90; k++) { const x = (hash(k, 13) - 0.5) * 100, z = (hash(k, 14) - 0.5) * 124, l = 1.6 + 3 * hash(k, 15); if (sandAt(x, z) > -2.5 || lagoonAt(x, z) < 3) continue; line(Array.from({ length: 9 }, (_, j): Pt => [x + (j / 8 - 0.5) * l * 2, z + 0.22 * Math.sin(j * 1.5 + k)]), 0.16, "rgba(240,255,250,0.5)"); }
    ctx.fillStyle = "rgba(24,92,108,0.34)";
    for (const [x, z, s, a] of [[-44, -22, 1.5, 0.5], [-47, 22, 1.1, 2.6], [45, 18, 1.4, 4], [44, -18, 1, 1.2], [30, -40, 1.2, 5.4]]) { ctx.save(); ctx.translate(x, z); ctx.rotate(a); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(1.7, 0); ctx.quadraticCurveTo(0.6, 0.5, -0.1, 1.9); ctx.quadraticCurveTo(-0.5, 0.6, -1.3, 0.14); ctx.lineTo(-3.4, 0.05); ctx.lineTo(-1.3, -0.14); ctx.quadraticCurveTo(-0.5, -0.6, -0.1, -1.9); ctx.quadraticCurveTo(0.6, -0.5, 1.7, 0); ctx.fill(); ctx.restore(); }
    sheet.burn([...strands, ...isles], 0.3);
    const cloth = sheet.done(), ground = shop.sheeted("ground", cloth, SPAN.land, { rings: 0.4, rough: 0.8, shine: 0.35, pick: true }), shoal = shop.sheeted("shoal", cloth, SPAN.land, { rings: 0.42, rough: 0.34, gloss: 0.3, shine: 0.1, pick: true });
    shoal.floor.kind = GROUND.water;
    // (the water's boards are stained through, where the land's show a bare side)
    for (const [loops, top, foot, board, side] of [[lagoon, LEVEL.lagoon, LEVEL.sea - 0.3, SHOAL, WARM[0]], [foam, LEVEL.foam, LEVEL.lagoon - 0.1, FOAM, SHOAL.stain]] as const) for (const l of loops) {
      const tint = under(board.stain, 0.92);
      shop.veneer(shoal, l, top, board.cut, tint);
      shop.edge(shoal, l, top + 0.008, 0.36, board.cut, tint, 0.5);
      shop.put(wood, sawn(l, top, foot), undefined, { tint: side, pick: true });
    }
    levelBoards(shop, ground, wood, [...strands, ...isles], LEVEL.sand, LEVEL.sea - 0.4, SAND);
    levelBoards(shop, ground, wood, green, LEVEL.green, 0, GREEN);

    // ---- the open sea, the table and a warm sky
    seaAndTable(shop, house, wood, (x, z) => Math.max(lagoonAt(x, z), isletAt(x, z)), LEVEL.sea, {
      sky: [[0.99, 0.95, 0.83], [0.79, 0.93, 0.92], [0.54, 0.84, 0.92], [0.35, 0.72, 0.89], [0.23, 0.59, 0.83]], cloud: [1, 0.99, 0.95], clouds: 7,
      hills: [{ up: 4.4, rough: 7, colour: [0.55, 0.76, 0.74] }, { up: 2.4, rough: 5, colour: [0.42, 0.68, 0.42], trees: true }], sea: [{ up: 1.6, colour: [0.45, 0.83, 0.83] }, { up: 0.3, colour: [0.25, 0.69, 0.76] }, { up: -1.2, colour: [0.14, 0.53, 0.67] }],
    }, WARM);
    seaRose(shop, 80, -30, 9, LEVEL.sea);
    fleet(shop, wood, satin, LEVEL.sea, [[-88, 14, 0.4, 9, 0.6, stain(0.99, 0.95, 0.85)], [86, 26, 0.4, 8, 2.4, stain(0.98, 0.84, 0.5)], [-22, -86, 0.6, 8.5, 3, stain(0.99, 0.95, 0.85)]]);

    // ---- the galleons
    for (const s of [-1, 1] as const) galleon(shop, { wood, gilt, lit, cloth: satin }, { x: s * SHIP.x, z: SHIP.z, side: s < 0 ? 1 : -1, trim: s < 0 ? SAGE : PLUM, name: s < 0 ? "SEA DOG" : "KESTREL", height });

    // ---- a thing on every collider, stood on the sand, in the shallows or on a deck
    const posts: Pt[] = [];
    layout.obstacles.forEach((o, k) => {
      if (o.type !== "cylinder") return;
      const { x, z } = o.center, r = o.radius, y = height(x, z), aboard = y > 5, near = (a: number, b: number): boolean => Math.hypot(x - a, z - b) < 0.8, m = at(x, y, z, Math.PI);
      if (near(ROCK.x, ROCK.z)) skull(shop, wood, satin, soot, x, z, r);
      else if (aboard) {
        if (near(-35, -25)) chest(shop, wood, gilt, at(x, y, z, 160 * DEG), 3.1);
        else if (r > 1.3) capstan(shop, wood, gilt, m, r);
        else if (Math.abs(r - 0.62) < 0.006) cargo(shop, wood, at(x, y, z, 100 * DEG), k);
        else if (near(-33, 9)) bell(shop, wood, gilt, m);
        else cask(shop, wood, m, r, r * 1.9, stain(0.8, 0.56, 0.32));
      } else if (Math.abs(x) > 37 && Math.abs(z) < 15 && r < 1) return; // (within a galleon's rail)
      else if (r < 0.55) palm(shop, wood, x, LEVEL.sand, z, 6.4 + 2.4 * hash(k, 21), k);
      else if (Math.abs(r - 0.62) < 0.006) posts.push([x, z]);
      else if (near(9, 31)) signpost(shop, wood, x, z);
      else if (near(-9, -30)) lamppost(shop, wood, gilt, lit, x, z, Math.PI);
      else if (near(0, 20)) chest(shop, wood, gilt, at(x, LEVEL.sand, z, 170 * DEG), 2.9);
      else if (near(5, -18)) shotPile(shop, satin, wood, at(x, LEVEL.sand, z, 0.3), r);
      else if (near(-15, 15)) rowingBoat(shop, wood, at(x, 0, z, 0.9), 4.3, SAGE);
      else if (r < 1) { if (Math.abs(z + 27) > 1) cask(shop, wood, at(x, -0.35, z, k, 1, 1, 1, 0.2, 0.25), r, 1.75, stain(0.76, 0.52, 0.3)); }
      else boardRock(shop, wood, x, sandAt(x, z) > 0 ? 0 : LEVEL.lagoon - (Math.abs(z) > 80 ? 0.6 : 0), z, r, r > 5 ? 1.7 : r * 0.72 + 0.4, WET, DRY, 100 + k);
    });
    posts.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    for (const s of [-1, 1]) ropeFence(shop, wood, posts.filter(([, z]) => z * s > 0).sort((a, b) => a[0] - b[0]));

    // ---- and where no one walks: the green country's palms, what stands on the islets, a serpent in the deep water
    for (let k = 0; k < 90; k++) { const x = -30 + 70 * hash(k, 31), z = 55 + 28 * hash(k, 32); if (country(x, z) < 3.2 || Math.hypot(x - ROCK.x, z - ROCK.z) < 14 || hash(k, 33) < 0.42) continue; palm(shop, wood, x, country(x, z) > 6.4 ? LEVEL.green : LEVEL.sand, z, 7 + 3.4 * hash(k, 34), 300 + k); }
    ISLETS.forEach(([x, z, r, what], k) => {
      if (what === "hut") hut(shop, wood, lit, x, LEVEL.sand, z); else if (what === "wreck") wreck(shop, wood, at(x, LEVEL.sand - 0.2, z, -0.5, 1, 1, 1, 0.22));
      const n = what === "palms" ? 3 : 4;
      for (let j = 0; j < n; j++) { const a = hash(k, 35) * 6.28 + (j / n) * 6.28, q = what === "palms" ? r * 0.4 * hash(k * 5 + j, 36) + 0.6 : r * 0.72; palm(shop, wood, x + Math.cos(a) * q, LEVEL.sand, z + Math.sin(a) * q, (z < 0 ? 5 : 6.6) + 2 * hash(k * 5 + j, 37), 500 + k * 9 + j, a); }
      boardRock(shop, wood, x + r * 1.15, LEVEL.sea, z - r * 0.5, 1.5 + hash(k, 38), 1.5, WET, DRY, 160 + k);
    });
    serpent(shop, satin, at(-60, LEVEL.sea, -36, 200 * DEG));
    finishSet(shop, house);
    return undo;
  },
};
export default design;
