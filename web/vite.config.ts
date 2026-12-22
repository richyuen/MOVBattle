import { defineConfig } from "vite";

export default defineConfig({
  base: "/MOVBattle/",
  // The battle's worker (mirror/battleWorker.ts) loads the game with a dynamic import, which needs module workers
  worker: { format: "es" },
  // The still the page opens on (index.html #titleIntro) goes into the page itself whatever its size, so that it is there at the first paint
  build: { assetsInlineLimit: (file) => (file.endsWith("opening.webp") ? true : undefined) },
});
