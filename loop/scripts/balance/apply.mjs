// Writes fitted prices and stats (fit.mjs output) into web/src/data/rosterManifest.ts.
//   node loop/scripts/balance/apply.mjs <fit jsonl>... [--dry] [--keep id,id] [--note "<text>"]
// For each fit: the row's price becomes the fit's price; damageMultiplier becomes the fitted one; healthMultiplier is set so maxHealth at the
// new price is the fitted maxHealth; a --rate-only fit writes cooldownMultiplier instead (maxHealth is cost-based: (cost * healthScale + healthBase) * size * healthMultiplier, unitDefinitions.ts).
// Each unit written is added to loop/scripts/balance/own.json, which stats.mjs no longer gates against the wiki.
// --keep: units that take the new price but keep their current health and damage (the health multiplier still moves to hold their maxHealth).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const args = process.argv.slice(2);
const files = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"));
const dry = args.includes("--dry");
const keep = new Set((args[args.indexOf("--keep") + 1] ?? "").split(","));
const manifestPath = path.join(root, "web/src/data/rosterManifest.ts");
const defsPath = path.join(root, "web/src/data/unitDefinitions.ts");
let src = fs.readFileSync(manifestPath, "utf8");
const defs = fs.readFileSync(defsPath, "utf8");

const scale = {};
for (const m of defs.matchAll(/^\s+(\w+): \{[^}]*healthScale: ([\d.]+), healthBase: ([\d.]+)/gm)) scale[m[1]] = { hs: +m[2], hb: +m[3] };

const fits = files.flatMap((f) => fs.readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l))).filter((j) => j.f);
for (const fit of fits) {
  const [faction, key] = fit.id.split('.');
  // the row inside this faction's makeFaction(..., "<faction>", [ ... ]) block (several factions share keys: dark_peasant)
  const from = src.indexOf(`, "${faction}", [`);
  const to = src.indexOf('makeFaction(', from + 1);
  const row = [...src.matchAll(new RegExp(`^(\\s*\\["${key}", "[^"]+", )(\\d+)(, "(\\w+)", \\{)([^\\n]*)(\\}\\],?)`, 'gm'))].find((r) => from >= 0 && r.index > from && (to < 0 || r.index < to));
  if (!row) { console.error(`no row for ${fit.id}`); continue; }
  const [whole, head, costStr, mid, archetype, body, tail] = row;
  const c0 = +costStr, c1 = fit.price;
  const { hs, hb } = scale[archetype];
  const hm0 = +(body.match(/healthMultiplier: ([\d.]+)/)?.[1] ?? 1);
  const dm0 = +(body.match(/damageMultiplier: ([\d.]+)/)?.[1] ?? 1);
  // a fit of the rate alone (fit.mjs --rate-only) leaves health and damage as they are and writes cooldownMultiplier
  const held = keep.has(fit.id) || fit.rateOnly, f = held ? 1 : fit.f;
  const hm1 = +(hm0 * f * (c0 * hs + hb) / (c1 * hs + hb)).toPrecision(3);
  // a health-only fit (fit.mjs --health-only) records its unchanged damageMultiplier: take it as it is
  const dm1 = held ? dm0 : fit.healthOnly || (fit.base && fit.damageMultiplier === fit.base.damageMultiplier) ? fit.damageMultiplier : +(dm0 * f).toPrecision(3);
  let nb = body;
  nb = /healthMultiplier: /.test(nb) ? nb.replace(/healthMultiplier: [\d.]+/, `healthMultiplier: ${hm1}`) : `${nb.replace(/\s*$/, "")}, healthMultiplier: ${hm1} `;
  nb = /damageMultiplier: /.test(nb) ? nb.replace(/damageMultiplier: [\d.]+/, `damageMultiplier: ${dm1}`) : `${nb.replace(/\s*$/, "")}, damageMultiplier: ${dm1} `;
  const cd0 = +(body.match(/cooldownMultiplier: ([\d.]+)/)?.[1] ?? 1), cd1 = fit.rateOnly && !keep.has(fit.id) ? fit.cooldownMultiplier : cd0;
  if (cd1 !== cd0) nb = /cooldownMultiplier: /.test(nb) ? nb.replace(/cooldownMultiplier: [\d.]+/, `cooldownMultiplier: ${cd1}`) : `${nb.replace(/\s*$/, "")}, cooldownMultiplier: ${cd1} `;
  const next = `${head}${c1}${mid}${nb}${tail}`;
  console.log(`${fit.id}: cost ${c0} -> ${c1}, healthMultiplier ${hm0} -> ${hm1}, damageMultiplier ${dm0} -> ${dm1}${cd1 !== cd0 ? `, cooldownMultiplier ${cd0} -> ${cd1}` : ""} (f ${fit.rateOnly ? fit.f : f})`);
  src = src.slice(0, row.index) + next + src.slice(row.index + whole.length);
}
if (!dry) {
  fs.writeFileSync(manifestPath, src);
  // stats.mjs leaves these units' numbers alone from now on (they no longer follow the wiki)
  const ownFile = path.join(root, "loop", "scripts", "balance", "own.json");
  const own = new Set(fs.existsSync(ownFile) ? JSON.parse(fs.readFileSync(ownFile, "utf8")) : []);
  for (const fit of fits) own.add(fit.id);
  fs.writeFileSync(ownFile, JSON.stringify([...own].sort(), null, 2) + "\n");
}
