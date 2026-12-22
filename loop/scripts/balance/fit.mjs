// Stat fit: for a unit at a chosen price, the scale f on its health and damage together at which its spend-matched fights come out even.
//   node loop/scripts/balance/fit.mjs <id>:<price>[,<id>:<price>...] [--lo 0.001] [--hi 1] [--steps 8] [--out <file>] [--url <base>] [--escort id:n]
// f scales maxHealth and damageMultiplier from the unit's current numbers (score.mjs --tune, game.tuneUnit), so its strength goes roughly as f^2.
// The search bisects f in log space between --lo and --hi; units run at the same time, one score.mjs process each.
// A unit's health is cost-based (unitDefinitions buildDefinition): to ship a fit, set healthMultiplier so maxHealth at the new price is hp0*f.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const jobs = (args[0] ?? "").split(",").filter(Boolean).map((j) => { const [id, price] = j.split(":"); return { id, price: +price }; });
const steps = +opt("--steps", "8");
// --target T: fit to a mean margin of T instead of 0 (a hero the game means to be stronger than his price keeps an edge)
const target = +opt("--target", "0");
const lo0 = +opt("--lo", "0.001"), hi0 = +opt("--hi", "1");
const out = opt("--out", null);
// --health-only: f scales maxHealth alone, damage stays (a summoner whose own damage is set against his summons'): strength then goes roughly as f
const healthOnly = args.includes("--health-only");
const dmgF = (f) => (healthOnly ? 1 : f);
const pass = ["--url", "--escort"].flatMap((k) => (opt(k, null) ? [k, opt(k, null)] : []));
if (out) fs.mkdirSync(path.dirname(out), { recursive: true });

function run(argv) {
  return new Promise((resolve) => {
    let text = "";
    const child = spawn(process.execPath, [path.join(here, "score.mjs"), ...argv], { stdio: ["ignore", "pipe", "inherit"] });
    child.stdout.on("data", (d) => (text += d));
    child.on("exit", () => { const line = text.split("\n").find((l) => l.startsWith("{")); resolve(line ? JSON.parse(line) : null); });
  });
}

/** The unit's current maxHealth and damageMultiplier, read from a page (a one-reference score would be slow; ask the definitions instead) */
async function base(id) {
  const { createRequire } = await import("node:module");
  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const page = await browser.newPage();
  await page.goto(`${opt("--url", "http://localhost:4173/MOVBattle/")}?art=none&mapart=wood`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game, undefined, { timeout: 600000 });
  const d = await page.evaluate((id) => window.game.listUnitDefinitions().find((u) => u.id === id), id);
  await browser.close();
  return { maxHealth: d.maxHealth, damageMultiplier: d.damageMultiplier };
}

async function fit({ id, price }) {
  const b = await base(id);
  const tried = [];
  const at = async (f) => {
    const patch = { maxHealth: Math.max(1, Math.round(b.maxHealth * f)), damageMultiplier: +(b.damageMultiplier * dmgF(f)).toPrecision(4) };
    const r = await run(["0", "1", "--units", id, "--cost", String(price), "--tune", JSON.stringify({ [id]: patch }), ...pass]);
    const m = r && r.fights > 0 ? r.margin : NaN;
    tried.push({ f: +f.toPrecision(4), ...patch, margin: m, wins: r?.wins, fights: r?.fights, timeouts: r?.timeouts, hung: r?.hung });
    console.log(`${id} @ ${price}, f ${f.toPrecision(4)} (hp ${patch.maxHealth}, dmg x${patch.damageMultiplier}): margin ${m} (${r?.wins}/${r?.fights}, timeouts ${r?.timeouts}, hung ${r?.hung})`);
    return m;
  };
  let lo = lo0, hi = hi0;
  for (let i = 0; i < steps; i++) {
    const mid = Math.sqrt(lo * hi);
    const m = await at(mid);
    if (Number.isNaN(m)) break;
    if (m > target) hi = mid; else lo = mid;
  }
  const f = Math.sqrt(lo * hi);
  const result = { id, price, target, base: b, f: +f.toPrecision(4), maxHealth: Math.round(b.maxHealth * f), damageMultiplier: +(b.damageMultiplier * dmgF(f)).toPrecision(4), ...(healthOnly ? { healthOnly: true } : {}), tried };
  console.log(JSON.stringify(result));
  if (out) fs.appendFileSync(out, JSON.stringify(result) + "\n");
}

await Promise.all(jobs.map(fit));
