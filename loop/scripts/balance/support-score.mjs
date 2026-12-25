// What a support (a healer, a bearer, a cheerleader, one who throws others into the fight) is worth in an army: what he costs against the same coins in ordinary men.
//   node loop/scripts/balance/support-score.mjs <ids, comma> --url <base> --out <dir> [--k 2,6] [--at 0.5,1,1.5,2.5] [--seeds 1] [--first-seed 0] [--pages 12] [--cost <id>:<price>,...]
//     [--tune '<json>'] [--armies "hoplites,shooters,samurai,hero"] [--secs 120] [--tell]
// Serve a frozen build first (see score.mjs). About 200 fights a minute at twelve pages; every fight is kept in <dir>, so asking again adds to it. --tell only reads what is there.
//
// - Both sides field the same army (ARMIES, about 2,000 coins; --armies takes others in words, "1 medieval.king + 3 ancient.hoplite"). One adds k of the support, the other ordinary men (ORDINARY, each worth his price by score.mjs) for `at` times what those k
//   cost. Where the two come out even is what the k are worth. A share of a man is a man in that share of the fights.
// - The margin is the share of its starting health one side has left less the other's, over those who stood there at the start: what a support throws or calls is what he adds, not what he
//   is scored on. A fight has the two minutes a battle has.
// - The army stands in rows of ten from 4.5 m out; who fights hand to hand is added right behind it, who shoots, casts or heals 4 m behind that. (Until 24 December 2026 all were added
//   there, and the rings of the two bearers, 3 m wide, never held the front rank.)
// - Ordinary men added the same way are the check of the yardstick: they ought to come out at about what they cost.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : f; };
const ids = (args[0]?.startsWith("--") ? "" : args[0] ?? "").split(",").filter(Boolean);
const BASE = opt("url", "http://localhost:4173/MOVBattle/"), dir = opt("out", "output/balance/support");
const KS = opt("k", "2,6").split(",").map(Number), ATS = opt("at", "0.5,1,1.5,2.5").split(",").map(Number);
const SEEDS = +opt("seeds", "1"), FIRST = +opt("first-seed", "0"), PAGES = +opt("pages", "12"), SECS = +opt("secs", "120");
const COST = Object.fromEntries((opt("cost", "") || "").split(",").filter(Boolean).map((c) => { const i = c.lastIndexOf(":"); return [c.slice(0, i), +c.slice(i + 1)]; }));
const tune = JSON.parse(opt("tune", "{}")), HANG_MS = 300000;
const ARMIES = {
  hoplites: [["ancient.hoplite", 9]],
  shooters: [["ancient.hoplite", 6], ["medieval.archer", 6]],
  samurai: [["dynasty.samurai", 10]],
  hero: [["viking.jarl", 1], ["ancient.hoplite", 2]],
};
const armies = opt("armies", Object.keys(ARMIES).join(",")).split(",").map((a) => a.trim());
for (const a of armies) ARMIES[a] ??= a.split("+").map((g) => { const [n, id] = g.trim().split(" "); return [id, +n]; });
const ORDINARY = ["tribal.clubber", "medieval.archer", "dynasty.samurai", "ancient.hoplite", "viking.berserker", "renaissance.musketeer"];
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
fs.mkdirSync(dir, { recursive: true });

