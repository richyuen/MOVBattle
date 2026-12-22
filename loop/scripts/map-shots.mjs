// Map redesign shots: each map under one map style, from the picker's high oblique, at ground level and mid-battle, and a dump of its layout and of a
// fixed battle's hit log, so two styles can be compared shot for shot and shown to keep the same layout and the same battle.
//   node loop/scripts/map-shots.mjs --mapart relief|wood|none --maps medieval_1,pirate --out output/maps/<run>/<style> [--url http://localhost:5173/MOVBattle/]
// (a relief map may stand on ground of its own, which the fallen lie on: --mapart none --ground relief is the old look on that ground, to compare it with)
//   node loop/scripts/map-shots.mjs --compare output/maps/<run>/none output/maps/<run>/wood
// Renders from its own build snapshot on its own port (or --url), so designers editing other files at the same time never reload its page.
// Writes <map>_overview.png, _ground.png, _battle.png, _plan.png (straight down, colliders drawn on) and <map>_layout.json (layout, battle
// digest, scenery stats, page errors) per map; --check-only writes the layout file alone. --compare writes <style dir>/checks.json.
// Drawn in software unless GL="--use-angle=d3d11 --enable-gpu" puts it on the graphics card (many times faster; the battle is the same battle).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { chromium } from "playwright";
import os from "node:os";
import { spawn, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
};
const log = (msg) => process.stdout.write(`[map-shots] ${msg}\n`);


/** A production build of web/ as it is now, served by vite preview on a port of its own; removed when the run ends */
async function snapshotServer(urlArg) {
  if (urlArg) return { url: urlArg, close() {} };
  const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "web");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "map-shots-"));
  const vite = path.join(webDir, "node_modules/vite/bin/vite.js");
  log("building a snapshot");
  execSync(`"${process.execPath}" "${vite}" build --outDir "${dir}" --emptyOutDir --logLevel error`, { cwd: webDir, stdio: "inherit" });
  const answers = async (u) => { try { return (await fetch(u)).ok; } catch { return false; } };
  let port = 5400 + (process.pid % 400);
  while (await answers(`http://127.0.0.1:${port}/MOVBattle/`)) port++;
  const server = spawn(process.execPath, [vite, "preview", "--outDir", dir, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: webDir, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/MOVBattle/`;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" }); } catch { /* gone */ }
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* in use */ }
  };
  process.on("exit", close);
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (await answers(url)) return { url, close };
    await new Promise((r) => setTimeout(r, 300));
  }
  close();
  throw new Error(`vite preview did not answer on ${url}`);
}

// Scenery budget per map: the pilot (Dec 2026) drew 22-30 meshes and 117k-360k triangles
const BUDGET = { meshes: 80, triangles: 600_000 };

if (args[0] === "--compare") {
  // A is the old look (--mapart none), B the style under test. Writes B/checks.json: per map the gates of loop/maps/CRITIC.md layer 1.
  const [a, b] = [args[1], args[2]];
  const checks = {};
  let bad = 0;
  for (const file of fs.readdirSync(b).filter((f) => f.endsWith("_layout.json"))) {
    const map = file.replace("_layout.json", "");
    const y = JSON.parse(fs.readFileSync(path.join(b, file), "utf8"));
    const other = path.join(a, file);
    const fails = [];
    if (!fs.existsSync(other)) fails.push(`no old-look run in ${a}`);
    else {
      const x = JSON.parse(fs.readFileSync(other, "utf8"));
      const diff = ["zones", "placementZones", "obstacles", "hazards", "height", "battle"].filter((p) => JSON.stringify(x[p]) !== JSON.stringify(y[p]));
      if (diff.length) fails.push(`layout or battle differs in ${diff.join(", ")}`);
    }
    if (!y.scenery) fails.push("the style drew nothing (no design file for this map?)");
    else {
      if (y.scenery.meshes > BUDGET.meshes) fails.push(`${y.scenery.meshes} meshes (budget ${BUDGET.meshes})`);
      if (y.scenery.triangles > BUDGET.triangles) fails.push(`${y.scenery.triangles} triangles (budget ${BUDGET.triangles})`);
    }
    if (y.errors?.length) fails.push(`page errors: ${y.errors.slice(0, 2).join(" | ")}`);
    checks[map] = { pass: !fails.length, fails, scenery: y.scenery ?? null, hits: y.battle?.hits };
    log(`${map}: ${fails.length ? `FAIL ${fails.join("; ")}` : `pass (same layout and battle, ${y.battle.hits} hits, ${y.scenery.meshes} meshes, ${y.scenery.triangles} triangles)`}`);
    if (fails.length) bad++;
  }
  fs.writeFileSync(path.join(b, "checks.json"), JSON.stringify(checks, null, 1));
  process.exit(bad ? 1 : 0);
}

const style = opt("--mapart", "relief"), ground = opt("--ground", "");
const maps = opt("--maps", "").split(",").map((s) => s.trim()).filter(Boolean);
const out = path.resolve(opt("--out", `output/maps/${style}`));
const units = opt("--units", "medieval.squire,medieval.archer").split(",");
if (!maps.length) throw new Error("--maps a,b required");
fs.mkdirSync(out, { recursive: true });

const { url, close } = await snapshotServer(opt("--url", ""));
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: (process.env.GL ?? "--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader").split(" ") });
const errors = [];

// Map keys that are not TABS maps (`map.<key>`): the sandbox's own default map
const MAP_IDS = { tribal_hills: "sandbox.tribal" };

async function openMap(map) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", (err) => errors.push(`${map}: ${err.message}`));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
  await page.goto(`${url}?mapart=${style}${ground && `&ground=${ground}`}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.game && typeof window.game.loadMapForCapture === "function", undefined, { polling: 100, timeout: 90_000 });
  await page.evaluate(() => window.artReady);
  const layout = await page.evaluate((mapId) => {
    window.game.skipTitleIntro();
    window.game.loadMapForCapture(mapId);
    document.body.classList.add("capture-mode");
    window.advanceTime(50);
    return window.game.describeMapLayout();
  }, MAP_IDS[map] ?? `map.${map}`);
  return { page, layout };
}

