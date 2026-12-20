import { Matrix, TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, grid, facing, ring, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, ballGeo, roundRect, line } from "../shop";

// The bombardon: a bass horn so fat it has become a mortar. One short great flared bell, enamel dipped, cocked up at the
// enemy on a little two-wheeled deck, two lit bombs sitting in its brass mouth. Behind the bell the tubing coils round to
// three valves and a mouthpiece, and the bandsman stands on the tailboard blowing into it, cheeks puffed round as apples,
// one hand on the valves and the next bomb tucked under his other arm. Spare bombs are heaped on the deck either side.
//
// A vehicle rig: the humanoid joints sit at one point and wobble, so the machine and its bandsman are built on a still node
// of our own under the root (+Z front, ground at y 0). The linked crew rig would stand inside the deck, so it draws nothing:
// the bandsman is part of the machine. The game's muzzle, smoke and impact sockets are moved onto the bell's mouth.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

const G = 1.7;
const PIV = new Vector3(0, 0.74, 0.02), TILT = 0.78, MOUTH = 0.72, DECK = 0.5;

function circleYZ(x: number, cy: number, cz: number, r: number, n = 24): Vector3[] {
  return Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * Math.PI * 2; return new Vector3(x, cy + Math.cos(a) * r, cz + Math.sin(a) * r); });
}

/** A round bomb: iron-black ball, brass fuse cap, a curl of fuse; lit when asked */
function bomb(w: Workshop, R: TransformNode, r: number, M: Matrix, lit: boolean, curl = 1): void {
  w.put(R, w.ink, ballGeo(r, r > 0.1 ? 12 : 8), M);
  w.put(R, w.brass, turn(new Profile([[r * 0.8, r * 0.38], [r * 1.12, r * 0.36], [r * 1.2, r * 0.28]]), 10, 1), M);
  const f = [new Vector3(0, r * 1.15, 0), new Vector3(curl * r * 0.25, r * 1.5, 0), new Vector3(-curl * r * 0.05, r * 1.8, r * 0.1)];
  w.put(R, w.walnut, tube(f, k(r * 0.09), 4, 5), M);
  if (lit) w.put(R, w.flame, ballGeo(r * 0.26, 8), at(f[2].x, f[2].y + r * 0.1, f[2].z).multiply(M));
}

