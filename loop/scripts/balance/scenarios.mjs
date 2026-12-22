// Runs every deterministic scenario (window.game.listScenarios) against a build and prints pass/fail.
//   node loop/scripts/balance/scenarios.mjs [--url <base>] [--out <file>] [--only <name,name>]
// Use it after a balance change: the scenarios are the regression checks (web/src/testing/scenarios.ts).
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const BASE = opt("--url", "http://localhost:5173/MOVBattle/");
const out = opt("--out", null);
const only = opt("--only", null)?.split(",");

const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ viewport: { width: 500, height: 400 } });
await context.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
const page = await context.newPage();
page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${BASE}?art=wood&mapart=wood`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });

const names = only ?? (await page.evaluate(() => window.game.listScenarios()));
const failed = [];
for (const name of names) {
  const r = await page.evaluate(async (n) => {
    try {
      const res = await window.game.runScenarioCheck(n);
      const fails = res.failures ?? [];
      return { passed: !!res.passed, fails };
    } catch (e) { return { passed: false, fails: ["ERROR " + e.message] }; }
  }, name);
  console.log(`${r.passed ? "PASS" : "FAIL"} ${name}${r.passed ? "" : "  " + r.fails.join("; ")}`);
  if (!r.passed) failed.push(name);
  if (out) fs.appendFileSync(out, JSON.stringify({ name, ...r }) + "\n");
}
console.log(`${names.length - failed.length}/${names.length} passed; failed: ${failed.join(", ") || "none"}`);
await browser.close();
