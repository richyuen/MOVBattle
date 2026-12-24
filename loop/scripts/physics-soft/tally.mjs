// The battle's tally (web/src/combat/tally.ts), for the result's best fighter: is all the harm a unit does told of him? Every unit of the shop fights eight
// men who stand in his way and never strike, with two idle friends on the field, one set down before him and one after: whatever health the eight lose must
// be told of him (his crew, his summons and his fire included), and nothing of the friends. Run it after adding an ability. Under a minute.
//   node tally.mjs            ONLY=id,id   JOBS=12   URL=... or SNAP=1 as server.mjs
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
let queue = null, seen = 0;
const wrong = [];
await Promise.all(Array.from({ length: +(process.env.JOBS ?? 12) }, async () => {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  page.on("pageerror", (e) => { wrong.push(`PAGE ERROR ${e.message}`); });
  await page.goto(`${url}?headless=1`, { waitUntil: "load", timeout: 300000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 300000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  const ids = process.env.ONLY?.split(",") ?? await page.evaluate(() => window.game.listUnitDefinitions().filter((u) => !u.hidden).map((u) => u.id));
  queue ??= ids.slice();
  while (queue.length) {
    const id = queue.shift();
    const r = await page.evaluate((id) => {
      const g = window.game, squire = "medieval.squire";
      g.resetBattle();
      const before = g.spawnUnit(squire, 0, { x: -14, z: -9 }), he = g.spawnUnit(id, 0, { x: -5, z: 0 }), after = g.spawnUnit(squire, 0, { x: -14, z: 9 });
      const men = Array.from({ length: 8 }, (_, i) => g.spawnUnit(squire, 1, { x: 2 + Math.floor(i / 4) * 1.4, z: -2.1 + (i % 4) * 1.4 }));
      for (const u of [before, after]) { u.canAttack = () => false; u.moveTo = () => {}; }
      let lost = 0;
      for (const m of men) { m.canAttack = () => false; m.applyDamage = ((f) => function (...a) { const was = m.currentHealth, r = f.apply(m, a); lost += was - m.currentHealth; return r; })(m.applyDamage); }
      g.startBattleImmediate();
      for (let t = 0; t < 25 && men.some((m) => !m.isDead); t += 0.1) window.advanceTime(100);
      return { lost, told: he.harmDone, before: before.harmDone, after: after.harmDone, down: men.filter((m) => m.isDead).length, to: men.filter((m) => m.isDead && m.struckBy?.company === he).length };
    }, id);
    seen++;
    const bad = Math.abs(r.lost - r.told) > 0.5 || r.before || r.after || r.to !== r.down;
    if (bad) wrong.push(`${id}: ${r.lost.toFixed(1)} lost, ${r.told.toFixed(1)} told of him, ${r.before.toFixed(1)} and ${r.after.toFixed(1)} of his idle friends; ${r.down} down, ${r.to} of them his`);
  }
  await page.close();
}));
await browser.close();
await close?.();
console.log(wrong.length ? `${wrong.join("\n")}\nFAILED: ${wrong.length} of ${seen}` : `PASSED: ${seen} units, every blow told of whoever struck it`);
process.exit(wrong.length ? 1 : 0);
