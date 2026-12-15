// The usual weapon speeds (physics/swings.ts BODY_REF) from a roster run: which types moved, and with `write` the table rewritten.
// The rule: a type with 20 or more strokes that met a man takes that run's median speed (none if under 3 m/s: its weapon barely moves
// where it lands, so it is not scaled); with 8 to 19, the mean of that and the value it had; with fewer, it keeps the value it had.
//   node body-ref.mjs <body-roster json> [write]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const [json, write] = process.argv.slice(2);
const swingsPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../web/src/physics/swings.ts");
const rows = JSON.parse(fs.readFileSync(json, "utf8")).rows;
let src = fs.readFileSync(swingsPath, "utf8");
const eol = src.includes("\r\n") ? "\r\n" : "\n";
const table = src.match(/export const BODY_REF: Record<string, number> = \{([\s\S]*?)\};/);
const old = {}, now = {};
for (const l of table[1].matchAll(/"([^"]+)": ([\d.]+)/g)) old[l[1]] = +l[2];
for (const r of rows) {
  const o = old[r.id];
  if (r.hit >= 20) { if (r.speed >= 3) now[r.id] = r.speed; }
  else if (r.hit >= 8 && r.speed >= 3) now[r.id] = o ? +((o + r.speed) / 2).toFixed(1) : r.speed;
  else if (o) now[r.id] = o;
}
for (const id of new Set([...Object.keys(old), ...Object.keys(now)])) {
  const a = old[id], b = now[id];
  if (a === undefined || b === undefined || Math.abs(b / a - 1) > 0.25) console.log(id.padEnd(28), a ?? "-", "->", b ?? "-");
}
const thin = rows.filter((r) => now[r.id] !== undefined && r.hit < 20).map((r) => `${r.id} (${r.hit})`);
console.log(`${Object.keys(now).length} types; on fewer than 20 strokes that met a man: ${thin.join(", ") || "none"}`);
if (write) {
  const body = rows.filter((r) => now[r.id] !== undefined).map((r) => `  "${r.id}": ${now[r.id]},`).join(eol);
  fs.writeFileSync(swingsPath, src.replace(table[0], `export const BODY_REF: Record<string, number> = {${eol}${body}${eol}};`));
  console.log("written");
}
