// The fixed battle step (web/src/main.ts BATTLE_STEP): the same seeded battle run live, by the game's own loop in a real window, at full
// speed and with the processor throttled, and compared at the same world time. The battle and the soft bodies should be the same.
//   node step-rates.mjs [a side] [seconds] [throttles, comma]     SNAP=1 builds the working tree; PARAMS=<extra url query>
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const side = +(process.argv[2] ?? 12), seconds = +(process.argv[3] ?? 6), rates = (process.argv[4] ?? "1,4").split(",").map(Number);
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: false, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--window-size=900,640"] });
const digests = [];
for (const rate of rates) {
  const page = await browser.newPage({ viewport: { width: 860, height: 520 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(`${gameUrl}?art=wood&physics=full${process.env.PARAMS ? "&" + process.env.PARAMS : ""}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.bringToFront();
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); window.game.resetBattle(); });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  const out = await page.evaluate(([side, seconds]) => new Promise((done) => {
    const g = window.game;
    const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector"];
    const blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling"];
    for (let i = 0; i < side; i++) {
      g.spawnUnit(red[i % 6], 0, { x: -4 - Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
      g.spawnUnit(blue[i % 6], 1, { x: 4 + Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
    }
    g.frameCamera({ x: 0, y: 0.6, z: 0 }, 12, -Math.PI / 2 + 0.5, 0.95);
    g.resetClock();
    g.holdBattleAt(seconds);
    g.loopStats(true);
    g.startBattleImmediate();
    const t0 = performance.now();
    let still = 0, last = -1;
    const wait = () => {
      const t = g.getWorldTime();
      still = t === last ? still + 1 : 0; last = t;
      if (still < 5) return requestAnimationFrame(wait);
      let soft = null; try { soft = g.softReport(); } catch { /* none */ }
      done({ t, real: (performance.now() - t0) / 1000, loop: g.loopStats(), soft,
        units: JSON.stringify(g.listLiveUnits().map((u) => [u.definition.id, u.team, u.position.x, u.position.z, u.health, u.physicsState, u.body.root.rotation.y])) });
    };
    requestAnimationFrame(wait);
  }), [side, seconds]);
  const digest = createHash("sha1").update(out.units).digest("hex").slice(0, 12);
  digests.push(digest + "|" + JSON.stringify(out.soft?.mean ?? null));
  console.log(`throttle ${rate}x: world ${out.t.toFixed(3)} s in ${out.real.toFixed(1)} s real, ${out.loop.frames} frames, ${out.loop.steps} steps, ${out.loop.dropped} dropped; ${JSON.parse(out.units).length} live; battle ${digest}; soft men ${out.soft?.men} mean head ${out.soft?.mean?.[2]}`);
  await page.close();
}
console.log(digests.every((d) => d === digests[0]) ? "SAME battle and soft bodies at every rate" : digests.every((d) => d.split("|")[0] === digests[0].split("|")[0]) ? "same battle, soft bodies differ" : "BATTLE DIFFERS between rates");
await browser.close(); closeServer();
