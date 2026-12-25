// The tabs along the top of the window (.hud-topbar in web/index.html, web/src/ui/skin.css): at every width each of them whole, in the window, clear of the rest, and
// doing its own work when it is pressed. Run it after adding a tab, or changing what one says or how wide it is.
//   node loop/scripts/probes/tabs-check.mjs [part ...]      URL=... a running build, else the dev server
// Parts, played side by side (about a minute for all of them):
//   widths   the bar laid out at every width from 320 to 1600 px, in a tall window and in one as low as a phone held sideways
//   mouse    every tab pressed by a real click at the sizes of phones, tablets and small windows
//   finger   the same by a finger's tap
//   plain    both of the plain look (?ui=plain): every width, and the clicks
// Each in the sandbox (on the map with the longest name), in a level and in a challenge.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const parts = process.argv.length > 2 ? process.argv.slice(2) : ["widths", "mouse", "finger", "plain"], URL_ = process.env.URL ?? "http://localhost:5173/MOVBattle/";
const SIZES = [[320, 568], [344, 882], [360, 740], [390, 844], [480, 854], [500, 700], [600, 960], [700, 1000], [744, 1133], [768, 1024], [810, 1080], [820, 1180], [834, 1194], [900, 1200], [960, 720], [1024, 768], [1180, 820], [1280, 720], [568, 320], [844, 390], [932, 430]];
/** Twelve clubbers and spear throwers of blue's on Tribal Hills, to beat with 2,500 coins */
const DARE = "#challenge=Ag5zYW5kYm94LnRyaWJhbBBDbHVicyBhbmQgc3BlYXJzAAAJxAEAAg50cmliYWwuY2x1YmJlcgAICAD5AAgA-wAIAP0ACAD_AAgAAQAIAAMACAAFAAgABwAUdHJpYmFsLnNwZWFyX3Rocm93ZXIABAwA-gAMAP4ADAACAAwABgA";
const NAMES = { btnUndo: "Undo", btnCampaign: "Levels", btnBattles: "Battles", btnHealthBars: "HP Bars", btnSettings: "Settings", btnUnlimited: "Unlimited", btnLeaveChallenge: "Leave", mapName: "the map's name" }, named = (id) => NAMES[id] ?? id;
/** What is up there at any width (the rest gives way as the window narrows, and is then had elsewhere) */
const ALWAYS = { "the sandbox": ["mapName", "Clear", "Start", "btnCampaign", "btnSettings"], "a level": ["btnUnlimited", "Clear", "Start", "btnCampaign", "btnSettings"], "a challenge": ["btnLeaveChallenge", "Clear", "Start", "btnCampaign", "btnSettings"] };
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
let failed = 0;

