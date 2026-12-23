// A relief map held against what the battle knows of it, and pictured beside the older look, in about a minute for each map.
//   node loop/scripts/relief-check.mjs --maps bridge,hill [--url http://127.0.0.1:6103/MOVBattle/] [--out output/relief] [--no-pictures]
// (without --url it builds web/ as it is now and serves that itself)
//
// What it asks of each map:
//   layout     zones, colliders, hazards and heights are those the old look has on the same ground
//   ground     everywhere a man can be set down has ground under him that can be clicked, at the height he is drawn at; and where he can walk between the
//              zones something is drawn at his feet (water he wades in will do). Only where the old look has ground: some zones reach out over the sea
//   hazards    where the battle drowns or drops a man, no ground is drawn (`deepest`: how far in from the hazard's edge dry ground still shows)
//   colliders  each has something drawn on it at a man's height; one outside the drawn ground is only listed
//   loose      things at a man's height on the zones where no collider is, which men walk through: listed for you to judge
//   levels     every man an author placed on this map stands on drawn ground (the level's own stair or hill counts), and none in a hazard
//   clicks     rays through the screen from five views meet the ground at its drawn height (one that slips through a gap puts its man metres off)
//   cost       meshes and triangles against the budget, the time to put the map up, the shader programs it adds to the opening map's
// Pictures, in <out>: <map>_old_over, _over, _wide, _near, _low, _fight .jpg and <map>_sheet.jpg, all of them on one sheet, the old look first; and
// <map>_<level>.jpg for each level fought there, as a player finds it, with <map>_levels.jpg, all of those on one.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback; };
const maps = opt("--maps", "").split(",").map((s) => s.trim()).filter(Boolean), pictures = !args.includes("--no-pictures");
if (!maps.length) throw new Error("--maps a,b required");
const out = path.resolve(opt("--out", "output/relief")), web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "web");
fs.mkdirSync(out, { recursive: true });
const BUDGET = { meshes: 80, triangles: 600_000 }, MAP_IDS = { tribal_hills: "sandbox.tribal" }, idOf = (map) => MAP_IDS[map] ?? `map.${map}`;

/** The levels fought on each map, read from the campaign's own files */
const levels = {};
for (const file of fs.readdirSync(path.join(web, "src/campaign/stages"))) {
  const text = fs.readFileSync(path.join(web, "src/campaign/stages", file), "utf8");
  for (const [, id, map] of text.matchAll(/id: "([a-z_]+\.[a-z0-9_]+)",[\s\S]*?mapId: "([a-z_0-9.]+)"/g)) (levels[map] ??= []).push(id);
}

async function served(url) {
  if (url) return { url, close() {} };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "relief-check-")), vite = path.join(web, "node_modules/vite/bin/vite.js");
  execSync(`"${process.execPath}" "${vite}" build --outDir "${dir}" --emptyOutDir --logLevel error`, { cwd: web, stdio: "inherit" });
  const answers = async (u) => { try { return (await fetch(u)).ok; } catch { return false; } };
  let port = 5800 + (process.pid % 150);
  while (await answers(`http://127.0.0.1:${port}/MOVBattle/`)) port++;
  const server = spawn(process.execPath, [vite, "preview", "--outDir", dir, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: web, stdio: "ignore" });
  const own = `http://127.0.0.1:${port}/MOVBattle/`;
  const close = () => { try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" }); } catch { /* gone */ } fs.rmSync(dir, { recursive: true, force: true }); };
  for (let i = 0; i < 200; i++) { if (await answers(own)) return { url: own, close }; await new Promise((r) => setTimeout(r, 250)); }
  close();
  throw new Error("the build did not answer");
}

