// Is one scenario check the same battle every time in one page? Runs each named scenario several times, back to back in one call (no frame
// drawn between) and with a pause between (frames drawn), drawn and headless, and prints a digest of each end state.
//   node repeat-check.mjs name[,name...]      QUERIES="|headless=1" by default; SNAP=1 builds the working tree
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const names = (process.argv[2] ?? "hits_arrow_over_downed_unit").split(",");
const queries = (process.env.QUERIES ?? "|headless=1").split("|");
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const digest = (s) => createHash("sha1").update(s.replace(/"\w*Id":(\d+|null),?/g, "")).digest("hex").slice(0, 10);
for (const query of queries) {
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.goto(`${gameUrl}?${query}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  for (const name of names) {
    const back = await page.evaluate((n) => [0, 1, 2].map(() => JSON.stringify(window.game.runScenarioCheck(n)?.state?.units ?? null)), name);
    const apart = [];
    for (let i = 0; i < 3; i++) { await page.waitForTimeout(1500); apart.push(await page.evaluate((n) => JSON.stringify(window.game.runScenarioCheck(n)?.state?.units ?? null), name)); }
    console.log(`${query || "drawn"} ${name}: back to back ${back.map(digest).join(" ")}; apart ${apart.map(digest).join(" ")}`);
  }
  await page.close();
}
await browser.close(); closeServer();
