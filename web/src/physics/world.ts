// Phase 3's ragdoll world: phase 0's position-based solver (bench/xpbd.ts) grown for a battle.
// - Bodies come and go. Each takes the lowest free slot, so the order bodies are solved in depends only on the order they were added.
// - Each body has its own bone lengths (the pose it was handed over in), radii and masses (its size).
// - A body can be tied to targets: one spring per point, toward where the animation has that point. A living man who is down is tied by
//   the pelvis, so he goes where the battle says he is; a man getting up is pulled back into his pose; the dead are free.
// - Static colliders: the ground (a height field) and the map's obstacles, as boxes and cylinders with a height.
// - A body at rest sleeps; a frozen body never wakes (an old corpse), and stays a collider.
// Everything iterates in slot order and draws no random numbers, so the same adds and targets give the same run.
import { POINTS, PARTS, PART_COUNT, POINT_COUNT } from "./bench/rig";

export { POINT_COUNT, PART_COUNT, PARTS };
export const SUBSTEP = 1 / 120;
/** The battle's own fall (runtimeUnit: flights and death throws fall at 22 m/s²), so a tied body keeps up with the unit it is tied to */
export const GRAVITY = -22;

interface LinkSpec { i: number; j: number; stiffness: number; /** 0 keep the length, 1 at least */ mode: 0 | 1; /** for mode 1: the bench rest, scaled by size */ min?: number }

function linkSpecs(): LinkSpec[] {
  const out: LinkSpec[] = [];
  const torso = [0, 1, 3, 6, 9, 12];
  for (let a = 0; a < torso.length; a++) for (let b = a + 1; b < torso.length; b++) out.push({ i: torso[a], j: torso[b], stiffness: 1, mode: 0 });
  out.push({ i: 1, j: 2, stiffness: 1, mode: 0 });
  out.push({ i: 2, j: 3, stiffness: 0.4, mode: 0 });
  out.push({ i: 2, j: 6, stiffness: 0.4, mode: 0 });
  for (const [a, b] of [[3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14]]) out.push({ i: a, j: b, stiffness: 1, mode: 0 });
  // Joint limits as minimum distances (the bench's, for a 1.75 m man): elbows, knees, thighs not into the chest
  out.push({ i: 3, j: 5, stiffness: 1, mode: 1, min: 0.15 });
  out.push({ i: 6, j: 8, stiffness: 1, mode: 1, min: 0.15 });
  out.push({ i: 9, j: 11, stiffness: 1, mode: 1, min: 0.45 });
  out.push({ i: 12, j: 14, stiffness: 1, mode: 1, min: 0.45 });
  out.push({ i: 1, j: 10, stiffness: 1, mode: 1, min: 0.45 });
  out.push({ i: 1, j: 13, stiffness: 1, mode: 1, min: 0.45 });
  // Not on the bench: the head can't fold onto the chest (head top to pelvis stays over 0.65 of its 0.8)
  out.push({ i: 0, j: 2, stiffness: 1, mode: 1, min: 0.65 });
  return out;
}
const LINKS = linkSpecs();
const LINK_COUNT = LINKS.length;

/**
 * A static collider. Boxes are upright and square to the axes, like the battle's. Both stand on the ground at `base` (the drawn ground height
 * under their centre) and rise `height` above it; they reach down without end, so a slope can't open a gap under one side.
 */
export type StaticShape =
  | { type: "box"; x: number; z: number; halfX: number; halfZ: number; base: number; height: number }
  | { type: "cylinder"; x: number; z: number; radius: number; base: number; height: number };

const GROUND_FRICTION = 0.6;
const DAMPING = 0.998;
/** Broadphase slack per capsule, on top of how far the body moved in the last substep */
const MARGIN = 0.03;
/** The furthest (m) a pull moves a point in one iteration: 4 iterations a substep keep up with 24 m/s, and a wall or a body always wins */
const MAX_PULL_STEP = 0.05;
const HASH_SIZE = 4096;
// The bench's sleep speeds (0.12 and 0.5 m/s at 9.81 m/s²) scaled with gravity: a settled body's jitter is about g · substep
const SLEEP_SPEED = 0.12 * -GRAVITY / 9.81;
const SLEEP_STEPS = 30;
const WAKE_SPEED = 0.5 * -GRAVITY / 9.81;
const WAKE_DEPTH = 0.03;
const SMOOTH = 0.1;
/** Points of a capsule tested against obstacles: its ends and middle */
const SAMPLES = [0, 0.5, 1];

