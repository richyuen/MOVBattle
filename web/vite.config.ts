import { defineConfig } from "vite";

export default defineConfig({
  base: "/MOVBattle/",
  // The battle's worker (mirror/battleWorker.ts) loads the game with a dynamic import, which needs module workers
  worker: { format: "es" },
});
