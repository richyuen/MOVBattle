// Our own position-based solver, phase 0's pick. Each body is 15 points; its 10 capsules run between them. Distance constraints hold the bones
// and a stiff torso, minimum distances stand in for joint limits, and capsules of different bodies push apart by their closest points.
// Broadphase: a 2D spatial hash of bodies (pelvis + fixed reach), then capsule boxes. Bodies at rest sleep (see SLEEP_SPEED). Everything
// iterates in index order and draws no random numbers, so a run is the same every time.
import {
  BenchWorld, PARTS, PART_COUNT, POINTS, POINT_COUNT, SUBSTEP, Spawn, placePoint, shoveVelocity,
} from "./rig";

interface Link { i: number; j: number; rest: number; stiffness: number; /** 0 keep the length, 1 at least, 2 at most */ mode: 0 | 1 | 2 }

function templateLinks(): Link[] {
  const d = (i: number, j: number) => Math.hypot(POINTS[i][0] - POINTS[j][0], POINTS[i][1] - POINTS[j][1], POINTS[i][2] - POINTS[j][2]);
  const out: Link[] = [];
  const torso = [0, 1, 3, 6, 9, 12];
  for (let a = 0; a < torso.length; a++) for (let b = a + 1; b < torso.length; b++) out.push({ i: torso[a], j: torso[b], rest: d(torso[a], torso[b]), stiffness: 1, mode: 0 });
  out.push({ i: 1, j: 2, rest: d(1, 2), stiffness: 1, mode: 0 });
  out.push({ i: 2, j: 3, rest: d(2, 3), stiffness: 0.4, mode: 0 });
  out.push({ i: 2, j: 6, rest: d(2, 6), stiffness: 0.4, mode: 0 });
  for (const [a, b] of [[3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14]]) out.push({ i: a, j: b, rest: d(a, b), stiffness: 1, mode: 0 });
  // Joint limits as minimum distances: elbows fold no further than a fist at the shoulder, knees no further than about 120 degrees, thighs not into the chest
  out.push({ i: 3, j: 5, rest: 0.15, stiffness: 1, mode: 1 });
  out.push({ i: 6, j: 8, rest: 0.15, stiffness: 1, mode: 1 });
  out.push({ i: 9, j: 11, rest: 0.45, stiffness: 1, mode: 1 });
  out.push({ i: 12, j: 14, rest: 0.45, stiffness: 1, mode: 1 });
  out.push({ i: 1, j: 10, rest: 0.45, stiffness: 1, mode: 1 });
  out.push({ i: 1, j: 13, rest: 0.45, stiffness: 1, mode: 1 });
  return out;
}

const GRAVITY = -9.81;
/** Hash cell: every point of a body lies within 1 m of its pelvis, so two touching bodies have pelvises in neighbouring cells */
const CELL = 2.0;
const HASH_SIZE = 4096;
/** Pair-list slack per capsule: 0.08 m covers 4.8 m/s of approach per side over the two substeps between rebuilds */
const MARGIN = 0.08;
const GROUND_FRICTION = 0.6;
const DAMPING = 0.999;
// Sleeping. Each body keeps a smoothed speed: its fastest point's speed squared, averaged over about 10 substeps, so the solver's own
// jitter (a hand or foot of a settled body spikes to 0.5-0.9 m/s now and then; the median is 0.04 m/s) neither keeps it awake nor wakes
// others. Below SLEEP_SPEED for SLEEP_STEPS substeps, it sleeps: it is not integrated or solved, and in contacts it is a fixed obstacle.
// It wakes when shoved, when a contact pushes into it deeper than WAKE_DEPTH, or when an awake body in its pair list has a smoothed speed
// over WAKE_SPEED (it may be hitting it, or leaving it unsupported).
const SLEEP_SPEED = 0.12;
const SLEEP_STEPS = 30;
const WAKE_SPEED = 0.5;
const WAKE_DEPTH = 0.03;
const SMOOTH = 0.1;

