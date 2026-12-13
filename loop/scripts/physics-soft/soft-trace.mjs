// The soft living: one marching man's head and hand against the animation, step by step (cm; x is the way he walks).
//   node soft-trace.mjs [unit id] [tune json: {pull,omega,zeta}]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const id = process.argv[2] ?? "tribal.clubber";
const tune = process.argv[3] ? JSON.parse(process.argv[3]) : null;
import { gameServer } from "./server.mjs";
const { url: base, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${base}?art=wood&physics=full&soft=1`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
const rows = await page.evaluate(async ([id, tune]) => {
  await window.artReady;
  const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
  if (tune) g.softTune(tune.pull, tune.omega, tune.zeta, tune.carry);
  g.spawnUnit(id, 0, { x: -9, z: 0 }); g.spawnUnit("farmer.halfling", 1, { x: 9, z: 0 });
  g.renderFrames(2); g.startBattleImmediate();
  const rows = [];
  for (let i = 0; i < 150; i++) {
    window.advanceTime(1000 / 60);
    const t = g.softTrace(0);
    if (t) rows.push([i, t.x, t.off[3], t.off[6], t.off[7], t.off[8], t.off[24], t.off[25], t.off[26], t.off[0]]);
  }
  return rows;
}, [id, tune]);
console.log("step  rootX   neck.x  head.x head.y head.z | Rhand.x .y .z | pelvis.x   (cm)");
for (const r of rows) if (r[0] % 3 === 0) console.log(`${String(r[0]).padStart(4)} ${r[1].toFixed(2).padStart(6)}  ${r.slice(2).map((v) => (v * 100).toFixed(1).padStart(6)).join(" ")}`);
await browser.close(); closeServer();
