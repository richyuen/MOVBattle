// What a unit's painted eyes do over a few seconds of drawn frames (render/unitLife.ts "faces"): the eyes node's height scale as each frame is drawn, with his health after the slash.
//   node loop/scripts/probes/eyes-probe.mjs [unit id=farmer.halfling] [seconds=6]     SNAP=1 builds the working tree.
import { createRequire } from "node:module";
import { gameServer } from "../physics-soft/server.mjs";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const [id = "farmer.halfling", seconds = "6"] = process.argv.slice(2);
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 320, height: 240 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${url}?art=wood&physics=full&ui=plain`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
const seen = await page.evaluate(async ([id, seconds]) => {
  await window.artReady; const g = window.game; g.skipTitleIntro(); window.advanceTime(50);
  g.resetBattle(); g.spawnUnit(id, 0, { x: -3, z: 0 }); g.spawnUnit("legacy.peasant", 1, { x: 3, z: 0 }); g.startBattleImmediate();
  const me = g.listLiveUnits()[0], scene = me.body.root.getScene();
  const eyes = me.body.root.getDescendants(false).filter((n) => n.metadata?.life === "eyes");
  const out = []; let drawn = null;
  scene.onBeforeRenderObservable.add(() => { drawn = eyes[0]?.scaling.y ?? null; });
  for (let t = 0; t < seconds * 20; t++) { window.advanceTime(50); await g.renderWhenReady(); out.push((drawn === null ? "-" : drawn.toFixed(2)) + "/" + Math.round(me.currentHealth)); }
  return { eyes: eyes.length, dead: me.isDead, at: eyes[0]?.scaling.y, out };
}, [id, +seconds]);
console.log(`${id}: ${seen.eyes} eye parts; dead at the end ${seen.dead}; left at ${seen.at} after the frames`);
console.log(seen.out.join(" "));
await browser.close(); close();