export class RagdollWorld {
  stepIndex = 0;
  private capacity = 0;
  private iterations: number;
  private p = new Float64Array(0); // positions
  private q = new Float64Array(0); // positions at the start of the substep
  private w = new Float64Array(0); // inverse mass per point
  private r = new Float64Array(0); // radius per point (ground contact)
  private pr = new Float64Array(0); // radius per part
  private rest = new Float64Array(0); // rest length per link
  private reach = new Float64Array(0); // per body: the farthest point from the pelvis, plus radius
  private used = new Uint8Array(0);
  private asleep = new Uint8Array(0);
  private frozen = new Uint8Array(0);
  private calm = new Int32Array(0);
  private speed2 = new Float64Array(0);
  private wakeNext = new Uint8Array(0);
  // Targets: a point per point and how hard it is pulled there each iteration (0 free)
  private target = new Float64Array(0);
  private pull = new Float64Array(0);
  private tied = new Uint8Array(0);
  private flat = new Uint8Array(0); // pulled across the ground only
  // Kinematic bodies (the living, phase 4a): their points go where the animation puts them, at no mass; they push the free bodies and are
  // never pushed. kto is where they are headed and kleft the substeps left to get there.
  private kin = new Uint8Array(0);
  private kto = new Float64Array(0);
  private kleft = new Int32Array(0);
  /** Per body: no point moves faster than this (m/s; 0 no limit) */
  private speedCap = new Float64Array(0);
  // Sprung bodies (the soft living, ragdolls.ts): each point is drawn to its target by a spring (k, 1/s²) damped against the target's own
  // speed (c, 1/s), and the targets move on at tvel each substep, so a pose given once a battle step is reached evenly
  private sprung = new Uint8Array(0);
  private spring = new Float64Array(0);
  private sdamp = new Float64Array(0);
  private tvel = new Float64Array(0);
  /** Bodies here touch nothing: no pairs, no ground, no obstacles (the soft living's own world) */
  alone = false;
  gravity = GRAVITY;
  // Broadphase
  private cellStart = new Int32Array(HASH_SIZE + 1);
  private cellOf = new Int32Array(0);
  private sorted = new Int32Array(0);
  private stamp = new Int32Array(0);
  private box = new Float64Array(0);
  private bodyBox = new Float64Array(0);
  private move = new Float64Array(0); // per body: the most any point moved last substep
  private cand: Int32Array = new Int32Array(1 << 14);
  private candCount = 0;
  private markCounter = 0;
  private cell = 2;
  private statics: StaticShape[] = [];
  /** Ground height under (x, z): the map's terrain, so a body lies on the hill it is drawn on */
  groundAt: (x: number, z: number) => number = () => 0;
  private groundY = new Float64Array(0);
  private onTop = new Uint8Array(0); // per point: resting on an obstacle this substep, for friction
  bodies = 0;

  constructor(iterations = 4) {
    this.iterations = iterations;
  }

  setStatics(shapes: StaticShape[]): void {
    this.statics = shapes;
  }

  private grow(): void {
    const old = this.capacity;
    const cap = Math.max(16, old * 2);
    const g = <T extends Float64Array | Int32Array | Uint8Array>(a: T, per: number): T => {
      const n = new (a.constructor as { new (n: number): T })(cap * per);
      n.set(a);
      return n;
    };
    this.p = g(this.p, POINT_COUNT * 3);
    this.q = g(this.q, POINT_COUNT * 3);
    this.w = g(this.w, POINT_COUNT);
    this.r = g(this.r, POINT_COUNT);
    this.pr = g(this.pr, PART_COUNT);
    this.rest = g(this.rest, LINK_COUNT);
    this.reach = g(this.reach, 1);
    this.used = g(this.used, 1);
    this.asleep = g(this.asleep, 1);
    this.frozen = g(this.frozen, 1);
    this.calm = g(this.calm, 1);
    this.speed2 = g(this.speed2, 1);
    this.wakeNext = g(this.wakeNext, 1);
    this.target = g(this.target, POINT_COUNT * 3);
    this.pull = g(this.pull, POINT_COUNT);
    this.tied = g(this.tied, 1);
    this.flat = g(this.flat, 1);
    this.kin = g(this.kin, 1);
    this.kto = g(this.kto, POINT_COUNT * 3);
    this.kleft = g(this.kleft, 1);
    this.speedCap = g(this.speedCap, 1);
    this.sprung = g(this.sprung, 1);
    this.spring = g(this.spring, POINT_COUNT);
    this.sdamp = g(this.sdamp, POINT_COUNT);
    this.tvel = g(this.tvel, POINT_COUNT * 3);
    this.cellOf = g(this.cellOf, 1);
    this.sorted = g(this.sorted, 1);
    this.stamp = g(this.stamp, 1);
    this.box = g(this.box, PART_COUNT * 6);
    this.bodyBox = g(this.bodyBox, 6);
    this.move = g(this.move, 1);
    this.groundY = g(this.groundY, POINT_COUNT);
    this.onTop = g(this.onTop, POINT_COUNT);
    this.capacity = cap;
  }

