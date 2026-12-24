// How much harm each unit of the shop does and to how many at once, measured in battles, for the board that says what a unit is (web/src/ui/unitBoard.ts):
// worked out from the roster's numbers it would be wrong for every second one (bursts, blasts, bites, burns, what his summons do). Twice each:
// - harm a second to one man, who stands still, never strikes, and is made whole again as he is hurt (600 health, since some abilities take a share of it);
// - how many he hurts at once, among twenty men of 300 who walk up to him and never strike either: the men hurt within a quarter of a second, on the whole.
// Who will not go up to a man who only stands there (the Halberd, a bearer) is worked out from the crowd; who strikes once and no more has his one blow.
//   node loop/scripts/unit-damage.mjs [--write]       writes web/src/data/unitDamage.ts; without it only prints
//   ONLY=id,id   JOBS=12 pages at once   SEEDS=2   URL=... or SNAP=1 as physics-soft/server.mjs
// Run it after a balance pass or a new unit, before the build that goes out. Under two minutes.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gameServer } from "./physics-soft/server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../web/src/data/unitDamage.ts");
const seeds = +(process.env.SEEDS ?? 2), since = Date.now();
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });

let queue = null;
const found = new Map();
await Promise.all(Array.from({ length: +(process.env.JOBS ?? 12) }, async () => {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
  await page.goto(`${url}?headless=1`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 300000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  const ids = process.env.ONLY?.split(",") ?? await page.evaluate(() => window.game.listUnitDefinitions().filter((u) => !u.hidden).map((u) => u.id));
  queue ??= ids.slice();
  while (queue.length) {
    const id = queue.shift();
    const runs = await page.evaluate(([id, seeds]) => {
      const g = window.game, out = [];
      // (a squire stands for all: neither shield nor long weapon; his numbers are put back at once, or a Present Elf's own squires would have them)
      const target = "medieval.squire", was = g.listUnitDefinitions().find((u) => u.id === target).maxHealth;
      const field = (seed, health, at) => {
        let h = 2166136261;
        for (const ch of `${id}|${seed}|${at.length}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
        let s = h >>> 0;
        Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        g.resetBattle(); g.resetClock(); g.restartIds();
        const he = g.spawnUnit(id, 0, { x: -5, z: 0 });
        g.tuneUnit(target, { maxHealth: health });
        const men = at.map(([x, z]) => g.spawnUnit(target, 1, { x, z }));
        g.tuneUnit(target, { maxHealth: was });
        for (const m of men) m.canAttack = () => false;
        return { he, men };
      };
      for (let seed = 0; seed < seeds; seed++) {
        // one man, out of a short reach and inside a long one
        const one = field(seed, 600, [[3, 0]]), man = one.men[0], harm = [];
        man.moveTo = () => {};
        man.applyDamage = ((hurt) => function (damage, impulse, ranged) {
          if (damage > 0) harm.push([g.getWorldTime(), damage]);
          man._currentHealth = 1e9; const r = hurt.call(man, damage, impulse, ranged); man._currentHealth = 600; return r;
        })(man.applyDamage);
        g.startBattleImmediate();
        for (let t = 0; t < 70 && g.listLiveUnits().includes(one.he); t += 0.1) { window.advanceTime(100); if (harm.length && g.getWorldTime() - harm[0][0] > 30) break; }
        // From the first blow to the last, the first left out: it only starts the clock. A blow is all that comes within a fifth of a second
        const blows = [];
        for (const [t, d] of harm) { const b = blows.at(-1); if (b && t - b[0] < 0.2) b[1] += d; else blows.push([t, d]); }
        const all = blows.reduce((sum, b) => sum + b[1], 0), span = blows.length > 1 ? blows.at(-1)[0] - blows[0][0] : 0;
        // a crowd
        const crowd = field(seed, 300, Array.from({ length: 20 }, (_, i) => [2 + Math.floor(i / 5) * 1.3, -2.6 + (i % 5) * 1.3])), hurt = [];
        for (const m of crowd.men) m.applyDamage = ((f) => function (damage, impulse, ranged) { if (damage > 0 && !m.isDead) hurt.push([g.getWorldTime(), m, Math.min(damage, m.currentHealth)]); return f.call(m, damage, impulse, ranged); })(m.applyDamage);
        g.startBattleImmediate();
        for (let t = 0; t < 40 && g.listLiveUnits().includes(crowd.he); t += 0.1) {
          window.advanceTime(100);
          if (hurt.length && (g.getWorldTime() - hurt[0][0] > 15 || crowd.men.filter((m) => m.isDead).length > 12)) break;
        }
        const times = [];
        for (let i = 0; i < hurt.length;) { const met = new Set(), t = hurt[i][0]; while (i < hurt.length && hurt[i][0] - t < 0.25) met.add(hurt[i++][1]); times.push(met.size); }
        const men = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0, long = hurt.length ? hurt.at(-1)[0] - hurt[0][0] : 0;
        const harmed = hurt.filter((h) => h[0] - hurt[0][0] > 0.25).reduce((sum, h) => sum + h[2], 0);
        out.push({ blows: blows.length, first: blows[0]?.[1] ?? 0, one: span > 0 ? (all - blows[0][1]) / span : 0, men, each: long > 3 ? harmed / long / men : 0 });
      }
      return out;
    }, [id, seeds]);
    found.set(id, runs);
  }
  await page.close();
}));
await browser.close(); close();

const mean = (runs, f) => runs.reduce((sum, r) => sum + f(r), 0) / runs.length;
const round = (v) => (v < 10 ? Math.round(v * 2) / 2 : v < 100 ? Math.round(v) : Math.round(v / 5) * 5);
const rows = [...found].map(([id, runs]) => {
  const blows = mean(runs, (r) => r.blows);
  return { id, one: mean(runs, (r) => (blows > 1 ? r.one : r.each)), men: mean(runs, (r) => r.men), blow: mean(runs, (r) => r.first), blows };
});
for (const r of rows.slice().sort((a, b) => b.one - a.one)) console.log(`${r.id.padEnd(28)} ${String(round(r.one)).padStart(6)}/s   ${r.men.toFixed(1).padStart(4)} men at once   first blow ${r.blow.toFixed(0).padStart(5)}, ${r.blows.toFixed(0)} blows`);
if (process.argv.includes("--write")) {
  const lines = rows.map((r) => `  "${r.id}": [${round(r.one)}, ${r.men.toFixed(1)}, ${round(r.blow)}],`);
  fs.writeFileSync(file, `// Written by loop/scripts/unit-damage.mjs, which says how it is measured: the harm a unit of the shop does a second to one man, how many it hurts at once in\n// the thick of a crowd, and the harm of its first blow, for those who strike but once.\nexport const UNIT_DAMAGE: Record<string, readonly [perSecond: number, atOnce: number, firstBlow: number]> = {\n${lines.join("\n")}\n};\n`);
  console.log(`wrote ${file}`);
}
console.log(`${found.size} units, ${seeds} battles of each kind (${((Date.now() - since) / 1000).toFixed(0)} s)`);
