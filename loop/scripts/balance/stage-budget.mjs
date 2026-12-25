// What budget does each campaign stage need? The rule (user, 2026-12-16): a stage gives at least 10% over what the best army found needs to barely win.
//   node loop/scripts/balance/stage-budget.mjs <shard> <of> [--url <base>] [--out <file>] [--only <text>] [--secs 120] [--heads 80] [--scales 1,1.2,...] [--types id,id]
// Serve a frozen build (see score.mjs). For each stage, at budget x SCALES[0] (1/1.1) and then up the ladder until an army wins:
// - every allowed unit type alone, the whole budget, front rows first (on later steps only the TOP best of the step before);
// - the four best types paired, half the budget each, each order; the best army so far placed from the back;
// - the best of all fought again on three more seeds: the step wins only if that mean margin is above 0. --tries N gives the next best their turn as
//   well where the best fails it: of forty armies fought once, the one that came out best is as often as not the one that was lucky.
// --enough: a step ends with the first army that wins its reseeds as well, not with the best of all. Whether the step is won is the same question, and a
//   level that stands as it is takes a quarter of the fights; --types then says whom to try first. (Fight a narrow win again on more seeds: the more
//   armies are asked, the likelier one of them is lucky.)
// --army "6 secret.ball_n_chain + 1 secret.gatling_gun": this very army goes first on every step that can pay for it (halves of another budget would not
//   make it up again). With --types none it is all that is fought: how sure is a win? Always all of its --reseeds, from --first-seed on (1), so that one
//   question can be put to several processes at once.
// --shares 0.5,0.75,0.25: the wider search, for a level that misses. The first of a pair gets each of these shares in turn, and one man where a share buys
//   none, and the second whatever that leaves (else both get half, which of 5,455 coins buys no Minotaur, and one with eight Snake Archers wins).
//   Later steps buy the KEEP best armies of the step before anew. An army that lost its first fight by less than 0.3 has its turn among the --tries too:
//   one that wins three fights of four loses the first of them every fourth time. --pair-top N pairs the N best types (4).
// --third N: the first step puts a third kind behind its N best armies, every allowed one in turn, first for the coins they leave unspent and then for a
//   quarter of the budget. A Monkey King loses A Warm Welcome alone and wins it with one Candlehead beside him; Breakout wants three kinds.
// --pages N: so many fights at once.
// One line per stage: the first winning scale, the army, what it costs, and the budget the rule asks for, max(budget, 1.1 x that cost rounded up to 50).
// (Until 2026-12-24 1.1 x the whole step, of which an army of dear units may leave a tenth unspent.)
// A stage that already wins at 1/1.1 needs no change. Fights as in stage-search.mjs (same placement, seeds and margins).
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : d; };
const [shard, of] = [+args[0], +args[1]];
const url = opt("url", "http://localhost:4173/MOVBattle/");
const out = opt("out", null);
const only = opt("only", "");
const SECS = +opt("secs", 120), HEADS = +opt("heads", 80), WALL_CAP = 240000, HANG_MS = 360000, PAIR_TOP = +opt("pair-top", 4), PAGES = +opt("pages", 1), RESEEDS = +opt("reseeds", 3), TOP = 8, KEEP = 24, TRIES = +opt("tries", 1), ENOUGH = args.includes("--enough");
const SCALES = opt("scales", null)?.split(",").map(Number) ?? [1 / 1.1, 1, 1.05, 1.1, 1.2, 1.35, 1.5, 1.75, 2, 2.5, 3, 4];
const TYPES = opt("types", null)?.split(","); // fight only these types (and keep them all on every step)
const SHARES = opt("shares", null)?.split(",").map(Number), THIRD = +opt("third", 0);
const ARMY = opt("army", null), FIRST = +opt("first-seed", 1);
// --look none: the units in the old look, which every budget before 2026-12-24 was found on; wood is the game's own, whose broader figures stand a little otherwise in a crowd
const LOOK = `art=${opt("look", "wood")}`;