  /**
   * A new body in the pose `points` (15 points, x y z each, in the order of bench/rig POINTS), moving at `velocity` (per point). `size` is
   * its height over the bench man's: radii scale with it, masses with its cube. Returns its slot.
   */
  add(points: ArrayLike<number>, velocity: ArrayLike<number>, size: number): number {
    let b = 0;
    while (b < this.capacity && this.used[b]) b++;
    if (b >= this.capacity) this.grow();
    this.used[b] = 1;
    this.bodies++;
    this.asleep[b] = 0;
    this.frozen[b] = 0;
    this.calm[b] = 0;
    this.wakeNext[b] = 0;
    this.tied[b] = 0;
    this.kin[b] = 0;
    this.kleft[b] = 0;
    this.speedCap[b] = 0;
    this.sprung[b] = 0;
    this.move[b] = 0.1; // a slot may be reused: no stale slack
    this.speed2[b] = 4 * SLEEP_SPEED * SLEEP_SPEED;
    const base = b * POINT_COUNT;
    const mass = new Float64Array(POINT_COUNT);
    const rad = new Float64Array(POINT_COUNT);
    PARTS.forEach((part, k) => {
      const m = part.mass * size * size * size;
      mass[part.a] += m / 2;
      mass[part.b] += m / 2;
      const pr = part.radius * size;
      this.pr[b * PART_COUNT + k] = pr;
      rad[part.a] = Math.max(rad[part.a], pr);
      rad[part.b] = Math.max(rad[part.b], pr);
    });
    let reach = 0;
    for (let k = 0; k < POINT_COUNT; k++) {
      const i = (base + k) * 3;
      for (let c = 0; c < 3; c++) {
        this.p[i + c] = points[k * 3 + c];
        // Verlet: the last position is where it was a substep ago at this velocity
        this.q[i + c] = points[k * 3 + c] - velocity[k * 3 + c] * SUBSTEP;
      }
      this.w[base + k] = 1 / mass[k];
      this.r[base + k] = rad[k];
      this.pull[base + k] = 0;
      reach = Math.max(reach, Math.hypot(points[k * 3] - points[0], points[k * 3 + 1] - points[1], points[k * 3 + 2] - points[2]) + rad[k]);
    }
    this.reach[b] = reach;
    for (let c = 0; c < LINK_COUNT; c++) {
      const L = LINKS[c];
      const len = Math.hypot(points[L.j * 3] - points[L.i * 3], points[L.j * 3 + 1] - points[L.i * 3 + 1], points[L.j * 3 + 2] - points[L.i * 3 + 2]);
      // A joint limit can't ask for more than the pose it starts in, or the body jumps open at its first substep
      this.rest[b * LINK_COUNT + c] = L.mode === 1 ? Math.min((L.min ?? 0) * size, len) : len;
    }
    return b;
  }

  /**
   * A kinematic body: a living man, whose points follow his animated pose (drive) and push the free bodies without being pushed. It never
   * sleeps, and nothing but contacts is solved for it.
   */
  addKinematic(points: ArrayLike<number>, size: number): number {
    const b = this.add(points, new Float64Array(POINT_COUNT * 3), size);
    this.kin[b] = 1;
    this.kleft[b] = 0;
    for (let i = 0; i < POINT_COUNT * 3; i++) this.kto[b * POINT_COUNT * 3 + i] = points[i];
    return b;
  }

  /** A kinematic body's next pose, reached evenly over the next `substeps` substeps */
  drive(b: number, points: ArrayLike<number>, substeps: number): void {
    for (let i = 0; i < POINT_COUNT * 3; i++) this.kto[b * POINT_COUNT * 3 + i] = points[i];
    this.kleft[b] = Math.max(1, substeps);
  }

  isKinematic(b: number): boolean { return this.kin[b] === 1; }

  remove(b: number): void {
    if (!this.used[b]) return;
    this.used[b] = 0;
    this.bodies--;
  }

  /**
   * Pull the body's points toward `targets` (45 numbers), each by `pulls[k]` (0..1 of the gap closed per iteration); null frees it. `flat`
   * pulls across the ground only, leaving the fall to gravity.
   */
  setTargets(b: number, targets: ArrayLike<number> | null, pulls?: ArrayLike<number>, flat = false): void {
    const base = b * POINT_COUNT;
    if (!targets || !pulls) {
      this.tied[b] = 0;
      for (let k = 0; k < POINT_COUNT; k++) this.pull[base + k] = 0;
      return;
    }
    this.tied[b] = 1;
    this.flat[b] = flat ? 1 : 0;
    for (let k = 0; k < POINT_COUNT; k++) {
      this.pull[base + k] = pulls[k];
      for (let c = 0; c < 3; c++) this.target[(base + k) * 3 + c] = targets[k * 3 + c];
    }
    // A flat pull on a sleeper is left till something wakes it: a corpse at rest stays at rest. A full pull (a man getting up) thaws even a
    // frozen body.
    if (!flat && (this.asleep[b] || this.frozen[b])) {
      this.frozen[b] = 0;
      this.wakeNext[b] = 1;
    }
  }

  /**
   * Springs toward the targets (set them with setTargets first): point k is drawn there at `k[k]` (1/s², 0 none), damped at `c[k]` (1/s)
   * against the target's speed, and the targets move on at `tvel` (45 numbers, m/s) each substep
   */
  setSprings(b: number, k: ArrayLike<number>, c: ArrayLike<number>, tvel: ArrayLike<number>): void {
    const base = b * POINT_COUNT;
    this.sprung[b] = 1;
    for (let i = 0; i < POINT_COUNT; i++) {
      this.spring[base + i] = k[i];
      this.sdamp[base + i] = c[i];
      for (let x = 0; x < 3; x++) this.tvel[(base + i) * 3 + x] = tvel[i * 3 + x];
    }
  }

