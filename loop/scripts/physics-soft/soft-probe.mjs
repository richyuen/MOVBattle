// The soft living (the default under full; ?soft=0 turns it off): the same seeded battle with and without it.
// - Proves the battle is the same one (every live unit's state at each moment).
// - Reports how far the soft bodies are from the animation, and what they cost.
// - Draws both at the same moments, close up, side by side (animation left, soft right).
//   node soft-probe.mjs <out dir> [close|wide]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const dir = process.argv[2];
const view = process.argv[3] ?? "close";
const cam = view === "wide" ? [13, 0.95] : [5.5, 1.15];
// A burst of frames 50 ms apart around first contact, then a few later moments
const moments = view === "wide" ? (process.env.ROSTER === "ranged" ? [1.5, 3, 4.5, 6.5, 9, 12] : [1.5, 3, 4.5, 6.5]) : [0.5, 2.0, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.5, 5];
import { gameServer } from "./server.mjs";
const { url: gameUrl, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
// ROSTER=ranged: missiles, thrown props, a teleporter and summoners, which read hands and add nodes mid-battle
const ranged = process.env.ROSTER === "ranged";
const red = ranged ? ["medieval.archer", "tribal.spear_thrower", "tribal.stoner", "tribal.bone_mage", "custom.dark_puppetmaster", "tribal.clubber"] : ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer", "ancient.hoplite", "tribal.protector"];
const blue = ranged ? ["spooky.skeleton_archer", "pirate.bomb_thrower", "dynasty.ninja", "renaissance.musketeer", "medieval.squire", "custom.dark_puppetmaster"] : ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter", "ancient.shield_bearer", "farmer.halfling"];
const tag = ranged ? `${view}-ranged` : view;
const digests = {}, reports = {};
// BASE=1: only the battle without it, for its digest (to compare against the code before the soft living)
const base = !!process.env.BASE;
for (const soft of base ? ["0"] : ["0", "1"]) {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${gameUrl}?art=wood&physics=full&swings=off&soft=${soft}`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async ([red, blue, cam]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    for (let i = 0; i < 18; i++) {
      g.spawnUnit(red[i % red.length], 0, { x: -4 - Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
      g.spawnUnit(blue[i % blue.length], 1, { x: 4 + Math.floor(i / 6) * 1.3, z: -3.5 + (i % 6) * 1.4 });
    }
    g.frameCamera({ x: 0, y: 0.6, z: 0 }, cam[0], -Math.PI / 2 + 0.5, cam[1]); g.renderFrames(6);
    g.startBattleImmediate();
  }, [red, blue, cam]);
  await page.screenshot({ path: `${dir}/warm.png` }); // the first shot of a page comes out blank
  let t = 0;
  digests[soft] = []; reports[soft] = [];
  for (const [k, at] of moments.entries()) {
    const ms = Math.round((at - t) * 1000);
    const out = await page.evaluate(([ms, cam]) => {
      // One frame drawn per step, as the live game does: the soft pose is written and put back between every two steps
      for (let left = ms; left > 0; left -= 50) { window.advanceTime(Math.min(50, left)); window.game.renderFrames(1); }
      let soft = { men: 0, mean: [], most: [], ms: 0, snaps: 0 }; try { soft = window.game.softReport(); } catch { /* the code before the soft living */ }
      window.game.frameCamera({ x: 0, y: 0.6, z: 0 }, cam[0], -Math.PI / 2 + 0.5, cam[1]); window.game.renderFrames(4);
      return { soft, units: JSON.stringify(window.game.listLiveUnits().map((u) => [u.definition.id, u.team, u.position.x, u.position.z, u.body.root.position.y, u.health, u.physicsState, u.body.root.rotation.y])), rag: window.game.ragdollReport() };
    }, [ms, cam]);
    t = at;
    digests[soft].push(out.units); reports[soft].push({ at, ...out.soft, stepMs: +out.rag.stepMs.toFixed(1), livingMs: +out.rag.livingMs.toFixed(1), drawMs: +out.rag.drawMs.toFixed(1), restoreMs: +out.rag.restoreMs.toFixed(1), frames: out.rag.frames });
    await page.screenshot({ path: `${dir}/soft-${tag}-${soft}-${k}.png` });
  }
  await page.close();
}
import("node:crypto").then((c) => console.log(`digest without soft: ${c.createHash("sha1").update(digests["0"].join("|")).digest("hex")}`));
if (base) { await browser.close(); await new Promise((r) => setTimeout(r, 200)); process.exit(0); }
let same = true;
for (const k of moments.keys()) if (digests["0"][k] !== digests["1"][k]) { same = false; console.log(`battle differs at ${moments[k]} s`); }
console.log(same ? `same battle at all ${moments.length} moments (${JSON.parse(digests["0"].at(-1)).length} live units at the end)` : "BATTLE DIFFERS");
const names = ["pelvis", "neck", "head", "Lsho", "Lelb", "Lhand", "Rsho", "Relb", "Rhand", "Lhip", "Lknee", "Lfoot", "Rhip", "Rknee", "Rfoot"];
for (const r of reports["1"]) console.log(`${r.at}s men ${r.men} snaps ${r.snaps} kicks ${r.kicks} softMs ${r.ms} draw ${r.drawMs} restore ${r.restoreMs} frames ${r.frames} | mean cm: ${[1, 2, 4, 5, 8, 10, 11].map((k) => `${names[k]} ${(r.mean[k] * 100).toFixed(1)}`).join(" ")} | most cm: head ${(r.most[2] * 100).toFixed(0)} Rhand ${(r.most[8] * 100).toFixed(0)} Lhand ${(r.most[5] * 100).toFixed(0)} pelvis ${(r.most[0] * 100).toFixed(0)}`);
const r0 = reports["0"].at(-1); console.log(`without: draw ${r0.drawMs} restore ${r0.restoreMs} frames ${r0.frames}`);
const img = (f) => `data:image/png;base64,${readFileSync(`${dir}/${f}`).toString("base64")}`;
const rows = moments.map((at, k) => `<tr><td class="t">${at} s</td><td><img src="${img(`soft-${tag}-0-${k}.png`)}"></td><td><img src="${img(`soft-${tag}-1-${k}.png`)}"></td></tr>`).join("");
writeFileSync(`${dir}/soft-${tag}.html`, `<html><body style="margin:0;background:#222;color:#eee;font:16px sans-serif"><table cellspacing="4"><tr><td></td><th>animation (today)</th><th>soft living</th></tr>${rows}</table></body></html>`);
const sheet = await browser.newPage({ viewport: { width: 1510, height: 400 } });
await sheet.goto(`file:///${dir}/soft-${tag}.html`);
await sheet.screenshot({ path: `${dir}/soft-${tag}.png`, fullPage: true });
await browser.close(); closeServer();
console.log(`${dir}/soft-${tag}.png`);
