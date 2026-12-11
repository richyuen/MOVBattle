// Summary of a scoring round (score.mjs / run.mjs): one row a unit, strongest first, as a Markdown table.
//   node loop/scripts/balance/summarize.mjs <round name> [--band 0.25]
// Flags: OVER / UNDER when the mean margin is outside +-band; "support" for units that are not meant to win alone (healers, bearers,
// buffers), which are not tuned on this score; "custom" for the Custom faction (changed only on the user's word); "placeholder" for a price
// of 10000 or more that no pairing could match (priced by breakeven.mjs instead); "skipped" lists references a pairing could not be matched to.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const round = args[0] ?? "round1";
const band = +opt("--band", "0.25");
const dir = path.join(root, "output", "balance", round);
const rows = fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl")).flatMap((f) => fs.readFileSync(path.join(dir, f), "utf8").split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l)));
const SUPPORT = new Set(["support_heal", "support_buff"]);
rows.sort((a, b) => (b.fights ? b.margin : -9) - (a.fights ? a.margin : -9));
const lines = ["| unit | cost | margin | wins | flags |", "|---|---|---|---|---|"];
for (const r of rows) {
  const flags = [];
  if (r.fights === 0) flags.push("placeholder");
  else if (r.margin > band) flags.push("OVER");
  else if (r.margin < -band) flags.push("UNDER");
  if (SUPPORT.has(r.archetype)) flags.push("support");
  if (r.id.startsWith("custom.")) flags.push("custom");
  if (r.fights > 0 && r.skipped.length) flags.push(`skipped ${r.skipped.map((s) => s.split(".")[1]).join(",")}`);
  lines.push(`| ${r.id} | ${r.cost} | ${r.fights ? r.margin.toFixed(2) : "-"} | ${r.fights ? `${r.wins}/${r.fights}` : "-"} | ${flags.join(", ")} |`);
}
const scored = rows.filter((r) => r.fights > 0);
const over = scored.filter((r) => r.margin > band).length, under = scored.filter((r) => r.margin < -band).length;
console.log(lines.join("\n"));
console.log(`\n${rows.length} units, ${scored.length} scored; band +-${band}: ${over} over, ${under} under, ${scored.length - over - under} inside`);
