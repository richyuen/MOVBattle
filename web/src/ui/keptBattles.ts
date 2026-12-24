// Battles kept: the ones the player saves, and by itself the last one fought in the sandbox, to be laid out again on another visit or sent to someone as a link
// (core/battleCode.ts). They lie in this browser alone. The page of the maps has a second sign, Battles, and under it a card for each: the map's photograph with
// both armies on it, which a click lays out, its name, and what else can be done with it.

import { battleCode, LINK, NAME_LENGTH, readBattle, tidyName, type Battle, type Known } from "../core/battleCode";

const KEY = "movbattle.battles", MOST = 60;

interface Entry { id: number; at: number; code: string }
export interface KeptBattle extends Battle { id: number; at: number }

export class KeptBattles {
  constructor(readonly known: Known) {}

  /** Read afresh each time: another tab may have saved one meanwhile */
  private _read(): { kept: Entry[]; last: Entry | null } {
    const entry = (e: unknown): e is Entry => { const o = e as Entry | null; return typeof o === "object" && o !== null && Number.isFinite(o.id) && Number.isFinite(o.at) && typeof o.code === "string"; };
    try {
      const all = JSON.parse(localStorage.getItem(KEY) ?? "null") as { kept?: unknown; last?: unknown } | null;
      return { kept: Array.isArray(all?.kept) ? all.kept.filter(entry) : [], last: entry(all?.last) ? all.last : null };
    } catch { return { kept: [], last: null }; }
  }

  private _write(all: { kept: Entry[]; last: Entry | null }): boolean {
    try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; }
  }

  private _open(e: Entry): KeptBattle | null {
    const got = readBattle(e.code, this.known);
    return got && got.battle.men.length > 0 ? { ...got.battle, id: e.id, at: e.at } : null;
  }

  /** What the player has saved, the newest first */
  get all(): KeptBattle[] { return this._read().kept.map((e) => this._open(e)).filter((b): b is KeptBattle => b !== null).sort((a, b) => b.at - a.at); }

  /** The last battle fought, on this visit or an earlier one */
  get last(): KeptBattle | null { const e = this._read().last; return e && this._open(e); }

  /** Its number, or why not */
  keep(battle: Battle): number | "full" | "no room" {
    const all = this._read(), now = Date.now(), id = Math.max(0, ...all.kept.map((e) => e.id)) + 1;
    if (all.kept.length >= MOST) return "full";
    all.kept.push({ id, at: now, code: battleCode(battle) });
    return this._write(all) ? id : "no room";
  }

  rename(id: number, name: string): void {
    const all = this._read(), e = all.kept.find((k) => k.id === id), battle = e && this._open(e);
    if (!e || !battle) return;
    e.code = battleCode({ ...battle, name });
    this._write(all);
  }

  drop(id: number): void {
    const all = this._read();
    this._write({ ...all, kept: all.kept.filter((e) => e.id !== id) });
  }

  noteLast(battle: Battle): void { this._write({ ...this._read(), last: { id: 0, at: Date.now(), code: battleCode(battle) } }); }
}

/** An address that opens the game on this battle */
export function battleLink(battle: Battle): string {
  return `${location.origin}${location.pathname}${LINK}${battleCode(battle)}`;
}

/** What the cards ask of the game */
export interface BattleHost {
  /** The field as it stands, or null with no one on it */
  now(): Battle | null;
  lay(battle: Battle): void;
  photo(map: string): string;
  mapTitle(map: string): string;
  unitTitle(id: string): string;
  face(id: string, className: string): HTMLElement | null;
  /** A line at the head of the page */
  say(line: string): void;
  touch: boolean;
}

const SAID = {
  none: "Click one to lay it out. Set some units down yourself, and the battle can be saved here.",
  now: "Save this battle, and it is here on your next visit. Share makes a link that holds all of it.",
  some: "Click one to lay it out. They are kept in this browser; Share makes a link that holds the whole battle.",
};
const sameField = (a: Battle, b: Battle): boolean => battleCode({ ...a, name: "" }) === battleCode({ ...b, name: "" });

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ""): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
};
const button = (text: string, act: (b: HTMLButtonElement) => void): HTMLButtonElement => {
  const b = make("button", "btn", text);
  b.type = "button";
  b.addEventListener("click", () => act(b));
  return b;
};

