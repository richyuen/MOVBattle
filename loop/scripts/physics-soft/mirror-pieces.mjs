// Is every drawn piece of every man, in his hand or thrown from it, on the page where the worker's battle has it? Every unit type fights its like in the
// worker, six types a field, three times as fast. With every fifth frame it sends, the worker is asked besides for all it has (each drawn piece of each man:
// where, how turned, how faded, its paint), and once the page has drawn that very frame, the page is asked the same. (mirror-roster.mjs asks whether all a
// battle makes gets here; this, whether what is here looks as it does there: until 2026-12-23 a weapon that is aimed, thrown or put away in its hand was drawn
// as it was when the battle began.) The page draws each step as it comes for this (even=0): usually it draws the moments between them, mirror/playout.ts.
// About 40 s:
//   node mirror-pieces.mjs [seconds of battle]     SHARD=1/2  ONLY=id,id  FOES=id,id against these, not their own like  JOBS=6 pages at once
//                                                  RATE=3  EVERY=5 frames between looks  Q=art=none more of the address; URL=... or SNAP=1 as server.mjs
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const seconds = +(process.argv[2] ?? 14), since = Date.now(), [shard, shards] = (process.env.SHARD ?? "1/1").split("/").map(Number);
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });

/** Runs on either side: every man's drawn pieces, [man, type, name, corners, the how-manieth of that name and size he has, its world matrix, fade, paint, on what] */
const look = (worker) => {
  const g = self, dolls = g.__ragdolls, out = [], done = new Set();
  if (worker) dolls.drawPose(); // (what the worker sends is the drawn pose; it has put the battle's back by now, and so does this)
  const own = /^(hpbg|hpfill|lifeChip|lifeNock|drawBatch|shadowProxy|teamBase)/, two = (v) => Math.round((v ?? 0) * 100) / 100;
  // (a man whose time was up is off the field: gone in the worker, on the page kept out of sight till the battle is over)
  g.__simulation.units.filter((u) => !u.body.root.isDisposed() && u.body.root.isEnabled()).forEach((u, i) => {
    const all = new Set();
    const add = (n) => { if (!n || n.isDisposed() || all.has(n)) return; all.add(n); for (const c of n.getDescendants(false)) all.add(c); };
    add(u.body.root);
    for (const m of [...u.body.allMeshes, ...u.propMeshes]) add(m); // (a thing thrown away hangs on him no more)
    for (const c of u.linkedChildren) for (const n of [c.body.root, ...c.body.root.getDescendants(false)]) all.delete(n); // (his riders are men of their own)
    const nth = new Map();
    const pieces = [...all].filter((n) => n.getTotalVertices && n.getTotalVertices() > 0 && !own.test(n.name)).sort((a, b) => a.uniqueId - b.uniqueId);
    for (const p of pieces) {
      const key = `${p.name}|${p.getTotalVertices()}`, k = nth.get(key) ?? 0;
      nth.set(key, k + 1);
      if (done.has(p) || !p.isVisible || p.layerMask === 0 || p.visibility <= 0 || !p.isEnabled()) continue;
      done.add(p);
      const chain = [];
      for (let n = p; n; n = n.parent) chain.unshift(n);
      for (const n of chain) n.computeWorldMatrix(true);
      const mat = p.material, c = mat && (mat.diffuseColor ?? mat.baseColor ?? mat.albedoColor);
      out.push([i, u.definition.id, p.name, p.getTotalVertices(), k, Array.from(p.getWorldMatrix().m), two(p.visibility), mat ? [two(c?.r), two(c?.g), two(c?.b), two(mat.alpha)].join(" ") : "none",
        chain.slice(0, -1).reverse().map((n) => n.name.replace(/^(\d_[a-z_.0-9]+?_)?[a-z0-9]{4}_/, "")).slice(0, 3).join(" < ")]);
    }
  });
  if (worker) dolls.restorePose();
  return out;
};
/** Runs in the page before the game does: asks the worker as well, and compares */
const setup = ([lookSource, rate, every]) => {
  const Plain = window.Worker, told = new Map(), found = new Map();
  const tally = (window.__tally = { looks: 0, compared: 0, found });
  const look = (0, eval)(`(${lookSource})`);
  window.Worker = class extends Plain {
    constructor(at, how) {
      // Before the game's own script in the worker: with every so-manieth frame it posts, what it has
      const first = `const look = ${lookSource}; const post = self.postMessage.bind(self); let n = 0;
        self.postMessage = (m, t) => { if (m && m.type === "frame" && n++ % ${every} === 0) post({ type: "truth", t: m.worldTime, of: m.id, look: look(true) }); return post(m, t); };`;
      const blob = (s) => URL.createObjectURL(new Blob([s], { type: "text/javascript" }));
      super(blob(`import "${blob(first)}"; import "${new URL(at, location.href).href}";`), how);
      this.addEventListener("message", (e) => { if (e.data?.type === "truth") { told.clear(); told.set(e.data.t, e.data.look); } });
    }
    postMessage(m, t) {
      if (m && typeof m === "object" && "seed" in m) m = { ...m, seed: window.__seed ?? m.seed };
      super.postMessage(m, t);
      if (m?.type === "go") super.postMessage({ type: "rate", id: m.id, rate });
    }
  };
  // Once a frame is drawn, and the page has taken back all it writes on the men only to draw them
  window.__compare = () => {
    const s = window.game.mirrorStats(), there = s.mine && told.get(s.worldTime);
    if (!there) return;
    told.clear();
    const here = look(false), key = (p) => `${p[0]}|${p[2]}|${p[3]}|${p[4]}`, mine = new Map(here.map((p) => [key(p), p]));
    const say = (p, what, much) => {
      const k = `${p[1]}: ${p[2]} on ${p[8]}`, f = found.get(k) ?? { what: {}, first: s.worldTime, most: 0, which: new Set() };
      f.what[what] = (f.what[what] ?? 0) + 1; f.most = Math.max(f.most, much ?? 0); f.which.add(key(p)); found.set(k, f);
    };
    tally.looks++;
    for (const w of there) {
      const p = mine.get(key(w));
      tally.compared++;
      if (!p) { say(w, "not drawn here"); continue; }
      mine.delete(key(w));
      const far = Math.hypot(p[5][12] - w[5][12], p[5][13] - w[5][13], p[5][14] - w[5][14]);
      let turn = 0;
      for (const q of [0, 1, 2, 4, 5, 6, 8, 9, 10]) turn = Math.max(turn, Math.abs(p[5][q] - w[5][q]));
      // (the page's alone: it keeps the Puppetmaster's strings plumb as it draws them, and dresses the Void Monarch's rings as a spell)
      if (/^puppet_plumb/.test(w[8]) || w[2] === "monarchDemonRing") continue;
      if (far > 0.004) say(w, "elsewhere", far); else if (turn > 0.01) say(w, "turned otherwise", turn);
      if (p[6] !== w[6]) say(w, "faded otherwise"); else if (p[7] !== w[7]) say(w, `painted ${p[7]} for ${w[7]}`);
    }
    for (const p of mine.values()) say(p, "drawn here and gone there");
  };
};
let order = null, ids = null, looks = 0, compared = 0, least = Infinity;
const found = new Map(), notes = [];
await Promise.all(Array.from({ length: +(process.env.JOBS ?? 6) }, async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
  page.on("pageerror", (e) => console.log("page error:", e.message.slice(0, 300)));
  await page.addInitScript(setup, [look.toString(), +(process.env.RATE ?? 3), +(process.env.EVERY ?? 5)]);
  await page.goto(`${url}?mirror=1&even=0&dpr=0.3${process.env.Q ? `&${process.env.Q}` : ""}`, { waitUntil: "load", timeout: 180000 });
  await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 50, timeout: 180000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); window.__scene.onAfterRenderObservable.add(() => window.__compare()); });
  await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 100, timeout: 180000 });
  ids ??= process.env.ONLY?.split(",") ?? await page.evaluate(() => window.game.listUnitDefinitions().filter((u) => !u.hidden).map((u) => u.id));
  const fields = Math.ceil(ids.length / 6);
  order ??= Array.from({ length: fields }, (_, i) => [i, ids.filter((_, k) => k % fields === i)]).filter(([i]) => i % shards === shard - 1);
  while (order.length) {
    const [n, group] = order.shift();
    const r = await page.evaluate(async ([group, n, foes, seconds]) => {
      const g = window.game, wait = (ms) => new Promise((d) => setTimeout(d, ms)), t = window.__tally;
      g.resetBattle(); window.__seed = 1000 + n; t.looks = 0; t.compared = 0; t.found.clear();
      group.forEach((id, i) => { const z = (i - (group.length - 1) / 2) * 3.4; g.spawnUnit(id, 0, { x: -5 - 3 * (i % 2), z }); g.spawnUnit(foes ? foes[i % foes.length] : id, 1, { x: 5 + 3 * (i % 2), z: -z }); });
      const had = g.mirrorStats().frames;
      g.startBattleImmediate();
      for (let k = 0; k < 800 && !(g.mirrorStats().mine && g.mirrorStats().frames > had + 1) && !g.mirrorStats().why; k++) await wait(25);
      for (let k = 0; k < 1200 && g.mirrorStats().mine && g.mirrorStats().worldTime < seconds && !document.getElementById("resultOverlay").classList.contains("visible"); k++) await wait(25);
      const out = { mine: g.mirrorStats().mine, why: g.mirrorStats().why, looks: t.looks, compared: t.compared, found: [...t.found].map(([k, f]) => [k, { ...f, which: f.which.size }]) };
      g.stopBattle(); g.resetBattle();
      return out;
    }, [group, n, process.env.FOES?.split(",") ?? null, seconds]);
    if (!r.mine) { notes.push(`field ${n} (${group.join(" ")}): NOT THE WORKER'S: ${r.why}`); continue; }
    looks += r.looks; compared += r.compared; least = Math.min(least, r.looks);
    for (const [k, f] of r.found) {
      const had = found.get(k);
      if (!had) { found.set(k, f); continue; }
      for (const [w, c] of Object.entries(f.what)) had.what[w] = (had.what[w] ?? 0) + c;
      had.most = Math.max(had.most, f.most);
    }
  }
  await page.close();
}));
await browser.close(); close();
for (const n of notes) console.log(n);
const types = new Set();
for (const [k, f] of [...found].sort()) { types.add(k.split(":")[0]); console.log(`${k} (${f.which} pieces): ${Object.entries(f.what).map(([w, c]) => `${w} (${c})`).join(", ")}${f.most ? `, by up to ${f.most.toFixed(2)}` : ""}, first at ${f.first.toFixed(1)} s`); }
console.log(`${ids.length} unit types, ${looks} looks (${least} at least at a field), ${compared} pieces compared: ${found.size ? `${found.size} kinds of piece of ${types.size} types drawn otherwise than the battle has them` : "every one drawn as the battle has it"}   (${((Date.now() - since) / 1000).toFixed(0)} s)`);
process.exit(found.size || notes.length || least < 5 ? 1 : 0);
