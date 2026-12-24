// The battle off the main thread, everything that is not a unit: missiles, arrows left standing in bodies, effects and their
// particles, made by the battle while it runs. unitMirror.ts draws the units from node lists both sides build alike; these things are made
// by the battle alone, in the worker, so the page cannot build them itself. The worker sends each one as it first stands at a frame (its
// geometry and material once, a particle system as Babylon serializes it) and after that, every frame, its transform; and its end.
// A copy of a man's piece (his spear let fly, his shield let go) is sent as that, and drawn with the page's own piece's shape and paint: sent like
// the rest it came plain, since the grain of its wood is written at its corners for paints that only the page has (render/wood.ts).
//
// What is sent to the page is read from the worker's scene, never set on it: the battle in the worker is the battle without the mirror.
// Ids are small slot numbers each side keeps in the same order (they travel in Float32 frames).
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  AbstractMesh, DynamicTexture, InstancedMesh, Material, Mesh, ParticleSystem, Quaternion, RawTexture, Texture, TransformNode, Vector3, VertexBuffer, VertexData,
  type Node, type Scene,
} from "@babylonjs/core";
import { between, nodeKey, type UnitChange } from "./unitMirror";

/** A node's place in the unit mirror's lists, for a missile stuck in a man or an effect hung on his hand */
export type UnitRef = (node: Node) => [number, number] | null;
type Parent = { g: number } | { u: [number, number] } | null;

/** Per node a frame: slot, position (3), rotation (4; w NaN for Euler angles), scaling (3), flags, visibility */
const PER_NODE = 13;
/** Per material a frame: slot, alpha, diffuse (3), emissive (3) */
const PER_MAT = 8;
/** Per particle system a frame: slot, started, emit rate, emitter position (3; NaN when it rides a node) */
const PER_PS = 6;
const ENABLED = 1, VISIBLE = 2;

/** `piece`: the man's piece it is a copy of; `wears`: its paint when last looked at */
interface Tracked { slot: number; node: TransformNode; parent: Parent; mat: number; piece: Mesh | null; wears: Material | null }

const KINDS = [VertexBuffer.PositionKind, VertexBuffer.NormalKind, VertexBuffer.UVKind, VertexBuffer.ColorKind];

/** Worker side: watches the scene for what the battle makes and packs it for the page */
export class SceneMirrorSource {
  private _on = false;
  /** Above 0 while a unit is being built (its nodes are the unit mirror's) */
  suspended = 0;
  private _born: TransformNode[] = [];
  private _live = new Map<TransformNode, Tracked>();
  private _geo = new Map<object, number>();
  private _mat = new Map<Material, number>();
  private _matList: Material[] = [];
  /** The paints the page takes off its own men's pieces */
  private _own = new Map<Material, number>();
  private _tex = new Map<object, number>();
  private _ps = new Map<ParticleSystem, number>();
  private _slot = 0;
  private _warned = new Set<string>();
  private _events: any[] = [];
  private _transfer: Transferable[] = [];

  constructor(private _scene: Scene, private _unitRef: UnitRef, private _unitPaint: (ref: [number, number]) => Material | null, private _unitChanges: () => UnitChange[]) {
    const born = (n: Node): void => { if (this._on && this.suspended === 0 && n instanceof TransformNode) this._born.push(n); };
    // Taken as it is made: Babylon tells its observers of a new mesh only later, when it may no longer be known whose it is (suspended) and
    // what hangs on it has been sent
    const add = _scene.addMesh.bind(_scene);
    _scene.addMesh = (mesh, recursive) => { add(mesh, recursive); born(mesh); };
    _scene.onNewTransformNodeAddedObservable.add(born);
    // Particle systems that were there before the battle are not the battle's
    for (const ps of _scene.particleSystems) this._ps.set(ps as ParticleSystem, -1);
  }

  /** The battle is over here: nothing more is sent, and nothing of it is kept */
  stop(): void {
    this._on = false;
    this._forget();
    this._events = [];
    this._transfer = [];
  }

