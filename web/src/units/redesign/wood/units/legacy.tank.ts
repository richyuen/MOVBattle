import { TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf, tail, roundRect, spline } from "../shop";

// The war teapot: the great glazed teapot off a giant's tea table, rolled to war on four china saucers. Its round belly
// is glazed in team enamel with ivory rosettes, its fat spout is the gun, banded in brass and bored black, and it pours
// out huge iron bombs. The gunner has pushed the lid up with his head and wears it for a helmet, hugging the next bomb
// to his chest; the driver peers out of a brass porthole low on the front in his goggles. A sugar bowl of bombs rides
// on the back by the handle, and the teabag's tag flies from the knob as the team's pennant.
//
// A vehicle rig: the humanoid joints sit at one point and wobble, so the pot is built on a node of ours under
// `tankTurretBase` (the game hangs the muzzle there) and the saucer wheels on one under the root. Design units are
// metres at S = 1; the game's muzzle and smoke sockets are moved onto the spout's mouth. The two linked crew rigs
// draw nothing: the crew are part of the machine.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

const S = 1.35;

// the pot
const BODY = new Profile([[0.5, 1.02], [0.62, 1.2], [0.9, 1.46], [1.3, 1.58], [1.7, 1.5], [2.02, 1.24], [2.22, 0.96], [2.3, 0.84]]);
// the spout's centre line, base buried in the belly
const SPOUT = [V(0, 0.95, 1.0), V(0, 1.02, 1.68), V(0, 1.4, 2.32), V(0, 1.95, 2.8), V(0, 2.45, 3.1)];
const sp = spline(SPOUT.map((v) => [v.x, v.y, v.z]), 24).map((p) => V(p[0], p[1], p[2]));
const TIP = sp[sp.length - 1];
const DIR = TIP.subtract(sp[sp.length - 3]).normalize();
const MOUTH = TIP.add(DIR.scale(0.3));

