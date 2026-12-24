// The ready-made battles (web/src/data/readyBattles.ts): can everyone in them stand where he is put, and is each a fair fight? Each is laid out as the page of battles
// lays it and fought some dozen times, on numbers of its own every time.
//   node loop/scripts/ready-battles.mjs        RUNS=12   ONLY=part of a name   JOBS=14 pages at once   URL=... or SNAP=1 as physics-soft/server.mjs
// Prints for each: how often red won, how long it took, and what was left of the winners. Wants every battle won by either side at least one time in five, over
// before the two minutes a battle has, and no man left out. About a minute.
import { createRequire } from "node:module";
import { gameServer } from "./physics-soft/server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const runs = +(process.env.RUNS ?? 12), since = Date.now();
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
let queue = null;
const found = [];
await Promise.all(Array.from({ length: +(process.env.JOBS ?? 14) }, async () => {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
  await page.goto(`${url}?headless=1`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 300000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  const names = await page.evaluate(() => window.game.readyBattles().map((b) => b.name));
  queue ??= names.flatMap((name, n) => (process.env.ONLY && !name.includes(process.env.ONLY) ? [] : Array.from({ length: runs }, (_, run) => ({ n, name, run }))));
  while (queue.length) {
    const job = queue.shift();
    found.push({ ...job, ...await page.evaluate(({ n, run }) => {
      const g = window.game, battle = g.readyBattles()[n];
      let s = (Math.imul(n * 1000 + run + 1, 2654435761) ^ 0x5bd1e995) >>> 0;
      Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const left = g.layBattle(battle), cost = new Map(g.listUnitDefinitions().map((u) => [u.id, u.cost]));
      const men = g.placedMen(), out = battle.men.filter((m) => !men.some((p) => p.id === m.id && p.team === m.team && Math.hypot(p.x - m.x, p.z - m.z) < 0.02)).map((m) => `${m.id} at ${m.x}, ${m.z}`), worth = [0, 1].map((team) => men.filter((m) => m.team === team).reduce((sum, m) => sum + cost.get(m.id), 0));
      g.resetClock(); g.restartIds();
      g.startBattleImmediate();
      const state = () => JSON.parse(window.render_game_to_text());
      let t = 0;
      const alive = () => { const c = [0, 0]; for (const u of g.listLiveUnits()) if (!u.linkedParent) c[u.team]++; return c; };
      let now = alive();
      for (; t < 125 && now[0] > 0 && now[1] > 0; t += 0.5) { window.advanceTime(500); now = alive(); }
      return { left, out, men: [0, 1].map((team) => men.filter((m) => m.team === team).length), worth, t, now, red: now[1] === 0 && now[0] > 0 };
    }, job) });
  }
  await page.close();
}));
let bad = 0;
for (const name of [...new Set(found.sort((a, b) => a.n - b.n).map((f) => f.name))]) {
  const of = found.filter((f) => f.name === name), wins = of.filter((f) => f.red).length, mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const wrong = [];
  if (of[0].left) wrong.push(`${of[0].left} left out: ${of[0].out.slice(0, 5).join("; ")}`);
  if (wins < of.length / 5 || wins > (of.length * 4) / 5) wrong.push("one-sided");
  if (Math.max(...of.map((f) => f.t)) > 110) wrong.push("long");
  if (wrong.length) bad++;
  console.log(`${name.padEnd(38)} red won ${String(wins).padStart(2)} of ${of.length}   ${mean(of.map((f) => f.t)).toFixed(0).padStart(3)} s (${Math.min(...of.map((f) => f.t))} to ${Math.max(...of.map((f) => f.t))})   ${of[0].men.join(" against ")}, worth ${of[0].worth.join(" / ")}   left standing ${of.map((f) => (f.red ? `r${f.now[0]}` : `b${f.now[1]}`)).join(" ")}   ${wrong.join(", ")}`);
}
console.log(`${bad ? `${bad} to look at` : "all fair"}, ${Math.round((Date.now() - since) / 1000)} s`);
await browser.close();
await close?.();
process.exit(bad ? 1 : 0);
