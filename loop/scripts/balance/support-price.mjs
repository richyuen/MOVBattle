// The first way of pricing supports (16 December 2026), kept for the files support-score.mjs wrote until 24 December; since then that script says itself what a support is worth.
// Prices for supports from support-score.mjs, calibrated by the ordinary units scored with them.
//   node loop/scripts/balance/support-price.mjs <support-score jsonl>... --controls ancient.hoplite,dynasty.samurai,viking.berserker [--out <file>]
// Added to an army, an ordinary unit fitted to 0 on its own comes out worth more than its price (1.3 to 2.6 times, December 2026), so a
// support's raw worth is no price. In each base army the controls' worth over their price (geometric mean) is that army's inflation; a
// support's price there is its worth divided by it, and its price is the geometric mean over the armies where its curve crossed 0.
// --out writes {id, price, f: 1} lines for apply.mjs --keep (the new price, health and damage as they are).
import fs from "node:fs";

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : f; };
const files = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"));
const controls = opt("--controls", "ancient.hoplite,dynasty.samurai,viking.berserker").split(",");
const out = opt("--out", null);
const rows = files.flatMap((f) => fs.readFileSync(f, "utf8").trim().split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l)));
const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
const geo = (xs) => Math.exp(xs.reduce((s, x) => s + Math.log(x), 0) / xs.length);

const armies = Object.keys(rows[0].armies);
const inflation = {};
for (const a of armies) {
  const ratios = controls.map((c) => byId[c]?.armies[a]?.price / byId[c]?.cost).filter((x) => x > 0);
  inflation[a] = ratios.length ? geo(ratios) : null;
  console.log(`${a}: inflation ${inflation[a]?.toFixed(2)} (${controls.map((c) => `${c} ${byId[c]?.armies[a]?.price}/${byId[c]?.cost}`).join(", ")})`);
}
const lines = [];
for (const r of rows) {
  const per = {};
  for (const a of armies) { const p = r.armies[a]?.price; if (p != null && inflation[a]) per[a] = Math.max(5, p) / inflation[a]; // a worth of 0 (no hoplites at all) is taken as 5, for the geometric mean
  }
  const vals = Object.values(per);
  const raw = vals.length ? geo(vals) : null;
  const price = raw === null ? null : raw < 100 ? Math.max(10, Math.round(raw / 5) * 5) : Math.round(raw / 10) * 10;
  const isControl = controls.includes(r.id);
  console.log(`${r.id.padEnd(24)} cost ${String(r.cost).padStart(5)} -> ${price ?? "no crossing"}${isControl ? " (control)" : ""}  ${Object.entries(per).map(([a, p]) => `${a} ${Math.round(p)}`).join(", ")}${armies.filter((a) => !(a in per)).map((a) => `, ${a} none`).join("")}`);
  if (!isControl && price !== null) lines.push(JSON.stringify({ id: r.id, price, f: 1 }));
}
if (out) fs.writeFileSync(out, lines.join("\n") + "\n");
