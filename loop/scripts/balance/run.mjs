// Runs score.mjs over the whole roster, one process a unit and <jobs> of them at once, and waits for all of them.
//   node loop/scripts/balance/run.mjs <round name> [jobs=12] [--units <ids, comma>] [extra score.mjs args...]
// Output: output/balance/<round>/<unit id>.jsonl (a stopped round resumes: a unit that has its line is skipped). The units nobody can buy (the
// riders a fallen mount leaves behind, `hidden`) are left out unless --units names them. The processes run below normal priority, so the
// computer stays usable. A whole round of one seed takes a few minutes at twelve jobs.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..", "..");
const [round = "round1", jobs = "12", ...rest] = process.argv.slice(2);
const at = rest.indexOf("--units"), named = at >= 0 ? rest.splice(at, 2)[1].split(",") : null;
const url = rest.includes("--url") ? rest[rest.indexOf("--url") + 1] : "http://localhost:4173/MOVBattle/";
const dir = path.join(root, "output", "balance", round);
fs.mkdirSync(dir, { recursive: true });

let units = named;
if (!units) {
  const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  const page = await browser.newPage();
  await page.goto(`${url}?headless=1&art=none&mapart=none`, { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.game, undefined, { timeout: 120000 });
  // the cheapest first: they field the most men, so they take the longest
  units = await page.evaluate(() => window.game.listUnitDefinitions().filter((u) => u.cost > 0 && !u.hidden).sort((a, b) => a.cost - b.cost).map((u) => u.id));
  await browser.close();
}
const has = (id) => { const f = path.join(dir, `${id}.jsonl`); return fs.existsSync(f) && fs.readFileSync(f, "utf8").includes("{"); };
const queue = units.filter((id) => !has(id)), all = queue.length, failed = [], since = Date.now();
await Promise.all(Array.from({ length: +jobs }, async () => {
  while (queue.length) {
    const id = queue.shift();
    const code = await new Promise((resolve) => {
      const child = spawn(process.execPath, [path.join(here, "score.mjs"), "0", "1", "--units", id, "--out", path.join(dir, `${id}.jsonl`), ...rest], { stdio: ["ignore", "ignore", "inherit"] });
      try { os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* gone already */ }
      child.on("exit", resolve);
    });
    if (code !== 0 || !has(id)) failed.push(id);
  }
}));
console.log(`round ${round}: ${all - failed.length}/${all} units scored in ${Math.round((Date.now() - since) / 1000)} s${failed.length ? `; failed: ${failed.join(", ")}` : ""}`);
