// How what is not a man falls (render/polish.ts "falls"), drawn only. A man dies as a ragdoll. A mammoth, a cart or a cannon has none, and once dead it stood there as
// good as new among the men who had killed it; a horse or a raptor hangs from the hips of its rider's ragdoll, and was stood on its tail or its nose, half in the ground.
//
// They are toys, and go down as a toy does that is knocked over: on its side, in the place it stood on, so that it falls on no one round it, and toward the side with more
// room. How far over it comes to lie is worked out from its own outline, seen from the front: on the face it lies on most firmly. A great beast's legs give way as it goes,
// and a tank smokes.
//
// It is part of render/unitLife.ts, which asks for it: written onto the root before a drawn frame and put back after, over the ragdolls' pose and the terrain's lift. Where a
// thing is follows from how long it has been dead by the world clock, so a paused battle holds it in mid-fall and a capture that steps a second at a time finds it where it lies.
import { Quaternion, Vector3 } from "@babylonjs/core";
import type { AbstractMesh, TransformNode } from "@babylonjs/core";
import type { RuntimeUnit } from "../units/runtimeUnit";
import { groundHeightAt, groundRolls } from "../map/terrain";
import type { Heap, Lump } from "../ui/battleView";
import { worldNow } from "../units/worldNow";

/** `hips`: a ragdoll has him, and he is held as he died, his hips as he was built. `smokes`: from the top of it */
interface Way { hips?: boolean; smokes?: boolean }
const SIDE: Way = {}, HIPS: Way = { hips: true }, WRECK: Way = { smokes: true };
const WAYS: Record<string, Way> = {
  "tribal.mammoth": SIDE, "good.sacred_elephant": SIDE,
  "medieval.catapult": SIDE, "spooky.pumpkin_catapult": SIDE, "ancient.ballista": SIDE, "dynasty.hwacha": SIDE, "pirate.cannon": SIDE, "secret.bomb_cannon": SIDE,
  "secret.gatling_gun": SIDE, "farmer.wheelbarrow": SIDE, "legacy.chariot": SIDE, "viking.longship": SIDE,
  "legacy.tank": WRECK, "renaissance.da_vinci_tank": WRECK,
  "renaissance.jouster": HIPS, "wild_west.lasso": HIPS, "secret.raptor": HIPS,
};
/** The mounts that are actors of their own, by the special that draws them: they lie by their fallen rider */
const MOUNTS = new Set(["mount_horse", "raptor_mount"]);

/** Down in .base s and .tall more for the root of its height; it starts slowly (.slow). It rocks back .rock rad once, for .beat s, and once more a quarter as far */
const FALL = { base: 0.12, tall: 0.34, slow: 2.4, rock: 0.13, beat: 0.27 };
/** How steep a face may stand and be lain on, rad; and a horse lies on its flank, or it seemed to crouch on a leg it was propped up by */
const FACES = { from: 0.7, to: 2.4, flank: 1.5 };
/** A beast's legs as they give: the fore ones out before it, the hind ones behind, each a little otherwise (hip, knee); its head goes on down once it lies */
const LEGS: Record<string, [number, number]> = { m_fl_hip: [-0.5, 0.35], m_fr_hip: [-0.72, 0.6], m_bl_hip: [0.55, -0.3], m_br_hip: [0.36, -0.5] };
const HEAD = { side: 0.2, nod: 0.14 };
/** A wreck smokes every .every s for .last s, less and less */
const SMOKE = { every: 0.13, last: 9 };
/** How many places along it the cloud that takes it away comes from */
const CLOUD = 5;
/** How it is told of to a camera that has to see past it: in patches of ground this wide, and steps of height, m */
const PATCH = 0.6, STEP = 0.4;

interface Fall {
  since: number; way: Way;
  /** The middle it turns about and the corners it may come to lie on, seen from the front: metres from the root, straight up */
  mx: number; my: number; corners: number[][];
  /** Toward its right (1) or its left; how far over it lies, and how long it is on its way. Its height, and how far it reaches behind and before the root */
  side: 1 | -1; rest: number; time: number; tall: number; length: [number, number];
  /** The heading it died on, for one whose ragdoll turns the root meanwhile */
  yaw: number;
  /** How many pieces it was measured by, and the biggest of them: when that goes, all of it has been cleared away */
  pieces: number; body: AbstractMesh; gone: boolean;
  legs: { hip: TransformNode; knee: TransformNode; by: [number, number] }[]; neck: TransformNode | null;
  /** The turns of his joints as he died, where a ragdoll has them */
  held: { joint: TransformNode; turn: Quaternion }[];
  landed: boolean; smoked: number;
  /** What of it stands where once it lies, if that has been asked for */
  heap?: Heap;
}