function pot(w: Workshop, G: TransformNode): void {
  // ---- the belly: bare maple foot, team glaze dipped over, brass rims
  w.put(G, w.maple, turn(BODY, 48, 3));
  w.put(G, w.team, coat(BODY, (a) => 0.72 + 0.05 * Math.sin(a * 5 + 1) + 0.025 * Math.sin(a * 11), k(2.2), 0.014, 64, 8));
  w.put(G, w.walnut, turn(new Profile([[0.36, 0.92], [0.42, 1.0], [0.52, 1.02], [0.56, 0.98]]), 40, 1));
  w.put(G, w.brass, coat(BODY, k(2.17), k(2.3), 0.02, 40, 1));
  w.put(G, w.brass, coat(BODY, k(1.92), k(1.98), 0.02, 48, 1));
  // ivory china rosettes round the belly (not where the driver's porthole and the spout are)
  const rx = 1.58;
  for (const a of [-0.85, 1.6, 2.6, 3.65, 4.7]) {
    const x = a * rx, y = 1.32;
    w.put(G, w.ivory, blob(BODY, x, y, 0.13, 0.13, 0.03, rx));
    for (let j = 0; j < 6; j++) {
      const t = (j / 6) * Math.PI * 2;
      w.put(G, w.ivory, stroke(BODY, [[x + Math.cos(t) * 0.16, y + Math.sin(t) * 0.16], [x + Math.cos(t) * 0.3, y + Math.sin(t) * 0.3], [x + Math.cos(t + 0.3) * 0.4, y + Math.sin(t + 0.3) * 0.4]], leaf(0.14), 0.026, rx, 6));
    }
  }
  // a garland of ivory dots round the shoulder
  for (let j = 0; j < 22; j++) { const a = (j / 22) * Math.PI * 2 + 0.1; w.put(G, w.ivory, blob(BODY, a * 1.4, 1.82, 0.05, 0.05, 0.024, 1.4)); }
  // glaze chipped off the belly
  w.put(G, w.maple, blob(BODY, -1.5, 1.0, 0.16, 0.08, 0.03, rx, 0.3, 3));
  w.put(G, w.maple, blob(BODY, 2.9 * rx, 1.6, 0.1, 0.12, 0.03, rx, 0.3, 5));

  // ---- the spout: the gun. Team glaze, brass bands, a flared brass mouth bored black
  w.put(G, w.team, tube(sp, (t) => 0.44 - 0.17 * Math.min(1, t * 1.5), 18));
  const along = (t: number) => sp[Math.round(t * (sp.length - 1))];
  for (const t of [0.36, 0.6, 0.84]) {
    const c = along(t), d = along(Math.min(1, t + 0.05)).subtract(along(t - 0.05)).normalize();
    w.put(G, w.brass, turn(new Profile([[-0.05, 0.3], [-0.03, 0.33], [0.03, 0.33], [0.05, 0.3]]), 20, 1), at(c.x, c.y, c.z, Math.atan2(d.z, d.y)));
  }
  const mouth = new Profile([[-0.06, 0.27], [0.0, 0.3], [0.16, 0.3], [0.24, 0.36], [0.3, 0.4], [0.32, 0.37]]);
  const MM = at(TIP.x, TIP.y, TIP.z, Math.atan2(DIR.z, DIR.y));
  w.put(G, w.brass, turn(mouth, 24, 2), MM);
  w.put(G, w.ink, turn(new Profile([[0.2, 0.0], [0.3, 0.31], [0.325, 0.31]]), 20, 1), MM);
  w.put(G, w.ivory, coat(mouth, k(0.04), k(0.12), 0.012, 24, 1), MM);

  // ---- the handle at the back, ivory with team bands
  const hp = [V(0, 1.98, -1.18), V(0, 2.2, -1.85), V(0, 1.95, -2.4), V(0, 1.4, -2.45), V(0, 0.95, -1.95), V(0, 0.82, -1.38)];
  w.put(G, w.ivory, tube(hp, k(0.17), 14, 30));
  const hs = spline(hp.map((v) => [v.x, v.y, v.z]), 30).map((p) => V(p[0], p[1], p[2]));
  for (const j of [7, 15, 23]) {
    const d = hs[j + 1].subtract(hs[j - 1]).normalize();
    w.put(G, w.team, turn(new Profile([[-0.07, 0.18], [-0.05, 0.2], [0.05, 0.2], [0.07, 0.18]]), 16, 1), at(hs[j].x, hs[j].y, hs[j].z, Math.atan2(d.z, d.y)));
  }

  // ---- the sugar bowl of bombs riding on the back shoulder
  const bowl = new Profile([[0, 0.24], [0.05, 0.36], [0.22, 0.5], [0.36, 0.54], [0.4, 0.5]]);
  const BM = at(0, 2.05, -1.0, -0.35);
  w.put(G, w.ivory, turn(bowl, 28, 2), BM);
  w.put(G, w.team, coat(bowl, k(0.12), k(0.3), 0.01, 28, 2), BM);
  w.put(G, w.brass, coat(bowl, k(0.36), k(0.4), 0.012, 28, 1), BM);
  for (const [x, y, z] of [[-0.2, 0.42, 0.05], [0.2, 0.42, 0.05], [0, 0.42, -0.22], [0, 0.44, 0.24], [0, 0.62, 0]]) bomb(w, G, 0.19, Vector3.TransformCoordinates(V(x, y, z), BM));
}

function bomb(w: Workshop, G: TransformNode, r: number, c: Vector3): void {
  w.ball(G, w.ink, r, c.x, c.y, c.z, 14);
  w.put(G, w.brass, turn(new Profile([[0, r * 0.4], [r * 0.25, r * 0.42], [r * 0.3, r * 0.3]]), 10, 1), at(c.x, c.y + r * 0.88, c.z));
  w.put(G, w.walnut, tube([V(c.x, c.y + r * 1.1, c.z), V(c.x + r * 0.15, c.y + r * 1.45, c.z + r * 0.1), V(c.x + r * 0.05, c.y + r * 1.7, c.z + r * 0.2)], k(r * 0.07), 5, 6));
  w.put(G, w.flame, turn(new Profile([[-0.04, 0], [0.0, 0.05], [0.06, 0.03], [0.12, 0]], r * 4.5), 8, 2), at(c.x + r * 0.05, c.y + r * 1.72, c.z + r * 0.2));
}

