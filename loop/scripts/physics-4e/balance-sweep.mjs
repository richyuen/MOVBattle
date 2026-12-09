// Phase 4e sandbox balance: every roster unit (Custom faction left out) in cost-matched fights (budget 1500 a side) against four reference
// opponents, each fight seeded by its pair, 60 s at most. A win is 1, a draw (both left at the limit) is decided by the health left.
// Prints one JSON line per unit: its wins out of 4 and its health share left summed. Sharded: node balance-sweep.mjs <mode> <shard> <of>
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [mode = "off", shard = "0", of = "1"] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
await page.routeWebSocket(/.*/, () => {});
await page.goto(`http://localhost:5173/MOVBattle/?art=wood&physics=${mode}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
const defs = await page.evaluate(() => window.game.listUnitDefinitions().map((u) => ({ id: u.id, cost: u.cost })));
const opponents = ["tribal.clubber", "medieval.knight", "medieval.archer", "viking.berserker"];
const units = defs.filter((u) => !u.id.startsWith("custom.") && u.cost > 0).filter((_, i) => i % +of === +shard);
// DONE=<earlier output file>: units already in it are skipped, so a stopped sweep can be finished
import { existsSync, readFileSync } from "node:fs";
const done = new Set(process.env.DONE && existsSync(process.env.DONE) ? readFileSync(process.env.DONE, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l).id) : []);
for (const u of units) {
  if (done.has(u.id)) continue;
  const r = await page.evaluate(([unit, opponents, defs]) => {
    const g = window.game;
    const costOf = (id) => defs.find((d) => d.id === id).cost;
    let wins = 0, share = 0;
    for (const opp of opponents) {
      let h = 2166136261;
      for (const ch of unit.id + "|" + opp) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
      let seed = h >>> 0;
      Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      g.resetBattle(); g.resetClock();
      const place = (id, team) => {
        const n = Math.max(1, Math.min(24, Math.floor(1500 / costOf(id))));
        for (let i = 0; i < n; i++) g.spawnUnit(id, team, { x: (team === 0 ? -8 : 8) + (team === 0 ? -1 : 1) * Math.floor(i / 6) * 1.4, z: -3.5 + (i % 6) * 1.4 });
      };
      place(unit.id, 0); place(opp, 1);
      const max = (t) => g.listLiveUnits().filter((x) => x.team === t && !x.linkedParent).reduce((s, x) => s + x.maxHealth, 0);
      const m0 = max(0), m1 = max(1);
      g.startBattleImmediate();
      for (let s = 0; s < 60; s++) {
        window.advanceTime(1000);
        const live = g.listLiveUnits().filter((x) => !x.linkedParent);
        if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
      }
      const live = g.listLiveUnits().filter((x) => !x.linkedParent);
      const hp = (t) => live.filter((x) => x.team === t).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
      const s0 = hp(0) / Math.max(1, m0), s1 = hp(1) / Math.max(1, m1);
      wins += s0 > s1 ? 1 : s0 < s1 ? 0 : 0.5;
      share += s0 - s1;
    }
    return { id: unit.id, wins, margin: +share.toFixed(3) };
  }, [u, opponents, defs]);
  console.log(JSON.stringify(r));
}
await browser.close();
