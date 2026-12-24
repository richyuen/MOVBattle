// The pictures the page is known by outside itself: a phone's home screen and older browsers' tabs (web/public/icon-*.png, all from icon.svg, which newer ones show as
// it is), and the one that goes with a link to the game (link.jpg: the title as its letters stand, before the shot). Re-run it after changing icon.svg, the title or
// the default map's look.
//   node loop/scripts/page-pictures.mjs [--url <game url>] [--only icons|link]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { designServer } from "./lib/designServer.mjs";
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(here, "..", "..", "web", "public");
const { chromium } = createRequire(path.join(here, "package.json"))("playwright");
const opt = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
/** The link's picture, as wide for its height as the sites that show one ask; and how long after the cover has gone all the letters stand, ms */
const LINK = { width: 1200, height: 630, quality: 84 }, STAND = 2150;

const only = opt("--only"), chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-gl=angle", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--force-device-scale-factor=1"] });
const keep = (name, data) => { fs.writeFileSync(path.join(out, name), data); console.log(name, (data.length / 1024).toFixed(1), "KB"); };
try {
  if (only !== "link") {
    const icon = fs.readFileSync(path.join(out, "icon.svg"), "utf8");
    // (a phone cuts the picture to its own shape: the ground then goes to the edges, and the men stand well inside them)
    const full = icon.replace(/<g id="ground">.*?<\/g>/s, `<rect width="64" height="64" fill="#7cc142"/><path d="M0 44h64v20H0z" fill="#4e8f27"/>`).replace(`<g id="men">`, `<g id="men" transform="translate(6.4 6.4) scale(.8)">`);
    if (full.includes("#3a1d0a")) throw new Error("icon.svg no longer has its ground in <g id=\"ground\">");
    for (const [name, svg, size] of [["icon-180.png", full, 180], ["icon-192.png", icon, 192], ["icon-512.png", icon, 512], ["icon-512-full.png", full, 512]]) {
      const page = await browser.newPage({ viewport: { width: size, height: size } });
      await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
      keep(name, await page.screenshot({ omitBackground: true }));
      await page.close();
    }
  }
  if (only !== "icons") {
    const server = await designServer(opt("--url"));
    try {
      const page = await browser.newPage({ viewport: { width: LINK.width, height: LINK.height } });
      await page.goto(`${server.url}?picture=full`, { waitUntil: "commit" });
      await page.waitForFunction(() => document.body?.classList.contains("title-showing") && document.getElementById("titleIntro")?.classList.contains("lift"), undefined, { polling: 20, timeout: 60000 });
      await page.waitForTimeout(STAND);
      keep("link.jpg", await page.screenshot({ type: "jpeg", quality: LINK.quality }));
    } finally { server.close(); }
  }
} finally { await browser.close(); }
