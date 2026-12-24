// The men's and machines' small motions that only draw (render/polish.ts): wheels that turn with the ground covered, cloth and plumes that
// lag behind a move, the winners' cheer. Like the ragdolls and the terrain lift, each is written onto its node before a drawn frame and put
// back after it, so the battle, which reads those nodes, never sees one: the same battle whatever is drawn. Timed by the world clock and the
// ground a unit has covered between drawn frames; no random numbers.
//   wheel  a design part made by Workshop.part(joint, "wheel", centre, { radius }): turned about its joint's side axis by distance / radius
//   sway   a design part made by Workshop.part(joint, "sway", pivot, { droop, give, limit }): hung low at rest, lifted by the unit's speed, on a spring
//   cheer  the winners' arms thrown up and a hop, once the result is in
//   nock   an arrow on the string while a bow is drawn, from the string hand through the bow hand; gone at the loose, when the missile flies
//   eyes   a design part made by Workshop.part(joint, "eyes", ...): painted eyes squashed shut for a blink, wide at a blow, shut in death
//   wear   chips of bare wood on a unit's paint, more as it loses health: each found by a ray onto one of its pieces and stuck there
//   carry  a long weapon (a hand's gear longer than most of the man) is carried upright while no enemy is near, and lifted over a friend
//          who stands before its point; level again before a blow
//   heads  a great beast turns its head aside at another big body before it
//   falls  a beast, a horse, a cart or a gun, once dead, goes over on its side where it stands, and a tank breaks down (render/keelOver.ts)
//   sway   (too) a design's wings beat while the man flies: the Vampire's, in his swoop
//   gear   what a hand held (the Workshop puts it on a node of its own, "gear") is let go when the man dies, or fights on with his bare fists (the
//          Pike, once his pike has struck): tossed, it falls and lies flat. A long weapon in the hand of a man off his feet lies on the ground
//          beside him, whichever way his limp hand has turned, and is taken up again as he rises. A mounted knight's lance is set in his fist
import { Color3, Mesh, MeshBuilder, Quaternion, Ray, StandardMaterial, Vector3, VertexData } from "@babylonjs/core";
import type { AbstractMesh, InstancedMesh, Scene, TransformNode } from "@babylonjs/core";
import type { RuntimeUnit } from "../units/runtimeUnit";
import { VAMPIRE_BAT_NODE } from "../units/spookyDress";
import { TEAM_COLORS } from "../data/factionColors";
import { groundHeightAt, groundRolls, markStatic } from "../map/terrain";
import { withOwnRandom } from "../physics/random";
import { KeelOver } from "./keelOver";

export interface LifeOptions { wheels: boolean; sway: boolean; cheer: boolean; nock: boolean; gear: boolean; wear: boolean; faces: boolean; carry: boolean; heads: boolean; falls: boolean }

/**
 * The nocked arrow: the flying arrow's make (projectileSystem "arrow"), .slim of its thickness, reaching .past m beyond the bow fist, shown
 * once the string is drawn past .from. For the plain bows (.on): the Ice and Firework Archers carry their arrow on the bow already, the
 * Snake Archer nocks his snake, and a harpoon gun or a hatchet arm that borrows the bow's motion nocks nothing.
 */
const NOCK = { long: 0.75, thick: 0.035, tip: 0.1, tipWide: 0.055, fletch: 0.1, from: 0.2, behind: 0.04, slim: 0.7, past: 0.2, most: 1.1, on: /\.(archer|skeleton_archer|poacher|artemis|cupid|balloon_archer)$/ };
const SHAFT = new Color3(0.3, 0.2, 0.11);

interface Part { node: TransformNode; kind: "wheel" | "sway" | "gear" | "eyes" | "wing"; radius: number; give: number; limit: number; angle: number; speed: number; side: number; droop: number; drop?: Drop }
/** A thing let go: its middle `at` and turn `q` in the world, moving at `v` and turning about `axis`; `flat` its turn lying down, once landed at `landed` */
interface Drop { centre: Vector3; thin: Vector3; half: number; long: Vector3; reach: number; at: Vector3; q: Quaternion; v: Vector3; axis: Vector3; spin: number; landed: number; from?: Quaternion; flat?: Quaternion }
/**
 * Let go: by a dead man tossed .up m/s and .out m/s away from him, by a living one (.alive) no more than dropped before him; turning .spin rad/s, a long thing
 * slower (its ends no faster than .ends m/s), under .g; lying flat .settle s after it lands. An end that is down first stays on the ground and the rest follows,
 * at .level rad/s at most
 */
const DROP = { up: 1.7, out: 0.9, spin: 5, ends: 3, alive: { up: 0.3, out: 0.7 }, level: 8, g: 9.8, settle: 0.18 };
interface Life { lance?: Lance; carry?: Carry | null; cheerFrom?: number; lift: number; laid: number; way?: Vector3; dropped: boolean; head?: TransformNode | null; aside: number; parts: Part[]; x: number; z: number; seen: number; v: number; phase: number; chips: InstancedMesh[]; tried: number; health: number; struck: number }
/** A lance on the old look's node (wood/shop.ts heldAt): what the node turns about, how far from there the grip is, and the turn it was built to have in the hand */
interface Lance { node: TransformNode; pivot: Vector3; grip: Vector3; turn: Quaternion }
/** Eyes: a blink .blink s long every .every to .every + .spread s, squashed to .shut; wide (.wide) for .start s after a blow; .dead once dead */
const EYES = { blink: 0.13, every: 2.8, spread: 2.4, shut: 0.12, wide: 2.3, start: 0.32, dead: 0.3 };
/**
 * Wear: up to .most chips on a unit that has lost all its health, each .size to .size + .more m across (at a man's scale), a hair .lift
 * off the paint; on pieces at least .piece m across, struck from within .front rad of the way the unit faces.
 */
