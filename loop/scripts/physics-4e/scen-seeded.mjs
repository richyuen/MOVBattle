// Every regression scenario (window.game.listScenarios) under the given query, e.g. "art=none" or "physics=off"; prints the failures.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const query = process.argv[2] ?? "";
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript((seed) => { let s = seed; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, +(process.argv[5] ?? 0x4d4f5642));
await page.routeWebSocket(/.*/, () => {});
await page.goto(`http://localhost:5173/MOVBattle/?${query}`, { waitUntil: "load", timeout: 120000 });
await page.waitForFunction(() => window.game && typeof window.game.runScenarioCheck === "function", undefined, { polling: 100, timeout: 120000 });
await page.evaluate(() => { window.game.skipTitleIntro(); window.advanceTime(50); });
const names = await page.evaluate(() => window.game.listScenarios());
let failed = 0; const tally = {};
const only = process.argv[3]; const reps = +(process.argv[4] ?? 1); const pick = names.filter((x) => !only || only.split(",").some((o) => x.includes(o))); let runs = 0; for (const n of [].concat(...Array.from({ length: reps }, () => pick))) { runs++;
  const r = await page.evaluate((n) => { const out = window.game.runScenarioCheck(n); return out ? { passed: out.passed, failures: out.failures } : null; }, n);
  tally[n] = (tally[n] ?? 0) + (r?.passed ? 0 : 1); if (!r?.passed) { failed++; console.log(`FAIL ${n}: ${(r?.failures ?? ["not found"]).join("; ").slice(0, 300)}`); }
}
console.log(JSON.stringify(tally));
console.log(`${runs - failed}/${runs} scenarios pass (${query || "default"})`);
await browser.close();