export class XpbdWorld implements BenchWorld {
  readonly name = "xpbd";
  readonly bodyCount: number;
  stepIndex = 0;
  private iterations: number;
  private seed: number;
  private links = templateLinks();
  private p: Float64Array; // positions
  private q: Float64Array; // positions at the start of the substep
  private w: Float64Array; // inverse masses
  private r: Float64Array; // radius per point (ground contact)
  // Broadphase
  private cellStart = new Int32Array(HASH_SIZE + 1);
  private cellOf: Int32Array;
  private sorted: Int32Array;
  private stamp: Int32Array;
  private box: Float64Array; // per capsule: min xyz, max xyz
  private bodyBox: Float64Array; // per body: min xyz, max xyz
  private cand: Int32Array = new Int32Array(1 << 16); // capsule pairs (global capsule index a, b)
  private candCount = 0;
  private markCounter = 0;
  lastPairs = 0;
  // Sleeping, per body
  private asleep: Uint8Array;
  private calm: Int32Array; // substeps in a row below SLEEP_SPEED
  private speed2: Float64Array; // smoothed squared speed (m²/s²) of the body's fastest point
  private wakeNext: Uint8Array; // woken by a contact or a fast neighbour; applied at the start of the next substep

  private sleeping: boolean;

  constructor(spawns: Spawn[], seed: number, iterations = 4, sleeping = true) {
    this.sleeping = sleeping;
    this.bodyCount = spawns.length;
    this.seed = seed;
    this.iterations = iterations;
    const n = spawns.length * POINT_COUNT;
    this.p = new Float64Array(n * 3);
    this.q = new Float64Array(n * 3);
    this.w = new Float64Array(n);
    this.r = new Float64Array(n);
    this.cellOf = new Int32Array(spawns.length);
    this.sorted = new Int32Array(spawns.length);
    this.stamp = new Int32Array(spawns.length).fill(-1);
    this.box = new Float64Array(spawns.length * PART_COUNT * 6);
    this.bodyBox = new Float64Array(spawns.length * 6);
    this.asleep = new Uint8Array(spawns.length);
    this.calm = new Int32Array(spawns.length);
    // Above the sleep line at the start, so a body dropped from rest falls before it can sleep
    this.speed2 = new Float64Array(spawns.length).fill(4 * SLEEP_SPEED * SLEEP_SPEED);
    this.wakeNext = new Uint8Array(spawns.length);
    const mass = new Float64Array(POINT_COUNT);
    const rad = new Float64Array(POINT_COUNT);
    for (const part of PARTS) {
      mass[part.a] += part.mass / 2;
      mass[part.b] += part.mass / 2;
      rad[part.a] = Math.max(rad[part.a], part.radius);
      rad[part.b] = Math.max(rad[part.b], part.radius);
    }
    spawns.forEach((s, b) => {
      for (let k = 0; k < POINT_COUNT; k++) {
        const g = b * POINT_COUNT + k;
        const wp = placePoint(POINTS[k], s);
        this.p[g * 3] = this.q[g * 3] = wp[0];
        this.p[g * 3 + 1] = this.q[g * 3 + 1] = wp[1];
        this.p[g * 3 + 2] = this.q[g * 3 + 2] = wp[2];
        this.w[g] = 1 / mass[k];
        this.r[g] = rad[k];
      }
    });
  }

