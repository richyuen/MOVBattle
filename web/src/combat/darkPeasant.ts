import { Color3, Matrix, Mesh, MeshBuilder, TransformNode, Vector3, type Scene } from "@babylonjs/core";
import type { RuntimeUnit } from "../units/runtimeUnit";
import type { ArticulatedBody } from "../units/bodyBuilder";
import { getMaterialFactory } from "../units/materialFactory";
import { isVehicleUnit } from "../units/vehicleBuilder";
import { acting } from "./tally";
import type { ProjectileShape, ProjectileSystem } from "./projectileSystem";
import type { VisualEffects } from "./visualEffects";

/*
 * The Dark Peasant's kit (2026-12-11, our own; after the TABS wiki's description of him, legacy.dark_peasant). Two big black magic hands circle him
 * on a sphere; his own hands burn with a violet aura. Every number of damage is a share of his blow B (his attack profile's damage times his
 * damageMultiplier), so loop/scripts/balance can fit the whole kit by that one knob.
 *
 * DARK_KIT:
 * - hands: they circle .orbit m out round a centre .centre m up, turning .turn rad/s, bobbing over the sphere's height by .bob rad.
 * - grab: a free hand reaches (.reach s) a man within .range m who is not a giant, a vehicle, crew, a rider or fixed, lifts him .lift m over .hold s,
 *   then, every .cooldown s at most:
 *     throw: if another enemy stands within .throwNear m of him, hurls him onto that man over .throwFor s: .throwHit B to each, a blast of .throwSplash m;
 *     slam:  else if .crowd or more enemies are within .slamSplash m of him, drives him into the ground (.slamFor s): .slamHit B to him, .slamSplashHit B
 *            to every other enemy within .slamSplash m;
 *     fling: else throws him high (.flingSpeed out, .flingLift up) for .flingHit B.
 * - stream: otherwise his blow is .count dark bolts .every s apart from his own hands, .boltHit B each, bursting .boltSplash m wide.
 * - guard: a missile coming within .guard m of his middle is taken by a free hand (busy .busy s after): stopped; a gatling's bullet is sent back at
 *   whoever fired it; round shot (cannonballs, rocks, bombs, pumpkins, barrels) is thrown back at him. A musket ball fired at him (an instant shot)
 *   is caught and sent back too. A Gunslinger's falling bullets are caught and not returned: they fall from the sky, not along a line from him.
 * - repulse: when an enemy comes within .near m, the hands spread to .spread m (.out s) and snap shut (.in s): .hit B to every enemy within .radius m,
 *   thrown .push out and .lift up. Then .cooldown s.
 */
export const DARK_KIT = {
  hands: { orbit: 1.75, centre: 1.45, turn: 1.4, bob: 0.6 },
  grab: { range: 9, reach: 0.35, hold: 0.45, lift: 2.2, cooldown: 3.5, throwNear: 9, throwFor: 0.5, throwHit: 2.2, throwSplash: 1.6, crowd: 3, slamFor: 0.18, slamHit: 2.5, slamSplash: 2.6, slamSplashHit: 1.2, flingSpeed: 5, flingLift: 15, flingHit: 2.0 },
  stream: { count: 5, every: 0.12, boltHit: 0.55, boltSplash: 1.3 },
  guard: { guard: 2.6, busy: 1.4, move: 0.12 },
  repulse: { near: 3.2, radius: 4.6, spread: 3.2, out: 0.28, in: 0.12, hit: 2.4, push: 12, lift: 7, cooldown: 6 },
};
/** The missiles a hand catches and throws back, not just stops */
const ROUND_SHOT = new Set<ProjectileShape>(["cannonball", "davinci_ball", "stone", "bomb", "pumpkin", "barrel"]);
const BULLETS = new Set<ProjectileShape>(["gatling_bullet"]);

type Mode = "orbit" | "move" | "reach" | "hold" | "carry" | "repulse";
interface Hand {
  node: TransformNode;
  mode: Mode;
  at: Vector3; // world, where it is now
  from: Vector3; to: Vector3; t0: number; t1: number;
  busyUntil: number;
  victim?: RuntimeUnit;
  action?: "throw" | "slam" | "fling";
  onto?: RuntimeUnit;
}
interface Peasant { unit: RuntimeUnit; hands: Hand[]; blow: number; grabReadyAt: number; repulseReadyAt: number; repulseAt: number }

