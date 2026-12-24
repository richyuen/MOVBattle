// The ground marked as each side's while the field is laid out (web/src/render/yards.ts) is the ground the game takes a man on: on every map a grid of places on the
// screen is asked both ways, what a click there would do and what is marked there. In about half a minute:
//   node loop/scripts/probes/yards-check.mjs [--maps bridge,hill] [--unit tribal.mammoth]     URL=... a running build, else the dev server or SNAP=1 (physics-soft/server.mjs)
// A place nearer the line than half a metre, or with a hand's breadth of room more or less than the unit needs, is not counted: the line is drawn smooth.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gameServer } from "../physics-soft/server.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const args = process.argv.slice(2), opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../web/src");
const maps = opt("--maps")?.split(",") ?? fs.readdirSync(`${src}/map/redesign/relief/maps`).map((f) => f.replace(".ts", ""));
const units = opt("--unit")?.split(",") ?? ["tribal.clubber", "tribal.mammoth"];
const idOf = (key) => (key === "tribal_hills" ? "sandbox.tribal" : `map.${key}`);

const server = await gameServer(), queue = [...maps], bad = [];
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-angle=d3d11", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
await Promise.all([0, 1, 2, 3].map(async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("pageerror", (e) => bad.push(`page error: ${e.message}`));
  await page.goto(server.url, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 120000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  for (let key = queue.shift(); key; key = queue.shift()) {
    await page.evaluate((map) => { window.game.loadMapForCapture(map); }, idOf(key));
    await page.waitForFunction(() => window.__yards.strength[0] > 0, undefined, { polling: 50, timeout: 20000 }).catch(() => bad.push(`${key}: never marked`));
    const r = await page.evaluate((units) => {
      const g = window.game, out = { asked: 0, open: 0, wrong: [], near: 0 };
      for (const unit of units) {
        for (let y = 60; y < 700; y += 16) for (let x = 12; x < 1270; x += 21) {
          const p = g.probePlacement(x, y, unit);
          if (!p) continue;
          out.asked++;
          const taken = p.why === null, m = p.marked, shown = !!m && m.far > 0 && m.room > p.radius && m.dry > p.radius * 0.35;
          if (taken) out.open++;
          if (taken === shown) continue;
          if (m && (Math.abs(m.far) < 0.5 || Math.abs(m.room - p.radius) < 0.45 || Math.abs(m.dry - p.radius * 0.35) < 0.45)) { out.near++; continue; }
          out.wrong.push(`${unit} at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}): a click ${taken ? "sets him down" : `is refused (${p.why})`}, marked ${m ? `${m.far.toFixed(1)} in, room ${m.room.toFixed(1)}, dry ${m.dry.toFixed(1)}` : "nowhere"}`);
        }
      }
      return out;
    }, units);
    const share = r.wrong.length / Math.max(1, r.asked);
    console.log(`${share > 0.004 ? "WRONG" : "ok   "} ${key.padEnd(18)} ${r.asked} places, ${Math.round((r.open / r.asked) * 100)}% take a man, ${r.wrong.length} marked otherwise${r.near ? `, ${r.near} by the line` : ""}`);
    if (share > 0.004) { bad.push(`${key}: ${r.wrong.length} of ${r.asked}`); for (const w of r.wrong.slice(0, 6)) console.log(`        ${w}`); }
  }
}));
await browser.close();
server.close();
console.log(bad.length ? `FAILED: ${bad.join("; ")}` : `${maps.length} maps: a man can be set down where it is marked, and nowhere else`);
process.exitCode = bad.length ? 1 : 0;