  private _forget(): void {
    this._born.length = 0;
    this._live.clear();
    // (the page drops all it built at a battle's start, so each battle sends its own copies)
    this._geo.clear(); this._mat.clear(); this._matList = []; this._own.clear(); this._tex.clear();
    for (const ps of this._ps.keys()) this._ps.set(ps, -1);
  }

  /** The battle starts: what is made from now on is sent */
  start(): void {
    this._on = true;
    this._forget();
    this._events.push({ k: "clear" });
    for (const ps of this._scene.particleSystems) if (!this._ps.has(ps as ParticleSystem)) this._ps.set(ps as ParticleSystem, -1);
  }

  private _warn(what: string): void {
    if (this._warned.has(what)) return;
    this._warned.add(what);
    this._events.push({ k: "warn", what });
  }

  private _parentOf(node: TransformNode): Parent | undefined {
    const p = node.parent;
    if (!p) return null;
    const t = this._live.get(p as TransformNode);
    if (t) return { g: t.slot };
    const u = this._unitRef(p);
    if (u) return { u };
    return undefined;
  }

  private _texture(tex: any): number | null {
    if (!tex) return null;
    const had = this._tex.get(tex);
    if (had !== undefined) return had;
    const slot = this._slot++;
    this._tex.set(tex, slot);
    if (tex instanceof DynamicTexture) {
      try {
        const ctx = tex.getContext(), size = { width: ctx.canvas.width, height: ctx.canvas.height };
        const data = ctx.getImageData(0, 0, size.width, size.height).data;
        const copy = new Uint8Array(data);
        if (copy.length === 0 || !copy.some((v) => v !== 0)) this._warn(`texture ${tex.name} is empty`);
        this._events.push({ k: "tex", slot, name: tex.name, w: size.width, h: size.height, data: copy, hasAlpha: tex.hasAlpha });
        this._transfer.push(copy.buffer);
      } catch (err) { this._warn(`texture ${tex.name}: ${String(err)}`); this._events.push({ k: "tex", slot, name: tex.name }); }
    } else if (tex instanceof Texture && tex.url) this._events.push({ k: "tex", slot, name: tex.name, url: tex.url, hasAlpha: tex.hasAlpha });
    else { this._warn(`texture ${tex.name} (${tex.getClassName?.()})`); this._events.push({ k: "tex", slot, name: tex.name }); }
    return slot;
  }

  private _material(mat: Material | null): number {
    if (!mat) return -1;
    const had = this._mat.get(mat);
    if (had !== undefined) return had;
    const slot = this._slot++;
    this._mat.set(mat, slot);
    this._matList.push(mat);
    // Textures go by slot (a dynamic texture's pixels cannot be serialized here): each is taken off the material's JSON and sent by itself
    const slots: Record<string, number> = {};
    const m = mat as any;
    const keep: [string, unknown][] = [];
    for (const key of ["diffuseTexture", "emissiveTexture", "opacityTexture", "ambientTexture", "specularTexture", "bumpTexture", "baseTexture", "emissiveTexture", "albedoTexture"]) {
      const tex = m[key];
      if (!tex) continue;
      const s = this._texture(tex);
      if (s !== null) slots[key] = s;
      keep.push([key, tex]);
    }
    let json: any = null;
    try {
      // serialize() would serialize the textures too: they are left out of the copy, not off the material
      const own = DynamicTexture.prototype.serialize;
      (DynamicTexture.prototype as any).serialize = () => null;
      try { json = mat.serialize(); } finally { (DynamicTexture.prototype as any).serialize = own; }
      for (const [key] of keep) delete json[key];
    } catch (err) { this._warn(`material ${mat.name} (${mat.getClassName()}): ${String(err)}`); }
    this._events.push({ k: "mat", slot, json, tex: slots });
    return slot;
  }

