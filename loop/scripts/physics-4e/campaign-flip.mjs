// Phase 4e: every campaign stage fought to its end (runCampaignSmokeCheck: the suggested player army against the stage's enemy, 120 s at
// most), each stage on its own seeded Math.random. Prints one JSON line per stage: winner (0 player, 1 enemy, -1 none by the limit) and the
// living left. node campaign-flip.mjs <physics mode> [campaign filter]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [mode = "off", only = ""] = process.argv.slice(2);
// DONE=<earlier output file>: stages already in it are skipped, so a stopped sweep can be finished
import { existsSync, readFileSync } from "node:fs";
const done = new Set(process.env.DONE && existsSync(process.env.DONE) ? readFileSync(process.env.DONE, "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l).stage) : []);
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
await page.routeWebSocket(/.*/, () => {});
await page.goto(`http://localhost:5173/MOVBattle/?art=wood&physics=${mode}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
const campaigns = await page.evaluate(() => window.game.listCampaigns());
for (const c of campaigns) {
  if (only && !c.id.includes(only)) continue;
  for (const s of c.scenarios) {
    if (done.has(`${c.id}/${s.id}`)) continue;
    const t0 = Date.now();
    const r = await page.evaluate(([cid, sid]) => {
      let h = 2166136261;
      for (const ch of cid + "/" + sid) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
      let seed = h >>> 0;
      Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const out = window.game.runCampaignSmokeCheck(cid, sid, { advanceMs: 120000 });
      const a = out.after?.livingA ?? -1, b = out.after?.livingB ?? -1;
      return { mode: out.after?.mode, a0: out.before?.livingA, b0: out.before?.livingB, a, b, t: +window.game.getWorldTime().toFixed(1), winner: out.after?.mode === "Result" ? (a > 0 && b === 0 ? 0 : b > 0 && a === 0 ? 1 : -1) : -1 };
    }, [c.id, s.id]);
    console.log(JSON.stringify({ stage: `${c.id}/${s.id}`, ...r, secs: Math.round((Date.now() - t0) / 1000) }));
  }
}
await browser.close();