/** The low ground camera: the old framing (r*0.42 from the target, alpha -PI/2+0.35, beta 1.38), pulled in toward the target until the camera
 * stands clear of every collider and its first 3/4 of sight line to the target crosses none, so it is never inside a wall or behind a facade */
function groundView(layout, target, r) {
  const a = -Math.PI / 2 + 0.35, sb = Math.sin(1.38);
  const inside = (x, z, m) => layout.obstacles.some((o) => o.type === "box"
    ? Math.abs(x - o.x) < o.halfX + m && Math.abs(z - o.z) < o.halfZ + m
    : Math.hypot(x - o.x, z - o.z) < o.radius + m);
  for (let f = 0.42; f > 0.1; f -= 0.02) {
    const d = r * f, cx = target.x + d * Math.cos(a) * sb, cz = target.z + d * Math.sin(a) * sb;
    let clear = !inside(cx, cz, 1.5);
    const n = Math.ceil(d / 0.5);
    for (let i = 1; clear && i <= n * 0.75; i++) clear = !inside(cx + (target.x - cx) * (i / n), cz + (target.z - cz) * (i / n), 0.3);
    if (clear) return { target, distance: d };
  }
  return { target, distance: r * 0.42 };
}

/** A fixed battle: a block of each unit per side near the front of each team's zone nearest the middle, run 15 s; returns its hit log */
function fight(page, zones) {
  return page.evaluate(({ zones, units }) => {
    for (const team of [0, 1]) {
      // the team's zone whose inner edge is nearest the middle line, so the armies meet even on maps with a wide no-man's land
      const inner = (q) => Math.abs(team === 0 ? q.x + q.w / 2 : q.x - q.w / 2);
      const z = zones.filter((q) => q.team === team).sort((p, q) => inner(p) - inner(q))[0];
      // close to the middle line, so the armies meet within the 6 s on a wide map too
      const front = team === 0 ? z.x + z.w / 2 - 3 : z.x - z.w / 2 + 3;
      units.forEach((u, k) => {
        for (let i = 0; i < 6; i++) {
          const x = front - (team === 0 ? 1 : -1) * k * 2.2, zz = z.z + (i - 2.5) * 1.6;
          window.game.spawnUnit(u, team, { x, z: zz });
        }
      });
    }
    window.game.clearHitLog();
    window.game.resetClock();
    window.game.startBattleImmediate();
    for (let i = 0; i < 150; i++) window.advanceTime(100);
    return window.game.getHitLog();
  }, { zones, units });
}
try {
  for (const map of maps) {
    const zonesOf = (layout) => (layout.placementZones.length ? layout.placementZones : layout.zones);
    // Pass 1, a fresh page: load the map and fight the fixed battle with no shot taken first, so both styles draw the same frames and random numbers
    const check = await openMap(map);
    const battle = await fight(check.page, zonesOf(check.layout));
    fs.writeFileSync(path.join(out, `${map}_hits.json`), JSON.stringify(battle));
    const digest = crypto.createHash("sha256").update(JSON.stringify(battle)).digest("hex");
    await check.page.close();
    if (args.includes("--check-only")) {
      fs.writeFileSync(path.join(out, `${map}_layout.json`), JSON.stringify({ ...check.layout, battle: { hits: battle.length, digest } }, null, 1));
      log(`${map}: battle only, ${battle.length} hits`);
      continue;
    }
    // Pass 2, another fresh page: the shots
    const { page, layout } = await openMap(map);
    const shot = async (name) => {
      await page.evaluate(() => window.game.renderWhenReady());
      await page.screenshot({ path: path.join(out, `${map}_${name}.png`) });
    };
    const framed = await page.evaluate(() => window.game.frameMapThumbnail());
    await shot("overview");
    const t = framed.target;
    const g = groundView(layout, { x: t.x, y: t.y + 1.5, z: t.z - framed.radius * 0.2 }, framed.radius);
    await page.evaluate(({ c, d }) => window.game.frameCamera(c, d, -Math.PI / 2 + 0.35, 1.38, 400), { c: g.target, d: g.distance });
    await shot("ground");
    await fight(page, zonesOf(layout));
    await page.evaluate(({ t, r }) => window.game.frameCamera({ x: t.x, y: t.y + 1, z: t.z }, r * 0.5, -Math.PI / 2 + 0.25, 1.05, 400), { t, r: framed.radius });
    await shot("battle");
    // the plan: straight down over the whole map with its colliders (magenta), hazards (cyan) and placement zones (yellow) drawn on top
    await page.evaluate(({ t, r }) => { window.game.frameCamera({ x: t.x, y: t.y, z: t.z }, r * 0.95, -Math.PI / 2, 0.02, 400); window.game.showLayoutOverlay(true); }, { t, r: framed.radius });
    await shot("plan");
    await page.evaluate(() => window.game.showLayoutOverlay(false));
    const mapErrors = errors.filter((e) => e.startsWith(`${map}:`));
    fs.writeFileSync(path.join(out, `${map}_layout.json`), JSON.stringify({ ...layout, battle: { hits: battle.length, digest }, errors: mapErrors }, null, 1));
    log(`${map}: ${layout.scenery ? `${layout.scenery.meshes} scenery meshes, ${layout.scenery.triangles} triangles, ` : ""}${layout.obstacles.length} obstacles, ${layout.hazards.length} hazards, ${battle.length} hits`);
    await page.close();
  }
} finally {
  await browser.close();
  close();
}
if (errors.length) {
  log(`${errors.length} page errors: ${errors.slice(0, 4).join(" | ")}`);
  process.exitCode = 1;
}