  step(): void {
    const dt = SUBSTEP;
    const { p, q } = this;
    const np = this.bodyCount * POINT_COUNT;
    const { asleep, calm, wakeNext } = this;
    // Integrate: velocity from the last substep's motion, gravity, and any shove due now. Sleeping bodies stay put.
    for (let b = 0; b < this.bodyCount; b++) {
      const shove = shoveVelocity(this.stepIndex, b, p[b * POINT_COUNT * 3], this.seed);
      if (wakeNext[b] || shove) {
        // Woken bodies start their smoothed speed above the sleep line, so they stay up at least a few substeps
        if (asleep[b]) this.speed2[b] = 4 * SLEEP_SPEED * SLEEP_SPEED;
        asleep[b] = 0; calm[b] = 0; wakeNext[b] = 0;
      }
      if (asleep[b]) continue;
      for (let k = 0; k < POINT_COUNT; k++) {
        const i = (b * POINT_COUNT + k) * 3;
        let vx = (p[i] - q[i]) / dt * DAMPING;
        let vy = (p[i + 1] - q[i + 1]) / dt * DAMPING + GRAVITY * dt;
        let vz = (p[i + 2] - q[i + 2]) / dt * DAMPING;
        if (shove) { vx = shove[0]; vy = shove[1]; vz = shove[2]; }
        q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
        p[i] += vx * dt; p[i + 1] += vy * dt; p[i + 2] += vz * dt;
      }
    }
    // The pair list is rebuilt every other substep; MARGIN covers what moves in between
    if (this.stepIndex % 2 === 0) this.broadphase();
    for (let it = 0; it < this.iterations; it++) {
      this.solveLinks();
      this.solveContacts();
      this.solveGround(np);
    }
    // Ground friction: points touching the ground keep only part of their sideways motion
    for (let g = 0; g < np; g++) {
      const i = g * 3;
      if (p[i + 1] <= this.r[g] + 1e-3) {
        p[i] = q[i] + (p[i] - q[i]) * (1 - GROUND_FRICTION);
        p[i + 2] = q[i + 2] + (p[i + 2] - q[i + 2]) * (1 - GROUND_FRICTION);
      }
    }
    // Who goes to sleep: the smoothed speed of the body's fastest point
    const calmLimit = SLEEP_SPEED * SLEEP_SPEED;
    for (let b = 0; b < this.bodyCount; b++) {
      if (asleep[b]) { this.speed2[b] = 0; continue; }
      let worst = 0;
      for (let k = 0; k < POINT_COUNT; k++) {
        const i = (b * POINT_COUNT + k) * 3;
        const dx = p[i] - q[i], dy = p[i + 1] - q[i + 1], dz = p[i + 2] - q[i + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > worst) worst = d2;
      }
      this.speed2[b] += (worst / (dt * dt) - this.speed2[b]) * SMOOTH;
      calm[b] = this.speed2[b] < calmLimit ? calm[b] + 1 : 0;
      if (this.sleeping && calm[b] >= SLEEP_STEPS) {
        asleep[b] = 1;
        // Asleep with no velocity: when it wakes it starts from rest
        for (let k = 0; k < POINT_COUNT; k++) {
          const i = (b * POINT_COUNT + k) * 3;
          q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
        }
      }
    }
    this.stepIndex++;
  }

  /** Bodies asleep now */
  sleepingBodies(): number {
    let n = 0;
    for (let b = 0; b < this.bodyCount; b++) n += this.asleep[b];
    return n;
  }

  private solveLinks(): void {
    const { p, w, links, asleep } = this;
    for (let b = 0; b < this.bodyCount; b++) {
      if (asleep[b]) continue;
      const base = b * POINT_COUNT;
      for (let c = 0; c < links.length; c++) {
        const L = links[c];
        const i = (base + L.i) * 3, j = (base + L.j) * 3;
        const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (len < 1e-9) continue;
        let err = len - L.rest;
        if (L.mode === 1 && err >= 0) continue;
        if (L.mode === 2 && err <= 0) continue;
        const wi = w[base + L.i], wj = w[base + L.j];
        const s = (err / len) * L.stiffness / (wi + wj);
        p[i] += dx * s * wi; p[i + 1] += dy * s * wi; p[i + 2] += dz * s * wi;
        p[j] -= dx * s * wj; p[j + 1] -= dy * s * wj; p[j + 2] -= dz * s * wj;
      }
    }
  }

  private solveGround(np: number): void {
    const { p, r } = this;
    for (let g = 0; g < np; g++) if (p[g * 3 + 1] < r[g]) p[g * 3 + 1] = r[g];
  }

  private hashCell(x: number, z: number): number {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    return ((Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) >>> 0) & (HASH_SIZE - 1);
  }

