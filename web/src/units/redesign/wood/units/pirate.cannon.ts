import { Color3, TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, type Stain, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, archDoor, roundRect } from "../shop";

// The spyglass gun: the captain's great brass-ringed spyglass, pulled out to full length and bored through, laid on a
// treasure chest that rolls on two striped life rings. Behind it a little peg-legged gunner with an eye patch stoops to
// sight down his own gun, one eye at the eyecup, both fists on the draw tube; a fuse smoulders on the breech and a
// bucket of iron shot waits at his feet.
//
// A vehicle rig: the humanoid joints sit at one point and wobble, so everything is built on a still node of our own under
// the root (+Z front, ground at y 0). The game's muzzle, smoke and impact sockets are moved onto the spyglass's mouth.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

const G = 1.6;

function build(ctx: DesignContext): void {
  if (ctx.crew) return;
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const R = new TransformNode("spyglass_rig", ctx.scene);
  R.parent = root;
  R.scaling.setAll(G);
  const iron: Stain = { mat: ctx.mat("metal", new Color3(0.2, 0.2, 0.22), { metallic: 0.5, roughness: 0.35 }), grain: 0 };

  // ---- two life rings for wheels, striped in enamel and ivory, on walnut discs
  const WY = 0.375, WX = 0.5, RR = 0.29, RT = 0.085;
  for (const sx of [-1, 1]) {
    const x = sx * WX;
    // (a part of its own, turned as the gun rolls: render/unitLife.ts)
    w.part(R, "wheel", new Vector3(x, WY, 0), {}, () => {
    for (let q = 0; q < 4; q++) {
      const arc: Vector3[] = Array.from({ length: 7 }, (_, j) => { const a = ((q + j / 6) / 4) * Math.PI * 2 + Math.PI / 4; return new Vector3(x, WY + Math.sin(a) * RR, Math.cos(a) * RR); });
      w.put(R, q % 2 ? w.ivory : w.team, tube(arc, k(RT), 10));
    }
    // rope lashings where the colours meet
    for (let q = 0; q < 4; q++) {
      const a = (q / 4) * Math.PI * 2 + Math.PI / 4, c = new Vector3(x, WY + Math.sin(a) * RR, Math.cos(a) * RR);
      w.put(R, w.leather, turn(new Profile([[-0.03, RT + 0.012], [0.03, RT + 0.012]]), 10, 1), at(c.x, c.y, c.z, a, 0, 0));
    }
    const disc = new Profile([[-0.04, 0.215], [-0.03, 0.23], [0.03, 0.23], [0.04, 0.215]]);
    w.put(R, w.walnut, turn(disc, 22, 1), at(x, WY, 0, 0, 0, Math.PI / 2));
    const hub = new Profile([[0, 0.08], [0.04, 0.09], [0.08, 0.06], [0.1, 0]]);
    w.put(R, w.brass, turn(hub, 14, 2), at(x + sx * 0.03, WY, 0, 0, 0, -sx * Math.PI / 2));
    });
  }
  w.put(R, w.walnut, turn(new Profile([[-0.5, 0.045], [0.5, 0.045]]), 10, 1), at(0, WY, 0, 0, 0, Math.PI / 2));

  // ---- the treasure chest for a carriage: arched lid, enamelled, brass-strapped, a lock plate on the front
  const CL = 0.86, CH = 0.48, CW = 0.72, CY = 0.52;
  const side = archDoor(CL, CH, 0.12);
  w.put(R, w.team, plate(side, CW, 0.04), at(0, CY, -0.02, 0, Math.PI / 2));
  // the lid seam and three straps over the top
  w.put(R, w.walnut, plate(roundRect(CL + 0.02, 0.035, 0.015, 1), CW + 0.02, 0.01), at(0, CY + 0.06, -0.02, 0, Math.PI / 2));
  for (const x of [-0.3, 0, 0.3]) w.put(R, w.brass, plate(side.map(([a, b]): Pt => [a * 1.04, b * 1.05]), 0.06, 0.015), at(x, CY + 0.004, -0.02, 0, Math.PI / 2));
  // the lock
  w.put(R, w.brass, plate(roundRect(0.14, 0.16, 0.03, 2), 0.03, 0.01), at(0, CY + 0.03, CL / 2 - 0.02 + 0.02));
  w.put(R, w.ink, plate([[0, 0.03], [0.02, 0.0], [0.012, -0.045], [-0.012, -0.045], [-0.02, 0.0]], 0.02, 0.006), at(0, CY + 0.03, CL / 2 + 0.02));
  // enamel knocked off the corners
  w.put(R, w.oak, plate(roundRect(0.08, 0.05, 0.02, 2), 0.02, 0.008), at(0.22, CY - 0.17, CL / 2 - 0.02 + 0.01, 0, 0, 0.3));

  // a boat-hook mast on the back corner flying the team's colours, crossed bones painted on
  const fx = -0.3, fz = -CL / 2 + 0.06, fy0 = CY + 0.2, fy1 = fy0 + 0.95;
  w.put(R, w.walnut, tube([new Vector3(fx, fy0 - 0.1, fz), new Vector3(fx, fy1, fz)], k(0.022), 8));
  w.ball(R, w.brass, 0.04, fx, fy1 + 0.02, fz, 10);
  const flag: Pt[] = [[0, 0], [0.24, -0.02], [0.44, 0.0], [0.38, -0.15], [0.44, -0.3], [0.24, -0.28], [0, -0.3]];
  const FM = at(fx, fy1 - 0.03, fz - 0.01, 0, Math.PI / 2 + 0.35);
  const wave = (x: number) => 0.05 * Math.sin(x * 10);
  w.put(R, w.team, plate(flag, 0.022, 0.007, wave), FM);
  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    const bone = [new Vector3(0.1, -0.15 - s * 0.09, 0), new Vector3(0.3, -0.15 + s * 0.09, 0)].map((v) => new Vector3(v.x, v.y, wave(v.x) + z * 0.014));
    w.put(R, w.ivory, tube(bone, k(0.014), 6), FM);
    for (const v of bone) w.put(R, w.ivory, turn(new Profile([[-0.022, 0], [0, 0.022], [0.022, 0]]), 8, 2), at(v.x, v.y, v.z).multiply(FM));
  }

  // ---- the saddle: two turned walnut cheeks rising from the lid to hold the gun's trunnion
  const e = 0.1, BY = 1.02, BZ = 0.06;
  const cheek = new Profile([[CY + CH / 2 + 0.02, 0.07], [CY + CH / 2 + 0.06, 0.06], [BY - 0.12, 0.045], [BY - 0.04, 0.06], [BY, 0.07]]);
  for (const sx of [-1, 1]) {
    w.put(R, w.walnut, turn(cheek, 12, 2), at(sx * 0.26, 0, BZ));
    w.ball(R, w.brass, 0.06, sx * 0.26, BY, BZ, 12);
  }
  w.put(R, w.walnut, turn(new Profile([[-0.27, 0.035], [0.27, 0.035]]), 10, 1), at(0, BY, BZ, 0, 0, Math.PI / 2));

  // ---- the spyglass: draw tubes stepping up to a great flared hood, bored through
  const B = at(0, BY, BZ, Math.PI / 2 - e);
  const glass = new Profile([
    [-0.86, 0.06], [-0.84, 0.075], [-0.78, 0.075], [-0.76, 0.062], [-0.7, 0.07],
    [-0.5, 0.075], [-0.48, 0.1], [-0.44, 0.1], [-0.2, 0.1], [-0.18, 0.128], [-0.14, 0.13],
    [0.18, 0.13], [0.2, 0.16], [0.24, 0.165], [0.62, 0.165], [0.7, 0.175], [0.82, 0.21], [0.92, 0.245], [0.98, 0.255], [1.0, 0.24],
  ]);
  w.put(R, w.brass, turn(glass, 24, 3), B);
  // enamel on the middle and the hood, bare leather grip on the back draw tube
  w.put(R, w.team, coat(glass, k(-0.16), k(0.18), 0.008, 24, 3), B);
  w.put(R, w.team, coat(glass, (a) => 0.27 + 0.012 * Math.sin(a * 5), k(0.6), 0.008, 28, 4), B);
  w.put(R, w.team, coat(glass, k(0.72), k(0.93), 0.008, 28, 3), B);
  w.put(R, w.leather, coat(glass, k(-0.66), k(-0.52), 0.008, 18, 2), B);
  w.put(R, w.walnut, coat(glass, k(-0.42), k(-0.22), 0.006, 18, 2), B);
  // chips off the enamel
  w.put(R, w.oak, blob(glass, 0.12, 0.42, 0.05, 0.03, 0.014, 0.165, 0.3, 3), B);
  w.put(R, w.oak, blob(glass, -0.18, 0.8, 0.04, 0.03, 0.014, 0.21, 0.3, 5), B);
  // the bore: a dark mouth inside the brass lip
  w.put(R, w.ink, turn(new Profile([[0.99, 0.2], [1.005, 0.2], [1.01, 0.0]]), 22, 1), B);
  // the eyecup
  w.put(R, w.walnut, turn(new Profile([[-0.9, 0.0], [-0.9, 0.06], [-0.88, 0.07], [-0.85, 0.065]]), 14, 1), B);

  // the touch hole on the breech with a curl of fuse, smouldering
  const fuse: Vector3[] = [new Vector3(0, -0.3, 0.1), new Vector3(0.0, -0.32, 0.17), new Vector3(0.04, -0.27, 0.22), new Vector3(0.0, -0.22, 0.2), new Vector3(-0.03, -0.25, 0.25)];
  w.put(R, w.brass, turn(new Profile([[0, 0.03], [0.04, 0.035], [0.05, 0.025]]), 10, 1), at(0, -0.3, 0.095, -Math.PI / 2).multiply(B));
  w.put(R, w.ink, tube(fuse, k(0.012), 6, 10), B);
  w.put(R, w.flame, turn(new Profile([[-0.03, 0], [0.0, 0.028], [0.03, 0.02], [0.07, 0]]), 10, 2), at(-0.03, -0.25, 0.25, -Math.PI / 2 - 0.3).multiply(B));

  // ---- the gunner: a peg-legged little doll stooped to the eyecup, eye patch over the other eye
  const axisY = (z: number) => BY + (z - BZ) * Math.tan(e);
  const backZ = BZ - 0.9 * Math.cos(e);
  const eyeY = axisY(backZ);
  const hu = 1;
  const head = new Profile([[-0.03, 0.05], [0.0, 0.09], [0.06, 0.125], [0.14, 0.135], [0.21, 0.115], [0.27, 0]], hu);
  const H = new Vector3(0.05, eyeY - 0.14, backZ - 0.13);
  const hM = at(H.x, H.y, H.z, 0.12);
  w.put(R, w.maple, turn(head, 20, 3), hM);
  const hr = 0.135, ie = 0.006;
  // the eye at the glass, screwed tight
  w.put(R, w.ink, stroke(head, [[-0.085, 0.15], [-0.05, 0.142], [-0.02, 0.152]], leaf(0.014), ie, hr, 6), hM);
  w.put(R, w.ink, stroke(head, [[-0.09, 0.18], [-0.02, 0.175]], leaf(0.012), ie, hr, 4), hM);
  // the patch and its strap
  w.put(R, w.ink, blob(head, 0.06, 0.148, 0.032, 0.028, ie * 1.4, hr), hM);
  w.put(R, w.ink, coat(head, (a) => 0.2 - 0.06 * Math.sin(a) , (a) => 0.212 - 0.06 * Math.sin(a), ie, 24, 1), hM);
  // a great walnut moustache, a rouge cheek, a brass earring
  for (const x of [-1, 1]) w.put(R, w.walnut, stroke(head, [[x * 0.005, 0.09], [x * 0.05, 0.095], [x * 0.09, 0.07], [x * 0.11, 0.09]], leaf(0.03), ie * 1.3, hr, 10), hM);
  w.put(R, w.rouge, blob(head, 0.085, 0.1, 0.022, 0.018, ie * 0.7, hr), hM);
  w.put(R, w.rouge, blob(head, 0, 0.115, 0.02, 0.02, ie * 1.6, hr), hM);
  const ear: Vector3[] = Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 2; return new Vector3(H.x + 0.122, H.y + 0.06 + Math.sin(a) * 0.03, H.z + Math.cos(a) * 0.03); });
  w.put(R, w.brass, tube(ear, k(0.007), 5));
  // a tricorn pushed back off the brow
  const hatM = at(H.x, H.y + 0.2, H.z - 0.03, -0.35);
  const crown = new Profile([[0, 0.12], [0.05, 0.125], [0.1, 0.11], [0.13, 0.07], [0.14, 0]]);
  w.put(R, w.walnut, turn(crown, 18, 2), hatM);
  w.put(R, w.team, coat(crown, k(0.012), k(0.045), 0.006, 18, 1), hatM);
  const tri: Pt[] = [];
  for (let j = 0; j < 3; j++) for (let q = 0; q < 5; q++) {
    const a = (j / 3) * Math.PI * 2 + Math.PI / 2 + (q - 2) * 0.32, r = 0.26 - 0.035 * Math.abs(q - 2);
    tri.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  w.put(R, w.walnut, plate(tri, 0.03, 0.012, (x, y) => 0.6 * (x * x + y * y)), at(0, 0.005, 0, Math.PI / 2).multiply(hatM));

  // body: a turned coat leaning into the glass
  const lean = 0.55;
  const top = new Vector3(H.x * 0.4, H.y - 0.01, H.z - 0.04);
  const TL = 0.36;
  const base = new Vector3(top.x, top.y - TL * Math.cos(lean), top.z - TL * Math.sin(lean));
  const coatP = new Profile([[-0.04, 0.12], [0.0, 0.15], [0.12, 0.155], [0.24, 0.13], [0.32, 0.1], [0.36, 0.06], [0.38, 0.04]]);
  const tM = at(base.x, base.y, base.z, lean);
  w.put(R, w.maple, turn(coatP, 20, 3), tM);
  w.put(R, w.team, coat(coatP, (a) => -0.04 + 0.01 * Math.sin(a * 5), k(0.33), 0.01, 24, 5), tM);
  w.put(R, w.leather, coat(coatP, k(0.06), k(0.1), 0.016, 20, 1), tM);
  w.put(R, w.brass, plate(roundRect(0.06, 0.05, 0.015, 2), 0.02, 0.006), at(0, 0.08, coatP.r(0.08) + 0.016).multiply(tM));
  for (const y of [0.17, 0.25]) w.put(R, w.brass, turn(new Profile([[-0.015, 0], [0, 0.018], [0.015, 0]]), 8, 2), at(0, y, coatP.r(y) + 0.008, Math.PI / 2).multiply(tM));
  w.put(R, w.walnut, turn(new Profile([[-0.12, 0], [-0.08, 0.12], [0.0, 0.15], [0.03, 0.14]]), 16, 2), at(base.x, base.y, base.z, lean));

  // arms forward to the draw tube
  const shY = 0.3;
  const sh0 = (sx: number) => Vector3.TransformCoordinates(new Vector3(sx * 0.15, shY, 0), tM);
  for (const sx of [-1, 1]) {
    const sh = sh0(sx), hz = -0.5, hand = new Vector3(sx * 0.105, axisY(hz) - 0.01, hz);
    const el = new Vector3(sx * 0.24, (sh.y + hand.y) / 2 - 0.12, (sh.z + hand.z) / 2);
    w.ball(R, w.walnut, 0.05, sh.x, sh.y, sh.z, 10);
    w.put(R, w.team, tube([sh, el], (t) => 0.055 - 0.01 * t, 10));
    w.put(R, w.maple, tube([el, hand], k(0.036), 8));
    w.ball(R, w.walnut, 0.04, el.x, el.y, el.z, 8);
    w.ball(R, w.maple, 0.05, hand.x, hand.y, hand.z, 10);
  }

  // legs: one in a boot, one a turned peg
  const hipL = Vector3.TransformCoordinates(new Vector3(-0.07, -0.05, 0), tM), hipR = Vector3.TransformCoordinates(new Vector3(0.07, -0.05, 0), tM);
  const kneeL = new Vector3(-0.1, hipL.y * 0.5, hipL.z + 0.08), footL = new Vector3(-0.11, 0.07, hipL.z + 0.06);
  w.put(R, w.maple, tube([hipL, kneeL, footL], k(0.045), 8, 6));
  w.ball(R, w.walnut, 0.052, kneeL.x, kneeL.y, kneeL.z, 8);
  w.put(R, w.leather, turn(new Profile([[0, 0.07], [0.04, 0.075], [0.12, 0.06], [0.16, 0]]), 12, 2), at(footL.x, 0.06, footL.z + 0.03, Math.PI / 2, 0, 0, 1, 0.75, 1));
  w.put(R, w.leather, turn(new Profile([[0, 0.06], [0.12, 0.055], [0.14, 0.065]]), 12, 1), at(footL.x, 0.0, footL.z));
  const kneeR = new Vector3(0.11, hipR.y * 0.45, hipR.z - 0.1);
  w.put(R, w.maple, tube([hipR, kneeR], k(0.048), 8));
  w.ball(R, w.walnut, 0.055, kneeR.x, kneeR.y, kneeR.z, 8);
  const peg = new Profile([[0, 0.022], [0.03, 0.03], [kneeR.y * 0.5, 0.035], [kneeR.y * 0.8, 0.05], [kneeR.y - 0.02, 0.06]]);
  w.put(R, w.walnut, turn(peg, 10, 2), at(kneeR.x, 0, kneeR.z));
  w.put(R, w.brass, coat(peg, k(0.02), k(0.05), 0.006, 10, 1), at(kneeR.x, 0, kneeR.z));

  // ---- a bucket of iron shot at his side
  const bx = 0.42, bz = -0.5;
  const pail = new Profile([[0, 0.13], [0.02, 0.14], [0.22, 0.16], [0.24, 0.165]]);
  w.put(R, w.oak, turn(pail, 18, 2), at(bx, 0, bz));
  for (const y of [0.05, 0.19]) w.put(R, w.brass, coat(pail, k(y - 0.015), k(y + 0.015), 0.008, 18, 1), at(bx, 0, bz));
  w.ball(R, iron, 0.075, bx - 0.05, 0.27, bz - 0.03, 10);
  w.ball(R, iron, 0.075, bx + 0.06, 0.27, bz + 0.02, 10);
  w.ball(R, iron, 0.075, bx, 0.27, bz + 0.09, 10);
  w.ball(R, iron, 0.075, bx + 0.005, 0.38, bz + 0.03, 10);
  // and shot stacked ready on the chest lid, beside the gun
  const lid = (z: number) => CY + CH / 2 - 0.12 * (z / (CL / 2)) ** 2;
  for (const [x, z, up] of [[-0.24, 0.3, 0], [-0.24, 0.14, 0], [-0.24, 0.22, 1]] as const) w.ball(R, iron, 0.075, x, lid(z) + 0.07 + up * 0.11, z, 10);
  w.finish();

  // ---- the game's sockets onto the mouth
  const mouth = new Vector3(0, BY + 1.0 * Math.sin(e), BZ + 1.0 * Math.cos(e)).scale(G);
  find(root, "cannon_muzzle_socket")?.position.set(mouth.x, mouth.y, mouth.z + 0.04);
  find(root, "cannon_smoke_socket")?.position.set(mouth.x, mouth.y, mouth.z);
  find(root, "cannon_impact_socket")?.position.set(mouth.x, mouth.y, mouth.z - 0.06);
}

const design: UnitDesign = { build };
export default design;
