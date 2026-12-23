// Highlights (render/highlights.ts) as a player meets them: a battle fought in the worker, then "Watch highlights" on the result. Is what is watched the
// battle that was fought? Every blow and every ability the worker tells of the replay is held against the first time's, to the thousandth.
//   node loop/scripts/physics-soft/highlights-play.mjs [case ...]      URL=... a running build, else SNAP=1 builds one (server.mjs)
// The cases, each in a page (so a worker) of its own, all of them side by side, about a minute:
//   mouse    ten men put down by mouse on the first map and Tab, everything at its own pace, with shots of the replay's cuts (loop/out/highlights-play)
//   map      a map the worker has not built before: building one takes the battle's random numbers
//   kinds    what counts on from battle to battle if it is let: boards cut by their number, spells that burst by a clock, riders who step off mid-battle
//   level    a level, the player's men beside its own (some of those turned): the replay stopped by Tab is back at the result, and is watched again
// Prove a determinism claim on a built copy, not on the dev server: the bundler may drop a Math.random() whose result goes nowhere.
import fs from "node:fs";
import { createRequire } from "node:module";
import { gameServer } from "./server.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const CASES = {
  mouse: { own: true },
  map: { map: "map.farmer_snow", men: ["tribal.clubber", "medieval.archer", "tribal.spear_thrower", "medieval.squire", "ancient.hoplite", "tribal.protector", "viking.headbutter", "renaissance.musketeer"] },
  kinds: { map: "sandbox.tribal", men: ["tribal.protector", "legacy.wizard", "secret.raptor_rider", "ancient.hoplite", "legacy.chariot", "secret.sensei", "secret.raptor_rider"] },
  level: { level: ["fantasy_good", "fantasy_good.fortified_formation"] },
};
const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(CASES);
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
const out = "loop/out/highlights-play";
fs.mkdirSync(out, { recursive: true });
const started = Date.now();
let bad = 0;

/** In the page, before the game: stands between it and its worker, notes what the worker tells of each battle fought, and hurries battles that are not watched for their looks */
const listen = (own) => {
  const Native = window.Worker, sent = new Map(), fought = (window.__fought = []);
  window.Worker = class extends Native {
    constructor(...a) {
      super(...a);
      this.addEventListener("message", ({ data: m }) => {
        const b = sent.get(m.id);
        if (!b) return;
        for (const h of m.hits ?? []) b.blows.push(`${h.t.toFixed(3)} s: ${h.attackerUnit} hits ${h.targetUnit} at ${h.x.toFixed(3)}, ${h.z.toFixed(3)}`);
        for (const a of m.abilities ?? []) b.abilities.push(`${a.t.toFixed(3)} s: ${a.unit} does ${a.kind} at ${a.x.toFixed(3)}, ${a.z.toFixed(3)}`);
        b.made += m.spawns?.length ?? 0;
        if (m.type === "result") b.end = `winner ${m.result.winner}, ${m.result.durationSeconds.toFixed(3)} s, ${m.result.teamALiving} : ${m.result.teamBLiving} left`;
      });
    }
    postMessage(m, transfer) {
      if (m?.type === "battle") sent.set(m.id, { blows: [], abilities: [], made: 0, end: null });
      if (m?.type === "rate" && window.__hurry) m = { ...m, rate: 8 };
      super.postMessage(m, transfer);
      if (m?.type !== "go") return;
      fought.push(sent.get(m.id));
      if (window.__hurry) super.postMessage({ type: "rate", id: m.id, rate: 8 });
    }
  };
  window.__hurry = !own;
  // the men a battle left, noted as its result comes up: whoever was off his feet then comes down and gets up while it is shown (SimulationSystem.settleFallen)
  let up = false;
  addEventListener("DOMContentLoaded", () => {
    const over = document.getElementById("resultOverlay");
    new MutationObserver(() => {
      const now = over.classList.contains("visible");
      if (now && !up) window.__left = window.game.listLiveUnits().map((u) => `${u.definition.id}@${u.position.x.toFixed(2)},${u.position.z.toFixed(2)}:${Math.round(u.currentHealth)}`).sort().join(" ");
      up = now;
    }).observe(over, { attributes: true, attributeFilter: ["class"] });
  });
};
/** Where two battles part, or null if they do not */
const parting = (a, b) => {
  for (const k of ["blows", "abilities"]) for (let i = 0; i < Math.max(a[k].length, b[k].length); i++) if (a[k][i] !== b[k][i]) return `${a[k][i] ?? "nothing more"}\n         the replay: ${b[k][i] ?? "nothing more"}`;
  return a.end !== b.end || a.made !== b.made ? `${a.end}, ${a.made} made in the battle\n         the replay: ${b.end}, ${b.made}` : null;
};

