import {
  Scene, Vector3, Quaternion, Mesh, MeshBuilder, Color3, TransformNode, Matrix,
  PBRMetallicRoughnessMaterial, ParticleSystem, StandardMaterial, Material, VertexData,
} from "@babylonjs/core";
import { getMaterialFactory } from "../units/materialFactory";
import { groundHeightAt } from "../map/terrain";
import { BURST, JET, WHIRL_END } from "../render/cotton";

/**
 * Takes `n` of the battle's random numbers. The dust, smoke, fire and chips below were once meshes and sprites made here, each naming itself and
 * scattering by Math.random; they are drawn by render/cotton.ts now, on numbers of its own, and what they used to take is still taken, so a seeded
 * battle comes out as it always did. (Their sum is kept on the class: a draw whose result goes nowhere is dead code to the bundler, which deletes it,
 * and the built game then fought other battles than the dev server.)
 */
export function spend(n: number): void {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += Math.random();
  VisualEffects.spent = sum;
}
const WOOL_TAN = new Color3(0.86, 0.78, 0.62), SMOKE_GREY = new Color3(0.4, 0.4, 0.45), SMOKE_DARK = new Color3(0.3, 0.3, 0.32);

interface TimedEffect {
  root: TransformNode;
  remaining: number;
  /** Its end strikes someone: nothing of it goes on once the battle is over */
  strikes?: boolean;
  update?: (dt: number, elapsed: number) => void;
  dispose?: () => void;
  particles?: ParticleSystem[];
}

/**
 * Manages transient visual effects: lightning, smoke puffs, impact sparks, etc.
 */
// A spell dome (see VisualEffects.spawnSpellDome): its life in seconds, the share of it spent swelling and fading, and its see-through-ness.
// Shed gear (see VisualEffects.spawnGearLitter): how far off it lands, how far a board leans back off upright, and how far a weapon's grip end stands off the ground.
// A da Vinci ball's break-up (see spawnShatter): shards, size (m), outward and upward speed (m/s), seconds
const SHATTER = { count: 7, size: 0.11, speed: 3.2, up: 3.0, last: 0.9 };
const ICE_BURST = { spikes: 12, inner: 5, ring: 0.8, tall: 0.75, wide: 0.24, lean: 0.35, grow: 0.15, flash: 0.35, last: 1.6, sink: 0.4,
  ice: new Color3(0.55, 0.85, 1), frost: new Color3(0.82, 0.94, 1), white: new Color3(1, 1, 1) };
// The Reaper's scythe shockwave (see spawnReaperBurst): ring start across and band (m), dome start and end across (m) and opacity, shards, their length,
// out and up speed (m/s), seconds, share of it faded out; violet ring, dark dome
const REAPER_BURST = {
  ring0: 1.6, thick: 0.22, dome0: 1.2, dome: 4.2, domeAlpha: 0.7, shards: 8, shard: 0.55, out: 3, up: 4.5, life: 0.9, fade: 0.4,
  ring: new Color3(0.55, 0.12, 0.95), dark: new Color3(0.1, 0.02, 0.16),
};
// The pumpkin landing (see spawnPumpkinBurst): rind shards and their size, bouncing lanterns and their size (m), out and up speed (m/s), bounce keep, seconds
const PUMPKIN_BURST = { shards: 8, rind: 0.2, lanterns: 4, lantern: 0.32, out: 3.4, up: 5.5, keep: 0.62, last: 2.4, orange: new Color3(0.9, 0.38, 0.08), face: new Color3(1, 0.8, 0.2), stem: new Color3(0.25, 0.3, 0.1) };
// [S] 445 the Cactus Explosion's needles (see spawnCactusNeedles): needles, length and thickness (m), speed out (m/s), seconds, rise share of the rows;
// tan-brown spikes, self-lit .glow, flying straight out of the body in every direction, point first ([P] 446: (.95,.78,.42) at .6 read as pale glowing slivers, critic 445)
const CACTUS_NEEDLES = { count: 26, long: 0.42, thick: 0.05, speed: 8, life: 0.55, rise: 0.45, color: new Color3(0.5, 0.33, 0.17), glow: 0.12 };
// Paint flung off the painter's brush (see spawnPaintSplotches): blobs, size (m), speed along the swing, spread across it and up (m/s), seconds
// [S] 502 the Shouter's shockwave (spawnShoutWave)
const SHOUT_WAVE = { rings: 4, stagger: 0.09, life: 0.6, from: 0.5, to: 3.4, streaks: 10, streak: 0.7 };
// [S] 503 the Fan Bearer's Fan Blow (spawnFanGust)
const FAN_GUST = { streaks: 16, waves: 3, stagger: 0.12, life: 0.85, from: 0.5, to: 2.8, long: [0.7, 1.2], thick: 0.035, curl: 0.35, swirls: 2 };
const PAINT_SPLOTCH = { count: 5, size: 0.09, speed: 3.4, spread: 1.6, up: 2.2, last: 1.0 };
const GEAR_TOSS_MIN = 0.6;
const GEAR_TOSS_MAX = 1.1;
const GEAR_BOARD_LEAN = 0.35;
const GEAR_BLADE_RAISE = 0.28;
/*
 * [S] 473 the Pharaoh's kneel aura (audit 468 pharaoh c.1: "kneel aura missing - TABS: golden rays circle him and a golden circle forms on the ground"; card
 * Abilities Pharaoh Kneel). KNEEL_AURA round his feet, .radius m out: a gold ring .ring m thick lying on the ground and a pale gold disc inside it at
 * .disc alpha; .rays thin gold beams .rayTall m tall, .rayWide m across, standing round him at .rayAt of the radius, rising from the ground over .grow of
 * the life and wheeling round him at .spin rad/s; the whole fades in fast and out over its .life s. Self-lit, in the glow layer so the gold blooms.
 */
const WIND_RING = { rows: [0.35, 1.0, 1.65, 2.2], streaks: 4, segs: 6, arc: 1.1, thick: 0.09, wave: 0.12, spin: 7, from: 0.55, grow: 0.25, fade: 0.5, alpha: 0.9, ground: 0.45, white: new Color3(1, 1, 1) };
const SOLAR_MAELSTROM_FX = { ring: 0.16, disc: 0.3, from: 0.75, grow: 0.12, implode: 0.18, gold: new Color3(1, 0.72, 0.15), pale: new Color3(1, 0.88, 0.45) };
const KNEEL_AURA = { radius: 2.4, ring: 0.14, disc: 0.28, rays: 12, rayTall: 2.6, rayWide: 0.09, rayAt: 0.62, grow: 0.25, spin: 1.4, life: 2.2, gold: new Color3(1, 0.78, 0.2), pale: new Color3(1, 0.9, 0.5) };
/*
 * [S] 473 the Super Boxer's punch burst (audit 468 super_boxer c.3: "hit burst missing - TABS: a burst of light at contact"; legacy.super_boxer.jpg, card
 * weapon explosion radius 1.75): PUNCH_BURST at the contact point, a white-hot core ball swelling from .from to .radius m across in .swell s inside a
 * gold shell .shell of it, and .rays thin gold rays .ray m long shooting out round it; all fading over .life s. Self-lit, in the glow layer.
 */
const PUNCH_BURST = { from: 0.2, radius: 1.75, swell: 0.18, shell: 1.25, rays: 10, ray: 1.6, rayWide: 0.07, life: 0.7, core: new Color3(1, 0.98, 0.9), gold: new Color3(1, 0.8, 0.3) };
/*
 * [S] heal beam (351; medieval.healer.jpg, faction medieval.jpg: a thick glowing gold beam joins the staff's orb to the man being healed). A gold core
 * HEAL_BEAM.core m thick inside a see-through halo .halo m thick at .haloAlpha, both self-lit (so the glow layer haloes them), re-aimed every frame from the orb to his
 * chest; it fades out over the last .fade s of its life.
 */
/*
 * [S] 416 the Dragon's flame jet (audit 411 c.1: "a single pale yellow hex puff detached about 4 m ahead of the mouth - TABS: a continuous
 * white-yellow flame jet from the mouth"; dynasty.dragon.jpg): from the mouth to the man, read every frame, for the breath's seconds.
 * [S] 421 a billowing plume (RE-AUDIT 420 c.1: "a straight-edged translucent orange tube running level from the mouth to the man, the grass visible
 * through it - TABS: a billowing opaque flame plume, near-white core with a yellow rim, swelling wider than the head as it leaves the mouth";
 * dynasty.dragon.jpg, factions/dynasty.jpg: one huge opaque white ball with a yellow edge the size of the head, pouring from the mouth). In place of
 * the cones: .blobs opaque flat-shaded white balls strung from the mouth to the man, .near m across at the mouth swelling to .far m (never more than
 * .farPer of the jet's length over .near) within the first .swell of the way; round each core .lobes yellow balls .lobe of its radius, standing .lobeOff
 * of it off the axis and turning with time, so the plume's edge is a yellow rim all round; every ball breathes .flicker of its size; alpha 1 until the
 * last .fade s.
 */
/** [S] 419 a man on fire (spawnBodyFlames): heights over his feet, m. */
const BODY_FLAMES = { tall: 1.8, wide: 0.34, high: 1.77, fade: 0.5, smokeEvery: 0.3, smoke: new Color3(0.35, 0.33, 0.32) };
/** [S] 497 the Shadow Walker's stacking hit marks (spawnWalkerMarks). */
// capture 497: .13 m orbs in (.35,1.6,.3) read as one small yellow glint at the knight's hip: bigger, three sparks, a deeper green under the glow
const WALKER_MARK = { orb: 0.2, sparks: 3, radius: 0.36, height: 0.5, speed: 2.4, seconds: 8, fade: 1.5, green: new Color3(0.08, 0.9, 0.12) };
/** [S] 418 the Firework Arrow's burst (spawnFireworkBurst): spark ball .radius m (half the card's 2.5 m blast each way), .lift up off the ground. */
const FIREWORK_BURST = {
  sparks: 26, radius: 1.25, long: 0.34, thick: 0.05, grow: 0.45, fall: 0.35, lift: 0.9, coreSize: 0.45, seconds: 0.65,
  core: new Color3(1, 0.95, 0.75), colors: [new Color3(1, 0.55, 0.12), new Color3(1, 0.88, 0.25), new Color3(0.45, 1, 0.35), new Color3(1, 0.3, 0.2)],
};
/** [S] 518 the Cheerleader's confetti round the buffed ally (spawnConfetti). */
const CONFETTI = {
  chips: 36, size: 0.11, thin: 0.012, ring: 0.55, spread: 0.35, low: 0.5, high: 2.1, rise: 0.6, fall: 0.9, swirl: 1.6, seconds: 1.6,
  colors: [new Color3(1, 0.2, 0.55), new Color3(1, 0.85, 0.15), new Color3(0.2, 0.85, 1), new Color3(0.4, 1, 0.3), new Color3(0.75, 0.35, 1), new Color3(1, 0.5, 0.1)],
};
/** [S] 417 the Samurai's block slash (spawnSlashArc). */
const SLASH_ARC = { arc: 2.2, radius: 0.75, band: 0.16, steps: 12, tilt: 0.6, sweep: 0.7, seconds: 0.3, white: new Color3(1, 1, 0.92) };
const FLAME_JET = { near: 0.4, far: 1.4, farPer: 0.19, fade: 0.2 };
const BLOOD_DRAIN = { every: 0.07, drop: 0.07, spurt: 0.9, up: 1.6, life: 0.7, stain: 0.16, red: new Color3(1.1, 0.03, 0.02), dark: new Color3(0.6, 0.02, 0.02) };
// [S] 531 the Solar Architect's ray and burst (spec at spawnSolarRay)
const SOLAR_RAY = { core: 0.16, halo: 0.34, haloAlpha: 0.45, life: 0.45, orb: 0.55, burst: 0.7, white: new Color3(1.4, 1.3, 1.05), gold: new Color3(1.3, 0.75, 0.15) };
const HEAL_BEAM = { core: 0.12, halo: 0.17, haloAlpha: 0.35, fade: 0.2, gold: new Color3(1, 0.82, 0.25), glow: new Color3(1, 0.7, 0.15) };
/*
 * [S] banjo music notes (354; medieval.bard.blue.png, card Appearance "Notes will appear above the Bard's head"): orange eighth notes over his head while he
 * plays his Banjo Walk. Each note is a glyph of flat self-lit pieces turned to face the camera: an oval head .head m across, tipped .tilt rad, a stem .stem m
 * up from its right side, a flag off the stem top swept down .flag; .size scales the whole. It rises .rise m/s, sways .sway m either side, and fades over the
 * last .fade of its .life s; it glows .glow of its colour (more and the glow layer turns it yellow).
 */
const MUSIC_NOTE = { size: 1, head: 0.13, tilt: 0.45, stem: 0.26, flag: 0.12, rise: 0.45, sway: 0.08, life: 1.6, fade: 0.35, color: new Color3(0.95, 0.4, 0.04), glow: 0.2 };
const DOME_LIFE = 1.4;
const DOME_RISE = 0.15;
const DOME_FADE = 0.35;
const DOME_ALPHA = 0.5;
// [S] 494 Sword Implosion (spawnImplosion): life (s), the shell's see-through alpha and colour, the dark core at the point (radius m when full, height m)
const IMPLODE = { life: 0.9, alpha: 0.5, shell: new Color3(0.3, 0.06, 0.42), core: new Color3(0.1, 0.02, 0.16), coreR: 0.75, coreY: 0.9 };
// The bone mage's spike row (see VisualEffects.spawnBoneSpikeRow): seconds between one spike and the next (the card's 0.025 s a bone), the pop-up and
// the sink-back times, how long the row stands, the overshoot of the pop; metres from the caster's feet to the first spike, past the mark to the last,
// between spikes and of sideways scatter; the nearest and farthest spikes' heights, the lean on toward the mark (rad) and the most spikes in a row.
const BONE_SPIKE_EVERY = 0.025;
const BONE_SPIKE_RISE = 0.08;
const BONE_SPIKE_SINK = 0.35;
const BONE_SPIKE_STAND = 1.6;
const BONE_SPIKE_OVERSHOOT = 0.18;
const BONE_SPIKE_START = 0.9;
const BONE_SPIKE_PAST = 0.4;
const BONE_SPIKE_STEP = 0.55;
const BONE_SPIKE_SIDE = 0.4;
const BONE_SPIKE_NEAR = 0.45;
const BONE_SPIKE_FAR = 1.35;
const BONE_SPIKE_LEAN = 0.22;
const BONE_SPIKE_MAX = 14;
// ...and a spike's girth at the ground (m): the nearest spike's and how much more the farthest has (tribal.bone_mage.png: fat tusks, not needles)
const BONE_SPIKE_GIRTH = { base: 0.32, grow: 0.22 };
// [S] 529 Vlad Impale's wooden stakes (see VisualEffects.spawnStakeRow)
export const VLAD_STAKES = { every: 0.05, rise: 0.12, stand: 1.6, sink: 0.4, side: 0.5, girth: 0.26, near: 1.3, far: 2.0, point: 0.3, lean: 0.3,
  wood: new Color3(0.3, 0.16, 0.08), pale: new Color3(0.78, 0.62, 0.42) };
// [S] 537 the Necromancer's Gravestone Wall (see VisualEffects.spawnGravestones)
export const GRAVESTONES = { count: 3, w: 0.62, h: 1.05, d: 0.18, every: 0.08, rise: 0.22, stand: 3, sink: 0.5,
  stone: new Color3(0.36, 0.37, 0.4), carve: new Color3(0.1, 0.1, 0.12), earth: new Color3(0.2, 0.12, 0.06) };

/** Where the bone mage's row begins: the first spike's ground point, BONE_SPIKE_START ahead of the caster's feet toward his mark (nearer for a close one). */
export function boneSpikeRowNear(from: Vector3, to: Vector3): Vector3 {
  const dx = to.x - from.x, dz = to.z - from.z;
  const span = Math.hypot(dx, dz);
  if (span < 0.01) return from.clone();
  const start = Math.min(BONE_SPIKE_START, span * 0.3);
  return new Vector3(from.x + (dx / span) * start, from.y, from.z + (dz / span) * start);
}

export class VisualEffects {
  /** The last of the random numbers taken and not used (spend) */
  static spent = 0;
  private _scene: Scene;
  private _effects: TimedEffect[] = [];
  /** Asks for a burst of dust, smoke, fire or shavings (render/cotton.ts), drawn on the page or sent there by the worker; nothing of the battle hangs on it */
  burst: ((kind: number, at: Vector3, a: number, b: number, color: Color3) => void) | null = null;

  constructor(scene: Scene) {
    this._scene = scene;
  }

  /** Create a unique unlit PBR material for transient effects (alpha-mutated per frame). */
  private _fxMat(color: Color3, emissive?: Color3, alpha = 1): PBRMetallicRoughnessMaterial {
    const m = getMaterialFactory().createUnique("unlit", color);
    m.disableLighting = true;
    if (emissive) m.emissiveColor = emissive;
    if (alpha < 1) { m.alpha = alpha; m.transparencyMode = 2; }
    return m;
  }

