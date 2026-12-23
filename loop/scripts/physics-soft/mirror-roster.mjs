// Every unit type fought in the worker (?mirror=1): do both sides build the same nodes, and does all a battle makes reach the page? Fights the
// roster in batches of 16 types against a mixed line, and prints what each batch warned of.
//   node mirror-roster.mjs [seconds a batch]     SHARD=1/3 runs a third; URL=... or SNAP=1 as server.mjs
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const seconds = +(process.argv[2] ?? 12), [shard, shards] = (process.env.SHARD ?? "1/1").split("/").map(Number);
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.goto(`${url}?mirror=1`, { waitUntil: "load", timeout: 120000 });
await page.waitForFunction(() => window.game?.mirrorStats?.().ready, undefined, { polling: 200, timeout: 120000 });
const ids = await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); return [...window.artUnits]; });
const batches = [];
for (let i = 0; i < ids.length; i += 16) batches.push(ids.slice(i, i + 16));
let bad = 0, n = 0;
for (const batch of batches.filter((_, i) => i % shards === shard - 1)) {
  n += batch.length;
  await page.evaluate((batch) => {
    const g = window.game;
    g.resetBattle();
    // The worker numbers its men and their boards from the first, and a round board is cut by its number: two of the riders put down here, whom only a battle
    // makes, would have a piece more or less than theirs (and are sent with their numbers when one does)
    g.restartIds();
    g.mirrorStats().scene.warnings.length = 0;
    window.__e0 = g.mirrorStats().errors.length;
    const line = ["ancient.hoplite", "medieval.archer", "viking.berserker", "medieval.knight"];
    batch.forEach((id, i) => { g.spawnUnit(id, 0, { x: -6 - Math.floor(i / 6) * 4, z: -10 + (i % 6) * 4 }); g.spawnUnit(line[i % 4], 1, { x: 5 + Math.floor(i / 8) * 2, z: -9 + (i % 8) * 2.4 }); });
    g.startBattleImmediate();
  }, batch);
  await page.waitForTimeout(seconds * 1000);
  const s = await page.evaluate(() => { const m = window.game.mirrorStats(); return { mine: m.mine, why: m.why, mismatched: m.mismatched, t: +m.worldTime.toFixed(1), summons: m.summons ?? 0, builtMs: m.builtMs, counts: [m.scene.meshes, m.scene.ps], warnings: [...new Set(m.scene.warnings.map((w) => w.replace(/[01]_[\w.]+_\w{4}_/g, "<man>_")))], errors: m.errors.slice(window.__e0).filter((e) => !e.startsWith("progress")) }; });
  const ok = s.mine && !s.mismatched && !s.warnings.length && !s.errors.length;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} ${batch[0]} .. ${batch[batch.length - 1]}: ${JSON.stringify(s)}`);
}
console.log(`${n} unit types, ${bad} batches with trouble`);
await browser.close(); close();
process.exit(bad ? 1 : 0);
