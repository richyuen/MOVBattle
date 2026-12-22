// Fantasy Good, Turned wood: "the pearly gates". Heaven is an open ivory jewellery box standing on a heap of cotton-wool clouds on the
// workbench. Its floor is softly quilted ivory satin, the four sunken wells are its velvet-lined compartments (a gold
// jewellery tree hung with pearls and rings in each of the two tree wells, a cut-glass perfume bottle in the obelisk well, a giant ring and a
// coiled pearl necklace in the open well), the ring rolls along its edge fill the notches, and the two gate towers are pearly gates: ivory
// arches strung with pearls, crowned by a big pearl and a gold halo. Turquoise water spills over each gate, runs across the satin in
// gold-piped channels and steps down stacks of gold coins into the compartments; at the front two streams pour over the box's lip into the
// clouds. A painted sky behind.
// Layout (kept): the wells, the gates, the stepped edge's notches and the rear jog come from map/tabs/fantasy_good.ts; every collider
// gets a prop of its size; the deck is flat at 0.
import { Vector3, type Scene } from "@babylonjs/core";
import { DynamicTexture, Texture } from "@babylonjs/core";
import type { MapDesign } from "../../kit";
import { tube } from "../../../../units/redesign/wood/shop";
import {
  DEG, Profile, SetShop, at, backdrop, ballGeo, block, box, cap, cutout, hash, housePaints, paintBackdrop, plyWall, rgb, room,
  turn, workbench, type Geo, type HousePaints, type Paint, type Pt, type RoomLook,
} from "../set";

// ---- the old builder's numbers --------------------------------------------------------------------------------------
type Pit = { x0: number; x1: number; z0: number; z1: number; kind: "tree" | "obelisk" | "open" };
const PITS: Pit[] = [
  { x0: -27, x1: -6, z0: -31, z1: -6, kind: "tree" },
  { x0: 6, x1: 27, z0: -31, z1: -6, kind: "open" },
  { x0: -27, x1: -6, z0: 6, z1: 31, kind: "tree" },
  { x0: 6, x1: 27, z0: 6, z1: 31, kind: "obelisk" },
];
const PIT_DEPTH = 10;
const inPit = (x: number, z: number, pad = 0) => PITS.some((p) => x > p.x0 - pad && x < p.x1 + pad && z > p.z0 - pad && z < p.z1 + pad);
const GATES = [{ x: -40, z: 30 }, { x: 40, z: -30 }];
const GD = 7, GH = 24, GHC = 27;

// ---- the set's own numbers ------------------------------------------------------------------------------------------
const BENCH_Y = -22;
/** The box's inside (the satin floor), its wall thickness and height above the floor, its bottom */
const BX = 63, BZ = 42, WALL = 1.4, LIP = 1.4, BOTTOM = -11;
/** Where the two front streams leave through the lip */
const SPILL_X = [-17, 17];

const LOOK: RoomLook = {
  wallTop: rgb(0.3, 0.6, 0.95),
  wallLow: rgb(0.62, 0.82, 1),
  lamp: rgb(1.0, 0.95, 0.85),
  lampPower: 1.2,
  fill: rgb(0.9, 0.97, 1.1),
  fillGround: rgb(0.5, 0.42, 0.34),
  fillPower: 0.6,
  haze: 6,
};

interface Paints extends HousePaints {
  satin: Paint; velvet: Paint; velvetDeep: Paint; gold: Paint; pearl: Paint; ivory: Paint; cotton: Paint; cottonShade: Paint;
  water: Paint; fall: Paint; foam: Paint; glass: Paint; perfume: Paint; gem: Paint; ink: Paint; roll: Paint;
}

/** Quilted satin: soft pillowed diamonds with stitched seams and a gold button at every crossing (a 4 m tile, 2 m diamonds); `soft`: the same
 * quilting barely pressed in, its buttons covered in the satin, for the floor the armies fight on */
function quiltTexture(scene: Scene, name: string, soft = false): DynamicTexture {
  const S = 512, h = S / 4;
  const tex = new DynamicTexture(name, { width: S, height: S }, scene, true);
  const c = tex.getContext() as CanvasRenderingContext2D;
  c.fillStyle = soft ? "#ececec" : "#c8c8c8";
  c.fillRect(0, 0, S, S);
  const diamond = (x: number, y: number, k: number) => { c.beginPath(); c.moveTo(x, y - k); c.lineTo(x + k, y); c.lineTo(x, y + k); c.lineTo(x - k, y); c.closePath(); };
  for (let j = -1; j <= 4; j++) for (let i = -1; i <= 2; i++) {
    const x = i * 2 * h + (j % 2 ? 0 : h), y = j * h;
    const g = c.createRadialGradient(x - h * 0.25, y - h * 0.3, 0, x, y, h);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.55, soft ? "#fcfcfc" : "#f2f2f2");
    g.addColorStop(1, soft ? "#e6e6e6" : "#a8a8a8");
    diamond(x, y, h - 2);
    c.fillStyle = g;
    c.fill();
  }
  // stitches along the seams
  c.strokeStyle = soft ? "rgba(150,125,85,0.16)" : "rgba(120,100,70,0.45)";
  c.lineWidth = 2;
  c.setLineDash([7, 6]);
  // (through the buttons, as the swell between them is: render/surfaces.ts QuiltPlugin)
  for (let k = -4; k <= 8; k += 2) {
    c.beginPath(); c.moveTo(k * h, 0); c.lineTo(k * h + S, S); c.stroke();
    c.beginPath(); c.moveTo(k * h, 0); c.lineTo(k * h - S, S); c.stroke();
  }
  c.setLineDash([]);
  // gold buttons at the crossings
  for (let j = -1; j <= 5; j++) for (let i = -1; i <= 4; i++) {
    const x = i * h + (j % 2 ? 0 : 0), y = j * h;
    if ((i + j) % 2) continue;
    const g = c.createRadialGradient(x - 3, y - 3, 1, x, y, 11);
    g.addColorStop(0, soft ? "#ffffff" : "#fff4c0");
    g.addColorStop(0.6, soft ? "#f4e6c4" : "#e0a630");
    g.addColorStop(1, soft ? "#d8c49a" : "#8a5a10");
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.fill();
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 8;
  return tex;
}

