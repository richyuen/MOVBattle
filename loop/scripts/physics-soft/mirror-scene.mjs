// The battle in a worker (?mirror=1): is what the battle makes besides its units drawn on the page? A mixed battle (archers, a necromancer,
// a wizard, a cannon, summoners) run by the game's loop with the mirror; prints what the page built from the worker (summons, meshes, particle
// systems, warnings), the health it shows, and the result screen, and screenshots it as it goes (loop/out/mirror-scene-*.png).
//   node mirror-scene.mjs [seconds]      SNAP=plain etc. as server.mjs; UNITS=<red ids, comma>/<blue ids, comma> changes the armies
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { gameServer } from "./server.mjs";
const seconds = +(process.argv[2] ?? 40);
const [redIds, blueIds] = (process.env.UNITS ?? "medieval.archer,secret.necromancer,legacy.wizard,pirate.cannon,ancient.hoplite,spooky.vampire/viking.berserker,medieval.knight,tribal.chieftain,secret.ballooner,medieval.archer,dynasty.monk").split("/").map((s) => s.split(","));
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const warnings = [];
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
page.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") warnings.push(m.text()); });
await page.goto(`${gameUrl}?${process.env.PARAMS ?? "art=wood"}&mirror=1`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.evaluate(async ([red, blue]) => {
  await window.artReady;
  const g = window.game;
  for (let i = 0; i < 480 && !g.mirrorStats().ready; i++) await new Promise((r) => setTimeout(r, 500));
  g.skipTitleIntro(); g.resetBattle();
  for (let i = 0; i < 12; i++) {
    g.spawnUnit(red[i % red.length], 0, { x: -5 - Math.floor(i / 6) * 1.5, z: -4 + (i % 6) * 1.6 });
    g.spawnUnit(blue[i % blue.length], 1, { x: 5 + Math.floor(i / 6) * 1.5, z: -4 + (i % 6) * 1.6 });
  }
  g.frameCamera({ x: 0, y: 0.6, z: 0 }, 18, -Math.PI / 2 + 0.5, 0.95);
  g.startBattleImmediate();
}, [redIds, blueIds]);
fs.mkdirSync("loop/out", { recursive: true });
let shot = 0;
for (let t = 0; t < seconds; t += 4) {
  await page.waitForTimeout(4000);
  const s = await page.evaluate(() => {
    const m = window.game.mirrorStats();
    const live = window.game.listLiveUnits();
    return { worldTime: +m.worldTime.toFixed(1), frames: m.frames, summons: m.summons ?? 0, mirrored: m.mirrored, mismatched: m.mismatched, scene: { nodes: m.scene.nodes, meshes: m.scene.meshes, ps: m.scene.ps, gone: m.scene.gone, warnings: m.scene.warnings.length }, hurt: live.filter((u) => u.currentHealth < u.maxHealth).length, dead: live.filter((u) => u.isDead).length, live: live.length, result: m.result ?? null, overlay: document.getElementById("resultOverlay")?.classList.contains("visible") ?? null, errors: m.errors.filter((e) => !e.startsWith("progress")).slice(0, 3) };
  });
  console.log(`${t + 4} s:`, JSON.stringify(s));
  await page.screenshot({ path: `loop/out/mirror-scene-${shot++}.png` });
  if (s.result && s.overlay) break;
}
const counts = await page.evaluate(() => window.game.mirrorStats().scene);
console.log("scene mirror warnings:", [...new Set(counts.warnings)].join(" | ") || "none");
console.log("console warnings:", [...new Set(warnings)].slice(0, 20).join("\n  ") || "none");
await browser.close(); closeServer();