const ease = (u: number): number => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
const turnOf = (n: TransformNode): Quaternion => n.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z);
const named = (root: TransformNode, name: string): TransformNode | undefined => root.getDescendants(false, (n) => n.name === name)[0] as TransformNode | undefined;

export class KeelOver {
  private falls = new WeakMap<RuntimeUnit, Fall | null>();
  private hips = new WeakMap<RuntimeUnit, Vector3>();
  /** Something has come down there: how big it is, m. It smokes there. What lay there has been cleared away (called for a few places along it): it blinked out */
  onThud: ((x: number, y: number, z: number, size: number) => void) | null = null;
  onSmoke: ((x: number, y: number, z: number, size: number) => void) | null = null;
  onGone: ((x: number, y: number, z: number, size: number) => void) | null = null;

  /** `keep` notes a node's place and turn, to be put back after the frame */
  constructor(private keep: (node: TransformNode) => void) {}

  /** A unit seen alive: it stands, and so do its hips */
  stands(unit: RuntimeUnit): void {
    this.falls.delete(unit);
    if (!this.hips.has(unit)) this.hips.set(unit, unit.body.hip.position.clone());
  }

  /** Whether the dead `unit` has been cleared away */
  gone(unit: RuntimeUnit): boolean { return this.falls.get(unit)?.gone === true; }

  /** How `unit` falls, if it is one that falls so */
  private wayOf(unit: RuntimeUnit): Way | undefined {
    return unit.linkedRelation === "mount" && MOUNTS.has(unit.visualConfig.special) ? HIPS : unit.linkedParent ? undefined : WAYS[unit.definition.id];
  }

  /** Where the dead `unit` lies, or will in a moment, for a camera to keep out of: its middle, how far it reaches round that and how high. Null for a man, and for what has been cleared away */
  lying(unit: RuntimeUnit): { x: number; z: number; r: number; h: number; heap?: Heap } | null {
    const f = this.falls.get(unit), at = unit.body.root.position;
    if (f?.gone || !this.wayOf(unit)) return null;
    if (!f) { const tall = unit.body.metrics.overallHeight; return { x: at.x, z: at.z, r: Math.max(unit.collisionBodyRadius, tall * 0.6), h: tall * 0.7 }; }
    const [low, high] = reach(f, f.rest), [left, right] = reach(f, f.rest - (f.side * Math.PI) / 2), aside = f.mx + (left + right) / 2, along = (f.length[0] + f.length[1]) / 2;
    const sin = Math.sin(f.yaw), cos = Math.cos(f.yaw);
    return { x: at.x + sin * along + cos * aside, z: at.z + cos * along - sin * aside, r: (right - left + f.length[1] - f.length[0]) / 4, h: high - low, heap: f.heap };
  }

  /**
   * Finds out what of the dead `unit` will stand where once it lies, for `lying` to tell: it is laid down, looked at, and is to be put back at once, before a frame is drawn. The
   * winners' shot is chosen as the last of them falls, and a disc about all of a mammoth takes in the men at its flanks, who have just killed it: they counted as in plain sight behind it
   */
  measure(unit: RuntimeUnit, clock: number, units: readonly RuntimeUnit[]): void {
    const root = unit.body.root, at = root.position.clone();
    this.write(unit, clock, units, true);
    const f = this.falls.get(unit), lies = f ? this.lying(unit) : null;
    if (!f || !lies) return;
    const lumps = patches(piecesOf(root), at.y, groundHeightAt(at.x, at.z));
    f.heap = { round: Math.max(0, ...lumps.map((l) => Math.hypot(l.x - lies.x, l.z - lies.z) + l.r)), lumps };
  }

