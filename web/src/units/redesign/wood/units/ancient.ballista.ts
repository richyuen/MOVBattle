import { TransformNode, Vector3 } from "@babylonjs/core";
import type { DesignContext, UnitDesign } from "../../kit";
import { type Pt, Profile, turn, coat, tube, plate, stroke, blob, at, Workshop, k, leaf } from "../shop";

// The siege tortoise: a fat pull-along toy tortoise, its enamelled shell scuted in ivory, plodding on four stumpy
// legs with a giant recurve crossbow swivel-mounted on its back, one huge brass-headed bolt laid on the stock and the
// string cocked. Its sleepy head pokes out underneath the bow. Riding behind on a saddle stool, a bald bearded little
// engineer in a laurel wreath grips the spade handles and squints one eye down the bolt.
//
// A vehicle rig: the humanoid joints sit at one point, so everything is built on a still node of our own under the root (+Z front,
// ground at y 0). The old crewman's nodes are left alone (his meshes are hidden). The game flies a copy of
// `ballistaLoadedBolt` and hides that node through the reload, so only the bolt itself hangs on it; the node and the
// sockets are moved onto this crossbow.

const find = (root: TransformNode, name: string): TransformNode | undefined =>
  (root.getDescendants(false) as TransformNode[]).find((n) => n.name === name);

const G = 1.3;