const WEAR = { most: 7, size: 0.045, more: 0.04, lift: 0.004, piece: 0.16, front: 2.2, shapes: 3 };
const BARE = new Color3(0.95, 0.83, 0.6), TORN = new Color3(0.55, 0.38, 0.2);

/**
 * A long weapon in a hand: its gear node, the way its far end points in that node, how far that end is from the fist and how far the butt is behind it; its thin
 * way in that node and how far it stands out from the fist that way and the other
 */
interface Carry { node: TransformNode; tip: Vector3; reach: number; back: number; thin: Vector3; over: number; under: number }
/**
 * Carrying: a weapon at least .long of the man's height is long. With no living enemy within .far m (and its own reach) it is held .up rad
 * above level; with a friend within .aside m of its line and inside its reach, .over rad. Eased at .ease 1/s, let down at .down 1/s for a blow.
 */
const CARRY = { long: 0.8, far: 6, up: 1.25, over: 0.95, aside: 0.55, ease: 5, down: 16 };
/** Laid down with a man off his feet: once his fist is within .low of his height of the ground, over .down s, and taken up over .up s; the way it lies is settled .settled of the way down */
const LAID = { low: 0.4, down: 0.3, up: 0.4, settled: 0.35 };
/** Heads: the beasts in .on turn the head .turn rad aside at a living body of radius .big m or more, within .near m of touching and before them */
const HEADS = { on: /\.(mammoth|sacred_elephant|elephant)$/, turn: 0.38, big: 0.9, near: 2.2, ease: 3 };

/** The cheer: arms up to .arms rad, pumping .pump rad at .beat Hz, the hop .hop m high; eased in over .ease s */
const CHEER = { arms: 2.7, pump: 0.28, beat: 2.3, hop: 0.16, ease: 0.35, spread: 0.35 };
/** A swaying part's spring: .pull 1/s² back to rest, .damp 1/s */
const SWAY = { pull: 60, damp: 9 };
/** A wing's beat: .back rad about the spine to and fro, .up rad up and down with it, .rate rad/s, the wings folding back at .ease 1/s once he is down */
const WING = { back: 0.55, up: 0.3, rate: 21, ease: 9 };

/** Straight off the ground at (x, z), for what lies on it: up, but where the ground rolls, and then the men's discs lie with its slope too (teamBases.ts) */
function offGround(x: number, z: number): Vector3 {
  if (!groundRolls()) return Vector3.Up();
  return new Vector3(groundHeightAt(x - 1, z) - groundHeightAt(x + 1, z), 2, groundHeightAt(x, z - 1) - groundHeightAt(x, z + 1)).normalize();
}

export class UnitLife {
  private lives = new WeakMap<RuntimeUnit, Life>();
  private saved: Array<{ node: TransformNode; q: Quaternion | null; x: number; y: number; z: number; px: number; py: number; pz: number; sy: number }> = [];
  private units: readonly RuntimeUnit[] = [];
  private clock = 0;
  private last = -1;
  /** The side that won, or null while the battle is undecided */
  private won: number | null = null;
  private arrows = new Map<RuntimeUnit, InstancedMesh>();
  private arrowOf = new Map<number, Mesh>();
  readonly keel = new KeelOver((node) => this.keep(node));

  constructor(private scene: Scene, private opts: LifeOptions) {
    scene.onBeforeRenderObservable.add(() => this.write());
    // Put back before the ragdolls put theirs back: what this wrote was written over theirs
    scene.onAfterRenderObservable.add(() => this.restore(), undefined, true);
  }

  /** Before each drawn frame: who is on the field, the world clock, and the winning side once the result is in (null before) */
  sync(units: readonly RuntimeUnit[], clock: number, winner: number | null): void {
    this.units = units;
    this.clock = clock;
    this.won = winner;
  }

  /** Where the dead `unit` lies, or will, with what of it stands where (KeelOver.lying): worked out here and now, whether or not a frame has been drawn since it died */
  lying(unit: RuntimeUnit, clock: number): ReturnType<KeelOver["lying"]> {
    if (!this.opts.falls || !this.keel.lying(unit)) return this.keel.lying(unit);
    const from = this.saved.length;
    this.keel.measure(unit, clock, this.units);
    this.restore(from);
    return this.keel.lying(unit);
  }