/** The game, past its title. Only its boards are asked about: the field under them is drawn as cheaply as can be, and its battles are kept on the page */
async function open(must, { plain = false, touch = false } = {}) {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 1100 }, ...(touch ? { isMobile: true, hasTouch: true } : {}) })).newPage();
  page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => must(false, `page error: ${e.message.slice(0, 200)}`));
  await page.addInitScript(() => {
    // (the lettering is cut on the page, and a page laid out in a frame needs it too)
    const own = window.FontFace; window.__faces = []; window.FontFace = function (...a) { window.__faces.push(a); return new own(...a); };
    const up = (id) => document.getElementById(id).classList.contains("visible"), lit = (id) => document.getElementById(id).getAttribute("aria-pressed") === "true", on = (id) => /On$/.test(document.getElementById(id).textContent);
    window.__sees = () => ({ maps: up("mapOverlay") && lit("signMaps"), battles: up("mapOverlay") && lit("signBattles"), levels: up("campaignOverlay"), settings: up("settingsPanel"), bars: on("btnHealthBars"), unlimited: on("btnUnlimited"), men: window.game.placedMen().length, begun: JSON.parse(window.render_game_to_text()).mode !== "Placement", dared: !document.getElementById("btnLeaveChallenge").hidden });
    window.__put = (both) => { window.game.spawnUnit("tribal.clubber", 0, { x: -8, z: 0 }); if (both) window.game.spawnUnit("tribal.clubber", 1, { x: 8, z: 0 }); };
  });
  await page.goto(`${URL_}?mapart=none&polish=0&dpr=0.5&mirror=0${plain ? "&ui=plain" : ""}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100, timeout: 120000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); await document.fonts.ready; });
  return page;
}

const STATES = {
  "the sandbox": (page) => page.evaluate(() => {
    const e = document.getElementById("mapName"), wide = window.game.listSandboxMaps().map((m) => { e.textContent = m.title; return [e.getBoundingClientRect().width, m.id]; }).sort((a, b) => b[0] - a[0]);
    window.game.loadMapForCapture(wide[0][1]);
    window.__put(true);
  }),
  "a level": (page) => page.evaluate(() => { const c = window.game.listCampaigns()[0]; window.game.loadCampaignScenario(c.id, c.scenarios[0].id); window.__put(); }),
  "a challenge": async (page) => {
    await page.evaluate((dare) => { location.hash = dare; }, DARE);
    await page.waitForFunction(() => window.__sees().dared && window.__sees().men > 1, undefined, { polling: 30 });
    await page.evaluate(() => window.__put());
  },
};

/** The page as it stands laid out in a frame at each of those sizes: every tab's box, and how much of its label and of the tab itself is there to be pressed */
const layOut = (page, sizes) => page.evaluate(async (sizes) => {
  const from = document.documentElement.cloneNode(true), frame = document.createElement("iframe");
  for (const e of from.querySelectorAll("script, canvas, link[rel=modulepreload], link[rel=manifest]")) e.remove();
  frame.style.cssText = "position:fixed;left:0;top:0;border:0;z-index:99999";
  await new Promise((done) => { frame.onload = done; frame.srcdoc = `<!DOCTYPE html>${from.outerHTML}`; document.body.append(frame); });
  const d = frame.contentDocument, w = frame.contentWindow, still = d.createElement("style"), out = [];
  still.textContent = "*{transition:none!important;animation:none!important}";
  d.head.append(still);
  for (const [name, data, how] of window.__faces) d.fonts.add(await new w.FontFace(name, data, how).load());
  for (const [width, height] of sizes) {
    frame.style.width = `${width}px`; frame.style.height = `${height}px`;
    const start = d.querySelector(".hud-topbar .btn-start").getBoundingClientRect();
    out.push([width, [...d.querySelectorAll(".hud-topbar button")].filter((b) => b.offsetWidth && w.getComputedStyle(b).visibility !== "hidden").map((b) => {
      const r = b.getBoundingClientRect(), label = d.createRange(), wing = b.matches(".btn-clear");
      label.selectNodeContents(b);
      // (of what is in the window: the signs hang from above its edge)
      const share = (left, right, box) => { const top = Math.max(0, box.top); let hit = 0; for (let i = 0; i < 80; i++) hit += d.elementFromPoint(left + (((i % 16) + 0.5) / 16) * (right - left), top + ((Math.floor(i / 16) + 0.5) / 5) * (box.bottom - top)) === b; return hit / 80; };
      const text = label.getBoundingClientRect();
      // (Clear and Undo hang out from behind Start)
      return { id: b.id || b.textContent.trim(), wing, left: r.left, right: r.right, top: r.top, bottom: r.bottom, read: share(text.left, text.right, text), press: wing && !b.id ? share(r.left, start.left, r) : wing ? share(start.right, r.right, r) : share(r.left, r.right, r) };
    })]);
  }
  frame.remove();
  return out;
}, sizes);

async function widths(must, plain = false) {
  const page = await open(must, { plain });
  for (const [state, set] of Object.entries(STATES)) {
    await set(page);
    for (const height of [1100, 430]) {
      const wrong = new Map(), from = new Map(); let least = [Infinity];
      const note = (what, width, by) => { const was = wrong.get(what); wrong.set(what, was ? [was[0], width, Math.max(was[2], by)] : [width, width, by]); };
      for (const [width, tabs] of await layOut(page, Array.from({ length: 641 }, (_, i) => [320 + 2 * i, height]))) {
        for (const id of ALWAYS[state]) if (!tabs.some((t) => t.id === id)) note(`${named(id)} not there, of 1`, width, 1);
        tabs.forEach((a, i) => {
          if (!from.has(a.id)) from.set(a.id, width);
          if (a.left < -0.5 || a.right > width + 0.5) note(`${named(a.id)} out of the window, px`, width, Math.max(-a.left, a.right - width));
          // (the plain look's tabs are cut on a slant, which takes 7 px of one's width and may touch a corner of its label; Start is round)
          if (a.read < 0.97) note(`${named(a.id)}: its label covered, %`, width, 100 * (1 - a.read));
          if (a.press < (a.id === "Start" ? 0.75 : 0.94 - 7 / (a.right - a.left))) note(`${named(a.id)}: covered, %`, width, 100 * (1 - a.press));
          for (const b of tabs.slice(i + 1)) {
            if ((a.wing || a.id === "Start") && (b.wing || b.id === "Start")) continue;
            const over = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            if (-over < least[0]) least = [-over, width, named(a.id), named(b.id)];
            if (over > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) note(`${named(a.id)} and ${named(b.id)} over one another, px`, width, over);
          }
        });
      }
      const late = [...from].filter(([, width]) => width > 320).map(([id, width]) => `${named(id)} from ${width}`).join(", ");
      must(!wrong.size, `${state}, ${height} px high: every tab whole and clear of the rest at every width`, wrong.size ? [...wrong].map(([what, [a, b, by]]) => `${what}: ${Math.round(by)} between ${a} and ${b}`).join("; ") : `closest ${least[0].toFixed(1)} px, ${least[2]} and ${least[3]} at ${least[1]}${late ? `; ${late}` : ""}`);
    }
  }
  await page.close();
}

async function presses(must, how) {
  const page = await open(must, how), put = (both) => page.evaluate((both) => window.__put(both), both);
  /** One of the game's, seen to be so */
  const comes = (key, want) => page.waitForFunction(([key, want]) => window.__sees()[key] === want, [key, want], { polling: "raf", timeout: 3000 }).then(() => true, () => false);
  let pressed = 0;
  for (const [state, set] of Object.entries(STATES)) {
    await set(page);
    const wrong = [];
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      /** A press on the middle of a tab's label; whatever lies over it takes it */
      const press = async (id) => {
        const at = await page.evaluate((id) => { const b = [...document.querySelectorAll(".hud-topbar button")].find((e) => (e.id || e.textContent.trim()) === id), r = document.createRange(); r.selectNodeContents(b); const q = r.getBoundingClientRect(); return [(q.left + q.right) / 2, (q.top + q.bottom) / 2]; }, id);
        await (how.touch ? page.touchscreen.tap(...at) : page.mouse.click(...at));
        pressed++;
      };
      const does = async (id, key, want) => {
        await press(id);
        if (await comes(key, want)) return;
        const { told, all } = await page.evaluate(() => { const g = window.game, told = JSON.stringify(window.__sees()); g.stopBattle(); g.closeMapPicker(); g.closeCampaignPicker(); g.setHealthBarsShown(false); return { told, all: window.__sees() }; });
        wrong.push(`${width}x${height}: ${named(id)} pressed, and not ${key} ${want}: ${told}`);
        if (all.settings) await page.keyboard.press("Escape");
        await set(page);
      };
      const tabs = await page.evaluate(() => [...document.querySelectorAll(".hud-topbar button")].filter((b) => b.offsetWidth && getComputedStyle(b).visibility !== "hidden").map((b) => b.id || b.textContent.trim()));
      const men = await page.evaluate(() => window.__sees().men), mine = state === "the sandbox" ? 2 : 1;
      for (const id of tabs) {
        if (id === "mapName") { await does(id, "maps", true); await page.evaluate(() => window.game.closeMapPicker()); await comes("maps", false); }
        else if (id === "btnBattles") { await does(id, "battles", true); await page.evaluate(() => window.game.closeMapPicker()); await comes("battles", false); }
        else if (id === "btnCampaign") { await does(id, "levels", true); await page.evaluate(() => window.game.closeCampaignPicker()); await comes("levels", false); }
        else if (id === "btnSettings") { await does(id, "settings", true); await does(id, "settings", false); }
        else if (id === "btnHealthBars") { await does(id, "bars", true); await does(id, "bars", false); }
        // (put off again it begins the level anew, with no man of the player's in it)
        else if (id === "btnUnlimited") { await does(id, "unlimited", true); await does(id, "unlimited", false); await put(); await comes("men", men); }
        else if (id === "Clear") {
          await does(id, "men", men - mine);
          if (tabs.includes("btnUndo")) await does("btnUndo", "men", men);
          else { await put(mine > 1); await comes("men", men); }
        }
        // (called off again before the first blow)
        else if (id === "Start") { await does(id, "begun", true); await page.evaluate(() => window.game.stopBattle()); await comes("begun", false); }
        else if (id !== "btnUndo" && id !== "btnLeaveChallenge") wrong.push(`${id}: a tab this check knows nothing of`);
      }
      if (tabs.includes("btnLeaveChallenge")) { await does("btnLeaveChallenge", "dared", false); await set(page); }
    }
    must(!wrong.length, `${state}: every tab does its own work at ${SIZES.length} sizes`, wrong.length ? `${wrong.length} did not: ${wrong.slice(0, 4).join("; ")}` : "");
  }
  must(pressed > 300, `${pressed} ${how.touch ? "taps" : "clicks"}`);
  await page.close();
}

const PLAY = {
  widths: [(must) => widths(must)],
  mouse: [(must) => presses(must, {})],
  finger: [(must) => presses(must, { touch: true })],
  plain: [(must) => widths(must, true), (must) => presses(must, { plain: true })],
};
const t0 = Date.now();
await Promise.all(parts.flatMap((part) => (PLAY[part] ?? [(must) => must(false, "no such part")]).map(async (play) => {
  const lines = [], must = (ok, what, more = "") => { if (!ok) failed++; lines.push(`  ${ok ? "ok  " : "FAIL"} ${what}${more ? `   ${more}` : ""}`); };
  await play(must).catch((e) => must(false, "it broke off", e.message.slice(0, 400)));
  console.log(`${part} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${lines.join("\n")}`);
})));
await browser.close();
console.log(failed ? `${failed} FAILED` : "all as it should be");
process.exit(failed ? 1 : 0);
