import { TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, roundRect } from "../shop";

// The toy battle tank (kit audit, user 2026-12-18: a toy modern main battle tank in place of the teapot): a chunky nursery-shelf tank turned
// and cut from wood. A long low hull in team enamel with a sloped glacis, walnut tracks running round six brass-hubbed road wheels under
// team side skirts, and a low wide faceted turret with a long oak gun, brass-banded, ending in a brass muzzle brake. The commander stands in
// his open cupola in goggles; smoke dischargers sit on the turret cheeks, a stowage rack at its back, brass headlamps on the nose.
//
// A vehicle rig: the hull hangs on a node of ours under the root, the turret on one under `tankTurretBase` (the game hangs the muzzle there,
// and the battle swings it for the barrel bash: simulationSystem TANK_BASH finds "mbtTurret"). Design units are metres at S = 1; the game's
// muzzle and smoke sockets are moved onto the gun's mouth. The two linked crew rigs draw nothing: the crew are part of the machine.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

const S = 1.3;
const DECK = 1.12;
const GUN_Y = DECK + 0.36;
const GUN_FROM = 0.75, GUN_TO = 4.1;
const MOUTH = V(0, GUN_Y, GUN_TO + 0.28);

/** A side outline in (z, y) laid along the hull: the plate's outline x is -z, its thickness across x */
const side = (pts: Pt[]): Pt[] => pts.map(([z, y]) => [-z, y]);

function hull(w: Workshop, R: TransformNode): void {
  // ---- the hull: a long low team-enamel body, the glacis sloping down to a blunt nose, a sloped back
  const body = side([[-2.0, 0.5], [-2.12, 0.86], [-2.0, DECK], [1.35, DECK], [2.2, 0.82], [2.05, 0.5]]);
  w.put(R, w.team, plate(body, 1.7, 0.07), at(0, 0, 0, 0, Math.PI / 2));
  // a maple deck plate with brass rivet heads, and an engine grille of walnut slats at the back
  w.put(R, w.maple, plate(roundRect(1.5, 2.4, 0.08, 3), 0.03, 0.01), at(0, DECK + 0.015, 0.0, Math.PI / 2));
  for (let j = 0; j < 6; j++) w.put(R, w.walnut, plate(roundRect(1.2, 0.07, 0.02, 2), 0.03, 0.01), at(0, DECK + 0.03, -1.35 - j * 0.11, Math.PI / 2));
  for (const x of [-0.68, 0.68]) for (let j = 0; j < 7; j++) w.ball(R, w.brass, 0.028, x, DECK + 0.035, -1.05 + j * 0.37, 6);
  // the glacis: a brass edge along its top, two brass headlamps on the nose, the driver's hatch with its periscope block
  w.put(R, w.brass, tube([V(-0.85, DECK, 1.35), V(0.85, DECK, 1.35)], k(0.025), 8));
  for (const x of [-0.62, 0.62]) {
    w.put(R, w.ink, turn(new Profile([[-0.02, 0.1], [0.08, 0.1]]), 14, 1), at(x, 1.0, 1.72, Math.PI / 2 - 0.62));
    w.ball(R, w.brass, 0.08, x, 1.03, 1.76, 12);
    w.ball(R, w.ivory, 0.05, x, 1.05, 1.81, 10);
  }
  w.put(R, w.walnut, turn(new Profile([[0, 0.17], [0.05, 0.18], [0.08, 0.14], [0.09, 0]]), 18, 1), at(0, DECK - 0.02, 1.15));
  w.put(R, w.ink, plate(roundRect(0.22, 0.07, 0.02, 2), 0.06, 0.01), at(0, DECK + 0.06, 1.28, -0.2));
  // tow hooks at the nose and the back
  for (const x of [-0.55, 0.55]) {
    w.put(R, w.ink, tube([V(x, 0.62, 2.07), V(x, 0.55, 2.22), V(x, 0.66, 2.24)], k(0.035), 6));
    w.put(R, w.ink, tube([V(x, 0.62, -2.05), V(x, 0.55, -2.2), V(x, 0.66, -2.22)], k(0.035), 6));
  }
  // a team-enamel stripe and a big ivory number on each side
  for (const sx of [-1, 1]) {
    w.put(R, w.ivory, plate(roundRect(0.36, 0.2, 0.05, 2), 0.02, 0.008), at(sx * 0.86, 0.95, -0.3, 0, sx * Math.PI / 2));
    w.put(R, w.ink, plate(roundRect(0.05, 0.14, 0.02, 2), 0.025, 0.008), at(sx * 0.875, 0.95, -0.3 - sx * 0.06, 0, sx * Math.PI / 2));
    w.put(R, w.ink, plate(roundRect(0.05, 0.14, 0.02, 2), 0.025, 0.008), at(sx * 0.875, 0.95, -0.3 + sx * 0.06, 0, sx * Math.PI / 2));
  }
}