const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function freshPage() {
  const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
  page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
  await page.addInitScript(() => { window.requestAnimationFrame = () => 1; window.cancelAnimationFrame = () => {}; });
  await page.routeWebSocket(/.*/, () => {});
  await page.goto(`${url}?headless=1&${LOOK}&mapart=none&ground=relief&physics=full`, { waitUntil: "load", timeout: 600000 });
  await page.waitForFunction(() => window.game && window.artReady !== undefined, undefined, { polling: 100, timeout: 600000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  return page;
}
const page = await freshPage();
const defs = Object.fromEntries((await page.evaluate(() => window.game.listUnitDefinitions())).map((u) => [u.id, u]));
/** The pages no fight is using */
const idle = [page, ...await Promise.all(Array.from({ length: PAGES - 1 }, freshPage))];
/** fn of each of the list, as many at once as there are pages */
const each = async (list, fn) => { const rest = [...list]; await Promise.all(Array.from({ length: PAGES }, async () => { while (rest.length) await fn(rest.shift()); })); };

let cut = 0; // fights stopped unfinished, or lost, because the computer was too busy for them: their margins are not to be trusted
/** One fight: `groups` placed in turn on the zones' spots (front rows first, or back rows first with fromBack), seeded by `tag` */
async function fight(cid, sid, groups, fromBack, tag) {
  const page = idle.pop();
  const run = page.evaluate(([cid, sid, groups, fromBack, tag, SECS, WALL_CAP]) => {
    const g = window.game;
    let h = 2166136261;
    for (const ch of tag) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    let seed = h >>> 0;
    Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    g.restartIds();
    g.checkStage(cid, sid);
    g.resetClock();
    const map = g.describeMapLayout();
    const zones = (map.placementZones.length ? map.placementZones : map.zones).filter((z) => z.team === 0);
    const radius = Math.max(...groups.map((x) => x.radius));
    // the placement validator's rules (map/placementValidator.ts), as stage-difficulty.mjs reads them
    const free = (x, z, placed) => {
      if (!zones.some((q) => Math.abs(x - q.x) <= q.w / 2 && Math.abs(z - q.z) <= q.d / 2)) return false;
      for (const hz of map.hazards) {
        const pad = radius * 0.35;
        if ("radius" in hz ? (x - hz.x) ** 2 + (z - hz.z) ** 2 <= (hz.radius + pad) ** 2 : Math.abs(x - hz.x) <= hz.halfX + pad && Math.abs(z - hz.z) <= hz.halfZ + pad) return false;
      }
      for (const o of map.obstacles) {
        if ("radius" in o ? (x - o.x) ** 2 + (z - o.z) ** 2 < (o.radius + radius) ** 2 : Math.abs(x - o.x) < o.halfX + radius && Math.abs(z - o.z) < o.halfZ + radius) return false;
      }
      return placed.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 >= (2 * radius + 0.2) ** 2);
    };
    const step = Math.max(1.1, 2 * radius + 0.3);
    const spots = [];
    for (const q of zones) for (let x = q.x + q.w / 2 - radius; x >= q.x - q.w / 2 + radius; x -= step) for (let z = q.z - q.d / 2 + radius; z <= q.z + q.d / 2 - radius; z += step) spots.push({ x, z });
    spots.sort((a, b) => (fromBack ? a.x - b.x : b.x - a.x) || Math.abs(a.z) - Math.abs(b.z));
    const placed = [];
    let at = 0;
    for (const grp of groups) {
      let n = 0;
      for (; at < spots.length && n < grp.count; at++) {
        const s = spots[at];
        if (!free(s.x, s.z, placed)) continue;
        placed.push(s);
        g.spawnUnit(grp.unitId, 0, { x: +s.x.toFixed(2), z: +s.z.toFixed(2) }, { role: "placed", countsTowardVictory: true });
        n++;
      }
    }
    const counted = () => g.listLiveUnits().filter((x) => !x.linkedParent);
    const max = (t) => counted().filter((x) => x.team === t).reduce((s, x) => s + x.maxHealth, 0);
    const m0 = max(0), m1 = max(1);
    g.startBattleImmediate();
    let secs = 0, timedOut = false;
    const wall0 = performance.now();
    for (; secs < SECS; secs++) {
      window.advanceTime(1000);
      const live = counted();
      if (!live.some((x) => x.team === 0) || !live.some((x) => x.team === 1)) break;
      if (performance.now() - wall0 > WALL_CAP) { timedOut = true; break; }
    }
    const live = counted();
    const hp = (t) => live.filter((x) => x.team === t).reduce((s, x) => s + Math.max(0, x.currentHealth), 0);
    return { placed: placed.length, margin: +(hp(0) / Math.max(1, m0) - hp(1) / Math.max(1, m1)).toFixed(3), secs: secs + 1, ...(timedOut ? { timedOut: true } : {}) };
  }, [cid, sid, groups, fromBack, tag, SECS, WALL_CAP]);
  let hang;
  const r = await Promise.race([run, new Promise((res) => { hang = setTimeout(() => res(null), HANG_MS); })]);
  clearTimeout(hang); // left running, it kept the process HANG_MS longer than its last fight
  if (!r || r.timedOut) cut++;
  if (r) { idle.push(page); return r; }
  console.error(`HUNG ${cid}/${sid} ${tag}`);
  await page.close().catch(() => {});
  idle.push(await freshPage());
  return { hung: true };
}

const BACK = " (from the back)";
const price = (groups) => groups.reduce((s, g) => s + g.count * defs[g.unitId].cost, 0);
const label = (groups, fromBack) => groups.map((x) => `${x.count} ${x.unitId}`).join(" + ") + (fromBack ? BACK : "");
const given = ARMY && { fromBack: ARMY.endsWith(BACK), groups: ARMY.replace(BACK, "").split(" + ").map((g) => { const [n, id] = g.split(" "); return { unitId: id, count: +n, radius: defs[id].collisionRadius }; }) };
const stages = (await idle[0].evaluate(() => window.game.listCampaigns().flatMap((c) => c.scenarios.map((s) => `${c.id}/${s.id}`))))
  .filter((s) => !only || s.includes(only)).sort().filter((_, i) => i % of === shard);
for (const stage of stages) {
  const [cid, sid] = stage.split("/");
  const t0 = Date.now();
  const info = await idle[0].evaluate(([cid, sid]) => window.game.checkStage(cid, sid), [cid, sid]);
  if (info.error) { console.error(info.error); continue; }
  const allowed = new Set(info.allowedUnitIds);
  let types = [...new Set(TYPES ?? allowed)].filter((id) => defs[id] && allowed.has(id));
  const steps = [];
  // kinds: what later steps of the wider search buy, { ids: [first, second], share, fromBack }, and { third, part } with a third kind behind them
  let found = null, kinds = null;
  // army: its margins on further seeds, on every step so far. The same men with coins to spare are the same army: tried anew on each step, one that loses
  // on the whole is lucky on one of them sooner or later
  const more = {};
  for (const scale of SCALES) {
    cut = 0;
    const budget = info.budget * scale;
    const tried = [];
    let won = null;
    /** The army's mean margin over RESEEDS more seeds (fewer, where it is plainly beaten) and those of the steps before */
    const again = async (army) => {
      const margins = (more[army.army] ??= []), mean = () => +(margins.reduce((s, m) => s + m, 0) / margins.length).toFixed(3);
      for (let k = FIRST; k < FIRST + RESEEDS; k++) {
        const r = await fight(cid, sid, army.groups, army.fromBack, `${stage}|${scale.toFixed(3)}|${army.army}|reseed ${k}`);
        if (r.margin !== undefined) margins.push(r.margin);
        if (ENOUGH && army.army !== ARMY && margins.length > 1 && mean() < -0.1) break;
      }
      return margins.length ? mean() : null;
    };
    const attempt = async (groups, fromBack, kind) => {
      if (won || tried.some((t) => t.army === label(groups, fromBack))) return;
      const r = await fight(cid, sid, groups, fromBack, `${stage}|${scale.toFixed(3)}|${label(groups, fromBack)}`);
      const army = { groups, fromBack, kind, army: label(groups, fromBack), ...r };
      tried.push(army);
      if (!ENOUGH || !(army.margin > 0)) return;
      army.again = await again(army);
      if (army.again > Math.max(0, won?.again ?? 0)) won = army;
    };
    const alone = (id, b) => ({ unitId: id, count: Math.min(HEADS, Math.floor(b / defs[id].cost)), radius: defs[id].collisionRadius });
    const raise = async (kind) => {
      const whole = budget * (1 - (kind.part ?? 0)), [i, j] = kind.ids, first = alone(i, whole * (j ? kind.share : 1)), groups = [first];
      if (j && SHARES) first.count = Math.max(1, first.count);
      if (j) groups.push(alone(j, SHARES ? whole - price([first]) : whole / 2));
      if (kind.third) groups.push(alone(kind.third, budget - price(groups)));
      if (groups.every((grp) => grp.count >= 1)) await attempt(groups, !!kind.fromBack, kind);
    };
    const ranked = () => tried.filter((t) => t.margin !== undefined).sort((a, b) => b.margin - a.margin);
    if (given && price(given.groups) <= budget + 1e-6) await attempt(given.groups, given.fromBack);
    await each(kinds ?? types.map((id) => ({ ids: [id] })), raise);
    if (!kinds) {
      const singles = [...new Set(ranked().filter((t) => t.groups.length === 1).map((t) => t.groups[0].unitId))].slice(0, PAIR_TOP);
      await each((SHARES ?? [0.5]).flatMap((share) => singles.flatMap((i) => singles.filter((j) => j !== i).map((j) => ({ ids: [i, j], share })))), raise);
    }
    if (!kinds && THIRD) {
      const best = ranked().filter((t) => t.kind).slice(0, THIRD);
      await each([0, 0.25].flatMap((part) => best.flatMap((t) => types.filter((id) => !t.kind.ids.includes(id)).map((id) => ({ ...t.kind, third: id, part })))), raise);
    }
    if (ranked()[0]?.kind) await raise({ ...ranked()[0].kind, fromBack: true });
    let best = won ?? ranked()[0] ?? null;
    let reseeded = won?.again ?? null;
    await each(won ? [] : ranked().slice(0, TRIES).filter((army, i) => i === 0 || army.margin > (SHARES ? -0.3 : 0)), async (army) => {
      if (reseeded > 0) return;
      const mean = (army.again ??= await again(army));
      if (mean !== null && (reseeded === null || mean > reseeded)) { reseeded = mean; best = army; }
    });
    steps.push({ scale: +scale.toFixed(3), budget: Math.round(budget), armies: tried.length, wins: tried.filter((t) => t.margin > 0).length, ...(cut ? { cut } : {}), best: best ? { army: best.army, margin: best.margin } : null, reseeded, tested: tried.filter((t) => t.again !== undefined).map((t) => ({ army: t.army, again: t.again, of: more[t.army].length })), ...(best && given?.groups === best.groups ? { margins: more[best.army] } : {}) });
    console.error(`${stage} x${scale.toFixed(3)} (${Math.round(budget)}): ${best?.army} ${best?.margin} reseeded ${reseeded}${cut ? ` (${cut} fights cut short)` : ""}`);
    if (reseeded !== null && reseeded > 0) { found = { scale, army: best.army, reseeded, spent: price(best.groups) }; break; }
    // later steps refight only the best of this one
    if (SHARES) { kinds = ranked().filter((t) => t.kind).slice(0, KEEP).map((t) => t.kind); continue; }
    const keep = [...new Set(tried.filter((t) => t.margin !== undefined && t.groups.length === 1).sort((a, b) => b.margin - a.margin).map((t) => t.groups[0].unitId))].slice(0, TOP);
    if (keep.length && !TYPES) types = keep;
  }
  const needed = found ? Math.ceil((1.1 * found.spent) / 50 - 1e-9) * 50 : null;
  const line = JSON.stringify({
    stage, budget: info.budget, allowed: new Set(info.allowedUnitIds).size, okAsIs: !!found && found.scale < 1 / 1.1 + 1e-6,
    winScale: found ? +found.scale.toFixed(3) : null, army: found?.army ?? null, spent: found?.spent ?? null, reseeded: found?.reseeded ?? null,
    newBudget: found ? Math.max(info.budget, needed) : null, wall: Math.round((Date.now() - t0) / 1000), steps,
  });
  console.log(line);
  if (out) fs.appendFileSync(out, line + "\n");
}
await browser.close();