/** (in every page) What is drawn there, and the heights of all of it that can be clicked, straight over a place */
function tools() {
  window.__world = (m) => { const p = m.getVerticesData("position"), w = m.computeWorldMatrix(true).m; return (v) => { const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2]; return [x * w[0] + y * w[4] + z * w[8] + w[12], x * w[1] + y * w[5] + z * w[9] + w[13], x * w[2] + y * w[6] + z * w[10] + w[14]]; }; };
  window.__drawn = () => window.__scene.meshes.filter((m) => m.isVisible && m.isEnabled() && m.layerMask !== 0 && !m.metadata?.runtimeUnit && m.getTotalIndices());
  window.__ground = (all, solid) => {
    const B = 2, N = 130, grid = Array.from({ length: N * N }, () => []), cell = (v) => Math.floor(v / B + N / 2);
    for (const m of window.__drawn()) {
      if (!all && !m.isPickable) continue;
      if (solid && (m.visibility < 1 || m.material?.needAlphaBlendingForMesh?.(m))) continue;
      const at = window.__world(m), ix = m.getIndices();
      for (let i = 0; i < ix.length; i += 3) {
        const a = at(ix[i]), b = at(ix[i + 1]), c = at(ix[i + 2]);
        if (Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) < 1e-7) continue;
        const q0 = Math.max(0, cell(Math.min(a[0], b[0], c[0]))), q1 = Math.min(N - 1, cell(Math.max(a[0], b[0], c[0]))), r0 = Math.max(0, cell(Math.min(a[2], b[2], c[2]))), r1 = Math.min(N - 1, cell(Math.max(a[2], b[2], c[2])));
        for (let q = q0; q <= q1; q++) for (let r = r0; r <= r1; r++) grid[r * N + q].push([a, b, c]);
      }
    }
    return (x, z) => {
      const ys = [];
      for (const [a, b, c] of grid[cell(z) * N + cell(x)] ?? []) {
        const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]), u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) ys.push(u * a[1] + v * b[1] + (1 - u - v) * c[1]);
      }
      return ys;
    };
  };
  /** The spots asked about, half a metre apart: the zones and 3 m past them on every side */
  window.__spots = (l) => {
    const zones = l.placementZones.length ? l.placementZones : l.zones, C = 0.5, x0 = Math.min(...zones.map((q) => q.x - q.w / 2)) - 3, x1 = Math.max(...zones.map((q) => q.x + q.w / 2)) + 3, z0 = Math.min(...zones.map((q) => q.z - q.d / 2)) - 3, z1 = Math.max(...zones.map((q) => q.z + q.d / 2)) + 3;
    return { C, W: Math.ceil((x1 - x0) / C), D: Math.ceil((z1 - z0) / C), spot: (i, j) => [x0 + (i + 0.5) * C + 0.013, z0 + (j + 0.5) * C + 0.017] };
  };
}
/** (in the old look's page) Where its ground lies, spot by spot: some zones reach far past every ground there is */
function oldGround() {
  const g = window.game, l = g.describeMapLayout(), zones = l.placementZones.length ? l.placementZones : l.zones, { W, D, spot } = window.__spots(l);
  const lies = (over, near) => { let text = "", n = 0, of = 0; for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const [x, z] = spot(i, j), y = near ? g.groundHeight(x, z) : 0, on = over(x, z).some((h) => !near || Math.abs(h - y) < 0.35); text += on ? 1 : 0; if (zones.some((q) => Math.abs(x - q.x) <= q.w / 2 && Math.abs(z - q.z) <= q.d / 2)) { of++; n += on ? 1 : 0; } } return { text, share: n / of }; };
  // (a builder that lays a floor of its own over the one that can be clicked, as Spooky 2's does, leaves next to nothing to click on: then what it draws at a man's feet, if it is no haze)
  const clicked = lies(window.__ground());
  return clicked.share > 0.15 ? clicked.text : lies(window.__ground(true, true), true).text;
}

