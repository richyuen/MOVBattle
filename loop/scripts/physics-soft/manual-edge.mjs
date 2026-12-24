// A unit steered by hand is kept on the field (web/src/map/fieldEdge.ts): he stops at the shore of every map, goes along it, and is let through wherever the
// armies go. In about a minute:
//   node loop/scripts/physics-soft/manual-edge.mjs [maps] [levels] [battles] [--maps bridge,hill]      URL=... a running build, else SNAP=1 builds one (server.mjs)
//   maps     every map, by the rule alone: a man, a horse, a wheelbarrow and a mammoth set off 36 ways from the middle of each zone and hear where to go a tenth of a second
//            late, as in the worker's battle. None gets past the edge; each stops at it with ground under him (a ray of the script's own finds it, as a click would); one set down
//            past it goes no further out and comes back in. And each side's zones can be got to from the other's as they can without the edge: no ford, bridge or alley is shut
//   levels   every man of every level was stood inside it, on the level's own hills and stairs too
//   battles  real ones, W held down: at the shore in the worker, on the page and on a computer six times slower; over the snow farm's river and bridge, and three bridges between hazards;
//            and a mammoth where the battle's own gets by between a tree and the shore, with his side over the water
// Q=mapart=wood (or none) asks it of an older look, whose rims are rougher: there a few strips of ground behind the trees come out shut, and on two maps of the oldest, whose ground cannot be
// clicked, the field is the box round the zones.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { gameServer } from "./server.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const args = process.argv.slice(2), only = args.includes("--maps") ? args[args.indexOf("--maps") + 1].split(",") : null;
const parts = args.filter((a) => ["maps", "levels", "battles"].includes(a)), asked = (part) => (parts.length ? parts.includes(part) : !only || part === "maps");
const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../web/src"), Q = process.env.Q ?? "";
const maps = only ?? fs.readdirSync(`${src}/map/redesign/relief/maps`).map((f) => f.replace(".ts", ""));
const levels = fs.readdirSync(`${src}/campaign/stages`).flatMap((f) => [...fs.readFileSync(`${src}/campaign/stages/${f}`, "utf8").matchAll(/id: "([a-z_]+\.[a-z0-9_]+)",[\s\S]*?mapId: /g)].map((m) => m[1]));
/** where, who, from x, z, which way (degrees from north round by east), and `past`: he must get beyond this x; `by`: he is turned to one of these places after another and must come to the last; without either he must stop at the shore and stand there. How: on the page alone, or slowed so many times */
const BATTLES = [
  { map: "map.fantasy_good", unit: "medieval.squire", at: [-52, 3], way: 270 },
  { map: "map.simulation", unit: "secret.cavalry", at: [-60, -30], way: 225 },
  { map: "map.simulation", unit: "secret.cavalry", at: [-56, 5], way: 270, page: true },
  { map: "map.simulation", unit: "secret.cavalry", at: [-56, 5], way: 270, slow: 6 },
  { map: "map.farmer_1", unit: "wild_west.lasso", at: [-40, 10], way: 270 },
  { map: "map.farmer_snow", unit: "medieval.squire", at: [-8, 15], way: 90, past: 8 },
  { map: "map.farmer_snow", unit: "secret.cavalry", at: [-14, 0], way: 90, past: 8 },
  { map: "map.farmer_1", unit: "medieval.squire", at: [-10, 0], way: 90, past: 8 },
  { map: "map.medieval_1", unit: "medieval.squire", at: [-10, 0], way: 90, past: 10 },
  { map: "map.spooky_1", unit: "secret.cavalry", at: [-14, 0], way: 90, past: 10 },
  { map: "map.tribal_2", unit: "tribal.mammoth", at: [-50, 26], way: 90, by: [[-46.5, 31], [-42, 36.5], [-37, 40]] },
  { map: "map.spooky_2", unit: "tribal.mammoth", at: [-64, -30], way: 90, by: [[-58, -29], [-54.7, -27.2], [-57.4, -24], [-55, -18]] },
];