const file = (id, k) => path.join(dir, `${id}~${k}.jsonl`);
const read = (id, k) => (fs.existsSync(file(id, k)) ? fs.readFileSync(file(id, k), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);

if (!args.includes("--tell")) {
  const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const freshPage = async () => {
    const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
    page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
    await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
    await page.routeWebSocket(/.*/, () => {});
    await page.goto(`${BASE}?headless=1&art=wood&mapart=wood`, { waitUntil: "load", timeout: 600000 });
    await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
    await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
    await page.evaluate((t) => { for (const [id, patch] of Object.entries(t)) if (!window.game.tuneUnit(id, patch)) throw new Error("no unit " + id); }, tune);
    return page;
  };
  const first = await freshPage();
  const defs = Object.fromEntries((await first.evaluate(() => window.game.listUnitDefinitions())).map((u) => [u.id, u]));
  const queue = [];
  for (const id of ids) for (const k of KS) {
    if (!defs[id]) { console.error(`no unit ${id}`); continue; }
    const cost = COST[id] ?? defs[id].cost, done = new Set(read(id, k).map((f) => f.tag));
    for (let seed = FIRST; seed < FIRST + SEEDS; seed++) for (const at of ATS) for (const [o, alt] of ORDINARY.entries()) {
      let j = 0;
      for (const army of armies) for (let side = 0; side < 2; side++) {
        // so many of the ordinary men that on average they cost just what they ought to
        const want = (at * k * cost) / defs[alt].cost, u = ((hash(`${id}|${k}|${at}|${alt}`) % 1000) / 1000 + (j++ + 8 * seed) * 0.6180339887) % 1, m = Math.floor(want + u);
        const tag = `${id}|${k}|${army}|${at}|${alt}|${side}|${seed}`;
        if (!done.has(tag)) queue.push({ tag, id, k, cost, army, at, alt, m, side, seed });
      }
    }
  }
  // all units at once, so that a look at any time shows something of each
  queue.sort((a, b) => a.seed - b.seed || hash(a.tag) - hash(b.tag));
  const all = queue.length, since = Date.now();
  let lost = 0;
  const work = async (page) => {
    while (queue.length) {
      const q = queue.shift();
      const place = [...ARMIES[q.army].map(([id, n]) => [id, n, 0]), [q.id, q.k, 1], [q.alt, q.m, 2]].map(([id, n, whose]) => ({ id, n, whose, back: whose > 0 && defs[id].engageRange > 4 }));
      const run = page.evaluate(([tag, place, us, SECS]) => {
        const g = window.game;
        let h = 2166136261;
        for (const ch of tag) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
        let seed = h >>> 0;
        Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        g.resetBattle(); g.resetClock(); g.restartIds();
        for (const team of [0, 1]) {
          const sign = team === 0 ? -1 : 1, base = place.filter((p) => p.whose === 0), rows = Math.ceil(base.reduce((s, p) => s + p.n, 0) / 10);
          let i = 0;
          for (const p of base) for (let c = 0; c < p.n; c++, i++) g.spawnUnit(p.id, team, { x: sign * (4.5 + Math.floor(i / 10) * 1.4), z: ((i % 10) - 4.5) * 1.2 });
          for (const p of place) if (p.whose === (team === us ? 1 : 2)) for (let c = 0; c < p.n; c++) {
            const row = Math.floor(c / 8), across = Math.min(8, p.n - row * 8);
            g.spawnUnit(p.id, team, { x: sign * ((p.back ? 8.5 : 4.5 + rows * 1.4) + row * 1.4), z: ((c % 8) - (across - 1) / 2) * 1.4 });
          }
        }
        const start = g.listLiveUnits().filter((x) => !x.linkedParent), started = new Set(start);
        const max = (t) => start.filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0), full = [max(0), max(1)];
        g.startBattleImmediate();
        const live = () => g.listLiveUnits().filter((x) => started.has(x));
        let secs = 0, now = live();
        while (secs < SECS && now.some((x) => x.team === 0) && now.some((x) => x.team === 1)) { window.advanceTime(1000); secs++; now = live(); }
        const share = (t) => now.filter((x) => x.team === t).reduce((s, x) => s + Math.max(0, x.currentHealth), 0) / Math.max(1, full[t]);
        return { margin: +(share(us) - share(1 - us)).toFixed(3), secs, left: [us, 1 - us].map((t) => now.filter((x) => x.team === t).length) };
      }, [q.tag, place, q.side, SECS]);
      let hang;
      const got = await Promise.race([run.catch(() => null), new Promise((res) => { hang = setTimeout(() => res(null), HANG_MS); })]);
      clearTimeout(hang);
      if (!got) { lost++; await page.close().catch(() => {}); page = await freshPage(); continue; }
      fs.appendFileSync(file(q.id, q.k), JSON.stringify({ tag: q.tag, cost: q.cost, army: q.army, V: ARMIES[q.army].reduce((s, [id, n]) => s + n * defs[id].cost, 0), at: q.at, alt: q.alt, m: q.m, side: q.side, seed: q.seed, ...got }) + "\n");
    }
  };
  await Promise.all([work(first), ...Array.from({ length: Math.min(PAGES, all) - 1 }, async () => work(await freshPage()))]);
  await browser.close();
  console.log(`${all - lost} fights in ${Math.round((Date.now() - since) / 1000)} s${lost ? `, ${lost} never came back` : ""}`);
}

