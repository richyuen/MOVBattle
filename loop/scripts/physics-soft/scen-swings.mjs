// The regression scenarios (window.game.listScenarios) under the clock's battle (swings=off) and under a switch (the default game is swings=all since 2026-12-14), from the working tree's own build:
// which pass in both, and which the switch breaks or mends.
//   node scen-swings.mjs [url query, default "swings=all"] [name filter]      SNAP=1 builds the working tree
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const query = process.argv[2] ?? "swings=all", only = process.argv[3];
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const suite = async (q) => {
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => { let s = 0x4d4f5642; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${gameUrl}?${q}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && typeof window.game.runScenarioCheck === "function", undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(() => { window.game.skipTitleIntro(); window.advanceTime(50); });
  const names = (await page.evaluate(() => window.game.listScenarios())).filter((n) => !only || n.includes(only));
  const out = new Map();
  for (const n of names) out.set(n, await page.evaluate((n) => { window.game.swingLog(true); const r = window.game.runScenarioCheck(n); const l = window.game.swingLog(true); return r ? { passed: r.passed, failures: r.failures, types: Object.keys(l.body).length, falls: l.falls.falls } : null; }, n));
  await page.close();
  return out;
};
const [base, sw] = await Promise.all([suite("swings=off"), suite(query)]);
let both = 0, broke = 0, mended = 0, neither = 0;
for (const [n, b] of base) {
  const s = sw.get(n);
  if (b?.passed && s?.passed) both++;
  else if (b?.passed) { broke++; console.log(`BROKEN by ${query}: ${n}: ${(s?.failures ?? ["not found"]).join("; ").slice(0, 300)}`); }
  else if (s?.passed) { mended++; console.log(`passes only with ${query}: ${n}`); }
  else { neither++; console.log(`fails either way: ${n}`); }
}
console.log(`${base.size} scenarios: ${both} pass both ways, ${broke} broken by ${query}, ${mended} pass only with it, ${neither} fail either way`);
const used = [...sw.values()].filter((s) => s?.types > 0).length, fell = [...sw.values()].reduce((a, s) => a + (s?.falls ?? 0), 0);
console.log(`with ${query}: weapons swung as bodies in ${used} scenarios, ${fell} falls from the body; without: ${[...base.values()].filter((s) => s?.types > 0).length}`);
await browser.close(); closeServer();