  /** The body's bone lengths taken again from `points`: a living pose bends where a ragdoll's trunk is one block */
  setRest(b: number, points: ArrayLike<number>, size: number): void {
    for (let c = 0; c < LINK_COUNT; c++) {
      const L = LINKS[c];
      const len = Math.hypot(points[L.j * 3] - points[L.i * 3], points[L.j * 3 + 1] - points[L.i * 3 + 1], points[L.j * 3 + 2] - points[L.i * 3 + 2]);
      this.rest[b * LINK_COUNT + c] = L.mode === 1 ? Math.min((L.min ?? 0) * size, len) : len;
    }
  }

  /** Never moves again: a collider for the others, at no cost of its own */
  freeze(b: number): void {
    this.frozen[b] = 1;
    this.asleep[b] = 1;
  }

  wake(b: number): void {
    if (!this.frozen[b]) this.wakeNext[b] = 1;
  }

  isAsleep(b: number): boolean { return this.asleep[b] === 1; }
  isFrozen(b: number): boolean { return this.frozen[b] === 1; }
  /** Substeps in a row this body has been calm (asleep bodies keep counting) */
  calmSteps(b: number): number { return this.calm[b]; }
  awakeBodies(): number {
    let n = 0;
    for (let b = 0; b < this.capacity; b++) if (this.used[b] && !this.asleep[b]) n++;
    return n;
  }

  /** For tests: puts the body's points (and where they were a substep ago) at `pts` */
  setPoints(b: number, pts: ArrayLike<number>): void {
    for (let i = 0; i < POINT_COUNT * 3; i++) this.p[b * POINT_COUNT * 3 + i] = this.q[b * POINT_COUNT * 3 + i] = pts[i];
  }

  /**
   * The body moved (dx, dz) across the ground as it lies, its speed kept. It is not woken, so its calm count goes on: carried, it is no
   * less still (a man shoved about by the crowd while down was otherwise never calm)
   */
  translate(b: number, dx: number, dz: number): void {
    const base = b * POINT_COUNT * 3;
    for (let k = 0; k < POINT_COUNT; k++) {
      this.p[base + k * 3] += dx; this.q[base + k * 3] += dx;
      this.p[base + k * 3 + 2] += dz; this.q[base + k * 3 + 2] += dz;
    }
  }

  /** Point `k` of the body is given (vx, vy, vz) m/s more, at once */
  kick(b: number, k: number, vx: number, vy: number, vz: number): void {
    const i = (b * POINT_COUNT + k) * 3;
    this.q[i] -= vx * SUBSTEP; this.q[i + 1] -= vy * SUBSTEP; this.q[i + 2] -= vz * SUBSTEP;
    this.wakeNext[b] = 1;
  }

  /** No point of the body moves faster than `speed` m/s from now on (0: no limit) */
  capSpeed(b: number, speed: number): void { this.speedCap[b] = speed; }

  /** The body's 15 points, x y z each */
  readPoints(b: number, out: Float64Array): void {
    out.set(this.p.subarray(b * POINT_COUNT * 3, (b + 1) * POINT_COUNT * 3));
  }

  /** Each point's speed over the last substep (m/s) */
  readVelocities(b: number, out: Float64Array): void {
    const base = b * POINT_COUNT * 3;
    for (let i = 0; i < POINT_COUNT * 3; i++) out[i] = (this.p[base + i] - this.q[base + i]) / SUBSTEP;
  }

  isUsed(b: number): boolean { return this.used[b] === 1; }

