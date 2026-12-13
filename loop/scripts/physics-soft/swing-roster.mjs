// The roster's swings, one look each: every unit fights one duel, and is photographed when its first blow is on its way down and when it
// lands (side on, the unit on the left). Says for each whether its drawn weapon follows the swing (see _followDrawnWeapon), how far it was
// turned, and what its other hand holds. For reading a whole roster after a change to how weapons are swung.
//   node swing-roster.mjs <out dir> [id filter, a regex] [pages at once]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const dir = process.argv[2];
const filter = new RegExp(process.argv[3] ?? ".");
const lanes = +(process.argv[4] ?? 4);
const strip = +(process.env.STRIP ?? 0);
mkdirSync(dir, { recursive: true });
import { gameServer } from "./server.mjs";
const { url: base, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 300, height: 260 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${base}?art=wood&physics=full&soft=0`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.addStyleTag({ content: "body > *:not(canvas) { display: none !important; }" });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  await page.screenshot({ path: `${dir}/warm.png` }); // the first shot of a page comes out blank
  return page;
};
const first = await open();
const ids = (await first.evaluate(() => window.game.listUnitDefinitions().map((d) => d.id))).filter((id) => filter.test(id));
const results = [];
const queue = [...ids];
const lane = async (page) => {
  for (let id = queue.shift(); id; id = queue.shift()) {
    // Sets the duel up and says what the unit holds
    const held = await page.evaluate((id) => {
      const g = window.game; g.resetBattle(); g.resetClock();
      try { g.spawnUnit(id, 0, { x: -1.6, z: 0 }); } catch (e) { return { err: String(e).slice(0, 80) }; }
      g.spawnUnit("medieval.squire", 1, { x: 1.6, z: 0 });
      g.renderFrames(3);
      const red = g.listLiveUnits().find((u) => u.team === 0 && !u.linkedParent);
      if (!red?.body?.rightHand || !red.animator) return { err: "no hands" };
      const measure = (hand) => {
        const pieces = hand.getChildren().filter((n) => n.getVerticesData && n.name === "wood");
        let far = 0;
        const each = (f) => { for (const m of pieces) { const p = m.getVerticesData("position") ?? []; for (let i = 0; i < p.length; i += 3) f(p[i], p[i + 1], p[i + 2]); } };
        each((x, y, z) => { far = Math.max(far, Math.hypot(x, y, z)); });
        if (far < 1e-3) return { far: 0, back: 0 };
        let tx = 0, ty = 0, tz = 0;
        each((x, y, z) => { if (Math.hypot(x, y, z) > far * 0.85) { tx += x; ty += y; tz += z; } });
        const l = Math.hypot(tx, ty, tz) || 1;
        let back = 0;
        each((x, y, z) => { back = Math.max(back, -(x * tx + y * ty + z * tz) / l); });
        return { far: +far.toFixed(2), back: +(back / far).toFixed(2) };
      };
      window.__red = red;
      const head = red.body.headTop.getAbsolutePosition().y;
      window.__look = () => g.frameCamera({ x: red.body.root.position.x + 0.5, y: head * 0.55, z: red.body.root.position.z }, 3.4 * Math.max(1, head / 1.5), -Math.PI / 2, 1.25);
      window.__look(); g.renderFrames(2);
      g.startBattleImmediate();
      return { walk: red.animator.walkStyle, R: measure(red.body.rightHand), L: red.body.leftHand ? measure(red.body.leftHand) : null };
    }, id);
    if (held.err) { results.push({ id, ...held }); continue; }
    // Steps to a moment: the blow on its way (the aim half taken up) or landed (the unit's first hit), and frames it
    const until = (what) => page.evaluate((what) => {
      const g = window.game, red = window.__red, a = red.animator;
      const hits = () => g.getHitLog().filter((x) => x.attackerUnit === red.definition.id).length;
      window.__clock ??= 0;
      const at = hits();
      let ok = false;
      while (window.__clock < 7 * 60 && !red.isDead) {
        window.advanceTime(1000 / 60); window.__clock++;
        const p = a._attackDuration > 0 ? a._attackTimer / a._attackDuration : 0;
        if (what === "way" ? (a._aimWeight ?? 0) > 0.05 || (p > 0.3 && p < 1 && window.__clock > 20) || hits() > at : hits() > at) { ok = true; break; }
      }
      window.__look(); g.renderFrames(2);
      const turned = a._drawnWeapon?.pieces?.[0]?.rotationQuaternion;
      return { ok, t: +(window.__clock / 60).toFixed(2), aim: +(a._aimWeight ?? 0).toFixed(2), follow: +(a._drawnW ?? 0).toFixed(2), turn: turned ? Math.round(2 * Math.acos(Math.min(1, Math.abs(turned.w))) * 180 / Math.PI) : 0, hidden: !!a._carry?.weapon?.prop?.node, follows: !!a._drawnWeapon, state: a.state };
    }, what);
    const way = await until("way");
    const tag = id.replace(".", "-");
    if (way.ok) { await page.screenshot({ path: `${dir}/warm.png` }); await page.screenshot({ path: `${dir}/roster-${tag}-way.png` }); }
    // STRIP=n: n more looks between the two, 3 frames apart, for following one blow down
    let between = 0;
    for (; way.ok && between < strip; between++) {
      const done = await page.evaluate(() => { const g = window.game, red = window.__red; const n = () => g.getHitLog().filter((x) => x.attackerUnit === red.definition.id).length; const at = n(); for (let i = 0; i < 3 && n() === at; i++) { window.advanceTime(1000 / 60); window.__clock++; } window.__look(); g.renderFrames(2); return n() > at; });
      await page.screenshot({ path: `${dir}/roster-${tag}-mid${between}.png` });
      if (done) { between++; break; }
    }
    const land = way.ok && !strip ? await until("land") : { ok: false };
    if (land.ok) await page.screenshot({ path: `${dir}/roster-${tag}-land.png` });
    held.between = between;
    await page.evaluate(() => { window.__clock = 0; });
    results.push({ id, ...held, way, land });
    console.log(`${id}: right ${held.R.far} m (${held.R.back} behind) left ${held.L?.far ?? "-"} m (${held.L?.back ?? "-"})  ${way.ok ? `aim ${way.aim} follow ${way.follow} turned ${way.turn} deg at ${way.t} s` : "no blow"}${land.ok ? `; landed ${land.t} s aim ${land.aim} follow ${land.follow} turned ${land.turn} deg` : ""}${way.ok || land.ok ? (land.follows ?? way.follows ? "" : "  NOT FOLLOWED") : ""}`);
  }
};
const pages = [first];
for (let i = 1; i < Math.min(lanes, ids.length); i++) pages.push(await open());
await Promise.all(pages.map(lane));
results.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
writeFileSync(`${dir}/roster.json`, JSON.stringify(results, null, 1));
// Sheets of 12 units, each its two moments side by side
const img = (f) => { try { return `data:image/png;base64,${readFileSync(`${dir}/${f}`).toString("base64")}`; } catch { return ""; } };
const shown = results.filter((r) => r.way?.ok);
const per = strip ? 4 : 12;
const sheet = await browser.newPage({ viewport: { width: 3 * 610, height: 400 } });
for (let s = 0; s * per < shown.length; s++) {
  let html = "";
  for (const r of shown.slice(s * per, s * per + per)) {
    const tag = r.id.replace(".", "-");
    const note = `${r.land?.follows ?? r.way.follows ? `follows, turned ${r.land?.turn ?? r.way.turn}°` : "not followed"}; left ${r.L?.far ?? 0} m`;
    html += `<div style="display:${strip ? "block" : "inline-block"};width:${strip ? 1830 : 604}px;margin:2px"><img width="300" src="${img(`roster-${tag}-way.png`)}">${Array.from({ length: r.between ?? 0 }, (_, k) => `<img width="300" src="${img(`roster-${tag}-mid${k}.png`)}">`).join("")}<img width="300" src="${img(`roster-${tag}-land.png`)}"><div>${r.id} — ${note}</div></div>`;
  }
  writeFileSync(`${dir}/roster-sheet-${s + 1}.html`, `<html><body style="margin:0;background:#222;color:#eee;font:13px sans-serif">${html}</body></html>`);
  await sheet.goto(`file:///${dir.replace(/\\/g, "/")}/roster-sheet-${s + 1}.html`);
  await sheet.screenshot({ path: `${dir}/roster-sheet-${s + 1}.png`, fullPage: true });
}
await browser.close(); closeServer();
console.log(`${shown.length} of ${results.length} units struck a blow; sheets in ${dir}/roster-sheet-*.png`);