function tracks(w: Workshop, R: TransformNode): void {
  for (const sx of [-1, 1]) {
    const x = sx * 1.08;
    // the track loop: a walnut band round the run, cleats across it
    w.put(R, w.walnut, plate(roundRect(4.3, 0.78, 0.38, 6), 0.52, 0.05), at(x, 0.42, 0, 0, Math.PI / 2));
    for (let j = 0; j < 22; j++) {
      const z = -1.95 + j * (3.9 / 21);
      w.put(R, w.ink, plate(roundRect(0.06, 0.03, 0.01, 1), 0.54, 0.008), at(x, 0.825, z, 0, Math.PI / 2));
      w.put(R, w.ink, plate(roundRect(0.06, 0.03, 0.01, 1), 0.54, 0.008), at(x, 0.015, z, 0, Math.PI / 2));
    }
    // six road wheels with brass hubs, a drive sprocket at the back and an idler at the front
    const wheel = new Profile([[-0.06, 0.24], [-0.04, 0.27], [0.04, 0.27], [0.06, 0.24]]);
    for (let j = 0; j < 6; j++) {
      const z = -1.45 + j * 0.58;
      w.put(R, w.maple, turn(wheel, 22, 1), at(x + sx * 0.27, 0.34, z, 0, 0, Math.PI / 2));
      w.put(R, w.brass, turn(new Profile([[0, 0.1], [0.03, 0.1], [0.06, 0.05], [0.07, 0]]), 12, 1), at(x + sx * 0.31, 0.34, z, 0, 0, -sx * Math.PI / 2));
    }
    for (const z of [-1.95, 1.95]) {
      w.put(R, w.brass, turn(new Profile([[-0.05, 0.22], [0.05, 0.22]]), 10, 1), at(x + sx * 0.27, 0.42, z, 0, 0, Math.PI / 2));
      w.ball(R, w.ink, 0.07, x + sx * 0.32, 0.42, z, 8);
    }
    // the side skirt over the top of the run, its lower edge scalloped by bolts
    w.put(R, w.team, plate(roundRect(4.35, 0.26, 0.06, 3), 0.06, 0.02), at(x + sx * 0.3, 0.7, 0.05, 0, Math.PI / 2));
    for (let j = 0; j < 8; j++) w.ball(R, w.brass, 0.03, x + sx * 0.34, 0.64, -1.8 + j * 0.52, 6);
  }
}

