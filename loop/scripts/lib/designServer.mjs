// The game server the redesign scripts (design-shots, design-checks) render from.
//   const { url, close } = await designServer(urlArg)
// With a url that answers (a dev server someone already runs), it is used as it is. Otherwise a Vite dev server is started on port 5190 for
// this run alone on a port of its own (5190 and up) and killed when the run ends, so the scripts work in a headless loop session where nobody has started one. A dev server, not
// a build: each render sees the designer's latest save without a 35 s build.
import { spawn, execSync } from "node:child_process";
import path from "node:path";
import { root } from "./roster.mjs";

const answers = async (url) => { try { return (await fetch(url)).ok; } catch { return false; } };

export async function designServer(urlArg) {
  if (urlArg) {
    if (!(await answers(urlArg))) throw new Error(`no game server answers on ${urlArg}`);
    return { url: urlArg, close() {} };
  }
  const dev = "http://localhost:5173/MOVBattle/";
  if (await answers(dev)) return { url: dev, close() {} };
  // A port of its own: two designers render at once, and a run must never use (then kill, or lose) another run's server
  let port = 5190 + (process.pid % 200);
  while (await answers(`http://127.0.0.1:${port}/MOVBattle/`)) port++;
  const url = `http://127.0.0.1:${port}/MOVBattle/`;
  const webDir = path.join(root, "web");
  const server = spawn(process.execPath, [path.join(webDir, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { cwd: webDir, shell: false, stdio: ["ignore", "ignore", "pipe"] });
  server.stderr.on("data", (d) => process.stderr.write(`[vite] ${d}`));
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try { execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: "ignore" }); } catch { /* gone */ }
  };
  process.on("exit", close);
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (await answers(url)) return { url, close };
    await new Promise((r) => setTimeout(r, 300));
  }
  close();
  throw new Error(`vite dev server did not answer on ${url}`);
}