  /** The man's piece whose shape a mesh shares: it is a copy of it */
  private _pieceOf(mesh: Mesh): Mesh | null {
    return mesh.geometry?.meshes.find((m) => m !== mesh && this._unitRef(m)) ?? null;
  }

  /** Its paint: that of the piece it is a copy of, where it still wears that */
  private _paint(mesh: Mesh, piece: Mesh | null): number {
    const mat = mesh.material, of = piece && this._unitRef(piece);
    if (!mat || !of || this._unitPaint(of) !== mat) return this._material(mat);
    let slot = this._own.get(mat);
    if (slot === undefined) { this._own.set(mat, (slot = this._slot++)); this._events.push({ k: "mat", slot, of }); }
    return slot;
  }

  private _geometry(mesh: Mesh, piece: Mesh | null): number {
    const geo = mesh.geometry;
    if (!geo) return -1;
    const had = this._geo.get(geo);
    if (had !== undefined) return had;
    const slot = this._slot++;
    this._geo.set(geo, slot);
    if (piece) { this._events.push({ k: "geo", slot, of: this._unitRef(piece) }); return slot; }
    const data: Record<string, Float32Array> = {};
    for (const kind of KINDS) {
      const v = mesh.getVerticesData(kind, true, true);
      if (v) { const f = new Float32Array(v); data[kind] = f; this._transfer.push(f.buffer); }
    }
    const ind = mesh.getIndices(true, true);
    const indices = ind ? new Uint32Array(ind) : null;
    if (indices) this._transfer.push(indices.buffer);
    this._events.push({ k: "geo", slot, data, indices });
    return slot;
  }

  /** Sends a newly made node (its parent first, if that is new too). Returns false when it cannot be placed on the page */
  private _send(node: TransformNode, pending: Set<TransformNode>): boolean {
    if (this._live.has(node)) return true;
    if (node.isDisposed() || this._unitRef(node)) return false;
    const p = node.parent as TransformNode | null;
    if (p && pending.has(p)) { pending.delete(p); this._send(p, pending); }
    const parent = this._parentOf(node);
    if (parent === undefined) { this._warn(`parent of ${node.name}: ${p?.name} is neither a unit's nor the battle's`); return false; }
    const slot = this._slot++;
    let info: any = { k: "node", slot, name: node.name, parent };
    let mat = -1, piece: Mesh | null = null;
    if (node instanceof InstancedMesh) {
      const src = node.sourceMesh;
      if (!this._live.has(src)) { if (!this._send(src, pending)) { this._warn(`instance ${node.name} of an unsent mesh`); return false; } }
      info = { ...info, kind: "inst", source: this._live.get(src)!.slot };
    } else if (node instanceof Mesh) {
      piece = this._pieceOf(node);
      mat = this._paint(node, piece);
      info = { ...info, kind: "mesh", geo: this._geometry(node, piece), mat, group: node.renderingGroupId, billboard: node.billboardMode, layer: node.layerMask, vertexAlpha: node.hasVertexAlpha, sideOrientation: node.sideOrientation, glows: this._scene.getGlowLayerByName("glow")?.hasMesh(node) ?? true };
      if (node.hasThinInstances) this._warn(`thin instances on ${node.name}`);
    } else info = { ...info, kind: "node", billboard: node.billboardMode };
    this._live.set(node, { slot, node, parent, mat, piece, wears: node instanceof Mesh ? node.material : null });
    this._events.push(info);
    return true;
  }

