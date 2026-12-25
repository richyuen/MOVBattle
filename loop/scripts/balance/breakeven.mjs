// Break-even price: for each named unit, the cost at which its spend-matched fights (score.mjs --cost) come out even (mean margin 0).
//   node loop/scripts/balance/breakeven.mjs <ids, comma> [--start <cost>] [--steps 5] [--known M] [--out <file>]
// Units run at the same time, one score.mjs process each. The search brackets the price by doubling or halving from the start (the unit's own
// cost, or --start for a unit with a placeholder price), then bisects in log space; each step prints the price tried and the margin.
// A higher price gives the unit fewer men (or the reference side more), so the margin falls as the price rises.
// --known M (one unit at a time): his margin at his own price is M, a score already taken; the search goes by how the margin moves (slope.mjs)
// and stops within --near (0.02) of the target: two or three scores, not eight.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { bySlope } from "./slope.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const ids = (args[0] ?? "").split(",").filter(Boolean);
const steps = +opt("--steps", "5");
const start = opt("--start", null);
const known = opt("--known", null), NEAR = +opt("--near", "0.02");
const out = opt("--out", null);
// --target T: the price at which the mean margin is T, not 0 (a hero the game means to be stronger than his price keeps an edge, as fit.mjs --target)
const target = +opt("--target", "0");
// --url, --escort, --seeds and --first-seed go through to score.mjs
const pass = ["--url", "--escort", "--seeds", "--first-seed"].flatMap((k) => (opt(k, null) ? [k, opt(k, null)] : []));
if (out) fs.mkdirSync(path.dirname(out), { recursive: true });

function score(id, cost) {
  return new Promise((resolve) => {
    let text = "";
    const child = spawn(process.execPath, [path.join(here, "score.mjs"), "0", "1", "--units", id, ...(cost ? ["--cost", String(Math.round(cost))] : []), ...pass], { stdio: ["ignore", "pipe", "inherit"] });
    child.stdout.on("data", (d) => (text += d));
    child.on("exit", () => {
      const line = text.split("\n").find((l) => l.startsWith("{"));
      resolve(line ? JSON.parse(line) : null);
    });
  });
}

async function ownPrice(id) {
  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const page = await browser.newPage();
  await page.goto(`${opt("--url", "http://localhost:4173/MOVBattle/")}?headless=1&art=none&mapart=none`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game, undefined, { timeout: 600000 });
  const cost = await page.evaluate((id) => window.game.listUnitDefinitions().find((u) => u.id === id).cost, id);
  await browser.close();
  return cost;
}

async function search(id) {
  const tried = [];
  const at = async (cost) => {
    // a price is a whole number of coins, so two guesses close together are one price: it is not fought again
    const had = tried.find((t) => t.cost === Math.round(cost));
    if (had) return had.margin;
    const r = await score(id, cost);
    const m = r && r.fights > 0 ? r.margin : NaN;
    tried.push({ cost: Math.round(cost), margin: m, fights: r?.fights ?? 0, skipped: r?.skipped ?? [] });
    console.log(`${id} @ ${Math.round(cost)}: margin ${m} (${r?.wins}/${r?.fights}, skipped ${r?.skipped?.join(",") || "-"})`);
    return m;
  };
  if (known !== null) {
    const own = await ownPrice(id), x = await bySlope((x) => at(own / Math.exp(x)), { target, known: +known, steps, near: NEAR });
    const result = { id, own, breakeven: Math.round(own / Math.exp(x)), tried };
    console.log(JSON.stringify(result));
    if (out) fs.appendFileSync(out, JSON.stringify(result) + "\n");
    return result;
  }
  // start at --start, or at the unit's own price (scored as it stands)
  let c, m;
  if (start) { c = +start; m = await at(c); }
  else {
    const r = await score(id, null);
    c = r.cost;
    m = r.fights > 0 ? r.margin : NaN;
    tried.push({ cost: c, margin: m, fights: r.fights, skipped: r.skipped });
    console.log(`${id} @ ${c} (own price): margin ${m} (${r.wins}/${r.fights})`);
  }
  let lo, hi; // lo: a price the unit beats (margin > target), hi: one it falls short at
  for (let i = 0; i < 6 && (lo === undefined || hi === undefined); i++) {
    if (Number.isNaN(m)) break;
    if (m > target) { lo = c; c *= 2; } else { hi = c; c /= 2; }
    if (lo !== undefined && hi !== undefined) break;
    m = await at(c);
  }
  if (m > target && hi === undefined) lo = c; else if (m <= target && lo === undefined) hi = c;
  if (lo !== undefined && hi !== undefined) {
    for (let i = 0; i < steps; i++) {
      const mid = Math.sqrt(lo * hi);
      const mm = await at(mid);
      if (Number.isNaN(mm)) break;
      if (mm > target) lo = mid; else hi = mid;
    }
  }
  const result = { id, breakeven: lo !== undefined && hi !== undefined ? Math.round(Math.sqrt(lo * hi)) : null, lo: lo && Math.round(lo), hi: hi && Math.round(hi), tried };
  console.log(JSON.stringify(result));
  if (out) fs.appendFileSync(out, JSON.stringify(result) + "\n");
  return result;
}

await Promise.all(ids.map(search));