/**
 * Where a support's fights come out even. By how much a side is ahead goes with the logarithm of what the two have: margin = TOP * tanh(c / TOP * ln((V + W) / (V + x))), V the army, x the other side's
 * additions, W what the k are worth, both in coins; W and the steepness c are those that fit all the fights best. Its error is from fitting it again to the fights drawn at random with replacement.
 */
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, err = (l) => Math.sqrt(l.reduce((s, x) => s + (x - mean(l)) ** 2, 0) / Math.max(1, l.length - 1) / l.length);
const TOP = 0.9;
function worth(fights, k) {
  const V = mean(fights.map((f) => f.V ?? 2000));
  const fit = (list) => {
    const bins = new Map();
    for (const f of list) { const x = f.at * k * f.cost, b = bins.get(x) ?? { x, s: 0, n: 0 }; b.s += f.margin; b.n++; bins.set(x, b); }
    let best = null;
    for (let lnW = Math.log(V * 0.5); lnW < Math.log(V * 12); lnW += 0.01) for (let c = 0.6; c <= 3.01; c += 0.3) {
      let e = 0;
      for (const b of bins.values()) e += b.n * (b.s / b.n - TOP * Math.tanh((c / TOP) * (lnW - Math.log(V + b.x)))) ** 2;
      if (!best || e < best.e) best = { e, W: Math.exp(lnW) - V, c };
    }
    return best;
  };
  const got = fit(fights);
  let seed = 1; const random = () => ((seed = (Math.imul(seed, 48271) >>> 0) % 2147483647) / 2147483647);
  const again = Array.from({ length: 60 }, () => fit(Array.from({ length: fights.length }, () => fights[Math.floor(random() * fights.length)])).W / k).sort((a, b) => a - b);
  return { each: got.W / k, c: got.c, lo: again[Math.floor(again.length * 0.16)], hi: again[Math.floor(again.length * 0.84)] };
}
const sign = (x) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}`;
for (const id of ids) for (const k of KS) {
  const fights = read(id, k).filter((f) => armies.includes(f.army));
  if (!fights.length) continue;
  const w = worth(fights, k), ats = [...new Set(fights.map((f) => f.at))].sort((a, b) => a - b);
  console.log(`${id} x${k} at ${fights[0].cost}: worth ${w.each.toFixed(0)} each (${w.lo.toFixed(0)} to ${w.hi.toFixed(0)})   ${ats.map((at) => { const l = fights.filter((f) => f.at === at).map((f) => f.margin); return `x${at} ${sign(mean(l))}±${err(l).toFixed(2)}`; }).join("  ")}   ${fights.length} fights, ${fights.filter((f) => f.secs >= SECS).length} ran out of time`);
  console.log(`    ${[...new Set(fights.map((f) => f.army))].map((a) => { const l = fights.filter((f) => f.army === a), v = worth(l, k); return `${a} ${v.each.toFixed(0)} (${v.lo.toFixed(0)}-${v.hi.toFixed(0)})`; }).join("   ")}`);
}