/** (in the page) The map's drawn ground, asked point by point, and what stands about on it; `old` is where the old look's lies. Kept on the window for the questions after it */
function survey(old) {
  const g = window.game, s = window.__scene, l = g.describeMapLayout(), zones = l.placementZones.length ? l.placementZones : l.zones;
  const over = window.__ground(), world = window.__world, drawn = window.__drawn();
  const land = (window.__land = (x, z) => { const y = g.groundHeight(x, z); return over(x, z).some((h) => Math.abs(h - y) < 0.3); });
  // (a sliver along a coast or a seam between two boards is no hole: a spot lacks ground when none is drawn a step to any side of it either)
  const hole = (window.__hole = (x, z) => !land(x, z) && ![0, 1, 2, 3, 4, 5, 6, 7].some((a) => land(x + Math.cos(a * Math.PI / 4) * 0.6, z + Math.sin(a * Math.PI / 4) * 0.6)));
  // (what is only walked through may be water he wades in: anything drawn at his feet, or a little over them)
  const every = window.__ground(true), nothing = (x, z) => { const y = g.groundHeight(x, z); return hole(x, z) && !every(x, z).some((h) => h > y - 0.3 && h < y + 0.8); };
  const within = (o, x, z, pad = 0) => ("radius" in o ? Math.hypot(x - o.x, z - o.z) <= o.radius + pad : Math.abs(x - o.x) <= o.halfX + pad && Math.abs(z - o.z) <= o.halfZ + pad);
  const zone = (x, z) => zones.some((q) => Math.abs(x - q.x) <= q.w / 2 && Math.abs(z - q.z) <= q.d / 2);
  // heaps of spots, for the report: where, and how much
  const heaps = (spots, area, reach = 3) => { const all = []; for (const [x, z] of spots) { const h = all.find((q) => Math.hypot(q.x / q.n - x, q.z / q.n - z) < reach); if (h) { h.x += x; h.z += z; h.n++; } else all.push({ x, z, n: 1 }); } return all.sort((a, b) => b.n - a.n).slice(0, 8).map((q) => `(${(q.x / q.n).toFixed(1)}, ${(q.z / q.n).toFixed(1)}) ${(q.n * area).toFixed(1)} m2`); };
  // ---- the ground under everyone: the zones, and all that can be walked to from them without leaving their bounds by more than 3 m
  const { C, W, D, spot } = window.__spots(l), open = new Uint8Array(W * D), seen = new Uint8Array(W * D), queue = [];
  let legal = 0; const bareZone = [], bareWalk = [], wet = {};
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const [x, z] = spot(i, j), k = j * W + i, h = l.hazards.find((o) => within(o, x, z));
    if (h) { if (land(x, z)) { let deep = 0; while (deep < 6 && ![0, 1, 2, 3, 4, 5, 6, 7].some((a) => { const px = x + Math.cos(a * Math.PI / 4) * (deep + 0.1), pz = z + Math.sin(a * Math.PI / 4) * (deep + 0.1); return !l.hazards.some((o) => within(o, px, pz)); })) deep += 0.1; const w = (wet[h.kind] ??= { n: 0, deepest: 0, at: null }); w.n++; if (deep > w.deepest) { w.deepest = +deep.toFixed(1); w.at = [+x.toFixed(1), +z.toFixed(1)]; } } continue; }
    if (l.obstacles.some((o) => within(o, x, z))) continue;
    if (old[k] !== "1") continue;
    open[k] = 1;
    if (zone(x, z)) { legal++; seen[k] = 1; queue.push(k); if (hole(x, z)) bareZone.push([x, z]); }
  }
  while (queue.length) { const k = queue.pop(), i = k % W, j = (k - i) / W; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const q = b * W + a; if (a < 0 || b < 0 || a >= W || b >= D || seen[q] || !open[q]) continue; seen[q] = 1; queue.push(q); const [x, z] = spot(a, b); if (!zone(x, z) && nothing(x, z)) bareWalk.push([x, z]); } }
  // ---- what is drawn at a man's height
  const F = 0.25, FW = 720, FD = 560, low = new Uint8Array(FW * FD), things = {};
  for (const m of drawn) {
    if (!m.material || /grass|blade|flower|guide|zone|placement|border/i.test(m.name) || m.hasThinInstances) continue;
    const at = world(m), ix = m.getIndices();
    for (let i = 0; i < ix.length; i += 3) {
      const a = at(ix[i]), b = at(ix[i + 1]), c = at(ix[i + 2]), long = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])), n = Math.min(60, Math.ceil(long / 0.22));
      if (Math.min(a[0], b[0], c[0]) > 88 || Math.max(a[0], b[0], c[0]) < -88 || Math.min(a[2], b[2], c[2]) > 68 || Math.max(a[2], b[2], c[2]) < -68) continue;
      for (let q = 0; q <= n; q++) for (let r = 0; r <= n - q; r++) {
        const u = q / n, v = r / n, x = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v, z = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v;
        const I = Math.floor(x / F + FW / 2), J = Math.floor(z / F + FD / 2); if (I < 0 || J < 0 || I >= FW || J >= FD || low[J * FW + I]) continue;
        const h = y - g.groundHeight(x, z); if (h < 0.45 || h > 1.9) continue;
        // (the side of a ledge is not a thing: the ground just beyond it stands as high)
        const ledge = [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([p, o]) => g.groundHeight(x + p, z + o) > y - 0.15);
        low[J * FW + I] = ledge ? 2 : 1; if (!ledge) things[m.name] = (things[m.name] ?? 0) + 1;
      }
    }
  }
  const lowAt = (x, z) => low[Math.floor(z / F + FD / 2) * FW + Math.floor(x / F + FW / 2)], bare = [], far = [];
  for (const o of l.obstacles) {
    const R = "radius" in o ? o.radius : Math.max(o.halfX, o.halfZ); let any = false, ground = false;
    for (let x = o.x - R; x <= o.x + R + 1e-6; x += F) for (let z = o.z - R; z <= o.z + R + 1e-6; z += F) if (within(o, x, z, 0.12)) { any ||= !!lowAt(x, z); ground ||= land(x, z); }
    if (!any && l.obstacles.some((q) => q !== o && within(q, o.x, o.z) && (q.radius ?? Math.max(q.halfX, q.halfZ)) > R)) continue;
    if (!any) (ground ? bare : far).push([o.x, o.z, o.radius ?? `${o.halfX}x${o.halfZ}`]);
  }
  // (where the old look had ground: a zone may reach out over the sea, where the ships are)
  const [ox, oz] = spot(0, 0), known = (x, z) => old[Math.round((z - oz) / C) * W + Math.round((x - ox) / C)] === "1", loose = [];
  for (let J = 0; J < FD; J++) for (let I = 0; I < FW; I++) { if (low[J * FW + I] !== 1) continue; const x = (I + 0.5 - FW / 2) * F, z = (J + 0.5 - FD / 2) * F; if (zone(x, z) && !l.obstacles.some((o) => within(o, x, z, 0.35)) && !l.hazards.some((o) => within(o, x, z)) && known(x, z)) loose.push([x, z]); }
  return { layout: l, legal, bareZone: [bareZone.length, heaps(bareZone, C * C)], bareWalk: [bareWalk.length, heaps(bareWalk, C * C)], wet: Object.fromEntries(Object.entries(wet).map(([k, w]) => [k, { m2: w.n * C * C, deepest: w.deepest, at: w.at }])), obstacles: l.obstacles.length, bare, far, loose: [+(loose.length * F * F).toFixed(1), heaps(loose, F * F, 2.5)], things: Object.entries(things).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, k]) => `${n} ${k}`) };
}

