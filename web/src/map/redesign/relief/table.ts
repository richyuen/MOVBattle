// What every carved map has in common: how a board of its land is laid, the sea's boards stepping down from its coast into the deep, the round table they
// all lie on with the panel of sky behind it, and where a thing's foot stands on ground that rolls. A map of its own (relief/maps/tribal_hills.ts and the
// rest) says what its land is, how it lies (relief/land/*.ts) and what stands on it.
import type { Color3, Scene, ShadowGenerator } from "@babylonjs/core";
import { GROUND } from "../../../render/floor";
import type { HeightField } from "../../terrain";
import { DEG, backdrop, rgb, workbench, type HousePaints, type Paint, type Pt } from "../wood/set";
import { Lay } from "./lay";
import { BURNT, boardSky, compass, rimRound, sawnBoard, sawnRound, ship, type PanelLook } from "./scenery";
import { ReliefShop, Sheet, bead, between, grainTile, sawn, stain, under, type Cut } from "./veneer";

export const circle = (r: number, n = 120): Pt[] => Array.from({ length: n }, (_, k) => [Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r]);

// ---- the land's boards ---------------------------------------------------------------------------------------------------------

/** The sheets over the land and over the sea, m across */
export const SPAN = { land: 186, sea: 226 };
/** The grain printed on a board of the land: a tile of so many rings, m long and m across, how much of it is printed (whole, its dark bands lay on the beach like shadows) and how light it is on the whole */
export const GRAIN = { rings: 26, wild: 6.5, long: 150, across: 80, much: 0.45, light: 0.94 };
export const landGrain = (): HTMLCanvasElement => grainTile(GRAIN.rings, GRAIN.wild, 5, 1024, 512, 0.22);

/** Grain running .run radians round from x, its log's heart well off to one side so that the rings cross the board in long bands */
export const cut = (run: number, ring: number, [x, z]: Pt, far = 46): Cut => ({ run, ring, heart: [x + Math.sin(run) * far, z - Math.cos(run) * far] });
/** A board of the land: what it is stained and how it is cut from its log */
export interface Timber { stain: Color3; cut: Cut }
/** The bare side of a board, scorched by the saw; and the rounded rail round one with a cloth on it */
export const SIDE = between(BURNT, stain(0.62, 0.4, 0.2), 0.35), RAIL = stain(0.7, 0.46, 0.25);

/**
 * Boards lying level at `top`: their edges rounded over, their sides sawn down to `foot`. A board's rim and its sides may be pointed at like its top: a click
 * that went through them found the board underneath, and put its man metres behind where it was made.
 */
export function levelBoards(shop: ReliefShop, sheeted: Paint, wood: Paint, loops: Pt[][], top: number, foot: number, board: Timber, light = GRAIN.light): void {
  for (const l of loops) {
    const tint = under(board.stain, light);
    shop.veneer(sheeted, l, top, board.cut, tint);
    shop.edge(sheeted, l, top + 0.008, 0.42, board.cut, tint);
    shop.put(wood, sawn(l, top, foot), undefined, { tint: SIDE, pick: true });
  }
}

/** An outline with places put in along its straight runs wherever the ground bulges or dips between two of them: a rim stretched from one to the next would run under the turf there */
function followed(loop: Pt[], high: HeightField): Pt[] {
  const out: Pt[] = [], run = ([ax, az]: Pt, [bx, bz]: Pt): void => {
    const long = Math.hypot(bx - ax, bz - az), a = high(ax, az), b = high(bx, bz);
    if (long < 1 || (long > 3 ? [0.25, 0.5, 0.75] : [0.5]).every((t) => Math.abs(high(ax + (bx - ax) * t, az + (bz - az) * t) - a - (b - a) * t) < 0.02)) return;
    const mid: Pt = [(ax + bx) / 2, (az + bz) / 2];
    run([ax, az], mid); out.push(mid); run(mid, [bx, bz]);
  };
  loop.forEach((p, k) => { out.push(p); run(p, loop[(k + 1) % loop.length]); });
  return out;
}

/** The bare edge of a board whose top rolls, rounded over as a rail, and its sides down to `foot`: `high` is how its top lies */
export function rolledEdge(shop: ReliefShop, wood: Paint, loops: Pt[][], high: HeightField, foot: number | HeightField, rail = RAIL): void {
  for (const loop of loops) {
    const l = followed(loop, high);
    shop.put(wood, bead(l, [[0.62, 0.02, 1], [0.4, 0.045, 0.94], [0.16, 0.04, 0.7], [0.04, -0.01, 0.42], [0, -0.09, 0.3]], high), undefined, { tint: rail, pick: true });
    shop.put(wood, sawn(l, (x, z) => high(x, z) - 0.08, foot), undefined, { tint: SIDE, pick: true });
  }
}

