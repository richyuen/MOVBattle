// The soft living: how far each man's drawn head and hands jump between two frames on the steps around a handover to his ragdoll (a
// topple, a death), with the fade of his soft pose on and off. The drawn pose is read as the frame is drawn, before it is put back.
//   node soft-fall.mjs [seconds] [fade seconds, default the game's]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const seconds = +(process.argv[2] ?? 8);
import { gameServer } from "./server.mjs";
const { url: base, close: closeServer } = await gameServer();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const red = ["tribal.clubber", "medieval.knight", "viking.berserker", "farmer.farmer"], blue = ["medieval.squire", "tribal.chieftain", "dynasty.samurai", "viking.headbutter"];
for (const fade of [0, process.argv[3] === undefined ? null : +process.argv[3]]) {
  const page = await browser.newPage({ viewport: { width: 300, height: 260 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {};
    let s = 0x4d4f5642;
    Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${base}?art=wood&physics=full&soft=1`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  const out = await page.evaluate(async ([red, blue, seconds, fade]) => {
    await window.artReady;
    const g = window.game; g.skipTitleIntro(); g.resetBattle(); g.resetClock();
    if (fade !== null) g.softFadeTune(fade);
    for (let i = 0; i < 8; i++) { g.spawnUnit(red[i % 4], 0, { x: -3, z: -5 + i * 1.4 }); g.spawnUnit(blue[i % 4], 1, { x: 3, z: -5 + i * 1.4 }); }
    const units = g.listLiveUnits();
    const scene = units[0].body.root.getScene();
    // As the frame is drawn: each man's head and hands, where the joints have them now
    const drawn = new Map();
    scene.onBeforeCameraRenderObservable.add(() => {
      for (const u of units) {
        if (u.body.root.isDisposed()) continue;
        const pts = [];
        for (const node of [u.body.headTop, u.body.leftHand, u.body.rightHand]) {
          const chain = []; for (let n = node; n; n = n.parent) if (n.computeWorldMatrix) chain.unshift(n);
          for (const n of chain) n.computeWorldMatrix(true);
          const p = node.getAbsolutePosition(); pts.push(p.x, p.y, p.z);
        }
        drawn.set(u, pts);
      }
    });
    g.startBattleImmediate();
    const last = new Map(), wasUp = new Map(), since = new Map();
    const jumps = [];
    for (let i = 0; i < seconds * 60; i++) {
      window.advanceTime(1000 / 60); g.renderFrames(1);
      for (const u of units) {
        const now = drawn.get(u); if (!now) continue;
        const up = !u.isDead && u.physicsState === "upright" || (!u.isDead && !u.isToppled && !u.isDowned && !u.isRecovering);
        if (wasUp.get(u) === true && !up) since.set(u, 0);
        wasUp.set(u, up);
        const s = since.get(u);
        const before = last.get(u);
        if (s !== undefined && s < 4 && before) {
          let most = 0;
          for (let k = 0; k < 3; k++) most = Math.max(most, Math.hypot(now[k * 3] - before[k * 3], now[k * 3 + 1] - before[k * 3 + 1], now[k * 3 + 2] - before[k * 3 + 2]));
          jumps.push({ id: u.definition.id, step: s, cm: +(most * 100).toFixed(0), dead: u.isDead });
        }
        if (s !== undefined) since.set(u, s + 1);
        last.set(u, now.slice());
      }
    }
    return { jumps, fade: fade };
  }, [red, blue, seconds, fade]);
  const by = [0, 1, 2, 3].map((s) => out.jumps.filter((j) => j.step === s).map((j) => j.cm));
  const stat = (a) => a.length ? `mean ${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(0)} most ${Math.max(...a)}` : "-";
  console.log(`fade ${fade === null ? "on (default)" : fade + " s"}: ${by[0].length} falls; head or hand moved between frames, cm: at the fall ${stat(by[0])} | +1 ${stat(by[1])} | +2 ${stat(by[2])} | +3 ${stat(by[3])}`);
  await page.close();
}
await browser.close(); closeServer();
