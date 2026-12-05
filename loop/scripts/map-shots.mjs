// Map redesign shots: each map under one map style, from the picker's high oblique, at ground level and mid-battle, and a dump of its layout and of a
// fixed battle's hit log, so two styles can be compared shot for shot and shown to keep the same layout and the same battle.
//   node loop/scripts/map-shots.mjs --mapart wood|none --maps medieval_1,pirate --out output/maps/<run>/<style> [--url http://localhost:5173/MOVBattle/]
//   node loop/scripts/map-shots.mjs --compare output/maps/<run>/none output/maps/<run>/wood
// Runs on the dev server: editing a source file mid-run makes Vite reload the page and kills the run.
// Writes <map>_overview.png, <map>_ground.png, <map>_battle.png and <map>_layout.json (layout + battle digest) per map.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { chromium } from "playwright";
import { designServer } from "./lib/designServer.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
};
const log = (msg) => process.stdout.write(`[map-shots] ${msg}\n`);

if (args[0] === "--compare") {
  const [a, b] = [args[1], args[2]];
  let bad = 0;
  for (const file of fs.readdirSync(a).filter((f) => f.endsWith("_layout.json"))) {
    const other = path.join(b, file);
    if (!fs.existsSync(other)) { log(`${file}: missing in ${b}`); bad++; continue; }
    const [x, y] = [JSON.parse(fs.readFileSync(path.join(a, file), "utf8")), JSON.parse(fs.readFileSync(other, "utf8"))];
    const parts = ["zones", "placementZones", "obstacles", "hazards", "height", "battle"];
    const diff = parts.filter((p) => JSON.stringify(x[p]) !== JSON.stringify(y[p]));
    log(`${file.replace("_layout.json", "")}: ${diff.length ? `DIFFERS in ${diff.join(", ")}` : `same layout and battle (${x.battle.hits} hits, digest ${x.battle.digest.slice(0, 12)})`}`);
    if (diff.length) bad++;
  }
  process.exit(bad ? 1 : 0);
}

const style = opt("--mapart", "wood");
const maps = opt("--maps", "").split(",").map((s) => s.trim()).filter(Boolean);
const out = path.resolve(opt("--out", `output/maps/${style}`));
const units = opt("--units", "medieval.squire,medieval.archer").split(",");
if (!maps.length) throw new Error("--maps a,b required");
fs.mkdirSync(out, { recursive: true });

const { url, close } = await designServer(opt("--url", ""));
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];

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
  await page.goto(`${url}?mapart=${style}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.game && typeof window.game.loadMapForCapture === "function", undefined, { polling: 100, timeout: 90_000 });
  await page.evaluate(() => window.artReady);
  const layout = await page.evaluate((mapId) => {
    window.game.skipTitleIntro();
    window.game.loadMapForCapture(mapId);
    document.body.classList.add("capture-mode");
    window.advanceTime(50);
    return window.game.describeMapLayout();
  }, `map.${map}`);
  return { page, layout };
}

/** A fixed battle: a block of each unit per side near the front of each placement zone, run 6 s; returns its hit log */
function fight(page, zones) {
  return page.evaluate(({ zones, units }) => {
    for (const team of [0, 1]) {
      const z = zones.find((q) => q.team === team);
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
    for (let i = 0; i < 60; i++) window.advanceTime(100);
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
    await page.evaluate(({ t, r }) => window.game.frameCamera({ x: t.x, y: t.y + 1.5, z: t.z - r * 0.2 }, r * 0.42, -Math.PI / 2 + 0.35, 1.38, 400), { t, r: framed.radius });
    await shot("ground");
    await fight(page, zonesOf(layout));
    await page.evaluate(({ t, r }) => window.game.frameCamera({ x: t.x, y: t.y + 1, z: t.z }, r * 0.5, -Math.PI / 2 + 0.25, 1.05, 400), { t, r: framed.radius });
    await shot("battle");
    fs.writeFileSync(path.join(out, `${map}_layout.json`), JSON.stringify({ ...layout, battle: { hits: battle.length, digest } }, null, 1));
    log(`${map}: ${layout.obstacles.length} obstacles, ${layout.hazards.length} hazards, ${battle.length} hits`);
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
