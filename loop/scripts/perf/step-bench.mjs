// The battle step's own cost, nothing drawn: a big battle (?headless=1, fixed Math.random, clock from 0) stepped by advanceTime, timing
// each 100 ms of battle, and a digest of the battle's state at the end, so a speed change can be proved to leave the battle as it was.
//   node step-bench.mjs [a side] [battle seconds]      PARAMS=extra query, PROFILE=1 (+PROFILE_OUT=file) for a CPU profile, RUNS=n repeats
//   SNAP=1 builds the working tree (SNAP=plain unminified, for a profile's names)
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { gameServer } from "../physics-soft/server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const side = +(process.argv[2] ?? 64), seconds = +(process.argv[3] ?? 20), runs = +(process.env.RUNS ?? 1);
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
for (let run = 0; run < runs; run++) {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    let s = 0x4d4f5642;
    window.__reseed = () => { s = 0x4d4f5642; };
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(`${gameUrl}?headless=1&${process.env.PARAMS ?? ""}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  const cdp = process.env.PROFILE || process.env.THROTTLE ? await page.context().newCDPSession(page) : null;
  // THROTTLE=n: the CPU n times slower, to see that the battle does not hang on how fast the machine is
  if (process.env.THROTTLE) await cdp.send("Emulation.setCPUThrottlingRate", { rate: +process.env.THROTTLE });
  if (cdp && process.env.PROFILE) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 200 }); await cdp.send("Profiler.start"); }
  // Spawned, started and stepped in one call: between calls the page's own loop draws frames, which step the soft bodies, take numbers from
  // the random and (once started) step the battle in real time, so the battle would start from wherever those frames left it
  const chunks = await page.evaluate(([side, seconds]) => {
    const g = window.game;
    window.__reseed(); g.resetBattle();
    const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector", "medieval.squire", "dynasty.samurai"];
    const blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling", "tribal.clubber", "medieval.knight"];
    for (let i = 0; i < side; i++) {
      g.spawnUnit(red[i % 8], 0, { x: -4 - Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
      g.spawnUnit(blue[i % 8], 1, { x: 4 + Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
    }
    g.resetClock(); g.startBattleImmediate();
    const out = [];
    for (let t = 0; t < seconds * 10; t++) { const t0 = performance.now(); window.advanceTime(100); out.push([performance.now() - t0, g.listLiveUnits().length]); }
    return out;
  }, [side, seconds]);
  if (cdp && process.env.PROFILE) { const { profile } = await cdp.send("Profiler.stop"); if (process.env.PROFILE_OUT) writeFileSync(process.env.PROFILE_OUT, JSON.stringify(profile)); }
  const state = await page.evaluate(() => window.render_game_to_text());
  const digest = createHash("sha1").update(state).digest("hex").slice(0, 12);
  // ms a step (6 steps in 100 ms), by quarter of the battle, and overall
  const per = chunks.map(([ms]) => ms / 6), q = (a, b) => (per.slice(a, b).reduce((s, v) => s + v, 0) / (b - a)).toFixed(2);
  const n = per.length, sorted = [...per].sort((a, b) => a - b);
  console.log(`${side} a side, ${seconds} s: ${q(0, n)} ms a step (median ${sorted[n >> 1].toFixed(2)}); by quarter ${q(0, n / 4)} ${q(n / 4, n / 2)} ${q(n / 2, 3 * n / 4)} ${q(3 * n / 4, n)}; live at end ${chunks.at(-1)[1]}; digest ${digest}`);
  await page.close();
}
await browser.close(); closeServer();