/** A turned head with an ink face and goggles, for the commander */
function commander(w: Workshop, T: TransformNode, c: Vector3): void {
  const hs = 1.2;
  const f = new Profile([[-0.03, 0.1], [0.0, 0.16], [0.08, 0.235], [0.18, 0.25], [0.28, 0.22], [0.38, 0.1], [0.4, 0]], hs);
  const M = at(c.x, c.y, c.z);
  w.put(T, w.maple, turn(f, 22, 3), M);
  const rx = 0.25 * hs, e = 0.01 * hs;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hs, y * hs]);
  for (const x of [-1, 1]) {
    w.put(T, w.ink, stroke(f, F([[x * 0.04, 0.2], [x * 0.08, 0.205], [x * 0.12, 0.198]]), leaf(0.03 * hs), e, rx, 8), M);
    w.put(T, w.rouge, blob(f, x * 0.14 * hs, 0.14 * hs, 0.04 * hs, 0.03 * hs, e * 0.7, rx), M);
    const gp = c.add(V(x * 0.1 * hs, 0.31 * hs, f.r(0.31 * hs) - 0.02));
    w.put(T, w.brass, turn(new Profile([[0, 0.08], [0.02, 0.09], [0.08, 0.08], [0.09, 0.0]]), 14, 1), at(gp.x, gp.y, gp.z, Math.PI / 2 - 0.5, x * 0.35));
  }
  w.put(T, w.ink, stroke(f, [[-0.08, 0.11], [0, 0.125], [0.08, 0.11]], leaf(0.035), 0.012, rx, 8), M);
  // a leather tanker's helmet with ear rolls
  w.put(T, w.leather, coat(f, k(0.27 * hs), k(0.405 * hs), 0.014, 24, 3), M);
  for (const x of [-1, 1]) w.ball(T, w.leather, 0.06, c.x + x * 0.2 * hs, c.y + 0.24 * hs, c.z, 8);
  // shoulders in an olive-oak coat just out of the hatch, one fist on the rim
  const torso = new Profile([[-0.3, 0.2], [0.0, 0.24], [0.12, 0.22], [0.2, 0.12]]);
  w.put(T, w.oak, turn(torso, 18, 2), at(c.x, c.y - 0.14, c.z));
  w.ball(T, w.maple, 0.08, c.x + 0.26, c.y - 0.2, c.z + 0.18, 10);
}