  /** At a frame: the births, ends and changes since the last, and every live thing's state */
  collect(): { events: any[]; transfer: Transferable[]; nodes: Float32Array; mats: Float32Array; ps: Float32Array } {
    if (this._on) {
      const pending = new Set(this._born);
      this._born.length = 0;
      for (const n of [...pending]) { if (pending.has(n)) { pending.delete(n); this._send(n, pending); } }
      for (const [node, t] of this._live) {
        if (node.isDisposed()) { this._events.push({ k: "gone", slot: t.slot }); this._live.delete(node); continue; }
        const parent = this._parentOf(node);
        if (parent !== undefined && JSON.stringify(parent) !== JSON.stringify(t.parent)) { t.parent = parent; this._events.push({ k: "parent", slot: t.slot, parent }); }
        if (node instanceof Mesh && !(node instanceof InstancedMesh) && node.material !== t.wears) {
          t.wears = node.material;
          const mat = this._paint(node, t.piece);
          if (mat !== t.mat) { t.mat = mat; this._events.push({ k: "setmat", slot: t.slot, mat }); }
        }
      }
      // A unit's own piece hung elsewhere or painted over by the battle
      for (const c of this._unitChanges()) {
        if (c.parent !== undefined) {
          const p = c.parent, t = p && this._live.get(p as TransformNode), u = p && this._unitRef(p);
          if (p && !t && !u) { this._warn(`a unit's piece hung on ${p.name}`); continue; }
          this._events.push({ k: "unitparent", ref: c.ref, parent: t ? { g: t.slot } : u ? { u } : null });
        } else this._events.push(c.own ? { k: "unitmat", ref: c.ref, own: true } : { k: "unitmat", ref: c.ref, mat: this._material(c.material ?? null) });
      }
      for (const ps of this._scene.particleSystems as ParticleSystem[]) {
        if (this._ps.has(ps)) continue;
        // A trail whose missile is already gone (it hit between frames) is a dying trail: not sent
        if ((ps.emitter as any)?.isDisposed?.()) { this._ps.set(ps, -1); continue; }
        const slot = this._slot++;
        this._ps.set(ps, slot);
        let json: any = null;
        try { json = ps.serialize(false); delete json.textureName; delete json.emitterId; } catch (err) { this._warn(`particles ${ps.name}: ${String(err)}`); }
        const em = ps.emitter as any;
        const emitter: Parent | "point" = em instanceof Vector3 || !em ? "point" : (this._live.has(em) ? { g: this._live.get(em)!.slot } : (this._unitRef(em) ? { u: this._unitRef(em)! } : null));
        if (emitter === null) this._warn(`particles ${ps.name} on ${em?.name}`);
        this._events.push({ k: "ps", slot, json, tex: this._texture(ps.particleTexture), emitter });
      }
      for (const [ps, slot] of this._ps) if (slot >= 0 && !this._scene.particleSystems.includes(ps)) { this._events.push({ k: "psgone", slot }); this._ps.delete(ps); }
    }
    const nodes = new Float32Array(this._live.size * PER_NODE);
    let o = 0;
    for (const t of this._live.values()) {
      const n = t.node, p = n.position, q = n.rotationQuaternion, r = n.rotation, s = n.scaling;
      nodes[o++] = t.slot;
      nodes[o++] = p.x; nodes[o++] = p.y; nodes[o++] = p.z;
      if (q) { nodes[o++] = q.x; nodes[o++] = q.y; nodes[o++] = q.z; nodes[o++] = q.w; } else { nodes[o++] = r.x; nodes[o++] = r.y; nodes[o++] = r.z; nodes[o++] = NaN; }
      nodes[o++] = s.x; nodes[o++] = s.y; nodes[o++] = s.z;
      const mesh = n instanceof AbstractMesh ? n : null;
      nodes[o++] = (n.isEnabled(false) ? ENABLED : 0) | (!mesh || mesh.isVisible ? VISIBLE : 0);
      nodes[o++] = mesh ? mesh.visibility : 1;
    }
    const used = this._matList.filter((m) => !m.isFrozen);
    const mats = new Float32Array(used.length * PER_MAT);
    o = 0;
    for (const m of used) {
      const a = m as any, d = a.diffuseColor ?? a.baseColor ?? a.albedoColor, e = a.emissiveColor;
      mats[o++] = this._mat.get(m)!; mats[o++] = m.alpha;
      mats[o++] = d?.r ?? NaN; mats[o++] = d?.g ?? NaN; mats[o++] = d?.b ?? NaN;
      mats[o++] = e?.r ?? NaN; mats[o++] = e?.g ?? NaN; mats[o++] = e?.b ?? NaN;
    }
    const live = [...this._ps].filter(([, s]) => s >= 0);
    const ps = new Float32Array(live.length * PER_PS);
    o = 0;
    for (const [sys, slot] of live) {
      const em = sys.emitter as any;
      ps[o++] = slot; ps[o++] = sys.isStarted() ? 1 : 0; ps[o++] = sys.emitRate;
      if (em instanceof Vector3) { ps[o++] = em.x; ps[o++] = em.y; ps[o++] = em.z; } else { ps[o++] = NaN; ps[o++] = NaN; ps[o++] = NaN; }
    }
    const events = this._events, transfer = this._transfer;
    this._events = [];
    this._transfer = [];
    transfer.push(nodes.buffer, mats.buffer, ps.buffer);
    return { events, transfer, nodes, mats, ps };
  }
}