/** (in the page) Rays through the screen as clicks cast them, from one view: how many meet the ground at another height than it is drawn at there */
async function clicks(view) {
  const s = window.__scene, c = s.activeCamera, g = window.game;
  if (view) { const [x, z, r, a, b] = view; c.target.set(x, g.groundHeight(x, z), z); c.radius = r; c.alpha = a; c.beta = b; for (; c.beta > 0.3; c.beta -= 0.05) { const e = [x + r * Math.cos(a) * Math.sin(c.beta), c.target.y + r * Math.cos(c.beta), z + r * Math.sin(a) * Math.sin(c.beta)]; if (e[1] > g.groundHeight(e[0], e[2]) + 2) break; } }
  await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
  const l = g.describeMapLayout(), zones = l.placementZones.length ? l.placementZones : l.zones, ok = (m) => m.isPickable && m.isVisible && m.isEnabled() && !m.metadata?.runtimeUnit, eye = c.globalPosition;
  let n = 0, through = 0, worst = 0, at = null;
  for (let x = 14; x < 1280; x += 43) for (let y = 14; y < 720; y += 37) {
    const p = s.pick(x, y, ok); if (!p?.hit) continue;
    const q = p.pickedPoint; if (!zones.some((o) => Math.abs(q.x - o.x) < o.w / 2 && Math.abs(q.z - o.z) < o.d / 2)) continue;
    n++;
    const off = g.groundHeight(q.x, q.z) - q.y; if (off < 0.25) continue; // (what stands over the ground, a wall's top or a deck's rail, is met first and rightly)
    // (how far it has run under drawn ground: none, if it met the side of a ledge or of the whole board from outside)
    const d = q.subtract(eye).normalize(); let t = 0; while (t < 40) { const x = q.x - d.x * (t + 0.1), z = q.z - d.z * (t + 0.1); if (q.y - d.y * (t + 0.1) > g.groundHeight(x, z) || !window.__land(x, z)) break; t += 0.1; }
    const far = t * Math.hypot(d.x, d.z); if (far < 0.35) continue; through++; if (far > worst) { worst = far; at = `${p.pickedMesh.name} at (${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)})`; }
  }
  return { n, through, worst, at };
}
const VIEWS = [null, [0, 0, 60, -Math.PI / 2 + 0.7, 0.95], [16, 0, 34, -Math.PI / 2 - 0.9, 1.2], [-16, 4, 30, 0.4, 1.3], [0, 10, 46, Math.PI / 2 + 0.4, 1.15]];

