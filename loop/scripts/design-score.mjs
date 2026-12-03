// Scores blind judge replies against a design-sheets.mjs answer key (loop/redesign/CRITIC.md).
//   node loop/scripts/design-score.mjs <sheetDir>-key.json reply1.json reply2.json ...
// A reply is the judge's JSON saved as-is. Give the replies in sheet order (reply 1 judged sheet 1, and so on).
// Prints one line per unit and writes <key>-score.json beside the key.
import fs from "node:fs";
const [keyFile, ...replyFiles] = process.argv.slice(2);
if (!keyFile || !replyFiles.length) { console.error("usage: design-score.mjs <key.json> <reply.json> ..."); process.exit(2); }
const key = JSON.parse(fs.readFileSync(keyFile, "utf8"));
const replies = replyFiles.map((f) => { const j = JSON.parse(fs.readFileSync(f, "utf8")); return j.picks ?? j.figs ?? j; });
const pick = (r, n, field) => { const v = r[n]; return typeof v === "string" ? v : v?.[field]; };
const out = {};
if (key.mode === "roles" || key.mode === "cutouts") {
  key.sheets.forEach((sh, k) => {
    const r = replies[k]; if (!r) return;
    const map = key.mode === "roles" ? sh.figures : sh.cutouts;
    for (const [n, id] of Object.entries(map)) {
      const got = String(pick(r, n, key.mode === "roles" ? "role" : "letter") ?? "?").trim().toUpperCase();
      const said = (key.mode === "roles" ? sh.roles[got] : sh.figures[got]) ?? "?";
      const row = (out[id] ??= { right: 0, of: 0, mistakenFor: [] });
      row.of++; if (got === sh.answers[n]) row.right++; else row.mistakenFor.push(said);
    }
  });
  for (const row of Object.values(out)) row.pass = row.right * 2 > row.of;
} else {
  const sheets = Object.keys(key).filter((k) => k.startsWith("pairs"));
  sheets.forEach((sheet, s) => {
    const r = replies[s]; if (!r) return;
    for (const [n, { id, candidate }] of Object.entries(key[sheet])) {
      const v = r[n]; const side = String(typeof v === "string" ? v : v?.better ?? "").toUpperCase(); const margin = Number(v?.margin ?? 1);
      const won = side.startsWith(candidate[0]);
      const row = (out[id] ??= { wins: 0, of: 0, margin: 0 });
      row.of++; row.wins += won ? 1 : 0; row.margin += won ? margin : -margin;
    }
  });
  for (const row of Object.values(out)) row.pass = row.wins * 2 > row.of;
}
for (const [id, r] of Object.entries(out)) console.log(id.padEnd(28), "wins" in r ? `${r.wins}/${r.of} margin ${r.margin}` : `${r.right}/${r.of}${r.mistakenFor.length ? `  taken for: ${r.mistakenFor.join(", ")}` : ""}`, r.pass ? "PASS" : "FAIL");
fs.writeFileSync(keyFile.replace(/\.json$/, "-score.json"), JSON.stringify(out, null, 1));