  /** Bodies into a hash by pelvis (counting sort, so a cell lists bodies in index order), then capsule pairs whose boxes overlap */
  private broadphase(): void {
    const { p, cellStart, cellOf, sorted, stamp, box } = this;
    const nb = this.bodyCount;
    cellStart.fill(0);
    for (let b = 0; b < nb; b++) {
      const i = b * POINT_COUNT * 3;
      cellOf[b] = this.hashCell(p[i], p[i + 2]);
      cellStart[cellOf[b] + 1]++;
    }
    for (let c = 0; c < HASH_SIZE; c++) cellStart[c + 1] += cellStart[c];
    const fill = cellStart.slice(0, HASH_SIZE);
    for (let b = 0; b < nb; b++) sorted[fill[cellOf[b]]++] = b;
    // Capsule boxes, and each body's box around them
    const bbox = this.bodyBox;
    for (let b = 0; b < nb; b++) {
      const bo = b * 6;
      bbox[bo] = bbox[bo + 1] = bbox[bo + 2] = Infinity;
      bbox[bo + 3] = bbox[bo + 4] = bbox[bo + 5] = -Infinity;
      for (let k = 0; k < PART_COUNT; k++) {
        const part = PARTS[k];
        const a = (b * POINT_COUNT + part.a) * 3, e = (b * POINT_COUNT + part.b) * 3;
        const o = (b * PART_COUNT + k) * 6, pad = part.radius + MARGIN;
        box[o] = Math.min(p[a], p[e]) - pad; box[o + 3] = Math.max(p[a], p[e]) + pad;
        box[o + 1] = Math.min(p[a + 1], p[e + 1]) - pad; box[o + 4] = Math.max(p[a + 1], p[e + 1]) + pad;
        box[o + 2] = Math.min(p[a + 2], p[e + 2]) - pad; box[o + 5] = Math.max(p[a + 2], p[e + 2]) + pad;
        for (let c = 0; c < 3; c++) {
          if (box[o + c] < bbox[bo + c]) bbox[bo + c] = box[o + c];
          if (box[o + 3 + c] > bbox[bo + 3 + c]) bbox[bo + 3 + c] = box[o + 3 + c];
        }
      }
    }
    this.candCount = 0;
    let pairs = 0;
    for (let b = 0; b < nb; b++) {
      const i = b * POINT_COUNT * 3;
      const cx = Math.floor(p[i] / CELL), cz = Math.floor(p[i + 2] / CELL);
      const mark = ++this.markCounter;
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const h = ((Math.imul(cx + ox, 73856093) ^ Math.imul(cz + oz, 19349663)) >>> 0) & (HASH_SIZE - 1);
        for (let s = cellStart[h]; s < cellStart[h + 1]; s++) {
          const o = sorted[s];
          // A body can sit in more than one neighbouring cell's list only through a hash collision; the mark is new for every body of
          // every pass, so a mark left by an earlier pass never skips a pair
          if (o <= b || stamp[o] === mark) continue;
          stamp[o] = mark;
          // Two sleeping bodies don't move, so they can't push each other
          if (this.asleep[b] && this.asleep[o]) continue;
          const A = b * 6, B = o * 6;
          if (bbox[A] > bbox[B + 3] || bbox[B] > bbox[A + 3] || bbox[A + 1] > bbox[B + 4] || bbox[B + 1] > bbox[A + 4] || bbox[A + 2] > bbox[B + 5] || bbox[B + 2] > bbox[A + 5]) continue;
          pairs++;
          // A fast awake neighbour wakes a sleeper it is near: it may be hitting it or leaving it unsupported
          const fast = WAKE_SPEED * WAKE_SPEED;
          if (this.asleep[b] && this.speed2[o] > fast) this.wakeNext[b] = 1;
          if (this.asleep[o] && this.speed2[b] > fast) this.wakeNext[o] = 1;
          this.capsulePairs(b, o);
        }
      }
    }
    this.lastPairs = pairs;
  }

  private capsulePairs(b: number, o: number): void {
    const box = this.box, bb = this.bodyBox, O = o * 6;
    for (let k = 0; k < PART_COUNT; k++) {
      const A = (b * PART_COUNT + k) * 6;
      if (box[A] > bb[O + 3] || bb[O] > box[A + 3] || box[A + 1] > bb[O + 4] || bb[O + 1] > box[A + 4] || box[A + 2] > bb[O + 5] || bb[O + 2] > box[A + 5]) continue;
      for (let m = 0; m < PART_COUNT; m++) {
        const B = (o * PART_COUNT + m) * 6;
        if (box[A] > box[B + 3] || box[B] > box[A + 3] || box[A + 1] > box[B + 4] || box[B + 1] > box[A + 4] || box[A + 2] > box[B + 5] || box[B + 2] > box[A + 5]) continue;
        // Boxes of slanted bones are loose: keep the pair only if the bones are really within reach
        const P1 = PARTS[k], P2 = PARTS[m];
        const reach = P1.radius + P2.radius + MARGIN * 2;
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

  // The last closest() result: the parameters on each segment and the vector between the points (first minus second)
  private cs = 0;
  private ct = 0;
  private cx = 0;
  private cy = 0;
  private cz = 0;

  /** Closest points of segments ia-ib and ic-id (Ericson, Real-Time Collision Detection 5.1.9); returns the squared distance */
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
    let t = (bb * s + f) / e;
    if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -cc / a)); }
    else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (bb - cc) / a)); }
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
      const rr = P1.radius + P2.radius;
      if (dist2 >= rr * rr) continue;
      const s = this.cs, t = this.ct;
      const nx0 = this.cx, ny0 = this.cy, nz0 = this.cz;
      const dist = Math.sqrt(dist2);
      let nx = 0, ny = 1, nz = 0;
      if (dist > 1e-9) { nx = nx0 / dist; ny = ny0 / dist; nz = nz0 / dist; }
      const pen = rr - dist;
      // A sleeping side is a fixed obstacle (no inverse mass); pushed into hard enough, it wakes for the next substep
      if (pen > WAKE_DEPTH) { if (s1) this.wakeNext[b1] = 1; if (s2) this.wakeNext[b2] = 1; }
      const w1 = s1 ? 0 : 1, w2 = s2 ? 0 : 1;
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

  readPose(out: Float64Array): void {
    const p = this.p;
    let o = 0;
    for (let b = 0; b < this.bodyCount; b++) {
      for (let k = 0; k < PART_COUNT; k++) {
        const part = PARTS[k];
        const i = (b * POINT_COUNT + part.a) * 3, j = (b * POINT_COUNT + part.b) * 3;
        const dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2];
        out[o] = (p[i] + p[j]) / 2; out[o + 1] = (p[i + 1] + p[j + 1]) / 2; out[o + 2] = (p[i + 2] + p[j + 2]) / 2;
        // Rotation taking +y onto the bone (no twist: a particle bone has none)
        const len = Math.hypot(dx, dy, dz) || 1;
        const ux = dx / len, uy = dy / len, uz = dz / len;
        // q = normalize(1 + uy, cross(y, u)) = (uz, 0, -ux) as the axis part
        let qx = uz, qy = 0, qz = -ux, qw = 1 + uy;
        if (qw < 1e-6) { qx = 1; qy = 0; qz = 0; qw = 0; }
        const ql = Math.hypot(qx, qy, qz, qw);
        out[o + 3] = qx / ql; out[o + 4] = qy / ql; out[o + 5] = qz / ql; out[o + 6] = qw / ql;
        o += 7;
      }
    }
  }

  /** Raw positions, for the determinism hash */
  positions(): Float64Array {
    return this.p;
  }

  /** The worst stretch of a bone or the torso: our joints are shared points, so a joint opens only as its bones stretch */
  jointGap(): number {
    const { p, links } = this;
    let worst = 0;
    for (let b = 0; b < this.bodyCount; b++) {
      const base = b * POINT_COUNT;
      for (const L of links) {
        if (L.mode !== 0 || L.stiffness < 1) continue;
        const i = (base + L.i) * 3, j = (base + L.j) * 3;
        const len = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]);
        worst = Math.max(worst, Math.abs(len - L.rest));
      }
    }
    return worst;
  }

  /** Parts of bodies that are awake */
  awakeParts(): number {
    return (this.bodyCount - this.sleepingBodies()) * PART_COUNT;
  }

  dispose(): void {}
}