/** (in the page) The levels fought on this map: every man on drawn ground? */
function menOf(ids) {
  return ids.map((id) => {
    const g = window.game, r = g.checkStage(id.split(".")[0], id), men = g.listLiveUnits().map((u) => [u.definition.id, +u.position.x.toFixed(1), +u.position.z.toFixed(1)]);
    let off = men.filter(([, x, z]) => window.__hole(x, z));
    // (a level may stand a stair or a hill of its own on the map, and its men on that: campaign/stagePresentation.ts)
    if (off.length) { const all = window.__ground(true); off = off.filter(([, x, z]) => { const y = g.groundHeight(x, z); return !all(x, z).some((h) => Math.abs(h - y) < 0.35); }); }
    return { id, error: r.error, men: men.length, off, drowning: g.countUnitsInHazards(1) };
  });
}

const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe", { url, close } = await served(opt("--url", ""));
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chrome) ? chrome : undefined, args: (process.env.GL ?? "--use-gl=angle --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist").split(" ") });
const errors = {};
let doing = "";
async function open(query) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(90_000);
  page.on("pageerror", (e) => (errors[doing] ??= []).push(e.message.slice(0, 300)));
  await page.addInitScript(tools);
  await page.goto(`${url}?${query}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 50 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  await page.waitForFunction(() => window.__scene.isReady(), undefined, { polling: 50 });
  return page;
}
const stands = async (page) => { await page.waitForFunction(() => window.__scene.isReady(), undefined, { polling: 50 }).catch(() => console.log("   (never quite ready)")); await page.waitForTimeout(500); };
const bare = (page) => page.evaluate(() => { for (const e of document.querySelectorAll("body > *")) if (e.id !== "renderCanvas" && !e.contains(document.getElementById("renderCanvas"))) e.style.setProperty("visibility", "hidden", "important"); });
const lens = (page, eye, at) => page.evaluate(([[x, y, z], [tx, ty, tz]]) => { const c = window.__scene.activeCamera, dx = x - tx, dy = y - ty, dz = z - tz, r = Math.hypot(dx, dy, dz); c.lowerRadiusLimit = 0.5; c.upperRadiusLimit = 400; c.lowerBetaLimit = 0.01; c.upperBetaLimit = 3.1; c.target.set(tx, ty, tz); c.radius = r; c.beta = Math.acos(dy / r); c.alpha = Math.atan2(dz, dx); }, [eye, at]);
/** Two small armies at the fronts of the zones nearest the middle; returns where the low lens stands and looks, clear of every collider */
const muster = (page) => page.evaluate(() => {
  const g = window.game, l = g.describeMapLayout(), zones = l.placementZones.length ? l.placementZones : l.zones, inner = (q) => (q.team ? q.x - q.w / 2 : -(q.x + q.w / 2)), held = (x, z, m) => [...l.obstacles, ...l.hazards].some((o) => ("radius" in o ? Math.hypot(x - o.x, z - o.z) < o.radius + m : Math.abs(x - o.x) < o.halfX + m && Math.abs(z - o.z) < o.halfZ + m));
  const wall = (x, z, m) => l.obstacles.some((o) => ("radius" in o ? Math.hypot(x - o.x, z - o.z) < o.radius + m : Math.abs(x - o.x) < o.halfX + m && Math.abs(z - o.z) < o.halfZ + m)), mid = {};
  for (const team of [0, 1]) {
    const q = zones.filter((o) => o.team === team).sort((a, b) => inner(a) - inner(b))[0], s = team ? 1 : -1, front = q.x - s * (q.w / 2), z = Math.max(q.z - q.d / 2 + 6, Math.min(q.z + q.d / 2 - 6, 1));
    const row = (u, x, n, gap, dz = 0) => { for (let i = 0; i < n; i++) { const px = front + s * x, pz = z + dz + (i - (n - 1) / 2) * gap; if (Math.abs(px - q.x) < q.w / 2 && !held(px, pz, 0.7)) g.spawnUnit(u, team, { x: px, z: pz }); } };
    row("tribal.clubber", 2, 5, 2.2); row("tribal.protector", 3.6, 3, 3.1, 1); row("medieval.knight", 5.2, 4, 2.6); row("tribal.spear_thrower", 8, 4, 3); if (team) row("tribal.mammoth", 12.5, 1, 1, 3);
    mid[team] = [front + s * 3, z];
  }
  const tx = (Math.max(-9, mid[0][0]) + Math.min(9, mid[1][0])) / 2 + 1.5, tz = (mid[0][1] + mid[1][1]) / 2 + 3, ty = Math.max(g.groundHeight(mid[0][0], mid[0][1]), g.groundHeight(mid[1][0], mid[1][1]));
  let d = 17; while (d > 7 && [0, 0.25, 0.5, 0.75].some((k) => wall(tx - 4.5 * (d / 17) * (1 - k), tz - d * (1 - k), 0.6))) d -= 0.5;
  const ex = tx - 4.5 * (d / 17), ez = tz - d;
  return { eye: [ex, Math.max(g.groundHeight(ex, ez), ty) + 1.7, ez], at: [tx, ty + 1.6, tz] };
});
const started = Date.now(), results = {};
let failed = 0;
try {
  const kept = {}, shots = {}, known = Object.fromEntries(maps.map((map) => { let give; const old = new Promise((f) => (give = f)); return [map, { old, give }]; }));
  const relief = async () => {
    const page = await open("mapart=relief");
    // (every map is looked at from where the game opens, not from where the last one's battle left the lens)
    const LENS = ["alpha", "beta", "radius", "lowerRadiusLimit", "upperRadiusLimit", "lowerBetaLimit", "upperBetaLimit"], home = await page.evaluate((k) => { const c = window.__scene.activeCamera; return [k.map((n) => c[n]), c.target.asArray()]; }, LENS);
    for (const map of maps) {
      doing = map;
      await page.evaluate(([k, [v, t]]) => { const c = window.__scene.activeCamera; for (const pass of [0, 1]) k.forEach((n, i) => (c[n] = v[i])); c.target.set(...t); }, [LENS, home]);
      const programs = () => page.evaluate(() => Object.keys(window.__scene.getEngine()._compiledEffects));
      await page.evaluate(() => window.game.loadMapForCapture("sandbox.tribal")); await stands(page);
      const before = new Set(await programs());
      const held = [await page.evaluate((id) => { const t = performance.now(); window.game.loadMapForCapture(id); return performance.now() - t; }, idOf(map))];
      await stands(page);
      const added = (await programs()).filter((k) => !before.has(k)), r = (results[map] = await page.evaluate(survey, await known[map].old));
      r.programs = added.length;
      const own = await page.evaluate(() => { const c = window.__scene.activeCamera; return [c.target.x, c.target.y, c.target.z, c.radius, c.alpha, c.beta]; });
      r.clicks = []; for (const v of VIEWS) r.clicks.push(await page.evaluate(clicks, v));
      const fought = levels[idOf(map)] ?? [];
      r.levels = await page.evaluate(menOf, fought);
      for (let i = 0; i < 2; i++) held.push(await page.evaluate((id) => { window.game.loadMapForCapture("map.corridor"); const t = performance.now(); window.game.loadMapForCapture(id); return performance.now() - t; }, idOf(map)));
      r.held = held.map(Math.round);
      if (!pictures) continue;
      const shot = async (name) => { shots[`${map}_${name}`] = await page.screenshot({ path: path.join(out, `${map}_${name}.jpg`), type: "jpeg", quality: 88 }); };
      await page.evaluate(([x, y, z, r, a, b]) => { const c = window.__scene.activeCamera; c.target.set(x, y, z); c.radius = r; c.alpha = a; c.beta = b; }, own);
      await stands(page); await bare(page); await page.waitForTimeout(150); await shot("over");
      await lens(page, [0, 104, -60], [0, 0, 2]); await page.waitForTimeout(350); await shot("wide");
      const up = await page.evaluate(() => window.game.groundHeight(4, 6));
      await lens(page, [-8, 30 + up, -26], [4, up, 6]); await page.waitForTimeout(350); await shot("near");
      const low = await muster(page); await lens(page, low.eye, low.at); await page.waitForTimeout(500); await shot("low");
      await page.evaluate(() => window.game.startBattle()); await page.waitForTimeout(5200); await bare(page); await shot("fight");
      await page.evaluate(() => window.game.resetBattle?.());
      // its levels as a player finds them, with whatever they stand on the map besides
      for (const id of fought) {
        await page.evaluate(([[v, t], k, id]) => { const c = window.__scene.activeCamera; for (const pass of [0, 1]) k.forEach((n, i) => (c[n] = v[i])); c.target.set(...t); window.game.checkStage(id.split(".")[0], id); }, [home, LENS, id]);
        await stands(page); await bare(page);
        (r.stages ??= []).push(await page.screenshot({ path: path.join(out, `${map}_${id}.jpg`), type: "jpeg", quality: 88 }));
      }
    }
    await page.close();
  };
  const plain = async () => {
    const page = await open("mapart=none&ground=relief");
    for (const map of maps) { kept[map] = await page.evaluate((id) => { window.game.loadMapForCapture(id); return window.game.describeMapLayout(); }, idOf(map)); known[map].give(await page.evaluate(oldGround)); }
    await page.close();
  };
  const older = async () => {
    if (!pictures) return;
    const page = await open("mapart=wood");
    for (const map of maps) {
      await page.evaluate((id) => window.game.loadMapForCapture(id), idOf(map)); await stands(page); await bare(page); await page.waitForTimeout(150);
      shots[`${map}_old`] = await page.screenshot({ path: path.join(out, `${map}_old_over.jpg`), type: "jpeg", quality: 88 });
    }
    await page.close();
  };
  await Promise.all([relief(), plain(), older()]);
  for (const map of maps) {
    const r = results[map], l = r.layout, fails = [], notes = [], say = (n, list) => `${n}${list.length ? `: ${list.join("; ")}` : ""}`;
    const differs = ["zones", "placementZones", "obstacles", "hazards", "height"].filter((k) => JSON.stringify(l[k]) !== JSON.stringify(kept[map][k]));
    if (differs.length) fails.push(`the layout differs from the old look's in ${differs.join(", ")}`);
    if (!l.scenery || l.scenery.map !== map) fails.push("nothing was drawn for this map (is there a relief/maps file of its name?)");
    if (r.bareZone[0] * 0.25 > 0.5) fails.push(`no ground under ${(r.bareZone[0] * 0.25).toFixed(1)} m2 of the zones: ${r.bareZone[1].join("; ")}`);
    if (r.bareWalk[0]) (r.bareWalk[0] * 0.25 > 5 ? fails : notes).push(`no ground under ${(r.bareWalk[0] * 0.25).toFixed(1)} m2 men can walk to: ${r.bareWalk[1].join("; ")}`);
    for (const [kind, w] of Object.entries(r.wet)) (w.deepest > 0.6 ? fails : notes).push(`${kind} drawn as dry ground: ${w.m2.toFixed(1)} m2, deepest ${w.deepest} m in, at ${w.at}`);
    if (r.bare.length) fails.push(`${r.bare.length} of ${r.obstacles} colliders with nothing drawn at a man's height: ${JSON.stringify(r.bare.slice(0, 14))}`);
    if (r.far.length) notes.push(`${r.far.length} colliders off the drawn ground: ${JSON.stringify(r.far.slice(0, 10))}`);
    if (r.loose[0] > 0.4) notes.push(`men walk through ${say(`${r.loose[0]} m2 of things on the zones`, r.loose[1])} [${r.things.join(", ")}]`);
    for (const s of r.levels) { if (s.error) fails.push(`${s.id}: ${s.error}`); if (s.off?.length) fails.push(`${s.id}: ${s.off.length} of ${s.men} men off the drawn ground ${JSON.stringify(s.off.slice(0, 4))}`); if (s.drowning) fails.push(`${s.id}: ${s.drowning} men in a hazard`); }
    const n = r.clicks.reduce((a, c) => a + c.n, 0), through = r.clicks.reduce((a, c) => a + c.through, 0), worst = r.clicks.reduce((a, c) => (c.worst > a.worst ? c : a), { worst: 0, at: null });
    // (one or two in a thousand look in under a bridge from very low)
    if (through) (worst.worst > 1 && through > n * 0.004 ? fails : notes).push(`${through} of ${n} clicks slip through, the worst ${worst.worst.toFixed(1)} m off, onto ${worst.at}`);
    const s = l.scenery ?? { meshes: 0, triangles: 0 };
    if (s.meshes > BUDGET.meshes || s.triangles > BUDGET.triangles) fails.push(`${s.meshes} meshes, ${s.triangles} triangles (the budget is ${BUDGET.meshes} and ${BUDGET.triangles})`);
    if (errors[map]?.length) fails.push(`page errors: ${errors[map].slice(0, 2).join(" | ")}`);
    if (fails.length) failed++;
    console.log(`${map}: ${fails.length ? "FAIL" : "pass"}   (${r.legal * 0.25} m2 to place men on, ${r.obstacles} colliders, ${l.hazards.length} hazards, ${r.levels.length} levels, ${n} clicks; ${s.meshes} meshes, ${s.triangles} triangles, ${r.programs} programs more than the opening map's, put up in ${r.held.join(", ")} ms)`);
    for (const f of fails) console.log(`   FAIL ${f}`);
    for (const f of notes) console.log(`   note ${f}`);
    if (!pictures) continue;
    const page = await browser.newPage({ viewport: { width: 1920, height: 1620 } });
    await page.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:960px 960px;grid-auto-rows:540px">${["old", "over", "wide", "near", "low", "fight"].map((k) => `<img style="width:960px;height:540px" src="data:image/jpeg;base64,${shots[`${map}_${k}`].toString("base64")}">`).join("")}</body>`);
    await page.screenshot({ path: path.join(out, `${map}_sheet.jpg`), type: "jpeg", quality: 86 });
    if (r.stages) {
      await page.setViewportSize({ width: 1920, height: 540 * Math.ceil(r.stages.length / 2) });
      await page.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:960px 960px;grid-auto-rows:540px">${r.stages.map((shot) => `<img style="width:960px;height:540px" src="data:image/jpeg;base64,${shot.toString("base64")}">`).join("")}</body>`);
      await page.screenshot({ path: path.join(out, `${map}_levels.jpg`), type: "jpeg", quality: 86 });
    }
    await page.close();
  }
} finally {
  await browser.close();
  close();
}
console.log(`${maps.length - failed} of ${maps.length} pass, ${((Date.now() - started) / 1000).toFixed(0)} s${pictures ? `; pictures in ${out}` : ""}`);
process.exitCode = failed ? 1 : 0;