function paints(shop: SetShop): Paints {
  const h = housePaints(shop);
  const quilt = quiltTexture(shop.scene, "fgWood_quilt"), softQuilt = quiltTexture(shop.scene, "fgWood_quiltSoft", true);
  return {
    ...h,
    satin: shop.paint("satin", rgb(0.93, 0.82, 0.66), { rough: 0.5, texture: softQuilt, tile: 6, glow: 0.06, quilt: "satin" }),
    velvet: shop.paint("velvet", rgb(0.08, 0.6, 0.6), { rough: 1, texture: h.felt, tile: 3, glow: 0.08 }),
    velvetDeep: shop.paint("velvetDeep", rgb(0.03, 0.27, 0.31), { rough: 1, texture: quilt, tile: 3, glow: 0.06, quilt: "velvet" }),
    roll: shop.paint("ringRoll", rgb(0.1, 0.55, 0.56), { rough: 1, texture: h.felt, tile: 2, glow: 0.08 }),
    gold: shop.paint("gold", rgb(1, 0.76, 0.28), { rough: 0.25, metal: 0.6, glow: 0.1 }),
    pearl: shop.paint("pearl", rgb(0.98, 0.95, 0.92), { rough: 0.12, metal: 0.05, glow: 0.12 }),
    ivory: shop.paint("ivory", rgb(0.97, 0.95, 0.9), { rough: 0.35, glow: 0.08 }),
    cotton: shop.paint("cotton", rgb(0.98, 0.99, 1), { rough: 1, texture: h.felt, tile: 5, glow: 0.14 }),
    cottonShade: shop.paint("cottonShade", rgb(0.82, 0.88, 0.98), { rough: 1, texture: h.felt, tile: 5, glow: 0.12 }),
    water: shop.paint("water", rgb(0.08, 0.74, 0.86), { rough: 0.05, glow: 0.18, alpha: 0.88, wet: "water" }),
    fall: shop.paint("fall", rgb(0.12, 0.72, 0.92), { rough: 0.05, glow: 0.35, wet: "water" }),
    foam: shop.paint("foam", rgb(0.95, 0.99, 1), { rough: 0.3, glow: 0.3 }),
    glass: shop.paint("glass", rgb(0.8, 0.6, 0.95), { rough: 0.04, metal: 0.15, glow: 0.22 }),
    perfume: shop.paint("perfume", rgb(0.95, 0.7, 0.85), { rough: 0.1, glow: 0.35 }),
    gem: shop.paint("gem", rgb(0.25, 0.88, 0.85), { rough: 0.04, metal: 0.2, glow: 0.4 }),
    ink: shop.paint("ink", rgb(0.1, 0.07, 0.05), { rough: 0.4, glow: 0 }),
  };
}

// ---- helpers ----------------------------------------------------------------------------------------------------------

/** A closed ring (torus) of radius R, tube r, standing in the plane spanned by its local x and y */
function torusGeo(R: number, r: number, seg = 28, tseg = 8): Geo {
  const path = Array.from({ length: seg + 1 }, (_, j) => { const a = (j / seg) * Math.PI * 2; return new Vector3(Math.cos(a) * R, Math.sin(a) * R, 0); });
  return tube(path, () => r, tseg);
}

/** Pearls strung along a path, `gap` apart */
function pearls(shop: SetShop, p: Paints, path: Vector3[], r: number, gap: number, seg = 10): void {
  let carry = 0;
  for (let k = 0; k < path.length - 1; k++) {
    const a = path[k], b = path[k + 1], l = Vector3.Distance(a, b);
    let t = carry;
    while (t <= l) { const q = Vector3.Lerp(a, b, t / l); shop.put(p.pearl, ballGeo(r, seg), at(q.x, q.y, q.z)); t += gap; }
    carry = t - l;
  }
}

/** A sagging strand from a to b */
function strand(a: Vector3, b: Vector3, sag: number, n = 12): Vector3[] {
  return Array.from({ length: n + 1 }, (_, j) => { const t = j / n, q = Vector3.Lerp(a, b, t); q.y -= Math.sin(t * Math.PI) * sag; return q; });
}

