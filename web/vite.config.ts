import { defineConfig } from "vite";

/** Where the game is published. Only the picture that goes with a link needs it: whoever shows that reads the page from outside, and takes no address but a whole one */
const SITE = "http://richardyuen.com/MOVBattle/";

export default defineConfig({
  base: "/MOVBattle/",
  plugins: [{ name: "site", transformIndexHtml: (html) => html.replaceAll("__SITE__", SITE) }],
  // The battle's worker (mirror/battleWorker.ts) loads the game with a dynamic import, which needs module workers
  worker: { format: "es" },
  // The still the page opens on (index.html #titleIntro) goes into the page itself whatever its size, so that it is there at the first paint
  build: { assetsInlineLimit: (file) => (file.endsWith("opening.webp") ? true : undefined) },
});
