// A challenge to a friend as the two of them would play it, each in a browser of his own, by real clicks or a finger's real taps (web/src/ui/challengeBoard.ts).
//   node loop/scripts/probes/challenge-check.mjs [part ...] [--pictures folder]      URL=... a running build, else the dev server
// Parts, each under a minute; all of them, four at a time, take two (more at once and the card lags):
//   desk    an army of blue's made into a challenge; its link opened in a fresh browser, the battle lost, tried again and won, the result copied, and the winner's own army
//           sent back for the first of them to beat
//   port    the same on a phone held upright, with an army of red's: whoever opens it is blue, and looks on from his own side
//   land    the same on a phone held sideways that has no sheet to send things with, the army one of the two on the field, and tried out first by whoever made it
//   rules   a level, and a challenge made of that very level: the same things done to both, and each must answer as the other does
//   replay  the highlights watched from a challenge's result, left early and seen to their end: the result is there again as it was, with the same ways on
//   midway  a link pasted over whatever is going on: at a result, in the highlights, with a man held by hand; and a challenge opened from a page that an old link opened
//   links   what a link may hold: battles shared before there were challenges, nonsense, absurd coins, too many men, men and maps there are not, men at sea
// The browser is started without the mark that says a script drives it: the title, the covers and the first hints are there, as for anyone.
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const args = process.argv.slice(2), opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const pictures = opt("--pictures"), URL_ = process.env.URL ?? "http://localhost:5173/MOVBattle/";
const SIZES = { desk: [1280, 720], port: [390, 844], land: [844, 390] };
if (pictures) fs.mkdirSync(pictures, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: [...(process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" "), "--disable-blink-features=AutomationControlled"] });
let failed = 0;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const CLUBBER = "tribal.clubber";