/** A gold ring with a cut gem: ring radius R standing upright, facing yaw */
function giantRing(shop: SetShop, p: Paints, x: number, y: number, z: number, R: number, yaw: number): void {
  shop.put(p.gold, torusGeo(R, R * 0.12, 32, 10), at(x, y + R * 1.12, z, yaw));
  const gr = R * 0.42;
  shop.put(p.gold, turn(new Profile([[0, gr * 0.5], [gr * 0.5, gr * 0.9], [gr * 0.7, gr * 0.95]]), 12, 1), at(x, y + R * 2.15, z, yaw));
  shop.put(p.gem, turn(new Profile([[0, 0], [gr * 0.9, gr], [gr * 1.25, gr * 0.62], [gr * 1.27, 0]]), 8, 1), at(x, y + R * 2.15 + gr * 0.4, z, yaw + 0.3));
}

/** A gold jewellery stand shaped like a tree, hung with pearl drops, rings and draped strands */
function jewelTree(shop: SetShop, p: Paints, x: number, y0: number, z: number, h: number, seed: number): void {
  shop.put(p.gold, turn(new Profile([[0, h * 0.16], [h * 0.02, h * 0.17], [h * 0.05, h * 0.1], [h * 0.1, h * 0.035]]), 24, 2), at(x, y0, z));
  shop.put(p.gold, turn(new Profile([[0, h * 0.035], [h * 0.5, h * 0.028], [h * 0.92, h * 0.018]]), 12, 1), at(x, y0 + h * 0.08, z));
  shop.put(p.pearl, ballGeo(h * 0.06, 16), at(x, y0 + h * 0.98, z));
  const tips: Vector3[] = [];
  const n = 7;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + hash(seed, k) * 0.5, fy = 0.5 + (k % 3) * 0.14 + hash(seed, k + 9) * 0.06;
    const L = h * (0.26 - (k % 3) * 0.04), y = y0 + h * fy;
    const ca = Math.cos(a), sa = Math.sin(a);
    const pts = [new Vector3(x, y, z), new Vector3(x + ca * L * 0.45, y + L * 0.12, z + sa * L * 0.45), new Vector3(x + ca * L * 0.85, y + L * 0.08, z + sa * L * 0.85), new Vector3(x + ca * L, y + L * 0.3, z + sa * L)];
    shop.put(p.gold, tube(pts, (t) => h * (0.016 - t * 0.008), 7, 3));
    const tip = pts[3];
    tips.push(tip);
    shop.put(p.pearl, ballGeo(h * 0.03, 10), at(tip.x, tip.y + h * 0.02, tip.z));
    // a ring hanging under the branch, or a pearl drop
    const hx = pts[2].x, hz = pts[2].z, hy = pts[2].y;
    shop.put(p.gold, box(0.06, h * 0.06, 0.06), at(hx, hy - h * 0.06, hz));
    if (k % 2) shop.put(p.gold, torusGeo(h * 0.035, h * 0.008, 18, 6), at(hx, hy - h * 0.06 - h * 0.035, hz, a));
    else shop.put(p.pearl, ballGeo(h * 0.025, 10), at(hx, hy - h * 0.085, hz, 0, 1, 1.3, 1));
  }
  for (let k = 0; k < n; k++) if (k % 2 === 0) pearls(shop, p, strand(tips[k], tips[(k + 2) % n], h * 0.12, 10), h * 0.011, h * 0.03, 8);
}

/** A ring roll: velvet rolls packed side by side over a rectangle, with gold rings standing in the slots between them */
function ringRolls(shop: SetShop, p: Paints, x0: number, x1: number, z0: number, z1: number, seed: number): void {
  const alongX = x1 - x0 >= z1 - z0, len = alongX ? x1 - x0 : z1 - z0, across = alongX ? z1 - z0 : x1 - x0;
  const n = Math.max(1, Math.round(across / 1.1)), r = across / n / 2;
  const ry = alongX ? 0 : Math.PI / 2;
  for (let i = 0; i < n; i++) {
    const off = -across / 2 + r * (2 * i + 1);
    const cx = alongX ? (x0 + x1) / 2 : x0 + across / 2 + off, cz = alongX ? z0 + across / 2 + off : (z0 + z1) / 2;
    // a roll is a turned bolster lying along its run
    const g = turn(new Profile([[-len / 2, r * 0.7], [-len / 2 + r * 0.3, r * 0.98], [len / 2 - r * 0.3, r * 0.98], [len / 2, r * 0.7]]), 12, 1);
    shop.put(p.roll, g, at(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2).multiply(at(cx, r, cz, ry)));
    if (i === n - 1) continue;
    // rings in the slot after this roll
    for (let s = -len / 2 + 1.4 + hash(seed, i) * 1.5; s < len / 2 - 1; s += 2.6 + hash(seed + s, i) * 1.6) {
      const rx = alongX ? x0 + len / 2 + s : x0 + across / 2 + off + r, rz = alongX ? z0 + across / 2 + off + r : z0 + len / 2 + s;
      const R = Math.min(0.75, r * 0.95);
      shop.put(p.gold, torusGeo(R, R * 0.16, 20, 6), at(rx, r * 0.9, rz, ry + Math.PI / 2));
      if (hash(seed + i, s) > 0.4) shop.put(hash(seed, s + i) > 0.5 ? p.gem : p.pearl, ballGeo(R * 0.38, 8), at(rx, r * 0.9 + R * 1.18, rz));
    }
  }
}

