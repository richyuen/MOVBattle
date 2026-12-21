// The worker's battle as a player starts it: units put down with the mouse, Tab to begin (Space pauses), on a bare address. For each case prints whether the
// worker fought it, what differed, and whether the units came back as they stood. Each case is a page of its own, and takes under a minute.
//   node mirror-play.mjs [case ...]     cases: click replay stop stage hill broken; none is all of them, JOBS=2 at a time
//   URL=... a running build, else SNAP=1 builds one (server.mjs)
import fs from "node:fs";
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ALL = ["click", "replay", "stop", "stage", "hill", "broken"];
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
  // Broken: the worker is taken away as it fights
  if (name === "broken") await page.addInitScript(() => { const W = window.Worker; window.Worker = class extends W { constructor(...a) { super(...a); window.__worker = this; } }; });
  try {
    await page.goto(url, { waitUntil: "load", timeout: 120000 });
    await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100, timeout: 120000 });
    await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
    await page.keyboard.press("Shift"); // the first key wakes the worker
    await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200, timeout: 120000 });
    const stats = () => page.evaluate(() => { const m = window.game.mirrorStats(); return { mine: m.mine, frames: m.frames, why: m.why, mismatched: m.mismatched, summons: m.summons ?? 0, warnings: [...new Set(m.scene.warnings)], errors: m.errors.filter((e) => !e.startsWith("progress")), result: m.result ?? null, steps: m.steps, builtMs: m.builtMs, firstFrameMs: m.firstFrameMs }; });
    const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
    const units = () => page.evaluate(() => window.game.listLiveUnits().map((u) => ({ id: u.definition.id, x: +(u.position.x).toFixed(3), z: +(u.position.z).toFixed(3), hp: u.currentHealth, dead: u.isDead })));
    if (name === "stage") {
      await page.evaluate(() => { const c = window.game.listCampaigns()[0]; (window.game.loadCampaignScenario ?? window.game.startCampaignScenario)(c.id, c.scenarios[0].id); });
      await page.waitForTimeout(500);
    }
    if (name === "hill") await page.evaluate(() => window.game.loadMapForCapture("map.hill"));
    // The mouse: the page's own clicks, on both halves of the field (a stage has its enemies already)
    const before0 = (await units()).length;
    for (const [x, y] of [[300, 250], [270, 290], [320, 310], [250, 240], ...(name === "stage" ? [] : [[500, 250], [530, 290], [480, 310], [550, 240]])]) { await page.mouse.click(x, y); await page.waitForTimeout(60); }
    const before = await units();
    must(before.length > before0, `placed by mouse: ${before.length - before0}, on the field ${before.length}`);
    await page.screenshot({ path: `loop/out/mirror-play/${name}-placed.png` });
    const begin = async () => { const f0 = (await stats()).frames; await page.keyboard.press("Tab"); await page.waitForFunction((f) => { const m = window.game.mirrorStats(); return m.frames > f + 5 || m.why; }, f0, { polling: 100, timeout: 30000 }); };
    await begin();
    let s = await stats();
    must(s.mine && !s.why, `the worker fights it${s.why ? ` (no: ${s.why})` : ""}`);
    if (name === "broken") {
      await page.evaluate(() => { window.__worker.terminate(); window.__worker.onerror(new ErrorEvent("error", { message: "taken away by the test" })); });
      await page.waitForTimeout(300);
      s = await stats();
      must(!s.mine, "the battle is called off");
      must(JSON.stringify(await units()) === JSON.stringify(before), "the units stand where they were placed");
      await page.keyboard.press("Tab");
      await page.waitForTimeout(6000);
      s = await stats();
      const after = await units();
      must(!s.mine && after.some((u, i) => Math.hypot(u.x - before[i].x, u.z - before[i].z) > 0.3), "started again, the page fights it");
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
        must(JSON.stringify(await units()) === JSON.stringify(before), "after Play again the units stand as placed, whole");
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
        if (name !== "stage") must(JSON.stringify(await units()) === JSON.stringify(before), "the units stand as placed, whole");
        await page.screenshot({ path: `loop/out/mirror-play/${name}-stopped.png` });
      }
    }
    s = await stats();
    say(`the worker built the armies in ${s.builtMs ?? "-"} ms; its first frame came ${s.firstFrameMs ?? "-"} ms after the countdown`);
    must(s.mismatched === 0, `node lists match (${s.mismatched} differ)`);
    must(s.warnings.length === 0, `scene warnings: ${s.warnings.join(" | ") || "none"}`);
    if (name !== "broken") must(s.errors.length === 0, `worker errors: ${s.errors.join(" | ").slice(0, 400) || "none"}`);
  } catch (err) { must(false, String(err).slice(0, 400)); }
  await page.close();
  failed += bad.length ? 1 : 0;
  console.log(`${name}: ${bad.length ? "FAILED" : "passed"}\n${out.join("\n")}`);
}
const queue = [...wanted];
await Promise.all(Array.from({ length: +(process.env.JOBS ?? 2) }, async () => { while (queue.length) await run(queue.shift()); }));
await browser.close(); close();
process.exit(failed ? 1 : 0);
