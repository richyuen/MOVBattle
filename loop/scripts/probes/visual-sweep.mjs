// A pass over the whole roster for faults of the eye: a body drawn bigger than its crowd circle (two of them stand inside each other), a missile
// that is not what the hand holds, a weapon held the wrong way round.
//   node loop/scripts/probes/visual-sweep.mjs <outDir> [id,id,...]     SNAP=1 builds the working tree; PHASE=look|meet (both by default)
// -> <outDir>/report.json; idle_<id>.png and act_<id>.png (side-on, the enemy to the right: at rest, and at the first missile in flight or the
//    first blow); meet_<id>.png (two of a kind from above once they stand); look-<k>.png and meet-<k>.png sheets of them.
// Per unit: the crowd circle against the drawn body's reach ahead, behind and across (arms and what they hold left out); what the first missile
// is made of (a copy of the held thing, or the stock shape) and what the hands showed before and at the release; for two of a kind, how near
// their centres came against their drawn lengths.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { gameServer } from "../physics-soft/server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [outDir, idsArg] = process.argv.slice(2);
if (!outDir) throw new Error("usage: visual-sweep.mjs <outDir> [id,id,...]");
const out = path.resolve(outDir);
fs.mkdirSync(out, { recursive: true });
const phase = process.env.PHASE ?? "look,meet";
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 520, height: 390 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => {
  window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
  let s = 0x4d4f5642;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__reseed = (n) => { s = n; };
  // What the sweep reads from the scene
  window.__sweep = {
    scene: () => window.game.listLiveUnits()[0].body.root.getScene(),
    seen: (m) => m.layerMask !== 0 && m.isEnabled() && m.isVisible && m.getTotalVertices() > 0,
    inArm: (m, root) => { for (let n = m.parent; n && n !== root; n = n.parent) if (/hand|elbow|shoulder|arm/i.test(n.name)) return true; return false; },
    inHand: (m, root) => { for (let n = m.parent; n && n !== root; n = n.parent) if (/hand/i.test(n.name)) return true; return false; },
    corners: (m) => { m.computeWorldMatrix(true); return m.getBoundingInfo().boundingBox.vectorsWorld; },
    // The drawn body about the unit's own facing: metres ahead, behind, across and up (arms and what they hold left out)
    foot: (unit) => {
      const S = window.__sweep, root = unit.body.root, yaw = root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
      let ahead = 0, behind = 0, across = 0, top = 0, all = 0;
      for (const m of root.getChildMeshes(false)) {
        if (!S.seen(m)) continue;
        const cs = S.corners(m); let lo = 1e9, hi = -1e9; for (const c of cs) { lo = Math.min(lo, c.y); hi = Math.max(hi, c.y); }
        if (hi - lo < 0.05 && lo < 0.1) continue;
        const arm = S.inArm(m, root);
        for (const c of cs) {
          const dx = c.x - unit.position.x, dz = c.z - unit.position.z, f = dx * fx + dz * fz, r = Math.abs(dx * fz - dz * fx);
          all = Math.max(all, Math.hypot(dx, dz));
          if (arm) continue;
          ahead = Math.max(ahead, f); behind = Math.max(behind, -f); across = Math.max(across, r); top = Math.max(top, c.y);
        }
      }
      return { ahead, behind, across, top, all };
    },
    // What the hands show: each seen mesh under a hand, with its longest side
    hands: (unit) => {
      const S = window.__sweep, root = unit.body.root, rows = [];
      for (const m of root.getChildMeshes(false)) {
        if (!S.seen(m) || !S.inHand(m, root)) continue;
        const e = m.getBoundingInfo().boundingBox.extendSizeWorld; m.computeWorldMatrix(true);
        rows.push({ name: m.name, at: m.parent?.name ?? "", long: +(2 * Math.max(e.x, e.y, e.z)).toFixed(2), thrown: !!m.metadata?.thrown });
      }
      return rows.sort((a, b) => b.long - a.long).slice(0, 6);
    },
    missiles: () => window.__sweep.scene().rootNodes.filter((n) => n.name === "proj" && !n.isDisposed()),
    missile: (p) => {
      const S = window.__sweep, kids = p.getDescendants(false), names = [...new Set(kids.map((k) => k.name))];
      let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], seen = 0;
      for (const m of p.getChildMeshes(false)) {
        if (!S.seen(m)) continue; seen++;
        for (const c of S.corners(m)) { lo = [Math.min(lo[0], c.x), Math.min(lo[1], c.y), Math.min(lo[2], c.z)]; hi = [Math.max(hi[0], c.x), Math.max(hi[1], c.y), Math.max(hi[2], c.z)]; }
      }
      return { names: names.slice(0, 8), held: names.some((n) => /_thrown$|_piece$|design_thrown/.test(n)), stock: names.some((n) => !/_thrown$|_piece$|design_thrown|Spin$|^wing$/.test(n)) && !names.every((n) => /_thrown|_piece|design_thrown/.test(n)), seen, long: seen ? +Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]).toFixed(2) : 0 };
    },
    prime: (list) => list.filter((u) => !u.linkedParent),
  };
});
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${url}?art=wood&physics=full&ui=plain&polish=0`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.evaluate(async () => {
  await window.artReady; window.game.skipTitleIntro(); window.advanceTime(50); document.body.classList.add("capture-mode");
  for (const id of ["hud", "unitPanel", "controls-help", "touchCameraControls", "titleIntro"]) { const e = document.getElementById(id); if (e) e.style.display = "none"; }
});
const defs = await page.evaluate(() => window.game.listUnitDefinitions().map((u) => ({ id: u.id, name: u.displayName, hidden: u.hidden, archetype: u.archetype })));
const ids = idsArg ? idsArg.split(",").filter(Boolean) : defs.map((d) => d.id).filter((id) => !/^custom\.(super_peasant|dark_peasant)$/.test(id));
const reportFile = path.join(out, "report.json");
const report = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, "utf8")) : {};
const save = () => fs.writeFileSync(reportFile, JSON.stringify(report, null, 1));
const shot = async (name) => { await page.evaluate(() => window.game.renderWhenReady()); await page.screenshot({ path: path.join(out, name) }); };
const FOE = "medieval.knight";
const t0 = Date.now();

if (phase.includes("look")) for (const id of ids) {
  try {
    // At rest, the enemy's side to the right
    const rest = await page.evaluate(([u]) => {
      const g = window.game, S = window.__sweep;
      g.resetBattle(); g.resetClock?.(); window.__reseed(0x5eed); g.spawnUnit(u, 0, { x: 0, z: 0 }); window.advanceTime(600);
      const live = g.listLiveUnits(), me = S.prime(live)[0], f = S.foot(me);
      const size = Math.max(f.top, 2 * f.all, 1.6);
      g.frameCamera({ x: me.position.x, y: f.top * 0.5, z: me.position.z }, Math.max(3.2, size * 1.35), -Math.PI / 2, 1.38);
      return { radius: +me.collisionBodyRadius.toFixed(2), foot: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, +v.toFixed(2)])), hands: S.hands(me), linked: live.length - 1, size };
    }, [id]);
    await shot(`idle_${id}.png`);
    // In a fight: the first missile in flight, or the first blow
    const act = await page.evaluate(([u, foe, size]) => {
      const g = window.game, S = window.__sweep;
      g.resetBattle(); g.resetClock?.(); window.__reseed(0x5eed); g.clearHitLog?.();
      g.spawnUnit(u, 0, { x: -5, z: 0 }); for (const z of [-1.2, 0, 1.2]) g.spawnUnit(foe, 1, { x: 5, z });
      const me = S.prime(g.listLiveUnits().filter((x) => x.team === 0))[0];
      g.startBattleImmediate();
      let res = { what: "nothing", t: 0 }, proj = null, hit = null;
      for (let t = 50; t <= 12000; t += 50) {
        window.advanceTime(50);
        proj = S.missiles()[0] ?? null;
        if (proj) { res = { what: "missile", t, handsAt: S.hands(me), missile: S.missile(proj) }; window.advanceTime(100); if (!proj.isDisposed()) res.missile = S.missile(proj); break; }
        hit = g.getHitLog().find((h) => h.attackerTeam === 0 || h.attackerUnit === u);
        if (hit) { res = { what: "blow", t }; break; }
        if (me.isDead) { res = { what: "died", t }; break; }
      }
      const foes = g.listLiveUnits().filter((x) => x.team === 1), near = foes.sort((a, b) => Math.abs(a.position.x - me.position.x) - Math.abs(b.position.x - me.position.x))[0];
      const other = proj && !proj.isDisposed() ? proj.position : near ? near.position : me.position;
      const far = res.what === "missile" ? Math.min(Math.abs(other.x - me.position.x), 5) : Math.abs(other.x - me.position.x);
      const mid = { x: me.position.x + Math.sign(other.x - me.position.x || 1) * far * 0.5, y: Math.max(0.9, size * 0.3), z: me.position.z };
      g.frameCamera(mid, Math.max(3.6, size * 1.2 + far * 0.75), -Math.PI / 2, 1.38);
      res.abilities = [...new Set((g.getAbilityLog?.() ?? []).filter((a) => a.unit === u || a.unitId === u || a.team === 0).map((a) => a.kind ?? a.type ?? a.ability))].slice(0, 6);
      return res;
    }, [id, FOE, rest.size]);
    await shot(`act_${id}.png`);
    report[id] = { ...(report[id] ?? {}), rest, act };
    const f = rest.foot;
    console.log(`${id}: circle ${rest.radius}, drawn ahead ${f.ahead} behind ${f.behind} across ${f.across}; ${act.what} at ${act.t} ms${act.missile ? ` (${act.missile.held ? "held copy" : "stock"} ${act.missile.long} m: ${act.missile.names.slice(0, 4).join(",")})` : ""}  [${((Date.now() - t0) / 1000).toFixed(0)} s]`);
  } catch (e) { console.log(`${id}: FAILED ${e.message.split("\n")[0]}`); report[id] = { ...(report[id] ?? {}), error: e.message.split("\n")[0] }; }
  save();
}

if (phase.includes("meet")) for (const id of ids) {
  try {
    const r = await page.evaluate(([u]) => {
      const g = window.game, S = window.__sweep;
      g.resetBattle(); g.resetClock?.(); window.__reseed(0x5eed);
      g.spawnUnit(u, 0, { x: -7, z: 0 }); g.spawnUnit(u, 1, { x: 7, z: 0 });
      const [a, b] = [0, 1].map((t) => S.prime(g.listLiveUnits().filter((x) => x.team === t))[0]);
      window.advanceTime(300);
      const fa = S.foot(a), fb = S.foot(b);
      g.startBattleImmediate();
      let min = 1e9, at = 0, still = 0, t = 0;
      for (t = 100; t <= 14000; t += 100) {
        window.advanceTime(100);
        if (a.isDead || b.isDead) break;
        const d = Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);
        if (d < min - 0.02) { min = d; at = t; still = 0; } else still += 100;
        if (still >= 1200 && t > 2500) break;
      }
      const dNow = Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);
      const mid = { x: (a.position.x + b.position.x) / 2, y: 0.5, z: (a.position.z + b.position.z) / 2 };
      g.frameCamera(mid, Math.max(4, dNow * 0.8 + 1.5 * (fa.ahead + fa.behind)), -Math.PI / 2, 0.42);
      return { min: +min.toFixed(2), at, now: +dNow.toFixed(2), t, dead: a.isDead || b.isDead, circles: +(a.collisionBodyRadius + b.collisionBodyRadius).toFixed(2), bodies: +(fa.ahead + fb.ahead).toFixed(2), wide: +(fa.across + fb.across).toFixed(2) };
    }, [id]);
    await shot(`meet_${id}.png`);
    report[id] = { ...(report[id] ?? {}), meet: r };
    console.log(`${id}: nearest ${r.min} m at ${r.at} ms (now ${r.now}); circles ${r.circles}, drawn noses ${r.bodies}, into each other ${(r.bodies - r.min).toFixed(2)}  [${((Date.now() - t0) / 1000).toFixed(0)} s]`);
  } catch (e) { console.log(`${id}: FAILED ${e.message.split("\n")[0]}`); }
  save();
}

// The sheets: ten units a page, named
const name = Object.fromEntries(defs.map((d) => [d.id, d.name]));
const sheet = async (file, cells, cols, w) => {
  const p = await browser.newPage({ viewport: { width: cols * w + 20, height: 800 } });
  const html = `<body style="margin:8px;background:#222;font:13px sans-serif;color:#fff"><div style="display:grid;grid-template-columns:repeat(${cols},${w}px);gap:4px">${cells.map((c) => `<div><div style="height:16px;overflow:hidden">${c.label}</div><img src="file:///${path.join(out, c.img).replace(/\\/g, "/")}" width="${w}"></div>`).join("")}</div></body>`;
  const tmp = path.join(out, "_sheet.html"); fs.writeFileSync(tmp, html);
  await p.goto(`file:///${tmp.replace(/\\/g, "/")}`); await p.waitForLoadState("load");
  await p.screenshot({ path: path.join(out, file), fullPage: true }); await p.close(); fs.rmSync(tmp);
};
const have = (f) => fs.existsSync(path.join(out, f));
if (phase.includes("look")) {
  const list = ids.filter((id) => have(`idle_${id}.png`) && have(`act_${id}.png`));
  for (let k = 0; k * 10 < list.length; k++) {
    const cells = list.slice(k * 10, k * 10 + 10).flatMap((id) => [{ label: `${name[id] ?? id} (${id}) at rest`, img: `idle_${id}.png` }, { label: `${report[id]?.act?.what ?? ""}${report[id]?.act?.missile ? (report[id].act.missile.held ? ": held copy" : ": stock") : ""}`, img: `act_${id}.png` }]);
    await sheet(`look-${String(k + 1).padStart(2, "0")}.png`, cells, 4, 390);
  }
}
if (phase.includes("meet")) {
  const list = ids.filter((id) => have(`meet_${id}.png`) && (report[id]?.meet?.min ?? 99) < (report[id]?.meet?.circles ?? 0) + 3);
  for (let k = 0; k * 20 < list.length; k++) {
    const cells = list.slice(k * 20, k * 20 + 20).map((id) => ({ label: `${name[id] ?? id}: in ${((report[id]?.meet?.bodies ?? 0) - (report[id]?.meet?.min ?? 0)).toFixed(1)} m`, img: `meet_${id}.png` }));
    await sheet(`meet-${String(k + 1).padStart(2, "0")}.png`, cells, 5, 312);
  }
}
await browser.close(); close();