  step(): void {
    const dt = SUBSTEP;
    const { p, q, asleep, calm, wakeNext, used, frozen } = this;
    const cap = this.capacity;
    for (let b = 0; b < cap; b++) {
      if (!used[b]) continue;
      if (wakeNext[b] && !frozen[b]) {
        if (asleep[b]) this.speed2[b] = 4 * SLEEP_SPEED * SLEEP_SPEED;
        asleep[b] = 0;
        calm[b] = 0;
      }
      wakeNext[b] = 0;
      if (asleep[b]) { calm[b]++; continue; }
      if (this.kin[b]) {
        const left = this.kleft[b], base = b * POINT_COUNT * 3;
        for (let i = base; i < base + POINT_COUNT * 3; i++) {
          q[i] = p[i];
          if (left > 0) p[i] += (this.kto[i] - p[i]) / left;
        }
        if (left > 0) this.kleft[b] = left - 1;
        continue;
      }
      const sprung = this.sprung[b];
      for (let k = 0; k < POINT_COUNT; k++) {
        const g = b * POINT_COUNT + k, i = g * 3;
        let vx = (p[i] - q[i]) * DAMPING;
        let vy = (p[i + 1] - q[i + 1]) * DAMPING + this.gravity * dt * dt;
        let vz = (p[i + 2] - q[i + 2]) * DAMPING;
        if (sprung) {
          const t = this.target, tv = this.tvel;
          t[i] += tv[i] * dt; t[i + 1] += tv[i + 1] * dt; t[i + 2] += tv[i + 2] * dt;
          const kk = this.spring[g];
          if (kk > 0) {
            const c = this.sdamp[g], dd = dt * dt;
            vx += (kk * (t[i] - p[i]) - c * (vx / dt - tv[i])) * dd;
            vy += (kk * (t[i + 1] - p[i + 1]) - c * (vy / dt - tv[i + 1])) * dd;
            vz += (kk * (t[i + 2] - p[i + 2]) - c * (vz / dt - tv[i + 2])) * dd;
          }
        }
        q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
        p[i] += vx; p[i + 1] += vy; p[i + 2] += vz;
        if (!this.alone) this.groundY[g] = this.groundAt(p[i], p[i + 2]);
      }
    }
    if (!this.alone) this.broadphase();
    for (let it = 0; it < this.iterations; it++) {
      this.solveTargets();
      this.solveLinks();
      if (this.alone) continue;
      this.solveContacts();
      this.solveStatics();
      this.solveGround();
    }
    // Ground friction
    for (let b = 0; b < cap; b++) {
      if (!used[b] || asleep[b] || this.kin[b] || this.alone) continue;
      for (let k = 0; k < POINT_COUNT; k++) {
        const g = b * POINT_COUNT + k, i = g * 3;
        if (p[i + 1] <= this.groundY[g] + this.r[g] + 1e-3 || this.onTop[g]) {
          this.onTop[g] = 0;
          p[i] = q[i] + (p[i] - q[i]) * (1 - GROUND_FRICTION);
          p[i + 2] = q[i + 2] + (p[i + 2] - q[i + 2]) * (1 - GROUND_FRICTION);
        }
      }
    }
    // Speed limits
    for (let b = 0; b < cap; b++) {
      const limit = this.speedCap[b] * dt;
      if (!used[b] || asleep[b] || limit <= 0) continue;
      for (let k = 0; k < POINT_COUNT; k++) {
        const i = (b * POINT_COUNT + k) * 3;
        const dx = p[i] - q[i], dy = p[i + 1] - q[i + 1], dz = p[i + 2] - q[i + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d <= limit) continue;
        const s = limit / d;
        q[i] = p[i] - dx * s; q[i + 1] = p[i + 1] - dy * s; q[i + 2] = p[i + 2] - dz * s;
      }
    }
    // Sleep: a tied body never sleeps (its targets move)
    const calmLimit = SLEEP_SPEED * SLEEP_SPEED;
    for (let b = 0; b < cap; b++) {
      if (!used[b] || asleep[b]) continue; // the living too: their speed pads their boxes and wakes what they walk into
      let worst = 0;
      for (let k = 0; k < POINT_COUNT; k++) {
        const i = (b * POINT_COUNT + k) * 3;
        const dx = p[i] - q[i], dy = p[i + 1] - q[i + 1], dz = p[i + 2] - q[i + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > worst) worst = d2;
      }
      this.move[b] = Math.sqrt(worst);
      this.speed2[b] += (worst / (dt * dt) - this.speed2[b]) * SMOOTH;
      calm[b] = this.speed2[b] < calmLimit ? calm[b] + 1 : 0;
      if (calm[b] >= SLEEP_STEPS && (!this.tied[b] || this.flat[b]) && !this.kin[b]) {
        asleep[b] = 1;
        this.move[b] = 0;
        for (let k = 0; k < POINT_COUNT; k++) {
          const i = (b * POINT_COUNT + k) * 3;
          q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
        }
      }
    }
    this.stepIndex++;
  }

  private solveTargets(): void {
    const { p, pull, target, tied, used, asleep } = this;
    for (let b = 0; b < this.capacity; b++) {
      if (!used[b] || !tied[b] || asleep[b] || this.kin[b]) continue;
      for (let k = 0; k < POINT_COUNT; k++) {
        const g = b * POINT_COUNT + k, s = pull[g];
        if (s <= 0) continue;
        const i = g * 3;
        const dx = (target[i] - p[i]) * s, dy = this.flat[b] ? 0 : (target[i + 1] - p[i + 1]) * s, dz = (target[i + 2] - p[i + 2]) * s;
        // No further than a wall can push back in one iteration: a big gap pulled at once went through a fence in one substep
        const l = Math.hypot(dx, dy, dz), f = l > MAX_PULL_STEP ? MAX_PULL_STEP / l : 1;
        p[i] += dx * f;
        p[i + 1] += dy * f;
        p[i + 2] += dz * f;
      }
    }
  }

  private solveLinks(): void {
    const { p, w, rest, used, asleep } = this;
    for (let b = 0; b < this.capacity; b++) {
      if (!used[b] || asleep[b] || this.kin[b]) continue;
      const base = b * POINT_COUNT;
      for (let c = 0; c < LINK_COUNT; c++) {
        const L = LINKS[c];
        const i = (base + L.i) * 3, j = (base + L.j) * 3;
        const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (len < 1e-9) continue;
        const err = len - rest[b * LINK_COUNT + c];
        if (L.mode === 1 && err >= 0) continue;
        const wi = w[base + L.i], wj = w[base + L.j];
        const s = (err / len) * L.stiffness / (wi + wj);
        p[i] += dx * s * wi; p[i + 1] += dy * s * wi; p[i + 2] += dz * s * wi;
        p[j] -= dx * s * wj; p[j + 1] -= dy * s * wj; p[j + 2] -= dz * s * wj;
      }
    }
  }

