// The weapon-body prototype across the roster (?swings=all): every melee type in cost-matched seeded fights against two opponents, each
// fight on a fresh page, once by the clock and once with every weapon a body. Says per type whether the fights still end the same way,
// how many of its strokes met a man, whether the one aimed at, and its usual weapon speed there (for swings.ts BODY_REF).
//   node body-roster.mjs <out json> [id regex] [fights at once]     SNAP=1 builds the working tree; OPP=<ids, comma>; FALLS=0 keeps the old fall rules; MISSES=1 lists each miss
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [out = "body-roster.json", filter = ".", atOnce = "5"] = process.argv.slice(2);
const opponents = (process.env.OPP ?? "medieval.squire,tribal.clubber").split(",");
const seconds = +(process.env.SECONDS ?? 20);
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${gameUrl}?art=wood&mapart=wood&physics=full`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  return page;
};
const fight = async (type, opp, mode) => {
  const page = await open();
  const r = await page.evaluate(async ([type, opp, mode, seconds, process_falls]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    g.setSwings(mode, true, true, process_falls); g.swingLog(true);
    const costOf = (id) => g.listUnitDefinitions().find((d) => d.id === id).cost;
    const place = (id, team) => {
      const n = Math.max(1, Math.min(12, Math.floor(1000 / costOf(id))));
      for (let i = 0; i < n; i++) g.spawnUnit(id, team, { x: (team === 0 ? -5 : 5) + (team === 0 ? -1 : 1) * Math.floor(i / 6) * 1.4, z: -3.5 + (i % 6) * 1.4 });
    };
    place(type, 0); place(opp, 1);
    const max = (t) => g.listLiveUnits().filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0);
    const m0 = max(0), m1 = max(1);
    g.startBattleImmediate();
    for (let t = 0; t < seconds; t++) {
      window.advanceTime(1000);
      const live = g.listLiveUnits().filter((x) => !x.linkedParent);
      if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
    }
    const live = g.listLiveUnits();
    const hp = (team) => live.filter((x) => x.team === team).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
    return { margin: hp(0) / Math.max(1, m0) - hp(1) / Math.max(1, m1), body: g.swingLog(true).body[type] ?? [], weapon: g.weaponStats() };
  }, [type, opp, mode, seconds, process.env.FALLS !== "0"]);
  await page.close();
  return r;
};
const first = await open();
const defs = (await first.evaluate(async () => { await window.artReady; return window.game.listUnitDefinitions().map((u) => u.id); })).filter((id) => new RegExp(filter).test(id));
await first.close();
const q = (a, p) => (a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN);
const rows = [], queue = defs.slice();
const work = async () => {
  for (let id; (id = queue.shift()); ) {
    const strokes = [], margins = [];
    let lag = 0, steps = 0, snaps = 0;
    for (const opp of opponents) {
      const clock = await fight(id, opp, "off"), body = await fight(id, opp, "body");
      margins.push([clock.margin, body.margin]);
      strokes.push(...body.body);
      lag += body.weapon.lag; steps += body.weapon.steps; snaps += body.weapon.snaps;
    }
    const hits = strokes.filter((b) => b.hit && !b.stooped), grazes = strokes.filter((b) => b.stooped).length;
    const misses = strokes.filter((b) => !b.hit && b.gap >= 0).map((b) => b.gap);
    // what a stroke is worth against the clock's blow: the share that land, by their mean damage scale (speed over the type's median, within 0.5 to 1.5)
    const med = q(hits.map((b) => b.speed), 0.5);
    const scale = hits.length && med >= 3 ? hits.reduce((t, b) => t + Math.min(1.5, Math.max(0.5, b.speed / med)), 0) / hits.length : 1;
    const row = { id, scale: +scale.toFixed(2), worth: +(((hits.length + strokes.filter((b) => b.stooped).length) / Math.max(1, strokes.length)) * scale).toFixed(2), grazes, missGap: +q(misses, 0.5).toFixed(2), missGap90: +q(misses, 0.9).toFixed(2), strokes: strokes.length, hit: hits.length, aimed: hits.filter((b) => b.aimed).length, clash: strokes.filter((b) => b.clash).length,
      speed: +q(hits.map((b) => b.speed), 0.5).toFixed(1), speed10: +q(hits.map((b) => b.speed), 0.1).toFixed(1), speed90: +q(hits.map((b) => b.speed), 0.9).toFixed(1),
      margins: margins.map((m) => m.map((x) => +x.toFixed(2))), flips: margins.filter(([a, b]) => Math.sign(Math.round(a * 20)) !== Math.sign(Math.round(b * 20))).length, lagCm: Math.round((100 * lag) / Math.max(1, steps)), snaps };
    rows.push(row);
    if (process.env.MISSES) for (const b of strokes.filter((b) => !b.hit)) console.log(`  ${id} miss: man ${b.state} apart ${b.apart?.toFixed(2)} stepped ${b.lunged?.toFixed(2)} gap ${b.gap.toFixed(2)} span ${b.span?.toFixed(2)} ended ${b.at.toFixed(2)} clash ${b.clash}`);
    if (row.strokes === 0) continue;
    console.log(`${id.padEnd(26)} strokes ${String(row.strokes).padStart(3)} met ${String(Math.round((100 * row.hit) / row.strokes)).padStart(3)}% stooped ${String(Math.round((100 * row.grazes) / row.strokes)).padStart(3)}% aimed ${String(Math.round((100 * row.aimed) / Math.max(1, row.hit))).padStart(3)}% | miss gap ${row.missGap}/${row.missGap90} | speed ${row.speed10}/${row.speed}/${row.speed90} | margins clock>weapon ${row.margins.map(([a, b]) => `${a}>${b}`).join(" ")}${row.flips ? `  FLIPS ${row.flips}` : ""}`);
  }
};
await Promise.all(Array.from({ length: +atOnce }, work));
rows.sort((a, b) => defs.indexOf(a.id) - defs.indexOf(b.id));
writeFileSync(out, JSON.stringify({ opponents, rows }, null, 1));
const melee = rows.filter((r) => r.strokes > 0);
console.log(`${melee.length} types with strokes; ${melee.reduce((s, r) => s + r.hit, 0)} of ${melee.reduce((s, r) => s + r.strokes, 0)} strokes met a man, ${melee.reduce((s, r) => s + r.grazes, 0)} more landed over a man on the ground (stoop); ${melee.reduce((s, r) => s + r.flips, 0)} of ${melee.length * opponents.length} fights changed winner`);
await browser.close(); closeServer();
