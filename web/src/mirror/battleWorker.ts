// The battle's worker (main.ts "The worker's battle"; see unitMirror.ts). It runs the whole game, headless, on a stand-in for the page: the battle
// code barely touches the page, and main.ts's page work (buttons, overlays) is done here on stand-in elements that keep what is set on them
// and do nothing. The page sends its query and, as a battle starts, what stands on the field; the worker steps the battle and sends each unit's nodes back.
/* eslint-disable @typescript-eslint/no-explicit-any */

/** An element (or anything the page would give) that accepts any use: reads give another stand-in, writes are kept, calls do nothing */
function standIn(): any {
  const kept = new Map<PropertyKey, unknown>();
  return new Proxy(function () { /* a stand-in */ }, {
    get(_t, key) {
      if (kept.has(key)) return kept.get(key);
      if (key === Symbol.toPrimitive) return () => "";
      if (key === Symbol.iterator) return function* () { /* nothing */ };
      if (typeof key === "symbol" || key === "then") return undefined;
      if (key === "length" || key === "width" || key === "height" || key === "clientWidth" || key === "clientHeight") return 0;
      const v = standIn();
      kept.set(key, v);
      return v;
    },
    set(_t, key, value) { kept.set(key, value); return true; },
    apply() { return standIn(); },
    construct() { return standIn(); },
    has() { return true; },
  });
}

function installPage(query: string): void {
  const g = self as any;
  const memory = new Map<string, string>();
  g.window = self;
  g.document = standIn();
  // Canvases are real ones, off screen: the battle paints its own textures (a puff's soft disc), and their pixels are sent to the page
  g.document.createElement = (tag: string) => (tag === "canvas" ? new OffscreenCanvas(1, 1) : standIn());
  g.localStorage = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, String(v)), removeItem: (k: string) => void memory.delete(k), clear: () => memory.clear() };
  g.innerWidth = 1280; g.innerHeight = 720; g.devicePixelRatio = 1;
  g.getComputedStyle = () => standIn();
  g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  for (const name of ["HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "HTMLCanvasElement", "HTMLButtonElement", "Element"]) g[name] ??= class { };
  const real = self.location;
  Object.defineProperty(self, "location", { configurable: true, value: { href: real.href, origin: real.origin, protocol: real.protocol, host: real.host, hostname: real.hostname, port: real.port, pathname: real.pathname, search: `?${query}`, hash: "" } });
}

let game: any = null;
const queued: MessageEvent[] = [];

async function handle(e: MessageEvent): Promise<void> {
  const msg = e.data;
  if (msg.type === "init") {
    installPage(msg.query);
    (self as any).postMessage({ type: "error", message: "progress: page stand-in installed" });
    await import("../main");
    (self as any).postMessage({ type: "error", message: "progress: game loaded" });
    game = (self as any).game;
    await (self as any).artReady;
    (self as any).postMessage({ type: "ready" });
    for (const q of queued.splice(0)) await handle(q);
    return;
  }
  if (!game) { queued.push(e); return; }
  if (msg.type === "battle" || msg.type === "go" || msg.type === "stop" || msg.type === "rate" || msg.type === "pause" || msg.type === "manual") (self as any).mirrorMessage(msg);
  else if (msg.type === "check") {
    // A regression scenario run here, as the page would run it: the same battle, if the worker plays the game's battle
    const r = game.runScenarioCheck(msg.name);
    (self as any).postMessage({ type: "checked", id: msg.id, passed: r?.passed ?? null, failures: r?.failures ?? [], units: JSON.stringify(r?.state?.units ?? null) });
  } else if (msg.type === "return") {
    (self as any).mirrorReturn?.(msg.frame, msg.id, msg.ahead);
  }
}

self.onmessage = (e: MessageEvent) => {
  const t0 = performance.now();
  void e.data;
  const t1 = performance.now();
  (self as any).dataMs = ((self as any).dataMs ?? 0) + t1 - t0;
  (self as any).msgN = ((self as any).msgN ?? 0) + 1;
  queueMicrotask(() => { (self as any).msgMs = ((self as any).msgMs ?? 0) + performance.now() - t0; });
  handle(e).catch((err) => (self as any).postMessage({ type: "fatal", message: `${e.data?.type}: ${err?.stack ?? String(err)}` }));
};
self.addEventListener("error", (e) => (self as any).postMessage({ type: "fatal", message: `uncaught: ${(e as ErrorEvent).message}` }));
self.addEventListener("unhandledrejection", (e) => (self as any).postMessage({ type: "error", message: `unhandled: ${(e as PromiseRejectionEvent).reason?.stack ?? String((e as PromiseRejectionEvent).reason)}` }));
