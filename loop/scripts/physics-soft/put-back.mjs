// Stop and Play again put everyone back where he was set down: is each the very man who went in, in every piece of his body and in all he keeps in mind
// (web/src/units/asPlaced.ts)? Every unit type fights twice, six types a field against the same six, called off in the thick of it and then fought to its
// end, and is compared as the battle begins and as he is put back, in the same breath, so that nothing may differ at all. Only who rides with him is built
// anew, and is held to the same men in the same places. Says too how much each battle had changed on them: a check of battles that change nothing is none.
//   node put-back.mjs [seconds before Stop] [seconds to the end]     WORKER=1 the worker's battles, not the page's own; ONLY=id,id  JOBS=8 pages at once
//                                                                    FOES=id,id  against these, not their own like (other abilities come of it)
//                                                                    ALL=1 every difference; Q=art=none  more of the address; URL=... or SNAP=1 as server.mjs
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const spans = [+(process.argv[2] ?? 5), +(process.argv[3] ?? 20)], worker = process.env.WORKER === "1", since = Date.now();
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });

const helpers = () => {
  // The worker's battles eight times as fast
  const Plain = window.Worker;
  window.Worker = class extends Plain { postMessage(m, t) { super.postMessage(m, t); if (m?.type === "go") super.postMessage({ type: "rate", id: m.id, rate: 8 }); } };
  const bare = (name) => String(name).replace(/^(\d_[a-z_.0-9]+?_)?[a-z0-9]{4}_/, "");
  const say = (v, deep, seen) => {
    if (v === null || typeof v !== "object") return typeof v === "function" ? "a function" : String(v);
    if (v.definition && v.body) return `the man ${v.definition.id}${window.game.listLiveUnits().includes(v) ? "" : ", GONE"}`;
    if (typeof v.getClassName === "function") {
      const name = v.getClassName();
      if (v.asArray || v.m) return `${name} ${[...(v.m ?? v.asArray())].join(" ")}`;
      return `${name} ${bare(v.name)}${v.isDisposed?.() ? ", DISPOSED" : ""}`;
    }
    if (ArrayBuffer.isView(v)) return `[${[...v].join(" ")}]`;
    if (seen.has(v)) return "(again)";
    seen.add(v);
    if (!deep) return "...";
    const on = (x) => say(x, deep - 1, seen);
    if (v instanceof WeakMap || v instanceof WeakSet) return "a weak map";
    if (v instanceof Map) return `map {${[...v].map(([a, b]) => `${on(a)}: ${on(b)}`).join(", ")}}`;
    if (v instanceof Set) return `set {${[...v].map(on).join(", ")}}`;
    if (Array.isArray(v)) return `[${v.map(on).join(", ")}]`;
    // (a crew's men are new ones, with numbers of their own)
    return `{${Object.keys(v).filter((k) => v[k] !== undefined && k !== "runtimeUnitId").map((k) => `${k}: ${on(v[k])}`).join(", ")}}`;
  };
  const one = (v) => say(v, 6, new Set());
  /** All there is to see of a man and in him: a line for each piece, each paint, each value */
  window.__man = (u) => {
    const out = {}, times = {}, crew = new Set(u.linkedChildren.map((c) => c.body.root));
    const pieces = (n) => [n, ...n.getChildren((c) => !crew.has(c)).flatMap(pieces)];
    for (const n of pieces(u.body.root)) {
      if (!n.position || /^(hpbg|hpfill|lifeChip|lifeNock)$/.test(n.name)) continue; // (the page's own)
      const at = `${bare(n.parent?.name ?? "")} > ${bare(n.name)}`, key = `piece ${at} ${(times[at] = (times[at] ?? 0) + 1)}`;
      out[key] = [n.isEnabled(false) ? "on" : "off", `at ${one(n.position)}`, `turned ${one(n.rotationQuaternion ?? n.rotation)}`, `scaled ${one(n.scaling)}`].join("; ");
      // (what Babylon last worked out for it, read as it lies: its absolutePosition would work it out afresh, and hide a difference)
      out[`kept of ${key}`] = `at ${one(n._absolutePosition)} scaled ${one(n.absoluteScaling)}`;
      if (!n.getTotalVertices) continue;
      out[`${key}, drawn`] = `${n.isVisible ? "seen" : "unseen"} ${n.visibility} in ${bare(n.material?.name ?? "no paint")}, group ${n.renderingGroupId}${n.layerMask === 0 ? ", on no layer" : ""}`;
      const m = n.material;
      if (m) out[`paint ${bare(m.name)}`] = `${one(m.baseColor ?? m.albedoColor ?? m.diffuseColor)} lit ${one(m.emissiveColor)} alpha ${m.alpha}`;
    }
    for (const [whose, o] of [["", u], ["animator.", u.animator]]) for (const k of Object.keys(o)) {
      // (his health bar is the page's own; his crew and the safe they carry are built anew, and he looks for the safe again)
      if (["_linkedChildren", "_safeCarry", "body", "healthBarMesh", "healthBarBg", "healthBarWidth"].includes(k) || (whose === "" && k === "animator")) continue;
      if (o[k] !== undefined) out[`value ${whose}${k}`] = say(o[k], 6, new Set([u, u.animator, u.body]));
    }
    out.crew = u.linkedChildren.map((c) => `${c.definition.id} ${c.linkedRoleLabel} ${c.linkedRelation} at ${one(c.position)}`).join(", ");
    return out;
  };
  window.__unlike = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]);
};