export interface DarkHost {
  units: () => readonly RuntimeUnit[];
  projectiles: () => ProjectileSystem | null | undefined;
  effects: () => VisualEffects | null | undefined;
  splash: (center: Vector3, radius: number, team: number, damage: number, impulse: Vector3) => void;
  log: (unit: RuntimeUnit, kind: string, now: number, at?: Vector3) => void;
  blowOf: (unit: RuntimeUnit) => number;
}

const flat = (v: Vector3) => new Vector3(v.x, 0, v.z);

export class DarkPeasantKit {
  private _peasants = new Map<RuntimeUnit, Peasant>();
  constructor(private host: DarkHost) {}

  reset(): void { this._peasants.clear(); }

  private _state(unit: RuntimeUnit, now: number): Peasant | null {
    let s = this._peasants.get(unit);
    if (s) return s;
    const nodes = unit.body.root.getChildren((n) => n.name === "darkMagicHand", false) as TransformNode[];
    if (nodes.length === 0) return null;
    s = { unit, blow: this.host.blowOf(unit), grabReadyAt: now + 1, repulseReadyAt: now, repulseAt: -1, hands: nodes.map((node, i) => {
      const at = this._orbitAt(unit, i, now);
      return { node, mode: "orbit" as Mode, at, from: at.clone(), to: at.clone(), t0: now, t1: now, busyUntil: 0 };
    }) };
    this._peasants.set(unit, s);
    return s;
  }

  private _centre(unit: RuntimeUnit): Vector3 { return unit.position.add(new Vector3(0, DARK_KIT.hands.centre, 0)); }

