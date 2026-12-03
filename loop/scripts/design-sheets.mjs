// Blind judge sheets for the redesign loop (loop/redesign/CRITIC.md). No reference images. Each sheet's answer key goes to <out>-key.json,
// beside the sheet folder and never inside it, so a judge given the folder cannot read it.
//
//   node loop/scripts/design-sheets.mjs roles   --shots <dir> --units a,b,... --out <dir> [--seed n]
//        roles-k.png: numbered front views (no names); roles-k.md: that sheet's lettered role list (the units' roles plus two decoys)
//   node loop/scripts/design-sheets.mjs cutouts --shots <dir> --checks <dir> --units a,b,... --out <dir> [--seed n]
//        cutouts-k.png: numbered black cut-outs (from design-checks.mjs); figures-k.png: the same units in colour, lettered, in another order
//   node loop/scripts/design-sheets.mjs pairs   --a <dir> --b <dir> --units a,b,... --out <dir> [--seed n]
//        pairs-k.png: each unit's front view from --a (the candidate) beside --b (the version it must beat), sides and order shuffled
//
// Every mode writes one sheet per judge (--sheets, default 3), each shuffled on its own, so the judges do not answer the same page.
// Give judge k sheet k and score the replies in that order.
// --shots, --a and --b are design-shots.mjs folders (front_<id>.png). Roles come from loop/redesign/roles.json.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, "package.json"));
const { chromium } = require("playwright");

const [mode, ...rest] = process.argv.slice(2);
const args = Object.fromEntries(rest.reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []));
const ids = (args.units ?? "").split(",").filter(Boolean);
if (!["roles", "cutouts", "pairs"].includes(mode) || !ids.length || !args.out) { console.error("usage: see the header of this file"); process.exit(2); }
const out = path.resolve(args.out);
fs.mkdirSync(out, { recursive: true });
let seed = Number(args.seed ?? Date.now() % 100000);
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const uri = (f) => `data:image/png;base64,${fs.readFileSync(f).toString("base64")}`;
const need = (f) => { if (!fs.existsSync(f)) { console.error(`missing ${f}`); process.exit(2); } return f; };
const cell = (label, f, fit = "cover") => `<div><div style="font:bold 18px sans-serif">${label}</div><div style="width:100%;aspect-ratio:1;overflow:hidden;background:#fff"><img src="${uri(f)}" style="width:100%;height:100%;object-fit:${fit}"></div></div>`;
const grid = (cells, n) => `<div style="display:grid;grid-template-columns:repeat(${n},1fr);gap:8px">${cells.join("")}</div>`;
const letter = (i) => String.fromCharCode(65 + i);
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined });
const draw = async (name, html, w) => { const p = await browser.newPage({ viewport: { width: w, height: 800 } }); await p.setContent(`<body style="margin:10px;background:#fff">${html}</body>`); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, name), fullPage: true }); await p.close(); };
const key = { mode, seed: args.seed ?? null };
const sheets = Number(args.sheets ?? 3);

if (mode === "roles") {
  const roles = JSON.parse(fs.readFileSync(path.join(here, "../redesign/roles.json"), "utf8"));
  const missing = ids.filter((id) => !roles.units[id]);
  if (missing.length) { console.error(`no role in roles.json for ${missing.join(", ")}`); process.exit(2); }
  key.sheets = [];
  for (let k = 1; k <= sheets; k++) {
    const figs = shuffle(ids);
    const decoys = shuffle(roles.decoys).slice(0, 2);
    const list = shuffle([...ids.map((id) => ({ id, text: roles.units[id] })), ...decoys.map((text) => ({ id: null, text }))]);
    key.sheets.push({
      figures: Object.fromEntries(figs.map((id, i) => [i + 1, id])),
      roles: Object.fromEntries(list.map((r, i) => [letter(i), r.id ?? "decoy"])),
      answers: Object.fromEntries(figs.map((id, i) => [i + 1, letter(list.findIndex((r) => r.id === id))])),
    });
    await draw(`roles-${k}.png`, grid(figs.map((id, i) => cell(String(i + 1), need(path.join(args.shots, `front_${id}.png`)))), 5), 1300);
    fs.writeFileSync(path.join(out, `roles-${k}.md`), list.map((r, i) => `${letter(i)}. ${r.text}`).join("\n") + "\n");
  }
} else if (mode === "cutouts") {
  key.sheets = [];
  for (let k = 1; k <= sheets; k++) {
    const cuts = shuffle(ids), figs = shuffle(ids);
    key.sheets.push({
      cutouts: Object.fromEntries(cuts.map((id, i) => [i + 1, id])),
      figures: Object.fromEntries(figs.map((id, i) => [letter(i), id])),
      answers: Object.fromEntries(cuts.map((id, i) => [i + 1, letter(figs.indexOf(id))])),
    });
    await draw(`cutouts-${k}.png`, grid(cuts.map((id, i) => cell(String(i + 1), need(path.join(args.checks, `cut_${id}.png`)), "contain")), 5), 1300);
    await draw(`figures-${k}.png`, grid(figs.map((id, i) => cell(letter(i), need(path.join(args.shots, `front_${id}.png`)))), 5), 1300);
  }
} else {
  for (let sheet = 1; sheet <= sheets; sheet++) {
    const order = shuffle(ids);
    key[`pairs${sheet}`] = {};
    const html = order.map((id, i) => {
      const aLeft = rnd() < 0.5;
      key[`pairs${sheet}`][i + 1] = { id, candidate: aLeft ? "LEFT" : "RIGHT" };
      const a = need(path.join(args.a, `front_${id}.png`)), b = need(path.join(args.b, `front_${id}.png`));
      return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;border:2px solid #333;padding:4px">${cell(`${i + 1} LEFT`, aLeft ? a : b)}${cell(`${i + 1} RIGHT`, aLeft ? b : a)}</div>`;
    });
    await draw(`pairs-${sheet}.png`, `<div style="display:grid;grid-template-columns:repeat(${Math.min(3, ids.length)},1fr);gap:10px">${html.join("")}</div>`, 1500);
  }
}
fs.writeFileSync(`${out}-key.json`, JSON.stringify(key, null, 1));
await browser.close();
console.log(`${mode} sheets in ${out}, key in ${out}-key.json`);