/** The same round what is let into a board (a canal, a bed of gravel): `loops` run round the hole, and the rim lies outside them, on the board and a little way under its top, which stands off where a corner is rounded */
export function dugEdge(shop: ReliefShop, wood: Paint, loops: Pt[][], high: HeightField, foot: HeightField, rail = RAIL): void {
  for (const loop of loops) {
    const l = followed(loop, high);
    shop.put(wood, bead(l, [[0, -0.09, 0.3], [-0.04, -0.01, 0.42], [-0.16, 0.04, 0.7], [-0.4, 0.045, 0.94], [-0.62, 0.02, 1], [-1.15, -0.05, 1]], high), undefined, { tint: rail, pick: true });
    shop.put(wood, sawn(l, (x, z) => high(x, z) - 0.08, foot, true), undefined, { tint: SIDE, pick: true });
  }
}

// ---- the sea and the table ------------------------------------------------------------------------------------------------------

/** The round table: its half across, and the bench it stands on */
export const TABLE = { r: 112.5, foot: -10 };
/** The sea's boards: how far off the coast each lies lower than the last, and by how much */
const SHELVES = { step: 0.34, off: [3.4, 9.5, 18, 29, 42] };
/** The sea off the level map's own coast, from the shallows down */
export const BLUE = [stain(0.52, 0.85, 0.84), stain(0.34, 0.74, 0.79), stain(0.22, 0.61, 0.73), stain(0.145, 0.49, 0.66), stain(0.1, 0.38, 0.56), stain(0.07, 0.29, 0.46)];

/** The same under a moon */
export const NIGHT = [stain(0.36, 0.46, 0.7), stain(0.27, 0.36, 0.62), stain(0.2, 0.27, 0.53), stain(0.14, 0.2, 0.43), stain(0.1, 0.145, 0.34), stain(0.07, 0.1, 0.26)];

/**
 * The sea round a coast, boards stepping down from it, each lower one a deeper blue, with a chart's lines ruled on them; the framed table under it all; and
 * the panel behind, `sky` its boards. `inland` is how far inland a place lies, less than nothing at sea; `top` how high the sea's uppermost board lies.
 */
export function seaAndTable(shop: ReliefShop, house: HousePaints, wood: Paint, inland: (x: number, z: number) => number, top: number, sky: Omit<PanelLook, "long" | "foot" | "top">, stains = BLUE): Paint {
  const { scene, prefix } = shop, n = SHELVES.off.length;
  const deep = new Lay(115, 115, 2.5, inland), chart = new Sheet(scene, `${prefix}_seaSheet`, SPAN.sea, 1024);
  const shelf = SHELVES.off.map((s) => new Lay(115, 115, 2.5, (x, z, o) => Math.min(deep.at[o] + s, TABLE.r - 0.4 - Math.hypot(x, z))).over(0, 30, 0.08));
  chart.ctx.strokeStyle = "rgba(255,240,200,0.55)"; chart.ctx.lineWidth = 0.17;
  chart.ctx.beginPath();
  for (let k = -3; k <= 3; k++) { chart.ctx.moveTo(k * 36 + 18, -115); chart.ctx.lineTo(k * 36 + 18, 115); chart.ctx.moveTo(-115, k * 36 + 6); chart.ctx.lineTo(115, k * 36 + 6); }
  chart.ctx.stroke();
  const sea = shop.sheeted("sea", chart.done(), SPAN.sea, { rings: 0.42, rough: 0.34, gloss: 0.3, shine: 0.1 }), swell: Cut = { ...cut(0.06, 1.8, [0, 0], 170), sway: 1.2 };
  // (boards, but no one leaves a mark on them)
  sea.floor.kind = GROUND.water;
  shelf.forEach((loops, k) => {
    for (const l of loops) {
      const y = top - SHELVES.step * k, tint = under(stains[k]);
      shop.veneer(sea, l, y, swell, tint);
      shop.edge(sea, l, y + 0.012, 0.4, swell, tint, 0.4);
      shop.put(wood, sawn(l, y, y - SHELVES.step - 0.05), undefined, { tint: stains[k + 1] });
    }
  });
  const bed = top - SHELVES.step * n;
  shop.veneer(sea, circle(TABLE.r), bed, swell, under(stains[n]));

  rimRound(shop, wood, TABLE.r, bed, TABLE.foot);
  workbench(shop, house, TABLE.foot);
  const panel = { foot: bed - 0.6, top: 44 }, arc = { radius: 111, a0: -14 * DEG, a1: 194 * DEG };
  // (a moon is on it once: its ends meet short of where the mirror image would bring a second)
  const past = 360 / 208 - 1, moon = sky.moon?.at, joint = moon === undefined ? undefined : moon > 0.5 ? past - Math.min(0.33, 0.96 - moon) : Math.min(0.31, moon - 0.04);
  backdrop(shop, house, boardSky(scene, `${prefix}_panel`, { long: arc.radius * (arc.a1 - arc.a0), ...panel, ...sky }), { ...arc, y0: panel.foot, y1: panel.top, round: true, joint });
  return sea;
}

