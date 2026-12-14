// Falling from the body (physics/swings.ts BODY_FALL) against the rules it replaces: the same seeded fights three ways (the clock's
// battle, every weapon a body with the old fall rules, and with the soft body deciding), each on a fresh page. Says how often men go
// down, how long they lie, how many of the falls were the body's, how many stagger steps it took, and how each fight ended.
//   node body-falls.mjs [fights at once]     SNAP=1 builds the working tree; PAIRS="a>b,c>d" (ids), SECONDS
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [atOnce = "4"] = process.argv.slice(2);
const pairs = (process.env.PAIRS ?? "tribal.clubber>medieval.squire,medieval.knight>ancient.hoplite,medieval.squire>medieval.squire,viking.berserker>farmer.farmer,tribal.clubber>tribal.clubber,dynasty.samurai>medieval.knight,farmer.halfling>medieval.squire,medieval.archer>tribal.clubber").split(",").map((p) => p.split(">"));
const seconds = +(process.env.SECONDS ?? 20);
// TUNE="2.4/1,3.2/1.2": only the body's falls, at each fall/step threshold pair
const BASE = [["clock", "off", false], ["weapon", "body", false]];
const MODES = process.env.TUNE ? [...(process.env.BASE === "0" ? [] : BASE), ...process.env.TUNE.split(",").map((t) => ["f" + t, "body", true, t.split("/").map(Number)])] : [...BASE, ["falls", "body", true]];
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const seeds = +(process.env.SEEDS ?? 2);
const fight = async (red, blue, swing, falls, tune, seed) => {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript((seed) => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642 + seed * 7919;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }, seed);
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${gameUrl}?art=wood&physics=full`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  const r = await page.evaluate(async ([red, blue, swing, falls, seconds, tune]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    g.setSwings(swing, true, true, falls); g.swingLog(true);
    if (tune) g.bodyFallTune(tune[0], tune[1]);
    const costOf = (id) => g.listUnitDefinitions().find((d) => d.id === id).cost;
    const place = (id, team) => {
      const n = Math.max(1, Math.min(12, Math.floor(1000 / costOf(id))));
      for (let i = 0; i < n; i++) g.spawnUnit(id, team, { x: (team === 0 ? -5 : 5) + (team === 0 ? -1 : 1) * Math.floor(i / 6) * 1.4, z: -3.5 + (i % 6) * 1.4 });
    };
    place(red, 0); place(blue, 1);
    const max = (t) => g.listLiveUnits().filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0);
    const m0 = max(0), m1 = max(1);
    g.startBattleImmediate();
    const was = new Map();
    let downs = 0, downTime = 0, alive = 0, longest = 0;
    const since = new Map();
    for (let t = 0; t < seconds * 10; t++) {
      window.advanceTime(100);
      const live = g.listLiveUnits().filter((x) => !x.linkedParent);
      for (const u of live) {
        // (thrown off his feet by a blow counts: it is what a body fall replaces)
        const down = u.isToppled || u.isDowned || u.isBlowThrown;
        alive += 0.1;
        if (down) { downTime += 0.1; if (!was.get(u)) { downs++; since.set(u, t); } longest = Math.max(longest, (t - since.get(u)) / 10); }
        was.set(u, down);
      }
      if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
    }
    const live = g.listLiveUnits();
    const hp = (team) => live.filter((x) => x.team === team).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
    const log = g.swingLog(true);
    return { margin: hp(0) / Math.max(1, m0) - hp(1) / Math.max(1, m1), downs, downTime, alive, longest, falls: log.falls, soft: log.softHandovers };
  }, [red, blue, swing, falls, seconds, tune ?? null]);
  await page.close();
  return r;
};
const jobs = pairs.flatMap(([red, blue]) => MODES.flatMap(([name, swing, falls, tune]) => Array.from({ length: seeds }, (_, seed) => ({ red, blue, name, swing, falls, tune, seed }))));
const results = new Map();
const queue = jobs.slice();
const work = async () => { for (let j; (j = queue.shift()); ) results.set(j, await fight(j.red, j.blue, j.swing, j.falls, j.tune, j.seed)); };
await Promise.all(Array.from({ length: +atOnce }, work));
const total = Object.fromEntries(MODES.map(([n]) => [n, { downs: 0, downTime: 0, alive: 0, body: 0, steps: 0, flips: 0 }]));
for (const [red, blue] of pairs) {
  console.log(`${red} > ${blue}`);
  for (const j of jobs.filter((j) => j.red === red && j.blue === blue)) {
    const r = results.get(j);
    total[j.name].downs += r.downs; total[j.name].downTime += r.downTime; total[j.name].alive += r.alive; total[j.name].body += r.falls.falls; total[j.name].steps += r.falls.steps;
    const base = results.get(jobs.find((k) => k.red === red && k.blue === blue && k.seed === j.seed && k.name === MODES[0][0]));
    if (Math.sign(Math.round(base.margin * 10)) !== Math.sign(Math.round(r.margin * 10))) total[j.name].flips++;
    if (process.env.QUIET) continue;
    console.log(`  ${j.name.padEnd(7)} margin ${r.margin.toFixed(2).padStart(5)} | went down ${String(r.downs).padStart(3)} (${(60 * r.downs / Math.max(1, r.alive)).toFixed(1)} a man-minute), down ${(100 * r.downTime / Math.max(1, r.alive)).toFixed(0)}% of the time, longest ${r.longest.toFixed(1)} s | body falls ${r.falls.falls}, steps ${r.falls.steps}, most lean ${r.falls.most.toFixed(2)} of reach, soft handovers ${r.soft}`);
  }
}
for (const [n, t] of Object.entries(total)) console.log(`${n.padEnd(7)} all fights: went down ${t.downs} (${(60 * t.downs / Math.max(1, t.alive)).toFixed(1)} a man-minute), down ${(100 * t.downTime / Math.max(1, t.alive)).toFixed(0)}% of the time; body falls ${t.body}, steps ${t.steps}; ${t.flips} fights ended otherwise than ${MODES[0][0]}`);
await browser.close(); closeServer();