  private _orbitAt(unit: RuntimeUnit, i: number, now: number): Vector3 {
    const H = DARK_KIT.hands, a = now * H.turn + i * Math.PI, e = Math.sin(now * 0.9 + i * 1.7) * H.bob;
    return this._centre(unit).add(new Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)).scale(H.orbit));
  }

  private _free(s: Peasant, now: number): Hand | null {
    return s.hands.find((h) => h.mode === "orbit" && now >= h.busyUntil) ?? null;
  }

  private _sendHand(h: Hand, to: Vector3, now: number, secs: number, mode: Mode): void {
    h.from = h.at.clone(); h.to = to.clone(); h.t0 = now; h.t1 = now + secs; h.mode = mode;
  }

  private _grabbable(u: RuntimeUnit, team: number): boolean {
    const size = u.definition.size ?? "medium";
    return !u.isDead && u.team !== team && u.isTargetable && !u.linkedParent && !u.isAnchoredActor && !u.isHung && !isVehicleUnit(u.definition.id) && size !== "giant" && size !== "colossal";
  }

  private _enemiesNear(at: Vector3, team: number, r: number, but?: RuntimeUnit): RuntimeUnit[] {
    return this.host.units().filter((u) => u !== but && !u.isDead && u.team !== team && u.isTargetable && !u.linkedParent && Vector3.Distance(flat(u.position), flat(at)) <= r);
  }

  /** His blow: a grab if one is ready and a man is in reach, else a stream of dark bolts. Always handled. */
  attack(unit: RuntimeUnit, target: RuntimeUnit, now: number): void {
    const s = this._state(unit, now);
    if (!s) return;
    const G = DARK_KIT.grab, hand = this._free(s, now);
    if (hand && now >= s.grabReadyAt) {
      const inReach = (u: RuntimeUnit) => this._grabbable(u, unit.team) && Vector3.Distance(flat(u.position), flat(unit.position)) <= G.range;
      let victim: RuntimeUnit | null = inReach(target) ? target : null;
      if (!victim) {
        let best = Infinity;
        for (const u of this.host.units()) if (inReach(u)) { const d = Vector3.Distance(u.position, unit.position); if (d < best) { best = d; victim = u; } }
      }
      if (victim) {
        s.grabReadyAt = now + G.cooldown;
        hand.victim = victim;
        this._sendHand(hand, victim.position.add(new Vector3(0, 1.1, 0)), now, G.reach, "reach");
        this.host.log(unit, "dark_grab", now, victim.position);
        return;
      }
    }
    this._stream(s, target, now);
  }

  private _stream(s: Peasant, target: RuntimeUnit, now: number): void {
    const ps = this.host.projectiles();
    if (!ps) return;
    const S = DARK_KIT.stream, unit = s.unit;
    const fists = [unit.body.rightHand, unit.body.leftHand].map((n) => { chain(n); return n.getAbsolutePosition().clone(); });
    const dir = flat(target.position.subtract(unit.position));
    if (dir.lengthSquared() > 1e-6) dir.normalize();
    for (let k = 0; k < S.count; k++) ps.spawnProjectile("dark_bolt", fists[k % 2], target, s.blow * S.boltHit, dir.scale(3), S.boltSplash, unit.team, this.host.units(), undefined, k * S.every, { originLift: 0, targetLift: 1 });
    this.host.log(unit, "dark_stream", now, target.position);
  }

  /** Every step: hands circle, reach, carry and strike; the repulse goes off when an enemy closes. */
  update(units: readonly RuntimeUnit[], now: number): void {
    // a peasant from a battle that has been cleared away no longer guards or strikes
    if (this._peasants.size > 0) { const live = new Set(units); for (const u of [...this._peasants.keys()]) if (!live.has(u)) this._peasants.delete(u); }
    for (const unit of units) {
      if (unit.definition.behaviorPreset !== "iconic_dark_peasant") continue;
      const s = this._state(unit, now);
      if (!s) continue;
      if (unit.isDead) { for (const h of s.hands) h.node.setEnabled(false); continue; }
      acting.unit = unit;
      this._repulse(s, now);
      for (let i = 0; i < s.hands.length; i++) this._stepHand(s, s.hands[i], i, now);
      this._place(s);
    }
  }

  private _stepHand(s: Peasant, h: Hand, i: number, now: number): void {
    const G = DARK_KIT.grab, unit = s.unit;
    const k = h.t1 > h.t0 ? Math.min(1, (now - h.t0) / (h.t1 - h.t0)) : 1, e = k * k * (3 - 2 * k);
    const lerp = () => Vector3.Lerp(h.from, h.to, e);
    switch (h.mode) {
      case "orbit": h.at = this._orbitAt(unit, i, now); return;
      case "move": h.at = lerp(); if (k >= 1) h.mode = "orbit"; if (k >= 1) h.at = this._orbitAt(unit, i, now); return;
      case "repulse": return; // placed by _repulse
      case "reach": {
        const v = h.victim;
        if (!v || v.isDead || v.isHung) { this._release(h, i, s, now); return; }
        h.to = v.position.add(new Vector3(0, 1.1, 0));
        h.at = lerp();
        if (k >= 1) {
          // seized: up he goes
          h.from = v.position.clone(); h.to = v.position.add(new Vector3(0, G.lift, 0)); h.t0 = now; h.t1 = now + G.hold; h.mode = "hold";
        }
        return;
      }
      case "hold": {
        const v = h.victim!;
        if (v.isDead) { this._release(h, i, s, now); return; }
        const p = lerp();
        v.hangAt(p, now + 0.15);
        h.at = p.add(new Vector3(0, 1.1, 0));
        if (k >= 1) this._decide(s, h, now);
        return;
      }
      case "carry": {
        const v = h.victim!;
        let p = lerp();
        if (h.action === "throw") p = p.add(new Vector3(0, 2.2 * 4 * e * (1 - e), 0));
        if (!v.isDead) v.hangAt(p, now + 0.15);
        h.at = p.add(new Vector3(0, 1.1, 0));
        if (k >= 1) { this._strike(s, h, now); this._release(h, i, s, now); }
        return;
      }
    }
  }

  /** Held aloft: throw him onto a neighbour, slam him into a crowd, or fling him off */
  private _decide(s: Peasant, h: Hand, now: number): void {
    const G = DARK_KIT.grab, v = h.victim!, team = s.unit.team;
    const others = this._enemiesNear(v.position, team, G.throwNear, v);
    let onto: RuntimeUnit | null = null, best = Infinity;
    for (const o of others) { const d = Vector3.Distance(o.position, v.position); if (d < best && d > 1.2) { best = d; onto = o; } }
    const crowd = this._enemiesNear(v.position, team, G.slamSplash, v).length;
    if (crowd >= G.crowd || !onto) {
      if (crowd >= G.crowd) { h.action = "slam"; this._sendHand(h, flat(v.position), now, G.slamFor, "carry"); h.from = v.position.clone(); return; }
      h.action = "fling";
      const out = flat(v.position.subtract(s.unit.position));
      if (out.lengthSquared() < 1e-6) out.set(1, 0, 0);
      v.applyDamage(s.blow * G.flingHit, Vector3.Zero());
      if (!v.isDead) v.applyBlastLaunch(out.normalize(), G.flingSpeed, G.flingLift, true);
      this.host.log(s.unit, "dark_fling", now, v.position);
      h.victim = undefined;
      this._sendHand(h, this._orbitAt(s.unit, s.hands.indexOf(h), now + 0.3), now, 0.3, "move");
      return;
    }
    h.action = "throw"; h.onto = onto;
    this._sendHand(h, flat(onto.position), now, G.throwFor, "carry");
    h.from = v.position.clone();
  }

  private _strike(s: Peasant, h: Hand, now: number): void {
    const G = DARK_KIT.grab, v = h.victim!, team = s.unit.team, at = flat(v.position);
    const fx = this.host.effects();
    if (h.action === "throw") {
      v.applyDamage(s.blow * G.throwHit, Vector3.Zero());
      if (h.onto && !h.onto.isDead) h.onto.applyDamage(s.blow * G.throwHit, flat(h.onto.position.subtract(s.unit.position)).normalize().scale(4));
      this.host.splash(at, G.throwSplash, team, s.blow * G.throwHit * 0.4, Vector3.Zero());
      fx?.spawnExplosionBurst(at, 0.9, new Color3(0.45, 0.15, 0.7));
      this.host.log(s.unit, "dark_throw", now, at);
    } else {
      v.applyDamage(s.blow * G.slamHit, Vector3.Zero());
      for (const o of this._enemiesNear(at, team, G.slamSplash, v)) o.applyDamage(s.blow * G.slamSplashHit, flat(o.position.subtract(at)).normalize().scale(5));
      fx?.spawnExplosionBurst(at, 1.2, new Color3(0.45, 0.15, 0.7));
      this.host.log(s.unit, "dark_slam", now, at);
    }
  }

  private _release(h: Hand, i: number, s: Peasant, now: number): void {
    h.victim = undefined; h.onto = undefined; h.action = undefined;
    this._sendHand(h, this._orbitAt(s.unit, i, now + 0.3), now, 0.3, "move");
  }

  private _repulse(s: Peasant, now: number): void {
    const R = DARK_KIT.repulse, unit = s.unit;
    if (s.repulseAt < 0) {
      if (now < s.repulseReadyAt || this._enemiesNear(unit.position, unit.team, R.near).length === 0) return;
      s.repulseAt = now;
      for (const h of s.hands) { if (h.victim && !h.victim.isDead) h.victim = undefined; h.mode = "repulse"; }
      this.host.log(unit, "dark_repulse_start", now, unit.position);
      return;
    }
    const t = now - s.repulseAt, c = this._centre(unit);
    const r = t < R.out ? 0.6 + (R.spread - 0.6) * (t / R.out) : Math.max(0.3, R.spread * (1 - (t - R.out) / R.in));
    s.hands.forEach((h, i) => { const a = i * Math.PI + now * 4; h.at = c.add(new Vector3(Math.cos(a) * r, 0.2, Math.sin(a) * r)); });
    if (t < R.out + R.in) return;
    // the snap: everyone near is blasted away
    for (const o of this._enemiesNear(unit.position, unit.team, R.radius)) {
      o.applyDamage(s.blow * R.hit, Vector3.Zero());
      const out = flat(o.position.subtract(unit.position));
      if (out.lengthSquared() < 1e-6) out.set(1, 0, 0);
      if (!o.isDead && !isVehicleUnit(o.definition.id)) o.applyBlastLaunch(out.normalize(), R.push, R.lift, true);
    }
    this.host.effects()?.spawnExplosionBurst(flat(unit.position), 1.8, new Color3(0.45, 0.15, 0.7));
    this.host.log(unit, "dark_repulse", now, unit.position);
    s.repulseAt = -1; s.repulseReadyAt = now + R.cooldown;
    s.hands.forEach((h, i) => { h.mode = "orbit"; h.busyUntil = now + 0.4; h.at = this._orbitAt(unit, i, now); });
  }

  /** The hands drawn where they are: world points turned into the root's own space; each palm turned out from his middle */
  private _place(s: Peasant): void {
    const root = s.unit.body.root;
    const inv = Matrix.Invert(root.computeWorldMatrix(true));
    const c = Vector3.TransformCoordinates(this._centre(s.unit), inv);
    for (const h of s.hands) {
      h.node.setEnabled(true);
      const local = Vector3.TransformCoordinates(h.at, inv);
      h.node.position.copyFrom(local);
      h.node.lookAt(local.add(local.subtract(c)));
    }
  }

  /** Who is guarding `at` from team `team`'s missiles: a living Dark Peasant of the other side with a free hand near it */
  private _guard(at: Vector3, team: number, now: number): { s: Peasant; hand: Hand } | null {
    for (const s of this._peasants.values()) {
      if (s.unit.isDead || s.unit.team === team || s.repulseAt >= 0) continue;
      if (Vector3.Distance(at, this._centre(s.unit)) > DARK_KIT.guard.guard) continue;
      const hand = this._free(s, now);
      if (hand) return { s, hand };
    }
    return null;
  }

  private _block(s: Peasant, hand: Hand, at: Vector3, now: number): void {
    hand.busyUntil = now + DARK_KIT.guard.busy;
    this._sendHand(hand, at, now, DARK_KIT.guard.move, "move");
    this.host.effects()?.spawnSmokePuff(at, new Color3(0.3, 0.15, 0.45));
  }

  /** The shooter of a missile: the living man of its side nearest where it was fired from */
  private _shooter(origin: Vector3, team: number): RuntimeUnit | null {
    let best = Infinity, who: RuntimeUnit | null = null;
    for (const u of this.host.units()) {
      if (u.isDead || u.team !== team || !u.isTargetable) continue;
      const d = Vector3.Distance(flat(u.position), flat(origin));
      if (d < best) { best = d; who = u; }
    }
    return who;
  }

  /** ProjectileSystem.guardHook: a missile in flight near a guarded Dark Peasant is taken (stopped, sent back or thrown back) */
  guardMissile(at: Vector3, shape: ProjectileShape, team: number, origin: Vector3, damage: number, splash: number, knockback: Vector3, now: number): boolean {
    if (shape === "dark_bolt") return false;
    const g = this._guard(at, team, now);
    if (!g) return false;
    this._block(g.s, g.hand, at, now);
    acting.unit = g.s.unit;
    const shooter = this._shooter(origin, team);
    if (shooter && BULLETS.has(shape)) {
      shooter.applyDamage(damage, Vector3.Zero());
      this.host.projectiles()?.spawnPistolShot([at.clone()], shooter.position.add(new Vector3(0, 1.1, 0)));
      this.host.log(g.s.unit, "dark_return_bullet", now, at);
    } else if (shooter && ROUND_SHOT.has(shape)) {
      this.host.projectiles()?.spawnProjectile(shape, at.clone(), shooter, damage, knockback.scale(-1), splash, g.s.unit.team, this.host.units(), undefined, 0, { originLift: 0 });
      this.host.log(g.s.unit, "dark_return_shot", now, at);
    } else this.host.log(g.s.unit, "dark_block", now, at);
    return true;
  }

  /** An instant shot (a musket, a pistol) at a Dark Peasant: caught, and sent back at whoever fired it. True if caught. */
  catchShot(shooter: RuntimeUnit, target: RuntimeUnit, damage: number, now: number): boolean {
    const s = this._peasants.get(target);
    if (!s || target.isDead || s.repulseAt >= 0) return false;
    const hand = this._free(s, now);
    if (!hand) return false;
    const at = this._centre(target).add(flat(shooter.position.subtract(target.position)).normalize().scale(1.2));
    this._block(s, hand, at, now);
    acting.unit = target;
    shooter.applyDamage(damage, Vector3.Zero());
    acting.unit = shooter;
    this.host.projectiles()?.spawnPistolShot([at], shooter.position.add(new Vector3(0, 1.1, 0)));
    this.host.log(target, "dark_return_bullet", now, at);
    return true;
  }

  /** A Gunslinger's falling bullet landing at `at`: caught (not returned) by a guarding hand. True if caught. */
  catchDrop(at: Vector3, team: number, now: number): boolean {
    const g = this._guard(at.add(new Vector3(0, 1.2, 0)), team, now);
    if (!g) return false;
    this._block(g.s, g.hand, at.add(new Vector3(0, 1.6, 0)), now);
    this.host.log(g.s.unit, "dark_block", now, at);
    return true;
  }
}