const near0 = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
/** The same men in the same places, to a few centimetres: where the card lags the game draws fewer pixels (web/src/render/pace.ts), and the same click lands one or two off */
const alike = (a, b) => {
  const left = b.map((m) => m.split(" "));
  return a.length === b.length && a.every((m) => { const [side, id, x, z] = m.split(" "), i = left.findIndex((n) => n[0] === side && n[1] === id && Math.hypot(n[2] - x, n[3] - z) < 0.05); return i >= 0 && left.splice(i, 1); });
};
/** Someone with a browser of his own, a phone or a desk's: nothing in it is anyone else's. `share`: his phone has a sheet to send things with */
async function person(must, name, size, share = true) {
  const [width, height] = SIZES[size], phone = size !== "desk";
  const context = await browser.newContext(phone ? { viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width, height } });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  // (the sheet is the phone's own and cannot be pressed from here: what it was handed is noted)
  if (phone) await context.addInitScript((share) => { window.__sent = []; Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: share ? async (what) => { window.__sent.push(what); } : undefined }); }, share);
  // (all the pages of a browser have one clipboard, and the parts are played side by side: what each has copied is noted as it lands there)
  await context.addInitScript(() => { const own = Clipboard.prototype.writeText; Clipboard.prototype.writeText = async function (text) { await own.call(this, text); window.__copied = text; }; });
  await context.addInitScript(() => { window.__said = ""; addEventListener("DOMContentLoaded", () => { const line = document.getElementById("statusText"); if (line) new MutationObserver(() => { window.__said = line.textContent || window.__said; }).observe(line, { childList: true, characterData: true, subtree: true }); }); });
  let page;
  const p = {
    get page() { return page; },
    settled: () => page.waitForFunction(() => window.game && !document.getElementById("titleIntro") && !document.body.matches(".title-showing, .set-coming") && !document.querySelector(".set-cover"), undefined, { polling: 80 }),
    /** The game in a new tab of his, past its title (hurried, as anyone would) */
    async open(url = URL_) {
      page = await context.newPage();
      page.setDefaultTimeout(60000);
      page.on("pageerror", (e) => must(false, `${name}: page error: ${e.message.slice(0, 200)}`));
      page.on("console", (m) => { if (/error|warning/.test(m.type()) && !/renderingGroupId of an instanced mesh/.test(m.text())) must(false, `${name}: console: ${m.text().slice(0, 200)}`); });
      await page.goto(url, { waitUntil: "load" });
      await p.begin();
    },
    async begin() {
      await page.waitForFunction(() => document.querySelector("#titleIntro.lift") || (window.game && !document.getElementById("titleIntro")), undefined, { polling: 80 });
      await p.tap([width / 2, height / 2]);
      await page.waitForFunction(() => !document.getElementById("titleIntro"), undefined, { polling: 80 });
      await page.waitForTimeout(150);
      await p.settled();
      await page.waitForTimeout(250);
    },
    /** A link pasted over the address of the page that is open */
    async paste(hash) {
      await page.evaluate((hash) => { window.__said = ""; location.hash = hash; }, hash);
      await p.frames(); // (the game looks at its address once a frame)
      await p.settled();
      await p.frames();
    },
    /** A button or a card, where a finger or a mouse would find it: whatever lies over it takes the press, and this then fails */
    async press(sel, text) {
      const at = text ? page.locator(sel, { hasText: text }).first() : page.locator(sel).first();
      await (phone ? at.tap({ timeout: 9000 }) : at.click({ timeout: 9000 }));
      await p.frames();
    },
    async tap([x, y]) {
      await (phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
      await p.frames();
    },
    key: async (key) => { await page.keyboard.press(key); await p.frames(); },
    /** Four drawn, and a moment: the game reads its fingers once a frame, and lets go of one that has lifted in the frame after that */
    frames: async () => { await page.evaluate(() => new Promise((done) => { let n = 4; const next = () => (n-- ? requestAnimationFrame(next) : done()); next(); })); await page.waitForTimeout(90); },
    /** Until a challenge is on the field */
    async dared() {
      await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).challenge, undefined, { polling: 80, timeout: 15000 });
      await p.settled();
      await page.waitForTimeout(400);
    },
    /** To the page of battles: on a phone held upright by way of the maps */
    async battles() {
      if (await p.seen("#btnBattles")) await p.press("#btnBattles");
      else { await p.press("#mapName"); await p.press("#signBattles"); }
    },
    state: () => page.evaluate(() => JSON.parse(window.render_game_to_text())),
    /** Who stands on the field, one side's or both's */
    field: (team) => page.evaluate((team) => window.game.placedMen().filter((m) => team === undefined || m.team === team).map((m) => [m.team ? "blue" : "red", m.id, m.x, m.z]), team).then((men) => men.map(([side, id, x, z]) => `${side} ${id} ${near0(x)} ${near0(z)}`).sort()),
    /** What the plates say of a side: its men, and its coins, which in a level are what is spent of how many */
    plate: (team) => page.evaluate((b) => `${document.getElementById(`budgetUnits${b}`).textContent} men, ${document.getElementById(`budgetAmount${b}`).textContent}`, team ? "B" : ""),
    /** What one of them costs today: a balance pass may have moved it */
    price: () => page.evaluate((id) => window.game.listUnitDefinitions().find((u) => u.id === id).cost, CLUBBER),
    says: () => page.evaluate(() => document.getElementById("statusText").textContent),
    /** What has been said since a link was pasted, though its moment may be over: a hundred men take a while to stand there when the parts are played side by side */
    said: () => page.evaluate(() => window.__said),
    hint: () => page.evaluate(() => document.querySelector("#firstSteps.visible span")?.textContent ?? ""),
    text: (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); return e?.offsetWidth ? e.textContent : ""; }, sel),
    seen: (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.offsetWidth > 0), sel),
    /** Free ground of a side's that shows between the boards and the men there are, one place for each of so many more, near the enemy; the farthest off first, or those before would hide it */
    spots: (team, n, unit, apart = 1.9) => page.evaluate(([team, n, unit, apart]) => {
      const m = window.__scene.getTransformMatrix().m, got = [];
      for (let d = 5; d <= 20 && got.length < n; d += apart) for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
        const x = team ? d : -d, z = k * apart, y = window.game.groundHeight?.(x, z) ?? 0, w = x * m[3] + y * m[7] + z * m[11] + m[15];
        const at = [((x * m[0] + y * m[4] + z * m[8] + m[12]) / w + 1) / 2 * innerWidth, (1 - (x * m[1] + y * m[5] + z * m[9] + m[13]) / w) / 2 * innerHeight];
        if (got.length >= n || document.elementFromPoint(...at)?.id !== "renderCanvas") continue;
        const there = window.game.probePlacement(...at, unit);
        if (there && !there.why && there.team === team && !window.__scene.pick(...at)?.pickedMesh?.metadata?.runtimeUnit) got.push(at);
      }
      return got.sort((a, b) => a[1] - b[1]);
    }, [team, n, unit, apart]),
    /** Where a man of that side is seen, the last to be set down */
    manAt: (team) => page.evaluate((team) => {
      const m = window.__scene.getTransformMatrix().m;
      for (const u of window.game.listLiveUnits().filter((u) => u.team === team && !u.linkedParent).reverse()) for (const share of [0.5, 0.35, 0.7]) {
        const { x, z } = u.position, y = (window.game.groundHeight?.(x, z) ?? 0) + share * u.body.metrics.overallHeight, w = x * m[3] + y * m[7] + z * m[11] + m[15];
        const at = [((x * m[0] + y * m[4] + z * m[8] + m[12]) / w + 1) / 2 * innerWidth, (1 - (x * m[1] + y * m[5] + z * m[9] + m[13]) / w) / 2 * innerHeight];
        if (document.elementFromPoint(...at)?.id === "renderCanvas") return at;
      }
      return null;
    }, team),
    /** The card of a unit, under whichever faction's sign it lies */
    async pick(unit) {
      const card = `#unitGrid [data-id="${unit}"]`;
      for (let i = 0, tabs = await page.locator(".faction-tab").count(); i < tabs && !(await p.seen(card)); i++) await p.press(`.faction-tab:nth-child(${i + 1})`);
      await p.press(card);
    },
    async put(team, n) {
      const had = (await p.field(team)).length, at = await p.spots(team, n, CLUBBER);
      for (const spot of at) await p.tap(spot);
      const has = (await p.field(team)).length;
      must(has === had + n, `${name} sets ${n} down`, `${has} on ${team ? "blue" : "red"}'s side${at.length < n ? `, room for ${at.length}` : ""}`);
    },
    /** Someone taken off the field: a right click, or on a phone Remove and a tap */
    async takeOff(team, at) {
      at ??= await p.manAt(team);
      if (phone) {
        await p.press("#btnRemove");
        // (what is said under Start as it lights lies over the field for a moment, and has the tap)
        await page.waitForFunction((at) => document.elementFromPoint(...at)?.id === "renderCanvas", at, { polling: 80, timeout: 5000 });
        await p.tap(at);
        await p.press("#btnRemove");
      }
      else { await page.mouse.click(...at, { button: "right" }); await p.frames(); }
    },
    async start() {
      await p.press("#hud .btn-start");
      await page.waitForFunction(() => document.body.classList.contains("in-battle"), undefined, { polling: 50, timeout: 9000 });
    },
    /** The battle to its end, four times as fast */
    async fight() {
      await p.start();
      for (let i = 0; i < 2; i++) await p.press("#btnPaceBattle");
      await page.waitForFunction(() => document.getElementById("resultOverlay").classList.contains("visible"), undefined, { polling: 80, timeout: 90000 });
      await page.waitForTimeout(1300);
      return p.result();
    },
    result: () => page.evaluate(() => ({
        title: document.getElementById("resultTitle").textContent,
        note: document.querySelector("#resultTally .note")?.textContent ?? "",
        buttons: [...document.querySelectorAll(".result-actions .btn")].filter((b) => b.offsetWidth).map((b) => b.textContent),
        // (whatever is not whole in the window, or lies over another)
        crowded: [...document.querySelectorAll(".result-actions .btn, #resultTally, .result-sign")].filter((b) => b.offsetWidth).filter((b, i, all) => { const r = b.getBoundingClientRect(); return r.left < 0 || r.top < -60 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || all.some((c, k) => { const q = c.getBoundingClientRect(); return k > i && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1; }); }).map((b) => b.id || b.className),
    })),
    /** What was last handed on since it was last asked: to the phone's sheet, or onto the clipboard */
    handed: () => page.evaluate((sheet) => { const what = sheet ? window.__sent.pop() : window.__copied; window.__copied = undefined; return (sheet ? what?.url ?? what?.text : what) ?? ""; }, phone && share),
    /** The board a challenge is made on */
    board: () => page.evaluate(() => ({
      name: document.querySelector(".ch-name").value, coins: document.querySelector(".ch-figure").value, said: document.querySelector(".ch-said").textContent,
      red: document.querySelector(".challenge-board .kept-side.red").textContent, blue: document.querySelector(".challenge-board .kept-side.blue").textContent,
      asksWhich: document.querySelector(".ch-armies").offsetWidth > 0,
    })),
    address: () => page.evaluate(() => location.hash),
    shot: async (what) => { if (pictures) await page.screenshot({ path: `${pictures}/${size}-${what}.jpg`, type: "jpeg", quality: 88 }); },
    close: () => context.close(),
  };
  return p;
}

