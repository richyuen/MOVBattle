// Is a change drawn only? Every unit type's battle fought on two builds of the game, sixteen types at a time against a mixed line, and compared after
// every step till one side is gone (after that the fallen only come to rest: SimulationSystem settleFallen): the random numbers taken so far, who stands, and each
// one's place and health. Compare built copies, not the dev server: the bundler
// deletes a Math.random() whose result goes nowhere, so a draw kept only to keep the count is there on the dev server and gone from the built game.
//   node loop/scripts/perf/roster-same.mjs [seconds] [id filter, a regex]
//     A=url B=url    two builds being served; without them the last commit (or REF=<commit>) and the working tree are built and served here
//     DEAL=n         the types dealt out in another order, on another seed: other neighbours, other blows. One deal proves little of what happens seldom (a
//                    Vampire struck in his swoop came up in one of three), so run several, side by side: PART=1/4 is the first quarter of a deal's battles
import { createRequire } from "node:module";
import { execSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const seconds = +(process.argv[2] ?? 8), filter = new RegExp(process.argv[3] ?? ".");
const deal = +(process.env.DEAL ?? 0), [part, parts] = (process.env.PART ?? "1/1").split("/").map(Number);
/** The types in the order of a deal (0: as the roster lists them) */
function dealt(ids) {
  if (!deal) return ids;
  const key = (id) => { let h = Math.imul(deal, 0x9e3779b1) >>> 0; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0; return h ^ (h >>> 15); };
  return [...ids].sort((p, q) => key(p) - key(q) || (p < q ? -1 : 1));
}
const vite = path.join(root, "web/node_modules/vite/bin/vite.js");
const temp = [], servers = [];

/** Builds a web folder and serves it on a port of its own */
async function serve(web, port) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "roster-same-"));
  temp.push(dir);
  execSync(`"${process.execPath}" "${vite}" build --outDir "${dir}" --emptyOutDir --logLevel error`, { cwd: web, stdio: "inherit" });
  servers.push(spawn(process.execPath, [vite, "preview", "--outDir", dir, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: web, stdio: "ignore" }));
  const url = `http://127.0.0.1:${port}/MOVBattle/`;
  for (let i = 0; i < 200; i++) {
    try { if ((await fetch(url)).ok) return url; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`no server on ${url}`);
}

/** The game as a commit has it, beside the working tree's packages */
function checkout(ref) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "roster-same-src-"));
  temp.push(dir);
  execSync(`git archive --format=tar -o "${path.join(dir, "web.tar")}" ${ref} web`, { cwd: root });
  execSync("tar -xf web.tar", { cwd: dir });
  fs.symlinkSync(path.join(root, "web/node_modules"), path.join(dir, "web/node_modules"), "junction");
  return path.join(dir, "web");
}

async function open(browser, url) {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.addInitScript(() => {
    let s = 0;
    window.__draws = 0;
    window.__reseed = (k) => { s = 0x4d4f5642 ^ k; window.__draws = 0; };
    window.__reseed(0);
    Math.random = () => { window.__draws++; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.goto(`${url}?headless=1`, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 120000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  return page;
}

const fight = (page, batch, n) => page.evaluate(([batch, n, seconds]) => {
  const g = window.game;
  g.resetBattle(); g.restartIds(); window.__reseed(n * 7919);
  const line = ["ancient.hoplite", "medieval.archer", "viking.berserker", "medieval.knight"];
  batch.forEach((id, i) => {
    g.spawnUnit(id, 0, { x: -6 - Math.floor(i / 6) * 4, z: -10 + (i % 6) * 4 });
    g.spawnUnit(line[i % 4], 1, { x: 5 + Math.floor(i / 8) * 2, z: -9 + (i % 8) * 2.4 });
  });
  g.resetClock(); g.startBattleImmediate();
  const out = [], result = document.getElementById("resultOverlay").classList;
  for (let k = 0; k < seconds * 60 && !result.contains("visible"); k++) {
    window.advanceTime(1000 / 60);
    let h = 0;
    const add = (v) => { h = Math.imul(h ^ Math.round(v * 1e6), 0x01000193) >>> 0; }, men = g.listLiveUnits();
    for (const u of men) { add(u.position.x); add(u.position.z); add(u.currentHealth); }
    out.push([window.__draws, men.length, h]);
  }
  return out;
}, [batch, n, seconds]);

let bad = 0;
try {
  const A = process.env.A ?? await serve(checkout(process.env.REF ?? "HEAD"), 5700 + (process.pid % 90));
  const B = process.env.B ?? await serve(path.join(root, "web"), 5790 + (process.pid % 90));
  const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
  const [a, b] = await Promise.all([open(browser, A), open(browser, B)]);
  const list = (page) => page.evaluate(() => window.game.listUnitDefinitions().map((d) => d.id));
  const here = await list(b), ids = dealt((await list(a)).filter((id) => filter.test(id) && here.includes(id)));
  let fought = 0;
  for (let n = 0; n * 16 < ids.length; n++) {
    if (n % parts !== part - 1) continue;
    const batch = ids.slice(n * 16, n * 16 + 16), seed = n + deal * 101;
    fought += batch.length;
    const [x, y] = await Promise.all([fight(a, batch, seed), fight(b, batch, seed)]);
    let k = x.findIndex((v, i) => String(v) !== String(y[i]));
    if (k < 0 && x.length !== y.length) k = Math.min(x.length, y.length); // one of them was over sooner
    if (k >= 0) bad++;
    console.log(`${k < 0 ? "same" : `DIFFERS at step ${k} (draws, standing, digest: ${x[k]} against ${y[k]}; before it ${x[k - 1]})`}  ${batch[0]} .. ${batch.at(-1)}  ${x.at(-1)[1]} standing${x.length < seconds * 60 ? `, over at step ${x.length - 1}` : ""}`);
  }
  console.log(`${fought} types, ${bad ? `${bad} battles differ` : "every battle the same"}`);
  await browser.close();
} finally {
  for (const s of servers) try { execSync(`taskkill /pid ${s.pid} /T /F`, { stdio: "ignore" }); } catch { /* gone */ }
  for (const dir of temp) {
    // (the borrowed packages are let go first, so nothing of theirs is deleted with the copy)
    try { fs.unlinkSync(path.join(dir, "web/node_modules")); } catch { /* none here */ }
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* in use */ }
  }
}
process.exitCode = bad ? 1 : 0;