/** Page side: builds what the worker sends and moves it frame by frame */
export class SceneMirrorSink {
  private _nodes = new Map<number, TransformNode>();
  private _geo = new Map<number, VertexData>();
  private _mat = new Map<number, Material>();
  /** The men's pieces whose shape is taken, and the paints of theirs */
  private _like = new Map<number, Mesh>();
  private _theirs = new Map<number, Material>();
  private _tex = new Map<number, Texture | null>();
  private _ps = new Map<number, ParticleSystem>();
  private _worn = new Map<Mesh, Material | null>();
  private _hung = new Map<TransformNode, Node | null>();
  /** What was built and ended, for the checks */
  counts = { nodes: 0, meshes: 0, ps: 0, gone: 0, warnings: [] as string[] };

  constructor(private _scene: Scene, private _unitNode: (ref: [number, number]) => TransformNode | null) {}

  private _parent(p: Parent): TransformNode | null {
    if (!p) return null;
    if ("g" in p) return this._nodes.get(p.g) ?? null;
    return this._unitNode(p.u);
  }

  private _paint(slot: number): Material | null {
    return this._mat.get(slot) ?? this._theirs.get(slot) ?? null;
  }

  /** Takes everything off the page (a new battle, or the battle reset) */
  clear(): void {
    // The units' own paint and places first: what was swapped in is about to go
    for (const [mesh, worn] of this._worn) if (!mesh.isDisposed()) mesh.material = worn;
    for (const [node, parent] of this._hung) if (!node.isDisposed()) node.parent = parent;
    this._worn.clear(); this._hung.clear();
    for (const ps of this._ps.values()) ps.dispose(false);
    for (const n of this._nodes.values()) if (!n.isDisposed()) n.dispose(false, false);
    for (const m of this._mat.values()) m.dispose(false, false);
    for (const t of this._tex.values()) t?.dispose();
    this._nodes.clear(); this._geo.clear(); this._mat.clear(); this._like.clear(); this._theirs.clear(); this._tex.clear(); this._ps.clear();
  }

  events(list: any[]): void {
    for (const e of list) {
      try { this._event(e); } catch (err) { this.counts.warnings.push(`${e.k}: ${String(err)}`); }
    }
  }

