// Does the worker play the game's battle (?mirror=1, mirror/battleWorker.ts)? Every regression scenario run in a page as it is, and again inside
// the mirror's worker, and every unit's end state compared. (A scenario check seeds its own random from its name, so each is one battle.)
//   node mirror-same.mjs [name filter]      SNAP=1 builds the working tree; SHARD=2/4 runs the second quarter of them (URL=<one build> for all the shards)
//   PARAMS=mapart=relief adds to each page's query (most scenarios are fought on the default map, Tribal Hills)
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const only = process.argv[2];
const [shard, shards] = (process.env.SHARD ?? "1/1").split("/").map(Number);
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
const open = async (asked) => {
  const query = process.env.PARAMS ? `${asked}&${process.env.PARAMS}` : asked;
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.goto(`${gameUrl}?${query}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  return page;
};
const plain = await open("mirror=0");
// CONTROL=headless=1 makes the control page the game without a canvas, as the worker runs it
const control = await open(process.env.CONTROL ?? "mirror=0");
const mirror = await open("mirror=1");
await mirror.waitForFunction(() => window.game.mirrorStats().ready, undefined, { polling: 500, timeout: 600000 });
const names = (await plain.evaluate(() => window.game.listScenarios())).filter((n) => !only || n.includes(only)).filter((_, i) => i % shards === shard - 1);
// ids (runtimeId, attackEmitterId, a target's id) count everything made in the page so far, so one scenario's extra spawn shifts every later one's; leave them out
const noIds = (s) => JSON.stringify(JSON.parse(s, (k, v) => (/Id$/.test(k) && (typeof v === "number" || v === null) ? undefined : v)));
const check = (page) => page.evaluate((n) => { const r = window.game.runScenarioCheck(n); return { passed: r?.passed ?? null, units: JSON.stringify(r?.state?.units ?? null) }; }, name);
const firstDiff = (a, b) => {
  const ua = JSON.parse(a.units) ?? [], ub = JSON.parse(b.units) ?? [];
  for (let i = 0; i < Math.max(ua.length, ub.length); i++)
    for (const k of Object.keys({ ...ua[i], ...ub[i] })) if (JSON.stringify(ua[i]?.[k]) !== JSON.stringify(ub[i]?.[k])) return `unit ${i} (${ua[i]?.id ?? ub[i]?.id}) ${k}: ${JSON.stringify(ua[i]?.[k])?.slice(0, 80)} vs ${JSON.stringify(ub[i]?.[k])?.slice(0, 80)}`;
  return "";
};
const same = (a, b) => a.passed === b.passed && a.units === b.units;
let name, sameWorker = 0, sameControl = 0, workerOnly = 0;
const raw = {};
for (name of names) {
  const a = await check(plain), c = await check(control);
  const b = await mirror.evaluate((n) => Promise.race([window.game.mirrorCheck(n), new Promise((r) => setTimeout(() => r({ passed: "TIMEOUT", units: "null" }), 120000))]), name);
  for (const r of [a, b, c]) r.units = noIds(r.units);
  raw[name] = { plain: a, control: c, worker: b };
  const w = same(a, b), k = same(a, c);
  sameWorker += w; sameControl += k; if (!w && k) workerOnly++;
  console.log(`${name}: page ${a.passed}, control ${k ? "same" : "DIFFERS (" + firstDiff(a, c) + ")"}, worker ${w ? "same" : "DIFFERS (" + b.passed + "; " + firstDiff(a, b) + ")"}`);
}
console.log(`${names.length} scenarios: a second page the same in ${sameControl}, the worker the same in ${sameWorker}; ${workerOnly} differ only in the worker`);
writeFileSync(new URL(`../../out/mirror-same${shards > 1 ? `-${shard}` : ""}.json`, import.meta.url), JSON.stringify(raw));
const errors = await mirror.evaluate(() => window.game.mirrorStats().errors.filter((e) => !e.startsWith("progress")));
if (errors.length) console.log("worker errors:", errors.slice(0, 5).join(" | "));
await browser.close(); closeServer();