  private lifeOf(unit: RuntimeUnit): Life {
    let life = this.lives.get(unit);
    if (life) return life;
    const parts: Part[] = [];
    for (const node of unit.body.root.getDescendants(false, (n) => (n.metadata as { life?: string } | null)?.life !== undefined) as TransformNode[]) {
      const m = node.metadata as { life: Part["kind"]; radius?: number; give?: number; limit?: number; side?: number; droop?: number };
      // A wheel's radius is its axle's height over the ground the unit stands on
      node.computeWorldMatrix(true);
      const axle = node.getAbsolutePosition().y - unit.body.root.getAbsolutePosition().y;
      parts.push({ node, kind: m.life, radius: m.radius ?? Math.max(0.08, axle), give: m.give ?? 0.12, limit: m.limit ?? 0.5, angle: m.life === "wing" ? 0 : -(m.droop ?? 0.3), speed: 0, side: m.side ?? 0, droop: m.droop ?? 0.3 });
    }
    // A unit's own phase, from where it was placed: the winners do not hop as one
    const p = unit.body.root.position;
    life = { parts, x: p.x, z: p.z, seen: this.clock, v: 0, phase: ((Math.abs(p.x * 7.13 + p.z * 3.71) % 1) + 1) % 1, lift: 0, laid: 0, dropped: false, aside: 0, chips: [], tried: 0, health: unit.currentHealth, struck: -9 };
    this.lives.set(unit, life);
    const lance = unit.body.rightHand?.getChildren().find((n) => n.metadata?.grip) as TransformNode | undefined;
    if (lance) {
      const { at, turn } = lance.metadata.grip as { at: Vector3; turn: Quaternion }, pivot = lance.getPivotPoint();
      life.lance = { node: lance, pivot, grip: at.subtract(pivot), turn };
    }
    // (its long weapon measured now, while he stands)
    this.carried(unit, life);
    return life;
  }

  private keep(node: TransformNode): void {
    this.saved.push({ node, q: node.rotationQuaternion, x: node.rotation.x, y: node.rotation.y, z: node.rotation.z, px: node.position.x, py: node.position.y, pz: node.position.z, sy: node.scaling.y });
  }

  private write(): void {
    const dt = this.last < 0 ? 0 : Math.min(0.1, Math.max(0, this.clock - this.last));
    this.last = this.clock;
    for (const [unit, arrow] of this.arrows) {
      if (arrow.isDisposed() || unit.body.root.isDisposed()) { arrow.dispose(); this.arrows.delete(unit); } else arrow.setEnabled(false);
    }
    for (const unit of this.units) {
      const root = unit.body.root;
      if (root.isDisposed() || !root.isEnabled()) continue;
      const life = this.lifeOf(unit);
      if (this.opts.nock && !unit.isDead && !unit.isToppled && !unit.isDowned) this.nock(unit);
      if (this.opts.gear && life.lance) this.grip(life.lance);
      if (this.opts.wear) this.wear(unit, life);
      // The ground covered since the last drawn frame, along the way the unit faces
      const p = root.position, yaw = root.rotation.y;
      let moved = (p.x - life.x) * Math.sin(yaw) + (p.z - life.z) * Math.cos(yaw);
      if (Math.abs(moved) > 3) moved = 0; // placed elsewhere, a teleport
      life.x = p.x; life.z = p.z;
      if (dt > 0) life.v = moved / dt;
      // A blow: health lost since the last frame drawn
      if (unit.currentHealth < life.health - 1e-6) life.struck = this.clock;
      life.health = unit.currentHealth;
      if (!unit.isDead) this.keel.stands(unit);
      else if (this.opts.falls && !unit.hasLeft) this.keel.write(unit, this.clock, this.units);
      if (this.opts.gear && !unit.hasLeft) this.lay(unit, life, dt);
      const eyes = !this.opts.faces ? 1 : unit.isDead ? EYES.dead : this.clock - life.struck < EYES.start ? EYES.wide
        : (this.clock + life.phase * 9) % (EYES.every + life.phase * EYES.spread) < EYES.blink ? EYES.shut : 1;
      for (const part of life.parts) {
        if (part.node.isDisposed()) continue;
        if (part.kind === "eyes") {
          if (eyes !== 1) { this.keep(part.node); part.node.scaling.y = eyes; }
          continue;
        }
        if (part.kind === "gear") {
          if (!this.opts.gear || !(unit.isDead || unit.fistsOnly)) part.drop = undefined;
          else this.drop(unit, part, dt);
        } else if (part.kind === "wheel") {
          if (!this.opts.wheels) continue;
          if (!unit.isDead) part.angle += moved / part.radius;
          this.keep(part.node);
          part.node.rotation.x += part.angle;
        } else if (part.kind === "wing") {
          // In the air as a bat is, by the old look's bat, which is switched on for the flight and is told of in a worker's battle too
          const flies = this.opts.sway && !unit.isDead && root.getChildren((n) => n.name === VAMPIRE_BAT_NODE, true).some((n) => n.isEnabled(false));
          part.angle = flies ? 1 : part.angle * Math.max(0, 1 - WING.ease * dt);
          if (part.angle < 0.01) continue;
          const beat = Math.sin(this.clock * WING.rate) * part.angle * part.side;
          this.keep(part.node);
          part.node.rotation.y = -beat * WING.back;
          part.node.rotation.z = beat * WING.up;
        } else if (this.opts.sway) {
          // Hung low at rest, lifted by the unit's speed, sprung between the two
          const want = -part.droop + Math.min(part.limit, Math.abs(life.v) * part.give);
          if (dt > 0) {
            part.speed += ((want - part.angle) * SWAY.pull - part.speed * SWAY.damp) * dt;
            part.angle += part.speed * dt;
          }
          this.keep(part.node);
          part.node.rotation.x = part.angle + 0.03 * Math.sin(this.clock * 2.1 + life.phase * 6.28);
          if (part.side) part.node.rotation.z = part.side * Math.abs(part.angle) * 0.3;
        }
      }
      const up = !unit.isDead && !unit.hasLeft && !unit.isToppled && !unit.isDowned;
      if (this.opts.carry && up && this.won === null && !unit.fistsOnly) this.carry(unit, life, dt);
      if (this.opts.heads && up) this.head(unit, life, dt);
      if (this.opts.cheer && up && unit.team === this.won) this.cheer(unit, life);
      else life.cheerFrom = undefined;
    }
  }