const money = (n) => n.toLocaleString("en-US");

/** The whole of it, from an army on one player's field to another's on his. `army`: which side the first of them sends; `both`: he has men on the other too */
async function story(must, size, { army, share, both }) {
  const mine = 1 - army, side = (team) => (team ? "blue" : "red"), NAME = `Ann's "4 & more"`;
  const [ann, ben] = await Promise.all([person(must, "Ann", size, share), person(must, "Ben", size, share)]);
  await ann.open();
  const PRICE = await ann.price(), EIGHT = 8 * PRICE, COINS = EIGHT + 40; // (for eight clubbers and no ninth)
  await ann.put(army, 4);
  if (both) await ann.put(mine, 2);
  const herField = await ann.field(), her = await ann.field(army);
  await ann.battles();
  await ann.shot("1-battles");
  await ann.press(".kept-challenge .btn");
  let board = await ann.board();
  must(board.asksWhich === Boolean(both), both ? "with two armies on the field, it asks which" : "with one army on the field, it does not ask which");
  if (both) { await ann.press(`.ch-armies .btn.${side(army)}`); board = await ann.board(); }
  must(board.name === "Clubber army" && board.coins === money(4 * PRICE) && board[side(army)] === "4" && board[side(mine)] === money(4 * PRICE), "the board has her army, a name for it, and what it cost as the coins", JSON.stringify(board));
  await ann.press(".ch-purse .btn:last-child");
  const up = (await ann.board()).coins;
  await ann.press(".ch-purse .btn:first-child");
  must(up === money(4 * PRICE + 10) && (await ann.board()).coins === money(4 * PRICE), "+ and - go by tens", `${4 * PRICE}, ${up}, ${(await ann.board()).coins}`);
  for (const [box, text] of [[".ch-name", NAME], [".ch-figure", String(COINS)]]) { await ann.press(box); await ann.page.locator(box).fill(""); await ann.page.keyboard.type(text); await ann.key("Enter"); }
  board = await ann.board();
  must(board.name === NAME && board.coins === money(COINS) && board[side(mine)] === money(COINS), "a name and the coins typed in", `${board.name}, ${board.coins}: ${board.said}`);
  await ann.shot("2-board");
  await ann.press(".ch-ways .btn.first");
  const link = await ann.handed();
  must(link.startsWith(`${URL_}#challenge=`), "the link is hers to send", `${link.length} characters`);

  if (both) {
    // she plays it herself first
    await ann.press(".ch-ways .btn", "Try it yourself");
    await ann.settled();
    must(same(await ann.field(), her) && (await ann.state()).challenge.own, "tried by herself, the army stands there alone");
    await ann.put(mine, 1);
    await ann.press("#btnLeaveChallenge");
    must(same(await ann.board(), board), "left, she is at the board again, as she had it");
    await ann.press("#btnCloseMapPicker");
    must(same(await ann.field(), herField) && (await ann.address()) === "", "...and behind it stands her own field, both sides of it");
  }

  // ── In another browser, which has never seen the game
  await ben.open(link);
  await ben.dared();
  must(same(await ben.field(), her), "in a fresh browser the link has her army standing there, each man where she had him", (await ben.field()).join("; "));
  // (on a phone held sideways there is room for the hint or for this)
  const strip = await ben.text("#campaignStatus");
  must(strip === (size === "land" ? "" : `${NAME} Beat this army with ${COINS} coins`), "under Start it says what is asked", strip || "the hint does");
  must((await ben.plate(mine)) === `0 men, 0 / ${COINS}` && (await ben.plate(army)) === `4 men, ${4 * PRICE}`, "his plate has the coins, hers what the army cost", `${await ben.plate(mine)}; ${await ben.plate(army)}`);
  must(!(await ben.seen("#btnBattles")) && !(await ben.seen("#btnUnlimited")) && !(await ben.text("#mapName")) && (await ben.seen("#btnLeaveChallenge")), "Leave is up, and what is not for a challenge is not");
  must((await ben.page.locator(".faction-tab").count()) === (await ann.page.locator(".faction-tab").count()), "every unit is his to buy", `${await ben.page.locator(".faction-tab").count()} factions`);
  const hint = await ben.hint(), eye = await ben.page.evaluate(() => window.__scene.activeCamera.globalPosition.x);
  must(new RegExp(`^Pick a unit below and (click|tap) the (left|right|near) half to set it down\\. You have ${COINS} coins to beat this army with\\.$`).test(hint), "whoever has never played is told how", hint);
  if (size === "port") must(mine ? eye > 5 && /near half/.test(hint) : eye < -5, "in an upright window he looks on from his own side", `the lens at ${eye.toFixed(1)}`);
  await ben.shot("3-opened");
  await ben.tap((await ben.spots(army, 1, CLUBBER))[0]);
  must(/^That side is the enemy's\. Yours is marked in (red|blue)\.$/.test(await ben.says()) && (await ben.says()).includes(side(mine)) && same(await ben.field(), her), "her half is not for his men", await ben.says());
  await ben.takeOff(army);
  must(same(await ben.field(), her), "nor can her men be taken off", await ben.says());
  await ben.put(mine, 1);
  await ben.press((await ben.seen("#btnUndo")) ? "#btnUndo" : "#btnUndoTouch");
  must((await ben.plate(mine)) === `0 men, 0 / ${COINS}` && same(await ben.field(), her), "Undo takes his man back, and his coins are whole again");
  await ben.put(mine, 1);
  await ben.takeOff(mine);
  must((await ben.field(mine)).length === 0, "his own can be taken off");
  await ben.put(mine, 1);
  await ben.page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200 });
  let before = await ben.field();

  const words = async () => { await ben.press("#btnResultWords"); return ben.handed(); };
  let came = await ben.fight();
  await ben.shot("4-lost");
  must(came.title === "Defeat!" && same(came.buttons.slice(0, 4), ["Retry", "Challenge them back", share && size !== "desk" ? "Send the result" : "Copy the result", "Sandbox"]), "one man against four: lost", `${came.title} ${came.buttons.join(", ")}`);
  must(came.crowded.length === 0, "...and nothing on the result lies over anything else", came.crowded.join(", "));
  must(came.note.endsWith(`You spent ${PRICE} of ${COINS} coins.`), "...it says what he spent", came.note);
  let said = await words();
  must(new RegExp(`^"Ann's "4 & more"" beat me in MOVBattle: .* of its 4 units (was|were) left standing after \\d+ seconds?\\. I spent ${PRICE} of ${COINS} coins on 1 x Clubber\\.$|^"Ann's "4 & more"" beat me in MOVBattle: all 4 of its units were left standing after \\d+ seconds?\\. I spent ${PRICE} of ${COINS} coins on 1 x Clubber\\.$`).test(said), "the result in words", said);
  await ben.press(".result-actions .btn", "Retry");
  must(same(await ben.field(), before) && (await ben.plate(mine)) === `1 men, ${PRICE} / ${COINS}`, "Retry has everyone back where he stood, and the coins as they were", await ben.plate(mine));
  await ben.put(mine, 7);
  await ben.tap((await ben.spots(mine, 1, CLUBBER))[0]);
  must((await ben.field(mine)).length === 8 && (await ben.says()) === `That costs ${PRICE}, and you have ${COINS - EIGHT} left.`, "there is no ninth: the coins are at an end", await ben.says());
  must(await ben.seen(`#unitGrid .too-dear[data-id="${CLUBBER}"]`), "...and what they cannot buy is dimmed");
  before = await ben.field();
  await ben.shot("5-ready");
  came = await ben.fight();
  await ben.shot("6-won");
  must(came.title === "Victory!" && same(came.buttons.slice(0, 2), ["Challenge them back", "Fight it again"]), "eight against four: won", `${came.title} ${came.buttons.join(", ")}`);
  must(came.crowded.length === 0, "...and nothing on the result lies over anything else", came.crowded.join(", "));
  said = await words();
  must(new RegExp(`^I beat "Ann's "4 & more"" in MOVBattle: (all 8|\\d of my 8) (of my units |units )?(was|were) left standing after \\d+ seconds?\\. I spent ${EIGHT} of ${COINS} coins on 8 x Clubber\\.$`).test(said), "the result in words", said);
  await ben.press(".result-actions .btn", "Fight it again");
  must(same(await ben.field(), before), "Fight it again has everyone back too");
  await ben.start();
  await ben.page.waitForTimeout(700);
  await ben.press("#btnStopBattle");
  must(same(await ben.field(), before) && (await ben.plate(mine)) === `8 men, ${EIGHT} / ${COINS}`, "and so has Stop");
  came = await ben.fight();
  await ben.press(".result-actions .btn", "Challenge them back");

  // ── Turned round
  board = await ben.board();
  must(board.name === "Clubber army" && board.coins === money(EIGHT) && board[side(mine)] === "8" && !board.asksWhich, "turned round, his own army is on the board", JSON.stringify(board));
  await ben.shot("7-back");
  await ben.press(".ch-ways .btn.first");
  const back = await ben.handed(), his = before.filter((m) => m.startsWith(side(mine)));
  must(back.startsWith(`${URL_}#challenge=`) && back !== link, "with a link of its own", `${back.length} characters`);
  await ben.press(".ch-ways .btn", "Back");
  must((await ben.page.locator(".kept", { hasText: "Your challenge: Clubber army" }).count()) === 1, "it is kept among his battles");
  await ben.press("#btnCloseMapPicker");
  must(same(await ben.field(), his) && !(await ben.state()).challenge && (await ben.address()) === "", "behind it his army stands on the sandbox's field");

  await ann.open(back);
  await ann.dared();
  must(same(await ann.field(), his) && (await ann.plate(army)) === `0 men, 0 / ${EIGHT}`, "she opens it: his army stands there, and she has the coins", `${(await ann.field()).length} men; ${await ann.plate(army)}`);
  await ann.put(army, 2);
  await ann.press("#btnLeaveChallenge");
  await ann.settled();
  must((await ann.field()).length === 0 && !(await ann.state()).challenge && (await ann.address()) === "" && (await ann.text("#mapName")) === "Tribal Hills" && !(await ann.seen("#btnLeaveChallenge")), "left, it is the sandbox, with no one on it");
  await ann.battles();
  await ann.shot("8-kept");
  await ann.press(".kept", "The last challenge: Clubber army");
  await ann.dared();
  must(same(await ann.field(), his), "and opened again from among her battles");
  await Promise.all([ann.close(), ben.close()]);
}

