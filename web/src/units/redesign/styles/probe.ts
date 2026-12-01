import { Color3, MeshBuilder } from "@babylonjs/core";
import type { ArtStyle, DesignContext } from "../kit";
// Rig probe: boxes on every joint, a red +X, green +Y, blue +Z stick in each hand.
function build(ctx: DesignContext): void {
  const { body: b, scene, m } = ctx;
  console.log("RIG", ctx.unitId, JSON.stringify(m));
  const grey = ctx.mat("cloth", new Color3(0.5, 0.5, 0.5));
  const box = (w: number, h: number, d: number) => MeshBuilder.CreateBox("p", { width: w, height: h, depth: d }, scene);
  ctx.add(box(0.4, m.torso, 0.25), b.torso, grey).position.y = m.torso / 2;
  ctx.add(box(0.3, m.headH, 0.3), b.neck, grey).position.y = m.headH / 2;
  for (const [sh, el] of [[b.leftShoulder, b.leftElbow], [b.rightShoulder, b.rightElbow]] as const) {
    ctx.add(box(0.1, m.upperArm, 0.1), sh, grey).position.y = -m.upperArm / 2;
    ctx.add(box(0.1, m.foreArm, 0.1), el, grey).position.y = -m.foreArm / 2;
  }
  for (const [hp, kn] of [[b.leftHip, b.leftKnee], [b.rightHip, b.rightKnee]] as const) {
    ctx.add(box(0.14, m.thigh, 0.14), hp, grey).position.y = -m.thigh / 2;
    ctx.add(box(0.14, m.shin, 0.14), kn, grey).position.y = -m.shin / 2;
  }
  for (const hand of [b.rightHand, b.leftHand]) {
    const ax = (c: Color3, x: number, y: number, z: number) => { const q = ctx.add(box(0.04 + x * 0.5, 0.04 + y * 0.5, 0.04 + z * 0.5), hand, ctx.mat("cloth", c)); q.position.set(x * 0.25, y * 0.25, z * 0.25); };
    ax(Color3.Red(), 1, 0, 0); ax(Color3.Green(), 0, 1, 0); ax(Color3.Blue(), 0, 0, 1);
  }
}
const style: ArtStyle = { name: "probe", units: Object.fromEntries(["medieval.knight", "medieval.squire", "dynasty.samurai", "good.celestial_aegis"].map((id) => [id, { build }])) };
export default style;
