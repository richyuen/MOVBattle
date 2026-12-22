// The interface's timber (web/src/ui/woodPaint.ts), painted once and kept as pictures for the stylesheet (web/src/ui/skin.css).
// Re-run it after changing the boards there.   node loop/scripts/ui-woods.mjs [--url <game url>]  -> web/public/ui/<board>.jpg
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { designServer } from "./lib/designServer.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, "package.json"))("playwright");
const i = process.argv.indexOf("--url");
const server = await designServer(i > 0 ? process.argv[i + 1] : undefined), chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(chromePath) ? chromePath : undefined, args: ["--use-angle=d3d11", "--enable-gpu"] });
const page = await browser.newPage();
// a page of the server's with nothing of the game on it, so that only the painter runs
await page.route("**/blank.html", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>woods</title>" }));
await page.goto(new URL("blank.html", server.url).href);
const boards = await page.evaluate(async (src) => (await import(src)).paintWoods(), new URL("src/ui/woodPaint.ts", server.url).href);
const out = path.resolve(here, "..", "..", "web", "public", "ui");
fs.mkdirSync(out, { recursive: true });
for (const b of boards) { const data = Buffer.from(b.image.split(",")[1], "base64"); fs.writeFileSync(path.join(out, `${b.name}.jpg`), data); console.log(`${b.name}.jpg`, (data.length / 1024).toFixed(0), "KB"); }
await browser.close();
server.close();
