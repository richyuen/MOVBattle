// One pairing under the clock and with weapons as bodies: who lands how many hits, how the health goes, what the strokes met.
//   URL=... node pair-diag.mjs <red id> <blue id> [seconds] [spend]
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [red, blue, seconds = "30", spend = "1500"] = process.argv.slice(2);
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [name, mode, falls] of [["clock", "off", false], ["weapon", "body", false], ["falls", "body", true]]) {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${url}?art=wood&physics=full`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  const r = await page.evaluate(async ([red, blue, mode, falls, seconds, spend]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    g.setSwings(mode, true, true, falls); g.swingLog(true); g.clearHitLog?.();
    const costOf = (id) => g.listUnitDefinitions().find((d) => d.id === id).cost;
    const place = (id, team) => {
      const n = Math.max(1, Math.min(40, Math.round(spend / costOf(id))));
      for (let i = 0; i < n; i++) g.spawnUnit(id, team, { x: (team === 0 ? -8 : 8) + (team === 0 ? -1 : 1) * Math.floor(i / 8) * 1.4, z: -4.9 + (i % 8) * 1.4 });
    };
    place(red, 0); place(blue, 1);
    const live0 = g.listLiveUnits().filter((x) => !x.linkedParent);
    const max = [0, 1].map((t) => live0.filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0));
    g.startBattleImmediate();
    const track = [];
    for (let t = 1; t <= seconds; t++) {
      window.advanceTime(1000);
      const live = g.listLiveUnits().filter((x) => !x.linkedParent);
      const share = [0, 1].map((k) => live.filter((x) => x.team === k).reduce((s, x) => s + Math.max(0, x.currentHealth), 0) / Math.max(1, max[k]));
      if (t % 5 === 0) track.push(`${t}s ${share[0].toFixed(2)}/${share[1].toFixed(2)}`);
      if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) { track.push(`ended ${t}s ${share[0].toFixed(2)}/${share[1].toFixed(2)}`); break; }
    }
    const hits = {};
    for (const h of g.getHitLog()) hits[`${h.attackerUnit}>${h.targetUnit}`] = (hits[`${h.attackerUnit}>${h.targetUnit}`] ?? 0) + 1;
    const log = g.swingLog();
    return { track, hits, body: log.body, instant: log.instant, weapon: g.weaponStats() };
  }, [red, blue, mode, falls, +seconds, +spend]);
  console.log(`${name}: ${r.track.join("  ")}`);
  console.log(`  hits ${JSON.stringify(r.hits)}`);
  if (mode === "body") for (const [id, rows] of Object.entries(r.body)) {
    const med = (a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1].toFixed(2) : "-");
    const hit = rows.filter((x) => x.hit), miss = rows.filter((x) => !x.hit);
    const states = {}; for (const m of miss) states[m.state] = (states[m.state] ?? 0) + 1;
    console.log(`  ${id}: ${rows.length} strokes, ${hit.length} hit (median speed ${med(hit.map((x) => x.speed))}, level ${med(hit.map((x) => x.level))}); ${miss.length} missed: ${JSON.stringify(states)}, clashes ${miss.filter((x) => x.clash).length}, braced ${miss.filter((x) => x.braced).length}, median apart at the decision ${med(miss.map((x) => x.apart0 ?? -1))}, at the end ${med(miss.map((x) => x.apart))}, gap ${med(miss.map((x) => x.gap))}, lunged ${med(miss.map((x) => x.lunged))}, span ${med(miss.map((x) => x.span))}`);
  }
  await page.close();
}
await browser.close(); close();
