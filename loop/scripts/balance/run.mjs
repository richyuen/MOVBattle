// Runs score.mjs over the whole roster in parallel shards, each to its own file, and waits for all of them.
//   node loop/scripts/balance/run.mjs <round name> [shards=12] [extra score.mjs args...]
// Output: output/balance/<round>/shard-<i>.jsonl (a stopped round resumes: units already in a file are skipped).
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..", "..");
const [round = "round1", shards = "12", ...extra] = process.argv.slice(2);
const runs = [];
for (let i = 0; i < +shards; i++) {
  const out = path.join(root, "output", "balance", round, `shard-${i}.jsonl`);
  runs.push(new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(here, "score.mjs"), String(i), shards, "--out", out, ...extra], { stdio: ["ignore", "ignore", "inherit"] });
    child.on("exit", (code) => { console.log(`shard ${i} done (${code})`); resolve(code); });
  }));
}
const codes = await Promise.all(runs);
console.log(`round ${round}: ${codes.filter((c) => c === 0).length}/${codes.length} shards ok`);