  private _event(e: any): void {
    const scene = this._scene;
    switch (e.k) {
      case "clear": this.clear(); break;
      case "warn": this.counts.warnings.push(e.what); console.warn("scene mirror:", e.what); break;
      case "tex": {
        let tex: Texture | null = null;
        if (e.data) { tex = RawTexture.CreateRGBATexture(e.data, e.w, e.h, scene, false, false); tex.hasAlpha = e.hasAlpha; }
        else if (e.url) { tex = new Texture(e.url, scene); tex.hasAlpha = e.hasAlpha; }
        if (tex) tex.name = e.name;
        this._tex.set(e.slot, tex);
        break;
      }
      case "geo": {
        if (e.of) { const piece = this._unitNode(e.of); if (piece instanceof Mesh) this._like.set(e.slot, piece); break; }
        const vd = new VertexData();
        vd.positions = e.data[VertexBuffer.PositionKind] ?? null;
        vd.normals = e.data[VertexBuffer.NormalKind] ?? null;
        vd.uvs = e.data[VertexBuffer.UVKind] ?? null;
        vd.colors = e.data[VertexBuffer.ColorKind] ?? null;
        vd.indices = e.indices;
        this._geo.set(e.slot, vd);
        break;
      }
      case "mat": {
        if (e.of) { const piece = this._unitNode(e.of); if (piece instanceof Mesh && piece.material) this._theirs.set(e.slot, piece.material); break; }
        const mat = e.json ? Material.Parse(e.json, scene, "") : null;
        if (mat) for (const [key, slot] of Object.entries(e.tex as Record<string, number>)) (mat as any)[key] = this._tex.get(slot) ?? null;
        if (mat) this._mat.set(e.slot, mat);
        break;
      }
      case "node": {
        let node: TransformNode;
        if (e.kind === "inst") {
          const src = this._nodes.get(e.source) as Mesh | undefined;
          if (!src) return;
          node = src.createInstance(e.name);
        } else if (e.kind === "mesh") {
          const mesh = new Mesh(e.name, scene);
          const vd = this._geo.get(e.geo), like = this._like.get(e.geo);
          if (vd) vd.applyToMesh(mesh, false);
          else if (like?.geometry) { mesh.isUnIndexed = like.isUnIndexed; like.geometry.applyToMesh(mesh); }
          mesh.material = this._paint(e.mat);
          mesh.renderingGroupId = e.group;
          mesh.billboardMode = e.billboard;
          mesh.layerMask = e.layer;
          mesh.hasVertexAlpha = e.vertexAlpha;
          mesh.sideOrientation = e.sideOrientation;
          mesh.isPickable = false;
          if (e.glows === false) scene.getGlowLayerByName("glow")?.addExcludedMesh(mesh);
          node = mesh;
          this.counts.meshes++;
        } else { node = new TransformNode(e.name, scene); node.billboardMode = e.billboard; }
        node.parent = this._parent(e.parent);
        this._nodes.set(e.slot, node);
        this.counts.nodes++;
        break;
      }
      case "gone": { const n = this._nodes.get(e.slot); if (n && !n.isDisposed()) n.dispose(true, false); this._nodes.delete(e.slot); this.counts.gone++; break; }
      case "parent": { const n = this._nodes.get(e.slot); if (n) n.parent = this._parent(e.parent); break; }
      case "setmat": { const n = this._nodes.get(e.slot); if (n instanceof Mesh) n.material = this._paint(e.mat); break; }
      case "unitparent": {
        const n = this._unitNode(e.ref);
        if (!n || n.isDisposed()) return;
        if (!this._hung.has(n)) this._hung.set(n, n.parent);
        n.parent = this._parent(e.parent);
        break;
      }
      case "unitmat": {
        const n = this._unitNode(e.ref);
        if (!(n instanceof Mesh) || n.isDisposed()) return;
        if (!this._worn.has(n)) this._worn.set(n, n.material);
        n.material = e.own ? this._worn.get(n)! : e.mat < 0 ? null : this._paint(e.mat) ?? n.material;
        break;
      }
      case "ps": {
        if (!e.json) return;
        const ps = ParticleSystem.Parse(e.json, scene, "", true);
        ps.particleTexture = e.tex !== null ? this._tex.get(e.tex) ?? null : null;
        ps.emitter = e.emitter === "point" ? Vector3.Zero() : (this._parent(e.emitter) as AbstractMesh | null) ?? Vector3.Zero();
        this._ps.set(e.slot, ps);
        this.counts.ps++;
        break;
      }
      case "psgone": { const ps = this._ps.get(e.slot); if (ps) { ps.stop(); ps.dispose(false); } this._ps.delete(e.slot); break; }
    }
  }