/** The compass let into the sea, brass, at a place `r` m across the half */
export function seaRose(shop: ReliefShop, x: number, z: number, r: number, top: number): void {
  const brass = shop.paint("compass", rgb(0.94, 0.66, 0.24), { rough: 0.45, metal: 0.45, glow: 0.05 }), shade = shop.paint("compassDark", rgb(0.5, 0.29, 0.07), { rough: 0.5, metal: 0.4, glow: 0.02 });
  compass(shop, brass, shade, x, z, r, top + 0.04);
}

/** Ships under sail: where each is, how far down in the water, how long, its bow toward (radians round from x) and its sails' colour */
export function fleet(shop: ReliefShop, wood: Paint, satin: Paint, top: number, ships: Array<[x: number, z: number, low: number, long: number, way: number, sail: Color3]>): void {
  for (const [x, z, low, long, way, sail] of ships) ship(shop, wood, satin, x, top - low, z, long, way, sail);
}

/** Makes the set's meshes. The panel is lit from inside itself: its own shade would lie over the whole back shore, the lamp standing so low behind it */
export function finishSet(shop: ReliefShop, house: HousePaints): void {
  const dir = shop.scene.getLightByName("dir")?.getShadowGenerator() as ShadowGenerator | null | undefined, stands = new Set<unknown>([house.ply.mat, house.maple.mat]);
  for (const mesh of shop.finish()) if (stands.has(mesh.material)) dir?.removeShadowCaster(mesh, false);
}

/** What a level's own pieces are cut from (relief/levels/<map key>.ts): the sets' woods over again, so that the card has nothing new to build for them. `shop.finish()` makes them. */
export function levelShop(scene: Scene, prefix: string): { shop: ReliefShop; wood: Paint; satin: Paint } {
  const shop = new ReliefShop(scene, prefix);
  return { shop, wood: shop.stained("stain", 0.5, 0.55), satin: shop.stained("satin", 0.14, 0.55, 0.4) };
}

// ---- standing on it --------------------------------------------------------------------------------------------------------------

/** Where a thing stands on ground that rolls */
export interface Footing {
  /** The lowest the ground lies under a foot `r` m across the half: where a wide thing stands, a little of its uphill side sunk */
  low(x: number, z: number, r?: number): number;
  /** The highest under it */
  high(x: number, z: number, r: number): number;
  /** Lays a round floor of boards level into the slope, for a thing `r` m across the half; how high its top is */
  floor(x: number, z: number, r: number, seed: number): number;
}
export function footing(shop: ReliefShop, wood: Paint, height: HeightField): Footing {
  const low = (x: number, z: number, r = 0): number => { let y = height(x, z); for (let k = 0; k < 8 && r > 0; k++) y = Math.min(y, height(x + Math.cos(k * 45 * DEG) * r, z + Math.sin(k * 45 * DEG) * r)); return y; };
  const high = (x: number, z: number, r: number): number => { let y = -9; for (let k = 0; k < 12; k++) y = Math.max(y, height(x + Math.cos(k * 30 * DEG) * r, z + Math.sin(k * 30 * DEG) * r)); return y; };
  const floor = (x: number, z: number, r: number, seed: number): number => {
    const y = high(x, z, r);
    sawnBoard(shop, wood, sawnRound(x, z, r + 0.45, 0.05, seed), y + 0.16, y + 0.3 - low(x, z, r + 0.4), stain(0.88, 0.68, 0.42));
    return y + 0.16;
  };
  return { low, high, floor };
}