/** A link's text as core/battleCode.ts says it is written, by a hand of this script's own, so that it may also be written wrong */
function code({ version = 2, map = "sandbox.tribal", name = "", coins = 1000, army = 1, kinds = [[CLUBBER, [[8, 0]]]], sides = null }) {
  const out = [version], text = (s) => { const b = Buffer.from(s, "utf8"); out.push(b.length, ...b); }, pair = (n) => out.push((n >> 8) & 255, n & 255);
  text(map); text(name);
  if (version === 2) { pair(Math.floor(coins / 65536)); pair(coins % 65536); out.push(army); }
  pair(kinds.length);
  kinds.forEach(([id, at], i) => { text(id); if (version === 1) out.push(sides?.[i] ?? 0); pair(at.length); for (const v of at.flat()) pair(Math.round(v * 256) & 65535); });
  return Buffer.from(out).toString("base64url");
}

const PARTS = {
  desk: (must) => story(must, "desk", { army: 1, share: false }),
  port: (must) => story(must, "port", { army: 0, share: true }),
  land: (must) => story(must, "land", { army: 1, share: false, both: true }),

  async rules(must) {
    const p = await person(must, "someone", "desk");
    await p.open();
    /** What is done, the same in both, and what stands there after each thing. The second time each click is where it was the first */
    const clicks = [], WIDE = 3.2; // (so far apart that no one's arm, wherever he swings it, is over another's place)
    const steps = async (unit, leave) => {
      const again = clicks.splice(0), at = async (find) => { const spot = again.length ? again.shift() : await find(); clicks.push(spot); return spot; };
      const told = [], note = async (what, more = "") => { told.push([what, `${await p.plate(0)} | ${await p.plate(1)}${more ? ` | ${more}` : ""}`, await p.field()]); };
      // (seen as it was opened: a level that a script has laid out is still seen as the field before it was)
      await p.key("Home");
      await note("as it opens");
      await p.pick(unit);
      for (const spot of await at(() => p.spots(0, 3, unit, WIDE))) await p.tap(spot);
      await note("three set down");
      await p.tap(await at(async () => (await p.spots(1, 1, unit, WIDE))[0]));
      await note("a click on the enemy's half", await p.says());
      await p.takeOff(1, await at(() => p.manAt(1)));
      await note("an enemy right-clicked");
      await p.takeOff(0, await at(() => p.manAt(0)));
      await note("a man of his own right-clicked");
      await p.key("Control+z");
      await note("Ctrl+Z");
      await p.key("Control+y");
      await note("Ctrl+Y");
      await p.press("#btnUndo");
      await note("the Undo tab");
      await p.press(".btn-clear:not(.btn-undo)");
      await note("Clear");
      await p.key("Control+z");
      await note("Clear undone");
      await p.key("r");
      await note("R");
      await p.key("Control+z");
      await note("R undone");
      await p.key("Tab");
      await p.page.waitForFunction(() => document.body.classList.contains("in-battle"));
      await p.page.waitForTimeout(1200);
      await p.key("Tab");
      await note("begun and stopped by Tab");
      const { buttons } = await p.fight();
      await p.press(".result-actions .btn", buttons.includes("Retry") ? "Retry" : "Fight it again");
      await note("fought to its end and gone back to");
      for (let i = 0, had = -1; i < 60 && (await p.field(0)).length !== had; i++) { had = (await p.field(0)).length; await p.tap(await at(async () => (await p.spots(0, 1, unit, WIDE))[0])); }
      await note("all the coins spent", `${await p.says()} | ${await p.page.evaluate(() => [...document.querySelectorAll("#unitGrid .too-dear")].length > 0)}`);
      for (let i = 0; i < 4; i++) await p.key("Control+z");
      await note("four of those undone");
      await leave();
      await p.settled();
      await note("left", `${await p.text("#mapName")} ${await p.seen("#btnBattles")} "${await p.address()}" ${await p.says()}`);
      return told;
    };
    // the sandbox's field before each, to which leaving gives back an empty one, and Undo the men who were there
    const sandbox = async () => { await p.pick(CLUBBER); await p.put(0, 2); };
    await sandbox();
    let there = await p.field();
    const level = await p.page.evaluate(() => {
      const c = window.game.listCampaigns()[0], s = c.scenarios[0];
      (window.game.loadCampaignScenario ?? window.game.startCampaignScenario)(c.id, s.id);
      return { name: s.displayName };
    });
    await p.page.waitForTimeout(400);
    const men = await p.page.evaluate(() => window.game.placedMen()), { map } = await p.state(), coins = +(await p.plate(0)).match(/\/ (\d+)/)[1], unit = await p.page.evaluate(() => document.querySelector("#unitGrid [data-id]").dataset.id);
    const inLevel = await steps(unit, async () => { await p.press("#btnCampaign"); await p.press("#btnLeaveCampaign"); });
    await p.key("Control+z");
    must(same(await p.field(), there), "a level left, Undo has the sandbox's men back", there.join("; "));
    await p.press(".btn-clear:not(.btn-undo)");
    await sandbox();
    there = await p.field();
    const kinds = [...new Set(men.map((m) => m.id))].map((id) => [id, men.filter((m) => m.id === id).map((m) => [m.x, m.z])]);
    await p.paste(`#challenge=${code({ map: map.id, name: level.name, coins, army: 1, kinds })}`);
    must((await p.state()).challenge?.coins === coins && men.every((m) => m.team === 1), `a challenge made of the level ${level.name}`, `${men.length} men on ${map.id}, ${coins} coins, played with ${unit}`);
    const inChallenge = await steps(unit, () => p.press("#btnLeaveChallenge"));
    await p.key("Control+z");
    must(same(await p.field(), there), "a challenge left, Undo has the sandbox's men back", there.join("; "));
    inLevel.forEach(([what, told, field], i) => {
      const [, tells, stand] = inChallenge[i], ok = told === tells && alike(field, stand);
      must(ok, `${what}: as in the level`, ok ? told : `${told} ${field.join("; ")}\n        and here ${tells} ${stand.join("; ")}`);
    });
    await p.close();
  },

  async replay(must) {
    const p = await person(must, "someone", "desk");
    await p.open(`${URL_}#challenge=${code({ name: "Twice", coins: 600, kinds: [[CLUBBER, [[6, -2], [6, 0], [6, 2]]]] })}`);
    await p.dared();
    await p.put(0, 6);
    await p.page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200 });
    const stood = await p.field(0), came = await p.fight();
    const words = async () => { await p.press("#btnResultWords"); const said = await p.handed(); await p.page.waitForTimeout(2300); return said; };
    const first = await words();
    must(came.buttons.includes("Watch highlights") && /MOVBattle/.test(first), "a battle with highlights to watch", `${came.title} ${first}`);
    for (const [what, leave] of [["left by Tab", async () => { await p.page.waitForTimeout(1500); await p.key("Tab"); }], ["seen to their end", async () => {}]]) {
      await p.press("#btnResultHighlights");
      await p.page.waitForFunction(() => document.body.classList.contains("replaying"), undefined, { polling: 50, timeout: 9000 });
      must(!(await p.seen("#resultOverlay")), `the highlights, ${what}`);
      await leave();
      await p.page.waitForFunction(() => !document.body.classList.contains("replaying") && document.getElementById("resultOverlay").classList.contains("visible"), undefined, { polling: 80, timeout: 60000 });
      await p.page.waitForTimeout(1300);
      const now = await p.result();
      must(same(now, came) && (await words()) === first, "...the result is there again as it was, and its words", `${now.title} ${now.buttons.join(", ")}`);
    }
    await p.press(".result-actions .btn", "Challenge them back");
    const board = await p.board();
    must(board.red === "6" && board.blue === money(6 * (await p.price())), "and his army can still be sent back", JSON.stringify(board));
    await p.press("#btnCloseMapPicker");
    must(same(await p.field(), stood), "...each man of it where he had set him down");
    await p.close();
  },

  async midway(must) {
    const p = await person(must, "someone", "desk"), link = (name) => `#challenge=${code({ name, coins: 700, kinds: [[CLUBBER, [[6, -1], [6, 1]]]] })}`;
    const ready = () => p.page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200 });
    /** It stands there as if it had been the first thing to be opened */
    const opened = async (name, what) => {
      const s = await p.state(), on = await p.page.evaluate(() => ["in-battle", "replaying", "result-showing"].filter((c) => document.body.classList.contains(c)).concat(document.getElementById("resultOverlay").classList.contains("visible") ? ["a result"] : []));
      const told = `${s.mode}, ${(await p.field()).length} men, ${await p.plate(0)}${on.length ? `, still ${on.join(", ")}` : ""}`;
      must(s.challenge?.name === name && s.mode === "Placement" && (await p.field()).length === 2 && (await p.plate(0)) === "0 men, 0 / 700" && !on.length && (await p.address()) === link(name) && (await p.seen("#btnLeaveChallenge")) && !(await p.seen("#battleBar")), what, told);
    };
    await p.open(`${URL_}${link("First")}`);
    await p.dared();
    await p.put(0, 6);
    await ready();
    must((await p.fight()).title === "Victory!", "a challenge won");
    await p.paste(link("Second"));
    await opened("Second", "another pasted over its result");
    await p.put(0, 6);
    await ready();
    const { buttons } = await p.fight();
    must(buttons.includes("Watch highlights"), "won too, with highlights to watch");
    await p.press("#btnResultHighlights");
    await p.page.waitForFunction(() => document.body.classList.contains("replaying"), undefined, { polling: 50, timeout: 9000 });
    await p.page.waitForTimeout(1500);
    await p.paste(link("Third"));
    await opened("Third", "another pasted over the highlights");
    await p.put(0, 6);
    await ready();
    await p.start();
    await p.page.waitForFunction(() => JSON.parse(window.render_game_to_text()).mode === "Simulation", undefined, { polling: 50, timeout: 9000 });
    await p.page.waitForTimeout(700);
    await p.key("Space"); // (held still, he is easier to click)
    await p.tap(await p.manAt(0));
    const held = () => p.page.evaluate(() => document.getElementById("manualHud")?.offsetWidth > 0);
    must(await held(), "one of his men taken by hand");
    await p.paste(link("Fourth"));
    must(!(await held()), "let go of again");
    await opened("Fourth", "...as another is pasted over the battle");
    await p.put(0, 6);
    await ready();
    const last = await p.fight(), words = JSON.parse(await p.page.evaluate(() => window.render_game_to_text())).challenge.words;
    must(last.title === "Victory!" && words.startsWith('I beat "Fourth" in MOVBattle'), "and that one is fought like any other", words);
    await p.press("#btnResultLeave");
    must(!(await p.state()).challenge && (await p.address()) === "" && (await p.seen("#btnBattles")) && !(await p.seen("#resultOverlay")), "Sandbox leaves it from its result");

    // the address goes from one to the other, and is the game's own after either
    const battle = `#battle=${code({ version: 1, name: "Two", kinds: [[CLUBBER, [[-6, 0]]], [CLUBBER, [[6, 0]]]], sides: [0, 1] })}`;
    await p.paste(battle);
    must((await p.address()) === battle && (await p.field()).length === 2, "a battle's link");
    await p.battles();
    await p.press(".kept", "The last challenge: Fourth");
    await p.dared();
    await opened("Fourth", "the challenge kept, opened over that");
    await p.press("#btnLeaveChallenge");
    must((await p.address()) === "" && !(await p.state()).challenge, "left, the address is the game's own");
    await p.close();
  },

  async links(must) {
    const p = await person(must, "someone", "desk"), at = (id, side, ...places) => places.map(([x, z]) => `${side} ${id} ${x.toFixed(2)} ${z.toFixed(2)}`);
    // two links of the game as it was before (its own Share button, 24 December 2026)
    const OLD = {
      "#battle=AQ5zYW5kYm94LnRyaWJhbBZDbHViYmVycyBhbmQgYSBtYW1tb3RoAAMOdHJpYmFsLmNsdWJiZXIAABL0gPgA9ID6APSA_AD0gP4A9IAAAPSAAgD0gAQA9IAGAPSACAD3APgA9wD6APcA_AD3AP4A9wAAAPcAAgD3AAQA9wAGAPcACAAUdHJpYmFsLnNwZWFyX3Rocm93ZXIAAAbxAPmA8QD8GvEA_rPxAAFN8QAD5vEABoAOdHJpYmFsLm1hbW1vdGgBAAEMAAAA":
        [...at(CLUBBER, "red", ...[-11.5, -9].flatMap((x) => [-8, -6, -4, -2, 0, 2, 4, 6, 8].map((z) => [x, z]))), ...at("tribal.spear_thrower", "red", ...[-6.5, -3.9, -1.3, 1.3, 3.9, 6.5].map((z) => [-15, z])), ...at("tribal.mammoth", "blue", [12, 0])],
      "#battle=ARNtYXAuYW5jaWVudF9zYW5kYm94DVpldXMgaXMgYW5ncnkABA9hbmNpZW50LmhvcGxpdGUAAAjjgPkA44D7AOOA_QDjgP8A44ABAOOAAwDjgAUA44AHAAxhbmNpZW50LnpldXMAAAHgAAAAEHZpa2luZy5iZXJzZXJrZXIBAAUcgPoAHID9AByAAAAcgAMAHIAGAAt2aWtpbmcuamFybAEAASAAAAA":
        [...at("ancient.hoplite", "red", ...[-7, -5, -3, -1, 1, 3, 5, 7].map((z) => [-28.5, z])), ...at("ancient.zeus", "red", [-32, 0]), ...at("viking.berserker", "blue", ...[-6, -3, 0, 3, 6].map((z) => [28.5, z])), ...at("viking.jarl", "blue", [32, 0])],
    };
    let first = true;
    for (const [hash, men] of Object.entries(OLD)) {
      if (first) await p.open(`${URL_}${hash}`);
      else await p.paste(hash);
      await p.page.waitForTimeout(300);
      must(same(await p.field(), men.sort()) && !(await p.state()).challenge && (await p.address()) === hash, `an old link to a battle ${first ? "opens the game on it" : "pasted over the address lays it out"}`, `${(await p.field()).length} men; ${await p.says()}`);
      first = false;
    }
    const grid = (n, x0 = 5) => Array.from({ length: n }, (_, i) => [x0 + (i % 10), -7 + Math.floor(i / 10)]), hidden = await p.page.evaluate(() => window.game.listUnitDefinitions().find((u) => u.hidden)?.id ?? "");
    const prices = await p.page.evaluate(() => window.game.listUnitDefinitions().filter((u) => !u.hidden).map((u) => u.cost));
    const least = Math.min(...prices), most = Math.max(...prices) * 100;
    /** What a link that can be opened comes to: so many men, so many coins, and what is said of it */
    const opens = async (what, it, men, coins, says) => {
      await p.paste(`#challenge=${code(it)}`);
      const { challenge } = await p.state(), field = await p.field(), said = await p.said();
      must(challenge?.coins === coins && field.length === men && said === says, what, `${field.length} men, ${challenge ? `${challenge.coins} coins` : "no challenge"}${said ? `: ${said}` : ""}`);
      return challenge;
    };
    await opens("no coins at all: as many as buy the cheapest", { coins: 0 }, 1, least, "");
    await opens("four thousand million coins: as many as can be of use", { coins: 4294967295 }, 1, most, "");
    await opens("150 men: a side's hundred of them", { kinds: [[CLUBBER, grid(150)]] }, 100, 1000, "50 of its units could not be set down here.");
    await opens("a unit there is not among them", { kinds: [["tribal.nobody", grid(3)], [CLUBBER, [[8, 2], [8, 4]]]] }, 2, 1000, "3 of its units could not be set down here.");
    must(Boolean(hidden), "there is a unit the game keeps for itself", hidden);
    await opens("one the game keeps for itself among them", { kinds: [[hidden, grid(2)], [CLUBBER, [[8, 2]]]] }, 1, 1000, "2 of its units could not be set down here.");
    await opens("some of them at sea, some on the other half", { kinds: [[CLUBBER, [[100, 0], [-8, 0], [8, 0], [-127, 127]]]] }, 1, 1000, "3 of its units could not be set down here.");
    await opens("an army of red's", { army: 0, kinds: [[CLUBBER, [[-8, 0], [-8, 2]]]] }, 2, 1000, "");
    must((await p.plate(1)) === "0 men, 0 / 1000", "...so that blue has the coins", await p.plate(1));
    const long = await opens("a name that is a piece of a page", { name: `<img src=x onerror="window.__hit=1">${"x".repeat(80)}` }, 1, 1000, "");
    must(long?.name.length === 40 && (await p.page.evaluate(() => !document.querySelector("#campaignStatus img") && window.__hit === undefined)), "...is only its letters, and no more than forty", await p.text("#campaignStatus"));
    const good = await p.field();
    await p.page.reload({ waitUntil: "load" });
    await p.begin();
    await p.dared();
    must(same(await p.field(), good), "the page opened anew has the challenge again");

    // whatever cannot be read is refused in words, the address is the game's own again, and what stood there stands there still
    const NO = "That link holds no challenge this game knows.", bytes = (...b) => Buffer.from(b).toString("base64url");
    await p.press("#btnLeaveChallenge");
    await p.put(0, 1);
    const stood = await p.field();
    for (const [what, hash, says = NO] of [
      ["nonsense", "#challenge=%%%not-a-text***"], ["nothing", "#challenge="], ["a battle's text", `#challenge=${code({ version: 1 })}`], ["a map there is not", `#challenge=${code({ map: "map.atlantis" })}`],
      ["a map no one can choose", `#challenge=${code({ map: "campaign.adventure" })}`], ["a side there is not", `#challenge=${code({ army: 7 })}`], ["no one to beat", `#challenge=${code({ kinds: [] })}`],
      ["no one the game knows", `#challenge=${code({ kinds: [["tribal.nobody", grid(4)]] })}`], ["a text cut short", `#challenge=${code({}).slice(0, -6)}`], ["65,535 kinds of no one", `#challenge=${bytes(2, 14, ...Buffer.from("sandbox.tribal"), 0, 0, 0, 3, 232, 1, 255, 255)}`],
      ["a name that is no text", `#challenge=${bytes(2, 14, ...Buffer.from("sandbox.tribal"), 2, 255, 254, 0, 0, 3, 232, 1, 0, 0)}`], ["a challenge's text for a battle", `#battle=${code({})}`, "That link holds no battle this game knows."],
    ]) {
      await p.paste(hash);
      must((await p.said()) === says && (await p.address()) === "" && !(await p.state()).challenge && same(await p.field(), stood), `${what}: refused, and the field left as it is`, `${await p.said()} ${(await p.field()).length} men`);
    }
    await p.paste(`#challenge=${code({ kinds: [[CLUBBER, [[100, 0], [110, 5]]]] })}`);
    must((await p.said()) === NO && (await p.address()) === "" && !(await p.state()).challenge && (await p.seen("#btnBattles")), "all of them at sea: refused", await p.said());
    // (one kept from before its map was changed under it)
    await p.page.evaluate((code) => localStorage.setItem("movbattle.battles", JSON.stringify({ kept: [], last: null, challenge: { id: 0, at: Date.now(), code, own: false } })), code({ name: "Adrift", kinds: [[CLUBBER, [[100, 0]]]] }));
    await p.battles();
    await p.page.evaluate(() => { window.__said = ""; });
    await p.press(".kept", "The last challenge: Adrift");
    must((await p.said()) === NO && (await p.address()) === "" && !(await p.state()).challenge && (await p.seen("#btnBattles")), "and so is one kept that has no ground left to stand on", await p.said());
    await p.put(0, 1);

    // from one thing to another by a link
    const one = `#challenge=${code({ name: "One", kinds: [[CLUBBER, [[8, 0], [8, 2]]]] })}`, [battle, men] = Object.entries(OLD)[0];
    await p.page.evaluate(() => { const c = window.game.listCampaigns()[0]; (window.game.loadCampaignScenario ?? window.game.startCampaignScenario)(c.id, c.scenarios[0].id); });
    await p.paste(one);
    let s = await p.state();
    must(s.challenge?.name === "One" && !s.campaign && (await p.field()).length === 2 && s.map.id === "sandbox.tribal", "a challenge pasted over a level");
    await p.put(0, 1);
    await p.start();
    await p.page.waitForTimeout(500);
    await p.paste(`#challenge=${code({ name: "Two", coins: 500 })}`);
    s = await p.state();
    must(s.challenge?.name === "Two" && (await p.field()).length === 1 && (await p.plate(0)) === "0 men, 0 / 500" && !(await p.page.evaluate(() => document.body.classList.contains("in-battle"))), "another over a battle that is being fought");
    await p.paste(battle);
    must(!(await p.state()).challenge && same(await p.field(), [...men].sort()) && (await p.address()) === battle && (await p.seen("#btnBattles")), "a battle over a challenge");
    await p.paste(one);
    await p.page.evaluate(() => { const c = window.game.listCampaigns()[0]; (window.game.loadCampaignScenario ?? window.game.startCampaignScenario)(c.id, c.scenarios[0].id); });
    await p.page.waitForTimeout(300);
    s = await p.state();
    must(!s.challenge && s.campaign && (await p.address()) === "" && (await p.seen("#btnUnlimited")) && !(await p.seen("#btnLeaveChallenge")), "a level begun from a challenge");
    await p.close();
  },
};

const wanted = args.length ? [...args] : Object.keys(PARTS), t0 = Date.now();
const play = async (part) => {
  const lines = [], must = (ok, what, more = "") => { if (!ok) failed++; lines.push(`  ${ok ? "ok  " : "FAIL"} ${what}${more ? `   ${more}` : ""}`); };
  try { await PARTS[part](must); } catch (e) { must(false, `the part broke off: ${e.message.split("\n").slice(0, 6).join(" ")}`); }
  console.log([`${part} (done after ${((Date.now() - t0) / 1000).toFixed(0)} s)`, ...lines].join("\n"));
};
await Promise.all([0, 1, 2, 3].map(async () => { for (let part = wanted.shift(); part; part = wanted.shift()) await play(part); }));
await browser.close();
console.log(failed ? `${failed} FAILED` : "all is well");
process.exit(failed ? 1 : 0);