  private solveGround(): void {
    const { p, r, groundY, used, asleep } = this;
    for (let b = 0; b < this.capacity; b++) {
      if (!used[b] || asleep[b] || this.kin[b]) continue;
      for (let k = 0; k < POINT_COUNT; k++) {
        const g = b * POINT_COUNT + k, floor = groundY[g] + r[g];
        if (p[g * 3 + 1] < floor) p[g * 3 + 1] = floor;
      }
    }
  }

  /** Capsules against the obstacles, tested at their ends and middle; the push is shared between the two ends by where it was found */
  private solveStatics(): void {
    if (this.statics.length === 0) return;
    const { p, used, asleep, bodyBox } = this;
    for (let b = 0; b < this.capacity; b++) {
      if (!used[b] || asleep[b] || this.kin[b]) continue;
      const B = b * 6;
      for (const s of this.statics) {
        const ex = s.type === "box" ? s.halfX : s.radius, ez = s.type === "box" ? s.halfZ : s.radius;
        if (bodyBox[B] > s.x + ex || bodyBox[B + 3] < s.x - ex || bodyBox[B + 2] > s.z + ez || bodyBox[B + 5] < s.z - ez || bodyBox[B + 1] > s.base + s.height) continue;
        for (let k = 0; k < PART_COUNT; k++) {
          const part = PARTS[k];
          const ia = (b * POINT_COUNT + part.a) * 3, ib = (b * POINT_COUNT + part.b) * 3;
          const rad = this.pr[b * PART_COUNT + k];
          for (const t of SAMPLES) {
            const cx = p[ia] + (p[ib] - p[ia]) * t, cy = p[ia + 1] + (p[ib + 1] - p[ia + 1]) * t, cz = p[ia + 2] + (p[ib + 2] - p[ia + 2]) * t;
            const push = pushOut(s, cx, cy, cz, rad);
            if (!push) continue;
            // Moving the ends by (1-t)k and tk moves the sample by the push when k = 1 / ((1-t)² + t²)
            const kk = 1 / ((1 - t) * (1 - t) + t * t);
            const fa = (1 - t) * kk, fb = t * kk;
            p[ia] += push[0] * fa; p[ia + 1] += push[1] * fa; p[ia + 2] += push[2] * fa;
            p[ib] += push[0] * fb; p[ib + 1] += push[1] * fb; p[ib + 2] += push[2] * fb;
            // Held up by it: its ends get the ground's friction this substep
            if (push[1] > 0) {
              if (fa > 0) this.onTop[b * POINT_COUNT + part.a] = 1;
              if (fb > 0) this.onTop[b * POINT_COUNT + part.b] = 1;
            }
          }
        }
      }
    }
  }

  private hash(cx: number, cz: number): number {
    return ((Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) >>> 0) & (HASH_SIZE - 1);
  }