  /** The dead `unit` as it goes down or lies, if it is one that falls so; `settled`, as it will lie in the end, with nothing made of it */
  write(unit: RuntimeUnit, clock: number, units: readonly RuntimeUnit[], settled = false): void {
    let f = this.falls.get(unit);
    if (f === null || f?.gone) return;
    const way = f?.way ?? this.wayOf(unit), mount = !!unit.linkedParent;
    if (!way) { this.falls.set(unit, null); return; }
    const root = unit.body.root, at = root.position.clone(), yaw = f && way.hips ? f.yaw : root.rotation.y;
    if (f && !f.body.isVisible) {
      if (settled) return;
      f.gone = true;
      const [low, high] = reach(f, f.rest), sin = Math.sin(yaw), cos = Math.cos(yaw);
      for (let i = 0; i < CLOUD; i++) {
        const along = f.length[0] + (f.length[1] - f.length[0]) * ((i + 0.5) / CLOUD), aside = (i % 2 ? 0.2 : -0.2) * (high - low);
        this.onGone?.(at.x + sin * along + cos * aside, (high - low) * (i % 2 ? 0.2 : 0.45), at.z + cos * along - sin * aside, high - low);
      }
      return;
    }
    this.keep(root);
    root.rotationQuaternion = Quaternion.RotationAxis(Vector3.Up(), yaw);
    const held = f?.held ?? (!way.hips || mount ? [] : unit.body.allJoints.filter((j) => j !== root && j !== unit.body.hip).map((joint) => ({ joint, turn: turnOf(joint) })));
    if (way.hips) {
      const hip = unit.body.hip;
      this.keep(hip);
      hip.rotationQuaternion = null; hip.rotation.setAll(0);
      hip.position.copyFrom(this.hips.get(unit) ?? hip.position);
      for (const { joint, turn } of held) { this.keep(joint); joint.rotationQuaternion = turn; }
    }
    // Its shape, taken as it dies, and again if some of it is put out of sight just after (a rider who has got off)
    if (!f || clock - f.since < 0.3) {
      const pieces = piecesOf(root);
      if (pieces.length === 0) return;
      if (!f || f.pieces !== pieces.length) {
        const side = f?.side ?? this.room(unit, units, yaw), beast = named(root, "m_neck") ?? null;
        const length: [number, number] = [0, 0], corners = outline(root, pieces, length);
        f = { ...restOf(corners, side), length, since: f?.since ?? clock, way, side, yaw, pieces: pieces.length, gone: false, neck: beast,
          body: pieces.reduce((a, b) => (b.getTotalVertices() > a.getTotalVertices() ? b : a)),
          legs: beast ? Object.keys(LEGS).flatMap((name) => { const hip = named(root, name), knee = hip?.getChildren((n) => /_knee$/.test(n.name), true)[0] as TransformNode | undefined; return hip && knee ? [{ hip, knee, by: LEGS[name] }] : []; }) : [],
          held, landed: false, smoked: clock, heap: f?.heap };
        if (way.hips) f.rest = Math.max(f.rest, FACES.flank);
        this.falls.set(unit, f);
      }
    }
    // As high as keeps every corner out of the ground, and lying with the slope once it is down
    const t = settled ? f.time + 9 : clock - f.since, over = tilt(f, t), [low, high] = reach(f, over), u = Math.min(1, t / f.time), roll = Quaternion.RotationAxis(Vector3.Forward(), -f.side * over);
    const lean = Quaternion.Slerp(Quaternion.Identity(), Quaternion.FromUnitVectorsToRef(Vector3.Up(), slopeAt(at.x, at.z, Math.max(1, f.tall * 0.4)), new Quaternion()), u);
    const turn = lean.multiply(root.rotationQuaternion), all = turn.multiply(roll);
    const middle = new Vector3(f.mx, -low, 0).rotateByQuaternionToRef(turn, new Vector3()).addInPlace(at);
    root.rotationQuaternion = all;
    root.position.copyFrom(middle).subtractInPlace(new Vector3(f.mx, f.my, 0).rotateByQuaternionToRef(all, new Vector3()));
    this.give(f, t);
    if (settled) return;
    if (!f.landed && u >= 1 && at.y - groundHeightAt(at.x, at.z) < 0.4) { f.landed = true; this.onThud?.(at.x, 0, at.z, f.tall); }
    if (way.smokes && t > f.time * 0.5 && t < SMOKE.last && clock - f.smoked > SMOKE.every) {
      f.smoked = clock;
      this.onSmoke?.(at.x, (high - low) * 0.9, at.z, 1 - (0.75 * t) / SMOKE.last);
    }
  }