/** A turned head with an ink-and-rouge face; returns its profile and frame */
function head(w: Workshop, G: TransformNode, c: Vector3, hs: number, ry: number, eyes: "slit" | "shut"): { f: Profile; M: ReturnType<typeof at> } {
  const f = new Profile([[-0.03, 0.1], [0.0, 0.16], [0.08, 0.235], [0.18, 0.25], [0.28, 0.22], [0.38, 0.1], [0.4, 0]], hs);
  const M = at(c.x, c.y, c.z, 0, ry);
  w.put(G, w.maple, turn(f, 22, 3), M);
  const rx = 0.25 * hs, e = 0.01 * hs;
  const F = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * hs, y * hs]);
  for (const x of [-1, 1]) {
    if (eyes === "slit") w.put(G, w.ink, stroke(f, F([[x * 0.04, 0.2], [x * 0.08, 0.205], [x * 0.12, 0.198]]), leaf(0.03 * hs), e, rx, 8), M);
    else w.put(G, w.ink, stroke(f, F([[x * 0.04, 0.2], [x * 0.08, 0.186], [x * 0.12, 0.2]]), leaf(0.028 * hs), e, rx, 8), M);
    w.put(G, w.ink, stroke(f, F([[x * 0.03, 0.245], [x * 0.08, 0.262], [x * 0.13, 0.25]]), tail(0.035 * hs), e, rx, 8), M);
    w.put(G, w.rouge, blob(f, x * 0.14 * hs, 0.14 * hs, 0.04 * hs, 0.03 * hs, e * 0.7, rx), M);
  }
  return { f, M };
}

function gunner(w: Workshop, G: TransformNode): void {
  // he stands in the pot's mouth, the lid pushed up on his head, a bomb hugged to his chest
  const coatP = new Profile([[2.0, 0.42], [2.3, 0.44], [2.6, 0.42], [2.82, 0.34], [2.92, 0.2]]);
  w.put(G, w.oak, turn(coatP, 22, 2));
  w.put(G, w.leather, coat(coatP, k(2.36), k(2.44), 0.012, 22, 1));
  for (const y of [2.52, 2.7]) w.ball(G, w.brass, 0.035, 0, y, coatP.r(y) + 0.01, 8);
  const H = V(0, 2.88, 0.02);
  const { f, M } = head(w, G, H, 1.35, 0, "slit");
  // a gap-toothed grin
  w.put(G, w.ink, stroke(f, [[-0.09, 0.1], [0, 0.08], [0.09, 0.1]], leaf(0.04), 0.012, 0.34, 8), M);
  w.put(G, w.ivory, blob(f, 0.03, 0.095, 0.025, 0.018, 0.016, 0.34), M);
  // the lid for a helmet, tipped back, its knob on top and the tag flying from it
  const lid = new Profile([[0, 0.86], [0.04, 0.9], [0.1, 0.84], [0.2, 0.64], [0.3, 0.4], [0.36, 0.2], [0.38, 0]]);
  const LM = at(0, 3.25, -0.04, -0.14);
  w.put(G, w.team, turn(lid, 40, 3), LM);
  w.put(G, w.brass, coat(lid, k(0.0), k(0.05), 0.016, 40, 1), LM);
  w.put(G, w.ivory, coat(lid, k(0.18), k(0.24), 0.012, 40, 1), LM);
  const knob = new Profile([[0, 0.08], [0.06, 0.07], [0.1, 0.12], [0.2, 0.14], [0.27, 0.08], [0.3, 0]]);
  w.put(G, w.ivory, turn(knob, 18, 2), at(0, 0.36, 0).multiply(LM));
  const top = Vector3.TransformCoordinates(V(0, 0.64, 0), LM);
  const tagAt = V(top.x + 0.55, top.y + 0.05, top.z - 0.45);
  w.put(G, w.ivory, tube([top, V(top.x + 0.2, top.y + 0.18, top.z - 0.15), V(top.x + 0.4, top.y + 0.12, top.z - 0.32), tagAt], k(0.014), 5, 10));
  w.put(G, w.team, plate(roundRect(0.4, 0.3, 0.05, 2), 0.03, 0.01), at(tagAt.x + 0.12, tagAt.y - 0.12, tagAt.z - 0.06, 0, -0.9, 0.2));
  // arms round the bomb
  const B = V(0, 2.62, 0.62);
  bomb(w, G, 0.3, B);
  for (const sx of [-1, 1]) {
    const sh = V(sx * 0.4, 2.74, 0.04), el = V(sx * 0.48, 2.52, 0.4), hand = V(sx * 0.27, 2.6, 0.72);
    w.ball(G, w.walnut, 0.11, sh.x, sh.y, sh.z, 10);
    w.put(G, w.oak, tube([sh, el], k(0.1), 10));
    w.ball(G, w.walnut, 0.09, el.x, el.y, el.z, 10);
    w.put(G, w.maple, tube([el, hand], k(0.08), 10));
    w.ball(G, w.maple, 0.1, hand.x, hand.y, hand.z, 10);
  }
}