  /** Bodies hashed by pelvis, in cells as wide as the farthest two bodies can reach, then capsule pairs whose boxes overlap */
  private broadphase(): void {
    const { p, cellStart, cellOf, sorted, stamp, box, used } = this;
    const cap = this.capacity;
    let reach = 0.5;
    for (let b = 0; b < cap; b++) if (used[b] && this.reach[b] > reach) reach = this.reach[b];
    this.cell = 2 * reach;
    const cell = this.cell;
    cellStart.fill(0);
    for (let b = 0; b < cap; b++) {
      if (!used[b]) continue;
      const i = b * POINT_COUNT * 3;
      cellOf[b] = this.hash(Math.floor(p[i] / cell), Math.floor(p[i + 2] / cell));
      cellStart[cellOf[b] + 1]++;
    }
    for (let c = 0; c < HASH_SIZE; c++) cellStart[c + 1] += cellStart[c];
    const fill = cellStart.slice(0, HASH_SIZE);
    for (let b = 0; b < cap; b++) if (used[b]) sorted[fill[cellOf[b]]++] = b;
    const bbox = this.bodyBox;
    for (let b = 0; b < cap; b++) {
      if (!used[b]) continue;
      const bo = b * 6;
      bbox[bo] = bbox[bo + 1] = bbox[bo + 2] = Infinity;
      bbox[bo + 3] = bbox[bo + 4] = bbox[bo + 5] = -Infinity;
      // Pairs are found once a substep, before the solve: a capsule is padded by what its body moved in the last one
      const slack = MARGIN + (this.asleep[b] ? 0 : this.move[b]);
      for (let k = 0; k < PART_COUNT; k++) {
        const part = PARTS[k];
        const a = (b * POINT_COUNT + part.a) * 3, e = (b * POINT_COUNT + part.b) * 3;
        const o = (b * PART_COUNT + k) * 6, pad = this.pr[b * PART_COUNT + k] + slack;
        for (let c = 0; c < 3; c++) {
          box[o + c] = Math.min(p[a + c], p[e + c]) - pad;
          box[o + 3 + c] = Math.max(p[a + c], p[e + c]) + pad;
          if (box[o + c] < bbox[bo + c]) bbox[bo + c] = box[o + c];
          if (box[o + 3 + c] > bbox[bo + 3 + c]) bbox[bo + 3 + c] = box[o + 3 + c];
        }
      }
    }
    this.candCount = 0;
    const fast = WAKE_SPEED * WAKE_SPEED;
    for (let b = 0; b < cap; b++) {
      if (!used[b]) continue;
      const i = b * POINT_COUNT * 3;
      const cx = Math.floor(p[i] / cell), cz = Math.floor(p[i + 2] / cell);
      const mark = ++this.markCounter;
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const h = this.hash(cx + ox, cz + oz);
        for (let s = cellStart[h]; s < cellStart[h + 1]; s++) {
          const o = sorted[s];
          if (o <= b || stamp[o] === mark) continue;
          stamp[o] = mark;
          if (this.asleep[b] && this.asleep[o]) continue;
          // Two living men pass through each other here: the battle keeps them apart
          if (this.kin[b] && this.kin[o]) continue;
          const A = b * 6, B = o * 6;
          if (bbox[A] > bbox[B + 3] || bbox[B] > bbox[A + 3] || bbox[A + 1] > bbox[B + 4] || bbox[B + 1] > bbox[A + 4] || bbox[A + 2] > bbox[B + 5] || bbox[B + 2] > bbox[A + 5]) continue;
          if (this.asleep[b] && !this.frozen[b] && this.speed2[o] > fast) this.wakeNext[b] = 1;
          if (this.asleep[o] && !this.frozen[o] && this.speed2[b] > fast) this.wakeNext[o] = 1;
          this.capsulePairs(b, o);
        }
      }
    }
  }

  private slack(b: number): number {
    return this.asleep[b] ? 0 : this.move[b];
  }

  private capsulePairs(b: number, o: number): void {
    const box = this.box, bb = this.bodyBox, O = o * 6;
    for (let k = 0; k < PART_COUNT; k++) {
      const A = (b * PART_COUNT + k) * 6;
      if (box[A] > bb[O + 3] || bb[O] > box[A + 3] || box[A + 1] > bb[O + 4] || bb[O + 1] > box[A + 4] || box[A + 2] > bb[O + 5] || bb[O + 2] > box[A + 5]) continue;
      for (let m = 0; m < PART_COUNT; m++) {
        const B = (o * PART_COUNT + m) * 6;
        if (box[A] > box[B + 3] || box[B] > box[A + 3] || box[A + 1] > box[B + 4] || box[B + 1] > box[A + 4] || box[A + 2] > box[B + 5] || box[B + 2] > box[A + 5]) continue;
        // Boxes of slanted bones are loose: keep the pair only if the bones are really within reach (radii plus both bodies' slack)
        const P1 = PARTS[k], P2 = PARTS[m];
        const reach = this.pr[b * PART_COUNT + k] + this.pr[o * PART_COUNT + m] + 2 * MARGIN + this.slack(b) + this.slack(o);
        if (this.closest(b * POINT_COUNT + P1.a, b * POINT_COUNT + P1.b, o * POINT_COUNT + P2.a, o * POINT_COUNT + P2.b) > reach * reach) continue;
        if (this.candCount * 2 + 2 > this.cand.length) {
          const grown = new Int32Array(this.cand.length * 2);
          grown.set(this.cand);
          this.cand = grown;
        }
        this.cand[this.candCount * 2] = b * PART_COUNT + k;
        this.cand[this.candCount * 2 + 1] = o * PART_COUNT + m;
        this.candCount++;
      }
    }
  }

  private cs = 0;
  private ct = 0;
  private cx = 0;
  private cy = 0;
  private cz = 0;

  /** Closest points of segments ia-ib and ic-id (Ericson 5.1.9), as point indices; returns the squared distance */
  private closest(ia: number, ib: number, ic: number, id: number): number {
    const p = this.p;
    const ax = p[ia * 3], ay = p[ia * 3 + 1], az = p[ia * 3 + 2];
    const cx = p[ic * 3], cy = p[ic * 3 + 1], cz = p[ic * 3 + 2];
    const d1x = p[ib * 3] - ax, d1y = p[ib * 3 + 1] - ay, d1z = p[ib * 3 + 2] - az;
    const d2x = p[id * 3] - cx, d2y = p[id * 3 + 1] - cy, d2z = p[id * 3 + 2] - cz;
    const rx = ax - cx, ry = ay - cy, rz = az - cz;
    const a = d1x * d1x + d1y * d1y + d1z * d1z;
    const e = d2x * d2x + d2y * d2y + d2z * d2z;
    const f = d2x * rx + d2y * ry + d2z * rz;
    const cc = d1x * rx + d1y * ry + d1z * rz;
    const bb = d1x * d2x + d1y * d2y + d1z * d2z;
    const denom = a * e - bb * bb;
    let s = denom > 1e-12 ? Math.min(1, Math.max(0, (bb * f - cc * e) / denom)) : 0;
    let t = e > 1e-12 ? (bb * s + f) / e : 0;
    if (t < 0) { t = 0; s = a > 1e-12 ? Math.min(1, Math.max(0, -cc / a)) : 0; }
    else if (t > 1) { t = 1; s = a > 1e-12 ? Math.min(1, Math.max(0, (bb - cc) / a)) : 0; }
    this.cs = s;
    this.ct = t;
    this.cx = ax + d1x * s - (cx + d2x * t);
    this.cy = ay + d1y * s - (cy + d2y * t);
    this.cz = az + d1z * s - (cz + d2z * t);
    return this.cx * this.cx + this.cy * this.cy + this.cz * this.cz;
  }

  private solveContacts(): void {
    const { p, w, cand, asleep } = this;
    for (let c = 0; c < this.candCount; c++) {
      const ca = cand[c * 2], cb = cand[c * 2 + 1];
      const b1 = (ca / PART_COUNT) | 0, k1 = ca - b1 * PART_COUNT;
      const b2 = (cb / PART_COUNT) | 0, k2 = cb - b2 * PART_COUNT;
      const s1 = asleep[b1], s2 = asleep[b2];
      if (s1 && s2) continue;
      const P1 = PARTS[k1], P2 = PARTS[k2];
      const ia = b1 * POINT_COUNT + P1.a, ib = b1 * POINT_COUNT + P1.b;
      const ic = b2 * POINT_COUNT + P2.a, id = b2 * POINT_COUNT + P2.b;
      const dist2 = this.closest(ia, ib, ic, id);
      const rr = this.pr[ca] + this.pr[cb];
      if (dist2 >= rr * rr) continue;
      const s = this.cs, t = this.ct;
      const dist = Math.sqrt(dist2);
      let nx = 0, ny = 1, nz = 0;
      if (dist > 1e-9) { nx = this.cx / dist; ny = this.cy / dist; nz = this.cz / dist; }
      const pen = rr - dist;
      if (pen > WAKE_DEPTH) {
        if (s1 && !this.frozen[b1]) this.wakeNext[b1] = 1;
        if (s2 && !this.frozen[b2]) this.wakeNext[b2] = 1;
      }
      const w1 = s1 || this.kin[b1] ? 0 : 1, w2 = s2 || this.kin[b2] ? 0 : 1;
      const wa = w[ia] * w1 * (1 - s), wb = w[ib] * w1 * s, wc = w[ic] * w2 * (1 - t), wd = w[id] * w2 * t;
      const sum = wa * (1 - s) + wb * s + wc * (1 - t) + wd * t;
      if (sum < 1e-12) continue;
      const lam = pen / sum;
      p[ia * 3] += nx * lam * wa; p[ia * 3 + 1] += ny * lam * wa; p[ia * 3 + 2] += nz * lam * wa;
      p[ib * 3] += nx * lam * wb; p[ib * 3 + 1] += ny * lam * wb; p[ib * 3 + 2] += nz * lam * wb;
      p[ic * 3] -= nx * lam * wc; p[ic * 3 + 1] -= ny * lam * wc; p[ic * 3 + 2] -= nz * lam * wc;
      p[id * 3] -= nx * lam * wd; p[id * 3 + 1] -= ny * lam * wd; p[id * 3 + 2] -= nz * lam * wd;
    }
  }

  /** Everything, for comparing runs */
  positions(): Float64Array {
    return this.p.subarray(0, this.capacity * POINT_COUNT * 3);
  }

  clear(): void {
    this.used.fill(0);
    this.bodies = 0;
  }
}