/** A heap of cotton-wool puffs */
function puff(shop: SetShop, p: Paints, x: number, y: number, z: number, r: number, seed: number): void {
  shop.put(p.cotton, ballGeo(r, 14), at(x, y, z, hash(seed, 1) * 3, 1, 0.62, 1));
  for (let k = 0; k < 3; k++) {
    const a = hash(seed, k + 2) * Math.PI * 2, rr = r * (0.45 + hash(seed, k + 6) * 0.25);
    shop.put(k === 2 ? p.cottonShade : p.cotton, ballGeo(rr, 12), at(x + Math.cos(a) * r * 0.75, y + r * 0.1 + (k === 2 ? -r * 0.2 : r * 0.2), z + Math.sin(a) * r * 0.75, 0, 1, 0.7, 1));
  }
}

/** The floor's pieces: x bands split at the wells' edges, each band's z runs outside every well */
function floorPieces(): Array<[number, number, number, number]> {
  const xs = [...new Set([-BX, BX, ...PITS.flatMap((p) => [p.x0, p.x1])])].sort((a, b) => a - b);
  const out: Array<[number, number, number, number]> = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i], x1 = xs[i + 1], mid = (x0 + x1) / 2;
    const cuts = PITS.filter((p) => p.x0 < mid && p.x1 > mid).map((p) => [p.z0, p.z1]).sort((a, b) => a[0] - b[0]);
    let z = -BZ;
    for (const [a, b] of cuts) { if (a > z) out.push([x0, x1, z, a]); z = Math.max(z, b); }
    if (z < BZ) out.push([x0, x1, z, BZ]);
  }
  return out;
}