function driver(w: Workshop, G: TransformNode): void {
  // a brass porthole low on the front-left, the driver peering out of it in goggles
  const a = -0.62, y = 1.62, r = BODY.r(y);
  const P = V(Math.sin(a) * r, y, Math.cos(a) * r);
  const PM = at(P.x, P.y, P.z, Math.PI / 2 - 0.25, a);
  w.put(G, w.brass, turn(new Profile([[-0.06, 0.4], [-0.02, 0.46], [0.08, 0.46], [0.12, 0.4]]), 28, 1), PM);
  w.put(G, w.ink, turn(new Profile([[0.0, 0.0], [0.0, 0.4], [0.02, 0.4]]), 24, 1), PM);
  const out = V(Math.sin(a), 0, Math.cos(a));
  const H = P.add(out.scale(0.16)).add(V(0, -0.1, 0));
  const { f, M } = head(w, G, H, 1.25, a, "shut");
  // goggles pushed up on the brow, a leather cap with flaps
  const hs = 1.25, hr = 0.25 * hs;
  for (const x of [-1, 1]) {
    const gp = Vector3.TransformCoordinates(V(x * 0.1 * hs, 0.31 * hs, f.r(0.31 * hs) - 0.02), M);
    w.put(G, w.brass, turn(new Profile([[0, 0.08], [0.02, 0.09], [0.08, 0.08], [0.09, 0.0]]), 14, 1), at(gp.x, gp.y, gp.z, Math.PI / 2 - 0.5, a + x * 0.35));
  }
  w.put(G, w.leather, coat(f, k(0.27 * hs), k(0.405 * hs), 0.012, 24, 3), M);
  w.put(G, w.ink, stroke(f, [[-0.08, 0.11], [0, 0.125], [0.08, 0.11]], leaf(0.035), 0.012, hr, 8), M);
  // one fist on the porthole's rim
  const fist = P.add(out.scale(0.12)).add(V(Math.cos(a) * 0.36, -0.22, -Math.sin(a) * 0.36));
  w.ball(G, w.maple, 0.12, fist.x, fist.y, fist.z, 10);
}

function wheels(w: Workshop, R: TransformNode): void {
  // four china saucers on edge, team rims, a painted ring in the well, brass hubs on walnut axles
  const saucer = new Profile([[-0.1, 0.0], [-0.1, 0.26], [-0.06, 0.3], [-0.04, 0.34], [0.02, 0.55], [0.08, 0.7], [0.11, 0.76], [0.13, 0.72]]);
  const WY = 0.74;
  for (const z of [-1.0, 1.0]) {
    w.put(R, w.walnut, turn(new Profile([[-1.7, 0.08], [1.7, 0.08]]), 10, 1), at(0, WY, z, 0, 0, Math.PI / 2));
    for (const sx of [-1, 1]) {
      const M = at(sx * 1.62, WY, z, 0, 0, -sx * Math.PI / 2);
      w.put(R, w.ivory, turn(saucer, 36, 2), M);
      w.put(R, w.team, coat(saucer, k(0.075), k(0.13), 0.012, 40, 1), M);
      w.put(R, w.team, coat(saucer, k(-0.03), k(0.0), 0.01, 36, 1), M);
      w.put(R, w.brass, turn(new Profile([[0, 0.12], [0.05, 0.13], [0.1, 0.08], [0.13, 0]]), 14, 2), at(sx * 1.72, WY, z, 0, 0, -sx * Math.PI / 2));
    }
  }
}

function build(ctx: DesignContext): void {
  if (ctx.crew) return;
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  const turret = find(root, "tankTurretBase");
  const G = new TransformNode("teapot", ctx.scene);
  G.parent = turret ?? root;
  if (turret) G.position.set(-turret.position.x, -turret.position.y, -turret.position.z);
  G.scaling.setAll(S);
  const R = new TransformNode("teapot_wheels", ctx.scene);
  R.parent = root;
  R.scaling.setAll(S);
  pot(w, G);
  gunner(w, G);
  driver(w, G);
  wheels(w, R);
  w.finish();

  // the game's muzzle and smoke onto the spout's mouth
  const tp = turret ? turret.position : Vector3.Zero();
  const mz = MOUTH.scale(S).subtract(tp);
  find(root, "legacy_tank_muzzle_socket")?.position.set(mz.x, mz.y, mz.z);
  const sm = TIP.scale(S).subtract(tp);
  find(root, "legacy_tank_smoke_socket")?.position.set(sm.x, sm.y, sm.z);
}

const design: UnitDesign = { build };
export default design;
