// The weapon-body prototype (web/src/physics/swings.ts body): each prototype type, six of them against six of an opponent, seeded, on a
// fresh page per fight, with the clock (off) and with the weapon deciding (body). Says how many strokes met a man, whether the one aimed
// at, on what part, how fast the weapon was going, and what each side had left.
//   node body-duels.mjs [seconds] [opponents, comma]     SNAP=1 builds the working tree; REF=id:speed,id:speed sets the usual speeds
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const seconds = +(process.argv[2] ?? 20), opponents = (process.argv[3] ?? "medieval.squire,tribal.clubber").split(",");
const types = (process.env.TYPES ?? "tribal.clubber,medieval.squire,medieval.knight,ancient.hoplite").split(",");
const refs = Object.fromEntries((process.env.REF ?? "").split(",").filter(Boolean).map((p) => { const [id, v] = p.split(":"); return [id, +v]; }));
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const fight = async (type, opp, mode) => {
  const page = await browser.newPage({ viewport: { width: 500, height: 320 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${gameUrl}?art=wood&physics=full`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  const out = await page.evaluate(async ([type, opp, mode, seconds, refs]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    g.setSwings(mode); g.swingLog(true);
    for (const [id, v] of Object.entries(refs)) g.setSwingRef(id, v);
    for (let i = 0; i < 6; i++) { g.spawnUnit(type, 0, { x: -4, z: -3.5 + i * 1.4 }); g.spawnUnit(opp, 1, { x: 4, z: -3.5 + i * 1.4 }); }
    const max = (t) => g.listLiveUnits().filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0);
    const m0 = max(0), m1 = max(1);
    g.startBattleImmediate();
    let t = 0;
    for (; t < seconds; t++) {
      window.advanceTime(1000);
      const live = g.listLiveUnits();
      if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
    }
    const live = g.listLiveUnits();
    const hp = (team) => live.filter((x) => x.team === team).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
    return { ours: hp(0) / m0, theirs: hp(1) / m1, t: t + 1, body: g.swingLog(true).body[type] ?? [], weapon: g.weaponStats() };
  }, [type, opp, mode, seconds, refs]);
  await page.close();
  return out;
};
const q = (a, p) => (a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN);
for (const type of types) for (const opp of opponents) {
  const [off, body] = await Promise.all([fight(type, opp, "off"), fight(type, opp, "body")]);
  const hits = body.body.filter((b) => b.hit && !b.stooped), speeds = hits.map((b) => b.speed);
  const parts = {};
  for (const b of hits) parts[b.part] = (parts[b.part] ?? 0) + 1;
  console.log(`${type} v ${opp}: clock ${(off.ours * 100).toFixed(0)}%/${(off.theirs * 100).toFixed(0)}% left after ${off.t} s | weapon ${(body.ours * 100).toFixed(0)}%/${(body.theirs * 100).toFixed(0)}% after ${body.t} s`);
  console.log(`   weapon bodies: mean ${(100 * body.weapon.lag / Math.max(1, body.weapon.steps)).toFixed(0)} cm off the animated line, most ${(100 * body.weapon.lagMost).toFixed(0)} cm, ${body.weapon.snaps} snaps`);
  console.log(`   strokes ${body.body.length}, met a man ${hits.length} (${Math.round((100 * hits.length) / Math.max(1, body.body.length))}%), the one aimed at ${hits.filter((b) => b.aimed).length}, clashed ${body.body.filter((b) => b.clash).length}; speed m/s 10th ${q(speeds, 0.1).toFixed(1)} median ${q(speeds, 0.5).toFixed(1)} 90th ${q(speeds, 0.9).toFixed(1)}; level share 10th ${q(hits.map((b) => b.level), 0.1).toFixed(2)} median ${q(hits.map((b) => b.level), 0.5).toFixed(2)}; met at ${q(hits.map((b) => b.at), 0.5).toFixed(2)} s against the clock; ${Object.entries(parts).map(([k, v]) => `${k} ${v}`).join(" ")}`);
}
await browser.close(); closeServer();
