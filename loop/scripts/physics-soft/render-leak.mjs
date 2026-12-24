// Does drawing a frame change the battle? The same seeded battle stepped with no frame drawn between steps, one, and three, compared
// at the end, and the first moment they part found. (A battle that depends on how many frames were drawn plays differently at another
// frame rate even with a fixed step.)
//   node render-leak.mjs [url query] [seconds] [a side]      SNAP=1 builds the working tree, MAP=map.hill fights there,
//   RED=a,b BLUE=c,d fields those unit ids in place of the twelve melee types. Drawn by the graphics card, the three side by side, in well under a
//   minute (GL="--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader" draws without one, in many)
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const query = process.argv[2] ?? "art=wood&physics=full", seconds = +(process.argv[3] ?? 6), side = +(process.argv[4] ?? 12);
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist").split(" ") });
const run = async (draws) => {
  const page = await browser.newPage({ viewport: { width: 500, height: 320 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${gameUrl}?${query}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  const states = await page.evaluate(async ([draws, seconds, side, map, reds, blues]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); if (map) g.loadMapForCapture(map); g.resetClock();
    const red = reds ?? ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector"];
    const blue = blues ?? ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling"];
    for (let i = 0; i < side; i++) {
      g.spawnUnit(red[i % red.length], 0, { x: -4 - Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
      g.spawnUnit(blue[i % blue.length], 1, { x: 4 + Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
    }
    g.frameCamera({ x: 0, y: 0.6, z: 0 }, 12, -Math.PI / 2 + 0.5, 0.95);
    g.startBattleImmediate();
    const out = [];
    // advanceTime draws one frame itself at its end: `draws` 0 steps a quarter second at a time, so most steps have no frame between them
    const chunk = draws === 0 ? 15 : 1;
    for (let step = 0; step < seconds * 60; step += chunk) {
      window.advanceTime(chunk * 1000 / 60);
      if (draws > 1) g.renderFrames(draws - 1);
      if ((step + chunk) % 15 === 0) out.push(JSON.stringify(g.listLiveUnits().map((u) => [u.definition.id, u.team, u.position.x, u.position.z, u.health, u.physicsState, u.body.root.rotation.y])));
    }
    return out;
  }, [draws, seconds, side, process.env.MAP ?? null, process.env.RED?.split(",") ?? null, process.env.BLUE?.split(",") ?? null]);
  await page.close();
  return states;
};
const cases = [0, 1, 3], runs = await Promise.all(cases.map(run));
for (const [i, d] of cases.entries()) {
  const first = runs[i].findIndex((s, k) => s !== runs[0][k]);
  console.log(`${d} frames between steps: ${createHash("sha1").update(runs[i].at(-1)).digest("hex").slice(0, 12)}${i === 0 ? "" : first < 0 ? "  same as none throughout" : `  parts from none by ${((first + 1) / 4).toFixed(2)} s`}`);
  if (i > 0 && first >= 0) {
    const a = JSON.parse(runs[0][first]), b = JSON.parse(runs[i][first]);
    const diff = a.map((u, k) => (JSON.stringify(u) === JSON.stringify(b[k]) ? null : `${u[0]} t${u[1]}: ${JSON.stringify(u.slice(2))} vs ${JSON.stringify((b[k] ?? []).slice(2))}`)).filter(Boolean);
    console.log("   " + diff.slice(0, 3).join("\n   "));
  }
}
await browser.close(); closeServer();
