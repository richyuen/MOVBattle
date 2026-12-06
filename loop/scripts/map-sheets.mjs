// Blind judge sheets for the map redesign loop (loop/maps/CRITIC.md). Each sheet's answer key goes to <out>-key.json, beside the sheet
// folder and never inside it; score the replies with design-score.mjs (the keys use its "roles", "cutouts" and pairs formats).
//
//   node loop/scripts/map-sheets.mjs settings --shots <dir> --maps a,b,... --out <dir> [--seed n]
//        settings-k.png: numbered overviews (no names); settings-k.md: a lettered list of the maps' settings plus two decoys
//   node loop/scripts/map-sheets.mjs match    --shots <dir> --maps a,b,... --out <dir> [--seed n]
//        match-k.png: numbered overviews; grounds-k.png: the same maps at ground level, lettered, in another order
//   node loop/scripts/map-sheets.mjs pairs    --a <dir> --b <dir> --maps a,b,... --out <dir> [--seed n]
//        pairs-k.png: each map's overview and battle from --a (the candidate) beside --b (the version it must beat), sides and order shuffled
//
// --shots, --a, --b are map-shots.mjs folders (<map>_overview.png, _ground.png, _battle.png). Settings come from loop/maps/settings.json.
// One sheet per judge (--sheets, default 3), each shuffled on its own.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const [mode, ...rest] = process.argv.slice(2);
const args = Object.fromEntries(rest.reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []));
const ids = (args.maps ?? "").split(",").filter(Boolean);
if (!["settings", "match", "pairs"].includes(mode) || !ids.length || !args.out) { console.error("usage: see the header of this file"); process.exit(2); }
const out = path.resolve(args.out);
fs.mkdirSync(out, { recursive: true });
let seed = Number(args.seed ?? Date.now() % 100000);
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// sheets are JPEG inside: a dozen 1280x800 PNGs would make a sheet too big for a judge to read
const uri = (f) => `data:image/png;base64,${fs.readFileSync(f).toString("base64")}`;
const need = (f) => { if (!fs.existsSync(f)) { console.error(`missing ${f}`); process.exit(2); } return f; };
const cell = (label, f) => `<div><div style="font:bold 20px sans-serif">${label}</div><img src="${uri(f)}" style="width:100%;display:block"></div>`;
const grid = (cells, n) => `<div style="display:grid;grid-template-columns:repeat(${n},1fr);gap:10px">${cells.join("")}</div>`;
const letter = (i) => String.fromCharCode(65 + i);
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined });
const draw = async (name, html, w) => {
  const p = await browser.newPage({ viewport: { width: w, height: 800 } });
  await p.setContent(`<body style="margin:10px;background:#fff">${html}</body>`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(out, name), fullPage: true, type: name.endsWith(".jpg") ? "jpeg" : "png", ...(name.endsWith(".jpg") ? { quality: 80 } : {}) });
  await p.close();
};
const key = { mode: mode === "settings" ? "roles" : mode === "match" ? "cutouts" : "pairs", seed: args.seed ?? null };
const sheets = Number(args.sheets ?? 3);
const cols = ids.length > 4 ? 3 : 2;

if (mode === "settings") {
  const settings = JSON.parse(fs.readFileSync(path.join(here, "../maps/settings.json"), "utf8"));
  const missing = ids.filter((id) => !settings.maps[id]);
  if (missing.length) { console.error(`no setting in settings.json for ${missing.join(", ")}`); process.exit(2); }
  key.sheets = [];
  for (let k = 1; k <= sheets; k++) {
    const figs = shuffle(ids);
    const decoys = shuffle(settings.decoys).slice(0, 2);
    const list = shuffle([...ids.map((id) => ({ id, text: settings.maps[id] })), ...decoys.map((text) => ({ id: null, text }))]);
    key.sheets.push({
      figures: Object.fromEntries(figs.map((id, i) => [i + 1, id])),
      roles: Object.fromEntries(list.map((r, i) => [letter(i), r.id ?? "decoy"])),
      answers: Object.fromEntries(figs.map((id, i) => [i + 1, letter(list.findIndex((r) => r.id === id))])),
    });
    await draw(`settings-${k}.jpg`, grid(figs.map((id, i) => cell(String(i + 1), need(path.join(args.shots, `${id}_overview.png`)))), cols), 1800);
    fs.writeFileSync(path.join(out, `settings-${k}.md`), list.map((r, i) => `${letter(i)}. ${r.text}`).join("\n") + "\n");
  }
} else if (mode === "match") {
  key.sheets = [];
  for (let k = 1; k <= sheets; k++) {
    const tops = shuffle(ids), grounds = shuffle(ids);
    key.sheets.push({
      cutouts: Object.fromEntries(tops.map((id, i) => [i + 1, id])),
      figures: Object.fromEntries(grounds.map((id, i) => [letter(i), id])),
      answers: Object.fromEntries(tops.map((id, i) => [i + 1, letter(grounds.indexOf(id))])),
    });
    await draw(`match-${k}.jpg`, grid(tops.map((id, i) => cell(String(i + 1), need(path.join(args.shots, `${id}_overview.png`)))), cols), 1800);
    await draw(`grounds-${k}.jpg`, grid(grounds.map((id, i) => cell(letter(i), need(path.join(args.shots, `${id}_ground.png`)))), cols), 1800);
  }
} else {
  for (let sheet = 1; sheet <= sheets; sheet++) {
    const order = shuffle(ids);
    key[`pairs${sheet}`] = {};
    const html = order.map((id, i) => {
      const aLeft = rnd() < 0.5;
      key[`pairs${sheet}`][i + 1] = { id, candidate: aLeft ? "LEFT" : "RIGHT" };
      const side = (dir) => `<div>${["overview", "battle"].map((s) => `<img src="${uri(need(path.join(dir, `${id}_${s}.png`)))}" style="width:100%;display:block;margin-bottom:4px">`).join("")}</div>`;
      const [l, r] = aLeft ? [args.a, args.b] : [args.b, args.a];
      return `<div style="border:3px solid #333;padding:6px;margin-bottom:14px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font:bold 22px sans-serif"><div>${i + 1} LEFT</div><div>${i + 1} RIGHT</div>${side(l)}${side(r)}</div></div>`;
    });
    await draw(`pairs-${sheet}.jpg`, html.join(""), 1800);
  }
}
fs.writeFileSync(`${out}-key.json`, JSON.stringify(key, null, 1));
await browser.close();
console.log(`${mode} sheets in ${out}, key in ${out}-key.json`);
