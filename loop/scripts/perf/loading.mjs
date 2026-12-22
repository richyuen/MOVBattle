// How long a player waits, on this machine's own graphics card, each round in a browser started afresh (its shader cache empty, as on a first visit):
//   the opening     from asking for the page to the cover lifting off the title; then the page again in the same browser
//   the levels      pressing Levels at once after the title, and three seconds after it: how long the press holds the page, and when the land is there
//   a level         a real click on a campaign's first stage: the cover's coming, and its lifting off the live field
//   node loop/scripts/perf/loading.mjs [rounds] [campaign name]      (about 20 s a round; run nothing else on the card meanwhile)
//     URL=... a running build; else SNAP=1 builds one (../physics-soft/server.mjs). The dev server's times mean little: it sends hundreds of files
// The covers are for people only (main.ts changeSet), so the browser is started without the mark that says a script drives it.
import { createRequire } from "node:module";
import { gameServer } from "../physics-soft/server.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const rounds = +(process.argv[2] ?? 2), campaign = process.argv[3] ?? "Pirate";
const { url, close } = await gameServer();
const got = { "opening, first visit": [], "opening, again": [], "levels at once: page held": [], "levels at once: land there": [], "levels after 3 s: page held": [], "levels after 3 s: land there": [], [`${campaign}: cover up`]: [], [`${campaign}: cover off`]: [] };
const note = (what, ms) => got[what].push(Math.round(ms));

async function open(context) {
  const page = await context.newPage();
  page.setDefaultTimeout(40000);
  page.on("pageerror", (e) => console.log("PAGE ERROR", e.message.slice(0, 200)));
  // the very moment a cover comes or lifts, by the page's own clock: a wait from outside looks only now and then
  await page.addInitScript(() => {
    window.__at = {};
    const mark = (k) => { window.__at[k] ??= performance.now(); };
    new MutationObserver(() => {
      if (document.querySelector("#titleIntro.lift")) mark("lift");
      const cover = document.querySelector(".set-cover");
      if (cover) mark("cover");
      if (cover?.classList.contains("lift")) mark("off");
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  });
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => window.__at?.lift);
  return page;
}
const lift = (page) => page.evaluate(() => window.__at.lift);
async function pastTitle(page) {
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !document.getElementById("titleIntro"));
}
const press = (page) => page.evaluate(() => new Promise((done) => {
  const t0 = performance.now(), map = document.querySelector(".campaign-map");
  document.getElementById("btnCampaign").click();
  requestAnimationFrame(() => {
    const held = performance.now() - t0, look = () => (map.classList.contains("carving") ? requestAnimationFrame(look) : done([held, performance.now() - t0]));
    look();
  });
}));

try {
  for (let k = 0; k < rounds; k++) {
    const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
      args: [...(process.env.GL ?? "--use-gl=angle --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist").split(" "), "--disable-blink-features=AutomationControlled"] });
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    const first = await open(context);
    note("opening, first visit", await lift(first));
    await pastTitle(first);
    const [held, there] = await press(first);
    note("levels at once: page held", held); note("levels at once: land there", there);
    await first.close();
    const page = await open(context);
    note("opening, again", await lift(page));
    await pastTitle(page);
    await page.waitForTimeout(3000);
    const [held3, there3] = await press(page);
    note("levels after 3 s: page held", held3); note("levels after 3 s: land there", there3);
    await page.locator(".campaign-item", { hasText: campaign }).first().click();
    await page.waitForTimeout(400);
    await page.evaluate(() => window.addEventListener("click", () => { window.__at.click = performance.now(); }, { capture: true, once: true }));
    await page.locator(".campaign-scenario-item").first().click();
    await page.waitForFunction(() => window.__at.off);
    const at = await page.evaluate(() => window.__at);
    note(`${campaign}: cover up`, at.cover - at.click); note(`${campaign}: cover off`, at.off - at.click);
    await browser.close();
  }
  for (const [what, ms] of Object.entries(got)) console.log(`${what.padEnd(30)} ${ms.map((m) => String(m).padStart(5)).join(" ")} ms`);
} finally { close(); }
process.exit(0);