  /** A great beast's legs and head (vehicleBuilder.ts buildMammoth's joints) */
  private give(f: Fall, t: number): void {
    if (!f.neck) return;
    const legs = ease(t / (f.time * 0.8)), head = ease((t - f.time * 0.75) / 0.45);
    for (const { hip, knee, by } of f.legs) {
      this.keep(hip); this.keep(knee);
      hip.rotation.x += by[0] * legs;
      knee.rotation.x += by[1] * legs;
    }
    this.keep(f.neck);
    f.neck.rotation.y += f.side * HEAD.side * head;
    f.neck.rotation.x += HEAD.nod * head;
  }

  /** The side of it with fewer of the living by it: they stood there to strike it */
  private room(unit: RuntimeUnit, units: readonly RuntimeUnit[], yaw: number): 1 | -1 {
    const p = unit.body.root.position, far = unit.definition.collisionRadius + 4;
    let right = 0;
    for (const o of units) {
      if (o === unit || o.isDead || o.linkedParent) continue;
      const q = o.body.root.position, dx = q.x - p.x, dz = q.z - p.z;
      if (dx * dx + dz * dz <= far * far) right += Math.sign(dx * Math.cos(yaw) - dz * Math.sin(yaw));
    }
    return right > 0 || (right === 0 && Math.sin(p.x * 7.13 + p.z * 3.71) > 0) ? -1 : 1;
  }
}

/** What of a unit is there to be seen */
const piecesOf = (root: TransformNode): AbstractMesh[] => (root.getChildMeshes(false) as AbstractMesh[]).filter((m) => m.isVisible && m.layerMask !== 0 && m.isEnabled() && m.getTotalVertices() > 0 && !/^life(Chip|Nock)/.test(m.name));

/** What of `pieces` stands over each patch of ground, from what height to what: they lie on `floor`, and the ground is drawn at `ground` */
function patches(pieces: AbstractMesh[], floor: number, ground: number): Lump[] {
  const over = new Map<number, number>(), v = new Vector3(), out: Lump[] = [];
  let key = -1, bits = 0;
  const note = (x: number, y: number, z: number): void => {
    const there = (Math.floor(x / PATCH) + 2048) * 4096 + Math.floor(z / PATCH) + 2048, bit = 1 << Math.min(30, Math.max(0, Math.floor((y - floor) / STEP)));
    if (there !== key) { key = there; bits = over.get(key) ?? 0; }
    if (!(bits & bit)) over.set(key, (bits |= bit));
  };
  for (const m of pieces) {
    const p = m.getVerticesData("position"), ix = m.getIndices(), w = worldNow(m);
    if (!p || !ix) continue;
    const at = new Float32Array(p.length);
    for (let i = 0; i + 2 < p.length; i += 3) { Vector3.TransformCoordinatesFromFloatsToRef(p[i], p[i + 1], p[i + 2], w, v); at[i] = v.x; at[i + 1] = v.y; at[i + 2] = v.z; }
    for (let i = 0; i + 2 < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, x = at[a], y = at[a + 1], z = at[a + 2];
      const bx = at[b] - x, by = at[b + 1] - y, bz = at[b + 2] - z, cx = at[c] - x, cy = at[c + 1] - y, cz = at[c + 2] - z;
      const long = Math.max(bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz), n = long < STEP * STEP ? 0 : Math.min(24, Math.ceil(Math.sqrt(long) / STEP)); // (of a small face its corner is enough)
      for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const s = n && i / n, t = n && j / n; note(x + bx * s + cx * t, y + by * s + cy * t, z + bz * s + cz * t); }
    }
  }
  // each run of steps is a lump, with no more than one step of air in it
  for (const [there, steps] of over) for (let k = 0; k < 31; k++) {
    if (!((steps >>> k) & 1)) continue;
    let top = k;
    while ((steps >>> (top + 1)) & 3) top += (steps >>> (top + 1)) & 1 ? 1 : 2;
    out.push({ x: (Math.floor(there / 4096) - 2047.5) * PATCH, z: ((there % 4096) - 2047.5) * PATCH, r: PATCH * 0.58, y: ground + k * STEP, h: (top + 1 - k) * STEP });
    k = top;
  }
  return out;
}

/** Straight off the ground there, as something `wide` m to either side lies on it */
function slopeAt(x: number, z: number, wide: number): Vector3 {
  if (!groundRolls()) return Vector3.Up();
  return new Vector3(groundHeightAt(x - wide, z) - groundHeightAt(x + wide, z), 2 * wide, groundHeightAt(x, z - wide) - groundHeightAt(x, z + wide)).normalize();
}

