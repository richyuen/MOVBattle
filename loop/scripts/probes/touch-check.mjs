// Real fingers on the game, as a phone sends them, and what each gesture does to the camera (web/src/ui/touchCamera.ts).
//   node loop/scripts/probes/touch-check.mjs <part>... [--size land|port|small|pad] [--pictures folder]      URL=... a running build, else the dev server
// Parts, apart so that they can be run side by side (each is well under a minute):
//   field    placement: the ground stays under a finger (even one that came and went while the page stood still), a pinch zooms about two, a twist
//            turns the field with them; a tap still sets a man down
//   battle   a finger turns the lens where it stands, a pinch comes nearer or goes off and up, a twist goes round; the stick and the arrows move it
//   hill     the same on a hill, at random: the lens is never in the ground
//   states   fingers during the title, the swoop, the result, and as the battle is stopped under them
//   replay   a battle played by touch from the first man to the highlights, which keep their own camera
//   mouse    the mouse over the field, as numbers; with BASE=... the same on another build, compared
//   laptop   the same on a machine with a touch screen too, and in a battle there the wheel and the keys after a finger
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const args = process.argv.slice(2), opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const size = opt("--size") ?? "land", pictures = opt("--pictures"), parts = args.length ? args : ["field", "battle", "hill", "states", "replay", "mouse", "laptop"];
const URL_ = process.env.URL ?? "http://localhost:5173/MOVBattle/";
const SIZES = { land: [844, 390], port: [390, 844], small: [568, 320], pad: [1180, 820] };
const [W, H] = SIZES[size], CX = W / 2, CY = H / 2;
const DEG = 180 / Math.PI;
if (pictures) fs.mkdirSync(pictures, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", args: (process.env.GL ?? "--use-gl=angle --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist").split(" ") });
let failed = 0;
const must = (ok, what, more = "") => { if (!ok) failed++; console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${more ? `   ${more}` : ""}`); };

/** A page on a phone (or, with a mouse, on a desk), past its title unless that is asked for */
async function open({ url = URL_, touch = true, title = false } = {}) {
  const context = await browser.newContext(touch === "laptop" ? { viewport: { width: 1280, height: 720 }, hasTouch: true } : touch ? { viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => must(false, `page error: ${e.message.slice(0, 200)}`));
  page.on("console", (m) => { if (/error|warning/.test(m.type()) && !/renderingGroupId of an instanced mesh/.test(m.text())) must(false, `console: ${m.text().slice(0, 200)}`); });
  const cdp = await context.newCDPSession(page);
  // (Playwright's phone owns to one finger, and the engine then drops the second)
  if (touch) await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => window.game && window.artReady, undefined, { polling: 100 });
  await page.evaluate(async (title) => { await window.artReady; if (!title) window.game.skipTitleIntro(); }, title);
  await page.evaluate(() => {
    const s = window.__scene, c = s.activeCamera;
    window.__at = () => {
      const sb = Math.sin(c.beta), x = c.target.x + c.radius * Math.cos(c.alpha) * sb, y = c.target.y + c.radius * Math.cos(c.beta), z = c.target.z + c.radius * Math.sin(c.alpha) * sb;
      return { alpha: c.alpha, beta: c.beta, radius: c.radius, x, y, z, over: y - (window.game.groundHeight?.(x, z) ?? 0) };
    };
    // every drawn frame's view while a gesture is played, for jumps and for the ground
    window.__trail = [];
    s.onAfterRenderObservable.add(() => { if (window.__trail.length < 4000) window.__trail.push(window.__at()); });
    window.__ray = (x, y) => { const r = s.createPickingRay(x, y, null, c); return { o: [r.origin.x, r.origin.y, r.origin.z], d: [r.direction.x, r.direction.y, r.direction.z] }; };
  });
  await page.waitForTimeout(500);
  // (on a busy machine the boards come up later than that)
  if (!title) await page.waitForFunction(() => { const b = document.getElementById("btnSettings").getBoundingClientRect(); return b.width > 0 && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest("#btnSettings"); }, undefined, { polling: 50 });
  const at = () => page.evaluate(() => window.__at());
  const ray = (x, y) => page.evaluate(([x, y]) => window.__ray(x, y), [x, y]);
  /** Where a spot of the drawn ground is on the screen */
  const spot = (x, z) => page.evaluate(([x, z]) => { const y = window.game.groundHeight?.(x, z) ?? 0, m = window.__scene.getTransformMatrix().m, w = x * m[3] + y * m[7] + z * m[11] + m[15]; return [((x * m[0] + y * m[4] + z * m[8] + m[12]) / w + 1) / 2 * innerWidth, (1 - (x * m[1] + y * m[5] + z * m[9] + m[13]) / w) / 2 * innerHeight]; }, [x, z]);
  /** Where the drawn ground is under a point of the screen: the first place the ray goes into it (the flat ground's, where it goes over it all) */
  const under = (x, y) => page.evaluate(([x, y]) => {
    const { o, d } = window.__ray(x, y), high = (t) => o[1] + d[1] * t - (window.game.groundHeight?.(o[0] + d[0] * t, o[2] + d[2] * t) ?? 0), flat = -o[1] / d[1];
    let a = 0, b = flat;
    for (let t = 0; t < flat * 1.2; t += 0.25) if (high(t) <= 0) { b = t; a = Math.max(0, t - 0.25); break; }
    if (b !== flat) for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (high(m) <= 0) b = m; else a = m; }
    return [o[0] + d[0] * b, o[2] + d[2] * b];
  }, [x, y]);
  /**
   * Fingers, each on its own clock: { from: ms it comes down, path: [[x, y], ...], ms: how long it takes over it, hold: ms it then rests }.
   * Returns the greatest step the lens took between two frames meanwhile, in metres and degrees, and the least it stood over the ground.
   */
  let stands = 0;
  const play = async (...fingers) => {
    await page.evaluate(() => { window.__trail.length = 0; });
    const last = (f) => (f.from ?? 0) + (f.ms ?? 300) + (f.hold ?? 0);
    // (each is sent on the finger's clock, whether or not the page has answered the last: a page that stumbles gets them all at once, as from a real finger)
    const sent = [], send = (type, touchPoints) => { sent.push(cdp.send("Input.dispatchTouchEvent", { type, touchPoints })); };
    if (stands) { sent.push(page.evaluate((ms) => { const t = performance.now(); while (performance.now() - t < ms); }, stands)); stands = 0; await new Promise((r) => setTimeout(r, 60)); }
    const t0 = Date.now();
    let down = [];
    for (;;) {
      const t = Date.now() - t0, live = [];
      fingers.forEach((f, id) => {
        if (t < (f.from ?? 0) || t >= last(f)) return;
        const u = Math.min(1, (t - (f.from ?? 0)) / (f.ms ?? 300)) * (f.path.length - 1), i = Math.min(Math.max(0, f.path.length - 2), Math.floor(u)), a = f.path[i], b = f.path[i + 1] ?? a;
        live.push({ x: a[0] + (b[0] - a[0]) * (u - i), y: a[1] + (b[1] - a[1]) * (u - i), id });
      });
      // (a finger left out of the list is still down: one that leaves before the others is named as it goes)
      const gone = down.filter((d) => !live.some((l) => l.id === d.id));
      if (gone.length) send("touchEnd", live.length ? gone : []);
      if (live.length) send(live.length > down.length - gone.length ? "touchStart" : "touchMove", live);
      else if (t >= Math.max(...fingers.map(last))) break;
      down = live;
      await new Promise((r) => setTimeout(r, 12));
    }
    await Promise.all(sent);
    await page.waitForTimeout(120);
    return page.evaluate(() => {
      const t = window.__trail; let far = 0, turn = 0, low = Infinity;
      for (let i = 0; i < t.length; i++) {
        low = Math.min(low, t[i].over);
        if (i) { far = Math.max(far, Math.hypot(t[i].x - t[i - 1].x, t[i].y - t[i - 1].y, t[i].z - t[i - 1].z)); turn = Math.max(turn, Math.abs(t[i].alpha - t[i - 1].alpha), Math.abs(t[i].beta - t[i - 1].beta)); }
      }
      return { far, turn: turn * 57.3, low, frames: t.length };
    });
  };
  const shot = async (name) => { if (pictures) await page.screenshot({ path: `${pictures}/${size}_${name}.jpg`, type: "jpeg", quality: 86 }); };
  const men = () => page.evaluate(() => JSON.parse(window.render_game_to_text()).units?.length ?? -1);
  /** Whether the field is seen as it was opened (ui/openingView.ts), and the lens stands where it did then; `loose`: a finger has been moving it since */
  const opened = (loose = false) => page.evaluate((loose) => {
    const o = window.game.openingView(), c = window.__scene.activeCamera;
    return loose ? Math.abs(c.radius - o.radius) < 0.1 && Math.abs(c.beta - o.beta) < 1e-3 : o.now;
  }, loose);
  /** The page stands still for so many ms as the next fingers play */
  const stumble = (ms) => { stands = ms; };
  return { page, cdp, at, ray, spot, under, play, stumble, shot, men, opened, close: () => context.close() };
}

const arc = (r, from, to, x = CX, y = CY) => Array.from({ length: 25 }, (_, i) => { const a = from + ((to - from) * i) / 24; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angle = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * DEG;
const n = (v, d = 1) => v.toFixed(d);

/** Eight clubbers at each other's throats, the battle under way, held still */
async function fight(p, map) {
  await p.page.evaluate((map) => {
    const g = window.game;
    if (map) g.loadMapForCapture(map);
    for (const [x, z] of [[-6, -3], [-6, 0], [-6, 3], [-8, 1]]) { g.spawnUnit("tribal.clubber", 0, { x, z }); g.spawnUnit("tribal.clubber", 1, { x: -x, z }); }
    g.startBattle();
  }, map ?? null);
  await p.page.waitForFunction(() => document.body.classList.contains("in-battle"));
  await p.page.waitForTimeout(3600);
  await p.page.evaluate(() => window.game.setBattlePaused(true));
  await p.page.waitForTimeout(150);
}

const PARTS = {
  async field() {
    const p = await open(), r = Math.min(W, H) * 0.24;
    await p.shot("field");
    // the open field between the boards: on a small phone the shop has the lower half of the screen
    const [top, bottom] = await p.page.evaluate((x) => { const free = []; for (let y = 0; y < innerHeight; y++) if (document.elementFromPoint(x, y)?.id === "renderCanvas") free.push(y); return [free[0], free.at(-1)]; }, CX);
    const CY = (top + bottom) / 2, s = Math.min(1, (bottom - top) / 2 / 70);
    const grab = async (what, a, b) => {
      // (a finger is a tap for its first ten pixels, and takes hold after them)
      const k = 10 / Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])), was = await p.under(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), v0 = await p.at();
      await p.play({ path: [a, b], ms: 300, hold: 150 });
      const is = await p.under(...b), v1 = await p.at();
      must(off(was, is) < v1.radius * 0.004, `${what}: the ground stays under the finger`, `${n(off(was, is), 2)} m off after the lens went ${n(Math.hypot(v1.x - v0.x, v1.z - v0.z))} m`);
      return [v0, v1];
    };
    await grab("dragged right", [CX - 60, CY - 20], [CX + 60, CY - 20]);
    const [a, b] = await grab("dragged up", [CX, CY + 40 * s], [CX, CY - 60 * s]);
    const went = (b.x - a.x) * Math.cos(a.alpha) + (b.z - a.z) * Math.sin(a.alpha); // (away from what it looks at)
    must(went > 4, "dragged up, the lens goes back over the field", `${n(went)} m`);
    await grab("dragged slantwise back", [CX + 50, CY - 60 * s], [CX - 40, CY + 40 * s]);
    // a phone stumbles now and then, and a finger may have come and gone by its next frame
    const before = await p.men();
    p.stumble(700);
    await grab("dragged while the page stood still", [CX - 50, CY], [CX + 50, CY]);
    await p.page.waitForTimeout(450);
    must((await p.men()) === before, "...and it was no tap");

    let v0 = await p.at(), h0 = [await p.under(CX - 40, CY - 30), await p.under(CX + 40, CY - 10)];
    let far = await p.play({ path: [[CX - 40, CY - 30], [CX - 100, CY - 50]], hold: 120 }, { path: [[CX + 40, CY - 10], [CX + 100, CY + 10]], hold: 120 });
    let v1 = await p.at(), h1 = [await p.under(CX - 100, CY - 50), await p.under(CX + 100, CY + 10)];
    must(v1.radius < v0.radius * 0.6 && Math.max(off(h0[0], h1[0]), off(h0[1], h1[1])) < 2.5, "pinched apart it comes nearer, both fingers on their ground", `${n(v0.radius)} to ${n(v1.radius)} m; ${n(off(h0[0], h1[0]))} and ${n(off(h0[1], h1[1]))} m off`);
    must(Math.abs(v1.alpha - v0.alpha) < 1e-6, "...and does not turn");
    await grab("near, dragged down and left", [CX + 40, CY - 40], [CX - 40, CY + 40]);

    v0 = await p.at();
    const c0 = await p.under(CX, CY), f0 = await p.under(CX + r, CY);
    far = await p.play({ path: arc(r, 0, Math.PI / 3, CX, CY), ms: 500, hold: 120 }, { path: arc(r, Math.PI, Math.PI * 4 / 3, CX, CY), ms: 500, hold: 120 });
    v1 = await p.at();
    const c1 = await p.under(CX, CY), f1 = await p.under(...arc(r, 0, Math.PI / 3, CX, CY).at(-1));
    const turned = Math.atan2(f0[1] - c0[1], f0[0] - c0[0]) - Math.atan2(f1[1] - c1[1], f1[0] - c1[0]);
    // (seen from 42 degrees off the vertical a circle on the glass is an oval on the ground: the two agree again after a half turn)
    must(Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned))) * DEG < 20 && Math.abs(v1.alpha - v0.alpha) * DEG > 35, "twisted, the field turns with the fingers", `the lens ${n((v1.alpha - v0.alpha) * DEG)} deg for 60 of the fingers', the ground ${n(turned * DEG)} deg behind them`);
    must(off(c0, c1) < 1.5, "...about the spot between them", `${n(off(c0, c1), 2)} m off`);
    must(far.turn < 12, "...without a jump", `${n(far.turn)} deg at most in a frame`);

    // one finger, joined by a second that pinches a little and leaves, and the first drags on
    v0 = await p.at();
    far = await p.play({ path: [[CX - 60, CY], [CX - 20, CY], [CX + 20, CY], [CX + 60, CY]], ms: 900, hold: 120 }, { from: 300, path: [[CX + 90, CY - 40], [CX + 120, CY - 50]], ms: 300 });
    must(far.far < v0.radius * 0.12, "a second finger comes and goes without a jump", `${n(far.far, 2)} m at most in a frame`);

    let men = await p.men();
    await p.play({ path: [[CX - 20, CY]], ms: 60 });
    await p.page.waitForTimeout(450);
    must((await p.men()) === men + 1, "a tap sets a man down");
    men = await p.men();
    await p.play({ path: [[CX - 80, CY], [CX - 20, CY]], ms: 200 });
    await p.play({ path: [[CX - 40, CY], [CX - 60, CY]] }, { path: [[CX + 40, CY], [CX + 60, CY]] });
    await p.page.waitForTimeout(450);
    must((await p.men()) === men, "a drag and a pinch do not");

    v0 = await p.at();
    await p.play({ path: [[CX - 60, CY], [CX + 60, CY]], ms: 110 });
    v1 = await p.at();
    await p.page.waitForTimeout(900);
    const v2 = await p.at();
    await p.page.waitForTimeout(300);
    const v3 = await p.at();
    must(Math.hypot(v3.x - v2.x, v3.z - v2.z) < 0.01, "a flick runs on a little and stops", `${n(Math.hypot(v2.x - v0.x, v2.z - v0.z))} m in all`);
    await p.close();
  },

  async battle() {
    const p = await open();
    await fight(p);
    await p.shot("battle");
    const stick = await p.page.evaluate(() => { const b = document.getElementById("touchStick").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width * 0.34 }; });
    const arrows = await p.page.evaluate(() => Object.fromEntries(["Up", "Down"].map((k) => { const b = document.getElementById(`btnTouchCamera${k}`).getBoundingClientRect(); return [k, [b.left + b.width / 2, b.top + b.height / 2]]; })));
    must(stick.r > 30 && (await p.page.evaluate(() => getComputedStyle(document.getElementById("btnTouchRotateLeft")).display)) === "none", "the stick is up, the turning buttons are not", `stick ${n(stick.r * 2 / 0.68, 0)} px at ${n(stick.x, 0)}, ${n(stick.y, 0)}`);

    let v0 = await p.at(), d0 = (await p.ray(CX - 50, CY)).d, s = await p.play({ path: [[CX - 60, CY], [CX + 60, CY]], ms: 400, hold: 150 });
    let v1 = await p.at(), d1 = (await p.ray(CX + 60, CY)).d;
    must(v1.alpha > v0.alpha + 0.03 && Math.hypot(v1.x - v0.x, v1.y - v0.y, v1.z - v0.z) < 0.03, "a finger to the right turns the lens left where it stands", `${n((v1.alpha - v0.alpha) * DEG)} deg, the lens ${n(Math.hypot(v1.x - v0.x, v1.y - v0.y, v1.z - v0.z), 3)} m off`);
    const turned = v1.alpha - v0.alpha;
    if (W > H) must(angle(d0, d1) < 0.6, "...and the scene goes with the finger", `${n(angle(d0, d1), 2)} deg off it`);
    v0 = await p.at(); d0 = (await p.ray(CX, CY + 30)).d;
    await p.play({ path: [[CX, CY + 40], [CX, CY - 40]], ms: 300, hold: 150 });
    v1 = await p.at(); d1 = (await p.ray(CX, CY - 40)).d;
    must(v1.beta < v0.beta - 0.03, "a finger up tips it down", `${n((v0.beta - v1.beta) * DEG)} deg${W > H ? `, ${n(angle(d0, d1), 2)} deg off the finger` : ""}`);
    await p.play({ path: [[CX, CY - 40], [CX, CY + 40]], ms: 300, hold: 150 });
    await p.play({ path: [[CX + 60, CY], [CX - 60, CY]], ms: 400, hold: 150 });
    must(s.turn < 6, "...without a jump", `${n(s.turn)} deg at most in a frame`);
    v0 = await p.at();
    p.stumble(700);
    await p.play({ path: [[CX - 60, CY], [CX + 60, CY]], ms: 300, hold: 100 });
    await p.page.waitForTimeout(300);
    const caught = await p.at();
    must(Math.abs((caught.alpha - v0.alpha) / turned - 1) < 0.02, "a swipe while the page stood still turns it as far", `${n((caught.alpha - v0.alpha) * DEG)} deg`);
    await p.play({ path: [[CX + 60, CY], [CX - 60, CY]], ms: 400, hold: 150 });

    const pinch = (from, to, ms = 600) => [{ path: [[CX - from, CY - 6], [CX - to, CY - 6]], ms, hold: 150 }, { path: [[CX + from, CY + 6], [CX + to, CY + 6]], ms, hold: 150 }];
    const wide = Math.min(CX - 14, 150), tight = wide / 2.6;
    // from one place whatever the battle opened on, the fight before it and no one nearer
    await p.page.evaluate(() => { const c = window.__scene.activeCamera; c.alpha = -1.05; c.radius = 14; c.beta = 1.52; c.target.set(0, 0.9, 0); });
    await p.page.waitForTimeout(300);
    v0 = await p.at();
    s = await p.play(...pinch(tight, wide));
    v1 = await p.at();
    must(Math.hypot(v1.x - v0.x, v1.z - v0.z) > v0.radius * 0.35, "pinched apart it goes in", `${n(Math.hypot(v1.x - v0.x, v1.z - v0.z))} m, to ${n(v1.radius)} m off, ${n(v1.over)} m over the ground`);
    must(Math.abs(v1.alpha - v0.alpha) < 1e-6, "...and does not turn");
    await p.shot("battle_near");
    s = await p.play(...pinch(wide, tight));
    const back = await p.at();
    // (from closer in, the fingers may be at another man)
    must(Math.hypot(back.x - v0.x, back.y - v0.y, back.z - v0.z) < v0.radius * 0.15, "pinched together by as much it is back", `${n(Math.hypot(back.x - v0.x, back.y - v0.y, back.z - v0.z), 2)} m off`);
    let low = s.low;
    s = await p.play(...pinch(wide, tight)); low = Math.min(low, s.low);
    v1 = await p.at();
    await p.shot("battle_far");
    must(v1.y > back.y + 0.8, "and again, it goes off and up", `${n(back.y)} to ${n(v1.y)} m up, ${n(v1.radius)} m off, looking ${n(90 - v1.beta * DEG)} deg down`);
    s = await p.play(...pinch(wide, tight)); low = Math.min(low, s.low);
    const top = await p.at();
    await p.shot("battle_farther");
    must(low > 0.38 && top.y > v1.y, "...farther still, never in the ground", `${n(top.y)} m up, ${n(top.radius)} m off; ${n(low, 2)} m over it at least`);
    await p.play(...pinch(tight, wide)); await p.play(...pinch(tight, wide));
    v1 = await p.at();
    must(v1.y < back.y + 0.6, "and comes down again as it comes in", `${n(v1.y)} m up, ${n(v1.radius)} m off`);

    v0 = await p.at();
    const r = Math.min(W, H) * 0.24;
    s = await p.play({ path: arc(r, 0, Math.PI / 3), ms: 600, hold: 150 }, { path: arc(r, Math.PI, Math.PI * 4 / 3), ms: 600, hold: 150 });
    v1 = await p.at();
    must((v1.alpha - v0.alpha) * DEG > 35 && Math.hypot(v1.x - v0.x, v1.z - v0.z) > 1, "twisted, it goes round what it looks at", `${n((v1.alpha - v0.alpha) * DEG)} deg, the lens ${n(Math.hypot(v1.x - v0.x, v1.z - v0.z))} m on, ${n(s.turn)} deg at most in a frame`);

    v0 = await p.at();
    s = await p.play({ path: [[stick.x, stick.y], [stick.x, stick.y - stick.r]], ms: 80, hold: 700 });
    v1 = await p.at();
    const ahead = -Math.cos(v0.alpha) * (v1.x - v0.x) - Math.sin(v0.alpha) * (v1.z - v0.z), went = Math.hypot(v1.x - v0.x, v1.z - v0.z);
    must(ahead > went * 0.98 && went > 2 && Math.abs(v1.over - v0.over) < 0.3, "the stick forward takes it the way it looks, at its height", `${n(went)} m in 0.8 s`);
    v0 = await p.at();
    await p.play({ path: [[stick.x, stick.y], [stick.x + stick.r, stick.y]], ms: 80, hold: 500 });
    v1 = await p.at();
    must(-Math.sin(v0.alpha) * (v1.x - v0.x) + Math.cos(v0.alpha) * (v1.z - v0.z) > 1.5, "...and to the right, right");
    v0 = await p.at();
    s = await p.play({ path: [[stick.x, stick.y], [stick.x, stick.y - stick.r]], ms: 80, hold: 1000 }, { from: 250, path: [[CX + 80, CY - 40], [CX + 20, CY - 40]], ms: 400, hold: 300 });
    v1 = await p.at();
    must(v1.alpha < v0.alpha - 0.02 && Math.hypot(v1.x - v0.x, v1.z - v0.z) > 2, "with a thumb on the stick, a finger still only turns it", `${n((v1.alpha - v0.alpha) * DEG)} deg on the way, ${n(Math.hypot(v1.x - v0.x, v1.z - v0.z))} m on, ${n(s.turn)} deg at most in a frame`);
    // (it is turned about first, or the second go would end at the rim)
    const push = { path: [[stick.x, stick.y], [stick.x, stick.y - stick.r]], ms: 80, hold: 900 }, gone = [];
    for (const rest of [[], [{ from: 250, path: [[CX + 30, CY - 40]], ms: 700 }]]) {
      await p.play({ path: [[CX - 70, CY - 40], [CX + 70, CY - 40]], ms: 300 }); await p.page.waitForTimeout(500);
      v0 = await p.at(); await p.play(push, ...rest); v1 = await p.at();
      gone.push(Math.hypot(v1.x - v0.x, v1.z - v0.z));
    }
    // (the second go begins from nearer in, where the stick is the slower: four fifths of the way or a little less. Stopped, it would be a fifth)
    must(gone[1] > gone[0] * 0.6 && gone[1] > 3, "a finger resting on the picture does not stop the stick", `${n(gone[1])} m, ${n(gone[0])} without it`);
    v0 = await p.at();
    await p.play({ path: [arrows.Up], ms: 700 }, { from: 100, path: [[CX, CY - 40]], ms: 600 });
    must((await p.at()).y > v0.y + 1.5, "...nor the arrows", `${n(v0.y)} to ${n((await p.at()).y)} m`);
    await p.play({ path: [arrows.Down], ms: 700 });
    v0 = await p.at();
    await p.play({ path: [arrows.Up], ms: 700 });
    v1 = await p.at();
    must(v1.y > v0.y + 1.5 && Math.abs(v1.beta - v0.beta) < 0.01, "the arrows raise it", `${n(v0.y)} to ${n(v1.y)} m`);
    await p.play({ path: [arrows.Down], ms: 700 });
    must((await p.at()).y < v1.y - 1.5, "...and lower it");
    v0 = await p.at();
    await p.page.evaluate(() => window.game.setBattlePaused(false));
    await p.page.waitForTimeout(1200);
    v1 = await p.at();
    must(Math.hypot(v1.x - v0.x, v1.y - v0.y, v1.z - v0.z) < 0.9, "the battle goes on and leaves the lens where the player put it", `${n(Math.hypot(v1.x - v0.x, v1.y - v0.y, v1.z - v0.z), 2)} m off (with the blows' shaking)`);
    await p.page.evaluate(() => window.game.stopBattle());
    await p.page.waitForTimeout(400);
    must((await p.opened()) && (await p.page.evaluate(() => getComputedStyle(document.getElementById("touchStick")).display)) === "none", "stopped, the placement view is as it was and the stick is gone");
    await p.close();
  },

  async hill() {
    const p = await open();
    await fight(p, "map.hill");
    await p.shot("hill");
    let k = 77;
    const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647), spot = (m = 40) => [m + rnd() * (W - 2 * m), m + rnd() * (H - 2 * m)];
    const stick = await p.page.evaluate(() => { const b = document.getElementById("touchStick").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width * 0.34 }; });
    const down = await p.page.evaluate(() => { const b = document.getElementById("btnTouchCameraDown").getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    // low over the ramp every way, turning on the way, with a pinch in and a pinch out between
    let low = Infinity, far = 0, turn = 0, frames = 0;
    const note = (s) => { low = Math.min(low, s.low); far = Math.max(far, s.far); turn = Math.max(turn, s.turn); frames += s.frames; };
    for (let i = 0; i < 8; i++) {
      note(await p.play({ path: [down], ms: 900 }));
      const a = i * 2.4;
      note(await p.play({ path: [[stick.x, stick.y], [stick.x + Math.cos(a) * stick.r, stick.y + Math.sin(a) * stick.r]], ms: 60, hold: 1500 }, { from: 200, path: [spot(90), spot(90)], ms: 700, hold: 200 }));
      if (i % 2) await p.shot(`hill_low_${i}`);
      const [x, y] = spot(110), [g0, g1] = i % 2 ? [36, 90] : [90, 40];
      note(await p.play({ path: [[x - g0, y], [x - g1, y]], ms: 350, hold: 80 }, { path: [[x + g0, y], [x + g1, y + 20]], ms: 350, hold: 80 }));
    }
    must(low > 0.38, "low over a hill every way, turning and pinching, the lens never in the ground", `${n(low, 2)} m over it at least in ${frames} frames; ${n(far, 2)} m and ${n(turn)} deg at most in a frame`);
    // and at random, fingers crossing and all
    low = Infinity; far = turn = frames = 0;
    for (let i = 0; i < 10; i++) note(await p.play(...(i % 2 ? [{ path: [spot(), spot()], ms: 300 }] : [{ path: [spot(), spot()], ms: 400 }, { path: [spot(), spot()], ms: 400 }])));
    must(low > 0.38, "...and at random", `${n(low, 2)} m over it at least; ${n(far)} m and ${n(turn)} deg at most in a frame`);
    await p.close();
  },

  async states() {
    let p = await open({ title: true });
    let v0 = await p.at();
    await p.page.waitForTimeout(200);
    await p.play({ path: [[CX - 60, CY], [CX + 60, CY]], ms: 200 });
    must(true, "a drag over the title", (await p.page.evaluate(() => document.body.classList.contains("title-showing"))) ? "it plays on, hurried" : "it is over");
    await p.page.waitForFunction(() => !document.body.classList.contains("title-showing"));
    await p.page.waitForTimeout(400);
    v0 = await p.at();
    must(await p.opened(), "...leaves the placement view as it is", `${n(v0.radius)} m off at ${n(v0.x)}, ${n(v0.z)}`);
    // a finger down as the battle opens, moving all through the swoop
    await p.page.evaluate(() => { const g = window.game; for (const z of [-3, 0, 3]) { g.spawnUnit("tribal.clubber", 0, { x: -5, z }); g.spawnUnit("tribal.clubber", 1, { x: 5, z }); } g.spawnUnit("tribal.clubber", 0, { x: -7, z: 1 }); g.spawnUnit("tribal.clubber", 0, { x: -7, z: -1 }); g.startBattle(); });
    await p.page.waitForFunction(() => document.body.classList.contains("in-battle"));
    const s = await p.play({ path: [[CX - 80, CY - 30], [CX + 80, CY - 30]], ms: 700, hold: 200 });
    await p.page.waitForTimeout(900);
    let v1 = await p.at();
    must(v1.radius < 36 && v1.y < 20, "a finger during the swoop lets it land", `${n(v1.radius)} m off, ${n(v1.y)} m up; ${n(s.turn)} deg at most in a frame`);
    await p.shot("states_battle");
    // the fight to its end, a finger turning the lens and a thumb on the stick as it comes
    let over = false;
    const stick = await p.page.evaluate(() => { const b = document.getElementById("touchStick").getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    for (let i = 0; i < 60 && !over; i++) { await p.play({ path: [[CX - 40, CY - 40], [CX + 40, CY - 40]], ms: 250 }, { path: [stick, [stick[0] + (i % 2 ? 14 : -14), stick[1]]], ms: 60, hold: 700 }); over = await p.page.evaluate(() => document.getElementById("resultOverlay").classList.contains("visible")); if (!over) await p.page.waitForTimeout(300); }
    must(over, "the battle ends under a finger");
    await p.page.waitForTimeout(2600);
    await p.shot("states_result");
    v0 = await p.at();
    must(v0.radius < 16 && v0.y < 8, "its result is framed", `${n(v0.radius)} m off, ${n(v0.y)} m up`);
    await p.play({ path: [[CX - 50, CY], [CX + 50, CY]], ms: 300, hold: 150 });
    v1 = await p.at();
    await p.page.waitForTimeout(500);
    const v2 = await p.at();
    must(v1.alpha > v0.alpha + 0.03 && Math.abs(v2.alpha - v1.alpha) < 0.01, "at the result a finger turns the lens and its slow turn stops", `${n((v1.alpha - v0.alpha) * DEG)} deg, then ${n((v2.alpha - v1.alpha) * DEG, 2)}`);
    const left = await p.page.evaluate(() => ["touchStick", "touchCameraControls", "btnStopBattle", "btnPauseBattle"].filter((id) => document.getElementById(id).offsetWidth));
    must(!left.length, "the result has the screen to itself", left.join(", "));
    await p.page.evaluate(() => document.getElementById("btnResultPrimary").click());
    await p.page.waitForTimeout(500);
    must(await p.opened(), "played again, the placement view is back");
    // stopped with a finger on it
    await p.page.evaluate(() => window.game.startBattle());
    await p.page.waitForFunction(() => document.body.classList.contains("in-battle"));
    await p.page.waitForTimeout(2200);
    const drag = p.play({ path: [[CX - 80, CY], [CX + 80, CY]], ms: 900, hold: 200 });
    await p.page.waitForTimeout(450);
    await p.page.evaluate(() => window.game.stopBattle());
    await drag;
    must(await p.opened(true), "stopped under a finger, the placement view is back and the finger goes on over the field");
    await p.close();
  },

  async replay() {
    const p = await open(), tap = async (x, y) => { await p.play({ path: [[x, y]], ms: 60 }); await p.page.waitForTimeout(60); };
    const press = async (what) => { const b = await p.page.evaluate((what) => { const b = document.querySelector(what).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, what); await tap(...b); };
    await press("#btnSettings");
    await p.page.waitForTimeout(300);
    await p.shot("settings");
    must(await p.page.evaluate(() => !!document.querySelector("#settingsPanel .for-touch")?.offsetWidth && !document.querySelector("#settingsPanel .for-keys").offsetWidth), "Settings tells of the fingers, not of the keys");
    await press("#btnSettingsClose");
    const y = H > 400 ? CY : 110;
    // seven taps a second, on ground clear of the scenery
    for (const [x, z] of [[-6, 0], [-6, 3], [-8.5, 1.5], [6, 0], [6, 3]]) {
      const [sx, sy] = await p.spot(x, z);
      await p.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: sx, y: sy }] });
      await new Promise((r) => setTimeout(r, 50));
      await p.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await new Promise((r) => setTimeout(r, 80));
    }
    await p.page.waitForTimeout(300);
    must((await p.men()) === 5, "quick taps set down a man each", `${await p.men()} for five`);
    await p.page.waitForFunction(() => window.game.mirrorStats?.().ready, undefined, { polling: 200 });
    await p.page.waitForTimeout(1500);
    await press(".btn-start");
    const over = () => p.page.evaluate(() => document.getElementById("resultOverlay").classList.contains("visible"));
    for (let i = 0; i < 90 && !(await over()); i++) await p.page.waitForTimeout(400);
    const fought = await p.page.evaluate(() => window.game.mirrorStats());
    must((await over()) && fought.frames > 20 && !fought.why, "a battle set down, begun and fought by touch", `${fought.frames} frames of the worker's${fought.why ? `, ${fought.why}` : ""}`);
    await p.page.waitForTimeout(1200);
    await p.shot("replay_result");
    await press("#btnResultHighlights");
    await p.page.waitForTimeout(700);
    await p.play({ path: [[CX - 60, y], [CX + 60, y]], ms: 500 });
    await p.play({ path: [[CX - 30, y], [CX - 90, y]], ms: 400 }, { path: [[CX + 30, y], [CX + 90, y]], ms: 400 });
    await p.shot("replay");
    const st = await p.page.evaluate(() => ({ on: document.body.classList.contains("replaying"), stick: document.getElementById("touchStick").offsetWidth, taken: window.__scene.activeCamera.upperBetaLimit > 3 }));
    must(st.on && !st.stick && !st.taken, "in the replay the fingers leave the camera to it, and the stick is away", JSON.stringify(st));
    for (let i = 0; i < 90 && !(await over()); i++) await p.page.waitForTimeout(400);
    await p.page.waitForTimeout(2600); // (the camera's way to the winners is let run)
    const v0 = await p.at();
    await p.play({ path: [[CX - 50, CY], [CX + 50, CY]], ms: 300, hold: 150 });
    must((await over()) && (await p.at()).alpha > v0.alpha + 0.02, "after it a finger turns the winners' shot again");
    await p.close();
  },

  async laptop() {
    await PARTS.mouse(true);
    const p = await open({ touch: "laptop" });
    await fight(p);
    let v0 = await p.at();
    await p.play({ path: [[600, 330], [740, 330]], ms: 300, hold: 120 });
    let v1 = await p.at();
    must(v1.alpha > v0.alpha + 0.03, "in a battle a finger turns the lens", `${n((v1.alpha - v0.alpha) * DEG)} deg`);
    const goes = async (what, act, ok) => { const a = await p.at(); await act(); await p.page.waitForTimeout(500); const b = await p.at(), ahead = (e) => -Math.cos(a.alpha) * e.x - Math.sin(a.alpha) * e.z; must(ok(ahead(b) - ahead(a), b, a) && b.over > 0.38, what, `${n(ahead(b) - ahead(a))} m on, ${n(b.over)} m over the ground`); };
    await p.page.mouse.move(640, 330);
    await goes("...the wheel still comes nearer", () => p.page.mouse.wheel(0, -300), (d) => d > 0.4);
    await goes("...and goes off", () => p.page.mouse.wheel(0, 600), (d) => d < -0.4);
    const held = (k) => async () => { await p.page.keyboard.down(k); await p.page.waitForTimeout(400); await p.page.keyboard.up(k); };
    await goes("...W still goes forward", held("KeyW"), (d) => d > 1);
    await goes("...S back", held("KeyS"), (d) => d < -1);
    await goes("...Q still turns it", held("KeyQ"), (_, b, a) => Math.abs(b.alpha - a.alpha) > 0.1);
    v0 = await p.at();
    await p.page.mouse.down({ button: "middle" }); await p.page.mouse.move(720, 330, { steps: 6 }); await p.page.mouse.up({ button: "middle" }); await p.page.waitForTimeout(500);
    v1 = await p.at();
    must(Math.abs(v1.alpha - v0.alpha) > 0.05, "...and so does a middle drag", `${n((v1.alpha - v0.alpha) * DEG)} deg`);
    await p.close();
  },

  async mouse(touch = false) {
    const run = async (url) => {
      const p = await open({ url, touch: touch && url === URL_ ? "laptop" : false }), m = p.page.mouse, out = [];
      // (the wheel runs on a little by the frame: read once it is still)
      const note = async (what) => { let v = await p.at(), u; await p.page.waitForTimeout(500); do { u = v; await p.page.waitForTimeout(200); v = await p.at(); } while (Math.abs(v.radius - u.radius) + Math.abs(v.alpha - u.alpha) + Math.abs(v.x - u.x) > 1e-3); out.push([what, [v.alpha, v.beta, v.radius, v.x, v.y, v.z]]); };
      await m.move(640, 330); await note("as it opens");
      await m.wheel(0, 300); await note("the wheel");
      await m.down({ button: "middle" }); await m.move(700, 300, { steps: 6 }); await m.up({ button: "middle" }); await note("a middle drag");
      await m.down({ button: "right" }); await m.move(600, 380, { steps: 6 }); await m.up({ button: "right" }); await note("a right drag");
      return p.close().then(() => out);
    };
    const base = process.env.BASE, [a, b] = await Promise.all([run(URL_), base ? run(base) : null]);
    a.forEach(([what, v], i) => {
      const o = b?.[i][1], d = o ? Math.max(...v.map((x, k) => Math.abs(x - o[k]))) : 0;
      must(d < 0.6, `${what}: ${v.map((x) => x.toFixed(2)).join(" ")}`, o ? `as before to ${d.toFixed(2)}` : "");
    });
  },
};

const t0 = Date.now();
try {
  for (const part of parts) { console.log(`${part} (${part === "mouse" || part === "laptop" ? "1280 by 720" : `${size}, ${W} by ${H}`})`); await PARTS[part](); }
} finally { await browser.close(); }
console.log(`${failed ? `${failed} FAILED` : "all as it should be"}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(failed ? 1 : 0);
