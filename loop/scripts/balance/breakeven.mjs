// Break-even price: for each named unit, the cost at which its spend-matched fights (score.mjs --cost) come out even (mean margin 0).
//   node loop/scripts/balance/breakeven.mjs <ids, comma> [--start <cost>] [--steps 5] [--out <file>]
// Units run at the same time, one score.mjs process each. The search brackets the price by doubling or halving from the start (the unit's own
// cost, or --start for a unit with a placeholder price), then bisects in log space; each step prints the price tried and the margin.
// A higher price gives the unit fewer men (or the reference side more), so the margin falls as the price rises.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const ids = (args[0] ?? "").split(",").filter(Boolean);
const steps = +opt("--steps", "5");
const start = opt("--start", null);
const out = opt("--out", null);
// --target T: the price at which the mean margin is T, not 0 (a hero the game means to be stronger than his price keeps an edge, as fit.mjs --target)
const target = +opt("--target", "0");
// --url and --escort go through to score.mjs
const pass = ["--url", "--escort"].flatMap((k) => (opt(k, null) ? [k, opt(k, null)] : []));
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

async function search(id) {
  const tried = [];
  const at = async (cost) => {
    const r = await score(id, cost);
    const m = r && r.fights > 0 ? r.margin : NaN;
    tried.push({ cost: Math.round(cost), margin: m, fights: r?.fights ?? 0, skipped: r?.skipped ?? [] });
    console.log(`${id} @ ${Math.round(cost)}: margin ${m} (${r?.wins}/${r?.fights}, skipped ${r?.skipped?.join(",") || "-"})`);
    return m;
  };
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