function chain(node: TransformNode): void {
  const nodes: TransformNode[] = [];
  for (let n: TransformNode | null = node; n; n = n.parent as TransformNode | null) nodes.unshift(n);
  for (const n of nodes) n.computeWorldMatrix(true);
}

/*
 * DARK_HAND: the two magic hands and the auras on his own hands, sized in his standing height H. A hand is a carved black palm .palm H across with
 * four two-jointed fingers .finger H long, splayed and a little curled, a thumb, a ribbed cuff; violet knuckles lit .glow. An aura is three pale
 * violet see-through shells round each fist.
 */
const DARK_HAND = { palm: 0.24, finger: 0.17, black: new Color3(0.05, 0.03, 0.08), violet: new Color3(0.7, 0.35, 1), glow: 0.9 };

/** The Dark Peasant's two magic hands (named "darkMagicHand", moved by DarkPeasantKit) and the violet auras on his fists. */
export function buildDarkMagicHands(scene: Scene, body: ArticulatedBody): Mesh[] {
  const D = DARK_HAND, mf = getMaterialFactory();
  const black = mf.get("wood", D.black, { roughness: 0.25, emissive: D.black.scale(0.6) });
  const lit = mf.get("unlit", D.violet, { emissive: D.violet.scale(D.glow) });
  const H = body.metrics.headTopY - body.metrics.footBottomY;
  const out: Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const node = new TransformNode("darkMagicHand", scene);
    node.parent = body.root;
    node.position.set(i === 0 ? 0.9 : -0.9, H * 0.6, 0);
    const p = H * D.palm, f = H * D.finger;
    const part = (m: Mesh, mat = black) => { m.parent = node; m.material = mat; out.push(m); return m; };
    // the palm faces +z (out from him); fingers run up +y
    part(MeshBuilder.CreateBox("darkMagicPalm", { width: p, height: p * 1.05, depth: p * 0.34 }, scene));
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * p * 0.25, spread = (k - 1.5) * 0.12, len = f * (k === 1 || k === 2 ? 1 : 0.85);
      const a = part(MeshBuilder.CreateCylinder("darkMagicFinger", { height: len * 0.55, diameterTop: p * 0.17, diameterBottom: p * 0.2, tessellation: 6 }, scene));
      a.position.set(x + Math.sin(spread) * len * 0.25, p * 0.5 + len * 0.27, 0); a.rotation.set(0.15, 0, -spread);
      const b = part(MeshBuilder.CreateCylinder("darkMagicFingerTip", { height: len * 0.5, diameterTop: p * 0.1, diameterBottom: p * 0.16, tessellation: 6 }, scene));
      b.position.set(x + Math.sin(spread) * len * 0.7, p * 0.5 + len * 0.76, len * 0.1); b.rotation.set(0.45, 0, -spread * 1.3);
      const knuckle = part(MeshBuilder.CreateSphere("darkMagicKnuckle", { diameter: p * 0.15, segments: 6 }, scene), lit);
      knuckle.position.set(x, p * 0.52, p * 0.14);
    }
    const thumb = part(MeshBuilder.CreateCylinder("darkMagicThumb", { height: f * 0.6, diameterTop: p * 0.12, diameterBottom: p * 0.2, tessellation: 6 }, scene));
    thumb.position.set((i === 0 ? 1 : -1) * p * 0.6, p * 0.05, 0.02); thumb.rotation.z = (i === 0 ? -1 : 1) * 0.9;
    for (const y of [-0.55, -0.68]) {
      const cuff = part(MeshBuilder.CreateCylinder("darkMagicCuff", { height: p * 0.12, diameter: p * 1.05, tessellation: 10 }, scene), y === -0.55 ? lit : black);
      cuff.position.y = p * y;
    }
  }
  // the auras round his own fists
  const aura = mf.get("unlit", D.violet, { emissive: D.violet.scale(0.8), alpha: 0.28 });
  for (const fist of [body.rightHand, body.leftHand]) {
    for (let k = 0; k < 3; k++) {
      const shell = MeshBuilder.CreateIcoSphere("darkFistAura", { radius: H * (0.07 + k * 0.025), subdivisions: 1, flat: true }, scene);
      shell.parent = fist; shell.material = aura; shell.rotation.set(k * 0.7, k * 1.3, k * 0.4); shell.isPickable = false;
      out.push(shell);
    }
  }
  return out;
}