function build(ctx: DesignContext): void {
  if (ctx.crew) return;
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const R = new TransformNode("bombardon_rig", ctx.scene);
  R.parent = root;
  R.scaling.setAll(G);

  // ---- two big wheels: walnut tyres, an enamel ring, six turned spokes, brass hubs
  const AY = 0.34, AZ = -0.1, WX = 0.5;
  for (const sx of [-1, 1]) {
    const x = sx * WX;
    // (a part of its own, turned as the deck rolls: render/unitLife.ts)
    w.part(R, "wheel", new Vector3(x, AY, AZ), {}, () => {
    w.put(R, w.walnut, tube(circleYZ(x, AY, AZ, 0.31, 20), k(0.04), 7));
    w.put(R, w.team, tube(circleYZ(x, AY, AZ, 0.25, 18), k(0.032), 5));
    const spoke = new Profile([[0.05, 0.024], [0.12, 0.03], [0.2, 0.022], [0.26, 0.026]]);
    for (let j = 0; j < 6; j++) w.put(R, w.maple, turn(spoke, 6, 1), at(x, AY, AZ, (j / 6) * Math.PI * 2));
    const hub = new Profile([[-0.08, 0.05], [-0.06, 0.075], [0.06, 0.075], [0.08, 0.05]]);
    w.put(R, w.brass, turn(hub, 12, 2), at(x, AY, AZ, 0, 0, Math.PI / 2));
    });
  }
  w.put(R, w.walnut, turn(new Profile([[-0.55, 0.035], [0.55, 0.035]]), 8, 1), at(0, AY, AZ, 0, 0, Math.PI / 2));

  // ---- the deck: walnut boards with enamel skirts all round, a brass rail fore and aft, turned legs to stand on
  const DZ0 = 0.5, DZ1 = -0.9, DL = DZ0 - DZ1, DC = (DZ0 + DZ1) / 2;
  w.put(R, w.walnut, plate(roundRect(0.8, DL, 0.08, 2), 0.08, 0.025), at(0, DECK - 0.04, DC, Math.PI / 2));
  const skirtF = roundRect(0.78, 0.24, 0.04, 2), skirtS = roundRect(DL - 0.04, 0.24, 0.04, 2);
  w.put(R, w.team, plate(skirtF, 0.04, 0.012), at(0, DECK - 0.15, DZ0 - 0.005));
  w.put(R, w.team, plate(skirtF, 0.04, 0.012), at(0, DECK - 0.15, DZ1 + 0.005));
  for (const sx of [-1, 1]) w.put(R, w.team, plate(skirtS, 0.04, 0.012), at(sx * 0.39, DECK - 0.15, DC, 0, Math.PI / 2));
  for (const z of [DZ0, DZ1]) w.put(R, w.brass, turn(new Profile([[-0.41, 0.018], [0.41, 0.018]]), 6, 1), at(0, DECK - 0.03, z, 0, 0, Math.PI / 2));
  for (const z of [0.38, -0.78]) w.put(R, w.walnut, turn(new Profile([[0, 0.06], [0.03, 0.065], [0.08, 0.04], [DECK - 0.2, 0.035], [DECK - 0.06, 0.05]]), 10, 2), at(0, 0, z));

  // ---- the bell: short, fat and flared, cocked up at the enemy, enamel over the brass, a bright brass lip and mouth
  const B = at(PIV.x, PIV.y, PIV.z, TILT);
  const bell = new Profile([[-0.12, 0.1], [0, 0.115], [0.15, 0.14], [0.32, 0.19], [0.47, 0.26], [0.58, 0.33], [0.65, 0.39], [0.7, 0.43], [MOUTH, 0.425]]);
  // the stem is solid up to the bowl; the flare above it is a thin brass wall, so the mouth is a real open bowl
  const Y0 = MOUTH - 0.2, WALL = 0.03;
  w.put(R, w.brass, turn(new Profile([[-0.12, 0.1], [0, 0.115], [0.15, 0.14], [0.32, 0.19], [0.47, 0.26], [Y0, bell.r(Y0)]]), 22, 2), B);
  const ys = Array.from({ length: 7 }, (_, j) => Y0 - 0.01 + ((MOUTH - Y0 + 0.01) * j) / 6);
  w.put(R, w.brass, facing(grid(ys.map((y) => ring(bell.r(y), y, 24)), true), (x, _y, z) => [x, 0, z]), B);
  w.put(R, w.brass, facing(grid(ys.map((y) => ring(bell.r(y) - WALL, y, 24)), true), (x, _y, z) => [-x, 0, -z]), B);
  w.put(R, w.brass, tube(Array.from({ length: 29 }, (_, j) => { const q = (j / 28) * Math.PI * 2, r = bell.r(MOUTH) - WALL / 2; return new Vector3(Math.sin(q) * r, MOUTH, Math.cos(q) * r); }), k(WALL * 0.75), 6), B);
  // the bowl floor in walnut, the dark throat in the middle
  w.put(R, w.walnut, turn(new Profile([[Y0, bell.r(Y0) - WALL + 0.004], [Y0 + 0.006, bell.r(Y0) - WALL + 0.004]]), 24, 1), B);
  w.put(R, w.ink, turn(new Profile([[Y0, 0.12], [Y0 + 0.012, 0.12]]), 16, 1), B);
  w.put(R, w.team, coat(bell, (a) => 0.13 + 0.02 * Math.sin(a * 3 + 1), (a) => 0.63 + 0.01 * Math.sin(a * 5), 0.01, 26, 5), B);
  w.put(R, w.brass, coat(bell, k(0.26), k(0.31), 0.016, 24, 1), B);
  // chips off the enamel
  w.put(R, w.brass, blob(bell, 0.18, 0.45, 0.05, 0.035, 0.016, 0.24, 0.3, 3), B);
  w.put(R, w.brass, blob(bell, -0.45, 0.55, 0.045, 0.03, 0.02, 0.3, 0.3, 5), B);
  // two lit bombs sitting ready in the bowl
  bomb(w, R, 0.13, at(-0.13, Y0 + 0.12, 0.03, 0, 0, 0.2).multiply(B), true, 1);
  bomb(w, R, 0.13, at(0.13, Y0 + 0.12, -0.03, 0, 0, -0.2).multiply(B), true, -1);
  // a touch hole on the bell's back with its own smouldering fuse
  const th = Vector3.TransformCoordinates(new Vector3(0, 0.05, -0.12), B);
  w.put(R, w.brass, turn(new Profile([[0, 0.03], [0.04, 0.03], [0.05, 0.022]]), 8, 1), at(th.x, th.y, th.z, -Math.PI / 2 + TILT));
  // the cradle: two walnut cheeks, brass trunnions
  const mid = Vector3.TransformCoordinates(new Vector3(0, 0.2, 0), B);
  for (const sx of [-1, 1]) {
    const cheek: Pt[] = [[-0.26, 0], [0.24, 0], [0.2, 0.12], [0.08, mid.y - DECK + 0.05], [-0.06, mid.y - DECK + 0.05], [-0.2, 0.14]];
    w.put(R, w.walnut, plate(cheek, 0.05, 0.016), at(sx * 0.2, DECK, mid.z, 0, Math.PI / 2));
    w.ball(R, w.brass, 0.05, sx * 0.23, mid.y, mid.z, 10);
  }
  w.put(R, w.walnut, turn(new Profile([[-0.22, 0.03], [0.22, 0.03]]), 8, 1), at(0, mid.y, mid.z, 0, 0, Math.PI / 2));

  // ---- the tubing behind: one big enamel coil standing on the deck, brass ferrules, the three valves facing the bandsman
  const CY = 0.86, CZ = -0.34, CR = 0.2;
  w.put(R, w.team, tube(circleYZ(0, CY, CZ, CR, 22), k(0.058), 8));
  for (const a of [0.9, 2.3, 4.0]) w.put(R, w.brass, turn(new Profile([[-0.025, 0.07], [0.025, 0.07]]), 12, 1), at(0, CY + Math.cos(a) * CR, CZ + Math.sin(a) * CR, a + Math.PI / 2));
  const throat = Vector3.TransformCoordinates(new Vector3(0, -0.12, 0), B);
  w.put(R, w.brass, tube([throat, new Vector3(0, throat.y - 0.04, throat.z - 0.1), new Vector3(0, CY - CR, CZ + 0.08), new Vector3(0, CY - CR, CZ)], k(0.065), 10, 10));
  w.put(R, w.walnut, turn(new Profile([[DECK, 0.06], [DECK + 0.03, 0.04], [CY - CR, 0.035]]), 8, 1), at(0, 0, CZ));
  const VX = 0.085, VZ = CZ - CR - 0.02;
  w.put(R, w.brass, tube(line(new Vector3(0, CY - 0.05, CZ - CR), new Vector3(VX, CY - 0.05, VZ)), k(0.03), 8));
  for (const dz of [0.06, 0, -0.06]) {
    const piston = new Profile([[CY - 0.13, 0.034], [CY + 0.07, 0.034], [CY + 0.09, 0.026], [CY + 0.12, 0.026]]);
    w.put(R, w.brass, turn(piston, 10, 1), at(VX, 0, VZ + dz - 0.0));
    w.put(R, w.ivory, turn(new Profile([[CY + 0.12, 0.04], [CY + 0.14, 0.04], [CY + 0.15, 0]]), 10, 1), at(VX, 0, VZ + dz));
  }

  // ---- the bandsman on the tailboard, blowing
  const BX = 0, BZ = -0.72, by = DECK;
  const P = (x: number, y: number, z: number) => new Vector3(BX + x, by + y, BZ + z);
  // boots, legs, trousers
  for (const sx of [-1, 1]) {
    w.put(R, w.ink, turn(new Profile([[0, 0.06], [0.02, 0.065], [0.06, 0.05], [0.08, 0]]), 10, 2), at(BX + sx * 0.07, by, BZ + 0.03, 0, 0, 0, 1, 1, 1.4));
    w.put(R, w.walnut, turn(new Profile([[0.05, 0.04], [0.12, 0.042], [0.24, 0.05], [0.3, 0.055]]), 10, 2), at(BX + sx * 0.07, by, BZ));
    w.put(R, w.brass, coat(new Profile([[0.05, 0.04], [0.3, 0.05]]), k(0.06), k(0.09), 0.006, 10, 1), at(BX + sx * 0.07, by, BZ));
  }
  const jacket = new Profile([[0.26, 0.13], [0.3, 0.15], [0.4, 0.155], [0.5, 0.14], [0.56, 0.1], [0.59, 0.05]]);
  const JM = at(BX, by, BZ, 0.12);
  w.put(R, w.team, turn(jacket, 18, 2), JM);
  w.put(R, w.walnut, coat(jacket, k(0.29), k(0.33), 0.012, 20, 1), JM);
  w.put(R, w.brass, plate(roundRect(0.06, 0.05, 0.015, 2), 0.02, 0.006), at(0, 0.31, jacket.r(0.31) + 0.012).multiply(JM));
  for (const y of [0.4, 0.47]) w.ball(R, w.brass, 0.014, 0, y, jacket.r(y) + 0.004, 6);
  w.put(R, w.ivory, coat(jacket, k(0.545), k(0.585), 0.008, 18, 1), JM);
  // head: a big round bead, eyes squeezed, both cheeks blown out like apples
  const hc = Vector3.TransformCoordinates(new Vector3(0, 0.58, 0.01), JM);
  const head = new Profile([[-0.02, 0.05], [0.0, 0.08], [0.06, 0.12], [0.13, 0.13], [0.2, 0.11], [0.26, 0]]);
  const HM = at(hc.x, hc.y, hc.z, -0.05);
  w.put(R, w.maple, turn(head, 18, 2), HM);
  const rx = 0.13, e = 0.006;
  for (const x of [-1, 1]) {
    w.put(R, w.ink, stroke(head, [[x * 0.02, 0.15], [x * 0.045, 0.138], [x * 0.07, 0.15]], leaf(0.012), e, rx, 6), HM);
    w.put(R, w.ink, stroke(head, [[x * 0.02, 0.18], [x * 0.05, 0.19], [x * 0.08, 0.18]], leaf(0.012), e, rx, 6), HM);
    w.put(R, w.rouge, ballGeo(0.052, 10), at(x * 0.065, 0.085, 0.085).multiply(HM));
  }
  // his hat is a little horn bell of its own, turned mouth-down, with an enamel band and a mouthpiece knob on top
  const hat = new Profile([[0, 0.165], [0.015, 0.16], [0.04, 0.13], [0.08, 0.108], [0.13, 0.095], [0.16, 0.065], [0.175, 0]]);
  const CM = at(0, 0.2, -0.015, -0.22).multiply(HM);
  w.put(R, w.brass, turn(hat, 20, 2), CM);
  w.put(R, w.team, coat(hat, k(0.06), k(0.115), 0.006, 20, 2), CM);
  w.put(R, w.ivory, turn(new Profile([[0.17, 0.02], [0.2, 0.025], [0.22, 0.04], [0.235, 0]]), 10, 2), CM);
  // a bandolier of little bombs over his shoulder
  const tiltZ = 0.75, band: Vector3[] = Array.from({ length: 21 }, (_, j) => { const a = (j / 20) * Math.PI * 2, y = 0.42, r = jacket.r(y) + 0.012; return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r); });
  const bandM = Matrix.Translation(0, -0.42, 0).multiply(Matrix.RotationZ(tiltZ)).multiply(Matrix.Translation(0, 0.42, 0)).multiply(JM);
  w.put(R, w.walnut, tube(band, k(0.016), 5), bandM);
  for (const a of [-0.45, 0, 0.45]) bomb(w, R, 0.032, at(Math.sin(a) * (jacket.r(0.42) + 0.04), 0.42, Math.cos(a) * (jacket.r(0.42) + 0.04)).multiply(bandM), false);
  // the mouthpiece pipe from the coil up to his lips
  const lips = Vector3.TransformCoordinates(new Vector3(0, 0.07, 0.13), HM);
  w.put(R, w.brass, tube([new Vector3(0, CY + 0.06, CZ - CR), new Vector3(0, lips.y - 0.02, (CZ - CR + lips.z) / 2 + 0.02), new Vector3(0, lips.y, lips.z + 0.04)], k(0.022), 8, 10));
  w.put(R, w.brass, turn(new Profile([[0, 0.02], [0.03, 0.025], [0.05, 0.04], [0.055, 0.035]]), 10, 2), at(0, lips.y, lips.z + 0.06, -Math.PI / 2));
  // arms: right hand on the valves, the left round the next bomb
  const shR = Vector3.TransformCoordinates(new Vector3(0.15, 0.5, 0), JM), shL = Vector3.TransformCoordinates(new Vector3(-0.15, 0.5, 0), JM);
  const hR = new Vector3(VX + 0.02, CY + 0.13, VZ - 0.06), hL = P(-0.2, 0.32, 0.12);
  const elR = new Vector3(0.2, (shR.y + hR.y) / 2 - 0.08, (shR.z + hR.z) / 2 - 0.04), elL = P(-0.24, 0.33, -0.04);
  for (const [sh, el, hd] of [[shR, elR, hR], [shL, elL, hL]] as const) {
    w.ball(R, w.walnut, 0.048, sh.x, sh.y, sh.z, 10);
    w.put(R, w.team, tube([sh, el], (t) => 0.048 - 0.008 * t, 8));
    w.ball(R, w.walnut, 0.036, el.x, el.y, el.z, 8);
    w.put(R, w.maple, tube([el, hd], k(0.032), 8));
    w.ball(R, w.maple, 0.045, hd.x, hd.y, hd.z, 10);
  }
  bomb(w, R, 0.09, at(hL.x + 0.06, hL.y + 0.06, hL.z + 0.06), false);

  // ---- spare bombs heaped on the deck either side of the bell
  const heap = (x: number, z: number, lit: number) => {
    const r = 0.075;
    [[-1, -0.6], [1, -0.6], [0, 1]].forEach(([a, c], j) => bomb(w, R, r, at(x + a * r, DECK + r, z + c * r), j === lit, a || 1));
    bomb(w, R, r, at(x, DECK + r * 2.5, z), false);
  };
  heap(0.25, 0.3, 2);
  heap(-0.25, 0.28, -1);
  w.finish();

  // ---- the game's sockets onto the bell's mouth
  const mouth = Vector3.TransformCoordinates(new Vector3(0, MOUTH + 0.1, 0), B).scale(G);
  const lip = Vector3.TransformCoordinates(new Vector3(0, MOUTH, 0), B).scale(G);
  const deep = Vector3.TransformCoordinates(new Vector3(0, MOUTH - 0.18, 0), B).scale(G);
  for (const pre of ["bomb_cannon", "cannon"]) {
    find(root, `${pre}_muzzle_socket`)?.position.copyFrom(mouth);
    find(root, `${pre}_smoke_socket`)?.position.copyFrom(lip);
    find(root, `${pre}_impact_socket`)?.position.copyFrom(deep);
  }
}

const design: UnitDesign = { build };
export default design;