/** Fills the page's grid with a card for the field as it is, the last battle, each one saved, and under them the ones that are ready made */
export function showBattles(grid: HTMLElement, kept: KeptBattles, ready: Battle[], host: BattleHost, fresh = 0): void {
  const again = (id = 0): void => showBattles(grid, kept, ready, host, id);
  const now = host.now(), last = kept.last, all = kept.all, cards: HTMLElement[] = [], here = now ? all.find((b) => sameField(b, now)) : undefined;
  const save = (battle: Battle): void => {
    const id = kept.keep(battle);
    if (typeof id === "number") again(id);
    else host.say(id === "full" ? `There is room for ${MOST} battles: delete one first.` : "This browser has no room left to keep it. Share still makes a link.");
  };
  const isReady = (b: Battle): boolean => ready.some((r) => sameField(r, b));
  if (now && !here && !isReady(now)) {
    const keep = button("Save", () => save(now));
    keep.classList.add("first");
    cards.push(card(now, host, { heading: "On the field now", foot: [keep, button("Share", (b) => share(b, now, host))] }));
  }
  if (last && !(now && sameField(now, last)) && !all.some((b) => sameField(b, last)) && !isReady(last)) {
    cards.push(card(last, host, { heading: "The last battle", when: last.at, open: () => host.lay(last), foot: [button("Save", () => save(last)), button("Share", (b) => share(b, last, host))] }));
  }
  for (const battle of all) {
    const sure = button("Delete", (b) => {
      if (b.classList.contains("sure")) { kept.drop(battle.id); again(); return; }
      b.classList.add("sure");
      b.textContent = "Sure?";
      setTimeout(() => { b.classList.remove("sure"); b.textContent = "Delete"; }, 2600);
    });
    const c = card(battle, host, { rename: (name) => { battle.name = name; kept.rename(battle.id, name); }, when: battle.at, open: () => host.lay(battle), foot: [button("Share", (b) => share(b, battle, host)), sure] });
    c.classList.toggle("active", battle === here);
    c.classList.toggle("fresh", battle.id === fresh);
    cards.push(c);
  }
  const said = all.length || cards.length > 1 ? SAID.some : now ? SAID.now : SAID.none;
  host.say(host.touch ? said.replace("Click", "Tap") : said);
  if (cards.length) cards.push(make("h2", "kept-head", "Ready to fight"));
  for (const battle of ready) {
    const c = card(battle, host, { heading: battle.name, open: () => host.lay(battle), foot: [button("Share", (b) => share(b, battle, host))] });
    c.classList.toggle("active", Boolean(now && sameField(battle, now)));
    cards.push(c);
  }
  grid.replaceChildren(...cards);
  // (just saved: its name is there to be typed over, but a finger would have the keyboard come up over it)
  if (fresh && !host.touch) grid.querySelector<HTMLInputElement>(".kept.fresh input")?.select();
}

interface CardParts { heading?: string; rename?: (name: string) => void; when?: number; open?: () => void; foot: HTMLElement[] }

function card(battle: Battle, host: BattleHost, parts: CardParts): HTMLElement {
  const c = make("div", "kept"), view = parts.open ? make("button", "kept-view") : make("div", "kept-view"), photo = make("img", "map-picker-thumb"), sides = make("span", "kept-sides");
  photo.alt = "";
  photo.src = host.photo(battle.map);
  for (const team of [0, 1]) {
    const men = battle.men.filter((m) => m.team === team), kinds = new Map<string, number>(), side = make("span", `kept-side ${team === 0 ? "red" : "blue"}`);
    for (const m of men) kinds.set(m.id, (kinds.get(m.id) ?? 0) + 1);
    const most = [...kinds].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    side.append(make("b", "", String(men.length)), ...most.slice(0, 3).map(([id]) => host.face(id, "kept-face")).filter((f): f is HTMLElement => f !== null));
    side.title = most.map(([id, n]) => `${n} ${host.unitTitle(id)}`).join(", ") || "No one yet";
    sides.append(side);
  }
  view.append(photo, sides);
  if (parts.open) {
    view.title = "Lay it out";
    view.setAttribute("aria-label", `Lay out ${battle.name}`);
    // (all of the card is the button, but for what else can be done with it)
    c.classList.add("opens");
    c.addEventListener("click", (e) => { const on = (e.target as Element).closest("button, input"); if (!on || on === view) parts.open!(); });
  }
  c.append(view);
  if (parts.rename) {
    const name = make("input", "kept-name");
    name.value = battle.name;
    name.maxLength = NAME_LENGTH;
    name.setAttribute("aria-label", "Name");
    name.title = "Click to name it";
    name.addEventListener("change", () => { const tidy = tidyName(name.value) || battle.name; name.value = tidy; parts.rename!(tidy); });
    name.addEventListener("keydown", (e) => { if (e.key === "Enter") name.blur(); });
    c.append(name);
  } else c.append(make("div", "kept-name", parts.heading));
  const foot = make("div", "kept-foot"), where = host.mapTitle(battle.map);
  foot.append(make("span", "kept-when", parts.when ? `${where}, ${new Date(parts.when).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : where), ...parts.foot);
  c.append(foot);
  return c;
}

/** Hands the battle's link on: to whatever a phone sends things with, else onto the clipboard, else to be copied by hand from under the card */
async function share(by: HTMLButtonElement, battle: Battle, host: BattleHost): Promise<void> {
  const link = battleLink(battle);
  if (host.touch && navigator.share) {
    try { await navigator.share({ title: battle.name, url: link }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  if (await copied(link)) {
    by.textContent = "Copied";
    setTimeout(() => { by.textContent = "Share"; }, 2200);
    host.say("The link is copied. Whoever opens it has this battle on their table.");
    return;
  }
  const by_hand = make("input", "kept-link");
  by_hand.readOnly = true;
  by_hand.value = link;
  by.closest(".kept")?.querySelector(".kept-link")?.remove();
  by.closest(".kept")?.append(by_hand);
  by_hand.select();
  host.say("Copy the link under the battle. Whoever opens it has this battle on their table.");
}

async function copied(text: string): Promise<boolean> {
  // (a page that is not served over https has no clipboard but the old one)
  if (navigator.clipboard) try { await navigator.clipboard.writeText(text); return true; } catch { /* the old way */ }
  const area = make("textarea", "");
  area.value = text;
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  document.body.append(area);
  area.select();
  try { return document.execCommand("copy"); } catch { return false; } finally { area.remove(); }
}