async function play(name) {
  const c = CASES[name], lines = [], must = (ok, s) => { lines.push(`  ${ok ? "ok  " : "FAIL"} ${s}`); if (!ok) bad++; };
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  page.on("pageerror", (e) => must(false, `page error: ${e.message}`));
  // (what the driver mutters as several pages build their shaders at once, and Chrome of the canvas read here, says nothing of the game)
  page.on("console", (m) => { if ((m.type() === "warning" || m.type() === "error") && !/GL_INVALID_VALUE: glGetProgramiv|GPU stall|willReadFrequently/.test(m.text())) lines.push(`       ${m.type()}: ${m.text().slice(0, 240)}`); });
  const shown = (id) => page.evaluate((id) => getComputedStyle(document.getElementById(id)).display !== "none", id);
  const isOver = () => page.evaluate(() => document.getElementById("resultOverlay").classList.contains("visible"));
  const over = () => page.waitForFunction(() => document.getElementById("resultOverlay").classList.contains("visible"), undefined, { polling: 100, timeout: 150000 });
  const survivors = () => page.evaluate(() => window.__left);
  const result = () => page.evaluate(() => ["resultTitle", "btnResultPrimary", "btnResultSecondary", "btnResultHighlights"].map((id) => document.getElementById(id)).filter((e) => getComputedStyle(e).display !== "none").map((e) => e.textContent.trim()).join(" | "));
  const fought = () => page.evaluate(() => window.__fought);
  /** How much of the field bears the battle's marks: the painted pixels of their sheet (render/battleMarks.ts) */
  const trodden = () => page.evaluate(() => {
    const c = window.__scene.textures.find((t) => t.name === "battleMarks").getContext(), d = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n;
  });
  const watch = async () => { await page.click("#btnResultHighlights"); await page.waitForTimeout(400); };
  try {
    await page.addInitScript(listen, !!c.own);
    await page.goto(`${url}${c.own ? "" : "?mirror=1"}`, { waitUntil: "load", timeout: 120000 });
    await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100, timeout: 120000 });
    await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
    await page.keyboard.press("Shift");
    await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 100, timeout: 120000 });
    if (c.own) {
      for (const [x, y] of [[300, 250], [270, 290], [320, 310], [250, 240], [290, 200], [500, 250], [530, 290], [480, 310], [550, 240], [510, 200]]) { await page.mouse.click(x, y); await page.waitForTimeout(60); }
      await page.keyboard.press("Tab");
    } else {
      const n = await page.evaluate(({ map, men, level }) => {
        const g = window.game, got = level ? g.loadCampaignScenario(...level) : g.loadMapForCapture(map), lay = g.describeMapLayout();
        const mine = men ?? got.scenario.restrictions.allowedUnitIds.slice(0, 8);
        let n = 0;
        for (const team of level ? [0] : [0, 1]) {
          const q = (lay.placementZones.length ? lay.placementZones : lay.zones).find((z) => z.team === team), front = team ? q.x - q.w / 2 + 5 : q.x + q.w / 2 - 5;
          mine.forEach((id, i) => { if (g.spawnUnit(id, team, { x: front + (team ? 2 : -2) * (i % 2), z: q.z + (i - (mine.length - 1) / 2) * Math.min(3.4, q.d / mine.length) })) n++; });
        }
        return n;
      }, c);
      must(n >= 6, `men set down: ${n}`);
      await page.waitForTimeout(200);
      await page.evaluate(() => window.game.startBattleImmediate());
    }
    await over();
    const first = await survivors(), was = await result(), stats = await page.evaluate(() => window.game.mirrorStats());
    must(stats.frames > 20 && !stats.why, `the battle was the worker's (${stats.frames} frames${stats.why ? `, ${stats.why}` : ""})`);
    must(await shown("btnResultHighlights"), `Watch highlights is offered (${was})`);
    if (await shown("btnResultHighlights")) {
      if (c.level) await page.evaluate(() => { window.__hurry = false; });
      const worn = await trodden();
      await watch();
      const begun = await shown("replayBadge");
      must(begun && !(await isOver()), `the replay begins and says so${begun ? "" : ` ("${await page.evaluate(() => document.getElementById("statusText").textContent)}")`}`);
      if (begun && !c.men) { const left = await trodden(); must(left < worn / 3, `on ground as it was before the battle (${left} of ${worn} pixels marked)`); }
      if (begun && c.level) {
        await page.waitForTimeout(1500);
        await page.keyboard.press("Tab");
        await page.waitForTimeout(500);
        must(await isOver() && !(await shown("replayBadge")) && await result() === was, `Tab stops it, back at the result (${await result()})`);
        await page.evaluate(() => { window.__hurry = true; });
        await watch();
        must(!(await isOver()) && await shown("replayBadge"), "it begins again");
      }
      const t0 = Date.now();
      if (begun && c.own) for (let n = 0; !(await isOver()) && Date.now() - t0 < 120000; ) {
        await page.waitForTimeout(700);
        if (n < 16) await page.screenshot({ path: `${out}/replay-${String(n++).padStart(2, "0")}.png` });
      }
      if (begun) {
        await over();
        const all = await fought(), apart = parting(all[0], all.at(-1));
        must(!apart, `the replay is the battle that was fought: ${all[0].blows.length} blows, ${all[0].abilities.length} abilities, ${all[0].made} men made in it; ${all[0].end}${apart ? `\n       they part: ${apart}` : ""}`);
        const left = await survivors();
        must(left === first, `the same men are left, where they were left, as hurt as they were${left === first ? "" : `\n         the battle: ${first}\n         the replay: ${left}`}`);
        must(!(await shown("replayBadge")) && await result() === was, "the badge is gone after, the result as it was");
        const undrawn = await page.evaluate(() => window.game.mirrorStats().mismatched);
        must(!undrawn, `every man was drawn from the worker's (${undrawn} not)`);
      }
    }
    await page.screenshot({ path: `${out}/${name}-result.png` });
  } catch (e) { must(false, String(e).slice(0, 400)); }
  await page.close();
  console.log(`${name}\n${lines.join("\n")}`);
}

for (const f of fs.readdirSync(out)) if (/^replay-\d+\.png$/.test(f)) fs.rmSync(`${out}/${f}`);
await Promise.all(names.map(play));
// a sheet of the replay's frames
const shots = fs.readdirSync(out).filter((f) => /^replay-\d+\.png$/.test(f)).sort();
if (shots.length) {
  const p = await browser.newPage({ viewport: { width: 4 * 404, height: Math.ceil(shots.length / 4) * 254 } });
  await p.setContent(`<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(4,400px);gap:4px">${shots.map((f) => `<img width="400" src="data:image/png;base64,${fs.readFileSync(`${out}/${f}`).toString("base64")}">`).join("")}</body>`);
  await p.screenshot({ path: `${out}/replay-sheet.png` });
}
console.log(`${bad ? `${bad} FAILED` : "all ok"}, ${((Date.now() - started) / 1000).toFixed(0)} s`);
await browser.close();
close();
process.exit(bad ? 1 : 0);
