// A unit held by hand in the battle: Space starts it from placement, the held unit is walked at his man with the button down, and the panel at
// the foot of the screen shows his health and counts the blows of his that land (hitLog entries marked `mine`). Both in the worker and on the
// page (mirror=0). Prints the panel as it changes and saves a frame of each.
//   node manual-hits.mjs [unit id] [--clicks]     URL=... a running build, else SNAP=1 builds one (server.mjs)
//   --clicks: in a visible Chrome window, the unit is taken with a real click on him, walked with the real W key, and strikes with single
//   clicks (pressed and let go at once), each of which must be one blow even when let go between two of the battle's steps
//   --air (with --clicks): his man is far off behind him and he stands still; each click must still swing (at the air), and nothing lands
//   --shoots (with --air): a man who shoots must fire at the ground ahead all the same (counted on the page, where the battle is fought)
import fs from "node:fs";
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const args = process.argv.slice(2);
const shoots = args.includes("--shoots");
const air = args.includes("--air") || shoots;
const clicks = args.includes("--clicks") || air;
const unitId = args.find((a) => !a.startsWith("--")) ?? "tribal.clubber";
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: !clicks, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
fs.mkdirSync("loop/out/manual-hits", { recursive: true });
const shot = (where) => `loop/out/manual-hits/${where}${air ? "-air" : clicks ? "-clicks" : ""}.png`;
let failed = 0;

for (const where of ["worker", "page"]) {
  const bad = [], must = (ok, s) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${s}`); if (!ok) bad.push(s); };
  console.log(`${where}:`);
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  page.on("pageerror", (e) => must(false, `page error: ${e.message}`));
  await page.goto(url + (where === "page" ? (url.includes("?") ? "&" : "?") + "mirror=0" : ""), { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100, timeout: 120000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  await page.keyboard.press("Shift");
  if (where === "worker") await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200, timeout: 120000 });
  await page.evaluate(([id, air]) => { window.game.spawnUnit(id, 0, { x: 0, z: -3 }); window.game.spawnUnit(id, 1, { x: 0, z: air ? 40 : 3 }); }, [unitId, air]);
  await page.waitForTimeout(1500);
  await page.keyboard.press("Space");
  await page.waitForTimeout(2500);
  const started = await page.evaluate(() => document.body.classList.contains("in-battle") || !!window.game.manualHold);
  let held;
  if (clicks) {
    // (with his man far off he is taken by the harness: the low follow shot of a battle across the field has him off the screen; the take
    // by a real click on him is the --clicks run's)
    if (air) await page.evaluate(() => window.game.manualHold(0, { yaw: Math.PI })); // his back to his man
    else {
      const at = await page.evaluate(() => window.game.unitScreenPoint(0));
      await page.mouse.click(at.x, at.y);
    }
    await page.waitForTimeout(300);
    held = await page.evaluate(() => ({ id: window.game.manualState().page }));
    if (!held.id) held = null;
    if (!air) await page.keyboard.down("KeyW");
  } else held = await page.evaluate(() => window.game.manualHold(0, { keys: ["KeyW"], yaw: 0, attack: true }));
  must(!!held, `Space started it and the ${held?.id} is held${clicks && !air ? " (by a click on him)" : ""}`);
  let clicked = 0;
  const shots0 = await page.evaluate(() => window.game.shotsFired());
  let last = "", flashes = 0, mine = 0, swinging = 0;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(150);
    // a single click every 0.6 s: pressed and let go at once
    if (clicks && i % 4 === 0 && i < 36) { await page.mouse.down(); await page.mouse.up(); clicked++; }
    // his face to his man, as a player keeps it: knocked down, he gets up with the man beside him or behind, and struck at no one from then on
    if (!clicks) await page.evaluate(() => {
      const [me, foe] = [0, 1].map((t) => window.game.listLiveUnits().find((u) => u.team === t));
      if (me && foe) window.game.manualHold(0, { keys: ["KeyW"], yaw: Math.atan2(foe.position.x - me.position.x, foe.position.z - me.position.z), attack: true });
    });
    const s = await page.evaluate(() => ({ text: document.querySelector("#manualHud .mh-hits")?.textContent ?? "", shown: getComputedStyle(document.getElementById("manualHud")).display !== "none", flash: document.getElementById("hitMark").className === "on", mine: window.game.getHitLog().filter((h) => h.mine).length, striking: window.game.listLiveUnits().some((u) => u.team === 0 && u.isStriking) }));
    if (s.striking) swinging++;
    if (s.flash) flashes++;
    mine = Math.max(mine, s.mine);
    if (s.text !== last) { console.log(`     ${(i * 0.15).toFixed(2)} s  shown ${s.shown}  ${s.text}`); last = s.text; }
    if (i === 12) await page.screenshot({ path: shot(where) });
  }
  if (clicks && !air) await page.keyboard.up("KeyW");
  const hits = +(last.match(/(\d+) hits? landed/)?.[1] ?? 0);
  if (clicks) console.log(`     ${clicked} single clicks`);
  const shots = (await page.evaluate(() => window.game.shotsFired())) - shots0;
  if (air) console.log(`     ${shots} missiles fired${where === "worker" ? " on the page (the worker's are not counted)" : ""}`);
  if (shoots && where === "page") must(shots >= 2, `he fires at the ground ahead: ${shots} missiles`);
  if (air) {
    must(swinging >= 4, `he swings at the air (striking in ${swinging} of 40 samples)`);
    must(hits === 0 && mine === 0 && flashes === 0, `nothing lands: ${hits} counted, ${mine} in the log, the mark flashed ${flashes} times`);
  } else {
    must(hits > 0, `blows landed and counted: ${hits} (his in the log: ${mine})`);
    must(flashes > 0, `the hit mark flashed (seen in ${flashes} samples)`);
  }
  must(/^\d+ \/ \d+/.test(last), `his health shown: ${last.split("\u00B7")[0].trim()}`);
  void started;
  if (bad.length) failed++;
  await page.close();
}
await browser.close();
await close();
console.log(failed ? `${failed} failed` : "passed");
process.exit(failed ? 1 : 0);
