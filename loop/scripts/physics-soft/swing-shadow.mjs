// Physical swings in shadow (web/src/physics/swings.ts): every roster unit in cost-matched, seeded fights with its swings followed, the
// battle still the clock's. Says, per striker type, how often the weapon really was on the man when the clock landed the blow.
//   node swing-shadow.mjs <out json> [id regex] [pages at once]      SNAP=1 builds the working tree; OPP=<ids, comma>; MODE=shadow|on
// Columns: swings followed / blows with no swing to follow; of the blows the clock landed on a man not lying down, the share the weapon
// touched within the window (-0.2 s .. +0.1 s of the land moment), touched at any time while followed, the median touch time against the
// land moment, and the median nearest approach of those that never touched.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [out = "swing-shadow.json", filter = ".", pages = "4"] = process.argv.slice(2);
const mode = process.env.MODE ?? "shadow";
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const opponents = process.env.OPP ? process.env.OPP.split(",") : ["medieval.squire", "ancient.shield_bearer", "viking.berserker"];
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${gameUrl}?art=wood&physics=full&soft=0`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  return page;
};
const first = await open();
const defs = (await first.evaluate(() => window.game.listUnitDefinitions().map((u) => ({ id: u.id, cost: u.cost })))).filter((u) => new RegExp(filter).test(u.id));
const queue = defs.slice(), all = {};
const work = async (page) => {
  for (let u; (u = queue.shift()); ) {
    all[u.id] = await page.evaluate(([unit, opponents, mode]) => {
      const g = window.game;
      const costOf = (id) => g.listUnitDefinitions().find((d) => d.id === id).cost;
      g.setSwings(mode); g.swingLog(true);
      let alive = 0, dealt = 0;
      for (const opp of opponents) {
        let h = 2166136261;
        for (const ch of unit.id + "|" + opp) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
        let seed = h >>> 0;
        Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        g.resetBattle(); g.resetClock();
        const place = (id, team) => {
          const n = Math.max(1, Math.min(12, Math.floor(1000 / costOf(id))));
          for (let i = 0; i < n; i++) g.spawnUnit(id, team, { x: (team === 0 ? -5 : 5) + (team === 0 ? -1 : 1) * Math.floor(i / 6) * 1.4, z: -3.5 + (i % 6) * 1.4 });
        };
        place(unit.id, 0); place(opp, 1);
        const max1 = g.listLiveUnits().filter((x) => x.team === 1).reduce((s, x) => s + x.maxHealth, 0);
        g.startBattleImmediate();
        for (let s = 0; s < 20; s++) {
          window.advanceTime(1000);
          const live = g.listLiveUnits().filter((x) => !x.linkedParent);
          if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
        }
        const live = g.listLiveUnits();
        alive += live.filter((x) => x.team === 0 && !x.linkedParent).length;
        dealt += max1 - live.filter((x) => x.team === 1).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
      }
      const log = g.swingLog(true);
      g.setSwings("off");
      return { swings: log.swings[unit.id] ?? [], instant: log.instant[unit.id] ?? 0, alive, dealt: Math.round(dealt) };
    }, [u, opponents, mode]);
  }
};
await Promise.all([work(first), ...Array.from({ length: Math.max(0, +pages - 1) }, async () => work(await open()))]);
const median = (a) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : NaN);
const rows = [];
for (const u of defs) {
  const r = all[u.id]; if (!r) continue;
  const landed = r.swings.filter((s) => s.clock === "landed" && s.state !== "downed");
  const inWindow = landed.filter((s) => s.touch !== null && s.touch >= -0.2 && s.touch <= 0.1);
  const ever = landed.filter((s) => s.touch !== null);
  const never = landed.filter((s) => s.touch === null);
  const parts = {};
  for (const s of ever) parts[s.part] = (parts[s.part] ?? 0) + 1;
  rows.push({ id: u.id, followed: r.swings.length, instant: r.instant, landed: landed.length, window: inWindow.length, ever: ever.length,
    touchAt: +median(ever.map((s) => s.touch)).toFixed(2), lead: +median(landed.map((s) => s.lead)).toFixed(2), missGap: +median(never.map((s) => s.gap)).toFixed(2), parts, alive: r.alive, dealt: r.dealt });
}
writeFileSync(out, JSON.stringify({ mode, opponents, rows, raw: process.env.RAW ? all : undefined }, null, 1));
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%`.padStart(4) : "   -");
for (const r of rows) console.log(`${r.id.padEnd(28)} followed ${String(r.followed).padStart(3)} instant ${String(r.instant).padStart(3)} | landed ${String(r.landed).padStart(3)} window ${pct(r.window, r.landed)} ever ${pct(r.ever, r.landed)} touch ${String(r.touchAt).padStart(5)} lead ${r.lead} missGap ${r.missGap} | dealt ${r.dealt} alive ${r.alive} | ${Object.entries(r.parts).map(([k, v]) => `${k} ${v}`).join(" ")}`);
const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
console.log(`${rows.length} units: ${sum("followed")} swings followed, ${sum("instant")} blows with none; clock landed ${sum("landed")}, weapon on him in the window ${pct(sum("window"), sum("landed"))}, ever ${pct(sum("ever"), sum("landed"))}`);
await browser.close(); closeServer();
