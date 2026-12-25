// Systematic balance: every unit in spend-matched fights against a fixed set of reference units, scored on the health share each side has left.
//   node loop/scripts/balance/score.mjs <shard> <of> [--out <file>] [--units <ids, comma>] [--seeds N] [--first-seed N] [--scale X] [--cost C] [--url <base>]
// Serve a frozen build first (a tuning edit must not reload a running shard):
//   npm run build (in web/), copy web/dist to output/balance/dist, then: npx vite preview --outDir ../output/balance/dist --port 4173 --strictPort
//
// - Nothing is drawn (?headless=1): a drawn page paints a frame in software after every second of battle, ten times the battle's own work, and the
//   fights are the same to the last digit, but for the first on a page with some units, which is another deal of the same fight: what the first
//   drawn frame makes takes a few of the battle's random numbers (2026-12-24, 154 of 158 fights the same; a unit in 12 to 42 s, not 3 to 8 minutes).
// - Each unit gets a fresh page: the phase 4e sweep found results carried over from the units run before on the same page.
// - Spend is matched: the unit's count n and the reference's count m are picked so n*cost and m*refCost are within SPEND_TOL of each other,
//   with at least MIN_SPEND a side (or one unit, if it costs more) and at most MAX_HEADS a side. --scale X gives the reference side X times
//   the unit's spend (the break-even search). A pairing that cannot be matched inside those limits is skipped and listed.
// - Each pairing is fought from both sides, seeded by unit|reference|side|seed (0 up; --first-seed N starts at N: a fit is checked on fights it was not fitted on). 60 s at most; then the health shares left decide it.
// - A fight's margin is (unit's share of its starting health left) - (the reference side's); the score is the mean margin, and wins are
//   counted too (a win 1, an even share 0.5). Summons and riders (linked units) are not counted on either side.
// - --escort <id>:<count> (the mixed-army score): both sides also field the same escort, in a line ESCORT_X m out from the middle, in front of
//   the unit and the reference; the margin is then the whole armies' (escort included), so it measures what the unit adds to an army.
//   Archers and healers have no front line in a one-type army; this gives them one, the same on both sides.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const [shard = "0", of = "1"] = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"));
const BASE = opt("--url", "http://localhost:4173/MOVBattle/");
const seeds = +opt("--seeds", "1"), firstSeed = +opt("--first-seed", "0");
const scale = +opt("--scale", "1");
// --cost C: fight as if the unit cost C (the break-even search, breakeven.mjs): its count and the reference side are matched to that price
const costOverride = opt("--cost", null);
const out = opt("--out", null);
const escort = opt("--escort", null)?.split(":");
// --tune '<json>': numbers to change on the scored units' types in the page before they fight ({ "<id>": { maxHealth, damageMultiplier, ... } }; game.tuneUnit)
const tune = JSON.parse(opt("--tune", "{}"));
const ESCORT_X = 4.5;

export const REFERENCE_COST = { "tribal.clubber": 70, "ancient.hoplite": 180, "medieval.archer": 140, "dynasty.samurai": 140, "viking.berserker": 250, "renaissance.musketeer": 250, "medieval.knight": 650, "viking.jarl": 1500 };
export const REFERENCES = ["tribal.clubber", "ancient.hoplite", "medieval.archer", "dynasty.samurai", "viking.berserker", "renaissance.musketeer", "medieval.knight", "viking.jarl"];
const MIN_SPEND = 1500, MAX_HEADS = 40, SPEND_TOL = 0.06, WALL_CAP = 180000, HANG_MS = 300000;

/** Where a page's script is stuck: pause it through the debugger and read the top of the stack */
async function stackOf(page) {
  try {
    const cdp = await page.context().newCDPSession(page);
    const paused = new Promise((res) => cdp.once("Debugger.paused", res));
    await cdp.send("Debugger.enable");
    await cdp.send("Debugger.pause");
    const ev = await Promise.race([paused, new Promise((res) => setTimeout(() => res(null), 20000))]);
    if (!ev) return "(could not pause)";
    return ev.callFrames.slice(0, 14).map((f) => `  ${f.functionName || "(anonymous)"} ${f.url.split("/").pop()}:${f.location.lineNumber + 1}:${f.location.columnNumber + 1}`).join("\n");
  } catch (e) { return `(stack failed: ${e.message})`; }
}

/** Counts for a pairing: the smallest n with spend >= MIN_SPEND whose matched m lands within SPEND_TOL; null if none fits under MAX_HEADS */
export function match(cost, refCost, k = 1) {
  for (let n = 1; n <= MAX_HEADS; n++) {
    const spend = n * cost;
    if (spend < MIN_SPEND && n < MAX_HEADS) continue;
    const m = Math.round((spend * k) / refCost);
    if (m < 1 || m > MAX_HEADS) continue;
    if (Math.abs(m * refCost - spend * k) / (spend * k) <= SPEND_TOL) return { n, m, spend, refSpend: m * refCost };
  }
  return null;
}

const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ viewport: { width: 500, height: 400 } });
await context.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });

async function freshPage() {
  const page = await context.newPage();
  page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
  page.on("console", (m) => { if (m.text().startsWith("trace ")) console.error(new Date().toISOString().slice(11, 19), m.text()); });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${BASE}?headless=1&art=wood&mapart=wood`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  await page.evaluate((t) => { for (const [id, patch] of Object.entries(t)) if (!window.game.tuneUnit(id, patch)) throw new Error("no unit " + id); }, tune);
  return page;
}

let page = await freshPage();
const defs = await page.evaluate(() => window.game.listUnitDefinitions().map((u) => ({ id: u.id, cost: u.cost, archetype: u.archetype })));
const costOf = Object.fromEntries(defs.map((d) => [d.id, d.cost]));
// The references fight at the prices the pass was measured at, whatever the roster says now: repricing one (the Archer, 2026-12-11) leaves
// every other unit's score where it was
for (const [id, cost] of Object.entries(REFERENCE_COST)) costOf[id] = cost;
const only = opt("--units", null)?.split(",");
let units = (only ? defs.filter((d) => only.includes(d.id)) : defs.filter((d) => d.cost > 0)).filter((_, i) => i % +of === +shard);
const done = new Set(out && fs.existsSync(out) ? fs.readFileSync(out, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l).id) : []);
if (costOverride) units = units.map((u) => ({ ...u, cost: +costOverride }));
if (out) fs.mkdirSync(path.dirname(out), { recursive: true });

let first = true;
for (const u of units) {
  if (done.has(u.id)) continue;
  if (!first) { await page.close(); page = await freshPage(); }
  first = false;
  const t0 = Date.now();
  const pairings = [];
  const skipped = [];
  for (const ref of REFERENCES) {
    const counts = match(u.cost, costOf[ref], scale);
    if (!counts) { skipped.push(ref); continue; }
    for (let side = 0; side < 2; side++) for (let s = firstSeed; s < firstSeed + seeds; s++) pairings.push({ ref, side, seed: s, ...counts });
  }
  const fights = [];
  for (const pairing of pairings) {
    const fight = page.evaluate(([unit, p, trace, wallCap, esc, ESCORT_X]) => {
      const g = window.game;
      let h = 2166136261;
      for (const ch of `${unit}|${p.ref}|${p.side}|${p.seed}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
      let seed = h >>> 0;
      Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      g.resetBattle(); g.resetClock(); g.restartIds();
      const us = p.side, them = 1 - p.side;
      const place = (id, team, count) => {
        for (let i = 0; i < count; i++) g.spawnUnit(id, team, { x: (team === 0 ? -8 : 8) + (team === 0 ? -1 : 1) * Math.floor(i / 8) * 1.4, z: -4.9 + (i % 8) * 1.4 });
      };
      place(unit, us, p.n); place(p.ref, them, p.m);
      if (esc) for (const team of [0, 1]) for (let i = 0; i < esc.count; i++) {
        const row = Math.floor(i / 10), across = Math.min(10, esc.count - row * 10);
        g.spawnUnit(esc.id, team, { x: (team === 0 ? -1 : 1) * (ESCORT_X + row * 1.2), z: (i % 10 - (across - 1) / 2) * 1.2 });
      }
      const counted = () => g.listLiveUnits().filter((x) => !x.linkedParent);
      const max = (t) => counted().filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0);
      const m0 = max(us), m1 = max(them);
      g.startBattleImmediate();
      let secs = 0;
      // A fight that takes over WALL_CAP ms of real time is stopped where it stands and marked (the Fan Bearer's blew men 250 m off and ran for hours)
      const wall0 = performance.now();
      let timedOut = false;
      for (; secs < 60; secs++) {
        const s0 = performance.now();
        window.advanceTime(1000);
        if (trace) console.log(`trace ${unit} v ${p.ref} side ${p.side}: ${secs + 1}s took ${Math.round(performance.now() - s0)} ms, ${counted().length} standing`);
        const live = counted();
        if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
        if (performance.now() - wall0 > wallCap) { timedOut = true; break; }
      }
      const live = counted();
      const hp = (t) => live.filter((x) => x.team === t).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
      const s0 = hp(us) / Math.max(1, m0), s1 = hp(them) / Math.max(1, m1);
      return { ref: p.ref, side: p.side, seed: p.seed, n: p.n, m: p.m, spend: p.spend, refSpend: p.refSpend, margin: +(s0 - s1).toFixed(3), secs: secs + 1, ...(timedOut ? { timedOut: true } : {}) };
    }, [u.id, pairing, !!process.env.BALANCE_TRACE, WALL_CAP, escort ? { id: escort[0], count: +escort[1] } : null, ESCORT_X]);
    let hang;
    const result = await Promise.race([fight, new Promise((res) => { hang = setTimeout(() => res(null), HANG_MS); })]);
    clearTimeout(hang); // left running, it kept the process (and fit.mjs, which waits for it) HANG_MS longer than its last fight
    if (result) { fights.push(result); continue; }
    // The page did not come back: say where its script is stuck, count the fight as hung (no score), and go on with a fresh page
    const where = await stackOf(page);
    console.error(`HUNG ${u.id} v ${pairing.ref} side ${pairing.side}:\n${where}`);
    fights.push({ ref: pairing.ref, side: pairing.side, seed: pairing.seed, hung: true, where });
    await page.close().catch(() => {});
    page = await freshPage();
  }
  const scoredFights = fights.filter((f) => !f.hung);
  const margin = scoredFights.reduce((s, f) => s + f.margin, 0) / Math.max(1, scoredFights.length);
  const wins = scoredFights.reduce((s, f) => s + (f.margin > 0 ? 1 : f.margin < 0 ? 0 : 0.5), 0);
  const timeouts = fights.filter((f) => f.timedOut).length, hung = fights.filter((f) => f.hung).length;
  const line = JSON.stringify({ id: u.id, ...(escort ? { escort: escort.join(":") } : {}), ...(Object.keys(tune).length ? { tune } : {}), timeouts, hung, cost: u.cost, archetype: u.archetype, scale, margin: +margin.toFixed(3), wins, fights: scoredFights.length, skipped, wall: Math.round((Date.now() - t0) / 1000), detail: fights });
  console.log(line);
  if (out) fs.appendFileSync(out, line + "\n");
}
await browser.close();