const rect = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// ---- the design -------------------------------------------------------------------------------------------------------
const design: MapDesign = {
  build({ scene, layout }) {
    const shop = new SetShop(scene, "fgWood");
    const p = paints(shop);
    // velvet and cotton are matt (the house gloss would put a lamp glint on them)
    p.satin.mat.roughness = 0.7;
    for (const soft of [p.velvet, p.velvetDeep, p.roll, p.cotton, p.cottonShade]) soft.mat.roughness = 0.9;
    const undo = room(shop, LOOK);

    // ---- the room: a bright painted sky with cloud banks and sun rays, the bench
    const painting = paintBackdrop(scene, "fgWood_backdropTex", {
      skyTop: "#3d9de8", skyLow: "#cdeeff", cloud: "#ffffff", clouds: 9, hills: ["#b9dcfa", "#e3f2ff"],
    });
    {
      const c = painting.getContext() as CanvasRenderingContext2D;
      const W = 2048, H = 512;
      c.save();
      for (let k = 0; k < 14; k++) {
        const a = -Math.PI / 2 + (k - 6.5) * 0.17;
        c.fillStyle = `rgba(255,236,170,${k % 2 ? 0.1 : 0.16})`;
        c.beginPath();
        c.moveTo(W * 0.5, -H * 0.3);
        c.lineTo(W * 0.5 + Math.cos(a - 0.05) * H * 2, -H * 0.3 - Math.sin(a - 0.05) * -H * 2);
        c.lineTo(W * 0.5 + Math.cos(a + 0.05) * H * 2, -H * 0.3 - Math.sin(a + 0.05) * -H * 2);
        c.closePath();
        c.fill();
      }
      c.restore();
      painting.update();
    }
    backdrop(shop, p, painting, { radius: 124, a0: -16 * DEG, a1: 196 * DEG, y0: BENCH_Y, y1: 60 });
    workbench(shop, p, BENCH_Y);

    // ---- the satin floor, the compartments' velvet
    for (const [x0, x1, z0, z1] of floorPieces()) shop.put(p.satin, cap(rect(x0, x1, z0, z1), 0), undefined, { pick: true });
    for (const w of PITS) {
      shop.put(p.velvetDeep, cap(rect(w.x0, w.x1, w.z0, w.z1), -PIT_DEPTH), undefined, { pick: true });
      shop.put(p.velvet, plyWall(rect(w.x0, w.x1, w.z0, w.z1), 0, -PIT_DEPTH, { inward: true, ply: 99 }));
      // gold piping cord round the compartment's mouth
      const o = 0.22, y = 0.2;
      const loop = [[w.x0 - o, w.z0 - o], [w.x1 + o, w.z0 - o], [w.x1 + o, w.z1 + o], [w.x0 - o, w.z1 + o], [w.x0 - o, w.z0 - o]].map(([x, z]) => new Vector3(x, y, z));
      for (let k = 0; k < 4; k++) shop.put(p.gold, tube([loop[k], loop[k + 1]], () => 0.2, 6));
    }

    // ---- the box: ivory walls with gold mouldings, the lip's plies inside, ball feet on the clouds
    {
      const T = WALL, top = LIP;
      const wallBox = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => shop.put(p.ivory, box(x1 - x0, y1 - y0, z1 - z0), at((x0 + x1) / 2, y0, (z0 + z1) / 2));
      // the front wall has two low spill notches where the streams leave
      const gaps = SPILL_X.map((x) => [x - 1.8, x + 1.8]);
      let xa = -BX - T;
      for (const [g0, g1] of gaps) { wallBox(xa, g0, -BZ - T, -BZ, BOTTOM, top); wallBox(g0, g1, -BZ - T, -BZ, BOTTOM, -0.05); xa = g1; }
      wallBox(xa, BX + T, -BZ - T, -BZ, BOTTOM, top);
      wallBox(-BX - T, BX + T, BZ, BZ + T, BOTTOM, top);
      wallBox(-BX - T, -BX, -BZ, BZ, BOTTOM, top);
      wallBox(BX, BX + T, -BZ, BZ, BOTTOM, top);
      wallBox(-BX - T, BX + T, -BZ - T, BZ + T, BOTTOM - 0.6, BOTTOM);
      // plies on the lip's inner face and its cut top
      shop.put(p.ply, plyWall(rect(-BX, BX, -BZ, BZ), top, 0, { inward: true, ply: 0.45 }));
      // gold mouldings: a rounded cord along the top, a band at the base, a fine line between
      const cord = (y: number, r: number, o: number) => {
        const c = [[-BX - T - o, -BZ - T - o], [BX + T + o, -BZ - T - o], [BX + T + o, BZ + T + o], [-BX - T - o, BZ + T + o], [-BX - T - o, -BZ - T - o]].map(([x, z]) => new Vector3(x, y, z));
        for (let k = 0; k < 4; k++) shop.put(p.gold, tube([c[k], c[k + 1]], () => r, 8));
      };
      cord(top - 0.1, 0.32, 0);
      cord(BOTTOM + 0.3, 0.5, 0.1);
      cord(-4.5, 0.14, 0);
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const cx = x * (BX + T), cz = z * (BZ + T);
        shop.put(p.gold, turn(new Profile([[0, 1.1], [0.6, 1.2], [1.2, 0.8], [BOTTOM * -1 + top - 1, 0.75], [BOTTOM * -1 + top - 0.4, 1.15], [BOTTOM * -1 + top + 0.2, 0.9]]), 16, 2), at(cx, BOTTOM - 0.6, cz));
        shop.put(p.pearl, ballGeo(1.1, 16), at(cx, top + 1.2, cz));
        // ball feet
        shop.put(p.gold, ballGeo(2.4, 16), at(cx * 0.97, BOTTOM - 2.6, cz * 0.96, 0, 1, 0.85, 1));
      }
      // the clasp on the front, with a keyhole; hinges on the back
      block(shop, p.gold, 0, -6, -BZ - T - 0.25, 6, 7.6, 0.5);
      shop.put(p.gold, turn(new Profile([[0, 1.2], [0.4, 1.3], [0.6, 0.9]]), 16, 1), at(0, 0, 0, 0, 1, 1, 1, -Math.PI / 2).multiply(at(0, -2.2, -BZ - T - 0.5)));
      shop.put(p.ink, ballGeo(0.45, 10), at(0, -2.0, -BZ - T - 0.75, 0, 1, 1, 0.4));
      shop.put(p.ink, box(0.4, 1.1, 0.2), at(0, -3.2, -BZ - T - 0.65));
      for (const x of [-34, 34]) shop.put(p.gold, turn(new Profile([[-4, 0.8], [4, 0.8]]), 14, 1), at(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2).multiply(at(x, top + 0.3, BZ + T + 0.3)));
    }

    // ---- cotton-wool clouds heaped round the box on the bench
    for (const [ring, n, gap, rise] of [[0, 52, 4, 1], [1, 40, 14, 0.4]] as const) {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + hash(k, 701 + ring) * 0.1;
        const ex = Math.cos(a), ez = Math.sin(a);
        const s = Math.min((BX + gap) / Math.abs(ex || 1e-6), (BZ + gap) / Math.abs(ez || 1e-6));
        const r = 8 + hash(k, 702 + ring) * 6, out = hash(k, 703 + ring) * 5;
        puff(shop, p, ex * (s + out), BENCH_Y + r * (0.35 + rise * 0.5) + rise * 4, ez * (s + out), r, k + ring * 100);
      }
    }

    // ---- the cameo let into the middle of the floor: a gold ring, an ivory disc, a satin star (flush; units walk over it)
    {
      const disc = (r: number, n = 48): Pt[] => Array.from({ length: n }, (_, j) => [Math.cos((j / n) * Math.PI * 2) * r, Math.sin((j / n) * Math.PI * 2) * r]);
      shop.put(p.gold, cap(disc(4.6), 0.02));
      shop.put(p.pearl, cap(disc(4.0), 0.035));
      const star: Pt[] = [];
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, r = k % 2 ? 1.2 : 3.4; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
      // the star in champagne satin: in gold it was the loudest thing under the middle of the fight
      shop.put(p.sand, cap(star, 0.05));
    }

    // ---- the compartments' treasures
    const water = (x0: number, x1: number, z0: number, z1: number, y: number) => shop.put(p.water, box(x1 - x0, 0.12, z1 - z0), at((x0 + x1) / 2, y - 0.06, (z0 + z1) / 2));
    const fallX = (x: number, z: number, w: number, y0: number, y1: number) => shop.put(p.fall, box(0.16, y1 - y0, w), at(x, y0, z));
    const fallZ = (x: number, z: number, w: number, y0: number, y1: number) => shop.put(p.fall, box(w, y1 - y0, 0.16), at(x, y0, z));
    {
      // back-left: a jewellery tree away from the cascade lane (z 17), a smaller one by the inner corner
      jewelTree(shop, p, -21, -PIT_DEPTH, 26, 19, 1);
      jewelTree(shop, p, -11, -PIT_DEPTH, 10, 15, 2);
      // front-left: two trees
      jewelTree(shop, p, -21.5, -PIT_DEPTH, -24, 20, 3);
      jewelTree(shop, p, -12, -PIT_DEPTH, -12.5, 15, 4);
      // back-right: a cut-glass perfume bottle with a gold collar and a tasselled bulb
      const X = 16.5, Z = 18.5;
      const Y = -PIT_DEPTH;
      shop.put(p.glass, turn(new Profile([[0, 3], [0.7, 5.6], [4, 7.3], [7.6, 6.6], [10.2, 3.2], [11.6, 1.7]]), 12, 2), at(X, Y, Z, 15 * DEG));
      shop.put(p.gold, turn(new Profile([[0, 7.2], [0.5, 7.45], [1.1, 7.4]]), 24, 1), at(X, Y + 3.4, Z));
      shop.put(p.gold, turn(new Profile([[0, 1.9], [0.4, 2.3], [1.6, 2.3], [2.1, 1.6]]), 16, 1), at(X, Y + 11.4, Z));
      shop.put(p.glass, turn(new Profile([[0, 1.1], [1.6, 2.6], [3.6, 2.7], [7.4, 0]]), 8, 2), at(X, Y + 13.4, Z, 22.5 * DEG));
      shop.put(p.gold, tube([new Vector3(X + 2.2, Y + 12.4, Z), new Vector3(X + 4.6, Y + 13.2, Z - 0.4), new Vector3(X + 6.6, Y + 11.8, Z - 0.8)], () => 0.2, 6, 3));
      shop.put(p.gold, ballGeo(1.5, 14), at(X + 7.2, Y + 10.4, Z - 1, 0, 1, 1.2, 1));
      for (let k = 0; k < 6; k++) shop.put(p.gold, box(0.12, 2.4, 0.12), at(X + 7.2 + Math.cos(k) * 0.4, Y + 7.4, Z - 1 + Math.sin(k) * 0.4));
      // front-right: a giant ring leaning on the back wall, a pearl necklace coiled on the velvet
      giantRing(shop, p, 17, -PIT_DEPTH, -25.5, 5, 0);
      const coil: Vector3[] = [];
      for (let j = 0; j <= 70; j++) { const a = j * 0.32, r = 1.2 + j * 0.075; coil.push(new Vector3(12.5 + Math.cos(a) * r, -PIT_DEPTH + 0.55, -21 + Math.sin(a) * r)); }
      pearls(shop, p, coil, 0.5, 1.0, 10);
    }

    // ---- the pearly gates
    for (const g of GATES) {
      const field = -Math.sign(g.z), well = -Math.sign(g.x);
      const L = (u: number, y: number, v: number) => new Vector3(g.x + u, y, g.z + v);
      const put = (paint: Paint, geo: Geo, u: number, y: number, v: number, ry = 0) => shop.put(paint, geo, at(g.x + u, y, g.z + v, ry));
      // piers with gold bands and pearl strings up both faces
      for (const s of [-1, 1]) {
        for (const uc of [s * 4.2, s * 9]) {
          block(shop, p.ivory, g.x + uc, 0, g.z, 2, GH, GD);
          for (const y of [0.3, 8, GH]) put(p.gold, box(2.4, 0.5, GD + 0.4), uc, y - 0.25, 0);
          for (const v of [-GD / 2 - 0.45, GD / 2 + 0.45]) pearls(shop, p, [L(uc, 1.4, v), L(uc, GH - 0.8, v)], 0.42, 0.95, 10);
        }
        // stepped buttress
        block(shop, p.ivory, g.x + s * 10.75, 0, g.z, 1.5, 16, GD + 1);
        put(p.gold, box(1.8, 0.4, GD + 1.3), s * 10.75, 15.8, 0);
        block(shop, p.ivory, g.x + s * 12, 0, g.z, 1, 8, GD + 2);
        put(p.gold, box(1.3, 0.4, GD + 2.3), s * 12, 7.8, 0);
        put(p.pearl, ballGeo(0.8, 12), s * 10.75, 16.9, 0);
        put(p.pearl, ballGeo(0.6, 12), s * 12, 8.7, 0);
        // pearl finials on the outer piers: three pearls on a gold cup
        put(p.gold, turn(new Profile([[0, 0.6], [0.5, 1.2], [0.9, 1.3]]), 14, 1), s * 9, GH + 0.25, 0);
        put(p.pearl, ballGeo(1.5, 16), s * 9, GH + 2.5, 0);
        put(p.pearl, ballGeo(1.05, 14), s * 9, GH + 4.9, 0);
        put(p.pearl, ballGeo(0.7, 12), s * 9, GH + 6.5, 0);
      }
      // the arches: ivory spandrels over each bay, pearls round every opening on both faces
      const bay = (u0: number, u1: number, spring: number, top: number) => {
        const r = (u1 - u0) / 2, c = (u0 + u1) / 2;
        const o: Pt[] = [[u0, top], [u0, spring]];
        for (let j = 1; j < 16; j++) { const a = Math.PI - (j / 16) * Math.PI; o.push([c + Math.cos(a) * r, spring + Math.sin(a) * r]); }
        o.push([u1, spring], [u1, top]);
        shop.put(p.ivory, cutout(o, GD), at(g.x, 0, g.z));
        for (const v of [-GD / 2 - 0.4, GD / 2 + 0.4]) {
          const arc = Array.from({ length: 17 }, (_, j) => { const a = Math.PI * j / 16; return L(c + Math.cos(a) * (r + 0.35), spring + Math.sin(a) * (r + 0.35), v); });
          pearls(shop, p, [L(u0 - 0.35, 0.8, v), ...arc.reverse().slice(0, 1).map(() => L(u0 - 0.35, spring, v))], 0.4, 0.9, 10);
          pearls(shop, p, [L(u1 + 0.35, 0.8, v), L(u1 + 0.35, spring, v)], 0.4, 0.9, 10);
          pearls(shop, p, Array.from({ length: 17 }, (_, j) => { const a = Math.PI - Math.PI * j / 16; return L(c + Math.cos(a) * (r + 0.4), spring + Math.sin(a) * (r + 0.4), v); }), 0.5, 1.0, 10);
          shop.put(p.gold, tube(Array.from({ length: 17 }, (_, j) => { const a = Math.PI * j / 16; return L(c + Math.cos(a) * (r + 1.05), spring + Math.sin(a) * (r + 1.05), v * 0.98); }), () => 0.22, 6));
        }
      };
      bay(-3.2, 3.2, 15, GHC);
      bay(5.2, 8, 10, GH);
      bay(-8, -5.2, 10, GH);
      put(p.gold, box(10.8, 0.5, GD + 0.4), 0, GHC - 0.2, 0);
      // pearls along every top edge
      for (const v of [-GD / 2 + 0.3, GD / 2 - 0.3]) {
        pearls(shop, p, [L(-9.8, GH + 0.75, v), L(-5.3, GH + 0.75, v)], 0.65, 1.4, 10);
        pearls(shop, p, [L(5.3, GH + 0.75, v), L(9.8, GH + 0.75, v)], 0.65, 1.4, 10);
        pearls(shop, p, [L(-5.1, GHC + 0.75, v), L(5.1, GHC + 0.75, v)], 0.65, 1.27, 10);
      }
      // the crown: a big pearl on a gold cup under a gold halo held up on a rod
      put(p.gold, turn(new Profile([[0, 1], [0.8, 2.2], [1.3, 2.4]]), 18, 1), 0, GHC + 0.25, 0);
      put(p.pearl, ballGeo(2.6, 20), 0, GHC + 3.9, 0);
      put(p.gold, turn(new Profile([[0, 0.16], [5.4, 0.16]]), 8, 1), 0, GHC + 6, 0);
      shop.put(p.gold, torusGeo(3.2, 0.34, 36, 10), at(0, 0, 0, 0, 1, 1, 1, Math.PI / 2 - 0.25).multiply(at(g.x, GHC + 11.2, g.z)));
      // water: a turquoise channel along the top of the well-side half, curtains down the end, a sheet down the buttress into the deck channel
      put(p.water, box(8.6, 0.3, 3), well * 9, GH + 1.3, 0);
      for (const e of [-1.6, 1.6]) put(p.foam, box(8.6, 0.4, 0.3), well * 9, GH + 1.3, e);
      put(p.fall, box(0.35, GH + 1.6, 3), well * 13.1, 0, 0);
      put(p.foam, box(0.7, 0.45, 3.4), well * 13.1, GH + 1.4, 0);
      for (const v of field < 0 ? [-1] : [1, -1]) {
        put(p.fall, box(3, GH, 0.3), well * 11.8, 0, v * (GD / 2 + 1.25));
        put(p.foam, box(3.4, 0.45, 0.7), well * 11.8, GH - 0.2, v * (GD / 2 + 1.2));
        put(p.foam, box(3.6, 0.2, 1.1), well * 11.8, 0.02, v * (GD / 2 + 1.5));
      }
    }

    // ---- the streams: gold-piped channels across the satin, then down stacks of gold coins into a compartment
    const channel = (x0: number, z0: number, x1: number, z1: number, W: number) => {
      const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      shop.put(p.water, box(alongX ? len + W : W, 0.05, alongX ? W : len + W), at(mx, 0.005, mz));
      for (const s of [-1, 1]) {
        const a = alongX ? new Vector3(mx - (len + W) / 2, 0.1, mz + s * (W / 2 + 0.08)) : new Vector3(mx + s * (W / 2 + 0.08), 0.1, mz - (len + W) / 2);
        const b = alongX ? new Vector3(mx + (len + W) / 2, 0.1, mz + s * (W / 2 + 0.08)) : new Vector3(mx + s * (W / 2 + 0.08), 0.1, mz + (len + W) / 2);
        shop.put(p.gold, tube([a, b], () => 0.11, 6));
      }
    };
    const coinStack = (x: number, z: number, r: number, top: number, seed: number) => {
      const h = top + PIT_DEPTH;
      const pts: Pt[] = [];
      for (let y = 0; y < h - 0.01; y += 0.42) {
        const wob = (hash(seed, y) - 0.5) * 0.12;
        pts.push([y + 0.04, r * (0.95 + wob)], [y + 0.38, r * (0.97 + wob)]);
      }
      pts.push([h, r]);
      shop.put(p.gold, turn(new Profile(pts), 18, 1), at(x, -PIT_DEPTH, z));
    };
    const steps = (rim: number, dir: number, zc: number) => {
      const Ls = 4, Wd = 5, tops = [-1.5, -4, -6.5, -9];
      let prev = 0;
      tops.forEach((top, i) => {
        const xa = rim + dir * Ls * i, xc = xa + dir * Ls / 2;
        for (const [k, [dx, dz, r]] of ([[-0.9, -1.3, 1.5], [0.8, 0.2, 1.7], [-0.6, 1.5, 1.4], [1, -1.6, 1.2]] as const).entries()) coinStack(xc + dx, zc + dz, r * 1.08, top - 0.1 - k * 0.05, i * 4 + k);
        water(xc - Ls / 2 - 0.3, xc + Ls / 2 + 0.3, zc - Wd / 2 - 0.4, zc + Wd / 2 + 0.4, top + 0.08);
        fallX(xa + dir * 0.1, zc, Wd, top, prev);
        shop.put(p.foam, box(0.35, 0.3, Wd + 0.3), at(xa + dir * 0.15, prev - 0.05, zc));
        shop.put(p.foam, box(0.4, 0.18, Wd + 0.2), at(xa + dir * 0.5, top + 0.05, zc));
        prev = top;
      });
      const xe = rim + dir * Ls * tops.length;
      fallX(xe + dir * 0.1, zc, Wd, -PIT_DEPTH, prev);
      shop.put(p.foam, box(0.5, 0.3, Wd + 0.3), at(xe + dir * 0.15, prev - 0.05, zc));
      water(Math.min(xe, xe + dir * 6), Math.max(xe, xe + dir * 6), zc - Wd / 2 - 1, zc + Wd / 2 + 1, -PIT_DEPTH + 0.12);
      shop.put(p.foam, box(1.2, 0.14, Wd + 1), at(xe + dir * 0.8, -PIT_DEPTH + 0.05, zc));
    };
    channel(-28.2, 25.3, -28.2, 17, 3); channel(-28.2, 17, -27, 17, 3); steps(-27, 1, 17);
    channel(28.2, -25.3, 28.2, -11.5, 3); channel(28.2, -11.5, 27, -11.5, 3); steps(27, -1, -11.5);
    // the front streams: from the front wells' mouths over the lip's spill notch and down the box's face into the clouds
    for (const x of SPILL_X) {
      channel(x, -31.6, x, -BZ - WALL, 2.4);
      shop.put(p.gold, box(3.6, 0.25, 1.4), at(x, -0.3, -BZ - WALL - 0.3));
      fallZ(x, -BZ - WALL - 0.95, 2.6, BENCH_Y + 3, 0.02);
      shop.put(p.foam, box(3, 0.4, 0.6), at(x, -0.1, -BZ - WALL - 0.9));
      puff(shop, p, x, BENCH_Y + 2.5, -BZ - WALL - 4, 5.5, 300 + x);
    }

    // ---- every other collider: ring rolls on the boxes along the edge, a pearl on a gold cup on any round one
    const inGate = (x: number, z: number) => GATES.some((g) => Math.abs(x - g.x) < 13.5 && Math.abs(z - g.z) < 6);
    layout.obstacles.forEach((o, k) => {
      const { x, z } = o.center;
      // colliders the old builder left far out past the deck (z +-100) stand where no one can reach: nothing to draw there
      if (inPit(x, z) || inGate(x, z) || Math.abs(x) > BX || Math.abs(z) > BZ) return;
      if (o.type === "box") {
        let z0 = z - o.halfZ, z1 = z + o.halfZ;
        // rolls on the edge reach on to the box's lip
        if (z1 > 39.5) z1 = BZ;
        if (z0 < -39.5) z0 = -BZ;
        ringRolls(shop, p, x - o.halfX, x + o.halfX, z0, z1, k);
        return;
      }
      const r = o.radius;
      shop.put(p.gold, turn(new Profile([[0, r * 0.9], [r * 0.3, r], [r * 0.6, r * 0.7]]), 16, 1), at(x, 0, z));
      shop.put(p.pearl, ballGeo(r * 0.85, 14), at(x, r * 1.3, z));
    });

    shop.finish();
    return undo;
  },
};
export default design;
