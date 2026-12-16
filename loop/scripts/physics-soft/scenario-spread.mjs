// How far does a scenario's measure wander from battle to battle? Runs one scenario on many seeds (runScenarioCheck(name, seed)) and prints
// each named unit's distance from its start, with min, median and max, and how often the check passed.
//   node scenario-spread.mjs name [unitId,unitId...]      SEEDS=24, QUERY=extra page query; SNAP=1 builds the working tree
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const name = process.argv[2], ids = process.argv[3]?.split(",");
const seeds = Number(process.env.SEEDS ?? 24);
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.goto(`${gameUrl}?${process.env.QUERY ?? ""}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
// SETUP: script run in the page before the battles, e.g. "__simulation._holdShieldFrames = () => {}" for walls that do not hold
if (process.env.SETUP) await page.evaluate(process.env.SETUP);
const runs = await page.evaluate(([n, count]) => {
  const out = [];
  for (let s = 0; s <= count; s++) {
    const r = window.game.runScenarioCheck(n, s === 0 ? undefined : s * 2654435761 >>> 0);
    out.push({ seed: s === 0 ? "own" : s, passed: r.passed, failures: r.failures, units: r.state.units.map((u) => ({ id: u.id, team: u.team, x: u.x, z: u.z, push: u.collisionPushTotal })) });
  }
  return out;
}, [name, seeds]);
const start = Object.fromEntries((await page.evaluate((n) => window.game.getScenario?.(n)?.units ?? null, name) ?? []).map((u) => [u.unitId, u.position]));
const pick = ids ?? Object.keys(start);
const dist = {};
for (const r of runs) {
  const row = [];
  for (const id of pick) {
    const u = r.units.find((v) => v.id === id), p = start[id];
    if (!u || !p) { row.push(`${id} ?`); continue; }
    // back: along x away from the enemy (team 0 starts on the left and faces +x)
    const d = Math.hypot(u.x - p.x, u.z - p.z), back = (u.x - p.x) * (u.team === 0 ? -1 : 1);
    (dist[id] ??= []).push(d); (dist[id + " back"] ??= []).push(back); (dist[id + " push"] ??= []).push(u.push ?? NaN);
    row.push(`${id.split(".")[1]} ${d.toFixed(2)} (back ${back.toFixed(2)}, push ${(u.push ?? NaN).toFixed(1)})`);
  }
  console.log(`seed ${r.seed}: ${r.passed ? "pass" : "FAIL"}  ${row.join("  ")}${r.passed ? "" : "  | " + r.failures.join("; ").slice(0, 140)}`);
}
for (const [id, ds] of Object.entries(dist)) {
  const s = [...ds].sort((a, b) => a - b);
  console.log(`${id}: min ${s[0].toFixed(2)}, median ${s[s.length >> 1].toFixed(2)}, max ${s.at(-1).toFixed(2)}`);
}
console.log(`passed ${runs.filter((r) => r.passed).length} of ${runs.length}`);
await browser.close(); closeServer();
