// Enforces the context budget of the improvement loop's memory files (loop v13: map redesign).
//   node loop/scripts/budget.mjs
// Exit 1 if any capped file is missing or over its cap, an item file is over its cap, settings.json is not valid, or the batch named on
// STATE's Batch line has no open or queued map left. Caps are bytes.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const CAPS = {
  "loop/ITERATE.md": 14_000,
  "loop/STATE.md": 8_000,
  "loop/LESSONS.md": 8_000,
  "loop/maps/CRITIC.md": 12_000,
  "loop/maps/DESIGNER.md": 9_000,
};
const ITEM_CAP = 1_500;
// What one iteration reads: ITERATE, STATE, LESSONS and the open item files of one batch (the briefs and prompts are written, not read)
const PER_ITERATION = ["loop/ITERATE.md", "loop/STATE.md", "loop/LESSONS.md"];
const BATCH_UNITS = 3;
const PER_ITERATION_WARN = 60_000;

let failed = false;
let perIteration = 0;
for (const [rel, cap] of Object.entries(CAPS)) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) { console.log(`MISSING ${rel}`); failed = true; continue; }
  const bytes = fs.statSync(file).size;
  const over = bytes > cap;
  if (over) failed = true;
  if (PER_ITERATION.includes(rel)) perIteration += bytes;
  console.log(`${over ? "OVER " : "ok   "} ${rel.padEnd(28)} ${String(bytes).padStart(6)} / ${cap} bytes`);
}

const itemDir = path.join(root, "loop", "items");
let maxItem = 0;
if (fs.existsSync(itemDir)) {
  const over = [];
  const files = fs.readdirSync(itemDir).filter((f) => f.endsWith(".md"));
  for (const f of files) {
    const bytes = fs.statSync(path.join(itemDir, f)).size;
    maxItem = Math.max(maxItem, bytes);
    if (bytes > ITEM_CAP) over.push(`${f} ${bytes}`);
  }
  if (over.length) { failed = true; console.log(`OVER  loop/items: ${over.join(", ")} (cap ${ITEM_CAP})`); }
  else console.log(`ok    loop/items/*.md              ${files.length} files, largest ${maxItem} / ${ITEM_CAP} bytes`);
} else console.log("ok    loop/items/*.md              (none yet)");

try {
  const settings = JSON.parse(fs.readFileSync(path.join(root, "loop", "maps", "settings.json"), "utf8"));
  const n = Object.keys(settings.maps ?? {}).length;
  const d = (settings.decoys ?? []).length;
  if (d < 4) { failed = true; console.log(`SETTINGS loop/maps/settings.json has ${d} decoys (at least 4)`); }
  else console.log(`ok    loop/maps/settings.json      ${n} settings, ${d} decoys`);
} catch (e) { failed = true; console.log(`SETTINGS loop/maps/settings.json unreadable: ${e.message}`); }

perIteration += Math.min(maxItem || ITEM_CAP, ITEM_CAP) * BATCH_UNITS;
console.log(`per-iteration read set (memory + ${BATCH_UNITS} item files): ${perIteration} bytes${perIteration > PER_ITERATION_WARN ? ` (WARN: over ${PER_ITERATION_WARN})` : ""}`);

// A batch named on STATE's Batch line must still have an open (o) or queued (q) unit: when none is left, ITERATE step 8 owes its checkpoint.
try {
  const state = fs.readFileSync(path.join(root, "loop", "STATE.md"), "utf8");
  const batchLine = state.match(/^Iteration:.*?\bBatch:\s*(\S+)/m);
  const named = batchLine ? batchLine[1].split("+").map((s) => s.trim()).filter((s) => s && !s.includes(":") && !s.startsWith("(")) : [];
  for (const name of named) {
    const row = state.match(new RegExp(`^${name.replace(/[^a-z0-9_]/gi, "")}:\\s*(.+)$`, "m"));
    if (!row) { console.log(`BATCH  ${name}: not in the Scoreboard`); failed = true; continue; }
    const open = row[1].split("|").filter((cell) => /\s[oq]\s*$/.test(cell)).length;
    if (open === 0) { console.log(`BATCH  ${name}: no open or queued unit left - run the checkpoint (ITERATE step 8) and advance Batch`); failed = true; }
    else console.log(`ok    batch ${name.padEnd(22)} ${open} open/queued`);
  }
} catch (e) { console.log(`BATCH  STATE.md unreadable: ${e.message}`); failed = true; }
if (failed) {
  console.log("BUDGET FAILED: compact the files marked OVER, create the MISSING ones, or settle the BATCH and ROLES lines before continuing.");
  process.exit(1);
}
console.log("budget ok");