function build(ctx: DesignContext): void {
  const w = new Workshop(ctx);
  const root = ctx.body.root;
  // the whole machine is built on one still node of our own, scaled up so the engine stands as big as its price
  const R = new TransformNode("tortoise_rig", ctx.scene);
  R.parent = root;
  R.scaling.setAll(G);

  // ---- the shell: a turned dome stretched long, dipped in enamel, ivory seams between the scutes
  const SM = at(0, 0.3, -0.25, 0, 0, 0, 1, 1, 1.25);
  const shell = new Profile([[0, 0.8], [0.05, 0.84], [0.1, 0.83], [0.2, 0.78], [0.35, 0.68], [0.5, 0.52], [0.62, 0.32], [0.68, 0.14], [0.7, 0]]);
  w.put(R, w.maple, turn(shell, 28, 3), SM);
  w.put(R, w.team, coat(shell, (a) => 0.125 + 0.012 * Math.sin(a * 6 + 1), k(0.7), 0.012, 28, 7), SM);
  w.put(R, w.walnut, coat(shell, k(0.0), k(0.045), 0.008, 28, 1), SM);
  // the rim plates: ink notches round the bare band
  for (let j = 0; j < 16; j++) {
    const a = (j / 16) * Math.PI * 2 + 0.2;
    w.put(R, w.ink, stroke(shell, [[a, 0.05], [a, 0.118]], k(0.022), 0.006, 1, 3), SM);
  }
  // scute seams: a ring round the shoulder, eight seams below it and five above
  w.put(R, w.ivory, coat(shell, k(0.41), k(0.43), 0.018, 28, 1), SM);
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
    w.put(R, w.ivory, stroke(shell, [[a, 0.13], [a + 0.05, 0.27], [a, 0.42]], k(0.024), 0.018, 1, 6), SM);
  }
  for (let j = 0; j < 5; j++) {
    const a = (j / 5) * Math.PI * 2;
    w.put(R, w.ivory, stroke(shell, [[a, 0.42], [a, 0.6]], k(0.022), 0.018, 1, 4), SM);
  }
  // enamel knocked off here and there
  w.put(R, w.maple, blob(shell, 2.1, 0.3, 0.07, 0.035, 0.017, 1, 0.3, 2), SM);
  w.put(R, w.maple, blob(shell, -1.0, 0.52, 0.06, 0.03, 0.017, 1, 0.3, 5), SM);
  w.put(R, w.maple, blob(shell, 4.0, 0.2, 0.05, 0.03, 0.017, 1, 0.3, 7), SM);

  // ---- four stumpy legs, splayed, ivory toenails
  const legP = new Profile([[0, 0.15], [0.03, 0.175], [0.08, 0.165], [0.17, 0.13], [0.3, 0.12], [0.44, 0.13]]);
  for (const sx of [-1, 1]) for (const z of [0.3, -0.85]) {
    const x = sx * 0.68, LM = at(x, 0, z, 0, 0, sx * 0.1);
    w.ball(R, w.maple, 0.15, x - sx * 0.04, 0.42, z, 10);
    w.put(R, w.maple, turn(legP, 12, 2), LM);
    w.put(R, w.walnut, coat(legP, k(0.11), k(0.14), 0.006, 12, 1), LM);
    const fz = z > 0 ? 1 : -1;
    for (const t of [-0.06, 0.06]) w.ball(R, w.ivory, 0.036, x + t, 0.035, z + fz * 0.13, 6);
  }

  // ---- the head: a sleepy round bead on a wrinkled neck, a team skullcap
  w.put(R, w.maple, tube([new Vector3(0, 0.45, 0.5), new Vector3(0, 0.55, 0.82), new Vector3(0, 0.66, 1.0)], (t) => 0.13 - 0.03 * t, 12, 8));
  const head = new Profile([[-0.04, 0], [-0.02, 0.1], [0.04, 0.17], [0.12, 0.2], [0.2, 0.19], [0.27, 0.15], [0.33, 0]]);
  const hM = at(0, 0.66, 1.08);
  w.put(R, w.maple, turn(head, 18, 3), hM);
  w.put(R, w.team, coat(head, (a) => 0.235 + 0.03 * Math.cos(a), k(0.33), 0.008, 20, 4), hM);
  w.put(R, w.ivory, coat(head, (a) => 0.225 + 0.03 * Math.cos(a), (a) => 0.245 + 0.03 * Math.cos(a), 0.012, 20, 1), hM);
  const hr = 0.2, e = 0.008;
  for (const x of [-1, 1]) {
    // closed, contented eyes with three lashes each
    w.put(R, w.ink, stroke(head, [[x * 0.035, 0.175], [x * 0.07, 0.158], [x * 0.11, 0.172]], leaf(0.02), e, hr, 8), hM);
    for (const t of [0.05, 0.075, 0.1]) w.put(R, w.ink, stroke(head, [[x * t, 0.162], [x * (t + 0.006), 0.145]], k(0.008), e, hr, 2), hM);
    w.put(R, w.rouge, blob(head, x * 0.13, 0.11, 0.03, 0.02, e * 0.7, hr), hM);
    w.put(R, w.ink, blob(head, x * 0.025, 0.125, 0.01, 0.008, e, hr), hM);
  }
  // a wide flat beak of a smile
  w.put(R, w.ink, stroke(head, [[-0.12, 0.085], [-0.06, 0.065], [0, 0.06], [0.06, 0.065], [0.12, 0.085]], leaf(0.016), e, hr, 12), hM);
  // a stubby tail
  w.put(R, w.maple, turn(new Profile([[0, 0.07], [0.08, 0.05], [0.18, 0]]), 10, 2), at(0, 0.38, -1.22, -Math.PI / 2 - 0.4));

  // ---- the swivel mount on the crown of the shell
  const pZ = -0.15;
  const ped = new Profile([[0.9, 0.24], [0.95, 0.26], [0.99, 0.2], [1.06, 0.11], [1.17, 0.09], [1.27, 0.11], [1.34, 0.14], [1.4, 0.12]]);
  w.put(R, w.walnut, turn(ped, 20, 2), at(0, 0, pZ));
  w.put(R, w.brass, coat(ped, k(0.94), k(0.99), 0.008, 20, 1), at(0, 0, pZ));
  w.put(R, w.brass, coat(ped, k(1.28), k(1.33), 0.008, 20, 1), at(0, 0, pZ));

  // ---- the crossbow: a long turned stock, a brass riser, team recurve arms, a cocked string
  const SY = 1.43;
  const stock = new Profile([[-0.66, 0.045], [-0.62, 0.085], [-0.54, 0.08], [-0.42, 0.068], [0.62, 0.062], [0.7, 0.08], [0.8, 0.085], [0.86, 0.05]]);
  const stM = at(0, SY, 0, Math.PI / 2);
  w.put(R, w.maple, turn(stock, 14, 2), stM);
  for (const y of [-0.5, -0.2, 0.3]) w.put(R, w.walnut, coat(stock, k(y), k(y + 0.035), 0.006, 14, 1), stM);
  // the riser: a turned brass-capped boss across the front
  const riser = new Profile([[-0.22, 0.07], [-0.18, 0.095], [-0.08, 0.085], [0, 0.1], [0.08, 0.085], [0.18, 0.095], [0.22, 0.07]]);
  w.put(R, w.walnut, turn(riser, 14, 2), at(0, SY + 0.02, 0.72, 0, 0, Math.PI / 2));
  w.put(R, w.brass, coat(riser, k(-0.03), k(0.03), 0.008, 14, 1), at(0, SY + 0.02, 0.72, 0, 0, Math.PI / 2));
  const tips: Vector3[] = [];
  for (const sx of [-1, 1]) {
    const arm = [new Vector3(sx * 0.18, SY + 0.02, 0.72), new Vector3(sx * 0.48, SY + 0.04, 0.64), new Vector3(sx * 0.78, SY + 0.07, 0.48), new Vector3(sx * 0.98, SY + 0.09, 0.4), new Vector3(sx * 1.1, SY + 0.1, 0.5)];
    w.put(R, w.team, tube(arm, (t) => 0.085 - 0.045 * t, 10, 14));
    // brass ferrules and a turned nock with a brass ball at each tip
    w.put(R, w.brass, tube([new Vector3(sx * 0.2, SY + 0.02, 0.72), new Vector3(sx * 0.27, SY + 0.025, 0.7)], k(0.092), 12));
    const tip = arm[4];
    w.put(R, w.maple, turn(new Profile([[0, 0.045], [0.05, 0.05], [0.09, 0.03], [0.12, 0.04]]), 10, 1), at(tip.x, tip.y - 0.02, tip.z, 0.15, 0, -sx * 0.3));
    w.ball(R, w.brass, 0.04, tip.x + sx * 0.03, tip.y + 0.09, tip.z, 10);
    tips.push(new Vector3(tip.x - sx * 0.01, tip.y + 0.02, tip.z - 0.02));
  }
  // the string, drawn back to the brass claw
  const nut = new Vector3(0, SY + 0.09, -0.12);
  w.put(R, w.ink, tube([tips[0], nut, tips[1]], k(0.014), 6));
  w.put(R, w.brass, turn(new Profile([[0, 0.05], [0.05, 0.055], [0.09, 0.04], [0.11, 0]]), 12, 2), at(0, SY + 0.03, -0.12));
  // a brass ring sight to squint through
  w.put(R, w.brass, tube([new Vector3(0, SY + 0.05, -0.38), new Vector3(0, SY + 0.2, -0.38)], k(0.012), 6));
  const sight: Vector3[] = Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return new Vector3(Math.cos(a) * 0.045, SY + 0.25 + Math.sin(a) * 0.045, -0.38); });
  w.put(R, w.brass, tube(sight, k(0.01), 6));
  // the spade grips at the back
  w.put(R, w.walnut, turn(new Profile([[-0.2, 0.035], [0.2, 0.035]]), 10, 1), at(0, SY, -0.62, 0, 0, Math.PI / 2));
  const grips: Vector3[] = [];
  for (const sx of [-1, 1]) {
    const g0 = new Vector3(sx * 0.2, SY, -0.62), g1 = new Vector3(sx * 0.24, SY - 0.06, -0.76);
    w.put(R, w.walnut, tube([g0, g1], k(0.03), 8));
    w.put(R, w.maple, turn(new Profile([[0, 0.04], [0.03, 0.05], [0.1, 0.045], [0.13, 0.05], [0.15, 0]]), 10, 2), at(g1.x, g1.y, g1.z, -Math.PI / 2 - 0.4));
    w.ball(R, w.brass, 0.04, sx * 0.2, SY, -0.62, 8);
    grips.push(new Vector3(g1.x, g1.y - 0.03, g1.z - 0.05));
  }

  // ---- the rider on his saddle stool
  const cz = -1.04, seat = 1.07;
  w.put(R, w.walnut, turn(new Profile([[0.6, 0.05], [0.66, 0.06], [0.97, 0.04], [1.03, 0.06]]), 10, 2), at(0, 0, cz));
  w.put(R, w.leather, turn(new Profile([[1.01, 0.12], [1.04, 0.15], [1.07, 0.14], [1.09, 0.0]]), 18, 2), at(0, 0, cz));
  const body = new Profile([[0, 0.13], [0.04, 0.155], [0.13, 0.16], [0.22, 0.14], [0.3, 0.12], [0.34, 0.08], [0.36, 0.0]]);
  const bM = at(0, seat, cz, 0.12);
  w.put(R, w.ivory, turn(body, 16, 3), bM);
  w.put(R, w.leather, coat(body, k(0.09), k(0.13), 0.01, 18, 1), bM);
  w.put(R, w.team, coat(body, k(0.25), (a) => 0.33 + 0.008 * Math.sin(a * 5), 0.014, 20, 3), bM);
  // head: a bald bead, a great walnut beard, a brass laurel wreath, one eye screwed shut
  const hd = new Profile([[-0.03, 0.06], [0.0, 0.1], [0.07, 0.135], [0.15, 0.14], [0.22, 0.115], [0.27, 0]]);
  const dM = at(0, seat + 0.36, cz + 0.04);
  w.put(R, w.maple, turn(hd, 16, 3), dM);
  const dr = 0.14;
  w.put(R, w.walnut, turn(new Profile([[-0.16, 0], [-0.12, 0.05], [-0.05, 0.08], [0.02, 0.07], [0.05, 0]]), 12, 2), at(0, seat + 0.42, cz + 0.13, 0.5));
  w.put(R, w.ink, stroke(hd, [[-0.1, 0.17], [-0.065, 0.165], [-0.03, 0.16]], leaf(0.012), 0.006, dr, 6), dM);
  w.put(R, w.ink, stroke(hd, [[0.03, 0.165], [0.06, 0.15], [0.095, 0.163]], leaf(0.016), 0.006, dr, 6), dM);
  w.put(R, w.ink, stroke(hd, [[-0.1, 0.2], [-0.03, 0.19]], leaf(0.012), 0.006, dr, 4), dM);
  w.put(R, w.ink, stroke(hd, [[0.03, 0.21], [0.1, 0.19]], leaf(0.012), 0.006, dr, 4), dM);
  w.ball(R, w.rouge, 0.025, 0, seat + 0.36 + 0.12, cz + 0.04 + 0.14, 8);
  const wreath: Vector3[] = Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return new Vector3(Math.sin(a) * 0.122, seat + 0.36 + 0.2 + 0.015 * Math.cos(a), cz + 0.04 + Math.cos(a) * 0.122); });
  w.put(R, w.brass, tube(wreath, k(0.01), 5));
  const leafPt: Pt[] = [[0, -0.04], [0.016, -0.015], [0.012, 0.015], [0, 0.04], [-0.012, 0.015], [-0.016, -0.015]];
  for (let j = 0; j < 7; j++) {
    const a = (j / 7) * Math.PI * 2 + Math.PI / 7;
    w.put(R, w.brass, plate(leafPt, 0.008, 0.003), at(Math.sin(a) * 0.135, seat + 0.36 + 0.215, cz + 0.04 + Math.cos(a) * 0.135, 0, a, (j % 2 ? 0.7 : -0.7)));
  }
  // arms out to the grips, legs astride the shell
  for (const [i, sx] of [[0, -1], [1, 1]] as const) {
    const sh = new Vector3(sx * 0.15, seat + 0.27, cz + 0.02), hand = grips[i];
    const el = new Vector3(sx * 0.25, seat + 0.18, (sh.z + hand.z) / 2);
    w.ball(R, w.walnut, 0.05, sh.x, sh.y, sh.z, 10);
    w.put(R, w.maple, tube([sh, el, hand], k(0.035), 8, 8));
    w.ball(R, w.walnut, 0.04, el.x, el.y, el.z, 8);
    w.ball(R, w.maple, 0.05, hand.x, hand.y, hand.z, 10);
    const hip = new Vector3(sx * 0.08, seat + 0.03, cz), knee = new Vector3(sx * 0.26, seat - 0.02, cz + 0.2), foot = new Vector3(sx * 0.4, 0.8, cz + 0.32);
    w.put(R, w.maple, tube([hip, knee, foot], k(0.042), 8, 8));
    w.ball(R, w.walnut, 0.05, knee.x, knee.y, knee.z, 8);
    w.put(R, w.walnut, turn(new Profile([[0, 0.05], [0.04, 0.06], [0.1, 0.04], [0.14, 0]]), 10, 2), at(foot.x, foot.y, foot.z, Math.PI / 2 - 0.5, 0, 0, 1, 1, 1));
  }
  w.finish();

  // ---- the bolt, on the game's loaded-bolt node (it flies a copy of it, and hides it through the reload)
  const B = find(root, "ballistaLoadedBolt");
  if (B) {
    const by = (SY + 0.108) * G, bz = 0.4 * G;
    const d = new Vector3(0, by - B.position.y, bz - B.position.z);
    B.position.addInPlace(d);
    const impact = find(root, "ballista_impact_socket");
    if (impact) impact.position.addInPlace(d);
    const socket = find(root, "ballista_bolt_socket");
    if (socket) socket.position.set(0, by, bz + 1.02 * G);
    const v = new Workshop(ctx), S = at(0, 0, 0, 0, 0, 0, G);
    const shaft = new Profile([[-0.56, 0.035], [-0.54, 0.045], [0.66, 0.045]]);
    v.put(B, v.oak, turn(shaft, 10, 1), S);
    v.put(B, v.ivory, coat(shaft, k(-0.12), k(-0.07), 0.006, 10, 1), S);
    v.put(B, v.ivory, coat(shaft, k(0.46), k(0.51), 0.006, 10, 1), S);
    const headP = new Profile([[0.62, 0.05], [0.66, 0.085], [0.72, 0.11], [0.8, 0.1], [1.02, 0]]);
    v.put(B, v.brass, turn(headP, 4, 3), at(0, 0, 0, 0, Math.PI / 4).multiply(S));
    for (let j = 0; j < 4; j++) {
      const vane: Pt[] = [[0.02, -0.55], [0.17, -0.58], [0.15, -0.4], [0.02, -0.22]];
      v.put(B, v.team, plate(vane, 0.016, 0.005), at(0, 0, 0, 0, Math.PI / 4 + (j * Math.PI) / 2).multiply(S));
    }
    v.finish();
  }
}

const design: UnitDesign = { build };
export default design;