let order = null, types = 0;
const did = { changed: 0, fallen: 0, swept: 0, flying: 0 };
const abilities = new Map(), found = [];
await Promise.all(Array.from({ length: +(process.env.JOBS ?? 8) }, async () => {
  const page = await browser.newPage({ viewport: { width: 480, height: 300 } });
  page.on("pageerror", (e) => { found.push(["(the page)", "an error", "", e.message]); });
  await page.addInitScript(helpers);
  await page.goto(`${url}?mirror=${worker ? 1 : 0}&dpr=0.5${process.env.Q ? `&${process.env.Q}` : ""}`, { waitUntil: "load", timeout: 180000 });
  await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 50, timeout: 180000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  if (worker) await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 100, timeout: 180000 });
  const ids = process.env.ONLY?.split(",") ?? await page.evaluate(() => window.game.listUnitDefinitions().filter((u) => !u.hidden).map((u) => u.id));
  const fields = Math.ceil(ids.length / 6);
  order ??= Array.from({ length: fields }, (_, i) => ids.filter((_, k) => k % fields === i));
  while (order.length) {
    const group = order.shift();
    const r = await page.evaluate(async ([group, worker, spans, foes]) => {
      const g = window.game, wait = (ms) => new Promise((done) => setTimeout(done, ms)), found = [], log = [];
      const did = { changed: 0, fallen: 0, swept: 0, flying: 0 };
      g.resetBattle();
      group.forEach((id, i) => { const z = (i - (group.length - 1) / 2) * 3.4; g.spawnUnit(id, 0, { x: -5 - 3 * (i % 2), z }); g.spawnUnit(foes ? foes[i % foes.length] : id, 1, { x: 5 + 3 * (i % 2), z: -z }); });
      await wait(400);
      const men = () => g.listLiveUnits().filter((u) => !u.linkedParent), first = men();
      for (const [i, seconds] of spans.entries()) {
        g.clearAbilityLog();
        const was = first.map(window.__man);
        g.startBattleImmediate();
        if (worker) {
          for (let k = 0; k < 100 && !(g.mirrorStats().mine && g.mirrorStats().worldTime > 0.5); k++) await wait(100);
          if (!g.mirrorStats().mine) found.push(["(the field)", "not the worker's battle", "", g.mirrorStats().why]);
          await wait((seconds * 1000) / 8);
        } else window.advanceTime(seconds * 1000);
        first.forEach((u, k) => {
          if (u.isDead) did.fallen++;
          else if (u.position.y > 0.5) did.flying++;
          if (u.isDead && u.body.root.getChildMeshes(false).every((m) => !m.isVisible || !m.isEnabled() || m.layerMask === 0)) did.swept++;
          did.changed += window.__unlike(was[k], window.__man(u)).filter((q) => q.startsWith("piece") && !/ > \w*(hip|torso|neck|Shoulder|Elbow|Hip|Knee|Hand)\b/i.test(q)).length;
        });
        log.push(...g.getAbilityLog().map((e) => e.kind));
        const over = document.getElementById("resultOverlay").classList.contains("visible");
        if (over) g.playAgain(); else g.stopBattle();
        const now = men();
        if (now.length !== first.length || now.some((u, k) => u !== first[k])) { found.push(["(the field)", "other men", `${first.length}`, `${now.length}`]); break; }
        first.forEach((u, k) => { const is = window.__man(u); for (const q of window.__unlike(was[k], is)) found.push([`${u.definition.id}, ${over ? "Play again" : "Stop"} ${i + 1}`, q, was[k][q] ?? "(not there)", is[q] ?? "(gone)"]); });
      }
      return { found, log, did };
    }, [group, worker, spans, process.env.FOES?.split(",") ?? null]);
    types += group.length; found.push(...r.found);
    for (const k of Object.keys(did)) did[k] += r.did[k];
    for (const kind of r.log) abilities.set(kind, (abilities.get(kind) ?? 0) + 1);
  }
  await page.close();
}));

const kinds = new Map();
for (const [who, what, a, b] of found) { const kind = what.replace(/ \d+(?=(, drawn)?$)/, ""); if (!kinds.has(kind)) kinds.set(kind, []); kinds.get(kind).push([who, a, b]); }
const short = (s) => (process.env.ALL ? s : s.slice(0, 220));
for (const [kind, l] of [...kinds].sort((a, b) => b[1].length - a[1].length).slice(0, process.env.ALL ? Infinity : 25)) {
  console.log(`${kind}   ${l.length} times: ${[...new Set(l.map(([who]) => who.split(",")[0]))].slice(0, process.env.ALL ? 200 : 6).join(" ")}`);
  for (const [who, a, b] of process.env.ALL ? l : l.slice(0, 1)) console.log(`     ${who}\n       went in   ${short(a)}\n       came back ${short(b)}`);
}
console.log(`what the battles did: ${did.fallen} men down for good, ${did.swept} of them swept off the field, ${did.flying} in the air, ${did.changed} pieces of men shifted, hidden or gone, ${abilities.size} kinds of ability (${[...abilities].sort((a, b) => b[1] - a[1]).slice(0, process.env.ALL ? 500 : 12).map(([k, n]) => `${k} ${n}`).join(", ")})`);
console.log(`${types} unit types, two battles each ${worker ? "in the worker" : "on the page"}: ${found.length ? `${found.length} things put back otherwise than they went in, of ${kinds.size} kinds` : "every man put back as he went in"}   (${((Date.now() - since) / 1000).toFixed(0)} s)`);
await browser.close(); close();
process.exit(found.length ? 1 : 0);