  /** The battle is `over`: what was still going on runs out, all but what would strike someone */
  update(dt: number, over = false): void {
    for (let i = this._effects.length - 1; i >= 0; i--) {
      const e = this._effects[i];
      if (over && e.strikes) continue;
      e.remaining -= dt;
      if (e.update) e.update(dt, e.remaining);
      if (e.remaining <= 0) {
        if (e.particles) for (const ps of e.particles) { ps.stop(); ps.dispose(false); }
        e.root.dispose();
        e.dispose?.();
        this._effects.splice(i, 1);
      }
    }
  }

  /**
   * [S] 419 a man on fire (BODY_FLAMES; dynasty.dragon card: the Dragon's breath sets its targets alight): flames of cotton off his shoulders, chest
   * and hips (`at` follows him; null when he is gone), and a grey smoke puff rising off him every .smokeEvery s; it burns .seconds and dies down
   * over the last .fade. (They were eighteen flat cones.)
   */
  spawnBodyFlames(at: () => Vector3 | null, seconds: number): void {
    const F = BODY_FLAMES;
    spend(558);
    let smokeClock = 0;
    this._effects.push({
      root: new TransformNode("bodyFlames", this._scene),
      remaining: seconds,
      update: (dt, remaining) => {
        const where = at();
        if (!where) return;
        if (remaining > F.fade * 0.4) this.burst?.(BURST.burn, where, F.tall, F.wide, WOOL_TAN);
        smokeClock += dt;
        if (smokeClock >= F.smokeEvery && remaining > F.fade) {
          smokeClock = 0;
          this.spawnSmokePuff(where.add(new Vector3(0, F.high, 0)), F.smoke);
        }
      },
    });
  }

  /** [S] 419 the hwacha's launch smoke (dynasty.hwacha.jpg: a white cloud billowing from the rack as the volley leaves), rolling off along `dir` */
  spawnLaunchSmoke(at: Vector3, dir: Vector3): void {
    spend(434);
    const l = Math.hypot(dir.x, dir.z);
    this.burst?.(BURST.launch, at, l > 1e-3 ? dir.x / l : 0, l > 1e-3 ? dir.z / l : 1, WOOL_TAN);
  }

  /** [S] 495 the Shadow Walker's Assassin Poof (card: the poof vanishes him and puts him by the enemy): a man-high column of near-black violet wool */
  spawnShadowPoof(at: Vector3): void {
    spend(403);
    this.burst?.(BURST.poof, new Vector3(at.x, 0, at.z), 1, 0, WOOL_TAN);
  }

  /**
   * [S] 418 the Firework Arrow's burst (FIREWORK_BURST; card: explosion radius 2.5): a bright core flash and .sparks spark streaks flung out from `at`
   * in a ball, each a thin unlit bar in one of .colors, flying to .radius over .grow of the burst and fading over its .seconds, out of the glow.
   */
  /** [S] 480 Wizard: detached radial sparks grow from the victim's chest,
   * with visible solid gold tails even between discrete capture ticks. */
  spawnWizardDetonation(at: Vector3): void {
    const root = new TransformNode("wizardDetonation", this._scene);
    root.position.copyFrom(at);
    const mat = this._fxMat(new Color3(1, 0.7, 0.18), new Color3(1.4, 0.8, 0.2));
    const sparks: { mesh: Mesh; dir: Vector3 }[] = [];
    for (let i = 0; i < 28; i++) {
      const y = 1 - 2 * (i + 0.5) / 28, a = i * Math.PI * (3 - Math.sqrt(5));
      const r = Math.sqrt(1 - y * y), dir = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const mesh = MeshBuilder.CreateBox("wizardRadialSpark", { width: 0.055, height: 0.055, depth: 0.6 }, this._scene);
      mesh.parent = root; mesh.material = mat; mesh.isPickable = false;
      mesh.position.copyFrom(dir.scale(0.4)); mesh.lookAt(dir.scale(2));
      sparks.push({ mesh, dir });
    }
    this._effects.push({ root, remaining: 1.1, update: (_dt, remaining) => {
      const age = 1.1 - remaining, reach = 0.4 + Math.min(1, age / 0.3) * 1.8;
      for (const s of sparks) {
        s.mesh.position.copyFrom(s.dir.scale(reach));
        s.mesh.position.y -= age * age * 0.8;
        s.mesh.scaling.z = Math.max(0.2, 1 - age * 0.6);
      }
      mat.alpha = Math.max(0, Math.min(1, remaining * 2));
    }, dispose: () => mat.dispose() });
  }

  /** Toss bound stacks of cash behind the moving safe or fan them out on impact. */
  spawnSafeCash(at: Vector3, drift?: Vector3): void {
    const root = new TransformNode("safeCash", this._scene);
    root.position.copyFrom(at);
    const count = drift ? 2 : 24;
    const duration = drift ? 0.8 : 1.4;
    const mf = getMaterialFactory();
    const green = new Color3(0.35, 0.72, 0.15);
    const paper = mf.get("cloth", green, { emissive: green.scale(0.55), roughness: 1 });
    const bandColor = new Color3(0.9, 0.77, 0.45);
    const band = mf.get("cloth", bandColor, { emissive: bandColor.scale(0.42), roughness: 1 });
    const glow = this._scene.getGlowLayerByName("glow");
    const bills = Array.from({ length: count }, (_, index) => {
      const bill = MeshBuilder.CreateBox("safeCashStack", { width: 0.23, height: 0.035, depth: 0.12 }, this._scene);
      bill.parent = root;
      bill.material = paper;
      bill.isPickable = false;
      bill.rotation.set(index * 1.7, index * 2.1, index * 0.9);
      const strap = MeshBuilder.CreateBox("safeCashBand", { width: 0.055, height: 0.038, depth: 0.123 }, this._scene);
      strap.parent = bill;
      strap.material = band;
      strap.isPickable = false;
      glow?.addExcludedMesh(bill);
      glow?.addExcludedMesh(strap);
      const angle = index * Math.PI * (3 - Math.sqrt(5));
      const radial = new Vector3(Math.cos(angle), 0, Math.sin(angle));
      const start = radial.scale(drift ? 0.3 + index * 0.27 : 0.4 + (index % 5) * 0.17);
      start.y = 0.35 + (index % 4) * 0.09;
      bill.position.copyFrom(start);
      const velocity = radial.scale(drift ? 0.5 : 2.3 + index % 4);
      if (drift) velocity.addInPlace(drift);
      velocity.y = drift ? 1.15 : 3.3 + (index % 5) * 0.52;
      return { bill, start, velocity };
    });
    this._effects.push({ root, remaining: duration, update: (dt, remaining) => {
      const age = duration - remaining;
      for (const { bill, start, velocity } of bills) {
        bill.position.copyFrom(start).addInPlace(velocity.scale(age));
        bill.position.y = Math.max(0.04 - root.position.y, bill.position.y - 5.7 * age * age);
        bill.rotation.x += dt * 7;
        bill.rotation.z += dt * 4;
        bill.scaling.setAll(Math.min(1, remaining / 0.18));
      }
    } });
  }

  /**
   * [S] 518 the Cheerleader's buff (card Characteristics: "units that are being buffed will have multi-coloured confetti appear around them"): .chips
   * flat square chips .size across in six bright unlit colours, scattered on a ring .ring m round the man (golden-angle spread, +-.spread) from .low
   * to .high m up, drifting up .rise m then down .fall m while swirling round him at .swirl rad/s and tumbling, fading out over the last third of
   * their .seconds. Out of the glow.
   */
  spawnConfetti(at: Vector3): void {
    const C = CONFETTI;
    const root = new TransformNode("confetti", this._scene);
    root.position.copyFrom(at);
    const glow = this._scene.getGlowLayerByName("glow");
    const mats = C.colors.map((c) => {
      const m = new StandardMaterial("confettiMat", this._scene);
      m.disableLighting = true; m.emissiveColor = c; m.diffuseColor = c; m.backFaceCulling = false;
      return m;
    });
    const golden = Math.PI * (3 - Math.sqrt(5));
    const chips: { m: Mesh; a: number; r: number; y: number; spin: number }[] = [];
    for (let i = 0; i < C.chips; i++) {
      const m = MeshBuilder.CreateBox("confettiChip", { width: C.size, height: C.thin, depth: C.size * 0.7 }, this._scene);
      m.parent = root; m.material = mats[i % mats.length]; m.isPickable = false;
      m.rotation.set(i * 1.3, i * 0.7, i * 2.1);
      glow?.addExcludedMesh(m);
      const f = (i + 0.5) / C.chips;
      chips.push({ m, a: golden * i, r: C.ring * (1 + C.spread * Math.sin(i * 2.7)), y: C.low + (C.high - C.low) * ((f * 7.3) % 1), spin: 4 + (i % 5) });
    }
    this._effects.push({
      root,
      remaining: C.seconds,
      update: (dt, remaining) => {
        const t = 1 - Math.max(0, Math.min(1, remaining / C.seconds));
        const dy = C.rise * Math.min(1, t * 4) - C.fall * t * t;
        for (const c of chips) {
          const a = c.a + C.swirl * t * C.seconds;
          c.m.position.set(Math.cos(a) * c.r, c.y + dy, Math.sin(a) * c.r);
          c.m.rotation.x += c.spin * dt; c.m.rotation.z += c.spin * 0.7 * dt;
        }
        const fade = Math.min(1, (1 - t) * 3);
        for (const m of mats) m.alpha = fade;
      },
      dispose: () => { for (const m of mats) m.dispose(); },
    });
  }