  /** Everything's place, paint and flow this frame */
  frame(nodes: Float32Array, mats: Float32Array, ps: Float32Array): void {
    this.place(nodes);
    for (let o = 0; o < mats.length; o += PER_MAT) {
      const m = this._mat.get(mats[o]) as any;
      if (!m) continue;
      if (m.alpha !== mats[o + 1]) m.alpha = mats[o + 1];
      const d = m.diffuseColor ?? m.baseColor ?? m.albedoColor, e = m.emissiveColor;
      if (d && !Number.isNaN(mats[o + 2])) d.copyFromFloats(mats[o + 2], mats[o + 3], mats[o + 4]);
      if (e && !Number.isNaN(mats[o + 5])) e.copyFromFloats(mats[o + 5], mats[o + 6], mats[o + 7]);
    }
    for (let o = 0; o < ps.length; o += PER_PS) {
      const sys = this._ps.get(ps[o]);
      if (!sys) continue;
      const started = ps[o + 1] === 1;
      if (started && !sys.isStarted()) sys.start(); else if (!started && sys.isStarted()) sys.stop();
      sys.emitRate = ps[o + 2];
      if (!Number.isNaN(ps[o + 3]) && sys.emitter instanceof Vector3) sys.emitter.copyFromFloats(ps[o + 3], ps[o + 4], ps[o + 5]);
    }
  }

  /** Where everything stands in a frame, or `k` of the way from there to its place in the `next` (as UnitMirror.apply); `held`: what that one hangs elsewhere */
  place(nodes: Float32Array, next: Float32Array | null = null, k = 0, leap = 0, held: ReadonlySet<number> | null = null): void {
    const on = this._on;
    let to = 0;
    for (let o = 0; o < nodes.length; o += PER_NODE) {
      const slot = nodes[o], n = this._nodes.get(slot);
      if (!n) continue;
      // (sent in the order they were made on either)
      if (next) while (to < next.length && next[to] < slot) to += PER_NODE;
      if (next && next[to] === slot && !held?.has(slot) && between(nodes, o + 1, next, to + 1, k, leap, on)) this._write(n, on, 0);
      else this._write(n, nodes, o + 1);
    }
  }

  private _on = new Float32Array(PER_NODE - 1);

  private _write(n: TransformNode, from: Float32Array, o: number): void {
    n.position.copyFromFloats(from[o], from[o + 1], from[o + 2]);
    const w = from[o + 6];
    if (Number.isNaN(w)) { n.rotationQuaternion = null; n.rotation.copyFromFloats(from[o + 3], from[o + 4], from[o + 5]); }
    else if (n.rotationQuaternion) n.rotationQuaternion.copyFromFloats(from[o + 3], from[o + 4], from[o + 5], w);
    else n.rotationQuaternion = new Quaternion(from[o + 3], from[o + 4], from[o + 5], w);
    n.scaling.copyFromFloats(from[o + 7], from[o + 8], from[o + 9]);
    const flags = from[o + 10], enabled = (flags & ENABLED) !== 0;
    if (n.isEnabled(false) !== enabled) n.setEnabled(enabled);
    if (n instanceof AbstractMesh) {
      const visible = (flags & VISIBLE) !== 0;
      if (n.isVisible !== visible) n.isVisible = visible;
      if (n.visibility !== from[o + 11]) n.visibility = from[o + 11];
    }
  }
}

/** What a frame hangs elsewhere: the nodes of the men, and of all else. Their places in it are from there, so they keep to the frame before till it comes */
export function hungBy(events: any[]): { units: Set<number>; scene: Set<number> } {
  const units = new Set<number>(), scene = new Set<number>();
  for (const e of events) if (e.k === "unitparent") units.add(nodeKey(e.ref)); else if (e.k === "parent") scene.add(e.slot);
  return { units, scene };
}
