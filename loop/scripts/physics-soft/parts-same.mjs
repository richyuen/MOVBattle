// Does moving a design's parts onto nodes of their own (wheels, cloth, what a hand holds: wood/shop.ts Workshop.part, gearOf) leave the
// battle alone? Every unit type fights the same small seeded battle twice, in a page with the parts split out and in one with them left
// merged (?parts=merged), and the two are compared step by step. Any other pair of queries can be compared the same way.
//   node parts-same.mjs [query A] [query B] [ids,]      SNAP=1 builds the working tree
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const base = "art=wood&physics=full";
const qa = process.argv[2] || base, qb = process.argv[3] || `${base}&parts=merged`, only = process.argv[4]?.split(",").filter(Boolean);
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const open = async (query) => {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 1; window.__draws = 0;
    window.__reseed = () => { s = 0x4d4f5642; };
    Math.random = () => { window.__draws++; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${url}?${query}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); window.advanceTime(50); });
  return page;
};
const fight = (page, id) => page.evaluate((id) => {
  const g = window.game;
  g.resetBattle(); g.resetClock(); g.restartIds(); window.__reseed();
  // (a unit made in mid-battle, a summon, must take as many random numbers either way: counted here, where a battle's own seed hides it)
  const before = window.__draws;
  g.spawnUnit(id, 0, { x: -4, z: -1.2 }); g.spawnUnit(id, 0, { x: -4, z: 1.2 });
  const draws = window.__draws - before;
  for (const z of [-1.2, 1.2]) g.spawnUnit("medieval.knight", 1, { x: 4, z });
  g.startBattleImmediate();
  const out = [`draws ${draws}`];
  for (let step = 0; step < 14; step++) {
    window.advanceTime(500);
    out.push(JSON.stringify(g.listLiveUnits().map((u) => [u.definition.id, u.team, u.position.x, u.position.z, u.health, u.physicsState, u.body.root.rotation.y])));
  }
  return out;
}, id);
const [a, b] = [await open(qa), await open(qb)];
const ids = only ?? (await a.evaluate(() => window.game.listUnitDefinitions().filter((u) => !u.hidden).map((u) => u.id)));
const differ = [];
for (const id of ids) {
  const [sa, sb] = [await fight(a, id), await fight(b, id)];
  const at = sa.findIndex((s, i) => s !== sb[i]);
  if (at >= 0) { differ.push(id); console.log(at === 0 ? `${id}: built on ${sa[0]} against ${sb[0]}` : `${id}: parts at ${(at * 0.5).toFixed(2)} s`); }
}
console.log(`${ids.length} unit types, ${differ.length} fight another battle with [${qb}] than with [${qa}]${differ.length ? `: ${differ.join(", ")}` : ""}`);
await browser.close(); close();