/** (in the page) Everything asked of one map; returns a line about it and what is wrong */
const askMap = ([map, kinds]) => {
  const g = window.game, scene = window.__scene, bad = [];
  g.loadMapForCapture(map);
  const e = g.fieldEdge(), l = g.describeMapLayout(), zones = l.placementZones.length ? l.placementZones : l.zones, cam = scene.activeCamera, V = cam.position.constructor, Ray = scene.createPickingRay(0, 0, null, cam).constructor;
  const within = (o, x, z, pad) => ("radius" in o ? Math.hypot(x - o.x, z - o.z) <= o.radius + pad : Math.abs(x - o.x) <= o.halfX + pad && Math.abs(z - o.z) <= o.halfZ + pad);
  const drowns = (x, z, r) => l.hazards.some((h) => within(h, x, z, Math.max(0.15, r * 0.2))), at = (x, z) => `(${x.toFixed(1)}, ${z.toFixed(1)})`;
  // (the snow farm's river is waded: its ice is drawn there, but cannot be clicked)
  const click = (x, z) => !!scene.pickWithRay(new Ray(new V(x, g.groundHeight(x, z) + 0.6, z), new V(0, -1, 0), 1.2), (m) => (m.isPickable || /_ice_/.test(m.name)) && m.isVisible && m.isEnabled() && !m.metadata?.runtimeUnit && !/^border$|zone_/.test(m.name))?.hit;
  const round = (x, z, r, is) => [0, 1, 2, 3, 4, 5, 6, 7].some((a) => is(x + Math.cos((a * Math.PI) / 4) * r, z + Math.sin((a * Math.PI) / 4) * r)), ground = (x, z, r) => click(x, z) || round(x, z, r, click);
  // (trees and walls push a man off them as in the battle, map/obstacles.ts; with one at his side he gets by between it and the shore as the armies do, SQUEEZED in map/fieldEdge.ts)
  const solid = e.obstacles.map((o) => (o.type === "box" ? { x: o.center.x, z: o.center.z, halfX: o.halfX, halfZ: o.halfZ } : { x: o.center.x, z: o.center.z, radius: o.radius }));
  const clear = (o, x, z) => ("radius" in o ? Math.hypot(x - o.x, z - o.z) - o.radius : Math.max(Math.abs(x - o.x) - o.halfX, Math.abs(z - o.z) - o.halfZ)), pressed = (x, z, wide, among = solid) => among.some((o) => clear(o, x, z) < wide + 1.1);
  const walk = (x, z, yaw, { pace, wide }, secs) => {
    const told = [], n = Math.round(secs * 60); let mx = 0, mz = 0, least = Infinity, was = [x, z], among = [], spare = 0;
    for (let s = 0; s < n; s++) {
      if (s === n - 30) was = [x, z];
      if (s % 60 === 0) among = solid.filter((o) => clear(o, x, z) < wide + 7);
      if (s % 2 === 0) told.push([s + 6, e.keep({ x, z }, Math.sin(yaw), Math.cos(yaw), wide, pace * 0.4)]);
      while (told.length && told[0][0] <= s) [mx, mz] = told.shift()[1];
      const step = (Math.hypot(mx, mz) * pace) / 60;
      if (step * 60 > 0.05 * pace) { const nx = x + (mx * pace) / 60, nz = z + (mz * pace) / 60; if (!drowns(nx, nz, wide)) { x = nx; z = nz; } }
      for (const o of among) { const c = clear(o, x, z) - wide, dx = x - o.x, dz = z - o.z; if (c >= 0) continue; if ("radius" in o) { const d = Math.hypot(dx, dz) || 1; x -= (dx / d) * c; z -= (dz / d) * c; } else if (Math.abs(dx) - o.halfX > Math.abs(dz) - o.halfZ) x -= Math.sign(dx) * c; else z -= Math.sign(dz) * c; }
      // (past the tree he comes back in as he goes on)
      spare = pressed(x, z, wide, among) ? Math.max(0, 0.75 * wide - 0.5) : Math.max(0, spare - 0.35 * step);
      least = Math.min(least, e.at(x, z) + spare);
    }
    return { x, z, least, now: e.at(x, z), spare, held: pressed(x, z, wide), still: Math.hypot(x - was[0], z - was[1]) < 0.02 };
  };
  let walks = 0, least = Infinity, brinks = 0;
  for (const kind of kinds) for (const q of zones) for (let a = 0; a < 36; a++) {
    if (e.at(q.x, q.z) < kind.wide) break;
    const yaw = (a * Math.PI) / 18, to = walk(q.x, q.z, yaw, kind, 170 / kind.pace), stand = Math.max(0.5, kind.wide); walks++; least = Math.min(least, to.least);
    const atHazard = (w) => round(w.x, w.z, 1.2, (x, z) => drowns(x, z, kind.wide)), brink = atHazard(to); if (brink) brinks++;
    if (to.least < -0.25) bad.push(`${kind.id} is ${(-to.least).toFixed(1)} m past the edge on his way to ${at(to.x, to.z)}`);
    if (!brink && !to.held && to.still && to.now > stand + 1.5) bad.push(`${kind.id} is stopped ${to.now.toFixed(1)} m short of the edge at ${at(to.x, to.z)}`);
    if (!brink && !e.lastBuild.box && !ground(to.x, to.z, 0.7 + to.spare)) bad.push(`${kind.id} stops with no ground under him at ${at(to.x, to.z)}`);
    if (a % 4 || brink) continue;
    const x = to.x + Math.sin(yaw) * 5, z = to.z + Math.cos(yaw) * 5, was = e.at(x, z);
    if (was > -1 || solid.some((o) => clear(o, x, z) < kind.wide)) continue;
    const out = walk(x, z, yaw, kind, 2), back = walk(out.x, out.z, yaw + Math.PI, kind, 14 / kind.pace);
    if (out.now < was - 0.3) bad.push(`${kind.id}, ${(-was).toFixed(1)} m past the edge, gets ${(-out.now).toFixed(1)} m past it at ${at(out.x, out.z)}`);
    if (back.now + back.spare < 0 && !back.held && !atHazard(back)) bad.push(`${kind.id}, past the edge at ${at(x, z)}, does not get back in`);
  }
  // from one side's zones to the other's, by squares of half a metre, with the edge and as the armies go, who come up to 2 m past it on their way round a tree (a mammoth has too little
  // room between the trees to be asked so: the battles have him)
  const W = 400, D = 360, shut = [];
  for (const { id, wide } of kinds) {
    if (wide > 2) continue;
    const free = new Uint8Array(W * D), inside = new Uint8Array(W * D), near = new Uint8Array(W * D), home = new Uint8Array(W * D);
    for (let k = 0; k < W * D; k++) { const x = ((k % W) - W / 2 + 0.5) / 2, z = (Math.floor(k / W) - D / 2 + 0.5) / 2; free[k] = !drowns(x, z, wide) && !solid.some((o) => clear(o, x, z) < wide); inside[k] = e.at(x, z) >= 0.5 - (pressed(x, z, wide) ? 0.75 * wide : 0); near[k] = e.at(x, z) >= -2; const q = zones.find((q) => Math.abs(x - q.x) <= q.w / 2 && Math.abs(z - q.z) <= q.d / 2); home[k] = q ? (q.x < 0 ? 1 : 2) : 0; }
    const flood = (side, edge) => { const seen = new Uint8Array(W * D), queue = []; for (let k = 0; k < W * D; k++) if (home[k] === side && free[k] && inside[k]) { seen[k] = 1; queue.push(k); } while (queue.length) { const k = queue.pop(), i = k % W; for (const n of [i > 0 ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) if (n >= 0 && n < W * D && !seen[n] && free[n] && (edge ? inside[n] : near[n])) { seen[n] = 1; queue.push(n); } } return seen; };
    for (const side of [1, 2]) { const any = flood(side, false), kept = flood(side, true); let n = 0, k0 = -1; for (let k = 0; k < W * D; k++) if (home[k] === 3 - side && inside[k] && any[k] && !kept[k]) { n++; k0 = k; } if (n) shut.push(`${Math.ceil(n / 4)} m2 of ${side === 1 ? "the right" : "the left"} side's zones are shut to ${id}, by ${at(((k0 % W) - W / 2 + 0.5) / 2, (Math.floor(k0 / W) - D / 2 + 0.5) / 2)}`); }
  }
  bad.push(...shut);
  return { line: `${walks} walks, ${brinks} of them stopped by a hazard, none nearer the edge than ${least.toFixed(2)} m${e.lastBuild.box ? "   (the zones' box)" : ""}`, bad };
};
/** (in the page) The men of one level */
const askLevel = ([id]) => {
  const g = window.game;
  g.loadCampaignScenario(id.split(".")[0], id);
  const e = g.fieldEdge(), men = g.listLiveUnits().filter((u) => !u.linkedParent).map((u) => [u.definition.id, u.position.x, u.position.z, e.at(u.position.x, u.position.z)]).sort((a, b) => a[3] - b[3]), bad = men.filter((m) => m[3] < 1).slice(0, 3).map(([who, x, z, d]) => `${who} at (${x.toFixed(1)}, ${z.toFixed(1)}) is ${d.toFixed(1)} m in from the edge`);
  if (e.lastBuild.box) bad.push("its ground was not found: the field is the box of the zones");
  return { line: `${men.length} men, the outermost ${men[0]?.[3].toFixed(1)} m in`, bad };
};

const { url, close } = await gameServer(), started = Date.now();
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-angle=d3d11 --enable-gpu").split(" ") });
const said = [], took = {};
const tell = (part, name, { line, bad }) => (took[part] = (Date.now() - started) / 1000) && said.push([part, `${bad.length ? "BAD" : "ok "} ${name.padEnd(part === "levels" ? 40 : 58)} ${line}${bad.slice(0, 6).map((b) => `\n      ${b}`).join("")}${bad.length > 6 ? `\n      and ${bad.length - 6} more` : ""}`, bad.length]);
const open = async (query = "", size = { width: 320, height: 200 }) => {
  const page = await browser.newPage({ viewport: size }), errors = [];
  page.on("pageerror", (e) => errors.push(`page error: ${e.message}`));
  await page.goto(url + (query ? `?${query}` : ""), { waitUntil: "load", timeout: 120000 });
  await page.waitForFunction(() => window.game?.fieldEdge && window.artReady, undefined, { polling: 100, timeout: 120000 });
  await page.evaluate(async () => { await window.artReady; window.game.skipTitleIntro(); });
  return { page, errors };
};

const jobs = [...(asked("maps") ? maps.map((m) => ["maps", m]) : []), ...(asked("levels") ? levels.map((l) => ["levels", l]) : [])];
const asking = async () => {
  if (!jobs.length) return;
  const { page, errors } = await open(Q);
  // (their pace and their width, as the game has them)
  const kinds = await page.evaluate(() => { const g = window.game, ids = ["medieval.squire", "secret.cavalry", "farmer.wheelbarrow", "tribal.mammoth"]; ids.forEach((id, i) => g.spawnUnit(id, 0, { x: -20, z: i * 8 - 12 })); const out = ids.map((id) => { const d = g.listLiveUnits().find((u) => u.definition.id === id).definition; return { id, pace: d.moveSpeed, wide: d.collisionRadius }; }); g.resetBattle(); return out; });
  while (jobs.length) {
    const [part, name] = jobs.shift(), what = part === "maps" ? [name === "tribal_hills" ? "sandbox.tribal" : `map.${name}`, kinds] : [name];
    let r;
    try { r = await page.evaluate(part === "maps" ? askMap : askLevel, what); } catch (e) { r = { line: "", bad: [e.message.split("\n")[0]] }; }
    r.bad.push(...errors.splice(0));
    tell(part, name, r);
  }
  await page.close();
};

const fights = asked("battles") ? [...BATTLES] : [];
const fighting = async () => {
  while (fights.length) {
    const b = fights.shift(), bad = [], name = `${b.map.slice(4)}: ${b.unit} ${b.by ? "between trees and shore" : b.past === undefined ? "at the shore" : "across"}${b.page ? ", on the page" : ""}${b.slow ? `, ${b.slow} times slower` : ""}`;
    const { page, errors } = await open([Q, b.page ? "mirror=0" : ""].filter(Boolean).join("&"), { width: 720, height: 450 });
    let line = "";
    try {
      await page.keyboard.press("Shift");
      if (!b.page) await page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 100, timeout: 60000 });
      await page.evaluate((b) => { const g = window.game; g.loadMapForCapture(b.map); g.spawnUnit(b.unit, 0, { x: b.at[0], z: b.at[1] }); g.spawnUnit("medieval.knight", 1, { x: 40, z: 0 }); }, b);
      await page.waitForTimeout(1500);
      await page.keyboard.press("Tab");
      await page.waitForFunction(() => document.body.classList.contains("in-battle"), undefined, { polling: 50, timeout: 30000 });
      if (b.slow) await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: b.slow });
      await page.evaluate((yaw) => window.game.manualHold(0, { yaw }), (b.way * Math.PI) / 180);
      await page.keyboard.down("KeyW");
      // (looked at in every frame of the page)
      const r = await page.evaluate(async (b) => {
        const g = window.game, me = () => g.listLiveUnits().find((u) => u.team === 0 && !u.linkedParent), log = [], still = (log) => log.filter((q) => q[0] > log.at(-1)[0] - 1), t0 = performance.now(); let e = null, k = 0;
        for (;;) {
          await new Promise((next) => requestAnimationFrame(next));
          const t = (performance.now() - t0) / 1000, u = me();
          if (!u || !g.manualState().page) break;
          log.push([t, u.position.x, u.position.z]);
          if (t > 14 || (b.past !== undefined && u.position.x > b.past)) break;
          if (b.by) {
            while (k < b.by.length && Math.hypot(b.by[k][0] - u.position.x, b.by[k][1] - u.position.z) < 1) k++;
            if (k === b.by.length) break;
            g.manualHold(0, { keys: ["KeyW"], yaw: Math.atan2(b.by[k][0] - u.position.x, b.by[k][1] - u.position.z) });
          } else if (t > 3 && still(log).every((q) => Math.hypot(q[1] - u.position.x, q[2] - u.position.z) < 0.05)) break;
        }
        e = g.fieldEdge();
        const end = log.at(-1), late = still(log);
        return { end, frames: log.length, least: Math.min(...log.map((q) => e.at(q[1], q[2]))), now: e.at(end[1], end[2]), strays: Math.max(...late.map((q) => Math.hypot(q[1] - end[1], q[2] - end[2]))), wide: me()?.definition.collisionRadius, mirrored: g.manualState().mirrored, held: g.manualState().page, came: k };
      }, b);
      line = `${r.end[0].toFixed(1)} s, ${(r.frames / r.end[0]).toFixed(0)} frames a second, to (${r.end[1].toFixed(1)}, ${r.end[2].toFixed(1)}), ${r.now.toFixed(2)} m in from the edge`;
      if (r.held !== b.unit) bad.push(`he is no longer held (${r.held})`);
      if (r.mirrored === !!b.page) bad.push(`the battle was fought ${r.mirrored ? "in the worker" : "on the page"}`);
      if (r.least < (b.by ? 0.5 - 0.75 * r.wide : 0)) bad.push(`he got ${(-r.least).toFixed(2)} m past the edge`);
      if (b.by) { line += `, ${r.least.toFixed(2)} m at the least`; if (r.came < b.by.length) bad.push(`he did not come to (${b.by[r.came].join(", ")})`); } else if (b.past !== undefined) { if (r.end[1] <= b.past) bad.push(`he did not get across, to x ${b.past}`); } else {
        if (r.now > Math.max(0.5, r.wide) + 1) bad.push("he did not get to the shore");
        if (r.strays > 0.15) bad.push(`he does not stand still at the shore: ${r.strays.toFixed(2)} m in his last second`);
      }
    } catch (e) { bad.push(e.message.split("\n")[0]); }
    bad.push(...errors);
    tell("battles", name, { line, bad });
    await page.close();
  }
};
await Promise.all([asking(), asking(), asking(), asking(), asking(), asking(), ...(fights.length ? [fighting(), fighting(), fighting(), fighting()] : [])]);
await browser.close();
close();
for (const part of ["maps", "levels", "battles"]) {
  const own = said.filter((s) => s[0] === part).sort((a, b) => a[1].slice(4).localeCompare(b[1].slice(4)));
  if (own.length) console.log(`${part} (${took[part].toFixed(0)} s):\n${(part === "levels" ? own.filter((s) => s[2]) : own).map((s) => `  ${s[1]}`).join("\n")}${part === "levels" ? `\n  ${own.filter((s) => !s[2]).length} of ${own.length} levels are all right` : ""}`);
}
const failed = said.filter((s) => s[2]).length;
console.log(`${failed ? `${failed} FAILED` : "all right"}   ${((Date.now() - started) / 1000).toFixed(0)} s`);
process.exit(failed ? 1 : 0);
