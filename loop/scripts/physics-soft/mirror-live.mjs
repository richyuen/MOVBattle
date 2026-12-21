// The battle off the main thread (?mirror=1, mirror/unitMirror.ts) against the game as it is: a big battle run by the game's own loop in a real
// browser window, counting the frames the page draws and how fast the battle runs (in the worker, under mirror). (Opens a window for the run.)
//   node mirror-live.mjs [a side] [seconds]      MODES=plain,mirror picks the cases; CHROME_ARGS replaces the switches that keep Chrome from
//   slowing a window it thinks is in the background (the machine's screen off, say); PROFILE=1 profiles the page's main thread; SNAP=plain etc. as server.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const side = +(process.argv[2] ?? 64), seconds = +(process.argv[3] ?? 10);
const cases = (process.env.MODES ?? "plain,mirror").split(",");
import { gameServer } from "./server.mjs";
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: false, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--window-size=1300,800", ...(process.env.CHROME_ARGS ?? "--disable-renderer-backgrounding --disable-backgrounding-occluded-windows --disable-background-timer-throttling --disable-features=UseEcoQoSForBackgroundProcess,IntensiveWakeUpThrottling").split(" ").filter(Boolean)] });
for (const mode of cases) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(`${gameUrl}?${process.env.PARAMS ?? "art=wood"}${mode === "mirror" ? "&mirror=1" : "&mirror=0"}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.bringToFront();
  await page.evaluate(async ([side, map]) => {
    await window.artReady;
    const g = window.game;
    if (g.mirrorStats) for (let i = 0; i < 240 && !g.mirrorStats().ready; i++) await new Promise((r) => setTimeout(r, 500)); g.skipTitleIntro(); g.resetBattle(); if (map) g.loadMapForCapture(map);
    const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector", "medieval.squire", "dynasty.samurai"];
    const blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling", "tribal.clubber", "medieval.knight"];
    for (let i = 0; i < side; i++) {
      g.spawnUnit(red[i % 8], 0, { x: -4 - Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
      g.spawnUnit(blue[i % 8], 1, { x: 4 + Math.floor(i / 8) * 1.2, z: -5 + (i % 8) * 1.4 });
    }
    g.frameCamera({ x: 0, y: 0.6, z: 0 }, 16, -Math.PI / 2 + 0.5, 0.95);
    g.startBattleImmediate();
  }, [side, process.env.MAP ?? null]);
  console.log(`mode=${mode}`);
  // PROFILE=1: where the main thread's time goes over the run, by function (own time, and time with everything it calls)
  const cdp = process.env.PROFILE ? await page.context().newCDPSession(page) : null;
  if (cdp) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 500 }); await cdp.send("Profiler.start"); }
  for (let t = 0; t < seconds; t += 2.5) {
    const out = await page.evaluate(() => new Promise((done) => {
      const gaps = []; let last = performance.now(); const until = last + 2500; const world = () => (window.game.mirrorStats ? window.game.mirrorStats().worldTime : window.game.getWorldTime()); const w0 = world(); const f0 = window.game.mirrorStats?.().frames ?? 0;
      const tick = (now) => { gaps.push(now - last); last = now; if (now < until) requestAnimationFrame(tick); else { gaps.sort((a, b) => a - b); let men = 0; try { men = window.game.softReport().men; } catch { /* none */ } done({ speed: (world() - w0) / 2.5, fps: gaps.length / 2.5, p95: gaps[Math.floor(gaps.length * 0.95)], live: window.game.listLiveUnits().length, men, got: ((window.game.mirrorStats?.().frames ?? 0) - f0) / 2.5, errors: window.game.mirrorStats?.().errors.filter((e) => !e.startsWith('progress')).slice(0, 3) }); } };
      requestAnimationFrame(tick);
    }));
    console.log(`  ${(t + 2.5).toFixed(1)} s: ${out.fps.toFixed(1)} frames a second (95th gap ${out.p95.toFixed(0)} ms), battle at ${out.speed.toFixed(2)}x${mode === "mirror" ? `, ${out.got.toFixed(1)} worker frames a second${out.errors?.length ? ' ERRORS ' + out.errors.join(' | ') : ''}` : `, ${out.live} live, ${out.men} soft`}`);
  }
  if (cdp) {
    const { profile } = await cdp.send("Profiler.stop");
    // PROFILE_OUT=<file>: the raw profile too, for a call tree
    if (process.env.PROFILE_OUT) (await import("node:fs")).writeFileSync(process.env.PROFILE_OUT, JSON.stringify(profile));
    const byId = new Map(profile.nodes.map((n) => [n.id, n])), own = new Map(), time = new Map();
    profile.samples.forEach((id, i) => own.set(id, (own.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)));
    const total = [...own.values()].reduce((a, b) => a + b, 0);
    const name = (n) => `${n.callFrame.functionName || "(anonymous)"}${n.callFrame.url ? ":" + (n.callFrame.lineNumber + 1) : ""}`;
    const selfBy = new Map(), withBy = new Map();
    const walk = (n, above) => {
      let t = own.get(n.id) ?? 0;
      const k = name(n), fresh = !above.has(k);
      if (fresh) above.add(k);
      for (const c of n.children ?? []) t += walk(byId.get(c), above);
      if (fresh) { above.delete(k); withBy.set(k, (withBy.get(k) ?? 0) + t); }
      selfBy.set(k, (selfBy.get(k) ?? 0) + (own.get(n.id) ?? 0));
      return t;
    };
    walk(profile.nodes[0], new Set());
    const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `    ${(v / total * 100).toFixed(1).padStart(5)}%  ${k}`).join("\n");
    console.log(`  own time:\n${top(selfBy, +process.env.PROFILE > 1 ? +process.env.PROFILE : 40)}\n  with what it calls:\n${top(withBy, +process.env.PROFILE > 1 ? +process.env.PROFILE : 60)}`);
  }
  if (mode === "plain") console.log("  main thread:", JSON.stringify(await page.evaluate(() => window.game.loopStats())));
  if (mode === "mirror") console.log("  worker:", JSON.stringify(await page.evaluate(() => { const m = window.game.mirrorStats(); const { errors, ...rest } = m; return rest; })));
  await page.close();
}
await browser.close(); closeServer();