function turret(w: Workshop, T: TransformNode): void {
  // ---- the turret: a low wide faceted wedge, stretched long, its front swept to a blunt point
  const shell = new Profile([[0, 1.02], [0.05, 1.06], [0.36, 0.98], [0.42, 0.84], [0.44, 0]]);
  const TM = at(0, DECK, 0.05, 0, Math.PI / 8, 0, 1, 1, 1);
  const stretch = at(0, 0, 0, 0, 0, 0, 1, 1, 1.32);
  w.put(T, w.team, turn(shell, 8, 2), TM.multiply(stretch));
  w.put(T, w.maple, coat(shell, k(0.4), k(0.44), 0.01, 8, 1), TM.multiply(stretch));
  w.put(T, w.brass, coat(shell, k(0.03), k(0.08), 0.012, 8, 1), TM.multiply(stretch));
  // the bustle box and its stowage rack at the back
  w.put(T, w.team, plate(roundRect(1.3, 0.32, 0.06, 3), 0.6, 0.04), at(0, DECK + 0.2, -1.05, Math.PI / 2, 0, 0, 1, 1, 1));
  w.put(T, w.walnut, tube([V(-0.68, DECK + 0.42, -0.85), V(-0.68, DECK + 0.42, -1.42), V(0.68, DECK + 0.42, -1.42), V(0.68, DECK + 0.42, -0.85)], k(0.025), 6));
  for (const x of [-0.4, 0, 0.4]) w.put(T, w.walnut, tube([V(x, DECK + 0.2, -1.42), V(x, DECK + 0.42, -1.42)], k(0.022), 6));
  w.put(T, w.leather, plate(roundRect(0.5, 0.22, 0.08, 3), 0.34, 0.06), at(-0.25, DECK + 0.5, -1.15, 0, 0.2));
  // the mantlet and the gun: oak, three brass bands, a thermal sleeve, a brass muzzle brake bored black
  w.put(T, w.walnut, plate(roundRect(0.56, 0.36, 0.08, 3), 0.3, 0.05), at(0, GUN_Y, 0.98));
  const gun = new Profile([[GUN_FROM, 0.13], [GUN_FROM + 0.4, 0.12], [GUN_TO - 1.2, 0.1], [GUN_TO, 0.085]]);
  w.put(T, w.oak, turn(gun, 16, 2), at(0, GUN_Y, 0, Math.PI / 2));
  for (const z of [1.5, 2.4, 3.2]) w.put(T, w.brass, turn(new Profile([[z - 0.05, 0.13], [z + 0.05, 0.13]]), 16, 1), at(0, GUN_Y, 0, Math.PI / 2));
  w.put(T, w.team, turn(new Profile([[1.75, 0.14], [1.8, 0.155], [2.05, 0.155], [2.1, 0.14]]), 16, 1), at(0, GUN_Y, 0, Math.PI / 2));
  const brake = new Profile([[GUN_TO - 0.02, 0.1], [GUN_TO, 0.14], [GUN_TO + 0.26, 0.14], [GUN_TO + 0.28, 0.11]]);
  w.put(T, w.brass, turn(brake, 16, 2), at(0, GUN_Y, 0, Math.PI / 2));
  w.put(T, w.ink, turn(new Profile([[GUN_TO + 0.2, 0.0], [GUN_TO + 0.285, 0.075], [GUN_TO + 0.29, 0.075]]), 14, 1), at(0, GUN_Y, 0, Math.PI / 2));
  // smoke dischargers on the cheeks: four brass tubes a side, angled out
  for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) {
    const b = V(sx * 0.82, DECK + 0.3 + (j % 2) * 0.1, 0.35 + Math.floor(j / 2) * 0.13);
    w.put(T, w.brass, tube([b, b.add(V(sx * 0.12, 0.08, 0.1))], k(0.04), 8));
  }
  // the commander's cupola on the right, its hatch lid flung open behind; the loader's hatch shut on the left with a gun on its ring
  const cup = new Profile([[0, 0.24], [0.14, 0.24], [0.16, 0.2]]);
  w.put(T, w.walnut, turn(cup, 20, 1), at(0.34, DECK + 0.38, -0.25));
  w.put(T, w.brass, coat(cup, k(0.1), k(0.14), 0.01, 20, 1), at(0.34, DECK + 0.38, -0.25));
  w.put(T, w.team, turn(new Profile([[0, 0.23], [0.03, 0.22], [0.05, 0]]), 20, 1), at(0.34, DECK + 0.66, -0.52, -1.7));
  commander(w, T, V(0.34, DECK + 0.72, -0.25));
  w.put(T, w.team, turn(new Profile([[0, 0.2], [0.03, 0.2], [0.05, 0]]), 20, 1), at(-0.36, DECK + 0.4, -0.3));
  w.put(T, w.ink, tube([V(-0.36, DECK + 0.52, -0.1), V(-0.36, DECK + 0.6, 0.5)], k(0.03), 6));
  w.put(T, w.ink, tube([V(-0.36, DECK + 0.4, -0.1), V(-0.36, DECK + 0.52, -0.1)], k(0.025), 6));
  // an antenna whip with a team pennant
  const tip = V(-0.55, DECK + 1.6, -0.85);
  w.put(T, w.ink, tube([V(-0.55, DECK + 0.4, -0.75), tip], (t) => 0.02 - t * 0.012, 5));
  w.put(T, w.team, plate([[0, 0], [0, -0.18], [-0.38, -0.09]], 0.015, 0.005), at(tip.x, tip.y - 0.02, tip.z, 0, Math.PI / 2 + 0.3));
  // the gunner's sight box on the roof
  w.put(T, w.ink, plate(roundRect(0.24, 0.16, 0.03, 2), 0.2, 0.02), at(-0.12, DECK + 0.46, 0.45));
  w.put(T, w.ivory, plate(roundRect(0.16, 0.08, 0.02, 2), 0.02, 0.006), at(-0.12, DECK + 0.47, 0.56));
}

function build(ctx: DesignContext): void {
  if (ctx.crew) return;
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const base = find(root, "tankTurretBase");
  const T = new TransformNode("mbtTurret", ctx.scene);
  T.parent = base ?? root;
  const TG = new TransformNode("mbtTurretShape", ctx.scene);
  TG.parent = T;
  if (base) TG.position.set(-base.position.x, -base.position.y, -base.position.z);
  TG.scaling.setAll(S);
  const R = new TransformNode("mbtHull", ctx.scene);
  R.parent = root;
  R.scaling.setAll(S);
  hull(w, R);
  tracks(w, R);
  turret(w, TG);
  w.finish();

  // the game's muzzle and smoke onto the gun's mouth
  const tp = base ? base.position : Vector3.Zero();
  const mz = MOUTH.scale(S).subtract(tp);
  find(root, "legacy_tank_muzzle_socket")?.position.set(mz.x, mz.y, mz.z);
  const sm = V(0, GUN_Y, GUN_TO).scale(S).subtract(tp);
  find(root, "legacy_tank_smoke_socket")?.position.set(sm.x, sm.y, sm.z);
}

const design: UnitDesign = { build };
export default design;