/** The push that takes a ball (c, rad) out of a static shape, or null if it doesn't touch */
const pushed: [number, number, number] = [0, 0, 0];
function pushOut(s: StaticShape, x: number, yWorld: number, z: number, rad: number): [number, number, number] | null {
  // In the shape's own height, from its base; below the base counts as inside
  const y = yWorld - s.base;
  if (y - rad >= s.height) return null;
  if (s.type === "cylinder") {
    const dx = x - s.x, dz = z - s.z;
    const d = Math.hypot(dx, dz);
    const side = s.radius + rad - d;
    if (side <= 0) return null;
    const top = s.height + rad - y;
    if (top < side) { pushed[0] = 0; pushed[1] = top; pushed[2] = 0; return pushed; }
    if (d < 1e-9) { pushed[0] = side; pushed[1] = 0; pushed[2] = 0; return pushed; }
    pushed[0] = dx / d * side; pushed[1] = 0; pushed[2] = dz / d * side;
    return pushed;
  }
  // Box: the nearest point of the box to the ball's centre
  const nx = Math.max(s.x - s.halfX, Math.min(s.x + s.halfX, x));
  const ny = Math.min(s.height, y);
  const nz = Math.max(s.z - s.halfZ, Math.min(s.z + s.halfZ, z));
  const dx = x - nx, dy = y - ny, dz = z - nz;
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= rad * rad) return null;
  if (d2 > 1e-12) {
    const d = Math.sqrt(d2), k = (rad - d) / d;
    pushed[0] = dx * k; pushed[1] = dy * k; pushed[2] = dz * k;
    return pushed;
  }
  // The centre is inside: out by the nearest face (the top, or a side)
  const outs = [s.x + s.halfX - x, x - (s.x - s.halfX), s.z + s.halfZ - z, z - (s.z - s.halfZ), s.height - y];
  let best = 0;
  for (let i = 1; i < 5; i++) if (outs[i] < outs[best]) best = i;
  const m = outs[best] + rad;
  pushed[0] = best === 0 ? m : best === 1 ? -m : 0;
  pushed[2] = best === 2 ? m : best === 3 ? -m : 0;
  pushed[1] = best === 4 ? m : 0;
  return pushed;
}

/** The bench man's pelvis to neck, for sizing a body */
export const BENCH_TRUNK = POINTS[1][1] - POINTS[0][1];
