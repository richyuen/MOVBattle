// Close frames of a small battle, for looking at a unit's motion over an action (render/unitLife.ts and the like).
//   node loop/scripts/probes/life-frames.mjs <name> <red ids,> <blue ids,> [stepMs=150] [count=10] [warmMs=300] [apart=6] [radius=6] [query]
//   SNAP=1 builds the working tree. ALPHA=, BETA= and Y= set the camera angles and the height it looks at. GAP=3 sets the units 3 m apart across the line; EACH=1 turns the camera on red's units one by one. -> loop/out/life-frames/<name>.png: the frames in rows of five, the camera on red's first unit.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
import { gameServer } from "../physics-soft/server.mjs";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const [name, red, blue, step = "150", count = "10", warm = "300", apart = "6", radius = "6", query = "polish=-miniature,-motes,-bases"] = process.argv.slice(2);
const out = path.resolve("loop/out/life-frames"); fs.mkdirSync(out, { recursive: true });
const { url, close } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 420, height: 320 } });
page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
await page.routeWebSocket(/.*/, () => {});
await page.goto(`${url}?art=wood&physics=full&ui=plain&${query}`, { waitUntil: "load", timeout: 600000 });
await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); window.advanceTime(50); const st = document.createElement("style"); st.textContent = "#hud,#unitPanel,#controls-help,#touchCameraControls,#titleIntro,#resultOverlay,.btn-corner{display:none!important}"; document.head.appendChild(st); });
await page.evaluate(([r, b, d, w, gap]) => {
  const g = window.game; g.resetBattle(); g.resetClock?.();
  r.split(",").filter(Boolean).forEach((u, i) => g.spawnUnit(u, 0, { x: -d / 2, z: (i - (r.split(",").length - 1) / 2) * gap }));
  b.split(",").filter(Boolean).forEach((u, i) => g.spawnUnit(u, 1, { x: d / 2, z: (i - (b.split(",").length - 1) / 2) * gap }));
  g.startBattleImmediate(); window.advanceTime(w);
}, [red, blue, +apart, +warm, +(process.env.GAP ?? 1.6)]);
const cells = [];
for (let k = 0; k < +count; k++) {
  await page.evaluate(([s, rad, k, each, alpha, y, beta]) => { window.advanceTime(s); const g = window.game, reds = g.listLiveUnits().filter((x) => x.team === 0 && !x.linkedParent), me = (each ? reds[k % Math.max(1, reds.length)] : reds[0]) ?? g.listLiveUnits()[0]; if (me) g.frameCamera({ x: me.position.x, y, z: me.position.z }, rad, alpha, beta); }, [+step, +radius, k, process.env.EACH === "1", +(process.env.ALPHA ?? -Math.PI / 2 + 0.25), +(process.env.Y ?? 1.0), +(process.env.BETA ?? 1.3)]);
  await page.evaluate(() => window.game.renderWhenReady());
  const f = `_${name}_${k}.png`; await page.screenshot({ path: path.join(out, f) }); cells.push(f);
}
const p = await browser.newPage({ viewport: { width: 5 * 424 + 16, height: 600 } });
const html = path.join(out, "_s.html");
fs.writeFileSync(html, `<body style="margin:8px;background:#222"><div style="display:grid;grid-template-columns:repeat(5,420px);gap:4px">${cells.map((c) => `<img src="file:///${path.join(out, c).replace(/\\/g, "/")}" width="420">`).join("")}</div></body>`);
await p.goto(`file:///${html.replace(/\\/g, "/")}`); await p.screenshot({ path: path.join(out, `${name}.png`), fullPage: true });
for (const c of cells) fs.rmSync(path.join(out, c)); fs.rmSync(html);
await browser.close(); close();