  spawnFireworkBurst(at: Vector3, lift = FIREWORK_BURST.lift): void {
    const B = FIREWORK_BURST;
    const root = new TransformNode("fireworkBurst", this._scene);
    root.position.copyFrom(at);
    root.position.y += lift;
    const glow = this._scene.getGlowLayerByName("glow");
    const mats: StandardMaterial[] = [];
    const unlit = (c: Color3): StandardMaterial => {
      const m = new StandardMaterial("fireworkBurstMat", this._scene);
      m.disableLighting = true;
      m.emissiveColor = c;
      m.diffuseColor = c;
      mats.push(m);
      return m;
    };
    const core = MeshBuilder.CreateIcoSphere("fireworkBurstCore", { radius: 1, subdivisions: 1 }, this._scene);
    core.parent = root;
    core.material = unlit(B.core);
    core.isPickable = false;
    glow?.addExcludedMesh(core);
    const sparks: { m: Mesh; dir: Vector3 }[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    const colorMats = B.colors.map((c) => unlit(c));
    for (let i = 0; i < B.sparks; i++) {
      const y = 1 - (2 * (i + 0.5)) / B.sparks, r = Math.sqrt(1 - y * y), a = golden * i;
      const dir = new Vector3(Math.cos(a) * r, Math.abs(y) * 0.8 + 0.2 * y, Math.sin(a) * r).normalize();
      const m = MeshBuilder.CreateBox("fireworkSpark", { width: B.thick, height: B.thick, depth: B.long }, this._scene);
      m.parent = root;
      m.material = colorMats[i % colorMats.length];
      m.isPickable = false;
      m.lookAt(m.position.add(dir));
      glow?.addExcludedMesh(m);
      sparks.push({ m, dir });
    }
    this._effects.push({
      root,
      remaining: B.seconds,
      update: (_dt, remaining) => {
        const t = 1 - Math.max(0, Math.min(1, remaining / B.seconds));
        const out = Math.min(1, t / B.grow);
        const reach = B.radius * (1 - (1 - out) * (1 - out));
        for (const s of sparks) {
          s.m.position.copyFrom(s.dir.scale(reach));
          s.m.position.y -= B.fall * t * t;
        }
        core.scaling.setAll(Math.max(0.01, B.coreSize * (1 - t * 1.6)));
        for (const m of mats) m.alpha = Math.max(0, 1 - t * t);
      },
      dispose: () => { for (const m of mats) m.dispose(); },
    });
  }

  /**
   * [S] 417 the Samurai's block slash (SLASH_ARC): a bright white crescent .arc rad round, .radius across, .band wide, lying along the missile's line
   * at `at` (`dir`), unlit and out of the glow, swept a little and fading over its .seconds.
   */
  spawnSlashArc(at: Vector3, dir: Vector3, look?: { white: Color3; radius: number; band: number; tilt: number; seconds: number }): void {
    // [S] 493 `look` recolours and resizes it (the Death Bringer's pink warglaive trail, simulationSystem DEATH_SLASH)
    const S = look ? { ...SLASH_ARC, ...look } : SLASH_ARC;
    const root = new TransformNode("slashArc", this._scene);
    root.position.copyFrom(at);
    root.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI / 2; // the crescent lies along the line of flight, a cut across it seen broadside
    root.rotation.z = S.tilt;
    const inner: Vector3[] = [], outer: Vector3[] = [];
    for (let i = 0; i <= S.steps; i++) {
      const a = -S.arc / 2 + (S.arc * i) / S.steps;
      const w = Math.sin((i / S.steps) * Math.PI); // thin at the tips, full in the middle
      inner.push(new Vector3(Math.sin(a) * (S.radius - S.band * w), Math.cos(a) * (S.radius - S.band * w), 0));
      outer.push(new Vector3(Math.sin(a) * S.radius, Math.cos(a) * S.radius, 0));
    }
    const ribbon = MeshBuilder.CreateRibbon("slashArcBlade", { pathArray: [inner, outer], sideOrientation: Mesh.DOUBLESIDE }, this._scene);
    ribbon.position.y = -S.radius * 0.6;
    ribbon.parent = root;
    ribbon.isPickable = false;
    const matl = new StandardMaterial("slashArcMat", this._scene);
    matl.disableLighting = true;
    matl.emissiveColor = S.white;
    matl.diffuseColor = S.white;
    matl.backFaceCulling = false;
    ribbon.material = matl;
    this._scene.getGlowLayerByName("glow")?.addExcludedMesh(ribbon);
    this._effects.push({
      root,
      remaining: S.seconds,
      update: (_dt, remaining) => {
        const k = Math.max(0, Math.min(1, remaining / S.seconds));
        root.rotation.z = S.tilt + (1 - k) * S.sweep;
        matl.alpha = k;
      },
      dispose: () => matl.dispose(),
    });
  }

  /** The Dragon's flame jet (FLAME_JET) from `from()` (the mouth) to `to()` (the man), both read every frame, for `seconds`: cotton lit from inside.
   * `look` says what else it is made of (the Mad Mechanic's light-blue claw fire, frost, the Banshee's ghost stream) and how wide it opens.
   * (It was a string of forty-eight flat balls.) */
  spawnFlameJet(from: () => Vector3 | null, to: () => Vector3 | null, seconds: number, look?: { of: number; near: number; far: number; farPer: number }): void {
    const F = look ?? { of: JET.fire, ...FLAME_JET };
    spend(1488);
    const blow = (remaining: number): void => {
      const a = from();
      const b = to();
      if (!a || !b || remaining < FLAME_JET.fade * 0.5) return;
      const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, len = Math.hypot(x, y, z);
      this.burst?.(BURST.jet, a, Math.min(F.far, F.near + len * F.farPer), F.of, new Color3(x, y, z));
    };
    blow(seconds);
    this._effects.push({ root: new TransformNode("flameJet", this._scene), remaining: seconds, update: (_dt, remaining) => blow(remaining) });
  }

  /** A healer's gold beam (HEAL_BEAM) from `from()` to `to()`, both read every frame, for `seconds`. */
  spawnHealBeam(from: () => Vector3 | null, to: () => Vector3 | null, seconds: number): void {
    const root = new TransformNode("healBeam", this._scene);
    const core = MeshBuilder.CreateCylinder("healBeamCore", { height: 1, diameter: HEAL_BEAM.core, tessellation: 8 }, this._scene);
    const halo = MeshBuilder.CreateCylinder("healBeamHalo", { height: 1, diameter: HEAL_BEAM.halo, tessellation: 10 }, this._scene);
    const coreMat = this._fxMat(HEAL_BEAM.gold, HEAL_BEAM.gold);
    const haloMat = this._fxMat(HEAL_BEAM.glow, HEAL_BEAM.glow, HEAL_BEAM.haloAlpha);
    core.material = coreMat;
    halo.material = haloMat;
    core.parent = root;
    halo.parent = root;
    for (const m of [core, halo]) m.isPickable = false;
    root.rotationQuaternion = new Quaternion();
    const aim = (): void => {
      const a = from();
      const b = to();
      if (!a || !b) { root.setEnabled(false); return; }
      const d = b.subtract(a);
      const len = d.length();
      if (len < 0.05) { root.setEnabled(false); return; }
      root.setEnabled(true);
      root.position.copyFrom(a.add(b).scale(0.5));
      root.scaling.set(1, len, 1);
      // +y of the cylinders onto the from -> to line
      const up = Vector3.Up();
      const axis = Vector3.Cross(up, d.normalize());
      const angle = Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(up, d))));
      if (axis.lengthSquared() < 1e-8) root.rotationQuaternion!.copyFrom(angle > 1 ? Quaternion.RotationAxis(Vector3.Right(), Math.PI) : Quaternion.Identity());
      else Quaternion.RotationAxisToRef(axis.normalize(), angle, root.rotationQuaternion!);
    };
    aim();
    this._effects.push({
      root,
      remaining: seconds,
      update: (_dt, remaining) => {
        aim();
        const k = Math.max(0, Math.min(1, remaining / HEAL_BEAM.fade));
        coreMat.alpha = k;
        if (k < 1) coreMat.transparencyMode = 2;
        haloMat.alpha = HEAL_BEAM.haloAlpha * k;
      },
      dispose: () => { coreMat.dispose(); haloMat.dispose(); },
    });
  }

  /**
   * [S] 444 the Vampire Bite's drain (spooky.vampire c.2: "latches onto the enemy and sucks blood"): for `seconds`, blood drops well up out of the
   * bite at `neck()` (read every frame), a new one every BLOOD_DRAIN.every s, a few thrown out .spurt m/s off it and up, falling back under gravity
   * for .life s; a dark red stain .stain m across sits on the bite. Self-lit red (r > 1, b near 0, so ACES keeps it red).
   */
  spawnBloodDrain(neck: () => Vector3 | null, seconds: number): void {
    const B = BLOOD_DRAIN;
    const root = new TransformNode("bloodDrain", this._scene);
    const mat = this._fxMat(B.red, B.red);
    const stainMat = this._fxMat(B.dark, B.dark);
    const stain = MeshBuilder.CreateSphere("bloodStain", { diameter: B.stain, segments: 4 }, this._scene);
    stain.material = stainMat;
    stain.parent = root;
    stain.isPickable = false;
    const drops: { mesh: Mesh; v: Vector3; age: number }[] = [];
    let since = 0, n = 0;
    this._effects.push({
      root,
      remaining: seconds,
      update: (dt) => {
        const at = neck();
        if (at) {
          stain.setEnabled(true);
          stain.position.copyFrom(at);
          since += dt;
          while (since >= B.every) {
            since -= B.every;
            const a = n * 2.4;
            n++;
            const mesh = MeshBuilder.CreateSphere("bloodDrop", { diameter: B.drop * (0.7 + 0.3 * ((n * 7) % 3) / 2), segments: 3 }, this._scene);
            mesh.material = mat;
            mesh.parent = root;
            mesh.isPickable = false;
            mesh.position.copyFrom(at);
            drops.push({ mesh, v: new Vector3(Math.cos(a) * B.spurt, B.up, Math.sin(a) * B.spurt), age: 0 });
          }
        } else stain.setEnabled(false);
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.age += dt;
          d.v.y -= 9.8 * dt;
          d.mesh.position.addInPlace(d.v.scale(dt));
          if (d.age >= B.life || d.mesh.position.y < 0.02) {
            d.mesh.dispose();
            drops.splice(i, 1);
          }
        }
      },
      dispose: () => { mat.dispose(); stainMat.dispose(); },
    });
  }

  /** One orange music note (MUSIC_NOTE) rising off `at`, swaying to `side` (+1 or -1) first. */
  spawnMusicNote(at: Vector3, side = 1): void {
    const N = MUSIC_NOTE;
    const root = new TransformNode("musicNote", this._scene);
    const glyph = new TransformNode("musicNoteGlyph", this._scene);
    glyph.parent = root;
    glyph.scaling.setAll(N.size);
    root.billboardMode = TransformNode.BILLBOARDMODE_ALL;
    const mat = this._fxMat(N.color, N.color.scale(N.glow));
    const head = MeshBuilder.CreateDisc("musicNoteHead", { radius: N.head / 2, tessellation: 10, sideOrientation: Mesh.DOUBLESIDE }, this._scene);
    head.scaling.y = 0.72;
    head.rotation.z = N.tilt;
    const stem = MeshBuilder.CreatePlane("musicNoteStem", { width: N.head * 0.22, height: N.stem, sideOrientation: Mesh.DOUBLESIDE }, this._scene);
    stem.position.set(N.head * 0.42, N.stem / 2, 0);
    const flag = MeshBuilder.CreatePlane("musicNoteFlag", { width: N.flag, height: N.head * 0.24, sideOrientation: Mesh.DOUBLESIDE }, this._scene);
    flag.rotation.z = -0.9;
    flag.position.set(N.head * 0.42 + N.flag * 0.3, N.stem - N.flag * 0.35, 0);
    for (const m of [head, stem, flag]) { m.material = mat; m.parent = glyph; m.isPickable = false; }
    root.position.copyFrom(at);
    const base = at.clone();
    let t = 0;
    this._effects.push({
      root,
      remaining: N.life,
      update: (dt, remaining) => {
        t += dt;
        root.position.set(base.x, base.y + N.rise * t, base.z);
        glyph.position.x = side * N.sway * Math.sin(t * 4);
        const k = Math.max(0, Math.min(1, remaining / (N.life * N.fade)));
        if (k < 1) { mat.alpha = k; mat.transparencyMode = 2; }
      },
      dispose: () => mat.dispose(),
    });
  }

  /**
   * [S] 491 the Tempest Lich's storm (evil.tempest_lich.jpg; card Characteristics: "a stave that will cast a storm on enemy units. The clouds strikes
   * powerful lightning bolts upon anyone underneath the cloud"): a dark storm cloud gathers .high m over the struck spot and drops bolts straight
   * down onto the ground under it. STORM_CLOUD: .puffs flat-shaded dark grey lumps (1-subdivision icospheres .puff m across, squashed to .squash
   * of that tall) scattered over a disc .spread of the strike radius, lit by nothing (unlit, a deep slate, so it reads dark against the sky); a
   * Zeus-style bolt (spawnZeusBolt) from the cloud's underside to the ground every .every s, the first on the target and the rest at random points
   * inside the radius, .bolts in all; the cloud stays .life s, opaque throughout (no see-through fade), then goes.
   * [S] 492 (c.1, 491 DEFECTS: the .3 s bolts were gone by the struck frame): each bolt the cloud drops is held, standing from the cloud's underside
   * to the ground, until the cloud itself goes (spawnZeusBolt's `hold`), so the strikes gather under it into a storm of up to .bolts columns.
   */
  spawnStormCloud(center: Vector3, radius: number): void {
    // 491b: high 5.5 put the cloud out of the struck shot; 3.2 m sits it just over the struck man's head in frame
    const S = { high: 3.2, puffs: 11, puff: 1.3, squash: 0.55, spread: 1.15, every: 0.3, bolts: 5, life: 1.7 };
    const root = new TransformNode("stormCloud", this._scene);
    root.position.set(center.x, center.y + S.high, center.z);
    // (its size, its place and its own mesh, for each of its S.puffs flat balls as they were)
    spend(33 * S.puffs);
    this.burst?.(BURST.cloud, root.position, radius * S.spread, S.life, WOOL_TAN);
    let elapsed = 0, fired = 0;
    const strike = (): void => {
      const spot = center.clone();
      if (fired > 0) { const a = Math.random() * Math.PI * 2, r = radius * Math.sqrt(Math.random()); spot.x += Math.cos(a) * r; spot.z += Math.sin(a) * r; }
      // straight down from the cloud's underside; spawnZeusBolt aims its end .9 m up (a chest), so the ground spot is passed .9 m low
      const from = new Vector3(spot.x + (Math.random() - 0.5) * 0.4, center.y + S.high - S.puff * S.squash * 0.4, spot.z + (Math.random() - 0.5) * 0.4);
      this.spawnZeusBolt(from, new Vector3(spot.x, center.y - 0.9, spot.z), false, Math.max(0.3, S.life - fired * S.every));
      fired++;
    };
    strike();
    this._effects.push({
      root,
      remaining: S.life,
      update: (dt) => {
        elapsed += dt;
        while (fired < S.bolts && elapsed >= fired * S.every) strike();
      },
    });
  }

  // ══════════════════ LIGHTNING ══════════════════
  /**
   * Spawn a jagged lightning bolt from origin to target: a chain of short thick shards that kink hard
   * at every joint and taper toward the strike. Flat blue-white on a cyan rim, opaque for its whole life, and kept out of the glow layer, so it reads
   * as a solid cut-out shape instead of a blooming beam.
   */
  spawnLightning(origin: Vector3, target: Vector3): void {
    const root = new TransformNode("lightning", this._scene);
    // Unlit: one flat blue-white on every face, in sun and in shade, so the bolt is a cut-out shape and not shaded bars
    const boltMat = getMaterialFactory().createUnique("cloth", new Color3(0.96, 0.99, 1));
    boltMat.emissiveColor = new Color3(1, 1, 1);
    boltMat.disableLighting = true;
    boltMat.backFaceCulling = false;
    boltMat.transparencyMode = 0;
    // Flat cyan, for the wider shard that backs each white one and shows round it as a rim
    const rimMat = getMaterialFactory().createUnique("cloth", new Color3(0, 0.55, 0.9));
    rimMat.emissiveColor = new Color3(0, 0.55, 0.9);
    rimMat.disableLighting = true;
    rimMat.backFaceCulling = false;
    const glow = this._scene.getGlowLayerByName("glow");
    const shards: Mesh[] = [];

    const start = origin.clone();
    start.y += 1.5; // start from head height
    const endPoint = target.clone();
    endPoint.y += 0.8;
    const dir = endPoint.subtract(start);
    const len = dir.length();
    // Sideways axis of the zigzag: square to the bolt and to the camera's line of sight, so the corners lie flat
    // to the screen and never edge-on (level and square to the bolt when there is no camera or it looks down the bolt)
    const eye = this._scene.activeCamera?.globalPosition;
    const side = Vector3.Cross(dir, eye ? eye.subtract(Vector3.Center(start, endPoint)) : Vector3.Up());
    if (side.lengthSquared() < 1e-6) side.copyFrom(Vector3.Cross(dir, Vector3.Up()));
    if (side.lengthSquared() < 1e-6) side.set(1, 0, 0);
    side.normalize();

    // Build the zigzag: a few long shards of very unequal length and width, each joint thrown a different distance
    // off the line: a handful of irregular slabs, not an even sawtooth
    // No shard longer than about 1.2: a long bolt gets more kinks, not longer straight arms
    const segments = Math.max(4, Math.min(24, Math.ceil(len / 1.2)));
    const points: Vector3[] = [start];
    const amp = Math.max(0.45, Math.min(0.6, (len / segments) * 0.6));
    let sign = Math.random() < 0.5 ? -1 : 1;
    for (let i = 1; i < segments; i++) {
      // Joints sit unevenly along the bolt: long and short shards alternate
      const base = Vector3.Lerp(start, endPoint, (i + (Math.random() - 0.5) * 0.8) / segments);
      // Thrown anywhere from barely to well off the line
      base.addInPlace(side.scale(sign * amp * (0.15 + Math.random() * 1.1)));
      points.push(base);
      // Usually, not always, to the other side of the last joint
      if (Math.random() < 0.65) sign = -sign;
    }
    points.push(endPoint);

    const addShard = (a: Vector3, b: Vector3, thickness: number): void => {
      // A flat four-sided blade, not a parallel-sided beam: broad where it leaves the last joint and pinched almost to a point
      // at the next, so the bolt is a chain of wedges that steps in width at every kink
      const shard = MeshBuilder.CreateCylinder("lseg", {
        height: Vector3.Distance(a, b) + thickness * 0.5, diameterBottom: thickness * 3.2, diameterTop: thickness * 0.3, tessellation: 4,
      }, this._scene);
      shard.position = Vector3.Center(a, b);
      // The spike's length is its own Y: the quarter pitch lays that along the aim, thin end at b
      shard.lookAt(b, 0, Math.PI / 2, 0);
      // Pressed to a quarter of its depth across whichever of its two cross axes points more at the camera, so
      // it shows its broad face and is one flat cut-out polygon with no shaded rim
      shard.computeWorldMatrix(true);
      const toEye = eye ? eye.subtract(shard.position) : Vector3.Zero();
      if (Math.abs(Vector3.Dot(shard.getDirection(Vector3.Right()), toEye)) > Math.abs(Vector3.Dot(shard.getDirection(Vector3.Forward()), toEye))) {
        shard.scaling.x = 0.25;
      } else {
        shard.scaling.z = 0.25;
      }
      shard.material = boltMat;
      glow?.addExcludedMesh(shard); // no halo off the white blade: it would wash the cyan rim beside it out to white
      shard.parent = root;
      shards.push(shard);
      // Cyan rim: the same blade 1.6 times as broad, a hair behind the white one as the camera sees it
      const rim = shard.clone("lrim");
      rim.scaling.set(shard.scaling.x === 0.25 ? 0.25 : 1.6, 1.05, shard.scaling.z === 0.25 ? 0.25 : 1.6);
      if (eye) rim.position.subtractInPlace(toEye.normalize().scale(0.04));
      rim.material = rimMat;
      glow?.addExcludedMesh(rim);
      shards.push(rim);
    };

    // Thick at the caster, thin at the strike, each shard anywhere from half to twice that
    for (let i = 0; i < points.length - 1; i++) {
      addShard(points[i], points[i + 1], (0.08 - 0.045 * (i / (points.length - 2))) * (0.5 + Math.random() * 1.7));
    }

    // Branch bolt (smaller fork) kicking off the second joint
    const forkOrigin = points[2];
    const forkSide = Math.random() < 0.5 ? -1 : 1;
    const forkKnee = forkOrigin.add(dir.scale(0.4 / len)).add(side.scale(forkSide * 0.3));
    forkKnee.y += 0.2;
    const forkEnd = forkKnee.add(dir.scale(0.35 / len)).add(side.scale(forkSide * 0.1));
    forkEnd.y -= 0.3;
    addShard(forkOrigin, forkKnee, 0.04);
    addShard(forkKnee, forkEnd, 0.0275);

    this._spawnShockRing(endPoint);

    // No strike flash and no fade: the bolt is solid for its whole life and then gone, so it is never a see-through shape
    this._effects.push({
      root,
      remaining: 0.25,
      update: () => {},
      dispose: () => {
        for (const shard of shards) glow?.removeExcludedMesh(shard);
        boltMat.dispose();
        rimMat.dispose();
      },
    });
  }

  /**
   * [S] Zeus's thrown bolt (383; ancient.zeus.png: one glowing white-cyan zig-zag from the throwing hand straight at the target, hard kinks along it,
   * pointed at the strike; critic 378: three huge flat blue sheets fanning along the ground from head height, white rings hiding the man). From `from`
   * (the hand, used as is) to the target's chest: ZEUS_BOLT.kinks joints thrown alternately .amp m off the line square to the camera, each link a flat
   * four-sided blade .core m across (thinning to .tip at the strike), white and in the glow layer so it blooms cyan, on a cyan blade .rim times as
   * broad; at the strike a small burst of .sparks short white spikes .spark m long, no shock ring. Gone after .life s.
   * [S] 386 (card Characteristics: the thunderbolt "will conduct to nearby units, causing a lightning chain"; critic 378/385: in _struck the man just
   * falls, no burst or arcs): the burst at the strike is its own effect that stays .burstLife s, and `chain` draws a chain arc instead, from one man's
   * chest to the next: .chainScale of the bolt's size, .chainKinks joints, .chainSparks spikes at its end, the whole arc staying .burstLife s.
   * `hold` (s): the bolt and its burst both stay that long instead (a storm cloud's bolts last as long as the cloud).
   */
  spawnZeusBolt(from: Vector3, target: Vector3, chain = false, hold?: number): void {
    const Z = { kinks: 7, amp: 0.28, core: 0.075, tip: 0.03, rim: 2.2, chest: 0.9, sparks: 6, spark: 0.35, life: 0.3, burstLife: 0.6, chainScale: 0.6, chainKinks: 5, chainSparks: 3 };
    if (chain) {
      Z.kinks = Z.chainKinks; Z.amp *= Z.chainScale; Z.core *= Z.chainScale; Z.tip *= Z.chainScale; Z.sparks = Z.chainSparks; Z.spark *= Z.chainScale;
      Z.life = Z.burstLife;
    }
    if (hold !== undefined) { Z.life = hold; Z.burstLife = hold; }
    const root = new TransformNode("zeusBolt", this._scene);
    const burst = new TransformNode("zeusBurst", this._scene);
    const mf = getMaterialFactory();
    const coreMat = mf.createUnique("cloth", new Color3(1, 1, 1));
    coreMat.emissiveColor = new Color3(1, 1, 1);
    coreMat.disableLighting = true;
    coreMat.backFaceCulling = false;
    const rimMat = mf.createUnique("cloth", new Color3(0.35, 0.85, 1));
    rimMat.emissiveColor = new Color3(0.35, 0.85, 1);
    rimMat.disableLighting = true;
    rimMat.backFaceCulling = false;
    const start = from.clone();
    if (chain) start.y += Z.chest;
    const end = target.clone();
    end.y += Z.chest;
    const dir = end.subtract(start);
    const eye = this._scene.activeCamera?.globalPosition;
    const toEye = eye ? eye.subtract(Vector3.Center(start, end)) : Vector3.Up();
    const side = Vector3.Cross(dir, toEye);
    if (side.lengthSquared() < 1e-6) side.copyFrom(Vector3.Cross(dir, Vector3.Up()));
    if (side.lengthSquared() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    const facing = toEye.lengthSquared() > 1e-6 ? toEye.normalize() : Vector3.Up();
    const points: Vector3[] = [start];
    for (let i = 1; i < Z.kinks; i++) {
      const at = Vector3.Lerp(start, end, (i + (Math.random() - 0.5) * 0.5) / Z.kinks);
      points.push(at.add(side.scale((i % 2 ? 1 : -1) * Z.amp * (0.6 + Math.random() * 0.8))));
    }
    points.push(end);
    // a flat blade from a to b, `wide` across at a and `narrow` at b, lying square to the camera
    const blade = (a: Vector3, b: Vector3, wide: number, narrow: number, mat: typeof coreMat, back: number, parent: TransformNode = root): void => {
      const along = b.subtract(a), across = Vector3.Cross(along, facing).normalize();
      const off = facing.scale(-back);
      const p = [a.add(across.scale(wide / 2)), a.subtract(across.scale(wide / 2)), b.subtract(across.scale(narrow / 2)), b.add(across.scale(narrow / 2))].map((v) => v.add(off));
      const mesh = new Mesh("zeusBoltBlade", this._scene);
      const data = new VertexData();
      data.positions = p.flatMap((v) => [v.x, v.y, v.z]);
      data.indices = [0, 1, 2, 0, 2, 3];
      const normals: number[] = [];
      VertexData.ComputeNormals(data.positions, data.indices, normals);
      data.normals = normals;
      data.applyToMesh(mesh);
      mesh.material = mat;
      mesh.parent = parent;
    };
    for (let i = 0; i < points.length - 1; i++) {
      const w0 = Z.core + (Z.tip - Z.core) * (i / (points.length - 1)), w1 = Z.core + (Z.tip - Z.core) * ((i + 1) / (points.length - 1));
      // each link a touch broader where it leaves its joint, so the bolt steps at every kink
      blade(points[i], points[i + 1], w0 * 1.3, i === points.length - 2 ? 0 : w1, coreMat, 0);
      blade(points[i], points[i + 1], w0 * 1.3 * Z.rim, i === points.length - 2 ? 0 : w1 * Z.rim, rimMat, 0.03);
    }
    for (let k = 0; k < Z.sparks; k++) {
      const a = (k / Z.sparks) * Math.PI * 2 + Math.random() * 0.5;
      const up = Vector3.Cross(side, facing).normalize();
      const tip = end.add(side.scale(Math.cos(a) * Z.spark)).add(up.scale(Math.sin(a) * Z.spark));
      blade(end, tip, Z.core * 1.4, 0, coreMat, 0, burst);
      blade(end, tip, Z.core * 1.4 * Z.rim, 0, rimMat, 0.03, burst);
    }
    // the bolt and its burst go separately; the materials with whichever goes last (the burst)
    this._effects.push({ root, remaining: Z.life, update: () => {}, dispose: () => {} });
    this._effects.push({
      root: burst,
      remaining: Math.max(Z.life, Z.burstLife),
      update: () => {},
      dispose: () => { coreMat.dispose(); rimMat.dispose(); },
    });
  }

  // ══════════════════ SHOCK RING ══════════════════
  /**
   * A solid white ring standing in the air round a magic strike and turned square to the camera (trailer_2_sheet_03
   * r2c1): one faceted band that widens from a body's width to more than a man's height, its band broadening with it,
   * opaque for most of its life and only faded over the last third, so it reads as one graphic shape and not a haze.
   * Outlives the bolt that made it.
   */
  /**
   * [S] 502 the Shouter's shockwave (secret.shouter.jpg: white rings and streaks blasting out of his mouth in one direction; card Shout).
   * SHOUT_WAVE: .rings white unlit hoops square to `dir`, each born .stagger s after the last at the mouth and carried `reach` m along `dir`
   * over .life s, widening from .from to .to m across; .streaks white slivers .streak m long inside the cone, flying the same way. Excluded from
   * the glow (a flat graphic white), faded over the last third.
   */
  spawnShoutWave(mouth: Vector3, dir: Vector3, reach: number): void {
    const S = SHOUT_WAVE, glow = this._scene.getGlowLayerByName("glow");
    const d = dir.clone(); d.y = 0; if (d.lengthSquared() < 1e-6) d.set(0, 0, 1); d.normalize();
    const root = new TransformNode("shoutWave", this._scene);
    root.position.copyFrom(mouth);
    root.rotation.y = Math.atan2(d.x, d.z); // its +z down the shout's line
    const mat = getMaterialFactory().createUnique("cloth", new Color3(0.97, 0.99, 1));
    mat.emissiveColor = new Color3(1, 1, 1); mat.disableLighting = true;
    const parts: { m: Mesh; born: number; kind: "ring" | "streak"; x: number; y: number }[] = [];
    for (let i = 0; i < S.rings; i++) {
      const ring = MeshBuilder.CreateTorus("shoutRing", { diameter: 1, thickness: 0.09, tessellation: 20 }, this._scene);
      ring.rotation.x = Math.PI / 2; ring.scaling.y = 0.4; ring.parent = root; ring.material = mat; glow?.addExcludedMesh(ring);
      parts.push({ m: ring, born: i * S.stagger, kind: "ring", x: 0, y: 0 });
    }
    for (let i = 0; i < S.streaks; i++) {
      const a = i * 2.39996, r = 0.35 + 0.65 * ((i * 7) % 5) / 4;
      const s = MeshBuilder.CreateBox("shoutStreak", { width: 0.05, height: 0.05, depth: S.streak }, this._scene);
      s.parent = root; s.material = mat; glow?.addExcludedMesh(s);
      parts.push({ m: s, born: (i % 3) * S.stagger, kind: "streak", x: Math.cos(a) * r, y: Math.sin(a) * r * 0.6 });
    }
    const span = S.life + S.stagger * (S.rings - 1);
    const pose = (t: number): void => {
      for (const p of parts) {
        const u = Math.max(0, Math.min(1, (t - p.born) / S.life));
        p.m.setEnabled(t >= p.born && u < 1);
        const go = 1 - (1 - u) * (1 - u), z = 0.3 + reach * go, wide = S.from + (S.to - S.from) * go;
        if (p.kind === "ring") { p.m.position.set(0, 0, z); p.m.scaling.x = wide; p.m.scaling.z = wide; }
        else p.m.position.set(p.x * wide * 0.5, p.y * wide * 0.5, z);
      }
      const fade = t / span < 0.66 ? 1 : 1 - (t / span - 0.66) / 0.34;
      if (fade < 1) { mat.alpha = Math.max(0, fade); mat.transparencyMode = 2; }
    };
    pose(0);
    this._effects.push({
      root,
      remaining: span,
      update: (_dt, remaining) => pose(span - remaining),
      dispose: () => { for (const p of parts) glow?.removeExcludedMesh(p.m); mat.dispose(); },
    });
  }

  /**
   * [S] 503 the Fan Bearer's Fan Blow (secret.fan_bearer.jpg: a cone of white wind streaks blowing out of the fan leaf; card projectile Fan Blow,
   * range 10). FAN_GUST: .waves waves .stagger s apart, each .streaks/.waves white unlit slivers .long m long and .thick across, carried `reach` m
   * along `dir` from the leaf over .life s, the cone widening from .from to .to m across, each sliver weaving .curl m sideways as it goes (the
   * wind's wobble); .swirls open white arcs (half hoops) tumbling along the middle. Out of the glow, faded over the last third.
   */
  spawnFanGust(from: Vector3, dir: Vector3, reach: number): void {
    const S = FAN_GUST, glow = this._scene.getGlowLayerByName("glow");
    const d = dir.clone(); d.y = 0; if (d.lengthSquared() < 1e-6) d.set(0, 0, 1); d.normalize();
    const root = new TransformNode("fanGust", this._scene);
    root.position.copyFrom(from);
    root.rotation.y = Math.atan2(d.x, d.z);
    const mat = getMaterialFactory().createUnique("cloth", new Color3(0.97, 0.99, 1));
    mat.emissiveColor = new Color3(1, 1, 1); mat.disableLighting = true;
    const parts: { m: Mesh; born: number; x: number; y: number; ph: number; spin: number }[] = [];
    for (let i = 0; i < S.streaks; i++) {
      const a = i * 2.39996, r = 0.25 + 0.75 * ((i * 7) % 5) / 4, len = S.long[0] + (S.long[1] - S.long[0]) * (((i * 3) % 4) / 3);
      const s = MeshBuilder.CreateBox("fanGustStreak", { width: S.thick, height: S.thick, depth: len }, this._scene);
      s.parent = root; s.material = mat; glow?.addExcludedMesh(s);
      parts.push({ m: s, born: (i % S.waves) * S.stagger, x: Math.cos(a) * r, y: Math.sin(a) * r * 0.55, ph: i * 1.3, spin: 0 });
    }
    for (let i = 0; i < S.swirls; i++) {
      const arc = MeshBuilder.CreateTorus("fanGustSwirl", { diameter: 0.7, thickness: 0.04, tessellation: 16 }, this._scene);
      // an open half hoop: drop the lower half's faces by squashing it into the upper (a C-curl seen from the side)
      arc.scaling.set(1, 1, 0.5); arc.rotation.z = Math.PI / 2;
      arc.parent = root; arc.material = mat; glow?.addExcludedMesh(arc);
      parts.push({ m: arc, born: S.stagger * (i + 0.5), x: (i ? 0.3 : -0.3), y: 0.1, ph: i * 2, spin: 6 });
    }
    const span = S.life + S.stagger * (S.waves - 1);
    const pose = (t: number): void => {
      for (const p of parts) {
        const u = Math.max(0, Math.min(1, (t - p.born) / S.life));
        p.m.setEnabled(t >= p.born && u < 1);
        const go = 1 - (1 - u) * (1 - u), z = 0.4 + reach * go, wide = S.from + (S.to - S.from) * go;
        const weave = S.curl * Math.sin(p.ph + u * 7);
        p.m.position.set(p.x * wide * 0.5 + weave, p.y * wide * 0.5, z);
        p.m.rotation.y = weave * 0.6;
        if (p.spin) p.m.rotation.x = p.spin * u;
      }
      const fade = t / span < 0.66 ? 1 : 1 - (t / span - 0.66) / 0.34;
      if (fade < 1) { mat.alpha = Math.max(0, fade); mat.transparencyMode = 2; }
    };
    pose(0);
    this._effects.push({
      root,
      remaining: span,
      update: (_dt, remaining) => pose(span - remaining),
      dispose: () => { for (const p of parts) glow?.removeExcludedMesh(p.m); mat.dispose(); },
    });
  }

  private _spawnShockRing(at: Vector3): void {
    const root = new TransformNode("shockRing", this._scene);
    root.position.copyFrom(at);
    root.billboardMode = TransformNode.BILLBOARDMODE_ALL;
    const ringMat = getMaterialFactory().createUnique("cloth", new Color3(0.97, 0.99, 1));
    ringMat.emissiveColor = new Color3(1, 1, 1);
    ringMat.disableLighting = true;
    const glow = this._scene.getGlowLayerByName("glow");
    const ring = MeshBuilder.CreateTorus("shockRingBand", { diameter: 1, thickness: 0.16, tessellation: 18 }, this._scene);
    ring.rotation.x = Math.PI / 2; // its axis down the line of sight, so the camera sees the whole hoop
    ring.scaling.y = 0.35; // a flat band, not a tube
    ring.material = ringMat;
    ring.parent = root;
    glow?.addExcludedMesh(ring);
    const life = 0.7;
    const grow = (u: number): void => {
      // Fast out, slowing as it widens: 0.4 m across at the strike to 2.6 m
      const reach = 0.4 + 2.2 * (1 - (1 - u) * (1 - u));
      root.scaling.setAll(reach);
      const fade = u < 0.66 ? 1 : 1 - (u - 0.66) / 0.34;
      if (fade < 1) { ringMat.alpha = Math.max(0, fade); ringMat.transparencyMode = 2; }
    };
    grow(0);
    this._effects.push({
      root,
      remaining: life,
      update: (_dt, remaining) => grow(Math.min(1, 1 - remaining / life)),
      dispose: () => {
        glow?.removeExcludedMesh(ring);
        ringMat.dispose();
      },
    });
  }

  /** A straight white-gold shaft arriving vertically, no lightning or dome. */
  spawnDivineRay(position: Vector3): void {
    const root=new TransformNode("divineRay",this._scene);root.position.copyFrom(position);
    const mat=new StandardMaterial("divineRayGold",this._scene);mat.emissiveColor=new Color3(1.7,1.4,.65);mat.disableLighting=true;
    const beam=MeshBuilder.CreateCylinder("divineRayShaft",{height:12,diameterTop:.18,diameterBottom:.4,tessellation:8},this._scene);
    beam.parent=root;beam.position.y=6;beam.material=mat;
    const rim=MeshBuilder.CreateTorus("divineRayFoot",{diameter:2,thickness:.08,tessellation:32},this._scene);rim.parent=root;rim.position.y=.08;rim.material=mat;
    this._effects.push({root,remaining:.65,update:(_dt,left)=>{mat.alpha=Math.min(1,left/.25);beam.scaling.x=beam.scaling.z=.7+left;},dispose:()=>mat.dispose()});
  }

  // ══════════════════ SPELL DOME ══════════════════
  /**
   * A magic strike's area as one graphic shape (tabs_screenshot_09): a whole hemisphere of one flat colour standing on the ground over the area the spell
   * hits, unlit and see-through, so the bodies inside show through it. It swells from the ground to its full radius in DOME_RISE, holds, and fades over its
   * last DOME_FADE share of DOME_LIFE, so it is caught whole in frame for most of a second.
   */
  /**
   * [S] 531 the Solar Architect's Solar Orb (secret.solar_architect.png: a thick white-hot ray with a gold rim streaks from the wand to the man and
   * bursts in a white-gold flare; card Weapons "projectile Solar Orb ... explosion radius 1.5"): a white core cylinder SOLAR_RAY.core m across inside
   * a gold halo .halo m across from `from` to `to`, fading over .life s; at `to` a white orb .orb m across swelling to the blast `radius` in a gold
   * shell, both fading over .burst s. Unlit and in the glow so the ray blooms gold.
   */
  spawnSolarRay(from: Vector3, to: Vector3, radius: number): void {
    const S = SOLAR_RAY, d = to.subtract(from), len = d.length();
    const root = new TransformNode("solarRay", this._scene);
    const coreMat = this._fxMat(S.white, S.white), haloMat = this._fxMat(S.gold, S.gold, S.haloAlpha);
    if (len > 0.05) {
      const core = MeshBuilder.CreateCylinder("solarRayCore", { height: 1, diameter: S.core, tessellation: 8 }, this._scene);
      const halo = MeshBuilder.CreateCylinder("solarRayHalo", { height: 1, diameter: S.halo, tessellation: 10 }, this._scene);
      const beam = new TransformNode("solarRayBeam", this._scene);
      beam.parent = root; core.parent = beam; halo.parent = beam; core.material = coreMat; halo.material = haloMat;
      for (const m of [core, halo]) m.isPickable = false;
      beam.position.copyFrom(from.add(to).scale(0.5)); beam.scaling.set(1, len, 1);
      const up = Vector3.Up(), axis = Vector3.Cross(up, d.normalize()), angle = Math.acos(Math.max(-1, Math.min(1, Vector3.Dot(up, d.normalize()))));
      beam.rotationQuaternion = axis.lengthSquared() < 1e-8 ? Quaternion.Identity() : Quaternion.RotationAxis(axis.normalize(), angle);
    }
    const orbMat = this._fxMat(S.white, S.white), shellMat = this._fxMat(S.gold, S.gold, S.haloAlpha);
    const orb = MeshBuilder.CreateIcoSphere("solarOrb", { radius: S.orb / 2, subdivisions: 2 }, this._scene);
    const shell = MeshBuilder.CreateIcoSphere("solarOrbShell", { radius: 1, subdivisions: 2 }, this._scene);
    orb.parent = root; shell.parent = root; orb.material = orbMat; shell.material = shellMat; orb.position.copyFrom(to); shell.position.copyFrom(to);
    for (const m of [orb, shell]) m.isPickable = false;
    const life = Math.max(S.life, S.burst);
    const shape = (u: number): void => {
      const t = u * life, k = Math.max(0, 1 - t / S.life), g = Math.min(1, t / S.burst);
      coreMat.alpha = k; haloMat.alpha = S.haloAlpha * k; coreMat.transparencyMode = 2; haloMat.transparencyMode = 2;
      shell.scaling.setAll(Math.max(0.05, radius * (0.3 + 0.7 * Math.sqrt(g))));
      orb.scaling.setAll(1 + g);
      shellMat.alpha = S.haloAlpha * (1 - g); orbMat.alpha = 1 - g * g; shellMat.transparencyMode = 2; orbMat.transparencyMode = 2;
    };
    shape(0);
    this._effects.push({
      root,
      remaining: life,
      update: (_dt, remaining) => shape(Math.min(1, 1 - remaining / life)),
      dispose: () => { for (const m of [coreMat, haloMat, orbMat, shellMat]) m.dispose(); },
    });
  }

  spawnSpellDome(position: Vector3, radius: number, color = new Color3(0.93, 0.42, 0.62)): void {
    const root = new TransformNode("spellDome", this._scene);
    root.position.set(position.x, 0, position.z);
    const mat = getMaterialFactory().createUnique("cloth", color);
    mat.emissiveColor = color;
    mat.disableLighting = true;
    mat.backFaceCulling = false;
    mat.transparencyMode = 2;
    mat.alpha = DOME_ALPHA;
    const dome = MeshBuilder.CreateSphere("spellDomeShell", { diameter: 2, segments: 12, slice: 0.5 }, this._scene);
    dome.material = mat;
    dome.parent = root;
    dome.isPickable = false;
    this._scene.getGlowLayerByName("glow")?.addExcludedMesh(dome);
    const shape = (u: number): void => {
      const rise = Math.min(1, u / DOME_RISE);
      root.scaling.setAll(Math.max(0.05, radius * (1 - (1 - rise) * (1 - rise))));
      mat.alpha = DOME_ALPHA * (u < 1 - DOME_FADE ? 1 : Math.max(0, (1 - u) / DOME_FADE));
    };
    shape(0);
    this._effects.push({
      root,
      remaining: DOME_LIFE,
      update: (_dt, remaining) => shape(Math.min(1, 1 - remaining / DOME_LIFE)),
      dispose: () => {
        this._scene.getGlowLayerByName("glow")?.removeExcludedMesh(dome);
        mat.dispose();
      },
    });
  }

  /**
   * [S] 494 Sword Implosion (simulationSystem CULTIST_IMPLOSION; card evil.void_cultist "a spell that sucks any surrounding enemy into one area"): the
   * spell drawn in on its point. A see-through dark violet hemisphere `radius` wide on the ground collapses to nothing over IMPLODE.life (fast at
   * first, then slowing: 1 - u^0.6), while a near-black faceted core swells at the point to IMPLODE.coreR at chest height (IMPLODE.coreY) and goes as the
   * shell closes; both unlit and out of the glow, so the sucking-in reads in one frame and the men inside show through.
   */
  spawnImplosion(position: Vector3, radius: number): void {
    const I = IMPLODE;
    const root = new TransformNode("implosion", this._scene);
    root.position.set(position.x, 0, position.z);
    const shellMat = getMaterialFactory().createUnique("cloth", I.shell);
    shellMat.emissiveColor = I.shell;
    shellMat.disableLighting = true;
    shellMat.backFaceCulling = false;
    shellMat.transparencyMode = 2;
    shellMat.alpha = I.alpha;
    const shell = MeshBuilder.CreateSphere("implosionShell", { diameter: 2, segments: 12, slice: 0.5 }, this._scene);
    shell.material = shellMat;
    shell.parent = root;
    shell.isPickable = false;
    const coreMat = getMaterialFactory().createUnique("cloth", I.core);
    coreMat.emissiveColor = I.core;
    coreMat.disableLighting = true;
    const core = MeshBuilder.CreateIcoSphere("implosionCore", { radius: 1, subdivisions: 1 }, this._scene);
    core.material = coreMat;
    core.parent = root;
    core.position.y = I.coreY;
    core.isPickable = false;
    const glow = this._scene.getGlowLayerByName("glow");
    glow?.addExcludedMesh(shell);
    glow?.addExcludedMesh(core);
    const shape = (u: number): void => {
      shell.scaling.setAll(Math.max(0.05, radius * (1 - Math.pow(u, 0.6))));
      core.scaling.setAll(Math.max(0.02, I.coreR * Math.sin(Math.PI * Math.min(1, u * 1.1))));
      core.rotation.y = u * 4;
    };
    shape(0);
    this._effects.push({
      root,
      remaining: I.life,
      update: (_dt, remaining) => shape(Math.min(1, 1 - remaining / I.life)),
      dispose: () => {
        glow?.removeExcludedMesh(shell);
        glow?.removeExcludedMesh(core);
        shellMat.dispose();
        coreMat.dispose();
      },
    });
  }

  // ══════════════════ SMOKE PUFF ══════════════════
  /**
   * Spawn an expanding smoke cloud at position. Used for ninja teleport.
   */
  spawnSmokePuff(position: Vector3, color?: Color3): void {
    this.burst?.(BURST.smoke, position, 1, 0, color ?? SMOKE_GREY);
  }

  // ══════════════════ BONE SPIKES (bone mage) ══════════════════
  /**
   * The bone mage's spell (units/tribal.bone_mage, card Characteristics: "a chain of spikey osseous will burst through the ground", one bone every 0.025 s):
   * a row of pale faceted spikes erupts out of the turf along the line from the caster to his mark, each one BONE_SPIKE_EVERY after the last, the nearest a
   * knee high and the farthest above a man's head (BONE_SPIKE_NEAR..FAR), each leaning a little on toward the mark. Each spike pops up over BONE_SPIKE_RISE with a
   * small overshoot, stands for the row's life and sinks back into the ground over BONE_SPIKE_SINK. Deterministic: every jitter is hashed from the spike's index.
   */
  spawnBoneSpikeRow(from: Vector3, to: Vector3): void {
    const dx = to.x - from.x, dz = to.z - from.z;
    const span = Math.hypot(dx, dz);
    if (span < 0.5) return;
    const ux = dx / span, uz = dz / span;
    // The row starts a stride ahead of the caster's feet and runs a little past the mark
    const start = Math.min(BONE_SPIKE_START, span * 0.3);
    const length = span - start + BONE_SPIKE_PAST;
    const count = Math.max(4, Math.min(BONE_SPIKE_MAX, Math.round(length / BONE_SPIKE_STEP)));
    const root = new TransformNode("boneSpikes", this._scene);
    const bone = getMaterialFactory().get("bone", new Color3(0.93, 0.9, 0.8), { emissiveIntensity: 0.12 });
    const hash = (i: number, salt: number): number => {
      const v = Math.sin(i * 12.9898 + salt * 78.233 + from.x * 0.37) * 43758.5453;
      return v - Math.floor(v);
    };
    const pivots: TransformNode[] = [];
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 1;
      const along = start + u * length;
      const across = (hash(i, 1) - 0.5) * BONE_SPIKE_SIDE;
      const h = BONE_SPIKE_NEAR + (BONE_SPIKE_FAR - BONE_SPIKE_NEAR) * u * (0.8 + hash(i, 2) * 0.4);
      const pivot = new TransformNode(`boneSpike${i}`, this._scene);
      pivot.parent = root;
      pivot.position.set(from.x + ux * along - uz * across, from.y, from.z + uz * along + ux * across);
      // Leaning on toward the mark, with its own slant to either side
      pivot.rotation.set(0, Math.atan2(ux, uz), 0);
      pivot.rotation.x = BONE_SPIKE_LEAN + (hash(i, 3) - 0.5) * 0.2;
      pivot.rotation.z = (hash(i, 4) - 0.5) * 0.3;
      const spike = MeshBuilder.CreateCylinder("boneSpike", { height: h, diameterTop: 0, diameterBottom: BONE_SPIKE_GIRTH.base + BONE_SPIKE_GIRTH.grow * u, tessellation: 5 }, this._scene);
      spike.position.y = h / 2;
      spike.rotation.y = hash(i, 5) * Math.PI;
      spike.material = bone;
      spike.convertToFlatShadedMesh();
      spike.parent = pivot;
      pivot.scaling.y = 0.001;
      pivots.push(pivot);
    }
    const life = BONE_SPIKE_EVERY * count + BONE_SPIKE_RISE + BONE_SPIKE_STAND + BONE_SPIKE_SINK;
    const pose = (elapsed: number): void => {
      const sinkFrom = life - BONE_SPIKE_SINK;
      for (let i = 0; i < pivots.length; i++) {
        const t = elapsed - i * BONE_SPIKE_EVERY;
        let k: number;
        if (t <= 0) k = 0.001;
        else if (t < BONE_SPIKE_RISE) {
          const r = t / BONE_SPIKE_RISE;
          k = r * (2 - r) * (1 + BONE_SPIKE_OVERSHOOT * Math.sin(r * Math.PI)); // out fast, a touch past full, settling
        } else if (elapsed < sinkFrom) k = 1;
        else k = Math.max(0.001, 1 - (elapsed - sinkFrom) / BONE_SPIKE_SINK);
        pivots[i].scaling.y = k;
      }
    };
    pose(0.016);
    this._effects.push({ root, remaining: life, update: (_dt, remaining) => pose(life - remaining) });
  }

  // ══════════════════ WOODEN STAKES (Vlad Impale) ══════════════════
  /**
   * [S] 529 Vlad Impale (card ability "wooden spikes will appear from a certain direction"; secret.vlad.jpg: a row of tall sharpened brown wooden stakes
   * standing out of the ground, leaning, pale pencil points): VLAD_STAKES.count stakes burst out of the turf one after another along `along` from
   * `from`, .start m to .reach m out, .side m scatter; each a six-sided brown shaft .girth m across, .near to .far m tall, with a pale sharpened point
   * .point of its height, leaning .lean rad on down the row; up over .rise s with an overshoot, standing .stand s, sinking over .sink s. Deterministic.
   */
  spawnStakeRow(from: Vector3, along: Vector3, count: number, start: number, step: number): void {
    const S = VLAD_STAKES;
    const ux = along.x, uz = along.z;
    const root = new TransformNode("vladStakes", this._scene);
    const mf = getMaterialFactory();
    const wood = mf.get("cloth", S.wood, { emissive: S.wood.scale(0.14) });
    const pale = mf.get("cloth", S.pale, { emissive: S.pale.scale(0.16) });
    const hash = (i: number, salt: number): number => { const v = Math.sin(i * 12.9898 + salt * 78.233 + from.x * 0.37) * 43758.5453; return v - Math.floor(v); };
    const pivots: TransformNode[] = [];
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 1, d = start + i * step, across = (hash(i, 1) - 0.5) * S.side;
      const h = S.near + (S.far - S.near) * u * (0.85 + hash(i, 2) * 0.3);
      const pivot = new TransformNode(`vladStake${i}`, this._scene);
      pivot.parent = root;
      pivot.position.set(from.x + ux * d - uz * across, from.y, from.z + uz * d + ux * across);
      pivot.rotation.set(S.lean + (hash(i, 3) - 0.5) * 0.25, Math.atan2(ux, uz), (hash(i, 4) - 0.5) * 0.35);
      const shaftH = h * (1 - S.point);
      const shaft = MeshBuilder.CreateCylinder("vladStake", { height: shaftH, diameter: S.girth, tessellation: 6 }, this._scene);
      shaft.position.y = shaftH / 2; shaft.material = wood; shaft.convertToFlatShadedMesh(); shaft.parent = pivot;
      const tip = MeshBuilder.CreateCylinder("vladStakeTip", { height: h * S.point, diameterTop: 0, diameterBottom: S.girth, tessellation: 6 }, this._scene);
      tip.position.y = shaftH + (h * S.point) / 2; tip.material = pale; tip.convertToFlatShadedMesh(); tip.parent = pivot;
      pivot.scaling.y = 0.001;
      pivots.push(pivot);
    }
    const life = S.every * count + S.rise + S.stand + S.sink;
    const pose = (elapsed: number): void => {
      const sinkFrom = life - S.sink;
      for (let i = 0; i < pivots.length; i++) {
        const t = elapsed - i * S.every;
        let k: number;
        if (t <= 0) k = 0.001;
        else if (t < S.rise) { const r = t / S.rise; k = r * (2 - r) * (1 + 0.15 * Math.sin(r * Math.PI)); }
        else if (elapsed < sinkFrom) k = 1;
        else k = Math.max(0.001, 1 - (elapsed - sinkFrom) / S.sink);
        pivots[i].scaling.y = k;
      }
    };
    pose(0.016);
    this._effects.push({ root, remaining: life, update: (_dt, remaining) => pose(life - remaining) });
  }

  // ══════════════════ GRAVESTONES (Necromancer Gravestone Wall) ══════════════════
  /**
   * [S] 537 Gravestone Wall (card "summon 3 graves from the ground, pushing anyone away"): GRAVESTONES.count grey headstones in a row across `along`
   * through `center`, `apart` m between them, each a slab .w x .h x .d with a round top, a dark carved cross on its front (the face toward the foe,
   * down `along`) and a brown earth mound at its foot; each tilted a little (deterministic hash), rising out of the
   * ground over .rise s (the middle one first) with a small overshoot, standing .stand s, sinking over .sink s.
   */
  spawnGravestones(center: Vector3, along: Vector3, apart: number): void {
    const G = GRAVESTONES;
    const root = new TransformNode("gravestones", this._scene);
    const mf = getMaterialFactory();
    const stone = mf.get("cloth", G.stone, { emissive: G.stone.scale(0.14), roughness: 1 });
    const carve = mf.get("cloth", G.carve, { emissive: G.carve.scale(0.1), roughness: 1 });
    const earth = mf.get("cloth", G.earth, { emissive: G.earth.scale(0.12), roughness: 1 });
    const hash = (i: number, salt: number): number => { const v = Math.sin(i * 12.9898 + salt * 78.233 + center.x * 0.37 + center.z * 0.11) * 43758.5453; return v - Math.floor(v); };
    const yaw = Math.atan2(along.x, along.z), sx = along.z, sz = -along.x;
    const stones: TransformNode[] = [];
    for (let i = 0; i < G.count; i++) {
      const k = i - (G.count - 1) / 2;
      const h = G.h * (0.9 + hash(i, 1) * 0.2);
      const base = new TransformNode(`gravestone${i}`, this._scene);
      base.parent = root;
      base.position.set(center.x + sx * k * apart, 0, center.z + sz * k * apart);
      base.rotation.y = yaw;
      const mound = MeshBuilder.CreateSphere("gravestoneMound", { diameter: 1, segments: 3, slice: 0.5 }, this._scene);
      mound.parent = base; mound.scaling.set(G.w * 1.5, G.h * 0.22, G.d * 4); mound.material = earth; mound.convertToFlatShadedMesh();
      const lift = new TransformNode(`gravestoneLift${i}`, this._scene);
      lift.parent = base; lift.rotation.set((hash(i, 2) - 0.5) * 0.25, 0, (hash(i, 3) - 0.5) * 0.3);
      const slabH = h - G.w / 2;
      const slab = MeshBuilder.CreateBox("gravestone", { width: G.w, height: slabH, depth: G.d }, this._scene);
      slab.parent = lift; slab.position.y = slabH / 2; slab.material = stone; slab.convertToFlatShadedMesh();
      const cap = MeshBuilder.CreateCylinder("gravestoneTop", { height: G.d, diameter: G.w, tessellation: 10, arc: 0.5 }, this._scene);
      // the half-disc's axis through the slab (local z), its round half up: RotationX(+PI/2), probed: -PI/2 sank the half into the slab
      cap.parent = lift; cap.rotation.x = Math.PI / 2; cap.position.y = slabH; cap.material = stone; cap.convertToFlatShadedMesh();
      for (const [cw, ch, cy] of [[G.w * 0.12, slabH * 0.55, slabH * 0.62], [G.w * 0.5, G.w * 0.12, slabH * 0.72]]) {
        const bar = MeshBuilder.CreateBox("gravestoneCross", { width: cw, height: ch, depth: G.d * 0.2 }, this._scene);
        bar.parent = lift; bar.position.set(0, cy, G.d * 0.52); bar.material = carve;
      }
      lift.position.y = -h;
      stones.push(lift);
    }
    const order = (i: number): number => Math.abs(i - (G.count - 1) / 2);
    const life = G.every * G.count + G.rise + G.stand + G.sink;
    const pose = (elapsed: number): void => {
      const sinkFrom = life - G.sink;
      for (let i = 0; i < stones.length; i++) {
        const h = G.h * 1.1, t = elapsed - order(i) * G.every;
        let k: number;
        if (t <= 0) k = 0;
        else if (t < G.rise) { const r = t / G.rise; k = r * (2 - r) * (1 + 0.1 * Math.sin(r * Math.PI)); }
        else if (elapsed < sinkFrom) k = 1;
        else k = Math.max(0, 1 - (elapsed - sinkFrom) / G.sink);
        stones[i].position.y = -h * (1 - k);
      }
    };
    pose(0.016);
    this._effects.push({ root, remaining: life, update: (_dt, remaining) => pose(life - remaining) });
  }

  // ══════════════════ SHURIKEN (thrown) ══════════════════
  /**
   * Returns "shuriken" as a projectile shape identifier.
   * The actual mesh is built in projectileSystem.
   */

  // ══════════════════ KICKED DUST (mammoth charge) ══════════════════
  /** [S] 363 dust kicked up by a charging beast's foot, `scale` times a horse's */
  spawnKickDust(position: Vector3, scale = 1): void {
    spend(155);
    this.burst?.(BURST.kick, position, scale, 0, WOOL_TAN);
  }

  /*
   * [S] 536 the Solar Architect's Solar Maelstrom round `center` (card: "a golden spinning maelstrom"), `radius` m, `seconds` long. SOLAR_MAELSTROM_FX:
   * a pale-gold disc and a gold ring on the ground, and golden fire (render/cotton.ts) carried round and up over them; it swells in over .grow of its
   * life, and in the last .implode of it the vortex pulls in to its middle and bursts there. (The fire was forty-two flat planks.)
   */
  spawnSolarMaelstrom(center: Vector3, radius: number, seconds: number): void {
    const K = SOLAR_MAELSTROM_FX;
    const root = new TransformNode("solarMaelstrom", this._scene);
    root.position.set(center.x, center.y + 0.04, center.z);
    const mat = (c: Color3, alpha: number): StandardMaterial => {
      const m = new StandardMaterial("solarMaelstromMat", this._scene);
      m.diffuseColor = c; m.emissiveColor = c; m.disableLighting = true; m.alpha = alpha; m.backFaceCulling = false;
      return m;
    };
    const ringMat = mat(K.gold, 1), discMat = mat(K.pale, K.disc);
    const ring = MeshBuilder.CreateTorus("solarMaelstromRing", { diameter: radius * 2, thickness: K.ring, tessellation: 40 }, this._scene);
    ring.scaling.y = 0.3; ring.material = ringMat; ring.parent = root; ring.isPickable = false;
    const disc = MeshBuilder.CreateDisc("solarMaelstromDisc", { radius, tessellation: 40 }, this._scene);
    disc.rotation.x = Math.PI / 2; disc.position.y = 0.01; disc.material = discMat; disc.parent = root; disc.isPickable = false;
    spend(1333);
    let age = 0, burst = false;
    const pose = (): void => {
      const u = Math.min(1, age / seconds);
      const swell = K.from + (1 - K.from) * Math.min(1, u / K.grow); // 536.6b full-ish from its first frame (the ability shot is the cast tick)
      const pull = u > 1 - K.implode ? (u - (1 - K.implode)) / K.implode : 0;
      const k = Math.max(0.05, swell * (1 - pull * 0.95));
      ring.scaling.x = ring.scaling.z = k;
      disc.scaling.x = disc.scaling.y = k;
      ringMat.alpha = swell; discMat.alpha = K.disc * swell;
      if (burst) return;
      burst = u >= 1;
      this.burst?.(BURST.whirl, root.position, radius * (burst ? 1 : k), burst ? WHIRL_END : pull * 0.99, WOOL_TAN);
    };
    pose();
    this._effects.push({
      root,
      remaining: seconds + 0.15,
      update: (dt) => { age += dt; pose(); },
      dispose: () => { ringMat.dispose(); discMat.dispose(); },
    });
  }

  /**
   * [S] 543 the Sensei's Shuriken Tempest (simulationSystem SENSEI_TEMPEST; secret.sensei.jpg: white wind swirls round him): WIND_RING.rows rings of
   * white streaks (.streaks each, arcs of .arc rad laid round the ring) at .rows heights from his shins to over his head, each row wheeling the
   * other way, opening from .from of `radius` to full in .grow s and fading out over the last .fade s; a pale ground ring under them. Follows `at`.
   */
  spawnWindRing(at: () => Vector3 | null, radius: number, seconds: number): void {
    const K = WIND_RING;
    const root = new TransformNode("windRing", this._scene);
    const mat = (alpha: number): StandardMaterial => {
      const m = new StandardMaterial("windRingMat", this._scene);
      m.diffuseColor = K.white; m.emissiveColor = K.white; m.disableLighting = true; m.alpha = alpha; m.backFaceCulling = false;
      return m;
    };
    const streakMat = mat(K.alpha), groundMat = mat(K.ground);
    const rows: TransformNode[] = [];
    for (let r = 0; r < K.rows.length; r++) {
      const row = new TransformNode("windRingRow", this._scene);
      row.parent = root; row.position.y = K.rows[r];
      const rr = radius * (1 - 0.12 * r);
      for (let s = 0; s < K.streaks; s++) {
        const a0 = (s / K.streaks) * Math.PI * 2 + r * 0.7;
        for (let k = 0; k < K.segs; k++) {
          const ang = a0 + (k / K.segs) * K.arc, w = K.thick * (1 - 0.6 * (k / K.segs));
          const seg = MeshBuilder.CreateBox("windRingStreak", { width: w, height: w * 0.6, depth: (rr * K.arc) / K.segs * 1.15 }, this._scene);
          seg.position.set(Math.cos(ang) * rr, Math.sin(ang * 3 + r) * K.wave, Math.sin(ang) * rr);
          seg.rotation.y = -ang; // laid along the ring
          seg.material = streakMat; seg.parent = row; seg.isPickable = false;
        }
      }
      rows.push(row);
    }
    const ground = MeshBuilder.CreateTorus("windRingGround", { diameter: radius * 2, thickness: K.thick * 1.6, tessellation: 40 }, this._scene);
    ground.scaling.y = 0.2; ground.position.y = 0.05; ground.material = groundMat; ground.parent = root; ground.isPickable = false;
    let age = 0;
    const pose = (): void => {
      const p = at();
      if (p) root.position.set(p.x, p.y, p.z);
      const open = K.from + (1 - K.from) * Math.min(1, age / K.grow);
      const fade = Math.min(1, Math.max(0, (seconds - age) / K.fade));
      rows.forEach((row, i) => { row.rotation.y = (i % 2 ? -1 : 1) * age * K.spin; row.scaling.set(open, 1, open); });
      ground.scaling.x = ground.scaling.z = open;
      streakMat.alpha = K.alpha * fade; groundMat.alpha = K.ground * fade;
    };
    pose();
    this._effects.push({
      root,
      remaining: seconds,
      update: (dt) => { age += dt; pose(); },
      dispose: () => { streakMat.dispose(); groundMat.dispose(); },
    });
  }

  /** [S] 473 the Pharaoh's golden kneel aura round `center` (spec at KNEEL_AURA): a gold ring and disc on the ground, gold rays wheeling round him. */
  spawnKneelAura(center: Vector3): void {
    const K = KNEEL_AURA;
    const root = new TransformNode("kneelAura", this._scene);
    root.position.set(center.x, center.y + 0.04, center.z);
    const mat = (c: Color3, alpha: number): StandardMaterial => {
      const m = new StandardMaterial("kneelAuraMat", this._scene);
      m.diffuseColor = c;
      m.emissiveColor = c;
      m.disableLighting = true;
      m.alpha = alpha;
      m.backFaceCulling = false;
      return m;
    };
    const ringMat = mat(K.gold, 1), discMat = mat(K.pale, K.disc), rayMat = mat(K.gold, 0.9);
    const ring = MeshBuilder.CreateTorus("kneelAuraRing", { diameter: K.radius * 2, thickness: K.ring, tessellation: 40 }, this._scene);
    ring.scaling.y = 0.3;
    ring.material = ringMat;
    ring.parent = root;
    ring.isPickable = false;
    const disc = MeshBuilder.CreateDisc("kneelAuraDisc", { radius: K.radius, tessellation: 40 }, this._scene);
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 0.01;
    disc.material = discMat;
    disc.parent = root;
    disc.isPickable = false;
    const wheel = new TransformNode("kneelAuraWheel", this._scene);
    wheel.parent = root;
    const rays: Mesh[] = [];
    for (let k = 0; k < K.rays; k++) {
      const a = (k / K.rays) * Math.PI * 2;
      const ray = MeshBuilder.CreateBox("kneelAuraRay", { width: K.rayWide, height: 1, depth: K.rayWide }, this._scene);
      ray.setPivotPoint(new Vector3(0, -0.5, 0));
      ray.position.set(Math.cos(a) * K.radius * K.rayAt, 0.5, Math.sin(a) * K.radius * K.rayAt);
      ray.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18); // leaning out from him
      ray.material = rayMat;
      ray.parent = wheel;
      ray.isPickable = false;
      rays.push(ray);
    }
    let age = 0;
    const pose = (): void => {
      const u = Math.min(1, age / K.life);
      const fade = u < 0.06 ? u / 0.06 : u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
      const rise = Math.min(1, u / K.grow);
      for (const r of rays) r.scaling.y = Math.max(0.01, K.rayTall * (0.35 + 0.65 * rise));
      wheel.rotation.y = age * K.spin;
      ringMat.alpha = fade;
      discMat.alpha = K.disc * fade;
      rayMat.alpha = 0.9 * fade;
    };
    pose();
    this._effects.push({
      root,
      remaining: K.life,
      update: (dt) => {
        age += dt;
        pose();
      },
      dispose: () => {
        ringMat.dispose();
        discMat.dispose();
        rayMat.dispose();
      },
    });
  }

  /** [S] 473 the Super Boxer's burst of light where his punch lands (spec at PUNCH_BURST). */
  /** [S] 479: fifteen hands leave the Dark Peasant's sphere in a staggered volley,
   * each carrying a >=1 m dark streak (legacy.dark_peasant.jpg). Sphere slots return after impact. */
  spawnDarkVolley(hands: Mesh[], to: Vector3, onHit: () => void): void {
    const root = new TransformNode("darkVolley", this._scene);
    const streakMat = new StandardMaterial("darkVolleyStreakMat", this._scene);
    streakMat.disableLighting = true; streakMat.emissiveColor = new Color3(0.008, 0.006, 0.02);
    const shots = hands.slice(0, 15).map((source, k) => {
      source.computeWorldMatrix(true);
      const from = source.getAbsolutePosition().clone();
      const hand = source.clone("darkVolleyHand", root)!;
      const rotation = Quaternion.Identity(), scale = Vector3.One();
      source.getWorldMatrix().decompose(scale, rotation);
      hand.scaling.copyFrom(scale); hand.rotationQuaternion = rotation; hand.position.copyFrom(from);
      const dir = to.subtract(from).normalize(), duration = Math.max(0.22, Vector3.Distance(from, to) / 30);
      const streak = MeshBuilder.CreateBox("darkVolleyStreak", { width: 0.045, height: 0.045, depth: 1.6 }, this._scene);
      streak.parent = root; streak.material = streakMat; streak.setEnabled(false);
      return { source, hand, streak, from, dir, duration, delay: k * 0.03 };
    });
    const life = Math.max(...shots.map(s => s.delay + s.duration), 0.6) + 0.05;
    let landed = false;
    this._effects.push({ root, remaining: life, strikes: true, update: (_dt, remaining) => {
      const age = life - remaining;
      for (const s of shots) {
        const u = Math.min(1, Math.max(0, (age - s.delay) / s.duration));
        s.source.setEnabled(age < s.delay || u >= 1);
        s.hand.setEnabled(age >= s.delay && u < 1); s.streak.setEnabled(age >= s.delay && u < 1);
        s.hand.position.copyFrom(Vector3.Lerp(s.from, to, u));
        s.streak.position.copyFrom(s.hand.position.subtract(s.dir.scale(0.95)));
        s.streak.lookAt(s.streak.position.add(s.dir));
      }
      if (!landed && age >= life - 0.06) { landed = true; onHit(); }
    }, dispose: () => { for (const s of shots) if (!s.source.isDisposed()) s.source.setEnabled(true); streakMat.dispose(); } });
  }

  /** [S] 481 Dark Peasant Hands: six actual hand silhouettes clamp the victim's
   * chest and head, follow its body, then close into a black annihilation flash. */
  spawnDarkGrab(hands: Mesh[], anchors: () => { center: Vector3; radius: number }[], onBlast: () => void): void {
    const root = new TransformNode("darkGrab", this._scene);
    // Palms face into the armor; two bent phalanges wrap over it instead of
    // cloning the sphere's merged, permanently splayed hand silhouettes.
    const grabs = Array.from({ length: 4 }, (_, k) => {
      const hand = new TransformNode("darkContactPalm", this._scene); hand.parent = root;
      const part = (name: string, w: number, h: number, d: number, x: number, y: number, z: number) => {
        const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, this._scene);
        m.parent = hand; m.position.set(x, y, z); m.material = hands[0]?.material ?? null;
        return m;
      };
      part("darkGripPalm", 0.24, 0.26, 0.085, 0, 0, 0);
      const tips: Mesh[] = [];
      for (let f = 0; f < 4; f++) {
        part("darkGripKnuckle", 0.047, 0.14, 0.065, (f - 1.5) * 0.058, 0.16, 0.045).rotation.x = 0.65;
        const tip = part("darkGripHook", 0.047, 0.14, 0.06, (f - 1.5) * 0.058, 0.19, 0.14);
        tip.rotation.x = 1.5; tips.push(tip);
      }
      const thumb = part("darkGripThumb", 0.07, 0.18, 0.075, -0.14, -0.03, 0.09);
      thumb.rotation.z = -0.7; thumb.rotation.x = 0.8;
      part("darkGripCuff", 0.27, 0.085, 0.11, 0, -0.17, -0.025);
      return { hand, tips, k };
    });
    const place = (age: number) => {
      const points = anchors();
      for (const { hand, tips, k } of grabs) {
        const { center, radius } = points[Math.floor(k / 2)];
        const angle = (k % 2) * Math.PI + Math.PI / 4;
        const distance = radius + 0.025 + 0.08 * (1 - Math.min(1, age / 0.12));
        hand.position.copyFrom(center.add(new Vector3(Math.cos(angle) * distance, 0, Math.sin(angle) * distance)));
        hand.lookAt(center);
        for (const tip of tips) tip.rotation.x = 1.1 + 0.5 * Math.min(1, age / 0.12);
      }
    };
    place(0);
    let blasted = false;
    this._effects.push({ root, remaining: 0.7, strikes: true, update: (_dt, remaining) => {
      const age = 0.7 - remaining;
      place(age);
      if (!blasted && age >= 0.45) {
        blasted = true;
        const at = anchors()[0].center;
        this.spawnSmokePuff(at, new Color3(0.025, 0.015, 0.04));
        this.spawnExplosionBurst(at, 1.4);
        onBlast();
      }
    } });
  }

  /** [S] 479: streaming wrist ribbons, sampled in world space so turns leave curved yellow tails. */
  spawnWristRibbons(wrists: (() => Vector3)[], seconds: number, gloves = false): void {
    const root = new TransformNode("superWristRibbons", this._scene);
    const mat = gloves ? this._fxMat(new Color3(1, 0.95, 0.55), new Color3(2, 1.8, 0.8))
      : this._fxMat(new Color3(1, 0.8, 0.14), new Color3(1.6, 1.2, 0.15));
    const histories = wrists.map(get => Array.from({ length: 14 }, () => get().clone()));
    const half = gloves ? 0.09 : 0.045;
    const paths = (points: Vector3[]) => [points.map(p => p.add(new Vector3(0, half, 0))), points.map(p => p.add(new Vector3(0, -half, 0)))];
    const ribbons = histories.map(points => {
      const m = MeshBuilder.CreateRibbon("superWristRibbon", { pathArray: paths(points), updatable: true, sideOrientation: Mesh.DOUBLESIDE }, this._scene);
      m.parent = root; m.material = mat; m.isPickable = false; return m;
    });
    this._effects.push({ root, remaining: seconds, update: () => {
      histories.forEach((points, i) => {
        points.pop(); points.unshift(wrists[i]().clone());
        MeshBuilder.CreateRibbon("", { pathArray: paths(points), instance: ribbons[i] }, this._scene);
      });
    }, dispose: () => mat.dispose() });
  }

  spawnPunchBurst(at: Vector3): void {
    const P = PUNCH_BURST;
    const root = new TransformNode("punchBurst", this._scene);
    root.position.copyFrom(at);
    const mat = (c: Color3, alpha: number): StandardMaterial => {
      const m = new StandardMaterial("punchBurstMat", this._scene);
      m.diffuseColor = c;
      m.emissiveColor = c;
      m.disableLighting = true;
      m.alpha = alpha;
      return m;
    };
    const coreMat = mat(P.core, 1), shellMat = mat(P.gold, 0.55), rayMat = mat(P.gold, 1);
    const core = MeshBuilder.CreateIcoSphere("punchBurstCore", { radius: 0.5, subdivisions: 2 }, this._scene);
    core.material = coreMat;
    core.parent = root;
    const shell = MeshBuilder.CreateIcoSphere("punchBurstShell", { radius: 0.5 * P.shell, subdivisions: 1, flat: true }, this._scene);
    shell.material = shellMat;
    shell.parent = root;
    const rays: Mesh[] = [];
    for (let k = 0; k < P.rays; k++) {
      // spread over a sphere (golden angle) so some always cross the camera's view
      const y = 1 - (2 * (k + 0.5)) / P.rays, r = Math.sqrt(1 - y * y), a = k * 2.39996;
      const dir = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const ray = MeshBuilder.CreateCylinder("punchBurstRay", { height: 1, diameterTop: 0, diameterBottom: P.rayWide, tessellation: 4 }, this._scene);
      ray.setPivotPoint(new Vector3(0, -0.5, 0));
      ray.position = dir.scale(0.5);
      // stand the ray (its +y) along dir
      const axis = Vector3.Cross(Vector3.Up(), dir);
      const ang = Math.acos(Math.max(-1, Math.min(1, dir.y)));
      if (axis.lengthSquared() > 1e-6) ray.rotationQuaternion = Quaternion.RotationAxis(axis.normalize(), ang);
      ray.material = rayMat;
      ray.parent = root;
      rays.push(ray);
    }
    let age = 0;
    const pose = (): void => {
      const u = Math.min(1, age / P.life);
      const g = Math.min(1, age / P.swell);
      const size = P.from + (P.radius - P.from) * (1 - (1 - g) * (1 - g));
      core.scaling.setAll(size * 0.7);
      shell.scaling.setAll(size);
      for (const r of rays) r.scaling.y = Math.max(0.01, P.ray * (0.3 + 0.7 * g));
      const fade = u < 0.35 ? 1 : 1 - (u - 0.35) / 0.65;
      coreMat.alpha = fade;
      shellMat.alpha = 0.55 * fade;
      rayMat.alpha = fade;
    };
    pose();
    this._effects.push({
      root,
      remaining: P.life,
      update: (dt) => {
        age += dt;
        pose();
      },
      dispose: () => {
        coreMat.dispose();
        shellMat.dispose();
        rayMat.dispose();
      },
    });
  }

  /** [S] 364 a stomp's dust ring and thrown earth on the ground at `center` (tribal.mammoth.jpg: the ground thrown up under its feet), `radius` m out. */
  spawnTrampleRing(center: Vector3, radius: number): void {
    spend(651);
    this.burst?.(BURST.trample, center, radius, 0, WOOL_TAN);
  }

  // ══════════════════ TORNADO / SPIN DUST ══════════════════
  /**
   * Spawn swirling dust/wind lines around a position. Follows a unit.
   */
  spawnTornadoDust(position: Vector3): void {
    this.burst?.(BURST.spin, position, 0.8, 0, WOOL_TAN);
  }

  // ══════════════════ IMPACT DUST ══════════════════
  /** Balls of dust off every hit. */
  spawnImpactDust(position: Vector3, intensity = 1, color = new Color3(0.75, 0.68, 0.5)): void {
    this.burst?.(BURST.hit, position, intensity, 0, color);
  }

  // ══════════════════ HIT SPARKS ══════════════════
  /** Bright sparks that fly outward on melee hit. */
  spawnHitSparks(position: Vector3, intensity = 1): void {
    this.burst?.(BURST.flecks, position, intensity, 0, WOOL_TAN);
  }

  // ══════════════════ HIT DEBRIS ══════════════════
  /**
   * A few wood chips of mixed shape and size knocked loose by a hit, as a chisel throws them off a turned figure (the men are wooden toys:
   * these were dark red lumps): a long shaving, a splinter and a flat chip, in pale maple and oak. They tumble out, drop, and then lie
   * where they land for the rest of the battle, flat on the ground, so the melee floor collects them like a workshop's.
   */
  spawnHitDebris(position: Vector3, intensity = 1): void {
    const count = Math.max(2, Math.round(3 * intensity));
    spend(count * 41);
    this.burst?.(BURST.chips, position, count + 2, 0, WOOL_TAN);
  }

  // ══════════════════ SHATTER ══════════════════
  /**
   * A da Vinci cannonball breaking up where it lands (renaissance.da_vinci_tank card: "the cannonballs ... shatter into fragments"): SHATTER.count black iron
   * shards of mixed shape, SHATTER.size across, flung out all round at SHATTER.speed and up at SHATTER.up from the point of impact, tumbling, falling under
   * gravity and bouncing once off the ground before they go (not litter: sixteen barrels would carpet the field).
   */
  spawnShatter(position: Vector3): void {
    const root = new TransformNode("shatter", this._scene);
    root.position = position.clone();
    const floorY = -root.position.y + 0.04;
    const iron = this._shatterMat ??= getMaterialFactory().createUnique("stone", new Color3(0.06, 0.06, 0.07));
    const shards: { mesh: Mesh; velocity: Vector3; spin: Vector3; bounced: boolean }[] = [];
    for (let i = 0; i < SHATTER.count; i++) {
      const mesh = i % 3 === 2
        ? MeshBuilder.CreateBox("shard", { width: 1, height: 0.5, depth: 0.7 }, this._scene)
        : MeshBuilder.CreatePolyhedron("shard", { type: i % 3, size: 0.5 }, this._scene);
      mesh.material = iron;
      mesh.parent = root;
      mesh.scaling.setAll(SHATTER.size * (0.7 + Math.random() * 0.6));
      mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      const angle = (i / SHATTER.count) * Math.PI * 2 + Math.random() * 0.6;
      const speed = SHATTER.speed * (0.6 + Math.random() * 0.7);
      shards.push({
        mesh,
        velocity: new Vector3(Math.cos(angle) * speed, SHATTER.up * (0.5 + Math.random() * 0.8), Math.sin(angle) * speed),
        spin: new Vector3(6 + Math.random() * 8, Math.random() * 6, 6 + Math.random() * 8),
        bounced: false,
      });
    }
    this._effects.push({
      root,
      remaining: SHATTER.last,
      update: (dt) => {
        for (const s of shards) {
          s.velocity.y -= 14 * dt;
          s.mesh.position.addInPlace(s.velocity.scale(dt));
          s.mesh.rotation.addInPlace(s.spin.scale(dt));
          if (s.mesh.position.y < floorY) {
            s.mesh.position.y = floorY;
            if (s.bounced) s.velocity.setAll(0);
            else { s.velocity.y = -s.velocity.y * 0.35; s.velocity.x *= 0.5; s.velocity.z *= 0.5; s.spin.scaleInPlace(0.4); s.bounced = true; }
          }
        }
      },
    });
  }
  private _shatterMat: ReturnType<ReturnType<typeof getMaterialFactory>["createUnique"]> | undefined;

  /*
   * [S] 542 (ullr c.2) Ullr's axe bursts into ice where it lands (card Weapons "Ullr Axe Throw ... explosion radius 2.25"; Characteristics "freezing
   * them like the Ice Archer, except for Ullr's explosion and an additional AoE ice effect"): ICE_BURST over the given radius. A pale frost disc
   * spreads on the ground to the radius in .grow s; .spikes ice crystals (4-sided spikes .tall high, .wide across, leaning .lean out) shoot up on a
   * ring at .ring of the radius and .inner more round the middle; a white flash ball .flash across swells and fades. All of it stands .last s, then
   * sinks into the ground over its last .sink s. Unlit pale blue and white (LESSONS: ACES lifts mid values, ice wants unlit).
   */
  spawnIceBurst(position: Vector3, radius: number): void {
    const B = ICE_BURST;
    const root = new TransformNode("iceBurst", this._scene);
    root.position.set(position.x, 0.02, position.z);
    const ice = this._fxMat(B.ice, B.ice), frost = this._fxMat(B.frost, B.frost, 0.7), white = this._fxMat(B.white, B.white, 0.5);
    const disc = MeshBuilder.CreateCylinder("iceBurstFrost", { height: 0.03, diameter: 2 * radius, tessellation: 18 }, this._scene);
    disc.material = frost; disc.parent = root; disc.scaling.set(0.05, 1, 0.05);
    const spikes: Mesh[] = [];
    const total = B.spikes + B.inner;
    for (let i = 0; i < total; i++) {
      const inner = i >= B.spikes;
      const k = inner ? i - B.spikes : i;
      const ang = (k / (inner ? B.inner : B.spikes)) * Math.PI * 2 + (inner ? 0.4 : 0) + Math.random() * 0.3;
      const r = radius * (inner ? B.ring * 0.4 : B.ring) * (0.85 + Math.random() * 0.3);
      const tall = B.tall * (inner ? 1.25 : 1) * (0.7 + Math.random() * 0.6);
      const spike = MeshBuilder.CreateCylinder("iceBurstSpike", { height: tall, diameterTop: 0, diameterBottom: B.wide, tessellation: 4 }, this._scene);
      spike.bakeTransformIntoVertices(Matrix.Translation(0, tall / 2, 0));
      spike.material = ice; spike.parent = root; spike.convertToFlatShadedMesh();
      spike.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      // lean out from the middle (RotationX(+a) tips +y toward +z, RotationZ(+a) toward -x)
      spike.rotation.x = Math.sin(ang) * B.lean; spike.rotation.z = -Math.cos(ang) * B.lean;
      spike.scaling.set(1, 0.05, 1);
      spikes.push(spike);
    }
    const flash = MeshBuilder.CreateSphere("iceBurstFlash", { diameter: 1, segments: 6 }, this._scene);
    flash.material = white; flash.parent = root; flash.position.y = 0.5; flash.scaling.setAll(0.1);
    let age = 0;
    this._effects.push({
      root,
      remaining: B.last,
      update: (dt, remaining) => {
        age += dt;
        const up = Math.min(1, age / B.grow);
        disc.scaling.set(Math.max(0.05, up), 1, Math.max(0.05, up));
        for (const s of spikes) s.scaling.y = Math.max(0.05, up);
        const f = Math.min(1, age / B.grow);
        flash.scaling.setAll(B.flash * radius * (0.3 + 0.7 * f));
        white.alpha = Math.max(0, 0.5 * (1 - age / (B.grow * 2)));
        if (remaining < B.sink) {
          const gone = Math.min(1, 1 - remaining / B.sink);
          root.position.y = 0.02 - gone * B.tall * 1.4;
          // the spikes go down into the ground; the frost stays on it and melts
          disc.position.y = 0.02 - root.position.y;
          frost.alpha = 0.7 * (1 - gone);
        }
      },
    });
  }

  /*
   * [S] 435 the Pumpkin Catapult's pumpkin landing (audit 434 spooky.pumpkin_catapult c.2: "impact throws dark rock chunks - TABS: bouncy jack o'
   * lanterns"; card Characteristics "bones and bouncy jack o' lanterns as the payload"): no fireball and no rock. PUMPKIN_BURST.shards curved orange
   * rind pieces fly out and fall, and PUMPKIN_BURST.lanterns small jack-o'-lanterns (an orange ball .lantern across, a stem, two glowing triangle eyes and
   * a mouth on front and back) bounce out across the ground: thrown out .out m/s and up .up, each bounce keeping .keep of its fall, rolling as they go,
   * for .last s. An orange flash puff marks the hit.
   */
  spawnPumpkinBurst(position: Vector3): void {
    const B = PUMPKIN_BURST;
    const root = new TransformNode("pumpkinBurst", this._scene);
    root.position = position.clone();
    const floorY = -root.position.y;
    const factory = getMaterialFactory();
    const rind = factory.get("cloth", B.orange, { emissive: B.orange.scale(0.12) });
    const glow = factory.get("cloth", B.face, { emissive: B.face.scale(0.9) });
    const stemMat = factory.get("cloth", B.stem);
    const bits: { node: TransformNode; velocity: Vector3; spin: Vector3; r: number; keep: number }[] = [];
    for (let i = 0; i < B.shards; i++) {
      const m = MeshBuilder.CreateBox("pumpkinRind", { width: B.rind, height: B.rind * 0.3, depth: B.rind * 0.7 }, this._scene);
      m.material = rind;
      m.parent = root;
      m.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      const a = (i / B.shards) * Math.PI * 2 + Math.random() * 0.5;
      const v = B.out * (0.8 + Math.random() * 0.8);
      bits.push({ node: m, velocity: new Vector3(Math.cos(a) * v, B.up * (0.6 + Math.random() * 0.6), Math.sin(a) * v), spin: new Vector3(8, 4, 6), r: B.rind * 0.15, keep: 0.2 });
    }
    for (let i = 0; i < B.lanterns; i++) {
      const s = B.lantern * (0.85 + Math.random() * 0.3);
      const node = new TransformNode("pumpkinLantern", this._scene);
      node.parent = root;
      const ball = MeshBuilder.CreateSphere("pumpkinLanternBall", { diameter: s, segments: 6 }, this._scene);
      ball.scaling.y = 0.82;
      ball.material = rind;
      ball.parent = node;
      const stem = MeshBuilder.CreateCylinder("pumpkinLanternStem", { height: s * 0.22, diameter: s * 0.1, tessellation: 5 }, this._scene);
      stem.position.y = s * 0.45;
      stem.material = stemMat;
      stem.parent = node;
      for (const side of [-1, 1]) {
        const z = side * s * 0.47;
        for (const ex of [-1, 1]) {
          const eye = MeshBuilder.CreateCylinder("pumpkinLanternEye", { height: s * 0.04, diameter: s * 0.2, tessellation: 3 }, this._scene);
          eye.rotation.x = Math.PI / 2;
          eye.position.set(ex * s * 0.15, s * 0.08, z);
          eye.material = glow;
          eye.parent = node;
        }
        const mouth = MeshBuilder.CreateBox("pumpkinLanternMouth", { width: s * 0.38, height: s * 0.08, depth: s * 0.04 }, this._scene);
        mouth.position.set(0, -s * 0.13, z);
        mouth.material = glow;
        mouth.parent = node;
      }
      const a = (i / B.lanterns) * Math.PI * 2 + 0.4 + Math.random() * 0.4;
      const v = B.out * (0.6 + Math.random() * 0.5);
      node.rotation.y = a;
      bits.push({ node, velocity: new Vector3(Math.cos(a) * v, B.up * (0.8 + Math.random() * 0.4), Math.sin(a) * v), spin: new Vector3(0, 0, -v * 2.2), r: s * 0.41, keep: B.keep });
    }
    this.spawnSmokePuff(position.add(new Vector3(0, 0.3, 0)), B.orange);
    this._effects.push({
      root,
      remaining: B.last,
      update: (dt) => {
        for (const b of bits) {
          b.velocity.y -= 12 * dt;
          b.node.position.addInPlace(b.velocity.scale(dt));
          b.node.rotation.addInPlace(b.spin.scale(dt));
          if (b.node.position.y < floorY + b.r) {
            b.node.position.y = floorY + b.r;
            if (b.velocity.y < 0) b.velocity.y = -b.velocity.y * b.keep;
            b.velocity.x *= 0.8; b.velocity.z *= 0.8;
            if (b.keep < 0.5) b.spin.scaleInPlace(0.3);
          }
        }
      },
    });
  }
  /*
   * [S] 436 the Reaper's dark magic shockwave (audit 434 spooky.reaper c.1: "missing: dark magic shockwave burst where the scythe lands"; card
   * Characteristics "Their scythe will burst a dark magic shockwave when swung", Reaper's Scythe "explosion radius 4"): where the blade lands, a dark
   * violet dome swells out of the ground and thins away while a glowing violet ring runs out over the ground to the blast's reach, and dark shards are
   * flung up and out of it. REAPER_BURST: the ring from .ring0 m across out to the splash reach (radius), the dome from .dome0 to .dome m across, .shards shards .shard m
   * long thrown out .out m/s and up .up, all over .life s, faded over its last .fade.
   */
  spawnReaperBurst(position: Vector3, reach = 4, look?: { ring: Color3; dark: Color3; dome: number }): void {
    // [S] 493 `look` recolours and resizes it (the Void Monarch's pink sword burst, simulationSystem MONARCH_BURST)
    const B = look ? { ...REAPER_BURST, ...look } : REAPER_BURST;
    const root = new TransformNode("reaperBurst", this._scene);
    root.position = position.clone();
    const factory = getMaterialFactory();
    const ringMat = factory.createUnique("cloth", B.ring);
    ringMat.emissiveColor = B.ring.clone();
    ringMat.disableLighting = true;
    const domeMat = factory.createUnique("cloth", B.dark);
    domeMat.emissiveColor = B.dark.scale(1.6);
    domeMat.alpha = B.domeAlpha;
    domeMat.transparencyMode = 2;
    domeMat.backFaceCulling = false;
    const shardMat = factory.createUnique("cloth", B.dark);
    shardMat.emissiveColor = B.dark.scale(1.2);
    const ring = MeshBuilder.CreateTorus("reaperBurstRing", { diameter: 1, thickness: B.thick, tessellation: 24 }, this._scene);
    ring.scaling.y = 0.25;
    ring.position.y = 0.06;
    ring.material = ringMat;
    ring.parent = root;
    const dome = MeshBuilder.CreateSphere("reaperBurstDome", { diameter: 1, segments: 8, slice: 0.5 }, this._scene);
    dome.material = domeMat;
    dome.parent = root;
    const shards: { mesh: Mesh; velocity: Vector3 }[] = [];
    for (let i = 0; i < B.shards; i++) {
      const a = (i / B.shards) * Math.PI * 2;
      const m = MeshBuilder.CreateCylinder("reaperBurstShard", { height: B.shard, diameterTop: 0, diameterBottom: B.shard * 0.3, tessellation: 4 }, this._scene);
      m.material = shardMat;
      m.parent = root;
      m.position.set(Math.cos(a) * 0.5, B.shard * 0.4, Math.sin(a) * 0.5);
      // leaning out from the middle
      m.rotation.set(0, -a, 0);
      m.rotation.z = -0.6;
      m.rotationQuaternion = null;
      const v = B.out * (0.8 + ((i * 37) % 10) / 25);
      shards.push({ mesh: m, velocity: new Vector3(Math.cos(a) * v, B.up * (0.7 + ((i * 13) % 10) / 30), Math.sin(a) * v) });
    }
    const glow = this._scene.getGlowLayerByName("glow");
    glow?.addExcludedMesh(dome);
    const pose = (u: number): void => {
      const ease = 1 - (1 - u) * (1 - u);
      const r = B.ring0 + (reach * 2 - B.ring0) * ease;
      ring.scaling.x = r;
      ring.scaling.z = r;
      dome.scaling.setAll(B.dome0 + (B.dome - B.dome0) * ease);
      const fade = u < 1 - B.fade ? 1 : Math.max(0, (1 - u) / B.fade);
      domeMat.alpha = B.domeAlpha * fade;
      ringMat.alpha = fade;
      if (fade < 1) ringMat.transparencyMode = 2;
    };
    pose(0);
    this._effects.push({
      root,
      remaining: B.life,
      update: (dt, remaining) => {
        pose(Math.min(1, 1 - remaining / B.life));
        for (const s of shards) {
          s.velocity.y -= 12 * dt;
          s.mesh.position.addInPlace(s.velocity.scale(dt));
          if (s.mesh.position.y < 0) { s.mesh.position.y = 0; s.velocity.setAll(0); }
        }
      },
      dispose: () => {
        glow?.removeExcludedMesh(dome);
        ringMat.dispose();
        domeMat.dispose();
        shardMat.dispose();
      },
    });
  }
  // ══════════════════ CACTUS NEEDLES ══════════════════
  /**
   * [S] 445 the Cactus Explosion (wild_west.cactus card ability "explode needles in every direction when attacked"; audit 444 cactus c.1): CACTUS_NEEDLES
   * .count needles out of `position` (the body's middle) in every direction, spread over a few rows round the body from a little down to .rise up, each
   * flying straight out point first at .speed for .life s, then gone.
   */
  spawnCactusNeedles(position: Vector3): void {
    const N = CACTUS_NEEDLES;
    const root = new TransformNode("cactusNeedles", this._scene);
    root.position = position.clone();
    const needleMat = getMaterialFactory().createUnique("cloth", N.color);
    needleMat.emissiveColor = N.color.scale(N.glow);
    const needles: { mesh: Mesh; velocity: Vector3 }[] = [];
    const rows = 3;
    for (let i = 0; i < N.count; i++) {
      const row = i % rows;
      const a = (i / N.count) * Math.PI * 2 + row * 0.7;
      const up = -0.15 + (N.rise + 0.15) * (row / (rows - 1));
      const dir = new Vector3(Math.cos(a), up, Math.sin(a)).normalize();
      const m = MeshBuilder.CreateCylinder("cactusNeedle", { height: N.long, diameterTop: 0, diameterBottom: N.thick, tessellation: 4 }, this._scene);
      m.material = needleMat;
      m.parent = root;
      m.position.copyFrom(dir.scale(0.3));
      m.rotationQuaternion = new Quaternion();
      Quaternion.FromUnitVectorsToRef(Vector3.Up(), dir, m.rotationQuaternion);
      needles.push({ mesh: m, velocity: dir.scale(N.speed) });
    }
    this._effects.push({
      root,
      remaining: N.life,
      update: (dt) => {
        for (const n of needles) n.mesh.position.addInPlace(n.velocity.scale(dt));
      },
      dispose: () => needleMat.dispose(),
    });
  }
  // ══════════════════ PAINT SPLOTCHES ══════════════════
  /**
   * Paint flying off the painter's brush as it lands (renaissance.painter card Appearance: "when the Painter attacks with its brush, splotches of paint fly
   * through the air"): PAINT_SPLOTCH.count faceted blobs of the tuft's own paint, PAINT_SPLOTCH.size across and squashed flat, thrown on along the swing
   * (along) at PAINT_SPLOTCH.speed, fanned across it and up, tumbling and falling under gravity; each one that reaches the ground lies there flat as a splat
   * until the effect ends. paint is the brush's own material (shared, never disposed here).
   */
  spawnPaintSplotches(position: Vector3, along: Vector3, paint: Material): void {
    const root = new TransformNode("paintSplotches", this._scene);
    root.position = position.clone();
    const floorY = -root.position.y + 0.02;
    const fwd = new Vector3(along.x, 0, along.z);
    if (fwd.lengthSquared() < 1e-6) fwd.set(0, 0, 1);
    fwd.normalize();
    const across = new Vector3(-fwd.z, 0, fwd.x);
    const blobs: { mesh: Mesh; velocity: Vector3; spin: Vector3; landed: boolean }[] = [];
    for (let i = 0; i < PAINT_SPLOTCH.count; i++) {
      const mesh = MeshBuilder.CreatePolyhedron("paintSplotch", { type: i % 2 === 0 ? 1 : 3, size: 0.5 }, this._scene);
      mesh.material = paint;
      mesh.parent = root;
      const size = PAINT_SPLOTCH.size * (0.6 + Math.random() * 0.8);
      mesh.scaling.set(size * 1.3, size * 0.7, size);
      mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      const fan = (i / Math.max(1, PAINT_SPLOTCH.count - 1) - 0.5) * 2 + (Math.random() - 0.5) * 0.4;
      const speed = PAINT_SPLOTCH.speed * (0.6 + Math.random() * 0.6);
      blobs.push({
        mesh,
        velocity: fwd.scale(speed).addInPlace(across.scale(fan * PAINT_SPLOTCH.spread)).addInPlace(new Vector3(0, PAINT_SPLOTCH.up * (0.6 + Math.random() * 0.8), 0)),
        spin: new Vector3(4 + Math.random() * 6, Math.random() * 4, 4 + Math.random() * 6),
        landed: false,
      });
    }
    this._effects.push({
      root,
      remaining: PAINT_SPLOTCH.last,
      update: (dt) => {
        for (const b of blobs) {
          if (b.landed) continue;
          b.velocity.y -= 12 * dt;
          b.mesh.position.addInPlace(b.velocity.scale(dt));
          b.mesh.rotation.addInPlace(b.spin.scale(dt));
          if (b.mesh.position.y < floorY) {
            // A splat: flat on the grass where it fell
            b.mesh.position.y = floorY;
            b.mesh.rotation.set(0, b.mesh.rotation.y, 0);
            b.mesh.scaling.set(b.mesh.scaling.x * 1.4, b.mesh.scaling.y * 0.25, b.mesh.scaling.z * 1.6);
            b.landed = true;
          }
        }
      },
    });
  }

  // ══════════════════ SHED GEAR ══════════════════
  /**
   * A dead man's shield and weapon (RuntimeUnit.shedGear) lie loose beside him where they read over the grass (trailer_2_sheet_02 r1c2: a round shield on its
   * rim by the dead, a sword lying clear): each lands GEAR_TOSS_MIN..MAX off where it was held, on its own heading; a board stands leaning on its rim
   * GEAR_BOARD_LEAN off upright, a weapon lies along the ground with its grip end raised GEAR_BLADE_RAISE; then it is set down so its lowest point is on the
   * ground. Laid at once, not flown: effects stop with the battle, and gear still in the air at the result hung there. Kept as litter, the oldest cleared past
   * GEAR_LITTER_CAP.
   */
  spawnGearLitter(gear: TransformNode[], were = gear.length): void {
    for (const node of gear) {
      const angle = Math.random() * Math.PI * 2;
      const reach = GEAR_TOSS_MIN + Math.random() * (GEAR_TOSS_MAX - GEAR_TOSS_MIN);
      node.position.x += Math.cos(angle) * reach;
      node.position.z += Math.sin(angle) * reach;
      const board = /shield/.test(node.name);
      // A board's face is its local Z: leant back off upright. A weapon's length is its local Y: laid down along the ground but for its raised grip end.
      const pitch = board ? GEAR_BOARD_LEAN : Math.PI / 2 - GEAR_BLADE_RAISE;
      node.rotationQuaternion = Quaternion.RotationYawPitchRoll(Math.random() * Math.PI * 2, pitch, (Math.random() - 0.5) * 0.3);
      node.computeWorldMatrix(true);
      for (const child of node.getChildMeshes()) child.computeWorldMatrix(true);
      const lowest = node.getHierarchyBoundingVectors(true).min.y;
      node.position.y -= lowest;
      // (on raised ground it is lifted as it is drawn, as all else is: frozen, it lay under the hill)
      if (groundHeightAt(node.position.x, node.position.z) === 0) node.freezeWorldMatrix();
      this._gearLitter.push(node);
      while (this._gearLitter.length > VisualEffects.GEAR_LITTER_CAP) this._gearLitter.shift()!.dispose();
    }
    spend(4 * (were - gear.length));
  }
  private _gearLitter: TransformNode[] = [];
  private static readonly GEAR_LITTER_CAP = 60;

  // ══════════════════ FIRE BURST ══════════════════
  /** A burst of flame: glowing wool that chars and goes out. */
  spawnFireBurst(position: Vector3): void {
    this.burst?.(BURST.flame, position, 1, 0, WOOL_TAN);
  }

  /** A short flash at the whip tip, with two expanding fronts and outward sparks. */
  spawnWhipTipBlast(at: Vector3, radius: number): void {
    const duration = 0.48;
    const root = new TransformNode("whipTipBlast", this._scene);
    root.position.copyFrom(at);
    const hot = this._fxMat(new Color3(1, 0.35, 0.08), new Color3(1.25, 0.46, 0.12));
    const core = this._fxMat(new Color3(1, 0.81, 0.35), new Color3(1.35, 0.91, 0.36));
    const rings = [-0.35, 0.7].map((tilt, index) => {
      const ring = MeshBuilder.CreateTorus("whipBlastFront", { diameter: 2, thickness: 0.15, tessellation: 16 }, this._scene);
      ring.parent = root;
      ring.material = index === 0 ? hot : core;
      ring.isPickable = false;
      ring.rotation.set(tilt, 0, tilt * 0.8);
      ring.scaling.setAll(0.28);
      return ring;
    });
    const sparks = Array.from({ length: 12 }, (_, index) => {
      const y = (index + 0.5) / 6 - 1;
      const angle = index * Math.PI * (3 - Math.sqrt(5));
      const horizontal = Math.sqrt(1 - y * y);
      const direction = new Vector3(Math.cos(angle) * horizontal, y, Math.sin(angle) * horizontal);
      const spark = MeshBuilder.CreateBox("whipBlastSpark", { width: 0.042, height: 0.042, depth: 0.28 }, this._scene);
      spark.parent = root;
      spark.material = index % 3 === 0 ? hot : core;
      spark.isPickable = false;
      spark.position.copyFrom(direction.scale(0.22));
      spark.rotationQuaternion = Quaternion.FromUnitVectorsToRef(new Vector3(0, 0, 1), direction, new Quaternion());
      return { spark, direction };
    });
    this._effects.push({ root, remaining: duration, update: (_dt, remaining) => {
      const age = duration - remaining;
      const reach = 0.28 + (radius - 0.28) * Math.min(1, age / 0.22);
      rings[0].scaling.setAll(reach);
      rings[1].scaling.setAll(reach * 0.78);
      for (const { spark, direction } of sparks) spark.position.copyFrom(direction.scale(reach * 1.13));
      hot.alpha = core.alpha = Math.min(1, remaining / 0.25);
    }, dispose: () => { hot.dispose(); core.dispose(); } });
  }

  // ══════════════════ EXPLOSION BURST ══════════════════
  /** A siege shot landing or a bomb going off: a heart of fire going to smoke, a skirt of dust and flung splinters (render/cotton.ts), and the shot itself, a dark ball that hops out of it and comes to rest. */
  spawnExplosionBurst(position: Vector3, scale = 1, shot?: Color3, stone = false): void {
    spend(1073);
    this.burst?.(BURST.blast, position, scale, stone ? 1 : 0, WOOL_TAN);
    const root = new TransformNode("explosionBurst", this._scene);
    root.position = position.clone();
    root.position.y += 0.6 * scale;
    const ballMat = getMaterialFactory().createUnique("stone", shot ?? new Color3(0.1, 0.1, 0.11)); // shot: the ball's colour when it is not iron (a wood catapult's pale stone)
    if (!stone) { ballMat.roughness = 0.3; ballMat.metallic = shot ? 0 : 0.6; } // turned and lacquered, or iron
    const ball = MeshBuilder.CreateSphere("burstBall", { diameter: 1, segments: 8 }, this._scene);
    ball.material = ballMat;
    ball.parent = root;
    const ballSize = 0.34 * scale;
    ball.scaling.setAll(ballSize);
    const ballFloor = -root.position.y + 0.08 + ballSize * 0.5;
    const ballAngle = Math.random() * Math.PI * 2;
    const ballVelocity = new Vector3(Math.cos(ballAngle) * 1.6 * scale, 3.4, Math.sin(ballAngle) * 1.6 * scale);
    spend(351);
    this._effects.push({
      root,
      remaining: 1.9,
      update: (dt, remaining) => {
        ballVelocity.y -= 14 * dt;
        ball.position.addInPlace(ballVelocity.scale(dt));
        if (ball.position.y < ballFloor) { ball.position.y = ballFloor; ballVelocity.setAll(0); }
        ball.scaling.setAll(ballSize * Math.max(0.001, Math.min(1, remaining / 0.35)));
      },
      dispose: () => ballMat.dispose(),
    });
  }

  // ══════════════════ PERSISTENT SMOKE ══════════════════
  /** Dark smoke cloud that lingers after explosions. */
  spawnPersistentSmoke(position: Vector3): void {
    this.burst?.(BURST.smoke, new Vector3(position.x, position.y + 0.4, position.z), 1.35, 0, SMOKE_DARK);
  }

  // ══════════════════ GROUND SCORCH ══════════════════
  /** The ground burnt where a shot or a spell went off (render/battleMarks.ts): it stays burnt for the battle. A stone only dents it (its blast has). */
  spawnGroundScorch(position: Vector3, stone = false): void {
    spend(31);
    if (!stone) this.burst?.(BURST.scorch, position, 1.1, 0, SMOKE_DARK);
  }

  /**
   * [S] 497 the Shadow Walker's hit marks (card: "Every time a unit is attacked by a Shadow Walker, they emit green particles, with one more for every
   * attack"; audit 489 c.3: "no green particles on the struck knight"). WALKER_MARK: per stack one bright green orb .orb m across with .sparks smaller
   * sparks trailing it, circling the struck man's chest (`at`, null once he is gone) .radius m out at its own height and speed, bobbing; the set lasts
   * .seconds from the latest hit (a new hit replaces it with one stack more) and fades over its last .fade. Unlit green, in the glow.
   */
  private _walkerMarks = new Map<object, TimedEffect>();
  /** Thor's thrown hammer (simulationSystem THOR_HAMMER): a long-hafted hammer tumbling end over end where `at` says, until it says null. */
  spawnThrownHammer(at: () => { pos: Vector3; dir: Vector3 } | null, seconds: number): void {
    const root = new TransformNode("thrownHammer", this._scene);
    const wood = this._fxMat(new Color3(0.5, 0.3, 0.13), new Color3(0.22, 0.13, 0.05));
    const iron = this._fxMat(new Color3(0.6, 0.56, 0.5), new Color3(0.3, 0.38, 0.6));
    const spin = new TransformNode("thrownHammerSpin", this._scene);
    spin.parent = root;
    const haft = MeshBuilder.CreateCylinder("thrownHammerHaft", { height: 0.85, diameter: 0.07, tessellation: 8 }, this._scene);
    haft.parent = spin; haft.material = wood; haft.position.y = -0.2; haft.isPickable = false;
    const head = MeshBuilder.CreateCylinder("thrownHammerHead", { height: 0.5, diameter: 0.27, tessellation: 12 }, this._scene);
    head.parent = spin; head.material = iron; head.rotation.z = Math.PI / 2; head.position.y = 0.24; head.isPickable = false;
    let t = 0;
    const effect: TimedEffect = {
      root,
      remaining: seconds,
      update: (dt) => {
        t += dt;
        const p = at();
        if (!p) { effect.remaining = Math.min(effect.remaining, 0); return; }
        root.position.copyFrom(p.pos);
        root.rotation.y = Math.atan2(p.dir.x, p.dir.z);
        spin.rotation.x = t * 16;
      },
      dispose: () => { wood.dispose(); iron.dispose(); },
    };
    effect.update?.(0, seconds);
    this._effects.push(effect);
  }

  spawnWalkerMarks(key: object, at: () => Vector3 | null, stacks: number): void {
    const M = WALKER_MARK;
    const old = this._walkerMarks.get(key);
    if (old) old.remaining = 0;
    const root = new TransformNode("walkerMarks", this._scene);
    const p0 = at();
    if (p0) root.position.copyFrom(p0);
    const mat = this._fxMat(M.green, M.green, 1);
    const motes: { m: Mesh; a: number; y: number; speed: number; lag: number }[] = [];
    for (let s = 0; s < stacks; s++) {
      const a = s * 2.39996, y = ((s * 0.618034) % 1) * M.height - M.height / 2, speed = M.speed * (s % 2 ? -1 : 1) * (0.8 + 0.4 * ((s * 0.381966) % 1));
      for (let k = 0; k <= M.sparks; k++) {
        const m = MeshBuilder.CreateIcoSphere("walkerMark", { radius: (k === 0 ? M.orb : M.orb * (0.55 - k * 0.15)) / 2, subdivisions: 1 }, this._scene);
        m.parent = root; m.material = mat; m.isPickable = false;
        motes.push({ m, a, y, speed, lag: k * 0.22 });
      }
    }
    let t = 0;
    const effect: TimedEffect = {
      root,
      remaining: M.seconds,
      update: (dt, remaining) => {
        t += dt;
        const p = at();
        if (!p) { effect.remaining = Math.min(effect.remaining, 0); return; }
        root.position.copyFrom(p);
        for (const o of motes) {
          const ang = o.a + (t - o.lag) * o.speed;
          o.m.position.set(Math.sin(ang) * M.radius, o.y + Math.sin(t * 3 + o.a) * 0.06, Math.cos(ang) * M.radius);
        }
        mat.alpha = remaining > M.fade ? 1 : Math.max(0, remaining / M.fade);
      },
      dispose: () => { mat.dispose(); if (this._walkerMarks.get(key) === effect) this._walkerMarks.delete(key); },
    };
    effect.update?.(0, M.seconds);
    this._effects.push(effect);
    this._walkerMarks.set(key, effect);
  }

  dispose(): void {
    this._walkerMarks.clear();
    for (const e of this._effects) {
      if (e.particles) for (const ps of e.particles) { ps.stop(); ps.dispose(false); }
      e.root.dispose();
      e.dispose?.();
    }
    this._effects.length = 0;
    for (const g of this._gearLitter) g.dispose();
    this._gearLitter.length = 0;
  }
}
