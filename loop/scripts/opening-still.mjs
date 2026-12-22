// The still the page opens on (web/index.html #titleIntro) until the set can be drawn: the title's own first frame (web/src/render/title.ts), the lawn
// before a letter has fallen on it, taken with the lens out of focus so that the live picture comes into focus over it. It goes into the page itself,
// so it is kept small. Re-run it after changing the default map's look, the title's framing or the light.
//   node loop/scripts/opening-still.mjs [--url <game url>] [--keep <file.png>]   -> web/src/ui/opening.webp
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { designServer } from "./lib/designServer.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, "package.json"))("playwright");
const opt = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
/** The window it is taken in, as wide for its height as title.ts STILL_ASPECT; what is kept of it (at half this its edges went up in steps on a big screen,
 *  for 6 KB less); and the lens's blur, a disc so many pixels of the window across */
const WIDE = 1880, HIGH = 800, KEPT = { w: 940, h: 400 }, DISC = 52, QUALITY = 0.88;

const server = await designServer(opt("--url")), chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-gl=angle", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--force-device-scale-factor=1"] });
try {
  const page = await browser.newPage({ viewport: { width: WIDE, height: HIGH } });
  await page.goto(`${server.url}?picture=full`, { waitUntil: "commit" });
  await page.addStyleTag({ content: "#titleIntro { visibility: hidden !important }" });
  // held at its first frame: the page is told the card still has shaders to build
  await page.waitForFunction(() => {
    const engine = window.__scene?.getEngine();
    if (!engine) return false;
    if (!engine.__ready) { engine.__ready = engine.areAllEffectsReady.bind(engine); engine.areAllEffectsReady = () => false; }
    return engine.__ready() && document.body.classList.contains("title-showing"); // (the scene asks the engine, so it can no longer be asked itself)
  }, undefined, { polling: 50, timeout: 30000 });
  await page.waitForTimeout(2500);
  const shot = await page.screenshot({ type: "png" });
  if (opt("--keep")) fs.writeFileSync(opt("--keep"), shot);
  await page.goto("about:blank");
  const still = await page.evaluate(async ({ src, kept, disc, quality }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement("canvas"), px = canvas.getContext("2d");
    canvas.width = img.width; canvas.height = img.height;
    px.drawImage(img, 0, 0);
    const from = px.getImageData(0, 0, img.width, img.height).data, W = img.width / 2, H = img.height / 2;
    // light itself, at half the size; what is brightest was brighter still before the picture was graded, and so spreads into discs
    const light = new Float32Array(W * H * 3), out = new Float32Array(kept.w * kept.h * 3), linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), OVER = 1.12;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
      let s = 0;
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += linear(from[((y * 2 + j) * W * 2 + x * 2 + i) * 4 + c] / 255);
      light[(y * W + x) * 3 + c] = s / 4 / (OVER - s / 4);
    }
    const r = disc / 4, spots = [];
    for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r) spots.push([i, j]);
    const clamp = (v, most) => Math.min(most, Math.max(0, v));
    for (let y = 0; y < kept.h; y++) for (let x = 0; x < kept.w; x++) {
      const cx = ((x + 0.5) * W) / kept.w - 0.5, cy = ((y + 0.5) * H) / kept.h - 0.5, sum = [0, 0, 0];
      for (const [i, j] of spots) { const k = (clamp(Math.round(cy + j), H - 1) * W + clamp(Math.round(cx + i), W - 1)) * 3; for (let c = 0; c < 3; c++) sum[c] += light[k + c]; }
      for (let c = 0; c < 3; c++) out[(y * kept.w + x) * 3 + c] = sum[c] / spots.length;
    }
    canvas.width = kept.w; canvas.height = kept.h;
    const image = px.createImageData(kept.w, kept.h);
    for (let k = 0; k < kept.w * kept.h; k++) {
      for (let c = 0; c < 3; c++) { const v = out[k * 3 + c], l = (OVER * v) / (1 + v); image.data[k * 4 + c] = Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055)); }
      image.data[k * 4 + 3] = 255;
    }
    px.putImageData(image, 0, 0);
    return canvas.toDataURL("image/webp", quality);
  }, { src: `data:image/png;base64,${shot.toString("base64")}`, kept: KEPT, disc: DISC, quality: QUALITY });
  const data = Buffer.from(still.split(",")[1], "base64"), out = path.resolve(here, "..", "..", "web", "src", "ui", "opening.webp");
  fs.writeFileSync(out, data);
  console.log("opening.webp", (data.length / 1024).toFixed(1), "KB");
} finally { await browser.close(); server.close(); }
