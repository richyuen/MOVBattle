// The worker's battle as a player starts it: units put down with the mouse, Tab to begin (Space pauses), on a bare address. For each case prints whether the
// worker fought it, what differed, and whether the units came back as they stood. In a level (the last three) those are its own men and the player's, and the budget
// with them: when the battle is stopped, lost and tried again, won and played again, and when the worker was lost and the page fought it. Each case is a page of its
// own, and takes under a minute.
//   node mirror-play.mjs [case ...]     cases: click replay stop hill broken stage won stagebroken; none is all of them, JOBS=4 at a time
//   URL=... a running build, else SNAP=1 builds one (server.mjs)
import fs from "node:fs";
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ALL = ["click", "replay", "stop", "hill", "broken", "stage", "won", "stagebroken"];
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
fs.mkdirSync("loop/out/mirror-play", { recursive: true });
let failed = 0;

async function run(name) {
  const out = [], bad = [], say = (s) => out.push(`  ${s}`), must = (ok, s) => { say(`${ok ? "ok  " : "FAIL"} ${s}`); if (!ok) bad.push(s); };
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  page.on("pageerror", (e) => must(false, `page error: ${e.message}`));
  page.on("console", (m) => { if (/worker|mirror/i.test(m.text()) && m.type() === "warning") say(`warning: ${m.text().slice(0, 240)}`); });
  const broken = name.endsWith("broken"), level = name === "won" || name.startsWith("stage");
  // Broken: the worker is taken away as it fights. In a level it is hurried where a battle is fought to its end
  if (broken || level) await page.addInitScript(() => {
    const W = window.Worker;
    window.Worker = class extends W {
      constructor(...a) { super(...a); window.__worker = this; }
      postMessage(m, t) { super.postMessage(m, t); if (m?.type === "go" && window.__hurry) super.postMessage({ type: "rate", id: m.id, rate: 8 }); }
    };
  });
  try {
    await page.goto(url, { waitUntil: "load", timeout: 120000 });
    await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100, timeout: 120000 });
    await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
    await page.keyboard.press("Shift"); // the first key wakes the worker
    await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200, timeout: 120000 });
    const stats = () => page.evaluate(() => { const m = window.game.mirrorStats(); return { mine: m.mine, frames: m.frames, why: m.why, mismatched: m.mismatched, summons: m.summons ?? 0, warnings: [...new Set(m.scene.warnings)], errors: m.errors.filter((e) => !e.startsWith("progress")), result: m.result ?? null, steps: m.steps, builtMs: m.builtMs, firstFrameMs: m.firstFrameMs }; });
    const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
    const units = () => page.evaluate(() => window.game.listLiveUnits().map((u) => ({ id: u.definition.id, team: u.team, x: +(u.position.x).toFixed(3), z: +(u.position.z).toFixed(3), yaw: +(u.body.root.rotation.y).toFixed(3), hp: u.currentHealth, dead: u.isDead })));
    // the counters: what the player's men cost (in a level "320 / 600", of what there is to spend), how many they are, what the other side is worth, its men
    const counters = () => page.evaluate(() => ["budgetAmount", "budgetUnits", "budgetAmountB", "budgetUnitsB"].map((id) => document.getElementById(id).textContent).join(" | "));
    const field = async () => JSON.stringify([await units(), await counters()]);
    const says = () => page.evaluate(() => document.getElementById("statusText").textContent);
    let bare = null;
    if (level) {
      await page.evaluate(() => { const c = window.game.listCampaigns()[0]; (window.game.loadCampaignScenario ?? window.game.startCampaignScenario)(c.id, c.scenarios[0].id); });
      await page.waitForTimeout(500);
      if (name === "won") await page.click("#btnUnlimited");
      bare = await field();
    }
    if (name === "hill") await page.evaluate(() => window.game.loadMapForCapture("map.hill"));
    // The mouse: the page's own clicks, on both halves of the field (a level has its enemies already; to be won, it is met with twice as many men)
    const before0 = (await units()).length, budget = +(await counters()).match(/\/ (\d+)/)?.[1];
    const more = name === "won" ? [[280, 210], [240, 285], [300, 340], [335, 275], [262, 330], [225, 252], [315, 215], [345, 240]] : level ? [] : [[500, 250], [530, 290], [480, 310], [550, 240]];
    for (const [x, y] of [[300, 250], [270, 290], [320, 310], [250, 240], ...more]) { await page.mouse.click(x, y); await page.waitForTimeout(60); }
    const before = await units();
    must(before.length > before0, `placed by mouse: ${before.length - before0}, on the field ${before.length}`);
    let set = await field();
    const back = async (when) => must(await field() === set, `${when}, the units stand as placed, whole${level ? `, and the counters read as before the battle (${await counters()})` : ""}`);
    if (level) {
      const spent = await page.evaluate(() => window.game.listLiveUnits().filter((u) => u.team === 0).reduce((sum, u) => sum + u.definition.cost, 0));
      must((await counters()).startsWith(`${spent} / ${name === "won" ? "\u221e" : budget} |`), `the player's men are paid for: ${await counters()}`);
    }
    await page.screenshot({ path: `loop/out/mirror-play/${name}-placed.png` });
    const begin = async () => { const f0 = (await stats()).frames; await page.keyboard.press("Tab"); await page.waitForFunction((f) => { const m = window.game.mirrorStats(); return m.frames > f + 5 || m.why; }, f0, { polling: 100, timeout: 30000 }); };
    /** Where a click finds a man of that side: the one of them set down last, if he can be seen */
    const spotOf = (team) => page.evaluate((team) => {
      const scene = window.__scene, m = scene.getTransformMatrix().m;
      for (const u of window.game.listLiveUnits().filter((u) => u.team === team).reverse()) for (const share of [0.5, 0.7, 0.3]) {
        const { x, z } = u.position, y = window.game.groundHeight(x, z) + share * u.body.metrics.overallHeight, w = x * m[3] + y * m[7] + z * m[11] + m[15];
        const at = [((x * m[0] + y * m[4] + z * m[8] + m[12]) / w + 1) / 2 * innerWidth, (1 - (x * m[1] + y * m[5] + z * m[9] + m[13]) / w) / 2 * innerHeight];
        if (scene.pick(...at)?.pickedMesh?.metadata?.runtimeUnit?.team === team) return at;
      }
      return [1, 1];
    }, team);
    /** The level's battle to its end, and the result's button that has it fought again */
    const toTheEnd = async (title, button) => {
      await page.waitForFunction(() => document.getElementById("resultOverlay").classList.contains("visible"), undefined, { polling: 100, timeout: 60000 });
      await page.waitForTimeout(600);
      const read = () => page.evaluate(() => [document.getElementById("resultTitle").textContent, ...["btnResultPrimary", "btnResultSecondary"].map((id) => document.getElementById(id).textContent.trim())]);
      const got = await read();
      must(got[0] === title && got.includes(button), `the result: ${got.join(", ")}`);
      await page.screenshot({ path: `loop/out/mirror-play/${name}-result.png` });
      await page.click(got[1] === button ? "#btnResultPrimary" : "#btnResultSecondary");
      await page.waitForTimeout(400);
      await back(button);
      await page.screenshot({ path: `loop/out/mirror-play/${name}-again.png` });
    };
    if (name === "won") await page.evaluate(() => { window.__hurry = true; });
    await begin();
    let s = await stats();
    must(s.mine && !s.why, `the worker fights it${s.why ? ` (no: ${s.why})` : ""}`);
    if (broken) {
      await page.evaluate(() => { window.__worker.terminate(); window.__worker.onerror(new ErrorEvent("error", { message: "taken away by the test" })); });
      await page.waitForTimeout(300);
      s = await stats();
      must(!s.mine, "the battle is called off");
      await back("then");
      await page.keyboard.press("Tab");
      await page.waitForTimeout(6000);
      s = await stats();
      const after = await units();
      must(!s.mine && after.some((u, i) => Math.hypot(u.x - before[i].x, u.z - before[i].z) > 0.3), "started again, the page fights it");
      if (level) { await page.keyboard.press("Tab"); await page.waitForTimeout(400); await back("stopped"); }
    } else if (name === "won") {
      await toTheEnd("Victory!", "Fight it again");
    } else {
      await page.waitForTimeout(4000);
      await page.screenshot({ path: `loop/out/mirror-play/${name}-fight.png` });
      const mid = await units();
      must(mid.some((u, i) => before[i] && Math.hypot(u.x - before[i].x, u.z - before[i].z) > 0.3), "the units move");
      if (name === "click") {
        // Space pauses the worker's battle and starts it again
        const clock = () => page.evaluate(() => window.game.mirrorStats().worldTime);
        await page.keyboard.press("Space");
        await page.waitForTimeout(300);
        const p0 = await clock();
        await page.waitForTimeout(800);
        must((await clock()) === p0, "Space pauses it");
        await page.keyboard.press("Space");
        await page.waitForTimeout(600);
        must((await clock()) > p0, "Space starts it again");
        // a unit held by hand (the harness's hold, as a click on him takes him) faces where he is told in the worker's battle
        const held = await page.evaluate(() => window.game.manualHold(0, { yaw: 2.5, attack: false }));
        await page.waitForTimeout(600);
        const yaw = await page.evaluate(() => window.game.listLiveUnits().filter((u) => !u.linkedParent)[0].body.root.rotation.y);
        must(held && Math.abs(yaw - 2.5) < 0.05, `a held unit turns as he is told (${yaw.toFixed(2)})`);
        await page.evaluate(() => window.game.manualHold(null));
      }
      if (name === "replay") {
        await page.waitForFunction(() => window.game.mirrorStats().result, undefined, { polling: 200, timeout: 60000 });
        must(await page.evaluate(() => document.getElementById("resultOverlay").classList.contains("visible")), "the result is shown");
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `loop/out/mirror-play/${name}-result.png` });
        await page.evaluate(() => window.game.playAgain());
        await back("after Play again");
        await page.waitForTimeout(400);
        await page.screenshot({ path: `loop/out/mirror-play/${name}-again.png` });
        await begin();
        s = await stats();
        must(s.mine && !s.why, `the worker fights the second battle${s.why ? ` (no: ${s.why})` : ""}`);
      } else {
        await page.keyboard.press("Tab");
        await page.waitForTimeout(400);
        s = await stats();
        must(!s.mine, "Tab stops it");
        await back("then");
        await page.screenshot({ path: `loop/out/mirror-play/${name}-stopped.png` });
        if (level) {
          // one of the player's is taken off and another set down; the level's own stay
          const spent = parseInt(await counters());
          await page.mouse.click(...await spotOf(0), { button: "right" });
          must(parseInt(await counters()) < spent && (await units()).length === before.length - 1, `a right click takes one of the player's off: ${await counters()}`);
          await page.mouse.click(...await spotOf(1), { button: "right" });
          must((await units()).length === before.length - 1 && /cannot be removed/.test(await says()), `and none of the level's ("${await says()}")`);
          await page.mouse.click(230, 300);
          must(parseInt(await counters()) === spent && (await units()).length === before.length, `another is set down: ${await counters()}`);
          set = await field();
          await page.evaluate(() => { window.__hurry = true; });
          await begin();
          await toTheEnd("Defeat!", "Retry");
          await page.keyboard.press("KeyR");
          await page.waitForTimeout(400);
          must(await field() === bare, `R brings the level bare: ${await counters()}`);
        }
      }
    }
    s = await stats();
    say(`the worker built the armies in ${s.builtMs ?? "-"} ms; its first frame came ${s.firstFrameMs ?? "-"} ms after the countdown`);
    must(s.mismatched === 0, `node lists match (${s.mismatched} differ)`);
    must(s.warnings.length === 0, `scene warnings: ${s.warnings.join(" | ") || "none"}`);
    if (!broken) must(s.errors.length === 0, `worker errors: ${s.errors.join(" | ").slice(0, 400) || "none"}`);
  } catch (err) { must(false, String(err).slice(0, 400)); }
  await page.close();
  failed += bad.length ? 1 : 0;
  console.log(`${name}: ${bad.length ? "FAILED" : "passed"}\n${out.join("\n")}`);
}
const queue = [...wanted];
await Promise.all(Array.from({ length: +(process.env.JOBS ?? 4) }, async () => { while (queue.length) await run(queue.shift()); }));
await browser.close(); close();
process.exit(failed ? 1 : 0);
