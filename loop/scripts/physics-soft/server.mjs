// The game server these scripts render from: SNAP=1 builds web/ as it is now and serves that on a port of its own (so the source can be
// edited while a long check runs, and two checks never see different code; SNAP=plain leaves the build unminified, for a profile's
// function names); otherwise the dev server on 5173, or URL=...
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn, execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export async function gameServer() {
  if (process.env.URL) return { url: process.env.URL, close() {} };
  if (!process.env.SNAP) return { url: "http://localhost:5173/MOVBattle/", close() {} };
  const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "web");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "physics-soft-"));
  const vite = path.join(webDir, "node_modules/vite/bin/vite.js");
  execSync(`"${process.execPath}" "${vite}" build --outDir "${dir}" --emptyOutDir --logLevel error${process.env.SNAP === "plain" ? " --minify false" : ""}`, { cwd: webDir, stdio: "inherit" });
  const answers = async (u) => { try { return (await fetch(u)).ok; } catch { return false; } };
  let port = 5800 + (process.pid % 400);
  while (await answers(`http://127.0.0.1:${port}/MOVBattle/`)) port++;
  const server = spawn(process.execPath, [vite, "preview", "--outDir", dir, "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: webDir, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/MOVBattle/`;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" }); } catch { /* gone */ }
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* in use */ }
  };
  process.on("exit", close);
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (await answers(url)) return { url, close };
    await new Promise((r) => setTimeout(r, 300));
  }
  close();
  throw new Error(`no snapshot server on ${url}`);
}