  private chipShapes: Mesh[] = [];
  /** A chip: a ragged flake of bare wood, torn darker at its edge, flat in its own XY and facing +Z */
  private chipShape(which: number): Mesh {
    const made = this.chipShapes[which];
    if (made && !made.isDisposed()) return made;
    return (this.chipShapes[which] = withOwnRandom(() => {
      const n = 7, p = [0, 0, 0], c = [BARE.r, BARE.g, BARE.b, 1], i: number[] = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, r = 0.5 * (0.55 + 0.45 * Math.abs(Math.sin(k * 2.7 + which * 1.9)));
        p.push(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.8, 0);
        c.push(TORN.r, TORN.g, TORN.b, 1);
        i.push(0, 1 + k, 1 + ((k + 1) % n));
      }
      const mesh = new Mesh("lifeChipSource", this.scene), data = new VertexData();
      data.positions = p; data.indices = i; data.colors = c; data.normals = p.map((_, q) => (q % 3 === 2 ? 1 : 0));
      data.applyToMesh(mesh);
      const mat = new StandardMaterial("lifeChip", this.scene);
      mat.diffuseColor = Color3.White(); mat.specularColor = Color3.Black(); mat.backFaceCulling = false; mat.zOffset = -3;
      mesh.material = mat;
      mesh.isPickable = false;
      mesh.setEnabled(false);
      return mesh;
    }));
  }

  /** As many chips as the health lost calls for: a new one where a ray from before the unit meets one of its pieces */
  private wear(unit: RuntimeUnit, life: Life): void {
    const lost = 1 - Math.max(0, unit.currentHealth) / Math.max(1, unit.maxHealth);
    const want = unit.isDead ? WEAR.most : Math.min(WEAR.most, Math.floor(lost * (WEAR.most + 1)));
    // Healed, or stood up again for another battle: the newest come off first
    while (life.chips.length > want) { life.chips.pop()!.dispose(); life.tried = life.chips.length; }
    if (life.chips.length >= want || life.tried >= want + 4) return;
    const k = life.tried++;
    const h = (n: number): number => { const v = Math.sin((life.phase + 1) * 127.1 + k * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
    const root = unit.body.root;
    const pieces = (root.getChildMeshes(false) as Mesh[]).filter((m) => m.name === "wood" && m.layerMask !== 0 && m.isEnabled() && !m.metadata?.thrown && m.getTotalVertices() > 0);
    if (pieces.length === 0) { life.tried = want + 4; return; }
    const size = Math.abs(root.absoluteScaling.y) || 1;
    const big = pieces.filter((m) => { m.computeWorldMatrix(true); return m.getBoundingInfo().boundingBox.extendSizeWorld.length() * 2 > WEAR.piece * size; });
    const piece = (big.length ? big : pieces)[Math.floor(h(1) * (big.length || pieces.length))];
    const box = piece.getBoundingInfo().boundingBox;
    const aim = box.centerWorld.add(new Vector3((h(2) - 0.5) * box.extendSizeWorld.x, (h(3) - 0.5) * box.extendSizeWorld.y * 1.2, (h(4) - 0.5) * box.extendSizeWorld.z));
    const turn = root.rotation.y + (h(5) - 0.5) * WEAR.front;
    const from = new Vector3(Math.sin(turn), 0.25 * (h(6) - 0.3), Math.cos(turn)).normalize();
    const hit = piece.intersects(new Ray(aim.add(from.scale(3)), from.scale(-1), 6), false);
    if (!hit.hit || !hit.pickedPoint) return;
    const normal = hit.getNormal(true, true) ?? from;
    if (Vector3.Dot(normal, from) < 0) normal.scaleInPlace(-1);
    const parent = piece.parent as TransformNode;
    parent.computeWorldMatrix(true);
    const world = parent.getWorldMatrix(), inverse = world.clone().invert(), scale = new Vector3(), turnOf = new Quaternion();
    world.decompose(scale, turnOf);
    const chip = withOwnRandom(() => this.chipShape(k % WEAR.shapes).createInstance("lifeChip"));
    chip.isPickable = false;
    chip.parent = parent;
    chip.position = Vector3.TransformCoordinates(hit.pickedPoint.add(normal.scale(WEAR.lift * size)), inverse);
    const facing = Quaternion.FromUnitVectorsToRef(Vector3.Forward(), normal, new Quaternion()).multiply(Quaternion.RotationAxis(Vector3.Forward(), h(7) * Math.PI * 2));
    chip.rotationQuaternion = Quaternion.Inverse(turnOf).multiply(facing);
    chip.scaling.setAll(((WEAR.size + WEAR.more * h(8)) * size) / (Math.abs(scale.y) || 1));
    life.chips.push(chip);
  }

  /** What a man held, let go: tossed away from him, falling, and laid flat where it lands */
  private drop(unit: RuntimeUnit, part: Part, dt: number): void {
    const node = part.node, hand = node.parent as TransformNode;
    hand.computeWorldMatrix(true);
    let d = part.drop;
    if (!d) {
      // Its box in its own space: the middle falls, the thin way ends up standing on the ground
      const lo = new Vector3(Infinity, Infinity, Infinity), hi = lo.scale(-1);
      for (const mesh of node.getChildMeshes(true) as AbstractMesh[]) {
        const box = mesh.getBoundingInfo().boundingBox;
        lo.minimizeInPlace(box.minimum); hi.maximizeInPlace(box.maximum);
      }
      if (lo.x > hi.x) return;
      const size = hi.subtract(lo), centre = lo.add(hi).scaleInPlace(0.5);
      const thin = size.x <= size.y && size.x <= size.z ? Vector3.Right() : size.y <= size.z ? Vector3.Up() : Vector3.Forward();
      const long = size.x >= size.y && size.x >= size.z ? Vector3.Right() : size.y >= size.z ? Vector3.Up() : Vector3.Forward();
      node.computeWorldMatrix(true);
      const world = node.getWorldMatrix(), scale = new Vector3(), q = new Quaternion();
      world.decompose(scale, q);
      const at = Vector3.TransformCoordinates(centre, world);
      const root = unit.body.root.getAbsolutePosition();
      const out = new Vector3(at.x - root.x, 0, at.z - root.z);
      if (out.lengthSquared() < 1e-6) out.set(Math.sin(unit.body.root.rotation.y), 0, Math.cos(unit.body.root.rotation.y));
      out.normalize();
      const reach = Math.max(size.x, size.y, size.z) * 0.5 * Math.abs(scale.y), toss = unit.isDead ? DROP : DROP.alive;
      d = part.drop = {
        centre, thin, half: Math.min(size.x, size.y, size.z) * 0.5 * Math.abs(scale.y), long, reach, at, q,
        v: out.scale(toss.out).addInPlaceFromFloats(0, toss.up, 0), axis: new Vector3(out.z, 0, -out.x), spin: Math.min(DROP.spin, DROP.ends / reach), landed: -1,
      };
    }
    if (d.landed < 0) {
      d.v.y -= DROP.g * dt;
      d.at.addInPlace(d.v.scale(dt));
      d.q = Quaternion.RotationAxis(d.axis, d.spin * dt).multiply(d.q);
      const ground = groundHeightAt(d.at.x, d.at.z) + d.half + 0.01, lies = Vector3.Zero();
      // No steeper than leaves its lower end out of the ground
      d.long.rotateByQuaternionToRef(d.q, lies);
      const over = Math.asin(Math.min(1, Math.abs(lies.y))) - Math.asin(Math.min(1, Math.max(0, d.at.y - ground) / d.reach));
      if (over > 0) {
        const about = Math.abs(lies.y) > 0.9999 ? d.axis.scale(-Math.sign(lies.y)) : Vector3.Cross(lies, Vector3.Up()).normalize();
        d.q = Quaternion.RotationAxis(about, -Math.sign(lies.y) * Math.min(over, DROP.level * dt)).multiply(d.q);
      }
      if (d.at.y <= ground && d.v.y < 0) {
        d.at.y = ground;
        d.landed = this.clock;
        const stands = Vector3.Zero();
        d.thin.rotateByQuaternionToRef(d.q, stands);
        const want = offGround(d.at.x, d.at.z).scaleInPlace(stands.y >= 0 ? 1 : -1);
        d.from = d.q.clone();
        d.flat = Quaternion.FromUnitVectorsToRef(stands.normalize(), want, new Quaternion()).multiply(d.q);
      }
    } else if (d.flat && d.from) {
      const u = Math.min(1, (this.clock - d.landed) / DROP.settle);
      d.q = Quaternion.Slerp(d.from, d.flat, u * u * (3 - 2 * u));
    }
    // Onto the node, through the hand that still carries it
    this.keep(node);
    const handWorld = hand.getWorldMatrix(), handTurn = new Quaternion(), handScale = new Vector3();
    handWorld.decompose(handScale, handTurn);
    node.rotationQuaternion = Quaternion.Inverse(handTurn).multiply(d.q);
    const offset = Vector3.Zero();
    d.centre.multiply(handScale).rotateByQuaternionToRef(d.q, offset);
    node.setAbsolutePosition(d.at.subtract(offset));
  }

  /** One arrow a side: dark shaft, the head and the fletching in the side's colour, pointing along +z, its nock at the origin */
  private arrowFor(team: number): Mesh {
    let made = this.arrowOf.get(team);
    if (made && !made.isDisposed()) return made;
    made = withOwnRandom(() => {
      const scene = this.scene, side = TEAM_COLORS[team] ?? new Color3(0.7, 0.7, 0.7);
      const paint = (m: Mesh, c: Color3): Mesh => { m.setVerticesData("color", Array.from({ length: m.getTotalVertices() }, () => [c.r, c.g, c.b, 1]).flat()); return m; };
      const shaft = paint(MeshBuilder.CreateCylinder("s", { height: NOCK.long, diameter: NOCK.thick, tessellation: 6 }, scene), SHAFT);
      shaft.rotation.x = Math.PI / 2; shaft.position.z = NOCK.long / 2;
      const tip = paint(MeshBuilder.CreateCylinder("t", { height: NOCK.tip, diameterTop: 0, diameterBottom: NOCK.tipWide, tessellation: 6 }, scene), side.scale(1.2));
      tip.rotation.x = Math.PI / 2; tip.position.z = NOCK.long + NOCK.tip / 2;
      const flights = [0, Math.PI / 2].map((turn) => {
        const f = paint(MeshBuilder.CreateBox("f", { width: 0.11, height: 0.008, depth: NOCK.fletch }, scene), side);
        f.rotation.z = turn; f.position.z = NOCK.fletch / 2 + 0.03;
        return f;
      });
      const all = Mesh.MergeMeshes([shaft, tip, ...flights], true, true)!;
      all.name = "lifeNockSource";
      const mat = new StandardMaterial("lifeNock", scene);
      mat.diffuseColor = Color3.White(); mat.specularColor = new Color3(0.25, 0.25, 0.25); mat.specularPower = 48;
      all.material = mat;
      all.isPickable = false;
      all.setEnabled(false);
      markStatic([all]);
      return all;
    });
    this.arrowOf.set(team, made);
    return made;
  }

  /** The arrow on the string of a bow being drawn: its nock at the string hand, its shaft through the bow hand */
  private nock(unit: RuntimeUnit): void {
    const draw = unit.bowDraw;
    if (draw <= NOCK.from || !NOCK.on.test(unit.definition.id)) return;
    const b = unit.body;
    b.leftHand.computeWorldMatrix(true); b.rightHand.computeWorldMatrix(true);
    const from = b.leftHand.getAbsolutePosition(), to = b.rightHand.getAbsolutePosition();
    const along = to.subtract(from), far = along.length();
    if (far < 0.08) return;
    along.scaleInPlace(1 / far);
    let arrow = this.arrows.get(unit);
    if (!arrow) {
      arrow = withOwnRandom(() => this.arrowFor(unit.team).createInstance("lifeNock"));
      arrow.isPickable = false;
      arrow.rotationQuaternion = new Quaternion();
      markStatic([arrow]);
      this.arrows.set(unit, arrow);
    }
    // As long as reaches just past the bow fist: a small archer's arrow is a small arrow
    arrow.scaling.set(NOCK.slim, NOCK.slim, Math.min(NOCK.most, far + NOCK.past) / (NOCK.long + NOCK.tip));
    arrow.position.copyFrom(from).addInPlace(along.scale(-NOCK.behind));
    Quaternion.FromUnitVectorsToRef(Vector3.Forward(), along, arrow.rotationQuaternion!);
    arrow.setEnabled(true);
  }

  /** The long weapon a hand holds, if any: measured once, at rest */
  private carried(unit: RuntimeUnit, life: Life): Carry | null {
    if (life.carry !== undefined) return life.carry;
    life.carry = null;
    const b = unit.body;
    if (b.vehicleSockets || !b.headTop) return null;
    b.headTop.computeWorldMatrix(true);
    const tall = b.headTop.getAbsolutePosition().y - b.root.getAbsolutePosition().y;
    for (const part of life.parts) {
      if (part.kind !== "gear" || part.node.isDisposed()) continue;
      const node = part.node;
      node.computeWorldMatrix(true);
      const inverse = node.getWorldMatrix().clone().invert(), world = node.getWorldMatrix(), scale = new Vector3();
      world.decompose(scale);
      const lo = new Vector3(Infinity, Infinity, Infinity), hi = lo.scale(-1);
      for (const mesh of node.getChildMeshes(false) as AbstractMesh[]) {
        if (mesh.getTotalVertices() === 0) continue;
        mesh.computeWorldMatrix(true);
        for (const corner of mesh.getBoundingInfo().boundingBox.vectorsWorld) { const c = Vector3.TransformCoordinates(corner, inverse); lo.minimizeInPlace(c); hi.maximizeInPlace(c); }
      }
      if (lo.x > hi.x) continue;
      const size = hi.subtract(lo), k = Math.abs(scale.y) || 1;
      const axis = size.x >= size.y && size.x >= size.z ? "x" : size.y >= size.z ? "y" : "z";
      if (size[axis] * k < CARRY.long * tall) continue;
      const far = Math.abs(hi[axis]) >= Math.abs(lo[axis]) ? hi[axis] : lo[axis];
      const tip = Vector3.Zero(); tip[axis] = Math.sign(far) || 1;
      if (life.carry && Math.abs(far) * k <= life.carry.reach) continue;
      const flat = size.x <= size.y && size.x <= size.z ? "x" : size.y <= size.z ? "y" : "z", thin = Vector3.Zero(); thin[flat] = 1;
      life.carry = { node, tip, reach: Math.abs(far) * k, back: Math.max(0, -(far > 0 ? lo[axis] : -hi[axis])) * k, thin, over: hi[flat] * k, under: -lo[flat] * k };
    }
    return life.carry;
  }

  /**
   * A knight's lance set in his fist, whichever way it is turned: carried round the old lance's grip it went through his horse's chest at the gallop or past his
   * elbow, and hung in the air up to .9 m from the limp hand of a man roped in the saddle
   */
  private grip(lance: Lance): void {
    const node = lance.node, at = node.position;
    if (node.isDisposed()) return;
    this.keep(node);
    // (the couch's quaternion wipes the turn it was built with, and a limp arm takes the quaternion away)
    node.rotationQuaternion ??= lance.turn.clone();
    lance.grip.multiply(node.scaling).rotateByQuaternionToRef(node.rotationQuaternion, at);
    at.addInPlace(lance.pivot).scaleInPlace(-1);
  }

  /**
   * A long weapon in the hand of a man off his feet lies on the ground with him. It took whatever turn his limp wrist had, and stood up over him like a signpost, or
   * with its head in the ground, for as long as he lay
   */
  private lay(unit: RuntimeUnit, life: Life, dt: number): void {
    const off = !unit.isDead && !unit.fistsOnly && (unit.isToppled || unit.isDowned);
    // Dead, he lets it go from where it lies (drop), and this has done; stood up again for another battle, he holds it as ever
    if (life.dropped !== unit.isDead) {
      life.dropped = unit.isDead;
      if (!unit.isDead) { life.laid = 0; life.way = undefined; }
    } else if (unit.isDead) return;
    if (!off && life.laid <= 0) return;
    const c = this.carried(unit, life);
    if (!c || c.node.isDisposed()) return;
    const hand = c.node.parent as TransformNode;
    hand.computeWorldMatrix(true);
    const fist = hand.getAbsolutePosition();
    const down = off && fist.y - groundHeightAt(fist.x, fist.z) < LAID.low * unit.body.metrics.overallHeight;
    if (!unit.isDead) life.laid = Math.min(1, Math.max(0, life.laid + (down ? dt / LAID.down : -dt / LAID.up)));
    if (life.laid <= 0) { life.way = undefined; return; }
    // Not to spring back up to where it was carried as he rises
    life.lift = 0;
    const handTurn = new Quaternion();
    hand.getWorldMatrix().decompose(undefined, handTurn);
    const own = c.node.rotationQuaternion ?? Quaternion.FromEulerAngles(c.node.rotation.x, c.node.rotation.y, c.node.rotation.z);
    const now = handTurn.multiply(own), tip = Vector3.Zero(), thin = Vector3.Zero();
    c.tip.rotateByQuaternionToRef(now, tip);
    // The way it points across the ground, as long as that can be told, and no more once it is nearly down: a thing lying there does not turn with the wrist
    const across = Math.hypot(tip.x, tip.z);
    if (!life.way || (life.laid < LAID.settled && across > 0.3)) {
      const p = unit.body.root.position, x = across > 0.05 ? tip.x : fist.x - p.x, z = across > 0.05 ? tip.z : fist.z - p.z;
      life.way = new Vector3(x, 0, z).normalize();
      if (life.way.lengthSquared() < 0.5) life.way.set(Math.sin(unit.body.root.rotation.y), 0, Math.cos(unit.body.root.rotation.y));
    }
    // Its far end on the ground there, its flat side down
    c.thin.rotateByQuaternionToRef(now, thin);
    const side = thin.y >= 0 ? 1 : -1, end = fist.add(life.way.scale(c.reach));
    const dip = Math.asin(Math.max(-0.9, Math.min(0.9, (fist.y - groundHeightAt(end.x, end.z) - (side > 0 ? c.under : c.over) - 0.01) / c.reach)));
    const lies = life.way.scale(Math.cos(dip)); lies.y = -Math.sin(dip);
    const top = Vector3.Up().subtract(lies.scale(lies.y)).normalize();
    const level = Quaternion.FromUnitVectorsToRef(c.tip, lies, new Quaternion());
    c.thin.rotateByQuaternionToRef(level, thin);
    thin.scaleInPlace(side);
    const roll = Math.atan2(Vector3.Dot(lies, Vector3.Cross(thin, top)), Vector3.Dot(thin, top));
    const laid = Quaternion.RotationAxis(lies, roll).multiply(level), k = life.laid * life.laid * (3 - 2 * life.laid);
    this.keep(c.node);
    c.node.rotationQuaternion = Quaternion.Inverse(handTurn).multiply(Quaternion.Slerp(now, laid, k));
  }

  /** A long weapon carried upright out of a fight and lifted over a friend before its point */
  private carry(unit: RuntimeUnit, life: Life, dt: number): void {
    const c = this.carried(unit, life);
    if (!c || c.node.isDisposed()) return;
    const root = unit.body.root, p = root.position, yaw = root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
    let want = 0;
    const striking = unit.isStriking;
    if (!striking) {
      let near = false, friend = false;
      const far = (CARRY.far + c.reach) ** 2;
      for (const other of this.units) {
        if (other === unit || other.isDead || other.hasLeft) continue;
        const o = other.body.root.position, dx = o.x - p.x, dz = o.z - p.z;
        if (other.team !== unit.team) { if (dx * dx + dz * dz < far) { near = true; break; } continue; }
        const ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
        if (ahead > 0.15 && ahead < c.reach + 0.4 && side < CARRY.aside) friend = true;
      }
      want = !near ? CARRY.up : friend ? CARRY.over : 0;
    }
    if (dt > 0) life.lift += (want - life.lift) * Math.min(1, dt * (striking ? CARRY.down : CARRY.ease));
    if (life.lift < 0.01) return;
    const hand = c.node.parent as TransformNode;
    hand.computeWorldMatrix(true);
    const handTurn = new Quaternion();
    hand.getWorldMatrix().decompose(undefined, handTurn);
    const own = c.node.rotationQuaternion ?? Quaternion.FromEulerAngles(c.node.rotation.x, c.node.rotation.y, c.node.rotation.z);
    const now = handTurn.multiply(own), tip = Vector3.Zero();
    c.tip.rotateByQuaternionToRef(now, tip);
    const level = Math.asin(Math.max(-1, Math.min(1, tip.y)));
    // (no higher than keeps the butt off the ground)
    const fist = hand.getAbsolutePosition(), room = fist.y - groundHeightAt(fist.x, fist.z) - 0.06;
    const most = c.back > room ? Math.asin(Math.max(0, room) / c.back) : CARRY.up;
    const more = Math.min(life.lift, most) - level;
    if (more <= 0.01) return;
    const flat = new Vector3(tip.x, 0, tip.z);
    if (flat.lengthSquared() < 1e-6) flat.set(fx, 0, fz);
    const axis = Vector3.Cross(flat.normalize(), Vector3.Up());
    this.keep(c.node);
    // (about the fist: the node sits at the hand)
    c.node.rotationQuaternion = Quaternion.Inverse(handTurn).multiply(Quaternion.RotationAxis(axis, more)).multiply(now);
  }

  /** A great beast's head turned aside at another big body before it */
  private head(unit: RuntimeUnit, life: Life, dt: number): void {
    if (life.head === undefined) {
      life.head = !HEADS.on.test(unit.definition.id) ? null
        : (unit.body.root.getDescendants(false, (n) => n.name === "m_neck")[0] as TransformNode | undefined) ?? unit.body.neck ?? null;
    }
    const neck = life.head;
    if (!neck || neck.isDisposed()) return;
    const p = unit.body.root.position, yaw = unit.body.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
    let want = 0;
    for (const other of this.units) {
      if (other === unit || other.isDead || other.hasLeft || other.definition.collisionRadius < HEADS.big) continue;
      const o = other.body.root.position, dx = o.x - p.x, dz = o.z - p.z;
      const ahead = dx * fx + dz * fz, side = dx * fz - dz * fx;
      if (ahead <= 0 || Math.hypot(dx, dz) > unit.definition.collisionRadius + other.definition.collisionRadius + HEADS.near || Math.abs(side) > ahead) continue;
      // Away from the side the other stands on; dead ahead, each to its own right
      want = HEADS.turn * (Math.abs(side) > 0.3 ? -Math.sign(side) : 1);
      break;
    }
    if (dt > 0) life.aside += (want - life.aside) * Math.min(1, dt * HEADS.ease);
    if (Math.abs(life.aside) < 0.005) return;
    this.keep(neck);
    if (neck.rotationQuaternion) neck.rotationQuaternion = neck.rotationQuaternion.multiply(Quaternion.RotationAxis(Vector3.Up(), life.aside));
    else neck.rotation.y += life.aside;
  }

  private cheer(unit: RuntimeUnit, life: Life): void {
    const b = unit.body;
    if (!b.leftShoulder || !b.rightShoulder || b.leftShoulder === b.rightShoulder || !b.leftElbow || b.vehicleSockets) return;
    // (from when he is on his feet, for one who has to get up first)
    const t = this.clock - (life.cheerFrom ??= this.clock) - life.phase * 0.5;
    if (t <= 0) return;
    const ease = Math.min(1, t / CHEER.ease), k = ease * ease * (3 - 2 * ease);
    const beat = t * CHEER.beat * Math.PI * 2 + life.phase * 6.28;
    const up = CHEER.arms + CHEER.pump * Math.sin(beat);
    for (const [shoulder, elbow, side] of [[b.leftShoulder, b.leftElbow, 1], [b.rightShoulder, b.rightElbow, -1]] as const) {
      this.keep(shoulder); this.keep(elbow);
      const q0 = shoulder.rotationQuaternion ?? Quaternion.FromEulerAngles(shoulder.rotation.x, shoulder.rotation.y, shoulder.rotation.z);
      const q1 = Quaternion.FromEulerAngles(-up, 0, side * CHEER.spread);
      shoulder.rotationQuaternion = Quaternion.Slerp(q0, q1, k);
      const e0 = elbow.rotationQuaternion ?? Quaternion.FromEulerAngles(elbow.rotation.x, elbow.rotation.y, elbow.rotation.z);
      elbow.rotationQuaternion = Quaternion.Slerp(e0, Quaternion.FromEulerAngles(-0.25, 0, 0), k);
    }
    // (the hip, not the root: the terrain lift holds the root's height over this frame)
    this.keep(b.hip);
    b.hip.position.y += k * CHEER.hop * Math.abs(Math.sin(beat * 0.5));
  }

  private restore(from = 0): void {
    if (this.saved.length <= from) return;
    for (let i = this.saved.length - 1; i >= from; i--) {
      const s = this.saved[i];
      if (s.node.isDisposed()) continue;
      s.node.rotationQuaternion = s.q;
      s.node.rotation.set(s.x, s.y, s.z);
      s.node.position.set(s.px, s.py, s.pz);
      s.node.scaling.y = s.sy;
    }
    this.saved.length = from;
    // The frame's world matrices hold what was drawn: a new render id, so the battle works out afresh any it asks for (as the ragdolls do)
    this.scene.incrementRenderId();
  }
}
