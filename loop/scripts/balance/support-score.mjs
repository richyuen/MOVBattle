// What a support unit (a healer, a banner, a cheerleader, a summoner) is worth added to an army.
//   node loop/scripts/balance/support-score.mjs <ids, comma> [--seeds N] [--url <base>] [--out <file>]
// Serve a frozen build first (see score.mjs).
//
// Each base army fights itself: one side adds k of the support (k * cost near ADD_SPEND), the other adds m hoplites instead. Fought for
// several m around the support's own price (m0 = k * cost / 180) and from both sides, the margin (health share left, the units on the
// field at the start only: summons are what the support adds, not what it is scored on) falls as m rises; where it crosses 0 is the
// number of hoplites the k supports are worth, so the support's break-even price is m* * 180 / k. Each base army gives its own price;
// the line also gives the mean.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const ids = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"))[0]?.split(",") ?? [];
const BASE = opt("--url", "http://localhost:4173/MOVBattle/");
const seeds = +opt("--seeds", "2");
const out = opt("--out", null);
const HOPLITE = "ancient.hoplite", HOPLITE_COST = 180, ADD_SPEND = 1500;
// the armies the support is added to: a melee line, and a line with archers behind it
const ARMIES = {
  melee: [[HOPLITE, 16]],
  mixed: [[HOPLITE, 10], ["medieval.archer", 8]],
  // no shields: hoplites block missiles and are slow to kill, which may under-rate crows and summons and over-rate healing
  samurai: [["dynasty.samurai", 16]],
};
const M_STEPS = [0, 0.5, 1, 1.5, 2];
// when the margin is still above 0 at the last step, the grid goes on up to this many times m0
const M_MAX = 5;

const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ viewport: { width: 500, height: 400 } });
await context.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
async function freshPage() {
  const page = await context.newPage();
  page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${BASE}?art=wood&mapart=wood`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  return page;
}

if (out) fs.mkdirSync(path.dirname(out), { recursive: true });
let page = await freshPage();
const costOf = Object.fromEntries(await page.evaluate(() => window.game.listUnitDefinitions().map((u) => [u.id, u.cost])));

for (const id of ids) {
  const cost = costOf[id];
  if (!cost) { console.error(`no unit ${id}`); continue; }
  const k = Math.max(1, Math.round(ADD_SPEND / cost));
  const m0 = (k * cost) / HOPLITE_COST;
  const ms = [...new Set(M_STEPS.map((s) => Math.round(s * m0)))];
  const result = { id, cost, k, m0: +m0.toFixed(2), armies: {} };
  for (const [armyName, army] of Object.entries(ARMIES)) {
    const curve = [];
    const grid = [...ms];
    for (let gi = 0; gi < grid.length; gi++) {
      const m = grid[gi];
      let sum = 0, n = 0; const all = [], capped = [];
      for (let side = 0; side < 2; side++) for (let s = 0; s < seeds; s++) {
        const margin = await page.evaluate(([id, k, m, army, side, seedTag]) => {
          const g = window.game;
          let h = 2166136261;
          for (const ch of seedTag) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
          let seed = h >>> 0;
          Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
          g.resetBattle(); g.resetClock(); g.restartIds();
          const us = side, them = 1 - side;
          const sign = (t) => (t === 0 ? -1 : 1);
          // the base army in lines 4.5 m out and back, ten across
          for (const team of [0, 1]) {
            let i = 0;
            for (const [uid, count] of army) for (let c = 0; c < count; c++, i++) {
              const row = Math.floor(i / 10);
              g.spawnUnit(uid, team, { x: sign(team) * (4.5 + row * 1.4), z: ((i % 10) - 4.5) * 1.2 });
            }
          }
          // the additions behind it: the supports on one side, the hoplites on the other
          const extra = (uid, team, count) => { for (let i = 0; i < count; i++) g.spawnUnit(uid, team, { x: sign(team) * (8.5 + Math.floor(i / 8) * 1.4), z: ((i % 8) - 3.5) * 1.4 }); };
          extra(id, us, k); extra("ancient.hoplite", them, m);
          const start = g.listLiveUnits().filter((x) => !x.linkedParent);
          const started = new Set(start);
          const max = (t) => start.filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0);
          const m0 = max(us), m1 = max(them);
          g.startBattleImmediate();
          let secs = 0;
          for (; secs < 60; secs++) {
            window.advanceTime(1000);
            const live = g.listLiveUnits().filter((x) => started.has(x));
            if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
          }
          const live = g.listLiveUnits().filter((x) => started.has(x));
          const hp = (t) => live.filter((x) => x.team === t).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
          return { margin: +(hp(us) / Math.max(1, m0) - hp(them) / Math.max(1, m1)).toFixed(3), capped: secs >= 60 };
        }, [id, k, m, army, side, `${id}|${armyName}|${m}|${side}|${s}`]);
        sum += margin.margin; n++; all.push(margin.margin); if (margin.capped) capped.push(margin.margin);
      }
      const mean = sum / n, sd = Math.sqrt(all.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, n - 1));
      curve.push({ m, margin: +mean.toFixed(3), sd: +sd.toFixed(3), capped: capped.length });
      console.log(`${id} x${k} + ${armyName} v +${m} hoplites: ${mean.toFixed(3)} (sd ${sd.toFixed(3)}, ${capped.length} at the 60 s cap)`);
      if (gi === grid.length - 1 && mean > 0 && m < M_MAX * m0) grid.push(Math.round(m + 0.5 * m0 + 1));
    }
    // where the margin crosses 0: a least-squares line through the points that are not saturated (|margin| < 0.9: one side wiped out
    // untouched says only that the true crossing is elsewhere); null when the line does not fall or no point is below 0 (no crossing seen)
    const pts = curve.filter((c) => Math.abs(c.margin) < 0.9);
    let mStar = null;
    if (pts.length >= 2 && curve.some((c) => c.margin < 0)) {
      const mx = pts.reduce((s, c) => s + c.m, 0) / pts.length, my = pts.reduce((s, c) => s + c.margin, 0) / pts.length;
      const slope = pts.reduce((s, c) => s + (c.m - mx) * (c.margin - my), 0) / pts.reduce((s, c) => s + (c.m - mx) ** 2, 0);
      if (slope < 0) mStar = Math.max(0, mx - my / slope);
    }
    // the user's own test: the margin with the support against its own price in hoplites
    const atPrice = curve.reduce((best, c) => (Math.abs(c.m - m0) < Math.abs(best.m - m0) ? c : best));
    result.armies[armyName] = { curve, atPrice: { m: atPrice.m, margin: atPrice.margin }, mStar: mStar === null ? null : +mStar.toFixed(2), price: mStar === null ? null : Math.round((mStar * HOPLITE_COST) / k) };
  }
  const prices = Object.values(result.armies).map((a) => a.price).filter((p) => p !== null);
  result.price = prices.length ? Math.round(prices.reduce((s, p) => s + p, 0) / prices.length) : null;
  const line = JSON.stringify(result);
  console.log(line);
  if (out) fs.appendFileSync(out, line + "\n");
  await page.close(); page = await freshPage();
}
await browser.close();