/** How far over it is `t` s after it died */
function tilt(f: Fall, t: number): number {
  const after = t - f.time, rock = FALL.rock / Math.max(1, Math.sqrt(f.tall / 2));
  let over = f.rest * Math.pow(Math.min(1, t / f.time), FALL.slow);
  if (after > 0 && after < FALL.beat) over -= rock * Math.sin((Math.PI * after) / FALL.beat);
  else if (after >= FALL.beat && after < FALL.beat * 1.6) over -= (rock / 4) * Math.sin((Math.PI * (after - FALL.beat)) / (FALL.beat * 0.6));
  return over;
}

/** How far under and over its middle its corners reach when it is `over` rad on its way */
function reach(f: Fall, over: number): [number, number] {
  const sin = Math.sin(-f.side * over), cos = Math.cos(over);
  let low = Infinity, high = -Infinity;
  for (const [x, y] of f.corners) { const h = (x - f.mx) * sin + (y - f.my) * cos; low = Math.min(low, h); high = Math.max(high, h); }
  return [low, high];
}

/** The outline of `pieces` seen from the front, counted round against the clock: the farthest point each way is outline enough. The root stands straight, on its heading, as this is asked. `length` is told how far it reaches behind and before */
function outline(root: TransformNode, pieces: AbstractMesh[], length: [number, number]): number[][] {
  const ROUND = 40, cs = Array.from({ length: ROUND }, (_, k) => [Math.cos((k / ROUND) * Math.PI * 2), Math.sin((k / ROUND) * Math.PI * 2)]);
  const far = new Array(ROUND).fill(-Infinity), out: number[][] = [], o = root.position, q = root.rotationQuaternion!, yaw = 2 * Math.atan2(q.y, q.w), cos = Math.cos(yaw), sin = Math.sin(yaw), v = new Vector3();
  for (const m of pieces) {
    const p = m.getVerticesData("position"), w = worldNow(m);
    if (!p) continue;
    const step = Math.max(1, Math.floor(p.length / 3 / 500)) * 3;
    for (let i = 0; i + 2 < p.length; i += step) {
      Vector3.TransformCoordinatesFromFloatsToRef(p[i], p[i + 1], p[i + 2], w, v);
      const x = (v.x - o.x) * cos - (v.z - o.z) * sin, y = v.y - o.y, z = (v.x - o.x) * sin + (v.z - o.z) * cos;
      length[0] = Math.min(length[0], z); length[1] = Math.max(length[1], z);
      for (let k = 0; k < ROUND; k++) { const d = x * cs[k][0] + y * cs[k][1]; if (d > far[k]) { far[k] = d; out[k] = [x, y]; } }
    }
  }
  return out.filter((c, k) => c !== out[(k + ROUND - 1) % ROUND]);
}

/** The middle of it, and how far over it comes to lie toward `side`: turned by a face's own steepness it lies on that face, the more firmly the farther its weight is from either end of it */
function restOf(corners: number[][], side: 1 | -1): Pick<Fall, "mx" | "my" | "corners" | "rest" | "time" | "tall"> {
  const tall = Math.max(...corners.map((c) => c[1])), n = corners.length;
  // Its weight: the middle of the outline, a little lower, since what is up there is thin
  let area = 0, mx = 0, my = 0;
  for (let i = 0; i < n; i++) {
    const a = corners[i], b = corners[(i + 1) % n], k = a[0] * b[1] - b[0] * a[1];
    area += k; mx += (a[0] + b[0]) * k; my += (a[1] + b[1]) * k;
  }
  mx /= 3 * area || 1; my = (my / (3 * area || 1)) * 0.85;
  let rest = Math.PI / 2, best = -Infinity;
  for (let i = 0; i < n; i++) {
    // (its left is its right in a mirror, gone round the other way)
    const a = corners[side > 0 ? i : (i + 1) % n], b = corners[side > 0 ? (i + 1) % n : i], dx = (b[0] - a[0]) * side, dy = b[1] - a[1], long = Math.hypot(dx, dy);
    if (long < 1e-3) continue;
    const steep = Math.atan2(dy, dx), along = ((mx - a[0]) * side * dx + (my - a[1]) * dy) / long, firm = Math.min(along, long - along);
    if (steep > FACES.from && steep < FACES.to && firm > best) { best = firm; rest = steep; }
  }
  return { mx, my, corners, rest, tall, time: FALL.base + FALL.tall * Math.sqrt(tall) };
}
